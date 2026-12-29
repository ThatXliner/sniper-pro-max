import type { Kit, MapPlan } from "../kit";
import { mass, skyline } from "../parts/buildings";
import { around, on, paint, type Dir, type Rect } from "../parts/forms";
import { bush, palm } from "../parts/green";
import { bulbs } from "../parts/inside";
import { gateway, lowWall } from "../parts/masonry";
import { lit } from "../parts/moods";
import { hemIn, horizon } from "../parts/ground";
import { instead, seen } from "../parts/hand";
import { Plan } from "../parts/plan";
import { tank } from "../parts/steel";
import { bus, boxTruck, car } from "../parts/vehicles";
import { collar, tub } from "../parts/pool";
import { landing, stairs } from "../parts/ways";
import { barrels, bench, crates, pallet, stall, tent } from "../parts/yard";
import { aged, swept, basin, embers, planter, spreadTable, teaParty, turnedAway, tyres, underfoot, without } from "./longwayround/craft";
import { blocks, longRoad, plaza, PIT, type Blocks } from "./longwayround/east";
import { barrel, front, vents, type Front } from "./longwayround/houses";
import { brush, chalk, earth, EARTH, facing, gateLeaf, HIGH, jars, NORTH_CLOTH, S, sails, SOUTH_CLOTH, tiled, TOP, vigas } from "./longwayround/look";
import { covered, DIP, market, northLane, row, upper, type Row } from "./longwayround/west";

/*
 * A desert town with a road round the outside of it. The south is earth and red cloth, the north limewash and blue tile.
 * Half a turn takes one end to roughly the other, so every fight is as far from one yard as from the other: the road is on the south's right, up to the plaza on the north's left;
 * the covered ways are on the north's right, out to the market on the south's left. The tower with the blue doors stands where the middle is.
 * Ways across: the road, the middle through the doors, the catwalk beside it, the covered ways, the channel under them into the middle, and the roofs, with one jump over the alley
 * and another over what's missing from the bridge.
 */
const plan = new Plan("none"), flat = { bevel: 0 } as const, M = { x0: -7, x1: 7.6 };
/** The pool in the north yard, and the square that's dug out for it. */
const OASIS = { x: -14, z: -67, r: 4 }, HOLE: Rect = [-18.6, -9.4, -71.6, -62.4];

function ground(k: Kit) {
  const sand = (x0: number, x1: number, z0: number, z1: number, tint = 0xffe8cc) => k.slab("sand", x0, x1, -0.5, 0, z0, z1, { ...flat, tint });
  sand(-52, DIP[0], -82, 82); sand(DIP[1], PIT.x0, -82, 82); for (const [a, b, c, d] of around([DIP[0], DIP[1], -82, DIP[2]], [HOLE])) sand(a, b, c, d); collar(k, "sand", HOLE, OASIS, 0, 0xffe8cc, 40); sand(DIP[0], DIP[1], DIP[3], 82); sand(PIT.x0, PIT.x1, -82, PIT.z0); sand(PIT.x0, PIT.x1, PIT.z1, 82); sand(PIT.x1, 52, -82, 82);
  k.slab("cobble", M.x0, M.x1, -0.1, 0.01, 0, 46, { ...flat, tint: 0xfff4e4 }); k.slab("cobble", M.x0, M.x1, -0.1, 0.01, -50, 0, { ...flat, tint: 0xf4ecdc });
}

