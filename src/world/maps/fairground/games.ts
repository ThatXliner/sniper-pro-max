import type { Kit } from "../../kit";
import { luck, near, turned, type Luck } from "../../parts/hand";
import { mix, rgb, type V2, type V3 } from "../../parts/mesh";
import { write } from "../../parts/odds";
import { TAU, barber, canopy, dim, ring, round, wrap } from "./bends";
import { button, hullOf, leaps, machine } from "../../parts/machine";
import { loose } from "../../parts/loose";
import { globe, goldfish, notice, prize, sweets } from "./toys";
import { flat, lathe, tube } from "./quick";

/** The hoopla and the strength machine, as seen. What's solid is in stands.ts. */
const GOLD = 0xe0a63c, CREAM = 0xf4e8cc, INK = 0x2a2426, show = { solid: false, bevel: 0 } as const;

/** A wooden hoop lying at `at`, tipped over by `tip`. 72 triangles. */
export function band(g: Kit, at: V3, r: number, tint: number, yaw = 0, tip = 0) { const { put } = turned(at, yaw, tip); tube(g, "enamel", Array.from({ length: 12 }, (_, i): V3 => put([Math.cos((i / 11) * TAU) * r, 0.008, Math.sin((i / 11) * TAU) * r])), () => 0.009, 3, { tint }); }
/** A goldfish in a bowl, going round. 110 triangles. */
function bowl(g: Kit, p: V3, yaw: number, l: Luck) {
  const r = 0.115, y = 0.1; lathe(g, "enamel", p, [[0.06, 0], [0.09, 0.03], [r, 0.1], [0.098, 0.16]], { seg: 12, tint: (_, j) => dim([0.24, 0.5, 0.55], [0.7, 0.85, 1.05, 1.2][j]!) }); lathe(g, "enamel", p, [[0.098, 0.16], [0.075, 0.195], [0.088, 0.21], [0.07, 0.2], [0.09, 0.158], [0, 0.156]], { seg: 12, tint: (_, j) => (j > 4 ? [0.5, 0.78, 0.8] : [0.62, 0.72, 0.72]) });
  const a0 = yaw + l(-0.3, 0.3), P = (u: number, v: number): V3 => { const a = a0 - u / r, q = Math.sqrt(Math.max(0, 1 - (v / 0.13) ** 2)) * r + 0.004; return [p[0] + Math.cos(a) * q, p[1] + y + v, p[2] + Math.sin(a) * q]; }, f = (pts: V2[], t: number) => flat(g, "enamel", pts.map(([u, v]) => P(u, v)), t, false); f([[-0.045, 0], [-0.015, -0.022], [0.02, -0.018], [0.038, 0.002], [0.02, 0.02], [-0.015, 0.02]], 0xf07820); f([[-0.04, 0], [-0.075, -0.022], [-0.062, 0], [-0.075, 0.024]], 0xf8a040); f([[-0.01, 0.018], [0.014, 0.018], [-0.008, 0.036]], 0xf8a040); f([[0.018, 0.003], [0.026, 0.003], [0.022, 0.011]], INK);
}
export function hoops(g: Kit, c1: number, c2: number) {
  const l = luck([0, 0, 0], 95), R = 1.75, a = rgb(c1), b = rgb(c2), gold = rgb(GOLD), wood = 0xe0c49c; wrap(g, "paint", 32, () => [[R + 0.03, 0], [R + 0.03, 0.1], [R + 0.015, 0.11], [R + 0.015, 0.84], [R + 0.05, 0.88]], (i, j) => (j < 2 ? [0.1, 0.07, 0.06] : j === 3 ? gold : Math.floor(i / 2) % 2 ? a : b)); wrap(g, "woodLight", 32, () => [[R + 0.05, 0.9], [R + 0.095, 0.915], [R + 0.095, 0.955], [R + 0.07, 0.972]], () => rgb(wood));
  // boards laid like a cake, each slice from another plank, with rings where glasses stood
  for (let i = 0; i < 16; i++) { const p = (i / 16) * TAU, q = p + TAU / 16, m = (p + q) / 2, c = Math.cos(m), s = Math.sin(m), f = [ring(q, 0.4, 0.972), ring(q, R + 0.075, 0.972), ring(m, R + 0.075, 0.972), ring(p, R + 0.075, 0.972), ring(p, 0.4, 0.972)]; g.poly("woodLight", f, [0, 1, 0], f.map((v): V2 => [v[0] * -s + v[2] * c + i * 0.37, v[0] * c + v[2] * s]), near(l, wood, 0.12), false, false); }
  // the middle: a striped pole with a skirt, and the rules
  lathe(g, "enamel", [0, 0.97, 0], [[0.6, 0], [0.6, 0.05], [0.53, 0.09], [0.47, 0.12], [0.47, 1.6], [0.53, 1.66], [0.53, 1.75], [0.42, 1.83]], { seg: 20, from: 4, tint: GOLD }); lathe(g, "enamel", [0, 0.97, 0], [[0.6, 0], [0.6, 0.05], [0.53, 0.09], [0.47, 0.12]], { seg: 20, tint: GOLD }); barber(g, "paint", 0.462, 20, 0.36, 0.72, [CREAM, c1], () => [1.06, 2.6]); wrap(g, "enamel", 20, () => [[0.478, 2.02], [0.478, 2.36]], () => rgb(c1), 0.2); wrap(g, "enamel", 20, () => [[0.478, 1.99], [0.49, 2.0], [0.49, 2.015], [0.478, 2.02]], () => gold, 0.2); wrap(g, "enamel", 20, () => [[0.478, 2.36], [0.49, 2.365], [0.49, 2.38], [0.478, 2.39]], () => gold, 0.2);
  for (const m of [0.9, 0.9 + Math.PI]) round(g, "HOOPLA", m, 0.484, 2.19, 0.2, 0xffe6b0, { l, thick: 0.034 }); for (const m of [0.9 + Math.PI / 2, 0.9 + Math.PI * 1.5]) round(g, "3 A GO", m, 0.484, 2.19, 0.115, 0xffe6b0, { l, thick: 0.02 });
  // prizes on drums, a price on each, and the hoops that missed
  for (let i = 0; i < 9; i++) {
    const m = i * 0.698, tall = 0.12 + (i % 3) * 0.12, p = ring(m, 1.05 + (i % 2) * 0.25, 0.972), tint = [c1, CREAM, 0xe0a63c, 0x3d6ea0][(i * 3) % 4]!, up: V3 = [p[0], p[1] + tall, p[2]]; lathe(g, "paint", p, [[0.145, 0], [0.14, tall - 0.03], [0.156, tall - 0.028], [0.156, tall], [0, tall]], { seg: 12, tint: (u, j) => (j < 2 ? dim(rgb(tint), Math.round(u * 12) % 2 && i % 2 ? 0.75 : 1) : j === 4 ? dim(rgb(tint), 0.7) : gold) });
    if (i % 3 === 1) { if (i === 4) sweets(g, up, l, 0xe05a3a); else loose(g, goldfish, (q) => bowl(q, up, m, l)); } else if (i % 3 === 2) prize(g, up, Math.PI / 2 - m + l(-0.3, 0.3), 0.25, l);
    if (l.one(2)) band(g, [p[0] + l(-0.03, 0.03), p[1] + 0.012, p[2] + l(-0.03, 0.03)], 0.2, l.pick([c1, 0x3d6ea0, GOLD]), l(0, 6), l.one(2) ? 0.09 : 0); else if (i % 3) band(g, [p[0] + Math.cos(m) * 0.2, p[1], p[2] + Math.sin(m) * 0.2], 0.13, l.pick([c1, 0x3d6ea0, GOLD]));
  }
  // a stack for the next customer
  const s = ring(3.6, 1.55, 0.972); for (let i = 0; i < 5; i++) band(g, [s[0] + l(-0.015, 0.015), s[1] + i * 0.019, s[2] + l(-0.015, 0.015)], 0.13, [c1, GOLD, 0x3d6ea0][i % 3]!, i);
  for (let i = 0; i < 4; i++) { const p = ring((i + 0.5) * (TAU / 4), R - 0.1, 0.97); lathe(g, "enamel", p, [[0.085, 0], [0.08, 0.04], [0.045, 0.07], [0.045, 0.86], [0.066, 0.9], [0.045, 0.94], [0.045, 1.72], [0.09, 1.8]], { seg: 9, tint: (_, j) => dim(gold, j < 2 ? 0.7 : 1) }); }
  canopy(g, 2.15, 2.72, 0.49, 0.22, 16, [b, a], gold, rgb(0xe8d8b4)); for (let i = 0; i < 16; i++) { const m = (i / 16) * TAU; globe(g, ring(m, 2.21, 2.7), 0.042, ring(m, 1, 0)); } lathe(g, "enamel", [0, 3.18, 0], [[0.09, 0], [0.1, 0.03], [0.05, 0.05], [0.08, 0.12], [0.05, 0.19], [0, 0.24]], { seg: 9, tint: GOLD });
}

