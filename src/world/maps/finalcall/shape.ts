import { linear, vertex, type Kit } from "../../kit";
import { surfaceOf, type SurfaceId } from "../../surfaces";
import type { V2, V3 } from "../../parts/forms";
import { lathe, sizes, squeeze, type Turn } from "../../parts/hand";
import { batch, rgb } from "../../parts/mesh";

/*
 * What this airport's luggage, carts and counters are drawn with. Drawn only: call these inside `seen` or `instead`.
 */
export type Put = (p: V3) => V3;
/** A place to draw in, with x to the right, y up and z toward whoever looks at its front. */
export interface Spot { g: Kit; put: Turn; way: Turn }
/** A spot from the three ways its axes point and where it stands. One array for each corner, however many spots it's inside. */
const spot = (g: Kit, [ax, ay, az]: V3, [bx, by, bz]: V3, [cx, cy, cz]: V3, [x, y, z]: V3): Spot => ({ g, way: ([u, v, w]) => [ax * u + bx * v + cx * w, ay * u + by * v + cy * w, az * u + bz * v + cz * w], put: ([u, v, w]) => [ax * u + bx * v + cx * w + x, ay * u + by * v + cy * w + y, az * u + bz * v + cz * w + z] });
const axes = (yaw: number, pitch: number, roll: number): [V3, V3, V3] => { const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll); return [[cy * cr + sy * sp * sr, cp * sr, cy * sp * sr - sy * cr], [sy * sp * cr - cy * sr, cp * cr, sy * sr + cy * sp * cr], [sy * cp, -sp, cy * cp]]; };
export const spotAt = (g: Kit, at: V3, yaw = 0, pitch = 0, roll = 0): Spot => { const [a, b, c] = axes(yaw, pitch, roll); return spot(g, a, b, c, at); };
/** A spot inside another one. */
export const inner = (s: Spot, at: V3, yaw = 0, pitch = 0, roll = 0): Spot => { const [a, b, c] = axes(yaw, pitch, roll); return spot(s.g, s.way(a), s.way(b), s.way(c), s.put(at)); };

/** Builds, then leaves out the triangles nobody can see. `hide` gets the middle of each, the way it really faces, its top and its surface. The solid and the bake keep them. */
export function thin(k: Kit, make: () => void, hide: (x: number, y: number, z: number, nx: number, ny: number, nz: number, top: number, s: SurfaceId) => boolean) {
  const was = sizes(k); make(); for (const [s, b] of k.batches) {
    const [v0, i0] = was.get(s) ?? [0, 0], { idx, nor, pos } = b; if (pos.length === v0 * 3) continue; let w = i0;
    for (let i = i0; i < idx.length; i += 3) {
      const a = idx[i]! * 3, c = idx[i + 1]! * 3, d = idx[i + 2]! * 3, x = pos[a]!, y = pos[a + 1]!, z = pos[a + 2]!, ux = pos[c]! - x, uy = pos[c + 1]! - y, uz = pos[c + 2]! - z, vx = pos[d]! - x, vy = pos[d + 1]! - y, vz = pos[d + 2]! - z; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const m = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1, f = nx * nor[a]! + ny * nor[a + 1]! + nz * nor[a + 2]! < 0 ? -1 / m : 1 / m; nx *= f; ny *= f; nz *= f;
      if (hide(x + (ux + vx) / 3, y + (uy + vy) / 3, z + (uz + vz) / 3, nx, ny, nz, y + Math.max(0, uy, vy), s)) continue; idx[w++] = idx[i]!; idx[w++] = idx[i + 1]!; idx[w++] = idx[i + 2]!;
    }
    if (w < idx.length) { idx.length = w; squeeze(b, v0, i0); }
  }
}
/** Hides what faces away from every place inside the fence, up to over the tower. */
export const away = (x: number, y: number, z: number, nx: number, ny: number, nz: number) => Math.max(nx * (-51 - x), nx * (51 - x)) + Math.max(ny * -y, ny * (24 - y)) + Math.max(nz * (-82 - z), nz * (82 - z)) <= 0;
/** Hides the inner parts of wheels: what is up inside a body `W` to each side, for wheels `r` high at `zs` along it. The black arch covers them outside. */
export const inside = ([x, y, z]: V3, yaw: number, W: number, r: number, zs: readonly number[], up = 9) => { const c = Math.cos(yaw), q = Math.sin(yaw), under = below(y); return (a: number, b: number, d: number, nx: number, ny: number, nz: number, _top: number, s: SurfaceId) => { if (under(a, b, d, nx, ny)) return true; if ((s !== "tyre" && s !== "paint") || b < y + r + 0.06 || b > y + Math.min(up, r * 2 + 0.02)) return false; const w = (a - x) * c - (d - z) * q, u = Math.abs(w), out = (nx * c - nz * q) * Math.sign(w), v = (a - x) * q + (d - z) * c; return out < 0.3 && u > 0.55 && u < W && zs.some((e) => Math.abs(v - e) < r); }; };
/** Hides the undersides of something that stands on a floor at `y`: your eyes are never that low. */
export const below = (y: number) => (_x: number, h: number, _z: number, _nx: number, ny: number) => ny < -0.7 && h < y + 0.85;

