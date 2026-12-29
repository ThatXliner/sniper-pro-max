import type { Kit } from "../../kit";
import { around, paint, prism, type Rect, type V2, type V3 } from "../../parts/forms";
import { fern, ivy, jungleTree, lilyPads, VINE } from "../../parts/green";
import { hung } from "../../parts/hung";
import { crumbles, leafy } from "../../parts/loose";
import { clamp, noise } from "../../parts/ground";
import { limb, mix, skin } from "../../parts/mesh";
import { lathe, luck, stain } from "../../parts/hand";
import { rgb } from "../../parts/mesh";
import { place } from "../../parts/plan";
import { bridge, catwalk, landing, rail, stairs } from "../../parts/ways";
import { shade } from "../../steelwork";
import { board, cord, ghost, lying, rock as dressed, seen, sheet, shift, slabs, stamp, steps } from "./carve";
import { faded, ropeBridge, treeDeck } from "./dress";
import { BEASTS, DAYS } from "./pictures";
import type { Quarry } from "./temple";
import { pave } from "./town";

export const TURF = 0xd4ecb0, DEEP = -5.6, POOL: V3 = [-34, -7, 0], RIM = 10.9, ADIT = -27, HATCH: Rect = [ADIT - 1.1, ADIT + 1.1, 37, 45.1];
/** What flies out of a giant when it's shot, and out of a bush. */
export const JUNGLE = { leaf: 0.46, many: 210 }, BUSH = { leaf: 0.24, many: 50, times: 3 };
/** Height of the shelf round the pool at an angle, 0 toward the plaza: level on that side, then a path up to the brink either way. */
export const shelf = (a: number) => { const d = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); return mix(DEEP, -0.02, clamp((d - 1.35) / 1.62)); };

/** The cenote: a hole in the limestone with water at the bottom, a shelf round it, and a way in from each city's tunnel. */
export function cenote(k: Kit) {
  const [cx, water, cz] = POOL, N = 60, at = (a: number, r: number, y: number): V3 => [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r], rough = (i: number, j: number) => (noise((i % N) / 2.7, j * 1.9) - 0.5) * 1.3, mouthy = (i: number) => { const a = ((i + 0.5) / N) * Math.PI * 2, d = Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); return d > 0.68 && d < 1.02; };
  const rock = (i: number, j: number): V3 => { const v = 0.62 + 0.5 * noise(i / 3, j / 1.3) - (j < 4 ? 0.12 : 0); return [v, v * 1.02, v * 0.88]; };
  const column = (i: number): V3[] => { const a = (i / N) * Math.PI * 2, s = shelf(a), p = (r: number, y: number, j: number) => at(a, r + rough(i, j) * (j > 2 && j < 7 ? 1 : 0), y), h = -s, wall = [0.02, 0.3, 0.62, 0.86].map((t, j) => p(RIM + 0.1 + Math.sin(t * 3) * Math.min(0.9, h * 0.3), s + h * t, 3 + j)); return [at(a, 7.6, water - 1), at(a, 8, water + 0.3), at(a, 8.2, s), ...wall, at(a, RIM - 0.15, -0.02), at(a, RIM + 1.1, 0.1), at(a, RIM + 1.9 + rough(i, 9) * 0.6, 0.03)]; };
  const P = Array.from({ length: N }, (_, i) => column(i)); stain(k, () => skin(k, "mossRock", P, { closed: true, flip: false, crease: 0.55, tint: rock, skip: (i, j) => mouthy(i) && j > 2 && j < 6 && shelf(((i + 0.5) / N) * 6.2832) < -3 }), damp);
  // turf over the edge of it, out to where the land takes over
  skin(k, "grass", Array.from({ length: N }, (_, i): V3[] => { const a = (i / N) * Math.PI * 2; return [at(a, 12.2, 0.02), at(a, 14.2, 0.07), at(a, 17, 0.05), at(a, 18.8, -0.4)]; }), { closed: true, tint: TURF });
  k.cyl("mossRock", cx, water - 1.4, cz, 8.4, 8.4, 0.95, 24, { tint: 0xa8b090 }); k.cyl("river", cx, water - 0.03, cz, 8.3, 8.3, 0.03, 30, { solid: false }); lilyPads(k, cx - 3, water, cz + 4, 2, 16); lilyPads(k, cx - 3.4, water, cz - 4, 1.8, 14);
  // a stump of rock in the pool, and what hangs down from the brink
  k.cyl("mossRock", cx, water - 0.6, cz, 1.9, 1.35, 2.6, 9, { tint: 0xc8ccb0 }); for (let i = 0; i < 44; i++) { const a = k.rand(0, 6.283), h = -shelf(a); if (h < 2.2) continue; const L = k.rand(0.35, 0.85) * h, r = RIM - 0.35; hung(k, at(a, r + 0.4, 0.05), () => limb(k, "bark", [at(a, r + 0.4, 0.05), at(a, r - 0.1, -L * 0.4), at(a + 0.01, r - 0.05, -L)], () => 0.025, 3, { solid: false, soup: false, tint: () => [0.5, 0.6, 0.3] }), VINE); }
  for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283, h = -shelf(a); if (h < 1.2 || (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > 0.7 && Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 1)) continue; const e = 0.13; ivy(k, at(a - e, RIM - 0.25, -Math.min(h, 2.6 + (i % 3))), at(a + e, RIM - 0.25, -Math.min(h, 2.6 + (i % 3))), Math.min(h, 2.6 + (i % 3)), { hang: true, thick: 1.1 }); }
  for (let i = 0; i < 26; i++) { const a = k.rand(0, 6.283); fern(k, at(a, RIM + k.rand(0.5, 2.6), 0.05), k.rand(0.4, 0.8)); }
  for (const a of [-0.35, 0.35, 1.5, -1.5]) k.lamp(at(a, 7.6, shelf(a) + 2.4), 0xe4fff0, 10, 11);
  ropeBridge(k, () => bridge(k, [cx, 0.09, cz + RIM + 0.6], [cx, 0.09, cz - RIM - 0.6], { kind: "rope", w: 2.1 }), [cx, 0.09, cz + RIM + 0.6], [cx, 0.09, cz - RIM - 0.6], 2.1);
}

