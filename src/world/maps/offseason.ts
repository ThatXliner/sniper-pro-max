import type { Kit, MapPlan } from "../kit";
import { aerial, building, flatRoof, mass, STYLES, type Style } from "../parts/buildings";
import { beam, paint, pole, type Rect, type V3 } from "../parts/forms";
import { broadleaf, bush, clump, deadTree, hedge, pine, tufts } from "../parts/green";
import { boulder, ground, hemIn, horizon, noise, smooth } from "../parts/ground";
import { bulbs, poster, signboard } from "../parts/inside";
import { lowWall } from "../parts/masonry";
import { lit } from "../parts/moods";
import { Plan } from "../parts/plan";
import { bus, boxTruck, car, van } from "../parts/vehicles";
import { landing, rail, ramp, stairs, takeoff } from "../parts/ways";
import { barriers, bench, carousel, coaster, crates, fence, ferrisWheel, lampPost, stall, umbrella } from "../parts/yard";
import { coffin, goldfish, island, portrait, range, servery, tickets, turnstile, web } from "./offseason/rooms";
import { butted, type Gone, hides, spare } from "./offseason/shape";
import { counter, headstone, kiosk, photo, pumpHouse, tallEnough } from "./offseason/stalls";
import { chute, coasterCar, dodgem, helter, logBoat, planter, striker, swings, teacups } from "./offseason/rides";

/*
 * A theme park with nobody in it. The midway runs from gate to gate with the big wheel standing across the middle of it.
 * The rows of halls, the gates and the coaster are drawn once and turned half way round. The haunted house and the log flume face each other over the middle and each is the same from both ends.
 * Ways over: the midway; the roofs of the halls, and the broken arch between them; the back lanes behind the halls; the whole loop of the coaster; up the flume and under it, or through the house.
 */
const plan = new Plan("turn"), W = 47, L = 78, HALL = 4, HOUSE = 3.8, TOWER = 7, WHEEL = 12, /** floors sit this far over the tarmac, or the two flicker */ LIFT = 0.04;
const RED = 0xc8503c, TEAL = 0x3f8f94, CREAM = 0xf2e6cc, GOLD = 0xd8a43a, ROSE = 0xd88a80;

/** Half the loop, from the west platform over the big hill to the east one. The other half is this turned round. */
const HALF: V3[] = [[-42, 1.4, 5], [-42, 3.2, 15], [-41, 6.4, 25.5], [-37, 9.4, 36], [-28, 10.8, 44], [-16, 10, 47.4], [-4, 8.2, 47], [8, 7.2, 45], [18, 6.3, 41], [26.5, 5.4, 33], [27.5, 4.6, 24], [32, 3.9, 19], [39, 2.9, 15.6], [42, 1.6, 7.5], [42, 1.4, -5]];
const LOOP: V3[] = [...HALF.slice(0, -1), ...HALF.slice(0, -1).map((p): V3 => [-p[0], p[1], -p[2]])];

const fair = (wall: number, trim: number): Style => ({ ...STYLES.cottage, wall: paint("siding", wall), base: { ...paint("concrete", 0xc8c0b4), high: 0.35 }, trim: paint("wood", trim), frame: CREAM, inner: paint("siding", 0xf0e4cc), floor: paint("siding", 0xc0a888), storey: HALL, thick: 0.26, window: { kind: "shop", w: 1.7, h: 1.45, sill: 0.95, every: 3.3 }, door: { kind: "plank", w: 1.7, h: 2.5, tint: trim }, quoins: false, crown: "coping", roof: { kind: "flat", m: paint("tarRoof", 0xe8e4dc) } });

const hills = (x: number, z: number) => { const s = z < 0 ? -1 : 1, u = x * s, v = z * s, /** dug level for the teacups, or their deck goes under on one side */ dug = smooth(6, 9, Math.hypot(u + 29, v - 30)); return dug * 1.9 * noise(u / 13 + 3, v / 13) * smooth(29, 36, Math.abs(x)) * smooth(17, 26, v) * (1 - smooth(56, 62, v)); };
/** Tarmac where people were meant to walk, worn through at the edges. */
const paved = (x: number, z: number) => { const a = Math.abs(x), b = Math.abs(z); return Math.max(1 - smooth(9, 11.5, a), (1 - smooth(20, 23, a)) * (1 - smooth(11, 14, b)), smooth(47, 49, b) * (1 - smooth(27, 30, a)) * (1 - smooth(66, 69, b))); };
/** Within the fence, or as good as. Nobody sees what lies on the ground past it. */
const near = (x: number, z: number) => (Math.abs(x) < W + 2 && Math.abs(z) < L + 2 ? 1 : 0);
const tarred = (x: number, z: number) => paved(x, z) * near(x, z) * (noise(x / 4 + 7, z / 4) > 0.8 ? 0.45 : 1);
const land = ground({
  x: [-W - 1, W + 1], z: [-L - 1, L + 1], height: hills, s: "meadow", tint: 0xf0e8d0, beyond: 150, steep: null,
  patches: [
    { s: "asphalt", tint: 0xe8e0d8, where: tarred },
    { s: "gravel", tint: 0xf0e0c8, where: (x, z) => (1 - smooth(1.5, 3, Math.abs(Math.abs(x) - 25.5 - 2.5 * Math.sin(z / 11)))) * smooth(10, 14, Math.abs(z)) * 0.9 * near(x, z) },
    { s: "leafLitter", where: (x, z) => near(x, z) * smooth(0.55, 0.75, noise(x / 7, z / 7 + 20)) * smooth(28, 33, Math.abs(x)) * 0.85 },
  ],
});

/** Striped cloth along a shop front, faded and a bit torn. */
function awning(k: Kit, x: number, out: 1 | -1, z0: number, z1: number, tint: number) { k.drape([x, 3.25, z0], [x, 3.25, z1], [x + out * 1.5, 2.62, z1], [x + out * 1.5, 2.55, z0], 0.05, [tint, CREAM], Math.round((z1 - z0) / 0.55)); for (const z of [z0 + 0.05, z1 - 0.05]) beam(k, paint("enamel", 0x8a9094), [x, 2.5, z], [x + out * 1.48, 2.62, z], 0.035); }

