import { Kit, linear, Turned, vertex, type Batch } from "../../kit";
import { around, mix, type Paint, type Rect, type V2, type V3 } from "../../parts/forms";
import { luck, seen, sizes, squeeze, type Luck } from "../../parts/hand";
import { batch, hash, noise } from "../../parts/mesh";
import { surfaceOf, type SurfaceId } from "../../surfaces";

/*
 * Stone and timber for the abbey, one face at a time. Nothing in here is solid or gets into the bake: what stops you is the plain shape in `evensong.ts`, and these are what you see in its place.
 */

/** Sides of a block to leave out, added together. */
export const E = 1, W = 2, TOP = 4, UNDER = 8, S = 16, N = 32;
const CORNERS = [[5, 1, 3, 7], [0, 4, 6, 2], [6, 7, 3, 2], [0, 1, 5, 4], [4, 5, 7, 6], [1, 0, 2, 3]] as const, NORMALS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const;
type Box = [number, number, number, number, number, number];
export interface Cut { yaw?: number; pitch?: number; roll?: number; tint?: number; /** sides nobody can see */ skip?: number; /** moves the scan along, in metres, so that no two blocks are the same */ off?: V2; /** how far each corner may stray, in metres */ rough?: number; l?: Luck; /** the way timber runs: 0, 1 or 2 for x, y or z */ grain?: 0 | 1 | 2 }

/** A block with square edges, its base at y as with `k.box`, and only the sides you ask for. Two triangles a side. */
export function cut(g: Kit, s: SurfaceId, [x, y, z, w, h, d]: Box, o: Cut = {}) {
  const R = new Turned(o.yaw, o.pitch, o.roll), b = batch(g, s), c = linear(o.tint ?? 0xffffff), tile = surfaceOf(s).tile, off = o.off, ou = off ? off[0] : x + z, ov = off ? off[1] : y, skip = o.skip ?? 0, cy = y + h / 2, q = o.rough ?? 0, l = q ? o.l : undefined;
  for (let i = 0; i < 8; i++) { const lx = (i & 1 ? w : -w) / 2 + (l ? l(-q, q) : 0), ly = (i & 2 ? h : -h) / 2 + (l ? l(-q, q) : 0), lz = (i & 4 ? d : -d) / 2 + (l ? l(-q, q) : 0), j = i * 3; LOCAL[j] = lx; LOCAL[j + 1] = ly; LOCAL[j + 2] = lz; PLACED[j] = x + R.x(lx, ly, lz); PLACED[j + 1] = cy + R.y(lx, ly, lz); PLACED[j + 2] = z + R.z(lx, ly, lz); }
  for (let f = 0; f < 6; f++) {
    if (skip & (1 << f)) continue; const ids = CORNERS[f]!, n = NORMALS[f]!, nx = R.x(n[0], n[1], n[2]), ny = R.y(n[0], n[1], n[2]), nz = R.z(n[0], n[1], n[2]), base = b.pos.length / 3, ax = f >> 1; let ua = ax === 0 ? 2 : 0, va = ax === 1 ? 2 : 1; if (o.grain === ua) [ua, va] = [va, ua];
    for (let e = 0; e < 4; e++) { const j = ids[e]! * 3; vertex(b, PLACED[j]!, PLACED[j + 1]!, PLACED[j + 2]!, nx, ny, nz, (LOCAL[j + ua]! + ou) / tile, (LOCAL[j + va]! + ov) / tile, c); } b.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
}
const LOCAL = new Float64Array(24), PLACED = new Float64Array(24);
const SIDES = CORNERS;
/** What feet, bullets and the bake know of a box that's drawn some other way: just what `k.box` would have told them, in the same order. */
export function ghost(k: Kit, s: SurfaceId, [x, y, z, w, h, d]: Box, o: { yaw?: number; pitch?: number; roll?: number; tint?: number; solid?: boolean } = {}) {
  const R = new Turned(o.yaw, o.pitch, o.roll), c = linear(o.tint ?? 0xffffff), hard = o.solid ?? true, cy = y + h / 2, hx = w / 2, hy = h / 2, hz = d / 2, P: V3[] = [];
  for (let i = 0; i < 8; i++) { const lx = i & 1 ? hx : -hx, ly = i & 2 ? hy : -hy, lz = i & 4 ? hz : -hz; P.push([x + R.x(lx, ly, lz), cy + R.y(lx, ly, lz), z + R.z(lx, ly, lz)]); }
  for (const q of SIDES) { k.tri(s, P[q[0]]!, P[q[1]]!, P[q[2]]!, c, hard); k.tri(s, P[q[0]]!, P[q[2]]!, P[q[3]]!, c, hard); }
}
class Nowhere extends Array<number> { override push() { return 0; } }
const nowhere: Batch = { pos: new Nowhere(), nor: new Nowhere(), uv: new Nowhere(), col: new Nowhere(), idx: new Nowhere() };
class Unkept extends Map<SurfaceId, Batch> { override get() { return nowhere; } }
/** Builds for feet, bullets, the bake and the dice, and doesn't so much as work out a picture. */
export function untold(k: Kit, make: () => void) { const drawn = k.batches; k.batches = new Unkept(); try { make(); } finally { k.batches = drawn; } }
/** Keeps `was` for feet, bullets, the bake and the dice, and shows `now` in its place. */
export const instead = (k: Kit, was: () => void, now: (g: Kit) => void) => { untold(k, was); seen(k, now); };
/** Draws with `now` what `k` would have drawn as a plain box. */
export const swap = (k: Kit, s: SurfaceId, at: Box, o: { yaw?: number; pitch?: number; roll?: number; tint?: number; solid?: boolean }, now: (g: Kit) => void) => { ghost(k, s, at, o); seen(k, now); };

/** One flat face, turned to look toward `out`, its scan laid on by `uv`. */
export function face(g: Kit, m: Paint, pts: V3[], out: V3, uv: V2[]) {
  const [a, b, c] = pts as [V3, V3, V3], d = pts[3] ?? a, u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], v = [d[0] - b[0], d[1] - b[1], d[2] - b[2]]; let n: V3 = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!]; const L = Math.hypot(...n); if (L < 1e-8) return;
  const back = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0, f = back ? -1 / L : 1 / L; n = [n[0] * f, n[1] * f, n[2] * f]; g.poly(m.surf, back ? [...pts].reverse() : pts, n, back ? [...uv].reverse() : uv, m.tint, false, false);
}

