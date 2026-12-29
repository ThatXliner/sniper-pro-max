import type { Kit } from "../../kit";
import { around, on, paint, prism, sign, spot, type Face, type Paint, type Rect, type V2, type V3 } from "../../parts/forms";
import { lathe, luck } from "../../parts/hand";
import { crumbles, ware } from "../../parts/loose";
import { rgb } from "../../parts/mesh";
import { weeds } from "../../parts/used";
import type { Spot } from "../../parts/plan";
import { stairs } from "../../parts/ways";
import { shade } from "../../steelwork";
import { age, board, cord, flake, ghost, lying, quad, rock, seen, shed, sheet, shift, slabs, slope, stamp, steps } from "./carve";
import { ball, basket, faded, fretShape, jar, kingstone, mark, mat, mural, offerings, panel, peel, serpent } from "./dress";
import { BEASTS, SUN } from "./pictures";

/** What one city was built of: its wall stone, the dressed stone round edges, and what's left of its paint. */
export interface Quarry { wall: Paint; trim: Paint; dye: Paint; paving: Paint; /** colour of the big blocks: warmer than the trim, like the steps */ block: number; /** stucco still on some of its terraces */ stucco?: Paint }
export const TIER = 2, STEP = 1.7, TIERS = 6, HALF = 17, MID = 50, TOP = TIER * TIERS, CLIMB = 17, WAY = 50.67;
/** Half the width of a tier, counted from the ground. */
export const halfOf = (i: number) => HALF - STEP * i;

/** One mark in a band both cities put on everything: a curl or a bead, by its number `i`. */
export function fret(f: Face, u: number, y: number, s: number, m: Paint, turn: 1 | -1 = 1, i = 0, out?: number) { ghost(f.k, () => fretShape(f, u, y, s, m, turn)); mark(f, u, y, s, m, i, out); }
/** The same place in a wall with a sunk panel round it. `w` across, and its foot at `y0`. */
export function tablet(f: Face, u: number, y: number, s: number, m: Paint, turn: 1 | -1, w: number, y0: number, h: number, floor: Paint, trim: Paint, which: number, near = true) { ghost(f.k, () => fretShape(f, u, y, s, m, turn)); if (w > 0.9) panel(f, u, y0, w, h, floor, trim, which, near); }
/** A carved standing stone with a rounded head. Cover for one. */
export function stela(k: Kit, x: number, y: number, z: number, yaw: number, q: Quarry, high = 2.7) { ghost(k, () => stelaShape(k, x, y, z, yaw, q, high)); kingstone(k, x, y, z, yaw, q, high); }
export function stelaShape(k: Kit, x: number, y: number, z: number, yaw: number, q: Quarry, high: number) {
  k.box(q.wall.surf, x, y - 0.3, z, 1.25, high, 0.55, { yaw, tint: q.wall.tint, bevel: 0.08 }); k.box(q.trim.surf, x, y + high - 0.34, z, 0.95, 0.24, 0.5, { yaw, tint: q.trim.tint, bevel: 0.08 }); k.box(q.trim.surf, x, y - 0.1, z, 1.7, 0.28, 1, { yaw, tint: shade(q.trim.tint, 0.9), bevel: 0.04 });
  const c = Math.cos(yaw), s = Math.sin(yaw); for (const g of [-1, 1]) for (const [u, v, w, h] of [[0, 0.4, 0.9, 0.08], [0, high - 0.75, 0.9, 0.08], [-0.42, 0.4, 0.08, high - 1.1], [0.42, 0.4, 0.08, high - 1.1], [0, 0.75, 0.5, 0.1], [-0.2, 0.75, 0.1, 0.5], [0.06, 1.2, 0.56, 0.1], [0.26, 0.98, 0.1, 0.3], [0, 1.5, 0.3, 0.3]] as const) if (v < high - 0.6) k.box(q.trim.surf, x + c * u + s * g * 0.29, y + v, z - s * u + c * g * 0.29, w, h, 0.05, { yaw, solid: false, bevel: 0, tint: q.trim.tint });
}

