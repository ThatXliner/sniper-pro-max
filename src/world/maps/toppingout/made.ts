/**
 * What the two sites are drawn with. None of it is solid, in the bake or on the kit's dice: the plain shapes in `toppingout.ts` stay as they were for feet, bullets and light, and these stand in their place for the eye.
 * Faces nobody can get to see are left out, which pays for the rest.
 */
import { linear, vertex, type Kit } from "../../kit";
import { batch, cross, hash, sub, unit } from "../../parts/mesh";
import type { V2, V3 } from "../../parts/forms";
import { SURFACE_IDS, surfaceOf, type SurfaceId } from "../../surfaces";

const UP: V3 = [0, 1, 0];
export const plus = (a: V3, b: V3, s = 1): V3 => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const times = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];

/** A box standing on `y` that only shows the sides somebody can see. Feet, bullets and the bake get all of it, in the order `k.box` gives it. */
export function shaft(k: Kit, s: SurfaceId, x: number, y: number, z: number, w: number, h: number, d: number, tint: number, o: { solid?: boolean; top?: boolean; /** which of +x, -x, +z and -z to draw */ sides?: readonly [boolean, boolean, boolean, boolean] } = {}) {
  const c = linear(tint), b = batch(k, s), tile = surfaceOf(s).tile, x0 = x - w / 2, x1 = x + w / 2, cy = y + h / 2, y0 = cy - h / 2, y1 = cy + h / 2, z0 = z - d / 2, z1 = z + d / 2, [px, nx, pz, nz] = o.sides ?? [true, true, true, true];
  const side = (ax: number, bx: number, az: number, bz: number, n0: number, n2: number) => { const q = b.pos.length / 3, u0 = (n0 ? az : ax) / tile, u1 = (n0 ? bz : bx) / tile; vertex(b, ax, y0, az, n0, 0, n2, u0, y0 / tile, c); vertex(b, bx, y0, bz, n0, 0, n2, u1, y0 / tile, c); vertex(b, bx, y1, bz, n0, 0, n2, u1, y1 / tile, c); vertex(b, ax, y1, az, n0, 0, n2, u0, y1 / tile, c); b.idx.push(q, q + 1, q + 2, q, q + 2, q + 3); };
  if (px) side(x1, x1, z1, z0, 1, 0); if (nx) side(x0, x0, z0, z1, -1, 0); if (pz) side(x0, x1, z1, z1, 0, 1); if (nz) side(x1, x0, z0, z0, 0, -1);
  if (o.top) { const q = b.pos.length / 3; for (const [a, e] of [[x0, z1], [x1, z1], [x1, z0], [x0, z0]] as const) vertex(b, a, y1, e, 0, 1, 0, a / tile, e / tile, c); b.idx.push(q, q + 1, q + 2, q, q + 2, q + 3); }
  if (k.drawnOnly) return; const P: V3[] = []; for (let i = 0; i < 8; i++) P.push([i & 1 ? x1 : x0, i & 2 ? y1 : y0, i & 4 ? z1 : z0]);
  for (const [e, f, g, h] of [[5, 1, 3, 7], [0, 4, 6, 2], [6, 7, 3, 2], [0, 1, 5, 4], [4, 5, 7, 6], [1, 0, 2, 3]] as const) { k.tri(s, P[e]!, P[f]!, P[g]!, c, o.solid ?? false); k.tri(s, P[e]!, P[g]!, P[h]!, c, o.solid ?? false); }
}
/** One flat face: a corner, the way along it and the way up it, as you see it from in front. `off` slides the scan along, so two of a thing don't share a stain. `turn` lays the scan on its side. Card, paper and board are the plaster scan drawn out until its trowel marks are only a change of shade. */
export function face(g: Kit, s: SurfaceId, o: V3, u: V3, v: V3, tint: number, off = 0, turn = false) {
  const lu = Math.hypot(u[0], u[1], u[2]), lv = Math.hypot(v[0], v[1], v[2]), n = unit(cross(u, v)), a = plus(o, u), m = s === "clay" ? 0.02 : 1, T = (p: number, q: number): V2 => (turn ? [q * m + off * 0.37, p * m + off] : [p * m + off, q * m + off * 0.37]);
  g.poly(s, [o, a, plus(a, v), plus(o, v)], n, [T(0, 0), T(lu, 0), T(lu, lv), T(0, lv)], tint, false, false);
}
/** A squared bar from `a` to `b`, `w` across and `h` the way `up` points, with the grain along it. */
export function bar(g: Kit, s: SurfaceId, a: V3, b: V3, w: number, h: number, tint: number, o: { up?: V3; ends?: boolean; /** leaves out what lies against something: below, above, left or right of the way it runs */ hide?: string; off?: number; tip?: number } = {}) {
  const d = sub(b, a), l = unit(d), r = unit(cross(l, o.up ?? UP)), t = cross(r, l), hide = o.hide ?? "", W = times(r, w), H = times(t, h), c = plus(plus(a, W, -0.5), H, -0.5), e = o.off ?? a[0] * 0.7 + a[2];
  if (!hide.includes("b")) face(g, s, plus(c, W), times(W, -1), d, tint, e, true); if (!hide.includes("a")) face(g, s, plus(c, H), W, d, tint, e + 0.21, true);
  if (!hide.includes("r")) face(g, s, plus(plus(c, W), H), times(H, -1), d, tint, e + 0.4, true); if (!hide.includes("l")) face(g, s, c, H, d, tint, e + 0.6, true);
  if (o.ends !== false) { face(g, s, c, W, H, o.tip ?? tint, e); face(g, s, plus(plus(c, d), W), times(W, -1), H, o.tip ?? tint, e); }
}
/** A flat round patch that faces `n`. */
export function disc(g: Kit, s: SurfaceId, at: V3, n: V3, r: number, seg: number, tint: number, turn = 0) {
  const e = unit(cross(Math.abs(n[1]) > 0.9 ? [0, 0, 1] : UP, n)), f = cross(n, e), P: V3[] = [], T: V2[] = []; for (let i = 0; i < seg; i++) { const a = (i / seg) * Math.PI * 2 + turn, c = Math.cos(a) * r, q = Math.sin(a) * r; P.push(plus(plus(at, e, c), f, q)); T.push([c + at[0], q + at[2]]); } g.poly(s, P, n, T, tint, false, false);
}
/** A round bar from `a` to `b` that brings its own bit of the scan, so a stack of them doesn't line up. */
export function tube(g: Kit, s: SurfaceId, a: V3, b: V3, r: number, seg: number, tint: number, off = 0, r1 = r) {
  const d = sub(b, a), L = Math.hypot(d[0], d[1], d[2]), l = unit(d), e = unit(cross(Math.abs(l[1]) > 0.9 ? [0, 0, 1] : UP, l)), f = cross(l, e), q = batch(g, s), tile = surfaceOf(s).tile, c = linear(tint), base = q.pos.length / 3;
  for (let i = 0; i <= seg; i++) { const t = (i / seg) * Math.PI * 2, x = Math.cos(t), y = Math.sin(t), n: V3 = [e[0] * x + f[0] * y, e[1] * x + f[1] * y, e[2] * x + f[2] * y]; for (let j = 0; j < 2; j++) { const p = plus(j ? b : a, n, j ? r1 : r); vertex(q, p[0], p[1], p[2], n[0], n[1], n[2], (t * r + off * 1.7) / tile, (j * L + off) / tile, c); } }
  for (let i = 0; i < seg; i++) { const v = base + i * 2; q.idx.push(v, v + 2, v + 3, v, v + 3, v + 1); }
}
/** A bent sheet, `U` by `V` faces, with rounded shading, read just short of the edges in case it closes to a point there. Seen from the side where the first number runs right and the second runs up. */
export function sheet(g: Kit, s: SurfaceId, U: number, V: number, at: (u: number, v: number) => V3, tint: number | ((u: number, v: number) => number), size: V2 = [1, 1], off = 0) {
  const b = batch(g, s), base = b.pos.length / 3, tile = surfaceOf(s).tile, e = 0.02;
  for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) { const u = i / U, v = j / V, p = at(u, v), w = Math.min(0.97, Math.max(0.03, v)), n = unit(cross(sub(at(u + e, w), at(u - e, w)), sub(at(u, w + e), at(u, w - e)))); vertex(b, p[0], p[1], p[2], n[0], n[1], n[2], (u * size[0] + off) / tile, (v * size[1] + off) / tile, linear(typeof tint === "number" ? tint : tint(u, v))); }
  for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const q = base + j * (U + 1) + i; b.idx.push(q, q + 1, q + U + 2, q, q + U + 2, q + U + 1); }
}

