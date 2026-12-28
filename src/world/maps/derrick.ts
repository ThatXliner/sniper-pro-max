import type { Kit, MapPlan } from "../kit";
import { rod, shade } from "../steelwork";
import { building, STYLES, type Built } from "../parts/buildings";
import { IRON, around, beam, mix, paint, pole, type V2, type V3 } from "../parts/forms";
import { ground, horizon, noise, scatter, smooth, stones } from "../parts/ground";
import { signboard } from "../parts/inside";
import { lowWall } from "../parts/masonry";
import { lit } from "../parts/moods";
import { Plan } from "../parts/plan";
import { lattice, tank } from "../parts/steel";
import { car, van } from "../parts/vehicles";
import { catwalk, landing, rail, ramp, stairs, takeoff } from "../parts/ways";
import { bars, pebbles, sacks, sink, wires } from "./derrick/thrift";
import { barrels, crates, lampPost, pallet, poles, sandbags } from "../parts/yard";

/*
 * A drilling rig in the desert, on a pad between two crews who each think the other one lost the oil.
 * Everything is laid out for the south crew (z > 0) and turned half way round for the north. The mast stands in the middle and goes up in stages:
 * under the floor (open all round), the floor (open to the ends), the board (sheeted at the ends, open to the sides), the monkey board (open to everybody), the crown.
 * Ways over: under the rig by the wellhead, up the pipe ramp and across the floor, down the long lane on either side, over the mud tanks and up the flowline, over the oil tanks and along the pipes.
 */
const plan = new Plan("turn"), FLOOR = 5.2, BOARD = 10.2, MONKEY = 15, CROWN = 18.6, MUD = 2.6, X = 7.4, Z = 5.5, SIDE = 22, END = 30;
const RED = 0xb8452c, TEAL = 0x2f7f86, OCHRE = 0xd89a34, BONE = 0xe8dcc4, GREY = 0x7a807c, steel = (tint: number) => paint("shipPaint", tint);
/** Half the width of the mast at some height. */
const half = (y: number) => mix(4.3, 1.25, (y - FLOOR) / (19.6 - FLOOR));

const land = ground({
  x: [-SIDE - 2, SIDE + 2], z: [-END - 2, END + 2], step: 2, s: "sand", tint: 0xfff4e4, steep: null, beyond: 320, rim: { h: 7, w: 26 },
  height: (x, z) => { const u = Math.hypot(Math.max(0, Math.abs(x) - SIDE), Math.max(0, Math.abs(z) - END)); return u * 0.05 * noise(x / 30 + 3, z / 30) + smooth(40, 200, u) * 14 * noise(x / 80, z / 80 + 5); },
  patches: [{ s: "grit", tint: 0xf4e4d0, where: (x, z) => 1 - smooth(9, 16, Math.hypot(x * 0.75, z * 0.55)) }, { s: "cracked", tint: 0xf0e0cc, where: (x, z) => smooth(0.62, 0.8, noise(x / 8 + 9, z / 8 + 2)) * (Math.abs(x) < SIDE && Math.abs(z) < END ? 0.8 : 0) }],
});

function side(k: Kit) { rig(k); const house = west(k); east(k); home(k); fights(house); }

