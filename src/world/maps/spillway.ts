import type { Kit, MapPlan } from "../kit";
import { building, mass, skin, STYLES, type Built, type Style } from "../parts/buildings";
import { beam, IRON, mix, paint, pole, prism, type Face, type V2, type V3 } from "../parts/forms";
import { falls } from "../parts/falls";
import { bush, pine, tufts } from "../parts/green";
import { boulder, ground, hemIn, horizon, noise, smooth, stones } from "../parts/ground";
import { item, signboard } from "../parts/inside";
import { lowWall } from "../parts/masonry";
import { lit } from "../parts/moods";
import { Plan } from "../parts/plan";
import { lattice, pipes, pylon, silo, tank } from "../parts/steel";
import { boxTruck, bus, car, dumpTruck, excavator, fishingBoat, skiff, van } from "../parts/vehicles";
import { landing, rail, stairs, takeoff, wallLamp } from "../parts/ways";
import { barriers, crates, fence, lampPost, pallet } from "../parts/yard";
import { container } from "../steelwork";
import { gate, generator, pier, transformer } from "./spillway/works";

/*
 * A dam in a dry year. It runs from one crew's bank to the other's, so the lake (west, x < 0) and the river (east) belong to neither.
 * Both crews start half way up: eleven metres under the road along the top, and eleven over the river bed.
 * Ways over: the shore the lake has left behind, the crest road, the gallery through the inside of the dam, the hall behind the waterfall, the river bed, and the hanging bridge.
 * The spillway joins them all. It's a stair for giants: jump down it, or up it, or take the ordinary one at the side.
 */
const plan = new Plan("mirror"), CREST = 22, SILL = 17.9, BERM = 11, LIP = 9, SHORE = 17.6, LAKE = 16.4, HOIST = 29, FALL = 1.27, TREAD = 2.57, WEIR = 18, FLANK = 21.2, END = 82, BRIDGE = 44;
const STUMPS = [[25.8, 28.6], [31.4, 34.2], [37, 40.2]] as const, GREY = paint("concrete", 0xd8d2c8), PALE = paint("limewash", 0xd6d2c8), DARK = paint("concrete", 0xa8a49c), OWN = 0xc86a34, THEIRS = 0x2f6f8c;
/** Blocks on the great steps that slow a flood down, and a bullet: which step, and how far out. */
const BAFFLES = [[0, 9], [1, 5.2], [2, 9.6], [3, 5.2], [4, 9.6], [5, 5.2]] as const;
const lin = (a: number, b: number, v: number) => Math.min(1, Math.max(0, (v - a) / (b - a))), mid = (a: number, b: number) => (a + b) / 2;

const height = (x: number, z: number) => {
  const s = Math.abs(z), rough = (noise(x / 5, s / 5) - 0.5) * 2;
  const far = 34 * smooth(80, 122, s) * (0.7 + 0.6 * noise(x / 22, s / 22));
  if (x < 0 && s < 58) return mix(SHORE - 0.1 * Math.max(0, -7 - x) + (x < -9 ? rough * 0.22 : 0), CREST, lin(50, 60, s));
  if (x < -8) return mix(CREST, 8, lin(-26, -70, x)) + far + (s > 64 ? rough * 0.15 : 0);
  const slope = lin(36, 55, s), river = Math.max(1 - lin(3, 6.5, Math.abs(s - 10.5)), 1 - lin(33, 36, x)) * lin(21, 23.5, x) * (1 - lin(19, 23, s));
  let y = 11 * slope + rough * (0.5 * Math.min(1, slope * 6) * (1 - lin(54, 58, s)) + 0.18 * lin(20, 26, x) * (1 - slope)) - 0.75 * river;
  if (x < 23 && s < 27) y = -0.6;
  y = mix(y, 4.35 * lin(30, 38, s) + 3.2 * lin(46, 48, s) + 3.45 * lin(53, 58, s) + rough * 0.05, lin(22, 24, x) * (1 - lin(36, 39, x)) * lin(26, 31, s));
  y = mix(y, mix(BERM, CREST, lin(21, 4, x)), lin(mix(54, 57.5, lin(3, 8, x)), mix(58, 61, lin(3, 8, x)), s)); return y + far + 0.6 * smooth(54, 60, x) * rough;
};
const land = ground({ x: [-24, 56], z: [-END, END], height, s: "meadow", tint: 0xe8e0c8, step: 2, beyond: 220, steep: "greyRock", patches: [
  { s: "gravel", tint: 0xd8d0c0, where: (x, z) => (x > 6 ? 1 - smooth(30, 40, Math.abs(z)) : 0) },
  { s: "cracked", tint: 0xe4d8c4, where: (x, z) => (x < 0 ? 1 - smooth(52, 58, Math.abs(z)) : 0) },
  { s: "gravel", tint: 0xe0d8cc, where: (x, z) => smooth(57, 60, Math.abs(z)) * (1 - smooth(76, 81, Math.abs(z))) * (x > 20 ? 0.9 : x < 4 ? 0.95 : 0.35) },
  { s: "greyRock", tint: 0xd0ccc4, where: (x, z) => smooth(0.62, 0.7, noise(x / 7 + 3, Math.abs(z) / 7)) * smooth(36, 42, Math.abs(z)) * (x > 8 ? 1 : 0) },
] });

function half(k: Kit) { dam(k); chute(k); hall(k); crest(k); yard(k); shore(k); bridge(k); bank(k); valves(k); fights(k); }

