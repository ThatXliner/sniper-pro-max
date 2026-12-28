/** Curves for the rides: shells, pipes and tubs, with some weather on them. All of it is only drawn. */
import type { Kit } from "../../kit";
import type { SurfaceId } from "../../surfaces";
import { sizes, squeeze } from "../../parts/hand";
import { letters, textWidth } from "../../steelwork";
import { add, cross, mix, noise, rgb, skin, sub, unit, type V2, type V3 } from "../../parts/mesh";

export type Tone = (p: V3) => V3;
const TAU = Math.PI * 2;
/** A colour that has stood outside: blotched by the sun, and green and dark from `y0` up to `high` over it. */
export const aged = (hex: number, y0 = 0, high = 1, much = 0.6): Tone => { const c = rgb(hex); return ([x, y, z]) => { const sun = 0.8 + 0.34 * noise(x * 1.3 + z * 0.9 + 31, y * 1.4 + z * 0.6 + 7), damp = Math.max(0, 1 - (y - y0) / high) * much * (0.45 + 0.75 * noise(x * 2.6 + 11, z * 2.6 + y * 1.5)); return [c[0] * sun * (1 - 0.62 * damp), c[1] * sun * (1 - 0.42 * damp), c[2] * sun * (1 - 0.72 * damp)]; }; };
const tone = (t: number | Tone) => { if (typeof t !== "number") return t; const c = rgb(t); return () => c; };
const BARE = { solid: false, soup: false } as const;

