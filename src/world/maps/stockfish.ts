import type { Kit, MapPlan } from "../kit";
import { building, mass, STYLES, type Built, type Style } from "../parts/buildings";
import { beam, paint, pole, type Paint, type V2, type V3 } from "../parts/forms";
import { bush, clump, pine, tufts } from "../parts/green";
import { boulder, ground, hemIn, horizon, noise, scatter, smooth, stones, type Land } from "../parts/ground";
import { instead, luck, pare, seen } from "../parts/hand";
import { item, signboard } from "../parts/inside";
import { lit } from "../parts/moods";
import { stick } from "../parts/mesh";
import { Plan } from "../parts/plan";
import { tank } from "../parts/steel";
import { fishingBoat, skiff, tractor, van } from "../parts/vehicles";
import { landing, ramp, rail, stairs, takeoff, wallLamp } from "../parts/ways";
import { barrels, bench, crate, crates, fence, jetty, lampPost, pallet, poles, stoneWall } from "../parts/yard";
import { flat, unseen } from "../shapes";
import { belfry, dormer, leanTo, oriel } from "./firstlift/houses";
import { finish } from "./stockfish/finish";
import { bale, bales, barrier, boatOnTrestles, bollard, boot, boxStacks, coil, floats, grave, heap, net, oilskin, painted, scale, sling, splittingTable, tub } from "./stockfish/gear";
import { halfHouse } from "./stockfish/house";
import { BOAT, bridgework, cod, highBridge, lighthouse, rack, trawler, weed } from "./stockfish/things";

/*
 * A village on both shores of an inlet, with the tide out. Everything is laid out for the south shore (z > 0) and mirrored for the north.
 * Ways over, west to east: the high bridge, the shingle under it, the trawler sitting in the mud (over her deck, or through the hole in her side), the mud flat between the boats, and the breakwaters out to the light.
 * On either shore: a run of boathouse roofs, the quay in front of them, the mud under them, and the drying racks up the hill, which you can go under or along.
 */
const plan = new Plan("mirror"), X = 78, Z = 128, MUD = -0.6, QUAY = 2.2, EDGE = 17, BX = -58, ROAD = 16.4, LIGHT = 57, WATER = -0.72, BUILD = 7;
const BRIDGE_END = 32, BRIDGE_WIDTH = 5.4;

function height(x: number, z: number) {
  const a = Math.abs(z), out = Math.max(0, Math.abs(x) - X, a - Z), cliff = smooth(-33 + 13 * smooth(46, 84, a), -53 + 7 * smooth(46, 84, a), x), rough = (noise(x / 8 + 4, a / 8) - 0.5) * 1.5 + (noise(x / 23, a / 23 + 9) - 0.5) * 2.4;
  let shore = 2.05 + 7 * smooth(27, 84, a) + rough * smooth(24, 44, a) + 2.6 * smooth(42, 70, x) * smooth(24, 60, a);
  shore = shore + (15.9 - shore) * cliff; shore += out * 0.32 * smooth(0, 30, out) + 46 * smooth(8, 90, out) * (0.5 + noise(x / 40, a / 40));
  const mud = MUD + (noise(x / 6, a / 6) - 0.5) * 0.5 - 3 * smooth(4, 30, Math.abs(x) - X), from = EDGE - 0.6 + 2 * noise(x / 7, 3) * cliff, wide = 1.6 + 9 * cliff + 4 * smooth(42, 50, x);
  let y = mud + (shore - mud) * smooth(from, from + wide, a);
  // the rock the light stands on
  const r = Math.hypot(x - LIGHT, z); y = Math.max(y, 3.6 - 5.2 * smooth(6, 12.5, r + (noise(x / 3, a / 3) - 0.5) * 2.4)); return y;
}
const HALL = { x0: -14, x1: 4, z0: 30, z1: 42, y: 2.6 } as const, WHITE = { x0: 15.5, x1: 24.5, z0: 30, z1: 39, y: 2.9 } as const;
const MORE = [{ x0: 31, x1: 39, z0: 31, z1: 39, y: 3.2 }, { x0: -29, x1: -21, z0: 31, z1: 39, y: 3.6 }, { x0: -13, x1: 13, z0: 88, z1: 97, y: 9 }, { x0: 24, x1: 32, z0: 82, z1: 96, y: 9.4 }] as const;
const pads = [-1, 1].flatMap((s) => [...[HALL, WHITE, ...MORE].map((h) => ({ x: (h.x0 + h.x1) / 2, z: (s * (h.z0 + h.z1)) / 2, w: h.x1 - h.x0 + 2.4, d: h.z1 - h.z0 + 2.4, y: h.y, fade: 3 })), { x: 0, z: s * 112, w: 66, d: 18, y: 9, fade: 6 }, { x: 56, z: s * 44, w: 20, d: 11, y: 5, fade: 4 }, { x: 66, z: s * 53, w: 13, d: 10, y: BUILD, fade: 4 }]);
const way = (pts: V2[], w = 3.4, track = false) => [-1, 1].map((s) => ({ pts: pts.map(([x, z]): V2 => [x, z * s]), w, s: "gravel" as const, tint: 0xd8d0c4, shoulder: 4, track }));
const land: Land = ground({
  x: [-X, X], z: [-Z, Z], height, s: "grass", step: 2, beyond: 190, tint: 0xf4f0d8,
  pads,
  ways: [...way([[-8, 104], [-18, 100], [-20, 84], [-34, 80], [-50, 74], [-58, 60], [-58, 34]], 4), ...way([[14, 104], [18, 98], [18, 80], [15, 62], [10, 48], [9, 28]], 3.6), ...way([[36, 104], [40, 88], [44, 66], [46, 50], [44, 36], [48, 25], [57, 19]], 3.2, true)],
  patches: [
    { s: "mud", tint: 0xb0a898, where: (x, z) => 1 - smooth(-0.1, 0.9, height(x, z)) },
    { s: "gravel", tint: 0xb8b4ac, where: (x, z) => (height(x, z) < 1.4 ? smooth(0.42, 0.62, noise(x / 7 + 2, z / 7)) * (x < -36 || x > 40 ? 1 : 0.55) : 0) },
    { s: "meadow", where: (x, z) => 0.8 * smooth(0.45, 0.7, noise(x / 12, z / 12 + 4)) * smooth(2, 3, height(x, z)) },
    { s: "mossRock", tint: 0xd0d0c8, where: (x, z) => smooth(11, 7, Math.hypot(x - LIGHT, z)) },
  ],
});
/** The ground rises to meet the deck at both bridge abutments. */
const bridgeLand = ground({
  ...land.plan,
  pads: [...pads, ...[-1, 1].map((side) => ({
    x: BX, z: side * (BRIDGE_END + 2), w: BRIDGE_WIDTH, d: 4, y: ROAD - 0.06, fade: 2,
  }))],
});
const at = (x: number, z: number, up = 0): V3 => land.at(x, z, up);
/** How high a stair 1.3 wide is that comes down along +z from `top` at `x`,`z` and has its foot on the ground, however the ground climbs to meet it. */
const drop = (x: number, z: number, top: number) => { let h = 0; for (let i = 0; i < 30; i++) h = top - Math.min(...[-0.6, 0, 0.6].map((e) => land.y(x + e, z + h * 1.42))) + 0.04; return h; };