// ---------------------------------------------------------------- the dam
function dam(k: Kit) {
  const s = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, m = GREY) => k.slab(m.surf, x0, x1, y0, y1, z0, z1, { bevel: 0, tint: m.tint });
  // under the gates: solid, but for the gallery and the hall
  s(-6, 3.4, -2, SILL, 0, FLANK); s(3.4, 7.14, -2, BERM, 0, FLANK); s(-6, 2, SILL, CREST, WEIR + 0.2, FLANK); prism(k, GREY, "z", 0, WEIR, [[-8.6, SHORE - 0.1], [-6, SILL], [-6, SHORE - 1.5], [-8.6, SHORE - 1.5]]);
  k.wall(PALE.surf, "z", 6.67, 0, FLANK, BERM, 13.6, 0.94, [{ at: 15.4, w: 1.7, h: 2.35 }], { tint: PALE.tint });
  // the rest of it
  s(-6, 3, -2, CREST, FLANK, 58); s(3, 7.5, -2, BERM, FLANK, 56.6); s(7.5, 8, -2, 4, 27, 44, DARK);
  for (const z of [25, 39, 47, 54.6]) wallLamp({ k, side: "x-", at: -6 }, z, SHORE + 2.9, 60, 0xffe0c0); for (const z of [10.8]) k.lamp([-8.6, SHORE + 2.4, z], 0xffe8d0, 26, 9);
  // marks the lake has left, and the joints between pours
  for (const [y, h, t] of [[SHORE, 1.2, 0xb4ac9c], [SHORE + 1.2, 0.5, 0xccc4b4]] as const) k.slab("concrete", -6.03, -6, y, y + h, FLANK, 58, { solid: false, bevel: 0, tint: t });
  for (let z = FLANK + 7.4; z < 58; z += 7.4) { k.slab("concrete", 3, 3.03, BERM, CREST, z - 0.05, z + 0.05, { solid: false, bevel: 0, tint: 0x8a867e }); k.slab("concrete", 7.5, 7.53, 0, BERM, z - 0.05, z + 0.05, { solid: false, bevel: 0, tint: 0x8a867e }); k.slab("concrete", 3, 3.02, BERM + 1, CREST - k.rand(1, 4), z + 1.6, z + 2.2, { solid: false, bevel: 0, tint: 0xb4aea2 }); }
  for (let y = BERM + 2.7; y < CREST; y += 2.7) k.slab("concrete", 3, 3.025, y, y + 0.05, FLANK, 58, { solid: false, bevel: 0, tint: 0x9a968c });
  // buttresses on the walk half way up break its line
  for (const z of [33.5, 45]) { prism(k, GREY, "z", z - 0.7, z + 0.7, [[3, BERM], [5.1, BERM], [3, BERM + 6]]); }
  for (const [a, b] of [[27.4, 41.8], [44.8, 54]] as const) rail(k, [7.42, BERM, a], [7.42, BERM, b], "iron");
  k.box("shipPaint", 6.7, BERM, 37.6, 0.9, 1.2, 1.7, { tint: 0x4f7a72, bevel: 0.04 }); k.box("shipPaint", 6.7, BERM, 50.4, 0.9, 1.2, 1.7, { tint: 0x4f7a72, bevel: 0.04 }); pipes(k, [[3.35, BERM + 2.6, 22], [3.35, BERM + 2.6, 55]], 0.16, { n: 1, tints: [0x4f7a72] });
  for (const z of [29, 40.4, 52]) wallLamp({ k, side: "x+", at: 3 }, z, BERM + 3, 18);
  // down from it to the yard
  stairs(k, 8.75, 0, 27.6, "z+", 1.5, BERM, { m: GREY, rails: [-1], rail: "iron" }); landing(k, 7.4, 9.5, BERM, 27.6 + BERM * 1.42, 45.2, { rails: ["x1", "z1"] });
}
/** The spillway: eight great steps under five gates, with a stair for people down each side. */
function chute(k: Kit) {
  const m = paint("concrete", 0xe4ded2), wet = paint("concrete", 0xb0b2a8);
  for (let i = 0; i < 7; i++) { const x0 = 2 + TREAD * i, x1 = x0 + TREAD, top = SILL - FALL * i, low = x1 < 7.2 ? 13.6 : x1 < 9.8 ? 13.4 : 8.2; k.slab(m.surf, x0, x1 + 0.02, low, top, 0, WEIR, { bevel: 0, tint: i % 2 ? m.tint : 0xdcd6ca }); k.slab("limewash", x1 - 0.12, x1 + 0.05, top - 0.12, top + 0.012, 0, WEIR, { bevel: 0, tint: 0xc4beb0, solid: false });
    // the wet: a skin over each step where a gate leaks
    for (const [a, b] of [[0, 2.6], [12.4, 16.2]] as const) { k.slab("river", x0 + 0.05, x1 + 0.04, top + 0.014, top + 0.03, a, b, { solid: false, bevel: 0, tint: 0xe0f0f0 }); falls(k, [x1 + 0.06, top + 0.036, mid(a, b)], b - a, FALL, { yaw: Math.PI / 2, lip: TREAD, speed: 0.7, flow: 0.45 }); } }
  // footholds up the edge, for anyone with short legs
  for (let i = 0; i < 7; i++) for (let j = 1; j < 4; j++) { const x = 2 + TREAD * (i + 1), y = SILL - FALL * i; k.slab("concrete", x + (j - 1) * 0.46, x + j * 0.46 + 0.02, y - FALL, y - (FALL * j) / 4, 16.7, WEIR, { bevel: 0.015, tint: 0xc4beb0 }); }
  for (const [i, z] of BAFFLES) { const x = 2 + TREAD * i, y = SILL - FALL * i; k.slab("concrete", x + 0.2, x + 1.45, y, y + 1.15, z - 0.45, z + 0.45, { bevel: 0.05, tint: 0xc8c2b4 }); k.slab("concrete", x + 0.18, x + 1.47, y, y + 0.22, z - 0.47, z + 0.47, { solid: false, bevel: 0, tint: 0x8c907c }); }
  k.slab(m.surf, 20, 23, 8.2, LIP, 0, WEIR, { bevel: 0, tint: m.tint }); k.slab(m.surf, 20.5, 23, 8.2, LIP, WEIR, 26.4, { bevel: 0, tint: m.tint }); for (const [a, b] of [[0, 2.6], [12.4, 16.2]] as const) k.slab("river", 20, 23.02, LIP + 0.014, LIP + 0.03, a, b, { solid: false, bevel: 0, tint: 0xe0f0f0 });
  k.slab(DARK.surf, 20.2, 22.9, 7.6, 8.2, 0, 26.4, { bevel: 0, tint: DARK.tint });
  // walls either side of the stair, stepped round the gallery that runs under it
  const wall = (z0: number, z1: number, up: number, p = m) => { const y = (x: number) => CREST + up - (13 / 18.5) * (x - 2), cut = 2 + ((CREST + up - 13.6) * 18.5) / 13; prism(k, p, "z", z0, z1, [[2, 13.6], [2, y(2)], [cut, 13.6]]); prism(k, p, "z", z0, z1, [[7.14, 8.2], [7.14, 13.6], [cut, 13.6], [20.5, y(20.5)], [20.5, 8.2]]); };
  wall(WEIR, WEIR + 0.3, 0.9); wall(20.9, FLANK, 0.95); stairs(k, 20.5, LIP, mid(WEIR + 0.3, 20.9), "x-", 2.6, CREST - LIP, { kind: "open", run: 18.5, m: GREY }); k.slab(m.surf, 3.4, 7.14, 13.6, 13.9, WEIR, FLANK, { bevel: 0, tint: m.tint });
  k.slab(wet.surf, 23, 23.03, 8.2, 8.9, 0, WEIR, { solid: false, bevel: 0, tint: wet.tint });
  // the terrace over the end of the hall, and steps from it to the walk
  k.slab(m.surf, 7.14, 20.5, 8.2, LIP, FLANK, 26.4, { bevel: 0, tint: m.tint }); stairs(k, 10.34, LIP, 23.4, "x-", 2.8, BERM - LIP, { m: GREY }); rail(k, [10.6, LIP, 26.3], [22.9, LIP, 26.3], "iron"); for (const [a, b] of [[4, 7.4], [10.8, 13], [19, 25.8]] as const) lowWall(k, [22.7, a], [22.7, b], LIP, 0.95, GREY, 0.35); lowWall(k, [14.4, 23.4], [16.4, 23.4], LIP, 0.95, GREY);
}
/** The hall behind the waterfall. */
function hall(k: Kit) {
  const wall = paint("whiteTile", 0xe8ece0), trim = paint("enamel", 0x3f6f68); k.slab("floorTile", 7.14, 20.3, -0.5, 0, 0, 26, { bevel: 0, tint: 0xd8c8b0 }); k.slab("concrete", 20.3, 24, -1.2, 0, 0, 27, { bevel: 0, tint: 0xb8b2a6 }); k.slab("concrete", 7.5, 24, -0.6, 0, 26, 27.2, { bevel: 0, tint: 0xb8b2a6 });
  skin(k, GREY, "z", 20.3, 0, 26, 0, 8.2, 0.6, [{ at: 6.4, w: 3.2, lo: 0, hi: 4.4 }, { at: 15.4, w: 3.2, lo: 0, hi: 4.4 }, { at: 22, w: 1.6, lo: 1, hi: 2.4 }, { at: 0, w: 5, lo: 1, hi: 5.6 }, { at: 11, w: 2.6, lo: 1.2, hi: 7 }]);
  for (const [z, w, y, h] of [[11, 2.6, 1.2, 5.8]] as const) { k.box("pane", 20.3, y, z, 0.05, h, w, { solid: true, bevel: 0 }); for (let i = 0; i <= 4; i++) k.box("enamel", 20.3, y, z - w / 2 + (i * w) / 4, 0.1, h, 0.06, { solid: false, bevel: 0, tint: trim.tint }); for (let i = 1; i < 6; i++) k.box("enamel", 20.3, y + (h * i) / 6, z, 0.08, 0.05, w, { solid: false, bevel: 0, tint: trim.tint }); }
  skin(k, GREY, "x", 26, 7.14, 20.6, 0, 8.2, 0.5, [{ at: 15, w: 4, lo: 0, hi: 4.6 }]); k.box("shutter", 15, 3.9, 26.3, 4.2, 0.7, 0.24, { solid: false, tint: plan.by(OWN, THEIRS), bevel: 0.02 }); wallLamp({ k, side: "z+", at: 26.25 }, 11.4, 3.2);
  // tiled to the shoulder, green above
  k.slab(wall.surf, 7.14, 7.18, 0, 2.2, 0, 26, { solid: false, bevel: 0, tint: wall.tint }); k.slab(wall.surf, 19.96, 20, 0, 1, 0, 26, { solid: false, bevel: 0, tint: wall.tint }); for (const z of [2.95, 9.3, 12.7, 18.6, 24.4]) { k.box("concrete", 19.7, 0, z, 0.6, 7.4, 0.7, { tint: 0xd0c8ba, bevel: 0.03 }); k.box("concrete", 9.9, 0, z, 0.5, 8.2, 0.5, { tint: 0xd0c8ba, bevel: 0.03 }); beam(k, paint("concrete", 0xc8c0b4), [9.7, 8.2, z], [20, 8.2, z], 0.5, 0.6, true); }
  // the crane that lifts the lids
  for (const x of [10.35, 19.35]) k.slab("enamel", x - 0.12, x + 0.12, 7.1, 7.4, 0, 26, { bevel: 0, tint: 0xd8a030 }); k.slab("enamel", 10.2, 19.5, 6.5, 7.1, 18.9, 19.5, { tint: 0xd8a030, bevel: 0.02 }); k.box("enamel", 14, 6.2, 19.2, 1.4, 0.4, 1.1, { tint: 0x3a4046, bevel: 0.03, solid: false }); pole(k, paint("rubber"), [14, 6.2, 19.2], [14, 4.4, 19.2], 0.03);
  generator(k, 15, 0, 14.2, plan.by(OWN, THEIRS));
  // gallery along the back of the hall, and the stair from there into the dam
  const Y = 4.2; landing(k, 7.18, 11, Y, 0, 16.2, { legs: 0 }); for (const [a, b] of [[0, 14.6]] as const) rail(k, [10.96, Y, a], [10.96, Y, b], "iron", trim.tint); rail(k, [7.2, Y, 16.16], [9.6, Y, 16.16], "iron", trim.tint); stairs(k, 10.3, 0, 22.1, "z-", 1.3, Y, { kind: "iron", rails: [1, -1] }); stairs(k, 7.95, Y, 4.6, "z+", 1.4, BERM - Y, { kind: "iron", rails: [-1] }); landing(k, 7.14, 9.7, BERM, 14.2, 16.8, { rails: ["x1", "z1"] }); k.slab("concrete", 7.14, 9.7, 13.2, 13.4, 0, WEIR, { bevel: 0, tint: 0xc8c0b4 });
  // switchgear, benches, and what the fitters left out
  for (let z = 1.8; z < 4.4; z += 1.05) k.box("shipPaint", 8.0, Y + 0, z - 1.2, 0.7, 2, 0.95, { tint: 0x7f948a, bevel: 0.03 }); for (let i = 0; i < 4; i++) { const z = 8.6 + i * 1.15; k.box("shipPaint", 7.7, 0, z, 0.8, 2.1, 1.05, { tint: 0x7f948a, bevel: 0.03 }); k.box("enamel", 8.12, 1.4, z, 0.03, 0.4, 0.6, { solid: false, bevel: 0, tint: 0x2a3234 }); k.box("lampAmber", 8.13, 1.9, z - 0.2, 0.03, 0.05, 0.05, { solid: false, bevel: 0 }); }
  item(k, "machine", 17.6, 0, 25.6, Math.PI); item(k, "toolcart", 11.4, 0, 25.6, Math.PI); item(k, "lockers", 7.3, 0, 24, Math.PI / 2); crates(k, [18.2, 0, 21.2], 0.3, 4); lowWall(k, [11.6, 8.4], [14.4, 8.4], 0, 0.95, paint("concrete", 0xd8a040)); k.prop("tool_cart", 12.2, 0, 19.2, 0.5); k.prop("portable_generator", 18.6, 0, 9.6, 0); k.prop("hand_truck", 11.2, 0, 24, 2);
  for (const z of [5, 12, 21.5]) { k.cyl("enamel", 15, 7.6, z, 0.46, 0.14, 0.3, 14, { solid: false, tint: trim.tint }); k.cyl("lampCool", 15, 7.56, z, 0.2, 0.2, 0.05, 10, { solid: false }); k.lamp([15, 6.2, z], 0xf0f0e0, 80, 15); } k.lamp([8.6, 11.6, 9], 0xffd8a0, 26, 10);
  // the gallery through the dam: wet, lit, and long
  k.slab("river", 4.5, 5.1, BERM + 0.004, BERM + 0.02, 1, FLANK, { solid: false, bevel: 0 }); pipes(k, [[3.6, BERM + 1.9, 0], [3.6, BERM + 1.9, FLANK]], 0.12, { n: 1, tints: [0x4f7a72] }); for (const z of [4, 10.6, 18]) { k.cyl("enamel", 4.8, 13.42, z, 0.1, 0.1, 0.18, 8, { solid: false, tint: IRON }); k.cyl("lampWarm", 4.8, 13.3, z, 0.08, 0.1, 0.12, 8, { solid: false }); k.lamp([4.8, 12.5, z], 0xffd098, 20, 9); } for (const z of [6, 12.4]) for (const x of [3.44, 6.16]) k.box("limewash", x, BERM, z, 0.14, 2.6, 0.5, { solid: false, bevel: 0.02, tint: 0xc8c0b0 }); k.box("shipPaint", 5.75, BERM, 9, 0.8, 1.1, 1.4, { tint: 0x4f7a72, bevel: 0.04 });
}

