import type { Kit, MapPlan } from "../kit";
import { building, mass, skyline, STYLES, type Built, type Style } from "../parts/buildings";
import { around, beam, IRON, paint, pole, prism, STONE, type Face, type Rect, type V3 } from "../parts/forms";
import { bulbs, item, poster, signboard } from "../parts/inside";
import { instead, pare, luck, seen, sizes, stain } from "../parts/hand";
import { placed } from "../parts/mesh";
import { column, curtainWall, lowWall } from "../parts/masonry";
import { Plan } from "../parts/plan";
import { tank } from "../parts/steel";
import { bridge, landing, mouth, rail, stairs, takeoff, tunnel, wallLamp } from "../parts/ways";
import { beyond, bedClutter, flex, mud, pools, vault } from "./forts/canal";
import { damp, distant, grain, hang, hidden, hoops, lived, quick, rain, tide, weather, yard, type Box } from "./forts/finish";
import { busy, chalk, clock, coats, curtain, picture, rod, runner, shelf } from "./forts/rooms";
import { bed, bench, block, flag, hay, lead, logs, plate, sheet, well } from "./forts/yard";

/*
 * Two households, one canal. Each has a fort 18 m back from the water: a front wing with a terrace over the door, wings round a courtyard, a tower at the back.
 * Everything is laid out for the south fort (z > 0) and turned half way round for the north, so a jump on your left is on theirs too.
 * Ways over: the covered bridge, its roof (terrace, hoist, roof), the canal bed, the stumps of two old bridges, and the sewer, which starts in the courtyard and meets the other one in a cistern under the water.
 */
const plan = new Plan("turn"), F1 = 3.6, TOP = 10.8, BED = -3.2, SEWER = -6.2, SIDE = 25, END = 55;

const base: Style = { ...STYLES.timbered, storey: F1, roof: { kind: "merlons", m: paint("woodLight", 0xd0b898) } };
const CREAM: Style = { ...base, wall: paint("limewash", 0xffe9c4), timber: { tint: 0x7a563c, from: 0 }, trim: paint("wood", 0x8a6448) };
const BLUE: Style = { ...base, wall: paint("limewash", 0x9fd0d8), timber: { tint: 0xf0e4d0, from: 0 }, trim: paint("wood", 0xe8d8c0), inner: paint("limewash", 0xe8f0ec), frame: 0xf4ece0, window: { ...base.window, shutters: [0x2f6f80, 0x3a7f8c] }, door: { ...base.door, tint: 0x2f6f80 }, roof: { kind: "merlons", m: paint("woodLight", 0xe0d0b8) } };

function half(k: Kit) {
  const st = plan.by(BLUE, CREAM), tiles = plan.by(paint("zinc", 0xb8ccd4), paint("roof")), gable: Style = { ...st, roof: { kind: "gable", m: tiles, pitch: 0.7, over: 0.2 } }, terrace: Style = { ...st, roof: { kind: "flat", m: paint("terracotta", plan.by(0xe8e0d8, 0xffffff)) } };
  ground(k); const w = wings(k, st, gable, terrace); front(k); yards(k); water(k); sewer(k); jokes(k); fights(w);
}

// ---------------------------------------------------------------- ground
const WELL: Rect = [-8.6, -6.8, 32.4, 37];
function ground(k: Kit) {
  const bare = sizes(k); for (const [a, b, c, d] of around([-SIDE, SIDE, 7.4, 45], [WELL])) k.slab("cobble", a, b, -0.5, 0, c, d, { bevel: 0, tint: 0xf0e4d8 });
  k.slab("gravel", -SIDE, SIDE, -0.5, 0, 45, END, { bevel: 0, tint: 0xf0e0c8 });
  const dirt = yard([[-17, 17, 18, 27], [-17, -9, 27, 45], [-9, 9, 38, 45], [9, 17, 27, 46.4], [-SIDE - 1, -SIDE, 0, END], [SIDE, SIDE + 1, 0, END], [-SIDE, SIDE, END, END + 1], [-SIDE, -17, 19, 20], [17, SIDE, 22, 23]]); for (const s of ["cobble", "gravel"] as const) weather(k, bare, s, { step: 1.5, only: (n) => n[1] > 0.5, tint: dirt });
  // the canal wall and its coping
  const was = sizes(k); k.slab("blocks", -SIDE, SIDE, BED - 0.3, -0.12, 7, 7.5, { bevel: 0, tint: 0xd8d0c8 }); for (let x = -SIDE; x < SIDE; x += 1.25) k.slab("limewash", x + 0.006, x + 1.244, -0.12, 0.02, 6.94, 7.52, { bevel: 0.02, tint: STONE });
  weather(k, was, "blocks", { step: 1.3, cuts: [0.32, 0.75, 1.2, 1.7, 2.6], only: (n) => n[2] < -0.5, tint: tide(BED, 0.85) }); instead(k, () => k.slab("mud", -SIDE, SIDE, BED - 0.02, BED + 0.7, 6.97, 7.01, { solid: false, bevel: 0, tint: 0x8a9a78 }), () => {});
}

