/** The stone of the quarry as it's looked at: sawn faces with knocked edges, drill holes, painted numbers, splinters and dust. Nothing in here is solid or baked, except through `stop`, which leaves exactly the box `k.box` would. */
import { linear, Turned, vertex, type Kit } from "../../kit";
import { MARKS, MARK_SHEET, type MarkId } from "../../marks";
import { batch, type V2, type V3 } from "../../parts/mesh";
import type { Luck } from "../../parts/hand";
import { SURFACE_IDS, surfaceAlbedo, surfaceOf, type SurfaceId } from "../../surfaces";

/** The scans of marble are 5 m across, which is soft from a metre off. Laid on this much closer, and each stone from its own place on the scan, they're sharp and no vein runs on into the next stone. */
const CLOSE = 1.75;
const SIDES = [[5, 1, 3, 7], [0, 4, 6, 2], [6, 7, 3, 2], [0, 1, 5, 4], [4, 5, 7, 6], [1, 0, 2, 3]] as const;

interface Lie { yaw?: number; pitch?: number; roll?: number }
/** What `k.box` tells feet, bullets and the bake, without drawing a thing. */
export function stop(k: Kit, s: SurfaceId, x: number, y: number, z: number, w: number, h: number, d: number, o: Lie & { tint?: number; solid?: boolean } = {}) {
  const plain = !o.yaw && !o.pitch && !o.roll, R = plain ? null : new Turned(o.yaw, o.pitch, o.roll), a = w / 2, b = h / 2, e = d / 2, cy = y + b, P: V3[] = [];
  for (let i = 0; i < 8; i++) { const lx = i & 1 ? a : -a, ly = i & 2 ? b : -b, lz = i & 4 ? e : -e; P.push(R ? [x + R.x(lx, ly, lz), cy + R.y(lx, ly, lz), z + R.z(lx, ly, lz)] : [x + lx, cy + ly, z + lz]); }
  const to = told(k, s, o.tint, o.solid); if (to) for (const q of SIDES) { to(P[q[0]]!, P[q[1]]!, P[q[2]]!); to(P[q[0]]!, P[q[2]]!, P[q[3]]!); }
}
/** What the bake knows a surface by, looked up once. */
const known = new Map<SurfaceId, { index: number; light: Readonly<V3> }>();
/** Tells feet, bullets and the bake about triangles of one stuff and colour, and nothing else: the same as `k.tri`, for when there are many. */
function told(k: Kit, s: SurfaceId, tint = 0xffffff, solid = true) {
  if (k.drawnOnly) return null; let q = known.get(s); if (!q) known.set(s, (q = { index: SURFACE_IDS.indexOf(s), light: surfaceAlbedo(s) }));
  const { pos, surface, albedo, solid: stops } = k.soup, c = linear(tint), { index, light } = q, r = light[0] * c[0], g = light[1] * c[1], b = light[2] * c[2], yes = solid ? 1 : 0;
  return (u: V3, v: V3, w: V3) => { pos.push(u[0], u[1], u[2], v[0], v[1], v[2], w[0], w[1], w[2]); surface.push(index); albedo.push(r, g, b); stops.push(yes); };
}
/** What `flat` tells them, for polygons that aren't drawn. */
export function stopFlat(k: Kit, s: SurfaceId, all: readonly (readonly V3[])[], tint = 0xffffff, solid = true) { const to = told(k, s, tint, solid); if (to) for (const p of all) for (let i = 1; i < p.length - 1; i++) to(p[0]!, p[i]!, p[i + 1]!); }
/** `stop` for a slab given by its extents. */
export const stopSlab = (k: Kit, s: SurfaceId, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, o: { tint?: number; solid?: boolean } = {}) => stop(k, s, (x0 + x1) / 2, Math.min(y0, y1), (z0 + z1) / 2, Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), o);

/** Where the bites are along an edge `long`: [how far along, how deep], from one end to the other without the ends. */
function bites(l: Luck, long: number, base: number, chip: number, often: number): V2[] {
  const n = chip ? Math.floor(long * often * 0.55 + l()) : 0, out: V2[] = [], cell = long / Math.max(1, n);
  for (let i = 0; i < n; i++) { const L = Math.min(cell * 0.7, l(0.08, 0.34)), m = cell * i + L / 2 + l() * (cell - L), D = base + chip * l(0.15, 1) ** 2; out.push([m - L / 2, base], [m - L * l(0.05, 0.3), D], [m + L * l(0.05, 0.3), D * l(0.5, 0.95)], [m + L / 2, base]); }
  return out;
}

