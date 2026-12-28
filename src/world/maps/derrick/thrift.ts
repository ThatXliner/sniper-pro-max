/** What the rig's details are paid for with: things drawn with the faces nobody can see left out. Feet, bullets, the baked light and the kit's dice never notice, since they still get the plain old shape. */
import type { Batch, Kit } from "../../kit";
import { instead, squeeze } from "../../parts/hand";
import { add, batch, cross, rgb, sub, unit, type V3 } from "../../parts/mesh";
import { Turned, linear, vertex } from "../../kit";
import type { SurfaceId } from "../../surfaces";

/** Runs `make` with one of the kit's own ways of drawing swapped for another. */
function swapped<K extends "box" | "cable" | "sack">(k: Kit, key: K, by: Kit[K], make: () => void) { const was = Object.hasOwn(k, key) ? k[key] : null; k[key] = by; try { make(); } finally { if (was) k[key] = was; else delete (k as Partial<Kit>)[key]; } }
/** The corners of each side of a box, numbered as `Kit.box` numbers them and in its order, so the bake can't tell the difference. */
const SIDES = [[5, 1, 3, 7], [0, 4, 6, 2], [6, 7, 3, 2], [0, 1, 5, 4], [4, 5, 7, 6], [1, 0, 2, 3]] as const;
/** What feet, bullets and the bake know of a box, without drawing it. */
const plain: Kit["box"] = function (this: Kit, s, x, y, z, w, h, d, o = {}) {
  const R = new Turned(o.yaw, o.pitch, o.roll), c = linear(o.tint ?? 0xffffff), half = [w / 2, h / 2, d / 2] as const, cy = y + half[1], solid = o.solid ?? true, P: V3[] = []; for (let i = 0; i < 8; i++) { const a = i & 1 ? half[0] : -half[0], b = i & 2 ? half[1] : -half[1], e = i & 4 ? half[2] : -half[2]; P.push([x + R.x(a, b, e), cy + R.y(a, b, e), z + R.z(a, b, e)]); }
  for (const q of SIDES) { this.tri(s, P[q[0]]!, P[q[1]]!, P[q[2]]!, c, solid); this.tri(s, P[q[0]]!, P[q[2]]!, P[q[3]]!, c, solid); }
};
/** `instead`, for something made of boxes: quicker, since the old ones are never drawn at all. */
export const swap = (k: Kit, was: () => void, now: (g: Kit) => void) => instead(k, () => swapped(k, "box", plain, was), now);