/** A stone set in a wall that runs along `axis`, showing on both sides. `q` is its outline, along the wall and up. `ch` cuts its edges back, so that two of them meet in a groove. `rims` says which of its edges can be seen from the side. 8 triangles plain, 24 with its edges cut. */
export function inWall(g: Kit, m: Paint, axis: "x" | "z", at: number, half: number, q: readonly V2[], ch: number, rims: readonly number[], sides: readonly number[] = [1, -1]) {
  const n = q.length, b = batch(g, m.surf), tile = surfaceOf(m.surf).tile, c = linear(m.tint), X = axis === "x", h = half - ch; let mu = 0, mv = 0, area = 0; for (let i = 0; i < n; i++) { const p = q[i]!, r = q[(i + 1) % n]!; mu += p[0] / n; mv += p[1] / n; area += p[0] * r[1] - r[0] * p[1]; }
  // along the wall, up, and out of it: `f` turns the outline the right way round for whichever side it's seen from
  const put = (u: number, v: number, o: number, nu: number, nv: number, no: number, s: number, t: number) => (X ? vertex(b, u, v, at + o, nu, nv, no, s / tile, t / tile, c) : vertex(b, at + o, v, u, no, nv, nu, s / tile, t / tile, c)), ccw = area > 0 === X, fan = (base: number, k: number, f: boolean) => { for (let i = 1; i < k - 1; i++) if (f) b.idx.push(base, base + i, base + i + 1); else b.idx.push(base, base + i + 1, base + i); };
  const cu = (p: V2) => (ch ? p[0] + Math.sign(mu - p[0]) * Math.min(ch, Math.abs(mu - p[0]) * 0.5) : p[0]), cv = (p: V2) => (ch ? p[1] + Math.sign(mv - p[1]) * Math.min(ch, Math.abs(mv - p[1]) * 0.5) : p[1]);
  for (const e of sides) { const base = b.pos.length / 3; for (let i = 0; i < n; i++) { const u = cu(q[i]!), v = cv(q[i]!); put(u, v, e * half, 0, 0, e, u + at, v); } fan(base, n, ccw === e > 0); }
  for (let i = 0; i < n; i++) {
    const p = q[i]!, r = q[(i + 1) % n]!, du = r[0] - p[0], dv = r[1] - p[1], L = Math.hypot(du, dv) || 1, s = area > 0 ? 1 : -1, nu = (dv / L) * s, nv = (-du / L) * s;
    if (ch) for (const e of sides) { const base = b.pos.length / 3, z = Math.SQRT1_2; put(p[0], p[1], e * h, nu * z, nv * z, e * z, p[0] + at, p[1]); put(r[0], r[1], e * h, nu * z, nv * z, e * z, r[0] + at, r[1]); put(cu(r), cv(r), e * half, nu * z, nv * z, e * z, cu(r) + at, cv(r)); put(cu(p), cv(p), e * half, nu * z, nv * z, e * z, cu(p) + at, cv(p)); fan(base, 4, ccw === e > 0); }
    if (rims.includes(i)) { const base = b.pos.length / 3, v0 = p[0] + p[1]; put(p[0], p[1], -h, nu, nv, 0, -h, v0); put(r[0], r[1], -h, nu, nv, 0, -h, v0 + L); put(r[0], r[1], h, nu, nv, 0, h, v0 + L); put(p[0], p[1], h, nu, nv, 0, h, v0); fan(base, 4, ccw); }
  }
}
/** The stones of an arch, cut to a wedge each, along the curve through `pts`. They reach `lip` inside it and `deep` outside. */
export function arched(g: Kit, m: readonly Paint[], axis: "x" | "z", at: number, half: number, pts: readonly V2[], lip: number, deep: number, ch: number, closed = false) {
  const n = pts.length, way = pts.map((p, i): V2 => { const a = pts[i ? i - 1 : closed ? n - 2 : 0]!, b = pts[i < n - 1 ? i + 1 : closed ? 1 : n - 1]!; if (!closed && (i === 0 || i === n - 1)) return [i ? 1 : -1, 0]; const x = b[0] - a[0], y = b[1] - a[1], L = Math.hypot(x, y) || 1; return [-y / L, x / L]; }), off = (i: number, d: number): V2 => [pts[i]![0] + way[i]![0] * d, pts[i]![1] + way[i]![1] * d];
  for (let i = 0; i + 1 < n; i++) inWall(g, m[i % m.length]!, axis, at, half, [off(i, -lip), off(i + 1, -lip), off(i + 1, deep), off(i, deep)], ch, [0, 2]);
}

