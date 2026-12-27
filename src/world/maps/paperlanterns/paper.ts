/** Paper with a light behind it. Every lantern on the map is drawn here: strips of paper between hoops of bamboo, so each strip is brightest in its middle and darkest where it's glued. */
import { Turned, vertex, type Kit } from "../../kit";
import { DRINK_PARTS, DRINK_SHEET } from "../../marks";
import { batch, hash, mix, rgb } from "../../parts/mesh";
import type { V2, V3 } from "../../parts/forms";
import type { Luck } from "../../parts/hand";

const [px, py, pw, ph] = DRINK_PARTS.plain, U = (px + pw / 2) / DRINK_SHEET, W = 1 - (py + ph / 2) / DRINK_SHEET;
/** How much of the sky shows in ink and lacquer. Any more and black turns blue at dusk. */
export const MATT = 0.3;
const INK: V3 = [0.012, 0.009, 0.009], LINE: V3 = [0.03, 0.022, 0.02];
/** A corner that gives off light of its own when `lit` is past 1. */
const dot = (k: Kit) => { const b = batch(k, "drinks"), f = (b.fade ??= []); return (p: V3, n: V3, c: V3, lit: number) => { vertex(b, p[0], p[1], p[2], n[0], n[1], n[2], U, W, c); f.push(lit); return b.pos.length / 3 - 1; }; };
/** A flat patch of lit paper, or of ink on it. Its corners go round either way: `n` says which side is the front. */
export function patch(k: Kit, P: readonly V3[], n: V3, c: V3, lit: number | readonly number[]) { const put = dot(k), at = P.map((p, i) => put(p, n, c, typeof lit === "number" ? lit : lit[i]!)), { idx } = batch(k, "drinks"), [a, b, e] = P as [V3, V3, V3], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = e[0] - a[0], vy = e[1] - a[1], vz = e[2] - a[2], back = (uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] < 0; for (let i = 1; i < at.length - 1; i++) if (back) idx.push(at[0]!, at[i + 1]!, at[i]!); else idx.push(at[0]!, at[i]!, at[i + 1]!); }

export type Dye = (t: number) => V3;
const C = (hex: number) => rgb(hex), CREAM = [C(0xffcb7c), C(0xffbc68), C(0xffd894), C(0xffb058)], ICE = [C(0xcfe0ff), C(0xb4d0ff), C(0xe6eeff), C(0xa6c0f4)], RED = C(0xe8361c), ROSE = C(0xf0704a), SEA = C(0x2c62d8), MINT = C(0x8fd8d0);
/** What a paper lantern was dyed: plain, banded top and bottom, all one colour, or hooped. */
export function dye(l: Luck, cool: boolean): Dye {
  const paper = l.pick(cool ? ICE : CREAM), ink = cool ? l.pick([SEA, SEA, MINT]) : l.pick([RED, RED, ROSE]), kind = l();
  return kind < 0.5 ? () => paper : kind < 0.8 ? (t) => (t < 0.27 || t > 0.73 ? ink : paper) : kind < 0.92 ? () => ink : (t) => (t > 0.42 && t < 0.6 ? ink : paper);
}

