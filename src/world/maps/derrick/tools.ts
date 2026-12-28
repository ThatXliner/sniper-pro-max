/** Small shapes the rig's machinery is put together from. Drawn only: call them on the kit that `seen` or `instead` hands you. */
import type { Kit } from "../../kit";
import { MARKS, MARK_SHEET, type MarkId } from "../../marks";
import { lathe, type Lathe } from "../../parts/hand";
import { add, batch, cross, frame, hash, rgb, skin, sub, unit, type V2, type V3 } from "../../parts/mesh";
import { vertex } from "../../kit";
import type { SurfaceId } from "../../surfaces";

export const DARK = 0x2c2e30, STEEL = 0x7c8084, BRASS = 0xc8a04a, WHITE = 0xe8e0d0, TAU = Math.PI * 2;
export const S: SurfaceId = "shipPaint", P: SurfaceId = "paint";
const c3 = (hex: number, f = 1) => rgb(hex, f);

/** One length of pipe in a rack. */
export interface Pipe { x: number; y: number; z0: number; z1: number; tint: number }

/** Turned on a lathe about a line from `p` towards `dir`. The outline is [radius, how far along]. */
export function spun(g: Kit, s: SurfaceId, p: V3, dir: V3, line: readonly V2[], seg: number, tint: Lathe["tint"], o: Omit<Lathe, "seg" | "tint" | "yaw" | "pitch"> = {}) { const d = unit(dir); lathe(g, s, p, line, { ...o, seg, tint, yaw: Math.atan2(d[0], d[2]), pitch: Math.acos(Math.max(-1, Math.min(1, d[1]))) }); }
/** A nut or a rivet head. 15 triangles. */
export const stud = (g: Kit, p: V3, dir: V3, r = 0.028, h = 0.03, tint = STEEL) => spun(g, P, p, dir, [[r, 0], [r * 0.92, h], [0, h]], 5, tint);
/** Nuts in a ring round `p`. */
export function studs(g: Kit, p: V3, dir: V3, R: number, n: number, r = 0.028, h = 0.03, tint = STEEL, from = 0) { const [e, f] = frame(unit(dir)); for (let i = 0; i < n; i++) { const a = from + (i / n) * TAU; stud(g, add(add(p, e, Math.cos(a) * R), f, Math.sin(a) * R), dir, r, h, tint); } }
/** A rod with four sides bent round `c`, from angle `a` to `b`, in the plane of `e` and `f`. */
export function arc(g: Kit, s: SurfaceId, c: V3, e: V3, f: V3, R: number, a: number, b: number, n: number, thick: number, tint: number, sides = 4) {
  const B = batch(g, s), t = c3(tint), up = unit(cross(e, f)), base = B.pos.length / 3; for (let i = 0; i <= n; i++) { const q = a + ((b - a) * i) / n, out = add(add([0, 0, 0], e, Math.cos(q)), f, Math.sin(q)), p = add(c, out, R); for (let j = 0; j < sides; j++) { const w = ((j + 0.5) / sides) * TAU, m = add(add([0, 0, 0], out, Math.cos(w)), up, Math.sin(w)), v = add(p, m, thick); vertex(B, v[0], v[1], v[2], m[0], m[1], m[2], q * R, j * 0.1, t); } }
  for (let i = 0; i < n; i++) for (let j = 0; j < sides; j++) { const p = base + i * sides + j, q = base + i * sides + ((j + 1) % sides); B.idx.push(p, p + sides, q, q, p + sides, q + sides); }
}
/** A straight thin rod with no ends. */
export function rodOf(g: Kit, s: SurfaceId, a: V3, b: V3, r: number, tint: number, sides = 4) {
  const B = batch(g, s), t = c3(tint), d = unit(sub(b, a)), [e, f] = frame(d), base = B.pos.length / 3, L = Math.hypot(...sub(b, a)); for (const [p, v] of [[a, 0], [b, L]] as const) for (let j = 0; j < sides; j++) { const w = (j / sides) * TAU, m = add(add([0, 0, 0], e, Math.cos(w)), f, Math.sin(w)), q = add(p, m, r); vertex(B, q[0], q[1], q[2], m[0], m[1], m[2], j * 0.1, v, t); }
  for (let j = 0; j < sides; j++) { const p = base + j, q = base + ((j + 1) % sides); B.idx.push(p, q, p + sides, q, q + sides, p + sides); }
}
/** A valve wheel: a rim, two bars across and a nut. About 95 triangles. */
export function wheel(g: Kit, p: V3, dir: V3, R: number, tint: number) { const d = unit(dir), [e, f] = frame(d); arc(g, P, p, e, f, R, 0, TAU, 10, R * 0.09, tint, 3); for (const v of [e, f]) rodOf(g, P, add(p, v, -R), add(p, v, R), R * 0.065, tint, 3); stud(g, add(p, d, -0.02), d, R * 0.2, 0.05, STEEL); }
/** Two flanges bolted face to face on a pipe `r` thick. */
export function flange(g: Kit, p: V3, dir: V3, r: number, tint: number, bolts = 6) { const d = unit(dir); spun(g, S, p, d, [[r, -0.045], [r * 1.6, -0.045], [r * 1.6, 0.045], [r, 0.045]], 12, tint); studs(g, add(p, d, 0.045), d, r * 1.32, bolts, 0.02, 0.022); }
/** A box from its edges, without the side it stands on. `bevel` rounds it. */
export function block(g: Kit, s: SurfaceId, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tint: number, bevel = 0) { g.slab(s, x0, x1, y0, y1, z0, z1, { bevel, tint, solid: false }); if (bevel) return; const b = g.batches.get(s)!; /* the underside is the fourth of the six */ b.idx.splice(b.idx.length - 18, 6); }
/** A flat four-cornered plate, corners counter-clockwise as you look at it. */
export function plate(g: Kit, s: SurfaceId, q: V3[], tint: number) { const n = unit(cross(sub(q[1]!, q[0]!), sub(q[2]!, q[0]!))), u = unit(sub(q[1]!, q[0]!)), v = cross(n, u); g.poly(s, q, n, q.map((p): V2 => { const d = sub(p, q[0]!); return [d[0] * u[0] + d[1] * u[1] + d[2] * u[2] + q[0]![0], d[0] * v[0] + d[1] * v[1] + d[2] * v[2] + q[0]![1]]; }), tint, false, false); }
/** Something off the `wear` sheet laid on a floor: a spill, a scorch, a scrape. 2 triangles. */
export function spill(g: Kit, id: MarkId, p: V3, w: number, d: number, yaw: number, tint: number, strength = 0.8) {
  const [x, y, pw, ph] = MARKS[id], c = Math.cos(yaw), s = Math.sin(yaw), at = (a: number, b: number): V3 => [p[0] + (c * a * w + s * b * d) / 2, p[1], p[2] + (-s * a * w + c * b * d) / 2], tile = 1, U = (a: number) => (((x + 2 + (a > 0 ? pw - 4 : 0)) / MARK_SHEET) * tile), V = (b: number) => (1 - (y + 2 + (b > 0 ? ph - 4 : 0)) / MARK_SHEET) * tile;
  g.poly("wear", [at(-1, 1), at(1, 1), at(1, -1), at(-1, -1)], [0, 1, 0], [[U(-1), V(1)], [U(1), V(1)], [U(1), V(-1)], [U(-1), V(-1)]], tint, false, false); const b = g.batches.get("wear")!; for (let i = 0; i < 4; i++) (b.fade ??= []).push(strength);
}
/** A pipe you can look into the end of. `cap` puts a plastic thread cover over that end instead. */
export function pipe(g: Kit, a: V3, dir: V3, L: number, r: number, seg: number, tint: number, o: { /** a thicker joint at the far end */ joint?: boolean; caps?: readonly [near: number | null, far: number | null]; near?: boolean } = {}) {
  const [near, far] = o.caps ?? [null, null], t = c3(tint), worn = c3(tint, 1.5), ink: V3 = [0.012, 0.011, 0.01], R = r * 1.16, line: V2[] = [], ink3: V3[] = [], put = (q: number, y: number, col: V3) => { line.push([q, y]); ink3.push(col); };
  if (near === null && o.near !== false) { put(0, 0.3, ink); put(r * 0.76, 0, ink); put(r, 0, worn); } else put(r, 0, t);
  if (o.joint) { put(r, L - 0.42, t); put(R, L - 0.36, t); put(R, L, worn); } else put(r, L, t);
  if (far === null) { const q = o.joint ? R : r; put(q * 0.7, L, ink); put(0, L - 0.3, ink); }
  spun(g, S, a, dir, line, seg, (_, j) => ink3[j]!); const cover = (p: V3, d: V3, hex: number, q: number) => spun(g, P, p, d, [[q * 1.05, -0.1], [q * 1.07, 0.025], [q * 0.5, 0.03], [0, 0.03]], seg, hex);
  if (near !== null) cover(a, [-dir[0], -dir[1], -dir[2]], near, r); if (far !== null) cover(add(a, unit(dir), L), dir, far, o.joint ? R : r);
}
/** A bent sheet drawn from one side, the colour going from corner to corner. */
export const sheet = (g: Kit, s: SurfaceId, rows: V3[][], tint: number, flip = false) => skin(g, s, rows, { solid: false, soup: false, tint, flip, crease: 0.3 });
export { add, hash, rgb, unit, type V2, type V3 };
