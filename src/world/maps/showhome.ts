import type { Kit, MapPlan } from "../kit";
import { building, chimney, mass, STYLES, type Built, type Style } from "../parts/buildings";
import { around, beam, paint, pole, unseen, type Rect, type V2, type V3 } from "../parts/forms";
import { broadleaf, bush, clump, core, hedge } from "../parts/green";
import { billows as loose, instead, pare } from "../parts/hand";
import { horizon } from "../parts/ground";
import { item, pendant, signboard, tubeLight } from "../parts/inside";
import { lit } from "../parts/moods";
import { Plan, place } from "../parts/plan";
import { landing, rail, ramp, stairs, takeoff } from "../parts/ways";
import { boxTruck, bus, car, van } from "../parts/vehicles";
import { bench, fence, lampPost, level, umbrella } from "../parts/yard";
import { furnish, garageThings } from "./showhome/indoors";
import { balloons, busSides, divingBoard, flamingo, hatch, letters, lorry, lorryMarks, porch, pottingBench, shutters, sundial, swing, washing } from "./showhome/outdoors";
import { garageRoom, hangingRoom, showHouse, underground } from "./showhome/rooms";
import { bricks, craneMarks, dugout, hanging, ices } from "./showhome/works";
import { repaint } from "./stacked/repaint";

/*
 * Opening day on a new estate. Two show houses, the same but for the paint, look at each other over a cul-de-sac, and the third is still on the crane.
 * Ways over: the street round the bus, both side gardens under the tree houses, the shelter both families thought was private,
 * and the high way: porch roof, removal van, bus, van, porch. The crane's jib is a ramp to the house that hangs over it all.
 */
const plan = new Plan("turn"), SIDE = 23, END = 37, UP = 3, LOW = -3.3, flat = level();
const TEAL = 0x3f9a98, CORAL = 0xe07a62, BUTTER = 0xf4dc94, WHITE = 0xfbf8f0;

const by = <T>(own: T, theirs: T) => plan.by(own, theirs);

const home: Style = {
  ...STYLES.modern, wall: paint("siding", 0xa8dcd0), upper: paint("siding", WHITE), base: { ...paint("tanBrick", 0xf4e0d0), high: 0.75 }, trim: paint("limewash", 0xffffff), frame: 0xffffff,
  inner: paint("limewash", 0xd8ecf0), ceiling: 0xf4f8ff, floor: paint("parquet", 0xf4e0c4), storey: UP, thick: 0.26, window: { kind: "sash", w: 1.7, h: 1.4, sill: 0.85, every: 3.4, shutters: [TEAL] }, door: { kind: "panel", w: 1.5, h: 2.3, tint: CORAL },
  roof: { kind: "gable", m: paint("slate", 0xb8d0d4), pitch: 0.5, over: 0.55 }, chimney: paint("tanBrick", 0xf4e0d0),
};
const MINT = home, PINK: Style = { ...home, wall: paint("siding", 0xf4b4a4), inner: paint("limewash", 0xe4f0d4), window: { ...home.window, shutters: [0xb85048] }, door: { ...home.door, tint: TEAL }, roof: { ...home.roof, m: paint("slate", 0xe8b8a4) } };
const shed: Style = { ...STYLES.shed, wall: paint("siding", BUTTER), storey: 2.3, roof: { ...STYLES.shed.roof, m: paint("zinc", 0xd8dcd8) } };

function half(k: Kit) { const h = house(k); front(k); west(k); east(k); back(k); shelter(k); fights(h); }

// ---------------------------------------------------------------- the house
function house(k: Kit): { main: Built; garage: Built } {
  const st = plan.by(MINT, PINK);
  const main = showHouse(k, by, () => building(k, {
    x0: -9, x1: 5, z0: 12, z1: 22, floors: 2, style: st, ridge: "x", doors: [["z-", -2.7], ["z+", -5.6, 0, { w: 1.9 }], ["x+", 15.6, 0, { bare: true }], ["z-", -2.7, 1], ["x-", 14.6, 1], ["x+", 18, 1]], windows: [["z-", -6.4, 0, { w: 2.2 }], ["z-", -6.6, 1], ["z-", 2, 1], ["z+", -6.6, 1]],
    stairs: [{ side: "z+", from: 3.95, toward: "-" }], walls: [["x", 17, [-6, 1.6], 1]], dress: ["home", "bedroom"], clear: [[-3.8, -1.6, 12, 21]], chimneys: [[-7.4, 17]],
  }));
  const garage = garageRoom(k, by, () => building(k, { x0: 5, x1: 11.6, z0: 13, z1: 21, floors: 1, style: { ...st, upper: undefined, roof: { kind: "flat", m: paint("gravel", 0xd8dce4) } }, doors: [["z-", 8.4, 0, { w: 3.4, h: 2.4, bare: true }], ["x-", 15.6, 0, { bare: true }], ["z+", 9.4]], blank: ["x-", "x+"], dress: ["workshop"], clear: [[6.8, 10, 13, 18]], gaps: [["x+", 17, 2.4], ["z-", 8.4, 2.4]], bare: ["x-"] }));
  // the door's still up on its rails
  unseen(k, () => { for (let i = 0; i < 5; i++) k.box("siding", 8.4, 2.5, 13.7 + i * 0.52, 3.3, 0.05, 0.5, { solid: false, bevel: 0.01, tint: plan.by(BUTTER, 0xbfe4dc) }); });
  // porch: its roof is the first step of the high way
  landing(k, -5.6, 0.2, UP, 9.2, 12, { kind: "wood", rails: ["x0", "x1"] }); porch(k, by); k.slab("limewash", -5.7, 0.3, UP - 0.34, UP - 0.1, 9.1, 9.24, { tint: 0xffffff, solid: false }); takeoff(k, [-4.4, 9.3], [-1, 9.3], UP);
  for (const [a, b] of [[-5.6, -4.5], [-0.9, 0.2]] as V2[]) rail(k, [a, UP, 9.25], [b, UP, 9.25], "wood", 0xffffff);
  k.slab("tanBrick", -5.8, 0.4, -0.1, 0.05, 9, 12, { bevel: 0.02, tint: 0xf0dccc }); unseen(k, () => k.box("rubber", -2.7, 0.03, 11.4, 1.2, 0.02, 0.7, { solid: false, tint: 0x9a5a44 })); k.prop("planter_pot_clay", -1.4, 0.03, 11.6); k.prop("planter_pot_clay", -4, 0.03, 11.6, 1); bench(k, [-4.9, 0.03, 11.4], Math.PI, WHITE);
  // the side balcony you leave for the tree house
  landing(k, -10.4, -9, UP, 13.3, 15.9, { kind: "wood", rails: ["z0", "z1"] }); for (const z of [13.45, 15.75]) beam(k, paint("wood", 0xf4ece0), [-9.05, UP - 1, z], [-10.2, UP - 0.12, z], 0.1); takeoff(k, [-10.3, 13.6], [-10.3, 15.6], UP); takeoff(k, [11.5, 15.9], [11.5, 18.1], UP);
  signboard({ k, side: "z-", at: 12 }, plan.by("SHOW HOME", "ALSO SHOW HOME"), 2.2, 2.2, 0.3, { board: paint("wood", plan.by(CORAL, TEAL)) });
  // the front room: somewhere to sit, something to sit in front of, and a planter you can shoot over
  unseen(k, () => k.box("carpet", -6.6, 0.012, 16.4, 3, 0.018, 2.6, { solid: false, tint: plan.by(0x4fa8a4, 0xd87a66) })); k.box("tanBrick", 0.6, 0, 15.2, 0.4, 0.9, 3, { tint: 0xf4e0d0 }); k.box("wood", 0.6, 0.9, 15.2, 0.5, 0.06, 3.1, { tint: 0xe8c8a0 }); for (let z = 13.9; z < 16.6; z += 0.45) clump(k, [0.6, 0.94, z], "grass", 0.6);
  unseen(k, () => { k.box("wood", 1.35, 0, 15.2, 0.45, 0.5, 1.4, { tint: 0xc89868 }); k.box("wood", 1.35, 0.5, 15.2, 0.42, 0.62, 0.86, { tint: 0xa86e48, bevel: 0.04 }); k.box("lampCool", 1.57, 0.6, 15.28, 0.01, 0.42, 0.52, { solid: false, bevel: 0, tint: 0x9ab8d8 }); for (const e of [-0.2, 0.2]) k.cable([1.35, 1.12, 15.2], [1.35, 1.6, 15.2 + e], 0, 0.006); k.box("carpet", 3, 0.012, 15.2, 2.2, 0.018, 2.6, { solid: false, tint: BUTTER }); }); furnish(k, by); garageThings(k, by);
  k.prop("wooden_table_02", -6.6, 0.02, 16.4, 0.2); for (const [x, z, y] of [[-6.4, 17.2, Math.PI], [-6.9, 15.6, 0.2], [-7.6, 16.6, 1.6]] as const) k.prop("plastic_monobloc_chair_01", x, 0.02, z, y); k.prop("jug_01", -6.5, 0.82, 16.3);
  return { main, garage };
}

