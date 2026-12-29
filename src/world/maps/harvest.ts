import type { Kit, MapPlan } from "../kit";
import { bell, lantern } from "../parts/bells";
import { building, hipRoof, STYLES, surround, type Built, type Style } from "../parts/buildings";
import { around, beam, on, paint, pole, prism, STONE, type Face, type Rect, type V2, type V3 } from "../parts/forms";
import { boulder, ground, hemIn, horizon, mix, noise, scatter, smooth, stones as rubble, type Land } from "../parts/ground";
import { broadleaf, bush, core, cypress, flowers, olive, tufts } from "../parts/green";
import { hung } from "../parts/hung";
import { item, pendant, seating, SHADE, type Under } from "../parts/inside";
import { curtainWall, lowWall as parapet, roundTower } from "../parts/masonry";
import { lit } from "../parts/moods";
import { Plan, type Spot } from "../parts/plan";
import { tractor } from "../parts/vehicles";
import { dug, pool } from "../parts/pool";
import { bridge, landing, mouth, rail, stairs as flight, takeoff, tunnel } from "../parts/ways";
import { unseen } from "../shapes";
import { instead, luck, pare, seen } from "../parts/hand";
import * as see from "./harvest/estate";
import { below, climbing, cutOut, dig, joined, pick, quoined, regrain, repaint, settle, TWICE, specks, strip, wallAlong } from "./harvest/mend";
import { rgb } from "../parts/mesh";
import { bale, bench, crates, fence, gravestone, pallet, stoneWall as wallOf } from "../parts/yard";

/*
 * A wine estate in the week they pick the grapes. The villa (team 0, z > 0) stands on a hill cut into two terraces; the walled farm (team 1) is on a rise across the stream.
 * Ways over: the cypress avenue, dead straight from gate to gate; the vines on either side of it; the cellar, which runs from the barrel store out through the foot of the hill; the chapel;
 * and the old aqueduct down the east side, which has lost three of its arches, so it is only a way for people who jump.
 */
const plan = new Plan("none"), SIDE = 50, END = 80;
const HILL = 6, CELLAR = 0.4, FARM = 2.4, KNOLL = 2.4, /** foot of each terrace wall */ T1 = 16, T2 = 40, /** the aqueduct: where it runs and how high */ AQ = 40, DECK = 9.2, /** middles of the arches it has lost */ LOST = [21, -3, -27], TUNNEL = -35;

const land: Land = ground({
  x: [-SIDE, SIDE], z: [-END, END], s: "meadow", tint: 0xf0e2c0, beyond: 120, rim: { h: 9, w: 22 },
  height: (x, z) => (z >= T2 + 2 ? HILL : z >= T1 + 2 ? 3.9 + (0.5 * (z - T1 - 2)) / (T2 - T1 - 2) : 0.4 + (FARM - 0.4) * smooth(-16, -42, z) + (noise(x / 9, z / 9) - 0.5) * 0.5 * smooth(15, 6, z) * smooth(-44, -36, z)),
  ways: [
    { pts: [[0, 47], [0, 20], [0, -10], [0, -47]], w: 4.2, s: "gravel", tint: 0xdce0e0, shoulder: 2.6 },
    { pts: [[TUNNEL, 15], [-37, 2], [-42, -12], [-41, -30], [-36, -46], [-36, -66]], w: 2.6, s: "soil", track: true, shoulder: 2 },
    { pts: [[35, 14], [35, 0], [36, -20], [34, -44], [33, -60]], w: 2.4, s: "soil", track: true, shoulder: 2 },
  ],
  rivers: [{ pts: [[-62, -1], [-36, -7], [-12, -3], [10, -6], [34, -2], [62, -7]], w: 3.6, depth: 0.5, bank: 2.6, level: 0.02 }],
  pads: [{ x: -21, z: -17, w: 20, d: 20, y: KNOLL, fade: 6 }, { x: 0, z: -62, w: 96, d: 34, y: FARM, fade: 6 }],
  patches: [
    { s: "soil", tint: 0xf0d8b8, where: (x, z) => (inVines(x, z) ? 0.85 : 0) },
    { s: "gravel", tint: 0xdce0e0, where: (x, z) => (z > 41 && z < 64 && Math.abs(x) < 25 ? 0.9 : z < -46 && z > -67 && x > -17 && x < 25 ? 0.9 : 0) },
    { s: "leafLitter", tint: 0xe0b070, where: (x, z) => 0.62 * smooth(9, 5, Math.abs(x)) * (Math.abs(z) < 42 ? 1 : 0) + 0.7 * smooth(0.45, 0.8, noise(x / 11 + 3, z / 11)) * smooth(30, 40, Math.abs(x)) },
  ],
});

/** Dry walls and loose stones, without the undersides they lie on. */
const stoneWall = (k: Kit, l: Land, line: V2[], o: Parameters<typeof wallOf>[3] = {}) => wallAlong(k, line, () => wallOf(k, l, line, o)), lowWall: typeof parapet = (k, a, b, y, high = 0.95, m, thick = 0.4) => { wallAlong(k, [a, b], () => parapet(k, a, b, y, high, m, thick), true);
  // one underside for all of its coping, or from below you'd see the sky under it
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), w = thick / 2 + 0.048, e: V2 = [((b[1] - a[1]) / L) * w, ((a[0] - b[0]) / L) * w], h = y + high - 0.074; seen(k, (g) => g.poly("blocks", [[a[0] + e[0], h, a[1] + e[1]], [b[0] + e[0], h, b[1] + e[1]], [b[0] - e[0], h, b[1] - e[1]], [a[0] - e[0], h, a[1] - e[1]]], [0, -1, 0], [[0, 0], [L, 0], [L, w * 2], [0, w * 2]], 0xb0a498, false, false)); };
const stairs = (...[k, x, y, z, dir, ...o]: Parameters<typeof flight>) => climbing(k, dir === "x+" ? 1 : dir === "x-" ? -1 : 0, dir === "z+" ? 1 : dir === "z-" ? -1 : 0, () => flight(k, x, y, z, dir, ...o));
const stones = (...[k, ...o]: Parameters<typeof rubble>) => pare(k, () => rubble(k, ...o), below);

// ---------------------------------------------------------------- vines
interface Block { x: V2; z: V2; along: "x" | "z"; gap: number; tint: V3 }
/** Rows lie the way the sun likes them, all but the last two blocks, so there's a side of the map where they hide you from the front. */
const VINES: Block[] = [
  { x: [10, 31], z: [21, 28.5], along: "z", gap: 3, tint: [3.1, 1.75, 0.5] }, { x: [11.5, 32.5], z: [31.5, 38], along: "z", gap: 3, tint: [3.3, 1.2, 0.4] },
  { x: [-28, -10], z: [21, 28.5], along: "z", gap: 3, tint: [2.2, 1.7, 0.6] }, { x: [-26.5, -8.5], z: [31.5, 38], along: "z", gap: 3, tint: [3.1, 1.75, 0.5] },
  { x: [9, 21], z: [1.5, 12.5], along: "z", gap: 3, tint: [2.9, 0.62, 0.4] }, { x: [-31, -16], z: [1.5, 12.5], along: "z", gap: 3, tint: [2.2, 1.7, 0.6] },
  { x: [9, 30], z: [-22.5, -11.5], along: "z", gap: 3, tint: [3.3, 1.2, 0.4] }, { x: [10.5, 28.5], z: [-37, -26], along: "z", gap: 3, tint: [2.9, 0.62, 0.4] },
  { x: [-32, -9], z: [-41, -32], along: "x", gap: 3, tint: [3.1, 1.75, 0.5] },
];
function inVines(x: number, z: number) { return VINES.some((b) => x > b.x[0] - 1 && x < b.x[1] + 1 && z > b.z[0] - 0.6 && z < b.z[1] + 0.6); }
const throwAway = (k: Kit, n: number) => { while (n-- > 0) k.rand(); };
/** The dice `ivy` throws for a wall `L` long, without the ivy. */
function ivyDice(k: Kit, L: number, h: number, thick: number) { const s = k.rand(0, 99); for (let i = Math.round(L * h * 4.4 * thick); i > 0; i--) { const u = k.rand(), v = k.rand(); if (v <= 0.35 + 0.75 * noise(u * L * 0.6 + s, 2) + 0.2 * (noise(u * L * 2.3, s) - 0.5)) throwAway(k, 7); } }
/** Vines you can't see through, bots included, but can shoot through. */
function vines(k: Kit, a: V2, b: V2, tint: V3) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  instead(k, () => { const p = land.at(...a), q = land.at(...b), m = Math.max(1, Math.round(L / 4)); core(k, p, q, 0.24, 1.85 * 0.85, "thatch"); for (let i = 0; i <= m; i++) k.cyl("wood", mix(p[0], q[0], i / m), mix(p[1], q[1], i / m) - 0.2, mix(p[2], q[2], i / m), 0.05, 0.045, 2.1, 6, { solid: false, tint: 0xd8c8b0 }); }, (g) => see.vine(g, land.at(...a), land.at(...b), 1.85, tint, tint[0] < 2.5 ? "white" : "red"));
  throwAway(k, Math.round(L * 6.5) * 7 + Math.ceil(L * 8) * 8); // the dice an older kind of leaf threw, so all that's built after it comes out as it was
}
function vineyards(k: Kit) {
  for (const b of VINES) { const [p, q, r0, r1] = b.along === "z" ? [b.z[0], b.z[1], b.x[0], b.x[1]] : [b.x[0], b.x[1], b.z[0], b.z[1]]; let i = 0;
    for (let r = r0; r <= r1 + 0.01; r += b.gap, i++) {
      if (b.along === "z") vines(k, [r, p], [r, q], b.tint); else { vines(k, [p, r], [(p + q) / 2 - 1.6, r], b.tint); vines(k, [(p + q) / 2 + 1.6, r], [q, r], b.tint); }
      // a rose at the end of the row, as they have in every good vineyard, and what's been picked
      if (b.along === "z" && i % 3 === 0) { bush(k, land.at(r, q + 0.9), { r: 0.45, tint: 0xf08a7a }); } if (b.along === "z" && i % 4 === 2) { const [x, y, z] = land.at(r + 1.4, p + 1.5); k.prop("plastic_crate_02", x, y, z, i); k.prop("wicker_basket_01", x + 0.6, y, z + 0.3, i * 2); const kind = b.tint[0] < 2.5 ? "white" : "red"; seen(k, (g) => see.heap(g, [x, y + 0.16, z], 0.42, 0.32, 0.1, luck([x, y, z], 5), { yaw: i, kind, n: 6, leaves: 1 })); }
    } }
}

