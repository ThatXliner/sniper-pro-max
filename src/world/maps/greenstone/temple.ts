import type { Kit } from "../../kit";
import { around, on, paint, prism, sign, spot, type Face, type Paint, type Rect, type V2 } from "../../parts/forms";
import type { Spot } from "../../parts/plan";
import { stairs } from "../../parts/ways";
import { shade } from "../../steelwork";

/** What one city was built of: its wall stone, the dressed stone round edges, and what's left of its paint. */
export interface Quarry { wall: Paint; trim: Paint; dye: Paint; paving: Paint; /** stucco still on some of its terraces */ stucco?: Paint }
export const TIER = 2, STEP = 1.7, TIERS = 6, HALF = 17, MID = 50, TOP = TIER * TIERS, CLIMB = 17, WAY = 50.67;
/** Half the width of a tier, counted from the ground. */
export const halfOf = (i: number) => HALF - STEP * i;

/** A stepped fret, carved proud of the wall: the pattern both cities put on everything. */
export function fret(f: Face, u: number, y: number, s: number, m: Paint, turn: 1 | -1 = 1) {
  const p = (a: number, b: number, w: number, h: number) => on(f, m.surf, u + turn * a * s, y + b * s, 0.035, w * s, h * s, 0.09, { tint: m.tint }); p(0, 0, 1, 0.16); p(-0.42, 0.16, 0.16, 0.68); p(0.02, 0.84, 1.04, 0.16); p(0.46, 0.42, 0.16, 0.42); p(0.2, 0.42, 0.4, 0.16); p(0.08, 0.26, 0.16, 0.16);
}
/** A carved standing stone with a rounded head. Cover for one. */
export function stela(k: Kit, x: number, y: number, z: number, yaw: number, q: Quarry, high = 2.7) {
  k.box(q.wall.surf, x, y - 0.3, z, 1.25, high, 0.55, { yaw, tint: q.wall.tint, bevel: 0.08 }); k.box(q.trim.surf, x, y + high - 0.34, z, 0.95, 0.24, 0.5, { yaw, tint: q.trim.tint, bevel: 0.08 }); k.box(q.trim.surf, x, y - 0.1, z, 1.7, 0.28, 1, { yaw, tint: shade(q.trim.tint, 0.9), bevel: 0.04 });
  const c = Math.cos(yaw), s = Math.sin(yaw); for (const g of [-1, 1]) for (const [u, v, w, h] of [[0, 0.4, 0.9, 0.08], [0, high - 0.75, 0.9, 0.08], [-0.42, 0.4, 0.08, high - 1.1], [0.42, 0.4, 0.08, high - 1.1], [0, 0.75, 0.5, 0.1], [-0.2, 0.75, 0.1, 0.5], [0.06, 1.2, 0.56, 0.1], [0.26, 0.98, 0.1, 0.3], [0, 1.5, 0.3, 0.3]] as const) if (v < high - 0.6) k.box(q.trim.surf, x + c * u + s * g * 0.29, y + v, z - s * u + c * g * 0.29, w, h, 0.05, { yaw, solid: false, bevel: 0, tint: q.trim.tint });
}