// ---------------------------------------------------------------- the fort
interface Wings { front: Built; east: Built; west: Built; back: Built; tower: Built; walls: Built["gaps"][] }
function wings(k: Kit, st: Style, gable: Style, terrace: Style): Wings {
  // every house gets gone over as soon as it's up: `up` is told where it stands, how many floors it has, and which sides show the brackets under its parapet
  const up = (make: () => Built, b: Box, floors: number, crown: [Face["side"], number, number][]) => {
    const was = sizes(k), models = k.props.length, out = make(), inside = [0, F1, F1 * 2].slice(0, floors), top = floors * F1, wet = rain(0, top), dry = lived(inside), T = st.thick; hang(k, was, b); busy(k, models);
    const outdoors = (p: V3, n: V3) => (n[0] > 0.5 ? p[0] > b.x1 - 0.01 : n[0] < -0.5 ? p[0] < b.x0 + 0.01 : n[2] > 0.5 ? p[2] > b.z1 - 0.01 : p[2] < b.z0 + 0.01);
    weather(k, was, "limewash", { step: 1.6, cuts: [0.25, 0.8, 1.6, 2.6, -0.3], from: 0.3, only: (n, p) => Math.abs(n[1]) < 0.5 && !outdoors(p, n) && p[0] > b.x0 + T && p[0] < b.x1 - T && p[2] > b.z0 + T && p[2] < b.z1 - T, tint: dry });
    weather(k, was, "limewash", { step: 1.5, cuts: [0.9, 1.6, 2.9, 4.4, 6, -0.7], from: 0.3, only: (n, p) => Math.abs(n[1]) < 0.5 && outdoors(p, n), tint: wet });
    seen(k, (g) => { for (const [side, a, c] of crown) plate({ k: g, side, at: { "x-": b.x0, "x+": b.x1, "z-": b.z0, "z+": b.z1 }[side] }, a, c, top, st.trim.tint); for (const s of out.windows.flat()) { const y = s.at[1] + st.window.sill + st.window.h + 0.04, [ox, oz] = s.out, p: V3 = [s.at[0] - ox * 0.12, y, s.at[2] - oz * 0.12]; const A: V3 = [p[0] - oz * 0.95, y, p[2] - ox * 0.95], B: V3 = [p[0] + oz * 0.95, y, p[2] + ox * 0.95], tint = luck(p, 1).pick([0xf4e8d8, 0xd8a090, 0xa8c4c0, 0xe0c890]); rod(g, A, B, [ox, oz]); for (const [q, r] of [[A, B], [B, A]] as const) curtain(g, q, r, luck(q, 2)(0.4, 0.55), st.window.h + 0.2, [ox, oz], tint); } });
    return out;
  };
  const front = up(() => building(k, { x0: -17, x1: 17, z0: 18, z1: 27, floors: 2, style: st, doors: [["z-", 0, 0, { w: 2.4 }], ["z-", 11.6], ["z+", 0, 0, { w: 2.2 }], ["z+", 12.4], ["z-", 0, 1, { w: 2 }], ["z+", -13, 1, { bare: true }], ["z+", 12.4, 1, { bare: true }], ["x-", 20.2, 1, { bare: true }], ["x+", 23.2, 1, { bare: true }]], windows: [["z-", -11], ["z-", -11, 1], ["z-", 11.6, 1], ["z+", 3.4, 1]],
    stairs: [{ side: "x-", from: 25.9, toward: "-" }], walls: [["z", -6.4, [22]], ["z", 6.4, [22]], ["z", -7.4, [22.6], 1], ["z", 7.4, [22.6], 1]], dress: ["tavern", "home"], clear: [[-3, 3, 18, 27]], chimneys: [[8.6, 25]] }), { x0: -17, x1: 17, z0: 18, z1: 27 }, 2, [["z-", -17, 17], ["x-", 18, 27], ["x+", 18, 27], ["z+", -17, 9]]);
  const west = up(() => building(k, { x0: -17, x1: -9, z0: 27, z1: 38, floors: 1, style: terrace, doors: [["x+", 30.6], ["z+", -13, 0, { bare: true }]], windows: [["x-", 36]], dress: ["workshop"], bare: ["z-", "z+"] }), { x0: -17, x1: -9, z0: 27, z1: 38 }, 1, [["x-", 27, 38], ["x+", 27, 38]]);
  const east = up(() => building(k, { x0: 9, x1: 17, z0: 27, z1: 38, floors: 2, style: gable, ridge: "z", doors: [["x-", 32.4], ["z-", 12.4, 0, { bare: true }], ["z-", 12.4, 1, { bare: true }], ["z+", 12, 0, { bare: true }], ["z+", 12, 1, { bare: true }]], windows: [["x-", 32.4, 1], ["x+", 32.4, 1]], dress: ["store", "bedroom"] }), { x0: 9, x1: 17, z0: 27, z1: 38 }, 2, []);
  const back = up(() => building(k, { x0: -17, x1: 9, z0: 38, z1: 45, floors: 1, style: terrace, doors: [["z+", -9], ["z-", -2.4], ["z-", -13, 0, { bare: true }]], walls: [["z", -6, [41.6]]], dress: ["barracks"], gaps: [["z-", -13, 7.5], ["z-", 0.4, 1.9], ["x+", 43, 1.7], ["z+", 3, 2]] }), { x0: -17, x1: 9, z0: 38, z1: 45 }, 1, [["z+", -17, 9], ["z-", -9, 9], ["x-", 38, 45]]);
  const tower = up(() => building(k, { x0: 9, x1: 17, z0: 38, z1: 46.4, floors: 3, style: st, doors: [["z-", 12, 0, { bare: true }], ["z-", 12, 1, { bare: true }], ["x-", 43, 1], ["z+", 11.4]], windows: [["x-", 41, 2], ["x+", 40.6, 2]], stairs: [{ side: "x+", from: 45.3, toward: "-" }], dress: ["store", "office", "barracks"] }), { x0: 9, x1: 17, z0: 38, z1: 46.4 }, 3, [["z-", 9, 17], ["z+", 9, 17], ["x-", 38, 46.4], ["x+", 38, 46.4]]); ceilings(k, st); rooms(k);
  // the garden walls join the forts to the edge of the map, with a walk along the top that comes out upstairs
  const m = plan.by(paint("blocks", 0xdce0e0), paint("blocks", 0xf0e0d0)), walls = [curtainWall(k, "z-", 19, -SIDE, -17, 0, F1, { m, gate: { at: -22.6, w: 2.3, h: 2.8 } }), curtainWall(k, "z-", 22, 17, SIDE, 0, F1, { m, gate: { at: 19.7, w: 2.3, h: 2.8 }, stairs: { from: 24.6, toward: "-" } })];
  // up from the courtyard to the roofs at the back
  const [hx] = stairs(k, 6.6, 0, 37.2, "x-", 1.5, F1, { rails: [-1], rail: "wood", m: paint("blocks", 0xe8e0d8) }); k.slab("slab", hx - 1.4, hx, F1 - 0.3, F1, 36.45, 38.3, { bevel: 0 }); rail(k, [hx - 1.36, F1, 36.5], [hx, F1, 36.5], "wood"); rail(k, [hx - 1.36, F1, 36.5], [hx - 1.36, F1, 38], "wood"); k.box("wood", hx - 1.2, 0, 36.65, 0.18, F1 - 0.3, 0.18);
  return { front, west, east, back, tower, walls };
}