function half(k: Kit) {
  const a = plan.by(TEAL, RED), b = plan.by(GOLD, ROSE), c = plan.by(ROSE, TEAL);
  // ---- west row: the arcade, an alley, the shooting gallery
  const arcade = shop(k, { x0: -19.8, x1: -9.5, z0: 14.5, z1: 28, y: LIFT, floors: 1, style: fair(plan.by(0x9fd0cc, 0xe8b0a0), a), doors: [["x+", 18], ["x+", 25], ["x-", 21.5], ["z+", -14.5]], windows: [["z-", -14.5, 0, { w: 1.7 }]], blank: ["z-"], stairs: [{ side: "x-", from: 26.9, toward: "-" }], dress: ["shop"], gaps: [["z+", -13, 4], ["x+", 23.2, 2.6], ["z-", -12.4, 2.4]] });
  const gallery = shop(k, { x0: -18.5, x1: -9.5, z0: 30.8, z1: 40.5, y: LIFT, floors: 1, style: fair(plan.by(0xf0d890, 0xa8d0b0), b), doors: [["x+", 38], ["x-", 32.3], ["z-", -14.5]], windows: [["x+", 33.4, 0, { w: 2.4 }]], dress: ["store"], gaps: [["z-", -13, 4], ["x+", 35.6, 3], ["x-", 34.6, 1.8]] });
  stairs(k, -19.35, 0, 41.2, "z-", 1.6, HALL, { kind: "open", rails: [-1], rail: "wood", m: paint("siding", 0xc0a888) }); landing(k, -20.15, -18.5, HALL, 33.6, 35.55, { kind: "wood", rails: ["x0", "z0"], legs: 0 });
  takeoff(k, [-14.8, 27.85], [-11.2, 27.85], HALL); takeoff(k, [-14.8, 30.95], [-11.2, 30.95], HALL);
  awning(k, -9.45, 1, 16.4, 19.6, a); awning(k, -9.45, 1, 23.4, 26.6, a); awning(k, -9.45, 1, 32, 34.8, b);
  signboard({ k, side: "x+", at: -9.4 }, plan.by("PENNY ARCADE", "HALL OF MIRRORS"), 18.1, 3.55, 0.5, { board: paint("wood", a) }); signboard({ k, side: "x+", at: -9.4 }, plan.by("WIN A GOLDFISH", "TIN CAN ALLEY"), 36.2, 3.5, 0.42, { board: paint("wood", plan.by(0x8a5a30, 0x3a6a5a)) });
  // ---- east row: the dodgems, open on all sides, and the café behind them
  dodgems(k); stairs(k, 23.95, 0, 14.9, "z+", 1.6, HALL, { kind: "open", rails: [-1], rail: "wood", m: paint("siding", 0xc0a888) }); landing(k, 23, 24.75, HALL, 20.55, 23.4, { kind: "wood", rails: ["x1", "z1"], legs: 0 }); const cafe = shop(k, { x0: 9.5, x1: 19, z0: 29.2, z1: 38.4, y: LIFT, floors: 1, style: fair(plan.by(0xf0c0b4, 0xa8ccd8), c), doors: [["x-", 32], ["x+", 34], ["z-", 12.4]], windows: [["x-", 36, 0, { w: 2.2 }]], stairs: [{ side: "z+", from: 10.5, toward: "+" }], dress: ["tavern"], gaps: [["z-", 16.6, 3.2], ["x+", 34, 2.6]] });
  takeoff(k, [15.2, 29.35], [18, 29.35], HALL); awning(k, 9.45, -1, 30.6, 33.4, c); awning(k, 9.45, -1, 34.6, 37.4, c); signboard({ k, side: "x-", at: 9.4 }, plan.by("CHIPS AND TEA", "HOT DONUTS"), 34, 3.55, 0.5, { board: paint("wood", plan.by(0x9a4038, 0x2f5f7a)) });
  // ---- what's in them
  island(k, -14.5, LIFT, 23.6, plan.by(false, true)); range(k, -18.22, LIFT, 35.15, Math.PI / 2, plan.by(false, true)); goldfish(k, -11, 2.7, 34.6, -Math.PI / 2, 6); servery(k, 14.5, LIFT, 29.47, 0, plan.by(false, true));
  // ---- the arch over the midway. The middle fell out of it
  for (const e of [-1, 1] as const) { const x0 = e < 0 ? -9.5 : 1.5, x1 = e < 0 ? -1.5 : 9.5; landing(k, x0, x1, HALL, 22, 24.4, { kind: "wood", legs: 0 }); takeoff(k, [e * 1.62, 22.2], [e * 1.62, 24.2], HALL); for (const z of [22, 24.4]) beam(k, paint("paint", a), [e * 9.4, HALL - 0.35, z], [e * 1.6, HALL - 0.35, z], 0.1, 0.4); }
  signboard({ k, side: "z-", at: 21.92 }, plan.by("SEE YOU", "COME"), -5.4, HALL - 0.62, 0.55, { board: paint("wood", RED) }); signboard({ k, side: "z-", at: 21.92 }, plan.by("IN SPRING", "ON IN"), 5.4, HALL - 0.62, 0.55, { board: paint("wood", RED) }); signboard({ k, side: "z+", at: 24.48 }, plan.by("THRILLS", "MILD"), -5.4, HALL - 0.62, 0.55, { board: paint("wood", TEAL) }); signboard({ k, side: "z+", at: 24.48 }, plan.by("AND SPILLS", "PERIL"), 5.4, HALL - 0.62, 0.55, { board: paint("wood", TEAL) });
  k.box("wood", 0.6, 0.02, 25.6, 2.6, 0.12, 0.5, { yaw: 0.5, tint: RED, solid: false }); k.box("wood", -0.5, 0.02, 21.2, 1.8, 0.1, 0.3, { yaw: -0.9, tint: 0xc8b090, solid: false });
  // ---- the round thing in the midway, and what's left standing about
  if (plan.by(true, false)) carousel(k, [4.4, 0, 39.4], { tints: [RED, CREAM] }); else swings(k, 4.4, 0, 39.4);
  stall(k, [-4.2, 0, 34], -Math.PI / 2, { tints: [a, CREAM], wares: "none" }); stall(k, [4.6, 0, 17.2], Math.PI / 2, { tints: [b, CREAM], wares: "none" }); kiosk(k, -4.6, 14.4, c); k.prop("plastic_crate_02", -3, 0, 33.2, 0.4);
  lowWall(k, [-7.6, 29], [-4.6, 29], 0); for (let x = -7.2; x < -4.6; x += 0.9) bush(k, [x, 0.7, 29], { r: 0.45, tint: 0xd8c890 }); bench(k, [7.6, 0, 28.4], -Math.PI / 2); bench(k, [-8.6, 0, 21.4], Math.PI / 2); k.prop("metal_trash_can", 8.4, 0, 30.2, 0.2); k.prop("metal_trash_can", -8.6, 0, 29.6, 1); k.prop("trashbag", -8.1, 0, 30, 1); barriers(k, level0, [[1.2, 27.6], [5.4, 28.2]], "striped");
  // the square under the wheel: beds gone to straw, a hammer game, the photo board
  planter(k, 5.4, 0, 10.4, 1.7, a); planter(k, -12.6, 0, 9.4, 1.5, b); for (let i = 0; i < 26; i++) { const t = i * 2.4, q = Math.sqrt(i / 26) * 1.3, own = i % 2 ? [5.4, 10.4] : [-12.6, 9.4]; clump(k, [own[0]! + Math.cos(t) * q, 0.98, own[1]! + Math.sin(t) * q], i % 3 ? "straw" : "flower", k.rand(0.6, 0.95)); }
  striker(k, -3.4, 0, 7.4, 2.6, c, plan.by(0, 1)); k.prop("CoffeeCart_01", 14.6, 0, 9.6, 2.4); umbrella(k, [18.6, 0, 11.4], { tints: [a, CREAM], tilt: 0.1 }); k.prop("outdoor_table_chair_set_01", 18.6, 0, 11.4, 0.4); k.prop("outdoor_table_chair_set_01", -16.4, 0, 11.6, 1.1); lowWall(k, [9.8, 12.8], [12.8, 12.8], 0); photo(k, -8.4, 0, 6.6, 0.5, plan.by(0, 1)); bench(k, [-8.8, 0, 11.6], 1.9); k.prop("trashbag", 1.6, 0, 9.2, 0.5); k.prop("cardboard_box_01", -6.6, 0, 9.8, 0.8); k.prop("old_tyre", 10.4, 0, 7.6, 0.2);
  for (const [x, z] of [[-8.7, 13], [8.7, 26.8], [-8.7, 43.4]] as const) lampPost(k, [x, 0, z], 0, { kind: "old", tint: 0x2f5f5c });
  string(k, [-9.5, 4.9, 31], [9.5, 4.9, 30], 18, 0.9, 5); string(k, [-9.5, 4.9, 40], [9.5, 4.9, 37], 18, 0.8, 5);
  // ---- the gate: over two storeys, with the ticket windows upstairs for some reason
  const gate = shop(k, { x0: -9, x1: 9, z0: 51.6, z1: 60.4, y: LIFT, floors: 2, style: { ...fair(plan.by(0xf4e8d0, 0xf4e8d0), a), storey: 3.6 }, doors: [["z-", 0, 0, { w: 3 }], ["z+", 0, 0, { w: 3 }], ["x-", 57], ["z-", 0, 1, { w: 1.7 }]], windows: [["z-", -5.6, 1], ["z-", 5.6, 1]], walls: [["z", -3, [54]], ["z", 3, [54]]], stairs: [{ side: "x+", from: 59.4, toward: "-" }], dress: ["office", "store"], clear: [[-2.6, 2.6, 51, 61]], gaps: [["z-", -5, 3], ["z-", 3, 2.4]] }), top = gate.y.at(-1)!;
  signboard({ k, side: "z-", at: 49.88 }, plan.by("WAY OUT", "NO WAY OUT"), 0, 2.84, 0.44, { board: paint("wood", RED) }); signboard({ k, side: "z+", at: 60.45 }, plan.by("WONDERLAND", "STAFF ONLY"), 0, 6.16, 1, { board: paint("wood", a) }); landing(k, -2.4, 2.4, 3.6, 49.9, 51.6, { kind: "wood", rails: ["x0", "x1"], legs: 0 }); aerial(k, 7.4, top, 58.6, 2.6);
  for (const x of [-8.4, 8.4]) { pole(k, paint("paint", CREAM), [x, top, 52.2], [x, top + 3.4, 52.2], 0.05); k.drape([x, top + 3.3, 52.2], [x, top + 2.2, 52.2], [x + 1.7, top + 2.1, 52.5], [x + 1.7, top + 3.2, 52.5], 0.1, [a]); }
  for (const e of [-1, 1]) { tickets(k, e * 2.87, LIFT, 57.4, (-e * Math.PI) / 2, plan.by(false, true)); turnstile(k, e * 2.3, LIFT, 55.7, e > 0 ? 0 : Math.PI); }
  // off the track and onto the gate's roof
  landing(k, -6.6, -3.4, 8.1, 47.85, 49, { kind: "wood", legs: 0 }); takeoff(k, [-6.4, 48.86], [-3.6, 48.86], 8.1);
  backWest(k, a, b); backEast(k, a, b); home(k);
  // ---- bots
  plan.guard(gate.windows[1]!); plan.guard(arcade.windows[0]!); plan.guard(gallery.windows[0]!); plan.guard(cafe.windows[0]!); plan.guard(arcade.doors[0]!.slice(0, 1)); plan.guard(cafe.doors[0]!.slice(0, 1));
  plan.line([-8, 51.7], [8, 51.7], top, [0, -1], 3, { marksman: true }); plan.line([-19, 14.7], [-10, 14.7], HALL, [0, -1], 2, { marksman: true }); plan.line([10, 14.7], [22, 14.7], HALL, [0, -1], 2);
  plan.row(0, {}, [-4.6, 17.4, -6.8, 16.4], [5.4, 19.6, 7.2, 18.4], [-6.2, 30.6, -8, 29.6], [-5.4, 36.4, -2, 35.6], [-25, 15.8, -23.4, 13], [5.4, 13, 7.8, 11.6], [-12.6, 11.8, -10.4, 10.6], [11.4, 13.8, 13.6, 13], [24.4, 15, 24.4, 12.6]);
}
const level0 = { y: () => 0 };

