/** What stands on the plain at each end: a crusher house and its bins for one side, the workshops for the other. Same shapes, so it's fair; different work, so you know where you are. */
import type { Kit } from "../../kit";
import { building, STYLES, type Built, type Style } from "../../parts/buildings";
import { beam, IRON, paint, pole, type V2, type V3 } from "../../parts/forms";
import { item, signboard } from "../../parts/inside";
import { skin } from "../../parts/mesh";
import type { Plan } from "../../parts/plan";
import { pipes, silo, tank } from "../../parts/steel";
import { boxTruck, dumpTruck, excavator } from "../../parts/vehicles";
import { placed } from "../../parts/mesh";
import { barrels, barriers, crates, fence, lampPost, pallet } from "../../parts/yard";
import { catwalk, landing, rail, stairs } from "../../parts/ways";
import { dusty, haulTruck, oldTyre, redrawn, siteCabin, sketch, wireFence } from "./gear";
import { land } from "./land";
import { luck } from "../../parts/hand";
import { tubes } from "../../parts/lamps";
import { notice } from "../../parts/street";
import { chainHoist, crusher, engine, glazed, hats, pitModel, rack, steady } from "./rooms";
import { bin, machineBox } from "./works";

const F = 4.2, ROOF = F * 2, HEAD = 7;
const OCHRE: Style = { ...STYLES.factory, storey: F, wall: paint("corrugated", 0xffc878), base: { ...paint("concrete", 0xc0b8ac), high: 0.9 }, inner: paint("corrugated", 0xd8ccb4), trim: paint("zinc", 0xc8bca8), frame: 0x5a3f30, door: { ...STYLES.factory.door, tint: 0xa8583a } };
const COOL: Style = { ...STYLES.factory, storey: F, wall: paint("corrugated", 0xc0e8f4), base: { ...paint("oldBrick", 0xe0d0c4), high: 0.9 }, inner: paint("corrugated", 0xdce4e4), trim: paint("zinc", 0xe0e4e4), frame: 0xe8ece8, door: { ...STYLES.factory.door, tint: 0x2f6f80 } };

/** A site cabin: a painted box with a window, big enough to hide behind and to stand on. */
export function cabin(k: Kit, x: number, z: number, yaw: number, tint: number, y = land.sit(x, z, 1.5)) {
  placed(k, [x, y, z], yaw, () => redrawn(k, () => { k.box("corrugated", 0, 0.15, 0, 6, 2.6, 2.5, { tint, bevel: 0.03 }); k.box("zinc", 0, 2.75, 0, 6.2, 0.12, 2.7, { tint: 0xd8dcdc, bevel: 0.02 }); for (const u of [-2.4, 2.4]) k.box("concrete", u, -0.3, 0, 0.5, 0.45, 2.3, { bevel: 0, tint: 0xb8b0a4 }); for (const s of [-1, 1]) { k.box("pane", -1.2, 1.15, s * 1.26, 1.5, 0.95, 0.03, { solid: false, bevel: 0 }); for (const [a, b, w, h] of [[-1.2, 1.07, 1.7, 0.08], [-1.2, 2.1, 1.7, 0.08], [-2.02, 1.07, 0.08, 1.1], [-0.38, 1.07, 0.08, 1.1]] as const) k.box("enamel", a, b, s * 1.27, w, h, 0.06, { solid: false, bevel: 0 }); } k.box("enamel", 1.6, 0.2, 1.27, 0.95, 2.1, 0.05, { solid: false, bevel: 0.01, tint: 0xf0ece0 }); }, (g) => siteCabin(g, tint)));
}
/** A haul truck, wheels taller than you. */
export const hauler = (k: Kit, x: number, z: number, yaw: number, tint = 0xe0a020, y = land.sit(x, z, 3)) => placed(k, [x, y, z], yaw, () => redrawn(k, () => dumpTruck(k, [0, 0, 0], 0, { tint, worn: 0.4 }), (g) => dusty(g, 1.7, () => haulTruck(g, tint))), { scale: 2 });
/** Tyres off the trucks, stacked on their sides. */
export function tyres(k: Kit, x: number, z: number, n = 3) {
  const y = land.sit(x, z, 1), r = 1.25, at: V3[] = [];
  redrawn(k, () => { for (let i = 0; i < n; i++) { const p: V3 = [x + k.rand(-0.08, 0.08), y + i * 0.62, z + k.rand(-0.08, 0.08)]; at.push(p); k.cyl("tyre", ...p, r, r, 0.6, 20, { tint: 0xb8b0a8 }); k.cyl("rubber", x, y + i * 0.62 + 0.6, z, r * 0.52, r * 0.52, 0.012, 16, { solid: false, tint: 0x4a4644 }); } }, (g) => at.forEach((p, i) => oldTyre(g, p, r - 0.05, 0.62, luck(p, 72), i === n - 1)));
}

