import type { Kit, MapPlan, Opening } from "../kit";
import { duck as rubberDuck } from "../parts/bells";
import { on, paint, pole, prism, beam, unseen, type Dir, type V2, type V3 } from "../parts/forms";
import { blend, lathe, luck, near, pare, seen, turned } from "../parts/hand";
import { item, poster, signboard, tubeLight } from "../parts/inside";
import { dish } from "../parts/lamps";
import { MOODS } from "../parts/moods";
import { cone, mug } from "../parts/odds";
import { Plan } from "../parts/plan";
import { bus } from "../parts/vehicles";
import { landing, planks, rail, ramp, stairs, takeoff } from "../parts/ways";
import { barrels, crate, level, pallet, sandbags as bags } from "../parts/yard";
import { block, box, disc, line, rect, ring, say, shape, slabOn, top, wall, type Flat } from "./killhouse/draw";
import { bed, carton, desk, dustbin, hearth, kitchen, shelves, stand, wardrobe, washer } from "./killhouse/home";
import { curtains, face, frame, INK, note, PAPER, ply as wallOf, portrait, screen as screenOf, shots, STUD, view } from "./killhouse/ply";
import { defenders, firingBench, lockers, target, turningLathe, tyres, whiteboard, workbench } from "./killhouse/shop";
import { duck, falseFront, giftStall, pegs, scores } from "./killhouse/show";

/*
 * A training house of plywood rooms in a steel shed, with no ceilings, so anybody up high looks down into them. Bullets go through the walls.
 * One half is drawn and mirrored, so the range is on the same side of the shed for everybody.
 * From west to east: the street (a bus and a false front), the catwalk with a piece missing, the rooms, the tower with the duck on it, and the range from end to end.
 * The high way is catwalk, ply roof, tower, planks, range office.
 */
const plan = new Plan("mirror"), SIDE = 20, END = 31, WALL = 2.7, TOWER = 3, ROOF = 2.8, WALK = 4, OFFICE = 3.2, floor0 = level();
const ORANGE = 0xe8782c, BLUE = 0x3478b4, YELLOW = 0xf4c22a, WHITE = 0xf4f0e6, STEEL = 0x55656c;
const team = () => plan.by(ORANGE, BLUE);

const ply = (k: Kit, axis: "x" | "z", at: number, a: number, b: number, holes: Opening[] = [], back: 1 | -1 = 1, high = WALL, y = 0) => wallOf(k, axis, at, a, b, team(), holes, back, high, y);
const screen = (k: Kit, x: number, z: number, w = 1.8, high = 1.9, slot = false) => screenOf(k, x, z, team(), w, high, slot);
/** Nobody sees what a sandbag lies on. */
const sandbags = (k: Kit, line: V2[], rows: number) => pare(k, () => bags(k, floor0, line, rows), (_x, y) => y < -0.55);
/** Tape on the floor, a little scuffed at one end. */
const tape = (k: Kit, x0: number, x1: number, z0: number, z1: number, tint: number) => seen(k, (g) => box(g, "paint", [x0, x1, 0, 0.006, z0, z1], tint, "Y"));
function half(k: Kit) { shell(k); rooms(k); street(k); range(k); high(k); ready(k); fights(); }