/** Under the terraces you looked up at the backs of the roof tiles. Now there's plaster, and lead over the joints where two decks meet and flickered through each other. */
function ceilings(k: Kit, st: Style) {
  const y = F1 - 0.266, was = sizes(k); seen(k, (g) => {
    for (const [a, b, c, d] of [[-16.64, -9.36, 27.36, 37.64], [-16.64, 8.64, 38.36, 44.64]] as const) g.poly("limewash", [[a, y, c], [b, y, c], [b, y, d], [a, y, d]], [0, -1, 0], [[a, c], [b, c], [b, d], [a, d]], st.ceiling, false);
    lead(g, -16.7, -9.02, F1, 37.72, 38.3); lead(g, -16.98, -9.02, F1, 26.96, 27.2); lead(g, 8.7, 8.99, F1, 38.3, 44.7);
  });
  weather(k, was, "limewash", { step: 1.4, tint: (p) => { const t = 0.94 + 0.12 * Math.sin(p[0] * 1.3 + p[2]) * Math.sin(p[2] * 0.9); return [t, t * 0.985, t * 0.95]; } });
}
/** What the household has put up on its walls, and down on its floors. */
function rooms(k: Kit) {
  seen(k, (g) => {
    const w = (side: Face["side"], at: number): Face => ({ k: g, side, at });
    // the hall, and the tavern on either side of it
    runner(g, -0.85, 0.85, 0.012, 18.7, 26.3, plan.by(0x2f6470, 0x8a3228), plan.by(0xd8c090, 0x2a3a4a)); coats(w("x+", -6.33), 19.7, 1.72, 4); picture(w("x+", -6.33), 24, 1.75, 0.8, 0.56, 0); picture(w("x-", 6.33), 24.4, 1.75, 0.62, 0.8, 2); picture(w("x-", 6.33), 25.5, 1.6, 0.44, 0.34, 1); clock(w("x-", 6.33), 19.9, 1.95); shelf(w("x-", -6.47), 24.5, 1.55, 1.3); picture(w("x+", 6.47), 24.6, 1.7, 0.9, 0.6, 1); chalk(w("x+", 6.47), plan.by("TAB CLOSED", "NO CREDIT"), 20, 1.75, 0.13);
    // upstairs
    picture(w("x+", -7.33), 20.2, F1 + 1.7, 0.66, 0.84, 2); picture(w("x+", -7.33), 25.1, F1 + 1.65, 0.9, 0.58, 1); clock(w("x-", 7.33), 20.4, F1 + 1.95); shelf(w("x-", 7.33), 25, F1 + 1.5, 1.4); picture(w("x-", -7.47), 25, F1 + 1.7, 0.8, 0.56, 0); picture(w("x+", 7.47), 20.2, F1 + 1.7, 0.7, 0.5, 0);
    // where they sleep
    coats(w("x-", -6.07), 43.6, 1.75, 3); shelf(w("x+", -5.93), 39.5, 1.6, 1.1); picture(w("x+", -5.93), 43.5, 1.7, 0.56, 0.7, 2); chalk(w("x-", -6.07), plan.by("DAY 212", "DAY 213"), 39.4, 1.85, 0.16);
  });
}

/** The terrace over the front door, the hoist you jump to from it, and the bridge roof after that. */
function front(k: Kit) {
  landing(k, -6, 6, F1, 15.9, 18, { kind: "wood", rails: ["x0", "x1"], legs: 0 }); rail(k, [-6, F1, 15.94], [-1.6, F1, 15.94], "wood"); rail(k, [1.6, F1, 15.94], [6, F1, 15.94], "wood"); takeoff(k, [-1.5, 16], [1.5, 16], F1);
  for (const x of [-5.9, -2, 2, 5.9]) for (const e of [-1, 1]) beam(k, paint("wood", 0xa88868), [x, F1 - 1, 16.05], [x + e * 0.7, F1 - 0.2, 16.05], 0.1, 0.12);
  landing(k, -1.8, 1.8, F1 - 0.1, 10.9, 13.2, { kind: "wood", legs: 0 }); takeoff(k, [-1.6, 13.05], [1.6, 13.05], F1 - 0.1); takeoff(k, [-1.6, 11.05], [1.6, 11.05], F1 - 0.1);
  // the jib that swings things over the water
  for (const e of [-1, 1]) beam(k, paint("wood", 0xa88868), [e * 1.7, 0.4, 13.1], [e * 1.7, F1 - 0.4, 11], 0.1, 0.12); k.box("wood", 1.65, F1 - 0.1, 12.95, 0.2, 2.6, 0.2, { tint: 0xa88868 }); beam(k, paint("wood", 0xa88868), [1.65, F1 + 2.4, 13.3], [1.65, F1 + 2.4, 9.6], 0.14, 0.18); beam(k, paint("wood", 0xa88868), [1.65, F1 + 1.3, 12.9], [1.65, F1 + 2.4, 11.6], 0.1, 0.1); k.cable([1.65, F1 + 2.35, 9.8], [1.65, F1 + 0.2, 9.8], 0, 0.018); item(k, "barrels", 3.4, 0, 12.4, -Math.PI / 2);
  // cover on the bank, low enough to shoot over
  lowWall(k, [-16.6, 9.6], [-10.6, 9.6], 0); lowWall(k, [5, 13.6], [9.6, 13.6], 0); lowWall(k, [16, 10.6], [20.6, 10.6], 0); lowWall(k, [-8, 15], [-8, 12], 0);
  k.prop("wooden_crate_02", -4.4, 0, 9.6, 0.2); k.prop("wooden_crate_01", -4.3, 0.45, 9.6, 0.5); k.prop("wooden_crate_02", -5.4, 0, 9.4, -0.1); k.prop("barrel_03", 9.2, 0, 10.2, 0.4); k.prop("wooden_crate_02", 21.8, 0, 16, 0.4); k.prop("wooden_crate_02", 23, 0, 16.2, 0.1); k.prop("wooden_crate_01", 22.4, 0.45, 16.1, 0.8);
  const f: Face = { k, side: "z-", at: 18 }; for (const x of [-8.4, 8.2]) wallLamp(f, x, 3);
}

