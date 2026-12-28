import type { Kit, MapPlan } from "../kit";
import { building, STYLES, type Built, type Style } from "../parts/buildings";
import { beam, paint, unseen, type V2, type V3 } from "../parts/forms";
import { boulder, ground, hemIn, horizon, noise, smooth, type Land } from "../parts/ground";
import { broadleaf, bush, clump, crops, flowers, hedge, reeds, tufts } from "../parts/green";
import { signboard } from "../parts/inside";
import { lit } from "../parts/moods";
import { Plan } from "../parts/plan";
import { conveyor, silo, tank } from "../parts/steel";
import { boxTruck, tractor } from "../parts/vehicles";
import { bridge, landing, rail, takeoff } from "../parts/ways";
import { bale, baleStack, crates, fence, pallet, poles, stoneWall } from "../parts/yard";
import { instead, seen } from "../parts/hand";
import { block8 } from "../shapes";
import { cull } from "./combine/bits";
import { hedgeEnd, kitchenGarden, maize, quoins, strawStack, trough, wires } from "./combine/fields";
import { beltEnds, cabinet, harvester, harvesterHull, hopper, siloTrim, spill, towerWheel, without } from "./combine/machines";
import { BARN_WELL, OLD_WELL, barnFloor, barnLoft, boards, houseDown, houseUp, oldFloor, oldLoft, sackPile, screed, shedFloor, trimmed } from "./combine/rooms";
import { housing, mast, rotor } from "./combine/turbine";

/*
 * Two farms that share a lane, a brook and nothing else. Drawn for the south farm (z > 0) and turned half way round for the north, so every way over is the same for both; the paint is what tells them apart.
 * Ways over: the lane and its bridge; the brook, sunk deep enough to run the whole map unseen; the wheat, under the irrigator you can run along; the stone barn and its copse out on the edge; the stubble, from bale to bale.
 * Over all of it stand two wind turbines, one a side, with a stair round the outside and a blade to walk out on.
 */
const plan = new Plan("turn"), SIDE = 100, END = 150, /** the farmyards, dead level */ YARD = 1;
const even = (f: (x: number, z: number) => number) => (x: number, z: number) => (f(x, z) + f(-x, -z)) / 2;
/** A line drawn from the middle to one's own end, and on to the other farm. */
const both = (own: V2[]): V2[] => [...own.map(([x, z]): V2 => [x || 0, z || 0]).reverse(), ...own.slice(1).map(([x, z]): V2 => [-x, -z])];
const LANE: V2[] = [[0, 0], [5, 30], [-1, 60], [4, 84], [2, 108]], BROOK: V2[] = [[0, 0], [-13, 14], [-17, 40], [-34, 64], [-66, 76], [-82, 108], [-88, 170]];
const swell = even((x, z) => (noise(x / 34 + 3, z / 34 + 8) - 0.5) * 6 + (noise(x / 13, z / 13 + 4) - 0.5) * 0.9);
const inWheat = (x: number, z: number) => x > 12 && x < 60 && z > 12 && z < 57 && !(x < 34 && z < 25 && z > 14), inMaize = (x: number, z: number) => x > 14 && x < 52 && z > 67 && z < 84, inStubble = (x: number, z: number) => x > -62 && x < -23 && z > 10 && z < 55;
const twice = (f: (x: number, z: number) => boolean) => (x: number, z: number) => (f(x, z) || f(-x, -z) ? 0.95 : 0);
const land: Land = ground({
  x: [-SIDE, SIDE], z: [-END, END], s: "meadow", tint: 0xe8ecc8, beyond: 120, rim: null, steep: null,
  height: (x, z) => swell(x, z) * smooth(100, 86, Math.abs(z)) + YARD * smooth(80, 100, Math.abs(z)),
  ways: [{ pts: both(LANE), w: 4.6, s: "tarmac", shoulder: 3 }, ...[1, -1].map((s) => ({ pts: ([[4, 90], [30, 90], [58, 88], [84, 62], [88, 26], [74, -2]] as V2[]).map(([x, z]): V2 => [x * s, z * s]), w: 3, s: "soil" as const, track: true, shoulder: 2.4 })), ...[1, -1].map((s) => ({ pts: ([[0, 100], [-34, 98], [-64, 60], [-70, 42]] as V2[]).map(([x, z]): V2 => [x * s, z * s]), w: 2.8, s: "soil" as const, track: true, shoulder: 2.4 }))],
  rivers: [{ pts: both(BROOK), w: 3.4, depth: 0.32, bank: 5.4, level: -2.5 }],
  pads: [1, -1].flatMap((s) => [{ x: 6 * s, z: 122 * s, w: 146, d: 50, y: YARD, fade: 8 }, { x: 74 * s, z: 9 * s, w: 22, d: 18, y: 0.6, fade: 6 }, { x: -70 * s, z: 34 * s, w: 12, d: 12, y: 0.4, fade: 6 }]),
  patches: [
    { s: "soil", tint: 0xf4dcb0, where: twice((x, z) => inWheat(x, z) || inMaize(x, z)) }, { s: "soil", tint: 0xfff0c0, where: twice(inStubble) },
    { s: "gravel", tint: 0xb4c8e4, where: (x, z) => { const s = z > 0 ? 1 : -1, u = x * s, v = Math.abs(z); return v > 91 && v < 128 && u > -30 && u < 52 ? 0.95 : v > 104 && u > 50 && u < 80 && v < 126 ? 0.9 : 0; } },
  ],
});
const at = (x: number, z: number, up = 0): V3 => land.at(x, z, up);
/** Leaves that stop eyes as well as feet, bots' too, and let a bullet by. */
function thick(k: Kit, draw: () => void) { const n = k.soup.solid.length; draw(); for (let i = n; i < k.soup.solid.length; i++) if (k.soup.solid[i] === 2) k.soup.solid[i] = 1; }
/** A field hedge along a line, following the ground. */
function hedges(k: Kit, pts: V2[], h = 2.3) { thick(k, () => { for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i]!, pts[i + 1]!], n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6)), P = (t: number) => at(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t); for (let j = 0; j < n; j++) hedge(k, P(j / n), P((j + 1) / n), { h: h + k.rand(-0.15, 0.25), w: 1.1, wild: 0.8, cell: "birch", tint: k.pick([0xe0ecc8, 0xd4e0b8, 0xccd8b0]) }); } }); for (const [p, q] of [[pts[0]!, pts[1]!], [pts.at(-1)!, pts.at(-2)!]] as const) seen(k, (g) => hedgeEnd(g, at(...p), Math.atan2(p[0] - q[0], p[1] - q[1]), h)); }