// ---------------------------------------------------------------- the shed
const BAY = 6.2, EAVES = 9.6, RIDGE = 11.8;
function shell(k: Kit) {
  k.slab("concrete", -11, 10, -0.5, 0, 0, END, { bevel: 0, tint: 0xe4e4e0 }); k.slab("tarmac", -SIDE, -11, -0.5, 0, 0, END, { bevel: 0, tint: 0xf0f0f4 }); k.slab("concrete", 10, SIDE, -0.5, 0, 0, 20.4, { bevel: 0, tint: 0xffecd0 }); k.slab("concrete", 10, SIDE, -0.5, 0, 20.4, END, { bevel: 0, tint: 0xe4e4e0 });
  // block to shoulder height, sheet above, and a strip of open louvres for the light
  for (const s of [-1, 1]) { const x = s * (SIDE + 0.15); k.slab("whiteTile", x - 0.15, x + 0.15, -0.5, 2.4, 0, END, { bevel: 0, tint: 0xf4f4ec }); k.slab("paint", x - 0.17, x + 0.17, 2.4, 2.55, 0, END, { bevel: 0, tint: team() }); k.slab("corrugated", x - 0.1, x + 0.1, 2.55, 7.2, 0, END, { bevel: 0, tint: 0xe4ecec }); k.slab("corrugated", x - 0.1, x + 0.1, 8.9, EAVES, 0, END, { bevel: 0, tint: 0xe4ecec }); for (const y of [7.6, 8.05, 8.5]) k.box("paint", x, y, END / 2, 0.36, 0.03, END, { roll: s * 0.5, solid: false, bevel: 0, tint: 0xc8d0d0 });
    // the end wall stops where the side wall's sheets begin, 5 cm short, so the corner is closed with a strip
    seen(k, (g) => box(g, "corrugated", [Math.min(s * 19.99, s * 20.26), Math.max(s * 19.99, s * 20.26), 2.55, EAVES, END, END + 0.01], 0xe4ecec, "z")); }
  k.slab("whiteTile", -SIDE, SIDE, -0.5, 2.4, END, END + 0.3, { bevel: 0, tint: 0xf4f4ec }); k.slab("paint", -SIDE, SIDE, 2.4, 2.55, END - 0.02, END + 0.3, { bevel: 0, tint: team() }); k.slab("corrugated", -SIDE, SIDE, 2.55, RIDGE, END, END + 0.2, { bevel: 0, tint: 0xe4ecec });
  // the big door at the back
  k.slab("shutter", -2.4, 2.4, 0, 4, END - 0.06, END, { solid: false, bevel: 0, tint: 0xe4ecec }); for (const x of [-2.5, 2.5]) k.box("paint", x, 0, END - 0.08, 0.2, 4.1, 0.16, { tint: YELLOW, solid: false }); k.box("paint", 0, 4, END - 0.12, 5.2, 0.4, 0.24, { tint: YELLOW, solid: false });
  // frames: a post each side, a truss between, whose lower bar you can stand on
  for (const z of [BAY * 0.5, BAY * 1.5, BAY * 2.5, BAY * 3.5, BAY * 4.5]) {
    const t = paint("paint", STEEL); for (const s of [-1, 1]) { k.box("paint", s * (SIDE - 0.16), 0, z, 0.3, EAVES, 0.24, { tint: STEEL, bevel: 0 }); k.box("paint", s * (SIDE - 0.17), 0, z, 0.36, 1.1, 0.3, { tint: YELLOW, solid: false, bevel: 0.01 }); }
    k.box("paint", 0, 7.7, z, SIDE * 2, 0.16, 0.3, { tint: STEEL, bevel: 0 }); const top = (x: number) => EAVES - 0.1 + (RIDGE - EAVES) * (1 - Math.abs(x) / SIDE); for (const s of [-1, 1]) beam(k, t, [s * SIDE, top(SIDE), z], [0, top(0), z], 0.16, 0.2);
    for (let i = -6; i <= 6; i++) { const x = i * 3; pole(k, t, [x, 7.8, z], [x, top(x), z], 0.035, false, 6); if (i) beam(k, t, [x, 7.8, z], [x - Math.sign(i) * 3, top(x - Math.sign(i) * 3), z], 0.06); }
  }
  // the roof, with a long gap each side of the ridge for the sun
  for (const s of [-1, 1]) { const y = (x: number) => EAVES + (RIDGE - EAVES) * (1 - x / SIDE); for (const [a, b] of [[0, 3.2], [7, 12.4], [15.4, SIDE + 0.4]] as V2[]) prism(k, paint("corrugated", 0xe8f0f0), "z", 0, END + 0.3, [[s * a, y(a)], [s * b, y(b)], [s * b, y(b) + 0.12], [s * a, y(a) + 0.12]]); for (const [a, b] of [[3.2, 7], [12.4, 15.4]] as V2[]) for (let z = BAY / 2; z < END; z += BAY / 2) beam(k, paint("paint", STEEL), [s * a, y(a) + 0.06, z], [s * b, y(b) + 0.06, z], 0.06); }
  // big lamps under the trusses, and ducting
  for (const [x, z] of [[-15.5, 7], [-15.5, 18], [-6.5, 9.4], [3, 15.6], [6.5, 6], [15, 9], [15, 18], [-6, 26.6], [6, 26.6], [-15.6, 26.6], [15, 26.6]] as V2[]) { pole(k, paint("rubber", 0x333333), [x, 5.9, z], [x, 7.7, z], 0.012, false, 5); k.cyl("paint", x, 5.45, z, 0.46, 0.12, 0.42, 18, { solid: false, tint: team() }); unseen(k, () => k.cyl("lampWarm", x, 5.47, z, 0.24, 0.2, 0.05, 14, { solid: false })); dish(k, x, 5.41, z, 0.32); k.lamp([x, 4.9, z], 0xfff0dc, 46, 15); }
  // ducting: smooth spiral pipe in lengths, with a collar at each joint, straps up to the roof and grilles that blow down
  seen(k, (g) => {
    const X = -18.6, Y = 6.6, c = [0.62, 0.67, 0.69] as V3; for (let z = 0; z < END; z += 4) { const long = Math.min(4, END - z), l = luck([X, Y, z], 2), t = l(0.9, 1.08); lathe(g, "paint", [X, Y, z], [[0.45, 0], [0.45, 0.07], [0.42, 0.075], [0.42, long]], { seg: 20, pitch: Math.PI / 2, tint: (_, j) => (j < 2 ? [c[0] * 0.72, c[1] * 0.72, c[2] * 0.72] : [c[0] * t, c[1] * t, c[2] * t]) });
      if (long > 3) { for (const e of [-1, 1]) box(g, "paint", [X + e * 0.43 - 0.012, X + e * 0.43 + 0.012, Y, 8.7, z + 2 - 0.03, z + 2 + 0.03], 0x7a8488, "XxZz"); box(g, "paint", [X + 0.2, X + 0.62, Y - 0.62, Y - 0.2, z + 1.5, z + 2.1], 0x9aa6aa, "XyZz"); const f = wall("x+", X + 0.62, z + 1.8, Y - 0.6); rect(g, f, "paint", -0.26, 0.04, 0.26, 0.36, 0.002, 0x23282a); for (let i = 0; i < 6; i++) slabOn(g, f, "paint", -0.26, 0.05 + i * 0.052, 0.26, 0.075 + i * 0.052, 0, 0.02, 0xb0babd, "t"); } }
  });
  pole(k, paint("paint", 0xb83028), [19.4, 6.2, 0], [19.4, 6.2, END], 0.07);
}

