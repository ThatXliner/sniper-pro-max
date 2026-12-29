import type { Kit, MapPlan } from "../kit";
import { bell } from "../parts/bells";
import { building, hipRoof, STYLES, type Built, type Style } from "../parts/buildings";
import { around, beam, on, paint, pole, prism, solid, unseen, type Face, type Paint, type V2, type V3 } from "../parts/forms";
import { bush, clump, pine } from "../parts/green";
import { boulder, horizon } from "../parts/ground";
import { item } from "../parts/inside";
import { column, gateway, lowWall as wallOf } from "../parts/masonry";
import { instead, luck, near, seen } from "../parts/hand";
import { hung } from "../parts/hung";
import { lit } from "../parts/moods";
import { Plan } from "../parts/plan";
import { tub } from "../parts/pool";
import { bridge, catwalk, landing, rail, stairs, takeoff, wallLamp } from "../parts/ways";
import { barrels, bench, campfire, crate, crates, pallet, stall, tent } from "../parts/yard";
import { books, dorm, guests, kitchen, order, prayerHall, refectory, sandRoom } from "./staredown/rooms";
import { bed, bosses, courtRoof, crypt, goats, logs, pebble, planter, relief, rug, shelter, shoulder, slung, spring, striker, thinRope, wheelWall } from "./staredown/outside";
import { bunting, clouds, FLAGS, oval, rock, rounded } from "./staredown/rock";
import { bedroll, cushion, eyes, finial, flame, lamplet, sheetOn, trunk } from "./staredown/temple";

/*
 * Two monasteries on two rocks, a stone causeway winding between them, and cloud where the ground should be.
 * Everything is laid out for the south rock (z > 0) and turned half way round for the north, so the plank walk on your left is on theirs too.
 * Ways over: the causeway, the boards slung under it, the plank walk behind the fins of rock (left), the rope bridges (right), and three stones from the causeway to the ropes for anybody who can jump.
 */
const plan = new Plan("turn"), LOW = -4.4, PATH = -5, P1 = 4, F = 4, TOP = 16, W = 3.5, OUT = 46, END = 86;
/** The middle of the causeway. */
const cx = (z: number) => 9 * Math.sin((Math.PI * z) / 40);

const RED = 0x8c3a30, base: Style = { ...STYLES.greek, trim: paint("wood", 0x9a5a44), frame: 0x3a2a26, inner: paint("limewash", 0xf4e6d0), floor: paint("woodLight", 0xc8a888), ceiling: 0xd8b890, storey: F, thick: 0.45, arch: false, window: { kind: "lattice", w: 1.25, h: 1.5, sill: 0.92, every: 3.3 }, door: { kind: "plank", w: 1.6, h: 2.6, tint: 0x8c4a38 }, crown: "brackets", roof: { kind: "flat", m: paint("slab", 0xf0e4d4) } };
const WHITE: Style = { ...base, wall: paint("limewash", 0xfffaf0) };
const EARTH: Style = { ...base, wall: paint("limewash", 0xd8785a), trim: paint("wood", 0xd8c8b0), frame: 0xf0e4d0, inner: paint("limewash", 0xf0dcc8), door: { ...base.door, tint: 0x3f6a78 }, roof: { kind: "flat", m: paint("terracotta", 0xf0d8c8) } };
/** Tall enough to duck behind and low enough to shoot over. */
const CHEST = { high: 0.95 };
/** Chest-high walls in the rock they stand on. */
const lowWall = (k: Kit, a: V2, b: V2, y: number, high?: number) => wallOf(k, a, b, y, high, paint("rubbleWall", 0xe8ecf4));
const GOLD = paint("paint", 0xe8b040), JADE = paint("paint", 0x5fa890);

function half(k: Kit) {
  const st = plan.by(WHITE, EARTH), band = plan.by(paint("paint", RED), paint("limewash", 0xfff4e4)), cap = plan.by(GOLD, JADE);
  island(k); terrace(k); const b = houses(k, st, band, cap); causeway(k, cap); walk(k); ropes(k); needle(k, cap); yard(k, cap); lines(k); fights(b);
}

// ---------------------------------------------------------------- the rock
const RIM: V2[] = [[-13, 47.6], [13, 47.6], [21, 44], [29, 43.4], [34, 47], [38, 53], [41, 61], [40, 71], [34, 80], [20, 84.6], [0, 85.4], [-20, 84.6], [-34, 80], [-40, 71], [-41, 60], [-37, 53.4], [-30.6, 51.2], [-29.6, 45], [-21, 44]];
function island(k: Kit) {
  rock(k, rounded(RIM), 0, { top: "meadow", green: 0xe8e0b8, rough: 0.9 });
  // paved where people walk
  for (const [a, b, c, d, y] of [[-13, 13, 47.4, 50.2, 0.02], [-28, 28, 71, 77, 0.02], [-14.6, -12, 50, 71, 0.025], [12, 14.6, 50, 71, 0.025], [-31.4, -13, 48.4, 53.4, 0.03], [-34.6, -31.4, 51.4, 53.8, 0.02], [13, 31, 47, 50, 0.03]] as const) k.slab("cobble", a, b, -0.2, y, c, d, { bevel: 0, tint: 0xd6deec });
}
/** The front terrace on its arches, with a vault under it that opens onto the drop. */
const HOLE = [3.4, 9.3, 45.7, 47.3] as const;
function terrace(k: Kit) {
  const m = paint("blocks", plan.by(0xd0daea, 0xdcd0c8)), X = 13, [z0, z1] = [39.4, 47.8], f: Face = { k, side: "z-", at: z0 };
  for (const [a, b, c, d] of around([-X, X, z0, z1], [[...HOLE]])) k.slab("cobble", a, b, -0.45, 0, c, d, { bevel: 0, tint: 0xd6deec, draw: { max: [0, 0.008, 0] } });
  k.wall(m.surf, "x", z0 + 0.35, -X, X, LOW - 0.4, -0.44, 0.7, [{ at: cx(39.6), w: 2.8, h: 2.9, sill: 0.4 }, { at: -7.6, w: 2.2, h: 1.7, sill: 1.35 }, { at: 7.8, w: 2.2, h: 1.7, sill: 1.35 }], { tint: m.tint }); k.wall(m.surf, "x", z1 + 0.2, -X, X, LOW - 0.4, -0.44, 0.4, [], { tint: m.tint }); for (const s of [-1, 1]) k.wall(m.surf, "z", s * (X - 0.35), z0, z1 + 0.3, LOW - 0.4, -0.44, 0.7, [], { tint: m.tint });
  gateway(f, cx(39.6), LOW, 2.8, 2.9); k.slab("slab", -X, X, LOW - 0.4, LOW, z0, z1, { bevel: 0, tint: 0xf0e4d8, draw: { min: [0.01, 0, 0.01], max: [-0.01, 0.008, -0.01] } });
  // the wall goes on down, propped, till the cloud takes it
  k.slab(m.surf, -X, X, -32, LOW - 0.38, z0, z1 + 4, { bevel: 0, tint: m.tint }); for (const x of [-12, -6, 6, 12]) prism(k, m, "x", x - 0.9, x + 0.9, [[z0 + 0.1, -1.6], [z0 - 0.9, -7], [z0 - 1.5, -26], [z0 + 0.1, -26]]); k.slab("limewash", -X - 0.12, X + 0.12, -0.44, -0.2, z0 - 0.14, z0 + 0.1, { solid: false, tint: 0xe8dccb });
  for (const x of [-9, -4.6, 4.6]) column(k, x, LOW, 43.4, 0.34, -LOW - 0.45, { m: paint("sandstone", 0xf0e4d4) });
  stairs(k, HOLE[0] - 0.35, LOW, (HOLE[2] + HOLE[3]) / 2, "x+", 1.5, -LOW, { m: paint("blocks", 0xccd6e4) }); rail(k, [HOLE[0], 0, HOLE[2] - 0.05], [HOLE[1], 0, HOLE[2] - 0.05], "wood"); rail(k, [HOLE[0], 0, HOLE[3] + 0.05], [HOLE[1], 0, HOLE[3] + 0.05], "wood"); rail(k, [HOLE[0], 0, HOLE[2]], [HOLE[0], 0, HOLE[3]], "wood");
  for (const x of [-6.8, 0.6, 9.6]) k.lamp([x, LOW + 2.7, 43.4], 0xffc078, 18, 9);
  crypt(k, around([-12.3, 12.3, 40.1, 47.7], [[...HOLE]]), -0.45, [-9, -4.6, 0, 4.6, 9.6].map((x) => [[x, 40.1], [x, x === 4.6 ? 45.6 : 47.7]] as const), [-6.8, 0.6, 9.6].map((x): V3 => [x, LOW + 3.1, 43.4]));
  shoulder(k, 2.05, -2.35, 47.95, 1.5, 1.4, 0.5);
  item(k, "sacks", -11.9, LOW, 45.4, Math.PI / 2); item(k, "barrels", -9, LOW, 47.7, Math.PI); item(k, "shelves", -4.6, LOW, 47.7, Math.PI); item(k, "crates", 12.1, LOW, 42.4, -Math.PI / 2); crates(k, [-10.6, LOW, 41.8], 0.4, 3);
  // the edge people fight over
  for (const [a, b] of [[-12.8, -8.6], [8.6, 12.8]] as const) lowWall(k, [a, z0 + 0.3], [b, z0 + 0.3], 0); for (const [a, b] of [[-8.6, -3.6], [3.8, 8.6]] as const) rail(k, [a, 0, z0 + 0.2], [b, 0, z0 + 0.2], "wood"); for (const s of [-1, 1]) lowWall(k, [s * 12.8, z0 + 0.3], [s * 12.8, 44.6], 0);
  lowWall(k, [-9.4, 43], [-5, 43], 0, 1.05); lowWall(k, [5, 42.6], [9.4, 42.6], 0, 1.05);
}

