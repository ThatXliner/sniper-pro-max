import type { Kit } from "../../kit";
import { lathe, luck, near, pare, under } from "../../parts/hand";
import { lerp, limb, noise, rgb, skin, type V2 } from "../../parts/mesh";
import { beam, paint, pole, solid, type V3 } from "../../parts/forms";
import { landing, rail, ramp } from "../../parts/ways";
import type { Plan } from "../../parts/plan";
import { cushion } from "./snow";
import { instead } from "./lean";

/*
 * The Patience, a sailing barge the ice lifted and jammed from bank to bank. Her stern is down on the west side and her bow rests over the east quay.
 * She lies across the canal, along x. You cross her deck, run through the hole in her side, or duck under her bow; the crow's nest sees both ends and hides nobody.
 */
const ICE = -2.4, HULL = paint("siding", 0x6a4432), WALE = paint("siding", 0xc89a3a), DECK = paint("woodLight", 0xd8c0a0), SPAR = paint("wood", 0xd0a878), RAIL = paint("wood", 0x9a6a48);
/** Height of the deck at x. */
export const deck = (x: number) => -0.7 + ((x + 8.5) / 17) * 1.9;
const ghost = { solid: false, soup: false } as const, bare = { solid: false, bevel: 0 } as const;
interface Rib { x: number; b: number; d: number }
/** The same ribs with others between them, so her sides curve. */
const fair = (r: Rib[]) => r.flatMap((a, i) => { const b = r[i + 1]; if (!b) return [a]; const p = r[i - 1] ?? a, q = r[i + 2] ?? b, mid = (f: "b" | "d") => (9 * (a[f] + b[f]) - p[f] - q[f]) / 16; return [a, { x: (a.x + b.x) / 2, b: mid("b"), d: mid("d") }]; });
const AFT = fair( [{ x: -8.6, b: 2.0, d: 2.2 }, { x: -7, b: 2.4, d: 2.5 }, { x: -4.6, b: 2.6, d: 2.6 }, { x: -2.2, b: 2.65, d: 2.7 }]), FORE = fair([{ x: 1.3, b: 2.6, d: 2.7 }, { x: 3.4, b: 2.5, d: 2.5 }, { x: 5.2, b: 2.1, d: 1.75 }, { x: 6.8, b: 1.45, d: 1.05 }, { x: 8.1, b: 0.72, d: 0.62 }, { x: 8.8, b: 0.2, d: 0.35 }]);
const ring = ({ x, b, d }: Rib): V3[] => { const y = deck(x); return [[x, y, -b], [x, y - d * 0.5, -b * 0.93], [x, y - d, -b * 0.45], [x, y - d, b * 0.45], [x, y - d * 0.5, b * 0.93], [x, y, b]]; };