// ---------------------------------------------------------------- yards
function yards(k: Kit) {
  // courtyard: the way down to the sewer, a table, the washing
  for (const [a, b] of [[[-6.7, 0, 32.4], [-6.7, 0, 36.2]], [[-8.7, 0, 32.35], [-6.7, 0, 32.35]]] as [V3, V3][]) rail(k, a, b, "iron");
  k.prop("wooden_table_02", 4.6, 0, 30.4, 0.3); k.prop("plastic_monobloc_chair_01", 4.4, 0, 31.3, Math.PI); k.prop("plastic_monobloc_chair_01", 5.6, 0, 29.6, -0.6); item(k, "barrels", 8.9, 0, 35.2, -Math.PI / 2); butt(k, [6.8, 0, 28.8], { r: 0.8, high: 1.6, legs: 0 });
  const line = k.cable([-9, 5.7, 29.4], [9, 5.7, 29.4], 0.35), l = luck([0, 5.7, 29.4], 1);
  instead(k, () => { k.drape([-8.9, 5.6, 29.4], [-4, 5.4, 29.4], [-4, 4.0, 29.4], [-8.9, 4.2, 29.4], 0.1, plan.by([0xf4ece0, 0x3f8f9c], [0xf4ece0, 0xc85a40]), 6); k.drape([1, 5.35, 29.4], [4.4, 5.4, 29.4], [4.4, 4.2, 29.4], [1, 4.1, 29.4], 0.08, [0xf0dcb8]); }, (g) => { sheet(g, l, line, 0.03, 0.15, 1.35, plan.by([0xf4ece0, 0x3f8f9c], [0xf4ece0, 0xc85a40]), 6); sheet(g, l, line, 0.17, 0.27, 1.2, [0xe8dcc8]); sheet(g, l, line, 0.555, 0.66, 1.3, [0xf0dcb8]); sheet(g, l, line, 0.675, 0.745, 0.95, plan.by([0xd8a090], [0xa8c4c0])); }); bulbs(k, [-9, 3.4, 34], [9, 4.2, 35.6], 16, 0.7);
  // west: a lean-to you can climb, and from it the roof
  landing(k, -19.8, -17, 2.1, 28.4, 34.2, { kind: "wood", legs: 0 }); item(k, "shelves", -17.05, 0, 33, -Math.PI / 2); k.prop("wooden_crate_02", -18.6, 0, 30.4, 0.2); k.prop("wooden_crate_02", -20.6, 0, 31, 0.5); lowWall(k, [-24.6, 34], [-21.4, 34], 0); lowWall(k, [-SIDE, 13.6], [-21.6, 13.6], 0);
  // east: the woodpile and the water tank
  butt(k, [22.6, 0, 33.4], { r: 1.2, high: 1.9, legs: 1.6 }); lowWall(k, [17.6, 38], [21, 38], 0); bales(k, 17.1, 28.6, Math.PI / 2); bales(k, 17.1, 35.4, Math.PI / 2);
  // the yard at the back where the household gets up
  mass(k, { x0: 19.4, x1: 24.6, z0: 45, z1: 50, floors: 1, style: "shed", faces: ["x-", "z-", "z+", "x+"], doors: [["x-", 47.4, 0, { w: 2.2, h: 2.6 }]] }); bales(k, -20, 54.6, Math.PI); joiner(k, -4, 45.1, 0, false); item(k, "barrels", 6, 0, 45.1, 0); item(k, "sacks", -14.6, 0, 45.1, 0); k.prop("covered_car", -21.6, 0, 48.4, 0.12); item(k, "crates", 13, 0, 54.7, Math.PI);
  // the well, and the wood somebody never finished chopping
  const slate = plan.by(paint("zinc", 0xb8ccd4), paint("roof")), at = { well: luck([-6.6, 0, 51], 2), wood: luck([4, 0, 54], 2) };
  k.cyl("blocks", -6.6, -0.1, 51, 0.95, 0.9, 0.85, 18, { tint: 0xdcd4cc, caps: false }); instead(k, () => { k.cyl("limewash", -6.6, 0.74, 51, 1.04, 1.04, 0.1, 18, { tint: STONE }); k.cyl("rubber", -6.6, 0.83, 51, 0.7, 0.7, 0.015, 18, { solid: false }); for (const e of [-1, 1]) k.box("wood", -6.6 + e * 0.86, 0.8, 51, 0.12, 1.5, 0.12, { tint: 0xa88868 }); pole(k, paint("wood", 0xa88868), [-7.5, 1.85, 51], [-5.7, 1.85, 51], 0.06); }, (g) => placed(g, [-6.6, 0, 51], 0, () => well(g, at.well)));
  for (const e of [-1, 1]) prism(k, slate, "x", -7.8, -5.4, [[51, 2.86], [51 + e * 1.05, 2.22], [51 + e * 1.05, 2.28], [51, 2.93]]);
  instead(k, () => { for (let i = 0; i < 9; i++) pole(k, paint("wood", 0xd8b090), [3.2 + (i % 3) * 0.32 + (i > 5 ? 0.16 : 0), 0.14 + Math.floor(i / 3) * 0.26, 53.2], [3.2 + (i % 3) * 0.32 + (i > 5 ? 0.16 : 0), 0.14 + Math.floor(i / 3) * 0.26, 54.6], 0.15, true, 8); k.cyl("wood", 5.2, 0, 54, 0.32, 0.3, 0.5, 12, { tint: 0xc8a080 }); }, (g) => { placed(g, [3.56, 0, 53.2], 0, () => logs(g, at.wood)); placed(g, [5.2, 0, 54], plan.by(0, 2), () => block(g, at.wood)); }); joiner(k, -8.6, 54.9, Math.PI, true);
  for (const z of [51.4, 53.2]) instead(k, () => { k.slab("wood", 14.4, 19, -0.05, 0.3, z - 0.55, z + 0.55, { tint: 0xb89070, bevel: 0.02 }); k.slab("mud", 14.5, 18.9, 0.3, 0.34, z - 0.45, z + 0.45, { solid: false, bevel: 0, tint: 0xb09880 }); }, (g) => bed(g, luck([16.7, 0, z], 2), 14.4, 19, z - 0.55, z + 0.55));
  const path = (g: Kit, x: number, z: number, end: number) => g.slab("cobble", -11.4, x, -0.02, 0.012, z, end, { solid: false, bevel: 0, tint: 0xf0e4d8 });
  instead(k, () => path(k, 13, 45, 47.6), (g) => {
    pare(g, () => path(g, 9, 45, 46.4), (nx, ny, nz) => nx > 0.99 || ny < -0.99 || nz > 0.99);
    pare(g, () => path(g, 13, 46.4, 47.6), (_x, ny, nz) => ny < -0.99 || nz < -0.99);
  }); for (const x of [-16.6, -11.8]) k.box("wood", x, 0, 53.6, 0.12, 2.3, 0.12, { tint: 0xa88868 }); const wire = k.cable([-16.6, 2.25, 53.6], [-11.8, 2.25, 53.6], 0.12); instead(k, () => { k.drape([-16.2, 2.15, 53.6], [-14.6, 2.1, 53.6], [-14.6, 0.9, 53.6], [-16.2, 0.95, 53.6], 0.1, [0xf4ece0]); k.drape([-14.2, 2.1, 53.6], [-12.5, 2.15, 53.6], [-12.5, 1.3, 53.6], [-14.2, 1.25, 53.6], 0.08, plan.by([0x3f8f9c, 0xf4ece0], [0xc85a40, 0xf4ece0]), 5); }, (g) => { sheet(g, l, wire, 0.07, 0.4, 1.15, [0xf4ece0]); sheet(g, l, wire, 0.47, 0.83, 0.85, plan.by([0x3f8f9c, 0xf4ece0], [0xc85a40, 0xf4ece0]), 5); sheet(g, l, wire, 0.86, 0.95, 0.5, [0xd8a858]); });
  landing(k, 1.4, 4.6, 1.7, 45, 47.2, { kind: "wood", legs: 0 }); k.prop("wooden_crate_02", 5.3, 0, 47.4, 0.2);
  // round the edge: a garden wall, and the neighbours' neighbours looking over it
  const brick = paint("oldBrick", 0xe8dcd0), wall = sizes(k); for (const s of [-1, 1]) { k.slab(brick.surf, s * SIDE, s * (SIDE + 0.4), -0.5, 3.4, 7, END + 0.4, { bevel: 0, tint: brick.tint, draw: { min: [0, 0, 0.5] } }); k.slab("limewash", s * (SIDE - 0.06), s * (SIDE + 0.46), 3.4, 3.52, 7, END + 0.4, { tint: STONE, draw: { min: [0, 0, 0.5] } }); for (let z = 10; z < END; z += 5) k.box(brick.surf, s * SIDE, 0, z, 0.24, 3.4, 0.6, { solid: false, bevel: 0.02, tint: 0xd8c8bc }); }
  k.slab(brick.surf, -SIDE, SIDE, -0.5, 3.4, END, END + 0.4, { bevel: 0, tint: brick.tint }); k.slab("limewash", -SIDE, SIDE, 3.4, 3.52, END - 0.06, END + 0.46, { tint: STONE });
  weather(k, wall, "oldBrick", { step: 1.6, cuts: [0.7, 1.2, 2.2, 3.1, 3.6], from: 6, only: (n, p) => Math.abs(n[1]) < 0.5 && Math.abs(p[0]) < SIDE + 0.1 && p[2] < END + 0.1, tint: rain(0, 3.4) });
  distant(() => { for (const [z0, z1, style, floors] of [[9, 20, "townhouse", 2], [21, 30, "tenement", 3], [31.5, 42, "cottage", 2], [43, 54, "townhouse", 3]] as const) mass(k, { x0: SIDE + 5, x1: SIDE + 13, z0, z1, style, floors, faces: ["x-", "z-", "z+"], ridge: "z", chimneys: [[SIDE + 9, z0 + 2]] });
  for (const [z0, z1, style, floors] of [[9, 17, "tenement", 3], [18, 29, "townhouse", 2], [30, 41, "townhouse", 3], [42, 52, "cottage", 2]] as const) mass(k, { x0: -SIDE - 13, x1: -SIDE - 5, z0, z1, style, floors, faces: ["x+", "z-", "z+"], ridge: "z", chimneys: [[-SIDE - 9, z1 - 2]] }); });
}
/** A water butt whose hoops fit. */
function butt(k: Kit, at: V3, o: { r: number; high: number; legs: number }) { const was = sizes(k); tank(k, ...at, o); hoops(k, was, [at[0], at[1] + o.legs + (o.legs > 0.3 ? 0.14 : 0), at[2]], o.r, o.high); }
const bales = (k: Kit, x: number, z: number, yaw: number) => instead(k, () => item(k, "hay", x, 0, z, yaw), (g) => { const l = luck([x, 0, z], 2); placed(g, [x, 0, z], yaw, () => hay(g, l)); });
const joiner = (k: Kit, x: number, z: number, yaw: number, board: boolean) => instead(k, () => item(k, "bench", x, 0, z, yaw), (g) => { const l = luck([x, 0, z], 2); placed(g, [x, 0, z], yaw, () => bench(g, l, board)); });

