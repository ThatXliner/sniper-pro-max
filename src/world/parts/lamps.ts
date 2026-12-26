/**
 * What lamps look like up close: covers with something behind them, posts with a door, a number and years of weather on them.
 * All of it is drawn only. What feet, bullets and the baked light know of a lamp is the plain shape its caller hides under this.
 * No two are the same, and the dice come from where a lamp stands, so none of it touches the kit's own.
 */
import type { Kit } from "../kit";
import { letters, shade, textWidth, write } from "../steelwork";
import type { SurfaceId } from "../surfaces";
import { unseen } from "./forms";
import { hash, lerp, limb, loft, mix, placed, rgb, skin, type V2, type V3 } from "./mesh";
import { roundMark, type Drum } from "./round";
import { trim } from "./wear";

const TAU = Math.PI * 2;
/** What's behind the glass. The order is the shader's: see `src/engine/lens.ts` */
const KIND = { street: 0, streetLit: 1, pane: 2, paneLit: 3, warmTubes: 4, coolTubes: 5, bulb: 6 } as const;
type LensKind = keyof typeof KIND;
const RUST = 0x94552c, SOOT = 0x40352a, DUST = 0xa8987c, PRIMER = 0xb8a890;

/** How many lamps have already stood at a spot. Both halves of a map are drawn at the same numbers, and the two shouldn't be twins. */
const stood = new WeakMap<Kit, Map<string, number>>();
type Dice = (n: number) => number;
/** Dice for one lamp, from 0 to 1. The same number always comes up the same. */
function dice(k: Kit, p: V3): Dice {
  const seen = stood.get(k) ?? new Map<string, number>(), at = p.map((v) => v.toFixed(2)).join(), n = seen.get(at) ?? 0; stood.set(k, seen.set(at, n + 1));
  return (i) => hash(p[0] * 1.37 + p[1] * 3.1 + n * 17.3 + i * 5.77, p[2] * 0.91 + i * 2.39 + n * 7.1);
}
/** A lamp's own fraction, kept off its ends where rounding on the graphics card could turn it into the next kind. */
const own = (d: Dice) => 0.02 + d(0) * 0.96;
const numbers = (half: V2, kind: LensKind, seed: number) => (): V3 => [half[0], half[1], KIND[kind] + seed];

/** A cover through a grid of points. `uv` is metres from its middle. */
function lens(k: Kit, P: V3[][], uv: (i: number, j: number) => V2, half: V2, kind: LensKind, seed: number, closed = false) { skin(k, "lens", P, { soup: false, solid: false, crease: 0.2, closed, uv, tint: numbers(half, kind, seed) }); }
/** Something turned on a lathe, from its outline of radius and height. */
function lathe(k: Kit, s: SurfaceId, outline: V2[], seg: number, o: { tint?: number | ((i: number, j: number) => V3); crease?: number } = {}) { skin(k, s, Array.from({ length: seg }, (_, i) => { const a = (i / seg) * TAU; return outline.map(([r, y]): V3 => [Math.sin(a) * r, y, Math.cos(a) * r]); }), { soup: false, solid: false, closed: true, crease: o.crease ?? 0.6, tint: o.tint }); }
/** A glow and a few moths, which only come out where it's dark. */
function air(k: Kit, at: V3, size: number, moths: number, seed: number) {
  let b = k.batches.get("lampAir"); if (!b) k.batches.set("lampAir", (b = { pos: [], nor: [], uv: [], col: [], idx: [] }));
  for (let i = 0; i <= moths; i++) { const base = b.pos.length / 3; for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as V2[]) { b.pos.push(...at); b.nor.push(0, 1, 0); b.uv.push(u, v); b.col.push(i ? 0.02 : size, i ? 1 : 0, i + seed); } b.idx.push(base, base + 1, base + 2, base, base + 2, base + 3); }
}