/** The pyramid at z 50, climbed up the front, up the terraces, or up a stair inside it from a door at the back. Its temple has a painted band, a roof to stand on, and a comb over that. */
export function pyramid(k: Kit, q: Quarry): { doors: Spot[]; gaps: Spot[] } {
  const inside = 1.3, foot = MID + 12, G = CLIMB / TOP;
  for (let i = 0; i < TIERS; i++) {
    const h = halfOf(i), y = i * TIER, wall = i % 2 && q.stucco ? q.stucco : q.wall, holes: Rect[] = [[-inside, inside, foot - (y + TIER) * G, Math.min(foot + 0.01, foot - (y - 2.7) * G)]]; if (i > 3) for (const e of [-1, 1]) holes.push([Math.min(e * inside, e * h), Math.max(e * inside, e * h), WAY - 1, WAY + 1]); if (i < 2) holes.push([-4, 4, foot, foot + 2.6], [-1.15, 1.15, foot + 2.6, MID + h + 0.1]);
    const edge = (v: number, w: number) => Math.abs(v - w) < 1e-4; shed(k, () => { for (const [a, b, c, d] of around([-h, h, MID - h, MID + h], holes)) k.slab(wall.surf, a, b, y - (i ? 0 : 0.6), y + TIER, c, d, { bevel: 0, tint: shade(wall.tint, 1 - (i % 2) * 0.05), draw: i === 1 && edge(d, holes[0]![2]) ? { max: [0, 0, 0.018] } : undefined }); }, (x, _y, z, nx, _ny, nz) => (nx > 0.9 && edge(x, h)) || (nx < -0.9 && edge(x, -h)) || (nz > 0.9 && edge(z, MID + h)) || (nz < -0.9 && edge(z, MID - h)));
    skinOf(k, q, i, h, y, !!(i % 2 && q.stucco)); for (const e of [-1, 1]) { crumbles(k, [e > 0 ? h - 0.3 : -h, y, MID - h], [e > 0 ? h : 0.3 - h, y + TIER, MID + h]); crumbles(k, [-h, y, MID + (e > 0 ? h - 0.3 : -h)], [h, y + TIER, MID + (e > 0 ? h : 0.3 - h)]); }
    // a moulding round the top of each tier, a plinth round its foot, and carved panels between
    for (const side of ["x-", "x+", "z-", "z+"] as const) {
      const f: Face = { k, side, at: side[0] === "x" ? sign(side) * h : MID + sign(side) * h }, m = side[0] === "x" ? MID : 0, front = side === "z-", back = side === "z+" && i < 2;
      const run = (y0: number, high: number, o: number, deep: number, t: Paint) => { const n = Math.round(h * 2 / 2.1), p = (h * 2) / n; for (let j = 0; j < n; j++) { const u = m - h + p * (j + 0.5); if ((front && Math.abs(u) < 2.9) || (back && Math.abs(u) < 2.3) || (i > 3 && side[0] === "x" && Math.abs(u - WAY) < 1 + p / 2)) continue; const tint = shade(t.tint, k.rand(0.88, 1.05)); ghost(k, () => on(f, t.surf, u, y + y0, o, p - 0.02, high, deep, { tint, bevel: 0 })); course(f, u, y + y0, o + deep / 2, p - 0.02, high, tint, y0 > 0, i); } };
      run(TIER - 0.24, 0.245, 0.07, 0.2, q.trim); run(0, 0.22, 0.06, 0.14, q.trim); if (i < 5) for (let u = -h + 2.2; u <= h - 2; u += 3.4) if ((!front || Math.abs(u) > 4.4) && (!back || Math.abs(u) > 3.4) && (i < 4 || side[0] === "z" || Math.abs(m + u - WAY) > 1.7) && k.rand() < 0.8) tablet(f, m + u, y + 0.5, 0.95, i % 2 ? q.trim : q.dye, u < 0 ? -1 : 1, Math.min(2.7, front ? 2 * (Math.abs(u) - 3) : back ? 2 * (Math.abs(u) - 2.6) : i > 3 && side[0] === "x" ? 2 * (Math.abs(m + u - WAY) - 1.45) : 9), y + 0.34, 1.3, i % 2 && q.stucco ? q.paving : q.dye, q.trim, Math.round((u + h) / 3.4) + i * 2 + (side[0] === "x" ? 4 : 0) + (side[1] === "+" ? 9 : 0), i < 2);
    }
    ghost(k, () => k.slab(q.paving.surf, -h + 0.02, h - 0.02, y + TIER - 0.001, y + TIER + 0.001, MID - h + 0.02, MID - h + STEP, { solid: false, bevel: 0, tint: q.paving.tint })); if (i < 5) seen(k, (g) => { for (const [x, z, w, d] of [[h, MID - h, h * 2, STEP - 0.05], [h, MID + h - STEP + 0.05, h * 2, STEP - 0.05], [h, MID - h + STEP, STEP - 0.05, h * 2 - STEP * 2], [-h + STEP - 0.05, MID - h + STEP, STEP - 0.05, h * 2 - STEP * 2]] as const) slabs(g, q.paving.surf, lying([x, y + TIER + 0.004, z]), w, d, w > d ? 1.9 : 1.62, w > d ? 1.62 : 1.9, shade(q.paving.tint, 0.94), { up: 0.004, rim: 0, vary: 0.16, green: 0.5, skip: (a, b) => { const X = x - a, Z = z + b; return (Math.abs(X) < 3.6 && Z < MID - h + STEP) || (Math.abs(X) < 2.7 && Z > MID + 9 && i < 2) || (i === 3 && Math.abs(Z - WAY) < 1.8); } }); });
  }
  // half way up the inner stair, a passage out to the terrace on either side
  for (const e of [-1, 1]) { const x0 = Math.min(e * inside, e * halfOf(5)), x1 = Math.max(e * inside, e * halfOf(5)); k.slab(q.wall.surf, x0, x1, 10.5, TOP, WAY - 1, WAY + 1, { bevel: 0, tint: q.wall.tint, draw: e > 0 ? { max: [-0.018, 0, 0] } : { min: [0.018, 0, 0] } }); k.lamp([e * 5, 9.7, WAY], 0xffc080, 8, 7); const f: Face = { k, side: e > 0 ? "x+" : "x-", at: e * halfOf(4) }; on(f, q.trim.surf, WAY, 10, -0.2, 3.2, 0.42, 0.9, { tint: q.trim.tint, solid: true, bevel: 0.04 }); for (const g of [-1, 1]) on(f, q.trim.surf, WAY + g * 1.2, 8, 0.05, 0.4, 2, 0.3, { tint: q.trim.tint, bevel: 0.03 }); }
  // the great stair, with a slope either side that ends in a carved block
  const z0 = MID - halfOf(5) - CLIMB; steps(k, [0, 1], () => stairs(k, 0, 0, z0, "z+", 5.4, TOP, { run: CLIMB, m: paint(q.wall.surf, shade(q.wall.tint, 1.02)) }), () => true);
  for (const e of [-1, 1]) { ghost(k, () => prism(k, q.trim, "x", e * 3.1 - 0.4, e * 3.1 + 0.4, [[z0 - 0.4, -0.3], [z0 - 0.4, 0.45], [z0 + CLIMB, TOP + 0.45], [z0 + CLIMB, 0]])); balustrade(k, q, e, z0); serpent(k, e * 3.1, 0, z0 - 0.8, q); ghost(k, () => { k.box(q.wall.surf, e * 3.1, -0.2, z0 - 0.8, 1.2, 1.35, 1.2, { tint: q.wall.tint, bevel: 0.05 }); k.box(q.dye.surf, e * 3.1, 0.35, z0 - 0.8, 1.26, 0.4, 1.26, { solid: false, tint: q.dye.tint, bevel: 0.02 }); k.box(q.trim.surf, e * 3.1, 1.15, z0 - 0.8, 1.34, 0.14, 1.34, { tint: q.trim.tint }); }); }
  // the stair inside, and its door at the back
  steps(k, [0, -1], () => stairs(k, 0, 0, foot, "z-", inside * 2 - 0.02, TOP, { run: CLIMB, m: paint(q.wall.surf, shade(q.wall.tint, 0.94)) }), (z) => Math.abs(z - WAY) > 1.4);
  const B = MID + HALF; for (const e of [-1, 1]) { k.slab(q.wall.surf, e * 1.15, e * 2.5, -0.3, 4, B, B + 1.5, { tint: q.wall.tint, bevel: 0.04 }); k.slab(q.wall.surf, e * 1.15, e * 2.5, 2, 4, B - STEP, B, { tint: q.wall.tint, bevel: 0 }); } k.slab(q.trim.surf, -2.7, 2.7, 2.55, 3.05, B - STEP, B + 1.7, { tint: q.trim.tint, bevel: 0.03 }); k.slab(q.wall.surf, -2.5, 2.5, 3.05, 4, B - STEP, B + 1.5, { tint: q.wall.tint, bevel: 0 }); for (const e of [-1, 1]) tablet({ k, side: "z+", at: B + 1.5 }, e * 1.2, 3.12, 0.82, q.dye, e as 1 | -1, 1.3, 3.07, 0.92, q.dye, q.trim, 1);
  for (const [y, z] of [[2.9, foot + 1.2], [5.2, foot - 4], [9, foot - 9.5]] as const) { k.lamp([0, y, z], 0xffdcb4, 14, 11); }
  for (const e of [-1, 1]) for (const z of [foot + 0.4, foot - 5.6, foot - 11.2]) { const y = Math.max(0, (foot - z) / G) + 1.55; k.box("rust", e * (z > foot ? 3.9 : 1.22), y, z, 0.12, 0.08, 0.26, { solid: false, bevel: 0 }); k.cyl("lampAmber", e * (z > foot ? 3.78 : 1.14), y + 0.08, z, 0.05, 0.02, 0.16, 7, { solid: false }); }
  ghost(k, () => k.box(q.trim.surf, -2.9, 0, foot + 1.3, 1.1, 0.8, 1.6, { tint: q.trim.tint })); altar(k, q, -2.9, 0, foot + 1.3, 1.1, 0.8, 1.6); seen(k, (g) => { const l = luck([-2.9, 0, foot], 8); basket(g, [-3.6, 0, foot + 0.4], 0.24, 0.3, l); jar(g, "jar", [3.5, 0, foot + 0.5], 0.2, 0.46, l, { tint: 0xb0603c, seg: 10 }); jar(g, "jar", [3.1, 0, foot + 0.35], 0.15, 0.32, l, { tint: 0xc88a58, seg: 9 }); offerings(g, [-2.55, 0.81, foot + 1.3], Math.PI / 2, 1.4, l, true); mat(g, lying([2.9, 0.012, foot + 1.2], 0.2), 1.1, 1.5, l); }); ware(k, "antique_ceramic_vase_01", -2.9, 0.8, foot + 1.0); ware(k, "jug_01", -2.8, 0.8, foot + 1.6, 1);
  return temple(k, q);
}

