/** The close-up side of the pool hall: cubicles, columns, ladders, benches, and what stands about on the tiles. All of it is only drawn. What stops feet and bullets is still the plain shape in deepend.ts. */
import type { Kit } from "../../kit";
import type { V3 } from "../../parts/forms";
import { blend, lathe, luck, lump, near, seen, uneven, type Luck } from "../../parts/hand";
import { placed, rgb, skin } from "../../parts/mesh";
import { hung } from "../../parts/hung";
import { loose } from "../../parts/loose";
import { duck, write } from "../../parts/odds";
import { bit, cloth, disc, face, rod } from "./draw";

export const BRASS = 0xb8924c, STEEL = 0x8f979a, DARK = 0x24302c, WHITE = 0xf2f0e8, CREAM = 0xf4ead8, TEAK = 0xb07c50, MAHOGANY = 0x7a3c26;
const INK = 0x2a3230, PI = Math.PI;

/** A lever, a knob or a tap head: something small and round on a wall that looks along +z. */
const knob = (g: Kit, at: V3, r: number, tint: number, seg = 6) => lathe(g, "paint", at, [[r * 0.45, 0], [r * 0.45, r], [r, r * 1.6], [0, r * 2.2]], { seg, tint, pitch: PI / 2 });

/** A cubicle door of painted boards in a frame, looking along +z with its hinges on the left. */
function door(g: Kit, w: number, y0: number, y1: number, tint: number, no: number, l: Luck) {
  const h = w / 2; bit(g, "siding", [-h + 0.06, h - 0.06, y0 + 0.06, y1 - 0.05, -0.014, 0.014], near(l, WHITE, 0.06), "xXyY", { grain: "y", fine: 1.7, slide: no * 0.37 });
  for (const e of [-1, 1]) bit(g, "paint", [e < 0 ? -h : h - 0.1, e < 0 ? -h + 0.1 : h, y0, y1, -0.024, 0.028], tint, "yY", { slide: no * 0.2 });
  for (const [a, b] of [[y0, y0 + 0.17], [1.02, 1.15], [y1 - 0.11, y1]] as const) bit(g, "paint", [-h + 0.1, h - 0.1, a, b, -0.023, 0.026], tint, "xX", { slide: no * 0.3 });
  for (const y of [y0 + 0.06, y1 - 0.08]) bit(g, "paint", [-h, -h + 0.24, y, y + 0.04, 0.028, 0.035], INK, "xz");
  knob(g, [h - 0.05, 1.08, 0.028], 0.032, BRASS); bit(g, "paint", [h - 0.2, h - 0.12, 1.055, 1.115, 0.026, 0.034], l.one(3) ? 0xb8402c : 0xe8e4d8, "xyz");
  face(g, "paint", [[-0.09, 1.56, 0.03], [0.09, 1.56, 0.03], [0.09, 1.7, 0.03], [-0.09, 1.7, 0.03]], WHITE); write(g, String(no), [0, 1.63, 0.032], [1, 0, 0], [0, 1, 0], 0.09, INK, { middle: true });
}
/** A striped bathing costume, hung up by its straps on a wall behind it, looking toward -z. */
function costume(g: Kit, [x, y, z]: V3, tint: number) {
  const at = (u: number, v: number): V3 => [x - u, y - v, z - 0.012], wide = [0.15, 0.13, 0.12, 0.13, 0.15, 0.16, 0.17]; for (const e of [-1, 1]) cloth(g, [at(e * 0.09 - 0.02, 0.16), at(e * 0.09 + 0.02, 0.16), at(e * 0.05 + 0.02, 0), at(e * 0.05 - 0.02, 0)], tint);
  for (let i = 0; i < 6; i++) { const v = 0.16 + i * 0.075; cloth(g, [at(-wide[i + 1]!, v + 0.075), at(wide[i + 1]!, v + 0.075), at(wide[i]!, v), at(-wide[i]!, v)], i % 2 ? WHITE : tint); }
  for (const e of [-1, 1]) cloth(g, [at(e * 0.1 - 0.065, 0.74), at(e * 0.1 + 0.065, 0.74), at(e * 0.09 + 0.08, 0.61), at(e * 0.09 - 0.08, 0.61)], tint);
}
/** A towel over an edge that runs along x: down in front, across, and down behind. */
function towel(g: Kit, x: number, y: number, z: number, w: number, d: number, drop: readonly [number, number], tint: number, stripe: number) {
  const h = w / 2, [f, b] = drop; cloth(g, [[x + h, y - f, z - d], [x - h, y - f, z - d], [x - h, y, z - d], [x + h, y, z - d]], tint); cloth(g, [[x + h, y, z - d], [x - h, y, z - d], [x - h, y, z + d], [x + h, y, z + d]], tint); cloth(g, [[x + h, y, z + d], [x - h, y, z + d], [x - h, y - b, z + d], [x + h, y - b, z + d]], tint);
  for (const v of [0.06, 0.12]) cloth(g, [[x + h, y - f + v + 0.035, z - d - 0.003], [x - h, y - f + v + 0.035, z - d - 0.003], [x - h, y - f + v, z - d - 0.003], [x + h, y - f + v, z - d - 0.003]], stripe);
}
const shoe = (g: Kit, x: number, y: number, z: number, yaw: number, tint: number) => placed(g, [x, y, z], yaw, () => { lump(g, "paint", [0, 0.035, 0.05], [0.045, 0.045, 0.085], tint, { seg: 6, rows: 2 }); lathe(g, "paint", [0, 0.01, -0.05], [[0.04, 0], [0.042, 0.075], [0.03, 0.06], [0, 0.03]], { seg: 6, tint: (_, j) => (j > 1 ? [0.03, 0.02, 0.02] : rgb(tint)) }); });

