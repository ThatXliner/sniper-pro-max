/** The close-up side of the rooms: baths, ticket hall, billiards and the plant that heated it all. Only drawn, like everything in here. */
import type { Kit } from "../../kit";
import type { V3 } from "../../parts/forms";
import { blend, lathe, lump, own, type Luck } from "../../parts/hand";
import { loft, rgb } from "../../parts/mesh";
import { duck, write } from "../../parts/odds";
import { bit, cloth, disc, face, rod, rug } from "./draw";
import { bell, BRASS, CREAM, DARK, MAHOGANY, panelled, STEEL, WHITE } from "./pool";

const PI = Math.PI, INK = 0x2a3230, COPPER = 0xb8683c;

/** A roll-top bath on claw feet, `long` in z, with its taps at the low end of z. */
export function bath(g: Kit, x: number, y: number, z: number, tint: number, l: Luck, long = 1.72) {
  const h = long / 2, S = h / 0.86;
  // from under the belly out over the rim and down inside: half width, half length, height
  const line = [[0.1, 0.4, 0.14], [0.24, 0.62, 0.17], [0.335, 0.76, 0.3], [0.36, 0.81, 0.56], [0.41, 0.86, 0.59], [0.405, 0.855, 0.63], [0.345, 0.79, 0.625], [0.31, 0.74, 0.4], [0.2, 0.58, 0.24], [0.02, 0.06, 0.225]] as const, N = 16, pow = (v: number) => Math.sign(v) * Math.abs(v) ** 0.72, out = rgb(tint), white = rgb(0xf6f4ee), worn = rgb(0xd8ccb0);
  loft(g, "paint", line.map(([a, b, v]) => Array.from({ length: N }, (_, i): V3 => { const t = (i / N) * PI * 2; return [x + pow(Math.cos(t)) * a, y + v, z - pow(Math.sin(t)) * b * S]; })), { ends: false, solid: false, soup: false, crease: 0.3, tint: (_, j) => (j < 4 ? out : j > 7 ? worn : white) });
  for (const s of [-1, 1]) for (const e of [-0.56 * S, 0.56 * S]) { lathe(g, "paint", [x + s * 0.27, y, z + e], [[0.045, 0], [0.05, 0.04], [0.026, 0.09], [0.045, 0.24]], { seg: 6, tint: BRASS }); }
  for (const s of [-1, 1]) { rod(g, "paint", [x + s * 0.09, y, z - h - 0.06], [x + s * 0.09, y + 0.76, z - h - 0.06], 0.016, BRASS, 6); bit(g, "paint", [x + s * 0.09 - 0.05, x + s * 0.09 + 0.05, y + 0.78, y + 0.8, z - h - 0.07, z - h - 0.05], s > 0 ? 0xb8402c : 0x3a6a8a, "y"); bit(g, "paint", [x + s * 0.09 - 0.01, x + s * 0.09 + 0.01, y + 0.76, y + 0.8, z - h - 0.1, z - h - 0.02], BRASS, "y"); bit(g, "paint", [x + s * 0.09 - 0.016, x + s * 0.09 + 0.016, y + 0.69, y + 0.72, z - h - 0.06, z - h + 0.09], BRASS, "z"); }
  disc(g, "paint", [x, y + 0.232, z - 0.36 * S], "y", 0.035, INK, 7); bit(g, "wood", [x - 0.42, x + 0.42, y + 0.632, y + 0.655, z + 0.1, z + 0.26], 0xe8c8a0, "", { grain: "x" }); bit(g, "limewash", [x - 0.09, x + 0.03, y + 0.655, y + 0.69, z + 0.14, z + 0.22], 0xe8c860, "y"); if (l.one(2)) duck(g, [x + 0.22, y + 0.655, z + 0.18], l(0, 6), 1.2);
  cloth(g, [[x + 0.42, y + 0.2, z + 0.62 * S], [x + 0.42, y + 0.2, z + 0.32 * S], [x + 0.41, y + 0.64, z + 0.32 * S], [x + 0.41, y + 0.64, z + 0.62 * S]], 0xe8c0a8); cloth(g, [[x + 0.41, y + 0.64, z + 0.62 * S], [x + 0.41, y + 0.64, z + 0.32 * S], [x + 0.33, y + 0.64, z + 0.32 * S], [x + 0.33, y + 0.64, z + 0.62 * S]], 0xe8c0a8);
  for (let i = 0; i < 4; i++) bit(g, "wood", [x + 0.52, x + 1.0, y + 0.025, y + 0.045, z - 0.4 + i * 0.17, z - 0.28 + i * 0.17], 0xf0c898, "y", { grain: "x", slide: i * 0.4 });
}
/** A painted screen of boards on two feet, across z. */
export function screen(g: Kit, x: number, z0: number, z1: number, tint: number) {
  bit(g, "siding", [x - 0.014, x + 0.014, 0.22, 1.93, z0, z1], WHITE, "zZyY", { grain: "y", fine: 1.7, slide: x }); for (const [a, b] of [[0.15, 0.27], [1.05, 1.15], [1.88, 2]] as const) bit(g, "paint", [x - 0.03, x + 0.03, a, b, z0, z1], tint, "zZ"); for (const z of [z0, (z0 + z1) / 2, z1]) bit(g, "paint", [x - 0.05, x + 0.05, 0, 2.06, z - 0.05, z + 0.05], tint, "y");
  for (const z of [z0 + 0.06, z1 - 0.06]) bit(g, "paint", [x - 0.3, x + 0.3, 0, 0.07, z - 0.04, z + 0.04], tint, "y"); cloth(g, [[x + 0.036, 1.35, z0 + 0.5], [x + 0.036, 1.35, z0 + 0.95], [x + 0.036, 2.006, z0 + 0.95], [x + 0.036, 2.006, z0 + 0.5]], 0xa8c8d0); cloth(g, [[x + 0.036, 2.006, z0 + 0.5], [x + 0.036, 2.006, z0 + 0.95], [x - 0.036, 2.006, z0 + 0.95], [x - 0.036, 2.006, z0 + 0.5]], 0xa8c8d0); cloth(g, [[x - 0.036, 2.006, z0 + 0.5], [x - 0.036, 2.006, z0 + 0.95], [x - 0.036, 1.6, z0 + 0.95], [x - 0.036, 1.6, z0 + 0.5]], 0xa8c8d0);
}
/** The members' billiard table, long in x, on a rug. A frame was left half played. */
export function billiards(g: Kit, x: number, y: number, z: number, carpet: number) {
  rug(g, [x - 2.5, x + 2.5, z - 1.6, z + 1.6], y + 0.012, carpet, blend(carpet, 0x20140c, 0.45));
  const X = 1.65, Z = 0.9, top = y + 0.88, wood = 0x7a3e26; bit(g, "paint", [x - X + 0.06, x + X - 0.06, y + 0.6, y + 0.8, z - Z + 0.06, z + Z - 0.06], blend(wood, 0x000000, 0.25), "Y"); bit(g, "paint", [x - X + 0.03, x + X - 0.03, y + 0.72, y + 0.79, z - Z + 0.03, z + Z - 0.03], blend(wood, 0xd89060, 0.3), "Y");
  for (const s of [-1, 1]) { bit(g, "paint", s < 0 ? [x - X, x + X, y + 0.79, top + 0.045, z - Z, z - Z + 0.12] : [x - X, x + X, y + 0.79, top + 0.045, z + Z - 0.12, z + Z], wood, ""); bit(g, "paint", s < 0 ? [x - X, x - X + 0.12, y + 0.79, top + 0.045, z - Z + 0.12, z + Z - 0.12] : [x + X - 0.12, x + X, y + 0.79, top + 0.045, z - Z + 0.12, z + Z - 0.12], wood, "zZ"); }
  const baize = 0x2f8a52, lip = 0x277a48; face(g, "paint", [[x - X + 0.1, top, z + Z - 0.1], [x + X - 0.1, top, z + Z - 0.1], [x + X - 0.1, top, z - Z + 0.1], [x - X + 0.1, top, z - Z + 0.1]], baize);
  // cushions, sloping in under their noses, with gaps for six pockets
  for (const s of [-1, 1]) { for (const [a, b] of [[-X + 0.24, -0.09], [0.09, X - 0.24]] as const) { const p = z + s * (Z - 0.12), q = z + s * (Z - 0.19), r = (t: readonly V3[]) => face(g, "paint", s < 0 ? [...t] : [...t].reverse(), lip); r([[x + a - 0.05, top + 0.04, p], [x + a, top + 0.036, q], [x + b, top + 0.036, q], [x + b + 0.05, top + 0.04, p]]); r([[x + a, top + 0.036, q], [x + a, top, q - s * -0.02], [x + b, top, q - s * -0.02], [x + b, top + 0.036, q]]); }
    const p = x + s * (X - 0.12), q = x + s * (X - 0.19), a = z - Z + 0.24, b = z + Z - 0.24, r = (t: readonly V3[]) => face(g, "paint", s > 0 ? [...t] : [...t].reverse(), lip); r([[p, top + 0.04, a - 0.05], [q, top + 0.036, a], [q, top + 0.036, b], [p, top + 0.04, b + 0.05]]); r([[q, top + 0.036, a], [q + s * 0.02, top, a], [q + s * 0.02, top, b], [q, top + 0.036, b]]); }
  for (const u of [-1, 0, 1]) for (const v of [-1, 1]) { const px = x + u * (X - 0.12), pz = z + v * (Z - (u ? 0.12 : 0.08)); disc(g, "paint", [px, top + 0.047, pz], "y", u ? 0.085 : 0.075, 0x0c0a08, 9); lathe(g, "paint", [px, top - 0.2, pz], [[0.03, 0], [0.075, 0.12], [0.08, 0.14]], { seg: 7, tint: 0x5a3a20 }); lathe(g, "paint", [x + u * (X - 0.24), y, z + v * (Z - 0.22)], [[0.06, 0], [0.075, 0.07], [0.045, 0.13], [0.085, 0.4], [0.06, 0.62]], { seg: 8, tint: (_, j) => rgb(j === 1 || j === 3 ? blend(wood, 0xd89060, 0.35) : wood) }); }
  face(g, "paint", [[x - 0.85, top + 0.002, z + Z - 0.2], [x - 0.84, top + 0.002, z + Z - 0.2], [x - 0.84, top + 0.002, z - Z + 0.2], [x - 0.85, top + 0.002, z - Z + 0.2]], 0xd8e8d0);
  for (const [u, v, c] of [[-0.9, 0.2, 0xc8301f], [0.3, -0.35, 0xf8f4ea], [0.75, 0.4, 0xe8b428], [0.98, -0.12, 0xc8301f], [1.05, 0.02, 0xc8301f], [0.12, 0.42, 0x1f1c1a], [-0.3, -0.5, 0x3a6ab0]] as const) lump(g, "paint", [x + u, top + 0.036, z + v], [0.036, 0.036, 0.036], c, { seg: 7, rows: 3 });
  rod(g, "paint", [x - 0.75, top + 0.055, z - 0.6], [x + 0.62, top + 0.03, z - 0.12], 0.011, 0xe0b880, 5); rod(g, "paint", [x - 0.75, top + 0.055, z - 0.6], [x - 0.35, top + 0.05, z - 0.46], 0.0145, 0x3a2018, 5); bit(g, "paint", [x + 0.9, x + 0.93, top + 0.045, top + 0.075, z + Z - 0.08, z + Z - 0.05], 0x3a7ac0, "y");
}

