import type { Kit } from "../../kit";
import { blend, luck, near, turned, uneven, type Luck } from "../../parts/hand";
import { add, hash, mix, rgb, stick, type V2, type V3 } from "../../parts/mesh";
import { scrap, star, write } from "../../parts/odds";
import type { LooseKind } from "../../kit";
import { hung } from "../../parts/hung";
import { LOOSE, loose } from "../../parts/loose";
import { flat, lathe, lump, tube } from "./quick";

/** Prizes, sweets and light bulbs. All only looked at: draw them on the kit that `seen` or `instead` hands you. `p` is what they stand on, and they look along +z of `yaw`. */
const by = (c: V3, f: number): V3 => [c[0] * f, c[1] * f, c[2] * f];
const INK = 0x1c1512;

/** A round bulb in its holder, instead of a glowing cube. `n` points out of the wall. 42 or 56 triangles. */
export function globe(g: Kit, p: V3, r: number, n: V3 = [0, 1, 0]) {
  const pitch = Math.acos(Math.max(-1, Math.min(1, n[1]))), yaw = Math.atan2(n[0], n[2]), seg = Math.abs(n[1]) < 0.5 ? 8 : 6; // rounder where it faces you
  lathe(g, "lampWarm", p, [[r * 0.62, -r * 0.78], [r, 0.05 * r], [r * 0.66, r * 0.78], [0, r * 1.08]], { seg, yaw, pitch });
  lathe(g, "rubber", p, [[r * 0.72, -r * 1.5], [r * 0.66, -r * 0.62]], { seg, yaw, pitch, tint: 0x8a7a68 });
}
/** Bulbs along a line. The same places as the cubes they stand in for. */
export function globes(g: Kit, a: V3, b: V3, gap: number, r = 0.043, n: V3 = [0, 1, 0]) { const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), c = Math.max(1, Math.round(L / gap)); for (let i = 0; i <= c; i++) { const t = i / c; globe(g, [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)], r, n); } }

