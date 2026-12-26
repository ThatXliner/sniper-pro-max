import { spot, type Face } from "../../parts/forms";
import { hash, mix, rgb, skin, type V2, type V3 } from "../../parts/mesh";
import { shape } from "./printed";
import { blend } from "./soft";

/*
 * What hangs on the walls: hills at dusk, somebody important, a ship, flowers in a vase. Painted in thin layers from the back, a couple of dozen strokes each, and no two alike.
 */
type Ink = readonly number[];
/** A picture `w` by `h` with its bottom edge at y: `u` and `v` run from 0 to 1 over it. */
class Canvas {
  private depth = 0.042; readonly right: boolean;
  constructor(readonly f: Face, readonly u: number, readonly y: number, readonly w: number, readonly h: number) { this.right = f.side === "z+" || f.side === "x-"; }
  /** A band of paint across it, from `low` to `high`, brushed from one colour up to another. */
  band(low: (u: number) => number, high: (u: number) => number, from: number, to: number, n = 6, m = 2, streak = 0.12) {
    const o = (this.depth += 0.0006), { f, w, h } = this; skin(f.k, "paint", Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j): V3 => { const p = this.right ? i / n : 1 - i / n, a = low(p), b = Math.max(a, high(p)); return spot(f, this.u + (p - 0.5) * w, this.y + mix(a, b, j / m) * h, o); })), { soup: false, tint: (i, j) => rgb(blend(from, to, j / m), 1 - streak / 2 + hash(i + Math.round(this.u * 7), j * 3 + Math.round(this.y)) * streak) });
  }
  /** One flat stroke. Corners go round it without a hollow. */
  dab(tint: number, ring: V2[]) { this.depth += 0.0006; shape(this.f, "paint", ring.map(([p, q]) => [this.u + (p - 0.5) * this.w, this.y + q * this.h]), this.depth, tint); }
  /** Round on the wall however wide the picture is. */
  blob(tint: number, p: number, q: number, r: number, tall = 1, n = 7, turn = 0.2) { const s = Math.min(this.w, this.h); this.dab(tint, Array.from({ length: n }, (_, i) => { const a = turn + (i / n) * Math.PI * 2; return [p + (Math.cos(a) * r * s) / this.w, q + (Math.sin(a) * r * s * tall) / this.h]; })); }
}
const SKIES: Ink[] = [[0xf0b878, 0x5a7a90], [0xe89070, 0x584a70], [0xe8d8b0, 0x7a9ca8], [0xf0c888, 0x8a5a5c]], COATS = [0x2c3448, 0x5a2a30, 0x2f4438, 0x4a3a2c], FLOWERS = [0xc84a48, 0xe8b850, 0xe8dcd0, 0xc87a98, 0x7a80b8];

