import type { Kit, LooseKind, MapPlan } from "../kit";
import { building, STYLES, type Style } from "../parts/buildings";
import { around, beam, paint, pole, unseen, type Rect, type V2, type V3 } from "../parts/forms";
import { horizon } from "../parts/ground";
import { instead, lathe, pare, seen } from "../parts/hand";
import { comesOff } from "../parts/loose";
import { Plan } from "../parts/plan";
import { bridge, landing, rail, ramp, stairs, takeoff, type StairOpts } from "../parts/ways";
import { barriers, crates, fence, level, pallet } from "../parts/yard";
import { CAN_H, FT20, FT40, rod } from "../steelwork";
import { CRANE, SODIUM, WHITE, block, bollard, crane, dashes, hawser, lastLift, lifted, lorry, mast, stairTower, under, type S } from "./nightcrane/port";
import { Stacks, loose, openTop, type Look } from "./nightcrane/box";
import { beyond, bulkhead } from "./nightcrane/beyond";
import { Pen, chance, floor, hue, paintOn, wall } from "./nightcrane/draw";
import { bin, cabin, fender, ribbed, vent, winch } from "./nightcrane/gear";
import { hold, offices, ship as cabins, workshop } from "./nightcrane/rooms";
import { barrier, booth, cooler, deckhouse, foot, funnel, hullPaint, hut, mesh, tank } from "./nightcrane/works";

/*
 * A container port on the night shift. From west to east: the ship, the quay under two cranes, three blocks of boxes with lanes between, the road, and the offices.
 * The two ends are mirror images, so every way across is as long for one team as for the other: blue crane and cold colours to the south, red crane and warm ones to the north.
 * Ways over: the hold, the ship's deck, the pontoon under the quay edge, the open quay, two lanes, the road, the back alley, and the box tops, which meet in the container hanging over the middle.
 */
const plan = new Plan("mirror"), show = { solid: false, bevel: 0 } as const, sides: readonly S[] = [1, -1];
const DECK = 4.4, HOLD = -0.2, SEA = -3.2, PONT = -1.6, HULL: V2 = [-53, -37], QUAY = -34, EAST = 48.6, END = 80, T1 = CAN_H, T2 = CAN_H * 2, T3 = CAN_H * 3;
const c = (tint: number, brand?: string, dark = 0xe8e6dc): Look => ({ tint, brand, ink: dark });
const COLD = [c(0x2f8f98, "TARN"), c(0x33558c, "GANNET"), c(0xd0d4cc, "ORSKA", 0x2b4468), c(0x2f8f98, "TARN"), c(0x5f9fb8, "SMELT"), c(0x33558c), c(0x5a8a5c, "FEN")], WARM = [c(0xb04a32, "VOLE"), c(0xd08a30, "HERON"), c(0xd0c8b4, "ORSKA", 0x7a2f2a), c(0xb04a32, "VOLE"), c(0x8a3a3c, "MADDER"), c(0xd08a30), c(0x9a6a44, "FALLOW")];
const both = (y: number, extra: Parameters<Plan["row"]>[1], ...list: [number, number, number, number][]) => { for (const s of sides) plan.row(y, extra, ...list.map(([a, b, p, q]): [number, number, number, number] => [a, s * b, p, s * q])); };

/** A road cone: rubber, so it bounds off. */
const CONE: LooseKind = { does: "drops", leaves: "whole", flies: 2.4, off: ["hit_cloth", 0.8, 0.85], land: ["hit_cloth", 0.6, 1.1] };
const LOAD = { x: 0, y: 1.2, axis: "z", doors: -1, sat: true } as const;
let nth = 0; const boxes = new Stacks();
/** One box of a stack. The `dear` ones have small print too: they stand where people run past. `air` ones hang. */
function can(k: Kit, s: S, x: number, y: number, z: number, L: number, o: { axis?: "x" | "z"; open?: boolean; dear?: boolean; pick?: number; blind?: boolean; cold?: boolean; air?: boolean } = {}) {
  const set = s > 0 ? COLD : WARM, look = set[(o.pick ?? nth++) % set.length]!, axis = o.axis ?? "z"; boxes.put(k, { x, y, z: s * z, L, axis, look, doors: axis === "z" ? (-s as S) : 1, open: o.open, near: o.dear, cold: o.cold, sat: !o.air && ![T1, T2, DECK + 0.95 + T1].includes(y), blind: o.blind ? (s > 0 ? "z+" : "z-") : undefined });
}

/** A pallet and its load, without the undersides. */
const stack = (...a: Parameters<typeof pallet>) => pare(a[0], () => pallet(...a), (_, y) => y < -0.9);

// ---------------------------------------------------------------- the ground, the quay wall and the sea
const NOTCH: Rect[] = sides.map((s) => [QUAY, QUAY + 1.8, s > 0 ? 37 : -43, s > 0 ? 43 : -37]);
function ground(k: Kit) {
  for (const [a, b, p, q] of around([QUAY, -10, -END - 1, END + 1], NOTCH)) k.slab("concrete", a, b, -4.4, 0, p, q, { bevel: 0, tint: 0xd0ccc4 }); k.slab("tarmac", -10, EAST + 2, -0.6, 0, -END - 1, END + 1, { bevel: 0, tint: 0xe8e8ec });
  k.slab("concrete", EAST + 2, 300, -0.7, -0.05, -300, 300, { ...show, tint: 0x8a8a88 }); for (const s of sides) k.slab("concrete", QUAY, EAST + 2, -4.4, -0.05, s * (END + 1), s * 300, { ...show, tint: 0x9a9890 }); k.slab("water", -420, QUAY, SEA - 0.3, SEA, -420, 420, show); k.slab("concrete", -700, -330, SEA - 2, SEA + 1.4, -500, 500, { ...show, tint: 0x6a6c74 });
  for (const s of sides) {
    // steps down from the quay to the pontoon
    k.slab("concrete", QUAY, QUAY + 1.8, -4.4, PONT, s * 37, s * 43, { bevel: 0, tint: 0xc4c0b8 }); stairs(k, QUAY + 0.9, PONT, s * 40.6, s > 0 ? "z-" : "z+", 1.7, -PONT, { m: paint("concrete", 0xd8d4cc) }); rail(k, [QUAY + 1.76, 0, s * 38.4], [QUAY + 1.76, 0, s * 43]); rail(k, [QUAY, 0, s * 43], [QUAY + 1.76, 0, s * 43]);
    // coping, rubbing strips, ladders
    for (const [p, q] of [[0, 37], [43, END]] as const) { k.slab("limewash", QUAY - 0.04, QUAY + 0.5, -0.3, 0.03, s * p, s * q, { ...show, tint: 0xd8a830 }); for (let z = p + 3; z < q; z += 6.2) { fender(k, wall(QUAY, 0, 0, -Math.PI / 2), s * z, -0.95); } }
    for (const z of [8, 16.5, 34, 46, 60, 72]) bollard(k, QUAY + 1, s * z);
    k.slab("concrete", HULL[1] - 0.2, QUAY, -4.4, 0, s * 60, s * 60.6, { bevel: 0, tint: 0xc4c0b8 });
  }
  // the pontoon: tarred timber you can sprint along with only the top of your head showing
  k.slab("wood", HULL[1], QUAY, PONT - 0.5, PONT, -60, 60, { bevel: 0, tint: 0xb0a090 }); for (let z = -59; z < 60; z += 2) k.slab("wood", HULL[1] + 0.05, QUAY - 0.05, PONT, PONT + 0.012, z, z + 0.05, { ...show, tint: 0x5a4c40 });
  for (const s of sides) for (const [x, z] of [[-36.4, 11], [-34.7, 21.5], [-36.4, 31], [-34.7, 50]] as const) { unseen(k, () => k.cyl("tyre", x, PONT, s * z, 0.52, 0.52, 1.15, 16)); lathe(k, "tyre", [x, PONT, s * z], [0, 1, 2, 3].flatMap((i): V2[] => [[0.44, i * 0.27], [0.52, i * 0.27 + 0.06], [0.52, i * 0.27 + 0.2], [0.44, i * 0.27 + 0.26]]).concat([[0.26, 1.06]]), { seg: 16, tint: 0xc8c8c8 }); lathe(k, "wood", [x, PONT + 1, s * z], [[0.25, 0], [0.25, 0.2], [0.21, 0.24], [0, 0.25]], { seg: 10, tint: 0xa89078 }); }
  for (const z of [-44, -26, -9, 9, 26, 44]) { k.box("lampWarm", QUAY - 0.05, -0.42, z, 0.06, 0.12, 0.5, show); k.lamp([QUAY - 1.3, -0.5, z], 0xffb870, 20, 11); bulkhead(k, QUAY, z, -0.42); }
}

