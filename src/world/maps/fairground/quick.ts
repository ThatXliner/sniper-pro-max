import { Kit, linear, Turned, vertex, type Batch } from "../../kit";
import { seen, sizes, within, type Lathe } from "../../parts/hand";
import { batch, mix, rgb, type V2, type V3 } from "../../parts/mesh";
import * as shapes from "../../shapes";
import { surfaceOf, type SurfaceId } from "../../surfaces";

/** The same shapes as `lathe` and `limb` in parts/, made in less time and with fewer corners, because neighbouring faces share theirs. And two ways to build less: things that come in dozens are made once and set down many times, and what's only there for the bake isn't drawn first. */
const rounds: Float64Array[] = [];
/** Cosine and sine for each of `n` sides, and the first again at the end. */
const round = (n: number) => { let r = rounds[n]; if (!r) { rounds[n] = r = new Float64Array(n * 2 + 2); for (let i = 0; i <= n; i++) { const a = ((i % n) / n) * Math.PI * 2; r[i * 2] = Math.cos(a); r[i * 2 + 1] = Math.sin(a); } } return r; };
/** `flat` from shapes.ts. */
export function flat(g: Kit, s: SurfaceId, pts: V3[], tint = 0xffffff, solid = true) {
  if (!g.drawnOnly) return shapes.flat(g, s, pts, tint, solid);
  const a = pts[0]!, b = pts[1]!, c = pts[2]!, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, L = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1, x = Math.abs(nx), y = Math.abs(ny), z = Math.abs(nz), B = batch(g, s), base = B.pos.length / 3, tile = surfaceOf(s).tile, k = linear(tint), i = x > y && x > z ? 2 : 0, j = i || y <= z ? 1 : 2;
  for (const p of pts) vertex(B, p[0], p[1], p[2], nx / L, ny / L, nz / L, p[i]! / tile, p[j]! / tile, k); for (let q = 1; q < pts.length - 1; q++) B.idx.push(base, base + q, base + q + 1);
}
/** `lathe` from parts/hand.ts. */
export function lathe(g: Kit, s: SurfaceId, at: V3, line: readonly V2[], o: Lathe = {}) {
  const b = batch(g, s), N = o.seg ?? 8, T = round(N), R = new Turned(o.yaw, o.pitch, o.roll), tint = typeof o.tint === "function" ? o.tint : null, plain = tint ? null : linear((o.tint as number | undefined) ?? 0xffffff), last = line.length - 1, from = o.from ?? 0, way: V2[] = [];
  for (let j = 0; j < last; j++) { const dr = line[j + 1]![0] - line[j]![0], dy = line[j + 1]![1] - line[j]![1], L = Math.sqrt(dr * dr + dy * dy) || 1; way.push([dy / L, -dr / L]); }
  const ring = (j: number, n: number, m: number) => { const base = b.pos.length / 3, L = Math.sqrt(n * n + m * m) || 1, [r0, y] = line[j]!; n /= L; m /= L; for (let i = 0; i <= N; i++) { const u = (i % N) / N, c = T[i * 2]!, z = T[i * 2 + 1]!, r = o.dent ? r0 * o.dent(u, j) : r0; vertex(b, R.x(c * r, y, z * r) + at[0], R.y(c * r, y, z * r) + at[1], R.z(c * r, y, z * r) + at[2], R.x(c * n, m, z * n), R.y(c * n, m, z * n), R.z(c * n, m, z * n), i / N, y * 2, plain ?? tint!(u, j)); } return base; };
  const tip = (j: number) => line[j]![0] < 1e-4, meet = (j: number) => { const p = way[j - 1], q = way[j]; return p && q && p[0] * q[0] + p[1] * q[1] > 0.35; }; let low = -1;
  for (let j = from; j < last; j++) {
    const f = way[j]!, side = (e: number) => { if (tip(e) && Math.abs(f[1]) > 0.45) return ring(e, 0, Math.sign(f[1])); if (!meet(e)) return ring(e, f[0], f[1]); const p = way[e - 1]!, q = way[e]!; return ring(e, p[0] + q[0], p[1] + q[1]); };
    const lo = low < 0 ? side(j) : low, hi = side(j + 1); low = j + 1 < last && meet(j + 1) && !tip(j + 1) ? hi : -1;
    for (let i = 0; i < N; i++) { if (!tip(j + 1)) b.idx.push(lo + i, hi + i, hi + i + 1); else b.idx.push(lo + i, hi + i, lo + i + 1); if (!tip(j) && !tip(j + 1)) b.idx.push(lo + i, hi + i + 1, lo + i + 1); }
  }
}
/** `lump` from parts/hand.ts. */
export function lump(g: Kit, s: SurfaceId, at: V3, r: V3, tint: Lathe["tint"], o: Omit<Lathe, "tint"> & { rows?: number; whole?: boolean } = {}) {
  const n = o.rows ?? 3, a0 = o.whole ? -Math.PI / 2 : -0.45, q = r[2] / r[0], line = Array.from({ length: n + 1 }, (_, i): V2 => { const a = mix(a0, Math.PI / 2, i / n); return [i === n || (!i && o.whole) ? 0 : Math.cos(a) * r[0], Math.sin(a) * r[1]]; }); lathe(g, s, at, line, { ...o, tint, dent: q === 1 ? o.dent : (u, j) => { const a = u * Math.PI * 2; return (1 / Math.hypot(Math.cos(a), Math.sin(a) / q)) * (o.dent?.(u, j) ?? 1); } });
}
interface Tube { cap?: boolean; tint?: number | ((i: number, j: number) => V3) }
/** `limb` from parts/mesh.ts, always smooth and only looked at. */
export function tube(g: Kit, s: SurfaceId, pts: readonly V3[], r: (t: number) => number, seg: number, o: Tube = {}) {
  const b = batch(g, s), tile = surfaceOf(s).tile, T = round(seg), n = pts.length, tint = typeof o.tint === "function" ? o.tint : null, plain = tint ? null : rgb((o.tint as number | undefined) ?? 0xffffff), first = b.pos.length / 3; let v = 0, ex = 0, ey = 0, ez = 0;
  for (let j = 0; j < n; j++) {
    const p = pts[j]!, q0 = pts[Math.max(0, j - 1)]!, q1 = pts[Math.min(n - 1, j + 1)]!; let dx = q1[0] - q0[0], dy = q1[1] - q0[1], dz = q1[2] - q0[2]; const L = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1; dx /= L; dy /= L; dz /= L;
    // two ways across it, square to where it goes, and turned no more than they must be since the last ring
    if (j) { const k = ex * dx + ey * dy + ez * dz; ex -= dx * k; ey -= dy * k; ez -= dz * k; } else if (Math.abs(dy) > 0.7) { ex = 1 - dx * dx; ey = -dy * dx; ez = -dz * dx; } else { ex = dz; ey = 0; ez = -dx; } const E = Math.sqrt(ex * ex + ey * ey + ez * ez); ex /= E; ey /= E; ez /= E; const fx = dy * ez - dz * ey, fy = dz * ex - dx * ez, fz = dx * ey - dy * ex;
    const q = r(j / (n - 1)), lean = (r(Math.max(0, j - 1) / (n - 1)) - r(Math.min(n - 1, j + 1) / (n - 1))) / L, m = Math.sqrt(1 * 1 + lean * lean); if (j) { const w = pts[j - 1]!; v += Math.hypot(p[0] - w[0], p[1] - w[1], p[2] - w[2]); }
    for (let i = 0; i <= seg; i++) { const c = T[i * 2]!, z = T[i * 2 + 1]!, x = ex * c + fx * z, y = ey * c + fy * z, w = ez * c + fz * z; vertex(b, p[0] + x * q, p[1] + y * q, p[2] + w * q, (x + dx * lean) / m, (y + dy * lean) / m, (w + dz * lean) / m, ((i / seg) * 6.283 * q) / tile, v / tile, plain ?? tint!(i % seg, j)); }
    if (o.cap && (!j || j === n - 1)) { const e = j ? 1 : -1, base = b.pos.length / 3; for (let i = 0; i < seg; i++) { const c = T[i * 2]!, z = T[i * 2 + 1]!; vertex(b, p[0] + (ex * c + fx * z) * q, p[1] + (ey * c + fy * z) * q, p[2] + (ez * c + fz * z) * q, dx * e, dy * e, dz * e, (c * q) / tile, (z * q) / tile, plain ?? tint!(i, j)); } for (let i = 1; i < seg - 1; i++) if (j) b.idx.push(base, base + i, base + i + 1); else b.idx.push(base, base + i + 1, base + i); }
    if (j) { const hi = first + j * (seg + 1) + (o.cap ? seg : 0), lo = j === 1 ? first : hi - seg - 1; for (let i = 0; i < seg; i++) b.idx.push(lo + i, lo + i + 1, hi + i + 1, lo + i, hi + i + 1, hi + i); }
  }
}

