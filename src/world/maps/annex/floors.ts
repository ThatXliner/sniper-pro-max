/** What years of feet, wheels and repairs have left on the ground. All of it is only looked at. */
import { linear, type Kit } from "../../kit";
import { luck } from "../../parts/hand";
import { batch, clamp, noise, type V2, type V3 } from "../../parts/mesh";
import { textWidth } from "../../steelwork";
import { surfaceOf, type SurfaceId } from "../../surfaces";
import { strokes, SUN } from "./bits";

/** How far over the floor paint lies, on top of up to six stains that cross each other. All of it is further apart than a screen can muddle up. */
export const UP = 0.02, SEAM = UP - 0.004;
const PALE = 9;
/** Something that changes the colour of the floor it's on: how much is left of it at a spot, and the pieces that are drawn to show it. */
interface Soft { box: Box; boxes: Box[]; at(x: number, z: number): number; by: Readonly<V3>; pieces: V2[][] }
interface Patch { shape: V2[]; s: SurfaceId; col: Readonly<V3>; box: Box }
type Box = readonly [x0: number, x1: number, z0: number, z1: number];
const round = (p: readonly V2[]): Box => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const [x, z] of p) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; } return [x0, x1, z0, z1]; };
const cross = (a: Soft, b: Soft) => meet(a.box, b.box) && a.boxes.some((p) => meet(p, b.box) && b.boxes.some((q) => meet(p, q)));
const meet = (a: Box, b: Box) => a[0] < b[1] && a[1] > b[0] && a[2] < b[3] && a[3] > b[2];
type By = number | Readonly<V3>;
const each = (b: By): Readonly<V3> => (typeof b === "number" ? [b, b, b] : b);
const box4 = (x0: number, x1: number, z0: number, z1: number): V2[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
export const OIL: V3 = [0.14, 0.14, 0.17], TYRE: V3 = [0.12, 0.12, 0.14], DAMP: V3 = [0.42, 0.45, 0.52], RUSTY: V3 = [0.95, 0.5, 0.28], COFFEE: V3 = [0.5, 0.32, 0.2], TAR = 0x15171b, WHITE = 0xb8b4a4;

/** What's left of a convex shape on one side of the line from a to b. */
function side(p: readonly V2[], a: V2, b: V2, keep: 1 | -1): V2[] {
  const far = ([x, z]: V2) => ((b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0])) * keep, out: V2[] = [];
  for (let i = 0; i < p.length; i++) { const u = p[i]!, v = p[(i + 1) % p.length]!, U = far(u), V = far(v); if (U >= 0) out.push(u); if (U * V < 0) { const t = U / (U - V); out.push([u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t]); } }
  return out;
}
/** A smooth line through some points, a corner about every `step` metres. */
export function curve(p: readonly V2[], step = 0.4): V2[] {
  const out: V2[] = []; for (let i = 0; i + 1 < p.length; i++) {
    const a = p[Math.max(0, i - 1)]!, b = p[i]!, c = p[i + 1]!, d = p[Math.min(p.length - 1, i + 2)]!, n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
    for (let j = 0; j < n; j++) { const t = j / n, f = (k: 0 | 1) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t); out.push([f(0), f(1)]); }
  } out.push(p.at(-1)!); return out;
}
/** The way a line runs at each of its points, and how far along each one is. */
function along(p: readonly V2[]) { let L = 0; const far = p.map((q, i) => (i ? (L += Math.hypot(q[0] - p[i - 1]![0], q[1] - p[i - 1]![1])) : 0)), way = p.map((_, i): V2 => { const a = p[Math.max(0, i - 1)]!, b = p[Math.min(p.length - 1, i + 1)]!, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }); return { far, way, L }; }
/** The same line, moved sideways. */
export const beside = (p: readonly V2[], o: number): V2[] => { const { way } = along(p); return p.map((q, i) => [q[0] - way[i]![1] * o, q[1] + way[i]![0] * o]); };

/**
 * One stretch of floor. What's soft (wear, oil, tyre marks) is drawn in the floor's own surface, laid just as the floor is and tinted corner by corner, so its edges melt into what's round it and nothing has to be see-through.
 * Everything soft knows of everything else that's soft, so where two marks cross neither cuts the other off. Repairs lie under it, and paint over it.
 */
