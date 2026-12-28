import type { Kit } from "../../kit";
import { flat } from "../../shapes";
import { blend, instead, lathe, luck, near, type Luck } from "../../parts/hand";
import { add, limb, loft, mix, noise, placed, rgb, skin, stick, type V2, type V3 } from "../../parts/mesh";
import { duck, write } from "../../parts/odds";
import { carousel } from "../../parts/yard";
import { globe } from "./toys";

/** The gallopers: the shared `carousel` for feet and bullets, and these in its place to look at. Everything stands where it stood. */
const TAU = Math.PI * 2, GOLD = 0xe0a63c, BLUE = 0x2f5f7f, INK = 0x1c1512, R = 4.4, loose = { solid: false, soup: false, crease: -0.5 } as const;
const by = (c: V3, f: number): V3 => [c[0] * f, c[1] * f, c[2] * f], to = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

export function gallopers(k: Kit, tints: [number, number]) { instead(k, () => carousel(k, [0, 0, 0], { lit: true, tints }), (g) => { round(g, tints); drum(g, tints); COATS.forEach((c, i) => { const a = (i / 9) * TAU + (i % 2) * 0.05, r = i % 2 ? 2.35 : 3.35, y = 0.35 + (i % 3) * 0.13; horse(g, [Math.cos(a) * r, y, Math.sin(a) * r], -a, c, i); }); }); }

// ---------------------------------------------------------------- the horses

interface Coat { name: string; hide: number; mane: number; cloth: number; /** dapples, socks and a blaze, or stripes */ how: "plain" | "dapple" | "socks" | "zebra" }
/** Nine of them, each painted by hand. One is a zebra: it was cheaper. */
const COATS: Coat[] = [
  { name: "DOLLY", hide: 0xf2ead8, mane: 0xc8973c, cloth: 0xb83a30, how: "plain" }, { name: "SOOT", hide: 0x4a4240, mane: 0x241e20, cloth: 0xd89a2e, how: "socks" }, { name: "KEVIN", hide: 0xf0ece2, mane: 0x2a2628, cloth: 0x3f7a4a, how: "zebra" },
  { name: "TOFFEE", hide: 0xb47a42, mane: 0xf0dcb0, cloth: 0x2f5f8f, how: "socks" }, { name: "PEARL", hide: 0xd4d2cc, mane: 0xf6f2ea, cloth: 0xa8486c, how: "dapple" }, { name: "REX", hide: 0x8a3f26, mane: 0x3a1c16, cloth: 0xe0a63c, how: "socks" },
  { name: "STORM", hide: 0x9aa0a4, mane: 0x3c4046, cloth: 0xb83a30, how: "dapple" }, { name: "QUACK", hide: 0xf2ead8, mane: 0x2f7f88, cloth: 0x2f7f88, how: "plain" }, { name: "GINGER", hide: 0xc87838, mane: 0x8a3c1c, cloth: 0x3f7a4a, how: "plain" },
];
/** Down the middle of a horse from its rump to its nose: how far on, how high, half as wide, half as deep, and which way it's heading there. */
const SPINE: readonly (readonly [number, number, number, number, number])[] = [[-0.61, 1.06, 0.03, 0.04, 0], [-0.57, 1.06, 0.11, 0.13, 0], [-0.45, 1.05, 0.172, 0.19, 0], [-0.28, 1.03, 0.178, 0.195, -0.05], [-0.06, 1, 0.158, 0.172, 0], [0.16, 1.01, 0.172, 0.195, 0.15], [0.31, 1.08, 0.152, 0.2, 0.6], [0.4, 1.22, 0.105, 0.162, 1.05], [0.45, 1.38, 0.08, 0.125, 1.2], [0.5, 1.53, 0.068, 0.1, 0.9], [0.58, 1.605, 0.066, 0.09, 0], [0.68, 1.575, 0.068, 0.09, -0.6], [0.77, 1.49, 0.047, 0.062, -0.8], [0.85, 1.4, 0.04, 0.046, -0.8], [0.892, 1.356, 0.043, 0.046, -0.8], [0.912, 1.336, 0.022, 0.024, -0.8]];
const SIDES = 10;
/** A ring round the horse at a place along `SPINE`, `out` times as big as the horse is there. */
const girth = (t: number, out = 1, seg = SIDES): V3[] => { const i = Math.min(SPINE.length - 2, Math.floor(t)), f = t - i, [z, y, w, h, a] = SPINE[i]!.map((v, n) => mix(v, SPINE[i + 1]![n]!, f)) as [number, number, number, number, number]; return Array.from({ length: seg }, (_, j): V3 => { const q = (j / seg) * TAU, u = Math.sin(q) * h * out; return [Math.cos(q) * w * out, y + u * Math.cos(a), z - u * Math.sin(a)]; }); };
/** A strap round it. */
const strap = (g: Kit, t: number, wide: number, out: number, tint: number) => skin(g, "enamel", (() => { const a = girth(t - wide / 2, out, SIDES), b = girth(t + wide / 2, out, SIDES); return a.map((p, i) => [p, b[i]!]); })(), { ...loose, closed: true, tint });