const FUR = [0xb8783c, 0x8a5230, 0xd8a868, 0xc8607c, 0x5a88b0, 0xe8dcc4, 0x4a4244, 0x7a9a5a];
/** A bear or a rabbit, sewn by somebody in a hurry: no two sit alike. `s` is how high the shoulders are. 210 triangles. */
export function toy(g: Kit, p: V3, yaw: number, s: number, l: Luck, tint = l.pick(FUR)) {
  const rabbit = l.one(4), lean = l(-0.09, 0.09), look = l(-0.35, 0.35), nod = l(-0.05, 0.22), fur = rgb(near(l, tint, 0.09)), pale = rgb(blend(tint, 0xf6e8cc, 0.62)), body = turned(p, yaw, 0, lean), B = body.put, lie = { yaw, roll: lean } as const, soft = uneven(l, 0.035);
  lump(g, "cloth", B([0, s * 0.42, 0]), [s * 0.37, s * 0.46, s * 0.33], (u, j) => (Math.abs(u - 0.25) < 0.14 && j > 0 && j < 3 ? pale : by(fur, j ? 1 : 0.55)), { ...lie, seg: 9, rows: 4, dent: soft });
  // arms hang, legs stick out at you with a pale sole
  for (const e of [-1, 1]) {
    const up = l.one(6) ? 0.5 : 0, hand = B([e * s * 0.47, s * (0.42 + up), s * (0.2 + up * 0.2)]);
    tube(g, "cloth", [B([e * s * 0.27, s * 0.72, 0]), B([e * s * 0.43, s * (0.58 + up * 0.55), s * 0.09]), hand], (t) => s * mix(0.115, 0.1, t), 5, { cap: true, tint: () => fur });
    const foot = B([e * s * 0.29, s * 0.13, s * 0.5]); tube(g, "cloth", [B([e * s * 0.2, s * 0.14, s * 0.1]), foot], () => s * 0.145, 8, { tint: () => fur }); lathe(g, "cloth", foot, [[s * 0.145, 0], [s * 0.1, s * 0.035], [0, s * 0.05]], { seg: 8, yaw, pitch: Math.PI / 2, tint: blend(tint, 0xf6e8cc, 0.62) });
  }
  const at = B([0, s * 1.05, s * 0.05]), head = turned(at, yaw + look, nod, lean * 1.6), H = head.put, face = { yaw: yaw + look, pitch: nod, roll: lean * 1.6 };
  lump(g, "cloth", at, [s * 0.32, s * 0.29, s * 0.28], (_, j) => by(fur, j ? 1 : 0.7), { ...face, seg: 9, rows: 4, whole: true });
  lump(g, "cloth", H([0, -s * 0.07, s * 0.22]), [s * 0.15, s * 0.115, s * 0.14], () => pale, { ...face, seg: 7, rows: 3, whole: true });
  for (const e of [-1, 1]) {
    if (rabbit) { const flop = e > 0 && l.one(3), tip = flop ? H([e * s * 0.36, s * 0.42, s * 0.12]) : H([e * s * 0.19, s * 0.78, -s * 0.08]); tube(g, "cloth", [H([e * s * 0.12, s * 0.2, 0]), H([e * s * 0.17, s * 0.5, -s * 0.03]), tip], (t) => s * [0.055, 0.085, 0.03][Math.round(t * 2)]!, 5, { cap: true, tint: (i) => (i === 1 || i === 2 ? pale : fur) }); }
    else { lump(g, "cloth", H([e * s * 0.23, s * 0.21, 0]), [s * 0.115, s * 0.115, s * 0.06], () => fur, { ...face, seg: 7, rows: 2, whole: true }); scrap(g, [H([e * s * 0.23 - s * 0.055, s * 0.18, s * 0.062]), H([e * s * 0.23 + s * 0.055, s * 0.18, s * 0.062]), H([e * s * 0.23, s * 0.28, s * 0.05])], blend(tint, 0xf6e8cc, 0.62)); }
    // glass eyes, with a light in them. Now and then one has been a button for years
    const odd = e > 0 && l.one(7), r = s * (odd ? 0.05 : 0.036), q: V3 = [e * s * 0.115, s * 0.075, s * 0.25], ring = (x: number, y: number, k: number, z: number) => Array.from({ length: 6 }, (_, i) => H([q[0] + x + Math.cos(i * 1.0472) * k, q[1] + y + Math.sin(i * 1.0472) * k, q[2] + z])); flat(g, "enamel", ring(0, 0, r, 0.004), odd ? 0x9a2f28 : INK, false); flat(g, "enamel", ring(-r * 0.3, r * 0.35, r * 0.3, 0.007).slice(0, 4), 0xffffff, false);
  }
  const n = H([0, -s * 0.03, s * 0.362]), w = head.way; flat(g, "enamel", [[-0.05, 0.03], [0, -0.03], [0.05, 0.03]].map(([x, y]) => add(n, w([x! * s, y! * s, 0]))) as V3[], INK, false); stick(g, "rubber", add(n, w([0, -s * 0.03, -s * 0.005])), add(n, w([0, -s * 0.1, -s * 0.03])), s * 0.014, s * 0.014, INK);
  // a ribbon round the neck
  if (!l.one(3)) { const c = l.pick([0xb83028, 0x2f6a8a, 0xe0a83a, 0xf0ece0].filter((q) => q !== tint)), k = B([0, s * 0.8, s * 0.3]), W = body.way; for (const e of [-1, 1]) { scrap(g, [k, add(k, W([e * s * 0.17, s * 0.09, s * 0.03])), add(k, W([e * s * 0.19, -s * 0.06, s * 0.03]))], c); scrap(g, [k, add(k, W([e * s * 0.03, -s * 0.19, s * 0.02])), add(k, W([e * s * 0.1, -s * 0.17, s * 0.02]))], blend(c, 0x201010, 0.2)); } }
}

/** Something glass with something in it: `n` bits of what was inside, this big, come out with the glass. */
const holding = (hex: number, n: number, size: number, glass = 0xc8dcdc): LooseKind => ({ does: "bursts", bits: [{ n: 7, size: 0.045, hex: glass, glass: true }, { n: 12, size: 0.022, hex: glass, glass: true }, { n, size, hex }], off: ["bottle_break", 0.8, 1.1] });
/** The same, but they come off when they're shot. */
export const prize = (g: Kit, p: V3, yaw: number, s: number, l: Luck) => loose(g, "toy", (q) => toy(q, p, yaw, s, l));
export const sweets = (g: Kit, p: V3, l: Luck, tint: number) => loose(g, holding(tint, 22, 0.022), (q) => jar(q, p, l, tint));
export const goldfish = holding(0xf07820, 1, 0.07);
export const can = (g: Kit, p: V3, l: Luck, tint: number, over = false) => loose(g, "tin", (q) => tin(q, p, l, tint, over));

