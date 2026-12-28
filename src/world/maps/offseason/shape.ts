/** Curves for the rides: shells, pipes and tubs, with some weather on them. All of it is only drawn. */
import { type Kit, vertex } from "../../kit";
import { type SurfaceId, surfaceOf } from "../../surfaces";
import { squeeze } from "../../parts/hand";
import { letters, textWidth } from "../../steelwork";
import { add, batch, cross, mix, noise, rgb, skin, sub, unit, type V2, type V3 } from "../../parts/mesh";

export type Tone = (p: V3) => V3;
const TAU = Math.PI * 2;
/** A colour that has stood outside: blotched by the sun, and green and dark from `y0` up to `high` over it. */
export const aged = (hex: number, y0 = 0, high = 1, much = 0.6): Tone => { const c = rgb(hex); return ([x, y, z]) => { const sun = 0.8 + 0.34 * noise(x * 1.3 + z * 0.9 + 31, y * 1.4 + z * 0.6 + 7), damp = Math.max(0, 1 - (y - y0) / high) * much * (0.45 + 0.75 * noise(x * 2.6 + 11, z * 2.6 + y * 1.5)); return [c[0] * sun * (1 - 0.62 * damp), c[1] * sun * (1 - 0.42 * damp), c[2] * sun * (1 - 0.72 * damp)]; }; };
const tone = (t: number | Tone) => { if (typeof t !== "number") return t; const c = rgb(t); return () => c; };
const BARE = { solid: false, soup: false } as const;

/** A sheet through a grid of points, coloured by where they are: what `skin` draws, but faces that lie smooth share their corners, so there's a quarter as much to work out and to load. */
export function sheet(g: Kit, s: SurfaceId, P: V3[][], t: number | Tone, o: { closed?: boolean; crease?: number; flip?: boolean } = {}) {
  const n = P.length, m = P[0]!.length, U = o.closed ? n : n - 1, V = m - 1, b = batch(g, s), tile = surfaceOf(s).tile, crease = o.crease ?? 0.5, sg = o.flip ? -1 : 1, f = tone(t), N = new Float64Array(U * V * 3), at = (i: number, j: number) => P[i === n ? 0 : i]![j]!;
  for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) { const p = at(i, j), q = at(i + 1, j), r = at(i + 1, j + 1), e = at(i, j + 1), ax = r[0] - p[0], ay = r[1] - p[1], az = r[2] - p[2], bx = e[0] - q[0], by = e[1] - q[1], bz = e[2] - q[2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = Math.sqrt(x * x + y * y + z * z), k = (i * V + j) * 3; if (l > 1e-9) { N[k] = x / l; N[k + 1] = y / l; N[k + 2] = z / l; } }
  const far = (a: V3, c: V3) => Math.sqrt((a[0] - c[0]) ** 2 + (a[1] - c[1]) ** 2 + (a[2] - c[2]) ** 2), lu = [0], lv = [0], mid = m >> 1, half = n >> 1;
  for (let i = 1; i <= U; i++) lu.push(lu[i - 1]! + Math.max(far(at(i, 0), at(i - 1, 0)), far(at(i, mid), at(i - 1, mid)), far(at(i, V), at(i - 1, V)))); for (let j = 1; j < m; j++) lv.push(lv[j - 1]! + Math.max(far(at(0, j), at(0, j - 1)), far(at(half, j), at(half, j - 1))));
  const made = new Int32Array((U + 1) * m).fill(-1), T: V3[] = new Array(n * m);
  /** The corner at a,c as face `k` sees it: with the faces round it that lie smooth with this one. */
  const put = (a: number, c: number, k: number): number => {
    const w = a * m + c; if (made[w]! >= 0) return made[w]!; let x = 0, y = 0, z = 0, all = true;
    for (let dc = c - 1; dc <= c; dc++) for (let da = a - 1; da <= a; da++) { if (dc < 0 || dc >= V) continue; const i = o.closed ? (da + U) % U : da; if (i < 0 || i >= U) continue; const q = (i * V + dc) * 3; if (N[q]! * N[k]! + N[q + 1]! * N[k + 1]! + N[q + 2]! * N[k + 2]! > crease) { x += N[q]!; y += N[q + 1]!; z += N[q + 2]!; } else all = false; }
    const l = Math.sqrt(x * x + y * y + z * z) || 1, p = at(a, c), e = (a === n ? 0 : a) * m + c, v = b.pos.length / 3; vertex(b, p[0], p[1], p[2], (x / l) * sg, (y / l) * sg, (z / l) * sg, lu[a]! / tile, lv[c]! / tile, (T[e] ??= f(p))); if (all) made[w] = v; return v;
  };
  for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) {
    const k = (i * V + j) * 3, q = [put(i, j, k), put(i + 1, j, k), put(i + 1, j + 1, k), put(i, j + 1, k)] as const;
    for (let h = 1; h < 3; h++) { const p = at(i, j), r = at(i + 1, j + (h - 1)), e = at(i + (h === 1 ? 1 : 0), j + 1); if (Math.hypot((r[1] - p[1]) * (e[2] - p[2]) - (r[2] - p[2]) * (e[1] - p[1]), (r[2] - p[2]) * (e[0] - p[0]) - (r[0] - p[0]) * (e[2] - p[2]), (r[0] - p[0]) * (e[1] - p[1]) - (r[1] - p[1]) * (e[0] - p[0])) < 1e-7) continue; if (o.flip) b.idx.push(q[0], q[h + 1]!, q[h]!); else b.idx.push(q[h]!, q[h + 1]!, q[0]); }
  }
}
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
/** An outline the right way round, from a corner that sees all the others: shapes are filled as a fan from the first. */
function fan(q: readonly V2[]): readonly V2[] {
  const n = q.length; let area = 0; for (let i = 0; i < n; i++) { const a = q[i]!, b = q[(i + 1) % n]!; area += a[0] * b[1] - a[1] * b[0]; } const p = area < 0 ? [...q].reverse() : q;
  for (let s = 0; s < n; s++) { const o = p[s]!; let ok = true; for (let i = 1; ok && i < n - 1; i++) { const a = p[(s + i) % n]!, b = p[(s + i + 1) % n]!; ok = (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]) > -1e-9; } if (ok) return s ? [...p.slice(s), ...p.slice(0, s)] : p; } return p;
}
/** A flat shape: `pts` are [right, up] from `at`. */
export function flat(g: Kit, s: SurfaceId, at: V3, right: V3, up: V3, q: readonly V2[], t: number, out = 0) { const n = cross(right, up), pts = fan(q); g.poly(s, pts.map(([a, b]) => add(add(add(at, right, a), up, b), n, out)), n, pts as V2[], t, false, false); }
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
  }), inside = rgb(o.inside);
  const cut = (a: number, b: number, tint: (i: number, j: number) => V3) => skin(g, s, rows.map((r) => r.slice(a, b + 1)), { ...BARE, closed: true, crease: 0.45, tint }), body = (i: number, j: number) => o.body(rows[i]![j]!);
  const plain = (a: number, b: number, t: number | Tone) => sheet(g, s, rows.map((r) => r.slice(a, b + 1)), t, { closed: true, crease: 0.45 }); plain(0, 3, o.body); plain(3, 5, o.trim); const front = (i: number) => at[i % at.length]!.p[1] > o.dash && at[(i + 1) % at.length]!.p[1] > o.dash; cut(5, 7, (i, j) => (front(i) ? body(i, j + 5) : inside));
}