// ---------------------------------------------------------------- the hill
const POOL: Rect = [25.4, 34.6, 50.4, 56.6], /** what goes from the ground for it, which lies on a grid of 2 m */ PIT: Rect = [24, 36, 50, 58];
const GONE: Rect[] = [[-42, -28, 44, 60], [TUNNEL - 3, TUNNEL + 3, T1, T1 + 2]], corners = ([a, b, c, d]: Rect, e = 0.06): V2[] => [[a + e, c + e], [b - e, c + e], [b - e, d - e], [a + e, d - e]];
/** Where there's a floor, or water, and the ground would show through it: villa, pool, barn, house, dairy, chapel, both towers. */
const INDOORS: V2[][] = [...GONE.map((r) => corners(r, 0)), ...([[-14, 14, 48, 60], [25.5, 34.5, 50.5, 56.5], [-31, -17, -58, -44], [-13, 6, -70, -60], [11, 24, -66, -56], [-25.6, -16.4, -25, -10], [-15.8, -11, -13.8, -9]] as Rect[]).map((r) => corners(r)), Array.from({ length: 14 }, (_, i): V2 => [28.6 + Math.cos(i * 0.4488) * 2.7, -48 + Math.sin(i * 0.4488) * 2.7])];
/** Creeper on a wall. */
const climbs = (k: Kit, a: V3, b: V3, h: number, thick = 1) => { ivyDice(k, Math.hypot(b[0] - a[0], b[2] - a[2]), h, thick); seen(k, (g) => see.creeper(g, a, b, h, { thick })); };
function terraces(k: Kit) {
  const wall = paint("rubbleWall", 0xf4e4cc), cap = (x0: number, x1: number, y: number, z0: number, z1: number) => k.slab("sandstone", x0, x1, y, y + 0.06, z0, z1, { bevel: 0, tint: 0xe8d8c0 });
  // the lower one is a storey high, with a path along the top of it
  const top = 3.92; for (const [a, b] of [[-SIDE - 6, TUNNEL - 2], [TUNNEL + 2, -5], [5, SIDE + 6]] as const) k.slab(wall.surf, a, b, -0.6, top - 0.06, T1 - 0.3, T1 + 2.1, { bevel: 0, tint: wall.tint, draw: { max: [0, 0, -0.12] } }); k.slab(wall.surf, TUNNEL - 2, TUNNEL + 2, CELLAR + 3, top - 0.06, T1 - 0.3, T1 + 2.1, { bevel: 0, tint: wall.tint, draw: { max: [0, 0, -0.12] } });
  cap(-SIDE - 6, -5, top - 0.06, T1 - 0.4, T1 + 2.1); cap(5, SIDE + 6, top - 0.06, T1 - 0.4, T1 + 2.1);
  for (const [a, b] of [[-31, -24], [-10, -6], [6, 11], [30, 36]] as const) lowWall(k, [a, T1], [b, T1], top, 0.95, paint("rubble", 0xf0e0cc));
  for (const x of [-15, 25]) { const h = top - land.y(x, T1 - 5); stairs(k, x, land.y(x, T1 - 5), T1 - 0.3 - h * 1.42, "z+", 2.4, h, { m: paint("blocks", 0xf0e0cc) }); }
  // the upper one holds up the villa's garden
  for (const [a, b] of [[-SIDE - 6, -5], [5, SIDE + 6]] as const) { k.slab(wall.surf, a, b, 3.9, HILL - 0.04, T2 - 0.3, T2 + 2.1, { bevel: 0, tint: wall.tint }); cap(a, b, HILL - 0.04, T2 - 0.4, T2 + 2.1); }
  for (const x of [-20, 20]) { const y = land.y(x, T2 - 2.6), h = HILL - y; stairs(k, x, y, T2 - 0.3 - h * 1.42, "z+", 2.6, h, { m: paint("blocks", 0xf0e0cc) }); }
  // a balustrade with urns, and gaps to shoot and jump through
  for (const [a, b] of [[-17.5, -12.5], [-10, -5.6], [5.6, 10], [12.5, 17.5], [27, 32], [-29, -23]] as const) { lowWall(k, [a, T2], [b, T2], HILL + 0.02, 0.95, paint("limewash", STONE)); for (const x of [a, b]) { k.box("limewash", x, HILL, T2, 0.6, 1.1, 0.6, { tint: STONE }); k.prop("planter_pot_clay", x, HILL + 1.1, T2, x); seen(k, (g) => see.planted(g, [x, HILL + 1.1 + 0.36, T2], 0.2, luck([x, HILL, T2], 6))); } }
  mouth({ k, side: "z-", at: T1 - 0.3 }, TUNNEL, CELLAR, 3.6, 2.75); climbs(k, [TUNNEL + 9, CELLAR, T1 - 0.32], [TUNNEL + 2.8, CELLAR, T1 - 0.32], 3.6, 0.7); climbs(k, [18, 0.4, T1 - 0.32], [6, 0.4, T1 - 0.32], 3.4, 0.5);
}