// ---------------------------------------------------------------- water and what's under it
function water(k: Kit) {
  // stairs down to the bed, both turned to the middle
  for (const s of [-1, 1] as const) { const [hx] = stairs(k, s * 8.4, BED, 6.15, s > 0 ? "x+" : "x-", 1.6, -BED, { m: paint("blocks", 0xdcd4cc), rails: [s], rail: "iron" }); k.slab("blocks", Math.min(hx, hx + s * 1.7), Math.max(hx, hx + s * 1.7), BED, 0, 5.35, 7, { bevel: 0, tint: 0xdcd4cc }); rail(k, [hx, 0, 5.4], [hx + s * 1.7, 0, 5.4], "iron"); rail(k, [hx + s * 1.66, 0, 5.4], [hx + s * 1.66, 0, 7], "iron"); }
  // stumps of the old bridge, one long jump apart
  for (const [x, z] of [[20, 2.75], [-20, 2.75]] as const) { const was = sizes(k); k.box("blocks", x, BED - 0.1, z, 2.4, -BED - 0.05, 2.4, { tint: 0xd8ccc0, bevel: 0.05 }); k.box("limewash", x, -0.16, z, 2.6, 0.16, 2.5, { tint: STONE, bevel: 0.03 }); for (const e of [-1, 1]) takeoff(k, [x - 1, z + e * 1.16], [x + 1, z + e * 1.16], 0); weather(k, was, "blocks", { step: 1.2, cuts: [0.42, 0.8, 1.25, 1.8], from: 3, only: (n) => Math.abs(n[1]) < 0.5, tint: tide(BED, 0.75) }); instead(k, () => k.box("mud", x, BED, z, 2.5, 0.5, 2.5, { solid: false, tint: 0x8a9a78 }), () => {}); }
  for (const x of [20, -20]) takeoff(k, [x - 1, 7.1], [x + 1, 7.1], 0.02);
  // where the canal leaves the map
  for (const s of [-1, 1]) { k.wall("blocks", "z", s * (SIDE + 0.2), 0, 7.5, BED - 0.3, 3.4, 0.4, [{ at: 2.2, w: 4.41, h: 3.4, sill: 0.3 }], { tint: 0xd8d0c8 }); k.slab("limewash", s * SIDE - 0.3, s * SIDE + 0.5, 3.4, 3.52, 0, 7.5, { tint: STONE }); k.slab("limewash", s * SIDE - 0.08, s * SIDE + 0.45, 0.1, 0.45, 0, 4.7, { tint: STONE, solid: false }); for (let z = 0.2; z < 4.4; z += 0.4) k.box("enamel", s * (SIDE + 0.2), BED - 0.1, z, 0.06, 3.5, 0.06, { tint: IRON, bevel: 0 }); for (const y of [-2.2, -0.7]) k.slab("enamel", s * (SIDE + 0.2) - 0.05, s * (SIDE + 0.2) + 0.05, y, y + 0.1, 0, 4.4, { tint: IRON, bevel: 0 }); }
}
function middle(k: Kit) {
  const hole: Rect[] = [[1.3, 5, 1.3, 2.9], [-5, -1.3, -2.9, -1.3]], was = sizes(k);
  for (const [a, b, c, d] of around([-SIDE, SIDE, -7, 7], hole)) k.slab("cracked", a, b, BED - 0.3, BED, c, d, { bevel: 0, tint: 0xd0c4a8 });
  weather(k, was, "cracked", { step: 0.95, only: (n) => n[1] > 0.5, tint: mud });
  instead(k, () => { for (const [a, b] of [[-SIDE, -6], [6.4, SIDE]] as const) k.slab("water", a, b, BED + 0.012, BED + 0.03, -1.1, 0.9, { solid: false, bevel: 0 }); }, (g) => { pools(g, BED); bedClutter(g, BED); }); beyond(k, SIDE, BED);
  bridge(k, [0, 0.03, -8], [0, 0.03, 8], { kind: "covered", w: 4.4, bed: BED, eaves: 2.55, roof: paint("roof", 0xf0e0d4) });
  // the cistern
  const m = paint("oldBrick", 0xf0e0d4), S = SEWER, dry = sizes(k); vault(k, S, BED - 0.3, hole); k.slab("concrete", -9, 9, S - 0.4, S, -3.2, 3.2, { bevel: 0 }); for (const s of [-1, 1]) { k.wall(m.surf, "x", s * 3.2, -9, 9, S - 0.4, BED - 0.3, 0.4, [{ at: -s * 7.7, w: 2.2, h: 2.2, sill: 0.4 }], { tint: m.tint }); k.slab(m.surf, s * 9 - 0.2, s * 9 + 0.2, S - 0.4, BED - 0.3, -3.4, 3.4, { bevel: 0, tint: m.tint }); mouth({ k, side: s > 0 ? "z-" : "z+", at: s * 3 }, -s * 7.7, S, 2.2, 1.9); }
  for (const x of [-6, 0, 6]) { column(k, x, S, 0, 0.3, BED - 0.3 - S, { m: paint("sandstone", 0xe8dccc) }); } k.slab("water", -5, 5, S + 0.004, S + 0.02, -0.9, 0.9, { solid: false, bevel: 0 });
  weather(k, dry, "oldBrick", { step: 1.3, cuts: [0.55, 1, 1.7, 2.5], from: 3, only: (n) => Math.abs(n[1]) < 0.5, tint: damp(S) }); weather(k, dry, "concrete", { step: 1.2, only: (n) => n[1] > 0.5, tint: (p, n) => { const d = Math.abs(p[2]); return damp(S - (d < 1.3 ? 0 : d < 2.4 ? 0.7 : 1.2))(p, n); } });
  for (const s of [-1, 1] as const) { stairs(k, s * 0.75, S, s * 2.1, s > 0 ? "x+" : "x-", 1.5, BED - S, { m: paint("blocks", 0xdcd4cc) }); for (const [x, z] of [[7, -1.2], [3, 1.4]] as const) { k.lamp([s * x, S + 1.9, s * z], 0xffc080, 26, 9); k.cyl("lampAmber", s * x, S + 2.25, s * z, 0.1, 0.12, 0.12, 10, { solid: false }); k.cyl("enamel", s * x, S + 2.36, s * z, 0.16, 0.1, 0.34, 10, { solid: false, tint: IRON }); seen(k, (g) => flex(g, s * x, s * z, S + 2.68, BED - 0.3)); } }
  // the world outside
  for (const e of [1, -1]) pare(k, () => { for (const s of [-1, 1]) k.slab("cobble", s * (SIDE + 0.4), s * 260, -0.6, -0.1, e * 7.4, e * 260, { bevel: 0, solid: false }); }, (_x, _y, z) => z * e < -0.99);
  for (const s of [-1, 1]) { k.slab("gravel", -SIDE - 0.4, SIDE + 0.4, -0.6, -0.1, s * (END + 0.4), s * 260, { bevel: 0, solid: false }); k.slab("water", s * (SIDE + 0.4), s * 260, BED, BED + 0.5, -7.4, 7.4, { bevel: 0, solid: false }); }
  skyline(k, { clear: [-SIDE - 16, SIDE + 16, -END - 6, END + 6], deep: 40, count: 110, high: [6, 13], keep: [[-300, 300, -14, 14]] });
  // nobody leaves: all of this is outside the walls, and the lid is far over the towers
  for (const s of [-1, 1]) { k.clip(Math.min(s * (SIDE + 0.05), s * (SIDE + 3)), Math.max(s * (SIDE + 0.05), s * (SIDE + 3)), BED - 1, 27, -END - 3, END + 3); k.clip(-SIDE - 3, SIDE + 3, -1, 27, Math.min(s * (END + 0.05), s * (END + 3)), Math.max(s * (END + 0.05), s * (END + 3))); } k.clip(-SIDE - 3, SIDE + 3, 26, 27, -END - 3, END + 3);
}
/** Down from the courtyard, under the front wing and the bank, and into the cistern. */
function sewer(k: Kit) {
  const x = -7.7, m = paint("oldBrick", 0xe8dcd4), foot = 28.2; const was = sizes(k); stain(k, () => tunnel(k, [x, SEWER, foot], [x, SEWER, 3.4], 2.2, 2.4, { stream: true }), (p) => (p[1] < SEWER + 0.022 && p[1] > SEWER + 0.003 && Math.abs(p[0] - x) < 0.46 ? [0.42, 0.3, 0.2] : 1)); weather(k, was, "oldBrick", { step: 1.4, cuts: [0.55, 0.95, 1.5], from: 6, only: (n, p) => Math.abs(n[0]) > 0.5 && Math.abs(p[0] - x) < 1.12, tint: damp(SEWER) }); weather(k, was, "concrete", { step: 1.1, from: 6, only: (n) => n[1] > 0.5, tint: damp(SEWER - 0.35) }); stairs(k, x, SEWER, foot, "z+", 1.8, -SEWER, { m: paint("blocks", 0xdcd4cc) });
  for (const [a, b] of [[WELL[0] - 0.35, WELL[0]], [WELL[1], WELL[1] + 0.35]] as const) k.slab(m.surf, a, b, SEWER - 0.4, -0.01, foot - 0.02, WELL[3] + 0.3, { bevel: 0, tint: m.tint, draw: b === WELL[0] ? { max: [0.035, 0, 0] } : { min: [-0.035, 0, 0] } }); k.slab(m.surf, WELL[0] - 0.3, WELL[1] + 0.3, SEWER + 2.4, -0.5, foot - 0.35, foot, { bevel: 0, tint: m.tint }); k.lamp([x, SEWER + 2.6, foot + 1.8], 0xffb060, 10, 7);
}

