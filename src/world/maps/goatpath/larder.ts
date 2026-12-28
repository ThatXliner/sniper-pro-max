import type { Kit } from "../../kit";
import { near, uneven, type Luck } from "../../parts/hand";
import { add, limb, mix, rgb, type V2, type V3 } from "../../parts/mesh";
import { bird, blade } from "../../parts/odds";
import { lathe, scrap, stick } from "./turn";

/** What gets put by for the winter, and what it's kept in. All of it is only looked at. */
const TAU = Math.PI * 2, by = (c: V3, f: number): V3 => [c[0] * f, c[1] * f, c[2] * f], SMOOTH = { solid: false, soup: false, crease: -0.3 } as const;

export type Crop = "figs" | "tomatoes" | "apricots" | "peppers";
/** One of what's drying, lying at `p`. 18 to 21 triangles. */
export function dried(g: Kit, l: Luck, crop: Crop, p: V3) {
  const yaw = l(0, TAU), hex = { figs: [0x3c2030, 0x50303e, 0x58503a], tomatoes: [0xb8301c, 0xc84a2a, 0x9a2818], apricots: [0xe09030, 0xd87a28, 0xe8a848], peppers: [0xb02418, 0xc83a1c, 0x7a1c14] }[crop], c = rgb(near(l, l.pick(hex), 0.1));
  if (crop === "figs") { const r = l(0.05, 0.068); lathe(g, "cloth", p, [[r * 0.8, 0], [r, r * 0.7], [0, r * 1.6]], { seg: 6, yaw, roll: l(-0.4, 0.4), pitch: l(-0.4, 0.4), tint: (_, j) => by(c, [0.6, 1, 1.5][j]!) }); }
  else if (crop === "peppers") limb(g, "paint", [[-0.09, 0.02, 0], [0, 0.032, 0.015], [0.1, 0.018, -0.02]].map(([x, y, z]): V3 => [p[0] + Math.cos(yaw) * x! - Math.sin(yaw) * z!, p[1] + y!, p[2] + Math.sin(yaw) * x! + Math.cos(yaw) * z!]), (t) => mix(0.03, 0.006, t), 4, { ...SMOOTH, tint: (_, j) => by(c, 1 - j * 0.15) });
  else { const r = l(0.055, 0.075), wet = rgb(crop === "tomatoes" ? 0xe06a48 : 0xf4c070), pip = rgb(crop === "tomatoes" ? 0xf0c890 : 0x9a5a24), w = uneven(l, 0.1); lathe(g, "paint", p, [[r * 0.85, 0], [r, r * 0.35], [r * 0.4, r * 0.3], [0, r * 0.2]], { seg: 6, yaw, dent: w, tint: (u, j) => (j < 2 ? by(c, j ? 1 : 0.6) : j === 2 ? (Math.round(u * 6) % 2 ? wet : by(wet, 0.75)) : pip) }); }
}
/** A low table of canes with a cloth on it, two metres long, and the crop laid out in rows by somebody who got bored. Something has been at it. */
export function tray(g: Kit, l: Luck, x: number, y: number, z: number, crop: Crop) {
  const wood = near(l, 0xc8b090, 0.06), T = y + 0.31, dark = near(l, 0xa89070, 0.06);
  for (const a of [-0.9, 0.9]) for (const b of [-0.46, 0.46]) g.box("wood", x + a, y, z + b, 0.07, 0.3, 0.07, { bevel: 0, tint: dark }); for (const b of [-0.52, 0.52]) g.box("wood", x, y + 0.21, z + b, 2, 0.13, 0.04, { bevel: 0, tint: wood }); for (const a of [-0.98, 0.98]) g.box("wood", x + a, y + 0.21, z, 0.04, 0.13, 1, { bevel: 0, tint: wood });
  scrap(g, [[x - 0.96, y + 0.29, z + 0.5], [x + 0.96, y + 0.29, z + 0.5], [x + 0.96, y + 0.29, z - 0.5], [x - 0.96, y + 0.29, z - 0.5]], 0x9a8458); for (let i = 0; i < 9; i++) stick(g, "thatch", [x - 0.96, T, z - 0.46 + i * 0.115], [x + 0.96, T, z - 0.46 + i * 0.115], 0.035, 0.03, near(l, 0xd8c498, 0.1));
  // the cloth doesn't quite cover it
  const c = l(-0.05, 0.05), e = l(0.03, 0.12), hem = [0xf4ece0, 0xe8dcc8, 0xdfe6ea][Math.floor(l(0, 3))]!; scrap(g, [[x - 0.88, T + 0.018, z + 0.45 + c], [x + 0.9 - e, T + 0.018, z + 0.44], [x + 0.9, T + 0.018, z - 0.45 + c], [x - 0.9 + e, T + 0.018, z - 0.44]], hem); scrap(g, [[x + 0.3, T + 0.016, z + 0.44], [x + 0.75, T + 0.016, z + 0.44], [x + 0.72, y + 0.12, z + 0.555], [x + 0.32, y + 0.17, z + 0.555]], hem);
  const eaten = l(-0.7, 0.7), rows = 4, cols = 8; for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const px = x - 0.79 + i * 0.225 + l(-0.05, 0.05), pz = z - 0.35 + j * 0.23 + l(-0.045, 0.045); if (Math.hypot(px - x - eaten, (pz - z - 0.35) * 0.8) < 0.24) continue; dried(g, l, crop, [px, T + 0.02, pz]); }
  if (l.one(3)) dried(g, l, crop, [x + eaten, y, z + 0.75]); if (l.one(2)) bird(g, [x + eaten, T + 0.02, z + 0.33], l(0, TAU), 1.1, 0x6a5238, 0xb8a488);
}
/** A jar you could hide in. Oil, water, or nobody has looked. 230 triangles. */
export function pithos(g: Kit, l: Luck, x: number, y: number, z: number) {
  const s = l(0.94, 1.03), hex = l.pick([0xc87a50, 0xb86a44, 0xd09468, 0xc87a50, 0xe4dccc]), c = rgb(near(l, hex, 0.06)), band = rgb(l.pick([0xe8d4b4, 0x4a3a34, 0x3f6f9a])), marks = l.one(2), yaw = l(0, TAU), run = l(0, 1), full = l.one(2), w = uneven(l, 0.012), line: V2[] = [[0.2, 0], [0.37, 0.32], [0.4, 0.52], [0.36, 0.7], [0.22, 0.86], [0.255, 0.955], [0.245, 0.985], [0.175, 0.97], [0.17, 0.86], [0, 0.85]];
  lathe(g, "paint", [x, y, z], line.map(([r, h]): V2 => [r * s, h * s]), { seg: 12, yaw, dent: (u, j) => (j < 7 ? w(u, j) : 1), tint: (u, j) => { if (j > 7) return full ? [0.03, 0.05, 0.05] : [0.03, 0.015, 0.01]; const near = Math.abs(((u - run + 1.5) % 1) - 0.5), wet = near < 0.09 && j > 0 && j < 7 ? 0.62 : 1, low = j < 1 ? 0.62 : 1; return marks && (j === 2 || j === 4) ? by(band, low) : by(c, wet * low * (0.94 + 0.1 * Math.sin(u * TAU * 2 + j))); } });
  for (const e of [0, Math.PI]) { const a = yaw + e, P = (r: number, h: number): V3 => [x + Math.cos(a) * r * s, y + h * s, z + Math.sin(a) * r * s]; limb(g, "paint", [P(0.21, 0.9), P(0.33, 0.93), P(0.39, 0.84), P(0.33, 0.72)], () => 0.026, 4, { ...SMOOTH, tint: () => by(c, 0.9) }); }
  const top = l(); if (top < 0.35) { lathe(g, "wood", [x, y + 0.985 * s, z], [[0.27, 0], [0.27, 0.03], [0, 0.03]], { seg: 10, tint: 0xb89a70 }); stick(g, "wood", [x - 0.16, y + 1.04 * s, z], [x + 0.16, y + 1.04 * s, z], 0.05, 0.04, 0xa08058); } else if (top < 0.5) for (let i = 0; i < 9; i++) blade(g, [x, y + 0.86, z], i * 2.4, l(0.35, 0.6), l(0.15, 0.4), 0.02, near(l, 0x6a8f48, 0.15));
}
/** Garlic, onions or peppers, plaited and hung from `p`. 60 to 90 triangles. */
export function string(g: Kit, l: Luck, p: V3, long = 0.6, what: "garlic" | "peppers" = "garlic") { const n = Math.round(long * 12); scrap(g, [add(p, [-0.012, 0.03, 0]), add(p, [0.012, 0.03, 0]), add(p, [0.02, -long, 0.02]), add(p, [-0.02, -long, 0.02])], 0xc8b480); for (let i = 0; i < n; i++) { const q = add(p, [(i % 2 ? 1 : -1) * l(0.015, 0.04), -0.05 - (i / n) * long, 0.03 + l(0, 0.03)]); if (what === "garlic") lathe(g, "paint", q, [[0.01, -0.03], [0.036, 0], [0, 0.05]], { seg: 5, yaw: l(0, 6), tint: (_, j) => (j === 1 ? [0.75, 0.68, 0.58] : [0.55, 0.42, 0.36]) }); else lathe(g, "paint", q, [[0, -0.12], [0.022, -0.02], [0, 0.01]], { seg: 4, yaw: l(0, 6), roll: l(-0.35, 0.35), tint: near(l, 0xb82818, 0.15) }); } }
/** Loaves, round or long. 24 to 40 triangles. */
export function loaf(g: Kit, l: Luck, p: V3, o: { long?: boolean; yaw?: number } = {}) { const c = rgb(near(l, 0xc08848, 0.12)), yaw = o.yaw ?? l(0, TAU), r = l(0.1, 0.13); if (o.long) limb(g, "cloth", [-0.27, -0.2, 0.02, 0.21, 0.27].map((t): V3 => [p[0] + Math.cos(yaw) * t, p[1] + 0.04, p[2] + Math.sin(yaw) * t]), (t) => (t < 0.05 || t > 0.95 ? 0.015 : 0.05), 5, { ...SMOOTH, tint: (i, j) => by(c, (j % 2 ? 1.2 : 0.85) * (i > 2 ? 0.7 : 1)) }); else lathe(g, "cloth", p, [[r * 0.8, 0], [r, r * 0.35], [r * 0.6, r * 0.75], [0, r * 0.85]], { seg: 8, yaw, tint: (u, j) => by(c, j === 0 ? 0.6 : j === 3 || (j === 2 && Math.round(u * 8) % 2) ? 1.5 : 0.95) }); }
/** Hung from a line by its head, with its arms going brown. 130 triangles. */
export function octopus(g: Kit, l: Luck, x: number, y: number, z: number) {
  const hex = near(l, l.pick([0xb06a5a, 0xa85a58, 0xb87a60]), 0.08), c = rgb(hex), s = l(0.88, 1.1), yaw = l(0, TAU); lathe(g, "cloth", [x, y, z], [[0.05, -0.36], [0.052, -0.3], [0.09, -0.2], [0.095, -0.09], [0.05, 0], [0, 0.015]].map(([r, h]): V2 => [r! * s, h! * s]), { seg: 7, yaw, tint: (u, j) => by(c, 0.8 + 0.25 * Math.sin(u * 19 + j * 2)) });
  for (const e of [-1, 1]) { const a = yaw + 0.5 + e * 0.5, p: V3 = [x + Math.cos(a) * 0.058 * s, y - 0.285 * s, z + Math.sin(a) * 0.058 * s]; lathe(g, "paint", p, [[0.014, -0.014], [0.014, 0.012], [0, 0.018]], { seg: 4, tint: 0x18100e }); }
  for (let i = 0; i < 8; i++) { const a = yaw + (i / 8) * TAU, L = l(0.4, 0.66) * s, out = l(0.07, 0.15), curl = l(-0.12, 0.12), P = (r: number, h: number, t = 0): V3 => [x + Math.cos(a + t) * r, y - h, z + Math.sin(a + t) * r]; limb(g, "cloth", [P(0.035, 0.33 * s), P(out, 0.33 * s + L * 0.45), P(out * 0.7, 0.33 * s + L * 0.85, curl * 3), P(out * 0.7 + 0.05, 0.33 * s + L, curl * 6)], (t) => mix(0.022, 0.005, t), 3, { ...SMOOTH, tint: (k, j) => by(c, k === 0 ? 1.45 : 0.85 - j * 0.07) }); }
  scrap(g, [[x - 0.012, y + 0.05, z + 0.02], [x + 0.012, y + 0.05, z + 0.02], [x + 0.01, y - 0.05, z + 0.035], [x - 0.01, y - 0.05, z + 0.035]], 0xd8c098);
}
/** Whole fish on a string, or on a slab. 26 triangles. */
export function fish(g: Kit, l: Luck, p: V3, to: V3, s = 1, tint = 0x8aa0ac) { const c = rgb(near(l, tint, 0.08)), d: V3 = [to[0] - p[0], to[1] - p[1], to[2] - p[2]], at = (t: number): V3 => add(p, d, t), L = Math.hypot(...d), r = L * 0.14 * s; limb(g, "paint", [at(0), at(0.18), at(0.45), at(0.82)], (t) => (t < 0.1 ? 0.2 : t < 0.5 ? 0.95 : t < 0.8 ? 1 : 0.22) * r, 5, { ...SMOOTH, tint: (i, j) => (j === 0 ? by(c, 0.6) : i > 2 ? [0.7, 0.72, 0.7] : c) }); const flatly = Math.abs(d[1]) > L * 0.5, e: V3 = flatly ? [r * 1.1, 0, 0] : [0, r * 0.3, r * 1.1]; scrap(g, [at(0.8), add(at(1), e), add(at(0.94), [0, 0, 0]), add(at(1), e, -1)], near(l, tint, 0.1)); }
