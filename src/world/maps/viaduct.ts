import type { Kit, MapPlan } from "../kit";
import { building, gableRoof, mass, STYLES, type Built, type Style } from "../parts/buildings";
import { beam, paint, pole, prism, type V2, type V3 } from "../parts/forms";
import { instead, pare, seen, under } from "../parts/hand";
import { unseen } from "../shapes";
import { birch, broadleaf, bush, flowers, pine, reeds, tufts } from "../parts/green";
import { boulder, ground, hemIn, horizon, mix, scatter, smooth, stones, type Land } from "../parts/ground";
import { item } from "../parts/inside";
import { lowWall } from "../parts/masonry";
import { lit } from "../parts/moods";
import { place, Plan } from "../parts/plan";
import { tub } from "../parts/pool";
import { bridge, landing, stairs } from "../parts/ways";
import { coach, locomotive, skiff, tractor, track, wagon } from "../parts/vehicles";
import { bale, barrels, bench, crate, crates, fence, lampPost, level, poles, stall } from "../parts/yard";
import { DECK, dyke, GALLERY, STAIR, viaduct } from "./viaduct/bridge";
import { bufferFaces, churn, crumbs, fountain, heap, lining, log, luggage, picnic, planed, shallow, signalKit, smokebox, swapped } from "./viaduct/detail";
import { bagged, bin, flags, millstones, spurWheel, upright } from "./viaduct/rooms";
import { BRICK, STONEY, signs, village as town } from "./viaduct/village";

/*
 * A stone viaduct over a green valley, a train that stopped on it, a village on one side of the arches and a mill on the other.
 * The land and the viaduct are the same for both teams, mirrored across the river. The mill stands astride the water, so it's nobody's.
 * Ways over: the railway, the road through the village and its bridge, the mill, the woods at either edge, and the gallery through the piers, which has a hole in it over the river.
 */
const plan = new Plan("mirror"), EDGE = 98, END = 150, FARM = 11.2, BOTHY = 4.6, HALT = DECK - 0.04;
/** The valley: flat for forty metres each side of the river, then up to the railway in two folds, so nobody sees all of a slope at once. */
const fold = (a: number, at: number, high: number) => high * smooth(at - 16, at, a) * smooth(at + 10, at, a);
const height = (x: number, z: number) => { const a = Math.abs(z), up = smooth(40, 126, a), wave = Math.sin(x / 13 + a / 17) + Math.sin(x / 7.3 - a / 11) * 0.5; return DECK * up + wave * 0.75 * up * (1 - up) * 3 + (fold(a, 61 + 4 * Math.sin(x / 17), 4.6) + fold(a, 95 + 5 * Math.sin(x / 21 + 1), 4.4)) * smooth(6, 16, Math.abs(x)) + 5 * smooth(64, 100, Math.abs(x)) * smooth(6, 40, a) * (1 - up); };
const ROAD: V2[] = [[15, 143], [24, 124], [42, 106], [44, 86], [35, 66], [33, 44], [33, 8]], LANE: V2[] = [[-16, 143], [-34, 122], [-58, 102], [-62, 80], [-52, 56], [-42, 34], [-28, 12]], RIDE: V2[] = [[60, 140], [78, 112], [84, 80], [80, 44], [82, 6]], GLADE: V2[] = [[-58, 140], [-82, 108], [-84, 70], [-78, 36], [-80, 6]];
const both = (pts: V2[]): V2[][] => [pts, pts.map(([x, z]): V2 => [x, -z])];
const land: Land = ground({
  x: [-EDGE, EDGE], z: [-END, END], height, s: "grass", step: 3, rim: { h: 15, w: 30 }, beyond: 190,
  ways: [...both(ROAD).map((pts) => ({ pts, w: 4, s: "gravel" as const, tint: 0xf0e4d0, shoulder: 5 })), ...[LANE, RIDE, GLADE].flatMap(both).map((pts) => ({ pts, w: 2.8, s: "soil" as const, track: true, shoulder: 4 }))],
  rivers: [{ pts: [[-190, 0], [-60, 0], [0, 0], [60, 0], [190, 0]], w: 8, depth: 0.55, bank: 3, level: -1.1 }],
  pads: [1, -1].flatMap((s) => [{ x: 0, z: s * 137, w: 11, d: 40, y: HALT, fade: 6, s: "rubble" as const }, { x: 14, z: s * 131, w: 14, d: 14, y: HALT }, { x: -11, z: s * 130, w: 10, d: 12, y: HALT }, { x: 34, z: s * 23, w: 54, d: 24, y: 0, fade: 6, s: "cobble" as const }, { x: 0, z: s * 24, w: 24, d: 30, y: 0, s: "soil" as const }, { x: 58, z: s * 87, w: 18, d: 14, y: FARM, s: "soil" as const }, { x: -39, z: s * 67, w: 13, d: 11, y: BOTHY }]),
  patches: [{ s: "meadow", where: (x, z) => 0.9 * smooth(0.1, 0.7, Math.sin(x / 19 + Math.abs(z) / 23) * Math.sin(Math.abs(z) / 15 - x / 31)) }, { s: "needles", tint: 0xb8c89a, where: (x, z) => smooth(62, 74, Math.abs(x)) * smooth(9, 14, Math.abs(z)) * (0.25 + 0.55 * Math.abs(Math.sin(x / 9 + z / 13))) }],
});

/** A house with nothing in it that belongs to another century, and proper sacks. */
const kept = (k: Kit, make: () => Built): Built => { let b!: Built; bagged(k, () => swapped(k, () => (b = make()))); return b; };

interface Houses { inn: Built; forge: Built; farm: Built; box: Built; bothy: Built }
function half(k: Kit) { viaduct(k, land); const h = houses(k); village(k); slope(k); halt(k); yard(k); woods(k); fights(h); }