const DODGEM: Rect = [9.5, 23, 14.5, 26.4];
function dodgems(k: Kit) {
  const [x0, x1, z0, z1] = DODGEM, tint = plan.by(RED, GOLD), under = HALL - 0.3; k.slab("plating", x0, x1, -0.2, 0.06, z0, z1, { bevel: 0, tint: 0xc8ccd0 });
  flatRoof(k, { x0, x1, z0, z1, y: HALL, wall: paint("paint", tint), floor: paint("tarRoof", 0xe8e4dc), coping: paint("paint", CREAM), edge: "parapet", gaps: [["z+", 16.6, 3.2], ["x-", 23.2, 2.6], ["x+", 22, 3], ["z-", 13, 2.6]] });
  for (const x of [x0 + 0.3, (x0 + x1) / 2, x1 - 0.3]) for (const z of [z0 + 0.3, z1 - 0.3]) { k.cyl("paint", x, 0, z, 0.17, 0.15, under, 12, { tint: CREAM }); k.cyl("paint", x, 0.05, z, 0.26, 0.2, 0.5, 12, { tint, solid: false }); }
  for (const s of [z0, z1]) k.slab("paint", x0, x1, HALL - 0.85, HALL - 0.28, s - 0.08, s + 0.08, { tint, solid: false }); for (const s of [x0, x1]) k.slab("paint", s - 0.08, s + 0.08, HALL - 0.85, HALL - 0.28, z0, z1, { tint, solid: false });
  for (const [u0, u1, z] of [[x0 + 0.5, 14, z0 + 0.3], [18.5, x1 - 0.5, z0 + 0.3], [x0 + 0.5, 14, z1 - 0.3], [18.5, x1 - 0.5, z1 - 0.3]] as const) { k.slab("paint", u0, u1, 0, 0.42, z - 0.1, z + 0.1, { tint: CREAM }); rail(k, [u0, 0, z], [u1, 0, z], "iron", 0x9aa0a4); }
  takeoff(k, [15.2, z1 - 0.15], [18, z1 - 0.15], HALL); signboard({ k, side: "x-", at: x0 - 0.1 }, plan.by("DODGEMS", "SCOOTERS"), 18, HALL - 0.6, 0.55, { board: paint("wood", 0x2f4f6a) });
  const cars = [TEAL, RED, GOLD, 0x5a7ab0, ROSE, 0x4a8a5a]; ([[11.6, 17.4, 0.4], [14.8, 20.6, 2.2], [20.8, 16.6, -0.8], [18.4, 21.6, 1.4], [12.4, 23.8, -0.5], [21, 24.2, 3]] as const).forEach(([x, z, r], i) => dodgem(k, x, 0.06, z, r, cars[i]!, under));
  for (const [x, z] of [[13, 20.4], [19.6, 20.4]] as const) { k.box("lampWarm", x, under - 0.12, z, 1.2, 0.06, 0.16, { solid: false }); k.lamp([x, under - 1.5, z], 0xffc890, 16, 9); }
}

