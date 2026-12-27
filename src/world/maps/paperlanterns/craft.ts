/** Things made by hand for the festival: cloth, drums, wheels, cut stone. All of it is only looked at. */
import { vertex, type Kit } from "../../kit";
import { batch, cross, hash, mix, rgb, unit } from "../../parts/mesh";
import { step, type Dir, type V2, type V3 } from "../../parts/forms";
import { lathe, luck, mossy, turned, type Luck } from "../../parts/hand";
import { surfaceOf, type SurfaceId } from "../../surfaces";
import { MATT, patch, WORDS } from "./paper";

export const BRONZE = 0x7a6a3c, SKIN = 0xf0dfbc, GILT = 0xd8a840;
/** A flat place to paint on: its middle, and which ways are right, up and out toward you. */
export interface Board { o: V3; right: V3; up: V3; out: V3 }
const at = (b: Board, u: number, v: number, d = 0): V3 => [0, 1, 2].map((i) => b.o[i]! + b.right[i]! * u + b.up[i]! * v + b.out[i]! * d) as V3;
/** On a wall that looks toward `side`. */
export const facing = (o: V3, side: Dir): Board => { const [x, z] = step(side); return { o, right: [z, 0, -x], up: [0, 1, 0], out: [x, 0, z] }; };
export const behind = (b: Board): Board => ({ ...b, right: b.right.map((v) => -v) as V3, out: b.out.map((v) => -v) as V3 });
export const spotOn = at;
/** A round of colour. */
export function disc(k: Kit, b: Board, u: number, v: number, r: number, c: V3, n = 12, d = 0, lit = 1) { patch(k, Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return at(b, u + Math.cos(a) * r, v + Math.sin(a) * r, d); }), b.out, c, lit); }
/** Three commas chasing each other round, the mark on every drum and gable in town. */
export function commas(k: Kit, b: Board, r: number, c: V3, d = 0, n = 10) {
  const lit = Math.max(...c) < 0.05 ? MATT : 1;
  for (let q = 0; q < 3; q++) {
    const a0 = (q / 3) * Math.PI * 2 + 0.4, R = r * 0.47, h = r * 0.31; disc(k, b, Math.cos(a0) * R, Math.sin(a0) * R, h, c, n, d, lit);
    const T = 4, arm = (t: number): [V2, V2] => { const a = a0 + t * 2.15, outer = r * 0.78 * (1 + 0.1 * t), inner = outer - h * 1.72 * (1 - t) ** 1.3 - 0.004; return [[Math.cos(a) * inner, Math.sin(a) * inner], [Math.cos(a) * outer, Math.sin(a) * outer]]; };
    for (let i = 0; i < T; i++) { const [p, o] = arm(i / T), [s, e] = arm((i + 1) / T); patch(k, [at(b, ...p, d), at(b, ...o, d), at(b, ...e, d), at(b, ...s, d)], b.out, c, lit); }
  }
}
/** One word in ink, `size` from its middle to its edge. `on` bends it to whatever it's written on. */
export function word(k: Kit, n: number, size: number, on: (u: number, v: number) => V3, out: V3, c: V3) {
  for (const [u, v] of WORDS[n]!) { const dx = v[0] - u[0], dy = v[1] - u[1], L = Math.hypot(dx, dy), q = (p: V2, e: number, fat: number) => on((p[0] - (dy / L) * e * 0.15 * fat) * size, (p[1] + (dx / L) * e * 0.15 * fat) * size); patch(k, [q(u, -1, 1.3), q(v, -1, 0.7), q(v, 1, 0.7), q(u, 1, 1.3)], out, c, Math.max(...c) < 0.05 ? MATT : 0.9); }
}

/** A bent sheet: `f` puts each point of it, across and down from 0 to 1. Lit from both sides. */
export function sheet(k: Kit, s: SurfaceId, f: (u: number, v: number) => V3, U: number, V: number, size: V2, tint: (u: number, v: number) => V3) {
  const b = batch(k, s), base = b.pos.length / 3, tile = surfaceOf(s).tile, e = 0.02;
  for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) { const u = i / U, v = j / V, p = f(u, v), q = f(u + e, v), w = f(u, v + e), n = unit(cross([w[0] - p[0], w[1] - p[1], w[2] - p[2]], [q[0] - p[0], q[1] - p[1], q[2] - p[2]])); vertex(b, p[0], p[1], p[2], n[0], n[1], n[2], (u * size[0]) / tile, (v * size[1]) / tile, tint(u, v)); }
  for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const q = base + j * (U + 1) + i; b.idx.push(q, q + U + 1, q + U + 2, q, q + U + 2, q + 1); }
}