// ---------------------------------------------------------------- houses
function houses(k: Kit): Houses {
  const { inn, forge } = town(k, plan);
  const farm = kept(k, () => building(k, { x0: 52, x1: 64, z0: 82, z1: 92, y: FARM, floors: 1, style: { ...STYLES.barn, wall: plan.by(paint("wood", 0xe06a50), paint("wood", 0x8aa890)), storey: 4 }, ridge: "x", doors: [["z-", 57.5], ["x-", 86.5], ["z+", 59.5]], windows: [["z-", 54.4]], dress: ["barn"] }));
  const bothy = kept(k, () => building(k, { x0: -44, x1: -34, z0: 63, z1: 71, y: BOTHY, floors: 1, style: STONEY, ridge: "x", doors: [["z+", -38.5], ["x+", 66.5]], windows: [["z-", -41.5], ["z-", -37.5]], dress: ["home"], chimneys: [[-42.8, 67]], blank: ["x-"] }));
  const box = kept(k, () => building(k, { x0: -15.1, x1: -7, z0: 125, z1: 134, y: HALT, floors: 2, style: { ...BRICK, upper: paint("siding", 0xf0ece0), storey: 3.2, window: { ...BRICK.window, w: 1.6, every: 4 } }, ridge: "z", doors: [["x+", 130.5], ["z+", -10.5]], windows: [["z-", -9, 1], ["x+", 128, 1]], stairs: [{ side: "x-", from: 132.6, toward: "-" }], dress: ["store", "office"] }));
  mass(k, { x0: 9, x1: 19, z0: 126, z1: 134, y: HALT, floors: 1, style: { ...STONEY, trim: paint("wood", 0x4f7a68) }, ridge: "z", faces: ["x-", "z-", "x+"], doors: [["x-", 129.5]], chimneys: [[14, 133]] });
  seen(k, (g) => { flags(g, "wood", [-15, -7.03, 125.05, 133.97], HALT + 0.034, 0xc8a888, { cell: 2 }); });
  return { inn, forge, farm, box, bothy };
}
function village(k: Kit) {
  const g = level(0), wall = (line: V2[]) => dyke(k, g, line, 1);
  // the quay, the market under the arches, and everybody's gardens
  for (let x = 12; x < 62; x += 2) if (Math.abs(x + 1 - 33) > 3) { k.slab("blocks", x, x + 2, -2, 0.1, 7.2, 7.9, { bevel: 0.02, tint: x % 4 ? 0xd4d8e0 : 0xc8ccd6 }); } for (const [a, b] of [[14, 19], [22, 28], [38, 44], [49, 54]] as const) lowWall(k, [a, 8.1], [b, 8.1], 0.02, 0.95, paint("rubbleWall", 0xf0e4d4));
  for (const x of [15, 29.4, 51]) lampPost(k, [x, 0, 10.4], 0, { kind: "old" }); stall(k, [2.6, 0, 13], Math.PI, { wares: "fruit" }); stall(k, [-2.8, 0, 17.4], 0, { wares: "pots" }); stall(k, [2.2, 0, 34], Math.PI / 2, { wares: "cloth" }); crates(k, [-3, 0, 31], 0.4, 3); barrels(k, [-2.4, 0, 12], 4, true); bench(k, [47, 0, 10], Math.PI); barrels(k, [35.2, 0, 13], 3, true); swapped(k, () => item(k, "barrels", 21, 0, 13.9, Math.PI)); item(k, "crates", 50, 0, 20, 0);
  unseen(k, () => tub(k, "blocks", [33, 0, 27.6], [[1.7, 0], [1.7, 0.6], [1.38, 0.6], [1.36, 0.2], [0, 0.2]], 18, 0xd4d8e0)); k.cyl("river", 33, 0.5, 27.6, 1.37, 1.37, 0.03, 28, { solid: false, tint: 0xa0c0c0 }); k.box("blocks", 33, 0, 27.6, 0.6, 1.9, 0.6, { tint: 0xe8dcd0 }); k.cyl("limewash", 33, 1.9, 27.6, 0.4, 0.05, 0.4, 4, { tint: 0xe8dcc8, yaw: Math.PI / 4 }); seen(k, (g) => { fountain(g, 33, 0, 27.6); picnic(g, [9.4, land.y(9.4, 10.2) + 0.01, 10.2], 0.5); });
  wall([[12.6, 28], [12.6, 40.8], [16.5, 40.8]]); wall([[20.5, 40.8], [24, 40.8]]); wall([[23.4, 28], [29.6, 28]]); wall([[37, 27], [42, 27]]); wall([[57, 25], [57, 38], [46, 39.6]]); fence(k, g, [[62, 10], [62, 24]], { kind: "picket", h: 1 });
  for (const z of [30, 32.4, 34.8]) { k.slab("soil", 24.6, 29.4, -0.05, 0.2, z - 0.5, z + 0.5, { bevel: 0.05, tint: 0xd8c0a8 }); for (let x = 25; x < 29.4; x += 0.7) bush(k, [x, 0.18, z], { r: 0.3, h: 0.4, tint: 0xd0e0a0 }); } broadleaf(k, [25.4, 0, 38], { h: 7 }); broadleaf(k, [51, 0, 25.4], { h: 8 }); broadleaf(k, [15.4, 0, 26.4], { h: 8.5 }); flowers(k, land, 60, 28, 2);
  item(k, "hay", 10.9, 0, 34, -Math.PI / 2); crate(k, [8, 0, 14], 1, 0.3); crate(k, [8.9, 0, 14.5], 0.8, 0.7); tractor(k, plan.by([-9, 0, 26.6], [-9.4, 0, 28]), 0.4); wall([[-8, 33], [-8, 40]]); wall([[-15, 22], [-10.6, 22]]); bale(k, [-13, 0, 30.4], 0.6); bale(k, [-14.4, 0, 31.6], 1.2);
}