function temple(k: Kit, q: Quarry) {
  const y = TOP, W = 5.2, F = 42.7, B = 51.4, T = 0.7, H = 3.4, f: Face = { k, side: "z-", at: F }, doors: Spot[] = [], gaps: Spot[] = [], roof = y + H + 0.5;
  k.wall(q.wall.surf, "x", F + T / 2, -W, W, y, y + H, T, [-3.2, 0, 3.2].map((at) => ({ at, w: 1.5, h: 2.5 })), { tint: q.wall.tint }); k.wall(q.wall.surf, "x", B - T / 2, -W, W, y, y + H, T, [{ at: 0, w: 1.6, h: 2.5 }], { tint: q.wall.tint });
  for (const e of [-1, 1]) k.wall(q.wall.surf, "z", e * (W - T / 2), F + T, B - T, y, y + H, T, [{ at: 46.6, w: 1.4, h: 2.4 }], { tint: q.wall.tint }); for (const at of [-3.2, 0, 3.2]) doors.push({ at: [at, y, F + T], out: [0, -1], kind: "door" });
  shed(k, () => k.slab(q.trim.surf, -W - 0.35, W + 0.35, y + H, roof, F - 0.35, B + 0.35, { tint: q.trim.tint, bevel: 0.04 }), (_x, h, _z, _nx, ny) => ny > 0.9 && h > roof - 0.001);
  for (const side of ["x-", "x+", "z-", "z+"] as const) { const X = side[0] === "x", g: Face = { k, side, at: X ? sign(side) * W : sign(side) < 0 ? F : B }, m = X ? (F + B) / 2 : 0, h = X ? (B - F) / 2 : W; on(g, q.dye.surf, m, y + H - 0.78, 0.04, h * 2, 0.72, 0.1, { tint: q.dye.tint }); for (let u = -h + 0.8, j = 0; u < h - 0.3; u += 1.5, j++) fret(g, m + u, y + H - 0.7, 0.56, q.trim, u < 0 ? -1 : 1, j, 0.086); peel(g, m - h, m + h, y + H - 0.78, y + H - 0.06, q.wall, 0.097); on(g, q.trim.surf, m, y + H - 0.92, 0.07, h * 2 + 0.1, 0.14, 0.18, { tint: q.trim.tint }); }
  for (const at of [-3.2, 0, 3.2]) for (const e of [-1, 1]) on(f, q.trim.surf, at + e * 0.88, y, 0.05, 0.26, 2.5, 0.14, { tint: q.trim.tint });
  // the comb: two storeys of openings with nothing behind them, seen from everywhere
  k.wall(q.wall.surf, "x", 48.4, -4.2, 4.2, roof, roof + 2.2, 0.8, [-2.8, -0.95, 0.95, 2.8].map((at) => ({ at, w: 0.8, h: 1.25, sill: 0.5 })), { tint: q.wall.tint }); k.wall(q.dye.surf, "x", 48.4, -3.3, 3.3, roof + 2.2, roof + 4, 0.7, [-1.7, 0, 1.7].map((at) => ({ at, w: 0.7, h: 0.95, sill: 0.4 })), { tint: q.dye.tint }); for (const [w, h, d] of [[4.4, 2.1, 1], [3.5, 3.95, 0.9]] as const) k.box(q.trim.surf, 0, roof + h, 48.4, w * 2, 0.2, d, { tint: q.trim.tint, bevel: 0.03 }); prism(k, q.trim, "x", -3.5, 3.5, [[47.96, roof + 4.14], [48.84, roof + 4.14], [48.4, roof + 5]]);
  for (const e of [-1, 1]) { const m = e * (W + 0.065); prism(k, q.trim, "z", F + 0.17, F + 3, [[m - 0.265, roof + 0.9], [m + 0.265, roof + 0.9], [m, roof + 1.45]]); k.slab(q.wall.surf, e * (W - 0.2), e * (W + 0.33), roof, roof + 0.92, F - 0.33, F + 3, { tint: q.wall.tint, bevel: 0.03 }); } for (const [u, w] of [[-4.3, 1.9], [-1.2, 1.15], [1.2, 1.15], [4.3, 1.9]] as const) { k.box(q.wall.surf, u, roof, F - 0.08, w, 0.92, 0.5, { tint: q.wall.tint, bevel: 0.03 }); prism(k, q.trim, "x", u - w / 2, u + w / 2, [[F - 0.33, roof + 0.9], [F + 0.17, roof + 0.9], [F - 0.08, roof + 1.45]]); } for (const u of [-2.3, 0, 2.3]) gaps.push({ at: [u, roof, F + 0.5], out: [0, -1], kind: "gap" });
  inTemple(k, q, y, roof);
  // blocks to climb onto the roof by, and low walls round the hole the inner stair comes up
  for (const e of [-1, 1]) { k.slab(q.wall.surf, e * W, e * (W + 1.3), y, y + 1.3, 49.7, 51.2, { tint: q.wall.tint, bevel: 0.04 }); k.slab(q.wall.surf, e * W, e * (W + 1.3), y, y + 2.6, 48.2, 49.7, { tint: q.wall.tint, bevel: 0.04 }); k.slab(q.trim.surf, e * 1.3, e * 1.62, y, y + 0.9, 45.2, 49, { tint: q.trim.tint, bevel: 0.03 }); } k.slab(q.trim.surf, -1.62, 1.62, y, y + 0.9, 48.9, 49.2, { tint: q.trim.tint, bevel: 0.03 });
  k.lamp([0, y + 2.3, 46.9], 0xffecd8, 7, 8); for (const e of [-1, 1]) { ghost(k, () => k.box(q.trim.surf, e * 3.6, y, 49.4, 1, 0.7, 1, { tint: q.trim.tint })); altar(k, q, e * 3.6, y, 49.4, 1, 0.7, 1); ware(k, e > 0 ? "brass_vase_03" : "antique_ceramic_vase_01", e * 3.6, y + 0.7, 49.4); }
  return { doors, gaps };
}

