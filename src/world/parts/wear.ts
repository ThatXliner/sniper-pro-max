import { MARKS, MARK_SHEET, MURALS, type MarkId, type MuralId } from "../marks";
import { hexLinear, surfaceAlbedo, type SurfaceId } from "../surfaces";
import { rod, shade } from "../steelwork";
import { around, mix, on, paint, pole, spot, step, unseen, yawOf, type Dir, type Face, type Front, type Gap, type Paint, type Rect, type V3 } from "./forms";
import type { Built } from "./buildings";
import type { Kit } from "../kit";
import { add, cross, dot, frame, sub, unit } from "./mesh";

/*
 * What people and weather do to a wall. `weatherHouse` does a whole building and `weather` one wall. The rest puts up one thing at a time.
 * Paint, dirt and cracks are pictures laid on the wall: never solid, not in the bake, 2 triangles each, and 2 to 8 more for every opening they're cut round.
 * Everything `mark` and `strip` lay down in a map is one draw call, and all of its murals are another.
 */

export type { MarkId, MuralId } from "../marks";
export const TAGS = ["skronk", "mubble", "ziplo", "toof", "glorp", "bopsy", "plumo", "kwib", "yolpo", "frint", "face", "arrow", "crown", "shroom", "snail", "cloud"] as const satisfies readonly MarkId[];
export const THROW_UPS = ["snorp", "bloof", "gumbo", "wobble"] as const satisfies readonly MarkId[];
const FLAKES = ["flakeA", "flakeB", "flakeC"] as const, STREAKS = ["streakA", "streakB", "streakC"] as const, INKS = [0x1b1a22, 0x23263c, 0xb02a32, 0x1f5c9c, 0xf2efe6, 0x2c7a56, 0x6a3a8c, 0xe07a28];
const DIRT = 0x40352a, HAIR = 0x2c2520;

// ---------------------------------------------------------------- pictures

export interface Laid { /** metres across. Its real size unless told */ wide?: number; tint?: number; /** 0 to 1 */ strength?: number; /** swaps left and right */ flip?: boolean; /** how far out from the wall, for things on something that stands out from it */ out?: number; /** openings it's cut round */ gaps?: readonly Gap[] }
const holesIn = (gaps: readonly Gap[] = []): Rect[] => gaps.map((g) => [g.at - g.w / 2, g.at + g.w / 2, g.lo, g.hi]);
/** Lays part of a sheet over a stretch of wall, r = [from, to, bottom, top]. `U` and `V` run 0 to 1 across the stretch, as you see it from outside. */
function lay(f: Face, s: "wear" | "murals", r: Rect, U: (t: number) => number, V: (t: number) => number, o: Laid) {
  const { k } = f, yaw = yawOf(f.side), right = f.side === "z+" || f.side === "x-", n: V3 = [Math.sin(yaw), 0, Math.cos(yaw)], back = !!o.flip !== k.mirrored;
  for (const [a, b, lo, hi] of around(r, holesIn(o.gaps))) {
    const P = (u: number, y: number) => spot(f, u, y, o.out ?? 0.005), T = (u: number, y: number): [number, number] => { const t = (u - r[0]) / (r[1] - r[0]); return [U(right === back ? 1 - t : t), V((y - r[2]) / (r[3] - r[2]))]; }, [l, e] = right ? [a, b] : [b, a];
    k.poly(s, [P(l, lo), P(e, lo), P(e, hi), P(l, hi)], n, [T(l, lo), T(e, lo), T(e, hi), T(l, hi)], o.tint, false, false); const q = k.batches.get(s)!; for (let i = 0; i < 4; i++) (q.fade ??= []).push(o.strength ?? 1);
  }
}
const picture = (f: Face, s: "wear" | "murals", [x, y, w, h, metres]: readonly [number, number, number, number, number], u: number, at: number, o: Laid) => { const W = o.wide ?? metres, H = (W * h) / w, e = 1.5; lay(f, s, [u - W / 2, u + W / 2, at - H / 2, at + H / 2], (t) => mix(x + e, x + w - e, t) / MARK_SHEET, (t) => 1 - mix(y + h - e, y + e, t) / MARK_SHEET, o); };
/** One thing off the `wear` sheet, centred on a wall at `u`, `y`. Tags, cracks and streaks take a `tint`. Flakes and fat letters have their own colours. 2 triangles. */
export const mark = (f: Face, id: MarkId, u: number, y: number, o: Laid = {}) => picture(f, "wear", MARKS[id], u, y, o);
/** A picture several metres wide, centred on a wall. Give it the wall's openings and it's painted round them. There are four, so use each once on a map. 2 triangles, and about 8 for each opening. */
export const mural = (f: Face, id: MuralId, u: number, y: number, o: Laid = {}) => picture(f, "murals", MURALS[id], u, y, o);
/** How big a mark or a mural is at its real size. */
export const sizeOf = (id: MarkId | MuralId, wide?: number): [w: number, h: number] => { const c = id in MARKS ? MARKS[id as MarkId] : MURALS[id as MuralId], w = wide ?? c[4]; return [w, (w * c[3]) / c[2]]; };
/** Dirt along the foot of a wall, runs from the top of it, or a coat of paint with a ragged top, from `a` to `b`. `y` is the bottom. However long it is, 2 triangles. `slide` starts it somewhere else along its pattern. */
export function strip(f: Face, id: "grime" | "runoff" | "coat", a: number, b: number, y: number, high: number, o: Omit<Laid, "wide"> & { slide?: number } = {}) {
  const [, top, , h, metres] = MARKS[id], U = (t: number) => (o.slide ?? 0) + (t * (b - a)) / metres, v = (p: number) => 1 - p / MARK_SHEET, own = (metres * h) / MARK_SHEET;
  if (id !== "coat") { lay(f, "wear", [a, b, y, y + high], U, (t) => v(mix(top + h - 2, top + 2, t)), o); return; }
  const neck = y + Math.max(0, high - own); lay(f, "wear", [a, b, neck, y + high], U, (t) => v(mix(top + h - 6, top + 2, t)), o); if (neck > y) lay(f, "wear", [a, b, y, neck], U, () => v(top + h - 6), o);
}