// ---------------------------------------------------------------- the hillside
function slope(k: Kit) {
  const wall = (line: V2[], o: { hedge?: number; worn?: number } = {}) => { dyke(k, land, line); if (o.hedge) line.slice(1).forEach((q, i) => { const p = line[i]!, n = Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.6); for (let j = 0; j < n; j++) if (k.rand() < o.hedge! + 0.25) bush(k, land.at(mix(p[0], q[0], j / n), mix(p[1], q[1], j / n) + 0.7), { r: k.rand(0.7, 1.2), far: true }); }); };
  wall([[10, 52], [28, 53]], { hedge: 0.5 }); wall([[38, 52], [56, 50], [70, 54]]); wall([[-10, 51], [-26, 49], [-44, 47]]); wall([[9, 68], [28, 71]]); wall([[42, 70], [60, 68], [76, 72]], { hedge: 0.5 }); wall([[-10, 74], [-29, 76]]); wall([[-54, 74], [-55, 64], [-48, 59]]); wall([[8, 90], [22, 92], [36, 88]]); wall([[-9, 94], [-30, 93], [-50, 97]], { hedge: 0.4 }); wall([[48, 98], [66, 101], [75, 98]]); wall([[9, 108], [26, 110]]); wall([[-10, 111], [-26, 109]]); wall([[50, 116], [66, 118]]); wall([[-42, 113], [-54, 116]]);
  // a fold for sheep nobody can find
  const fold = Array.from({ length: 10 }, (_, i): V2 => { const a = 0.9 + (i / 9) * 5.3; return [-21 + Math.cos(a) * 4, 62 + Math.sin(a) * 4]; }); wall(fold, { worn: 0 });
  for (const [x, z, a] of [[18, 60, 0.3], [23, 63.4, 1.1], [14, 80, 2], [27, 82, 0.6], [20, 100, 1.4], [33, 98.5, 0.2], [48, 60, 0.9], [62, 61, 2.3]] as const) bale(k, land.at(x, z, -0.05), a); for (const [x, z, r] of [[-16, 84, 1.6], [-28, 86, 1.1], [-46, 86, 1.7], [-17, 101, 1.4], [-38, 104, 1.2], [68, 78, 1.5], [54, 108, 1.3], [-30, 40.4, 1.1], [12, 118, 1.2]] as const) { boulder(k, land.at(x, z), r, r * 1.2, { s: "mossRock" }); stones(k, land, x, z, r * 1.9, 5); }
  // crags: something tall in the open, and the only thing out here that hides you from the train
  for (const [x, z, r, h] of [[-18, 47, 2.6, 4.4], [24, 78, 3, 4.8], [-40, 80, 3.2, 5], [52, 60, 2.8, 4.6], [-26, 104, 3, 4.6], [16, 63, 2.4, 4], [40, 112, 3, 4.6], [-52, 50, 2.6, 4.2], [-56, 91, 2.2, 3.6]] as const) { boulder(k, land.at(x, z, -0.3), r, h, { s: "mossRock" }); boulder(k, land.at(x + r * 0.9, z + r * 0.8), r * 0.45, r * 0.5, { s: "mossRock" }); }
  for (const [x, z, h] of [[30, 74, 9], [-12, 66, 8], [-32, 80, 10], [38, 94, 8], [-24, 98, 9], [68, 90, 10], [50, 74, 8], [-50, 106, 9], [32, 116, 9], [14, 95, 8], [-20, 118, 8]] as const) broadleaf(k, land.at(x, z), { h, tint: k.pick([0xffffff, 0xf0f8d0, 0xe0f0d0]) });
  crates(k, [50.4, FARM, 89], 0.2, 4); item(k, "hay", 51.9, FARM, 84.4, -Math.PI / 2); pare(k, () => wagon(k, land.at(66.4, 86), 0.1, { kind: "flat", long: 5 }), under); bench(k, [-39, BOTHY, 72], 0); swapped(k, () => item(k, "barrels", -44.4, BOTHY, 66, -Math.PI / 2));
  poles(k, land, [[11, 122], [12, 104], [12, 86], [12, 68], [11, 48]], { wires: 2 }); fence(k, land, [[36, 116], [33, 104], [29, 97]], { kind: "rail" }); fence(k, land, [[-62, 92], [-56, 84], [-54, 78]], { kind: "rail", worn: 0.5 });
  tufts(k, land, [-60, 72], [44, 118], 270, { cell: "grass", size: 0.9 }); tufts(k, land, [-60, 72], [44, 118], 60, { cell: "flower" });
}

