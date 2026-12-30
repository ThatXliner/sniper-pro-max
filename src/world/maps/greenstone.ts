import type { Kit, MapPlan, Post } from "../kit";
import { paint, type V2, type V3 } from "../parts/forms";
import { bigLeaf, bush, fern, ivy, jungleTree, palm, reeds, tufts } from "../parts/green";
import { leafy } from "../parts/loose";
import { boulder, clamp, ground, hemIn, noise, scatter, stones } from "../parts/ground";
import { ruin } from "../parts/masonry";
import { lit } from "../parts/moods";
import { Plan, type Spot } from "../parts/plan";
import { bridge, takeoff } from "../parts/ways";
import { campfire, crates, tent } from "../parts/yard";
import { lathe, luck } from "../parts/hand";
import { ghost, lying, seen, shift, stamp } from "./greenstone/carve";
import { ball, basket, dig, finds, idol, offerings, ropeBridge, tag, theodolite } from "./greenstone/dress";
import { SUN } from "./greenstone/pictures";
import { altar, court, pyramid, rings, stela, stelaShape, tablet, TOP, WAY, type Quarry } from "./greenstone/temple";
import { hall, house, hut, low as bank, pave, stump } from "./greenstone/town";
import { ADIT, adit, BUSH, cenote, DEEP, JUNGLE, perch, POOL, RIM, shelf, TURF } from "./greenstone/wilds";

/*
 * Two cities at either end of one plaza, a pyramid each. Mirrored across the middle, so the pool is on the same side for both; one is green stone gone back to the jungle, the other red paint and a survey camp.
 * Ways over: straight through the ball court, along the top of it, round the pool or over it on the rope bridge, under it by the tunnels, and along the trees. The jump line runs from the court's wall over two stumps of tower into the great tree.
 * Up high: each temple looks at the other. The tree decks, the house roofs and the court's walls look back.
 */
const plan = new Plan("mirror"), TABLE = 0.585, EDGE = 52, END = 80, WET = -0.75;
const GREEN: Quarry = { wall: paint("sandstone", 0xb8ccb0), trim: paint("concrete", 0xe4ecd0), dye: paint("limewash", 0x3f9e80), paving: paint("concrete", 0xd4dcc0), block: 0xf6eec4 };
const RED: Quarry = { wall: paint("sandstone", 0xf4e8d8), trim: paint("concrete", 0xfcf0dc), dye: paint("limewash", 0xc04a30), paving: paint("concrete", 0xf4e4c8), block: 0xffe6c2, stucco: paint("limewash", 0xcc6a4c) };
const pond = (x: number, z: number) => Math.hypot(x - POOL[0], z - POOL[2]), strip = (x: number, z: number) => Math.abs(x - ADIT) < 1.6 && Math.abs(z) < 46.5;

/** Under paving. Patches laid on the land show through from far off, so there are none here. */
const built = (x: number, z: number) => Math.abs(x) < 24 && Math.abs(z) < 69;

const land = ground({
  x: [-EDGE, EDGE], z: [-END, END], s: "grass", tint: TURF, beyond: 150, steep: null, rim: { h: 11, w: 13 },
  height: (x, z) => {
    const a = Math.abs(z), d = pond(x, z); if (d < 13.9 || strip(x, z)) return -9; const out = Math.min(clamp((Math.abs(x) - 29) / 7), clamp((d - 19) / 6)), back = clamp((a - 69) / 6) * 0.35, hump = (p: number, q: number, w: number, h: number) => h * Math.exp(-((x - p) ** 2 + (a - q) ** 2) / (w * w));
    return -0.3 + (noise(x / 9 + 5, z / 9) - 0.45) * 1.5 * Math.max(out, back) + hump(-43, 30, 6, 1.7) + hump(-42, 58, 7, 1.3) + hump(40, 58, 7, 1.5) + hump(39, 34, 5, 1.1);
  },
  rivers: [{ pts: [[47, -96], [45, -60], [47.4, -30], [45.6, 0], [47.4, 30], [45, 60], [47, 96]], w: 3.6, depth: 0.45, bank: 2.6, level: WET, bed: "soil" }],
  pads: [{ x: 34, z: 0, w: 9, d: 9, y: -0.2, fade: 3 }, { x: 24.6, z: 72.6, w: 8, d: 7, y: -0.1, fade: 3 }, { x: 24.6, z: -72.6, w: 8, d: 7, y: -0.1, fade: 3 }],
  patches: [{ s: "jungle", tint: 0xc8dca0, where: (x, z) => clamp((noise(x / 7 + 3, z / 7) - 0.55) * 4) * clamp(Math.abs(x) / 12 - 2) }, { s: "soil", tint: 0xe0d4b8, where: (x, z) => clamp(1.3 - Math.abs(x) / 24) * clamp((noise(x / 5, z / 5 + 9) - 0.6) * 4) * (built(x, z) ? 0 : 0.8) }, { s: "mossRock", tint: 0xc8d0b0, where: (x, z) => clamp((Math.max(Math.abs(x) - EDGE, Math.abs(z) - END) - 1) / 3) * clamp((noise(x / 6 + 8, z / 6) - 0.6) * 5) }],
});
const TREE = 7.6, A: V3 = [30, 7.5, 47], B: V3 = [35, 7.5, 23], C: V3 = [34, TREE, 0];