// ---------------------------------------------------------------- outside
/** Little flags on a line, one every 45 cm. */
function bunting(k: Kit, a: V3, b: V3, sag = 0.5) {
  const p = k.cable(a, b, sag, 0.008), n = Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 0.45), L = Math.hypot(b[0] - a[0], b[2] - a[2]), u: V2 = [(b[0] - a[0]) / L, (b[2] - a[2]) / L];
  for (let i = 1; i < n; i++) { const q = p(i / n), tint = [CORAL, WHITE, TEAL, BUTTER][i % 4]!; loose(k, () => k.poly("cloth", [[q[0] - u[0] * 0.13, q[1], q[2] - u[1] * 0.13], [q[0], q[1] - 0.32, q[2]], [q[0] + u[0] * 0.13, q[1], q[2] + u[1] * 0.13]], [-u[1], 0, u[0]], [[0, 0], [0.13, 0.3], [0.26, 0]], tint, false, false)); }
}
function mailbox(k: Kit, x: number, z: number) { k.box("wood", x, 0, z, 0.1, 1.05, 0.1, { tint: WHITE }); k.box("paint", x, 1.05, z, 0.2, 0.22, 0.44, { tint: plan.by(CORAL, TEAL), bevel: 0.05 }); k.box("paint", x + 0.12, 1.2, z + 0.08, 0.02, 0.22, 0.05, { solid: false, tint: 0xd02c20 }); }

function front(k: Kit) {
  // the drive, with the new car on it
  k.slab("concrete", 6.4, 10.6, -0.04, 0.045, 6.4, 13.3, { solid: false, bevel: 0, tint: 0xf4ece4 }); car(k, [8.8, 0, 8.6], Math.PI + 0.06, { kind: "saloon", tint: plan.by(0xf0b8a8, 0x9ad4cc) });
  k.slab("concrete", -3.6, -1.8, -0.04, 0.045, 7, 8.99, { solid: false, bevel: 0, tint: 0xf4e4d4, draw: { max: [0, -0.03, 0] } });
  lorry(k, -1.6, 5.2, () => boxTruck(k, [-1.6, 0, 5.2], Math.PI / 2, { tint: plan.by(0xd8584a, 0x3a8a8c), box: plan.by(0xf6e6c8, 0xf6e6c8), open: true })); lorryMarks(k, -1.6, 5.2, plan.by(0xd8584a, 0x3a8a8c)); for (const z of [4.16, 6.24]) takeoff(k, [-5, z], [-0.6, z], 3.35);
  signboard({ k, side: "z+", at: 6.33 }, "GENTLY DOES IT", -2.8, 2.3, 0.34, { board: paint("paint", plan.by(0xd8584a, 0x3a8a8c)) }); signboard({ k, side: "z-", at: 4.07 }, "GENTLY DOES IT", -2.8, 2.3, 0.34, { board: paint("paint", plan.by(0xd8584a, 0x3a8a8c)) });
  // what they've got off it so far
  k.prop("sofa_02", -9.6, 0.04, 6.6, 0.5); k.prop("cardboard_box_01", -8, 0.04, 7.4, 0.2, 1.3); k.prop("cardboard_box_01", -7.6, 0.04, 7.9, 0.9, 1.3); k.prop("painted_wooden_cabinet", -10.6, 0.04, 4.6, 1.8); k.prop("Lantern_01", -8, 0.47, 7.4, 0.2);
  // front gardens
  fence(k, flat, [[-22.6, 9.4], [-17.8, 9.4]], { kind: "picket", worn: 0 }); fence(k, flat, [[-15, 9.4], [-9.6, 9.4], [-6, 9.4]], { kind: "picket", worn: 0 }); hedge(k, [12.4, 0, 9.4], [15.4, 0, 9.4], { h: 1.05, w: 0.7 }); hedge(k, [18.2, 0, 9.4], [22.6, 0, 9.4], { h: 1.05, w: 0.7 });
  mailbox(k, 0.6, 8.3); letters(k, 0.6, 8.3, plan.by(CORAL, TEAL), by); for (const [x, z, y] of [[-12.2, 10.6, 2.6], [-11.2, 11.1, 3.4], [3.4, 10.4, 2.9], [2.4, 11, 3.8]] as const) flamingo(k, x, z, y);
  for (let i = 0; i < 9; i++) bush(k, [-8.4 + i * 0.6 + (i > 4 ? 6.4 : 0), 0, 11.5], { r: 0.34, tint: plan.by(0xffffff, 0xf4e8d0) }); for (let i = 0; i < 26; i++) clump(k, [k.rand(1, 4.8), 0, k.rand(10.8, 11.8)], "flower", 0.8);
  lampPost(k, [12.6, 0, 7.6], Math.PI, { kind: "old", tint: 0xf4f0e4 }); lampPost(k, [-13.4, 0, 7.6], Math.PI, { kind: "old", tint: 0xf4f0e4 }); bunting(k, [-13.4, 3.7, 7.6], [-5.6, 4.0, 9.3]); bunting(k, [0.2, 4.0, 9.3], [12.6, 3.7, 7.6], 0.7); for (const [x, y, z] of [[0.6, 1.27, 8.3], [-3.85, 1.1, 9.22]] as V3[]) balloons(k, x, y, z, [CORAL, BUTTER, TEAL, WHITE, 0xf07a90]);
}

