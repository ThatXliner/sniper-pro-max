/** Red rock for Box Canyon: walls with a ledge along them, caves, a bridge and standing stones, all in the same bands of colour at the same heights. */
import { barrier } from "../../steelwork";
import { vertex, type Kit } from "../../kit";
import type { SurfaceId } from "../../surfaces";
import { instead, luck, seen, sizes, squeeze } from "../../parts/hand";
import { add, batch, clamp, cross, dot, hash, mix, noise, skin, smooth, sub, unit, type V2, type V3 } from "../../parts/mesh";

const BANDS: [number, V3][] = [[-4, [0.92, 0.68, 0.56]], [1.6, [1.12, 0.82, 0.66]], [3.4, [0.86, 0.59, 0.49]], [4.6, [1.30, 1.06, 0.89]], [5.3, [1.02, 0.72, 0.59]], [8.8, [0.80, 0.54, 0.46]], [9.9, [1.16, 0.86, 0.70]], [12.6, [1.42, 1.19, 1.01]], [13.5, [1.00, 0.70, 0.57]], [17.5, [0.82, 0.56, 0.47]], [18.8, [1.22, 0.93, 0.77]], [22, [1.00, 0.71, 0.59]], [27, [1.30, 1.07, 0.92]]];
/** The colour of the rock at a height. The bands dip and swell a little along the canyon, as laid-down sand does. */
export const strata = (p: V3): V3 => {
  const y = p[1] + 1.6 * (noise(p[0] / 26, p[2] / 26) - 0.5) + 0.35 * noise(p[0] / 3, p[2] / 3); let i = 0; while (i < BANDS.length - 1 && BANDS[i + 1]![0] < y) i++;
  const a = BANDS[i]!, b = BANDS[Math.min(BANDS.length - 1, i + 1)]!, t = b === a ? 0 : smooth(b[0] - 0.55, b[0], y), v = 0.84 + 0.32 * noise(p[0] / 2.1 + p[1] / 3, p[2] / 2.1); return [0, 1, 2].map((c) => mix(a[1][c]!, b[1][c]!, t) * v) as V3;
};
/** The same rock out of the weather: paler, or lamps in a cave turn the whole of it red. */
const pale = (p: V3): V3 => { const c = strata(p), g = Math.max(...c); return [g * 1.05, mix(c[1], g, 0.4) * 1.1, mix(c[2], g, 0.38) * 1.1]; };
const dusty = (p: V3): V3 => { const v = 0.94 + 0.14 * noise(p[0] / 4, p[2] / 4); return [1.02 * v, 0.8 * v, 0.66 * v]; };

