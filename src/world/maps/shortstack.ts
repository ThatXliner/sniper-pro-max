import type { Kit, MapPlan } from "../kit";
import { CAN_H, CAN_W, FT20, FT40, letters, paint as spray, rod, shade, textWidth } from "../steelwork";
import { skyline } from "../parts/buildings";
import { IRON, barrier, beam, paint, pole, type Dir, type V2, type V3 } from "../parts/forms";
import { lit } from "../parts/moods";
import { Plan } from "../parts/plan";
import { boxTruck } from "../parts/vehicles";
import { landing, rail, stairs, takeoff } from "../parts/ways";
import { barrels, barriers, crates, lampPost, level, pallet } from "../parts/yard";
import { container, type Box } from "./shortstack/box";

/*
 * The corner of a container yard, with a straddle carrier parked over the middle of it and a bin still hanging from its hoist.
 * Everything is laid out for the south side (z > 0) and turned half way round for the north. Box tops are one, two or three boxes up.
 * Ways over: the keyhole (through a box, under the carrier, through the other box), the fence lane on each side, the tops and the hanging bin, and the stairs up to the carrier's deck.
 * The loop on the tops, all of it by jumping: porch, shed row, step, elbow, tower, screen, runner, stair, spine, deck.
 */
const plan = new Plan("turn"), T1 = CAN_H, T2 = CAN_H * 2, T3 = CAN_H * 3, DECK = 9, BIN = 2.62, SIDE = 22.6, END = 32, HALF = CAN_W / 2;
const HAZARD = 0xe2a92c, FRAME = 0xd9622b;

const WARM = [0xb5452f, 0xc9692e, 0xd8a03a, 0x8f3a2c, 0xcfc6b2, 0xa85a3a], COOL = [0x2c6f7c, 0x3a88a0, 0x2f5578, 0x5a9a8c, 0xc9d2d0, 0x3f6f9c];
/** Colour `i` of whichever side is being drawn, so you can tell which half you're in from any box. */
const hue = (i: number) => plan.by(WARM, COOL)[i % 6]!;

function half(k: Kit) { floor(k); boxes(k); climb(k); yard(k); home(k); fights(); }

// ---------------------------------------------------------------- boxes
function boxes(k: Kit) {
  const can = (x: number, z: number, L: number, axis: "x" | "z", tier: number, c: Box) => container(k, x, tier * CAN_H, z, L, axis, c);
  // the porch: run through it to the keyhole, or along the top and out over the gap to the bin
  can(0, 11.83, FT20, "z", 0, { tint: hue(2), open: true });
  // shed row, open at both ends, with a step on its far half
  can(-9.5, 10.42, FT40, "x", 0, { tint: hue(0), brand: plan.by("SLOWTIDE", "OH WELL"), open: true }); can(-12.56, 10.42, FT20, "x", 1, { tint: hue(4) });
  // the elbow, and the tower that answers the carrier
  can(-17.2, 15.33, FT20, "z", 0, { tint: hue(1), open: true, covered: true }); can(-17.2, 15.33, FT20, "z", 1, { tint: hue(3) });
  can(-8.2, 18.7, FT40, "x", 0, { tint: hue(3), brand: plan.by("NOT OURS", "NOT MINE"), covered: true }); can(-8.2, 18.7, FT40, "x", 1, { tint: hue(2), covered: true }); can(-8.2, 18.7, FT40, "x", 2, { tint: hue(0), brand: plan.by("PAPRIKA", "HERRING") });
  // the screen in front of home, with a way along inside it
  can(8.1, 19.3, FT40, "x", 0, { tint: hue(5), open: true, covered: true }); can(8.1, 19.3, FT40, "x", 1, { tint: hue(1), brand: plan.by("TUNDRA", "GULL") });
  // the runner by the fence, with timber down its far side to stop anybody who comes in fast
  for (const z of [16.3, 18.3, 20.3]) timber(k, 17.98, T1, z); can(17.22, 18.26, FT20, "z", 0, { tint: hue(4), open: true });
  // the spine beside the carrier, and the box its stair goes over
  can(7.2, 6.5, FT40, "z", 0, { tint: hue(0), covered: true }); can(7.2, 6.5, FT40, "z", 1, { tint: hue(5), brand: plan.by("KELP", "MOTH") }); can(8.58, 13.9, FT20, "x", 0, { tint: hue(2) });

  const y = T1 + 0.012, yy = T2 + 0.012, yyy = T3 + 0.012;
  takeoff(k, [-1, 8.85], [1, 8.85], y); takeoff(k, [-1.17, 9.4], [-1.17, 11.4], y); takeoff(k, [-3.46, 9.4], [-3.46, 11.4], y); // porch to bin, porch to shed row and back
  takeoff(k, [-14.9, 17.6], [-14.9, 17.7], yyy); takeoff(k, [-2.16, 18.2], [-2.16, 19.8], yyy); takeoff(k, [2.06, 18.2], [2.06, 20.4], yy); // tower to screen
 
  for (const [x, z] of [[-9.4, 18.1], [-6.2, 19.2]] as const) strapped(k, x, T3, z);
  strapped(k, 7.4, T2, 9.4); strapped(k, 9.4, T2, 19.7);
}
/** A banded pack of planks, waist high. */
function timber(k: Kit, x: number, y: number, z: number) {
  k.slab("woodLight", x - 0.4, x + 0.4, y + 0.08, y + 1, z - 0.92, z + 0.92, { tint: 0xe0cca8, bevel: 0.01 }); for (let i = 1; i < 6; i++) k.slab("wood", x - 0.406, x + 0.406, y + 0.08 + i * 0.153, y + 0.092 + i * 0.153, z - 0.926, z + 0.926, { solid: false, bevel: 0, tint: 0x6a5038 });
  for (const e of [-0.6, 0.6]) { k.slab("wood", x - 0.4, x + 0.4, y, y + 0.08, z + e - 0.05, z + e + 0.05, { solid: false, bevel: 0, tint: 0x9a7a58 }); k.slab("rubber", x - 0.41, x + 0.41, y + 0.08, y + 1.008, z + e - 0.02, z + e + 0.02, { solid: false, bevel: 0 }); }
}
/** Dunnage somebody left on a roof: knee cover, sheeted and strapped down. */
function strapped(k: Kit, x: number, y: number, z: number) {
  k.slab("wood", x - 0.75, x + 0.75, y, y + 0.14, z - 0.45, z + 0.45, { solid: false, tint: 0xb89a78, bevel: 0 }); k.slab("cloth", x - 0.7, x + 0.7, y + 0.14, y + 0.95, z - 0.42, z + 0.42, { tint: plan.by(0x4f6a58, 0x8a6a4a), bevel: 0.05 });
  for (const e of [-0.35, 0.35]) k.slab("rubber", x + e - 0.03, x + e + 0.03, y + 0.1, y + 0.962, z - 0.432, z + 0.432, { solid: false, bevel: 0, tint: HAZARD });
}