// ---------------------------------------------------------------- the rig, one half of it
function rig(k: Kit) {
  const own = plan.by(RED, TEAL);
  // the ramp pipe is dragged up, the catwalk at its foot, and a rack of pipe on each side
  ramp(k, [0, 0.9, 13.4], [0, FLOOR, Z], 2.4, { m: paint("enamel", 0xb8ac9a), cleats: true, thick: 0.14 }); for (const e of [-1, 1]) { beam(k, steel(own), [e * 1.24, 1.12, 13.4], [e * 1.24, FLOOR + 0.22, Z], 0.12, 0.34); beam(k, steel(own), [e * 1.1, 0, 9.4], [e * 1.1, FLOOR - 2.4, 9.4], 0.18, 0.18); }
  k.slab("enamel", -1.2, 1.2, 0.78, 0.9, 13.4, 22, { bevel: 0, tint: 0xb8ac9a }); for (const e of [-1, 1]) k.slab("shipPaint", e * 1.14 - 0.08, e * 1.14 + 0.08, 0.02, 0.88, 13.4, 22, { bevel: 0.01, tint: own }); k.slab("shipPaint", -1.1, 1.1, 0, 0.78, 13.45, 13.6, { bevel: 0, tint: own }); ramp(k, [0, 0, 24], [0, 0.9, 22], 2.3, { m: paint("enamel", 0xb8ac9a) });
  rack(k, 1.6, 5.4, 14.2, 21.8, 0.12, plan.by(0x8a6a5a, 0x6a7a80)); rack(k, -4.6, -1.6, 14.6, 21.4, 0.17, plan.by(0x9a5a40, 0x5a8a88));
  // up from the floor to the board on this side, looking out over the lane
  stairs(k, 5.2, FLOOR, 3.6, "z-", 1.1, BOARD - FLOOR, { kind: "iron", rails: [1, -1], tint: own }); landing(k, 4.4, 5.9, BOARD, -4.9, -3.5, { rails: ["x1", "z0"] });
  // and up from the board to the monkey board, outside the sheeting, looking out at the end
  stairs(k, -2.9, BOARD, 4.65, "x+", 1.05, MONKEY - BOARD, { kind: "iron", rails: [1, -1], tint: own }); landing(k, 3.9, 5.2, MONKEY, 1.7, 5.3, { rails: ["x1", "z1"] }); landing(k, 2.9, 3.9, MONKEY, 1.7, 3, { rails: ["z0"] }); rail(k, [2.9, MONKEY, 3], [3.9, MONKEY, 3], "iron"); rail(k, [3.92, MONKEY, 3], [3.92, MONKEY, 4], "iron"); beam(k, steel(own), [2, MONKEY - 2.2, 2], [4.6, MONKEY - 0.15, 3.4], 0.12, 0.14);
  // sheeting: the floor is shut to the sides, the board to the ends
  const sheet = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tint: number) => k.slab("corrugated", x0, x1, y0, y1, z0, z1, { bevel: 0, tint });
  sheet(-1.9, 3.7, BOARD, BOARD + 2.5, 3.5, 3.56, BONE); sheet(-1.94, 3.74, BOARD + 2.5, BOARD + 2.6, 3.46, 3.6, own); sheet(-1.94, 3.74, BOARD, BOARD + 0.12, 3.46, 3.6, own);
  signboard({ k, side: "z+", at: 5.34 }, "DRY HOLE", 0, BOARD - 1.3, 0.62, { board: paint("wood", own) });
  sheet(4.32, 4.38, FLOOR, FLOOR + 2.3, -3.4, -0.6, BONE); sheet(4.28, 4.42, FLOOR + 2.3, FLOOR + 2.4, -3.44, -0.56, own);
  // rails round the floor, with a gap at the ramp
  rail(k, [-X, FLOOR, Z - 0.05], [-1.3, FLOOR, Z - 0.05], "iron", own); rail(k, [1.3, FLOOR, Z - 0.05], [X, FLOOR, Z - 0.05], "iron", own); rail(k, [X - 0.05, FLOOR, 4.6], [X - 0.05, FLOOR, Z], "iron", own); rail(k, [X - 0.05, FLOOR, 2.7], [X - 0.05, FLOOR, 3.3], "iron", own); rail(k, [X - 0.05, FLOOR, -3.8], [X - 0.05, FLOOR, -3.2], "iron", own); rail(k, [X - 0.05, FLOOR, -Z], [X - 0.05, FLOOR, -5.2], "iron", own);
  doghouse(k, own); stand(k);
}
/** Lengths of pipe on sleepers. One plain block for feet, round ones to look at. */
function rack(k: Kit, x0: number, x1: number, z0: number, z1: number, r: number, tint: number) {
  for (const z of [z0 + 0.8, (z0 + z1) / 2, z1 - 0.8]) { k.slab("shipPaint", x0 - 0.1, x1 + 0.1, 0.5, 0.66, z - 0.1, z + 0.1, { tint: GREY, bevel: 0.01, solid: false }); for (const x of [x0 + 0.2, (x0 + x1) / 2, x1 - 0.2]) k.box("shipPaint", x, 0, z, 0.14, 0.5, 0.14, { tint: GREY, bevel: 0, solid: false }); for (const x of [x0 - 0.05, x1 + 0.05]) k.box("shipPaint", x, 0.5, z, 0.08, 0.62, 0.08, { tint: OCHRE, bevel: 0, solid: false }); }
  const n = Math.floor((x1 - x0) / (r * 2.06)), top = 0.66 + r * 3.7; for (let j = 0; j < 2; j++) for (let i = 0; i < n - j; i++) { const x = x0 + r * 1.03 * (1 + j) + i * r * 2.06, e = k.rand(-0.12, 0.12); pole(k, steel(shade(tint, k.rand(0.8, 1.15))), [x, 0.66 + r + j * r * 1.74, z0 + e], [x, 0.66 + r + j * r * 1.74, z1 + e], r, false, 8); }
  const kept = k.batches; k.batches = new Map(); k.slab("shipPaint", x0, x1, 0, top, z0, z1, { bevel: 0, tint }); k.batches = kept;
}
/** The driller's hut, hung off the side of the floor over the lane. Two doors in, one window out. */
function doghouse(k: Kit, own: number) {
  const x0 = X, x1 = 10, z0 = -3.2, z1 = 2.6, y = FLOOR, h = 2.45, w = { bevel: 0, tint: BONE };
  k.slab("enamel", x0, x1, y - 0.14, y, z0, z1, { bevel: 0, tint: 0xb8ac9a }); k.wall("corrugated", "z", x0 + 0.04, z0, z1, y, y + h, 0.08, [{ at: 1.5, w: 1.4, h: 2.15 }, { at: -2.1, w: 1.4, h: 2.15 }], w); k.wall("corrugated", "z", x1 - 0.04, z0, z1, y, y + h, 0.08, [{ at: -0.3, w: 2.2, h: 1.15, sill: 0.95 }], w); for (const z of [z0 + 0.04, z1 - 0.04]) k.wall("corrugated", "x", z, x0, x1, y, y + h, 0.08, [], w);
  k.slab("corrugated", x0 - 0.1, x1 + 0.2, y + h, y + h + 0.1, z0 - 0.15, z1 + 0.15, { bevel: 0, tint: own }); for (const z of [-1.42, 0.82]) k.box("shipPaint", x1, y + 0.9, z, 0.14, 1.25, 0.08, { solid: false, bevel: 0, tint: own }); k.box("shipPaint", x1 + 0.02, y + 0.89, -0.3, 0.2, 0.06, 2.4, { solid: false, bevel: 0, tint: own });
  for (const z of [z0 + 0.3, z1 - 0.3]) { beam(k, steel(own), [X - 0.3, y - 2, z], [x1 - 0.2, y - 0.2, z], 0.16, 0.16); k.slab("shipPaint", X - 0.4, x1, y - 0.3, y - 0.14, z - 0.08, z + 0.08, { solid: false, bevel: 0, tint: own }); }
  k.prop("metal_office_desk", 9.35, y, 1.95, -Math.PI / 2, 0.8); k.prop("plastic_monobloc_chair_01", 8.5, y, 1.9, 1.4); k.prop("steel_frame_shelves_01", 9.0, y, -2.85, 0, 0.9); k.prop("jug_01", 9.4, y + 0.64, 1.5, 0); k.box("lampWarm", 8.7, y + h - 0.06, -0.3, 0.12, 0.05, 1.2, { solid: false, bevel: 0 }); k.lamp([8.7, y + 1.6, -0.3], 0xffd09a, 9, 6);
  const sign = plan.by("DAYS SINCE OIL 4015", "OIL SOON"); signboard({ k, side: "x+", at: x1 }, sign, -0.3, y + 1.98 + 0.12, 0.24, { board: paint("wood", own) });
}
/** What's kept on the floor: pipe stood on end in the mast, the winch, a chest to duck behind. */
function stand(k: Kit) {
  for (let i = 0; i < 9; i++) pole(k, steel(0x8a7a6c), [-3.3 + (i % 3) * 0.22, FLOOR, 2.3 + Math.floor(i / 3) * 0.22], [-2.35 + (i % 3) * 0.16, MONKEY + 1.6, 1.75 + Math.floor(i / 3) * 0.14], 0.07, false, 6); k.box("shipPaint", -3.05, FLOOR, 2.5, 0.9, 0.12, 0.9, { tint: GREY, bevel: 0.01 });
  k.box("shipPaint", 2.6, FLOOR, 2.7, 1.9, 0.95, 0.9, { tint: OCHRE, bevel: 0.03 }); k.box("shipPaint", 2.6, FLOOR + 0.95, 2.7, 1.96, 0.06, 0.96, { tint: shade(OCHRE, 0.7), bevel: 0.01, solid: false }); k.cyl("plating", 1.75, FLOOR + 0.5, 2.7, 0.36, 0.36, 0.14, 14, { roll: -Math.PI / 2, solid: false, tint: 0x55595a });
  k.box("shipPaint", 2.2, BOARD, -1.9, 1.3, 0.95, 0.8, { tint: GREY, bevel: 0.03 }); k.box("wood", 2, MONKEY, 0.1, 0.8, 0.95, 1.2, { tint: 0xb8a080 }); k.prop("korean_fire_extinguisher_01", 4.15, FLOOR, 4.7, 0); k.prop("metal_tool_chest", 6.6, FLOOR, 5, Math.PI);
}
/** What there's only one of: the frame under the floor, the well, the decks, the mast. */
function middle(k: Kit) {
  land.build(k); sink(k, ["sand", "grit", "cracked"], (x, z) => { const e = z > 0 ? 1 : -1; return x * e > -21 && x * e < -12.6 && z * e > 15.2 && z * e < 22.4; }, 0.09);
  for (const x of [-6.9, 0, 6.9]) for (const z of [-5, 5]) { if (x) { k.box("shipPaint", x, 0, z, 0.42, FLOOR - 0.5, 0.42, { tint: OCHRE, bevel: 0.02 }); } k.box("concrete", x || 0, -0.1, z, 1, x ? 0.24 : 0.02, 1, { solid: false, tint: 0xd8ccb8, bevel: 0.02 }); }
  for (const e of [-1, 1]) { k.box("shipPaint", e * 3.4, 0, 0, 0.36, FLOOR - 0.5, 0.36, { tint: OCHRE, bevel: 0.02 }); for (const f of [-1, 1]) beam(k, steel(OCHRE), [e * 6.9, 2.7, f * 5], [e * 6.9, FLOOR - 0.5, f * 1.6], 0.16, 0.16); beam(k, steel(OCHRE), [e * 6.9, 2.8, e * 5], [e * 3.2, FLOOR - 0.5, e * 5], 0.16, 0.16); beam(k, steel(OCHRE), [-e * 6.9, 2.8, e * 5], [-e * 3.2, FLOOR - 0.5, e * 5], 0.16, 0.16); }
  for (const z of [-5, 0, 5]) k.slab("shipPaint", -X, X, FLOOR - 0.55, FLOOR - 0.12, z - 0.16, z + 0.16, { tint: OCHRE, bevel: 0.01 }); for (const x of [-7.2, -3.4, 3.4, 7.2]) k.slab("shipPaint", x - 0.12, x + 0.12, FLOOR - 0.5, FLOOR - 0.12, -Z, Z, { tint: OCHRE, bevel: 0.01 });
  k.slab("enamel", -X, X, FLOOR - 0.12, FLOOR, -Z, Z, { bevel: 0, tint: 0xb8ac9a });
  // the well: valves the size of a man on a head nobody has ever needed to open
  k.cyl("concrete", 0, -0.02, 0, 1.5, 1.4, 0.22, 20, { tint: 0xd8ccb8 }); for (const [y, r, h, t] of [[0.2, 0.62, 0.3, GREY], [0.5, 0.42, 0.5, RED], [1, 0.62, 0.7, RED], [1.7, 0.42, 0.3, GREY], [2, 0.62, 0.7, RED], [2.7, 0.5, 1.1, OCHRE], [3.8, 0.24, 0.8, GREY]] as const) k.cyl("shipPaint", 0, y, 0, r, r, h, 16, { tint: t }); for (const y of [1.1, 2.1]) for (const e of [-1, 1]) k.box("shipPaint", e * 0.95, y, 0, 0.9, 0.5, 0.5, { tint: RED, bevel: 0.05 });
  bars(k, () => mast(k)); outside(k);
}
function mast(k: Kit) {
  const m = steel(0xd8d0c0), mark = steel(RED), T = 19.6, C = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const, P = (y: number, a: number, b: number): V3 => [a * half(y), y, b * half(y)], rows = [FLOOR, 7.7, BOARD, 12.6, MONKEY, 17, T];
  for (const [a, b] of C) for (let i = 0; i + 1 < rows.length; i++) beam(k, i % 2 ? mark : m, P(rows[i]!, a, b), P(rows[i + 1]!, a, b), 0.26, 0.26, true);
  for (let i = 0; i + 1 < rows.length; i++) { const p = rows[i]!, q = rows[i + 1]!, tint = i % 2 ? mark : m; C.forEach(([a, b], j) => { const [c, d] = C[(j + 1) % 4]!; beam(k, tint, P(q, a, b), P(q, c, d), 0.13, 0.13); if (i > 1 || a === c) { beam(k, tint, P(p, a, b), P(q, c, d), 0.07, 0.07); beam(k, tint, P(p, c, d), P(q, a, b), 0.07, 0.07); } }); }
  // each deck has a hole for the pipe, wide enough to drop through
  const hole: [number, number, number, number] = [-0.95, 0.95, -0.95, 0.95]; for (const [a, b, c, d] of around([-4.4, 4.4, -5.3, 5.3], [hole])) k.slab("enamel", a, b, BOARD - 0.1, BOARD, c, d, { bevel: 0, tint: 0xb8ac9a }); for (const [a, b, c, d] of around([-2.9, 2.9, -3, 3], [hole])) k.slab("woodLight", a, b, MONKEY - 0.1, MONKEY, c, d, { bevel: 0, tint: 0xc8b498 });
  for (const [y, a, b] of [[BOARD, 4.4, 5.3], [MONKEY, 2.9, 3]] as const) for (const e of [-1, 1]) { k.slab("shipPaint", e * a - 0.08, e * a + 0.08, y - 0.32, y - 0.02, -b, b, { tint: OCHRE, bevel: 0, solid: false }); k.slab("shipPaint", -a, a, y - 0.32, y - 0.02, e * b - 0.08, e * b + 0.08, { tint: OCHRE, bevel: 0, solid: false }); for (const f of [-1, 1]) beam(k, steel(OCHRE), [e * half(y - 2.2), y - 2.2, f * half(y - 2.2)], [e * (a - 0.2), y - 0.2, f * (b - 0.2)], 0.12, 0.12); }
  for (const e of [-1, 1]) { rail(k, [e * 4.36, BOARD, -e * 3.4], [e * 4.36, BOARD, e * 5.26], "iron"); rail(k, [-4.4, BOARD, e * 5.26], [4.4, BOARD, e * 5.26], "iron"); rail(k, [e * 2.87, MONKEY, -e * 2.96], [e * 2.87, MONKEY, e * 1.7], "iron"); rail(k, [-2.9, MONKEY, e * 2.97], [2.9, MONKEY, e * 2.97], "iron"); }
  // the crown, the ropes, and the hook with nothing on it
  k.slab("enamel", -1.7, 1.7, CROWN - 0.1, CROWN, -1.7, 1.7, { bevel: 0, tint: 0xb8ac9a }); k.slab("shipPaint", -0.75, 0.75, CROWN, CROWN + 0.95, -0.4, 0.4, { tint: OCHRE, bevel: 0.03 }); for (const x of [-0.4, 0, 0.4]) k.cyl("plating", x - 0.05, CROWN + 0.9, 0, 0.42, 0.42, 0.1, 16, { roll: -Math.PI / 2, solid: false, tint: 0x6a6460 }); for (const e of [-1, 1]) { beam(k, mark, [e * 1.6, CROWN, 0], [0, CROWN + 3.2, 0], 0.13, 0.13); beam(k, mark, [0, CROWN, e * 1.6], [0, CROWN + 3.2, 0], 0.1, 0.1); }
  k.cyl("lampAmber", 0, CROWN + 3.2, 0, 0.13, 0.1, 0.22, 10, { solid: false }); for (const x of [-0.3, -0.1, 0.1, 0.3]) rod(k, [x, CROWN, 0], [x * 0.8, 13.3, 0], 0.016, 0x3a3a3a); k.box("shipPaint", 0, 12.2, 0, 0.7, 1.15, 0.4, { solid: false, tint: OCHRE, bevel: 0.06 }); k.cyl("plating", 0, 11.5, 0, 0.1, 0.16, 0.7, 10, { solid: false, tint: 0x55595a }); pole(k, steel(0x8a8078), [0, FLOOR, 0], [0, 11.6, 0], 0.08, true); k.cyl("shipPaint", 0, FLOOR, 0, 0.75, 0.75, 0.2, 18, { tint: GREY });
  // two crews, two flags, and neither will take theirs down
  for (const e of [1, -1]) { pole(k, paint("plating", 0xc8c0b8), [e * 1.6, CROWN, e * 1.6], [e * 1.6, CROWN + 3.4, e * 1.6], 0.03); k.drape([e * 1.6, CROWN + 3.3, e * 1.6], [e * 1.6, CROWN + 2.2, e * 1.6], [e * 3.5, CROWN + 2.1, e * 1.9], [e * 3.5, CROWN + 3.2, e * 1.9], 0.1, e > 0 ? [RED, BONE, RED] : [TEAL, BONE, TEAL], 3); }
}

