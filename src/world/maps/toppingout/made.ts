/**
 * What the two sites are drawn with. None of it is solid, in the bake or on the kit's dice: the plain shapes in `toppingout.ts` stay as they were for feet, bullets and light, and these stand in their place for the eye.
 * Faces nobody can get to see are left out, which pays for the rest.
 */
import { linear, vertex, type Batch, type Kit } from "../../kit";
import { batch, cross, hash, sub, unit } from "../../parts/mesh";
import type { V2, V3 } from "../../parts/forms";
import { SURFACE_IDS, surfaceOf, type SurfaceId } from "../../surfaces";

const UP: V3 = [0, 1, 0];
export const plus = (a: V3, b: V3, s = 1): V3 => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];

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
export function face(g: Kit, s: SurfaceId, o: V3, u: V3, v: V3, tint: number, off = 0, turn = false) { quad(batch(g, s), s, o[0], o[1], o[2], u[0], u[1], u[2], v[0], v[1], v[2], linear(tint), off, turn); }
/** The same without an array for every corner: a big part of building this map is spent in here. */
function quad(b: Batch, s: SurfaceId, x: number, y: number, z: number, ux: number, uy: number, uz: number, vx: number, vy: number, vz: number, c: Readonly<V3>, off: number, turn: boolean) {
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, L = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1), a = nx * L, e = ny * L, f = nz * L, m = (s === "clay" ? 0.02 : 1) / surfaceOf(s).tile, lu = Math.sqrt(ux * ux + uy * uy + uz * uz) * m, lv = Math.sqrt(vx * vx + vy * vy + vz * vz) * m, t = off / surfaceOf(s).tile, w = t * 0.37, q = b.pos.length / 3;
  b.pos.push(x, y, z, x + ux, y + uy, z + uz, x + ux + vx, y + uy + vy, z + uz + vz, x + vx, y + vy, z + vz); b.nor.push(a, e, f, a, e, f, a, e, f, a, e, f); b.col.push(c[0], c[1], c[2], c[0], c[1], c[2], c[0], c[1], c[2], c[0], c[1], c[2]);
  if (turn) b.uv.push(w, t, w, lu + t, lv + w, lu + t, lv + w, t); else b.uv.push(t, w, lu + t, w, lu + t, lv + w, t, lv + w); b.idx.push(q, q + 1, q + 2, q, q + 2, q + 3);
}
/** A squared bar from `a` to `b`, `w` across and `h` the way `up` points, with the grain along it. */
export function bar(g: Kit, s: SurfaceId, a: V3, b: V3, w: number, h: number, tint: number, o: { up?: V3; ends?: boolean; /** leaves out what lies against something: below, above, left or right of the way it runs */ hide?: string; off?: number; tip?: number } = {}) {
  const d = sub(b, a), l = unit(d), r = unit(cross(l, o.up ?? UP)), t = cross(r, l), hide = o.hide ?? "", [X, Y, Z] = [r[0] * w, r[1] * w, r[2] * w], [P, Q, R] = [t[0] * h, t[1] * h, t[2] * h], [D, E, F] = d, x = a[0] - (X + P) / 2, y = a[1] - (Y + Q) / 2, z = a[2] - (Z + R) / 2, e = o.off ?? a[0] * 0.7 + a[2], q = batch(g, s), c = linear(tint);
  if (!hide.includes("b")) quad(q, s, x + X, y + Y, z + Z, -X, -Y, -Z, D, E, F, c, e, true); if (!hide.includes("a")) quad(q, s, x + P, y + Q, z + R, X, Y, Z, D, E, F, c, e + 0.21, true);
  if (!hide.includes("r")) quad(q, s, x + X + P, y + Y + Q, z + Z + R, -P, -Q, -R, D, E, F, c, e + 0.4, true); if (!hide.includes("l")) quad(q, s, x, y, z, P, Q, R, D, E, F, c, e + 0.6, true);
  if (o.ends !== false) { const k = o.tip === undefined ? c : linear(o.tip); quad(q, s, x, y, z, X, Y, Z, P, Q, R, k, e, false); quad(q, s, x + D + X, y + E + Y, z + F + Z, -X, -Y, -Z, P, Q, R, k, e, false); }
}
/** A flat round patch that faces `n`. */
export function disc(g: Kit, s: SurfaceId, at: V3, n: V3, r: number, seg: number, tint: number, turn = 0) {
  const e = unit(cross(Math.abs(n[1]) > 0.9 ? [0, 0, 1] : UP, n)), f = cross(n, e), b = batch(g, s), tile = surfaceOf(s).tile, k = linear(tint), base = b.pos.length / 3;
  for (let i = 0; i < seg; i++) { const a = (i / seg) * Math.PI * 2 + turn, c = Math.cos(a) * r, q = Math.sin(a) * r; vertex(b, at[0] + e[0] * c + f[0] * q, at[1] + e[1] * c + f[1] * q, at[2] + e[2] * c + f[2] * q, n[0], n[1], n[2], (c + at[0]) / tile, (q + at[2]) / tile, k); if (i > 1) b.idx.push(base, base + i - 1, base + i); }
}
/** A round bar from `a` to `b` that brings its own bit of the scan, so a stack of them doesn't line up. */
export function tube(g: Kit, s: SurfaceId, a: V3, b: V3, r: number, seg: number, tint: number, off = 0, r1 = r) {
  const d = sub(b, a), L = Math.hypot(d[0], d[1], d[2]), l = unit(d), e = unit(cross(Math.abs(l[1]) > 0.9 ? [0, 0, 1] : UP, l)), f = cross(l, e), q = batch(g, s), tile = surfaceOf(s).tile, c = linear(tint), base = q.pos.length / 3;
  for (let i = 0; i <= seg; i++) { const t = (i / seg) * Math.PI * 2, x = Math.cos(t), y = Math.sin(t), n: V3 = [e[0] * x + f[0] * y, e[1] * x + f[1] * y, e[2] * x + f[2] * y]; for (let j = 0; j < 2; j++) { const p = plus(j ? b : a, n, j ? r1 : r); vertex(q, p[0], p[1], p[2], n[0], n[1], n[2], (t * r + off * 1.7) / tile, (j * L + off) / tile, c); } }
  for (let i = 0; i < seg; i++) { const v = base + i * 2; q.idx.push(v, v + 2, v + 3, v, v + 3, v + 1); }
}
/** A bent sheet, `U` by `V` faces, with rounded shading. Seen from the side where the first number runs right and the second runs up. It may close on itself, or to a point at either end. */
export function sheet(g: Kit, s: SurfaceId, U: number, V: number, at: (u: number, v: number) => V3, tint: number | ((u: number, v: number) => number), size: V2 = [1, 1], off = 0) {
  const b = batch(g, s), base = b.pos.length / 3, tile = surfaceOf(s).tile, P: V3[] = [], W = U + 1; for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) P.push(at(i / U, j / V));
  const far = (a: V3, c: V3) => Math.abs(a[0] - c[0]) + Math.abs(a[1] - c[1]) + Math.abs(a[2] - c[2]) > 1e-4, mid = (V >> 1) * W, round = U > 2 && !far(P[mid]!, P[mid + U]!), plain = typeof tint === "number" ? linear(tint) : null;
  for (let j = 0; j <= V; j++) {
    // a row that has closed to a point has no way along it, so it borrows the next one's
    const row = j === 0 && !far(P[0]!, P[1]!) ? 1 : j === V && !far(P[V * W]!, P[V * W + 1]!) ? V - 1 : j, up = Math.min(V, j + 1) * W, down = Math.max(0, j - 1) * W;
    for (let i = 0; i <= U; i++) {
      const p = P[j * W + i]!, a = P[row * W + (i ? i - 1 : round ? U - 1 : 0)]!, c = P[row * W + (i < U ? i + 1 : round ? 1 : U)]!, d = P[down + i]!, e = P[up + i]!, ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = e[0] - d[0], vy = e[1] - d[1], vz = e[2] - d[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, L = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      vertex(b, p[0], p[1], p[2], nx / L, ny / L, nz / L, ((i / U) * size[0] + off) / tile, ((j / V) * size[1] + off) / tile, plain ?? linear((tint as (u: number, v: number) => number)(i / U, j / V)));
    }
  }
  for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const q = base + j * W + i; b.idx.push(q, q + 1, q + W + 1, q, q + W + 1, q + W); }
}

/** What `k.drape` tells the bake about one plain cloth, to the last digit and in its order, without drawing it: a net costs more to build than all that is drawn in its place. */
export function hung(k: Kit, a: V3, b: V3, c: V3, d: V3, sag: number, tint: number) {
  const N = 8, W = N + 1, l = (p: number, q: number, t: number) => p + (q - p) * t, P: V3[] = [], col = linear(tint), light: V3 = [0.6, 0.6, 0.6];
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { const u = i / N, v = j / N, s = 4 * u * (1 - u) * (0.35 + 0.65 * 4 * v * (1 - v)) * sag, ripple = Math.sin(u * 21 + v * 5) * 0.02; P.push([l(l(a[0], b[0], u), l(d[0], c[0], u), v), l(l(a[1], b[1], u), l(d[1], c[1], u), v) - (s + ripple), l(l(a[2], b[2], u), l(d[2], c[2], u), v)]); }
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const q = i * W + j, p = P[q]!, r = P[q + W + 1]!; k.tri("cloth", p, P[q + W]!, r, col, false, light); k.tri("cloth", p, r, P[q + 1]!, col, false, light); }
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
