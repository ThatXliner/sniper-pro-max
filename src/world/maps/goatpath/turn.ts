import { Turned, linear, vertex, type Kit } from "../../kit";
import { type Lathe } from "../../parts/hand";
import { LEAF, batch, type Leaf, type V2, type V3 } from "../../parts/mesh";
import { SURFACES, type SurfaceId } from "../../surfaces";

/*
 * The shared lathe, limb and leaf, made for a map that has thousands of small things in it: corners are shared wherever the light runs smoothly over them, so there's half as many to work out and send.
 */
const TAU = Math.PI * 2;
/** Something turned on a lathe: an outline of [radius, height], spun round. The grain of what it's made of is its real size, so a tower a metre and a half across doesn't look combed. */
export function lathe(g: Kit, s: SurfaceId, at: V3, line: readonly V2[], o: Lathe = {}) {
  const b = batch(g, s), N = o.seg ?? 8, M = line.length, R = new Turned(o.yaw, o.pitch, o.roll), hue = o.tint, flat = typeof hue === "function" ? null : linear(hue ?? 0xffffff), tile = SURFACES[s].tile, first = o.from ?? 0; let big = 0, run = 0; for (const p of line) big = Math.max(big, p[0]);
  // the way each strip faces, then each end of it: rounded over to the next one unless there's an edge between them
  const ny: number[] = [], nr: number[] = []; for (let j = 0; j < M - 1; j++) { const dr = line[j + 1]![0] - line[j]![0], dy = line[j + 1]![1] - line[j]![1], L = Math.hypot(dr, dy) || 1; nr.push(dy / L); ny.push(-dr / L); }
  let last = -1; const row = (j: number, r: number, y: number, v: number) => {
    const L = Math.hypot(r, y) || 1, base = b.pos.length / 3, rad = line[j]![0], h = line[j]![1]; r /= L; y /= L;
    for (let i = 0; i <= N; i++) { const u = i === N ? 0 : i / N, a = u * TAU, c = Math.cos(a), q = Math.sin(a), m = o.dent ? rad * o.dent(u, j) : rad, x = c * m, z = q * m; vertex(b, R.x(x, h, z) + at[0], R.y(x, h, z) + at[1], R.z(x, h, z) + at[2], R.x(c * r, y, q * r), R.y(c * r, y, q * r), R.z(c * r, y, q * r), ((i / N) * big * TAU) / tile, v / tile, flat ?? (hue as (u: number, j: number) => V3)(u, j)); }
    return base;
  };
  for (let j = first; j < M - 1; j++) {
    const lo = line[j]![0] < 1e-4, hi = line[j + 1]![0] < 1e-4, up = j + 1 < M - 1 && nr[j]! * nr[j + 1]! + ny[j]! * ny[j + 1]! > 0.35, down = j > 0 && nr[j]! * nr[j - 1]! + ny[j]! * ny[j - 1]! > 0.35, tip = Math.abs(ny[j]!) > 0.45, long = Math.hypot(line[j + 1]![0] - line[j]![0], line[j + 1]![1] - line[j]![1]);
    const a = down && last >= 0 && !(lo && tip) ? last : lo && tip ? row(j, 0, Math.sign(ny[j]!), run) : down ? row(j, nr[j]! + nr[j - 1]!, ny[j]! + ny[j - 1]!, run) : row(j, nr[j]!, ny[j]!, run); run += long;
    const c = hi && tip ? row(j + 1, 0, Math.sign(ny[j]!), run) : up ? row(j + 1, nr[j]! + nr[j + 1]!, ny[j]! + ny[j + 1]!, run) : row(j + 1, nr[j]!, ny[j]!, run); last = up && !(hi && tip) ? c : -1;
    for (let i = 0; i < N; i++) { b.idx.push(a + i, c + i, hi ? a + i + 1 : c + i + 1); if (!lo && !hi) b.idx.push(a + i, c + i + 1, a + i + 1); }
  }
}
/** A lump from its middle: how wide, high and long. Without its underside it costs half. */
export function lump(g: Kit, s: SurfaceId, at: V3, r: V3, tint: Lathe["tint"], o: Omit<Lathe, "tint"> & { rows?: number; whole?: boolean } = {}) {
  const n = o.rows ?? 3, a0 = o.whole ? -Math.PI / 2 : -0.45, line = Array.from({ length: n + 1 }, (_, i): V2 => { const a = a0 + ((Math.PI / 2 - a0) * i) / n; return [i === n || (!i && o.whole) ? 0 : Math.cos(a) * r[0], Math.sin(a) * r[1]]; }), q = r[2] / r[0]; lathe(g, s, at, line, { ...o, tint, dent: (u, j) => { const a = u * TAU; return (q === 1 ? 1 : 1 / Math.hypot(Math.cos(a), Math.sin(a) / q)) * (o.dent?.(u, j) ?? 1); } });
}
type Tint = number | ((round: number, along: number) => Readonly<V3>);
/** Rings joined up into something round, first to last, each running counter-clockwise seen from the far end. `ends` closes it. */
export function tube(g: Kit, s: SurfaceId, rings: readonly (readonly V3[])[], tint: Tint, ends = false) {
  const b = batch(g, s), m = rings.length, n = rings[0]!.length, tile = SURFACES[s].tile, base = b.pos.length / 3, tone = typeof tint === "function" ? tint : ((c) => () => c)(linear(tint)); let run = 0, wide = 0; for (const r of rings) wide = Math.max(wide, Math.hypot(r[0]![0] - r[n >> 1]![0], r[0]![1] - r[n >> 1]![1], r[0]![2] - r[n >> 1]![2])); wide *= Math.PI / n / tile;
  for (let j = 0; j < m; j++) {
    const R = rings[j]!, A = rings[Math.max(0, j - 1)]!, B = rings[Math.min(m - 1, j + 1)]!; if (j) run += Math.hypot(R[0]![0] - A[0]![0], R[0]![1] - A[0]![1], R[0]![2] - A[0]![2]);
    for (let q = 0; q <= n; q++) { const i = q % n, p = R[i]!, e = R[(i + 1) % n]!, f = R[(i + n - 1) % n]!, up = B[i]!, dn = A[i]!, ux = e[0] - f[0], uy = e[1] - f[1], uz = e[2] - f[2], vx = up[0] - dn[0], vy = up[1] - dn[1], vz = up[2] - dn[2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, L = Math.hypot(x, y, z) || 1; vertex(b, p[0], p[1], p[2], x / L, y / L, z / L, q * wide, run / tile, tone(i, j)); }
    if (j) for (let i = 0, a = base + (j - 1) * (n + 1), c = a + n + 1; i < n; i++) b.idx.push(a + i, a + i + 1, c + i + 1, a + i, c + i + 1, c + i);
  }
  if (ends) for (const j of [0, m - 1]) {
    const R = rings[j]!, O = rings[j ? j - 1 : 1]!, at = b.pos.length / 3; let x = 0, y = 0, z = 0, ox = 0, oy = 0, oz = 0; for (let i = 0; i < n; i++) { x += R[i]![0] / n; y += R[i]![1] / n; z += R[i]![2] / n; ox += O[i]![0] / n; oy += O[i]![1] / n; oz += O[i]![2] / n; } const L = Math.hypot(x - ox, y - oy, z - oz) || 1;
    for (let i = 0; i < n; i++) vertex(b, R[i]![0], R[i]![1], R[i]![2], (x - ox) / L, (y - oy) / L, (z - oz) / L, i * wide, run / tile, tone(i, j)); for (let i = 1; i < n - 1; i++) if (j) b.idx.push(at, at + i, at + i + 1); else b.idx.push(at, at + i + 1, at + i);
  }
}
/** A tapering limb through some points. */
export function limb(g: Kit, s: SurfaceId, pts: readonly V3[], r: (t: number) => number, seg: number, tint: Tint) {
  const m = pts.length; let ex = 0, ey = 0, ez = 0; tube(g, s, pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)]!, b = pts[Math.min(m - 1, i + 1)]!; let x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2]; const L = Math.hypot(x, y, z) || 1; x /= L; y /= L; z /= L;
    // two ways square to it, carried on from the ring before so that the skin isn't wrung like a cloth
    if (!i) { if (Math.abs(y) > 0.7) ex = 1; else { ex = z; ez = -x; } } const along = ex * x + ey * y + ez * z; ex -= along * x; ey -= along * y; ez -= along * z; const E = Math.hypot(ex, ey, ez) || 1; ex /= E; ey /= E; ez /= E; const fx = y * ez - z * ey, fy = z * ex - x * ez, fz = x * ey - y * ex, q = r(i / (m - 1));
    return Array.from({ length: seg }, (_, j): V3 => { const t = (j / seg) * TAU, c = Math.cos(t) * q, d = Math.sin(t) * q; return [p[0] + ex * c + fx * d, p[1] + ey * c + fy * d, p[2] + ez * c + fz * d]; });
  }), tint);
}
/** A flat spray of leaves off the leaf sheet: where the stem comes in, the way it goes, and the way its width runs. 2 triangles. */
export function leaf(g: Kit, cell: Leaf, x: number, y: number, z: number, dir: V3, side: V3, long: number, wide: number, tint: Readonly<V3>, deep: number, /** what it's gathered round */ round?: V3, up = 0.45, droop = 0) {
  const b = batch(g, "leaves"), n = LEAF[cell], pad = 0.008, u0 = ((n % 4) + pad) / 4, u1 = ((n % 4) + 1 - pad) / 4, w0 = (3 - (n >> 2) + pad) / 4, w1 = (4 - (n >> 2) - pad) / 4, D = Math.hypot(dir[0], dir[1], dir[2]) || 1, S = Math.hypot(side[0], side[1], side[2]) || 1, dx = dir[0] / D, dy = dir[1] / D, dz = dir[2] / D, sx = side[0] / S, sy = side[1] / S, sz = side[2] / S;
  let nx = sy * dz - sz * dy, ny = sz * dx - sx * dz, nz = sx * dy - sy * dx; const L = (Math.hypot(nx, ny, nz) || 1) * (ny < 0 ? -1 : 1); nx /= L; ny /= L; nz /= L; const base = b.pos.length / 3, h = wide / 2;
  for (let j = 0; j < 2; j++) for (let e = -1; e < 2; e += 2) {
    const px = x + dx * long * j + sx * h * e, py = y + dy * long * j + sy * h * e - droop * j, pz = z + dz * long * j + sz * h * e; let ax = nx, ay = ny, az = nz; if (round) { ax = px - round[0]; ay = py - round[1]; az = pz - round[2]; const l = Math.hypot(ax, ay, az) || 1; ax /= l; ay /= l; az /= l; } ax += nx * 0.25; ay += ny * 0.25 + up; az += nz * 0.25; const l = Math.hypot(ax, ay, az) || 1, f = j ? 1.08 : deep;
    vertex(b, px, py, pz, ax / l, ay / l, az / l, 0, 0, tint); const t = b.uv.length, c = b.col.length; b.uv[t - 2] = e < 0 ? u0 : u1; b.uv[t - 1] = j ? w1 : w0; b.col[c - 3] = tint[0] * f; b.col[c - 2] = tint[1] * f; b.col[c - 1] = tint[2] * f;
  }
  // the side the light is worked out for is the front of it
  const { pos: P, nor: M } = b, o = base * 3, faces = (q: number, r: number) => { const ax = P[q]! - P[o]!, ay = P[q + 1]! - P[o + 1]!, az = P[q + 2]! - P[o + 2]!, bx = P[r]! - P[o]!, by = P[r + 1]! - P[o + 1]!, bz = P[r + 2]! - P[o + 2]!; return (ay * bz - az * by) * M[o]! + (az * bx - ax * bz) * M[o + 1]! + (ax * by - ay * bx) * M[o + 2]! >= 0; };
  if (faces(o + 3, o + 9)) b.idx.push(base, base + 1, base + 3); else b.idx.push(base, base + 3, base + 1); if (faces(o + 9, o + 6)) b.idx.push(base, base + 3, base + 2); else b.idx.push(base, base + 2, base + 3);
}
/** A flat scrap of leaf, paper or cloth, the same from both sides: the map has thousands, so it's put straight in the list. */
export function scrap(g: Kit, pts: readonly V3[], tint: number) {
  const b = batch(g, "cloth"), [p, q, r] = pts as [V3, V3, V3], ax = q[0] - p[0], ay = q[1] - p[1], az = q[2] - p[2], bx = r[0] - p[0], by = r[1] - p[1], bz = r[2] - p[2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, L = Math.hypot(x, y, z) || 1, X = Math.abs(x), Y = Math.abs(y), Z = Math.abs(z), c = linear(tint), base = b.pos.length / 3, U = X > Y && X > Z ? 2 : 0, V = U === 0 && Y > Z ? 2 : 1;
  for (const v of pts) vertex(b, v[0], v[1], v[2], x / L, y / L, z / L, v[U]! / 0.7, v[V]! / 0.7, c); for (let i = 1; i < pts.length - 1; i++) b.idx.push(base, base + i, base + i + 1);
}
/** A square stick from `a` to `b`, `w` wide and `h` thick, without the end at `a`, which is always in something. 10 triangles. */
export function stick(g: Kit, s: SurfaceId, a: V3, b: V3, w: number, h: number, tint = 0xffffff) {
  const q = batch(g, s), tile = SURFACES[s].tile, c = linear(tint), dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz) || 1, x = dx / L, y = dy / L, z = dz / L, flat = Math.hypot(x, z), ex = flat > 1e-4 ? z / flat : 1, ez = flat > 1e-4 ? -x / flat : 0, ux = y * ez, uy = z * ex - x * ez, uz = -y * ex, along = Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) === Math.abs(dy) ? a[1] : Math.abs(dx) > Math.abs(dz) ? a[0] : a[2], up = uy < 0 ? -1 : 1;
  const put = (o: V3, i: number, j: number, nx: number, ny: number, nz: number, u: number, v: number) => vertex(q, o[0] + (ex * i * w + ux * j * h * up) / 2, o[1] + (uy * j * h * up) / 2, o[2] + (ez * i * w + uz * j * h * up) / 2, nx, ny, nz, u / tile, v / tile, c), face = (flip: boolean) => { const n = q.pos.length / 3 - 4; if (flip) q.idx.push(n, n + 2, n + 1, n, n + 3, n + 2); else q.idx.push(n, n + 1, n + 2, n, n + 2, n + 3); };
  const hand = (ex * (uy * z - uz * y) + ez * (ux * y - uy * x)) * up < 0; for (let k = 0; k < 4; k++) { const wide = k < 2, e = k % 2 ? -1 : 1, nx = wide ? ex * e : ux * up * e, ny = wide ? 0 : uy * up * e, nz = wide ? ez * e : uz * up * e, W = wide ? h : w; for (const [o, t, m] of [[a, -1, 0], [b, -1, L], [b, 1, L], [a, 1, 0]] as const) put(o, wide ? e : t, wide ? t : e, nx, ny, nz, along + m, (t * W) / 2); face((e < 0) !== (wide !== hand)); }
  for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) put(b, i, j, x, y, z, (i * w) / 2, (j * h) / 2); face(hand);
}