/** Fills an outline that may be bitten into anywhere, by cutting off one corner at a time: 2 triangles fewer than it has points, and none of them folded over a bite the way a fan from the middle is. `id` is where point i of it went. */
function fill(idx: number[], P: readonly V2[], id: (i: number) => number, turn: boolean) {
  const cr = (a: V2, b: V2, c: V2) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), left = P.map((_, i) => i), E = 1e-9; let i = 0, idle = 0;
  while (left.length > 2 && idle < left.length) {
    const n = left.length, h = left[(i + n - 1) % n]!, m = left[i % n]!, j = left[(i + 1) % n]!, a = P[h]!, b = P[m]!, c = P[j]!; let ear = cr(a, b, c) > E;
    for (let q = 0; ear && q < n; q++) { const o = left[q]!; if (o === h || o === m || o === j) continue; const v = P[o]!; if (cr(a, b, v) > -E && cr(b, c, v) > -E && cr(c, a, v) > -E) ear = false; }
    if (!ear) { i = (i + 1) % n; idle++; continue; }
    if (turn) idx.push(id(h), id(j), id(m)); else idx.push(id(h), id(m), id(j)); left.splice(i % n, 1); i %= left.length; idle = 0;
  }
}
type Put = (x: number, y: number, out: number, nx: number, ny: number, n: number) => void;
/** Stone that was split and not sawn: rows of humps and hollows inside an outline, tied to it all round. `ends` are the outline's four corners, from the low one round. */
function crust(b: ReturnType<typeof batch>, l: Luck, P: readonly V2[], ends: readonly number[], base: number, step: number, x0: number, y0: number, W: number, H: number, raw: number, V: Put, turn: boolean) {
  let deep = 0; for (const [x, y] of P) deep = Math.max(deep, Math.min(x - x0, y - y0, x0 + W - x, y0 + H - y)); const m = Math.min(deep * 1.1 + 0.01, Math.min(W, H) * 0.42), w = W - m * 2, h = H - m * 2;
  const nx = Math.max(2, Math.round(W / 0.6)), ny = Math.max(2, Math.round(H / 0.5)), q0 = b.pos.length / 3, Z: number[] = []; for (let i = 0; i <= (nx + 2) * (ny + 2); i++) Z.push(-raw * l());
  const z = (i: number, j: number) => (i <= 0 || j <= 0 || i >= nx || j >= ny ? 0 : Z[j * (nx + 1) + i]!), tri = (i: number, j: number, k: number) => { if (turn) b.idx.push(i, k, j); else b.idx.push(i, j, k); };
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const wob = i === 0 || j === 0 || i === nx || j === ny ? 0 : 0.3; V(x0 + m + ((i + l(-wob, wob)) / nx) * w, y0 + m + ((j + l(-wob, wob)) / ny) * h, z(i, j), ((z(i - 1, j) - z(i + 1, j)) * nx) / w, ((z(i, j - 1) - z(i, j + 1)) * ny) / h, 1.1); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = q0 + j * (nx + 1) + i, r = q + nx + 1; if ((i + j) % 2) { tri(q, q + 1, r + 1); tri(q, r + 1, r); } else { tri(q, q + 1, r); tri(q + 1, r + 1, r); } }
  const C: V2[] = [[x0 + m, y0 + m], [x0 + m + w, y0 + m], [x0 + m + w, y0 + m + h], [x0 + m, y0 + m + h]], r0 = b.pos.length / 3, n = P.length; for (const [x, y] of C) V(x, y, 0, 0, 0, 1);
  for (let e = 0; e < 4; e++) { const f = (e + 1) % 4, from = ends[e]!, k = ((ends[f]! - from + n) % n) + 1, side: V2[] = []; for (let i = 0; i < k; i++) side.push(P[(from + i) % n]!); side.push(C[f]!, C[e]!); fill(b.idx, side, (i) => (i < k ? base + ((from + i) % n) * step : i === k ? r0 + f : r0 + e), turn); }
}

interface Face { /** width of the bevel */ bevel?: number; /** how deep the worst bite is. None for 0 */ chip?: number; often?: number; /** split and not sawn: the face goes in and out by up to this much */ raw?: number; tint: number }
/**
 * One face of stone let into something bigger, with its four edges falling away behind it: a panel of a wall, a flag of a floor. `at` is the corner it's measured from, and `out` the way it looks.
 * About 12 triangles, and 12 more for each bite out of its edge.
 */
