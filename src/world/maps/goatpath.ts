import type { Kit, MapPlan } from "../kit";
import { bell } from "../parts/bells";
import { balcony, STYLES, type Built, type Style } from "../parts/buildings";
import { CREAM, IRON, STONE, beam, paint, pole, prism, solid, type Face, type V2, type V3 } from "../parts/forms";
import { bush, ivy, olive } from "../parts/green";
import { cliff, horizon } from "../parts/ground";
import { seating, signboard } from "../parts/inside";
import { billows, luck, pare, near, seen, sizes, squeeze, uneven } from "../parts/hand";
import { lowWall } from "../parts/masonry";
import { hung } from "../parts/hung";
import { add, mix, noise, placed, smooth, rgb } from "../parts/mesh";
import { lit } from "../parts/moods";
import { loose } from "../parts/loose";
import { place, Plan } from "../parts/plan";
import { fishingBoat, skiff } from "../parts/vehicles";
import { shade } from "../steelwork";
import { landing, rail, stairs, takeoff, wallLamp } from "../parts/ways";
import { barrels, crates, umbrella } from "../parts/yard";
import { instead, quick } from "./goatpath/ghost";
import { goat as drawGoat, tufts, type Manner } from "./goatpath/herd";
import { octopus as driedOctopus, pithos, tray, type Crop } from "./goatpath/larder";
import { bollard as iron, coil, lighthouse, net, pot, tideline } from "./goatpath/quay";
import { altar, board, candle, chart, cheeses, clock, dressRoom, garlic, glasses, hank, herdBells, icon, jars, lifebelt, loaves, oars, oilLamp, pegs, peppers, plates, portrait, reface, shelf, slung, trophy, votive } from "./goatpath/rooms";
import { block, house, steps } from "./goatpath/trim";
import { lathe, stick } from "./goatpath/turn";
import { bedding, line, bougainvillea, chair, chimney, garment, lunch, oven, potted, ring, stone, trough, well, type Meal } from "./goatpath/street";

/*
 * A village that falls off a cliff into a harbour. Four floors of ground run the length of it: the quay, the middle street, the upper street and the goats' ledge under the rock.
 * One floor of a house is one terrace, so the roof of a low house is the street behind it, and a tall one is a way up: in at the bottom, out at the top.
 * It's drawn for z > 0 and mirrored, so both teams have the sea on the same hand. The south is white and blue; the north is painted, with red doors.
 * Down the middle go the great steps, from the windmill to the water. The long line is the sea wall, with one jump in it where the boats come in.
 */
const plan = new Plan("mirror"), QUAY = 0, MID = 3.6, UP = 7.2, LEDGE = 10.8, WALL = 1.5, WATER = -0.72, END = 54, BED = -1.3;
const PAVE = 0xfff4e4, ROCK = 0xe8c8a0, LIME = 0xfffdf8, TREADS = paint("limewash", 0xe0d8d0);

const south: Style = { ...STYLES.greek, storey: 3.6 }, north: Style = { ...south, frame: 0x8a3a30, door: { ...south.door, tint: 0x9a4034 }, window: { ...south.window, shutters: [0x9a4034, 0x4f7a5c] } };
/** A house in this side's colours. The south is all lime; the north paints every wall. */
const look = (hue: number, own: Partial<Style> = {}): Style => { const wall = own.wall ?? plan.by(paint("limewash", hue === 2 ? 0xe4f2ff : LIME), [paint("ochre", 0xffe0b0), paint("rosePlaster", 0xffd8cc), paint("limewash", 0xffe6b8)][hue]!); return { ...plan.by(south, north), roof: { kind: "flat", m: wall }, ...own, wall }; };
/** No two houses share a set of windows: tall ones for the captain, holes in the rock for the goatherd. */
const panes = (o: Partial<Style["window"]>) => ({ ...plan.by(south, north).window, ...o }), FIELD = paint("rubbleWall", 0xf4e8d8);

interface Houses { tavern: Built; captain: Built; boats: Built; baker: Built; chapel: Built; goatherd: Built; lookout: Built }
function half(k: Kit) { quick(k); terraces(k); let h!: Houses; reface(k, () => { h = houses(k); }, SKINS); rooms(k); mill(k); goatLedge(k); harbour(k); fronts(k); streets(k); roofs(k); yards(k); fights(h); }

// ---------------------------------------------------------------- the lie of the land
/** Steps up one terrace, and the block of ground at their head. */
function climb(k: Kit, foot: number, y: number, z: number, w: number, edge: number, rails: (1 | -1)[] = []) {
  const [head] = steps(k, () => stairs(k, foot, y, z, "x-", w, 3.6, { m: TREADS, rails, rail: "bars", tint: 0x3f78a8 })); k.slab("sandstone", edge, head, y - 0.2, y + 3.6, z - w / 2, z + w / 2, { bevel: 0, tint: PAVE });
  const edges = (g: Kit) => { for (let i = 0; i < 19; i++) g.box("limewash", foot - (5.112 / 19) * i - 0.03, y + (3.6 / 19) * (i + 1) - 0.004, z, 0.07, 0.012, w, { solid: false, bevel: 0 }); }; instead(k, () => edges(k), (g) => pare(g, () => edges(g), (nx, ny) => nx < -0.5 || ny < -0.5));
}
function terraces(k: Kit) {
  const step = (x0: number, x1: number, y: number, face: number) => { k.slab("rubbleWall", x0, x1, face, y - 0.12, 0, END, { bevel: 0, tint: 0xf4e8d8 }); k.slab("sandstone", x0, x1, y - 0.12, y, 0, END, { bevel: 0, tint: PAVE }); };
  k.slab("cobble", 0, 12, -2, QUAY, 0, 17, { bevel: 0, tint: 0xf0e0cc, draw: { min: [-0.035, 0, 0] } }); k.slab("cobble", 0, 22, -2, QUAY, 17, END, { bevel: 0, tint: 0xf0e0cc, draw: { min: [-0.035, 0, 0] } }); step(-12.5, 0, MID, -0.5); step(-28, -12.5, UP, MID - 0.5);
  // coping where a terrace ends in the open
  for (let z = 0; z < 17; z += 1.25) k.slab("limewash", 11.7, 12.05, -0.1, 0.03, z, z + 1.24, { bevel: 0.02, tint: STONE }); for (let x = 12; x < 22; x += 1.25) k.slab("limewash", x, x + 1.24, -0.1, 0.03, 16.95, 17.3, { bevel: 0.02, tint: STONE });
  // the great steps, then a stair up each alley, never one over another
  climb(k, 7.4, QUAY, 1.35, 2.7, 0); climb(k, -5.3, MID, 1.35, 2.7, -12.5); climb(k, 6.8, QUAY, 14.5, 2.9, 0, [1]); climb(k, -5.4, MID, 27.5, 2.9, -12.5, [-1]);
}

