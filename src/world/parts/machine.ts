import type { Batch, Kit, Part, Work } from "../kit";
import type { SurfaceId } from "../surfaces";
import type { V3 } from "./forms";

type Timing = { wait?: number; secs?: number };
const part = (move: Part["move"], pivot: V3, axis: V3, by: number, draw: () => void, o: Timing & { times?: number } = {}) => ({ move, pivot, axis, by, times: o.times ?? 1, wait: o.wait ?? 0, secs: o.secs, draw });
type Made = ReturnType<typeof part>;
/** Goes round `by` times about `axis` through `pivot`. A half turn stays turned. */
export const turns = (pivot: V3, axis: V3, by: number, draw: () => void, o?: Timing) => part("turn", pivot, axis, by, draw, o);
/** Moves on by `pitch` metres along `axis`, `times` over: slats or stripes that far apart look like a belt that runs. */
export const slides = (axis: V3, pitch: number, times: number, draw: () => void, o?: Timing) => part("slide", [0, 0, 0], axis, pitch, draw, { ...o, times });
/** Goes `far` metres along `axis` and stays there: what rides on such a belt. */
export const shifts = (axis: V3, far: number, draw: () => void, o?: Timing) => part("shift", [0, 0, 0], axis, far, draw, o);
/** The switch. It goes in along `axis` and comes back out, and only a hit on it sets the machine going. */
export const button = (axis: V3, draw: () => void, by = 0.008) => part("press", [0, 0, 0], axis, by, draw, { secs: 0.35 });
/** Only there while the machine runs, and grows from `from`: water out of a tap. */
export const runs = (from: V3, draw: () => void, o?: Timing) => part("run", from, [0, -1, 0], 1, draw, o);

/**
 * Something a hit sets going for `secs`. A `button` among its parts is what has to be hit, and without one it's any of them.
 * It's only drawn. Whatever stops bullets or gives shade is for its caller to build, and never moves.
 */
export function machine(k: Kit, secs: number, parts: Made[], o: { once?: boolean; cue?: Work["cue"]; /** coins or water that come out of it while it runs */ spills?: Work["spills"]; /** what has to be hit, when it isn't the parts themselves */ hull?: Work["hull"] } = {}) {
  const made = [...parts].sort((a, b) => +(b.move === "press") - +(a.move === "press")).map(({ draw, ...p }): Part => { const drawn = new Map<SurfaceId, Batch>(); k.apart(drawn, draw, true); return { ...p, secs: p.secs ?? secs - p.wait, drawn }; });
  k.works.push({ parts: made, button: made[0]?.move === "press", secs, once: o.once ?? false, cue: o.cue === undefined ? "tube_click" : o.cue, spills: o.spills, hull: o.hull });
}
/** A box to be a machine's `hull`, from one corner to the other. */
export function hullOf([x0, y0, z0]: V3, [x1, y1, z1]: V3): NonNullable<Work["hull"]> {
  const pos = [0, 1, 2, 3, 4, 5, 6, 7].flatMap((i) => [i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0]); return { pos, idx: [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]].flatMap(([a, b, c, d]) => [a!, b!, c!, a!, c!, d!]) };
}