// ---------------------------------------------------------------- the railway
function halt(k: Kit) {
  pare(k, () => { for (const x of [-2.1, 2.1]) track(k, [x, DECK + 0.13, 0], [x, DECK + 0.13, 147]); }, under);
  // on into the dark, for as far as anybody can see
  seen(k, (g) => { for (const x of [-2.1, 2.1]) { for (let z = 147.3; z < 151.3; z += 0.7) g.box("wood", x, DECK + 0.06, z, 2.5, 0.13, 0.24, { bevel: 0, tint: 0x8a7a6a }); for (const e of [-1, 1]) { g.box("plating", x + e * 0.72, DECK + 0.18, 149.2, 0.13, 0.03, 4.4, { bevel: 0, tint: 0x6a5548 }); g.box("plating", x + e * 0.72, DECK + 0.21, 149.2, 0.07, 0.08, 4.4, { bevel: 0, tint: 0xb8b4b0 }); } } lining(g, HALT, 149.7, 151.38); });
  // stopped short of the train: a truck of ballast, and what the gang left on the other line
  const Y = DECK + 0.16; pare(k, () => { wagon(k, [2.1, Y, 47], 0, { kind: "flat", long: 8, tint: 0x6a5a4a }); wagon(k, [-2.1, Y, 70], 0, { kind: "flat", long: 9 }); wagon(k, [2.1, Y, 92], 0, { kind: "flat", tint: plan.by(0x4a6a58, 0x8a3f30) }); }, under); crates(k, [1.9, Y + 1.24, 89], 1.7, 3); crate(k, [2.4, Y + 1.24, 94.6], 1.1, 0.2);
  seen(k, (g) => { for (const [x, z, L] of [[2.1, 47, 4], [-2.1, 70, 4.5], [2.1, 92, 5.5]] as const) for (const w of [1, -1] as const) place(g, { x, y: Y, z }, () => bufferFaces(g, (L + 0.45) * w, w)); });
  crates(k, [-1.6, Y, 109], 0.2, 3); barrels(k, [2.4, Y + 1.24, 48.4], 3); for (let i = 0; i < 10; i++) k.box("wood", 3.4 - (i % 5) * 0.27, DECK + 0.1 + Math.floor(i / 5) * 0.17, 21.4, 0.24, 0.16, 2.5, { tint: k.pick([0xa08c78, 0x8f7d6a]) }); crate(k, [2, Y, 31.6], 1, 0.2); crate(k, [-3.2, Y, 54], 0.95, 0.5); crate(k, [3.1, Y, 64.6], 1, 0.4); barrels(k, [3.2, Y, 76.6], 2, true); crate(k, [-3, Y, 84.6], 1.05, 0.1); crate(k, [1.2, Y, 77], 0.9, 0.6); for (let i = 0; i < 6; i++) { const r = i < 3 ? 0 : i < 5 ? 1 : 2, x = -4.16 + r * 0.065 + (i - [0, 3, 5][r]!) * 0.13, y = DECK + 0.14 + r * 0.112; pole(k, paint("plating", i % 2 ? 0xb08868 : 0xa07858), [x, y, 90 + (i % 3) * 0.12], [x, y, 97 - (i % 2) * 0.16], 0.063); } seen(k, (g) => { for (const z of [91, 93.6, 96]) g.box("wood", -4.02, DECK + 0.01, z, 0.52, 0.07, 0.09, { bevel: 0, tint: 0x8a7a6a }); });
  // signals, the platform, the tunnel
  for (const [x, z] of [[4.05, 72], [-4.05, 104]] as const) { k.cyl("enamel", x, DECK, z, 0.12, 0.09, 6, 10, { tint: 0xf0ece4 }); k.cyl("enamel", x, DECK + 6, z, 0.2, 0.01, 0.5, 8, { tint: 0xc83a2e }); k.box("paint", x - Math.sign(x) * 0.7, DECK + 5.1, z, 1.3, 0.3, 0.06, { tint: 0xc83a2e, solid: false }); k.box("paint", x - Math.sign(x) * 1.05, DECK + 5.1, z - 0.005, 0.18, 0.3, 0.075, { tint: 0xf4f0e8, solid: false }); seen(k, (g) => signalKit(g, x, DECK, z, -Math.sign(x))); }
  k.slab("blocks", 4.6, 8.6, HALT - 0.4, HALT + 0.75, 122, 141, { bevel: 0.03, tint: 0xd4d8e0 }); prism(k, paint("blocks", 0xd4d8e0), "x", 4.6, 8.6, [[122, HALT - 0.1], [122, HALT + 0.75], [119.4, HALT - 0.02]]); prism(k, paint("blocks", 0xd4d8e0), "x", 4.6, 8.6, [[141, HALT - 0.1], [141, HALT + 0.75], [143.6, HALT - 0.02]]); prism(k, paint("blocks", 0xd4d8e0), "z", 125, 136, [[8.5, HALT - 0.1], [8.5, HALT + 0.75], [9, HALT + 0.35], [9, HALT - 0.1]]); bench(k, [7.8, HALT + 0.75, 137], -Math.PI / 2); lampPost(k, [7.6, HALT + 0.75, 123.4], 0, { kind: "old" }); barrels(k, [7.6, HALT + 0.75, 139.6], 2);
  const portal = (a: number, b: number, lo: number, hi: number) => k.slab("blocks", a, b, lo, hi, 149 - 0.8, 149 + 0.8, { bevel: 0, tint: 0xd4d6de });
  portal(-16, -4.2, HALT - 1, HALT + 9);
  pare(k, () => portal(-4.2, 4.2, HALT - 1, HALT), (_x, y) => y > 0.99);
  portal(-4.2, 4.2, HALT + 6.6, HALT + 9);
  portal(4.2, 16, HALT - 1, HALT + 9);
  k.arch("blocks", "x", 149, 0, 8.4, HALT + 3.4, HALT + 6.62, 1.6, 0, 0xd4d6de); k.slab("limewash", -16, 16, HALT + 9, HALT + 9.4, 148, 150, { tint: 0xe8dcc8 }); k.slab("rubber", -4.6, 4.6, HALT, HALT + 7, 151.4, 151.6, { bevel: 0, tint: 0x202428 }); for (const s of [-1, 1]) k.slab("mossRock", s * 4.2, s * 4.6, HALT - 1, HALT + 7, 149.6, 151.6, { bevel: 0, tint: 0x505450, draw: s < 0 ? { max: [0.035, 0, 0] } : { min: [-0.035, 0, 0] } }); k.slab("rubber", -4.6, 4.6, HALT + 6.6, HALT + 7, 149.6, 151.6, { bevel: 0, tint: 0x202428 });
  // somewhere to get up behind
  lowWall(k, [12, 138], [22, 138], HALT, 1.1, paint("rubbleWall", 0xf0e4d4)); pare(k, () => { fence(k, land, [[24, 138], [40, 134]], { kind: "board", h: 1.8 }); fence(k, land, [[-20, 136], [-42, 132]], { kind: "board", h: 1.8 }); }, under); mass(k, { x0: 27, x1: 36, z0: 141, z1: 148, y: HALT - 0.6, floors: 1, style: "shed", faces: ["x-", "x+", "z-", "z+"] }); crates(k, [22, land.y(22, 145), 145], 0.4, 4); bale(k, land.at(-32, 141), 0.4); barrels(k, land.at(-14, 146), 3);
}

