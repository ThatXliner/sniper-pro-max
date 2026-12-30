import { vertex, type Kit } from "../../kit";
import { beam, paint, solid, type Face, type V2, type V3, on, spot } from "../../parts/forms";
import { billows, lathe, luck, near, seen, turned, type Luck } from "../../parts/hand";
import { loose } from "../../parts/loose";
import { batch, clamp, limb, loft, mix, noise, rgb, smooth, unit, cross } from "../../parts/mesh";
import { MARKS, MARK_SHEET } from "../../marks";
import { surfaceAlbedo } from "../../surfaces";
import { place } from "../../parts/plan";
import { felt, instead, slat } from "./lean";

const SNOW = paint("snow"), TILE = 3.6, TAU = Math.PI * 2;
/** Moves a spot back to where snow can lie, off the far side of a wall. */
export type Within = (x: number, z: number) => V2;
/** Keeps it inside a rectangle. */
export const inside = (x0: number, x1: number, z0: number, z1: number): Within => (x, z) => [clamp(x, x0, x1), clamp(z, z0, z1)];

/**
 * Snow through a grid of points, seen from above. The scan is laid on by the compass, so one heap runs on into the next.
 */
export function sheet(g: Kit, P: readonly (readonly V3[])[], tint = 0xffffff) {
  const b = batch(g, "snow"), base = b.pos.length / 3, n = P.length, m = P[0]!.length, c = rgb(tint);
  const at = (i: number, j: number) => P[clamp(i, 0, n - 1)]![clamp(j, 0, m - 1)]!, ring = Math.hypot(P[0]![0]![0] - P[n - 1]![0]![0], P[0]![0]![2] - P[n - 1]![0]![2]) < 1e-6 && Math.hypot(P[0]![m - 1]![0] - P[n - 1]![m - 1]![0], P[0]![m - 1]![2] - P[n - 1]![m - 1]![2]) < 1e-6, A = P[0]!, B = P[1]!; let sum = 0;
  for (let j = 0; j + 1 < m; j++) { const a = A[j]!, p = B[j]!, q = A[j + 1]!; sum += (p[0] - a[0]) * (q[2] - a[2]) - (p[2] - a[2]) * (q[0] - a[0]); } const down = sum > 0;
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const p = at(i, j), l = ring && i === 0 ? at(n - 2, j) : at(i - 1, j), r = ring && i === n - 1 ? at(1, j) : at(i + 1, j), u = at(i, j + 1), d = at(i, j - 1), ax = r[0] - l[0], ay = r[1] - l[1], az = r[2] - l[2], bx = u[0] - d[0], by = u[1] - d[1], bz = u[2] - d[2]; let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const L = (Math.hypot(nx, ny, nz) || 1) * (ny < 0 ? -1 : 1); nx /= L; ny /= L; nz /= L; if (Math.abs(ny) < 1e-4) { nx = nz = 0; ny = 1; }
    b.pos.push(p[0], p[1], p[2]); b.nor.push(nx, ny, nz); b.uv.push(p[0] / TILE, p[2] / TILE); b.col.push(c[0], c[1], c[2]);
  }
  for (let i = 0; i + 1 < n; i++) for (let j = 0; j + 1 < m; j++) {
    const q = base + i * m + j, r = q + m; const tri = (x: number, y: number, z: number) => { const X = x * 3, Y = y * 3, Z = z * 3, s = b.pos; if (Math.abs((s[Y]! - s[X]!) * (s[Z + 2]! - s[X + 2]!) - (s[Y + 2]! - s[X + 2]!) * (s[Z]! - s[X]!)) < 1e-6 && Math.abs(s[Y + 1]! - s[X + 1]!) + Math.abs(s[Z + 1]! - s[X + 1]!) < 1e-4) return; /* folded over on itself, where it was held back by a wall */ if (((s[Y]! - s[X]!) * (s[Z + 2]! - s[X + 2]!) - (s[Y + 2]! - s[X + 2]!) * (s[Z]! - s[X]!)) * (down ? 1 : -1) < 1e-5) return; if (down) b.idx.push(x, z, y); else b.idx.push(x, y, z); }; tri(q, r, r + 1); tri(q, r + 1, q + 1);
  }
}
/** Rows of points across a heap or along a drift, from the top out to where it ends, each with as many as the one before or some times more, so the edge can wander while the middle costs little. `n` says which way each point leans outward, on the level, and `dip` how far down each row slopes. `ring` joins the ends. */
function rows(g: Kit, P: readonly (readonly V3[])[], n: (j: number, t: number) => V2, dip: readonly number[], ring: boolean) {
  const b = batch(g, "snow"), c = rgb(0xffffff), at: number[] = [], pos = b.pos; let sum = 0;
  for (let j = 0; j < P.length; j++) { const r = P[j]!, L = Math.hypot(1, dip[j]!), m = r.length - (ring ? 0 : 1) || 1; at.push(pos.length / 3); for (let i = 0; i < r.length; i++) { const p = r[i]!, o = n(j, i / m), f = dip[j]! / L; pos.push(p[0], p[1], p[2]); b.nor.push(o[0] * f, 1 / L, o[1] * f); b.uv.push(p[0] / TILE, p[2] / TILE); b.col.push(c[0], c[1], c[2]); } }
  const flat = (x: number, y: number, z: number) => { x *= 3; y *= 3; z *= 3; return (pos[y]! - pos[x]!) * (pos[z + 2]! - pos[x + 2]!) - (pos[y + 2]! - pos[x + 2]!) * (pos[z]! - pos[x]!); }, tris: number[] = [];
  for (let j = 0; j + 1 < P.length; j++) {
    const A = P[j]!.length, B = P[j + 1]!.length, a = at[j]!, d = at[j + 1]!; if (A === 1) { for (let i = 0; i < B; i++) tris.push(a, d + i, d + ((i + 1) % B)); continue; }
    const S = ring ? A : A - 1, k = (ring ? B : B - 1) / S, half = k >> 1; for (let i = 0; i < S; i++) { const p = a + i, q = a + ((i + 1) % A), e = (u: number) => d + ((i * k + u) % B); for (let u = 0; u < k; u++) tris.push(u < half ? p : q, e(u), e(u + 1)); tris.push(p, e(half), q); }
  }
  // held back by a wall, some of it folds over on itself: that part goes
  for (let i = 0; i < tris.length; i += 3) sum += flat(tris[i]!, tris[i + 1]!, tris[i + 2]!); const sg = sum > 0 ? 1 : -1;
  for (let i = 0; i < tris.length; i += 3) { const x = tris[i]!, y = tris[i + 1]!, z = tris[i + 2]!; if (flat(x, y, z) * sg < 1e-5) continue; if (sg > 0) b.idx.push(x, z, y); else b.idx.push(x, y, z); }
}
const WHITE = surfaceAlbedo("snow").map((v) => v * 0.82) as V3, [, DUST, , DUSTY] = MARKS.grime;
/** Where snow runs out over the ground: a dusting off the sheet of wear, thick along `from` and gone by `to`. It takes the place of a see-through edge on the snow itself, which would slow down every roof and field of it. */
export function fringe(g: Kit, from: readonly V3[], to: readonly V3[], slide = 0) {
  const b = batch(g, "wear"), n = from.length, base = b.pos.length / 3, fade = (b.fade ??= []), side = (a: V3, c: V3, d: V3) => (c[0] - a[0]) * (d[2] - a[2]) - (c[2] - a[2]) * (d[0] - a[0]); while (fade.length < base) fade.push(1); let run = slide;
  for (let i = 0; i < n; i++) { const p = from[i]!, q = to[i]!, o = from[Math.max(0, i - 1)]!; run += Math.hypot(p[0] - o[0], p[2] - o[2]) / 3.4; vertex(b, p[0], p[1], p[2], 0, 1, 0, run, 1 - (DUST + DUSTY - 3) / MARK_SHEET, WHITE); vertex(b, q[0], q[1], q[2], 0, 1, 0, run, 1 - (DUST + 40) / MARK_SHEET, WHITE); fade.push(1.7, 1.3); if (i) { const v = base + i * 2 - 2, f = side(o, p, q), h = side(o, q, to[i - 1]!); if (f < -1e-5) b.idx.push(v, v + 2, v + 3); else if (f > 1e-5) b.idx.push(v, v + 3, v + 2); if (h < -1e-5) b.idx.push(v, v + 3, v + 1); else if (h > 1e-5) b.idx.push(v, v + 1, v + 3); } }
}
/** A low heap: how high it is from the middle out, and how far the dusting round it reaches. */
interface Heap { line: readonly (readonly [r: number, high: number])[]; reach: number }
const FLAT: Heap = { line: [[0, 1], [0.48, 0.8], [0.76, 0.2]], reach: 1.14 }, SOFT: Heap = { line: [[0, 1], [0.4, 0.8], [0.74, 0.25], [0.94, 0.04]], reach: 1.3 };
function heap(g: Kit, l: Luck, x: number, y: number, z: number, rx: number, rz: number, yaw: number, high: number, { line, reach }: Heap, n: number, fine: number, keep: Within) {
  const s = l(0, 90), c = Math.cos(yaw), e = Math.sin(yaw), size = (rx + rz) / 2, last = line.length - 1, dirs = Array.from({ length: fine }, (_, i): V2 => { const a = (i / fine) * TAU; return [Math.cos(a), Math.sin(a)]; }), wob = dirs.map(([u, v]) => 0.74 + 0.52 * noise(u * 1.5 + s, v * 1.5 + 4)), at = (w: number, q: number): V2 => { const u = dirs[w]![0] * q * rx, v = dirs[w]![1] * q * rz; return keep(x + c * u + e * v, z - e * u + c * v); };
  const P = line.map(([r, h], j) => Array.from({ length: j ? (j < last ? n : fine) : 1 }, (_, i): V3 => { const w = j < last ? (i * fine) / n : i, [X, Z] = at(w, r * wob[w]!); return [X, y + high * h * (j ? 0.84 + 0.32 * noise(X * 2.2 + s, Z * 2.2) : 1), Z]; }));
  rows(g, P, (j, t) => { const [u, v] = dirs[Math.round(t * fine) % fine]!; return j ? [c * u + e * v, -e * u + c * v] : [0, 0]; }, line.map(([r, h], j) => { const a = line[Math.max(0, j - 1)]!, o = line[j + 1] ?? [r, h]; return j ? Math.min(1.2, ((a[1] - o[1]) * high) / ((o[0] - a[0]) * size)) * (j === last ? 0.5 : 1) : 0; }), true);
  const edge = P[last]!; fringe(g, [...edge, edge[0]!], [...edge, edge[0]!].map((_, i): V3 => { const w = i % fine, [X, Z] = at(w, reach * wob[w]!); return [X, y, Z]; }), s);
}
/** A thin blow of it, drawn and nothing more. */
export const blown = (g: Kit, l: Luck, x: number, y: number, z: number, rx: number, rz: number, yaw = 0, keep: Within = (u, v) => [u, v]) => heap(g, l, x, y, z, rx, rz, yaw, 0.012, FLAT, 6, 12, keep);
const ridge = (l: Luck, at: (t: number) => V3, n: number, side: V3, deep: number, high: number, ends: boolean) => {
  const s = l(0, 90); return Array.from({ length: n + 1 }, (_, i) => { const t = i / n, p = at(t), e = ends ? Math.sqrt(clamp(Math.min(t, 1 - t) * n * 0.7 + 0.04)) : 1, h = high * e * (0.62 + 0.76 * noise(i * 0.7 + s, 2)), a = 0.5 - 0.09 * noise(i * 0.9 + s, 7), b = 0.5 - 0.09 * noise(i * 0.9 + s, 11); return ([[-a, 0], [-a * 0.93, 0.62], [-a * 0.45, 1], [b * 0.45, 1], [b * 0.93, 0.62], [b, 0]] as const).map(([u, v]): V3 => [p[0] + side[0] * u * deep, p[1] + v * h, p[2] + side[2] * u * deep]); });
};
/** Snow with a rounded top along a ledge: `at` is the middle of it, from one end to the other, and `deep` how far it reaches across, along `side`. It wanders, and thins away at both ends. */
export function loaf(g: Kit, l: Luck, at: (t: number) => V3, n: number, side: V3, deep: number, high = 0.09, ends = true) { sheet(g, ridge(l, at, n, side, deep, high, ends)); }
/** The same on something with a flat top, such as a crate: pressed down round the rim, deepest off the middle. */
export function cushion(g: Kit, l: Luck, x: number, y: number, z: number, w: number, d: number, high = 0.1, yaw = 0) {
  const s = l(0, 90), c = Math.cos(yaw), e = Math.sin(yaw), K = [-0.5, -0.47, -0.3, 0.02, 0.32, 0.47, 0.5]; sheet(g, K.map((u) => K.map((v): V3 => { const r = Math.max(Math.abs(u), Math.abs(v)), k = 0.95 + 0.07 * noise(u * 3 + s, v * 3), X = u * w * k, Z = v * d * k, h = r > 0.49 ? 0 : (r > 0.4 ? 0.58 : 1) * (0.66 + 0.6 * noise(u * 2.6 + s, v * 2.6 + 3)); return [x + c * X + e * Z, y + h * high, z - e * X + c * Z]; })));
}
/** Snow blown up against the foot of a wall that runs from `a` to `b` along `axis`, as deep as `deep` says it is there: nothing in a doorway. It leans on the plane at `at` and faces `out`. */
export function lee(k: Kit, axis: "x" | "z", at: number, out: 1 | -1, a: number, b: number, deep: (u: number) => number, y = 0, salt = 0) {
  seen(k, (g) => {
    const l = luck([at, y, (a + b) / 2], 70 + salt), s = l(0, 90), n = Math.max(2, Math.round((b - a) / 0.9)), D = (u: number) => deep(u) * (0.72 + 0.62 * noise(u * 0.8 + s, 5)), LINE: readonly V2[] = [[0, 1], [0.44, 0.42], [0.84, 0.05], [1.5, 0]], K = 2, put = (u: number, q: number, p: number): V3 => (axis === "x" ? [u, p, q] : [q, p, u]);
    // from one doorway to the next, tapering off at each
    const run = (i0: number, i1: number) => { const S = i1 - i0, one = (t: number, [o, up]: V2, j: number): V3 => { const u = mix(a, b, (i0 + t) / n), d = D(u), thin = smooth(0.02, 0.2, d) * Math.sqrt(clamp(Math.min(t, S - t) + 0.02)), w = (0.16 + d * 0.85) * thin, rag = j > 1 ? (noise(u * 2.4 + s, 9) - 0.5) * 0.5 + (noise(u * 6.5 + s, 3) - 0.5) * 0.24 : 0; return put(u, at + out * w * (o + rag), y + 0.004 + (0.03 + 0.24 * d * d) * up * thin); };
      const P = LINE.map((q, j) => Array.from({ length: S * (j > 1 ? K : 1) + 1 }, (_, i) => one(j > 1 ? i / K : i, q, j))); fringe(g, P[2]!, P.pop()!, s); rows(g, P, () => (axis === "x" ? [0, out] : [out, 0]), [0.35, 0.5, 0.2], false); };
    let from = -1; for (let i = 0; i <= n; i++) { const some = D(mix(a, b, i / n)) > 0.05; if (some && from < 0) from = i; if ((!some || i === n) && from >= 0) { const e = some ? i : i - 1; if (e > from) run(from, e); from = -1; } }
  });
}
/** Leaves out doorways: how near `u` is to the nearest of them, from 0 in one to 1 well clear. */
export const clear = (doors: readonly V2[]) => (u: number) => doors.reduce((q, [at, w]) => Math.min(q, smooth(w / 2 - 0.1, w / 2 + 0.9, Math.abs(u - at))), 1);

