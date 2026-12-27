/** Cheap versions of a few small shapes, for things that are only looked at. */
import type { Kit } from "../../kit";
import { surfaceOf, type SurfaceId } from "../../surfaces";
import type { V3 } from "../../parts/forms";
import { batch, LEAF, rgb } from "../../parts/mesh";
import { vertex } from "../../kit";
import { sizes, squeeze } from "../../parts/hand";

export { stick as bar } from "../../parts/mesh";
/** Round bar between two points, open at its ends. */
export function tube(g: Kit, s: SurfaceId, a: V3, b: V3, r: number, tint = 0xffffff, seg = 6) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as V3, L = Math.hypot(...d); g.cyl(s, ...a, r, r, L, seg, { yaw: Math.atan2(d[0], d[2]), pitch: Math.acos(d[1] / L), tint, solid: false, caps: false }); }
/** A full sack lying down, seen from above: fat in the middle and pinched at the ends. 44 triangles where the kit's own takes 120, and no underside. */
export function bag(g: Kit, x: number, y: number, z: number, w: number, h: number, d: number, yaw: number, tint: number) {
  const U = 5, V = 4, b = batch(g, "cloth"), base = b.pos.length / 3, c = rgb(tint), cy = Math.cos(yaw), sy = Math.sin(yaw), tile = surfaceOf("cloth").tile;
  for (let j = 0; j <= V; j++) for (let i = 0; i <= U; i++) {
    const u = [-1, -0.82, 0, 0.82, 1][j]!, a = -0.5 + (i / U) * (Math.PI + 1), r = [0.12, 0.88, 1, 0.88, 0.12][j]!, f = (v: number) => Math.sign(v) * Math.abs(v) ** 0.62, X = u * w * 0.5, Y = h * 0.46 + f(Math.sin(a)) * h * 0.5 * r, Z = f(Math.cos(a)) * d * 0.5 * r, n: V3 = [u ** 5 * 1.4, Math.sin(a) + 0.02, Math.cos(a) * (h / d + 0.3)], L = Math.hypot(...n), nx = n[0] / L, nz = n[2] / L;
    vertex(b, x + cy * X + sy * Z, y + Y, z - sy * X + cy * Z, cy * nx + sy * nz, n[1] / L, -sy * nx + cy * nz, X / tile, (i / U) * (h + d) / tile, c);
  }
  for (const j of [0, V - 1]) { const q = base + j * (U + 1); b.idx.push(q + U, q + U + 1, q, q + U, q + U + U + 1, q + U + 1); } // the ends, under the seam
  for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const q = base + j * (U + 1) + i; b.idx.push(q, q + U + 2, q + 1, q, q + U + 1, q + U + 2); }
}
/** The kit's `card` for plants by the hundred: a flat spray of leaves, or one that bows over in `parts`. Same picture, a third of the time. */
export function spray(g: Kit, cell: keyof typeof LEAF, x: number, y: number, z: number, dx: number, dy: number, dz: number, ex: number, ez: number, long: number, wide: number, [cr, cg, cb]: V3, up: number, deep: number, parts = 1, droop = 0) {
  const b = batch(g, "leaves"), { pos, nor, uv, col, idx } = b, c = LEAF[cell], cu = c % 4, cv = 3 - Math.floor(c / 4), base = pos.length / 3, D = Math.sqrt(dx * dx + dy * dy + dz * dz), E = Math.sqrt(ex * ex + ez * ez); dx /= D; dy /= D; dz /= D; ex /= E; ez /= E;
  let nx = -ez * dy, ny = ez * dx - ex * dz, nz = ex * dy; const L = Math.sqrt(nx * nx + ny * ny + nz * nz) * (ny < 0 ? -1 : 1), back = ny < 0; nx *= 1.25 / L; ny = ny * 1.25 / L + up; nz *= 1.25 / L; const N = Math.sqrt(nx * nx + ny * ny + nz * nz); nx /= N; ny /= N; nz /= N;
  for (let j = 0; j <= parts; j++) { const t = j / parts, q = long * t, f = deep + (1.08 - deep) * t, v = (cv + 0.008 + t * 0.984) / 4; for (let e = -1; e < 2; e += 2) { const w = e * wide * 0.5; pos.push(x + dx * q + ex * w, y + dy * q - droop * t * t, z + dz * q + ez * w); nor.push(nx, ny, nz); uv.push((cu + (e < 0 ? 0.008 : 0.992)) / 4, v); col.push(cr * f, cg * f, cb * f); } }
  for (let q = base, j = 0; j < parts; j++, q += 2) if (back) idx.push(q, q + 3, q + 1, q, q + 2, q + 3); else idx.push(q, q + 1, q + 3, q, q + 3, q + 2);
}
/** Builds, then drops whatever was drawn in `surfaces` with every corner where `hidden` says nobody can look. */
export function cull(k: Kit, surfaces: readonly SurfaceId[], make: () => void, hidden: (x: number, y: number, z: number) => boolean) {
  const was = sizes(k); make();
  for (const s of surfaces) {
    const b = k.batches.get(s); if (!b) continue; const [v0, i0] = was.get(s) ?? [0, 0], { pos, idx } = b, gone = new Uint8Array(pos.length / 3 - v0); let any = 0, w = i0;
    for (let v = 0; v < gone.length; v++) { const p = (v + v0) * 3; if (hidden(pos[p]!, pos[p + 1]!, pos[p + 2]!)) { gone[v] = 1; any++; } } if (!any) continue;
    for (let i = i0; i < idx.length; i += 3) { const p = idx[i]!, q = idx[i + 1]!, r = idx[i + 2]!; if (gone[p - v0] && gone[q - v0] && gone[r - v0]) continue; idx[w++] = p; idx[w++] = q; idx[w++] = r; }
    idx.length = w; if (!b.fade?.length) squeeze(b, v0, i0); // ground that thins out keeps its corners in step with how thin it is
  }
}