/** The highest thing you could be standing on that everything else stands on: the ground, or the quay, the shed floors behind it and the floors of the houses. */
const FLOORS = [[-34, 46, EDGE + 0.5, 27, QUAY], [-18, -8, 8.2, EDGE, QUAY + 0.02], [9.5, 19.5, 8.2, EDGE, QUAY + 0.02], ...[HALL, WHITE, ...MORE].map((h) => [h.x0, h.x1, h.z0, h.z1, h.y])] as [number, number, number, number, number][];
const footing = (x: number, z: number) => { let y = land.y(x, z); for (const [x0, x1, z0, z1, top] of FLOORS) if (top > y && x > x0 && x < x1 && z > z0 && z < z1) y = top; return y; };
/** A height `footing` stays under over each 2 m square. The ground is flat triangles between the corners of those, so it's never higher than the highest corner. */
function ceiling() {
  const W = X + 1, D = Z + 1, corner = new Float64Array(W * D), top = new Float64Array(W * D); for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) corner[j * W + i] = land.y(i * 2 - X, j * 2 - Z);
  for (let j = 0; j < Z; j++) for (let i = 0; i < X; i++) { const q = j * W + i, x = i * 2 - X, z = j * 2 - Z; let h = Math.max(corner[q]!, corner[q + 1]!, corner[q + W]!, corner[q + W + 1]!); for (const [x0, x1, z0, z1, y] of FLOORS) if (y > h && x + 2 > x0 && x < x1 && z + 2 > z0 && z < z1) h = y; top[q] = h; }
  return (x: number, z: number) => (x >= -X && x < X && z >= -Z && z < Z ? top[((z + Z) >> 1) * W + ((x + X) >> 1)]! : Infinity);
}

const RED: Style = { ...STYLES.cottage, wall: paint("siding", 0xb4402e), base: undefined, trim: paint("limewash", 0xf4f0e6), frame: 0xf4f0e6, inner: paint("woodLight", 0xe0c8a8), quoins: false, thick: 0.3, storey: 2.9, window: { ...STYLES.cottage.window, boxes: 0.1, every: 3.6 }, door: { ...STYLES.cottage.door, tint: 0xf0ece0 }, roof: { kind: "gable", m: paint("slate", 0xd8dce0), pitch: 0.62, over: 0.3 }, chimney: paint("oldBrick") };
const OCHRE: Style = { ...RED, wall: paint("siding", 0xd8a040), roof: { ...RED.roof, m: paint("meadow", 0xe0e8c0) } };

function half(k: Kit) {
  const st = plan.by(RED, OCHRE);
  finish(k, footing, ceiling(), () => { quay(k); const b = boathouses(k, st), v = village(k, st); racks(k); cliffs(k); east(k); home(k, st); fights(b, v); });
}

// ---------------------------------------------------------------- the quay
function quay(k: Kit) {
  const stone = paint("castle", 0xd8d4cc); k.slab(stone.surf, -34, 46, MUD - 0.6, QUAY - 0.18, EDGE, EDGE + 2.4, { bevel: 0, tint: stone.tint }); k.slab("blocks", -34, 46, QUAY - 0.5, QUAY, EDGE + 0.3, 27, { bevel: 0, tint: 0xd0ccc4, draw: { min: [0.035, 0, 0], max: [-0.035, 0, 0] } }); pare(k, () => { for (let x = -34; x < 46; x += 2) k.slab("limewash", x + 0.01, x + 1.99, QUAY - 0.24, QUAY + 0.02, EDGE - 0.08, EDGE + 0.5, { tint: 0xd8d4c8, bevel: 0.03 }); }, (x, _, z) => z > 0.3 || Math.abs(x) > 0.9);
  k.slab("mud", -34, 46, MUD - 0.3, MUD + 1.3, EDGE - 0.02, EDGE + 0.02, { solid: false, bevel: 0, tint: 0x6a7048 });
  // down to the mud, twice
  for (const [x, d] of [[-32.8, 1], [45, -1]] as const) { const y = MUD - 0.1; stairs(k, x + d * (QUAY - y) * 1.42, y, EDGE - 0.75, d > 0 ? "x-" : "x+", 1.4, QUAY - y, { m: paint("blocks", 0xc8c4bc) }); k.slab("blocks", Math.min(x, x - d * 1.4), Math.max(x, x - d * 1.4), y - 0.5, QUAY, EDGE - 1.5, EDGE + 0.4, { bevel: 0, tint: 0xc8c4bc }); }
  // what gets left about on a quay
  crates(k, [-3.6, QUAY, 21], 0.3); pallet(k, [2.6, QUAY, 25.4], 0.2, { n: 5 }); pallet(k, [-18, QUAY, 25.6], 0, { n: 3, load: "boxes" }); barrels(k, [12.6, QUAY, 25.8], 4, true); crate(k, [26.8, QUAY, 21.4], 1.1, 0.3); crate(k, [27.9, QUAY, 21.7], 0.9, 0.1); crate(k, [-24.6, QUAY, 21], 1.15, -0.2); barrels(k, [40.8, QUAY, 20.4], 5); van(k, [35.6, QUAY + 0.01, 24.4], Math.PI / 2 + 0.05, { tint: plan.by(0xe8e4da, 0x4a7a90), worn: 0.4 });
  for (const x of [-9, 7, 30]) lampPost(k, [x, QUAY, 26], Math.PI, { kind: "street", h: 5 }); for (const x of [-12, -4, 1, 7.6, 34, 40]) instead(k, () => { k.cyl("plating", x, QUAY, EDGE + 0.7, 0.16, 0.2, 0.42, 10, { solid: false, tint: 0x3a4044 }); k.cyl("plating", x, QUAY + 0.4, EDGE + 0.7, 0.24, 0.22, 0.09, 10, { solid: false, tint: 0x3a4044 }); }, (g) => { const l = luck([x, 0, 0], 70), p: V3 = [x, QUAY, EDGE + 0.7]; bollard(g, p, l); if (l.one(2)) coil(g, [x + 0.8, QUAY, EDGE + 1.1], l, 0.32); });
  // the gangway to the trawler, and a net hung out to mend
  ramp(k, [2, QUAY + 0.02, EDGE + 0.4], [2, BOAT.deck + MUD + 0.96, 3.55], 2, { rails: "wood", cleats: true, thick: 0.14 }); ramp(k, [2, BOAT.deck + MUD + 0.96, 3.6], [2, BOAT.deck + MUD + 0.02, 2.2], 2, { thick: 0.08 }); for (const z of [7, 11.4]) for (const e of [-1, 1]) k.cyl("bark", 2 + e * 0.85, MUD - 0.6, z, 0.12, 0.11, 3 + (11 - z) * 0.05, 7, { tint: 0x9a8a74 });
  for (const x of [-16, -12.4]) pole(k, paint("bark", 0xb0a08a), [x, QUAY - 0.1, 22.4], [x, QUAY + 2.3, 22.4], 0.07, true, 6); instead(k, () => k.drape([-16, QUAY + 2.2, 22.4], [-12.4, QUAY + 2.2, 22.4], [-12.4, QUAY + 0.5, 22.6], [-16, QUAY + 0.5, 22.6], 0.25, [0x3f8a7a]), (g) => { const l = luck([-14, 0, 22], 71), tint = plan.by(0x3f8a7a, 0xc8662a); net(g, [-15.95, QUAY + 2.2, 22.4], [-12.45, QUAY + 2.2, 22.4], [-12.6, QUAY + 0.35, 22.6], [-15.8, QUAY + 0.35, 22.6], l, { tint, sag: 0.24 }); heap(g, [-13.1, QUAY, 22.8], [0.62, 0.34, 0.45], l, tint); });
  // a ladder down to the mud, and the boot that somebody left there
  seen(k, (g) => { for (const e of [-0.22, 0.22]) stick(g, "plating", [8.9 + e, QUAY + 0.06, EDGE - 0.16], [8.9 + e, MUD - 0.1, EDGE - 0.16], 0.05, 0.06, 0x6a5a4c); for (let y = MUD + 0.15; y < QUAY; y += 0.32) stick(g, "plating", [8.68, y, EDGE - 0.16], [9.12, y, EDGE - 0.16], 0.035, 0.035, 0x7a6450); boot(g, at(-30.2, 13.4, -0.02), plan.by(0.6, 2.2), true); });
}