/** The pyramid at z 50, climbed up the front, up the terraces, or up a stair inside it from a door at the back. Its temple has a painted band, a roof to stand on, and a comb over that. */
export function pyramid(k: Kit, q: Quarry): { doors: Spot[]; gaps: Spot[] } {
  const inside = 1.3, foot = MID + 12, G = CLIMB / TOP;
  for (let i = 0; i < TIERS; i++) {
    const h = halfOf(i), y = i * TIER, wall = i % 2 && q.stucco ? q.stucco : q.wall, holes: Rect[] = [[-inside, inside, foot - (y + TIER) * G, Math.min(foot + 0.01, foot - (y - 2.7) * G)]]; if (i > 3) for (const e of [-1, 1]) holes.push([Math.min(e * inside, e * h), Math.max(e * inside, e * h), WAY - 1, WAY + 1]); if (i < 2) holes.push([-4, 4, foot, foot + 2.6], [-1.15, 1.15, foot + 2.6, MID + h + 0.1]);
    for (const [a, b, c, d] of around([-h, h, MID - h, MID + h], holes)) k.slab(wall.surf, a, b, y - (i ? 0 : 0.6), y + TIER, c, d, { bevel: 0, tint: shade(wall.tint, 1 - (i % 2) * 0.05) });
    // a moulding round the top of each tier, a plinth round its foot, and carved panels between
    for (const side of ["x-", "x+", "z-", "z+"] as const) {
      const f: Face = { k, side, at: side[0] === "x" ? sign(side) * h : MID + sign(side) * h }, m = side[0] === "x" ? MID : 0, front = side === "z-", back = side === "z+" && i < 2;
      const run = (y0: number, high: number, o: number, deep: number, t: Paint) => { const n = Math.round(h * 2 / 2.1), p = (h * 2) / n; for (let j = 0; j < n; j++) { const u = m - h + p * (j + 0.5); if ((front && Math.abs(u) < 2.9) || (back && Math.abs(u) < 2.3) || (i > 3 && side[0] === "x" && Math.abs(u - WAY) < 1 + p / 2)) continue; on(f, t.surf, u, y + y0, o, p - 0.02, high, deep, { tint: shade(t.tint, k.rand(0.88, 1.05)), bevel: 0 }); } };
      run(TIER - 0.24, 0.245, 0.07, 0.2, q.trim); run(0, 0.22, 0.06, 0.14, q.trim); if (i < 5) for (let u = -h + 2.2; u <= h - 2; u += 3.4) if ((!front || Math.abs(u) > 4.4) && (!back || Math.abs(u) > 3.4) && (i < 4 || side[0] === "z" || Math.abs(m + u - WAY) > 1.7) && k.rand() < 0.8) fret(f, m + u, y + 0.5, 0.95, i % 2 ? q.trim : q.dye, u < 0 ? -1 : 1);
    }
    k.slab(q.paving.surf, -h + 0.02, h - 0.02, y + TIER - 0.001, y + TIER + 0.001, MID - h + 0.02, MID - h + STEP, { solid: false, bevel: 0, tint: q.paving.tint });
  }
  // half way up the inner stair, a passage out to the terrace on either side
  for (const e of [-1, 1]) { const x0 = Math.min(e * inside, e * halfOf(5)), x1 = Math.max(e * inside, e * halfOf(5)); k.slab(q.wall.surf, x0, x1, 10.5, TOP, WAY - 1, WAY + 1, { bevel: 0, tint: q.wall.tint }); k.lamp([e * 5, 9.7, WAY], 0xffc080, 8, 7); const f: Face = { k, side: e > 0 ? "x+" : "x-", at: e * halfOf(4) }; on(f, q.trim.surf, WAY, 10, -0.2, 3.2, 0.42, 0.9, { tint: q.trim.tint, solid: true, bevel: 0.04 }); for (const g of [-1, 1]) on(f, q.trim.surf, WAY + g * 1.2, 8, 0.05, 0.4, 2, 0.3, { tint: q.trim.tint, bevel: 0.03 }); }
  // the great stair, with a slope either side that ends in a carved block
  const z0 = MID - halfOf(5) - CLIMB; stairs(k, 0, 0, z0, "z+", 5.4, TOP, { run: CLIMB, m: paint(q.wall.surf, shade(q.wall.tint, 1.02)) });
  for (const e of [-1, 1]) { prism(k, q.trim, "x", e * 3.1 - 0.4, e * 3.1 + 0.4, [[z0 - 0.4, -0.3], [z0 - 0.4, 0.45], [z0 + CLIMB, TOP + 0.45], [z0 + CLIMB, 0]]); k.box(q.wall.surf, e * 3.1, -0.2, z0 - 0.8, 1.2, 1.35, 1.2, { tint: q.wall.tint, bevel: 0.05 }); k.box(q.dye.surf, e * 3.1, 0.35, z0 - 0.8, 1.26, 0.4, 1.26, { solid: false, tint: q.dye.tint, bevel: 0.02 }); k.box(q.trim.surf, e * 3.1, 1.15, z0 - 0.8, 1.34, 0.14, 1.34, { tint: q.trim.tint }); }
  // the stair inside, and its door at the back
  stairs(k, 0, 0, foot, "z-", inside * 2 - 0.02, TOP, { run: CLIMB, m: paint(q.wall.surf, shade(q.wall.tint, 0.94)) });
  const B = MID + HALF; for (const e of [-1, 1]) { k.slab(q.wall.surf, e * 1.15, e * 2.5, -0.3, 4, B, B + 1.5, { tint: q.wall.tint, bevel: 0.04 }); k.slab(q.wall.surf, e * 1.15, e * 2.5, 2, 4, B - STEP, B, { tint: q.wall.tint, bevel: 0 }); } k.slab(q.trim.surf, -2.7, 2.7, 2.55, 3.05, B - STEP, B + 1.7, { tint: q.trim.tint, bevel: 0.03 }); k.slab(q.wall.surf, -2.5, 2.5, 3.05, 4, B - STEP, B + 1.5, { tint: q.wall.tint, bevel: 0 }); for (const e of [-1, 1]) fret({ k, side: "z+", at: B + 1.5 }, e * 1.2, 3.12, 0.82, q.dye, e as 1 | -1);
  for (const [y, z] of [[2.9, foot + 1.2], [5.2, foot - 4], [9, foot - 9.5]] as const) { k.lamp([0, y, z], 0xffdcb4, 14, 11); }
  for (const e of [-1, 1]) for (const z of [foot + 0.4, foot - 5.6, foot - 11.2]) { const y = Math.max(0, (foot - z) / G) + 1.55; k.box("rust", e * (z > foot ? 3.9 : 1.22), y, z, 0.12, 0.08, 0.26, { solid: false, bevel: 0 }); k.cyl("lampAmber", e * (z > foot ? 3.78 : 1.14), y + 0.08, z, 0.05, 0.02, 0.16, 7, { solid: false }); }
  k.box(q.trim.surf, -2.9, 0, foot + 1.3, 1.1, 0.8, 1.6, { tint: q.trim.tint }); k.prop("antique_ceramic_vase_01", -2.9, 0.8, foot + 1.0); k.prop("jug_01", -2.8, 0.8, foot + 1.6, 1);
  return temple(k, q);
}

