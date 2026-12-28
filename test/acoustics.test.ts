import { expect, test } from "bun:test";
import { NEAR, OCCLUDE_FROM, ON_YOU, SOUND_SPEED, bend, ringBeside, shade, travel } from "../src/engine/acoustics";

test("a shot a kilometre off is heard about three seconds later", () => {
  expect(travel(1000)).toBeCloseTo(2.915, 2);
  expect(travel(SOUND_SPEED)).toBeCloseTo(1, 6);
  expect(travel(0)).toBe(0);
  expect(travel(-5)).toBe(0);
});

test("a wall dulls and quiets a sound, and open air leaves it alone", () => {
  expect(shade(0.2, 1, false)).toEqual({ muffle: 0.2, gain: 1 });
  const w = shade(0.2, 1, true);
  expect(w.muffle).toBeGreaterThan(0.2); expect(w.muffle).toBeLessThanOrEqual(1); expect(w.gain).toBeLessThan(1);
  expect(shade(1, 1, true).muffle).toBe(1);
});

test("a distant sound already dulled gets no more than fully dull", () => {
  for (const m of [0, 0.3, 0.5, 1]) expect(shade(m, 2, true).muffle).toBeGreaterThanOrEqual(m);
});

test("a rifle round's whiz slides from above 1 to below 1, within the sane band", () => {
  const [a, b] = bend(850);
  expect(a).toBeGreaterThan(1); expect(b).toBeLessThan(1);
  expect(a).toBeLessThanOrEqual(1.12); expect(b).toBeGreaterThanOrEqual(0.9);
});

test("a slower thing bends less, and a still one not at all", () => {
  const slow = bend(60), fast = bend(850);
  expect(slow[0]).toBeLessThan(fast[0]); expect(slow[1]).toBeGreaterThan(fast[1]);
  expect(bend(0)).toEqual([1, 1]);
});

test("sources inside the occlusion floor are close enough to skip the wall test", () => {
  expect(OCCLUDE_FROM).toBeGreaterThan(0); expect(OCCLUDE_FROM).toBeLessThan(5);
});

test("the room rings beside a sound in step with how near it is: least for your own, full from the panner's reach on", () => {
  expect(ringBeside(0)).toBe(ON_YOU / NEAR); expect(ringBeside(ON_YOU / 2)).toBe(ringBeside(0));
  expect(ringBeside(NEAR)).toBe(1); expect(ringBeside(80)).toBe(1);
  expect(ringBeside(2 * ON_YOU) / ringBeside(ON_YOU)).toBeCloseTo(2);
  for (let d = 0; d < 10; d += 0.25) expect(ringBeside(d + 0.25)).toBeGreaterThanOrEqual(ringBeside(d));
});