// ---------------------------------------------------------------- the middle
/** Two blue doors as high as a house, and the wind tower that stands on their west side. */
const TOWER = { x0: -7, x1: -2.6, z: 2.5 }, DECK = TOP, NEST = 11.2, HEAD = 19.6;
function gatehouse(k: Kit) {
  const m = paint("sandstone", 0xffe4c0), trim = paint("sandstone", 0xfff4e0), Z = TOWER.z, mid = 0.3 + 0.35;
  k.wall(m.surf, "x", 0, M.x0, 11.6, 0, DECK - 0.24, Z * 2, [{ at: mid, w: 5, h: 5.7 }, { at: 9.6, w: 2.8, sill: HIGH, h: 2.9 }], { tint: m.tint }); k.slab("floorTile", M.x0, 11.6, DECK - 0.24, DECK, -Z, Z, { ...flat, tint: 0xf4d4b4 });
  for (const s of [-1, 1] as const) {
    const f = facing(k, s > 0 ? "z+" : "z-", s * Z); gateway(f, mid, 0, 5, 5.7, { m, trim }); tiled(f, -2.4, 3.7, 6, 3, 0.32); tiled(f, 8, 11.3, 6, 3, 0.32); for (const x of [4.1, 7.3]) { on(f, trim.surf, x, 0, 0.12, 0.7, DECK, 0.3, { tint: trim.tint, solid: true }); }
    for (const [a, b] of [[-2.4, -0.4], [2.2, 5.4], [8.4, 11.5]] as const) { k.slab(m.surf, a, b, DECK, DECK + 0.8, s * Z - (s > 0 ? 0.36 : 0), s * Z + (s > 0 ? 0 : 0.36), { ...flat, tint: m.tint }); k.slab(trim.surf, a - 0.05, b + 0.05, DECK + 0.8, DECK + 0.88, s * (Z - 0.18) - 0.24, s * (Z - 0.18) + 0.24, { tint: trim.tint }); }
  }
  // ajar, one each way
  gateLeaf(k, mid - 2.5, 0, 0.6, -0.95, 2.5, 5.0); gateLeaf(k, mid + 2.5, 0, -0.6, Math.PI - 0.95, 2.5, 5.0);
  // the tower: a passage at the deck, a room open on four sides, then the vents that catch the wind
  const { x0, x1 } = TOWER, cx = (x0 + x1) / 2, T = 0.55, ring = (y0: number, y1: number, ns: { w: number; h: number; sill?: number } | null, ew: { w: number; h: number; sill?: number } | null) => { for (const e of [-1, 1]) { k.wall(m.surf, "x", e * (Z - T / 2), x0, x1, y0, y1, T, ns ? [{ at: cx, ...ns }] : [], { tint: m.tint }); k.wall(m.surf, "z", e > 0 ? x1 - T / 2 : x0 + T / 2, -Z + T, Z - T, y0, y1, T, ew ? [{ at: 0, ...ew }] : [], { tint: m.tint }); } };
  ring(DECK, NEST - 0.3, { w: 1.2, h: 1.5, sill: 1 }, { w: 1.7, h: 2.6 }); for (const [a, b, c, d] of [[x0, x1, -Z, -0.8], [x0, x1, 0.8, Z], [x0, cx - 0.8, -0.8, 0.8], [cx + 0.8, x1, -0.8, 0.8]] as const) k.slab("terracotta", a, b, NEST - 0.3, NEST, c, d, { ...flat, tint: 0xf4d4b4 });
  ring(NEST, NEST + 3.4, { w: 2.2, h: 2.1, sill: 0.95 }, { w: 2.2, h: 2.1, sill: 0.95 }); k.slab(m.surf, x0, x1, NEST + 3.4, HEAD - 0.4, -Z, Z, { ...flat, tint: m.tint }); k.slab(trim.surf, x0 - 0.3, x1 + 0.3, HEAD - 0.4, HEAD, -Z - 0.3, Z + 0.3, { tint: trim.tint });
  for (const [y, q] of [[NEST - 0.36, 0.2], [NEST + 3.3, 0.24]] as const) k.slab(trim.surf, x0 - q, x1 + q, y, y + 0.26, -Z - q, Z + q, { tint: trim.tint, solid: false }); 
  for (const side of ["x-", "x+", "z-", "z+"] as const) { const X = side[0] === "x", f = facing(k, side, side === "x-" ? x0 : side === "x+" ? x1 : side === "z-" ? -Z : Z), c = X ? 0 : cx, w = (X ? Z * 2 : x1 - x0) - 0.9, y0 = NEST + 4.1, h = HEAD - 0.9 - y0, n = 5; for (let i = 0; i < n; i++) { const u = c - w / 2 + (w * (i + 0.5)) / n; on(f, "rubber", u, y0, 0.012, w / n - 0.26, h, 0.02, { bevel: 0, tint: 0x4a3a30 }); for (const q of [0.3, 0.62]) on(f, "wood", u, y0 + h * q, 0.04, w / n - 0.2, 0.09, 0.08, { tint: 0xa87850, bevel: 0 }); } tiled(f, c - w / 2, c + w / 2, NEST + 3.64, 1, 0.32); on(f, "whiteTile", c, HEAD - 0.86, 0.03, w + 0.4, 0.34, 0.05, { tint: 0x3f9ab0 }); }
  // poles through it, as they all have, to climb out and mend it by
  for (const y of [NEST + 5.2, NEST + 7]) for (const q of [-1.2, 1.2]) { k.box("wood", cx, y, q, x1 - x0 + 2.4, 0.16, 0.16, { ...flat, solid: false, tint: 0xa87850 }); k.box("wood", cx + q, y + 0.24, 0, 0.16, 0.16, Z * 2 + 2.4, { ...flat, solid: false, tint: 0xa87850 }); } for (const a of [-1, 1]) for (const b of [-1, 1]) { k.cyl(trim.surf, cx + a * 2.1, HEAD, b * 2.4, 0.26, 0.06, 0.9, 8, { tint: trim.tint }); }
  jars(k, 6, DECK, -1.4, 3); k.lamp([mid, 4.2, 0], 0xffc890, 24, 9);
}
/** The walk along the east side of the middle, at the height of the north plaza. */
function catwalk(k: Kit) {
  const m = paint("sandstone", 0xffe8cc); k.slab(m.surf, M.x1, 11.6, 0, HIGH, Math.min(2.5, 24), 24, { ...flat, tint: m.tint }); k.slab(m.surf, M.x1, 11.6, 0, HIGH, -14, -2.5, { ...flat, tint: 0xfff0dc }); k.slab("floorTile", M.x1, 11.6, HIGH - 0.02, HIGH + 0.008, -14, 24, { ...flat, solid: false, tint: 0xf8dcc4 });
  stairs(k, 9.6, 0, 24 + 1.42 * HIGH, "z-", 3.6, HIGH, { m, rails: [1, -1], rail: "wood" }); k.slab("cobble", M.x1, 11.6, -0.1, 0.012, 24, 31, { ...flat, tint: 0xf8dcbc });
  for (const [a, b] of [[3.4, 6.6], [12, 15.4], [20, 23.8], [-7.6, -3], [-13.4, -10]] as const) lowWall(k, [7.8, a], [7.8, b], HIGH, 0.85, a > 0 ? EARTH[3]! : paint("limewash", 0xf4ecdc), 0.36); crates(k, [10.4, HIGH, 18.6], 0.1, 4); jars(k, 11, HIGH, -4, 3); jars(k, 11, HIGH, 11, 4); sails(k, 7.8, 11.5, 12, 19.6, 5.4, SOUTH_CLOTH, 0.25, [[0, HIGH]]);
}
function middle(k: Kit) {
  // south of the doors
  crates(k, [5.8, 0, 9.6], 0.1, 6); car(k, [-3.6, 0, 26.6], 0.3, { kind: "estate", tint: 0xc87048 }); stall(k, [-5.2, 0, 11], Math.PI / 2, { tints: [0xc8502e, 0xf4e4c4], wares: "cloth" }); lowWall(k, [-1.4, 17.4], [2.2, 17.4], 0, 0.95, EARTH[0]!); lowWall(k, [2.4, 33], [5.4, 33], 0, 0.95, EARTH[0]!); barrels(k, [-5.8, 0, 38.6], 4); pallet(k, [5.6, 0, 22.4], 0.2, { load: "sacks", n: 2 }); k.prop("hand_truck", 6.6, 0, 29.8, 2.6); jars(k, 6.8, 0, 40.4, 4); sails(k, -6.8, 7.9, 34.4, 40, 6.2, SOUTH_CLOTH, 0.9, [[1, S]]);
  // north of them
  crates(k, [-5.6, 0, -8.4], 0.2, 6); lowWall(k, [-1.8, -14.6], [1.8, -14.6], 0, 0.95, paint("limewash", 0xf4ecdc)); boxTruck(k, [1.6, 0, -33.6], 0.35, { tint: 0x3f86a0 }); lowWall(k, [-5.8, -27.6], [-3, -27.6], 0, 0.95, paint("limewash", 0xf4ecdc)); barrels(k, [6.4, 0, -11], 3, true); instead(k, () => { k.cyl("limewash", -1.6, 0, -22, 1.2, 1.1, 0.7, 16, { tint: 0xf0e6d4 }); k.cyl("soil", -1.6, 0.62, -22, 0.96, 0.96, 0.1, 16, { solid: false }); }, (g) => planter(g, "limewash", [-1.6, 0, -22], 1.2, 0.7, 0xf0e6d4)); swept(k, -1.6, -22, () => palm(k, [-1.6, 0.6, -22], { h: 8.4, lean: 1 }), 0.6); stall(k, [5.6, 0, -39.4], -Math.PI / 2, { tints: [0x2f7fa8, 0xf4ecd8], wares: "pots" }); jars(k, -6.2, 0, -34, 4); jars(k, 6.6, 0, -46, 3); sails(k, -6.8, 7.4, -47.6, -42, 6.4, NORTH_CLOTH, 0.9); lowWall(k, [-4.4, -40], [-1, -40], 0, 0.95, paint("limewash", 0xf4ecdc));
  bulbs(k, [-6.9, 5.6, 14], [11.5, 6.4, 16], 14, 0.7, 5); bulbs(k, [-6.9, 5.4, -30], [7.6, 5.6, -36], 14, 0.7, 5);
}