/** How much one batch holds so far, in corners and in triangle ends. */
const size = (k: Kit, s: SurfaceId): readonly [number, number] => { const b = k.batches.get(s); return b ? [b.pos.length / 3, b.idx.length] : [0, 0]; };
/** Drops the ends off a square bar that was just drawn: they're always buried in something. A box draws its z faces last. */
const endless = (b: Batch) => { b.pos.length -= 24; b.nor.length -= 24; b.col.length -= 24; b.uv.length -= 16; b.idx.length -= 12; };
/** Everything longer than it's wide loses its two ends, and with `plain` its rounded edges, for steelwork nobody gets near. */
export function bars(k: Kit, make: () => void, plain = false) {
  const box = k.box; swapped(k, "box", (s, x, y, z, w, h, d, o = {}) => {
    const bevel = plain ? 0 : (o.bevel ?? 0.025); box.call(k, s, x, y, z, w, h, d, { ...o, bevel }); if (!bevel && d > 0.8 && d > w * 4 && d > h * 2) endless(k.batches.get(s)!);
  }, make);
}
/** A stone with four faces and a point, for the ones past the fence that nobody can walk up to. */
function shard(k: Kit, s: SurfaceId, p: V3, w: number, h: number, d: number, o: NonNullable<Parameters<Kit["box"]>[7]>) {
  const R = new Turned(o.yaw, (o.pitch ?? 0) * 0.5, (o.roll ?? 0) * 0.5), b = batch(k, s), c = rgb(typeof o.tint === "number" ? o.tint : 0xffffff), at = (x: number, y: number, z: number): V3 => add(p, R.all(x * w, y * h, z * d)), foot = [at(-0.6, 0, 0.6), at(0.6, 0, 0.6), at(0.6, 0, -0.6), at(-0.6, 0, -0.6)], top = at((o.roll ?? 0) * 0.7, 1.15, (o.pitch ?? 0) * 0.7);
  for (let i = 0; i < 4; i++) { const q = foot[i]!, r = foot[(i + 1) % 4]!, n = unit(cross(sub(r, q), sub(top, q))), base = b.pos.length / 3; for (const [v, u, y] of [[q, 0, 0], [r, w, 0], [top, w / 2, h]] as const) vertex(b, v[0], v[1], v[2], n[0], n[1], n[2], u + p[0], y + p[2], c); b.idx.push(base, base + 1, base + 2); }
}
/** Loose stones: the ones past the fence get simpler, and those inside it lose the side they lie on. */
export function pebbles(k: Kit, near: (x: number, z: number) => boolean, make: () => void) {
  const box = k.box; swapped(k, "box", (s, x, y, z, w, h, d, o = {}) => {
    if (!near(x, z) && h < 0.24) { plain.call(k, s, x, y, z, w, h, d, o); shard(k, s, [x, y, z], w, h, d, o); return; }
    const was = size(k, s); box.call(k, s, x, y, z, w, h, d, o);
    const b = k.batches.get(s)!, { idx, nor } = b; let q = was[1]; for (let i = was[1]; i < idx.length; i += 3) { if (nor[idx[i]! * 3 + 1]! < -0.55) continue; for (let j = 0; j < 3; j++) idx[q++] = idx[i + j]!; } idx.length = q; squeeze(b, was[0], was[1]);
  }, make);
}
/** Wire with three sides and as many pieces as its bend needs. */
export function wires(k: Kit, make: () => void) {
  const cable = k.cable; swapped(k, "cable", (a, b, sag, r = 0.012) => {
    let at!: (t: number) => V3; swapped(k, "box", plain, () => { at = cable.call(k, a, b, sag, r); });
    const n = sag > 0.2 ? 9 : 3, B = batch(k, "rubber"), c = rgb(0xffffff), d = unit(sub(b, a)), e = unit(cross([0, 1, 0], d)), f = cross(d, e), base = B.pos.length / 3;
    for (let i = 0; i <= n; i++) { const p = at(i / n); for (let j = 0; j < 3; j++) { const q = (j / 3) * Math.PI * 2 + 0.5, m = add(add([0, 0, 0], e, Math.cos(q)), f, Math.sin(q)), v = add(p, m, r * 1.25); vertex(B, v[0], v[1], v[2], m[0], m[1], m[2], i, j, c); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const p = base + i * 3 + j, q = base + i * 3 + ((j + 1) % 3); B.idx.push(p, q, p + 3, q, q + 3, p + 3); }
    return at;
  }, make);
}
/** Sacks in a pile: the flat of each lies on the one below, where nobody sees it. */
export function sacks(k: Kit, make: () => void) {
  const sack = k.sack; let count = 0; swapped(k, "sack", (s, x, y, z, w, h, d, yaw, tint) => {
    const was = size(k, s); const n = count++, r = n % 16 >> 2; if (r % 2 && n % 4 === 3) z = -z; /* that corner had no sack, and the next one had two */ sack.call(k, s, x, y, z, w, h, d, yaw, tint);
    const b = k.batches.get(s)!, { idx, nor, pos } = b, top = r === 3; let q = was[1];
    for (let i = was[1]; i < idx.length; i += 3) {
      let ny = 0, px = 0, pz = 0; for (let j = 0; j < 3; j++) { const v = idx[i + j]! * 3; ny += nor[v + 1]! / 3; px += pos[v]! / 3; pz += pos[v + 2]! / 3; }
      if ((ny < -0.75 || (!top && ny > 0.75)) && Math.abs(px - x) < 0.13 && Math.abs(pz - z) < 0.11) continue; for (let j = 0; j < 3; j++) idx[q++] = idx[i + j]!;
    }
    idx.length = q; squeeze(b, was[0], was[1]);
  }, make);
}
/** Sinks whatever ground was drawn inside a building, so none of it comes up through the floor. */
export function sink(k: Kit, s: readonly SurfaceId[], inside: (x: number, z: number) => boolean, by: number) { for (const id of s) { const b = k.batches.get(id); if (b) for (let i = 0; i < b.pos.length; i += 3) if (inside(b.pos[i]!, b.pos[i + 2]!)) b.pos[i + 1]! -= by; } }
/** Drops the far sides of dunes more than `past` metres out: ground that slopes away from every place in the box a player, or the camera on the menu, can ever be. */
export function lee(k: Kit, s: readonly SurfaceId[], x: number, y: number, z: number, past: number) {
  for (const id of s) {
    const b = k.batches.get(id); if (!b) continue; const { idx, pos } = b; let w = 0;
    for (let i = 0; i < idx.length; i += 3) {
      const p = idx[i]! * 3, q = idx[i + 1]! * 3, r = idx[i + 2]! * 3, px = pos[p]!, py = pos[p + 1]!, pz = pos[p + 2]!; let gone = false;
      if (Math.hypot(px, pz) > past) { const a = pos[q]! - px, c = pos[q + 1]! - py, d = pos[q + 2]! - pz, e = pos[r]! - px, f = pos[r + 1]! - py, g = pos[r + 2]! - pz, nx = c * g - d * f, ny = d * e - a * g, nz = a * f - c * e; /* the spot in the box that sees most of its face */ gone = Math.abs(nx) * x + ny * (ny > 0 ? y : 0) + Math.abs(nz) * z < nx * px + ny * py + nz * pz; }
      if (!gone) { idx[w++] = idx[i]!; idx[w++] = idx[i + 1]!; idx[w++] = idx[i + 2]!; }
    }
    if (w < idx.length) { idx.length = w; squeeze(b, 0, 0); }
  }
}
/** Draws the ground outside the rectangle `x` by `z` in squares of 16 m where it was in squares of 8. `x0`, `z0` is the corner the squares are counted from. Where the two meet, the small squares are pulled flat along the edge so that no sky shows through. */
export function broad(k: Kit, s: SurfaceId, x0: number, z0: number, x: number, z: number) {
  const b = k.batches.get(s)!, { idx, pos } = b, at = new Map<number, number>(), key = (u: number, v: number) => Math.round(u - x0) * 4096 + Math.round(v - z0), far = (u: number, v: number) => Math.abs(u) > x || Math.abs(v) > z; let w = 0;
  for (let i = 0; i < idx.length; i += 3) {
    const p = idx[i]!, q = idx[i + 1]!, r = idx[i + 2]!; if (!far((pos[p * 3]! + pos[q * 3]! + pos[r * 3]!) / 3, (pos[p * 3 + 2]! + pos[q * 3 + 2]! + pos[r * 3 + 2]!) / 3)) { idx[w++] = p; idx[w++] = q; idx[w++] = r; continue; }
    for (const v of [p, q, r]) at.set(key(pos[v * 3]!, pos[v * 3 + 2]!), v);
  }
  idx.length = w; for (let u = x0; u < -x0; u += 16) for (let v = z0; v < -z0; v += 16) { if (!far(u + 8, v + 8)) continue; const [a, c, d, e] = [at.get(key(u, v)), at.get(key(u, v + 16)), at.get(key(u + 16, v + 16)), at.get(key(u + 16, v))]; if (a !== undefined && c !== undefined && d !== undefined && e !== undefined) idx.push(a, c, d, a, d, e); }
  const flat = (u: number, v: number, du: number, dv: number) => { const m = at.get(key(u, v)), p = at.get(key(u - du, v - dv)), q = at.get(key(u + du, v + dv)); if (m !== undefined && p !== undefined && q !== undefined) pos[m * 3 + 1] = (pos[p * 3 + 1]! + pos[q * 3 + 1]!) / 2; };
  for (const e of [-1, 1]) { for (let v = -z + 8; v < z; v += 16) flat(e * x, v, 0, 8); for (let u = -x + 8; u < x; u += 16) flat(u, e * z, 8, 0); }
}