/** A lit cover over tubes, hanging with its underside at `y`, in place of a plain glowing box. To feet, bullets and the bake it's still that box. */
export function tubes(k: Kit, x: number, y: number, z: number, w: number, h: number, d: number, hue: "warm" | "cool" = "warm") {
  unseen(k, () => k.box(hue === "warm" ? "lampWarm" : "lampCool", x, y, z, w, h, d, { solid: false, bevel: 0 }));
  const turn = w > d, hx = (turn ? d : w) / 2, hz = (turn ? w : d) / 2, seed = own(dice(k, [x, y, z])), r = Math.min(h, hx * 0.8), kind = hue === "warm" ? "warmTubes" : "coolTubes" as const;
  // down one side, along the bottom and up the other: u is measured round the bend
  const row: V2[] = [[-hx, y + h], [-hx, y + h - r + r * 0.4], [-hx + r * 0.6, y], [hx - r * 0.6, y], [hx, y + h - r + r * 0.4], [hx, y + h]], at = (a: number, b: number, c: number): V3 => (turn ? [x + c, b, z - a] : [x + a, b, z + c]);
  lens(k, row.map(([a, b]) => [at(a, b, -hz), at(a, b, hz)]), (i, j) => [row[i]![0], j ? hz : -hz], [hx, hz], kind, seed);
  for (const e of [-1, 1]) { const rim = e > 0 ? row : [...row].reverse(); lens(k, rim.map(([a, b]) => [at(a, b, e * hz), at(a, y + h, e * hz)]), (i, j) => [rim[i]![0], e * (hz - 0.02 * j)], [hx, hz], kind, seed); }
}
/** A round glass jar with a bulb in it, hanging from `p`. */
export function jar(k: Kit, p: V3, r = 0.085, long = 0.15, o: { glow?: number } = {}) {
  const d = dice(k, p), seed = own(d), line: V2[] = [[0.02, -long], [r * 0.72, -long * 0.86], [r, -long * 0.45], [r * 0.86, 0]];
  const N = 8; lens(k, Array.from({ length: N }, (_, i) => line.map(([q, y]): V3 => [p[0] + Math.sin((i / N) * TAU) * q, p[1] + y, p[2] + Math.cos((i / N) * TAU) * q])), (i, j) => [(i / N) * TAU * r, line[j]![1] + long * 0.5], [r, long / 2], "bulb", seed, true);
  air(k, [p[0], p[1] - long / 2, p[2]], o.glow ?? 0.55, 2, seed);
}
/** A dish of light seen from below, `r` across from its middle, as in a factory. */
export function dish(k: Kit, x: number, y: number, z: number, r: number) {
  const seed = 0.44 + own(dice(k, [x, y, z])) * 0.54, N = 12, ring = (q: number, up: number) => (i: number): V3 => [x + Math.cos((i / N) * TAU) * q, y + up, z + Math.sin((i / N) * TAU) * q], rows = [ring(r, 0.03), ring(r * 0.7, 0), ring(0, -0.015)];
  lens(k, Array.from({ length: N }, (_, i) => rows.map((f) => f(i))), (i, j) => { const q = rows[j]!(i); return [q[0] - x, q[2] - z]; }, [r, r], "streetLit", seed, true);
}

// ---------------------------------------------------------------- posts