// ---------------------------------------------------------------- mud on the left
function west(k: Kit): Built {
  const own = plan.by(RED, TEAL); mud(k, 2.6, 6.8); mud(k, 8.8, 12.8);
  // the flowline, up from the first tank to the floor
  catwalk(k, [[-13.2, MUD, 4.5], [-12.4, MUD, 4.5], [-X, FLOOR, 4.5]], 1.4, { tint: own }); for (const x of [-10.8]) for (const e of [-0.6, 0.6]) k.box("shipPaint", x, 0, 4.5 + e, 0.12, MUD + 0.75, 0.12, { tint: own, bevel: 0 }); pole(k, steel(GREY), [-13, 1.9, 5.5], [-X, FLOOR - 0.6, 5.5], 0.2, false, 12);
  // over the slot between the tanks, and on to the pump house
  takeoff(k, [-19.6, 6.72], [-14.2, 6.72], MUD); takeoff(k, [-19.6, 8.88], [-14.2, 8.88], MUD); takeoff(k, [-18.4, 12.72], [-15.4, 12.72], MUD);
  stairs(k, -12.4, 0, 15.2 - 1.6, "z-", 1.2, MUD, { kind: "iron", rails: [-1], tint: own }); landing(k, -13, -11.8, MUD, 8.9, 13.6 - MUD * 1.42, { rails: ["x1", "z0"], legs: 0 });
  const st = { ...STYLES.shed, wall: paint("corrugated", plan.by(0xe8c8b0, 0xb8d4d0)), trim: paint("zinc", own), roof: { kind: "flat", m: paint("tarRoof", 0xe8dcd0) }, storey: 3.3, door: { ...STYLES.shed.door, tint: own } } as typeof STYLES.shed;
  const house = building(k, { x0: -21, x1: -12.6, z0: 15.2, z1: 22.4, floors: 1, style: st, doors: [["x+", 17.4, 0, { w: 2, h: 2.5 }], ["z+", -18.6, 0, { w: 1.8, h: 2.4 }]], windows: [["z-", -14.6]], stairs: [{ side: "x-", from: 16.1, toward: "+" }], head: "open", dress: ["workshop"], gaps: [["z-", -16.9, 3.4], ["x+", 20.6, 2]] });
  signboard({ k, side: "x+", at: -12.6 }, plan.by("PUMPS", "OUR PUMPS"), 20, 2.35, 0.42, { board: paint("wood", own) });
  lowWall(k, [-11.6, 18.4], [-8.4, 18.4], 0, 0.95, paint("blocks", 0xe8d4b8)); lowWall(k, [-10.6, 9.6], [-7.6, 9.6], 0, 0.95, paint("blocks", 0xe8d4b8)); sandbags(k, land, [[-19.6, 0.8], [-16.6, 0.8]], 5); barrels(k, [-8.2, 0, 13], 4); sacks(k, () => { pallet(k, [-11.4, 0, 1.2], 0.2, { load: "sacks" }); pallet(k, [-11.2, 0, 7.3], 1.5, { n: 2, load: "sacks" }); });
  return house;
}
/** A long steel tank of brown water with a grating over it to walk on. */
function mud(k: Kit, z0: number, z1: number) {
  const x0 = -20.6, x1 = -13.2, tint = plan.by(0xc87a4a, 0x4a8a88); k.slab("shipPaint", x0, x1, 0.12, MUD - 0.5, z0, z1, { tint, bevel: 0.03 }); for (let x = x0 + 0.5; x < x1; x += 1.05) for (const z of [z0, z1]) k.box("shipPaint", x, 0.12, z, 0.12, MUD - 0.62, 0.14, { solid: false, bevel: 0, tint: shade(tint, 0.85) }); for (const z of [z0 + 0.3, z1 - 0.3]) k.slab("shipPaint", x0 - 0.1, x1 + 0.1, 0, 0.16, z - 0.14, z + 0.14, { tint: GREY, bevel: 0.01, solid: false });
  // open at one end, so you can see what's in it
  k.slab("river", x0 + 0.1, x0 + 2.4, MUD - 0.52, MUD - 0.46, z0 + 0.1, z1 - 0.1, { bevel: 0, tint: 0xc89870 }); for (const [a, b, c, d] of [[x0, x0 + 0.1, z0, z1], [x0, x1, z0, z0 + 0.1], [x0, x1, z1 - 0.1, z1], [x1 - 0.1, x1, z0, z1]] as const) k.slab("shipPaint", a, b, MUD - 0.5, MUD - 0.05, c, d, { tint, bevel: 0 });
  k.slab("enamel", x0 + 2.4, x1, MUD - 0.05, MUD, z0, z1, { bevel: 0, tint: 0xb8ac9a }); k.slab("enamel", x0, x0 + 2.4, MUD - 0.05, MUD, z0, z0 + 0.9, { bevel: 0, tint: 0xb8ac9a }); k.slab("enamel", x0, x0 + 2.4, MUD - 0.05, MUD, z1 - 0.9, z1, { bevel: 0, tint: 0xb8ac9a });
  // the stirrer's motor, waist high, to get behind
  const m = (z0 + z1) / 2; k.box("shipPaint", x1 - 3.2, MUD, m, 1.5, 0.35, 1.1, { tint: GREY, bevel: 0.02 }); k.cyl("shipPaint", x1 - 3.8, MUD + 0.62, m, 0.36, 0.36, 1.2, 14, { roll: -Math.PI / 2, tint: OCHRE });
}