function temple(k: Kit, q: Quarry) {
  const y = TOP, W = 5.2, F = 42.7, B = 51.4, T = 0.7, H = 3.4, f: Face = { k, side: "z-", at: F }, doors: Spot[] = [], gaps: Spot[] = [], roof = y + H + 0.5;
  k.wall(q.wall.surf, "x", F + T / 2, -W, W, y, y + H, T, [-3.2, 0, 3.2].map((at) => ({ at, w: 1.5, h: 2.5 })), { tint: q.wall.tint }); k.wall(q.wall.surf, "x", B - T / 2, -W, W, y, y + H, T, [{ at: 0, w: 1.6, h: 2.5 }], { tint: q.wall.tint });
  for (const e of [-1, 1]) k.wall(q.wall.surf, "z", e * (W - T / 2), F + T, B - T, y, y + H, T, [{ at: 46.6, w: 1.4, h: 2.4 }], { tint: q.wall.tint }); for (const at of [-3.2, 0, 3.2]) doors.push({ at: [at, y, F + T], out: [0, -1], kind: "door" });
  k.slab(q.trim.surf, -W - 0.35, W + 0.35, y + H, roof, F - 0.35, B + 0.35, { tint: q.trim.tint, bevel: 0.04 });
  for (const side of ["x-", "x+", "z-", "z+"] as const) { const X = side[0] === "x", g: Face = { k, side, at: X ? sign(side) * W : sign(side) < 0 ? F : B }, m = X ? (F + B) / 2 : 0, h = X ? (B - F) / 2 : W; on(g, q.dye.surf, m, y + H - 0.78, 0.04, h * 2, 0.72, 0.1, { tint: q.dye.tint }); for (let u = -h + 0.8; u < h - 0.3; u += 1.5) fret(g, m + u, y + H - 0.7, 0.56, q.trim, u < 0 ? -1 : 1); on(g, q.trim.surf, m, y + H - 0.92, 0.07, h * 2 + 0.1, 0.14, 0.18, { tint: q.trim.tint }); }
  for (const at of [-3.2, 0, 3.2]) for (const e of [-1, 1]) on(f, q.trim.surf, at + e * 0.88, y, 0.05, 0.26, 2.5, 0.14, { tint: q.trim.tint });
  // the comb: two storeys of openings with nothing behind them, seen from everywhere
  k.wall(q.wall.surf, "x", 48.4, -4.2, 4.2, roof, roof + 2.2, 0.8, [-2.8, -0.95, 0.95, 2.8].map((at) => ({ at, w: 0.8, h: 1.25, sill: 0.5 })), { tint: q.wall.tint }); k.wall(q.dye.surf, "x", 48.4, -3.3, 3.3, roof + 2.2, roof + 4, 0.7, [-1.7, 0, 1.7].map((at) => ({ at, w: 0.7, h: 0.95, sill: 0.4 })), { tint: q.dye.tint }); for (const [w, h, d] of [[4.4, 2.1, 1], [3.5, 3.95, 0.9]] as const) k.box(q.trim.surf, 0, roof + h, 48.4, w * 2, 0.2, d, { tint: q.trim.tint, bevel: 0.03 }); prism(k, q.trim, "x", -3.5, 3.5, [[47.96, roof + 4.14], [48.84, roof + 4.14], [48.4, roof + 5]]);
  for (const e of [-1, 1]) { const m = e * (W + 0.065); prism(k, q.trim, "z", F + 0.17, F + 3, [[m - 0.265, roof + 0.9], [m + 0.265, roof + 0.9], [m, roof + 1.45]]); k.slab(q.wall.surf, e * (W - 0.2), e * (W + 0.33), roof, roof + 0.92, F - 0.33, F + 3, { tint: q.wall.tint, bevel: 0.03 }); } for (const [u, w] of [[-4.3, 1.9], [-1.2, 1.15], [1.2, 1.15], [4.3, 1.9]] as const) { k.box(q.wall.surf, u, roof, F - 0.08, w, 0.92, 0.5, { tint: q.wall.tint, bevel: 0.03 }); prism(k, q.trim, "x", u - w / 2, u + w / 2, [[F - 0.33, roof + 0.9], [F + 0.17, roof + 0.9], [F - 0.08, roof + 1.45]]); } for (const u of [-2.3, 0, 2.3]) gaps.push({ at: [u, roof, F + 0.5], out: [0, -1], kind: "gap" });
  // blocks to climb onto the roof by, and low walls round the hole the inner stair comes up
  for (const e of [-1, 1]) { k.slab(q.wall.surf, e * W, e * (W + 1.3), y, y + 1.3, 49.7, 51.2, { tint: q.wall.tint, bevel: 0.04 }); k.slab(q.wall.surf, e * W, e * (W + 1.3), y, y + 2.6, 48.2, 49.7, { tint: q.wall.tint, bevel: 0.04 }); k.slab(q.trim.surf, e * 1.3, e * 1.62, y, y + 0.9, 45.2, 49, { tint: q.trim.tint, bevel: 0.03 }); } k.slab(q.trim.surf, -1.62, 1.62, y, y + 0.9, 48.9, 49.2, { tint: q.trim.tint, bevel: 0.03 });
  k.lamp([0, y + 2.3, 46.9], 0xffecd8, 7, 8); for (const e of [-1, 1]) { k.box(q.trim.surf, e * 3.6, y, 49.4, 1, 0.7, 1, { tint: q.trim.tint }); k.prop(e > 0 ? "brass_vase_03" : "antique_ceramic_vase_01", e * 3.6, y + 0.7, 49.4); }
  return { doors, gaps };
}