/** A wheel to turn a valve with, on a stem that comes out along `way`. */
function wheel(g: Kit, at: V3, way: "x" | "z", dir: 1 | -1, r: number, tint: number) {
  const o = way === "z" ? { pitch: (dir * PI) / 2 } : { roll: (-dir * PI) / 2 }; lathe(g, "paint", at, [[r - 0.014, 0.066], [r + 0.016, 0.066], [r, 0.092], [r - 0.014, 0.066]], { seg: 9, tint, ...o }); lathe(g, "paint", at, [[0.018, 0], [0.018, 0.09], [0, 0.095]], { seg: 6, tint: STEEL, ...o });
  for (let i = 0; i < 2; i++) { const u = i ? r : 0.01, v = i ? 0.01 : r, d = dir * 0.075; bit(g, "paint", way === "z" ? [at[0] - u, at[0] + u, at[1] - v, at[1] + v, at[2] + d - 0.006, at[2] + d + 0.006] : [at[0] + d - 0.006, at[0] + d + 0.006, at[1] - v, at[1] + v, at[2] - u, at[2] + u], tint, way === "z" ? "xXyY" : "yYzZ"); }
}
/** A pressure gauge: a brass ring, a white face and a needle. */
function gauge(g: Kit, [x, y, z]: V3, way: "x" | "z", dir: 1 | -1, r: number, turn: number) {
  const o = way === "z" ? { pitch: (dir * PI) / 2 } : { roll: (-dir * PI) / 2 }; lathe(g, "paint", [x, y, z], [[r, 0], [r, 0.05], [r * 0.86, 0.055], [0, 0.045]], { seg: 12, tint: (_, j) => rgb(j > 1 ? 0xf8f4e6 : BRASS), ...o });
  const at = (a: number, q: number): V3 => { const u = Math.sin(a) * q, v = Math.cos(a) * q, d = dir * 0.056; return way === "z" ? [x + u, y + v, z + d] : [x + d, y + v, z + u]; }, flip = way === "z" ? dir < 0 : dir > 0, show = (p: V3[], t: number) => face(g, "paint", flip ? p : p.reverse(), t); for (let i = -2; i <= 2; i++) show([at(i - 0.06, r * 0.62), at(i - 0.06, r * 0.8), at(i + 0.06, r * 0.8), at(i + 0.06, r * 0.62)], i === 2 ? 0xb8281c : INK); show([at(turn - 1.4, r * 0.08), at(turn, r * 0.7), at(turn + 1.4, r * 0.08)], INK);
}
/** A boiler lying along x in its cradle on a brick bed: riveted, banded, and out since the last bill. It ends at `up`, where its flue goes into the ceiling. */
export function boiler(g: Kit, x: number, z: number, tint: number, up: number, l: Luck) {
  const y = 1.05, R = 0.7, dark = blend(tint, 0x101010, 0.55); bit(g, "oldBrick", [x - 1.3, x + 1.3, 0, 0.26, z - 0.9, z + 0.9], 0xe8d8cc, "y"); bit(g, "concrete", [x - 1.33, x + 1.33, 0.26, 0.3, z - 0.93, z + 0.93], 0xd8d0c4, "y");
  lathe(g, "paint", [x - 0.9, y, z], [[0, 0], [0.4, 0.03], [0.62, 0.09], [R, 0.18], [R, 1.72], [0.62, 1.81], [0.4, 1.87], [0, 1.9]], { seg: 18, roll: -PI / 2, tint });
  for (const a of [0.2, 0.92, 1.64]) lathe(g, "paint", [x - 0.9 + a, y, z], [[R + 0.002, 0], [R + 0.016, 0.035], [R + 0.002, 0.07]], { seg: 18, roll: -PI / 2, tint: dark }); for (const e of [-0.62, 0.58]) { bit(g, "paint", [x + e - 0.07, x + e + 0.07, 0.3, 0.62, z - 0.6, z + 0.6], DARK, "y"); }
  // both ends: a door with its handle, bolts all round
  for (const s of [-1, 1] as const) { const p = s < 0 ? x - 0.9 + 0.02 : x + 0.98, o = { roll: (-s * PI) / 2 }; lathe(g, "paint", [p, y - 0.12, z], [[0.3, -0.03], [0.3, 0.035], [0.25, 0.05], [0, 0.06]], { seg: 14, tint: dark, ...o }); bit(g, "paint", [Math.min(p + s * 0.05, p + s * 0.085), Math.max(p + s * 0.05, p + s * 0.085), y - 0.145, y - 0.095, z - 0.34, z + 0.2], STEEL, s < 0 ? "X" : "x");
    for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * PI * 2; lathe(g, "paint", [s < 0 ? x - 0.9 + 0.075 : x + 0.925, y + Math.sin(a) * 0.55, z + Math.cos(a) * 0.55], [[0.024, 0], [0, 0.026]], { seg: 5, tint: STEEL, ...o }); } }
  gauge(g, [x + 0.955, y + 0.36, z], "x", 1, 0.11, l(-1.6, 1.4)); rod(g, "paint", [x - 0.35, y + 0.66, z], [x - 0.35, y + 0.92, z], 0.045, COPPER, 8); wheel(g, [x - 0.35, y + 0.86, z + 0.03], "z", 1, 0.1, 0xb8402c); rod(g, "paint", [x - 0.1, y + 0.66, z], [x - 0.1, y + 0.82, z], 0.03, BRASS, 6); lump(g, "paint", [x - 0.1, y + 0.86, z], [0.055, 0.06, 0.055], BRASS, { seg: 7, rows: 3 });
  lathe(g, "paint", [x + 0.5, 0, z], [[0.2, y + 0.62], [0.2, y + 0.72], [0.11, y + 0.75], [0.11, up - 0.12], [0.17, up - 0.09], [0.17, up]], { seg: 9, tint: (_, j) => rgb(j < 3 ? dark : 0x6a6e70) }); lathe(g, "paint", [x + 0.5, 2.7, z], [[0.11, 0], [0.13, 0.04], [0.11, 0.08]], { seg: 9, tint: 0x54585a });
  bit(g, "paint", [x - 0.38, x + 0.22, y - 0.09, y + 0.09, z + 0.69, z + 0.715], BRASS, "z"); write(g, plate(x), [x - 0.08, y, z + 0.718], [1, 0, 0], [0, 1, 0], 0.09, INK, { middle: true });
}
const plate = (x: number) => (x < 15 ? "OLD MAUD" : "ETHEL");
/** An upright sand filter, looking toward -z, with its number on it. */
export function filter(g: Kit, x: number, y: number, z: number, tint: number, no: string, l: Luck) {
  const dark = blend(tint, 0x101010, 0.55), seg = 20; lathe(g, "paint", [x, y, z], [[0.95, 0.1], [0.95, 2.4], [0.88, 2.58], [0.62, 2.72], [0.3, 2.79]], { seg, tint }); lathe(g, "concrete", [x, y, z], [[0.97, 0], [0.97, 0.1], [0.94, 0.12]], { seg, tint: 0xc8c0b4 });
  for (const h of [0.3, 1.25, 2.2]) lathe(g, "paint", [x, y + h, z], [[0.952, 0], [0.968, 0.04], [0.952, 0.08]], { seg, tint: dark });
  const f = z - 0.94; lathe(g, "paint", [x, y + 1.66, f + 0.06], [[0.27, 0], [0.27, 0.1], [0.22, 0.12], [0, 0.13]], { seg: 14, tint: dark, pitch: -PI / 2 }); for (let i = 0; i < 8; i++) { const a = ((i + 0.5) / 8) * PI * 2; lathe(g, "paint", [x + Math.cos(a) * 0.235, y + 1.66 + Math.sin(a) * 0.235, f - 0.04], [[0.024, 0], [0, 0.026]], { seg: 5, tint: STEEL, pitch: -PI / 2 }); } bit(g, "paint", [x - 0.09, x + 0.09, y + 1.645, y + 1.675, f - 0.1, f - 0.06], STEEL, "Z");
  rod(g, "paint", [x - 0.34, y + 0.75, f + 0.1], [x - 0.34, y + 0.75, f - 0.06], 0.05, COPPER, 8); wheel(g, [x - 0.34, y + 0.75, f - 0.06], "z", -1, 0.12, 0xb8402c); gauge(g, [x + 0.36, y + 1.0, f + 0.09], "z", -1, 0.1, l(-1.4, 1.2));
  face(g, "paint", [[x + 0.14, y + 0.78, f - 0.022], [x - 0.14, y + 0.78, f - 0.022], [x - 0.14, y + 1.06, f - 0.022], [x + 0.14, y + 1.06, f - 0.022]], WHITE); write(g, no, [x, y + 0.92, f - 0.026], [-1, 0, 0], [0, 1, 0], 0.18, INK, { middle: true });
}
/** A pump and its motor, bolted down on a brick bed that stands `high` with all of it. Long in x. */
export function pump(g: Kit, x: number, y: number, z: number, tint: number) {
  bit(g, "oldBrick", [x - 0.8, x + 0.8, y, y + 0.36, z - 0.45, z + 0.45], 0xe8d8cc, "y"); bit(g, "concrete", [x - 0.82, x + 0.82, y + 0.36, y + 0.42, z - 0.47, z + 0.47], 0xd8d0c4, "y"); bit(g, "paint", [x - 0.72, x + 0.66, y + 0.42, y + 0.47, z - 0.24, z + 0.24], DARK, "y"); const c = y + 0.72;
  lathe(g, "paint", [x - 0.7, c, z], [[0, 0], [0.17, 0.02], [0.23, 0.06], [0.23, 0.62], [0.17, 0.68], [0.05, 0.69], [0.05, 0.86]], { seg: 14, roll: -PI / 2, tint }); for (let i = 0; i < 7; i++) { const a = 0.45 + i * 0.375; bit(g, "paint", [x - 0.6, x - 0.12, c + Math.sin(a) * 0.23 - 0.012, c + Math.sin(a) * 0.23 + 0.02, z + Math.cos(a) * 0.24 - 0.012, z + Math.cos(a) * 0.24 + 0.012], blend(tint, 0x101010, 0.35), "xX"); }
  bit(g, "paint", [x - 0.6, x - 0.14, y + 0.47, y + 0.56, z - 0.17, z + 0.17], DARK, "yY"); lathe(g, "paint", [x + 0.38, c - 0.02, z - 0.16], [[0, 0], [0.24, 0], [0.27, 0.04], [0.27, 0.28], [0.24, 0.32], [0.1, 0.33], [0.1, 0.38], [0, 0.38]], { seg: 16, pitch: PI / 2, tint: 0x3f6a86 }); bit(g, "paint", [x + 0.2, x + 0.56, y + 0.47, y + 0.52, z - 0.18, z + 0.18], DARK, "y"); rod(g, "paint", [x + 0.56, c, z], [x + 0.56, y + 1.0, z], 0.08, 0x3f6a86, 10); disc(g, "paint", [x + 0.56, y + 1.0, z], "y", 0.12, STEEL, 10); lathe(g, "paint", [x + 0.56, y + 0.95, z], [[0.12, 0], [0.12, 0.05]], { seg: 10, tint: STEEL });
}
/** A locker for things nobody should breathe in, against whatever is behind it. It looks toward +z. */
export function crateCupboard(g: Kit, x: number, y: number, z0: number, z1: number, words: string) {
  bit(g, "paint", [x - 0.4, x + 0.4, y + 0.05, y + 0.86, z0, z1], 0x8a5a34, "yY"); bit(g, "paint", [x - 0.43, x + 0.43, y + 0.86, y + 0.9, z0 - 0.03, z1 + 0.03], 0x6a4028, "y"); bit(g, "paint", [x - 0.38, x + 0.38, y, y + 0.05, z0 + 0.03, z1 - 0.03], INK, "yY"); for (const s of [-1, 1]) { bit(g, "paint", [x + s * 0.195 - 0.18, x + s * 0.195 + 0.18, y + 0.1, y + 0.82, z1, z1 + 0.02], 0xa06c40, "z"); bit(g, "paint", [x + s * 0.05 - 0.012, x + s * 0.05 + 0.012, y + 0.42, y + 0.52, z1 + 0.02, z1 + 0.045], BRASS, "z"); }
  bit(g, "paint", [x - 0.3, x + 0.3, y + 0.62, y + 0.76, z1 + 0.02, z1 + 0.026], 0xe8c030, "z"); write(g, words, [x, y + 0.69, z1 + 0.029], [1, 0, 0], [0, 1, 0], 0.085, INK, { middle: true });
  for (const [u, w, h, t] of [[-0.26, 0.09, 0.24, 0xe8e4d8], [-0.05, 0.07, 0.17, 0x3a7a8a], [0.2, 0.1, 0.13, 0xb8402c]] as const) lathe(g, "paint", [x + u, y + 0.9, (z0 + z1) / 2], [[w, 0], [w, h * 0.75], [w * 0.4, h * 0.85], [w * 0.4, h], [0, h]], { seg: 8, tint: t });
}