// ---------------------------------------------------------------- the feud
function jokes(k: Kit) {
  const wall: Face = { k, side: "z-", at: 18 }, ink = { board: paint("wood", plan.by(0x2f6f80, 0xa8483a)) };
  signboard(wall, plan.by("GOOD FENCES", "MIND YOUR OWN"), -11.6, 3.12, 0.4, ink); signboard({ k, side: "z-", at: 19 }, plan.by("OURS", "NOT YOURS"), -20, 2.75, 0.32, ink); signboard({ k, side: "z-", at: 15.9 }, plan.by("NO SALT TO LEND", "RETURN OUR LADDER"), 0, F1 - 0.62, 0.3, ink);
  // gnomes on watch over the water, and one that's fallen in
  for (const [x, y] of [[-14.8, 0.22], [-13.6, 0.12], [-12.4, -0.1]] as const) k.prop("garden_gnome", x, 0.95, 9.6, Math.PI + y); k.prop("garden_gnome", 6.6, 0.95, 13.6, Math.PI); k.prop("rubber_duck_toy", plan.by(-9.4, -12.6), BED + 0.03, 0.4, 1.2); k.prop("boombox", 5.2, F1, 16.6, Math.PI);
  k.prop("football", plan.by(-15.4, 3), 0, plan.by(12, 9.4), 0); k.prop("concrete_cat_statue", 9.4, 0, 17.4, Math.PI); k.prop("planter_pot_clay", -2, 0, 17.3, 0); k.prop("planter_pot_clay", 2, 0, 17.3, 1); k.prop("wooden_ladder", plan.by(-14, 8), 0, plan.by(27.6, 28), 0.2);
  // a flag each
  pole(k, paint("wood", 0xc8b090), [9.6, TOP + 0.9, 38.4], [9.6, TOP + 5.4, 38.4], 0.05); const own = plan.by([0x2f7f90, 0xf4ece0, 0x2f7f90], [0xc8503c, 0xf4ece0, 0xc8503c]); instead(k, () => k.drape([9.65, TOP + 5.3, 38.4], [9.65, TOP + 3.9, 38.4], [12, TOP + 3.8, 38.7], [12, TOP + 5.2, 38.7], 0.12, own, 3), (g) => flag(g, [9.66, TOP + 5.3, 38.4], 2.4, 1.4, own));
  instead(k, () => poster({ k, side: "z+", at: 27 }, "slipper", 5.6, 1.5), (g) => poster({ k: g, side: "x+", at: -9 }, "slipper", 29.06, 2.66));
}