/** `placed` from parts/mesh.ts, for things that stand up straight. What's solid comes out just the same, slivers left out and all. */
export function placed(k: Kit, p: V3, yaw: number, make: () => void) {
  const c = Math.cos(yaw), s = Math.sin(yaw), put = (q: V3): V3 => [p[0] + (c * q[0] + s * q[2]), p[1] + q[1], p[2] + (-s * q[0] + c * q[2])], turn = (q: V3): V3 => [c * q[0] + s * q[2], q[1], -s * q[0] + c * q[2]], S = k.soup, was = sizes(k), q0 = S.solid.length, l0 = k.lamps.length, p0 = k.props.length, e0 = k.loose; within(put, make);
  const move = (a: number[], from: number, dx: number, dy: number, dz: number) => { for (let i = from, n = a.length; i < n; i += 3) { const x = a[i]!, z = a[i + 2]!; a[i] = dx + (c * x + s * z); a[i + 1] = dy + a[i + 1]!; a[i + 2] = dz + (-s * x + c * z); } };
  let w = q0; for (let i = q0; i < S.solid.length; i++) {
    const a = i * 9, P = S.pos; if (!S.solid[i]) { const x = P[a]!, y = P[a + 1]!, z = P[a + 2]!, ux = P[a + 3]! - x, uy = P[a + 4]! - y, uz = P[a + 5]! - z, vx = P[a + 6]! - x, vy = P[a + 7]! - y, vz = P[a + 8]! - z; if (!(Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) > 0.07)) continue; }
    if (w < i) { for (let j = 0; j < 9; j++) P[w * 9 + j] = P[a + j]!; for (let j = 0; j < 3; j++) S.albedo[w * 3 + j] = S.albedo[i * 3 + j]!; S.surface[w] = S.surface[i]!; S.solid[w] = S.solid[i]!; } w++;
  }
  S.pos.length = w * 9; S.albedo.length = w * 3; S.surface.length = S.solid.length = w;
  for (const [id, b] of k.batches) { const from = (was.get(id)?.[0] ?? 0) * 3; if (b.pos.length > from) { move(b.pos, from, p[0], p[1], p[2]); move(b.nor, from, 0, 0, 0); } } move(S.pos, q0 * 9, p[0], p[1], p[2]);
  for (const l of k.lamps.slice(l0)) l.pos = put(l.pos); for (const q of k.props.slice(p0)) { q.pos = put(q.pos); q.yaw += yaw; } k.carry(e0, put, turn);
}
const SIDES = [[5, 1, 3, 7], [0, 4, 6, 2], [6, 7, 3, 2], [0, 1, 5, 4], [4, 5, 7, 6], [1, 0, 2, 3]] as const;
/** What a box is to feet, bullets and the bake: the same sides in the same order as `Kit.box`. */
export function boxed(k: Kit, s: SurfaceId, x: number, y: number, z: number, w: number, h: number, d: number, o: NonNullable<Parameters<Kit["box"]>[7]> = {}) {
  const R = new Turned(o.yaw, o.pitch, o.roll), cy = y + h / 2, c = linear(o.tint ?? 0xffffff), P: V3[] = []; for (let i = 0; i < 8; i++) { const a = i & 1 ? w / 2 : -w / 2, b = i & 2 ? h / 2 : -h / 2, e = i & 4 ? d / 2 : -d / 2; P.push([x + R.x(a, b, e), cy + R.y(a, b, e), z + R.z(a, b, e)]); }
  for (const q of SIDES) { k.tri(s, P[q[0]]!, P[q[1]]!, P[q[2]]!, c, o.solid ?? true); k.tri(s, P[q[0]]!, P[q[2]]!, P[q[3]]!, c, o.solid ?? true); }
}
/** As `instead` in parts/hand.ts: `was` goes to the bake and `now` is what's seen. But boxes, cylinders and flat faces in `was` aren't drawn at all, where that one draws them and throws them away. */
export function instead(k: Kit, was: () => void, now: (g: Kit) => void) {
  const { batches, box, poly, cyl } = k; k.batches = new Map();
  k.box = (s, x, y, z, w, h, d, o) => boxed(k, s, x, y, z, w, h, d, o);
  k.poly = (s, pts, _n, _uv, tint = 0xffffff, solid = true, soup = true) => { if (soup) { const c = linear(tint); for (let i = 1; i < pts.length - 1; i++) k.tri(s, pts[0]!, pts[i]!, pts[i + 1]!, c, solid); } };
  k.cyl = (s, x, y, z, r0, r1, h, seg = 14, o = {}) => {
    const R = new Turned(o.yaw, o.pitch, o.roll), c = linear(o.tint ?? 0xffffff), stop = o.solid ?? true, ring = (r: number, e: number) => Array.from({ length: seg }, (_, i): V3 => { const a = (i / seg) * Math.PI * 2, u = Math.cos(a) * r, w = Math.sin(a) * r; return [x + R.x(u, e, w), y + R.y(u, e, w), z + R.z(u, e, w)]; }), lo = ring(r0, 0), hi = ring(r1, h);
    for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; k.tri(s, lo[i]!, hi[i]!, hi[j]!, c, stop); k.tri(s, lo[i]!, hi[j]!, lo[j]!, c, stop); if (i > 0 && i < seg - 1) { k.tri(s, hi[0]!, hi[j]!, hi[i]!, c, stop); k.tri(s, lo[0]!, lo[i]!, lo[j]!, c, stop); } }
  };
  try { was(); } finally { k.batches = batches; k.box = box; k.poly = poly; k.cyl = cyl; } seen(k, now);
}

