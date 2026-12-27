import { Kit, linear, vertex, type Batch } from "../../kit";
import type { SurfaceId } from "../../surfaces";
import { BOOK_PARTS, MARK_SHEET, SPINE } from "../../marks";
import { surfaceOf } from "../../surfaces";
import { spot, yawOf, type Face, type V2, type V3 } from "../../parts/forms";
import { add, batch, cross, hash, mix, rgb, sub, unit } from "../../parts/mesh";

/*
 * Cabinet making. The wood scan is a wall of rough boards, 9 to a repeat, and their gaps ran straight through drawers, table tops and door frames.
 * `fine` goes over whatever was built and gives every face boards of its own: the grain runs the long way, and no gap falls in the middle of a piece.
 */

/** Where the good boards of the scan start, in metres across it, and how much of each is clear of the gaps. */
const LANES = [0.276, 0.458, 0.64, 0.818, 0.996, 1.176], CLEAR = 0.155, /** the widest one board is stretched to */ BOARD = 0.42;
const made = new WeakMap<object, [number, number][]>();
/** Keeps `fine` off wood whose grain has been laid already, such as anything bent. */
export function laid(k: Kit, make: () => void) { const from = k.batches.get("wood")?.pos.length ?? 0; make(); const b = k.batches.get("wood"); if (b) { const l = made.get(b) ?? [], last = l.at(-1); if (last && last[1] === from / 3) last[1] = b.pos.length / 3; else l.push([from / 3, b.pos.length / 3]); made.set(b, l); } }

/** Dice for a place, whole numbers in. A map has 40,000 faces of wood, too many to take a sine for each roll. */
const roll = (x: number, y: number, n: number) => { let h = Math.imul(x, 0x9e3779b1) ^ Math.imul(y, 0x85ebca77) ^ Math.imul(n, 0xc2b2ae3d); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); h = Math.imul(h ^ (h >>> 12), 0x297a2d39); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };

/** Builds, then lays the grain of all the wood in it. A face wider than a board becomes several. */
export function fine(k: Kit, make: () => void) {
  const i0 = k.batches.get("wood")?.idx.length ?? 0; make(); const b = k.batches.get("wood"); if (!b) return;
  const { pos, nor, uv, col, idx } = b, tile = surfaceOf("wood").tile, end = idx.length, laidOut = new Uint8Array(pos.length / 3), uses = new Uint8Array(pos.length / 3); for (const [a, z] of made.get(b) ?? []) laidOut.fill(1, a, z); made.delete(b);
  // everything the kit draws is a fan from its first corner: where each one starts and stops. Only faces whose corners don't follow on from each other can share them with a neighbour
  const fans = new Int32Array(((end - i0) / 3) * 2); let count = 0;
  for (let i = i0; i < end;) {
    const at = i, first = idx[i]!; i += 3; while (i < end && idx[i] === first && idx[i + 1] === idx[i - 1]) i += 3; if (i - at > 6 || laidOut[first]) continue;
    fans[count++] = at; fans[count++] = i; const b = idx[at + 1]!, c = idx[at + 2]!, d = i - at > 3 ? idx[at + 5]! : c + 1; if (b !== first + 1 || c !== first + 2 || d !== first + 3) { uses[first]!++; uses[b]!++; uses[c]!++; if (i - at > 3) uses[d]!++; }
  }
  const copy = (v: number) => { pos.push(pos[v * 3]!, pos[v * 3 + 1]!, pos[v * 3 + 2]!); nor.push(nor[v * 3]!, nor[v * 3 + 1]!, nor[v * 3 + 2]!); col.push(col[v * 3]!, col[v * 3 + 1]!, col[v * 3 + 2]!); uv.push(0, 0); return pos.length / 3 - 1; };
  // the corners of the face in hand, and how far along the boards and across them each one is
  const ring = [0, 0, 0, 0], A = [0, 0, 0, 0], G = [0, 0, 0, 0], P = new Float64Array(12), C = new Float64Array(12);
  for (let q = 0; q < count; q += 2) {
    const at = fans[q]!, m = (fans[q + 1]! - at) / 3 + 2; let shared = false;
    for (let j = 0; j < m; j++) { ring[j] = idx[at + (j < 3 ? j : 5)]!; if (uses[ring[j]!]! > 1) shared = true; }
    // corners that belong to a neighbour too, as on a turned leg, are this face's own from here on
    if (shared) { for (let j = 0; j < m; j++) if (uses[ring[j]!]! > 1) { uses[ring[j]!]!--; ring[j] = copy(ring[j]!); } for (let j = 1; j + 1 < m; j++) { idx[at + j * 3 - 3] = ring[0]!; idx[at + j * 3 - 2] = ring[j]!; idx[at + j * 3 - 1] = ring[j + 1]!; } }
    let gx = 0, gy = 0, gz = 0, most = -1; for (let j = 0; j < m; j++) { const a = ring[j]! * 3, z = ring[(j + 1) % m]! * 3, x = pos[z]! - pos[a]!, y = pos[z + 1]! - pos[a + 1]!, w = pos[z + 2]! - pos[a + 2]!, l = Math.sqrt(x * x + y * y + w * w); if (l > most + 1e-4) { most = l; gx = x; gy = y; gz = w; } }
    gx /= most || 1; gy /= most || 1; gz /= most || 1; const o = ring[0]! * 3, f = ring[2]! * 3, nx = nor[o]!, ny = nor[o + 1]!, nz = nor[o + 2]!, cx = ny * gz - nz * gy, cy = nz * gx - nx * gz, cz = nx * gy - ny * gx; let lo = Infinity, hi = -Infinity, start = Infinity;
    for (let j = 0; j < m; j++) { const v = ring[j]! * 3, x = pos[v]!, y = pos[v + 1]!, z = pos[v + 2]!, a = x * cx + y * cy + z * cz, g = x * gx + y * gy + z * gz; A[j] = a; G[j] = g; if (a < lo) lo = a; if (a > hi) hi = a; if (g < start) start = g; }
    const s0 = Math.round((pos[o]! + pos[f]!) * 40), s1 = Math.round((pos[o + 1]! + pos[f + 1]!) * 40) + Math.round((pos[o + 2]! + pos[f + 2]!) * 97), wide = hi - lo, n = m === 4 && ny > -0.9 ? Math.max(1, Math.ceil(wide / BOARD - 0.02)) : 1;
    // which way round the corners go, when it has to be sawn: 0 and 1 along one edge of the first board, 3 and 2 along the far edge of the last
    let turn = -1; if (n > 1) for (let j = 0; j < 4 && turn < 0; j++) if (A[j]! < lo + 1e-3 && A[(j + 1) % 4]! < lo + 1e-3) turn = j;
    if (turn < 0) { const by = Math.min(1, CLEAR / Math.max(wide, 1e-6)), u = LANES[Math.floor(roll(s0, s1, 1) * LANES.length)]! + roll(s0, s1, 2) * Math.max(0, CLEAR - wide), run = roll(s0, s1, 3) * tile - start; for (let j = 0; j < m; j++) { uv[ring[j]! * 2] = (u + (A[j]! - lo) * by) / tile; uv[ring[j]! * 2 + 1] = (run + G[j]!) / tile; } continue; }
    for (let j = 0; j < 4; j++) for (let e = 0; e < 3; e++) { const v = ring[(turn + j) % 4]! * 3 + e; P[j * 3 + e] = pos[v]!; C[j * 3 + e] = col[v]!; }
    for (let s = 0; s < n; s++) {
      const lane = LANES[Math.floor(roll(s0, s1, s + 11) * LANES.length)]!, run = roll(s0, s1, s + 31) * tile, own = 0.93 + 0.14 * roll(s0, s1, s + 51), base = pos.length / 3;
      for (let j = 0; j < 4; j++) {
        // the first board keeps the face's own corners, the others get new ones
        const far = j > 1 ? 1 : 0, t = (s + far) / n, a = j === 0 || j === 3 ? 0 : 3, z = 9 - a, v = s ? copy(ring[(turn + j) % 4]!) : ring[(turn + j) % 4]!;
        for (let e = 0; e < 3; e++) { pos[v * 3 + e] = mix(P[a + e]!, P[z + e]!, t); col[v * 3 + e] = mix(C[a + e]!, C[z + e]!, t) * own; } uv[v * 2] = (lane + far * CLEAR) / tile; uv[v * 2 + 1] = (run + pos[v * 3]! * gx + pos[v * 3 + 1]! * gy + pos[v * 3 + 2]! * gz - start) / tile;
      }
      if (s) idx.push(base, base + 1, base + 2, base, base + 2, base + 3); else for (let j = 0; j < 6; j++) idx[at + j] = ring[(turn + [0, 1, 2, 0, 2, 3][j]!) % 4]!;
    }
  }
}