// ---------------------------------------------------------------- the stairs to the deck
function climb(k: Kit) {
  const iron = { kind: "iron", tint: IRON } as const;
  stairs(k, 7.2, 0, 15.9, "x+", 1.2, T1, { ...iron, rails: [1, -1] });
  landing(k, 10.9, 11.62, T1, 15.14, 16.5, { rails: ["z1"], legs: 0 }); landing(k, 11.62, 13.2, T1, 12.68, 17.5, { rails: ["z0", "z1"], legs: 0 }); rail(k, [13.17, T1, 12.7], [13.17, T1, 15.1], "iron"); rail(k, [11.65, T1, 16.5], [11.65, T1, 17.5], "iron"); takeoff(k, [13.15, 15.3], [13.15, 17.3], T1);
  stairs(k, 11.5, T1, 14.4, "x-", 1.2, T1, { ...iron, rails: [1, -1] });
  landing(k, 5.98, 7.8, T2, 12.62, 15.1, { rails: ["x0", "z1"], legs: T1 }); rail(k, [7.8, T2, 12.66], [7.8, T2, 13.8], "iron");
  // over the gap to the carrier and up its flank
  landing(k, 3.3, 5.98, T2, 3.2, 4.5, { rails: ["z1", "x0"] }); rail(k, [4.55, T2, 3.24], [5.98, T2, 3.24], "iron"); for (const z of [3.4, 4.3]) beam(k, paint("shipPaint", FRAME), [2.8, T2 - 1.3, z], [4.6, T2 - 0.12, z], 0.1, 0.12);
  stairs(k, 3.9, T2, 3.2, "z-", 1.1, DECK - T2, { ...iron, rails: [1, -1] }); landing(k, 3.1, 4.5, DECK, -3.5, -2.2, { rails: ["x1", "z0"] }); beam(k, paint("shipPaint", FRAME), [2.8, DECK - 1.3, -2.9], [4.4, DECK - 0.1, -2.9], 0.12, 0.14);
}

