import { expect, test } from "bun:test";
import { cleanLevel, levelFor, progress, startOf, tierOf, TOP, Watch } from "../src/game/level";

test("you start at level 1, and the first few levels come fast", () => { expect(levelFor(0)).toBe(1); expect(levelFor(startOf(2) - 1)).toBe(1); expect(levelFor(startOf(2))).toBe(2); expect(startOf(2)).toBeLessThan(400); });
test("each level costs about 7% more than the last, and the landmarks are where they were promised", () => {
  expect(Math.round(startOf(50) / 1000)).toBe(144); expect(startOf(100) / 1e6).toBeCloseTo(4.78, 1);
  for (const n of [5, 30, 120]) expect((startOf(n + 2) - startOf(n + 1)) / (startOf(n + 1) - startOf(n))).toBeCloseTo(2 ** 0.1, 1);
});
test("a level begins exactly at its start and the point before belongs to the one below, all the way up", () => {
  for (let n = 1; n <= TOP; n++) { expect(levelFor(startOf(n))).toBe(n); if (n > 1) expect(levelFor(startOf(n) - 1)).toBe(n - 1); expect(startOf(n + 1)).toBeGreaterThan(startOf(n)); }
});
test("junk and huge totals still give a level", () => { for (const v of [-5, NaN, -Infinity, undefined, null, "9000"] as number[]) expect(levelFor(v)).toBe(1); expect(levelFor(Infinity)).toBe(1); expect(levelFor(1e30)).toBe(TOP); expect(TOP).toBeGreaterThan(250); });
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
test("kills count toward your level from Normal up", () => { const { earnsXp, LEVELS } = require("../src/game/config"); expect(LEVELS.filter(earnsXp)).toEqual(["normal", "sharp", "sweaty", "promax"]); });
