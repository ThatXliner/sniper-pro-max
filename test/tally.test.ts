import { expect, test } from "bun:test";
import { openTally } from "../server/tally";

const HOUR = 3_600_000, YEAR_26 = Date.UTC(2026, 5, 10, 12), mkClock = (t = YEAR_26) => { const c = { t, now: () => c.t }; return c; };
/** What the game sends when a match ends. */
const record = (over: Record<string, unknown> = {}) => ({ id: crypto.randomUUID(), player: "player-aaaa", map: "souk", mode: "skirmish", bots: "normal", gun: "awp", character: "blink", legs: "flow", second: "m1911", knife: "knife", nade: "frag", parts: "none", result: "won", level: 7, seconds: 600, kills: 10, assists: 1, deaths: 5, streak: 4, heads: 3, shots: 40, hits: 20, points: 1500, xp: 900, longest: 120, multi: 3, triples: 1, walls: 2, weapons: [{ gun: "AWP", kills: 10, heads: 3, shots: 40, hits: 20 }], ...over });
const setup = (t = YEAR_26) => { const clock = mkClock(t), tally = openTally(":memory:", clock.now); let n = 0; const ip = () => `10.0.0.${++n}`;
  const post = (body: unknown, from = "1.1.1.1") => tally.handle(new Request("http://x/api/match", { method: "POST", body: typeof body === "string" ? body : JSON.stringify(body) }), from) as Promise<Response>;
  const stats = async (year = "") => { const res = tally.handle(new Request(`http://x/api/stats${year}`), "") as Response; return { res, body: await res.json() as any }; };
  return { clock, tally, post, stats, ip }; };