/** Behind the arcade: the teacups under the big hill of the coaster, and the woods coming back. */
function backWest(k: Kit, a: number, b: number) {
  teacups(k, -29, 0, 30, [a, b, CREAM], plan.by("TEA", "MORE TEA")); for (const [x, z] of [[-24, 18.6], [-23, 38.6]] as const) crates(k, land.at(x, z), 0.4, 4);
  k.prop("portable_generator", ...land.at(-21.4, 31.4), 1.4); k.prop("exterior_aircon_unit", -19.9, 0, 17.4, -Math.PI / 2); k.prop("trashbag", -20.6, 0, 24.6, 0.3); k.prop("trashbag", -20.4, 0, 25.4, 2);
  van(k, land.at(-24.4, 49.6), 1.2, { tint: 0xe8e0d0, worn: 0.6 }); lowWall(k, [-37.4, 20], [-34.2, 20.8], land.y(-36, 20) - 0.05); fence(k, land, [[-20, 41], [-25.6, 42.2]], { kind: "picket", worn: 0.7, tint: CREAM });
  // an umbrella garden nobody put away
  for (const [x, z] of [[-24.6, 24.4], [-34.6, 38.4]] as const) { const p = land.at(x, z); k.prop("wooden_picnic_table", ...p, x); umbrella(k, [p[0] + 0.1, p[1], p[2]], { tints: [a, CREAM], tilt: 0.12, shut: z > 30 }); }
}
/** Behind the dodgems: the helter-skelter, and lunch. */
function backEast(k: Kit, a: number, b: number) {
  const gaps = helter(k, 35, land.y(35, 38) - 0.1, 38, 8.4, [plan.by(0xf0dcb0, 0xb8dcd8), plan.by(RED, 0x2f6f8f)], land.y); plan.guard(gaps.filter((g) => g.out[1] < 0.2 && g.out[0] < 0.4), { every: 3, marksman: true });
  for (const [x, z, r] of [[23.6, 31.6, 0.3], [24.4, 45.2, 1.3], [30.6, 27.6, 0.9]] as const) k.prop("wooden_picnic_table", ...land.at(x, z), r); k.prop("CoffeeCart_01", ...land.at(21.4, 41.4), -0.6); crates(k, land.at(42.4, 31), -0.3, 5); crates(k, land.at(29, 47.8), 1, 3);
  signboard({ k, side: "x-", at: 31.3 }, "MIND YOUR HEAD", 34, 2.4, 0.3, { board: paint("wood", b) }); beam(k, paint("wood", 0xa8967c), [31.4, land.y(31.4, 34), 34], [31.4, 2.6, 34], 0.12, 0.12, true); fence(k, land, [[21, 43.6], [21.4, 48.2]], { kind: "picket", worn: 0.8, tint: CREAM });
  lowWall(k, [38.4, 24.4], [41.8, 24], land.y(40, 24) - 0.05); stall(k, land.at(28.4, 39.4), -Math.PI / 2, { tints: [a, CREAM], wares: "none" });
}

