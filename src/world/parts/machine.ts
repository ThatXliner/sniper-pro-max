import type { Batch, Kit, Part, Work } from "../kit";
import type { SurfaceId } from "../surfaces";
import type { V3 } from "./forms";
import { hung, type Hang } from "./hung";

type Timing = { wait?: number; secs?: number };
const part = (move: Part["move"], pivot: V3, axis: V3, by: number, draw: () => void, o: Timing & { times?: number } = {}) => ({ move, pivot, axis, by, times: o.times ?? 1, wait: o.wait ?? 0, secs: o.secs, draw });
type Made = ReturnType<typeof part> & { hang?: Hang };
/** Goes round `by` times about `axis` through `pivot`. A half turn stays turned. */
export const turns = (pivot: V3, axis: V3, by: number, draw: () => void, o?: Timing) => part("turn", pivot, axis, by, draw, o);
/** Moves on by `pitch` metres along `axis`, `times` over: slats or stripes that far apart look like a belt that runs. */
export const slides = (axis: V3, pitch: number, times: number, draw: () => void, o?: Timing) => part("slide", [0, 0, 0], axis, pitch, draw, { ...o, times });
/** Goes `far` metres along `axis` and stays there: what rides on such a belt. */
export const shifts = (axis: V3, far: number, draw: () => void, o?: Timing) => part("shift", [0, 0, 0], axis, far, draw, o);
/** The switch. It goes in along `axis` and comes back out, and only a hit on it sets the machine going. */
export const button = (axis: V3, draw: () => void, by = 0.008) => part("press", [0, 0, 0], axis, by, draw, { secs: 0.35 });
/** Goes round `by` whole turns about `axis` and coasts to a stop: a fan. */
export const spins = (pivot: V3, axis: V3, by: number, draw: () => void, o?: Timing) => part("spin", pivot, axis, by, draw, o);
/** Leans `by` radians about its hinge, away from the hit, and rocks back to rest `times` over: a rudder, a shutter. */
export const sways = (pivot: V3, axis: V3, by: number, times: number, draw: () => void, o?: Timing) => part("sway", pivot, axis, by, draw, { ...o, times });
/** Drawn as it will hang from `pivot`, and out of sight until the machine lets it fall the last `far` metres and swing about `axis`. From then on it's `hung` like anything else. */
export const drops = (pivot: V3, axis: V3, far: number, draw: () => void, hang: Hang = {}, o?: Timing): Made => ({ ...part("drop", pivot, axis, far, draw, o), hang });
/** Only there while the machine runs, and grows from `from`: water out of a tap. */
export const runs = (from: V3, draw: () => void, o?: Timing) => part("run", from, [0, -1, 0], 1, draw, o);

/**
 * Something a hit sets going for `secs`. A `button` among its parts is what has to be hit, and without one it's any of them.
 * It's only drawn. Whatever stops bullets or gives shade is for its caller to build, and never moves.
 */
export function machine(k: Kit, secs: number, parts: Made[], o: { once?: boolean } & Partial<Pick<Work, "cue" | "spread" | "under">> = {}) {
  const made = [...parts].sort((a, b) => +(b.move === "press") - +(a.move === "press")).map(({ draw, hang, ...p }): Part => { const drawn = new Map<SurfaceId, Batch>(), at = k.hung.length; if (p.move === "drop") { hung(k, p.pivot, draw, hang); return { ...p, secs: p.secs ?? secs - p.wait, drawn, hung: at }; } k.apart(drawn, draw, true); return { ...p, secs: p.secs ?? secs - p.wait, drawn }; });
  k.works.push({ parts: made, button: made[0]?.move === "press", secs, once: o.once ?? false, cue: o.cue === undefined ? "tube_click" : o.cue, spread: o.spread, under: o.under });
}
