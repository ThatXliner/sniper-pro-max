import type { Kit, MapPlan } from "../kit";
import { skin, surround } from "../parts/buildings";
import { around, beam, on, paint, type Face, type Rect, type V3 } from "../parts/forms";
import { item, pendant, poster, signboard } from "../parts/inside";
import { MOODS } from "../parts/moods";
import { Plan } from "../parts/plan";
import { landing, rail, stairs, takeoff, wallLamp } from "../parts/ways";
import { chandelier, curve, deck, BOWL, BRIDGE, FLY, GEM, GILT, LID, LOW, PIT, proscenium, rake, seat, stalls, T1, T2, tier, WINE, X } from "./curtaincall/house";
import { cloud, costumes, DECK, flat, hamper, moon, rock, rolls, ship, vanity, waves } from "./curtaincall/scenery";

/*
 * An opera house on the night of a sea opera. The audience's side (z > 0) is red, gilt and round; the stage's side (z < 0) is brick, rope and moonlight.
 * The two aren't twins, but each has the same number of floors at the same heights, two stairs to each, and the same distance to the footlights.
 * Ways over, from the bottom: under the stage and through the orchestra pit, across the stage, the boxes, and the fly floors, which the top gallery opens straight onto.
 * Over the stage two clouds hang between the bridges. Over the stalls there's the chandelier, one jump down from the lighting bridge.
 */
const plan = new Plan("none", (p) => (p[2] > 2 ? 0 : 1)), UNDER = -2.9, REARWALL = -16, BACK = -27, FOYER = 27, END = 36, ROOF = 9.5;
const brick = paint("oldBrick", 0xe0ccc0), pine = paint("woodLight", 0xd8b080), black = paint("wood", 0xc8a484), brass = paint("enamel", GILT);

// ---------------------------------------------------------------- the audience's side
function house(k: Kit) {
  stalls(k); tier(k, T1, "boxes"); tier(k, T2, "gallery"); chandelier(k); proscenium(k); pit(k); lights(k); foyer(k);
  // walls and ceiling
  for (const s of [-1, 1]) { k.slab(WINE.surf, s * X, s * (X + 0.5), -0.4, LID + 0.3, 0, END + 0.5, { bevel: 0, tint: WINE.tint }); const f: Face = { k, side: s > 0 ? "x-" : "x+", at: s * X }; for (const y of [0, T1, T2]) { wainscot(f, 0, FOYER, y); } for (const z of [2.2, 7, 11.8, 16.6, 21.4]) for (const y of [T1, T2]) on(f, "enamel", z, y + 1.4, 0.02, 0.1, 1.1, 0.05, { tint: GILT }); }
  k.slab("paint", -X, X, LID, LID + 0.3, 0, FOYER, { bevel: 0, tint: 0xf0dcb8 }); for (const [r0, r1, t] of [[6.8, 7.2, GILT], [4.2, 4.5, GILT], [1.4, 1.7, GILT]] as const) for (let i = 0; i < 32; i++) { const P = (n: number, r: number): V3 => { const a = (n / 32) * Math.PI * 2; return [Math.cos(a) * r, LID - 0.02, GEM.z + Math.sin(a) * r]; }; beam(k, paint("enamel", t), P(i, (r0 + r1) / 2), P(i + 1, (r0 + r1) / 2), r1 - r0, 0.14); if (r0 > 6 && i % 2) beam(k, brass, P(i, 4.5), P(i, 6.8), 0.07, 0.08); }
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, r = 5.65; k.cyl("paint", Math.cos(a) * r, LID - 0.05, GEM.z + Math.sin(a) * r, 0.5, 0.5, 0.05, 14, { solid: false, tint: i % 2 ? 0x4a6a98 : 0x9a4048 }); }
  // the walk under the boxes: lamps, sofas, statues, the bar that never opens in time
  for (const s of [-1, 1]) for (const z of [3.4, 9, 14.6]) pendant(k, s * 13, T1 - 0.3, z, 0.25, 26, 0x9c3f34); for (const x of [-9, 0, 9]) pendant(k, x, T1 - 0.3, 24.8, 0.25, 26, 0x9c3f34); for (const s of [-1, 1]) for (const z of [3.4, 9.4, 15.4]) for (const y of [T2 - 0.3]) pendant(k, s * 13.4, y, z, 0.25, 20, 0x9c3f34); for (const x of [-8, 0, 8]) pendant(k, x, T2 - 0.3, 25, 0.25, 22, 0x9c3f34);
  for (const s of [-1, 1]) { item(k, "sofa", s * 14.95, 0, 6.6, (-s * Math.PI) / 2); plinth(k, s * 14.3, 0, 12.2, (-s * Math.PI) / 2); k.prop("potted_plant_02", s * 14.4, 0, 15.6, 1); item(k, "cabinet", s * 14.95, 0, 18.6, (-s * Math.PI) / 2); plinth(k, s * 5.6, 0, 26.1, Math.PI); plinth(k, s * 9.9, T2, 25.6, Math.PI); plinth(k, s * 3.4, T1, 26.1, Math.PI); item(k, "sofa", s * 9.4, T1, 26.7, Math.PI); hamper(k, s * 14.2, T2, 17.6, 0.2); hamper(k, s * 12.6, T2, 22.8, 0.8); item(k, "sofa", s * 14.95, T1, 13.6, (-s * Math.PI) / 2); plinth(k, s * 14.3, T1, 4.4, (-s * Math.PI) / 2); }
  for (const [side, at, u] of [["x+", -X, 7], ["x+", -X, 14.4], ["x-", X, 7], ["x-", X, 14.4], ["x+", -X, 21.6], ["x-", X, 21.6], ["z-", FOYER, -3], ["z-", FOYER, 3], ["z-", FOYER, -10], ["z-", FOYER, 10]] as const) wallLamp({ k, side, at }, u, T2 + 2.3, 18, 0xffdcb0);
  item(k, "counter", -8.6, 0, 26, Math.PI); item(k, "bar", -8.6, 0, 26.72, Math.PI); item(k, "counter", 8.6, 0, 26, Math.PI); item(k, "bar", 8.6, 0, 26.72, Math.PI); for (const [x, a] of [[-0.9, 0.3], [2.4, 1], [-3.2, 2]] as const) seat(k, x, 0, 23.6 + a * 0.3, a);
  // the conductor's bags, umbrellas and programmes left all over the stalls
  for (let i = 0; i < 40; i++) { const z = k.rand(7, 19.5), x = k.rand(-8.6, 8.6); k.box("cloth", x, rake(z) + 0.012, z, 0.15, 0.006, 0.21, { yaw: k.rand(0, 3), solid: false, bevel: 0, tint: k.pick([0xf4ead4, 0xf4ead4, 0xd8a0a0]) }); }
}
function wainscot(f: Face, a: number, b: number, y: number) { on(f, "wood", (a + b) / 2, y, 0.02, b - a, 1.1, 0.04, { tint: 0xf0bc98 }); on(f, "enamel", (a + b) / 2, y + 1.1, 0.03, b - a, 0.06, 0.07, { tint: GILT }); on(f, "wood", (a + b) / 2, y, 0.03, b - a, 0.16, 0.07, { tint: 0x6a3a2c }); const n = Math.round((b - a) / 1.5); for (let i = 0; i < n; i++) on(f, "wood", a + ((b - a) * (i + 0.5)) / n, y + 0.28, 0.05, (b - a) / n - 0.3, 0.66, 0.03, { tint: 0xe8a880 }); }
function plinth(k: Kit, x: number, y: number, z: number, yaw: number) { k.box("marble", x, y, z, 0.75, 1.02, 0.75, { tint: 0xf4e8d8, bevel: 0.03 }); k.box("limewash", x, y + 1.02, z, 0.86, 0.08, 0.86, { tint: 0xfff0d8, bevel: 0.02 }); k.prop("marble_bust_01", x, y + 1.1, z, yaw); }

