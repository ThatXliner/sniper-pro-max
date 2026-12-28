import { Kit, Turned, linear } from "../../kit";
import { seen } from "../../parts/hand";
import type { V3 } from "../../parts/mesh";
import type { SurfaceId } from "../../surfaces";

/** The corners of a box's sides, as the kit counts them. */
const SIDES = [[5, 1, 3, 7], [0, 4, 6, 2], [6, 7, 3, 2], [0, 1, 5, 4], [4, 5, 7, 6], [1, 0, 2, 3]] as const, MILK: V3 = [0.6, 0.6, 0.6];
const ghosts = new WeakMap<Kit, { on: boolean }>();
/** Shapes that feet, bullets and the bake go by and nobody sees. They're the kit's own, number for number, without working out corners that would be thrown away. */
function haunt(k: Kit) {
  const had = ghosts.get(k); if (had) return had; const G = { on: false }; ghosts.set(k, G); const { box, poly, cyl, drape } = k;
  k.box = function (s, x, y, z, w, h, d, o = {}) {
    if (!G.on) return box.call(k, s, x, y, z, w, h, d, o); const R = new Turned(o.yaw, o.pitch, o.roll), a = w / 2, b = h / 2, e = d / 2, cy = y + b, c = linear(o.tint ?? 0xffffff), P: V3[] = [], hard = o.solid ?? true;
    for (let i = 0; i < 8; i++) { const lx = i & 1 ? a : -a, ly = i & 2 ? b : -b, lz = i & 4 ? e : -e; P.push([x + R.x(lx, ly, lz), cy + R.y(lx, ly, lz), z + R.z(lx, ly, lz)]); }
    for (const q of SIDES) { k.tri(s, P[q[0]]!, P[q[1]]!, P[q[2]]!, c, hard); k.tri(s, P[q[0]]!, P[q[2]]!, P[q[3]]!, c, hard); }
  };
  k.poly = function (s, pts, n, uv, tint = 0xffffff, hard = true, soup = true) { if (!G.on) return poly.call(k, s, pts, n, uv, tint, hard, soup); if (soup) for (let i = 1, c = linear(tint); i < pts.length - 1; i++) k.tri(s, pts[0]!, pts[i]!, pts[i + 1]!, c, hard); };
  k.cyl = function (s: SurfaceId, x, y, z, r0, r1, h, seg = 14, o = {}) {
    if (!G.on) return cyl.call(k, s, x, y, z, r0, r1, h, seg, o); const c = linear(o.tint ?? 0xffffff), hard = o.solid ?? true, R = new Turned(o.yaw, o.pitch, o.roll), ring = (r: number, t: number) => Array.from({ length: seg }, (_, i): V3 => { const a = (i / seg) * Math.PI * 2, u = Math.cos(a) * r, v = Math.sin(a) * r; return [x + R.x(u, t, v), y + R.y(u, t, v), z + R.z(u, t, v)]; }), lo = ring(r0, 0), hi = ring(r1, h);
    for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; k.tri(s, lo[i]!, hi[i]!, hi[j]!, c, hard); k.tri(s, lo[i]!, hi[j]!, lo[j]!, c, hard); if (i > 0 && i < seg - 1) { k.tri(s, hi[0]!, hi[j]!, hi[i]!, c, hard); k.tri(s, lo[0]!, lo[i]!, lo[j]!, c, hard); } }
  };
  k.drape = function (a, b, c, d, sag, tints, stripes = 1) {
    if (!G.on) return drape.call(k, a, b, c, d, sag, tints, stripes); const U = Math.max(8, stripes), V = 8, l = (p: number, q: number, t: number) => p + (q - p) * t;
    const at = (u: number, v: number): V3 => { const s = 4 * u * (1 - u) * (0.35 + 0.65 * 4 * v * (1 - v)) * sag, f = Math.sin(u * 21 + v * 5) * 0.02, P = (i: 0 | 1 | 2) => l(l(a[i], b[i], u), l(d[i], c[i], u), v); return [P(0), P(1) - (s + f), P(2)]; }, grid = Array.from({ length: U + 1 }, (_, i) => Array.from({ length: V + 1 }, (_, j) => at(i / U, j / V)));
    for (let i = 0; i < U; i++) for (let j = 0, col = linear(tints[Math.floor((i / U) * stripes) % tints.length]!); j < V; j++) { const p = grid[i]![j]!, q = grid[i + 1]![j]!, r = grid[i + 1]![j + 1]!, t = grid[i]![j + 1]!; k.tri("cloth", p, q, r, col, false, MILK); k.tri("cloth", p, r, t, col, false, MILK); }
  };
  return G;
}
/** `instead` from the shared parts, for less work: what's kept for feet, bullets, the bake and the dice isn't drawn at all. */
export function instead(k: Kit, was: () => void, now: (g: Kit) => void) { const drawn = k.batches, G = haunt(k), before = G.on; k.batches = new Map(); G.on = true; try { was(); } finally { k.batches = drawn; G.on = before; } seen(k, now); }
