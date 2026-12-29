import type { Batch, Kit, LooseKind, Part, Work } from "../kit";
import type { SurfaceId } from "../surfaces";
import type { V3 } from "./forms";
import { sizes } from "./hand";
import { hung, type Hang } from "./hung";
import { LOOSE, loose } from "./loose";

/** What comes back of a hit on something with an echo: how many seconds after it, how loud beside the hit itself, and how dull, from 0 to 1. */
export const ECHOES = [{ after: 1.15, loud: 0.62, dull: 0.3 }, { after: 2.25, loud: 0.38, dull: 0.48 }, { after: 3.35, loud: 0.22, dull: 0.64 }, { after: 4.45, loud: 0.12, dull: 0.78 }] as const;

type Timing = { wait?: number; secs?: number };
const part = (move: Part["move"], pivot: V3, axis: V3, by: number, draw: () => void, o: Timing & { times?: number } = {}) => ({ move, pivot, axis, by, times: o.times ?? 1, wait: o.wait ?? 0, secs: o.secs, draw });
type Made = ReturnType<typeof part> & { way?: Part["way"]; bursts?: LooseKind | keyof typeof LOOSE; hang?: Hang; of?: number; hung?: number; below?: number; rings?: number; puck?: V3 };
/** Goes round `by` times about `axis` through `pivot`. A half turn stays turned. */
export const turns = (pivot: V3, axis: V3, by: number, draw: () => void, o?: Timing) => part("turn", pivot, axis, by, draw, o);
/** Shuts with a snap, `by` of the way round `axis` through `pivot`, and eases open again. */
export const snaps = (pivot: V3, axis: V3, by: number, draw: () => void, o?: Timing) => part("snap", pivot, axis, by, draw, o);
/** Moves on by `pitch` metres along `axis`, `times` over: slats or stripes that far apart look like a belt that runs. */
export const slides = (axis: V3, pitch: number, times: number, draw: () => void, o?: Timing) => part("slide", [0, 0, 0], axis, pitch, draw, { ...o, times });
/** Goes `far` metres along `axis` and stays there: what rides on such a belt. */
export const shifts = (axis: V3, far: number, draw: () => void, o?: Timing) => part("shift", [0, 0, 0], axis, far, draw, o);
/** Half the length of what rides a line, from one axle to the other: it has one end round a corner before the other. */
const AXLE = 0.32;
const point = (line: readonly V3[], far: number, long: number): V3 => {
  let s = far; if (long) s = ((s % long) + long) % long; for (let i = 1; ; i++) { const a = line[i - 1]!, b = line[i]!, L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), t = s / L; if (s <= L || i === line.length - 1) return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; s -= L; }
};
export const lengthOf = (line: readonly V3[]) => line.reduce((n, p, i) => (i ? n + Math.hypot(...p.map((v, j) => v - line[i - 1]![j]!)) : 0), 0);
/** Where something `far` metres along a line is, and which way it faces, 0 for +z. */
export function onLine(line: readonly V3[], far: number): { at: V3; yaw: number } { const end = line.at(-1)!, long = line[0]!.every((v, j) => Math.abs(v - end[j]!) < 1e-6) ? lengthOf(line) : 0, a = point(line, far - AXLE, long), b = point(line, far + AXLE, long); return { at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], yaw: Math.atan2(b[0] - a[0], b[2] - a[2]) }; }
/** Rides a belt that goes `belt` metres along `line`, from `from` metres along it, and gets no further than `by`. It turns with the line. Draw it where `onLine` says. `bursts` says what it does when it's shot, moving or not. */
export const rides = (line: V3[], from: number, belt: number, by: number, draw: () => void, bursts?: LooseKind | keyof typeof LOOSE) => ({ ...part("ride", [0, 0, 0], [0, 1, 0], by, draw), way: { line, from, belt }, bursts });
/** The switch. It goes in along `axis` and comes back out, and only a hit on it sets the machine going. */
export const button = (axis: V3, draw: () => void, by = 0.008) => part("press", [0, 0, 0], axis, by, draw, { secs: 0.35 });
/** Goes round `by` whole turns about `axis` and coasts to a stop: a fan. */
export const spins = (pivot: V3, axis: V3, by: number, draw: () => void, o?: Timing) => part("spin", pivot, axis, by, draw, o);
/** Leans `by` radians about its hinge, away from the hit, and rocks back to rest `times` over: a rudder, a shutter, or a wire held at both ends when the axis goes through them. */
export const sways = (pivot: V3, axis: V3, by: number, times: number, draw: () => void, o?: Timing) => part("sway", pivot, axis, by, draw, { ...o, times });
/** Falls flat, `by` of the way round `axis` through `pivot`, away from the hit, lies there, and pops back up just before the machine stops: a target. */
export const falls = (pivot: V3, axis: V3, by: number, draw: () => void, o?: Timing) => part("fall", pivot, axis, by, draw, o);
/** What goes round, up and over a dead escalator: it groans, grinds on by one step, which is `pitch` metres along `axis`, shudders and dies. There it has to look as it was built. `ESCALATOR` is how long that takes. */
export const grinds = (axis: V3, pitch: number, draw: () => void) => part("grind", [0, 0, 0], axis, pitch, draw);
/** The step that comes up behind those, out of `foot`, and is out of sight till then. Draw it where the first of them is. */
export const sprouts = (foot: V3, axis: V3, pitch: number, draw: () => void) => part("sprout", foot, axis, pitch, draw);
export const ESCALATOR = 3.7;
/** Drawn as it will hang from `pivot`, and out of sight until the machine lets it fall the last `far` metres and swing about `axis`. From then on it's `hung` like anything else. */
export const drops = (pivot: V3, axis: V3, far: number, draw: () => void, hang: Hang = {}, o?: Timing): Made => ({ ...part("drop", pivot, axis, far, draw, o), hang });
/** The puck of a strongman's tower. A hit on the `button` shoots it up as far as the round was hard, `by` metres from `at`, where it's drawn, at most, and a hard enough one rings bell `rings` up there. It comes down to `below` metres under where it's drawn. `pad` is where a blast has to reach. */
export const leaps = (pad: V3, at: V3, by: number, below: number, rings: number, draw: () => void): Made => ({ ...part("leap", pad, [0, 1, 0], by, draw), puck: at, below, rings });
/**
 * One place on a split-flap board, such as a letter: its leaves fall one after another, `steps` of them, and go round and round the `of` things it can say. It stops on number `steps % of`.
 * `half` draws the upper or lower half of number `n`, as it's read, with `axis` running to the right of whoever reads it and `pivot` in the crack between the halves. Three leaves is the least it can have.
 */
