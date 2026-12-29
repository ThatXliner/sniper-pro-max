import type { Kit, MapPlan } from "../kit";
import { building, STYLES, type Built, type Style } from "../parts/buildings";
import { comesOff } from "../parts/loose";
import { beam, paint, pole, prism, unseen, type V2, type V3 } from "../parts/forms";
import { boulder, hemIn, scatter, stones } from "../parts/ground";
import { bigLeaf, bush, fern, ivy, jungleTree, palm, tufts } from "../parts/green";
import { poster, signboard } from "../parts/inside";
import { lowWall } from "../parts/masonry";
import { instead, lathe, luck, near, seen, there, type Luck } from "../parts/hand";
import { hash, placed } from "../parts/mesh";
import { flat } from "../shapes";
import { lit } from "../parts/moods";
import { write } from "../parts/odds";
import { Plan } from "../parts/plan";
import { tank } from "../parts/steel";
import { boxTruck, bus, car, van } from "../parts/vehicles";
import { barrels, barriers, bench, crates, fence, lampPost, pallet, umbrella } from "../parts/yard";
import { landing, ramp, stairs } from "../parts/ways";
import { DECK, GATE, HOLES, SPAN, box, covered, dish, girder, hole, on, platform, ringwalk, stack, tower } from "./bigear/ear";
import { bit, bunk, cast, climber, console, drum, frame, front, hung, little, logbook, mending, model, planter, stand, strands, tapes, underLamp, weight } from "./bigear/things";
import { controlRoom, visitorCentre, workshop } from "./bigear/rooms";
import { canopy, coconuts, flight, fronds, trim } from "./bigear/prune";
import { EDGE, HALF, TERRACE, TOWERS, WALK, dishY, land } from "./bigear/land";

/*
 * A radio telescope the size of a village, in a hollow in the jungle. Drawn for the south (z > 0) and mirrored, so what is on your left is on their right.
 * Ways across: the dish itself, in the open; the ground under it, among the posts, in the light that falls through the missing panels; the ring round its edge, which you can run without stopping;
 * the towers and their footbridges, by way of the platform; and the two trails through the trees.
 */
const plan = new Plan("mirror"), g = (x: number, z: number, up = 0): V3 => land.at(x, z, up), LINK = [6, 7, 11, 0] as const, SPROUT = [1, 4, 8, 10] as const;
const SCIENCE: Style = { ...STYLES.modern, storey: 3.7, wall: paint("limewash", 0xfdf8ec), upper: paint("shipPaint", 0x3f7f8c), trim: paint("limewash", 0xffffff), roof: { kind: "flat", m: paint("gravel", 0xe8e4e0) } };
const VISITOR: Style = { ...SCIENCE, upper: paint("shipPaint", 0xf09a3a), wall: paint("limewash", 0xfff0d8) };