// ---------------------------------------------------------------- the monastery
const SHELF = 11.95;
/** The dark frieze under a roof, with gilt bosses along it. */
function frieze(k: Kit, r: readonly [number, number, number, number], y: number, m: Paint, boss: Paint, high = 1.1) {
  for (const side of ["z-", "z+", "x-", "x+"] as const) { const X = side[0] === "x", at = { "x-": r[0], "x+": r[1], "z-": r[2], "z+": r[3] }[side], [a, b] = X ? [r[2], r[3]] : [r[0], r[1]], f: Face = { k, side, at }; on(f, m.surf, (a + b) / 2, y - high, 0.05, b - a + 0.2, high, 0.1, { tint: m.tint }); on(f, "limewash", (a + b) / 2, y - high - 0.1, 0.08, b - a + 0.24, 0.1, 0.16, { tint: 0xf0e4d0 }); bosses(k, { k, side, at }, a, b, y - high / 2, Math.min(0.27, high * 0.34), boss); }
}
/** The foot of a mountain wall leans in. Dressing over a straight one. */
function batter(k: Kit, r: readonly [number, number, number, number], y: number, high: number, m: Paint, lean = 0.55) {
  for (const s of [-1, 1]) for (const [axis, at, a, b] of [["z", s > 0 ? r[1] : r[0], r[2], r[3]], ["x", s > 0 ? r[3] : r[2], r[0], r[1]]] as const) for (const e of [0, 1]) { const u0 = e ? b - 1.1 : a - 0.0, u1 = u0 + 1.1; prism(k, m, axis, u0, u1, [[at - s * 0.05, y - 0.1], [at + s * lean, y - 0.1], [at - s * 0.05, y + high]]); }
}
interface Houses { base: Built; tower: Built; east: Built; west: Built }
function houses(k: Kit, st: Style, band: Paint, cap: Paint): Houses {
  // the great base: a hall you can run through, with the terrace on top
  const base = building(k, { x0: -SHELF, x1: SHELF, z0: 50, z1: 71, floors: 1, style: st, ...CHEST, doors: [["z-", -8, 0, { w: 1.8 }], ["z-", 8, 0, { w: 1.8 }], ["z+", -4, 0, { w: 2 }], ["z+", 7, 0, { w: 1.8 }], ["x-", 58.6], ["x+", 62]], walls: [["x", 60.5, [-6, 5]]], dress: [null], stairs: [{ side: "x+", from: 69.6, toward: "-" }], blank: ["z-"], gaps: [["z-", 0, 5], ["x+", 56, 2.2], ["x-", 62, 3], ["z+", 0, 2.4]] } as Parameters<typeof building>[1]);
  const tower = building(k, { x0: -7, x1: 7, z0: 55, z1: 68.4, y: P1, floors: 3, style: st, ...CHEST, doors: [["z-", 0, 0, { w: 2 }], ["z+", 0, 0, { w: 1.8 }], ["z-", 0, 1, { w: 2, bare: true }], ["x+", 57.4, 1, { bare: true }]], windows: [["z-", -3.2, 2], ["z-", 3.2, 2], ["x-", 58.4, 1], ["x+", 63.4, 2]], stairs: [{ side: "x-", from: 67, toward: "-" }], dress: [null, null, null], gaps: [["z-", 0, 1.6]] } as Parameters<typeof building>[1]);
  const o = order(plan.side > 0); prayerHall(k, o); books(k, o); dorm(k, o); refectory(k, o); sandRoom(k, o); guests(k, o); kitchen(k, o);
  // the furniture that stood here rolled this many dice, and everything built after it still counts on them
  for (let i = plan.by(1354, 1328); i > 0; i--) k.rand();
  frieze(k, [-7, 7, 55, 68.4], TOP - 0.05, band, cap, 1.35); frieze(k, [-SHELF, SHELF, 50, 71], P1 - 0.1, band, cap, 0.7); batter(k, [-SHELF, SHELF, 50, 71], 0, 3, st.wall); batter(k, [-7, 7, 55, 68.4], P1, 7, st.wall, 0.45);
  // the big stair up the front
  stairs(k, 0, 0, 50 - 5.68, "z+", 4.8, P1, { m: paint("blocks", 0xd6deec), rails: [-1, 1], rail: "wood" });
  // a gallery round the second floor, its east arm reaching for the next roof
  const Y = P1 + F; landing(k, -8.6, 9.3, Y, 52.4, 55, { kind: "wood", legs: P1 }); landing(k, 7, SHELF, Y, 55, 59.4, { kind: "wood", legs: P1 }); landing(k, -9.4, -7, Y, 53.4, 60.4, { kind: "wood", legs: P1, draw: { min: [0, -0.018, 0], max: [0, -0.018, 0] } });
  for (const [a, b] of [[[-8.6, Y, 52.45], [-4.6, Y, 52.45]], [[-1.8, Y, 52.45], [1.8, Y, 52.45]], [[4.6, Y, 52.45], [9.3, Y, 52.45]], [[9.25, Y, 52.4], [9.25, Y, 55]], [[9.3, Y, 55.04], [SHELF, Y, 55.04]], [[7, Y, 59.36], [SHELF, Y, 59.36]], [[-9.35, Y, 53.4], [-9.35, Y, 60.4]], [[-9.4, Y, 60.36], [-7, Y, 60.36]]] as [V3, V3][]) rail(k, a, b, "wood"); for (const x of [-3.2, 3.2]) { k.slab("wood", x - 1.4, x + 1.4, Y, Y + 0.95, 52.4, 52.52, { tint: band.tint }); k.slab("wood", x - 1.45, x + 1.45, Y + 0.95, Y + 1.02, 52.36, 52.56, { tint: 0xc89868 }); }
  takeoff(k, [SHELF - 0.1, 55.8], [SHELF - 0.1, 58.8], Y);
  // the lantern on the roof: the highest thing here, and open on every side
  const L = { x0: -2.6, x1: 2.6, z0: 60.4, z1: 65.4 }; for (const x of [L.x0 + 0.25, L.x1 - 0.25]) for (const z of [L.z0 + 0.25, L.z1 - 0.25]) { k.box("wood", x, TOP, z, 0.32, 2.75, 0.32, { tint: band.surf === "paint" ? 0xb04838 : 0xf0e4d0 }); }
  hipRoof(k, { ...L, y: TOP + 2.75, m: cap, wall: cap, pitch: 0.55, over: 0.9 }); k.box("limewash", 0, TOP, (L.z0 + L.z1) / 2, 2.2, 0.95, 1.2, { tint: 0xe8dccb }); unseen(k, () => k.cyl(cap.surf, 0, TOP + 4.5, 62.9, 0.34, 0.12, 0.5, 12, { tint: cap.tint }));
  seen(k, (g) => { finial(g, cap, [0, TOP + 4.42, 62.9], 1.55, { r: 0.4, seg: 12 }); shelter(g, { ...L, y: TOP + 2.75, over: 0.9 }, [[-2.35, 60.65], [2.35, 60.65], [-2.35, 65.15], [2.35, 65.15]], plan.by(0x2f5f7a, 0x8c4a38)); goats(g, [0, TOP + 0.95, 62.62], 0); });
  for (const [x, z] of [[-6.4, 55.6], [6.4, 55.6], [-6.4, 67.8], [6.4, 67.8]] as const) seen(k, (g) => finial(g, cap, [x, TOP + 0.95, z], 1.5, { r: 0.36, seg: 12 }));
  // painted on the tower the day it was finished, and on the other one the day after
  seen(k, (g) => eyes(g, sheetOn({ k: g, side: "z-", at: 55 }, 0, 11.55, 0.02), 4.3, plan.by(0x2f5f8a, 0x3f7a4a)));
  // east: the guest house. Its middle floor is a plank away from the terrace and its roof is a jump from the gallery
  const east = building(k, { x0: 14.65, x1: 26, z0: 52, z1: 63, floors: 2, style: { ...st, wall: plan.by(paint("ochre", 0xfff0d8), paint("limewash", 0xfff4e6)) }, ...CHEST, doors: [["z-", 20], ["z+", 18], ["x-", 56, 1, { bare: true }], ["x+", 60, 1, { bare: true }]], windows: [["z-", 18, 1], ["z-", 23.4, 1]], stairs: [{ side: "x+", from: 53.4, toward: "+" }], dress: [null, null], gaps: [["x-", 57.3, 3.2], ["z-", 20.4, 2]] } as Parameters<typeof building>[1]);
  frieze(k, [14.65, 26, 52, 63], 7.95, band, cap, 0.8); landing(k, SHELF, 14.75, P1 + 0.012, 55, 57, { kind: "wood", rails: ["z0", "z1"], rail: "wood" }); takeoff(k, [14.75, 55.9], [14.75, 58.7], 8);
  landing(k, 26, 28, P1, 58.6, 61.6, { kind: "wood", legs: 0, rails: ["x1", "z1"] }); stairs(k, 27, 0, 58.6 - 5.68, "z+", 1.5, P1, { kind: "open", rails: [-1, 1], rail: "wood", m: paint("woodLight", 0xd8b898) });
  // west: the kitchen, one floor, its roof a jump from the terrace
  const west = building(k, { x0: -26, x1: -14.65, z0: 56, z1: 66, floors: 1, style: { ...st, wall: plan.by(paint("limewash", 0xfffaf0), paint("limewash", 0xe8a078)) }, ...CHEST, doors: [["x+", 59], ["z+", -22], ["z-", -20]], dress: [null], gaps: [["x+", 62, 3.2], ["z+", -18.6, 1.5], ["z-", -20, 2]], chimneys: [[-24, 58]] } as Parameters<typeof building>[1]);
  frieze(k, [-26, -14.65, 56, 66], 3.95, band, cap, 0.7); takeoff(k, [-SHELF + 0.1, 60.6], [-SHELF + 0.1, 63.4], P1); takeoff(k, [-14.75, 60.6], [-14.75, 63.4], P1);
  const [hx] = stairs(k, -25.2, 0, 66.8, "x+", 1.5, P1, { rails: [1], rail: "wood", m: paint("blocks", 0xccd6e4) }); k.slab("slab", hx, hx + 1.6, P1 - 0.3, P1, 66, 67.6, { bevel: 0 }); rail(k, [hx, P1, 67.55], [hx + 1.6, P1, 67.55], "wood"); rail(k, [hx + 1.56, P1, 66], [hx + 1.56, P1, 67.6], "wood"); k.box("wood", hx + 1.4, 0, 67.4, 0.18, P1 - 0.3, 0.18);
  for (const [x, y] of [[-5.6, 2.7], [5.6, 2.7]] as const) wallLamp({ k, side: "z-", at: 50 }, x, y);
  return { base, tower, east, west };
}

