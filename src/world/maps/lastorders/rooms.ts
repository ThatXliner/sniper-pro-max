/** What people leave about upstairs and stick to walls. All of it is drawn only, so it's flat to a wall or below the knee. */
import type { Kit } from "../../kit";
import { billCell, BILL_SHEET, type BillId } from "../../marks";
import { spot, yawOf, type Dir, type V2, type V3 } from "../../parts/forms";
import { blend, lathe, luck, near, type Luck } from "../../parts/hand";
import { loose } from "../../parts/loose";
import { mix, rgb } from "../../parts/mesh";
import { ashtray, bottleAt, drink, nuts } from "./bar";
import { chalk } from "./neon";
import { at, block, face, hose, on2, round, woven, type Spot } from "./small";

type Quad = [x0: number, x1: number, y0: number, y1: number, z: number];
const card = (g: Kit, s: Spot, [a, b, c, d, z]: Quad, tint: number | number[], lit = 1, part: "plain" | "gloss" | "matt" | "metal" = "plain") => face(g, [s.put([a, c, z]), s.put([b, c, z]), s.put([b, d, z]), s.put([a, d, z])], s.way([0, 0, 1]), tint, lit, part);
const flat = (g: Kit, s: Spot, x0: number, x1: number, z0: number, z1: number, y: number, tint: number | number[]) => face(g, [s.put([x0, y, z1]), s.put([x1, y, z1]), s.put([x1, y, z0]), s.put([x0, y, z0])], [0, 1, 0], tint, 1, "matt");
const wall = (g: Kit, side: Dir, plane: number, u: number, y: number, roll = 0) => on2(at(spot({ k: g, side, at: plane }, u, y, 0.004), yawOf(side)), [0, 0, 0], 0, 0, roll);
const INK = 0x24201e, PAPER = 0xeee6d2;