// ---------------------------------------------------------------- the road along the top
function crest(k: Kit) {
  k.slab(GREY.surf, -6, 2, 21.2, CREST, 0, WEIR + 0.2, { bevel: 0, tint: GREY.tint }); k.slab("asphalt", -4.4, 1.2, CREST - 0.02, CREST + 0.02, 0, 60, { solid: false, bevel: 0, tint: 0xb8b4ac }); for (let z = 1.5; z < 58; z += 4.5) k.slab("limewash", -1.7, -1.55, CREST, CREST + 0.026, z, z + 2, { solid: false, bevel: 0, tint: 0xe0dccc });
  for (const z of [3.6, 10.8]) pier(k, z, SILL, 21.2); gate(k, 0, 0); gate(k, 14.4, 0); gate(k, 7.2, 2.75);
  // parapets, open where there's a way down
  const wall = (x: number, a: number, b: number) => { k.slab(PALE.surf, x - 0.18, x + 0.18, CREST, CREST + 0.95, a, b, { bevel: 0, tint: PALE.tint }); k.slab("limewash", x - 0.24, x + 0.24, CREST + 0.95, CREST + 1.03, a, b, { bevel: 0, tint: 0xc4beb0 }); };
  wall(-5.8, 4.7, 31.9); wall(-5.8, 35.2, 58); wall(1.8, 0, 6); wall(1.8, 8.6, WEIR + 0.2); wall(2.8, FLANK - 0.3, 58); k.slab(PALE.surf, 1.62, 2.98, CREST, CREST + 0.95, 20.9, FLANK, { bevel: 0, tint: PALE.tint }); takeoff(k, [1.9, 6.2], [1.9, 8.4], CREST);
  // down the wet side to the shore
  landing(k, -7.9, -5.6, CREST, 32, 35.1, { rails: ["x0", "z1"] }); stairs(k, -7.05, SHORE - 0.1, 32 - (CREST - SHORE + 0.1) * 1.42, "z+", 1.6, CREST - SHORE + 0.1, { kind: "iron", rails: [1, -1] });
  // the hoists that lift the gates, on a walk seven metres over the road
  for (const z of [3.6, 10.8, WEIR]) { for (const x of [-5.3, 1.3]) k.box("enamel", x, CREST, z, 0.4, HOIST - CREST - 0.1, 0.5, { tint: 0x4f7a72, bevel: 0.02 }); beam(k, paint("enamel", 0x4f7a72), [-5.5, HOIST - 0.15, z], [1.5, HOIST - 0.15, z], 0.36, 0.6, true); beam(k, paint("enamel", 0x4f7a72), [1.3, HOIST - 2, z], [-0.4, HOIST - 0.6, z], 0.18); beam(k, paint("enamel", 0x4f7a72), [-5.3, HOIST - 2, z], [-3.6, HOIST - 0.6, z], 0.18); }
  landing(k, -5.7, -2.3, HOIST, 3.2, 20.2); for (const [a, b] of [[5, 8.4], [10, 20.2]] as const) rail(k, [-2.34, HOIST, a], [-2.34, HOIST, b], "iron"); rail(k, [-5.66, HOIST, 5], [-5.66, HOIST, 20.2], "iron"); takeoff(k, [-2.36, 8.5], [-2.36, 9.9], HOIST); for (const z of [7.2, 14.4]) { k.box("shipPaint", -3.9, HOIST, z, 1.1, 1.15, 1.9, { tint: 0xd8a030, bevel: 0.05 }); k.cyl("zinc", -4.4, HOIST + 0.75, z + 1.35, 0.42, 0.42, 0.9, 14, { roll: -Math.PI / 2, solid: false }); for (const e of [-0.5, 0.5]) beam(k, paint("rubber"), [-3.4 + e, HOIST, z], [-3.4 + e, z > 10 ? 21 : 21, z], 0.05); }
  stairs(k, -4.95, CREST, 20.1 + 9.94, "z-", 1.4, HOIST - CREST, { kind: "iron", rails: [1, -1] }); rail(k, [-4.2, HOIST, 20.16], [-2.3, HOIST, 20.16], "iron");
  // a road closed for works, and the traffic that came anyway
  barriers(k, { y: () => CREST }, [[-0.4, 5.4], [1.6, 5.4]]); barriers(k, { y: () => CREST }, [[-4.8, 12.6], [-1.2, 12.6]], "striped"); car(k, [-2.9, CREST, 24.6], 0.12, { kind: "estate", tint: plan.by(0xb43a32, 0x4a6a8a) }); van(k, [0.9, CREST, 34.6], Math.PI + 0.04, { tint: plan.by(0xe8dcc0, 0xd0d8d8), worn: 0.4 }); barriers(k, { y: () => CREST }, [[-5, 43], [-1, 43.6]]); car(k, [0.6, CREST, 50.2], Math.PI, { kind: "pickup", tint: plan.by(0x6a7a5a, 0xc8b060), worn: 0.5 }); crates(k, [-4.6, CREST, 39.4], 0.4, 4); k.prop("portable_generator", -4.7, CREST, 16, 0.2); pallet(k, [-0.6, CREST, 16], 0.3, { load: "bricks" });
  for (const [z, on] of [[21.6, true], [37, false], [52.4, true]] as const) lampPost(k, [2.35, CREST, z], -Math.PI / 2, { on, h: 5.4 });
}