/** Something turned on a lathe, or a square pier with its corners cut off when there's a `corner`. The scan keeps its size. `line` is [radius, height] from the bottom up. */
export function spin(g: Kit, m: Paint, at: V3, line: readonly V2[], o: { seg?: number; yaw?: number; pitch?: number; roll?: number; /** half of a side less this is where its corners are cut */ corner?: number; tints?: (j: number) => number; off?: number; dent?: (u: number, j: number) => number } = {}) {
  const b = batch(g, m.surf), R = o.yaw || o.pitch || o.roll ? new Turned(o.yaw, o.pitch, o.roll) : null, tile = surfaceOf(m.surf).tile, sq = o.corner, seg = sq ? 8 : (o.seg ?? 16), off = o.off ?? at[0] * 1.7 + at[2], [X, Y, Z] = at, circle = sq ? null : ring(seg), eighth = sq ? ring(8) : null;
  let wide = 0; for (const q of line) wide = Math.max(wide, q[0]); const slope = (j: number): V2 | null => { const p = line[j], q = line[j + 1]; if (!p || !q) return null; const r = q[0] - p[0], y = q[1] - p[1], L = Math.hypot(r, y) || 1; return [y / L, -r / L]; };
  const put = (px: number, y: number, pz: number, ca: number, n0: number, n1: number, sa: number, u: number, v: number, c: Readonly<V3>) => { const nx = ca * n0, nz = sa * n0; if (R) vertex(b, R.x(px, y, pz) + X, R.y(px, y, pz) + Y, R.z(px, y, pz) + Z, R.x(nx, n1, nz), R.y(nx, n1, nz), R.z(nx, n1, nz), u, v, c); else vertex(b, px + X, y + Y, pz + Z, nx, n1, nz, u, v, c); };
  let run = 0, before = null as V2 | null, f = slope(0); for (let j = 0; j + 1 < line.length; j++) {
    const after = slope(j + 1), [r0, y0] = line[j]!, [r1, y1] = line[j + 1]!, c = linear(o.tints?.(j) ?? m.tint), base = b.pos.length / 3, L = Math.hypot(r1 - r0, y1 - y0), blend = (h: V2 | null): V2 => { if (!h || h[0] * f![0] + h[1] * f![1] <= 0.6) return f!; const x = f![0] + h[0], y = f![1] + h[1], q = Math.hypot(x, y) || 1; return [x / q, y / q]; }, [a0, a1] = blend(before), [b0, b1] = blend(after), v0 = (run + Y) / tile, v1 = (run + L + Y) / tile, step = (Math.PI * 2 * wide) / seg / tile, u0 = off / tile;
    if (sq) for (let i = 0; i < 8; i++) { const ca = eighth![i * 2]!, sa = eighth![i * 2 + 1]!, q = base + i * 4, k = (i + 1) % 8, l0 = Math.max(0.001, r0 - sq), l1 = Math.max(0.001, r1 - sq), sx = OCT[i]!, ex = OCT[k]!; put(sx[0] * r0 + sx[1] * l0, y0, sx[2] * r0 + sx[3] * l0, ca, a0, a1, sa, u0 + i * step, v0, c); put(sx[0] * r1 + sx[1] * l1, y1, sx[2] * r1 + sx[3] * l1, ca, b0, b1, sa, u0 + i * step, v1, c); put(ex[0] * r1 + ex[1] * l1, y1, ex[2] * r1 + ex[3] * l1, ca, b0, b1, sa, u0 + (i + 1) * step, v1, c); put(ex[0] * r0 + ex[1] * l0, y0, ex[2] * r0 + ex[3] * l0, ca, a0, a1, sa, u0 + (i + 1) * step, v0, c); b.idx.push(q, q + 1, q + 2, q, q + 2, q + 3); }
    else {
      for (let i = 0; i <= seg; i++) { const ca = circle![i * 2]!, sa = circle![i * 2 + 1]!, k0 = o.dent ? r0 * o.dent((i % seg) / seg, j) : r0, k1 = o.dent ? r1 * o.dent((i % seg) / seg, j + 1) : r1; put(ca * k0, y0, sa * k0, ca, a0, a1, sa, u0 + i * step, v0, c); put(ca * k1, y1, sa * k1, ca, b0, b1, sa, u0 + i * step, v1, c); }
      for (let i = 0; i < seg; i++) { const q = base + i * 2; if (r1 > 1e-4) b.idx.push(q, q + 1, q + 3); else b.idx.push(q, q + 1, q + 2); if (r0 > 1e-4 && r1 > 1e-4) b.idx.push(q, q + 3, q + 2); }
    }
    run += L; before = f; f = after;
  }
}
/** Corners of a square with its own corners off, as so much of its half side and so much of that less the cut, for x and then z. */
const OCT = [[1, 0, 0, -1], [1, 0, 0, 1], [0, 1, 1, 0], [0, -1, 1, 0], [-1, 0, 0, 1], [-1, 0, 0, -1], [0, -1, -1, 0], [0, 1, -1, 0]] as const, rings = new Map<number, Float64Array>();
const ring = (n: number) => { let q = rings.get(n); if (!q) { q = new Float64Array(n * 2 + 2); for (let i = 0; i <= n; i++) { const a = ((i % n) / n) * Math.PI * 2; q[i * 2] = Math.cos(a); q[i * 2 + 1] = Math.sin(a); } rings.set(n, q); } return q; };