const dark = (c: V3, f: number): V3 => [c[0] * f, c[1] * f, c[2] * f];
export interface Shell {
  /** how round the corners are, seen from the front */ r?: number; /** how soft the front and back edges are */ b?: number; /** faces round each corner */ per?: number;
  tint: number; /** the front and back, when they aren't the colour of the sides */ face?: number; /** how much darker it is at the foot */ low?: number;
  /** how much finer the scan is laid on */ fine?: number; /** ribs run up and down, not across */ up?: boolean; /** sides nobody can see */ bare?: readonly ("back" | "front")[]; /** it stands on something, so its underside goes */ foot?: boolean;
  /** how much narrower it is at the top */ taper?: number;
}
/** A box with its corners rounded, the way things that get carried are. `at` is the middle of its foot. 60 triangles, or 38 without its back. */
export function shell(s: Spot, m: SurfaceId, at: V3, [w, h, d]: V3, o: Shell) {
  const b = batch(s.g, m), tile = surfaceOf(m).tile / (o.fine ?? 1), r = Math.min(o.r ?? 0.05, w * 0.49, h * 0.49), e = Math.min(o.b ?? 0.03, d * 0.45, w * 0.2, h * 0.2), per = o.per ?? 1, side = rgb(o.tint), front = rgb(o.face ?? o.tint), low = o.low ?? 0.72, ring: { p: V2; n: V2 }[] = [];
  for (const [cx, cy, a0] of [[w / 2 - r, r, -0.5], [w / 2 - r, h - r, 0], [-w / 2 + r, h - r, 0.5], [-w / 2 + r, r, 1]] as const) for (let i = 0; i <= per; i++) { const a = (a0 + i / per / 2) * Math.PI, y = cy + Math.sin(a) * r, x = (cx + Math.cos(a) * r) * (1 - (o.taper ?? 0) * (y / h)); ring.push({ p: [x, y], n: [Math.cos(a), Math.sin(a)] }); }
  const n = ring.length, at0 = (q: V2, z: number): V3 => s.put([at[0] + q[0], at[1] + q[1], at[2] + z]), put = (p: V3, way: V3, u: number, v: number, c: V3, y: number) => { const f = low + (1 - low) * Math.min(1, (y / h) * 2.2); vertex(b, p[0], p[1], p[2], way[0], way[1], way[2], (o.up ? v : u) / tile, (o.up ? u : v) / tile, dark(c, f)); };
  const small = ring.map(({ p }): V2 => [p[0] * (1 - (2 * e) / w), h / 2 + (p[1] - h / 2) * (1 - (2 * e) / h)]);
  // the sides, all the way round
  let base = b.pos.length / 3, run = 0; for (let i = 0; i <= n; i++) { const q = ring[i % n]!, was = ring[(i + n - 1) % n]!; if (i) run += Math.hypot(q.p[0] - was.p[0], q.p[1] - was.p[1]); const way = s.way([q.n[0], q.n[1], 0]); for (const z of [-d / 2 + e, d / 2 - e]) put(at0(q.p, z), way, run, z, side, q.p[1]); }
  const skip = (i: number) => !!o.foot && ring[i]!.n[1] < -0.2 && ring[(i + 1) % n]!.n[1] < -0.2; for (let i = 0; i < n; i++) { if (skip(i)) continue; const q = base + i * 2; b.idx.push(q, q + 2, q + 3, q, q + 3, q + 1); }
  for (const f of [1, -1]) {
    if (o.bare?.includes(f > 0 ? "front" : "back")) continue; base = b.pos.length / 3; const flat = s.way([0, 0, f]);
    ring.forEach((q, i) => { put(at0(q.p, f * (d / 2 - e)), s.way([q.n[0], q.n[1], 0]), q.p[0], q.p[1], front, q.p[1]); put(at0(small[i]!, (f * d) / 2), flat, small[i]![0], small[i]![1], front, q.p[1]); });
    for (let i = 0; i < n; i++) { const q = base + i * 2, t = base + ((i + 1) % n) * 2; if (skip(i)) { /* on the floor */ } else if (f > 0) b.idx.push(q, t, t + 1, q, t + 1, q + 1); else b.idx.push(q, t + 1, t, q, q + 1, t + 1); if (i > 0 && i < n - 1) { if (f > 0) b.idx.push(base + 1, q + 1, t + 1); else b.idx.push(base + 1, t + 1, q + 1); } }
  }
}
/** A stuffed pocket on the front of something, its foot at `at`. 10 triangles. */
export function pad(s: Spot, m: SurfaceId, [x, y, z]: V3, [w, h, d]: V3, tint: number, slope = 0.03) {
  const a: V3[] = [[x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z]], b: V3[] = [[x - w / 2 + slope, y + slope, z + d], [x + w / 2 - slope, y + slope, z + d], [x + w / 2 - slope, y + h - slope, z + d], [x - w / 2 + slope, y + h - slope, z + d]]; sheet(s, m, b, tint); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; sheet(s, m, [a[i]!, a[j]!, b[j]!, b[i]!], tint); }
}
/** A band round something a `shell` drew, standing a hair off it: a zip, a seam or a strap. 16 triangles, or 10 with its underside left out. */
export function band(s: Spot, m: SurfaceId, at: V3, [w, h]: V2, r: number, z: number, wide: number, tint: number, out = 0.004, under = true) {
  const b = batch(s.g, m), tile = surfaceOf(m).tile, c = rgb(tint), ring: [V2, V2][] = []; for (const [cx, cy, a0] of [[w / 2 - r, r, -0.5], [w / 2 - r, h - r, 0], [-w / 2 + r, h - r, 0.5], [-w / 2 + r, r, 1]] as const) for (let i = 0; i < 2; i++) { const a = (a0 + i / 2) * Math.PI; ring.push([[cx + Math.cos(a) * (r + out), cy + Math.sin(a) * (r + out)], [Math.cos(a), Math.sin(a)]]); }
  const base = b.pos.length / 3; ring.forEach(([p, n]) => { const way = s.way([n[0], n[1], 0]); for (const q of [z - wide / 2, z + wide / 2]) { const v = s.put([at[0] + p[0], at[1] + p[1], at[2] + q]); vertex(b, v[0], v[1], v[2], way[0], way[1], way[2], (p[0] + p[1]) / tile, q / tile, c); } });
  for (let i = under ? 0 : 1; i < (under ? 8 : 6); i++) { const q = base + i * 2, t = base + ((i + 1) % 8) * 2; b.idx.push(q, t, t + 1, q, t + 1, q + 1); }
}
/** A flat piece with as many corners as you like, going round to the left as you look at it. A colour for each corner, or one for all. */
export function sheet(s: Spot, m: SurfaceId, pts: V3[], tint: number | number[], o: { both?: boolean; fine?: number } = {}) {
  const b = batch(s.g, m), tile = surfaceOf(m).tile / (o.fine ?? 1), [A, B, C] = pts as [V3, V3, V3], ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, L = 1 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1), x = Math.abs(nx), y = Math.abs(ny), z = Math.abs(nz), U = x > y && x > z ? 2 : 0, V = U === 0 && y > z ? 2 : 1, N = pts.length, one = typeof tint === "number" ? linear(tint) : null;
  for (let f = 1; f >= (o.both ? -1 : 1); f -= 2) { const base = b.pos.length / 3, way = s.way([nx * L * f, ny * L * f, nz * L * f]); for (let i = 0; i < N; i++) { const p = pts[i]!, q = s.put(p); vertex(b, q[0], q[1], q[2], way[0], way[1], way[2], p[U] / tile, p[V] / tile, one ?? linear((tint as number[])[i]!)); } for (let i = 1; i < N - 1; i++) b.idx.push(base, base + (f > 0 ? i : i + 1), base + (f > 0 ? i + 1 : i)); }
}
/** A strip of webbing or bent wire through some points, `wide` along `across`, seen from both sides. */
export function ribbon(s: Spot, m: SurfaceId, pts: V3[], across: V3, wide: number, tint: number, both = true) { const e = (p: V3, f: number): V3 => [p[0] + across[0] * wide * f, p[1] + across[1] * wide * f, p[2] + across[2] * wide * f]; for (let i = 1; i < pts.length; i++) sheet(s, m, [e(pts[i - 1]!, -0.5), e(pts[i]!, -0.5), e(pts[i]!, 0.5), e(pts[i - 1]!, 0.5)], tint, { both }); }
/** An upright box by its foot, its sides darker low down. `bare` leaves out what nobody sees. 10 or 12 triangles. */
export function block(s: Spot, m: SurfaceId, x: number, y: number, z: number, w: number, h: number, d: number, tint: number, o: { low?: number; bare?: string; fine?: number } = {}) {
  const X = w / 2, Z = d / 2, l = x - X, r = x + X, u = y + h, q = z - Z, f = z + Z, no = o.bare ?? "", lo = o.low === undefined ? tint : (Math.round(((tint >> 16) & 255) * o.low) << 16) | (Math.round(((tint >> 8) & 255) * o.low) << 8) | Math.round((tint & 255) * o.low), t = lo === tint ? tint : [lo, lo, tint, tint], c = { fine: o.fine };
  if (!no.includes("f")) sheet(s, m, [[l, y, f], [r, y, f], [r, u, f], [l, u, f]], t, c); if (!no.includes("b")) sheet(s, m, [[r, y, q], [l, y, q], [l, u, q], [r, u, q]], t, c); if (!no.includes("r")) sheet(s, m, [[r, y, f], [r, y, q], [r, u, q], [r, u, f]], t, c); if (!no.includes("l")) sheet(s, m, [[l, y, q], [l, y, f], [l, u, f], [l, u, q]], t, c); if (!no.includes("t")) sheet(s, m, [[l, u, f], [r, u, f], [r, u, q], [l, u, q]], tint, c); if (!no.includes("u")) sheet(s, m, [[l, y, q], [r, y, q], [r, y, f], [l, y, f]], lo, c);
}
/** A flat round thing facing z. */
export const disc = (s: Spot, m: SurfaceId, [x, y, z]: V3, r: number, tint: number, seg = 12) => sheet(s, m, Array.from({ length: seg }, (_, i): V3 => { const a = (i / seg) * Math.PI * 2; return [x + Math.cos(a) * r, y + Math.sin(a) * r, z]; }), tint);