/** Says a face can go, by its surface, its middle, the way it points and its longest edge. */
export type Gone = (s: SurfaceId, x: number, y: number, z: number, nx: number, ny: number, nz: number, long: number) => boolean;
/** Builds something that has sides nobody can get to see, and leaves those out. The bake and the bullets keep them. Only faces of `of` are looked at. */
export function hides<T>(k: Kit, of: readonly SurfaceId[], make: () => T, gone: Gone): T {
  const was = of.map((s) => { const b = k.batches.get(s); return b ? [b.pos.length / 3, b.idx.length] as const : [0, 0] as const; }), made = make();
  for (const [h, s] of of.entries()) {
    const b = k.batches.get(s); if (!b) continue; const [v0, i0] = was[h]!, { idx, nor, pos, fade } = b, n = idx.length; let w = i0; if (n === i0 || fade) continue;
    for (let i = i0; i < n; i += 3) {
      const a = idx[i]!, c = idx[i + 1]!, d = idx[i + 2]!, A = a * 3, C = c * 3, D = d * 3, ax = pos[A]!, ay = pos[A + 1]!, az = pos[A + 2]!, cx = pos[C]!, cy = pos[C + 1]!, cz = pos[C + 2]!, dx = pos[D]!, dy = pos[D + 1]!, dz = pos[D + 2]!;
      const long = Math.sqrt(Math.max((ax - cx) ** 2 + (ay - cy) ** 2 + (az - cz) ** 2, (cx - dx) ** 2 + (cy - dy) ** 2 + (cz - dz) ** 2, (ax - dx) ** 2 + (ay - dy) ** 2 + (az - dz) ** 2));
      if (gone(s, (ax + cx + dx) / 3, (ay + cy + dy) / 3, (az + cz + dz) / 3, nor[A]!, nor[A + 1]!, nor[A + 2]!, long)) continue;
      idx[w] = a; idx[w + 1] = c; idx[w + 2] = d; w += 3;
    }
    if (w < n) { idx.length = w; squeeze(b, v0, i0); }
  }
  return made;
}
/** Leaves out the undersides of all that stands on the ground, once a map is built. Not on `keep`: letters are read back by their place in the list. */
export function grounded(k: Kit, keep: readonly SurfaceId[]) {
  for (const [s, { idx, pos, nor, fade }] of k.batches) { if (fade || keep.includes(s)) continue; let w = 0; for (let i = 0; i < idx.length; i += 3) { const a = idx[i]!; if (nor[a * 3 + 1]! < -0.9 && pos[a * 3 + 1]! < 0.12) continue; if (w !== i) { idx[w] = a; idx[w + 1] = idx[i + 1]!; idx[w + 2] = idx[i + 2]!; } w += 3; } idx.length = w; }
}
