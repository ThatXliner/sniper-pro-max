import type { Kit, MapPlan, Opening } from "../kit";
import { on, paint, pole, prism, beam, unseen, type Dir, type V2, type V3 } from "../parts/forms";
import { item, signboard, tubeLight } from "../parts/inside";
import { MOODS } from "../parts/moods";
import { Plan } from "../parts/plan";
import { bus } from "../parts/vehicles";
import { landing, planks, rail, ramp, stairs, takeoff } from "../parts/ways";
import { barrels, crate, level, pallet, sandbags } from "../parts/yard";
import { dish } from "../parts/lamps";

/*
 * A training house of plywood rooms in a steel shed, with no ceilings, so anybody up high looks down into them. Bullets go through the walls.
 * One half is drawn and mirrored, so the range is on the same side of the shed for everybody.
 * From west to east: the street (a bus and a false front), the catwalk with a piece missing, the rooms, the tower with the duck on it, and the range from end to end.
 * The high way is catwalk, ply roof, tower, planks, range office.
 */
const plan = new Plan("mirror"), SIDE = 20, END = 31, WALL = 2.7, TOWER = 3, ROOF = 2.8, WALK = 4, OFFICE = 3.2, floor0 = level();
/** Pale birch ply. What you see is smooth and painted-looking; what stops bullets, a little, is the wood inside it. */
const PLY = paint("limewash", 0xf0d6a8), STUD = 0xffe8c0, ORANGE = 0xe8782c, BLUE = 0x3478b4, YELLOW = 0xf4c22a, WHITE = 0xf4f0e6, STEEL = 0x55656c;
const team = () => plan.by(ORANGE, BLUE);

/** Board that looks like ply and shoots like it, with a seam every sheet. */
function sheet(k: Kit, axis: "x" | "z", at: number, a: number, b: number, y0: number, y1: number, holes: Opening[]) {
  k.wall(PLY.surf, axis, at, a, b, y0, y1, 0.08, holes, { tint: PLY.tint, solid: false }); unseen(k, () => k.wall("woodLight", axis, at, a, b, y0, y1, 0.07, holes));
  for (let u = a + 1.22; u < b - 0.2; u += 1.22) if (!holes.some((h) => Math.abs(h.at - u) < h.w / 2 + 0.05)) for (const g of ["+", "-"] as const) on({ k, side: ((axis === "x" ? "z" : "x") + g) as Dir, at: at + (g === "+" ? 0.04 : -0.04) }, "wood", u, y0, 0.001, 0.012, y1 - y0, 0.006, { tint: 0xb8905c });
}
/** A sheet wall on studs, with a painted strip along the top. The studs show on the side `back` points to. */
function ply(k: Kit, axis: "x" | "z", at: number, a: number, b: number, holes: Opening[] = [], back: 1 | -1 = 1, high = WALL, y = 0) {
  sheet(k, axis, at, a, b, y, y + high, holes); const f = { k, side: (axis === "x" ? "z" : "x") + (back > 0 ? "+" : "-") as Dir, at: at + back * 0.04 };
  for (let u = a + 0.05; u <= b; u += Math.max(0.1, Math.min(0.9, b - a - 0.1))) if (!holes.some((h) => Math.abs(h.at - u) < h.w / 2 + 0.04)) on(f, "limewash", u, y, 0.045, 0.05, high, 0.09, { tint: 0xd8ac74 });
  for (const u of [0.35, 1.5].filter((u) => u < high)) { let from = a; for (const h of [...holes.filter((h) => (h.sill ?? 0) < u && (h.sill ?? 0) + h.h > u).sort((p, q) => p.at - q.at), { at: b + 5, w: 10 }]) { const end = h.at - h.w / 2; if (end > from) on(f, "limewash", (from + end) / 2, y + u, 0.04, end - from, 0.05, 0.07, { tint: 0xd8ac74 }); from = h.at + h.w / 2; } }
  for (const h of holes) for (const e of [-1, 1]) for (const g of [-1, 1]) on({ ...f, side: (f.side[0]! + (g > 0 ? "+" : "-")) as Dir, at: at + g * 0.04 }, "limewash", h.at + (e * (h.w + 0.09)) / 2, y + (h.sill ?? 0), 0.015, 0.09, h.h, 0.05, { tint: 0xe8c898 });
  if (axis === "x") k.slab("paint", a, b, y + high, y + high + 0.05, at - 0.09, at + 0.09, { tint: team(), bevel: 0.01 }); else k.slab("paint", at - 0.09, at + 0.09, y + high, y + high + 0.05, a, b, { tint: team(), bevel: 0.01 });
}
/** Tape on the floor. */
const tape = (k: Kit, x0: number, x1: number, z0: number, z1: number, tint: number) => k.slab("paint", x0, x1, -0.02, 0.014, z0, z1, { solid: false, bevel: 0, tint });
/** Something to stand behind: a ply sheet on a frame with castors, and a slot cut in it if you want one. */
function screen(k: Kit, x: number, z: number, w = 1.8, high = 1.9, slot = false) {
  sheet(k, "x", z, x - w / 2, x + w / 2, 0.08, high, slot ? [{ at: x, w: 0.8, h: 0.4, sill: 1.15 }] : []); k.slab("paint", x - w / 2, x + w / 2, high, high + 0.05, z - 0.06, z + 0.06, { tint: team(), bevel: 0 });
  for (const e of [-1, 1]) { k.box("wood", x + e * (w / 2 - 0.1), 0.06, z, 0.08, 0.08, 1, { tint: STUD, solid: false }); for (const g of [-1, 1]) { beam(k, paint("wood", STUD), [x + e * (w / 2 - 0.1), 0.12, z + g * 0.45], [x + e * (w / 2 - 0.1), 1.2, z + g * 0.05], 0.05); k.cyl("tyre", x + e * (w / 2 - 0.1), 0, z + g * 0.42, 0.05, 0.05, 0.07, 8, { solid: false }); } }
}

