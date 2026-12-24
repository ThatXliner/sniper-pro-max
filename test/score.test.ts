import { expect, test } from "bun:test";
import { noTags } from "../src/game/actor";
import { DIFFICULTY, LEVELS, RIFLES, STOCK, TUNE_RANGE, forgiven, rapid, tuned } from "../src/game/config";
import { MULTI_WINDOW, Score } from "../src/game/score";

const kill = (s: Score, now: number) => s.kill({ zone: "torso", distance: 20, tags: { ...noTags(), scoped: true, sinceScoped: 2 }, revenge: false, saved: false, weapon: "AWP" }, now);

test("quick kills chain into named multikills, slow ones don't", () => {
  const s = new Score(); expect(kill(s, 0).multi).toBeNull();
  expect(kill(s, 1).multi?.name).toBe("Double kill"); for (const t of [2, 3, 4]) kill(s, t); expect(kill(s, 5).multi?.name).toBe("Ultra kill");
  expect(kill(s, 5 + MULTI_WINDOW + 0.1).multi).toBeNull();
});
test("time spent reloading doesn't count against a streak", () => {
  const s = new Score(); kill(s, 0); expect(s.left(2)).toBeCloseTo(1 - 2 / MULTI_WINDOW); s.hold(3); expect(s.left(5)).toBeCloseTo(1 - 2 / MULTI_WINDOW); expect(kill(s, 7).multi?.name).toBe("Double kill");
  // each kill is good for one reload, however many you do
  for (let i = 0; i < 20; i++) s.hold(0.1, 1.5); expect(s.left(9)).toBeCloseTo(1 - 0.5 / MULTI_WINDOW); kill(s, 9); s.hold(1, 1.5); expect(s.left(10)).toBeCloseTo(1);
  // one that has already run out stays gone
  expect(s.left(16)).toBe(0); s.hold(1); expect(kill(s, 17).multi).toBeNull();
});
test("dying ends the run", () => { const s = new Score(); kill(s, 0); kill(s, 1); s.died(); expect(kill(s, 1.5).multi).toBeNull(); expect(s.best).toBe(2); });
test("every sniper rifle kills with one shot to the body, however it is tuned", () => {
  for (const r of RIFLES.filter((q) => !rapid(q))) for (const k of TUNE_RANGE) for (const v of [k.min, k.max]) expect(tuned(r, { ...STOCK, [k.key]: v }).damage.torso).toBeGreaterThanOrEqual(100);
});
test("each difficulty reacts faster than the last, until they're as quick as a good player", () => { for (let i = 1; i < LEVELS.length; i++) { const now = DIFFICULTY[LEVELS[i]!].react, was = DIFFICULTY[LEVELS[i - 1]!].react; if (was > 0.18) expect(now).toBeLessThan(was); expect(now).toBeGreaterThanOrEqual(0.18); } });
test("near misses count up to chill, and from normal up you have to hit them", () => {
  for (const m of ["skirmish", "endless"] as const) expect(LEVELS.map((d) => forgiven(m, d))).toEqual([0.075, 0.075, 0.04, ...LEVELS.slice(3).map(() => 0)]);
});
test("near misses never count against other people, even with chill bots", () => { for (const m of ["live", "duel"] as const) for (const d of LEVELS) expect(forgiven(m, d)).toBe(0); });