/** A sheet through a grid of points, coloured by where they are. */
export function sheet(g: Kit, s: SurfaceId, P: V3[][], t: number | Tone, o: { closed?: boolean; crease?: number; flip?: boolean } = {}) { const f = tone(t); skin(g, s, P, { ...BARE, crease: 0.5, ...o, tint: (i, j) => f(P[i]![j]!) }); }
/** An outline of [radius, height] swept round `c` from angle `a` to `b`, which run from +x to +z. It faces outward where the outline climbs, and in where it falls. */
export function shell(g: Kit, s: SurfaceId, c: V3, line: readonly V2[], t: number | Tone, n: number, a = 0, b = TAU) { const full = b - a > TAU - 1e-6; sheet(g, s, Array.from({ length: full ? n : n + 1 }, (_, i) => { const q = b - ((b - a) * i) / n, x = Math.cos(q), z = Math.sin(q); return line.map(([r, y]): V3 => [c[0] + x * r, c[1] + y, c[2] + z * r]); }), t, { closed: full }); }
/** The same bend through a few points, with `n` pieces between each two. */
export const curve = (P: readonly V3[], n = 2): V3[] => { const out: V3[] = []; for (let i = 0; i + 1 < P.length; i++) { const [a, b, c, d] = [P[Math.max(0, i - 1)]!, P[i]!, P[i + 1]!, P[Math.min(P.length - 1, i + 2)]!]; for (let j = 0; j < n; j++) { const t = j / n; out.push([0, 1, 2].map((e) => 0.5 * (2 * b[e]! + (c[e]! - a[e]!) * t + (2 * a[e]! - 5 * b[e]! + 4 * c[e]! - d[e]!) * t * t + (3 * b[e]! - a[e]! - 3 * c[e]! + d[e]!) * t ** 3)) as V3); } } out.push(P.at(-1)!); return out; };
/** A pipe along points that all lie in one plane, with `side` square to it. `flat` makes it wider than it's deep. */
export function pipe(g: Kit, s: SurfaceId, pts: V3[], side: V3, r: number | ((t: number) => number), t: number | Tone, o: { seg?: number; loop?: boolean; flat?: number; cap?: boolean } = {}) {
  const n = pts.length, N = o.seg ?? 6, ring = (i: number) => { const p = pts[i % n]!, d = unit(sub(o.loop ? pts[(i + 1) % n]! : pts[Math.min(n - 1, i + 1)]!, o.loop ? pts[(i + n - 1) % n]! : pts[Math.max(0, i - 1)]!)), f = unit(cross(d, side)), q = typeof r === "number" ? r : r(i / (n - 1)); return Array.from({ length: N }, (_, j): V3 => { const a = (j / N) * TAU; return add(add(p, side, Math.cos(a) * q * (o.flat ?? 1)), f, Math.sin(a) * q); }); };
  const R = Array.from({ length: o.loop ? n + 1 : n }, (_, i) => ring(i)); sheet(g, s, Array.from({ length: N }, (_, j) => R.map((q) => q[j]!)), t, { closed: true, crease: -0.2 });
  if (o.cap) for (const [q, p, e] of [[R[0]!, pts[0]!, -1], [R.at(-1)!, pts[n - 1]!, 1]] as const) { const d = unit(e < 0 ? sub(pts[0]!, pts[1]!) : sub(p, pts[n - 2]!)), f = e < 0 ? [...q].reverse() : q; g.poly(s, f, d, f.map((v): V2 => [v[0], v[1]]), tintOf(t, p), false, false); }
}
const tintOf = (t: number | Tone, _p: V3) => (typeof t === "number" ? t : 0xb8b0a4);
/** A bent bar in the shape of a ring, facing along `way`. */
export function wheel(g: Kit, s: SurfaceId, c: V3, way: V3, r: number, thick: number, t: number, n = 14, seg = 5) { const e = unit(Math.abs(way[1]) > 0.98 ? [1, 0, 0] : cross([0, 1, 0], way)), f = cross(way, e); pipe(g, s, Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU; return add(add(c, e, Math.cos(a) * r), f, Math.sin(a) * r); }), way, thick, t, { seg, loop: true }); }
/** A flat round plate facing along `way`. */
export function disc(g: Kit, s: SurfaceId, c: V3, way: V3, r: number, t: number, n = 14) { const e = unit(Math.abs(way[1]) > 0.98 ? [1, 0, 0] : cross([0, 1, 0], way)), f = cross(way, e), P = Array.from({ length: n }, (_, i): V3 => { const a = (i / n) * TAU; return add(add(c, e, Math.cos(a) * r), f, Math.sin(a) * r); }); g.poly(s, P, way, P.map((_, i): V2 => { const a = (i / n) * TAU; return [Math.cos(a) * r, Math.sin(a) * r]; }), t, false, false); }
/** A flat shape: `pts` are [right, up] from `at`, counter-clockwise as you read it. */
export function flat(g: Kit, s: SurfaceId, at: V3, right: V3, up: V3, pts: readonly V2[], t: number, out = 0) { const n = cross(right, up); g.poly(s, pts.map(([a, b]) => add(add(add(at, right, a), up, b), n, out)), n, pts as V2[], t, false, false); }
/** Words painted round something round, from the outside. `a` is the angle in the middle of them. */
export function wrapped(g: Kit, text: string, c: V3, r: (y: number) => number, a: number, y: number, size: number, t: number, s: SurfaceId = "limewash") {
  const w = textWidth(text, size); const cut = (q: V2[]): V2[][] => { if (q.length !== 4) return [q]; const n = Math.max(1, Math.round(Math.hypot(q[1]![0] - q[0]![0], q[1]![1] - q[0]![1]) / 0.09)), at = (a: V2, b: V2, t: number): V2 => [mix(a[0], b[0], t), mix(a[1], b[1], t)]; return Array.from({ length: n }, (_, i) => [at(q[0]!, q[1]!, i / n), at(q[0]!, q[1]!, (i + 1) / n), at(q[3]!, q[2]!, (i + 1) / n), at(q[3]!, q[2]!, i / n)]); }; for (const q of letters(text, -w / 2, y, size, 0.15).flatMap(cut)) { const m = q.reduce((v, p) => v + p[0], 0) / q.length, R = r(y + size / 2) + 0.014, A = a - m / R; g.poly(s, q.map(([u, v]): V3 => { const b = a - u / R, k = r(v) + 0.014; return [c[0] + Math.cos(b) * k, c[1] + v, c[2] + Math.sin(b) * k]; }), [Math.cos(A), 0, Math.sin(A)], q, t, false, false); }
}
/** Words on a flat face, `at` their middle, `right` the way they read. */
export function words(g: Kit, text: string, at: V3, right: V3, size: number, t: number, o: { up?: V3; weight?: number; s?: SurfaceId } = {}) { const up = o.up ?? [0, 1, 0], w = textWidth(text, size); for (const q of letters(text, -w / 2, -size / 2, size, o.weight ?? 0.14)) flat(g, o.s ?? "limewash", at, right, up, q, t); }

