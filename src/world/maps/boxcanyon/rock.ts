/** Red rock for Box Canyon: walls with a ledge along them, caves, a bridge and standing stones, all in the same bands of colour at the same heights. */
import { barrier } from "../../steelwork";
import type { Kit } from "../../kit";
import type { SurfaceId } from "../../surfaces";
import { add, clamp, cross, dot, hash, mix, noise, skin, smooth, sub, unit, type V2, type V3 } from "../../parts/mesh";

const BANDS: [number, V3][] = [[-4, [0.92, 0.68, 0.56]], [1.6, [1.12, 0.82, 0.66]], [3.4, [0.86, 0.59, 0.49]], [4.6, [1.30, 1.06, 0.89]], [5.3, [1.02, 0.72, 0.59]], [8.8, [0.80, 0.54, 0.46]], [9.9, [1.16, 0.86, 0.70]], [12.6, [1.42, 1.19, 1.01]], [13.5, [1.00, 0.70, 0.57]], [17.5, [0.82, 0.56, 0.47]], [18.8, [1.22, 0.93, 0.77]], [22, [1.00, 0.71, 0.59]], [27, [1.30, 1.07, 0.92]]];
/** The colour of the rock at a height. The bands dip and swell a little along the canyon, as laid-down sand does. */
export const strata = (p: V3): V3 => {
  const y = p[1] + 1.6 * (noise(p[0] / 26, p[2] / 26) - 0.5) + 0.35 * noise(p[0] / 3, p[2] / 3); let i = 0; while (i < BANDS.length - 1 && BANDS[i + 1]![0] < y) i++;
  const a = BANDS[i]!, b = BANDS[Math.min(BANDS.length - 1, i + 1)]!, t = b === a ? 0 : smooth(b[0] - 0.55, b[0], y), v = 0.84 + 0.32 * noise(p[0] / 2.1 + p[1] / 3, p[2] / 2.1); return [0, 1, 2].map((c) => mix(a[1][c]!, b[1][c]!, t) * v) as V3;
};
/** The same rock out of the weather: paler, or lamps in a cave turn the whole of it red. */
const pale = (p: V3): V3 => { const c = strata(p), g = Math.max(...c); return [g * 1.05, mix(c[1], g, 0.4) * 1.1, mix(c[2], g, 0.38) * 1.1]; };
const dusty = (p: V3): V3 => { const v = 0.94 + 0.14 * noise(p[0] / 4, p[2] / 4); return [1.02 * v, 0.8 * v, 0.66 * v]; };

/** A sheet that always shows the side `to` is on. */
function sheet(k: Kit, s: SurfaceId, P: V3[][], to: (i: number, j: number) => V3, o: { closed?: boolean; tint?: (p: V3) => V3; skip?: (p: V3) => boolean; crease?: number; big?: boolean } = {}) {
  let sum = 0; const n = P.length, m = P[0]!.length; for (let i = 0; i < n - 1; i += 1) for (let j = 0; j < m - 1; j += 1) { const c = cross(sub(P[i + 1]![j + 1]!, P[i]![j]!), sub(P[i]![j + 1]!, P[i + 1]![j]!)); sum += dot(c, unit(sub(to(i, j), P[i]![j]!))); }
  const mid = (i: number, j: number): V3 => { const a = P[i]![j]!, b = P[(i + 1) % n]![j + 1]!; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]; }, tint = o.tint ?? strata;
  skin(k, s, P, { flip: sum < 0, closed: o.closed, crease: o.crease ?? 0.78, tint: (i, j) => tint(P[i % n]![j]!), uv: o.big ? (i, j): V2 => [i * 0.78, P[i % n]![j]![1] * 0.62 + 2.2 * noise(i / 9, j / 5)] : undefined, skip: o.skip && ((i, j) => o.skip!(mid(i, j))) });
}
/** How far beds of rock stand out at a place on a wall. */
const knobs = (u: number, y: number, seed: number) => { const bed = Math.floor(y / 1.9 + noise(u / 11 + seed, 2) * 0.9); return (hash(bed, seed + 3) - 0.5) * 1.1 + (noise(u / 2.6 + seed, bed * 3.7) - 0.5) * 1.5 + (noise(u / 8 + seed, y / 6) - 0.5) * 2.6 + (noise(u * 0.9, y * 0.8 + seed) - 0.5) * 0.5; };