// ---------------------------------------------------------------- houses
function houses(k: Kit): Houses {
  // on the quay: a tavern whose roof is the street, a captain's house to go up through, a boat shed
  const tavern = house(k, { x0: 0, x1: 8, z0: 2.9, z1: 13, floors: 1, style: look(0, { window: panes({ w: 1.6, h: 1.4, every: 4, shutters: undefined }) }), doors: [["x+", 5.4], ["z+", 6.4]], windows: [["x+", 9.4]], blank: ["x-", "z-"], stairs: [{ side: "x-", from: 11.8, toward: "-" }], dress: ["tavern"], bare: ["x-"], gaps: [["z+", 4, 2.4]] });
  const captain = house(k, { x0: 0, x1: 8, z0: 16, z1: 27, floors: 2, style: look(2, { arch: false, crown: "cornice", quoins: true, bands: true, window: panes({ w: 1, h: 1.85, sill: 0.75, every: 2.7, boxes: 0 }) }), doors: [["x+", 19], ["x-", 19, 1, { w: 1.5 }], ["x+", 19.5, 1, { w: 1.7, bare: true }]], windows: [["x+", 24, 0, { w: 1.4 }]], balconies: [["x+", 24, 1]], blank: [["x-", 16, 27]], stairs: [{ side: "z+", from: 6.8, toward: "-" }], head: "open", dress: ["store", "home"], gaps: [["x-", 21.4, 2], ["z-", 5, 2.4], ["z+", 5.6, 2]] });
  const boats = house(k, { x0: 0, x1: 8, z0: 27, z1: 38, floors: 1, style: look(1, { wall: paint("rubbleWall", plan.by(0xfffaf0, 0xf0d0b4)), roof: { kind: "flat", m: paint("rubbleWall", plan.by(0xfffaf0, 0xf0d0b4)) } }), doors: [["x+", 30.4, 0, { w: 2.4, h: 2.7, bare: true }], ["z+", 5]], windows: [["x+", 35.2]], blank: ["x-"], dress: ["workshop"], bare: ["x-"] });
  // on the middle street: the baker's goes up to the upper street, the chapel's roof is part of it
  const baker = house(k, { x0: -12.5, x1: -4.5, z0: 2.9, z1: 15, y: MID, floors: 2, style: look(1, { window: panes({ w: 0.8, h: 0.95, sill: 1.2, every: 2, boxes: 0.6 }) }), doors: [["x+", 8], ["x-", 12, 1], ["x+", 12.4, 1, { w: 1.5 }]], windows: [["x+", 12.4, 0, { w: 1.3, h: 1.45, sill: 0.9 }], ["x+", 8, 1, { w: 1.3, h: 1.45, sill: 0.9 }]], blank: [["x-", 2.9, 15]], stairs: [{ side: "z-", from: -5.7, toward: "-" }], head: "open", dress: ["shop", "bedroom"], gaps: [["x-", 12.6, 2.6], ["z+", -9, 2]] });
  const chapel = house(k, { x0: -12.5, x1: -4.5, z0: 15, z1: 26, y: MID, floors: 1, style: { ...look(0), wall: paint("limewash", LIME) }, doors: [["x+", 20.5, 0, { w: 1.9, h: 2.7 }]], blank: ["x-", "z-", "z+"], stairs: [{ side: "x-", from: 24.8, toward: "-" }], head: "open", dress: [null], bare: ["x-", "z-"], gaps: [["x+", 21.4, 2]] });
  seating(k, -7.6, MID, 23.2, Math.PI / 2, 2, 2, { kind: "pew" }); seating(k, -7.6, MID, 17.6, Math.PI / 2, 2, 2, { kind: "pew" }); k.lamp([-8.4, MID + 2.2, 20.5], 0xffd8a0, 26, 9); k.box("limewash", -9.8, MID, 17.2, 0.8, 1, 1.8, { tint: 0xf4ece0 });
  dome(k, -7.6, UP, 18.3, 2.3); bells(k);
  block(k, { x0: -12.5, x1: -4.5, z0: 29, z1: 40, y: MID, floors: 2, style: look(2, { window: panes({ w: 1.4, h: 1.7, sill: 0.8, every: 4.4 }) }), faces: ["x+", "z-", "z+", "x-"], doors: [["x+", 33], ["x-", 35, 1]] });
  // under the rock: the goatherd's roof is the goats' ledge, and the lookout has the best view that isn't the mill's
  const goatherd = house(k, { x0: -22.5, x1: -16, z0: 11, z1: 20.4, y: UP, floors: 1, style: look(0, { wall: FIELD, roof: { kind: "flat", m: FIELD }, arch: false, trim: paint("wood", 0xb89a78), window: panes({ w: 0.9, h: 0.9, sill: 1.2, every: 3, boxes: 0 }) }), doors: [["x+", 17.6], ["z+", -18.6]], windows: [["x+", 13.8, 0, { w: 1.3, h: 1.45, sill: 0.9 }]], blank: ["x-"], dress: ["home"], bare: ["x-"], gaps: [["x+", 12.6, 2.6], ["z+", -19.4, 2.4]] });
  const lookout = house(k, { x0: -22.5, x1: -16, z0: 23.4, z1: 34.6, y: UP, floors: 2, style: look(1, { wall: FIELD, upper: look(1).wall, roof: { kind: "flat", m: look(1).wall }, arch: false, window: panes({ w: 1.3, h: 1.5, every: 3.7 }) }), doors: [["x+", 31.6], ["x-", 25.6, 1]], windows: [["x+", 27.4, 0], ["x+", 26.4, 1], ["x+", 31.6, 1]], blank: [["x-", 23.4, 34.6]], stairs: [{ side: "x-", from: 33.4, toward: "-" }], dress: ["store", "home"], gaps: [["z-", -19.4, 2.2], ["x+", 29, 2]] });
  return { tavern, captain, boats, baker, chapel, goatherd, lookout };
}
/** Is it part of this floor? */
const floor = (x0: number, x1: number, z0: number, z1: number, h: number) => (_: number, x: number, y: number, z: number) => x > x0 && x < x1 && z > z0 && z < z1 && Math.abs(y - h) < 0.06, home = floor(-0.1, 8.1, 15.9, 27.1, MID), bed = floor(-12.6, -4.4, 2.8, 15.1, UP);
/** Only floors are tiled: the sides of a stair are plastered like the wall it climbs. Upstairs has boards, sheds have whatever they were built on, and no ceiling is made of rubble. */
const SKINS = [
  { from: "floorTile", to: "limewash", where: (up: number) => up < 0.5, tint: [1.02, 1.04, 1.06] as V3 },
  { from: "floorTile", to: "woodLight", where: (up: number, x: number, y: number, z: number) => home(up, x, y, z) || bed(up, x, y, z), tint: [0.72, 0.6, 0.48] as V3 },
  { from: "floorTile", to: "sandstone", where: floor(-22.6, -15.9, 10.9, 20.5, UP), tint: [0.95, 0.95, 0.95] as V3 },
  { from: "floorTile", to: "concrete", where: floor(-0.1, 8.1, 26.9, 38.1, QUAY), tint: [0.62, 0.64, 0.66] as V3 },
  { from: "rubbleWall", to: "limewash", where: (up: number) => up < -0.9, tint: [1, 1, 1] as V3 },
] as const;
/** What they've put up on the walls. The two teams' houses are the same shape and nobody would say they were alike. */
function rooms(k: Kit) {
  const E = Math.PI / 2, N = Math.PI, T = 0.447, blue = 0x2f6fa8, red = 0xa83a2c, s = plan.side > 0;
  // tavern
  dressRoom(k, [
    [[4, QUAY, 2.9 + T], 0, s ? [[board(["TODAY", "FISH", "ALSO FISH", "NO CHIPS"]), 1.1, 2.15], [plates(5), -2, 2.75], [garlic(0.9), 2.45, 2.7], [garlic(0.6), 2.75, 2.7], [peppers(0.8), 3.05, 2.7]] : [[board(["MENU", "NO"]), 1.1, 2.2], [plates(4), -2, 2.75], [trophy(0xb07858), 2.7, 2.1]]],
    [[0 + T, QUAY, 5], E, s ? [[trophy(), 0.6, 2.1], [portrait("boat"), -0.6, 1.9]] : [[portrait("captain"), 0.8, 1.95], [lifebelt(), 0, 2.1], [clock, -0.8, 2.2]]],
    [[4, QUAY, 13 - T], N, [[shelf(1.5, glasses, 0.14), 2.1, 2.1], [portrait("sea"), 2.1, 1.65]]],
    // the captain keeps his gear downstairs and his memories up
    [[0 + T, QUAY, 20], E, s ? [[oars, 0.6, 1.75], [hank, -1.4, 1.9], [hank, -1.85, 1.85], [shelf(1.4, jars), -3, 1.9], [lifebelt(), 2.4, 2]] : [[shelf(1.8, jars), 1.6, 1.9], [oars, -1.4, 1.8], [hank, 0, 1.9], [trophy(), -3.4, 2]]],
    [[0 + T, MID, 22.4], E, s ? [[chart, 0.36, 1.85], [portrait("captain"), -2.9, 1.95], [plates(3), 1.72, 2.35], [clock, -0.7, 2.2]] : [[portrait("boat"), 0.72, 1.92], [portrait("captain"), 0, 2], [portrait("sea"), -0.78, 1.86], [trophy(), -3.2, 2.1]]],
    [[4, MID, 16 + T], 0, [[shelf(1.1, jars), -0.7, 1.85], [portrait("sea"), 0.6, 1.9]]],
    // a shed for boats with no boat in it
    [[0 + T, QUAY, 32.5], E, s ? [[oars, 3.2, 1.9], [lifebelt(), 1.6, 2.4], [hank, 0.2, 2.6], [hank, -0.3, 2.55]] : [[lifebelt(blue), 3, 2.1], [oars, 1, 2.5], [hank, -0.8, 2.6], [trophy(), -2.6, 2.6]]],
    [[4, QUAY, 27 + T], 0, s ? [[hank, -0.4, 2], [board(["TODO", "FIX ROOF", "FIX BOAT", "NAP"]), 0.6, 2.1]] : [[board(["TODO", "NAP", "FIX NAP"]), 0.4, 2.1], [hank, -0.5, 2]]],
    // the baker
    [[-8.5, MID, 15 - T], N, [[shelf(1.3, loaves, 0.24), 1.28, 1.35], [shelf(1.3, loaves, 0.26), 1.28, 1.85], [board(["BREAD", s ? "5" : "4 - ISH"]), -1.52, 2]]],
    [[-12.5 + T, MID, 9], E, [[clock, 1.4, 2.45], [portrait("goat"), -0.78, 1.95]]],
    [[-12.5 + T, UP, 7.6], E, [[icon(red), 1.6, 1.8], [portrait("sea"), 0.4, 1.8], [portrait("captain"), -1.2, 1.85], [pegs, 2.6, 1.9]]],
    // the goatherd, who has his favourites
    [[-22.5 + T, UP, 15.6], E, [[herdBells, 1.7, 2.3], [portrait("goat"), 0.2, 2.35], [portrait("goat"), -0.5, 2.3], [shelf(0.95, cheeses, 0.23), -1.7, 1.9]]],
    [[-19.2, UP, 11 + T], 0, [[pegs, -1.2, 1.9]]],
    // the lookout
    [[-22.5 + T, UP, 26], E, [[board(s ? ["NO GOATS", "THIS MEANS", "YOU"] : ["GOATS SEEN", "12", "13", "ALL OF THEM"]), 0.7, 2.05], [hank, -0.6, 2]]],
    [[-19.2, UP, 23.4 + T], 0, [[shelf(1.2, jars), 1.75, 1.85]]],
    [[-22.5 + T, UP + 3.6, 30.6], E, [[portrait("goat"), 1.2, 1.9]]],
    [[-19.2, UP + 3.6, 23.4 + T], 0, [[clock, -1.4, 2], [chart, 1.9, 1.95]]],
    // the chapel: three saints over the pews
    [[-8.5, MID, 15 + T], 0, [[icon(red, 1.15), 0.9, 1.85], [icon(blue, 1.4), 1.6, 1.95], [icon(0x4a6a3a, 1.15), 2.3, 1.85]]],
    [[-8.5, MID, 26 - T], N, [[icon(blue), -1.2, 1.85], [icon(red), -1.9, 1.85], [icon(0x6a4a7a), -2.6, 1.85]]],
  ]);
  seen(k, (g) => {
    const l = luck([-9, MID, 20], 30); altar(g, l, -9.8, MID, 17.2, -12.5 + T, s ? blue : red); oilLamp(g, [-8.4, MID + 2.3, 20.5], MID + 3.35); votive(g, l, [-6.9, MID + 2.35, 17.7], MID + 3.35, 0.9, s ? blue : red); for (const z of [22.2, 24.2]) candle(g, l, [-4.95, MID + 1.3, z]);
    slung(g, luck([5, QUAY, 9], 31), 3.4, 7, 9.2, 12.4, QUAY + 3.33); if (!s) slung(g, luck([5, QUAY, 34], 31), 1, 4.4, 28, 31.4, QUAY + 3.33);
  });
  // wine, in a place that sells it. The iron drums it stood in for were the wrong shop's
  for (const q of k.props) if (q.id === "barrel_03" && q.pos[0] > 0 && q.pos[0] < 8 && q.pos[2] > 2.9 && q.pos[2] < 13 && q.pos[1] < 1) q.id = "wine_barrel_01";
}
function dome(k: Kit, x: number, y: number, z: number, r: number) {
  const hue = plan.by(0x3f86c8, 0xd87a4a); k.cyl("limewash", x, y, z, r + 0.12, r + 0.12, 0.75, 24, { tint: 0xffffff }); k.cyl("limewash", x, y + 0.75, z, r + 0.24, r + 0.24, 0.12, 24, { solid: false, tint: 0xffffff }); instead(k, () => k.dome("paint", x, y + 0.86, z, r, 0.95, hue), (g) => lathe(g, "paint", [x, y + 0.86, z], Array.from({ length: 9 }, (_, i): V2 => { const a = (i / 8) * (Math.PI / 2); return [i === 8 ? 0 : Math.cos(a) * r, Math.sin(a) * r * 0.95]; }), { seg: 30, tint: (u, j) => { const c = rgb(hue), f = 0.94 + 0.12 * noise(u * 30, j * 1.3); return [c[0] * f, c[1] * f, c[2] * f]; } })); k.cyl("limewash", x, y + 0.8 + r * 0.95, z, 0.16, 0.1, 0.5, 10, { solid: false }); instead(k, () => k.dome("zinc", x, y + 1.3 + r * 0.95, z, 0.12, 1, 0xe8c860, false), (g) => { const Y = y + 1.28 + r * 0.95, c = 0xe8c860; lathe(g, "paint", [x, Y, z], [[0.09, 0], [0.13, 0.07], [0.09, 0.16], [0.02, 0.2]], { seg: 9, tint: c }); stick(g, "paint", [x, Y + 0.18, z], [x, Y + 0.78, z], 0.045, 0.045, c); stick(g, "paint", [x, Y + 0.6, z - 0.19], [x, Y + 0.6, z + 0.19], 0.045, 0.045, c); });
}
/** The gable the chapel bells hang in, over its door. */
function bells(k: Kit) {
  const y = UP; for (const z of [22.9, 24.1, 25.3]) k.box("limewash", -4.85, y, z, 0.5, 2.3, 0.4, { tint: 0xffffff }); for (const z of [23.5, 24.7]) { k.arch("limewash", "z", -4.85, z, 0.8, y + 1.75, y + 2.3, 0.5, 0, 0xffffff); bell(k, { at: [-4.85, y + 1.2, z], outline: [[0.26, 0], [0.1, 0.36]], m: paint("zinc", 0xd8b060), seg: 12, solid: false, own: () => instead(k, () => k.cyl("zinc", -4.85, y + 1.2, z, 0.26, 0.1, 0.36, 12, { tint: 0xd8b060, solid: false, caps: false }), (g) => { const c = rgb(0xd8b060); lathe(g, "paint", [-4.85, y + 1.2, z], [[0, 0.3], [0.13, 0.27], [0.19, 0.06], [0.245, 0], [0.265, 0.01], [0.2, 0.09], [0.165, 0.2], [0.15, 0.3], [0.09, 0.36], [0, 0.375]], { seg: 16, tint: (_, j) => { const f = j < 3 ? 0.4 : j === 5 || j === 7 ? 0.8 : 1; return [c[0] * f, c[1] * f, c[2] * f]; } }); }), pivot: y + 1.98, yoke: [0, 1], toll: "chapel", pitch: z > 24 ? 1 : 1.12, weight: 0.5 }).hang(() => k.cyl("rubber", -4.85, y + 1.5, z, 0.015, 0.015, 0.5, 5, { solid: false })); } k.slab("limewash", -5.2, -4.5, y + 2.3, y + 2.5, 22.6, 25.6, { tint: 0xffffff, bevel: 0.03 }); k.box("limewash", -4.85, y + 2.5, 24.1, 0.4, 0.5, 1, { tint: 0xffffff });
}