/** A drum hollowed from one trunk, lying on its side with a skin at each end. `yaw` turns the way it lies from along x. */
export function drum(k: Kit, p: V3, r: number, long: number, yaw: number, body = 0x8a3420) {
  const h = long / 2, wood = rgb(body), o = { seg: 16, yaw, roll: -Math.PI / 2 }, { way } = turned([0, 0, 0], yaw);
  lathe(k, "wood", p, [[r * 0.86, -h], [r * 0.99, -h * 0.5], [r * 1.02, 0], [r * 0.99, h * 0.5], [r * 0.86, h]], { ...o, tint: (u) => { const f = 0.86 + 0.28 * hash(Math.round(u * 16), 3); return [wood[0] * f, wood[1] * f, wood[2] * f]; } });
  const hide = rgb(SKIN), worn = rgb(0xb09468);
  for (const e of [-1, 1]) {
    const X = way([1, 0, 0]).map((v) => v * e) as V3, side = way([0, 0, -1]).map((v) => v * e) as V3, b: Board = { o: [p[0] + X[0] * (h + 0.012), p[1], p[2] + X[2] * (h + 0.012)], right: side, up: [0, 1, 0], out: X };
    // the skin comes down over the edge, and that's where it's nailed
    const n = 16, ring = (i: number, q: number, d: number) => at(b, Math.cos((i / n) * Math.PI * 2) * q, Math.sin((i / n) * Math.PI * 2) * q, d);
    for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * Math.PI * 2, out = [0, 1, 2].map((c) => b.right[c]! * Math.cos(a) + b.up[c]! * Math.sin(a)) as V3; patch(k, [ring(i, r * 0.885, -0.1), ring(i + 1, r * 0.885, -0.1), ring(i + 1, r * 0.875, 0), ring(i, r * 0.875, 0)], out, [hide[0] * 0.75, hide[1] * 0.7, hide[2] * 0.62], 1); patch(k, [at(b, 0, 0), ring(i, r * 0.5, 0), ring(i + 1, r * 0.5, 0)], X, worn.map((v) => v * (0.9 + 0.2 * hash(i, 7))) as V3, 1); patch(k, [ring(i, r * 0.5, 0), ring(i, r * 0.875, 0), ring(i + 1, r * 0.875, 0), ring(i + 1, r * 0.5, 0)], X, hide, 1); }
    for (let i = 0; i < n; i++) { const a = ((i + 0.25) / n) * Math.PI * 2, u = Math.cos(a), v = Math.sin(a), out = [0, 1, 2].map((c) => b.right[c]! * u + b.up[c]! * v) as V3, t: V3 = [0, 1, 2].map((c) => -b.right[c]! * v + b.up[c]! * u) as V3, m = at(b, u * r * 0.9, v * r * 0.9, -0.05), P = (s: number, d: number): V3 => [0, 1, 2].map((c) => m[c]! + t[c]! * s + b.out[c]! * d) as V3; patch(k, [P(-0.02, 0), P(0, -0.02), P(0.02, 0), P(0, 0.02)], out, [0.02, 0.015, 0.012], 1); }
    commas(k, b, r * 0.48, [0.02, 0.016, 0.016], 0.004);
  }
}
/** Two crossed boards under each end of a drum. */
export function trestle(k: Kit, p: V3, r: number, long: number, yaw: number, foot: number, tint: number) {
  const { put } = turned(p, yaw); for (const e of [-1, 1]) { const x = e * long * 0.3, high = p[1] - foot; for (const f of [-1, 1]) { const a = put([x, -high, f * r * 0.95]), c = put([x, -r * 0.35, -f * r * 0.98]), d = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], L = Math.hypot(...d); k.box("wood", (a[0] + c[0]) / 2, (a[1] + c[1]) / 2 - 0.06, (a[2] + c[2]) / 2, 0.07 + f * 0.004, 0.12, L, { yaw: Math.atan2(d[0]!, d[2]!), pitch: -Math.asin(d[1]! / L), tint, solid: false, bevel: 0 }); } }
}