/** The orchestra, gone in a hurry. Their stands, chairs and one harp are still here. */
function pit(k: Kit) {
  k.slab("parquet", -BOWL, BOWL, UNDER - 0.3, UNDER, REARWALL - 0.3, PIT, { bevel: 0, tint: 0xc8a080 }); k.slab(WINE.surf, -BOWL, BOWL, UNDER - 0.3, LOW, PIT, PIT + 0.3, { bevel: 0, tint: WINE.tint });
  k.slab("paint", -7.8, 7.8, LOW, LOW + 0.92, PIT - 0.02, PIT + 0.18, { tint: 0xa84048, bevel: 0.01 }); k.slab("carpet", -7.85, 7.85, LOW + 0.9, LOW + 0.98, PIT - 0.07, PIT + 0.23, { tint: 0xb83a42, bevel: 0.02 });
  // the front of the stage, with three doors under it
  k.wall("wood", "x", 1.05, -BOWL, BOWL, UNDER, -0.3, 0.3, [-5.6, 0, 5.6].map((at) => ({ at, w: 1.8, h: 2.25 })), { tint: 0xe0b498 }); for (const x of [-5.6, 0, 5.6]) surround({ k, side: "z+", at: 1.2 }, x, UNDER, 1.8, 2.25, { m: paint("wood", 0xa07054) });
  for (let x = -6; x <= 6; x += 1.2) { k.box("enamel", x, 0, 1.02, 0.7, 0.16, 0.2, { solid: false, bevel: 0.02, tint: 0x2b3036 }); k.box("lampWarm", x, 0.03, 0.9, 0.5, 0.1, 0.04, { solid: false, bevel: 0 }); } for (const x of [-4.8, 0, 4.8]) k.lamp([x, 1.5, -0.6], 0xffe0b0, 26, 10);
  for (const s of [-1, 1] as const) {
    stairs(k, s * 5.6, UNDER, 4.9, s > 0 ? "x+" : "x-", 1.2, LOW - UNDER, { m: paint("wood", 0xe4b088), rails: [s], rail: "bars", tint: GILT }); k.slab("wood", Math.min(s * 7.86, s * BOWL), Math.max(s * 7.86, s * BOWL), UNDER, LOW, 3.1, PIT + 0.01, { bevel: 0, tint: 0xe4b088 });
    stairs(k, s * 8.58, LOW, 3.12, "z-", 1.4, -LOW, { m: paint("wood", 0xe4b088) }); rail(k, [s * 7.9, LOW, 3.14], [s * 7.9, LOW, 4.26], "bars", GILT); rail(k, [s * 7.85, LOW, 3.12], [s * 7.85, 0, 1.24], "bars", GILT); k.slab("wood", Math.min(s * 7.84, s * BOWL), Math.max(s * 7.84, s * BOWL), UNDER, LOW, 1.2, 3.12, { bevel: 0, tint: 0xc49078 });
  }
  for (const [x, z, a] of [[-4, 3, 0.4], [-2.6, 2.4, 0.2], [-2.2, 3.8, 0.1], [2.2, 2.6, -0.1], [3.4, 3.2, -0.3], [4.6, 2.5, -0.5], [2.6, 4.2, -0.1], [-4.4, 4.2, 0.5]] as const) { seat(k, x, UNDER, z, a); stand(k, x + Math.sin(a) * 0.7, UNDER, z + Math.cos(a) * 0.7, a); }
  k.box("wood", 0, UNDER, 4.4, 1.2, 0.35, 1, { tint: 0x9a3a40 }); stand(k, 0, UNDER + 0.35, 4.05, Math.PI); item(k, "piano", -7.2, UNDER, 1.3, 0); k.cyl("paint", 6.6, UNDER, 2.2, 0.42, 0.5, 0.75, 18, { tint: 0xc08048 }); k.cyl("limewash", 6.6, UNDER + 0.75, 2.2, 0.5, 0.5, 0.03, 18, { solid: false }); k.cyl("paint", 7.4, UNDER, 3.1, 0.36, 0.42, 0.7, 18, { tint: 0xc08048 }); k.cyl("limewash", 7.4, UNDER + 0.7, 3.1, 0.42, 0.42, 0.03, 18, { solid: false }); for (const x of [-4.4, 0, 4.4]) k.lamp([x, UNDER + 1.9, 3.4], 0xffca90, 16, 8);
}
function stand(k: Kit, x: number, y: number, z: number, yaw: number) { k.cyl("enamel", x, y, z, 0.16, 0.02, 0.06, 6, { solid: false, tint: 0x2b3036 }); k.cyl("enamel", x, y, z, 0.014, 0.014, 1.02, 6, { solid: false, tint: 0x2b3036 }); k.box("cloth", x, y + 1.0, z, 0.46, 0.32, 0.015, { yaw: yaw + Math.PI, pitch: -0.35, solid: false, bevel: 0, tint: 0xf4ead4 }); }

/** The lighting bridge: across the whole house over the front stalls, and one jump from the chandelier. */
function lights(k: Kit) {
  const z0 = 4.6, z1 = 6.4, iron = 0x4a4038; k.slab("tread", -X, X, BRIDGE - 0.08, BRIDGE, z0, z1, { bevel: 0, tint: 0xe8d8c0 }); for (const z of [z0 + 0.05, z1 - 0.05]) k.slab("enamel", -X, X, BRIDGE - 0.36, BRIDGE - 0.02, z - 0.05, z + 0.05, { solid: false, bevel: 0, tint: iron }); for (let x = -14; x <= 14; x += 4) { for (const z of [z0 + 0.05, z1 - 0.05]) beam(k, paint("enamel", iron), [x, BRIDGE, z], [x, LID, z], 0.07); k.box("enamel", x, BRIDGE - 0.24, (z0 + z1) / 2, 0.08, 0.16, z1 - z0, { solid: false, bevel: 0, tint: iron }); }
  const front = (a: number, b: number) => rail(k, [a, BRIDGE, z0 + 0.05], [b, BRIDGE, z0 + 0.05], "iron", iron), back = (a: number, b: number) => rail(k, [a, BRIDGE, z1 - 0.05], [b, BRIDGE, z1 - 0.05], "iron", iron), sheet = (a: number, b: number, z: number) => { k.slab("shutter", a, b, BRIDGE, BRIDGE + 0.95, z - 0.03, z + 0.03, { bevel: 0, tint: 0x9a5a50 }); k.slab("enamel", a, b, BRIDGE + 0.95, BRIDGE + 1.0, z - 0.05, z + 0.05, { solid: false, bevel: 0, tint: iron }); };
  front(-X, -8.6); sheet(-8.6, -5.8, z0 + 0.05); front(-5.8, -1.2); sheet(-1.2, 1.2, z0 + 0.05); front(1.2, 5.8); sheet(5.8, 8.6, z0 + 0.05); front(8.6, X); back(-13.1, -7.4); sheet(-7.4, -4.8, z1 - 0.05); back(-4.8, -1.7); back(1.7, 4.8); sheet(4.8, 7.4, z1 - 0.05); back(7.4, 13.1); takeoff(k, [-1.5, z1 - 0.13], [1.5, z1 - 0.13], BRIDGE + 0.003);
  for (const x of [-11.6, -10, -4.6, -3, 3, 4.6, 10, 11.6]) { k.cyl("enamel", x, BRIDGE - 0.62, z0 - 0.35, 0.18, 0.15, 0.6, 12, { pitch: -Math.PI / 2 - 0.5, solid: false, tint: 0x2b2b30 }); k.cyl("lampWarm", x, BRIDGE - 0.93, z0 - 0.92, 0.14, 0.14, 0.02, 12, { pitch: -Math.PI / 2 - 0.5, solid: false }); beam(k, paint("enamel", 0x2b2b30), [x, BRIDGE - 0.1, z0], [x, BRIDGE - 0.6, z0 - 0.4], 0.05); }
  for (const s of [-1, 1] as const) { const [, , h] = stairs(k, s * 13.95, T2, 11, "z-", 1.3, BRIDGE - T2, { kind: "iron", rails: [-s as 1 | -1] }); landing(k, Math.min(s * 13.2, s * X), Math.max(s * 13.2, s * X), BRIDGE, z1 - 0.01, h + 0.02, { kind: "steel", rails: [s > 0 ? "x0" : "x1"] }); }
  for (const x of [-9, 0, 9]) k.lamp([x, BRIDGE + 2.2, 5.5], 0xffd8a0, 20, 9);
}

