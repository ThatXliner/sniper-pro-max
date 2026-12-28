import { vertex, type Kit } from "../../kit";
import { lathe as plain, type Lathe } from "../../parts/hand";
import { batch, rgb, type V2, type V3 } from "../../parts/mesh";
import { SURFACES, type SurfaceId } from "../../surfaces";

/** The lathe, with the grain of what it turns at its real size, so a tower a metre and a half across doesn't look combed. */
export function lathe(g: Kit, s: SurfaceId, at: V3, line: readonly V2[], o: Lathe = {}) { const { uv } = batch(g, s), from = uv.length, tile = SURFACES[s].tile, round = (Math.max(...line.map((p) => p[0])) * Math.PI * 2) / tile; plain(g, s, at, line, o); for (let i = from; i < uv.length; i += 2) { uv[i] = uv[i]! * round; uv[i + 1] = uv[i + 1]! / (2 * tile); } }
/** A flat scrap of leaf, paper or cloth, the same from both sides: the map has thousands, so it's put straight in the list. */
export function scrap(g: Kit, pts: readonly V3[], tint: number) {
  const b = batch(g, "cloth"), [p, q, r] = pts as [V3, V3, V3], ax = q[0] - p[0], ay = q[1] - p[1], az = q[2] - p[2], bx = r[0] - p[0], by = r[1] - p[1], bz = r[2] - p[2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, L = Math.hypot(x, y, z) || 1, X = Math.abs(x), Y = Math.abs(y), Z = Math.abs(z), c = rgb(tint), base = b.pos.length / 3, U = X > Y && X > Z ? 2 : 0, V = U === 0 && Y > Z ? 2 : 1;
  for (const v of pts) vertex(b, v[0], v[1], v[2], x / L, y / L, z / L, v[U]! / 0.7, v[V]! / 0.7, c); for (let i = 1; i < pts.length - 1; i++) b.idx.push(base, base + i, base + i + 1);
}
/** A square stick from `a` to `b`, `w` wide and `h` thick, without the end at `a`, which is always in something. 10 triangles. */
export function stick(g: Kit, s: SurfaceId, a: V3, b: V3, w: number, h: number, tint = 0xffffff) {
  const q = batch(g, s), tile = SURFACES[s].tile, c = rgb(tint), dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz) || 1, x = dx / L, y = dy / L, z = dz / L, flat = Math.hypot(x, z), ex = flat > 1e-4 ? z / flat : 1, ez = flat > 1e-4 ? -x / flat : 0, ux = y * ez, uy = z * ex - x * ez, uz = -y * ex, along = Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)) === Math.abs(dy) ? a[1] : Math.abs(dx) > Math.abs(dz) ? a[0] : a[2], up = uy < 0 ? -1 : 1;
  const put = (o: V3, i: number, j: number, nx: number, ny: number, nz: number, u: number, v: number) => vertex(q, o[0] + (ex * i * w + ux * j * h * up) / 2, o[1] + (uy * j * h * up) / 2, o[2] + (ez * i * w + uz * j * h * up) / 2, nx, ny, nz, u / tile, v / tile, c), face = (flip: boolean) => { const n = q.pos.length / 3 - 4; if (flip) q.idx.push(n, n + 2, n + 1, n, n + 3, n + 2); else q.idx.push(n, n + 1, n + 2, n, n + 2, n + 3); };
  const hand = (ex * (uy * z - uz * y) + ez * (ux * y - uy * x)) * up < 0; for (let k = 0; k < 4; k++) { const wide = k < 2, e = k % 2 ? -1 : 1, nx = wide ? ex * e : ux * up * e, ny = wide ? 0 : uy * up * e, nz = wide ? ez * e : uz * up * e, W = wide ? h : w; for (const [o, t, m] of [[a, -1, 0], [b, -1, L], [b, 1, L], [a, 1, 0]] as const) put(o, wide ? e : t, wide ? t : e, nx, ny, nz, along + m, (t * W) / 2); face((e < 0) !== (wide !== hand)); }
  for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) put(b, i, j, x, y, z, (i * w) / 2, (j * h) / 2); face(hand);
}