// ---------------------------------------------------------------- what makes one house not the next
/** A round-topped roof between two heights: a barrel vault, plastered. It runs along `axis`. */
function barrel(k: Kit, axis: "x" | "z", a: number, b: number, u0: number, u1: number, y: number, rise: number, tint: number, hard = true) {
  const mid = (u0 + u1) / 2, w = (u1 - u0) / 2, out: V2[] = Array.from({ length: 13 }, (_, i) => { const t = (i / 12) * Math.PI; return [mid - Math.cos(t) * w, y + Math.sin(t) * rise]; }); prism(k, paint("limewash", tint), axis, a, b, out, hard);
}
/** Tin on a slope, thin enough to see the edge of, that you can run down. High at `x0`. */
function tin(k: Kit, x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, tint: number) {
  prism(k, paint("corrugated", tint), "z", z0, z1, [[x0, y0], [x1, y1], [x1, y1 - 0.08], [x0, y0 - 0.08]]); for (let z = z0 + 0.2; z < z1; z += 1.1) beam(k, paint("wood", 0xa88868), [x0, y0 - 0.09, z], [x1 - 0.05, y1 - 0.09, z], 0.08, 0.1);
}
function fronts(k: Kit) {
  const white = plan.by(0xffffff, 0xfff0d8), wood = paint("wood", plan.by(0x5a90b8, 0xa85a44)), pale = paint("wood", 0xb89a78), hue = plan.by(0x4a86b0, 0xb0563f);
  // the captain's upstairs hangs over the quay, so he can see who's coming. You can stand in it, and on it
  const [a, b, out] = [17.9, 21.1, 9.35]; k.slab("woodLight", 8, out, MID - 0.18, MID, a, b, { bevel: 0, tint: 0xd8c0a0 }); k.wall("siding", "z", out - 0.07, a, b, MID, MID + 2.7, 0.14, [{ at: 18.75, w: 1.15, h: 1.35, sill: 0.95 }, { at: 20.25, w: 1.15, h: 1.35, sill: 0.95 }], { tint: hue }); for (const z of [a + 0.07, b - 0.07]) k.wall("siding", "x", z, 8, out - 0.14, MID, MID + 2.7, 0.14, [], { tint: hue });
  prism(k, paint("roof", 0xfff0e4), "z", a - 0.2, b + 0.2, [[8, MID + 3.15], [out + 0.25, MID + 2.75], [out + 0.25, MID + 2.62], [8, MID + 2.62]]); for (const z of [a, 19.5, b]) { k.box("limewash", out + 0.02, MID, z, 0.12, 2.65, 0.16, { solid: false, bevel: 0, tint: white }); beam(k, wood, [8, MID - 1.15, z], [out - 0.1, MID - 0.18, z], 0.14); } for (const y of [MID + 0.82, MID + 2.3]) k.slab("limewash", out - 0.02, out + 0.08, y, y + 0.12, a, b, { solid: false, bevel: 0, tint: white }); seen(k, (g) => { /* boards under the tiles */ g.poly("woodLight", [[8, MID + 2.6, a], [out, MID + 2.6, a], [out, MID + 2.6, b], [8, MID + 2.6, b]], [0, -1, 0], [[a, 0], [a, 1.3], [b, 1.3], [b, 0]], 0xd8c0a0); });
  // the tavern shades its roof with canes and a vine; they hold your weight
  const P = [3.7, 7.5, 3.5, 9] as const, cane = MID + 2.75; for (const x of [P[0], P[1]]) { for (const z of [P[2], 6.25, P[3]]) k.box("limewash", x, MID, z, 0.26, 2.5, 0.26, { tint: white, bevel: 0.03 }); beam(k, pale, [x, MID + 2.64, P[2] - 0.4], [x, MID + 2.64, P[3] + 0.4], 0.14, 0.14); } for (let z = P[2] - 0.2; z < P[3] + 0.4; z += 0.62) beam(k, pale, [P[0] - 0.4, cane - 0.03, z], [P[1] + 0.4, cane - 0.03, z], 0.08, 0.1); k.slab("thatch", P[0] - 0.3, P[1] + 0.3, cane - 0.03, cane + 0.04, P[2] - 0.3, P[3] + 0.3, { bevel: 0, tint: 0xe8d4a8 }); ivy(k, [P[1] + 0.32, cane - 0.6, P[3]], [P[1] + 0.32, cane - 0.6, P[2]], 0.75, { thick: 0.6, hang: true });
  // the boat shed has tin over its door side, a long step down from the middle street
  tin(k, 8, 9.9, 32.6, 37.8, 3.05, 2.62, plan.by(0xa8c8d0, 0xe0a890)); for (const z of [32.8, 37.6]) k.box("wood", 9.75, 0, z, 0.14, 2.52, 0.14, { tint: 0xa88868 });
  // the baker's upstairs has a gallery the length of it, under tin
  balcony({ k, side: "x+", at: -4.5 }, 11, UP, 6.8, 1.15, { wood: true, tint: 0xa88868 }); tin(k, -4.5, -3.1, 7.4, 14.6, UP + 2.95, UP + 2.55, plan.by(0xb8ccd0, 0xd8a488)); for (const z of [7.7, 11, 14.3]) k.box("wood", -3.42, UP, z, 0.1, 2.5, 0.1, { solid: false, tint: 0xa88868 });
  // somebody built a room on the tall house and gave it a barrel for a roof
  k.slab("limewash", -12.2, -8, LEDGE, LEDGE + 1.7, 34.8, 39.7, { bevel: 0, tint: white }); barrel(k, "z", 34.7, 39.8, -12.3, -7.9, LEDGE + 1.7, 1.15, white); k.box("wood", -7.98, LEDGE, 37.4, 0.06, 1.65, 0.95, { solid: false, bevel: 0, tint: hue }); seen(k, (g) => { const w = shade(white, 0.92); for (const e of [-0.54, 0.54]) g.box("limewash", -7.97, LEDGE, 37.4 + e, 0.14, 1.7, 0.13, { tint: w, bevel: 0.015 }); g.box("limewash", -7.97, LEDGE + 1.66, 37.4, 0.16, 0.13, 1.24, { tint: w, bevel: 0.015 }); g.box("limewash", -7.86, LEDGE, 37.4, 0.32, 0.07, 1.2, { tint: w, bevel: 0.015 }); for (const h of [0.3, 1.3]) g.box("rust", -7.945, LEDGE + h, 37.32, 0.012, 0.05, 0.75, { bevel: 0, tint: 0x5a4a44 }); lathe(g, "paint", [-7.945, LEDGE + 0.85, 37.78], [[0.012, 0], [0.012, 0.04], [0.03, 0.05], [0.026, 0.075], [0, 0.08]], { seg: 7, roll: -Math.PI / 2, tint: 0xc89a48 }); }); k.cyl("pane", -10.1, LEDGE + 1.95, 34.7, 0.42, 0.42, 0.04, 16, { pitch: -Math.PI / 2, solid: false }); k.box("limewash", -11.4, LEDGE + 2.3, 38.6, 0.6, 1.3, 0.6, { tint: white, bevel: 0.04 });
  // the lookout is still going up, and has been for years: four posts, half a ceiling and the iron left sticking out
  const T = UP * 2, bare = 0xd8d0c4; for (const x of [-20.5, -16.4]) for (const z of [23.8, 28.4]) { k.box("concrete", x, T, z, 0.3, 2.6, 0.3, { tint: bare, bevel: 0.01 }); for (const e of [-0.09, 0.09]) for (const q of [-0.09, 0.09]) pole(k, paint("rust", 0xc08060), [x + e, T + 2.5, z + q], [x + e * 1.6, T + 3.35 + e * 2, z + q * 1.5], 0.012); } k.slab("concrete", -20.8, -16.1, T + 2.6, T + 2.8, 23.5, 26.3, { tint: bare, bevel: 0.01 }); for (const x of [-20.5, -16.4]) k.slab("concrete", x - 0.15, x + 0.15, T + 2.35, T + 2.6, 23.8, 28.4, { bevel: 0, tint: bare }); instead(k, () => { for (let i = 0; i < 7; i++) k.box("blocks", -19.9 + (i % 4) * 0.42 + (i > 3 ? 0.2 : 0), T + (i > 3 ? 0.22 : 0), 28.9, 0.4, 0.21, 0.2, { tint: 0xe8dcd0, bevel: 0, solid: false }); }, (g) => { const l = luck([-19, T, 28.9], 24); for (let i = 0; i < 7; i++) { const bx = -19.9 + (i % 4) * 0.42 + (i > 3 ? 0.2 : 0), by = T + (i > 3 ? 0.215 : 0); g.box("concrete", bx, by, 28.9 + l(-0.015, 0.015), 0.4, 0.21, 0.2, { bevel: 0.008, tint: near(l, 0xc8c4bc, 0.08), yaw: l(-0.04, 0.04) }); if (i > 3 || i === 0) for (const e of [-0.095, 0.095]) g.poly("rubber", [[bx + e - 0.07, by + 0.212, 28.96], [bx + e + 0.07, by + 0.212, 28.96], [bx + e + 0.07, by + 0.212, 28.84], [bx + e - 0.07, by + 0.212, 28.84]], [0, 1, 0], [[0, 0], [0.1, 0], [0.1, 0.1], [0, 0.1]], 0x2a2826); } });
  // stone houses, with their roofs plastered flat
  for (const [x0, x1, z0, z1, y] of [[0, 7.7, 27.3, 37.7, MID], [-22.5, -16.3, 11.3, 20.1, LEDGE]] as const) k.slab("sandstone", x0, x1, y - 0.01, y + 0.006, z0, z1, { solid: false, bevel: 0, tint: PAVE });
}