export function face(g: Kit, s: SurfaceId, l: Luck, at: V3, right: V3, up: V3, out: V3, W: number, H: number, thick: number, o: Face) {
  const b = batch(g, s), K = CLOSE / surfaceOf(s).tile, c = linear(o.tint), bv = o.bevel ?? 0.022, chip = o.chip ?? 0, often = o.often ?? 0.5, sx = l.one(2) ? K : -K, sy = l.one(2) ? K : -K, u0 = l(), v0 = l(), raw = o.raw ?? 0;
  // outline: a point on the face, and the one behind it
  const F: [number, number, number, number, number, number][] = [], size = [W, H, W, H], ends: number[] = [], cor = [0, 1, 2, 3].map(() => (chip && l.one(6) ? bv + chip * l(0.3, 1) : bv));
  for (let e = 0; e < 4; e++) {
    const put = (t: number, i: number, end: boolean) => { const q = (x: number, y: number): V2 => (e === 0 ? [x, y] : e === 1 ? [W - y, x] : e === 2 ? [W - x, H - y] : [y, H - x]), f = end ? q(i, i) : q(t, i), h = end ? q(0, 0) : q(t, 0), n = end ? q(-0.7, -0.7) : q(0, -1), z = q(0, 0); F.push([f[0], f[1], h[0], h[1], n[0] - z[0], n[1] - z[1]]); };
    const c1 = cor[e]!, c2 = cor[(e + 1) % 4]!, L = size[e]!, lead = Math.max(c1 * 2, bv * 2), tail = Math.max(c2 * 2, bv * 2); ends.push(F.length); put(0, c1, true); if (c1 > bv) put(c1 * 1.9, bv, false); for (const [t, i] of bites(l, L - lead - tail, bv, chip, often)) put(t + lead, Math.min(i, H * 0.3, W * 0.3), false); if (c2 > bv) put(L - c2 * 1.9, bv, false);
  }
  const n = F.length, base = b.pos.length / 3, V = (x: number, y: number, w: number, nx: number, ny: number, nw: number) => { const L = Math.sqrt(nx * nx + ny * ny + nw * nw); nx /= L; ny /= L; nw /= L; vertex(b, at[0] + right[0] * x + up[0] * y + out[0] * w, at[1] + right[1] * x + up[1] * y + out[1] * w, at[2] + right[2] * x + up[2] * y + out[2] * w, right[0] * nx + up[0] * ny + out[0] * nw, right[1] * nx + up[1] * ny + out[1] * nw, right[2] * nx + up[2] * ny + out[2] * nw, u0 + (x + w * 0.5) * sx, v0 + (y + w * 0.5) * sy, c); };
  for (const [x, y, hx, hy, ex, ey] of F) { V(x, y, 0, 0, 0, 1); V(x, y, 0, ex * 0.7, ey * 0.7, 0.7); V(hx, hy, -thick, ex, ey, 0.12); }
  const P = F.map(([x, y]): V2 => [x, y]);
  if (raw) crust(b, l, P, ends, base, 3, 0, 0, W, H, raw, V, false); else fill(b.idx, P, (i) => base + i * 3, false);
  for (let i = 0; i < n; i++) { const p = base + i * 3 + 1, q = base + ((i + 1) % n) * 3 + 1; b.idx.push(p, p + 1, q + 1, p, q + 1, q); }
}