function horse(g: Kit, p: V3, yaw: number, c: Coat, n: number) {
  placed(g, p, yaw, () => {
    const l = luck([p[0], 0, p[2]], 71), hide = rgb(c.hide), dark = rgb(blend(c.hide, 0x2a1c1c, 0.62)), white = rgb(0xf4ecdc), s = l(0, 60), zebra = c.how === "zebra", paint = (q: V3, f: number): V3 => {
      if (zebra) return Math.sin(q[2] * 34 + q[1] * 13 + Math.sin(q[1] * 17) * 0.8) > 0.05 ? by(rgb(INK), 1.4) : hide; const v = noise(q[0] * 9 + s, q[1] * 9 + q[2] * 11);
      return by(c.how === "dapple" ? to(hide, white, v > 0.55 ? 0.75 : 0) : hide, f * (0.86 + 0.22 * v)); };
    // one skin from tail to nose, darker below, with a soft nose and a blaze
    const rings = SPINE.map((_, i) => girth(i)); loft(g, "paint", rings, { ...loose, tint: (i, j) => { const q = rings[j]![i]!, under = Math.sin((i / SIDES) * TAU); return j > 12 ? (c.how === "socks" ? to(dark, white, under > 0.2 ? 0.8 : 0.1) : dark) : j > 9 && under > 0.9 && c.how === "socks" ? white : paint(q, under < -0.5 ? 0.62 : 1); } });
    // legs, no two gaits the same: thigh, knee, fetlock, hoof
    const kick = l(-0.05, 0.05), legs: [number, V2[]][] = [[-1, [[0.27, 0.98], [0.47, 0.83 + kick], [0.4, 0.62], [0.43, 0.53]]], [1, [[0.25, 0.98], [0.42, 0.74 - kick], [0.62, 0.6], [0.69, 0.55]]], [-1, [[-0.42, 1], [-0.37, 0.8], [-0.56, 0.62 + kick], [-0.66, 0.47]]], [1, [[-0.42, 1], [-0.3, 0.78], [-0.44, 0.58], [-0.46, 0.41 + kick]]]];
    for (const [e, line] of legs) {
      const at = line.map(([z, y], i): V3 => [e * [0.055, 0.1, 0.092, 0.09][i]!, y, z]), r = line[0]![0] < 0 ? [0.098, 0.066, 0.036, 0.032] : [0.085, 0.05, 0.033, 0.03]; limb(g, "paint", at, (t) => r[Math.round(t * 3)]!, 6, { ...loose, tint: (_, j) => (j > 1 && c.how === "socks" ? white : j > 2 && !zebra ? dark : zebra && j % 2 ? by(rgb(INK), 1.4) : by(paint(at[j]!, 1), 0.92)) });
      const [a, b] = [at[2]!, at[3]!], pitch = Math.atan2(b[2] - a[2], -(b[1] - a[1])); lathe(g, "enamel", b, [[0, -0.075], [0.047, -0.072], [0.034, 0.012]], { seg: 6, pitch: -pitch, tint: n === 5 ? GOLD : 0x3a2c28 });
    }
    // a mane carved in curls that fall to one side, and one over the eyes
    const side = n % 2 ? 1 : -1, hair = rgb(c.mane), lock = (z: number, y: number, long: number, out: number, back: number, f: number) => limb(g, "paint", [[-side * 0.012, y, z], [side * out * 0.75, y - long * 0.12, z - back * 0.35], [side * out, y - long * 0.62, z - back * 0.7], [side * out * 0.8, y - long, z - back * 0.3]], (t) => [0.045, 0.062, 0.046, 0.006][Math.round(t * 3)]!, 5, { ...loose, tint: (i, j) => by(hair, f * (i % 2 ? 1.12 : 0.75) * (j === 3 ? 0.7 : 1)) });
    for (let i = 0; i < 6; i++) { const t = 6.35 + i * 0.68, top = girth(t, 0.97, 4)[1]!; lock(top[2], top[1], 0.29 - i * 0.02, 0.14 - i * 0.012, l(0.08, 0.14), l(0.88, 1.1)); } limb(g, "paint", [[0, 1.685, 0.57], [side * 0.02, 1.7, 0.66], [side * 0.03, 1.61, 0.745]], (t) => [0.03, 0.034, 0.005][Math.round(t * 2)]!, 5, { ...loose, tint: () => hair });
    const flick = l(-0.09, 0.09); limb(g, "paint", [[0, 1.1, -0.55], [flick * 0.3, 1.155, -0.655], [flick * 0.7, 1.09, -0.755], [flick, 0.95, -0.8], [flick * 1.5, 0.76, -0.815], [flick, 0.6, -0.89]], (t) => [0.03, 0.045, 0.058, 0.068, 0.052, 0.005][Math.round(t * 5)]!, 6, { ...loose, tint: (i, j) => by(hair, (i % 2 ? 1.15 : 0.75) * (j > 2 ? 0.85 : 1)) });
    // ears, eyes with lids, nostrils and a mouth that's been open since 1911
    for (const e of [-1, 1]) {
      lathe(g, "paint", [e * 0.042, 1.67, 0.545], [[0.024, 0], [0.026, 0.04], [0, 0.115]], { seg: 5, roll: -e * 0.28, pitch: l(-0.35, 0.1), tint: (u, j) => (j === 1 && u > 0.1 && u < 0.4 ? by(dark, 0.8) : zebra ? hide : by(hide, 0.95)) });
      const eye = (r: number, h: number, out: number, tint: number, dz = 0, dy = 0) => { const q = Array.from({ length: 7 }, (_, i): V3 => { const a = (i / 7) * TAU; return [e * (0.0655 + out - Math.abs(Math.sin(a)) * h * 0.12), 1.6 + dy + Math.sin(a) * h - Math.cos(a) * r * 0.35, 0.685 + dz + Math.cos(a) * r]; }); flat(g, "enamel", e > 0 ? q.reverse() : q, tint, false); };
      eye(0.03, 0.021, 0.004, zebra ? 0xf4ecdc : blend(c.hide, 0x201418, 0.8)); eye(0.021, 0.016, 0.006, 0x3a1c10); eye(0.006, 0.006, 0.0075, 0xffffff, 0.006, 0.006);
      const nose = (z: number, y: number, a: number, b: number): V3[] => { const q: V3[] = [[e * 0.044, y + b, z - a], [e * 0.047, y, z + a], [e * 0.044, y - b, z - a * 0.4]]; return e < 0 ? q : q.reverse(); }; flat(g, "enamel", nose(0.885, 1.375, 0.012, 0.012), INK, false); stick(g, "enamel", [e * 0.04, 1.335, 0.868], [e * 0.041, 1.372, 0.832], 0.006, 0.006, 0x7a2a2a);
      // reins, and a rosette where they meet the bridle
      limb(g, "enamel", [[e * 0.052, 1.39, 0.83], [e * 0.14, 1.27, 0.5], [e * 0.1, 1.27, 0.2]], () => 0.0075, 3, { ...loose, tint: c.cloth }); lathe(g, "enamel", [e * 0.066, 1.655, 0.645], [[0.024, 0], [0.014, 0.014], [0, 0.016]], { seg: 6, roll: -e * 1.5, tint: GOLD });
    }
    strap(g, 12.7, 0.34, 1.08, c.cloth); strap(g, 10.35, 0.22, 1.06, c.cloth); strap(g, 6.15, 0.3, 1.05, c.cloth); strap(g, 4.25, 0.3, 1.04, 0x5a3426);
    // a cloth over its back with a gold hem, its name on, and a saddle with a lip each end
    const back = (z: number, a: number, out: number): V3 => { const q = girth(z < -0.06 ? 3 + (z + 0.28) / 0.22 : 4 + (z + 0.06) / 0.22, 1, 4), w = q[0]![0], mid = q[0]![1], h = q[1]![1] - mid; return [Math.sin(a) * (w + out), mid + Math.cos(a) * (h + out), z]; };
    const drape = (z0: number, z1: number, span: number, out: number, rows: number, tint: (i: number, j: number) => V3, lip = 0) => { const P = Array.from({ length: 9 }, (_, i) => Array.from({ length: rows + 1 }, (_, j) => { const t = j / rows, up = lip * (2 * t - 1) ** 2 * Math.max(0, 1 - (Math.abs(i - 4) / 3) ** 2); return back(mix(z0, z1, t), (i / 4 - 1) * span, out + up); })); skin(g, "enamel", P, { ...loose, tint, flip: true, sharp: true }); }, cl = rgb(c.cloth), gold = rgb(GOLD);
    drape(-0.27, 0.15, 1.72, 0.012, 3, (i, j) => (i === 0 || i === 7 ? gold : j === 0 || j === 2 ? by(cl, 0.7) : cl)); drape(-0.2, 0.09, 1.1, 0.03, 4, (i, j) => by(rgb(0x7a4426), (j === 0 || j === 3 ? 1.35 : 0.9) * (i === 0 || i === 7 ? 0.7 : 1)), 0.055);
    for (const e of [-1, 1]) { write(g, c.name, [e * 0.18, 1.045, -0.06], [0, 0, -e], [e * 0.12, 0.99, 0], 0.062, c.how === "socks" ? 0xfff4d8 : 0xffe9b0, { l, middle: true, s: "enamel", thick: 0.011 }); stick(g, "enamel", [e * 0.183, 1, 0.075], [e * 0.2, 0.8, 0.08], 0.016, 0.006, 0x5a3426); limb(g, "enamel", [[e * 0.2, 0.81, 0.08], [e * 0.2, 0.745, 0.035], [e * 0.2, 0.745, 0.125], [e * 0.2, 0.81, 0.08]], () => 0.007, 3, { ...loose, tint: GOLD }); }
    if (n === 7) duck(g, [0, 1.215, -0.06], 0, 1.7);
    // the pole, twisted brass above and worn bright where hands go
    const y0 = 0.35 - p[1], P: V3[][] = Array.from({ length: 6 }, (_, i) => Array.from({ length: 6 }, (_, j): V3 => { const t = j / 5, a = (i / 6) * TAU + t * 5, r = i % 2 ? 0.026 : 0.018; return [Math.cos(a) * r, mix(1.18, y0 + 3.07, t), 0.05 + Math.sin(a) * r]; })); skin(g, "enamel", P.reverse(), { ...loose, closed: true, tint: (i, j) => by(gold, (i % 2 ? 1.25 : 0.6) * (j < 3 ? 1.12 : 0.85)) }); lathe(g, "enamel", [0, y0, 0.05], [[0.05, 0], [0.045, 0.018], [0.02, 0.03], [0.02, 0.87 - y0]], { seg: 6, tint: (_, j) => by(gold, j ? 0.85 : 0.5) });
  });
}