// ---------------------------------------------------------------- the ship
const HATCH = [-49, -41] as const, OPEN: Rect[] = sides.map((s) => [HATCH[0], HATCH[1], s > 0 ? 14 : -22, s > 0 ? 22 : -14]).concat(sides.map((s) => [HATCH[0], HATCH[1], s > 0 ? 46 : -54, s > 0 ? 54 : -46])) as Rect[];
function ship(k: Kit) {
  const [W, E] = HULL, P = "shipPaint" as const, hull = 0x2b4a5c, pale = 0xe0e0d8, low = SEA - 0.4;
  for (const [a, b, p, q] of around([W, E, -72, 72], OPEN)) k.slab("deckPaint", a, b, DECK - 0.2, DECK, p, q, { bevel: 0, tint: 0xc8dcd4, draw: { min: [a === W ? 0.01 : 0, 0, 0], max: [b === E ? -0.01 : 0, 0.008, 0] } });
  for (const [x, e] of [[E, 1], [W, -1]] as const) { k.slab(P, x - e * 0.25, x, SEA + 0.7, DECK, -73, 73, { bevel: 0, tint: hull }); k.slab(P, x - e * 0.24, x + e * 0.02, low, SEA + 0.75, -73, 73, { ...show, tint: 0x8a3a30 }); for (let z = -72; z < 73; z += 6) k.slab(P, x, x + e * 0.012, SEA + 0.7, DECK, z, z + 0.04, { ...show, tint: 0x24404f }); k.slab(P, x, x + e * 0.1, DECK - 0.55, DECK - 0.35, -73, 73, { ...show, tint: 0xd8d8cc }); }
  // the hold: one long room under the hatches
  k.slab("plating", W + 0.25, E - 0.25, HOLD - 0.2, HOLD, -56, 56, { bevel: 0, tint: 0xa8b0b0 }); for (const s of sides) k.slab("stained", W, E, HOLD, DECK - 0.2, s * 56, s * 56.3, { bevel: 0, tint: 0xa8b0a8, draw: { min: [0.035, 0, 0], max: [-0.035, 0, 0] } }); for (const x of [W + 0.3, E - 0.3]) k.slab("stained", x - 0.05, x + 0.05, HOLD, DECK - 0.2, -56, 56, { bevel: 0, tint: 0xa8b0a8 });
  for (const s of sides) {
    for (let z = 3; z < 56; z += 3.6) for (const x of [W + 0.5, E - 0.5]) k.box(P, x, HOLD, s * z, 0.3, DECK - 0.2 - HOLD, 0.12, { ...show, tint: 0x8a958f });
    for (const z of [11.5, 34, 44]) for (const x of [-47.5, -42.5]) k.box(P, x, HOLD, s * z, 0.4, DECK - 0.2 - HOLD, 0.4, { tint: 0xc8a840, bevel: 0.02 });
    can(k, s, -49.6, HOLD, 28, FT20); can(k, s, -41, HOLD, 36.5, FT20, { open: true }); can(k, s, -45.2, HOLD, 26.8, FT20, { axis: "x", dear: true }); can(k, s, -47, HOLD, 5.6, FT20, { axis: "x" });
    for (const [x, z] of [[-40, 13], [-50.5, 42], [-43, 48], [-39.4, 24]] as const) { k.prop("wooden_crate_02", x, HOLD, s * z, x); k.prop("wooden_crate_02", x + 0.1, HOLD, s * (z + 1.2), x + 1.4); }
    for (const [x, z, load] of [[-51.4, 17, "sacks"], [-51.6, 12.6, "boxes"], [-38.6, 5, "bricks"], [-46.4, 50.4, "boxes"]] as const) stack(k, [x, HOLD, s * z], x, { n: 1, load }); k.prop("covered_car", -43.6, HOLD, s * 44.6, 0.12); k.prop("hand_truck", -40.2, HOLD, s * 30.6, 1);
    for (const [z, w] of [[4, 0], [11, 1], [28, 1], [36, 0], [44, 1]] as const) under(k, -45, DECK - 0.2, s * z, 62, 15, w ? 0xffc080 : WHITE);
    // stairs down each open hatch, and the coaming round it
    for (const [z0, z1, head] of [[14, 22, 14], [46, 54, 54]] as const) {
      const dir = head === z0 ? 1 : -1, foot = head + dir * 6.55, tint = 0xb8c0b8; stairs(k, -47.9, HOLD, s * foot, dir * s > 0 ? "z-" : "z+", 1.8, DECK - HOLD, { kind: "open", hideStringerEnd: true, m: paint("tread"), rails: [1, -1], rail: "iron" });
      const y = DECK + 0.92; ribbed(k, (HATCH[0] + HATCH[1]) / 2, (s * (z0 + z1)) / 2, 8.2, 8, DECK, y, tint, 1, undefined, [1, 3]); for (const [x, a, b] of [[HATCH[0], z0, z1], [HATCH[1], z0, z1]] as const) k.slab(P, x - 0.1, x + 0.1, DECK - 0.4, y, s * a, s * b, { tint, bevel: 0.02 }); const far = head === z0 ? z1 : z0; if (far !== 22) k.slab(P, HATCH[0], HATCH[1], DECK - 0.4, y, s * far - 0.1, s * far + 0.1, { tint, bevel: 0.02 }); k.slab(P, -46.8, HATCH[1], DECK - 0.4, y, s * head - 0.1, s * head + 0.1, { tint, bevel: 0.02 });
    }
    // covers, and what's still to come off
    for (const [a, b] of [[22, 32], [36, 46]] as const) { k.slab(P, HATCH[0] - 0.15, HATCH[1] + 0.15, DECK, DECK + 0.95, s * a, s * b, { tint: 0x5c7a78, bevel: 0.05 }); ribbed(k, (HATCH[0] + HATCH[1]) / 2, (s * (a + b)) / 2, 8.3, 10, DECK + 0.05, DECK + 0.95, 0x5c7a78, 1.25, a < 30 ? "2" : "3"); for (let z = a + 2.5; z < b; z += 2.5) k.slab(P, HATCH[0], HATCH[1], DECK + 0.95, DECK + 0.98, s * z - 0.04, s * z + 0.04, { ...show, tint: 0x46605e }); }
    const top = DECK + 0.95; can(k, s, -47.6, top, 28, FT20); can(k, s, -45.1, top, 28, FT20, { dear: true }); can(k, s, -47.6, top + T1, 28, FT20); can(k, s, -47.6, top, 41, FT20); can(k, s, -42.6, top, 41, FT20, { open: true }); can(k, s, -45.1, top, 41, FT20, {}); can(k, s, -45.1, top + T1, 41, FT20);
    for (const [x, z] of [[-39.4, 26], [-39, 47], [-51, 20], [-51, 36]] as const) { unseen(k, () => { k.cyl(P, x, DECK, s * z, 0.3, 0.3, 1.1, 14, { tint: pale }); k.cyl(P, x, DECK + 1.0, s * z, 0.46, 0.46, 0.2, 14, { tint: pale }); }); vent(k, x, DECK, s * z, pale); }
    // bulwark, broken where the gangways land
    for (const [a, b] of [[0, 10.6], [13.4, 24], [27, 48], [51, 61.6], [64.4, 72]] as const) { if (b - a > 5) rail(k, [E - 0.1, DECK, s * a], [E - 0.1, DECK, s * b], "iron", 0xd8d8d0, 1.05); else k.slab(P, E - 0.14, E, DECK, DECK + 1.05, s * a, s * b, { tint: pale, bevel: 0.02 }); } for (const [a, b] of [[24, 27], [48, 51]] as const) k.slab(P, E - 0.14, E, DECK, DECK + 1.1, s * a, s * b, { tint: pale, bevel: 0.02 }); k.slab(P, W, W + 0.14, DECK, DECK + 1.15, 0, s * 72, { tint: pale, bevel: 0.02 });
    for (const z of [12, 63]) { ramp(k, [-28.4, 0, s * z], [E + 0.05, DECK, s * z], 2, { m: paint("tread"), rails: "iron", tint: 0xb8c0c0 }); beam(k, paint("paint", 0xd8a830), [-28.4, 0.05, s * z - 1.02], [E, DECK + 0.05, s * z - 1.02], 0.05, 0.2); beam(k, paint("paint", 0xd8a830), [-28.4, 0.05, s * z + 1.02], [E, DECK + 0.05, s * z + 1.02], 0.05, 0.2); }
    // the raised end: a deckhouse roof to hold
    k.slab(P, W + 0.4, E - 3, DECK, DECK + 2.7, s * 65, s * 72, { tint: pale, bevel: 0.05 }); k.slab("deckPaint", W + 0.2, E - 2.8, DECK + 2.7, DECK + 2.8, s * 64.8, s * 72.2, { bevel: 0, tint: 0xc8dcd4 }); block(k, -46.5, DECK + 2.8, s * 67.4, 3, 1.05, 0.9, 0x5c7a78, "LINES", P); stairs(k, E - 2, DECK, s * 67.6, s > 0 ? "z+" : "z-", 1.3, 2.8, { kind: "iron", rails: [1, -1] }); landing(k, E - 3, E - 0.2, DECK + 2.8, Math.min(s * 71.58, s * 73), Math.max(s * 71.58, s * 73), { rails: ["x1", s > 0 ? "z1" : "z0"] });
    under(k, -45, DECK + 2.6, s * 64.4, 40, 14, WHITE); deckhouse(k, s);
    hawser(k, [QUAY + 1, 0.55, s * 72], [E, DECK, s * 66]); hawser(k, [QUAY + 1, 0.55, s * 46], [E, DECK, s * 55]); hawser(k, [QUAY + 1, 0.55, s * 8], [E, DECK, s * 17]);
  }
  // bow to the north, a flat stern to the south
  const bow: V2[] = [[E, -73], [-39, -82], [-45, -92], [-51, -82], [W, -73]]; for (let i = 0; i + 1 < bow.length; i++) { const a = bow[i]!, b = bow[i + 1]!; beamWall(k, a, b, low, DECK + 1.2, hull); } k.slab(P, W, E, low, DECK, 73, 73.2, { ...show, tint: hull });
  hullPaint(k, E, DECK);
  // midships house: mess below, bridge above, and a flat roof with the funnel on it
  const st: Style = { ...STYLES.modern, wall: paint("shipPaint", pale), upper: paint("shipPaint", pale), trim: paint("shipPaint", 0x5c7a78), inner: paint("enamel", 0xc8d8d0), floor: paint("deckPaint", 0xc8dcd4), storey: 3, thick: 0.24, roof: { kind: "flat", m: paint("deckPaint", 0xc8dcd4) } };
  const h = building(k, { x0: -51, x1: -41.4, z0: -8, z1: 8, y: DECK, floors: 2, style: st, doors: [["z+", -44], ["z-", -44], ["x+", 0, 0, { w: 1.9 }]], windows: [["x+", 4.6, 1], ["x+", -4.6, 1], ["z+", -48.4, 1, { sill: 0.6 }], ["z-", -48.4, 1, { sill: 0.6 }]], stairs: [{ side: "x-", from: -3, toward: "+" }], dress: ["office", "office"], head: "open", gaps: [["x+", 0, 2.4], ["z+", -44, 2], ["z-", -44, 2]], lit: 0.7 });
  const R = h.y.at(-1)!; k.box(P, -47.4, R, -3.6, 2.4, 2.6, 2.6, { tint: 0xb8c0b8, bevel: 0.1 }); unseen(k, () => k.box(P, -47.4, R + 2.6, -3.6, 2.2, 2.4, 2.4, { tint: hull, bevel: 0.2 })); funnel(k, -47.4, R, -3.6, hull); block(k, -43.6, R, 3.6, 1.2, 1.05, 2, pale, "RAFT", P); block(k, -43.6, R, -3.6, 1.2, 1.05, 2, pale, "VESTS", P); pole(k, paint("shipPaint", pale), [-46, R, 0], [-46, R + 7, 0], 0.12); k.box(P, -46, R + 5.4, 0, 0.12, 0.12, 3, { ...show, tint: pale }); for (const z of [-1.4, 1.4]) { k.box("lampCool", -46, R + 5.5, z, 0.16, 0.22, 0.16, show); k.box(P, -46, R + 5.72, z, 0.2, 0.05, 0.2, { ...show, tint: hull }); } k.lamp([-44, R + 3.6, 0], WHITE, 60, 18);
  for (const s of sides) { under(k, -39.6, DECK + 2.9, s * 5, 26, 12, WHITE); k.prop("lifebuoy", -41.3, DECK + 1.3, s * 2.6, Math.PI / 2); }
  cabins(k, h.y[0]!, h.y[1]!); hold(k, HOLD); plan.guard(h.windows.flat(), { marksman: true }); plan.guard(h.doors[0]!.slice(0, 2)); plan.post([-43.7, R, 5.4], [-42.2, R, 1.1], { marksman: true }); plan.post([-43.7, R, -5.4], [-42.2, R, -1.1], { marksman: true });
}
/** Upright plate between two points of a hull. */
function beamWall(k: Kit, a: V2, b: V2, y0: number, y1: number, tint: number) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); k.box("shipPaint", (a[0] + b[0]) / 2, y0, (a[1] + b[1]) / 2, 0.2, y1 - y0, L + 0.1, { ...show, tint, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) }); }

