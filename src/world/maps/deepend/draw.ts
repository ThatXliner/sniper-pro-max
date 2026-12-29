/** What the close-up detail of Deep End is drawn with, and what pays for it: leaving out faces that nobody can get to see. */
import { linear, Turned, type Batch, type Kit } from "../../kit";
import { surfaceOf, type SurfaceId } from "../../surfaces";
import type { V2, V3 } from "../../parts/forms";
import { blend, instead, lathe, sizes } from "../../parts/hand";
import { batch, rgb } from "../../parts/mesh";

/** Drops the corners from `v0` on that no triangle from `i0` on still uses, and moves the last ones into the gaps. The marks' strength goes along. */
function close(b: Batch, v0: number, i0: number) {
  const { pos, nor, col, uv, idx, fade, free } = b, n = pos.length / 3, end = idx.length, move = new Int32Array(n - v0); let w = v0, v = n - 1;
  for (let i = i0; i < end; i++) move[idx[i]! - v0] = 1;
  for (;;) {
    while (w <= v && move[w - v0]) w++; while (v > w && !move[v - v0]) v--; if (v <= w) break;
    const p = w * 3, q = v * 3; pos[p] = pos[q]!; pos[p + 1] = pos[q + 1]!; pos[p + 2] = pos[q + 2]!; nor[p] = nor[q]!; nor[p + 1] = nor[q + 1]!; nor[p + 2] = nor[q + 2]!; col[p] = col[q]!; col[p + 1] = col[q + 1]!; col[p + 2] = col[q + 2]!; uv[w * 2] = uv[v * 2]!; uv[w * 2 + 1] = uv[v * 2 + 1]!; if (fade) fade[w] = fade[v]!; if (free) free[w] = free[v] ?? 0;
    move[v - v0] = -1 - w; move[w - v0] = 1; v--;
  }
  if (w === n) return; pos.length = nor.length = col.length = w * 3; uv.length = w * 2; if (fade) fade.length = w; if (free) free.length = Math.min(free.length, w); for (let i = i0; i < end; i++) { const to = move[idx[i]! - v0]!; if (to < 0) idx[i] = -1 - to; }
}
export type Gone = (x: number, y: number, z: number, nx: number, ny: number, nz: number, b: Batch, i: number) => boolean;
/** Batches that lost triangles inside another `without`: the outermost one closes their gaps, once. */
let open: Set<Batch> | null = null;
/** Builds, then takes away every triangle `gone` picks out by its first corner, the way it faces and which one it is. Feet, bullets and the bake keep them all. */
export function without(k: Kit, make: () => void, gone: Gone) {
  const was = sizes(k), inner = open !== null, cut = (open ??= new Set<Batch>());
  try { make(); } finally { if (!inner) open = null; }
  for (const [s, b] of k.batches) {
    const [v0, i0] = was.get(s) ?? [0, 0], { idx, nor, pos } = b, end = idx.length; if (pos.length === v0 * 3) continue; let w = i0;
    for (let i = i0; i < end; i += 3) { const v = idx[i]!, q = v * 3; if (gone(pos[q]!, pos[q + 1]!, pos[q + 2]!, nor[q]!, nor[q + 1]!, nor[q + 2]!, b, i)) continue; if (w !== i) { idx[w] = v; idx[w + 1] = idx[i + 1]!; idx[w + 2] = idx[i + 2]!; } w += 3; }
    if (w !== end) { idx.length = w; cut.add(b); } if (!inner && cut.has(b)) close(b, v0, i0);
  }
}
/** A box's sides in the order the kit tells feet and bullets about them. A corner's number has 1 in it for +x, 2 for +y and 4 for +z. */
const SIDES = [[5, 1, 3, 7], [0, 4, 6, 2], [6, 7, 3, 2], [0, 1, 5, 4], [4, 5, 7, 6], [1, 0, 2, 3]] as const;
/** `instead`, for less: what's under the picture is built without what only an eye would have noticed. */
export function swap(k: Kit, was: () => void, now: (g: Kit) => void) {
  instead(k, () => {
    const { box, cyl } = k; k.cyl = (s, x, y, z, r0, r1, h, seg, o) => cyl.call(k, s, x, y, z, r0, r1, h, seg, { ...o, caps: false });
    k.box = (s, x, y, z, w, h, d, o = {}) => {
      const R = new Turned(o.yaw, o.pitch, o.roll), c = linear(o.tint ?? 0xffffff), cy = y + h / 2, solid = o.solid ?? true, P: V3[] = [];
      for (let i = 0; i < 8; i++) { const lx = i & 1 ? w / 2 : -w / 2, ly = i & 2 ? h / 2 : -h / 2, lz = i & 4 ? d / 2 : -d / 2; P.push([x + R.x(lx, ly, lz), cy + R.y(lx, ly, lz), z + R.z(lx, ly, lz)]); }
      for (const [a, b, e, f] of SIDES) { k.tri(s, P[a]!, P[b]!, P[e]!, c, solid); k.tri(s, P[a]!, P[e]!, P[f]!, c, solid); }
    };
    try { was(); } finally { k.box = box; k.cyl = cyl; }
  }, now);
}
const far = (n: number, p: number, lo: number, hi: number) => (n > 0 ? n * (hi - p) : n * (lo - p));
/** For `without`: a face that looks away from every spot an eye can be in. The box is the map's inside, from the pit to over the ridge, and it's the same on both halves. */
export const turnedAway = (x: number, y: number, z: number, nx: number, ny: number, nz: number) => far(nx, x, -30.6, 24.2) + far(ny, y, -4, 17) + far(nz, z, -35.6, 35.6) <= 0;