/** The row of changing cubicles between `a` and `b`. Door `i` stands open when `open(i)` says so. */
export function cubicleRow(g: Kit, a: number, b: number, n: number, z0: number, z1: number, H: number, tint: number, open: (i: number) => boolean, first: number) {
  const w = (b - a) / n;
  for (let i = 0; i <= n; i++) { const x = a + w * i; bit(g, "siding", [x - 0.022, x + 0.022, 0.14, H, z0 + 0.04, z1], WHITE, "yzZ", { grain: "y", fine: 1.7, slide: i * 0.21 }); bit(g, "paint", [x - 0.05, x + 0.05, 0, H, z0 - 0.06, z0 + 0.04], tint, "yY", { slide: i * 0.13 }); bit(g, "paint", [x - 0.056, x + 0.056, 0, 0.09, z0 - 0.066, z0 + 0.046], DARK, "y"); }
  bit(g, "paint", [a - 0.05, b + 0.05, H, H + 0.13, z0 - 0.075, z0 + 0.05], tint, ""); bit(g, "paint", [a - 0.08, b + 0.08, H + 0.13, H + 0.165, z0 - 0.11, z0 + 0.08], tint, "");
  for (let i = 0; i < n; i++) {
    const x = a + w * (i + 0.5), l = luck([x, 0, z0], 7), no = first + i, h = w / 2 - 0.05, dw = w - 0.12;
    for (const [p, q] of [[z1 - 0.46, z1 - 0.25], [z1 - 0.23, z1 - 0.02]] as const) bit(g, "wood", [x - h, x + h, 0.44, 0.48, p, q], 0xd8a880, "xXZ", { grain: "x", slide: l(0, 3) });
    if (!open(i)) { placed(g, [x, 0, z0 + 0.004], PI, () => door(g, dw, 0.25, H - 0.07, tint, no, l)); if (l.one(3)) towel(g, x + l(-0.2, 0.2), H - 0.045, z0 + 0.004, 0.42, 0.032, [l(0.4, 0.6), 0.3], l.pick([WHITE, 0xe8b8a0, 0xa8c8d0]), l.pick([0xb8402c, 0x3a6a8a])); if (l.one(3)) for (const e of [-1, 1]) shoe(g, x + e * 0.08, 0, z0 + 0.4, PI + e * 0.15, 0x4a3024); continue; }
    hung(g, [x - w / 2 + 0.075, H, z0 - 0.03], () => placed(g, [x - w / 2 + 0.075, 0, z0 - w / 2 + 0.03], -PI / 2, () => door(g, dw, 0.25, H - 0.07, tint, no, l)), { hinge: ["flap_creak", 0.3, 1.2], cry: ["flap_creak", 0.8, 1.2], light: true, solid: true, weight: 0.6, most: 0.3, beat: 3 });
    bit(g, "paint", [x - 0.36, x + 0.36, 1.6, 1.67, z1 - 0.025, z1], WHITE, "Z"); for (const e of [-0.24, 0, 0.24]) bit(g, "paint", [x + e - 0.012, x + e + 0.012, 1.6, 1.63, z1 - 0.085, z1 - 0.025], BRASS, "Z");
    // what whoever changed in here went home without
    const left = i % 9 === 4 ? 0 : l.pick([1, 2, 3, 4]); if (left < 2) costume(g, [x + 0.24, 1.6, z1 - 0.05], l.pick([0xb8382c, 0x2f4a7a, tint])); if (left !== 2) { const c = l.pick([WHITE, 0xe8b8a0, 0xa8c8d0]); for (const [p, q, t] of [[0.16, 0.0, c], [0.13, 0.045, blend(c, 0xffffff, 0.3)]] as const) bit(g, "limewash", [x - 0.24 - p, x - 0.24 + p, 0.48 + q, 0.525 + q, z1 - 0.36, z1 - 0.12], t, "y"); } if (left > 1) for (const e of [-1, 1]) shoe(g, x + 0.2 + e * 0.07, 0, z1 - 0.32, PI + e * l(0.05, 0.4), l.pick([0x3a2a22, 0x6a3a22, 0xd8d0c0])); if (left === 4) { const yaw = l(0, 6); loose(g, "duck", (q) => duck(q, [x + 0.1, 0.48, z1 - 0.2], yaw, 1.1)); }
  }
}