// ---------------------------------------------------------------- below
function yard(k: Kit) {
  k.slab("concrete", 9.6, 23, -0.5, 0.02, 27.2, 37, { bevel: 0, tint: 0xb4aea2 }); for (const [x, z] of [[13.2, 32.4], [18.8, 32.4]] as const) transformer(k, x, 0.02, z); lattice(k, 11, 0, 36.4, 8.6, 1, 0.6, { tint: 0x9aa4a8 }); lattice(k, 21, 0, 36.4, 8.6, 1, 0.6, { tint: 0x9aa4a8 }); beam(k, paint("enamel", 0x9aa4a8), [10.6, 8.6, 36.4], [21.4, 8.6, 36.4], 0.3, 0.3); for (const x of [12.4, 13.2, 14, 18, 18.8, 19.6]) k.cable([x, 3.7, 32.4], [x, 8.4, 36.4], 0.3); fence(k, { y: () => 0 }, [[10.4, 28.6], [10.4, 37]], { kind: "wire" });
  fence(k, { y: () => 0 }, [[22.6, 29.6], [22.6, 37]], { kind: "wire" }); lowWall(k, [15.4, 28.8], [18.4, 28.8], 0, 0.95, GREY); k.prop("utility_box_02", 21.6, 0, 27.6, 0); k.prop("barrel_03", 12.4, 0, 28, 0); k.prop("barrel_03", 12.9, 0, 27.7, 1);
  // teeth in the pool to slow the water down
  for (const [x, zs] of [[26.6, [3, 7.6, 12.2, 16.8]], [30, [5.3, 9.9, 14.5]]] as const) for (const z of zs) { prism(k, paint("concrete", 0xc0bab0), "z", z - 0.7, z + 0.7, [[x - 0.8, -1.2], [x - 0.7, 0.55], [x - 0.1, 0.75], [x + 0.9, -1.2]]); k.slab("concrete", x - 0.76, x - 0.1, -0.3, 0.1, z - 0.72, z + 0.72, { solid: false, bevel: 0, tint: 0x7a8468 }); }
  k.slab("concrete", 23.6, 34, -1.4, 0.9, 20.2, 21, { bevel: 0.03, tint: 0xc8c2b6 });
  // what floods have brought down
  for (const [x, z, r, h] of [[37.4, 4.6, 1.6, 2.2], [37, 16.8, 2.2, 2.8], [50.2, 9, 2.4, 3.2], [49, 20.4, 1.8, 2], [40, 24.6, 2.6, 3], [30.4, 25.6, 1.9, 2.1], [51.6, 29.6, 2.7, 3.4], [27.6, 31.4, 2.3, 2.6], [36, 33.6, 2.1, 2.4], [44.6, 35, 2.6, 3], [40.2, 39.6, 1.8, 2.2], [20, 42.4, 1.8, 2.4], [50.6, 41.6, 2, 2.6], [42, 47.4, 2.2, 2.4], [13.6, 45.4, 1.7, 2], [20.4, 51.4, 1.8, 2.2], [48.6, 50.4, 2.4, 2.6]] as const) { boulder(k, land.at(x, z, -0.2), r, h, { tint: 0xe0dcd4 }); stones(k, land, x, z, r + 1.6, 6, "greyRock", 0xe0dcd4); }
  for (const [x, z, a] of [[43.4, 29.8, 0.4], [45.4, 14.6, -0.7]] as const) { const y = land.y(x, z); pole(k, paint("bark", 0xc8c0b4), [x - Math.cos(a) * 2.8, y - 0.06, z - Math.sin(a) * 2.8], [x + Math.cos(a) * 2.8, y + 0.02, z + Math.sin(a) * 2.8], 0.34, true, 10); }
}
function shore(k: Kit) {
  const at = (x: number, z: number, u = 0): V3 => land.at(x, z, u); fishingBoat(k, at(-12.6, 27), 0.5, { ashore: true, tint: plan.by(0xb0502f, 0x2f5f7a), worn: 0.5 }); skiff(k, at(-15.8, 15.4), 1.2); skiff(k, at(-10.2, 9.4), -0.3, { over: true }); skiff(k, at(-18.8, 36.4), 2.4);
  // a jetty that ends a long way from the water
  for (let i = 0; i < 22; i++) k.box("wood", -13.6 - i * 0.42, SHORE + 0.95, 43.4, 0.38, 0.07, 1.8, { solid: false, bevel: 0, tint: k.pick([0xb0a490, 0xa09480, 0xbcb09c]) }); k.slab("wood", -22.9, -13.4, SHORE + 0.86, SHORE + 1.0, 42.5, 44.3, { bevel: 0, tint: 0x9a8a78 }); for (const x of [-13.8, -16.8, -19.8, -22.6]) for (const z of [42.6, 44.2]) k.cyl("bark", x, 14.8, z, 0.12, 0.11, 4.4, 8, { tint: 0xb0a89c });
  for (const [x, z, r, h] of [[-11.6, 3.4, 1.5, 1.9], [-16.4, 7.4, 1.9, 2.2], [-19.8, 26.4, 1.8, 2], [-9.4, 35.4, 1.4, 1.6], [-13.8, 37.4, 2, 2.4], [-10.4, 45, 1.7, 2.1], [-19.6, 48, 2.2, 2.4], [-14.6, 50.6, 1.4, 1.6]] as const) { boulder(k, at(x, z, -0.2), r, h, { tint: 0xd8ccb8 }); stones(k, land, x, z, r + 1.4, 5, "greyRock", 0xd8ccb8); }
  for (const [x, z, r] of [[-14.4, 33, 0.35], [-20.6, 12.4, 0.3]] as const) { const p = at(x, z); k.cyl("bark", p[0], p[1] - 0.2, p[2], r * 1.3, r, 1.3, 10, { tint: 0xc8bcac }); for (let i = 0; i < 5; i++) pole(k, paint("bark", 0xc8bcac), [p[0], p[1] + 0.1, p[2]], [p[0] + Math.cos(i * 1.3) * 1.6, p[1] - 0.1, p[2] + Math.sin(i * 1.3) * 1.6], 0.12); } k.prop("ocean_buoy", ...at(-18.6, 3.2), 0.5); k.prop("lifebuoy", -13.6, SHORE + 1.02, 43, 0); k.prop("old_tyre", ...at(-9, 16.4), 0); crates(k, at(-9.2, 24.4), 0.2, 3);
}
/** The hanging bridge, from bank to rock to bank. */
function bridge(k: Kit) {
  const x = BRIDGE, a = 4, b = 56.4, L = b - a, n = 18, W = 1.7, P = (t: number): V3 => [x, BERM + 0.36 - 4 * t * (1 - t) * 1.3, a + L * t], top = 6.2, main = (t: number) => BERM + 0.4 + top - 4 * t * (1 - t) * (top - 0.1); const at = Array.from({ length: n + 1 }, (_, i) => P(i / n));
  for (let i = 0; i < n; i++) { const p = at[i]!, q = at[i + 1]!; prism(k, paint("woodLight", i % 2 ? 0xc8b498 : 0xbca88c), "x", x - W / 2, x + W / 2, [[p[2], p[1]], [q[2], q[1]], [q[2], q[1] - 0.12], [p[2], p[1] - 0.12]]); for (let j = 1; j < 6; j++) { const t = j / 6; k.box("wood", x, mix(p[1], q[1], t) - 0.005, mix(p[2], q[2], t), W, 0.012, 0.03, { solid: false, bevel: 0, tint: 0x7a6a5a }); } for (const e of [-1, 1]) { rail(k, [x + e * (W / 2 - 0.04), p[1], p[2]], [x + e * (W / 2 - 0.04), q[1], q[2]], "iron", 0x7a8488); beam(k, paint("enamel", 0x4f7a72), [x + e * (W / 2), p[1] - 0.05, p[2]], [x + e * (W / 2), q[1] - 0.05, q[2]], 0.1, 0.22); const u = i / n, v = (i + 1) / n; beam(k, paint("enamel", 0x5a6468), [x + e * 1.05, main(u), p[2]], [x + e * 1.05, main(v), q[2]], 0.09); if (i) beam(k, paint("enamel", 0x5a6468), [x + e * 1.05, main(u), p[2]], [x + e * W / 2, p[1], p[2]], 0.035); } }
  for (const [z, y] of [[a - 0.2, BERM], [b + 0.4, BERM - 0.4]] as const) { for (const e of [-1, 1]) k.box("concrete", x + e * 1.2, y, z, 0.5, top + 0.9 + BERM - y, 0.7, { tint: 0xd0cabe, bevel: 0.04 }); k.box("concrete", x, BERM + top - 0.5, z, 2.9, 0.6, 0.6, { tint: 0xd0cabe, bevel: 0.04 }); } for (const e of [-1, 1]) beam(k, paint("enamel", 0x5a6468), [x + e * 1.2, BERM + top + 0.4, b + 0.4], [x + e * 1.6, land.y(x, 66), 66], 0.09); k.box("concrete", x, land.y(x, 66) - 0.3, 66, 4.4, 1.2, 1.6, { tint: 0xc8c2b6, bevel: 0.05 });
  k.slab("concrete", x - 1.4, x + 1.4, 9.6, BERM + 0.36, b - 0.05, b + 2, { bevel: 0.02, tint: 0xc8c2b6 }); prism(k, paint("concrete", 0xc8c2b6), "x", x - 1.4, x + 1.4, [[b + 1.9, BERM + 0.36], [b + 4, BERM - 0.1], [b + 4, BERM - 0.6], [b + 1.9, BERM - 0.6]]);
}

