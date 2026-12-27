import { type Batch, type Kit, linear } from "../../kit";
import { surfaceOf, type SurfaceId } from "../../surfaces";
import { batch, hash, type V2, type V3 } from "../../parts/mesh";

/** Fast ways to draw plates, pressed sheet and paint. Nothing here is solid or in the bake. */

/** A flat piece of something: `o` is its lower left corner, `u` runs right, `v` up and `n` out, as you look at it. `su` and `sv` slide the scan along, so two plates never show the same dent in the same place. */
export interface Sheet { o: V3; u: V3; v: V3; n: V3; su?: number; sv?: number }
export type Ink = Readonly<V3>;
export const tone = (c: Ink, f: number, warm = 0): V3 => [c[0] * f * (1 + warm), c[1] * f, c[2] * f * (1 - warm)];
export const hue = (hex: number, f = 1) => tone(linear(hex), f);

/** Draws on one surface, corner by corner. */
export class Pen {
  readonly b: Batch; private t: number;
  constructor(k: Kit, s: SurfaceId) { this.b = batch(k, s); this.t = 1 / surfaceOf(s).tile; }
  /** A corner on a sheet, `d` out from it, leaning `nu` toward `u` and `nv` toward `v`. */
  dot(f: Sheet, u: number, v: number, d: number, c: Ink, nu = 0, nv = 0, nn = 1) {
    const { b, t } = this, { o, u: a, v: e, n } = f;
    b.pos.push(o[0] + a[0] * u + e[0] * v + n[0] * d, o[1] + a[1] * u + e[1] * v + n[1] * d, o[2] + a[2] * u + e[2] * v + n[2] * d);
    b.nor.push(a[0] * nu + e[0] * nv + n[0] * nn, a[1] * nu + e[1] * nv + n[1] * nn, a[2] * nu + e[2] * nv + n[2] * nn);
    b.uv.push((u + (f.su ?? 0)) * t, (v + (f.sv ?? 0)) * t); b.col.push(c[0], c[1], c[2]);
  }
  /** Fills in between the last `n` corners. They go round to the left. */
  fan(n: number) { const { pos, idx } = this.b, base = pos.length / 3 - n; for (let i = 1; i < n - 1; i++) idx.push(base, base + i, base + i + 1); }
  /** A rectangle lying on a sheet. `top` is the colour of its upper edge. */
  plate(f: Sheet, u0: number, u1: number, v0: number, v1: number, d: number, c: Ink, top: Ink = c) { this.dot(f, u0, v0, d, c); this.dot(f, u1, v0, d, c); this.dot(f, u1, v1, d, top); this.dot(f, u0, v1, d, top); this.fan(4); }
  /** Any convex outline lying on a sheet. */
  shape(f: Sheet, q: readonly V2[], d: number, c: Ink) { for (const [u, v] of q) this.dot(f, u, v, d, c); this.fan(q.length); }
  /** Something fixed to a sheet: a front and four sides, and no back. */
  boss(f: Sheet, u0: number, u1: number, v0: number, v1: number, d0: number, d1: number, c: Ink, sides: Ink = tone(c, 0.8)) {
    this.plate(f, u0, u1, v0, v1, d1, c); const e = (a: V2, b: V2, nu: number, nv: number) => { this.dot(f, a[0], a[1], d0, sides, nu, nv, 0); this.dot(f, b[0], b[1], d0, sides, nu, nv, 0); this.dot(f, b[0], b[1], d1, sides, nu, nv, 0); this.dot(f, a[0], a[1], d1, sides, nu, nv, 0); this.fan(4); };
    e([u0, v0], [u1, v0], 0, -1); e([u1, v0], [u1, v1], 1, 0); e([u1, v1], [u0, v1], 0, 1); e([u0, v1], [u0, v0], -1, 0);
  }
  /** A round bar lying on a sheet along `v`, only the half that shows. 6 triangles. */
  bar(f: Sheet, u: number, v0: number, v1: number, d: number, r: number, c: Ink) { const P = [[-1, 0], [-0.5, 0.866], [0.5, 0.866], [1, 0]] as const; for (let i = 0; i < 3; i++) { const p = P[i]!, q = P[i + 1]!; this.dot(f, u + p[0] * r, v0, d + p[1] * r, c, p[0], 0, p[1]); this.dot(f, u + q[0] * r, v0, d + q[1] * r, c, q[0], 0, q[1]); this.dot(f, u + q[0] * r, v1, d + q[1] * r, c, q[0], 0, q[1]); this.dot(f, u + p[0] * r, v1, d + p[1] * r, c, p[0], 0, p[1]); this.fan(4); } }
  /** The same along `u`. */
  cross(f: Sheet, u0: number, u1: number, v: number, d: number, r: number, c: Ink) { const P = [[1, 0], [0.5, 0.866], [-0.5, 0.866], [-1, 0]] as const; for (let i = 0; i < 3; i++) { const p = P[i]!, q = P[i + 1]!; this.dot(f, u0, v + q[0] * r, d + q[1] * r, c, 0, q[0], q[1]); this.dot(f, u1, v + q[0] * r, d + q[1] * r, c, 0, q[0], q[1]); this.dot(f, u1, v + p[0] * r, d + p[1] * r, c, 0, p[0], p[1]); this.dot(f, u0, v + p[0] * r, d + p[1] * r, c, 0, p[0], p[1]); this.fan(4); } }
  /** A disc, or a ring when `r0` isn't 0. */
  disc(f: Sheet, u: number, v: number, r: number, d: number, c: Ink, n = 12, r0 = 0) { const P = (i: number, q: number) => { const a = (i / n) * Math.PI * 2; this.dot(f, u + Math.cos(a) * q, v + Math.sin(a) * q, d, c); }; if (!r0) { for (let i = 0; i < n; i++) P(i, r); this.fan(n); } else for (let i = 0; i < n; i++) { P(i, r0); P(i, r); P(i + 1, r); P(i + 1, r0); this.fan(4); } }
  /** Something round standing out from a sheet: a rim and a lid. */
  stud(f: Sheet, u: number, v: number, r: number, d0: number, d1: number, c: Ink, n = 10, r1 = r) { for (let i = 0; i < n; i++) { const p = (i / n) * Math.PI * 2, q = ((i + 1) / n) * Math.PI * 2; for (const [a, e, s] of [[p, d0, r], [q, d0, r], [q, d1, r1], [p, d1, r1]] as const) this.dot(f, u + Math.cos(a) * s, v + Math.sin(a) * s, e, tone(c, 0.85), Math.cos(a), Math.sin(a), 0); this.fan(4); } this.disc(f, u, v, r1, d1, c, n); }
}