/** What a halt keeps: water for engines, coal, spare sleepers and the morning's milk. */
function yard(k: Kit) {
  const [x, z] = [-11, 116.6], y = land.y(x, z), T = HALT + 5.2, rust = paint("plating", plan.by(0x8a5a48, 0x5a7078)); for (const u of [-1.5, 1.5]) for (const v of [-1.5, 1.5]) k.box("wood", x + u, y - 0.4, z + v, 0.3, T - y + 0.4, 0.3, { tint: 0x9a7a5c }); for (const u of [-1.5, 1.5]) { beam(k, paint("wood", 0x9a7a5c), [x + u, y + 0.4, z - 1.5], [x + u, T - 0.4, z + 1.5], 0.12, 0.16); beam(k, paint("wood", 0x9a7a5c), [x - 1.5, y + 0.4, z + u], [x + 1.5, T - 0.4, z + u], 0.12, 0.16); }
  k.slab("wood", x - 2.2, x + 2.2, T, T + 0.2, z - 2.2, z + 2.2, { tint: 0xa88868 }); k.cyl(rust.surf, x, T + 0.2, z, 2.3, 2.3, 3.6, 20, { tint: rust.tint }); for (const q of [0.5, 1.9, 3.3]) k.cyl("enamel", x, T + 0.2 + q, z, 2.34, 2.34, 0.1, 20, { tint: 0x3a3f42, solid: false }); /* low enough to land on and walk up */ k.cyl("wood", x, T + 3.8, z, 2.6, 0.12, 2.1, 20, { tint: 0xa89888 }); pole(k, rust, [x + 2.2, T + 0.6, z], [-5.2, T + 0.6, z], 0.14, false, 10); k.cyl("rubber", -5.2, T - 1.6, z, 0.13, 0.16, 2.3, 10, { solid: false });
  const g = (u: number, v: number) => land.y(u, v) - 0.05; for (const u of [-28, -25, -22]) k.box("wood", u, g(u, 141), 141, 0.18, 1.35, 3, { tint: 0x9a7a5c }); k.box("wood", -25, g(-25, 142.5), 142.5, 6.2, 1.35, 0.18, { tint: 0x9a7a5c }); seen(k, (h) => { for (const [u, tint] of [[-26.5, 0x4a4a4e], [-23.5, 0x8a7458]] as const) { const at: V3 = [u, g(u, 141.3) + 0.02, 141.3]; heap(h, "soil", at, [1.32, 1.1, 1.15], tint, { seg: 15, rough: 0.26 }); crumbs(h, u < -25 ? "rubber" : "soil", [u, at[1] + 0.02, 140.2], 0.75, 8, 0.075, tint); } });
  for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) k.box("wood", 17 + (r % 2 ? 0 : (i - 2.5) * 0.42), HALT - 0.04 + r * 0.2, 145.6 + (r % 2 ? (i - 2.5) * 0.42 : 0), r % 2 ? 2.5 : 0.26, 0.19, r % 2 ? 0.26 : 2.5, { tint: i % 2 ? 0xa08c78 : 0x8f7d6a, bevel: 0 });
  for (let i = 0; i < 7; i++) { const u = 5.2 + (i % 4) * 0.5, v = 127 + Math.floor(i / 4) * 0.5; instead(k, () => { k.cyl("zinc", u, HALT + 0.75, v, 0.2, 0.2, 0.55, 12, { tint: 0xe0e4e6 }); k.cyl("zinc", u, HALT + 1.3, v, 0.2, 0.1, 0.16, 12, { tint: 0xe0e4e6, solid: false }); k.cyl("zinc", u, HALT + 1.46, v, 0.13, 0.13, 0.08, 12, { tint: 0xc8ccd0, solid: false }); }, (g) => churn(g, [u, HALT + 0.75, v])); }
  crates(k, [-17, land.y(-17, 144), 144.6], 0.9, 2); bench(k, [-6.4, HALT, 128], Math.PI / 2);
}

// ---------------------------------------------------------------- woods
function woods(k: Kit) {
  const x: V2 = [64, EDGE - 1]; for (const s of [-1, 1]) {
    scatter(k, land, s > 0 ? x : [-x[1], -x[0]], [13, 134], 44, 5, (p, i) => { if (i % 2) { if (s > 0 ? i % 5 < 3 : i % 5 === 1) pine(k, p, { h: k.rand(9, 13), far: true }); else broadleaf(k, p, { h: k.rand(8, 11), far: true }); return; } if (i % 5 === 4) birch(k, p); else if (s > 0 ? i % 5 < 3 : i % 5 === 1) pine(k, p, { h: k.rand(9, 14), scots: i % 2 === 0 }); else broadleaf(k, p, { tint: k.pick([0xffffff, 0xe8f0c8]) }); });
    scatter(k, land, s > 0 ? x : [-x[1], -x[0]], [12, 130], 14, 6, (p, i) => (i % 3 ? bush(k, p, { r: 1 }) : boulder(k, p, k.rand(0.8, 1.5), undefined, { s: "mossRock" })));
    scatter(k, land, s > 0 ? [EDGE + 4, EDGE + 34] : [-EDGE - 34, -EDGE - 4], [14, 160], 66, 5, (p) => (k.rand() < 0.6 ? pine(k, p, { far: true, h: 13 }) : broadleaf(k, p, { far: true, h: 11 })));
  } scatter(k, land, [-90, 90], [END + 6, END + 36], 60, 6, (p) => pine(k, p, { far: true, h: 13 }), (u) => Math.abs(u) > 12);
  // stacks of timber along both rides: the only hard cover in there besides trunks
  for (const [u, v, yaw] of [[76, 100, 1.2], [88, 62, 0.2], [74, 30, 1.4], [-76, 92, 1.7], [-90, 54, 0.1], [-72, 22, 1.5]] as const) { const p = land.at(u, v), c = Math.cos(yaw), s = Math.sin(yaw); for (let r = 0; r < 3; r++) for (let i = 0; i < 5 - r; i++) { const o = (i - (4 - r) / 2) * 0.5, y = p[1] + 0.2 + r * 0.42; const from: V3 = [u + o * c - s * 2.2, y, v - o * s - c * 2.2], to: V3 = [u + o * c + s * 2.2, y, v - o * s + c * 2.2]; instead(k, () => pole(k, paint("bark", 0xd8b898), from, to, 0.25, true, 8), (g) => log(g, from, to, 0.25)); } }
  tufts(k, land, [62, 96], [10, 130], 90, { cell: "fern", size: 0.9 }); tufts(k, land, [-96, -62], [10, 130], 90, { cell: "fern", size: 0.9 });
}

