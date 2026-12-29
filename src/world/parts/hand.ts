/**
 * What makes one of a thing differ from the next, without moving anything that matters. A finished map has its light baked and its bots' jumps worked out, so its solid shapes and the kit's own dice have to come out exactly as they were.
 * Take chances from `luck`, which goes by where on the map a thing stands, and draw with `seen` or `instead`, which only add to the picture.
 */
import { FLOATS, Kit, Turned, freed, vertex, type Batch } from "../kit";
import { surfaceOf, type SurfaceId } from "../surfaces";
import { batch, hash, mix, noise, rgb, type V2, type V3 } from "./mesh";

export type Turn = (p: V3) => V3;
const frames: Turn[] = [];
/** Remembers where things built in here will be moved to afterwards, so `luck` can tell two of them apart. */
export function within(move: Turn, make: () => void) { frames.push(move); try { make(); } finally { frames.pop(); } }

/** Where on the map something built at `p` ends up. */
export const there = (p: V3) => frames.reduceRight<V3>((q, f) => f(q), p);

/** Dice of its own for one thing. */
export interface Luck { (a?: number, b?: number): number; pick<T>(xs: readonly T[]): T; /** true one time in `n` */ one(n: number): boolean }
/** Rolls the same every time for the same spot on the map, and never touches the kit's dice. `salt` tells apart things that stand in one place. */
export function luck(p: readonly [number, number, number], salt = 0): Luck {
  const [x, y, z] = there([p[0], p[1], p[2]]), c = (v: number) => Math.round(v * 50); let s = (Math.imul(c(x) + 7919, 73856093) ^ Math.imul(c(y) + 104729, 19349663) ^ Math.imul(c(z) + 1299709, 83492791) ^ Math.imul(salt + 1, 2654435761)) >>> 0;
  const roll = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return Object.assign((a = 0, b = 1) => a + (b - a) * roll(), { pick: <T>(xs: readonly T[]): T => xs[Math.floor(roll() * xs.length)]!, one: (n: number) => roll() * n < 1 });
}
/** Draws what's only looked at. Feet, bullets, the bake, the lamps and the kit's dice never hear of it. A pane in it still breaks, and what hangs in it still swings. */
export function seen(k: Kit, make: (g: Kit) => void) { const g = new Kit(); g.drawnOnly = true; g.batches = k.batches; g.mirrored = k.mirrored; g.panes = k.panes; g.hung = k.hung; g.works = k.works; g.still = k.still; g.looseThings = k.looseThings; make(g); }
/** Draws something that glows from heat: a flame, coals, hot iron. A bullet doesn't put it out, the way it does a lamp. */
export function aglow(k: Kit, draw: () => void) { const was = sizes(k); draw(); for (const [s, b] of k.batches) if (surfaceOf(s).emissive !== undefined) b.col.fill(-1, (was.get(s)?.[0] ?? 0) * 3); }
/** Keeps `was` for feet, bullets, the bake and the dice, and shows `now` in its place. */
export function instead(k: Kit, was: () => void, now: (g: Kit) => void) { const { batches: drawn, still } = k; k.batches = new Map(); k.still = true; try { was(); } finally { k.batches = drawn; k.still = still; } seen(k, now); }
/** How much every batch holds so far, in corners and in triangle ends, to tell later what was added. */
export const sizes = (k: Kit) => { const was = new Map<SurfaceId, readonly [number, number]>(); for (const [s, b] of k.batches) was.set(s, [b.pos.length / 3, b.idx.length]); return was; };
/** Closes the gaps where faces went: drops the corners from `v0` on that no triangle from `i0` on still uses. */
export function squeeze(b: Batch, v0: number, i0: number) {
  const { pos, nor, col, uv, idx, free, piece } = b, n = pos.length / 3, move = new Int32Array(n - v0).fill(-1); let w = v0;
  for (let i = i0; i < idx.length; i++) move[idx[i]! - v0] = 1;
  for (let v = v0; v < n; v++) if (move[v - v0]! > 0) { move[v - v0] = w; if (w !== v) { for (let j = 0; j < 3; j++) { pos[w * 3 + j] = pos[v * 3 + j]!; nor[w * 3 + j] = nor[v * 3 + j]!; col[w * 3 + j] = col[v * 3 + j]!; } uv[w * 2] = uv[v * 2]!; uv[w * 2 + 1] = uv[v * 2 + 1]!; if (free) free[w] = free[v] ?? 0; if (piece) piece[w] = piece[v] ?? 0; } w++; }
  if (w === n) return; pos.length = nor.length = col.length = w * 3; uv.length = w * 2; if (free && free.length > w) free.length = w; if (piece && piece.length > w) piece.length = w; for (let i = i0; i < idx.length; i++) idx[i] = move[idx[i]! - v0]!;
}
/** Builds, then takes away the faces that point the way `hidden` says, for sides that nobody can get to see. The bake keeps them. */
export function pare(k: Kit, make: () => void, hidden: (x: number, y: number, z: number) => boolean) {
  const was = sizes(k); make();
  for (const [s, b] of k.batches) {
    const [v0, i0] = was.get(s) ?? [0, 0], { idx, nor } = b; if (b.pos.length === v0 * 3) continue; let w = i0;
    for (let i = i0; i < idx.length; i += 3) { const q = idx[i]! * 3; if (hidden(nor[q]!, nor[q + 1]!, nor[q + 2]!)) continue; for (let j = 0; j < 3; j++) idx[w++] = idx[i + j]!; }
    idx.length = w; squeeze(b, v0, i0);
  }
}
/** Builds, then goes over what it drew with a wash: `f` gets each corner's place and the way it faces, and says how much to multiply the colour by. No triangles, and the bake keeps the plain colour. */
export function stain(k: Kit, make: () => void, f: (p: V3, n: V3) => number | V3) {
  const was = new Map([...k.batches].map(([s, b]) => [s, b.pos.length])); make();
  for (const [s, b] of k.batches) for (let i = was.get(s) ?? 0; i < b.pos.length; i += 3) { const q = f([b.pos[i]!, b.pos[i + 1]!, b.pos[i + 2]!], [b.nor[i]!, b.nor[i + 1]!, b.nor[i + 2]!]), one = typeof q === "number"; for (let j = 0; j < 3; j++) b.col[i + j] = b.col[i + j]! * (one ? q : q[j]!); }
}
/** Builds, and lets the cloth or the leaves it drew move, in the wind and as people run by. `free` says how many metres of it there are between a corner and what holds it. Left out, it hangs from the highest of what was drawn. */
export function billows(k: Kit, make: () => void, free?: (p: V3) => number, what: SurfaceId = "cloth") {
  const was = k.batches.get(what)?.pos.length ?? 0; make(); const b = k.batches.get(what); if (!b || b.pos.length === was) return;
  const { pos } = b, loose = freed(b); let top = -Infinity; if (!free) for (let i = was + 1; i < pos.length; i += 3) top = Math.max(top, pos[i]!);
  for (let i = was; i < pos.length; i += 3) loose[i / 3] = free ? Math.max(0, free([pos[i]!, pos[i + 1]!, pos[i + 2]!])) : top - pos[i + 1]!;
}
/** Builds, and stretches some of the cloth it drew tight: a tent roof, which dips where somebody lands and is still otherwise. `free` says how many metres a spot is from whatever holds it, and 0 for what doesn't give. It's cut into smaller pieces for that, and looks just as it did. */
export function taut(k: Kit, make: () => void, free: (p: V3) => number) {
  const i0 = k.batches.get("cloth")?.idx.length ?? 0; make(); const b = k.batches.get("cloth"); if (!b || b.idx.length === i0) return;
  const { pos, nor, col, uv, idx } = b, loose = freed(b), at = (v: number): V3 => [pos[v * 3]!, pos[v * 3 + 1]!, pos[v * 3 + 2]!], cut = new Map<string, number>(), todo = idx.splice(i0);
  // an edge that's held all along stays whole, so what it's sewn to still meets it
  const half = (p: number, q: number) => { const name = p < q ? `${p},${q}` : `${q},${p}`; let m = cut.get(name); if (m === undefined) { cut.set(name, (m = pos.length / 3)); for (const [a, n] of [[pos, 3], [nor, 3], [col, 3], [uv, 2]] as const) for (let j = 0; j < n; j++) a.push((a[p * n + j]! + a[q * n + j]!) / 2); } return m; };
  while (todo.length) {
    const t = todo.splice(-3) as V3; let long = PIECE, who = -1; for (let i = 0; i < 3; i++) { const p = at(t[i]!), q = at(t[(i + 1) % 3]!), L = Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); if (L > long + 1e-6 && free([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2]) > 1e-3) { long = L; who = i; } }
    if (who < 0) { idx.push(...t); for (const v of t) loose[v] = Math.min(0, -free(at(v))); continue; } const p = t[who]!, q = t[(who + 1) % 3]!, r = t[(who + 2) % 3]!, m = half(p, q); todo.push(p, m, r, m, q, r);
  }
}
/** The longest edge in cloth that's stretched tight, in metres. */
const PIECE = 0.75;
/** Builds, and lets the small cloth things it drew, leaves or paper, float: they lie still until somebody runs by within a couple of metres, slide up to `far` metres out of the way, and come back. */
export function floating(k: Kit, make: () => void, far = 0.6) { const was = k.batches.get("cloth")?.pos.length ?? 0; make(); const b = k.batches.get("cloth"); if (b && b.pos.length > was) freed(b).fill(-FLOATS - far, was / 3); }
/** Signs may have this many pieces each. */
export const PIECES = 1024;
let signs = 0;
/**
 * A sign that dies a piece at a time: the letter that's hit goes first, and the others flicker out after it. Call it once for the sign, then draw each letter through what it returns, under a number of its own from 1 up.
 * The same number again adds to that piece, for a letter that shows on both sides or the glow behind it. Whatever's drawn some other way stays out of it.
 */
