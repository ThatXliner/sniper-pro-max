/** What the airliners here are drawn with: bent sheets, things turned about z, and wing sections. All of it is only looked at, and all of it lies just inside the solid shapes, so bullet holes show. */
import { linear, vertex, type Batch, type Kit } from "../../kit";
import { MARKS, MARK_SHEET, type MarkId } from "../../marks";
import { batch, cross, hash, lerp, mix, noise, rgb, sub, unit, type V2, type V3 } from "../../parts/mesh";
import { machine, sways } from "../../parts/machine";
import { surfaceOf, type SurfaceId } from "../../surfaces";

export const DEG = Math.PI / 180, TAU = Math.PI * 2;
export const times = (c: Readonly<V3>, f: number): V3 => [c[0] * f, c[1] * f, c[2] * f];
/** Joins the last four corners into two triangles. */
const four = (b: Batch) => { const q = b.pos.length / 3 - 4; b.idx.push(q, q + 1, q + 2, q, q + 2, q + 3); };
/** A flat face from its corners, counter-clockwise as you look at it. `shade` darkens or lights each corner. */
export function face(g: Kit, s: SurfaceId, p: V3[], tint: number | Readonly<V3>, uv?: V2[], shade?: readonly number[]) {
  const a = p[0]!, d = p[1]!, e = p[2]!, ux = d[0] - a[0], uy = d[1] - a[1], uz = d[2] - a[2], vx = e[0] - a[0], vy = e[1] - a[1], vz = e[2] - a[2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= l; ny /= l; nz /= l;
  const b = batch(g, s), t = surfaceOf(s).tile, c = typeof tint === "number" ? linear(tint) : tint, q = b.pos.length / 3, x = Math.abs(nx), y = Math.abs(ny), z = Math.abs(nz), U = x > y && x > z ? 2 : 0, V = !U && y > z ? 2 : 1;
  for (let i = 0; i < p.length; i++) { const v = p[i]!, w = uv?.[i]; vertex(b, v[0], v[1], v[2], nx, ny, nz, (w ? w[0] : v[U]!) / t, (w ? w[1] : v[V]!) / t, shade ? times(c, shade[i]!) : c); if (i > 1) b.idx.push(q, q + i - 1, q + i); }
}
/** The other way round, from the same first corner, so that one with a dent still fans out right. */
export const turned = (p: V3[]): V3[] => [p[0]!, ...p.slice(1).reverse()];
/** The same, seen from both sides. Cloth already is. */
export const sheet = (g: Kit, s: SurfaceId, p: V3[], tint: number, back = tint) => { face(g, s, p, tint); if (s !== "cloth") face(g, s, turned(p), back); };
/** A box with square edges, without the sides named in `skip`: x+ x- y+ y- z+ z-. */
export function crate(g: Kit, s: SurfaceId, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tint: number, skip = "y-") {
  const has = (k: string) => !skip.includes(k);
  if (has("x+")) face(g, s, [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], tint); if (has("x-")) face(g, s, [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], tint);
  if (has("y+")) face(g, s, [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], tint); if (has("y-")) face(g, s, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], tint);
  if (has("z+")) face(g, s, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], tint); if (has("z-")) face(g, s, [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], tint);
}
/** An outline in y and z, drawn out from `x0` to `x1`. Corner by corner clockwise with z to the left, and first the one every other can be seen from. `open` leaves the last side off. */
export function drawn(g: Kit, s: SurfaceId, x0: number, x1: number, line: V2[], tint: number | ((i: number) => number), o: { open?: boolean; caps?: "both" | "x+" | "x-" | "none" } = {}) {
  const t = typeof tint === "number" ? () => tint : tint, n = line.length;
  for (let i = 0; i < n - (o.open ? 1 : 0); i++) { const [y, z] = line[i]!, [y2, z2] = line[(i + 1) % n]!; face(g, s, [[x0, y, z], [x1, y, z], [x1, y2, z2], [x0, y2, z2]], t(i)); }
  if (o.caps === "none") return; const [first, ...rest] = line as [V2, ...V2[]]; if (o.caps !== "x-") face(g, s, [first, ...rest.reverse()].map(([y, z]): V3 => [x1, y, z]), t(n)); if (o.caps !== "x+") face(g, s, line.map(([y, z]): V3 => [x0, y, z]), t(n));
}