interface Hewn extends Lie { tint: number; bevel?: number; chip?: number; often?: number; /** sides nobody can see */ skip?: (axis: number, sign: number) => boolean; /** the side that was split off and not sawn, along x */ split?: 1 | -1; /** how much of the colour is left along the bottom, where it's dirty */ foot?: number }
/** A whole block, sawn, with its edges and corners knocked about. Its base is at y. 150 to 250 triangles for one as big as a car, 60 with `chip` at 0. */
export function hewn(g: Kit, s: SurfaceId, l: Luck, x: number, y: number, z: number, w: number, h: number, d: number, o: Hewn) {
  const R = new Turned(o.yaw, o.pitch, o.roll), H: V3 = [w / 2, h / 2, d / 2], cy = y + h / 2, c0 = linear(o.tint), c1: V3 = [c0[0] * (o.foot ?? 1), c0[1] * (o.foot ?? 1) * 0.985, c0[2] * (o.foot ?? 1) * 0.95], least = Math.min(w, h, d), bv = Math.min(o.bevel ?? 0.03, least / 5), chip = Math.min(o.chip ?? 0.13, least / 4), often = o.often ?? 0.75, K = CLOSE, skip = o.skip ?? ((ax, sg) => ax === 1 && sg < 0);
  const cor = Array.from({ length: 8 }, () => (chip && l.one(4) ? bv + chip * l(0.2, 0.8) : bv * l(0.7, 1.4))), at = (p: V3) => (p[0] > 0 ? 1 : 0) + (p[1] > 0 ? 2 : 0) + (p[2] > 0 ? 4 : 0), out = (ax: number, sg: number): V3 => { const n: V3 = [0, 0, 0]; n[ax] = sg; return n; };
  const off = Array.from({ length: 6 }, (): V2 => [l(0, 5), l(0, 5)]), b = batch(g, s), tile = surfaceOf(s).tile;
  const put = (p: V3, n: V3, fa: number, sg: number, bb = b, tl = tile) => { const L = Math.sqrt(n[0] * n[0] + n[1] * n[1] + n[2] * n[2]), q = off[fa * 2 + (sg > 0 ? 0 : 1)]!, low = p[1] < -H[1] + 0.2; vertex(bb, x + R.x(p[0], p[1], p[2]), cy + R.y(p[0], p[1], p[2]), z + R.z(p[0], p[1], p[2]), R.x(n[0], n[1], n[2]) / L, R.y(n[0], n[1], n[2]) / L, R.z(n[0], n[1], n[2]) / L, (((fa === 0 ? p[2] : p[0]) + q[0]) * K) / tl, (((fa === 1 ? p[2] : p[1]) + q[1]) * K) / tl, low ? c1 : c0); };
  // every edge once, as [how far along, inset on the face that looks along u, inset on the one that looks along v]
  const edges: V3[][] = []; for (let ax = 0; ax < 3; ax++) for (let e = 0; e < 4; e++) {
    const u = (ax + 1) % 3, v = (ax + 2) % 3, p: V3 = [0, 0, 0]; p[u] = e & 1 ? 1 : -1; p[v] = e & 2 ? 1 : -1; p[ax] = -1; const a = cor[at(p)]!; p[ax] = 1; const q = cor[at(p)]!, from = -H[ax]! + Math.max(a * 2, bv * 2), long = 2 * H[ax]! - Math.max(a * 2, bv * 2) - Math.max(q * 2, bv * 2);
    const far = (v: number, s: number): V3[] => (v > bv * 1.6 && long > v * 3 ? [[s * (H[ax]! - v * 1.9), bv, bv]] : []);
    edges.push([[-H[ax]! + a, a, a], ...far(a, -1), ...bites(l, long, bv, chip, often).map(([t, i]): V3 => [from + t, i, i === bv ? bv : bv + (i - bv) * l(0.4, 1.1)]), ...far(q, 1), [H[ax]! - q, q, q]]);
  }
  for (let ax = 0; ax < 3; ax++) for (let e = 0; e < 4; e++) {
    const u = (ax + 1) % 3, v = (ax + 2) % 3, su = e & 1 ? 1 : -1, sv = e & 2 ? 1 : -1; if (skip(u, su) || skip(v, sv)) continue;
    const E = edges[ax * 4 + e]!, base = b.pos.length / 3, nu = out(u, su), nv = out(v, sv), n1: V3 = [0, 0, 0], n2: V3 = [0, 0, 0]; for (let i = 0; i < 3; i++) { n1[i] = nu[i]! * 0.85 + nv[i]! * 0.5; n2[i] = nv[i]! * 0.85 + nu[i]! * 0.5; }
    for (const [t, i, j] of E) { const p: V3 = [0, 0, 0]; p[ax] = t; p[u] = su * H[u]!; p[v] = sv * (H[v]! - i); put(p, n1, u, su); p[u] = su * (H[u]! - j); p[v] = sv * H[v]!; put(p, n2, u, su); }
    for (let i = 0; i + 1 < E.length; i++) { const q = base + i * 2; if (su * sv > 0) b.idx.push(q, q + 1, q + 3, q, q + 3, q + 2); else b.idx.push(q, q + 3, q + 1, q, q + 2, q + 3); }
  }
  for (let i = 0; i < 8; i++) { const S: V3 = [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1], c = cor[i]!; if (skip(0, S[0]) || skip(1, S[1]) || skip(2, S[2])) continue; const base = b.pos.length / 3; for (let j = 0; j < 3; j++) { const p: V3 = [0, 0, 0]; for (let q = 0; q < 3; q++) p[q] = S[q]! * (q === j ? H[q]! : H[q]! - c); put(p, S, j, S[j]!); } if (S[0] * S[1] * S[2] > 0) b.idx.push(base, base + 1, base + 2); else b.idx.push(base, base + 2, base + 1); }
  for (let fa = 0; fa < 3; fa++) for (const sg of [1, -1]) {
    if (skip(fa, sg)) continue; const p = (fa + 1) % 3, q = (fa + 2) % 3, loop: V3[] = [], add = (a: number, i: number, sp: number, sq: number, alongP: boolean) => { const r: V3 = [0, 0, 0]; r[fa] = sg * H[fa]!; if (alongP) { r[p] = a; r[q] = sq * (H[q]! - i); } else { r[q] = a; r[p] = sp * (H[p]! - i); } loop.push(r); };
    // along p this face is the edge's v, and along q it's the edge's u
    const eP = (sq: number) => edges[p * 4 + (sq > 0 ? 1 : 0) + (sg > 0 ? 2 : 0)]!, eQ = (sp: number) => edges[q * 4 + (sg > 0 ? 1 : 0) + (sp > 0 ? 2 : 0)]!;
    for (const [t, , i] of eP(-1).slice(0, -1)) add(t, i, 0, -1, true); for (const [t, i] of eQ(1).slice(0, -1)) add(t, i, 1, 0, false); for (const [t, , i] of eP(1).slice(1).reverse()) add(t, i, 0, 1, true); for (const [t, i] of eQ(-1).slice(1).reverse()) add(t, i, -1, 0, false);
    const no = out(fa, sg), P = loop.map((v): V2 => [v[p]!, v[q]!]), split = fa === 0 && o.split === sg, bb = split ? batch(g, "marbleRaw") : b, t = split ? surfaceOf("marbleRaw").tile : tile, base = bb.pos.length / 3; for (const v of loop) put(v, no, fa, sg, bb, t);
    if (!split) { fill(b.idx, P, (i) => base + i, sg < 0); continue; }
    const c1 = eP(-1).length - 1, c2 = c1 + eQ(1).length - 1, c3 = c2 + eP(1).length - 1;
    crust(bb, l, P, [0, c1, c2, c3], base, 1, -H[p]!, -H[q]!, H[p]! * 2, H[q]! * 2, 0.06, (a, c, w, na, nc, nw) => { const at: V3 = [0, 0, 0], m: V3 = [0, 0, 0]; at[fa] = sg * (H[fa]! + w); at[p] = a; at[q] = c; m[fa] = sg * nw; m[p] = na; m[q] = nc; put(at, m, fa, sg, bb, t); }, sg < 0);
  }
}