// ---------------------------------------------------------------- the quay
function quay(k: Kit) {
  for (const x of [CRANE.water, CRANE.land]) { k.slab("plating", x - 0.07, x + 0.07, -0.02, 0.035, -END, END, { ...show, tint: 0xb0b4b4 }); for (const e of [-0.3, 0.3]) k.slab("limewash", x + e - 0.05, x + e + 0.05, -0.02, 0.012, -END, END, { ...show, tint: 0xd8a830 }); }
  for (const s of sides) {
    crane(k, s, s > 0 ? { main: 0x3a7fb4, dark: 0x274f70, shell: 0xb8d0e0 } : { main: 0xc8543a, dark: 0x7c3628, shell: 0xe8c8b0 });
    const { x, y, z } = CRANE.box; can(k, s, x, y, z, FT40, { open: true, pick: 1, air: true }); const held = boxes.take(); seen(k, (g) => lifted(g, s, held));
    under(k, -22, 15.9, s * CRANE.z, 330, 34); under(k, -44, 15.9, s * CRANE.z, 260, 32, WHITE); for (const x of [CRANE.house[0] - 2, CRANE.house[1] + 2]) k.lamp([x, CRANE.boom + 3.4, s * CRANE.z], 0xffd0a0, 26, 10); under(k, -30, 7.4, s * (CRANE.z + 5), 70, 17); under(k, -17, 7.4, s * (CRANE.z - 5), 70, 17);
    // hatch covers set down on the quay, waiting to go back on
    for (const [cx, cz, n] of [[-23.4, 7, 2], [-19.5, 49.5, 3], [-26, 66, 2]] as const) for (let i = 0; i < n; i++) { k.box("shipPaint", cx + i * 0.12, i * 0.52, s * cz, 7.4, 0.42, 4.6, { tint: i % 2 ? 0x4f6c6a : 0x5c7a78, bevel: 0.04 }); ribbed(k, cx + i * 0.12, s * cz, 7.4, 4.6, i * 0.52, i * 0.52 + 0.42, i % 2 ? 0x4f6c6a : 0x5c7a78, 1.15); if (i) for (const e of [-1, 1]) k.box("wood", cx + e * 2.8, i * 0.52 - 0.1, s * cz, 0.3, 0.1, 4.4, { ...show, tint: 0xb39c80 }); }
    // lashing cage, twist-lock bins, cones, the lorry the crane was loading
    lorry(k, -19.6, s * 15.6, s > 0 ? Math.PI : 0, s > 0 ? 0x2f8f98 : 0xd08a30); for (const [bx, bz] of [[-12, 6], [-11.6, 45], [-32.2, 56]] as const) { unseen(k, () => k.box("paint", bx, 0, s * bz, 1.5, 1.0, 1.1, { tint: 0xc89a30, bevel: 0 })); bin(k, bx, s * bz, 1.5, 1, 1.1, 0xc89a30, (i) => chance(bx, bz, i + (s > 0 ? 0 : 99))); }
    barriers(k, level(), [[-28, s * 44], [-28, s * 48.2]], "concrete"); barriers(k, level(), [[-12, s * 60], [-16, s * 60]], "concrete"); barriers(k, level(), [[-31, s * 3], [-27, s * 3]], "plastic");
    for (const [px, pz] of [[-11.4, 40], [-12.2, 41.4], [-29, 55]] as const) stack(k, [px, 0, s * pz], px, { n: 2, load: "boxes" });
    for (let i = 0; i < 6; i++) { const p = [-24 + i * 1.3, 38.6 + (i % 2) * 0.3] as const; comesOff(k, CONE, () => { k.cyl("paint", p[0], 0, s * p[1], 0.14, 0.03, 0.55, 10, { solid: false, tint: 0xe86a2a }); k.box("tyre", p[0], 0, s * p[1], 0.38, 0.04, 0.38, show); }); }
    // paint underfoot
    for (const lx of [-27.4, -20.6]) dashes(k, [lx, s * 1], [lx, s * 76], 0.14, 2.4, 2.4, 0xe0dcd0);
    for (const [t, x, z] of [["LOOK UP", -24, 40.6], ["NO WALKING", -26, 60], ["NO RUNNING", 27, 70]] as const) paintOn(new Pen(k, "limewash"), floor(x, 0, s * z, s > 0 ? 0 : Math.PI), t, 0, -0.75, 1.5, hue(0xe0dcd0), { middle: true, lift: 0.012 });

  }
}