// ---------------------------------------------------------------- the carrier
function carrier(k: Kit) {
  const s = "shipPaint", dark = shade(FRAME, 0.62), b = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tint = FRAME, solid = true) => k.slab(s, x0, x1, y0, y1, z0, z1, { tint, bevel: 0.03, solid });
  for (const e of [-1, 1]) {
    const X = (a: number, c: number): [number, number] => [Math.min(e * a, e * c), Math.max(e * a, e * c)];
    b(...X(2.35, 3.05), 1.05, 1.75, -5.5, 5.5); b(...X(2.42, 2.98), DECK - 0.95, DECK - 0.12, -5.4, 5.4);
    for (const z of [-3.9, 3.9]) { b(...X(2.42, 2.98), 1.75, DECK - 0.95, z - 0.4, z + 0.4); for (const y of [2.6, 5.4]) b(...X(2.4, 3.0), y, y + 0.1, z - 0.42, z + 0.42, dark, false); for (const f of [-1, 1]) beam(k, paint(s, FRAME), [e * 2.7, DECK - 2.6, z], [e * 2.7, DECK - 0.6, z + f * 1.5], 0.3, 0.3); }
    for (const z of [-4.3, -1.5, 1.5, 4.3]) wheel(k, e * 2.7, z);
    for (const z of [-2.9, 0, 2.9]) { b(...X(2.3, 3.1), 0.45, 1.05, z - 0.18, z + 0.18, dark); }
    for (const z of [-5.52, 5.52]) for (let i = 0; i < 4; i++) k.box(s, e * (2.44 + i * 0.17), 1.1, z, 0.09, 0.6, 0.03, { solid: false, bevel: 0, roll: 0.5, tint: i % 2 ? 0x26282a : HAZARD });
    // lamps under the deck, and number plates
    for (const z of [-5, 5]) { k.box("enamel", e * 2.2, DECK - 0.45, z, 0.4, 0.24, 0.3, { solid: false, tint: IRON }); k.box("lampWarm", e * 2.2, DECK - 0.47, z, 0.3, 0.03, 0.2, { solid: false, bevel: 0 }); }
  }
  // the deck, and what makes it go
  k.slab("chequer", -3.1, 3.1, DECK - 0.12, DECK, -5.5, 5.5, { bevel: 0, tint: 0xc8c4bc }); for (const z of [-5.3, -3.9, 0, 3.9, 5.3]) b(-2.5, 2.5, DECK - 0.75, DECK - 0.12, z - 0.18, z + 0.18, FRAME);
  b(-1.05, 1.05, DECK, DECK + 1.25, -1.7, 1.7, 0xe4ded0); for (const e of [-1, 1]) for (let i = 0; i < 7; i++) k.box("enamel", e * 1.06, DECK + 0.3 + i * 0.12, 0.2 * e, 0.03, 0.06, 2.2, { solid: false, bevel: 0, tint: 0x55595a }); k.slab(s, -1.1, 1.1, DECK + 1.25, DECK + 1.31, -1.75, 1.75, { tint: dark, bevel: 0.01 });
  for (const e of [-1, 1]) { pole(k, paint("plating", 0x8a8078), [e * 0.6, DECK + 1.3, e * 1.2], [e * 0.6, DECK + 2.5, e * 1.2], 0.09); k.cyl("rubber", e * 0.6, DECK + 2.5, e * 1.2, 0.12, 0.12, 0.05, 10, { solid: false }); b(...(e > 0 ? [1.75, 2.75] : [-2.75, -1.75]) as [number, number], DECK, DECK + 0.95, e * 3.4 - 0.6, e * 3.4 + 0.6, dark); }
  // hoist drums, ropes, and the frame that grips the bin by its corners
  for (const e of [-1, 1]) { const z = e * 2.6; k.cyl("plating", -1.4, DECK - 0.95, z, 0.24, 0.24, 2.8, 14, { roll: -Math.PI / 2, solid: false, tint: 0x7a7470 }); for (const x of [-1, 1]) rod(k, [x, DECK - 0.9, z], [x, 6.3, z], 0.022, 0x2a2a2a); }
  b(-0.5, 0.5, 5.98, 6.3, -3, 3, HAZARD); for (const z of [-3, 3]) b(-1.2, 1.2, 6, 6.26, z - 0.14, z + 0.14, HAZARD); for (const x of [-0.42, 0.42]) b(x - 0.1, x + 0.1, 6.02, 6.24, -5.9, 5.9, shade(HAZARD, 0.85), false); for (const z of [-5.95, 5.95]) { b(-1.22, 1.22, 5.98, 6.28, z - 0.12, z + 0.12, HAZARD); for (const x of [-1.16, 1.16]) { rod(k, [x, 6, z], [x, 3.72, z], 0.03, 0x3a3a3a); k.box(s, x, 3.68, z, 0.14, 0.2, 0.2, { solid: false, tint: dark }); } }
  // cab under one corner, the switchgear under the other, the same size so neither side has more to hide behind
  for (const e of [-1, 1]) {
    const x = -e * 3.8, z = e * 4.7; k.box(s, x, 6.9, z, 1.4, 0.14, 1.6, { tint: dark }); k.box(s, x, DECK - 0.14, z, 1.4, 0.14, 1.6, { tint: e > 0 ? 0xf0ece0 : FRAME }); if (e > 0) { k.box("glass", x, 7.04, z, 1.32, DECK - 7.18, 1.52, { bevel: 0 }); for (const u of [-0.67, 0.67]) for (const v of [-0.77, 0.77]) k.box(s, x + u, 7.04, z + v, 0.08, DECK - 7.18, 0.08, { solid: false, tint: 0xf0ece0, bevel: 0 }); } else k.box(s, x, 7.04, z, 1.36, DECK - 7.18, 1.56, { tint: 0x9aa09c, bevel: 0.02 });
    rail(k, [-e * 4.48, DECK, z - 0.78], [-e * 4.48, DECK, z + 0.78], "iron"); for (const f of [-1, 1]) rail(k, [-e * 3.1, DECK, z + f * 0.78], [-e * 4.48, DECK, z + f * 0.78], "iron");
  }
  for (const e of [-1, 1]) { const f = (a: number, c: number) => rail(k, [e * 3.06, DECK, e * a], [e * 3.06, DECK, e * c], "iron"); f(-2.2, 5.46); f(-3.92, -3.5); for (const [a, c] of [[-3.06, -1.1], [1.1, 3.06]] as const) rail(k, [a, DECK, e * 5.46], [c, DECK, e * 5.46], "iron"); takeoff(k, [-1, e * 5.42], [1, e * 5.42], DECK); }
  bin(k); const f = (e: number) => ({ o: [e * 2.99, DECK - 0.82, e * 2.9] as V3, u: [0, 0, -e] as V3, v: [0, 1, 0] as V3, n: [e, 0, 0] as V3 }); for (const e of [-1, 1]) spray(k, f(e), { tint: 0xf4eee0, shapes: letters("HEAVY LIFTER", 0, 0, 0.5, 0.17) }, 0.012);
}
function wheel(k: Kit, x: number, z: number) { const o = { roll: -Math.PI / 2 }; k.cyl("tyre", x - 0.27, 0.72, z, 0.72, 0.72, 0.54, 20, { ...o, tint: 0x4a4a4a }); for (const e of [-1, 1]) { k.cyl("paint", e > 0 ? x + 0.25 : x - 0.29, 0.72, z, 0.42, 0.42, 0.04, 14, { ...o, solid: false, tint: 0xd8d2c4 }); k.cyl("paint", e > 0 ? x + 0.28 : x - 0.33, 0.72, z, 0.15, 0.15, 0.05, 8, { ...o, solid: false, tint: 0x5a5a58 }); } }
/** What it was carrying when everybody went home: a half-height bin with its ends let down. Jump in at one end, out at the other. */
function bin(k: Kit) {
  const s = "shipPaint", t = 0x5d7a52, L = FT40 / 2; k.slab(s, -HALF, HALF, BIN - 0.16, BIN - 0.03, -L, L, { tint: shade(t, 0.6), bevel: 0.01 }); k.slab("wood", -1.1, 1.1, BIN - 0.03, BIN, -L, L, { tint: 0xb8a48c, bevel: 0 });
  for (const e of [-1, 1]) { k.slab(s, e * HALF - (e > 0 ? 0.1 : 0), e * HALF + (e > 0 ? 0 : 0.1), BIN - 0.03, BIN + 1.02, -L, L, { tint: t, bevel: 0.01 }); k.slab(s, e * (HALF - 0.03) - 0.08, e * (HALF - 0.03) + 0.08, BIN + 1.0, BIN + 1.1, -L, L, { tint: shade(t, 0.75), bevel: 0.01 }); for (let z = -L + 0.4; z < L; z += 0.56) k.box(s, e * (HALF + 0.02), BIN + 0.02, z, 0.07, 0.98, 0.2, { tint: t, solid: false, bevel: 0.012 }); takeoff(k, [-1, e * (L - 0.06)], [1, e * (L - 0.06)], BIN); }
  k.sack("cloth", 0.7, BIN, 1.9, 0.9, 0.34, 0.5, 1.5, 0xc8b48c); k.sack("cloth", -0.75, BIN, -2.2, 0.9, 0.34, 0.5, 1.7, 0xb8a47c); k.prop("rubber_duck_toy", -0.7, BIN, 3.3, 2.2, 1.6);
}

