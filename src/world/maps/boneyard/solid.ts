import { Turned, linear, vertex, type Kit } from "../../kit";
import { batch, cross, mix, placed, rgb, sub, type V2, type V3 } from "../../parts/mesh";
import type { airliner } from "../../parts/vehicles";
import { block8, flat, tube } from "../../shapes";
import { surfaceOf, type SurfaceId } from "../../surfaces";
import { seen } from "../../parts/hand";

/*
 * What feet, bullets, the bake and the dice know of the things here that are drawn another way.
 * Building the plain ones whole and throwing the picture away took a quarter of the map's loading time, so in here only the solid triangles get made, the very same ones in the same order.
 */
const SIDES = [[5, 1, 3, 7], [0, 4, 6, 2], [6, 7, 3, 2], [0, 1, 5, 4], [4, 5, 7, 6], [1, 0, 2, 3]] as const;
/** The eight corners of a box, as feet and bullets know it. */
type Boxed = Parameters<Kit["box"]>;
const corners = (x: number, y: number, z: number, w: number, h: number, d: number, R: Turned, draw?: NonNullable<Boxed[7]>["draw"]) => {
  const a = w / 2, b = h / 2, e = d / 2, cy = y + b, P: V3[] = [];
  for (let i = 0; i < 8; i++) {
    let lx = i & 1 ? a : -a, ly = i & 2 ? b : -b, lz = i & 4 ? e : -e;
    if (draw) { lx += (i & 1 ? draw.max : draw.min)?.[0] ?? 0; ly += (i & 2 ? draw.max : draw.min)?.[1] ?? 0; lz += (i & 4 ? draw.max : draw.min)?.[2] ?? 0; }
    P.push([x + R.x(lx, ly, lz), cy + R.y(lx, ly, lz), z + R.z(lx, ly, lz)]);
  } return P;
};
const stops = (k: Kit, s: SurfaceId, P: V3[], c: Readonly<V3>, solid: boolean) => { for (const q of SIDES) { k.tri(s, P[q[0]]!, P[q[1]]!, P[q[2]]!, c, solid); k.tri(s, P[q[0]]!, P[q[2]]!, P[q[3]]!, c, solid); } };
/** A box with square edges, and without the side it stands on when that's on the ground. */
export function squared(k: Kit, s: SurfaceId, x: number, y: number, z: number, w: number, h: number, d: number, o: NonNullable<Boxed[7]> = {}) {
  const R = new Turned(o.yaw, o.pitch, o.roll), P = corners(x, y, z, w, h, d, R), D = o.draw ? corners(x, y, z, w, h, d, R, o.draw) : P, c = linear(o.tint ?? 0xffffff), b = batch(k, s), tile = surfaceOf(s).tile, rests = y < 0.06 && !o.pitch && !o.roll, half = [w / 2, h / 2, d / 2] as const;
  for (let q = 0; q < 6; q++) { if (q === 3 && rests) continue; const ax = q >> 1, sg = q & 1 ? -1 : 1, nx = ax === 0 ? sg : 0, ny = ax === 1 ? sg : 0, nz = ax === 2 ? sg : 0, X = R.x(nx, ny, nz), Y = R.y(nx, ny, nz), Z = R.z(nx, ny, nz), at = b.pos.length / 3; for (const i of SIDES[q]!) { const p = D[i]!, lx = i & 1 ? half[0] : -half[0], ly = i & 2 ? half[1] : -half[1], lz = i & 4 ? half[2] : -half[2]; vertex(b, p[0], p[1], p[2], X, Y, Z, (ax === 0 ? lz + z : lx + x) / tile, (ax === 1 ? lz + z : ly + y + half[1]) / tile, c); } b.idx.push(at, at + 1, at + 2, at, at + 2, at + 3); }
  if (!k.drawnOnly) stops(k, s, P, c, o.solid ?? true);
}
/** In here boxes, polygons and cylinders leave their triangles and no picture. */
export function solidly(k: Kit, make: () => void) {
  const { box, poly, cyl } = k;
  k.box = (s, x, y, z, w, h, d, o = {}) => stops(k, s, corners(x, y, z, w, h, d, new Turned(o.yaw, o.pitch, o.roll)), linear(o.tint ?? 0xffffff), o.solid ?? true);
  k.poly = (s, pts, _n, _uv, tint = 0xffffff, solid = true, soup = true) => { if (soup) for (let i = 1, c = linear(tint); i < pts.length - 1; i++) k.tri(s, pts[0]!, pts[i]!, pts[i + 1]!, c, solid); };
  k.cyl = (s, x, y, z, r0, r1, h, seg = 14, o = {}) => {
    const c = linear(o.tint ?? 0xffffff), solid = o.solid ?? true, R = new Turned(o.yaw, o.pitch, o.roll), ring = (r: number, yy: number) => Array.from({ length: seg }, (_, i): V3 => { const a = (i / seg) * Math.PI * 2, lx = Math.cos(a) * r, lz = Math.sin(a) * r; return [x + R.x(lx, yy, lz), y + R.y(lx, yy, lz), z + R.z(lx, yy, lz)]; }), lo = ring(r0, 0), hi = ring(r1, h);
    for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; k.tri(s, lo[i]!, hi[i]!, hi[j]!, c, solid); k.tri(s, lo[i]!, hi[j]!, lo[j]!, c, solid); if (i > 0 && i < seg - 1) { k.tri(s, hi[0]!, hi[j]!, hi[i]!, c, solid); k.tri(s, lo[0]!, lo[i]!, lo[j]!, c, solid); } }
  };
  try { make(); } finally { k.box = box; k.poly = poly; k.cyl = cyl; }
}
/** `was` for feet, bullets, the bake and the dice, `now` for the eye. */
export function swap(k: Kit, was: () => void, now: (g: Kit) => void) { solidly(k, was); seen(k, now); }