// ---------------------------------------------------------------- the rooms
const door = (at: number, w = 1.45): Opening => ({ at, w, h: 2.2 }), peep = (at: number, w = 1.3): Opening => ({ at, w, h: 1.05, sill: 0.95 });
function rooms(k: Kit) {
  ply(k, "x", 19, -11, 10, [door(-7.5), door(1.8), door(7)], 1); ply(k, "x", 12, -11, 10, [door(-9), door(-1.5, 1.7), peep(2.2), door(8.2)], -1);
  ply(k, "z", -4, 12, 19, [door(17.2)], -1); ply(k, "z", 3.5, 12, 19, [door(14)], 1); ply(k, "z", -5.5, 3, 12, [door(9.6)], -1); ply(k, "z", 5.5, 3, 12, [door(5.4), peep(9.4)], 1);
  ply(k, "z", -11, 0, 19, [door(0, 1.6), door(6.6), peep(15.4)], -1); ply(k, "z", 10, 0, 19, [door(0, 1.6), door(10.4), door(16.6)], 1); ply(k, "x", 3, -11, -5.5, [door(-8.2)], 1); ply(k, "x", 3, 5.5, 10, [door(7.8)], 1);
  // the two covered rooms: a ply deck over each, for the high way
  for (const x of [-5.5, 5.5]) ply(k, "z", x, 0, 3, [door(0, 1.6)], x < 0 ? 1 : -1);
  for (const [a, b] of [[-11.1, -5.4], [5.4, 10.1]] as V2[]) { planks(k, a, b, ROOF + 0.06, 0, 3.1, "x", 0xf4dcb4); k.slab("paint", a, b, ROOF + 0.06, ROOF + 0.09, 2.96, 3.1, { solid: false, bevel: 0, tint: team() }); }
  // a home, more or less. Kitchen, bedroom, study at the front
  const S = Math.PI, W = -Math.PI / 2, E = Math.PI / 2, own = team(); kitchen(k, -9.4, 18.94, S, plan.by(0x7fa89a, 0xd8a860)); item(k, "cabinet", -4.15, 0, 13.6, W); k.prop("wooden_table_02", -7.6, 0, 15.2, 0.3); k.prop("plastic_monobloc_chair_01", -7.2, 0, 16, S); k.prop("plastic_monobloc_chair_01", -8.4, 0, 14.7, 0.9); washer(k, -10.6, 13.2, E);
  bed(k, -2.6, 18.94, S, plan.by(0xc8644a, 0x4a86a8)); wardrobe(k, 3.42, 17.6, W, plan.by(0x7a9ab0, 0xc89070)); k.box("carpet", 0, 0, 15.2, 2.6, 0.015, 1.8, { solid: false, tint: plan.by(0xe0a070, 0x80a8c8) }); stand(k, -3.4, 0, 12.75, 0.12, (q) => block(q, "wood", [-0.28, 0.28, 0, 0.5, -0.32, 0.32]), (g, l) => { carton(g, 0, 0, 0, 0.58, 0.5, 0.64, l, "MY STUFF"); carton(g, 0.04, 0.5, 0.02, 0.42, 0.26, 0.4, l, "HIS STUFF"); });
  desk(k, 5.4, 0, 18.94, S, "duck"); item(k, "bookcase", 9.85, 0, 13.6, W); crate(k, [4.3, 0, 12.8], 0.9, 0.1);
  // the lounge under the tower, a store and a workshop beside it
  k.prop("sofa_02", -3.9, 0, 5.4, E); k.prop("sofa_02", 2.6, 0, 11.2, S); k.box("carpet", -1.6, 0, 7.6, 3.6, 0.015, 2.6, { solid: false, tint: plan.by(0xd89058, 0x6898c0) }); k.prop("wooden_table_02", -2, 0.01, 7.4, 1.4); k.prop("Lantern_01", -2, 0.8, 7.4); hearth(k, -3.6, 11.9, S); k.prop("potted_plant_02", 4.9, 0, 11.4, 1, 1.6);
  shelves(k, -7.25, 11.94, S, "food"); barrels(k, [-10, 0, 4.2], 3); pallet(k, [-6.6, 0, 4.4], 0.1, { n: 2, load: "boxes" }); crate(k, [-10.2, 0, 10.6], 0.95, 0.2);
  workbench(k, 9.94, 7.4, W, own); item(k, "toolcart", 6.3, 0, 11.85, S); crate(k, [6.1, 0, 7.4], 0.95, -0.1); k.prop("metal_tool_chest", 9.6, 0, 4, W);
  lockers(k, -10.9, 1.9, E, 0, own); item(k, "crates", 9.85, 0, 2.1, W);
  walls(k);
  // numbers taped down so nobody argues about which room it was
  for (const [x, z] of [[-7.5, 20.2], [1.8, 20.2], [7, 20.2]] as V2[]) { tape(k, x - 0.9, x + 0.9, z - 0.06, z + 0.06, team()); for (const e of [-1, 1]) tape(k, x + e * 0.9 - 0.06, x + e * 0.9 + 0.06, z - 1, z + 0.06, team()); }
  // offcuts leaning on the wall, sheets still to go up
  seen(k, (g) => { for (let i = 0; i < 4; i++) { const w = 1.22 - i * 0.13, h = 2.4 - i * 0.28, q = turned([-1 - i * 0.16, 0, 19.52 + i * 0.045], 0, -0.13).put, F: Flat = { right: [1, 0, 0], n: [0, 0, 1], P: (a, b, o = 0) => q([a, b, o]) }; for (let j = 0; j < 3; j++) rect(g, F, "woodLight", -w / 2 + (j * w) / 3, 0, -w / 2 + ((j + 1) * w) / 3, h, 0, [0xfff0d0, 0xf0d8ac, 0xfff4dc, 0xf4dcb4][(i + j) % 4]!); slabOn(g, F, "woodLight", -w / 2, 0, w / 2, h, -0.019, 0.019, 0xc89a62, "lrt", false); if (i === 3) { say(g, F, "THIS WAY UP", 0, 0.5, 0.09, INK, 0.003); line(g, F, [0, 0.95], [0, 0.65], 0.03, 0.003, INK); for (const e of [-1, 1]) line(g, F, [0, 0.64], [e * 0.09, 0.76], 0.03, 0.003, INK); } } });
  for (let i = 0; i < 7; i++) { block(k, "woodLight", [8.39, 9.61, i * 0.06, i * 0.06 + 0.055, 20.2, 21.8]); } seen(k, (g) => { for (let i = 0; i < 7; i++) { const l = luck([9, i, 21], 3), e = l(-0.02, 0.02); for (const [y, h] of [[0, i === 6 ? 0.055 : 0.059]]) box(g, "woodLight", [8.39 + e, 9.61 + e, i * 0.06 + y!, i * 0.06 + h!, 20.2 - e, 21.8 - e], near(l, 0xf4dcb0, 0.09), i === 6 ? "XxYZz" : "XxZz"); } const T = top(0.415, 9, 21); say(g, T, "NOT A TABLE", 0, 0.3, 0.12, INK, 0.003); mug(g, [9.3, 0.415, 21.4], luck([9, 0, 21], 5)); line(g, T, [-0.6, -0.1], [0.6, -0.14], 0.006, 0.002, 0x5a6a8a); });
  workbench(k, -5, 19.17, 0, own); k.prop("tool_cart", -10, 0, 20.4, 0.4);
}
/** What people have hung on the ply, drawn on it, and shot through it. */
function walls(k: Kit) {
  const own = team(), other = plan.by(BLUE, ORANGE);
  seen(k, (g) => {
    const on = (side: Dir, at: number, u: number, y: number) => face(side, at, u, y), L = (u: number, y: number) => luck([u, y, 3], 13);
    // kitchen: a painted view over nothing, and a list
    { const f = on("z+", 12, -6.4, 1.62); view(g, f, 1.1, 0.95, L(1, 1), "day"); curtains(g, f, 1.1, 0.95, plan.by(0xe0a030, 0xd86a50)); note(g, on("z+", 12, -5.0, 1.55), 0, 0, 0.24, 0.32, L(1, 2), ["MILK", "BBS", "DUCK"]); clock(g, on("x-", 3.5, 15.5, 2.05), own); }
    // bedroom and study: the family, the sea at night
    { const f = on("x+", -4, 15, 1.62); view(g, f, 1.0, 0.95, L(2, 1), "night"); curtains(g, f, 1.0, 0.95, plan.by(0x7a5a9a, 0x3a6a8a)); portrait(g, on("z-", 19, 0.1, 1.75), 0.42, 0.52, L(2, 2), "mum", 0xb8863c); portrait(g, on("z-", 19, 0.72, 1.62), 0.32, 0.38, L(2, 3), "dog", 0x4a3a30); portrait(g, on("z+", 12, 1.0, 1.7), 0.5, 0.6, L(2, 4), "duck", 0xb8863c); }
    { const f = on("z+", 12, 5.6, 1.7); rect(g, f, "paint", -0.36, -0.26, 0.36, 0.26, 0.003, PAPER); frame(g, f, 0.72, 0.52, 0.04, 0.022, 0x3a322a); say(g, f, "STOOD STILL", 0, 0.12, 0.07, INK, 0.005); say(g, f, "WITH HONOURS", 0, -0.02, 0.042, INK, 0.005); disc(g, f, 0.2, -0.16, 0.05, 0.005, 0xc83028, 12); view(g, on("x-", 10, 15.1, 1.62), 0.95, 0.9, L(3, 1), "sea"); }
    // lounge: a telly that's only paint, aerial and all, and more of the family
    { const f = on("x+", -5.5, 7.3, 1.35); slabOn(g, f, "paint", -0.62, -0.4, 0.62, 0.44, 0, 0.025, 0x6a4630, "lrtb"); rect(g, f, "paint", -0.55, -0.33, 0.33, 0.37, 0.027, 0x223038); shape(g, f, "paint", [[-0.5, -0.24], [-0.44, -0.28], [0.22, -0.28], [0.28, -0.24], [0.28, 0.27], [0.22, 0.32], [-0.44, 0.32], [-0.5, 0.27]], 0.029, 0x8cc8d8); disc(g, f, -0.14, -0.06, 0.17, 0.031, 0xf4c42c, 14, 0.12); disc(g, f, 0.02, 0.11, 0.1, 0.0325, 0xf4c42c, 12); shape(g, f, "paint", [[0.1, 0.15], [0.1, 0.07], [0.2, 0.1]], 0.034, 0xe8702c); disc(g, f, 0.045, 0.135, 0.016, 0.034, INK, 6); say(g, f, "THE NEWS", -0.11, -0.22, 0.06, PAPER, 0.031); for (const y of [0.24, 0.08]) { disc(g, f, 0.47, y, 0.05, 0.028, 0xc8b89a, 10); line(g, f, [0.47, y], [0.49, y + 0.04], 0.012, 0.03, INK); } for (let i = 0; i < 4; i++) line(g, f, [0.4, -0.1 - i * 0.05], [0.55, -0.1 - i * 0.05], 0.012, 0.028, 0x3a2a20); for (const e of [-1, 1]) line(g, f, [e * 0.03, 0.44], [e * 0.3, 0.82], 0.014, 0.004, INK); }
    { const f = on("x-", 5.5, 7.7, 1.72); portrait(g, f, 0.62, 0.74, L(4, 1), "duck", 0xc89a40); portrait(g, on("x-", 5.5, 8.35, 1.5), 0.3, 0.36, L(4, 2), "mum", 0x4a3a30); say(g, on("x-", 5.5, 7.7, 1.2), "GRANDAD", 0, 0, 0.06, INK, 0.003); }
    // the store and the shop, in stencil and on scraps
    say(g, on("x-", 10, 5.6, 2.3), "MEASURE ONCE", 0, 0, 0.1, INK, 0.003); say(g, on("x-", 10, 5.6, 2.12), "SHOOT TWICE", 0, 0, 0.1, own, 0.003); say(g, on("x+", -11, 9, 1.9), "STORE", 0, 0, 0.26, own, 0.003); note(g, on("x+", -11, 8.5, 1.35), 0, 0, 0.3, 0.22, L(5, 1), ["WHO TOOK", "THE PEAS"]);
    // the covered rooms, and what greets you at each front door
    note(g, on("z-", 3, -9.6, 1.6), 0, 0, 0.26, 0.34, L(6, 1), ["LOST", "ONE DUCK", "BIG"]); say(g, on("x-", 10, 1.9, 2.25), "MIND YOUR HEADS", 0, 0, 0.09, INK, 0.003); for (const [u, t] of [[-6.37, "1"], [3.1, "2"], [8.3, "3"]] as [number, string][]) { const f = wall("z+", 19.127, u, 1.75); slabOn(g, f, "paint", -0.16, -0.18, 0.16, 0.18, 0, 0.018, own, "lrtb"); say(g, f, t, 0, 0, 0.22, PAPER, 0.02); }
    // arrows that disagree
    { const f = on("x+", 10, 13.4, 1.8); for (const [y, s, t, c] of [[0.16, 1, "OUT", own], [-0.16, -1, "ALSO OUT", other]] as [number, number, string, number][]) { shape(g, f, "paint", s > 0 ? [[-0.42, y - 0.12], [0.34, y - 0.12], [0.5, y], [0.34, y + 0.12], [-0.42, y + 0.12]] : [[-0.34, y - 0.12], [0.42, y - 0.12], [0.42, y + 0.12], [-0.34, y + 0.12], [-0.5, y]], 0.1, c); say(g, f, t, 0, y, 0.11, PAPER, 0.103); } }
  });
  for (const [side, at, u, y, n] of [["z+", 12, -9.2, 2.45, 4], ["z-", 19, -5.2, 1.5, 6], ["x+", -4, 13.2, 1.5, 5], ["x-", 3.5, 17.0, 2.35, 4], ["z-", 19, 8.6, 1.45, 7], ["x+", -5.5, 4.4, 1.7, 6], ["x-", 5.5, 11.1, 1.6, 5], ["x+", -11, 4.6, 1.5, 7], ["x-", 10, 12.6, 1.5, 8], ["z-", 3, 9.2, 1.6, 5], ["x-", 10, 18.3, 1.6, 5]] as [Dir, number, number, number, number][]) shots(k, side, at, u, y, n);
}
/** A clock, stopped by a BB. */
function clock(g: Kit, f: Flat, tint: number) { lathe(g, "paint", f.P(0, 0, 0), [[0.17, 0], [0.17, 0.035], [0.145, 0.04]], { seg: 18, yaw: Math.atan2(f.n[0], f.n[2]), pitch: Math.PI / 2, tint }); disc(g, f, 0, 0, 0.15, 0.02, PAPER, 18); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.2832, r = i % 3 ? 0.125 : 0.112; line(g, f, [Math.sin(a) * r, Math.cos(a) * r], [Math.sin(a) * 0.138, Math.cos(a) * 0.138], i % 3 ? 0.006 : 0.012, 0.022, INK); } line(g, f, [0, 0], [-0.05, 0.055], 0.012, 0.024, INK); line(g, f, [0, 0], [0.085, 0.05], 0.008, 0.025, INK); disc(g, f, 0.03, -0.05, 0.012, 0.027, INK, 6); }