// ---------------------------------------------------------------- the mill, half of it
const HUB: [number, number] = [-21, 0];
function mill(k: Kit) {
  const top = (x0: number, x1: number, z0: number, z1: number) => { k.slab("rubbleWall", x0, x1, UP - 0.4, LEDGE - 0.1, z0, z1, { bevel: 0, tint: ROCK }); k.slab("sandstone", x0, x1, LEDGE - 0.1, LEDGE, z0, z1, { bevel: 0, tint: PAVE }); };
  top(-28, -19.3, 0, 11); top(-19.3, -16, 0, 4.4); stairs(k, -17.8, UP, 9.55, "z-", 2.6, 3.6, { m: TREADS }); k.slab("limewash", -16.5, -16.1, UP, UP + 0.7, 4.4, 9.4, { tint: 0xffffff });
  lowWall(k, [-16.2, 2], [-16.2, 4.3], LEDGE, 0.95, paint("limewash", 0xffffff)); rail(k, [-19.25, LEDGE, 4.6], [-19.25, LEDGE, 10.8], "wood");
  // up to the gallery, from the goats' side
  stairs(k, -22.4, LEDGE, 8.9, "z-", 1.4, 3.3, { m: TREADS, rails: [1, -1], rail: "wood" }); k.slab("woodLight", -23.1, -21.7, LEDGE + 3.14, LEDGE + 3.3, 3, 4.25, { bevel: 0, tint: 0xd8c0a0, draw: { min: [0, 0.018, 0], max: [0, -0.017, 0] } });
}
function windmill(k: Kit) {
  const [x, z] = HUB, y = LEDGE, high = 7.6, N = 20, at = (i: number, r: number, h: number): V3 => { const a = (i / N) * Math.PI * 2; return [x + Math.cos(a) * r, h, z + Math.sin(a) * r]; }, G = y + 3.3;
  const tower = (g: Kit, foot: number) => g.cyl("limewash", x, y - 0.1 - foot, z, 2.75, 2.35, high + foot, 28, { tint: 0xffffff });
  instead(k, () => tower(k, 0), (g) => tower(g, 0.035)); instead(k, () => k.cyl("rubble", x, y - 0.05, z, 2.85, 2.8, 0.7, 28, { caps: false, solid: false, tint: 0xf0e4d4 }), (g) => g.cyl("rubbleWall", x, y - 0.05, z, 2.85, 2.8, 0.7, 28, { tint: 0xf4e8d8 })); k.cyl("wood", x, y + high - 0.15, z, 2.65, 2.65, 0.25, 28, { tint: 0xa88868 }); k.cyl("thatch", x, y + high + 0.1, z, 3, 0.15, 2.5, 28, { tint: 0xf0e0c0 });
  for (let i = 0; i < N; i++) {
    const lo = [at(i, 2.3, G - 0.16), at(i + 1, 2.3, G - 0.16), at(i + 1, 4.15, G - 0.16), at(i, 4.15, G - 0.16)], hi = lo.map((p): V3 => [p[0], G, p[2]]); solid(k, paint("woodLight", i % 2 ? 0xd8c0a0 : 0xc8b090), [lo, hi, ...lo.map((_, j) => [lo[j]!, lo[(j + 1) % 4]!, hi[(j + 1) % 4]!, hi[j]!])]);
    const mid = ((i + 0.5) / N) * 360, gate = Math.min(Math.abs(mid - 109), Math.abs(mid - 251)) < 13; if (!gate) rail(k, at(i, 4.08, G), at(i + 1, 4.08, G), "wood"); if (i % 2) beam(k, paint("wood", 0xa88868), at(i, 2.5, G - 1.5), at(i, 3.9, G - 0.2), 0.12);
  }
  // four sails, turned a little so they read as stopped and not drawn
  const wood = paint("wood", 0xc0a080), arms = (k: Kit, hub: V3, which: number[], rope: (a: V3, b: V3) => void = (a, b) => k.cable(a, b, 0.02, 0.012)) => { for (const i of which) {
    const a = 0.2 + (i / 8) * Math.PI * 2, L = 4.3, P = (r: number, t: number): V3 => [hub[0] + 0.1, hub[1] + Math.sin(t) * r, hub[2] + Math.cos(t) * r]; pole(k, wood, P(0, a), P(L, a), 0.05); rope(P(L, a), P(L, a + Math.PI / 4));
    k.drape(P(L * 0.96, a), P(1.1, a), P(1.3, a + 0.3), P(L * 0.93, a + 0.32), 0.12, [i % 2 ? 0xfaf4e8 : 0xf0e4d0], 1, "stiff");
  } }; /* they clear the gallery, or whoever stood there would have been knocked off it */ instead(k, () => { const hub: V3 = [x + 3.3, y + 6.4, z]; pole(k, wood, [x + 1.5, hub[1], z], [hub[0] + 0.4, hub[1], z], 0.16); arms(k, hub, [0, 1, 2, 3, 4, 5, 6, 7]); }, (g) => {
    const hub: V3 = [x + 4.42, y + 6.4, z]; pole(g, wood, [x + 1.5, hub[1], z], [hub[0] + 0.1, hub[1], z], 0.16);
    // drawn a quarter at a time, so that whichever quarter it stops at looks the same
    hung(g, hub, () => { for (let q = 0; q < 4; q++) placed(g, hub, 0, () => arms(g, [0, 0, 0], [0, 1], (a, b) => pole(g, wood, a, b, 0.012)), { pitch: (q * Math.PI) / 2 }); lathe(g, "wood", [hub[0] - 0.06, hub[1], z], [[0.16, 0], [0.34, 0.03], [0.34, 0.22], [0.2, 0.3], [0.1, 0.46], [0, 0.5]], { seg: 12, roll: -Math.PI / 2, tint: 0x8a6848 }); }, { wheel: { axis: [1, 0, 0], alike: 4, creaks: ["mill_creak", 0.9] }, cry: ["mill_jerk", 1], weight: 1, soft: true });
  });
  for (const s of [-1, 1]) { k.box("wood", x + 0.6, y, z + s * 2.72, 1.3, 2.2, 0.1, { solid: false, tint: 0x3f78a8 }); k.box("pane", x + 2.52, G + 1.1, z + s * 0.9, 0.12, 0.8, 0.6, { solid: false }); }
  seen(k, (g) => { for (const s of [-1, 1]) { const D = z + s * 2.66, l = luck([x, y, D], 25), w = 0xf4ece0; for (const e of [-0.74, 0.74]) g.box("limewash", x + 0.6 + e, y, D, 0.2, 2.24, 0.42, { tint: w }); g.box("limewash", x + 0.6, y + 2.2, D, 1.72, 0.22, 0.44, { tint: w }); g.box("sandstone", x + 0.6, y, D + s * 0.2, 1.7, 0.1, 0.55, { tint: 0xe8dccb }); for (const h of [0.35, 1.7]) g.box("rust", x + 0.5, y + h, z + s * 2.775, 1.05, 0.07, 0.012, { bevel: 0, tint: 0x5a4a44 }); for (let i = -2; i < 3; i++) g.box("rubber", x + 0.6 + i * 0.22, y + 0.04, z + s * 2.772, 0.012, 2.12, 0.006, { bevel: 0, tint: 0x1c2830 }); lathe(g, "paint", [x + 1.1, y + 1.05, z + s * 2.77], [[0.012, 0], [0.012, 0.05], [0.035, 0.06], [0, 0.09]], { seg: 7, pitch: (s * Math.PI) / 2, tint: 0xc89a48 }); const Z = z + s * 0.9, X = x + 2.44; for (const e of [-0.35, 0.35]) g.box("limewash", X, G + 1.06, Z + e, 0.4, 0.88, 0.1, { tint: w, bevel: 0.015 }); for (const h of [1, 1.9]) g.box("limewash", X, G + h, Z, 0.44, 0.1, 0.84, { tint: w, bevel: 0.015 }); g.box("wood", x + 2.585, G + 1.1, Z, 0.03, 0.8, 0.035, { bevel: 0, tint: 0x3f78a8 }); g.box("wood", x + 2.585, G + 1.48, Z, 0.03, 0.035, 0.6, { bevel: 0, tint: 0x3f78a8 }); void l; } });
  // the millstone nobody could carry down
  instead(k, () => { k.cyl("castle", -17, LEDGE, 0, 0.85, 0.85, 0.35, 20, { caps: false, tint: 0xf0e4d4 }); k.cyl("castle", -17, LEDGE + 0.35, 0, 0.8, 0.8, 0.3, 20, { caps: false, tint: 0xe0d4c4 }); k.cyl("rubber", -17, LEDGE + 0.66, 0, 0.16, 0.16, 0.01, 10, { caps: false, solid: false }); }, (g) => { const l = luck([-17, LEDGE, 0], 26), c = rgb(0xd8ccb8), w = uneven(l, 0.012), face = (y: number, r: number, h: number, hole: number) => lathe(g, "sandstone", [-17, y, 0], [[r - 0.02, 0], [r, 0.03], [r, h - 0.03], [r - 0.03, h], [hole, h], [hole, h - 0.2]], { seg: 24, dent: w, tint: (u, j) => { const f = j === 5 ? 0.1 : (j ? 0.95 : 0.7) * (0.92 + 0.14 * noise(u * 22, j)); return [c[0] * f, c[1] * f, c[2] * f]; } }); face(LEDGE, 0.86, 0.35, 0.2); face(LEDGE + 0.36, 0.81, 0.29, 0.17); /* furrows, cut to push the flour out */ for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283, b = a + 0.22, P = (t: number, r: number): V3 => [-17 + Math.cos(t) * r, LEDGE + 0.653, Math.sin(t) * r]; g.poly("sandstone", [P(b, 0.24), P(a + 0.02, 0.76), P(a, 0.76), P(b - 0.05, 0.24)], [0, 1, 0], [[0, 0], [0.5, 0], [0.5, 0.05], [0, 0.05]], 0x8a7c68); } tufts(g, l, Array.from({ length: 7 }, (_, i): V3 => [-17 + Math.cos(i * 0.9 + 1) * 0.92, LEDGE, Math.sin(i * 0.9 + 1) * 0.92]), 0.24); });
}

// ---------------------------------------------------------------- the goats' own road
function goatLedge(k: Kit) {
  const shelf = (z0: number, z1: number, out: number) => { k.slab("cliff", -28, out, UP - 0.4, LEDGE - 0.05, z0, z1, { bevel: 0.12, tint: ROCK }); k.slab("gravel", -28, out - 0.14, LEDGE - 0.2, LEDGE, z0 + 0.1, z1 - 0.1, { bevel: 0, tint: 0xf8e8d8 }); };
  shelf(11, 14, -22.4); shelf(14, 17.6, -22.5); shelf(17.6, 20.5, -22.6); shelf(23.2, 27.4, -22.5); shelf(27.4, 31, -23.2); shelf(31, 35, -22.9); shelf(35, 38, -21.6);
  for (const z of [20.42, 23.28]) takeoff(k, [-25.4, z], [-22.9, z], LEDGE); takeoff(k, [-20.5, 20.3], [-18.3, 20.3], LEDGE);
  // rough steps in the rock at the far end
  stairs(k, -24.2, UP, 43.1, "z-", 3, 3.6, { m: paint("cliff", ROCK) }); for (const [x, z, s] of [[-22.3, 39.4, 1.1], [-22.2, 41.6, 0.8]] as const) instead(k, () => k.box("cliff", x, UP - 0.1, z, s, s * 0.9, s, { yaw: z, tint: ROCK, bevel: 0 }), (g) => { const l = luck([x, UP, z], 1); stone(g, l, [x, UP + s * 0.18, z], [s * 0.66, s * 0.62, s * 0.66], ROCK, 10, 0.1); for (const a of [0.7, 2.9]) stone(g, l, [x + Math.cos(a) * s * 0.8, UP + 0.05, z + Math.sin(a) * s * 0.8], [s * 0.22, s * 0.16, s * 0.26], ROCK); });
  seen(k, (g) => { const l = luck([-25, LEDGE, 24], 2); for (const [z, out, w] of [[11.02, -22.56, 0.1], [14, -22.66, 0.13], [17.6, -22.76, 0.13], [27.4, -23.36, 0.13], [31, -23.36, 0.13], [35, -23.06, 0.13]] as const) g.poly("gravel", [[-27.9, LEDGE - 0.003, z + w], [out, LEDGE - 0.003, z + w], [out, LEDGE - 0.003, z - w], [-27.9, LEDGE - 0.003, z - w]], [0, 1, 0], [[-27.9, -z - w], [out, -z - w], [out, -z + w], [-27.9, -z + w]], 0xf8e8d8);
    // what the goats have left, along the foot of the rock and over the edge
    tufts(g, l, Array.from({ length: 34 }, (_, i): V3 => { const z = 11.4 + i * 0.78, edge = z < 14 ? -22.6 : z < 17.6 ? -22.7 : z < 27.4 ? -22.75 : z < 31 ? -23.4 : z < 35 ? -23.1 : -21.8; return i % 3 ? [l(-27.3, -26.6), LEDGE, z] : [edge + l(-0.12, 0.05), LEDGE - 0.02, z]; }).filter((p) => p[2] < 20.2 || p[2] > 23.5)); for (let i = 0; i < 12; i++) { const z = 11.6 + i * 2.2 + l(-0.5, 0.5); if (z > 20 && z < 23.7) continue; const s = l(0.09, 0.24); stone(g, l, [l(-27.1, -26.5), LEDGE, z], [s, s * 0.75, s * 1.2], ROCK, 7); } });
  // a rail of old timber over the longest drop, and a goat who isn't worried
  goat(k, [-23.9, LEDGE, 33.4], plan.by(1.9, 1.2), 0xf4ece0, { does: plan.by("looks up", "stands"), patch: plan.by(0x3a302a, 0x8a5a3a) }); goat(k, [-25, LEDGE, 15.8], plan.by(0.3, 2.2), plan.by(0x8a6a50, 0xf4ece0), { does: plan.by("eats", "stands"), patch: plan.by(0xe8dcc8, 0x2a2624), mouth: plan.by(undefined, 0x4a8ab8) }); goat(k, [-17, UP, 45.6], 2.6, 0x9a7a60, { patch: 0x3a2c24, mouth: 0xc8b068 });
  for (const [x, z, r] of [[-26, 12.6, 0.5], [-26, 29.6, 0.6], [-25.8, 36.6, 0.5], [-26.2, 19.4, 0.4]] as const) bush(k, [x, LEDGE, z], { r, cell: "olive", tint: 0xd8e0b0 });
}
/** Nothing stands on a ledge like one. */
function goat(k: Kit, p: V3, yaw: number, tint: number, how: Manner = {}) {
  place(k, { x: p[0], y: p[1], z: p[2], yaw }, () => instead(k, () => {
    const o = { solid: false, bevel: 0, tint }, dark = { ...o, tint: 0x3a302a }; for (const x of [-0.12, 0.12]) for (const z of [-0.3, 0.28]) { k.box("cloth", x, 0.08, z, 0.075, 0.46, 0.09, o); k.box("rubber", x, 0, z, 0.08, 0.09, 0.1, dark); }
    k.box("cloth", 0, 0.66, 0.44, 0.17, 0.42, 0.2, { ...o, pitch: 0.5 }); k.box("cloth", 0, 0.95, 0.66, 0.17, 0.19, 0.34, { ...o, pitch: 0.25 }); k.box("cloth", 0, 0.74, 0.76, 0.05, 0.2, 0.06, o); for (const e of [-1, 1]) { k.box("cloth", e * 0.14, 1.03, 0.54, 0.14, 0.04, 0.07, { ...o, roll: e * 0.4 }); k.box("rubber", e * 0.05, 1.1, 0.52, 0.035, 0.2, 0.05, { ...dark, pitch: -0.7 }); k.box("rubber", e * 0.06, 1.22, 0.4, 0.03, 0.18, 0.04, { ...dark, pitch: -1.3 }); } k.box("cloth", 0, 0.78, -0.48, 0.06, 0.13, 0.05, { ...o, pitch: 0.5 });
  }, (g) => drawGoat(g, luck([0, 0, 0], 3), tint, how)));
}