// ---------------------------------------------------------------- flat things, drawn straight on

/** A place to draw flat things: `c` is its origin, `r` runs to the right of whoever looks at it, `n` points at them. */
export interface Board { g: Kit; c: V3; r: V3; u: V3; n: V3 }
export const boardOn = (g: Kit, f: Face, u: number, y: number, out = 0): Board => { const yaw = yawOf(f.side); return { g, c: spot(f, u, y, out), r: [Math.cos(yaw), 0, -Math.sin(yaw)], u: [0, 1, 0], n: [Math.sin(yaw), 0, Math.cos(yaw)] }; };
/** One in the open, facing `yaw` the way a box does. */
export const boardAt = (g: Kit, c: V3, yaw: number): Board => ({ g, c, r: [Math.cos(yaw), 0, -Math.sin(yaw)], u: [0, 1, 0], n: [Math.sin(yaw), 0, Math.cos(yaw)] });
/** One lying on its back, its top away from `yaw`. */
export const boardFlat = (g: Kit, c: V3, yaw: number): Board => ({ g, c, r: [Math.cos(yaw), 0, -Math.sin(yaw)], u: [-Math.sin(yaw), 0, -Math.cos(yaw)], n: [0, 1, 0] });
export const on3 = ({ c, r, u, n }: Board, x: number, y: number, z = 0): V3 => [c[0] + r[0] * x + u[0] * y + n[0] * z, c[1] + r[1] * x + u[1] * y + n[1] * z, c[2] + r[2] * x + u[2] * y + n[2] * z];
const facing = ({ r, u, n }: Board, [x, y, z]: V3): V3 => [r[0] * x + u[0] * y + n[0] * z, r[1] * x + u[1] * y + n[1] * z, r[2] * x + u[2] * y + n[2] * z];