// ---------------------------------------------------------------- the street
function street(k: Kit) {
  // a false front: paint one side, props the other, and a floor behind the upstairs window
  const z = 11; falseFront(k, z, ROOF, plan.by(0xe8a47c, 0x8cbcd4), team());
  landing(k, -19.9, -15, ROOF, z + 0.06, 13.8, { kind: "wood", legs: 0, rails: [] }); rail(k, [-18.05, ROOF, 13.75], [-15, ROOF, 13.75], "wood"); takeoff(k, [-15.1, 11.8], [-15.1, 13.4], ROOF); ramp(k, [-18.75, 0, 18.8], [-18.75, ROOF, 13.83], 1.3, { rails: "wood" }); for (const x of [-15.1, -16.7]) beam(k, paint("wood", STUD), [x, 5.2, z + 0.1], [x, ROOF, z + 2.3], 0.09);
  // roadside things
  k.slab("concrete", -20, -18.5, -0.02, 0.05, 1, 10.9, { solid: false, bevel: 0, tint: 0xf0ece4 }); for (let y = 1.5; y < 21; y += 3) k.box("paint", -14, -0.004, y, 0.12, 0.02, 1.5, { solid: false, bevel: 0, tint: WHITE }); dustbin(k, -19.45, 0.05, 9.75, 0.7); k.prop("trashbag", -19.35, 0.05, 9.05, 1); k.prop("covered_car", -16.4, 0, 18.4, 0); k.prop("concrete_road_barrier", -16.8, 0, 7.4, 0.1); k.prop("concrete_road_barrier", -15.2, 0, 7.3, -0.05); k.prop("WetFloorSign_01", -14.4, 0, 9.4, 0.6); barrels(k, [-12, 0, 16.6], 3); tyres(k, -11.72, 0, 9.6, 4);
  k.prop("concrete_road_barrier", -14.6, 0, 15.6, 0.1); crate(k, [-16.6, 0, 13.2], 1, 0.2); crate(k, [-19.2, 0.05, 3.6], 1, 0.15);
}

