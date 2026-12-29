import type { Kit, LooseKind } from "../../kit";
import { luck, near, turned } from "../../parts/hand";
import { rgb, type V2, type V3 } from "../../parts/mesh";
import { duck, mug, write } from "../../parts/odds";
import { cull } from "./afar";
import { TAU, dim } from "./bends";
import { LOOSE, loose } from "../../parts/loose";
import { notice, prize, sweets, urn } from "./toys";
import { flat, lathe, lump, tube } from "./quick";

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
/** How a till's sides go: how high, and how far forward and back it reaches there. */
const SIDE = [[0.105, 0.19, -0.18], [0.15, 0.188, -0.188], [0.185, 0.165, -0.192], [0.225, 0.115, -0.192], [0.265, 0.07, -0.186], [0.305, 0.035, -0.172], [0.34, 0.012, -0.15], [0.365, -0.005, -0.12]] as const;
/** A cash register older than anybody working here: cast, painted ox-blood and trimmed with brass, on an oak drawer. The keys face `yaw`, and whoever's paying gets the pretty side and a flag with what it came to. 1,150 triangles. */
function till(g: Kit, p: V3, yaw: number) {
  const { put, way } = turned(p, yaw), RED = 0x8a2c2a, DARK = 0x2c2220, BRASS = 0xc8963c, W = 0.2, f = (pts: V3[], tint: number) => flat(g, "enamel", pts.map(put), tint, false);
  const box = (s: "enamel" | "woodLight", a: number, y: number, c: number, w: number, h: number, d: number, tint: number) => g.box(s, ...put([a, y, c]), w, h, d, { ...show, yaw, tint });
  /** a plate cut to a shape, from `c0` forward to `c1` */ const plate = (line: V2[], c0: number, c1: number, tint: number, edge: number) => { f(line.map(([a, y]) => [a, y, c1]), tint); f(line.map(([a, y]): V3 => [a, y, c0]).reverse(), tint); line.forEach(([a, y], i) => { const [b, z] = line[(i + 1) % line.length]!; f([[a, y, c1], [a, y, c0], [b, z, c0], [b, z, c1]], edge); }); };
  // the drawer, with a cup to pull it by, and a brass foot and lip round it
  box("woodLight", 0, 0.012, 0, 0.44, 0.08, 0.4, 0x8a5a38); box("enamel", 0, 0, 0, 0.46, 0.014, 0.42, BRASS); box("enamel", 0, 0.092, 0, 0.46, 0.014, 0.42, BRASS); box("woodLight", 0, 0.022, 0.203, 0.38, 0.06, 0.008, 0xa87048); lathe(g, "enamel", put([0, 0.05, 0.207]), [[0.03, 0], [0.024, 0.014], [0, 0.02]], { seg: 10, yaw, pitch: Math.PI / 2, tint: BRASS });
  // the body, bowed at the front where the keys are
  for (let i = 0; i + 1 < SIDE.length; i++) { const [y, c, b] = SIDE[i]!, [z, d, e] = SIDE[i + 1]!; f([[-W, y, c], [W, y, c], [W, z, d], [-W, z, d]], RED); f([[W, y, b], [-W, y, b], [-W, z, e], [W, z, e]], RED); for (const s of [1, -1]) { const q: V3[] = [[W * s, y, c], [W * s, y, b], [W * s, z, e], [W * s, z, d]]; f(s > 0 ? q : q.reverse(), RED); for (const [m, n, o] of [[c, d, 1], [b, e, -1]] as const) { const r: V3[] = [[(W - 0.016) * s, y, m + 0.003 * o], [W * s, y, m + 0.003 * o], [W * s, z, n + 0.003 * o], [(W - 0.016) * s, z, n + 0.003 * o]]; f(s * o > 0 ? r : r.reverse(), BRASS); } } }
  f([[-W, 0.365, -0.005], [W, 0.365, -0.005], [W, 0.365, -0.12], [-W, 0.365, -0.12]], BRASS);
  // three rows of keys up the slope, and one that's been replaced
  for (let i = 0; i < 18; i++) { const r = Math.floor(i / 6), at = put([-0.14 + (i % 6) * 0.056, 0.178 + r * 0.038, 0.168 - r * 0.046]); lathe(g, "enamel", at, [[0.005, 0], [0.0165, 0.024], [0, 0.031]], { seg: 7, yaw, pitch: 0.75, tint: i === 8 ? 0xc83c34 : i % 6 === 5 ? DARK : CREAM }); }
  // the window on top under its crest, with a flag up on both sides
  const top = Array.from({ length: 9 }, (_, i): V2 => { const a = (i / 8) * Math.PI; return [Math.cos(a) * 0.165, 0.455 + Math.sin(a) * 0.055]; }); plate([[-0.165, 0.365], [0.165, 0.365], ...top], -0.115, -0.03, RED, BRASS);
  for (const s of [1, -1]) { const c = s > 0 ? -0.03 : -0.115, pane = (w: number, y0: number, y1: number, out: number, tint: number) => { const q: V3[] = [[-w, y0, c + out * s], [w, y0, c + out * s], [w, y1, c + out * s], [-w, y1, c + out * s]]; f(s > 0 ? q : q.reverse(), tint); }; pane(0.142, 0.38, 0.462, 0.002, BRASS); pane(0.132, 0.388, 0.454, 0.004, DARK); pane(0.104, 0.392, 0.442, 0.006, CREAM); write(g, "NO SALE", put([0, 0.417, c + 0.008 * s]), way([s, 0, 0]), way([0, 1, 0]), 0.032, INK, { middle: true }); lathe(g, "enamel", put([0, 0.484, c]), [[0.016, 0], [0.01, 0.006], [0, 0.008]], { seg: 8, yaw, pitch: (Math.PI / 2) * s, tint: BRASS }); }
  // the side for the customer: a brass frame round a rose, cast in one with the back
  for (const [a, y, w, h] of [[0, 0.125, 0.33, 0.008], [0, 0.275, 0.33, 0.008], [-0.161, 0.133, 0.008, 0.142], [0.161, 0.133, 0.008, 0.142]] as const) box("enamel", a, y, -0.19, w, h, 0.01, BRASS);
  for (const [a, r, seg] of [[0, 0.055, 14], [-0.108, 0.026, 8], [0.108, 0.026, 8]] as const) lathe(g, "enamel", put([a, 0.204, -0.189]), [[r, 0], [r * 0.86, 0.008], [r * 0.6, 0.004], [r * 0.34, 0.011], [0, 0.014]], { seg, yaw, pitch: -Math.PI / 2, tint: (u, j) => rgb(j < 2 && Math.round(u * seg) % 2 ? 0x94682a : BRASS) });
  // and the crank
  lathe(g, "enamel", put([W, 0.2, -0.06]), [[0.03, 0], [0.026, 0.012], [0.012, 0.014], [0.012, 0.03], [0, 0.03]], { seg: 10, yaw, roll: -Math.PI / 2, tint: BRASS }); tube(g, "enamel", [[W + 0.024, 0.2, -0.06], [W + 0.028, 0.24, -0.03], [W + 0.028, 0.3, -0.01]].map((q) => put(q as V3)), () => 0.007, 6, { tint: BRASS }); lathe(g, "enamel", put([W + 0.018, 0.305, -0.01]), [[0, 0], [0.012, 0.004], [0.015, 0.035], [0.011, 0.062], [0, 0.066]], { seg: 8, yaw, roll: -Math.PI / 2, tint: DARK });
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
  till(g, [-11.35, 0.97, 12.45], -Math.PI / 2);
  [9, 15, 5].forEach((n, i) => lathe(g, "enamel", [-11.66 + (i % 2) * 0.07, 0.97, 11.72 + i * 0.075], [[0.028, 0], [0.028, n * 0.007], [0, n * 0.007]], { seg: 9, tint: i === 1 ? 0xc89a48 : 0xb8bcc0 }));
  lathe(g, "enamel", [-11.45, 0.97, 11.4], [[0.085, 0], [0.085, 0.045], [0.03, 0.045], [0.03, 0.02], [0, 0.02]], { seg: 12, tint: (_, j) => (j === 1 ? [0.85, 0.7, 0.55] : [0.78, 0.36, 0.28]) }); flat(g, "cloth", [[-11.5, 0.975, 11.33], [-11.47, 0.975, 11.31], [-11.72, 0.973, 11.2], [-11.75, 0.973, 11.23]], 0xd87860, false);
  notice(g, [-11.805, 0.55, 12], -Math.PI / 2, ["CHANGE", "MAY VARY"], 0.12, CREAM, INK, { l, tilt: -0.025 });
  notice(g, [-13.85, 1.95, back], Math.PI, ["HIGH SCORES", "KEV 999990", "ANA 71200", "KEV 71190", "MUM 40"], 0.115, 0x24303a, 0xf0d890, { l, border: GOLD });
  g.box("woodLight", -13.85, 1.2, back - 0.012, 1.2, 0.03, 0.03, { ...show, tint: 0xb89878 });
}
