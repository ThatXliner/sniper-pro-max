import { expect, test } from "bun:test";
import { CONTROL_IDS, CONTROLS, graphicsFrom, PRESETS, presetOf, qualityOf } from "../src/engine/graphics";

test("a preset is what its picks add up to, and one change makes it custom", () => {
  for (const [id, g] of Object.entries(PRESETS)) expect(presetOf({ ...g })).toBe(id as keyof typeof PRESETS);
  for (const id of CONTROL_IDS) expect(presetOf({ ...PRESETS.high, [id]: 0 })).toBe("custom");
});
test("what was saved comes back, and anything else is High", () => {
  expect(graphicsFrom(JSON.parse(JSON.stringify(PRESETS.low)))).toEqual(PRESETS.low);
  expect(graphicsFrom(undefined)).toEqual(PRESETS.high);
  expect(graphicsFrom({ fog: 99, shadows: 0 })).toEqual({ ...PRESETS.high, shadows: 0 });
});
test("Low is never dearer than Medium, nor Medium than High", () => {
  const [low, medium, high] = [PRESETS.low, PRESETS.medium, PRESETS.high].map(qualityOf);
  for (const id of CONTROL_IDS) { expect(low![id]).toBeLessThanOrEqual(medium![id]); expect(medium![id]).toBeLessThanOrEqual(high![id]); expect(CONTROLS[id].levels.length).toBeGreaterThan(1); }
});