// ---------------------------------------------------------------- the stacks
function stacks(k: Kit) {
  const A = [-7.75, -5.25] as const, B = [3.25, 5.75, 8.25] as const, C = [16.65, 19.15] as const;
  for (const s of sides) {
    nth = 0;
    // by the quay
    can(k, s, A[0], 0, 17, FT40, { dear: true }); can(k, s, A[1], 0, 17, FT40, { dear: true }); can(k, s, A[1], T1, 20.06, FT20);
    can(k, s, A[0], 0, 31.9, FT40); can(k, s, A[0], T1, 31.9, FT40); can(k, s, A[1], 0, 31.9, FT40, { open: true }); can(k, s, A[1], T1, 28.86, FT20);
    can(k, s, A[0], 0, 49, FT40); can(k, s, A[0], T1, 49, FT40); can(k, s, A[1], 0, 49, FT40); can(k, s, A[1], T1, 45.9, FT20); takeoff(k, [-6.2, s * 23.02], [-4.3, s * 23.02], T2); takeoff(k, [-6.2, s * 25.9], [-4.3, s * 25.9], T2);
    // the middle, three wide: walkable from end to end up top
    can(k, s, B[0], 0, 14.8, FT40, { dear: true }); can(k, s, B[0], T1, 14.8, FT40); can(k, s, B[1], 0, 14.8, FT40, { open: true }); can(k, s, B[1], T1, 14.8, FT40); can(k, s, B[2], 0, 14.8, FT40, { dear: true }); can(k, s, B[2], T1, 23.9, FT40, { open: true });
    can(k, s, B[0], 0, 33, FT40, { dear: true }); can(k, s, B[0], T1, 33, FT40); can(k, s, B[0], T2, 36.06, FT20); can(k, s, B[1], 0, 33, FT40); can(k, s, B[1], T1, 33, FT40); can(k, s, B[2], 0, 33, FT40); can(k, s, B[2], T1, 36.06, FT20);
    can(k, s, B[1], T2, 42, FT40, { open: true }); can(k, s, B[0], 0, 51, FT40); can(k, s, B[0], T1, 51, FT40); can(k, s, B[1], 0, 51, FT40); can(k, s, B[1], T1, 51, FT40); can(k, s, B[2], 0, 51, FT40); can(k, s, B[2], T1, 54.06, FT20);
    // by the road
    can(k, s, C[0], 0, 12, FT40, { dear: true }); can(k, s, C[1], 0, 12, FT40); can(k, s, C[1], T1, 15.06, FT20);
    can(k, s, C[0], 0, 30, FT40, { dear: true }); can(k, s, C[0], T1, 30, FT40); can(k, s, C[1], 0, 30, FT40, { open: true }); can(k, s, C[1], T1, 26.94, FT20);
    can(k, s, C[0], 0, 49, FT40); can(k, s, C[0], T1, 45.9, FT20); can(k, s, C[1], 0, 49, FT40); can(k, s, C[1], T1, 49, FT40);

    // up to the middle block from the lane, again on top, and from the back
    const iron: StairOpts = { kind: "iron", rails: [1, -1] }; stairs(k, 10.25, 0, s * 18.6, s > 0 ? "z-" : "z+", 1.4, T1, iron); landing(k, 9.48, 11, T1, Math.min(s * 14.9, s * 13.2), Math.max(s * 14.9, s * 13.2), { rails: ["x1", s > 0 ? "z0" : "z1"], legs: 0 });
    stairs(k, 8.5, T1, s * 16.6, s > 0 ? "z-" : "z+", 1.4, T1, iron); landing(k, 6.98, 9.4, T2, Math.min(s * 12.9, s * 11.2), Math.max(s * 12.9, s * 11.2), { rails: ["x1", s > 0 ? "z0" : "z1"] });
    stairs(k, B[2], 0, s * 64.5, s > 0 ? "z-" : "z+", 1.7, T2, { ...iron, run: 7.38 });
    // across the lanes: a steel bridge one way, a loaded lorry to hop over the other
    bridge(k, [9.4, T2, s * 34.6], [15.5, T2, s * 34.6], { kind: "steel", w: 2.2, tint: 0xd8a830 });
    lorry(k, -1, s * 30, s > 0 ? Math.PI : 0, s > 0 ? 0xe0dcd0 : 0xb04a32, (q) => loose(q, { ...LOAD, z: -1.2, L: FT40, look: s > 0 ? COLD[1]! : WARM[1]! }));
    takeoff(k, [4.8, s * 8.78], [6.7, s * 8.78], T2);
    for (const [x, z] of [[-1, 12], [12.4, 27], [12.4, 44], [-1, 52]] as const) { k.slab("limewash", x - 1.6, x + 1.6, -0.01, 0.011, s * z - 0.09, s * z + 0.09, { ...show, tint: 0xe0dcd0 }); k.slab("limewash", x - 0.09, x + 0.09, -0.01, 0.011, s * z, s * (z + 2.4), { ...show, tint: 0xe0dcd0 }); }
    for (const x of [-3.6, 1.6, 9.9, 15]) dashes(k, [x, s * 6], [x, s * 58], 0.1, 6, 0.6, 0xd8a830);
    // cover in the lanes
    k.prop("portable_generator", 11.1, 0, s * 38.6, 0.3); block(k, 14.5, 0, s * 23, 1.3, 1.15, 2.2, s > 0 ? 0x3a7fb4 : 0xc8543a, "HUM 40"); lathe(k, "plating", [14.7, 1.15, s * 22.3], [[0.05, 0], [0.05, 0.3], [0.09, 0.32], [0.09, 0.62], [0.05, 0.64], [0.05, 0.78]], { seg: 9, tint: 0x9a9e9e }); barriers(k, level(), [[-3, s * 41.4], [1, s * 41.4]], "concrete"); barriers(k, level(), [[11, s * 47], [11, s * 51.2]], "concrete"); for (const [x, z, q] of [[-2.8, 46, 0.2], [0.8, 44, 1.2], [14.4, 57, 0.4]] as const) stack(k, [x, 0, s * z], q, { n: 3, load: "sacks" }); k.prop("Barrel_01", 1.5, 0, s * 7.4, 0); k.prop("Barrel_01", 1.4, 0, s * 8.1, 2); k.prop("Barrel_01", -3.6, 0, s * 25.8, 1);
    // where people start: reefers in a row, their fans humming, and the wall of boxes behind
    for (const [x, z] of [[-3, 67], [16, 66]] as const) can(k, s, x, 0, z, FT40, { axis: "x", dear: true, pick: 2, cold: true }); can(k, s, 16, T1, 66, FT20, { axis: "x", pick: 4 }); for (let x = -26; x < 48; x += 12.5) { can(k, s, x, 0, END + 1.4, FT40, { axis: "x", blind: true }); can(k, s, x + k.rand(-0.2, 0.2), T1, END + 1.4, FT40, { axis: "x", blind: true }); }
    for (const [x, z] of [[-10.4, 4.5], [13, 21], [-1, 43], [22, 40], [-12, 57], [21.4, 58.6], [22, 4]] as const) mast(k, x, s * z, 13.5, x < 0 ? 0.4 : 1.1, 230);
    mast(k, -6, s * 77.4, 9, 0, 130); mast(k, 33, s * 77.4, 9, 0, 130);
    for (const [x, z, load] of [[-13, 76.6, "boxes"], [-11.4, 76.9, "sacks"], [8, 77.6, "boxes"], [24, 77.4, "bricks"]] as const) stack(k, [x, 0, s * z], x, { n: 2, load }); for (const [x, z] of [[1.4, 69.6], [3, 69.9], [44.4, 77]] as const) pare(k, () => crates(k, [x, 0, s * z], x, 3), (_, y) => y < -0.9); k.prop("tool_cart", 32.4, 0, s * 77.8, 0.4); k.prop("portable_generator", 9.6, 0, s * 69, 1.2); k.box("paint", 42.5, 0, s * 66, 6, 2.7, 2.6, { tint: s > 0 ? 0x5f9fb8 : 0xc89a50, bevel: 0.04 }); k.box("paint", 42.5, 2.7, s * 66, 6.3, 0.1, 2.9, { tint: 0xd0d0c8, bevel: 0.02 }); hut(k, s);
  }
  // the yard crane over the middle, and the box it's holding: jump in one end, run through, jump out of the other
  const Y = 12, x0 = -1.2, x1 = 13.2, tint = 0xd8a830; for (const x of [x0 + 0.5, x1 - 0.5]) { for (const z of [-3.6, 3.6]) { k.box("paint", x, 1.2, z, 0.7, Y - 2, 0.7, { tint, bevel: 0.04 }); unseen(k, () => k.box("paint", x, 0.35, z, 0.9, 1, 2.6, { tint: 0x3f474c, bevel: 0 })); foot(k, x, z, tint); } k.slab("paint", x - 0.4, x + 0.4, Y - 1, Y - 0.1, -4, 4, { tint, bevel: 0.03 }); for (const e of [-1, 1]) beam(k, paint("paint", tint), [x, 4, e * 3.6], [x, Y - 1, -e * 3.6], 0.2); }
  k.slab("tread", x0, x1 + 0.1, Y - 0.1, Y, -2.4, 2.4, { bevel: 0 }); for (const z of [-2, 2]) k.slab("paint", x0, x1, Y - 1, Y - 0.1, z - 0.3, z + 0.3, { tint, bevel: 0.03 }); for (const e of [-1, 1]) { rail(k, [x0, Y, e * 2.36], [4.6, Y, e * 2.36], "iron", 0x8a6a20); rail(k, [7, Y, e * 2.36], [x1, Y, e * 2.36], "iron", 0x8a6a20); } rail(k, [x0, Y, -2.36], [x0, Y, 2.36], "iron", 0x8a6a20); for (const e of [-1, 1]) rail(k, [x1, Y, e * 0.8], [x1, Y, e * 2.36], "iron", 0x8a6a20); unseen(k, () => k.box("paint", 5.75, Y, 0, 2.6, 1.3, 2, { tint: 0x3f474c, bevel: 0 })); for (const e of [-1, 1]) winch(k, 5.75, Y, e * 0.52, 2.6, 1.3, 0.96, "x", 0x3f474c); for (const [x, z] of [[1, 1.4], [10.4, -1.4]] as const) block(k, x, Y, z, 1.6, 1.05, 0.7, 0x4a5a62, x < 5 ? "LIFT" : "TRAVEL"); unseen(k, () => k.box("paint", 1.4, Y - 2.9, 0, 1.6, 1.9, 1.7, { tint: 0xe8e4d8, bevel: 0 })); cabin(k, 1.4, Y - 2.9, 0, 1.6, 1.9, 1.7, 0xe8e4d8);
  instead(k, () => { openTop(k, 5.75, T2 - 0.12, 0, FT40, 0xd8dcd4, "LAST LIFT"); k.box("paint", 5.75, T3 + 1, 0, 1.6, 0.4, 11.6, { ...show, tint: 0xe0b030 }); for (const e of [-1, 1]) for (const f of [-1, 1]) rod(k, [5.75 + e * 0.7, T3 + 1.1, f * 5.6], [5.75 + e * 1.15, T3 - 0.15, f * 6], 0.02, 0x8a8f90); for (const e of [-1, 1]) for (const f of [-1, 1]) rod(k, [5.75 + e * 0.9, Y - 0.1, f * 1.2], [5.75 + e * 0.6, T3 + 1.3, f * 2], 0.025, 0x2a2e30); k.box("lampWarm", 5.75, T3 + 0.95, 0, 0.3, 0.05, 6, show); k.lamp([5.75, T3 + 0.4, 0], 0xffc888, 30, 11); }, (g) => lastLift(g, 5.75, T2 - 0.12, 0, Y - 0.1));
  stairTower(k, 16.9, 0, Math.PI / 2, 4, Y / 4, 0x8a6a20, [[4, "end"]]); under(k, 2.6, Y - 1, 0, 120, 22); under(k, 10, Y - 1, 0, 120, 22);
}