interface Lookouts { temple: Spot[]; roof: Spot[]; doors: Spot[]; top: Spot[] }
function city(k: Kit): Lookouts {
  const q = plan.by(GREEN, RED), lost = plan.by(true, false); pave(k, q, [-15, 15, 13, 34.6], 0.06, lost ? 0.09 : 0.03); pave(k, q, [-4.02, 4.02, 0, 13], 0.05, lost ? 0.05 : 0);
  const t = pyramid(k, q), h = house(k, q); court(k, q); hall(k, q); adit(k, q);
  // the plaza: carved stones, a platform to dance on, low walls along the edges
  for (const [x, z, y] of [[-5.6, 21.6, 0.06], [5.2, 23.6, -0.08], [-10.2, 25.4, 0.3], [10.4, 20.4, -0.2], [0.2, 17.6, 0]] as const) stela(k, x, 0.06, z, y, q, 2.4 + ((x * 7) % 3) * 0.12); ghost(k, () => { k.box(q.wall.surf, -11, -0.3, 17.6, 3.6, 1.35, 3.2, { tint: q.wall.tint, bevel: 0.06 }); k.box(q.trim.surf, -11, 0.98, 17.6, 3.9, 0.16, 3.5, { tint: q.trim.tint, bevel: 0.04 }); }); for (const u of [-12, -10]) tablet({ k, side: "z-", at: 16 }, u, 0.12, 0.7, q.dye, u < -11 ? 1 : -1, 0, 0, 0, q.dye, q.trim, 0); ghost(k, () => k.box(q.wall.surf, -8.7, -0.2, 17.6, 1, 0.75, 1.8, { tint: q.wall.tint, bevel: 0.05 })); stage(k, q);
  const low = (a: V2, b: V2, y = 0) => bank(k, q, a, b, y), on = (x: number, z: number) => land.y(x, z * plan.side) - 0.05; /* the two halves of the ground are not the same */ low([14.7, 14.4], [14.7, 19]); low([14.7, 23.6], [14.7, 29]); low([-14.6, 30.4], [-14.6, 34]); low([-4.6, 13.4], [-1.8, 13.4]); low([31.4, 30.6], [36, 32.2], on(33, 31)); low([-36.4, 24], [-32, 22.6], on(-34, 23)); low([-43, 14], [-38.4, 17], on(-41, 15)); low([-33.4, 52], [-29, 53], on(-31, 52)); low([20, 34], [24, 33], on(22, 33)); low([37, 12], [41, 10.6], on(39, 11));
  // houses the trees have had, either side of the pyramid
  const r = paint("rubbleWall", lost ? 0xdce4c8 : 0xf4e8d4), g = -0.32; ruin(k, "x", 55, -31, -22, g, 3, { m: r, holes: [{ at: -26, w: 1.6, h: 2.1 }] }); ruin(k, "x", 62, -31, -22, g, 2.2, { m: r, holes: [{ at: -28, w: 1.6, h: 2 }] }); ruin(k, "z", -31, 55, 62, g, 2.8, { m: r, holes: [{ at: 58.4, w: 1.2, h: 1.1, sill: 0.95 }] }); ruin(k, "z", 21.6, 53, 60, g, 2.7, { m: r, holes: [{ at: 56, w: 1.6, h: 2.1 }] }); ruin(k, "x", 60, 21.6, 28, g, 2.4, { m: r });
  // high up: the bridge from the terrace into the trees
  perch(k, A, land.sit(A[0], A[2], 1), 19, [["x-", 0.6], ["z-", 0.6]]); perch(k, B, land.sit(B[0], B[2], 1), 18, [["z+", -0.6], ["z-", 0]]); for (const [a, b] of [[[11.5, 8.02, WAY + 0.6], [A[0] - 2.6, A[1], A[2] + 0.6]], [[A[0] + 0.6, A[1], A[2] - 2.6], [B[0] - 0.6, B[1], B[2] + 2.6]], [[B[0], B[1], B[2] - 2.6], [C[0], C[1], 2.6]]] as [V3, V3][]) ropeBridge(k, () => bridge(k, a, b, { kind: "rope", w: 1.8 }), a, b, 1.8);
  // the back of the city: where you start
  if (lost) { hut(k, 24.6, 72.6, q); hut(k, -25, 73, q); stela(k, -6.4, land.y(-6.4, 72), 72, 0.4, q, 2.2); stela(k, 8.6, land.y(8.6, 70.6), 70.6, -0.3, q, 2.4); campfire(k, land.at(17.4, 74.4)); for (const [x, z] of [[-12, 77.4], [4, 78], [15.6, 78]] as V2[]) boulder(k, land.at(x, z), 1.1, 1.2, { s: "mossRock" }); }
  else { tent(k, land.at(24.6, -72.6).map((v, i) => (i === 2 ? -v : v)) as V3, Math.PI, { kind: "army", tint: 0xc8bc94, tint2: 0x8a7a50 }); tent(k, [-25, -0.3, 73], Math.PI, { kind: "marquee", tint: 0xe8e0c8, tint2: 0x5a7a68 }); crates(k, [16.6, -0.2, 75], 0.4, 4); crates(k, [-12.6, -0.2, 74.6], 1.2, 5); k.prop("wooden_table_02", -6.6, -0.22, 73, 0.2); campfire(k, [18.6, -0.25, 69.6]); stela(k, 8.2, -0.3, 71.4, 0.5, q, 2.2); survey(k); }
  ivy(k, [15.28, 2.1, 60], [15.28, 2.1, 55], 1.8, { hang: true, thick: lost ? 1 : 0.4 }); if (lost) { for (const [x, z, w] of [[-16.98, 44, 8], [-15.28, 56, 6], [-13.58, 47, 5]] as const) { const y = x < -16 ? 0 : x < -15 ? 2 : 4; ivy(k, [x - 0.05, y, z], [x - 0.05, y, z + w], 1.95, { hang: true, thick: 0.9 }); } for (const [x, y, z] of [[-14.4, 4, 36.6], [14.2, 4, 40], [-11, 8, 60], [12.8, 6, 37.4], [16.1, 2, 62], [-9.4, 10, 43]] as const) { leafy(k, () => bush(k, [x, y, z], { r: 0.7, cell: "jungle" }), BUSH); fern(k, [x + 0.3, y, z + 1.1], 0.6); } palm(k, [-16.1, 2, 63], { h: 5, lean: 1.2 });
    for (const [x, w, y, z] of [[-14, 5, 0, 67], [5, 4, 0, 67], [12, 4.5, 0, 67], [-9, 5, 2, 65.3], [7, 6, 2, 65.3], [-11, 7, 4, 63.6], [3, 6, 4, 63.6], [-6, 8, 6, 61.9]] as const) { ivy(k, [x, y, z + 0.06], [x + w, y, z + 0.06], 1.95, { hang: true, thick: 1 }); if (y) leafy(k, () => bush(k, [x + w / 2, y, z + 0.9], { r: 0.6, cell: "jungle" }), BUSH); } }
  return { temple: t.doors, roof: t.gaps, doors: h.doors, top: h.gaps };
}