/** The side of the balcony: a tree with a house of its own, looking up the garden and over the street. */
function west(k: Kit) {
  const x0 = -16.4, x1 = -13.2, z0 = 12.8, z1 = 16.4, Y = UP - 0.1, board = paint("siding", plan.by(0xf0d8a0, 0xc8e0d4));
  broadleaf(k, [-18.4, 0, 16.4], { h: 11.5, wide: 1 }); landing(k, x0, x1, Y, z0, z1, { kind: "wood", legs: 0 }); takeoff(k, [x1 - 0.1, 13.6], [x1 - 0.1, 15.6], Y);
  // two walls with a gap to look out of, and half a roof
  k.wall(board.surf, "x", z0 + 0.06, x0, x1, Y, Y + 1.9, 0.1, [{ at: -14.5, w: 1.3, h: 0.95, sill: 0.9 }], { tint: board.tint }); k.wall(board.surf, "z", x0 + 0.06, z0, z1, Y, Y + 1.9, 0.1, [{ at: 14.6, w: 1.2, h: 0.95, sill: 0.9 }], { tint: board.tint });
  k.box("zinc", -15.3, Y + 1.95, 14.6, 2.5, 0.07, 4, { roll: 0.12, tint: plan.by(0xe8a890, 0x9ac8c4), bevel: 0 }); rail(k, [x0, Y, z1 - 0.05], [-14.85, Y, z1 - 0.05], "wood"); for (const z of [z0 + 0.1, z1 - 0.1]) k.box("wood", x1 - 0.1, Y, z, 0.1, 2, 0.1, { tint: 0xb89878 });
  signboard({ k, side: "x+", at: x1 }, "NO GROWNUPS", 14.6, Y - 0.42, 0.26, { board: paint("wood", 0xc8a078) }); stairs(k, -14.2, 0, 20.6, "z-", 1.1, Y, { kind: "open", rails: [1], rail: "wood" });
  // washing, swings, a ball
  for (const z of [19.4, 22.2]) k.box("wood", -20.8, 0, z, 0.1, 2.1, 0.1, { tint: WHITE }); k.cable([-20.8, 2, 19.4], [-20.8, 2, 22.2], 0.06); k.drape([-20.8, 1.97, 19.7], [-20.8, 1.95, 21], [-20.8, 0.8, 21], [-20.8, 0.8, 19.7], 0.06, plan.by([WHITE, CORAL], [WHITE, TEAL]), 4); washing(k, -20.8, by);
  k.prop("football", -11.4, 0, 18.4); k.prop("watering_can_metal_01", -9.6, 0, 19.6, 1); for (let i = 0; i < 4; i++) bush(k, [-9.5, 0, 17.4 + i * 1.1], { r: 0.42 }); for (const z of [10.8, 18]) hedge(k, [-22.7, 0, z - 1], [-22.7, 0, z + 3], { h: 1.5, w: 0.7 });
}
/** The garage side: a camper to land on, the shelter's stair, the vegetable bed. */
function east(k: Kit) {
  van(k, [16.6, 0, 17], -Math.PI / 2, { camper: true, tint: plan.by(0x7ac4bc, 0xf0a490) }); k.box("tread", 16.8, 2.29, 17, 3.4, 0.04, 1.5, { solid: false, bevel: 0, tint: 0xd8dcd8 }); takeoff(k, [15.3, 16.3], [15.3, 17.7], 2.31);
  k.slab("gravel", 12.6, 18.4, -0.04, 0.035, 9.8, 23, { solid: false, bevel: 0, tint: 0xd4dce8 }); fence(k, flat, [[20, 12], [20, 19]], { kind: "picket", worn: 0.1 }); for (let i = 0; i < 5; i++) { k.slab("soil", 20.6, 22.4, -0.04, 0.09, 12.4 + i * 1.3, 13.2 + i * 1.3, { solid: false, bevel: 0.03 }); for (let j = 0; j < 4; j++) clump(k, [20.9 + j * 0.42, 0.08, 12.8 + i * 1.3], i % 2 ? "grass" : "flower", 0.7, i % 2 ? 0xc8f0a0 : 0xffffff); }
  k.prop("metal_trash_can", 12.2, 0, 14, 0.4); k.prop("metal_trash_can", 12.2, 0, 14.7, 1.2); k.prop("old_tyre", 12, 0, 19.6, 0.3); k.prop("small_lpg_tank", 13.8, 0, 19, 0);
}
const POOL: Rect = [-5, 3, 26.6, 31.4], STAIR: Rect = [15, 17.4, 26.4, 32.2];
function back(k: Kit) {
  // its edges only ever show through the tiles, so the turf is drawn without any
  pare(k, () => { for (const [a, b, c, d] of around([-SIDE, SIDE, 0, END], [POOL, STAIR])) k.slab("grass", a, b, -0.5, 0, c, d, { bevel: 0, tint: plan.by(0xffffff, 0xf4ffe8) }); }, (_x, y) => y < 0.5);
  // garden fences to climb, with a gate on each side
  const tint = plan.by(0xd8ecdc, 0xf4dccc); for (const l of [[[-22.8, 23], [-17.8, 23]], [[-15.2, 23], [-9, 23], [-9, 22]], [[11.6, 21], [11.6, 23], [15.2, 23]], [[17.8, 23], [22.8, 23]]] as V2[][]) fence(k, flat, l, { kind: "board", h: 1.75, tint, worn: 0.1 });
  // the pool: shallow at one end, so you can walk out
  const [x0, x1, z0, z1] = POOL; k.slab("concrete", x0 - 1.1, x1 + 1.1, -0.04, 0.04, z0 - 1.1, z0, { solid: false, bevel: 0, tint: 0xfff4ec, draw: { max: [0, 0, 0.018] } }); k.slab("concrete", x0 - 1.1, x1 + 1.1, -0.04, 0.04, z1, z1 + 1.1, { solid: false, bevel: 0, tint: 0xfff4ec, draw: { min: [0, 0, -0.018] } }); for (const [a, b] of [[x0 - 1.1, x0], [x1, x1 + 1.1]] as const) k.slab("concrete", a, b, -0.04, 0.04, z0, z1, { solid: false, bevel: 0, tint: 0xfff4ec, draw: { min: [a < x0 ? 0 : -0.018, 0, 0.018], max: [a < x0 ? 0.018 : 0, 0, -0.018] } });
  k.slab("whiteTile", x0 - 0.3, x1 + 0.3, -1.9, -1.3, z0 - 0.3, z1 + 0.3, { bevel: 0, tint: 0xa8e4e8 }); for (const [a, b, c, d] of [[x0 - 0.3, x0, z0 - 0.3, z1 + 0.3], [x1, x1 + 0.3, z0 - 0.3, z1 + 0.3], [x0, x1, z0 - 0.3, z0], [x0, x1, z1, z1 + 0.3]] as Rect[]) k.slab("whiteTile", a, b, -1.6, 0, c, d, { bevel: 0, tint: 0xc4eef0 });
  ramp(k, [x1 + 0.05, -0.02, 29], [x1 - 3.2, -1.3, 29], z1 - z0, { m: paint("whiteTile", 0xb4e8ec), rails: false, cleats: false, thick: 0.1 }); k.slab("water", x0, x1, -0.5, -0.42, z0, z1, { solid: false, bevel: 0, tint: 0xd0f4ff });
  k.box("paint", x0 - 0.7, 0, 29, 0.5, 0.5, 0.6, { tint: WHITE }); k.box("paint", x0 + 0.1, 0.5, 29, 2.4, 0.06, 0.5, { tint: 0x9ad4e0 }); divingBoard(k, x0 - 0.7, 29); k.prop("rubber_duck_toy", -2.4, -0.42, 28.6, 1, 3); k.prop("lifebuoy", 0.6, -0.42, 30.2, 0.4);
  // patio
  k.slab("terracotta", -8.6, 2.6, -0.04, 0.05, 22, 25.4, { solid: false, bevel: 0, tint: 0xfff0e4 }); k.prop("outdoor_table_chair_set_01", 0.4, 0.05, 23.9, 0.3); umbrella(k, [0.4, 0.05, 23.9], { tints: [plan.by(TEAL, CORAL), 0xf4eee0] }); k.prop("stone_fire_pit", 5, 0, 25.2); for (const x of [-8.2, 2.9]) k.prop("planter_pot_clay", x, 0.05, 22.6);
  // the shed you go round, over or through the hedge by
  mass(k, { x0: -21.6, x1: -17.4, z0: 28, z1: 33, floors: 1, style: shed, faces: ["x+", "z-", "z+", "x-"], doors: [["x+", 30.5, 0, { w: 1.4, h: 2 }]], ridge: "z" }); k.prop("wooden_ladder", -17.2, 0, 32.2, 0.2); repaint(k, () => item(k, "bench", -17.3, 0, 28.9, Math.PI / 2), ({ lo, hi }) => (lo[1] > 0.905 || lo[1] > 0.89 && hi[1] > 0.95 ? [] : null)); pottingBench(k, -17.3, 28.9, by);
  broadleaf(k, [-12.6, 0, 33], { h: 7.5, tint: plan.by(0xffffff, 0xf4c0c8) }); broadleaf(k, [8.6, 0, 33.6], { h: 8, tint: plan.by(0xf4c0c8, 0xffffff) }); bench(k, [-12.6, 0, 31.2], Math.PI, WHITE);
  // swings
  for (const x of [-13.8, -10]) for (const e of [-1, 1]) pole(k, paint("paint", plan.by(CORAL, TEAL)), [x, 0, 27 + e * 0.9], [x, 2.3, 27], 0.04); pole(k, paint("paint", plan.by(CORAL, TEAL)), [-13.9, 2.3, 27], [-9.9, 2.3, 27], 0.045); for (const x of [-12.7, -11.1]) instead(k, () => { for (const e of [-0.22, 0.22]) k.cable([x + e, 2.3, 27], [x + e, 0.5, 27], 0, 0.01); k.box("wood", x, 0.47, 27, 0.5, 0.04, 0.22, { solid: false, tint: BUTTER }); }, (g) => swing(g, x, 27, 2.3, 0.47, BUTTER));
  // a bed of flowers round the sundial, a compost heap, the mower where he left it
  for (let i = 0; i < 40; i++) clump(k, [8.2 + k.rand(-1.6, 1.6), 0, 28.4 + k.rand(-1.3, 1.3)], "flower", 0.9); k.cyl("limewash", 8.2, 0, 28.4, 0.24, 0.16, 0.9, 12, { tint: WHITE }); k.cyl("limewash", 8.2, 0.9, 28.4, 0.32, 0.32, 0.07, 14, { tint: WHITE }); sundial(k, 8.2, 28.4);
  for (const p of [[12.4, 25.2], [21.6, 25], [21.4, 34.6], [-8, 35.6], [3.6, 35.2]] as V2[]) bush(k, [p[0], 0, p[1]], { r: 0.95 }); item(k, "crates", 13.2, 0, 35.6, Math.PI); k.prop("garden_gnome", 6.8, 0, 26.4, 3); k.prop("garden_gnome", 16.9, 0.95, 26.2, 3.1);
  // round the edge
  for (const s of [-1, 1]) hedge(k, [s * SIDE, 0, 3], [s * SIDE, 0, END], { h: 2.7, w: 1.1 }); hedge(k, [-SIDE, 0, END], [SIDE, 0, END], { h: 2.7, w: 1.1 });
  for (let i = 0; i < 150; i++) { const x = k.rand(-22, 22), z = k.rand(10, 36); if (x > -10.6 && x < 12 && z < 26 || x > -6.4 && x < 4.4 && z < 33 || x > 12.4 && x < 18.6 && (z < 23.4 || z > 26) || x < -17 && z > 27 && z < 34) continue; clump(k, [x, 0, z], k.rand() < 0.2 ? "flower" : "grass", 0.55); }
}