const ZERO = 1e-6;
/** The part of a convex outline between two uprights. */
export function clip(q: readonly V2[], lo: number, hi: number): V2[] {
  let out = q as V2[]; for (const [at, keep] of [[lo, 1], [hi, -1]] as const) {
    if (out.every((p) => (p[0] - at) * keep >= -ZERO)) continue; const was = out; out = [];
    for (let i = 0; i < was.length; i++) { const a = was[i]!, b = was[(i + 1) % was.length]!, A = (a[0] - at) * keep, B = (b[0] - at) * keep; if (A >= 0) out.push(a); if (A * B < 0) { const t = A / (A - B); out.push([at, a[1] + (b[1] - a[1]) * t]); } }
  }
  return out;
}
export interface Marking { shapes: V2[][]; ink: Ink }
/**
 * Pressed steel sheet, `w` by `h`: its folds run up `v`, one every `pitch`, `deep` into it. Only the stretches in `show` are drawn. Paint follows the folds.
 * `foot` and `head` are its colour at the bottom and the top of each fold, so dirt can gather without a triangle more.
 */
export function pressed(p: Pen, f: Sheet, w: number, h: number, pitch: number, deep: number, foot: (i: number) => Ink, head: (i: number) => Ink, show: readonly V2[] = [[0, w]], marks: readonly Marking[] = [], lift = 0.004) {
  const n = Math.max(1, Math.round(w / pitch)), q = w / n, us = [0], ds = [0]; for (let i = 0; i < n; i++) { us.push((i + 0.14) * q, (i + 0.36) * q, (i + 0.64) * q, (i + 0.86) * q); ds.push(0, -deep, -deep, 0); } us.push(w); ds.push(0);
  for (const [a, b] of show) for (let i = 0; i + 1 < us.length; i++) {
    if (us[i + 1]! <= a + 0.001 || us[i]! >= b - 0.001) continue; const u0 = us[i]!, u1 = us[i + 1]!, d0 = ds[i]!, d1 = ds[i + 1]!, L = Math.hypot(u1 - u0, d1 - d0), nu = -(d1 - d0) / L, nn = (u1 - u0) / L, low = foot(i), up = head(i), dark = d0 + d1 < -deep * 1.5 ? 0.86 : 1;
    const lo = dark < 1 ? tone(low, dark) : low, hi = dark < 1 ? tone(up, dark) : up; p.dot(f, u0, 0, d0, lo, nu, 0, nn); p.dot(f, u1, 0, d1, lo, nu, 0, nn); p.dot(f, u1, h, d1, hi, nu, 0, nn); p.dot(f, u0, h, d0, hi, nu, 0, nn); p.fan(4);
  }
  for (const m of marks) for (const s of m.shapes) {
    let from = Infinity, to = -Infinity; for (const c of s) { from = Math.min(from, c[0]); to = Math.max(to, c[0]); } if (!show.some(([a, b]) => (from + to) / 2 > a && (from + to) / 2 < b)) continue;
    for (let i = Math.max(0, Math.floor(from / q) * 4); i + 1 < us.length && us[i]! < to; i++) {
      const u0 = us[i]!, u1 = us[i + 1]!; if (u1 <= from) continue; const c = clip(s, u0, u1); if (c.length < 3) continue; const d0 = ds[i]!, d1 = ds[i + 1]!, L = Math.hypot(u1 - u0, d1 - d0), nu = -(d1 - d0) / L, nn = (u1 - u0) / L;
      for (const [u, v] of c) p.dot(f, u, v, d0 + ((d1 - d0) * (u - u0)) / (u1 - u0) + lift, m.ink, nu, 0, nn); p.fan(c.length);
    }
  }
}