/** The platform they danced on, with the sun set in the top of it and a step up. */
function stage(k: Kit, q: Quarry) { altar(k, q, -11, 0, 17.6, 3.9, 1.14, 3.5); altar(k, q, -8.55, 0, 17.6, 0.72, 0.55, 1.8); seen(k, (g) => { const l = luck([-11, 1, 17.6], 41); stamp(g, shift(lying([-11, 1.146, 17.6 - 1.17]), 0, 0), SUN, { cell: 0.18, deep: 0.025, tint: q.dye.tint, s: "limewash" }); offerings(g, [-12.5, 1.145, 18.9], 0, 0.8, l, false); }); }
/** What the survey has got up to so far: a dig under the marquee, a table of finds, a level set up by the crates, and a number on everything. In the half's own coordinates. */
function survey(k: Kit) {
  seen(k, (g) => {
    const l = luck([0, 0, 73], 42), ground = (x: number, z: number) => land.y(x, z * (plan.side > 0 ? 1 : -1)); dig(g, ground, -25, 73.2, 3, 4, l, 0.1); finds(g, [-6.6, TABLE, 73], 0.2, l); theodolite(g, [14.2, ground(14.2, 73.2), 73.2], 0.2);
    for (const [x, z, y, t] of [[7.3, 71.0, 0.6, "14"], [-23.0, 70.6, -0.2, "3"], [16.4, 73.7, 0.3, "7"], [-5.2, 72.2, 0.4, "21"]] as const) tag(g, [x, ground(x, z) - 0.05, z], y + Math.PI, t);
    // under the canvas: things on the benches, buckets, sieves and somebody's boots
    basket(g, [-23.2, ground(-23.2, 76), 76], 0.24, 0.26, l); for (const [x, z] of [[-26.9, 75.9], [-26.4, 76.1], [23.2, 74.9]] as const) lathe(g, "zinc", [x, ground(x, z), z], [[0.11, 0], [0.15, 0.27], [0.155, 0.285], [0.14, 0.28], [0.1, 0.05], [0, 0.05]], { seg: 11, tint: (_u, j) => (j > 3 ? [0.35, 0.34, 0.33] : [1, 1, 1]) });
    ball(g, [-7.6, ground(-7.6, 73.6), 73.6], 0.13, l);
  });
}

