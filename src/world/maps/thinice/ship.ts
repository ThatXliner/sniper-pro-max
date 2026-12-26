import type { Kit } from "../../kit";
import { beam, paint, pole, solid, type V3 } from "../../parts/forms";
import { landing, rail, ramp } from "../../parts/ways";
import type { Plan } from "../../parts/plan";
import { drift } from "./snow";

/*
 * The Patience, a sailing barge the ice lifted and jammed from bank to bank. Her stern is down on the west side and her bow rests over the east quay.
 * She lies across the canal, along x. You cross her deck, run through the hole in her side, or duck under her bow; the crow's nest sees both ends and hides nobody.
 */
const ICE = -2.4, HULL = paint("siding", 0x6a4432), WALE = paint("siding", 0xc89a3a), DECK = paint("woodLight", 0xd8c0a0), SPAR = paint("wood", 0xd0a878), RAIL = paint("wood", 0x9a6a48);
/** Height of the deck at x. */
export const deck = (x: number) => -0.7 + ((x + 8.5) / 17) * 1.9;
interface Rib { x: number; b: number; d: number }
/** The same ribs with others between them, so her sides curve. */
const fair = (r: Rib[]) => r.flatMap((a, i) => { const b = r[i + 1]; if (!b) return [a]; const p = r[i - 1] ?? a, q = r[i + 2] ?? b, mid = (f: "b" | "d") => (9 * (a[f] + b[f]) - p[f] - q[f]) / 16; return [a, { x: (a.x + b.x) / 2, b: mid("b"), d: mid("d") }]; });
const AFT = fair( [{ x: -8.6, b: 2.0, d: 2.2 }, { x: -7, b: 2.4, d: 2.5 }, { x: -4.6, b: 2.6, d: 2.6 }, { x: -2.2, b: 2.65, d: 2.7 }]), FORE = fair([{ x: 1.3, b: 2.6, d: 2.7 }, { x: 3.4, b: 2.5, d: 2.5 }, { x: 5.2, b: 2.1, d: 1.75 }, { x: 6.8, b: 1.45, d: 1.05 }, { x: 8.1, b: 0.72, d: 0.62 }, { x: 8.8, b: 0.2, d: 0.35 }]);
const ring = ({ x, b, d }: Rib): V3[] => { const y = deck(x); return [[x, y, -b], [x, y - d * 0.5, -b * 0.93], [x, y - d, -b * 0.45], [x, y - d, b * 0.45], [x, y - d * 0.5, b * 0.93], [x, y, b]]; };

function hull(k: Kit, ribs: Rib[]) {
  for (let i = 0; i + 1 < ribs.length; i++) {
    const p = ring(ribs[i]!), q = ring(ribs[i + 1]!), side = (j: number): V3[] => [p[j]!, p[(j + 1) % 6]!, q[(j + 1) % 6]!, q[j]!]; solid(k, HULL, [p, q, side(0), side(1), side(2), side(3), side(4)]); solid(k, DECK, [[p[5]!, p[0]!, q[0]!, q[5]!], [p[5]!, p[0]!, q[0]!, q[5]!].map((v): V3 => [v[0], v[1] - 0.02, v[2]])]);
    for (const j of [0, 5]) for (const [f, h] of [[0.06, 0.2], [0.42, 0.12]] as const) { const u = j ? 4 : 1, on = (r: V3[]): V3 => [r[j]![0], r[j]![1] + (r[u]![1] - r[j]![1]) * f, r[j]![2] + (r[u]![2] - r[j]![2]) * f]; beam(k, WALE, on(p), on(q), 0.12, h); }
  }
}
/** The planked side above the deck, high enough to crouch behind. */
function bulwark(k: Kit, a: Rib, b: Rib, high = 0.9) {
  for (const s of [-1, 1]) { const p: V3 = [a.x, deck(a.x), s * a.b], q: V3 = [b.x, deck(b.x), s * b.b], t = 0.1, box = (y0: number, y1: number, e: number): [V3[], V3[]] => { const f = (v: V3, y: number, g: number): V3 => [v[0], v[1] + y, v[2] - s * g]; return [[f(p, y0, -e), f(q, y0, -e), f(q, y1, -e), f(p, y1, -e)], [f(p, y0, t + e), f(q, y0, t + e), f(q, y1, t + e), f(p, y1, t + e)]]; }, block = (m: typeof HULL, [f, g]: [V3[], V3[]]) => solid(k, m, [f, g, ...f.map((v, i) => [v, f[(i + 1) % 4]!, g[(i + 1) % 4]!, g[i]!])]); block(HULL, box(-0.1, high - 0.08, 0)); block(RAIL, box(high - 0.08, high, 0.05)); const n = Math.max(1, Math.round((b.x - a.x) / 0.9)); for (let i = 0; i <= n; i++) { const e = i / n, x = a.x + (b.x - a.x) * e; k.box("wood", x, deck(x), s * (a.b + (b.b - a.b) * e - 0.16), 0.1, high - 0.1, 0.12, { solid: false, bevel: 0, tint: RAIL.tint }); } }
}