// ---------------------------------------------------------------- the turbine
const TURBINE: V2 = [-70, 34], HUB = 21;
/** A wind turbine stopped for good. The stair winds round the mast to a deck, the housing is a hide with slots to shoot out of, and one blade is level. */
function turbine(k: Kit, x: number, y: number, z: number) {
  plan.at({ x, y, z }, () => {
    const white = { tint: 0xf4f4f0 }, red = plan.by(0xc8402c, 0x2f6a94), turns = 2.5, N = 54, R0 = 2.0, R1 = 4.3, /** it comes up beside the housing, clear of its underside all the way round */ end = 0.87, a0 = end - turns * Math.PI * 2, P = (t: number, r: number, h: number): V3 => { const a = a0 + t * turns * Math.PI * 2; return [Math.cos(a) * r, h, Math.sin(a) * r]; };
    k.cyl("concrete", 0, -0.6, 0, 5.2, 5, 0.62, 24, { tint: 0xd8d4c8 }); instead(k, () => { k.cyl("paint", 0, 0, 0, 1.95, 1.5, HUB, 24, white); k.cyl("paint", 0, 3, 0, 1.92, 1.9, 0.9, 24, { solid: false, caps: false, tint: red }); }, (g) => mast(g, HUB, (h) => 1.94 - (h / HUB) * 0.45, red));
    for (let i = 0; i < N; i++) { const t0 = i / N, t1 = (i + 1) / N, h0 = HUB * t0, h1 = HUB * t1, T = 0.14, q = [P(t0, R0 - 0.4, h0), P(t0, R1, h0), P(t1, R1, h1), P(t1, R0 - 0.4, h1)]; block8(k, "tread", [...q.map((p): V3 => [p[0], p[1] - T, p[2]]), ...q], i % 2 ? 0xffffff : 0xe4e8ec); if (i % 2 === 0) instead(k, () => beam(k, paint("enamel", 0x6a7478), P(t0, 1.4, h0 - 0.1), P(t0, R1, h0 - 0.14), 0.09, 0.12), (g) => beam(g, paint("shipPaint", 0x8a969a), P(t0 + 0.003, 1.5, h0 - 0.24), P(t0 + 0.003, R1 - 0.05, h0 - 0.12), 0.07, 0.1)); }
    for (let i = 0; i < N; i += 2) rail(k, P(i / N, R1 - 0.06, (HUB * i) / N), P((i + 2) / N, R1 - 0.06, (HUB * (i + 2)) / N), "iron", red);
    // the deck leaves out the last bit of stair, and its handrail stops at the housing on both sides
    const D = 18, ring = (i: number, r: number, h: number): V3 => { const a = end + (i / D) * Math.PI * 2; return [Math.cos(a) * r, h, Math.sin(a) * r]; };
    for (let i = 0; i < D - 5; i++) { const q = [ring(i, 1.2, HUB), ring(i, 4.7, HUB), ring(i + 1, 4.7, HUB), ring(i + 1, 1.2, HUB)], guard = () => rail(k, ring(i, 4.62, HUB), ring(i + 1, 4.62, HUB), "iron", red); block8(k, "tread", [...q.map((p): V3 => [p[0], p[1] - 0.16, p[2]]), ...q]); if (Math.abs(ring(i + 0.5, 4.62, 0)[0]) < 1.5) instead(k, guard, () => {}); else guard(); } instead(k, () => rail(k, ring(D - 5, 1.6, HUB), ring(D - 5, 4.62, HUB), "iron"), (g) => rail(g, ring(D - 5, 2.52, HUB), ring(D - 5, 4.62, HUB), "iron", red));
    // the housing: waist-high sides, a slot, a roof you can stand on
    const y0 = HUB + 0.03, [z0, z1] = [-5.2, 4.6], W = 1.55, walls = [[1, z0, -1.1], [1, 3.4, z1], [-1, z0, -1.1], [-1, 1.1, z1]] as const, hy = HUB + 1.3, hz = z0 - 0.9, S: V3[] = [[0.5, 1.0, 0.7], [3.4, 1.7, 0.42], [10, 1.35, 0.3], [16.5, 0.8, 0.2]]; k.slab("tread", -W, W, HUB - 0.2, y0, z0, z1, { bevel: 0 });
    instead(k, () => {
      for (const [s, p, q] of walls) { k.slab("paint", s * W - 0.07, s * W + 0.07, HUB - 0.3, HUB + 1.0, p, q, white); k.slab("paint", s * W - 0.07, s * W + 0.07, HUB + 2.0, HUB + 2.5, p, q, white); for (const v of [p, q]) k.slab("paint", s * W - 0.07, s * W + 0.07, HUB + 1, HUB + 2, v === z0 ? v : v - 0.14 * (v === z1 || v === -1.1 ? 1 : 0), v === z0 ? v + 0.14 : v + (v === z1 || v === -1.1 ? 0 : 0.14), white); }
      for (const [v, h] of [[z0, 2.5], [z1, 1.0]] as const) k.slab("paint", -W, W, HUB - 0.3, HUB + h, v - 0.08, v + 0.08, white); k.slab("paint", -W - 0.12, W + 0.12, HUB + 2.5, HUB + 2.66, z0 - 0.1, z1 + 0.15, white);
      k.box("enamel", 0, HUB + 0.03, 4, 1.3, 0.95, 0.9, { tint: 0x5a7a6a }); k.box("enamel", -0.8, HUB + 2.66, 3.2, 0.8, 0.95, 1.4, { tint: 0xd8dcd8 }); k.box("enamel", 0.7, HUB + 2.66, -2.6, 1.1, 0.6, 1, { tint: 0xd8dcd8 });
      k.cyl("paint", 0, hy, z0 + 0.1, 1.15, 1.05, 1.5, 20, { ...white, pitch: -Math.PI / 2 }); k.dome("paint", 0, hy, hz - 0.5, 1.0, 1, 0xf4f4f0);
      for (const a of [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3]) { const c = Math.cos(a), s = Math.sin(a), B = (r: number, wide: number, thin: number): V3[] => ([[-1, 0], [1, 0], [1, 1], [-1, 1]] as const).map(([u, v]) => { const n = (v - 0.5) * thin, d = u * wide * 0.5; return [c * r - s * n, hy + s * r + c * n, hz + d] as V3; });
        for (let i = 0; i < 3; i++) { const p = B(...S[i]!), q = B(...S[i + 1]!); block8(k, "paint", [p[0]!, q[0]!, q[1]!, p[1]!, p[3]!, q[3]!, q[2]!, p[2]!], i === 2 && a ? 0xd8483a : 0xf4f4f0); } }
    }, (g) => { housing(g, HUB, W, z0, z1, walls, red, plan.by("LOWER 1", "UPPER 2")); rotor(g, hy, hz, S, 1); });
    instead(k, () => k.box("enamel", 2.6, 0, 3.6, 1.6, 1.5, 0.9, { tint: 0x6a7c70 }), (g) => cabinet(g, [2.6, 0, 3.6], [1.6, 1.5, 0.9], 0, 0x7f9a86, "LIVE")); plan.row(HUB, { marksman: true }, [-2.6, 2, -3, -0.8], [0.6, -3.2, -0.6, -4.2]);
  });
}
/** The same, for looking at. */
function farTurbine(k: Kit, x: number, z: number, turn: number, h = 46) { const y = land.y(x, z), o = { tint: 0xf0f2f0, solid: false } as const; k.cyl("paint", x, y, z, 1.9, 1.1, h, 12, o); k.box("paint", x, y + h, z, 2.6, 2.6, 7, { ...o, bevel: 0.3 }); for (let i = 0; i < 3; i++) { const a = turn + (i / 3) * Math.PI * 2, L = 24; k.box("paint", x + Math.cos(a) * L * 0.5, y + h + 1.3 + Math.sin(a) * L * 0.5 - 0.6, z - 4.2, L, 1.2, 0.35, { ...o, roll: a, bevel: 0.1 }); } }

