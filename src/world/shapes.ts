import type { Kit } from "./kit";
import type { SurfaceId } from "./surfaces";

type V3 = [number, number, number];

/** Flat polygon with its normal and uv worked out from the corners, listed counter-clockwise as you look at it. */
export function flat(k: Kit, s: SurfaceId, pts: V3[], tint = 0xffffff, solid = true) {
  const [a, b, c] = pts as [V3, V3, V3], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as V3, v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]] as V3;
  const n: V3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], L = Math.hypot(...n) || 1;
  const [x, y, z] = n.map(Math.abs) as V3;
  k.poly(s, pts, [n[0] / L, n[1] / L, n[2] / L], pts.map((p) => (x > y && x > z ? [p[2], p[1]] : y > z ? [p[0], p[2]] : [p[0], p[1]])), tint, solid);
}
/** Ground patch of any outline, fanned from its middle so notches in the edge are fine. */
export function patch(k: Kit, s: SurfaceId, mid: V3, ring: V3[], tint: number, solid: boolean) { ring.forEach((p, i) => flat(k, s, [mid, p, ring[(i + 1) % ring.length]!], tint, solid)); }
/** Whatever `make` builds stops people and bullets but is never drawn. */
export function unseen(k: Kit, make: () => void) { const drawn = k.batches; k.batches = new Map(); make(); k.batches = drawn; }
/** Square bar between two points. */
export function bar(k: Kit, s: SurfaceId, a: V3, b: V3, w: number, h: number, tint = 0xffffff, solid = false) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as V3, L = Math.hypot(...d);
  k.box(s, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - h / 2, (a[2] + b[2]) / 2, w, h, L, { yaw: Math.atan2(d[0], d[2]), pitch: -Math.asin(d[1] / L), tint, solid, bevel: 0.012 });
}
/** Round bar between two points. */
export function tube(k: Kit, s: SurfaceId, a: V3, b: V3, r: number, tint = 0xffffff, solid = false, seg = 8) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as V3, L = Math.hypot(...d);
  k.cyl(s, ...a, r, r, L, seg, { yaw: Math.atan2(d[0], d[2]), pitch: Math.acos(d[1] / L), tint, solid });
}
/** Puts parts in place around a turned object, in its own coordinates. */
export const rig = (k: Kit, x: number, y: number, z: number, yaw: number) => {
  const c = Math.cos(yaw), s = Math.sin(yaw), at = (a: number, b: number, d: number): V3 => [x + c * a + s * d, y + b, z - s * a + c * d];
  return {
    at,
    box: (m: SurfaceId, a: number, b: number, d: number, w: number, h: number, l: number, o: Parameters<Kit["box"]>[7] = {}) => k.box(m, ...at(a, b, d), w, h, l, { ...o, yaw: yaw + (o.yaw ?? 0) }),
    tube: (m: SurfaceId, p: V3, q: V3, r: number, tint?: number, solid?: boolean, seg?: number) => tube(k, m, at(...p), at(...q), r, tint, solid, seg),
    bar: (m: SurfaceId, p: V3, q: V3, w: number, h: number, tint?: number, solid?: boolean) => bar(k, m, at(...p), at(...q), w, h, tint, solid),
  };
};
/** Solid with six sides from its corners: the four below, then the four above, each going round from low x and low z through high x. */
export function block8(k: Kit, s: SurfaceId, p: V3[], tint = 0xffffff, solid = true) {
  for (const f of [[4, 7, 6, 5], [0, 1, 2, 3], [1, 0, 4, 5], [3, 2, 6, 7], [0, 3, 7, 4], [2, 1, 5, 6]]) flat(k, s, f.map((i) => p[i]!), tint, solid);
}