const RUBBER = [0xd0342c, 0xe8a828, 0x2f8f94, 0xf2e6d0, 0xd0608c, 0x4a78c0];
/** One balloon, knot down at `p`. 65 triangles. */
export function balloon(g: Kit, p: V3, l: Luck, tint = l.pick(RUBBER), r = l(0.16, 0.2)) {
  const c = rgb(near(l, tint, 0.06)), roll = l(-0.16, 0.16), pitch = l(-0.16, 0.16);
  lathe(g, "enamel", p, [[0, 0], [r * 0.12, 0.002], [r * 0.09, r * 0.1], [r * 0.62, r * 0.62], [r, r * 1.35], [r * 0.82, r * 2.02], [r * 0.4, r * 2.36], [0, r * 2.44]], { seg: 10, roll, pitch, yaw: l(0, 6), tint: (_, j) => (j < 3 ? by(c, 0.55) : by(c, [1, 1, 1, 0.82, 0.95, 1.12, 1.25, 1.3][j]!)) });
}
/** A bunch on strings. The strings are three-sided, because nobody has ever looked at the back of a string. */
export function bunch(g: Kit, p: V3, n: number, up: number) { const l = luck(p, 61); for (let i = 0; i < n; i++) { const a = i * 2.4, r = 0.12 + Math.sqrt(i) * 0.2, q: V3 = [p[0] + Math.cos(a) * r, p[1] + up + 0.31 - r * 0.5 + (i % 3) * 0.2, p[2] + Math.sin(a) * r], bend = l(0.02, 0.06), tint = RUBBER[(i + (p[0] > 0 ? 0 : 3)) % RUBBER.length]!; loose(g, { ...LOOSE.balloon, bits: [{ ...LOOSE.balloon.bits[0], hex: tint }] }, (k) => balloon(k, q, l, tint), { tail: (k) => tube(k, "rubber", [p, [mix(p[0], q[0], 0.4), mix(p[1], q[1], 0.45), mix(p[2], q[2], 0.4) + bend], q], () => 0.0032, 3, { tint: 0xf0e8dc }) }); } tube(g, "rubber", [[p[0], p[1] - 0.02, p[2]], [p[0], p[1] + 0.05, p[2]]], () => 0.022, 5, { cap: true, tint: 0xc8a878 }); }

