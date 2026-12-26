import { expect, test } from "bun:test";
import { backfill, toMatch } from "../tools/backfill-stats";
import { openDatabase } from "../server/tally";

/** An old Umami event: only the first ten fields were ever sent. */
const old = (over = {}) => ({ id: "11111111-aaaa", player: "22222222-bbbb", at: Date.UTC(2026, 2, 3), map: "souk", mode: "skirmish", bots: "normal", gun: "awp", character: "blink", seconds: 300, kills: 8, assists: 1, deaths: 4, streak: 3, ...over });

test("an old event keeps what it had and gets null for the rest", () => { expect(toMatch(old())).toMatchObject({ id: "11111111-aaaa", at: Date.UTC(2026, 2, 3), map: "souk", kills: 8, legs: null, xp: null, result: null, weapons: [] }); });
test("rows without an id, player or time, and sandbox rows, are skipped", () => { expect(toMatch(old({ id: undefined }))).toBeNull(); expect(toMatch(old({ player: null }))).toBeNull(); expect(toMatch(old({ at: "nonsense" }))).toBeNull(); expect(toMatch(old({ mode: "sandbox" }))).toBeNull(); });
test("a number from Postgres or a date string still lands", () => { expect(toMatch(old({ kills: 8.4, at: "2026-03-03T00:00:00Z", deaths: -2, extra: "x" }))).toMatchObject({ kills: 8, deaths: 0, at: Date.UTC(2026, 2, 3) }); });
test("importing adds each match once, however often it is run", () => {
  const db = openDatabase(":memory:"), rows = [old(), old({ id: "33333333-cccc", player: "44444444-dddd", kills: 2 }), { nonsense: true }, "x"];
  expect(backfill(db, rows)).toEqual({ added: 2, same: 0, bad: 2 }); expect(backfill(db, rows)).toEqual({ added: 0, same: 2, bad: 2 });
  expect(db.query("SELECT COUNT(*) n, COUNT(DISTINCT player) p, SUM(kills) k, COUNT(legs) l FROM matches").get()).toEqual({ n: 2, p: 2, k: 10, l: 0 });
});
test("imported matches show up in the totals the page reads", async () => {
  const { openTally } = await import("../server/tally"), path = `${process.env.TMPDIR ?? "/tmp"}/backfill-${crypto.randomUUID()}.db`, db = openDatabase(path); backfill(db, [old(), old({ id: "33333333-cccc", kills: 2, at: Date.UTC(2025, 5, 1) })]); db.close();
  const tally = openTally(path), body = await (tally.handle(new Request("http://x/api/stats"), "") as Response).json() as any; tally.close();
  expect(body.totals).toMatchObject({ players: 1, matches: 2, kills: 10 }); expect(body.years).toEqual([2026, 2025]); expect(body.levels[0]).toMatchObject({ bots: "normal", kills: 10 });
});
test("a match longer than a real one could be is left out", () => { const { toMatch } = require("../tools/backfill-stats"); expect(toMatch({ id: "a", player: "p", at: 1, seconds: 60_000 })).toBeNull(); expect(toMatch({ id: "b", player: "p", at: 1, seconds: 600 })).not.toBeNull(); });