// ---------------------------------------------------------------- the river and what's on it
function middle(k: Kit) {
  signs(k, HALT);
  land.build(k); const Y = DECK + 0.16; locomotive(k, [-2.1, Y, 30.6], 0, { tint: 0x2f4a3c }); coach(k, [-2.1, Y, 12.6], 0, { tint: 0x7a2f34, seats: false }); pare(k, () => wagon(k, [-2.1, Y, -3], 0, { kind: "flat" }), under); wagon(k, [-2.1, Y, -15.4], 0, { kind: "box", tint: 0x5a4a3a }); pare(k, () => wagon(k, [-2.1, Y, -27.8], 0, { kind: "tank" }), under); seen(k, (g) => { place(g, { x: -2.1, y: Y, z: 30.6 }, () => smokebox(g)); place(g, { x: -2.1, y: Y, z: 12.6 }, () => luggage(g)); for (const [z, L] of [[-3, 5.5], [-15.4, 5.5], [-27.8, 5.5], [12.6, 9]] as const) for (const w of [1, -1] as const) place(g, { x: -2.1, y: Y, z }, () => bufferFaces(g, (L + 0.45) * w, w)); });
  // the bridge in the village, planks in the woods, stones below the weir
  bridge(k, [33, 0.03, 8.4], [33, 0.03, -8.4], { kind: "stone", w: 4.4, bed: -1.7, m: paint("blocks", 0xdcdfe4) }); for (const x of [82, -80]) { const e = land.y(x, 7); bridge(k, [x, e + 0.04, 7], [x, e + 0.04, -7], { kind: "plank", w: 2.4, bed: -1.7 }); }
  for (const z of [-4.6, 0, 4.6]) { boulder(k, [-52, -1.7, z], 1.35, 1.7); for (const e of [-1, 1]) if (z || e) k.box("limewash", -52, -1, z, 0.01, 0.01, 0.01, { solid: false, bevel: 0 }); } for (let z = -4.4; z <= 4.4; z += 1.1) k.box("greyRock", -44 + Math.sin(z) * 0.3, -1.9, z, 1.6, 1.0, 1.15, { yaw: z, tint: 0xf0ece4 }); mill(k);
  skiff(k, [14, -1.12, 1.9], 1.4); skiff(k, [46, -1.12, -1.8], 1.8); landing(k, 44, 48, 0.02, 5, 7.4, { kind: "wood", legs: -1.7 }); landing(k, 18, 22, 0.02, -7.4, -5, { kind: "wood", legs: -1.7 }); for (const s of [-1, 1]) { reeds(k, land, [[-19, s * 4.6], [10, s * 4.6]], 46, 0.5); reeds(k, land, [[-76, s * 4.6], [-56, s * 4.6]], 30, 0.5); reeds(k, land, [[62, s * 4.6], [78, s * 4.6]], 24, 0.5); reeds(k, land, [[86, s * 4.6], [95, s * 4.6]], 12, 0.5); }
  horizon(k, "hills", { r: 250, y: 6, high: 1.1 }); hemIn(k, [-EDGE, EDGE], [-END + 0.6, END - 0.6], 42, -8);
}
/** Stands astride the river, so the water runs in under one wall and out under the other. */
function mill(k: Kit) {
  const st: Style = { ...STONEY, wall: paint("rubbleWall", 0xe8e8ec), upper: paint("siding", 0xf4ece0), quoins: false, storey: 3.7, thick: 0.5, roof: { kind: "gable", m: paint("roof", 0xf0dcd0), pitch: 0.7, over: 0.35 } }, [x0, x1, z0, z1, y] = [-35, -21, -9, 9, 0.2];
  const b = kept(k, () => building(k, { x0, x1, z0, z1, y, floors: 3, style: st, ridge: "z", blank: ["x-", "z-", "z+"], doors: [["z+", -28, 0, { w: 2 }], ["z-", -28, 0, { w: 2 }], ["x-", 0, 0, { w: 2 }], ["x+", 6, 1], ["x+", -6, 1]], windows: [["x+", 3.4, 2], ["x+", -3.4, 2], ["z+", -26, 2], ["z-", -30, 2], ["z+", -24.5, 1], ["z-", -24.5, 1]], stairs: [{ side: "x-", from: 7.7, toward: "-", floors: [0, 1] }, { side: "x-", from: -7.7, toward: "+", floors: [1, 2] }], dress: ["store", "store", "store"] }));
  for (const s of [-1, 1]) { k.slab("blocks", x0, x1, -2, y - 0.02, s * 5, s * 9, { bevel: 0, tint: 0xc8ccd6 }); prism(k, paint("blocks", 0xd4d8e0), "x", -30, -26, [[s * 9, -0.2], [s * 9, y], [s * 9.9, 0], [s * 9.9, -0.2]]); }
  // galleries out toward the viaduct, one each way, and the wheel between them
  for (const s of [-1, 1] as const) { landing(k, x1, x1 + 2.4, y + 3.7, Math.min(s * 4.6, s * 8.6), Math.max(s * 4.6, s * 8.6), { kind: "wood", rails: ["x1", s > 0 ? "z0" : "z1"], legs: 0 }); stairs(k, x1 + 1.2, 0, s * (8.6 + 5.6), s > 0 ? "z-" : "z+", 1.7, y + 3.7, { kind: "open", hideStringerEnd: true, run: 5.6, rails: [-1, 1], rail: "wood", m: paint("woodLight", 0xd0b090) }); }
  const c: V3 = [x1 + 1.5, 1.9, 0], R = 3.7, wet = paint("wood", 0x8a7058), rim = (r: number, i: number, x: number): V3 => { const a = (i / 18) * Math.PI * 2 + 0.1; return [c[0] + x, c[1] + Math.sin(a) * r, c[2] + Math.cos(a) * r]; };
  for (const x of [-0.75, 0.75]) for (let i = 0; i < 18; i++) { beam(k, wet, rim(R, i, x), rim(R, i + 1, x), 0.12, 0.3); beam(k, wet, rim(R - 0.7, i, x), rim(R - 0.7, i + 1, x), 0.1, 0.16); if (i % 3 === 0) beam(k, wet, [c[0] + x, c[1], c[2]], rim(R, i, x), 0.14, 0.18); } for (let i = 0; i < 18; i++) { const p = rim(R - 0.32, i, 0), a = (i / 18) * Math.PI * 2 + 0.1; k.box("wood", p[0], p[1] - 0.4, p[2], 1.45, 0.8, 0.07, { pitch: Math.PI / 2 - a + 1.3, tint: 0x9a8068, bevel: 0 }); } pole(k, paint("wood", 0x6a5444), [x1 - 0.2, c[1], 0], [x1 + 2.7, c[1], 0], 0.24, true, 10); k.box("blocks", x1 + 2.7, -2, 0, 0.7, 4.3, 1.1, { tint: 0xc8ccd6 });
  // what the wheel drives: a shaft up through the middle, stones on the floor above, bins at the top
  const oak = paint("wood", 0xa88868), H = 3.7; pole(k, oak, [-28, y, 0], [-28, y + H * 3 - 0.3, 0], 0.26, true, 10); instead(k, () => { k.box("wood", -28, y, 0, 2.6, 1.05, 3.6, { tint: 0x9a7a5c }); k.cyl("wood", -28, y + 1.7, 0, 1.25, 1.25, 0.24, 20, { tint: 0xb89870 }); for (let i = 0; i < 20; i++) { const a = (i / 20) * 6.2832; k.box("woodLight", -28 + Math.cos(a) * 1.3, y + 1.62, Math.sin(a) * 1.3, 0.12, 0.4, 0.12, { yaw: -a, solid: false, bevel: 0 }); } }, (g) => spurWheel(g, -28, y, 0));
  for (const s of [-1, 1]) { instead(k, () => { k.cyl("blocks", -28, y + H, s * 3.4, 0.95, 0.95, 0.5, 18, { tint: 0xdcdcd8 }); k.cyl("blocks", -28, y + H + 0.5, s * 3.4, 0.88, 0.88, 0.34, 18, { tint: 0xc8c8c4 }); k.cyl("woodLight", -28, y + H + 0.84, s * 3.4, 0.2, 0.7, 0.7, 4, { tint: 0xe0c8a0, yaw: Math.PI / 4 }); }, (g) => millstones(g, -28, y + H, s * 3.4, s)); instead(k, () => { k.slab("woodLight", -27, -24.6, y + H * 2, y + H * 2 + 1.05, s * 1.2, s * 5, { tint: 0xd8c0a0 }); k.slab("cloth", -26.9, -24.7, y + H * 2 + 0.96, y + H * 2 + 1.07, s * 1.35, s * 4.85, { tint: 0xe8d8a8, solid: false, bevel: 0 }); }, (g) => bin(g, [-27, -24.6, Math.min(s * 1.2, s * 5), Math.max(s * 1.2, s * 5)], y + H * 2, 1.05, s > 0 ? 0xe8c888 : 0xd8b070)); bagged(k, () => { for (const [dx, dy, dz] of [[0, 0, 0], [0.02, 0, 0.56], [-0.02, 0, 1.12], [0.04, 0.33, 0.3], [-0.03, 0.33, 0.86]] as const) k.sack("cloth", -23.3 + dx, y + dy, s * (2.6 + dz), 0.86, 0.36, 0.54, dx * 3, 0xc8b48c); item(k, "sacks", -22.4, y, s * 4, -Math.PI / 2); }); seen(k, (g) => { upright(g, [-24.2, y, s * 3.1], 0xc8b48c); upright(g, [-24.1, y, s * 3.65], 0xd8c8a4, 0xe8c888); }); }
  // the hoist hangs out over the road at each end, under a roof of its own
  for (const s of [-1, 1]) { const [a, b] = s > 0 ? [9, 11.2] : [-11.2, -9]; k.slab("siding", -29.4, -26.6, y + 9.4, y + 12, a, b, { bevel: 0, tint: 0xf4ece0 }); gableRoof(k, { x0: -29.4, x1: -26.6, z0: a, z1: b, y: y + 12, m: paint("roof", 0xf0dcd0), wall: paint("siding", 0xf4ece0), ridge: "z", pitch: 0.7, over: 0.3 }); for (const e of [-1.2, 1.2]) beam(k, paint("wood", 0x9a7a5c), [-28 + e, y + 7.6, s * 9], [-28 + e, y + 9.4, s * 10.9], 0.18, 0.2); }
  // sacks go up by the hoist
  for (const s of [-1, 1]) { beam(k, paint("wood", 0x9a7a5c), [-28, y + 9.3, s * 9], [-28, y + 9.3, s * 11], 0.18, 0.24); k.cable([-28, y + 9.2, s * 10.7], [-28, 3.4, s * 10.7], 0, 0.02); k.sack("cloth", -28, 2.7, s * 10.7, 0.5, 0.8, 0.5, 0, 0xc8b48c); } barrels(k, [-32.6, 0, 11.4], 3, true); barrels(k, [-23.6, 0, -11.6], 3, true); const dry = paint("rubbleWall", 0xf0e4d4); lowWall(k, [-36.6, 10.6], [-36.6, 15], 0, 1.05, dry); lowWall(k, [-36.6, -10.6], [-36.6, -15], 0, 1.05, dry);
  plan.guard(b.windows[2]!.slice(0, 4), { marksman: true }); plan.guard(b.windows[1]!); for (const s of [-1, 1]) { plan.post([x1 + 1.4, y + 3.7, s * 7.6], [x1 + 1.9, y + 3.7, s * 5.6]); plan.post([-30.6, y, s * 7], [-28.6, y, s * 7.4]); }
}