// ---------------------------------------------------------------- things on brackets

/** Draws without telling the bake or anybody's feet: it's too thin to matter to either. */
export function trim(k: Kit, draw: () => void) { const s = k.soup, n = [s.pos.length, s.surface.length, s.albedo.length, s.solid.length] as const; draw(); s.pos.length = n[0]; s.surface.length = n[1]; s.albedo.length = n[2]; s.solid.length = n[3]; }
/** Down from the gutter to a shoe that kicks out at the bottom. About 50 triangles, and 12 more for every 1.7 m. */
export function drainpipe(f: Face, u: number, y0: number, y1: number, tint = 0xa8a49a) {
  const m = paint("paint", tint), R = 0.045, O = 0.075; trim(f.k, () => { pole(f.k, m, spot(f, u, y0 + 0.24, O), spot(f, u, y1 - 0.2, O), R, false, 7); pole(f.k, m, spot(f, u, y0 + 0.26, O - 0.01), spot(f, u, y0 + 0.08, O + 0.12), R, false, 7); on(f, m.surf, u, y1 - 0.24, 0.09, 0.2, 0.2, 0.17, { tint }); for (let y = y0 + 0.55; y < y1 - 0.4; y += 1.7) on(f, "enamel", u, y, 0.05, 0.13, 0.04, 0.1, { tint: shade(tint, 0.7) }); });
}
/** A wire clipped along a wall through these points, hanging a little between them. 6 triangles a leg. */
export function wire(f: Face, points: [u: number, y: number][], o: { r?: number; sag?: number; out?: number } = {}) {
  const { r = 0.012, sag = 0, out = 0.02 } = o; trim(f.k, () => { for (let i = 0; i + 1 < points.length; i++) { const [a, b] = [points[i]!, points[i + 1]!], mid: [number, number] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sag]; for (const [p, q] of sag ? [[a, mid], [mid, b]] as const : [[a, b]] as const) pole(f.k, paint("rubber", 0x55565c), spot(f, p[0], p[1], out), spot(f, q[0], q[1], out), r, false, 3); } });
}
/** Two or three wires together from `a` to `b`, clipped every couple of metres. 12 triangles a wire for every 2 m. */
export function cables(f: Face, a: number, b: number, y: number, n = 2) {
  const legs = Math.max(1, Math.round(Math.abs(b - a) / 2)); for (let w = 0; w < n; w++) wire(f, Array.from({ length: legs + 1 }, (_, i) => [mix(a, b, i / legs), y - w * 0.045]), { sag: 0.03 + w * 0.035 });
}
/** Electricity meter with its pipe going up the wall. 60 triangles. */
export function meter(f: Face, u: number, y: number, up = 0.9, tint = 0xb8bab4) {
  trim(f.k, () => { on(f, "paint", u, y, 0.075, 0.3, 0.42, 0.15, { tint }); on(f, "paint", u, y + 0.4, 0.085, 0.34, 0.04, 0.2, { tint: shade(tint, 0.8) }); on(f, "pane", u, y + 0.21, 0.152, 0.17, 0.12, 0.012); on(f, "enamel", u - 0.08, y + 0.07, 0.152, 0.06, 0.06, 0.012, { tint: 0xc8503c }); pole(f.k, paint("paint", 0x8c8e8c), spot(f, u + 0.08, y + 0.42, 0.04), spot(f, u + 0.08, y + 0.42 + up, 0.04), 0.018, false, 5); });
}
/** Split unit on brackets, `y` its underside. It stands 40 cm out, so bullets and heads meet it, unless `solid` is false. 240 triangles, 12 in the bake. */
export function aircon(f: Face, u: number, y: number, o: { solid?: boolean; tint?: number } = {}) {
  const tint = o.tint ?? 0xe0ddd2, W = 0.84, H = 0.58, D = 0.3, O = 0.24, F = O + D / 2, c = u - 0.13, dark = 0x3c4044; trim(f.k, () => {
    on(f, "paint", u, y, O, W, H, D, { tint, bevel: 0.02 }); pole(f.k, paint("rubber", dark), spot(f, c, y + H / 2, F - 0.02), spot(f, c, y + H / 2, F + 0.006), 0.235, false, 16); pole(f.k, paint("paint", shade(tint, 0.8)), spot(f, c, y + H / 2, F), spot(f, c, y + H / 2, F + 0.02), 0.07, false, 8);
    for (let i = -2; i <= 2; i++) on(f, "paint", c, y + H / 2 + i * 0.085 - 0.006, F + 0.014, 2 * Math.sqrt(0.24 ** 2 - (i * 0.085) ** 2), 0.012, 0.01, { tint: shade(tint, 0.9) }); on(f, "rubber", u + 0.29, y + 0.1, F + 0.002, 0.16, H - 0.2, 0.004, { tint: 0x70747a });
    for (const e of [-0.3, 0.3]) on(f, "enamel", u + e, y - 0.05, 0.2, 0.04, 0.05, 0.4, { tint: 0x5a5c5e }); pole(f.k, paint("limewash", 0xd8d0c0), spot(f, u + 0.44, y + 0.16, 0.16), spot(f, u + 0.5, y - 0.12, 0.03), 0.022, false, 5);
  });
  if (o.solid ?? true) unseen(f.k, () => on(f, "shutter", u, y, F / 2, W, H, F, { solid: true, tint }));
}
/** Satellite dish on an arm, looking up and off to one side. 100 triangles. */
export function dish(f: Face, u: number, y: number, o: { r?: number; toward?: 1 | -1; tint?: number } = {}) {
  const { k } = f, r = o.r ?? 0.36, tint = o.tint ?? 0xd4d4ce, [nx, nz] = step(f.side), axis = unit([nx + (nz ? (o.toward ?? 1) * 0.7 : 0), 0.62, nz + (nx ? (o.toward ?? 1) * 0.7 : 0)]), [e, g] = frame(axis), c = spot(f, u, y + 0.12, 0.34), N = 12, ring = (i: number, rad: number, deep: number): V3 => { const a = (i / N) * Math.PI * 2; return add(add(add(c, e, Math.cos(a) * rad), g, Math.sin(a) * rad), axis, deep); };
  const face = (p: V3[], way: V3) => { let n = unit(cross(sub(p[1]!, p[0]!), sub(p[2]!, p[0]!))); if (dot(n, way) < 0) { p.reverse(); n = [-n[0], -n[1], -n[2]]; } k.poly("paint", p, n, p.map((q) => [q[0] + q[2], q[1]]), tint, false, false); };
  trim(k, () => {
    for (let i = 0; i < N; i++) for (const s of [1, -1]) { const w: V3 = [axis[0] * s, axis[1] * s, axis[2] * s]; face([ring(i, r, 0.1), ring(i + 1, r, 0.1), ring(i + 1, r * 0.5, 0.02), ring(i, r * 0.5, 0.02)], w); if (s > 0) face([add(c, axis, 0), ring(i, r * 0.5, 0.02), ring(i + 1, r * 0.5, 0.02)], w); }
    on(f, "enamel", u, y - 0.1, 0.015, 0.12, 0.22, 0.03, { tint: 0x7a7e80 }); rod(k, spot(f, u, y, 0.02), c, 0.02, 0x7a7e80, "enamel", 4); const eye = add(c, axis, r * 1.05); rod(k, ring(9, r * 0.96, 0.08), eye, 0.009, 0x7a7e80, "enamel", 3); k.box("paint", ...add(eye, [0, -0.03, 0]), 0.06, 0.06, 0.06, { solid: false, bevel: 0, tint: 0x6a6e72 });
  });
}
/** Iron bars over a window. Keep them for ones nobody uses: people and bullets go straight through. About 95 triangles. */
export function bars(f: Face, g: Pick<Gap, "at" | "w" | "lo" | "hi">, tint = 0x34383c) {
  const n = Math.max(3, Math.round(g.w / 0.15)); trim(f.k, () => { for (let i = 0; i <= n; i++) { const u = g.at - g.w / 2 + (g.w * i) / n; pole(f.k, paint("enamel", tint), spot(f, u, g.lo - 0.02, 0.13), spot(f, u, g.hi + 0.06, 0.13), 0.011, false, 4); } for (const t of [0.12, 0.88]) on(f, "enamel", g.at, mix(g.lo, g.hi, t), 0.115, g.w + 0.12, 0.03, 0.012, { tint }); });
}
/** Louvred vent, centred. 60 triangles. */
export function vent(f: Face, u: number, y: number, w = 0.42, h = 0.3, tint = 0xb4b0a6) {
  trim(f.k, () => { on(f, "enamel", u, y - h / 2, 0.02, w, h, 0.04, { tint }); on(f, "rubber", u, y - h / 2 + 0.03, 0.041, w - 0.06, h - 0.06, 0.004, { tint: 0x55585c }); for (let i = 0; i < 3; i++) on(f, "enamel", u, y - h / 2 + 0.05 + (i * (h - 0.08)) / 3, 0.05, w - 0.06, 0.035, 0.025, { tint: shade(tint, 0.92) }); });
}