/** A building without curtains. */
const bare = (k: Kit, b: Parameters<typeof building>[1]) => { let out!: Built; without(k, "cloth", () => (out = building(k, b))); return out; };
// ---------------------------------------------------------------- the farmstead
const SILOS = [-16, -6, 4] as const, SZ = 118, SR = 4.4, TALL = 14.6, WALK = YARD + TALL + 0.3;
interface Farm { barn: Built; house: Built; shed: Built }
function farmstead(k: Kit): Farm {
  const y = YARD, red = plan.by(true, false);
  for (const x of SILOS) { without(k, "zinc", () => without(k, "enamel", () => silo(k, x, y, SZ, SR, TALL, plan.by(0xe8ece8, 0x4a7898)))); seen(k, (g) => siloTrim(g, x, y, SZ, SR, TALL)); }
  // along the eaves of the silos, and up to them by the grain belt
  const z = SZ - SR - 1.15; k.slab("tread", -21.5, 9.6, WALK - 0.1, WALK, z - 0.95, z + 1.3, { bevel: 0 }); for (const e of [z - 0.9, z + 1.25]) k.slab("enamel", -21.5, 9.6, WALK - 0.45, WALK - 0.1, e - 0.06, e + 0.06, { bevel: 0, tint: 0x5a6a70 });
  rail(k, [-21.5, WALK, z - 0.9], [9.6, WALK, z - 0.9], "iron"); rail(k, [-21.45, WALK, z - 0.9], [-21.45, WALK, z + 1.25], "iron"); for (const x of [-21, -11, -1, 9.2]) for (const e of [z - 0.8, z + 1.15]) k.box("enamel", x, y, e, 0.26, TALL + 0.2, 0.26, { tint: 0x5a6a70 }); for (const x of [-11, -1]) for (let h = 0; h < 4; h++) beam(k, paint("enamel", 0x5a6a70), [x, y + h * 3.6, z + (h % 2 ? 1.1 : -0.8)], [x, y + (h + 1) * 3.6, z + (h % 2 ? -0.8 : 1.1)], 0.1);
  for (const [a, b] of [[-19.4, -16.6], [-9, -7.4], [2.4, 4]] as const) k.slab("corrugated", a, b, WALK, WALK + 1.05, z - 0.75, z - 0.62, { bevel: 0, tint: red ? 0xd8583c : 0x3f7a9a });
  k.slab("corrugated", 5.4, 5.6, WALK, WALK + 2.4, z + 0.3, z + 1.25, { bevel: 0 }); k.slab("corrugated", 5.4, 9.2, WALK + 2.4, WALK + 2.5, z - 0.95, z + 1.3, { bevel: 0 }); for (const x of [5.5, 9.1]) k.box("enamel", x, WALK, z - 0.85, 0.1, 2.4, 0.1, { tint: 0x5a6a70 });
  const frame = red ? 0xd8a030 : 0xc8503c, belt = (t: number, s: number, up: number): V3 => [38 - 28.5 * t, y + (WALK - y) * t + up, z + 0.15 + s]; without(k, "zinc", () => conveyor(k, [38, y, z + 0.15], [9.5, WALK, z + 0.15], y, 1.7, { tint: frame })); seen(k, (g) => { spill(g, belt); beltEnds(g, belt, 1.7, frame); });
  instead(k, () => k.box("corrugated", 39.2, y, z + 0.15, 2, 1.1, 2.2), (g) => hopper(g, [39.2, y, z + 0.15], [2, 1.1, 2.2], red ? 0x4f7f8a : 0xc88a34));
  const st: Style = { ...STYLES.barn, storey: 4, wall: paint("wood", red ? 0xe06048 : 0x5f8f78), inner: paint("wood", 0xfff0dc), floor: paint("concrete", 0xe4dcd0), ceiling: 0xfff4e4, door: { ...STYLES.barn.door, tint: red ? 0xd05a44 : 0x55806c }, roof: { ...STYLES.barn.roof, m: paint("corrugated", red ? 0xc8c0bc : 0xa8b8c0) } };
  const barn = trimmed(k, { x0: 24, x1: 42, z0: 93, z1: 109 }, 0.22, [["z-", 33], ["z+", 33], ["x-", 100.5], ["x-", 104], ["x+", 97]], [y + 2.3, y + 6.3], () => bare(k, { x0: 24, x1: 42, z0: 93, z1: 109, y, floors: 2, style: st, ridge: "z", doors: [["z-", 33, 0, { w: 3.6 }], ["z+", 33, 0, { w: 3 }], ["x-", 100.5], ["z-", 33, 1, { w: 2.6, h: 2.6 }], ["x-", 104, 1, { w: 1.6, h: 2.3 }]], windows: [["x+", 97, 1]], stairs: [{ side: "x+", from: 107.4, toward: "-", w: 2.2 }], dress: [null, null] })); seen(k, (g) => { boards(g, [24.28, 41.72, 93.28, 108.72], BARN_WELL, y + 4); screed(g, [24.26, 41.74, 93.26, 108.74], y, 0xd8ccb8); }); barnFloor(k, y, red, y + 3.74); barnLoft(k, y + 4, y + 7.74, barn.under);
  landing(k, 19.4, 23.98, y + 4, 101.4, 106.4, { kind: "wood", legs: y, rails: ["z0"] }); // a deck by the loft door, over the hay
  const cot: Style = { ...STYLES.cottage, storey: 3.1, quoins: false, wall: red ? paint("limewash", 0xfff4e4) : paint("oldBrick", 0xf0e0d4), roof: { ...STYLES.cottage.roof, m: red ? paint("slate", 0xc8d0e0) : paint("roof") } };
  const house = trimmed(k, { x0: -56, x1: -40, z0: 106, z1: 115 }, 0.4, [["z-", -48.5], ["z+", -44.5], ["x+", 110.5], ["z-", -52.6], ["z-", -44], ["x-", 110.6]], [], () => building(k, { x0: -56, x1: -40, z0: 106, z1: 115, y, floors: 2, style: cot, ridge: "x", doors: [["z-", -48.5], ["z+", -44.5], ["x+", 110.5]], windows: [["z-", -52.6, 1], ["z-", -44, 1], ["x-", 110.6, 1]], stairs: [{ side: "z+", from: -46.6, toward: "-", floors: [0, 1], w: 2 }], walls: [["z", -45.6, [108.5], 1]], dress: [null, null], chimneys: [[-54, 110.5], [-42, 110.5]] })); seen(k, (g) => quoins(g, { x0: -56, x1: -40, z0: 106, z1: 115 }, y + 0.78, y + 5.9, 0xe4dace)); houseDown(k, y, red, y + 2.84); houseUp(k, y + 3.1, red, y + 5.94);
  const shed = trimmed(k, { x0: 56, x1: 78, z0: 108, z1: 121 }, 0.18, [["z-", 62], ["z-", 72], ["z+", 67], ["x-", 116]], [y + 2.37], () => bare(k, { x0: 56, x1: 78, z0: 108, z1: 121, y, floors: 1, style: { ...STYLES.shed, storey: 4.6, wall: paint("corrugated", red ? 0xc8d4c4 : 0xd8d0c0) }, ridge: "x", doors: [["z-", 62, 0, { w: 4.2, h: 3.6 }], ["z-", 72, 0, { w: 4.2, h: 3.6 }], ["z+", 67, 0, { w: 3 }], ["x-", 116, 0, { w: 1.6, h: 2.3 }]], dress: [null] })); seen(k, (g) => screed(g, [56.22, 77.78, 108.22, 120.78], y, 0xd0ccc4)); shedFloor(k, y, red, y + 4.34, shed.under);
  signboard({ k, side: "z-", at: 93 }, plan.by("LOWER FARM", "UPPER FARM"), 33, y + 7.5, 0.6, { board: paint("wood", red ? 0xf0e8d8 : 0x2f5a48), ink: red ? 0x5a2a20 : undefined });
  yards(k, y, red); return { barn, house, shed };
}
function yards(k: Kit, y: number, red: boolean) {
  boxTruck(k, [14, y, 104], 0.3, { tint: red ? 0xd8b04a : 0x4a7a9a, open: true }); tractor(k, [66, y, 104.4], -0.4, { tint: red ? 0xb8382c : 0x3f7a40 }); k.prop("covered_car", -36.6, y, 103.4, 0.3); tank(k, 47.4, y, 112, { r: 1.7, high: 3, legs: 2, steel: true });
  crates(k, [-22, y, 106], 0.4, 5); for (const [p, a] of [[[-10, y, 105], 0.2], [[-7.4, y, 104.6], 1.4]] as [V3, number][]) { without(k, "cloth", () => pallet(k, p, a, { load: "sacks" })); seen(k, (g) => sackPile(g, p, a)); } pallet(k, [47, y, 101], 0.7, { load: "bricks" }); pallet(k, [52, y, 116], 0.1, { n: 5 }); bale(k, [20.4, y, 98], 0.3); bale(k, [21, y, 96], 1.2); bale(k, [46, y, 95], 0.9);
  for (const [a, b] of [[[-30, 101], [-30, 113]], [[-64, 103], [-46, 103]], [[82, 100], [82, 124]]] as [V2, V2][]) stoneWall(k, land, [a, b], { h: 1.1, coping: false }); fence(k, land, [[-66, 104], [-66, 124], [-44, 126]], { kind: "rail" }); hedges(k, [[-34, 118], [-34, 127]], 1.3); hedges(k, [[14, 127], [46, 127]], 1.3); hedges(k, [[-30, 128], [-4, 128]], 1.3);
  // a kitchen garden and somewhere to sit
  seen(k, (g) => kitchenGarden(g, -60, -51, 118.4, y)); k.prop("wooden_picnic_table", -38.4, y, 120, 0.3); for (const [x, z] of [[-50, 104.6], [-46, 104.8], [-55.2, 104.7]] as const) bush(k, [x, y, z], { r: 0.6, tint: 0xf0b0a8 }); k.prop("garden_gnome", -46.6, y, 105.2, Math.PI); k.prop("concrete_cat_statue", -49.8, y, 105.3, Math.PI);
  for (const [x, z] of [[-20, 134], [-6, 141], [26, 133], [40, 139], [62, 130], [-48, 136], [-64, 131], [12, 145], [78, 134], [-34, 144]] as const) broadleaf(k, at(x, z), { h: 9 }); lowTroughs(k, [[-26, 97], [52, 92]]); for (const [x, z] of [[8, 98], [48, 121]] as const) for (let i = 0; i < 4; i++) k.prop("barrel_03", x + (i % 2) * 0.66, y, z + Math.floor(i / 2) * 0.66, i);
}
function lowTroughs(k: Kit, list: V2[]) { for (const [x, z] of list) { const y = land.y(x, z); instead(k, () => k.box("concrete", x, y - 0.1, z, 3, 0.85, 1), (g) => trough(g, x, y, z)); } }