// ---------------------------------------------------------------- the villa's side
const VILLA: Style = { ...STYLES.townhouse, wall: paint("ochre", 0xffe0b0), storey: 3.4, trim: paint("limewash", 0xf0e4d0), roof: { kind: "flat", m: paint("terracotta", 0xffffff) }, window: { ...STYLES.townhouse.window, every: 3.4, shutters: [0x5a7a5c, 0x64845f] } };
const STORE: Style = { ...STYLES.barn, wall: paint("rubbleWall", 0xffecd4), inner: paint("limewash", 0xf4e8d4), floor: paint("concrete", 0xe8dcc8), trim: paint("wood", 0xb09070), storey: HILL - CELLAR, thick: 0.4, roof: { kind: "gable", m: paint("roof"), pitch: 0.45, over: 0.5, open: true }, door: { ...STYLES.barn.door, tint: 0x6a8060 }, base: { ...paint("blocks", 0xd8ccbc), high: 0.6 } };
/** A cask you could lose a cellar hand in, lying along x. Its lid looks toward `face`. */
function cask(k: Kit, x: number, y: number, z: number, r: number, long: number, face: 1 | -1) {
  instead(k, () => {
  const roll = -Math.PI / 2, h = long / 2, m = { roll, tint: 0xc89a70 }; k.cyl("woodLight", x - h, y + r, z, r * 0.88, r, h, 20, m); k.cyl("woodLight", x, y + r, z, r, r * 0.88, h, 20, m);
  for (const [t, q] of [[0.04, 0.9], [0.3, 0.96], [0.7, 0.96], [0.96, 0.9]] as const) k.cyl("plating", x - h + long * t - 0.05, y + r, z, r * q + 0.02, r * q + 0.02, 0.1, 20, { roll, solid: false, tint: 0x4a4440 });
  k.cyl("wood", x + face * (h + 0.012) - 0.02, y + r, z, r * 0.8, r * 0.8, 0.04, 20, { roll, solid: false, tint: 0xa87a54 }); k.box("wood", x + face * (h + 0.045), y + r * 0.3, z, 0.05, r * 1.4, 0.16, { solid: false, tint: 0x7a5638 }); k.cyl("plating", x + face * (h + 0.12), y + r * 0.36, z, 0.04, 0.04, 0.16, 8, { solid: false, tint: 0xc0a050 });
  for (const e of [-1, 1]) k.box("wood", x + e * h * 0.55, y, z, 0.24, r * 0.3, r * 1.5, { tint: 0x7a5a40, bevel: 0.02 });
  }, (g) => see.tun(g, x, y, z, r, long, face, Math.round(z - 47), z > 57));
}
interface Fort { villa: Built; store: Built }
function hill(k: Kit): Fort {
  const y = HILL, villa = joined(k, y, () => quoined(k, [-14, 14, 48, 60], y, y + 6.2, () => building(k, { x0: -14, x1: 14, z0: 48, z1: 60, y, floors: 2, style: VILLA, doors: [["z-", 0, 0, { w: 2.2 }], ["z+", -5], ["z+", 8], ["x+", 51.4], ["x-", 51]], windows: [["z-", -9], ["z-", 9.2, 1], ["z-", -9, 1], ["x+", 55, 1]], balconies: [["z-", 0, 1, { w: 1.8 }]],
    stairs: [{ side: "x-", from: 58.8, toward: "-" }], walls: [["z", -4.6, [50.4, 57.6]], ["z", 5.6, [51.4]], ["z", -4.6, [51], 1], ["z", 5.6, [54.6], 1]], dress: ["tavern", "bedroom"], gaps: [["x+", 54, 2], ["z-", 0, 2.4], ["x-", 50, 2]], clear: [[-1.4, 1.4, 48, 60]] }))); indoors(k);
  // the barrel store stands at the edge of the hill with the cellar under it, one big room over another
  const store = building(k, { x0: -42, x1: -28, z0: 44, z1: 60, y: CELLAR, floors: 2, style: STORE, ridge: "z", blank: ["x-", "x+", "z-", "z+"], doors: [["z-", TUNNEL, 0, { w: 3.6, bare: true }], ["x+", 47.4, 1], ["z+", -33, 1]], windows: [["z-", -32, 1], ["z-", -38.5, 1], ["x+", 55, 1], ["x-", 49, 1, { shut: true }], ["x-", 56, 1, { shut: true }], ["z+", -39, 1, { shut: true }]], stairs: [{ side: "x-", from: 45.4, toward: "+", w: 1.8 }], dress: [null, null] });
  cellar(k, store.under!); yard(k);
  // the pergola on the sunny side, and a step up to the roof
  landing(k, 14.02, 20.4, y + 2.6, 49.4, 57, { kind: "wood", legs: 0 }); for (let z = 49.8; z < 57; z += 1.2) k.box("wood", 17.6, y + 2.62, z, 6.4, 0.1, 0.1, { solid: false, tint: 0xa88868 }); ivyDice(k, 56.9 - 49.5, 2.7, 0.35); seen(k, (g) => { see.arbour(g, 20.3, y, [49.5, 53.2, 56.9], 2.6, 49.5, 56.9); see.lunch(g, [18.75, y + 0.755, 53.2], 0.1, 2.6, 0.9, 6); }); k.prop("wooden_picnic_table", 18.75, y, 53.2, 0.1); k.prop("wine_barrel_01", 19.4, y, 50.4, 0.3);
  return { villa, store };
}
/** Inside the villa: plaster over the bedrooms, beams, boards to the waist, a proper side to the stair; and in the hall a table laid for tasting, with the good years along the walls. */
function indoors(k: Kit) {
  const y = HILL, up = y + 3.4, hole: Rect = [-13.7, -12.26, 53.95, 58.12], beams = [-11, -7.4, -2.6, 2.6, 7.6, 11.7].map((x) => [x, 48.34, 59.66] as const);
  // solid: the table and two racks of bottles
  unseen(k, () => { k.box("wood", 3.1, y, 54.4, 0.95, 0.8, 3, { bevel: 0 }); k.box("wood", 5.35, y, 56.2, 0.36, 2.1, 2.9, { bevel: 0 }); k.box("wood", -4.35, y, 54, 0.36, 2.1, 2.4, { bevel: 0 }); });
  seen(k, (g) => {
    const f = (side: Face["side"], at: number): Face => ({ k: g, side, at }), OAK = 0x8a5c40; see.ceiling(g, around([-13.7, 13.7, 48.3, 59.7], [hole]), up + 3.4 - 0.262, 0xf4e8d8, beams); see.ceiling(g, [], up - 0.24, 0xf4e8d8, beams);
    see.dado(f("x+", -13.64), 48.36, 53.9, y, 0.6, OAK, [[50.2, 51.8]]); see.dado(f("x-", 13.64), 48.36, 59.64, y, 0.6, OAK, [[50.6, 52.2]]); see.dado(f("z+", 48.36), -13.64, 13.64, y, 0.6, OAK, [[-1.2, 1.2]]); see.dado(f("z-", 59.64), -12.2, 13.64, y, 0.6, OAK, [[-5.8, -4.2], [7.2, 8.8]]);
    for (const [x, doors] of [[-4.6, [50.4, 57.6]], [5.6, [51.4]]] as const) for (const e of [-1, 1] as const) see.dado(f(e > 0 ? "x+" : "x-", x + e * 0.07), 48.34, 59.66, y, 0.6, OAK, doors.map((d): V2 => [d - 0.81, d + 0.81]));
    // the stair's side: boards under a string that takes the ends of the steps
    const X = -12.262, Z = 53.95, run = 58.8 - Z, S = (z: number) => y + ((58.8 - z) / run) * 3.4; for (let i = 0; i < 10; i++) { const a = Z + (run * i) / 10, b = Z + (run * (i + 1)) / 10; g.poly("wood", [[X, y, b], [X, y, a], [X, S(a), a], [X, S(b), b]], [1, 0, 0], [[b, 0], [a, 0], [a, S(a) - y], [b, S(b) - y]], i % 2 ? 0x9a6c4a : 0xa87854, false, false); } beam(g, paint("wood", 0x7a5038), [X, S(58.8) + 0.12, 58.8], [X, S(Z) + 0.12, Z], 0.03, 0.3);
    g.poly("wood", [[X + 0.01, y, Z - 0.012], [-13.68, y, Z - 0.012], [-13.68, up - 0.24, Z - 0.012], [X + 0.01, up - 0.24, Z - 0.012]], [0, 0, -1], [[0, 0], [1.4, 0], [1.4, 3.2], [0, 3.2]], 0x9a6c4a, false, false);
    see.rack(f("x-", 5.53), 56.2, y, 2.9, 2.1); see.rack(f("x+", -4.53), 54, y, 2.4, 2.1);
    for (let i = 0; i < 4; i++) g.box("wood", 3.1 - 0.354 + i * 0.236, y + 0.75, 54.4, 0.23, 0.05, 3, { bevel: 0.008, tint: i % 2 ? 0xa87450 : 0xb48058 }); for (const z of [53.15, 55.65]) { for (const e of [-1, 1]) g.box("wood", 3.1 + e * 0.32, y, z, 0.09, 0.75, 0.09, { bevel: 0, tint: 0x8a5c40 }); g.box("wood", 3.1, y + 0.12, z, 0.64, 0.07, 0.06, { bevel: 0, tint: 0x8a5c40 }); } g.box("wood", 3.1, y + 0.13, 54.4, 0.06, 0.06, 2.5, { bevel: 0, tint: 0x8a5c40 });
    see.lunch(g, [3.1, y + 0.8, 54.4], 0, 2.9, 0.95, 6, { cloth: 0xf0e8dc }); for (const [x, z, t] of [[2.3, 53.5, 1.5], [2.2, 54.5, 1.9], [2.32, 55.4, 1.6], [3.9, 53.4, -1.4], [4.05, 54.45, -1.9], [3.88, 55.4, -1.6]] as const) see.chair(g, [x, y, z], t);
    see.portrait(f("x-", 5.53), 53.4, y + 1.75, 0.62, 0.82, "NONNA"); see.portrait(f("x+", -4.53), 56.2, y + 1.75, 0.56, 0.74, "UNCLE PIP"); see.portrait(f("z-", 59.66), 2, y + 1.85, 0.95, 1.2, "THE FOUNDER"); see.portrait(f("x+", 5.67), 55.6, y + 2.3, 0.8, 0.95, "DUKE OF CORK"); see.portrait(f("z-", 59.66), 2.6, up + 1.75, 0.8, 1, "HIS HORSE");
    for (const [x, z, w, d, t] of [[0.4, 54, 2.2, 5, 0x8c3a34], [9.6, 52.4, 3, 2, 0x4a6a70]] as const) { g.box("cloth", x, up - 0.012, z, w, 0.022, d, { bevel: 0, tint: t }); g.box("cloth", x, up - 0.012, z, w - 0.3, 0.026, d - 0.3, { bevel: 0, tint: 0xd8b880 }); g.box("cloth", x, up - 0.012, z, w - 0.7, 0.029, d - 0.7, { bevel: 0, tint: t }); }
  });
}
/** Oil drums, computers and garden chairs have no place in houses this old: barrels, letters and rush seats have. */
function refit(k: Kit) {
  seen(k, (g) => { k.props = k.props.filter((p) => { if (p.id === "plastic_monobloc_chair_01") see.chair(g, p.pos, p.yaw); else if (p.id === "classic_laptop") see.letters(g, p.pos, p.yaw); else return true; return false; }); }); for (const p of k.props) if (p.id === "barrel_03") p.id = "wine_barrel_01";
}
function cellar(k: Kit, under: Under) {
  const y = CELLAR; tunnel(k, [TUNNEL, y, 44], [TUNNEL, y, T1 + 2], 4, 3); k.slab("concrete", TUNNEL - 2, TUNNEL + 2, y - 0.4, y, T1 - 0.6, T1 + 2, { bevel: 0, tint: 0xc8bca8 });
  for (const z of [47.2, 50.6, 54]) cask(k, -30.1, y, z, 1.45, 2.8, -1); cask(k, -33.4, y, 58, 1.25, 2.4, -1); cask(k, -36.8, y, 58, 1.25, 2.4, 1);
  for (const [x, z] of [[-35, 48.6], [-35, 55]] as const) { k.box("sandstone", x, y, z, 0.7, 5.36, 0.7, { tint: 0xf4e8d4 }); k.box("limewash", x, y + 5, z, 1.1, 0.36, 1.1, { tint: STONE, solid: false }); }
  for (const [x, z] of [[-33, 51.8], [-37.6, 51.8]] as const) { hung(k, [x, y + 5.36, z], () => { k.cyl("enamel", x, y + 3.5, z, 0.26, 0.07, 0.22, 14, { solid: false, tint: 0x3a4a40 }); k.cyl("rubber", x, y + 3.7, z, 0.012, 0.012, 1.66, 5, { solid: false }); k.cyl("lampWarm", x, y + 3.44, z, 0.08, 0.06, 0.1, 10, { solid: false }); }, SHADE); k.lamp([x, y + 2.6, z], 0xffe2bc, 60, 12); }
  // barrels stand down one side of the passage and then the other
  for (const [z, s, n] of [[39.5, 1, 3], [32.5, -1, 4], [25.5, 1, 3], [20.6, -1, 2]] as const) for (let i = 0; i < n; i++) { k.prop("wine_barrel_01", TUNNEL + s * 1.55, y, z - i * 0.74, i * 1.7); if (i % 2) k.prop("wine_barrel_01", TUNNEL + s * 1.58, y + 0.87, z - i * 0.74 + 0.36, i); }
  for (const z of [41, 34, 27, 20]) k.lamp([TUNNEL, y + 2.1, z], 0xffe0b8, 12, 8);
  // upstairs: the press, and this year's
  const u = HILL; instead(k, () => { k.cyl("wood", -32.2, u, 50.6, 0.9, 0.9, 0.9, 16, { tint: 0xb08860 }); k.cyl("plating", -32.2, u + 0.1, 50.6, 0.93, 0.93, 0.08, 16, { solid: false, tint: 0x4a4440 }); k.cyl("plating", -32.2, u + 0.7, 50.6, 0.93, 0.93, 0.08, 16, { solid: false, tint: 0x4a4440 }); k.cyl("plating", -32.2, u + 0.9, 50.6, 0.06, 0.06, 1.3, 10, { tint: 0x6a6460 }); k.box("wood", -32.2, u + 2, 50.6, 1.8, 0.14, 0.14, { yaw: 0.5, solid: false, tint: 0x8a6448 }); }, (g) => { see.press(g, -32.2, u, 50.6, 0.5); see.hoops({ k: g, side: "x+", at: -41.56 }, 53.6, u + 2.1); for (const [x, z, n] of [[-41.1, 57.4, 1], [-41.15, 58, 1.1], [-40.6, 57.8, 0.8], [-41.1, 58.7, 0.9]] as const) see.demijohn(g, x, u, z, n); });
  for (const [x, z] of [[-29, 57.4], [-29, 58.4], [-30, 58.9], [-37.4, 45.2], [-34.8, 45.1]] as const) k.prop("wine_barrel_01", x, u, z, x * z); item(k, "sacks", -36, u, 59.5, Math.PI); pallet(k, [-31.6, u, 45.6], 0.1, { load: "boxes" });
  for (const z of [49, 55.6]) pendant(k, -34, u + 5.4, z, 1.6, 34, 0x4a5a48, under);
}
function yard(k: Kit) {
  const y = HILL; for (const x of [-7, 7]) { instead(k, () => k.box("limewash", x, y, 45, 1.3, 0.5, 1.3, { tint: STONE }), (g) => see.plinth(g, x, y, 45, 1.3, 0.5, x < 0 ? "LAST IN 1962" : "GREAT NONNO")); k.prop(x < 0 ? "horse_statue_01" : "marble_bust_01", x, y + 0.5, 45, Math.PI, x < 0 ? 5 : 2.4); }
  k.prop("painted_wooden_bench", -11, y, 47.4, Math.PI); k.prop("outdoor_table_chair_set_01", 10.8, y, 45.4, 0.7); bench(k, [4, y, 60.8], 0); crates(k, [23.4, y, 47], 0.3, 4); k.prop("wine_barrel_01", 24.8, y, 49, 1); k.prop("wine_barrel_01", 25.4, y, 48.4, 2);
  // a cart waiting to go down
  cart(k, [-20.6, y, 52.4], 0.5); lowWall(k, [-25, 63], [-17, 63], y, 0.95, paint("limewash", STONE)); lowWall(k, [18, 62.6], [25, 62.6], y, 0.95, paint("limewash", STONE)); k.prop("covered_car", 30, y, 60, 0.4);
  // the pool nobody has time for
  unseen(k, () => { for (const [a, b, c, d] of around(PIT, [dug(POOL)])) k.slab("meadow", a, b, y - 0.5, y, c, d, { bevel: 0, tint: 0xf0e2c0 }); }); const tiles = (tint: number) => paint("whiteTile", tint);
  pool(k, { at: POOL, top: y + 0.13, water: y + 0.08, seat: y - 0.28, floor: y - 0.69, rim: 0.5, side: tiles(0xa8d4dc), bed: tiles(0x7cc0d0), line: tiles(0x5a9ab0) }); seen(k, (g) => see.poolside(g, ...POOL, y + 0.13, 0.5)); k.prop("rubber_duck_toy", 29, y + 0.06, 53.6, 1);
  for (let x = -46; x <= 46; x += 5.6) cypress(k, land.at(x + noise(x, 1) * 1.5, 78.6), { h: 9 + noise(x, 4) * 3 }); for (const [x, z] of [[-12, 68], [12, 67], [26, 69], [-27, 69]] as const) broadleaf(k, land.at(x, z), { h: 7.5, tint: 0xe8a040 });
  stoneWall(k, land, [[-48, 64], [-48, 46]], { h: 1.3 }); for (const [x, z] of [[-6, 70], [6, 73], [19, 73], [-20, 74]] as const) { instead(k, () => k.cyl("limewash", x, y, z, 0.7, 0.8, 0.55, 14, { tint: STONE }), (g) => see.tub(g, x, y, z)); bush(k, [x, y + 0.5, z], { r: 0.6, tint: 0xe0a060 }); }
}
/** A two-wheeled cart with grapes in it. */
function cart(k: Kit, [x, y, z]: V3, yaw: number, kind: see.Grape = "red") { plan.at({ x, y, z, yaw }, () => instead(k, () => { k.box("wood", 0, 0.62, 0, 1.5, 0.12, 2.6, { tint: 0xb89068 }); for (const e of [-1, 1]) { k.box("wood", e * 0.74, 0.74, 0, 0.06, 0.45, 2.6, { tint: 0xa87a54 }); k.box("wood", 0, 0.74, e * 1.27, 1.5, 0.45, 0.06, { tint: 0xa87a54 }); k.cyl("wood", e * 0.92 - 0.05, 0.62, 0, 0.62, 0.62, 0.1, 16, { roll: -Math.PI / 2, tint: 0x8a6448 }); k.cyl("plating", e * 0.92 - 0.06, 0.62, 0, 0.12, 0.12, 0.12, 10, { roll: -Math.PI / 2, solid: false, tint: 0x4a4440 }); beam(k, paint("wood", 0xa87a54), [e * 0.5, 0.66, 1.3], [e * 0.4, 0.2, 3.1], 0.09); } for (let i = 0; i < 26; i++) k.box("rubber", k.rand(-0.6, 0.6), k.rand(0.8, 1.1), k.rand(-1.1, 1.1), 0.34, 0.22, 0.34, { yaw: k.rand(0, 3), solid: false, tint: k.pick([0x7a4a78, 0x6a3a5c, 0x8a5a80]), bevel: 0.07 }); }, (g) => see.wagon(g, kind))); }