interface Sheet { closed?: boolean; tint?: (p: V3) => V3; skip?: (p: V3) => boolean; crease?: number; /** where in the picture a corner is, for a face in row `qj` */ uv?: (i: number, j: number, qj: number) => V2; /** goes over the colour of what's drawn; the bake keeps the plain one */ wash?: (p: V3, c: V3) => V3; /** these faces are only for feet, bullets and the bake */ hidden?: (i: number, j: number, mid: V3) => boolean; /** the rows to draw, where all of them would be more than anybody can see */ rows?: readonly number[]; /** what's drawn, or only what's solid */ only?: "drawn" | "solid" }
/** A sheet that always shows the side `to` is on. */
function sheet(k: Kit, s: SurfaceId, P: V3[][], to: (i: number, j: number) => V3, o: Sheet = {}) {
  let sum = 0; const n = P.length, m = P[0]!.length, tint = o.tint ?? strata, corner = (i: number) => P[o.closed ? i % n : i]!, U = o.closed ? n : n - 1;
  for (let i = 0; i < n - 1; i += 1) for (let j = 0; j < m - 1; j += 1) { const a = P[i]![j]!, c = cross(sub(P[i + 1]![j + 1]!, a), sub(P[i]![j + 1]!, P[i + 1]![j]!)); sum += dot(c, unit(sub(to(i, j), a))); }
  const flip = sum < 0, mid = (i: number, j: number, j2: number): V3 => { const a = corner(i)[j]!, b = corner(i + 1)[j2]!; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]; };
  const left = o.skip && !o.rows && !o.only ? new Uint8Array(U * m) : null;
  // the same triangles `skin` would make solid, without the picture of them
  if (o.only !== "drawn") for (let i = 0; i < U; i++) for (let j = 0; j < m - 1; j++) {
    if (o.skip?.(mid(i, j, j + 1))) { if (left) left[i * m + j] = 1; continue; } const four = [corner(i)[j]!, corner(i + 1)[j]!, corner(i + 1)[j + 1]!, corner(i)[j + 1]!] as const, c0 = tint(four[0]);
    for (let h = 0; h < 2; h++) { const c = four[flip ? 2 + h : 1 + h]!, d = four[flip ? 1 + h : 2 + h]!, g = cross(sub(c, four[0]), sub(d, four[0])); if (Math.hypot(g[0], g[1], g[2]) >= 1e-7) k.tri(s, four[0], c, d, c0, true); }
  }
  if (o.only === "solid") return; const R = o.rows, Q = R ? P.map((row) => R.map((j) => row[j]!)) : P, row = (j: number) => (R ? R[j]! : j); let qj = 0;
  skin(k, s, Q, { flip, closed: o.closed, soup: false, crease: o.crease ?? 0.78, tint: (i, j) => { const p = Q[i % n]![j]!, c = tint(p); return o.wash ? o.wash(p, c) : c; }, uv: o.uv ? (i, j) => o.uv!(i, row(j), row(qj)) : undefined, skip: (i, j) => { qj = j; if (!o.skip && !o.hidden) return false; if (left) { if (left[i * m + j]) return true; if (!o.hidden) return false; } const c = mid(i, row(j), row(j + 1)); return (!left && !!o.skip?.(c)) || !!o.hidden?.(i, row(j), c); } });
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
/** So a wall doesn't show the same stones every few metres: each bed takes its own piece of the picture, some of them turned round, and slides along it by its own amount. A bed is `rows` rows of the wall, so where two meet is a line along the rock and never a cut up it. */
const beds = (P: V3[][], u: (i: number) => number, seed: number, rows = 3) => (i: number, j: number, qj: number): V2 => {
  const n = Math.floor((qj + seed) / rows), a = u(i), big = 0.6 + 0.24 * hash(n, seed), p = P[i % P.length]![j]!; return [((hash(n, seed + 4) > 0.5 ? -1 : 1) * a * 0.92 + 9 * noise(a / 26, n * 3.1 + seed)) * big + hash(seed, n) * 4.6, p[1] * big * 1.12 + 2 * noise(a / 12, n + seed) + hash(n + 2, seed) * 4.6];
};
/** Black water marks down from the rim, and beds that are a little lighter or darker than the next. */
const streaked = (p: V3, c: V3): V3 => { const a = Math.atan2(p[2], p[0]) * 55, t = smooth(0.52, 0.8, noise(a / 2.3 + 8, p[1] / 30)) * smooth(0.3, 0.65, noise(a / 21, 7)) * smooth(-2, 14, p[1]), q = 1 + 0.22 * (noise(a / 15, p[1] / 9) - 0.5); return [c[0] * q * (1 - 0.62 * t), c[1] * q * (1 - 0.56 * t), c[2] * q * (1 - 0.46 * t)]; };
const LOW = 9, UP = 15, SHOWN = [0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 14, 15];
/** The canyon wall, closed on itself: a face, a ledge, another face, and the rim. `mouths` says which bits to leave open, and `pokes` which come through the wall of a cave and aren't drawn. */
export function canyon(k: Kit, S: Station[], mouths: (p: V3) => boolean, pokes: (p: V3) => boolean, grey: (x: number, z: number) => number) {
  const at = (s: Station, o: number, y: number): V3 => [s.p[0] + s.n[0] * o, y, s.p[1] + s.n[1] * o], closed = <T>(x: T[]) => [...x, x[0]!], here = closed(S);
  // u jumps back to nothing where the loop closes, so the roughness is mixed across the join
  const end = S[S.length - 1]!.u, rough = (s: Station, y: number, seed: number) => { const a = knobs(s.u, y, seed), t = smooth(end - 12, end, s.u); return t ? mix(a, knobs(s.u - end, y, seed), t) : a; };
  const low = here.map((s) => Array.from({ length: LOW }, (_, j) => { const t = j / (LOW - 1), rise = Math.max(0, s.ledge - s.foot), y = mix(s.foot - 0.7, Math.max(s.foot - 0.5, s.ledge), t); return at(s, s.wide + (1 - t) * (0.5 + rise * 0.14) + rough(s, y, 4) * 0.75 * smooth(0, 3, rise) * smooth(0, 0.2, t) * (1 - smooth(0.8, 1, t)), y); }));
  // away from the ledge the lower wall and the shelf are under the ground: only the bake gets those
  const deep = here.map((s) => s.ledge < s.foot), buried = (i: number) => deep[i]! && deep[i + 1]!;
  const along = (i: number) => (i < S.length ? S[i]!.u : end); sheet(k, "cliff", low, (i) => at(here[i]!, 40, 6), { skip: mouths, uv: beds(low, along, 3), hidden: buried });
  const shelf = here.map((s, i) => [low[i]![LOW - 1]!, at(s, mix(s.wide, 0, 0.35), s.ledge + 0.03), at(s, mix(s.wide, 0, 0.7), s.ledge + 0.04), at(s, 0.1, s.ledge + 0.02)]); sheet(k, "grit", shelf, (i) => at(here[i]!, 1, 60), { tint: dusty, skip: mouths, hidden: buried, crease: 0.5, wash: (p, c) => { const t = grey(p[0], p[2]); return t ? [mix(c[0], 0.46, t), mix(c[1], 0.55, t), mix(c[2], 0.78, t)] : c; } });
  const top = here.map((s) => { const y0 = Math.max(s.ledge, s.foot - 0.7), rise = s.high - y0; return [...Array.from({ length: UP }, (_, j): V3 => { const t = j / (UP - 1), y = y0 + rise * t; return at(s, 0.1 + (j ? rough(s, y, 9) * smooth(0, 0.16, t) + 0.5 * smooth(0, 0.12, t) : 0) - t * rise * 0.12, y); }), ...Array.from({ length: 10 }, (_, j) => at(s, -rise * 0.12 - 2.8 * (j + 1), s.high + 0.6 * noise(s.u / 5, j)))]; });
  // the flat top behind the rim is for the bake: nobody ever gets to see it. High up, every other row does
  sheet(k, "cliff", top, (i) => at(here[i]!, 40, 9), { skip: mouths, crease: 0.7, uv: beds(top, along, 8), wash: streaked, rows: SHOWN, hidden: (_, __, p) => pokes(p) });
  // but it does keep the sun off everything under it, on the side the sun comes from: one long face for every two of the wall, just below the rim
  const ROW = 12, lid: [V3, V3][] = here.map((s, i) => { let back = Infinity, y = Infinity; for (let d = -2; d <= 2; d++) { const q = (i + d + S.length) % S.length, p = top[q]![ROW]!, r = S[q]!; back = Math.min(back, (p[0] - r.p[0]) * r.n[0] + (p[2] - r.p[1]) * r.n[1]); y = Math.min(y, p[1]); } return [at(s, back - 0.25, y), at(s, -s.high * 0.12 - 28, y)]; });
  const b = batch(k, "cliff"), face = (p: V3, q: V3, r: V3, t: V3) => { const n = b.pos.length / 3, up = (q[2] - p[2]) * (r[0] - p[0]) - (q[0] - p[0]) * (r[2] - p[2]) > 0; for (const c of [p, q, r, t]) { b.pos.push(...c); b.nor.push(0, 1, 0); b.uv.push(0, 0); b.col.push(0.5, 0.3, 0.2); } b.idx.push(...(up ? [n, n + 1, n + 2, n + 1, n + 3, n + 2] : [n, n + 2, n + 1, n + 1, n + 2, n + 3])); };
  for (let i = 0; i < S.length; i += 2) {
    if (S[i]!.n[0] > 0.2) continue; const [p, q] = lid[i]!, [r, t] = lid[Math.min(i + 2, S.length)]!, on = (a: V3, c: V3, e: number): V3 => [mix(a[0], c[0], e), mix(a[1], c[1], e), mix(a[2], c[2], e)];
    // the hole over the big cave stays open
    let from = 2, to = -1; for (let e = 0; e <= 40; e++) if ([0, 0.5, 1].some((w) => mouths(on(on(p, q, e / 40), on(r, t, e / 40), w)))) { from = Math.min(from, e / 40); to = e / 40; }
    if (to < 0) face(p, q, r, t); else { face(p, on(p, q, from), r, on(r, t, from)); face(on(p, q, to), q, on(r, t, to), t); }
  }
  // you can hook the rock but you can't get out over the rim
  barrier(k, () => skin(k, "cliff", here.map((s) => [at(s, 0.9 - (19 - s.ledge) * 0.05, 19), at(s, 0.4, 25), at(s, 0.4, 34)]), { crease: 0 }));
}

