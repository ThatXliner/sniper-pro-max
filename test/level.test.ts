import { expect, test } from "bun:test";
import { noTags } from "../src/game/actor";
import { Career } from "../src/game/career";
import { Score } from "../src/game/score";
import { cleanLevel, levelFor, progress, startOf, tierOf, TOP, Watch } from "../src/game/level";

/** XP in one typical match on Normal. */
const MATCH = 5550;
test("you start at level 1, and the first few levels come about two a match", () => { expect(levelFor(0)).toBe(1); expect(levelFor(startOf(2) - 1)).toBe(1); expect(levelFor(startOf(2))).toBe(2); for (let n = 1; n <= 6; n++) expect((startOf(n + 1) - startOf(n)) / MATCH).toBeLessThan(0.7); });
test("the landmarks are where they were promised", () => {
  for (const [level, played] of [[10, 6], [20, 22], [50, 155]] as const) expect(Math.round(startOf(level) / MATCH)).toBe(played);
});
test("each level costs more than the last until it settles at five matches", () => {
  const cost = (n: number) => startOf(n + 1) - startOf(n);
  for (let n = 2; n < 80; n++) expect(cost(n)).toBeGreaterThanOrEqual(cost(n - 1) - 1); // each start is rounded
  for (const n of [80, 255, 256, 1000, 1e6]) expect(Math.abs(cost(n) - 5 * MATCH)).toBeLessThanOrEqual(1);
});
test("a level begins exactly at its start and the point before belongs to the one below, all the way up", () => {
  for (const n of [...Array.from({ length: 1000 }, (_, i) => i + 1), 1e4, 1e6, TOP - 1, TOP]) { expect(Number.isInteger(startOf(n))).toBe(true); expect(levelFor(startOf(n))).toBe(n); if (n > 1) expect(levelFor(startOf(n) - 1)).toBe(n - 1); expect(startOf(n + 1)).toBeGreaterThan(startOf(n)); }
});
test("junk and huge totals still give a level", () => { for (const v of [-5, NaN, -Infinity, undefined, null, "9000"] as number[]) expect(levelFor(v)).toBe(1); expect(levelFor(Infinity)).toBe(1); expect(levelFor(1e30)).toBe(TOP); expect(TOP).toBeGreaterThan(1e7); });
test("progress says how far through a level you are", () => {
  const a = progress(startOf(10)); expect([a.level, a.into, a.frac]).toEqual([10, 0, 0]); const b = progress(startOf(11) - 1); expect(b.level).toBe(10); expect(b.left).toBe(1); expect(b.frac).toBeLessThan(1);
  expect(progress(0)).toMatchObject({ level: 1, into: 0, frac: 0 }); expect(progress(NaN).level).toBe(1);
});
test("a level from somebody else is kept only if it's a real one", () => {
  expect(cleanLevel(12)).toBe(12); expect(cleanLevel("12")).toBe(12); for (const v of [0, -3, 1.5, NaN, Infinity, TOP + 1, 1e9, "x", null, undefined, {}, [], true]) expect(cleanLevel(v)).toBe(0);
});
test("the badge steps up every ten levels, then every hundred", () => { expect([1, 9, 10, 99, 100, 199, 200, 500, 900].map(tierOf)).toEqual([0, 0, 1, 9, 10, 10, 11, 14, 14]); });
test("signing in or out is not a level-up, but banking a match that crosses a level is", () => {
  let xp = 100, who: string | null = null; const ups: number[] = [], w = new Watch(() => xp, () => who, (n) => ups.push(n));
  who = "ana"; xp = 500000; w.bank(); expect(ups).toEqual([]); who = null; xp = 100; w.bank(); expect(ups).toEqual([]);
  xp = startOf(5) - 1; w.rebase(); xp = startOf(5) + 10; w.bank(); expect(ups).toEqual([5]); w.bank(); expect(ups).toEqual([5]);
  xp = startOf(5) + 20; w.bank(); xp = startOf(9) + 1; w.bank(); expect(ups).toEqual([5, 9]); xp = 0; w.bank(); expect(ups).toEqual([5, 9]);
});
test("a level crossed mid-match is told once, and banking the match doesn't tell it again", () => {
  const store = new Map<string, string>(), career = new Career({ getItem: (k) => store.get(k) ?? null, setItem: (k, v) => void store.set(k, v) }), score = new Score(), ups: number[] = [];
  const xp = () => career.totals.xp + career.pending(score), w = new Watch(xp, () => null, (n) => ups.push(n)); career.onBank = () => w.bank();
  while (xp() < startOf(2)) { score.kill({ zone: "head", distance: 20, tags: noTags(), revenge: false, saved: false, weapon: "AWP" }, score.kills * 10); w.bank(); }
  const reached = xp(); expect(ups).toEqual([2]); expect(career.totals.xp).toBe(0); career.bank(score); expect(ups).toEqual([2]); expect([xp(), career.totals.xp, career.pending(score)]).toEqual([reached, reached, 0]);
});
test("practice earns nothing toward the level shown", () => { const s = new Score(true); s.kill({ zone: "head", distance: 20, tags: noTags(), revenge: false, saved: false, weapon: "AWP" }, 0); expect(new Career({ getItem: () => null, setItem: () => {} }).pending(s)).toBe(0); });
test("kills count toward your level from Normal up, and the harder bots pay more", () => { const { XP_RATE, LEVELS } = require("../src/game/config"); expect(LEVELS.filter((d: string) => XP_RATE[d] > 0)).toEqual(["normal", "sharp", "sweaty", "promax"]); const paid = LEVELS.map((d: string) => XP_RATE[d]).filter((r: number) => r > 0); for (let i = 1; i < paid.length; i++) expect(paid[i]).toBeGreaterThan(paid[i - 1]); });
test("normal and sharp pay more as their bots grow with you, and never as much as the level above", () => {
  const { XP_RATE, LEVELS, GROWN, xpRateAt } = require("../src/game/config");
  for (const d of LEVELS) expect(xpRateAt(d, 1)).toBe(XP_RATE[d]);
  expect(xpRateAt("normal", GROWN)).toBeGreaterThan(xpRateAt("normal", 1)); expect(xpRateAt("normal", GROWN + 40)).toBe(xpRateAt("normal", GROWN)); expect(xpRateAt("normal", GROWN)).toBeLessThan(XP_RATE.sharp);
  expect(xpRateAt("sharp", GROWN)).toBeGreaterThan(XP_RATE.sharp); expect(xpRateAt("sharp", GROWN)).toBeLessThan(XP_RATE.sweaty); expect(xpRateAt("chill", GROWN)).toBe(0); expect(xpRateAt("sweaty", GROWN)).toBe(XP_RATE.sweaty);
});
test("a kill on harder bots adds its points times the level's rate, and the points stay the same", () => {
  const kill = (rate: number) => { const s = new Score(); s.kill({ zone: "head", distance: 20, tags: noTags(), revenge: false, saved: false, weapon: "AWP" }, 0, rate); return s; };
  const once = kill(1), sweaty = kill(2), none = kill(0); expect(sweaty.xp).toBe(once.xp * 2); expect(none.xp).toBe(0); expect([sweaty.points, none.points]).toEqual([once.points, once.points]); expect(Number.isInteger(kill(1.25).xp)).toBe(true);
});
test("the level-up chime is a cue that ships and stays small", () => {
  const { existsSync, statSync } = require("node:fs"); expect(JSON.parse(require("node:fs").readFileSync("src/engine/cues.json", "utf8"))).toContain("levelup");
  expect(existsSync("public/audio/levelup.webm")).toBe(true); expect(statSync("public/audio/levelup.webm").size).toBeLessThan(60_000);
});