// ---------------------------------------------------------------- the harbour
function harbour(k: Kit) {
  k.slab("mud", 12, 22, -2, BED, 0, 17, { bevel: 0, tint: 0xc8c0a8 }); k.slab("water", 12, 22, WATER - 0.02, WATER, 0, 17, { solid: false, bevel: 0 });
  const tide = [WATER - 0.06, WATER + 0.12, WATER + 0.42], under = (s: number) => tide.map((h) => h + s); instead(k, () => { k.slab("limewash", 11.98, 12.06, BED, -0.12, 0, 17, { bevel: 0, tint: 0xc8c0b0 }); k.slab("mud", 12, 12.09, BED, WATER + 0.25, 0, 17, { bevel: 0, solid: false, tint: 0x7a8a68 }); }, (g) => { tideline(g, "limewash", (u, h) => [12.07, h, 17 - u], 17, [BED, ...under(0), -0.08], 0xc8c0b0, WATER); tideline(g, "limewash", (u, h) => [22 - u, h, 16.985], 5.44, [BED, ...under(0.02), -0.08], 0xd8ccb8, WATER); });
  // the sea wall, with one gap where the boats come in
  k.slab("blocks", 22, 25.6, -2.2, WALL - 0.14, 1.35, END, { bevel: 0, tint: 0xf4e8d8 }); for (let z = 1.35; z < END; z += 1.755) k.slab("limewash", 21.94, 25.66, WALL - 0.14, WALL, z + 0.008, Math.min(END, z + 1.747), { bevel: 0.025, tint: Math.round(z) % 3 ? 0xf4ece0 : 0xe8dccb }); instead(k, () => k.slab("mud", 21.96, 25.64, -2.2, WATER + 0.3, 1.31, END, { bevel: 0, solid: false, tint: 0x7a8a68 }), (g) => { const H = [BED, ...tide, WALL - 0.13]; tideline(g, "blocks", (u, h) => [21.985, h, 1.34 + u], 15.7, H, 0xf4e8d8, WATER); tideline(g, "blocks", (u, h) => [25.61 - u, h, 1.335], 3.62, H, 0xf4e8d8, WATER); tideline(g, "blocks", (u, h) => [25.61, h, END - u], END - 1.34, H, 0xf4e8d8, WATER, 3.2); });
  takeoff(k, [22.6, 1.42], [25, 1.42], WALL); light(k);
  for (const z of [19.6, 46.6]) { stairs(k, 19.85, QUAY, z, "x+", 2.2, WALL, { m: TREADS }); } k.slab("sandstone", 21.96, 22.02, WALL - 0.3, WALL, 18.5, 20.7, { bevel: 0 });
  // steps out of the water
  stairs(k, 18.4, BED, 16.1, "x-", 1.7, -BED, { m: TREADS }); k.slab("sandstone", 12, 16.56, BED, QUAY, 15.25, 17, { bevel: 0, tint: 0xf0e4d4 });
  // cover along the wall: what fishermen leave about, never the same twice
  for (const [z, x] of [[11, 24.4], [36.4, 23.3]] as const) lowWall(k, [x - 1.2, z], [x + 1, z], WALL, 0.95, paint("limewash", 0xffffff)); pots(k, 23.2, WALL, 16.8, 0.2); pots(k, 24.6, WALL, 26.4, 1.4); crates(k, [24.4, WALL, 31.4], 0.5, 3); skiff(k, [23.9, WALL + 0.5, 42.2], 0.25, { over: true, tint: plan.by(0x3f7fa8, 0xb0502f) }); nets(k, 23.4, WALL, 22.4); k.prop("ocean_buoy", 24.8, WALL, 6.4, 0.6); barrels(k, [24.6, WALL, 47.6], 3, true);
  for (let z = 4; z < END; z += 6) bollard(k, 25.1, WALL, z); bollard(k, 11.4, 0, 3, [13.05, WATER + 0.42, 2.7]); bollard(k, 11.4, 0, 9, [13.3, WATER + 0.42, 11.2]); bollard(k, 11.4, 0, 15);
  seen(k, (g) => { const l = luck([24, WALL, 20], 4); coil(g, l, [22.6, WALL, 20.6], 0.26, 3); coil(g, l, [11.3, 0, 13.4], 0.24, 4, 0x4a8a80); coil(g, l, [24.9, WALL, 38.6], 0.24, 3); });
  // moored: a deck to land on half way over
  landing(k, 12, 14.2, 0.02, 7, 9.2, { kind: "wood", legs: BED }); takeoff(k, [14.12, 7.2], [14.12, 9], 0.02); fishingBoat(k, [17.3, WATER, 7.6], 0, { tint: plan.by(0x2f6fa8, 0xb0402f), house: 0xf4ece0 }); skiff(k, [13.6, WATER, 12.4], 0.25, { tint: plan.by(0xf0ece0, 0x3a6a4a) }); skiff(k, [20.6, WATER, 13.4], -0.2, { tint: plan.by(0xd8a03a, 0x3f6f8a) }); skiff(k, [13.4, WATER, 3.6], 0.08, { tint: plan.by(0xb0502f, 0xe0dcd0) });
  for (const [x, z] of [[17, 13], [20.4, 6]] as const) { k.dome("paint", x, WATER - 0.05, z, 0.24, 1, plan.by(0xe8742a, 0xe0c040), false); }
}
/** A small light on the end of the wall: green to one hand and red to the other. */
function light(k: Kit) { const hue = plan.by(0x2f8a5a, 0xc03a2e), x = 24.6, z = 4.1; instead(k, () => { k.cyl("limewash", x, WALL, z, 0.72, 0.55, 3.2, 16, { caps: false, tint: 0xffffff }); k.cyl("limewash", x, WALL, z, 0.95, 0.95, 0.3, 16, { caps: false, tint: 0xffffff }); k.cyl("paint", x, WALL + 1.2, z, 0.67, 0.61, 0.8, 16, { caps: false, solid: false, tint: hue }); k.cyl("limewash", x, WALL + 3.2, z, 0.85, 0.85, 0.12, 16, { caps: false, tint: 0xffffff }); k.cyl("glass", x, WALL + 3.32, z, 0.36, 0.36, 0.6, 12, { caps: false, tint: 0xffffff }); k.cyl("paint", x, WALL + 3.92, z, 0.5, 0.06, 0.4, 12, { caps: false, solid: false, tint: hue }); }, (g) => lighthouse(g, luck([x, WALL, z], 5), x, WALL, z, hue)); }
function bollard(k: Kit, x: number, y: number, z: number, tied?: V3) { instead(k, () => { k.cyl("enamel", x, y, z, 0.15, 0.12, 0.36, 10, { caps: false, solid: false, tint: IRON }); k.cyl("enamel", x, y + 0.34, z, 0.2, 0.17, 0.1, 10, { caps: false, solid: false, tint: IRON }); }, (g) => iron(g, luck([x, y, z], 6), x, y, z, tied)); }
/** Lobster pots, stacked as high as your chest. */
function pots(k: Kit, x: number, y: number, z: number, yaw: number) {
  const five = [[-0.5, 0, 0], [0.5, 0, 0.05], [0, 0.48, 0], [-0.55, 0, 0.8], [0.95, 0.48, 0.1]] as const; place(k, { x, y, z, yaw }, () => instead(k, () => { for (const [a, b, c] of five) { k.box("cloth", a, b + 0.02, c, 0.86, 0.42, 0.62, { bevel: 0, tint: 0x7a9a90 }); for (const e of [-0.42, -0.14, 0.14, 0.42]) k.box("wood", a + e, b, c, 0.04, 0.47, 0.68, { solid: false, bevel: 0, tint: 0xc0a080 }); for (const h of [0, 0.43]) k.box("wood", a, b + h, c, 0.94, 0.04, 0.68, { solid: false, bevel: 0, tint: 0xa88868 }); } k.box("cloth", 0.95, 0, 0.1, 0.8, 0.48, 0.6, { tint: 0x7a9a90, bevel: 0 }); }, (g) => { for (const [a, b, c] of five) pot(g, luck([a, b, c], 7), a, b, c, b > 0 || c === 0.8); /* and one end on, under the odd one out */ place(g, { x: 1.25, z: 0.1, yaw: Math.PI / 2 }, () => pot(g, luck([0, 0, 0], 7), 0, 0, 0)); const l = luck([0, 0, 0], 8); coil(g, l, [-0.55, 0.47, 0.8], 0.2, 3); coil(g, l, [0.3, 0, 0.85], 0.24, 2, 0x4a8a80); }));
}
/** A net spread to dry on poles, with floats along it. */
function nets(k: Kit, x: number, y: number, z: number) { instead(k, () => { for (const e of [-1.4, 1.4]) pole(k, paint("wood", 0xb89a78), [x, y, z + e], [x, y + 1.7, z + e], 0.05); k.drape([x, y + 1.65, z - 1.4], [x, y + 1.65, z + 1.4], [x + 0.7, y + 0.02, z + 1.5], [x + 0.6, y + 0.02, z - 1.5], 0.16, [0x4a8a80, 0x5a9a8a], 7); for (let i = 0; i < 7; i++) k.cyl("paint", x, y + 1.6 - Math.sin((i / 6) * 3.14) * 0.14, z - 1.3 + i * 0.43, 0.06, 0.06, 0.1, 8, { caps: false, solid: false, tint: 0xe8a03a }); }, (g) => net(g, luck([x, y, z], 9), x, y, z)); }