// ---------------------------------------------------------------- boathouses, on legs over the mud
const SHEDS = [[-30, -21, 0], [-18, -8, 1], [9.5, 19.5, 1], [22.5, 31.5, 0]] as const, S0 = 8, S1 = EDGE;
function boathouses(k: Kit, st: Style) {
  const out: Built[] = [], turf = paint("meadow", 0xe0e8c0), slate = paint("slate", 0xd8dce0), tin = paint("corrugated", plan.by(0xb87058, 0x8ab0a8)), tile = paint("terracotta", 0xe8c8b8);
  // the four of them are as long as each other and that's all: tarred boards under turf, siding under slate, a tin one, a tiled one
  const walls: Paint[] = plan.by([paint("wood", 0x5a5450), paint("siding", 0xb4402e), paint("corrugated", 0x8fb0b8), paint("siding", 0xd8d0c0)], [paint("siding", 0xd8a040), paint("wood", 0xa85a48), paint("siding", 0xe8e0d0), paint("corrugated", 0x6f94b0)]), roofs = plan.by([turf, slate, tin, tile], [tile, turf, slate, tin]);
  for (const [i, [x0, x1, real]] of SHEDS.entries()) {
    const s: Style = { ...st, wall: walls[i]!, roof: { ...st.roof, m: roofs[i]! }, window: { ...st.window, kind: (["casement", "sash", "factory", "lattice"] as const)[i]!, w: [1.1, 1, 1.7, 1.2][i]!, shutters: i === 3 ? [0x3f7a8a] : undefined } }, mx = (x0 + x1) / 2, top = QUAY + 2.9 + ((S1 - S0) / 2) * 0.62 + 0.16;
    if (real) out.push(building(k, { x0, x1, z0: S0, z1: S1, y: QUAY + 0.02, floors: 1, style: s, ridge: "x", doors: [["z+", i === 1 ? -14.5 : 13.5, 0, { w: 1.8 }], ["z-", i === 1 ? -11.5 : 16.5, 0, { w: 1.6 }], ["x-", 12.5]], windows: [["z-", i === 1 ? -15.5 : 12, 0], ["x+", 12.5, 0]], dress: ["empty"], blank: ["x-", "x+"] }));
    if (i === 1) netShed(k); else if (i === 2) { fishStore(k); spend(k, plan.by(152, 405)); } if (!real) mass(k, { x0, x1, z0: S0, z1: S1, y: QUAY, floors: 1, style: s, ridge: "x", faces: ["x-", "x+", "z-", "z+"], doors: [["z+", mx], ["z-", mx, 0, { w: 2.4, h: 2.4 }]] });
    // its legs, a deck on the water side with a stair down, and boards along the ridge to run on
    for (const x of [x0 + 0.5, mx, x1 - 0.5]) for (const z of [S0 + 0.4, 12.4]) { k.cyl("bark", x, MUD - 0.7, z, 0.19, 0.16, QUAY - MUD + 0.45, 8, { tint: 0x9a8a74 }); if (x < x1 - 1) beam(k, paint("bark", 0x8a7c68), [x, MUD + 0.3, z], [x + (x1 - x0) / 2 - 0.5, QUAY - 0.5, z], 0.1); }
    landing(k, x0 + 0.6, x1 - 0.6, QUAY, S0 - 2.2, S0, { kind: "wood", legs: MUD - 0.4 }); if (real) { const d = i === 1 ? 1 : -1, x = d > 0 ? x0 + 0.6 : x1 - 0.6; stairs(k, x - d * (QUAY - MUD) * 1.42, MUD - 0.05, S0 - 1.2, d > 0 ? "x+" : "x-", 1.4, QUAY - MUD + 0.05, { kind: "open", rails: [], m: paint("wood", 0xb0a08c) }); }
    k.slab("wood", x0 - 0.3, x1 + 0.3, top - 0.3, top + 0.12, 11.8, 13.2, { bevel: 0, tint: 0xb8a890 }); pare(k, () => { for (let x = x0; x < x1; x += 1) k.box("wood", x + 0.3, top + 0.115, 12.5, 0.08, 0.03, 1.4, { solid: false, bevel: 0, tint: 0x8a7c68 }); }, (_x, ny) => ny < -0.99); if (i !== 0 && i !== 2) takeoff(k, [x0 - 0.22, 11.9], [x0 - 0.22, 13.1], top + 0.12); if (i !== 1 && i !== 3) takeoff(k, [x1 + 0.22, 11.9], [x1 + 0.22, 13.1], top + 0.12);
    // something different on every roof, clear of the boards you run along
    const slope = (d: number) => top - 0.16 - d * 0.62, wall = walls[i]!, roof = roofs[i]!; if (i !== 2) chimneyPot(k, x1 - 1.8, top - 1.1, i === 3 ? 10 : 15); else for (const x of [x0 + 2.4, x1 - 2.4]) { k.cyl("zinc", x, top - 1.3, 14.6, 0.34, 0.34, 1.1, 10, { tint: 0xa8b0b0 }); k.cyl("zinc", x, top - 0.1, 14.6, 0.52, 0.04, 0.4, 10, { tint: 0xa8b0b0 }); }
    if (i === 0) { dormer(k, "z+", mx, S1 - 0.35, slope(4.15), { wall, roof, w: 2.6, h: 1.7, deep: 3.2, kind: "loft", tint: 0xa83a30 }); for (let j = 0; j < 26; j++) { const x = k.rand(x0, x1), d = k.rand(1, 4.3), e = j % 2 ? 1 : -1; if (roof === turf) clump(k, [x, slope(d) + 0.12, 12.5 + e * d], "grass", k.rand(0.3, 0.55), 0xe8e4b0); } }
    if (i === 1) { dormer(k, "z-", mx, S0 + 0.5, slope(4), { wall, roof, w: 2.6, h: 1.6, deep: 3, kind: "loft", tint: 0x3a5a58 }); dormer(k, "z+", x0 + 2.4, 15.4, slope(2.9) - 0.2, { wall, roof, w: 1.8, h: 1.1, deep: 2 }); }
    if (i === 3) { dormer(k, "z+", x0 + 2.6, 15.6, slope(3.1) - 0.2, { wall, roof, w: 1.9, h: 1.2, deep: 2.2 }); dormer(k, "z+", x1 - 2.6, 15.6, slope(3.1) - 0.2, { wall, roof, w: 1.9, h: 1.2, deep: 2.2 }); }
  }
  // up onto the roofs: at the far end by a store of floats, in the middle by the hoist
  for (const [x, d] of [[33.3, 1], [-6.2, 1]] as const) { landing(k, x - 1.6, x + 1.7, QUAY + 2.3, 10.4, 15, { kind: "wood", legs: MUD - 0.4 }); if (d) stairs(k, x + 0.8, QUAY + 0.02, 15 + 2.3 * 1.42, "z-", 1.5, 2.28, { kind: "open", rails: [1, -1], rail: "wood", m: paint("wood", 0xb8a890) }); }
  instead(k, () => { for (let i = 0; i < 12; i++) k.dome(["cloth", "paint"][i % 2] as "paint", 32.4 + (i % 4) * 0.42, QUAY + 0.2 + Math.floor(i / 4) * 0.34, 17.6 + (i % 3) * 0.3, 0.2, 1, [0xe8782a, 0xf0c83a, 0xd8402c][i % 3]!, false); }, (g) => floats(g, [32.35, QUAY + 0.02, 18.1], luck([32, 0, 18], 72)));
  signboard({ k, side: "z+", at: S1 }, plan.by("FISH", "NETS"), -11, QUAY + 2.3, 0.44, { board: paint("wood", 0xf0ece0), ink: 0x24303a });
  skiff(k, [-3.6, MUD + 0.35, 13.6], 0.5); skiff(k, at(21, 4.6, 0.1), 1.9, { over: false }); fishingBoat(k, at(33, 4.4, 0.7), Math.PI / 2 + 0.12, { tint: plan.by(0x2f6f5a, 0xa83a30) }); fishingBoat(k, at(-26, 3.6, 0.62), Math.PI / 2 - 0.3, { tint: plan.by(0x2f5f8f, 0xe0dcd0) });
  jetty(k, [21, QUAY, EDGE + 0.2], [21, QUAY, 7], { w: 1.7, deep: 3 });
  for (let i = 0; i < 46; i++) { const x = k.rand(-50, 48), z = k.rand(2, 16); if (Math.abs(x - 2) < 18 && z < 5) continue; if (i % 3) weed(k, at(x, z), k.rand(0.5, 1.1)); else stones(k, land, x, z, 1.2, 4, "mossRock"); }
  return out;
}
/** Throws the kit's dice and looks away. These rooms used to be furnished by them, and every tree and boulder built afterwards stands where the next throw put it, which is where the bots and the sight lines expect it. */
const spend = (k: Kit, n: number) => { for (let i = 0; i < n; i++) k.rand(); };
const FLOOR = QUAY + 0.02;
/** Where boats and nets get mended: one upside down with half her new paint on, a bench, and a net that's going to take all winter. */
function netShed(k: Kit) {
  boatOnTrestles(k, -10.6, FLOOR, 15.65, Math.PI / 2, plan.by(0x3f7f9a, 0xc8502c)); item(k, "bench", -9.5, FLOOR, S0 + 0.32); unseen(k, () => k.box("cloth", -16.5, FLOOR, 15.5, 1.7, 0.5, 1.4, { bevel: 0 }));
  seen(k, (g) => { const l = luck([-16, 0, 15], 73), wall = -17.68; heap(g, [-16.5, FLOOR, 15.5], [1.05, 0.62, 0.85], l); net(g, [wall + 0.06, FLOOR + 2.4, 10.2], [wall + 0.06, FLOOR + 2.4, 8.45], [wall + 0.1, FLOOR + 0.7, 8.5], [wall + 0.1, FLOOR + 0.7, 10.1], l, { sag: 0.12, cell: 0.36, corks: 4 }); coil(g, [-16.9, FLOOR, 9], l, 0.34); coil(g, [-16.2, FLOOR, 8.9], l, 0.28, 2, 0x4a7a9a); for (let i = 0; i < 2; i++) oilskin(g, [-8.31, FLOOR + 1.75, 10 + i * 0.75], -Math.PI / 2, l, i ? undefined : FLOOR); floats(g, [-13.4, FLOOR, 8.85], l, [5, 1], 0.17); });
}
/** Where the catch waits for the lorry: boxes, brine and a shelf of odds and ends. */
function fishStore(k: Kit) {
  item(k, "shelves", 14.2, FLOOR, S0 + 0.32); boxStacks(k, 17.4, FLOOR, S1 - 0.6, Math.PI, [4, 2]); tub(k, 10.55, FLOOR, 15.9, Math.PI / 2); tub(k, 10.55, FLOOR, 9.3, Math.PI / 2, false); bales(k, 18.75, FLOOR, 9.4, Math.PI / 2);
  seen(k, (g) => { const l = luck([14, 0, 12], 74), wall = 19.18; net(g, [wall - 0.06, FLOOR + 2.4, 14.2], [wall - 0.06, FLOOR + 2.4, 16.5], [wall - 0.1, FLOOR + 0.8, 16.4], [wall - 0.1, FLOOR + 0.8, 14.3], l, { sag: 0.12, cell: 0.36, corks: 4 }); coil(g, [18.7, FLOOR, 14.9], l, 0.33); coil(g, [18.8, FLOOR, 15.6], l, 0.27, 2, 0xd8702a); });
}
/** Inside the cod hall: two tables to split fish on, brine, ice, and last year's catch baled up to go. It all keeps to the walls and the strip between the doors. */
function codHall(k: Kit) {
  const y = HALL.y; for (const z of [32.7, 39.9]) splittingTable(k, -6.5, y, z, Math.PI / 2); tub(k, 3.05, y, 41, Math.PI / 2); tub(k, 1.8, y, 41.1, 0, false); boxStacks(k, 3.4, y, 33.4, -Math.PI / 2, [5, 3]); boxStacks(k, -13.38, y, 31.7, Math.PI / 2, [3, 5]); bales(k, 2.6, y, 30.8, 0); bales(k, -12.7, y, 41.2, 0);
  seen(k, (g) => {
    const l = luck([-6, 0, 36], 75); for (const z of [33, 39]) scale(g, [-6.5, y + 3.32, z], Math.PI / 2); for (let i = 0; i < 2; i++) oilskin(g, [-7.05 + i * 0.72, y + 1.8, HALL.z0 + 0.31], 0, l, i ? y : undefined);
    // what's fetching what this week
    const x = HALL.x1 - 0.31, z = 40.45; g.box("wood", x - 0.02, y + 1.15, z, 0.05, 1.1, 1.3, { solid: false, bevel: 0, tint: 0x8a6c4a }); g.box("slate", x - 0.045, y + 1.2, z, 0.02, 1, 1.2, { solid: false, bevel: 0, tint: 0x5a6468 }); for (const [i, t] of plan.by(["COD 12", "LING 9", "KING 0"], ["COD 15", "HAKE 8", "PAWN 1"]).entries()) painted(g, t, [x - 0.06, y + 1.93 - i * 0.29, z], -Math.PI / 2, 0.17, 0xf0ece0, l);
  });
}
const chimneyPot = (k: Kit, x: number, y: number, z: number) => { k.box("oldBrick", x, y, z, 0.6, 2, 0.6, { bevel: 0.02 }); k.box("limewash", x, y + 2, z, 0.74, 0.1, 0.74, { tint: 0xd8d4cc, bevel: 0.02 }); k.cyl("rubber", x, y + 2.1, z, 0.13, 0.11, 0.3, 8, { solid: false, tint: 0xb86a50 }); };

