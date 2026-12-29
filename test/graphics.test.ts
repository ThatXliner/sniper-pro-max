import { expect, test } from "bun:test";
import { MeshStandardMaterial, Texture, type WebGLRenderer } from "three";
import { flourished, setLooks, unfit } from "../src/engine/looks";
import { setSlant, slanted } from "../src/engine/slant";
import { CONTROL_IDS, CONTROLS, graphicsFrom, GROUPS, PRESETS, presetOf, qualityOf, type ControlId } from "../src/engine/graphics";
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
test("every control is in the menu once, under one heading", () => { for (const id of CONTROL_IDS) expect(GROUPS).toContain(CONTROLS[id].group); for (const g of GROUPS) expect(CONTROL_IDS.filter((id) => CONTROLS[id].group === g).length).toBeGreaterThan(1); });
test("a surface is only built again when dirt and wear is really changed, and either way round", () => {
  const m = new MeshStandardMaterial(); setLooks(1, 1, 1); flourished(m); const { version } = m; setLooks(1, 1, 1); expect(m.version).toBe(version); expect(unfit(1, 1, 1).has(m)).toBe(false);
  expect(unfit(1, 1, 0).get(m)!.SPM_WEAR).toBe("0.0"); setLooks(1, 1, 0); expect(m.version).toBe(version + 1); expect(m.defines!.SPM_WEAR).toBe("0.0");
  expect(unfit(1, 1, 1).get(m)!.SPM_WEAR).toBe("1.0"); setLooks(1, 1, 1); expect(m.defines!.SPM_WEAR).toBe("1.0");
});
test("blurry floors leave a picture's own limit alone", () => {
  const t = slanted(new Texture(), 8), few = slanted(new Texture(), 4), r = { getContext: () => ({}), extensions: { get: () => ({}) }, properties: { get: () => ({}) } } as unknown as WebGLRenderer;
  setSlant(r, 1); expect([t.anisotropy, few.anisotropy, slanted(new Texture(), 8).anisotropy]).toEqual([1, 1, 1]); setSlant(r, 8); expect([t.anisotropy, few.anisotropy]).toEqual([8, 4]);
});
