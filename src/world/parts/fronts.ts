/** What people do to the front of a building once they live in it: curtains, blinds, things on the sill, a parcel on the step. Only looked at, so hand these a face on the kit that `seen` or `instead` gives you. */
import type { Kit } from "../kit";
import { on, spot, step, yawOf, type Face, type Paint } from "./forms";
import { blend, lathe, luck, near, pare, type Luck } from "./hand";
import { mix, placed, type V2, type V3 } from "./mesh";
import { bird, bottle, cat, crock, football, mug, posy, potPlant, scrap, write } from "./odds";

/** For `pare`: the back of whatever is fixed flat to a wall. */
export const against = (f: Pick<Face, "side">) => { const [x, z] = step(f.side); return (a: number, _y: number, c: number) => a * x + c * z < -0.96; };
/** A flat piece on a wall, from corners given as [along, up]. */
const cut = (f: Face, o: number, tint: number, ...pts: V2[]) => scrap(f.k, pts.map(([u, y]) => spot(f, u, y, o)), tint);
const rect = (f: Face, u0: number, u1: number, y0: number, y1: number, o: number, tint: number) => cut(f, o, tint, [u0, y0], [u1, y0], [u1, y1], [u0, y1]);
const words = (f: Face, text: string, u: number, y: number, o: number, high: number, tint: number, l?: Luck) => { const [x, z] = step(f.side); write(f.k, text, spot(f, u, y + high / 2, o), [z, 0, -x], [0, 1, 0], high, tint, { l, middle: true }); };
const LINEN = [0xf4ece0, 0xf4ece0, 0xe8d8c0, 0xd8c8b8, 0xc89a88, 0x8fa8a8, 0xb8a868, 0x9a7a88] as const, FUR = [0xc87a34, 0x2a2624, 0x8a8680, 0xe8e0d4] as const;

