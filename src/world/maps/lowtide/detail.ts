import type { Kit } from "../../kit";
import { MARKS, MARK_SHEET, type MarkId } from "../../marks";
import { flat } from "../../shapes";
import { paint, type V2, type V3 } from "../../parts/forms";
import { lathe as spun, near, own, pare, stain, turned, under, type Luck } from "../../parts/hand";
import { add, cross, hash, limb, mix, noise, rgb, skin, smooth, stick, unit } from "../../parts/mesh";
import { write } from "../../parts/odds";
import { bow } from "../../parts/round";

/*
 * What you see from two metres off on Low Tide. All of it is only drawn: hand these the kit that `seen` or `instead` gives you.
 */
const UP: V3 = [0, 1, 0], TAU = Math.PI * 2, OLD = 0x5c2e18, SOOT = 0x2a2520;
const plain = { solid: false, bevel: 0 } as const;
/** `lathe`, with the texture laid in metres round and up, as these are wide enough to show it stretched. */
const lathe: typeof spun = (g, s, at, line, o) => { const from = g.batches.get(s)?.uv.length ?? 0, round = Math.max(1, Math.round(Math.max(...line.map((q) => q[0])) * TAU)); spun(g, s, at, line, o); const uv = g.batches.get(s)!.uv; for (let i = from; i < uv.length; i += 2) { uv[i] = uv[i]! * round; uv[i + 1] = uv[i + 1]! / 2; } };

// ---------------------------------------------------------------- stains and paint

/** Something off the sheet of stains, laid anywhere: its middle, which way its right and its top go, and how big. 2 triangles. */
export function smudge(g: Kit, id: MarkId, c: V3, right: V3, up: V3, wide: number, high: number, tint: number, strength = 1) {
  const [x, y, w, h] = MARKS[id], e = 1.5, U = (t: number) => mix(x + e, x + w - e, t) / MARK_SHEET, V = (t: number) => 1 - mix(y + h - e, y + e, t) / MARK_SHEET, P = (a: number, b: number) => add(add(c, right, a * wide), up, b * high);
  g.poly("wear", [P(-0.5, -0.5), P(0.5, -0.5), P(0.5, 0.5), P(-0.5, 0.5)], cross(right, up), [[U(0), V(0)], [U(1), V(0)], [U(1), V(1)], [U(0), V(1)]], tint, false, false); const q = g.batches.get("wear")!; for (let i = 0; i < 4; i++) (q.fade ??= []).push(strength);
}
/** Paint or rubber along the ground from `z0` to `z1`, ragged down both sides. `much` says how strong it is so many metres along. */
export function streak(g: Kit, id: "coat" | "grime", at: (x: number, z: number) => V3, x: (z: number) => number, z0: number, z1: number, wide: number, tint: number, much: (t: number, z: number) => number) {
  const [, top, , h] = MARKS[id], n = Math.max(2, Math.ceil((z1 - z0) / 2)), out = 1 - (top + 3) / MARK_SHEET, mid = 1 - (top + h - 6) / MARK_SHEET, Z = (i: number) => mix(z0, z1, i / n);
  // `coat` is full to a hand's width of its edge, `grime` thins out all the way from the middle
  const rim = id === "coat" ? Math.min(0.09, wide / 5) : wide / 2, W = wide / 2;
  for (let i = 0; i < n; i++) for (const [u0, u1, v0, v1] of id === "coat" ? [[-W, rim - W, out, mid], [rim - W, W - rim, mid, mid], [W - rim, W, mid, out]] : [[-W, 0, out, mid], [0, W, mid, out]]) {
    const [a, b] = [Z(i), Z(i + 1)], pts: [number, number, number][] = [[u0!, a, v0!], [u0!, b, v0!], [u1!, b, v1!], [u1!, a, v1!]];
    g.poly("wear", pts.map(([u, z]) => at(x(z) + u, z)), UP, pts.map(([u, z, v]) => [z / 3 + (u > 0 ? 0.31 : 0), v]), tint, false, false); const q = g.batches.get("wear")!; for (const [, z] of pts) (q.fade ??= []).push(much((z - z0) / (z1 - z0), z));
  }
}
/** Flat on the ground: oil, soot, wet. */
export const spill = (g: Kit, c: V3, wide: number, turn: number, tint = SOOT, strength = 0.7) => smudge(g, "blotch", c, [Math.cos(turn), 0, Math.sin(turn)], [Math.sin(turn), 0, -Math.cos(turn)], wide, wide * 0.7, tint, strength);

