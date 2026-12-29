/** Stands in for things this map used to draw another way. Feet, bullets, the bake and the dice still go by the old shape, so nothing but its flat sides is worked out: no corners, no shading, no place on a scan. */
import { linear, Turned, type Kit } from "../../kit";
import type { V2, V3 } from "../../parts/forms";

/** A box's sides, two triangles each, in the order the kit lists them. */
const SIDES = [[5, 1, 3, 7], [0, 4, 6, 2], [6, 7, 3, 2], [0, 1, 5, 4], [4, 5, 7, 6], [1, 0, 2, 3]] as const;
const box = (k: Kit): Kit["box"] => (s, x, y, z, w, h, d, o = {}) => {
  const R = new Turned(o.yaw, o.pitch, o.roll), cy = y + h / 2, c = linear(o.tint ?? 0xffffff), P: V3[] = [];
  for (let i = 0; i < 8; i++) { const a = i & 1 ? w / 2 : -w / 2, b = i & 2 ? h / 2 : -h / 2, e = i & 4 ? d / 2 : -d / 2; P.push([x + R.x(a, b, e), cy + R.y(a, b, e), z + R.z(a, b, e)]); }
  for (const q of SIDES) { k.tri(s, P[q[0]]!, P[q[1]]!, P[q[2]]!, c, o.solid ?? true); k.tri(s, P[q[0]]!, P[q[2]]!, P[q[3]]!, c, o.solid ?? true); }
};
const rings = new Map<number, V2[]>(), ring = (n: number) => { let r = rings.get(n); if (!r) rings.set(n, (r = Array.from({ length: n }, (_, i): V2 => { const a = (i / n) * Math.PI * 2; return [Math.cos(a), Math.sin(a)]; }))); return r; };
const cyl = (k: Kit): Kit["cyl"] => (s, x, y, z, r0, r1, h, seg = 14, o = {}) => {
  const R = o.yaw || o.pitch || o.roll ? new Turned(o.yaw, o.pitch, o.roll) : null, c = linear(o.tint ?? 0xffffff), solid = o.solid ?? true, lo: V3[] = [], hi: V3[] = [], at = (a: number, b: number, e: number): V3 => (R ? [x + R.x(a, b, e), y + R.y(a, b, e), z + R.z(a, b, e)] : [x + a, y + b, z + e]);
  for (const [u, v] of ring(seg)) { lo.push(at(u * r0, 0, v * r0)); hi.push(at(u * r1, h, v * r1)); }
  for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; k.tri(s, lo[i]!, hi[i]!, hi[j]!, c, solid); k.tri(s, lo[i]!, hi[j]!, lo[j]!, c, solid); if (i > 0 && i < seg - 1) { k.tri(s, hi[0]!, hi[j]!, hi[i]!, c, solid); k.tri(s, lo[0]!, lo[i]!, lo[j]!, c, solid); } }
};
/** Cloth: the same folds as the kit's, on a grid of eight. */
const drape = (k: Kit): Kit["drape"] => (a, b, c, d, sag, tints, stripes = 1) => {
  const U = Math.max(8, stripes), V = 8, line: V3[][] = [];
  for (let i = 0; i <= U; i++) { const col: V3[] = [], u = i / U; for (let j = 0; j <= V; j++) { const v = j / V, l = (p: number, q: number, t: number) => p + (q - p) * t, w = (e: 0 | 1 | 2) => l(l(a[e], b[e], u), l(d[e], c[e], u), v); col.push([w(0), w(1) - (4 * u * (1 - u) * (0.35 + 0.65 * 4 * v * (1 - v)) * sag + Math.sin(u * 21 + v * 5) * 0.02), w(2)]); } line.push(col); }
  for (let i = 0; i < U; i++) { const col = linear(tints[Math.floor((i / U) * stripes) % tints.length]!), p = line[i]!, q = line[i + 1]!; for (let j = 0; j < V; j++) { k.tri("cloth", p[j]!, q[j]!, q[j + 1]!, col, false, CLOTH); k.tri("cloth", p[j]!, q[j + 1]!, p[j + 1]!, col, false, CLOTH); } }
};
const CLOTH: V3 = [0.6, 0.6, 0.6];
const poly = (k: Kit): Kit["poly"] => (s, pts, _n, _uv, tint = 0xffffff, solid = true, soup = true) => { if (!soup) return; const c = linear(tint); for (let i = 1; i < pts.length - 1; i++) k.tri(s, pts[0]!, pts[i]!, pts[i + 1]!, c, solid); };
/**
 * Goes first, once for the map: no picture is worked out for what's drawn into a heap nobody keeps, as `instead` and `unseen` do.
 * And edges cut back by a centimetre or so stay square: the lip of a step, a window bar, a beam in a wall. You'd need your nose on one to tell, and there are hundreds, at four times the triangles each.
 */
export function prepare(k: Kit) {
  let kept = k.batches; const apart = k.apart, drawn = [k.box, k.cyl, k.poly, k.drape, k.sack] as const, bare = [box(k), cyl(k), poly(k), drape(k)] as const;
  // a bell or a pane keeps a heap of its own
  k.apart = (into, draw, show) => { const was = kept; kept = into; try { apart.call(k, into, draw, show); } finally { kept = was; } };
  k.box = (s, x, y, z, w, h, d, o) => { if (k.batches !== kept) return bare[0](s, x, y, z, w, h, d, o); const b = o?.bevel; if (!b || b > 0.0155) return drawn[0].call(k, s, x, y, z, w, h, d, o); o.bevel = 0; drawn[0].call(k, s, x, y, z, w, h, d, o); o.bevel = b; };
  k.cyl = (s, x, y, z, r0, r1, h, seg, o) => { if (k.batches !== kept) bare[1](s, x, y, z, r0, r1, h, seg, o); else drawn[1].call(k, s, x, y, z, r0, r1, h, seg, o); };
  k.poly = (s, pts, n, uv, tint, solid, soup) => { if (k.batches !== kept) bare[2](s, pts, n, uv, tint, solid, soup); else drawn[2].call(k, s, pts, n, uv, tint, solid, soup); };
  k.drape = (a, b, c, d, sag, tints, stripes, held) => { if (k.batches !== kept) bare[3](a, b, c, d, sag, tints, stripes); else drawn[3].call(k, a, b, c, d, sag, tints, stripes, held); };
  k.sack = (...a) => { if (k.batches === kept) drawn[4].apply(k, a); };
}
