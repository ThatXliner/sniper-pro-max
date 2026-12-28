import type { Kit } from "../kit";
import type { SurfaceId } from "../surfaces";
import { barrier, unseen } from "../steelwork";

export type V2 = [number, number];
export type V3 = [number, number, number];
/** Which way a wall faces, or a stair climbs. */
export type Dir = "x+" | "x-" | "z+" | "z-";
export type BoxOpts = NonNullable<Parameters<Kit["box"]>[7]>;
/** What something is made of, and the colour laid over it. */
export interface Paint { surf: SurfaceId; tint: number }
export const paint = (surf: SurfaceId, tint = 0xffffff): Paint => ({ surf, tint });
export { barrier, unseen };

export const IRON = 0x2b3036, STONE = 0xe8dccb, CREAM = 0xe9e2d4;
export const sign = (d: Dir) => (d[1] === "+" ? 1 : -1);
export const yawOf = (d: Dir) => ({ "x+": Math.PI / 2, "x-": -Math.PI / 2, "z+": 0, "z-": Math.PI })[d];
export const opposite = (d: Dir) => (d[0]! + (d[1] === "+" ? "-" : "+")) as Dir;
export const step = (d: Dir): V2 => (d[0] === "x" ? [sign(d), 0] : [0, sign(d)]);

/** A flat wall to hang things on. `at` is where its outside face stands. */
export interface Face { k: Kit; side: Dir; at: number }
/** A door or window in a wall: its middle, its width, and the heights it runs between. */
export interface Gap { at: number; w: number; lo: number; hi: number; /** how far shutters and casements reach to either side of the middle */ reach?: number; /** nobody can look or climb through it */ shut?: boolean; door?: boolean }
/** The outside of one wall and what's in it, for whatever goes on afterwards. `y1` is as high as it's bare: under the cornice, or the top of the parapet. */
export interface Front { face: Face; from: number; to: number; y0: number; y1: number; wall: Paint; /** what it's made of from this height up, when that's different */ upper?: Paint & { y: number }; /** height of the tougher course along the ground, which stands 7 cm out */ foot?: number; gaps: Gap[] }
/** Puts a box on a wall: `u` along it, `y` its underside, `o` how far its middle stands out. Trim, so nothing catches on it unless you say `solid`. */
export function on(f: Face, m: SurfaceId, u: number, y: number, o: number, wide: number, high: number, deep: number, opt: BoxOpts = {}) {
  const p = f.at + sign(f.side) * o, a = { solid: false, bevel: 0, ...opt };
  if (f.side[0] === "x") f.k.box(m, p, y, u, deep, high, wide, a); else f.k.box(m, u, y, p, wide, high, deep, a);
}
/** The point `u` along a wall, `y` up and `o` out from it. */
export const spot = (f: Face, u: number, y: number, o: number): V3 => { const p = f.at + sign(f.side) * o; return f.side[0] === "x" ? [p, y, u] : [u, y, p]; };

/** A closed convex solid from its faces. Corners can go round either way: each face is turned to look outward. Its uv runs along the level and up the slope, so tiles and planks lie as they would. */
export function solid(k: Kit, m: Paint, faces: V3[][], collide = true, hide: number[] = []) {
  const all = faces.flat(), mid = [0, 1, 2].map((i) => all.reduce((s, p) => s + p[i]!, 0) / all.length);
  faces.forEach((f, fi) => {
    let n: V3 = [0, 0, 0]; for (let i = 0; i < f.length; i++) { const a = f[i]!, b = f[(i + 1) % f.length]!; n = [n[0] + (a[1] - b[1]) * (a[2] + b[2]), n[1] + (a[2] - b[2]) * (a[0] + b[0]), n[2] + (a[0] - b[0]) * (a[1] + b[1])]; }
    const L = Math.hypot(...n); if (L < 1e-7) return; n = [n[0] / L, n[1] / L, n[2] / L];
    let pts = f; const c = f[0]!; if (n[0] * (c[0] - mid[0]!) + n[1] * (c[1] - mid[1]!) + n[2] * (c[2] - mid[2]!) < 0) { pts = [...f].reverse(); n = [-n[0], -n[1], -n[2]]; }
    const flat = Math.hypot(n[0], n[2]), t: V3 = flat < 0.02 ? [1, 0, 0] : [n[2] / flat, 0, -n[0] / flat], b: V3 = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]], dot = (p: V3, q: V3) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
    const draw = () => k.poly(m.surf, pts, n, pts.map((p) => [dot(p, t), dot(p, b)]), m.tint, collide); if (hide.includes(fi)) unseen(k, draw); else draw();
  });
}
/** A convex outline in the upright plane, stretched from `c0` to `c1` along `axis`. Points are [along the other axis, height]. */
export function prism(k: Kit, m: Paint, axis: "x" | "z", c0: number, c1: number, outline: V2[], collide = true, hide?: number[]) {
  const at = ([u, y]: V2, c: number): V3 => (axis === "x" ? [c, y, u] : [u, y, c]);
  solid(k, m, [outline.map((p) => at(p, c0)), outline.map((p) => at(p, c1)), ...outline.map((p, i) => { const q = outline[(i + 1) % outline.length]!; return [at(p, c0), at(q, c0), at(q, c1), at(p, c1)]; })], collide, hide);
}
/** Straight bar between two points: `w` across, `h` deep. */
export function beam(k: Kit, m: Paint, a: V3, b: V3, w: number, h = w, collide = false) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as V3, L = Math.hypot(...d); if (L < 0.01) return;
  k.box(m.surf, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - h / 2, (a[2] + b[2]) / 2, w, h, L, { yaw: Math.atan2(d[0], d[2]), pitch: -Math.asin(d[1] / L), tint: m.tint, solid: collide, bevel: 0 });
}
/** Round pole or pipe between two points. */
export function pole(k: Kit, m: Paint, a: V3, b: V3, r: number, collide = false, seg = 8) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as V3, L = Math.hypot(...d); if (L < 0.01) return;
  k.cyl(m.surf, ...a, r, r, L, seg, { yaw: Math.atan2(d[0], d[2]), pitch: Math.acos(d[1] / L), tint: m.tint, solid: collide, caps: r > 0.06 });
}
/** A rectangle in pieces that leave out the holes. Rectangles are x0, x1, z0, z1. */
export type Rect = [number, number, number, number];
export function around(r: Rect, holes: Rect[] = []): Rect[] {
  let out: Rect[] = [r];
  for (const [a, b, c, d] of holes) out = out.flatMap(([x0, x1, z0, z1]): Rect[] => (b <= x0 || a >= x1 || d <= z0 || c >= z1 ? [[x0, x1, z0, z1]] : [[x0, x1, z0, Math.max(z0, c)], [x0, x1, Math.min(z1, d), z1], [x0, Math.max(x0, a), Math.max(z0, c), Math.min(z1, d)], [Math.min(x1, b), x1, Math.max(z0, c), Math.min(z1, d)]]));
  return out.filter((q) => q[1] - q[0] > 0.01 && q[3] - q[2] > 0.01);
}
/** Lights sit this far off a wall. Any closer and the baked light behind them turns the wall black. */
export const GLOW = 1.4;
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