/** The order to take the corners of a flat face in, so that all of the fan the kit makes of it looks the way of `n`, dents and all. */
export function fan(pts: readonly V3[], n: V3): number[] {
  const m = pts.length; let whole = 0; for (let i = 1; i + 1 < m; i++) whole += turnOf(pts[0]!, pts[i]!, pts[i + 1]!, n); const way = whole < 0 ? -1 : 1; let first = 0, least = Infinity;
  for (let from = 0; from < m && least > 0; from++) { let bad = 0; for (let i = 1; i + 1 < m; i++) bad += Math.max(0, -turnOf(pts[from]!, pts[(from + i * way + m) % m]!, pts[(from + (i + 1) * way + m) % m]!, n)); if (bad < 1e-9) bad = 0; if (bad < least) { first = from; least = bad; } }
  const l: number[] = []; for (let i = 0; i < m; i++) l.push((first + i * way + m) % m); return l;
}
/** Over 0 when the corner a, b, c goes round to the left for somebody `n` points at. */
export function turnOf(a: V3, b: V3, c: V3, n: V3) { const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], u = c[0] - a[0], v = c[1] - a[1], w = c[2] - a[2]; return (y * w - z * v) * n[0] + (z * u - x * w) * n[1] + (x * v - y * u) * n[2]; }
/** A flat face that can't be drawn inside out: the corners go either way round. */
export function flat(g: Kit, s: SurfaceId, pts: V3[], n: V3, uv: V2[], tint: number) { const l = fan(pts, n); g.poly(s, l.map((i) => pts[i]!), n, l.map((i) => uv[i]!), tint, false, false); }
/** A flat shape, corners either way round. A colour, or one for each corner. */
export function shape(b: Board, s: SurfaceId, pts: V2[], z: number, tint: number | V3[]) {
  const at3 = pts.map(([x, y]) => on3(b, x, y, z)), l = fan(at3, b.n), q = batch(b.g, s), base = q.pos.length / 3, tile = surfaceOf(s).tile, one = typeof tint === "number" ? linear(tint) : null;
  for (const i of l) { const p = at3[i]!; vertex(q, p[0], p[1], p[2], b.n[0], b.n[1], b.n[2], (b.c[0] + b.c[2] + pts[i]![0]) / tile, (b.c[1] + pts[i]![1]) / tile, one ?? (tint as V3[])[i]!); }
  for (let i = 1; i + 1 < l.length; i++) q.idx.push(base, base + i, base + i + 1);
}
export const oval = (x: number, y: number, rx: number, ry: number, n = 12, from = 0, to = Math.PI * 2): V2[] => { const full = to - from > 6.28, m = full ? n : n + 1; return Array.from({ length: m }, (_, i) => { const a = from + ((to - from) * i) / n; return [x + Math.cos(a) * rx, y + Math.sin(a) * ry]; }); };
export const rect = (x: number, y: number, w: number, h: number): V2[] => [[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]];
export const stroke = (b: Board, s: SurfaceId, [x0, y0]: V2, [x1, y1]: V2, w0: number, w1: number, z: number, tint: number) => { const L = Math.hypot(x1 - x0, y1 - y0) || 1, ex = (-(y1 - y0) / L) / 2, ey = ((x1 - x0) / L) / 2; shape(b, s, [[x0 - ex * w0, y0 - ey * w0], [x1 - ex * w1, y1 - ey * w1], [x1 + ex * w1, y1 + ey * w1], [x0 + ex * w0, y0 + ey * w0]], z, tint); };
/** A block standing out of the board from `z0` to `z1`, without the back nobody sees. 10 triangles. `lean` draws its face in on all sides, for a bevel. */
export function lug(b: Board, s: SurfaceId, x: number, y: number, w: number, h: number, z0: number, z1: number, tint: number, lean = 0) {
  const lo = rect(x, y, w, h), hi = rect(x, y, w - lean * 2, h - lean * 2); shape(b, s, hi, z1, tint);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, p = [on3(b, ...lo[i]!, z0), on3(b, ...lo[j]!, z0), on3(b, ...hi[j]!, z1), on3(b, ...hi[i]!, z1)], d = z1 - z0, L = Math.hypot(d, lean) || 1, way = ([[0, -1], [1, 0], [0, 1], [-1, 0]] as const)[i]!; flat(b.g, s, p, facing(b, [(way[0] * d) / L, (way[1] * d) / L, lean / L]), [[0, 0], [i % 2 ? h : w, 0], [i % 2 ? h : w, d], [0, d]], tint); }
}
/** Four mouldings round an opening `w` by `h`, `wide` across, mitred at the corners: up from the wall, over, and down to the picture. 32 triangles. */
export function moulding(b: Board, s: SurfaceId, x: number, y: number, w: number, h: number, wide: number, z: number, tint: number) {
  const ring = (d: number): V2[] => rect(x, y, w + d * 2, h + d * 2), rows: [number, number][] = [[wide, 0], [wide, z * 0.6], [wide * 0.6, z], [wide * 0.22, z * 0.72], [0, z * 0.3]];
  for (let q = 0; q + 1 < rows.length; q++) { const [d0, z0] = rows[q]!, [d1, z1] = rows[q + 1]!, lo = ring(d0), hi = ring(d1), out = z1 - z0, fall = d0 - d1, L = Math.hypot(out, fall) || 1; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, way = ([[0, -1], [1, 0], [0, 1], [-1, 0]] as const)[i]!; b.g.poly(s, [on3(b, ...lo[i]!, z0), on3(b, ...lo[j]!, z0), on3(b, ...hi[j]!, z1), on3(b, ...hi[i]!, z1)], facing(b, [(way[0] * out) / L, (way[1] * out) / L, fall / L]), [[0, d0], [i % 2 ? h : w, d0], [i % 2 ? h : w, d1], [0, d1]].map(([p, t]): V2 => [p! + b.c[0] + i, t! * 3 + b.c[1]]), tint, false, false); } }
}

// ---------------------------------------------------------------- paper and leather, off the books sheet