/** How far one triangle reaches along an axis. */
const reach = ({ pos, idx }: Batch, i: number, ax: number) => { const u = pos[idx[i]! * 3 + ax]!, v = pos[idx[i + 1]! * 3 + ax]!, w = pos[idx[i + 2]! * 3 + ax]!; return Math.max(u, v, w) - Math.min(u, v, w); };
/** For `without`: the edges of louvres and glazing bars on a house over a wall, 10 m from the nearest eye. They're 2 to 4 cm deep, and what's behind them has the same paint. `ax` is the way the front looks: 0 for x, 2 for z. */
export const thinEdge = (ax: 0 | 2, deep = 0.045) => (_x: number, _y: number, _z: number, nx: number, ny: number, nz: number, b: Batch, i: number) => Math.abs(ax ? nz : nx) < 0.3 && (Math.abs(ny) > 0.9 || Math.abs(ax ? nx : nz) > 0.9) && reach(b, i, ax) < deep;

/** How planks and seams run: along x, y or z. */
export type Grain = "x" | "y" | "z";
/** The sides of a box, small letters for the low side of each axis. */
type Sides = string;
/** Which end of x, y and z each of a side's four corners is at, for the sides in the order xXyYzZ. The scan lies on x and z faces upright and on the tops along x, unless its boards are told to run some way. */
const CORNERS = Array.from({ length: 6 }, (_, f) => { const ax = f >> 1, e = f & 1; return [0, 1, 2, 3].flatMap((i) => { const p = i === 1 || i === 2 ? 1 : 0, q = i > 1 ? 1 : 0, l = [0, 0, 0]; l[ax] = e; l[(ax + 1) % 3] = e ? p : q; l[(ax + 2) % 3] = e ? q : p; return l; }); });
const TURNED = new Set<SurfaceId>(["wood", "zinc"]);
/** A box by its extents, without the sides in `skip`: x X y Y z Z. `grain` turns the boards of its scan to run that way, and `fine` shrinks the scan. Nothing but a picture. */
export function bit(g: Kit, s: SurfaceId, [x0, x1, y0, y1, z0, z1]: readonly [number, number, number, number, number, number], tint: number, skip: Sides = "", o: { grain?: Grain; fine?: number; slide?: number } = {}) {
  const b = batch(g, s), t = surfaceOf(s).tile / (o.fine ?? 1), [R, G, B] = rgb(tint), along = o.grain ? "xyz".indexOf(o.grain) : -1, turn = along >= 0 && TURNED.has(s), sa = o.slide ?? 0, sd = sa * 0.37, X = [x0, x1], Y = [y0, y1], Z = [z0, z1];
  for (let f = 0; f < 6; f++) {
    if (skip.includes("xXyYzZ"[f]!)) continue;
    const base = b.pos.length / 3, ax = f >> 1, e = f & 1, n = e ? 1 : -1, C = CORNERS[f]!, across = along < 0 || along === ax ? (ax === 0 ? 2 : 0) : along, up = 3 - ax - across, nx = ax === 0 ? n : 0, ny = ax === 1 ? n : 0, nz = ax === 2 ? n : 0;
    for (let i = 0; i < 12; i += 3) {
      const x = X[C[i]!]!, y = Y[C[i + 1]!]!, z = Z[C[i + 2]!]!, a = (across === 0 ? x : across === 1 ? y : z) / t + sa, d = (up === 0 ? x : up === 1 ? y : z) / t + sd;
      b.pos.push(x, y, z); if (turn) b.uv.push(d, a); else b.uv.push(a, d);
    }
    b.nor.push(nx, ny, nz, nx, ny, nz, nx, ny, nz, nx, ny, nz); b.col.push(R, G, B, R, G, B, R, G, B, R, G, B); b.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
}
/** One flat face, seen from the side its corners run counter-clockwise on. */
export function face(g: Kit, s: SurfaceId, pts: V3[], tint: number, uv?: V2[]) {
  const [a, b, c] = [pts[0]!, pts[1]!, pts[2]!], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n: V3 = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!], L = Math.hypot(...n) || 1; n[0] /= L; n[1] /= L; n[2] /= L;
  const big = Math.abs(n[1]) > 0.7 ? 1 : Math.abs(n[0]) > 0.7 ? 0 : 2; g.poly(s, pts, n, uv ?? pts.map((p): V2 => (big === 1 ? [p[0], p[2]] : big === 0 ? [p[2], p[1]] : [p[0], p[1]])), tint, false, false);
}
/** A piece of cloth without the seams of the scan: its corners go bottom left, bottom right, top right, top left. Seen from both sides. */
export function cloth(g: Kit, [a, b, c, d]: readonly [V3, V3, V3, V3], tint: number) {
  const long = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]) / 0.7; face(g, "cloth", [a, b, c, d], tint, [[0.45, 0], [0.9, 0], [0.9, long], [0.45, long]]);
}
/** A rug of woven stripes with a border, flat on a floor at `y`. */
export function rug(g: Kit, [x0, x1, z0, z1]: readonly [number, number, number, number], y: number, tint: number, trim: number) {
  const n = Math.max(3, Math.round((z1 - z0) / 0.42)), d = (z1 - z0) / n; for (let i = 0; i < n; i++) { const a = z0 + d * i, b = a + d, edge = i === 0 || i === n - 1; cloth(g, [[x0, y, a], [x0, y, b], [x1, y, b], [x1, y, a]], edge ? trim : i % 2 ? tint : blend(tint, 0xf0e4cc, 0.16)); }
  for (const [p, q] of [[x0 - 0.07, x0], [x1, x1 + 0.07]] as const) for (let i = 0; i < n * 3; i++) { const a = z0 + (d * (i + 0.15)) / 3, b = a + (d * 0.7) / 3; cloth(g, [[p, y, a], [p, y, b], [q, y, b], [q, y, a]], 0xe8dcc0); }
}
/** Draws a thing in one surface once, and copies it to the other places along x. */
export function row(g: Kit, s: SurfaceId, [first, ...rest]: readonly number[], make: (x: number) => void) {
  const b = batch(g, s), { pos, nor, uv, col, idx } = b, v0 = pos.length / 3, i0 = idx.length; make(first!); const v1 = pos.length / 3, i1 = idx.length;
  rest.forEach((x, n) => {
    const dx = x - first!, on = (v1 - v0) * (n + 1);
    for (let i = v0 * 3; i < v1 * 3; i += 3) { pos.push(pos[i]! + dx, pos[i + 1]!, pos[i + 2]!); nor.push(nor[i]!, nor[i + 1]!, nor[i + 2]!); col.push(col[i]!, col[i + 1]!, col[i + 2]!); }
    for (let i = v0 * 2; i < v1 * 2; i += 2) uv.push(uv[i]!, uv[i + 1]!); for (let i = i0; i < i1; i += 3) idx.push(idx[i]! + on, idx[i + 1]! + on, idx[i + 2]! + on);
  });
}
/** A disc on the end of something round, or a dial: it looks along `way`. */
export function disc(g: Kit, s: SurfaceId, at: V3, way: "x-" | "x+" | "z-" | "z+" | "y", r: number, tint: number, seg = 12) {
  lathe(g, s, at, [[r, 0], [0, 0.0001]], { seg, tint, ...(way === "y" ? {} : way[0] === "z" ? { pitch: way === "z+" ? Math.PI / 2 : -Math.PI / 2 } : { roll: way === "x+" ? -Math.PI / 2 : Math.PI / 2 }) });
}
/** A round bar between two points, without its ends. */
export function rod(g: Kit, s: SurfaceId, a: V3, b: V3, r: number, tint: number, seg = 6) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const, L = Math.hypot(...d); lathe(g, s, a, [[r, 0], [r, L]], { seg, tint, yaw: Math.atan2(d[0], d[2]), pitch: Math.acos(Math.max(-1, Math.min(1, d[1] / L))) });
}