/** Half of the ball court: a sloped bench and a high wall either side of an alley, its stone rings, and stairs up the outside. */
export function court(k: Kit, q: Quarry) {
  const L = 13, y = 4.4; for (const s of [-1, 1]) {
    crumbles(k, [s > 0 ? 6.6 : -6.9, 2.4, 0], [s > 0 ? 6.9 : -6.6, y, L]); crumbles(k, [s > 0 ? 11.7 : -12, 0, 0], [s > 0 ? 12 : -11.7, y, L]);
    ghost(k, () => prism(k, q.paving, "z", 0, L, [[s * 4, -0.3], [s * 4, 0.7], [s * 6.62, 2.4], [s * 6.62, -0.3]])); bank(k, q, s, L); shed(k, () => k.slab(q.wall.surf, s * 6.6, s * 12, -0.4, y, 0, L, { bevel: 0, tint: q.wall.tint }), (_x, _y, _z, _nx, ny, nz) => Math.abs(ny) > 0.9 || nz < -0.9); ghost(k, () => k.slab(q.paving.surf, s * 6.6, s * 12, y, y + 0.012, 0, L, { solid: false, bevel: 0, tint: q.paving.tint })); roofing(k, q, s > 0 ? 12 : -6.6, y, 0, 5.4, L);
    const f: Face = { k, side: s > 0 ? "x-" : "x+", at: s * 6.6 }, out: Face = { k, side: s > 0 ? "x+" : "x-", at: s * 12 }; for (const g of [f, out]) on(g, q.trim.surf, L / 2, y - 0.26, 0.07, L, 0.26, 0.2, { tint: q.trim.tint, bevel: 0.03 }); on(f, q.dye.surf, L / 2, 2.4, 0.03, L, 0.5, 0.06, { tint: q.dye.tint }); peel(f, 0.2, L, 2.42, 2.88, q.wall, 0.066, 1.1); for (let u = 3.6, j = 0; u < L - 0.8; u += 2.3, j++) tablet(f, u, 3, 0.95, q.trim, s as 1 | -1, 1.7, 2.95, 1.18, q.dye, q.trim, j * 2 + (s > 0 ? 1 : 5)); for (let u = 1.6, j = 0; u < L; u += 2.6, j++) if (Math.abs(u - 9) > 1.7) tablet(out, u, 1.4, 1.2, q.trim, s as 1 | -1, 2.3, 1.1, 1.6, q.dye, q.trim, j + (s > 0 ? 3 : 8));
    ghost(k, () => on(f, q.trim.surf, L / 2, 0, 2.62, L, 0.72, 0.06, { tint: q.trim.tint })); steps(k, [-s, 0], () => stairs(k, s * (12 + (y + 0.3) * 1.42), -0.3, 9, s > 0 ? "x-" : "x+", 2.4, y + 0.3, { m: q.wall })); // walls along the top to duck behind, with room to run between them
    for (const [a, b] of [[2.6, 5.6], [8.4, 11.6]] as V2[]) { ghost(k, () => k.slab(q.trim.surf, s * 6.7, s * 7.15, y, y + 0.95, a, b, { tint: q.trim.tint, bevel: 0.04 })); parapet(k, q, [s * 6.925, a], [s * 6.925, b], y, 0.95, 0.45); } ghost(k, () => k.slab(q.wall.surf, s * 9.4, s * 11.9, y, y + 1.5, L - 1.8, L - 0.1, { tint: q.wall.tint, bevel: 0.05 })); parapet(k, q, [s * 9.4, L - 0.95], [s * 11.9, L - 0.95], y, 1.5, 1.7);
  }
  ghost(k, () => k.cyl(q.trim.surf, 0, -0.02, 7.6, 0.7, 0.68, 0.05, 16, { solid: false, tint: q.trim.tint }));
  // the marker they scored on, and the ball where it stopped
  seen(k, (g) => { const l = luck([0, 0, 7.6], 6); lathe(g, q.trim.surf, [0, 0.03, 7.6], [[0.86, 0], [0.84, 0.035], [0, 0.035]], { seg: 20, tint: shade(q.trim.tint, 0.86) }); stamp(g, lying([0, 0.066, 7.6 - 0.65]), SUN, { cell: 0.1, deep: 0.022, tint: q.dye.tint, s: "limewash" }); ball(g, [-3.7, 0.05, 5.2], 0.17, l); });
}
/** The stone rings the ball went through, high on the court's walls. */
export function rings(k: Kit, q: Quarry) {
  const N = 14; for (const s of [-1, 1]) { const f: Face = { k, side: s > 0 ? "x-" : "x+", at: s * 6.6 }; ghost(k, () => { for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2, p = spot(f, Math.cos(a) * 0.68, 3.55 + Math.sin(a) * 0.68, 0.6); k.box(q.trim.surf, p[0], p[1] - 0.15, p[2], 0.26, 0.3, 0.36, { pitch: -a + Math.PI / 2, tint: shade(q.trim.tint, i % 2 ? 1 : 0.9), solid: false, bevel: 0.02 }); } }); ringstone(k, q, spot(f, 0, 3.55, 0.6)); on(f, q.trim.surf, 0, 2.9, 0.2, 0.5, 0.5, 0.5, { tint: q.trim.tint }); on(f, q.dye.surf, 0, 2.5, 0.12, 2.2, 0.3, 0.26, { tint: q.dye.tint }); }
}