export const flaps = (k: Kit, pivot: V3, axis: V3, of: number, steps: number, half: (n: number, upper: boolean) => void, o?: Timing): Made[] => Array.from({ length: of }, (_, n) => ({ ...part("flap", pivot, axis, n, () => {
  half(n, true); const was = sizes(k); half((n + 1) % of, false); // on its back is the foot of the next, folded up behind it
  for (const [s, { pos, nor }] of k.batches) for (let i = (was.get(s)?.[0] ?? 0) * 3; i < pos.length; i += 3) for (const [a, p] of [[pos, pivot], [nor, [0, 0, 0]]] as const) { const v = [0, 1, 2].map((j) => a[i + j]! - p[j]!), d = 2 * v.reduce((q, w, j) => q + w * axis[j]!, 0); for (let j = 0; j < 3; j++) a[i + j] = p[j]! + d * axis[j]! - v[j]!; }
}, { ...o, times: steps }), of }));
/** Drops one end of what's `hung` at place `on` in the kit, `by` radians about the other, and leaves it there. */
export const sags = (k: Kit, on: number, axis: V3, by: number, o?: Timing): Made => ({ ...part("sag", k.hung[on]!.pivot, axis, by, () => {}, o), hung: on });
/** Has what's `hung` at place `on` tremble, `times` to and fro about `axis`: a train goes by. */
export const shakes = (k: Kit, on: number, axis: V3, by: number, times: number, o?: Timing): Made => ({ ...part("shake", k.hung[on]!.pivot, axis, by, () => {}, { ...o, times }), hung: on });
/** A loose plate of something with an `echo`. The ring that runs out from a hit throws it up `by` metres along `axis`, less the further off it is, and every echo does it again. `pivot` is the middle of it. */
export const hops = (pivot: V3, axis: V3, by: number, draw: () => void) => part("hop", pivot, axis, by, draw);
/** Somewhere old that lets go of dust and a few crumbs of stone, along a line `by` metres either way of `at`: the underside of an arch. Give the machine a `spread`, which says what colour. */
export const sheds = (at: V3, axis: V3, by: number, o?: Timing) => part("shed", at, axis, by, () => {}, o);
/** Only there while the machine runs, and grows from `from`: water out of a tap. */
export const runs = (from: V3, draw: () => void, o?: Timing) => part("run", from, [0, -1, 0], 1, draw, o);