/** Where a team wakes: one lot in the car park, the other in the works yard. */
function home(k: Kit) {
  for (const s of [-1, 1]) { fence(k, land, [[s * 9, 58], [s * 17.5, 58]], { kind: "board", h: 2.6, tint: plan.by(0x6fa8a4, 0xd89a88), worn: 0.35 }); mass(k, { x0: s < 0 ? -37 : 27, x1: s < 0 ? -27 : 37, z0: 56.5, z1: 63, floors: 1, style: { ...STYLES.shed, wall: paint("corrugated", plan.by(0xb8d0cc, 0xe0c0b0)) }, faces: ["x-", "x+", "z-", "z+"], ridge: "x" }); fence(k, land, [[s * 37, 59.6], [s * W, 59.6]], { kind: "board", h: 2.6, tint: 0xc8bca8, worn: 0.5 }); poster({ k, side: "z-", at: 57.9 }, s < 0 ? "orbit" : "moth", s * 13.4, 1.4, 0.9); }
  if (plan.by(true, false)) { bus(k, [-15, 0, 71], 1.5, { tint: 0xd8a83a, worn: 0.6 }); car(k, [20, 0, 70.4], 0.1, { kind: "estate", worn: 0.7, flat: true }); car(k, [26.4, 0, 70], -0.05, { kind: "hatch", worn: 0.4 }); car(k, [-30, 0, 70.6], 0.2, { kind: "saloon", worn: 0.8, flat: true }); }
  else { boxTruck(k, [-15, 0, 71], 1.5, { tint: 0xc8503c, worn: 0.6, open: true }); for (const [x, z, r] of [[20, 70.4, 0.3], [25.6, 71.4, 1.6]] as const) dodgem(k, x, 0, z, r, k.pick([TEAL, GOLD]), 1.1); van(k, [-30, 0, 70.6], 0.2, { tint: 0x8aa0a8, worn: 0.7 }); logBoat(k, [29.6, 0, 69], 0.5); }
  k.slab("limewash", -9, 9, 0, 0.012, 65.4, 65.55, { solid: false, bevel: 0 }); crates(k, [12, 0, 66], 0.5, 5); crates(k, [-22.6, 0, 65.4], 0.2, 4); k.prop("concrete_road_barrier", 3.6, 0, 64.6, 0.1); k.prop("concrete_road_barrier", -4, 0, 65, -0.2); for (const x of [-6, 16]) lampPost(k, [x, 0, 74], Math.PI, { kind: "twin" });
}

// ---------------------------------------------------------------- what nobody can see
/** The fence round the edge: its back and foot, the tops of the planks, the ends of the rails in the posts, and the edges of planks that lean shut. */
const unseenFence = (shut: Set<number>): Gone => (s, x, _y, z, nx, ny, nz, long, i) => { const end = L - Math.abs(z) < W - Math.abs(x), off = Math.abs(end ? Math.abs(z) - L : Math.abs(x) - W); return ny < -0.9 || (end ? nz * Math.sign(z) : nx * Math.sign(x)) > 0.5 || shut.has(i) || (s === "wood" && ((ny > 0.9 && off > 0.02 && off < 0.05 && long < 0.5) || (long < 0.12 && Math.abs(ny) < 0.3))); };
/** Ends of beams that run into others, the bottom of the rails, and what lies against the deck. */
const unseenTrack: Gone = (s, _x, _y, _z, _nx, ny, _nz, long) => (s === "siding" ? long < 0.24 || (ny > 0.8 && long < 1.35) : s === "paint" && ny < -0.8);
/** The ends of rods and lamp cases, which are sunk in what holds them up. */
const unseenEnds: Gone = (s, _x, _y, _z, _nx, ny, _nz, long) => long < 0.15 && ((s === "enamel" && Math.abs(ny) < 0.9) || (s === "lampWarm" && ny > -0.9));
const string = (k: Kit, a: V3, b: V3, n: number, sag: number, power: number) => hides(k, () => bulbs(k, a, b, n, sag, power), (s, _x, _y, _z, _nx, ny, _nz, long) => s === "rubber" && (ny < -0.9 || long < 0.03));
const shop = (k: Kit, b: Parameters<typeof building>[1]) => hides(k, () => building(k, b), unseenEnds);
/** Tarmac without holes over a whole square of the ground, which is 2 m across. */
const sealed = (x: number, z: number) => [0, 2].every((u) => [0, 2].every((v) => tarred(x + u, z + v) > 0.9999));
/** Undersides on the ground, the far slope and the foot of the hills, the plain they stand on, and meadow under tarmac that has no holes in it. */
const unseenAnywhere: Gone = (s, x, y, z, nx, ny, nz) => (ny < -0.9 && y < 0.12) || (s === "meadow" && (Math.hypot(x, z) > 188 ? nx * x + nz * z > 0.05 * Math.hypot(x, z) || (ny > 0.99 && y < 1 && Math.hypot(x, z) > 245) || (y < 2 && Math.hypot(x, z) > 355) : Math.abs(x) < 30 && Math.abs(z) < 80 && sealed(Math.floor(x / 2) * 2, Math.floor(z / 2) * 2)));

// ---------------------------------------------------------------- the middle
function middle(k: Kit) {
  land.build(k); hides(k, () => coaster(k, land, LOOP, { closed: true, tint: 0xf0e8d8, rail: RED }), unseenTrack);
  hides(k, () => ferrisWheel(k, [0, 0, 0], Math.PI / 2, { r: WHEEL, cars: 12, tint: 0xf4ece0 }), (s, _x, _y, _z, _nx, ny, _nz, long) => s === "paint" && long < 0.15 && Math.abs(ny) < 0.9);
  // the high cars are boarded up at the ends for the winter, so whoever sits up there sees the midway and little else
  for (let i = 1; i < 6; i++) { const a = (i / 12) * Math.PI * 2, x = Math.cos(a) * WHEEL, y = WHEEL + 2.3 + Math.sin(a) * WHEEL - 1.75; for (const e of [-1, 1]) for (let j = 0; j < 3; j++) k.box("woodLight", x + e * 0.62, y + 0.72 + j * 0.31, 0, 0.05, 0.29, 1.3, { tint: [0xd8c4a0, 0xc8b08c, 0xe0ccaa][(i + j) % 3]!, bevel: 0, roll: 0 }); }
  for (const e of [-1, 1] as const) { counter(k, e * 3.6, 0, e, e > 0 ? "NO DOGS" : "ONE AT A TIME"); k.prop("wooden_crate_02", e * 4.4, 0, e * 1.4, 0.3); fence(k, level0, [[e * 6.4, -1.6], [e * 6.4, 1.6]], { kind: "iron", h: 1 }); }
  haunted(k); flume(k); platforms(k); wood(k);
  hemIn(k, [-W, W], [-L, L], 44); const from = k.batches.get("wood")?.idx.length ?? 0, shut = new Set<number>(); hides(k, () => { fence(k, land, [[-W, -L], [W, -L], [W, L], [-W, L], [-W, -L]], { kind: "board", h: 3, tint: 0xb8ac98, worn: 0.4 }); for (const i of butted(k, from, W, L)) shut.add(i); }, unseenFence(shut)); horizon(k, "hills", { r: 190, y: -4 });
}