// ---------------------------------------------------------------- oil, or somewhere to put it, on the right
function east(k: Kit) {
  const own = plan.by(RED, TEAL), a = { x: 16.6, z: 7.4, r: 3.3, h: 5.2 }, b = { x: 17, z: 15.2, r: 2.7, h: 4 };
  for (const t of [a, b]) { const [x, z] = [t.x, t.z]; k.cyl("concrete", x, -0.05, z, t.r + 0.35, t.r + 0.3, 0.2, 28, { tint: 0xd8ccb8 }); k.cyl("shipPaint", x, 0.1, z, t.r, t.r, t.h - 0.1, 32, { tint: t === a ? BONE : plan.by(0xd8a878, 0x9cc0b8) }); for (const y of [0.15, t.h * 0.36, t.h * 0.7, t.h - 0.14]) k.cyl("shipPaint", x, y, z, t.r + 0.04, t.r + 0.04, 0.12, 32, { solid: false, tint: own }); k.cyl("shipPaint", x + 1, t.h, z + 0.8, 0.4, 0.4, 0.14, 14, { solid: false, tint: GREY }); }
  tankRail(k, a, [[-2.62, -1.8], [1.15, 2.1]]); tankRail(k, b, [[-2, -1.05], [2.5, 3.7]]);
  // up, across, and out along the pipes to the floor: no rail on that bit
  stairs(k, 13.5, 0, 21.4, "z-", 1.2, b.h, { kind: "iron", rails: [1, -1], tint: own }); landing(k, 12.9, 15.4, b.h, 14.1, 21.4 - b.h * 1.42, { rails: ["x0", "z0"], legs: 0 });
  catwalk(k, [[17.6, b.h, 13], [17.6, a.h, 10.2]], 1.3, { tint: own });
  k.slab("enamel", X - 0.02, 14, a.h - 0.07, a.h, 3.45, 4.45, { bevel: 0, tint: 0xb8ac9a }); for (const z of [3.6, 4.3]) pole(k, steel(z < 4 ? GREY : own), [X - 0.4, a.h - 0.3, z], [14.4, a.h - 0.3, z + 0.6], 0.2, false, 12); for (const x of [10.6, 12.8]) { k.box("shipPaint", x, 0, 3.95, 0.16, a.h - 0.5, 0.16, { tint: own, bevel: 0 }); k.box("shipPaint", x, a.h - 0.62, 3.95, 0.14, 0.14, 1.1, { tint: own, bevel: 0, solid: false }); }
  // the wall that's meant to hold a spill
  const w = paint("blocks", 0xe8d4b8); lowWall(k, [12.4, 5.4], [12.4, 9.4], 0, 0.95, w); lowWall(k, [12.4, 1.2], [15.6, 1.2], 0, 0.95, w); lowWall(k, [18.6, 1.2], [21.6, 1.2], 0, 0.95, w); lowWall(k, [8.2, 12], [10.8, 12], 0, 0.95, w); lowWall(k, [7.4, 19.4], [10.2, 19.4], 0, 0.95, w);
  crates(k, [20.2, 0, 11.4], 0.4, 4); barrels(k, [19.6, 0, 19], 5); pole(k, steel(GREY), [13.4, 0.35, 8], [13.4, 0.35, 14.6], 0.16, false, 12); for (const z of [8, 14.6]) pole(k, steel(GREY), [13.4, 0.35, z], [14.6, 0.35, z], 0.16, false, 12); k.cyl("paint", 13.4, 0.5, 11, 0.05, 0.05, 0.3, 8, { solid: false, tint: RED }); k.cyl("paint", 13.4, 0.8, 11, 0.26, 0.26, 0.04, 14, { solid: false, tint: RED }); k.prop("wild_rooibos_bush", 21.2, 0, 4.4, 1); k.prop("wild_rooibos_bush", 14.6, 0, 11.4, 2, 0.7);
}
/** A rail round the lid of a tank, all but the gaps, given in radians from +x turning toward +z. */
function tankRail(k: Kit, t: { x: number; z: number; r: number; h: number }, gaps: V2[]) {
  const n = 22, P = (a: number): V3 => [t.x + Math.cos(a) * (t.r - 0.08), t.h, t.z + Math.sin(a) * (t.r - 0.08)]; for (let i = 0; i < n; i++) { const a = -Math.PI + (i / n) * Math.PI * 2, b = a + (Math.PI * 2) / n, m = (a + b) / 2; if (!gaps.some(([p, q]) => m > p && m < q)) rail(k, P(a), P(b), "iron", 0x5a5e5c); }
}

