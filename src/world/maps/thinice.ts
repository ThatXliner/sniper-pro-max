import type { Kit, MapPlan } from "../kit";
import { lathe, luck, sizes, lump, seen, under, pare } from "../parts/hand";
import { building, mass, STYLES, type Built, type Style } from "../parts/buildings";
import { beam, IRON, on, paint, pole, prism, spot, STONE, type Dir, type Face, type V3 } from "../parts/forms";
import { pine } from "../parts/green";
import { bulbs, item, pendant, signboard } from "../parts/inside";
import { lit } from "../parts/moods";
import { loose } from "../parts/loose";
import { noise } from "../parts/mesh";
import { place, Plan } from "../parts/plan";
import { narrowBoat, skiff } from "../parts/vehicles";
import { bridge, landing, rail, runOf, stairs, takeoff, wallLamp } from "../parts/ways";
import { barrels, bench, campfire, lampPost, stall } from "../parts/yard";
import { grain, recover, unseeable, without, type Swap } from "./thinice/finish";
import { instead } from "./thinice/lean";
import { cut, fire, ice, kerb, lived, rowboat, shards, strides } from "./thinice/fair";
import { deck, ship } from "./thinice/ship";
import { lived as rooms } from "./thinice/rooms";
import { bank, blown, bunting, clear, clod, crest, cushion, drift, icicles, inside, lee, patch, sledge, snowGable, trodden } from "./thinice/snow";

/*
 * A canal frozen solid between two rows of tall houses, with a skating fair on it and a barge jammed right across the middle.
 * You draw z > 0 and it's turned half way round for the others: tall houses down your left bank, a boathouse and a cafe down your right.
 * Ways over: the ice (through the hole in the barge, under her bow, or over her deck), a quay on each bank, the rooms of the houses, and the roofs, which go all the way if you make the jumps.
 */
const plan = new Plan("turn"), ICE = -2.4, BANK = 9, FRONT = 13.5, BACK = 22, F1 = 3.3, ROOF = 6.6, SHED = 3.4, END = 33, RUN = runOf(-ICE);

const snowy = paint("snow"), brick: Style = { ...STYLES.tenement, storey: F1, roof: { kind: "flat", m: snowy }, trim: paint("limewash", 0xf4ece0), window: { ...STYLES.tenement.window, every: 2.5 } };
const RED: Style = { ...brick, wall: paint("oldBrick", 0xf0c0b0), door: { ...brick.door, tint: 0x2f6a58 } }, BROWN: Style = { ...brick, wall: paint("tanBrick", 0xf0c8a0), door: { ...brick.door, tint: 0xa8402f }, inner: paint("rosePlaster", 0xfff0e4) };
const PALE: Style = { ...brick, wall: paint("limewash", 0x9cc4d0), door: { ...brick.door, tint: 0xd07a2f }, inner: paint("limewash", 0xf0e8dc) }, CREAM: Style = { ...brick, wall: paint("limewash", 0xf6d890), door: { ...brick.door, tint: 0x2f5f88 }, inner: paint("limewash", 0xe4ecec) };
const BOATS: Style = { ...STYLES.barn, storey: SHED, thick: 0.24, floor: paint("woodLight", 0xc0a488), roof: { kind: "flat", m: snowy }, trim: paint("limewash", 0xf4ece0) };

function half(k: Kit) { ground(k); const h = houses(k); fair(k); square(k); around(k); fights(h); }

// ---------------------------------------------------------------- quays
function ground(k: Kit) {
  const stone = paint("blocks", 0xd8d0cc);
  for (const s of [-1, 1]) {
    k.slab("cobble", Math.min(s * BANK, s * (BACK + 1)), Math.max(s * BANK, s * (BACK + 1)), -0.5, 0, 0, 24, { bevel: 0, tint: 0xe8e4e4 }); k.slab(stone.surf, Math.min(s * BANK, s * (BANK + 0.6)), Math.max(s * BANK, s * (BANK + 0.6)), ICE - 0.4, -0.49, 0, 24, { bevel: 0, tint: stone.tint });
    // the coping, one stone at a time
    for (let z = 0; z < 24; z += 1.5) k.slab("limewash", s > 0 ? BANK - 0.06 : -BANK - 0.6, s > 0 ? BANK + 0.6 : -BANK + 0.06, -0.28, 0.02, z + 0.006, z + 1.494, { bevel: 0.02, tint: STONE });
    // trodden snow: thick by the walls, thin down the middle
    const quay = inside(s > 0 ? BANK + 0.05 : -FRONT + 0.01, s > 0 ? FRONT - 0.01 : -BANK - 0.05, 0, 24.6); for (let z = 1; z < 24; z += 1.9) trodden(k, s * (FRONT - 0.35), 0, z, k.rand(0.7, 1.2), 1.5); for (let i = 0; i < 9; i++) patch(k, s * k.rand(BANK + 1.3, FRONT - 1.6), i * 0.0012, k.rand(1, 23), k.rand(0.5, 0.9), k.rand(1.2, 2.6), k.rand(-0.2, 0.2), quay);
    // iron rings and bollards along the edge
    for (const z of [5.4, 10.2, 17.4, 22]) { k.cyl("plating", s * (BANK + 0.42), 0, z, 0.15, 0.11, 0.5, 10, { tint: 0x33383c }); instead(k, () => k.cyl("snow", s * (BANK + 0.42), 0.5, z, 0.14, 0.09, 0.06, 10, { solid: false }), (g) => lump(g, "snow", [s * (BANK + 0.42), 0.51, z], [0.118, 0.075, 0.118], 0xffffff, { seg: 9, rows: 2, yaw: z })); }
  }
 // blown up against the walls, but trodden away where people go in and out
  { const W = (axis: "x" | "z", at: number, out: 1 | -1, a: number, b: number, much: number, ...doors: [number, number][]) => { const c = clear(doors); lee(k, axis, at, out, a, b, (u) => much * c(u) * Math.min(1, 0.45 + Math.min(u - a, b - u))); };
    W("z", -FRONT + 0.005, 1, 2.5, 11.5, 0.8, [8.6, 1.5]); W("z", -FRONT + 0.005, 1, 14.6, 24.6, 0.8, [21.8, 1.5]); W("x", 11.505, 1, -21.6, -FRONT, 0.7, [-15.6, 1.5]); W("x", 14.595, -1, -21.6, -FRONT, 0.7, [-15.6, 1.5]); W("x", 2.495, -1, -21.6, -FRONT, 0.8, [-15.4, 1.5]); W("x", 24.605, 1, -21.8, -FRONT, 0.9, [-16, 1.5]);
    W("z", FRONT - 0.005, -1, 2.4, 11, 0.7, [7.6, 3.4]); W("z", FRONT - 0.005, -1, 14.4, 24.4, 0.8, [21.6, 1.5]); W("x", 2.395, -1, FRONT, 21.8, 0.8, [17.6, 1.5]); W("x", 14.395, -1, FRONT, 21.8, 0.7, [16.6, 1.5]); W("x", 24.405, 1, FRONT, 21.8, 0.9, [17, 1.5]);
    W("z", BACK - 0.005, -1, 24.8, END - 0.4, 1); W("z", -BACK + 0.005, 1, 24.9, END - 0.4, 1); W("x", END + 0.29, -1, -21.8, 21.8, 1.05); W("x", 25.03, 1, -9.2, -3.7, 0.7); W("x", 25.03, 1, 3.7, 9.2, 0.7); W("x", 30.03, 1, -3.1, 3.1, 0.7, [1.4, 1.3]); W("x", 27.17, -1, -3.1, 3.1, 0.6); W("z", 3.03, 1, 27.1, 30.1, 0.6); W("z", -3.03, -1, 27.1, 30.1, 0.6); }
  k.slab("cobble", -BACK - 1, BACK + 1, -0.5, 0, 24, END + 1, { bevel: 0, tint: 0xe8e4e4 }); k.slab(stone.surf, -BANK, BANK, ICE - 0.4, -0.49, 24, 24.6, { bevel: 0, tint: stone.tint }); for (const [a, b] of [[-BANK, -3.2], [3.2, BANK]] as const) k.slab("limewash", a, b, -0.28, 0.02, 23.94, 24.6, { bevel: 0.02, tint: STONE });
  // down to the ice: wide steps from the square, and one against each quay
  stairs(k, 0, ICE, 20.55, "z+", 6.4, -ICE, { m: paint("blocks", 0xe0dcd8), rails: [1, -1], rail: "iron" }); for (const e of [-3.16, 3.16]) kerb(k, e, [20.55, ICE], [20.55 + RUN, 0], 0xe8e2dc);
  for (const [s, z] of [[-1, 7.6], [1, 21.2]] as const) { const [, , hz] = stairs(k, s * (BANK - 0.85), ICE, z, "z-", 1.6, -ICE, { m: paint("blocks", 0xe0dcd8), rails: [s > 0 ? -1 : 1], rail: "iron" }); k.slab("blocks", s > 0 ? BANK - 1.65 : -BANK, s > 0 ? BANK : -BANK + 1.65, ICE, 0, hz - 1.5, hz, { bevel: 0, tint: 0xe0dcd8 }); kerb(k, s * (BANK - 1.61), [z, ICE], [hz, 0], 0xe8e2dc); rail(k, [s * (BANK - 1.6), 0, hz - 1.5], [s * (BANK - 1.6), 0, hz], "iron"); }
}