/** A bent patch laid against a post, from angle `a` to `b`. Angles run from +x towards +z. */
function patch(d: Drum, a: number, b: number, y0: number, y1: number, tint: number, out: number, parts = 2) {
  const at = (i: number, y: number): V3 => { const q = mix(b, a, i / parts), r = d.r(y) + out; return [Math.cos(q) * r, y, Math.sin(q) * r]; };
  skin(d.k, "paint", Array.from({ length: parts + 1 }, (_, i) => [at(i, y0), at(i, y1)]), { soup: false, solid: false, crease: 0.2, tint });
}
/** Where the paint has come off: a ragged spot of rust with a rim of old undercoat. */
function chip(d: Drum, a: number, y: number, size: number, n: number) {
  const r = d.r(y), spot = (f: number, out: number, tint: number) => { const pts = Array.from({ length: 6 }, (_, i): V3 => { const t = (i / 6) * TAU, q = size * f * (0.66 + 0.62 * hash(i + n, n * 3.1)), b = a - (Math.cos(t) * q * 0.7) / r; return [Math.cos(b) * (r + out), y + Math.sin(t) * q * 1.5, Math.sin(b) * (r + out)]; }); d.k.poly("paint", pts, [Math.cos(a), 0, Math.sin(a)], pts.map((p): V2 => [p[0] + p[2], p[1]]), tint, false, false); };
  spot(1, 0.0025, PRIMER); spot(0.72, 0.0035, RUST);
}
/** What gathers on a post at the height of people: a number, stickers, chips and rust. */
function lived(d: Drum, roll: Dice, h: number, tint: number, chips: number) {
  const { k } = d, side = roll(1) * TAU, low = d.r(1);
  // its number, on a tin plate strapped round it
  const text = `${"LNTK"[Math.floor(roll(2) * 4)]}${"0123457"[Math.floor(roll(3) * 7)]}${"0123457"[Math.floor(roll(4) * 7)]}`, size = 0.05, y = 1.95 + roll(5) * 0.35, out = d.r(y) + 0.008, w = textWidth(text, size) + 0.035, pale = roll(6) < 0.5;
  placed(k, [0, 0, 0], side, () => { const x = w / 2, q: V3[] = [[-x, y - 0.02, out], [x, y - 0.02, out], [x, y + size + 0.02, out], [-x, y + size + 0.02, out]]; k.poly("paint", q, [0, 0, 1], q.map((p): V2 => [p[0], p[1]]), pale ? 0xe8dfc4 : 0x2c3a52, false, false); write(k, "paint", letters(text, -textWidth(text, size) / 2, 0, size, 0.17), 0, (u, v) => [u, y + v, out + 0.002], [0, 0, 1], pale ? 0x20242a : 0xe8e4d4); });
  // stickers people left, half of them picked at
  if (roll(7) < 0.7) { const a = side + 1.6 + roll(8) * 2.4, up = 1.25 + roll(9) * 0.45, wide = 0.055 / d.r(up), c = [0xe8dcc0, 0xd8d23a, 0xc8485a, 0x3f86a0][Math.floor(roll(10) * 4)]!; patch(d, a - wide, a + wide * (0.4 + 0.6 * roll(11)), up, up + 0.1, c, 0.0025); roundMark(d, (["face", "snail", "shroom", "crown"] as const)[Math.floor(roll(12) * 4)]!, a - wide * 0.1, up + 0.05, { wide: 0.085, high: 0.07, tint: 0x24222a, strength: 0.9, out: 0.009 }); }
  for (let i = 0; i < chips; i++) { const q = roll(20 + i), up = 0.12 + q * q * 2.6; chip(d, roll(30 + i) * TAU, up, 0.026 + roll(40 + i) * 0.04, i + side); }
  // rust runs down from where water sits
  roundMark(d, "streakB", roll(14) * TAU, h * 0.62, { wide: 0.17, high: 0.9 + roll(15) * 0.8, tint: roll(16) < 0.6 ? RUST : SOOT, strength: 0.95, out: 0.011 });
  roundMark(d, "streakA", roll(17) * TAU, 0.62, { wide: Math.min(0.24, low * 1.9), high: 0.75, tint: RUST, strength: 1, out: 0.014 });
}
export interface PostLook { kind: "street" | "old" | "twin"; h: number; on: boolean; tint: number }
/** Draws a lamp post round 0,0,0 with its arm along +z. `p` is where it will stand, for its dice. About 470 triangles, 720 with two arms, and 320 for an old one. */
export function post(k: Kit, p: V3, o: PostLook) {
  const roll = dice(k, p), seed = own(roll), { h } = o, tint = shade(o.tint, 0.88 + roll(50) * 0.22);
  // years of being leaned on by lorries: half a degree, so the top stays within its own width of what stops you
  trim(k, () => placed(k, [0, 0, 0], 0, () => (o.kind === "old" ? iron(k, roll, seed, h, tint, o.on) : street(k, roll, seed, h, tint, o)), { pitch: (roll(51) - 0.5) * 0.018, roll: (roll(52) - 0.5) * 0.018 }));
}
function street(k: Kit, roll: Dice, seed: number, h: number, tint: number, o: PostLook) {
  const top = h - 0.45, SEG = 9, r = (y: number) => (y < 0.9 ? mix(0.142, 0.124, y / 0.9) : mix(0.09, 0.055, Math.min(1, (y - 0.9) / (top - 0.9)))), d: Drum = { k, x: 0, z: 0, r }, dark = shade(tint, 0.72), two = o.kind === "twin", seam = 2.9 + roll(53) * (h - 4.4) * 0.6;
  // some get a coat of whatever paint was left, as high as a man can reach
  const coat = roll(54) < 0.35 ? shade([0x7a8a80, 0x8a8478, 0x5f7078][Math.floor(roll(55) * 3)]!, 1) : tint;
  k.box("paint", 0, -0.03, 0, 0.36, 0.055, 0.36, { solid: false, bevel: 0, tint: 0x8c7460, yaw: 0.05 - roll(56) * 0.1 }); for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as V2[]) placed(k, [x * 0.142, 0.022, z * 0.142], roll(57 + x + z * 2) * 2, () => lathe(k, "paint", [[0.021, 0], [0.018, 0.02], [0, 0.028]], 4, { tint: 0x9a6a4c, crease: 0.9 }));
  lathe(k, "paint", [[0.142, 0], [0.124, 0.9], [0.09, 0.96], [r(seam), seam]], SEG, { /* mud and dogs */ tint: (_, j) => (j ? rgb(coat) : lerp(rgb(coat), rgb(DUST), 0.55 + roll(18) * 0.35)) }); lathe(k, "paint", [[r(seam), seam], [0.055, top]], SEG, { tint }); lathe(k, "paint", [[r(seam) + 0.009, seam - 0.02], [r(seam) + 0.007, seam + 0.025]], SEG, { tint: dark });
  // the little door to its wiring, standing a finger's width proud on its hinge side
  const a = roll(60) * TAU, w = 0.55; patch(d, a - w - 0.07, a + w + 0.07, 0.3, 0.74, 0x1c1e20, 0.0015, 2); patch(d, a - w, a + w * 0.97, 0.315, 0.725, shade(coat, roll(61) < 0.3 ? 1.25 : 0.94), 0.006, 3); patch(d, a + w * 0.55, a + w * 0.75, 0.5, 0.53, 0x2a2622, 0.008, 1);
  lived(d, roll, h, tint, 3); lathe(k, "paint", [[0.072, top - 0.09], [0.062, top + 0.03]], 8, { tint: dark });
  if (two) lathe(k, "paint", [[0.056, top], [0.05, h - 0.02], [0.03, h + 0.03], [0, h + 0.045]], 8, { tint });
  for (const g of two ? [0, Math.PI] : [0]) placed(k, [0, 0, 0], g, () => {
    // one easy bend from upright to level
    const A: V2 = [0, top], B: V2 = [0, h + 0.13], C: V2 = [0.66, h + 0.27], D: V2 = [1.44, h + 0.23 + (roll(62) - 0.5) * 0.05], N = 7, pts = Array.from({ length: N + 1 }, (_, i): V3 => { const t = i / N, u = 1 - t, c = (q: 0 | 1) => u * u * u * A[q] + 3 * u * u * t * B[q] + 3 * u * t * t * C[q] + t * t * t * D[q]; return [0, c(1), c(0)]; });
    limb(k, "paint", pts, (t) => mix(two ? 0.042 : 0.054, 0.034, t), 5, { soup: false, solid: false, crease: -0.2, tint }); placed(k, [0, D[1], D[0] - 0.04], (roll(63 + g) - 0.5) * 0.12, () => head(k, roll, g ? 0.02 + ((seed * 3.7) % 1) * 0.96 : seed, tint, o.on), { pitch: -0.09 - roll(64) * 0.05 });
  });
}
/** The head of a street light, its neck at 0,0,0 and its nose along +z. */
function head(k: Kit, roll: Dice, seed: number, tint: number, on: boolean) {
  const skinned = shade(roll(65) < 0.5 ? 0x9a9e9c : tint, 0.95), N = 8, ring = (z: number, w: number, up: number, y = 0): V3[] => Array.from({ length: N }, (_, i) => { const a = -((i + 0.5) / N) * TAU, s = Math.sin(a); return [Math.cos(a) * w, y + s * (s < 0 ? up * 0.42 : up), z]; });
  loft(k, "paint", [ring(-0.02, 0.046, 0.046), ring(0.1, 0.058, 0.055), ring(0.22, 0.14, 0.085), ring(0.52, 0.146, 0.09), ring(0.7, 0.11, 0.066), ring(0.76, 0.04, 0.03)].reverse(), { soup: false, solid: false, crease: -0.1, tint: skinned });
  const hx = 0.112, hz = 0.245, mid = 0.45, X = [-1, -0.62, 0, 0.62, 1], Z = [-1, -0.75, 0, 0.75, 1];
  lens(k, X.map((u) => Z.map((v): V3 => [u * hx * (Math.abs(v) === 1 ? 0.7 : 1), -0.034 - 0.05 * (1 - u * u) * (1 - v ** 6) - 0.006, mid + v * hz])), (i, j) => [X[i]! * hx, Z[j]! * hz], [hx, hz], on ? "streetLit" : "street", seed);
  // the eye that tells it when it's night
  if (roll(66) < 0.6) placed(k, [0, 0.082, 0.36], 0, () => lathe(k, "paint", [[0.032, 0], [0.032, 0.045], [0, 0.055]], 7, { tint: roll(67) < 0.5 ? 0x3a5a78 : 0x2a2c2e }));
  if (on) air(k, [0, -0.1, mid], 0.95, 5, seed);
}
/** An iron post with a glass lantern on it. */
function iron(k: Kit, roll: Dice, seed: number, h: number, tint: number, on: boolean) {
  const r = (y: number) => (y < 0.42 ? mix(0.165, 0.135, y / 0.42) : mix(0.068, 0.043, Math.min(1, (y - 0.42) / (h - 1.2)))), d: Drum = { k, x: 0, z: 0, r };
  lathe(k, "paint", [[0.2, -0.04], [0.19, 0.07], [0.135, 0.12], [0.135, 0.4], [0.165, 0.45], [0.068, 0.54]], 8, { tint: (_, j) => (j > 1 ? rgb(tint) : lerp(rgb(tint), rgb(DUST), 0.3 + roll(18) * 0.3)), crease: 0.75 }); lathe(k, "paint", [[0.068, 0.54], [0.06, 1.02], [0.082, 1.05], [0.056, 1.1], [0.043, h - 0.75], [0.05, h - 0.62], [0.135, h - 0.46], [0.125, h - 0.41]], 8, { tint, crease: 0.55 });
  k.box("paint", 0, h - 0.74, 0, 0.62, 0.03, 0.03, { solid: false, bevel: 0, tint, yaw: roll(70) * 0.3 });
  const R0 = 0.118, R1 = 0.178, y0 = h - 0.42, y1 = h, at = (i: number, q: number, y: number): V3 => [Math.sin((i / 6) * TAU) * q, y, Math.cos((i / 6) * TAU) * q], half: V2 = [R1 / 2, (y1 - y0) / 2];
  for (let i = 0; i < 6; i++) {
    lens(k, [[at(i, R0, y0), at(i, R1, y1)], [at(i + 1, R0, y0), at(i + 1, R1, y1)]], (u, v) => [(u - 0.5) * (v ? R1 : R0), (v - 0.5) * (y1 - y0)], half, on ? "paneLit" : "pane", seed);
    skin(k, "paint", [-0.07, 0, 0.07].map((e) => [at(i + e, (R0 + 0.008) * (e ? 0.985 : 1), y0), at(i + e * 0.8, (R1 + 0.008) * (e ? 0.985 : 1), y1)]), { soup: false, solid: false, crease: 0.99, tint });
  }
  lathe(k, "paint", [[0.15, h - 0.01], [0.245, h - 0.02], [0.235, h + 0.02], [0.09, h + 0.13], [0.052, h + 0.17], [0, h + 0.27]], 6, { tint: shade(tint, roll(71) < 0.3 ? 1.5 : 1), crease: 0.8 });
  for (let i = 0; i < 2; i++) chip(d, roll(30 + i) * TAU, 0.7 + roll(20 + i) * 1.6, 0.016 + roll(40 + i) * 0.014, i + seed * 9); roundMark(d, "streakB", roll(14) * TAU, h - 1.35, { wide: 0.09, high: 0.9, tint: RUST, strength: 0.9, out: 0.009 });
  if (on) air(k, [0, h - 0.24, 0], 0.8, 4, seed);
}