/** Half of a drill hole down a face, from its top at `at`: hollow to look at, with a round bottom. 6 triangles. */
export function hole(g: Kit, at: V3, right: V3, out: V3, down: V3, long: number, r: number, tint: number) {
  const b = batch(g, "marble"), c = linear(tint), edge: V3 = [c[0] * 0.82, c[1] * 0.82, c[2] * 0.82], deep: V3 = [c[0] * 0.42, c[1] * 0.42, c[2] * 0.43], base = b.pos.length / 3;
  for (const t of [0, long]) for (const e of [-1, 0, 1]) { const n: V3 = [out[0] * 0.5 - right[0] * e * 0.86, out[1] * 0.5 - right[1] * e * 0.86, out[2] * 0.5 - right[2] * e * 0.86]; vertex(b, at[0] + right[0] * e * r + down[0] * t, at[1] + right[1] * e * r + down[1] * t, at[2] + right[2] * e * r + down[2] * t, n[0], n[1], n[2], e * 0.02, t * 0.35, e ? edge : deep); }
  const q: V3 = [at[0] + down[0] * (long + r * 1.3), at[1] + down[1] * (long + r * 1.3), at[2] + down[2] * (long + r * 1.3)]; vertex(b, ...q, out[0] * 0.5 - down[0] * 0.86, out[1] * 0.5 - down[1] * 0.86, out[2] * 0.5 - down[2] * 0.86, 0, long * 0.35, edge);
  for (const [i, j, m] of [[0, 3, 4], [0, 4, 1], [1, 4, 5], [1, 5, 2], [3, 6, 4], [4, 6, 5]]) facing(b, base + i!, base + j!, base + m!, out);
}
type Lists = ReturnType<typeof batch>;
/** A triangle wound so it's seen from the side `n` points to. */
function facing(b: Lists, i: number, j: number, m: number, n: V3) {
  const p = b.pos, ax = p[j * 3]! - p[i * 3]!, ay = p[j * 3 + 1]! - p[i * 3 + 1]!, az = p[j * 3 + 2]! - p[i * 3 + 2]!, bx = p[m * 3]! - p[i * 3]!, by = p[m * 3 + 1]! - p[i * 3 + 1]!, bz = p[m * 3 + 2]! - p[i * 3 + 2]!;
  if ((ay * bz - az * by) * n[0] + (az * bx - ax * bz) * n[1] + (ax * by - ay * bx) * n[2] > 0) b.idx.push(i, j, m); else b.idx.push(i, m, j);
}