/** A round rivet head on something that faces `n`. 5 triangles. */
export function rivet(g: Kit, p: V3, n: V3, r: number, tint: number) { const e = unit(cross(Math.abs(n[1]) > 0.9 ? [1, 0, 0] : UP, n)), f = cross(n, e), at = (i: number): V3 => add(add(p, e, Math.cos((i / 5) * TAU) * r), f, Math.sin((i / 5) * TAU) * r), tip = add(p, n, r * 0.7); for (let i = 0; i < 5; i++) { const a = at(i), b = at(i + 1), q = unit(add(add(unit(add(a, p, -1)), unit(add(b, p, -1))), n, 0.8)); g.poly("shipPaint", [a, b, tip], q, [[a[0], a[1]], [b[0], b[1]], [tip[0], tip[1]]], tint, false, false); } }
/** Bolts evenly from `a` to `b`. */
const row = (g: Kit, a: V3, b: V3, n: number, face: V3, r: number, tint: number) => { for (let i = 0; i < n; i++) rivet(g, [mix(a[0], b[0], i / (n - 1)), mix(a[1], b[1], i / (n - 1)), mix(a[2], b[2], i / (n - 1))], face, r, tint); };
/** A rod, open at both ends. */
export const rod = (g: Kit, s: "shipPaint" | "enamel" | "rust" | "cloth" | "rubber", pts: V3[], r: number, tint: number, seg = 6) => limb(g, s, pts, () => r, seg, { solid: false, soup: false, tint });
/** A ring lying square to `n`. */
export const ring = (g: Kit, s: "shipPaint" | "enamel" | "rust" | "cloth" | "rubber", c: V3, n: V3, R: number, r: number, tint: number, N = 12, seg = 4) => { const e = unit(cross(Math.abs(n[1]) > 0.9 ? [1, 0, 0] : UP, n)), f = cross(n, e); rod(g, s, Array.from({ length: N + 1 }, (_, i) => add(add(c, e, Math.cos((i / N) * TAU) * R), f, Math.sin((i / N) * TAU) * R)), r, tint, seg); };
/** A spoked wheel somebody turns by hand. */
function wheel(g: Kit, c: V3, n: V3, R: number, tint: number) { ring(g, "shipPaint", c, n, R, 0.02, tint, 12); const e = unit(cross(UP, n)), f = cross(n, e); for (const a of [0, Math.PI / 3, (Math.PI * 2) / 3]) { const d = add([Math.cos(a) * e[0], Math.cos(a) * e[1], Math.cos(a) * e[2]], f, Math.sin(a)); stick(g, "shipPaint", add(c, d, R), add(c, d, -R), 0.022, 0.022, tint); } }

// ---------------------------------------------------------------- the coast gun

