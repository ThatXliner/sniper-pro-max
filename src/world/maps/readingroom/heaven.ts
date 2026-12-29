import { vertex, type Kit } from "../../kit";
import type { SurfaceId } from "../../surfaces";
import { surfaceOf } from "../../surfaces";
import { type Face, type V2, type V3 } from "../../parts/forms";
import { hoop as roundBar } from "../../parts/round";
import { lathe } from "../../parts/hand";
import { machine, spins } from "../../parts/machine";
import { batch, clamp, hash, mix, noise, rgb, smooth, unit } from "../../parts/mesh";
import { BRASS, OAK } from "./books";
import { boardOn, fan, hoopBar, moulding, on3, rect, shape, turnOf } from "./joinery";

/** The painted things that ought to be round: the globes, the planets, the chart on the wall and the sky over all of it. */

const TAU = Math.PI * 2, RAD = Math.PI / 180;
/** The world from the top down, ten degrees to a letter, starting at the date line. */
const WORLD = [
  "............####....................", "......#####.####...........###......", ".####.######.##....##.##############", ".#...########....#.###############..",
  ".....#######.....################...", "......#####......##..#########.#....", ".......##.......######.##.#####.....", "........#.......#######..#.##.#.....",
  "..........###....######.....##......", "..........#####....###......#.#.##..", "..........#####....###.........##...", "...........###.....####......#####..",
  "...........##......##........#####..", "..........##....................#..#", "..........##........................", "....................................", ".....#.###..##################.###..", "####################################",
];
const land = (i: number, j: number) => (WORLD[Math.max(0, Math.min(17, j))]![((i % 36) + 36) % 36] === "#" ? 1 : 0);
/** How much of it is land at a longitude and latitude in turns: over a half is dry, and a little under is shallow. */
function ground(u: number, v: number) {
  const wob = (s: number) => noise(u * 46 + s, v * 24 + s) - 0.5, x = u * 36 - 0.5 + wob(3) * 0.75, y = v * 18 - 0.5 + wob(40) * 0.75, i = Math.floor(x), j = Math.floor(y), a = smooth(0, 1, x - i), b = smooth(0, 1, y - j);
  return mix(mix(land(i, j), land(i + 1, j), a), mix(land(i, j + 1), land(i + 1, j + 1), a), b);
}
const SEA = 0x3f7f96, SHOAL = 0x86b4ac, DRY: readonly number[] = [0xeae6d8, 0xb8b48c, 0x86a068, 0xa8a45c, 0xd8b468, 0x6f9a56, 0xc89a58, 0x8fa060, 0xb8b48c, 0xeae6d8];
const country = (u: number, v: number): V3 => { const t = clamp(v * 9 + (noise(u * 22 + 9, v * 16) - 0.5) * 2.4, 0, 8.99), i = Math.floor(t), a = rgb(DRY[i]!), b = rgb(DRY[i + 1]!), f = 0.86 + noise(u * 60, v * 40) * 0.28; return [0, 1, 2].map((q) => mix(a[q]!, b[q]!, t - i) * f) as V3; };
const old = (u: number, v: number) => 0.84 + noise(u * 14 + 5, v * 9 + 2) * 0.26;