/** The way underground: cut stone that steps in toward a flat roof, a runnel down the floor, and lamps in niches on alternate sides. */
function passage(k: Kit, q: Quarry, z0: number, z1: number) {
  const m = q.wall, H = 2.4, y = DEEP; k.slab("concrete", ADIT - 1.5, ADIT + 1.5, y - 0.4, y, z0, z1, { bevel: 0, tint: shade(q.paving.tint, 0.85), draw: { min: [0.4, 0, 0], max: [-0.4, 0, 0] } }); k.slab("river", ADIT - 0.28, ADIT + 0.28, y + 0.004, y + 0.016, z0, z1, { solid: false, bevel: 0 }); k.slab(m.surf, ADIT - 1.5, ADIT + 1.5, y + H, y + H + 0.3, z0, z1, { bevel: 0, tint: m.tint });
  for (const e of [-1, 1]) { k.slab(m.surf, ADIT + e * 1.1, ADIT + e * 1.5, y - 0.4, y + H + 0.3, z0, z1, { bevel: 0, tint: m.tint }); k.slab(q.trim.surf, ADIT + e * 0.86, ADIT + e * 1.1, y + H - 0.32, y + H, z0, z1, { solid: false, bevel: 0.02, tint: q.trim.tint }); ghost(k, () => k.slab(q.dye.surf, ADIT + e * 1.07, ADIT + e * 1.1, y + 1.0, y + 1.3, z0, z1, { solid: false, bevel: 0, tint: q.dye.tint })); }
  underground(k, q, z0, z1); crumbles(k, [ADIT - 1.1, y + H, z0], [ADIT + 1.1, y + H + 0.3, z1]); for (const e of [-1, 1]) crumbles(k, [ADIT + (e > 0 ? 1.1 : -1.4), y, z0], [ADIT + (e > 0 ? 1.4 : -1.1), y + H, z1]);
  const n = 6; for (let i = 0; i <= n; i++) { const z = z0 + 1 + ((z1 - z0 - 2) * i) / n, e = i % 2 ? 1 : -1; for (const g of [-1, 1]) k.box(q.trim.surf, ADIT + g * 1.02, y, z, 0.2, H - 0.3, 0.5, { solid: false, tint: q.trim.tint, bevel: 0.03 }); k.box(q.trim.surf, ADIT, y + H - 0.24, z, 2.2, 0.26, 0.5, { solid: false, tint: q.trim.tint, bevel: 0.03 }); if (i === n) continue; const l = z + (z1 - z0 - 2) / n / 2; k.box(q.trim.surf, ADIT + e * 0.98, y + 1.36, l, 0.26, 0.1, 0.5, { solid: false, tint: q.trim.tint, bevel: 0.02 }); ghost(k, () => { k.cyl("terracotta", ADIT + e * 0.96, y + 1.46, l, 0.07, 0.12, 0.1, 9, { solid: false }); k.cyl("lampAmber", ADIT + e * 0.96, y + 1.55, l, 0.06, 0.02, 0.15, 7, { solid: false }); }); seen(k, (g) => oilLamp(g, [ADIT + e * 0.96, y + 1.46, l], -e)); k.lamp([ADIT + e * 0.2, y + 1.8, l], 0xffe0bc, 12, 11); }
}