export function piecemeal() {
  const id = ++signs * PIECES; return (k: Kit, n: number, draw: () => void) => { const was = sizes(k); draw(); for (const [s, b] of k.batches) { const from = was.get(s)?.[0] ?? 0, to = b.pos.length / 3; if (from === to) continue; const piece = (b.piece ??= []); while (piece.length < from) piece.push(0); for (let i = from; i < to; i++) piece[i] = id + n; } };
}
/** One piece among many like it, cut from its own bit of wood or stone. One in `odd` was put in later and never matched. */
export function own(k: Kit, l: Luck, make: () => void, by = 0.12, odd = 0) { const f = odd && l.one(odd) ? l.pick([0.55, 1.45, 1.6]) : l(1 - by, 1 + by), w = l(-by, by) * 0.35; stain(k, make, () => [f + w, f, f - w]); }
/** Green and dark where the damp gets at it: low down and in patches. `y0` is the ground and `high` how far up it creeps. */
export const mossy = (l: Luck, y0: number, high: number, much = 0.5) => { const s = l(0, 90); return (p: V3): V3 => { const t = Math.max(0, Math.min(1, (noise(p[0] * 1.7 + s, p[2] * 1.7 + p[1] * 2.3) - 0.35) * 1.8)) * Math.max(0.15, 1 - (p[1] - y0) / high) * much; return [1 - 0.55 * t, 1 - 0.2 * t, 1 - 0.75 * t]; }; };
/** For `pare`: whatever stands on something. */
export const under = (_x: number, y: number) => y < -0.96;
/** For `pare`: posts and bars that run into something above and below. */
export const ends = (_x: number, y: number) => Math.abs(y) > 0.96;