// ---------------------------------------------------------------- the range
function range(k: Kit) {
  // the firing line: benches with a board between each, and a way through at both ends
  for (let i = 0; i < 4; i++) firingBench(k, 12.9 + i * 1.75, 19, team(), i);
  for (let i = 0; i < 5; i++) { const x = 12.02 + i * 1.75; block(k, "woodLight", [x - 0.035, x + 0.035, 0, 2.1, 18.5, 19.9], 0xffeed0); seen(k, (g) => { const l = luck([x, 0, 19.2], 4), t = near(l, 0xfff0d0, 0.05); for (let j = 0; j < 4; j++) box(g, "woodLight", [x - 0.036, x + 0.036, 0.04, 2.1, 18.5 + j * 0.35, 18.85 + j * 0.35], t, "Xx"); box(g, "paint", [x - 0.045, x + 0.045, 2.08, 2.12, 18.48, 19.92], team(), "XxYyZz"); for (const q of [18.48, 19.89]) box(g, "paint", [x - 0.045, x + 0.045, 0, 2.08, q, q + 0.03], team(), "XxZz"); if (i < 4) say(g, wall("x+", x + 0.037, 19.55, 1.6), ["BREATHE", "SQUINT", "HUM", "NO DUCKS"][i]!, 0, 0, 0.1, INK, 0.002, l); }); }
  tape(k, 11.8, 19.6, 20.3, 20.42, 0xd03028);
  // lanes, and targets on wires
  for (let i = 0; i < 5; i++) { const x = 12.02 + i * 1.75; for (const [a, b] of [[2, 18]] as V2[]) k.slab("paint", x - 0.04, x + 0.04, -0.02, 0.016, a, b, { solid: false, bevel: 0, tint: WHITE }); } for (const z of [6, 13]) { k.box("paint", 15.5, 5.2, z, 8, 0.1, 0.1, { solid: false, tint: STEEL }); for (const x of [11.8, 19.2]) pole(k, paint("paint", STEEL), [x, 5.25, z], [x, 7.7, z], 0.02, false, 5); }
  [[12.9, 13], [16.4, 13], [18.15, 6], [14.65, 6]].forEach(([x, z], i) => target(k, x!, 1.75, z!, i));
  screen(k, 13.4, 10.2, 1.9, 1.25); screen(k, 18.2, 14.6, 1.7, 1.9, true); screen(k, 17.6, 8.2, 1.9, 1.25); sandbags(k, [[10.7, 14], [12.3, 14]], 5); sandbags(k, [[14.4, 4.6], [16.6, 4.6]], 5); pallet(k, [19, 0, 11], 0.1, { n: 3 }); tyres(k, 11.05, 0, 6.6, 3, true);
}