test("a good match is kept, and the server stamps its own time", async () => {
  const { post, stats, clock } = setup(); expect((await post(record({ at: 5 }))).status).toBe(200); const { body } = await stats();
  expect(body.totals).toMatchObject({ players: 1, matches: 1, kills: 10, seconds: 600 }); expect(body.series.rows).toEqual([{ at: "2026-06", matches: 1 }]); expect(clock.t).toBe(YEAR_26);
});
test("garbage is turned away with a 400, never stored", async () => {
  const { post, stats, ip } = setup(), bad: unknown[] = ["not json", "[]", "null", record({ id: "short" }), record({ id: "has space in it, nope" }), record({ player: undefined }), record({ map: "<script>alert(1)</script>" }), record({ map: "x".repeat(33) }), record({ result: "drew" }), record({ kills: -1 }), record({ kills: 1.5 }), record({ kills: "7" }), record({ kills: 1001 }), record({ seconds: 6 * 3600 + 1 }), record({ longest: 3001 }), record({ xp: Infinity }), record({ shots: null }), record({ weapons: "AWP" }), record({ weapons: Array.from({ length: 41 }, () => ({ gun: "AWP", kills: 1, heads: 0, shots: 1, hits: 1 })) }), record({ weapons: [{ gun: "AWP", kills: 1 }] }), record({ weapons: [{ gun: "';DROP TABLE matches;--", kills: 1, heads: 0, shots: 1, hits: 1 }] })];
  for (const b of bad) { expect((await post(b, ip())).status).toBe(400); } expect((await stats()).body.totals.matches).toBe(0);
});
test("a match sent twice counts once", async () => {
  const { post, stats, clock } = setup(), r = record(); expect((await post(r)).status).toBe(200); clock.t += 60_000; const again = await post(r); expect(again.status).toBe(200); expect((await again.json() as any).new).toBe(false);
  clock.t += 120_000; const { body } = await stats(); expect(body.totals.matches).toBe(1); expect(body.totals.kills).toBe(10); expect(body.weapons[0].kills).toBe(10);
});
test("an address gets one match every 15 seconds and 300 a day, then a 429", async () => {
  const { post, clock, stats } = setup(); expect((await post(record())).status).toBe(200); clock.t += 14_000; expect((await post(record())).status).toBe(429); expect((await post(record(), "2.2.2.2")).status).toBe(200); clock.t += 2000; expect((await post(record())).status).toBe(200);
  let kept = 2; for (let i = 0; i < 400; i++) { clock.t += 16_000; if ((await post(record())).status !== 200) break; kept++; } expect(kept).toBe(300); clock.t += 16_000; expect((await post(record())).status).toBe(429);
  clock.t += 25 * HOUR; expect((await post(record())).status).toBe(200); expect((await stats()).body.totals.matches).toBe(302);
});
test("a bad match does not use up the address's turn", async () => { const { post, clock } = setup(); expect((await post(record({ kills: -3 }))).status).toBe(400); clock.t += 1000; expect((await post(record())).status).toBe(200); });
test("the totals add up players, kills, accuracy and wins across matches", async () => {
  const { post, stats, ip } = setup();
  await post(record({ player: "player-aaaa", kills: 10, deaths: 5, hits: 20, shots: 40, longest: 120, multi: 3, streak: 4, result: "won" }), ip()); await post(record({ player: "player-aaaa", kills: 6, deaths: 3, hits: 10, shots: 20, longest: 200, multi: 2, streak: 6, result: "lost" }), ip()); await post(record({ player: "player-bbbb", kills: 4, deaths: 0, hits: 10, shots: 20, longest: 90, result: "left" }), ip());
  const { body, res } = await stats(); expect(body.totals).toMatchObject({ players: 2, matches: 3, kills: 20, deaths: 8, hits: 40, shots: 80, longest: 200, multi: 3, streak: 6, wins: 1, losses: 1 }); expect(body.accuracy).toBe(0.5); expect(res.headers.get("cache-control")).toBe("public, max-age=60");
});
test("each difficulty gets kills per minute and K/D, and online rooms are left out", async () => {
  const { post, stats, ip } = setup();
  await post(record({ bots: "hard", seconds: 600, kills: 15, deaths: 5 }), ip()); await post(record({ bots: "hard", seconds: 300, kills: 3, deaths: 1 }), ip()); await post(record({ bots: "chill", seconds: 120, kills: 8, deaths: 0 }), ip()); await post(record({ bots: "normal", mode: "live open", seconds: 600, kills: 99, deaths: 1 }), ip());
  const { levels } = (await stats()).body, by = Object.fromEntries(levels.map((l: any) => [l.bots, l]));
  expect(by.hard).toMatchObject({ matches: 2, seconds: 900, kills: 18, deaths: 6, perMinute: 1.2, kd: 3 }); expect(by.chill).toMatchObject({ perMinute: 4, kd: 8 }); expect(by.normal).toBeUndefined(); expect(levels.map((l: any) => l.bots)).toEqual(["chill", "hard"]);
});
test("a year shows only its own matches, and the years with data are listed", async () => {
  const { post, stats, clock, ip } = setup(Date.UTC(2025, 11, 31, 23)); await post(record({ player: "player-old" }), ip()); clock.t = Date.UTC(2026, 0, 1, 1); await post(record({ player: "player-new", kills: 3 }), ip()); await post(record({ player: "player-new2", kills: 4 }), ip());
  const y25 = (await stats("?year=2025")).body, y26 = (await stats("?year=2026")).body, all = (await stats()).body;
  expect(y25.totals).toMatchObject({ players: 1, matches: 1, kills: 10 }); expect(y26.totals).toMatchObject({ players: 2, matches: 2, kills: 7 }); expect(all.totals).toMatchObject({ players: 3, matches: 3 }); expect(all.years).toEqual([2026, 2025]); expect(y26.series).toEqual({ unit: "day", rows: [{ at: "2026-01-01", matches: 2 }] }); expect((await stats("?year=1999")).body.totals.matches).toBe(0); expect((await stats("?year=abc")).res.status).toBe(400);
});
test("weapons, picked guns, maps and movement are tallied, with the rifle named", async () => {
  const { post, stats, ip } = setup();
  await post(record({ gun: "awp", map: "souk", legs: "flow", weapons: [{ gun: "AWP", kills: 4, heads: 1, shots: 10, hits: 5 }, { gun: "Scout", kills: 2, heads: 0, shots: 4, hits: 2 }] }), ip()); await post(record({ gun: "awp", map: "dock", legs: "classic", weapons: [{ gun: "AWP", kills: 3, heads: 0, shots: 6, hits: 3 }] }), ip()); await post(record({ gun: "scout", map: "souk", legs: "flow", weapons: [] }), ip());
  const { body } = await stats(); expect(body.weapons.map((w: any) => [w.gun, w.kills])).toEqual([["AWP", 7], ["Scout", 2]]); expect(body.picks.map((p: any) => [p.name, p.matches])).toEqual([["AWP", 2], ["Scout", 1]]); expect(body.maps.map((m: any) => [m.map, m.matches])).toEqual([["souk", 2], ["dock", 1]]); expect(body.legs.map((l: any) => [l.legs, l.matches])).toEqual([["flow", 2], ["classic", 1]]);
});
test("an answer is kept for a minute, then worked out again", async () => {
  const { post, stats, clock, ip } = setup(); expect((await stats()).body.totals.matches).toBe(0); await post(record(), ip()); expect((await stats()).body.totals.matches).toBe(0); clock.t += 61_000; expect((await stats()).body.totals.matches).toBe(1);
});
test("an empty database still answers, and other routes are left alone", async () => {
  const { stats, tally } = setup(), { body } = await stats(); expect(body).toMatchObject({ years: [], levels: [], weapons: [], accuracy: null, totals: { players: 0, matches: 0, longest: 0 } });
  expect(tally.handle(new Request("http://x/api/me"), "")).toBeNull(); expect(tally.handle(new Request("http://x/api/stats", { method: "POST", body: "{}" }), "")).toBeNull(); expect(tally.handle(new Request("http://x/api/match"), "")).toBeNull();
});