// ---------------------------------------------------------------- where each crew gets up
function home(k: Kit) {
  const own = plan.by(RED, TEAL); trailer(k, 15, 24.4, 0.04, own); trailer(k, -5.9, 24.6, -0.05, own);
  car(k, [-13.2, 0, 26.6], 1.9, { kind: "pickup", tint: plan.by(0xc85a3a, 0x4a8a94), worn: 0.5 }); van(k, [6.5, 0, 24.7], 1.5, { tint: plan.by(0xe8dcc4, 0xd8a040), worn: 0.6 });
  lowWall(k, [9.4, 22.8], [12, 22.8], 0, 0.95, paint("blocks", 0xe8d4b8)); lampPost(k, [3, 0, 24.6], Math.PI, { kind: "twin", h: 6.5 }); lampPost(k, [-11.8, 0, 14.2], Math.PI / 2, { h: 5.5 });
  tank(k, 19.8, 0, 25.4, { r: 1.2, high: 1.7, legs: 2.2 }); k.prop("portable_generator", 9.6, 0, 28.8, 0.2); k.prop("stone_fire_pit", 1.4, 0, 27.4, 0); for (const [x, z, r] of [[0.2, 28, 2.4], [2.6, 28.2, -2.2], [1.6, 26, 0.2]] as const) k.prop("plastic_monobloc_chair_01", x, 0, z, r); k.prop("boombox", 3.4, 0, 27.2, -1.2); k.prop("quiver_tree_01", -19.6, 0, 26.6, 0.4); k.prop("metal_jerrycan", 8.2, 0, 26.8, 0.4); k.prop("metal_jerrycan", 8.4, 0, 27.2, 1.4); k.prop("old_tyre", -9.6, 0, 27.8, 0); k.prop("old_tyre", -9.6, 0.2, 27.8, 1);
  for (const [x, z] of [[-21, 13.8], [21.2, 21], [-11, 21.6], [20.8, 28.4], [-16, 24.4], [7, 16.6]] as const) k.prop("wild_rooibos_bush", x, 0, z, x * z, 0.8);
  // posts and two wires, which is all that says where the pad ends
  const edge: V2[] = [[SIDE, 0.6], [SIDE, END], [-SIDE, END], [-SIDE, 0.6]]; for (let i = 0; i < 3; i++) { const [a, b] = [edge[i]!, edge[i + 1]!], n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3), P = (j: number, y: number): V3 => { const x = mix(a[0], b[0], j / n), z = mix(a[1], b[1], j / n); return [x, land.y(x, z) + y, z]; }; for (let j = 0; j <= n; j++) { const p = P(j, 0); k.box("wood", p[0], p[1] - 0.2, p[2], 0.11, 1.35 + 0.12 * Math.sin(j * 5), 0.11, { solid: false, bevel: 0, tint: 0xb8a084, roll: Math.sin(j * 3) * 0.05 }); if (j < n) for (const y of [0.55, 0.98]) wires(k, () => k.cable(P(j, y), P(j + 1, y), 0.04, 0.008)); } }
}
/** Where the crew sleeps: a caravan on blocks. You can get on the roof from the step. */
function trailer(k: Kit, x: number, z: number, yaw: number, own: number) {
  plan.at({ x, z, yaw }, () => {
    k.slab("shipPaint", -3.4, 3.4, 0.45, 2.55, -1.2, 1.2, { tint: BONE, bevel: 0.05 }); k.slab("shipPaint", -3.42, 3.42, 1.0, 1.2, -1.22, 1.22, { solid: false, bevel: 0, tint: own }); k.slab("zinc", -3.5, 3.5, 2.55, 2.66, -1.3, 1.3, { tint: 0xd8d4cc, bevel: 0.03 }); k.slab("shipPaint", -3.3, 3.3, 0.2, 0.45, -1.05, 1.05, { tint: IRON, bevel: 0 });
    for (const e of [-1, 1]) { for (const u of [-3, 3]) k.box("concrete", u, 0, e * 0.8, 0.4, 0.22, 0.4, { solid: false, bevel: 0 }); k.cyl("tyre", 0, 0.36, e * 0.95 - 0.12, 0.36, 0.36, 0.24, 14, { pitch: Math.PI / 2, solid: false, tint: 0x4a4a4a }); }
    k.box("paint", 1.6, 0.5, -1.2, 0.85, 1.95, 0.05, { solid: false, tint: own }); for (const u of [-2.2, -0.3]) { k.box("paint", u, 1.3, -1.2, 1.2, 0.85, 0.06, { solid: false, tint: 0xf4f0e8 }); k.box("glass", u, 1.36, -1.215, 1.06, 0.73, 0.06, { solid: false, bevel: 0 }); } k.box("wood", 1.6, 0, -1.7, 1.2, 0.24, 0.9, { tint: 0xb8a080 }); k.drape([-3.2, 2.5, -1.25], [0.6, 2.5, -1.25], [0.6, 2.15, -2.9], [-3.2, 2.15, -2.9], 0.06, [own, BONE], 8); for (const u of [-3.1, 0.5]) pole(k, paint("plating", 0xc0b8b0), [u, 0, -2.85], [u, 2.15, -2.85], 0.025);
    k.prop("exterior_aircon_unit", 2.9, 1.4, -1.22, Math.PI);
  });
}