// ---------------------------------------------------------------- the chapel
/** Square bell tower. The stair goes round the inside, four flights to a turn; `turns` turns of 4.2 m each, then a belfry open on all sides. */
function campanile(k: Kit, x: number, y: number, z: number, turns: number) {
  const H = 2.4, T = 0.35, lane = 1.5, rise = 1.05, top = turns * 4.2, m = paint("sandstone", 0xffeed4), trim = paint("limewash", STONE);
  plan.at({ x, y, z }, () => {
    for (const s of [-1, 1]) { k.wall(m.surf, "x", s * (H - T / 2), -H, H, 0, top + 0.95, T, s > 0 ? [{ at: 0, w: 1.3, h: 2.15 }] : [], { tint: m.tint }); k.wall(m.surf, "z", s * (H - T / 2), -H + T, H - T, 0, top + 0.95, T, [], { tint: m.tint }); }
    const step = [["x+", -0.95, -lane], ["z+", lane, -0.95], ["x-", 0.95, lane], ["z-", -lane, 0.95]] as const, corner = [[lane, -lane], [lane, lane], [-lane, lane], [-lane, -lane]] as const;
    for (let i = 0; i < turns * 4; i++) { const [d, a, b] = step[i % 4]!, [u, v] = corner[i % 4]!; stairs(k, a, i * rise, b, d, 1.1, rise, { kind: "open", run: 1.9, m: paint("blocks", 0xe8d8c4), rails: [-1], rail: "wood" }); if (i < turns * 4 - 1) k.box("blocks", u, (i + 1) * rise - 0.2, v, 1.12, 0.2, 1.12, { bevel: 0, tint: 0xe8d8c4 }); }
    const c = H - T; for (const [x0, x1, z0, z1] of [[-0.93, c, -c, 0.93], [-c, -0.93, -c, -0.93], [0.93, c, 0.93, c]] as Rect[]) k.slab("slab", x0, x1, top - (x0 > 0 && z0 > 0 ? 0.07 : 0.2) /* thin over the last flight, or you'd have to duck */, top, z0, z1, { bevel: 0, tint: 0xf0e0cc }); rail(k, [0.93, top, 0.98], [-0.9, top, 0.98], "wood"); rail(k, [-0.98, top, 0.95], [-0.98, top, -0.9], "wood");
    // belfry: four corners, four arches, a bell and a roof
    for (const a of [-1, 1]) for (const b of [-1, 1]) k.box(m.surf, a * (H - 0.35), top + 0.95, b * (H - 0.35), 0.7, 2.2, 0.7, { tint: m.tint, bevel: 0 }); for (const s of [-1, 1]) { k.arch(m.surf, "x", s * (H - T / 2), 0, H * 2 - 1.4, top + 1.9, top + 3.15, T, 0, m.tint); k.arch(m.surf, "z", s * (H - T / 2), 0, H * 2 - 1.4, top + 1.9, top + 3.15, T, 0, m.tint); }
    for (const h of [4.2, 8.4, top - 0.1, top + 0.95, top + 3.05]) for (const s of [-1, 1]) { k.box(trim.surf, 0, h, s * H, H * 2 + 0.2, 0.14, 0.16, { tint: trim.tint, solid: false }); k.box(trim.surf, s * H, h, 0, 0.16, 0.14, H * 2 + 0.2, { tint: trim.tint, solid: false }); }
    for (const h of [2.9, 5.6]) for (const s of [-1, 1]) { k.box("pane", 0, h, s * (H + 0.005), 0.4, 1.4, 0.03, { solid: false, bevel: 0 }); k.box("pane", s * (H + 0.005), h, 0, 0.03, 1.4, 0.4, { solid: false, bevel: 0 }); for (const e of [-1, 1]) { k.box(trim.surf, e * 0.26, h, s * H, 0.12, 1.45, 0.1, { solid: false, tint: trim.tint }); k.box(trim.surf, s * H, h, e * 0.26, 0.1, 1.45, 0.12, { solid: false, tint: trim.tint }); } }
    k.box("wood", 0, top + 2.9, 0, H * 2 - 0.5, 0.16, 0.16, { solid: false, tint: 0x8a6448 }); bell(k, { at: [0, top + 2.15, 0], outline: [[0.42, 0], [0.36, 0.07], [0.29, 0.26], [0.25, 0.5], [0.17, 0.63], [0.05, 0.7]], seg: 20, m: paint("plating", 0xd8a850), solid: false, pivot: top + 2.95, yoke: [1, 0], toll: "chapel", weight: 0.6 }); unseen(k, () => k.cyl("plating", 0, top + 2.05, 0, 0.06, 0.06, 0.2, 8, { solid: false, tint: 0x5a4a38 }));
    const ridge = hipRoof(k, { x0: -H, x1: H, z0: -H, z1: H, y: top + 3.15, m: paint("roof"), wall: m, pitch: 0.42, over: 0.35 }); pole(k, paint("plating", 0x3a3430), [0, ridge - 0.1, 0], [0, ridge + 1.3, 0], 0.03); k.box("plating", 0, ridge + 0.85, 0, 0.6, 0.06, 0.05, { solid: false, tint: 0x3a3430 });
    pendant(k, 0, 4.2, 0, 0.8, 14, 0x5a5048);
    // a floor, and stone round the door with the door itself standing open against the wall
    seen(k, (g) => { const f: Face = { k: g, side: "z+", at: H }, n: Face = { k: g, side: "z-", at: H - T }; g.poly("blocks", [[-c, 0.016, c], [c, 0.016, c], [c, 0.016, -c], [-c, 0.016, -c]], [0, 1, 0], [[-c, c], [c, c], [c, -c], [-c, -c]], 0xe0d4c4, false, false); surround(f, 0, 0, 1.3, 2.15, { m: trim, thick: T }); g.box("blocks", 0, -0.04, H + 0.12, 1.7, 0.09, 0.5, { bevel: 0.02, tint: 0xd8d0c6 }); for (let i = 0; i < 4; i++) on(n, "wood", -1.33 + i * 0.29 + 0.02, 0.05, 0.06, 0.28, 2.06, 0.05, { tint: i % 2 ? 0x9a5a40 : 0x8c503a }); for (const q of [0.35, 1.7]) on(n, "plating", -0.88, q, 0.09, 1.1, 0.08, 0.015, { tint: 0x3a3430 }); });
  });
}
const BELL: V3 = [-13.4, KNOLL, -11.4], TURNS = 2;
/** Every shut window of the nave, from inside. */
function glassOf(k: Kit, nave: Built) { seen(k, (g) => { let n = 0; for (const f of nave.fronts) for (const h of f.gaps) if (h.shut && !h.door && /* no glass behind a door that stands open */ !f.gaps.some((d) => d.door && f.face.side[0] === "x" && Math.abs(d.at - h.at) < d.w * 1.5 + h.w / 2)) { const s = f.face.side, i = s[1] === "+" ? -1 : 1; see.stained({ k: g, side: (s[0]! + (s[1] === "+" ? "-" : "+")) as Face["side"], at: f.face.at + i * 0.49 }, h.at, h.lo, h.w, h.hi - h.lo, n++); } }); }
function chapel(k: Kit): Built {
  const y = KNOLL, st: Style = { ...STYLES.cottage, wall: paint("limewash", 0xfff0dc), storey: 5, thick: 0.45, window: { kind: "lattice", w: 0.9, h: 2.1, sill: 1.5, every: 3.4 }, door: { ...STYLES.cottage.door, w: 1.7, h: 2.7, tint: 0x9a5a40 }, arch: true, roof: { kind: "gable", m: paint("roof"), pitch: 0.55, over: 0.35, open: true }, chimney: undefined };
  const within = (a: V3) => a[0] > -25.2 && a[0] < -16.8 && a[2] > -24.6 && a[2] < -10.4, nave = strip(k, "wood", () => strip(k, "cloth", () => joined(k, y, () => quoined(k, [-25.6, -16.4, -25, -10], y, y + 4.8, () => building(k, { x0: -25.6, x1: -16.4, z0: -25, z1: -10, y, floors: 1, style: st, ridge: "z", doors: [["z+", -21], ["x+", -21.4, 0, { w: 1.4 }], ["x-", -14, 0, { w: 1.4 }]], windows: [["x-", -19.6, 0, { sill: 0.95, h: 2.6 }]], dress: [null] }))), within), (a) => within(a) && a[1] > y + 3.4 && a[1] < y + 3.8); // no curtains in a church, or rods for them
  seating(k, -21, y, -20.4, Math.PI, 5, 9, { kind: "pew" }); instead(k, () => { k.box("limewash", -21, y, -23.6, 2.6, 1.0, 1, { tint: STONE }); k.box("cloth", -21, y + 1.0, -23.6, 2.7, 0.03, 1.05, { solid: false, tint: 0xf4ece0 }); }, (g) => see.altar(g, -21, y, -23.6)); k.prop("brass_vase_03", -21.8, y + 1.03, -23.6, 0); k.prop("brass_vase_03", -20.2, y + 1.03, -23.6, 1); k.prop("gothic_statue", -21, y + 0.6, -24.35, 0); k.box("limewash", -21, y, -24.35, 1.2, 0.6, 0.6, { tint: STONE });
  instead(k, () => k.cable([-21, y + 6.4, -17], [-21, y + 4.1, -17], 0, 0.02), (g) => g.cyl("rubber", -21, y + 3.1, -17, 0.012, 0.012, 4.4, 5, { caps: false, tint: 0x3a3430 }));
  glassOf(k, nave); lantern(k, "lantern_chandelier_01", -21, y + 3.1, -17, 0); k.lamp([-21, y + 3.4, -17], 0xffc890, 34, 10);
  campanile(k, ...BELL, TURNS);
  // its yard: a wall to duck behind, a few graves, somewhere to sit
  stoneWall(k, land, [[-31, -7.6], [-31, -26]], { h: 1.1, ivy: 0.3 }); stoneWall(k, land, [[-30.4, -7.4], [-23, -7.4]], { h: 0.95 }); stoneWall(k, land, [[-19, -7.4], [-11, -7.4]], { h: 0.95 }); stoneWall(k, land, [[-10.8, -14], [-10.8, -26]], { h: 1.1 });
  for (const [x, z, t] of [[-28.4, -12, 0], [-28.6, -15, 0.1], [-28.2, -18.4, -0.1], [-28.5, -22, 0.05], [-13, -18.4, 0], [-13.4, -23, 0.1]] as const) { gravestone(k, land.at(x, z), Math.PI / 2 + t); flowers(k, land, x + 0.9, z, 0.6, 5); } k.prop("stone_fire_pit", -17, y, -8.6, 0); bench(k, [-24.6, y, -9.5], 0);
  cypress(k, land.at(-29.4, -9), { h: 11 }); cypress(k, land.at(-29.6, -25.6), { h: 10 }); cypress(k, land.at(-12.2, -26), { h: 12 }); return nave;
}