const MARKS = ["TICKLE", "SNEEZE", "FEEBLE", "SO SO", "WARM", "STRONG", "AN OX", "A HERO", "A CHEAT"];
/** Try your strength. The puck has stuck at SO SO since Thursday, until somebody hits the pad: then it goes as high as they hit hard, and rings bell `gong` if it gets there. */
export function strength(g: Kit, tints: readonly number[], gong: number) {
  const l = luck([0, 0, 0], 96), z = -0.368; g.box("paint", 0, 0.18, -0.45, 0.55, 5.4, 0.16, { solid: false, bevel: 0.012, tint: CREAM }); for (const e of [-1, 1]) { g.box("paint", e * 0.29, 0.18, -0.45, 0.05, 5.42, 0.2, { solid: false, bevel: 0.01, tint: 0xb83a30 }); for (let y = 0.6; y < 5.6; y += 0.42) globe(g, [e * 0.29, y, -0.325], 0.036, [0, 0, 1]); }
  MARKS.forEach((w, i) => { const y = 0.75 + i * 0.52, t = tints[Math.floor(i / 3)]!; for (const [h, c, o] of [[0.27, GOLD, 0], [0.24, t, 0.002]] as const) flat(g, "enamel", [[-0.23, y - (h - 0.24) / 2, z + o], [0.23, y - (h - 0.24) / 2, z + o], [0.23, y + 0.24 + (h - 0.24) / 2, z + o], [-0.23, y + 0.24 + (h - 0.24) / 2, z + o]], c, false); write(g, w, [-0.01, y + 0.155, z + 0.005], [1, 0, 0], [0, 1, 0], 0.083, 0xfff0cc, { middle: true, l, s: "enamel", thick: 0.0125 }); write(g, String((i + 1) * 10), [0, y + 0.055, z + 0.005], [1, 0, 0], [0, 1, 0], 0.05, 0xffe0a0, { middle: true, s: "enamel", thick: 0.009 }); });
  // a wire each side for the puck to run up
  for (const e of [-1, 1]) g.box("enamel", e * 0.243, 0.3, -0.35, 0.012, 5.15, 0.012, { ...show, tint: 0x9aa0a4 });
  flat(g, "enamel", [[-0.2, 0.28, z], [0.2, 0.28, z], [0.2, 0.62, z], [-0.2, 0.62, z]], INK, false); write(g, "HIT", [0, 0.53, z + 0.003], [1, 0, 0], [0, 1, 0], 0.11, 0xffe0a0, { middle: true, l }); flat(g, "enamel", [[-0.07, 0.42, z + 0.003], [0, 0.31, z + 0.003], [0.07, 0.42, z + 0.003]], 0xffe0a0, false);
  // the pad on its spring, a worn patch where people stand, and the stripes round the edge
  tube(g, "enamel", Array.from({ length: 19 }, (_, i): V3 => [Math.cos(i * 1.05) * 0.14, 0.185 + (i / 18) * 0.075, 0.35 + Math.sin(i * 1.05) * 0.14]), () => 0.011, 3, { tint: 0x8a9094 }); flat(g, "enamel", [[-0.6, 0.1835, 0.68], [0.6, 0.1835, 0.68], [0.6, 0.1835, 0.62], [-0.6, 0.1835, 0.62]], GOLD, false);
  machine(g, 5, [button([0, -1, 0], () => lathe(g, "rubber", [0, 0.24, 0.35], [[0.2, 0], [0.205, 0.03], [0.19, 0.06], [0, 0.066]], { seg: 14, tint: (_, j) => (j > 2 ? [0.75, 0.7, 0.68] : [0.4, 0.38, 0.38]) }), 0.05),
    leaps([0, 0.4, 0.35], [0, 2.5525, -0.3], 2.925, 2.2, gong, () => { g.box("enamel", 0, 2.53, -0.35, 0.54, 0.045, 0.045, { solid: false, bevel: 0.01, tint: 0x2f3438 }); lathe(g, "enamel", [0, 2.5525, -0.325], [[0.05, 0], [0.045, 0.02], [0, 0.026]], { seg: 9, pitch: Math.PI / 2, tint: 0xc23a30 }); })], { cue: "hit_wood", hull: hullOf([-0.24, 0.18, 0.11], [0.24, 0.36, 0.59]) });
  // the mallet, bound with iron, left leaning
  const top: V3 = [0.78, 1.05, -0.32], foot: V3 = [0.47, 0.3, 0.2]; tube(g, "enamel", [[mix(foot[0], top[0], -0.08), mix(foot[1], top[1], -0.08), mix(foot[2], top[2], -0.08)], foot, [mix(foot[0], top[0], 0.5) + 0.01, mix(foot[1], top[1], 0.5) - 0.012, mix(foot[2], top[2], 0.5)], top], (t) => mix(0.026, 0.02, t), 6, { cap: true, tint: 0xd0a468 }); const yaw = 0.6; lathe(g, "wood", turned([0.47, 0.3, 0.2], yaw).put([0, 0, -0.17]), [[0, 0], [0.095, 0], [0.108, 0.02], [0.112, 0.17], [0.108, 0.32], [0.095, 0.34], [0, 0.34]], { seg: 12, yaw, pitch: Math.PI / 2, tint: (_, j) => (j < 2 || j > 4 ? [0.72, 0.56, 0.38] : [0.6, 0.4, 0.24]) }); for (const q of [0.05, 0.26]) lathe(g, "enamel", turned([0.47, 0.3, 0.2], yaw).put([0, 0, -0.17 + q]), [[0.11, 0], [0.118, 0.004], [0.118, 0.036], [0.11, 0.04]], { seg: 12, yaw, pitch: Math.PI / 2, tint: 0x4a4e52 });
  notice(g, [-0.02, 0.06, 0.702], 0, ["1 GO 1 - RING IT AND WIN"], 0.055, CREAM, 0x8a2f28, { l });
}