export interface Station { p: V2; /** into the canyon */ n: V2; u: number; ledge: number; wide: number; foot: number; high: number }
/** Works out where the wall stands. `loop` runs once round its foot, `ledge` gives a height for the shelf along it, or null. */
export function stations(loop: V2[], floor: (x: number, z: number) => number, shelf: (x: number, z: number) => { y: number; w: number }, high: (x: number, z: number) => number, gap = 1.35): Station[] {
  const at = (i: number) => loop[((i % loop.length) + loop.length) % loop.length]!, line: V2[] = [];
  loop.forEach((b, i) => { const [a, c, d] = [at(i - 1), at(i + 1), at(i + 2)], n = Math.max(1, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / gap)); for (let j = 0; j < n; j++) { const t = j / n, q = (p0: number, p1: number, p2: number, p3: number) => 0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3); line.push([q(a[0], b[0], c[0], d[0]), q(a[1], b[1], c[1], d[1])]); } });
  const area = line.reduce((s, p, i) => { const q = line[(i + 1) % line.length]!; return s + p[0] * q[1] - q[0] * p[1]; }, 0), sg = area > 0 ? 1 : -1; let u = 0;
  return line.map((p, i) => { const a = line[(i + line.length - 1) % line.length]!, b = line[(i + 1) % line.length]!, L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n: V2 = [(-(b[1] - a[1]) / L) * sg, ((b[0] - a[0]) / L) * sg], s = shelf(...p); u += L / 2; return { p, n, u, ledge: s.y, wide: s.w, foot: floor(p[0] + n[0] * (s.w + 1.5), p[1] + n[1] * (s.w + 1.5)), high: high(...p) }; });
}
const LOW = 9, UP = 15;
/** The canyon wall, closed on itself: a face, a ledge, another face, and the rim. `mouths` says which bits to leave open. */
export function canyon(k: Kit, S: Station[], mouths: (p: V3) => boolean) {
  const at = (s: Station, o: number, y: number): V3 => [s.p[0] + s.n[0] * o, y, s.p[1] + s.n[1] * o], closed = <T>(x: T[]) => [...x, x[0]!], here = closed(S);
  // u jumps back to nothing where the loop closes, so the roughness is mixed across the join
  const end = S[S.length - 1]!.u, rough = (s: Station, y: number, seed: number) => { const a = knobs(s.u, y, seed), t = smooth(end - 12, end, s.u); return t ? mix(a, knobs(s.u - end, y, seed), t) : a; };
  const low = here.map((s) => Array.from({ length: LOW }, (_, j) => { const t = j / (LOW - 1), rise = Math.max(0, s.ledge - s.foot), y = mix(s.foot - 0.7, Math.max(s.foot - 0.5, s.ledge), t); return at(s, s.wide + (1 - t) * (0.5 + rise * 0.14) + rough(s, y, 4) * 0.75 * smooth(0, 3, rise) * smooth(0, 0.2, t) * (1 - smooth(0.8, 1, t)), y); }));
  sheet(k, "cliff", low, (i) => at(here[i]!, 40, 6), { skip: mouths, big: true });
  const shelf = here.map((s, i) => [low[i]![LOW - 1]!, at(s, mix(s.wide, 0, 0.35), s.ledge + 0.03), at(s, mix(s.wide, 0, 0.7), s.ledge + 0.04), at(s, 0.1, s.ledge + 0.02)]); sheet(k, "grit", shelf, (i) => at(here[i]!, 1, 60), { tint: dusty, skip: mouths, crease: 0.5 });
  const top = here.map((s) => { const y0 = Math.max(s.ledge, s.foot - 0.7), rise = s.high - y0; return [...Array.from({ length: UP }, (_, j): V3 => { const t = j / (UP - 1), y = y0 + rise * t; return at(s, 0.1 + (j ? rough(s, y, 9) * smooth(0, 0.16, t) + 0.5 * smooth(0, 0.12, t) : 0) - t * rise * 0.12, y); }), ...Array.from({ length: 10 }, (_, j) => at(s, -rise * 0.12 - 2.8 * (j + 1), s.high + 0.6 * noise(s.u / 5, j)))]; });
  sheet(k, "cliff", top, (i) => at(here[i]!, 40, 9), { skip: mouths, crease: 0.7, big: true });
  // you can hook the rock but you can't get out over the rim
  barrier(k, () => skin(k, "cliff", here.map((s) => [at(s, 0.9 - (19 - s.ledge) * 0.05, 19), at(s, 0.4, 25), at(s, 0.4, 34)]), { crease: 0 }));
}