// ---------------------------------------------------------------- the causeway
const PIERS = [12.6, 21.4, 30.4] as const, GAPS: [number, number, number][] = [[-1, 16.4, 19.2], [1, 27, 30], [-1, 33.6, 36]];
/** The causeway's edge at `z`, `side` metres to the right of its middle. */
const edge = (z: number, side: number): V2 => { const d = (9 * Math.PI / 40) * Math.cos((Math.PI * z) / 40), L = Math.hypot(1, d); return [cx(z) + side / L, z - (side * d) / L]; };
/** A strip of stone along the causeway from `a` to `b`, between two distances from its middle. The heights may change along it. */
function strip(k: Kit, m: Paint, a: number, b: number, s0: number, s1: number, y0: (z: number) => number, y1: (z: number) => number, gap = 1.5, hard = true) {
  const n = Math.max(1, Math.round((b - a) / gap)); for (let i = 0; i < n; i++) { const p = a + ((b - a) * i) / n, q = a + ((b - a) * (i + 1)) / n, c = ([[p, s0], [p, s1], [q, s1], [q, s0]] as V2[]).map(([z, s]) => [edge(z, s), z] as const), lo = c.map(([e, z]): V3 => [e[0], y0(z), e[1]]), hi = c.map(([e, z]): V3 => [e[0], y1(z), e[1]]); solid(k, m, [lo, hi, ...lo.map((_, j) => { const h = (j + 1) % 4; return [lo[j]!, lo[h]!, hi[h]!, hi[j]!]; })], hard); }
}
function causeway(k: Kit, cap: Paint) {
  const A = 7.6, B = 40.2, m = paint("blocks", 0xd6deec), at = (y: number) => () => y, body = paint("blocks", 0xc8d2e2);
  strip(k, paint("cobble", 0xdce4f0), A, B, -W, W, at(-0.3), at(0.0)); strip(k, body, A, B, -W + 0.12, W - 0.12, at(-0.95), at(-0.3));
  // arches between the piers
  const feet = [7.2, ...PIERS, 39.4]; for (let i = 0; i + 1 < feet.length; i++) { const [a, b] = [feet[i]! + (i ? 0.8 : 0), feet[i + 1]! - 0.8], low = (z: number) => { const u = Math.min(1, Math.abs((2 * (z - a)) / (b - a) - 1)); return -1.25 - 3 * (1 - Math.sqrt(1 - u * u * 0.98)); }; for (const e of [-1, 1]) { strip(k, body, a, b, e * (W - 0.12), e * (W - 0.85), low, at(-0.94), 0.8); strip(k, paint("limewash", 0xf0e2d0), a, b, e * (W - 0.06), e * (W - 0.4), (z) => low(z) - 0.06, (z) => low(z) + 0.3, 0.8, false); } }
  for (const z of PIERS) for (const e of [-1, 1]) { const [x, y] = edge(z, e * 2.55), yaw = Math.atan2((9 * Math.PI / 40) * Math.cos((Math.PI * z) / 40), 1); k.box(body.surf, x, -34, y, 1.6, 33.1, 1.7, { yaw, tint: body.tint, bevel: 0 }); k.box("limewash", x, LOW + 0.2, y, 1.86, 0.3, 1.96, { yaw, tint: 0xf0e2d0, solid: false }); k.box("blocks", x, -34, y, 2.3, 24, 2.5, { yaw, tint: 0xbcc8da, bevel: 0 }); }
  // the parapet, with a coping, open where people jump
  for (const e of [-1, 1]) { let from = 8.6; for (const [, p, q] of [...GAPS.filter((g) => g[0] === e), [e, 39.2, 60] as const]) { strip(k, m, from, p, e * W, e * (W - 0.42), at(-0.1), at(0.82)); strip(k, paint("limewash", 0xf0e2d0), from, p, e * (W + 0.06), e * (W - 0.48), at(0.82), at(0.94), 1); for (const z of [from, p]) { const [x, y] = edge(z, e * (W - 0.2)); k.box("limewash", x, -0.1, y, 0.66, 1.35, 0.66, { tint: 0xf4e8d8 }); seen(k, (g) => finial(g, cap, [x, 1.25, y], 0.46, { r: 0.21, seg: 8, plain: true })); } from = q; } }
  for (const [e, p, q] of GAPS) takeoff(k, edge(p + 0.4, e * (W - 0.12)), edge(q - 0.4, e * (W - 0.12)), 0);
  // wind walls: stone screens built half way across, first one side, then the other
  for (const [z, e] of [[14.4, 1], [22.6, -1], [29.8, -1], [35, 1]] as const) { const [x, y] = edge(z, e * 1.75), yaw = Math.atan2((9 * Math.PI / 40) * Math.cos((Math.PI * z) / 40), 1), tall = z === 22.6, wall = () => k.box(m.surf, x, -0.1, y, 2.7, tall ? 2.35 : 1.15, 0.55, { yaw, tint: m.tint }); if (tall) { unseen(k, wall); wheelWall(k, [x, -0.1, y], yaw, m, plan.by([0xb04838, 0x2f6f8f, 0xb04838], [0x4f9a8a, 0xc8842c, 0x4f9a8a])); } else wall(); k.box("limewash", x, tall ? 2.25 : 1.05, y, 2.84, 0.14, 0.7, { yaw, tint: 0xf0e2d0 }); }
  crate(k, [...swap(edge(18, 2.2), 0)], 0.95, 0.4); crate(k, [...swap(edge(24.4, 2.3), 0)], 1, 0.9); crate(k, [...swap(edge(25.3, 2.5), 0)], 0.75, 0.2); barrels(k, swap(edge(33, -2.3), 0), 2, true);
  // the boards slung underneath
  const pts: V3[] = []; for (let z = 40; z > 8; z -= 3.95) pts.push([cx(z), LOW, z]); pts.push([cx(8), LOW, 7.6]); catwalk(k, pts, 2.3, { kind: "wood" }); for (const p of pts.slice(1, -1)) for (const e of [-1, 1]) pole(k, paint("wood", 0xa88868), [p[0] + e * 1.12, LOW - 0.1, p[2]], [p[0] + e * 1.12, -0.95, p[2]], 0.05); for (const z of [17, 35]) { k.lamp([cx(z), LOW + 2.2, z], 0xffb868, 9, 7); seen(k, (g) => lamplet(g, [cx(z), LOW + 2.6, z], -0.95, 1.4)); } crate(k, [cx(26) - 0.55, LOW, 26], 0.8, 0.3); crate(k, [cx(14) + 0.55, LOW, 14], 0.8, 0.6);
}
const swap = ([x, z]: V2, y: number): V3 => [x, y, z];