// ---------------------------------------------------------------- the ground and what's on it
function floor(k: Kit) {
  const line = (x0: number, x1: number, z0: number, z1: number, tint = 0xd8d2c0) => k.slab("paint", x0, x1, 0.004, 0.012, z0, z1, { solid: false, bevel: 0, tint });
  for (const x of [-3.7, 3.7]) line(x - 0.06, x + 0.06, 6.2, 17, HAZARD); for (const x of [-19.9, 19.2]) line(x - 0.06, x + 0.06, 0, 23, HAZARD); for (const z of [23.2]) line(-19.9, 19.2, z - 0.06, z + 0.06, HAZARD);
  for (const x of [9.6, 13.4]) line(x - 0.05, x + 0.05, 0.4, 11.4); for (const z of [0.4, 6, 11.4]) line(9.6, 13.4, z - 0.05, z + 0.05); for (const z of [2.2, 7.8]) line(-13.6, -5, z - 0.05, z + 0.05); for (let i = 0; i < 6; i++) line(-2 + i * 0.8, -1.6 + i * 0.8, 16.2, 17.6);
  const say = (text: string, x: number, z: number, size: number) => spray(k, { o: [x, 0, z], u: [1, 0, 0], v: [0, 0, -1], n: [0, 1, 0] }, { tint: 0xd8d2c0, shapes: letters(text, -textWidth(text, size) / 2, 0, size, 0.15) }, 0.014, "paint");
  say(plan.by("S4", "N4"), 11.5, 4, 1.6); say(plan.by("S5", "N5"), 11.5, 9.6, 1.6); say("SLOW", -9.2, 6, 1.8); say(plan.by("SOUTH", "NORTH"), 0, 26.4, 1.6);
  for (const [x, z] of [[3.6, 7.4], [-6.6, 14.6], [14.2, 21.6]] as const) { k.box("enamel", x, -0.02, z, 0.9, 0.035, 0.6, { solid: false, bevel: 0.01, tint: 0x54585a }); for (let i = 0; i < 6; i++) k.box("rubber", x - 0.34 + i * 0.136, 0.0, z, 0.05, 0.02, 0.46, { solid: false, bevel: 0 }); }
}
function yard(k: Kit) {
  const at = level(0);
  // west: a wagon waiting to be loaded, and the corner where the pallets end up
  boxTruck(k, [-16.4, 0, 4.2], 0.03, { tint: hue(5), open: true, worn: 0.4 });
  barriers(k, at, [[-12.6, 4.4], [-8.5, 4.4]]); crates(k, [-9.6, 0, 15.2], 0.2, 5); pallet(k, [-13.6, 0, 13], 0.1, { n: 2, load: "sacks" }); pallet(k, [-13.4, 0, 15.6], 1.4, { n: 5 }); barrels(k, [-5.6, 0, 16.4], 4); pallet(k, [-6.2, 0, 1.6], 0.3, { load: "boxes" });
  // east: marked bays, half cleared
  crates(k, [12, 0, 6.8], 1.7, 6); pallet(k, [10.4, 0, 1.6], 0.05, { n: 1, load: "bricks" }); barriers(k, at, [[19.6, 8.4], [22.2, 8.4]]); pallet(k, [13.7, 0, 11], 1.2, { n: 3 }); k.prop("hand_truck", 12.9, 0, 10.6, 2.4); k.prop("metal_tool_chest", 9, 0, 10.8, Math.PI / 2);
  for (const [x, z, y] of [[4.9, 15.6, 0], [4.9, 15.6, 0.2], [5.5, 15.1, 0]] as const) k.prop("old_tyre", x, y, z, x + y);
  k.prop("korean_fire_extinguisher_01", 5.86, 0, 8.2, -Math.PI / 2); for (const [x, z] of [[-3.1, 7.1], [3.1, 7.1], [-3.1, 16.4], [5, 11.5]] as const) cone(k, x, z);
}
function cone(k: Kit, x: number, z: number) { k.box("rubber", x, 0, z, 0.36, 0.04, 0.36, { solid: false, bevel: 0, tint: 0x55504c }); k.cyl("paint", x, 0.04, z, 0.13, 0.025, 0.6, 12, { solid: false, tint: 0xe0602a }); k.cyl("paint", x, 0.26, z, 0.094, 0.066, 0.14, 12, { solid: false, caps: false, tint: 0xf4eee0 }); }