// ---------------------------------------------------------------- where the crews start
function bank(k: Kit) {
  const own = plan.by(OWN, THEIRS), at = (x: number, z: number, u = 0): V3 => land.at(x, z, u), st: Style = { ...STYLES.modern, wall: paint("tanBrick", 0xf0e4d4), upper: paint("limewash", 0xf0ece0), frame: plan.by(0x7a3f28, 0x2a4f60), door: { ...STYLES.modern.door, tint: own } };
  // canteen: through it, or up to its roof
  const c: Built = building(k, { x0: 23, x1: 36, z0: 61, z1: 69, y: BERM, floors: 1, style: { ...st, storey: 3.4 }, doors: [["z-", 26.4, 0, { w: 1.8 }], ["z+", 32.6, 0, { w: 1.8 }], ["x-", 66.4]], windows: [["z-", 32.6]], stairs: [{ side: "x+", from: 68, toward: "-" }], dress: ["tavern"], gaps: [["z-", 29, 2.2], ["x-", 63, 2]] }); plan.line([24, 61], [35, 61], c.y.at(-1)!, [0, -1], 1, { marksman: true });
  mass(k, { x0: 47, x1: 53, z0: 60, z1: 70, y: BERM, floors: 1, style: "shed", ridge: "z", faces: ["x-", "z-", "z+"], doors: [["x-", 65, 0, { shut: true, w: 3, h: 3 }]] });
  silo(k, 14.6, land.sit(14.6, 63, 2) - 0.1, 63, 2, 8.6, 0xd8d4c8); silo(k, 18.8, land.sit(18.8, 65.4, 2) - 0.1, 65.4, 2, 8.6, 0xc8c8c0); boxTruck(k, at(39.6, 74), 1.2, { tint: own, open: true }); dumpTruck(k, at(20.4, 75.4), 1.9, { worn: 0.4 }); excavator(k, at(49.6, 56.8), 2.6, { reach: 0.5, worn: 0.4 }); tank(k, 38.8, BERM, 62.6, { r: 1.3, high: 2, legs: 1.8, steel: true, tint: 0xd8dcd4 });
  for (const [a, b] of [[[23, 58.2], [28.4, 58.6]], [[33.4, 58.6], [38.8, 58.4]], [[10.4, 59], [15, 60]]] as [V2, V2][]) lowWall(k, a, b, land.sit(mid(a[0], b[0]), mid(a[1], b[1]), 0.5), 1); crates(k, at(41.8, 60.2), 0.3, 5); pallet(k, at(29, 71.8), 0.1, { load: "sacks" }); pallet(k, at(31, 72), -0.2, { load: "boxes" }); item(k, "bench", 26, BERM, 69.1, 0); k.prop("wooden_picnic_table", 36.8, BERM, 72.4, 0.4); lampPost(k, at(21.4, 70), 1.2); lampPost(k, at(41, 69), -1.4); const tips = pylon(k, 52, land.sit(52, 75.6, 1.6), 75.6, 20, 0.6); tips.forEach((t, i) => k.cable(t, [12.4 + i * 2.4, 8.5, 36.4], 3));
  // site cabins, two up, so nobody is shot at over the valley while they find their feet
  container(k, 41.6, BERM, 66.4, 6.06, "x", { tint: own }); container(k, 41.6, BERM + 2.6, 66.4, 6.06, "x", { tint: 0xb8b0a0 }); container(k, 19.4, land.sit(19.4, 71.2, 1.6), 71.2, 6.06, "z", { tint: 0x8a9a90 });
  // the long steps up to the road, beside a slope you can simply run up
  stairs(k, 20.6, BERM, 73.4 - 5.2, "x-", 2.4, CREST - BERM, { m: GREY, rails: [1, -1], rail: "iron" }); k.slab("concrete", 2.4, 5.1, CREST - 1.2, CREST + 0.01, 66.8, 69.6, { bevel: 0, tint: 0xc8c2b6 });
  // the top of the bank: a car park with a view
  mass(k, { x0: -21, x1: -13, z0: 63, z1: 69, y: CREST, floors: 1, style: { ...st, storey: 3.2 }, faces: ["x+", "z-", "z+", "x-"], doors: [["x+", 66, 0, { shut: true, w: 1.6 }]] }); bus(k, [-6.6, CREST, 72.6], 1.4, { tint: own }); car(k, [-14.6, CREST, 75], 0.2); car(k, [-11.4, CREST, 75.4], 0.1); lowWall(k, [-10.4, 61], [-6.6, 61], CREST, 1); lowWall(k, [-3.2, 62.6], [0.4, 62.6], CREST, 1); k.prop("wooden_picnic_table", -9.6, CREST, 65.6, 0.2); k.prop("wooden_picnic_table", -10.4, CREST, 69, 1.4); lampPost(k, [3, CREST, 61.6], -2.2, { on: true }); fence(k, land, [[-22.6, 60], [-22.6, 74]], { kind: "rail" }); stoneEdge(k);
  for (const [x, z, h] of [[-19, 77.6, 11], [-3, 78.6, 12], [8, 78.8, 10], [28, 79.6, 12], [44.6, 79.4, 11], [9.6, 72.6, 8], [40.4, 53.4, 7], [17.4, 55.4, 6.5], [-21, 57, 8]] as const) pine(k, at(x, z, -0.1), { h, scots: h > 9 }); for (const [x, z] of [[24.6, 54.6], [31.4, 55.4], [35.6, 53], [12.4, 50.6], [20, 48.2], [46, 45.8], [-14, 58.6], [15.4, 77], [34.4, 78.8]] as const) bush(k, at(x, z), { tint: 0xd8dcb0 });
}
/** The valve house, dug into the slope. You start on the terrace behind it, walk in upstairs and come out at the river. */
function valves(k: Kit) {
  const own = plan.by(OWN, THEIRS), st: Style = { ...STYLES.modern, wall: paint("concrete", 0xe0dace), upper: paint("tanBrick", 0xf0e4d4), frame: plan.by(0x7a3f28, 0x2a4f60), door: { ...STYLES.modern.door, tint: own }, storey: 3.2 };
  const b = building(k, { x0: 24.8, x1: 35.4, z0: 39.2, z1: 46.2, y: 4.4, floors: 2, style: st, doors: [["z-", 27.2, 0, { w: 1.8 }], ["z+", 27.4, 1, { w: 1.8 }], ["z+", 33, 1, { w: 1.6 }], ["x+", 41.4, 0, { w: 1.6 }]], windows: [["z-", 31, 0], ["z-", 27.4, 1, { w: 1.8 }], ["z-", 32.4, 1, { w: 1.8 }]], stairs: [{ side: "x-", from: 45.1, toward: "-", floors: [0, 1] }], dress: ["store", "office"], gaps: [["z-", 30, 2.2]] });
  k.slab("concrete", 24.8, 35.4, 6.6, 7.6, 46.2, 48.6, { bevel: 0, tint: 0xc8c2b6 }); plan.guard(b.windows[1]!, { marksman: true, every: 2 }); crates(k, [34.4, 7.6, 47.6], 0.2, 3);
}
/** Rocks along the river end of the bank, where the map stops. */
function stoneEdge(k: Kit) { for (let z = 26; z < 80; z += 5.6) boulder(k, land.at(54.6 + k.rand(-0.3, 0.6), z, -0.3), k.rand(1.3, 2), k.rand(1.4, 2.4), { tint: 0xe0dcd4 }); }

