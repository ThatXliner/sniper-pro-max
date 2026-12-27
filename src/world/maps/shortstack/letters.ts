/** Lettering for the yard: painted capitals with round corners and mitred joints, and the pictures the shipping lines paint beside their names. All of it comes out as convex pieces, so it can be cut to follow a folded sheet. */
import type { Kit } from "../../kit";
import type { SurfaceId } from "../../surfaces";
import type { V2, V3 } from "../../parts/forms";

/** A flat face to draw on: `o` is a corner of it, `u` runs right, `v` up and `n` out. */
export interface Face { o: V3; u: V3; v: V3; n: V3 }
export const at = ({ o, u, v, n }: Face, x: number, y: number, d: number): V3 => [o[0] + u[0] * x + v[0] * y + n[0] * d, o[1] + u[1] * x + v[1] * y + n[1] * d, o[2] + u[2] * x + v[2] * y + n[2] * d];

// strokes on a grid 4 wide and 6 high. r is a round corner, x runs on past the edge and is cut off flat there, and z joins the last to the first
const GLYPHS: Record<string, string> = {
  A: "00x 26 40x|1.2 3.2", B: "00 06 46r 43r 03 z|03 43r 40r 00 z", C: "45 46r 06r 00r 40r 41", D: "00 06 46r 40r z", E: "46 06 00 40|03 33", F: "46 06 00|03 33", G: "45 46r 06r 00r 40r 43 23", H: "00 06|40 46|03 43", I: "20 26", J: "46 40r 00r 01", K: "00 06|46x 03 40x", L: "06 00 40", M: "00 06|40 46|06x 22 46x", N: "00 06|40 46|06x 40x",
  O: "00r 06r 46r 40r z", P: "00 06 46r 43r 03", Q: "00r 06r 46r 40r z|32 40x", R: "00 06 46r 43r 03|23 40x", S: "45 46r 06r 03r 43r 40r 00r 01", T: "06 46|26 20", U: "06 00r 40r 46", V: "06x 20 46x", W: "06x 10 24 30 46x", X: "00x 46x|06x 40x", Y: "06x 23 46x|23 20", Z: "06 46 00 40",
  "0": "00r 06r 46r 40r z", "1": "15 26 20", "2": "05 06r 46r 43r 03r 00 40", "3": "05 06r 46r 43r 23|23 43r 40r 00r 01", "4": "06 02 42|34 30", "5": "46 06 03 43r 40r 00r 01", "6": "45 46r 06r 00r 40r 43r 03", "7": "06 46 10", "8": "03r 06r 46r 43r z|03r 00r 40r 43r z", "9": "01 00r 40r 46r 06r 03r 43", "-": "13 33", "+": "13 33|24 22", "!": "26 22|20 21", ".": "20 21", "/": "00x 46x", "'": "26 25",
};
const wide = (c: string) => (c === " " ? 1.6 : c === "I" || c === "!" || c === "." || c === "'" ? 0 : 4);
type Piece = V2[];
/** Keeps the part of a convex piece on one side of a line along an axis. */
export function cut(p: Piece, ax: 0 | 1, line: number, keep: 1 | -1): Piece {
  const out: Piece = []; for (let i = 0; i < p.length; i++) { const a = p[i]!, b = p[(i + 1) % p.length]!, A = (a[ax] - line) * keep, B = (b[ax] - line) * keep; if (A >= 0) out.push(a); if (A * B < 0) { const t = A / (A - B); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } return out;
}
/** The same shape, starting from a corner that can see all the others, so none of the triangles fanned out of it is folded over. */
export function tidy(p: Piece): Piece {
  const n = p.length, over = (s: number) => { const a = p[s]!; let w = 0; for (let i = 1; i < n - 1; i++) { const b = p[(s + i) % n]!, c = p[(s + i + 1) % n]!; w += Math.min(0, (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])); } return w; };
  let s = 0, best = over(0); for (let i = 1; i < n && best < 0; i++) { const w = over(i); if (w > best) { best = w; s = i; } } return s ? [...p.slice(s), ...p.slice(0, s)] : p;
}
/** A band along some points, half `h` to either side, joined without gaps. */
export function band(pts: V2[], h: number, closed = false): Piece[] {
  const n = pts.length, side = pts.map((p, i): [V2, V2] => {
    const a = closed || i ? pts[(i + n - 1) % n]! : null, b = closed || i < n - 1 ? pts[(i + 1) % n]! : null, d1 = a ? [p[0] - a[0], p[1] - a[1]] : [b![0] - p[0], b![1] - p[1]], d2 = b ? [b[0] - p[0], b[1] - p[1]] : d1, l1 = Math.hypot(d1[0]!, d1[1]!), l2 = Math.hypot(d2[0]!, d2[1]!);
    const x = -d1[1]! / l1 - d2[1]! / l2, y = d1[0]! / l1 + d2[0]! / l2, L = Math.hypot(x, y) || 1, m = Math.min(3.4, 2 / L) * h; return [[p[0] + (x / L) * m, p[1] + (y / L) * m], [p[0] - (x / L) * m, p[1] - (y / L) * m]];
  });
  return Array.from({ length: closed ? n : n - 1 }, (_, i) => { const a = side[i]!, b = side[(i + 1) % n]!, p = pts[i]!, q = pts[(i + 1) % n]!;
    // on the inside of a corner tighter than the stroke the edge would run backwards: it comes to a point instead
    const [[a0, b0], [a1, b1]] = ([0, 1] as const).map((s): [V2, V2] => { const e = a[s], f = b[s]; if ((f[0] - e[0]) * (q[0] - p[0]) + (f[1] - e[1]) * (q[1] - p[1]) >= 0) return [e, f]; const m: V2 = [(e[0] + f[0]) / 2, (e[1] + f[1]) / 2]; return [m, m]; }) as [[V2, V2], [V2, V2]];
    return [a1, b1, b0, a0]; });
}
const shapes = new Map<string, Piece[]>();
/** One letter on its grid. `h` is half the stroke and `fine` how many pieces go round a corner. */
function glyph(ch: string, h: number, fine: number): Piece[] {
  const key = `${ch}${h}/${fine}`; let out = shapes.get(key); if (out) return out; out = [];
  for (const run of (GLYPHS[ch] ?? "").split("|")) {
    const t = run.split(" ").filter(Boolean); if (!t.length) continue; const closed = t[t.length - 1] === "z"; if (closed) t.pop();
    // the bar of the A sits between two legs that lean, so it's written out as from.to
    if (t[0]!.includes(".")) { out.push([[0.72 + h * 0.3, 1.9 - h], [3.28 - h * 0.3, 1.9 - h], [3.05 - h * 0.3, 1.9 + h], [0.95 + h * 0.3, 1.9 + h]]); continue; }
    const P = t.map((q): V2 => [+q[0]!, +q[1]!]), line: V2[] = [];
    P.forEach((p, i) => {
      const f = t[i]![2], a = P[(i + P.length - 1) % P.length]!, b = P[(i + 1) % P.length]!;
      if (f === "x") { const q = i ? a : b, L = Math.hypot(p[0] - q[0], p[1] - q[1]); line.push([p[0] + (p[0] - q[0]) / L, p[1] + (p[1] - q[1]) / L]); return; }
      if (f !== "r") { line.push(p); return; }
      const near = (q: V2) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]), r = Math.min(fine > 2 ? 1.7 : 1.1, L * 0.5); return [p[0] + ((q[0] - p[0]) / L) * r, p[1] + ((q[1] - p[1]) / L) * r] as V2; }, s = near(a), e = near(b);
      for (let j = 0; j <= fine; j++) { const u = j / fine, k = 0.44; /* close to a true quarter turn */ const c1: V2 = [p[0] + (s[0] - p[0]) * k, p[1] + (s[1] - p[1]) * k], c2: V2 = [p[0] + (e[0] - p[0]) * k, p[1] + (e[1] - p[1]) * k], w = 1 - u; const q: V2 = [0, 1].map((x) => w * w * w * s[x]! + 3 * w * w * u * c1[x]! + 3 * w * u * u * c2[x]! + u * u * u * e[x]!) as V2, z = line[line.length - 1]; if (!z || Math.hypot(q[0] - z[0], q[1] - z[1]) > 1e-3) line.push(q); }
    });
    if (closed && Math.hypot(line[0]![0] - line[line.length - 1]![0], line[0]![1] - line[line.length - 1]![1]) < 1e-3) line.pop();
    for (const q of band(line, h, closed)) { let c = q; for (const [ax, v, keep] of [[0, -h, 1], [0, 4 + h, -1], [1, -h, 1], [1, 6 + h, -1]] as const) c = cut(c, ax, v, keep); if (c.length > 2) out.push(c); }
  }
  shapes.set(key, out); return out;
}
/** How far a line of lettering runs, `size` high. */
export const long = (text: string, size: number, weight = 0.16) => { const g = size / (6 + 6 * weight), h = weight * 3; let x = 0; for (const c of text) x += wide(c) + h * 2 + 0.95; return (x - 0.95) * g; };
/** Lettering in convex pieces, from its lower left corner. `weight` is the thickness of a stroke against the height. */
export function letter(text: string, u: number, v: number, size: number, weight = 0.16, fine = size > 0.9 ? 6 : size > 0.4 ? 4 : size > 0.12 ? 2 : 1): Piece[] {
  const g = size / (6 + 6 * weight), h = weight * 3, out: Piece[] = []; let x = h;
  for (const c of text) { const w = wide(c), back = w ? 0 : 2; for (const p of glyph(c, h, fine)) out.push(tidy(p.map(([a, b]): V2 => [u + (x + a - back) * g, v + (b + h) * g]))); x += w + h * 2 + 0.95; }
  return out;
}
/** Lettering on a flat face. `mid` centres it on `u`. */
export function say(k: Kit, f: Face, text: string, u: number, v: number, size: number, tint: number, o: { mid?: boolean; d?: number; weight?: number; s?: SurfaceId; fine?: number } = {}) {
  for (const q of letter(text, o.mid ? u - long(text, size, o.weight) / 2 : u, v, size, o.weight, o.fine)) k.poly(o.s ?? "shipPaint", q.map(([a, b]) => at(f, a, b, o.d ?? 0.004)), f.n, q, tint, false, false);
}