const GUN = 0x74846a, DARK = 0x4a5648;
/** The gun house, its shield and its barrel. It points at -z, and stands on concrete at 0.12. */
export function gun(g: Kit, l: Luck, n: string) {
  lathe(g, "shipPaint", [0, 0, 0], [[1.5, 0.1], [1.5, 0.2], [1.3, 0.22], [1.2, 0.62], [1.36, 0.66], [1.36, 0.8], [0.9, 0.8]], { seg: 22, tint: 0x6a7a62 }); for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; rivet(g, [Math.cos(a) * 1.41, 0.2, Math.sin(a) * 1.41], UP, 0.045, 0x8a8478); }
  for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + 0.2, c = Math.cos(a), s = Math.sin(a); for (const e of [-1, 1]) { const o = 0.02 * e, P = (r: number, y: number): V3 => [c * r - s * o, y, s * r + c * o]; const f = [P(1.2, 0.2), P(1.42, 0.2), P(1.31, 0.64), P(1.18, 0.64)]; g.poly("shipPaint", e > 0 ? f.reverse() : f, [-s * e, 0, c * e], f.map((p): V2 => [p[0] + p[2], p[1]]), GUN, false, false); } }
  // the house: plates on an angle-iron frame, a door at the back, a hatch on top
  stain(g, () => g.box("shipPaint", 0, 0.8, 0.3, 2.3, 1.5, 1.9, { tint: GUN, bevel: 0.05 }), (p) => 0.82 + 0.3 * noise(p[0] * 2 + 7, p[2] * 2 + p[1]));
  for (const e of [-1, 1]) {
    const X = e * 1.152, N: V3 = [e, 0, 0]; for (const [y0, y1, z0, z1] of [[0.8, 0.9, -0.62, 1.22], [2.18, 2.28, -0.62, 1.22], [0.9, 2.18, -0.62, -0.52], [0.9, 2.18, 1.12, 1.22]] as const) g.slab("shipPaint", X - e * 0.02, X + e * 0.022, y0, y1, z0, z1, { ...plain, tint: 0x67765e });
    for (const y of [0.85, 2.23]) row(g, [X + e * 0.022, y, -0.57], [X + e * 0.022, y, 1.17], 8, N, 0.026, GUN); for (const z of [-0.57, 1.17]) row(g, [X + e * 0.022, 1.06, z], [X + e * 0.022, 2.02, z], 5, N, 0.026, GUN);
    // where the layer looks out, with a flap propped over it
    g.slab("pane", X - 0.01, X + 0.01, 1.72, 1.86, -0.3, 0.3, plain); g.box("shipPaint", X + e * 0.08, 1.88, 0, 0.18, 0.03, 0.72, { ...plain, roll: -e * 0.35, tint: GUN });
    const right: V3 = [0, 0, -e]; smudge(g, "streakA", [X + e * 0.01, 1.4, 0.05], right, UP, 0.7, 0.62, OLD, 0.75); smudge(g, "streakC", [X + e * 0.01, 1.62, 0.8], right, UP, 0.5, 1.1, OLD, 0.6);
    write(g, n, [X + e * 0.008, 1.24, 0.76], right, UP, 0.42, 0xd8d0b8, { middle: true, l });
    // stays from the shield back to the house
    for (const y of [1.05, 2.12]) stick(g, "shipPaint", [e * 1.24, y + 0.06, -0.8], [e * 1.13, y, -0.2], 0.05, 0.05, DARK);
  }
  const B = 1.252; g.slab("shipPaint", -0.62, 0.42, 0.95, 2.12, B - 0.01, B + 0.035, { ...plain, tint: 0x7d8d72 }); for (const y of [1.15, 1.9]) g.slab("shipPaint", 0.36, 0.56, y - 0.04, y + 0.04, B, B + 0.06, { ...plain, tint: DARK }); wheel(g, [-0.42, 1.55, B + 0.1], [0, 0, 1], 0.12, 0xb8a878); row(g, [-0.98, 0.87, B], [0.98, 0.87, B], 9, [0, 0, 1], 0.026, GUN); row(g, [-0.98, 2.22, B], [0.98, 2.22, B], 9, [0, 0, 1], 0.026, GUN);
  smudge(g, "streakB", [-0.1, 1.45, B + 0.04], [1, 0, 0], UP, 0.8, 1, OLD, 0.7); smudge(g, "streakA", [0.8, 1.4, B + 0.004], [1, 0, 0], UP, 0.6, 1.2, OLD, 0.6); write(g, "PULL", [-0.1, 2.0, B + 0.04], [1, 0, 0], UP, 0.09, 0xd8d0b8, { middle: true, l }); for (const y of [1.1, 1.42, 1.74]) g.slab("enamel", 0.74, 1.04, y, y + 0.03, B, B + 0.09, { ...plain, tint: DARK });
  lathe(g, "shipPaint", [0.45, 2.3, 0.55], [[0.36, 0], [0.36, 0.06], [0.3, 0.1], [0, 0.13]], { seg: 14, tint: 0x7d8d72 }); g.box("shipPaint", 0.45, 2.42, 0.4, 0.2, 0.04, 0.04, { ...plain, tint: DARK }); lathe(g, "shipPaint", [-0.6, 2.3, 0.1], [[0.1, 0], [0.1, 0.22], [0.17, 0.24], [0.17, 0.32], [0, 0.36]], { seg: 9, tint: DARK });
  // the shield
  const S = turned([0, 0.8 + 0.95, -0.85], 0, -0.12), sp = (x: number, y: number, z: number) => S.put([x, y, z]), out = S.way([0, 0, -1]), top = S.way([0, 1, 0]); stain(g, () => g.box("shipPaint", 0, 0.8, -0.85, 2.7, 1.9, 0.14, { tint: GUN, bevel: 0.03, pitch: -0.12 }), (p) => 0.8 + 0.3 * noise(p[0] * 1.7, p[1] * 1.4 + 30));
  for (const e of [-1, 1]) { row(g, sp(e * 1.27, -0.86, -0.07), sp(e * 1.27, 0.86, -0.07), 9, out, 0.03, GUN); row(g, sp(e * 0.12, e * 0.87, -0.07), sp(-e * 1.1, e * 0.87, -0.07), 6, out, 0.03, GUN); row(g, sp(-e * 0.12, e * 0.87, -0.07), sp(e * 1.1, e * 0.87, -0.07), 6, out, 0.03, GUN);
    const q = [[-0.2, 0.42], [-0.2, 0.62], [0.2, 0.62], [0.2, 0.42]].map(([x, y]) => sp(e * 0.82 + x!, y!, -0.074)); flat(g, "pane", q, 0xffffff, false); stick(g, "shipPaint", sp(e * 0.82 - 0.26, 0.68, -0.13), sp(e * 0.82 + 0.26, 0.68, -0.13), 0.13, 0.03, DARK); smudge(g, "streakB", sp(e * 0.85, 0, -0.076), [-1, 0, 0], top, 0.7, 0.8, OLD, 0.8); }
  smudge(g, "streakA", sp(0.1, -0.55, -0.076), [-1, 0, 0], top, 0.8, 0.7, OLD, 0.8);
  // the barrel, from its collar to its mouth
  const P = -1.3597, at: V3 = [0, 1.7, -0.6]; lathe(g, "shipPaint", at, [[0.44, 0.18], [0.44, 0.36], [0.36, 0.44], [0.26, 0.46], [0.26, 1.78], [0.25, 1.86], [0.19, 1.9], [0.165, 5.2], [0.17, 5.4], [0.215, 5.52], [0.215, 5.68], [0.19, 5.727], [0.11, 5.727], [0.105, 5.5]], { seg: 14, pitch: P, tint: (u, j) => rgb(j > 11 ? 0x14120f : j < 3 ? DARK : 0x5a6658, 0.88 + 0.2 * hash(Math.round(u * 14), 3)) });
  { const m = turned(at, 0, P).put; flat(g, "rubber", Array.from({ length: 10 }, (_, i) => m([Math.cos((i / 10) * TAU) * 0.11, 5.55, -Math.sin((i / 10) * TAU) * 0.11])), 0x0c0b0a, false); for (const e of [-1, 1]) rod(g, "shipPaint", [m([e * 0.2, 0.4, 0.26]), m([e * 0.2, 1.5, 0.26])], 0.075, DARK, 7); }
}
/** The round wall the gun stands in, cast in bays, and the shells nobody fired. */
export function pit(g: Kit, l: Luck) {
  const half = Math.PI / 18, a0 = 0.62 - (13 / 18) * TAU - half, a1 = 0.62 + half, s = l(0, 60), worn = (a: number, y: number) => { const n = noise(a * 5 + s, y * 2), f = 0.82 + 0.3 * n - (y < 0.35 ? 0.16 : 0), h = (c: number, q = 1) => Math.round(Math.min(255, c * f * q)); return (h(216) << 16) | (h(208, y < 0.5 ? 1.02 : 1) << 8) | h(192, y < 0.5 ? 0.86 : 1); };
  bow(g, paint("concrete"), [0, 0, 0], [4.475, 5.025], [0.1, 1.05], [a0, a1], { side: half * 2, step: 0.42, tint: worn, bare: ["under"] });
  for (let i = 0; i <= 14; i += 2) { const a = a1 - i * half * 2, c = Math.cos(a), d = Math.sin(a); if (i && i < 14) { smudge(g, "crackB", [c * 5.0, 0.58, d * 5.0], [d, 0, -c], UP, 0.26, 0.95, SOOT, 0.9); smudge(g, "streakB", [c * 4.47, 0.6, d * 4.47], [-d, 0, c], UP, 0.7, 0.9, SOOT, 0.55); } }
  for (let i = 0; i < 4; i++) { const a = -2.05 - i * 0.075, p: V3 = [Math.cos(a) * 4.2, 0.12, Math.sin(a) * 4.2]; lathe(g, "paint", p, [[0.115, 0], [0.115, 0.4], [0.12, 0.42], [0.115, 0.46], [0.085, 0.62], [0, 0.78]], { seg: 9, tint: (_, j) => (j < 2 ? rgb(0xa8843c, 0.9) : j < 4 ? rgb(0x8a3024) : rgb(0x4a5648)) }); }
  spill(g, [1.9, 0.135, 1.2], 2.2, l(0, 6), SOOT, 0.5); spill(g, [-0.4, 0.135, -2.4], 2.6, l(0, 6), 0x5a4a34, 0.5);
}