/** Where each side gets up: behind its tower and its screen, with a trailer and a cabin to come out from behind. */
function home(k: Kit) {
  const at = level(0);
  // a box still on its trailer
  const tx = 8, tz = 25.2, t = "enamel"; for (const e of [-0.45, 0.45]) k.box(t, tx, 0.85, tz + e, 12.2, 0.32, 0.16, { tint: 0x3a3d40, bevel: 0 }); for (const x of [-5.6, -2, 2, 5.6]) k.box(t, tx + x, 0.95, tz, 0.16, 0.25, 2.4, { tint: 0x3a3d40, bevel: 0 }); for (const x of [3.1, 4.4]) for (const e of [-0.95, 0.95]) { k.cyl("tyre", tx + x, 0.5, tz + e - 0.28, 0.5, 0.5, 0.56, 16, { pitch: Math.PI / 2, tint: 0x4a4a4a }); k.cyl("paint", tx + x, 0.5, tz + e + (e > 0 ? 0.27 : -0.31), 0.27, 0.27, 0.04, 12, { pitch: Math.PI / 2, solid: false, tint: 0xc8c4b8 }); } for (const e of [-0.7, 0.7]) k.box(t, tx - 3.8, 0, tz + e, 0.14, 0.95, 0.14, { tint: 0x55585a }); container(k, tx, 1.2, tz, FT40, "x", { tint: hue(3), brand: plan.by("MUSTARD", "FATHOM"), under: true });
  k.slab(t, tx - 6, tx + 6, 0.2, 0.85, tz - 0.04, tz + 0.04, { solid: false, bevel: 0, tint: 0x2a2c2e });
  cabin(k, -13.5, 27.6); lampPost(k, [-6.6, 0, 30.9], Math.PI, { kind: "twin", h: 7.5 }); lampPost(k, [18.8, 0, 23.4], -Math.PI / 2, { kind: "street", h: 7 });
  barrels(k, [-19.8, 0, 22.4], 5); pallet(k, [-4.4, 0, 23.6], 0.2, { n: 6 }); pallet(k, [2.4, 0, 30.4], 0, { load: "boxes" }); pallet(k, [4.4, 0, 30.4], 0.1, { load: "sacks" }); crates(k, [18.4, 0, 30], 3.3, 4); for (let i = 0; i < 4; i++) k.prop("old_tyre", 15.6 + (i % 2) * 0.1, i * 0.2, 30.6, i); k.prop("portable_generator", -8.4, 0, 30.6, 0); k.prop("football", plan.by(-1.6, 3.2), 0, plan.by(29, 28.2), 0);
  // the fence, on blocks, with the yard's rules on it
  for (const [a, b] of [[[SIDE, 0], [SIDE, END]], [[-SIDE, 0], [-SIDE, END]], [[-SIDE, END], [SIDE, END]]] as [V2, V2][]) mesh(k, a, b); for (const s of [-1, 1]) barriers(k, at, [[s * (SIDE + 0.5), 0.1], [s * (SIDE + 0.5), END]]); barriers(k, at, [[-SIDE, END + 0.5], [SIDE, END + 0.5]]);
}
/** Chain-link, drawn as the wires it's made of. */
function mesh(k: Kit, a: V2, b: V2, h = 2.7) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), P = (u: number, y: number): V3 => [a[0] + ((b[0] - a[0]) * u) / L, y, a[1] + ((b[1] - a[1]) * u) / L], m = paint("plating", 0xc0c8c8); for (let u = 0; u <= L + 0.01; u += L / Math.round(L / 3.1)) { pole(k, m, P(u, 0), P(u, h + 0.05), 0.035, false, 6); beam(k, m, P(u, h), [P(u, 0)[0] * 1.012, h + 0.35, P(u, 0)[2] * 1.012], 0.04); } for (const y of [0.06, h]) pole(k, m, P(0, y), P(L, y), 0.022, false, 6);
  for (let u = -h; u < L; u += 0.42) for (const e of [0, 1]) { const u0 = Math.max(0, -u), u1 = Math.min(h, L - u); if (u1 <= u0) continue; beam(k, m, P(u + u0, e ? h - u0 : u0), P(u + u1, e ? h - u1 : u1), 0.009); } barrier(k, () => beam(k, m, P(0, h), P(L, h), 0.08, h));
}
/** A site office that came here in one piece. Its roof is a step up, its steps are at the front. */
function cabin(k: Kit, x: number, z: number) {
  const w = 6.1, d = 2.6, h = 2.6, s = "corrugated", tint = plan.by(0xf0e4cc, 0xccdcdc), f = z - d / 2; k.slab(s, x - w / 2, x + w / 2, 0.2, h, f, z + d / 2, { tint, bevel: 0.02 }); k.slab("zinc", x - w / 2 - 0.08, x + w / 2 + 0.08, h, h + 0.1, f - 0.08, z + d / 2 + 0.08, { tint: 0xc4c8c4, bevel: 0.01 }); for (const u of [-2.6, 0, 2.6]) for (const v of [-0.9, 0.9]) k.box("concrete", x + u, 0, z + v, 0.4, 0.2, 0.4, { bevel: 0 });
  k.box("enamel", x + 1.9, 0.24, f, 0.95, 2.06, 0.05, { solid: false, tint: hue(0) }); k.box("plating", x + 2.24, 1.2, f - 0.05, 0.12, 0.03, 0.05, { solid: false, bevel: 0 }); for (const u of [-1.9, -0.1]) { k.box("enamel", x + u, 0.95, f, 1.3, 1, 0.07, { solid: false, tint: 0xf4f0e8 }); k.box("pane", x + u, 1.02, f - 0.012, 1.16, 0.86, 0.07, { solid: false, bevel: 0 }); k.box("enamel", x + u, 1.02, f - 0.02, 0.04, 0.86, 0.07, { solid: false, bevel: 0, tint: 0xf4f0e8 }); }
  k.box("wood", x + 1.9, 0, f - 0.5, 1.3, 0.22, 1, { tint: 0xb89a78 }); k.prop("plastic_monobloc_chair_01", x + 0.4, 0, f - 0.6, Math.PI + 0.3); k.prop("metal_trash_can", x + 3.4, 0, f + 0.3, 0); const n = plan.by("SITE OFFICE", "LOST CARGO"); k.box("paint", x - 1, 2.08, f - 0.01, textWidth(n, 0.3) + 0.3, 0.44, 0.04, { solid: false, bevel: 0, tint: hue(0) }); spray(k, { o: [x - 1 + textWidth(n, 0.3) / 2, 2.15, f - 0.035], u: [-1, 0, 0], v: [0, 1, 0], n: [0, 0, -1] }, { tint: 0xf4eee0, shapes: letters(n, 0, 0, 0.3, 0.17) });
}