/** Bark and timber come out nearly black under this sun, so they're lifted once everything's drawn, vines and all. */
function brighten(k: Kit) { for (const drawn of [k.batches, ...k.hung.map((h) => h.drawn.body)]) for (const [s, by] of [["bark", 2.1], ["wood", 1.9]] as const) { const c = drawn.get(s)?.col ?? []; for (let i = 0; i < c.length; i++) c[i]! *= by; } }

/** The middle, which nobody owns. */
function middle(k: Kit) {
  land.build(k); cenote(k); rings(k, RED); stump(k, GREEN, 14.9, 20.2, 5.2); stump(k, GREEN, 23.1, 28.5, 6.4); stump(k, RED, -20.2, -14.9, 4.2, 1.9); perch(k, C, -0.3, 23, [["x-", 0], ["z-", 0], ["z+", 0]], true); for (const s of [-1, 1]) takeoff(k, [s * 11.88, -1.5], [s * 11.88, 1.5], 4.41); takeoff(k, [31.5, -0.9], [31.5, 0.9], TREE);
  // the green stone itself, on its rock in the pool
  const [x, y, z] = POOL, J = paint("enamel", 0x2f9a78); ghost(k, () => stelaShape(k, x, y + 2.05, z, 1.2, { ...GREEN, wall: J, trim: paint("enamel", 0x6fd0a8) }, 3)); idol(k, x, y + 2.05, z, 1.2); k.lamp([x + 1.5, y + 3.4, z + 1.5], 0x9affd8, 9, 9);
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.box("mossRock", x + 7.9 - i * 0.7, y - 0.6, z + s * 3, 1.3, 1.6 - i * 0.42, 1.6, { tint: 0xc8ccb0, bevel: 0.1 });
  // the jungle
  const open = (u: number, v: number) => { const a = Math.abs(v); return Math.abs(u) > 31 + (a > 68 ? -8 : 0) && pond(u, v) > 20 && !(u > 26 && u < 40 && a < 6) && Math.hypot(u - A[0], a - A[2]) > 4 && Math.hypot(u - B[0], a - B[2]) > 4 && Math.abs(Math.abs(u) - 41) > 1.6; };
  for (const s of [-1, 1]) { for (const [a, b, h] of [[-46, 30, 18], [-38, 41, 20], [-47, 52, 19], [-37, 66, 17], [-48, 12, 17], [42, 40, 19], [38, 62, 18], [50, 20, 17]] as const) { const p = land.at(a, s * (b + (s > 0 ? 0 : 1.4))); leafy(k, () => jungleTree(k, p, { h, vines: "swing" }), JUNGLE); } for (const [a, b] of [[40.4, 16], [33, 70], [-34, 74], [12, 78.4], [-18, 78]] as V2[]) palm(k, land.at(a, s * b), { lean: 1.4 }); }
  scatter(k, land, [-51, 51], [-78, 78], 60, 5, (p, i) => (i % 3 ? leafy(k, () => bush(k, p, { r: k.rand(0.8, 1.4), cell: "jungle" }), BUSH) : boulder(k, p, k.rand(0.8, 1.3), k.rand(1, 1.5), { s: "mossRock" })), open); scatter(k, land, [-51, 51], [-79, 79], 260, 1.9, (p, i) => (i % 2 ? bigLeaf(k, p) : fern(k, p)), (u, v) => Math.abs(u) > 30 && pond(u, v) > 19); scatter(k, land, [-30, 30], [-79, 79], 150, 2.2, (p, i) => (i % 3 ? fern(k, p, k.rand(0.5, 0.9)) : leafy(k, () => bush(k, p, { r: k.rand(0.4, 0.7), cell: "jungle" }), BUSH)), (u, v) => (Math.abs(u) > 17.6 || Math.abs(v) > 69) && pond(u, v) > 19 && !(Math.abs(u) > 17 && Math.abs(u) < 28 && Math.abs(v) < 34) && Math.abs(u - ADIT) > 4.4);
  tufts(k, land, [-51, 51], [-79, 79], 3600, { size: 0.95, ok: (u, v) => (Math.abs(u) > 15.6 || Math.abs(v) > 68) && pond(u, v) > 18.5 }); for (const s of [-1, 1]) { reeds(k, land, [[43.6, s * 8], [45, s * 30], [43, s * 56]], 40, 0.5); for (const [a, b] of [[-15.8, 36], [28.8, 30], [-13, 14.6]] as V2[]) stones(k, land, a, s * b, 1.6, 7, "mossRock"); }
  for (let i = 0; i < 300; i++) { const a = k.rand(0, 6.283), t = k.rand(0, 1) ** 1.5, u = Math.cos(a) * (62 + t * 70), v = Math.sin(a) * (90 + t * 70); jungleTree(k, land.at(u, v), { h: k.rand(14, 21), far: true }); }
  for (let i = 0; i < 620; i++) { const s = i % 2 ? 1 : -1, far = 2 + 16 * k.rand() ** 1.6, p: V2 = i % 3 ? [s * (EDGE + far), k.rand(-96, 96)] : [k.rand(-66, 66), s * (END + far)]; bush(k, land.at(...p), { r: k.rand(1.5, 3), cell: k.rand() < 0.7 ? "jungle" : "broad", far: true, tint: k.pick([0xffffff, 0xd8f0b0, 0xb0d8a0]) }); }
  hemIn(k, [-EDGE, EDGE], [-END, END], 34, -12); k.clip(-EDGE, EDGE, 33, 34, -END, END);
}