// ---------------------------------------------------------------- houses across the street
function village(k: Kit, st: Style): Built[] {
  const hall = building(k, { ...HALL, floors: 1, style: { ...st, storey: 4.6, wall: paint("siding", plan.by(0xe8e2d4, 0xa83a2c)), window: { ...RED.window, every: 4.4, h: 1.6 }, roof: { kind: "gable", m: paint("corrugated", 0xb8c4c4), pitch: 0.5, over: 0.4, open: true }, inner: paint("siding", 0xd8d0c0) }, ridge: "x",
    doors: [["z-", -9.5, 0, { w: 2.8, h: 2.9 }], ["z+", -3.5, 0, { w: 2.8, h: 2.9 }], ["x+", 36.5, 0, { w: 2, h: 2.6 }], ["x-", 36.5]], windows: [["z-", -1.5], ["z+", -10.5]], dress: ["empty"], clear: [[-11.5, -7.5, 30, 42], [-5.5, -1.5, 30, 42]] });
  codHall(k); spend(k, plan.by(267, 262)); signboard({ k, side: "z-", at: HALL.z0 }, plan.by("COD HALL", "NORTH HALL"), -9.5, HALL.y + 3.6, 0.6, { board: paint("wood", 0x24303a) }); for (const x of [-12.4, -6]) wallLamp({ k, side: "z-", at: HALL.z0 }, x, HALL.y + 2.9);
  for (const z of [33, 39]) { for (const x of [-13, -5]) beam(k, paint("wood", 0xa08c70), [x, HALL.y + 3.4, z], [x + 7.6, HALL.y + 3.4, z], 0.1); for (let i = 0; i < 26; i++) { const Z = z + k.rand(-0.05, 0.05), yaw = k.rand(-0.4, 0.4), tint = k.pick([0xe8d8b0, 0xd8c498, 0xf0e4c4]); instead(k, () => k.box("cloth", -13 + i * 0.62, HALL.y + 2.62, Z, 0.2, 0.76, 0.02, { solid: false, bevel: 0, yaw, tint }), (g) => { for (const e of [-1, 1]) cod(g, -13 + i * 0.62 + e * 0.13, HALL.y + 3.36, Z + e * 0.07, Math.PI / 2 + yaw, 1.05 * e, tint); }); } }
  leanTo(k, "x-", 38, 41.4, HALL.x0, HALL.y, { wall: paint("wood", 0x9a8a78), roof: paint("corrugated", 0xb87860), deep: 2.4 }); for (const x of [-9, -1]) belfry(k, x, 36, HALL.y + 7.1, { w: 1.1, h: 1.5, wall: paint("siding", 0xe8e2d4), roof: paint("corrugated", 0xb8c4c4), cap: "cap" });
  const mx = 20, house = building(k, { ...WHITE, floors: 2, style: { ...st, inner: paint("siding", plan.by(0xc4d0c4, 0xe0d4bc)), window: { ...st.window, kind: "sash", w: 1, h: 1.45, sill: 0.8, every: 2.9, shutters: [plan.by(0x3f7a8a, 0xf0ece0)] }, quoins: false, roof: { ...st.roof, m: plan.by(paint("slate", 0xb8c0c8), paint("terracotta", 0xe8c8b8)) }, wall: paint("siding", plan.by(0xe8e4d8, 0x6f94a4)), trim: paint("limewash", plan.by(0x8ab0b8, 0xf4f0e6)) }, ridge: "x", doors: [["z-", 17.5], ["z+", 22.5]], windows: [["z-", mx + 1.5, 1], ["z+", 18, 1]], balconies: [["z-", 17.8, 1]], stairs: [{ side: "x+", from: 37.6, toward: "-" }], dress: ["home", "bedroom"], clear: [[15.8, 19.6, 30, 33]], chimneys: [[17.4, 36]] });
  oriel(k, "x-", 34.6, WHITE.x0, WHITE.y + 3.1, { wall: paint("siding", plan.by(0xe8e4d8, 0x6f94a4)), roof: paint("zinc", 0x9ab0a8), w: 3, h: 2.1, kind: "sash" }); dormer(k, "z+", 18.2, 37.9, WHITE.y + 5.8 + 0.85, { wall: paint("siding", 0xe8e4d8), roof: paint("slate", 0xb8c0c8), w: 1.9, h: 1.2, deep: 2.2 });
  // the café on the corner, with its hipped roof, and the net loft, which is thin, tall and black
  const [cafe, nets] = MORE, cw = paint("limewash", plan.by(0xf0c070, 0xe89a80)); mass(k, { ...cafe, floors: 2, style: { ...st, storey: 3.1, wall: cw, upper: paint("siding", plan.by(0xf4ecd8, 0xf0dcc8)), base: { ...paint("rubble", 0xe0dcd4), high: 0.8 }, window: { ...st.window, kind: "shop", w: 1.9, h: 1.6, sill: 0.7, every: 3.2, boxes: 0.5 }, crown: "cornice", roof: { kind: "hip", m: paint("terracotta", plan.by(0xe8c8b8, 0xb8a8a0)), pitch: 0.62, over: 0.5 } }, faces: ["x-", "x+", "z-", "z+"], doors: [["z-", 35]], chimneys: [[37, 37]] });
  oriel(k, "z-", 37, cafe.z0, cafe.y + 3.2, { wall: paint("siding", 0xf4ecd8), roof: paint("zinc", 0x9ab0a8), w: 2.8, h: 2.2, deep: 1.2 }); for (const e of [-1, 1]) k.drape([35 + e * 2.9 - 1.1, cafe.y + 2.75, cafe.z0], [35 + e * 2.9 + 1.1, cafe.y + 2.75, cafe.z0], [35 + e * 2.9 + 1.1, cafe.y + 2.15, cafe.z0 - 1.3], [35 + e * 2.9 - 1.1, cafe.y + 2.15, cafe.z0 - 1.3], 0.03, [0xf4f0e6, plan.by(0xc8402c, 0x3f7a9a)], 6); signboard({ k, side: "x-", at: cafe.x0 }, plan.by("COFFEE", "WAFFLES"), 35, cafe.y + 3, 0.5, { board: paint("wood", 0x24303a) }); k.prop("wooden_picnic_table", 30, at(30, 28.6)[1], 28.8, 0.1);
  mass(k, { ...nets, floors: 3, style: { ...st, storey: 2.6, wall: paint("wood", plan.by(0x5a5450, 0x9a4436)), window: { ...st.window, kind: "lattice", w: 0.9, h: 1, every: 3.8, boxes: 0 }, roof: { ...st.roof, m: plan.by(paint("corrugated", 0xb87058), paint("slate", 0xd8dce0)), pitch: 0.95 } }, ridge: "z", faces: ["x-", "x+", "z-", "z+"], doors: [["z-", -25], ["z-", -25, 1, { w: 1.6, h: 1.9 }], ["z-", -25, 2, { w: 1.6, h: 1.9 }]] }); leanTo(k, "x+", 32.4, 37.4, nets.x1, nets.y, { wall: paint("wood", 0x8a7c70), roof: paint("corrugated", 0x9ab0a8), deep: 2.2, tint: 0x3a5a58 });
  { const y = nets.y + 8.9, z = nets.z0; beam(k, paint("wood", 0xa08c70), [-25, y, z + 0.3], [-25, y, z - 1.7], 0.2); k.cable([-25, y - 0.1, z - 1.5], [-25, nets.y + 3.1, z - 1.5], 0, 0.025); instead(k, () => k.box("cloth", -25, nets.y + 2.1, z - 1.5, 0.9, 1, 0.9, { solid: false, bevel: 0.1, tint: 0x3f8a7a }), (g) => { const p: V3 = [-25, nets.y + 2, z - 1.5], r: V3 = [0.42, 0.3, 0.4]; bale(g, p, r, 0.25, luck(p, 76)); sling(g, p, r, [-25, nets.y + 3.1, z - 1.5]); }); }
  for (const s of [[11, 30.4, 13.4, 30.4], [26, 30.6, 29.6, 30.6]] as const) fence(k, land, [[s[0], s[1]], [s[2], s[3]]], { kind: "picket", tint: 0xf4f0e6 }); bench(k, at(28, 32.4), Math.PI); bench(k, at(-18, 30.6), Math.PI); item(k, "barrels", 6.2, land.y(6.2, 33), 33, Math.PI / 2);
  for (const [x, z] of [[27.4, 36.2], [-19.4, 33], [12.6, 36.6]] as const) bush(k, at(x, z), { r: 0.9, cell: "birch" });
  // washing between the houses
  pole(k, paint("bark", 0xb0a08a), at(26, 41), at(26, 41, 2.4), 0.06, true, 6); pole(k, paint("bark", 0xb0a08a), at(30.6, 41.4), at(30.6, 41.4, 2.4), 0.06, true, 6); { const a = at(26, 41, 2.3), b = at(30.6, 41.4, 2.3); k.cable(a, b, 0.12); for (const [t, c] of [[0.1, 0xf4f0e6], [0.38, 0x3f7a9a], [0.66, 0xc8503c]] as const) k.drape([a[0] + t * 4.6, a[1] - 0.05, a[2]], [a[0] + (t + 0.24) * 4.6, a[1] - 0.05, a[2]], [a[0] + (t + 0.24) * 4.6, a[1] - 1.1, a[2] + 0.1], [a[0] + t * 4.6, a[1] - 1.1, a[2] + 0.1], 0.06, [c]); }
  return [hall, house];
}