// ---------------------------------------------------------------- the yards where people get up
function southYard(k: Kit) {
  // the lorry park: a house in the way of anyone looking up the middle, and a way out to every side
  mass(k, { x0: -6, x1: 9.4, z0: 53, z1: 60, floors: 1, style: earth(3, { roof: { kind: "gable", m: paint("terracotta", 0xffd0b0), pitch: 0.5, over: 0.7 } }), faces: ["x-", "x+", "z-", "z+"], doors: [["z+", 3], ["z-", -2]] }); vigas(facing(k, "z-", 53), -6, 9.4, S); vigas(facing(k, "z+", 60), -6, 9.4, S);
  aged(k, [facing(k, "x-", -14.25), facing(k, "x+", -13.75)], { from: 50, to: 78, y1: 3.4, gaps: [{ at: 55, w: 6, lo: 0, hi: 3.4 }], wall: EARTH[1]! }); aged(k, [facing(k, "x-", 29.75), facing(k, "x+", 30.25)], { from: 46, to: 78, y1: 3.4, gaps: [{ at: 53, w: 6.4, lo: 0, hi: 3.4 }], wall: EARTH[1]! }); aged(k, [facing(k, "z-", 50), facing(k, "z+", 50.5)], { from: -46, to: -16, y1: 4.4, gaps: [{ at: -21.6, w: 6, lo: 0, hi: 4.4 }], wall: EARTH[0]! });
  const m = EARTH[1]!; k.wall(m.surf, "z", -14, 50, 78, 0, 3.4, 0.5, [{ at: 55, w: 5, h: 3 }], { tint: m.tint }); k.wall(m.surf, "z", 30, 45, 78, 0, 3.4, 0.5, [{ at: 53, w: 5.4, h: 3 }], { tint: m.tint }); for (const [x, z0, z1] of [[-14, 50, 78], [30, 46, 78]] as const) k.slab("sandstone", x - 0.32, x + 0.32, 3.4, 3.52, z0, z1, { tint: 0xffe8cc });
  // a stair to the low roofs on the south street
  stairs(k, 17.6, 0, 45.95, "x+", 1.7, S, { m: paint("sandstone", 0xf8dcc0), rails: [1], rail: "wood" }); landing(k, 22.7, 26, S, 45, 46.8, { kind: "stone", rails: ["x1", "z1"], rail: "wood" }); k.slab("clay", 22.7, 26, 0, S - 0.2, 45, 46.8, { ...flat, tint: 0xffe2c4 });
  // the passage to the market
  k.slab("cobble", -30, -14, -0.1, 0.012, 50, 62, { ...flat, tint: 0xf8dcbc }); k.wall(EARTH[0]!.surf, "x", 50.25, -46, -16, 0, 4.4, 0.5, [{ at: -21.6, w: 4.6, h: 3.4 }], { tint: EARTH[0]!.tint }); const gate = (g: Kit, arch?: false) => { const o = { m: EARTH[0]!, trim: paint("sandstone", 0xffe8cc), arch }; gateway(facing(g, "z-", 50), -21.6, 0, 4.6, 3.4, o); gateway(facing(g, "z+", 50.5), -21.6, 0, 4.6, 3.4, o); };
  instead(k, () => gate(k), (g) => { g.arch(EARTH[0]!.surf, "x", 50.25, -21.6, 4.6, 3.4 - 4.6 * 0.4 - 0.05, 3.4, 0.7, 0, EARTH[0]!.tint); gate(g, false); }); lowWall(k, [-24.6, 55.4], [-21, 55.4], 0, 0.95, EARTH[3]!); jars(k, -28.8, 0, 52, 4); crates(k, [-17, 0, 60], 0.3, 5);
  bus(k, [22.6, 0, 62.6], 0.08, { tint: 0xc8502e }); boxTruck(k, [-9.8, 0, 70], 0.12, { tint: 0xd8b070 }); car(k, [15, 0, 72.6], 1.4, { kind: "pickup", tint: 0x4a8a90 }); car(k, [15.6, 0, 50], 1.7, { kind: "hatch", tint: 0xf0e0c0 }); barrels(k, [28, 0, 72], 5); pallet(k, [1.4, 0, 73.4], 0.1, { load: "sacks", n: 3 }); pallet(k, [3.4, 0, 73.8], 0.5, { load: "boxes" }); seen(k, (g) => { tyres(g, [-13.2, 0, 63.6], 4); tyres(g, [-13, 0, 64.5], 2); spreadTable(g, [6.4, 0.79, 70], 0.1); }); brush(k, 4, 9, 0, 68.4, 71.6); k.prop("wooden_table_02", 6.4, 0, 70, 0.1); k.prop("plastic_monobloc_chair_01", 7.6, 0, 70.6, 2); k.prop("plastic_monobloc_chair_01", 5.2, 0, 69.4, 5); bench(k, [2, 0, 60.7], 0); tank(k, 20.6, 0, 74.6, { r: 1.2, high: 1.9, legs: 1.8, steel: true, tint: 0xd8a870 }); lowWall(k, [16.4, 66.8], [16.4, 70.2], 0, 0.95, EARTH[0]!); crates(k, [-3.4, 0, 75], 0.2, 5); jars(k, -6.6, 0, 51.6, 4); palm(k, [-12, 0, 74.6], { h: 8, lean: 1 }); palm(k, [28, 0, 47.6], { h: 7, lean: -1 }); k.slab("cobble", -13.7, 29.7, -0.1, 0.006, 46, 52.4, { ...flat, tint: 0xfff4e4 }); k.prop("metal_jerrycan", 12.4, 0, 72, 1); k.prop("portable_generator", 27.8, 0, 57.8, 1.4); lowWall(k, [13, 55], [16.4, 55], 0, 0.95, EARTH[4]!); sails(k, 9.6, 17, 54.6, 59.6, 3.9, SOUTH_CLOTH, 0.5, [[1, 0]]);
}
function northYard(k: Kit) {
  // the oasis, with the tents of whoever is stopping there
  mass(k, { x0: -9.4, x1: 6, z0: -60, z1: -54, floors: 1, style: chalk(1), faces: ["x-", "x+", "z-", "z+"], doors: [["z-", -3], ["z+", 2]], gaps: [["z+", -5, 2.4]] }); barrel(k, "z", -6.4, 4.2, -59, -55, S, 1.6); barrel(k, "z", -1.8, 4.2, -59, -55, S, 1.6); vents(facing(k, "z+", -54), -5.54, 1.7, 4); tiled(facing(k, "z+", -54), -9, 5.6, S - 0.2, 3); vigas(facing(k, "z-", -60), -9.4, 6, S);
  const m = paint("limewash", 0xf4ecdc); aged(k, [facing(k, "x-", -30.25), facing(k, "x+", -29.75)], { from: -78, to: -50, y1: 3.4, gaps: [{ at: -55, w: 6, lo: 0, hi: 3.4 }], wall: m }); aged(k, [facing(k, "x-", 13.75)], { from: -78, to: -62, y1: 3.4, wall: m }); aged(k, [facing(k, "z-", -62.45)], { from: 14, to: 30, y1: 5.4, wall: m });
  k.wall(m.surf, "z", -30, -78, -50, 0, 3.4, 0.5, [{ at: -55, w: 5, h: 3 }], { tint: m.tint }); k.wall(m.surf, "z", 14, -78, -62, 0, 3.4, 0.5, [], { tint: m.tint }); k.wall(m.surf, "x", -62.2, 14, 30, 0, HIGH + 3, 0.5, [], { tint: m.tint }); k.wall(m.surf, "x", -50.2, 6, 19, 0, S, 0.4, [], { tint: m.tint, draw: { max: [0, 0, 0.018] } });
  for (const [x, z0, z1] of [[-30, -78, -50], [14, -78, -62]] as const) k.slab("limewash", x - 0.32, x + 0.32, 3.4, 3.52, z0, z1, { tint: 0x7ab8bc });
  // the pool
  const { x: px, z: pz } = OASIS, bed = (g: Kit, seg: number) => { tub(g, "blocks", [px, 0, pz], [[3.6, 0.3], [3.58, -0.07], [3, -0.07], [2.95, -0.48]], seg, 0xe4d4b4); tub(g, "cracked", [px, 0, pz], [[2.95, -0.48], [0, -0.48]], seg, 0xd8b888); };
  instead(k, () => { tub(k, "sandstone", [px, 0, pz], [[4.2, 0], [4.14, 0.34], [3.6, 0.34], [3.6, 0.3]], 22, 0xfff0dc); bed(k, 22); k.cyl("river", px, 0.23, pz, 3.6, 3.6, 0.03, 22, { solid: false }); }, (g) => { bed(g, 44); basin(g, "sandstone", [px, 0, pz], [[4.2, 0], [4.08, 0.24]], 44, 0xfff0dc); basin(g, "blocks", [px, 0, pz], [[4.06, 0.22], [4.16, 0.25], [4.14, 0.35], [3.62, 0.35], [3.58, 0.2]], 44, 0xf4e6cc); g.cyl("river", px, 0.23, pz, 3.61, 3.61, 0.03, 44, {}); }); for (const [x, z, h, l] of [[-18.6, -64.4, 9.4, 1.4], [-17.6, -70.6, 7.6, -1], [-9.4, -70.8, 8.6, 1.2], [-24.8, -72.6, 9, -1.2], [9.6, -73.4, 8.4, -1.4], [-26.4, -60.6, 7.4, 1], [2.4, -74.6, 7, 0.8]] as const) palm(k, [x, 0, z], { h, lean: l }); for (let i = 0; i < 11; i++) { const a = i * 1.9; bush(k, [px + Math.cos(a) * 4.7, 0, pz + Math.sin(a) * 4.7], { r: 0.5 + (i % 3) * 0.12 }); }
  tent(k, [-23.8, 0, -66.6], 0.9, { kind: "bell", tint: 0xf4ecd8 }); tent(k, [8.4, 0, -67.6], -0.8, { kind: "bell", tint: 0x8abcbc }); brush(k, -3.4, 1.4, 0, -70.6, -67); instead(k, () => k.cyl("carpet", -1, -0.005, -68.8, 1.5, 1.5, 0.03, 16, { solid: false, tint: 0x3a7a90 }), (g) => teaParty(g, [-1, 0, -68.8], 1.5, "blue", [0x3f7a8a, 0xe8dcc0, 0xb8502e, 0x2a5a78])); seen(k, (g) => embers(g, [3.6, 0, -66])); jars(k, -4.4, 0, -66.6, 4); crates(k, [4.4, 0, -72.4], 0.4, 5); barrels(k, [-28.2, 0, -69.4], 4, true); lowWall(k, [-16.4, -53], [-13, -53], 0, 0.95, m); lowWall(k, [9, -56], [9, -53], 0, 0.95, m); car(k, [-22.6, 0, -53.4], 1.5, { kind: "pickup", tint: 0xf0ece0 }); sails(k, -17, -9.6, -59.6, -54.8, 3.9, NORTH_CLOTH, 0.5, [[0, 0]]); k.prop("stone_fire_pit", 3.6, 0, -66, 0);
}