// ---------------------------------------------------------------- streets
function streets(k: Kit) {
  const hot = plan.by(0xe0509a, 0xf0803a), sea = (z: number): Face => ({ k, side: "x+", at: z });
  // the arch from the captain's roof to the chapel's
  k.arch("limewash", "x", 21.4, -2.25, 4.5, MID + 2.2, UP - 0.25, 1.9, 0, 0xffffff); k.slab("sandstone", -4.55, 0.05, UP - 0.26, UP, 20.45, 22.35, { bevel: 0, tint: PAVE }); for (const z of [20.5, 22.3]) k.slab("limewash", -4.5, 0, UP, UP + 0.6, z - 0.14, z + 0.14, { tint: 0xffffff });
  // over the upper street, from roof to roof
  landing(k, -13.1, -12.5, LEDGE, 11.3, 13.9, { kind: "wood" }); landing(k, -16, -15.5, LEDGE, 11.3, 13.9, { kind: "wood" }); takeoff(k, [-13.05, 11.5], [-13.05, 13.7], LEDGE); takeoff(k, [-15.55, 11.5], [-15.55, 13.7], LEDGE); takeoff(k, [3, 16.1], [7, 16.1], UP);
  // middle street: the oven that stops you seeing right along it, a trough, a tree somebody built the street round
  k.box("limewash", -3.45, MID, 34, 2, 1.5, 2.4, { tint: LIME, bevel: 0.08 }); k.dome("limewash", -3.45, MID + 1.45, 34, 1.05, 0.95, LIME); instead(k, () => { k.box("rubber", -3.45, MID + 0.75, 32.78, 0.8, 0.55, 0.06, { bevel: 0, solid: false }); k.box("wood", -2.9, MID + 0.1, 32.6, 0.9, 0.5, 0.4, { bevel: 0, solid: false, tint: 0xa88868 }); }, (g) => { oven(g, luck([-3.45, MID, 32.8], 10), -3.45, MID, 32.8); chimney(g, [-3.45, MID + 2.4, 34.1]); });
  instead(k, () => k.cyl("limewash", -2.2, MID, 9.6, 1.05, 1, 0.55, 20, { caps: false, tint: 0xffffff }), (g) => ring(g, luck([-2.2, MID, 9.6], 11), -2.2, MID, 9.6, 1.05, 1, 0.55)); olive(k, [-2.2, MID + 0.5, 9.6], { h: 4 }); lowWall(k, [-4.3, 17.6], [-2.6, 17.6], MID, 0.95, paint("limewash", 0xffffff)); lowWall(k, [-1.9, 25.4], [-0.3, 25.4], MID, 0.95, paint("limewash", 0xffffff)); table(k, -1.4, MID, 29.4, plan.by(0, 1)); table(k, 5.6, MID, 10.4, 1); table(k, 5.4, MID, 5.4, 0); table(k, 5, MID, 33.6, 0);
  // the tavern sets its best tables on its roof and the rest on the quay; lines of octopus over them
  table(k, 10, 0, 21.8, 2); lowWall(k, [9, 25], [11.4, 25], 0, 0.95, paint("limewash", 0xffffff)); octopus(k, 9.2, 0, 12.6);
  // upper street
  instead(k, () => { k.box("limewash", -13.2, UP, 6, 1.1, 0.95, 2, { tint: 0xffffff, bevel: 0 }); k.box("water", -13.2, UP + 0.9, 6, 0.8, 0.07, 1.7, { solid: false, bevel: 0 }); }, (g) => trough(g, luck([-13.2, UP, 6], 12), -13.2, UP, 6, 1.1, 0.95, 2, -12.52)); lowWall(k, [-15.8, 22], [-14.2, 22], UP, 0.95, paint("limewash", 0xffffff)); k.prop("wine_barrel_01", -13, UP, 30.8, 0.4); k.prop("wine_barrel_01", -13, UP, 31.6, 1.4); k.prop("wicker_basket_01", -13.2, UP, 32.4, 0.3); crates(k, [-14.9, UP, 37], 1.2, 3);
  for (const [x, y, z] of [[-4.2, MID, 6.2], [-4.2, MID, 13.6], [-4.1, MID, 23.2], [-4.2, MID, 30.6], [-15.7, UP, 19.3], [-15.7, UP, 25.2], [-15.7, UP, 29.8], [8.3, QUAY, 7.4], [8.3, QUAY, 20.6], [8.3, QUAY, 33]] as V3[]) { k.prop("planter_pot_clay", x, y, z, z); const pot = k.props.at(-1)!; instead(k, () => bush(k, [x, y + 0.42, z], { r: 0.34, tint: k.pick([hot, 0xffffff, 0xf4e8d0]), cell: "broad" }), (g) => { const l = luck([x, y, z], 13), hue = l.pick([hot, 0xf4f0e4, 0xe8b83a, 0xd8405a]); loose(g, "pot", (o) => potted(o, l, [x, y + 0.4, z], 0.34, hue), { prop: pot, size: [0.26, 0.45] }); }); }
  // bougainvillea, where there's a blank wall for it
  blossom(sea(-4.5), 3.3, 6.6, MID, 6.2, hot); blossom(sea(8), 10.8, 13, 0, 3.4, hot); blossom(sea(-16), 32.9, 34.6, UP, 6.4, hot); blossom(sea(-4.5), 37.4, 40, MID, 6.4, hot);
  // washing over the streets, on lines that go somewhere
  washing(k, [0.02, UP + 0.4, 24.6], [-4.52, UP - 0.1, 24.8]); washing(k, [-4.5, LEDGE - 0.6, 31], [-0.4, UP - 0.6, 31.6], false); for (const [f, z, y] of [[sea(-4.5), 10.2, MID + 2.6], [sea(8), 7.4, 2.5], [sea(-16), 15.8, UP + 2.6]] as const) wallLamp(f, z, y, 14);
}
/** Bougainvillea: a drift of it hanging from the top of a wall, on a little green. */
function blossom(f: Face, a: number, b: number, y: number, high: number, tint: number) {
  const { k } = f, mid = (a + b) / 2, wide = b - a; instead(k, () => { ivy(k, [f.at + 0.03, y + high * 0.35, b], [f.at + 0.03, y + high * 0.35, a], high * 0.6, { thick: 0.35, hang: true }); pole(k, paint("wood", 0x9a8068), [f.at + 0.08, y, mid + 0.3], [f.at + 0.1, y + high * 0.75, mid], 0.05);
  for (let i = 0; i < wide * high * 11; i++) { const t = k.rand(), u = mid + (k.rand() + k.rand() - 1) * wide * (0.28 + 0.27 * t), h = y + high * (0.22 + 0.78 * t) + 0.12, o = f.at + 0.1 + k.rand(0, 0.32) * (0.4 + t * 0.6), r = k.rand(0.07, 0.15), q = k.rand(0, 6.28), P = (g: number, l: number): V3 => [o + Math.sin(q + g) * 0.05, h + Math.sin(q + g) * l, u + Math.cos(q + g) * l]; k.poly("cloth", [P(0, r), P(1.57, r * 0.7), P(3.14, r), P(4.71, r * 0.7)], [0.75, 0.6, 0.28], [[0, 0], [0.1, 0.1], [0.2, 0], [0.1, -0.1]], k.pick([tint, tint, shade(tint, 0.8), shade(tint, 1.2)]), false, false); } }, (g) => bougainvillea(g, luck([f.at, y, mid], 14), f.at, a, b, y, high, tint));
}
/** What people keep on a roof here: figs drying, a water jar, a line of sheets, somebody's bed for August. */
function roofs(k: Kit) {
  const mat = (x: number, y: number, z: number, crop: Crop) => instead(k, () => { k.box("wood", x, y, z, 2, 0.34, 1.1, { tint: 0xc8b090, bevel: 0 }); k.box("cloth", x, y + 0.34, z, 1.9, 0.02, 1, { solid: false, bevel: 0, tint: 0xf4ece0 }); }, (g) => tray(g, luck([x, y, z], 18), x, y, z, crop));
  const sheets = (x: number, y: number, z: number, long: number) => instead(k, () => { for (const e of [0, long]) pole(k, paint("wood", 0xb89a78), [x, y, z + e], [x, y + 2, z + e], 0.04); k.cable([x, y + 1.95, z], [x, y + 1.95, z + long], 0.06); for (let i = 0; i < 2; i++) { const a = z + 0.2 + (i * long) / 2, b = a + long / 2 - 0.35; k.drape([x, y + 1.9, a], [x, y + 1.9, b], [x + 0.12, y + 0.7, b], [x + 0.1, y + 0.72, a], 0.06, [plan.by([0xfaf6ec, 0x5a9ac8], [0xfaf6ec, 0xe8a070])[i]!]); } }, (g) => bedding(g, luck([x, y, z], 27), x, y, z, long, plan.by([0xfaf6ec, 0x5a9ac8], [0xfaf6ec, 0xe8a070])));
  const wall = (a: [number, number], b: [number, number], y: number) => lowWall(k, a, b, y, 0.95, paint("limewash", 0xffffff)), jar = (x: number, y: number, z: number) => instead(k, () => { k.cyl("terracotta", x, y, z, 0.24, 0.4, 0.5, 14, { caps: false, tint: 0xffe8d8 }); k.cyl("terracotta", x, y + 0.5, z, 0.4, 0.2, 0.4, 14, { caps: false, tint: 0xffe8d8 }); k.cyl("terracotta", x, y + 0.9, z, 0.25, 0.25, 0.08, 14, { caps: false, solid: false, tint: 0xffe8d8 }); }, (g) => pithos(g, luck([x, y, z], 19), x, y, z));
  mat(-7.4, LEDGE, 11.4, plan.by("figs", "peppers")); sheets(-6, LEDGE, 5.4, 3.4); jar(-11.4, LEDGE, 14); wall([-9.6, 8], [-7.4, 8], LEDGE); // the baker's
  mat(3.6, UP, 18.4, plan.by("tomatoes", "figs")); wall([2.4, 21.4], [4.8, 21.4], UP); jar(7.2, UP, 26.2); jar(6.3, UP, 26.3); sheets(6.6, UP, 21.6, 3); // the captain's
  jar(1, MID, 36.8); wall([3.4, 29.6], [6, 29.6], MID); mat(3, MID, 35.4, "apricots"); // over the boats
  wall([-10.4, 33], [-7.8, 33], LEDGE); sheets(-6.4, LEDGE, 34.6, 3.4); jar(-5.4, LEDGE, 30); // the tall one
  jar(-17, LEDGE, 11.8); mat(-20.2, LEDGE, 18.4, plan.by("apricots", "tomatoes")); wall([-18.6, 15], [-16.6, 15], LEDGE); // the goatherd's
  mat(-18.4, UP * 2, 25.6, plan.by("peppers", "apricots")); jar(-16.9, UP * 2, 33.8); wall([-18.8, 30.4], [-16.9, 30.4], UP * 2); // the lookout
}
function washing(k: Kit, a: V3, b: V3, tied = true) { if (!tied) return; instead(k, () => k.cable(a, b, 0.12), (g) => line(g, a, b, 0.12)); const long = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), d: V3 = [(b[0] - a[0]) / long, (b[1] - a[1]) / long, (b[2] - a[2]) / long], l = luck(a, 15), had = l.pick([["shirt", "sock", "sock", "trousers", "towel"], ["stripes", "long johns", "sock", "shirt", "shirt"], ["towel", "shirt", "sock", "stripes", "trousers"]] as const); instead(k, () => { const n = 4; for (let i = 0; i < n; i++) { const t = 0.12 + i * 0.2, u = t + 0.15, P = (q: number, d: number): V3 => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q - 0.05 - 0.48 * q * (1 - q) - d, a[2] + (b[2] - a[2]) * q], long = k.rand(0.6, 1); k.drape(P(t, 0), P(u, 0), P(u, long), P(t, long), 0.05, [k.pick([0xf4ece0, 0x4a8ab8, 0xd8604a, 0xf0d890])]); } }, (g) => { let u = 0.5; for (const w of had) { const half = { shirt: 0.42, sock: 0.13, trousers: 0.25, towel: 0.32, stripes: 0.32, "long johns": 0.25 }[w]; u += half + 0.04; const t = u / long; billows(g, () => garment(g, l, [mix(a[0], b[0], t), mix(a[1], b[1], t) - 0.48 * t * (1 - t), mix(a[2], b[2], t)], d, w, l.pick([0xf4ece0, 0x4a8ab8, 0xd8604a, 0xf0d890, 0x6a8a5a]))); u += half; } }); }
/** A tavern table for four, blue chairs, sometimes a parasol. */
function table(k: Kit, x: number, y: number, z: number, kind: number) {
  const c = plan.by(0x3f86c0, 0x4f8a60), o = { solid: false, bevel: 0, tint: c }, l = luck([x, y, z], 16), meal: Meal = (["fish", "cards", "over", "coffee", "bread"] as const)[Math.abs(Math.round(x * 3 + z)) % 5]!; instead(k, () => { k.box("wood", x, y + 0.7, z, 0.95, 0.06, 0.95, { bevel: 0, tint: 0xf4ece0 }); for (const a of [-0.4, 0.4]) for (const b of [-0.4, 0.4]) k.box("wood", x + a, y, z + b, 0.06, 0.7, 0.06, o); k.box("cloth", x, y + 0.76, z, 1, 0.012, 1, { solid: false, bevel: 0, tint: plan.by(0xdceaf4, 0xf4d8c8) }); }, (g) => lunch(g, l, x, y, z, c, plan.by(0xf0f4f4, 0xf8ece0), meal)); k.prop("jug_01", x + 0.15, y + 0.77, z - 0.1, 1);
  instead(k, () => { for (let i = 0; i < 4; i++) if (i !== kind) place(k, { x, y, z, yaw: (i * Math.PI) / 2 + k.rand(-0.2, 0.2) }, () => { k.box("wood", 0, 0.42, 0.85, 0.42, 0.05, 0.42, o); for (const a of [-0.18, 0.18]) { k.box("wood", a, 0, 0.67, 0.04, 0.44, 0.04, o); k.box("wood", a, 0, 1.03, 0.04, 0.9, 0.04, o); } for (const h of [0.6, 0.78]) k.box("wood", 0, h, 1.03, 0.36, 0.07, 0.03, o); }); }, (g) => { const down = l.one(3) ? Math.floor(l(0, 4)) : -1; for (let i = 0; i < 4; i++) if (i !== kind) { const a = (i * Math.PI) / 2 + l(-0.25, 0.25), r = i === down ? 1.15 : l(0.66, 0.95); chair(g, l, c, [x + Math.sin(a) * r, y, z + Math.cos(a) * r], a + (i === down ? 0 : l(-0.3, 0.3)), i === down); } });
  if (kind) umbrella(k, [x + 0.2, y, z + 0.7], { tints: plan.by([0xf4eee0, 0x3f86c0], [0xf4eee0, 0xd8704a]) });
}
/** Lunch, drying. */
function octopus(k: Kit, x: number, y: number, z: number) { const m = paint("wood", 0xb89a78); for (const e of [-1, 1]) pole(k, m, [x + 1.2 * e + 1, y, z], [x + 1.2 * e + 1, y + 1.9, z], 0.04); instead(k, () => { k.cable([x - 0.2, y + 1.85, z], [x + 2.2, y + 1.85, z], 0.06); for (let i = 0; i < 4; i++) { const u = x + 0.15 + i * 0.55; for (let j = 0; j < 6; j++) { const a = (j / 6) * 6.28; beam(k, paint("cloth", 0xb87060), [u + Math.cos(a) * 0.05, y + 1.55, z + Math.sin(a) * 0.05], [u + Math.cos(a) * 0.13, y + 0.98 + (j % 3) * 0.08, z + Math.sin(a) * 0.1], 0.03); } } }, (g) => { line(g, [x - 0.2, y + 1.85, z], [x + 2.2, y + 1.85, z], 0.06); for (let i = 0; i < 4; i++) { const u = x + 0.15 + i * 0.55 + (i % 2) * 0.05, t = (u - x + 0.2) / 2.4; driedOctopus(g, luck([u, y, z], 17), u, y + 1.85 - 0.24 * t * (1 - t), z); } }); }

