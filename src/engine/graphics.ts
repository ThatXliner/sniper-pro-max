/**
 * Everything about the picture a player can tune, and the presets, which are only a level picked for each.
 * No level may make anybody easier to see through fog, smoke or the dark. Fog can be finer or coarser, never thinner.
 */
interface Control { label: string; /** what it gives, and what it costs */ note: string; /** from the cheapest up: what the button says, and the number the engine takes */ levels: readonly (readonly [string, number])[] }
const def = <T extends Record<string, Control>>(t: T) => t;
export const CONTROLS = def({
  sharpness: { label: "Picture sharpness", note: "How many dots are drawn. Costs the most, and helps most when it's turned down.", levels: [["Soft", 0.65], ["Medium", 0.85], ["Full", 1]] },
  smoothing: { label: "Edge smoothing", note: "Takes the steps out of slanted edges, wires and leaves.", levels: [["Off", 0], ["Some", 2], ["Full", 4]] },
  shadows: { label: "Shadows", note: "How crisp the edges of sun shadows are. Mostly costs memory.", levels: [["Soft", 2048], ["Medium", 4096], ["Crisp", 6144]] },
  fog: { label: "Fog detail", note: "Smoother fog and sunbeams. The fog is just as thick either way.", levels: [["Rough", 8], ["Medium", 14], ["Smooth", 20]] },
  corners: { label: "Soft corner shading", note: "Darkens corners and where things meet the ground.", levels: [["Off", 0], ["On", 1]] },
  reflections: { label: "Water reflections", note: "Water mirrors what stands round it, not just the sky. Costs nothing away from water.", levels: [["Sky only", 0], ["Short", 11], ["Full", 14]] },
  cracks: { label: "Crack depth", note: "Cracks and joints sink into the ground and walls near you.", levels: [["Flat", 0], ["Some", 0.6], ["Deep", 1]] },
  rooms: { label: "Indoor shadows", note: "Softer shadows from furniture and lamps, and a shine on polished floors.", levels: [["Simple", 0], ["Full", 1]] },
  rays: { label: "Sunbeams", note: "Beams through windows and trees, and gold round the sun. Costs almost nothing.", levels: [["Off", 0], ["Soft", 0.5], ["Bold", 1]] },
  rich: { label: "Light colour", note: "Warmer sun and cooler shade, in each map's own colours. Costs almost nothing.", levels: [["Plain", 0], ["Soft", 0.5], ["Rich", 1]] },
});
export type ControlId = keyof typeof CONTROLS;
export const CONTROL_IDS = Object.keys(CONTROLS) as ControlId[];
/** The level picked for each control, counting from 0. */
export type Graphics = Record<ControlId, number>;
/** The same picks as the numbers the engine takes. */
export type Quality = Record<ControlId, number>;

export const PRESETS = {
  high: { sharpness: 2, smoothing: 2, shadows: 2, fog: 2, corners: 1, reflections: 2, cracks: 2, rooms: 1, rays: 2, rich: 2 },
  medium: { sharpness: 1, smoothing: 2, shadows: 1, fog: 1, corners: 1, reflections: 1, cracks: 1, rooms: 0, rays: 2, rich: 2 },
  low: { sharpness: 0, smoothing: 1, shadows: 0, fog: 0, corners: 0, reflections: 0, cracks: 0, rooms: 0, rays: 0, rich: 0 },
} satisfies Record<string, Graphics>;
export type PresetId = keyof typeof PRESETS;

const each = (f: (id: ControlId) => number) => Object.fromEntries(CONTROL_IDS.map((id) => [id, f(id)])) as Record<ControlId, number>;
/** The preset these picks add up to, or "custom". */
export const presetOf = (g: Graphics): PresetId | "custom" => (Object.keys(PRESETS) as PresetId[]).find((p) => CONTROL_IDS.every((id) => PRESETS[p][id] === g[id])) ?? "custom";
export const qualityOf = (g: Graphics): Quality => each((id) => CONTROLS[id].levels[g[id]]![1]);
/** Whatever was saved, with High in place of anything that isn't a level. */
export const graphicsFrom = (saved: Partial<Graphics> | undefined): Graphics => each((id) => (CONTROLS[id].levels[saved?.[id] ?? -1] ? saved![id]! : PRESETS.high[id]));