// ---------------------------------------------------------------- the aqueduct
function aqueduct(k: Kit) {
  const m = paint("oldBrick", 0xf4dcc4), stone = paint("blocks", 0xf0dcc4), W = 2.4, far = 45, lost = (z: number) => LOST.some((c) => Math.abs(c - z) < 0.1), crown = DECK - 0.35;
  for (let z = -42; z <= 42; z += 6) { const foot = land.sit(AQ, z, 1.4) - 0.5; k.slab(stone.surf, AQ - 1.35, AQ + 1.35, foot, foot + 1.6, z - 1.0, z + 1.0, { tint: stone.tint, bevel: 0.05 }); k.slab(m.surf, AQ - 1.1, AQ + 1.1, foot + 1.6, crown - 2.4, z - 0.8, z + 0.8, { bevel: 0, tint: m.tint }); k.slab("limewash", AQ - 1.28, AQ + 1.28, crown - 2.4, crown - 2.2, z - 0.96, z + 0.96, { tint: STONE }); k.slab(m.surf, AQ - 1.1, AQ + 1.1, crown - 2.2, crown, z - 0.8, z + 0.8, { bevel: 0, tint: m.tint }); }
  const runs: V2[] = []; let from = far; for (const c of LOST) { runs.push([c + 1.35, from]); from = c - 1.35; } runs.push([-far, from]);
  for (let z = -39; z <= 39; z += 6) if (!lost(z)) { k.arch(m.surf, "z", AQ, z, 4.4, crown - 2.2, crown, 2.2, 0, m.tint); } else for (const s of [-1, 1]) prism(k, m, "x", AQ - 1.1, AQ + 1.1, [[z + s * 2.2, crown], [z + s * 1.35, crown], [z + s * 1.7, crown - 0.7], [z + s * 2.2, crown - 1.5]]);
  for (const [a, b] of runs) {
    k.slab(stone.surf, AQ - W / 2, AQ + W / 2, crown, DECK, a, b, { tint: stone.tint, bevel: 0.03 });
    // the sides of the channel, knocked down here and there
    for (const s of [-1, 1]) for (let z = a; z < b - 0.2; z += 1.5) { const e = Math.min(b, z + 1.5), q = noise(z / 3 + s * 7, 3); if (q < 0.28 || Math.min(z - a, b - e) < 1) continue; pare(k, () => k.slab(stone.surf, AQ + s * (W / 2) - s * 0.3, AQ + s * (W / 2), DECK, DECK + (q > 0.62 ? 0.95 : 0.5), z, e, { tint: q > 0.5 ? 0xf0dcc4 : 0xe4d0b8, bevel: 0.03, draw: { min: [0, -0.07, 0] } }), below); }
  }
  for (const c of LOST) { seen(k, (g) => { for (const s of [-1, 1] as const) see.broken(g, AQ, 1.1, crown, c + s * 1.4, s); }); for (const s of [-1, 1]) takeoff(k, [AQ - 0.85, c + s * 1.42], [AQ + 0.85, c + s * 1.42], DECK); for (let i = 0; i < 4; i++) boulder(k, land.at(AQ + k.rand(-2, 2), c + k.rand(-1.6, 1.6)), k.rand(0.5, 0.95), k.rand(0.5, 0.8), { s: "oldBrick", tint: 0xf0d8c0 }); stones(k, land, AQ, c, 3.4, 14, "oldBrick", 0xf0d8c0); }
  // up from the hill, down to the farm
  const up = DECK - HILL; stairs(k, AQ, HILL, far + up * 1.42, "z-", 2.4, up, { m: stone, rails: [1, -1], rail: "wood" }); const down = DECK - FARM; stairs(k, AQ, FARM, -far - down * 1.42, "z+", 2.4, down, { m: stone, rails: [1, -1], rail: "wood" });
  climbs(k, [AQ - 1.14, 4.2, 35.2], [AQ - 1.14, 4.2, 36.8], 4); climbs(k, [AQ - 1.14, 1, -12.8], [AQ - 1.14, 1, -11.2], 6); climbs(k, [AQ - 1.14, 1.6, -36.8], [AQ - 1.14, 1.6, -35.2], 5);
}