/** `stain` with `mossy`, worked out in numbers, for things with a great many corners. */
export function mossed(k: Kit, l: Luck, y0: number, high: number, much: number, make: () => void) {
  const was = sizes(k), s = l(0, 90); make();
  for (const [q, b] of k.batches) for (let i = (was.get(q)?.[0] ?? 0) * 3; i < b.pos.length; i += 3) { const x = b.pos[i]!, y = b.pos[i + 1]!, t = Math.max(0, Math.min(1, (noise(x * 1.7 + s, b.pos[i + 2]! * 1.7 + y * 2.3) - 0.35) * 1.8)) * Math.max(0.15, 1 - (y - y0) / high) * much; b.col[i] = b.col[i]! * (1 - 0.55 * t); b.col[i + 1] = b.col[i + 1]! * (1 - 0.2 * t); b.col[i + 2] = b.col[i + 2]! * (1 - 0.75 * t); }
}
/** Rolls the kit's dice as often as `ivy` over the same ground would, for ivy on a side nobody sees. It has to keep step with `ivy` in parts/green.ts, or everything built after it moves. */
export function ivyRolls(k: Kit, L: number, h: number, thick = 1) {
  const s = k.rand(0, 99); for (let i = Math.round(L * h * 4.4 * thick); i > 0; i--) { const u = k.rand(), v = k.rand(); if (v > 0.35 + 0.75 * noise(u * L * 0.6 + s, 2) + 0.2 * (noise(u * L * 2.3, s) - 0.5)) continue; for (let j = 0; j < 7; j++) k.rand(); }
}