/** One city's way down: a stair by the pyramid's foot, a passage lit by two shafts, and a mouth on the shelf over the water. */
export function adit(k: Kit, q: Quarry) {
  const [a, b, c, d] = HATCH, m = q.wall; steps(k, [0, 1], () => stairs(k, ADIT, DEEP, c, "z+", 2.16, -DEEP + 0.08, { m: q.trim, run: d - c }), () => true); for (const r of around([-30.6, -23.4, 14.6, 48.4], [[a, b, c + 0.3, d]])) pave(k, q, r, 0.08, 0.05);
  for (const [p, r] of [[a - 0.5, a], [b, b + 0.5]] as V2[]) { k.slab(m.surf, p, r, DEEP - 0.4, -0.02, c - 0.1, d + 0.4, { bevel: 0, tint: m.tint }); k.slab(q.trim.surf, p, r, 0, 0.95, c + 0.1, d - 0.6, { tint: q.trim.tint, bevel: 0.04 }); } k.slab(m.surf, a - 0.5, b + 0.5, DEEP + 2.4, 0.05, c - 0.3, c + 0.3, { bevel: 0, tint: m.tint }); k.slab(q.trim.surf, a - 0.5, b + 0.5, 0, 0.95, c - 0.15, c + 0.3, { tint: q.trim.tint, bevel: 0.04 }); k.slab(m.surf, a, b, DEEP - 0.4, 0, d, d + 0.4, { bevel: 0, tint: m.tint });
  const end = 7.4; passage(k, q, end, c);
  // rock behind the hole the mouth makes in the side of the pool, so there's no way in round it
  for (const [x0, x1, y0, z0] of [[-25.46, -23.2, DEEP - 0.5, 7.7], [-31, -28.54, DEEP - 0.5, 9.1], [-31, -23.2, DEEP + 2.65, 8.8], [-26.7, -23.2, DEEP + 2.65, 7.8]] as const) k.slab("mossRock", x0, x1, y0, -0.06, z0, 12.4, { tint: 0xb8bca0, bevel: 0.12 });
  // the mouth, dressed with blocks that lean in to a point
  ghost(k, () => { for (const e of [-1, 1]) for (let i = 0; i < 5; i++) k.box(q.trim.surf, ADIT + e * (1.45 - Math.max(0, i - 3) * 0.2), DEEP + i * 0.52, end + 0.25, 0.7, 0.5, 0.9, { tint: q.trim.tint, bevel: 0.05 }); k.box(q.trim.surf, ADIT, DEEP + 2.4, end + 0.25, 3.8, 0.55, 1, { tint: q.trim.tint, bevel: 0.05 }); }); mouth(k, q, end); k.lamp([ADIT, DEEP + 1.7, end - 1.6], 0xd0f0e0, 8, 7);
}