// ---------------------------------------------------------------- cast concrete, tin and brick

/** One leg of a tetrapod, from its middle `a` out to `b`: thicker at the root, with a blunt end. */
export function leg(g: Kit, a: V3, b: V3, open: boolean) {
  const d = add(b, a, -1), L = Math.hypot(...d), o = { yaw: Math.atan2(d[0], d[2]), pitch: Math.acos(d[1] / L), seg: 9 };
  stain(g, () => lathe(g, "concrete", a, open ? [[0.3, 0], [0.24, L * 0.6], [0.22, L]] : [[0.3, 0], [0.24, L * 0.75], [0.225, L - 0.07], [0.16, L], [0, L]], { ...o, tint: 0xd0c8b8 }), (p) => { const t = 1 - smooth(0.05, 0.6, p[1] + noise(p[0] * 2, p[2] * 2) * 0.3), n = 0.88 + 0.2 * noise(p[0] * 1.3 + 9, p[1] * 1.6 + p[2]); return [n * (1 - 0.6 * t), n * (1 - 0.42 * t), n * (1 - 0.68 * t)]; });
}
/** The hangar's skin as a true curve, in sheets a man could carry, with its ribs. `W` and `H` are its half width and height, `D` its half length. */
export function vault(g: Kit, x: number, y: number, z: number, W: number, H: number, D: number, s: number) {
  const n = 24, m = 8, P = (i: number, off: number, q: number): V3 => { const a = (i / n) * Math.PI, w = W - 0.02 - off, h = H - 0.6 - 0.02 - off; return [x - Math.cos(a) * w, y + 0.6 + Math.sin(a) * h, z + q]; }, arc = Array.from({ length: n + 1 }, (_, i) => (i / n) * 9.4), Q = (j: number) => -D + (j / m) * D * 2;
  const sheet = (i: number, j: number): V3 => { const p = Math.floor(i / 4), r = hash(p + s, j + 3), f = 0.9 + 0.16 * hash(p * 7 + s, j); return r < 0.16 ? rgb(0xb8a89a, f) : r < 0.3 ? rgb(0xa8b8a8, f) : r < 0.36 ? rgb(0xccd0c0, f) : rgb(0xc0ccc0, f); };
  // the laps between sheets show as a line of dark every four strips, and rust gathers at the foot
  for (const inn of [false, true]) skin(g, "corrugated", Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => P(inn ? n - i : i, inn ? 0.07 : 0, Q(m - j)))).map((c) => c), { solid: false, soup: false, crease: 0.4, sharp: true, flip: false, tint: (i, j) => { const c = sheet(inn ? n - 1 - i : i, m - 1 - j), k = inn ? n - 1 - i : i, foot = k < 2 || k > n - 3 ? 0.8 : 1; return [c[0] * foot, c[1] * foot * (foot < 1 ? 0.9 : 1), c[2] * foot * (foot < 1 ? 0.82 : 1)]; }, uv: (i, j) => [Q(j), arc[i]!] });
  for (const e of [-1, 1]) for (let i = 0; i < n; i++) { const f = [P(i, 0, e * D), P(i + 1, 0, e * D), P(i + 1, 0.07, e * D), P(i, 0.07, e * D)]; if (e > 0) f.reverse(); g.poly("corrugated", f, [0, 0, e], f.map((p): V2 => [p[0], p[1]]), 0x9aa49a, false, false); }
  for (const e of [-1, 0, 1]) { const q = e * (D - 0.1); skin(g, "enamel", Array.from({ length: n + 1 }, (_, i) => [P(n - i, 0.07, q - 0.07), P(n - i, 0.2, q - 0.07), P(n - i, 0.2, q + 0.07), P(n - i, 0.07, q + 0.07)]), { solid: false, soup: false, crease: 0.4, tint: 0x5a6a60 }); }
  for (const i of [5, 9, 15, 19]) { const p = P(i, 0.11, 0); g.box("enamel", p[0], p[1] - 0.03, z, 0.06, 0.06, D * 2 - 0.3, { ...plain, tint: 0x5a6a60 }); }
  for (const e of [-1, 1]) { const c: V3 = [x, y + H - 0.4, z + e * 3.6]; g.slab("enamel", c[0] - 0.24, c[0] + 0.24, c[1] + 0.055, c[1] + 0.11, c[2] - 0.72, c[2] + 0.72, { ...plain, tint: 0xd8d4c4 }); for (const o of [-1, 1]) { g.box("enamel", c[0] + o * 0.24, c[1] - 0.02, c[2], 0.015, 0.12, 1.44, { ...plain, roll: o * 0.5, tint: 0xd8d4c4 }); stick(g, "enamel", [c[0], c[1] + 0.1, c[2] + o * 0.6], [c[0], c[1] + 0.33, c[2] + o * 0.6], 0.02, 0.02, 0x3a4048); } }
}
/** A plate and a collar where the posts of the landing outside go through the hangar's skin at `px`, and oil where planes stood. */
export function through(g: Kit, x: number, y: number, z: number, W: number, H: number, px: number, zs: number[], l: Luck) {
  const c = (px - x) / W, s = Math.sqrt(1 - c * c), h = y + 0.6 + s * (H - 0.6); for (const q of zs) { g.box("enamel", px, h - 0.05, q, 0.42, 0.05, 0.4, { ...plain, roll: -Math.atan2((H - 0.6) * c, W * s), tint: 0x5a5e58 }); g.box("enamel", px, y + 0.05, q, 0.34, 0.025, 0.34, { ...plain, tint: 0x5a5e58 }); }
  spill(g, [x + 0.6, y + 0.058, z - 3], 2.2, l(0, 6), SOOT, 0.75); spill(g, [x - 2.6, y + 0.058, z + 2.4], 1.6, l(0, 6), SOOT, 0.55); smudge(g, "grime", [x - 1.4, y + 0.058, z], [0, 0, 1], [1, 0, 0], 14, 0.6, SOOT, 0.5);
}
/** Bricks as they come from the works: ten courses on a pallet, a few gone from the top. `y` is the top of the pallet. */
export function bricks(g: Kit, y: number, l: Luck) {
  const W = 1.05, D = 0.86, H = 0.75, n = 10, h = H / n, reds = [0xb0583c, 0xa84c34, 0xbc6848, 0x94442f, 0xc07858], tint = () => near(l, l.pick(reds), 0.1); g.slab("concrete", -W / 2 + 0.012, W / 2 - 0.012, y, y + H - h + 0.003, -D / 2 + 0.012, D / 2 - 0.012, { ...plain, tint: 0x3a2018 });
  const side = (r: number, a: number, b: number, e: number, long: boolean, c: number) => { const y0 = y + r * h + 0.003, y1 = y + (r + 1) * h - 0.004, q = e * ((long ? D : W) / 2 - l(0, 0.008)), P = (u: number, v: number): V3 => (long ? [u, v, q] : [q, v, u]), f = [P(a, y0), P(b, y0), P(b, y1), P(a, y1)]; if (long ? e < 0 : e > 0) f.reverse(); g.poly("concrete", f, long ? [0, 0, e] : [e, 0, 0], f.map((p): V2 => [(long ? p[0] : p[2]) + r, p[1]]), c, false, false); };
  const gone = (i: number, j: number) => (i > 2 && j < 2) || (i === 4 && j === 2);
  for (let r = 0; r < n; r++) { const last = r === n - 1; for (const e of [-1, 1]) { for (let i = 0; i < 5; i++) if (!(last && gone(i, e > 0 ? 7 : 0))) side(r, -W / 2 + i * 0.21 + (i ? 0.003 : 0), -W / 2 + (i + 1) * 0.21 - (i < 4 ? 0.003 : 0), e, true, tint()); for (let j = 0; j < 8; j++) if (!(last && gone(e > 0 ? 4 : 0, j))) side(r, -D / 2 + j * 0.1075 + (j ? 0.003 : 0), -D / 2 + (j + 1) * 0.1075 - (j < 7 ? 0.003 : 0), e, false, tint()); } }
  for (let i = 0; i < 5; i++) for (let j = 0; j < 8; j++) { const x = -W / 2 + i * 0.21, z = -D / 2 + j * 0.1075, top = y + H - 0.004 - (gone(i, j) ? h - 0.009 : l(0, 0.004)); flat(g, "concrete", [[x + 0.003, top, z + 0.104], [x + 0.207, top, z + 0.104], [x + 0.207, top, z + 0.004], [x + 0.003, top, z + 0.004]], tint(), false); if (!gone(i, j) && (gone(i + 1, j) || gone(i, j - 1))) pare(g, () => g.slab("concrete", x + 0.004, x + 0.206, y + H - h, top - 0.001, z + 0.005, z + 0.103, { ...plain, tint: tint() }), (_a, b) => Math.abs(b) > 0.9); }
  for (const [x, z, a] of [[0.86, -0.42, 0.7], [0.79, -0.24, 1.9], [0.84, -0.36, 2.6]] as const) pare(g, () => g.box("concrete", x, y - 0.15 + (a > 2 ? 0.066 : 0), z, 0.21, 0.066, 0.1, { ...plain, yaw: a, tint: tint() }), under);
}
/** A round steel tank for fuel, made of plates, with a way up and a tap. */
export function fuelTank(g: Kit, l: Luck, x: number, y: number, z: number, r: number, H: number, tint: number, name: string) {
  const N = 22, bays = 3, s = l(0, 80), wash = (u: number, h: number): V3 => { const a = u * TAU, n = noise(Math.cos(a) * 2.2 + s, Math.sin(a) * 2.2 + h * 0.5 + 20), low = 1 - smooth(0, 0.7, h), f = 0.84 + 0.22 * n, w = Math.min(1, smooth(0.62, 0.85, n) * 0.5 + low * 0.65); return [f * mix(1, 0.72, w), f * mix(1, 0.42, w), f * mix(1, 0.26, w)]; }, c = rgb(tint), R = r - 0.03;
  for (let b = 0; b < bays; b++) { const y0 = (H * b) / bays, y1 = (H * (b + 1)) / bays, q = R - b * 0.008; lathe(g, "shipPaint", [x, y, z], [[q, y0], [q, (y0 + y1) / 2], [q, y1 - 0.05], [q + 0.02, y1 - 0.045], [q + 0.02, y1 - 0.005], [q - 0.008, y1]], { seg: N * 2, tint: (u, j) => { const w = wash(u, y0 + ([0, 0.5, 0.94, 0.95, 1, 1][j]! * H) / bays), d = j > 2 && j < 5 ? 0.78 : 1; return [c[0] * w[0] * d, c[1] * w[1] * d, c[2] * w[2] * d]; } }); }
  lathe(g, "shipPaint", [x, y, z], [[R - 0.05, H - 0.012], [r * 1.03, H], [r * 1.03, H + 0.07], [r * 0.99, H + 0.082], [0, H + 0.083]], { seg: N * 2, tint: (u, j) => { const w = wash(u + 0.4, j < 1 ? 1 : j); return [c[0] * w[0], c[1] * w[1], c[2] * w[2]]; } });
  lathe(g, "shipPaint", [x + r * 0.4, y + H + 0.08, z], [[0.3, 0], [0.3, 0.05], [0.25, 0.06], [0.25, 0.12], [0, 0.16]], { seg: 12, tint: 0x8a4434 });
  // the ladder, the tap and its drip, and what's in it
  const a = 2.5, e: V3 = [Math.cos(a), 0, Math.sin(a)], t: V3 = [-e[2], 0, e[0]], L = (v: number, h: number, o: number): V3 => add(add([x, y + h, z], e, r + o), t, v); for (const v of [-0.2, 0.2]) stick(g, "enamel", L(v, -0.2, 0.12), L(v, H + 0.5, 0.12), 0.04, 0.03, 0x4a5256); for (let h = 0.2; h < H + 0.3; h += 0.32) stick(g, "enamel", L(-0.2, h, 0.12), L(0.2, h, 0.12), 0.025, 0.025, 0x4a5256);
  const f = Math.PI / 2, tap: V3 = [x, y + 0.42, z + r]; rod(g, "shipPaint", [add(tap, [0, 0, -0.05]), add(tap, [0, 0, 0.2]), add(tap, [0, -0.06, 0.27]), add(tap, [0, -0.2, 0.28])], 0.045, 0x8a4434, 7); ring(g, "shipPaint", add(tap, [0, 0.13, 0.16]), UP, 0.09, 0.014, 0xb8342a, 9, 3); stick(g, "shipPaint", add(tap, [0, 0, 0.16]), add(tap, [0.001, 0.13, 0.16]), 0.025, 0.025, 0x3a4048);
  for (let i = 0; i < name.length; i++) { const step = 0.34 / r, q = f + (g.mirrored ? -1 : 1) * ((name.length - 1) / 2 - i) * step; write(g, name[i]!, [x + Math.cos(q) * (R + 0.024), y + H * 0.62, z + Math.sin(q) * (R + 0.024)], [Math.sin(q), 0, -Math.cos(q)], UP, 0.42, 0x3a4a52, { middle: true, l }); }
}
/** A windsock on its ring, worn thin at the end. `p` is the top of the mast. */
export function windsock(g: Kit, p: V3) {
  const R = turned(p, 0, 0, -Math.PI / 2 - 0.1), cols = [0xd8602c, 0xf4ece0, 0xd8602c, 0xf4ece0, 0xd8602c]; let r = 0.36; for (let i = 0; i < 5; i++) { const y = 0.12 + i * 0.5, q = r - 0.045, c = rgb(cols[i]!); lathe(g, "cloth", p, [[r, y], [(r + q) / 2 - 0.02, y + 0.25], [q, y + 0.5]], { seg: 12, roll: -Math.PI / 2 - 0.1 - i * 0.012, tint: (u, j) => { const f = (0.9 + 0.14 * hash(Math.round(u * 12), i)) * (i === 4 && j === 2 ? 0.72 : 1); return [c[0] * f, c[1] * f, c[2] * f]; }, dent: (u, j) => 1 - (0.05 + i * 0.025) * hash(Math.round(u * 12) * 3, i * 2 + j) }); r = q; }
  ring(g, "enamel", R.put([0, 0.12, 0]), R.way([0, 1, 0]), 0.36, 0.014, 0x4a5256, 14); for (const e of [0, 1, 2, 3]) stick(g, "enamel", [p[0] + 0.001, p[1], p[2]], R.put([Math.cos(e * 1.571) * 0.36, 0.12, Math.sin(e * 1.571) * 0.36]), 0.014, 0.014, 0x4a5256); lathe(g, "enamel", add(p, [0, -0.12, 0]), [[0.075, 0], [0.075, 0.2], [0.03, 0.26], [0, 0.26]], { seg: 8, tint: 0x4a5256 });
}