export interface Tube { path: V3[]; /** half its width, and how high, some way along from 0 to 1 */ r: (t: number) => number; h: (t: number) => number }
const SIDES = 14;
/** Whether something is in the air of a cave. `by` shrinks the cave first. */
export const within = (c: Tube, p: V3, by = 0) => { for (let i = 0; i < c.path.length - 1; i++) { const a = c.path[i]!, b = c.path[i + 1]!, dx = b[0] - a[0], dz = b[2] - a[2], t = clamp(((p[0] - a[0]) * dx + (p[2] - a[2]) * dz) / (dx * dx + dz * dz || 1)), g = (i + t) / (c.path.length - 1), y = mix(a[1], b[1], t), r = c.r(g) - by, h = c.h(g) - by, v = (p[1] - y) / h; if (v > -0.12 && v < 1 && Math.hypot(p[0] - a[0] - dx * t, p[2] - a[2] - dz * t) < r * Math.sqrt(Math.max(0, 1 - Math.max(0, v) ** 2.4))) return true; } return false; };
/** A cave with a flat floor. `open` leaves holes in its walls, where others join. */
export function cave(k: Kit, c: Tube, open: (p: V3) => boolean, seed: number) {
  const n = c.path.length, line = c.path.map((p, i) => { const a = c.path[Math.max(0, i - 1)]!, b = c.path[Math.min(n - 1, i + 1)]!, L = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; return { p, side: [(b[2] - a[2]) / L, 0, -(b[0] - a[0]) / L] as V3, t: i / (n - 1) }; });
  const walls = line.map(({ p, side, t }, i) => Array.from({ length: SIDES + 1 }, (_, j): V3 => { const a = (j / SIDES) * Math.PI, r = c.r(t), h = c.h(t), up = Math.sin(a), rough = (noise(i * 0.55 + seed, j * 0.8) - 0.5) * 0.9 + (noise(i * 0.21 + seed, j * 0.4 + 9) - 0.5) * 1.1, q = 1 + (rough / r) * smooth(0.05, 0.4, up); return add(add(p, side, Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.8 * r * q), [0, up ** 0.85 * h * q - 0.25 * (1 - up), 0]); }));
  sheet(k, "cliff", walls, (i) => add(line[i]!.p, [0, 1.5, 0]), { skip: open, tint: pale });
  const floor = line.map(({ p, side, t }) => [-1.04, -0.5, 0, 0.5, 1.04].map((s) => add(p, side, s * c.r(t)))); sheet(k, "grit", floor, (i) => add(line[i]!.p, [0, 9, 0]), { tint: (p) => { const v = dusty(p); return [v[0], v[1] * 1.1, v[2] * 1.15]; } });
}
/** The rock round a hole, thick enough to hide where two skins meet. `dir` is the way through it. */
export function collar(k: Kit, p: V3, dir: V2, r: number, h: number, fat = 1, seed = 1) {
  const L = Math.hypot(...dir), d: V3 = [dir[0] / L, 0, dir[1] / L], side: V3 = [d[2], 0, -d[0]], N = 26, M = 9;
  const P = Array.from({ length: N + 1 }, (_, i) => { const a = mix(-0.12, Math.PI + 0.12, i / N), c = Math.cos(a), s = Math.sin(a), out = unit([side[0] * c, s, side[2] * c]), m = add(add(p, side, Math.sign(c) * Math.abs(c) ** 0.8 * (r + fat * 0.35)), [0, Math.sign(s) * Math.abs(s) ** 0.85 * (h + fat * 0.35), 0]); return Array.from({ length: M + 1 }, (_, j): V3 => { const b = ((j % M) / M) * Math.PI * 2, q = fat * (0.55 + 0.75 * noise(i * 0.34 + seed, (j % M) * 0.7) + 0.25 * noise(i * 0.9 + seed, (j % M) * 1.3) + 0.6 * smooth(8, 0, Math.min(i, N - i))); return add(add(m, out, Math.cos(b) * q * 0.8), d, Math.sin(b) * q * 1.25); }); });
  const mids = P.map((r) => r.slice(0, M).reduce((s, q) => add(s, q, 1 / M), [0, 0, 0] as V3)); sheet(k, "cliff", P, (i, j) => add(P[i]![j]!, sub(P[i]![j]!, mids[i]!)));
}