// ---------------------------------------------------------------- the ends, where people start
function yards(k: Kit) {
  const white = paint("limewash", plan.by(LIME, 0xffe8c8)), wall = (axis: "x" | "z", at: number, a: number, b: number, y: number, h: number, gate?: number) => { k.wall(white.surf, axis, at, a, b, y, y + h, 0.4, gate === undefined ? [] : [{ at: gate, w: 1.9, h: 2.5 }], { tint: white.tint }); if (axis === "x") k.slab("limewash", a, b, y + h, y + h + 0.1, at - 0.28, at + 0.28); else k.slab("limewash", at - 0.28, at + 0.28, y + h, y + h + 0.1, a, b); };
  wall("x", 40.4, -4.5, 0, MID, 3.4, -3.3); wall("x", 40.4, -16, -12.5, UP, 3.4, -14.2); wall("x", END + 0.2, -28, -12.5, UP, 3.4); wall("x", END + 0.2, -12.5, 0, MID, 4.4); wall("x", END + 0.2, 0, 26, QUAY, 4);
  // from the square where a team gathers: down to the quay, up to the top street, or straight on
  climb(k, 6.6, QUAY, 48.6, 3, 0, [1]); for (const [a, b] of [[38, 47.1], [50.1, END]] as const) { k.slab("limewash", -0.3, 0, MID, MID + 0.95, a, b, { tint: 0xffffff }); } climb(k, -6.6, MID, 51.8, 3, -12.5, [1]); k.slab("limewash", -12.8, -12.5, UP, UP + 0.95, 40.4, 50.3, { tint: 0xffffff });
  k.slab("rubbleWall", 0, 1.4, QUAY, MID, 47.1 - 0.4, 47.1, { bevel: 0 });
  // the square itself: a fig tree in a ring of wall, a well
  instead(k, () => k.cyl("limewash", -8.6, MID, 45.4, 1.5, 1.4, 0.5, 24, { caps: false, tint: 0xffffff }), (g) => ring(g, luck([-8.6, MID, 45.4], 11), -8.6, MID, 45.4, 1.5, 1.4, 0.5)); olive(k, [-8.6, MID + 0.45, 45.4], { h: 5, wide: 1.2, tint: 0xd0e8a0 }); instead(k, () => { k.cyl("blocks", -2.4, MID, 52, 0.8, 0.76, 0.8, 16, { caps: false, tint: 0xf0e4d8 }); k.cyl("rubber", -2.4, MID + 0.81, 52, 0.6, 0.6, 0.01, 16, { caps: false, solid: false }); }, (g) => well(g, luck([-2.4, MID, 52], 20), -2.4, MID, 52)); for (const e of [-0.7, 0.7]) k.box("wood", -2.4 + e, MID + 0.7, 52, 0.1, 1.3, 0.1, { tint: 0xa88868 }); pole(k, paint("wood", 0xa88868), [-3.2, MID + 1.9, 52], [-1.6, MID + 1.9, 52], 0.06); table(k, -5.6, MID, 42.4, 2);
  // the quay's end: a shed, a boat out of the water, somewhere to stand on it
  block(k, { x0: 9.4, x1: 14.4, z0: 40, z1: 45.4, floors: 1, style: look(2, { wall: FIELD, roof: { kind: "gable", m: paint("roof", 0xfff0e4), pitch: 0.5, over: 0.35 } }), ridge: "z", faces: ["x-", "x+", "z-", "z+"], doors: [["x-", 42.6]] }); fishingBoat(k, [16.4, 0, 31.6], 0.12, { ashore: true, tint: plan.by(0xe8e0d0, 0x2f6f5a), house: plan.by(0x3f86c0, 0xf0ece0) }); skiff(k, [11.4, 0.5, 35.4], 1.2, { over: true, tint: plan.by(0xd8a03a, 0x3f6f8a) }); lowWall(k, [18.6, 38.4], [21.8, 38.4], 0); pots(k, 20.4, 0, 27.4, 0.5); nets(k, 12.6, 0, 27.4); barrels(k, [9.6, 0, 39], 3, true); crates(k, [18.4, 0, 51.6], 0.3, 4); skiff(k, [12.6, 0.02, 50.8], 0.8, { tint: plan.by(0x3f7fa8, 0xb0502f) }); lowWall(k, [13.6, 21], [13.6, 24], 0);
  // top yard: a threshing floor and the herd's pen
  k.cyl("sandstone", -20, UP - 0.1, 49, 2.9, 2.9, 0.13, 28, { tint: 0xf4e8d8 }); instead(k, () => { for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28; k.box("rubble", -20 + Math.cos(a) * 3, UP - 0.05, 49 + Math.sin(a) * 3, 0.5, 0.42, 0.34, { yaw: -a, solid: false, tint: ROCK, bevel: 0 }); } }, (g) => { const l = luck([-20, UP, 49], 21); for (let i = 0; i < 19; i++) { const a = (i / 19) * 6.283 + l(-0.05, 0.05), p: V3 = [-20 + Math.cos(a) * 3.02, UP, 49 + Math.sin(a) * 3.02]; if (p[0] < -22.2 || l.one(11)) continue; const s = l(0.17, 0.27); stone(g, l, p, [s, s * l(0.8, 1.2), s * l(0.8, 1.3)], ROCK, 7); } tufts(g, l, Array.from({ length: 16 }, (): V3 => { const a = l(0, 6.28), q = l(2.8, 3.4); return [-20 + Math.cos(a) * q, UP, 49 + Math.sin(a) * q]; }).filter((p) => p[0] > -22.2), 0.26); for (let i = 0; i < 26; i++) { const a = l(0, 6.28), q = l(0, 2.4), t = l(0, 6.28), p: V3 = [-20 + Math.cos(a) * q, UP + 0.036, 49 + Math.sin(a) * q]; stick(g, "thatch", p, add(p, [Math.cos(t) * 0.3, 0.004, Math.sin(t) * 0.3]), 0.02, 0.01, 0xe8d49c); } }); lowWall(k, [-22, 44], [-17.6, 44], UP); for (const [x, z] of [[-19, 48.4], [-20.8, 49.8]] as const) { k.box("thatch", x, UP + 0.03, z, 1, 0.45, 0.5, { yaw: x, bevel: 0.04 }); seen(k, (g) => place(g, { x, y: UP + 0.03, z, yaw: x }, () => { const l = luck([x, 0, z], 22); for (const u of [-0.24, 0.24]) g.box("cloth", u, -0.004, 0, 0.022, 0.462, 0.512, { bevel: 0, tint: 0x8a5a34 }); tufts(g, l, [[-0.48, 0.1, 0.1], [0.48, 0.2, -0.1], [0.3, 0.4, 0.2], [-0.35, 0.4, -0.15], [0.05, 0.02, 0.27], [-0.3, 0.02, -0.28]], 0.24, [1.5, 1.25, 0.7]); })); }
  seen(k, (g) => place(g, { x: -19, y: UP + 0.47, z: 48.4, yaw: plan.by(1.2, -0.6) }, () => drawGoat(g, luck([0, 0, 0], 23), plan.by(0xf0e8d8, 0x7a5a40), { does: "lies", patch: plan.by(0x9a6a44, 0xf0e4d0), mouth: 0xd8c070 })));
  olive(k, [-26, UP, 51.4], { h: 4.4 }); k.prop("wooden_crate_02", -14, UP, 52.6, 0.3); block(k, { x0: -26.6, x1: -22.6, z0: 45, z1: 49.4, y: UP, floors: 1, style: look(0, { storey: 2.8, wall: FIELD, arch: false, roof: { kind: "gable", m: paint("thatch", 0xf0e0c0), pitch: 0.6, over: 0.4 } }), faces: ["x+", "z-", "z+"] });
}