export interface Tub { hw: number; z0: number; z1: number; /** corner radius, seen from above */ r: number; y0: number; /** how high the edge stands along it */ top: (z: number) => number; /** in front of this it's a bonnet, behind it's open */ dash: number; crown: number; floor: number; body: Tone; trim: number; inside: number }
/** The body of a small car for a child of any age: one skin from the sill over the edge, across the bonnet, and down into the seat. 300 triangles. */
export function tub(g: Kit, s: SurfaceId, o: Tub) {
  const at: { p: V2; n: V2 }[] = [], per = 4, corner = (x: number, z: number, from: number) => { for (let i = 0; i <= per; i++) { const a = from - (i / per) * (Math.PI / 2), n: V2 = [Math.cos(a), Math.sin(a)]; at.push({ p: [x + n[0] * o.r, z + n[1] * o.r], n }); } }, hi = o.z1 - o.r, lo = o.z0 + o.r, stops = [...(hi - o.dash > 0.25 ? [(hi + o.dash) / 2] : []), o.dash + 0.004, o.dash - 0.004, mix(o.dash, lo, 0.25), mix(o.dash, lo, 0.5), mix(o.dash, lo, 0.75)], side = (e: number) => { for (const z of e > 0 ? stops : [...stops].reverse()) at.push({ p: [e * o.hw, z], n: [e, 0] }); };
  corner(o.hw - o.r, o.z1 - o.r, Math.PI / 2); side(1); corner(o.hw - o.r, o.z0 + o.r, 0); corner(-o.hw + o.r, o.z0 + o.r, -Math.PI / 2); side(-1); corner(-o.hw + o.r, o.z1 - o.r, Math.PI);
  const peak = mix(o.dash, o.z1, 0.42), rows = at.map(({ p, n }): V3[] => {
    const nose: V3 = [0, o.crown, Math.min(peak, p[1])], well: V3 = [0, o.floor, Math.max(o.z0 + 0.12, p[1])];
    const t = o.top(p[1]), q = (off: number, y: number): V3 => [p[0] - n[0] * off, y, p[1] - n[1] * off], edge = q(0.09, t - 0.02), front = p[1] > o.dash;
    return [q(0.07, o.y0), q(0.005, o.y0 + 0.1), q(0, mix(o.y0, t, 0.6)), q(0.012, t - 0.05), q(0.045, t), edge, front ? [mix(edge[0], nose[0], 0.5), mix(edge[1], nose[1], 0.8), mix(edge[2], nose[2], 0.5)] : q(0.12, o.floor), front ? nose : well];
  }), trim = rgb(o.trim), inside = rgb(o.inside);
  const cut = (a: number, b: number, tint: (i: number, j: number) => V3) => skin(g, s, rows.map((r) => r.slice(a, b + 1)), { ...BARE, closed: true, crease: 0.45, tint }), body = (i: number, j: number) => o.body(rows[i]![j]!);
  cut(0, 3, body); cut(3, 5, () => trim); const front = (i: number) => at[i % at.length]!.p[1] > o.dash && at[(i + 1) % at.length]!.p[1] > o.dash; cut(5, 7, (i, j) => (front(i) ? body(i, j + 5) : inside));
}

