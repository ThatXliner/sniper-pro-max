/** The close-up side of the street, the coal lane and the roofs. Only drawn. */
import type { Kit } from "../../kit";
import type { V3 } from "../../parts/forms";
import { blend, lathe, luck, near, type Luck } from "../../parts/hand";
import { rgb } from "../../parts/mesh";
import { write } from "../../parts/odds";
import { bit, disc, face, rod } from "./draw";
import { BRASS, STEEL } from "./pool";

const INK = 0x2a3036, PI = Math.PI;

/** Paving laid in four courses between z0 and z1, no two stones quite alike, with kerbstones along z1. */
export function pavement(g: Kit, x0: number, x1: number, z0: number, z1: number, kerb: number) {
  bit(g, "slab", [x0, x1, -0.2, -0.012, z0, z1], 0x8a8078, "xXyzZ"); bit(g, "slab", [x0, x1, -0.2, 0.003, z1 - 0.02, kerb - 0.012], 0x8a8078, "xXyz"); const d = (z1 - z0) / 4, l = luck([x0, 0, z0], 2);
  for (let r = 0; r < 4; r++) for (let x = x0 - l(0, 0.8); x < x1 - 0.1;) { const w = l(0.95, 1.5), a = Math.max(x0, x), b = Math.min(x1, x + w - 0.014); if (b - a > 0.05) bit(g, "concrete", [a, b, -0.1, 0, z0 + d * r, z0 + d * (r + 1) - 0.014], near(l, l.one(9) ? 0x9a928a : 0xccc2b6, 0.1), "xXyzZ", { slide: l(0, 5) }); x += w; }
  for (let x = x0; x < x1;) { const w = l(1, 1.4), b = Math.min(x1, x + w - 0.012); bit(g, "concrete", [x, b, -0.2, 0.015, z1, kerb], near(l, 0xb8b2a8, 0.1), "xXyz", { slide: l(0, 5) }); x += w; }
}
/** A drain in the gutter, long in x. */
export function gully(g: Kit, x: number, y: number, z: number) { bit(g, "paint", [x - 0.3, x + 0.3, y, y + 0.012, z - 0.18, z + 0.18], 0x101214, "xXyzZ"); for (let i = 0; i < 7; i++) bit(g, "paint", [x - 0.29 + i * 0.09, x - 0.25 + i * 0.09, y, y + 0.022, z - 0.17, z + 0.17], 0x50565a, "xXyzZ"); for (const e of [-1, 1]) bit(g, "paint", [x - 0.33, x + 0.33, y, y + 0.024, z + e * 0.185 - 0.02, z + e * 0.185 + 0.02], 0x50565a, "xXyz"); }
/** An iron lid in the road, with the town's own pattern on it. */
export function manhole(g: Kit, x: number, y: number, z: number) { disc(g, "paint", [x, y + 0.012, z], "y", 0.38, 0x24282a, 18); lathe(g, "paint", [x, y, z], [[0.4, 0.012], [0.4, 0.02], [0.35, 0.02]], { seg: 18, tint: 0x5a6064 }); for (let i = 0; i < 5; i++) for (const e of [-1, 1]) { const u = -0.24 + i * 0.12, h = Math.sqrt(0.105 - u * u) - 0.02; bit(g, "paint", [x + u - 0.035, x + u + 0.035, y, y + 0.02, e < 0 ? z - h : z + 0.02, e < 0 ? z - 0.02 : z + h], 0x5a6064, "xXyzZ"); } }
/** The grating round the foot of a street tree. */
export function treeGrate(g: Kit, x: number, z: number) {
  bit(g, "paint", [x - 0.65, x + 0.65, -0.02, 0.05, z - 0.65, z + 0.65], 0x4a5054, "y"); for (let i = 0; i < 16; i++) { const a = ((i + 0.5) / 16) * PI * 2, c = Math.cos(a), s = Math.sin(a), out = Math.min(0.58 / Math.max(Math.abs(c), Math.abs(s)), 0.72), P = (r: number, w: number): V3 => [x + c * r - s * w, 0.054, z + s * r + c * w]; face(g, "paint", [P(0.4, 0.028), P(out, 0.028), P(out, -0.028), P(0.4, -0.028)], 0x0e1012); }
}
/** Uprights with spear heads, every `step` along x, joined by a rail. */
export function spears(g: Kit, x0: number, x1: number, step: number, y: number, h: number, z: number, tint: number) {
  for (let x = x0; x < x1; x += step) { bit(g, "paint", [x - 0.0175, x + 0.0175, y, y + h, z - 0.0175, z + 0.0175], tint, "yY"); lathe(g, "paint", [x, y + h, z], [[0.042, 0], [0, 0.15]], { seg: 4, tint: blend(tint, 0xb8924c, 0.5) }); }
  bit(g, "paint", [x0 - 0.4, x1, y + h - 0.1, y + h - 0.05, z - 0.03, z + 0.03], tint, "xX"); bit(g, "paint", [x0 - 0.4, x1, y + 0.1, y + 0.14, z - 0.025, z + 0.025], tint, "xX");
}
/** Words painted on a wall a long time ago, line by line. `r` is the wall's right as you look at it. */
export function painted(g: Kit, lines: readonly string[], [x, y, z]: V3, r: V3, high: number, tint: number, l: Luck) { lines.forEach((t, i) => write(g, t, [x, y - i * high * 1.35, z], r, [0, 1, 0], high, near(l, tint, 0.08), { middle: true, thick: high * 0.17, s: "limewash" })); }
/** Stone round a doorway in a wall that looks toward -x, and a step across it. */
export function doorway(g: Kit, x: number, inside: number, z: number, w: number, h: number) {
  const s = w / 2; for (const e of [-1, 1]) for (let i = 0; i < 5; i++) { const y = (h / 5) * i, wide = i % 2 ? 0.2 : 0.34; bit(g, "limewash", [x - 0.05, x + 0.06, y, y + h / 5 - 0.012, e < 0 ? z - s - wide : z + s, e < 0 ? z - s : z + s + wide], i % 2 ? 0xd8ccb8 : 0xe8dccb, "yX", { slide: i }); }
  bit(g, "limewash", [x - 0.07, x + 0.06, h, h + 0.32, z - s - 0.4, z + s + 0.4], 0xe8dccb, "X"); bit(g, "limewash", [x - 0.11, x + 0.02, h + 0.06, h + 0.4, z - 0.15, z + 0.15], 0xd8ccb8, "X"); bit(g, "marble", [x - 0.1, inside, -0.05, 0.03, z - s, z + s], 0xe0d8c8, "yzZ");
}
/** A box of louvres on a flat roof, with a lid that keeps the rain out. */
export function louvres(g: Kit, x: number, y: number, z: number, [w, h, d]: V3, tint: number) {
  const a = w / 2, b = d / 2; bit(g, "paint", [x - a + 0.05, x + a - 0.05, y, y + h, z - b + 0.05, z + b - 0.05], 0x14181a, "yY"); for (const s of [-1, 1]) for (const e of [-1, 1]) bit(g, "paint", [x + s * a - (s > 0 ? 0.08 : 0), x + s * a + (s > 0 ? 0 : 0.08), y, y + h + 0.08, z + e * b - (e > 0 ? 0.08 : 0), z + e * b + (e > 0 ? 0 : 0.08)], tint, "yY");
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const y0 = y + 0.1 + i * 0.14, y1 = y0 + 0.13, p = a - 0.08, q = b - 0.08, F: V3[] = [[x - s * p * -1, y0, z + s * b], [x - s * p, y0, z + s * b], [x - s * p, y1, z + s * (b - 0.05)], [x + s * p, y1, z + s * (b - 0.05)]], S: V3[] = [[x + s * a, y0, z - s * q], [x + s * a, y0, z + s * q], [x + s * (a - 0.05), y1, z + s * q], [x + s * (a - 0.05), y1, z - s * q]]; const t = blend(tint, 0x000000, i % 2 ? 0.08 : 0); face(g, "paint", [...F].reverse(), t); face(g, "paint", [...S].reverse(), t); }
  bit(g, "paint", [x - a - 0.02, x + a + 0.02, y, y + 0.1, z - b - 0.02, z + b + 0.02], blend(tint, 0x000000, 0.2), "yY"); bit(g, "paint", [x - a - 0.15, x + a + 0.15, y + 1.05, y + 1.09, z - b - 0.15, z + b + 0.15], blend(tint, 0xffffff, 0.15), ""); bit(g, "paint", [x - a + 0.05, x + a - 0.05, y + 1.09, y + 1.14, z - b + 0.05, z + b - 0.05], tint, "y"); for (const u of [-0.45, 0, 0.45]) bit(g, "paint", [x + u - 0.012, x + u + 0.012, y + 1.13, y + 1.17, z - b + 0.05, z + b - 0.05], blend(tint, 0xffffff, 0.25), "y");
}
/** A painted chest with a lid, straps and a handle at each end, its front toward `dir` along z, and what's in it written on it. */
export function chest(g: Kit, x: number, y: number, z: number, [w, h, d]: V3, dir: 1 | -1, tint: number, words: string) {
  const a = w / 2, b = d / 2, lid = y + h - 0.14, f = z + dir * b, F = (o0: number, o1: number) => [Math.min(f + dir * o0, f + dir * o1), Math.max(f + dir * o0, f + dir * o1)] as const, back = dir > 0 ? "z" : "Z"; bit(g, "paint", [x - a + 0.02, x + a - 0.02, y, lid, z - b + 0.02, z + b - 0.02], tint, "yY"); bit(g, "paint", [x - a, x + a, y, y + 0.08, z - b, z + b], blend(tint, 0x000000, 0.35), "y"); bit(g, "paint", [x - a - 0.015, x + a + 0.015, lid + 0.012, y + h, z - b - 0.015, z + b + 0.015], blend(tint, 0xffffff, 0.12), "");
  for (const u of [-a + 0.2, a - 0.2]) { bit(g, "paint", [x + u - 0.035, x + u + 0.035, y + 0.08, y + h - 0.02, ...F(-0.02, 0.022)], INK, "yY" + back); bit(g, "paint", [x + u - 0.035, x + u + 0.035, y + h, y + h + 0.008, z - b - 0.02, z + b + 0.02], INK, "y"); } bit(g, "paint", [x - 0.05, x + 0.05, lid - 0.1, lid + 0.04, ...F(-0.02, 0.028)], BRASS, back); for (const s of [-1, 1]) bit(g, "paint", [s < 0 ? x - a - 0.05 : x + a - 0.02, s < 0 ? x - a + 0.02 : x + a + 0.05, y + h * 0.55, y + h * 0.55 + 0.04, z - 0.12, z + 0.12], STEEL, s < 0 ? "X" : "x");
  write(g, words, [x, y + h * 0.42, f - dir * 0.016], [dir, 0, 0], [0, 1, 0], 0.15, 0xf0e8d4, { middle: true });
}
/** A tin of paint with its handle down, open, and a brush across one of them. */
export function paintTin(g: Kit, p: V3, tint: number, brush: boolean) { lathe(g, "paint", p, [[0.13, 0], [0.13, 0.26], [0.14, 0.27], [0.12, 0.275], [0.118, 0.225], [0, 0.225]], { seg: 12, tint: (_, j) => (j < 4 ? [0.42, 0.43, 0.44] : rgb(tint)) }); lathe(g, "paint", p, [[0.132, 0.06], [0.132, 0.2]], { seg: 12, tint }); if (brush) { rod(g, "paint", [p[0] - 0.2, p[1] + 0.29, p[2] + 0.02], [p[0] + 0.03, p[1] + 0.285, p[2] - 0.02], 0.013, 0xb07a48, 5); bit(g, "paint", [p[0] + 0.03, p[0] + 0.14, p[1] + 0.272, p[1] + 0.3, p[2] - 0.05, p[2] + 0.015], tint, ""); } }
