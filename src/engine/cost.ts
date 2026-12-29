import measured from "./graphics-cost.json";
import { CONTROL_IDS, CONTROLS, PRESETS, type ControlId, type PresetId } from "./graphics";

/** What a view it was timed in has in it: water in sight, a room round it, or neither. */
export type Place = "water" | "inside" | "open";
/** How long a frame takes in each view of each map, as a share of what it takes with everything at High. */
type Shares = Record<string, number[]>;
/** What tools/graphics-cost.ts measured. Every word below comes from it, so run that again instead of editing them. */
export interface Costs {
  date: string; chip: string; picture: readonly [number, number];
  /** each map it was timed on: what each view had in it, how far off 1 a second page at High came out, and how busy the machine was */ maps: Record<string, { views: Place[]; noise: number; load: readonly [number, number]; rounds: number }>;
  levels: Record<ControlId, Record<string, Shares>>; presets: Record<Exclude<PresetId, "high">, Shares>;
  /** Soft on a screen with two dots to a point, where Full is already over the limit */ retinaSoft: Shares;
  /** megabytes, worked out from the size of what the level asks the card for */ memory: Record<"shadows" | "smoothing", Record<string, number>>;
}
export const COSTS = measured as unknown as Costs;

/** The controls that only do anything in some places, and how to say where. */
const ONLY: Partial<Record<ControlId, readonly [Place, string]>> = { reflections: ["water", "where there's water"], rooms: ["inside", "indoors"] };
export type Size = "Big cost" | "Medium cost" | "Small cost" | "Almost free";
/** The least share of a frame each word stands for. */
const SIZES: readonly (readonly [Size, number])[] = [["Big cost", 0.25], ["Medium cost", 0.1], ["Small cost", 0.03]];
/** Anything less than this isn't worth a word, and a map noisier than this isn't worth keeping. */
export const WORTH = SIZES.at(-1)![1];
export const sizeOf = (saved: number): Size => SIZES.find(([, least]) => saved >= least)?.[0] ?? "Almost free";

const middle = (a: number[]) => { const s = a.sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2; };
const saved = (shares: Shares, costs: Costs, place?: Place) => 1 - middle(Object.entries(shares).flatMap(([map, by]) => by.filter((_, i) => !place || costs.maps[map]!.views[i] === place)));
/** A share as a player reads it, no finer than it was measured. */
const percent = (share: number) => { const n = share * 100; return `${n < 20 ? Math.round(n) : Math.round(n / 5) * 5}%`; };
const list = (parts: string[]) => parts.join(", ");

export interface Cost { size: Size; /** the share of a frame its cheapest level saves, where it does anything */ saves: number; says: string }
/** What a control costs, for the menu to say beside it. */
export function costOf(id: ControlId, costs = COSTS): Cost {
  const [place, where] = ONLY[id] ?? [], names = CONTROLS[id].levels.map(([name]) => name), top = names[PRESETS.high[id]]!;
  const levels = names.slice(0, PRESETS.high[id]).map((name) => ({ name, saves: saved(costs.levels[id][name]!, costs, place) })), saves = levels[0]!.saves, size = sizeOf(saves), says: string[] = [];
  const count = levels.filter((l) => l.saves >= WORTH); if (size === "Almost free") says.push("Barely changes the speed."); else says.push(`${list(count.map((l, i) => `${l.name} ${i ? "" : "saves "}${percent(l.saves)}`))}${where ? ` ${where}` : ""}.`);
  if (id === "sharpness" && count.length) says.push(`On a Retina screen, Soft saves ${percent(saved(costs.retinaSoft, costs))}.`);
  if (id === "shadows" || id === "smoothing") { const mb = costs.memory[id]; says.push(`${names[0]} frees ${id === "smoothing" ? "up to " : ""}${Math.round((mb[top]! - mb[names[0]!]!) / 10) * 10} MB of graphics memory.`); }
  return { size, saves, says: says.join(" ") };
}
/** The share of a frame a level saves over High anywhere, whatever is in sight. */
export const levelSaves = (id: ControlId, level: number, costs = COSTS) => Math.max(0, saved(costs.levels[id][CONTROLS[id].levels[level]![0]]!, costs));
/** What a preset saves over High. */
export const presetSaves = (id: Exclude<PresetId, "high">, costs = COSTS) => percent(saved(costs.presets[id], costs));
/** The controls with the one that saves the most first. */
export const costliest = (costs = COSTS) => CONTROL_IDS.map((id) => ({ id, ...costOf(id, costs) })).sort((a, b) => b.saves - a.saves);
/** Said once, over all of them. */
export const measuredOn = (costs = COSTS) => `Percentages are roughly how much less time a frame takes, measured on an ${costs.chip}. Other computers will differ.`;