/** How somebody with a wide brush writes: one line for each time the brush comes down, in a box 1 wide and 2 high. */
const BRUSH: Record<string, V2[][]> = {
  0: [[[0.55, 1.95], [0.15, 1.6], [0.05, 0.9], [0.25, 0.2], [0.55, 0.02], [0.9, 0.4], [0.98, 1.2], [0.8, 1.8], [0.45, 1.98]]], 1: [[[0.2, 1.55], [0.6, 1.98], [0.56, 0]]], 2: [[[0.08, 1.5], [0.3, 1.9], [0.7, 1.95], [0.9, 1.5], [0.7, 0.95], [0.05, 0.06], [1, 0.1]]],
  3: [[[0.08, 1.8], [0.5, 1.98], [0.88, 1.6], [0.7, 1.15], [0.38, 1.05], [0.8, 0.9], [0.95, 0.45], [0.6, 0.05], [0.05, 0.2]]], 4: [[[0.55, 1.98], [0.05, 0.72], [1, 0.78]], [[0.72, 1.3], [0.68, 0]]], 5: [[[0.92, 1.95], [0.2, 1.9], [0.12, 1.12], [0.6, 1.2], [0.95, 0.75], [0.75, 0.15], [0.35, 0], [0, 0.2]]],
  6: [[[0.8, 1.95], [0.3, 1.4], [0.06, 0.65], [0.3, 0.05], [0.75, 0.08], [0.95, 0.55], [0.65, 1], [0.15, 0.75]]], 7: [[[0.02, 1.85], [0.95, 1.92], [0.45, 0.9], [0.35, 0]]], 8: [[[0.8, 1.7], [0.45, 1.98], [0.12, 1.6], [0.4, 1.1], [0.85, 0.6], [0.6, 0.05], [0.15, 0.2], [0.15, 0.65], [0.6, 1.1], [0.85, 1.5], [0.7, 1.85]]],
  9: [[[0.9, 1.35], [0.5, 1.02], [0.1, 1.35], [0.3, 1.9], [0.75, 1.9], [0.92, 1.4], [0.75, 0]]], X: [[[0.05, 1.9], [0.95, 0.05]], [[0.95, 1.95], [0.02, 0]]], A: [[[0, 0], [0.5, 1.98], [1, 0.02]], [[0.2, 0.7], [0.85, 0.72]]], K: [[[0.1, 1.95], [0.08, 0]], [[0.95, 1.9], [0.12, 0.95], [0.98, 0]]],
  // a tally of five, the arrow for this side up, and a tick
  "#": [[[0.05, 1.9], [0, 0.1]], [[0.35, 1.95], [0.32, 0]], [[0.65, 1.88], [0.66, 0.08]], [[0.98, 1.95], [0.95, 0]], [[-0.25, 0.4], [1.25, 1.6]]], "^": [[[0.5, 0], [0.5, 1.95]], [[0, 1.3], [0.5, 1.98], [1, 1.3]]], v: [[[0, 0.9], [0.35, 0.1], [1.05, 1.9]]], "-": [[[0, 1], [0.8, 1.02]]],
};
/** One more point halfway along each piece, pulled out to where a curve would go. */
const rounded = (P: V2[]): V2[] => P.flatMap((p, i): V2[] => { const q = P[i + 1]; if (!q) return [p]; const a = P[i - 1] ?? p, b = P[i + 2] ?? q; return [p, [(p[0] + q[0]) * 0.5625 - (a[0] + b[0]) * 0.0625, (p[1] + q[1]) * 0.5625 - (a[1] + b[1]) * 0.0625]]; });
/** Paint put on stone with a wide brush, letters `high`, starting from `at`. The brush runs dry toward the end of a line and drips where it starts. 2 triangles for each bend, about 26 a letter. */
export function brush(g: Kit, s: SurfaceId, l: Luck, text: string, at: V3, right: V3, up: V3, n: V3, high: number, tint: number, thick = high * 0.13) {
  const b = batch(g, s), full = linear(tint), W = high * 0.5; let x = 0;
  for (const ch of text) {
    const tip = l(-0.07, 0.07), dy = l(-0.05, 0.05) * high; for (const line of BRUSH[ch] ?? []) {
      const P = (line.length > 3 ? rounded(line) : line).map(([a, c]): V2 => { const u = a * W + l(-0.008, 0.008) * high, v = (c * high) / 2 + dy; return [x + u - v * tip, v + u * tip]; }), base = b.pos.length / 3, last = P.length - 1;
      P.forEach((p, i) => { const a = P[Math.max(0, i - 1)]!, c = P[Math.min(last, i + 1)]!, L = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, ex = (c[0] - a[0]) / L, ey = (c[1] - a[1]) / L, t = (thick / 2) * (i === last ? l(0.55, 0.8) : l(0.88, 1.12)), f = 1 - (i / Math.max(1, last)) * 0.14, push = i === 0 ? -0.35 * thick : i === last ? 0.4 * thick : 0, col: V3 = [full[0] * f, full[1] * f, full[2] * f]; for (const e of [1, -1]) { const u = p[0] - ey * t * e + ex * push * (e > 0 ? 1 : 0.5), v = p[1] + ex * t * e + ey * push * (e > 0 ? 1 : 0.5); vertex(b, at[0] + right[0] * u + up[0] * v, at[1] + right[1] * u + up[1] * v, at[2] + right[2] * u + up[2] * v, n[0], n[1], n[2], u, v, col); } });
      for (let i = 0; i < last; i++) { const q = base + i * 2; facing(b, q, q + 1, q + 3, n); facing(b, q, q + 3, q + 2, n); }
      if (l.one(3)) { const [u, v] = P[l.one(2) ? 0 : last]!, r = thick * l(0.09, 0.16), drop = high * l(0.12, 0.4), q = b.pos.length / 3; for (const [a, c] of [[u - r, v], [u + r, v], [u, v - drop]] as const) vertex(b, at[0] + right[0] * a + up[0] * c, at[1] + right[1] * a + up[1] * c, at[2] + right[2] * a + up[2] * c, n[0], n[1], n[2], a, c, full); facing(b, q, q + 1, q + 2, n); }
    }
    x += W * 1.45;
  }
}

