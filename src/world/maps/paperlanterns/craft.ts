/** Things made by hand for the festival: cloth, drums, wheels, cut stone. All of it is only looked at. */
import { vertex, type Batch, type Kit } from "../../kit";
import { batch, cross, hash, mix, rgb, unit } from "../../parts/mesh";
import { step, type Dir, type V2, type V3 } from "../../parts/forms";
import { unseen } from "../../shapes";
import { lathe, luck, lump, mossy, turned, uneven, type Luck } from "../../parts/hand";
import { surfaceOf, type SurfaceId } from "../../surfaces";
import { MATT, patch, WORDS } from "./paper";

export const BRONZE = 0x7a6a3c, SKIN = 0xf0dfbc, GILT = 0xd8a840;
/** A flat place to paint on: its middle, and which ways are right, up and out toward you. */
export interface Board { o: V3; right: V3; up: V3; out: V3 }
const at = ({ o, right: r, up: t, out: n }: Board, u: number, v: number, d = 0): V3 => [o[0] + r[0] * u + t[0] * v + n[0] * d, o[1] + r[1] * u + t[1] * v + n[1] * d, o[2] + r[2] * u + t[2] * v + n[2] * d];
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
/** Paints on cloth: what `make` draws in ink becomes part of the cloth, so it goes wherever that does. */
export function dyed(k: Kit, make: () => void) {
  const { batches } = k, ink = new Map<SurfaceId, Batch>(); k.batches = ink; try { make(); } finally { k.batches = batches; }
  const b = batch(k, "cloth"), base = b.pos.length / 3, { tile } = surfaceOf("cloth"), q = ink.get("drinks"); if (!q) return;
  for (let i = 0; i < q.pos.length; i += 3) vertex(b, q.pos[i]!, q.pos[i + 1]!, q.pos[i + 2]!, q.nor[i]!, q.nor[i + 1]!, q.nor[i + 2]!, (q.pos[i]! + q.pos[i + 2]!) / tile, q.pos[i + 1]! / tile, [q.col[i]!, q.col[i + 1]!, q.col[i + 2]!]);
  for (const v of q.idx) b.idx.push(v + base);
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
export function cut(k: Kit, p: V3, N: number, line: readonly V2[], tint: (q: V3) => V3, o: { yaw?: number; lift?: number; surf?: SurfaceId; zoom?: number } = {}) {
  const s = o.surf ?? "mossRock", zoom = o.zoom ?? 1.7, b = batch(k, s), tile = surfaceOf(s).tile, n = o.lift ? N * 2 : N, c30 = Math.cos(Math.PI / N), pt = (i: number, j: number): V3 => { const a = (o.yaw ?? 0) + (i / n) * Math.PI * 2, mid = o.lift && i % 2, r = line[j]![0] * (mid ? c30 * 0.985 : 1), up = o.lift && !mid ? o.lift * (line[j]![0] / line[1]![0]) ** 5 : 0; return [p[0] + Math.cos(a) * r, p[1] + line[j]![1] + up, p[2] + Math.sin(a) * r]; };
  const rows = line.map((_, j) => Array.from({ length: n + 1 }, (_, i) => pt(i, j)));
  for (let j = 0; j < line.length - 1; j++) for (let i = 0; i < n; i++) {
    const A = rows[j]![i]!, B = rows[j + 1]![i]!, D = rows[j + 1]![i + 1]!, E = rows[j]![i + 1]!, up = [D[0] - A[0], D[1] - A[1], D[2] - A[2]] as V3, ac = [E[0] - B[0], E[1] - B[1], E[2] - B[2]] as V3, m = unit(cross(up, ac)), base = b.pos.length / 3, side = 2 * Math.sin(Math.PI / N), w = i * side * line[0]![0];
    for (const [q, u] of [[A, w], [B, w], [D, w + side * line[j]![0]], [E, w + side * line[j]![0]]] as const) vertex(b, q[0], q[1], q[2], m[0], m[1], m[2], ((u + p[0]) * zoom) / tile, ((q[1] + Math.hypot(q[0] - p[0], q[2] - p[2])) * zoom) / tile, tint(q));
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

/** A face of any shape with a colour of its own, and the scan laid on it at `o` metres across and up. */
export function tile(k: Kit, s: SurfaceId, P: V3[], n: V3, uv: V2[], c: V3) { k.poly(s, P, n, uv, 0xffffff, false, false); const { col } = k.batches.get(s)!; for (let i = col.length - P.length * 3, j = 0; i < col.length; i++, j++) col[i] = c[j % 3]!; }
/** Stones laid by eye between x0 and x1, in rows that aren't quite straight. The joints show dark. */
export function flags(k: Kit, x0: number, x1: number, y: number, z0: number, z1: number, shades: readonly number[], s: SurfaceId = "greyRock") {
  const l = luck([x0, y, z0], 21), wob = (x: number, z: number, q: number) => (hash(Math.round(x * 50) + q, Math.round(z * 50)) - 0.5) * 0.07; tile(k, "gravel", [[x0, y - 0.007, z1], [x1, y - 0.007, z1], [x1, y - 0.007, z0], [x0, y - 0.007, z0]], [0, 1, 0], [[0, 0], [x1 - x0, 0], [x1 - x0, z1 - z0], [0, z1 - z0]], [0.2, 0.15, 0.1]);
  for (let z = z0; z < z1 - 0.05;) {
    let e = z + l(0.55, 0.95); if (z1 - e < 0.45) e = z1; const n = l.pick([3, 4, 4, 5]), cuts = [x0, ...Array.from({ length: n - 1 }, (_, i) => x0 + ((x1 - x0) * (i + 1 + l(-0.27, 0.27))) / n), x1];
    for (let i = 0; i < n; i++) {
      const [a, b] = [cuts[i]!, cuts[i + 1]!], g = 0.016, edge = (x: number, out: number) => (x === x0 || x === x1 ? out * l(-0.05, 0.07) : 0), P: V3[] = [[a + g + edge(a, -1), y, e - g + wob(a, e, 0)], [b - g + edge(b, 1), y, e - g + wob(b, e, 0)], [b - g + edge(b, 1), y, z + g + wob(b, z, 0)], [a + g + edge(a, -1), y, z + g + wob(a, z, 0)]];
      const c = rgb(l.pick(shades), l(0.85, 1.25)), u = l(0, 4), v = l(0, 4), turn = l.one(2); tile(k, s, P, [0, 1, 0], P.map(([x, , w]): V2 => (turn ? [u + (w - z) * 1.6, v + (x - a) * 1.6] : [u + (x - a) * 1.6, v + (w - z) * 1.6])), c);
    }
    z = e;
  }
}
/** A boulder: no two alike, and flat where it sits. */
export function boulder(k: Kit, x: number, y: number, z: number, w: number, h: number, d: number, tint: number, s: SurfaceId = "greyRock", seg = 9) {
  const l = luck([x, y, z], 23), a = l(0, 9), c = rgb(tint, l(0.8, 1.1)), dent = uneven(l, 0.13), moss = l(0, 9);
  lump(k, s, [x, y + h * 0.25, z], [w / 2, h * 0.75, d / 2], (u, j) => { const f = 0.62 + 0.14 * j, m = j > 1 ? 0.35 * hash(Math.round(u * 24) + moss, j) : 0; return [c[0] * f * (1 - m), c[1] * f, c[2] * f * (1 - m * 1.2)]; }, { seg, rows: 4, yaw: a, dent });
}
/** A flat stone to step on, sunk in the ground. */
export function stepping(k: Kit, x: number, y: number, z: number, r: number) {
  const l = luck([x, y, z], 25), n = 9, c = rgb(0xa8a69c, l(0.8, 1.05)), P = Array.from({ length: n }, (_, i): V2 => { const a = (-i / n) * Math.PI * 2, q = r * l(0.86, 1.12); return [x + Math.cos(a) * q * 1.08, z + Math.sin(a) * q * 0.94]; }), u = l(0, 4);
  tile(k, "greyRock", P.map(([a, b]) => [mix(a, x, 0.08), y, mix(b, z, 0.08)]), [0, 1, 0], P.map(([a, b]) => [a * 1.5 + u, b * 1.5]), c);
  for (let i = 0; i < n; i++) { const p = P[i]!, q = P[(i + 1) % n]!, m = unit([(p[0] + q[0]) / 2 - x, 0.5, (p[1] + q[1]) / 2 - z]), I = (v: V2, t: number, h: number): V3 => [mix(v[0], x, t), h, mix(v[1], z, t)]; tile(k, "greyRock", [I(p, 0, y - 0.09), I(p, 0.08, y), I(q, 0.08, y), I(q, 0, y - 0.09)].reverse(), m, [[0, 0], [0, 0.15], [0.3, 0.15], [0.3, 0]], [c[0] * 0.7, c[1] * 0.75, c[2] * 0.65]); }
}
/** A pail of staves with two hoops, and dark inside. */
export function pail(k: Kit, x: number, y: number, z: number, r: number, h: number, tint = 0xd8b888) {
  const c = rgb(tint), l = luck([x, y, z], 27), s = l(0, 9), at: V3 = [x, y, z], stave = (u: number, j: number): V3 => { const f = (0.8 + 0.3 * hash(Math.round(u * 12), s)) * (j ? 1 : 0.75); return [c[0] * f, c[1] * f, c[2] * f]; };
  lathe(k, "woodLight", at, [[r * 0.84, 0], [r, h], [r * 0.9, h], [r * 0.76, h * 0.25]], { seg: 12, tint: stave }); lathe(k, "woodLight", at, [[r * 0.76, h * 0.25], [0, h * 0.25]], { seg: 12, tint: () => rgb(tint, 0.45) }); for (const t of [0.22, 0.72]) lathe(k, "enamel", at, [[r * (0.85 + 0.16 * t), h * t], [r * (0.85 + 0.16 * (t + 0.09)), h * (t + 0.09)]], { seg: 12, tint: 0x9a7a40 });
}
/** Fills the empty space under a roof with something that stops people but is never drawn and lets light and bullets by, like `Kit.clip`, so nobody can climb in between the ceiling and the tiles. `make` builds convex solids: one big one, and layers in it close enough that there's no room between them for anybody. */
export function shut(k: Kit, make: () => void) { const n = k.soup.solid.length; unseen(k, make); k.soup.solid.fill(2, n); }