/** The crusher in one hall and an engine off a truck in the other, benches and lockers through the wall, and upstairs the model everybody leans on. */
function inside(k: Kit, plan: Plan, { y: [y0, y1] }: Built) {
  const a = y0! + 0.012, b = y1!;
  placed(k, [-7.6, a, 107.7], 0, () => redrawn(k, () => k.box("shipPaint", 0, 0, 0, 4, 2.2, 1.9, { bevel: 0, tint: plan.by(0xc88830, 0x3a6a8a) }), (g) => (plan.side > 0 ? crusher(g, 0xe0962c) : engine(g, 0x4a86a8))));
  item(k, "shelves", -0.09, a, 109.6, -Math.PI / 2); item(k, "crates", -12.6, a, 108.4, Math.PI / 2);
  item(k, "bench", 1.1, a, 103.42); item(k, "machine", 4.7, a, 103.42); item(k, "lockers", 0.1, a, 109.2, Math.PI / 2); item(k, "shelves", 0.1, a, 111.2, Math.PI / 2); item(k, "barrels", 5.7, a, 113.58, Math.PI); item(k, "toolcart", 0.8, a, 113.5, Math.PI);
  placed(k, [-1.5, b, 108.2], 0, () => redrawn(k, () => k.box("wood", 0, 0, 0, 3.2, 1, 2.1, { bevel: 0 }), pitModel));
  item(k, "desk", 0.9, b, 113.58, Math.PI); item(k, "desk", 4.6, b, 113.58, Math.PI); item(k, "shelves", 2.8, b, 113.58, Math.PI); item(k, "cabinet", -1, b, 113.58, Math.PI); item(k, "lockers", 5.75, b, 103.42);
  sketch(k, (g) => { chainHoist(g, -12.4, -0.2, y1! - 0.36, 107.7, -7.1); const f = { k: g, side: "z+" as const, at: 103.42 }, l = luck([0, b, 103], 73); hats(f, 0.3, b + 1.65, 3); notice(g, l, [0.3, b + 2.15, 103.44], 0, "HATS ON HEADS", 1.1, 0xe8b030); notice(g, l, [-5.5, a + 1.7, 103.44], 0, plan.by("STAND BACK", "BANG GENTLY"), 1, 0xe8b030); });
}