// ---------------------------------------------------------------- the houses
interface Houses { tall: Built; tavern: Built; boats: Built; cafe: Built }
function houses(k: Kit): Houses {
  const own = plan.by(RED, PALE), next = plan.by(BROWN, CREAM), third = plan.by(CREAM, BROWN);
  const scans = k.props.length, was = sizes(k);
  // left bank: two tall ones, an alley between them that the bridge runs into
  const tall = building(k, { x0: -BACK, x1: -FRONT, z0: 2.5, z1: 11.5, floors: 2, style: own, doors: [["x+", 8.6], ["z+", -15.6], ["z-", -15.4], ["z-", -17.6, 1, { w: 1.6 }]], windows: [["x+", 5, 1], ["x+", 9, 1], ["z+", -15.6, 1]], stairs: [{ side: "x-", from: 10.4, toward: "-" }], dress: ["shop", "home"], gaps: [["z+", -16.4, 3.4], ["z-", -17.6, 3]], chimneys: [[-20.4, 10.4]], lit: 0.4, blank: ["x-"] });
  const tavern = building(k, { x0: -BACK, x1: -FRONT, z0: 14.6, z1: 24.6, floors: 2, style: next, doors: [["x+", 21.8], ["z+", -16], ["z-", -15.6]], windows: [["x+", 17.6], ["x+", 17.6, 1], ["z+", -16, 1]], stairs: [{ side: "x-", from: 23.4, toward: "-" }], dress: ["tavern", "bedroom"], gaps: [["z-", -16.4, 3.4]], chimneys: [[-20.4, 15.6]], lit: 0.4, blank: ["x-"] });
  takeoff(k, [-18, 11.45], [-14.8, 11.45], ROOF); takeoff(k, [-18, 14.65], [-14.8, 14.65], ROOF);
  // the landing people jump to from the other bank's boathouse
  landing(k, -19.4, -15.8, F1, 0.6, 2.5, { kind: "wood", rails: ["x0", "x1"] }); for (const x of [-19.2, -16]) beam(k, paint("wood", 0x9a7a5c), [x, F1 - 1.2, 2.45], [x, F1 - 0.16, 0.8], 0.12, 0.14); takeoff(k, [-19.2, 0.65], [-16, 0.65], F1); instead(k, () => k.slab("snow", -19.3, -18.7, F1, F1 + 0.07, 1.3, 2.4, { solid: false, bevel: 0.03 }), (g) => cushion(g, luck([-19.3, F1, 1.3], 71), (-19.3 + -18.7) / 2, F1, (1.3 + 2.4) / 2, 0.6, 2.4 - 1.3, 0.08));
  // stepped gables on the canal side, with somewhere to shoot from at each end of them
  for (const [z, st] of [[7, own], [19.6, next]] as const) steps(k, "x+", -FRONT, z, ROOF + 0.6, st);

  // right bank: the boathouse, open to the quay, and the cafe behind it
  const boats = building(k, { x0: FRONT, x1: BACK, z0: 2.4, z1: 11, floors: 1, style: { ...BOATS, wall: plan.by(paint("wood", 0x6f9a80), paint("wood", 0xd06a4c)) }, doors: [["x-", 7.6, 0, { w: 3.2, h: 2.7 }], ["z-", 17.6], ["z+", 14.9, 0, { w: 1.5, h: 2.3 }]], windows: [["x-", 4]], dress: ["workshop"], clear: [[14, 19, 3, 11]], bare: ["z-", "z+"], blank: ["x+"] });
  const cafe = building(k, { x0: FRONT, x1: BACK, z0: 14.4, z1: 24.4, floors: 2, style: { ...third, roof: { kind: "gable", m: paint("slate", 0xd8dce8), pitch: 0.7, over: 0.3 } }, ridge: "x", doors: [["x-", 21.6], ["z+", 17], ["z-", 16.6], ["z-", 17.6, 1, { w: 1.6 }]], windows: [["x-", 17.4], ["x-", 21.4, 1], ["x-", 17.4, 1], ["z+", 17, 1]], stairs: [{ side: "x+", from: 23.3, toward: "-" }], dress: ["tavern", "home"], chimneys: [[19.8, 19.4]], lit: 0.4, blank: ["x+"] });
  snowGable(k, { x0: FRONT, x1: BACK, z0: 14.4, z1: 24.4, y: ROOF, pitch: 0.7, over: 0.3, ridge: "x" });
  landing(k, 15.8, 19.4, F1, 13.2, 14.4, { kind: "wood", rails: ["x0", "x1"] }); for (const x of [16, 19.2]) beam(k, paint("wood", 0x9a7a5c), [x, F1 - 1.2, 14.35], [x, F1 - 0.16, 13.35], 0.12, 0.14); takeoff(k, [16, 13.25], [19.2, 13.25], F1); for (const z of [10.86, 2.54]) k.slab("limewash", FRONT, BACK, SHED - 0.1, SHED + 0.015, z - 0.15, z + 0.15, { bevel: 0, tint: 0xf4ece0 }); for (const z of [10.95, 2.45]) takeoff(k, [15.8, z], [19.4, z], SHED + 0.015);
  const [hx] = stairs(k, 16.4, 0, 11.68, "x+", 1.3, SHED, { kind: "open", m: paint("woodLight", 0xd8c0a0), rails: [1], rail: "wood" }); landing(k, hx, BACK, SHED, 11, 12.35, { kind: "wood", rails: ["z1"], legs: 0 });
  // a rowing eight's worth of clutter: a boat on trestles in there, one hung on the wall
  instead(k, () => skiff(k, [20.3, 0.62, 6.6], 0.05, { tint: 0xd8a04a }), (g) => rowboat(g, [20.3, 0.735, 6.6], 0.05, plan.by(0xd8a04a, 0x5a8fa8))); for (const z of [5.6, 7.6]) { k.box("wood", 20.3, 0, z, 1.4, 0.5, 0.16, { tint: 0xa88868, bevel: 0.02 }); } pendant(k, 17, SHED - 0.24, 6.8, 0.4, 18); k.box("wood", 15.4, SHED, 8.8, 1.5, 0.85, 1.1, { tint: 0xa88868, bevel: 0.03 }); instead(k, () => k.slab("snow", 14.6, 16.2, SHED + 0.84, SHED + 0.95, 8.2, 9.4, { solid: false, bevel: 0.05 }), (g) => cushion(g, luck([14.64, SHED + 0.845, 8.24], 71), (14.64 + 16.16) / 2, SHED + 0.845, (8.24 + 9.36) / 2, 16.16 - 14.64, 9.36 - 8.24, 0.12)); k.box("wood", 20.6, SHED, 4.6, 1.2, 0.95, 1.8, { tint: 0x8a7058, bevel: 0.03 }); instead(k, () => k.slab("snow", 19.9, 21.3, SHED + 0.94, SHED + 1.04, 3.6, 5.6, { solid: false, bevel: 0.05 }), (g) => cushion(g, luck([19.98, SHED + 0.945, 3.68], 71), (19.98 + 21.22) / 2, SHED + 0.945, (3.68 + 5.52) / 2, 21.22 - 19.98, 5.52 - 3.68, 0.12));

  // signs, lamps and icicles
  const left: Face = { k, side: "x+", at: -FRONT }, right: Face = { k, side: "x-", at: FRONT }; signboard(left, plan.by("SKATES FOR HIRE", "CHEESE - EELS"), 5, 2.72, 0.3, { board: paint("wood", plan.by(0x2f6a58, 0xb8602f)) }); signboard(left, plan.by("THE LAST HERRING", "THE WARM GOOSE"), 17.6, 2.72, 0.3, { board: paint("wood", plan.by(0x8a3428, 0x2f5f88)) }); signboard(right, plan.by("HOT SOUP", "PEA SOUP"), 17.4, 2.72, 0.34, { board: paint("wood", plan.by(0x2f5f88, 0x8a3428)) }); signboard(right, plan.by("TAR AND ROPE", "OARS MENDED"), 4.4, 2.75, 0.3, { board: paint("wood", 0xf0e4cc), ink: 0x3a3028 });
  for (const [f, z] of [[left, 10.4], [left, 20], [right, 19.6], [right, 10]] as const) wallLamp(f, z, 2.7, 22); icicles(left, 3, 11, ROOF - 0.3, 0.24, ROOF - 0.15, 0.255); icicles(left, 15, 24, ROOF - 0.3, 0.24, ROOF - 0.15, 0.255); icicles(right, 2.8, 5.6, SHED - 0.05, 0.05, 4.0, 0.045); for (const s of [2.4, 11]) icicles({ k, side: s > 5 ? "z+" : "z-", at: s }, 14, 21.6, SHED - 0.3, 0.05, SHED - 0.095, 0.0);
  rooms(k, plan, F1, scans); recover(k, WRONG, was); return { tall, tavern, boats, cafe };
}
/** The false front of a canal house: a stepped gable standing over the parapet, with a round window and a hoist. */
function steps(k: Kit, side: Dir, at: number, z: number, y: number, st: Style) {
  const f: Face = { k, side, at }, m = st.wall, hard = { solid: true, tint: m.tint }; for (const [w, a, b] of [[4.6, 0, 0.95], [3.3, 0.95, 1.75], [2.1, 1.75, 2.5], [1.0, 2.5, 3.1]] as const) { on(f, m.surf, z, y + a, -0.15, w, b - a, 0.3, hard); for (const e of [-1, 1]) on(f, "limewash", z + e * (w / 2 - 0.3), y + b, -0.15, 0.66, 0.1, 0.4, { solid: true, tint: 0xf4ece0, bevel: 0.02 }); for (const e of [-1, 1]) { const u = z + e * (w / 2 - 0.3), h = y + b + 0.09, p = spot(f, u, h, -0.15); instead(k, () => on(f, "snow", u, h, -0.15, 0.6, 0.08, 0.36, { bevel: 0.03 }), (g) => crest(g, luck(p, 72), (t) => spot(f, u + (t - 0.5) * 0.62, h - 0.002, -0.15), 3, [1, 0, 0], 0.38, 0.12)); } }
  on(f, "limewash", z, y + 0.75, 0.02, 0.9, 1.1, 0.05, { tint: 0xf4ece0 }); on(f, "winWarm", z, y + 0.85, 0.045, 0.66, 0.88, 0.02); on(f, "limewash", z, y + 0.85, 0.06, 0.05, 0.88, 0.03, { tint: 0xf4ece0 }); on(f, "limewash", z, y + 1.26, 0.06, 0.66, 0.05, 0.03, { tint: 0xf4ece0 }); on(f, "wood", z, y + 2.12, 0.5, 0.16, 0.18, 1.3, { tint: 0x8a6a4c }); const p: V3 = [at + (side === "x+" ? 1.0 : -1.0), y + 2.1, z]; k.cable(p, [p[0], p[1] - 0.9, p[2]], 0, 0.014); k.box("plating", p[0], p[1] - 1.05, p[2], 0.07, 0.2, 0.07, { solid: false, tint: IRON });
}

