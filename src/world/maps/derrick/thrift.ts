/** What the rig's details are paid for with: things drawn with the faces nobody can see left out. Feet, bullets, the baked light and the kit's dice never notice, since they still get the plain old shape. */
import type { Batch, Kit } from "../../kit";
import { squeeze, sizes } from "../../parts/hand";
import { add, batch, cross, rgb, sub, unit, type V3 } from "../../parts/mesh";
import { vertex } from "../../kit";
import type { SurfaceId } from "../../surfaces";

/** Runs `make` with one of the kit's own ways of drawing swapped for another. */
function swapped<K extends "box" | "cable" | "sack">(k: Kit, key: K, by: Kit[K], make: () => void) { k[key] = by; try { make(); } finally { delete (k as Partial<Kit>)[key]; } }

/** Drops the ends off a square bar that was just drawn: they're always buried in something. A box draws its z faces last. */
const endless = (b: Batch) => { b.pos.length -= 24; b.nor.length -= 24; b.col.length -= 24; b.uv.length -= 16; b.idx.length -= 12; };
/** Everything longer than it's wide loses its two ends, and with `plain` its rounded edges, for steelwork nobody gets near. */
export function bars(k: Kit, make: () => void, plain = false) {
  const box = k.box; swapped(k, "box", (s, x, y, z, w, h, d, o = {}) => {
    const bevel = plain ? 0 : (o.bevel ?? 0.025); box.call(k, s, x, y, z, w, h, d, { ...o, bevel }); if (!bevel && d > 0.8 && d > w * 4 && d > h * 2) endless(k.batches.get(s)!);
  }, make);
}
/** Loose stones: the small ones far from the fence lose their rounded edges, and all of them the side they lie on. */
export function pebbles(k: Kit, near: (x: number, z: number) => boolean, make: () => void) {
  const box = k.box; swapped(k, "box", (s, x, y, z, w, h, d, o = {}) => {
    const was = sizes(k).get(s) ?? [0, 0] as const; box.call(k, s, x, y, z, w, h, d, near(x, z) || h > 0.24 ? o : { ...o, bevel: 0 });
    const b = k.batches.get(s)!, { idx, nor } = b; let q = was[1]; for (let i = was[1]; i < idx.length; i += 3) { if (nor[idx[i]! * 3 + 1]! < -0.55) continue; for (let j = 0; j < 3; j++) idx[q++] = idx[i + j]!; } idx.length = q; squeeze(b, was[0], was[1]);
  }, make);
}
/** Wire with three sides and as many pieces as its bend needs. */
export function wires(k: Kit, make: () => void) {
  const cable = k.cable; swapped(k, "cable", (a, b, sag, r = 0.012) => {
    const drawn = k.batches; let at!: (t: number) => V3; k.batches = new Map(); try { at = cable.call(k, a, b, sag, r); } finally { k.batches = drawn; }
    const n = sag > 0.2 ? 9 : 3, B = batch(k, "rubber"), c = rgb(0xffffff), d = unit(sub(b, a)), e = unit(cross([0, 1, 0], d)), f = cross(d, e), base = B.pos.length / 3;
    for (let i = 0; i <= n; i++) { const p = at(i / n); for (let j = 0; j < 3; j++) { const q = (j / 3) * Math.PI * 2 + 0.5, m = add(add([0, 0, 0], e, Math.cos(q)), f, Math.sin(q)), v = add(p, m, r * 1.25); vertex(B, v[0], v[1], v[2], m[0], m[1], m[2], i, j, c); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const p = base + i * 3 + j, q = base + i * 3 + ((j + 1) % 3); B.idx.push(p, q, p + 3, q, q + 3, p + 3); }
    return at;
  }, make);
}
/** Sacks in a pile, `x`, `z` the middle of it: the flat of each lies on the one below, and the sides that touch another are never seen. `top` is where the uppermost begin. */
export function sacks(k: Kit, make: () => void) {
  const sack = k.sack, row = new Map<number, number>(); swapped(k, "sack", (s, x, y, z, w, h, d, yaw, tint) => {
    const was = sizes(k).get(s) ?? [0, 0] as const; sack.call(k, s, x, y, z, w, h, d, yaw, tint); const n = (row.get(0) ?? 0) + 1; row.set(0, n);
    const b = k.batches.get(s)!, { idx, nor, pos } = b, top = (n - 1) % 16 >= 12; let q = was[1];
    for (let i = was[1]; i < idx.length; i += 3) {
      let ny = 0, nx = 0, nz = 0, px = 0, pz = 0; for (let j = 0; j < 3; j++) { const v = idx[i + j]! * 3; nx += nor[v]! / 3; ny += nor[v + 1]! / 3; nz += nor[v + 2]! / 3; px += pos[v]! / 3; pz += pos[v + 2]! / 3; }
      if (ny < -0.72 || (!top && ny > 0.8) || (nx * x < -0.05 && Math.abs(px) < 0.13) || (nz * z < -0.05 && Math.abs(pz) < 0.13 && Math.abs(ny) < 0.6)) continue; for (let j = 0; j < 3; j++) idx[q++] = idx[i + j]!;
    }
    idx.length = q; squeeze(b, was[0], was[1]);
  }, make);
}
/** Sinks whatever ground was drawn inside a building, so none of it comes up through the floor. */
export function sink(k: Kit, s: readonly SurfaceId[], inside: (x: number, z: number) => boolean, by: number) { for (const id of s) { const b = k.batches.get(id); if (b) for (let i = 0; i < b.pos.length; i += 3) if (inside(b.pos[i]!, b.pos[i + 2]!)) b.pos[i + 1]! -= by; } }