type Corner = { u: number; v: number; h: number };
/** Cuts a shape where the ground crosses `level`: what's over it, and what's left. */
function cut(p: Corner[], level: number): [Corner[], Corner[]] {
  const hi: Corner[] = [], lo: Corner[] = []; p.forEach((a, i) => { const b = p[(i + 1) % p.length]!; (a.h >= level ? hi : lo).push(a); if (a.h >= level !== b.h >= level) { const t = (level - a.h) / (b.h - a.h), m = { u: mix(a.u, b.u, t), v: mix(a.v, b.v, t), h: level }; hi.push(m); lo.push(m); } }); return [hi, lo];
}
interface Patch { p: Corner[]; tint: V3[]; sea: boolean }
let drawnUp: Patch[] | undefined;
/** The world with real coasts: every square of the grid is cut along the shore. `sea` is open water, which a map with something blue behind it can leave out. Worked out once, since the globes and the charts are all of one world. */
function atlas(): Patch[] {
  if (drawnUp) return drawnUp; const out: Patch[] = (drawnUp = []), nx = 40, ny = 20;
  const grid: Corner[] = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) grid.push({ u: i / nx, v: j / ny, h: ground(i === nx ? 0 : i / nx, j / ny) });
  const at = (i: number, j: number) => grid[j * (nx + 1) + i]!, blue = (c: Corner): V3 => rgb(SEA, old(c.u, c.v)), pale = (c: Corner): V3 => rgb(SHOAL, old(c.u, c.v)), dry = (c: Corner) => country(c.u, c.v), face = (p: Corner[], tint: (c: Corner) => V3) => out.push({ p, tint: p.map(tint), sea: tint === blue });
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    // as it's seen from outside, with north up
    const q = [at(i, j + 1), at(i + 1, j + 1), at(i + 1, j), at(i, j)], top = Math.max(...q.map((c) => c.h)), low = Math.min(...q.map((c) => c.h)); if (low >= 0.5) { face(q, dry); continue; } if (top < 0.3) { face(q, blue); continue; }
    for (const tri of [[q[0]!, q[1]!, q[2]!], [q[0]!, q[2]!, q[3]!]]) { const [hi, rest] = cut(tri, 0.5), [mid, lo] = cut(rest, 0.3); if (hi.length > 2) face(hi, dry); if (mid.length > 2) face(mid, pale); if (lo.length > 2) face(lo, blue); }
  }
  return out;
}
function face(g: Kit, s: SurfaceId, pts: V3[], n: V3[], cols: V3[], uv: V2[]) {
  const l = fan(pts, n[0]!), m = pts.length; let dented = false; for (let i = 1; i + 1 < m; i++) if (turnOf(pts[l[0]!]!, pts[l[i]!]!, pts[l[i + 1]!]!, n[0]!) < 0) dented = true;
  // a sliver by a pole that no one corner sees all of is cut up round its middle
  if (dented && m > 3) { const mid = <T extends number[]>(a: T[]) => a[0]!.map((_, q) => a.reduce((t, v) => t + v[q]!, 0) / m) as T; for (let i = 0; i < m; i++) { const j = (i + 1) % m, of = <T extends number[]>(a: T[]) => [mid(a), a[i]!, a[j]!]; face(g, s, of(pts), of(n), of(cols), of(uv)); } return; }
  const b = batch(g, s), base = b.pos.length / 3, tile = surfaceOf(s).tile; for (const i of l) { const p = pts[i]!, q = n[i]!, t = uv[i]!; vertex(b, p[0], p[1], p[2], q[0], q[1], q[2], t[0] / tile, t[1] / tile, cols[i]!); } for (let i = 1; i + 1 < m; i++) b.idx.push(base, base + i, base + i + 1);
}

/** The world as a ball, its north leaning `tilt` toward +x of `yaw`. */
export function earth(g: Kit, p: V3, r: number, yaw: number, tilt: number) {
  const [cy, sy, ct, st] = [Math.cos(yaw), Math.sin(yaw), Math.cos(tilt), Math.sin(tilt)], dir = (c: Corner): V3 => { const a = -c.u * TAU, e = Math.PI / 2 - c.v * Math.PI, x = Math.cos(a) * Math.cos(e), y = Math.sin(e), z = Math.sin(a) * Math.cos(e), x1 = ct * x + st * y, y1 = -st * x + ct * y; return [cy * x1 + sy * z, y1, -sy * x1 + cy * z]; };
  const tight = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) <= 1e-5;
  for (const { p: q, tint } of atlas()) {
    const n: V3[] = [], pts: V3[] = [], cols: V3[] = [], uv: V2[] = [], all = q.map(dir);
    // all of a row's corners come together at a pole
    all.forEach((d, i) => { if (tight(d, all[(i + 1) % all.length]!)) return; n.push(d); pts.push([p[0] + d[0] * r, p[1] + d[1] * r, p[2] + d[2] * r]); cols.push(tint[i]!); uv.push([q[i]!.u * 4, q[i]!.v * 2]); }); if (n.length > 2) face(g, "paint", pts, n, cols, uv);
  }
}
/** The world flat, in a frame, with the folds it was carried home in. */
export function chart(g: Kit, f: Face, u: number, y: number, w: number, h: number) {
  const b = boardOn(g, f, u, y), at = (c: Corner): V2 => [(c.u - 0.5) * w, (0.5 - c.v) * h]; moulding(b, "enamel", 0, 0, w + 0.24, h + 0.24, 0.12, 0.07, BRASS); shape(b, "paint", rect(0, 0, w + 0.24, h + 0.24), 0.012, 0xd8c8a0); shape(b, "paint", rect(0, 0, w + 0.05, h + 0.05), 0.014, 0x5a4630); shape(b, "paint", rect(0, 0, w, h), 0.017, SEA);
  for (const { p: q, tint, sea } of atlas()) { if (sea) continue; const p = q.map(at); face(g, "paint", p.map(([x, z]) => on3(b, x, z, 0.022)), p.map(() => b.n), tint, p); }
  for (let i = 1; i < 6; i++) shape(b, "paint", rect((i / 6 - 0.5) * w, 0, 0.006, h), 0.026, i % 2 ? 0x54707a : 0xb0a888); for (const v of [0.26, 0.5, 0.74]) shape(b, "paint", rect(0, (0.5 - v) * h, w, v === 0.5 ? 0.009 : 0.005), 0.027, v === 0.5 ? 0xb04a34 : 0x54707a);
}

