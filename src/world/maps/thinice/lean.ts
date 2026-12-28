import { Kit, Turned, linear, vertex } from "../../kit";
import type { V3 } from "../../parts/forms";
import { seen } from "../../parts/hand";
import { batch } from "../../parts/mesh";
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
  const U = 20, V = 8, W = U + 1, X: number[] = [], Y: number[] = [], Z: number[] = []; for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) { X.push(x + ROUND[i]![0] * RISE[j]![0] * r); Y.push(y + RISE[j]![1] * r * squash); Z.push(z + ROUND[i]![1] * RISE[j]![0] * r); }
  const put = many(this, s, linear(tint), solid), at = (a: number, b: number, c: number) => put(X[a]!, Y[a]!, Z[a]!, X[b]!, Y[b]!, Z[b]!, X[c]!, Y[c]!, Z[c]!);
  for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const q = j * W + i; at(q, q + W, q + W + 1); at(q, q + W + 1, q + 1); }
}
const turnsOf = (n: number, full: number) => Array.from({ length: n + 1 }, (_, i) => { const a = full === 2 ? (i / n) * Math.PI * 2 : (i / n) * Math.PI / 2; return [Math.cos(a), Math.sin(a)] as const; }), ROUND = turnsOf(20, 2), RISE = turnsOf(8, 0.5);
/** `Kit.tri` for a lot of triangles in one stuff and colour, which only has to look those up for the first of them. */
function many(k: Kit, s: SurfaceId, c: Readonly<V3>, solid: boolean) {
  const { pos, surface, albedo, solid: stops } = k.soup; let n = -1, r = 0, g = 0, b = 0; return (ax: number, ay: number, az: number, bx: number, by: number, bz: number, cx: number, cy: number, cz: number) => {
    if (n < 0) { k.tri(s, [ax, ay, az], [bx, by, bz], [cx, cy, cz], c, solid); n = surface[surface.length - 1]!; b = albedo[albedo.length - 1]!; g = albedo[albedo.length - 2]!; r = albedo[albedo.length - 3]!; return; }
    pos.push(ax, ay, az, bx, by, bz, cx, cy, cz); surface.push(n); albedo.push(r, g, b); stops.push(solid ? 1 : 0);
  };
}
function poly(this: Kit, ...[s, pts, , , tint = 0xffffff, solid = true, soup = true]: Poly) { if (soup) { const c = linear(tint); for (let i = 1; i < pts.length - 1; i++) this.tri(s, pts[0]!, pts[i]!, pts[i + 1]!, c, solid); } }
/** The kit's `instead`, without drawing `was` first only to throw it away. */
export function instead(k: Kit, was: () => void, now: (g: Kit) => void) {
  const drawn = k.batches, { box: b, dome: d, poly: p } = k; k.batches = new Map(); k.box = box; k.dome = dome; k.poly = poly; try { was(); } finally { k.batches = drawn; k.box = b; k.dome = d; k.poly = p; } seen(k, now);
}
/** What `skin` leaves for feet, bullets and the bake, in white. */
export function felt(k: Kit, s: SurfaceId, P: V3[][], solid: boolean) {
  const put = many(k, s, linear(0xffffff), solid), tri = (a: V3, b: V3, c: V3) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; if (Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx) >= 1e-7) put(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); };
  for (let i = 0; i + 1 < P.length; i++) { const p = P[i]!, q = P[i + 1]!; for (let j = 0; j + 1 < p.length; j++) { tri(p[j]!, q[j]!, q[j + 1]!); tri(p[j]!, q[j + 1]!, p[j + 1]!); } }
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
