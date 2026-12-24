import { expect, test } from "bun:test";
import { noTags } from "../src/game/actor";
import { DIFFICULTY, LEVELS, RIFLES, STOCK, TUNE_RANGE, rapid, tuned } from "../src/game/config";
import { MULTI_WINDOW, Score } from "../src/game/score";

const kill = (s: Score, now: number) => s.kill({ zone: "torso", distance: 20, tags: { ...noTags(), scoped: true, sinceScoped: 2 }, revenge: false, saved: false, weapon: "AWP" }, now);

test("quick kills chain into named multikills, slow ones don't", () => {
  const s = new Score(); expect(kill(s, 0).multi).toBeNull();
  expect(kill(s, 1).multi?.name).toBe("Double kill"); for (const t of [2, 3, 4]) kill(s, t); expect(kill(s, 5).multi?.name).toBe("Ultra kill");
  expect(kill(s, 5 + MULTI_WINDOW + 0.1).multi).toBeNull();
});
test("dying ends the run", () => { const s = new Score(); kill(s, 0); kill(s, 1); s.died(); expect(kill(s, 1.5).multi).toBeNull(); expect(s.best).toBe(2); });
test("every sniper rifle kills with one shot to the body, however it is tuned", () => {
  for (const r of RIFLES.filter((q) => !rapid(q))) for (const k of TUNE_RANGE) for (const v of [k.min, k.max]) expect(tuned(r, { ...STOCK, [k.key]: v }).damage.torso).toBeGreaterThanOrEqual(100);
});
test("each difficulty reacts faster than the last, until they're as quick as a good player", () => { for (let i = 1; i < LEVELS.length; i++) { const now = DIFFICULTY[LEVELS[i]!].react, was = DIFFICULTY[LEVELS[i - 1]!].react; if (was > 0.18) expect(now).toBeLessThan(was); expect(now).toBeGreaterThanOrEqual(0.18); } });