// ---------------------------------------------------------------- the middle
const BELL: V2[] = [[1.2, 0], [1.14, 0.18], [0.98, 0.6], [0.86, 1.2], [0.8, 1.6], [0.6, 1.95], [0.2, 2.08]];
function middle(k: Kit) {
  // a stump of rock with a room on it and the round court on top of that
  rock(k, oval(0, 0, 8.4, 8.4, 2), LOW - 0.02, { top: "greyRock", green: 0xe8e4e0 }); const N = 20, R = 8.8, holes = [5, -5].map((x) => [x - 0.85, x + 0.85, x > 0 ? -3.15 : -3.2, x > 0 ? 3.2 : 3.15] as [number, number, number, number]);
  const disc = (y0: number, y1: number, r: number, m: Paint) => { for (let i = 0; i < 9; i++) { const u0 = -r + (i * r * 2) / 9, u1 = u0 + (r * 2) / 9, h = Math.sqrt(Math.max(0, r * r - Math.max(Math.abs(u0), Math.abs(u1)) ** 2)), H = Math.sqrt(r * r - Math.min(Math.abs(u0), Math.abs(u1), i === 4 ? 0 : 99) ** 2); for (const [a, b, c, d] of around([u0, u1, -h, h], holes)) k.slab(m.surf, a, b, y0, y1, c, d, { bevel: 0, tint: m.tint }); const lo = Math.abs(u0) > Math.abs(u1) ? 0 : 1; for (const s of [-1, 1]) if (i !== 4) solid(k, m, [[y0], [y1]].map(([y]): V3[] => [[u0, y!, s * h], [u1, y!, s * h], [lo ? u0 : u1, y!, s * H]]).flatMap((f, j, all) => (j ? [f] : [f, ...f.map((p, q) => { const w = (q + 1) % 3; return [p, f[w]!, all[1]![w]!, all[1]![q]!]; })])), true); } };
  disc(-0.95, 0.012, R, paint("cobble", 0xdce4f0)); for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283 + 0.3; if (Math.abs(Math.sin(a)) > 0.93) continue; column(k, Math.cos(a) * 7, LOW, Math.sin(a) * 7, 0.42, -LOW - 0.94, { m: paint("sandstone", 0xf0e4d4) }); }
  // the rim of the court: a parapet, open to the causeway at two ends and to the drop at two more
  for (let i = 0; i < N * 2; i++) { const a0 = (i / (N * 2)) * 6.2832, a1 = ((i + 1) / (N * 2)) * 6.2832, a = (a0 + a1) / 2, along = Math.atan2(cx(8), 8), t = Math.abs(((((Math.atan2(Math.cos(a), Math.sin(a)) - along) % Math.PI) + Math.PI * 1.5) % Math.PI) - Math.PI / 2); if (t < 0.5) continue; const L = R * (a1 - a0) + 0.06; k.box("blocks", Math.cos(a) * (R - 0.25), -0.1, Math.sin(a) * (R - 0.25), 0.45, 0.92, L, { yaw: -a, bevel: 0, tint: 0xd6deec }); k.box("limewash", Math.cos(a) * (R - 0.25), 0.82, Math.sin(a) * (R - 0.25), 0.58, 0.12, L, { yaw: -a, tint: 0xf0e2d0, bevel: 0.02 }); }
  // four piers, a roof you can stand on, and the bell
  const S = 3.3, E = 4.3; for (const x of [-S, S]) for (const z of [-S, S]) { k.box("blocks", x, 0, z, 1, E, 1, { tint: 0xd6deec }); k.box("limewash", x, 0, z, 1.24, 0.4, 1.24, { tint: 0xe8dccb }); k.box("limewash", x, E - 0.35, z, 1.3, 0.35, 1.3, { tint: 0xe8dccb }); }
  for (const s of [-1, 1]) { k.slab("wood", -S - 0.9, S + 0.9, E, E + 0.35, s * S - 0.2, s * S + 0.2, { tint: 0xb04838 }); k.slab("wood", s * S - 0.2, s * S + 0.2, E + 0.02, E + 0.33, -S, S, { tint: 0xb04838 }); lowWall(k, [s * S, -1.3], [s * S, 1.3], 0, 1.1); }
  hipRoof(k, { x0: -S - 0.4, x1: S + 0.4, z0: -S - 0.4, z1: S + 0.4, y: E + 0.35, m: paint("roof", 0xf0d8cc), wall: paint("wood", 0xb04838), pitch: 0.5, over: 0.8 }); k.box("wood", 0, E + 1.95, 0, 1.6, 1, 1.6, { tint: 0xb04838 }); k.cyl(GOLD.surf, 0, E + 2.95, 0, 1.25, 0.1, 0.8, 4, { tint: GOLD.tint, yaw: Math.PI / 4 }); seen(k, (g) => { finial(g, GOLD, [0, E + 3.62, 0], 1.15, { r: 0.22, seg: 10 }); courtRoof(g, S, E); striker(g, E); });
  const bronze = bell(k, { at: [0, 1.05, 0], outline: BELL, m: paint("paint", 0xa87838), seg: 24, pivot: E - 0.1, toll: "temple", weight: 0.7 }); k.box("wood", 0, E - 0.1, 0, S * 2, 0.3, 0.3, { tint: 0x9a5a44 }); bronze.hang(() => { relief(k, [0, 1.05, 0], BELL); k.cyl("plating", 0, 3.1, 0, 0.07, 0.07, 1.1, 8, { solid: false, tint: 0x3a3836 }); }); k.cyl("blocks", 0, 0, 0, 0.8, 0.7, 0.55, 12, { tint: 0xe8dccb });
  // a way up for legs: a block, then a taller one, then the eaves
  for (const s of [-1, 1]) { k.box("blocks", s * 4.9, 0, s * 4.6, 1.5, 1.15, 1.3, { tint: 0xc8d2e2 }); k.box("blocks", s * 3.4, 0, s * 5.1, 1.5, 2.3, 1.3, { tint: 0xd0daea }); }
  for (const s of [-1, 1] as const) { stairs(k, s * 5, LOW, s * 3.1, s > 0 ? "z-" : "z+", 1.5, -LOW, { m: paint("blocks", 0xccd6e4) }); rail(k, [s * 4.1, 0, s * 3.2], [s * 4.1, 0, -s * 3.1], "wood"); rail(k, [s * 4.1, 0, s * 3.2], [s * 5.9, 0, s * 3.2], "wood"); rail(k, [s * 5.9, 0, s * 3.2], [s * 5.9, 0, -s * 3.1], "wood"); crates(k, [-s * 2.4, LOW, s * 4], s, 3); k.lamp([s * 2.6, LOW + 2.4, 0], 0xffb868, 16, 9); }
  crypt(k, Array.from({ length: 9 }, (_, i) => { const u0 = -R + (i * R * 2) / 9, u1 = u0 + (R * 2) / 9, h = Math.sqrt(Math.max(0, R * R - Math.max(Math.abs(u0), Math.abs(u1)) ** 2)); return h < 1 ? [] : around([u0, u1, -h, h], holes.map((h): [number, number, number, number] => [h[0] - 0.05, h[1] + 0.05, h[2] - 0.05, h[3] + 0.05])); }).flat(), -0.95, [-3.6, 0, 3.6].map((z) => [[-3.9, z], [3.9, z]] as const), [-2.6, 2.6].map((x): V3 => [x, LOW + 2.75, 0]));
  // the weather below, and what else sticks out of it
  clouds(k, -27); horizon(k, "mountains", { r: 250, y: -46, high: 1 });
  for (const [x, z, r, y] of [[-92, 34, 13, 6], [88, -52, 15, 12], [-104, -60, 11, -4], [112, 40, 10, 2], [-70, 122, 14, 16], [66, 130, 10, 4], [74, -128, 13, 9], [-64, -134, 11, 1], [150, -10, 18, 20], [-156, -14, 20, 26]] as const) { const sharp = Math.round(x) % 4 !== 0; rock(k, oval(x, z, r, r * 0.8, 2.2), y, { top: sharp ? "greyRock" : "meadow", green: sharp ? 0xffffff : 0xd8d8b0, rough: 1.6, low: 60, peak: sharp ? r * 1.7 : 0, grain: 3.4 }); if (!sharp) for (let i = 0; i < 4; i++) pine(k, [x + k.rand(-0.5, 0.5) * r, y, z + k.rand(-0.5, 0.5) * r], { far: true, h: k.rand(5, 9) }); }
  for (const s of [-1, 1]) { k.clip(Math.min(s * OUT, s * (OUT + 2)), Math.max(s * OUT, s * (OUT + 2)), -60, 34, -END - 2, END + 2); k.clip(-OUT - 2, OUT + 2, -60, 34, Math.min(s * END, s * (END + 2)), Math.max(s * END, s * (END + 2))); } k.clip(-OUT - 2, OUT + 2, 33.4, 34, -END - 2, END + 2);
}