/** Houses with their backs to us, sand, and the hills a day's walk off. Nobody can get round behind any of it, so the far sides are left out, and so is the sand under the town. */
const outside = (k: Kit) => without(k, () => beyond(k), (a, b, c) => turnedAway(a, b, c) || [a, b, c].every((p) => p[1] < -0.52 && Math.abs(p[0]) < 52 && Math.abs(p[2]) < 82));
function beyond(k: Kit) {
  const side = (side: Dir, at: number, y: number, runs: readonly (readonly [a: number, b: number, kind: Front, look: number, shop?: [number, number]])[]) => { for (const [a, b, kind, i, shop] of runs) front(k, kind, side, at, a, b, y, (side === "z+" || (side[0] === "x" && a < -14) ? chalk : earth)(i), 7, shop); };
  // up the road, no two alike, and most of them with something hanging over it to stand on
  side("x-", 45, 0, [[54, 62, "tall", 1], [43, 54, "low", 2], [30, 43, "jetty", 0], [18, 30, "loggia", 3], [9, 18, "screen", 4], [-4, 9, "raw", 5], [-14, -4, "plain", 1]]);
  side("x-", 45, HIGH, [[-26, -14, "screen", 0], [-38, -26, "loggia", 2], [-50, -38, "plain", 1]]);
  side("x+", -46, 0, [[10, 21, "step", 0, [18, 0xb8603c]], [21, 33, "low", 4, [29, 0x4a90a0]], [33, 42, "tall", 5, [38, 0x9a4a30]], [42, 50, "tin", 1, [47, 0xc89040]]]); mass(k, { x0: -53, x1: -46, z0: -50, z1: 10, floors: 1, style: earth(2), faces: [] });
  side("x+", -45, 0, [[-62, -50, "screen", 3]]); side("x+", -30, 0, [[50.5, 62, "jetty", 1]]);
  side("z-", 78, 0, [[-14, -3, "tin", 0], [-3, 9, "loggia", 5], [9, 19, "low", 2], [19, 30, "plain", 4]]); side("z-", 62, 0, [[30, 45, "step", 3], [-30, -14, "raw", 4]]);
  side("z+", -78, 0, [[-30, -18, "low", 5], [-18, -4, "loggia", 1], [-4, 5, "screen", 3], [5, 14, "tin", 2]]); side("z+", -62, 0, [[-45, -30, "tall", 1]]); side("z+", -62.4, 0, [[14, 30, "jetty", 4]]); side("z+", -50.4, HIGH, [[30, 45, "low", 3]]);
  k.field("sand", { x0: -330, z0: -330, step: 11, nx: 60, nz: 60 }, (x, z) => { const o = Math.max(Math.abs(x) - 52, Math.abs(z) - 84, 0); return -0.55 + Math.min(1, o / 60) * (Math.sin(x * 0.021 + z * 0.012) * 4.4 + Math.sin(z * 0.034 - x * 0.01) * 3 + 2.6) - (o < 1 ? 5 : 0); }, () => [1, 0.86, 0.68], { solid: false });
  skyline(k, { clear: [-60, 60, -90, 90], deep: 46, count: 60, high: [3.4, 8.4], size: [7, 13], roof: "flat", lit: 0, paints: [paint("clay", 0xffe2c4), paint("ochre", 0xffe0b0), paint("limewash", 0xf0e6d4), paint("mud", 0xffdcb8)] });
  for (const [x, z] of [[-62, 40], [-66, -20], [60, -60], [64, 26], [-20, 92], [30, 94], [-10, -92], [40, -90], [-58, -70], [58, 70]] as const) palm(k, [x, 0, z], { h: 10 + (x & 3), far: true });
  horizon(k, "hills", { r: 330, y: -2, s: "sand", tint: 0xe0b48c, high: 20 }); hemIn(k, [-46, 45.6], [-78, 78], 34, -4);
}