export class Floor {
  private soft: Soft[] = []; private patches: Patch[] = []; private readonly base: Readonly<V3>;
  constructor(readonly g: Kit, readonly s: SurfaceId, readonly y: number, tint = 0xffffff) { this.base = linear(tint); }

  /** How the soft things here change the floor's colour, `among` those that come near it. */
  private wear(x: number, z: number, among: readonly Soft[]): V3 { const c: V3 = [1, 1, 1]; for (const m of among) { const b = m.box; if (x < b[0] || x > b[1] || z < b[2] || z > b[3]) continue; const k = m.at(x, z); if (k > 0) for (let i = 0; i < 3; i++) c[i]! *= 1 + (m.by[i]! - 1) * k; } return c; }
  /** One flat piece facing up, `lift` over the floor. Pieces that are given the same `had` share the corners they have in common, so neither is worked out twice. */
  private put(s: SurfaceId, p: readonly V2[], lift: number, col: (x: number, z: number, q: V2) => Readonly<V3>, had?: Map<V2, number>) {
    let area = 0; for (let i = 0; i < p.length; i++) { const a = p[i]!, b = p[(i + 1) % p.length]!; area += a[0] * b[1] - b[0] * a[1]; } if (Math.abs(area) < 1e-5) return;
    const b = batch(this.g, s), t = s === "pane" ? 400 : surfaceOf(s).tile; /* still water has no grain */
    const v = p.map((q) => { const old = had?.get(q); if (old !== undefined) return old; const [x, z] = q, c = col(x, z, q), n = b.pos.length / 3; b.pos.push(x, this.y + lift, z); b.nor.push(0, 1, 0); b.uv.push(x / t, z / t); b.col.push(c[0], c[1], c[2]); had?.set(q, n); return n; });
    for (let i = 1; i < p.length - 1; i++) if (area < 0) b.idx.push(v[0]!, v[i]!, v[i + 1]!); else b.idx.push(v[0]!, v[i + 1]!, v[i]!);
  }

  // ---------------------------------------------------------------- soft