/** Marble along the foot of a tiled wall that looks toward -z, over the rough base course of the house behind it, with a step in each doorway. */
export function skirting(g: Kit, a: number, b: number, z: number, y: number, doors: readonly { at: number; w: number }[], tint: number) {
  let from = a; for (const d of [...doors, { at: b + 1, w: 2 }].sort((p, q) => p.at - q.at)) { const to = Math.min(b, d.at - d.w / 2 - 0.14); if (to - from > 0.1) { bit(g, "whiteTile", [from, to, y, y + 0.5, z - 0.07, z], tint, "yYZ"); bit(g, "marble", [from, to, y, y + 0.09, z - 0.085, z - 0.07], CREAM, "yZxX"); bit(g, "marble", [from, to, y + 0.5, y + 0.57, z - 0.095, z], CREAM, "yZ"); } from = d.at + d.w / 2 + 0.14; }
  for (const d of doors) bit(g, "marble", [d.at - d.w / 2 - 0.27, d.at + d.w / 2 + 0.27, y - 0.02, y + 0.047, z - 0.43, z + 0.05], CREAM, "yZ");
}

/** An iron column from the poolside to the roof, through the gallery at `up`: a turned foot and heads, and bent brackets under both decks. */
export function column(g: Kit, x: number, z: number, up: number, top: number, tint: number) {
  const seg = 10; lathe(g, "paint", [x, 0, z], [[0.132, 0.24], [0.11, top - 0.2]], { seg, tint });
  lathe(g, "paint", [x, 0, z], [[0.25, 0], [0.25, 0.06], [0.2, 0.1], [0.19, 0.15], [0.14, 0.27]], { seg, tint: WHITE }); lathe(g, "paint", [x, up, z], [[0.2, 0], [0.2, 0.05], [0.125, 0.15]], { seg, tint: WHITE }); lathe(g, "paint", [x, 0.95, z], [[0.125, 0], [0.155, 0.03], [0.125, 0.06]], { seg: 8, tint: WHITE });
  for (const [y, big] of [[up - 0.26, 0.8], [top - 0.26, 1]] as const) {
    lathe(g, "paint", [x, y, z], [[0.12, -0.28], [0.15, -0.23], [0.2, -0.05], [0.2, 0]], { seg, tint: WHITE });
    // a quarter of a ring from the column out to the deck, and a small one in the corner behind it
    for (const e of [-1, 1]) for (const [r, t, N] of [[big, 0.05, 4], [big * 0.45, 0.03, 2]] as const) for (let i = 0; i < N; i++) { const P = (j: number, q: number): readonly [number, number] => { const s = (j / N) * PI * 0.5; return [x + e * (0.1 + (big - (r - q) * Math.cos(s) - (big - r)) * 1), y - big + (big - r) + (r - q) * Math.sin(s)]; }, A = P(i, 0), B = P(i + 1, 0), C = P(i + 1, t), D = P(i, t), w = 0.022, put = (p: readonly [number, number], s: number): V3 => [p[0], p[1], z + s * w]; const q = (pts: V3[]) => face(g, "paint", e > 0 ? pts : pts.reverse(), tint); q([put(D, 1), put(C, 1), put(B, 1), put(A, 1)].reverse()); q([put(D, -1), put(C, -1), put(B, -1), put(A, -1)]); q([put(D, 1), put(C, 1), put(C, -1), put(D, -1)]); q([put(A, -1), put(B, -1), put(B, 1), put(A, 1)]); }
  }
}

