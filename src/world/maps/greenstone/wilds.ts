import type { Kit } from "../../kit";
import { around, paint, prism, type Rect, type V2, type V3 } from "../../parts/forms";
import { fern, ivy, jungleTree, lilyPads } from "../../parts/green";
import { clamp, noise } from "../../parts/ground";
import { limb, mix, skin } from "../../parts/mesh";
import { place } from "../../parts/plan";
import { bridge, catwalk, landing, rail, stairs } from "../../parts/ways";
import { shade } from "../../steelwork";
import type { Quarry } from "./temple";
import { pave } from "./town";

export const TURF = 0xd4ecb0, DEEP = -5.6, POOL: V3 = [-34, -7, 0], RIM = 10.9, ADIT = -27, HATCH: Rect = [ADIT - 1.1, ADIT + 1.1, 37, 45.1];
/** Height of the shelf round the pool at an angle, 0 toward the plaza: level on that side, then a path up to the brink either way. */
export const shelf = (a: number) => { const d = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); return mix(DEEP, -0.02, clamp((d - 1.35) / 1.62)); };

/** The cenote: a hole in the limestone with water at the bottom, a shelf round it, and a way in from each city's tunnel. */
export function cenote(k: Kit) {
  const [cx, water, cz] = POOL, N = 60, at = (a: number, r: number, y: number): V3 => [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r], rough = (i: number, j: number) => (noise((i % N) / 2.7, j * 1.9) - 0.5) * 1.3, mouthy = (i: number) => { const a = ((i + 0.5) / N) * Math.PI * 2, d = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); return d > 0.68 && d < 1.02; };
  const rock = (i: number, j: number): V3 => { const v = 0.62 + 0.5 * noise(i / 3, j / 1.3) - (j < 4 ? 0.12 : 0); return [v, v * 1.02, v * 0.88]; };
  const column = (i: number): V3[] => { const a = (i / N) * Math.PI * 2, s = shelf(a), p = (r: number, y: number, j: number) => at(a, r + rough(i, j) * (j > 2 && j < 7 ? 1 : 0), y), h = -s, wall = [0.02, 0.3, 0.62, 0.86].map((t, j) => p(RIM + 0.1 + Math.sin(t * 3) * Math.min(0.9, h * 0.3), s + h * t, 3 + j)); return [at(a, 7.6, water - 1), at(a, 8, water + 0.3), at(a, 8.2, s), ...wall, at(a, RIM - 0.15, -0.02), at(a, RIM + 1.1, 0.1), at(a, RIM + 1.9 + rough(i, 9) * 0.6, 0.03)]; };
  const P = Array.from({ length: N }, (_, i) => column(i)); skin(k, "mossRock", P, { closed: true, flip: false, crease: 0.55, tint: rock, skip: (i, j) => mouthy(i) && j > 2 && j < 6 && shelf(((i + 0.5) / N) * 6.2832) < -3 });
  // turf over the edge of it, out to where the land takes over
  skin(k, "grass", Array.from({ length: N }, (_, i): V3[] => { const a = (i / N) * Math.PI * 2; return [at(a, 12.2, 0.02), at(a, 14.2, 0.07), at(a, 17, 0.05), at(a, 18.8, -0.4)]; }), { closed: true, tint: TURF });
  k.cyl("mossRock", cx, water - 1.4, cz, 8.4, 8.4, 0.95, 24, { tint: 0xa8b090 }); k.cyl("river", cx, water - 0.03, cz, 8.3, 8.3, 0.03, 30, { solid: false }); lilyPads(k, cx - 3, water, cz + 4, 2, 16); lilyPads(k, cx - 3.4, water, cz - 4, 1.8, 14);
  // a stump of rock in the pool, and what hangs down from the brink
  k.cyl("mossRock", cx, water - 0.6, cz, 1.9, 1.35, 2.6, 9, { tint: 0xc8ccb0 }); for (let i = 0; i < 44; i++) { const a = k.rand(0, 6.283), h = -shelf(a); if (h < 2.2) continue; const L = k.rand(0.35, 0.85) * h, r = RIM - 0.35; limb(k, "bark", [at(a, r + 0.4, 0.05), at(a, r - 0.1, -L * 0.4), at(a + 0.01, r - 0.05, -L)], () => 0.025, 3, { solid: false, soup: false, tint: () => [0.5, 0.6, 0.3] }); }
  for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283, h = -shelf(a); if (h < 1.2 || (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > 0.7 && Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 1)) continue; const e = 0.13; ivy(k, at(a - e, RIM - 0.25, -Math.min(h, 2.6 + (i % 3))), at(a + e, RIM - 0.25, -Math.min(h, 2.6 + (i % 3))), Math.min(h, 2.6 + (i % 3)), { hang: true, thick: 1.1 }); }
  for (let i = 0; i < 26; i++) { const a = k.rand(0, 6.283); fern(k, at(a, RIM + k.rand(0.5, 2.6), 0.05), k.rand(0.4, 0.8)); }
  for (const a of [-0.35, 0.35, 1.5, -1.5]) k.lamp(at(a, 7.6, shelf(a) + 2.4), 0xe4fff0, 10, 11);
  bridge(k, [cx, 0.09, cz + RIM + 0.6], [cx, 0.09, cz - RIM - 0.6], { kind: "rope", w: 2.1 });
}