/**
 * Something a hit sets going for `secs`. A `button` among its parts is what has to be hit, and without one it's any of them. With `bells` it's a knock on one of those instead, which are things made with `hung`, and with `rung` it's the ring of a real bell.
 * `feel` draws what a hit has to meet when what's drawn is too thin for anybody to hit, and `hull` is the same as a plain shape. `sparks` is for something live, and `steam` for a pipe that's full of it. `echo` rings and plays every hit back, and what `hears` goes along with that.
 * It's only drawn. Whatever stops bullets or gives shade is for its caller to build, and never moves.
 */
export function machine(k: Kit, secs: number, parts: Made[], o: { once?: boolean } & Partial<Pick<Work, "cue" | "hum" | "spread" | "under" | "spills" | "hull" | "bells" | "rung" | "sparks" | "steam" | "echo" | "hears">> & { feel?: () => void } = {}) {
  const made = [...parts].sort((a, b) => +(b.move === "press") - +(a.move === "press")).map(({ draw, bursts, hang, ...p }): Part => { const drawn = new Map<SurfaceId, Batch>(), at = k.hung.length; if (p.move === "drop") { hung(k, p.pivot, draw, hang); return { ...p, secs: p.secs ?? secs - p.wait, drawn, hung: at }; } k.apart(drawn, draw, true); const it: Part = { ...p, secs: p.secs ?? secs - p.wait, drawn }; if (bursts) loose(k, bursts, undefined, { on: it }); return it; });
  const fat = new Map<SurfaceId, Batch>(); if (o.feel) k.apart(fat, o.feel, true); const hull = o.feel ? { pos: [] as number[], idx: [] as number[] } : o.hull; if (hull) for (const { pos, idx } of fat.values()) { const n = hull.pos.length / 3; for (const v of pos) hull.pos.push(v); for (const v of idx) hull.idx.push(v + n); }
  k.works.push({ parts: made, button: made[0]?.move === "press", secs, once: o.once ?? false, cue: o.cue === undefined ? "tube_click" : o.cue, hum: o.hum ?? null, spread: o.spread, under: o.under, spills: o.spills, hull, bells: o.bells, rung: o.rung, sparks: o.sparks, steam: o.steam, echo: o.echo, hears: o.hears });
}
/** A box to be a machine's `hull`, from one corner to the other. */
export function hullOf([x0, y0, z0]: V3, [x1, y1, z1]: V3): NonNullable<Work["hull"]> {
  const pos = [0, 1, 2, 3, 4, 5, 6, 7].flatMap((i) => [i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0]); return { pos, idx: [[0, 1, 3, 2], [4, 5, 7, 6], [0, 1, 5, 4], [2, 3, 7, 6], [0, 2, 6, 4], [1, 3, 7, 5]].flatMap(([a, b, c, d]) => [a!, b!, c!, a!, c!, d!]) };
}