export interface Tube { path: V3[]; /** half its width, and how high, some way along from 0 to 1 */ r: (t: number) => number; h: (t: number) => number }
const SIDES = 14;
/** Whether something is in the air of a cave. `by` shrinks the cave first. */
export const within = (c: Tube, p: V3, by = 0) => { for (let i = 0; i < c.path.length - 1; i++) { const a = c.path[i]!; /* no cave is wider than this, and most of the rock is nowhere near one */ if (Math.abs(p[0] - a[0]) > 11 || Math.abs(p[2] - a[2]) > 11) continue; const b = c.path[i + 1]!, dx = b[0] - a[0], dz = b[2] - a[2], t = clamp(((p[0] - a[0]) * dx + (p[2] - a[2]) * dz) / (dx * dx + dz * dz || 1)), g = (i + t) / (c.path.length - 1), y = mix(a[1], b[1], t), r = c.r(g) - by, h = c.h(g) - by, v = (p[1] - y) / h; if (v > -0.12 && v < 1 && Math.hypot(p[0] - a[0] - dx * t, p[2] - a[2] - dz * t) < r * Math.sqrt(Math.max(0, 1 - Math.max(0, v) ** 2.4))) return true; } return false; };
/** A cave with a flat floor. `open` leaves holes in its walls, where others join, and `hidden` says which bits of wall only stick out of the rock round the way in. */
export function cave(k: Kit, c: Tube, open: (p: V3) => boolean, seed: number, hidden: (p: V3) => boolean) {
  const n = c.path.length, line = c.path.map((p, i) => { const a = c.path[Math.max(0, i - 1)]!, b = c.path[Math.min(n - 1, i + 1)]!, L = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; return { p, side: [(b[2] - a[2]) / L, 0, -(b[0] - a[0]) / L] as V3, t: i / (n - 1) }; });
  const walls = line.map(({ p, side, t }, i) => Array.from({ length: SIDES + 1 }, (_, j): V3 => { const a = (j / SIDES) * Math.PI, r = c.r(t), h = c.h(t), up = Math.sin(a), rough = (noise(i * 0.55 + seed, j * 0.8) - 0.5) * 0.9 + (noise(i * 0.21 + seed, j * 0.4 + 9) - 0.5) * 1.1, q = 1 + (rough / r) * smooth(0.05, 0.4, up); return add(add(p, side, Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.8 * r * q), [0, up ** 0.85 * h * q - 0.25 * (1 - up), 0]); }));
  // beds lie level along the walls and carry on over the roof to the crown. Measured along each row, so a bend doesn't squeeze the stones
  const run = walls.map(() => new Float32Array(SIDES + 1)); for (let i = 1; i < n; i++) for (let j = 0; j <= SIDES; j++) run[i]![j] = run[i - 1]![j]! + Math.hypot(walls[i]![j]![0] - walls[i - 1]![j]![0], walls[i]![j]![2] - walls[i - 1]![j]![2]);
  sheet(k, "cliff", walls, (i) => add(line[i]!.p, [0, 1.5, 0]), { uv: (i, j, qj) => { const row = walls[i]!, left = qj < SIDES / 2, e = left ? 1 : -1, from = left ? 3 : SIDES - 3, a = run[i]![j]!; let v = row[(from - j) * e >= 0 ? j : from]![1]; for (let q = from; (j - q) * e > 0; q += e) v += Math.hypot(...sub(row[q + e]!, row[q]!)); return [a * 0.92 + (left ? seed : seed + 17), v * 1.05 + 0.8 * noise(a / 9, seed)]; }, skip: open, tint: pale, hidden: (_, __, p) => hidden(p) });
  const floor = line.map(({ p, side, t }) => [-1.04, -0.5, 0, 0.5, 1.04].map((s) => add(p, side, s * c.r(t)))); sheet(k, "grit", floor, (i) => add(line[i]!.p, [0, 9, 0]), { tint: (p) => { const v = dusty(p); return [v[0], v[1] * 1.1, v[2] * 1.15]; } });
}
/** The rock round a hole, thick enough to hide where two skins meet. `dir` is the way through it. The far end of a fat one would come through the wall of the cave behind it, so that isn't drawn. */
export function collar(k: Kit, p: V3, dir: V2, r: number, h: number, fat = 1, seed = 1) {
  const L = Math.hypot(...dir), d: V3 = [dir[0] / L, 0, dir[1] / L], side: V3 = [d[2], 0, -d[0]], N = 26, M = 9;
  const P = Array.from({ length: N + 1 }, (_, i) => { const a = mix(-0.12, Math.PI + 0.12, i / N), c = Math.cos(a), s = Math.sin(a), out = unit([side[0] * c, s, side[2] * c]), m = add(add(p, side, Math.sign(c) * Math.abs(c) ** 0.8 * (r + fat * 0.35)), [0, Math.sign(s) * Math.abs(s) ** 0.85 * (h + fat * 0.35), 0]); return Array.from({ length: M + 1 }, (_, j): V3 => { const b = ((j % M) / M) * Math.PI * 2, q = fat * (0.55 + 0.75 * noise(i * 0.34 + seed, (j % M) * 0.7) + 0.25 * noise(i * 0.9 + seed, (j % M) * 1.3) + 0.6 * smooth(8, 0, Math.min(i, N - i))); return add(add(m, out, Math.cos(b) * q * 0.8), d, Math.sin(b) * q * 1.25); }); });
  const mids = P.map((r) => r.slice(0, M).reduce((s, q) => add(s, q, 1 / M), [0, 0, 0] as V3)); sheet(k, "cliff", P, (i, j) => add(P[i]![j]!, sub(P[i]![j]!, mids[i]!)), { hidden: (_, __, q) => fat > 1.2 && dot(sub(q, p), d) > 1.6 });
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
function stump(k: Kit, x: number, z: number, foot: number, top: number, r: number, seed = 1) {
  const N = 16, high = top - foot, prof: V2[] = [[1.55, -0.6], [1.2, high * 0.14], [0.86, high * 0.36], [0.74, high * 0.58], [0.66, high - 2.2], [0.8, high - 1.75], [1.06, high - 1.35], [1.1, high - 0.6], [1.0, high - 0.12], [0.9, high], [0.5, high + 0.02], [0.02, high + 0.03]];
  const P = Array.from({ length: N + 1 }, (_, i) => { const a = -((i % N) / N) * Math.PI * 2; return prof.map(([q, y], j): V3 => { const w = r * q * (j > 8 ? 1 : 1 + 0.22 * (noise((i % N) * 0.7 + seed, j * 0.8) - 0.5) + 0.12 * (hash(i % N, seed) - 0.5)); return [x + Math.cos(a) * w, foot + y, z + Math.sin(a) * w]; }); });
  sheet(k, "cliff", P, (i, j) => { const p = P[i]![j]!, h = p[1] - foot; return j > 8 ? add(p, [0, 9, 0]) : add(p, sub(p, [x, h + foot, z])); }, { tint: (p) => { const c = strata([x + (p[0] - x) * 0.4, p[1], z]), cap = smooth(high - 1.5, high - 1.2, p[1] - foot); return [0, 1, 2].map((i) => mix(c[i]!, [0.74, 0.5, 0.42][i]! * (0.9 + 0.2 * noise(p[0], p[2])), cap)) as V3; }, only: "solid" });
}
/** The same stone as it looks: rounder, its beds standing out by turns, and a cap that has lost some of its edge. */
export function hoodoo(k: Kit, x: number, z: number, foot: number, top: number, r: number, seed = 1) {
  stump(k, x, z, foot, top, r, seed); seen(k, (g) => {
    const N = 22, M = 14, high = top - foot, ring = (y: number) => { const prof: V2[] = [[1.55, -0.6], [1.2, high * 0.14], [0.86, high * 0.36], [0.74, high * 0.58], [0.66, high - 2.2], [0.8, high - 1.75], [1.06, high - 1.35], [1.1, high - 0.6], [1.0, high - 0.12]]; let i = 0; while (i < prof.length - 2 && prof[i + 1]![1] < y) i++; const a = prof[i]!, b = prof[i + 1]!; return mix(a[0], b[0], smooth(a[1], b[1], y)); };
    const Y = [0, 0.08, 0.18, 0.3, 0.42, 0.54, 0.66, 0.79].map((t) => mix(0.05, high - 2.1, t)).concat([high - 1.95, high - 1.62, high - 1.36, high - 0.75, high - 0.14, high - 0.005]), bed = (j: number) => (hash(j, seed) - 0.5) * 0.1;
    const P: V3[][] = Array.from({ length: N }, (_, i) => { const u = (i / N) * 16, a = -(i / N) * Math.PI * 2, rough = (y: number) => 0.2 * (noise(u * 0.7 + seed, y * 1.1) * smooth(0, 1.5, 16 - u) + noise(seed + 90, y * 1.1) * (1 - smooth(0, 1.5, 16 - u)) - 0.5); return [...Y.slice(0, M).map((y, j): V3 => { const w = r * (j === M - 1 ? 0.93 : ring(y)) * (1 + (j > 11 ? 0.35 : 1) * (rough(y) + bed(j)) + (j > 8 ? 0.05 * (hash(i % N, seed) - 0.5) : 0)); return [x + Math.cos(a) * w, foot + y, z + Math.sin(a) * w]; }), [x + Math.cos(a) * r * 0.45, top + 0.02, z + Math.sin(a) * r * 0.45], [x + Math.cos(a) * 0.02, top + 0.03, z + Math.sin(a) * 0.02]]; });
    const len = [0]; for (let j = 1; j < M; j++) len.push(len[j - 1]! + Math.hypot(P[0]![j]![1] - P[0]![j - 1]![1], (ring(Y[j]!) - ring(Y[j - 1]!)) * r)); const round = 4.6 * Math.max(1, Math.round((r * 5) / 4.6));
    sheet(g, "cliff", P, (i, j) => { const p = P[i]![j]!; return j > M - 2 ? add(p, [0, 9, 0]) : add(p, sub(p, [x, p[1], z])); }, { closed: true, crease: 0.45, uv: (i, j, qj) => (qj >= M - 1 ? [P[i % N]![j]![0], P[i % N]![j]![2]] : [(i / N) * round + seed, len[j]! + seed * 2]), tint: (p) => { const c = strata([x + (p[0] - x) * 0.4, p[1], z]), cap = smooth(high - 1.5, high - 1.2, p[1] - foot), up = smooth(high - 0.3, high - 0.1, p[1] - foot), v = 0.82 + 0.36 * noise(p[0] * 1.4, p[2] * 1.4 + p[1]); return [0, 1, 2].map((i) => mix(mix(c[i]!, [0.74, 0.5, 0.42][i]! * v, cap), [1.02, 0.76, 0.62][i]! * v, up * 0.75)) as V3; } });
  });
}
/** A boulder as `parts/ground` stands it, but weathered: its flat sides have lost their edges and dust lies on top. `was` puts down the plain one and returns nothing; its corners are where this one starts. `paint` is how much of it somebody has painted grey. */
export function worn(k: Kit, was: (k: Kit) => void, paint = 0) {
  const from = k.soup.pos.length; instead(k, () => was(k), (g) => {
    // `boulder` is 14 round and 8 up, two triangles each
    const S = k.soup.pos, U = 14, V = 8, G = (i: number, j: number): V3 => { const q = from + ((((i % U) + U) % U) * 16 + (j === V ? 15 : j * 2)) * 9 + (j === V ? 6 : 0); return [S[q]!, S[q + 1]!, S[q + 2]!]; }; if (S.length - from !== 224 * 9) throw new Error("a boulder has changed shape: see `worn`");
    const SAG = [0, 0, 0, 0, 0.015, 0.06, 0.03, 0.006], NU = 17, lo = G(0, 0)[1], tip = G(0, V), h = tip[1] - lo, c: V3 = [tip[0], lo + h * 0.4, tip[2]], l = luck([c[0], lo, c[2]], 5), seed = l(0, 90);
    // resampled round it through a curve instead of straight across, then a little of each neighbour, which is what takes the edges off
    const R = Array.from({ length: NU }, (_, i) => { const t = (i / NU) * U, a = Math.floor(t), f = t - a; return Array.from({ length: V + 1 }, (_, j): V3 => { const [p, q, r, s] = [G(a - 1, j), G(a, j), G(a + 1, j), G(a + 2, j)] as const; return [0, 1, 2].map((e) => q[e]! + 0.5 * f * (r[e]! - p[e]! + f * (2 * p[e]! - 5 * q[e]! + 4 * r[e]! - s[e]! + f * (3 * (q[e]! - r[e]!) + s[e]! - p[e]!)))) as V3; }); });
    const P = R.map((row, i) => row.map((q, j): V3 => { if (j === V) return q; const o = [row[Math.max(0, j - 1)]!, row[j + 1]!, R[(i + 1) % NU]![j]!, R[(i + NU - 1) % NU]![j]!], y = q[1], bed = 1.03 + (j < 6 ? 0.075 * (hash(Math.floor(y / (0.15 * h) + noise(i * 0.4, seed)), seed) - 0.5) : 0); return [0, 1, 2].map((e) => c[e]! + (mix(q[e]!, (o[0]![e]! + o[1]![e]! + o[2]![e]! + o[3]![e]!) / 4, 0.4) - c[e]!) * (e === 1 ? 1 : bed) - (e === 1 ? h * SAG[j]! : 0)) as V3; }));
    const len = [0]; for (let j = 1; j <= V; j++) len.push(len[j - 1]! + Math.hypot(...sub(P[0]![j]!, P[0]![j - 1]!))); const wide = Math.hypot(P[0]![2]![0] - c[0], P[0]![2]![2] - c[2]), round = 4.6 * Math.max(1, Math.round((wide * 5.6) / 4.6));
    sheet(g, "cliff", P, (i, j) => { const p = P[i % NU]![j]!; return add(p, sub(p, c)); }, { closed: true, crease: 0.6, uv: (i, j, qj) => { const p = P[i % NU]![j]!; return qj > V - 4 ? [p[0] + seed, p[2]] : [(i / NU) * round + seed, len[j]! * 1.2 + seed]; }, tint: (p) => { const y = (p[1] - lo) / h, v = 0.78 + 0.42 * noise(p[0] * 1.3 + seed, p[2] * 1.3 + p[1] * 2.2), up = smooth(0.62, 0.92, y), base: V3 = [0.94, 0.45, 0.31], t = up * (0.35 + 0.4 * noise(p[0] * 2 + 7, p[2] * 2)), b = [0, 1, 2].map((e) => mix(base[e]! * v * mix(0.62, 1, smooth(0.05, 0.4, y)), [1.1, 0.72, 0.52][e]!, t)) as V3, w = paint * smooth(0.35, 0.55, y + 0.35 * (noise(p[0] * 1.6 + seed, p[2] * 1.6) - 0.5)); return w ? (b.map((e, i2) => mix(e, [0.5, 0.58, 0.78][i2]! * v, w)) as V3) : b; } });
  });
}
/** Builds, then takes away what `gone` says of what was drawn: it gets the middle of a triangle and the way its first corner faces. */
export function without(k: Kit, make: () => void, gone: (x: number, y: number, z: number, up: number) => boolean) {
  const was = sizes(k); make();
  for (const [s, b] of k.batches) {
    const [v0, i0] = was.get(s) ?? [0, 0], { idx, pos, nor } = b; if (b.idx.length === i0) continue; let w = i0;
    for (let i = i0; i < idx.length; i += 3) { const p = idx[i]! * 3, q = idx[i + 1]! * 3, r = idx[i + 2]! * 3; if (gone((pos[p]! + pos[q]! + pos[r]!) / 3, (pos[p + 1]! + pos[q + 1]! + pos[r + 1]!) / 3, (pos[p + 2]! + pos[q + 2]! + pos[r + 2]!) / 3, nor[p + 1]!)) continue; for (let e = 0; e < 3; e++) idx[w++] = idx[i + e]!; }
    if (w === idx.length) continue; idx.length = w; if (!b.fade) squeeze(b, v0, i0);
  }
}
/** The loose stones `parts/ground` scatters, as pebbles the wind has been at instead of cut blocks. `was` puts those down. They sit in the ground, so they have no underside. */
export function pebbles(k: Kit, was: (k: Kit) => void) {
  const drawn = k.batches, plain: typeof drawn = new Map(); k.batches = plain; try { was(k); } finally { k.batches = drawn; }
  // `stones` makes each one from 96 corners
  const from = plain.get("cliff"), b = batch(k, "cliff"), N = 6, EACH = 96 * 3; if (!from) return; const S = from.pos;
  for (let q = 0; q < S.length; q += EACH) {
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; for (let i = q; i < q + EACH; i++) { const e = i % 3, v = S[i]!; if (v < lo[e]!) lo[e] = v; if (v > hi[e]!) hi[e] = v; }
    const x = (lo[0]! + hi[0]!) / 2, y = (lo[1]! + hi[1]!) / 2, z = (lo[2]! + hi[2]!) / 2, rx = (hi[0]! - x) * 0.94, ry = hi[1]! - y, rz = (hi[2]! - z) * 0.94, base = b.pos.length / 3, h0 = hash(x * 9, z * 9), c: V3 = [from.col[q]!, from.col[q + 1]!, from.col[q + 2]!];
    for (let j = 0; j < 2; j++) for (let i = 0; i < N; i++) { const a = ((i + h0) / N) * Math.PI * 2, w = (j ? 0.74 : 1.04) * (0.8 + 0.34 * hash(i + q, j)), u = Math.cos(a), v = Math.sin(a), f = j ? 0.62 : 0.86, px = x + u * rx * w, pz = z + v * rz * w, sh = j ? 1.06 : 0.72; vertex(b, px, y + ry * (j ? 0.42 + 0.3 * hash(i, q) : -0.75), pz, u * f, j ? 0.78 : 0.5, v * f, (px + pz * 0.3) / 3, (pz + (j ? 0.4 : 0) * ry) / 3, [c[0] * sh, c[1] * sh, c[2] * sh]); }
    vertex(b, x + rx * 0.2 * (h0 - 0.5), y + ry * 0.95, z, 0, 1, 0, (x + z * 0.3) / 3, z / 3, [c[0] * 1.15, c[1] * 1.15, c[2] * 1.15]);
    for (let i = 0; i < N; i++) { const n = (i + 1) % N, p = base + i, r = base + n; b.idx.push(p, p + N, r + N, p, r + N, r, p + N, base + 2 * N, r + N); }
  }
}
/** A shaft of daylight down into a cave. */
export function chimney(k: Kit, x: number, z: number, r: number, y0: number, y1: number) {
  const N = 14, P: V3[][] = Array.from({ length: N + 1 }, (_, i) => { const a = ((i % N) / N) * Math.PI * 2; return Array.from({ length: 7 }, (_, j): V3 => { const q = r * (0.85 + 0.45 * noise((i % N) * 0.6, j * 0.7)) + (j === 0 ? 0.8 : 0); return [x + Math.cos(a) * q, mix(y0, y1, j / 6), z + Math.sin(a) * q]; }); }), into = (g: Kit, Q: V3[][], only: "drawn" | "solid") => sheet(g, "cliff", Q, (i, j) => [x, Q[i]![j]![1] - (Q === P ? 0 : j < 2 ? 9 : 0), z], { only });
  // as it's drawn its foot turns out into the roof all the way round, so none of the roof hangs in the shaft
  into(k, P, "solid"); seen(k, (g) => into(g, P.map((row, i) => { const a = ((i % N) / N) * Math.PI * 2, lip = (q: number, y: number): V3 => [x + Math.cos(a) * q, y, z + Math.sin(a) * q], w = 0.5 * noise((i % N) * 0.9, 3); return [lip(r + 3.6, y0 + 0.95), lip(r + 1.7 + w, y0 + 0.35 + w), lip(r + 0.9 + w * 0.6, y0 + 0.2), ...row.slice(1)]; }), "drawn"));
}
/** A flat-topped mountain a long way off. Seen, never touched. */
export function mesa(k: Kit, x: number, z: number, r: number, high: number, seed: number) {
  const N = 44, prof: V2[] = [[1.7, -4], [1.35, 0.2], [1.18, 0.42], [1.06, 0.5], [1.02, 0.72], [0.98, 0.94], [0.93, 1], [0, 1.02]]; skin(k, "butte", Array.from({ length: N }, (_, i) => { const a = -(i / N) * Math.PI * 2, w = 0.7 + 0.5 * noise(Math.cos(a) * 1.6 + seed, Math.sin(a) * 1.6) + 0.14 * noise(i * 0.9, seed); return prof.map(([q, y]): V3 => [x + Math.cos(a) * r * q * w, y < 0 ? y : y * high * (0.94 + 0.1 * noise(i / 5, seed)), z + Math.sin(a) * r * q * w]); }), { closed: true, solid: false, soup: false, crease: 0.8, /* its far side */ skip: (i) => { const a = -((i + 0.5) / N) * Math.PI * 2; return (Math.cos(a) * x + Math.sin(a) * z) / Math.hypot(x, z) > 0.45; }, tint: (_, j) => (j < 3 ? [0.95, 0.6, 0.44] : j === 4 ? [1.15, 0.78, 0.6] : [0.9, 0.55, 0.42]) });
}