// ---------------------------------------------------------------- the flanks
/** Left: down behind the fins of rock, along boards pinned to the face. */
const WX = -33.2;
function walk(k: Kit) {
  for (const [z0, z1, top] of [[33.4, 44.6, 2.4], [22.4, 31, 1.2], [12.6, 19.8, 2]] as const) rock(k, oval(-29.6, (z0 + z1) / 2, 1.9, (z1 - z0) / 2, 5), top, { rough: 0.5, top: "meadow", green: 0xd8d4b0 });
  stairs(k, WX, PATH, 51.4 - 7.1, "z+", 2.2, -PATH, { m: paint("blocks", 0xccd6e4) }); k.slab("blocks", WX - 1.1, WX + 1.1, -14, PATH, 44.3, 51.4, { bevel: 0, tint: 0xbcc8da }); rail(k, [WX - 1.06, PATH, 44.3], [WX - 1.06, 0, 51.4], "wood");
  const pts: V3[] = [[WX, PATH, 44.4], [WX, PATH, 38], [WX, PATH, 31], [WX, PATH, 24.5], [WX, PATH, 18], [WX, PATH, 10.6]]; catwalk(k, pts, 2.6, { kind: "wood", rails: [] as never, open: [0, 1, 2, 3, 4] }); for (const [a, b] of [[44.4, 34], [32, 23], [21, 10.8]] as const) rail(k, [WX - 1.24, PATH, a], [WX - 1.24, PATH, b], "wood");
  // struts into the rock, and stops at the two gaps
  for (let z = 12; z < 44; z += 2.6) { beam(k, paint("wood", 0xa08060), [WX - 1.1, PATH - 0.15, z], [WX + 1.9, PATH - 2.6, z], 0.14, 0.18); beam(k, paint("wood", 0xa08060), [WX - 1.3, PATH - 0.12, z], [WX + 1.9, PATH - 0.12, z], 0.14, 0.14); }
  for (const [a, b] of [[31, 33.4], [19.8, 22.4]] as const) { k.slab("wood", WX + 1.1, WX + 1.25, PATH, PATH + 0.95, a - 0.7, b + 0.7, { tint: 0xc09870 }); k.slab("wood", WX + 1.05, WX + 1.3, PATH + 0.95, PATH + 1.03, a - 0.7, b + 0.7, { tint: 0xa07858 }); }
  crate(k, [WX - 0.7, PATH, 28.6], 0.95, 0.2); crate(k, [WX + 0.65, PATH, 15.6], 1, 0.3); barrels(k, [WX + 0.6, PATH, 40.6], 1, true); bunting(k, [WX + 1.2, PATH + 3, 44], [WX + 1.2, PATH + 3.4, 12], 0.9);
}
/** Right: two rope bridges by way of a pillar, and the stones that lead to it from the causeway. */
const POST: V3 = [36, -2.5, 30], STONES = [[14.3, -0.65], [20.5, -1.25], [26.7, -1.85]] as const;
function ropes(k: Kit) {
  rock(k, oval(POST[0], POST[2], 5, 5.2, 2.4), POST[1], { top: "meadow", green: 0xe0dcb8 }); slung(k, () => bridge(k, [33, 0, 46.4], [36.4, POST[1], 34.6], { kind: "rope", w: 2.4 })); slung(k, () => bridge(k, [35.4, POST[1], 25.3], [33.2, PATH, 10.6], { kind: "rope", w: 2.4 }));
  for (const [x, y] of STONES) { rock(k, oval(x, 30, 1.85, 1.95, 3.4), y, { rough: 0.35, top: "greyRock", green: 0xe0e4e8 }); for (const e of [-1, 1]) takeoff(k, [x + e * 1.74, 29], [x + e * 1.74, 31], y); } takeoff(k, [POST[0] - 4.8, 29], [POST[0] - 4.8, 31], POST[1]);
  lowWall(k, [33.6, 27.6], [33.6, 32], POST[1], 1.0); boulder(k, [38.6, POST[1], 27.6], 1.1, 1.5); pine(k, [39.4, POST[1], 31.4], { scots: true, h: 7 }); crate(k, [36.4, POST[1], 32.4], 0.95, 0.5); for (const [x, z] of [[31.6, 33.6], [40, 29], [34.2, 26.4]] as const) clump(k, [x, POST[1], z], "straw", 0.8);
}
/** The needle: two horns of rock with a cleft between them. You go through at the bottom, or up the stair and hold the top. */
function needle(k: Kit, cap: Paint) {
  const T = 3; rock(k, oval(28.7, 0, 2.5, 9.6, 4), T, { top: "meadow", green: 0xe0dcb8, rough: 0.45 }); rock(k, oval(40.9, 0, 3.3, 10, 4), T + 2.6, { top: "meadow", green: 0xe0dcb8, rough: 0.45 }); rock(k, oval(34.3, 0, 4.4, 10.8, 6), PATH - 0.02, { top: "greyRock", green: 0xf0e8e0, rough: 0.4 });
  stairs(k, 36.4, PATH, 7.6, "z-", 1.5, T - PATH, { m: paint("blocks", 0xccd6e4) }); rail(k, [35.7, PATH + 2, 4.8], [35.7, T, -3.6], "wood");
  // boards across, and a roof for whoever lives here
  landing(k, 30.6, 38.2, T + 0.02, -9.2, -3.7, { kind: "wood" }); rail(k, [31, T, -3.75], [35.6, T, -3.75], "wood"); rail(k, [31, T, -9.15], [38, T, -9.15], "wood"); for (const x of [31.4, 37.2]) for (const z of [-8.6, -4.4]) k.box("wood", x, T, z, 0.2, 2.6, 0.2, { tint: 0xb04838 }); hipRoof(k, { x0: 31, x1: 37.6, z0: -9, z1: -4, y: T + 2.6, m: cap, wall: cap, pitch: 0.5, over: 0.5 });
  bedroll(k, [31.35, T + 0.02, -8.55], Math.PI / 2); trunk(k, [33.9, T + 0.02, -8.95], 0, 0.8, plan.by(0x3f6a78, 0x8c3a30));
  seen(k, (g) => { shelter(g, { x0: 31, x1: 37.6, z0: -9, z1: -4, y: T + 2.6, over: 0.5 }, [[31.4, -8.6], [31.4, -4.4], [37.2, -8.6], [37.2, -4.4]], plan.by(0x2f5f7a, 0x8c4a38)); finial(g, cap, [34.3, T + 4.15, -6.5], 0.8, { r: 0.2, seg: 9 }); lamplet(g, [34.3, T + 1.95, -6.5], T + 2.5, 1.3); cushion(g, [33.6, T + 0.02, -7.5], 0.3, plan.by(0xb83a30, 0x2f6f78)); flame(g, [33.75, T + 0.49, -8.7], 1.3); }); item(k, "crates", 36.6, T + 0.02, -9, 0); lowWall(k, [27.2, -6.4], [27.2, -1.6], T, 1.0); lowWall(k, [27.2, 1.6], [27.2, 6.4], T, 1.0); campfire(k, [29.4, T, 7], false); boulder(k, [33, PATH, 3.4], 0.75, 1.1); crate(k, [32.4, PATH, -4.6], 1, 0.4);
  pine(k, [41.4, T + 2.6, -5], { scots: true, h: 8 }); pine(k, [42, T + 2.6, 5.4], { h: 6 }); boulder(k, [39.4, T + 2.6, 1], 0.8, 1); k.lamp([33, PATH + 3, -6.4], 0xffb868, 12, 8);
  for (let i = 0; i < 9; i++) clump(k, [28.8 + k.rand(-1.6, 1.6), T, k.rand(-8.4, 8.4)], "straw", 0.7);
}

