import type { Kit } from "../../kit";
import { pare } from "../../parts/hand";
import { flatRoof } from "../../parts/buildings";
import { on, paint, pole, sign, step, type Dir, type Face, type V3 } from "../../parts/forms";
import { buttress, gateway } from "../../parts/masonry";
import { tears } from "../../parts/loose";
import type { Spot } from "../../parts/plan";
import { rail, runOf, stairs } from "../../parts/ways";
import { shade } from "../../steelwork";
import { SEAM } from "./seams";

/** Height of the wall walk, and of the bed of the moat. */
export const WALK = 7, BED = -3.2, DEEP = 2.6;
export const ASHLAR = paint("castle", 0xfff4e4), DRESSED = paint("limewash", 0xe8dccb), SLABS = paint("concrete", 0xd4ccc0), OAK = 0xc8a07c;

export interface Stretch {
  gate?: { at: number; w: number; h: number; sill?: number };
  /** a stair up the inside: where its foot is and which way it climbs */ stairs?: { from: number; toward: "+" | "-" };
  /** breaks in the battlements, and in the rail on the inside: middle and width */ gaps?: [number, number][]; open?: [number, number][];
  buttress?: number[]; /** the weak places, where what fills the hole isn't the map's */ weak?: number[]; /** no battlements at all */ bald?: boolean;
}
/** One stretch of the castle wall, from the bed of the moat to a walk along the top. It runs from `a` to `b` with its outside at `at`. Returns the gaps between its merlons. */
export function wall(k: Kit, side: Dir, at: number, a: number, b: number, o: Stretch = {}): Spot[] {
  const X = side[0] === "x", s = sign(side), back = at - s * DEEP, inner = ((X ? "x" : "z") + (s > 0 ? "-" : "+")) as Dir, ends = (X ? ["z-", "z+"] : ["x-", "x+"]) as Dir[], r = X ? { x0: Math.min(at, back), x1: Math.max(at, back), z0: a, z1: b } : { x0: a, x1: b, z0: Math.min(at, back), z1: Math.max(at, back) }, f: Face = { k, side, at }, g = o.gate, weak = o.weak ?? [];
  if (g?.sill === BED) {
    const lo = BED - 0.4, hi = WALK - 0.26, p = g.at - g.w / 2, q = g.at + g.w / 2, axis = X ? "z" : "x";
    const piece = (a: number, b: number, y: number, top: number) => k.wall(ASHLAR.surf, axis, (at + back) / 2, a, b, y, top, DEEP, [], { tint: ASHLAR.tint });
    piece(a, p, lo, hi);
    pare(k, () => piece(p, q, lo, BED), (_x, y) => y > 0.99);
    piece(p, q, BED + g.h, hi);
    piece(q, b, lo, hi);
  } else k.wall(ASHLAR.surf, X ? "z" : "x", (at + back) / 2, a, b, BED - 0.4, WALK - 0.26, DEEP, [...(g ? [{ at: g.at, w: g.w, h: g.h, sill: (g.sill ?? 0) - BED + 0.4 }] : []), ...weak.map((at) => ({ at, w: SEAM.stone.wide * 2, h: SEAM.stone.tall, sill: 0.4 - BED }))], { tint: ASHLAR.tint });
  const out = flatRoof(k, { ...r, y: WALK, wall: ASHLAR, floor: SLABS, coping: DRESSED, edge: o.bald ? "none" : "merlons", bare: [inner, ...ends], gaps: (o.gaps ?? []).map(([u, w]) => [side, u, w]) });
  // courses outside: a splayed foot, a string under the battlements, corbels
  on(f, "rubbleWall", (a + b) / 2, BED - 0.4, 0.14, b - a, 1.5, 0.28, { tint: 0xd8dccc }); on(f, DRESSED.surf, (a + b) / 2, WALK - 0.42, 0.06, b - a, 0.16, 0.14, { tint: DRESSED.tint, bevel: 0.02 });
  for (let u = a + 0.6; u < b - 0.3; u += 1.15) on(f, DRESSED.surf, u, WALK - 0.72, 0.06, 0.3, 0.3, 0.14, { tint: shade(DRESSED.tint, 0.93), bevel: 0.03 });
  for (const u of o.buttress ?? []) buttress(f, u, BED - 0.2, 7.4, 1.2, 1.5, ASHLAR);
  // putlog holes and stones that have been replaced
  for (let i = 0; i < (b - a) / 2.2; i++) for (const d of [f, { k, side: inner, at: back } as Face]) { const u = k.rand(a + 0.8, b - 0.8); if (g && Math.abs(u - g.at) < g.w / 2 + 0.9) continue; const h = k.rand(d === f ? BED + 1.6 : 0.9, WALK - 1.6), w = k.rand(0.6, 1.2), tint = k.pick([0xe0d8c8, 0xffffff, 0xd4ccc0]); if (h > SEAM.stone.tall || !weak.some((s) => Math.abs(u - s) < SEAM.stone.wide + w / 2)) on(d, ASHLAR.surf, u, h, 0.015, w, 0.44, 0.05, { tint }); }
  if (g) for (const d of [f, { k, side: inner, at: back } as Face]) gateway(d, g.at, g.sill ?? 0, g.w, g.h, { trim: DRESSED, m: ASHLAR });
  const lip = (from: number, to: number) => { if (to - from > 0.3) rail(k, X ? [back + s * 0.06, WALK, from] : [from, WALK, back + s * 0.06], X ? [back + s * 0.06, WALK, to] : [to, WALK, back + s * 0.06], "wood"); }, holes = (o.open ?? []).map(([u, w]): [number, number] => [u - w / 2, u + w / 2]);
  if (o.stairs) {
    const v = o.stairs.toward === "+" ? 1 : -1, end = o.stairs.from + v * runOf(WALK), c = back - s * 0.85; stairs(k, X ? c : o.stairs.from, 0, X ? o.stairs.from : c, ((X ? "z" : "x") + o.stairs.toward) as Dir, 1.6, WALK, { m: ASHLAR, rails: [((X ? 1 : -1) * v * s) as 1 | -1], rail: "wood" });
    const l0 = Math.min(end, end + v * 1.5), l1 = Math.max(end, end + v * 1.5), p = Math.min(back, back - s * 1.65), q = Math.max(back, back - s * 1.65); if (X) k.slab("slab", p, q, WALK - 0.3, WALK, l0, l1, { bevel: 0 }); else k.slab("slab", l0, l1, WALK - 0.3, WALK, p, q, { bevel: 0 }); holes.push([l0, l1]);
    const e = back - s * 1.6, far = v > 0 ? l1 - 0.05 : l0 + 0.05; rail(k, X ? [e, WALK, l0] : [l0, WALK, e], X ? [e, WALK, l1] : [l1, WALK, e], "wood"); rail(k, X ? [back, WALK, far] : [far, WALK, back], X ? [e, WALK, far] : [far, WALK, e], "wood");
    for (const u of [l0 + 0.15, l1 - 0.15]) k.box("woodLight", X ? e : u, 0, X ? u : e, 0.2, WALK - 0.3, 0.2, { tint: OAK });
  }
  let from = a; for (const [p, q] of holes.sort((m, n) => m[0] - n[0])) { lip(from, p); from = q; } lip(from, b); return out;
}