function hull(k: Kit, ribs: Rib[]) { instead(k, () => plain(k, ribs), (g) => planked(g, ribs)); }
/** How far down each strake starts, as a share of the way round from the deck to the keel. */
const STRAKES = [0, 0.1, 0.24, 0.38, 0.52, 0.66, 0.82, 1] as const, tarred = (u: number): V3 => rgb(u > 0.9 ? 0x2c2624 : 0x6a4432);
/** Her sides as one skin from end to end, planks running with her and every other butt somewhere else, over the plain hull that stops bullets. */
function planked(g: Kit, ribs: Rib[]) {
  const at = (r: Rib, e: number, t: number, off = 0): V3 => { const p = ring(r), a = e < 0 ? [p[0]!, p[1]!, p[2]!] : [p[5]!, p[4]!, p[3]!], [i, f] = t < 0.5 ? [0, t * 2] : [1, t * 2 - 1], q = lerp(a[i]!, a[i + 1]!, f); return [q[0], q[1], q[2] + e * off]; }, X = ribs.map((r) => r.x);
  for (const e of [-1, 1]) {
    const grid = ribs.map((r) => STRAKES.map((t) => at(r, e, t))), run = (i: number, j: number): V2 => [X[i]!, STRAKES[j]! * 2.9]; skin(g, "siding", grid, { ...ghost, crease: 0.75, flip: e > 0, uv: run, sharp: true, tint: (_i, j) => tarred(STRAKES[j]!) });
    // two rubbing strakes of oak, bent round her
    for (const [t, h, hex] of [[0.03, 0.1, 0xc89a3a], [0.21, 0.06, 0xc89a3a]] as const) { const line = ribs.map((r) => { const a = at(r, e, t), b = at(r, e, t + h); return [[a[0], a[1], a[2]], [a[0], a[1], a[2] + e * 0.065], [b[0], b[1], b[2] + e * 0.065], [b[0], b[1], b[2]]] as V3[]; }); skin(g, "woodLight", line, { ...ghost, crease: 0.6, flip: e > 0, tint: hex, uv: (i, j) => [X[i]!, j * 0.1 + t] }); }
  }
  const bottom = ribs.map((r) => { const p = ring(r); return [p[2]!, p[3]!]; }); skin(g, "siding", bottom, { ...ghost, tint: 0x2c2624, uv: (i, j) => [X[i]!, j * 0.9] }); skin(g, "woodLight", ribs.map((r) => { const p = ring(r); return [p[0]!, p[5]!]; }), { ...ghost, flip: true, crease: 0.2, tint: DECK.tint, uv: (i, j) => [X[i]!, ring(ribs[i]!)[j ? 5 : 0]![2]] });
  for (const [r, w] of [[ribs[0]!, -1], [ribs.at(-1)!, 1]] as const) { const p = ring(r); if (w > 0) p.reverse(); g.poly("siding", p, [w, 0, 0], p.map((q): V2 => [q[2], q[1]]), HULL.tint, false, false); }
}
function plain(k: Kit, ribs: Rib[]) {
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
  const cy = deck(-6.2), cab = (x0: number, x1: number, y0: number, y1: number, w: number, m: typeof HULL) => k.slab(m.surf, x0, x1, y0, y1, -w, w, { tint: m.tint, bevel: 0.03 }); cab(-7.9, -4.9, cy - 0.3, cy + 1.65, 1.25, paint("siding", 0x3f6f78)); cab(-8.05, -4.75, cy + 1.65, cy + 1.78, 1.42, RAIL); instead(k, () => k.slab("snow", -8.0, -5.4, cy + 1.77, cy + 1.86, -1.36, 1.3, { bevel: 0.04 }), (g) => cushion(g, luck([-6.7, cy, 0], 75), -6.7, cy + 1.775, -0.03, 2.64, 2.7, 0.105));
  instead(k, () => { for (const s of [-1, 1]) for (const x of [-7.1, -5.7]) { k.box("winWarm", x, cy + 0.75, s * 1.255, 0.62, 0.5, 0.03, { solid: false, bevel: 0 }); for (const e of [-0.34, 0.34]) k.box("wood", x + e, cy + 0.68, s * 1.27, 0.07, 0.64, 0.05, { solid: false, bevel: 0, tint: 0xf0e4cc }); for (const y of [0.68, 1.26]) k.box("wood", x, cy + y, s * 1.27, 0.75, 0.07, 0.05, { solid: false, bevel: 0, tint: 0xf0e4cc }); k.box("wood", x, cy + 0.75, s * 1.275, 0.04, 0.5, 0.04, { solid: false, bevel: 0, tint: 0xf0e4cc }); }
  k.box("wood", -4.88, cy - 0.1, 0, 0.06, 1.6, 0.8, { solid: false, bevel: 0, tint: 0xc85a40 }); }, (g) => cabin(g, cy)); k.cyl("plating", -7.4, cy + 1.78, 0.8, 0.09, 0.09, 0.7, 10, { solid: false, tint: 0x3a3a3a });
  // gangplanks to both banks
  for (const s of [-1, 1]) { ramp(k, [-9.15, 0.01, s * 1.95], [-6.9, deck(-6.9) + 0.01, s * 1.95], 1.05, { cleats: true }); } landing(k, 7.2, 8.7, deck(8) + 0.03, -0.75, 0.75, { kind: "wood" }); ramp(k, [8.65, deck(8) + 0.03, 0], [12.1, 0.02, 0], 1.6, { cleats: true }); rail(k, [8.7, deck(8), -0.8], [11.4, 0.25, -0.8], "rope"); rail(k, [8.7, deck(8), 0.8], [11.4, 0.25, 0.8], "rope");
  for (const s of [-1, 1]) k.box("wood", 9.5, 0, s * 0.62, 0.16, 0.72, 0.16, { bevel: 0, tint: SPAR.tint });
  // hatch, capstan, coiled rope, nets
  const hy = deck(3.9); instead(k, () => { k.box("wood", 3.9, hy - 0.1, 0, 1.7, 0.75, 1.9, { tint: 0xa87850, bevel: 0.03 }); k.box("cloth", 3.9, hy + 0.64, 0, 1.8, 0.05, 2.0, { solid: false, bevel: 0.02, tint: 0x7a8a78 }); k.dome("snow", 4.1, hy + 0.68 - 0.04, 0.2, 0.8, 0.14, 0xffffff, false); k.cyl("wood", 6.4, deck(6.4) - 0.05, 0, 0.26, 0.2, 0.75, 12, { tint: 0xa87850 }); for (const [x, z] of [[-3.5, 1.9], [2.0, -1.9]] as const) for (let i = 0; i < 3; i++) k.cyl("cloth", x, deck(x) + i * 0.07, z, 0.34 - i * 0.05, 0.32 - i * 0.05, 0.08, 14, { solid: false, tint: 0xd0b888 }); }, (g) => gear(g, hy)); k.prop("barrel_03", -3.4, deck(-3.4) - 0.05, -1.9, 0.3); k.prop("lifebuoy", -4.7, cy + 0.95, 0.85, Math.PI / 2);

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

/** The skipper's cabin from outside: a door with a frame, hinges and a handle, and windows with sills and somebody's curtains. */
function cabin(g: Kit, cy: number) {
  const l = luck([-6.4, cy, 0], 76), trim = 0xf0e4cc, box = (s: "paint" | "wood" | "zinc" | "cloth" | "winWarm" | "limewash", x: number, y: number, z: number, w: number, h: number, d: number, tint: number) => g.box(s, x, y, z, w, h, d, { ...bare, tint });
  for (const s of [-1, 1]) for (const x of [-7.1, -5.7]) pare(g, () => {
    const y = cy + 0.75, o = s * 1.25; box("winWarm", x, y, o + s * 0.004, 0.62, 0.5, 0.012, 0xb89070); for (const e of [-1, 1]) { const c = near(l, 0xb8483a, 0.08); for (let i = 0; i < 3; i++) box("cloth", x + e * (0.28 - i * 0.055), y, o + s * (i % 2 ? 0.011 : 0.016), 0.056, 0.5, 0.012, i % 2 ? near(l, 0x983a30, 0.05) : c); box("wood", x + e * 0.345, y - 0.05, o + s * 0.02, 0.075, 0.6, 0.05, trim); }
    box("wood", x, y + 0.5, o + s * 0.026, 0.84, 0.085, 0.062, trim); box("wood", x, y - 0.075, o + s * 0.05, 0.86, 0.05, 0.12, trim); box("paint", x, y, o + s * 0.024, 0.026, 0.5, 0.03, trim); box("paint", x, y + 0.27, o + s * 0.022, 0.62, 0.024, 0.026, trim);
  }, (_x, _y, nz) => nz * s < -0.9);
  const X = -4.87, y0 = cy + 0.11; pare(g, () => { for (let i = 0; i < 5; i++) box("wood", X + 0.012, y0, -0.32 + i * 0.16, 0.05, 1.42, 0.152, near(l, 0xc85a40, 0.07)); for (const e of [-1, 1]) box("wood", X, y0 - 0.1, e * 0.45, 0.09, 1.6, 0.09, trim); box("wood", X, y0 + 1.42, 0, 0.1, 0.09, 1.02, trim); for (const y of [0.2, 1.14]) { box("zinc", X + 0.045, y0 + y, 0.12, 0.018, 0.05, 0.56, 0x4a4e52); } box("wood", X + 0.045, y0 + 0.62, 0, 0.02, 0.1, 0.76, 0xa84a34); }, (nx) => nx < -0.9);
  lathe(g, "zinc", [X + 0.05, y0 + 0.74, -0.3], [[0.016, 0], [0.014, 0.03], [0.032, 0.045], [0.026, 0.075], [0, 0.082]], { seg: 8, roll: -Math.PI / 2, tint: 0xd8b050 }); g.cyl("winWarm", X + 0.034, y0 + 1.3, 0.0, 0.09, 0.09, 0.012, 10, { ...bare, roll: -Math.PI / 2, tint: 0xb89070 });
}
/** What lies about on deck: the hatch under its cover, battened down, the capstan, and rope flaked down in rings. */
function gear(g: Kit, hy: number) {
  const l = luck([3.9, hy, 0], 77), x = 3.9, y = hy - 0.1; pare(g, () => {
    for (const e of [-1, 1]) for (let i = 0; i < 3; i++) { g.box("wood", x, y + i * 0.235, e * 0.93, 1.7, 0.225, 0.05, { ...bare, tint: near(l, 0xa87850, 0.08) }); g.box("wood", x + e * 0.83, y + i * 0.235, 0, 0.05, 0.225, 1.82, { ...bare, tint: near(l, 0xa87850, 0.08) }); } for (const a of [-1, 1]) for (const b of [-1, 1]) g.box("plating", x + a * 0.835, y + 0.1, b * 0.935, 0.07, 0.56, 0.07, { ...bare, tint: 0x4a4e54 });
  }, under);
  // the tarpaulin: it sags between the boards, hangs down over the coaming and is held by battens and wedges
  const K = [-1, -0.99, -0.5, 0, 0.5, 0.99, 1], P = K.map((u) => K.map((v): V3 => { const edge = Math.max(Math.abs(u), Math.abs(v)) === 1, X = u * 0.875, Z = v * 0.975; return [x + X, edge ? hy + 0.5 - 0.035 * noise(u * 4 + 3, v * 5) : hy + 0.655 - 0.028 * noise(u * 2.3 + 5, v * 2.3) - (Math.abs(u) === 0.99 || Math.abs(v) === 0.99 ? 0.012 : 0), Z]; })); skin(g, "cloth", P, { ...ghost, crease: 0.6, flip: true, tint: (i, j) => rgb(0x7a8a78, 0.86 + 0.2 * noise(i * 1.3, j * 1.3)) });
  for (const e of [-1, 1]) { g.box("wood", x, hy + 0.52, e * 0.985, 1.66, 0.045, 0.026, { ...bare, tint: 0xc8a070 }); for (const u of [-0.5, 0, 0.5]) g.box("wood", x + u, hy + 0.5, e * 1.005, 0.07, 0.085, 0.04, { ...bare, tint: 0x8a6040 }); } cushion(g, l, x + 0.12, hy + 0.632, 0.1, 1.35, 1.5, 0.12);
  // capstan: a waisted barrel with whelps, a drumhead with holes for the bars, one bar left in
  const cy = deck(6.4) - 0.02; lathe(g, "wood", [6.4, cy, 0], [[0.3, 0], [0.3, 0.06], [0.2, 0.09], [0.165, 0.32], [0.19, 0.52], [0.255, 0.55], [0.265, 0.68], [0.22, 0.73], [0, 0.735]], { seg: 14, tint: (_u, j) => rgb(j > 4 ? 0xc49060 : j < 2 ? 0x6a5040 : 0xa87850) }); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; g.box("wood", 6.4 + Math.cos(a) * 0.185, cy + 0.08, Math.sin(a) * 0.185, 0.05, 0.44, 0.05, { ...bare, yaw: -a, tint: 0x8a6040 }); if (i % 2) g.box("rubber", 6.4 + Math.cos(a) * 0.258, cy + 0.585, Math.sin(a) * 0.258, 0.02, 0.06, 0.06, { ...bare, yaw: -a, tint: 0x2a2624 }); }
  // two coils, wound the way anybody would
  for (const [cx, cz] of [[-3.5, 1.9], [2.0, -1.9]] as const) { const base = deck(cx), p: V3[] = Array.from({ length: 54 }, (_, i) => { const a = i * 0.36 * Math.PI * 0.62, t = i / 53, lay = Math.floor(t * 3), r = 0.33 - lay * 0.045 - 0.02 * noise(i * 0.7, cx); return [cx + Math.cos(a) * r, base + 0.03 + t * 0.15, cz + Math.sin(a) * r]; }); p.push([cx + 0.42, base + 0.05, cz + 0.05], [cx + 0.62, base + 0.028, cz - 0.12 * Math.sign(cz)]); limb(g, "cloth", p, () => 0.026, 4, { ...ghost, crease: -1, tint: (_i, j) => rgb(0xd0b888, 0.82 + 0.2 * (j % 2)) }); g.cyl("cloth", cx, base + 0.002, cz, 0.3, 0.27, 0.1, 10, { ...bare, tint: 0x9a8460 }); }
}