// ---------------------------------------------------------------- round about z

/** A tube along z that gets wider and narrower: [z, radius, how far its middle is above `cy`]. */
export class Hull {
  constructor(readonly cy: number, private readonly rings: readonly V3[], private readonly scale: number) {}
  private ring(z: number): V2 { const R = this.rings; let i = 0; while (i < R.length - 2 && z > R[i + 1]![0]) i++; const a = R[i]!, b = R[i + 1]!, t = (z - a[0]) / (b[0] - a[0]); return [mix(a[1], b[1], t) * this.scale, mix(a[2], b[2], t)]; }
  r(z: number) { return this.ring(z)[0]; }
  /** The point at angle `a`, from x+ round over the top, `out` off the skin. */
  at(a: number, z: number, out = 0): V3 { const [r, y] = this.ring(z); return [Math.cos(a) * (r + out), this.cy + y + Math.sin(a) * (r + out), z]; }
  way(a: number, z: number): V3 { const e = 0.35, [r0, y0] = this.ring(z - e), [r1, y1] = this.ring(z + e), c = Math.cos(a), s = Math.sin(a), d = (r1 - r0 + (y1 - y0) * s) / (2 * e), l = Math.hypot(1, d); return [c / l, s / l, -d / l]; }
  /** Skin between the angles `A` and the places `Z`, or part of it laid `out` over the rest. `col` gets the band, then the corner. */
  lay(g: Kit, s: SurfaceId, A: readonly number[], Z: readonly number[], out: number, col: Readonly<V3> | ((i: number, a: number, z: number) => Readonly<V3>), o: { flip?: boolean; skip?: (i: number, j: number) => boolean; mark?: MarkId; strength?: number } = {}) {
    const b = batch(g, s), tile = surfaceOf(s).tile, sg = !!o.flip !== Z[Z.length - 1]! < Z[0]! ? -1 : 1, f = typeof col === "function" ? col : null, m = o.mark ? MARKS[o.mark] : null, n = A.length - 1;
    for (let i = 0; i < n; i++) {
      const q = b.pos.length / 3; for (const z of Z) for (const e of [i, i + 1]) { const a = A[e]!, p = this.at(a, z, out), w = this.way(a, z), u = m ? (m[0] + 1.5 + ((m[2] - 3) * (z - Z[0]!)) / (Z[Z.length - 1]! - Z[0]!)) / MARK_SHEET : (a * 1.93) / tile, v = m ? 1 - (m[1] + 1.5 + (m[3] - 3) * (1 - e / n)) / MARK_SHEET : z / tile; vertex(b, p[0], p[1], p[2], w[0] * sg, w[1] * sg, w[2] * sg, u, v, f ? f(i, a, z) : (col as V3)); if (m) (b.fade ??= []).push(o.strength ?? 1); }
      for (let j = 0; j < Z.length - 1; j++) { if (o.skip?.(i, j)) continue; const p = q + j * 2; if (A[n]! > A[0]! !== !!o.flip) b.idx.push(p, p + 1, p + 3, p, p + 3, p + 2); else b.idx.push(p, p + 3, p + 1, p, p + 2, p + 3); }
    }
  }
  /** A flat face through places on the skin, each so far round (in metres) and along from `a`, `z`. */
  sticker(g: Kit, s: SurfaceId, a: number, z: number, pts: readonly V2[], out: number, tint: number | Readonly<V3>, inside = false) { const r = this.r(z) + out, m = this.at(a, z, out), p = pts.map(([u, w]): V3 => (inside ? [m[0] - Math.sin(a) * u, m[1] + Math.cos(a) * u, z + w] : this.at(a + u / r, z + w, out))); face(g, s, inside ? p.reverse() : p, tint); }
  /** Where words at angle `a` go: their middle and which way is right and up, for `write`. */
  words(a: number, z: number, out: number): { at: V3; right: V3; up: V3 } { const left = Math.cos(a) < 0, e = left ? -1 : 1; return { at: this.at(a, z, out), right: [0, 0, -e], up: [-Math.sin(a) * e, Math.cos(a) * e, 0] }; }
}
/** Round the cabin from under the right side over the top: the sill of a door, its lintel and the edges of the paint all fall on one of these. */
const RIGHT = [-90, -72, -53, -36, -22.5, -14, -9, 1, 19, 28, 37.5, 48, 58.5, 69, 79.5];
export const ROUND = [...RIGHT, ...[90, ...[...RIGHT].slice(1).reverse()].map((a) => (a === 90 ? 90 : 180 - a)), 270].map((a) => a * DEG);
/** Whether a strip of it runs through the doorways. */
export const isDoor = (i: number) => { const q = i < 15 ? i : 29 - i; return q >= 4 && q < 10; };
/** A rectangle with its corners cut, as [round, along]. */
export const cutCorners = (h: number, w: number, c: number): V2[] => [[-h, -w + c], [-h + c, -w], [h - c, -w], [h, -w + c], [h, w - c], [h - c, w], [-h + c, w], [-h, w - c]];