// ---------------------------------------------------------------- up above
function high(k: Kit) {
  // the catwalk: up at either end, and a bay missing over the middle
  const [, , hz] = stairs(k, -12.6, 0, 20.4, "z-", 1.2, WALK, { kind: "iron", rails: [1, -1] }); landing(k, -13.25, -11.95, WALK, 1.45, hz, {}); rail(k, [-13.21, WALK, 1.5], [-13.21, WALK, 11.4], "iron"); rail(k, [-13.21, WALK, 13.6], [-13.21, WALK, hz], "iron");
  rail(k, [-11.99, WALK, 3.2], [-11.99, WALK, hz], "iron"); for (const z of [2.6, 8, 13.6]) for (const x of [-13.1, -12.1]) k.box("paint", x, 0, z, 0.1, WALK - 0.2, 0.1, { tint: STEEL, bevel: 0 }); takeoff(k, [-13.15, 1.55], [-12.05, 1.55], WALK); takeoff(k, [-13.15, 11.6], [-13.15, 13.4], WALK); for (const [z, w] of [[5, 1.1], [9.6, 1.1]] as V2[]) k.slab("paint", -13.28, -13.2, WALK, WALK + 1, z - w / 2, z + w / 2, { tint: team(), bevel: 0 });
  // up to the tower from the lounge
  stairs(k, 2.1, 0, 7.3, "z-", 1.3, TOWER, { kind: "open", hideStringerEnd: true, rails: [1, -1], rail: "wood" });
  for (const [a, b] of [[-3, -1.4], [0.2, 1.4], [2.8, 3]] as V2[]) ply(k, "x", 2.96, a, b, [], -1, 0.95, TOWER); takeoff(k, [-2.9, 0.7], [-2.9, 2.6], TOWER);
  takeoff(k, [-5.5, 0.4], [-5.5, 2.7], ROOF + 0.06); ramp(k, [3, TOWER, 2], [5.45, ROOF + 0.06, 2], 1.1, { rails: false, cleats: false }); ramp(k, [10, ROOF + 0.06, 1.2], [11.05, OFFICE, 1.2], 1.4, { rails: false, cleats: false });
}
function middle(k: Kit) {
  // the tower, and what everybody's really here for
  planks(k, -3, 3, TOWER, -3, 3, "x", 0xf4dcb4); for (const x of [-2.85, 0, 2.85]) for (const z of [-2.85, 2.85]) k.box("wood", x, 0, z, 0.18, TOWER - 0.1, 0.18, { tint: STUD }); for (const s of [-1, 1]) for (const x of [-1, 1]) beam(k, paint("wood", STUD), [x * 2.85, 1.6, s * 2.85], [x * 1.4, TOWER - 0.15, s * 2.85], 0.1); giftStall(k, -2.3, 0.3, 1.05, 0.9); crate(k, [1.1, 0, 0.1], 0.9, 0.3); 
  for (const x of [-8.2, 7.8]) tubeLight(k, x, ROOF - 0.12, 0, 1.6, "x", 0xfff0d8, 16); duck(k, TOWER);
  // the sun comes in by these. Nobody goes out by them
  for (const s of [-1, 1]) { k.clip(Math.min(s * 3, s * 7.2), Math.max(s * 3, s * 7.2), 11.05, 12.2, -END, END); k.clip(Math.min(s * 12.2, s * 15.6), Math.max(s * 12.2, s * 15.6), 9.95, 11.2, -END, END); k.clip(Math.min(s * SIDE, s * (SIDE + 0.5)), Math.max(s * SIDE, s * (SIDE + 0.5)), 7, 9.1, -END, END); }
  office(k); bus(k, [-16.3, 0, 0], 0, { tint: 0xf0ece0, shut: false }); busEnds(k); unseen(k, () => k.slab("panel", -17.54, -15.06, 2.8, 3, -5.2, 5.2, { bevel: 0 }));
  for (const x of [13, 18.2]) sandbags(k, [[x - 1.1, 0], [x + 1.1, 0]], 6);
  // words are drawn here, or one side would read them backwards
  for (const s of [-1, 1] as const) {
    const own = paint("paint", s > 0 ? ORANGE : BLUE), out: Dir = s > 0 ? "z+" : "z-", inn: Dir = s > 0 ? "z-" : "z+", from = { k, side: inn, at: s * END }, wall = { k, side: inn, at: s * 11 - s * 0.075 };
    signboard({ k, side: out, at: s * 22.1 }, "PLEASE SHOOT THE DUCK", -8.4, 3.1, 0.42, { board: own }); signboard({ k, side: out, at: s * 22.1 }, "RANGE", 14.8, 2.75, 0.4, { board: own }); signboard({ k, side: out, at: s * 22.1 }, "STREET", -14, 2.75, 0.4, { board: own }); signboard({ k, side: out, at: s * 22.1 }, "HOME", -3, 2.75, 0.4, { board: own });
    signboard(from, s > 0 ? "ORANGE TEAM" : "THE OTHER TEAM", 0, 5, 0.8, { board: own }); signboard(wall, s > 0 ? "CORNER SHOP" : "SHOP CORNER", -17.2, 2.72, 0.3, { board: own }); signboard({ k, side: out, at: s * 19.127 }, "WIPE YOUR FEET", 4.4, 2.2, 0.2, { board: paint("wood", 0xa87848) });
  }
}
/** A face for the bus, and a back to it: grille, lamps, plates. The floor inside comes out level with both, so they need a panel over them. */
function busEnds(k: Kit) {
  seen(k, (g) => { for (const s of ["z+", "z-"] as const) {
    const nose = s === "z+", f = wall(s, nose ? 5.222 : -5.222, -16.3, 0), team = nose ? ORANGE : BLUE, l = luck([-16.3, 0, nose ? 5 : -5], 9); rect(g, f, "paint", -1.25, 0.54, 1.25, 1.42, 0, 0xf0ece0); rect(g, f, "paint", -1.25, 1.2, 1.25, 1.3, 0.002, team); line(g, f, [-1.25, 0.62], [1.25, 0.62], 0.01, 0.002, 0x6a6458);
    for (const e of [-1, 1]) { const X = e * 0.95; if (nose) { slabOn(g, f, "paint", X - 0.2, 0.74, X + 0.2, 1.08, 0, 0.02, 0x9aa2a6, "lrtb"); for (const [q, r, t] of [[X - e * 0.07, 0.105, 0xf8f4dc], [X + e * 0.13, 0.05, 0xf0962c]] as V3[]) { lathe(g, "paint", f.P(q, 0.91, 0.02), [[r, 0], [r, 0.025], [r * 0.86, 0.03]], { seg: 14, pitch: Math.PI / 2, tint: 0xb8c2c6 }); disc(g, f, q, 0.91, r * 0.86, 0.045, t, 14); } } else { slabOn(g, f, "paint", X - 0.1, 0.72, X + 0.1, 1.14, 0, 0.03, 0x2a2c30, "lrtb"); for (const [y, t] of [[0.75, 0xf0ece0], [0.88, 0xf0962c], [1.01, 0xc02820]] as V2[]) rect(g, f, "paint", X - 0.08, y, X + 0.08, y + 0.11, 0.032, t); } }
    slabOn(g, f, "paint", -0.56, 0.72, 0.56, 1.1, 0, 0.018, 0x2a2e32, "lrtb"); for (let i = 0; i < 7; i++) slabOn(g, f, "paint", -0.52, 0.745 + i * 0.05, 0.52, 0.765 + i * 0.05, 0.018, 0.02, nose ? 0xb0b8bc : 0x5a6266, "t"); slabOn(g, f, "paint", -0.27, 0.57, 0.27, 0.69, 0.002, 0.014, nose ? PAPER : YELLOW, "lrtb"); say(g, f, nose ? "DUCK 1" : "1 DUCK", 0, 0.63, 0.075, INK, 0.018); say(g, f, nose ? "PLYWOOD COACHES" : "HOW AM I PARKING", 0, 1.25, 0.06, PAPER, 0.004, l);
  } });
}
/** The range office: windows up and down the lanes, a roof to stand on, and thin walls. */
function office(k: Kit) {
  const x0 = 11, x1 = 14.4, z = 2.4, Y = OFFICE, m = paint("panel", 0xf0f4f4); landing(k, x0, x1, Y, -z, z, { kind: "steel", legs: 0, tint: STEEL });
  for (const s of [-1, 1]) { k.wall("paint", "x", s * (z - 0.05), x0, x1, Y, Y + 2.4, 0.1, [{ at: 12.7, w: 1.8, h: 1.05, sill: 0.95 }], { tint: 0xdce4e0 }); on({ k, side: s > 0 ? "z+" : "z-", at: s * z }, "paint", 12.7, Y + 0.85, 0.05, 2.1, 0.1, 0.16, { tint: YELLOW }); }
  k.wall("paint", "z", x1 - 0.05, -z, z, Y, Y + 2.4, 0.1, [{ at: 0, w: 1.6, h: 1.05, sill: 0.95 }], { tint: 0xdce4e0 }); k.wall("paint", "z", x0 + 0.05, -z, z, Y, Y + 2.4, 0.1, [{ at: -1.2, w: 1.3, h: 2.15 }, { at: 1.2, w: 1.3, h: 2.15 }], { tint: 0xdce4e0 }); k.slab(m.surf, x0 - 0.15, x1 + 0.15, Y + 2.4, Y + 2.55, -z - 0.15, z + 0.15, { bevel: 0, tint: 0xc8d4d4 }); for (const s of [-1, 1]) rail(k, [x0, Y + 2.55, s * z], [x1, Y + 2.55, s * z], "iron", YELLOW);
  desk(k, 14.28, Y, 1.5, -Math.PI / 2, "words"); k.prop("boombox", 12.1, Y + 0.02, 2.05, 2.8);
  seen(k, (g) => {
    const trim = (f: Flat, w: number, y0: number, h: number, tint: number) => { const F: Flat = { ...f, P: (a, b, o = 0) => f.P(a, b + y0 + h / 2, o) }; frame(g, F, w, h, 0.09, 0.025, tint); };
    // frames in and out, and a rubber sill
    for (const s of [1, -1] as const) { trim(wall(s > 0 ? "z-" : "z+", s * (z - 0.1), 12.7, Y), 1.8, 0.95, 1.05, 0x55707a); trim(wall(s > 0 ? "z+" : "z-", s * z, 12.7, Y), 1.8, 0.95, 1.05, YELLOW); } trim(wall("x-", x1 - 0.1, 0, Y), 1.6, 0.95, 1.05, 0x55707a); trim(wall("x+", x1, 0, Y), 1.6, 0.95, 1.05, YELLOW); for (const u of [-1.2, 1.2]) for (const [d, at] of [["x+", x0 + 0.1], ["x-", x0]] as [Dir, number][]) { const f = wall(d, at, u, Y); for (const e of [-1, 1]) slabOn(g, f, "paint", e * 0.695 - 0.045, 0, e * 0.695 + 0.045, 2.24, 0, 0.025, 0x55707a, "lr"); slabOn(g, f, "paint", -0.65, 2.15, 0.65, 2.24, 0, 0.025, 0x55707a, "b"); }
    // between the doors: a board of notes, a clock, and pegs. Corners get a kettle and a fire bucket
    const f = wall("x+", x0 + 0.1, 0, Y + 1.5), l = luck([x0, Y, 0], 7); rect(g, f, "paint", -0.42, -0.38, 0.42, 0.38, 0.004, 0xb8844c); frame(g, f, 0.84, 0.76, 0.035, 0.02, 0x6a4a30); note(g, { ...f, P: (a, b, o = 0) => f.P(a, b, o + 0.004) }, -0.22, 0.14, 0.3, 0.36, l, ["RULES", "1 TEA", "2 NO"]); note(g, { ...f, P: (a, b, o = 0) => f.P(a, b, o + 0.004) }, 0.18, 0.2, 0.3, 0.24, l, ["SHUT THE", "DOOR"], 0xf4d860); note(g, { ...f, P: (a, b, o = 0) => f.P(a, b, o + 0.004) }, 0.12, -0.18, 0.4, 0.26, l, ["DUCK 13", "US 4"], 0xa8d0dc); clock(g, wall("x-", x1 - 0.1, -1.3, Y + 1.75), YELLOW); pegs(g, "z+", -z + 0.1, 11.45, 2, BLUE);
    const M = top(Y + 0.012, 11.8, 0); rect(g, M, "paint", -0.32, -0.55, 0.32, 0.55, 0, 0x4a4038); say(g, { ...M, right: [0, 0, -1], P: (a, b, o = 0) => [11.8 - b, Y + 0.012 + o, -a] }, "NOT YOU", 0, 0, 0.17, 0xc8a878, 0.002); lathe(g, "paint", [14.05, Y + 0.02, -2.05], [[0.1, 0], [0.145, 0.27], [0.15, 0.28], [0.13, 0.27], [0, 0.22]], { seg: 12, tint: (_, j) => (j > 2 ? [0.7, 0.55, 0.32] : [0.6, 0.03, 0.02]) });
  }); tubeLight(k, 12.7, Y + 2.4, 0, 1.4, "z", 0xfff0d8, 14); signboard({ k, side: "x+", at: x1 }, "TOP MARKS", 0, Y + 0.25, 0.28, { board: paint("paint", YELLOW), ink: 0x333333 });
}