// ---------------------------------------------------------------- lettering

/** Strokes on a grid 4 wide and 6 high. */
const GLYPH: Record<string, string> = {
  A: "00 05 16 36 45 40|03 43", B: "00 06 36 45 44 33 42 41 30 00|03 33", C: "45 36 16 05 01 10 30 41", D: "00 06 26 44 42 20 00", E: "40 00 06 46|03 33", F: "00 06 46|03 33", G: "45 36 16 05 01 10 30 41 43 23", H: "00 06|40 46|03 43", I: "20 26", J: "46 41 30 10 01", K: "00 06|46 03 40", L: "06 00 40", M: "00 06 23 46 40", N: "00 06 40 46", O: "10 01 05 16 36 45 41 30 10",
  P: "00 06 36 45 44 33 03", Q: "10 01 05 16 36 45 41 30 10|22 40", R: "00 06 36 45 44 33 03|23 40", S: "45 36 16 05 04 13 33 42 41 30 10 01", T: "20 26|06 46", U: "06 01 10 30 41 46", V: "06 20 46", W: "06 10 24 30 46", X: "00 46|06 40", Y: "06 23 46|23 20", Z: "06 46 00 40",
  "0": "10 01 05 16 36 45 41 30 10", "1": "15 26 20", "2": "05 16 36 45 44 00 40", "3": "05 16 36 45 44 33 42 41 30 10 01|33 13", "4": "30 36 02 42", "5": "46 06 03 33 42 41 30 10 01", "6": "45 36 16 05 01 10 30 41 42 33 03", "7": "06 46 10", "8": "13 04 05 16 36 45 44 33 13 02 01 10 30 41 42 33", "9": "43 13 04 05 16 36 45 41 30 10 01", "-": "13 33", "!": "26 22|21 20", ".": "20 21", "/": "00 46",
};
/** How wide `words` come out. */
export const wide = (text: string, high: number) => (text.length * 5.6 - 1.6) * (high / 6);
/** Painted capitals, `high` metres tall with their corners properly joined, from `u`, `v` rightwards. Two triangles a stroke. */
export function words(text: string, u: number, v: number, high: number, weight = 0.15): V2[][] {
  const g = high / 6, w = (high * weight) / 2, out: V2[][] = [];
  [...text].forEach((ch, i) => { for (const run of (GLYPH[ch] ?? "").split("|")) {
    const p = run.split(" ").filter(Boolean).map((q): V2 => [u + (i * 5.6 + +q[0]!) * g, v + +q[1]! * g]), n = p.length, loop = n > 2 && p[0]![0] === p[n - 1]![0] && p[0]![1] === p[n - 1]![1]; if (n < 2) continue;
    const left = (a: V2, b: V2): V2 => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / L, (b[0] - a[0]) / L]; }, side = p.slice(1).map((q, j) => left(p[j]!, q));
    if (!loop) { const [a, b] = [side[0]!, side[n - 2]!]; p[0] = [p[0]![0] - a[1] * w, p[0]![1] + a[0] * w]; p[n - 1] = [p[n - 1]![0] + b[1] * w, p[n - 1]![1] - b[0] * w]; }
    const off = p.map((_, j): V2 => { const a = side[j - 1] ?? (loop ? side[n - 2]! : side[0]!), b = side[j] ?? (loop ? side[0]! : side[n - 2]!), m: V2 = [a[0] + b[0], a[1] + b[1]], L = Math.hypot(m[0], m[1]) || 1, far = Math.min(2.6, 1 / Math.max(0.2, (m[0] * a[0] + m[1] * a[1]) / L)); return [(m[0] / L) * far * w, (m[1] / L) * far * w]; });
    for (let j = 0; j + 1 < n; j++) { const a = p[j]!, b = p[j + 1]!, c = off[j]!, d = off[j + 1]!; out.push([[a[0] - c[0], a[1] - c[1]], [b[0] - d[0], b[1] - d[1]], [b[0] + d[0], b[1] + d[1]], [a[0] + c[0], a[1] + c[1]]]); }
  } });
  return out;
}
/** Words on something flat. */
export function paintOn(p: Pen, f: Sheet, text: string, u: number, v: number, high: number, c: Ink, o: { middle?: boolean; weight?: number; lift?: number } = {}) { const u0 = o.middle ? u - wide(text, high) / 2 : u; for (const q of words(text, u0, v, high, o.weight)) p.shape(f, q, o.lift ?? 0.004, c); }