// ---------------------------------------------------------------- the shelter
/** Half as wide as a passage is, and half as long as the room between them. A passage starts where the room stops: this half is built twice, once turned round, and two walls in one place with their patterns running opposite ways flicker. */
const HALL = 1.35, ROOM = 3.4;
function shelter(k: Kit) { underground(k, () => plan.by(true, false), true, () => passage(k)); dugout(k, by); }
/** Boxes that stood for books and tins: \`dugout\` puts the real thing on these shelves. */
const cleared = (k: Kit, x: number) => repaint(k, () => item(k, "shelves", x, LOW, 3.35, Math.PI), ({ surf }) => (surf === "wood" || surf === "woodLight" ? null : []));
function passage(k: Kit) {
  const m = paint("concrete", 0xe8e4d4), x = 16.2, [sx0, sx1, sz0, sz1] = STAIR, foot = sz0 + 0.9;
  // the way in: a stair under a hatch, low walls round it to crouch behind
  stairs(k, x, LOW, foot, "z+", 2, -LOW, { m: paint("concrete", 0xd8d4c8) }); for (const [a, b, c, d] of [[sx0 - 0.25, sx0 + 0.2, sz0 - 0.25, sz1], [sx1 - 0.2, sx1 + 0.25, sz0 - 0.25, sz1], [sx0, sx1, sz0 - 0.25, sz0]] as Rect[]) k.slab(m.surf, a, b, -0.6, 0.95, c, d, { bevel: 0.03, tint: m.tint });
  for (const [a, b] of [[sx0, sx0 + 0.2], [sx1 - 0.2, sx1]] as V2[]) k.slab(m.surf, a, b, LOW - 0.3, -0.5, foot - 0.4, sz1 + 0.2, { bevel: 0, tint: m.tint, draw: a === sx0 ? { max: [0.018, 0, 0] } : { min: [-0.018, 0, 0] } }); k.slab(m.surf, sx0, sx1, LOW - 0.3, -0.1, foot + 4.7, sz1 + 0.2, { bevel: 0, tint: m.tint });
  unseen(k, () => { for (const e of [-1, 1]) k.box("paint", x + e * 1.3, 0.93, 29.4, 1.05, 0.06, 2.4, { roll: e * -1.1, tint: plan.by(TEAL, CORAL), solid: false }); }); hatch(k, x, 29.4, sz0 - 0.25, by);
  // the passage to the street, then round into the long room under it
  k.slab(m.surf, x - HALL, x + HALL, LOW - 0.3, LOW, HALL, foot + 5, { bevel: 0, tint: 0xd8d0c0 }); k.slab(m.surf, x - HALL - 0.2, x + HALL + 0.2, -0.95, -0.5, ROOM + 0.2, foot - 0.1, { bevel: 0, tint: m.tint });
  k.slab(m.surf, x - HALL - 0.2, x - HALL, LOW - 0.3, -0.5, HALL, foot, { bevel: 0, tint: m.tint }); k.slab(m.surf, x + HALL, x + HALL + 0.2, LOW - 0.3, -0.5, ROOM, foot, { bevel: 0, tint: m.tint }); k.slab(m.surf, x - HALL - 0.2, x + HALL + 0.2, -0.95, -0.5, foot - 0.1, foot + 0.3, { bevel: 0, tint: m.tint });
  for (const z of [22, 14, 6]) tubeLight(k, x, -0.96, z, 1.2, "z", 0xfff0d0, 15); for (const z of [18.4, 10]) { for (const e of [-1, 1]) k.box("paint", x + e * (HALL - 0.09), LOW, z, 0.18, -0.95 - LOW, 0.3, { tint: plan.by(TEAL, CORAL) }); k.box("paint", x, -1.2, z, HALL * 2, 0.25, 0.3, { tint: plan.by(TEAL, CORAL), solid: false }); }
  // each family keeps its own end of the room: bunks, tins, a piano
  cleared(k, 13); cleared(k, 11.2); item(k, "bed", 7.4, LOW, 3.35, Math.PI); item(k, plan.by("piano", "kitchen"), 4.4, LOW, 3.35, Math.PI); item(k, "cabinet", 9.4, LOW, -3.35, 0); item(k, "crates", 12.6, LOW, -3.35, 0);
  for (const x of [4, 14]) tubeLight(k, x, -0.96, 0, 1.8, "x", 0xfff0d0, 26); pendant(k, 9, -0.95, 0, 0.4, 26, plan.by(TEAL, CORAL)); k.box("carpet", 7.8, LOW - 0.005, 0, 4.4, 0.02, 2.8, { solid: false, tint: plan.by(0x9ad0c8, 0xf0b0a0) });
}