// ---------------------------------------------------------------- how it's drawn

const tone = (hex: number, much = 0.4) => { const c = rgb(hex); return (p: V3): V3 => { const a = age(p, much); return [c[0] * a[0], c[1] * a[1], c[2] * a[2]]; }; };
/** The four faces of one tier: big squared stones, darker at the foot and under the ledge, or stucco with holes in it. Nothing is drawn behind the great stair or the porch. */
function skinOf(k: Kit, q: Quarry, i: number, h: number, y: number, stucco: boolean) {
  seen(k, (g) => {
    for (const side of ["x-", "x+", "z-", "z+"] as const) {
      const X = side[0] === "x", f: Face = { k: g, side, at: X ? sign(side) * h : MID + sign(side) * h }, m = X ? MID : 0, b = board(f, m, y), s = b.r[0] + b.r[2], gone: V2 | null = side === "z-" ? [-2.7, 2.7] : side === "z+" && i < 2 ? [-2.4, 2.4] : X && i === 4 ? [WAY - 1 - m, WAY + 1 - m] : X && i === 5 ? [WAY - 1 - m, WAY + 1 - m] : null, parts: V2[] = gone ? [[-h, gone[0]], [gone[1], h]] : [[-h, h]];
      const c = rgb(q.wall.tint, 1.05), d = stucco ? faded(q.stucco!.tint, shade(q.wall.tint, 0.8)) : (p: V3): V3 => { const a = age(p, 0.55); return [c[0] * a[0], c[1] * a[1], c[2] * a[2]]; };
      for (const [a, e] of parts) { const [u0, u1] = s > 0 ? [a, e] : [-e, -a]; sheet(g, stucco ? "limewash" : "blocks", b, u0, u1, 0, TIER, Math.max(1, Math.round((e - a) / 1.7)), 2, (p, _x, v) => { const t = d(p), w = v === 0 ? 0.66 : v === 1 ? 0.78 : 1.06; return [t[0] * w, t[1] * w, t[2] * w]; }); }
      if (gone && X && i === 5) sheet(g, "blocks", b, Math.min(s * gone[0], s * gone[1]), Math.max(s * gone[0], s * gone[1]), 0.5, TIER, 1, 1, tone(q.wall.tint));
      // where the stucco has come away you see what it was put on
      if (stucco) { const l = luck([m, y, f.at], 14); for (let u = -h + 0.6; u < h - 0.5; u += l(0.9, 2.2)) if (!gone || u < gone[0] - 0.4 || u > gone[1] + 0.4) flake(g, "sandstone", shift(b, 0, 0, 0.006), u * s, l.one(2) ? 0.36 : 1.62, l(0.15, 0.5), l(0.1, 0.22), shade(q.wall.tint, 0.9), l, 8); }
    }
  });
}
/** One stone of a ledge or a plinth: its top, its face, its worn edge and what shows of its underside. A few have gone, and something grows there. */
function course(f: Face, u: number, y: number, out: number, w: number, high: number, tint: number, ledge: boolean, tier: number) {
  seen(f.k, (g) => {
    const b = board({ ...f, k: g }, u, y), l = luck([b.o[0], b.o[1], b.o[2]], 15); if (ledge && l.one(13)) { weeds(g, l, [b.o[0] - b.n[0] * 0.06, y + high, b.o[2] - b.n[2] * 0.06], 4); return; }
    const t = tone(shade(tint, l(0.92, 1.05)), 0.55), a = -w / 2, e = w / 2, r = 0.035, o = out - l(0, 0.02), at = (x: number, h: number, z: number): V3 => [b.o[0] + b.r[0] * x + b.n[0] * z, y + h, b.o[2] + b.r[2] * x + b.n[2] * z], L = t(at(a, high / 2, o)), R = t(at(e, high / 2, o)), by = (k0: number, k1: number) => (_p: V3, x: number, v: number): V3 => { const c = x ? R : L, q = v ? k1 : k0; return [c[0] * q, c[1] * q, c[2] * q]; };
    quad(g, "concrete", [at(a, ledge ? r : 0, o), at(e, ledge ? r : 0, o), at(e, high - r, o), at(a, high - r, o)], by(0.8, 1)); quad(g, "concrete", [at(a, high - r, o), at(e, high - r, o), at(e, high, o - r), at(a, high, o - r)], by(1.1, 1.12)); quad(g, "concrete", [at(a, high, o - r), at(e, high, o - r), at(e, high, ledge ? -0.03 : 0), at(a, high, ledge ? -0.03 : 0)], by(1.06, 0.8)); if (ledge && tier) quad(g, "concrete", [at(a, 0, 0), at(e, 0, 0), at(e, r, o), at(a, r, o)], by(0.5, 0.62));
  });
}
/** A slope beside the great stair: ashlar with a coping of long stones. */
function balustrade(k: Kit, q: Quarry, e: number, z0: number) {
  shed(k, () => seen(k, (g) => prism(g, { surf: "blocks", tint: shade(q.wall.tint, 0.92) }, "x", e * 3.1 - 0.37, e * 3.1 + 0.37, [[z0 - 0.4, -0.3], [z0 - 0.4, 0.42], [z0 + CLIMB, TOP + 0.42], [z0 + CLIMB, 0]])), (_x, _y, z, _nx, ny, nz) => ny < -0.1 || (nz > 0.9 && z > z0));
  seen(k, (g) => { const run = CLIMB + 0.4, rise = TOP, b = slope([e * 3.1 + 0.44, 0.44, z0 - 0.42], [e * 3.1 - 0.44, 0.44, z0 - 0.42], [e * 3.1 + 0.44, 0.44 + rise, z0 - 0.42 + run]); slabs(g, "concrete", b, 0.88, Math.hypot(run, rise), 4, 1.35, shade(q.trim.tint, 0.92), { up: 0.03, rim: 0.04, gap: 0.015, green: 0.55 }); for (const s of [-1, 1]) for (let i = 0; i < 1; i++) quad(g, "concrete", ((P: V3[]) => (s > 0 ? P : P.reverse()))([[e * 3.1 + s * 0.44, 0.34, z0 - 0.42], [e * 3.1 + s * 0.44, 0.44, z0 - 0.42], [e * 3.1 + s * 0.44, TOP + 0.44, z0 + CLIMB], [e * 3.1 + s * 0.44, TOP + 0.34, z0 + CLIMB]]), tone(shade(q.trim.tint, 0.85))); });
}
/** Flags over a flat roof from its corner with the higher x, `w` along x and `d` along z, with weeds in the joints. */
export function roofing(k: Kit, q: Quarry, x: number, y: number, z: number, w: number, d: number, skip?: (x: number, z: number) => boolean) {
  seen(k, (g) => { const l = luck([x, y, z], 16), dark = rgb(q.paving.tint, 0.3); quad(g, "limewash", [[x, y, z], [x - w, y, z], [x - w, y, z + d], [x, y, z + d]], () => dark); slabs(g, "limewash", lying([x, y, z]), w, d, 1.6, 1.25, shade(q.paving.tint, 0.8), { up: 0.006, rim: 0, gap: 0.03, vary: 0.17, green: 0.6, skip: skip && ((a, b) => skip(x - a, z + b)) }); for (let i = 0; i < (w * d) / 9; i++) { const a = x - l(0.2, w - 0.2), b = z + l(0.2, d - 0.2); if (!skip?.(a, b)) weeds(g, l, [a, y, b], 4); } });
}
/** Two or three stones in a row with one lying on them, in place of a plain block from `a` to `b`. */
export function parapet(k: Kit, q: Quarry, a: V2, b: V2, y: number, high: number, deep: number) {
  seen(k, (g) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = Math.atan2(a[1] - b[1], b[0] - a[0]), l = luck([a[0], y, a[1]], 17), n = Math.max(1, Math.round(L / 1.15)), rows = Math.max(1, Math.round((high - 0.2) / 0.7)), H = (high - 0.2) / rows, at = (t: number, h: number): V3 => [a[0] + (b[0] - a[0]) * t, y + h, a[1] + (b[1] - a[1]) * t]; for (let r = 0; r < rows; r++) { const c = [0.04 / L, ...Array.from({ length: n - 1 }, (_, i) => (i + (r % 2 ? 0.7 : 1) + l(-0.12, 0.12)) / n), 1 - 0.04 / L]; for (let i = 0; i + 1 < c.length; i++) rock(g, at((c[i]! + c[i + 1]!) / 2, r * H), (c[i + 1]! - c[i]!) * L - 0.008, H, deep - 0.07, shade(q.block, l(0.9, 1.04)), { yaw, topless: true, foot: r > 0, round: 0.05, rim: 0.03, green: 0.5 }); } const m = L > 2 ? 2 : 1; for (let i = 0; i < m; i++) rock(g, at((i + 0.5) / m, high - 0.2), L / m - 0.01, 0.2, deep, shade(q.trim.tint, l(0.88, 1)), { yaw, foot: true, under: true, round: 0.02, rim: 0.035, green: 0.5 }); });
}
/** A block people put things on: a foot, a waist and a top that stands out. */
export function altar(k: Kit, q: Quarry, x: number, y: number, z: number, w: number, h: number, d: number) {
  seen(k, (g) => { rock(g, [x, y, z], w, 0.14, d, q.trim.tint, { round: 0.04 }); rock(g, [x, y + 0.14, z], w * 0.88, h - 0.28, d * 0.88, shade(q.block, 0.96), { topless: true, round: 0.05 }); rock(g, [x, y + h - 0.15, z], w, 0.15, d, q.trim.tint, { round: 0.05, foot: true, rim: 0.03, under: w > 1.3 }); const l = luck([x, y, z], 18); for (const [side, at, u, room] of [["z-", z - d * 0.44, x, w], ["z+", z + d * 0.44, x, w], ["x-", x - w * 0.44, z, d], ["x+", x + w * 0.44, z, d]] as const) { const f: Face = { k: g, side, at }, S = Math.min(h - 0.36, 0.5), step = S * 1.3, n = Math.floor((room * 0.84) / step), rows = Math.max(1, Math.floor((h - 0.3) / (S * 1.2))), odd = Math.floor(l(0, 4)); for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) mark(f, u + (i - (n - 1) / 2) * step, y + 0.14 + (h - 0.3) * ((r + 0.5) / rows) - S * 0.5, S, q.dye, odd + i + r, -0.004); } });
}
/** The sloped side of the court: a kerb, then three courses of slabs that knees have polished. */
function bank(k: Kit, q: Quarry, s: number, L: number) {
  shed(k, () => seen(k, (g) => prism(g, { surf: "concrete", tint: shade(q.paving.tint, 0.5) }, "z", 0, L, [[s * 4, -0.3], [s * 4, 0.69], [s * 6.62, 2.39], [s * 6.62, -0.3]])), (x, _y, z, nx, ny, nz) => ny < -0.1 || (Math.abs(nx) > 0.9 && Math.abs(x) > 6) || (nz < -0.9 && z < 0.1));
  seen(k, (g) => { const b = s > 0 ? slope([4, 0.69, 0], [4, 0.69, L], [6.62, 2.39, 0]) : slope([-4, 0.69, L], [-4, 0.69, 0], [-6.62, 2.39, L]); slabs(g, "limewash", b, L, Math.hypot(2.62, 1.7), 1.7, 1.05, shade(q.paving.tint, 0.72), { up: 0.014, rim: 0.03, vary: 0.1, green: 0.3 }); slabs(g, "concrete", board({ k: g, side: s > 0 ? "x-" : "x+", at: s * 4 }, s > 0 ? 0 : L, 0), L, 0.7, 1.5, 0.7, q.trim.tint, { up: 0.03, rim: 0.03, green: 0.6 }); });
}
/** A stone hoop with two snakes chasing each other round it. */
function ringstone(k: Kit, q: Quarry, c: V3) {
  seen(k, (g) => { const N = 16; for (let i = 0; i < N; i++) { const a0 = (i / N) * Math.PI * 2 + 0.012, a1 = ((i + 1) / N) * Math.PI * 2 - 0.012, tint = tone(shade(q.trim.tint, i % 2 ? 0.9 : 1)), at = (a: number, r: number, x: number): V3 => [c[0] + x, c[1] + Math.sin(a) * r, c[2] + Math.cos(a) * r], H = 0.17; for (const e of [-1, 1]) { const P = [at(a0, 0.53, e * H), at(a0, 0.84, e * H), at(a1, 0.84, e * H), at(a1, 0.53, e * H)]; quad(g, "concrete", e < 0 ? P : P.reverse(), tint); } quad(g, "concrete", [at(a0, 0.84, H), at(a1, 0.84, H), at(a1, 0.84, -H), at(a0, 0.84, -H)], tint); quad(g, "concrete", [at(a0, 0.53, -H), at(a1, 0.53, -H), at(a1, 0.53, H), at(a0, 0.53, H)], (p) => { const t = tint(p); return [t[0] * 0.7, t[1] * 0.7, t[2] * 0.7]; }); } for (const e of [0, 1]) cord(g, Array.from({ length: 31 }, (_, i): V3 => { const a = (i / 30) * Math.PI * 1.86 + e * Math.PI, w = 0.09 * Math.sin(a * 6 + e * Math.PI); return [c[0] + w, c[1] + Math.sin(a) * 0.85, c[2] + Math.cos(a) * 0.85]; }), 0.045, e ? q.dye.tint : shade(q.trim.tint, 0.9), 5, "limewash"); });
}
/** What's in the temple, on its roof and up its comb. */
function inTemple(k: Kit, q: Quarry, y: number, roof: number) {
  const inner = 51.4 - 0.7, side = 5.2 - 0.7; for (const e of [-1, 1]) { mural(k, { k, side: "z-", at: inner }, e > 0 ? 1.15 : -4.35, e > 0 ? 4.35 : -1.15, y + 0.85, y + 3.1, q, e > 0 ? 0 : 3); mural(k, { k, side: e > 0 ? "x-" : "x+", at: e * side }, 47.65, 50.55, y + 0.85, y + 3.1, q, e > 0 ? 5 : 7); mural(k, { k, side: e > 0 ? "x-" : "x+", at: e * side }, 43.55, 45.7, y + 0.85, y + 3.1, q, e > 0 ? 2 : 4); }
  roofing(k, q, 5.51, roof, 42.39, 11.02, 9.32, (_x, z) => Math.abs(z - 48.4) < 0.5);
  seen(k, (g) => {
    const l = luck([0, y, 46], 19); for (const [x, z, w, d] of [[4.48, 43.42, 8.96, 1.56], [4.48, 44.98, 3.08, 4.12], [-1.4, 44.98, 3.08, 4.12], [4.48, 49.1, 8.96, 1.58]] as const) slabs(g, "limewash", lying([x, y + 0.004, z]), w, d, 1.3, 1.2, shade(q.paving.tint, 0.6), { up: 0.004, rim: 0, green: 0.2 });
    for (const e of [-1, 1]) { offerings(g, [e * 3.6, y + 0.71, 49.05], 0, 0.9, l, true); offerings(g, [e * 3.6, y + 0.006, 48.6], 0, 1.3, l, true); mat(g, lying([e * 3.4, y + 0.012, 46.4], e * 0.15), 0.9, 1.6, l); jar(g, "jar", [e * 4.15, y, 50.4], 0.18, 0.42, l, { tint: 0xa8583a, seg: 10 }); basket(g, [e * 2.7, y, 50.35], 0.22, 0.26, l); }
    for (const [i, u] of [-3.72, -1.875, 0, 1.875, 3.72].entries()) { const pic = BEASTS[[3, 1, 0, 1, 3][i]!]!; stamp(g, board({ k: g, side: "z-", at: 48 }, u, roof + 0.62), pic, { cell: 0.07, deep: 0.05, tint: q.trim.tint, flip: u > 0, green: 0.5 }); }
  });
}