/** The way underground: cut stone that steps in toward a flat roof, a runnel down the floor, and lamps in niches on alternate sides. */
function passage(k: Kit, q: Quarry, z0: number, z1: number) {
  const m = q.wall, H = 2.4, y = DEEP; k.slab("concrete", ADIT - 1.5, ADIT + 1.5, y - 0.4, y, z0, z1, { bevel: 0, tint: shade(q.paving.tint, 0.85) }); k.slab("river", ADIT - 0.28, ADIT + 0.28, y + 0.004, y + 0.016, z0, z1, { solid: false, bevel: 0 }); k.slab(m.surf, ADIT - 1.5, ADIT + 1.5, y + H, y + H + 0.3, z0, z1, { bevel: 0, tint: m.tint });
  for (const e of [-1, 1]) { k.slab(m.surf, ADIT + e * 1.1, ADIT + e * 1.5, y - 0.4, y + H + 0.3, z0, z1, { bevel: 0, tint: m.tint }); k.slab(q.trim.surf, ADIT + e * 0.86, ADIT + e * 1.1, y + H - 0.32, y + H, z0, z1, { solid: false, bevel: 0.02, tint: q.trim.tint }); k.slab(q.dye.surf, ADIT + e * 1.07, ADIT + e * 1.1, y + 1.0, y + 1.3, z0, z1, { solid: false, bevel: 0, tint: q.dye.tint }); }
  const n = 6; for (let i = 0; i <= n; i++) { const z = z0 + 1 + ((z1 - z0 - 2) * i) / n, e = i % 2 ? 1 : -1; for (const g of [-1, 1]) k.box(q.trim.surf, ADIT + g * 1.02, y, z, 0.2, H - 0.3, 0.5, { solid: false, tint: q.trim.tint, bevel: 0.03 }); k.box(q.trim.surf, ADIT, y + H - 0.24, z, 2.2, 0.26, 0.5, { solid: false, tint: q.trim.tint, bevel: 0.03 }); if (i === n) continue; const l = z + (z1 - z0 - 2) / n / 2; k.box(q.trim.surf, ADIT + e * 0.98, y + 1.36, l, 0.26, 0.1, 0.5, { solid: false, tint: q.trim.tint, bevel: 0.02 }); k.cyl("terracotta", ADIT + e * 0.96, y + 1.46, l, 0.07, 0.12, 0.1, 9, { solid: false }); k.cyl("lampAmber", ADIT + e * 0.96, y + 1.55, l, 0.06, 0.02, 0.15, 7, { solid: false }); k.lamp([ADIT + e * 0.2, y + 1.8, l], 0xffe0bc, 12, 11); }
}