// ---------------------------------------------------------------- the street
function middle(k: Kit) {
  // the long room: walls with the passages let into its corners
  const m = paint("concrete", 0xe8e4d4), X = 16.2 + HALL, W = ROOM; underground(k, () => true, false, () => { k.slab(m.surf, -X, X, LOW - 0.3, LOW - 0.012, -W, W, { bevel: 0, tint: 0xd8d0c0 }); k.slab(m.surf, -X, X, -0.95, -0.52, -W, W, { bevel: 0, tint: m.tint });
  for (const s of [-1, 1]) { k.wall(m.surf, "x", s * (W + 0.1), -X, X, LOW - 0.3, -0.5, 0.2, [{ at: s * 16.2, w: HALL * 2 + 0.02, h: 2.65 }], { tint: m.tint }); k.slab(m.surf, s * X, s * (X + 0.2), LOW - 0.3, -0.5, -W, W, { bevel: 0, tint: m.tint }); } });
  k.wall("limewash", "z", 0, -W, W, LOW, -0.95, 0.16, [{ at: 0, w: 2, h: 2.05 }], { tint: 0xf4e8d4 }); signboard({ k, side: "x+", at: 0.08 }, "KNOCK FIRST", -2.2, LOW + 1.3, 0.2); signboard({ k, side: "x-", at: -0.08 }, "KNOCK FIRST", 2.2, LOW + 1.3, 0.2);
  // the turning circle, and the road out to the rest of the estate
  pare(k, () => k.cyl("concrete", 0, -0.02, 0, 10.6, 10.6, 0.05, 48, { solid: false, tint: 0xf4ece4 }), (_x, y) => y < -0.99); k.slab("concrete", 0, 60, -0.02, 0.028, -6.2, 6.2, { solid: false, bevel: 0, tint: 0xf4ece4 }); k.slab("concrete", -15.2, 0, -0.02, 0.028, -6.2, 6.2, { solid: false, bevel: 0, tint: 0xf4ece4 });
  pare(k, () => k.cyl("tarmac", 0, -0.02, 0, 8.9, 8.9, 0.066, 48, { solid: false, tint: 0xd8d4d8 }), (_x, y) => y < -0.99); k.slab("tarmac", 0, 60, -0.02, 0.044, -4.6, 4.6, { solid: false, bevel: 0, tint: 0xd8d4d8 }); k.slab("tarmac", -15.2, 0, -0.02, 0.044, -4.6, 4.6, { solid: false, bevel: 0, tint: 0xd8d4d8 }); for (let x = 10; x < 58; x += 3) k.box("limewash", x, 0.03, 0, 1.4, 0.02, 0.12, { solid: false, bevel: 0 });
  k.slab("gravel", -SIDE, -15.2, -0.02, 0.03, -6.6, 6.6, { solid: false, bevel: 0, tint: 0xe4e4e4 });
  busSides(k, () => bus(k, [0, 0, 0], Math.PI / 2, { tint: 0xf2c85a })); unseen(k, () => k.slab("panel", -5.2, 5.2, 2.8, 3, -1.24, 1.24, { bevel: 0 })); for (const s of [-1, 1]) takeoff(k, [-4.6, s * 1.16], [4.6, s * 1.16], 3);
  signboard({ k, side: "z-", at: -1.26 }, "THE NEW ESTATE", 1.4, 2.62, 0.22, { board: paint("paint", 0xf2c85a), ink: 0x8a3a2c });
  crane(k); billows(k); outlet(k); world(k);
}
/** The crane at the dead end. You run up its jib. */
const FOOT: V3 = [-18.2, 2.25, 0], TIP: V3 = [-1.2, 13.5, 0];
function crane(k: Kit) {
  const Y = paint("paint", 0xf0b030), dark = paint("tyre", 0x3a3c40); for (const s of [-1, 1]) { k.box("tyre", -19.4, 0, s * 1.55, 5, 0.95, 0.7, { tint: 0x45484c, bevel: 0.2 }); }
  craneMarks(k, () => { for (const s of [-1, 1]) for (let i = 0; i < 6; i++) k.cyl("plating", -21.3 + i * 0.77, 0.38, s * 1.55 - 0.37, 0.24, 0.24, 0.74, 10, { pitch: Math.PI / 2, solid: false, tint: 0x8a8e90 }); }, 0xf0b030);
  k.box("paint", -19.4, 0.5, 0, 3, 0.5, 2.5, { tint: dark.tint }); k.slab("paint", -21.8, -17.6, 1, 2.2, -1.5, 1.5, { tint: Y.tint, bevel: 0.05 }); k.slab("plating", -22.6, -21.5, 1.05, 2.9, -1.6, 1.6, { tint: 0x5a5e62, bevel: 0.05 }); k.slab("tread", -21.5, -17.7, 2.2, 2.225, -1.4, 1.4, { solid: false, bevel: 0 });
  k.slab("paint", -19, -17.6, 2.2, 3.8, 0.75, 1.6, { tint: Y.tint, bevel: 0.06 }); k.box("glass", -18.3, 2.6, 1.61, 1.1, 0.95, 0.02, { solid: false, bevel: 0 }); k.box("glass", -17.59, 2.6, 1.17, 0.02, 0.95, 0.65, { solid: false, bevel: 0 });
  signboard({ k, side: "z+", at: 1.5 }, "MIND YOUR HEAD", -18.75, 1.42, 0.17, { board: Y, ink: 0x333333 }); signboard({ k, side: "z-", at: -1.5 }, "MIND YOUR HEAD", -18.75, 1.42, 0.17, { board: Y, ink: 0x333333 });
  // up onto the tracks and the deck from either side
  for (const s of [-1, 1]) { k.box("wood", -20.6, 0, s * 2.7, 1.4, 0.5, 1, { tint: 0xc8a880 }); k.box("wood", -20.6, 0.95, s * 1.75, 1.2, 0.55, 0.5, { tint: 0xc8a880 }); }
  ramp(k, FOOT, TIP, 1.3, { rails: "iron", tint: 0xf0b030, m: paint("tread", 0xf4e0b0), cleats: true });
  const at = (t: number, dy: number, z: number): V3 => [FOOT[0] + (TIP[0] - FOOT[0]) * t, FOOT[1] + (TIP[1] - FOOT[1]) * t + dy, z], n = 13; for (const z of [-0.62, 0.62]) { beam(k, Y, at(0, -0.1, z), at(1, -0.1, z), 0.1); beam(k, Y, at(0, -0.2, z * 0.6), at(0.12, -1, z), 0.09); beam(k, Y, at(0.12, -1, z), at(0.9, -0.9, z), 0.09); beam(k, Y, at(0.9, -0.9, z), at(1, -0.1, z), 0.09); for (let i = 1; i < n; i++) beam(k, Y, at(i / n, i % 2 ? -0.95 : -0.1, z), at((i + 1) / n, i % 2 ? -0.1 : -0.95, z), 0.05); }
  landing(k, TIP[0] - 0.1, TIP[0] + 1.5, TIP[1], -0.65, 0.65, { rails: ["x1"], tint: 0xf0b030 }); k.cyl("plating", TIP[0] + 1.2, TIP[1] - 0.6, -0.2, 0.42, 0.42, 0.4, 16, { pitch: Math.PI / 2, solid: false, tint: 0x5a5e62 });
  for (const z of [-1.2, 1.2]) { beam(k, Y, [-21.8, 2.2, z], [-21, 6, z * 0.7], 0.14); beam(k, Y, [-19.8, 2.2, z], [-21, 6, z * 0.7], 0.1); k.cable([-21, 6, z * 0.7], at(0.97, 1, z * 0.55), 0.25, 0.03); } beam(k, Y, [-21, 6, -0.85], [-21, 6, 0.85], 0.14);
}
/** Number three. It has a roof, a sofa and nowhere to be. High enough that you can jump between the van and the bus under it. */
const HANG = 7.4;
function billows(k: Kit) {
  const st: Style = { ...home, wall: paint("siding", BUTTER), upper: undefined, base: undefined, storey: 2.7, thick: 0.18, window: { ...home.window, w: 1.4, h: 1.2, shutters: [CORAL] }, roof: { kind: "gable", m: paint("slate", 0x9ad0c8), pitch: 0.42, over: 0.3 } };
  place(k, { x: 0, z: 0, yaw: 0.32 }, () => {
    hangingRoom(k, HANG, () => building(k, { x0: -3.4, x1: 3.4, z0: -2.5, z1: 2.5, y: HANG, floors: 1, style: st, ridge: "x", doors: [["z-", -1.2], ["z+", 1.2]], windows: [["x-", 0], ["x+", 0]], blank: ["z-", "z+"], dress: [null] }));
    item(k, "sofa", 2, HANG, -2.3, 0); item(k, "cabinet", -2.2, HANG, 2.3, Math.PI); pendant(k, 0, HANG + 2.4, 0, 0.3, 14, TEAL); k.box("carpet", 0, HANG + 0.012, 0, 2.8, 0.015, 1.9, { solid: false, tint: 0xf0b0a0 });
    for (const s of [-1, 1]) { k.slab("wood", -3.5, 3.5, HANG - 0.55, HANG - 0.3, s * 1.8 - 0.12, s * 1.8 + 0.12, { tint: 0xc8a880 }); for (const x of [-2.9, 2.9]) { k.cable([x, HANG - 0.5, s * 2.72], [x, HANG + 2.9, s * 2.86], 0, 0.03); k.cable([x, HANG + 2.9, s * 2.86], [0, TIP[1] - 0.6, 0], 0, 0.03); } signboard({ k, side: s > 0 ? "z+" : "z-", at: s * 2.5 }, s > 0 ? "PLOT 3" : "THIS WAY UP", s * -1.5, HANG + 1.3, 0.34, { board: paint("wood", CORAL) }); }
    hanging(k, HANG); for (const x of [-3.2, -2.2]) k.box("tanBrick", x, HANG - 0.55, 2.2, 0.4, 0.2, 0.2, { solid: false }); chimney(k, 2.6, HANG + 2.9, 0.9, 1.4, paint("tanBrick", 0xf4e0d0), 0.6, 0.6);
  });
}
/** The end that's open: the sales kiosk, the ice cream van, the hoarding. */
function outlet(k: Kit) {
  van(k, [19.6, 0, 0], 0, { tint: 0xf8d8dc }); unseen(k, () => { k.cyl("paint", 19.6, 2.3, -1.2, 0.05, 0.3, 0.6, 12, { solid: false, tint: 0xe0a860 }); k.dome("paint", 19.6, 2.9, -1.2, 0.34, 1.1, 0xfff4ec, false); for (const s of [-1, 1]) signboard({ k, side: s > 0 ? "x+" : "x-", at: 19.6 + s * 0.97 }, "ICES", -0.9, 1.3, 0.36, { board: paint("paint", CORAL) }); }); ices(k, 19.6, -0.9);
  for (const s of [-1, 1]) { fence(k, flat, [[21.8, s * 3.4], [21.8, s * 6.4]], { kind: "picket", worn: 0 }); k.prop("concrete_road_barrier", 22.4, 0, s * 1.6, Math.PI / 2); k.prop("trashbag", 17.4, 0, s * 5.7, 1); bench(k, [13.6, 0.03, s * 5.6], s > 0 ? Math.PI : 0, WHITE); }
  for (const s of [-1, 1]) { k.prop("wooden_crate_02", -14.6, 0, s * 4, 0.3); k.prop("wooden_crate_02", -15.6, 0, s * 4.2, 0.1); k.prop("wooden_crate_01", -15, 0.45, s * 4.1, 0.6); bricks(k, -21.55, s * 4.6, () => { for (let i = 0; i < 4; i++) k.box("tanBrick", -22 + (i % 2) * 0.9, Math.floor(i / 2) * 0.5, s * 4.6, 0.85, 0.48, 0.85, { yaw: i * 0.05, tint: 0xf4e0d0 }); }); }
  // the hoarding over the road out
  for (const z of [-5, 5]) for (const x of [24.2, 25]) k.box("wood", x, 0, z, 0.2, x > 24.5 ? 4 : 7.4, 0.2, { tint: 0xf4ece0 }); k.slab("siding", 24.1, 24.25, 3.7, 7.6, -6, 6, { bevel: 0, tint: 0x8fd0d0 }); k.slab("wood", 24, 24.3, 3.5, 3.72, -6.15, 6.15, { tint: WHITE }); k.slab("wood", 24, 24.3, 7.6, 7.8, -6.15, 6.15, { tint: WHITE }); signboard({ k, side: "x-", at: 24.1 }, "HAPPY ACRES", 0, 5.6, 1, { board: paint("wood", CORAL) }); signboard({ k, side: "x-", at: 24.1 }, "ALL MOD CONS", 0, 4.3, 0.55, { board: paint("wood", TEAL) });
}
function world(k: Kit) {
  // the ground goes on, and so does the estate: the same house, over and over, which is rather the point
  for (const [a, b, c, d] of around([-150, 150, -150, 150], [[-SIDE, SIDE, -END, END]])) k.slab("grass", a, b, -0.6, -0.06, c, d, { bevel: 0, solid: false });
  const paints = [0xf4dc94, 0xa8dcd0, 0xf4b4a4, 0xc8d8f0, 0xe4e8b8, 0xf0e0d0]; let i = 0; const one = (x: number, z: number, faces: ("x+" | "x-" | "z+" | "z-")[], ridge: "x" | "z") => { const w = ridge === "x" ? 5.5 : 4.4, d = ridge === "x" ? 4.4 : 5.5, tint = paints[i % paints.length]!; shutters(k, mass(k, { x0: x - w, x1: x + w, z0: z - d, z1: z + d, floors: 2, style: { ...home, window: { ...home.window, shutters: [0] }, wall: paint("siding", tint), roof: { ...home.roof, m: paint("slate", [0xb8d0d4, 0xe8b8a4, 0xc8c8c0][i % 3]!) } }, faces, ridge, chimneys: [[x + 2, z + 1]] }).fronts, [TEAL, 0xb85048, 0x3a6a8a, 0x5a8a50][i % 4]!); i++; };
  for (const s of [-1, 1]) { for (const z of [-27, -13, 13, 27]) one(s * 33, z, [s > 0 ? "x-" : "x+", "z-", "z+"], "z"); for (const x of [-15, 0, 15]) one(x, s * 47, [s > 0 ? "z-" : "z+", "x-", "x+"], "x"); one(48, s * 13, ["x-", s > 0 ? "z-" : "z+"], "x"); }
  for (const [x, z] of [[-29, -5], [-29, 6], [27, 20], [-27, -20], [8, 41], [-8, -41], [40, -10], [40, 10], [-40, 0]] as V2[]) broadleaf(k, [x, 0, z], { h: k.rand(7, 10), far: false, tint: k.pick([0xffffff, 0xf4e8c0]) });
  horizon(k, "hills", { r: 150, high: 0.7 });
  hedge(k, [-SIDE, 0, -3], [-SIDE, 0, 3], { h: 2.7, w: 1.1 }); for (const s of [-1, 1]) core(k, [s * SIDE, 0, -END], [s * SIDE, 0, END], 0.5, 2.7, "grass");
  for (const s of [-1, 1]) { k.clip(Math.min(s * (SIDE + 0.3), s * (SIDE + 3)), Math.max(s * (SIDE + 0.3), s * (SIDE + 3)), LOW - 1, 27, -END - 3, END + 3); k.clip(-SIDE - 3, SIDE + 3, -1, 27, Math.min(s * (END + 0.3), s * (END + 3)), Math.max(s * (END + 0.3), s * (END + 3))); } k.clip(-SIDE - 3, SIDE + 3, 26, 27, -END - 3, END + 3);
}