// ---------------------------------------------------------------- the desert round it
function outside(k: Kit) {
  // the pumps next door, which do work
  for (const [x, z, yaw, s] of [[-44, 16, 0.5, 1.3], [-52, -22, 2.2, 1.2], [47, -10, -0.8, 1.3], [40, 48, 1.2, 1.1], [-30, -56, 0.2, 1.2]] as const) bars(k, () => pumpjack(k, x, land.y(x, z) - 0.1, z, yaw, s), true);
  for (const [x, z, h] of [[96, -60, 26], [-110, 70, 30], [30, -130, 28], [-60, -140, 26]] as const) { const n = k.soup.solid.length; bars(k, () => lattice(k, x, land.y(x, z), z, h, 7, 1.6, { tint: 0x8a7a6c, leg: 0.4 }), true); k.soup.solid.fill(0, n); }
  wires(k, () => poles(k, land, [[-34, -70], [-33, -35], [-34, 0], [-32, 36], [-34, 72]], { h: 8 })); const y = (x: number, z: number) => land.y(x, z);
  // the flare
  k.cyl("shipPaint", 33, y(33, 30) - 0.3, 30, 0.35, 0.28, 17, 12, { solid: false, tint: 0x6a5a50 }); k.cyl("lampAmber", 33, y(33, 30) + 16.7, 30, 0.35, 0.75, 1.1, 9, { solid: false }); k.cyl("lampAmber", 33.1, y(33, 30) + 17.8, 30.1, 0.75, 0.05, 2.4, 9, { solid: false }); for (let i = 0; i < 3; i++) rod(k, [33, y(33, 30) + 12, 30], [33 + Math.cos(i * 2.1) * 8, y(33 + Math.cos(i * 2.1) * 8, 30 + Math.sin(i * 2.1) * 8), 30 + Math.sin(i * 2.1) * 8], 0.03, 0x4a4a4a);
  pole(k, steel(0x9a6a50), [30, 1.6, -70], [30, 1.6, 26], 0.4, false, 12);
  for (const e of [-1, 1]) for (let i = 0; i < 5; i++) pebbles(k, close, () => stones(k, land, e * (25 + i), -28 + i * 14, 3, 9, "cliff", 0xf0d8c0));
  scatter(k, land, [-60, 60], [-70, 70], 240, 5, (p, i) => (i % 3 ? k.prop("wild_rooibos_bush", ...p, i, k.rand(0.7, 1.4)) : pebbles(k, close, () => stones(k, land, p[0], p[2], 1.6, 6, "cliff", 0xf0d8c0))), (x, z) => Math.abs(x) > SIDE + 2 || Math.abs(z) > END + 2);
  horizon(k, "mountains", { r: 420, high: 0.42, s: "butte", tint: 0xf0d0b0 });
  for (const s of [-1, 1]) { k.clip(Math.min(s * (SIDE + 0.1), s * (SIDE + 2)), Math.max(s * (SIDE + 0.1), s * (SIDE + 2)), -3, 34, -END - 3, END + 3); k.clip(-SIDE - 3, SIDE + 3, -3, 34, Math.min(s * (END + 0.1), s * (END + 2)), Math.max(s * (END + 0.1), s * (END + 2))); } k.clip(-SIDE - 3, SIDE + 3, 33, 34, -END - 3, END + 3);
}
/** Near enough to the fence to tell a round stone from a square one. */
const close = (x: number, z: number) => Math.abs(x) < SIDE + 7 && Math.abs(z) < END + 7;
/** A nodding donkey, `s` times life size. */
function pumpjack(k: Kit, x: number, y: number, z: number, yaw: number, s: number) {
  const n = k.soup.solid.length, m = steel(0x4a4844), t = steel(OCHRE), at = (a: number, b: number, c: number): V3 => [x + (Math.cos(yaw) * a + Math.sin(yaw) * c) * s, y + b * s, z + (-Math.sin(yaw) * a + Math.cos(yaw) * c) * s], g = (p: Paint3, a: V3, b: V3, w: number) => beam(k, p, at(...a), at(...b), w * s, w * s);
  for (const e of [-0.7, 0.7]) { g(m, [e, 0, -0.9], [0, 4, 0], 0.18); g(m, [e, 0, 0.9], [0, 4, 0], 0.18); } g(t, [0, 3.5, -3], [0, 4.7, 3], 0.42); for (let i = 0; i < 5; i++) { const a = -0.7 + i * 0.35, b = a + 0.35, P = (q: number): V3 => [0, 4.7 + Math.sin(q) * 1.5, 2.5 + Math.cos(q) * 0.9]; g(t, P(a), P(b), 0.4); } rod(k, at(0, 3.6, 3.3), at(0, 0.4, 3.3), 0.03 * s, 0x3a3a3a); k.cyl("shipPaint", ...at(0, 0, 3.3), 0.2 * s, 0.2 * s, 0.9 * s, 8, { tint: RED });
  for (const e of [-0.6, 0.6]) { g(m, [e, 1.2, -3], [e, 3.6, -2.9], 0.12); g(t, [e, 1.2, -3], [e, 0.5, -3.9], 0.6); } k.box("shipPaint", ...at(0, 0.2, -3), 1 * s, 1.5 * s, 1.4 * s, { yaw, tint: 0x55524c }); k.box("concrete", ...at(0, -0.3, -0.6), 2.4 * s, 0.5 * s, 8 * s, { yaw, tint: 0xd8ccb8 }); k.soup.solid.fill(0, n);
}
type Paint3 = ReturnType<typeof steel>;

