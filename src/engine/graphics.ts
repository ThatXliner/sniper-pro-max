/**
 * Everything about the picture a player can tune, and the presets, which are only a level picked for each.
 * No level may make anybody easier to see through fog, smoke or the dark. Fog can be finer or coarser, never thinner.
 */
/** What the menu puts together, in the order it does. */
export const GROUPS = ["Picture", "Light", "Places", "Action"] as const;
interface Control { group: (typeof GROUPS)[number]; label: string; /** what it looks like. What it costs is measured, in cost.ts */ note: string; /** from the cheapest up: what the button says, and the number the engine takes */ levels: readonly (readonly [string, number])[] }
const def = <T extends Record<string, Control>>(t: T) => t;
export const CONTROLS = def({
  sharpness: { group: "Picture", label: "Picture sharpness", note: "How many dots are drawn.", levels: [["Soft", 0.65], ["Medium", 0.85], ["Full", 1]] },
  smoothing: { group: "Picture", label: "Edge smoothing", note: "Takes the steps out of slanted edges, wires and leaves.", levels: [["Off", 0], ["Some", 2], ["Full", 4]] },
  shadows: { group: "Light", label: "Shadows", note: "How crisp the edges of sun shadows are.", levels: [["Soft", 2048], ["Medium", 4096], ["Crisp", 6144]] },
  fog: { group: "Light", label: "Fog detail", note: "Smoother fog and sunbeams. The fog is just as thick either way.", levels: [["Rough", 8], ["Medium", 14], ["Smooth", 20]] },
  corners: { group: "Light", label: "Soft corner shading", note: "Darkens corners and where things meet the ground.", levels: [["Off", 0], ["On", 1]] },
  reflections: { group: "Places", label: "Water reflections", note: "Water mirrors what stands round it, not just the sky.", levels: [["Sky only", 0], ["Short", 11], ["Full", 14]] },
  cracks: { group: "Places", label: "Crack depth", note: "Cracks and joints sink into the ground and walls near you.", levels: [["Flat", 0], ["Some", 0.6], ["Deep", 1]] },
  rooms: { group: "Places", label: "Indoor detail", note: "Softer shadows from furniture and lamps, a shine on polished floors, and rooms behind the windows of shut houses.", levels: [["Simple", 0], ["Full", 1]] },
  rays: { group: "Light", label: "Sunbeams", note: "Beams through windows and trees, and gold round the sun.", levels: [["Off", 0], ["Soft", 0.5], ["Bold", 1]] },
  rich: { group: "Light", label: "Light colour", note: "Warmer sun and cooler shade, in each map's own colours.", levels: [["Plain", 0], ["Soft", 0.5], ["Rich", 1]] },
  wear: { group: "Places", label: "Dirt and wear", note: "Rust, scuffs, stains, faded paint and puddles.", levels: [["Clean", 0], ["Full", 1]] },
  floors: { group: "Picture", label: "Far floors and roads", note: "Keeps them sharp when you look along them.", levels: [["Blurry", 1], ["Sharp", 8]] },
  bits: { group: "Action", label: "Sparks and chips", note: "What flies off when a bullet hits or somebody drops. Dust and smoke stay the same.", levels: [["Few", 0.25], ["Full", 1]] },
  blasts: { group: "Action", label: "Explosions", note: "Finer folds in the fire and more pieces flying. The smoke is just as thick either way.", levels: [["Simple", 0], ["Some", 0.5], ["Full", 1]] },
});
export type ControlId = keyof typeof CONTROLS;
export const CONTROL_IDS = Object.keys(CONTROLS) as ControlId[];
/** The level picked for each control, counting from 0. */
export type Graphics = Record<ControlId, number>;
/** The levels a player picked while Auto was on, which it works round. */
export type Pins = Partial<Graphics>;
/** The same picks as the numbers the engine takes. */
export type Quality = Record<ControlId, number>;

export const PRESETS = {
  high: { sharpness: 2, smoothing: 2, shadows: 2, fog: 2, corners: 1, reflections: 2, cracks: 2, rooms: 1, rays: 2, rich: 2, blasts: 2, wear: 1, floors: 1, bits: 1 },
  medium: { sharpness: 1, smoothing: 2, shadows: 1, fog: 1, corners: 1, reflections: 1, cracks: 1, rooms: 0, rays: 0, rich: 0, blasts: 1, wear: 1, floors: 1, bits: 1 },
  low: { sharpness: 0, smoothing: 1, shadows: 0, fog: 0, corners: 0, reflections: 0, cracks: 0, rooms: 0, rays: 0, rich: 0, blasts: 0, wear: 0, floors: 0, bits: 0 },
} satisfies Record<string, Graphics>;
export type PresetId = keyof typeof PRESETS;

const each = (f: (id: ControlId) => number) => Object.fromEntries(CONTROL_IDS.map((id) => [id, f(id)])) as Record<ControlId, number>;
/** The preset these picks add up to, or "custom". */
export const presetOf = (g: Graphics): PresetId | "custom" => (Object.keys(PRESETS) as PresetId[]).find((p) => CONTROL_IDS.every((id) => PRESETS[p][id] === g[id])) ?? "custom";
export const qualityOf = (g: Graphics): Quality => each((id) => CONTROLS[id].levels[g[id]]![1]);
const valid = (id: ControlId, n: number | undefined) => n !== undefined && !!CONTROLS[id].levels[n];
/** Whatever pins were saved, without any that aren't a level. */
export const pinsFrom = (saved: Pins = {}): Pins => Object.fromEntries(CONTROL_IDS.filter((id) => valid(id, saved?.[id])).map((id) => [id, saved[id]!]));
/** Whatever was saved. Anything that isn't a level, such as a control that's newer than the save, comes from the preset the rest adds up to, or from High. */
export const graphicsFrom = (saved: Partial<Graphics> = {}): Graphics => { const known = CONTROL_IDS.filter((id) => valid(id, saved[id])), base = PRESETS[(known.length > CONTROL_IDS.length / 2 && (Object.keys(PRESETS) as PresetId[]).find((p) => known.every((id) => PRESETS[p][id] === saved[id]))) || "high"]; return each((id) => (valid(id, saved[id]) ? saved[id]! : base[id])); };