type Cell = readonly [x: number, y: number, w: number, h: number];
/** A piece of the books sheet on four corners, the first at its bottom left. `lit` is how much light gets to it. */
export function paper(g: Kit, pts: [V3, V3, V3, V3], cell: Cell, tint = 0xffffff, lit: readonly [number, number, number, number] = [1, 1, 1, 1]) {
  const [x, y, w, h] = cell, e = 1, n = unit(cross(sub(pts[1], pts[0]), sub(pts[3], pts[0]))); g.poly("books", pts, n, ([[0, 0], [1, 0], [1, 1], [0, 1]] as const).map(([s, t]) => [mix(x + e, x + w - e, s) / MARK_SHEET, 1 - mix(y + h - e, y + e, t) / MARK_SHEET]), tint, false, false); (batch(g, "books").fade ??= []).push(...lit);
}
const spineCell = (i: number): Cell => [(i % 14) * SPINE.w, (Math.floor(i / 14) % SPINE.worn) * SPINE.h, SPINE.w, SPINE.h];
/** A shut book lying down: `w` across from the spine, `d` along it, `t` thick. 10 triangles. */
export function tome(g: Kit, at: V3, yaw: number, w: number, d: number, t: number, hide: number, kind: number) {
  const c = Math.cos(yaw), s = Math.sin(yaw), P = (x: number, y: number, z: number): V3 => [at[0] + c * x + s * z, at[1] + y, at[2] - s * x + c * z], a = w / 2, b = d / 2, [, , sw, sh] = spineCell(0), S = spineCell(kind), half = kind % 3 === 0;
  paper(g, [P(-a, t, b), P(a, t, b), P(a, t, -b), P(-a, t, -b)], BOOK_PARTS[half ? "marbled" : "cover"], hide); if (half) paper(g, [P(-a, t + 0.001, b), P(-a + w * 0.28, t + 0.001, b), P(-a + w * 0.28, t + 0.001, -b), P(-a, t + 0.001, -b)], [S[0], S[1], sw, sh], hide);
  // the spine reads along the shelf it fell off, so it's laid on its side
  const n = unit([-c, 0, s]), e = 1; g.poly("books", [P(-a, 0, -b), P(-a, 0, b), P(-a, t, b), P(-a, t, -b)], n, ([[0, 0], [0, 1], [1, 1], [1, 0]] as const).map(([x, y]) => [mix(S[0] + e, S[0] + S[2] - e, x) / MARK_SHEET, 1 - mix(S[1] + S[3] - e, S[1] + e, y) / MARK_SHEET]), hide, false, false); (batch(g, "books").fade ??= []).push(0.75, 0.75, 1, 1);
  // pages end on, a board above and below them: that piece of the sheet is of a book standing up
  for (const p of [[P(a, 0, -b), P(a, t, -b), P(a, t, b), P(a, 0, b)], [P(a, 0, b), P(a, t, b), P(-a, t, b), P(-a, 0, b)], [P(-a, 0, -b), P(-a, t, -b), P(a, t, -b), P(a, 0, -b)]] as [V3, V3, V3, V3][]) paper(g, p, BOOK_PARTS.edgeA, 0xfff4dc, [0.7, 1, 1, 0.7]);
}
/** Several, one on another, none of them square. */
export function pileUp(g: Kit, at: V3, yaw: number, n: number, seed: number) { const HIDE = [0x8c3428, 0x2f5548, 0xb8803c, 0x3c4a78, 0x6a3a50, 0x7a7a48]; let y = at[1]; for (let i = 0; i < n; i++) { const h = (q: number) => hash(seed + i, q + 3), t = 0.028 + h(1) * 0.03; tome(g, [at[0] + (h(2) - 0.5) * 0.04, y, at[2] + (h(3) - 0.5) * 0.04], yaw + (h(4) - 0.5) * 0.5, 0.2 + h(5) * 0.05 - i * 0.008, 0.28 + h(6) * 0.05 - i * 0.01, t, HIDE[Math.floor(h(7) * HIDE.length)]!, Math.floor(h(8) * 56)); y += t; } return y; }
/** A book left open at a page, the reader at +z of `yaw`. 26 triangles. */
export function openBook(g: Kit, at: V3, yaw: number, s = 1, hide = 0x7a3a2c) {
  const c = Math.cos(yaw), q = Math.sin(yaw), P = (x: number, y: number, z: number): V3 => [at[0] + (c * x + q * z) * s, at[1] + y * s, at[2] + (-q * x + c * z) * s], D = 0.145, W = 0.21;
  paper(g, [P(-W - 0.012, 0.004, D + 0.01), P(W + 0.012, 0.004, D + 0.01), P(W + 0.012, 0.004, -D - 0.01), P(-W - 0.012, 0.004, -D - 0.01)], BOOK_PARTS.cover, hide);
  const row: V2[] = [[0, 0.012], [0.055, 0.036], [0.13, 0.03], [W, 0.012]], L = BOOK_PARTS.slipA;
  for (const e of [-1, 1]) for (let i = 0; i < 3; i++) {
    const [a, b] = e > 0 ? [row[i]!, row[i + 1]!] : [row[i + 1]!, row[i]!], X = (r: V2) => r[0] * e, dim = (r: V2) => (r[0] < 0.01 ? 0.62 : 1), x0 = L[0] + ((e > 0 ? a[0] : W - a[0]) / W) * L[2] + 1, wide = (Math.abs(b[0] - a[0]) / W) * L[2] - 2;
    paper(g, [P(X(a), a[1], D), P(X(b), b[1], D), P(X(b), b[1], -D), P(X(a), a[1], -D)], [x0, L[1], wide, L[3]], 0xfff2d8, [dim(a), dim(b), dim(b), dim(a)]);
    for (const z of [D, -D]) { const [m, n] = z > 0 ? [a, b] : [b, a]; paper(g, [P(X(n), 0.004, z), P(X(n), n[1], z), P(X(m), m[1], z), P(X(m), 0.004, z)], [BOOK_PARTS.edgeB[0] + BOOK_PARTS.edgeB[2] * 0.3, BOOK_PARTS.edgeB[1], BOOK_PARTS.edgeB[2] * 0.4, BOOK_PARTS.edgeB[3] / 3], 0xf0dcb4, [0.7, 0.9, 0.9, 0.7]); }
  }
}