// ---------------------------------------------------------------- the farm
interface Farm { house: Built; barn: Built; dairy: Built; wall: Spot[]; tower: Spot[] }
function farm(k: Kit): Farm {
  const y = FARM, stone = paint("rubbleWall", 0xf4e4cc), rust: Style = { ...STYLES.cottage, wall: paint("limewash", 0xf0c49c), storey: 3.2, window: { ...STYLES.cottage.window, shutters: [0x7a4a38, 0x8a5440] }, roof: { kind: "gable", m: paint("roof"), pitch: 0.55, over: 0.35 } };
  // the footing under a wall with a gate in it is a millimetre high, and the edge of the walk on top ought to be the wall's own stone
  const wall = pick(k, () => curtainWall(k, "z+", -44, -17, 24, y, 3, { m: stone, gate: { at: 0, w: 3.4, h: 2.7 }, stairs: { from: 9, toward: "+" } }), (p) => p[1] < y + 0.0015 && p[1] > y - 0.0005);
  regrain(k, "slab", "rubbleWall", rgb(stone.tint), (p, n) => Math.abs(n[2]) > 0.9 && p[1] > y + 2.5 && p[1] < y + 3 && Math.min(Math.abs(p[2] + 44), Math.abs(p[2] + 46.4)) < 0.02);
  const barn = joined(k, y, () => building(k, { x0: -31, x1: -17, z0: -58, z1: -44, y, floors: 2, style: { ...STYLES.barn, wall: paint("wood", 0xc87a58), inner: paint("wood", 0xfff0dc), floor: paint("sandstone", 0xe8e0d4), ceiling: 0xfff4e4, storey: 3.3 }, ridge: "z", doors: [["z+", -26], ["x+", -54], ["z-", -21, 0, { w: 2 }], ["z+", -21, 1, { w: 1.6, h: 2.2 }]], windows: [["x-", -50, 1], ["x+", -50, 1]], stairs: [{ side: "x-", from: -56.9, toward: "+" }], dress: ["barn", "store"] }));
  const house = joined(k, y, () => quoined(k, [-13, 6, -70, -60], y, y + 6, () => building(k, { x0: -13, x1: 6, z0: -70, z1: -60, y, floors: 2, style: rust, ridge: "x", doors: [["z+", 0], ["z-", -4], ["x+", -65]], windows: [["z+", -8, 1], ["z+", 0, 1], ["z+", -8]], stairs: [{ side: "z-", from: 3.6, toward: "-", floors: [0, 1] }], walls: [["z", -4, [-62.4]]], dress: ["home", "bedroom"], chimneys: [[-10.6, -65]] })));
  const dairy = joined(k, y, () => quoined(k, [11, 24, -66, -56], y, y + 2.9, () => building(k, { x0: 11, x1: 24, z0: -66, z1: -56, y, floors: 1, style: { ...rust, wall: paint("ochre", 0xffe4c0), roof: { kind: "flat", m: paint("terracotta", 0xf4e4d8) } }, doors: [["z+", 14], ["z-", 20], ["x-", -61]], windows: [["z+", 20]], stairs: [{ side: "x+", from: -64.8, toward: "+" }], dress: ["store"], gaps: [["x-", -61, 2.4], ["z+", 14, 2.4]] })));
  const tower = roundTower(k, 28.6, y, -48, 3, 8.8, { m: stone, trim: paint("limewash", STONE) });
  // the yard: a well, a tree to sit under, and the day's work
  instead(k, () => { k.cyl("blocks", -8, y - 0.1, -52, 1, 1, 0.95, 18, { tint: 0xe8d8c4 }); k.cyl("limewash", -8, y + 0.82, -52, 1.1, 1.1, 0.1, 18, { tint: STONE }); k.cyl("rubber", -8, y + 0.92, -52, 0.74, 0.74, 0.015, 18, { solid: false }); pole(k, paint("wood", 0xa88868), [-9, y + 2.25, -52], [-7, y + 2.25, -52], 0.07); }, (g) => see.well(g, -8, y, -52, 0.92)); for (const e of [-1, 1]) k.box("wood", -8 + e * 0.95, y + 0.9, -52, 0.12, 1.4, 0.12, { tint: 0xa88868 });
  const cw = [22.2, 23.6, -64.12, -60.26] as Rect; seen(k, (g) => { see.ceiling(g, around([11.42, 23.58, -65.58, -56.42], [cw]), y + 3.2 - 0.262, 0xe8dcc8, [13.4, 15.6, 19.4, 21.8].map((x) => [x, -65.58, -56.42] as const)); see.cheeses({ k: g, side: "z-", at: -56.44 }, 17.1, y, 2.2, 1.9); g.poly("slab", Array.from({ length: 14 }, (_, i): V3 => [28.6 + Math.cos(-i * 0.4488) * 2.5, y + 0.016, -48 + Math.sin(-i * 0.4488) * 2.5]), [0, 1, 0], Array.from({ length: 14 }, (_, i): V2 => [Math.cos(-i * 0.4488) * 2.5, Math.sin(-i * 0.4488) * 2.5]), 0xe0d8cc, false, false); }); unseen(k, () => k.box("wood", 17.1, y, -56.69, 2.2, 1.9, 0.5, { bevel: 0 }));
  broadleaf(k, [7, y, -54], { h: 8.5, tint: 0xe8b040, wide: 1.2 }); k.prop("wooden_picnic_table", 4.6, y, -54.6, 0.4); tractor(k, [-13, y, -48.4], 1.2, { tint: 0xb84a34, worn: 0.5 }); cart(k, [15.6, y, -51.6], -1.1); item(k, "hay", 20.6, y, -55.9, 0); item(k, "hay", 22.4, y, -55.9, 0); crates(k, [18.6, y, -47.8], 0.2, 4);
  for (const [x, z] of [[-14.6, -58.6], [-13.8, -58.2], [22.8, -50], [23, -51]] as const) k.prop("wine_barrel_01", x, y, z, x); bale(k, [-28, y, -61.4], 0.4); bale(k, [-25.6, y, -62], 1.3); bale(k, [-33.4, y, -52], 1.6); k.prop("wooden_ladder", -16.8, y, -51, Math.PI / 2);
  // washing, a trough, the hens' end of the yard, and the crates that came down this morning
  for (const x of [-4, 3.4]) k.box("wood", x, y, -57.6, 0.12, 2.4, 0.12, { tint: 0xa88868 }); k.cable([-4, y + 2.35, -57.6], [3.4, y + 2.35, -57.6], 0.14); k.drape([-3.4, y + 2.28, -57.6], [-1.6, y + 2.2, -57.6], [-1.6, y + 1.0, -57.6], [-3.4, y + 1.05, -57.6], 0.08, [0xf4ece0]); k.drape([1.2, y + 2.2, -57.6], [3, y + 2.28, -57.6], [3, y + 1.3, -57.6], [1.2, y + 1.25, -57.6], 0.08, [0x9a4a5a, 0xf4ece0], 5);
  instead(k, () => { k.box("sandstone", -3.6, y, -48.2, 2.6, 0.7, 0.9, { tint: 0xf0e4d0, bevel: 0.04 }); k.box("water", -3.6, y + 0.7, -48.2, 2.3, 0.012, 0.6, { solid: false, bevel: 0 }); }, (g) => see.trough(g, -3.6, y, -48.2, 2.6, 0.7, 0.9)); seen(k, (g) => see.pegs(g, [-4, y + 2.35, -57.6], [3.4, y + 2.35, -57.6], 0.14, [0.09, 0.2, 0.315, 0.71, 0.82, 0.935], [0.4, 0.45, 0.53, 0.58])); pallet(k, [4.4, y, -49.4], 0.3, { load: "boxes" }); pallet(k, [-11.4, y, -56], 1.2, { load: "sacks" }); for (const [i, n] of [3, 2, 4].entries()) for (let j = 0; j < n; j++) { const l = luck([i, j, 3], 7), x = 9.4 - i * 0.68 + l(-0.03, 0.03), z = -57.2 + l(-0.04, 0.04), t = l(-0.09, 0.09); k.prop("plastic_crate_02", x, y + j * 0.3, z, t); if (j === n - 1) seen(k, (g) => see.heap(g, [x, y + j * 0.3 + 0.18, z], 0.3, 0.44, 0.09, l, { yaw: t + Math.PI / 2, n: 7, leaves: 2, kind: i === 1 ? "white" : "red" })); } bale(k, [22.4, y, -47.4], 0.3, "square"); fence(k, land, [[-16.6, -60.4], [-13.4, -60.4]], { kind: "wire" }); bush(k, [-12.6, y, -59.4], { r: 0.6 }); bush(k, [3.4, y, -59.4], { r: 0.6, tint: 0xf0a080 }); lowWall(k, [9, -53.4], [13, -53.4], y);
  landing(k, -16.98, -14, y + 2.2, -52.6, -49.4, { kind: "wood", legs: y }); lowWall(k, [28, -63], [34, -63], y); lowWall(k, [-40, -62], [-34, -62], y); lowWall(k, [-24, -68], [-18, -68], y);
  for (const x of [-46, -39, -32, -25, -18, 12, 19, 26, 33, 40, 46]) { const p = land.at(x + noise(x, 2) * 2, -78.5); if (x % 2) cypress(k, p, { h: 9 }); else broadleaf(k, p, { h: 8, tint: 0xd88838 }); } fence(k, land, [[-46, -47], [-46, -70]], { kind: "rail" }); fence(k, land, [[46, -47], [46, -70]], { kind: "rail" });
  return { house, barn, dairy, wall, tower };
}