// ---------------------------------------------------------------- bots
function fights(h: Houses) {
    // the village is where it gets close
  plan.row(0, {}, [24.6, 27, 23, 26.4], [36.4, 24.8, 36.2, 26.8], [46, 27.6, 43, 27.6], [23.4, 38, 23.8, 35.4], [52, 13.4, 49.6, 12.6]); plan.post([28, 3.1, 13.2], [25, 3.1, 13]);
  const far = { marksman: true }, down = (list: [number, number, number, number][], extra = {}) => { for (const [a, b, c, d] of list) plan.post(land.at(a, b), land.at(c, d), extra); };
  plan.guard(h.inn.windows[1]!.slice(0, 2)); plan.guard(h.forge.windows[1]!.slice(0, 1)); plan.guard(h.box.windows[1]!, far); plan.guard(h.bothy.windows[0]!); plan.guard(h.farm.windows[0]!, far);
  plan.row(DECK + 0.13, far, [2.4, 53, 0.4, 52], [2.4, 99.6, 0.4, 98.6], [-2.4, 76.2, -0.4, 75.2]); plan.row(DECK + 0.13, {}, [3.2, 66.2, 1.8, 63.6], [-3.2, 55.4, -1.8, 54.6], [-3, 86.2, -1.5, 85.2], [2, 32.8, 0.9, 32.2], [3.6, 77, 1.9, 75.6], [-2.4, 116.2, -0.4, 115.2]); plan.row(GALLERY, {}, [0.6, 24, 0, 18], [-0.6, 60, 0, 55]);
  plan.row(0, {}, [16.4, 9.6, 20.2, 9.4], [41, 9.6, 45.6, 9.4], [6.4, 15.4, 6.6, 12.6], [31.4, 30, 30.8, 27.8], [-12.6, 23.6, -9.8, 23]);
  down([[20, 55, 29.4, 54.4], [55, 53, 57, 51.6], [-20, 52, -27.6, 50], [-26, 78, -30.4, 76.6], [24, 73, 29.4, 71.8], [68, 71.5, 77.6, 73], [-46, 88.8, -43.4, 87.4], [-56, 94.4, -52.8, 92.6], [-75.6, 94, -72.6, 93]]); down([[20, 94, 23, 93.4], [-34, 96, -31, 94.6], [87.4, 65, 85.4, 60], [-88.6, 58, -86, 52], [75, 33.4, 78, 30], [-73, 25, -76, 21.6]], far);
}

