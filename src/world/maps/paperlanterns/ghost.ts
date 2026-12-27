/** Stands in for things this map used to draw another way. Feet, bullets, the bake and the dice still go by the old shape, so nothing but its flat sides is worked out: no corners, no shading, no place on a scan. */
import { linear, Turned, type Kit } from "../../kit";
import { seen } from "../../parts/hand";
import type { V3 } from "../../parts/forms";

/** A box's sides, two triangles each, in the order the kit lists them. */
const SIDES = [[5, 1, 3, 7], [0, 4, 6, 2], [6, 7, 3, 2], [0, 1, 5, 4], [4, 5, 7, 6], [1, 0, 2, 3]] as const;
const box = (k: Kit): Kit["box"] => (s, x, y, z, w, h, d, o = {}) => {
  const R = new Turned(o.yaw, o.pitch, o.roll), cy = y + h / 2, c = linear(o.tint ?? 0xffffff), P: V3[] = [];
  for (let i = 0; i < 8; i++) { const a = i & 1 ? w / 2 : -w / 2, b = i & 2 ? h / 2 : -h / 2, e = i & 4 ? d / 2 : -d / 2; P.push([x + R.x(a, b, e), cy + R.y(a, b, e), z + R.z(a, b, e)]); }
  for (const q of SIDES) { k.tri(s, P[q[0]]!, P[q[1]]!, P[q[2]]!, c, o.solid ?? true); k.tri(s, P[q[0]]!, P[q[2]]!, P[q[3]]!, c, o.solid ?? true); }
};
const cyl = (k: Kit): Kit["cyl"] => (s, x, y, z, r0, r1, h, seg = 14, o = {}) => {
  const R = new Turned(o.yaw, o.pitch, o.roll), c = linear(o.tint ?? 0xffffff), solid = o.solid ?? true, lo: V3[] = [], hi: V3[] = [], at = (a: number, b: number, e: number): V3 => [x + R.x(a, b, e), y + R.y(a, b, e), z + R.z(a, b, e)];
  for (let i = 0; i < seg; i++) { const a = (i / seg) * Math.PI * 2, u = Math.cos(a), v = Math.sin(a); lo.push(at(u * r0, 0, v * r0)); hi.push(at(u * r1, h, v * r1)); }
  for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; k.tri(s, lo[i]!, hi[i]!, hi[j]!, c, solid); k.tri(s, lo[i]!, hi[j]!, lo[j]!, c, solid); if (i > 0 && i < seg - 1) { k.tri(s, hi[0]!, hi[j]!, hi[i]!, c, solid); k.tri(s, lo[0]!, lo[i]!, lo[j]!, c, solid); } }
};
/** Keeps `was` for feet, bullets, the bake and the dice, and shows `now` in its place. */
export function instead(k: Kit, was: () => void, now: (g: Kit) => void) {
  const { batches, box: b, cyl: c } = k; k.batches = new Map(); k.box = box(k); k.cyl = cyl(k); try { was(); } finally { k.batches = batches; k.box = b; k.cyl = c; } seen(k, now);
}