// ---------------------------------------------------------------- the skating fair
const CANAL = inside(-BANK + 0.01, BANK - 0.01, -23.99, 23.99), YARD = inside(-BACK + 0.01, BACK - 0.01, 24.62, END - 0.3);
const FAIR: [number[], number[]] = [[0xe0702e, 0xf6efe0], [0x2f78a0, 0xf6efe0]];
function fair(k: Kit) {
  const tints = plan.by(...FAIR);
  stall(k, [-4.6, ICE, 9.4], 0.25, { tints, wares: "cloth" }); stall(k, [4.7, ICE, 8.2], Math.PI / 2 + 0.2, { tints, wares: "fruit" }); stall(k, [-2.8, ICE, 16.8], Math.PI - 0.2, { tints, wares: "pots" });
  // swept snow, waist high, where you'd want it
  bank(k, [-1.4, 11], [2.4, 10.6], ICE); bank(k, [3.6, 18.6], [6.2, 17.6], ICE); bank(k, [-7.6, 13.4], [-5.2, 14.6], ICE); bank(k, [0.8, 5.6], [3.2, 5], ICE);
  // a canal boat frozen in along the right-hand wall: its roof is a step up to the quay
  narrowBoat(k, [7.6, ICE + 0.1, 10.6], 0, { long: 11, tint: plan.by(0x2f5a4a, 0x7a2f34), trim: 0xe0b850 }); seen(k, (g) => lived(g, [7.6, ICE + 0.1, 10.6], 5.5, plan.by(0x2f5a4a, 0x7a2f34), 0xe0b850)); instead(k, () => k.slab("snow", 7, 8.1, ICE + 1.88, ICE + 1.97, 7.2, 11.4, { solid: false, bevel: 0.04 }), (g) => cushion(g, luck([6.84, ICE + 1.9, 7.1], 71), (6.84 + 8.0) / 2, ICE + 1.9, (7.1 + 11.5) / 2, 8.0 - 6.84, 11.5 - 7.1, 0.09));
  instead(k, () => { skiff(k, [-7.4, ICE + 0.42, 18.8], 0.15, { over: true, tint: 0xb0502f }); drift(k, -7.4, ICE + 0.62, 18.8, 0.6, 0.2); }, (g) => rowboat(g, [-7.4, ICE + 0.43, 18.8], 0.15, 0xc05a34, true)); sledge(k, -1.2, ICE, 13.6, 0.7, "wood"); sledge(k, 2.6, ICE, 15, -1.9, "sacks"); instead(k, () => campfire(k, [1.2, ICE + 0.05, 13.2]), (g) => fire(g, [1.2, ICE + 0.01, 13.2])); barrels(k, [-6.6, ICE, 9.6], 2, true); bench(k, [-1.6, ICE, 19], 2.6); bench(k, [3.4, ICE, 12.4], -1.9);
  // the hole that gave the place its sign
  instead(k, () => { k.cyl("water", -5.8, ICE + 0.004, 5.6, 0.95, 0.95, 0.014, 11, { solid: false, tint: 0x4a7f90 }); for (let i = 0; i < 7; i++) { const a = i * 0.9; k.box("packIce", -5.8 + Math.cos(a) * 1.05, ICE - 0.02, 5.6 + Math.sin(a) * 1.05, 0.7, 0.09, 0.32, { yaw: -a + Math.PI / 2 + 0.2, pitch: 0.1, solid: false, tint: 0xf0faff }); } }, (g) => shards(g, -5.8, ICE, 5.6)); k.prop("rubber_duck_toy", -5.6, ICE + 0.03, 5.5, 2); k.props.at(-1)!.pos[1] -= 0.11; k.box("wood", -4.5, ICE, 5.2, 0.08, 1.25, 0.08, { tint: 0xa88868 }); signboard({ k, side: "z+", at: 5.24 }, plan.by("THIN ICE", "TOLD YOU"), -4.5, ICE + 0.85, 0.2, { board: paint("wood", 0xf0e4cc), ink: 0xa83028 });
  // blade marks and cracks
  instead(k, () => { for (let i = 0; i < 26; i++) { const r = k.rand(1.5, 5), x = k.rand(-5, 5), z = k.rand(5, 19), a0 = k.rand(0, 6), n = 6; for (let j = 0; j < n; j++) { const a = a0 + j * 0.16, u = x + Math.cos(a) * r, v = z + Math.sin(a) * r; if (Math.abs(u) > 8.6 || v < 3.6 || v > 20) continue; k.box("snow", u, ICE + 0.003, v, 0.035, 0.006, r * 0.17, { yaw: -a, solid: false, bevel: 0 }); } } }, (g) => {
    const l = luck([0, ICE, 12], 74), y = ICE + 0.0035, ok = (x: number, z: number) => Math.abs(x) < 8.7 && z > 0.3 && z < 20.4 && Math.hypot(x + 5.8, z - 5.6) > 1.7 && Math.hypot(x - 1.2, z - 13.2) > 0.9 && !(x > 6.2 && z > 4.6 && z < 16.4);
    // rings and eights where people show off, and the way through the arch, which everybody takes
    for (let i = 0; i < 15; i++) { const r = l(1.3, 4.2), x = l(-5, 5), z = l(5, 19), a = l(0, 6), n = 5 + Math.round(r), b = l(1.1, 2.4), sq = l(0.86, 1); cut(g, y, (t) => [x + Math.cos(a + t * b) * r, z + Math.sin(a + t * b) * r * sq], n, 0.026, ok); if (l.one(2)) cut(g, y, (t) => [x + Math.cos(a + 0.1 + t * b * 0.8) * (r - 0.11), z + Math.sin(a + 0.1 + t * b * 0.8) * (r - 0.11) * sq], n, 0.02, ok); }
    for (let i = 0; i < 5; i++) strides(g, l, y, [l(-1.6, 1.6), l(0.4, 3)], Math.PI / 2 + l(-0.12, 0.12), 10, ok);
    for (let i = 0; i < 9; i++) blown(g, l, l(-8, 8), ICE + 0.001 + i * 0.0003, l(3.4, 20), l(0.5, 1.5), l(0.3, 0.8), l(-0.5, 0.5), CANAL);
  });
  for (const x of [-8.6, 8.6]) for (let z = 3; z < 23; z += 1.7) if (!(x > 0 && z < 17)) drift(k, x, ICE, z + k.rand(-0.4, 0.4), k.rand(0.5, 1), 0.35, CANAL);
  // the bridge, and lights strung from her mast to the gables
  without(k, "limewash", oldArch, () => bridge(k, [-BANK - 0.2, 0.02, 13], [BANK + 0.2, 0.02, 13], { kind: "stone", w: 3.2, bed: ICE - 0.1, m: paint("oldBrick", 0xe0c8bc) }));
  // its dressed stones, shoulder to shoulder
  { const L = 2 * BANK + 0.4, span = L - 1.2, bed = ICE - 0.12, low = (u: number) => bed + Math.sqrt(1 - u * u) * (0.54 - bed - 0.55), n = 44; instead(k, () => { for (let i = 0; i < n; i++) { const t = -Math.cos((Math.PI * i) / n) * 0.995, q = -Math.cos((Math.PI * (i + 1)) / n) * 0.995, a = [t * span / 2, low(t)] as const, b = [q * span / 2, low(q)] as const, l = Math.hypot(b[0] - a[0], b[1] - a[1]), o = [-(b[1] - a[1]) / l * 0.46, (b[0] - a[0]) / l * 0.46] as const; for (const e of [-1, 1]) prism(k, paint("limewash", i % 2 ? STONE : 0xd6c8b4), "z", 13 + e * 1.6, 13 + e * 1.74, [[a[0], a[1]], [b[0], b[1]], [b[0] + o[0], b[1] + o[1]], [a[0] + o[0], a[1] + o[1]]], false); } }, (g) => {
    // cut to meet: each joint square to the arch
    const at = (i: number): [number, number] => { const u = -Math.cos((Math.PI * i) / n) * 0.995; return [(u * span) / 2, low(u)]; }, out = (i: number): [number, number] => { const p = at(Math.max(0, i - 1)), q = at(Math.min(n, i + 1)), m = at(i), l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [m[0] - ((q[1] - p[1]) / l) * 0.46, m[1] + ((q[0] - p[0]) / l) * 0.46]; }, d = luck([0, 1, 13], 90);
    for (let i = 0; i < n; i++) { const f = d(0.82, 1.06), hex = Math.min(255, Math.round((i % 2 ? 0xe4 : 0xd6) * f)) * 0x10000 + Math.min(255, Math.round((i % 2 ? 0xd8 : 0xc8) * f)) * 0x100 + Math.min(255, Math.round((i % 2 ? 0xc6 : 0xb4) * f)); for (const e of [-1, 1]) pare(g, () => prism(g, paint("limewash", hex), "z", 13 + e * 1.58, 13 + e * 1.74, [at(i), at(i + 1), out(i + 1), out(i)], false), (_x, _y, nz) => nz * e < -0.9 && i > 5 && i < n - 6); }
  }); } for (const s of [-1, 1]) for (const e of [-1, 1]) { k.box("blocks", s * (BANK + 0.4), 0, 13 + e * 1.55, 0.6, 1.25, 0.6, { tint: 0xe8e0d8 }); instead(k, () => k.box("snow", s * (BANK + 0.4), 1.25, 13 + e * 1.55, 0.62, 0.12, 0.62, { bevel: 0.05 }), (g) => loose(g, "snow", (o) => cushion(o, luck([s * BANK, 1.25, 13 + e], 71), s * (BANK + 0.4), 1.248, 13 + e * 1.55, 0.64, 0.64, 0.13), { slope: { down: [0, 0, e], far: 0.42 } })); }
  instead(k, () => { for (const e of [-1, 1]) for (let i = 0; i < 6; i++) k.box("snow", -7.3 + i * 2.9, 0.95 + 0.6 * (1 - ((i - 2.5) / 3.1) ** 2), 13 + e * 1.45, k.rand(1.4, 2.4), 0.09, 0.3, { solid: false, bevel: 0.03 }); }, (g) => {
    // along the coping, joint by joint, so it lies on every stone
    const L = 2 * BANK + 0.4, span = L - 1.2, at = [0, ...Array.from({ length: 15 }, (_, i) => L / 2 - (span / 2) * Math.cos((Math.PI * i) / 14)), L], top = (z: number) => 0.97 + Math.min(0.6, L * 0.03) * (1 - (2 * z / L - 1) ** 2), over = (z: number) => { const i = Math.max(0, at.findIndex((q, j) => j > 0 && q >= z) - 1), [a, b] = [at[i]!, at[i + 1]!]; return top(a) + ((top(b) - top(a)) * (z - a)) / (b - a); };
    for (const e of [-1, 1]) { const l = luck([0, 1, 13 + e], 73); for (let i = 0; i < 4; i++) { const a = 0.35 + i * 4.5 + l(0, 0.5), b = Math.min(L - 0.3, a + l(3.2, 4.2)); crest(g, l, (t) => [a + (b - a) * t - L / 2, over(a + (b - a) * t) - 0.004, 13 + e * 1.45], 9, [0, 0, 1], 0.36, 0.1); } }
  });
  const nest = deck(-0.5) + 6.2; bulbs(k, [-0.5, nest, 0.3], [-FRONT + 0.3, ROOF + 1.6, 9.6], 18, 0.8); bulbs(k, [-0.5, nest, 0.3], [FRONT + 0.2, ROOF - 0.4, 15.2], 24, 1.1); bunting(k, [-FRONT, ROOF - 0.7, 17], [FRONT, ROOF - 0.7, 18.4], tints, 1.3); bunting(k, [-BANK - 0.4, 3.6, 11], [BANK + 0.4, 3.2, 10.4], tints, 0.9); pole(k, paint("wood", 0xc8a878), [-BANK - 0.4, 0, 11], [-BANK - 0.4, 3.7, 11], 0.05); pole(k, paint("wood", 0xc8a878), [BANK + 0.4, 0, 10.4], [BANK + 0.4, 3.3, 10.4], 0.05);
}