/** A solid round tower with battlements on the sides you name, in degrees from +x toward +z. The other sides are open to whatever it stands against. */
export function drum(k: Kit, x: number, z: number, r: number, y0: number, y1: number, arcs: [number, number][], o: { slits?: boolean } = {}): Spot[] {
  const seg = 18, out: Spot[] = [], N = Math.round((Math.PI * 2 * r) / 1.02), T = 0.34, inArc = (d: number) => arcs.some(([a, b]) => ((d - a + 720) % 360) <= b - a);
  k.cyl(ASHLAR.surf, x, y0, z, r, r, y1 - y0, seg, { tint: ASHLAR.tint }); k.cyl("rubbleWall", x, y0, z, r + 0.32, r + 0.02, 1.7, seg, { solid: false, tint: 0xd8dccc, caps: false }); k.cyl(SLABS.surf, x, y1, z, r - 0.02, r - 0.02, 0.015, seg, { solid: false, tint: SLABS.tint });
  for (const [h, q, t] of [[y1 - 0.45, 0.14, 0.18], [y1 - 3.6, 0.09, 0.16]] as const) if (h > y0 + 2) k.cyl(DRESSED.surf, x, h, z, r + q, r + q, t, seg, { solid: false, tint: DRESSED.tint });
  for (let i = 0; i < N; i++) {
    const a = ((i + 0.5) / N) * Math.PI * 2; if (!inArc((a * 180) / Math.PI)) continue; const w = ((Math.PI * 2 * (r + 0.1)) / N) + 0.06, tall = i % 2 === 0, q = r - T / 2 + 0.1, px = x + Math.cos(a) * q, pz = z + Math.sin(a) * q, yaw = Math.PI / 2 - a, h = tall ? 1.95 : 0.9;
    k.box(ASHLAR.surf, px, y1 - 0.05, pz, w, h + 0.05, T, { yaw, tint: ASHLAR.tint, bevel: 0 }); k.box(DRESSED.surf, px, y1 + h, pz, w + 0.06, 0.09, T + 0.12, { yaw, tint: DRESSED.tint, solid: false, bevel: 0.02 });
    if (!tall) out.push({ at: [x + Math.cos(a) * (r - T), y1, z + Math.sin(a) * (r - T)], out: [Math.cos(a), Math.sin(a)], kind: "gap" });
  }
  if (o.slits !== false) for (let h = y1 - 6.4; h > Math.max(y0 + 2.5, -1); h -= 3.4) for (const [a0, a1] of arcs) { const a = (((a0 + a1) / 2) * Math.PI) / 180, q = r * Math.cos(Math.PI / seg) + 0.03; k.box(DRESSED.surf, x + Math.cos(a) * q, h - 0.12, z + Math.sin(a) * q, 0.46, 1.5, 0.05, { yaw: Math.PI / 2 - a, solid: false, bevel: 0, tint: DRESSED.tint }); k.box("pane", x + Math.cos(a) * (q + 0.01), h, z + Math.sin(a) * (q + 0.01), 0.17, 1.26, 0.06, { yaw: Math.PI / 2 - a, solid: false, bevel: 0 }); }
  return out;
}