/** A rug with a border, a pattern down it and a fringe. Its layers are millimetres apart, and what's under a colour isn't drawn. */
function rug(g: Kit, x: number, y: number, z: number, w: number, d: number, yaw: number, [a, b, c]: readonly [number, number, number]) {
  const l = luck([x, y, z], 61), s = at([x, y, z], yaw), W = w / 2, D = d / 2, up: V3 = [0, 1, 0], lay = (pts: readonly V2[], h: number, t: number | number[]) => woven(g, pts.map(([p, q]) => s.put([p, h, q])), up, t), sheet = (i: number, h: number, t: number | number[]) => lay([[-W + i, D - i], [W - i, D - i], [W - i, -D + i], [-W + i, -D + i]], h, t);
  sheet(0, 0.006, [near(l, a, 0.1), a, near(l, a, 0.1), blend(a, 0, 0.15)]); sheet(0.07, 0.0075, b); sheet(0.11, 0.009, [a, near(l, a, 0.08), blend(a, 0, 0.12), near(l, a, 0.08)]);
  const across = Math.max(1, Math.round((d - 0.3) / 0.85)), n = Math.round((w - 0.2) / 0.46), R = (w - 0.26) / n / 2, V = (d - 0.26) / across / 2; for (let r = 0; r < across; r++) for (let i = 0; i < n; i++) { const m = (i - (n - 1) / 2) * R * 2, v = (r - (across - 1) / 2) * V * 2, gem = (k: number, h: number, t: number) => lay([[m - R * k, v], [m, v + V * k], [m + R * k, v], [m, v - V * k]], h, t), odd = (i + r) % 2; gem(0.94, 0.0105, odd ? c : b); gem(0.7, 0.012, odd ? b : a); gem(0.4, 0.0135, odd ? a : c); }
  for (const e of [-1, 1]) for (let i = 0; i < 18; i++) { const v = -D + ((i + 0.5) * d) / 18, o = e * (W + l(0.03, 0.055)), k = l(-0.012, 0.012); face(g, [s.put([e * W, 0.006, v - 0.014]), s.put([e * W, 0.006, v + 0.014]), s.put([o, 0.003, v + 0.004 + k]), s.put([o, 0.003, v - 0.004 + k])], up, 0xb8a888, 1, "matt"); }
}
/** A cushion that has been sat on. */
export function cushion(g: Kit, p: V3, tint: number, l: Luck) { lathe(g, "cloth", p, [[0.19, 0], [0.235, 0.038], [0.19, 0.086], [0, 0.078]], { seg: 11, yaw: l(0, 6), tint: (_, j) => rgb(j === 1 ? blend(tint, 0xffffff, 0.25) : j > 2 ? blend(tint, 0, 0.35) : tint) }); }
/** A pair of shoes, one never quite beside the other. */
function shoes(g: Kit, x: number, y: number, z: number, yaw: number, tint: number, l: Luck) {
  const R: [z: number, wide: number, high: number][] = [[-0.138, 0.02, 0.05], [-0.115, 0.032, 0.074], [-0.02, 0.035, 0.07], [0.075, 0.044, 0.045], [0.15, 0.022, 0.024]], sole = blend(tint, 0x100c0a, 0.55);
  for (const e of [-1, 1]) {
    const s = at([x + e * 0.058 * Math.cos(yaw), y, z - e * 0.058 * Math.sin(yaw)], yaw + l(-0.22, 0.22)), out = (p: V3) => s.way(p);
    for (let i = 0; i < R.length - 1; i++) { const [a, w, h] = R[i]!, [b, v, k] = R[i + 1]!, hole = i === 1; for (const d of [-1, 1]) { const n = out([d * 0.8, 0.55, i ? (i > 2 ? 0.4 : 0) : -0.6]), low = out([d, 0, 0]); face(g, [s.put([d * w, 0.014, a]), s.put([d * v, 0.014, b]), s.put([d * v * 0.7, k, b]), s.put([d * w * 0.7, h, a])], [low, low, n, n], tint, [0.7, 0.7, 1, 1], "gloss"); face(g, [s.put([d * (w + 0.004), 0, a]), s.put([d * (v + 0.004), 0, b]), s.put([d * (v + 0.004), 0.016, b]), s.put([d * (w + 0.004), 0.016, a])], low, sole, 0.8, "matt"); }
      // the top looks forward, not up: dust would settle on it and turn the inside of a shoe grey
      face(g, [s.put([-w * 0.7, h, a]), s.put([w * 0.7, h, a]), s.put([v * 0.7, k, b]), s.put([-v * 0.7, k, b])], out([0, 0.58, 0.81]), hole ? 0x120e0c : blend(tint, 0xffffff, 0.08), hole ? 0.35 : 1, hole ? "matt" : "gloss"); if (i === 2) for (const q of [0.25, 0.6]) block(g, s, 0, mix(h, k, q) - 0.002, mix(a, b, q), 0.042, 0.005, 0.008, 0xc8bca4, { part: "matt", skip: "y-x-x+z-" }); }
  }
}
/** A row of hooks with coats, and an umbrella on the last of them. */
function hooks(g: Kit, side: Dir, plane: number, u: number, y: number, tints: readonly number[]) {
  const s = wall(g, side, plane, u, y), l = luck(s.put([0, 0, 0]), 62), n = tints.length + 1, step = 0.41, W = (n * step) / 2; block(g, s, 0, 1.62, 0.012, W * 2, 0.09, 0.024, 0x5a3826, { part: "gloss", skip: "z-" });
  for (let i = 0; i < n; i++) {
    const x = -W + step * (i + 0.5); hose(g, "metal", [[x, 1.675, 0.02], [x, 1.66, 0.06], [x, 1.69, 0.085]].map((q) => s.put(q as V3)), 0.007, 4, 0xc8a868); if (i === tints.length) { hose(g, "gloss", [[x - 0.042, 1.655, 0.07], [x - 0.036, 1.685, 0.07], [x - 0.006, 1.702, 0.07], [x + 0.024, 1.685, 0.07], [x + 0.03, 1.655, 0.07], [x + 0.03, 1.58, 0.07]].map((q) => s.put(q as V3)), 0.011, 4, 0x6a3a20); const c = l.pick([0x26364a, 0x7a2a30]); for (const e of [0, 1]) round(g, "matt", s.put([x + 0.03, 0.84, 0.07]), [[0.006, 0], [0.036 - e * 0.004, 0.5], [0.012, 0.76]], { seg: 6, yaw: e * 0.45, tint: e ? blend(c, 0xffffff, 0.12) : c }); continue; }
    // hung by its loop, so the shoulders drop away and the front falls in folds
    const t = near(l, tints[i]!, 0.06), dark = blend(t, 0x0c0808, 0.5), h = l(0.82, 1.02), rows: [number, number, number][] = [[1.655, 0.045, 0.055], [1.585, 0.13, 0.085], [1.45, 0.15, 0.115], [1.02, 0.145, 0.12], [1.665 - h, 0.175, 0.15]], M = 8, P = rows.map(([v, w, d], r) => Array.from({ length: M + 1 }, (_, j): V3 => { const a = (j / M) * Math.PI, f = r > 1 ? (j % 2 ? 0.026 : -0.012) : 0; return [x - Math.cos(a) * w, v + (r === 4 ? l(-0.012, 0.012) : 0), 0.012 + Math.sin(a) * (d + f)]; }));
    for (let r = 0; r < 4; r++) for (let j = 0; j < M; j++) { const a = ((j + 0.5) / M) * Math.PI, c = r > 1 && j % 2 ? blend(t, 0, 0.12) : t; face(g, [P[r + 1]![j]!, P[r + 1]![j + 1]!, P[r]![j + 1]!, P[r]![j]!].map(s.put), s.way([-Math.cos(a) * 0.9, r ? 0.05 : 0.6, Math.sin(a) + 0.1]), [blend(c, 0, 0.18), blend(c, 0, 0.18), c, c], 1, "matt"); }
    for (const e of [-1, 1]) { const arm = [[e * 0.108, 1.56, 0.055], [e * 0.15, 1.42, 0.09], [e * 0.162, 1.22, 0.115], [e * 0.15, 1.0, 0.145]].map(([a, b, c]) => s.put([x + a!, b!, c!])); hose(g, "matt", arm, 0.04, 5, blend(t, 0, 0.08), { ends: true }); face(g, [[e * 0.003, 1.43, 0.152], [e * 0.066, 1.52, 0.138], [e * 0.078, 1.605, 0.098], [e * 0.03, 1.645, 0.09]].map(([a, b, c]) => s.put([x + a!, b!, c!])), s.way([e * 0.2, 0.3, 0.93]), blend(t, 0xffffff, 0.14), 1, "matt"); } for (let b = 0; b < 3; b++) { const q = on2(s, [x + 0.022, 1.36 - b * 0.16, 0.158 - b * 0.004]); face(g, [[-0.012, -0.012, 0], [0.012, -0.012, 0], [0.012, 0.012, 0], [-0.012, 0.012, 0]].map((p) => q.put(p as V3)), s.way([0, 0, 1]), dark, 1, "gloss"); }
  }
}
/** A bill for something that has already happened. The pictures are on a sheet of their own, which `tools/bills.ts` puts together. Two in five have a corner coming away. */
export function bill(g: Kit, s: Spot, id: BillId, l: Luck, w = 0.42) {
  const h = w * 1.4, W = w / 2, e = 1.5, [cx, cy, cw, ch] = billCell(id), q = l.one(2) ? l(0.05, 0.12) : 0, pts: V2[] = [[-W, 0], ...(q ? [[W - q, 0], [W, q]] as V2[] : [[W, 0]] as V2[]), [W, h], [-W, h]], n = s.way([0, 0, 1]);
  g.poly("bills", pts.map(([a, b]) => s.put([a, b, 0])), n, pts.map(([a, b]): V2 => [(cx + mix(e, cw - e, a / w + 0.5)) / BILL_SHEET, 1 - (cy + mix(ch - e, e, b / h)) / BILL_SHEET]), blend(0xffffff, 0x9a8468, l(0.1, 0.4)), false, false); const fade = (g.batches.get("bills")!.fade ??= []); for (const _ of pts) fade.push(1);
  if (q) face(g, [s.put([W, q, 0.004]), s.put([W - q, 0, 0.004]), s.put([W - q * 0.75, q * 0.8, 0.018])], s.way([0.4, -0.4, 0.8]), PAPER, 0.8);
}
/** Bills down a tunnel wall, some of them over others. */
export function bills(g: Kit, side: Dir, plane: number, us: readonly number[], ids: readonly BillId[]) { us.forEach((u, i) => { const l = luck([plane, i, u], 63), w = l(0.38, 0.5), s = wall(g, side, plane, u, l(1.05, 1.3), l(-0.05, 0.05)); if (l.one(2)) card(g, on2(s, [l(-0.14, 0.14), l(-0.12, 0.1), -0.0015], 0, 0, l(-0.08, 0.08)), [-w / 2, w / 2, 0, w * 1.35, 0], blend(l.pick([0xe0d6be, 0x8a9a98, 0xb08a50]), 0x4a3a30, 0.25)); bill(g, s, ids[i % ids.length]!, l, w); }); }
/** A calendar from the brewery, still on the month it stopped mattering. */
function calendar(g: Kit, side: Dir, plane: number, u: number, y: number) {
  const s = wall(g, side, plane, u, y, 0.03), l = luck([plane, y, u], 64); card(g, s, [-0.15, 0.15, 0, 0.46, 0.002], PAPER); card(g, s, [-0.14, 0.14, 0.23, 0.45, 0.003], [0x2c5a78, 0x2c5a78, 0xe88a50, 0xe88a50]); face(g, [[-0.14, 0.23, 0.0036], [0.14, 0.23, 0.0036], [0.06, 0.34, 0.0036], [0, 0.28, 0.0036], [-0.07, 0.38, 0.0036]].map((q) => s.put(q as V3)), s.way([0, 0, 1]), 0x1c3040);
  for (let i = 0; i < 31; i++) { const c = i % 7, r = Math.floor(i / 7), x = -0.114 + c * 0.038, v = 0.176 - r * 0.036; card(g, s, [x - 0.011, x + 0.011, v - 0.01, v + 0.01, 0.003], c > 4 ? 0xb8443a : 0x8c867c); if (i < 19 && i > 2) { const a = l(-0.004, 0.004); face(g, [[x - 0.015, v - 0.013 + a, 0.0036], [x - 0.011, v - 0.015 + a, 0.0036], [x + 0.015, v + 0.013, 0.0036], [x + 0.011, v + 0.015, 0.0036]].map((q) => s.put(q as V3)), s.way([0, 0, 1]), 0x2a50a0); } } hose(g, "metal", [[-0.03, 0.46, 0.003], [0, 0.49, 0.006], [0.03, 0.46, 0.003]].map((q) => s.put(q as V3)), 0.002, 4, 0x8a8a88); block(g, s, 0, 0.45, 0.002, 0.3, 0.016, 0.01, 0xa03a30, { part: "metal", skip: "z-" });
}
/** Pictures in frames, none of them level. They come down off their nails. */
function frames(g: Kit, side: Dir, plane: number, u: number, y: number, n: number) {
  const l = luck([plane, y, u], 65); for (let i = 0; i < n; i++) {
    const w = l(0.26, 0.4), h = l(0.28, 0.44), s = wall(g, side, plane, u + (i - (n - 1) / 2) * 0.5, y + l(-0.08, 0.08), l(-0.07, 0.07)), W = w / 2, wood = l.pick([0x8a6030, 0x2a2220, 0xb89048]), n0 = s.way([0, 0, 1]); loose(g, "card", (g) => { for (const [x, v, a, b] of [[0, 0, w, 0.03], [0, h - 0.03, w, 0.03], [-W + 0.015, 0.03, 0.03, h - 0.06], [W - 0.015, 0.03, 0.03, h - 0.06]] as const) block(g, s, x, v, 0.012, a, b, 0.024, wood, { part: "gloss", skip: "z-" }); card(g, s, [-W + 0.03, W - 0.03, 0.03, h - 0.03, 0.004], PAPER);
    const [a, b] = l.pick([[0xf0b070, 0x4a6a80], [0xa8c8d0, 0x4a6a48], [0xe8a0a0, 0x6a4a6a]] as const), m = 0.055, up = h * 0.45; card(g, s, [-W + m, W - m, up, h - m, 0.005], [blend(a, 0xffffff, 0.4), blend(a, 0xffffff, 0.4), a, a]); face(g, [[-W + m, m, 0.005], [W - m, m, 0.005], [W - m, up + 0.02, 0.0055], [W * 0.3, up + 0.05, 0.0055], [-W * 0.2, up + 0.01, 0.0055], [-W + m, up + 0.04, 0.0055]].map((q) => s.put(q as V3)), n0, [blend(b, 0, 0.4), blend(b, 0, 0.4), b, b, b, b]);
    if (l.one(2)) { const oval = (cx: number, cy: number, a: number, b: number, z: number, t: number, to = 6.283) => face(g, Array.from({ length: 10 }, (_, i): V3 => { const v = (to * i) / (to > 4 ? 10 : 9); return s.put([cx + Math.cos(v) * a, cy + Math.sin(v) * b, z]); }), n0, t); oval(0.008, m, 0.075, up - m + 0.02, 0.0062, INK, Math.PI); oval(0.008, up + 0.045, 0.026, 0.033, 0.0068, 0xd8a888); oval(0.008, up + 0.055, 0.03, 0.032, 0.0074, l.pick([0x2a1c18, 0x8a8078, 0x9a4a28]), Math.PI); } else card(g, s, [W * 0.2, W * 0.45, up, up + 0.09, 0.006], 0xe8dcc0);
  }); }
}
/** A dartboard, what's round it, and three darts from somebody who was aiming at the treble. */
function darts(g: Kit, side: Dir, plane: number, u: number, y: number) {
  const s = wall(g, side, plane, u, y), l = luck([plane, y, u], 66), N = 20, F = s.way([0, 0, 1]), R = 0.225; round(g, "matt", s.put([0, 0, 0.006]), [[0.34, 0], [0.34, 0.001], [0, 0.001]], { seg: 24, pitch: 0, tint: 0x1c1a1c }); const P = (a: number, r: number, z = 0.045): V3 => s.put([Math.sin(a) * r, Math.cos(a) * r, z]);
  const disc = (r: number, z: number, t: number, n = 20) => face(g, Array.from({ length: n }, (_, i) => P((-i / n) * 6.283, r, z)), F, t, 1, "matt"); disc(0.34, 0.004, 0x241c1a, 24); for (let i = 0; i < N; i++) { const a = ((i - 0.5) / N) * 6.283, b = ((i + 0.5) / N) * 6.283, o = i % 2; face(g, [P(a, R, 0.004), P(b, R, 0.004), P(b, R), P(a, R)], s.way([Math.sin(a), Math.cos(a), 0]), 0x141214, 1, "matt"); face(g, [P(a, 0.17), P(b, 0.17), P(b, R), P(a, R)], F, 0x161416, 1, "matt"); face(g, [P(0, 0), P(b, 0.17, 0.0455), P(a, 0.17, 0.0455)], F, o ? 0xd8c8a0 : 0x1e1c1e, 1, "matt"); for (const [p, q] of [[0.158, 0.17], [0.098, 0.108]] as const) face(g, [P(a, p, 0.0462), P(b, p, 0.0462), P(b, q, 0.0462), P(a, q, 0.0462)], F, o ? 0x2c7a48 : 0xb8302c, 1, "matt"); } disc(0.017, 0.0468, 0x2c7a48, 10); disc(0.008, 0.0474, 0xb8302c, 8);
  for (const [x, v] of [[0.02, 0.115], [-0.09, 0.07], [0.27, -0.12]] as const) { const q = on2(s, [x, v, x > 0.2 ? 0.006 : 0.046], l(-0.2, 0.2), l(-0.1, 0.2)), t = l.pick([0xd84a3a, 0x3a78b0]); hose(g, "metal", [q.put([0, 0, 0]), q.put([0, 0, 0.05]), q.put([0, 0, 0.1])], 0.0045, 5, 0xc8a868); for (const [a, b] of [[1, 0], [0, 1]] as const) for (const e of [1, -1]) face(g, [q.put([-a * 0.018, -b * 0.018, 0.1]), q.put([a * 0.018, b * 0.018, 0.1]), q.put([a * 0.018, b * 0.018, 0.14]), q.put([-a * 0.018, -b * 0.018, 0.14])], q.way([b * e, a * e, 0]), t); }
  const slate = on2(s, [0.56, -0.1, 0], 0, 0, -0.04); block(g, slate, 0, -0.17, 0.008, 0.26, 0.36, 0.016, 0x6a4228, { part: "gloss", skip: "z-" }); card(g, slate, [-0.115, 0.115, -0.155, 0.175, 0.017], 0x1c2220); ["501", "340", "299", "12"].forEach((t, i) => { chalk(g, t, 0.0, 0.11 - i * 0.075, 0.045, (a, b) => slate.put([a, b, 0.018]), F, 0xe8e4d8); if (i < 3) card(g, on2(slate, [0, 0.133 - i * 0.075, 0.0185], 0, 0, 0.08), [-0.05, 0.05, -0.002, 0.002, 0], 0xe8e4d8); });
}
/** A game of tiles on a low table, given up on in the middle of a hand, with four cushions round it. */
function tiles(g: Kit, x: number, y: number, z: number, yaw: number) {
  const s = at([x, y, z], yaw), l = luck([x, y, z], 67), T = 0.27; block(g, s, 0, T - 0.035, 0, 0.78, 0.035, 0.78, 0x6a3c22, { part: "gloss", skip: "" }); woven(g, [[-0.35, 0.35], [0.35, 0.35], [0.35, -0.35], [-0.35, -0.35]].map(([a, b]) => s.put([a!, T + 0.001, b!])), [0, 1, 0], 0x2a6a4c); for (const a of [-1, 1]) for (const b of [-1, 1]) block(g, s, a * 0.33, 0, b * 0.33, 0.055, T - 0.035, 0.055, 0x5a321e, { part: "gloss", skip: "y-y+", foot: 0.7 });
  const tile = (q: Spot, up: boolean) => { block(g, q, 0, 0, 0, 0.024, up ? 0.034 : 0.02, up ? 0.02 : 0.034, up ? 0x2f7a5a : 0xf0ead8, { part: "gloss", skip: up ? "y-z+x-x+" : "y-" }); if (up) card(g, q, [-0.012, 0.012, 0, 0.034, 0.0101], 0xf0ead8, 1, "gloss"); else if (l.one(2)) { const c = l.pick([0xb8302c, 0x2c5a8a, 0x2c7a48]); flat(g, q, -0.005, 0.005, -0.009, 0.009, 0.0206, c); } };
  for (let e = 0; e < 4; e++) { const q = on2(s, [0, T + 0.001, 0], (e * Math.PI) / 2); for (let i = 0; i < 13; i++) if (!l.one(9)) tile(on2(q, [-0.17 + i * 0.0262, 0, 0.29 + l(-0.003, 0.003)], Math.PI + l(-0.05, 0.05)), e !== 2); else tile(on2(q, [-0.17 + i * 0.0262, 0, 0.255], l(-0.6, 0.6)), false); const c = near(l, [0xb83c34, 0x2f6f7c, 0xd8a040, 0x6a4a7a][e]!, 0.08), p = q.put([l(-0.07, 0.07), -T, 0.66 + l(-0.04, 0.12)]); cushion(g, p, c, l); }
  for (let i = 0; i < 22; i++) tile(on2(s, [l(-0.15, 0.15), T + 0.001, l(-0.15, 0.15)], l(0, 6.28)), false); ashtray(g, on2(s, [0.3, T, 0.3]), l); drink(g, s.put([-0.3, T, 0.3]), l);
}
/** Newspapers left on a floor. */
function papers(g: Kit, x: number, y: number, z: number, n: number, spread: number) { const l = luck([x, y, z], 68); for (let i = 0; i < n; i++) { const s = at([x + l(-spread, spread), y + 0.002 + i * 0.0014, z + l(-spread, spread)], l(0, 6.28)), w = l(0.1, 0.19), d = w * 1.4; flat(g, s, -w, w, -d, d, 0, near(l, 0xd8d0bc, 0.1)); flat(g, s, -w * 0.85, w * 0.85, -d * 0.9, -d * 0.74, 0.0006, 0x3a3834); for (let r = 0; r < 5; r++) for (const e of [-1, 1]) flat(g, s, e * w * 0.45 - w * 0.36, e * w * 0.45 + w * 0.36, -d * 0.62 + r * d * 0.3, -d * 0.62 + r * d * 0.3 + d * (r === 1 && e > 0 ? 0.24 : 0.12), 0.0006, r === 1 && e > 0 ? 0x7a7670 : 0xa8a294); } }
/** Bottles that have been put down where somebody sat. */
function dead(g: Kit, y: number, ps: readonly V2[]) { ps.forEach(([x, z], i) => bottleAt(g, [x, y, z], i, 0.24)); }