// ---------------------------------------------------------------- bots
function fights(h: { main: Built; garage: Built }) {
  const far = { marksman: true }; plan.guard(h.main.windows[1]!.filter((w) => w.out[1] < 0), far); plan.guard(h.main.windows[0]!); plan.guard(h.main.doors[0]!.slice(0, 1));
  plan.row(UP, {}, [-4.6, 11.4, -4.6, 9.9], [10.6, 14.6, 10, 13.8], [6.6, 14.8, 6.6, 13.9]); plan.row(UP - 0.1, far, [-13.9, 15.6, -14.5, 13.5]);
  plan.row(0, {}, [-7.9, 10.6, -7.6, 10.1], [-13.6, 10.6, -15.4, 10.2], [-20.6, 10.6, -17.4, 10], [7, 10.6, 6.9, 8.4], [11, 10.4, 11, 7.6], [13.4, 10.6, 15.6, 10.4], [20.8, 10.4, 17.8, 10.2], [-12, 7.6, -12, 5.6], [2.6, 6.8, 3, 5], [17.4, 19.6, 19.8, 18.6], [-18.6, 24.4, -17, 23.4], [14.6, 24.4, 16, 23.4], [-12, 21.6, -12, 18], [13, 20.4, 13, 17.6]);
  plan.row(LOW, {}, [15.6, 5, 15.6, 2.2], [9, 2, 6, 0.4], [16.6, 21, 16.2, 15]);
}
/** A surface with a handful of faces costs as much to draw as a whole street: those go in with the nearest thing to them, and empty ones go. */
function fold(k: Kit) {
  for (const [from, to] of [["shipPaint", "paint"], ["granite", "concrete"], ["panel", "enamel"], ["thatch", "bark"]] as const) {
    const a = k.batches.get(from), b = k.batches.get(to); if (!a || !b) continue; const base = b.pos.length / 3; for (const key of ["pos", "nor", "col", "uv"] as const) for (const v of a[key]) b[key].push(v); for (const i of a.idx) b.idx.push(base + i); k.batches.delete(from);
  }
  for (const [s, b] of k.batches) if (!b.idx.length) k.batches.delete(s);
}
const across = (l: V3[]): V3[] => [...l, ...l.map((p) => plan.twinOf(p)).reverse()];
const map: MapPlan = {
  id: "showhome", sound: { music: "rooftops", bed: "rooftops" }, ...lit("highNoon", 1.75, { saturation: 1.14 }),
  bounds: { min: [-SIDE, LOW - 1.4, -END], max: [SIDE, 15, END] }, uniform: { enemy: 0xd8533a, friend: 0x2f8f98 },
  lanes: plan.lanes(
    across([[-7, 0, 34], [-7, 0, 25], [-5.6, 0, 23], [-5.6, 0, 20], [-2.7, 0, 14], [-2.7, 0, 10], [-8, 0, 8], [-8.6, 0, 2]]),
    across([[8, 0, 31], [10, 0, 24], [9.4, 0, 20], [8.4, 0, 15], [7, 0, 11.6], [6.6, 0, 5], [7.6, 0, 2]]),
    [[-12, 0, 30], [-16.5, 0, 25], [-16.5, 0, 20], [-16.5, 0, 9], [-14, 0, 4], [-14, 0, -4], [-16.8, 0, -9.4], [-16.8, 0, -23], [-12, 0, -25]],
    across([[11, 0, 34], [16.2, 0, 33.6], [16.2, LOW, 26.4], [16.2, LOW, 14], [16.2, LOW, 2], [9, LOW, 0]]),
    across([[-7, 0, 25], [-5.6, 0, 20], [2, 0, 18.6], [4.4, 0, 20.9], [-1, UP, 20], [-6, UP, 18], [-6, UP, 15.6], [-2.7, UP, 14], [-2.7, 0, 10], [-8.6, 0, 2]]),
  ),
  spawns: plan.spawns([[-9, 0, 35], [-5, 0, 34], [0, 0, 34], [4, 0, 33.6], [6, 0, 30.6], [-8, 0, 30], [11.4, 0, 31]]),
  posts: plan.posts, menu: { pos: [15.5, 6.2, 12.5], look: [-6, 4.4, -5] },
  ambience: [{ cue: "wind", at: [0, 11, 0], radius: 40, gain: 0.35 }, { cue: "creak", at: [0, HANG, 0], radius: 16, gain: 0.7 }, { cue: "engine", at: [-20, 2, 0], radius: 14, gain: 0.4 }, { cue: "aircon", at: [0, LOW + 1, 0], radius: 12, gain: 0.4 }],
  build: (k) => { const made = plan.build(k, half, middle); fold(k); return made; },
};
export default map;