/** A splinter of stone lying at `at`, `r` across: flat broken sides that meet in edges, and nothing underneath. 8 to 11 triangles. */
export function shard(g: Kit, s: SurfaceId, l: Luck, at: V3, r: V3, tint: number) {
  const b = batch(g, s), c = linear(tint), N = l.pick([4, 4, 5]), M = l.pick([3, N]), a0 = l(0, 6), tip = l(-0.3, 0.3), K = 2 / surfaceOf(s).tile, uo = l(), vo = l(), lo = Array.from({ length: N }, (_, i): V3 => { const a = a0 + ((i + l(-0.28, 0.28)) / N) * Math.PI * 2; return [at[0] + Math.cos(a) * r[0] * 0.6, at[1] - 0.012, at[2] + Math.sin(a) * r[2] * 0.6]; });
  const hi = Array.from({ length: M }, (_, i): V3 => { const a = a0 + 0.3 + ((i + l(-0.3, 0.3)) / M) * Math.PI * 2, x = Math.cos(a) * 0.46 + tip * 0.5, z = Math.sin(a) * 0.46; return [at[0] + x * r[0], at[1] + r[1] * (0.55 + x * tip * 2.4 + l(-0.16, 0.16)), at[2] + z * r[2]]; });
  const tri = (p: V3, q: V3, t: V3) => { let nx = (q[1] - p[1]) * (t[2] - p[2]) - (q[2] - p[2]) * (t[1] - p[1]), ny = (q[2] - p[2]) * (t[0] - p[0]) - (q[0] - p[0]) * (t[2] - p[2]), nz = (q[0] - p[0]) * (t[1] - p[1]) - (q[1] - p[1]) * (t[0] - p[0]); const L = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= L; ny /= L; nz /= L; const i = b.pos.length / 3; for (const v of [p, q, t]) vertex(b, v[0], v[1], v[2], nx, ny, nz, uo + (v[0] + v[1] * 0.6) * K, vo + (v[2] + v[1] * 0.6) * K, c); b.idx.push(i, i + 1, i + 2); };
  for (let i = 0; i < N; i++) { const j = (i + 1) % N, p = Math.floor((i * M) / N), q = Math.floor(((i + 1) * M) / N) % M; tri(lo[i]!, hi[p]!, lo[j]!); if (p !== q) tri(lo[j]!, hi[p]!, hi[q]!); } for (let i = 1; i < M - 1; i++) tri(hi[0]!, hi[i + 1]!, hi[i]!);
}