/** A ball with rounded shading, painted by direction. */
export function orb(g: Kit, s: SurfaceId, p: V3, r: number, tint: (d: V3) => V3, n = 40, rows = 22) {
  const b = batch(g, s), base = b.pos.length / 3, tile = surfaceOf(s).tile; for (let j = 0; j <= rows; j++) for (let i = 0; i <= n; i++) { const e = -Math.PI / 2 + (j / rows) * Math.PI, a = -((i % n) / n) * TAU, d: V3 = [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)]; b.pos.push(p[0] + d[0] * r, p[1] + d[1] * r, p[2] + d[2] * r); b.nor.push(...d); b.uv.push(((i / n) * TAU * r) / tile, (e * r) / tile); b.col.push(...tint(d)); }
  for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) { const q = base + j * (n + 1) + i, u = q + n + 1; if (j) b.idx.push(q, q + 1, u + 1); if (j < rows - 1) b.idx.push(q, u + 1, u); }
}
const lerp3 = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
/** Bands of cloud that wander, with a storm or two in them. */
const clouds = (cols: readonly number[], wild: number, storm?: { at: V3; r: number; tint: number }) => (d: V3): V3 => { const w = (noise(d[0] * 3 + 9, d[2] * 3 + d[1] * 5 + 9) - 0.5) * wild, t = ((d[1] + 1 + w) / 2) * cols.length * 1.9, i = Math.floor(t), c = lerp3(rgb(cols[((i % cols.length) + cols.length) % cols.length]!), rgb(cols[(((i + 1) % cols.length) + cols.length) % cols.length]!), smooth(0.55, 0.95, t - i)); if (!storm) return c; const q = unit(storm.at), k = Math.hypot(d[0] - q[0], (d[1] - q[1]) * 1.9, d[2] - q[2]) / storm.r; return lerp3(rgb(storm.tint, k < 0.55 ? 0.8 : 1), c, smooth(0.75, 1.15, k)); };
/** What each planet is painted with, in the order they stand. */
export const PLANETS = [
  clouds([0xd8a070, 0xf0d8b0, 0xb87848, 0xe8c090], 0.16, { at: [0.35, -0.42, -0.2], r: 0.42, tint: 0xb04a30 }),
  (d: V3): V3 => { const q = noise(d[0] * 2.2 + 20, d[2] * 2.2 + d[1] * 1.7 + 20) * 0.65 + noise(d[0] * 6 + 3, d[2] * 6 + d[1] * 5) * 0.35, ice = smooth(0.8, 0.88, Math.abs(d[1]) + (q - 0.5) * 0.3); return lerp3(lerp3(rgb(0x2f6a9c, 0.8 + q * 0.5), lerp3(rgb(0x5f9a58), rgb(0xb8a468), smooth(0.56, 0.7, q)), smooth(0.49, 0.54, q)), rgb(0xeef2f2), ice); },
  (d: V3): V3 => { const q = noise(d[0] * 2.6 + 50, d[2] * 2.6 + d[1] * 3 + 50), spots = [0, 1, 2, 3, 4, 5, 6].reduce((m, i) => { const a = i * 2.4, e = Math.sin(i * 1.9) * 0.7, c = [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)] as const, r = 0.13 + hash(i, 4) * 0.16, k = Math.hypot(d[0] - c[0], d[1] - c[1], d[2] - c[2]) / r; return k < 0.8 ? 0.62 : k < 1.15 ? Math.max(m, 1.2) : m; }, 1); return lerp3(lerp3(rgb(0xd06a40, spots), rgb(0x8a3c28, spots), smooth(0.5, 0.68, q)), rgb(0xf0e0d0), smooth(0.9, 0.95, Math.abs(d[1]) + (q - 0.5) * 0.1)); },
  clouds([0xe0c890, 0xf0dca8, 0xd0b070, 0xecd8a0], 0.05),
] as const;
/** The rings of the last one: three, with the dark between them, both sides painted. */
export function rings(g: Kit, p: V3) {
  const N = 44, tip = 0.3; for (const [r0, r1, tint] of [[1.0, 1.09, 0x9a805c], [1.095, 1.2, 0xe4cc98], [1.22, 1.29, 0xb89a68]] as const) for (let i = 0; i < N; i++) { const P = (t: number, r: number): V3 => { const a = (t / N) * TAU; return [p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r * tip, p[2] + Math.sin(a) * r]; }, q = [P(i, r0), P(i, r1), P(i + 1, r1), P(i + 1, r0)], n = unit([0, 1, -tip]); g.poly("paint", [...q].reverse(), n, q.map((v): V2 => [v[0], v[2]]), tint, false, false); g.poly("paint", q, [0, -n[1], -n[2]], q.map((v): V2 => [v[0], v[2]]), tint, false, false); }
}
/** The world on its stand: a horizon of oak, a brass meridian it turns in, and pins at the poles. */
export function standing(g: Kit, p: V3, r: number) {
  const yaw = -Math.atan2(0.92, 0.39), tilt = 23.4 * RAD, R = r + 0.09, side: V3 = [Math.sin(yaw), 0, Math.cos(yaw)], flat: V3 = [Math.cos(yaw), 0, -Math.sin(yaw)];
  // it spins on its own two pins
  machine(g, 6, [spins(p, [flat[0] * Math.sin(tilt), Math.cos(tilt), flat[2] * Math.sin(tilt)], 3, () => earth(g, p, r, yaw, tilt))], { cue: null });
  hoopBar(g, "wood", (t) => [p[0] + Math.cos(t) * R, p[1], p[2] + Math.sin(t) * R], (t) => [Math.cos(t), 0, Math.sin(t)], () => [0, 1, 0], 0.13, 0.05, 44, OAK); roundBar(g, "enamel", p[0], p[1] + 0.026, p[2], R - 0.045, 0.008, BRASS, 0, TAU, 4);
  const out = (t: number): V3 => [flat[0] * Math.cos(t), Math.sin(t), flat[2] * Math.cos(t)]; hoopBar(g, "enamel", (t) => { const d = out(t); return [p[0] + d[0] * (R - 0.02), p[1] + d[1] * (R - 0.02), p[2] + d[2] * (R - 0.02)]; }, () => side, out, 0.045, 0.028, 48, BRASS);
  for (const e of [-1, 1]) { const d: V3 = [flat[0] * Math.sin(tilt) * e, Math.cos(tilt) * e, flat[2] * Math.sin(tilt) * e]; lathe(g, "enamel", [p[0] + d[0] * (r - 0.01), p[1] + d[1] * (r - 0.01), p[2] + d[2] * (r - 0.01)], [[0.035, 0], [0.02, 0.05], [0.026, 0.09], [0, 0.12]], { seg: 8, yaw, roll: -tilt + (e < 0 ? Math.PI : 0), tint: BRASS }); }
}