function fights(s: Lookouts) {
  const far: Partial<Post> = { marksman: true }, field = (l: [number, number, number, number][], extra = {}) => { const g = (x: number, z: number): V3 => { const w = plan.side > 0 ? 1 : -1; return [x, land.y(x, z * w), z]; }; for (const [a, b, c, d] of l) plan.post(g(a, b), g(c, d), extra); };
  plan.guard(s.temple, far); plan.guard(s.doors, { every: 2 }); plan.guard(s.top);
  plan.row(4.4, {}, [8.2, 4.2, 8, 6.9], [-8.2, 4.2, -8, 6.9], [8.6, 12.2, 8.6, 10]); plan.row(0.06, {}, [-5.6, 23, -4.2, 22.4], [5.2, 25, 6.8, 24.4], [-11, 20.2, -8.2, 20.2], [0.2, 19, 1.6, 18.6]); plan.row(3.6, {}, [-20.8, 25.4, -18.5, 25], [-16, 25.4, -18.3, 25.2]); plan.row(0.06, {}, [-21.6, 25.6, -20, 25.6], [-15.2, 22.4, -16.8, 22.8]);
  plan.row(7.5, far, [B[0] + 1.6, B[2] + 1.4, B[0] - 1.8, B[2] - 1.6], [A[0] + 1.6, A[2] + 1.4, A[0] - 1.9, A[2] - 1.7]);
  field([[15.8, 25.6, 15.8, 22.4], [32, 32.6, 30, 31.2], [-34, 24.6, -30.6, 23.8], [-41, 17, -37, 18.4], [-31, 54, -28, 53.8], [38.4, 13, 41.8, 11.6], [22, 35, 25.4, 33.8], [-17.6, 16, -17.6, 14]]);
}
/** A lane from team 0's end to the other: two numbers are a spot on the ground, three are up or down from it. */
const there = (...l: (V2 | V3)[]): V3[] => { const w = (p: V2 | V3, s: number): V3 => (p.length === 2 ? land.at(p[0], p[1] * s) : [p[0], p[1], p[2] * s]); return [...l.map((p) => w(p, 1)), ...[...l].reverse().map((p) => w(p, -1))]; }, on = (x: number, z: number) => land.at(x, z);
const rim = (a: number, r = 9.6): V3 => [POOL[0] + Math.cos(a) * r, shelf(a), POOL[2] + Math.sin(a) * r], HOLE = 37, own = lit("tropical", 1.75, { exposure: 0.76 });
const greenstone: MapPlan = {
  ...own, sky: { ...own.sky, skyScale: 1.7 }, id: "greenstone", sound: { music: "dunes", bed: "souk" }, water: "calm",
  bounds: { min: [-EDGE, -10, -END], max: [EDGE, 22, END] }, wide: { cell: 0.5, roof: 12.6, reach: 1.5 },
  lanes: [
    there([0, 73], [0, 0, 66], [0, 2, 59.2], [0, TOP, 44.9], [0, TOP, 41.6], [0, 6, 33], [0, 0.06, 23], [2, 0.06, 15.4], [0, 0.05, 6]),
    there([12, 71], [19.4, 63], [19, 40], [16.4, 0, 33], [15.9, 0, 16], [16.4, 1.3, 9], [10.8, 4.4, 9], [9, 4.4, 5]),
    there([-13, 72], [-20, 64], [-20.4, 48], [-21.8, 34], [-32, 31], [POOL[0], 0.1, RIM + 2.4], [POOL[0], -1, 4]),
    there([-13, 72], [-20, 64], [-21, 50], [ADIT, 0.08, 47], [ADIT, DEEP, HOLE], [ADIT, DEEP, 20], [ADIT, DEEP, 9.4], rim(0.5)),
    there([0, 0, 66], [0, 7.9, 50.9], [6, 8, WAY], [11, 8, WAY + 0.5], [26.8, 7.5, A[2] + 0.6], [A[0] + 1.6, 7.5, A[2]], [B[0] - 0.6, 7.5, B[2] + 2.2], [B[0] + 1.6, 7.5, B[2]], [B[0], 7.5, B[2] - 2.2], [C[0] + 1.6, TREE, 1.6]),
    there([16, 71], [32, 64], [41, 50], [41, 30], [41, 12]),
    there([-16, 72], [-34, 60], [-42, 46], [-42, 24], [-49, 6]),
  ],
  spawns: plan.spawns([on(-13, 72), on(-4, 73.4), on(1.6, 75), on(6, 74), on(12, 71.6), on(-9.4, 70.4), on(20, 71.4), on(-19, 71)], [on(-14.6, -71), on(-3.4, -74), on(1.6, -75), on(6, -74), on(12, -71.6), on(-9.4, -70.4), on(19.4, -72.6), on(-19, -71)]),
  posts: plan.posts, menu: { pos: [-20, 11, -21], look: [2, 6, 40] },
  ambience: [{ cue: "fountain", at: [POOL[0], POOL[1], 0], radius: 22, gain: 0.45 }, { cue: "creak", at: [34, 8, 12], radius: 16, gain: 0.4 }, { cue: "creak", at: [34, 8, -12], radius: 16, gain: 0.4 }, { cue: "wind", at: [0, 14, 0], radius: 80, gain: 0.35 }],
  build: (k) => { plan.build(k, (kit) => fights(city(kit)), (kit) => { middle(kit); plan.post([31.8, TREE, 1.8], [31.9, TREE, -1.9]); for (const s of [-1, 1]) { plan.post(rim(s * 0.2), rim(s * 0.45)); plan.post([-47.8, 0.06, s * 5], [-48.2, 0.06, s * 2]); } }); brighten(k); },
};
export default greenstone;