// ---------------------------------------------------------------- the fields
/** Big square bales stacked `w` long, `h` high and two deep, long side along x. Runs of them make the way over the stubble. */
function straw(k: Kit, x: number, z: number, w: number, h: number, yaw = 0) { const y = land.sit(x, z, w); plan.at({ x, y, z, yaw }, () => { unseen(k, () => { for (let j = 0; j < h; j++) k.box("thatch", (j % 2) * 0.12, j * 0.92, 0, w * 2.2, 0.93, 2.46, { bevel: 0 }); }); seen(k, (g) => strawStack(g, w, h)); }); }
const BOOM = 4.4, /** where one span of the irrigator ends and the next begins */ SPANS: V2[] = [[11, 21.6], [24.3, 35], [37.7, 48.4], [51.1, 61.4]], IZ = 38;
/** An irrigator that has rolled to a stop over the wheat: spans on wheeled towers, a walkway on top, and couplings that came undone. */
function irrigator(k: Kit) {
  const y = land.y(36, IZ) + BOOM, zinc = paint("shipPaint", 0xb8c6cc);
  for (const [a, b] of SPANS) {
    k.slab("tread", a, b, y - 0.08, y, IZ - 0.65, IZ + 0.65, { bevel: 0, draw: { min: [0, 0, -0.035], max: [0, 0, 0.035] } }); for (const e of [-0.6, 0.6]) beam(k, zinc, [a, y - 0.1, IZ + e], [b, y - 0.1, IZ + e], 0.1); k.cyl("shipPaint", a, y - 0.95, IZ, 0.13, 0.13, b - a, 10, { roll: -Math.PI / 2, solid: false, tint: 0xb8c6cc }); const n = 5; for (let i = 0; i < n; i++) { const p = a + ((b - a) * i) / n, q = a + ((b - a) * (i + 1)) / n; for (const e of [-0.6, 0.6]) { beam(k, zinc, [p, y - 0.1, IZ + e], [(p + q) / 2, y - 0.92, IZ], 0.05); beam(k, zinc, [(p + q) / 2, y - 0.92, IZ], [q, y - 0.1, IZ + e], 0.05); } k.cyl("rubber", (p + q) / 2, y - 2.3, IZ, 0.02, 0.02, 1.3, 6, { solid: false }); k.cyl("enamel", (p + q) / 2, y - 2.4, IZ, 0.09, 0.03, 0.12, 8, { solid: false, tint: 0x3a6a94 }); }
    for (const x of [a + 0.9, b - 0.9]) { const g = Math.min(land.y(x, IZ - 1.9), land.y(x, IZ + 1.9)); for (const e of [-1, 1]) { beam(k, zinc, [x, y - 0.1, IZ + e * 0.5], [x, g + 0.7, IZ + e * 1.9], 0.14, 0.14, true); instead(k, () => k.cyl("tyre", x - 0.16, g + 0.55, IZ + e * 1.9, 0.62, 0.62, 0.32, 16, { roll: -Math.PI / 2 }), (q) => towerWheel(q, x, g + 0.6, IZ + e * 1.9, 0.68, 0.34)); } beam(k, zinc, [x, g + 0.8, IZ - 1.9], [x, g + 0.8, IZ + 1.9], 0.1); }
  }
  for (let i = 0; i + 1 < SPANS.length; i++) for (const x of [SPANS[i]![1] - 0.06, SPANS[i + 1]![0] + 0.06]) takeoff2(k, x, y);
  // the control box at the lane end doubles as the step up, and a stack of bales does at the other
  instead(k, () => k.box("enamel", 9.6, land.y(9.6, IZ), IZ, 2, 2.4, 1.6), (g) => cabinet(g, [9.6, land.y(9.6, IZ), IZ], [2, 2.4, 1.6], 0, plan.by(0x4a7ea8, 0xb8604a), "WATER")); straw(k, 64.4, IZ, 2, 3);
}
const takeoff2 = (k: Kit, x: number, y: number) => takeoff(k, [x, IZ - 0.55], [x, IZ + 0.55], y);
function fields(k: Kit) {
  crops(k, land, [12, 60], [12, 57], "wheat", 1, inWheat); const rows = (x: number, z: number) => Math.abs(x - 33) > 1.3 && Math.abs(z - 75.5) > 1.1; seen(k, (g) => maize(g, land, [14, 52], [68, 83], 1.8, rows)); crops(k, land, [-60, -24], [12, 54], "stubble", 1.8);
  plan.at({ x: 24, y: land.y(24, 19.4), z: 19.4, yaw: -1.45 }, () => { harvesterHull(k); seen(k, (g) => harvester(g, plan.by(0xb8342a, 0x3f7a34), plan.by("OLD BESS", "BIG DORIS"))); }); boxTruck(k, at(33, 13.4), 1.3, { tint: plan.by(0xd8b04a, 0x4a7a9a), worn: 0.2 }); irrigator(k);
  // bales, stacked where the trailer will come for them and lying where they fell
  straw(k, -34, 35, 5, 4); straw(k, -47.4, 34.2, 4, 3); straw(k, -52, 18, 3, 3, 0.5); straw(k, -30, 16, 3, 2, -0.4); for (const [x, z, a] of [[-40, 24, 0.4], [-56, 27, 1.2], [-27, 47, 0.2], [-44, 48, 1.9], [-38, 10, 0.8], [-57, 46, 2.4], [-25, 26, 1.1], [-48, 8, 0.1], [47, 62, 0.5], [22, 63.4, 1.4]] as const) bale(k, at(x, z), a);
  // hedges between the fields, with gates worth watching
  hedges(k, [[10, 11], [11.4, 34]]); hedges(k, [[8.4, 42], [6.4, 57]]); hedges(k, [[12, 60], [30, 60.4]]); hedges(k, [[36, 60.6], [58, 60]]); hedges(k, [[63, 14], [63, 33]]); hedges(k, [[63, 44], [64, 58]]); hedges(k, [[-62, 8], [-63, 22]]); hedges(k, [[-59, 58], [-46, 59]]); hedges(k, [[14, 87], [28, 87]]); hedges(k, [[36, 87], [54, 86]]); hedges(k, [[-26, 70], [-24, 88]]); hedges(k, [[-90, 20], [-90, 52]]); hedges(k, [[-20, 91], [-10, 92]]);
  // shelter belts, twice as high, for shade from the turbines
  hedges(k, [[-20, 60], [-38, 57.4]], 4.6); hedges(k, [[44, 63.4], [58, 64]], 4.6); hedges(k, [[-64, 60], [-76, 50]], 4.2);
  stoneWall(k, land, [[-5, 12], [-3, 26]], { h: 1.05, coping: false }); stoneWall(k, land, [[-6, 46], [-8, 58]], { h: 1.05, coping: false }); stoneWall(k, land, [[-2, 70], [-2, 82]], { h: 1.05, coping: false }); fence(k, land, [[-22, 88], [-40, 92], [-58, 86]], { kind: "rail", worn: 0.3 }); { const c = k.cable; k.cable = () => () => [0, 0, 0]; fence(k, land, [[70, 86], [92, 70]], { kind: "wire" }); k.cable = c; } seen(k, (g) => wires(g, land, [70, 86], [92, 70]));
  // pasture behind the brook, with the shade the cows had
  for (const [x, z] of [[-44, 78], [-30, 82], [-54, 92], [-76, 58], [-93, 76], [-96, 40], [-84, 8], [-94, -6], [10, 63], [62, 63], [64, 10], [-20, 60], [-10, 34], [-8, 72]] as const) broadleaf(k, at(x, z), { h: k.rand(7.5, 10.5) }); lowTroughs(k, [[-46, 84], [-78, 46]]); tractor(k, at(-38, 86), 2.2, { tint: plan.by(0x2f6a94, 0xc88a2c), worn: 0.8 });
  // the paddock behind the silos, where everybody starts
  baleStack(k, at(-22, 141), 0.2, 3); bale(k, at(6, 141.5), 0.8); bale(k, at(24.6, 141), 2.2); stoneWall(k, land, [[-46, 141], [-28, 143]], { h: 1, worn: 0.5, coping: false }); fence(k, land, [[32, 143], [56, 142]], { kind: "rail", worn: 0.4 }); for (const [x, z] of [[-9, 136], [10, 135.4], [27, 138], [42, 134], [-35, 135]] as const) flowers(k, land, x, z, 2.2, 14);
  copse(k); poles(k, land, [[11, 88], [9.4, 60], [13.4, 34], [9, 8]], { wires: 2 });
  tufts(k, land, [-96, 96], [2, 98], 1700, { ok: (x, z) => !inWheat(x, z) && !inMaize(x, z) && !inStubble(x, z) && !(z > 90 && x > -31 && x < 53) && !(x > 65 && x < 83 && z < 16) }); for (let i = 0; i < 520; i++) { const x = k.rand(-62, 80), z = k.rand(127.5, 146); if (noise(x / 5, z / 5) > k.rand(0.3, 0.6)) clump(k, at(x, z), i % 5 ? "grass" : "straw", k.rand(0.6, 1.1)); } tufts(k, land, [-96, 96], [98, 146], 350, { ok: (x, z) => z > 126 || x < -64 || x > 83 }); reeds(k, land, BROOK.slice(0, 6), 130, 3.2); for (const [x, z] of [[-6, 20], [66, 24], [-70, 26], [-24, 64], [90, 90], [-14, 96]] as const) flowers(k, land, x, z, 2.4, 16);
}
/** Oaks and rocks out on the edge, and the old stone barn that was here before either farm. */
function copse(k: Kit) { for (const [x, z] of [[72, 46], [80, 40], [78, 54], [94, 48], [93, 62], [72, 62], [79, 70], [95, 34], [76, 30], [94, 84], [82, 80]] as const) broadleaf(k, at(x, z), { h: k.rand(9, 12), tint: 0xe8f0d0 }); boulder(k, at(83, 46), 1.7, 1.6); boulder(k, at(76, 37), 1.4, 1.2); boulder(k, at(74, 56), 1.6, 1.5); boulder(k, at(93, 55), 1.3, 1.2); for (const [x, z] of [[84, 60], [70, 52], [90, 40]] as const) bush(k, at(x, z), { r: 1.1 }); k.prop("tree_stump_01", ...at(83, 34), 1); }
function stoneBarn(k: Kit): Built {
  const y = 0.6, b = trimmed(k, { x0: 66, x1: 82, z0: 3, z1: 15 }, 0.4, [["z-", 74], ["z+", 74], ["x-", 6.5], ["x-", 9.5], ["z-", 69], ["x+", 9]], [y + 2.3, y + 5.6], () => bare(k, { x0: 66, x1: 82, z0: 3, z1: 15, y, floors: 2, style: { ...STYLES.barn, storey: 3.3, thick: 0.4, wall: paint("rubbleWall", 0xf4ecdc), inner: paint("rubbleWall", 0xfff4e4), trim: paint("wood", 0xa88868), floor: paint("concrete", 0xe4dcd0), ceiling: 0xfff4e4, door: { ...STYLES.barn.door, tint: 0x6a7a80 }, roof: { ...STYLES.barn.roof, m: paint("slate", 0xc0c8d4) } }, ridge: "x", doors: [["z-", 74, 0, { w: 3.2 }], ["z+", 74, 0, { w: 3.2 }], ["x-", 6.5], ["x-", 9.5, 1, { w: 1.6, h: 2.2, bare: true }]], windows: [["z-", 69, 1], ["x+", 9, 1]], stairs: [{ side: "x+", from: 12.6, toward: "-", w: 2.2 }], dress: [null, null] })); seen(k, (g) => { boards(g, [66.45, 81.55, 3.45, 14.55], OLD_WELL, y + 3.3); screed(g, [66.42, 81.58, 3.42, 14.58], y, 0xd8ccb8); }); oldFloor(k, y, y + 3.04); oldLoft(k, y + 3.3, y + 6.34, b.under);
  straw(k, 63.2, 9, 1, 3, Math.PI / 2); stoneWall(k, land, [[62, 0], [70, -1.4]], { h: 1.1, worn: 0.4, coping: false }); stoneWall(k, land, [[79, -1.4], [92, -2]], { h: 1.1, worn: 0.4 }); bale(k, at(84.4, 5), 0.4); return b;
}