function foyer(k: Kit) {
  const doors = [[0, 0, 3, 2.7], [-12.1, 0, 2, 2.5], [12.1, 0, 2, 2.5], [-6.5, T1, 2, 2.4], [6.5, T1, 2, 2.4], [-6.5, T2, 2, 2.5], [6.5, T2, 2, 2.5]] as const, rose = paint("rosePlaster", 0xf0d0b8);
  skin(k, WINE, "x", FOYER + 0.2, -X, X, 0, LID, 0.4, doors.map(([at, lo, w, h]) => ({ at, w, lo, hi: lo + h }))); for (const [side, at] of [["z-", FOYER], ["z+", FOYER + 0.4]] as const) for (const [u, y, w, h] of doors) surround({ k, side, at }, u, y, w, h, { m: paint("enamel", GILT) });
  k.slab("floorTile", -X, X, -0.4, 0, FOYER, END, { bevel: 0, tint: 0xf8ecdc }); k.slab(rose.surf, -X - 0.5, X + 0.5, -0.4, LID, END, END + 0.5, { bevel: 0, tint: rose.tint });
  const h1 = (s: number): Rect => [Math.min(s * 13.2, s * X), Math.max(s * 13.2, s * X), 29.6, 33], h2 = (s: number): Rect => [Math.min(s * 11.1, s * 12.75), Math.max(s * 11.1, s * 12.75), 30.2, 33.8];
  deck(k, [-X, X, FOYER, END], T1, [h1(-1), h1(1)], paint("carpet", 0x9c3a42)); deck(k, [-X, X, FOYER, END], T2, [h2(-1), h2(1)], paint("carpet", 0x9c3a42)); k.slab("paint", -X, X, ROOF, ROOF + 0.3, FOYER, END, { bevel: 0, tint: 0xf4e2c4 });
  for (const s of [-1, 1] as const) {
    stairs(k, s * 14.05, 0, 28.6, "z+", 1.6, T1, { m: paint("marble", 0xf8ece0), rails: [s], rail: "bars", tint: GILT }); stairs(k, s * 11.9, T1, 34.6, "z-", 1.5, T1, { m: paint("marble", 0xf8ece0), kind: "open", rails: [1, -1], rail: "bars", tint: GILT });
    rail(k, [s * 13.25, T1, 29.6], [s * 13.25, T1, 33], "bars", GILT); rail(k, [s * 13.25, T1, 29.6], [s * X, T1, 29.6], "bars", GILT); rail(k, [s * 11.05, T2, 30.2], [s * 11.05, T2, 33.8], "bars", GILT); rail(k, [s * 12.8, T2, 30.2], [s * 12.8, T2, 33.8], "bars", GILT); rail(k, [s * 11.05, T2, 33.85], [s * 12.8, T2, 33.85], "bars", GILT);
  }
  // box office in the middle, so nobody can shoot in through the big doors
  k.slab("wood", -2.4, 2.4, 0, 1.05, 30.2, 31.8, { tint: 0xd8906c }); k.slab("granite", -2.5, 2.5, 1.05, 1.12, 30.1, 31.9, { tint: 0xf4e4d4, bevel: 0.02 }); k.slab("wood", -2.2, 2.2, 1.12, 2.5, 30.7, 31.3, { tint: 0xe0a07c }); for (const [side, at] of [["z-", 30.7], ["z+", 31.3]] as const) { const f: Face = { k, side, at }; for (const u of [-1.1, 1.1]) { on(f, "pane", u, 1.3, 0.01, 1.5, 0.9, 0.02); for (let i = -3; i <= 3; i++) on(f, "enamel", u + i * 0.22, 1.3, 0.03, 0.025, 0.9, 0.03, { tint: GILT }); } signboard(f, side === "z-" ? "SOLD OUT" : "TICKETS", 0, 2.3, 0.26, { board: paint("wood", 0x3a2a40), ink: 0xf4d890 }); } k.slab("wood", -2.35, 2.35, 2.5, 2.62, 30.55, 31.45, { tint: 0x6a3a2c, bevel: 0.03 });
  const back: Face = { k, side: "z-", at: END }; for (const x of [-9, -4.4, 4.4, 9]) { on(back, "enamel", x, 0.95, 0.03, 1.5, 1.7, 0.06, { tint: GILT, bevel: 0.02 }); on(back, "pane", x, 1.05, 0.07, 1.3, 1.5, 0.02); } poster(back, "dancing", 0, 1.6, 2.4); signboard(back, "TONIGHT - THE DROWNED MOON", 0, 2.45, 0.26, { board: paint("wood", 0x3a2a40), ink: 0xf4d890 });
  for (const y of [0, T1, T2]) { wainscot({ k, side: "z-", at: END }, -X, X, y); for (const s of [-1, 1]) wainscot({ k, side: s > 0 ? "x-" : "x+", at: s * X }, FOYER + 0.4, END, y); }
  for (const s of [-1, 1]) { item(k, "sofa", s * 6.6, 0, 35.9, Math.PI); k.prop("potted_plant_02", s * 8.2, 0, 35.3, 0.4); k.prop("potted_plant_02", s * 4.9, 0, 35.3, 1.4); plinth(k, s * 9.6, 0, 28.4, 0); item(k, "cabinet", s * 4.6, 0, 27.45, 0); k.box("enamel", s * 4, 0, 30.4, 0.3, 0.04, 0.3, { solid: false, tint: GILT }); k.cyl("enamel", s * 4, 0, 30.4, 0.03, 0.03, 0.95, 8, { solid: false, tint: GILT }); k.cyl("enamel", s * 4, 0, 32.4, 0.03, 0.03, 0.95, 8, { solid: false, tint: GILT }); k.cable([s * 4, 0.9, 30.4], [s * 4, 0.9, 32.4], 0.25, 0.025);
    item(k, "sofa", s * 7.6, T1, 35.9, Math.PI); plinth(k, s * 3.2, T1, 35.2, Math.PI); plinth(k, s * 9, T1, 31, Math.PI / 2); hamper(k, s * 7.6, T2, 34.8, 0.1); item(k, "sofa", s * 3, T2, 35.9, Math.PI); plinth(k, s * 8.6, T2, 30.6, Math.PI / 2); }
  const front: Face = { k, side: "z+", at: FOYER + 0.4 }; for (const y of [0, T1, T2]) { for (const x of [-14.6, -9.4, -3.4, 3.4, 9.4, 14.6]) { on(front, "enamel", x, y, 0.05, 0.26, 2.7, 0.1, { tint: GILT, bevel: 0.02 }); on(front, "paint", x, y + 0.2, 0.08, 0.14, 2.3, 0.08, { tint: 0xf4e2c4, bevel: 0.02 }); } on(front, "enamel", 0, y + (y === T2 ? 3.1 : 2.72), 0.05, X * 2, 0.08, 0.12, { tint: GILT }); }
  (["dancing", "pigeons", "tejados", "slipper"] as const).forEach((id, i) => { const x = [-7.9, -4.9, 4.9, 7.9][i]!; for (const y of [0, T1]) { if (y && Math.abs(x) > 4 && Math.abs(Math.abs(x) - 6.5) < 1.3) continue; on(front, "enamel", x, y + 1.02, 0.02, 1.02, 1.5, 0.05, { tint: GILT, bevel: 0.015 }); poster(front, id, x, y + 1.77, id === "slipper" ? 2 : id === "tejados" ? 1.45 : 1.95, 0.05); } });
  for (const x of [-9.5, -3.4, 3.4, 9.5]) for (const [y, z] of [[T1 - 0.3, 33.4], [T2 - 0.3, 31.6], [ROOF, 31.6]] as const) pendant(k, x, y, z, 0.35, 28, 0xc8a050); for (const s of [-1, 1]) pendant(k, s * 12.1, T1 - 0.3, 28.8, 0.3, 20, 0xc8a050);
}