/** Builds, then moves each corner of what it drew a little, the same way for corners that meet, so a block looks broken and not sawn. */
export function warp(k: Kit, by: number, size: number, make: () => void, only?: SurfaceId) {
  const was = sizes(k); make(); for (const [s, b] of k.batches) if (!only || s === only) for (let i = (was.get(s)?.[0] ?? 0) * 3; i < b.pos.length; i += 3) { const x = b.pos[i]! / size, y = b.pos[i + 1]! / size, z = b.pos[i + 2]! / size; b.pos[i] = b.pos[i]! + Math.sin(x * 2.3 + y * 3.1 + z * 4.7) * by * 0.7; b.pos[i + 1] = b.pos[i + 1]! + Math.sin(z * 2.9 + x * 4.1 - y * 1.7 + 2) * by * 0.4; b.pos[i + 2] = b.pos[i + 2]! + Math.sin(y * 3.7 - z * 2.1 + x * 3.3 + 4) * by * 0.7; }
}
/** Builds, then lights each face by the way it really lies, so its edges are sharp. For things made of loose faces, as a box is. */
export function facet(k: Kit, s: SurfaceId, make: () => void) {
  const b = batch(k, s), i0 = b.idx.length; make(); const { pos: p, nor, idx } = b;
  for (let i = i0; i < idx.length; i += 3) { const [a, c, d] = [idx[i]! * 3, idx[i + 1]! * 3, idx[i + 2]! * 3], u = [p[c]! - p[a]!, p[c + 1]! - p[a + 1]!, p[c + 2]! - p[a + 2]!] as V3, v = [p[d]! - p[a]!, p[d + 1]! - p[a + 1]!, p[d + 2]! - p[a + 2]!] as V3, n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], L = Math.hypot(...n) || 1; for (const q of [a, c, d]) for (let j = 0; j < 3; j++) nor[q + j] = nor[q + j]! * 0.25 + (n[j]! / L) * 0.75; }
}
/** Six stones knocked about in six ways, each 1.4 by 0.8 by 1, worked out the first time one is wanted. Doing it for every stone took longer than the rest of the abbey. */
let quarry: Batch[] | null = null;
const cutOnce = () => Array.from({ length: 6 }, (_, i): Batch => { const g = new Kit(); g.drawnOnly = true; facet(g, "limewash", () => warp(g, 0.16, 0.64, () => g.box("limewash", i * 7.3, -0.4, i * 3.1, 1.4, 0.8, 1, { solid: false, bevel: 0.05 + (i % 4) * 0.022 }))); const b = g.batches.get("limewash")!; for (let j = 0; j < b.pos.length; j += 3) { b.pos[j] = b.pos[j]! - i * 7.3; b.pos[j + 2] = b.pos[j + 2]! - i * 3.1; } return b; });
/** A piece of broken masonry lying about: one stone, sawn once and knocked since. 44 triangles. */
export function chunk(g: Kit, m: Paint, at: V3, size: V3, l: Luck, o: { yaw?: number; pitch?: number; roll?: number } = {}) {
  const q = (quarry ??= cutOnce())[Math.floor(l(0, 6))]!, b = batch(g, m.surf), base = b.pos.length / 3, R = new Turned(o.yaw, o.pitch, o.roll), sx = size[0] / 1.4, sy = size[1] / 0.8, sz = size[2], c = linear(m.tint), f = (surfaceOf("limewash").tile / surfaceOf(m.surf).tile) * sz, ou = l(), ov = l(), { pos, nor, uv } = q;
  for (let i = 0, j = 0; i < pos.length; i += 3, j += 2) { const x = pos[i]! * sx, y = pos[i + 1]! * sy, z = pos[i + 2]! * sz, n0 = nor[i]!, n1 = nor[i + 1]!, n2 = nor[i + 2]!; vertex(b, at[0] + R.x(x, y, z), at[1] + size[1] / 2 + R.y(x, y, z), at[2] + R.z(x, y, z), R.x(n0, n1, n2), R.y(n0, n1, n2), R.z(n0, n1, n2), uv[j]! * f + ou, uv[j + 1]! * f + ov, c); }
  for (const i of q.idx) b.idx.push(base + i);
}