// ---------------------------------------------------------------- beyond the fence
function middle(k: Kit) {
  k.slab("tarmac", -SIDE - 0.2, SIDE + 0.2, -0.6, 0, -END - 0.3, END + 0.3, { bevel: 0, tint: 0xffffff }); carrier(k);
  for (const s of [-1, 1]) { k.slab("tarmac", s * (SIDE + 0.2), s * 170, -0.6, -0.02, -170, 46, { bevel: 0, solid: false, tint: 0xc8c0b4 }); } k.slab("tarmac", -SIDE - 0.2, SIDE + 0.2, -0.6, -0.02, -170, -END - 0.3, { bevel: 0, solid: false, tint: 0xc8c0b4 }); k.slab("tarmac", -SIDE - 0.2, SIDE + 0.2, -0.6, -0.02, END + 0.3, 46, { bevel: 0, solid: false, tint: 0xc8c0b4 });
  // stacks over the fence: high on the dark side, low where the sun comes from
  const all = [...WARM, ...COOL], stack = (x: number, z: number, axis: "x" | "z", n: number, /** the side that faces away from the yard */ back: Dir, far = 2) => { for (let i = 0; i < n; i++) container(k, x, i * CAN_H, z, FT40, axis, { tint: k.pick(all), doors: k.pick([1, -1] as const), plain: [back], covered: i < n - 1, outside: true, far: i >= far }); };
  for (let i = 0; i < 5; i++) { const z = -27 + i * 13.4; stack(-26.4, z, "z", [2, 3, 4, 3, 2][i]!, "x-"); if (i % 2) stack(-29.2, z + 1, "z", 5, "x-", 0); stack(27.4, z, "z", [1, 1, 0, 1, 2][i]!, "x+"); }
  for (const [x, n] of [[-15, 3], [-1.5, 2], [12, 3]] as const) stack(x, -39.5, "x", n, "z-"); for (const [x, n] of [[-17, 2], [16, 1]] as const) stack(x, 37.5, "x", n, "z+");
  quay(k); far(k); skyline(k, { clear: [-150, 150, -150, 400], deep: 70, count: 90, high: [8, 30], size: [16, 34], roof: "flat", sides: ["z-", "x-", "x+"], keep: [[-300, 300, 40, 400]], lit: 0, paints: [paint("concrete", 0xc8c0b4), paint("tanBrick"), paint("limewash", 0xc0b8ac)] });
  for (const s of [-1, 1]) { k.clip(Math.min(s * (SIDE + 0.05), s * (SIDE + 2)), Math.max(s * (SIDE + 0.05), s * (SIDE + 2)), -1, 25, -END - 3, END + 3); k.clip(-SIDE - 3, SIDE + 3, -1, 25, Math.min(s * (END + 0.05), s * (END + 2)), Math.max(s * (END + 0.05), s * (END + 2))); } k.clip(-SIDE - 3, SIDE + 3, 24, 25, -END - 3, END + 3);
}
/** The rest of the yard: block after block of it, plain boxes at this distance, with lamps standing over them. */
function far(k: Kit) {
  const box = (x: number, z: number, n: number, along: boolean) => { for (let j = 0; j < n; j++) { const t = k.pick([...WARM, ...COOL]); k.box("corrugated", x, j * CAN_H, z, along ? CAN_W : FT40, CAN_H - 0.06, along ? FT40 : CAN_W, { solid: false, bevel: 0, tint: t }); } };
  for (const e of [-1, 1]) for (let r = 0; r < 6; r++) for (let i = 0; i < 9; i++) { if (e > 0 && r < 1) continue; const n = Math.floor(k.rand(e > 0 ? 0.4 : 1, e > 0 ? 2.6 : 5)); for (const q of [0, 2.6]) box(e * (42 + r * 17) + q, -92 + i * 14.6, Math.max(0, n - (q && k.rand() > 0.5 ? 1 : 0)), true); }
  for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) box(-34 + i * 13.6, -58 - r * 15, Math.floor(k.rand(1, 5)), false);
  for (const [x, z] of [[-38, -30], [-38, 24], [38, -34], [38, 26], [0, -50], [-70, -60], [74, -62]] as const) { pole(k, paint("plating", 0xa0a4a4), [x, 0, z], [x, 22, z], 0.28); k.box("enamel", x, 21.6, z, 2.6, 0.5, 2.6, { solid: false, tint: IRON }); for (const u of [-1, 1]) for (const v of [-1, 1]) k.box("lampWarm", x + u, 21.5, z + v, 0.5, 0.1, 0.5, { solid: false, bevel: 0 }); }
}
/** The south end looks at the water: a moored ship, half unloaded, and two cranes with their booms up. */
function quay(k: Kit) {
  const no = { solid: false, bevel: 0 } as const; k.slab("sea", -400, 400, -3.6, -3.5, 46, 700, no); k.slab("concrete", -170, 170, -4, 0.25, 45.4, 46.2, { ...no, tint: 0xd0c8bc }); for (let x = -60; x <= 60; x += 12) k.cyl("plating", x, 0.25, 45.8, 0.2, 0.28, 0.5, 10, { solid: false, tint: 0x3a3a3a });
  const Z = 50; k.slab("shipPaint", -62, 66, -3.4, -1.6, Z, Z + 20, { ...no, tint: 0x8a3a30 }); k.slab("shipPaint", -64, 68, -1.6, 7, Z, Z + 20, { ...no, tint: 0x2c4a5a }); k.slab("shipPaint", -64, 68, 7, 7.5, Z - 0.1, Z + 0.1, { ...no, tint: 0xe8e4d8 }); k.slab("enamel", 46, 58, 7, 26, Z + 1, Z + 19, { ...no, tint: 0xeae6da }); for (let y = 11; y < 25; y += 3) k.slab("pane", 47, 57, y, y + 1.1, Z + 0.95, Z + 1, no); k.slab("shipPaint", 50, 54, 26, 32, Z + 8, Z + 13, { ...no, tint: FRAME });
  for (let i = 0; i < 8; i++) { const n = [4, 5, 3, 0, 2, 5, 4, 3][i]!; for (let j = 0; j < n; j++) for (let q = 0; q < 2; q++) k.box("shipPaint", -56 + i * 12.8, 7 + j * 2.6, Z + 1.4 + q * 2.6, 12.1, 2.56, 2.44, { ...no, tint: k.pick([...WARM, ...COOL]) }); }
  for (const x of [-34, 24]) { const m = paint("shipPaint", x < 0 ? 0xc8d0d0 : 0xd8b048), y = 26, g = (a: V3, b: V3, w: number) => beam(k, m, a, b, w, w); for (const e of [-7, 7]) { for (const z of [34.4, 45.2].map((q) => q + 5.5)) g([x + e, 0, z - 2], [x + e, y, z - 2], 1); g([x + e, 9, 37.9], [x + e, 9, 48.7], 0.8); g([x + e, 9, 37.9], [x + e, y, 48.7], 0.5); g([x + e * 0.3, y, 26], [x + e * 0.3, y, 49], 0.9); g([x + e * 0.3, y, 49], [x + e * 0.3, y + 36, 62], 0.8); g([x + e, y, 48.7], [x, y + 16, 47], 0.7); g([x + e, y, 37.9], [x, y + 16, 47], 0.5); g([x + e * 0.3, y + 34, 61], [x, y + 16, 47], 0.2); } for (const z of [37.9, 48.7]) for (const h of [9, y]) g([x - 7, h, z], [x + 7, h, z], 0.9); for (let i = 1; i < 6; i++) g([x - 2.1, y + i * 6, 49 + i * 2.17], [x + 2.1, y + i * 6, 49 + i * 2.17], 0.4); k.box("enamel", x, y + 0.6, 34, 6, 4, 8, { ...no, tint: 0xe4ded0 }); }
}