// ---------------------------------------------------------------- everything in between
function between(k: Kit) {
  bridge(k, [0, 0.36, 0], [0, 0.36, -9.2], { kind: "stone", w: 4.4, bed: -0.7, m: paint("blocks", 0xf0e0cc) });
  for (const [x, a, b] of [[25, 0.6, -7.6], [-14.6, 1.2, -7.2]] as const) bridge(k, [x, 0.42, a], [x, 0.42, b], { kind: "plank", w: 1.8, bed: -0.6 });
  // the avenue. Every tree is a trunk's worth of cover and a skirt of leaves
  for (let z = 36; z >= -40; z -= 6.4) { if (z < 2 && z > -11) continue; for (const s of [-1, 1]) cypress(k, land.at(s * 4.1, z + s * 0.4), { h: 8.5 + noise(z, s) * 3.5, wide: 1.1 }); }
  cart(k, land.at(1.3, 25), 2.9); k.prop("wine_barrel_01", ...land.at(-0.4, 23.8), 0); k.prop("wine_barrel_01", ...land.at(-1.2, 24.4), 0); const [bx, by, bz] = land.at(-1.3, -24); pallet(k, [bx, by, bz], 0.2, { load: "sacks" }); k.prop("wine_barrel_01", ...land.at(0, -24.6), 0); cart(k, land.at(1.2, -34.6), 0.35);
  for (const s of [-1, 1]) { k.box("blocks", s * 3.1, 0.2, -11, 0.9, 1.6, 0.9, { tint: 0xf0e0cc }); k.box("limewash", s * 3.1, 1.8, -11, 1.1, 0.16, 1.1, { tint: STONE }); instead(k, () => k.cyl("limewash", s * 3.1, 1.96, -11, 0.3, 0.05, 0.4, 12, { tint: STONE, solid: false }), (g) => see.finial(g, s * 3.1, 1.96, -11)); }
  // east: olives and loose walls under the arches. West: the old grove along the cellar road
  for (const [x, z] of [[45.4, 30], [46, 21], [45, 8], [46.4, -10], [45, -20], [46, -36], [34.6, 33], [35.4, 24], [30.6, 6], [36, -33]] as const) olive(k, land.at(x, z), { h: 4.8 });
  for (const [x, z] of [[-46, 9], [-41, 5.6], [-46.4, 0], [-36, -13], [-46.6, -13], [-46, -22], [-37, -23], [-46.4, -31], [-36.6, -36], [-45.6, -40], [-34, 24], [-42, 32], [-45, 23], [-33, 36], [-39, 20]] as const) olive(k, land.at(x, z), { h: 4.6 });
  stoneWall(k, land, [[-39, -16], [-39, -22]], { h: 1 }); stoneWall(k, land, [[-44.4, -26.4], [-40, -27.4]], { h: 1.05 }); stoneWall(k, land, [[-39.6, -40], [-33.6, -41]], { h: 1 }); stoneWall(k, land, [[-46, 11], [-39, 10.4]], { h: 1 }); stoneWall(k, land, [[33.4, -13], [38, -12.6]], { h: 1 }); stoneWall(k, land, [[37, 8], [32, 9]], { h: 1 }); stoneWall(k, land, [[31.6, -31], [37.4, -30]], { h: 1 }); stoneWall(k, land, [[42.4, 1.6], [47, 1.4]], { h: 1 });
  // pickers' lunch, a trailer half full, and a boulder the plough goes round
  crates(k, land.at(24.4, 3.6), 0.4, 5); k.prop("wooden_picnic_table", ...land.at(28.4, 9), 1.3); k.prop("boombox", 28.4, land.y(28.4, 9) + 0.76, 9, 1); boulder(k, land.at(-10.6, 6.6), 1.5, 1.5); boulder(k, land.at(-36, 8), 1.1, 1.0); boulder(k, land.at(6.4, -25), 1.0, 0.9); tractor(k, land.at(32.6, -9.6), 0.2, { tint: 0x5a7a9a, worn: 0.4 }); cart(k, land.at(-12, -28.8), 1.5, "white"); for (const [x, z] of [[-8.6, 16.9], [36, 27], [-30, 17], [32, -24.4]] as const) k.prop("wine_barrel_01", ...land.at(x, z), x);
  for (const s of [-1, 1]) stoneWall(k, land, [[s * 49.4, 78], [s * 49.4, 30], [s * 49.4, -10], [s * 49.4, -78]], { h: 1.2, worn: 0.35, coping: false });
  const trodden = [...INDOORS.map((h) => [Math.min(...h.map((p) => p[0])), Math.max(...h.map((p) => p[0])), Math.min(...h.map((p) => p[1])), Math.max(...h.map((p) => p[1]))] as const)], indoor = ([x, , z]: V3) => trodden.some(([a, b, c, d]) => x > a - 0.55 && x < b + 0.55 && z > c - 0.55 && z < d + 0.55);
  pick(k, () => { tufts(k, land, [-48, 48], [-44, 42], 900, { cell: "straw", size: 0.8, tint: 0xf0d090, ok: (x, z) => Math.abs(x) > 3.4 && !inVines(x, z) }); tufts(k, land, [-48, 48], [-44, 78], 600, { cell: "grass", tint: 0xe8d890, ok: (x, z) => !inVines(x, z) && !(x > -42.5 && x < -27.5 && z > 43) && !(x > 25 && x < 35 && z > 50 && z < 57) }); }, indoor); for (const [x, z] of [[-40, 38], [44, 14], [-7, 13], [34, -39], [-14, -29]] as const) flowers(k, land, x, z, 2, 14);
  for (let i = 0; i < 40; i++) { const x = k.rand(-46, 46), z = -4 + k.rand(-3.6, 3.6); if (Math.abs(x) > 4) stones(k, land, x, z, 1.4, 3); }
}
function beyond(k: Kit) {
  scatter(k, land, [-104, 104], [-130, 130], 230, 9, (p, i) => (i % 3 ? cypress(k, p, { h: k.rand(8, 13), far: true }) : broadleaf(k, p, { h: 8, tint: 0xd89a40, far: true })), (x, z) => Math.abs(x) > SIDE + 5 || Math.abs(z) > END + 5);
  // fields between the hills, or you see sky under them
  for (let i = 0; i < 48; i++) { const P = (a: number, r: number, y: number): V3 => [Math.cos(a * 0.1309) * r, y, Math.sin(a * 0.1309) * r], q = [P(i, 190, 5), P(i + 1, 190, 5), P(i + 1, 900, 14), P(i, 900, 14)]; k.poly("meadow", q, [0, 1, 0], q.map((p): V2 => [p[0], p[2]]), 0xd8c494, false, false); }
  horizon(k, "hills", { r: 200, y: 4, tint: 0xf0dcb0 }); hemIn(k, [-SIDE + 0.4, SIDE - 0.4], [-END + 0.4, END - 0.4], 34, -4); k.clip(-SIDE - 1, SIDE + 1, 33, 34, -END - 1, END + 1);
}