/** Strokes on a sheet from -1 to 1 each way, for a word on the side: big, mountain, fire, above, small. */
export const WORDS: readonly (readonly [V2, V2][])[] = [
  [[[-0.8, 0.3], [0.8, 0.34]], [[0, 1], [-0.05, 0.2]], [[-0.05, 0.25], [-0.8, -0.95]], [[0.02, 0.25], [0.85, -0.95]]],
  [[[0, 1], [0, -0.75]], [[-0.78, 0.25], [-0.78, -0.8]], [[0.78, 0.25], [0.78, -0.8]], [[-0.85, -0.78], [0.85, -0.74]]],
  [[[0, 1], [-0.08, 0.05]], [[-0.08, 0.1], [-0.8, -0.95]], [[0, 0.1], [0.85, -0.95]], [[-0.7, 0.55], [-0.52, 0.02]], [[0.7, 0.6], [0.42, 0.05]]],
  [[[0, 1], [0, -0.8]], [[0, 0.2], [0.65, 0.24]], [[-0.9, -0.82], [0.9, -0.78]]],
  [[[0, 1], [0, -0.85]], [[-0.45, 0.35], [-0.85, -0.5]], [[0.45, 0.35], [0.88, -0.45]]],
];
export interface Paper { p: V3; /** across the middle to its side */ r: number; h: number; /** how much narrower the ends are than the middle, 0 to 1 */ neck: number; hoops: number; seg: number; dye: Dye; /** what its light is worth: 0 for one that's gone out */ lit?: number; /** a word on it, and which way it faces */ word?: number; yaw?: number; lean?: number }
/** A lantern hanging from `p`: lacquered rims, a bright hole at each end, and paper between. */
export function paper(k: Kit, o: Paper) {
  const { r, h, seg: N, hoops: K } = o, b = batch(k, "drinks"), put = dot(k), y0 = o.p[1] - h, lit = o.lit ?? 1, s = hash(o.p[0] * 3.1 + o.p[1], o.p[2] * 2.3), R = new Turned(o.yaw ?? s * 6, 0, o.lean ?? 0);
  const wide = (t: number) => r * (1 - o.neck * Math.abs(2 * t - 1) ** 2.4), P = (a: number, q: number, y: number): V3 => { const x = Math.cos(a) * q, z = Math.sin(a) * q, d = y - h; return [o.p[0] + R.x(x, d, z), y0 + h + R.y(x, d, z), o.p[2] + R.z(x, d, z)]; }, D = (a: number, up: number): V3 => { const q = Math.sqrt(1 - up * up), x = Math.cos(a) * q, z = Math.sin(a) * q; return [R.x(x, up, z), R.y(x, up, z), R.z(x, up, z)]; };
  const rim = Math.min(0.045, h * 0.09), lo = rim, hi = h - rim, turn = (i: number) => (i / N) * Math.PI * 2;
  // the flame sits a little below the middle, and paper that's been folded flat all year never lights quite evenly
  const fade = (b.fade ??= []), round = Array.from({ length: N + 1 }, (_, i) => [Math.cos(turn(i)), Math.sin(turn(i)), 0.93 + 0.14 * hash(i % N, s * 40)] as const), row = (t: number) => ({ q: wide(t), d: mix(lo, hi, t) - h, glow: 0.42 + Math.exp(-(((t - 0.42) / 0.3) ** 2)) });
  for (let j = 0, A = row(0); j < K; j++) {
    const B = row((j + 1) / K), c = o.dye((j + 0.5) / K), base = b.pos.length / 3, slope = (A.q - B.q) / (h / K), tilt = slope / Math.hypot(1, slope);
    for (const [ca, sa, uneven] of round) for (const [w, up, dim] of [[A, Math.max(-0.9, tilt - 0.4), 0.56], [B, Math.min(0.9, tilt + 0.4), 1]] as const) {
      const x = ca * w.q, z = sa * w.q, q = Math.sqrt(1 - up * up), nx = ca * q, nz = sa * q; vertex(b, o.p[0] + R.x(x, w.d, z), y0 + h + R.y(x, w.d, z), o.p[2] + R.z(x, w.d, z), R.x(nx, up, nz), R.y(nx, up, nz), R.z(nx, up, nz), U, W, c); fade.push(1 + (lit ? lit * w.glow * uneven : -0.08) * dim);
    }
    for (let i = 0; i < N; i++) { const q = base + i * 2; b.idx.push(q, q + 1, q + 3, q, q + 3, q + 2); } A = B;
  }
  for (const up of [0, 1]) {
    const q = wide(up) * 1.05, ya = up ? hi : 0, yb = up ? h : lo, base = b.pos.length / 3, ye = up ? h : 0;
    for (let i = 0; i <= N; i++) { put(P(turn(i), q, ya), D(turn(i), 0), INK, 0.55); put(P(turn(i), q, yb), D(turn(i), 0), INK, 0.55); }
    for (let i = 0; i < N; i++) { const e = base + i * 2; b.idx.push(e, e + 1, e + 3, e, e + 3, e + 2); }
    const mid = put(P(0, 0, ye), D(0, up ? 1 : -1), o.dye(0.5), lit ? 1 + lit * (up ? 1.4 : 0.9) : 0.6), edge = Array.from({ length: N }, (_, i) => put(P(turn(i), q, ye), D(0, up ? 1 : -1), INK, 0.55)); for (let i = 0; i < N; i++) if (up) b.idx.push(mid, edge[(i + 1) % N]!, edge[i]!); else b.idx.push(mid, edge[i]!, edge[(i + 1) % N]!);
  }
  if (o.word === undefined) return; const size = Math.min(r * 0.62, h * 0.27);
  for (const face of [0, Math.PI]) for (const [u, v] of WORDS[o.word]!) {
    const dx = v[0] - u[0], dy = v[1] - u[1], L = Math.hypot(dx, dy), w = 0.13, at = (q: V2, e: number, fat: number): V3 => { const x = (q[0] - (dy / L) * e * w * fat) * size, y = (q[1] + (dx / L) * e * w * fat) * size, t = 0.5 + y / (hi - lo); return P(face - x / r, wide(t) * 1.012 + 0.002, mix(lo, hi, t)); };
    patch(k, [at(u, -1, 1.25), at(v, -1, 0.7), at(v, 1, 0.7), at(u, 1, 1.25)], D(face, 0), LINE, MATT);
  }
}
/** A bit of cord: three sides, for something as thin as that. */
export function cord(k: Kit, a: V3, b: V3, r = 0.006, c: V3 = LINE) {
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1, e: V3 = Math.abs(d[1] / L) > 0.9 ? [1, 0, 0] : [0, 1, 0], x: V3 = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]], X = Math.hypot(...x), f: V3 = [(d[1] * x[2] - d[2] * x[1]) / (X * L), (d[2] * x[0] - d[0] * x[2]) / (X * L), (d[0] * x[1] - d[1] * x[0]) / (X * L)], put = dot(k), t = batch(k, "drinks"), base = t.pos.length / 3;
  for (let i = 0; i < 3; i++) { const g = (i / 3) * Math.PI * 2 + 0.5, u = Math.cos(g) / X, v = Math.sin(g), n: V3 = [x[0] * u + f[0] * v, x[1] * u + f[1] * v, x[2] * u + f[2] * v]; for (const p of [a, b]) put([p[0] + n[0] * r, p[1] + n[1] * r, p[2] + n[2] * r], n, c, c === LINE ? MATT : 1); }
  for (let i = 0; i < 3; i++) { const q = base + i * 2, s = base + ((i + 1) % 3) * 2; t.idx.push(q, s, s + 1, q, s + 1, q + 1); }
}