/** Something turned about a line along z through x, y: [radius, z] from the back round to the front, then in again. Each strip has one colour. `r` can squash it. */
export function spin(g: Kit, s: SurfaceId, [x, y, z]: V3, line: readonly V2[], n: number, tint: number | ((j: number) => number), o: { from?: number; to?: number; dirt?: (u: number, j: number) => number } = {}) {
  const b = batch(g, s), t = surfaceOf(s).tile, a0 = o.from ?? 0, a1 = o.to ?? TAU, w = line.slice(1).map((q, j): V2 => { const dr = q[0] - line[j]![0], dz = q[1] - line[j]![1], l = Math.hypot(dr, dz) || 1; return [dz / l, -dr / l]; });
  for (let j = 0; j < line.length - 1; j++) {
    const c = rgb(typeof tint === "number" ? tint : tint(j)), f = w[j]!, ends = [j - 1, j + 1].map((h): V2 => { const q = w[h]; if (!q || q[0] * f[0] + q[1] * f[1] < 0.6) return f; const l = Math.hypot(q[0] + f[0], q[1] + f[1]); return [(q[0] + f[0]) / l, (q[1] + f[1]) / l]; }), q = b.pos.length / 3, lo = line[j]![0] < 1e-4, hi = line[j + 1]![0] < 1e-4;
    for (let i = 0; i <= n; i++) { const a = mix(a0, a1, i / n), co = Math.cos(a), si = Math.sin(a); for (let e = 0; e < 2; e++) { const [r, h] = line[j + e]!, m = ends[e]!, d = o.dirt?.(i / n, j + e) ?? 1; vertex(b, x + co * r, y + si * r, z + h, co * m[0], si * m[0], m[1], (a * 0.8) / t, h / t, d === 1 ? c : times(c, d)); } }
    for (let i = 0; i < n; i++) { const p = q + i * 2; if (!lo) b.idx.push(p, p + 2, hi ? p + 1 : p + 3); if (!hi) b.idx.push(p, p + 3, p + 1); }
  }
}

// ---------------------------------------------------------------- wings and fins