// ---------------------------------------------------------------- the square behind
function square(k: Kit) {
  // the skate hut keeps each square out of sight of the other
  const hut: Style = { ...STYLES.cottage, storey: 2.7, wall: paint("siding", plan.by(0xc85a30, 0x2f6f98)), base: undefined, quoins: false, trim: paint("wood", 0xf0e4cc), roof: { kind: "gable", m: paint("slate", 0xd0d4e0), pitch: 0.6, over: 0.35 } }, spot = { x0: -3, x1: 3, z0: 27.2, z1: 30, ridge: "x" as const }; mass(k, { ...spot, floors: 1, style: hut, faces: ["x-", "x+", "z-", "z+"], doors: [["z+", 1.4, 0, { w: 1.1 }]], lit: 1 }); snowGable(k, { ...spot, y: 2.7, pitch: 0.6, over: 0.35 }); signboard({ k, side: "z-", at: 27.2 }, "SKATES", 0, 2.02, 0.3, { board: paint("wood", 0xf0e4cc), ink: 0x3a3028 });
  // painted boards round the head of the canal
  for (const s of [-1, 1]) { const [a, b] = s < 0 ? [-9.2, -3.7] : [3.7, 9.2]; k.slab("siding", a, b, 0, 2.15, 24.9, 25, { bevel: 0, tint: plan.by(0xd87a44, 0x4a86a8) }); for (let x = a + 0.4; x < b; x += 1.15) k.slab("siding", x, x + 0.55, 0.12, 2.05, 24.88, 25.02, { solid: false, bevel: 0, tint: 0xf4ead4 }); for (const y of [0.05, 2.1]) k.slab("wood", a, b, y, y + 0.1, 24.85, 25.05, { bevel: 0, tint: 0x9a6a48 }); instead(k, () => k.slab("snow", a, b, 2.19, 2.28, 24.82, 25.08, { solid: false, bevel: 0.03 }), (g) => crest(g, luck([a, 2.2, 25], 72), (t) => [a + (b - a) * t, 2.195, 24.95], 10, [0, 0, 1], 0.25, 0.1)); }
  pine(k, [-7.6, 0, 28.6], { h: 9, snow: true, wide: 1.2 }); k.cyl("wood", -7.6, 0, 28.6, 1.0, 1.0, 0.45, 12, { tint: 0xa87850 }); instead(k, () => { for (let i = 0; i < 26; i++) { const t = i / 26, a = i * 1.35, r = 1.75 * (1 - t) + 0.12; k.dome(i % 3 ? "lampWarm" : "lampAmber", -7.6 + Math.cos(a) * r, 1.6 + t * 6.6, 28.6 + Math.sin(a) * r, 0.07, 1, 0xffffff, false); } }, (g) => { for (let i = 0; i < 30; i++) { const t = i / 30, a = i * 1.35, r = 1.8 * (1 - t) + 0.12, p: V3 = [-7.6 + Math.cos(a) * r, 1.55 + t * 6.6, 28.6 + Math.sin(a) * r]; lathe(g, i % 3 ? "lampWarm" : "lampAmber", p, [[0, -0.075], [0.042, -0.045], [0.05, 0], [0.03, 0.05]], { seg: 7 }); g.cyl("plating", p[0], p[1] + 0.045, p[2], 0.032, 0.026, 0.035, 5, { solid: false, tint: 0xc8a040 }); } }); k.lamp([-7.6, 3.4, 26.6], 0xffc070, 20, 9);
  // the gate to the ice
  const m = paint("wood", plan.by(0xc85a30, 0x2f6f98)); for (const s of [-1, 1]) { k.box("wood", s * 3.5, 0, 24.5, 0.3, 3.9, 0.3, { tint: m.tint }); k.cyl("paint", s * 3.5, 3.9, 24.5, 0.16, 0.02, 0.35, 10, { solid: false, tint: 0xe0b040 }); } k.box("wood", 0, 3.3, 24.5, 6.7, 0.2, 0.16, { solid: false, tint: m.tint }); for (const d of ["z+", "z-"] as const) signboard({ k, side: d, at: d === "z+" ? 24.55 : 24.45 }, "THE FROST FAIR", 0, 2.72, 0.42, { board: m, ink: 0xfff4dc }); instead(k, () => k.box("snow", 0, 3.5, 24.5, 6.4, 0.09, 0.24, { solid: false, bevel: 0.03 }), (g) => crest(g, luck([0, 3.5, 24.5], 72), (t) => [-3.3 + 6.6 * t, 3.495, 24.5], 12, [0, 0, 1], 0.17, 0.09));
  const tints = plan.by(...FAIR); stall(k, [6.6, 0, 27.6], Math.PI + 0.1, { tints, wares: "fruit" }); stall(k, [9.8, 0, 28.4], Math.PI - 0.3, { tints, wares: "pots" }); bank(k, [-13, 27.4], [-10.6, 28]); bank(k, [12.4, 26.8], [15, 26.6]);  sledge(k, 4.6, 0, 30.6, 0.9, "sacks"); sledge(k, -1.6, 0, 31.7, 1.7, "wood"); bench(k, [-7.6, 0, 31.4], Math.PI); bench(k, [-10.4, 0, 30], 1.4); barrels(k, [12.4, 0, 29.8], 3, true); k.prop("wooden_crate_02", 17.6, 0, 27, 0.3); k.prop("wooden_crate_02", 18.6, 0, 26.7, 0.1); k.prop("wooden_crate_01", 18.1, 0.45, 26.9, 0.6); item(k, "sacks", -18, 0, 32.9, Math.PI); item(k, "crates", 18.4, 0, 32.9, Math.PI);
  for (const [x, z, yaw] of [[-3.9, 24.2, 0], [10.8, 24.9, 0], [-11.4, 24.9, 0]] as const) lampPost(k, [x, 0, z], yaw, { kind: "old", on: true, power: 20 }); for (const s of [-1, 1]) lampPost(k, [s * 9.7, 0, 4.2], 0, { kind: "old", on: true, power: 16 });
  for (let i = 0; i < 14; i++) patch(k, k.rand(-20, 20), i * 0.0012, k.rand(25.6, 32.2), k.rand(1, 2.4), k.rand(0.7, 1.4), k.rand(-0.3, 0.3), YARD); for (const x of [-21, -14.4, -1, 6, 14.6, 21]) drift(k, x, 0, 32.7, k.rand(0.9, 1.5), 0.3, YARD); for (const [x, z] of [[-21.4, 13], [21.4, 12.4], [-21.4, 0.6], [21.3, -0.6], [-21.5, 26], [21.5, 25.6]] as const) drift(k, x, 0, z, 1.3, 0.3, inside(-BACK + 0.01, BACK - 0.01, z < 2 ? -2.3 : z < 20 ? 11.3 : 24.62, z < 2 ? 2.3 : z < 20 ? 14.3 : END));
  // things stood about on the quays
  bank(k, [-12.6, 1.4], [-11.2, 1.2], 0, 0.95, 1.2); bank(k, [-12.9, 15.6], [-11.4, 15.8], 0, 0.95, 1.2); bank(k, [11.4, 11.6], [12.9, 11.4], 0, 0.95, 1.2); bank(k, [10.4, 18], [11.9, 17.8], 0, 0.95, 1.2); barrels(k, [-12.8, 0, 6], 2, true); sledge(k, 11, 0, 5.2, 0.1, "wood"); bench(k, [-13, 0, 18.4], Math.PI / 2); k.prop("wooden_crate_02", 12.9, 0, 10.4, 0.2); item(k, "crates", -18.4, 0, 14.5, Math.PI); item(k, "barrels", 20.6, 0, 11.1, 0); item(k, "sacks", 21.9, 0, 0.9, -Math.PI / 2);
}