function half(k: Kit) { shell(k); rooms(k); street(k); range(k); high(k); ready(k); fights(); }

// ---------------------------------------------------------------- the shed
const BAY = 6.2, EAVES = 9.6, RIDGE = 11.8;
function shell(k: Kit) {
  k.slab("concrete", -11, 10, -0.5, 0, 0, END, { bevel: 0, tint: 0xe4e4e0 }); k.slab("tarmac", -SIDE, -11, -0.5, 0, 0, END, { bevel: 0, tint: 0xf0f0f4 }); k.slab("concrete", 10, SIDE, -0.5, 0, 0, 20.4, { bevel: 0, tint: 0xffecd0 }); k.slab("concrete", 10, SIDE, -0.5, 0, 20.4, END, { bevel: 0, tint: 0xe4e4e0 });
  // block to shoulder height, sheet above, and a strip of open louvres for the light
  for (const s of [-1, 1]) { const x = s * (SIDE + 0.15); k.slab("whiteTile", x - 0.15, x + 0.15, -0.5, 2.4, 0, END, { bevel: 0, tint: 0xf4f4ec }); k.slab("paint", x - 0.17, x + 0.17, 2.4, 2.55, 0, END, { bevel: 0, tint: team() }); k.slab("corrugated", x - 0.1, x + 0.1, 2.55, 7.2, 0, END, { bevel: 0, tint: 0xe4ecec }); k.slab("corrugated", x - 0.1, x + 0.1, 8.9, EAVES, 0, END, { bevel: 0, tint: 0xe4ecec }); for (const y of [7.6, 8.05, 8.5]) k.box("zinc", x, y, END / 2, 0.36, 0.03, END, { roll: s * 0.5, solid: false, bevel: 0 }); }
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
  pole(k, paint("zinc", 0xd8e0e0), [-18.6, 6.6, 0], [-18.6, 6.6, END], 0.42, false, 14); for (let z = 1.5; z < END; z += 4) k.cyl("zinc", -18.6, 6.6, z, 0.46, 0.46, 0.1, 14, { pitch: Math.PI / 2, solid: false, tint: 0xa8b0b0 }); pole(k, paint("paint", 0xb83028), [19.4, 6.2, 0], [19.4, 6.2, END], 0.07);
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
  const S = Math.PI, W = -Math.PI / 2, E = Math.PI / 2; item(k, "kitchen", -9.4, 0, 18.85, S); item(k, "cabinet", -4.15, 0, 13.6, W); k.prop("wooden_table_02", -7.6, 0, 15.2, 0.3); k.prop("plastic_monobloc_chair_01", -7.2, 0, 16, S); k.prop("plastic_monobloc_chair_01", -8.4, 0, 14.7, 0.9); k.prop("electric_stove", -10.6, 0, 13.2, E);
  item(k, "bed", -2.6, 0, 18.85, S); item(k, "wardrobe", 3.35, 0, 17.6, W); k.box("carpet", 0, 0, 15.2, 2.6, 0.015, 1.8, { solid: false, tint: plan.by(0xe0a070, 0x80a8c8) }); k.prop("cardboard_box_01", -3.4, 0, 12.6, 0.3, 1.5);
  item(k, "desk", 5.4, 0, 18.85, S); item(k, "bookcase", 9.85, 0, 13.6, W); k.prop("classic_laptop", 5.3, 0.78, 18.5, 2.8); k.prop("plastic_monobloc_chair_01", 5.6, 0, 17.5, 0.2); crate(k, [4.3, 0, 12.8], 0.9, 0.1);
  // the lounge under the tower, a store and a workshop beside it
  k.prop("sofa_02", -3.9, 0, 5.4, E); k.prop("sofa_02", 2.6, 0, 11.2, S); k.box("carpet", -1.6, 0, 7.6, 3.6, 0.015, 2.6, { solid: false, tint: plan.by(0xd89058, 0x6898c0) }); k.prop("wooden_table_02", -2, 0.01, 7.4, 1.4); k.prop("Lantern_01", -2, 0.8, 7.4); item(k, "hearth", -3.6, 0, 11.9, S); k.prop("potted_plant_02", 4.9, 0, 11.4, 1, 1.6);
  item(k, "shelves", -8.2, 0, 11.85, S); barrels(k, [-10, 0, 4.2], 3); pallet(k, [-6.6, 0, 4.4], 0.1, { n: 2, load: "boxes" }); crate(k, [-10.2, 0, 10.6], 0.95, 0.2);
  item(k, "bench", 9.85, 0, 7.4, W); item(k, "toolcart", 6.3, 0, 11.85, S); crate(k, [6.1, 0, 7.4], 0.95, -0.1); k.prop("metal_tool_chest", 9.6, 0, 4, W);
  item(k, "lockers", -10.85, 0, 1.9, E); item(k, "crates", 9.85, 0, 2.1, W);
  // numbers taped down so nobody argues about which room it was
  for (const [x, z] of [[-7.5, 20.2], [1.8, 20.2], [7, 20.2]] as V2[]) { tape(k, x - 0.9, x + 0.9, z - 0.06, z + 0.06, team()); for (const e of [-1, 1]) tape(k, x + e * 0.9 - 0.06, x + e * 0.9 + 0.06, z - 1, z + 0.06, team()); }
  // offcuts leaning on the wall, sheets still to go up
  for (let i = 0; i < 4; i++) k.box("woodLight", -1 - i * 0.12, 0, 19.3 + i * 0.05, 1.22, 2.4, 0.02, { pitch: 0.1, bevel: 0, solid: false, tint: [0xf6e2bc, 0xe8d0a4, 0xfae8c8, 0xf0d8b0][i]! }); for (let i = 0; i < 7; i++) k.box("woodLight", 9, i * 0.06, 21, 1.22, 0.055, 1.6, { yaw: 0.02 * (i % 3), bevel: 0, tint: i % 2 ? 0xf0d8b0 : 0xf8e8c8 }); item(k, "bench", -5, 0, 19.12, 0); k.prop("tool_cart", -10, 0, 20.4, 0.4);
}