/** A box somebody asked the kit for, as bullets know it: its low corner and its three edges. */
export interface Block { o: V3; x: V3; y: V3; z: V3 }
/** Builds, takes back what it drew in one material and says where those boxes stand, so something better can be drawn there. Feet, bullets, the bake and the dice notice nothing. */
export function strip(k: Kit, s: SurfaceId, make: () => void): Block[] {
  const b = batch(k, s), v0 = b.pos.length / 3, i0 = b.idx.length, S = k.soup, q0 = S.solid.length, want = SURFACE_IDS.indexOf(s), out: Block[] = []; make();
  b.pos.length = b.nor.length = b.col.length = v0 * 3; b.uv.length = v0 * 2; b.idx.length = i0;
  for (let q = q0; q < S.solid.length; q++) { if (S.surface[q] !== want) continue; const p = (t: number, c: number): V3 => { const i = (q + t) * 9 + c * 3; return [S.pos[i]!, S.pos[i + 1]!, S.pos[i + 2]!]; }, o = p(2, 0), one = p(0, 1); out.push({ o, x: sub(one, o), y: sub(p(3, 2), o), z: sub(p(2, 1), o) }); q += 11; }
  return out;
}
/** Noise of its own for one thing: the same number every time for the same `i` and `j`. */
export const odd = (seed: number) => (i: number, j = 0) => hash(i * 1.37 + seed, j * 2.11 + seed * 0.31);