/** The ticket booth you go round: panelled, with a brass rail to kick, a till and a bell on each side, and what it costs. */
export function booth(g: Kit, x0: number, x1: number, z0: number, z1: number, tint: number) {
  const box = [x0, x1, 0, 1.05, z0, z1] as const, mid = (z0 + z1) / 2; panelled(g, box, MAHOGANY, 4, 2); bit(g, "marble", [x0 - 0.1, x1 + 0.1, 1.05, 1.12, z0 - 0.12, z1 + 0.12], 0xffffff, "");
  for (const s of [-1, 1]) { const z = s < 0 ? z0 - 0.1 : z1 + 0.1; rod(g, "paint", [x0 + 0.05, 0.16, z], [x1 - 0.05, 0.16, z], 0.025, BRASS, 7); for (const x of [x0 + 0.3, 0, x1 - 0.3]) bit(g, "paint", [x - 0.015, x + 0.015, 0.15, 0.17, Math.min(z, s < 0 ? z0 : z1), Math.max(z, s < 0 ? z0 : z1)], BRASS, "zZ"); }
  for (const x of [x0 + 0.06, 0, x1 - 0.06]) for (const z of [z0 + 0.06, z1 - 0.06]) { bit(g, "paint", [x - 0.042, x + 0.042, 1.12, 2.35, z - 0.042, z + 0.042], MAHOGANY, "yY"); bit(g, "paint", [x - 0.06, x + 0.06, 1.12, 1.2, z - 0.06, z + 0.06], 0x9a5434, "y"); bit(g, "paint", [x - 0.06, x + 0.06, 2.27, 2.35, z - 0.06, z + 0.06], 0x9a5434, "Y"); }
  bit(g, "wood", [x0 + 0.03, x1 - 0.03, 2.342, 2.36, z0 + 0.03, z1 - 0.03], 0xc08058, "xXYzZ"); bit(g, "paint", [x0 - 0.04, x1 + 0.04, 2.35, 2.56, z0 - 0.04, z1 + 0.04], MAHOGANY, ""); bit(g, "paint", [x0 - 0.1, x1 + 0.1, 2.56, 2.62, z0 - 0.1, z1 + 0.1], 0x9a5434, "");
  for (const s of [-1, 1] as const) {
    const z = s < 0 ? z0 - 0.04 : z1 + 0.04, r: V3 = [s, 0, 0]; bit(g, "paint", [-0.72, 0.72, 2.36, 2.55, Math.min(z, z + s * 0.02), Math.max(z, z + s * 0.02)], tint, s < 0 ? "Z" : "z"); write(g, "TICKETS", [0, 2.455, z + s * 0.024], r, [0, 1, 0], 0.13, CREAM, { middle: true });
    // the till, its bell, a roll of tickets, and what's owed
    const c = s * -0.75, f = mid + s * 0.62; bit(g, "paint", [c - 0.2, c + 0.2, 1.12, 1.24, f - 0.18, f + 0.18], 0x5a3420, "y"); bit(g, "paint", [c - 0.18, c + 0.18, 1.24, 1.42, f - 0.12, f + 0.1], BRASS, "y"); bit(g, "paint", [c - 0.15, c + 0.15, 1.42, 1.54, f - 0.05, f + 0.05], BRASS, "y"); face(g, "paint", s > 0 ? [[c - 0.12, 1.44, f + 0.052], [c + 0.12, 1.44, f + 0.052], [c + 0.12, 1.52, f + 0.052], [c - 0.12, 1.52, f + 0.052]] : [[c + 0.12, 1.44, f - 0.052], [c - 0.12, 1.44, f - 0.052], [c - 0.12, 1.52, f - 0.052], [c + 0.12, 1.52, f - 0.052]], 0xf4ecd8); write(g, s < 0 ? "2-3" : "NIL", [c, 1.48, f + s * 0.055], r, [0, 1, 0], 0.06, INK, { middle: true });
    for (let i = 0; i < 8; i++) bit(g, "paint", [c - 0.15 + (i % 4) * 0.09, c - 0.12 + (i % 4) * 0.09, 1.29 + (i > 3 ? 0.06 : 0), 1.32 + (i > 3 ? 0.06 : 0), Math.min(f + s * 0.1, f + s * 0.135), Math.max(f + s * 0.1, f + s * 0.135)], WHITE, s < 0 ? "Zx" : "zx"); bell(g, [s * 0.35, 1.12, f + s * 0.2]);
    lathe(g, "paint", [s * 0.75, 1.12, f + s * 0.1], [[0.09, 0], [0.09, 0.07], [0.03, 0.07], [0.03, 0.05]], { seg: 12, tint: 0xe88a7a }); cloth(g, [[s * 0.75 + 0.03, 1.123, f + s * 0.36], [s * 0.75 - 0.03, 1.123, f + s * 0.36], [s * 0.75 - 0.03, 1.123, f + s * 0.18], [s * 0.75 + 0.03, 1.123, f + s * 0.18]], 0xe88a7a);
  }
}
/** A price board on a wall. `r` is its right as you look at it, `n` the way it faces, `at` its middle. */
export function board(g: Kit, at: V3, r: V3, n: V3, wide: number, lines: readonly (readonly [string, string])[], title: string, tint: number) {
  const P = (u: number, v: number, d: number): V3 => [at[0] + r[0] * u + n[0] * d, at[1] + v, at[2] + r[2] * u + n[2] * d], h = 0.2 + lines.length * 0.085, w = wide / 2, q = (u0: number, u1: number, v0: number, v1: number, d: number, t: number) => face(g, "paint", [P(u0, v0, d), P(u1, v0, d), P(u1, v1, d), P(u0, v1, d)], t);
  q(-w - 0.05, w + 0.05, -h - 0.05, h + 0.05, 0.012, MAHOGANY); q(-w, w, -h, h, 0.016, CREAM); q(-w, w, h - 0.22, h, 0.019, tint); const m = g.mirrored ? -1 : 1; write(g, title, P(0, h - 0.11, 0.022), r, [0, 1, 0], 0.12, CREAM, { middle: true });
  lines.forEach(([a, b], i) => { const y = h - 0.33 - i * 0.17; for (const [t, side] of [[a, -1], [b, 1]] as const) { const long = t.length * 0.071 - 0.02; write(g, t, P(m * side * (w - 0.07 - long / 2), y, 0.02), r, [0, 1, 0], 0.1, INK, { middle: true }); } });
}
/** What people left behind and never asked for, on and beside a bench whose top is at `y`, against a wall that looks toward -z. */
export function lost(g: Kit, x: number, y: number, z: number, l: Luck) {
  const c = l.pick([0x8a5a34, 0x5a3a28]), u = x + 1.42; bit(g, "paint", [u - 0.3, u + 0.3, 0.01, 0.46, z - 0.24, z - 0.05], c, "y"); for (const e of [-0.18, 0.18]) bit(g, "paint", [u + e - 0.02, u + e + 0.02, 0.01, 0.465, z - 0.245, z - 0.045], 0x3a2418, "yxX"); bit(g, "paint", [u - 0.07, u + 0.07, 0.49, 0.51, z - 0.155, z - 0.135], 0x3a2418, ""); for (const e of [-0.26, 0.26]) bit(g, "paint", [u + e - 0.045, u + e + 0.045, 0.01, 0.07, z - 0.25, z - 0.04], BRASS, "y");
  lathe(g, "paint", [x - 0.04, y + 0.045, z - 0.55], [[0.075, 0.03], [0.07, 0], [0.075, -0.03], [0.11, -0.045], [0.12, 0], [0.11, 0.045], [0.075, 0.03]], { seg: 9, tint: 0xe87a28 }); duck(g, [x - 0.02, y, z - 0.25], l(2.4, 3.6), 1.5); rod(g, "paint", [x + 0.98, 0.02, z - 0.5], [x + 1.02, 0.7, z - 0.06], 0.035, l.pick([0x2a3a5a, 0x8a2a2a]), 6); rod(g, "paint", [x + 1.02, 0.7, z - 0.06], [x + 1.03, 0.92, z - 0.02], 0.013, 0xb08050, 5);
}
/** Tiles or boards along the foot of a room's walls, with a cap: each run is along x or z at a wall, from a to b, looking `dir`. */
export function dado(g: Kit, runs: readonly (readonly ["x" | "z", number, 1 | -1, number, number])[], y: number, h: number, tint: number, cap: number, s: "whiteTile" | "paint" = "whiteTile") {
  for (const [ax, at, dir, a, b] of runs) { const p = (d0: number, d1: number, y0: number, y1: number, t: number, q: string, m: "whiteTile" | "paint") => { const lo = Math.min(at + dir * d0, at + dir * d1), hi = Math.max(at + dir * d0, at + dir * d1), back = dir > 0 ? (ax === "x" ? "z" : "x") : ax === "x" ? "Z" : "X"; bit(g, m, ax === "x" ? [a, b, y0, y1, lo, hi] : [lo, hi, y0, y1, a, b], t, q + back); }; p(0, 0.009, y + 0.1, y + h, tint, "yY", s); p(0, 0.015, y + h, y + h + 0.05, cap, "", "paint"); }
}
/** A marble washstand with a basin, a jug and a mirror, on a wall that looks toward +z. */
export function washstand(g: Kit, x: number, z: number, tint: number, l: Luck) {
  own(g, l, () => { bit(g, "marble", [x - 0.42, x + 0.42, 0.8, 0.85, z, z + 0.42], 0xffffff, "z"); for (const e of [-0.34, 0.34]) { bit(g, "paint", [x + e - 0.025, x + e + 0.025, 0, 0.8, z + 0.34, z + 0.39], tint, "yY"); } bit(g, "paint", [x - 0.34, x + 0.34, 0.3, 0.33, z + 0.05, z + 0.38], tint, ""); });
  lathe(g, "paint", [x, 0.85, z + 0.21], [[0.11, 0], [0.16, 0.06], [0.2, 0.13], [0.185, 0.13], [0.12, 0.05], [0, 0.04]], { seg: 12, tint: 0xf6f4ee }); lathe(g, "paint", [x + 0.29, 0.85, z + 0.13], [[0.05, 0], [0.075, 0.08], [0.04, 0.16], [0.055, 0.22], [0, 0.2]], { seg: 9, tint: 0xf0ece4 }); bit(g, "paint", [x - 0.26, x + 0.26, 1.25, 1.85, z, z + 0.03], tint, "z"); bit(g, "paint", [x - 0.22, x + 0.22, 1.29, 1.81, z + 0.03, z + 0.034], 0xb8c8cc, "zxXyY");
}
/** A framed picture of the sea, from somebody who had seen it once, on a wall that looks toward +z. */
export function seascape(g: Kit, x: number, y: number, z: number, w: number, h: number, l: Luck) {
  const a = w / 2, b = h / 2, at = (u0: number, u1: number, v0: number, v1: number, d: number, t: number) => face(g, "paint", [[x + u0, y + v0, z + d], [x + u1, y + v0, z + d], [x + u1, y + v1, z + d], [x + u0, y + v1, z + d]], t), sea = l(-0.35, 0.1) * b, u = l(-0.4, 0.4) * a; bit(g, "paint", [x - a - 0.05, x + a + 0.05, y - b - 0.05, y + b + 0.05, z, z + 0.03], l.pick([MAHOGANY, BRASS, 0x3a2a20]), "z");
  at(-a, a, sea, b, 0.032, l.pick([0xa8c8d8, 0xe8b890, 0xd8d0b0])); at(-a, a, -b, sea, 0.032, l.pick([0x2f6a86, 0x3f7a70])); at(-a, a, -b, -b + 0.05, 0.034, 0xe0c890); disc(g, "paint", [x - u, y + b * 0.5, z + 0.034], "z+", 0.05, 0xf8e8b0, 9); at(u - 0.09, u + 0.09, sea - 0.03, sea + 0.02, 0.034, 0x7a3c26); face(g, "paint", [[x + u - 0.07, y + sea + 0.03, z + 0.034], [x + u + 0.08, y + sea + 0.03, z + 0.034], [x + u, y + sea + 0.2, z + 0.034]], 0xf4f0e4);
}
