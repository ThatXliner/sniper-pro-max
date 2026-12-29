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

/** Rocks to and fro about `axis` through `pivot`, `by` radians at first and then less and less: a wire held at both ends, when the axis goes through them. */
export const sways = (pivot: V3, axis: V3, by: number, times: number, draw: () => void, o?: Timing) => part("sway", pivot, axis, by, draw, { ...o, times });

/**
 * Something a hit sets going for `secs`. A `button` among its parts is what has to be hit, and without one it's any of them. With `bells` it's a knock on one of those instead, which are things made with `hung`.
 * `feel` draws what a hit has to meet when what's drawn is too thin for anybody to hit. `sparks` is for something live.
 * It's only drawn. Whatever stops bullets or gives shade is for its caller to build, and never moves.
 */
export function machine(k: Kit, secs: number, parts: Made[], o: { once?: boolean; cue?: Work["cue"]; bells?: number[]; feel?: () => void; sparks?: boolean } = {}) {
  const made = [...parts].sort((a, b) => +(b.move === "press") - +(a.move === "press")).map(({ draw, ...p }): Part => { const drawn = new Map<SurfaceId, Batch>(); k.apart(drawn, draw, true); return { ...p, secs: p.secs ?? secs - p.wait, drawn }; });
  const feel = o.feel && new Map<SurfaceId, Batch>(); if (feel) k.apart(feel, o.feel!, true);
  k.works.push({ parts: made, button: made[0]?.move === "press", secs, once: o.once ?? false, cue: o.cue === undefined ? "tube_click" : o.cue, bells: o.bells, feel, sparks: o.sparks });
}