// ---------------------------------------------------------------- the rest of the town
function around(k: Kit) {
  const wall = paint("oldBrick", 0xd8c0b4); for (const s of [-1, 1]) for (const [a, b] of s < 0 ? [[-0.0, 2.5], [11.5, 14.6], [24.6, END]] as const : [[0, 2.4], [11, 14.4], [24.4, END]] as const) { k.slab(wall.surf, s > 0 ? BACK : -BACK - 0.4, s > 0 ? BACK + 0.4 : -BACK, -0.2, 3, a, b, { bevel: 0, tint: wall.tint }); const x0 = s > 0 ? BACK - 0.05 : -BACK - 0.45, x1 = x0 + 0.5, n = Math.max(1, Math.round((b - a) / 1.2)); instead(k, () => k.slab("snow", x0, s > 0 ? BACK + 0.45 : -BACK + 0.05, 3, 3.16, a, b, { bevel: 0.05 }), (g) => { for (let i = 0; i < n; i++) clod(g, (u, v) => [s > 0 ? x1 - 0.5 * v : x0 + 0.5 * v, 3, a + ((b - a) * (i + u)) / n], (p, v) => (v < 0.01 || v > 0.99 ? 0.09 : 0.13 + 0.06 * noise(p[0] * 3, p[2] * 1.6)), 0.36); }); }
  // where two walls don't quite meet you could see out over the snow
  seen(k, (g) => { pare(g, () => { g.slab(wall.surf, -BACK - 0.4, -20.9, -0.2, 3, END + 0.02, END + 0.32, { bevel: 0, tint: wall.tint }); g.slab(wall.surf, -21.2, BACK + 1, -0.2, 9, END + 0.9, END + 1, { bevel: 0, tint: 0x8a7468 }); for (const s of [-1, 1]) g.slab(wall.surf, Math.min(s * (BACK + 2.9), s * (BACK + 3)), Math.max(s * (BACK + 2.9), s * (BACK + 3)), -0.2, 9, 0, END, { bevel: 0, tint: 0x8a7468 }); }, under); crest(g, luck([-BACK, 3, END], 72), (t) => [-BACK - 0.4 + 1.6 * t, 2.99, END + 0.17], 4, [0, 0, 1], 0.42, 0.14, false); });
  const looks: Style[] = [RED, CREAM, BROWN, PALE, { ...brick, wall: paint("limewash", 0xe0a894) }].map((s) => ({ ...s, storey: 3.4, roof: { kind: "gable", m: paint("slate", 0xd0d4e0), pitch: 1.0, over: 0.12 } })); let n = 0;
  const house = (x0: number, x1: number, z0: number, z1: number, face: Dir, floors: number) => {
    const st = looks[n++ % 5]!, r = { x0, x1, z0, z1, ridge: face[0] as "x" | "z" }, draw = (g: Kit) => {
      mass(g, { ...r, floors, style: st, faces: [face], lit: 0.35 }); snowGable(g, { ...r, y: floors * 3.4, pitch: 1, over: 0.12 }, 0.13, face[1] === "+" ? [(face[0] === "x" ? x1 : z1) - 3.4, Infinity] : [-Infinity, (face[0] === "x" ? x0 : z0) + 3.4]);
    };
    if (z0 < 0 && plan.side < 0) instead(k, () => draw(k), (g) => place(g, { x: face === "x+" ? 0.035 : -0.035 }, () => draw(g))); else draw(k);
  };
  for (const s of [-1, 1]) for (const [z0, z1, f] of [[-0.2, 6.2, 3], [6.3, 12.4, 4], [12.5, 19, 3], [19.1, 25.4, 4], [25.5, 32, 3]] as const) house(s > 0 ? BACK + 2 : -BACK - 9, s > 0 ? BACK + 9 : -BACK - 2, z0, z1, s > 0 ? "x-" : "x+", f);
  for (const [x0, x1, f] of [[-21, -14.8, 3], [-14.7, -8.4, 4], [-8.3, -2.2, 3], [-2.1, 4.4, 4], [4.5, 10.6, 3], [10.7, 17, 4], [17.1, 23, 3]] as const) house(x0, x1, END + 0.3, END + 8, "z-", f);
}
function middle(k: Kit) {
  instead(k, () => k.slab("packIce", -BANK - 0.1, BANK + 0.1, ICE - 0.5, ICE, -24.1, 24.1, { bevel: 0, tint: 0xf4faff }), (g) => ice(g, BANK + 0.1, 24.1, ICE, [[-5.8, 5.6], [5.8, -5.6]], 0xf4faff)); ship(k, plan);
  // a church over the roofs, so there's always a north
  const x = -46, z = -8; k.box("oldBrick", x, 0, z, 8, 24, 8, { solid: false, bevel: 0, tint: 0xd8b0a0 }); for (const y of [15, 23.6]) k.box("limewash", x, y, z, 8.5, 0.5, 8.5, { solid: false, bevel: 0, tint: 0xf4ece0 }); for (const e of [-1.8, 1.8]) k.box("pane", x + 4.02, 17, z + e, 0.06, 4.4, 1.5, { solid: false, bevel: 0 }); k.cyl("limewash", x + 4.05, 12.4, z, 1.5, 1.5, 0.12, 20, { roll: -Math.PI / 2, solid: false, tint: 0x2f4a68 }); k.cyl("zinc", x, 24, z, 3.4, 2.4, 3, 8, { solid: false, tint: 0x7ab0a0 }); k.cyl("zinc", x, 27, z, 2.6, 0.05, 13, 8, { solid: false, tint: 0x7ab0a0 });
  k.slab("snow", -260, 260, -0.7, -0.15, END + 1, 260, { bevel: 0, solid: false }); k.slab("snow", -260, 260, -0.7, -0.15, -260, -END - 1, { bevel: 0, solid: false }); for (const s of [-1, 1]) k.slab("snow", Math.min(s * (BACK + 1), s * 260), Math.max(s * (BACK + 1), s * 260), -0.7, -0.15, -END - 1, END + 1, { bevel: 0, solid: false });
  for (const s of [-1, 1]) { k.clip(Math.min(s * (BACK + 0.02), s * (BACK + 3)), Math.max(s * (BACK + 0.02), s * (BACK + 3)), ICE - 1, 25, -END - 3, END + 3); k.clip(-BACK - 3, BACK + 3, -1, 25, Math.min(s * (END + 0.02), s * (END + 3)), Math.max(s * (END + 0.02), s * (END + 3))); } k.clip(-BACK - 3, BACK + 3, 24, 25, -END - 3, END + 3);
}