// ---------------------------------------------------------------- the lines' own pictures, 1 high and about 1 wide

const ring = (n: number, r: (a: number) => V2): V2[] => Array.from({ length: n }, (_, i) => r((i / n) * Math.PI * 2));
const tri = (...p: V2[]): Piece[] => [p];
const wave = (y: number, x0 = 0, x1 = 1.3): Piece[] => band(Array.from({ length: 21 }, (_, i): V2 => [x0 + ((x1 - x0) * i) / 20, y + Math.sin((i / 20) * Math.PI * 4) * 0.075]), 0.055);
const leaf = (a: V2, b: V2, w: number): Piece => { const d = [b[0] - a[0], b[1] - a[1]] as V2, P = (t: number, s: number): V2 => [a[0] + d[0] * t - d[1] * s * w, a[1] + d[1] * t + d[0] * s * w]; return [a, P(0.25, -0.7), P(0.55, -1), P(0.82, -0.6), b, P(0.82, 0.6), P(0.55, 1), P(0.25, 0.7)]; };
export const PICTURES: Record<string, [wide: number, make: () => Piece[]]> = {
  SLOWTIDE: [1.3, () => [...wave(0.2), ...wave(0.45), ...wave(0.7)]],
  KELP: [0.9, () => [...band([[0.45, 0], [0.5, 0.35], [0.4, 0.65], [0.45, 1]], 0.03), leaf([0.46, 0.2], [0, 0.42], 0.2), leaf([0.48, 0.32], [0.9, 0.58], 0.2), leaf([0.42, 0.52], [0.04, 0.8], 0.2), leaf([0.42, 0.66], [0.78, 0.94], 0.2)]],
  MOTH: [1.2, () => [leaf([0.6, 0.12], [0.6, 0.86], 0.1), [[0.56, 0.6], [0.56, 0.42], [0.16, 0.3], [0, 0.62], [0.04, 0.88]], [[0.64, 0.6], [1.16, 0.88], [1.2, 0.62], [1.04, 0.3], [0.64, 0.42]], [[0.56, 0.38], [0.5, 0.16], [0.3, 0.06], [0.2, 0.26]], [[0.64, 0.38], [1, 0.26], [0.9, 0.06], [0.7, 0.16]], ...band([[0.59, 0.84], [0.5, 0.96], [0.4, 1]], 0.016), ...band([[0.61, 0.84], [0.7, 0.96], [0.8, 1]], 0.016)]],
  TUNDRA: [1.2, () => [...tri([0, 0.1], [0.42, 0.1], [0.58, 0.5], [0.42, 0.72]), ...tri([0.5, 0.1], [1.2, 0.1], [0.82, 0.92], [0.7, 0.7]), ring(10, (a) => [0.2 + Math.cos(a) * 0.12, 0.86 + Math.sin(a) * 0.12])]],
  GULL: [1.3, () => [...band([[0, 0.62], [0.16, 0.76], [0.36, 0.78], [0.54, 0.64], [0.65, 0.44], [0.76, 0.64], [0.94, 0.78], [1.14, 0.76], [1.3, 0.62]], 0.055), ...wave(0.16, 0.2, 1.1)]],
  PAPRIKA: [0.8, () => [[[0.1, 0.62], [0.08, 0.42], [0.2, 0.12], [0.36, 0], [0.5, 0.02], [0.68, 0.2], [0.76, 0.46], [0.72, 0.64], [0.56, 0.74], [0.24, 0.74]], ...band([[0.42, 0.78], [0.44, 0.9], [0.58, 1]], 0.045)]],
  HERRING: [1.4, () => [[[0, 0.48], [0.14, 0.34], [0.42, 0.24], [0.76, 0.28], [1.08, 0.46], [1.08, 0.54], [0.76, 0.7], [0.42, 0.74], [0.14, 0.62]], [[1.06, 0.46], [1.4, 0.2], [1.3, 0.5], [1.06, 0.54]], [[1.06, 0.5], [1.3, 0.5], [1.4, 0.8], [1.06, 0.54]]]],
  MUSTARD: [0.7, () => [[[0.06, 0.1], [0.12, 0], [0.58, 0], [0.64, 0.1], [0.64, 0.6], [0.52, 0.76], [0.18, 0.76], [0.06, 0.6]], [[0.14, 0.82], [0.56, 0.82], [0.56, 1], [0.14, 1]]]],
  FATHOM: [0.9, () => [...band([[0.45, 0.04], [0.45, 0.74]], 0.05), ...band([[0.2, 0.62], [0.7, 0.62]], 0.04), ...band([[0, 0.42], [0.06, 0.2], [0.24, 0.06], [0.45, 0.02], [0.66, 0.06], [0.84, 0.2], [0.9, 0.42]], 0.05), ...band(ring(8, (a) => [0.45 + Math.cos(a) * 0.09, 0.86 + Math.sin(a) * 0.09]), 0.035, true)]],
};
/** A line's name with its picture in front, `size` high, centred between `u0` and `u1` and made smaller if it wouldn't fit. */
export function badge(text: string, u0: number, u1: number, v: number, size: number): Piece[] {
  const pic = PICTURES[text], full = (s: number) => long(text, s, 0.19) + (pic ? pic[0] * s + s * 0.3 : 0), s = Math.min(size, (size * (u1 - u0)) / full(size)), out: Piece[] = []; let u = (u0 + u1 - full(s)) / 2; const y = v - s / 2;
  if (pic) { for (const q of pic[1]()) out.push(turned(q.map(([a, b]): V2 => [u + a * s, y + b * s]))); u += pic[0] * s + s * 0.3; }
  out.push(...letter(text, u, y, s, 0.19)); return out;
}
/** Makes a piece run counter-clockwise, which is the side it's seen from. */
const turned = (p: Piece): Piece => { let s = 0; for (let i = 0; i < p.length; i++) { const a = p[i]!, b = p[(i + 1) % p.length]!; s += a[0] * b[1] - b[0] * a[1]; } return s < 0 ? [...p].reverse() : p; };