// ---------------------------------------------------------------- once for the whole map
/** The hills round the bay run down into the sea on both sides of its mouth, and don't stop as if they'd been cut with a knife. */
function level(k: Kit, from: number) { const b = k.batches.get("sand"); if (!b) return; for (let i = from * 3; i < b.pos.length; i += 3) { const a = (Math.atan2(b.pos[i + 2]!, b.pos[i]! - 30) + Math.PI * 2) % (Math.PI * 2), off = Math.min(Math.abs(a - 5.85), Math.abs(a - 0.3)), t = smooth(0.02, 0.6, off); b.pos[i + 1] = -4.2 + (b.pos[i + 1]! + 4) * t; } }
function middle(k: Kit) {
  /* the corners of the faces that went */ for (const s of ["floorTile", "enamel"] as const) squeeze(k.batches.get(s)!, 0, 0);
  windmill(k);
  k.slab("mud", 21.9, 26, -2.4, BED, -1.4, 1.4, { bevel: 0, tint: 0xc8c0a8 }); k.slab("water", 22, 25.6, WATER - 0.02, WATER, -1.36, 1.36, { solid: false, bevel: 0 });
  // the rock over the village, the sea in front of it, and the rest of the bay
  cliff(k, { y: () => UP - 1 }, [[-34, -170], [-27.6, -86], [-27.4, -40], [-27.8, 0], [-27.4, 40], [-27.6, 86], [-34, 170]], { h: 19, s: "cliff", tint: 0xf4e0c4, toward: [10, 0], rough: 0.32, top: "gravel" });
  k.slab("water", 25.6, 330, WATER - 0.04, WATER - 0.02, -400, 400, { solid: false, bevel: 0 }); const from = sizes(k).get("sand")?.[0] ?? 0; horizon(k, "hills", { r: 170, y: -4, high: 0.8, s: "sand", tint: 0xe8d8b8, gap: [5.85, 0.3], at: [30, 0] }); level(k, from);
  // more of the village past the walls
  for (const s of [-1, 1]) {
    const o = { solid: false, bevel: 0 }; k.slab("cobble", 0, 22, -2, -0.05, s * END, s * 92, o); k.slab("rubbleWall", -12.5, 0, -2, MID - 0.05, s * END, s * 92, o); k.slab("rubbleWall", -34, -12.5, -2, UP - 0.05, s * END, s * 92, o); k.slab("blocks", 22, 25.6, -2, WALL, s * END, s * 70, o);
    for (const [n, [x, y, z, w, d, h]] of ([[4, 0, 61, 8, 9, 7], [4.4, 0, 71, 7, 9, 3.8], [3, 0, 81, 8, 8, 7.6], [-8, MID, 60, 7.4, 8, 7.2], [-7.4, MID, 70, 8, 10, 4], [-8, MID, 81, 7, 9, 7.4], [-20, UP, 61, 7, 9, 3.8], [-19.4, UP, 71, 8, 8, 7.2], [-20, UP, 81, 7, 9, 4]] as const).entries()) {
      const c = s > 0 ? k.pick([LIME, 0xffffff, 0xe4f0f8]) : k.pick([0xffe0b0, 0xffd0bc, 0xfff0d0]); k.box("limewash", x, y - 0.2, s * z, w, h + 0.2, d, { ...o, tint: c }); k.box("limewash", x, y + h, s * z, w + 0.1, 0.5, d + 0.1, { ...o, tint: c }); if (n % 3 === 1) instead(k, () => k.box("terracotta", x, y + h + 0.42, s * z, w - 0.5, 0.1, d - 0.5, o), (g) => g.box("floorTile", x, y + h + 0.42, s * z, w - 0.5, 0.1, d - 0.5, { bevel: 0 })); else if (n % 3) barrel(k, "x", x - w / 2, x + w / 2, s * z - d / 2, s * z + d / 2, y + h + 0.4, 1.7, c, false); else prism(k, paint("roof", 0xfff0e4), "x", x - w / 2 - 0.3, x + w / 2 + 0.3, [[s * z - d / 2 - 0.3, y + h + 0.3], [s * z + d / 2 + 0.3, y + h + 0.3], [s * z, y + h + 2.3]], false);
      for (let q = 1; q < h - 1.5; q += 3.4) for (const e of [-0.26, 0.26]) { k.box("pane", x + w / 2, y + q, s * z + e * d, 0.06, 1.3, 1, o); k.box("enamel", x + w / 2 + 0.02, y + q, s * z + e * d - 0.8, 0.06, 1.3, 0.5, { ...o, tint: s > 0 ? 0x3f78a8 : 0x9a4034 }); k.box("pane", x + e * w, y + q, s * (z - d / 2), 1, 1.3, 0.06, o); }
    }
    k.dome("paint", -7.4, MID + 4.4, s * 70, 2.8, 1, s > 0 ? 0x3f86c8 : 0xd87a4a, false); k.cyl("limewash", -7.4, MID + 3.9, s * 70, 2.95, 2.95, 0.6, 20, o);
  }
  // words, which would come out backwards on the side that's a mirror image
  const ink = { board: paint("wood", 0x3f78a8), ink: CREAM }, red = { board: paint("wood", 0x9a4034), ink: CREAM }; signboard({ k, side: "x+", at: 8 }, "FISH - NO CHIPS", 7.6, 2.95, 0.34, ink); signboard({ k, side: "x+", at: 8 }, "NO MENU", -7.6, 2.95, 0.34, red); signboard({ k, side: "x+", at: -4.5 }, "GOATS HAVE RIGHT OF WAY", 10, MID + 3.05, 0.28, ink); signboard({ k, side: "x+", at: -4.5 }, "DO NOT FEED THE GOATS", -10, MID + 3.05, 0.28, red);
  for (const s of [-1, 1]) { k.clip(-29, 28, -4, 36, Math.min(s * (END + 0.02), s * (END + 3)), Math.max(s * (END + 0.02), s * (END + 3))); } k.clip(25.75, 28, -4, 36, -END - 3, END + 3); k.clip(-30, -27.2, -4, 36, -END - 3, END + 3); k.clip(-30, 28, 35, 36, -END - 3, END + 3);
}

// ---------------------------------------------------------------- bots
function fights(h: Houses) {
  const far = { marksman: true }, front = (s: Built["windows"][number]) => s.filter((g) => g.out[0] > 0);
  plan.guard(front(h.baker.windows[1]!).slice(0, 1)); plan.guard(front(h.lookout.windows[1]!), far); plan.guard(front(h.tavern.windows[0]!)); plan.guard(h.boats.doors[0]!.slice(0, 1)); plan.guard(h.chapel.doors[0]!); plan.row(MID, far, [7.1, 21.2, 8.7, 20.3]); plan.row(UP, {}, [-5.3, 13.6, -3.9, 12.6]);
  plan.row(QUAY, {}, [10, 26.4, 10, 24.4], [15.6, 37.4, 14.4, 35], [20.4, 40, 20.2, 37.6], [9.4, 14.6, 9.9, 12.4], [14.6, 23.6, 14.4, 20.2]);
  plan.row(WALL, far, [23, 12.4, 22.6, 10.2], [23.4, 38, 24.8, 35.8], [24.8, 28, 23.4, 25.6]); plan.row(MID, {}, [-3.6, 18.9, -2, 17], [-1.2, 26.8, -2.4, 24.8], [6, 12, 7.2, 9], [-3.4, 36.4, -1.4, 34.2], [2, 36, 6.8, 31]);
  plan.row(UP, {}, [-15.2, 23.4, -13.4, 21.6], [-14.8, 32, -14, 28.8], [6.6, 25, 7.4, 21.4], [-10.6, 17.4, -9.2, 15.8]); plan.row(LEDGE, {}, [-23.8, 9.6, -20, 6.4], [-24.6, 18.4, -23.9, 15], [-20.4, 14.6, -16.6, 16.4], [-17.8, 3.7, -16.9, 2.6]); plan.row(LEDGE, far, [-7.6, 9, -5.2, 7.4], [-10.6, 7.6, -5.4, 11]); plan.row(UP * 2, far, [-18.6, 27, -16.6, 28.9]);
}

const own: V3[] = [[-6.5, MID, 48.6], [-3.4, MID, 43.6]], across = (l: V3[]): V3[] => [...l, ...l.map((p) => plan.twinOf(p)).reverse()];
const goatpath: MapPlan = {
  id: "goatpath", sound: { music: "souk", bed: "quarry" }, ...lit("highNoon", 1.57, { exposure: 0.7 }),
  bounds: { min: [-28, -2.7, -END], max: [26, 21, END] }, wide: { cell: 0.5, roof: 15, reach: 1 }, uniform: { enemy: 0xb8443a, friend: 0x2f6fa8 },
  lanes: plan.lanes(
    across([...own, [-3.3, MID, 40.4], [-1.2, MID, 38], [-1.2, MID, 32], [-2.4, MID, 27], [-1.6, MID, 18], [-3.6, MID, 13], [-1.4, MID, 3]]),
    across([[-3, MID, 48.6], [0.6, MID, 48.6], [8, QUAY, 48.6], [16, QUAY, 47], [19, QUAY, 46.6], [23, WALL, 46.6], [23.6, WALL, 33.6], [22.8, WALL, 19.6], [18.6, QUAY, 19.6], [10.4, QUAY, 18], [10, QUAY, 4]]),
    across([[-5.6, MID, 51.8], [-13.4, UP, 51.8], [-14.2, UP, 42], [-14.2, UP, 33], [-14.4, UP, 24], [-14.4, UP, 12], [-14.4, UP, 3]]),
    across([[-5.6, MID, 51.8], [-13.4, UP, 51.8], [-16, UP, 46], [-24.2, UP, 43.6], [-24.2, LEDGE, 37], [-24.6, LEDGE, 27], [-23.4, LEDGE, 25.6], [-20, LEDGE, 25.6], [-21.2, UP, 34], [-18, UP, 31.6], [-15, UP, 31.6], [-14.4, UP, 14], [-17.8, UP, 10.4], [-17.8, LEDGE, 3.6], [-17.9, LEDGE, 1.6]]),
  ),
  spawns: plan.spawns([[-11, MID, 42.6], [-10.6, MID, 47.6], [-8, MID, 48.6], [-5.6, MID, 45.6], [-3.4, MID, 48.4], [-5.4, MID, 49.6], [-10.6, MID, 49.6], [-1.6, MID, 45]]),
  posts: plan.posts, menu: { pos: [23.4, 6.4, 25], look: [-12, 6.6, -4] },
  ambience: [{ cue: "waves", at: [24, 0, 0], radius: 34, gain: 0.6 }, { cue: "creak", at: [-18, 17, 0], radius: 16, gain: 0.5 }, { cue: "wind", at: [-22, 13, 0], radius: 40, gain: 0.45 }],
  build: (k) => plan.build(k, half, middle),
};
export default goatpath;
