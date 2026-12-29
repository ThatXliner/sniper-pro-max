import { expect, test } from "bun:test";
import { AIMED } from "../src/game/recoil";
import { crossShown } from "../src/ui/reticle";

test("the ticks are gone and a solid dot holds the middle the moment a shot goes true", () => {
  for (const dot of [true, false]) { const before = crossShown("mildot", AIMED - 0.01, 0, dot), at = crossShown("mildot", AIMED, 0, dot); expect(before.ticks).toBeLessThan(0.05); expect(at.ticks).toBe(0); expect(at.pin).toBe(1); }
});
test("from the hip the dot follows the setting", () => {
  expect(crossShown("mildot", 0, 0, true)).toEqual({ ticks: 1, pin: 1 }); expect(crossShown("mildot", 0, 0, false)).toEqual({ ticks: 1, pin: 0 });
});
test("the dot hands over to a scope picture as it fades in, and to bare sights as they come up", () => {
  expect(crossShown("mildot", 0.8, 0.8, true).pin).toBeCloseTo(0.5); expect(crossShown("mildot", 1, 1, true).pin).toBe(0);
  expect(crossShown("none", 0.5, 0, true, 0).pin).toBe(1); expect(crossShown("none", 0.5, 0, true).pin).toBe(1); expect(crossShown("dot", 1, 0, true).pin).toBe(0);
});