// ---------------------------------------------------------------- the stage's side
const traps: Rect[] = [[3.6, 5.4, -5, -3.2], [-5.4, -3.6, -5, -3.2]];
function stageSide(k: Kit) {
  for (const r of around([-X, X, REARWALL, 0], traps)) k.slab("woodLight", r[0], r[1], -0.3, 0, r[2], r[3], { bevel: 0, tint: 0xe4d0b8 }); k.slab("woodLight", -BOWL, BOWL, -0.3, 0, 0, 1.2, { bevel: 0, tint: 0xe4d0b8 }); for (let x = -14.7; x < X; x += 0.42) for (const r of around([x, x + 0.012, REARWALL, 1.15], traps)) if (Math.abs(x) < BOWL || r[3] < 0) k.slab("wood", r[0], r[1], 0, 0.004, r[2], r[3], { solid: false, bevel: 0, tint: 0x6a5040 });
  for (const s of [-1, 1]) { k.slab(brick.surf, s * X, s * (X + 0.5), -0.4, FLY, BACK - 0.5, 0, { bevel: 0, tint: brick.tint }); }
  k.slab(brick.surf, -X - 0.5, X + 0.5, -0.4, FLY, BACK - 0.5, BACK, { bevel: 0, tint: brick.tint }); k.slab("concrete", -X, X, FLY, FLY + 0.3, BACK, 0, { bevel: 0, tint: 0x9a948c });
  ship(k); waves(k, -5.4, -1.1, -2.2, 0x3f8aa0); waves(k, 1.7, 6.2, -2.4, 0x3f8aa0); waves(k, -2.6, 2.9, -5.9, 0x2f6f90); waves(k, -7.4, -4.2, -6.3, 0x2f6f90);
  for (const [x, z, w, h] of [[0.2, -3.6, 1.7, 2.3], [-6.9, -3.3, 1.5, 2.1], [7.2, -4.4, 1.6, 2.5]] as const) rock(k, x, z, w, h); moon(k, 0, 10.7, -15.5, 3, FLY);
  for (const [z, h] of [[-3, 4.6], [-6.9, 4.6], [-11.2, 4.6]] as const) for (const s of [-1, 1]) flat(k, s * 9.3, z, 2.6, h, s > 0 ? 0x5a7a88 : 0x6a8078);
  // the traps: a lift stuck half way, so it's one climb down and one climb up
  for (const [a, b, c, d] of traps) { k.slab("wood", a + 0.05, b - 0.05, UNDER, -1.5, c + 0.05, d - 0.05, { tint: 0xe4bc8c, bevel: 0.01 }); for (const x of [a + 0.03, b - 0.03]) k.slab("enamel", x - 0.02, x + 0.02, UNDER, -0.02, c, c + 0.05, { solid: false, bevel: 0, tint: 0x3a4044 }); for (const [p, q, r, t] of [[a, b, c, c + 0.09], [a, b, d - 0.09, d], [a, a + 0.09, c, d], [b - 0.09, b, c, d]] as const) k.slab("limewash", p, q, 0, 0.008, r, t, { solid: false, bevel: 0, tint: 0xe8b43c }); }
  flies(k); under(k); behind(k);
  for (const [x, y] of [[-8, 5], [0, 5], [8, 5]] as const) for (const z of [-3, -10.6]) k.lamp([x, y, z], 0xc4d4ff, 58, 15); for (const s of [-1, 1]) for (const z of [-4, -11]) k.lamp([s * 12.4, 4.6, z], 0xffd8a8, 26, 10);
  for (const x of [-6, 0, 6]) k.lamp([x, 2.5, -13], 0xe4e4ff, 34, 10); for (const x of [-3, 3]) k.lamp([x, 1.4, -8.8], 0xffd8a8, 7, 5);
  for (const s of [-1, 1]) { rolls(k, s * 13.4 - 0.4, 0, -9.6, 3.6); hamper(k, s * 13.9, 0, -4.4, 1.4); hamper(k, s * 11.9, 0, -13.2, 0.3); costumes(k, s * 13.8, 0, -13.4, Math.PI / 2 + 0.1); k.prop("wooden_ladder", s * 14.6, 0, -6.4, s * 1.5); k.prop("korean_fire_extinguisher_01", s * 14.8, 0.6, -2.2, 0); }
}
/** Fly floors down each side, two bridges between them, clouds between those, and everything hung out of sight above. */
function flies(k: Kit) {
  const iron = 0x5a6068, slim = (x0: number, x1: number, z0: number, z1: number) => { k.slab("woodLight", x0, x1, T2 - 0.1, T2, z0, z1, { bevel: 0, tint: 0xe4ccb0 }); k.slab("enamel", x0, x1, T2 - 0.32, T2 - 0.1, z0 + 0.02, z1 - 0.02, { bevel: 0, tint: iron }); }, B = [[-5.4, -3.6], [-13.6, -11.8]] as const, W = 11;
  for (const s of [-1, 1]) slim(Math.min(s * W, s * X), Math.max(s * W, s * X), REARWALL, -0.8); for (const [a, b] of B) slim(-W, W, a, b);
  const r = (a: V3, b: V3) => rail(k, a, b, "iron", 0x8a4a40), sheet = (a: number, b: number, z: number) => { k.slab("wood", a, b, T2, T2 + 0.95, z - 0.04, z + 0.04, { tint: 0xc49078, bevel: 0.01 }); };
  for (const s of [-1, 1]) { const x = s * (W + 0.05); r([x, T2, -0.8], [x, T2, -3.6]); r([x, T2, -5.4], [x, T2, -7.2]); k.slab("wood", x - 0.05, x + 0.05, T2, T2 + 0.95, -9.8, -7.2, { tint: 0xc49078, bevel: 0.01 }); r([x, T2, -9.8], [x, T2, -11.8]); r([x, T2, -13.6], [x, T2, REARWALL]);
    // the pin rail, with a rope for everything overhead
    k.slab("wood", s * 14.1 - 0.08, s * 14.1 + 0.08, T2 + 0.9, T2 + 1.02, -14.6, -8, { solid: false, tint: 0xd49c74 }); for (const z of [-14.4, -11.3, -8.2]) k.box("wood", s * 14.1, T2, z, 0.14, 0.95, 0.14, { tint: 0xd49c74 }); for (let i = 0; i < 16; i++) { const z = -14.3 + i * 0.4; k.cyl("wood", s * 14.1, T2 + 0.75, z, 0.02, 0.025, 0.5, 6, { solid: false, tint: 0xd0a878 }); k.cable([s * 14.1, T2 + 0.95, z], [s * 14.3, FLY - 0.6, z], 0, 0.013); if (i % 2) k.sack("cloth", s * 14.12, T2 + 0.42, z, 0.14, 0.42, 0.2, 1.57, 0xd8bc90); } hamper(k, s * 12.6, T2, -7.2, 0.2); }
  // bridge rails: open where the clouds are, boarded where somebody might want to hold
  const [f, g] = B; r([-W, T2, f[1] - 0.05], [-8.2, T2, f[1] - 0.05]); sheet(-8.2, -5.6, f[1] - 0.05); r([-2.4, T2, f[1] - 0.05], [2.4, T2, f[1] - 0.05]); sheet(5.6, 8.2, f[1] - 0.05); r([8.2, T2, f[1] - 0.05], [W, T2, f[1] - 0.05]); r([-W, T2, g[0] + 0.05], [-5.6, T2, g[0] + 0.05]); r([-2.4, T2, g[0] + 0.05], [2.4, T2, g[0] + 0.05]); r([5.6, T2, g[0] + 0.05], [W, T2, g[0] + 0.05]);
  for (const z of [f[0] + 0.05, g[1] - 0.05]) { r([-W, T2, z], [-5.9, T2, z]); r([-2.5, T2, z], [-1.4, T2, z]); sheet(-1.4, 1.4, z); r([1.4, T2, z], [2.5, T2, z]); r([5.9, T2, z], [W, T2, z]); for (const s of [-1, 1]) takeoff(k, [s * 4.2 - 1.4, z], [s * 4.2 + 1.4, z], T2 + 0.003); }
  // tall boards behind each landing, or a slide off a cloud would carry on over the far rail
  for (const z of [f[1] - 0.05, g[0] + 0.05]) for (const s of [-1, 1]) { const [a, b] = [Math.min(s * 2.4, s * 5.6), Math.max(s * 2.4, s * 5.6)]; k.slab("wood", a, b, T2, T2 + 2.4, z - 0.03, z + 0.03, { tint: 0x5a7a98, bevel: 0.01 }); for (const x of [a + 0.05, (a + b) / 2, b - 0.05]) k.slab("woodLight", x - 0.05, x + 0.05, T2, T2 + 2.4, z - 0.07, z + 0.07, { solid: false, bevel: 0, tint: 0xd8b080 }); }
  for (const s of [-1, 1]) cloud(k, s * 4.2, T2, -8.6, 3.4, 2.6, FLY); cloudlet(k, -7.8, 9.6, -7, 1); cloudlet(k, 3.2, 9.6, -14.6, 1.3); cloudlet(k, 8, 11.4, -4, 1.1);
  // cloths flown out, on battens, and the grid they hang from
  for (const [z, y, t, w] of [[-2.2, 11, 0x8c3a40, 9], [-6.6, 12.4, 0x4a6a88, 8], [-10.4, 13.6, 0x7a9a78, 8.6], [-14.2, 14, 0xd0b888, 7]] as const) { k.slab("cloth", -w, w, y, FLY - 1.4, z - 0.02, z + 0.02, { solid: false, bevel: 0, tint: t }); for (const h of [y, FLY - 1.4]) k.slab("enamel", -w - 0.3, w + 0.3, h - 0.04, h + 0.04, z - 0.04, z + 0.04, { solid: false, bevel: 0, tint: 0x9aa0a6 }); for (const x of [-w, -w / 2, 0, w / 2, w]) k.cable([x, FLY - 1.4, z], [x, FLY - 0.4, z], 0, 0.014); } for (let x = -12; x <= 12; x += 3) k.slab("enamel", x - 0.08, x + 0.08, FLY - 0.5, FLY - 0.3, REARWALL, -0.8, { solid: false, bevel: 0, tint: iron });
  for (const [z, n] of [[-3.3, 7], [-11.5, 7]] as const) for (let i = 0; i < n; i++) { const x = -9 + (18 * i) / (n - 1); k.box("enamel", x, T2 - 0.62, z, 0.8, 0.26, 0.3, { solid: false, bevel: 0.02, tint: 0x2b2b30 }); k.box("lampCool", x, T2 - 0.64, z, 0.66, 0.03, 0.22, { solid: false, bevel: 0 }); }
  for (const s of [-1, 1]) for (const z of [-3, -9.5]) k.lamp([s * 12.6, T2 + 2.6, z], 0xffdcb8, 40, 12); for (const x of [-5, 5]) for (const z of [-4.5, -12.7]) k.lamp([x, T2 + 2.8, z], 0xc4d4ff, 42, 13);
}
function cloudlet(k: Kit, x: number, y: number, z: number, s: number) { for (const [a, b, r] of [[-0.9, 0, 0.6], [0, 0.25, 0.8], [0.9, 0, 0.55]] as const) k.cyl("paint", x + a * s, y + b * s, z + a * 0.03, r * s, r * s, 0.05, 18, { pitch: Math.PI / 2, solid: false, tint: a ? 0xe4e8f4 : 0xfafaff }); for (const e of [-0.8, 0.8]) k.cable([x + e * s, y + 0.3, z], [x + e * s, FLY - 0.4, z], 0, 0.013); }
/** Under the stage: posts, the trap lifts, the wave machine, and dead scenery. */
function under(k: Kit) {
  for (const s of [-1, 1]) { k.slab(brick.surf, s * BOWL, s * (BOWL + 0.3), UNDER - 0.3, -0.3, REARWALL - 0.3, 0, { bevel: 0, tint: brick.tint }); k.slab(brick.surf, Math.min(s * 0.95, s * BOWL), Math.max(s * 0.95, s * BOWL), UNDER - 0.3, -0.3, REARWALL - 0.3, REARWALL, { bevel: 0, tint: brick.tint }); k.slab(brick.surf, s * 0.95, s * 1.25, UNDER - 0.3, -0.02, -21.6, REARWALL, { bevel: 0, tint: brick.tint }); }
  k.slab("concrete", -1, 1, UNDER - 0.3, UNDER, -21.6, REARWALL, { bevel: 0, tint: 0xc8c0b4 }); stairs(k, 0, UNDER, -17.2, "z-", 1.9, -UNDER, { m: paint("concrete", 0xd8d0c4) }); for (const s of [-1, 1]) rail(k, [s * 1.1, 0, -21.3], [s * 1.1, 0, -18.2], "iron"); rail(k, [-1.1, 0, -18.15], [1.1, 0, -18.15], "iron");
  for (const x of [-7, -2.3, 2.3, 7]) for (const z of [-1.6, -7, -12.4]) { k.box("wood", x, UNDER, z, 0.22, 2.6, 0.22, { tint: 0xd8ac80, bevel: 0.01 }); for (const e of [-1, 1]) beam(k, black, [x, -1, z], [x + e * 0.8, -0.35, z], 0.1); } for (const z of [-1.6, -7, -12.4]) k.slab("wood", -BOWL, BOWL, -0.56, -0.3, z - 0.12, z + 0.12, { solid: false, bevel: 0, tint: 0xd8ac80 });
  // whitewashed overhead, the only thing that makes it bright enough to work in
  for (const q of around([-BOWL, BOWL, REARWALL, 0], traps)) k.slab("paint", q[0], q[1], -0.32, -0.3, q[2], q[3], { solid: false, bevel: 0, tint: 0xf0e8d8 });
  // the drum that makes the waves go, belts and all
  k.cyl("wood", -1.6, UNDER + 1.0, -9.6, 0.75, 0.75, 3.2, 16, { roll: -Math.PI / 2, tint: 0xe4b488 }); for (const x of [-1.7, 1.7]) { k.box("wood", x, UNDER, -9.6, 0.16, 1.5, 0.9, { tint: 0xb89070 }); k.cyl("enamel", x + 0.1 * Math.sign(x), UNDER + 1, -9.6, 0.9, 0.9, 0.06, 20, { roll: -Math.PI / 2, solid: false, tint: 0x8a4a40 }); }
  hamper(k, -8.3, UNDER, -4, 1.5); hamper(k, 8.2, UNDER, -9, 1.4); hamper(k, -5.4, UNDER, -14.8, 0.2); hamper(k, -5.4, UNDER + 0.9, -14.9, 0.5); rolls(k, 5.6, UNDER, -15.4, 3.6); costumes(k, -6.4, UNDER, -9.6, Math.PI / 2); item(k, "crates", 8.9, UNDER, -13.4, -Math.PI / 2); item(k, "shelves", -BOWL, UNDER, -12, Math.PI / 2); item(k, "shelves", BOWL, UNDER, -5, -Math.PI / 2); k.prop("horse_statue_01", 0.6, UNDER + 1.8, -9.5, 0.4);
  for (const [x, z] of [[-4.6, -1], [4.6, -7], [-4.6, -8.6], [4.6, -12.6], [0, -5], [0, -14.4], [-7.6, -14], [7.6, -1.6]] as const) { k.cyl("enamel", x, -0.62, z, 0.13, 0.05, 0.16, 10, { solid: false, tint: 0x2b3036 }); k.cyl("lampAmber", x, -0.68, z, 0.05, 0.07, 0.08, 8, { solid: false }); k.lamp([x, UNDER + 1.25, z], 0xffd4a0, 18, 8); } k.lamp([0, UNDER + 1.7, -17], 0xffc080, 9, 6);
}
/** Behind the back wall: dressing rooms, wardrobe over them, and the loft over that. */
function behind(k: Kit) {
  const doors = [[0, 0, 3.2, 2.7], [-11.4, 0, 2.4, 2.7], [11.4, 0, 2.4, 2.7], [-5.5, T1, 2, 2.4], [5.5, T1, 2, 2.4]] as const, room = paint("limewash", 0xc8dcd0), lid = paint("paint", 0xdcd8c8), well: Rect = [-0.95, 0.95, -21.3, -18.2];
  skin(k, paint("limewash", 0x5a7a98), "x", REARWALL - 0.15, -X, X, 0, T2 - 0.02, 0.3, doors.map(([at, lo, w, h]) => ({ at, w, lo, hi: lo + h }))); for (const [u, y, w, h] of doors) for (const [side, at] of [["z+", REARWALL], ["z-", REARWALL - 0.3]] as const) surround({ k, side, at }, u, y, w, h, { m: paint("wood", 0x4a5a70) });
  // night sky painted on it, lighter toward the sea
  const f: Face = { k, side: "z+", at: REARWALL }; for (let i = 0; i < 44; i++) { const u = k.rand(-14, 14), y = k.rand(2.9, 5.8); if (doors.some(([a, lo, w, h]) => Math.abs(u - a) < w / 2 + 0.4 && y > lo - 0.3 && y < lo + h + 0.4)) continue; on(f, "paint", u, y, 0.012, 0.09, 0.09, 0.02, { tint: 0xf4ecc8, ...{ roll: 0.785 } }); } for (const [a, b] of [[-14.9, -12.8], [-10, -1.8], [1.8, 10], [12.8, 14.9]] as const) { on(f, "paint", (a + b) / 2, 0, 0.01, b - a, 1.3, 0.02, { tint: 0x2f6080 }); on(f, "paint", (a + b) / 2, 1.3, 0.01, b - a, 0.12, 0.024, { tint: 0xb8d8e0 }); }
  // the painters' balcony, and a gangplank from it down to the ship
  landing(k, -7.4, 7.4, T1, REARWALL + 0.02, -14.7, { kind: "wood", legs: 0 }); rail(k, [-7.36, T1, -14.74], [1.3, T1, -14.74], "wood"); rail(k, [2.7, T1, -14.74], [7.36, T1, -14.74], "wood"); for (const s of [-1, 1]) rail(k, [s * 7.36, T1, -14.74], [s * 7.36, T1, REARWALL], "wood");
  { const a: V3 = [2, T1, -14.72], b: V3 = [2, DECK, -10.15]; stairsless(k, a, b); }
  for (const r of around([-X, X, BACK, REARWALL], [well])) k.slab("concrete", r[0], r[1], -0.3, 0, r[2], r[3], { bevel: 0, tint: 0xd0c4b4 });
  const h1 = (s: number): Rect => [Math.min(s * 13.2, s * X), Math.max(s * 13.2, s * X), -21.6, -18.2], h2 = (s: number): Rect => [Math.min(s * 11.1, s * 12.75), Math.max(s * 11.1, s * 12.75), -25, -21.4];
  deck(k, [-X, X, BACK, REARWALL - 0.3], T1, [h1(-1), h1(1)], paint("woodLight", 0xd8b898), lid); deck(k, [-X, X, BACK, REARWALL], T2, [h2(-1), h2(1)], paint("woodLight", 0xc8a888), lid); rail(k, [-W2, T2, REARWALL + 0.05], [-3.6, T2, REARWALL + 0.05], "iron", 0x8a4a40); k.slab("wood", -3.6, 3.6, T2, T2 + 0.95, REARWALL - 0.02, REARWALL + 0.08, { tint: 0xc49078, bevel: 0.01 }); rail(k, [3.6, T2, REARWALL + 0.05], [W2, T2, REARWALL + 0.05], "iron", 0x8a4a40);
  for (const s of [-1, 1] as const) {
    stairs(k, s * 14.05, 0, -17.2, "z-", 1.6, T1, { rails: [-s as 1 | -1] }); stairs(k, s * 11.9, T1, -25.8, "z+", 1.5, T1, { kind: "open", rails: [1, -1] });
    rail(k, [s * 13.25, T1, -21.6], [s * 13.25, T1, -18.2], "iron"); rail(k, [s * 13.25, T1, -18.2], [s * X, T1, -18.2], "iron"); for (const x of [11.05, 12.8]) rail(k, [s * x, T2, -25], [s * x, T2, -21.4], "iron"); rail(k, [s * 11.05, T2, -25.05], [s * 12.8, T2, -25.05], "iron");
    k.wall(room.surf, "z", s * 6.4, BACK, -18.6, 0, T1 - 0.3, 0.2, [{ at: -23.6, w: 2, h: 2.4 }], { tint: room.tint }); for (const e of ["x-", "x+"] as const) surround({ k, side: e, at: s * 6.4 + (e === "x+" ? 0.1 : -0.1) }, -23.6, 0, 2, 2.4, { m: paint("wood", 0xb89070) });
    for (const x of [8.2, 9.8]) vanity(k, s * x, 0, BACK, 0); seat(k, s * 8.2, 0, BACK + 1.1, Math.PI); costumes(k, s * 7.1, 0, -20.2, Math.PI / 2); hamper(k, s * 10.6, 0, -18.4, 0.3);
    for (const x of [2, 4.4]) costumes(k, s * x, T1, -24.6, 0.1); vanity(k, s * 7, T1, BACK, 0); vanity(k, s * 8.6, T1, BACK, 0); item(k, "shelves", s * 4.6, T1, BACK, 0); costumes(k, s * 8.4, T1, -20.4, 1.4); hamper(k, s * 2.4, T1, -18.4, 0.2); item(k, "bench", s * 1.4, T1, BACK, 0);
    rolls(k, s * 7.4 - 0.4, T2, -25.6, 4); hamper(k, s * 9.2, T2, -18, 0.4); hamper(k, s * 4.4, T2, -20.6, 1.1); k.prop("wooden_crate_02", s * 2.2, T2, -23, 0.4); k.prop("wooden_crate_01", s * 2.3, T2 + 0.45, -23, 0.9); costumes(k, s * 13.8, T2, -23.6, 1.6); item(k, "shelves", s * 3.4, T2, BACK, 0); flat2(k, s * 9.6, T2, BACK + 0.3);
    for (const [x, y, z] of [[3.4, T1 - 0.3, -24.4], [9.4, T1 - 0.3, -22.4], [4, T2 - 0.3, -21], [10, T2 - 0.3, -19]] as const) pendant(k, s * x, y, z, 0.3, 26, 0x4a7a70); k.lamp([s * 6, T2 + 2.6, -21.4], 0xffd0a0, 34, 13); k.lamp([s * 3.4, 1.7, -20], 0xffe4c0, 22, 9); k.lamp([s * 3, T1 + 1.6, -19], 0xffe4c0, 16, 9); k.lamp([s * 13, 2, -24.6], 0xffd8a8, 14, 7);
  }
  const inner: Face = { k, side: "z-", at: REARWALL - 0.3 }; for (const y of [0, T1]) { on(inner, "paint", 0, y + 2.62, 0.02, X * 2, 0.08, 0.04, { tint: 0xe0b458 }); for (const [h, r, t] of [[2.5, 0.07, 0x9a5a48], [2.36, 0.045, 0x8a9aa0]] as const) for (const [a, b] of y ? [[-15, -6.7], [-4.3, 4.3], [6.7, 15]] : [[-15, -12.8], [-10, -1.8], [1.8, 10], [12.8, 15]]) on(inner, "enamel", (a! + b!) / 2, y + h, r + 0.04, b! - a!, r * 2, r * 2, { tint: t }); }
  for (const [x, y] of [[-8.4, 0], [8.4, 0], [-3.6, 0], [3.6, 0], [0, T1], [-9.4, T1], [9.4, T1]] as const) { on(inner, "wood", x, y + 0.95, 0.03, 1.9, 1.15, 0.05, { tint: 0xc09068 }); for (let i = 0; i < 9; i++) on(inner, "cloth", x - 0.7 + (i % 5) * 0.35, y + 1.02 + Math.floor(i / 5) * 0.54, 0.062, 0.24, k.rand(0.3, 0.42), 0.006, { tint: k.pick([0xf4ead4, 0xf0d890, 0xd8e4e8, 0xe8b0a0]) }); } for (const x of [-5, 5]) item(k, "bench", x, 0, REARWALL - 0.33, Math.PI);
  item(k, "lockers", -2.6, 0, BACK, 0); item(k, "sofa", 0, 0, BACK, 0); item(k, "lockers", 2.6, 0, BACK, 0); signboard({ k, side: "z-", at: REARWALL - 0.3 }, "SILENCE", 0, 2.78, 0.22, { board: paint("wood", 0xa83238) }); signboard({ k, side: "z+", at: BACK }, "MIND THE SEA", 0, 2.1, 0.28, { board: paint("wood", 0x2f5a70) }); poster({ k, side: "z+", at: BACK }, "nobody", 5.4, 1.5, 1.4);
}
const W2 = 11;
function stairsless(k: Kit, a: V3, b: V3) { plank(k, a, b); for (const e of [-0.56, 0.56]) rail(k, [a[0] + e, a[1], a[2]], [b[0] + e, b[1], b[2]], "rope"); }
function plank(k: Kit, a: V3, b: V3) { const n = 12; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; k.box("wood", a[0], a[1] + (b[1] - a[1]) * t + 0.0, a[2] + (b[2] - a[2]) * t, 1.0, 0.03, 0.05, { solid: false, bevel: 0, tint: 0x8a6448 }); } beam(k, pine, a, b, 1.2, 0.1, true); }
/** Old flats leaning on the wall of the loft. */
function flat2(k: Kit, x: number, y: number, z: number) { for (const [e, t, w] of [[0, 0x7a9a78, 2.2], [0.14, 0xc08a68, 1.8], [0.28, 0x5a7a98, 2]] as const) { k.box("cloth", x + e, y, z + e + 0.1, w, 2.9, 0.05, { pitch: -0.08, solid: false, bevel: 0, tint: t }); } }