/** A stone bridge the weather left, along x. `under` is the height of its underside, or null where it goes down into the ground. */
export function span(k: Kit, x0: number, x1: number, z: (x: number) => number, deck: (x: number) => number, half: number, under: (x: number) => number) {
  const n = Math.round((x1 - x0) / 0.95), T = 6, S = 9, P = Array.from({ length: n + 1 }, (_, i) => { const x = mix(x0, x1, i / n), y1 = deck(x), y0 = Math.min(under(x), y1 - 1.7), c = z(x), deep = y1 - y0, ring: V3[] = [];
    const flank = (sg: 1 | -1, t: number): V3 => { const y = mix(y1, y0, t), d = y1 - y; return [x, y, c + sg * (half + 0.5 * smooth(0, 0.2, t) + 0.024 * Math.max(0, d - 2) ** 1.7 - (deep < 6 ? 1.3 * t * t : 0) + knobs(x * 1.05 + sg * 40, y, 17) * 0.6 * smooth(0, 1.4, d))]; };
    for (let j = 0; j <= T; j++) { const v = mix(-1, 1, j / T); ring.push([x, y1 + (Math.abs(v) === 1 ? -0.12 : 0.06 * noise(x / 3, j)), c + v * half]); } for (let j = 1; j <= S; j++) ring.push(flank(1, j / S)); for (let j = S; j >= 1; j--) ring.push(flank(-1, j / S)); ring.push(ring[0]!); return ring; });
  const mids = P.map((r, i): V3 => { const x = mix(x0, x1, i / n), y1 = deck(x); return [x, y1 - Math.min(0.9, (y1 - under(x)) / 2), z(x)]; });
  sheet(k, "grit", P.map((r) => r.slice(0, T + 1)), (i, j) => add(P[i]![j]!, [0, 9, 0]), { tint: dusty, crease: 0.5 }); sheet(k, "cliff", P.map((r) => r.slice(T)), (i, j) => add(P[i]![j + T]!, sub(P[i]![j + T]!, mids[i]!)), { tint: (p) => { const top = smooth(-0.35, -0.05, p[1] - deck(p[0])), a = strata(p), b = dusty(p); return [0, 1, 2].map((c) => mix(a[c]!, b[c]! * 0.95, top)) as V3; } });
}
/** A fin of rock along x, taller than a head and too sharp to stand on, so whoever's up there has to pick a side. */
export function spine(k: Kit, x0: number, x1: number, z: number, y: number, high: number, seed: number) {
  const n = Math.round((x1 - x0) / 0.8), P = Array.from({ length: n + 1 }, (_, i) => { const x = mix(x0, x1, i / n), end = smooth(-0.4, 3, Math.min(x - x0, x1 - x)), h = mix(0.3, high * (0.9 + 0.4 * noise(x / 1.9, seed)), end), c = z + 0.5 * (noise(x / 5, seed + 4) - 0.5), w = mix(0.55, 0.78, end); const side = [[1.15, -0.3], [1, 0.2], [0.8, 0.45], [0.55, 0.72]].map(([q, t], j): V3 => [x, y + (t! < 0 ? t! : t! * h), q! * w + 0.22 * (noise(x / 1.3 + j * 5, seed + j) - 0.5)]); return [...side.map(([u, v, q]): V3 => [u, v, c + q]), [x, y + h, c] as V3, ...side.reverse().map(([u, v, q], j): V3 => [u, v, c - q - 0.1 * noise(x, j + seed)])]; });
  sheet(k, "cliff", P, (i, j) => { const p = P[i]![j]!; return add(p, [0, j === 4 ? 9 : 1, j < 4 ? 9 : j > 4 ? -9 : 0]); }, { crease: 0.6 });
}
/** A standing stone with a flat hat you can land on. */
export function hoodoo(k: Kit, x: number, z: number, foot: number, top: number, r: number, seed = 1) {
  const N = 16, high = top - foot, prof: V2[] = [[1.55, -0.6], [1.2, high * 0.14], [0.86, high * 0.36], [0.74, high * 0.58], [0.66, high - 2.2], [0.8, high - 1.75], [1.06, high - 1.35], [1.1, high - 0.6], [1.0, high - 0.12], [0.9, high], [0.5, high + 0.02], [0.02, high + 0.03]];
  const P = Array.from({ length: N + 1 }, (_, i) => { const a = -((i % N) / N) * Math.PI * 2; return prof.map(([q, y], j): V3 => { const w = r * q * (j > 8 ? 1 : 1 + 0.22 * (noise((i % N) * 0.7 + seed, j * 0.8) - 0.5) + 0.12 * (hash(i % N, seed) - 0.5)); return [x + Math.cos(a) * w, foot + y, z + Math.sin(a) * w]; }); });
  sheet(k, "cliff", P, (i, j) => { const p = P[i]![j]!, h = p[1] - foot; return j > 8 ? add(p, [0, 9, 0]) : add(p, sub(p, [x, h + foot, z])); }, { tint: (p) => { const c = strata([x + (p[0] - x) * 0.4, p[1], z]), cap = smooth(high - 1.5, high - 1.2, p[1] - foot); return [0, 1, 2].map((i) => mix(c[i]!, [0.74, 0.5, 0.42][i]! * (0.9 + 0.2 * noise(p[0], p[2])), cap)) as V3; } });
}
/** A shaft of daylight down into a cave. */
export function chimney(k: Kit, x: number, z: number, r: number, y0: number, y1: number) {
  const N = 14, P = Array.from({ length: N + 1 }, (_, i) => { const a = ((i % N) / N) * Math.PI * 2; return Array.from({ length: 7 }, (_, j): V3 => { const q = r * (0.85 + 0.45 * noise((i % N) * 0.6, j * 0.7)) + (j === 0 ? 0.8 : 0); return [x + Math.cos(a) * q, mix(y0, y1, j / 6), z + Math.sin(a) * q]; }); }); sheet(k, "cliff", P, (i, j) => [x, P[i]![j]![1], z]);
}
/** A flat-topped mountain a long way off. Seen, never touched. */
export function mesa(k: Kit, x: number, z: number, r: number, high: number, seed: number) {
  const N = 44, prof: V2[] = [[1.7, -4], [1.35, 0.2], [1.18, 0.42], [1.06, 0.5], [1.02, 0.72], [0.98, 0.94], [0.93, 1], [0, 1.02]]; skin(k, "butte", Array.from({ length: N }, (_, i) => { const a = -(i / N) * Math.PI * 2, w = 0.7 + 0.5 * noise(Math.cos(a) * 1.6 + seed, Math.sin(a) * 1.6) + 0.14 * noise(i * 0.9, seed); return prof.map(([q, y]): V3 => [x + Math.cos(a) * r * q * w, y < 0 ? y : y * high * (0.94 + 0.1 * noise(i / 5, seed)), z + Math.sin(a) * r * q * w]); }), { closed: true, solid: false, soup: false, crease: 0.8, tint: (_, j) => (j < 3 ? [0.95, 0.6, 0.44] : j === 4 ? [1.15, 0.78, 0.6] : [0.9, 0.55, 0.42]) });
}