// ---------------------------------------------------------------- bots
function fights() {
  const far = { marksman: true };
  // the deck, the spine and the stair
  plan.post([2.2, DECK, 1.6], [2.3, DECK, 5], far); plan.post([-1.7, DECK, -0.6], [-2.4, DECK, 2], far); plan.post([1.8, DECK, -1.2], [2.6, DECK, 0.6], far);
  plan.row(T2, {}, [7.2, 10.6, 6.4, 8], [7.2, 3, 7.4, 1.2], [6.9, 13.8, 6.5, 12.2]); plan.row(T1, {}, [9, 13.2, 6.2, 13.2], [12.1, 15.4, 12.1, 13.4]);
  // on the ground: out of box mouths and round corners
  plan.row(0, {}, [0.6, 13.4, 0, 8.2], [-3, 8.4, -2.4, 7.4], [-6, 10.4, -2.8, 10.4], [-14, 10.4, -16.6, 10.4], [-17.2, 15, -17.2, 11.6], [-19.6, 13, -19.7, 9], [-14.4, 1.2, -14.2, -0.2], [-10.6, 5.6, -9.4, 5.5], [-12.6, 5.6, -13.4, 4.4], [4.9, 6.6, 4.8, 2.2], [9.2, 8, 9.2, 0.2], [12.6, 8.8, 13.8, 6], [17.2, 18, 17.2, 14.2], [20.6, 9.6, 19, 8.6], [10.6, 2.6, 11.6, 1.6], [-11, 15, -5, 13.4], [4, 17, 3.2, 15.4]);
  plan.row(0, far, [2.6, 21.4, 0, 20.6], [-15.8, 20.4, -15.2, 18.6], [17.4, 23, 19.4, 20.8]);
}