/** Dirt, damp, dust or a crack off the wear sheet, on anything flat: its middle, the ways it runs and how big it is. All of them in a map are one draw. 2 triangles. */
export function smear(g: Kit, id: MarkId, at: V3, right: V3, up: V3, n: V3, w: number, h: number, tint: number, strength: number, o: { flip?: boolean; /** for the strips that go on for ever: how far along to begin */ from?: number } = {}) {
  const [cx, cy, cw, ch, metres] = MARKS[id], b = batch(g, "wear"), c = linear(tint), base = b.pos.length / 3, e = 2, along = o.from !== undefined, u = (t: number) => (along ? o.from! + (t * w) / metres : (cx + e + (o.flip ? 1 - t : t) * (cw - e * 2)) / MARK_SHEET), v = (t: number) => 1 - (cy + e + (1 - t) * (ch - e * 2)) / MARK_SHEET;
  for (const [p, q] of [[0, 0], [1, 0], [1, 1], [0, 1]] as const) { const a = (p - 0.5) * w, d = (q - 0.5) * h; vertex(b, at[0] + right[0] * a + up[0] * d + n[0] * 0.004, at[1] + right[1] * a + up[1] * d + n[1] * 0.004, at[2] + right[2] * a + up[2] * d + n[2] * 0.004, n[0], n[1], n[2], u(p), v(q), c); (b.fade ??= []).push(strength); }
  facing(b, base, base + 1, base + 2, n); facing(b, base, base + 2, base + 3, n);
}

/** A sawn timber from `a` to `b`, with the grain running along it and rough ends. 10 triangles, since nobody sees its underside. */
export function timber(g: Kit, l: Luck, a: V3, b: V3, w: number, h: number, tint: number, under = false) {
  const m = batch(g, "wood"), c = linear(tint), end: V3 = [c[0] * 0.72, c[1] * 0.68, c[2] * 0.62], d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), f: V3 = [d[0] / L, d[1] / L, d[2] / L], e = Math.hypot(f[0], f[2]) || 1, r: V3 = Math.hypot(f[0], f[2]) < 0.01 ? [1, 0, 0] : [f[2] / e, 0, -f[0] / e], u: V3 = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]], T = surfaceOf("wood").tile, o = l(0, 3), PL = T * 0.1113, q = () => T * 0.067 + PL * Math.floor(l(0, 8)), lane = 0.88 * PL;
  const P = (x: number, y: number, t: number): V3 => [a[0] + f[0] * t + r[0] * x + u[0] * y, a[1] + f[1] * t + r[1] * x + u[1] * y, a[2] + f[2] * t + r[2] * x + u[2] * y];
  const side = (p: [number, number], s: [number, number], n: V3) => { const i = m.pos.length / 3, at = q(); for (const [x, y, t, v] of [[p[0], p[1], 0, 0], [s[0], s[1], 0, 1], [s[0], s[1], L, 1], [p[0], p[1], L, 0]] as const) vertex(m, ...P(x, y, t), ...n, (at + v * lane) / T, (o + t) / T, c); facing(m, i, i + 1, i + 2, n); facing(m, i, i + 2, i + 3, n); };
  const neg = (n: V3): V3 => [-n[0], -n[1], -n[2]]; side([-w / 2, h], [w / 2, h], u); side([w / 2, h], [w / 2, 0], r); side([-w / 2, h], [-w / 2, 0], neg(r)); if (under) side([-w / 2, 0], [w / 2, 0], neg(u));
  for (const t of [0, L]) { const i = m.pos.length / 3, n = t ? f : neg(f); for (const [x, y] of [[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]] as const) vertex(m, ...P(x, y, t), ...n, (PL * 0.4 + x * 0.25) / T, (o + y * 0.25) / T, end); facing(m, i, i + 1, i + 2, n); facing(m, i, i + 2, i + 3, n); }
}