// ---------------------------------------------------------------- whole walls

/** How much of each, from 0 to 1. Leave one out for a house people live in and don't paint often. */
export interface Weather {
  /** dirt along the bottom */ grime?: number; /** runs under sills and along the top */ streaks?: number; cracks?: number; /** plaster fallen off the brick */ brick?: number; /** patches the sun has bleached or the damp has darkened */ fade?: number;
  /** chance of a second coat that stops where an arm couldn't reach. Close to the wall's own colour, unless you give one */ coat?: number; coatTint?: number;
  /** names and fat letters */ tags?: number; /** drainpipes */ pipes?: number; /** meters, vents, dishes, wires and air conditioners */ clutter?: number; /** share of shut windows with bars */ bars?: number;
  /** the wall is where it is, so the same seed looks different on every one. Change it when you don't like what you got */ seed?: number;
  /** busy art stays this far above the wall's foot, so nobody's head is in front of it. Set it to where people stand when they stand somewhere else, or 0 where nobody does */ above?: number;
}
export interface OneWall extends Weather { from: number; to: number; y0: number; y1: number; /** what's in the wall, and anything else to keep off */ gaps?: readonly Gap[]; /** a mural that's already on it, as from, to, bottom, top. Nothing goes over it but dirt and cracks */ art?: Rect; /** plaster unless told */ wall?: Paint; upper?: Front["upper"]; foot?: number }