// ---------------------------------------------------------------- the street
function street(k: Kit) {
  // a false front: paint one side, props the other, and a floor behind the upstairs window
  const z = 11, m = paint("siding", plan.by(0xf0b48c, 0x9cc4dc)); k.wall(m.surf, "x", z, -SIDE, -14.6, 0, 5.6, 0.12, [door(-18.2), peep(-16, 1.5), { at: -17.6, w: 1.5, h: 1.1, sill: ROOF + 0.95 }], { tint: m.tint });
  const f = { k, side: "z-" as Dir, at: z - 0.06 }; for (const [u, y, w, h] of [[-18.2, 0, 1.45, 2.2], [-16, 0.95, 1.5, 1.05], [-17.6, ROOF + 0.95, 1.5, 1.1]] as const) { for (const e of [-1, 1]) on(f, "paint", u + (e * (w + 0.14)) / 2, y, 0.02, 0.14, h + 0.14, 0.05, { tint: WHITE }); on(f, "paint", u, y + h, 0.02, w + 0.28, 0.14, 0.05, { tint: WHITE }); if (y) on(f, "paint", u, y - 0.1, 0.06, w + 0.4, 0.1, 0.14, { tint: WHITE }); }
  // painted-on window, for the look of the thing
  on(f, "paint", -15.5, ROOF + 0.95, 0.01, 1.1, 1.1, 0.03, { tint: 0x5a7a90 }); on(f, "paint", -15.5, ROOF + 0.95, 0.03, 0.06, 1.1, 0.03, { tint: WHITE }); on(f, "paint", -15.5, ROOF + 1.47, 0.03, 1.1, 0.06, 0.03, { tint: WHITE }); on(f, "paint", -17.3, 5.6, 0, 5.5, 0.12, 0.3, { tint: team(), solid: true });
  for (let i = 0; i < 9; i++) k.box("cloth", -19.7 + i * 0.6, 2.42, z - 0.45, 0.6, 0.03, 0.8, { pitch: -0.45, solid: false, bevel: 0, tint: i % 2 ? WHITE : team() });
  landing(k, -19.9, -15, ROOF, z + 0.06, 13.8, { kind: "wood", legs: 0, rails: [] }); rail(k, [-18.05, ROOF, 13.75], [-15, ROOF, 13.75], "wood"); takeoff(k, [-15.1, 11.8], [-15.1, 13.4], ROOF); ramp(k, [-18.75, 0, 18.8], [-18.75, ROOF, 13.83], 1.3, { rails: "wood" }); for (const x of [-15.1, -16.7]) beam(k, paint("wood", STUD), [x, 5.2, z + 0.1], [x, ROOF, z + 2.3], 0.09);
  // roadside things
  k.slab("concrete", -20, -18.5, -0.02, 0.05, 1, 10.9, { solid: false, bevel: 0, tint: 0xf0ece4 }); for (let y = 1.5; y < 21; y += 3) k.box("paint", -14, -0.004, y, 0.12, 0.02, 1.5, { solid: false, bevel: 0, tint: WHITE }); k.prop("metal_trash_can", -19.4, 0.05, 9.9, 0.5); k.prop("trashbag", -18.7, 0.05, 10.2, 1); k.prop("covered_car", -16.4, 0, 18.4, 0); k.prop("concrete_road_barrier", -16.8, 0, 7.4, 0.1); k.prop("concrete_road_barrier", -15.2, 0, 7.3, -0.05); k.prop("WetFloorSign_01", -14.4, 0, 9.4, 0.6); barrels(k, [-12, 0, 16.6], 3); for (let i = 0; i < 4; i++) k.prop("old_tyre", -11.7, i * 0.2, 9.6, i);
  k.prop("concrete_road_barrier", -14.6, 0, 15.6, 0.1); crate(k, [-16.6, 0, 13.2], 1, 0.2); crate(k, [-19.2, 0.05, 3.6], 1, 0.15);
}