/** The triangles of a tube through rings, as `skin` leaves them. */
function shell(k: Kit, s: SurfaceId, rings: readonly V3[][], tint: (i: number) => Readonly<V3>, skip?: (i: number, j: number) => boolean) {
  const n = rings[0]!.length; for (let i = 0; i < n; i++) for (let j = 0; j < rings.length - 1; j++) {
    if (skip?.(i, j)) continue; const h = (i + 1) % n, a = rings[j]![i]!, b = rings[j]![h]!, c = rings[j + 1]![h]!, d = rings[j + 1]![i]!, t = tint(i);
    for (const [p, q] of [[b, c], [c, d]] as const) { const g = cross(sub(p, a), sub(q, a)); if (Math.hypot(g[0], g[1], g[2]) >= 1e-7) k.tri(s, a, p, q, t, true); }
  }
}
/** The same with its ends closed over, as `loft` does it. */
export function barrel(k: Kit, s: SurfaceId, rings: readonly V3[][], tint: number) {
  const t = rgb(tint), n = rings[0]!.length, mid = (r: readonly V3[]) => { let c: V3 = [0, 0, 0]; for (const p of r) c = [c[0] + p[0] * (1 / n), c[1] + p[1] * (1 / n), c[2] + p[2] * (1 / n)]; return Array.from({ length: n }, () => c); }, a = rings[0]!, z = rings[rings.length - 1]!; shell(k, s, rings, () => t); shell(k, s, [mid(a), a], () => t); shell(k, s, [z, mid(z)], () => t);
}