// ---------------------------------------------------------------- bots
function fights(h: Fort, f: Farm, nave: Built) {
  const far = { marksman: true }, toward = (g: Spot, s: 1 | -1) => g.out[1] * s > 0.5;
  // few posts at the back of either side: bots pick one anywhere, and a man at the back door is a man out of the fight
  // the villa: two windows, the roof, the garden wall
  plan.guard(h.villa.windows[1]!.slice(0, 2), far); plan.line([-11, 48], [-4, 48], HILL + 6.8, [0, -1], 1, far); plan.line([4, 48], [11, 48], HILL + 6.8, [0, -1], 1, far); plan.guard(h.store.windows[1]!.slice(0, 2));
  plan.row(HILL, {}, [-15, 42.2, -15, 41], [8, 42.2, 7, 41], [-27, 42.2, -26, 41], [28.6, 42.2, 28.6, 41], [15, 42.4, 14.4, 41], [26, 47.6, 22, 45]);
  plan.row(3.92, {}, [-28, 18.4, -27, 17], [-9, 18.4, -8, 17], [9, 18.4, 8, 17], [33, 18.4, 32.4, 17]); plan.row(CELLAR, {}, [TUNNEL - 0.9, 38, TUNNEL + 0.6, 36.4], [TUNNEL + 1, 28.6, TUNNEL, 27]);
  // down on the flat, both banks
  for (const [a, b, c, d] of [[29.6, 6.4, 29, 4.4], [-12.6, 7.4, -12.6, 5.6], [-35.4, 9.8, -36.6, 7.6], [34.6, 9.8, 34.4, 7.2], [-41, 12, -42.6, 9.6], [7, 2, 6.4, 0.6], [44.6, 2.8, 44, 0.6]] as const) plan.post(land.at(a, b), land.at(c, d));
  for (const [a, b, c, d] of [[-27, -8.8, -26.6, -7.9], [-14.4, -8.6, -13, -8.3], [-40.4, -18.8, -40.2, -16], [-42.4, -28.6, -42.4, -25.4], [35.6, -14, 34, -11.8], [34, -32, 33, -29], [-37, -42, -37, -39], [7.4, -26.4, 7.6, -24.4], [30.6, -12.2, 30.6, -8.6], [-6, -29.6, -6.4, -27.4], [44, -22, 43.4, -17]] as const) plan.post(land.at(a, b), land.at(c, d));
  plan.guard(nave.windows[0]!); plan.row(BELL[1] + TURNS * 4.2, { ...far, team: 1 }, [BELL[0] + 1.4, BELL[2] - 0.4, BELL[0] + 0.2, BELL[2] + 0.2]);
  // the farm: over its wall, the tower, the loft, upstairs, the dairy roof
  plan.guard(f.wall, { every: 4 }); plan.guard(f.tower.filter((g) => toward(g, 1)), { every: 2, ...far }); plan.guard(f.barn.doors[1]!, far); plan.guard(f.house.windows[1]!, far); plan.line([12, -56], [22, -56], FARM + 3.2, [0, 1], 2, far);
}

const Y = (x: number, z: number): V3 => land.at(x, z), H = (x: number, z: number): V3 => [x, HILL, z], F = (x: number, z: number): V3 => [x, FARM, z];
const harvest: MapPlan = {
  id: "harvest", ...lit("golden", 1.35, { exposure: 1.02, saturation: 1.03, fogDensity: 0.003 }), sound: { music: "souk", bed: "dunes" },
  bounds: { min: [-SIDE, -2.4, -END], max: [SIDE, 22, END] },
  wide: { cell: 0.5, roof: 17, reach: 1.5 }, uniform: { enemy: 0x8c4468, friend: 0x3f8a9c },
  lanes: plan.lanes(
    [H(-2, 70), H(-5, 62), H(-5, 57.6), H(0, 54), H(0, 45), Y(0, 34), Y(-1, 18), Y(0, 4), [0, 0.6, -4.6], Y(0, -13), Y(0, -30), F(0, -42), F(0, -50), F(0, -58), F(0, -63), F(-4, -72)],
    [H(-22, 70), H(-33, 63), H(-34, 57), H(-40.8, 55), [-41, CELLAR, 45], [TUNNEL, CELLAR, 45.6], [TUNNEL, CELLAR, 34], [TUNNEL + 0.4, CELLAR, 27], [TUNNEL, CELLAR, 16], Y(-37.4, 2), Y(-40.5, -12), Y(-41.6, -24), Y(-37.4, -38), F(-36.4, -48), F(-35, -60), F(-16, -73)],
    [H(-12, 72), H(-20, 62), H(-20, 43), Y(-20.6, 37), Y(-19.6, 30), Y(-14.6, 19), Y(-15, 8), Y(-14.6, 2), Y(-14.6, -8), Y(-21, -6.6), F(-21, -12), F(-18.6, -18), F(-17.8, -21.4), Y(-14, -21.4), Y(-13, -28.8), Y(-7.2, -36), F(-13, -42.6), F(-26, -42), F(-24, -50), F(-21, -60), F(-14, -73)],
    [H(16, 71), H(22, 60), H(20, 43), Y(20, 37), Y(24, 30), Y(25, 19), Y(25, 8), Y(25, 2), Y(25, -9), Y(26, -17), Y(31.4, -25), Y(33, -40), F(32.6, -52), F(27, -60), F(8, -73)],
  ),
  spawns: [[H(-8, 66), H(-2, 72), H(5, 67), H(12, 73), H(-15, 72), H(20, 67), H(-22, 67), H(2, 76)], [F(-9, -73.5), F(-3, -75.6), F(3, -73), F(9, -75), F(-16, -72), F(16, -72), F(-22, -74), F(22, -74)]],
  posts: plan.posts, menu: { pos: [27, 11, 37], look: [-10, 3, -14] },
  ambience: [{ cue: "wind", at: [-4, 10, -10], radius: 50, gain: 0.4 }, { cue: "fountain", at: [10, 0.4, -5], radius: 16, gain: 0.35 }, { cue: "creak", at: [TUNNEL, 2, 48], radius: 14, gain: 0.5 }],
  build: (kit) => plan.build(kit, (k) => {
    land.build(k); dig(k, [...GONE, PIT]); cutOut(k, INDOORS); terraces(k); const h = hill(k), f = farm(k), nave = chapel(k); aqueduct(k); vineyards(k); between(k); beyond(k); fights(h, f, nave); refit(k); settle(k, TWICE); repaint(k, "rubble", "rubbleWall"); specks(k, ["blocks", "limewash", "parquet", "woodLight", "concrete", "sandstone", "slab"]);
  }),
};
export default harvest;