/** A cart wheel as tall as your chest: wedges of plank inside an iron tyre, and a brass hub. It stands across x, and `out` is the side you look at. */
export function wheel(k: Kit, x: number, y: number, z: number, r: number, thick: number, out: 1 | -1) {
  const l = luck([x, y, z], 3), N = 20, h = thick / 2, roll = -Math.PI / 2; lathe(k, "enamel", [x, y, z], [[r * 0.9, h], [r, h], [r, -h], [r * 0.9, -h]].reverse() as V2[], { seg: N, roll, tint: 0x2a2320 });
  for (const e of [-1, 1] as const) {
    const b: Board = { ...facing([x + e * (h - 0.012), y, z], e > 0 ? "x+" : "x-") }, turn = l(0, 6); disc(k, b, 0, 0, r * 0.94, [0.02, 0.012, 0.01], 14, -0.008, MATT);
    // each plank its own colour, and the joints between them dark
    for (let i = 0; i < 10; i++) { const a0 = turn + (i / 10) * Math.PI * 2 + 0.02, a1 = turn + ((i + 1) / 10) * Math.PI * 2 - 0.02, am = (a0 + a1) / 2, f = l(0.75, 1.15), c: V3 = rgb(0xe05a3a, f); const q = (a: number, d: number): V3 => at(b, Math.cos(a) * d, Math.sin(a) * d); const P = [q(am, r * 0.1), q(a0, r * 0.93), q(am, r * 0.95), q(a1, r * 0.93)]; k.poly("wood", P, b.out, P.map((p, j): V2 => [0.05 + 0.13 * (j === 1 ? 0 : j === 3 ? 1 : 0.5) + 0.35 * (i % 4), (j ? 1 : 0) * r]), 0xffffff, false, false); const w = batch(k, "wood"); for (let j = w.col.length - 12; j < w.col.length; j += 3) { w.col[j] = c[0]; w.col[j + 1] = c[1]; w.col[j + 2] = c[2]; } disc(k, b, Math.cos(am) * r * 0.8, Math.sin(am) * r * 0.8, 0.028, rgb(GILT, 0.8), 6, 0.006); }
  }
  lathe(k, "enamel", [x, y, z], [[0.2, -h - 0.02], [0.19, h * 0.6], [0.17, h + 0.05], [0.11, h + 0.1], [0, h + 0.12]], { seg: 10, roll: out > 0 ? roll : -roll, tint: (_, j) => rgb(j < 2 ? 0x4a3a24 : GILT, j === 2 ? 0.8 : 1) });
}

/** A post cap like an onion, cast in bronze and gone green where the rain sits. */
export function onion(k: Kit, x: number, y: number, z: number, r = 0.075) { const g = rgb(0x4a7a66), m = rgb(BRONZE); lathe(k, "enamel", [x, y, z], [[r * 1.15, 0], [r * 1.12, r * 0.55], [r * 0.72, r * 0.8], [r * 1.12, r * 1.7], [r * 0.72, r * 2.5], [0, r * 3.5]], { seg: 9, tint: (_, j) => (j === 2 ? g : m) }); }