/** Everything upstairs in the half we draw. `two` picks between our words and theirs. */
export function rooms(g: Kit, F: number, D: number, two: <T>(a: T, b: T) => T) {
  const y = F + 0.012, y2 = D + 0.012, l = luck([1, F, D], 69), red = two(0x8a2c28, 0x24506a), blue = two(0x2c5468, 0x7a3230), gold = 0xc89a48;
  // over the near bar: somebody's bedroom
  rug(g, -5.9, y, 8.2, 2.5, 1.5, 0.08, [red, 0xd8c090, blue]); hooks(g, "x-", -2.48, 7.55, F, [0x4a5a48, two(0x9a4a30, 0x3a5a7a), 0x2c2a30]); shoes(g, -2.75, y, 7.15, -1.5, 0x5a3420, l); shoes(g, -2.78, y, 7.85, -1.62, 0x26262c, l); calendar(g, "x+", -9.72, 9.68, F + 1.3); frames(g, "z+", 5.28, -7.25, F + 1.4, 2); papers(g, -4.6, y, 6.6, 3, 0.25); dead(g, y, [[-8.1, 7.4], [-7.95, 7.52]]);
  // over the corner bar: a home, and a game nobody has finished
  rug(g, -5.7, y, 17.9, 2.6, 2.6, 0.12, [blue, gold, red]); tiles(g, -5.7, y, 17.9, 0.12); hooks(g, "x-", -2.48, 18.7, F, [two(0x2f4a5c, 0x8a3a30), 0xa88a58]); shoes(g, -2.76, y, 18.55, -1.5, 0x7a4a2c, l); shoes(g, -2.74, y, 18.9, -1.7, 0xc8beb0, l); shoes(g, -2.76, y, 19.25, -1.56, 0x1e1e24, l); frames(g, "x+", -9.72, 15.2, F + 1.35, 2); frames(g, "z-", 20.32, -6.1, F + 1.62, 3);
  // the tall one: a tavern, and over it an office
  darts(g, "x+", 2.48, 7.65, F + 1.73); bill(g, wall(g, "z-", 11.32, 5.35, F + 1.55, 0.03), two("no-singing", "karaoke"), l, 0.46); frames(g, "z-", 11.32, 6.85, F + 1.65, 2); dead(g, y, [[2.75, 10.6], [2.72, 10.76], [2.9, 10.7]]); papers(g, 4.6, y, 9.9, 2, 0.2);
  rug(g, 5.3, y2, 8.1, 2.2, 1.4, -0.06, [0x3a4a44, 0xb8a888, 0x8a5a3c]); calendar(g, "x+", 2.48, 7.95, D + 1.35); papers(g, 4.2, y2, 6, 7, 0.55); frames(g, "z+", 4.78, 5.5, D + 1.4, 2); bill(g, wall(g, "z-", 11.32, 5.2, D + 1.25, -0.03), two("last-train", "no-train"), l);
  // the store over the end bar
  calendar(g, "z-", 20.32, 7.45, F + 1.35); bill(g, wall(g, "x+", 2.48, 15.8, F + 1.3, 0.04), two("count-twice", "count-dave"), l, 0.36); bill(g, wall(g, "z+", 13.68, 7.4, F + 1.3, -0.04), two("cat-no", "found-cat"), l, 0.4); papers(g, 6.1, y, 15.6, 5, 0.6); dead(g, y, [[4.7, 18.3], [4.86, 18.2]]); nuts(g, at([6.3, y, 17.6]), l);
}