// ---------------------------------------------------------------- what they go round

const ring = (a: number, r: number, y: number): V3 => [Math.cos(a) * r, y, Math.sin(a) * r];
/** Something wrapped round the middle, `n` pieces to the turn, through [radius, height] from the bottom up. */
const wrap = (g: Kit, s: Parameters<typeof skin>[1], n: number, line: (i: number) => readonly V2[], tint: (i: number, j: number) => V3, crease = 0.6) => skin(g, s, Array.from({ length: n }, (_, i) => line(i).map(([r, y]) => ring(-(i / n) * TAU, r, y))), { solid: false, soup: false, closed: true, crease, sharp: true, tint });

function round(g: Kit, [c1, c2]: [number, number]) {
  const l = luck([0, 0, 0], 72), a = rgb(c1), b = rgb(c2), gold = rgb(GOLD), W = 12;
  // the floor is laid in wedges, every board square to the way round, and worn pale where people get on
  for (let i = 0; i < W; i++) {
    const m = ((i + 0.5) / W) * TAU, c = Math.cos(m), s = Math.sin(m), wood = near(l, 0xc8a888, 0.12), rows = [1, 2, 2.9, 3.8, R - 0.03]; for (let j = 0; j < 4; j++) for (let q = 0; q < 2; q++) { const f = [[q, j], [q, j + 1], [q + 1, j + 1], [q + 1, j]].map(([u, v]) => ring(((i + u! / 2) / W) * TAU, rows[v!]!, 0.352)); g.poly("wood", f.reverse(), [0, 1, 0], f.map((p): V2 => [(p[0] * -s + p[2] * c) / 2 + i * 0.37, (p[0] * c + p[2] * s) / 2]), blend(wood, j === 3 ? 0xf0dcc0 : 0x5a4030, [0.12, 0.3, 0.12, 0.3][j]!), false, false); }
    flat(g, "enamel", [ring((i / W) * TAU - 0.004, 1.1, 0.3545), ring((i / W) * TAU + 0.004, 1.1, 0.3545), ring((i / W) * TAU + 0.0025, R - 0.1, 0.3545), ring((i / W) * TAU - 0.0025, R - 0.1, 0.3545)].reverse(), 0x6a5a48, false);
  }
  // its edge: a brass nosing, painted panels, and dirt off everybody's boots
  wrap(g, "paint", 32, () => [[R + 0.02, 0], [R + 0.02, 0.05], [R + 0.02, 0.25], [R + 0.045, 0.26]], (i, j) => (j === 0 ? by(a, 0.4) : j === 2 ? gold : i % 4 === 0 ? gold : i % 8 < 4 ? a : b)); wrap(g, "enamel", 32, () => [[R + 0.045, 0.26], [R + 0.045, 0.355], [R - 0.17, 0.3575]], (_, j) => by(gold, j ? 1.15 : 0.7), 0.3);
  // the top, sewn from sixteen gores, with a hem of scallops
  const stripe = (i: number) => (Math.floor(i / 2) % 2 ? a : b), hem = (i: number) => { const t = (i % 4) / 4; return 3.02 - Math.sin(t * Math.PI) * 0.17; };
  wrap(g, "paint", 32, () => [[R + 0.27, 3.56], [2.2, 4.36], [0.12, 5.34]], stripe, 0.2); wrap(g, "enamel", 32, () => [[R + 0.27, 3.52], [R + 0.33, 3.55], [R + 0.33, 3.6], [R + 0.24, 3.61]], (i, j) => by(gold, [0.6, 1, 1.2][j]! * (i % 2 ? 1 : 0.88)), 0.3);
  wrap(g, "paint", 64, (i) => [[R + 0.27, hem(i)], [R + 0.27, hem(i) + 0.05], [R + 0.27, 3.54]], (i, j) => (j ? (Math.floor(i / 4) % 2 ? b : a) : gold)); skin(g, "paint", Array.from({ length: 32 }, (_, i) => [ring((i / 32) * TAU, R + 0.255, hem(i * 2)), ring((i / 32) * TAU, R + 0.255, 3.54)]), { solid: false, soup: false, closed: true, tint: by(b, 0.8).reduce((v, q) => (v << 8) | Math.round(255 * Math.min(1, Math.sqrt(q))), 0) });
  // it says what it is, a letter to a gore
  [..."THE GALLOPERS"].forEach((ch, i) => { const m = -((i + 0.5) / 16) * TAU ; const r = R + 0.285; if (ch !== " ") write(g, ch, ring(m, r, 3.27), [Math.sin(m), 0, -Math.cos(m)], [0, 1, 0], 0.32, i % 2 ? c1 : 0xffe0a0, { middle: true, thick: 0.06, s: "enamel" }); else rosette(g, m, r, 3.27, 0.13, GOLD); }); for (const i of [13, 14, 15]) rosette(g, -((i + 0.5) / 16) * TAU, R + 0.285, 3.27, 0.15, i % 2 ? c1 : GOLD);
  for (let i = 0; i < 16; i++) globe(g, ring((i / 16) * TAU, R + 0.35, 3.42), 0.06, ring((i / 16) * TAU, 1, 0)); lathe(g, "enamel", [0, 5.3, 0], [[0.2, 0], [0.24, 0.04], [0.12, 0.08], [0.21, 0.2], [0.17, 0.33], [0.05, 0.4], [0.03, 0.55], [0, 0.72]], { seg: 10, tint: GOLD });
  // the ceiling: a painted board in every gore, a beam from every post, and the cranks that lift the horses
  for (let i = 0; i < 16; i++) { const p = (i / 16) * TAU, q = ((i + 1) / 16) * TAU, m = (p + q) / 2, c = Math.cos(m), s = Math.sin(m); for (const [r0, r1, t] of [[0.95, 1.5, c1], [1.5, 3.9, i % 2 ? 0xf0e2c4 : 0xa8c4c4], [3.9, R + 0.24, c1]] as const) { const f = [ring(p, r0, 3.42), ring(p, r1, 3.42), ring(q, r1, 3.42), ring(q, r0, 3.42)]; g.poly("siding", f, [0, -1, 0], f.map((v): V2 => [(v[0] * -s + v[2] * c) / 2, (v[0] * c + v[2] * s) / 2]), t, false, false); } }
  for (let i = 0; i < 8; i++) { const m = (i / 8) * TAU, w = 0.045, y = 3.34, e = (r: number, d: number, h: number): V3 => add(ring(m, r, h), [-Math.sin(m) * d, 0, Math.cos(m) * d]), f = (pts: V3[], t: number) => flat(g, "wood", pts, t, false); f([e(1, -w, y), e(R + 0.2, -w, y), e(R + 0.2, w, y), e(1, w, y)], 0xb89068); f([e(1, w, y), e(R + 0.2, w, y), e(R + 0.2, w, 3.42), e(1, w, 3.42)], 0xa07c58); f([e(R + 0.2, -w, y), e(1, -w, y), e(1, -w, 3.42), e(R + 0.2, -w, 3.42)], 0xa07c58);
    // brass posts with a knuckle halfway, dull where nobody polishes
    lathe(g, "enamel", ring(m, R - 0.25, 0.35), [[0.1, 0], [0.09, 0.03], [0.046, 0.06], [0.045, 1.02], [0.066, 1.06], [0.045, 1.1], [0.045, 2.84], [0.1, 2.99]], { seg: 9, tint: (u, j) => by(gold, (u < 0.15 || u > 0.8 ? 1.25 : 0.8) * (j < 2 ? 0.6 : j > 2 && j < 6 ? 1.1 : 0.9)) }); }
}
/** Eight petals painted on something round. */
function rosette(g: Kit, m: number, r: number, y: number, s: number, tint: number) { const o = ring(m, r, y), P = (a: number, d: number): V3 => add(o, [Math.sin(m) * Math.cos(a) * d, Math.sin(a) * d, -Math.cos(m) * Math.cos(a) * d]); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; flat(g, "enamel", [P(a, 0.02), P(a - 0.3, s * 0.62), P(a, s), P(a + 0.3, s * 0.62)], tint, false); } }