// ---------------------------------------------------------------- the road and the offices
function landside(k: Kit) {
  const shed: Style = { ...STYLES.shed, storey: 4.6, roof: { ...STYLES.shed.roof, open: true } };
  for (const s of sides) {
    const office: Style = { ...STYLES.factory, wall: s > 0 ? paint("limewash", 0xd8e4e8) : paint("oldBrick", 0xffe8dc), inner: paint("limewash", s > 0 ? 0xe0ece8 : 0xf0e0cc), storey: 3.5, thick: 0.3, window: { ...STYLES.factory.window, h: 1.5 }, roof: { kind: "flat", m: paint("tarRoof") } };
    plan.at(s > 0 ? {} : { yaw: Math.PI, flip: true }, () => {
      const b = building(k, { x0: 34, x1: 46, z0: 15, z1: 29, floors: 2, style: office, doors: [["x-", 18, 0, { w: 1.8 }], ["z+", 40, 0, { w: 1.8 }], ["z-", 38, 0, { w: 1.8 }], ["x+", 26, 0, { w: 1.6 }]], windows: [["x-", 25, 1], ["x-", 18.4, 1], ["z-", 38, 1]], stairs: [{ side: "x+", from: 16.8, toward: "+" }], dress: ["office", "office"], head: "open", gaps: [["x-", 22, 2.4], ["z-", 38, 2]], lit: 0.75 });
      const roof = b.y.at(-1)!; plan.guard(b.windows.flat()); plan.guard(b.doors[0]!.slice(0, 2)); plan.line([34, 27], [34, 17], roof, [-1, 0], 3, { marksman: true }); unseen(k, () => k.box("zinc", 38, roof, 22, 2.2, 1.1, 1.4, { tint: 0xc0c8c4, bevel: 0 })); cooler(k, 38, roof, 22, 2.2, 1.1, 1.4); k.prop("exterior_aircon_unit", 42, roof, 27, 0);
      const d = building(k, { x0: 34, x1: 46, z0: 40, z1: 57, floors: 1, style: shed, doors: [["x-", 48.5, 0, { w: 4.2, h: 3.4 }], ["z-", 40, 0, { w: 3.4, h: 3.2 }], ["z+", 40, 0, { w: 3.4, h: 3.2 }]], dress: ["workshop"], ridge: "z", clear: [[34, 46, 44, 53], [38, 42, 40, 57]] }); plan.guard(d.doors[0]!.slice(0, 2));
      unseen(k, () => fence(k, level(), [[EAST, 0], [EAST, END]], { kind: "wire", h: 3.2 })); for (const [x, z] of [[47.6, 12], [47.4, 33], [47.8, 37]] as const) k.prop("metal_trash_can", x, 0, z, x);
      k.prop("wooden_picnic_table", 36, 0, 33.4, 1.57); k.prop("utility_box_02", 33.7, 0, 27.4, -Math.PI / 2); k.prop("covered_car", 44, 0, 34.6, 0.1); k.prop("covered_car", 40.8, 0, 34.8, -0.05);
      both(0, {}, [33.2, 31.4, 32.2, 30.6]);
    });
    mesh(k, EAST, s, END, 3.2); offices(k, s); workshop(k, s); under(k, 40, 4.4, s * 48.5, 60, 14); under(k, 32.4, 4.6, s * 22, 36, 14); k.lamp([47.4, 3.4, s * 24], SODIUM, 26, 13); k.box("lampAmber", 46.2, 3.6, s * 24, 0.1, 0.2, 0.5, show); k.lamp([47.4, 3.4, s * 46], SODIUM, 26, 13); k.box("lampAmber", 46.2, 3.6, s * 46, 0.1, 0.2, 0.5, show);
    // lorries waiting for a turn that isn't coming
    lorry(k, 24.6, s * 21, 0, s > 0 ? 0x33558c : 0x8a3a3c, (q) => loose(q, { ...LOAD, z: -1.2, L: FT40, near: true, look: s > 0 ? COLD[0]! : WARM[0]! })); lorry(k, 29, s * 41, Math.PI, 0xe0dcd0, (q) => loose(q, { ...LOAD, z: -4, L: FT20, look: s > 0 ? COLD[2]! : WARM[2]! })); lorry(k, 25, s * 62, 0, 0xc89a30);
    dashes(k, [26.8, s * 8], [26.8, s * 78], 0.14, 3, 3, 0xe0dcd0); for (const x of [21.4, 32.4]) k.slab("limewash", x - 0.07, x + 0.07, -0.01, 0.012, s * 6, s * 78, { ...show, tint: 0xe0dcd0 }); k.slab("concrete", 33, EAST, -0.02, 0.03, s * 10, s * 39, { ...show, tint: 0xd0ccc4 });
    barriers(k, level(), [[33, s * 62], [38, s * 62]], "concrete"); barriers(k, level(), [[44, s * 70], [44, s * 74.2]], "concrete");
  }
  // the gate: a roof over the road's shoulder with the clerks' booths under it
  const G = 5.4, rib = 0x3a6f78; k.slab("paint", 33, 47.6, G - 0.5, G, -8, 8, { tint: 0xd8dcd8, bevel: 0.05 }); for (const z of [-8.02, 8.02]) k.slab("paint", 33, 47.6, G - 0.5, G - 0.1, z - 0.02, z + 0.02, { ...show, tint: rib }); k.slab("paint", 32.96, 33, G - 0.5, G - 0.1, -8, 8, { ...show, tint: rib }); k.slab("paint", 32.8, 33.05, G, G + 0.95, -8, -1.4, { tint: 0xd8dcd8, bevel: 0.02 }); k.slab("paint", 32.8, 33.05, G, G + 0.95, 1.4, 8, { tint: 0xd8dcd8, bevel: 0.02 });
  for (const z of [-4.8, 4.8]) paintOn(new Pen(k, "paint"), wall(32.95, G - 0.42, z, -Math.PI / 2), "DRIVERS REPORT HERE", 0, 0, 0.27, hue(0xf0ece0), { middle: true });
  for (const x of [34, 40.4, 46.8]) for (const z of [-7.2, 7.2]) k.box("paint", x, 0, z, 0.4, G - 0.5, 0.4, { tint: rib, bevel: 0.03 }); for (const z of [-3.8, 3.8]) { k.slab("concrete", 35.4, 45, 0, 0.16, z - 1, z + 1, { bevel: 0.03, tint: 0xd8c890 }); k.box("paint", 39.4, 0.16, z, 3, 2.7, 1.7, { tint: 0xe0dcd0, bevel: 0.04 }); booth(k, 39.4, 0.16, z, z > 0 ? 1 : 2); under(k, 37, G - 0.5, z * 1.5, 34, 13); }
  for (const s of sides) { unseen(k, () => rod(k, [35.6, 1.0, s * 2.7], [35.6, 1.0, s * 0.1], 0.05, 0xe04030)); k.box("paint", 35.6, 0, s * 2.7, 0.3, 1.15, 0.3, { tint: 0xe0b030, bevel: 0.03 }); barrier(k, 35.6, s); unseen(k, () => k.box("zinc", 43, G, s * 4.6, 2, 1.0, 1.6, { tint: 0xc0c8c4, bevel: 0 })); cooler(k, 43, G, s * 4.6, 2, 1, 1.6); }
  const [hx] = stairs(k, 25.2, 0, 0, "x+", 2.2, G, { kind: "open", hideStringerEnd: true, rails: [1, -1], rail: "iron" }); landing(k, hx, 33.1, G, -1.2, 1.2, {});
  // over the fence: a tank farm and somebody else's boxes
  for (const s of sides) { for (const [x, z, q] of [[62, 14, 7], [80, 16, 7], [63, 35, 8], [84, 40, 9], [62, 58, 6]] as const) { tank(k, x, s * z, q, s > 0 ? 0xa8b4b8 : 0xb8aa9c, q); k.box("neonRose", x, q * 1.35 + 0.8, s * z, 0.3, 0.3, 0.3, show); } mast(k, 54, s * 26, 12, 1.2, 160); mast(k, 54, s * 64, 12, 1.2, 160); }
  for (const s of sides) beyond(k, s, END, s > 0 ? COLD : WARM);
  // the world outside: a town over the water and more cranes down the coast
  horizon(k, "city", { r: 350, y: -2, high: 0.62, lit: true, tint: 0x4a5264 }); for (const [x, z, t] of [[-20, 150, 0x33404c], [-22, 215, 0x2e3a46], [-20, -160, 0x4a3430], [-24, -230, 0x3a302e]] as const) far(k, x, z, t);
  for (const x of [HULL[0] - 0.1, EAST + 0.1]) k.clip(x, x + Math.sign(x) * 3, -5, 40, -END - 3, END + 3); for (const s of sides) { k.clip(-57, EAST + 3, -5, 40, s * END, s * (END + 3)); k.clip(-57, QUAY - 0.01, -5, 40, s * 73, s * (END + 3)); } k.clip(-57, EAST + 3, 39.5, 41, -END - 3, END + 3);
}
/** A crane down the coast with its boom up. */
function far(k: Kit, x: number, z: number, tint: number) { const m = paint("paint", tint); for (const a of [0, 17]) { for (const b of [-5, 5]) k.box("paint", x + a, 0, z + b, 1.2, 24, 1.2, { ...show, tint }); k.box("paint", x + a, 22, z, 1.2, 1.4, 11, { ...show, tint }); } k.box("paint", x + 14, 24, z, 40, 1.4, 4, { ...show, tint }); for (const b of [-2, 2]) beam(k, m, [x - 4, 24, z + b], [x - 14, 58, z + b], 1); beam(k, m, [x + 8, 38, z], [x + 17, 24, z], 0.8); beam(k, m, [x + 8, 38, z], [x, 24, z], 0.8); for (const p of [[x - 14, 58], [x + 8, 38]] as const) k.box("neonRose", p[0], p[1], z, 0.8, 0.8, 0.8, show); for (const a of [0, 10, 20]) k.box("lampAmber", x + a, 23, z + 4, 1, 0.5, 1, show); }