function middle(k: Kit) {
  land.build(k); tower(k); generator(k, 15, 0, 0, 0xd8b040);
  // the lake that's left, the pool and the river
  k.slab("water", -420, -6.4, LAKE - 0.3, LAKE, -400, 400, { solid: false, bevel: 0 }); k.slab("river", 23, 62, -0.4, -0.2, -21.6, 21.6, { solid: false, bevel: 0 }); k.slab("river", 62, 300, -0.4, -0.2, -16, 16, { solid: false, bevel: 0 }); for (const [a, b] of [[-2.7, 2.7], [12.2, 16.4], [-16.4, -12.2]] as const) falls(k, [23.05, LIP + 0.04, mid(a, b)], b - a, LIP + 0.2, { yaw: Math.PI / 2, lip: 3, speed: 1.2, flow: 0.8 });
  // the rock the bridge stands on, a pillbox of concrete round its foot
  for (const [x, z, r, h] of [[41.4, -2.6, 2.6, 4.2], [46.4, 2.4, 2.8, 4.6], [46, -3.4, 2.4, 3], [41.6, 3.2, 2.2, 2.8], [44, 6.2, 1.7, 1.6], [43.4, -6.2, 1.8, 1.8]] as const) boulder(k, land.at(x, z, -0.4), r, h, { tint: 0xd8d4cc }); k.cyl("rubbleWall", BRIDGE, -1.5, 0, 2.9, 2.5, 11.2, 20, { tint: 0xd8d0c4 }); k.box("concrete", BRIDGE, 9.7, 0, 7.2, BERM + 0.36 - 9.7, 8.6, { tint: 0xd0cabe, bevel: 0.05 }); lowWall(k, [BRIDGE + 3.4, -4.2], [BRIDGE + 3.4, 4.2], BERM + 0.36, 0.95, GREY, 0.35); for (const e of [-1, 1]) lowWall(k, [BRIDGE - 3.4, e * 1.4], [BRIDGE - 3.4, e * 4.2], BERM + 0.36, 0.95, GREY, 0.35); stumps(k); k.box("concrete", BRIDGE, BERM + 0.36, 0, 1.7, 1.25, 1.7, { tint: 0xc0bab0, bevel: 0.05 });
  // inside: something in the way of a shot from end to end
  k.box("concrete", 4.8, BERM, 0, 1.0, 2.6, 1.6, { tint: PALE.tint, bevel: 0.03 }); for (const s of [-1, 1]) signboard({ k, side: s > 0 ? "z-" : "z+", at: s * (FLANK + 0.02) } as Face, "MIND YOUR HEAD", 4.8, 13.75, 0.2);
  for (const s of [1, -1]) { signboard({ k, side: s > 0 ? "z+" : "z-", at: s * 69 } as Face, "TEA", 28, BERM + 2.7, 0.5); signboard({ k, side: s > 0 ? "z-" : "z+", at: s * 39.2 } as Face, s > 0 ? "VALVES" : "MORE VALVES", 31, 7.2, 0.45); }
  signboard({ k, side: "x+", at: 3.02 }, "NO FISHING", 31.6, 18.4, 1.0, { board: paint("shipPaint", 0x2f4a52) }); signboard({ k, side: "x+", at: 3.02 }, "NO SWIMMING", -31.6, 18.4, 1.0, { board: paint("shipPaint", 0x2f4a52) });
  for (let i = 0; i < 90; i++) { const s = i % 2 ? 1 : -1, x = k.rand(-24, 170), z = s * k.rand(x > 60 ? 50 : 86, 118); pine(k, land.at(x, z, -0.2), { h: k.rand(9, 15), far: true }); }
  tufts(k, land, [8, 54], [-80, 80], 700, { cell: "straw", ok: (x, z) => Math.abs(z) > 38 && (Math.abs(z) < 58 || x < 21) }); tufts(k, land, [-23, -7], [-60, 60], 120, { cell: "straw", size: 0.7 }); tufts(k, land, [24, 54], [-36, 36], 160, { cell: "reed", size: 0.8, ok: (_x, z) => Math.abs(z) > 19 });
  hemIn(k, [-24, 55], [-END, END], 48, -4); k.clip(-24, 55, 47, 48, -END, END);
}
/** What's left of the first bridge: three stumps, a sprint jump apart, from the lip of the spillway through the waterfall to the rock. */
function stumps(k: Kit) {
  STUMPS.forEach(([a, b], i) => { k.slab("rubbleWall", a + 0.12, b - 0.12, -1.6, LIP - 0.3, -1.3, 1.3, { bevel: 0.04, tint: 0xd0c8bc }); k.slab("concrete", a, b, LIP - 0.3, LIP, -1.5, 1.5, { bevel: 0.03, tint: 0xd8d2c6 }); k.slab("concrete", a - 0.25, b + 0.25, -1.6, 0.35, -1.7, 1.7, { bevel: 0.05, tint: 0xa8a69a }); for (const x of i < 2 ? [a + 0.08, b - 0.08] : [a + 0.08]) takeoff(k, [x, -1.1], [x, 1.1], LIP); for (const z of [-1.1, 0.6, 1.2]) beam(k, paint("rust"), [b - 0.3, LIP - 0.1, z], [b - 0.2 + k.rand(-0.1, 0.2), LIP + k.rand(0.2, 0.4), z], 0.03); }); takeoff(k, [22.93, -1.2], [22.93, 1.2], LIP);
}
/** The control tower, out of the lake and over everything. */
function tower(k: Kit) {
  k.slab(GREY.surf, -13, -6, 10, CREST, -4.6, 4.6, { bevel: 0, tint: GREY.tint }); for (let y = 16.6; y < CREST; y += 0.5) for (const z of [-3.6, 3.6]) k.slab("limewash", -13.03, -13, y, y + 0.25, z - (y % 1 < 0.5 ? 0.5 : 0.25), z + 0.2, { solid: false, bevel: 0, tint: 0x2f4a52 });
  const st: Style = { ...STYLES.modern, wall: paint("concrete", 0xe0dace), upper: paint("concrete", 0xe0dace), frame: 0x3a4a50, storey: 3.5, floor: paint("floorTile", 0xd8d0c0) }, b = building(k, { x0: -13, x1: -6.2, z0: -4.6, z1: 4.6, y: CREST, floors: 3, style: st, doors: [["x+", 0, 0, { w: 1.8 }], ["x+", 3.6, 2, { w: 1.3 }], ["x+", -3.6, 2, { w: 1.3 }]], windows: [["z-", -8, 1], ["z+", -8, 1], ["x+", 0, 2, { w: 2.4 }]], stairs: [{ side: "x-", from: 3.4, toward: "-", floors: [0, 3] }], dress: ["office", "office", "office"], gaps: [["x+", 0, 2.4]] });
  for (const s of [-1, 1]) { landing(k, -6.2, -2.3, HOIST, Math.min(s * 2.7, s * 5), Math.max(s * 2.7, s * 5), { rails: [s > 0 ? "z0" : "z1"] }); }
  const Y = b.y.at(-1)!; k.slab("enamel", -13.3, -5.9, Y - 0.5, Y - 0.1, -4.9, 4.9, { solid: false, bevel: 0.02, tint: 0xc86a34 }); k.cyl("enamel", -7, Y, 4.05, 0.14, 0.06, 7, 10, { tint: 0xe0dcd4 }); k.cyl("lampAmber", -7, Y + 7, 4.05, 0.14, 0.1, 0.26, 10, { solid: false }); for (const h of [2.6, 4.2, 5.6]) k.box("enamel", -7, Y + h, 4.05, 0.05, 0.05, 1.8 - h * 0.2, { solid: false, bevel: 0, tint: 0xe0dcd4 }); k.dome("enamel", -8.2, Y + 0.7, 0, 0.7, 0.8, 0xe8e4dc); k.cyl("enamel", -8.2, Y, 0, 0.5, 0.5, 0.75, 12, { tint: 0xc8c4bc });
  plan.guard(b.windows[2]!); for (const s of [1, -1]) plan.post([-8, Y, s * 1.6], [-7.2, Y, s * 3.6], { marksman: true, team: s > 0 ? 0 : 1 });
}