/** The drum in the middle: pictures in gilt frames, and the pipes of the organ, which knows four tunes. */
function drum(g: Kit, [c1, c2]: [number, number]) {
  const gold = rgb(GOLD), l = luck([1, 0, 0], 73), r = 1.05; wrap(g, "paint", 24, () => [[r + 0.06, 0.35], [r + 0.06, 0.52], [r + 0.01, 0.58], [r, 0.6], [r, 2.86]], (_, j) => (j === 0 ? by(rgb(c1), 0.8) : j < 3 ? gold : rgb(c2)));
  wrap(g, "enamel", 24, () => [[r, 2.8], [r + 0.09, 2.88], [r + 0.09, 2.94], [r + 0.03, 2.97], [r + 0.03, 3.3], [r + 0.13, 3.42]], (i, j) => (j === 3 ? rgb(i % 2 ? c1 : BLUE) : by(gold, j === 0 ? 0.7 : 1))); for (let i = 0; i < 12; i++) globe(g, ring(((i + 0.5) / 12) * TAU, r + 0.05, 3.14), 0.034, ring(((i + 0.5) / 12) * TAU, 1, 0));
  for (let i = 0; i < 12; i++) {
    const m = ((i + 0.5) / 12) * TAU, put = (u: number, y: number, out = 0.012): V3 => ring(m - u / r, r + out, y), arch = (e: number): V2[] => { const w = 0.19 - e, top = 2.42; return [[-w, 0.8 + e], [w, 0.8 + e], [w, top], ...[1, 2, 3, 4].map((q): V2 => [Math.cos((q / 5) * Math.PI) * w, top + Math.sin((q / 5) * Math.PI) * w]), [-w, top]]; }, fan = (pts: V2[], out: number, tint: number, s: "enamel" | "paint" = "paint") => flat(g, s, pts.map(([u, y]) => put(u, y, out)), tint, false);
    if (i % 6 === 0) { // the organ: a case with pipes in it, tallest in the middle
      fan(arch(-0.035), 0.012, 0x3a2420); for (let q = 0; q < 5; q++) { const u = (q - 2) * 0.077, h = 1.28 - Math.abs(q - 2) * 0.2; lathe(g, "enamel", put(u, 1.12, 0.03), [[0.012, 0], [0.032, 0.1], [0.032, 0.1 + h], [0.026, 0.1 + h]], { seg: 8, tint: (t, j) => by(gold, (0.7 + 0.6 * Math.abs(Math.sin(t * TAU))) * (j ? 1 : 0.5)) }); flat(g, "enamel", [put(u - 0.017, 1.27, 0.066), put(u + 0.017, 1.27, 0.066), put(u, 1.33, 0.066)], INK, false); }
      fan([[-0.2, 0.82], [0.2, 0.82], [0.2, 1.1], [-0.2, 1.1]], 0.04, c1); write(g, "4 TUNES", put(0, 0.96, 0.046), [Math.sin(m), 0, -Math.cos(m)], [0, 1, 0], 0.06, 0xffe0a0, { middle: true, l }); continue;
    }
    fan(arch(-0.03), 0.012, GOLD, "enamel"); const sky = [0x2c4a78, 0x7a2a34, 0x2f6a5a, 0x3a3258][i % 4]!; fan(arch(0), 0.018, sky); picture(g, put, i, c2, sky, l);
  }
}
/** What somebody painted in the panels: the moon, a hill, a horse shoe, a balloon, the sun. */
function picture(g: Kit, put: (u: number, y: number, out?: number) => V3, i: number, c2: number, sky: number, l: Luck) {
  const disc = (u: number, y: number, r: number, tint: number, out = 0.024, n = 10) => flat(g, "enamel", Array.from({ length: n }, (_, q) => put(u + Math.cos((q / n) * TAU) * r, y + Math.sin((q / n) * TAU) * r, out)), tint, false), shape = (pts: V2[], tint: number, out = 0.024) => flat(g, "enamel", pts.map(([u, y]) => put(u, y, out)), tint, false), spark = (u: number, y: number, s: number, tint = 0xffe6a0) => { shape([[u - s * 0.25, y], [u, y - s], [u + s * 0.25, y], [u, y + s]], tint); shape([[u - s, y], [u, y - s * 0.25], [u + s, y], [u, y + s * 0.25]], tint, 0.0245); };
  for (let q = 0; q < 5; q++) spark(l(-0.14, 0.14), q < 2 ? l(1.56, 1.76) : l(2.24, 2.5), l(0.018, 0.034)); const what = i % 5;
  shape([[-0.188, 0.802], [0.188, 0.802], [0.188, 1.12], [0.06, 1.24], [-0.08, 1.16], [-0.188, 1.22]], [0x3f6a3a, 0x8a5a2c, 0x27525a][i % 3]!, 0.021); shape([[-0.188, 0.802], [0.188, 0.802], [0.188, 0.98], [0.02, 1.02], [-0.188, 0.94]], [0x5a8a44, 0xb07a38, 0x3a7078][i % 3]!, 0.023);
  if (what === 1) { disc(0, 2.05, 0.12, 0xfff0c0); disc(0.05, 2.09, 0.1, sky, 0.027); } else if (what === 2) { for (let q = 0; q < 10; q++) { const a = (q / 10) * TAU, c = (t: number, d: number): V2 => [Math.cos(a + t) * d, 1.95 + Math.sin(a + t) * d]; shape([c(-0.2, 0.09), c(0, 0.165), c(0.2, 0.09)], 0xf0a030); } disc(0, 1.95, 0.1, 0xffd060, 0.027); for (const e of [-1, 1]) disc(e * 0.035, 1.97, 0.012, INK, 0.03, 6); shape([[-0.045, 1.925], [0, 1.895], [0.045, 1.925], [0, 1.91]], INK, 0.03); }
  else if (what === 3) { disc(0, 2, 0.13, 0xe04a34, 0.024, 12); shape([[-0.045, 2.124], [-0.05, 1.88], [0.05, 1.88], [0.045, 2.124]], 0xf6e6c0, 0.027); shape([[-0.075, 1.895], [-0.03, 1.77], [0.03, 1.77], [0.075, 1.895]], 0xb03428); shape([[-0.035, 1.68], [0.035, 1.68], [0.04, 1.735], [-0.04, 1.735]], 0x8a5a30); }
  else { const u = (q: number, d: number): V2 => { const a = -0.55 * Math.PI + 0.1 + (q / 7) * (1.9 * Math.PI) - 0.3; return [Math.cos(a + 0.35) * d * 0.85, 1.95 + Math.sin(a + 0.35) * d]; }; for (let q = 0; q < 6; q++) shape([u(q, 0.075), u(q, 0.135), u(q + 1, 0.135), u(q + 1, 0.075)], what ? 0xe8c060 : 0xf0e2c0); }
  write(g, ["LUCK", "LUNA", "SOL", "UP", "LUCK"][what]!, put(0, 1.42, 0.03), (() => { const a = put(-0.1, 1.4), b = put(0.1, 1.4), L = Math.hypot(b[0] - a[0], b[2] - a[2]); return [(b[0] - a[0]) / L, 0, (b[2] - a[2]) / L]; })(), [0, 1, 0], 0.085, c2, { middle: true, l });
}