// ---------------------------------------------------------------- bots
function fights(w: Wings) {
  const far = { marksman: true };
  plan.guard(w.front.gaps.filter((g) => g.out[1] < 0), { every: 4, ...far }); plan.guard(w.front.windows[1]!.filter((g) => g.out[1] < 0)); plan.guard(w.front.windows[0]!); plan.guard(w.front.doors[0]!.filter((g) => g.out[1] < 0)); plan.guard(w.tower.gaps.filter((g) => g.out[1] < 0), { every: 2, ...far }); plan.guard(w.tower.windows[2]!); for (const g of w.walls) plan.guard(g, { every: 2 });
  plan.row(F1, {}, [-4.4, 17.2, -4.4, 16.6], [4.4, 17.2, 4.4, 16.6], [-10.6, 36, -9.8, 33], [-12, 43.6, -4, 39], [4, 43.4, 5.6, 39.2]);
  plan.row(0, {}, [-15.4, 10.9, -13.8, 10.3], [8.6, 14.8, 7.4, 14.3], [19.6, 11.8, 18.4, 11.3], [-4.8, 10.7, -3.2, 10.8], [22.4, 17.4, 20.8, 16.6], [-23.8, 14.7, -22.8, 14.3], [-23.6, 35.1, -22.8, 34.7], [19.8, 39.1, 18.8, 38.7], [3, 36, 0, 33], [-5.6, 28.4, -3, 30], [7.6, 31.4, 5.6, 33.4]);
  plan.row(BED, {}, [-14, 4, -8, 3.4], [14.6, 4, 12, 1.6]); plan.row(SEWER, {}, [-8.2, 1.4, -7.2, 0.6], [-7.7, 25, -7.7, 18]);
}