// ---------------------------------------------------------------- wood

/** A packing case with boards on every side you can see. Its foot is at 0. 150 triangles. */
export function packing(g: Kit, l: Luck, w: number, h: number, d: number, tint: number, words = "") {
  pare(g, () => g.box("woodLight", 0, 0.01, 0, w - 0.09, h - 0.06, d - 0.09, { ...plain, tint: 0x4a3626 }), (_x, y) => Math.abs(y) > 0.9);
  const n = Math.max(3, Math.round(h / 0.24)); for (const [ax, e] of [[0, 1], [0, -1], [1, 1], [1, -1]] as const) {
    const W = ax ? d : w, q = (ax ? w : d) / 2 - 0.028, P = (u: number, y: number, o: number): V3 => (ax ? [e * (q + o), y, u] : [u, y, e * (q + o)]), N: V3 = ax ? [e, 0, 0] : [0, 0, e], face = (u0: number, u1: number, y0: number, y1: number, o: number, c: number) => { const f = [P(u0, y0, o), P(u1, y0, o), P(u1, y1, o), P(u0, y1, o)]; if (ax ? e > 0 : e < 0) f.reverse(); g.poly("woodLight", f, N, f.map((p): V2 => [(ax ? p[2] : p[0]) + 0.13 * n, p[1]]), c, false, false); };
    for (let i = 0; i < n; i++) face(-W / 2 + 0.05, W / 2 - 0.05, (h * i) / n + 0.008, (h * (i + 1)) / n - 0.008, l(-0.012, 0), near(l, tint, 0.16));
    for (const s of [-1, 1]) { const u = s * (W / 2 - 0.07), c = near(l, tint, 0.1); g.box("woodLight", ...(ax ? [e * (q + 0.01), 0, u] : [u, 0, e * (q + 0.01)]) as V3, ax ? 0.036 : 0.13, h, ax ? 0.13 : 0.036, { ...plain, tint: c }); for (const y of [0.08, h - 0.08]) rivet(g, P(u, y, 0.029), N, 0.012, 0x6a625a); }
  }
  for (let i = 0; i < 5; i++) { const z0 = -d / 2 + (d * i) / 5 + 0.006, z1 = -d / 2 + (d * (i + 1)) / 5 - 0.006, y = h - l(0, 0.008); flat(g, "woodLight", [[-w / 2, y, z1], [w / 2, y, z1], [w / 2, y, z0], [-w / 2, y, z0]], near(l, tint, 0.16), false); }
  if (words) for (const e of [-1, 1]) write(g, words, [0, h * 0.55, e * (d / 2 - 0.02)], [e, 0, 0], UP, Math.min(0.22, (w * 1.1) / words.length), 0x2a2622, { middle: true, l });
}
/** The shut hut on the end of the pier: corner boards, hinges, a window nobody cleans. It's 3.2 by 3.8 and 2.4 high. */
export function shed(g: Kit, x0: number, x1: number, y: number, z0: number, z1: number, l: Luck) {
  const X = x0, trim = 0xd8d0bc, H = 2.4; for (const x of [x0, x1]) for (const z of [z0, z1]) g.box("siding", x, y, z, 0.16, H, 0.16, { ...plain, tint: trim }); for (const [a, b, c, d] of [[x0, x1, z0, z0], [x0, x1, z1, z1], [x1, x1, z0, z1]] as const) g.slab("siding", a - (a === b ? 0.03 : 0), b + (a === b ? 0.03 : 0), y, y + 0.14, c - (c === d ? 0.03 : 0), d + (c === d ? 0.03 : 0), { ...plain, tint: 0x7a7264 });
  const zc = 27.5; for (const e of [-1, 1]) g.slab("siding", X - 0.06, X, y, y + 2.12, zc + e * 0.62 - 0.07, zc + e * 0.62 + 0.07, { ...plain, tint: trim }); g.slab("siding", X - 0.07, X, y + 2.0, y + 2.14, zc - 0.74, zc + 0.74, { ...plain, tint: trim });
  g.slab("wood", X - 0.02, X, y, y + 2.02, zc - 0.56, zc + 0.56, { ...plain, tint: 0x3a3028 });
  for (let i = 0; i < 6; i++) { const u = zc - 0.55 + (i * 1.1) / 6; own(g, l, () => pare(g, () => g.slab("wood", X - 0.055, X, y + 0.03, y + 2, u + 0.005, u + 0.178, { ...plain, tint: 0x8a7458 }), (nx, ny) => nx > 0.9 || Math.abs(ny) > 0.9), 0.2); } for (const h of [0.35, 1.6]) { g.slab("wood", X - 0.085, X - 0.05, y + h, y + h + 0.13, zc - 0.52, zc + 0.52, { ...plain, tint: 0x75624a }); g.slab("rust", X - 0.1, X - 0.08, y + h + 0.04, y + h + 0.09, zc + 0.1, zc + 0.56, plain); }
  ring(g, "rust", [X - 0.1, y + 1.02, zc - 0.42], [1, 0, 0], 0.055, 0.012, 0xc8a890, 8, 3); g.box("shipPaint", X - 0.085, y + 1.12, zc - 0.42, 0.05, 0.09, 0.07, { ...plain, tint: 0xb89a4a });
  // the window on the seaward side, and a rod and a net left against the wall
  const c = (x0 + x1) / 2, w = 0.55; g.slab("pane", c - w, c + w, y + 1, y + 1.75, z1, z1 + 0.012, plain); for (const [a, b, p, q] of [[-w - 0.08, w + 0.08, 0.92, 1.01], [-w - 0.08, w + 0.08, 1.74, 1.83], [-w - 0.08, -w, 1, 1.75], [w, w + 0.08, 1, 1.75], [-0.02, 0.02, 1, 1.75], [-w, w, 1.36, 1.4]] as const) g.slab("siding", c + a, c + b, y + p, y + q, z1, z1 + 0.05, { ...plain, tint: trim }); smudge(g, "streakB", [c, y + 0.6, z1 + 0.012], [1, 0, 0], UP, 1.1, 0.6, SOOT, 0.7);
  write(g, "BACK SOON", [X - 0.095, y + 1.52, zc - 0.05], [0, 0, 1], UP, 0.085, 0xe8e0cc, { middle: true, l }); for (const [z, n] of [[z0, -1], [z1, 1]] as const) smudge(g, "grime", [c, y + 0.35, z + n * 0.034], [n, 0, 0], UP, x1 - x0, 0.7, SOOT, 0.6);
}
