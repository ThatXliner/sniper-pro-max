import { Turned, linear, type Batch, type Kit } from "../../kit";
import { seen } from "../../parts/hand";
import { batch, type V3 } from "../../parts/mesh";
import { SURFACES, type SurfaceId } from "../../surfaces";

/** The corners of a box's sides, as the kit counts them. */
const SIDES = [[5, 1, 3, 7], [0, 4, 6, 2], [6, 7, 3, 2], [0, 1, 5, 4], [4, 5, 7, 6], [1, 0, 2, 3]] as const, MILK: V3 = [0.6, 0.6, 0.6];
/** Where a corner of a box is and what's on it, a whole face at a time. `m` is the three ways the box points, one after another, and `at` its middle. */
function face(b: Batch, m: readonly number[], x: number, y: number, z: number, tile: number, c: Readonly<V3>, l: readonly number[], n: readonly number[], count: number, ax: number) {
  const base = b.pos.length / 3;
  for (let i = 0; i < count; i++) { const o = i * 3, u = l[o]!, v = l[o + 1]!, w = l[o + 2]!, a = n[i]! * 3, s = a < 0 ? -1 : 1, q = a < 0 ? -a - 3 : a; b.pos.push(x + m[0]! * u + m[3]! * v + m[6]! * w, y + m[1]! * u + m[4]! * v + m[7]! * w, z + m[2]! * u + m[5]! * v + m[8]! * w); b.nor.push(s * m[q]!, s * m[q + 1]!, s * m[q + 2]!); b.uv.push((ax === 0 ? w + z : u + x) / tile, (ax === 1 ? w + z : v + y) / tile); b.col.push(c[0], c[1], c[2]); }
  for (let i = 1; i < count - 1; i++) b.idx.push(base, base + i, base + i + 1);
}
const L: number[] = new Array<number>(12).fill(0), W: number[] = [0, 0, 0, 0], UPRIGHT = [1, 0, 0, 0, 1, 0, 0, 0, 1];
/** The way a side faces, as `face` wants it: 0, 1 or 2 for the axis, and -1, -2 or -3 the other way along it. */
const way = (ax: number, sg: number) => (sg > 0 ? ax : -1 - ax);
/** What the kit draws for a box, corner for corner. A village is four fifths boxes, and most of them stand up straight. */
function draw(b: Batch, m: readonly number[], x: number, y: number, z: number, h: V3, bv: number, tile: number, c: Readonly<V3>) {
  for (let ax = 0; ax < 3; ax++) for (let sg = 1; sg > -2; sg -= 2) { const u = (ax + 1) % 3, v = (ax + 2) % 3, hu = h[u]! - bv, hv = h[v]! - bv; for (let i = 0; i < 4; i++) { const p = i === 1 || i === 2 ? 1 : -1, q = i > 1 ? 1 : -1; L[i * 3 + ax] = sg * h[ax]!; L[i * 3 + u] = (sg > 0 ? p : q) * hu; L[i * 3 + v] = (sg > 0 ? q : p) * hv; W[i] = way(ax, sg); } face(b, m, x, y, z, tile, c, L, W, 4, ax); }
  if (bv <= 0.004) return;
  for (let ax = 0; ax < 3; ax++) { const u = (ax + 1) % 3, v = (ax + 2) % 3; for (let su = 1; su > -2; su -= 2) for (let sv = 1; sv > -2; sv -= 2) { for (let i = 0; i < 4; i++) { const j = su * sv > 0 ? 3 - i : i, on = j < 2; L[i * 3 + ax] = (j === 1 || j === 2 ? 1 : -1) * (h[ax]! - bv); L[i * 3 + u] = su * (on ? h[u]! : h[u]! - bv); L[i * 3 + v] = sv * (on ? h[v]! - bv : h[v]!); W[i] = on ? way(u, su) : way(v, sv); } face(b, m, x, y, z, tile, c, L, W, 4, u); } }
  for (let sx = 1; sx > -2; sx -= 2) for (let sy = 1; sy > -2; sy -= 2) for (let sz = 1; sz > -2; sz -= 2) { for (let i = 0; i < 3; i++) { const j = sx * sy * sz < 0 ? 2 - i : i; L[i * 3] = sx * (j === 0 ? h[0] : h[0] - bv); L[i * 3 + 1] = sy * (j === 1 ? h[1] : h[1] - bv); L[i * 3 + 2] = sz * (j === 2 ? h[2] : h[2] - bv); W[i] = way(j, j === 0 ? sx : j === 1 ? sy : sz); } face(b, m, x, y, z, tile, c, L, W, 3, 0); }
}
const ghosts = new WeakMap<Kit, { on: boolean }>();
/** Makes the kit quicker at what this map asks of it most: boxes, and shapes that feet, bullets and the bake go by and nobody sees. They come out the kit's own, number for number. */
export function quick(k: Kit) {
  const had = ghosts.get(k); if (had) return had; const G = { on: false }; ghosts.set(k, G); const { box, poly, cyl, drape } = k;
  k.box = function (s, x, y, z, w, h, d, o = {}) {
    if (o.draw && !G.on) return box.call(k, s, x, y, z, w, h, d, o);
    const a = w / 2, b = h / 2, e = d / 2, cy = y + b, c = linear(o.tint ?? 0xffffff), R = o.yaw || o.pitch || o.roll ? new Turned(o.yaw, o.pitch, o.roll) : null; if (!G.on) draw(batch(k, s), R ? [...R.all(1, 0, 0), ...R.all(0, 1, 0), ...R.all(0, 0, 1)] : UPRIGHT, x, cy, z, [a, b, e], Math.min(o.bevel ?? 0.025, w / 4, h / 4, d / 4), SURFACES[s].tile, c); if (k.drawnOnly) return;
    const P: V3[] = [], hard = o.solid ?? true; for (let i = 0; i < 8; i++) { const lx = i & 1 ? a : -a, ly = i & 2 ? b : -b, lz = i & 4 ? e : -e; P.push(R ? [x + R.x(lx, ly, lz), cy + R.y(lx, ly, lz), z + R.z(lx, ly, lz)] : [x + lx, cy + ly, z + lz]); }
    for (const q of SIDES) { k.tri(s, P[q[0]]!, P[q[1]]!, P[q[2]]!, c, hard); k.tri(s, P[q[0]]!, P[q[2]]!, P[q[3]]!, c, hard); }
  };
  k.poly = function (s, pts, n, uv, tint = 0xffffff, hard = true, soup = true) { if (!G.on) return poly.call(k, s, pts, n, uv, tint, hard, soup); if (soup) for (let i = 1, c = linear(tint); i < pts.length - 1; i++) k.tri(s, pts[0]!, pts[i]!, pts[i + 1]!, c, hard); };
  k.cyl = function (s: SurfaceId, x, y, z, r0, r1, h, seg = 14, o = {}) {
    if (!G.on) return cyl.call(k, s, x, y, z, r0, r1, h, seg, o); const c = linear(o.tint ?? 0xffffff), hard = o.solid ?? true, R = new Turned(o.yaw, o.pitch, o.roll), ring = (r: number, t: number) => Array.from({ length: seg }, (_, i): V3 => { const a = (i / seg) * Math.PI * 2, u = Math.cos(a) * r, v = Math.sin(a) * r; return [x + R.x(u, t, v), y + R.y(u, t, v), z + R.z(u, t, v)]; }), lo = ring(r0, 0), hi = ring(r1, h);
    for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; k.tri(s, lo[i]!, hi[i]!, hi[j]!, c, hard); k.tri(s, lo[i]!, hi[j]!, lo[j]!, c, hard); if (i > 0 && i < seg - 1) { k.tri(s, hi[0]!, hi[j]!, hi[i]!, c, hard); k.tri(s, lo[0]!, lo[i]!, lo[j]!, c, hard); } }
  };
  k.drape = function (a, b, c, d, sag, tints, stripes = 1, held) {
    if (!G.on) return drape.call(k, a, b, c, d, sag, tints, stripes, held); const U = Math.max(8, stripes), V = 8, l = (p: number, q: number, t: number) => p + (q - p) * t;
    const at = (u: number, v: number): V3 => { const s = 4 * u * (1 - u) * (0.35 + 0.65 * 4 * v * (1 - v)) * sag, f = Math.sin(u * 21 + v * 5) * 0.02, P = (i: 0 | 1 | 2) => l(l(a[i], b[i], u), l(d[i], c[i], u), v); return [P(0), P(1) - (s + f), P(2)]; }, grid = Array.from({ length: U + 1 }, (_, i) => Array.from({ length: V + 1 }, (_, j) => at(i / U, j / V)));
    for (let i = 0; i < U; i++) for (let j = 0, col = linear(tints[Math.floor((i / U) * stripes) % tints.length]!); j < V; j++) { const p = grid[i]![j]!, q = grid[i + 1]![j]!, r = grid[i + 1]![j + 1]!, t = grid[i]![j + 1]!; k.tri("cloth", p, q, r, col, false, MILK); k.tri("cloth", p, r, t, col, false, MILK); }
  };
  return G;
}
/** `instead` from the shared parts, for less work: what's kept for feet, bullets, the bake and the dice isn't drawn at all. */
export function instead(k: Kit, was: () => void, now: (g: Kit) => void) { const drawn = k.batches, G = quick(k), before = G.on; k.batches = new Map(); G.on = true; try { was(); } finally { k.batches = drawn; G.on = before; } seen(k, now); }