/** A giant with a deck built round it. `gaps` leave the rail off where a bridge comes in: side, middle, along that side. `climb` winds a ramp up to it from the ground, `ground` lower down. */
export function perch(k: Kit, p: V3, ground: number, h: number, gaps: ["x-" | "x+" | "z-" | "z+", number][], climb = false) {
  const [x, y, z] = p, R = 2.6; leafy(k, () => jungleTree(k, [x, ground, z], { h, wide: 1.2, vines: false }), JUNGLE); treeDeck(k, () => { for (const [a, b, c, d] of around([-R, R, -R, R], [[-0.95, 0.95, -0.95, 0.95]])) landing(k, x + a, x + b, y, z + c, z + d, { kind: "wood" }); }, x, y, z, R, 0.95);
  const all = climb ? [...gaps, ["x+", 1.45] as const] : gaps; for (const side of ["x-", "x+", "z-", "z+"] as const) { const X = side[0] === "x", s = (side[1] === "+" ? 1 : -1) * (R - 0.05), at = (u: number): V3 => (X ? [x + s, y, z + u] : [x + u, y, z + s]); let from = -R; for (const [, m] of all.filter((g) => g[0] === side).sort((a, b) => a[1] - b[1])) { rail(k, at(from), at(m - 0.95), "wood"); from = m + 0.95; } rail(k, at(from), at(R), "wood"); }
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as V2[]) prism(k, paint("wood", 0xb89878), "x", x + a * 1.7 - 0.09, x + a * 1.7 + 0.09, [[z + b * 0.7, y - 2.4], [z + b * 0.7, y - 2.1], [z + b * 2.5, y - 0.2], [z + b * 2.5, y - 0.45]], false);
  if (!climb) return; const Q = 3.4, up = y - ground; place(k, { x, y: ground, z, yaw: -Math.PI / 2 }, () => { catwalk(k, [[Q, 0, -Q - 1.5], [Q, up * 0.27, Q], [-Q, up * 0.53, Q], [-Q, up * 0.79, -Q], [0.6, up, -Q]], 1.45, { kind: "wood", legs: -0.4 }); landing(k, 0.5, 2.4, up, -Q - 0.72, -R + 0.02, { kind: "wood", rails: ["x1", "z0"] }); });
}


// ---------------------------------------------------------------- how it's drawn

/** The pool has stood higher and lower: black and slimy near the water, a pale line where it was for years, and long wet streaks below the brink. */
function damp(p: V3, n: V3): V3 { const h = p[1] - POOL[1], w = noise(p[0] * 0.8 + 5, p[2] * 0.8), a = Math.atan2(p[2], p[0] - POOL[0]), run = Math.max(0, noise(a * 9, 3.3) - 0.5) * 2 * clamp(-p[1] / 2) * (1 - Math.abs(n[1])); if (h < 0.75) return [0.42, 0.5, 0.36]; if (h < 1.35 + w * 0.5) return [1.22, 1.2, 1.1]; const f = (0.86 + 0.3 * w) * (1 - 0.45 * run); return [f, f, f * 0.94]; }

/** A clay saucer with a lip, a pool of oil and a wick: the niche behind it is black with smoke. */
function oilLamp(g: Kit, p: V3, out: number) { lathe(g, "terracotta", p, [[0.05, 0], [0.1, 0.05], [0.115, 0.085], [0.1, 0.085], [0.07, 0.055], [0, 0.05]], { seg: 10, tint: (_u, j) => (j > 3 ? [0.25, 0.2, 0.16] : [1, 0.86, 0.74]) }); lathe(g, "lampAmber", [p[0] + out * 0.05, p[1] + 0.075, p[2]], [[0.008, 0], [0.026, 0.035], [0.02, 0.075], [0, 0.15]], { seg: 6 }); }

