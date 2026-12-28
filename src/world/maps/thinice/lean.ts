import { Kit, Turned, linear, vertex } from "../../kit";
import type { V3 } from "../../parts/forms";
import { seen } from "../../parts/hand";
import { batch, cross, sub } from "../../parts/mesh";
import { surfaceOf, type SurfaceId } from "../../surfaces";

/*
 * Doing no work that nobody sees. A solid thing with something finer drawn in its place needs no corners, colours or scans of its own, only its triangles for feet, bullets and the bake; and a board that's nailed to a wall needs no back.
 */
type Box = Parameters<Kit["box"]>; type Dome = Parameters<Kit["dome"]>; type Poly = Parameters<Kit["poly"]>;
const SIDES = [[5, 1, 3, 7], [0, 4, 6, 2], [6, 7, 3, 2], [0, 1, 5, 4], [4, 5, 7, 6], [1, 0, 2, 3]] as const;
/** `Kit.box`, `Kit.dome` and `Kit.poly` as feet and bullets know them, in the same order and to the last digit, with nothing drawn. */
function box(this: Kit, ...[s, x, y, z, w, h, d, o = {}]: Box) {
  const R = new Turned(o.yaw, o.pitch, o.roll), a = w / 2, e = h / 2, f = d / 2, cy = y + e, c = linear(o.tint ?? 0xffffff), P: V3[] = [], stops = o.solid ?? true;
  for (let i = 0; i < 8; i++) { const lx = i & 1 ? a : -a, ly = i & 2 ? e : -e, lz = i & 4 ? f : -f; P.push([x + R.x(lx, ly, lz), cy + R.y(lx, ly, lz), z + R.z(lx, ly, lz)]); }
  for (const q of SIDES) { this.tri(s, P[q[0]]!, P[q[1]]!, P[q[2]]!, c, stops); this.tri(s, P[q[0]]!, P[q[2]]!, P[q[3]]!, c, stops); }
}
function dome(this: Kit, ...[s, x, y, z, r, squash = 1, tint = 0xffffff, solid = true]: Dome) {
  const U = 20, V = 8, c = linear(tint), P: V3[] = []; for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) { const a = (i / U) * Math.PI * 2, e = (j / V) * Math.PI / 2; P.push([x + Math.cos(a) * Math.cos(e) * r, y + Math.sin(e) * r * squash, z + Math.sin(a) * Math.cos(e) * r]); }
  for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const q = j * (U + 1) + i, a = P[q]!, b = P[q + U + 2]!; this.tri(s, a, P[q + U + 1]!, b, c, solid); this.tri(s, a, b, P[q + 1]!, c, solid); }
}
function poly(this: Kit, ...[s, pts, , , tint = 0xffffff, solid = true, soup = true]: Poly) { if (soup) { const c = linear(tint); for (let i = 1; i < pts.length - 1; i++) this.tri(s, pts[0]!, pts[i]!, pts[i + 1]!, c, solid); } }
/** The kit's `instead`, without drawing `was` first only to throw it away. */
export function instead(k: Kit, was: () => void, now: (g: Kit) => void) {
  const drawn = k.batches, { box: b, dome: d, poly: p } = k; k.batches = new Map(); k.box = box; k.dome = dome; k.poly = poly; try { was(); } finally { k.batches = drawn; k.box = b; k.dome = d; k.poly = p; } seen(k, now);
}
/** What `skin` leaves for feet, bullets and the bake, in white. */
export function felt(k: Kit, s: SurfaceId, P: V3[][], solid: boolean) {
  const c = linear(0xffffff); for (let i = 0; i + 1 < P.length; i++) for (let j = 0; j + 1 < P[0]!.length; j++) { const a = P[i]![j]!, q = [P[i + 1]![j]!, P[i + 1]![j + 1]!, P[i]![j + 1]!] as const; for (let h = 0; h < 2; h++) { const g = cross(sub(q[h]!, a), sub(q[h + 1]!, a)); if (Math.hypot(g[0], g[1], g[2]) >= 1e-7) k.tri(s, a, q[h]!, q[h + 1]!, c, solid); } }
}

const WAYS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] as const;
/** A sharp-edged box, only drawn, without the sides that `hidden` says face something: they're never made, where `pare` makes them and takes them away. */
export function slat(g: Kit, s: SurfaceId, x: number, y: number, z: number, w: number, h: number, d: number, o: { yaw?: number; pitch?: number; roll?: number; tint?: number }, hidden: (x: number, y: number, z: number) => boolean) {
  const R = new Turned(o.yaw, o.pitch, o.roll), half = [w / 2, h / 2, d / 2] as const, cy = y + half[1], c = linear(o.tint ?? 0xffffff), b = batch(g, s), tile = surfaceOf(s).tile, l: V3 = [0, 0, 0];
  for (let f = 0; f < 6; f++) {
    const m = WAYS[f]!, n = R.all(m[0], m[1], m[2]); if (hidden(n[0], n[1], n[2])) continue; const ax = f >> 1, sg = f & 1 ? -1 : 1, u = (ax + 1) % 3, v = (ax + 2) % 3, base = b.pos.length / 3; l[ax] = sg * half[ax]!;
    for (let i = 0; i < 4; i++) { const p = i === 1 || i === 2 ? 1 : -1, q = i > 1 ? 1 : -1; l[u] = (sg > 0 ? p : q) * half[u]!; l[v] = (sg > 0 ? q : p) * half[v]!; const [lx, ly, lz] = l; vertex(b, x + R.x(lx, ly, lz), cy + R.y(lx, ly, lz), z + R.z(lx, ly, lz), n[0], n[1], n[2], (ax === 0 ? lz + z : lx + x) / tile, (ax === 1 ? lz + z : ly + cy) / tile, c); }
    b.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
}