const at = (x: number, z: number): V3 => land.at(x, z), up = (x: number, z: number): V3 => [x, DECK + 0.13, z], across = (l: V3[]): V3[] => [...l, ...l.map((p) => plan.twinOf(p)).reverse()], from = (pts: V2[]) => pts.map(([x, z]) => at(x, z));
const mood = lit("morning", 1.25, { exposure: 0.7, fogDensity: 0.0022, fogHeight: 9, haze: 0.0011, saturation: 1.12 });
const map: MapPlan = {
  ...mood, id: "viaduct", sound: { music: "quarry", bed: "dunes" },
  bounds: { min: [-EDGE, -4, -END], max: [EDGE, 41, END] }, wide: { cell: 1, roof: 25, reach: 2.2 }, uniform: { enemy: 0x9a3a2c, friend: 0x3f6f98 },
  lanes: plan.lanes(
    across([at(4, 146), up(0.2, 121), up(0.2, 100), up(3.4, 82), up(3.3, 70), up(0.2, 58), up(0.2, 40), up(1.6, 20), up(1.6, 4)]), across([...from(ROAD.slice(0, 6)), at(33, 34), at(30.4, 25.6), at(32.6, 20), at(33, 9.4)]), across([...from(LANE.slice(0, 6)), at(-28, 14), [-28, 0.2, 7]]), across(from(RIDE)), across(from(GLADE)),
    across([at(-8, 100), at(-7, 94), at(-1, 92.4), [0, GALLERY, 80], [0, GALLERY, 44], [0, GALLERY, 29.2], [4, GALLERY, 29.2], [7.8, 0, STAIR.z0 + 1], at(8, 12), at(20, 10), at(31, 11), at(33, 9.4)]),
  ),
  spawns: plan.spawns([at(10, 145), at(15, 142), at(20, 141.4), at(-9, 141), at(-15, 139), at(-20, 143), at(24, 143), at(-28, 145)]),
  posts: plan.posts, menu: { pos: [40, 17, 47], look: [-8, 11, -6] },
  ambience: [{ cue: "fountain", at: [-19, 0, 0], radius: 26, gain: 0.7 }, { cue: "creak", at: [-20, 2, 0], radius: 20, gain: 0.5 }, { cue: "wind", at: [0, 22, 60], radius: 60, gain: 0.6 }, { cue: "wind", at: [0, 22, -60], radius: 60, gain: 0.6 }],
  build: (k) => { planed(() => plan.build(k, half, middle)); shallow(k, "rubber"); },
};
export default map;
