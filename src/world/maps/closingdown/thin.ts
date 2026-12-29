/** Takes out triangles that nobody inside the map can ever see, so what they cost can go on things people walk up to. Only the picture: feet, bullets and the bake keep them all. */
import type { Batch, Kit } from "../../kit";
import type { V3 } from "../../parts/mesh";
import { surfaceAlbedo, type SurfaceId } from "../../surfaces";

/** Drops the triangles of `b` from the `from`th index on that `hidden` picks, by its middle, facing, size and heights, and the corners left over. */
export function drop(b: Batch, from: number, hidden: (c: V3, n: V3, area: number, lowest: number, highest: number) => boolean) {
  const P = b.pos, keep = b.idx.slice(0, from); for (let i = from; i < b.idx.length; i += 3) {
    const [p, q, r] = [b.idx[i]! * 3, b.idx[i + 1]! * 3, b.idx[i + 2]! * 3], u = [P[q]! - P[p]!, P[q + 1]! - P[p + 1]!, P[q + 2]! - P[p + 2]!] as V3, v = [P[r]! - P[p]!, P[r + 1]! - P[p + 1]!, P[r + 2]! - P[p + 2]!] as V3, n: V3 = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], L = Math.hypot(...n);
    if (L > 1e-9 && hidden([(P[p]! + P[q]! + P[r]!) / 3, (P[p + 1]! + P[q + 1]! + P[r + 1]!) / 3, (P[p + 2]! + P[q + 2]! + P[r + 2]!) / 3], [n[0] / L, n[1] / L, n[2] / L], L / 2, Math.min(P[p + 1]!, P[q + 1]!, P[r + 1]!), Math.max(P[p + 1]!, P[q + 1]!, P[r + 1]!))) continue; keep.push(b.idx[i]!, b.idx[i + 1]!, b.idx[i + 2]!);
  }
  if (keep.length === b.idx.length) return; const move = new Map<number, number>(), pos: number[] = [], nor: number[] = [], uv: number[] = [], col: number[] = [], fade: number[] = [], free: number[] = [];
  b.idx = keep.map((i) => { let to = move.get(i); if (to === undefined) { to = pos.length / 3; move.set(i, to); for (let k = 0; k < 3; k++) { pos.push(P[i * 3 + k]!); nor.push(b.nor[i * 3 + k]!); col.push(b.col[i * 3 + k]!); } uv.push(b.uv[i * 2]!, b.uv[i * 2 + 1]!); if (b.fade) fade.push(b.fade[i] ?? 1); if (b.free) free.push(b.free[i] ?? 0); } return to; });
  b.pos = pos; b.nor = nor; b.uv = uv; b.col = col; if (b.fade) b.fade = fade; if (b.free) b.free = free;
}
/** Builds houses outside the map, then drops every face that's turned away from all of it: the backs and roofs' far sides, and all but the front of each window. `box` is where anybody can be. */
export function outside(k: Kit, box: { min: readonly number[]; max: readonly number[] }, make: () => void) {
  const was = new Map([...k.batches].map(([s, b]) => [s, b.idx.length])); make();
  for (const [s, b] of k.batches) drop(b, was.get(s) ?? 0, (c, n, area) => (s === "pane" && area < 0.2) || n.reduce((d, v, i) => d + v * ((v > 0 ? box.max[i]! : box.min[i]!) - c[i]!), 0) <= 0);
  // plaster that only stands out there is painted concrete from here, which saves its pictures and a draw each
  const to = k.batches.get("limewash")!, base = surfaceAlbedo("limewash"); for (const s of ["ochre", "rosePlaster", "flakedPlaster"] as SurfaceId[]) { const b = k.batches.get(s); if (!b || was.has(s)) continue; const n = to.pos.length / 3, own = surfaceAlbedo(s); for (const v of b.pos) to.pos.push(v); for (const v of b.nor) to.nor.push(v); for (const v of b.uv) to.uv.push(v * 0.5); for (const [i, v] of b.col.entries()) to.col.push((v * own[i % 3]!) / base[i % 3]!); for (const i of b.idx) to.idx.push(i + n); k.batches.delete(s); }
}
/** Drops undersides that lie on one of the `floors`: whatever stands there, and every stripe painted on it. Surfaces with lettering on them are left whole, so a sign stays where the check for backwards signs saw it drawn. */
export function grounded(k: Kit, floors: readonly number[]) { for (const [s, b] of k.batches) if (!["leaves", "cloth", "paint", "limewash"].includes(s)) drop(b, 0, (_c, n, _a, lo, hi) => n[1] < -0.99 && hi - lo < 0.002 && floors.some((y) => lo > y - 0.012 && hi < y + 0.025)); }