// ---------------------------------------------------------------- colour

const clip = (v: number) => Math.min(255, Math.max(0, Math.round(v)));
/** Part of the way from one colour to another. */
export const blend = (a: number, b: number, t: number) => [16, 8, 0].reduce((c, s) => c | (clip(mix((a >> s) & 255, (b >> s) & 255, t)) << s), 0);
/** The same paint from another tin: `by` lighter or darker, and a little warmer or colder. */
export const near = (l: Luck, hex: number, by = 0.08) => { const f = l(1 - by, 1 + by), w = l(-by, by) * 0.4; return (clip(((hex >> 16) & 255) * (f + w)) << 16) | (clip(((hex >> 8) & 255) * f) << 8) | clip((hex & 255) * (f - w)); };

// ---------------------------------------------------------------- small round things

/** Turns about x, then z, then y, the way `k.box` does. */
export const turned = (at: V3, yaw = 0, pitch = 0, roll = 0): { put: Turn; way: Turn } => { const [cy, sy, cp, sp, cr, sr] = [Math.cos(yaw), Math.sin(yaw), Math.cos(pitch), Math.sin(pitch), Math.cos(roll), Math.sin(roll)], way: Turn = ([x, y, z]) => { const x1 = cr * x - sr * y, y1 = sr * x + cr * y, y2 = cp * y1 - sp * z, z2 = sp * y1 + cp * z; return [cy * x1 + sy * z2, y2, -sy * x1 + cy * z2]; }; return { way, put: (p) => { const q = way(p); return [q[0] + at[0], q[1] + at[1], q[2] + at[2]]; } }; };
export interface Lathe { seg?: number; yaw?: number; pitch?: number; roll?: number; /** a colour, or one for each corner: how far round from 0 to 1, and which point of the outline */ tint?: number | ((u: number, j: number) => V3); /** how much farther or nearer the skin is than the outline says, there */ dent?: (u: number, j: number) => number; /** leave out the first strips, where nobody can look */ from?: number }
/** Something turned on a lathe: an outline of [radius, height] from the bottom up, spun round. Give it few points and few sides. `seg` triangles for a strip that ends in a tip, and twice that for the rest. */
export function lathe(g: Kit, s: SurfaceId, at: V3, line: readonly V2[], o: Lathe = {}) {
  const b = batch(g, s), N = o.seg ?? 8, R = new Turned(o.yaw, o.pitch, o.roll), flat = typeof o.tint === "function" ? null : rgb(o.tint ?? 0xffffff);
  const way2 = line.slice(1).map((q, j): V2 => { const dr = q[0] - line[j]![0], dy = q[1] - line[j]![1], L = Math.hypot(dr, dy) || 1; return [dy / L, -dr / L]; });
  for (let j = o.from ?? 0; j < line.length - 1; j++) {
    const f = way2[j]!, end = [j, j + 1].map((e): V2 => { if (line[e]![0] < 1e-4 && Math.abs(f[1]) > 0.45) return [0, Math.sign(f[1])]; const h = way2[e === j ? j - 1 : j + 1]; return h && h[0] * f[0] + h[1] * f[1] > 0.35 ? [f[0] + h[0], f[1] + h[1]] : f; }), base = b.pos.length / 3, lo = line[j]![0] < 1e-4, hi = line[j + 1]![0] < 1e-4;
    for (let i = 0; i <= N; i++) for (let e = 0; e < 2; e++) {
      const u = (i % N) / N, a = (i / N) * Math.PI * 2, round = u * Math.PI * 2, n = end[e]!, L = Math.hypot(n[0], n[1]) || 1, r = line[j + e]![0] * (o.dent?.(u, j + e) ?? 1), y = line[j + e]![1], x = Math.cos(round) * r, z = Math.sin(round) * r, nx = (Math.cos(a) * n[0]) / L, ny = n[1] / L, nz = (Math.sin(a) * n[0]) / L;
      vertex(b, R.x(x, y, z) + at[0], R.y(x, y, z) + at[1], R.z(x, y, z) + at[2], R.x(nx, ny, nz), R.y(nx, ny, nz), R.z(nx, ny, nz), i / N, y * 2, flat ?? (o.tint as (u: number, j: number) => V3)(u, j + e));
    }
    for (let i = 0; i < N; i++) { const q = base + i * 2; if (!hi) b.idx.push(q, q + 1, q + 3); else b.idx.push(q, q + 1, q + 2); if (!lo && !hi) b.idx.push(q, q + 3, q + 2); }
  }
}
/** A lump from its middle: how wide, high and long, `rows` of faces from the ground up. Without its underside it costs half. */
export function lump(g: Kit, s: SurfaceId, at: V3, r: V3, tint: Lathe["tint"], o: Omit<Lathe, "tint"> & { rows?: number; whole?: boolean } = {}) {
  const n = o.rows ?? 3, a0 = o.whole ? -Math.PI / 2 : -0.45, line = Array.from({ length: n + 1 }, (_, i): V2 => { const a = mix(a0, Math.PI / 2, i / n); return [i === n || (!i && o.whole) ? 0 : Math.cos(a) * r[0], Math.sin(a) * r[1]]; }), q = r[2] / r[0]; lathe(g, s, at, line, { ...o, tint, dent: (u, j) => { const a = u * Math.PI * 2; return (q === 1 ? 1 : 1 / Math.hypot(Math.cos(a), Math.sin(a) / q)) * (o.dent?.(u, j) ?? 1); } });
}
/** Lumpy by nature: a `dent` that differs from corner to corner by up to `by`. */
export const uneven = (l: Luck, by: number) => { const s = l(0, 99); return (u: number, j: number) => 1 + (hash(Math.round(u * 24) + s, j) - 0.5) * 2 * by; };