/** Half of the ball court: a sloped bench and a high wall either side of an alley, its stone rings, and stairs up the outside. */
export function court(k: Kit, q: Quarry) {
  const L = 13, y = 4.4; for (const s of [-1, 1]) {
    prism(k, q.paving, "z", 0, L, [[s * 4, -0.3], [s * 4, 0.7], [s * 6.62, 2.4], [s * 6.62, -0.3]]); k.slab(q.wall.surf, s * 6.6, s * 12, -0.4, y, 0, L, { bevel: 0, tint: q.wall.tint }); k.slab(q.paving.surf, s * 6.6, s * 12, y, y + 0.012, 0, L, { solid: false, bevel: 0, tint: q.paving.tint });
    const f: Face = { k, side: s > 0 ? "x-" : "x+", at: s * 6.6 }, out: Face = { k, side: s > 0 ? "x+" : "x-", at: s * 12 }; for (const g of [f, out]) on(g, q.trim.surf, L / 2, y - 0.26, 0.07, L, 0.26, 0.2, { tint: q.trim.tint, bevel: 0.03 }); on(f, q.dye.surf, L / 2, 2.4, 0.03, L, 0.5, 0.06, { tint: q.dye.tint }); for (let u = 3.6; u < L - 0.8; u += 2.3) fret(f, u, 3, 0.95, q.trim, s as 1 | -1); for (let u = 1.6; u < L; u += 2.6) if (Math.abs(u - 9) > 1.7) fret(out, u, 1.4, 1.2, q.trim, s as 1 | -1);
    on(f, q.trim.surf, L / 2, 0, 2.62, L, 0.72, 0.06, { tint: q.trim.tint }); stairs(k, s * (12 + (y + 0.3) * 1.42), -0.3, 9, s > 0 ? "x-" : "x+", 2.4, y + 0.3, { m: q.wall }); // walls along the top to duck behind, with room to run between them
    for (const [a, b] of [[2.6, 5.6], [8.4, 11.6]] as V2[]) k.slab(q.trim.surf, s * 6.7, s * 7.15, y, y + 0.95, a, b, { tint: q.trim.tint, bevel: 0.04 }); k.slab(q.wall.surf, s * 9.4, s * 11.9, y, y + 1.5, L - 1.8, L - 0.1, { tint: q.wall.tint, bevel: 0.05 });
  }
  k.cyl(q.trim.surf, 0, -0.02, 7.6, 0.7, 0.68, 0.05, 16, { solid: false, tint: q.trim.tint });
}
/** The stone rings the ball went through, high on the court's walls. */
export function rings(k: Kit, q: Quarry) {
  const N = 14; for (const s of [-1, 1]) { const f: Face = { k, side: s > 0 ? "x-" : "x+", at: s * 6.6 }; for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2, p = spot(f, Math.cos(a) * 0.68, 3.55 + Math.sin(a) * 0.68, 0.6); k.box(q.trim.surf, p[0], p[1] - 0.15, p[2], 0.26, 0.3, 0.36, { pitch: -a + Math.PI / 2, tint: shade(q.trim.tint, i % 2 ? 1 : 0.9), solid: false, bevel: 0.02 }); } on(f, q.trim.surf, 0, 2.9, 0.2, 0.5, 0.5, 0.5, { tint: q.trim.tint }); on(f, q.dye.surf, 0, 2.5, 0.12, 2.2, 0.3, 0.26, { tint: q.dye.tint }); }
}