/** Shovelled snow between two spots: a waist-high bank to crouch behind, rounded off at both ends so nobody catches on it. */
export function bank(k: Kit, a: V2, b: V2, y = 0, high = 0.95, w = 1.5, spade = false) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(4, Math.round(L / 0.45)), s = k.rand(0, 90);
  place(k, { x: a[0], y, z: a[1], yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) }, () => {
    const at = (i: number, j: number): V3 => { const t = i / n, end = Math.min(1, Math.min(t, 1 - t) * n * 0.42), up = Math.sqrt(end * (2 - end)), u = 1 - (j / 4), wob = 0.86 + 0.24 * noise(t * L * 1.1 + s, j * 0.7); return [u * (w / 2) * (0.35 + 0.65 * up) * (0.94 + 0.12 * noise(t * L + s, u > 0 ? 3 : 8)), -0.05 + (high + 0.05) * (0.1 + 0.9 * up) * Math.max(0, 1 - Math.abs(u) ** 3.2) * (Math.abs(u) < 0.6 ? wob * 1.02 : 1), t * L]; }, P = Array.from({ length: 9 }, (_, j) => Array.from({ length: n + 1 }, (_, i) => at(i, j)));
    // bullets meet the plain bank. What's drawn follows it a hair inside, thrown up a shovelful at a time, and runs out over the ground
    instead(k, () => felt(k, "snow", P, true), (g) => {
      const l = luck([0, 0, L / 2], 61), N = Math.round(n * 1.5), row = (i: number): V3[] => { const t = (i / N) * n, i0 = Math.min(n - 1, Math.floor(t)), f = t - i0, end = i === 0 || i === N; return Array.from({ length: 11 }, (_, q): V3 => { const r = q === 0 || q === 10 ? 0 : (q - 1); const j = clamp(r, 0, 8), p = at(i0, j), o = at(i0 + 1, j), v: V3 = [mix(p[0], o[0], f), mix(p[1], o[1], f), mix(p[2], o[2], f)]; if (q === 0 || q === 10) { const e = q ? -1 : 1; return [e * (Math.abs(q ? mix(at(i0, 8)[0], at(i0 + 1, 8)[0], f) : v[0]) + 0.06 + 0.2 * noise(i * 0.8 + s, q)), -0.03, v[2] + (i === 0 ? -0.1 : i === N ? 0.1 : 0)]; }
        const m = (q - 5) / 4, dip = 0.05 * noise(v[2] * 3.4 + s, m * 2.6 + 9) * (1 - Math.abs(m) ** 6) + (end ? 0.02 : 0); return [v[0] * (1 - 0.03 * noise(v[2] * 2.7, m * 3 + s)), Math.max(q === 1 || q === 9 ? 0.02 : 0.03, v[1] - dip), v[2]]; }); }, lines = Array.from({ length: N + 1 }, (_, i) => row(i));
      const cap = (r: V3[], d: number): V3[] => r.map((p, q): V3 => [p[0] * (q === 0 || q === 10 ? 0.9 : 1.05), -0.03, p[2] + d * (0.1 + 0.12 * (1 - Math.abs(q - 5) / 5))]);
      sheet(g, [cap(lines[0]!, -1), ...lines, cap(lines[N]!, 1)]); for (let i = 0; i < 3; i++) { const e = l.pick([-1, 1]), r = l(0.05, 0.1); lathe(g, "snow", [e * (w / 2 + l(0.05, 0.3)), r * 0.3, l(0.2, L - 0.2)], [[r * 1.1, -r * 0.3], [r, r * 0.4], [r * 0.5, r], [0, r * 1.05]], { seg: 5, yaw: l(0, 6), dent: (u) => 0.8 + 0.4 * noise(u * 9, i + s) }); }
      if (spade) { const c = turned([w * 0.16, high - 0.3, L * 0.5], l(-0.4, 0.4), 0.16, 0.2); limb(g, "wood", [c.put([0, 0, 0]), c.put([0, 1.02, 0])], () => 0.017, 5, { solid: false, soup: false, tint: 0xc49a68 }); limb(g, "wood", [c.put([-0.09, 1.03, 0]), c.put([0.09, 1.03, 0])], () => 0.016, 5, { solid: false, soup: false, cap: true, tint: 0xa87a4c }); g.box("zinc", w * 0.16, high - 0.34, L * 0.5, 0.26, 0.3, 0.012, { solid: false, bevel: 0, yaw: 0, pitch: 0.16, roll: 0.2, tint: 0x9aa4ac }); }
    });
  });
}
/** Trodden snow over stone as the bake knows it: too thin to feel. */
export function trodden(k: Kit, x: number, y: number, z: number, rx: number, rz: number, yaw = 0) {
  const n = 18, s = k.rand(0, 90), h = 0.03 + k.rand(0, 0.012); place(k, { x, y, z, yaw }, () => { const ring = (q: number, up: number) => Array.from({ length: n + 1 }, (_, i): V3 => { const a = ((i % n) / n) * Math.PI * 2, r = q * (0.72 + 0.5 * noise(Math.cos(a) * 1.7 + s, Math.sin(a) * 1.7)); return [Math.cos(a) * r * rx, up, Math.sin(a) * r * rz]; }); felt(k, "snow", [ring(1, -0.02), ring(0.88, h * 0.8), ring(0.02, h)], false); });
}
/** The same to look at: flat, ragged at the edge. */
export function patch(k: Kit, x: number, y: number, z: number, rx: number, rz: number, yaw = 0, keep: Within = (u, v) => [u, v]) { trodden(k, x, y, z, rx, rz, yaw); seen(k, (g) => heap(g, luck([x, 0, z], 62), x, y + 0.006, z, rx * 1.2, rz * 1.2, yaw, 0.03, FLAT, 9, 18, keep)); }
/** A soft heap, for corners and the feet of walls. Too low to stop anybody. */
export function drift(k: Kit, x: number, y: number, z: number, r = 1, squash = 0.3, keep: Within = (u, v) => [u, v]) { instead(k, () => k.dome("snow", x, y - 0.04, z, r, squash, 0xffffff, false), (g) => { const l = luck([x, y, z], 63); heap(g, l, x, y + 0.004, z, r * l(1, 1.25), r * l(0.85, 1.05), l(0, 6), r * squash * 0.86, SOFT, 12, 12, keep); }); }
/** The flat bottom of something, for when it falls and you're underneath. */
const under = (g: Kit, p: V3[]) => { const [a, b, , d] = p as [V3, V3, V3, V3], N = unit(cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [d[0] - a[0], d[1] - a[1], d[2] - a[2]])), q = N[1] > 0 ? [...p].reverse() : p; g.poly("snow", q, N[1] > 0 ? [-N[0], -N[1], -N[2]] : N, q.map((o): V2 => [o[0], o[2]])); };
/** How long a lump that comes off a roof is, down the slope, and how wide. */
const LUMP = 1.25, WIDE = 1.1;
/** Snow lying on something: `at` says where that is, `u` along and `v` down from 0 to 1, and `deep` how thick it lies there. Its sides go right down. `fine` is how many squares it's drawn with each way. */
type Bed = (u: number, v: number) => V3; type Deep = (p: V3, v: number) => number;
function lay(g: Kit, at: Bed, deep: Deep, [n, m]: V2 = [1, 1]) {
  const low = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => at(i / n, j / m))), top = low.map((r) => r.map((p, j): V3 => [p[0], p[1] + deep(p, j / m), p[2]])), mid = at(0.5, 0.5); sheet(g, top); under(g, [low[0]![0]!, low[n]![0]!, low[n]![m]!, low[0]![m]!]);
  const side = (cells: V2[]) => { for (let i = 0; i + 1 < cells.length; i++) { const [[p, q], [r, s]] = [cells[i]!, cells[i + 1]!], A = low[p]![q]!, B = low[r]![s]!, C = top[r]![s]!, D = top[p]![q]!, L = Math.hypot(B[0] - A[0], B[2] - A[2]) || 1, N: V3 = [-(B[2] - A[2]) / L, 0, (B[0] - A[0]) / L], out = N[0] * (A[0] - mid[0]) + N[2] * (A[2] - mid[2]) > 0; g.poly("snow", out ? [A, B, C, D] : [B, A, D, C], out ? N : [-N[0], 0, -N[2]], out ? [[0, A[1]], [L, B[1]], [L, C[1]], [0, D[1]]] : [[L, B[1]], [0, A[1]], [0, D[1]], [L, C[1]]]); } };
  for (const e of [0, m]) side(Array.from({ length: n + 1 }, (_, i): V2 => [i, e])); for (const e of [0, n]) side(Array.from({ length: m + 1 }, (_, i): V2 => [e, i]));
}
/** One lump of it that slides off when it's shot. `far` is how many metres it is from the middle of it to clear air, and as a `slab` it takes the rest of the roof with it. */
export function clod(k: Kit, at: Bed, deep: Deep, far: number, fine: V2 = [3, 3], kind: "snow" | "slab" = "snow") { const a = at(0.5, 0), b = at(0.5, 1); loose(k, kind, (g) => lay(g, at, deep, fine), { slope: { down: [b[0] - a[0], b[1] - a[1], b[2] - a[2]], far } }); }
/** How thick snow lies on a slope: as `thick` says where it meets the rest, and up and down from there to a soft edge. */
const lying = (thick: number) => (p: V3, v: number) => thick * mix(1, (0.72 + 0.5 * noise(p[0] * 1.7 + 3, p[2] * 1.7)) * (v > 0.99 ? 0.75 : 1), smooth(0, 0.35, v));
/** From `a` to `b` in lumps about as wide as each other. */
const lumps = (l: Luck, a: number, b: number, wide = WIDE) => { const n = Math.max(1, Math.round((b - a) / wide)); return Array.from({ length: n }, (_, i) => i).reduce<number[]>((q, i) => [...q, i === n - 1 ? b : a + ((b - a) * (i + 1 + l(-0.18, 0.18))) / n], [a]); };
/** How far the line snow breaks along strays at a spot, in metres each way: it never breaks straight. Two lumps that meet there agree on it. */
const stray = (a: number, b: number): V2 => [0.62 * (noise(a * 2.3 + 11, b * 2.3 + 5) - 0.5), 0.62 * (noise(a * 2.3 + 41, b * 2.3 + 23) - 0.5)];
/** Snow lying on two slopes, short of the eaves so the tiles show. The numbers are the roof's own. Its lower edge comes off in lumps when it's shot, and so does all of it at the gable ends, which is what you see of it from the street. `shown` is the stretch anybody can shoot at. */
export function snowGable(k: Kit, r: { x0: number; x1: number; z0: number; z1: number; y: number; pitch: number; over: number; ridge: "x" | "z" }, thick = 0.13, shown: V2 = [-Infinity, Infinity]) {
  const X = r.ridge === "x", half = (X ? r.z1 - r.z0 : r.x1 - r.x0) / 2, mid = X ? (r.z0 + r.z1) / 2 : (r.x0 + r.x1) / 2, [a, b] = X ? [r.x0, r.x1] : [r.z0, r.z1], reach = half + r.over - 0.32, top = r.y + half * r.pitch + 0.15, n = Math.max(2, Math.round((b - a) / 1.9)), at = (c: number, u: number, h: number): V3 => (X ? [c, h, mid + u] : [mid + u, h, c]);
  const steep = Math.hypot(1, r.pitch), rest = reach - LUMP / steep < 0.9 ? 0 : reach - LUMP / steep, A = a - 0.382, B = b + 0.382;
  // the lower edge wanders, as it does when some has slid off
  for (const e of [-1, 1]) {
    const lip = Array.from({ length: n + 1 }, () => reach - k.rand(0, 0.35)), q = (c: number, u: number, up: number) => at(c, u, top - Math.abs(u) * r.pitch + up), slab = (g: Kit, a: number, b: number, u0: number, u1: number) => solid(g, SNOW, [[q(a, 0, thick), q(b, 0, thick), q(b, u1, thick), q(a, u0, thick)], [q(a, 0, 0), q(b, 0, 0), q(b, u1, 0), q(a, u0, 0)], [q(a, u0, 0), q(b, u1, 0), q(b, u1, thick), q(a, u0, thick)], [q(a, 0, 0), q(a, u0, 0), q(a, u0, thick), q(a, 0, thick)], [q(b, 0, 0), q(b, u1, 0), q(b, u1, thick), q(b, 0, thick)]]);
    instead(k, () => { for (let i = 0; i < n; i++) slab(k, a - 0.4 + ((b - a + 0.8) * i) / n, a - 0.4 + ((b - a + 0.8) * (i + 1)) / n, e * lip[i]!, e * lip[i + 1]!); }, (g) => {
      const l = luck(q(a, e * reach, 0), 66), edge = (c: number) => { const t = clamp((c - a + 0.4) / (b - a + 0.8)) * n, i = Math.min(n - 1, Math.floor(t)); return mix(lip[i]!, lip[i + 1]!, t - i) - 0.12 * noise(c * 2.3, e * 5 + mid); }, cuts = lumps(l, A, B), deep = lying(thick), out = half + r.over + 0.12;
      // it breaks off the rest along a ragged line, and from the ones beside it too
      const N = cuts.length - 1, torn = cuts.map((c) => (rest ? Math.min(edge(c) - 0.5, rest + l(-0.2, 0.2)) : 0)), tear = (i: number, v: number) => cuts[i]! + (i && i < N ? 0.5 * (noise(cuts[i]! * 3.1 + e, v * 2.3 + 5) - 0.5) * smooth(0, 0.4, v) : 0);
      const lie = (c: number, u: number, held = 1) => { const [x, z] = stray(c, e * u + mid), side = smooth(0, 0.5, Math.min(c - A, B - c)) * smooth(0, 0.6, u); return q(c + x * side, e * (u + z * side * held), 0); };
      const lump = (i: number, f0: number, f1: number) => { const f = (u: number, v: number) => { const last = f0 === 1, c = last ? mix(tear(i, v), tear(i + 1, v), u) : mix(cuts[i]!, cuts[i + 1]!, u), to = mix(torn[i]!, torn[i + 1]!, u); return lie(c, last ? mix(to, edge(c), v) : to * mix(f0, f1, v), last ? 1 - smooth(0, 1, v) : 1); }, w = f(0.5, 0.5), on = Math.abs((X ? w[2] : w[0]) - mid); clod(g, f, f0 === 1 ? deep : () => thick, (out - on) * steep); };
      for (let i = 0; i < N; i++) {
        const c0 = cuts[i]!, c1 = cuts[i + 1]!; if (c1 < shown[0] || c0 > shown[1]) { seen(g, (o) => slab(o, c0, c1, e * edge(c0), e * edge(c1))); continue; }
        const m = Math.max(1, Math.round((rest * steep) / LUMP)); lump(i, 1, 1); if (!rest) continue; if (!((!i && shown[0] < a) || (i === N - 1 && shown[1] > b))) { lay(g, (u, v) => lie(mix(c0, c1, u), v * mix(torn[i]!, torn[i + 1]!, u)), () => thick, [3, 3 * m]); continue; }
        for (let j = 0; j < m; j++) lump(i, j / m, (j + 1) / m);
      }
    });
  }
}
/** The same for a roof with four slopes. Hand it what you handed `hipRoof`. */
export function snowHip(k: Kit, r: { x0: number; x1: number; z0: number; z1: number; y: number; pitch: number; over: number }, back = 0.4, thick = 0.1) {
  const X = r.x1 - r.x0 >= r.z1 - r.z0, ring = (back: number) => { const o = r.over - back; return { x0: r.x0 - o, x1: r.x1 + o, z0: r.z0 - o, z1: r.z1 + o, lo: r.y + 0.12 + back * r.pitch + thick }; }, corners = (back: number, y: number): [V3, V3, V3, V3] => { const { x0, x1, z0, z1, lo } = ring(back); return [[x0, lo + y, z0], [x1, lo + y, z0], [x1, lo + y, z1], [x0, lo + y, z1]]; };
  const heap = (g: Kit, back: number) => { const { x0, x1, z0, z1, lo } = ring(back), half = Math.min(x1 - x0, z1 - z0) / 2, top = lo + half * r.pitch, a: V3 = X ? [x0 + half, top, (z0 + z1) / 2] : [(x0 + x1) / 2, top, z0 + half], b: V3 = X ? [Math.max(x0 + half, x1 - half), top, (z0 + z1) / 2] : [(x0 + x1) / 2, top, Math.max(z0 + half, z1 - half)], c = corners(back, 0), d = corners(back, -thick * 1.5); solid(g, SNOW, [...(X ? [[c[0], a, c[3]], [c[1], b, c[2]], [c[0], c[1], b, a], [c[3], c[2], b, a]] : [[c[0], a, c[1]], [c[3], b, c[2]], [c[0], c[3], b, a], [c[1], c[2], b, a]]), d, ...[0, 1, 2, 3].map((i) => [c[i]!, c[(i + 1) % 4]!, d[(i + 1) % 4]!, d[i]!])]); };
  instead(k, () => heap(k, back), (g) => {
    const steep = Math.hypot(1, r.pitch), cut = Math.min(LUMP / steep, Math.min(r.x1 - r.x0, r.z1 - r.z0) / 2 + r.over - back - 0.2), c = corners(back, -thick), d = corners(back + cut, -thick); heap(g, back + cut);
    for (let i = 0; i < 4; i++) { const p = c[i]!, q = c[(i + 1) % 4]!, s = d[i]!, t = d[(i + 1) % 4]!, L = Math.hypot(q[0] - p[0], q[2] - p[2]), cuts = lumps(luck(p, 67), 0, 1, WIDE / L); for (let j = 0; j + 1 < cuts.length; j++) clod(g, (u, v) => { const w = mix(cuts[j]!, cuts[j + 1]!, u); return [0, 1, 2].map((o) => mix(mix(s[o]!, t[o]!, w), mix(p[o]!, q[o]!, w), v)) as V3; }, lying(thick), (cut / 2 + back + 0.12) * steep); }
  });
}
/** Snow along the top of something narrow that comes off in pieces, whichever way it's pushed. It's given as `loaf` is, with where its rows of points go. */
export function crest(k: Kit, l: Luck, at: (t: number) => V3, n: number, side: V3, deep: number, high = 0.09, ends = true) {
  const P = ridge(l, at, n, side, deep, high, ends), step = Math.max(1, Math.round(n / Math.max(1, Math.round(n / 2.5))));
  for (let i = 0; i < n; i += step) { const rows = P.slice(i, i + step + 1); if (rows.length < 2) break; loose(k, "snow", (g) => { sheet(g, rows); under(g, [rows[0]![0]!, rows.at(-1)![0]!, rows.at(-1)![5]!, rows[0]![5]!]); for (const [r, o] of [[rows[0]!, rows[1]!], [rows.at(-1)!, rows.at(-2)!]] as const) { const N = unit([r[0]![0] - o[0]![0], 0, r[0]![2] - o[0]![2]]), pts = [...r], turn = (pts[5]![0] - pts[0]![0]) * N[2] - (pts[5]![2] - pts[0]![2]) * N[0]; if (turn < 0) pts.reverse(); if (r[2]![1] - r[0]![1] > 0.01) g.poly("snow", pts, N, pts.map((p): V2 => [p[0] + p[2], p[1]])); } }, { slope: { down: side, far: deep / 2 + 0.12, either: true } }); }
}
/** Icicles under an edge at height `y`, `o` out from a wall. They hang in bunches, from the edge that's really there: at `edge`, `lip` out. Each snaps off when it's shot. */
export function icicles(f: Face, a: number, b: number, y: number, o = 0.2, edge = y, lip = o, n = Math.round((b - a) * 1.6)) {
  instead(f.k, () => { for (let i = 0; i < n; i++) { const u = f.k.rand(a, b), L = f.k.rand(0.15, 0.6), p = spot(f, u, y - L, o); f.k.cyl("packIce", p[0], p[1], p[2], 0.004, 0.035, L, 5, { solid: false, caps: false, tint: 0xe8f6ff }); } }, (g) => {
    const l = luck(spot(f, a, edge, 0), 64), s = l(0, 90); for (let u = a + l(0, 0.4); u < b;) { const deep = noise(u * 0.75 + s, 3); if (deep < 0.4) { u += 0.3; continue; } const m = 2 + Math.floor(l(0, 4)), long = (deep - 0.3) * l(0.7, 1.5); for (let i = 0; i < m && u < b; i++) { const L = Math.max(0.07, long * l(0.25, 1.05)), r = 0.012 + L * 0.042; const o = { seg: 5, yaw: l(0, 6), roll: l(-0.03, 0.03), tint: near(l, 0xe8f6ff, 0.05) }, p = spot(f, u, edge + 0.008, lip - r * 0.6); loose(g, "icicle", (q) => lathe(q, "packIce", p, [[0, -L], [r * 0.5, -L * 0.52], [r, 0]], o)); u += r * l(1.7, 3.4); } u += l(0.12, 0.7); }
  });
}
/** A line of snow along the top of something. */
export const cap = (f: Face, a: number, b: number, y: number, o: number, deep: number, high = 0.1) => on(f, "snow", (a + b) / 2, y, o, b - a, high, deep, { bevel: 0.04 });
/** A strip of colour pegged between two spots, in little triangles. */
export function bunting(k: Kit, a: V3, b: V3, tints: number[], sag = 0.5) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.round(L / 0.55), p = k.cable(a, b, sag, 0.009), d = [(b[0] - a[0]) / L, 0, (b[2] - a[2]) / L];
  for (let i = 1; i < n; i++) { const q = p(i / n), t: V3[] = [[q[0] - d[0]! * 0.17, q[1], q[2] - d[2]! * 0.17], [q[0] + d[0]! * 0.17, q[1], q[2] + d[2]! * 0.17], [q[0], q[1] - 0.36, q[2]]]; billows(k, () => k.poly("cloth", t, [-d[2]!, 0, d[0]!], [[0, 0], [0.3, 0], [0.15, 0.36]], tints[i % tints.length]!, false, false)); }
}
/** A sledge with something tied on it. */
export function sledge(k: Kit, x: number, y: number, z: number, yaw: number, load: "wood" | "sacks" | null = "wood") {
  const m = paint("wood", 0xb8875c); place(k, { x, y, z, yaw }, () => instead(k, () => { for (const e of [-0.36, 0.36]) { beam(k, m, [e, 0.04, -0.9], [e, 0.04, 0.8], 0.06, 0.07); beam(k, m, [e, 0.04, 0.8], [e, 0.36, 1.15], 0.06, 0.07); for (const q of [-0.6, 0.1, 0.6]) k.box("wood", e, 0.05, q, 0.05, 0.25, 0.05, { solid: false, bevel: 0, tint: m.tint }); } for (let i = 0; i < 4; i++) k.box("woodLight", -0.3 + i * 0.2, 0.3, -0.05, 0.17, 0.04, 1.75, { solid: false, bevel: 0, tint: 0xd8b890 }); if (load === "wood") for (let i = 0; i < 7; i++) k.cyl("bark", -0.24 + (i % 4) * 0.16 + (i > 3 ? 0.08 : 0), 0.42 + (i > 3 ? 0.14 : 0), -0.75, 0.08, 0.08, 1.3, 7, { pitch: Math.PI / 2, solid: false, tint: 0xc8a888 }); if (load === "sacks") for (const q of [-0.5, 0.2]) k.sack("cloth", 0, 0.33, q, 0.8, 0.36, 0.6, 0.1, 0xc8b48c); }, (g) => drawn(g, load)));
}
/** Steamed runners shod with iron, slats across them, and what's lashed on top. */
function drawn(g: Kit, load: "wood" | "sacks" | null) {
  const l = luck([0, 0.3, 0], 65), wood = l.pick([0xb8875c, 0xa87048, 0xc49a6c]), RUN: V2[] = [[-0.92, 0.075], [0.62, 0.075], [0.84, 0.1], [1.01, 0.185], [1.1, 0.31], [1.09, 0.41]];
  for (const e of [-0.36, 0.36]) {
    const side = (y0: number, y1: number, w: number) => RUN.map(([z, y], i): V3[] => { const p = RUN[Math.max(0, i - 1)]!, q = RUN[Math.min(RUN.length - 1, i + 1)]!, L = Math.hypot(q[0] - p[0], q[1] - p[1]), n: V2 = [-(q[1] - p[1]) / L, (q[0] - p[0]) / L], P = (o: number, u: number): V3 => [e + u, y + n[1] * o, z + n[0] * o]; return [P(y0, -w), P(y0, w), P(y1, w), P(y1, -w)]; });
    loft(g, "wood", side(-0.055, 0.02, 0.026), { solid: false, soup: false, crease: 0.8, tint: near(l, wood, 0.06) }); loft(g, "plating", side(-0.068, -0.055, 0.02), { solid: false, soup: false, ends: false, crease: 0.8, tint: 0x5a5e64 });
    for (const q of [-0.68, 0.02, 0.62]) slat(g, "wood", e, 0.08, q, 0.05, 0.19, 0.055, { tint: near(l, wood, 0.08) }, (_x, y) => Math.abs(y) > 0.9);
  }
  for (const q of [-0.68, 0.02, 0.62]) g.box("wood", 0, 0.262, q, 0.82, 0.045, 0.06, { bevel: 0, tint: near(l, wood, 0.08) }); limb(g, "wood", [[-0.38, 0.4, 1.09], [0.38, 0.4, 1.09]], () => 0.02, 6, { solid: false, soup: false, cap: true, tint: wood });
  for (let i = 0; i < 5; i++) g.box("wood", -0.32 + i * 0.16, 0.307, -0.06 + l(-0.025, 0.025), 0.135, 0.026, 1.72, { bevel: 0, tint: near(l, 0xd8b088, 0.1) });
  // a rope to pull it by, dropped where they stopped
  limb(g, "cloth", [[-0.3, 0.4, 1.1], [-0.27, 0.12, 1.3], [-0.12, 0.012, 1.55], [0.1, 0.012, 1.62], [0.25, 0.1, 1.34], [0.3, 0.4, 1.1]], () => 0.011, 4, { solid: false, soup: false, tint: 0xc8b088 });
  const lash = (z: number, w: number, y: number) => limb(g, "cloth", [[-0.4, 0.3, z], [-w, y - 0.09, z], [-w * 0.55, y, z], [w * 0.55, y, z], [w, y - 0.09, z], [0.4, 0.3, z]], () => 0.013, 4, { solid: false, soup: false, tint: 0xb89a6c });
  if (load === "wood") {
    for (let i = 0; i < 7; i++) { const up = i > 3, r = l(0.066, 0.086), X = -0.255 + (i % 4) * 0.17 + (up ? 0.085 : 0), Y = 0.333 + r + (up ? 0.142 : 0), z0 = -0.72 + l(-0.05, 0.05), L = l(1.2, 1.36), P = l(0, 6), cut = near(l, 0xe8c898, 0.08), wob = l(0, 9), bent = Array.from({ length: 8 }, (_, j) => 0.93 + 0.14 * noise((j / 8) * 5 + wob, 3)), out = (u: number) => bent[Math.round(u * 8) % 8]!; lathe(g, "bark", [X, Y, z0], [[r, 0], [r * 0.95, L]], { seg: 8, yaw: 0, pitch: Math.PI / 2, roll: 0, dent: out, tint: near(l, 0xb89878, 0.14) }); for (const e of [0, 1]) { const pts = Array.from({ length: 8 }, (_, j): V3 => { const a = (j / 8) * TAU, q = r * (e ? 0.95 : 1) * out(j / 8); return [X + Math.cos(a) * q, Y - Math.sin(a) * q, z0 + e * L]; }), uv = pts.map((p): V2 => [p[0] * 3 + P, p[1] * 3]); if (e) { pts.reverse(); uv.reverse(); } g.poly("woodLight", pts, [0, 0, e ? 1 : -1], uv, cut, false, false); } }
    for (const z of [-0.42, 0.3]) lash(z, 0.33, 0.62);
  } else if (load === "sacks") {
    [-0.5, 0.2].forEach((q, i) => { const hex = near(l, 0xc8b48c, 0.08), t = l(-0.1, 0.1), a = turned([0, 0.33, q], t), rows = [[-0.4, 0.05, 0.1], [-0.36, 0.13, 0.24], [-0.2, 0.175, 0.29], [0.05, 0.18, 0.3], [0.25, 0.165, 0.27], [0.35, 0.09, 0.15], [0.385, 0.035, 0.055], [0.44, 0.06, 0.1]] as const; loft(g, "cloth", rows.map(([x, h, d], r) => Array.from({ length: 10 }, (_, j): V3 => { const w = (j / 10) * TAU, c = Math.cos(w), s = Math.sin(w), fold = 1 + 0.05 * Math.sin(j * 3 + r * 1.7 + i * 2); return a.put([x, Math.max(0, 0.17 + (Math.sign(s) * Math.abs(s) ** 0.75) * h * fold - (r > 4 ? 0.02 : 0)), -(Math.sign(c) * Math.abs(c) ** 0.75) * d * fold]); })), { solid: false, soup: false, crease: 0.1, tint: hex }); const p = a.put([0.385, 0.16, 0]); lathe(g, "cloth", [p[0] - 0.012, p[1], p[2]], [[0.062, 0], [0.066, 0.012], [0.062, 0.024]], { seg: 8, roll: -Math.PI / 2, yaw: t, tint: 0x8a5a3a }); });
    for (const z of [-0.5, 0.2]) lash(z, 0.31, 0.69);
  }
}