  /** Worn, wetted or blackened in a band along a line, `wide` across, fading out over its last `edge` share and at both ends. */
  band(p: readonly V2[], wide: number, by: By, o: { edge?: number; ends?: number; k?: number } = {}) {
    const w = wide / 2, w0 = w * (1 - (o.edge ?? 0.4)), ends = o.ends ?? 0.8, { far, L } = along(p), pieces: V2[][] = [], row = (w0 > w * 0.35 && wide > 0.5 ? /* a wide one is even across the middle */ [-w, -w0, w0, w] : [-w, 0, w]).map((q) => beside(p, q)), k = o.k ?? 1;
    for (let i = 0; i + 1 < p.length; i++) for (let j = 0; j + 1 < row.length; j++) pieces.push([row[j]![i]!, row[j]![i + 1]!, row[j + 1]![i + 1]!, row[j + 1]![i]!]);
    // asked of every corner of every mark that crosses this one, so it's kept lean
    const run = p.slice(1).map(([bx, bz], i) => { const [ax, az] = p[i]!, dx = bx - ax, dz = bz - az; return { ax, az, dx, dz, ll: dx * dx + dz * dz || 1, x0: Math.min(ax, bx) - w, x1: Math.max(ax, bx) + w, z0: Math.min(az, bz) - w, z1: Math.max(az, bz) + w, from: far[i]!, l: far[i + 1]! - far[i]! }; });
    const at = (x: number, z: number) => { let best = w * w, t = -1; for (const r of run) { if (x < r.x0 || x > r.x1 || z < r.z0 || z > r.z1) continue; const u = clamp(((x - r.ax) * r.dx + (z - r.az) * r.dz) / r.ll), ex = x - r.ax - r.dx * u, ez = z - r.az - r.dz * u, d = ex * ex + ez * ez; if (d < best) { best = d; t = r.from + r.l * u; } } return t < 0 ? 0 : k * clamp((w - Math.sqrt(best)) / Math.max(w - w0, 1e-6)) * clamp(t / ends) * clamp((L - t) / ends); };
    this.add(at, by, pieces);
  }
  /** A pool of something with an uneven edge: `r` across half of it, as dark as it gets out to `core` of that. */
  blot(x: number, z: number, r: number, by: By, o: { core?: number; stretch?: number; yaw?: number; k?: number } = {}) {
    const core = o.core ?? 0.45, n = r > 0.6 ? 12 : r > 0.2 ? 9 : 6, s = o.stretch ?? 1, c = Math.cos(o.yaw ?? 0), q = Math.sin(o.yaw ?? 0), R = Array.from({ length: n }, (_, i) => r * (0.72 + 0.5 * noise(i * 1.7 + x * 3.1, z * 2.3 + 7))), spot = (i: number, f: number): V2 => { const a = (i / n) * Math.PI * 2, u = Math.cos(a) * R[i % n]! * f * s, v = Math.sin(a) * R[i % n]! * f; return [x + u * c - v * q, z + u * q + v * c]; };
    const mid: V2 = [x, z], small = r < 0.05, inner = small ? [] : Array.from({ length: n }, (_, i) => spot(i, core)), outer = Array.from({ length: n }, (_, i) => spot(i, 1)), pieces: V2[][] = []; for (let i = 0; i < n; i++) { const j = (i + 1) % n; if (small) pieces.push([mid, outer[i]!, outer[j]!]); else pieces.push([mid, inner[i]!, inner[j]!], [inner[i]!, outer[i]!, outer[j]!, inner[j]!]); }
    this.add((a, b) => { const dx = a - x, dz = b - z, u = (dx * c + dz * q) / s, v = -dx * q + dz * c, t = (((Math.atan2(v, u) / (Math.PI * 2)) % 1) + 1) % 1 * n, i = Math.floor(t) % n, f = t - Math.floor(t), step = (Math.PI * 2) / n, ra = R[i]!, rb = R[(i + 1) % n]!, edge = (ra * rb * Math.sin(step)) / (ra * Math.sin(f * step) + rb * Math.sin((1 - f) * step)); return (o.k ?? 1) * clamp((1 - Math.sqrt(u * u + v * v) / edge) / (1 - core)); }, by, pieces);
  }
  /** Spots that fell one after another along a line. */
  drips(p: readonly V2[], by: By, r = 0.05) { const l = luck([p[0]![0], 1, p[0]![1]]); for (const q of p) this.blot(q[0] + l(-0.12, 0.12), q[1] + l(-0.12, 0.12), r * l(0.5, 1.5), by, { core: 0.7 }); }
  /** Two wheels' worth of rubber along the middle line `p`. */
  tyres(p: readonly V2[], o: { apart?: number; wide?: number; by?: By; k?: number; ends?: number } = {}) { const q = curve(p, (o.apart ?? 1.56) < 1 ? 0.6 : 1.9); for (const s of [-1, 1]) this.band(beside(q, (s * (o.apart ?? 1.56)) / 2), (o.wide ?? 0.23) * 1.5, o.by ?? TYRE, { edge: 0.35, ends: o.ends ?? 1.6, k: o.k ?? 1 }); }
  private add(at: Soft["at"], by: By, pieces: V2[][]) { this.soft.push({ box: round(pieces.flat()), boxes: pieces.map(round), at, by: each(by), pieces }); }

  // ---------------------------------------------------------------- hard edges