// ---------------------------------------------------------------- the racks
function racks(k: Kit) {
  for (const [x, z, long, yaw] of [[-13, 50, 20.8, 0.06], [-3, 49, 23.4, 0], [5.6, 51, 20.8, -0.05], [24, 50, 20.8, 0.08], [32.5, 52, 18.2, 0]] as const) rack(k, x, z, long, yaw, land.y, { full: 0.86 });
  rack(k, -9, 80, 18.2, Math.PI / 2, land.y, { full: 0.8 });
  // a ladder's worth of steps onto the nearest, and what the work leaves behind
  { const z = 73.53, top = land.y(-3, 73.6) + 3.15, h = drop(-3, z, top); stairs(k, -3, top - h, z + h * 1.42, "z-", 1.1, h, { kind: "open", rails: [1, -1], rail: "wood", m: paint("wood", 0xb0a08c) }); }
  tractor(k, at(13.4, 57, 0.02), 0.5, { tint: 0xb43a32, worn: 0.4 }); pallet(k, at(-8.2, 60), 0.2, { n: 7 }); pallet(k, at(0.8, 66), -0.1, { n: 6 }); crates(k, at(28.4, 62), 0.6); crate(k, at(-17.6, 57), 1.1, 0.4); crate(k, at(-17.4, 58.2), 0.9, 0.1); barrels(k, at(20, 72), 5, true); pallet(k, at(10.4, 71), 0.4, { n: 6 });
  stoneWall(k, land, [[-22, 46], [-15, 45.4], [-8, 46]], { h: 1 }); stoneWall(k, land, [[18, 45.6], [29, 46], [38, 47.6]], { h: 1 }); stoneWall(k, land, [[-23, 62], [-24, 70], [-22, 77]], { h: 1 }); 
  for (const [x, z, r, h] of [[-20, 53, 1.6, 1.8], [15.4, 66, 1.3, 1.4], [38.6, 60, 1.8, 2.2], [27.6, 74, 1.4, 1.5]] as const) boulder(k, at(x, z), r, h, { s: "mossRock" });
  tufts(k, land, [-34, 46], [44, 88], 380, { cell: "grass", tint: 0xe8e4b0 }); tufts(k, land, [-34, 46], [44, 100], 90, { cell: "flower", size: 0.8 });
}

