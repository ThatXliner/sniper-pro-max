import { Turned, linear, vertex, type Batch, type Kit } from "../../kit";
import { sizes } from "../../parts/hand";
import { batch, type V3 } from "../../parts/mesh";
import { surfaceOf } from "../../surfaces";
import { boxed } from "./quick";

/** `squeeze` from parts/hand.ts, for lists where most things stay. */
function squeeze(b: Batch, v0: number, i0: number) {
  const { pos, nor, col, uv, idx, free } = b, n = pos.length / 3, move = new Int32Array(n - v0), E = idx.length; for (let i = i0; i < E; i++) move[idx[i]! - v0] = 1; let v = v0; while (v < n && move[v - v0]) { move[v - v0] = v; v++; } if (v === n) return; let w = v, a = v * 3;
  for (let c = a; v < n; v++, c += 3) if (move[v - v0]) { move[v - v0] = w; pos[a] = pos[c]!; pos[a + 1] = pos[c + 1]!; pos[a + 2] = pos[c + 2]!; nor[a] = nor[c]!; nor[a + 1] = nor[c + 1]!; nor[a + 2] = nor[c + 2]!; col[a] = col[c]!; col[a + 1] = col[c + 1]!; col[a + 2] = col[c + 2]!; uv[w * 2] = uv[v * 2]!; uv[w * 2 + 1] = uv[v * 2 + 1]!; if (free) free[w] = free[v] ?? 0; w++; a += 3; }
  pos.length = nor.length = col.length = w * 3; uv.length = w * 2; if (free) free.length = Math.min(free.length, w); for (let i = i0; i < E; i++) idx[i] = move[idx[i]! - v0]!;
}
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
      const p = idx[i]! * 3, q = idx[i + 1]! * 3, r = idx[i + 2]! * 3, ux = pos[q]! - pos[p]!, uy = pos[q + 1]! - pos[p + 1]!, uz = pos[q + 2]! - pos[p + 2]!, vx = pos[r]! - pos[p]!, vy = pos[r + 1]! - pos[p + 1]!, vz = pos[r + 2]! - pos[p + 2]!, nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, L = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      if (gone(nx / L, ny / L, nz / L, (pos[p]! + pos[q]! + pos[r]!) / 3, (pos[p + 1]! + pos[q + 1]! + pos[r + 1]!) / 3, (pos[p + 2]! + pos[q + 2]! + pos[r + 2]!) / 3)) continue;
      idx[w++] = idx[i]!; idx[w++] = idx[i + 1]!; idx[w++] = idx[i + 2]!;
    }
    if (w < idx.length) { idx.length = w; squeeze(b, v0, i0); }
  }
}
/** Whether a face at x,y,z pointing nx,ny,nz is turned from every eye inside the fence. */
export const away = (nx: number, ny: number, nz: number, x: number, y: number, z: number) => (nx > 0 ? X - x : -X - x) * nx + ((ny > 0 ? HIGH : LOW) - y) * ny + (nz > 0 ? Z - z : -Z - z) * nz <= 0;
/** Boxes built in here have sharp edges, and the sides and flat faces `gone` picks out are never drawn at all, which is quicker than taking them away after. What's solid is the same either way. */
export function sides(k: Kit, make: () => void, gone: (nx: number, ny: number, nz: number, x: number, y: number, z: number) => boolean) {
  const { box, poly } = k;
  k.box = (s, x, y, z, w, h, d, o = {}) => {
    const R = new Turned(o.yaw, o.pitch, o.roll), half = [w / 2, h / 2, d / 2], ends = [0, 1, 2].map((i) => [-half[i]! + (o.draw?.min?.[i] ?? 0), half[i]! + (o.draw?.max?.[i] ?? 0)] as const), cy = y + h / 2, c = linear(o.tint ?? 0xffffff), b = batch(k, s), tile = surfaceOf(s).tile, ways = [R.all(1, 0, 0), R.all(0, 1, 0), R.all(0, 0, 1)];
    for (let ax = 0; ax < 3; ax++) for (let sg = 1; sg > -2; sg -= 2) {
      const u = (ax + 1) % 3, v = (ax + 2) % 3, A = ways[ax]!, U = ways[u]!, V = ways[v]!, e = ends[ax]![sg > 0 ? 1 : 0], nx = A[0] * sg, ny = A[1] * sg, nz = A[2] * sg, mx = x + A[0] * e, my = cy + A[1] * e, mz = z + A[2] * e; if (gone(nx, ny, nz, mx, my, mz)) continue; const base = b.pos.length / 3;
      for (let i = 0; i < 4; i++) { const p = i === 1 || i === 2 ? 1 : -1, q = i > 1 ? 1 : -1, f = ends[u]![(sg > 0 ? p : q) > 0 ? 1 : 0], g = ends[v]![(sg > 0 ? q : p) > 0 ? 1 : 0], lx = ax === 0 ? e : ax === 1 ? g : f, ly = ax === 0 ? f : ax === 1 ? e : g, lz = ax === 0 ? g : ax === 1 ? f : e; vertex(b, mx + U[0] * f + V[0] * g, my + U[1] * f + V[1] * g, mz + U[2] * f + V[2] * g, nx, ny, nz, (ax === 0 ? lz + z : lx + x) / tile, (ax === 1 ? lz + z : ly + cy) / tile, c); }
      b.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    if (!k.drawnOnly) boxed(k, s, x, y, z, w, h, d, o);
  };
  k.poly = (s, pts, n, uv, tint = 0xffffff, solid = true, soup = true) => { const [nx, ny, nz] = n as V3; if (typeof nx !== "number" || !gone(nx, ny, nz, ...pts[0]!)) return poly.call(k, s, pts, n, uv, tint, solid, soup); if (soup) { const c = linear(tint); for (let i = 1; i < pts.length - 1; i++) k.tri(s, pts[0]!, pts[i]!, pts[i + 1]!, c, solid); } };
  try { make(); } finally { k.box = box; k.poly = poly; }
}