/** Between one rib and the next: a painted line with the days of a year in it, one large beast to walk past, wet flags on the floor and roots that found a way in. */
function underground(k: Kit, q: Quarry, z0: number, z1: number) {
  const y = DEEP, n = 6, bay = (z1 - z0 - 2) / n; seen(k, (g) => {
    const l = luck([ADIT, y, z0], 71); for (const e of [-1, 1]) slabs(g, "limewash", lying([ADIT + (e > 0 ? 1.1 : -0.3), y + 0.004, z0 + 0.3]), 0.8, z1 - z0 - 0.6, 0.8, 1.05, shade(q.paving.tint, 0.62), { up: 0.004, rim: 0, vary: 0.16, green: 0.5 });
    for (const e of [-1, 1]) for (let i = 0; i < n; i++) {
      const a = z0 + 1.25 + bay * i, b = a + bay - 0.5, m = (a + b) / 2, lamp = e === (i % 2 ? 1 : -1), at = board({ k: g, side: e > 0 ? "x-" : "x+", at: ADIT + e * 1.1 }, m, y, 0.008), w = (b - a) / 2; sheet(g, "limewash", at, -w, w, 0.95, 1.32, 5, 1, faded(q.dye.tint, shade(q.wall.tint, 0.72)));
      if (lamp) for (const s of [-1, 1]) stamp(g, shift(at, s * 1.05, 0.98), DAYS[Math.floor(l(0, 6))]!, { cell: 0.052, deep: 0.03, tint: q.trim.tint, green: 0.3 }); else { const pic = BEASTS[(i + (e > 0 ? 3 : 0)) % BEASTS.length]!, cell = 1.05 / pic.rows.length; stamp(g, shift(at, 0, 0.62), pic, { cell, deep: 0.05, tint: q.trim.tint, flip: l.one(2), green: 0.5 }); }
      if (lamp) { const c = rgb(0x1c1a16); sheet(g, "limewash", shift(at, 0, 0, 0.004), -0.13, 0.13, 1.5, 2.05, 1, 1, (_p, _x, v) => (v ? rgb(q.wall.tint, 0.5) : c)); }
    }
    for (let i = 0; i < 9; i++) { const e = l.one(2) ? 1 : -1, z = l(z0 + 1.5, z1 - 1), x = ADIT + e * l(0.5, 0.82), L = l(0.25, 0.75); cord(g, [[x, y + 2.42, z], [x + l(-0.05, 0.05), y + 2.4 - L * 0.5, z + l(-0.06, 0.06)], [x + e * 0.05, y + 2.4 - L, z + l(-0.1, 0.1)]], l(0.008, 0.02), 0x5a4a38, 3, "bark"); }
  });
}
/** The way in from the pool: mossy blocks that lean in, a great lintel with a face on it, and boulders packed in the hole on either side. */
function mouth(k: Kit, q: Quarry, end: number) {
  seen(k, (g) => {
    const tint = q.trim.tint, l = luck([ADIT, DEEP, end], 72); for (const e of [-1, 1]) for (let i = 0; i < 5; i++) dressed(g, [ADIT + e * (1.432 - Math.max(0, i - 3) * 0.2), DEEP + i * 0.52 - (i ? 0 : 0.15), end + 0.25 + l(-0.03, 0.03)], 0.7, i ? 0.52 : 0.67, 0.9, shade(tint, l(0.82, 1)), { foot: i > 0, topless: i < 4, round: 0.07, rim: 0.045, green: 0.7 });
    dressed(g, [ADIT, DEEP + 2.42, end + 0.25], 3.8, 0.55, 1, shade(tint, 0.96), { foot: true, under: true, round: 0.08, rim: 0.06, green: 0.7 }); const f = board({ k: g, side: "z-", at: end - 0.25 }, ADIT, DEEP + 2.5, -0.01); for (let i = 0; i < 5; i++) stamp(g, shift(f, (i - 2) * 0.62, 0.02), DAYS[(i + 2) % 6]!, { cell: 0.06, deep: 0.045, tint, green: 0.5 });
    for (const [x, y, z, w, h, d] of [[-29.35, DEEP - 0.6, 8.6, 1.5, 1.7, 1.3], [-29.5, DEEP + 1.0, 8.9, 1.4, 1.5, 1.2], [-29.2, DEEP + 2.35, 8.9, 1.5, 1.4, 1.2], [-24.75, DEEP - 0.6, 7.55, 1.3, 1.6, 1.2], [-24.6, DEEP + 0.9, 7.7, 1.3, 1.6, 1.1], [-24.9, DEEP + 2.4, 8.0, 1.5, 1.3, 1.2]] as const) dressed(g, [x, y, z], w, h, d, 0xc8ccb0, { s: "mossRock", yaw: l(-0.3, 0.3), round: 0.32, rim: 0.28, foot: true, taper: 0.06, plain: true, low: 0.6 });
  });
}