/** Stand-ins for the colours a copy brings itself. Shade them as you like, but don't mix them. */
export const DYES = [0xff0000, 0x00ff00, 0x0000ff] as const;
const made = new WeakMap<Map<SurfaceId, Batch>, Map<string, [SurfaceId, Batch][]>>();
/** Sets down a copy of what `make` builds round 0,0,0, making it only the first time `key` comes up in a map. `dyes` are the colours for this copy where `make` used `DYES`. */
export function stamp(g: Kit, key: string, make: (g: Kit) => void, at: V3, o: { yaw?: number; pitch?: number; roll?: number; scale?: number; dyes?: readonly V3[] } = {}) {
  let all = made.get(g.batches); if (!all) made.set(g.batches, (all = new Map())); if (g.mirrored) key += "'"; let one = all.get(key);
  if (!one) { const own = new Kit(); own.drawnOnly = true; own.mirrored = g.mirrored; make(own); all.set(key, (one = [...own.batches])); }
  const R = new Turned(o.yaw, o.pitch, o.roll), s = o.scale ?? 1, dyes = o.dyes;
  for (const [id, { pos, nor, uv, col, idx, fade }] of one) {
    let b = g.batches.get(id); if (!b) g.batches.set(id, (b = { pos: [], nor: [], uv: [], col: [], idx: [] })); const base = b.pos.length / 3;
    for (let i = 0; i < pos.length; i += 3) {
      const x = pos[i]! * s, y = pos[i + 1]! * s, z = pos[i + 2]! * s, u = nor[i]!, v = nor[i + 1]!, w = nor[i + 2]!, r = col[i]!, q = col[i + 1]!, t = col[i + 2]!; b.pos.push(R.x(x, y, z) + at[0], R.y(x, y, z) + at[1], R.z(x, y, z) + at[2]); b.nor.push(R.x(u, v, w), R.y(u, v, w), R.z(u, v, w));
      const dye = dyes && (r > 0 ? !q && !t && dyes[0] : q > 0 ? !t && dyes[1] : t > 0 && dyes[2]); if (dye) { const f = r + q + t; b.col.push(dye[0] * f, dye[1] * f, dye[2] * f); } else b.col.push(r, q, t);
    }
    for (let i = 0; i < uv.length; i++) b.uv.push(uv[i]!); for (let i = 0; i < idx.length; i++) b.idx.push(idx[i]! + base); if (fade) { b.fade ??= []; for (const f of fade) b.fade.push(f); }
  }
}