// ---------------------------------------------------------------- the range
/** What gets shot at. Nothing with a head you'd mistake for somebody's. */
function target(k: Kit, x: number, y: number, z: number, i: number) {
  k.box("woodLight", x, y, z, 0.62, 0.8, 0.02, { bevel: 0, solid: false, tint: 0xfaf4e4 }); for (const e of [-0.24, 0.24]) pole(k, paint("paint", 0x444444), [x + e, y + 0.8, z], [x + e, 5.2, z], 0.008, false, 4);
  for (const g of [-1, 1]) for (const [r, t, o] of [[0.27, i % 2 ? 0xc83028 : 0x2858a0, 0.012], [0.19, WHITE, 0.016], [0.11, i % 2 ? 0xc83028 : 0x2858a0, 0.02], [0.04, WHITE, 0.024]] as const) k.cyl("paint", x, y + 0.4, z + (g > 0 ? 0 : -o), r, r, o, 18, { pitch: Math.PI / 2, solid: false, tint: t });
}
function range(k: Kit) {
  // the firing line: benches with a board between each, and a way through at both ends
  for (let i = 0; i < 4; i++) { const x = 12.9 + i * 1.75; k.box("wood", x, 0.82, 19, 1.5, 0.1, 0.7, { tint: 0xc8a070 }); for (const e of [-1, 1]) k.box("wood", x + e * 0.66, 0, 19, 0.08, 0.82, 0.6, { tint: STUD }); k.box("paint", x, 0.3, 18.72, 1.5, 0.54, 0.04, { tint: team() }); } for (let i = 0; i < 5; i++) k.box("limewash", 12.02 + i * 1.75, 0, 19.2, 0.07, 2.1, 1.4, { bevel: 0, tint: PLY.tint });
  k.prop("cardboard_box_01", 13, 0.92, 19, 0.4, 0.7); k.prop("life_jacket", 16.6, 0.92, 19, 0.4, 0.8); tape(k, 11.8, 19.6, 20.3, 20.42, 0xd03028);
  // lanes, and targets on wires
  for (let i = 0; i < 5; i++) { const x = 12.02 + i * 1.75; for (const [a, b] of [[2, 18]] as V2[]) k.slab("paint", x - 0.04, x + 0.04, -0.02, 0.016, a, b, { solid: false, bevel: 0, tint: WHITE }); } for (const z of [6, 13]) { k.box("paint", 15.5, 5.2, z, 8, 0.1, 0.1, { solid: false, tint: STEEL }); for (const x of [11.8, 19.2]) pole(k, paint("paint", STEEL), [x, 5.25, z], [x, 7.7, z], 0.02, false, 5); }
  [[12.9, 13], [16.4, 13], [18.15, 6], [14.65, 6]].forEach(([x, z], i) => target(k, x!, 1.75, z!, i));
  screen(k, 13.4, 10.2, 1.9, 1.25); screen(k, 18.2, 14.6, 1.7, 1.9, true); screen(k, 17.6, 8.2, 1.9, 1.25); sandbags(k, floor0, [[10.7, 14], [12.3, 14]], 5); sandbags(k, floor0, [[14.4, 4.6], [16.6, 4.6]], 5); pallet(k, [19, 0, 11], 0.1, { n: 3 }); k.prop("old_tyre", 11, 0, 6.6, 0); k.prop("old_tyre", 11, 0.2, 6.6, 1); k.prop("old_tyre", 11.1, 0.4, 6.6, 2);
}