// ---------------------------------------------------------------- the sky on the inside of the dome

/** A few that people know, in degrees round and up from the first star, with the lines that join them. */
const SIGNS: { at: V2; s: number; stars: V2[]; lines: V2[] }[] = [
  { at: [20, 46], s: 1.5, stars: [[0, 0], [5, 1.6], [9, 1], [13, 0.4], [14, -4], [20, -4.6], [20.6, 0.6]], lines: [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]] },
  { at: [112, 35], s: 1.5, stars: [[0, 14], [9, 12.5], [3, 7], [4.8, 6.4], [6.6, 5.8], [0.6, 0], [9.6, -1], [4.6, 17]], lines: [[0, 2], [1, 4], [2, 3], [3, 4], [2, 5], [4, 6], [0, 7], [1, 7], [0, 1]] },
  { at: [196, 44], s: 1.6, stars: [[0, 0], [4, 5], [8, 1], [12, 5.4], [16, 1.6]], lines: [[0, 1], [1, 2], [2, 3], [3, 4]] },
  { at: [286, 34], s: 1.5, stars: [[6, 18], [6, 11], [6, 5], [6, 0], [0, 12], [12, 9.6], [-4, 13.6], [16.5, 7.6]], lines: [[0, 1], [1, 2], [2, 3], [4, 1], [1, 5], [4, 6], [5, 7]] },
];
/** The dome as you see it from below: a true curve, painted at dusk near the rim and at night by the eye. `holes` says which panels of the solid one are windows. */
export function firmament(g: Kit, o: { r: number; base: number; squash: number; n: number; v: number; top: number; hole: (i: number, j: number) => boolean }) {
  const M = 2, N = o.n * M, V = o.v * M, off = 5.625 * RAD, S = (az: number, el: number, r = o.r): V3 => [Math.cos(az) * Math.cos(el) * r, o.base + Math.sin(el) * r * o.squash, Math.sin(az) * Math.cos(el) * r], A = (i: number) => (i / N) * TAU + off, E = (j: number) => (j / V) * o.top * RAD, inward = (az: number, el: number): V3 => unit([-Math.cos(az) * Math.cos(el), -Math.sin(el) / o.squash, -Math.sin(az) * Math.cos(el)]);
  const dusk = [0x86c0b8, 0x6fb4b8, 0x54a0ae, 0x3f889e, 0x32708c, 0x285a78, 0x204868, 0x1a3a5a].map((c) => rgb(c)), sky = (i: number, j: number): V3 => {
    const az = A(i % N), el = E(j), t = clamp((j / V) * 7.99, 0, 7), q = Math.floor(t), c = lerp3(dusk[q]!, dusk[Math.min(7, q + 1)]!, t - q), x = Math.cos(az) * (90 - el / RAD), z = Math.sin(az) * (90 - el / RAD), haze = smooth(0.35, 0.8, noise(x * 0.07 + 30, z * 0.07 + 30)), way = Math.exp(-(((x * 0.5 + z * 0.87) / 11) ** 2)) * (0.35 + 0.65 * noise(x * 0.13 + 70, z * 0.13 + 70)), damp = smooth(0.6, 0.85, noise(az * 5 + 11, el * 9)) * (1 - j / V) * 0.35;
    return [c[0] * (0.82 + haze * 0.36 - damp * 0.3) + way * 0.16, c[1] * (0.82 + haze * 0.36 - damp * 0.5) + way * 0.2, c[2] * (0.82 + haze * 0.36 - damp * 0.7) + way * 0.2];
  };
  const b = batch(g, "paint"), base = b.pos.length / 3, tile = surfaceOf("paint").tile; for (let j = 0; j <= V; j++) for (let i = 0; i <= N; i++) { const az = A(i), el = E(j); b.pos.push(...S(az, el)); b.nor.push(...inward(az, el)); b.uv.push((az * o.r * Math.cos(el * 0.7)) / tile, (el * o.r) / tile); b.col.push(...sky(i, j)); }
  for (let j = 0; j < V; j++) for (let i = 0; i < N; i++) { if (o.hole(Math.floor(i / M), Math.floor(j / M))) continue; const q = base + j * (N + 1) + i, u = q + N + 1; b.idx.push(q, u + 1, u, q, q + 1, u + 1); }
  // the thickness of the wall, round every window
  for (let j = 0; j < o.v; j++) for (let i = 0; i < o.n; i++) if (o.hole(i, j)) { const [a0, a1, e0, e1] = [A(i * M), A((i + 1) * M), E(j * M), E((j + 1) * M)], c = [[a0, e0], [a1, e0], [a1, e1], [a0, e1]] as const, m = S((a0 + a1) / 2, (e0 + e1) / 2); for (let q = 0; q < 4; q++) { const [p0, p1] = [c[q]!, c[(q + 1) % 4]!], pts = [S(...p0), S(...p1), S(p1[0], p1[1], o.r + 0.35), S(p0[0], p0[1], o.r + 0.35)], e = pts[1]!.map((v, k) => v - pts[0]![k]!) as V3, w = pts[3]!.map((v, k) => v - pts[0]![k]!) as V3; let n = unit([e[1] * w[2] - e[2] * w[1], e[2] * w[0] - e[0] * w[2], e[0] * w[1] - e[1] * w[0]]); const flip = n[0] * (m[0] - pts[0]![0]) + n[1] * (m[1] - pts[0]![1]) + n[2] * (m[2] - pts[0]![2]) < 0; if (flip) { pts.reverse(); n = [-n[0], -n[1], -n[2]]; } g.poly("paint", pts, n, pts.map((v): V2 => [v[0] + v[2], v[1]]), 0xe8dcc0, false, false); } }
  // ribs up, and three rings round
  const gilt = 0xe0b868, rib = (P: (t: number) => V3, along: (t: number) => V3, deep: (t: number) => V3, w: number, h: number, n: number, a0: number, a1: number) => hoopBar(g, "enamel", P, along, deep, w, h, n, gilt, a0, a1, false);
  for (let i = 0; i < o.n; i += 2) { const az = A(i * M); rib((e) => S(az, e, o.r - 0.05), () => [-Math.sin(az), 0, Math.cos(az)], (e) => inward(az, e), 0.17, 0.14, 14, 0, o.top * RAD); }
  for (const j of [1, 2, 5]) { const el = E(j * M); rib((a) => S(a, el, o.r - 0.04), (a) => { const n = inward(a, el); return unit([-Math.sin(a) * 0 + n[1] * -Math.cos(a), Math.hypot(n[0], n[2]), n[1] * -Math.sin(a)]); }, (a) => inward(a, el), 0.12, 0.1, N, 0, TAU); }
  // stars: gilt, and some of it has come off
  const star = (az: number, el: number, size: number, points: number, turn: number, tint: number) => { const c = S(az, el, o.r - 0.03), n = inward(az, el), x: V3 = [-Math.sin(az), 0, Math.cos(az)], y: V3 = [n[1] * x[2] - n[2] * x[1], n[2] * x[0] - n[0] * x[2], n[0] * x[1] - n[1] * x[0]], P = (i: number): V3 => { const a = turn + (i / (points * 2)) * TAU, r = i % 2 ? size * 0.4 : size; return [0, 1, 2].map((q) => c[q]! + x[q]! * Math.cos(a) * r + y[q]! * Math.sin(a) * r) as V3; }; for (let i = 0; i < points; i++) { const q = [c, P(i * 2 - 1), P(i * 2), P(i * 2 + 1)], u = [q[1]![0] - q[0]![0], q[1]![1] - q[0]![1], q[1]![2] - q[0]![2]] as const, v = [q[2]![0] - q[0]![0], q[2]![1] - q[0]![1], q[2]![2] - q[0]![2]] as const, way = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2]; if (way < 0) q.reverse(); g.poly("enamel", q, n, q.map((p): V2 => [p[0], p[2]]), tint, false, false); } };
  for (let i = 0; i < 150; i++) { const az = hash(i, 1) * TAU, el = Math.asin(mix(0.04, 0.95, hash(i, 2))), panel = Math.floor(((((az - off) / TAU) % 1) + 1) % 1 * o.n), row = Math.floor((el / RAD / o.top) * o.v); if (row >= o.v || o.hole(panel, row)) continue; star(az, el, 0.045 + hash(i, 3) ** 3 * 0.09, hash(i, 5) < 0.6 ? 2 : 4, hash(i, 4) * 3, hash(i, 6) < 0.2 ? 0x9ab0a8 : 0xf4e0a0); }
  for (const c of SIGNS) { const at = (q: V2): V2 => [(c.at[0] + (q[0] * c.s) / Math.cos((c.at[1] + q[1]) * RAD)) * RAD, (c.at[1] + q[1] * c.s * 0.8) * RAD]; for (const q of c.stars) star(...at(q), 0.17, 5, 0.3, 0xf8e6a8); for (const [i, j] of c.lines) { const [p, q] = [at(c.stars[i]!), at(c.stars[j]!)], a = S(p[0], p[1], o.r - 0.04), d = S(q[0], q[1], o.r - 0.04), n = inward((p[0] + q[0]) / 2, (p[1] + q[1]) / 2), l = unit([d[0] - a[0], d[1] - a[1], d[2] - a[2]]), w: V3 = [l[1] * n[2] - l[2] * n[1], l[2] * n[0] - l[0] * n[2], l[0] * n[1] - l[1] * n[0]], m = S((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, o.r - 0.03), T = 0.018; for (const [e, f] of [[a, m], [m, d]] as const) { const s = [e, f, f, e].map((v, k) => v.map((x, z) => x + w[z]! * (k < 2 ? T : -T)) as V3); const u = [s[1]![0] - s[0]![0], s[1]![1] - s[0]![1], s[1]![2] - s[0]![2]] as const, v = [s[3]![0] - s[0]![0], s[3]![1] - s[0]![1], s[3]![2] - s[0]![2]] as const; if ((u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2] < 0) s.reverse(); g.poly("enamel", s, n, s.map((x): V2 => [x[0], x[2]]), 0xd8bc78, false, false); } } }
}
