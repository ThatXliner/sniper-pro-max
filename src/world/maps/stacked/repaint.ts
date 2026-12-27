import { vertex, type Batch, type Kit } from "../../kit";
import type { Paint, V2, V3 } from "../../parts/forms";
import { sizes, squeeze } from "../../parts/hand";
import { surfaceOf, type SurfaceId } from "../../surfaces";

/** One flat face as it was drawn: the way it looks, and the box it fits in. */
export interface Side { surf: SurfaceId; n: V3; lo: V3; hi: V3 }
/** What a face is done in instead. Only the part where every one of `within` is over 0 gets it, and each of those has to be a flat slope. `scale` makes the scan's pattern bigger, and `slide` starts it somewhere else. */
export interface Coat extends Paint { /** what it had before, only cut to shape */ same?: boolean; within?: ((p: V3) => number)[]; scale?: number; slide?: V2 }

/** A corner, and the way it faces: near a rounded edge those differ. */
interface Corner { p: V3; n: V3; c: V3; u: V3 }
/** The part of a flat outline where `f` is over 0. */
const part = (ring: Corner[], f: (p: V3) => number) => ring.flatMap((a, i): Corner[] => {
  const b = ring[(i + 1) % ring.length]!, A = f(a.p), B = f(b.p), out = A >= 0 ? [a] : [];
  if (A * B < 0) { const t = A / (A - B), mid = (u: V3, v: V3): V3 => [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t, u[2] + (v[2] - u[2]) * t]; out.push({ p: mid(a.p, b.p), n: mid(a.n, b.n), c: mid(a.c, b.c), u: mid(a.u, b.u) }); }
  return out;
});
/** Too thin to see, so not worth a triangle. */
const sliver = (p: Corner[]) => { let a: V3 = [0, 0, 0]; for (let i = 0; i < p.length; i++) { const [x, y, z] = p[i]!.p, [u, v, w] = p[(i + 1) % p.length]!.p; a = [a[0] + y * w - z * v, a[1] + z * u - x * w, a[2] + x * v - y * u]; } return Math.hypot(...a) < 2e-3; };
/** Part of a face, otherwise as it was. */
export const cut = (...within: ((p: V3) => number)[]): Coat => ({ surf: "paint", tint: 0, same: true, within });
/**
 * Draws, then goes over what was drawn: `rule` leaves a face as it is (null), takes it away (an empty list), or gives it other coats. Nothing is laid on top of anything, so it never flickers.
 * Feet, bullets, the bake and the kit's dice get what they always did.
 */
export function repaint<T>(k: Kit, make: () => T, rule: (s: Side) => Coat[] | null): T {
  const was = sizes(k), made = make(), todo: [Coat, Corner[], V3, Batch][] = [];
  for (const [surf, b] of k.batches) {
    const [v0, i0] = was.get(surf) ?? [0, 0], { pos, nor, col, uv } = b; if (b.fade || b.idx.length === i0) continue;
    const idx = b.idx.slice(i0), stay: number[] = [], three = (a: number[], v: number): V3 => [a[v * 3]!, a[v * 3 + 1]!, a[v * 3 + 2]!];
    for (let i = 0; i < idx.length;) {
      // a fan of triangles round one corner is one face
      const from = i, first = idx[i]!; let last = idx[i + 2]!; for (i += 3; i < idx.length && idx[i] === first && idx[i + 1] === last; i += 3) last = idx[i + 2]!;
      const lo: V3 = [Infinity, Infinity, Infinity], hi: V3 = [-Infinity, -Infinity, -Infinity]; for (let q = from; q < i; q++) for (let j = 0, v = idx[q]! * 3; j < 3; j++) { const c = pos[v + j]!; if (c < lo[j]!) lo[j] = c; if (c > hi[j]!) hi[j] = c; }
      const n = three(nor, first), coats = rule({ surf, n, lo, hi }); if (!coats) { for (let q = from; q < i; q++) stay.push(idx[q]!); continue; } if (!coats.length) continue;
      const ring = [first, idx[from + 1]!]; for (let q = from + 2; q < i; q += 3) ring.push(idx[q]!); const corners = ring.map((v): Corner => ({ p: three(pos, v), n: three(nor, v), c: three(col, v), u: [uv[v * 2]!, uv[v * 2 + 1]!, 0] }));
      for (const c of coats) { const q = (c.within ?? []).reduce(part, corners); if (q.length > 2 && !sliver(q)) todo.push([c, q, n, b]); }
    }
    if (stay.length === idx.length) continue;
    b.idx.length = i0; for (const v of stay) b.idx.push(v); squeeze(b, v0, i0);
  }
  for (const [c, q, n, b] of todo) {
    if (c.same) { const base = b.pos.length / 3; for (const { p, n, c, u } of q) vertex(b, p[0], p[1], p[2], n[0], n[1], n[2], u[0], u[1], c); for (let j = 1; j + 1 < q.length; j++) b.idx.push(base, base + j, base + j + 1); continue; }
    const g = c.scale ?? 1, [su, sv] = c.slide ?? [0, 0], [ax, ay, az] = n.map(Math.abs) as V3, lie = ([x, y, z]: V3): V2 => (ay > ax && ay > az ? [x, z] : ax > az ? [z, y] : [x, y]), t = surfaceOf(c.surf).tile;
    k.poly(c.surf, q.map((e) => e.p), q.map((e) => e.n), q.map((e) => { const [u, v] = lie(e.p); return [u / g + su * t, v / g + sv * t]; }), c.tint, false, false);
  }
  return made;
}