// ---------------------------------------------------------------- up above
function high(k: Kit) {
  // the catwalk: up at either end, and a bay missing over the middle
  const [, , hz] = stairs(k, -12.6, 0, 20.4, "z-", 1.2, WALK, { kind: "iron", rails: [1, -1] }); landing(k, -13.25, -11.95, WALK, 1.45, hz, {}); rail(k, [-13.21, WALK, 1.5], [-13.21, WALK, 11.4], "iron"); rail(k, [-13.21, WALK, 13.6], [-13.21, WALK, hz], "iron");
  rail(k, [-11.99, WALK, 3.2], [-11.99, WALK, hz], "iron"); for (const z of [2.6, 8, 13.6]) for (const x of [-13.1, -12.1]) k.box("paint", x, 0, z, 0.1, WALK - 0.2, 0.1, { tint: STEEL, bevel: 0 }); takeoff(k, [-13.15, 1.55], [-12.05, 1.55], WALK); takeoff(k, [-13.15, 11.6], [-13.15, 13.4], WALK); for (const [z, w] of [[5, 1.1], [9.6, 1.1]] as V2[]) k.slab("paint", -13.28, -13.2, WALK, WALK + 1, z - w / 2, z + w / 2, { tint: team(), bevel: 0 });
  // up to the tower from the lounge
  stairs(k, 2.1, 0, 7.3, "z-", 1.3, TOWER, { kind: "open", rails: [1, -1], rail: "wood" });
  for (const [a, b] of [[-3, -1.4], [0.2, 1.4], [2.8, 3]] as V2[]) ply(k, "x", 2.96, a, b, [], -1, 0.95, TOWER); takeoff(k, [-2.9, 0.7], [-2.9, 2.6], TOWER);
  takeoff(k, [-5.5, 0.4], [-5.5, 2.7], ROOF + 0.06); ramp(k, [3, TOWER, 2], [5.45, ROOF + 0.06, 2], 1.1, { rails: false, cleats: false }); ramp(k, [10, ROOF + 0.06, 1.2], [11.05, OFFICE, 1.2], 1.4, { rails: false, cleats: false });
}
function middle(k: Kit) {
  // the tower, and what everybody's really here for
  planks(k, -3, 3, TOWER, -3, 3, "x", 0xf4dcb4); for (const x of [-2.85, 0, 2.85]) for (const z of [-2.85, 2.85]) k.box("wood", x, 0, z, 0.18, TOWER - 0.1, 0.18, { tint: STUD }); for (const s of [-1, 1]) for (const x of [-1, 1]) beam(k, paint("wood", STUD), [x * 2.85, 1.6, s * 2.85], [x * 1.4, TOWER - 0.15, s * 2.85], 0.1); k.box("woodLight", -1, 0, 0, 2.6, 1.05, 0.9, { tint: 0xf0d8b0 }); crate(k, [1.1, 0, 0.1], 0.9, 0.3); k.prop("rubber_duck_toy", -1.5, 1.05, 0, 2, 1.6);
  for (const x of [-8.2, 7.8]) tubeLight(k, x, ROOF - 0.12, 0, 1.6, "x", 0xfff0d8, 16); duck(k);
  // the sun comes in by these. Nobody goes out by them
  for (const s of [-1, 1]) { k.clip(Math.min(s * 3, s * 7.2), Math.max(s * 3, s * 7.2), 11.05, 12.2, -END, END); k.clip(Math.min(s * 12.2, s * 15.6), Math.max(s * 12.2, s * 15.6), 9.95, 11.2, -END, END); k.clip(Math.min(s * SIDE, s * (SIDE + 0.5)), Math.max(s * SIDE, s * (SIDE + 0.5)), 7, 9.1, -END, END); }
  office(k); bus(k, [-16.3, 0, 0], 0, { tint: 0xf0ece0, shut: false }); unseen(k, () => k.slab("panel", -17.54, -15.06, 2.8, 3, -5.2, 5.2, { bevel: 0 }));
  for (const x of [13, 18.2]) sandbags(k, floor0, [[x - 1.1, 0], [x + 1.1, 0]], 6);
  // words are drawn here, or one side would read them backwards
  for (const s of [-1, 1] as const) {
    const own = paint("paint", s > 0 ? ORANGE : BLUE), out: Dir = s > 0 ? "z+" : "z-", inn: Dir = s > 0 ? "z-" : "z+", from = { k, side: inn, at: s * END }, wall = { k, side: inn, at: s * 11 - s * 0.06 };
    signboard({ k, side: out, at: s * 22.1 }, "PLEASE SHOOT THE DUCK", -8.4, 3.1, 0.42, { board: own }); signboard({ k, side: out, at: s * 22.1 }, "RANGE", 14.8, 2.75, 0.4, { board: own }); signboard({ k, side: out, at: s * 22.1 }, "STREET", -14, 2.75, 0.4, { board: own }); signboard({ k, side: out, at: s * 22.1 }, "HOME", -3, 2.75, 0.4, { board: own });
    signboard(from, s > 0 ? "ORANGE TEAM" : "THE OTHER TEAM", 0, 5, 0.8, { board: own }); signboard(wall, s > 0 ? "CORNER SHOP" : "SHOP CORNER", -17.2, 2.72, 0.3, { board: own }); signboard({ k, side: out, at: s * 19.04 }, "WIPE YOUR FEET", 4.4, 2.2, 0.2, { board: paint("wood", 0xa87848) });
  }
}
/** Four metres of painted plywood with a target on its side. */
function duck(k: Kit) {
  const Y = TOWER + 0.28, slice = (pts: V2[], tint: number, w: number, grow = 0, solid = true) => { const c = pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length] as V2, [0, 0]); prism(k, paint(grow ? "paint" : "woodLight", tint), "z", -w, w, pts.map(([x, y]) => [c[0] + (x - c[0]) * (1 - grow), Y + c[1] + (y - c[1]) * (1 - grow)] as V2), solid); };
  const ring = (x: number, y: number, a: number, b: number, n = 16): V2[] => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * 6.2832) * a, y + Math.sin((i / n) * 6.2832) * b]);
  const body: V2[] = [[-2, 0.9], [-1.5, 0.3], [-0.7, 0], [0.9, 0], [1.6, 0.35], [1.95, 1], [1.8, 1.6], [1.3, 1.95], [-1.4, 1.95], [-1.9, 1.6]], tail: V2[] = [[-1.5, 0.9], [-1.4, 1.9], [-2.5, 2.35], [-2.35, 1.6]], neck: V2[] = [[0.5, 1.5], [1.7, 1.3], [1.75, 2.6], [0.75, 2.6]], head = ring(1.25, 2.95, 0.78, 0.72), beak: V2[] = [[1.85, 3.12], [1.9, 2.62], [2.6, 2.7], [2.65, 2.88]];
  for (const [p, w] of [[body, 0.42], [tail, 0.3], [neck, 0.3], [head, 0.36]] as const) { slice(p as V2[], 0xfff0d0, w); slice(p as V2[], YELLOW, w + 0.02, p === body ? 0.05 : 0.09, false); } slice(beak, 0xfff0d0, 0.2); slice(beak, 0xe8641c, 0.22, 0.12, false);
  for (const g of [-1, 1]) { k.cyl("paint", 1.45, Y + 3.1, g > 0 ? 0.38 : -0.41, 0.11, 0.11, 0.03, 14, { pitch: Math.PI / 2, solid: false, tint: 0x181818 }); [[0.72, 0xc83028], [0.52, WHITE], [0.32, 0xc83028], [0.12, WHITE]].forEach(([r, t], i) => k.cyl("paint", -0.2, Y + 1, g > 0 ? 0.44 : -0.46 - i * 0.012, r!, r!, 0.02 + i * 0.012, 24, { pitch: Math.PI / 2, solid: false, tint: t })); for (const x of [-1, 0.9]) { k.box("wood", x, TOWER, g * 0.5, 0.12, 0.8, 0.12, { tint: STUD, solid: false }); beam(k, paint("wood", STUD), [x, TOWER + 1, g * 0.4], [x, TOWER + 0.05, g * 1.1], 0.08); } }
  k.slab("wood", -1.4, 1.3, TOWER, Y + 0.02, -0.4, 0.4, { tint: STUD });
}
/** The range office: windows up and down the lanes, a roof to stand on, and thin walls. */
function office(k: Kit) {
  const x0 = 11, x1 = 14.4, z = 2.4, Y = OFFICE, m = paint("panel", 0xf0f4f4); landing(k, x0, x1, Y, -z, z, { kind: "steel", legs: 0, tint: STEEL });
  for (const s of [-1, 1]) { k.wall("paint", "x", s * (z - 0.05), x0, x1, Y, Y + 2.4, 0.1, [{ at: 12.7, w: 1.8, h: 1.05, sill: 0.95 }], { tint: 0xdce4e0 }); on({ k, side: s > 0 ? "z+" : "z-", at: s * z }, "paint", 12.7, Y + 0.85, 0.05, 2.1, 0.1, 0.16, { tint: YELLOW }); }
  k.wall("paint", "z", x1 - 0.05, -z, z, Y, Y + 2.4, 0.1, [{ at: 0, w: 1.6, h: 1.05, sill: 0.95 }], { tint: 0xdce4e0 }); k.wall("paint", "z", x0 + 0.05, -z, z, Y, Y + 2.4, 0.1, [{ at: -1.2, w: 1.3, h: 2.15 }, { at: 1.2, w: 1.3, h: 2.15 }], { tint: 0xdce4e0 }); k.slab(m.surf, x0 - 0.15, x1 + 0.15, Y + 2.4, Y + 2.55, -z - 0.15, z + 0.15, { bevel: 0, tint: 0xc8d4d4 }); for (const s of [-1, 1]) rail(k, [x0, Y + 2.55, s * z], [x1, Y + 2.55, s * z], "iron", YELLOW);
  item(k, "desk", 14.25, Y, 1.5, -Math.PI / 2); k.prop("boombox", 13.9, Y + 0.78, 1.2, -1.2); tubeLight(k, 12.7, Y + 2.4, 0, 1.4, "z", 0xfff0d8, 14); signboard({ k, side: "x+", at: x1 }, "TOP MARKS", 0, Y + 0.25, 0.28, { board: paint("paint", YELLOW), ink: 0x333333 });
}