// ---------------------------------------------------------------- the two halves and the rest
function half(k: Kit) {
  const f = farmstead(k), old = stoneBarn(k), far = { marksman: true }; fields(k); turbine(k, TURBINE[0], land.y(...TURBINE), TURBINE[1]);
  plan.guard(f.barn.doors[1]!.slice(0, 1), far); plan.guard(f.house.windows[1]!.slice(0, 2), far); plan.guard(old.windows[1]!.slice(0, 1)); plan.guard(old.doors[0]!.slice(0, 1)); plan.row(WALK, far, [-18, 113.2, -15.4, 112.6], [-8, 113.2, -4, 112.6]);
  // [hide], [lean out]: gates in the hedges, ends of stacks, bends in the brook
  for (const [a, b, c, d] of [[12.6, 36, 8, 35.6], [13.2, 57, 9, 59], [32, 63, 32.6, 59.6], [60.6, 34, 62.8, 34.8], [-34, 38, -28, 36.4], [-47, 37, -41.6, 35.6], [-52, 20.4, -48, 18.6], [-30, 18, -26, 16.4], [-6.6, 20, -5, 11], [-8.6, 51, -6.4, 44.6], [-60.4, 57, -62, 54], [-3.4, 78, -2, 68], [31, 88.4, 32, 85.6], [28.4, 21.8, 28.6, 17.8], [80.2, 47.6, 85.4, 44], [73, 39.4, 76.4, 34.6], [69, 1.8, 72.4, 0.2], [80.4, 0.8, 77, -0.6], [-64.6, 14, -63.6, 5.8], [-16, 37, -15, 31], [-32, 63, -28, 58], [-88, 40, -88.6, 55]] as const) plan.post(at(a, b), at(c, d));
}
function middle(k: Kit) {
  bridge(k, [0, 0.62, 10], [0, 0.62, -10], { kind: "stone", w: 5.2, bed: -3, m: paint("sandstone", 0xf4f0e8) }); k.lamp([0, -0.5, 0], 0xdfe8f0, 26, 9); // daylight off the water
  for (const [x, z] of [[-150, 60], [-170, -40], [-140, -130], [150, -70], [168, 50], [140, 140], [-60, 230], [50, -240], [100, 235], [-110, -235]] as const) farTurbine(k, x, z, noise(x, z) * 6);
  for (let i = 0; i < 260; i++) { const a = k.rand(0, 6.283), r = k.rand(0, 1), x = Math.cos(a) * (112 + r * 170), z = Math.sin(a) * (160 + r * 170); if (Math.abs(x) < SIDE + 4 && Math.abs(z) < END + 4) continue; broadleaf(k, at(x, z), { h: 10, far: true }); }
  // a boundary hedge gone wild, a bush at a time
  cull(k, ["leaves"], () => {
    for (const s of [-1, 1]) for (const [a, b] of [[[s * 98.8, -149], [s * 98.8, 149]], [[-98, s * 148.8], [98, s * 148.8]]] as [V2, V2][]) { const n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.15); for (let i = 0; i < n; i++) { const t = i / n; bush(k, at(a[0] + (b[0] - a[0]) * t + k.rand(-0.4, 0.4), a[1] + (b[1] - a[1]) * t + k.rand(-0.4, 0.4)), { r: k.rand(1.2, 1.8), h: k.rand(2, 3.2), far: true, tint: k.pick([0xffffff, 0xe8f0d0, 0xf0e8c0]) }); } }
  }, (x, y, z) => (Math.abs(x) > 99.3 && Math.abs(x) < 102 || Math.abs(z) > 149.3 && Math.abs(z) < 152) && y < land.y(x, z) + 1.5); // the far side of it, low down
  for (let i = 0; i < 48; i++) { const P = (a: number, r: number, y: number): V3 => [Math.cos(a * 0.1309) * r, y, Math.sin(a * 0.1309) * r], q = [P(i, 215, -0.8), P(i + 1, 215, -0.8), P(i + 1, 1100, 6), P(i, 1100, 6)]; k.poly("meadow", q, [0, 1, 0], q.map((p): V2 => [p[0], p[2]]), 0xd8dcb0, false, false); }
  horizon(k, "forest", { r: 310, y: -0.5 }); horizon(k, "hills", { r: 420, y: 1, high: 0.8, tint: 0xe0e4c0 });
  hemIn(k, [-SIDE + 2, SIDE - 2], [-END + 2, END - 2], 46, -6); k.clip(-SIDE, SIDE, 45, 46, -END, END);
}
/** Under the floors of the buildings, where the ground goes on for nobody. */
const indoors = (x: number, _y: number, z: number) => { const [u, v] = z > 0 ? [x, z] : [-x, -z]; return (v > 93.3 && v < 108.7 && u > 24.3 && u < 41.7) || (v > 106.4 && v < 114.6 && u > -55.6 && u < -40.4) || (v > 108.2 && v < 120.8 && u > 56.2 && u < 77.8) || (v > 3.4 && v < 14.6 && u > 66.4 && u < 81.6); };
const own = {
  road: [[2, 1, 136], [0, 1, 128], [9.4, 1, 120], [10, 1, 106], ...([[3, 90], [2, 74], [0, 58], [4, 38], [4, 24]] as V2[]).map(([x, z]) => at(x, z)), [0, 0.9, 7]] as V3[],
  east: [[48, 1, 136], [50, 1, 124], [51, 1, 106], ...([[56, 90], [80, 68], [87, 46], [86, 24], [84, 18], [74, 17], [74, 1], [74, -4]] as V2[]).map(([x, z]) => at(x, z))] as V3[],
  west: [[-24, 1, 137], [-32, 1, 128.6], [-36, 1, 116], [-34, 1, 98], ...([[-50, 82], [-62, 64], [-66, 52], [-61, 40], [-66, 24], [-70, 6]] as V2[]).map(([x, z]) => at(x, z))] as V3[],
  brook: [[-60, 1, 130], [-70, 1, 118], ...([[-81, 105], [-66, 76], [-34, 64], [-17, 40], [-13, 14], [0, 0]] as V2[]).map(([x, z]) => at(x, z))] as V3[],
  wheat: [[24, 1, 137], [48, 1, 124], [46, 1, 98], ...([[33, 90], [33, 75], [33, 61], [30, 44], [36, 26], [37, 8], [20, 4]] as V2[]).map(([x, z]) => at(x, z))] as V3[],
};
/** Out through one's own ground, and in through the other side's. */
const over = (a: V3[], b: V3[]): V3[] => [...a, ...b.map((p) => plan.twinOf(p)).reverse()];
const field: MapPlan = {
  id: "combine", ...lit("highNoon", 1.45), sound: { music: "dunes", bed: "dunes" },
  bounds: { min: [-SIDE, -4.6, -END], max: [SIDE, 32, END] },
  wide: { cell: 1, roof: 26, reach: 2.2 }, uniform: { enemy: 0xc05038, friend: 0x3a7fa0 },
  lanes: plan.lanes(over(own.road, own.road), over(own.east, own.west), over(own.brook, own.brook), over(own.wheat, own.wheat)),
  spawns: plan.spawns([[-14, 1, 133], [2, 1, 138], [18, 1, 136], [34, 1, 133], [-28, 1, 137], [50, 1, 136], [-42, 1, 133], [8, 1, 132]]),
  posts: plan.posts, menu: { pos: [-40, 9, 66], look: [-62, 12, 10] },
  ambience: [{ cue: "wind", at: [0, 14, 0], radius: 110, gain: 0.45 }, { cue: "creak", at: [-70, 22, 34], radius: 34, gain: 0.7 }, { cue: "creak", at: [70, 22, -34], radius: 34, gain: 0.7 }, { cue: "fountain", at: [0, -2, 0], radius: 20, gain: 0.3 }],
  build: (k) => { cull(k, ["meadow", "gravel", "soil"], () => land.build(k), indoors); plan.build(k, half, middle); },
};
export default field;