// ---------------------------------------------------------------- odds and ends
function yard(k: Kit, cap: Paint) {
  // the spring, the wood, the washing, the vegetables
  unseen(k, () => tub(k, "blocks", [-8, 0, 77.4], [[1.52, 0], [1.52, 0.66], [1.24, 0.66], [1.2, 0.26], [0, 0.26]], 16, 0xccd6e4)); k.box("blocks", -8, 0, 79, 1.2, 1.86, 0.6, { tint: 0xccd6e4, bevel: 0 }); spring(k, -8, 77.4, cap.tint);
  unseen(k, () => { for (let i = 0; i < 12; i++) pole(k, paint("bark", 0xc8a890), [6 + (i % 4) * 0.36, 0.16 + Math.floor(i / 4) * 0.3, 78.4], [6 + (i % 4) * 0.36, 0.16 + Math.floor(i / 4) * 0.3, 80.2], 0.17, true, 8); }); logs(k, 6, 78.4, 80.2, 4); crates(k, [22, 0, 72.6], 0.4, 5); item(k, "hay", 27.4, 0, 70.4, -Math.PI / 2); bench(k, [3, 0, 72], 0); barrels(k, [-13.4, 0, 72.2], 3, true); campfire(k, [15.6, 0, 78]); for (const [x, y] of [[13.8, 0.9], [17, -1.2]] as const) bench(k, [x, 0, 79.4], y);
  // rugs out to air, a tent for whoever walked up here, and the cart that brings the rice
  for (const [x, z, yaw, ts] of [[-20.4, 74.6, 0.2, [0xb83a30, 0xe8b83c, 0xb83a30]], [-16.6, 77.4, -0.3, [0x2f6f8f, 0xf2e8d4, 0x2f6f8f]], [9.6, 74.4, 0.15, [0x8c3a30, 0xf0dcb8, 0x3f7a4a]]] as const) { const c = Math.cos(yaw), n = Math.sin(yaw), at = (u: number, y: number, v = 0): V3 => [x + c * u + n * v, y, z - n * u + c * v]; for (const e of [-1.3, 1.3]) for (const g of [-0.5, 0.5]) beam(k, paint("wood", 0xb08868), at(e, 0, g), at(e, 1.75, 0), 0.08, 0.08); pole(k, paint("wood", 0xb08868), at(-1.5, 1.72), at(1.5, 1.72), 0.05); seen(k, (d) => { for (const g of [-1, 1]) { hung(d, at(0, 1.785), () => { const a = at(-g * 1.1, 1.785, g * 0.055), b = at(g * 1.1, 1.785, g * 0.055), foot = at(-g * 1.1, 0.5, g * 0.4); rug(d, a, b, [foot[0] - a[0], foot[1] - a[1], foot[2] - a[2]], [ts[0], ts[1], ts[2] === ts[0] ? 0x2f4f5a : ts[2]], g > 0 ? 0 : 1); }, { yoke: [c, -n], soft: true, most: 0.2, weight: 0.8, cry: ["hit_cloth", 0.6, 0.85] }); } }); }
  tent(k, [-24, 0, 77.6], Math.PI - 0.5, { kind: "bell" }); tent(k, [27.4, 0, 78.4], Math.PI + 0.6, { kind: "ridge", tint: 0xc8643a }); stall(k, [-2.6, 0, 84], Math.PI, { wares: "pots", tints: plan.by([0xb83a30, 0xf2e8d4], [0x4f9a8a, 0xf2e8d4]) }); pallet(k, [16.4, 0, 72.4], 0.3, { n: 2, load: "sacks" }); k.prop("hand_truck", 18, 0, 73, 0.6);
  // a row of each thing that grows this high up, and none of it doing equally well
  for (const [i, z] of [70.6, 72.4, 74.2].entries()) { unseen(k, () => k.slab("soil", -34, -28.6, -0.05, 0.22, z - 0.55, z + 0.55, { bevel: 0.05, tint: 0xd8c0a8 })); bed(k, -34, -28.6, z, 1.1, 0.22); for (let x = -33.6; x < -28.8; x += 0.7) { const l = luck([x, i, z], 38); bush(k, [x + l(-0.09, 0.09), 0.2, z + l(-0.12, 0.12)], { r: l(0.26, 0.41), h: l(0.16, 0.5) * [1, 0.7, 1.25][i]!, cell: "olive", tint: near(l, [0xb8d890, 0x90b8a0, 0xd8c878][i]!, 0.14) }); } }
  lowWall(k, [-27.8, 69], [-27.8, 76], 0, 0.8); lowWall(k, [-38, 63], [-30, 63], 0, 1.05); lowWall(k, [31, 57], [37, 57], 0, 1.05); lowWall(k, [-27, 48], [-20, 47.6], 0, 1.0); lowWall(k, [17, 46.4], [24, 45.8], 0, 1.0); lowWall(k, [30, 70], [30, 76], 0, 1);
  for (const [x, z, h] of [[-37, 67, 9], [-34.6, 58, 11], [35, 74, 10], [36.6, 63, 12], [-24, 81, 9], [25, 81.4, 11], [32, 51.6, 8], [-38, 73.4, 8], [30.6, 66, 9]] as const) pine(k, [x, 0, z], { h, scots: h > 10 }); for (const [x, z, r] of [[-31.6, 55, 1.2], [33.6, 68, 1.5], [-16.6, 80, 1.3], [38.6, 58.4, 1], [-23, 50.6, 0.9], [12, 82, 1.1]] as const) boulder(k, [x, 0, z], r);
  // posts for the bunting, stacks of flat stones people have left
  for (const [x, z] of [[-24.4, 49.6], [23, 48.4], [-16, 73.6], [28.8, 74.6]] as const) { pole(k, paint("wood", 0xb08868), [x, -0.2, z], [x, 6, z], 0.09, true); seen(k, (g) => finial(g, cap, [x, 5.98, z], 0.5, { r: 0.12, seg: 7, plain: true })); }
  for (const [x, z] of [[-18.4, 46.6], [26.6, 46], [30.4, 78], [-35.4, 77]] as const) for (let i = 0, y = 0, r = 0.7; i < 7; i++) { const h = k.rand(0.16, 0.28); const [a, b, yaw] = [x + k.rand(-0.06, 0.06), z + k.rand(-0.06, 0.06), k.rand(0, 3)]; unseen(k, () => k.box("greyRock", a, y, b, r * 1.5, h, r * 1.3, { yaw, bevel: 0.05, tint: 0xf0ece4 })); seen(k, (g) => pebble(g, [a, y, b], r * 0.78, h)); y += h - 0.01; r *= 0.84; }
  for (let i = 0; i < 260; i++) { const a = k.rand(0, 6.283), q = k.rand(0.6, 0.96), x = Math.cos(a) * 38 * q, z = 64 + Math.sin(a) * 20 * q; if (z < 52 || (Math.abs(x) < 28.6 && z < 77.4)) continue; clump(k, [x, 0, z], k.pick(["grass", "straw", "grass", "flower"] as const), k.rand(0.5, 0.9), 0xf0e8c8); }
  for (const s of [-1, 1]) { unseen(k, () => k.cyl(cap.surf, s * 4.2, 0, 44.6, 0.42, 0.55, 0.9, 14)); planter(k, [s * 4.2, 0, 44.6]); bush(k, [s * 4.2, 0.85, 44.6], { r: 0.55, tint: 0xd8e8b0 }); }
}
/** South's half of the long line, for north's to be tied to at the bell. */
let over: ReturnType<typeof bunting> | null = null;
function lines(k: Kit) { thinRope(k, () => strung(k)); }
function strung(k: Kit) {
  const own = plan.by(FLAGS, [0xf4efe4, 0xe8b83c, 0x4f9a8a, 0xf4efe4, 0xc8643a]); for (const s of [-1, 1]) { bunting(k, [s * 6.6, TOP + 1.7, 55.4], [s > 0 ? 23 : -24.4, 5.9, s > 0 ? 48.4 : 49.6], 1.6, own); bunting(k, [s * 2.4, TOP + 2.6, 60.6], [s * 6.4, TOP + 1.7, 55.6], 0.3, own); } 
  // these two went through a bedroom and across a roof at neck height, so now they come down from the back of the tower
  for (const [a, b, to] of [[[-24.4, 5.9, 49.6], [-16, 5.9, 73.6], [-6.4, TOP + 1.7, 67.8]], [[23, 5.9, 48.4], [28.8, 5.9, 74.6], [6.4, TOP + 1.7, 67.8]]] as [V3, V3, V3][]) instead(k, () => bunting(k, a, b, 1.4, own), (g) => thinRope(g, () => bunting(g, b, to, 1.6, own)));
  // the long one: roof to bell, and on from there to the other roof, so a shot at either end goes over the whole causeway
  const bell: V3 = [0.4, 8, 0.6]; if (plan.side > 0) over = null; over = bunting(k, [0, TOP + 5.6, 62.9], bell, 7, own, 1.25, over?.(bell));
}