function hills(c: Canvas, s: number) {
  const [low, high] = SKIES[s % 4]!, sun = 0.25 + hash(s, 1) * 0.5, ridge = (at: number, up: number, q: number) => (u: number) => at + Math.sin(u * (3 + q) + s * 1.7 + q) * up + Math.sin(u * 9 + s + q * 3) * up * 0.3; c.band(() => 0.3, () => 1, low!, high!, 3, 2, 0.16); c.blob(blend(low!, 0xfff0c8, 0.45), sun, 0.54, 0.13); c.blob(0xfff0cc, sun, 0.54, 0.075);
  c.band(() => 0.2, ridge(0.46, 0.06, 1), blend(high!, low!, 0.35), blend(high!, 0x3a4458, 0.35), 6, 1); c.band(() => 0, ridge(0.3, 0.05, 2), 0x4a5438, 0x6a7448, 5, 1, 0.25); c.band(() => 0, ridge(0.13, 0.04, 4), 0x2c3428, 0x46502f, 4, 1, 0.25);
  const x = sun > 0.5 ? 0.22 : 0.72; for (let i = 0; i < 3; i++) { const p = x + i * 0.065, q = 0.12 + hash(s, i) * 0.05, up = 0.3 + hash(i, s) * 0.16; c.dab(0x26301f, [[p - 0.02, q], [p + 0.02, q], [p + 0.026, q + up * 0.4], [p, q + up], [p - 0.026, q + up * 0.4]]); }
}
/** Head and shoulders. Every third one is a duck, as you'd expect in this town. */
function sitter(c: Canvas, s: number) {
  const coat = COATS[s % 4]!, duck = s % 3 === 0, face = duck ? 0xe8b840 : [0xd8a888, 0xb88460, 0x8a5c44, 0xe0b898][(s >> 1) % 4]!, look = s % 2 ? 1 : -1, x = 0.5; c.band(() => 0, () => 1, 0x2c2620, [0x5c4a38, 0x4a5248, 0x5a3c38][s % 3]!, 2, 2, 0.3);
  c.dab(coat, [[x - 0.4, 0], [x + 0.4, 0], [x + 0.35, 0.22], [x + 0.13, 0.37], [x - 0.13, 0.37], [x - 0.35, 0.22]]); c.dab(blend(coat, 0xfff0d8, 0.16), [[x - look * 0.4, 0], [x - look * 0.2, 0], [x - look * 0.13, 0.36], [x - look * 0.35, 0.22]]);
  c.dab(0xece4d4, [[x - 0.085, 0.38], [x, 0.14], [x + 0.085, 0.38]]); c.dab([0x8a2a30, 0x2f5a68, 0xb88a38][s % 3]!, [[x - 0.03, 0.3], [x, 0.1], [x + 0.03, 0.3], [x, 0.34]]); c.blob(blend(face, 0x3a2420, 0.4), x, 0.42, 0.1, 0.9, 5);
  if (!duck) c.blob([0x2c2018, 0x6a4028, 0xc0b8a8, 0x181818][(s >> 2) % 4]!, x - look * 0.01, 0.63, 0.205, 1.2, 7);
  c.blob(face, x + look * 0.012, 0.585, duck ? 0.19 : 0.165, duck ? 1.05 : 1.2, 9); c.blob(blend(face, 0xfff0d8, 0.3), x - look * 0.04, 0.61, 0.085, 1.4, 6);
  for (const e of [-1, 1]) c.blob(0x1c1614, x + look * 0.03 + e * 0.062, 0.62, 0.017, 1, 4); if (duck) { c.dab(0xc85a24, [[x + look * 0.03 - 0.095, 0.535], [x + look * 0.03, 0.485], [x + look * 0.03 + 0.095, 0.535], [x + look * 0.03, 0.575]]); c.dab(0x201c1c, [[x - 0.13, 0.765], [x + 0.13, 0.765], [x + 0.11, 0.94], [x - 0.11, 0.94]]); c.dab(0x201c1c, [[x - 0.21, 0.745], [x + 0.21, 0.745], [x + 0.21, 0.772], [x - 0.21, 0.772]]); }
  else { c.dab(blend(face, 0x4a2418, 0.45), [[x + look * 0.03, 0.6], [x + look * 0.062, 0.535], [x + look * 0.02, 0.53]]); c.dab(s % 2 ? 0x2c2018 : 0x9a4038, [[x + look * 0.03 - 0.055, 0.495], [x + look * 0.03, 0.482], [x + look * 0.03 + 0.055, 0.495], [x + look * 0.03, 0.515]]); }
}
function ship(c: Canvas, s: number) {
  const [low, high] = SKIES[(s + 1) % 4]!, x = 0.38 + hash(s, 2) * 0.24, q = 0.27, sail = 0xf0e4c8; c.band(() => 0.3, () => 1, low!, high!, 3, 2, 0.18); c.blob(0xfcf0d0, x > 0.5 ? 0.2 : 0.8, 0.74, 0.07); c.band(() => 0, () => 0.36, 0x1c3444, 0x4a7280, 4, 2, 0.35);
  for (const [p, h, w] of [[-0.12, 0.34, 0.13], [0.035, 0.46, 0.15], [0.17, 0.3, 0.1]] as const) { c.dab(0x3a281c, [[x + p - 0.005, q], [x + p + 0.005, q], [x + p + 0.005, q + h + 0.07], [x + p - 0.005, q + h + 0.07]]); for (const [a, b, k] of [[0.09, 0.55, 1], [0.6, 0.96, 0.74]] as const) c.dab(blend(sail, 0x9a8468, a * 0.5), [[x + p - (w * k) / 2, q + h * a], [x + p + (w * k) / 2, q + h * a], [x + p + (w * k) / 2 + 0.018, q + h * (a + b) * 0.5], [x + p + w * k * 0.4, q + h * b], [x + p - w * k * 0.4, q + h * b]]); }
  c.dab(0x3a241a, [[x - 0.19, q - 0.055], [x + 0.17, q - 0.055], [x + 0.27, q + 0.05], [x - 0.23, q + 0.035]]); c.dab(0xd8b068, [[x - 0.215, q + 0.005], [x + 0.225, q + 0.015], [x + 0.235, q + 0.025], [x - 0.22, q + 0.015]]);
  for (let i = 0; i < 3; i++) { const p = hash(i, s) * 0.8 + 0.1, v = 0.05 + i * 0.037, w = 0.05 + hash(s, i) * 0.07; c.dab(0x9cb8b8, [[p - w, v], [p, v - 0.006], [p + w, v], [p, v + 0.009]]); }
}
function flowers(c: Canvas, s: number) {
  const x = 0.46 + hash(s, 3) * 0.08, pot = [0x3a6a80, 0x8a4a38, 0xe0d4bc][s % 3]!; c.band(() => 0.2, () => 1, 0x4a3c30, [0x7a7058, 0x5a6868, 0x80604c][s % 3]!, 2, 2, 0.25); c.band(() => 0, (u) => 0.26 + u * 0.02, 0x6a4630, 0xa87850, 2, 1, 0.2); c.dab(0x4a3024, [[x - 0.05, 0.13], [x + 0.3, 0.15], [x + 0.26, 0.2], [x, 0.2]]);
  for (let i = 0; i < 4; i++) { const a = 0.35 + i * 0.8, p = x + Math.cos(a) * 0.17, q = 0.52 + Math.sin(a) * 0.2; c.dab(i % 2 ? 0x3a5434 : 0x54703c, [[x, 0.42], [p + 0.03, q - 0.05], [p - 0.02, q + 0.05]]); }
  c.dab(pot, [[x - 0.055, 0.12], [x + 0.055, 0.12], [x + 0.1, 0.25], [x + 0.055, 0.42], [x - 0.055, 0.42], [x - 0.1, 0.25]]); c.dab(blend(pot, 0xfff4e0, 0.45), [[x - 0.05, 0.2], [x - 0.03, 0.2], [x - 0.03, 0.34], [x - 0.055, 0.28]]);
  for (let i = 0; i < 7; i++) { const a = i * 2.4 + s, r = i ? 0.09 + (i % 3) * 0.055 : 0, p = x + Math.cos(a) * r, q = 0.6 + Math.sin(a) * r * 1.2, t = FLOWERS[(i + s) % 5]!; c.blob(t, p, q, 0.075 + hash(i, s) * 0.03, 1, 5, a); c.blob(blend(t, i % 2 ? 0x3a1c20 : 0xfff0c0, 0.45), p + 0.006, q + 0.008, 0.032, 1, 4, a); }
  for (const [p, t] of [[0.2, 0xc85a34], [0.28, 0xd8a040]] as const) c.blob(t, x < 0.5 ? p : 1 - p, 0.17, 0.065, 0.95, 7);
}
/** One in its frame, `i` saying what of. Its frame stands out from the wall, and the side the light doesn't reach is darker. */
export function painting(f: Face, u: number, y: number, w: number, h: number, i: number, frame: number) {
  const s = Math.floor(hash(Math.round(u * 10 + f.at * 3), Math.round(y * 10) + i) * 997), c = new Canvas(f, u, y, w, h), g = 0.075, [a, b, d, e] = [u - w / 2, u + w / 2, y, y + h], out = 0.078; [hills, flowers, ship, sitter][h > w * 1.1 ? 3 : i % 4]!(c, s);
  const side = (tint: number, ring: [number, number, number][]) => { const [l, r, m, k] = ring.map(([p, q, o]) => spot(f, p, q, o)) as [V3, V3, V3, V3]; skin(f.k, "wood", c.right ? [[l, k], [r, m]] : [[r, m], [l, k]], { soup: false, tint }); };
  const O: V2[] = [[a - g, d - g], [b + g, d - g], [b + g, e + g], [a - g, e + g]], I: V2[] = [[a, d], [b, d], [b, e], [a, e]];
  for (let q = 0; q < 4; q++) { const n = (q + 1) % 4, lit = [0.82, 0.92, 1.1, 1][q]!, t = blend(frame, lit < 1 ? 0x000000 : 0xffffff, Math.abs(1 - lit)); side(t, [[...O[q]!, out], [...O[n]!, out], [...I[n]!, 0.06], [...I[q]!, 0.06]]); side(blend(frame, 0x000000, 0.45), [[...O[q]!, 0.02], [...O[n]!, 0.02], [...O[n]!, out], [...O[q]!, out]]); }
}