const own = { yard: [[-10, 0, 50.5], [-9, 0, 47]] as V3[] };
/** A lane through one's own half that comes out the same way on the other side. */
const across = (l: V3[]): V3[] => [...l, ...l.map((p) => plan.twinOf(p)).reverse()];
const WEST: V3[] = [[-14, 0, 50.5], [-21, 0, 44], [-20.4, 0, 37], [-22.6, 0, 27], [-22.6, 0, 20], [-20, 0, 12], [-14, 0, 8], [-13.6, 0, 6.2], [-9, BED, 5.8], [-10, BED, 2]], EAST: V3[] = [[15, 0, 50.5], [18, 0, 46], [22, 0, 40], [19.8, 0, 31], [19.7, 0, 23], [18, 0, 13], [14, 0, 8], [13.6, 0, 6.2], [9, BED, 5.8], [10, BED, 2]];
const forts: MapPlan = {
  id: "forts", sound: { music: "rooftops", bed: "rooftops" },
  bounds: { min: [-26, -7.5, -56], max: [26, 15, 56] },
  sky: { hdr: "kloofendal_48d_partly_cloudy_puresky", sunAzimuth: 1.57, sunColor: [12, 11, 9.2], skyScale: 1.2 },
  look: { exposure: 0.62, fogDensity: 0.0022, fogHeight: 7, fogTint: [1.02, 1, 0.96], shafts: 0.6, lift: [0, 0.002, 0.008], gain: [1.02, 1, 0.98], saturation: 1.08, bloom: 0.06 },
  wide: { cell: 0.5, roof: 12, reach: 1 }, uniform: { enemy: 0xc85a40, friend: 0x3f8a9c },
  lanes: plan.lanes(
    across([...own.yard, [-9, 0, 42], [-7, 0, 41.6], [-3, 0, 41.6], [-2.4, 0, 36], [0, 0, 30], [0, 0, 22], [0, 0, 15], [0, 0, 8]]),
    [...WEST, ...EAST.map((p) => plan.twinOf(p)).reverse()],
    across([[-4, 0, 50.5], [-9, 0, 47], [-9, 0, 42], [-3, 0, 41.6], [-2.4, 0, 36], [-5, 0, 37.6], [-7.7, 0, 38 - 0.6], [-7.7, SEWER, 27], [-7.7, SEWER, 12], [-7.7, SEWER, 2], [-3.2, SEWER, 0]]),
    across([[8, 0, 51], [11.4, 0, 47.4], [12, 0, 41], [15, F1, 39.4], [12, F1, 37], [12.4, F1, 28], [12, F1, 22.6], [0, F1, 23], [0, F1, 17], [0, F1, 23], [0, 0, 15], [0, 0, 8]]),
  ),
  spawns: plan.spawns([[-14, 0, 52], [-9, 0, 53], [-4, 0, 52], [1, 0, 53], [6, 0, 51.6], [-11.6, 0, 49.4], [10.6, 0, 52.6], [-1.4, 0, 49.6]]),
  posts: plan.posts, menu: { pos: [16, 9.6, 12.5], look: [-6, 2.2, -14] },
  ambience: [{ cue: "fountain", at: [0, BED, 0], radius: 18, gain: 0.35 }, { cue: "creak", at: [0, 3, 12], radius: 12, gain: 0.6 }, { cue: "creak", at: [0, 3, -12], radius: 12, gain: 0.6 }, { cue: "wind", at: [0, 11, 0], radius: 50, gain: 0.4 }],
  build: (k) => { k.still = true; quick(k, () => plan.build(k, half, middle)); hidden(k); grain(k); },
};
export default forts;