// ---------------------------------------------------------------- bots
function fights(b: Houses) {
  const far = { marksman: true }, Y = P1 + F;
  plan.guard(b.tower.windows[2]!.slice(0, 2), far); plan.line([-6.4, 55.4], [6.4, 55.4], TOP, [0, -1], 2, far); plan.row(Y, far, [-5.6, 54.2, -3.2, 53.1], [5.6, 54.2, 3.2, 53.1]); plan.guard(b.east.windows[1]!.slice(0, 1), far); plan.line([15.4, 52.4], [19, 52.4], 8, [0, -1], 1, far); plan.row(P1, far, [-9, 52.6, -7, 50.9], [9, 52.6, 6.4, 50.9]);
  plan.row(0, {}, [-7.2, 44.4, -4.4, 43.6], [7.2, 44.2, 10, 43.4], [-23.4, 49.2, -19.4, 48.4], [20, 47.4, 25, 46.6]);
  const e = (z: number, s: number) => edge(z, s); for (const [z, s, g] of [[15.4, 2, -0.4], [23.6, -2, 0.5], [36, 2, -0.4]] as const) { const [a, c] = [e(z, s), e(z - 0.2, g)]; plan.post([a[0], 0, a[1]], [c[0], 0, c[1]]); }
  // the middle is where they should meet: across the towers they only trade misses
  plan.row(0, {}, [-3.3, 4.4, -4.5, 4], [3.2, 6.4, 1.8, 6]); for (const [z, s, g] of [[19.2, 2.2, 0.8], [30.9, -1.9, 0.3], [26.4, 2.3, 1.1]] as const) { const [a, c] = [e(z, s), e(z - 0.3, g)]; plan.post([a[0], 0, a[1]], [c[0], 0, c[1]]); }
  plan.row(LOW, {}, [cx(15.4) + 0.5, 15.4, cx(15) - 0.6, 14.9], [-2.4, 5.4, -1, 5]); plan.row(PATH, {}, [WX + 0.6, 17, WX - 0.6, 16.4]);
  plan.row(LOW, {}, [-10, 41.4, -7.6, 40.9], [cx(27.2) + 0.5, 27.4, cx(27) + 0.6, 26.4]); plan.row(PATH, {}, [WX - 0.6, 34.4, WX + 0.5, 32.2], [WX - 0.6, 23.6, WX + 0.5, 21.2], [32.4, -6.6, 34, -4.4], [34.6, 6.4, 33, 6]); plan.row(POST[1], {}, [36, 29.6, 34.5, 29.8]); plan.row(3, far, [29.6, -4, 28, -4], [29.6, 4.6, 28, 4]);
}