const pigeon = (g: Kit, p: V3, yaw: number) => bird(g, p, yaw, 1.5, 0x6a7078, 0x8a8f98);
/** Something on the sill, against the glass. 4 to 12 triangles. */
function sill(f: Face, u: number, y: number, o: number, l: Luck, dim: number) {
  const c = (hex: number) => (dim ? blend(hex, 0x0c0806, dim) : hex), kind = l();
  if (kind < 0.1) { const hex = c(l.pick(FUR)), g = l.one(2) ? 1 : -1, P = (...q: V2[]) => cut(f, o, hex, ...q.map(([a, b]): V2 => [u + a * g, y + b])); P([-0.1, 0], [0.08, 0], [0.085, 0.13], [0.03, 0.24], [-0.05, 0.2], [-0.1, 0.09]); P([-0.005, 0.2], [0.1, 0.2], [0.115, 0.27], [0.085, 0.31], [0.02, 0.31], [-0.01, 0.27]); P([-0.005, 0.28], [0.03, 0.3], [0, 0.35]); P([0.07, 0.3], [0.11, 0.28], [0.105, 0.35]); P([-0.09, 0], [-0.2, 0.015], [-0.21, 0.04], [-0.09, 0.05]); }
  else if (kind < 0.55) { const pot = c(l.pick([0xb8613a, 0xe8dcc4, 0x4a7a8a])), leaf = c(near(l, l.one(6) ? 0x9a7a48 : 0x4f7a38, 0.15)); cut(f, o, pot, [u - 0.05, y], [u + 0.05, y], [u + 0.07, y + 0.11], [u - 0.07, y + 0.11]); for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.09 + l(-0.03, 0.03), h = l(0.12, 0.26); cut(f, o, leaf, [u + a * 0.2 - 0.018, y + 0.11], [u + a * 0.2 + 0.018, y + 0.11], [u + a * 1.3, y + 0.11 + h]); } }
  else if (kind < 0.75) { let x = u - 0.14; for (let i = 0, n = l.pick([2, 3, 4]); i < n; i++) { const w = l(0.05, 0.075), h = l(0.12, 0.26), hex = c(l.pick([0x3f6a44, 0x8a5a28, 0xa8c0b8, 0x4a6a8a, 0xb8613a])); cut(f, o, hex, [x, y], [x + w, y], [x + w * 0.9, y + h * 0.7], [x + w * 0.65, y + h], [x + w * 0.35, y + h], [x + w * 0.1, y + h * 0.7]); x += w + l(0.01, 0.05); } }
  else { let x = u - 0.14; for (let i = 0; i < 5; i++) { const w = l(0.025, 0.05), h = l(0.15, 0.22), t = i === 4 ? 0.07 : 0; cut(f, o, c(l.pick([0x8a3a34, 0x3a5a7a, 0xc8a050, 0x3f5a44, 0xe0d4bc])), [x, y], [x + w, y], [x + w + t, y + h], [x + t, y + h]); x += w + 0.004; } }
}
/** What hangs in a window, and what stands in it. `u` is its middle, `y` its foot and `o` the glass. No two next to each other are drawn alike, some are bare, and one in fifty has been mended or boarded up. 0 to 30 triangles. */
export function dressed(f: Face, u: number, y: number, w: number, h: number, o: number, lit: boolean) {
  const l = luck(spot(f, u, y, 0), 3), O = o + 0.028, dim = lit ? 0.45 : 0, hue = l.pick(LINEN), hex = dim ? blend(hue, 0x2a1408, dim) : near(l, hue, 0.06), l0 = u - w / 2, r0 = u + w / 2, kind = l() * (lit ? 1.5 : 1);
  const side = (e: 1 | -1, c: number, tied: boolean) => { const a = u + (e * w) / 2, P = (d: number, t: number): V2 => [a - e * d, y + h * t]; if (tied) { cut(f, O, hex, P(0, 1), P(c, 1), P(c * 0.42, 0.4), P(0, 0.4)); cut(f, O, blend(hex, 0x000000, 0.12), P(0, 0.4), P(c * 0.42, 0.4), P(c * 0.7, 0), P(0, 0)); } else cut(f, O, hex, P(0, 1), P(c, 1), P(c * l(0.88, 1.05), 0), P(0, 0)); };
  if (kind < 0.56) { const tied = l.one(3), c = w * l(0.16, 0.36); side(-1, c, tied); if (!l.one(14)) side(1, l.one(4) ? w * l(0.36, 0.5) : c * l(0.85, 1.15), tied); }
  else if (kind < 0.76) { const low = h * (l.one(5) ? l(0.05, 0.2) : l(0.35, 0.85)), tip = l.one(6) ? l(-0.09, 0.09) : 0; cut(f, O, hex, [l0, y + low + tip], [r0, y + low - tip], [r0, y + h], [l0, y + h]); cut(f, O + 0.012, blend(hex, 0x000000, 0.25), [l0, y + low + tip], [r0, y + low - tip], [r0, y + low - tip + 0.035], [l0, y + low + tip + 0.035]); if (l.one(3)) rect(f, u - 0.006, u + 0.006, y + low - 0.12, y + low, O, 0xd8ccb8); }
  else if (kind < 0.83) { rect(f, l0, r0, y, y + h * l(0.42, 0.6), O, dim ? hex : 0xb8b4ac); }
  else if (kind < 0.89) { side(-1, w * l(0.47, 0.5), false); side(1, w * l(0.44, 0.5), false); }
  if (l.one(lit ? 5 : 4)) sill(f, u + l(-0.25, 0.25) * w, y + 0.06, O + 0.013, l, dim);
  if (lit) return; const odd = l() * 50;
  if (odd < 1) { for (let i = 0; i < 4; i++) { const a = l(-0.09, 0.09), v = y + h * ((i + 0.5) / 4) - 0.09; placed(f.k, spot(f, u, v, 0.1 + (i % 2) * 0.03), yawOf(f.side), () => pare(f.k, () => f.k.box("wood", l(-0.05, 0.05), 0, 0, w + l(0.2, 0.36), 0.17, 0.024, { solid: false, bevel: 0, roll: a, tint: near(l, 0xc4b098, 0.14) }), (_x, _y, z) => z < -0.96)); } }
  else if (odd < 2) { const [a, b] = [u + l.pick([-1, 0]) * w * 0.5, y + h * l.pick([0, 0.5])]; rect(f, a + 0.03, a + w * 0.5 - 0.03, b + 0.04, b + h * 0.5 - 0.03, O + 0.026, 0xb08a58); for (const e of [0, 1]) cut(f, O + 0.04, 0xd8ccb0, [a + 0.03, b + 0.06 + e * (h * 0.5 - 0.16)], [a + w * 0.5 - 0.03, b + 0.06 + (1 - e) * (h * 0.5 - 0.16)], [a + w * 0.5 - 0.03, b + 0.11 + (1 - e) * (h * 0.5 - 0.16)], [a + 0.03, b + 0.11 + e * (h * 0.5 - 0.16)]); }
  else if (odd < 3 && w > 0.7) { rect(f, u - 0.27, u + 0.27, y + h * 0.4, y + h * 0.4 + 0.24, O + 0.026, 0xf0ead8); words(f, l.pick(["TO LET", "NO", "FOR SALE"]), u, y + h * 0.4 + 0.12, O + 0.04, 0.1, 0xa83028, l); }
}
/** Drawn curtains, seen from the room. Folds that hang as they like. 26 triangles. */
export function drawn(f: Face, u: number, y: number, w: number, h: number, tint: number) {
  const l = luck(spot(f, u, y, 0), 5), n = 6, hex = near(l, tint, 0.08), slip = l.one(9) ? l.pick([0, n]) : -1, gap = l.one(3) ? l(0.02, 0.09) : 0, half = n / 2, xs = Array.from({ length: n + 1 }, (_, i) => u - w / 2 + (w * i) / n + (i && i < n ? l(-0.05, 0.05) : 0)), hem = l(-0.03, 0.05);
  for (let i = 0; i < n; i++) { const a = xs[i]! + (i === half ? gap : 0), b = xs[i + 1]! - (i === half - 1 ? gap : 0), m = mix(a, b, 0.5), top = (q: number) => y + h - (Math.abs(q - slip) < 0.1 ? 0.24 : 0), low = y + hem; for (const [p, q, d0, d1, t, e0, e1] of [[a, m, 0.02, 0.075, 1.06, i, i + 0.5], [m, b, 0.075, 0.02, 0.86, i + 0.5, i + 1]] as const) scrap(f.k, [spot(f, p, low, d0), spot(f, q, low, d1), spot(f, q, top(e1), d1), spot(f, p, top(e0), d0)], blend(hex, t > 1 ? 0xffffff : 0x000000, Math.abs(1 - t))); }
  pare(f.k, () => on(f, "wood", u, y + h - 0.05, 0.05, w + 0.2, 0.05, 0.05, { tint: 0x8a6448 }), against(f));
}
const BLOOMS = [0xd8506a, 0xe8b04a, 0xc06fb8, 0xf0ece0, 0xe07040] as const;
/** A window box somebody looks after, or doesn't. The same count of leaves the plain one had. */
export function planted(f: Face, u: number, y: number, w: number) {
  const l = luck(spot(f, u, y, 0), 7), k = f.k, [nx, nz] = step(f.side), dead = l.one(8), a = l.pick(BLOOMS), b = l.one(2) ? l.pick(BLOOMS) : a, trails = !dead && l.one(3), tall = l(0.12, 0.3), bald = l(-0.4, 0.4) * w, n = Math.round(w * (dead ? 12 : 26)), green = dead ? [0x9a7a48, 0x7a6038, 0xb09a5c] : l.pick([[0x5f8a45, 0x47703a, 0x7ba050], [0x6a8f6a, 0x54785a, 0x8aa888], [0x4a6a30, 0x5f7a34, 0x86a044]]);
  pare(k, () => on(f, "wood", u, y - 0.22, 0.2, w, 0.2, 0.22, { tint: l.pick([0xb98a5a, 0xd8c8b0, 0x7a9a8a, 0xa86a50]) }), against(f));
  for (let i = 0; i < n; i++) {
    const hang = trails && i % 3 === 0, t = l(-w / 2 + 0.05, w / 2 - 0.05), full = Math.abs(t - bald) < 0.12 ? 0.35 : 1, q = l(), s = l(0.05, 0.1) * (dead ? 0.8 : 1), g = l(0, 6.28), up = hang ? -l(0.02, 0.26) : -0.02 + q * tall * full, [x, yy, z] = spot(f, u + t, y + up, 0.2 + (hang ? 0.13 : l(-0.09, 0.13)));
    const bloom = !dead && !hang && q > 0.55 && full === 1, P = (e: number, r: number): V3 => [x + Math.cos(g + e) * r, yy + Math.sin(e * 1.3) * r * (hang ? 1.2 : 0.6), z + Math.sin(g + e) * r]; k.poly("cloth", [P(0, s), P(1.57, s * 0.6), P(3.14, s), P(4.71, s * 0.6)], [nx * 0.6, 0.8, nz * 0.6], [[0, 0], [0.1, 0.1], [0.2, 0], [0.1, -0.1]], bloom ? near(l, l.one(2) ? a : b, 0.1) : near(l, l.pick(green), 0.08), false, false);
  }
  if (l.one(22)) gnome(k, spot(f, u + l(-0.3, 0.3) * w, y - 0.03, 0.2), yawOf(f.side) + l(-0.6, 0.6), 0.55); else if (dead && l.one(3)) bottle(k, spot(f, u + l(-0.3, 0.3) * w, y - 0.04, 0.2), l);
}
/** A garden gnome, 0.4 m to the tip of the hat. 60 triangles. */
export function gnome(g: Kit, p: V3, yaw: number, s = 1) { const at = (y: number, z = 0): V3 => [p[0] + Math.sin(yaw) * z * s, p[1] + y * s, p[2] + Math.cos(yaw) * z * s], o = { seg: 6, yaw }; lathe(g, "paint", p, [[0.09 * s, 0], [0.095 * s, 0.1 * s], [0.06 * s, 0.2 * s]], { ...o, tint: 0x3a5a8a }); lathe(g, "paint", at(0.18), [[0.055 * s, 0], [0.06 * s, 0.05 * s], [0.045 * s, 0.09 * s]], { ...o, tint: 0xe0a888 }); lathe(g, "paint", at(0.245), [[0.075 * s, 0], [0.045 * s, 0.1 * s], [0, 0.2 * s]], { ...o, tint: 0xb8342a }); scrap(g, [at(0.09, 0.1), add2(at(0.21, 0.07), yaw, 0.055 * s), add2(at(0.21, 0.07), yaw, -0.055 * s)], 0xf0ece4); }
const add2 = (p: V3, yaw: number, d: number): V3 => [p[0] + Math.cos(yaw) * d, p[1], p[2] - Math.sin(yaw) * d];
/** A number over the door, and what's on the step. `y` is the floor. 0 to 70 triangles. */
export function doorstep(f: Face, u: number, y: number, w: number, h: number, o: { shut?: boolean; plain?: boolean } = {}) {
  const l = luck(spot(f, u, y, 0), 9), k = f.k, at = (e: number, d = 0.33): V3 => spot(f, u + e * (w / 2 + 0.13), y + 0.042, d), e = l.pick([-1, 1]), kind = l() * 30;
  if (!o.plain && !l.one(3)) { const n = l.pick(["1", "2", "3", "4", "5", "7", "10", "12", "13", "14", "17", "21", "23", "32", "45", "54"]); rect(f, u - 0.05 - n.length * 0.05, u + 0.05 + n.length * 0.05, y + h + 0.015, y + h + 0.145, 0.084, l.pick([0x2a3a5a, 0xf0ece0, 0x2f4a3a])); words(f, n, u, y + h + 0.08, 0.097, 0.09, 0xb89a50); }
  if (kind < 3) { for (let i = 0, n = l.pick([1, 2, 2, 3]); i < n; i++) bottle(k, spot(f, u + e * (w / 2 + 0.06 + i * 0.085), y + 0.042, 0.3 + l(-0.05, 0.05)), l, false, l.one(3) ? 0xb8c4c4 : 0xf4f2ea); }
  else if (kind < 9) potPlant(k, at(e), l, 0.09, l(0.2, 0.36)); else if (kind < 9.7) cat(k, at(e), l(0, 6.28), l); else if (kind < 10.5) { const p = at(e); k.box("woodLight", p[0], p[1], p[2], 0.24, 0.13, 0.17, { solid: false, bevel: 0, yaw: l(0, 1.5), tint: 0xe8c49a }); } else if (kind < 11) gnome(k, at(e), yawOf(f.side) + l(-0.5, 0.5)); else if (kind < 11.5) mug(k, at(e), l); else if (kind < 12) for (const d of [0.25, 0.4]) scrap(k, [spot(f, u + e * (w / 2 + 0.02), y + 0.056, d), spot(f, u + e * (w / 2 + 0.02), y + 0.056, d + 0.1), spot(f, u + e * (w / 2 + 0.23), y + 0.056, d + 0.12), spot(f, u + e * (w / 2 + 0.23), y + 0.056, d + 0.02)], 0x6a4a30);
}
/** What ends up on a balcony, in the corners where nobody stands. */
export function lived(f: Face, u: number, y: number, w: number, deep: number) {
  const l = luck(spot(f, u, y, 0), 11), k = f.k, c = (e: number): V3 => spot(f, u + e * (w / 2 - 0.2), y, deep - 0.24), n = l(); if (n < 0.7) potPlant(k, c(-1), l, l(0.09, 0.13), l(0.25, 0.5)); if (n < 0.35) (l.one(6) ? cat(k, c(1), l(0, 6), l) : potPlant(k, c(1), l, l(0.08, 0.11), l(0.2, 0.4)));
  if (l.one(3)) { const a = u + l(-0.3, 0.3) * w, q = l(0.18, 0.3), hex = l.pick([0xd86a5a, 0x5a8aa8, 0xe8dcc4, 0xd8a840]), F = deep - 0.005, T = y + 0.975; for (const [p0, p1, y0, y1, t] of [[F, F, T - l(0.35, 0.6), T, hex], [F - 0.09, F - 0.09, T - 0.3, T, blend(hex, 0, 0.2)]] as const) scrap(k, [spot(f, a - q, y0, p0), spot(f, a + q, y0 + 0.02, p0), spot(f, a + q, y1, p1), spot(f, a - q, y1, p1)], t); scrap(k, [spot(f, a - q, T, F), spot(f, a + q, T, F), spot(f, a + q, T, F - 0.09), spot(f, a - q, T, F - 0.09)], hex); }
}
/** Two pots on a chimney, seldom a pair. `p` is the middle of the cap. 100 to 130 triangles. */
export function pots(k: Kit, p: V3, d: number) {
  const l = luck(p, 13); for (const e of [-1, 1]) { const at: V3 = [p[0], p[1], p[2] + e * 0.28 * d], kind = l(), H = kind < 0.2 ? 0.6 : 0.42, tint = near(l, l.pick([0xc87a50, 0xc87a50, 0xb0643e, 0xd8b080, 0x8a6a58]), 0.1), soot = 0x1c1612; lathe(k, "clay", at, [[0.13, 0], [0.1, H - 0.06], [0.125, H - 0.05], [0.12, H], [0.08, H], [0, H - 0.09]], { seg: 8, tint: (_, j) => { const c = blend(tint, soot, j > 4 ? 0.9 : j > 1 ? 0.45 : 0.05); return [16, 8, 0].map((s) => (((c >> s) & 255) / 255) ** 2.2) as V3; } });
    if (kind > 0.85) { for (const a of [-0.09, 0.09]) k.box("paint", at[0] + a, at[1] + H - 0.02, at[2], 0.012, 0.14, 0.02, { solid: false, bevel: 0, tint: 0x5a5450 }); lathe(k, "paint", [at[0], at[1] + H + 0.11, at[2]], [[0.17, 0], [0, 0.08]], { seg: 8, tint: 0x5a5450 }); lathe(k, "paint", [at[0], at[1] + H + 0.108, at[2]], [[0, 0], [0.17, 0.001]], { seg: 8, tint: 0x3a3634 }); } else if (kind > 0.8) { for (let i = 0; i < 12; i++) { const a = i * 2.4, r = 0.13 + (i % 3) * 0.02, q = a + 1.9; scrap(k, [[at[0] + Math.cos(a) * r, at[1] + H + (i % 4) * 0.018, at[2] + Math.sin(a) * r], [at[0] + Math.cos(a) * r, at[1] + H + 0.02 + (i % 4) * 0.018, at[2] + Math.sin(a) * r], [at[0] + Math.cos(q) * r * 1.2, at[1] + H + 0.03 + (i % 3) * 0.02, at[2] + Math.sin(q) * r * 1.2]], near(l, 0x7a6448, 0.2)); } pigeon(k, [at[0], at[1] + H + 0.03, at[2]], l(0, 6.28)); } else if (l.one(9)) pigeon(k, [at[0], at[1] + H, at[2]], l(0, 6.28)); }
}
/** Tiles that were changed, slipped, or have moss on them. In the roof's own coordinates, ridge along x; `at` is the height of the slope at `z`. 0 to 14 triangles a side. */
export function tiles(k: Kit, m: Paint, L: number, reach: number, e: 1 | -1, p: number, at: (z: number) => number) {
  const l = luck([0, 0, e], 15), rows = Math.max(1, Math.round(reach / 0.42)), N = Math.hypot(1, p), n: V3 = [0, 1 / N, (e * p) / N], placed: [number, number, number, number, number][] = []; for (let i = 0, c = Math.floor(l(2, 11)); i < c; i++) { const row = Math.floor(l(0.2, rows - 0.01)), x = l(-L + 0.4, L - 1), w = l.pick([0.3, 0.3, 0.6, 0.9]), z0 = (reach * row) / rows + 0.06, z1 = (reach * (row + 1)) / rows - 0.01 + (l.one(4) ? 0.05 : 0), moss = row > rows * 0.6 && l.one(3), hex = moss ? 0x7a8a50 : l.pick([0x000000, 0x000000, 0xffffff, 0xffe0c0]), z2 = z1 + l(-0.01, 0.03), far = Math.max(z1, z2); let h = 0.014; for (const [a, b, c, d, y] of placed) if (x < b && x + w > a && z0 < d && far > c) h = Math.max(h, y + 0.018); placed.push([x, x + w, z0, far, h]); const pts = ([[x, z0], [x, z1], [x + w, z2], [x + w, z0]] as V2[]).map(([a, z]): V3 => [a, at(z) + h, e * z]); k.poly(m.surf, e > 0 ? pts : [...pts].reverse(), n, (e > 0 ? pts : [...pts].reverse()).map((q): V2 => [q[0] + 0.37 * i, Math.abs(q[2]) * N]), blend(m.tint, hex, moss ? 0.65 : 0.36), false, false); }
}
/** One or two things on a flat roof, by the parapet. `r` runs inside it. */
export function rooftop(k: Kit, r: { x0: number; x1: number; z0: number; z1: number; y: number; edge: number }) {
  const l = luck([(r.x0 + r.x1) / 2, r.y, (r.z0 + r.z1) / 2], 17), side = l.pick([0, 1, 2, 3]), t = l(0.15, 0.85), p = (d: number, y: number): V3 => (side < 2 ? [mix(r.x0, r.x1, t), y, side ? r.z1 - d : r.z0 + d] : [side > 2 ? r.x1 - d : r.x0 + d, y, mix(r.z0, r.z1, t)]), kind = l() * 12, Y = r.y + r.edge;
  if (r.edge > 0.1 && kind < 4) { pigeon(k, p(0.15, Y), l(0, 6.28)); if (l.one(2)) pigeon(k, ((q: V3): V3 => (side < 2 ? [q[0] + 0.22, q[1], q[2]] : [q[0], q[1], q[2] + 0.22]))(p(0.15, Y)), l(0, 6.28)); } else if (kind < 5) football(k, p(0.5, r.y), l); else if (kind < 6) { bottle(k, p(0.5, r.y), l, l.one(2)); mug(k, p(0.62, r.y), l); } else if (kind < 6.6) posy(k, p(0.55, r.y), l); else if (kind < 7.6) crock(k, "planter", p(0.55, r.y), 0.12, 0.18, l, { over: l.one(2) });
}