// ---------------------------------------------------------------- bots
function fights(k: Kit) {
  void k; const far = { marksman: true }, low = { crouch: true }, on = (extra: Partial<{ marksman: boolean; crouch: boolean }>, ...l: [number, number, number, number][]) => { for (const [a, b, c, d] of l) plan.post(land.at(a, b), land.at(c, d), extra); };
  // the road, and the edges of it that look down on everything
  plan.row(CREST, {}, [-0.3, 4.8, 1.3, 7.4], [-2.8, 2.6, 1.3, 2.4], [-5.2, 11.8, -3.3, 12.3], [-3, 27.6, -1.2, 26], [0.9, 37.8, -1, 36.4]); plan.row(HOIST, far, [-3.8, 16.2, -2.9, 12.8], [-3.8, 9, -2.8, 6]);
  // the great steps, behind the blocks
  for (const [i, z] of BAFFLES) { const x = 2.85 + TREAD * i, y = SILL - FALL * i; plan.post([x, y, z + 1.1], [x, y, z + 0.9], low); }
  plan.row(LIP, {}, [18.8, 21.8, 21.8, 19.4], [19.3, 26, 22.2, 26], [21.8, 5.8, 21.9, 8.6]);
  // through the dam and the hall
  plan.row(BERM, {}, [4.8, 3.4, 3.9, 2.3], [3.8, 34.8, 5.8, 36.2]); plan.row(0, {}, [14.6, 3.6, 18.3, 2.8], [17.3, 8.3, 18.8, 8.8], [8.9, 10.4, 12.2, 11.2], [15.8, 17.3, 18.8, 17.3]); plan.row(4.2, {}, [8.3, 3.8, 9.8, 5.8], [9.3, 13.8, 10.3, 15.2]);
  // the river
  on({}, [32.8, 2.3, 28.8, 2.3], [37.8, 7.8, 34.3, 6.3], [37.8, 19.3, 34.3, 18.8], [50.3, 22.3, 52.6, 20.3], [46.8, 5.8, 50.2, 4.4], [31.4, 30.2, 34.3, 28.8], [40, 27.8, 37, 26], [40.2, 13.4, 36.6, 12.6], [27.8, 24, 26, 18.8]);
  // the shore
  on({}, [-16.4, 12.3, -18.6, 9.4], [-12.4, 5.3, -15.2, 3.9], [-15.8, 18.4, -18.2, 20.6], [-15.8, 25.4, -17.3, 28.2], [-16.8, 16.4, -19, 15.4]); plan.row(BERM + 0.36, far, [BRIDGE - 1.8, 0.6, BRIDGE - 1.8, 2.6]);
}
const g = (x: number, z: number): V3 => land.at(x, z), swap = (l: V3[]): V3[] => [...l, ...l.map((p) => plan.twinOf(p)).reverse()];
const spillway: MapPlan = {
  ...lit("morning", 1.15, { exposure: 0.84 }), id: "spillway", sound: { music: "quarry", bed: "quarry" }, water: "calm",
  bounds: { min: [-25, -2.4, -END - 1], max: [56, 36, END + 1] }, wide: { cell: 0.5, roof: 33.5, reach: 1.35, snipers: 3 }, uniform: { enemy: 0xc8602c, friend: 0x3a6f94 },
  lanes: plan.lanes(
    swap([g(12, 74), g(4, 68.2), g(-1, 60), [-1.4, CREST, 54], [-1.6, CREST, 46], [-1.6, CREST, 32], [-1.2, CREST, 20], [-1.4, CREST, 9]]),
    swap([g(12, 74), g(4, 68.2), g(-9, 59), g(-11, 53), g(-8.4, 41), g(-8.4, 20), g(-10, 7.2), g(-14.4, 3)]),
    swap([g(24, 74), g(21, 60), g(11, 53.6), [5.6, BERM, 51], [6, BERM, 40], [5.2, BERM, 28], [5.4, BERM, 18], [5.4, BERM, 6], [5.9, BERM, 1.6]]),
    swap([g(24, 74), g(21, 60), g(20.6, 47), g(24.6, 31), [16.6, 0, 27.4], [15, 0, 24], [11.6, 0, 14], [11.6, 0, 4]]),
    swap([g(34, 74), g(40, 65), g(40, 57), g(38.6, 44), g(33.4, 24), g(35.4, 11), g(35, 2)]),
    swap([g(30, 51), [27.4, 7.6, 47], [27.4, 7.6, 44], [27.2, 4.4, 40.4], g(27.2, 35), g(24.4, 24), g(25, 9), g(28.4, 2.4)]),
    swap([g(-9.3, 52.4), g(-8.4, 41), g(-8.4, 34), [-6.8, CREST, 33.6], [-1.6, CREST, 30], [-1.6, CREST, 20], [0.6, CREST, 10]]),
    swap([[21.8, LIP, 17.2], [14.2, SILL - FALL * 4, 17], [9.1, SILL - FALL * 2, 13], [9.1, SILL - FALL * 2, 3.4]]),
    swap([g(34, 74), g(42.4, 68), g(BRIDGE, 60.6), [BRIDGE, BERM + 0.36, 57], [BRIDGE, BERM - 0.9, 30], [BRIDGE, BERM + 0.36, 3.6], [BRIDGE - 1.9, BERM + 0.36, 0.5]]),
  ),
  spawns: plan.spawns([[27.2, 50], [29.4, 51.6], [31.6, 50], [33.4, 51.8], [-9.3, 52.4], [-12.3, 53.6], [-9.6, 48.8], [26.8, 71.8], [30, 72.4]].map(([x, z]) => g(x!, z!))), posts: plan.posts, menu: { pos: [45, 19, 33], look: [2, 12.5, -3] },
  ambience: [{ cue: "waves", at: [24, 1, 0], radius: 34, gain: 0.8 }, { cue: "generator", at: [15, 2, 0], radius: 24, gain: 0.6 }, { cue: "wind", at: [-4, CREST + 6, 0], radius: 44, gain: 0.6 }, { cue: "creak", at: [BRIDGE, BERM, 0], radius: 30, gain: 0.5 }],
  // the hills go first, so what they look like doesn't hang on what else is built
  build: (k) => { horizon(k, "hills", { r: 230, y: 0, at: [20, 0], high: 1.9, tint: 0xe8e0c8 }); plan.build(k, half, middle); },
};
export default spillway;