/** Builds, then leaves out the triangles `gone` says yes to, going by their three corners. */
export function without(k: Kit, make: () => void, gone: (s: SurfaceId, b: Batch, i: number, j: number, q: number) => boolean) {
  const was = sizes(k); make(); for (const [s, b] of k.batches) { const [v0, i0] = was.get(s) ?? [0, 0]; if (b.pos.length === v0 * 3) continue; let w = i0; for (let i = i0; i < b.idx.length; i += 3) { const p = b.idx[i]!, q = b.idx[i + 1]!, r = b.idx[i + 2]!; if (gone(s, b, p * 3, q * 3, r * 3)) continue; b.idx[w++] = p; b.idx[w++] = q; b.idx[w++] = r; } if (w < b.idx.length) { b.idx.length = w; squeeze(b, v0, i0); } }
}
/** Builds, then draws some of it in other stuff: the scan is put back to its right size and the colour multiplied. */
export function reskin(k: Kit, make: () => void, to: Partial<Record<SurfaceId, Paint & { /** brighter by this much, for a dark scan */ gain?: number }>>) {
  const all = k.batches, mine = new Map(all); for (const s of Object.keys(to) as SurfaceId[]) mine.delete(s); k.batches = mine; try { make(); } finally { k.batches = all; }
  for (const [s, from] of mine) { const m = to[s]; if (!m) { if (!all.has(s)) all.set(s, from); continue; } const b = batch(k, m.surf), base = b.pos.length / 3, f = surfaceOf(s).tile / surfaceOf(m.surf).tile, c = linear(m.tint), n = m.gain ?? 1; for (const v of from.pos) b.pos.push(v); for (const v of from.nor) b.nor.push(v); for (const v of from.uv) b.uv.push(v * f); for (let i = 0; i < from.col.length; i++) b.col.push(from.col[i]! * c[i % 3]! * n); for (const v of from.idx) b.idx.push(v + base); }
}

/** Lays paving on a floor that `make` builds with its top at `y`. The floor's own top drops 2 cm and goes dark, and shows between the flags. */
export function flagged(k: Kit, m: Paint, y: number, rects: readonly Rect[], make: () => void, o: { size?: number; along?: "x" | "z"; joint?: number } = {}) {
  const was = sizes(k); make(); for (const [s, b] of k.batches) for (let i = (was.get(s)?.[0] ?? 0) * 3; i < b.pos.length; i += 3) if (b.nor[i + 1]! > 0.99 && Math.abs(b.pos[i + 1]! - y) < 1e-4) { b.pos[i + 1] = y - 0.02; for (let j = 0; j < 3; j++) b.col[i + j] = b.col[i + j]! * 0.3; }
  seen(k, (g) => { for (const r of rects) flags(g, m, y, r, o); });
}
/** Flags of all lengths in rows, two triangles each, no two from the same part of the scan. */
export function flags(g: Kit, m: Paint, y: number, [x0, x1, z0, z1]: Rect, o: { size?: number; along?: "x" | "z"; joint?: number } = {}) {
  const X = (o.along ?? (x1 - x0 > z1 - z0 ? "x" : "z")) === "x", [a0, a1, c0, c1] = X ? [x0, x1, z0, z1] : [z0, z1, x0, x1], size = o.size ?? 0.85, rows = Math.max(1, Math.round((c1 - c0) / size)), p = (c1 - c0) / rows, e = (o.joint ?? 0.016) / 2, l = luck([(x0 + x1) / 2, y, (z0 + z1) / 2], 31), b = batch(g, m.surf), tile = surfaceOf(m.surf).tile, tint = linear(m.tint);
  for (let i = 0; i < rows; i++) for (let u = a0; u < a1 - 0.01; ) {
    let v = u + size * l(0.8, 1.9); if (a1 - v < size * 0.6) v = a1; const f = l(0.8, 1.1) * (l.one(9) ? 0.82 : 1), w = l(-0.03, 0.03), d = l.one(4) ? l(0.002, 0.007) : 0, ou = l(0, 5), ov = l(0, 5), q = [[u + e, c0 + p * i + e], [v - e, c0 + p * i + e], [v - e, c0 + p * (i + 1) - e], [u + e, c0 + p * (i + 1) - e]], base = b.pos.length / 3, c: V3 = [tint[0] * (f + w), tint[1] * f, tint[2] * (f - w)];
    for (const [s, t] of q) vertex(b, X ? s! : t!, y - d, X ? t! : s!, 0, 1, 0, (s! + ou) / tile, (t! + ov) / tile, c); if (X) b.idx.push(base, base + 2, base + 1, base, base + 3, base + 2); else b.idx.push(base, base + 1, base + 2, base, base + 2, base + 3); u = v;
  }
}
export { around };