function haunted(k: Kit) {
  const st: Style = { ...STYLES.tenement, wall: paint("siding", 0x8a8098), upper: paint("siding", 0x9a90a8), base: { ...paint("blocks", 0x9a949c), high: 0.6 }, trim: paint("wood", 0x5a5068), frame: 0x4a4258, inner: paint("rosePlaster", 0xc8b0b8), floor: paint("siding", 0xa89080), storey: HOUSE, window: { kind: "sash", w: 1.2, h: 1.8, sill: 0.9, every: 3 }, door: { kind: "panel", w: 1.7, h: 2.6, tint: 0x4a3a50 }, crown: "brackets", roof: { kind: "flat", m: paint("slate", 0xe0dce8) } };
  const h = shop(k, { x0: -37, x1: -22, z0: -10, z1: 10, y: LIFT, floors: 2, style: st, doors: [["x+", 0, 0, { w: 2.4 }], ["z+", -25], ["z-", -25], ["x-", 0], ["z+", -33, 1], ["z-", -33, 1]], balconies: [["x+", 0, 1]], windows: [["x+", -6, 1], ["x+", 6, 1], ["z+", -27.6, 1], ["z-", -27.6, 1]], walls: [["z", -29, [-6, 6]], ["z", -29, [-6, 0, 6], 1]], stairs: [{ side: "x-", from: 8.9, toward: "-", floors: [0, 1] }, { side: "x-", from: -1.4, toward: "-", floors: [1, 2] }], dress: ["home", "bedroom"], gaps: [["x+", 0, 2.4], ["z+", -27, 2.4], ["z-", -27, 2.4]], lit: 0.25 });
  const top = h.y.at(-1)!; signboard({ k, side: "x+", at: -21.52 }, "HOUSE OF MILD PERIL", 0, 7.0, 0.75, { board: paint("wood", 0x3a3048), ink: 0xf0d080 });
  for (const e of [-1, 1]) {
    coffin(k, -28.87, LIFT, e * 2.3, Math.PI / 2, e > 0); for (const [z, y, r] of [[0.75, 1.9, 0.05], [3.95, 1.75, -0.08], [8.3, 1.85, 0.03]] as const) portrait(k, -28.86, LIFT + y, e * z, Math.PI / 2, r * e); for (const [z, r] of [[2.4, -0.06], [3.6, 0.04], [8.4, 0.1]] as const) portrait(k, -28.86, HOUSE + LIFT + 1.75, e * z, Math.PI / 2, r * e);
    for (const y of [HOUSE - 0.17, HOUSE * 2 - 0.17]) { web(k, [-22.3, y, e * 9.7], [-1, 0, 0], [0, 0, -e], 1.1); web(k, [-28.85, y, e * 9.7], [1, 0, 0], [0, 0, -e], 0.8); }
  }
  // two crooked turrets on the front, and something looking out of one of them
  for (const e of [-1, 1]) { const x = -23.6, z = e * 8.3; k.cyl("siding", x, top, z, 1.5, 1.6, 2.6, 8, { tint: 0x8a8098 }); k.cyl("slate", x, top + 2.6, z, 2.1, 0.06, 3.8, 8, { tint: 0xb0a8c0, roll: e * 0.04 }); k.box("winWarm", x + 1.5, top + 0.9, z, 0.08, 1, 0.6, { solid: false, bevel: 0 }); k.box("wood", x + 1.52, top + 0.8, z, 0.08, 1.2, 0.1, { solid: false, tint: 0x4a4258 }); }
  // fire escapes: the back rooms come out on stairs, one of them over to the coaster
  for (const e of [-1, 1] as const) { const z0 = e > 0 ? 10 : -12.2; landing(k, -35, -29.6, HOUSE, z0, z0 + 2.2, { kind: "wood", rails: e > 0 ? ["z1"] : ["z0"], legs: 0 }); stairs(k, -29.6 + HOUSE * 1.42, 0, e * 11.1, "x-", 1.7, HOUSE, { kind: "open", rails: [e > 0 ? 1 : -1], rail: "wood", m: paint("wood", 0xb09878) }); }
  for (const e of [-1, 1]) { deadTree(k, [-18.4, 0, e * 9.4], { h: 6.5 }); k.prop("concrete_cat_statue", -21, 0, e * 2.4, 1.57); ([[-19.8, 5], [-18.4, 6.6], [-20.4, 7.2]] as const).forEach(([x, z], i) => headstone(k, [x, -0.05, e * z], e * 0.1 * z, 0.05 * e, i + (e > 0 ? 3 : 0))); fence(k, level0, [[-16.6, e * 2.2], [-16.6, e * 9]], { kind: "iron", h: 1.05 }); }
  plan.guard(h.windows[1]!); plan.guard(h.doors[0]!.slice(1, 3)); plan.line([-22.2, 2], [-22.2, 8], top, [1, 0], 1, { marksman: true }); plan.line([-22.2, -8], [-22.2, -2], top, [1, 0], 1, { marksman: true }); for (const e of [-1, 1]) plan.row(top, {}, [-30, e * 7, -27, e * 9.4]);
}

