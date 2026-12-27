import { expect, test } from "bun:test";
import { CONTROL_IDS, CONTROLS, graphicsFrom, PRESETS, presetOf, qualityOf, type ControlId } from "../src/engine/graphics";
import { COSTS, costliest, costOf, type Costs, sizeOf } from "../src/engine/cost";

test("a preset is what its picks add up to, and one change makes it custom", () => {
  for (const [id, g] of Object.entries(PRESETS)) expect(presetOf({ ...g })).toBe(id as keyof typeof PRESETS);
  for (const id of CONTROL_IDS) expect(presetOf({ ...PRESETS.high, [id]: 0 })).toBe("custom");
});
test("what was saved comes back, and anything else is High", () => {
  expect(graphicsFrom(JSON.parse(JSON.stringify(PRESETS.low)))).toEqual(PRESETS.low);
  expect(graphicsFrom(undefined)).toEqual(PRESETS.high);
  const { blasts: _, ...older } = PRESETS.low; expect(graphicsFrom(older)).toEqual(PRESETS.low);
  expect(graphicsFrom({ fog: 99, shadows: 0 })).toEqual({ ...PRESETS.high, shadows: 0 });
});
test("Low is never dearer than Medium, nor Medium than High", () => {
  const [low, medium, high] = [PRESETS.low, PRESETS.medium, PRESETS.high].map(qualityOf);
  for (const id of CONTROL_IDS) { expect(low![id]).toBeLessThanOrEqual(medium![id]); expect(medium![id]).toBeLessThanOrEqual(high![id]); expect(CONTROLS[id].levels.length).toBeGreaterThan(1); }
});
test("every control has a measured cost for each level under High, in every view", () => {
  for (const id of CONTROL_IDS) for (const [level] of CONTROLS[id].levels.slice(0, PRESETS.high[id])) for (const [map, { views }] of Object.entries(COSTS.maps)) {
    const by = COSTS.levels[id][level]?.[map]; expect(by?.length).toBe(views.length); for (const x of by!) expect(x).toBeGreaterThan(0);
  }
  expect(Object.keys(COSTS.maps).length).toBeGreaterThanOrEqual(3);
  for (const [level] of CONTROLS.shadows.levels) expect(COSTS.memory.shadows[level]).toBeGreaterThan(0);
  // the smallest cost that gets a word is more than what two pages that are the same differ by
  for (const { noise } of Object.values(COSTS.maps)) expect(sizeOf(noise)).toBe("Almost free");
});
test("the word beside a control follows from the number, and so does the order", () => {
  /** The same measurements, with every level of one control taking this share of a frame at High. */
  const but = (id: ControlId, share: number): Costs => ({ ...COSTS, levels: { ...COSTS.levels, [id]: Object.fromEntries(Object.entries(COSTS.levels[id]).map(([l, maps]) => [l, Object.fromEntries(Object.entries(maps).map(([m, by]) => [m, by.map(() => share)]))])) } });
  for (const id of CONTROL_IDS) {
    for (const [share, word, number] of [[0.4, "Big cost", "60%"], [0.85, "Medium cost", "15%"], [0.94, "Small cost", "6%"]] as const) { const c = costOf(id, but(id, share)); expect(c.size).toBe(word); expect(c.says).toContain(`${CONTROLS[id].levels[0]![0]} saves ${number}`); }
    for (const share of [1.02, 0.99]) { const c = costOf(id, but(id, share)); expect(c.size).toBe("Almost free"); expect(c.says).not.toContain("saves"); }
    expect(costliest(but(id, 0.1))[0]!.id).toBe(id);
  }
});
test("what a control looks like is told without a word about its cost, which is only ever measured", () => { for (const id of CONTROL_IDS) expect(CONTROLS[id].note).not.toMatch(/cost|memory|fast|slow|speed/i); });