// ---------------------------------------------------------------- bots
function fights() {
  const far = { marksman: true }, crouch = { crouch: true }, B = CRANE.boom, z = CRANE.z;
  // ship: hold, deck, end roofs
  both(HOLD, {}, [-47, 7.8, -44, 7.6], [-45, 24.4, -41.4, 24], [-49.6, 32, -47.2, 32.4], [-43, 34.6, -44.6, 35.2], [-40, 15, -42.2, 16.4]); both(DECK, {}, [-40.6, 33, -39, 30.8], [-39.6, 9.4, -38, 7.6], [-50.8, 33.6, -50.4, 24]); both(DECK, { ...far, ...crouch }, [-39.4, 25.6, -37.6, 25.4]); both(DECK + 2.8, far, [-46.5, 69.4, -44.4, 68.6]);
  // quay and pontoon
  both(0, {}, [-23.5, 11, -28, 10.4], [-30.5, 36.2, -31.8, 35.2], [-12.6, 25.6, -7, 24.4], [-27, 45, -29.2, 44.4], [-19.4, 25.2, -17.6, 20.6]); both(0, far, [-26, 69.6, -21, 66]); both(PONT, {}, [-35.6, 12.6, -35.2, 9.6], [-35.4, 32.4, -35.2, 29.6]);
  // lanes, road, alley
  both(0, {}, [1.2, 24.6, 1.2, 20.6], [-3.4, 9.4, -2.6, 6.4], [4.6, 23.6, 1, 22.4], [10.4, 23.4, 12.4, 21.6], [12.3, 52.4, 12.6, 49], [14.6, 25, 13, 23.6], [17.8, 20.6, 21.2, 21], [24.6, 31.4, 26.9, 30], [21.4, 6, 22.6, 4.6], [47.2, 14, 47.2, 11], [39.4, 6.2, 36, 6.2], [5.75, 16, 5.75, 9.6], [-1.2, 43.4, -3.2, 40.6]);
  // box tops
  both(T2, crouch, [3.4, 11, 3.4, 9.6], [5.8, 20.4, 3, 20.4], [16.6, 28, 16.6, 25]); both(T1, crouch, [8.2, 11.4, 8.4, 9.6]);
  // cranes: portal, boom, house, and the yard crane
  both(CRANE.portal, { ...far, ...crouch }, [-24.5, z - half + 0.5, -23.2, z - half - 0.4]); both(B, { ...far, ...crouch }, [-41.5, z + 0.9, -42.8, z - 0.6], [2.6, z + 1, 2.6, z - 0.8]); both(B, far, [-9.6, z, -7, z - 1.6]); for (const s of sides) { plan.post([5.75, 12, s * 1.6], [8, 12, s * 1.7], { ...far }); plan.post([44, 5.4, s * 4.6], [34, 5.4, s * 3], { ...far, crouch: true }); }
}
const half = CRANE.half;