/** Cloth on a pole that leans out over a wall. `along` is the way it flies. */
export function banner(k: Kit, p: V3, tints: number[], high = 4.5, along: [number, number] = [1, 0.15], long = 2.8) {
  const [a, b] = along, y = p[1] + high; pole(k, paint("wood", 0xc8b090), p, [p[0], y + 0.2, p[2]], 0.06); k.cyl("zinc", p[0], y + 0.2, p[2], 0.09, 0.02, 0.24, 8, { solid: false, tint: 0xe8c878 });
  k.drape([p[0], y, p[2]], [p[0], y - 1.5, p[2]], [p[0] + a * long, y - 1.25, p[2] + b * long], [p[0] + a * long, y - 0.35, p[2] + b * long], 0.16, tints, 3);
}
/** Cloth hung flat down a wall, with a swallow tail. Shot near the top, it tears off at that corner. `only` is the one end that may, 0 for the lower number along the wall, where there's a window beside the other. */
export function hanging(f: Face, u: number, top: number, w: number, long: number, tints: number[], only?: 0 | 1) {
  const [ox, oz] = step(f.side), X = f.side[0] === "x", P = (v: number, y: number): V3 => X ? [f.at + ox * 0.1, y, v] : [v, y, f.at + oz * 0.1]; on(f, "wood", u, top, 0.1, w + 0.3, 0.07, 0.07, { tint: OAK });
  const at: [V3, V3, V3, V3] = [P(u - w / 2, top), P(u + w / 2, top), P(u + w / 2, top - long), P(u - w / 2, top - long)]; tears(f.k, at, () => {
    f.k.drape(...at, 0.02, tints, tints.length > 1 ? 3 : 1, "wall");
    on(f, "cloth", u, top - long * 0.5, 0.05, w * 0.36, w * 0.36, 0.02, { tint: 0xe8c060, ...(X ? { pitch: Math.PI / 4 } : { roll: Math.PI / 4 }) });
  }, { out: [ox, 0, oz], only });
}