/** Steel ladder down a pool wall that looks toward -z. */
export function ladder(g: Kit, x: number, z: number, y0: number, y1: number) {
  for (const e of [-0.25, 0.25]) { bit(g, "paint", [x + e - 0.018, x + e + 0.018, y0, y1, z - 0.13, z - 0.1], STEEL, "Y"); for (const y of [y0 + 0.12, y1 - 0.1]) bit(g, "paint", [x + e - 0.03, x + e + 0.03, y, y + 0.05, z - 0.1, z], STEEL, "zZ"); }
  for (let y = y1 - 0.18; y > y0 + 0.05; y -= 0.3) bit(g, "paint", [x - 0.232, x + 0.232, y, y + 0.03, z - 0.15, z - 0.075], STEEL, "xX");
}
/** The iron frame round the instructor's window in a wall that looks toward -x, with what's left of the glass in its corners. */
export function pitWindow(g: Kit, x: number, y0: number, y1: number, w: number) {
  const T = 0.13, z = w / 2, put = (a: number, b: number, c: number, d: number) => bit(g, "paint", [x - 0.05, x + 0.03, a, b, c, d], 0x3f6070, "X"); put(y0 - T, y0, -z - T, z + T); put(y1, y1 + T, -z - T, z + T); put(y0, y1, -z - T, -z); put(y0, y1, z, z + T);
  const bolt = (y: number, u: number) => lathe(g, "paint", [x - 0.05, y, u], [[0.026, 0], [0.02, 0.02], [0, 0.026]], { seg: 6, tint: STEEL, roll: PI / 2, yaw: 0 }); for (let i = 0; i <= 6; i++) for (const y of [y0 - T / 2, y1 + T / 2]) bolt(y, -z - T / 2 + ((w + T) * i) / 6); for (const y of [y0 + 0.38, y1 - 0.38]) for (const u of [-z - T / 2, z + T / 2]) bolt(y, u);
  for (const [a, b, c, d] of [[y0, -z, 0.34, 0.22], [y0, z, 0.18, -0.5], [y1, -z, -0.16, 0.42], [y1, z, -0.3, -0.16]] as const) { const p: V3[] = [[x + 0.1, a, b], [x + 0.1, a, b + d], [x + 0.1, a + c * 0.45, b + d * 0.35], [x + 0.1, a + c, b]]; face(g, "glass", p, 0xb8d8d8); face(g, "glass", [p[0]!, p[3]!, p[2]!, p[1]!], 0xb8d8d8); }
  // painted sill
  bit(g, "paint", [x - 0.06, x + 0.36, y0 - 0.002, y0 + 0.018, -z, z], 0x4a6a78, "yX");
}
/** Tiles on a pallet, in taped cartons. Built round 0,0,0. */
export function pallet(g: Kit, high: number, tint: number, l: Luck) {
  for (const z of [-0.52, 0, 0.52]) bit(g, "wood", [-0.75, 0.75, 0, 0.11, z - 0.07, z + 0.07], 0xf0c890, "yY", { grain: "x", slide: z }); for (let i = 0; i < 6; i++) { const x = -0.75 + i * 0.274; bit(g, "wood", [x, x + 0.13, 0.11, 0.155, -0.6, 0.6], near(l, 0xf0c890, 0.1), "", { grain: "z", slide: i * 0.31 }); }
  const rows = Math.round((high - 0.16) / 0.4), h = 0.4; for (let i = 0; i < rows; i++) { const y = 0.157 + i * h, dx = l(-0.02, 0.02), dz = l(-0.02, 0.02); for (const s of [-1, 1]) bit(g, "whiteTile", [s < 0 ? -0.7 + dx : 0.006 + dx, s < 0 ? -0.006 + dx : 0.7 + dx, y, y + h - 0.014, -0.55 + dz, 0.55 + dz], (i + (s > 0 ? 1 : 0)) % 2 ? tint : CREAM, i < rows - 1 ? (s < 0 ? "yX" : "yx") : "y", { fine: 1.6, slide: i * 0.3 + s }); }
  const top = 0.157 + rows * h; for (const x of [-0.36, 0.36]) { for (const e of [-1, 1]) bit(g, "paint", [x - 0.02, x + 0.02, 0.12, top, e < 0 ? -0.585 : 0.572, e < 0 ? -0.572 : 0.585], INK, "yYxX" + (e < 0 ? "Z" : "z")); bit(g, "paint", [x - 0.02, x + 0.02, top - 0.012, top, -0.585, 0.585], INK, "yxX"); }
  for (let i = 0; i < 5; i++) { const x = l(-1.1, 1.1), z = l.pick([-1, 1]) * l(0.75, 1), r = l(0.05, 0.09), t = l(0, 6); face(g, "whiteTile", [0, 1, 2].map((j): V3 => [x + Math.cos(t - j * 2.1) * r, 0.05, z + Math.sin(t - j * 2.1) * r]), i % 2 ? tint : CREAM); }
}
/** Wheels, a frame and a push bar for the trolley under the mats. It stands from x0 to x1 and z0 to z1. */
export function trolley(g: Kit, x0: number, x1: number, z0: number, z1: number) {
  bit(g, "wood", [x0, x1, 0.17, 0.32, z0, z1], 0xe8b080, "", { grain: "x" }); for (const x of [x0 + 0.16, x1 - 0.16]) for (const z of [z0 + 0.12, z1 - 0.12]) { lathe(g, "paint", [x, 0.08, z - 0.025], [[0, 0], [0.08, 0], [0.08, 0.05], [0, 0.05]], { seg: 8, tint: INK, pitch: PI / 2 }); bit(g, "paint", [x - 0.03, x + 0.03, 0.08, 0.17, z - 0.04, z + 0.04], STEEL, "yY"); }
  for (const z of [z0 + 0.08, z1 - 0.08]) rod(g, "paint", [x0 + 0.04, 0.3, z], [x0 - 0.12, 1, z], 0.018, STEEL); rod(g, "paint", [x0 - 0.12, 1, z0 + 0.06], [x0 - 0.12, 1, z1 - 0.06], 0.022, STEEL);
}
/** The machine that spoke your weight, looking toward -z. */
export function scales(g: Kit, x: number, z: number, tint: number) {
  bit(g, "paint", [x - 0.3, x + 0.3, 0, 0.14, z - 0.5, z + 0.25], tint, "y"); bit(g, "tread", [x - 0.24, x + 0.24, 0.14, 0.17, z - 0.47, z - 0.06], 0xffffff, "y"); bit(g, "paint", [x - 0.24, x + 0.24, 0.14, 0.2, z - 0.05, z + 0.2], WHITE, "y"); bit(g, "paint", [x - 0.19, x + 0.19, 0.2, 1.12, z - 0.02, z + 0.17], tint, "yY"); bit(g, "paint", [x - 0.13, x + 0.13, 0.32, 0.86, z - 0.035, z - 0.02], WHITE, "Z");
  lathe(g, "paint", [x, 1.38, z + 0.2], [[0.3, 0], [0.31, 0.24], [0.27, 0.27], [0.25, 0.235], [0, 0.235]], { seg: 20, pitch: -PI / 2, tint: (_, j) => rgb(j > 2 ? 0xf8f4e8 : j > 0 ? BRASS : tint) });
  const f = z - 0.04, at = (a: number, r: number, d = 0): V3 => [x - Math.sin(a) * r, 1.38 + Math.cos(a) * r, f - d]; for (let i = -5; i <= 5; i++) { const a = i * 0.46, w = i % 5 ? 0.012 : 0.03; face(g, "paint", [at(a - w, 0.18), at(a - w, 0.225), at(a + w, 0.225), at(a + w, 0.18)].reverse(), INK); }
  const n = 1.7; face(g, "paint", [at(n - 0.35, 0.03, 0.004), at(n, 0.2, 0.004), at(n + 0.35, 0.03, 0.004)].reverse(), 0xb8281c); disc(g, "paint", [x, 1.38, f - 0.006], "z-", 0.028, BRASS, 8); bit(g, "paint", [x + 0.05, x + 0.14, 0.94, 1.05, z - 0.045, z - 0.02], BRASS, "Z"); face(g, "paint", [[x + 0.1, 0.96, z - 0.047], [x + 0.09, 0.96, z - 0.047], [x + 0.09, 1.03, z - 0.047], [x + 0.1, 1.03, z - 0.047]], INK);
  bit(g, "paint", [x - 0.27, x + 0.27, 1.68, 1.84, z + 0.02, z + 0.1], tint, ""); write(g, "WEIGHT", [x, 1.76, z + 0.016], [-1, 0, 0], [0, 1, 0], 0.085, WHITE, { middle: true });
}
/** A mahogany counter with panels, and clean towels on its marble. */
export function towelCounter(g: Kit, x0: number, x1: number, z0: number, z1: number, h: number, l: Luck) {
  panelled(g, [x0, x1, 0, h, z0, z1], MAHOGANY, 4, 1); bit(g, "marble", [x0 - 0.1, x1 + 0.1, h, h + 0.07, z0 - 0.05, z1 + 0.05], 0xffffff, "");
  for (const [x, n] of [[x0 + 0.4, 5], [x0 + 0.85, 3]] as const) for (let i = 0; i < n; i++) { const c = l.pick([WHITE, WHITE, 0xe8c8b0, 0xa8c8c8]), d = l(-0.012, 0.012); bit(g, "limewash", [x - 0.18 + d, x + 0.18 + d, h + 0.07 + i * 0.05, h + 0.115 + i * 0.05, (z0 + z1) / 2 - 0.15 + d, (z0 + z1) / 2 + 0.15], c, "y"); }
  bell(g, [x1 - 0.5, h + 0.07, z0 + 0.2]); loose(g, "duck", (q) => duck(q, [x1 - 0.16, h + 0.07, z1 - 0.2], 2.6, 1.1));
}
export const bell = (g: Kit, p: V3) => { lathe(g, "paint", p, [[0.06, 0], [0.06, 0.015], [0.052, 0.018], [0.04, 0.05], [0.008, 0.062], [0.008, 0.075], [0, 0.08]], { seg: 10, tint: (_, j) => rgb(j < 2 ? INK : BRASS) }); };
/** A joiner's box: panels standing out between their rails on all four sides, on a dark plinth. `nx` and `nz` are how many to a side. */
export function panelled(g: Kit, [x0, x1, y0, y1, z0, z1]: readonly [number, number, number, number, number, number], tint: number, nx: number, nz: number) {
  bit(g, "paint", [x0, x1, y0, y1, z0, z1], tint, "yY"); bit(g, "paint", [x0 - 0.02, x1 + 0.02, y0, y0 + 0.11, z0 - 0.02, z1 + 0.02], 0x2c1c16, "y"); const lit = blend(tint, 0xd89060, 0.28), a = y0 + 0.2, b = y1 - 0.09;
  for (let i = 0; i < nx; i++) { const w = (x1 - x0) / nx, p = x0 + w * i + 0.07, q = p + w - 0.14; bit(g, "paint", [p, q, a, b, z0 - 0.018, z0], lit, "Z"); bit(g, "paint", [p, q, a, b, z1, z1 + 0.018], lit, "z"); } for (let i = 0; i < nz; i++) { const w = (z1 - z0) / nz, p = z0 + w * i + 0.07, q = p + w - 0.14; bit(g, "paint", [x0 - 0.018, x0, a, b, p, q], lit, "X"); bit(g, "paint", [x1, x1 + 0.018, a, b, p, q], lit, "x"); }
}
/** Two steps of slatted benches that look toward -z, with iron ends and a number for every seat. */
export function gallerySeats(g: Kit, a: number, b: number, y: number, first: number) {
  const l = luck([a, y, 13], 5), wood = 0xd0a888; for (const [y0, y1, z0, z1] of [[y, y + 0.4, 12.7, 13.3], [y + 0.4, y + 0.8, 13.3, 13.9]] as const) {
    bit(g, "woodLight", [a + 0.01, b - 0.01, y0, y1 - 0.045, z0 + 0.012, z1], 0x9a7458, "yYZ", { slide: y1 }); for (let i = 0; i < 3; i++) { const z = z0 + i * 0.2; bit(g, "woodLight", [a, b, y1 - 0.045, y1, z, z + (i < 2 ? 0.188 : 0.2 + (z1 > 13.5 ? 0 : 0.02))], near(l, wood, 0.08), i ? "yzZ" : "yZ", { slide: i * 0.45 + y1 }); }
    for (const x of [a - 0.02, b + 0.02]) bit(g, "paint", [x - 0.02, x + 0.02, y0, y1 + 0.012, z0 - 0.01, z1], 0x2f3a38, "yZ");
  }
  const n = Math.round((b - a) / 1.6); for (let i = 0; i < n; i++) { const x = a + ((b - a) * (i + 0.5)) / n; face(g, "paint", [[x + 0.06, y + 0.2, 12.71], [x - 0.06, y + 0.2, 12.71], [x - 0.06, y + 0.29, 12.71], [x + 0.06, y + 0.29, 12.71]], WHITE); write(g, String(first + i), [x, y + 0.245, 12.707], [-1, 0, 0], [0, 1, 0], 0.06, INK, { middle: true }); }
}
/** How deep it is, painted on the pool wall under the coping. The wall looks toward -z. */
export const depth = (g: Kit, x: number, y: number, z: number, words: string) => { const w = words.length * 0.128 + 0.1; bit(g, "paint", [x - w / 2, x + w / 2, y - 0.14, y + 0.14, z - 0.012, z], WHITE, "Z"); write(g, words, [x, y, z - 0.016], [-1, 0, 0], [0, 1, 0], 0.18, 0x1f3f58, { middle: true }); };
/** The clock over the deep end, looking toward -x. It stopped at closing time, two minutes to five. */
export function clock(g: Kit, x: number, y: number, z: number, r: number) {
  lathe(g, "paint", [x, y, z], [[r, 0], [r, 0.09], [r * 0.95, 0.13], [r * 0.89, 0.1], [r * 0.87, 0.07], [0, 0.07]], { seg: 28, roll: PI / 2, tint: (_, j) => rgb(j > 3 ? 0xf8f4e6 : DARK) });
  const f = x - 0.074, at = (a: number, q: number, d = 0): V3 => [f - d, y + Math.cos(a) * q, z + Math.sin(a) * q], quad = (a: number, q0: number, q1: number, w0: number, w1: number, d: number, t: number) => face(g, "paint", [[-w0, q0], [w0, q0], [w1, q1], [-w1, q1]].map(([u, v]): V3 => [f - d, y + Math.cos(a) * v! - Math.sin(a) * u!, z + Math.sin(a) * v! + Math.cos(a) * u!]), t);
  for (let i = 0; i < 60; i++) quad((i / 30) * PI, r * (i % 5 ? 0.81 : 0.77), r * 0.85, i % 5 ? 0.005 : 0.014, i % 5 ? 0.005 : 0.014, 0.001, INK); for (let i = 1; i <= 12; i++) for (const t of i === 8 ? ["0", "-"] : [String(i)]) write(g, t, at((i / 6) * PI, r * 0.65, 0.002), [0, 0, 1], [0, 1, 0], r * 0.15, INK, { middle: true, thick: r * 0.03 });
  quad((58 / 30) * PI, -r * 0.18, r * 0.76, 0.03, 0.012, 0.016, INK); quad((4.97 / 6) * PI, -r * 0.14, r * 0.5, 0.045, 0.02, 0.01, INK); disc(g, "paint", at(0, 0, 0.02), "x-", 0.05, BRASS, 10); write(g, "PLUNGE", at(PI, r * 0.3, 0.001), [0, 0, 1], [0, 1, 0], 0.07, 0x8a3a2c, { middle: true });
}
/** A heap of lumps on the ground, with some that rolled off it. */
export function coal(g: Kit, heaps: readonly (readonly [number, number, number])[], y: number, l: Luck) {
  const tone = (l2: Luck) => near(l2, 0x3a3a42, 0.25); for (const [x, z, s] of heaps) {
    const bump = uneven(luck([x, 0, z], 3), 0.13), N = 11, P = Array.from({ length: N }, (_, i) => ([[1.04, -0.05], [0.76, 0.26], [0.4, 0.58], [0, 0.8]] as const).map(([q, h], j): V3 => { const a = (-i / N) * PI * 2 + s, d = q * s * bump(i / N, j); return [x + Math.cos(a) * d, y + h * s, z + Math.sin(a) * d]; }));
    skin(g, "rubble", P, { closed: true, solid: false, soup: false, tint: 0x46464e, uv: (i, j) => [(i / N) * 9 * s, [0, 0.42, 0.9, 1.35][j]! * s * 1.6] });
  }
  for (let i = 0; i < 34; i++) { const [x, z, s] = heaps[i % heaps.length]!, a = l(0, 6.28), q = i % 3 ? l(0.3, 0.9) : l(0.95, 1.25), h = y + Math.max(0, (1.02 - q) * 0.86 * s), r = l(0.05, 0.15); lump(g, "paint", [x + Math.cos(a) * q * s, h, z + Math.sin(a) * q * s], [r, r * 0.75, r * 0.9], tone(l), { seg: 5, rows: 2, yaw: a, dent: uneven(l, 0.2) }); }
}