const across = (l: V3[]): V3[] => [...l, ...l.map((p) => plan.twinOf(p)).reverse()];
const EAST: V3[] = [[13, 0, 23.8], [17, 0, 22.8], [20.6, 0, 20.6], [20.6, 0, 13], [16, 0, 10.6], [12, 0, 11.6], [11, 0, 5], [10.6, 0, 0]], WEST: V3[] = [[-9, 0, 24], [-16, 0, 21.4], [-19.8, 0, 18], [-19.8, 0, 9], [-18.9, 0, 4], [-18.6, 0, 0]];
const shortstack: MapPlan = {
  ...lit("golden", 1.32, { exposure: 1.02 }), id: "shortstack", sound: { music: "freighter", bed: "quarry" },
  bounds: { min: [-23.6, -1.5, -33], max: [23.6, 13, 33] },
  wide: { cell: 0.5, roof: 10, reach: 1, snipers: 2 }, uniform: { enemy: 0x2f7f90, friend: 0xc8693a },
  lanes: plan.lanes(
    across([[-1, 0, 24], [-0.6, 0, 20], [0, 0, 16], [0, 0, 8], [0, 0, 3]]),
    [...WEST, ...EAST.map((p) => plan.twinOf(p)).reverse()],
    across([[1, 0, 23.6], [0, 0, 18], [4.6, 0, 16.6], [6.4, 0, 15.9], [11.2, T1, 15.9], [12, T1, 14.4], [7.2, T2, 14.2], [7.2, T2, 11], [7.2, T2, 3.9], [4, T2, 3.9], [3.9, DECK, -2.6], [2, DECK, -2.6]]),
  ),
  spawns: plan.spawns([[-7, 0, 28.6], [-4.6, 0, 26.6], [-9.4, 0, 24.4], [3.6, 0, 28.8], [8, 0, 29.6], [12.6, 0, 29], [17.4, 0, 26.6], [-18.6, 0, 27]]),
  posts: plan.posts, menu: { pos: [-13, 9.6, 23.6], look: [3, 4.6, 0] },
  ambience: [{ cue: "waves", at: [0, 0, 31], radius: 26, gain: 0.35 }, { cue: "creak", at: [0, 4, 0], radius: 16, gain: 0.6 }, { cue: "generator", at: [-8.4, 0.5, 30.6], radius: 11, gain: 0.35 }, { cue: "wind", at: [0, 10, 0], radius: 40, gain: 0.35 }],
  build: (k) => plan.build(k, half, middle),
};
export default shortstack;