/** Across a wing at one place: its front and back edge, which way it's thick, and half of how thick. */
export interface Across { le: V3; te: V3; n: V3; h: number }
/** Even on both sides, for a tail. How far back, and how far out. */
export const FIN: V2[] = [[1, -0.14], [0.6, -1], [0.22, -1], [0.07, -0.7], [0.015, -0.34], [0, 0], [0.015, 0.34], [0.07, 0.7], [0.22, 1], [0.6, 1], [1, 0.14]];
/** It cut in two `t` of the way back, for a flap with a gap you can see through. */
const cutAt = (t: number, gap = 0.008): [front: V2[], back: V2[]] => { const v = mix(1, 0.14, (t - 0.6) / 0.4); return [[[t - gap, -v], ...FIN.slice(1, -1), [t - gap, v]], [[1, -0.14], [t + gap, -v], [t + gap, v], [1, 0.14]]]; };
/** Flat along the top, where people walk, and sharp at the back. */
export const WING: V2[] = [[1, 0.86], [0.7, -0.1], [0.42, -0.92], [0.2, -0.94], [0.06, -0.62], [0.012, -0.1], [0, 0.2], [0.014, 0.52], [0.06, 0.84], [0.16, 0.99], [1, 0.99]];
export class Foil {
  constructor(readonly span: readonly Across[], private readonly prof: readonly V2[]) {}
  private put(k: number, t: number, v: number): V3 { const i = Math.min(this.span.length - 2, Math.max(0, Math.floor(k))), a = this.span[i]!, b = this.span[i + 1]!, f = k - i, p = lerp(lerp(a.le, a.te, t), lerp(b.le, b.te, t), f), h = mix(a.h, b.h, f) * v; return [p[0] + mix(a.n[0], b.n[0], f) * h, p[1] + mix(a.n[1], b.n[1], f) * h, p[2] + mix(a.n[2], b.n[2], f) * h]; }
  /** On one face of it, `k` sections out and `t` of the way back. */
  on(k: number, t: number, side: 1 | -1, out = 0): V3 { const P = side > 0 ? [...this.prof].reverse() : this.prof; let v = 0; for (let i = 0; i < P.length - 1; i++) { const a = P[i]!, b = P[i + 1]!; if (a[0] >= t && b[0] <= t) { v = mix(a[1], b[1], a[0] === b[0] ? 0 : (a[0] - t) / (a[0] - b[0])); break; } } const p = this.put(k, t, v), n = this.span[Math.min(this.span.length - 1, Math.round(k))]!.n; return [p[0] + n[0] * out * side, p[1] + n[1] * out * side, p[2] + n[2] * out * side]; }
  /** `col` gets which stretch and which strip round, then the corner's place. */
  skin(g: Kit, s: SurfaceId, col: (k: number, j: number, p: V3, t: number) => Readonly<V3>, caps: { root?: number; tip?: number } = {}) {
    const b = batch(g, s), tile = surfaceOf(s).tile, P = this.prof, m = P.length, R = this.span.map((_, k) => P.map(([t, v]) => this.put(k, t, v))), mid = (r: V3[]): V3 => { let c: V3 = [0, 0, 0]; for (const p of r) c = [c[0] + p[0] / m, c[1] + p[1] / m, c[2] + p[2] / m]; return c; };
    const N = R.slice(1).map((r, k) => P.map((_, j) => unit(cross(sub(r[j]!, R[k]![j]!), sub(R[k]![(j + 1) % m]!, R[k]![j]!))))), c0 = mid(R[0]!), j0 = 3, turn = N[0]![j0]!.reduce((a, v, i) => a + v * (R[0]![j0]![i]! - c0[i]!), 0) < 0 ? -1 : 1;
    let along = 0; for (let k = 0; k < R.length - 1; k++) { const step = Math.hypot(...sub(R[k + 1]![Math.min(5, m - 1)]!, R[k]![Math.min(5, m - 1)]!)); for (let j = 0; j < m; j++) {
      const n = N[k]![j]!, ways = [j - 1, j + 1].map((h) => { const o = N[k]![(h + m) % m]!; return o[0] * n[0] + o[1] * n[1] + o[2] * n[2] > 0.55 ? unit([o[0] + n[0], o[1] + n[1], o[2] + n[2]]) : n; });
      for (const [e, h] of [[0, 0], [1, 0], [1, 1], [0, 1]] as const) { const i = (j + h) % m, p = R[k + e]![i]!, w = ways[h]!, c = col(k, j, p, P[i]![0]); vertex(b, p[0], p[1], p[2], w[0] * turn, w[1] * turn, w[2] * turn, (along + e * step) / tile, (P[i]![0] * 4) / tile, c); }
      four(b); if (turn < 0) { const q = b.idx.length; for (let i = q - 6; i < q; i += 3) [b.idx[i + 1], b.idx[i + 2]] = [b.idx[i + 2]!, b.idx[i + 1]!]; }
    } along += step; }
    const cap = (r: V3[], tint: number, far: boolean) => face(g, s, (turn > 0) === far ? [...r].reverse() : r, tint); if (caps.root !== undefined) cap([...R[0]!], caps.root, false); if (caps.tip !== undefined) cap([...R[R.length - 1]!], caps.tip, true);
  }
  /** Part of it, from `a` to `b` sections out, and which section each of its own came from. */
  part(a: number, b: number) { const ks = [a, ...this.span.map((_, i) => i).filter((i) => i > a + 1e-6 && i < b - 1e-6), b], at = (k: number): Across => { const i = Math.min(this.span.length - 2, Math.floor(k)), p = this.span[i]!, q = this.span[i + 1]!, f = k - i; return { le: lerp(p.le, q.le, f), te: lerp(p.te, q.te, f), n: p.n, h: mix(p.h, q.h, f) }; }; return { span: ks.map(at), from: ks.map((k) => Math.floor(k + 1e-6)) }; }
  /** Something thin laid on one face: corners as [k, t]. */
  patch(g: Kit, s: SurfaceId, pts: readonly V2[], side: 1 | -1, tint: number, out = 0.01) { const p = pts.map(([k, t]) => this.on(k, t, side, out)), n = cross(sub(p[1]!, p[0]!), sub(p[2]!, p[0]!)), w = this.span[0]!.n; face(g, s, (n[0] * w[0] + n[1] * w[1] + n[2] * w[2]) * side > 0 ? p : p.reverse(), tint); }
  /** A gap between two panels, `wide` metres. */
  gap(g: Kit, a: V2, b: V2, side: 1 | -1, wide = 0.03, tint = 0x3a3c3e) {
    const p = this.on(a[0], a[1], side, 0.009), q = this.on(b[0], b[1], side, 0.009), w = this.span[0]!.n, d = unit(sub(q, p)), e = unit(cross(d, w)), h = (wide / 2) * side, c: V3[] = [[p[0] - e[0] * h, p[1] - e[1] * h, p[2] - e[2] * h], [q[0] - e[0] * h, q[1] - e[1] * h, q[2] - e[2] * h], [q[0] + e[0] * h, q[1] + e[1] * h, q[2] + e[2] * h], [p[0] + e[0] * h, p[1] + e[1] * h, p[2] + e[2] * h]], n = cross(sub(c[1]!, c[0]!), sub(c[2]!, c[0]!)); face(g, "tyre", (n[0] * w[0] + n[1] * w[1] + n[2] * w[2]) * side > 0 ? c : c.reverse(), tint);
  }
}