// ---------------------------------------------------------------- the dish
/** Things on the open dish, r and degrees round from +x: what broke, what grew, and what the menders left. All of it is somewhere to stop. */
function litter(k: Kit) {
  for (const [r, a, l] of [[20, 24, 3], [31, 62, 3.4], [40, 100, 3], [27, 118, 2.8], [47, 41, 3.4], [50, 64, 3], [49, 128, 3.2], [36, 158, 3], [15, 58, 2.6], [43, 8, 3], [55, 98, 3], [22, 150, 2.6]] as const) { const t = (a * Math.PI) / 180, s = r + 1.5, w = (l / 2 + 0.6) / r; stack(k, r, t, l); plan.post(on(s, t), on(r - 0.1, t + (hash(r, a) > 0.5 ? w : -w)), hash(a, r) > 0.6 ? { marksman: true } : {}); }
  // a length of catwalk that came down, and lies where it fell
  const [x, y, z] = on(30, 1.42), [u, v, w] = on(43, 1.72); girder(k, [x, y + 1.9, z], [u, v + 2.2, w], 1.9, 1.9, paint("shipPaint", 0xd8583a), 2.6); const long = Math.hypot(u - x, v - y, w - z), lie = { yaw: Math.atan2(u - x, w - z), pitch: -Math.asin((v - y + 0.3) / long), bevel: 0, tint: 0xe0d8cc }, deck = (g: Kit, wide: number, up: number) => g.box("tread", (x + u) / 2, (y + v) / 2 + 1.95 + up, (z + w) / 2, wide, 0.1, long, lie); instead(k, () => deck(k, 2.1, 0), (g) => deck(g, 1.76, 0.05));
  // up out of the holes: a sheet that hangs down to the ground below makes a way in and out
  for (const n of LINK) { const { r, turn } = hole(n), [a, b] = HOLES[n]!, lip = 6 + a * 4, len = (b - a) * 4, o = on(lip, turn), run = Math.min(len + 3, 9.5), far = 6 + a * 4 + run, fx = Math.cos(turn) * far, fz = Math.sin(turn) * far; void r; const p = g(fx, fz, 0.03), q: V3 = [o[0], o[1] + 0.02, o[2]]; instead(k, () => ramp(k, p, q, 2.5, { m: paint("limewash", 0xd8d4c8), cleats: false, thick: 0.1 }), (g) => hung(g, luck(p, 4), p, q, 2.5)); }
  // two boards the menders left out over a gap: a jump worth making
  for (const [a, b] of [[5, 9 - 1.35], [13, 9 + 1.35]] as const) { const at = (r: number, deg: number, up: number): V3 => { const [x, y, z] = on(r, (deg * Math.PI) / 180); return [x, y + up, z]; }, board = (up: number) => [at(34.7, a, up), at(34.7, b, up), at(37.3, b, up), at(37.3, a, up)], m = paint("shipPaint", 0xe0a83c), way = b > a ? 1 : -1; for (const [up, t] of [[0.08, way], [0, -way]] as const) flat(k, m.surf, t > 0 ? board(up).reverse() : board(up), m.tint); for (const r of [34.7, 37.3]) beam(k, m, at(r, a, 0.03), at(r, b, 0.03), 0.09); beam(k, m, at(34.7, b, 0.03), at(37.3, b, 0.03), 0.09); }
  // trees that didn't ask
  for (const n of SPROUT) { const { r, turn } = hole(n), x0 = Math.cos(turn) * r, z0 = Math.sin(turn) * r; canopy(k, g(x0, z0), 7, () => jungleTree(k, g(x0, z0), { h: 13 + hash(n, 2) * 5, wide: 0.9 })); for (let i = 0; i < 3; i++) bigLeaf(k, g(x0 + k.rand(-2, 2), z0 + k.rand(-2, 2)), k.rand(1.2, 1.9)); }
}
/** Under it: ferns wherever light gets in, cable drums, crates, and lamps on the posts. */
function under(k: Kit) {
  HOLES.forEach((_, n) => { const { r, turn, wide } = hole(n); for (let i = 0; i < 9; i++) { const q = r + k.rand(-4, 4), a = turn + (k.rand(-0.6, 0.6) * wide) / r, x = Math.cos(a) * q, z = Math.sin(a) * q; if (z < 0.5) continue; fronds(k, i % 3 ? 3 : 4, () => { if (i % 3) fern(k, g(x, z), k.rand(0.7, 1.2)); else bigLeaf(k, g(x, z), k.rand(0.7, 1.2)); }); } });
  for (const [r, a, kind] of [[24, 40, 0], [34, 84, 1], [46, 58, 2], [30, 130, 0], [50, 104, 1], [44, 150, 2], [16, 100, 1], [54, 24, 0], [38, 14, 2], [56, 140, 1]] as const) { const t = (a * Math.PI) / 180, x = Math.cos(t) * r, z = Math.sin(t) * r; if (kind === 0) { const up = land.sit(x, z, 0.8) + 0.95; instead(k, () => { for (const e of [-0.9, 0.9]) k.cyl("wood", x + e * 0.5, up, z, 1, 1, 0.1, 18, { roll: -Math.PI / 2, tint: 0xc8a880 }); k.cyl("wood", x - 0.45, up, z, 0.55, 0.55, 0.95, 14, { roll: -Math.PI / 2, tint: 0x3a3a3a }); }, (g) => placed(g, [x, up, z], 0, () => drum(g, luck([x, up, z])))); } else if (kind === 1) crates(k, g(x, z), a, 3); else boulder(k, g(x, z, -0.2), 1.7, 1.5, { s: "mossRock" }); plan.post(g(x + Math.cos(t) * 2.4, z + Math.sin(t) * 2.4), g(x - Math.sin(t) * 2.5, z + Math.cos(t) * 2.5)); }
  for (const [r, a] of [[14, 60], [14, 125], [30, 28], [30, 75], [30, 112], [30, 160], [47, 14], [47, 50], [47, 88], [47, 118], [47, 152]] as const) { const t = (a * Math.PI) / 180, x = Math.cos(t) * r, z = Math.sin(t) * r, y = land.y(x, z), top = dishY(r) - 0.5; seen(k, (g) => underLamp(g, x, dishY(r) - (covered(r, t) ? 0.07 : 0.4), z, top)); k.lamp([x, Math.max(y + 1.5, top - 1.5), z], 0xffd8a0, 70, 16); }
}
// ---------------------------------------------------------------- the edge
function edge(k: Kit) {
  // ways up onto the ring, one in every eighth
  for (const a of [12, 47, 76, 104, 137, 168]) { const t = (a * Math.PI) / 180, p = (r: number, y: number): V3 => [Math.cos(t) * r, y, Math.sin(t) * r], foot = p(WALK[1] + 4, 0); foot[1] = land.y(foot[0], foot[2]) + 0.02; const head = p(WALK[1] - 0.05, EDGE + 0.06); instead(k, () => ramp(k, foot, head, 2.6, { m: paint("concrete", 0xe0dccc), cleats: false, thick: 0.25 }), (g) => cast(g, luck(foot, 4), foot, head, 2.6)); }
  // blocks along it to break the run of it, inside edge and outside by turns
  for (const [i, a] of [5, 20, 33, 62, 90, 118, 128, 150, 160, 174].entries()) { const t = (a * Math.PI) / 180, r = i % 2 ? WALK[0] + 0.7 : WALK[1] - 0.7, x = Math.cos(t) * r, z = Math.sin(t) * r; if (i % 3) stand(k, [x, EDGE + 0.04, z], -t, [1, 1.15, 2], "concrete", 0xd8d4c4, (g, l) => weight(g, l, 1, 1.15, 2)); else box(k, [x, EDGE + 0.04, z], -t, 1, 1.15, 2, 0xe0a83c); const m = (WALK[0] + WALK[1]) / 2, w = 2.1 / m, o = i % 4 < 2 ? 1 : -1; if (i % 2) continue; plan.post([Math.cos(t + w * o) * m, EDGE + 0.06, Math.sin(t + w * o) * m], [Math.cos(t + w * 0.2 * o) * (WALK[0] + 0.7), EDGE + 0.06, Math.sin(t + w * 0.2 * o) * (WALK[0] + 0.7)], i % 4 === 0 ? { marksman: true } : {}); }
}
// ---------------------------------------------------------------- the buildings
/** The bank up to the terrace starts here and is this far across. What the dice put on it stands beside the steps instead. */
const STEPS = { x: -2.2, w: 6.4, from: 79.3, to: 85.8 } as const, onSteps = (x: number, z: number) => Math.abs(x - STEPS.x) < STEPS.w / 2 + 0.7 && z > STEPS.from - 0.8 && z < 90;
const beside = (x: number, z: number): V3 => (onSteps(x, z) ? g(STEPS.x + (x < STEPS.x ? -1 : 1) * (STEPS.w / 2 + 1.1 + hash(x, z)), z) : g(x, z));
/** The rooms are furnished by hand now. This throws the dice as often as the stock furniture did, so that everything that comes after still lands where it always has. */
const skip = (k: Kit, n: number) => { for (let i = 0; i < n; i++) k.rand(); };
/** Broad steps laid on the bank, and paving from their head to the terrace. */
function frontSteps(k: Kit, Y: number) {
  const { x, w, from, to } = STEPS, y = land.y(x, from) - 0.02, m = paint("concrete", 0xe0dccc); stairs(k, x, y, from, "z+", w, Y - y, { run: to - from, m }); k.slab("concrete", x - w / 2, x + w / 2, Y - 0.7, Y, to, 89, { bevel: 0, tint: m.tint });
  // a kerb down each side, so that the bank stays off them
  seen(k, (g) => { for (const e of [-1, 1]) { const c = x + e * (w / 2 + 0.13), kerb = (o: V2[]) => prism(g, paint("concrete", 0xcfcabc), "x", c - 0.14, c + 0.14, o, false); kerb([[from - 0.35, y - 0.5], [from - 0.35, y + 0.22], [from, y + 0.24], [from, y - 0.5]]); kerb([[from, y - 0.5], [from, y + 0.24], [to, Y + 0.16], [to + 0.5, Y + 0.16], [to + 0.5, Y - 0.6]]); } });
}
function base(k: Kit): Built {
  const st = plan.by(VISITOR, SCIENCE), Y = TERRACE + 0.05;
  k.slab("slab", -21, 17, TERRACE - 1, Y, 89, 117, { bevel: 0, tint: 0xe8e0d0 }); lowWall(k, [-20.6, 89.3], [-6, 89.3], Y, 0.95, paint("limewash", 0xf0e8d8)); lowWall(k, [1.6, 89.3], [16.6, 89.3], Y, 0.95, paint("limewash", 0xf0e8d8)); frontSteps(k, Y);
  let main!: Built; flight(k, "parquet", 1, 0, () => { main = building(k, { x0: -14, x1: 10, z0: 99, z1: 112, y: Y, floors: 2, style: st, doors: [["z-", -2, 0, { w: 2.8 }], ["z+", 4, 0, { w: 2 }], ["x-", 106], ["z-", -10, 1], ["x+", 102, 1]], windows: [["z-", -10, 0], ["z-", 6, 0], ["z-", 5.5, 1], ["z-", -2, 1]], head: "open", stairs: [{ side: "z+", from: -12.8, toward: "+", w: 1.7 }], walls: [["z", 1.6, [102.4]], ["z", 0, [101.6], 1]], dress: [plan.by("shop", "office"), "office"], clear: [[-14, 10, 99, 112]], gaps: [["z-", -2, 3], ["x+", 108, 2]] }); }); skip(k, plan.by(1828, 1748));
  // a deck in front upstairs, the length of the building, and a bridge from it to the roof next door
  landing(k, -14, 10, Y + 3.7, 95.6, 99, { kind: "wood", rails: ["x0"], legs: Y }); for (const [a, b] of [[-14, -8], [-5, 1], [4, 10]] as const) landing(k, a, b, Y + 3.7, 95.6, 95.7, { kind: "wood", rails: ["z0"] });
  landing(k, 10, 12.4, Y + 3.7, 95.6, 103.4, { kind: "wood", rails: ["z0", "x1"], legs: Y }); flight(k, "woodLight", 0, -1, () => stairs(k, 11.2, Y, 103.4 + 3.7 * 1.42, "z-", 2, 3.7, { kind: "open", rails: [1, -1], m: paint("woodLight", 0xd8c4a8), rail: "wood" }));
  signboard({ k, side: "z-", at: 95.6 }, plan.by("VISITORS", "LISTENING"), -2, Y + 2.95, 0.55, { board: paint("wood", plan.by(0xa86a34, 0x2f6f7c)) }); poster({ k, side: "x-", at: -14 }, "slipper", 104.2, Y + 1.7, 1);
  // what they do all day: listen, write it down, and put it on a shelf
  const U = Y + 3.7, put = (x: number, y: number, z: number, size: V3, draw: (g: Kit, l: Luck) => void) => stand(k, [x, y, z], 0, size, "wood", 0xb88058, draw);
  put(-6, U, 105.4, [3.6, 0.78, 0.8], console); unseen(k, () => k.box("enamel", -6.6, U + 0.78, 105.2, 2.4, 0.5, 0.32, { bevel: 0, tint: 0x8a9894 })); put(5, U, 106, [3, 1.9, 0.5], tapes); put(-6.2, Y, 105.5, [1.7, 0.85, 1.7], model); put(5.9, Y, 105.5, [1.6, 0.78, 0.8], logbook); put(46, TERRACE + 0.05, 119, [3.2, 0.86, 1.8], mending);
  visitorCentre(k, Y, plan.side > 0); controlRoom(k, U, plan.side > 0); workshop(k, TERRACE + 0.05, plan.side > 0);
  roofwork(k, main.y.at(-1)!);
  // stores and the generator house over by the back trail, one floor, a roof to hold
  const shed = building(k, { x0: 38, x1: 54, z0: 114, z1: 124, y: TERRACE + 0.05, floors: 1, style: { ...STYLES.factory, storey: 4.2, wall: paint("limewash", plan.by(0xffe8c0, 0xd8f0f0)) }, doors: [["z-", 46, 0, { w: 3 }], ["x-", 119, 0, { w: 2.4 }]], windows: [["z-", 41, 0], ["x+", 119, 0]], dress: ["workshop"], clear: [[38, 54, 114, 124]], gaps: [["x-", 121.6, 2]] }); skip(k, plan.by(152, 182)); k.slab("concrete", 36, 56, TERRACE - 1, TERRACE + 0.05, 112, 126, { bevel: 0, tint: 0xd8d0c0 }); stairs(k, 36.9, TERRACE + 0.05, 120.6 - 4.2 * 1.42, "z+", 2, shed.y.at(-1)! - TERRACE - 0.05, { kind: "iron", rails: [1] }); landing(k, 35.8, 38, shed.y.at(-1)!, 120.5, 122.8, { rails: ["x0", "z1"] });
  // the cabin on the west trail, up on legs
  const cy = TERRACE - 0.6; landing(k, -53, -39, cy + 2.6, 95, 105, { kind: "wood", rails: ["x0"], legs: cy - 0.5 }); k.wall("siding", "x", 97.6, -50.5, -41.5, cy + 2.6, cy + 5.4, 0.18, [{ at: -46, w: 2, h: 1.2, sill: 0.95 }, { at: -43, w: 1.5, h: 2.3 }], { tint: plan.by(0xd8ccb0, 0xa8c4c4) }); k.wall("siding", "x", 104.4, -50.5, -41.5, cy + 2.6, cy + 5.4, 0.18, [{ at: -48.6, w: 1.5, h: 2.3 }], { tint: plan.by(0xd8ccb0, 0xa8c4c4) }); for (const x of [-50.5, -41.5]) k.wall("siding", "z", x, 97.6, 104.4, cy + 2.6, cy + 5.4, 0.18, [{ at: 101, w: 2, h: 1.2, sill: 0.95 }], { tint: plan.by(0xd8ccb0, 0xa8c4c4) }); k.slab("corrugated", -51.4, -40.6, cy + 5.4, cy + 5.52, 96.6, 105.4, { bevel: 0, tint: 0xd8dcd4 }); k.lamp([-46, cy + 4, 101], 0xffd8a0, 18, 7); flight(k, "woodLight", -1, 0, () => stairs(k, -39 + 2.6 * 1.42, cy, 96.4, "x-", 2.2, 2.6, { kind: "open", rails: [1, -1], m: paint("woodLight", 0xd8c4a8), rail: "wood" })); k.prop("wooden_table_02", -49, cy + 2.6, 102.6, 0.2); k.prop("metal_tool_chest", -42.4, cy + 2.6, 103.4, 0);
  lodge(k, cy + 2.6);
  plan.post([-47.6, cy + 2.6, 99.6], [-46, cy + 2.6, 98.5], { marksman: true }); plan.post([-44.6, cy + 2.6, 99.2], [-43, cy + 2.6, 97.4]);
  // garden walls behind it all, so nobody is seen getting out of bed
  for (const [a, b] of [[-34, -15], [7, 21]] as const) { k.slab("limewash", a, b, TERRACE - 1.5, TERRACE + 3, 118.6, 119, { bevel: 0, tint: plan.by(0xf4dcb8, 0xd8e8e4) }); k.slab("limewash", a - 0.06, b + 0.06, TERRACE + 3, TERRACE + 3.12, 118.52, 119.08, { tint: 0xe8dccb }); instead(k, () => { ivy(k, [b, TERRACE, 118.55], [a, TERRACE, 118.55], 2.9, { thick: 0.35 }); ivy(k, [a, TERRACE, 119.05], [b, TERRACE, 119.05], 2.9, { thick: 0.35 }); }, (g) => { const l = luck([a, 0, 118]); climber(g, l, [b, TERRACE, 118.59], [a, TERRACE, 118.59], 2.95); climber(g, l, [a, TERRACE, 119.01], [b, TERRACE, 119.01], 2.95); }); }
  // what the staff left in the yard
  bus(k, g(24.6, 111), 0.1, { tint: plan.by(0xe8b040, 0x4f8f9c) }); van(k, g(-26, 121), 1.8, { tint: plan.by(0xe8e4da, 0x8fb0b4), camper: plan.side > 0 }); car(k, g(6, 122.6), 1.4, { kind: "estate" }); car(k, g(-4, 123), 1.7, { kind: "pickup" }); boxTruck(k, g(31.5, 121), 2.8, { tint: plan.by(0xe8e4da, 0x3f7f8c), open: true });
  for (const x of [-17, 13]) { k.prop("wooden_picnic_table", x, Y, 93, x); umbrella(k, [x + 0.1, Y, 93]); } for (const x of [-9, 5]) bench(k, [x, Y, 98.4], Math.PI); for (const [x, z] of [[-19, 97], [15, 98.6], [-19.4, 111]] as const) { stand(k, [x, Y, z], 0, [1.8, 0.55, 1.8], "limewash", 0xf0e8d8, (g, l) => planter(g, l, 1.8, 0.55, 0xf0e8d8)); palm(k, [x, Y + 0.4, z], { h: 5.5 + hash(x, z) * 2 }); bigLeaf(k, [x + 0.4, Y + 0.5, z - 0.3], 1); }
  tank(k, 15, Y, 113.4, { r: 1.6, high: 2.4, legs: 3 }); crates(k, g(35, 113), 0.4); barrels(k, g(58, 117), 5); pallet(k, g(57.6, 121), 0.2, { load: "boxes" }); barriers(k, land, [[28, 98], [33, 99.6]]); lampPost(k, g(19.4, 90), -Math.PI / 2); lampPost(k, g(19, 116), -Math.PI / 2); instead(k, () => fence(k, land, [[-24, 91], [-24, 116]], { kind: "wire", h: 2 }), (g) => strands(g, land, [[-24, 91], [-24, 116]], 2));
  // a small dish for practice, on a mount you can climb
  k.cyl("concrete", 60, land.sit(60, 88, 2) - 0.2, 88, 2.4, 2.2, 1.6, 16, { tint: 0xd8d4c4 }); const sy = land.y(60, 88); instead(k, () => {
    k.cyl("shipPaint", 60, land.y(60, 88) + 1.2, 88, 0.7, 0.5, 2.6, 14, { tint: 0xe8e8e0 });
    placed(k, [60, land.y(60, 88) + 4.8, 88], 2.5, () => { const N = 20, P = (r: number, i: number, u: number): V3 => [Math.cos((i / N) * 6.28318) * r, u + r * r * 0.075, Math.sin((i / N) * 6.28318) * r]; for (let i = 0; i < N; i++) for (const [a, b] of [[0.01, 2], [2, 3.6]] as const) { for (const [t, u] of [[1, 0], [-1, -0.1]] as const) { const q = [P(a, i, u), P(a, i + 1, u), P(b, i + 1, u), P(b, i, u)], n: V3 = [0, t, 0]; k.poly("limewash", t > 0 ? q : [...q].reverse(), n, (t > 0 ? q : [...q].reverse()).map((p): V2 => [p[0], p[2]]), 0xf0f0e8); } } for (const a of [0, 2.1, 4.2]) beam(k, paint("shipPaint", 0x8a9296), [Math.cos(a) * 3.4, 0.85, Math.sin(a) * 3.4], [0, 2.8, 0], 0.07); k.cyl("shipPaint", 0, 2.6, 0, 0.25, 0.25, 0.4, 10, { solid: false, tint: 0xd8583a }); }, { pitch: -0.62 });
  }, (g) => { const l = luck([60, sy, 88]), top = land.sit(60, 88, 2) + 1.4; lathe(g, "shipPaint", [60, top, 88], [[1.05, 0], [1.05, 0.08], [0.7, 0.14], [0.6, 0.14]], { seg: 14, tint: 0xe8e8e0 }); g.cyl("shipPaint", 60, top + 0.1, 88, 0.62, 0.5, sy + 4 - top, 14, { solid: false, caps: false, tint: 0xe8e8e0 }); g.cyl("plating", 60, sy + 3.96, 88, 0.64, 0.64, 0.2, 14, { solid: false, tint: 0x8a9296 }); for (let i = 0; i < 8; i++) { const t = (i / 8) * 6.28318; bit(g, "zinc", 60 + Math.cos(t) * 0.9, top + 0.08, 88 + Math.sin(t) * 0.9, 0.07, 0.05, 0.07, 0xa8a8a0); } placed(g, [60, sy + 4.8, 88], 2.5, () => little(g, l), { pitch: -0.62 }); });
  return main;
}

