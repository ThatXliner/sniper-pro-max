import type { Kit } from "../../kit";
import { blend, luck, near, turned, type Luck } from "../../parts/hand";
import { hash, hoop, loft, mix, noise, rgb, skin, stick, type V2, type V3 } from "../../parts/mesh";
import { mug, write } from "../../parts/odds";
import { cull } from "./afar";
import { TAU, dim } from "./bends";
import { casement } from "./windows";
import { globes, notice } from "./toys";
import { DYES, flat, lathe, stamp, tube } from "./quick";

/** What the dodgems look like. What's solid is in rides.ts. */
const GOLD = 0xe0a63c, INK = 0x1c1512, CHROME = 0xb8c0c4, loose = { solid: false, soup: false } as const, show = { solid: false, bevel: 0 } as const;
const WORDS = ["OW", "SORRY", "OOPS", "MIND", "NO 1", "BIFF", "WHAM", "LEFT", "EEK", "HONK"];

/** Nose and tail: how far along, half how wide, bottom, top and how round. */
const NOSE: [number, number, number, number, number][] = [[0, 0.53, 0.28, 0.71, 0.12], [0.03, 0.545, 0.28, 0.735, 0.17], [0.28, 0.545, 0.28, 0.72, 0.2], [0.58, 0.5, 0.28, 0.655, 0.2], [0.8, 0.41, 0.29, 0.575, 0.16], [0.93, 0.29, 0.3, 0.49, 0.1], [0.965, 0.2, 0.32, 0.45, 0.06]], TAIL: typeof NOSE = [[-0.97, 0.26, 0.31, 0.62, 0.12], [-0.93, 0.36, 0.3, 0.74, 0.16], [-0.8, 0.47, 0.29, 0.9, 0.2], [-0.62, 0.53, 0.28, 0.985, 0.2], [-0.5, 0.54, 0.28, 0.98, 0.17], [-0.475, 0.525, 0.28, 0.955, 0.15]];
const top = (z: number) => { for (let i = 0; i + 1 < NOSE.length; i++) { const [a, , , p] = NOSE[i]!, [b, , , q] = NOSE[i + 1]!; if (z <= b) return mix(p, q, (z - a) / (b - a)); } return 0.45; };
const ends = () => [NOSE, TAIL].map((set) => set.map(([z, w, y0, y1, r]) => hoop(z, w, y0, y1, r, 3)));
/** What every car has: a tub in one piece with a chrome line, a bench for two, a wheel and a pole. Its paint is the first of `DYES`. */
function tub(g: Kit, roof: number, l: Luck) {
  const paint = rgb(DYES[0]), s = l(0, 90), skinned = (p: V3): V3 => dim(paint, (p[1] < 0.36 ? 0.55 : 1) * (0.86 + 0.24 * noise(p[0] * 4 + s, p[2] * 4 + p[1] * 3)));
  // the rubber all round it, scraped grey along the middle
  const N = 24, line = Array.from({ length: N }, (_, i): V2 => { const a = (i / N) * TAU, c = Math.cos(a), q = Math.sin(a), e = q > 0 ? 0.62 : 0.42; return [Math.sign(c) * Math.abs(c) ** e * 0.56, Math.sign(q) * Math.abs(q) ** 0.72 * 0.99]; });
  skin(g, "rubber", line.map(([x, z], i) => { const [px, pz] = line[(i + N - 1) % N]!, [qx, qz] = line[(i + 1) % N]!, L = Math.hypot(qx - px, qz - pz), nx = (qz - pz) / L, nz = -(qx - px) / L; return [[-0.06, 0.09], [0.05, 0.1], [0.085, 0.21], [0.05, 0.32], [-0.06, 0.335]].map(([o, y]): V3 => [x + nx * o!, y!, z + nz * o!]); }).reverse(), { ...loose, closed: true, crease: -0.2, tint: (i, j) => (j === 2 ? dim([0.42, 0.4, 0.39], 0.7 + 0.6 * hash(i, 5)) : dim([0.2, 0.2, 0.21], j ? 1 : 0.6)) });
  // nose and tail
  for (const rings of ends()) cull(g, () => loft(g, "enamel", rings, { ...loose, ends: false, crease: 0, tint: (i, j) => skinned(rings[j]![i]!) }), (_x, ny) => ny < -0.5);
  // its sides roll in over the edge, and there's a hole worn in the floor
  for (const e of [-1, 1]) { const P = [-0.5, -0.25, 0.03].map((z, i): V3[] => ([[0.468, 0.332], [0.515, 0.385], [0.545, 0.45], [0.54, [0.63, 0.575, 0.6][i]!], [0.5, [0.665, 0.605, 0.635][i]!], [0.46, [0.64, 0.58, 0.61][i]!], [0.45, 0.33]] as V2[]).map(([x, y]) => [e * x, y, z])); skin(g, "enamel", e > 0 ? P.reverse() : P, { ...loose, crease: 0, tint: (i, j) => (j === 6 ? dim(paint, 0.25) : skinned(P[i]![j]!)) }); tube(g, "enamel", [[e * 0.4, 0.44, -0.9], [e * 0.484, 0.44, -0.8], [e * 0.543, 0.44, -0.6], [e * 0.562, 0.44, -0.2], [e * 0.556, 0.44, 0.28], [e * 0.516, 0.425, 0.58], [e * 0.43, 0.41, 0.8]], () => 0.013, 4, { tint: CHROME }); }
  flat(g, "rubber", line.map(([x, z]): V3 => [x * 0.9, 0.331, z * 0.94]).reverse(), 0x4a4644, false); // from one side of the tyre to the other, so nobody sees the hall through it
  // the bench: two pleated cushions with a split somebody taped
  cull(g, () => { for (const [y, h, z, d, pitch] of [[0.3, 0.13, -0.3, 0.38, 0], [0.42, 0.48, -0.455, 0.09, -0.12]] as const) for (let i = 0; i < 4; i++) g.box("enamel", -0.3375 + i * 0.225, y, z, 0.222, h, d, { solid: false, bevel: 0.02, pitch, tint: i % 2 ? 0x6a2a26 : 0x7a332c }); }, (nx, ny, nz) => ny < -0.1 || nz < -0.1 || Math.abs(nx) > 0.8);
  // the wheel, turned whichever way it was left
  const hub = turned([0, 0.755, -0.075], 0, 0.95), rim = Array.from({ length: 13 }, (_, i): V3 => hub.put([Math.cos((i / 12) * TAU) * 0.15, 0, Math.sin((i / 12) * TAU) * 0.15])); tube(g, "rubber", rim, () => 0.014, 4, { tint: 0x5a5050 }); tube(g, "enamel", [hub.put([0, 0, 0]), [0, 0.6, 0.06]], () => 0.02, 5, { tint: CHROME });
  // the pole, its spring, and the shoe that rubs along the ceiling
  lathe(g, "enamel", [0, 0.9, -0.84], [[0.06, -0.06], [0.055, 0.01], [0.032, 0.03], [0.03, 0.1], [0.017, 0.11], [0.017, roof - 1.02]], { seg: 7, tint: (_, j) => dim(rgb(CHROME), j < 2 ? 0.45 : 0.8) }); tube(g, "enamel", [[0, roof - 0.12, -0.84], [0, roof - 0.05, -0.88], [0, roof - 0.015, -0.98], [0, roof - 0.03, -1.07]], () => 0.014, 4, { tint: 0xb87a48 }); g.box("lampCool", 0, roof - 0.02, -0.95, 0.03, 0.014, 0.05, show); g.box("rubber", 0, roof - 0.2, -0.84, 0.05, 0.05, 0.05, { ...show, tint: 0x8a2a24 });
}
/** One car, its nose along +z, with a number somebody chose. */
export function car(g: Kit, n: number, tint: number, roof: number, l: Luck) {
  stamp(g, "dodgem", (q) => tub(q, roof, l), [0, 0, 0], { dyes: [rgb(near(l, tint, 0.05))] });
  const stripe = [0xf4e8cc, 0xe0a63c, 0xf4e8cc, 0x2f5f7f][n % 4]!, [front, back] = ends(), dark = blend(tint, 0x201818, 0.12), inside = blend(tint, 0x201818, 0.55); flat(g, "enamel", front![6]!, dark, false); flat(g, "enamel", [...front![0]!].reverse(), inside, false); flat(g, "enamel", [...back![0]!].reverse(), dark, false); flat(g, "enamel", back![5]!, inside, false);
  if (l.one(2)) { const x = l(-0.3, 0.3); flat(g, "enamel", [[x - 0.07, 0.4315, -0.2], [x + 0.07, 0.4315, -0.16], [x + 0.075, 0.4315, -0.21], [x - 0.065, 0.4315, -0.25]], 0x9aa0a4, false); }
  // two stripes over the bonnet, a number in a circle, and what it says on the back
  const over = (x: number, w: number, z0: number, z1: number, c: number) => { const zs = [z1, ...[0.93, 0.8, 0.58, 0.28, 0.03].filter((z) => z > z0 && z < z1), z0]; skin(g, "enamel", [[x - w / 2], [x + w / 2]].map(([u]) => zs.map((z): V3 => [u!, top(z) + 0.004, z])), { ...loose, crease: 0, tint: c }); }; if (n % 3) for (const e of [-1, 1]) over(e * 0.075, 0.06, 0.05, 0.9, stripe); else over(0, 0.2, 0.05, 0.9, stripe);
  const P = turned([0, top(0.4) + 0.007, 0.4], 0, -Math.PI / 2 + 0.21).put, W = turned([0, 0, 0], 0, -Math.PI / 2 + 0.21).way; flat(g, "enamel", Array.from({ length: 12 }, (_, i) => P([Math.cos((i / 12) * TAU) * 0.115, Math.sin((i / 12) * TAU) * 0.115, 0])), 0xf6efe0, false); write(g, String([7, 13, 3, 88, 1, 42, 5, 9, 0, 66][n]), P([0, 0, 0.003]), W([1, 0, 0]), W([0, 1, 0]), 0.125, INK, { middle: true, l, s: "enamel", thick: 0.024 });
  { const b = turned([0, 0.6, -0.955], Math.PI, 0.1); flat(g, "enamel", [[-0.17, -0.055], [0.17, -0.055], [0.17, 0.055], [-0.17, 0.055]].map(([x, y]) => b.put([x!, y!, 0.02])) as V3[], 0xf6efe0, false); write(g, WORDS[n]!, b.put([0, 0, 0.024]), b.way([1, 0, 0]), b.way([0, 1, 0]), 0.075, 0x9a2f28, { middle: true, l, s: "enamel", thick: 0.014 }); }
  // headlamps in chrome, a grille with a tooth missing
  for (const e of [-1, 1]) { const o = { seg: 9, pitch: Math.PI / 2 - 0.12, yaw: e * 0.22 }, at: V3 = [e * 0.225, 0.5, 0.885]; lathe(g, "enamel", at, [[0.03, -0.1], [0.078, 0], [0.082, 0.035], [0.066, 0.04]], { ...o, tint: CHROME }); if (l.one(7)) lathe(g, "enamel", at, [[0.066, 0.034], [0, 0.03]], { ...o, tint: 0x2a2c30 }); else lathe(g, "lampWarm", at, [[0.066, 0.036], [0.05, 0.054], [0, 0.062]], o); }
  for (let i = 0; i < 5; i++) if (i !== n % 7) flat(g, "enamel", [[-0.13 + i * 0.058, 0.345, 0.969], [-0.098 + i * 0.058, 0.345, 0.969], [-0.098 + i * 0.058, 0.43, 0.967], [-0.13 + i * 0.058, 0.43, 0.967]], 0x24201e, false);
  // the wheel's been turned whichever way it was left
  const hub = turned([0, 0.755, -0.075], 0, 0.95), turn = l(0, TAU); for (let i = 0; i < 3; i++) { const a = turn + (i / 3) * TAU; stick(g, "enamel", hub.put([0, 0, 0]), hub.put([Math.cos(a) * 0.145, 0, Math.sin(a) * 0.145]), 0.024, 0.007, CHROME); }
}