/** The log flume: a rock with a tower in it, two lifts up the back, one big drop to the midway, and a cave underneath. */
function flume(k: Kit) {
  const rock = { tint: 0xe8d8c0 }; landing(k, 31.6, 39, TOWER, -3.6, 3.6, { kind: "wood", rails: ["x1"] }); chute(k, 0, 31.7, TOWER, 17.2, 0.35, 2.6);
  for (const e of [-1, 1]) { rail(k, [31.65, TOWER, e * 1.6], [31.65, TOWER, e * 3.55], "wood"); rail(k, [31.65, TOWER, e * 3.55], [36, TOWER, e * 3.55], "wood"); ramp(k, [37.4, 0, e * 13], [37.4, TOWER, e * 3.6], 1.9, { rails: "wood", cleats: true, m: paint("siding", 0xc0a888) }); }
  // walls of the cave under the tower, dressed as rock
  for (const [a, b] of [[31.4, 32.6], [35.8, 38.8]] as const) k.slab("greyRock", a, b, -0.3, TOWER - 0.35, -3.4, 3.4, { bevel: 0.2, ...rock }); k.slab("greyRock", 32.4, 36, 3.3, TOWER - 0.35, -3.3, 3.3, { bevel: 0.1, ...rock });
  for (const e of [-1, 1]) { for (const [x, z, r, h] of [[31.4, 4, 1.7, 4.6], [30.4, 2.6, 1.6, 3], [34.2, 4.2, 0.1, 0.1], [37.3, 4.7, 1.05, 4.3], [37.3, 7.3, 0.95, 2.7], [34.6, 9.4, 1.4, 1.7], [28.6, 7.6, 1.3, 1.5], [41, 11.4, 1.5, 1.6]] as const) if (r > 0.2) boulder(k, [x, 0, e * z], r, h, { s: "greyRock", tint: 0xe8d8c0 }); k.box("wood", 32.7, 0, e * 3.7, 0.3, 3.1, 0.3, { tint: 0xa8967c }); k.box("wood", 35.7, 0, e * 3.7, 0.3, 3.1, 0.3, { tint: 0xa8967c }); k.box("wood", 34.2, 3, e * 3.7, 3.7, 0.35, 0.35, { tint: 0xa8967c }); signboard({ k, side: e > 0 ? "z+" : "z-", at: e * 3.9 }, "OLD MINE", 34.2, 3.3, 0.4, { board: paint("wood", 0x6a4a34) }); pine(k, land.at(45.7, e * 1.4), { h: 7 }); }
  for (const z of [-1.6, 1.6]) { k.lamp([34.2, 2.1, z], 0xffb060, 20, 8); k.cyl("lampAmber", 34.2, 2.75, z, 0.1, 0.12, 0.14, 10, { solid: false }); k.cyl("enamel", 34.2, 2.88, z, 0.16, 0.08, 0.42, 10, { solid: false, tint: 0x2b3036 }); }
  // the splash pool
  for (const [a, b, c, d] of [[10.4, 17.8, -4.4, -4], [10.4, 17.8, 4, 4.4], [10.4, 10.8, -4, 4], [17.4, 17.8, -4, -1.5], [17.4, 17.8, 1.5, 4]] as Rect[]) { k.slab("blocks", a, b, -0.2, 0.62, c, d, { bevel: 0, tint: 0xd8d0c4 }); k.slab("paint", a - 0.05, b + 0.05, 0.62, 0.7, c - 0.05, d + 0.05, { tint: TEAL, solid: false }); } k.slab("paint", 10.8, 17.4, -0.2, 0.06, -4, 4, { bevel: 0, tint: 0x8fb8b8 }); k.slab("water", 10.8, 17.4, 0.3, 0.34, -4, 4, { bevel: 0, solid: false, tint: 0xffe8a8 });
  logBoat(k, [13.2, 0.06, 1.8], 1.1); logBoat(k, [24.2, 3.4, -0.2], Math.PI / 2, -0.43); logBoat(k, [35.4, TOWER, 0.9], 1.3); for (const e of [-1, 1]) { stall(k, [21, 0, e * 6.8], e > 0 ? Math.PI : 0, { tints: [TEAL, CREAM], wares: "none" }); bench(k, [14, 0, e * 5.4], e > 0 ? 0 : Math.PI); k.prop("lifebuoy", 17.86, 0.62, e * 3, Math.PI / 2); }
  // spare logs up on trestles, and the pump house
  for (const e of [-1, 1] as const) { for (const [x, y] of [[25.2, 0.5], [26.9, 0.5]] as const) { logBoat(k, [x, y, e * 11.4], 0.06); for (const z of [10.4, 12.4]) { k.box("wood", x, 0.42, e * z, 1.3, 0.14, 0.16, { tint: 0xa8967c }); for (const q of [-0.5, 0.5]) k.box("wood", x + q, -0.05, e * z, 0.12, 0.5, 0.12, { tint: 0xa8967c }); } } pumpHouse(k, 22.6, e * 3.4, e); k.prop("wooden_picnic_table", 30, 0, e * 11, 1.2); hedge(k, [18.6, 0, e * 13.4], [23, 0, e * 13.4], { h: 1.1, w: 0.7, wild: 0.6, tint: 0xd8d0a0 }); }
  signboard({ k, side: "x-", at: 31.5 }, "YOU WILL GET WET", 0, TOWER - 1.4, 0.5, { board: paint("wood", 0x3a5a4a) });
  plan.line([31.7, 1.7], [31.7, 3.4], TOWER, [-1, 0], 1, { marksman: true }); plan.line([31.7, -3.4], [31.7, -1.7], TOWER, [-1, 0], 1, { marksman: true }); for (const e of [-1, 1]) plan.row(0, {}, [34.2, e * 1, 34.2, e * 4.4], [28.8, e * 5.4, 26.6, e * 7.4], [19.6, e * 9, 18.6, e * 7]);
}

/** Both coaster stations: a platform, a roof to stand on, a train that never left. */
function platforms(k: Kit) {
  for (const s of [-1, 1] as const) { const p = (x: number) => s * x;
    landing(k, Math.min(p(38.4), p(41.5)), Math.max(p(38.4), p(41.5)), 1.4, -5.4, 5.4, { kind: "wood" }); stairs(k, p(39.7), 0, 7.4, "z-", 2.2, 1.4); stairs(k, p(39.7), 0, -7.4, "z+", 2.2, 1.4);
    for (const z of [-4, 0.2, 4.4]) for (const x of [38.6, 44]) k.box("wood", p(x), 0, z, 0.18, 4.6, 0.18, { tint: CREAM }); k.slab("siding", Math.min(p(38.2), p(44.4)), Math.max(p(38.2), p(44.4)), 4.6, 4.8, -4.8, 5.2, { tint: 0xc0b498 }); k.slab("paint", Math.min(p(38.1), p(44.5)), Math.max(p(38.1), p(44.5)), 4.5, 4.72, -4.9, -4.75, { tint: RED, solid: false }); k.slab("paint", Math.min(p(38.1), p(44.5)), Math.max(p(38.1), p(44.5)), 4.5, 4.72, 5.15, 5.3, { tint: RED, solid: false });
    for (let i = 0; i < 3; i++) coasterCar(k, [p(42), 1.42, -2.3 + i * 2.3], [RED, GOLD, TEAL][i]!, i + 1, i === 2); for (const e of [-1, 1]) tallEnough(k, [p(38.2), 0, e * 8.6], e > 0 ? 0 : Math.PI);
  }
}