/** Stone cut with flat sides. `line` is [corner radius, height] from the bottom up. `lift` turns the corners of the first point up, for a roof. */
export function cut(k: Kit, p: V3, N: number, line: readonly V2[], tint: (q: V3) => V3, o: { yaw?: number; lift?: number; surf?: SurfaceId } = {}) {
  const s = o.surf ?? "mossRock", b = batch(k, s), tile = surfaceOf(s).tile, n = o.lift ? N * 2 : N, c30 = Math.cos(Math.PI / N), pt = (i: number, j: number): V3 => { const a = (o.yaw ?? 0) + (i / n) * Math.PI * 2, mid = o.lift && i % 2, r = line[j]![0] * (mid ? c30 * 0.985 : 1), up = o.lift && !mid ? o.lift * (line[j]![0] / line[1]![0]) ** 5 : 0; return [p[0] + Math.cos(a) * r, p[1] + line[j]![1] + up, p[2] + Math.sin(a) * r]; };
  for (let j = 0; j < line.length - 1; j++) for (let i = 0; i < n; i++) {
    const A = pt(i, j), B = pt(i, j + 1), D = pt(i + 1, j + 1), E = pt(i + 1, j), up = [D[0] - A[0], D[1] - A[1], D[2] - A[2]] as V3, ac = [E[0] - B[0], E[1] - B[1], E[2] - B[2]] as V3, m = unit(cross(up, ac)), base = b.pos.length / 3, w = i * line[0]![0];
    for (const [q, u] of [[A, w], [B, w], [D, w + line[j]![0]], [E, w + line[j]![0]]] as const) vertex(b, q[0], q[1], q[2], m[0], m[1], m[2], ((u + p[0]) * 1.7) / tile, ((q[1] + Math.hypot(q[0] - p[0], q[2] - p[2])) * 1.7) / tile, tint(q));
    if (line[j + 1]![0] < 1e-3) b.idx.push(base, base + 1, base + 3); else if (line[j]![0] < 1e-3) b.idx.push(base, base + 1, base + 2); else b.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
}
/** A stone lantern as old as the street: foot, stem with a band round it, a table, a box for the flame, and a hat with its corners turned up. */
export function lanternStone(k: Kit, x: number, y: number, z: number, high: number) {
  const s = high / 1.7, l: Luck = luck([x, y, z], 9), yaw = l(0, 1), moss = mossy(l, y, high * 0.8, 1), tone = l(0.82, 1.02), base = rgb(0xb4b2a8, tone), c = (q: V3): V3 => { const m = moss(q), f = 0.88 + 0.2 * hash(Math.round(q[0] * 40), Math.round(q[1] * 40 + q[2] * 13)); return [base[0] * m[0] * f, base[1] * m[1] * f, base[2] * m[2] * f]; }, o = { yaw }, P: V3 = [x, y, z];
  const L = (...a: V2[]) => a.map(([r, h]): V2 => [r * s, h * s]);
  cut(k, P, 6, L([0.37, 0], [0.37, 0.1], [0.3, 0.13], [0.27, 0.22], [0.12, 0.25]), c, o);
  cut(k, P, 8, L([0.135, 0.23], [0.115, 0.52], [0.145, 0.54], [0.145, 0.6], [0.115, 0.62], [0.13, 0.92]), c, o);
  cut(k, P, 6, L([0.13, 0.88], [0.3, 1], [0.32, 1.06], [0.2, 1.065]), c, o);
  // the box: a sill, a lintel and a post at each corner round lit paper
  const box = 0.215, lo = 1.05, hi = 1.29; cut(k, P, 6, L([box, lo], [box, lo + 0.045], [box * 0.8, lo + 0.05]), c, o); cut(k, P, 6, L([box * 0.8, hi - 0.045], [box, hi - 0.04], [box, hi]), c, o);
  for (let i = 0; i < 6; i++) {
    const a = yaw + (i / 6) * Math.PI * 2, A = yaw + ((i + 1) / 6) * Math.PI * 2, q = (t: number, r: number, h: number): V3 => [x + mix(Math.cos(a), Math.cos(A), t) * r * s, y + h * s, z + mix(Math.sin(a), Math.sin(A), t) * r * s], m = (a + A) / 2, n: V3 = [Math.cos(m), 0, Math.sin(m)];
    for (const [t0, t1] of [[0, 0.2], [0.8, 1]] as const) { const F = [q(t0, box, lo), q(t0, box, hi), q(t1, box, hi), q(t1, box, lo)]; k.poly("mossRock", F, n, F.map((p): V2 => [p[0] + p[2], p[1]]), 0x8a8880, false, false); }
    patch(k, [q(0.12, box * 0.86, lo), q(0.12, box * 0.86, hi), q(0.88, box * 0.86, hi), q(0.88, box * 0.86, lo)], n, rgb(0xffb45c), [2.3, 1.5, 1.5, 2.3]);
  }
  cut(k, P, 6, L([0.18, 1.285], [0.46, 1.27], [0.46, 1.315], [0.25, 1.4], [0.11, 1.5], [0.1, 1.53]), c, { yaw, lift: 0.055 * s });
  cut(k, P, 6, L([0.12, 1.5], [0.13, 1.54], [0.07, 1.56], [0.1, 1.62], [0.075, 1.68], [0, 1.77]), c, o);
}