const across = (l: V3[]): V3[] => [...l, ...l.map((p) => plan.twinOf(p)).reverse()], OUTBACK: V3[] = [[-4, 0, 79], [-4, 0, 73]];
const LEFT: V3[] = [...OUTBACK, [-13.4, 0, 72.5], [-13.3, 0, 54], [-20, 0, 50.2], [WX, 0, 53], [WX, PATH, 43.6], [WX, PATH, 24], [WX, PATH, 11]], RIGHT: V3[] = [[7, 0, 79], [13.3, 0, 73], [13.3, 0, 52], [22, 0, 48.6], [32.6, 0, 47], [36.3, POST[1], 33.6], [35.4, POST[1], 26.4], [33.3, PATH, 9.6], [33, PATH, 0]];
const mood = lit("highNoon", 1.45, { exposure: 0.6, fogDensity: 0.0022, fogHeight: 11, haze: 0.0011, shafts: 0.6 });
const staredown: MapPlan = {
  ...mood, id: "staredown", sound: { music: "quarry", bed: "dunes" },
  bounds: { min: [-46, -11, -86], max: [46, 33, 86] },
  wide: { cell: 0.5, roof: 17, reach: 1.7 }, uniform: { enemy: 0x8c2f2a, friend: 0x3f6f98 },
  lanes: plan.lanes(
    across([[-4, 0, 79], [-4, 0, 72], [-4, 0, 66], [-6, 0, 60.5], [-8, 0, 55], [-8, 0, 49], [-3.4, 0, 45], [cx(38), 0, 38], ...[33, 27, 22, 16, 10].map((z): V3 => [edge(z, z === 22 ? 1.4 : z === 27 ? 0.6 : -1)[0], 0, edge(z, z === 22 ? 1.4 : z === 27 ? 0.6 : -1)[1]]), [2.2, 0, 5.4]]),
    [...LEFT, [WX, PATH, 0], ...RIGHT.map((p) => plan.twinOf(p)).reverse()],
    across([[7, 0, 79], [7, 0, 72], [5, 0, 64], [5, 0, 60.5], [8, 0, 55], [8, 0, 49], [10.4, 0, 46.5], [3, LOW, 46.5], [0.8, LOW, 41], ...[36, 28, 20, 12].map((z): V3 => [cx(z), LOW, z]), [1.6, LOW, 6]]),
  ),
  spawns: plan.spawns([[-12, 0, 80], [-4, 0, 80.4], [1, 0, 78.6], [5, 0, 82], [10.6, 0, 80], [-18, 0, 76], [19, 0, 78.6], [-2, 0, 75.4]]),
  posts: plan.posts, menu: { pos: [22, 13, 33], look: [-3, 3, -14] },
  ambience: [{ cue: "wind", at: [0, 6, 24], radius: 60, gain: 0.8 }, { cue: "wind", at: [0, 6, -24], radius: 60, gain: 0.8 }, { cue: "creak", at: [34.6, -4, 18], radius: 20, gain: 0.8 }, { cue: "creak", at: [-34.6, -4, -18], radius: 20, gain: 0.8 }],
  build: (k) => plan.build(k, half, middle),
};
export default staredown;