/** On the flat roof: felt laid in strips, a hatch, what lets the damp out, and the wire from the dish. Low enough to walk over. */
function roofwork(k: Kit, y: number) {
  seen(k, (g) => {
    const l = luck([-2, y, 105]); for (let x = -12.6; x < 9; x += 1.9) if (Math.abs(x + 8) > 3.4 || x > -4) flat(g, "tarRoof", [[x, y + 0.012, 99.5], [x, y + 0.012, 109.6], [x + 0.13, y + 0.012, 109.6], [x + 0.13, y + 0.012, 99.5]], 0x9a948c, false);
    for (const [x, z] of [[-1.5, 101.6], [7.6, 107.8]] as const) { bit(g, "zinc", x, y, z, 0.5, 0.03, 0.5, 0xb0b4b0); lathe(g, "zinc", [x, y, z], [[0.11, 0], [0.11, 0.2], [0.21, 0.2], [0.2, 0.25], [0, 0.32]], { seg: 9, tint: 0xc8ccc8 }); }
    bit(g, "zinc", 3.4, y, 103.6, 1.3, 0.1, 1.1, 0xa8aca8); bit(g, "zinc", 3.4, y + 0.1, 103.6, 1.38, 0.035, 1.18, 0xc4c8c4); bit(g, "rubber", 3.4, y + 0.135, 103.1, 0.24, 0.03, 0.04, 0x505050);
    for (const [z, x1] of [[100.3, 9.6], [100.42, 5.2]] as const) { bit(g, "rubber", (x1 - 3) / 2, y + 0.03, z, x1 + 3, 0.035, 0.035, 0x54585a); for (let x = -2.6; x < x1; x += 1.7) bit(g, "wood", x, y, z, 0.12, 0.03, 0.16, near(l, 0x96704c, 0.15)); }
  });
}
/** The cabin in the trees, inside and round its openings: floor at `y`. Somebody has been counting something here for a long while. */
function lodge(k: Kit, y: number) {
  const trim = plan.by(0x3f7f8c, 0xc87a34); stand(k, [-49.9, y, 98.85], 0, [0.9, 0.5, 2], "wood", 0x9a7048, bunk);
  seen(k, (g) => {
    frame(g, [-46, y, 97.6], 0, 2, 0.95, 2.15, 0.18, trim); frame(g, [-43, y, 97.6], 0, 1.5, 0, 2.3, 0.18, trim); frame(g, [-48.6, y, 104.4], 0, 1.5, 0, 2.3, 0.18, trim); for (const x of [-50.5, -41.5]) frame(g, [x, y, 101], Math.PI / 2, 2, 0.95, 2.15, 0.18, trim);
    for (const x of [-50.5, -41.5]) for (const z of [97.6, 104.4]) bit(g, "wood", x, y, z, 0.24, 2.8, 0.24, 0xc8b090); for (const x of [-49.4, -47.2, -45, -42.8]) bit(g, "wood", x, y + 2.64, 101, 0.1, 0.15, 8.6, 0xa88058);
    underLamp(g, -46, y + 2.8, 101, y + 2.05); const l = luck([-46, y, 101]);
    // a chart by the door with every day crossed off, and a shelf of tins
    front(g, "paint", 104.3, [-46.4, -45], [y + 1.1, y + 2.1], 0xf0e8d0, -1); for (let i = 0; i < 24; i++) { const x = -45.15 - (i % 8) * 0.155, h = y + 1.72 - Math.floor(i / 8) * 0.2; if (i < 22) for (const e of [-1, 1]) flat(g, "paint", ([[-0.045, -0.045 * e], [0.045, 0.045 * e], [0.045, 0.045 * e + 0.014], [-0.045, -0.045 * e + 0.014]] as V2[]).map(([a, b]): V3 => [x + a, h + b, 104.294]).reverse(), l.one(5) ? 0xb8402c : 0x3a3a3c, false); } write(g, plan.by("FROGS", "BATS"), [-45.7, y + 1.96, 104.29], [-1, 0, 0], [0, 1, 0], 0.13, 0x2a2622, { middle: true, l });
    bit(g, "wood", -43.6, y + 1.5, 104.18, 1.5, 0.04, 0.24, 0xb08a60); for (const x of [-44.2, -43]) bit(g, "wood", x, y + 1.36, 104.22, 0.05, 0.14, 0.16, 0x8a6040); for (let i = 0; i < 7; i++) { const h = l(0.09, 0.2); comesOff(g, "brass", () => lathe(g, "paint", [-44.2 + i * 0.19 + l(-0.03, 0.03), y + 1.54, 104.18], [[0.045, 0], [0.045, h], [0, h]], { seg: 7, tint: l.pick([0xc85a38, 0xd8b45a, 0x3f6f88, 0xe4dcc8, 0x5a7a4a]) })); }
  });
}

