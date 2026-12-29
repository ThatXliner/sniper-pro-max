/** Water with a bottom you can stand on: a square pool with a wall round it and a ledge to sit on, and what round basins and ponds need. */
import type { Kit } from "../kit";
import type { SurfaceId } from "../surfaces";
import { around, type Paint, type Rect, type V2, type V3 } from "./forms";
import { instead, luck, near, seen } from "./hand";
import { skin } from "./mesh";

export interface Pool {
  /** the outside of the wall round it */ at: Rect;
  /** heights: the top of the wall, the water, the ledge all the way round inside, and the bottom. Keep each drop under 0.42 m and everybody can walk in and out on any side. Keep the water under 0.8 m deep and nobody can hide in it */
  top: number; water: number; seat: number; floor: number;
  /** how wide the wall and the ledge are */ rim?: number; ledge?: number;
  /** the coping, left out where the map lays stones of its own, then the sides and the bottom */ cap?: Paint; side: Paint; bed: Paint;
  /** the line of tiles along the water and the lip of the ledge */ line: Paint; tint?: number;
}
const inset = ([a, b, c, d]: Rect, by: number): Rect => [a + by, b - by, c + by, d - by];
const LIP = 0.03;
/** The hole to leave for a pool in whatever it's sunk into: with `around` in the ground, and with `sunk` in the floor of a `building`. */
export const dug = (at: Rect): Rect => inset(at, LIP);
/** The basin, its water, and a drain. It stands in a hole that `dug` gives. */
export function pool(k: Kit, p: Pool) {
  const { top, water, seat, floor } = p, rim = p.rim ?? 0.25, ledge = p.ledge ?? 0.42, CAP = 0.06, inner = inset(p.at, rim - LIP), deep = inset(inner, ledge), plain = { bevel: 0 };
  // the coping sticks out over both sides, but your shins only meet the wall
  instead(k, () => { for (const [a, b, c, d] of around(dug(p.at), [inner])) k.slab(p.side.surf, a, b, floor - 0.2, top, c, d, { ...plain, tint: p.side.tint }); }, (g) => {
    if (p.cap) for (const [a, b, c, d] of around(p.at, [inset(inner, LIP)])) g.slab(p.cap.surf, a, b, top - CAP, top, c, d, { bevel: 0.015, tint: p.cap.tint });
    for (const [a, b, c, d] of around(dug(p.at), [inner])) g.slab(p.side.surf, a, b, floor - 0.2, top - CAP, c, d, { ...plain, tint: p.side.tint });
  });
  for (const [a, b, c, d] of around(inner, [deep])) k.slab(p.side.surf, a, b, floor - 0.2, seat, c, d, { ...plain, tint: p.side.tint });
  k.slab(p.bed.surf, ...slabOf(deep, floor - 0.2, floor), { ...plain, tint: p.bed.tint });
  const [a, b, c, d] = inner; k.slab("water", a, b, water - 0.02, water, c, d, { solid: false, bevel: 0, tint: p.tint });
  seen(k, (g) => {
    const T = 0.006, strip = (r: Rect, y0: number, y1: number, out: number) => { const [x0, x1, z0, z1] = r, o = { ...plain, tint: p.line.tint }; for (const [q, w, e, f] of [[x0, x0 + out, z0, z1], [x1 - out, x1, z0, z1], [x0, x1, z0, z0 + out], [x0, x1, z1 - out, z1]] as Rect[]) g.slab(p.line.surf, q, w, y0, y1, e, f, o); };
    strip(inner, water - 0.07, top - CAP, T); strip(inset(deep, -0.05), seat - 0.05, seat + T, 0.05 + T);
    // where the water goes when they let it out
    const x = (deep[0] + deep[1]) / 2, z = (deep[2] + deep[3]) / 2, l = luck([x, floor, z], 401); g.cyl("plating", x, floor, z, 0.13, 0.12, 0.012, 12, { tint: near(l, 0xa8a898, 0.1) }); for (let i = -2; i <= 2; i++) g.box("plating", x + i * 0.04, floor + 0.012, z, 0.014, 0.003, 0.16, { bevel: 0, tint: 0x1c2020 });
  });
}
const slabOf = ([a, b, c, d]: Rect, y0: number, y1: number) => [a, b, y0, y1, c, d] as const;
/** Something round that you can stand in. `line` is [radius, height] from the foot of the wall up, over the rim, down the inside and in to the middle. */
export function tub(k: Kit, s: SurfaceId, [x, y, z]: V3, line: readonly V2[], seg: number, tint: number, solid = true) {
  skin(k, s, Array.from({ length: seg }, (_, i) => { const a = (-i / seg) * Math.PI * 2, c = Math.cos(a), n = Math.sin(a); return line.map(([r, h]): V3 => [x + c * r, y + h, z + n * r]); }), { closed: true, crease: 0.4, tint, solid });
}
/** Flat ground at `y` from the edge of something round out to the hole it stands in, a square with the same middle. */
export function collar(k: Kit, s: SurfaceId, hole: Rect, { x, z, r }: { x: number; z: number; r: number }, y: number, tint: number, N = 32) {
  const P = Array.from({ length: N }, (_, i) => { const a = (-i / N) * Math.PI * 2, c = Math.cos(a), n = Math.sin(a), out = Math.min((c > 0 ? hole[1] - x : x - hole[0]) / Math.max(Math.abs(c), 1e-9), (n > 0 ? hole[3] - z : z - hole[2]) / Math.max(Math.abs(n), 1e-9)); return [out, r].map((d): V3 => [x + c * d, y, z + n * d]); });
  skin(k, s, P, { closed: true, tint, uv: (i, j) => { const p = P[i % N]![j]!; return [p[0], p[2]]; } });
}