/** Spun sugar on a paper cone, held up by whatever `p` is. 120 triangles. */
export function floss(g: Kit, p: V3, l: Luck, tint = l.pick([0xf29cc0, 0xf29cc0, 0x9ccbe8])) {
  const c = rgb(tint), pale = rgb(blend(tint, 0xffffff, 0.45)), lean = l(-0.1, 0.1), s = l(0.85, 1.12), r = 0.17 * s, dent = uneven(l, 0.07), wisp = l(0, 6);
  lathe(g, "paint", p, [[0.008, 0], [0.036, 0.24]], { seg: 7, roll: lean, tint: (u) => (Math.round(u * 7) % 2 ? [0.85, 0.82, 0.76] : [0.7, 0.08, 0.08]) });
  const at = add(p, [-Math.sin(lean) * 0.2, 0.2, 0]); lathe(g, "paint", at, [[0.035, 0], [r * 0.66, r * 0.16], [r * 0.7, r * 0.3], [r * 1.02, r * 0.55], [r * 0.93, r * 0.8], [r * 1.07, r * 1.05], [r * 0.93, r * 1.32], [r * 0.95, r * 1.52], [r * 0.68, r * 1.78], [r * 0.5, r * 2.02], [r * 0.16, r * 2.12], [0, r * 2.2]], { seg: 13, roll: lean, yaw: wisp, dent, tint: (u, j) => { const t = 0.5 + 0.5 * Math.sin(u * 12.566 + j * 1.9 + wisp); return [mix(c[0], pale[0], t), mix(c[1], pale[1], t), mix(c[2], pale[2], t)]; } });
  // bits that got away
  for (let i = 0; i < 7; i++) { const a = i * 2.4 + wisp, y = r * l(0.4, 1.9), q = r * (1.03 - 0.45 * Math.abs(y / r - 1.05)), P = (t: number, k: number, up: number): V3 => add(at, [Math.cos(a + t) * k, y + up, Math.sin(a + t) * k]); scrap(g, [P(-0.25, q * 0.93, 0), P(0.12, q * 0.95, -0.01), P(0.4, q * 1.13, r * 0.18)], blend(tint, 0xffffff, l(0.2, 0.5))); }
}
/** A jar of boiled sweets: some have gone, so you can see how full it is. 90 triangles. */
export function jar(g: Kit, p: V3, l: Luck, tint: number) {
  const full = l(0.45, 0.95), r = 0.082, h = 0.2, other = rgb(l.pick([0xf4ead8, tint, 0xf0c848, 0xc83c34])), c = rgb(tint), glass: V3 = [0.36, 0.42, 0.42], s = l(0, 99);
  lathe(g, "enamel", p, [[r * 0.92, 0], [r, 0.015], [r, h * full * 0.36], [r, h * full * 0.7], [r, h * full], [r, h * full + 0.004], [r * 0.98, h], [r * 0.66, h + 0.03]], { seg: 10, yaw: l(0, 6), tint: (u, j) => (j > 4 ? by(glass, j === 5 ? 0.6 : 1.1) : by(hash(Math.round(u * 10) + s, j) > 0.62 ? other : c, 0.65 + 0.6 * hash(j + s, Math.round(u * 10)))) });
  lathe(g, "paint", add(p, [0, h + 0.03, 0]), [[r * 0.74, -0.012], [r * 0.76, 0.03], [r * 0.5, 0.042], [0, 0.042]], { seg: 10, tint: l.pick([0xb83028, 0xb83028, 0x2f6a8a, 0xe8dcc0]) });
  // a label somebody wrote out
  const f = [[-0.045, 0.05], [0.045, 0.05], [0.045, 0.105], [-0.045, 0.105]].map(([x, y]) => add(p, [x!, y!, Math.sqrt(r * r - x! * x!) + 0.005])) as V3[]; scrap(g, f, 0xf4ead4); write(g, l.pick(["MINT", "SOUR", "FIZZ", "OLD", "PEAR", "HOT"]), add(p, [0, 0.078, r + 0.008]), [1, 0, 0], [0, 1, 0], 0.026, 0x3a2420, { l, middle: true });
}
/** A coconut: hairy, and it has seen you. 90 triangles. */
export function coconut(g: Kit, at: V3, l: Luck, r = 0.115) {
  const s = l(0, 99), yaw = l(-0.5, 0.5), H = turned(at, yaw, 0.25).put, dent = uneven(l, 0.04);
  lump(g, "bark", at, [r, r * 1.1, r], (u, j) => by([0.36, 0.2, 0.1], 0.6 + 0.75 * hash(Math.round(u * 10) + s, j)), { seg: 10, rows: 5, whole: true, dent, yaw });
  for (const [x, y, k] of [[-0.3, 0.22, 0.17], [0.3, 0.22, 0.17], [0, -0.2, 0.2]] as V3[]) { const z = Math.sqrt(Math.max(0.1, 1 - x * x - y * y)) * 1.035; flat(g, "enamel", Array.from({ length: 6 }, (_, i): V3 => H([(x + Math.cos(i * 1.0472) * k) * r, (y + Math.sin(i * 1.0472) * k) * r, z * r])), 0x140c08, false); }
  star(g, add(at, [0, r * 1.02, 0]), 6, r * 0.55, r * 0.24, r * 0.1, 0xa8804c, s);
}
/** A tin with the label gone, for throwing things at. 50 triangles. */
export function tin(g: Kit, p: V3, l: Luck, tint: number, over = false) {
  const r = 0.05, h = 0.15, c = rgb(near(l, tint, 0.06)), bare: V3 = [0.46, 0.46, 0.45], hit = l.one(3) ? l(0, 1) : -9;
  lathe(g, "enamel", over ? add(p, [0, r, 0]) : p, [[r, 0], [r, 0.014], [r * 0.96, 0.02], [r * 0.96, h - 0.02], [r, h - 0.014], [r, h], [r * 0.88, h - 0.006], [0, h - 0.006]], { seg: 10, yaw: l(0, 6), pitch: over ? Math.PI / 2 : 0, from: 1, dent: (u, j) => ((j === 2 || j === 3) && Math.abs(u - hit) < 0.12 ? 0.8 : 1), tint: (_, j) => (j === 2 || j === 3 ? c : j > 5 ? by(bare, 0.75) : bare) });
}
/** A steel urn for the tea, with a tap that's never quite off. 130 triangles. */
export function urn(g: Kit, p: V3, yaw: number, l: Luck, s = 1) {
  const P = turned(p, yaw).put, steel: V3 = [0.5, 0.51, 0.52], q = (r: number, y: number): V2 => [r * s, y * s];
  lathe(g, "enamel", p, [q(0.1, 0), q(0.1, 0.03), q(0.111, 0.055), q(0.108, 0.29), q(0.118, 0.297), q(0.118, 0.31), q(0.085, 0.338), q(0, 0.352)], { seg: 11, yaw, tint: (u, j) => by(steel, (0.72 + 0.5 * Math.abs(Math.sin(u * 9.42))) * (j === 4 || j === 5 ? 1.25 : 1)) });
  lathe(g, "rubber", P([0, 0.35 * s, 0]), [[0.012 * s, 0], [0.022 * s, 0.02 * s], [0, 0.036 * s]], { seg: 6, tint: 0x3a3030 }); for (const e of [-1, 1]) tube(g, "rubber", [P([e * 0.108 * s, 0.25 * s, 0]), P([e * 0.15 * s, 0.24 * s, 0]), P([e * 0.15 * s, 0.17 * s, 0]), P([e * 0.108 * s, 0.16 * s, 0])], () => 0.008 * s, 4, { tint: 0x4a3a34 });
  tube(g, "enamel", [P([0, 0.07 * s, 0.105 * s]), P([0, 0.07 * s, 0.155 * s]), P([0, 0.035 * s, 0.16 * s])], () => 0.011 * s, 5, { cap: true, tint: 0xc8a050 }); stick(g, "enamel", P([-0.028 * s, 0.092 * s, 0.14 * s]), P([0.028 * s, 0.092 * s, 0.14 * s]), 0.008, 0.008, 0x2a2624);
  flat(g, "paint", [P([-0.045 * s, 0.19 * s, 0.116 * s]), P([0.045 * s, 0.19 * s, 0.116 * s]), P([0.045 * s, 0.235 * s, 0.116 * s]), P([-0.045 * s, 0.235 * s, 0.116 * s])], 0xf0e6cc, false); write(g, l.pick(["TEA", "TEA", "HOT"]), P([0, 0.2125 * s, 0.119 * s]), turned([0, 0, 0], yaw).way([1, 0, 0]), [0, 1, 0], 0.03 * s, 0x8a2f28, { middle: true });
}
/** A board with words on, hung on something that faces along +z of `yaw`. `lines` from the top down. */
export function notice(g: Kit, at: V3, yaw: number, lines: readonly string[], high: number, board: number, ink: number, o: { tilt?: number; l?: Luck; border?: number; s?: "paint" | "wood" } = {}) {
  const t = turned(at, yaw, 0, o.tilt ?? 0), n = Math.max(...lines.map((q) => q.length)), w = n * high * 0.71 + high * 1.1, h = lines.length * high * 1.5 + high * 0.8, R = t.way([1, 0, 0]), U = t.way([0, 1, 0]), q = (e: number, z: number) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => t.put([a! * (w / 2 - e), b! * (h / 2 - e), z])) as V3[];
  g.box(o.s ?? "paint", ...t.put([0, -h / 2, 0.01]), w, h, 0.02, { solid: false, bevel: 0, yaw, roll: o.tilt, tint: board }); if (o.border !== undefined) { flat(g, "paint", q(high * 0.2, 0.0222), o.border, false); flat(g, "paint", q(high * 0.28, 0.0244), board, false); }
  lines.forEach((s, i) => write(g, s, t.put([0, h / 2 - high * (0.4 + 0.75 + i * 1.5), 0.0275]), R, U, high, ink, { middle: true, l: o.l }));
}
/** A tin shade you can see up into, white inside, with its bulb hanging where a bulb would. It swings when it's hit. `top` is the ceiling. 90 triangles. */
export function shade(g: Kit, x: number, top: number, z: number, drop: number, r: number, tint: number, l: Luck) { hung(g, [x, top, z], () => lampshade(g, x, top, z, drop, r, tint, l), { weight: 0.4, most: 0.6, cry: ["hit_metal", 0.5, 1.2] }); }
function lampshade(g: Kit, x: number, top: number, z: number, drop: number, r: number, tint: number, l: Luck) {
  const y = top - drop, roll = l(-0.05, 0.05), o = { seg: 14, roll } as const; tube(g, "rubber", [[x, top, z], [x, y, z]], () => 0.008, 4); lathe(g, "enamel", [x, top - 0.02, z], [[0.045, 0], [0.04, 0.02]], { seg: 8, tint: 0x3a3634 });
  lathe(g, "enamel", [x, y, z], [[r, -0.2], [r * 0.93, -0.14], [r * 0.4, -0.045], [r * 0.24, -0.02], [r * 0.2, 0.03], [0, 0.035]], { ...o, tint });
  // the inside, wound the other way so it shows from below
  lathe(g, "enamel", [x, y, z], [[r * 0.22, -0.045], [r * 0.39, -0.055], [r * 0.92, -0.145], [r, -0.2]], { ...o, tint: 0xf0e6cc });
  globe(g, [x, y - 0.125, z], 0.05, [0, -1, 0]);
}