/** A lane from the south end to the middle, carried on to the other end. */
const across = (l: V3[]): V3[] => { const m = l.map((p): V3 => [p[0], p[1], -p[2]]).reverse(); return Math.abs(l.at(-1)![2]) < 0.1 ? [...l, ...m.slice(1)] : [...l, ...m]; };
const nightcrane: MapPlan = {
  id: "nightcrane", sound: { music: "freighter", bed: "freighter" },
  bounds: { min: [-54, -3.4, -81], max: [50, 29, 81] },
  sky: { hdr: "qwantani_moonrise_puresky", sunAzimuth: 1.9, sunColor: [1.3, 1.9, 3], skyScale: 0.33 },
  look: { exposure: 1.42, fogDensity: 0.0042, fogHeight: 12, fogTint: [1.06, 0.98, 0.98], shafts: 0.7, lift: [0.002, 0.005, 0.014], gain: [1.02, 1, 1], saturation: 1.1, bloom: 0.12, haze: 0.0011, drift: 1 },
  wide: { cell: 0.5, roof: 21, reach: 1.35 }, uniform: { enemy: 0xe07a30, friend: 0x5f9fd0 }, water: "calm",
  lanes: [
    across([[-20, 0, 72], [-27, 0, 60], [-23.5, 0, 45], [-23, 0, 37], [-27.6, 0, 20], [-28, 0, 10], [-26, 0, 0]]),
    across([[-4, 0, 73], [-1, 0, 62], [-0.9, 0, 48], [-3.1, 0, 38], [-3.1, 0, 23], [-0.6, 0, 18], [-2.6, 0, 10], [-3, 0, 0]]),
    across([[8, 0, 73], [12.4, 0, 60], [13, 0, 48], [12.6, 0, 40], [12.4, 0, 28], [13, 0, 21], [12.4, 0, 8], [9, 0, 0]]),
    across([[28, 0, 74], [30, 0, 62], [31.4, 0, 52], [31.4, 0, 32], [28.4, 0, 20], [29, 0, 9], [23, 0, 3], [23, 0, 0]]),
    across([[36, 0, 73], [40, 0, 60], [40, 0, 48], [40, 0, 37], [47.2, 0, 33], [47.2, 0, 12], [42, 0, 0]]),
    across([[-22, 0, 73], [-28, 0, 63], [-38, DECK, 63], [-39.4, DECK, 58], [-47.9, DECK, 56], [-47.9, HOLD, 47], [-44.6, HOLD, 40], [-42, HOLD, 32], [-41, HOLD, 23], [-43, HOLD, 10], [-41, HOLD, 0]]),
    across([[12, 0, 74], [8.25, 0, 66], [8.25, T2, 55], [5.75, T2, 50], [5.75, T2 + 0.12, 42], [5.75, T2, 33], [8.25, T2, 24], [5.75, T2, 18], [8, T2, 12], [8.5, T1, 17], [10.2, T1, 14], [10.25, 0, 19.4], [12.4, 0, 8], [9, 0, 0]]),
    across([[-22, 0, 73], [-28, 0, 63], [-38, DECK, 63], [-39.2, DECK, 50], [-39.2, DECK, 30], [-39.2, DECK, 12], [-39, DECK, 0]]),
  ],
  spawns: plan.spawns([[-18, 0, 74], [-8, 0, 75], [-2, 0, 71], [4, 0, 75], [12, 0, 72], [18, 0, 75], [30, 0, 75], [38, 0, 72]]),
  posts: plan.posts, menu: { pos: [-1, 9.4, 30], look: [-18, 9, -14] },
  ambience: [{ cue: "waves", at: [-35.5, -1, 0], radius: 34, gain: 0.6 }, { cue: "generator", at: [14.5, 1, 23], radius: 18, gain: 0.55 }, { cue: "generator", at: [14.5, 1, -23], radius: 18, gain: 0.55 }, { cue: "creak", at: [5.75, 8, 0], radius: 24, gain: 0.7 }],
  build: (k) => plan.build(k, () => {}, () => { nth = 0; ground(k); ship(k); quay(k); stacks(k); boxes.draw(k); landside(k); fights(); }),
};
export default nightcrane;