/** The wall they all end up against: stars somebody cut a stencil for, advice, and a rubbing strip. */
export function starry(g: Kit, x: number, zz: number, roof: number) {
  const l = luck([x, 1, 0], 92), star = (z: number, y: number, s: number, tint: number, turn: number) => { const P = (i: number): V3 => { const a = turn + (i / 10) * TAU + Math.PI / 2, r = i % 2 ? s * 0.42 : s; return [x + 0.006, y + Math.sin(a) * r, z - Math.cos(a) * r]; }; for (let i = 0; i < 5; i++) flat(g, "paint", [[x + 0.006, y, z], P(i * 2 - 1), P(i * 2), P(i * 2 + 1)], tint, false); };
  for (let i = 0; i < 34; i++) { const z = -zz + 0.5 + ((i * 6.13) % (zz * 2 - 1)), y = 0.75 + ((i * 1.37) % 2.85); if (Math.abs(z) < 1.75 && y < 2.9) continue; if (Math.abs(Math.abs(z) - 4.75) < 2.35 && y > 1.45 && y < 2.75) continue; star(z, y, l.one(5) ? l(0.2, 0.3) : l(0.06, 0.14), l.pick([0xe0a238, 0xe0a238, 0xf4e8cc, 0xe8c878]), l(0, 1)); }
  for (const [z, lines] of [[4.75, ["NO", "BUMPING"]], [-4.75, ["BUMPING", "ONLY"]]] as const) { const at: V3 = [x + 0.004, 2.1, z]; notice(g, at, Math.PI / 2, lines, 0.4, 0xb83a30, 0xffe6b0, { l, border: GOLD }); for (const e of [-1, 1]) globes(g, [x + 0.05, 1.5, z + e * 1.62], [x + 0.05, 2.7, z + e * 1.62], 0.24, 0.04, [1, 0, 0]); }
  g.box("rubber", x + 0.05, 0.16, 0, 0.1, 0.2, zz * 2 - 0.05, { ...show, tint: 0x6a6466 });
}
/** Change, tokens and a microphone. `x` is the wall. */
export function kiosk(g: Kit, x: number) {
  const l = luck([x, 0, 0], 93), Y = 1.12, f = x + 2.004;
  notice(g, [f, 0.6, 0], Math.PI / 2, ["TOKENS", "3 FOR 2"], 0.22, 0xf4e8cc, 0x2a2426, { l, border: 0x2f5f7f }); for (const z of [-1.28, 1.28]) g.box("paint", x + 1.98, 0, z, 0.1, 1.05, 0.1, { ...show, tint: GOLD }); g.box("paint", x + 1.99, 0, 0, 0.06, 0.12, 2.6, { ...show, tint: 0x3a2c28 });
  write(g, "SCREAM IF YOU WANT TO GO FASTER", [x + 2.203, 2.615, 0], [0, 0, -1], [0, 1, 0], 0.082, 0xa83028, { middle: true, l, thick: 0.013 }); globes(g, [x + 2.12, 2.52, -1.4], [x + 2.12, 2.52, 1.4], 0.35, 0.04, [0, -1, 0]);
  // the till
  const t = turned([x + 1.1, Y, -0.55], Math.PI / 2 + 0.12), P = t.put; g.box("enamel", ...P([0, 0, 0]), 0.4, 0.11, 0.42, { solid: false, bevel: 0.015, yaw: Math.PI / 2 + 0.12, tint: 0x3a3438 }); g.box("enamel", ...P([0, 0.11, -0.06]), 0.36, 0.2, 0.26, { solid: false, bevel: 0.05, yaw: Math.PI / 2 + 0.12, tint: 0x5a4a3a }); g.box("enamel", ...P([0, 0.31, -0.1]), 0.24, 0.12, 0.08, { solid: false, bevel: 0.012, yaw: Math.PI / 2 + 0.12, tint: 0x3a3438 }); flat(g, "enamel", [[-0.1, 0.33], [0.1, 0.33], [0.1, 0.41], [-0.1, 0.41]].map(([a, b]) => P([a!, b!, -0.056])) as V3[], 0xf0e6c8, false); write(g, "2-50", P([0, 0.37, -0.053]), t.way([1, 0, 0]), [0, 1, 0], 0.055, INK, { middle: true });
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) lathe(g, "enamel", P([-0.12 + c * 0.08, 0.15 + r * 0.045, 0.075 - r * 0.012]), [[0.022, 0], [0.02, 0.02], [0, 0.022]], { seg: 6, yaw: Math.PI / 2 + 0.12, pitch: Math.PI / 2 - 0.4, tint: c === 3 ? 0xb83a30 : 0xf0e6c8 });
  // columns of tokens, some fallen, and a tray for change
  g.box("enamel", x + 1.62, Y, 0.05, 0.3, 0.02, 0.42, { solid: false, bevel: 0.006, tint: 0x2f5f4a }); for (let i = 0; i < 7; i++) { const h = l(0.02, 0.12), at: V3 = [x + 1.54 + (i % 2) * 0.12, Y + 0.02, -0.1 + Math.floor(i / 2) * 0.1]; lathe(g, "enamel", at, [[0.032, 0], [0.032, h], [0, h]], { seg: 9, tint: (u, j) => dim(rgb(i % 3 ? GOLD : 0xb87850), j ? 1.1 : 0.62 + 0.3 * Math.abs(Math.sin(u * TAU))) }); } for (let i = 0; i < 4; i++) lathe(g, "enamel", [x + 1.75 + l(-0.1, 0.12), Y, 0.5 + l(-0.12, 0.12)], [[0.032, 0], [0.032, 0.006], [0, 0.006]], { seg: 9, tint: GOLD });
  // a microphone on a bendy stalk, and tea
  const m: V3[] = [[x + 1.35, Y + 0.02, 0.32], [x + 1.36, Y + 0.24, 0.32], [x + 1.44, Y + 0.38, 0.3], [x + 1.56, Y + 0.42, 0.27]]; lathe(g, "enamel", [x + 1.35, Y, 0.32], [[0.08, 0], [0.075, 0.02], [0, 0.03]], { seg: 10, tint: 0x2a2628 }); tube(g, "enamel", m, () => 0.009, 5, { tint: CHROME }); lathe(g, "enamel", m[3]!, [[0.018, -0.07], [0.026, 0], [0.042, 0.02], [0.044, 0.05], [0.026, 0.08], [0, 0.086]], { seg: 8, pitch: 1.35, yaw: Math.PI / 2 + 0.3, tint: (_, j) => (j < 2 ? [0.05, 0.05, 0.055] : [0.4, 0.4, 0.42]) }); mug(g, [x + 1.5, Y, -0.95], l);
  // behind: what people have left in the cars
  const b = x + 0.205; g.box("wood", b + 0.02, 1.95, 0, 0.04, 0.16, 2.1, { solid: false, bevel: 0.008, tint: 0xb89068 }); notice(g, [b - 0.006, 2.32, 0], Math.PI / 2, ["LEFT IN THE CARS"], 0.1, 0xf4e8cc, INK, { l, tilt: 0.015 });
  for (let i = 0; i < 6; i++) { const z = 0.85 - i * 0.34, tint = near(l, [0x2f5f7f, 0xb83a30, 0xd8a050, 0x4a6a44, 0x7a4a6a, 0xe0d4bc][i]!, 0.1); stick(g, "enamel", [b + 0.03, 2, z], [b + 0.1, 2.02, z], 0.014, 0.014, GOLD); if (i === 1) { for (const e of [-1, 1]) tube(g, "enamel", Array.from({ length: 9 }, (_, q): V3 => [b + 0.09, 1.87 + Math.sin((q / 8) * TAU) * 0.036, z + e * 0.045 + Math.cos((q / 8) * TAU) * 0.036]), () => 0.005, 3, { tint: INK }); } else if (i === 3) { for (let q = 0; q < 3; q++) stick(g, "enamel", [b + 0.09, 2, z], [b + 0.085, 1.86, z + (q - 1) * 0.05], 0.02, 0.005, q ? CHROME : GOLD); } else { const w = 0.07 + (i % 3) * 0.02, c = (y: number, u: number, o: number): V3 => [b + 0.07 + o, y, z + u]; skin(g, "cloth", [-1, -0.4, 0.3, 1].map((u, q) => [c(1.62 + l(-0.03, 0.03), -u * w, (q % 2) * 0.03), c(1.85, -u * w * 0.8, (q % 2) * 0.03 + 0.01), c(2.01, -u * w * 0.2, 0.02)]), { ...loose, crease: 0.2, sharp: true, tint: (q, j) => dim(rgb(j === 0 && i % 2 ? blend(tint, 0xffffff, 0.5) : tint), q % 2 ? 1.1 : 0.75) }); } }
}
/** The windows of the lantern on the roof. */
export function lantern(g: Kit) { for (const z of [-1.6, 0, 1.6]) for (const [x, yaw] of [[-18.002, -Math.PI / 2], [-15.598, Math.PI / 2]] as const) casement(g, [x, 4.45, z], yaw, 1.1, 0.6, { frame: 0x3a5a5a, bars: [2, 0], curtain: 0, sill: "none", glow: 1.5 }); }