// ---------------------------------------------------------------- the bridge's end, and the cliff under it
function cliffs(k: Kit) {
  for (const [x, z, r, h] of [[-46, 18, 2.2, 3], [-52, 15.4, 1.6, 2], [-64, 17, 2.4, 3.4], [-70, 13.6, 1.8, 2.2], [-41, 8.6, 1.5, 1.7], [-49, 5, 1.7, 2], [-66, 5.4, 1.9, 2.4]] as const) boulder(k, at(x, z), r, h, { s: "mossRock" }); for (const [x, z] of [[-44, 12], [-60, 9], [-72, 7]] as const) stones(k, land, x, z, 4, 16, "greyRock");
  for (const e of [-1, 1]) stoneWall(k, land, [[BX + e * 3.4, 32.5], [BX + e * 3.6, 38], [BX + e * 5, 43]], { h: 1 }); lampPost(k, at(BX + 4.4, 41), -Math.PI / 2, { kind: "street", h: 5 }); van(k, at(-50.4, 50, 0.02), 2.2, { tint: 0x5a7a4a, worn: 0.5, camper: true }); bench(k, at(-64, 36), Math.PI); stoneWall(k, land, [[-72, 48], [-66, 49], [-63, 53]], { h: 1 }); boulder(k, at(-47, 38), 1.5, 1.9, { s: "mossRock" }); boulder(k, at(-68, 60), 2, 2.4, { s: "mossRock" });
  // the short way up: a goat path with a rope, from the end of the quay to the bridge
  scatter(k, land, [-76, -26], [46, 122], 66, 4.8, (p, i) => pine(k, p, { scots: i % 3 === 0, h: k.rand(6, 11) }), (x, z) => !(x > -56 && z < 56) && !(x < -46 && x > -56 && z < 60)); tufts(k, land, [-77, -30], [30, 90], 300, { cell: "grass", tint: 0xe8e4b0 });
  // the outfield: a store on stone feet, boats that won't float again, and what the sheep have left
  { const x = -39, z = 57, y = land.sit(x, z, 3) + 0.75; for (const e of [-1, 1]) for (const g of [-1, 1]) k.box("greyRock", x + e * 1.8, y - 1.9, z + g * 1.8, 0.6, 1.9, 0.6, { bevel: 0.05 }); mass(k, { x0: x - 2.2, x1: x + 2.2, z0: z - 2.2, z1: z + 2.2, y, floors: 1, style: { ...STYLES.cottage, base: undefined, quoins: false, thick: 0.2, storey: 1.9, wall: paint("wood", plan.by(0x6a5a50, 0xa85a48)), trim: paint("wood", 0xb09070), door: { ...STYLES.cottage.door, w: 1.1, h: 1.6, tint: 0xd8a040 }, roof: { kind: "gable", m: paint("meadow", 0xe0e8c0), pitch: 0.6, over: 0.5 } }, ridge: "x", faces: ["x-", "x+", "z-", "z+"], blank: ["x-", "x+", "z-", "z+"], doors: [["z-", x]] }); for (let i = 0; i < 3; i++) k.box("greyRock", x, y - 0.32 - i * 0.3, z - 2.6 - i * 0.35, 1.3, 0.3, 0.42, { bevel: 0.04 }); }
  skiff(k, at(-31, 52, 0.55), 0.7, { over: true }); skiff(k, at(-44.6, 65, 0.55), 1.1, { over: true }); fence(k, land, [[-46, 46], [-37, 47.6], [-29, 45.6]], { kind: "rail", worn: 0.7 }); fence(k, land, [[-33, 66], [-32, 73], [-28, 76]], { kind: "rail", worn: 0.6 }); boulder(k, at(-45, 52.4), 1.6, 2, { s: "mossRock" }); boulder(k, at(-34.6, 62.8), 1.3, 1.5, { s: "mossRock" }); pallet(k, at(-28.4, 62), 0.5, { n: 6 }); bush(k, at(-36, 42), { r: 1, cell: "birch" });
  poles(k, land, [[-24, 86], [-22, 60], [-31, 44], [-17.6, 28]], { h: 7 });
}