/** A fin whose flap, from `a` to `b` sections out and all that's more than `t` of the way back, hangs on hinges, and creaks to and fro when it's hit. `on` draws what's painted on the flap. */
export function flapped(g: Kit, span: readonly Across[], [a, b]: V2, t: number, col: Parameters<Foil["skin"]>[2], caps: { root?: number; tip?: number }, on: (whole: Foil) => void = () => {}) {
  const whole = new Foil(span, FIN), [front, back] = cutAt(t), end = span.length - 1, piece = (k0: number, k1: number, prof: V2[], c: { root?: number; tip?: number }) => { const { span: s, from } = whole.part(k0, k1); new Foil(s, prof).skin(g, "paint", (k, j, p, u) => col(from[k]!, j, p, u), c); };
  if (a > 0) piece(0, a, FIN, { root: caps.root, tip: 0x3a3c3e }); piece(a, b, front, {}); if (b < end) piece(b, end, FIN, { root: 0x3a3c3e, tip: caps.tip });
  const hinge = (k: number) => { const { le, te } = whole.part(k, end).span[0]!; return lerp(le, te, t); }, p = hinge(a), q = hinge(b);
  machine(g, 3.4, [sways(p, unit(sub(q, p)), 0.2, 3, () => { piece(a, b, back, { root: 0x3a3c3e, tip: 0x3a3c3e }); on(whole); })], { cue: "flap_creak", under: 0.25 }); return whole;
}

// ---------------------------------------------------------------- years in the desert

/** How much darker or paler the paint has gone at a place on the plane: sun on top, dust and oil underneath, and blotches. */
export const aged = (salt: number, worn: number) => (p: V3, up: number) => { const n = noise(p[0] * 0.8 + p[1] * 0.9 + salt, p[2] * 0.42 + salt * 1.7), m = noise(p[1] * 2.1 + salt, p[2] * 1.3 + p[0]); return 1 + 0.05 * up - worn * (0.34 * Math.max(0, n - 0.42) + 0.16 * Math.max(0, m - 0.5) + 0.3 * Math.max(0, -up - 0.35)); };
/** Where a crumpled edge ends up, the same each time for one spot. */
export const ragged = (i: number, salt: number, by: number) => (hash(i, salt) - 0.5) * 2 * by;