// ---------------------------------------------------------------- jungle
const ANCHOR: V2 = [-63.6, 110];
const clearing = (x: number, z: number, m = 0) => Math.hypot(x, z) < 73.5 + m || (z > 86 - m && x > -26 - m && x < 62 + m) || (x < -36 + m && x > -57 - m && Math.abs(z - 100) < 9 + m) || Math.hypot(x - TOWERS[1].x, z - TOWERS[1].z) < 13 + m || Math.hypot(x - 82, z) < 12 + m || Math.hypot(x + 64, z - 111) < 6;
/** Crates on the bank, and blocks under whichever corners the ground falls away from. */
function banked(k: Kit, x: number, z: number, yaw: number) {
  const p = g(x, z); crates(k, p, yaw, 3);
  seen(k, (d) => placed(d, p, yaw, () => { for (const [cx, cz, s] of [[0, 0, 1.1], [1.15, 0.1, 0.95]] as const) for (const u of [-1, 1]) for (const v of [-1, 1]) { const a = cx + u * (s / 2 - 0.13), b = cz + v * (s / 2 - 0.13), w = there([a, 0, b]), gap = w[1] - land.y(w[0], w[2]); if (gap > 0.04) bit(d, "wood", a, -gap - 0.12, b, 0.2, gap + 0.125, 0.2, 0x9a7048); } }));
}
function jungle(k: Kit) {
  const trees = scatter(k, land, [-93, 93], [2, 137], 420, 8.5, (p, i) => { if (i % 5 === 4) coconuts(k, () => palm(k, p, { h: k.rand(7, 11) })); else canopy(k, p, 6, () => jungleTree(k, p, { h: k.rand(13, 20) })); }, (x, z) => !clearing(x, z, 2) && land.clear(x, z) > 2);
  scatter(k, land, [-94, 94], [1, 138], 500, 3.4, (q, i) => { const p = beside(q[0], q[2]); if (i % 3 === 0) fronds(k, 4, () => fern(k, p)); else if (i % 3 === 1) fronds(k, 4, () => bigLeaf(k, p)); else bush(k, p, { cell: "jungle", r: k.rand(0.8, 1.4) }); }, (x, z) => !clearing(x, z, 0.5));
  // something to get behind on the trails and the ring road
  const spots: [number, number, number][] = [[88.4, 14, 0], [84.6, 30, 1], [91, 44, 2], [83, 58, 0], [88.6, 72, 2], [73, 84, 1], [70, 106, 0], [57, 101, 2], [-83, 10, 1], [-77, 26, 0], [-88, 40, 2], [-79.6, 58, 0], [-89.6, 70, 1], [-76, 86, 2], [-83, 98, 0], [-66, 116, 1], [-34, 122, 2]];
  for (const [x, z, kind] of spots) { if (kind === 0) { boulder(k, g(x, z, -0.3), 2.2 + hash(x, z), 2.3, { s: "mossRock" }); stones(k, land, x, z, 3.4, 6, "mossRock"); } else if (kind === 1) { const t = hash(z, x) * 3, a = g(x - Math.cos(t) * 3, z - Math.sin(t) * 3, 0.35), b = g(x + Math.cos(t) * 3, z + Math.sin(t) * 3, 0.45); pole(k, paint("bark", 0xb0a890), a, b, 0.55, true, 10); fern(k, g(x, z + 1)); } else banked(k, x, z, x); const l = Math.hypot(x, z), ox = x / l, oz = z / l; plan.post(g(x + ox * 2.6, z + oz * 2.6), g(x - oz * 3 - ox * 0.3, z + ox * 3 - oz * 0.3)); }
  for (const [a, kind] of [[8, 0], [28, 1], [58, 2], [84, 0], [112, 1], [146, 2], [170, 1]] as const) { const t = (a * Math.PI) / 180, x = Math.cos(t) * 71.2, z = Math.sin(t) * 71.2; if (kind === 0) banked(k, x, z, a); else if (kind === 1) { const c = -Math.sin(t) * 2.1, s = Math.cos(t) * 2.1; barriers(k, land, [[x - c, z - s], [x + c, z + s]]); } else boulder(k, g(x, z, -0.2), 1.9, 1.9, { s: "mossRock" }); plan.post(g(x + Math.cos(t) * 2.2, z + Math.sin(t) * 2.2), g(x - Math.sin(t) * 2.9, z + Math.cos(t) * 2.9)); }
  tufts(k, { ...land, at: (x: number, z: number, up = 0) => { const p = beside(x, z); return [p[0], p[1] + up, p[2]] as V3; } }, [-93, 93], [1, 138], 700, { cell: "grass", size: 1.2, tint: 0xd8f0b0, ok: (x, z) => Math.hypot(x, z) > 67 && !(z > 89 && z < 117 && x > -21 && x < 17) && !(z > 94 && z < 106 && x > -54 && x < -35) }); void trees;
  // where the tower's cables come down
  const [ax, az] = ANCHOR; k.box("concrete", ax, land.sit(ax, az, 2) - 0.5, az, 5, 2.9, 4, { yaw: 0.52, tint: 0xd0ccbc, bevel: 0.08 }); plan.post(g(ax - 1.8, az + 3.6), g(ax + 3.6, az + 1));
}