// ---------------------------------------------------------------- where people get ready
function ready(k: Kit) {
  k.wall("whiteTile", "x", 22, -SIDE, SIDE, -0.1, 2.4, 0.2, [{ at: -14, w: 3, h: 2.4, sill: 0.1 }, { at: -3, w: 2, h: 2.4, sill: 0.1 }, { at: 14.8, w: 3.4, h: 2.4, sill: 0.1 }], { tint: 0xf4f4ec }); k.slab("corrugated", -SIDE, SIDE, 2.4, 4.4, 21.92, 22.08, { bevel: 0, tint: 0xe4ecec }); k.slab("paint", -SIDE, SIDE, 4.4, 4.55, 21.85, 22.15, { tint: team() });
  for (const [x, w] of [[-14, 1.5], [-3, 1], [14.8, 1.7]] as V2[]) for (const e of [-1, 1]) for (const g of [-1, 1]) k.box("paint", x + e * (w + 0.05), 0, 22 + g * 0.11, 0.14, 2.45, 0.06, { solid: false, tint: YELLOW });
  // lockers, a table to load at, tea
  const S = Math.PI; for (const x of [-12, -10.3, -8.6, 7, 8.7]) item(k, "lockers", x, 0, 30.95, S); item(k, "lockers", 1.4, 0, 22.15, 0); item(k, "lockers", 3.1, 0, 22.15, 0); item(k, "shelves", -19.95, 0, 26, Math.PI / 2); item(k, "shelves", -19.95, 0, 28, Math.PI / 2); item(k, "bench", 6.6, 0, 22.15, 0); item(k, "machine", -17, 0, 30.9, S);
  for (const [x, z] of [[-9.4, 28.6], [7.6, 28.6]] as V2[]) k.prop("painted_wooden_bench", x, 0, z, 0); k.prop("CoffeeCart_01", -6.4, 0, 22.8, 0); k.prop("metal_office_desk", 0.4, 0, 28.2, 0.05); k.prop("old_military_crate", 12, 0, 30.2, 0.1); k.prop("old_military_crate", 12.1, 0.6, 30.2, -0.05); k.prop("hand_truck", 4.8, 0, 30.4, 2.6); barrels(k, [18.8, 0, 29.6], 4); pallet(k, [17.4, 0, 25.4], 0.3, { n: 1, load: "sacks" }); k.prop("wooden_crate_02", -12, 0, 24.4, 0.3); k.prop("trashbag", -10.8, 0, 29); k.prop("rubber_duck_toy", 0.7, 0.78, 28.2, 2.4, 1.4); crate(k, [10.6, 0, 23], 1, 0.1); k.prop("korean_fire_extinguisher_01", 11.6, 0, 22.4);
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
