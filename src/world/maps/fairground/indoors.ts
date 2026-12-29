import type { Kit, LooseKind } from "../../kit";
import { luck, near, turned } from "../../parts/hand";
import { rgb, type V2, type V3 } from "../../parts/mesh";
import { duck, mug } from "../../parts/odds";
import { cull } from "./afar";
import { TAU, dim } from "./bends";
import { LOOSE, loose } from "../../parts/loose";
import { notice, prize, sweets, urn } from "./toys";
import { flat, lathe, lump } from "./quick";

/** What's for sale in the tea tent and what you could win in the arcade. All drawn: the counters are in fairground.ts. */
const CREAM = 0xf4e8cc, GOLD = 0xe0a63c, INK = 0x2a2426, show = { solid: false, bevel: 0 } as const;

const CAKE: LooseKind = { does: "bursts", bits: [{ n: 12, size: 0.045, hex: 0xd8a050 }, { n: 7, size: 0.035, hex: 0xf6eee4 }, { n: 5, size: 0.03, hex: 0xa82c38 }, { n: 6, size: 0.035, hex: 0xf0ece0 }], dust: { n: 6, hex: 0xf0dcb0 }, off: ["pot_smash", 0.6, 1.2] };
/** A sponge cake on a stand, somebody already having had two slices. 150 triangles. */
function sponge(g: Kit, p: V3) {
  lathe(g, "enamel", p, [[0.075, 0], [0.022, 0.03], [0.022, 0.11], [0.15, 0.13], [0.155, 0.142], [0, 0.14]], { seg: 12, tint: 0xf0ece0 });
  const n = 12, gone = 2, r = 0.115, at = (i: number, q: number, y: number): V3 => { const a = (i / n) * TAU - Math.PI / 2 + 0.3; return [p[0] + Math.cos(a) * q, p[1] + y, p[2] + Math.sin(a) * q]; }, layers = [[0.142, 0.182, 0xd8a050], [0.182, 0.194, 0xa82c38], [0.194, 0.232, 0xd8a050], [0.232, 0.242, 0xf6eee4]] as const;
  for (const [y0, y1, c] of layers) { for (let i = gone; i < n; i++) flat(g, "cloth", [at(i, r, y0), at(i, r, y1), at(i + 1, r, y1), at(i + 1, r, y0)], c, false); for (const i of [gone, n]) flat(g, "cloth", [at(i, 0, y0), at(i, r, y0), at(i, r, y1), at(i, 0, y1)], c, false); }
  for (let i = gone; i < n; i++) flat(g, "cloth", [at(i, 0, 0.242), at(i + 1, r, 0.242), at(i, r, 0.242)], i % 2 ? 0xf6eee4 : 0xeee2d4, false);
}
/** The tea: two urns, mugs on a tray, a cake and some buns. The public stands on the -z side. `top` is the counter's. */
export function tea(g: Kit, top: number, z: number, front: number) {
  const l = luck([0, top, z], 101), tray = 0x6a2f2a; for (const [x, turn] of [[-1.72, 0.12], [-1.3, -0.1]] as V2[]) urn(g, [x, top, z + 0.06], Math.PI + turn, l, 1.2);
  g.box("enamel", -0.42, top, z - 0.1, 0.74, 0.014, 0.42, { solid: false, bevel: 0.004, tint: tray }); for (const [x, q] of [[-0.68, -0.2], [-0.5, -0.06], [-0.3, -0.18], [-0.16, -0.02], [-0.66, 0.02]] as V2[]) loose(g, "crockery", (k) => mug(k, [x + l(-0.02, 0.02), top + 0.014, z + q], l));
  loose(g, CAKE, (k) => sponge(k, [0.98, top, z]));
  lathe(g, "enamel", [1.36, top, z - 0.1], [[0.07, 0], [0.145, 0.018], [0.13, 0.018], [0, 0.01]], { seg: 11, tint: 0xf0ece0 }); for (const [x, y, q] of [[-0.05, 0.03, -0.03], [0.05, 0.03, -0.02], [0, 0.03, 0.055], [0, 0.075, 0]] as V3[]) lump(g, "cloth", [1.36 + x, top + y, z - 0.1 + q], [0.045, 0.036, 0.045], (_, j) => dim(rgb(near(l, 0xc07a34, 0.1)), j ? 1 : 0.75), { seg: 6, rows: 2 });
  notice(g, [-0.35, 0.56, front], Math.PI, ["TEA 1", "CAKE 2", "ADVICE FREE"], 0.095, CREAM, 0x8a2f28, { l, tilt: 0.02, border: GOLD });
}
/** Tongues of flame between the logs, each a leaf bent in the middle and lit from both sides. 48 triangles. */
export function flames(g: Kit, p: V3) {
  const l = luck(p, 103); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + l(0, 0.6), r = i ? 0.13 : 0, high = i % 2 ? l(0.34, 0.46) : l(0.5, 0.66), w = l(0.06, 0.09), at = (t: number, y: number, e: number): V3 => [p[0] + Math.cos(a) * r * t - Math.sin(a) * e, p[1] + y, p[2] + Math.sin(a) * r * t + Math.cos(a) * e], lean = l(-0.05, 0.05), foot = [at(1, 0.06, -w * 0.6), at(1, 0.06, w * 0.6)] as const, mid = [at(1.25, high * 0.42, w), at(1.25, high * 0.42, -w)] as const, tip = at(0.5, high, lean);
    for (const [f, c] of [[[foot[0], foot[1], mid[0], mid[1]], 0xffa040], [[mid[1], mid[0], tip], 0xe04810]] as const) { flat(g, "lampAmber", [...f], c, false); flat(g, "lampAmber", [...f].reverse(), c, false); } }
}
/** The arcade's prize corner: a shelf nobody has enough tickets for, a till, and who's best. `x` is the wall behind, `back` the wall at the far end. */
export function prizes(g: Kit, x: number, back: number) {
  const l = luck([x, 1, 0], 102); for (const y of [1.32, 1.82]) { g.box("woodLight", x - 0.15, y, 11.62, 0.3, 0.035, 1.3, { ...show, tint: 0xd8c0a0 }); for (const z of [11.15, 12.1]) flat(g, "enamel", [[x - 0.004, y - 0.16, z], [x - 0.24, y, z], [x - 0.004, y, z]], 0x3a3634, false); }
  cull(g, () => {
    prize(g, [x - 0.16, 1.355, 11.25], -Math.PI / 2, 0.3, l); prize(g, [x - 0.16, 1.855, 11.95], -Math.PI / 2 + 0.2, 0.32, l);
    for (const [y, z] of [[1.355, 11.72], [1.355, 12.02]] as V2[]) sweets(g, [x - 0.15, y, z], l, l.pick([0xe05a3a, 0xf0c040, 0x7ac0a0]));
    for (const z of [11.15, 11.32, 11.49]) loose(g, { ...LOOSE.duck, flies: 1.9 }, (q) => duck(q, [x - 0.16, 1.855, z], -Math.PI / 2 + l(-0.4, 0.4), 1.5, z > 11.4 ? 0x5a88b0 : undefined));
  }, (nx) => nx > 0.45);
  notice(g, [x - 0.005, 2.62, 11.6], -Math.PI / 2, ["PRIZES", "1000 TICKETS"], 0.13, 0xb83a30, 0xffe6b0, { l, border: GOLD });
  // on the counter: the till, a stack of coins and a roll of tickets running out
  const T = turned([-11.35, 0.97, 12.45], -Math.PI / 2), box = (a: number, y: number, c: number, w: number, h: number, d: number, tint: number, pitch = 0) => g.box("enamel", ...T.put([a, y, c]), w, h, d, { solid: false, bevel: 0, yaw: -Math.PI / 2, pitch, tint });
  box(0, 0, 0, 0.42, 0.13, 0.4, 0x2f5f6a); box(0, 0.12, -0.05, 0.4, 0.16, 0.22, 0x3a707a); box(0, 0.28, -0.08, 0.3, 0.1, 0.08, 0x2f5f6a); flat(g, "enamel", [[-0.17, 0.02, 0.202], [0.17, 0.02, 0.202], [0.17, 0.105, 0.202], [-0.17, 0.105, 0.202]].map(([a, b, c]) => T.put([a!, b!, c!])), 0xb8a878, false);
  for (let i = 0; i < 8; i++) { const a = -0.105 + (i % 4) * 0.07, y = 0.165 + Math.floor(i / 4) * 0.06; flat(g, "enamel", [[a - 0.022, y - 0.02, 0.064], [a + 0.022, y - 0.02, 0.064], [a + 0.022, y + 0.02, 0.064], [a - 0.022, y + 0.02, 0.064]].map((q) => T.put(q as V3)), i === 5 ? 0xc83c34 : CREAM, false); }
  [9, 15, 5].forEach((n, i) => lathe(g, "enamel", [-11.66 + (i % 2) * 0.07, 0.97, 11.72 + i * 0.075], [[0.028, 0], [0.028, n * 0.007], [0, n * 0.007]], { seg: 9, tint: i === 1 ? 0xc89a48 : 0xb8bcc0 }));
  lathe(g, "enamel", [-11.45, 0.97, 11.4], [[0.085, 0], [0.085, 0.045], [0.03, 0.045], [0.03, 0.02], [0, 0.02]], { seg: 12, tint: (_, j) => (j === 1 ? [0.85, 0.7, 0.55] : [0.78, 0.36, 0.28]) }); flat(g, "cloth", [[-11.5, 0.975, 11.33], [-11.47, 0.975, 11.31], [-11.72, 0.973, 11.2], [-11.75, 0.973, 11.23]], 0xd87860, false);
  notice(g, [-11.805, 0.55, 12], -Math.PI / 2, ["CHANGE", "MAY VARY"], 0.12, CREAM, INK, { l, tilt: -0.025 });
  notice(g, [-13.85, 1.95, back], Math.PI, ["HIGH SCORES", "KEV 999990", "ANA 71200", "KEV 71190", "MUM 40"], 0.115, 0x24303a, 0xf0d890, { l, border: GOLD });
  g.box("woodLight", -13.85, 1.2, back - 0.012, 1.2, 0.03, 0.03, { ...show, tint: 0xb89878 });
}