  /** A piece that was dug up and laid again: `by` is how much lighter or darker, or what else it was filled with. Convex, and none may touch another. */
  patch(shape: V2[], by: By | { s: SurfaceId; tint: number }, seam = 0) {
    const { base } = this; if (typeof by === "object" && "s" in by) this.patches.push({ shape, s: by.s, col: linear(by.tint), box: round(shape) }); else { const m = each(by); this.patches.push({ shape, s: this.s, col: [base[0] * m[0], base[1] * m[1], base[2] * m[2]], box: round(shape) }); }
    if (seam) this.line([...shape, shape[0]!], seam, TAR, { wobble: 0.25, s: this.s, lift: SEAM });
  }
  /** Concrete cast in squares, tar run in between them. It's the floor's own surface made paler: paint is worn shiny in places, and from afar that shows the sky here and the lamps there, like rusty plate. */
  cast(x0: number, x1: number, z0: number, z1: number, tint: number, size = 1.7) { const n = Math.max(1, Math.round((x1 - x0) / size)), m = Math.max(1, Math.round((z1 - z0) / size)), w = (x1 - x0) / n, d = (z1 - z0) / m, l = luck([x0, 2, z0]), g = 0.016, t = 0.05; this.line([[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]], t, TAR, { s: this.s, wobble: 0.3, lift: SEAM }); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const k = l(0.68, 1.1) * PALE, c = linear(tint); this.patches.push({ shape: box4(x0 + i * w + g, x0 + (i + 1) * w - g, z0 + j * d + g, z0 + (j + 1) * d - g), s: this.s, col: [c[0] * k, c[1] * k, c[2] * k], box: [x0 + i * w, x0 + (i + 1) * w, z0 + j * d, z0 + (j + 1) * d] }); } for (let i = 1; i < n; i++) this.line([[x0 + i * w, z0], [x0 + i * w, z1]], g * 2.6, TAR, { s: this.s, lift: SEAM }); for (let j = 1; j < m; j++) this.line([[x0, z0 + j * d], [x1, z0 + j * d]], g * 2.6, TAR, { s: this.s, lift: SEAM }); }
  private later: (() => void)[] = [];
  /** Paint, tape or tar along a line. `worn` from 0 to 1 is how much of its edges has gone. */
  line(p: readonly V2[], wide: number, tint: number, o: { worn?: number; wobble?: number; lift?: number; s?: SurfaceId } = {}) {
    this.later.push(() => {
      const at = round(p), reach: Box = [at[0] - wide, at[1] + wide, at[2] - wide, at[3] + wide], among = this.soft.filter((m) => meet(m.box, reach)), c = linear(tint), worn = o.worn ?? 0, l = luck([p[0]![0], wide, p[0]![1]], p.length); for (let i = 0; i + 1 < p.length; i++) {
        const [a, b] = [p[i]!, p[i + 1]!], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = worn || o.wobble ? Math.max(1, Math.round(L / 1.2)) : 1, d: V2 = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], over = o.wobble ? wide * 0.4 : 0;
        const ends = Array.from({ length: n + 1 }, (_, j) => { const t = j === 0 ? -over : j === n ? L + over : (j / n) * L + (worn ? l(-0.12, 0.12) : 0), bite = () => (wide / 2) * (1 - worn * Math.max(0, l(-0.5, 0.6)) + (o.wobble ?? 0) * l(-1, 1)), u = bite(), v = bite(), skew = worn * wide * l(-0.5, 0.5) * (j === 0 || j === n ? 1 : 0); return [[a[0] + d[0] * (t + skew) - d[1] * u, a[1] + d[1] * (t + skew) + d[0] * u], [a[0] + d[0] * (t - skew) + d[1] * v, a[1] + d[1] * (t - skew) - d[0] * v]] as [V2, V2]; });
        const left = new Map(ends.flatMap((e) => { const f = 1 - worn * l(0, 0.45); return e.map((q) => [q, f] as const); })), had = new Map<V2, number>(); for (let j = 0; j < n; j++) { if (worn && n > 2 && l() < worn * 0.18) continue; this.put(o.s ?? "paint", [ends[j]![0], ends[j + 1]![0], ends[j + 1]![1], ends[j]![1]], o.lift ?? UP, (x, z, q) => { const w = this.wear(x, z, among), f = left.get(q)!; return [c[0] * f * Math.min(1, w[0]), c[1] * f * Math.min(1, w[1]), c[2] * f * Math.min(1, w[2])]; }, had); }
      }
    });
  }
  /** A flat shape in one colour. `lift` of `UP` is on the floor, and more is on top of something else. */
  flat(p: readonly V2[], tint: number, o: { s?: SurfaceId; lift?: number } = {}) { const c = linear(tint); this.later.push(() => this.put(o.s ?? "paint", p, o.lift ?? UP, () => c)); }
  rect(x0: number, x1: number, z0: number, z1: number, tint: number, o: { s?: SurfaceId; lift?: number } = {}) { this.flat(box4(x0, x1, z0, z1), tint, o); }
  /** A painted way to walk along, with a pale edge down both sides. */
  way(p: readonly V2[], wide: number, tint: number) { for (const [a, b, t] of [[-0.5, 0.5, tint], [-0.58, -0.5, WHITE], [0.5, 0.58, WHITE]] as const) { const u = beside(p, a * wide), v = beside(p, b * wide); for (let i = 0; i + 1 < p.length; i++) this.flat([u[i]!, u[i + 1]!, v[i + 1]!, v[i]!], t); } }
  /** Words to be read looking along `d`, cut from a stencil. */
  say(text: string, x: number, z: number, d: V2, size: number, tint: number, tall = 1) { const w = textWidth(text, size), r: V2 = [-d[1], d[0]]; for (const q of strokes(text, 0.18)) this.flat(q.map(([u, v]): V2 => { const a = u * size - w / 2, b = (v - 0.5) * size * tall; return [x + r[0] * a + d[0] * b, z + r[1] * a + d[1] * b]; }), tint); }
  /** Yellow and black along a line, for where something could run you over or burn you. */
  hazard(a: V2, b: V2, wide = 0.16) {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), d: V2 = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], at = (t: number, o: number): V2 => [a[0] + d[0] * t - d[1] * o, a[1] + d[1] * t + d[0] * o], h = wide / 2, n = Math.round(L / (wide * 1.7)), e = L / n; this.line([a, b], wide, SUN, { worn: 0.25 });
    for (let i = 0; i < n; i++) this.flat([at(i * e + e * 0.05, -h), at(i * e + e * 0.5, -h), at(i * e + e * 0.95, h), at(i * e + e * 0.5, h)], 0x181a1c, { lift: UP + 0.004 });
  }
  /** Hairline that opened up by itself, with a branch or two. In the floor's own surface, nearly black. */
  crack(x: number, z: number, yaw: number, long: number, wide = 0.018) {
    const l = luck([x, long, z]), run = (x: number, z: number, a: number, long: number, w: number, deep: number) => { const n = Math.max(3, Math.round(long / 0.32)), p: V2[] = [[x, z]]; for (let i = 0; i < n; i++) { a += l(-0.55, 0.55); const [q, r] = p.at(-1)!; p.push([q + (Math.cos(a) * long) / n, r + (Math.sin(a) * long) / n]); if (deep && l() < 0.22) run(p.at(-1)![0], p.at(-1)![1], a + l.pick([-1, 1]) * l(0.6, 1.1), long * l(0.2, 0.4), w * 0.7, 0); a += (yaw - a) * 0.3; }
      const lo = p.map((_, i) => (w / 2) * (1 - i / p.length) * (i ? l(0.6, 1.4) : 0.3)), { way } = along(p), c: V3 = [this.base[0] * 0.16, this.base[1] * 0.16, this.base[2] * 0.18]; const e = p.map((q, j): [V2, V2] => [[q[0] + way[j]![1] * lo[j]!, q[1] - way[j]![0] * lo[j]!], [q[0] - way[j]![1] * lo[j]!, q[1] + way[j]![0] * lo[j]!]]), had = new Map<V2, number>(); for (let i = 0; i < n; i++) this.later.push(() => this.put(this.s, [e[i]![0], e[i + 1]![0], e[i + 1]![1], e[i]![1]], UP - 0.002, () => c, had)); }; run(x, z, yaw, long, wide, 1);
  }
  /** Iron grating over a drain, its bars across the short way. */
  grate(x: number, z: number, w: number, d: number, tint = 0x5a6266) {
    this.rect(x - w / 2, x + w / 2, z - d / 2, z + d / 2, tint); const wide = w >= d, L = (wide ? w : d) - 0.08, S = (wide ? d : w) / 2 - 0.045, n = Math.max(3, Math.round(L / 0.11)); for (let i = 0; i < n; i++) { const t = -L / 2 + ((i + 0.5) * L) / n, h = L / n / 3.2; if (wide) this.rect(x + t - h, x + t + h, z - S, z + S, 0x050607, { lift: UP + 0.004 }); else this.rect(x - S, x + S, z + t - h, z + t + h, 0x050607, { lift: UP + 0.004 }); }
  }
  /** Round iron lid in its ring. */
  lid(x: number, z: number, r: number) {
    const ring = (f: number, n = 18): V2[] => Array.from({ length: n }, (_, i): V2 => [x + Math.cos((i / n) * Math.PI * 2) * r * f, z + Math.sin((i / n) * Math.PI * 2) * r * f]); this.flat(ring(1.16), 0x33383b); this.flat(ring(1), 0x0c0e0f, { lift: UP + 0.003 }); this.flat(ring(0.95), 0x666d70, { lift: UP + 0.006 });
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (i * i + j * j < 7) { const s = r * 0.1, u = x + i * r * 0.32, v = z + j * r * 0.32; this.flat((i + j) % 2 ? box4(u - s, u + s, v - s * 0.4, v + s * 0.4) : box4(u - s * 0.4, u + s * 0.4, v - s, v + s), 0x2c3133, { lift: UP + 0.009 }); }
  }
  /** Water that hasn't dried, with the damp round it. */
  puddle(x: number, z: number, r: number, stretch = 1, yaw = 0) {
    this.blot(x, z, r * 1.5, DAMP, { stretch, yaw, core: 0.66 }); const n = 28, c = Math.cos(yaw), s = Math.sin(yaw); this.flat([[x, z], ...Array.from({ length: n + 1 }, (_, i): V2 => { const a = (i / n) * Math.PI * 2, q = r * (0.85 + 0.13 * Math.sin(a * 2 + x * 5) + 0.12 * Math.sin(a * 3 + z * 7) + 0.05 * Math.sin(a * 5 + x + z)), u = Math.cos(a) * q * stretch, v = Math.sin(a) * q; return [x + u * c - v * s, z + u * s + v * c]; })], 0xffffff, { s: "pane", lift: UP + 0.004 });
  }
  /** Ribbed rubber with a border. */
  mat(x0: number, x1: number, z0: number, z1: number, tint = 0x3a4144, edge = 0x8a7430) { this.rect(x0, x1, z0, z1, edge); const b = 0.06, wide = x1 - x0 > z1 - z0; this.rect(x0 + b, x1 - b, z0 + b, z1 - b, tint, { lift: UP + 0.004 }); const L = (wide ? z1 - z0 : x1 - x0) - b * 2, n = Math.round(L / 0.12); for (let i = 0; i < n; i++) { const t = (wide ? z0 : x0) + b + ((i + 0.3) * L) / n, h = (L / n) * 0.4; if (wide) this.rect(x0 + b * 2, x1 - b * 2, t, t + h, 0x15181a, { lift: UP + 0.008 }); else this.rect(t, t + h, z0 + b * 2, z1 - b * 2, 0x15181a, { lift: UP + 0.008 }); } }

  /** Draws all of it. Only then is it known what lies over what. */
  done() {
    // each lies over the ones it crosses, and only those. The top is drawn first, so what it hides is skipped
    for (const f of this.later) f(); const lifts: number[] = []; this.soft.forEach((m, n) => {
      let lift = 0.006; lifts.forEach((under, i) => { if (under >= lift && cross(this.soft[i]!, m)) lift = under + 0.002; }); lifts[n] = lift;
    });
    this.soft.map((m, n) => [m, lifts[n]!] as const).sort((a, b) => b[1] - a[1]).forEach(([m, lift]) => {
      const near = this.patches.filter((p) => meet(p.box, m.box)), among = this.soft.filter((o) => meet(o.box, m.box)), had = new Map<Readonly<V3>, Map<V2, number>>(), paint = (p: V2[], s: SurfaceId, c: Readonly<V3>) => { if (p.length < 3) return; let own = had.get(c); if (!own) had.set(c, own = new Map()); this.put(s, p, lift, (x, z) => { const w = this.wear(x, z, among); return [c[0] * w[0], c[1] * w[1], c[2] * w[2]]; }, own); };
      for (const piece of m.pieces) {
        let rest: V2[][] = [piece]; for (const q of near) if (meet(round(piece), q.box)) rest = rest.flatMap((p) => { const { shape } = q, out: V2[][] = [], [a, b, c] = shape as [V2, V2, V2], turn = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) > 0 ? 1 : -1; if (!meet(round(p), q.box)) return [p]; let left = p; for (let i = 0; i < shape.length && left.length > 2; i++) { const a = shape[i]!, b = shape[(i + 1) % shape.length]!, off = side(left, a, b, turn > 0 ? -1 : 1); if (off.length > 2) out.push(off); left = side(left, a, b, turn); } paint(left, q.s, q.col); return out; });
        for (const p of rest) paint(p, this.s, this.base);
      }
    });
    for (const p of this.patches) this.put(p.s, p.shape, 0.004, () => p.col);
  }
}