// ---------------------------------------------------------------- bots
function fights(h: Houses) {
  const far = { marksman: true }; plan.guard(h.tall.windows[1]!); plan.guard(h.cafe.windows[1]!); plan.guard(h.tavern.windows[1]!); plan.guard(h.boats.windows[0]!); plan.guard(h.tall.doors[0]!.slice(0, 1)); plan.guard(h.boats.doors[0]!.slice(1, 2)); plan.guard(h.cafe.doors[0]!.slice(0, 1));
  plan.row(ROOF, far, [-15.6, 5, -14.4, 3.9], [-15.6, 9, -14.4, 10.1], [-15.6, 17.4, -14.4, 16.2]); plan.row(SHED, {}, [15.4, 10, 14.3, 7.6], [20.8, 6.2, 19.4, 3.4]);
  plan.row(ICE, {}, [-4.8, 10.6, -6.6, 11.2], [0.6, 11.9, -2, 11.4], [5, 19.2, 6.9, 18.6], [-6.8, 15.2, -4.6, 15.4], [2.2, 6.3, 0.2, 6.4]);
  plan.row(0, {}, [-12, 2.4, -10.4, 1.4], [-12.2, 16.7, -10.6, 16.4], [12.2, 12.6, 10.6, 12.2], [11.2, 19, 12.6, 18.6], [-11.9, 28.8, -10, 28.6], [13.8, 27.7, 11.6, 27.4], [-19, 13, -17, 12.6], [16.4, 0.9, 14.6, 0.4]);
}
/** The bridge comes with loose stones round its arch. The dressed ring laid over them is the one to see. */
const oldArch = (x: number, y: number, z: number) => { const d = Math.abs(Math.abs(z) - 13); return d > 1.565 && d < 1.6705 && Math.abs(d - 1.66) > 0.003 && y < 1.3 && Math.abs(x) < BANK + 0.1; };
/** A flat roof is one paint right through, so the rooms under it had snow for a ceiling, and stairs in a room with a wooden floor had it up their sides. */
const indoors = (x: number, z: number) => Math.abs(x) > FRONT && Math.abs(x) < BACK && Math.abs(z) > 2.4 && Math.abs(z) < 24.6, WRONG: Swap[] = [
  { from: "snow", to: "limewash", tint: 0xf6efe2, is: (x, y, z, _x, ny) => y > 3 && y < 6.61 && ny < 0.1 && indoors(x, z) && (ny < -0.9 || (Math.abs(x) < BACK - 0.05 && Math.abs(x) > FRONT + 0.05)) && !(y > SHED && y < 6.3) },
  { from: "parquet", to: "limewash", tint: 0xe9dcc6, is: (_x, _y, _z, _nx, ny) => Math.abs(ny) < 0.6 },
];
const across = (l: V3[]): V3[] => [...l, ...l.map((p) => plan.twinOf(p)).reverse()];
// over the barge, which isn't the same both ways round: from the bow to the stern, and back
const OVER: V3[] = [[12.6, 0.02, 0], [8, deck(8) + 0.03, 0], [5.6, deck(5.6), 1.2], [0, deck(0), 1.4], [-3.6, deck(-3.6), 0.4], [-6, deck(-6), 1.9], [-10.4, 0, 1.95]], RIGHT: V3[] = [[13.4, 0, 27.6], [11, 0, 22], [10.8, 0, 14], [12, 0, 7.6], [16.4, 0, 7.4], [17.6, 0, 3.6], [17.6, 0, 1]], LEFT: V3[] = [[-13.4, 0, 26], [-11, 0, 20], [-11, 0, 13], [-10.6, 0, 7]], turned = (p: V3) => plan.twinOf(p);
const mood = lit("morning", 1.25, { exposure: 0.8, fogTint: [0.94, 1, 1.1], gain: [1, 1, 1.02], lift: [0, 0.004, 0.012], saturation: 1.06 });
const thinice: MapPlan = {
  id: "thinice", ...mood, sky: { ...mood.sky, sunColor: [10.6, 9.9, 8.7] }, sound: { music: "souk", bed: "rooftops" },
  bounds: { min: [-BACK - 0.5, ICE - 1.4, -END - 0.5], max: [BACK + 0.5, 11.5, END + 0.5] },
  wide: { cell: 0.5, roof: 8, reach: 1 }, uniform: { enemy: 0xc04a2c, friend: 0x2c6a94 },
  lanes: [...plan.lanes(
    across([[4.6, 0, 29], [3.2, 0, 26], [0, 0, 25], [0, ICE, 20], [0.6, ICE, 16.4], [-3.4, ICE, 12], [-0.4, ICE, 7.6], [-0.4, ICE, 2]]),
    [[-10, 0, 26.6], [-11, 0, 20], [-11, 0, 13], [-10.6, 0, 7], [-11, 0, 0], [-10.6, 0, -6], [-11, 0, -13], [-11, 0, -20], [-10, 0, -26.6]],
    across([[-16, 0, 27], [-16, 0, 22], [-15.6, 0, 16], [-15.6, 0, 13], [-15.6, 0, 9.6], [-15.4, 0, 4.4], [-15.4, 0, 0.6]]),
  ), [...RIGHT, ...OVER, ...LEFT.map(turned).reverse()], [...LEFT, ...OVER.toReversed(), ...RIGHT.map(turned).reverse()]],
  spawns: plan.spawns([[-19, 0, 28.6], [-16, 0, 30.6], [-20.6, 0, 31.6], [-1, 0, 31.4], [1.6, 0, 32], [15, 0, 29.4], [17.6, 0, 31], [20, 0, 28.8]]),
  posts: plan.posts, menu: { pos: [11.6, 4.4, 15.6], look: [-4, 0.2, -4] },
  ice: [{ x: [-BANK - 0.1, BANK + 0.1], z: [-24.1, 24.1], y: ICE, holes: [[-5.8, 5.6, 1.1], [5.8, -5.6, 1.1]] }],
  ambience: [{ cue: "creak", at: [0, -0.5, 0], radius: 14, gain: 0.7 }, { cue: "wind", at: [0, 9, 0], radius: 45, gain: 0.35 }],
  build: (k) => { plan.build(k, half, middle); unseeable(k, "slate"); grain(k); },
};
export default thinice;