// ---------------------------------------------------------------- bent things

/** One side of a curved panel as a row of staves, or of boards bent along it. `out` is which way it faces. Angles in radians from +x toward +z. */
export function staves(g: Kit, r: number, out: 1 | -1, y0: number, y1: number, a0: number, a1: number, tint: number, o: { wide?: number; along?: boolean; seed?: number } = {}) {
  const wide = o.wide ?? 0.3, n = Math.max(1, Math.round(((a1 - a0) * r) / wide)), P = (a: number, y: number): V3 => [Math.cos(a) * r, y, Math.sin(a) * r], N = (a: number): V3 => [Math.cos(a) * out, 0, Math.sin(a) * out], base = rgb(tint);
  laid(g, () => { for (let i = 0; i < n; i++) { const a = mix(a0, a1, i / n), b = mix(a0, a1, (i + 1) / n), h = (q: number) => hash(i + Math.round(r * 31) + (o.seed ?? 0), q + Math.round(a0 * 50)), lane = LANES[Math.floor((o.along ? hash(Math.round(y0 * 60), Math.round(a0 * 9)) : h(1)) * LANES.length)]!, run = h(2) * 1.6, own = o.along ? 1 : 0.93 + h(3) * 0.14, [p, q] = out > 0 ? [b, a] : [a, b], U = (a2: number, y: number): V2 => (o.along ? [lane + ((y - y0) / (y1 - y0)) * Math.min(CLEAR, y1 - y0), a2 * r] : [lane + ((a2 - a) / (b - a)) * CLEAR, y + run]);
    g.poly("wood", [P(p, y0), P(q, y0), P(q, y1), P(p, y1)], [N(p), N(q), N(q), N(p)], [U(p, y0), U(q, y0), U(q, y1), U(p, y1)], 0xffffff, false, false); const col = batch(g, "wood").col, at = col.length - 12; for (let j = 0; j < 12; j++) col[at + j] = base[j % 3]! * own; } });
}
/** The flat top (or, with `up` at -1, the underside) of something bent, its grain running round. */
export function arcTop(g: Kit, s: SurfaceId, r0: number, r1: number, y: number, a0: number, a1: number, tint: number, up: 1 | -1 = 1, step = 0.3) {
  const n = Math.max(1, Math.round(((a1 - a0) * r1) / step)), P = (a: number, r: number): V3 => [Math.cos(a) * r, y, Math.sin(a) * r], lane = LANES[Math.abs(Math.round(y * 13 + r0 * 7)) % LANES.length]!, U = (a: number, r: number): V2 => [lane + ((r - r0) / (r1 - r0)) * Math.min(CLEAR, r1 - r0), a * r1];
  laid(g, () => { for (let i = 0; i < n; i++) { const a = mix(a0, a1, i / n), b = mix(a0, a1, (i + 1) / n), l = [[a, r0], [b, r0], [b, r1], [a, r1]] as V2[], f = up > 0 ? l : l.reverse(); g.poly(s, f.map(([q, r]) => P(q, r)), [0, up, 0], f.map(([q, r]) => U(q, r)), tint, false, false); } });
}
/** A square bar bent into a ring, or part of one, in any plane: `at(t)` is its middle at a turn of `t` radians, `side` and `up` the ways its width and height run there. 8 triangles a piece, 6 without its `back`, which is the side away from `up`. */
export function hoopBar(g: Kit, s: SurfaceId, at: (t: number) => V3, side: (t: number) => V3, up: (t: number) => V3, w: number, h: number, n: number, tint: number | ((t: number) => V3), a0 = 0, a1 = Math.PI * 2, back = true) {
  laid(g, () => {
    const b = batch(g, s), tile = surfaceOf(s).tile, one = typeof tint === "number" ? linear(tint) : null;
    // each joint once: its middle, its four corners, the way each side faces there, and its colour
    const joint = (i: number) => { const t = mix(a0, a1, i / n), c = at(t), r = side(t), u = up(t); return { c, ring: SQUARE.map(([x, y]) => add(add(c, r, (x * w) / 2), u, (y * h) / 2)), ways: WAYS.map(([x, y]): V3 => unit([r[0] * x + u[0] * y, r[1] * x + u[1] * y, r[2] * x + u[2] * y])), col: one ?? (tint as (t: number) => V3)(t) }; };
    let from = joint(0); for (let i = 0; i < n; i++) {
      const to = joint(i + 1), L = Math.hypot(to.c[0] - from.c[0], to.c[1] - from.c[1], to.c[2] - from.c[2]);
      for (let j = back ? 0 : 1; j < 4; j++) {
        const e = (j + 1) % 4, good = turnOf(from.ring[j]!, to.ring[j]!, from.ring[e]!, from.ways[j]!) > 0, base = b.pos.length / 3;
        for (let q = 0; q < 4; q++) { const c = good ? q : 3 - q, far = c === 1 || c === 2, k = far ? to : from, p = k.ring[c < 2 ? j : e]!, m = k.ways[j]!; vertex(b, p[0], p[1], p[2], m[0], m[1], m[2], (c < 2 ? 0.3 : 0.3 + h) / tile, ((far ? i + 1 : i) * L) / tile, k.col); }
        b.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
      }
      from = to;
    }
  });
}
const SQUARE = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const, WAYS = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;