/** Upright, facing out along `yaw` (0 looks along +z), with `u` 0 at `x`,`z` and `v` 0 at `y`. */
export function wall(x: number, y: number, z: number, yaw: number): Sheet { const c = Math.round(Math.cos(yaw) * 1e9) / 1e9, s = Math.round(Math.sin(yaw) * 1e9) / 1e9; return { o: [x, y, z], u: [c, 0, -s], v: [0, 1, 0], n: [s, 0, c], su: x + z, sv: y }; }
/** Lying flat, facing up. `u` runs along `yaw` 0's right. */
export function floor(x: number, y: number, z: number, yaw = 0): Sheet { const c = Math.round(Math.cos(yaw) * 1e9) / 1e9, s = Math.round(Math.sin(yaw) * 1e9) / 1e9; return { o: [x, y, z], u: [c, 0, -s], v: [-s, 0, -c], n: [0, 1, 0], su: x, sv: z }; }
/** A box seen from some sides only. `hide` names those nobody gets to see: x and X are its low and high x, and so on. */
export function brick(p: Pen, x: number, y: number, z: number, w: number, h: number, d: number, c: Ink, hide = "y", foot: Ink = c) {
  const X = w / 2, Z = d / 2;
  if (!hide.includes("Z")) p.plate(wall(x, y, z + Z, 0), -X, X, 0, h, 0, foot, c); if (!hide.includes("z")) p.plate(wall(x, y, z - Z, Math.PI), -X, X, 0, h, 0, foot, c);
  if (!hide.includes("X")) p.plate(wall(x + X, y, z, Math.PI / 2), -Z, Z, 0, h, 0, foot, c); if (!hide.includes("x")) p.plate(wall(x - X, y, z, -Math.PI / 2), -Z, Z, 0, h, 0, foot, c);
  if (!hide.includes("Y")) p.plate(floor(x, y + h, z), -X, X, -Z, Z, 0, c); if (!hide.includes("y")) p.plate({ o: [x, y, z], u: [1, 0, 0], v: [0, 0, 1], n: [0, -1, 0], su: x, sv: z }, -X, X, -Z, Z, 0, foot);
}
/** A number from 0 to 1 that belongs to a spot. */
export const chance = (x: number, z: number, salt = 0) => hash(Math.round(x * 20) + salt * 57, Math.round(z * 20) - salt * 131);