// ---------------------------------------------------------------- bots
function fights(r: Row, b: Blocks) {
  const far = { marksman: true }; plan.posts.length = 0;
  plan.guard(r.tea.windows[1]!); plan.guard(r.inn.windows[1]!); plan.guard(b.khan.windows[1]!); plan.guard(b.press.windows[1]!); plan.guard(b.customs.windows[1]!); plan.guard([r.home.windows[0]![0]!]);
  // the road
  plan.row(0, far, [36.4, 45.9, 35.2, 43.4]); plan.row(PIT.y, {}, [40, 37.4, 41.8, 34.8]); plan.row(0, {}, [31.2, 28.4, 35.6, 27.6], [37, 21, 34.8, 20.6], [39.6, 24.4, 38.6, 21.8], [31.6, 8.4, 33.4, 9.6], [36, 14.6, 37.4, 14.6], [35.6, -2.2, 34.8, -0.4]); plan.row(HIGH, far, [31.4, -16.4, 31.6, -14.8], [42.4, -16.4, 42.6, -14.8]); plan.row(HIGH, {}, [30.8, -22.4, 33.8, -21], [39.4, -26.4, 37.4, -24], [44, -29.4, 42, -30], [26, -36, 25, -33]);
  // the middle
  plan.row(0, {}, [0.4, 19, 3, 18.2], [-5.6, 28.4, -4.8, 23.8], [-5.8, -11, -3.8, -8.6], [0, -16.2, -2.6, -15.4], [-4.4, -29.2, -2.4, -28.2], [-2.6, -41.4, -0.4, -40.6]); plan.row(HIGH, {}, [9.4, 13.6, 8.2, 11.2], [9.6, -6, 8.2, -8.8], [9.4, -23, 8.2, -20.4]); plan.post([-0.9, DECK, 1], [0.8, DECK, 1.7], far); plan.post([3.8, DECK, -1], [0.8, DECK, -1.7], far);
  // the covered ways and the market
  plan.row(0, {}, [-39.2, 3, -37.6, 4.6], [-39.4, -15.4, -37.5, -14.6], [-31, -26, -33, -24.8], [-38, -57, -35, -57.4], [-24.2, -12, -23, -10], [-34.8, -33.4, -33.4, -34], [-34, 26, -34, 20.8], [-30.6, 40, -28, 39.4], [-39.6, 27.4, -37.4, 26.2], [-25, 21.6, -22, 20.6]); plan.row(S, {}, [-43.6, 24, -42.4, 22.6], [-43.6, 37, -42.4, 38.4]);
  // the roofs
  plan.row(S, {}, [-40, -13.4, -37.8, -13], [-20.4, -11.6, -18.8, -14.4], [-24, 8.2, -20.6, 7.8], [-19.4, -31, -18.2, -34.2], [20, 40.6, 21, 39.4], [19.6, 26.6, 22, 25.8], [20, -8.4, 17.6, -9.2]); plan.post([26.6, TOP, 15], [25.8, TOP, 12.6], far); plan.post([24.6, TOP, 0.8], [26.8, TOP, 0.2], far); plan.post([-35.8, S, -0.6], [-38.6, S, 0.6]);
}

