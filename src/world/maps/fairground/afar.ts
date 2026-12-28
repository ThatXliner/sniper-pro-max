import type { Kit } from "../../kit";
import { sizes, squeeze } from "../../parts/hand";

/** Where anybody's eyes can be: inside the fence, from lying down to a jump off the top of the helter-skelter. */
const X = 21, Z = 34, LOW = 0.3, HIGH = 9.5;
/**
 * Builds something past the fence, then takes away what nobody inside it can see: faces turned from every eye there is, and bits thinner than `thin` metres, unless they're long and face the fair, as window bars and rows of slates do. Edges turned aside go up to two and a half times that. The bake keeps all of it.
 */
export function afar(k: Kit, make: () => void, thin = 0.05) {
  const was = sizes(k); make();
  for (const [s, { pos, idx }] of k.batches) {
    const [v0, i0] = was.get(s) ?? [0, 0]; let w = i0; if (idx.length === i0) continue;
    for (let i = i0; i < idx.length; i += 3) {
      const a = idx[i]! * 3, b = idx[i + 1]! * 3, c = idx[i + 2]! * 3, x = pos[a]!, y = pos[a + 1]!, z = pos[a + 2]!;
      const ux = pos[b]! - x, uy = pos[b + 1]! - y, uz = pos[b + 2]! - z, vx = pos[c]! - x, vy = pos[c + 1]! - y, vz = pos[c + 2]! - z, nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      // the corner of the fair this face is turned to most is still behind it
      if ((nx > 0 ? X - x : -X - x) * nx + ((ny > 0 ? HIGH : LOW) - y) * ny + (nz > 0 ? Z - z : -Z - z) * nz <= 0) continue;
      // twice the area over the longest side is how thin it is
      const long = Math.max(ux * ux + uy * uy + uz * uz, vx * vx + vy * vy + vz * vz, (vx - ux) ** 2 + (vy - uy) ** 2 + (vz - uz) ** 2);
      const area = nx * nx + ny * ny + nz * nz; if (thin && area < thin * thin * long * 6.25) {
        const tx = -x, ty = 3 - y, tz = Math.max(-Z, Math.min(Z, z)) - z, to = nx * tx + ny * ty + nz * tz, far = tx * tx + ty * ty + tz * tz, facing = to > 0 && to * to > 0.2 * area * far;
        if (!facing || (area < thin * thin * long && (long < 0.36 || area < 4e-4 * long))) continue;
      }
      idx[w++] = idx[i]!; idx[w++] = idx[i + 1]!; idx[w++] = idx[i + 2]!;
    }
    idx.length = w; squeeze(k.batches.get(s)!, v0, i0);
  }
}
/** Builds, then takes away the faces `gone` picks out by the way they point (first three) and the middle of them (last three), where it's being drawn. Like `pare`, but it can tell one place from another. The bake keeps them. */
export function cull(k: Kit, make: () => void, gone: (nx: number, ny: number, nz: number, x: number, y: number, z: number) => boolean) {
  const was = sizes(k); make();
  for (const [s, b] of k.batches) {
    const [v0, i0] = was.get(s) ?? [0, 0], { pos, idx } = b; let w = i0; if (idx.length === i0) continue;
    for (let i = i0; i < idx.length; i += 3) {
      const p = idx[i]! * 3, q = idx[i + 1]! * 3, r = idx[i + 2]! * 3, ux = pos[q]! - pos[p]!, uy = pos[q + 1]! - pos[p + 1]!, uz = pos[q + 2]! - pos[p + 2]!, vx = pos[r]! - pos[p]!, vy = pos[r + 1]! - pos[p + 1]!, vz = pos[r + 2]! - pos[p + 2]!, nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, L = Math.hypot(nx, ny, nz) || 1;
      if (gone(nx / L, ny / L, nz / L, (pos[p]! + pos[q]! + pos[r]!) / 3, (pos[p + 1]! + pos[q + 1]! + pos[r + 1]!) / 3, (pos[p + 2]! + pos[q + 2]! + pos[r + 2]!) / 3)) continue;
      idx[w++] = idx[i]!; idx[w++] = idx[i + 1]!; idx[w++] = idx[i + 2]!;
    }
    if (w < idx.length) { idx.length = w; squeeze(b, v0, i0); }
  }
}