function build(k: Kit) {
  house(k); stageSide(k);
  // out of bounds: only solid walls ever stop anybody, so this just catches bugs
  for (const s of [-1, 1]) { k.clip(Math.min(s * (X + 0.4), s * (X + 3)), Math.max(s * (X + 0.4), s * (X + 3)), -5, 22, BACK - 3, END + 3); } k.clip(-X - 3, X + 3, -5, 22, BACK - 3, BACK - 0.4); k.clip(-X - 3, X + 3, -5, 22, END + 0.4, END + 3); k.clip(-X - 1, X + 1, FLY + 0.2, 22, BACK - 1, 0); k.clip(-X - 1, X + 1, LID + 0.2, 22, 0, FOYER); k.clip(-X - 1, X + 1, ROOF + 0.2, 22, FOYER, END + 1);
  fights();
}

// ---------------------------------------------------------------- bots
function fights() {
  const far = { marksman: true }, box = curve(0.75);
  // the house: boxes, gallery, bridge, stalls, the walk
  for (const [i, y] of [[1, T1], [6, T1], [10, T1], [14, T1], [17, T1], [4, T2], [9, T2], [12, T2], [19, T2]] as const) { const [x, z] = box[i]!, c = curve(2.6)[i]!; plan.post([c[0], y, c[1]], [x, y, z], y === T2 ? far : {}); }
  plan.post([-6.4, BRIDGE, 5.8], [-4.4, BRIDGE, 5.3], far); plan.post([6.4, BRIDGE, 5.8], [4.6, BRIDGE, 5.3], far);
  plan.row(0, {}, [-12, 15.2, -11.4, 13.6], [12, 15.2, 11.4, 13.6], [-12.6, 6, -11.4, 4.4], [12.6, 6, 11.4, 4.4], [-1.6, 28, -0.6, 26.6], [6.8, 22.6, 7.6, 21]);
  plan.post([0, rake(13.3), 13.3], [0, rake(11.6), 11.6]); plan.post([7.8, rake(15), 15], [7.8, rake(13), 13]); plan.post([-7.8, rake(17), 17], [-7.8, rake(15), 15]); plan.post([3, UNDER, 3.6], [1, UNDER, 4.0 - 0.9], {});
  // the stage: waves, ship, wings, bridges, traps
  plan.row(0, {}, [-3.4, -3.1, -0.7, -2.6], [4, -2.9 + 0.0, 1.2, -2.6], [0, -6.8, 3.4, -6.4], [-9.4, -4, -7.4, -3.6], [9.4, -4, 7.4, -3.6], [-9.4, -12.2, -7.4, -12], [9.4, -12.2, 7.4, -12], [-12.6, -17.4, -11.6, -15.6], [12.6, -17.4, 11.6, -15.6]);
  plan.row(DECK, far, [-2.6, -9.4, -2.4, -8], [2.6, -9.4, 2.4, -8]); plan.row(T2, far, [-7, -4.9, -7, -4.3], [7, -4.9, 7, -4.3], [0, -13.2, 0, -12.4], [-12.6, -8.6, -11.7, -8.6], [12.6, -8.6, 11.7, -8.6]); plan.row(T2, {}, [-2, -17.4, -2, -16.5], [2, -17.4, 2, -16.5]); plan.row(T1, {}, [-5.8, -17.4, -5.4, -15.4], [5.8, -17.4, 5.4, -15.4]); plan.row(UNDER, {}, [-3.4, -8, -2.8, -5.4]);
}
const lanes: V3[][] = [
  [[-5, 0, 33.6], [-3.4, 0, 29.6], [0, 0, 28.4], [0, 0, 24], [0, rake(18), 18], [0, rake(13.3), 13.3], [7.8, rake(13.3), 13.3], [8.4, LOW, 5], [8.58, 0, 0.8], [5.6, 0, -0.4], [6.8, 0, -5], [7.2, 0, -11.6], [0, 0, -15], [0, 0, -17], [3.6, 0, -19], [3.4, 0, -24]],
  [[-8, 0, 33], [-12.1, 0, 28.4], [-12.1, 0, 25], [-12, 0, 14], [-12.4, 0, 3], [-13, 0, 1], [-13, 0, -1.8], [-11.8, 0, -6], [-11.6, 0, -11.6], [-11.4, 0, -17], [-10, 0, -22], [-8.6, 0, -24.4]],
  [[8, 0, 33], [12.1, 0, 28.4], [12.1, 0, 25], [12, 0, 14], [12.4, 0, 3], [13, 0, 1], [13, 0, -1.8], [11.8, 0, -6], [11.6, 0, -11.6], [11.4, 0, -17], [10, 0, -22], [8.6, 0, -24.4]],
  [[4, 0, 29.6], [0, 0, 28.4], [0, 0, 24], [-7.8, 0, 20.6], [-7.8, rake(13.3), 13.3], [-8.4, LOW, 5], [-5.2, UNDER, 4.9], [0, UNDER, 2.4], [0, UNDER, -1], [0, UNDER, -7.4], [3.4, UNDER, -11], [0, UNDER, -14], [0, UNDER, -17], [0, 0, -22], [-3.4, 0, -24]],
  [[11, 0, 29.4], [14, 0, 28.4], [14, T1, 33.6], [12, T1, 35], [12, T2, 29.4], [6.5, T2, 28.6], [6.5, T2, 25.4], [12.8, T2, 18], [12, T2, 8], [13, T2, 1], [13, T2, -1.8], [12.4, T2, -9], [12.4, T2, -17.6], [9.8, T2, -20.4], [11.9, T2, -20.8], [11.9, T1, -26.2], [14, T1, -22.4], [14, 0, -16.8], [11, 0, -19], [9, 0, -23]],
  [[-11, 0, 29.4], [-14, 0, 28.4], [-14, T1, 33.6], [-8, T1, 32], [-6.5, T1, 28.4], [-6.5, T1, 25.4], [-12.8, T1, 18], [-12.8, T1, 22], [-6.5, T1, 25.4], [-6.5, T1, 28.4], [-9, T1, 33.8], [-12, T1, 35], [-12, T2, 29.4], [-6.5, T2, 28.6], [-6.5, T2, 25.4], [-12.8, T2, 18], [-12, T2, 8], [-13, T2, -1.8], [-12.4, T2, -4.5], [0, T2, -4.5], [12.4, T2, -4.5], [12.4, T2, -12.7], [0, T2, -12.7], [-12.4, T2, -12.7], [-12.4, T2, -17.6], [-11.9, T2, -20.8], [-11.9, T1, -26.2], [-5.5, T1, -19], [-5.5, T1, -15.4], [2, T1, -15.3], [2, DECK, -9.4], [5, DECK, -9.6], [9, 0, -9.6], [11.4, 0, -14], [11.4, 0, -17], [9, 0, -23]],
];
const opera: MapPlan = {
  id: "curtaincall", sound: { music: "souk", bed: "annex", space: { open: { ir: "ir_hall", wet: 0.3 }, shut: { ir: "ir_hall", wet: 0.38 } } },
  bounds: { min: [-15, -4.3, -27], max: [15, 13.2, 36] },
  sky: { ...MOODS.indoorWarm.sky, sunColor: [0.4, 0.4, 0.5] }, look: { ...MOODS.indoorWarm.look, exposure: 1.12, shafts: 0.3, fogTint: [1.02, 1, 0.98], gain: [0.98, 1, 1.06], saturation: 1 },
  wide: { cell: 0.5, roof: 9.6, reach: 1, snipers: 2 }, uniform: { enemy: 0xd8a030, friend: 0x3f8a9c },
  lanes, spawns: plan.spawns([[-8.6, 0, 33.8], [-5.6, 0, 33.4], [-3.4, 0, 34.6], [0, 0, 34.2], [3.4, 0, 34.6], [5.6, 0, 33.4], [8.6, 0, 33.8], [-10.4, 0, 31.4]], [[-9.4, 0, -24.8], [-8.6, 0, -21.6], [-4.6, 0, -25], [-2.6, 0, -23.4], [2.6, 0, -23.4], [4.6, 0, -25], [8.6, 0, -21.6], [9.4, 0, -24.8]]),
  posts: plan.posts, menu: { pos: [0, 8.6, 24], look: [0, 4, -6] },
  ambience: [{ cue: "creak", at: [0, 8, -8], radius: 18, gain: 0.55 }, { cue: "creak", at: [0, 9, 11], radius: 12, gain: 0.35 }, { cue: "waves", at: [0, -1.6, -9.6], radius: 9, gain: 0.3 }, { cue: "aircon", at: [0, 3, 32], radius: 12, gain: 0.25 }],
  build: (k) => plan.build(k, build),
};
export default opera;