// ---------------------------------------------------------------- bots
function fights(house: Built) {
  const far = { marksman: true };
  plan.row(MONKEY, far, [1.2, 1.9, 1.6, 2.6], [1.9, -1.4, 2.4, -0.9]); plan.row(BOARD, {}, [3.6, 1.6, 4, 0.4], [2.2, -2.8, 3.8, -1.8]);
  plan.row(FLOOR, {}, [2.6, 1.7, 0.8, 4.4], [-3, 3.4, -2, 4.9], [8.6, 0.9, 9.4, -0.2]);
  plan.row(MUD, {}, [-16.4, 11, -14, 11.4]); plan.post([17.4, 5.2, 8.4], [14.6, 5.2, 6], far); 
  plan.guard(house.windows[0]!); plan.guard(house.doors[0]!); plan.line([-13.2, 17], [-13.2, 21], house.y.at(-1)!, [1, 0], 1, far); plan.post([-17.4, house.y.at(-1)!, 18.4], [-17, house.y.at(-1)!, 15.9]);
  plan.row(0, {}, [-10, 19.6, -9.4, 19], [-9.4, 10.7, -8.8, 10.2], [9.4, 13.1, 9.6, 12.6], [13.8, 2.3, 14, 1.8], [20.2, 2.3, 20, 1.8], [5.8, 8.2, 5.6, 6.2], [1.6, 1.2, 2.4, 3.6], [6.6, 21, 6.4, 13.8]);
  plan.row(0, far, [-10.6, 25.4, -10.4, 23.6], [10.8, 23.9, 10.6, 23.4]);
}