/** Turns the grain of timber along each board that's longer than it's broad. The scan's planks run up, and a box lays it on by the map's axes, so a beam came out as a row of short ends. */
export function grain(k: Kit, ids: readonly SurfaceId[]) {
  for (const s of ids) { const b = k.batches.get(s); if (!b) continue; const { idx, pos, uv } = b;
    for (let i = 0; i + 5 < idx.length; ) {
      const q = idx[i]!; if (idx[i + 1] !== q + 1 || idx[i + 2] !== q + 2 || idx[i + 3] !== q || idx[i + 4] !== q + 2 || idx[i + 5] !== q + 3) { i += 3; continue; } i += 6;
      let u = 0, v = 0; for (const e of [1, 3]) { const p = q + e, L = Math.hypot(pos[p * 3]! - pos[q * 3]!, pos[p * 3 + 1]! - pos[q * 3 + 1]!, pos[p * 3 + 2]! - pos[q * 3 + 2]!); if (Math.abs(uv[p * 2]! - uv[q * 2]!) > Math.abs(uv[p * 2 + 1]! - uv[q * 2 + 1]!)) u += L; else v += L; }
      if (u > v * 1.4) for (let j = q; j < q + 4; j++) { const t = uv[j * 2]!; uv[j * 2] = uv[j * 2 + 1]!; uv[j * 2 + 1] = t; }
    } }
}

/** A pier of ashlar with dressed stones up its corners. `skip` leaves out sides, `rows` is about how tall a corner stone is. */
export function quoined(g: Kit, m: Paint, trim: readonly Paint[], [x, y, z, w, h, d]: Box, o: { rows?: number; skip?: number; ch?: number } = {}) {
  const skip = o.skip ?? 0; cut(g, m.surf, [x, y, z, w, h, d], { tint: m.tint, skip: skip | TOP | UNDER, off: [x + z, y + h / 2] }); const n = Math.max(1, Math.round(h / (o.rows ?? 0.44))), p = h / n;
  for (const [sx, sz, ex, ez] of [[1, 1, E, S], [1, -1, E, N], [-1, 1, W, S], [-1, -1, W, N]] as const) { if (skip & ex && skip & ez) continue; for (let i = 0; i < n; i++) { const long = (i + (sx * sz > 0 ? 0 : 1)) % 2, a = long ? 0.4 : 0.24, b = long ? 0.24 : 0.4, t = trim[(i * 7 + (sx > 0 ? 1 : 0)) % trim.length]!, f = 0.84 + 0.16 * hash(i + x, sx * 3 + sz + z), shade = ((t.tint >> 16) & 255) * f << 16 | ((t.tint >> 8) & 255) * f << 8 | (t.tint & 255) * f; cut(g, t.surf, [x + sx * (w / 2 - a / 2 + 0.01), y + p * i, z + sz * (d / 2 - b / 2 + 0.01), a, p, b], { tint: shade, skip: TOP | UNDER | (skip & (ex | ez)), off: [i * 1.3 + x + sz, i * 0.7 + z] }); } }
}
export { mix, hash };