function half(k: Kit) {
  litter(k); under(k); edge(k); const main = base(k), T = TOWERS[1]; plan.at({ x: T.x, y: 0, z: T.z, yaw: T.yaw }, () => { tower(k, land.sit(ANCHOR[0], ANCHOR[1], 2) + 2.4); plan.post([2.6, GATE, 3], [-0.6, GATE, 3], { marksman: true }); plan.post([-22, GATE - 1.9, 0.6], [-20.4, GATE - 1.9, -0.5], { marksman: true }); }); jungle(k);
  plan.guard(main.windows[0]!); plan.guard(main.windows[1]!, { marksman: true }); plan.guard(main.doors[0]!.slice(0, 1)); const top = main.y.at(-1)!; plan.line([-12, 99.2], [8, 99.2], top, [0, -1], 3, { marksman: true }); plan.line([-20, 89.6], [-7, 89.6], TERRACE + 0.05, [0, -1], 2); plan.line([3, 89.6], [16, 89.6], TERRACE + 0.05, [0, -1], 2);
  const V: V2 = [Math.cos(2.0944) * SPAN, Math.sin(2.0944) * SPAN]; plan.post([V[0] + 1, DECK, V[1] - 0.6], [V[0] - 0.4, DECK, V[1] + 1.4], { marksman: true });
}
function middle(k: Kit) {
  land.build(k); dish(k); ringwalk(k); platform(k, plan); plan.at({ x: TOWERS[0].x }, () => tower(k)); for (const s of [1, -1]) { plan.post([TOWERS[0].x + 2.6, GATE, s * 3], [TOWERS[0].x - 0.6, GATE, s * 3], { marksman: true, team: s > 0 ? 0 : 1 }); }
  for (let i = 0; i < 150; i++) { const a = i * 2.39996, q = 1.12 + ((i * 7) % 50) / 60, x = Math.cos(a) * 100 * q, z = Math.sin(a) * 146 * q; if (Math.abs(x) < HALF[0] + 4 && Math.abs(z) < HALF[1] + 4) continue; const p = land.at(x, z, -0.4); canopy(k, p, 5, () => jungleTree(k, p, { far: true, h: 15 + hash(i, 3) * 9 })); }
  // the canopy over the hills, in one green lump after another
  for (let i = 0; i < 1500; i++) { const a = i * 2.39996, q = Math.sqrt(i / 1500), x = Math.cos(a) * 190 * q, z = Math.sin(a) * 240 * q; if (Math.abs(x) < HALF[0] + 3 && Math.abs(z) < HALF[1] + 3) continue; const r = 4 + hash(i, 5) * 3.4; bush(k, land.at(x, z, -0.8), { r, h: r * 1.15, cell: "jungle", far: true, tint: [0xffffff, 0xd8f0b8, 0xb8d8a0][i % 3]! }); }
  hemIn(k, [-HALF[0], HALF[0]], [-HALF[1], HALF[1]], 62, -26);
}