const across = (l: V3[]): V3[] => [...l, ...l.map((p) => plan.twinOf(p)).reverse()];
const WEST: V3[] = [[-10.4, 0, 24.6], [-10, 0, 20], [-10.2, 0, 16], [-9.6, 0, 11.4], [-9.6, 0, 6.6], [-9.4, 0, 0]], EAST: V3[] = [[11, 0, 24.8], [11, 0, 20], [11.4, 0, 15], [11.4, 0, 9], [10.8, 0, 5.6], [10.4, 0, 0]];
const derrick: MapPlan = {
  ...lit("desertHaze", 1.35, { gusts: 0.5, exposure: 0.76, saturation: 1.02 }), id: "derrick", sound: { music: "dunes", bed: "dunes" },
  bounds: { min: [-SIDE - 1, -1.6, -END - 1], max: [SIDE + 1, 23, END + 1] },
  wide: { cell: 0.5, roof: 16, reach: 1, snipers: 2 }, uniform: { enemy: 0x2f8c98, friend: 0xc4552f },
  lanes: plan.lanes(
    across([[2.6, 0, 25], [0, 0, 24], [0, 0.9, 20], [0, 0.9, 13.6], [0, FLOOR, 4.6], [1.6, FLOOR, 1.2]]),
    [...WEST, ...EAST.map((p) => plan.twinOf(p)).reverse()], [...EAST, ...WEST.map((p) => plan.twinOf(p)).reverse()],
    across([[-7, 0, 25.4], [-6.2, 0, 21], [-6.6, 0, 13], [-4.6, 0, 7], [-2, 0, 2]]),
    across([[10, 0, 25.6], [13.5, 0, 22], [13.5, 4, 14.8], [17.6, 4, 13.6], [17.6, FLOOR, 9.6], [14.2, FLOOR, 5], [8, FLOOR, 3.95], [6.6, FLOOR, 3.95], [5.2, FLOOR, 4.4], [5.2, BOARD, -4.2], [3.6, BOARD, 0]]),
  ),
  spawns: plan.spawns([[-8, 0, 27.4], [-5.6, 0, 28.4], [-3.6, 0, 27], [5, 0, 27.4], [7.4, 0, 28.6], [12.8, 0, 27.8], [16.8, 0, 27.4], [-17.6, 0, 24.6]]),
  posts: plan.posts, menu: { pos: [-14, 7.4, 24], look: [1.4, 7.4, 0] },
  ambience: [{ cue: "wind", at: [0, 14, 0], radius: 45, gain: 0.5 }, { cue: "creak", at: [0, 9, 0], radius: 18, gain: 0.6 }, { cue: "generator", at: [9.6, 0.5, 28.8], radius: 12, gain: 0.4 }],
  build: (k) => plan.build(k, side, middle),
};
export default derrick;