// ---------------------------------------------------------------- where people get ready
function ready(k: Kit) {
  k.wall("whiteTile", "x", 22, -SIDE, SIDE, -0.1, 2.4, 0.2, [{ at: -14, w: 3, h: 2.4, sill: 0.1 }, { at: -3, w: 2, h: 2.4, sill: 0.1 }, { at: 14.8, w: 3.4, h: 2.4, sill: 0.1 }], { tint: 0xf4f4ec, draw: { max: [0, 0.018, 0] } }); k.slab("corrugated", -SIDE, SIDE, 2.4, 4.4, 21.92, 22.08, { bevel: 0, tint: 0xe4ecec }); k.slab("paint", -SIDE, SIDE, 4.4, 4.55, 21.85, 22.15, { tint: team() });
  for (const [x, w] of [[-14, 1.5], [-3, 1], [14.8, 1.7]] as V2[]) for (const e of [-1, 1]) for (const g of [-1, 1]) k.box("paint", x + e * (w + 0.05), 0, 22 + g * 0.11, 0.14, 2.45, 0.06, { solid: false, tint: YELLOW });
  // lockers, a table to load at, tea
  const S = Math.PI, own = team(); [-12, -10.3, -8.6, 7, 8.7].forEach((x, i) => lockers(k, x, 30.99, S, i, own)); lockers(k, 1.4, 22.11, 0, 5, own); lockers(k, 3.1, 22.11, 0, 6, own); shelves(k, -19.99, 26, Math.PI / 2, "stores"); shelves(k, -19.99, 28, Math.PI / 2, "stores", [[-0.8, -0.1], [0.3, 0.8]]); workbench(k, 6.6, 22.11, 0, own); turningLathe(k, -17, 30.95, S, plan.by(0x5f8a70, 0x5a7a9a));
  for (const [x, z] of [[-9.4, 28.6], [7.6, 28.6]] as V2[]) k.prop("painted_wooden_bench", x, 0, z, 0); k.prop("CoffeeCart_01", -6.4, 0, 22.8, 0); k.prop("metal_office_desk", 0.4, 0, 28.2, 0.05); k.prop("old_military_crate", 12, 0, 30.2, 0.1); k.prop("hand_truck", 4.8, 0, 30.4, 2.6); barrels(k, [18.8, 0, 29.6], 4); pallet(k, [17.4, 0, 25.4], 0.3, { n: 1, load: "sacks" }); k.prop("wooden_crate_02", -12, 0, 24.4, 0.3); k.prop("trashbag", -10.8, 0, 29); rubberDuck(k, [0.7, 0.78, 28.2], 2.4, 1.4); crate(k, [10.6, 0, 23], 1, 0.1); k.prop("korean_fire_extinguisher_01", 11.6, 0, 22.4);
  seen(k, (g) => {
    const l = luck([0.4, 0.78, 28.2], 8), T = top(0.785, 0.4, 28.2, 0.05); for (const [a, b, w, h, t] of [[-0.55, 0.05, 0.42, 0.3, PAPER], [-0.42, -0.1, 0.21, 0.29, 0xe8dcc0], [-0.05, 0.1, 0.21, 0.29, 0xa8d0dc]] as [number, number, number, number, number][]) { rect(g, T, "paint", a - w / 2, b - h / 2, a + w / 2, b + h / 2, 0.003 + l(0, 0.004), t); for (let i = 0; i < 4; i++) line(g, T, [a - w * 0.4, b + h * 0.35 - i * 0.05], [a + l(0, w * 0.4), b + h * 0.35 - i * 0.05], 0.006, 0.0085, 0x5a6a8a); } ring(g, T, -0.42, -0.02, 0.035, 0.042, 0.009, 0x9a6a3c, 12); mug(g, [0.0, 0.785, 28.36], l); defenders(g, [-0.4, 0.785, 28.4], 0.6, 0xe8b020);
    // the end wall, low enough to read: a plan of the house, what's on tonight, and where the coats go
    whiteboard(g, "z-", END, -5.3, own); scores(g, "x-", SIDE, 25.0, own, plan.by(true, false)); pegs(g, "z-", END, 5.0, 5, own); pegs(g, "z+", 22.1, -7.8, 5, own); pegs(g, "z+", 22.1, 11.4, 3, own);
    for (const [id, side, at, u, y, q] of [["dancing", "z-", END, 14.4, 1.55, 1], ["pigeons", "z-", END, 16.1, 1.6, 1], ["nobody", "z+", 22.1, -10.6, 1.6, 0.8], ["slipper", "x+", -SIDE, 23.8, 1.6, 1]] as [Parameters<typeof poster>[1], Dir, number, number, number, number][]) poster({ k: g, side, at }, id, u, y, q, 0.006);
    cone(g, [19.3, 0, 23.2], 0.3); cone(g, [19.35, 0.09, 23.22], 0.9); shape(g, wall("z-", END, 4.8, 0), "paint", [[-0.5, 0], [0.5, 0], [0.4, 0.05], [-0.45, 0.06]], 0.004, blend(0xf4f4ec, 0, 0.5));
  });
  k.slab("carpet", -9.6, -4.6, 0, 0.015, 25.6, 29.4, { solid: false, bevel: 0, tint: plan.by(0xd89868, 0x78a0c4) }); for (const x of [-9, -5.2]) item(k, "sofa", x, 0, x < -7 ? 25.6 : 29.6, x < -7 ? 0 : Math.PI); for (const [x, z] of [[2, 24.6], [16.8, 28.6]] as V2[]) crate(k, [x, 0, z], 1, 0.3); screen(k, 5.4, 24.2, 1.8, 1.9);
  for (const x of [-14, -3, 14.8]) { for (let i = 0; i < 3; i++) k.box("paint", x, 0, 23.6 + i * 0.8, 0.16, 0.012, 0.5, { solid: false, bevel: 0, tint: team() }); }
}

