/** The small tools everything in the killhouse is drawn with. They draw only the faces that can be seen, and only for the picture: `block` is what feet, bullets and the light know about. */
import { linear, vertex, type Kit } from "../../kit";
import type { SurfaceId } from "../../surfaces";
import { surfaceOf } from "../../surfaces";
import { sign, yawOf, type Dir, type V2, type V3 } from "../../parts/forms";
import type { Luck } from "../../parts/hand";
import { batch, hash } from "../../parts/mesh";
import { write } from "../../parts/odds";

/** x0, x1, y0, y1, z0, z1 */
export type Six = readonly [number, number, number, number, number, number];
const CORNERS = [[5, 1, 3, 7], [0, 4, 6, 2], [6, 7, 3, 2], [0, 1, 5, 4], [4, 5, 7, 6], [1, 0, 2, 3]] as const, NAMES = "XxYyZz";
/** One plain box for feet, bullets and the bake. Nothing is drawn. */
export function block(k: Kit, s: SurfaceId, q: Six, tint = 0xffffff, solid = true) {
  const c = linear(tint), P = (i: number): V3 => [q[i & 1 ? 1 : 0], q[i & 2 ? 3 : 2], q[i & 4 ? 5 : 4]];
  for (const [a, b, d, e] of CORNERS) { k.tri(s, P(a), P(b), P(d), c, solid); k.tri(s, P(a), P(d), P(e), c, solid); }
}
/** Clean stretches of the birch scan, with no joint in them: from, how far across and how far along, in parts of the scan. */
const CLEAN = [0.642, 0.212, 0.108, 0.642] as const, ACROSS = 0.084;
/** The scan is of old orange boards. This takes it to fresh birch, whatever colour is laid over it. */
export const PALE: V3 = [1.42, 1.86, 2.55];
export const pale = (c: Readonly<V3>): V3 => [c[0] * PALE[0], c[1] * PALE[1], c[2] * PALE[2]];
const grainy = (s: SurfaceId) => s === "woodLight" || s === "wood";
/** A box with only the faces named in `show`: X is +x and x is -x, and so on. Wood runs its grain the long way. 2 triangles a face. */
export function box(g: Kit, s: SurfaceId, q: Six, tint: number, show = "XxYZz") {
  const b = batch(g, s), c = s === "woodLight" ? pale(linear(tint)) : linear(tint), tile = surfaceOf(s).tile, size = [q[1] - q[0], q[3] - q[2], q[5] - q[4]], grain = grainy(s), long = size[0]! >= size[1]! && size[0]! >= size[2]! ? 0 : size[1]! >= size[2]! ? 1 : 2, r = grain ? hash(Math.round(q[0] * 97 + q[4] * 41), Math.round(q[2] * 53 + q[5] * 19)) : 0, v0 = CLEAN[Math.floor(r * 4)]!, birch = s === "woodLight";
  for (const f of show) {
    const i = NAMES.indexOf(f), ax = i >> 1, n = i & 1 ? -1 : 1, base = b.pos.length / 3;
    for (const j of CORNERS[i]!) {
      const x = q[j & 1 ? 1 : 0], y = q[j & 2 ? 3 : 2], z = q[j & 4 ? 5 : 4]; let u: number, v: number;
      if (grain) { const l = ax === long ? (long + 1) % 3 : long, o = 3 - ax - l, at = [x - q[0], y - q[2], z - q[4]]; u = r + (at[l]! / tile) * 0.8; v = birch ? v0 + (at[o]! / Math.max(size[o]!, tile * ACROSS)) * ACROSS : r + at[o]! / tile; if (birch) u = ((r * 8) % 1 < 0.5 ? 0.03 : 0.51) + (at[l]! / Math.max(size[l]!, tile)) * 0.45; }
      else { u = (ax === 0 ? z : x) / tile; v = (ax === 1 ? z : y) / tile; }
      vertex(b, x, y, z, ax === 0 ? n : 0, ax === 1 ? n : 0, ax === 2 ? n : 0, u, v, c);
    }
    b.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
}

/** Somewhere flat to draw: `a` runs to the right for whoever looks at it, `b` up, `o` out toward them. */
export interface Flat { P(a: number, b: number, o?: number): V3; right: V3; n: V3; /** `a` runs to the left instead, for the back of something that's drawn the same on both sides */ flip?: boolean }
/** The face of a wall, from its point `u`, `y` on. */
export function wall(side: Dir, at: number, u: number, y = 0): Flat {
  const yaw = yawOf(side), c = Math.round(Math.cos(yaw)), s = Math.round(Math.sin(yaw)), g = sign(side);
  return { right: [c, 0, -s], n: [s, 0, c], P: side[0] === "x" ? (a, b, o = 0) => [at + g * o, y + b, u - s * a] : (a, b, o = 0) => [u + c * a, y + b, at + g * o] };
}
/** The front of a piece of furniture drawn looking along +z. */
export const front = (z: number, x = 0, y = 0): Flat => ({ right: [1, 0, 0], n: [0, 0, 1], P: (a, b, o = 0) => [x + a, y + b, z + o] });
/** Its right-hand end, and its left-hand one. */
export const endOn = (x: number, way: 1 | -1, z = 0, y = 0): Flat => ({ right: [0, 0, -way], n: [way, 0, 0], P: (a, b, o = 0) => [x + way * o, y + b, z - way * a] });
/** The top of something, read by whoever stands at its +z side. */
export const top = (y: number, x = 0, z = 0, yaw = 0): Flat => { const c = Math.cos(yaw), s = Math.sin(yaw); return { right: [c, 0, -s], n: [0, 1, 0], P: (a, b, o = 0) => [x + c * a - s * b, y + o, z - s * a - c * b] }; };

const upOf = (f: Flat): V3 => { const p = f.P(0, 0), q = f.P(0, 1); return [q[0] - p[0], q[1] - p[1], q[2] - p[2]]; };

/** Any convex shape on it, corners counter-clockwise. */
export function shape(g: Kit, f: Flat, s: SurfaceId, pts: readonly V2[], o: number, tint: number | ((p: V2, i: number) => Readonly<V3>)) {
  const b = batch(g, s), base = b.pos.length / 3, tile = surfaceOf(s).tile, birch = s === "woodLight", one = typeof tint === "number" ? (birch ? pale(linear(tint)) : linear(tint)) : null;
  pts.forEach((p, i) => { const q = f.P(p[0], p[1], o); vertex(b, q[0], q[1], q[2], f.n[0], f.n[1], f.n[2], birch ? 0.2 + p[0] * 0.4 : p[0] / tile, birch ? 0.65 + p[1] * 0.03 : p[1] / tile, one ?? (tint as (p: V2, i: number) => Readonly<V3>)(p, i)); });
  for (let i = 1; i < pts.length - 1; i++) if (f.flip) b.idx.push(base, base + i + 1, base + i); else b.idx.push(base, base + i, base + i + 1);
}
/** A rectangle on it. */
export const rect = (g: Kit, f: Flat, s: SurfaceId, a0: number, b0: number, a1: number, b1: number, o: number, tint: number | ((p: V2, i: number) => Readonly<V3>)) => shape(g, f, s, [[a0, b0], [a1, b0], [a1, b1], [a0, b1]], o, tint);
/** A straight stroke `w` wide. */
export const line = (g: Kit, f: Flat, a: V2, b: V2, w: number, o: number, tint: number, s: SurfaceId = "paint") => { const x = b[0] - a[0], y = b[1] - a[1], L = Math.hypot(x, y) || 1, p = (-y / L) * w / 2, q = (x / L) * w / 2; shape(g, f, s, [[a[0] - p, a[1] - q], [b[0] - p, b[1] - q], [b[0] + p, b[1] + q], [a[0] + p, a[1] + q]], o, tint); };
/** A disc, or an oval, `n` - 2 triangles. */
export const disc = (g: Kit, f: Flat, a: number, b: number, r: number, o: number, tint: number, n = 12, ry = r, turn = 0, s: SurfaceId = "paint") => shape(g, f, s, Array.from({ length: n }, (_, i): V2 => { const t = turn + (i / n) * Math.PI * 2; return [a + Math.cos(t) * r, b + Math.sin(t) * ry]; }), o, tint);
/** What's left of a disc with a smaller one taken out of it. 2 `n` triangles, and nothing hides under them. */
export function ring(g: Kit, f: Flat, a: number, b: number, r0: number, r1: number, o: number, tint: number, n = 16, s: SurfaceId = "paint") {
  const q = batch(g, s), base = q.pos.length / 3, c = linear(tint), tile = surfaceOf(s).tile;
  for (let i = 0; i <= n; i++) for (const r of [r0, r1]) { const t = (i / n) * Math.PI * 2, x = a + Math.cos(t) * r, y = b + Math.sin(t) * r, p = f.P(x, y, o); vertex(q, p[0], p[1], p[2], f.n[0], f.n[1], f.n[2], x / tile, y / tile, c); }
  for (let i = 0; i < n; i++) { const j = base + i * 2; if (f.flip) q.idx.push(j, j + 3, j + 1, j, j + 2, j + 3); else q.idx.push(j, j + 1, j + 3, j, j + 3, j + 2); }
}
/** Hand lettering, its middle at `a`, `b`. */
export const say = (g: Kit, f: Flat, text: string, a: number, b: number, high: number, tint: number, o = 0.004, l?: Luck, thick?: number) => { write(g, text, f.P(a, b, o), f.right, upOf(f), high, tint, { middle: true, l, thick }); };
/** A bullet went in here: a pale tear with a black middle. 6 triangles. */
export function hole(g: Kit, f: Flat, a: number, b: number, o: number, l: Luck, r = 0.012) { const t = l(0, 6); disc(g, f, a, b, r * l(1.7, 2.6), o, 0xf8e4bc, 4, r * l(1.5, 2.8), t); disc(g, f, a, b, r, o + 0.0015, 0x14100c, 6); }
/** Lifts a rectangle off its wall by `d`: a front, and the edges named in `show` (l, r, t, b). */
export function slabOn(g: Kit, f: Flat, s: SurfaceId, a0: number, b0: number, a1: number, b1: number, o: number, d: number, tint: number, show = "lrt", front = true) {
  if (front) rect(g, f, s, a0, b0, a1, b1, o + d, tint); const b = batch(g, s), c = s === "woodLight" ? pale(linear(tint)) : linear(tint), tile = surfaceOf(s).tile;
  const edge = (p: V2, q: V2, n: V3) => { const base = b.pos.length / 3; ([[p, 0], [q, 0], [q, d], [p, d]] as const).forEach(([w, e]) => { const v = f.P(w[0], w[1], o + e); vertex(b, v[0], v[1], v[2], n[0], n[1], n[2], (w[0] + w[1]) / tile, e / tile, c); }); b.idx.push(base, base + 1, base + 2, base, base + 2, base + 3); }, R = f.right, U = upOf(f), neg = (v: V3): V3 => [-v[0], -v[1], -v[2]];
  for (const e of show) if (e === "b") edge([a0, b0], [a1, b0], neg(U)); else if (e === "r") edge([a1, b0], [a1, b1], R); else if (e === "t") edge([a1, b1], [a0, b1], U); else edge([a0, b1], [a0, b0], neg(R));
}

/** A coat on a peg at `a`, `b0`, `h` long. 60 triangles. */
export const jacket = (g: Kit, f: Flat, a: number, b0: number, h: number, tint: number) => { const b = batch(g, "cloth"), c = linear(tint) as V3, rows: [number, number][] = [[0.0, 0.05], [-0.07, 0.16], [-h * 0.5, 0.14], [-h, 0.17]], N = 6, o = b.pos.length / 3; for (const [y, w] of rows) for (let i = 0; i <= N; i++) { const t = -1 + (2 * i) / N, d = Math.sqrt(Math.max(0, 1 - t * t)) * 0.075 + 0.012, q = 0.7 + 0.35 * (i % 2) * (y < -0.1 ? 1 : 0.6), p = f.P(a + t * w, b0 + y, d); vertex(b, p[0], p[1], p[2], f.n[0] * 0.8 + f.right[0] * t * 0.6, 0, f.n[2] * 0.8 + f.right[2] * t * 0.6, t, y, [c[0] * q, c[1] * q, c[2] * q]); } for (let r = 0; r + 1 < rows.length; r++) for (let i = 0; i < N; i++) { const q = o + r * (N + 1) + i, d = q + N + 1; b.idx.push(q, d, d + 1, q, d + 1, q + 1); } line(g, f, [a, b0 - 0.05], [a, b0 - h + 0.02], 0.008, 0.09, 0x1c1e20); for (const s of [-1, 1]) rect(g, f, "cloth", a + s * 0.085 - 0.045, b0 - h * 0.72, a + s * 0.085 + 0.045, b0 - h * 0.55, 0.078, tint); };