// ---------------------------------------------------------------- the point, its oil tanks, and the breakwater
function east(k: Kit) {
  for (const [x, z] of [[51, 44], [60, 44]] as const) { const y = 5; tank(k, x, y, z, { r: 3.4, high: 4.6, legs: 0, steel: true, tint: plan.by(0xe8e4dc, 0xd8dcd8) }); } landing(k, 54.2, 56.8, 9.6, 42.6, 45.4, { kind: "steel", rails: ["z0"] }); { const h = drop(55.5, 45.4, 9.6); stairs(k, 55.5, 9.6 - h, 45.4 + h * 1.42, "z-", 1.3, h, { kind: "iron", rails: [1, -1] }); } stoneWall(k, land, [[46.4, 37.6], [56, 37], [65, 38]], { h: 1, s: "blocks" }); crates(k, [66.6, land.y(66.6, 44), 44], 1); barrels(k, at(47, 47.6), 6);
  // the breakwater: a wall you can run, with a gap the sea made in it
  const T = 3.1, block = (z0: number, z1: number) => { k.slab("blocks", LIGHT - 1.6, LIGHT + 1.6, MUD - 0.6, T, z0, z1, { bevel: 0.06, tint: 0xc8c4bc }); for (let z = z0 + 0.8; z < z1; z += 2) for (const e of [-1, 1]) boulder(k, [LIGHT + e * k.rand(2.2, 2.9), MUD - 0.2, z], k.rand(0.8, 1.15), k.rand(0.8, 1.5), { s: "greyRock" }); };
  block(13.4, 21); block(4.6, 10.6); takeoff(k, [LIGHT - 1.4, 13.5], [LIGHT + 1.4, 13.5], T); takeoff(k, [LIGHT - 1.4, 10.5], [LIGHT + 1.4, 10.5], T); k.slab("limewash", LIGHT + 1.1, LIGHT + 1.6, T, T + 0.9, 15, 20, { tint: 0xd8d4cc }); k.slab("limewash", LIGHT + 1.1, LIGHT + 1.6, T, T + 0.9, 5.6, 9.4, { tint: 0xd8d4cc });
  for (const [x, z, r, h] of [[47, 9, 1.7, 1.9], [51.4, 13, 1.2, 1.3], [68, 12, 2, 2.4], [72, 19, 1.8, 2.2], [65, 22, 1.4, 1.7], [44, 4, 1.4, 1.5]] as const) boulder(k, at(x, z), r, h, { s: "mossRock" }); for (const [x, z, r, h] of [[50, 27, 1.5, 1.8], [64, 30, 1.7, 2.1], [70, 38, 2, 2.6], [57, 56, 1.8, 2.2], [68, 60, 2.2, 2.8], [50, 64, 1.4, 1.6], [60, 74, 2, 2.3]] as const) boulder(k, at(x, z), r, h, { s: "mossRock" });
  fence(k, land, [[40, 54], [40.6, 64], [38, 74]], { kind: "rail" }); fence(k, land, [[52, 68], [62, 66.6], [70, 69]], { kind: "rail" }); halfHouse(k, 61, 49.5, BUILD + 0.08, plan.by(0x3f7a9a, 0xb4402e));
  tufts(k, land, [44, 77], [26, 100], 330, { cell: "grass", tint: 0xe8e4b0 }); scatter(k, land, [44, 77], [78, 122], 26, 6, (p) => pine(k, p, { scots: true, h: k.rand(5, 9) }));
}

// ---------------------------------------------------------------- the top of the village, where everybody starts
function home(k: Kit, st: Style) {
  const [, , school, church] = MORE; mass(k, { ...school, floors: 1, style: { ...st, wall: paint("siding", plan.by(0xe8e4d8, 0xa83a2c)), storey: 3.4 }, ridge: "x", faces: ["x-", "x+", "z-", "z+"], doors: [["z-", 0], ["z+", -4]], chimneys: [[-9, 93]] });
  dormer(k, "z+", -4, 98.8, school.y, { wall: paint("siding", plan.by(0xe8e4d8, 0xa83a2c)), roof: st.roof.m, w: 2.8, h: 2.5, deep: 1.9, kind: "door", tint: plan.by(0x3f7a8a, 0xf0e8d8) }); belfry(k, 0, 92.5, school.y + 5.6, { w: 1.9, h: 2.4, wall: paint("siding", 0xf0ece4), roof: paint("zinc", 0x6aa890), cap: "spire" }); for (const x of [-9, 5, 9.4]) dormer(k, "z+", x, 95.4, school.y + 3.4 + 0.95, { wall: paint("siding", 0xf0ece4), roof: st.roof.m, w: 1.8, h: 1.1, deep: 2 });
  // a white church with a spire you can see from the water
  const w = paint("siding", 0xf0ece4); mass(k, { ...church, floors: 1, style: { ...st, wall: w, storey: 4.6, roof: { kind: "gable", m: paint("slate", 0xb8bcc4), pitch: 0.9, over: 0.3 }, arch: true, window: { ...RED.window, kind: "lattice", h: 2.6, w: 1.1, sill: 1.1, every: 3.3, boxes: 0 } }, ridge: "z", faces: ["x-", "x+", "z-", "z+"], doors: [["z+", 28]] });
  const y = church.y, tz = 80.4; k.box("siding", 28, y - 0.6, tz, 3.4, 8.1, 3.4, { tint: w.tint, bevel: 0.03 }); for (const e of [-1, 1]) for (const g of [-1, 1]) k.box("limewash", 28 + e * 1.55, y + 7.5, tz + g * 1.55, 0.3, 2.3, 0.3, { tint: 0xf4f0e6, bevel: 0 }); k.slab("limewash", 26, 30, y + 9.8, y + 10.05, tz - 2, tz + 2, { tint: 0xf4f0e6, bevel: 0.03 }); k.cyl("slate", 28, y + 10.05, tz, 2.3, 0.05, 6, 4, { yaw: Math.PI / 4, tint: 0xb8bcc4 }); for (const s of ["x-", "x+", "z-", "z+"] as const) rail(k, s[0] === "x" ? [28 + (s === "x+" ? 1.6 : -1.6), y + 7.5, tz - 1.6] : [26.4, y + 7.5, tz + (s === "z+" ? 1.6 : -1.6)], s[0] === "x" ? [28 + (s === "x+" ? 1.6 : -1.6), y + 7.5, tz + 1.6] : [29.6, y + 7.5, tz + (s === "z+" ? 1.6 : -1.6)], "wood", 0xf4f0e6, 0.9); k.dome("paint", 28, y + 8.7, tz, 0.45, 1.1, 0xc8a040, false);
  stoneWall(k, land, [[21, 80], [20.6, 88], [21, 99]], { h: 1 }); stoneWall(k, land, [[21, 80], [26, 78.4]], { h: 1 }); for (let i = 0; i < 9; i++) { const gx = 34.6 + (i % 3) * 1.7, gz = 84 + Math.floor(i / 3) * 3.2, g = at(gx, gz), roll = k.rand(-0.06, 0.06); grave(k, g, i, () => k.box("greyRock", g[0], g[1] - 0.2, g[2], 0.6, 1.1 + (i % 2) * 0.2, 0.14, { tint: 0xd8d8d0, bevel: 0.03, roll })); }
  van(k, [-19, 9.02, 107], 0.3, { tint: 0xd8a040, worn: 0.3 }); fishingBoat(k, [19.6, 9, 106], 0.4, { ashore: true, tint: plan.by(0xa83a30, 0x2f5f8f) }); crates(k, [-9, 9, 101.4], 0.2); barrels(k, [8, 9, 101], 4, true); pallet(k, [2, 9, 100.6], 0.1, { n: 4, load: "boxes" }); skiff(k, [5.2, 9.6, 103.4], Math.PI / 2, { over: true }); lampPost(k, [-13.8, 9, 101], 0, { kind: "street", h: 5 }); lampPost(k, [13.8, 9, 101], 0, { kind: "street", h: 5 });
  for (const x of [-30, 31]) fence(k, land, [[x, 103], [x * 1.04, 112], [x, 120]], { kind: "rail" }); scatter(k, land, [-74, 74], [100, 126], 44, 5, (p, i) => pine(k, p, { scots: i % 2 === 0, h: k.rand(6, 11) }), (x, z) => Math.abs(x) > 34 || z > 121); tufts(k, land, [-32, 32], [98, 124], 160, { cell: "grass", tint: 0xe8e4b0 });
}