const longwayround: MapPlan = {
  ...lit("highNoon", 1.25, { fogTint: [1.08, 1, 0.9], haze: 0.0014, gusts: 0.35, exposure: 0.66, saturation: 1.04 }), id: "longwayround", sound: { music: "souk", bed: "souk" },
  bounds: { min: [-46.5, -3.8, -78.5], max: [46, 34, 78.5] },
  wide: { cell: 0.75, roof: 7.6, reach: 1.4 }, uniform: { enemy: 0x2e4a6c, friend: 0xf4e8d0 },
  lanes: [
    [[8, 0, 66], [20, 0, 55], [31, 0, 53], [35, 0, 49], [34.6, 0, 42], [34.6, 0, 30], [37, 0, 16], [36.4, 0, 4], [37, 0, -7], [37, HIGH, -16], [37, HIGH, -26], [26, HIGH, -40], [21.8, HIGH, -50], [20, HIGH, -55], [12, 0, -55], [-4, 0, -64]],
    [[4, 0, 64], [11, 0, 60], [11, 0, 51], [2, 0, 48], [0, 0, 36], [3.6, 0, 20], [1.6, 0, 8], [0.6, 0, 0], [0, 0, -10], [3.6, 0, -17], [-4.6, 0, -34], [0, 0, -48], [-11, 0, -52], [-12, 0, -61], [-4, 0, -64]],
    [[4, 0, 64], [11, 0, 60], [11, 0, 51], [4, 0, 46], [6.6, 0, 30], [9.6, 0, 28], [9.6, HIGH, 23], [9.6, HIGH, 10], [9.6, HIGH, 0], [9.6, HIGH, -12], [16, HIGH, -20], [22, HIGH, -38], [21.8, HIGH, -50], [20, HIGH, -55], [12, 0, -55], [-4, 0, -64]],
    [[4, 0, 64], [-9, 0, 62], [-14, 0, 55], [-21.6, 0, 52], [-22, 0, 44], [-30, 0, 20], [-37.5, 0, 11], [-37.5, 0, -8], [-37, 0, -16], [-33.5, 0, -27], [-33.5, 0, -44], [-33.5, 0, -52], [-30, 0, -55], [-12, 0, -62]],
    [[4, 0, 64], [-9, 0, 62], [-14, 0, 55], [-21.6, 0, 52], [-22, 0, 44], [-23, 0, 24], [-23, 0, 8], [-23, 0, -10], [-22.6, 0, -18], [-22, -1.2, -21], [-14, -1.2, -21], [-6, 0, -21], [-4.6, 0, -34], [0, 0, -48], [-11, 0, -52], [-12, 0, -61]],
    [[4, 0, 64], [11, 0, 60], [15, 0, 47.4], [17, 0, 46], [23.6, S, 46], [24.6, S, 40], [22, S, 28], [15, S, 21], [15, S, 18]],
  ],
  spawns: [[[-8, 0, 63], [-3, 0, 66], [2, 0, 64], [-4, 0, 73], [11.6, 0, 69], [18.6, 0, 69], [26.4, 0, 66], [22, 0, 73.6]], [[8, 0, -63.4], [3, 0, -63.4], [-2, 0, -63.4], [-7, 0, -65], [-4, 0, -73], [-13, 0, -73.6], [-20.6, 0, -69], [-22, 0, -61.6]]],
  posts: plan.posts, menu: { pos: [2.6, 3.4, 27], look: [-1.4, 8.4, -4] },
  ambience: [{ cue: "wind", at: [-4.8, 15, 0], radius: 45, gain: 0.5 }, { cue: "creak", at: [0.6, 3, 0], radius: 16, gain: 0.5 }],
  build: (k) => plan.build(k, () => { ground(k); covered(k); upper(k); market(k); northLane(k); const w = row(k), e = blocks(k); longRoad(k); plaza(k); gatehouse(k); catwalk(k); middle(k); southYard(k); northYard(k); outside(k); underfoot(k, [DIP, [PIT.x0, PIT.x1, PIT.z0, PIT.z1]]); fights(w, e); }),
};
export default longwayround;