/** One tile of the scan, wide and high, and where its grout runs. */
const TILE = [0.04545, 0.15] as const, GROUT = [0.006, -0.0176] as const;
/**
 * Tiles that have come away from the pool wall and only just stay up: `spots` are the middles of the patches, along the wall and up. `at` is where the wall is and `way` which way it looks.
 * They're the wall's own tiles over again, a few millimetres out, so nobody can tell which they are until one is hit. Behind them is the bed they were set in.
 */
export function looseTiles(k: Kit, way: "x-" | "x+" | "z-", at: number, spots: readonly (readonly [a: number, y: number, wide?: number, rows?: number])[], tint: number) {
  const out = way[1] === "+" ? 1 : -1, lies = (a: number, b: number, y0: number, y1: number, o: number, deep: number) => { const p = at + out * o, q = p - out * deep, lo = Math.min(p, q), hi = Math.max(p, q); return way[0] === "x" ? [lo, hi, y0, y1, a, b] as const : [a, b, y0, y1, lo, hi] as const; }, only = way === "x-" ? "XyYzZ" : way === "x+" ? "xyYzZ" : "xXyYZ";
  for (const [a, y, wide = 0.5, rows = 5] of spots) {
    const l = luck([a, y, at], 23), first = Math.round((y - GROUT[1]) / TILE[1] - rows / 2);
    for (let j = 0; j < rows; j++) {
      const up = GROUT[1] + (first + j) * TILE[1], off = (2 * (j + 0.5)) / rows - 1, half = wide * Math.sqrt(1 - off * off * 0.8), end = Math.round((a + half * l(0.75, 1.1) - GROUT[0]) / TILE[0]), start = Math.round((a - half * l(0.75, 1.1) - GROUT[0]) / TILE[0]), x = (i: number) => GROUT[0] + i * TILE[0];
      seen(k, (g) => { const bed = l(0.82, 1); bit(g, "concrete", lies(x(start), x(end), up, up + TILE[1], 0.0015, 0.001), blend(0x000000, 0xf0e2c8, bed), only); bit(g, "concrete", lies(x(start), x(end), up + TILE[1] - 0.012, up + TILE[1], 0.0025, 0.0005), 0x8a7c68, only); });
      for (let i = start; i < end; ) { const n = Math.min(end - i, 1 + Math.floor(l(0, 3.99))), from = i; loose(k, "wallTile", (g) => { const all = lies(x(from), x(from + n), up, up + TILE[1], 0.005, 0.0045), hid = way === "x-" ? "X" : way === "x+" ? "x" : "Z"; bit(g, "whiteTile", all, tint, hid); bit(g, "concrete", all, 0xe8dcc8, "xXyYzZ".replace(hid, "")); }); i += n; }
    }
  }
}