/** Says a face can go, by its surface, its middle, the way it points, its longest edge and its place in the list. */
export type Gone = (s: SurfaceId, x: number, y: number, z: number, nx: number, ny: number, nz: number, long: number, i: number) => boolean;
const marks = new WeakMap<Kit, Map<SurfaceId, [from: number, to: number, gone: Gone][]>>();
/** Builds something that has sides nobody can get to see. `spare` takes them away. */
export function hides<T>(k: Kit, make: () => T, gone: Gone): T {
  const was = sizes(k), made = make(), all = marks.get(k); if (!all) return made;
  for (const [s, b] of k.batches) { const i0 = was.get(s)?.[1] ?? 0; if (b.idx.length > i0) { const l = all.get(s); if (l) l.push([i0, b.idx.length, gone]); else all.set(s, [[i0, b.idx.length, gone]]); } }
  return made;
}
/** Surfaces drawn from both sides. */
const THIN = new Set<SurfaceId>(["leaves", "cloth", "glass", "water"]);
/** Builds a whole map, then goes over it once and leaves out what `gone` and every `hides` in it say nobody can see, and what turns its back on the whole `yard` people are kept in: x, height and z. The bake and the bullets keep it. */
export function spare(k: Kit, make: () => void, yard: V3, gone: Gone) {
  const all = new Map<SurfaceId, [number, number, Gone][]>(); marks.set(k, all); make(); marks.delete(k);
  for (const [s, b] of k.batches) {
    if (b.fade) continue; const { idx, nor, pos } = b, n = idx.length, thin = THIN.has(s), l = all.get(s) ?? []; let w = 0, m = 0;
    for (let i = 0; i < n; i += 3) {
      const a = idx[i]!, c = idx[i + 1]!, d = idx[i + 2]!, A = a * 3, C = c * 3, D = d * 3, ax = pos[A]!, ay = pos[A + 1]!, az = pos[A + 2]!, cx = pos[C]!, cy = pos[C + 1]!, cz = pos[C + 2]!, dx = pos[D]!, dy = pos[D + 1]!, dz = pos[D + 2]!, x = (ax + cx + dx) / 3, y = (ay + cy + dy) / 3, z = (az + cz + dz) / 3, nx = nor[A]!, ny = nor[A + 1]!, nz = nor[A + 2]!;
      while (m < l.length && i >= l[m]![1]) m++;
      const ux = cx - ax, uy = cy - ay, uz = cz - az, vx = dx - ax, vy = dy - ay, vz = dz - az, fx = uy * vz - uz * vy, fy = uz * vx - ux * vz, fz = ux * vy - uy * vx;
      if ((!thin && Math.abs(fx) * yard[0] + Math.max(0, fy) * yard[1] + Math.abs(fz) * yard[2] <= fx * ax + fy * ay + fz * az) || gone(s, x, y, z, nx, ny, nz, 0, i) || (m < l.length && i >= l[m]![0] && l[m]![2](s, x, y, z, nx, ny, nz, Math.sqrt(Math.max((ax - cx) ** 2 + (ay - cy) ** 2 + (az - cz) ** 2, (cx - dx) ** 2 + (cy - dy) ** 2 + (cz - dz) ** 2, (ax - dx) ** 2 + (ay - dy) ** 2 + (az - dz) ** 2)), i))) continue;
      idx[w] = a; idx[w + 1] = c; idx[w + 2] = d; w += 3;
    }
    if (w < n) { idx.length = w; squeeze(b, 0, 0); }
  }
}
/** Which edges of the planks in a fence lean shut against the next plank, all the way up. The others let you see past, so they stay. Planks stand along the edge of a yard `W` by `L`. */
export function butted(k: Kit, from: number, W: number, L: number): Set<number> {
  const b = k.batches.get("wood")!, { idx, pos, nor } = b, sides: { i: number; low: number; high: number }[][] = Array.from({ length: 8 }, () => []), shut = new Set<number>();
  for (let i = from; i < idx.length; i += 3) {
    const a = idx[i]! * 3, end = L - Math.abs(pos[a + 2]!) < W - Math.abs(pos[a]!), n = end ? nor[a]! : nor[a + 2]!, off = [0, 1, 2].map((j) => pos[idx[i + j]! * 3 + (end ? 2 : 0)]!); if (Math.abs(n) < 0.9 || Math.max(...off) - Math.min(...off) > 0.035) continue; // the posts are thicker
    let lo = a, hi = a; for (const j of [1, 2]) { const v = idx[i + j]! * 3; if (pos[v + 1]! < pos[lo + 1]!) lo = v; if (pos[v + 1]! > pos[hi + 1]!) hi = v; } if (pos[hi + 1]! - pos[lo + 1]! < 2) continue;
    const q = end ? 0 : 2; sides[(end ? 0 : 4) + (pos[a + (end ? 2 : 0)]! > 0 ? 2 : 0) + (n > 0 ? 1 : 0)]!.push({ i, low: pos[lo + q]!, high: pos[hi + q]! });
  }
  for (let w = 0; w < 8; w += 2) { const [left, right] = [sides[w]!, sides[w + 1]!].map((l) => l.sort((a, b) => a.low - b.low)) as [typeof sides[0], typeof sides[0]]; let at = 0; for (const r of right) { while (at < left.length && left[at]!.low < r.low - 0.05) at++; for (let j = at; j < left.length && left[j]!.low < r.low + 0.004; j++) if (left[j]!.high < r.high + 0.012) { shut.add(r.i); shut.add(left[j]!.i); } } }
  return shut;
}