const TYRE: V3 = [0.028, 0.027, 0.027], WALL: V3 = [0.045, 0.043, 0.042];
/** A wheel standing up, its axle along x, with its outside toward +x or -x. Rubber, a dished rim in `rim` and a hub. */
export function wheel(g: Kit, at: V3, r: number, w: number, out: 1 | -1, rim: number, o: { seg?: number; plain?: boolean } = {}) {
  const c = rgb(rim), hub = rgb(rim, 0.45), seg = o.seg ?? 14, roll = -out * (Math.PI / 2); if (o.plain) {
    lathe(g, "paint", at, [[r, 0], [r, w * 0.82], [r * 0.9, w], [r * 0.5, w]], { seg, roll, tint: (_, j) => (j < 2 ? TYRE : WALL) }); const s = spotAt(g, at, out * (Math.PI / 2)); disc(s, "paint", [0, 0, w + 0.002], r * 0.62, rim, seg); disc(s, "paint", [0, 0, w + 0.004], r * 0.24, 0x4a4e52, 6); for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; disc(s, "paint", [Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42, w + 0.004], r * 0.075, 0x33373b, 4); } return;
  }
  const line: [V2, V3][] = [[[r, 0], TYRE], [[r, w * 0.82], TYRE], [[r * 0.9, w], WALL], [[r * 0.64, w], WALL], [[r * 0.6, w * 0.7], c], [[r * 0.26, w * 0.78], c], [[r * 0.22, w * 1.02], hub], [[0, w * 1.02], hub]];
  lathe(g, "paint", at, line.map(([p]) => p), { seg, roll, tint: (_, j) => line[j]![1] });
}