const PLASTER = new Set<SurfaceId>(["plaster", "clay", "ochre", "blue", "limewash", "rosePlaster", "flakedPlaster", "concrete", "mud"]), STONY = new Set<SurfaceId>([...PLASTER, "oldBrick", "tanBrick"]);
/** The last names and pictures used on a map, so two walls in a row never carry the same one. */
const last = new WeakMap<Kit, Map<string, unknown>>();
export type Dice = (from?: number, to?: number) => number;
/** Dice that belong to one wall and one purpose, so more cracks don't move the pipes, and none of it touches the kit's own. */
export function dice(...from: (string | number)[]): Dice { let h = 2166136261; for (const c of from.join("|")) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (a = 0, b = 1) => { h = (h + 0x6d2b79f5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return a + (((t ^ (t >>> 14)) >>> 0) / 4294967296) * (b - a); }; }
/** A paint, as the tint that gives a white mark the same colour. */
const matching = (m: Paint, by: number) => { const a = surfaceAlbedo(m.surf), t = hexLinear(m.tint); return [0, 1, 2].reduce((c, i) => { const v = Math.min(1, (a[i]! * t[i]! * by) / 0.88); return (c << 8) | Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)); }, 0); };

/** Ages one wall, and hangs on it what people hang on walls. Nothing covers an opening, and the same wall with the same seed comes out the same. Around 400 triangles for 10 m of a two-storey house, and 1,400 with everything at 1. */
export function weather(f: Face, o: OneWall) {
  const { k } = f, { from, to, y0, y1, gaps = [], above = 2.1, art } = o, foot = o.foot ?? 0, long = to - from, base = y0 + foot, wall = o.wall ?? paint("limewash"), at = (y: number) => (o.upper && y >= o.upper.y ? o.upper : wall); if (long < 0.8 || y1 - y0 < 1) return;
  const roll = (what: string) => dice(o.seed ?? 0, f.side, Math.round(f.at * 100), Math.round(from * 100), Math.round(y0 * 100), what), much = (n: number, r: Dice) => Math.floor(n + r()), used = last.get(k) ?? new Map<string, unknown>(); last.set(k, used);
  /** always takes one roll, so what was used before can only change a picture and never where anything stands */
  const pick = <T>(what: string, xs: readonly T[], r: Dice): T => { let i = Math.floor(r() * xs.length); if (xs.length > 1 && xs[i] === used.get(what)) i = (i + 1) % xs.length; used.set(what, xs[i]); return xs[i]!; };
  /** a picture stops at the openings, and at the edges of the wall */
  const cut: Gap[] = [...gaps, ...[from - 5, to + 5].map((at) => ({ at, w: 10, lo: y0 - 9, hi: y1 + 9 })), { at: (from + to) / 2, w: long, lo: y1, hi: y1 + 9 }, { at: (from + to) / 2, w: long, lo: y0 - 9, hi: y0 }];
  const busy: Rect[] = gaps.map((g) => [g.at - (g.reach ?? g.w / 2 + 0.16), g.at + (g.reach ?? g.w / 2 + 0.16), g.lo - 0.14, g.hi + 0.22]); if (art) busy.push(art);
  /** somewhere this much wall is free, or null */
  const room = (w: number, h: number, lo: number, hi: number, r: Dice): [u: number, y: number] | null => { for (let i = 0; i < 28; i++) { const u = r(from + 0.12 + w / 2, to - 0.12 - w / 2), y = r(lo + h / 2, hi - h / 2); if (long < w + 0.24 || hi - lo < h) return null; if (!busy.some((b) => u + w / 2 > b[0] && u - w / 2 < b[1] && y + h / 2 > b[2] && y - h / 2 < b[3])) { busy.push([u - w / 2, u + w / 2, y - h / 2, y + h / 2]); return [u, y]; } } return null; };
  let r = roll("pipes"); const pipes = o.pipes ?? 0.5;
  // a pipe goes down near a corner, where the roof drains to
  for (const [u, n] of [[from + 0.24, 0], [to - 0.24, 1]] as const) { const rusty = r(), yes = r() < pipes * (n ? 0.45 : 0.8); if (!yes || long < 2.4 || busy.some((b) => u > b[0] - 0.1 && u < b[1] + 0.1)) continue; busy.push([u - 0.14, u + 0.14, y0, y1]); drainpipe(f, u, y0, y1 - 0.04, [0xb0aca0, 0x8a8f90, 0x9a6a50, matching(at(y1), 0.8)][Math.floor(rusty * 4)]); if (o.streaks !== 0) mark(f, "streakB", u, y0 + foot + 0.5, { wide: 0.5, tint: DIRT, strength: 0.35, gaps: cut }); }
  const clutter = o.clutter ?? 0.4; r = roll("clutter"); const rust: [u: number, y: number][] = [];
  for (let i = much((clutter * long) / 7, r); i > 0; i--) { const p = room(1, 0.72, base + 2.35, y1 - 0.15, r), t = r(); if (p) { aircon(f, p[0], p[1] - 0.27, { tint: t < 0.5 ? 0xe4e0d4 : t < 0.8 ? 0xcfcabc : 0xb8b4a8 }); rust.push([p[0] + (t - 0.5) * 0.5, p[1] - 0.32]); } }
  for (let i = much((clutter * long) / 11, r); i > 0; i--) { const p = room(0.9, 0.9, base + 2.3, y1 - 0.05, r), t = r(); if (p) dish(f, p[0], p[1] - 0.15, { r: 0.3 + t * 0.12, toward: r() < 0.5 ? 1 : -1 }); }
  if (r() < clutter * 1.2) { const p = room(0.4, 1.4, base + 0.7, base + 2.4, r); if (p) { meter(f, p[0], p[1] - 0.5, 0.85); if (r() < 0.5) meter(f, p[0] + 0.36, p[1] - 0.5, 0.85, 0x9a9e98); } }
  for (let i = much((clutter * long) / 9, r); i > 0; i--) { const p = room(0.5, 0.4, base + 0.15, y1 - 0.3, r); if (p) vent(f, p[0], p[1]); }
  if (r() < clutter * 1.4) { const y = Math.min(y1 - 0.25, y0 + 2.75) + r(-0.1, 0.08); if (!gaps.some((g) => g.lo < y + 0.1 && g.hi > y - 0.25)) { cables(f, from + 0.1, to - 0.1, y, r() < 0.4 ? 3 : 2); const u = r(from + 0.6, to - 0.6); if (y1 - y > 1.2 && !gaps.some((g) => Math.abs(g.at - u) < g.w / 2 + 0.4)) wire(f, [[u, y], [u + 0.05, y1 - 0.1]]); } }
  const barred = o.bars ?? 0.25; r = roll("bars"); for (const g of gaps) if (r() < barred && g.shut && !g.door && g.hi - y0 < 3.4) bars(f, g);

  // what's under the paint comes first, then what's painted on, then the dirt over all of it
  const fade = art ? 0 : o.fade ?? 0.5; r = roll("fade"); for (let i = much((fade * long * (y1 - y0)) / 11, r); i > 0; i--) { const w = Math.min(long, r(2.6, 5)), t = r(), u = r(from + w / 2, to - w / 2), h = w / 2; if (y1 - base > h) mark(f, "blotch", u, r(base + h / 2, y1 - h / 2), { wide: w, tint: t < 0.55 ? 0xfff8ea : 0x5a4a3c, strength: (t < 0.55 ? 0.2 : 0.17) * r(0.7, 1.1), flip: r() < 0.5, gaps: cut }); }
  r = roll("coat"); if (!art && r() < (o.coat ?? 0.35) && PLASTER.has(wall.surf)) { const high = Math.min(o.upper ? o.upper.y - base - 0.05 : y1 - base, r(1.1, 1.9) - foot * 0.5), t = r(); if (high > 0.5) strip(f, "coat", from, to, base, high, { tint: o.coatTint ?? matching(wall, t < 0.6 ? 0.74 : 1.22), strength: 0.94, slide: r(), gaps }); }
  const brick = art ? 0 : o.brick ?? 0.6; r = roll("brick"); for (let i = much((brick * long) / 4.5, r); i > 0; i--) {
    const t = r(), id = pick("flake", FLAKES, r), W = sizeOf(id)[0] * r(0.6, 1), [w, h] = sizeOf(id, W), u = r(from + w * 0.3, to - w * 0.3), flip = r() < 0.5, low = foot === 0 && t < 0.4, y = low ? 0 : r() < 0.55 ? r(y1 - h * 0.7, y1 - h * 0.42) : r(base + Math.min(1.9, (y1 - base) * 0.6) + h * 0.2, y1 - h / 2);
    if (low) { const [a, b] = sizeOf("flakeLow", r(1.2, 2.3)); mark(f, "flakeLow", Math.min(to - a / 2, Math.max(from + a / 2, u)), y0 + b / 2 - 0.02, { wide: a, flip, gaps: cut }); } else if (PLASTER.has(at(y).surf) && PLASTER.has(at(y - h / 2).surf)) mark(f, id, u, y, { wide: w, flip, gaps: cut });
  }
  const cracks = o.cracks ?? 0.6; r = roll("cracks"); if (STONY.has(wall.surf)) {
    // they start where a wall is weakest: the corners of its openings, and the top edge
    for (const g of gaps) for (const e of [-1, 1] as const) { const yes = r() < cracks * 0.4, w = r(0.9, 1.7), up = r() < 0.4; if (yes && STONY.has(at(up ? g.hi : g.lo).surf)) { const u = g.at + e * (g.w / 2 + 0.1 + w * 0.42), y = up ? g.hi + 0.1 + w * 0.2 : g.lo - 0.1 - w * 0.42, id = up ? "crackD" : "crackA", leans = (f.side === "z+" || f.side === "x-") === (e > 0); if (u - w / 2 > from && u + w / 2 < to && y - w / 2 > base - 0.4) mark(f, id, u, y, { wide: w, tint: HAIR, strength: 0.85, flip: k.mirrored !== (up ? leans : !leans), gaps: cut }); } }
    for (let i = much((cracks * long) / 7, r); i > 0; i--) { const w = r(0.8, 1.3), h = w * 2, u = r(from + w / 2, to - w / 2), flip = r() < 0.5; if (STONY.has(at(y1).surf)) mark(f, "crackB", u, Math.max(base + h / 2, y1 - h / 2 - 0.02), { wide: w, tint: HAIR, strength: 0.8, flip, gaps: cut }); }
  }
  const tags = o.tags ?? 0.35, lo = Math.max(base, y0 + above); r = roll("tags");
  if (r() < tags) { const id = pick("throw", THROW_UPS, r); for (const s of [1, 0.8, 0.62]) { const [w, h] = sizeOf(id, 2.6 * s), p = room(w, h, lo, y1 - 0.05, r); if (p) { mark(f, id, p[0], p[1], { wide: w, strength: 0.96 }); break; } } }
  for (let i = much((tags * long) / 3.2, r); i > 0; i--) { const id = pick("tag", TAGS, r), [w, h] = sizeOf(id, r(0.8, 1.5)), ink = pick("ink", INKS, r), p = room(w, h * 0.9, lo, y1 - 0.05, r); if (p) mark(f, id, p[0], p[1], { wide: w, tint: ink, strength: 0.92 }); }

  const streaks = o.streaks ?? 0.75; r = roll("streaks"); if (streaks > 0) {
    strip(f, "runoff", from, to, y1 - 0.95, 0.95, { tint: DIRT, strength: Math.min(1, 1.1 * streaks), slide: r(), gaps });
    for (const g of gaps) { const yes = r() < 0.45 + streaks * 0.6, w = g.w * r(0.55, 1) + 0.2, h = r(0.7, 1.5) * (0.6 + streaks * 0.6), id = pick("streak", STREAKS, r), u = g.at + r(-0.15, 0.15), bottom = Math.max(base, g.lo - 0.08 - h); if (!yes || g.door || g.lo - bottom < 0.3) continue; const [x, y, cw, ch] = MARKS[id]; lay(f, "wear", [u - w / 2, u + w / 2, bottom, g.lo - 0.08], (t) => mix(x + 1.5, x + cw - 1.5, t) / MARK_SHEET, (t) => 1 - mix(y + ch - 2, y + 2, t) / MARK_SHEET, { tint: DIRT, strength: Math.min(1, 1.15 * streaks), gaps: cut }); }
    for (const [u, y] of rust) mark(f, "streakC", u, y - 0.42, { wide: 0.42, tint: 0x6a3a20, strength: 0.7 * streaks, gaps: cut });
  }
  const grime = o.grime ?? 0.75; r = roll("grime"); if (grime > 0) { const slide = r(), h = 0.45 + grime * 0.6, doors = gaps.map((g) => (g.door ? { ...g, w: g.w + 0.28 } : g)); if (foot) strip(f, "grime", from, to, y0, foot - 0.07, { tint: DIRT, strength: 0.3 + 0.6 * grime, slide, gaps: doors, out: 0.075 }); else strip(f, "grime", from, to, y0, h, { tint: DIRT, strength: 0.25 + 0.65 * grime, slide, gaps: doors }); }
}
/** Where a picture is least cut up by windows, and how big. It would rather shrink by a quarter than lose a corner. */
function clearest(id: MuralId, w: { from: number; to: number; y0: number; y1: number }, gaps: readonly Gap[], above: number, most: number) {
  let best = { u: (w.from + w.to) / 2, y: (w.y0 + w.y1) / 2, wide: most }, cost = Infinity;
  for (const s of [1, 0.88, 0.76, 0.64]) { const [a, h] = sizeOf(id, most * s), lo = Math.min(w.y0 + above, w.y1 - 0.1 - h) + h / 2, hi = w.y1 - 0.1 - h / 2; if (lo - h / 2 < w.y0) continue;
    for (let i = 0; i <= 16; i++) for (let j = 0; j <= 6; j++) { const u = mix(w.from + 0.1 + a / 2, w.to - 0.1 - a / 2, i / 16), y = mix(lo, hi, j / 6), lost = gaps.reduce((t, g) => t + Math.max(0, Math.min(u + a / 2, g.at + g.w / 2) - Math.max(u - a / 2, g.at - g.w / 2)) * Math.max(0, Math.min(y + h / 2, g.hi) - Math.max(y - h / 2, g.lo)), 0), c = (lost / (a * h)) * 4 + (1 - s) + Math.abs(i - 8) * 0.004 + Math.abs(j - 3) * 0.004; if (c < cost) { cost = c; best = { u, y, wide: a }; } } }
  return best;
}
/** Ages every outside wall of a building, straight after you've drawn it: `weatherHouse(building(k, ...), { tags: 0.6 })`. Around 1,800 triangles for a house of two storeys, or 170 with `clutter`, `pipes` and `bars` at 0. */
export function weatherHouse(b: Pick<Built, "fronts">, o: Weather & { /** only these walls */ sides?: readonly Dir[]; /** stretches with another building against them: side, from, to */ hidden?: readonly [Dir, number, number][]; /** more to keep off, such as a balcony or an awning */ keep?: readonly (Gap & { side: Dir })[]; /** one of the big ones, on this side. `at` is where its middle is, along the wall and up it. Without that it goes where the fewest windows are in the way */ mural?: { id: MuralId; side: Dir; at?: [u: number, y: number]; wide?: number } } = {}) {
  const { sides, hidden = [], keep = [], mural: m, ...how } = o;
  for (const { face: f, ...w } of b.fronts) {
    if (sides && !sides.includes(f.side)) continue; let { from, to } = w; for (const [d, a, c] of hidden) if (d === f.side) { if (a <= from + 0.05) from = Math.max(from, c); else if (c >= to - 0.05) to = Math.min(to, a); } const gaps = [...w.gaps, ...keep.filter((g) => g.side === f.side), ...hidden.filter(([d, a, c]) => d === f.side && a > from && c < to).map(([, a, c]): Gap => ({ at: (a + c) / 2, w: c - a, lo: w.y0 - 1, hi: w.y1 + 1 }))]; if (to - from < 0.8) continue;
    let art: Rect | undefined; if (m?.side === f.side) { const most = Math.min(m.wide ?? sizeOf(m.id)[0], to - from - 0.2), spot = m.at ? { u: m.at[0], y: m.at[1], wide: most } : clearest(m.id, { ...w, from, to }, gaps, how.above ?? 2.1, most), { u, y } = spot, [mw, mh] = sizeOf(m.id, spot.wide); mural(f, m.id, u, y, { wide: mw, gaps }); art = [u - mw / 2, u + mw / 2, y - mh / 2, y + mh / 2]; }
    weather(f, { ...w, ...how, from, to, gaps, art });
  }
}