// ---------------------------------------------------------------- the inlet
function middle(k: Kit) {
  bridgeLand.build(k); trawler(k, 2, MUD); highBridge(k, BX, ROAD, BRIDGE_END, -1.4, BRIDGE_WIDTH); lighthouse(k, LIGHT, 3.5, 0);
  k.slab("mossRock", LIGHT - 6, LIGHT - 2.6, 2.6, 3.52, -1.6, 1.6, { bevel: 0.05, tint: 0xd0d0c8 });
  // the bridge isn't empty: a van that stopped for the view and what the road men left
  for (const s of [-1, 1]) { crate(k, [BX - 1.7, ROAD, s * 10.6], 1.1, 0.2); crate(k, [BX + 1.6, ROAD, s * 22], 1.1, -0.2); crate(k, [BX + 1.5, ROAD, s * 20.8], 0.9, 0.3); instead(k, () => k.box("paint", BX + 1.5, ROAD, s * 5, 1.6, 0.95, 0.6, { tint: 0xd8402c, bevel: 0.04 }), (g) => barrier(g, [BX + 1.5, ROAD, s * 5])); } seen(k, (g) => bridgework(g, BX, ROAD, BRIDGE_END, BRIDGE_WIDTH)); van(k, [BX - 0.9, ROAD + 0.01, 0], 0.05, { tint: 0x3f7a9a, camper: true });
  // the water that stayed behind, and the sea past the light
  const sheet = (x0: number, x1: number, z: number, y: number) => { for (let x = x0; x < x1; x += 30) flat(k, "sea", [[x, y, z], [x + 30, y, z], [x + 30, y, -z], [x, y, -z]], 0xffffff, false); }; sheet(-90, 90, 27, WATER); sheet(90, 420, 60, WATER); sheet(-420, -90, 60, WATER);
  hemIn(k, [-X, X], [-Z, Z], 40, -8); horizon(k, "snowyMountains", { r: 250, y: -2 });
  for (let i = 0; i < 90; i++) { const a = k.rand(0, 6.28), q = k.rand(1.08, 1.6), x = Math.cos(a) * (X + 4) * q, z = Math.sin(a) * (Z + 4) * q; if ((Math.abs(x) < X + 3 && Math.abs(z) < Z + 3) || Math.abs(z) < 34) continue; pine(k, at(x, z), { h: k.rand(7, 13), far: true }); }
  for (const [x, z] of [[14.6, 1], [-16, -1.4], [-38, 0.6], [40, -0.8]] as const) stones(k, land, x, z, 2.4, 8, "mossRock"); boulder(k, at(-37, 0), 1.9, 2.2, { s: "mossRock" }); boulder(k, at(26, 0), 1.7, 1.9, { s: "mossRock" }); boulder(k, at(43.5, 0), 1.7, 2, { s: "mossRock" }); clump(k, at(27.4, 1.2), "reed", 0.5, 0x8a7a40);
  const D = BOAT.deck + MUD; plan.post([-9.6 + 2, BOAT.house + MUD, 0.9], [-9.8 + 2, BOAT.house + MUD, 0.2], { marksman: true }); for (const s of [-1, 1]) { plan.post([9.4, D, s * 1.4], [9.6, D, s * 2.7]); plan.post([-6.6, D, s * 0.6], [-8.5, D, s * 1.4]); plan.post([LIGHT - 0.4, 12.1, s * 3.9], [LIGHT - 2, 12.1, s * 3.5], { marksman: true }); plan.post([BX - 1.7, ROAD, s * 12], [BX - 0.4, ROAD, s * 11.4], { marksman: true }); plan.post([BX + 1.5, ROAD, s * 23.6], [BX + 0.4, ROAD, s * 21.6]); }
}

// ---------------------------------------------------------------- bots
function fights(b: Built[], v: Built[]) {
  const far = { marksman: true }, g = (cx: number, cz: number, px: number, pz: number, extra = {}) => plan.post(at(cx, cz), at(px, pz), extra), q = (cx: number, cz: number, px: number, pz: number, extra = {}) => plan.post([cx, QUAY, cz], [px, QUAY, pz], extra);
  for (const s of b) { plan.guard(s.windows.flat()); } for (const s of v) { plan.guard(s.windows.flat()); plan.guard(s.doors[0]!.slice(0, 1), { aside: 0.95 }); }
  q(-3.6, 22.6, -5.6, 21); q(26.8, 23, 25.4, 21.4); q(-24.6, 22.6, -23, 21.2); q(38, 22, 38.4, 19.6); q(6.6, 19, 4.6, 18.4); q(-20, 25, -19.6, 21);
  g(-13, 47.4, -16, 47.2, far); g(24, 47.6, 27, 47.4, far); g(13, 60.4, 10.6, 57); g(-20, 55.4, -17.8, 54); g(-8.4, 62, -7, 60.4); g(28, 64.4, 26.6, 61);
  g(-55, 44.6, -56, 38, far); g(-47, 40.4, -45, 37.6, far); g(-64.4, 50.6, -62.4, 47); g(54, 38.6, 52, 38.6, far); g(64, 32.4, 61.8, 29); g(50.4, 29, 48, 27); g(46.4, 11, 45, 8.6); { const y = BUILD + 2.98; plan.post([63.4, y, 51], [65.4, y, 50.6], far); } plan.post([55.5, 9.6, 44.9], [55.5, 9.6, 43.1], far); g(-49.5, 15.5, -49.5, 13.5); g(-49.6, 7.4, -47, 4);
}
const across = (l: V3[]): V3[] => [...l, ...l.map((p) => plan.twinOf(p)).reverse()], on = (x: number, z: number): V3 => at(x, z);
const stockfish: MapPlan = {
  ...lit("morning", 1.25, { saturation: 1.14 }),
  id: "stockfish", sound: { music: "dunes", bed: "freighter" },
  bounds: { min: [-X, -4, -Z], max: [X, 27, Z] },
  wide: { cell: 1, roof: 20, reach: 2.2, snipers: 4 }, uniform: { enemy: 0xe8782a, friend: 0x2f7fb8 },
  lanes: [
    across([on(-16, 104), on(-20, 84), on(-34, 80), on(-50, 74), on(-58, 58), on(-58, 38), [BX, ROAD, 28], [BX + 0.6, ROAD, 12], [BX + 1.4, ROAD, 2]]),
    across([on(15, 103), on(18, 80), on(15, 62), on(10, 48), on(9, 28), [6, QUAY, 21], [2, QUAY, 18.6], [2, BOAT.deck + MUD, 1.8]]),
    across([on(-16, 104), on(-28, 81), on(-29, 60), on(-34, 44), on(-19, 28), [-19.6, QUAY, 21], [-33, QUAY, 21], [-33.6, QUAY, 17], on(-28, 15.6), on(-22, 6), on(-19.6, 1)]),
    across([on(15, 103), on(18, 80), on(15, 62), on(10, 48), on(9, 28), [22, QUAY, 21], [43, QUAY, 21], [45.6, QUAY, 17], on(40, 15.6), on(36, 10), on(38, 2)]),
    across([on(-16, 104), on(-19, 80), on(-18, 48), on(-17, 28), [-6, QUAY, 21], [2, QUAY, 18.6], [2, BOAT.deck + MUD, 1.8]]),
    across([on(34, 104), on(40, 88), on(44, 66), on(46, 50), on(44, 36), on(52, 27), on(68, 22), on(66, 8), on(48, 2)]),
  ],
  spawns: plan.spawns([[-12, 9, 113], [-6, 9, 115], [0, 9, 113], [6, 9, 115], [12, 9, 113], [-18, 9, 115], [18, 9, 115], [0, 9, 117]]),
  posts: plan.posts, menu: { pos: [45, 11, 24], look: [-14, 3, 2] },
  ambience: [{ cue: "waves", at: [70, 0, 0], radius: 60, gain: 0.5 }, { cue: "creak", at: [0, 3, 0], radius: 24, gain: 0.6 }, { cue: "wind", at: [BX, 18, 0], radius: 50, gain: 0.45 }],
  build: (k) => plan.build(k, half, middle),
};
export default stockfish;