export function ship(k: Kit, plan: Plan) {
  hull(k, AFT); hull(k, FORE);
  // amidships only the deck is left, and what's behind it is a way through
  const a = AFT.at(-1)!, b = FORE[0]!, ya = deck(a.x), yb = deck(b.x); solid(k, DECK, [[[a.x, ya, -a.b], [b.x, yb, -b.b], [b.x, yb, b.b], [a.x, ya, a.b]], [[a.x, ya - 0.2, -a.b], [b.x, yb - 0.2, -b.b], [b.x, yb - 0.2, b.b], [a.x, ya - 0.2, a.b]], [[a.x, ya, a.b], [b.x, yb, b.b], [b.x, yb - 0.2, b.b], [a.x, ya - 0.2, a.b]], [[a.x, ya, -a.b], [b.x, yb, -b.b], [b.x, yb - 0.2, -b.b], [a.x, ya - 0.2, -a.b]]]);
  for (const z of [-1.7, 0, 1.7]) beam(k, RAIL, [a.x, ya - 0.24, z], [b.x, yb - 0.24, z], 0.18, 0.16);
  // torn planks round the hole, splinters on the ice, ribs still standing
  for (const s of [-1, 1]) { for (const [x, y, l] of [[-2.2, 0.35, 0.55], [-2.2, 0.8, 0.3], [-2.2, 1.35, 0.7], [-2.2, 1.8, 0.4], [1.3, 0.5, -0.4], [1.3, 0.95, -0.7], [1.3, 1.5, -0.35], [1.3, 2.0, -0.55]] as const) beam(k, HULL, [x, ICE + y, s * (2.45 + (y > 1 ? 0.1 : 0))], [x + l, ICE + y + 0.06, s * (2.6 + (y > 1 ? 0.1 : 0))], 0.07, 0.24); for (const x of [-2.12, 1.22]) beam(k, RAIL, [x, ICE, s * 2.35], [x, deck(x) - 0.2, s * 2.55], 0.14, 0.2); for (let i = 0; i < 6; i++) k.box("siding", -2.6 + i * 0.85 + k.rand(-0.2, 0.2), ICE, s * k.rand(3.1, 4.2), 0.18, 0.04, k.rand(0.5, 1.3), { yaw: k.rand(0, 3), solid: false, bevel: 0, tint: HULL.tint }); }
  k.lamp([-0.4, -0.75, 0], 0xffb870, 14, 7); k.prop("Lantern_01", -1.8, -0.7, 0, 0);
  // slabs of ice heaved up along her
  for (const [x, z, w, d, yaw, tip] of [[-6.8, 3.1, 2.4, 1.3, 0.2, 0.42], [-4.4, 3.4, 1.9, 1.1, -0.3, 0.5], [-7.2, -3.1, 2.2, 1.4, 0.1, -0.45], [-4.2, -3.3, 2.1, 1.2, 0.35, -0.4], [2.9, 3.2, 1.8, 1.1, -0.15, 0.4], [2.7, -3.2, 1.9, 1.1, 0.2, -0.42]] as const) k.box("packIce", x, ICE - 0.25, z, w, 0.34, d + 0.5, { yaw, pitch: tip, tint: 0xeaf6ff, bevel: 0.05 });
  // sides, open amidships where people climb aboard
  for (let i = 0; i + 1 < AFT.length; i++) if (i > 1) bulwark(k, AFT[i]!, AFT[i + 1]!); for (let i = 0; i + 3 < FORE.length; i++) bulwark(k, FORE[i]!, FORE[i + 1]!);
  // the skipper's cabin, with a roof to lie on
  const cy = deck(-6.2), cab = (x0: number, x1: number, y0: number, y1: number, w: number, m: typeof HULL) => k.slab(m.surf, x0, x1, y0, y1, -w, w, { tint: m.tint, bevel: 0.03 }); cab(-7.9, -4.9, cy - 0.3, cy + 1.65, 1.25, paint("siding", 0x3f6f78)); cab(-8.05, -4.75, cy + 1.65, cy + 1.78, 1.42, RAIL); k.slab("snow", -8.0, -5.4, cy + 1.77, cy + 1.86, -1.36, 1.3, { bevel: 0.04 });
  for (const s of [-1, 1]) for (const x of [-7.1, -5.7]) { k.box("winWarm", x, cy + 0.75, s * 1.255, 0.62, 0.5, 0.03, { solid: false, bevel: 0 }); for (const e of [-0.34, 0.34]) k.box("wood", x + e, cy + 0.68, s * 1.27, 0.07, 0.64, 0.05, { solid: false, bevel: 0, tint: 0xf0e4cc }); for (const y of [0.68, 1.26]) k.box("wood", x, cy + y, s * 1.27, 0.75, 0.07, 0.05, { solid: false, bevel: 0, tint: 0xf0e4cc }); k.box("wood", x, cy + 0.75, s * 1.275, 0.04, 0.5, 0.04, { solid: false, bevel: 0, tint: 0xf0e4cc }); }
  k.box("wood", -4.88, cy - 0.1, 0, 0.06, 1.6, 0.8, { solid: false, bevel: 0, tint: 0xc85a40 }); k.cyl("plating", -7.4, cy + 1.78, 0.8, 0.09, 0.09, 0.7, 10, { solid: false, tint: 0x3a3a3a });
  // gangplanks to both banks
  for (const s of [-1, 1]) { ramp(k, [-9.15, 0.01, s * 1.95], [-6.9, deck(-6.9) + 0.01, s * 1.95], 1.05, { cleats: true }); } landing(k, 7.2, 8.7, deck(8) + 0.03, -0.75, 0.75, { kind: "wood" }); ramp(k, [8.65, deck(8) + 0.03, 0], [12.1, 0.02, 0], 1.6, { cleats: true }); rail(k, [8.7, deck(8), -0.8], [11.4, 0.25, -0.8], "rope"); rail(k, [8.7, deck(8), 0.8], [11.4, 0.25, 0.8], "rope");
  for (const s of [-1, 1]) k.box("wood", 9.5, 0, s * 0.62, 0.16, 0.72, 0.16, { bevel: 0, tint: SPAR.tint });
  // hatch, capstan, coiled rope, nets
  const hy = deck(3.9); k.box("wood", 3.9, hy - 0.1, 0, 1.7, 0.75, 1.9, { tint: 0xa87850, bevel: 0.03 }); k.box("cloth", 3.9, hy + 0.64, 0, 1.8, 0.05, 2.0, { solid: false, bevel: 0.02, tint: 0x7a8a78 }); drift(k, 4.1, hy + 0.68, 0.2, 0.8, 0.14); k.cyl("wood", 6.4, deck(6.4) - 0.05, 0, 0.26, 0.2, 0.75, 12, { tint: 0xa87850 }); for (const [x, z] of [[-3.5, 1.9], [2.0, -1.9]] as const) for (let i = 0; i < 3; i++) k.cyl("cloth", x, deck(x) + i * 0.07, z, 0.34 - i * 0.05, 0.32 - i * 0.05, 0.08, 14, { solid: false, tint: 0xd0b888 }); k.prop("barrel_03", -3.4, deck(-3.4) - 0.05, -1.9, 0.3); k.prop("lifebuoy", -4.7, cy + 0.95, 0.85, Math.PI / 2);

  // mast, boom, furled sail, and the nest
  const M = -0.5, my = deck(M), top = my + 10.6, nest = my + 6.6; k.cyl("wood", M, my - 0.4, 0, 0.21, 0.13, 11, 12, { tint: SPAR.tint }); const boom: [V3, V3] = [[M + 0.2, my + 2.35, 0], [M + 6.6, my + 3.6, 0]], gaff: [V3, V3] = [[M + 0.2, my + 2.75, 0], [M + 5.6, my + 3.75, 0]]; pole(k, SPAR, ...boom, 0.09, false, 10); pole(k, SPAR, ...gaff, 0.07, false, 8);
  for (let i = 0; i < 9; i++) { const t = (i + 0.5) / 9; k.sack("cloth", M + 0.3 + t * 5.6, my + 2.42 + t * 1.15, 0, 0.9, 0.42, 0.5, 0, i % 2 ? 0xb8583c : 0xc06444); }
  k.cyl("wood", M, nest - 0.16, 0, 0.85, 1.05, 0.16, 16, { tint: 0xc89a6a }); for (let i = 0; i < 16; i++) { const t = (i / 16) * Math.PI * 2, x = M + Math.cos(t) * 0.99, z = Math.sin(t) * 0.99; k.box("wood", x, nest - 0.02, z, 0.36, 0.62, 0.07, { yaw: -t + Math.PI / 2, bevel: 0, tint: i % 2 ? 0xa8482f : 0xf0e4cc }); } k.cyl("wood", M, nest + 0.6, 0, 1.04, 1.04, 0.06, 16, { solid: false, caps: false, tint: 0x8a5a3c });
  k.drape([M + 0.1, top + 0.1, 0], [M + 0.1, top - 0.95, 0], [M + 2.5, top - 1.15, 0.3], [M + 2.5, top - 0.1, 0.3], 0.1, [0xe8862e, 0xf6efe0, 0x2f6f98], 3); k.cyl("paint", M, top, 0, 0.12, 0.02, 0.2, 10, { solid: false, tint: 0xe0b040 });
  const rope = (p: V3, q: V3) => pole(k, paint("cloth", 0x6a5a48), p, q, 0.018, false, 5); for (const s of [-1, 1]) { for (const x of [-2, 0.9]) rope([x, deck(x) + 0.4, s * 2.6], [M, nest - 0.2, s * 0.1]); for (let i = 1; i < 11; i++) { const t = i / 11.5, q = (x: number): V3 => [x + (M - x) * t, deck(x) + 0.4 + (nest - 0.6 - deck(x)) * t, s * (2.6 - 2.5 * t)]; rope(q(-2), q(0.9)); } } rope([8.6, deck(8.6) + 0.6, 0], [M, top - 0.6, 0]); rope([-8.4, deck(-8.4) + 2.4, 0], [M, top - 0.6, 0]);
  // the bowsprit points at the east side's front doors
  pole(k, SPAR, [7.4, deck(7.4) + 0.55, 0], [12.4, deck(12.4) + 1.9, 0], 0.11, false, 10);

  // who fights here
  const y = deck(-3.8); plan.post([-3.9, y, -0.2], [-3.9, y, -1.7], { team: 0 }); plan.post([-3.9, y, 0.2], [-3.9, y, 1.7], { team: 1 });
}