const N = 24, STEEL = 0x8d9296, plain = { solid: false } as const;
/** `airliner` in vehicles.ts, solid parts only. test/boneyard.test.ts holds the two together. */
export function airframe(k: Kit, p: V3, yaw: number, o: NonNullable<Parameters<typeof airliner>[3]>) {
  const has = (q: "nose" | "cabin" | "tail" | "left" | "right") => !o.parts || o.parts.includes(q), worn = o.worn ?? 0, tint = o.tint ?? 0xf0f0ec, stripe = o.stripe ?? k.pick([0xa83a30, 0x2f5f8f, 0x2f7a5a]), s: SurfaceId = worn > 0.75 ? "rust" : worn > 0.3 ? "shipPaint" : "paint", R = 1.95, cy = o.gear ? 3.35 : 1.85, F = cy - 0.78;
  const ring = (z: number, r: number, y = cy) => Array.from({ length: N }, (_, i): V3 => { const a = ((i + 0.5) / N) * 6.28318; return [Math.cos(a) * r, y + Math.sin(a) * r, z]; }), coat = Array.from({ length: N }, (_, i) => { const y = Math.sin(((i + 0.5) / N) * 6.28318); return rgb(Math.abs(y - 0.05) < 0.16 ? stripe : y < -0.45 ? 0xb8bcc0 : tint); }), hull = (Z: [number, number, number?][], skip?: (i: number, j: number) => boolean) => shell(k, s, Z.map(([z, r, y]) => ring(z, r, y)), (i) => coat[i]!, skip);
  const wheel = (x: number, z: number, r: number, w: number) => { const g = Math.sign(x) || 1; k.cyl("paint", x - w * 0.36, r, z, r * 0.63, r * 0.63, w * 0.72, 12, { roll: -Math.PI / 2, solid: false, tint: 0x9aa0a4 }); k.cyl("paint", x + (g > 0 ? w * 0.3 : -w * 0.42), r, z, r * 0.24, r * 0.18, w * 0.12, 8, { roll: -Math.PI / 2, solid: false, tint: 0x55595c }); };
  placed(k, p, yaw, () => solidly(k, () => {
    if (has("cabin")) {
      const Z: number[] = []; for (let z = -9; z <= 9.001; z += 1) Z.push(z); hull(Z.map((z) => [z, R]), (i, j) => { const z = Z[j]!, a = (((i + 1) / N) * 360) % 360; return (a < 45 || a > 335 || (a > 135 && a < 205)) && (Math.abs(z - 7) < 0.1 || Math.abs(z + 8) < 0.1); });
      k.slab("tyre", -1.68, 1.68, F - 0.1, F, -9, 9, { tint: 0x7a8088 }); for (const e of [-1, 1]) for (let z = -6.6; z < 6.6; z += 0.75) { const y = cy + 0.28, x = Math.sqrt(R * R - 0.28 * 0.28); flat(k, "glass", (e > 0 ? [[x + 0.03, y - 0.19, z + 0.15], [x + 0.03, y - 0.19, z - 0.15], [x - 0.03, y + 0.24, z - 0.15], [x - 0.03, y + 0.24, z + 0.15]] : [[-x - 0.03, y - 0.19, z - 0.15], [-x - 0.03, y - 0.19, z + 0.15], [-x + 0.03, y + 0.24, z + 0.15], [-x + 0.03, y + 0.24, z - 0.15]]) as V3[], 0xffffff, false); }
      if (o.seats !== false) for (let z = -6.2; z < 6; z += 1.05) for (const e of [-1, 1]) { const x = e * 1.12, c = { ...plain, tint: 0x3a5a8a }; k.box("cloth", x, F + 0.3, z, 0.98, 0.13, 0.46, c); k.box("cloth", x, F + 0.4, z - 0.27, 0.98, 0.68, 0.11, c); k.box("plating", x, F, z - 0.05, 0.7, 0.3, 0.08, { ...plain, tint: 0x6a6e72 }); k.slab("cloth", x - 0.5, x + 0.5, F, F + 1.06, z - 0.32, z + 0.22); }
      for (const e of [-1, 1]) k.box("panel", e * 1.08, F + 1.66, 0, 0.6, 0.32, 13, { ...plain, tint: 0xe8e4da }); if (o.lit !== false) for (const z of [-6, 0, 6]) { k.box("lampWarm", 0, cy + 1.72, z, 0.3, 0.04, 2.4, plain); k.lamp([0, cy + 1.35, z], 0xffe2bc, 5, 6); }
      if (o.gear) for (const x of [-1.9, 1.9]) { tube(k, "plating", [x, 0.5, -1.6], [x * 0.8, cy - 1.4, -1.6], 0.12, STEEL, true, 8); for (const e of [-0.28, 0.28]) wheel(x + e, -1.6, 0.55, 0.3); }
    }
    if (has("nose")) {
      hull([[9, R], [10.2, R], [11.6, 1.75, cy - 0.06], [12.8, 1.35, cy - 0.2], [13.7, 0.8, cy - 0.38], [14.1, 0.25, cy - 0.5]]); k.slab("tyre", -1.6, 1.6, F - 0.1, F, 9, 11.6, { tint: 0x7a8088 }); for (const [a, b] of [[-0.82, -0.3], [-0.27, 0.27], [0.3, 0.82]] as V2[]) { const at = (u: number, v: number): V3 => { const z = mix(12.72, 11.8, v), r = mix(1.42, 1.72, v) + 0.02, g = Math.PI / 2 - u * 1.05, h = mix(0.72, 0.98, v); return [Math.cos(g) * r * 1.02, cy - 0.12 + h * (0.55 + 0.45 * Math.sin(g)) * 1.12, z - Math.abs(u) * 0.55]; }; flat(k, "glass", [at(a, 0), at(b, 0), at(b, 1), at(a, 1)], 0xffffff, false); }
      k.box("tyre", 0, F, 11.3, 2.6, 0.8, 0.5, { tint: 0x33363a }); if (o.gear) { tube(k, "plating", [0, 0.4, 10.6], [0, cy - 1.7, 10.6], 0.09, STEEL, true, 8); for (const e of [-0.2, 0.2]) wheel(e, 10.6, 0.42, 0.2); } if (!has("cabin")) torn(k, 9, cy, R);
    }
    if (has("tail")) {
      hull([[-17.6, 0.3, cy + 1.05], [-16, 0.75, cy + 0.85], [-13.5, 1.35, cy + 0.45], [-11, 1.8, cy + 0.12], [-9, R]]); k.slab("tyre", -1.4, 1.4, F - 0.1, F, -10.8, -9, { tint: 0x7a8088 }); flat(k, "panel", ring(-10.7, 1.76, cy + 0.1), 0xe4e0d6); k.slab("panel", -1.2, 1.2, F, F + 2, -10.85, -10.75, { tint: 0xe4e0d6 }); const y = cy + 1.4; block8(k, s, [[-0.16, y, -17.4], [0.16, y, -17.4], [0.16, y, -12.4], [-0.16, y, -12.4], [-0.07, y + 5.2, -18.6], [0.07, y + 5.2, -18.6], [0.07, y + 5.2, -16.4], [-0.07, y + 5.2, -16.4]], stripe);
      for (const e of [-1, 1]) block8(k, s, (e > 0 ? [[0.4, y - 0.3, -17.2], [5.4, y + 0.1, -18], [5.4, y + 0.1, -16.6], [0.4, y - 0.3, -14.2], [0.4, y - 0.06, -17.2], [5.4, y + 0.2, -18], [5.4, y + 0.2, -16.6], [0.4, y - 0.06, -14.2]] : [[-5.4, y + 0.1, -18], [-0.4, y - 0.3, -17.2], [-0.4, y - 0.3, -14.2], [-5.4, y + 0.1, -16.6], [-5.4, y + 0.2, -18], [-0.4, y - 0.06, -17.2], [-0.4, y - 0.06, -14.2], [-5.4, y + 0.2, -16.6]]) as V3[], tint); if (!has("cabin")) torn(k, -9, cy, R);
    }
    for (const e of [-1, 1] as const) if (has(e > 0 ? "right" : "left")) {
      const y = cy - 1.05, m = ([[1.2, y - 0.3, -3.6], [14.6, y + 0.75, -5.2], [14.6, y + 0.75, -3.6], [1.2, y - 0.3, 2.6], [1.2, y + 0.3, -3.6], [14.6, y + 0.93, -5.2], [14.6, y + 0.93, -3.6], [1.2, y + 0.3, 2.6]] as V3[]).map(([x, u, z]): V3 => [e * x, u, z]); block8(k, s, e > 0 ? m : [1, 0, 3, 2, 5, 4, 7, 6].map((i) => m[i]!), 0xd4d8da); const X = e * 5.2, z = 1.4, ey = y - 0.42; barrel(k, s, mouths([[-2.2, 0.35], [-1.6, 0.6], [0.6, 0.82], [1.5, 0.84], [1.7, 0.76]], X, ey, z), stripe);
      k.cyl("tyre", X, ey, z + 1.705, 0.7, 0.7, 0.01, 16, { pitch: Math.PI / 2, solid: false, tint: 0x1a1a1a }); for (let i = 0; i < 12; i++) k.box("plating", X + Math.cos((i / 12) * 6.283) * 0.38, ey + Math.sin((i / 12) * 6.283) * 0.38 - 0.03, z + 1.72, 0.6, 0.07, 0.02, { ...plain, roll: (i / 12) * 6.283, tint: 0x8a8e92 }); k.box(s, X, ey + 0.5, z - 0.9, 0.18, 0.7, 2, { ...plain, tint: 0xd4d8da });
    }
  }), { pitch: o.pitch, roll: o.roll });
}
/** Sixteen-sided rings round a line along z: [how far along, radius]. */
export const mouths = (line: readonly V2[], x: number, y: number, z: number) => line.map(([u, r]) => Array.from({ length: 16 }, (_, i): V3 => { const g = (i / 16) * 6.28318; return [x + Math.cos(g) * r, y + Math.sin(g) * r, z + u]; }));
function torn(k: Kit, z: number, cy: number, R: number) { const g = Math.sign(z), n = 18; for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, b = ((i + 0.8) / n) * 6.283, L = k.rand(0.15, 0.7), q = R + k.rand(-0.25, 0.2), P: V3[] = [[Math.cos(a) * R, cy + Math.sin(a) * R, z], [Math.cos(b) * R, cy + Math.sin(b) * R, z], [Math.cos((a + b) / 2) * q, cy + Math.sin((a + b) / 2) * q, z - g * L]]; flat(k, "plating", P, 0xb8bcc0, false); flat(k, "plating", [...P].reverse(), 0x8a8e92, false); } }