// ---------------------------------------------------------------- bots
function fights() {
  const far = { marksman: true };
  plan.row(0, {}, [-9.8, 12.9, -8.9, 12.6], [-2.8, 12.9, -1.8, 12.6], [3, 12.8, 2.4, 12.6], [9, 12.8, 8.2, 12.6], [-6.6, 11.2, -8, 9.4], [-4.8, 10.8, -4.6, 9.6], [3.9, 9.2, 4.6, 6], [9, 4.4, 7.8, 3.6], [-9.4, 4.6, -8.3, 3.7], [-4.6, 4, -4.3, 2.6], [4.6, 4, 4.3, 2.6], [-15, 12.4, -16, 11.8], [-19.2, 12.4, -18.2, 11.8], [-13.2, 16.8, -13.6, 14], [-16.6, 9.4, -14.8, 8.8], [-10.2, 7.8, -10.5, 6.6]);
  plan.row(0, far, [13.6, 11.4, 12.2, 10.6], [17.6, 15.8, 16.2, 15], [15.5, 5.6, 14, 5.6], [11.2, 20.6, 11.3, 18.6], [19, 8.4, 19, 6.6]);
  plan.row(ROOF, far, [-18.8, 12.8, -17.6, 11.8]); plan.row(WALK, far, [-12.6, 12.6, -12.6, 9.4]); plan.row(TOWER, {}, [-0.8, 1.6, -0.6, 2.4], [2.6, 1.4, 2.4, 0.9]); plan.row(OFFICE, far, [12, 1, 12.6, 1.6]);
}
const across = (l: V3[]): V3[] => [...l, ...l.map((p) => plan.twinOf(p)).reverse()];
const map: MapPlan = {
  id: "killhouse", sound: { music: "annex", bed: "annex" }, sky: { ...MOODS.highNoon.sky, sunAzimuth: 1.2 },
  look: { ...MOODS.highNoon.look, exposure: 1.12, shafts: 1.3, fogDensity: 0.006, haze: 0, saturation: 1.1, drift: 0.15, mist: 0, beyond: 0 },
  bounds: { min: [-SIDE, -1.4, -END], max: [SIDE, 9.4, END] }, uniform: { enemy: 0xd84a2c, friend: 0x2c74b8 },
  lanes: plan.lanes(
    across([[-8, 0, 26], [-14, 0, 24], [-14.4, 0, 20], [-14.4, 0, 17], [-13.6, 0, 11], [-13.8, 0, 6], [-13.8, 0, 0.5]]),
    across([[-1, 0, 26], [-3, 0, 23.5], [-7.5, 0, 20.4], [-7.5, 0, 18], [-9, 0, 12.8], [-9, 0, 10.6], [-7, 0, 9.6], [-4.6, 0, 9.6], [-4.4, 0, 3], [-4.3, 0, 0.5]]),
    across([[4, 0, 26], [-3, 0, 23.5], [1.8, 0, 20.4], [1.8, 0, 18], [-1.5, 0, 13], [-1.5, 0, 10.6], [0.4, 0, 4], [0.4, 0, 1.4]]),
    across([[7, 0, 26], [14.4, 0, 24], [11.3, 0, 20.5], [11.3, 0, 16], [13.8, 0, 13], [15.6, 0, 9], [15.6, 0, 2]]),
    across([[4, 0, 26], [-3, 0, 23.5], [7, 0, 20.4], [7, 0, 18], [8.2, 0, 13], [8.2, 0, 11], [6.6, 0, 5.4], [4.6, 0, 5.4], [2.1, 0, 8], [2.1, TOWER, 2.4], [4, 2.94, 2], [8, ROOF, 1.6], [12, OFFICE, 1.2], [12.4, OFFICE, 0.4]]),
  ),
  spawns: plan.spawns([[-10.4, 0, 27], [-7, 0, 25.6], [-6, 0, 29], [3, 0, 26], [6, 0, 26.4], [8.6, 0, 25], [3, 0, 29.6]]),
  posts: plan.posts, menu: { pos: [-10.5, 6.6, 13], look: [3, 2.4, -3] },
  ambience: [{ cue: "aircon", at: [-18.6, 6.6, 0], radius: 26, gain: 0.45 }, { cue: "creak", at: [0, 4, 0], radius: 14, gain: 0.5 }, { cue: "generator", at: [18, 1, 0], radius: 14, gain: 0.25 }],
  build: (k) => plan.build(k, half, middle),
};
export default map;