/** Rooms, decks and the pool, where no weeds grow. The first list is turned round for the other half. */
const ROOMS: Rect[] = [[-20, -9.3, 14.3, 28.2], [-18.7, -9.3, 30.6, 40.7], [9.3, 23.2, 14.3, 38.6], [-9.2, 9.2, 51.4, 60.6], [-37.2, -26.8, 56.3, 63.2], [26.8, 37.2, 56.3, 63.2], [-35, -23, 24, 36], [0, 9, 35, 44], [31, 39, 34, 42]], MIDDLE: Rect[] = [[-37.2, -21.8, -10.2, 10.2], [10.2, 18, -4.6, 4.6], [31, 39.2, -4, 4], [-1.4, 1.4, -2, 2]];
const inside = (x: number, z: number) => { const at = (u: number, v: number) => ([a, b, c, d]: Rect) => u > a && u < b && v > c && v < d; return ROOMS.some(at(x, z)) || ROOMS.some(at(-x, -z)) || MIDDLE.some(at(x, z)); };
function wood(k: Kit) {
  const spots: [number, number, 0 | 1 | 2][] = [[-44.6, 32, 0], [-32.6, 52, 1], [-44.4, 43, 1], [-39, 47.6, 0], [-25.6, 35.4, 1], [44.8, 21, 1], [44, 46, 0], [38, 50.4, 1], [31, 52.6, 0], [22.8, 52, 1], [-21.6, 46.4, 0], [-44.6, 18, 1], [44.8, 38, 0], [-34, 25, 1]];
  for (const [x, z, kind] of spots) for (const e of [-1, 1]) { const p = land.at(x * e, z * e), tint = k.pick([0xe0a03a, 0xd07a34, 0xe8c050, 0xc8602e]); if (kind) broadleaf(k, p, { h: k.rand(7, 9.5), tint }); else pine(k, p, { h: k.rand(8, 12) }); }
  for (let i = 0; i < 230; i++) { const a = k.rand(0, 6.283), r = i % 3 ? k.rand(0.82, 1.05) : k.rand(1.05, 1.8), x = Math.cos(a) * W * 1.35 * r, z = Math.sin(a) * L * 1.3 * r; if (Math.abs(x) < W + 4 && Math.abs(z) < L + 4) continue; const p = land.at(x, z); if (i % 2) broadleaf(k, p, { h: k.rand(8, 13), far: true, tint: k.pick([0xe0a03a, 0xd07a34, 0xb8a848]) }); else pine(k, p, { h: k.rand(9, 15), far: true }); }
  tufts(k, land, [-W, W], [-L, L], 1500, { cell: "straw", size: 0.9, ok: (x, z) => paved(x, z) < 0.5 && !inside(x, z) }); tufts(k, land, [-W, W], [-L, L], 900, { cell: "grass", size: 1.1, ok: (x, z) => paved(x, z) < 0.5 && !inside(x, z) }); tufts(k, land, [-12, 12], [-62, 62], 420, { cell: "grass", size: 0.55, tint: 0xe8e0a0, ok: (x, z) => !inside(x, z) });
  for (let i = 0; i < 36; i++) { const x = k.rand(27, 46) * (i % 2 ? 1 : -1), z = k.rand(18, 55) * (i % 4 < 2 ? 1 : -1); bush(k, land.at(x, z), { r: k.rand(0.6, 1.1), tint: k.pick([0xd8c890, 0xc8a870, 0xffffff]) }); }
}

const MID: V3[] = [[0, 0, 63], [0, 0, 56], [-2, 0, 49], [-6.4, 0, 42], [-6, 0, 31], [0, 0, 26], [0.4, 0, 12], [5.2, 0, 5]];
const BACKW: V3[] = [[-23, 0, 63], [-22.4, 0, 54], [-22.4, 0, 43], [-22.6, 0, 28], [-22, 0, 16], [-18.6, 0, 12], [-13, 0, 6]];
const BACKE: V3[] = [[23, 0, 63], [23, 0, 54], [26, 0, 43], [25, 0, 28], [28, 0, 14], [28, 0, 5]];
const across = (l: V3[]): V3[] => [...l, ...l.map((p) => plan.twinOf(p)).reverse()];
const mood = lit("morning", 1.35);
const offseason: MapPlan = {
  id: "offseason", sound: { music: "rooftops", bed: "rooftops" },
  bounds: { min: [-W, -2, -L], max: [W, 32, L] }, ...mood,
  wide: { cell: 0.5, roof: 12, reach: 1.5, snipers: 3 }, uniform: { enemy: 0xa83c30, friend: 0x2f7f8c },
  lanes: plan.lanes(across(MID), [...BACKW, ...BACKE.map((p) => plan.twinOf(p)).reverse()], [...BACKE, [34.2, 0, 6], [34.2, 0, -6], ...BACKW.map((p) => plan.twinOf(p)).reverse()]),
  spawns: plan.spawns([[-7, 0, 69], [-2, 0, 71], [3, 0, 69], [8, 0, 71], [13, 0, 69.6], [-23, 0, 68.6], [32, 0, 68], [-1, 0, 67]]),
  posts: plan.posts, menu: { pos: [-7.6, 2.4, 44], look: [2, 8, 0] },
  ambience: [{ cue: "creak", at: [0, 14, 0], radius: 34, gain: 0.7 }, { cue: "wind", at: [-36, 8, 38], radius: 40, gain: 0.5 }, { cue: "wind", at: [36, 8, -38], radius: 40, gain: 0.5 }, { cue: "fountain", at: [15, 0.4, 0], radius: 18, gain: 0.35 }],
  build: (k) => spare(k, () => plan.build(k, half, middle), [W, 44, L], unseenAnywhere),
};
export default offseason;