// ---------------------------------------------------------------- many of one thing

const moulds = new Map<string, Map<SurfaceId, Batch>>();
/** One of many that are all the same shape: `make` runs once, round 0,0,0, and every one after that is a copy put down at `p`. `dye` gives each its own colours, a channel at a time, from the ones in the mould. */
export function cast(g: Kit, name: string, p: V3, yaw: number, make: (g: Kit) => void, dye?: (s: SurfaceId, mould: readonly number[], at: number, channel: number) => number) {
  let mould = moulds.get(name); if (!mould) { const k = new Kit(); k.drawnOnly = true; make(k); moulds.set(name, (mould = k.batches)); }
  const c = Math.cos(yaw), n = Math.sin(yaw);
  for (const [s, { pos, nor, uv, col, idx }] of mould) {
    const b = batch(g, s), base = b.pos.length / 3; for (let i = 0; i < idx.length; i++) b.idx.push(base + idx[i]!); for (let i = 0; i < uv.length; i++) b.uv.push(uv[i]!);
    for (let i = 0; i < pos.length; i += 3) {
      const x = pos[i]!, z = pos[i + 2]!, u = nor[i]!, w = nor[i + 2]!; b.pos.push(c * x + n * z + p[0], pos[i + 1]! + p[1], -n * x + c * z + p[2]); b.nor.push(c * u + n * w, nor[i + 1]!, -n * u + c * w);
      if (dye) b.col.push(dye(s, col, i, 0), dye(s, col, i, 1), dye(s, col, i, 2)); else b.col.push(col[i]!, col[i + 1]!, col[i + 2]!);
    }
  }
}