/** One city's way down: a stair by the pyramid's foot, a passage lit by two shafts, and a mouth on the shelf over the water. */
export function adit(k: Kit, q: Quarry) {
  const [a, b, c, d] = HATCH, m = q.wall; stairs(k, ADIT, DEEP, c, "z+", 2.16, -DEEP + 0.08, { m: q.trim, run: d - c }); for (const r of around([-30.6, -23.4, 14.6, 48.4], [[a, b, c + 0.3, d]])) pave(k, q, r, 0.08, 0.05);
  for (const [p, r] of [[a - 0.5, a], [b, b + 0.5]] as V2[]) { k.slab(m.surf, p, r, DEEP - 0.4, -0.02, c - 0.1, d + 0.4, { bevel: 0, tint: m.tint }); k.slab(q.trim.surf, p, r, 0, 0.95, c + 0.1, d - 0.6, { tint: q.trim.tint, bevel: 0.04 }); } k.slab(m.surf, a - 0.5, b + 0.5, DEEP + 2.4, 0.05, c - 0.3, c + 0.3, { bevel: 0, tint: m.tint }); k.slab(q.trim.surf, a - 0.5, b + 0.5, 0, 0.95, c - 0.15, c + 0.3, { tint: q.trim.tint, bevel: 0.04 }); k.slab(m.surf, a, b, DEEP - 0.4, 0, d, d + 0.4, { bevel: 0, tint: m.tint });
  const end = 7.4; passage(k, q, end, c);
  // rock behind the hole the mouth makes in the side of the pool, so there's no way in round it
  for (const [x0, x1, y0, z0] of [[-25.46, -23.2, DEEP - 0.5, 7.7], [-31, -28.54, DEEP - 0.5, 9.1], [-31, -23.2, DEEP + 2.65, 8.8], [-26.7, -23.2, DEEP + 2.65, 7.8]] as const) k.slab("mossRock", x0, x1, y0, -0.06, z0, 12.4, { tint: 0xb8bca0, bevel: 0.12 });
  // the mouth, dressed with blocks that lean in to a point
  for (const e of [-1, 1]) for (let i = 0; i < 5; i++) k.box(q.trim.surf, ADIT + e * (1.45 - Math.max(0, i - 3) * 0.2), DEEP + i * 0.52, end + 0.25, 0.7, 0.5, 0.9, { tint: q.trim.tint, bevel: 0.05 }); k.box(q.trim.surf, ADIT, DEEP + 2.4, end + 0.25, 3.8, 0.55, 1, { tint: q.trim.tint, bevel: 0.05 }); k.lamp([ADIT, DEEP + 1.7, end - 1.6], 0xd0f0e0, 8, 7);
}

/** A giant with a deck built round it. `gaps` leave the rail off where a bridge comes in: side, middle, along that side. `climb` winds a ramp up to it from the ground, `ground` lower down. */
export function perch(k: Kit, p: V3, ground: number, h: number, gaps: ["x-" | "x+" | "z-" | "z+", number][], climb = false) {
  const [x, y, z] = p, R = 2.6; jungleTree(k, [x, ground, z], { h, wide: 1.2, vines: false }); for (const [a, b, c, d] of around([-R, R, -R, R], [[-0.95, 0.95, -0.95, 0.95]])) landing(k, x + a, x + b, y, z + c, z + d, { kind: "wood" });
  const all = climb ? [...gaps, ["x+", 1.45] as const] : gaps; for (const side of ["x-", "x+", "z-", "z+"] as const) { const X = side[0] === "x", s = (side[1] === "+" ? 1 : -1) * (R - 0.05), at = (u: number): V3 => (X ? [x + s, y, z + u] : [x + u, y, z + s]); let from = -R; for (const [, m] of all.filter((g) => g[0] === side).sort((a, b) => a[1] - b[1])) { rail(k, at(from), at(m - 0.95), "wood"); from = m + 0.95; } rail(k, at(from), at(R), "wood"); }
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as V2[]) prism(k, paint("wood", 0xb89878), "x", x + a * 1.7 - 0.09, x + a * 1.7 + 0.09, [[z + b * 0.7, y - 2.4], [z + b * 0.7, y - 2.1], [z + b * 2.5, y - 0.2], [z + b * 2.5, y - 0.45]], false);
  if (!climb) return; const Q = 3.4, up = y - ground; place(k, { x, y: ground, z, yaw: -Math.PI / 2 }, () => { catwalk(k, [[Q, 0, -Q - 1.5], [Q, up * 0.27, Q], [-Q, up * 0.53, Q], [-Q, up * 0.79, -Q], [0.6, up, -Q]], 1.45, { kind: "wood", legs: -0.4 }); landing(k, 0.5, 2.4, up, -Q - 0.72, -R + 0.02, { kind: "wood", rails: ["x1", "z0"] }); });
}