const l = (pts: V2[]): V3[] => pts.map(([x, z]) => g(x, z)), both = (p: V3[]) => [...p, ...p.map((q) => plan.twinOf(q)).reverse()], arc = (r: number, from: number, to: number, n: number, y: (x: number, z: number) => number): V3[] => Array.from({ length: n }, (_, i) => { const a = ((from + ((to - from) * i) / (n - 1)) * Math.PI) / 180, x = Math.cos(a) * r, z = Math.sin(a) * r; return [x, y(x, z), z]; });
const OUT: V3[] = [[-2, TERRACE, 121], [-17.6, TERRACE + 0.05, 114], [-17.6, TERRACE + 0.05, 97], [-2, TERRACE + 0.05, 93], ...l([[-2.2, 80]])];
const RING = (WALK[0] + WALK[1]) / 2, ring = () => EDGE + 0.06;
const bigear: MapPlan = {
  id: "bigear", sound: { music: "quarry", bed: "quarry" },
  bounds: { min: [-HALF[0], -22, -HALF[1]], max: [HALF[0], 48, HALF[1]] },
  ...lit("tropical", 1.4, { shafts: 1.1, haze: 0.0012, fogDensity: 0.0034 }),
  wide: { cell: 1, roof: 27, reach: 2 }, uniform: { enemy: 0xd8502c, friend: 0x3f78b0 },
  lanes: plan.lanes(
    both([...OUT, ...arc(69, 88, 76, 3, land.y), ...arc(RING, 76, 62, 3, ring), ...[57, 44, 32, 20, 9].map((r): V3 => on(r, 0.99)), on(8, 0.3)]),
    both([...OUT, ...l([[4, 68], [2, 60], [4, 48], [3, 34], [2, 20], [0, 8]])]),
    both([...OUT, ...arc(69, 88, 47, 5, land.y), ...arc(RING, 47, 0, 8, ring)]),
    both([...OUT, ...arc(69, 92, 137, 5, land.y), ...arc(RING, 137, 180, 7, ring)]),
    both([[24, land.y(24, 121), 121], ...l([[48, 107], [68, 95], [81, 74], [87, 48], [88, 22], [87.4, 4]])]),
    both([[-22, land.y(-22, 126), 126], ...l([[-50, 123], [-73, 103], [-85, 78], [-83, 50], [-81, 24], [-79, 3]])]),
  ),
  spawns: plan.spawns([[-16, 125.6], [-9, 127], [-1, 126.4], [6, 128], [11, 126], [17, 128.6], [-21, 128], [-28, 126.6]].map(([x, z]) => g(x!, z!))),
  posts: plan.posts, menu: { pos: [38, 9, 58], look: [-8, 7, -10] },
  ambience: [{ cue: "wind", at: [0, DECK, 0], radius: 50, gain: 0.6 }, { cue: "creak", at: [0, DECK, 0], radius: 34, gain: 0.7 }, { cue: "generator", at: [46, TERRACE + 1, 119], radius: 16, gain: 0.6 }, { cue: "generator", at: [46, TERRACE + 1, -119], radius: 16, gain: 0.6 }],
  build: (k) => { const Y = TERRACE + 0.05, yard = [-21, 17, 89, 117] as const, shed = [36, 56, 112, 126] as const, main = [-14, 10, 99, 112] as const; plan.build(k, half, middle); trim(k, land.y, 8.2, HALF, [-22, 48], [[...yard, Y], [...shed, Y], [...main, Y + 3.7], [...main, Y + 7.4]], [[...yard, Y], [...shed, Y]]); },
};
export default bigear;