export function plant(k: Kit, plan: Plan): Built {
  const st = plan.by(OCHRE, COOL), g = (x: number, z: number, up = 0): V3 => land.at(x, z, up);
  k.slab("concrete", -38, 12, -0.5, 0.04, 99, 120, { bevel: 0, tint: 0xd0c4b0 }); for (const x of [-26, -12, 2]) k.slab("rubber", x - 0.04, x + 0.04, 0.03, 0.048, 99, 120, { solid: false, bevel: 0, tint: 0x8a8278 });
  const hall = steady(k, plan.by(744, 761), () => { const hall = glazed(k, () => building(k, { x0: -13, x1: 7, z0: 103, z1: 114, y: 0.04, floors: 2, style: st, doors: [["z-", -3, 0, { w: 3 }], ["z+", 3, 0, { w: 3 }], ["x+", 106], ["x-", 105.4, 1, { bare: true }], ["x+", 110, 1, { bare: true }]], windows: [["z-", -9.6, 0], ["z-", 3.5, 1], ["z-", -6.5, 1]], stairs: [{ side: "z+", from: -11.8, toward: "+" }], walls: [["z", 0, [106]]], dress: [null, null], gaps: [["x-", 111.4, 2]] })); inside(k, plan, hall); return hall; });
  signboard({ k, side: "z-", at: 103 }, plan.by("CRUSHER", "WORKSHOPS"), -3, 3.35, 0.44, { board: paint("wood", plan.by(0x5a3f30, 0x2f6f80)) });
  // iron stair from the balcony by the end door to the ground
  landing(k, 7, 9.4, F + 0.04, 108.6, 111.4, { rails: ["x1", "z1"] }); stairs(k, 8.2, 0.04, 108.6 - F * 1.42, "z+", 2.1, F, { kind: "iron", rails: [1] }); for (const z of [108.8, 111.2]) k.box("enamel", 9.25, 0, z, 0.12, F - 0.1, 0.12, { tint: IRON, bevel: 0 });
  // the transfer tower where the belt comes up, with a bridge to the hall's roof and one to its upper floor
  landing(k, -34, -25, HEAD, 100, 107.6, { rails: ["x0"] }); rail(k, [-34, HEAD, 100.04], [-31.6, HEAD, 100.04]); rail(k, [-28.4, HEAD, 100.04], [-25, HEAD, 100.04]); rail(k, [-34, HEAD, 107.56], [-31.6, HEAD, 107.56]); rail(k, [-29, HEAD, 107.56], [-25, HEAD, 107.56]); rail(k, [-25.04, HEAD, 100], [-25.04, HEAD, 104.6]);
  for (const x of [-33.8, -25.2]) for (const z of [100.2, 107.4]) { k.box("shipPaint", x, 0, z, 0.36, HEAD - 0.2, 0.36, { tint: plan.by(0xb8703a, 0x3a7a8c), bevel: 0.02 }); k.box("shipPaint", x, HEAD, z, 0.2, 3.6, 0.2, { tint: plan.by(0xb8703a, 0x3a7a8c), bevel: 0.02 }); } for (const x of [-33.8, -25.2]) for (const s of [0, 1]) beam(k, paint("shipPaint", plan.by(0xb8703a, 0x3a7a8c)), [x, 0.2, s ? 100.2 : 107.4], [x, HEAD - 0.3, s ? 107.4 : 100.2], 0.14);
  k.slab("corrugated", -34.5, -24.5, HEAD + 3.6, HEAD + 3.72, 99.6, 108, { bevel: 0, tint: plan.by(0xe0c8a0, 0xc8d8dc) }); placed(k, [-27, HEAD, 102], 0, () => redrawn(k, () => k.box("shipPaint", 0, 0, 0, 2, 1.25, 1.6, { tint: 0x5c7a80, bevel: 0.05 }), (g) => machineBox(g, "engine", 2, 1.25, 1.6, 0x5c8a90, 5)));
  placed(k, [-29.6, 0, 104], 0, () => redrawn(k, () => { k.box("plating", 0, 2.2, 0, 3.2, 2.2, 3.2, { tint: 0x8a7a6e, bevel: 0.05 }); k.cyl("plating", 0, 0, 0, 0.8, 1.2, 2.2, 12, { tint: 0x8a7a6e }); }, (g) => bin(g, plan.by(0xc8a070, 0x5a98a8), plan.by("GRAVEL", "BIG BITS")))); beam(k, paint("shipPaint", 0x5a5450), [-29.6, HEAD - 0.2, 104], [-29.6, 4.2, 104], 1.4, 1.4);
  catwalk(k, [[-25.1, HEAD, 106.1], [-21, HEAD, 106.1], [-14.4, ROOF + 0.04, 111.4], [-12.9, ROOF + 0.04, 111.4]], 2.3); stairs(k, -30.3, 0.04, 107.6 + (HEAD - 0.04) * 1.42, "z-", 2.4, HEAD - 0.04, { kind: "iron", rails: [1, -1] });
  // bins on one side, tanks on the other
  for (const [i, x] of [-46, -54.5].entries()) if (plan.side > 0) silo(k, x, land.sit(x, 107, 3), 107, 3.6, 9.5 - i * 2, 0xe0cba4); else tank(k, x, land.sit(x, 107, 3), 107, { r: 3.6, high: 10.4 - i * 2, legs: 0, steel: true, tint: 0xe4ece8 });
  pipes(k, [[-50, 3.4, 103.2], [-39, 3.4, 103.2], [-34, 3.4, 103.2]], 0.28, { n: 2, tints: [plan.by(0xb8703a, 0x3a7a8c), 0xb8b0a4], legs: 0 });
  // offices, stores, and the row of cabins the shift starts behind
  // strip lights, two to a room, so the inside reads from the door
  for (const f of [0, 1]) for (const x of [-9, -3, 3.4]) for (const z of f ? [108.5] : [105.6, 111]) { const y = hall.y[f + 1]! - 0.42; tubes(k, x, y, z, 1.5, 0.06, 0.16, "cool"); k.lamp([x, y - 0.5, z], 0xfff0d8, 34, 10); }
  const store = steady(k, plan.by(295, 189), () => glazed(k, () => building(k, { x0: 50, x1: 66, z0: 112, z1: 122, y: land.y(58, 117) + 0.05, floors: 1, style: { ...st, storey: 4.4 }, doors: [["z-", 58, 0, { w: 3 }], ["x-", 118, 0, { w: 2.4 }], ["x+", 116]], windows: [["z-", 53.4]], dress: [null], gaps: [["x-", 114.6, 2.2]] }))), sy = store.y.at(-1)!; k.slab("concrete", 48, 68, -0.6, land.y(58, 117) + 0.05, 110, 124, { bevel: 0, tint: 0xd0c4b0 });
  const sf = store.y[0]!; for (const [i, [x, z, w, both]] of ([[54.4, 121.05, 5.6, false], [61.9, 121.05, 5.6, false], [62.4, 117.6, 4.2, true], [54.6, 116.2, 4.2, true]] as const).entries()) placed(k, [x, sf, z], Math.PI * (both ? i % 2 : 1), () => redrawn(k, () => k.box("wood", 0, 0, 0, w, 2.3, 0.9, { bevel: 0 }), (g) => rack(g, w, both, i)));
  for (const x of [54.4, 62]) for (const z of [114, 119]) { const y = sf + 3.75; tubes(k, x, y, z, 1.5, 0.06, 0.16, "cool"); k.lamp([x, y - 0.5, z], 0xfff0d8, 34, 10); }
  stairs(k, 48.9, land.y(48.9, 107), 114.6 - 1.2 - (sy - land.y(48.9, 107)) * 1.42, "z+", 2, sy - land.y(48.9, 107), { kind: "iron", rails: [-1] }); landing(k, 47.9, 50, sy, 113.4, 115.8, { rails: ["x0", "z1"] });
  for (const [x, z, a, c] of [[-22, 122.4, 0, 0], [-13, 122.8, 0.04, 1], [15, 121.6, -0.05, 2], [24, 122.6, 0.03, 0], [-60, 120, 1.5, 1], [80, 108, 1.6, 2]] as const) cabin(k, x, z, a, plan.by([0xe8d8b8, 0xc8703c, 0xd8a83c], [0xe0e8e8, 0x3f8296, 0x9cc0cc])[c]!); cabin(k, -14, 122.8, 0.0, plan.by(0xd8a83c, 0x9cc0cc), land.sit(-13, 122.8, 1.5) + 2.87);
  hauler(k, 31, 103.5, 1.9, plan.by(0xe0a020, 0xd8dcd8)); hauler(k, 72, 98, 3.0, plan.by(0xe0a020, 0xd8dcd8)); hauler(k, -72, 110, 0.15, plan.by(0xd89a24, 0xd0d8d8)); boxTruck(k, g(18, 112), 2.9, { tint: plan.by(0xc8703c, 0x3f8296), open: true }); excavator(k, g(-52, 95.5), 2.6, { turn: 0.5, reach: 0.5 });
  tyres(k, 40, 113, 3); tyres(k, 43, 114.5, 2); tyres(k, 41.5, 110.4, 1); crates(k, g(9, 100.4), 0.3); crates(k, g(-20.5, 100.8), 1.8); barrels(k, g(14.6, 104.6), 5); pallet(k, g(47, 104), 0.3, { load: "bricks" }); pallet(k, g(11.6, 116), 0.1, { n: 3 }); barrels(k, g(62, 108.6), 3);
  barriers(k, land, [[-6, 98], [-12.2, 98.4]]); barriers(k, land, [[12, 97], [18, 98.6]]); barriers(k, land, [[-64, 99], [-58, 97.6]]); barriers(k, land, [[52, 100], [58, 99]]); barriers(k, land, [[-2, 118], [4, 118]], "striped");
  const round: V2[] = [[-88, 133.4], [-30, 133.4], [30, 133.4], [88, 133.4]]; redrawn(k, () => fence(k, land, round, { kind: "wire", h: 2.2 }), (g) => wireFence(g, (x, z) => land.y(x, z), round, 2.2)); for (const x of [-34, 12, 46]) lampPost(k, g(x, 125), Math.PI, { h: 8 });
  // the flag of the place, over the hall
  pole(k, paint("enamel", 0xd8d8d0), [5.6, ROOF, 112.8], [5.6, ROOF + 6, 112.8], 0.05); k.drape([5.65, ROOF + 5.9, 112.8], [5.65, ROOF + 4.4, 112.8], [8.4, ROOF + 4.3, 112.5], [8.4, ROOF + 5.8, 112.5], 0.12, plan.by([0xc8703c, 0xf4ece0], [0x2f7f90, 0xf4ece0]), 4);
  return hall;
}
/** Cooling towers, far off beyond one end: that way is the power station. */
export function towers(k: Kit) {
  for (const [x, z, s] of [[-70, 300, 1], [-8, 325, 1.08], [58, 305, 0.96]] as const) { const N = 28, H = [0, 12, 26, 42, 56, 66, 72], R = [27, 23, 19, 16.4, 16, 16.8, 17.6], ring = (r: number, inside = false) => Array.from({ length: N }, (_, i) => H.map((h, j): V3 => { const a = (-i / N) * 6.28318; return [x + Math.cos(a) * (R[j]! - (inside ? 0.6 : 0)) * r, h * s - 2, z + Math.sin(a) * (R[j]! - (inside ? 0.6 : 0)) * r]; })); skin(k, "limewash", ring(s), { closed: true, solid: false, soup: false, crease: 0, tint: (_, j) => { const v = 0.62 + j * 0.045; return [v, v * 0.98, v * 0.94]; } }); skin(k, "limewash", ring(s, true), { closed: true, solid: false, soup: false, crease: 0, flip: true, tint: 0x6a6660 }); }
  for (const x of [105, 122]) { k.cyl("limewash", x, -2, 290, 4.4, 2.8, 96, 18, { solid: false, tint: 0xc8bcb0 }); for (const y of [70, 82]) k.cyl("enamel", x, y, 290, 3.4 - (y - 70) * 0.015, 3.25 - (y - 70) * 0.015, 5, 18, { solid: false, caps: false, tint: 0xb04a38 }); }
}
