import type { Kit, MapPlan } from "../kit";
import { building, mass, skin, STYLES, type Built, type Style } from "../parts/buildings";
import { beam, IRON, mix, paint, pole, prism, unseen, type Face, type V2, type V3 } from "../parts/forms";
import { falls } from "../parts/falls";
import { bush, pine, tufts } from "../parts/green";
import { boulder, ground, hemIn, horizon, noise, smooth, stones } from "../parts/ground";
import { item, signboard } from "../parts/inside";
import { lit } from "../parts/moods";
import { Plan } from "../parts/plan";
import { lattice, pylon, silo, tank } from "../parts/steel";
import { boxTruck, bus, car, dumpTruck, excavator, fishingBoat, skiff, van } from "../parts/vehicles";
import { landing, rail, stairs, takeoff, wallLamp } from "../parts/ways";
import { barriers, crates, fence, lampPost, pallet } from "../parts/yard";
import { container, shade } from "../steelwork";
import { instead, luck, pare, seen } from "../parts/hand";
import { limb } from "../parts/mesh";
import { cup, duck, mug } from "../parts/odds";
import { shy } from "../parts/used";
import { mark, strip, weatherHouse } from "../parts/wear";
import { bay, bury, chevrons, CREAM, danger, DIRT, hook, kerb, LIME, line, locker, lump as slabOn, main, patch, plate, riser, seep, SLIME, slots, staff, winch, words } from "./spillway/detail";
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
  pare(k, () => k.slab(GREY.surf, -6, 3.4, -2, SILL, 0, FLANK, { bevel: 0, tint: GREY.tint, draw: { max: [0, 0, 0.035] } }), (_x, _y, z) => z < -0.99); s(3.4, 7.14, -2, BERM, 0, FLANK); s(-6, 2, SILL, CREST, WEIR + 0.2, FLANK); prism(k, GREY, "z", 0, WEIR, [[-8.6, SHORE - 0.1], [-6, SILL], [-6, SHORE - 1.5], [-8.6, SHORE - 1.5]]);
  k.wall(PALE.surf, "z", 6.67, 0, FLANK, BERM, 13.6, 0.94, [{ at: 15.4, w: 1.7, h: 2.35 }], { tint: PALE.tint });
  // the rest of it
  s(-6, 3, -2, CREST, FLANK, 58); s(3, 7.5, -2, BERM, FLANK, 56.6); s(7.5, 8, -2, 4, 27, 44, DARK);
  for (const z of [25, 39, 47, 54.6]) wallLamp({ k, side: "x-", at: -6 }, z, SHORE + 2.9, 60, 0xffe0c0); for (const z of [10.8]) k.lamp([-8.6, SHORE + 2.4, z], 0xffe8d0, 26, 9);
  // the joints between pours
  for (let z = FLANK + 7.4; z < 58; z += 7.4) { k.slab("concrete", 3, 3.03, BERM, CREST, z - 0.05, z + 0.05, { solid: false, bevel: 0, tint: 0x8a867e }); k.slab("concrete", 7.5, 7.53, 0, BERM, z - 0.05, z + 0.05, { solid: false, bevel: 0, tint: 0x8a867e }); k.rand(); }
  for (let y = BERM + 2.7; y < CREST; y += 2.7) k.slab("concrete", 3, 3.025, y, y + 0.05, FLANK, 58, { solid: false, bevel: 0, tint: 0x9a968c });
  // buttresses on the walk half way up break its line
  for (const z of [33.5, 45]) { prism(k, GREY, "z", z - 0.7, z + 0.7, [[3, BERM], [5.1, BERM], [3, BERM + 6]]); }
  for (const [a, b] of [[27.4, 41.8], [44.8, 54]] as const) rail(k, [7.42, BERM, a], [7.42, BERM, b], "iron");
  locker(k, 6.7, BERM, 37.6, 0.9, 1.2, 1.7, 0x4f7a72, "x-", "SUMP 2"); locker(k, 6.7, BERM, 50.4, 0.9, 1.2, 1.7, 0x4f7a72, "x-", "SUMP 3"); main(k, 3.35, BERM + 2.6, 22, 55, 0.16, 0x4f7a72, 0.35, [33.5, 45]);
  for (const z of [29, 40.4, 52]) wallLamp({ k, side: "x+", at: 3 }, z, BERM + 3, 18);
  // down from it to the yard
  stairs(k, 8.75, 0, 27.6, "z+", 1.5, BERM, { m: GREY, rails: [-1], rail: "iron" }); landing(k, 7.4, 9.5, BERM, 27.6 + BERM * 1.42, 45.2, { rails: ["x1", "z1"] }); seen(k, aged);
}
/** Ninety years of weather on the dam: what seeps out of the joints, runs off the top and creeps up from the bottom. */
function aged(g: Kit) {
  const l = luck([3, BERM, 40], 340), f = (side: Face["side"], at: number): Face => ({ k: g, side, at });
  for (const [a, b] of [[FLANK + 0.1, 32.8], [34.2, 44.3], [45.7, 57.9]] as const) seep(f("x+", 3), a, b, BERM, CREST, { every: 2.6 }); seep(f("x+", 7.5), 27.4, 56.5, 0, BERM, { every: 3.4, lime: 0.6, keep: [[27, 43.4]] }); for (let i = 0; i < 5; i++) mark(f("x+", 7.5), l.pick(["streakA", "streakC"] as const), 45 + i * 2.3, BERM - 1.2, { wide: 1.2, tint: LIME, strength: 0.6 });
  // how high the lake has been, and when
  seep(f("x-", -6), FLANK, 57.9, SHORE - 0.1, CREST, { every: 3.2, foot: 0, tides: [[SHORE - 0.2, 2.9, 0xd8d0bc, 0.34], [SHORE - 0.2, 1.9, 0x6a6452, 0.42], [SHORE - 0.2, 1.0, SLIME, 0.5]] }); for (const [z, y, t] of [[23.4, 2.75, "MAY 1937"], [23.4, 1.75, "JULY 1952"], [23.4, 0.92, "LAST YEAR"]] as const) { patch(f("x-", -6), "limewash", z, SHORE + y, 1.5, 0.03, 0xf0ece0, 0.007); words(f("x-", -6), t, z, SHORE + y + 0.12, 0.13, 0xf0ece0, 0.008, l); }
  for (const z of [33.5, 45]) { strip(f("z+", z + 0.7), "grime", 3, 5.05, BERM, 0.5, { tint: SLIME, strength: 0.7 }); strip(f("z-", z - 0.7), "grime", 3, 5.05, BERM, 0.5, { tint: SLIME, strength: 0.7 }); }
  // ways off the walk
  plate(f("x+", 3), ["VALVES", "RIVER", "TEA"], 26.4, BERM + 1.75, 0.13, { tint: 0x2f4a52, ink: 0xf0ece0 }); plate(f("x+", 3), ["NO ENTRY", "UNLESS IN A HURRY"], 47.4, BERM + 1.7, 0.09); for (const z of [30.5, 42, 53.6]) words(f("x+", 3), `BLOCK ${Math.round((z - 20) / 7.4)}`, z, BERM + 1.62, 0.16, 0x6a665c, 0.006, l);
  // somebody read the big sign the other way
  const rod: V3[] = [[1.75, CREST + 0.02, 30.1], [2.56, CREST + 1.07, 30.35], [3.5, CREST + 2.1, 30.65], [4.6, CREST + 2.8, 30.95]]; limb(g, "wood", rod, (t) => 0.018 - 0.014 * t, 6, { solid: false, soup: false, tint: 0xa87a48 }); pole(g, paint("rubber", 0xc8ccd0), rod[3]!, [4.6, BERM + 4.2, 30.95], 0.004, false, 3); g.box("paint", 4.6, BERM + 4.0, 30.95, 0.07, 0.2, 0.07, { solid: false, bevel: 0.02, tint: 0xc83a2a }); mug(g, [2.75, CREST + 1.035, 31.5], l); duck(g, [2.8, CREST + 1.035, 31.9], 1.2, 2);
}
/** The spillway: eight great steps under five gates, with a stair for people down each side. */
function chute(k: Kit) {
  const m = paint("concrete", 0xe4ded2), wet = paint("concrete", 0xb0b2a8);
  for (let i = 0; i < 7; i++) { const x0 = 2 + TREAD * i, x1 = x0 + TREAD, top = SILL - FALL * i, low = x1 < 7.2 ? 13.6 : x1 < 9.8 ? 13.4 : 8.2; k.slab(m.surf, x0, x1 + 0.02, low, top, 0, WEIR, { bevel: 0, tint: i % 2 ? m.tint : 0xdcd6ca, draw: i ? undefined : { max: [0, 0.008, 0] } }); k.slab("limewash", x1 - 0.12, x1 + 0.05, top - 0.12, top + 0.012, 0, WEIR, { bevel: 0, tint: 0xc4beb0, solid: false });
    // the wet: a skin over each step where a gate leaks
    for (const [a, b] of [[0, 2.6], [12.4, 16.2]] as const) { k.slab("river", x0 + 0.05, x1 + 0.04, top + 0.014, top + 0.03, a, b, { solid: false, bevel: 0, tint: 0xe0f0f0 }); falls(k, [x1 + 0.06, top + 0.036, mid(a, b)], b - a, FALL, { yaw: Math.PI / 2, lip: TREAD, speed: 0.7, flow: 0.45 }); } }
  // footholds up the edge, for anyone with short legs
  for (let i = 0; i < 7; i++) for (let j = 1; j < 4; j++) { const x = 2 + TREAD * (i + 1), y = SILL - FALL * i; k.slab("concrete", x + (j - 1) * 0.46, x + j * 0.46 + 0.02, y - FALL, y - (FALL * j) / 4, 16.7, WEIR, { bevel: 0.015, tint: 0xc4beb0 }); }
  for (const [i, z] of BAFFLES) { const x = 2 + TREAD * i, y = SILL - FALL * i; k.slab("concrete", x + 0.2, x + 1.45, y, y + 1.15, z - 0.45, z + 0.45, { bevel: 0.05, tint: 0xc8c2b4 }); seen(k, (g) => { const l = luck([x, y, z], 341); for (const [side, at, a, b] of [["x+", x + 1.45, z - 0.4, z + 0.4], ["x-", x + 0.2, z - 0.4, z + 0.4], ["z+", z + 0.45, x + 0.25, x + 1.4], ["z-", z - 0.45, x + 0.25, x + 1.4]] as const) { const f: Face = { k: g, side, at }; strip(f, "grime", a, b, y, l(0.5, 0.7), { tint: SLIME, strength: 0.9, slide: l() }); strip(f, "runoff", a, b, y + 0.68, 0.44, { tint: DIRT, strength: 0.7, slide: l() }); } }); }
  // the risers: green at the foot, white where it seeps. The number of each bay is over its gate
  seen(k, (g) => { for (let i = 0; i < 7; i++) { const x = 2 + TREAD * (i + 1), y = SILL - FALL * i; seep({ k: g, side: "x+", at: x + 0.021 }, 2.8, 12.2, y - FALL, y - 0.13, { every: 3.1, top: 0.6, foot: 0.9, salt: i }); } for (const [z, no] of [[1.6, 3], [7.2, 4], [14.4, 5]] as const) { const f: Face = { k: g, side: "x+", at: 2 }; words(f, String(plan.side > 0 || no === 3 ? no : 6 - no), z, 21.62, 0.46, 0x4a5652); } strip({ k: g, side: "x+", at: 2 }, "runoff", 0.1, WEIR, 21.25, 0.75, { tint: DIRT, strength: 0.8 });
    for (const [side, at] of [["z-", WEIR], ["z+", WEIR + 0.3], ["z-", 20.9], ["z+", FLANK]] as const) for (let i = 0; i < 6; i++) { const x = 4.4 + i * 2.7, top = CREST + 0.9 - (13 / 18.5) * (x + 0.6 - 2); mark({ k: g, side, at }, i % 2 ? "streakA" : "streakB", x, top - 1.05 * 0.62 - 0.1, { wide: 0.65, tint: i % 3 ? DIRT : LIME, strength: 0.6 }); } });
  k.slab(m.surf, 20, 23, 8.2, LIP, 0, WEIR, { bevel: 0, tint: m.tint }); k.slab(m.surf, 20.5, 23, 8.2, LIP, WEIR, 26.4, { bevel: 0, tint: m.tint }); for (const [a, b] of [[0, 2.6], [12.4, 16.2]] as const) k.slab("river", 20, 23.02, LIP + 0.014, LIP + 0.03, a, b, { solid: false, bevel: 0, tint: 0xe0f0f0 });
  k.slab(DARK.surf, 20.2, 22.9, 7.6, 8.2, 0, 26.4, { bevel: 0, tint: DARK.tint });
  // walls either side of the stair, stepped round the gallery that runs under it
  const wall = (z0: number, z1: number, up: number, p = m) => { const y = (x: number) => CREST + up - (13 / 18.5) * (x - 2), cut = 2 + ((CREST + up - 13.6) * 18.5) / 13; prism(k, p, "z", z0, z1, [[2, 13.6], [2, y(2)], [cut, 13.6]]); prism(k, p, "z", z0, z1, [[7.14, 8.2], [7.14, 13.6], [cut, 13.6], [20.5, y(20.5)], [20.5, 8.2]]); };
  wall(WEIR, WEIR + 0.3, 0.9); wall(20.9, FLANK, 0.95); pare(k, () => stairs(k, 20.5, LIP, mid(WEIR + 0.3, 20.9), "x-", 2.6, CREST - LIP, { kind: "open", run: 18.5, m: GREY }), (x, y, z) => x < -0.96 || y < -0.96 || Math.abs(z) > 0.96); k.slab(m.surf, 3.4, 7.14, 13.6, 13.9, WEIR, FLANK, { bevel: 0, tint: m.tint });
  k.slab(wet.surf, 23, 23.03, 8.2, 8.9, 0, WEIR, { solid: false, bevel: 0, tint: wet.tint });
  // the terrace over the end of the hall, and steps from it to the walk
  k.slab(m.surf, 7.14, 20.5, 8.2, LIP, FLANK, 26.4, { bevel: 0, tint: m.tint }); stairs(k, 10.34, LIP, 23.4, "x-", 2.8, BERM - LIP, { m: GREY }); rail(k, [10.6, LIP, 26.3], [22.9, LIP, 26.3], "iron"); for (const [a, b] of [[4, 7.4], [10.8, 13], [19, 25.8]] as const) kerb(k, [22.7, a], [22.7, b], LIP, 0.95, 0xd8d2c8, 0.35); kerb(k, [14.4, 23.4], [16.4, 23.4], LIP, 0.95, 0xd8d2c8);
}
/** The hall behind the waterfall. */
function hall(k: Kit) {
  const wall = paint("whiteTile", 0xe8ece0), trim = paint("enamel", 0x3f6f68); k.slab("floorTile", 7.14, 20.3, -0.5, 0, 0, 26, { bevel: 0, tint: 0xd8c8b0 }); k.slab("concrete", 20.3, 24, -1.2, 0, 0, 27, { bevel: 0, tint: 0xb8b2a6 }); k.slab("concrete", 7.5, 24, -0.6, 0, 26, 27.2, { bevel: 0, tint: 0xb8b2a6 });
  skin(k, GREY, "z", 20.3, 0, 26, 0, 8.2, 0.6, [{ at: 6.4, w: 3.2, lo: 0, hi: 4.4 }, { at: 15.4, w: 3.2, lo: 0, hi: 4.4 }, { at: 22, w: 1.6, lo: 1, hi: 2.4 }, { at: 0, w: 5, lo: 1, hi: 5.6 }, { at: 11, w: 2.6, lo: 1.2, hi: 7 }]);
  for (const [z, w, y, h] of [[11, 2.6, 1.2, 5.8]] as const) { k.box("pane", 20.3, y, z, 0.05, h, w, { solid: true, bevel: 0 }); for (let i = 0; i <= 4; i++) k.box("enamel", 20.3, y, z - w / 2 + (i * w) / 4, 0.1, h, 0.06, { solid: false, bevel: 0, tint: trim.tint }); for (let i = 1; i < 6; i++) k.box("enamel", 20.3, y + (h * i) / 6, z, 0.08, 0.05, w, { solid: false, bevel: 0, tint: trim.tint }); }
  skin(k, GREY, "x", 26, 7.14, 20.6, 0, 8.2, 0.5, [{ at: 15, w: 4, lo: 0, hi: 4.6 }]); k.box("shutter", 15, 3.9, 26.3, 4.2, 0.7, 0.24, { solid: false, tint: plan.by(OWN, THEIRS), bevel: 0.02 }); wallLamp({ k, side: "z+", at: 26.25 }, 11.4, 3.2);
  // tiled to the shoulder, green above
  k.slab(wall.surf, 7.14, 7.18, 0, 2.2, 0, 26, { solid: false, bevel: 0, tint: wall.tint }); for (const [a, b] of [[0, 4.8], [8, 13.8], [17, 26]] as const) k.slab(wall.surf, 19.96, 20, 0, 1, a, b, { solid: false, bevel: 0, tint: wall.tint }); k.slab(wall.surf, 7.5, 7.54, 0, 2.2, FLANK, 26, { solid: false, bevel: 0, tint: wall.tint }); for (const z of [2.95, 9.3, 12.7, 18.6, 24.4]) { k.box("concrete", 19.7, 0, z, 0.6, 7.4, 0.7, { tint: 0xd0c8ba, bevel: 0.03 }); k.box("concrete", 9.9, 0, z, 0.5, 8.2, 0.5, { tint: 0xd0c8ba, bevel: 0.03 }); beam(k, paint("concrete", 0xc8c0b4), [9.7, 8.2, z], [20, 8.2, z], 0.5, 0.6, true); }
  // the crane that lifts the lids
  for (const x of [10.35, 19.35]) k.slab("enamel", x - 0.12, x + 0.12, 7.1, 7.4, 0, 26, { bevel: 0, tint: 0xd8a030 }); k.slab("enamel", 10.2, 19.5, 6.5, 7.1, 18.9, 19.5, { tint: 0xd8a030, bevel: 0.02 }); k.box("enamel", 14, 6.2, 19.2, 1.4, 0.4, 1.1, { tint: 0x3a4046, bevel: 0.03, solid: false }); pole(k, paint("rubber"), [14, 6.2, 19.2], [14, 4.4, 19.2], 0.03);
  generator(k, 15, 0, 14.2, plan.by(OWN, THEIRS), plan.by(1, 3)); hook(k, 14, 19.2); seen(k, fitted);
  // gallery along the back of the hall, and the stair from there into the dam
  // the panels up the first stair: bots can't see a handrail, and tried to step off through it
  const Y = 4.2; landing(k, 7.18, 11, Y, 0, 16.2, { legs: 0 }); for (const [a, b] of [[0, 14.6]] as const) rail(k, [10.96, Y, a], [10.96, Y, b], "iron", trim.tint); rail(k, [7.2, Y, 16.16], [9.6, Y, 16.16], "iron", trim.tint); stairs(k, 10.3, 0, 22.1, "z-", 1.3, Y, { kind: "iron", rails: [1, -1] }); for (const e of [-0.63, 0.63]) { const panel = (g: Kit, x: number) => prism(g, paint("enamel", IRON), "x", x - 0.02, x + 0.02, [[22.1, 0.001], [22.1, 0.55], [22.1 - Y * 1.42, Y + 0.55], [22.1 - Y * 1.42, Y - 0.2]]); instead(k, () => panel(k, 10.3 + e), (g) => panel(g, 10.3 + e + Math.sign(e) * 0.014)); } stairs(k, 7.95, Y, 4.6, "z+", 1.4, BERM - Y, { kind: "iron", rails: [-1] }); landing(k, 7.14, 9.7, BERM, 14.2, 16.8, { rails: ["x1", "z1"] }); k.slab("concrete", 7.14, 9.7, 13.2, 13.4, 0, WEIR, { bevel: 0, tint: 0xc8c0b4 });
  // switchgear, benches, and what the fitters left out
  for (let i = 0; i < 3; i++) { const z = 0.6 + i * 1.05; k.box("shipPaint", 8.0, Y, z, 0.7, 2, 0.95, { tint: 0x7f948a, bevel: 0.03 }); bay(k, 8.0, Y, z, 0.7, 2, 0.95, plan.by(5, 11) + i, 8.2); } for (let i = 0; i < 4; i++) { const z = 8.6 + i * 1.15; k.box("shipPaint", 7.7, 0, z, 0.8, 2.1, 1.05, { tint: 0x7f948a, bevel: 0.03 }); bay(k, 7.7, 0, z, 0.8, 2.1, 1.05, plan.by(1, 12) + i, Y - 0.2); }
  item(k, "machine", 17.6, 0, 25.6, Math.PI); item(k, "toolcart", 11.4, 0, 25.6, Math.PI); item(k, "lockers", 7.55, 0, 24, Math.PI / 2); crates(k, [18.2, 0, 21.2], 0.3, 4); kerb(k, [11.6, 8.4], [14.4, 8.4], 0, 0.95, 0xd8d2c8, 0.4, true); k.prop("tool_cart", 12.2, 0, 19.2, 0.5); k.prop("portable_generator", 18.6, 0, 9.6, 0); k.prop("hand_truck", 11.2, 0, 24, 2);
  for (const z of [5, 12, 21.5]) { k.cyl("enamel", 15, 7.6, z, 0.46, 0.14, 0.3, 14, { solid: false, tint: trim.tint }); k.cyl("lampCool", 15, 7.56, z, 0.2, 0.2, 0.05, 10, { solid: false }); k.lamp([15, 6.2, z], 0xf0f0e0, 80, 15); } k.lamp([8.6, 11.6, 9], 0xffd8a0, 26, 10);
  // the gallery through the dam: wet, lit, and long
  k.slab("river", 4.5, 5.1, BERM + 0.004, BERM + 0.02, 1, FLANK, { solid: false, bevel: 0 }); main(k, 3.6, BERM + 1.9, 0, FLANK, 0.12, 0x4f7a72, 0.2, [6, 12.4]); seen(k, bore); for (const z of [4, 10.6, 18]) { k.cyl("enamel", 4.8, 13.42, z, 0.1, 0.1, 0.18, 8, { solid: false, tint: IRON }); k.cyl("lampWarm", 4.8, 13.3, z, 0.08, 0.1, 0.12, 8, { solid: false }); k.lamp([4.8, 12.5, z], 0xffd098, 20, 9); } for (const z of [6, 12.4]) for (const x of [3.44, 6.16]) k.box("limewash", x, BERM, z, 0.14, 2.6, 0.5, { solid: false, bevel: 0.02, tint: 0xc8c0b0 }); locker(k, 5.75, BERM, 9, 0.8, 1.1, 1.4, 0x4f7a72, "x-", "SUMP 1");
}
/** What's on the walls and floor of the hall. */
function fitted(g: Kit) {
  const l = luck([14, 0, 12], 342), back: Face = { k: g, side: "x+", at: 7.18 }, front: Face = { k: g, side: "x-", at: 19.96 }, end: Face = { k: g, side: "z-", at: 25.75 }, green = 0x3f6f68, wall = (side: Face["side"], at: number): Face => ({ k: g, side, at });
  // a course of green along the top of the tiles, and green paint as high as a brush would go
  slabOn(back, "paint", FLANK / 2, 2.2, FLANK, 0.09, 0.02, green, -0.02, 0.005); slabOn(wall("x+", 7.54), "paint", 23.6, 2.2, 4.8, 0.09, 0.02, green, -0.02, 0.005); for (const [a, b] of [[0, 4.8], [8, 13.8], [17, 26]] as const) { slabOn(front, "paint", mid(a, b), 1, b - a, 0.08, 0.05, green, -0.04, 0.005); strip(front, "grime", a, b, 0, 0.5, { tint: DIRT, strength: 0.7, slide: l() }); }
  strip(wall("x+", 7.14), "coat", 0, FLANK, 2.28, 1.1, { tint: 0x587a70, strength: 0.85 }); strip(wall("x+", 7.5), "coat", FLANK, 26, 2.28, 1.1, { tint: 0x587a70, strength: 0.85 }); strip(end, "coat", 7.6, 13, 0, 2.6, { tint: 0x587a70, strength: 0.8 }); strip(end, "coat", 17, 20, 0, 2.6, { tint: 0x587a70, strength: 0.8, slide: 0.3 }); strip(back, "grime", 0, FLANK, 0, 0.55, { tint: DIRT, strength: 0.75 });
  seep(wall("x+", 7.14), 0, FLANK, 4.4, 8.2, { every: 2.4, foot: 0, lime: 0.7 }); seep(wall("x-", 20), 17.2, 25.9, 1.1, 8.2, { every: 2.6, foot: 0, keep: [[21, 23]] }); seep(wall("x-", 20), 0, 4.7, 5.7, 8.2, { every: 3, foot: 0 }); seep(end, 7.7, 12.9, 0, 8.2, { every: 2.4, foot: 0 }); seep(end, 17.1, 20, 0, 8.2, { every: 2.4, foot: 0 });
  // cable tray under the gallery, sagging a little between its hangers
  for (let i = 0; i < 5; i++) { const a = (i * FLANK) / 5, b = ((i + 1) * FLANK) / 5; for (let q = 0; q < 4; q++) { const m: V3 = [7.3 + q * 0.07, 3.5 - l(0.01, 0.05), mid(a, b)]; for (const [p, r] of [[[7.3 + q * 0.07, 3.52, a], m], [m, [7.3 + q * 0.07, 3.52, b]]] as [V3, V3][]) pole(g, paint("rubber", [0x3a3c40, 0x4a4c50, 0x7a3428, 0x3a3c40][q]!), p, r, 0.024, false, 6); } g.box("enamel", 7.4, 3.42, a + 0.06, 0.5, 0.04, 0.05, { solid: false, bevel: 0, tint: IRON }); g.box("enamel", 7.63, 3.44, a + 0.06, 0.03, 0.56, 0.03, { solid: false, bevel: 0, tint: IRON }); }
  slabOn(back, "enamel", FLANK / 2, 3.42, FLANK, 0.09, 0.02, 0x8a8e8a, 0.44); slabOn(back, "enamel", FLANK / 2, 3.42, FLANK, 0.012, 0.44, 0x8a8e8a, 0);
  // things to read
  plate(back, ["DAYS SINCE", "ANYBODY FELL IN"], 6.2, 1.86, 0.12, { tint: 0xf0ece0 }); patch(back, "paint", 6.2, 1.12, 0.62, 0.4, 0x24282a, 0.006); words(back, "0", 6.2, 1.32, 0.3, 0xf0ece0, 0.01, l); plate(wall("x-", 20), ["LOUD", "BRING EARS"], 18.0, 1.75, 0.13, { tint: 0x2f5f9c, ink: 0xf0ece0 }); plate(end, ["TURBINE HALL", "WIPE YOUR FEET"], 11.6, 2.05, 0.12, { tint: green, ink: 0xf0ece0 }); plate(end, ["FORKLIFT", "HAS NO BRAKES"], 18.4, 2.2, 0.1, { tint: 0xe8b428 });
  // a way to walk, painted once and walked on since, and rings nobody should stand in
  const Y = 0xe0b040; for (const x of [11.35, 18.95]) { line(g, [x, 2.4], [x, 8], 0, 0.1, Y, l); line(g, [x, 9], [x, 20.5], 0, 0.1, Y, l); } for (const z of [10.4, 18.1]) line(g, [11.4, z], [18.9, z], 0, 0.1, Y, l); line(g, [13.1, 25.6], [16.9, 25.6], 0, 0.14, Y, l); line(g, [13.1, 23.6], [16.9, 23.6], 0, 0.14, Y, l); for (let i = 0; i < 6; i++) line(g, [13.2 + i * 0.64, 25.5], [13.7 + i * 0.64, 23.7], 0, 0.1, Y, l);
  // the edges of each way in are where trolleys hit
  for (const [z, s] of [[4.8, "z+"], [8, "z-"], [13.8, "z+"], [17, "z-"]] as const) { const f = wall(s, z); chevrons(f, 20.02, 20.58, 0.15, 0.28, l, 0.006); chevrons(f, 20.02, 20.58, 0.75, 0.28, l, 0.006); strip(f, "grime", 20.02, 20.58, 0, 0.5, { tint: DIRT, strength: 0.7 }); } for (const [x, s] of [[13, "x+"], [17, "x-"]] as const) for (const y of [0.15, 0.75, 1.35]) chevrons(wall(s, x), 25.77, 26.23, y, 0.28, l, 0.006);
  for (const z of [2.95, 9.3, 12.7, 18.6, 24.4]) { strip(wall("x-", 19.4), "grime", z - 0.33, z + 0.33, 0, 0.6, { tint: DIRT, strength: 0.8, slide: l() }); strip(wall("x-", 19.4), "coat", z - 0.33, z + 0.33, 0, 1.9, { tint: 0x587a70, strength: 0.8, slide: l() }); for (const [s, a] of [["z+", 0.35], ["z-", -0.35]] as const) strip(wall(s, z + a), "coat", 19.42, 19.95, 0, 1.9, { tint: 0x587a70, strength: 0.8, slide: l() }); words(wall("x-", 19.4), `C${Math.round(z / 5) + 1}`, z, 2.2, 0.2, 0xe4dcc8, 0.007, l); }
  // the front, seen from the river
  const out = wall("x+", 20.6); for (const [a, b] of [[2.6, 4.7], [8.1, 9.6], [12.4, 13.7], [17.1, 25.9]] as const) seep(out, a, b, 0, 8.1, { every: 2.4, keep: a > 17 ? [[21, 23]] : [] }); strip(out, "coat", 17.05, 26, 0, 1.1, { tint: 0x6a6452, strength: 0.4 }); mark(out, "streakB", 22, 0.42, { wide: 0.9, tint: DIRT, strength: 0.7 }); patch(out, "limewash", 22, 0.92, 1.8, 0.08, 0xb8b2a4, 0.03); plate(out, ["TURBINES", "THIS WAY"], 18.4, 2.1, 0.16, { tint: 0x2f4a52, ink: 0xf0ece0 }); seep(wall("z+", 26.25), 7.6, 12.9, 0, 8.1, { every: 2.4 }); seep(wall("z+", 26.25), 17.1, 20.5, 0, 8.1, { every: 2.4 }); plate(wall("z+", 26.25), ["HALL", "SHUT BY 5"], 18.6, 2.1, 0.16, { tint: 0x2f4a52, ink: 0xf0ece0 });
}
/** The gallery: a gutter with a grating here and there, cables, and what comes through the concrete. */
function bore(g: Kit) {
  const l = luck([4.8, BERM, 10], 343), w = (side: Face["side"], at: number): Face => ({ k: g, side, at });
  for (const x of [4.46, 5.14]) g.slab("concrete", x - 0.06, x + 0.06, BERM - 0.01, BERM + 0.028, 1, FLANK, { solid: false, bevel: 0.01, tint: 0x8a857a }); for (const z of [3.2, 8.4, 14.8, 19.6]) { for (const x of [4.52, 5.08]) g.slab("enamel", x - 0.02, x + 0.02, BERM, BERM + 0.036, z - 0.6, z + 0.6, { solid: false, bevel: 0, tint: 0x3a3e40 }); pare(g, () => { for (let i = 0; i < 15; i++) g.slab("enamel", 4.5, 5.1, BERM + 0.022, BERM + 0.034, z - 0.58 + i * 0.081, z - 0.556 + i * 0.081, { solid: false, bevel: 0, tint: 0x4a4e4e }); }, (x, y) => Math.abs(x) > 0.96 || y < -0.96); }
  seep(w("x+", 3.4), 0.1, FLANK, BERM, 13.6, { every: 1.9, lime: 0.7, top: 0.5, foot: 1 }); seep(w("x-", 6.2), 0.1, 14.5, BERM, 13.6, { every: 1.9, lime: 0.7, top: 0.5, foot: 1 }); seep(w("x-", 6.2), 16.3, FLANK, BERM, 13.6, { every: 2, lime: 0.7, top: 0.5, foot: 1 });
  for (let q = 0; q < 3; q++) for (let i = 0; i < 7; i++) { const a = (i * FLANK) / 7, b = ((i + 1) * FLANK) / 7, x = 6.13 - (q % 2) * 0.05, y = 13.42 + q * 0.055, m: V3 = [x, y - l(0.02, 0.06), mid(a, b)]; for (const [p, r] of [[[x, y, a], m], [m, [x, y, b]]] as [V3, V3][]) pole(g, paint("rubber", [0x3a3c40, 0x7a3428, 0x4a4c50][q]!), p, r, 0.018, false, 5); } for (let i = 1; i < 7; i++) slabOn(w("x-", 6.2), "enamel", (i * FLANK) / 7, 13.38, 0.05, 0.2, 0.12, IRON);
  for (const [z, t] of [[19.4, "20 M"], [10.4, "10 M"]] as const) words(w("x-", 6.2), t, z, BERM + 1.7, 0.2, 0xc83a2a, 0.007, l); plate(w("x+", 3.4), ["THIS WALL IS", "ALL THAT STOPS", "THE LAKE"], 16.6, BERM + 1.2, 0.09); plate(w("x-", 6.2), ["DAMP IS NORMAL", "WET IS NOT"], 4.4, BERM + 1.55, 0.09, { tint: 0x2f5f9c, ink: 0xf0ece0 }); danger(w("x-", 6.2), 11.2, BERM + 1.5, 0.26);
}

// ---------------------------------------------------------------- the road along the top
function crest(k: Kit) {
  k.slab(GREY.surf, -6, 2, 21.2, CREST, 0, WEIR + 0.2, { bevel: 0, tint: GREY.tint }); k.slab("asphalt", -4.4, 1.2, CREST - 0.02, CREST + 0.02, 0, 60, { solid: false, bevel: 0, tint: 0xb8b4ac }); for (let z = 1.5; z < 58; z += 4.5) k.slab("limewash", -1.7, -1.55, CREST, CREST + 0.026, z, z + 2, { solid: false, bevel: 0, tint: 0xe0dccc });
  for (const z of [3.6, 10.8]) pier(k, z, SILL, 21.2); if (plan.side > 0) gate(k, 0, 0); else unseen(k, () => gate(k, 0, 0)); gate(k, 14.4, 0); gate(k, 7.2, 2.75);
  // parapets, open where there's a way down
  const wall = (x: number, a: number, b: number) => { k.slab(PALE.surf, x - 0.18, x + 0.18, CREST, CREST + 0.95, a, b, { bevel: 0, tint: PALE.tint }); k.slab("limewash", x - 0.24, x + 0.24, CREST + 0.95, CREST + 1.03, a, b, { bevel: 0, tint: 0xc4beb0 }); };
  wall(-5.8, 4.7, 31.9); wall(-5.8, 35.2, 58); wall(1.8, 0, 6); wall(1.8, 8.6, WEIR + 0.2); wall(2.8, FLANK - 0.3, 58); k.slab(PALE.surf, 1.62, 2.98, CREST, CREST + 0.95, 20.9, FLANK, { bevel: 0, tint: PALE.tint, draw: { min: [0, 0, -0.035] } }); takeoff(k, [1.9, 6.2], [1.9, 8.4], CREST);
  seen(k, (g) => {
    const l = luck([0, CREST, 30], 344); for (const [x, a, b] of [[-5.8, 4.7, 31.9], [-5.8, 35.2, 58], [1.8, 0, 6], [1.8, 8.6, WEIR + 0.2], [2.8, FLANK - 0.3, 58]] as const) for (const side of ["x+", "x-"] as const) {
      const f: Face = { k: g, side, at: x + (side === "x+" ? 0.18 : -0.18) }, road = (x < 0) === (side === "x+"); strip(f, "runoff", a, b, CREST + 0.45, 0.5, { tint: DIRT, strength: 0.75, slide: l() }); strip(f, "grime", a, b, CREST, 0.42, { tint: road ? DIRT : SLIME, strength: 0.75, slide: l() });
      // cast in lengths, with a hole at the foot of each to let the road drain
      const n = Math.max(1, Math.round((b - a) / 4.4)); for (let i = 1; i < n; i++) { const z = a + ((b - a) * i) / n; patch(f, "concrete", z, CREST, 0.03, 0.95, 0x4a463e, 0.006); if (road && i % 2) { patch(f, "rubber", z + 1.2, CREST + 0.03, 0.34, 0.1, 0x141516, 0.006); mark(f, "streakA", z + 1.2, CREST + 0.42, { wide: 0.34, tint: DIRT, strength: 0.5 }); } if (l.one(2)) mark(f, "crackB", z + l(-1.6, 1.6), CREST + 0.46, { wide: 0.45, tint: 0x2c2520, strength: 0.8, flip: l.one(2) }); if (!road && l.one(2)) mark(f, "streakC", z + 1.2, CREST + 0.45, { wide: 0.45, tint: LIME, strength: 0.6 }); }
      for (let i = 1; i < n; i++) { const z = a + ((b - a) * i) / n; if (road) g.slab("concrete", x - 0.243, x + 0.243, CREST + 0.94, CREST + 1.032, z - 0.012, z + 0.012, { solid: false, bevel: 0, tint: 0x5a564c }); }
    }
    // steel over the joints in the road, where the tyres go bump
    for (const z of [WEIR + 0.6, 36, 54]) { g.slab("enamel", -4.4, 1.2, CREST, CREST + 0.03, z - 0.09, z + 0.09, { solid: false, bevel: 0.008, tint: 0x5a5e5e }); g.slab("rubber", -4.4, 1.2, CREST, CREST + 0.034, z - 0.012, z + 0.012, { solid: false, bevel: 0, tint: 0x101112 }); }
    for (const x of [-5.3, 1.3]) for (const z of [3.6, 10.8, WEIR]) { g.box("enamel", x, CREST, z, 0.62, 0.035, 0.72, { solid: false, bevel: 0.01, tint: 0x3f625c }); for (const a of [-0.25, 0.25]) for (const b of [-0.3, 0.3]) g.cyl("zinc", x + a, CREST + 0.03, z + b, 0.026, 0.022, 0.035, 6, { solid: false, tint: 0x9a9e9c }); const s = x < 0 ? "x+" : "x-", f: Face = { k: g, side: s, at: x + (x < 0 ? 0.2 : -0.2) }; chevrons(f, z - 0.24, z + 0.24, CREST + 0.6, 0.22, l); chevrons(f, z - 0.24, z + 0.24, CREST + 1.0, 0.22, l); strip(f, "grime", z - 0.24, z + 0.24, CREST + 0.04, 0.5, { tint: 0x5a3018, strength: 0.8, slide: l() }); }
  });
  // down the wet side to the shore
  landing(k, -7.9, -5.6, CREST, 32, 35.1, { rails: ["x0", "z1"], draw: { max: [-0.4, 0, 0] } }); stairs(k, -7.05, SHORE - 0.1, 32 - (CREST - SHORE + 0.1) * 1.42, "z+", 1.6, CREST - SHORE + 0.1, { kind: "iron", rails: [1, -1] });
  // the hoists that lift the gates, on a walk seven metres over the road
  for (const z of [3.6, 10.8, WEIR]) { for (const x of [-5.3, 1.3]) k.box("enamel", x, CREST, z, 0.4, HOIST - CREST - 0.1, 0.5, { tint: 0x4f7a72, bevel: 0.02 }); beam(k, paint("enamel", 0x4f7a72), [-5.5, HOIST - 0.15, z], [1.5, HOIST - 0.15, z], 0.36, 0.6, true); beam(k, paint("enamel", 0x4f7a72), [1.3, HOIST - 2, z], [-0.4, HOIST - 0.6, z], 0.18); beam(k, paint("enamel", 0x4f7a72), [-5.3, HOIST - 2, z], [-3.6, HOIST - 0.6, z], 0.18); }
  instead(k, () => landing(k, -5.7, -2.3, HOIST, 3.2, 20.2), (g) => landing(g, -5.7, -2.3, HOIST, 5, 20.2)); for (const [a, b] of [[5, 8.4], [10, 20.2]] as const) rail(k, [-2.34, HOIST, a], [-2.34, HOIST, b], "iron"); rail(k, [-5.66, HOIST, 5], [-5.66, HOIST, 20.2], "iron"); takeoff(k, [-2.36, 8.5], [-2.36, 9.9], HOIST); for (const z of [7.2, 14.4]) { winch(k, -3.9, HOIST, z, z < 10 ? plan.by(4, 2) : plan.by(5, 1)); seen(k, (g) => { for (const e of [-0.5, 0.5]) pole(g, paint("rubber", 0x6a6a66), [-3.4 + e, HOIST, z], [-3.4 + e, 21, z], 0.022, false, 6); slots(g, [-3.9, -2.9], CREST + 0.022, z); }); }
  stairs(k, -4.95, CREST, 20.1 + 9.94, "z-", 1.4, HOIST - CREST, { kind: "iron", rails: [1, -1] }); rail(k, [-4.2, HOIST, 20.16], [-2.3, HOIST, 20.16], "iron");
  // a road closed for works, and the traffic that came anyway
  barriers(k, { y: () => CREST }, [[-0.4, 5.4], [1.6, 5.4]]); barriers(k, { y: () => CREST }, [[-4.8, 12.6], [-1.2, 12.6]], "striped"); car(k, [-2.9, CREST, 24.6], 0.12, { kind: "estate", tint: plan.by(0xb43a32, 0x4a6a8a) }); van(k, [0.9, CREST, 34.6], Math.PI + 0.04, { tint: plan.by(0xe8dcc0, 0xd0d8d8), worn: 0.4 }); barriers(k, { y: () => CREST }, [[-5, 43], [-1, 43.6]]); car(k, [0.6, CREST, 50.2], Math.PI, { kind: "pickup", tint: plan.by(0x6a7a5a, 0xc8b060), worn: 0.5 }); crates(k, [-4.6, CREST, 39.4], 0.4, 4); k.prop("portable_generator", -4.7, CREST, 16, 0.2); pallet(k, [-0.6, CREST, 16], 0.3, { load: "bricks" });
  for (const [z, on] of [[21.6, true], [37, false], [52.4, true]] as const) lampPost(k, [2.35, CREST, z], -Math.PI / 2, { on, h: 5.4 });
}

// ---------------------------------------------------------------- below
function yard(k: Kit) {
  k.slab("concrete", 9.6, 23, -0.5, 0.02, 27.2, 37, { bevel: 0, tint: 0xb4aea2 }); for (const [x, z] of [[13.2, 32.4], [18.8, 32.4]] as const) transformer(k, x, 0.02, z); lattice(k, 11, 0, 36.4, 8.6, 1, 0.6, { tint: 0x9aa4a8 }); lattice(k, 21, 0, 36.4, 8.6, 1, 0.6, { tint: 0x9aa4a8 }); beam(k, paint("enamel", 0x9aa4a8), [10.6, 8.6, 36.4], [21.4, 8.6, 36.4], 0.3, 0.3); for (const x of [12.4, 13.2, 14, 18, 18.8, 19.6]) k.cable([x, 3.7, 32.4], [x, 8.4, 36.4], 0.3); fence(k, { y: () => 0 }, [[10.4, 28.6], [10.4, 37]], { kind: "wire" });
  fence(k, { y: () => 0 }, [[22.6, 29.6], [22.6, 37]], { kind: "wire" }); kerb(k, [15.4, 28.8], [18.4, 28.8], 0, 0.95, 0xd8d2c8, 0.4, true); k.prop("utility_box_02", 21.6, 0, 27.6, 0); k.prop("barrel_03", 12.4, 0, 28, 0); k.prop("barrel_03", 12.9, 0, 27.7, 1);
  // teeth in the pool to slow the water down
  for (const [x, zs] of [[26.6, [3, 7.6, 12.2, 16.8]], [30, [5.3, 9.9, 14.5]]] as const) for (const z of zs) { prism(k, paint("concrete", 0xc0bab0), "z", z - 0.7, z + 0.7, [[x - 0.8, -1.2], [x - 0.7, 0.55], [x - 0.1, 0.75], [x + 0.9, -1.2]]); seen(k, (g) => { for (const e of [-0.7, 0.7]) strip({ k: g, side: e > 0 ? "z+" : "z-", at: z + e }, "coat", x - 0.7, x + 0.05, -0.4, 0.62, { tint: SLIME, strength: 0.75, slide: Math.abs(x * 0.37 + z) % 1 }); }); }
  k.slab("concrete", 23.6, 34, -1.4, 0.9, 20.2, 21, { bevel: 0.03, tint: 0xc8c2b6 });
  seen(k, (g) => { for (const [side, at] of [["z-", 20.2], ["z+", 21]] as const) { seep({ k: g, side, at }, 23.7, 33.9, -0.3, 0.86, { every: 2.4, foot: 0, tides: [[-0.35, 0.6, SLIME, 0.7]] }); } staff({ k: g, side: "z-", at: 20.2 }, 25.4, -0.35, 0.8, 21); });
  // what floods have brought down
  for (const [x, z, r, h] of [[37.4, 4.6, 1.6, 2.2], [37, 16.8, 2.2, 2.8], [50.2, 9, 2.4, 3.2], [49, 20.4, 1.8, 2], [40, 24.6, 2.6, 3], [30.4, 25.6, 1.9, 2.1], [51.6, 29.6, 2.7, 3.4], [27.6, 31.4, 2.3, 2.6], [36, 33.6, 2.1, 2.4], [44.6, 35, 2.6, 3], [40.2, 39.6, 1.8, 2.2], [20, 42.4, 1.8, 2.4], [50.6, 41.6, 2, 2.6], [42, 47.4, 2.2, 2.4], [13.6, 45.4, 1.7, 2], [20.4, 51.4, 1.8, 2.2], [48.6, 50.4, 2.4, 2.6]] as const) { boulder(k, land.at(x, z, -0.2), r, h, { tint: 0xe0dcd4 }); stones(k, land, x, z, r + 1.6, 6, "greyRock", 0xe0dcd4); }
  for (const [x, z, a] of [[43.4, 29.8, 0.4], [45.4, 14.6, -0.7]] as const) { const y = land.y(x, z); pole(k, paint("bark", 0xc8c0b4), [x - Math.cos(a) * 2.8, y - 0.06, z - Math.sin(a) * 2.8], [x + Math.cos(a) * 2.8, y + 0.02, z + Math.sin(a) * 2.8], 0.34, true, 10); }
}
function shore(k: Kit) {
  const at = (x: number, z: number, u = 0): V3 => land.at(x, z, u); fishingBoat(k, at(-12.6, 27), 0.5, { ashore: true, tint: plan.by(0xb0502f, 0x2f5f7a), worn: 0.5 }); skiff(k, at(-15.8, 15.4), 1.2); skiff(k, at(-10.2, 9.4), -0.3, { over: true }); skiff(k, at(-18.8, 36.4), 2.4);
  // a jetty that ends a long way from the water
  for (let i = 0; i < 22; i++) k.box("wood", -13.6 - i * 0.42, SHORE + 0.95, 43.4, 0.38, 0.07, 1.8, { solid: false, bevel: 0, tint: k.pick([0xb0a490, 0xa09480, 0xbcb09c]) }); k.slab("wood", -22.9, -13.4, SHORE + 0.86, SHORE + 1.0, 42.5, 44.3, { bevel: 0, tint: 0x9a8a78 }); for (const x of [-13.8, -16.8, -19.8, -22.6]) for (const z of [42.6, 44.2]) k.cyl("bark", x, 14.8, z, 0.12, 0.11, 4.4, 8, { tint: 0xb0a89c });
  for (const [x, z, r, h] of [[-11.6, 3.4, 1.5, 1.9], [-16.4, 7.4, 1.9, 2.2], [-19.8, 26.4, 1.8, 2], [-9.4, 35.4, 1.4, 1.6], [-13.8, 37.4, 2, 2.4], [-10.4, 45, 1.7, 2.1], [-19.6, 48, 2.2, 2.4], [-14.6, 50.6, 1.4, 1.6]] as const) { boulder(k, at(x, z, -0.2), r, h, { tint: 0xd8ccb8 }); stones(k, land, x, z, r + 1.4, 5, "greyRock", 0xd8ccb8); }
  for (const [x, z, r] of [[-14.4, 33, 0.35], [-20.6, 12.4, 0.3]] as const) { const p = at(x, z); instead(k, () => { k.cyl("bark", p[0], p[1] - 0.2, p[2], r * 1.3, r, 1.3, 10, { tint: 0xc8bcac }); for (let i = 0; i < 5; i++) pole(k, paint("bark", 0xc8bcac), [p[0], p[1] + 0.1, p[2]], [p[0] + Math.cos(i * 1.3) * 1.6, p[1] - 0.1, p[2] + Math.sin(i * 1.3) * 1.6], 0.12); }, (g) => dead(g, p, r)); } k.prop("ocean_buoy", ...at(-18.6, 3.2), 0.5); k.prop("lifebuoy", -13.64, SHORE + 1.08, 42.6, 0); k.prop("old_tyre", ...at(-9, 16.4), 0); crates(k, at(-9.2, 24.4), 0.2, 3);
}
/** A tree the lake drowned: the soil has gone from under it and left it standing on its roots. */
function dead(g: Kit, p: V3, r: number) {
  const l = luck(p, 345), grey = 0xc8bcac; limb(g, "bark", [[p[0], p[1] - 0.1, p[2]], [p[0], p[1] + 0.25, p[2]], [p[0], p[1] + 0.6, p[2]], [p[0], p[1] + 1.09, p[2]]], (t) => r * (1.5 - 0.5 * Math.min(1, t * 1.6)), 12, { solid: false, soup: false, cap: false, tint: grey });
  // cut across, with a splinter left where it tore
  g.cyl("woodLight", p[0], p[1] + 1.05, p[2], r * 0.93, r * 0.93, 0.045, 14, { solid: false, tint: 0xb0a48c }); for (const q of [0.68, 0.42, 0.18]) g.cyl("wood", p[0] + 0.02, p[1] + 1.09, p[2] - 0.01, r * q, r * q, 0.006 + (1 - q) * 0.004, 12, { solid: false, tint: q > 0.5 || q < 0.3 ? 0x8a7a62 : 0xb8a888 });
  for (let i = 0; i < 7; i++) { const a = i * 0.9 + l(-0.2, 0.2), L = l(1.1, 2), bend = l(-0.5, 0.5), Q = (t: number, up: number): V3 => { const x = p[0] + Math.cos(a + bend * t) * (r * 0.8 + L * t), z = p[2] + Math.sin(a + bend * t) * (r * 0.8 + L * t); return [x, land.y(x, z) + up, z]; }; limb(g, "bark", [Q(0, 0.5), Q(0.22, 0.3), Q(0.5, 0.13), Q(0.78, 0.06), Q(1, -0.05)], (t) => 0.13 - 0.1 * t, 7, { solid: false, soup: false, tint: shade(grey, l(0.85, 1.05)) }); }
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
  const c: Built = building(k, { x0: 23, x1: 36, z0: 61, z1: 69, y: BERM, floors: 1, style: { ...st, storey: 3.4 }, doors: [["z-", 26.4, 0, { w: 1.8 }], ["z+", 32.6, 0, { w: 1.8 }], ["x-", 66.4]], windows: [["z-", 32.6]], stairs: [{ side: "x+", from: 68, toward: "-" }], dress: ["tavern"], gaps: [["z-", 29, 2.2], ["x-", 63, 2]] }); plan.line([24, 61], [35, 61], c.y.at(-1)!, [0, -1], 1, { marksman: true }); weatherHouse(c, { clutter: 0.25, tags: 0, brick: 0, coat: 0, grime: 0.8 }); canteen(k);
  mass(k, { x0: 47, x1: 53, z0: 60, z1: 70, y: BERM, floors: 1, style: "shed", ridge: "z", faces: ["x-", "z-", "z+"], doors: [["x-", 65, 0, { shut: true, w: 3, h: 3 }]] });
  silo(k, 14.6, land.sit(14.6, 63, 2) - 0.1, 63, 2, 8.6, 0xd8d4c8); silo(k, 18.8, land.sit(18.8, 64.4, 2) - 0.1, 64.4, 2, 8.6, 0xc8c8c0); boxTruck(k, at(39.6, 74), 1.2, { tint: own, open: true }); dumpTruck(k, at(20.4, 75.4), 1.9, { worn: 0.4 }); excavator(k, at(49.6, 56.8), 2.6, { reach: 0.5, worn: 0.4 }); tank(k, 38.8, BERM, 62.6, { r: 1.3, high: 2, legs: 1.8, steel: true, tint: 0xd8dcd4 });
  for (const [a, b] of [[[23, 58.2], [28.4, 58.6]], [[33.4, 58.6], [38.8, 58.4]], [[10.4, 59], [15, 60]]] as [V2, V2][]) kerb(k, a, b, land.sit(mid(a[0], b[0]), mid(a[1], b[1]), 0.5), 1, 0xd8d2c8); crates(k, at(41.8, 60.2), 0.3, 5); pallet(k, at(29, 71.8), 0.1, { load: "sacks" }); pallet(k, at(31, 72), -0.2, { load: "boxes" }); item(k, "bench", 26, BERM, 69.1, 0); k.prop("wooden_picnic_table", 36.8, BERM, 72.4, 0.4); lampPost(k, at(21.4, 70), 1.2); lampPost(k, at(41, 69), -1.4); const tips = pylon(k, 52, land.sit(52, 75.6, 1.6), 75.6, 20, 0.6); tips.forEach((t, i) => k.cable(t, [11.4 + i * 0.8, 8.6, 36.4], 0.7));
  // site cabins, two up, so nobody is shot at over the valley while they find their feet
  container(k, 41.6, BERM, 66.4, 6.06, "x", { tint: own }); container(k, 41.6, BERM + 2.6, 66.4, 6.06, "x", { tint: 0xb8b0a0 }); container(k, 28.4, land.sit(28.4, 76.2, 1.6), 76.2, 6.06, "x", { tint: 0x8a9a90 });
  // the long steps up to the road, beside a slope you can simply run up
  pare(k, () => stairs(k, 22, BERM, 73.4 - 5.2, "x-", 2.4, CREST - BERM, { run: 17.02, m: GREY, rails: [1, -1], rail: "iron" }), (_x, y) => y < -0.96); k.slab("concrete", 2.4, 5.1, CREST - 1.2, CREST + 0.01, 66.8, 69.6, { bevel: 0, tint: 0xc8c2b6 });
  // the top of the bank: a car park with a view
  mass(k, { x0: -21, x1: -13, z0: 63, z1: 69, y: CREST, floors: 1, style: { ...st, storey: 3.2 }, faces: ["x+", "z-", "z+", "x-"], doors: [["x+", 66, 0, { shut: true, w: 1.6 }]] }); bus(k, [-6.6, CREST, 72.6], 1.4, { tint: own }); car(k, [-14.6, CREST, 75], 0.2); car(k, [-11.4, CREST, 75.4], 0.1); kerb(k, [-10.4, 61], [-6.6, 61], CREST, 1, 0xd8d2c8); kerb(k, [-3.2, 62.6], [0.4, 62.6], CREST, 1, 0xd8d2c8); k.prop("wooden_picnic_table", -9.6, CREST, 65.6, 0.2); k.prop("wooden_picnic_table", -10.4, CREST, 69, 1.4); lampPost(k, [3, CREST, 61.6], -2.2, { on: true }); fence(k, land, [[-22.6, 60], [-22.6, 74]], { kind: "rail" }); stoneEdge(k);
  for (const [x, z, h] of [[-19, 77.6, 11], [-3, 78.6, 12], [8, 78.8, 10], [28, 79.6, 12], [44.6, 79.4, 11], [9.6, 72.6, 8], [40.4, 53.4, 7], [17.4, 55.4, 6.5], [-21, 57, 8]] as const) pine(k, at(x, z, -0.1), { h, scots: h > 9 }); for (const [x, z] of [[24.6, 54.6], [31.4, 55.4], [35.6, 53], [12.4, 50.6], [20, 48.2], [46, 45.8], [-14, 58.6], [15.4, 77], [34.4, 78.8]] as const) bush(k, at(x, z), { tint: 0xd8dcb0 });
}
/** Tea. A counter to queue at, somewhere to boil it, and a table more. */
function canteen(k: Kit) {
  serving(k); k.prop("wooden_table_02", 32.2, BERM, 65.2, 0.5); k.prop("wooden_table_02", 24.6, BERM, 63.4, 1.57); for (const [x, z, a] of [[32.6, 64.4, -0.4], [31.7, 65.9, 2.6], [25.3, 63.9, -1.9], [24.6, 62.5, 0.2]] as const) k.prop("plastic_monobloc_chair_01", x, BERM, z, a);
  seen(k, (g) => {
    const l = luck([28, BERM, 67], 346), y = BERM + 1.05, back: Face = { k: g, side: "z-", at: 68.655 }, front: Face = { k: g, side: "z-", at: 66.47 };
    // the urn, with a tap and a lid
    const u: V3 = [27.1, y, 66.8]; g.cyl("enamel", u[0], u[1], u[2], 0.17, 0.17, 0.05, 14, { solid: false, tint: 0x5a5e60 }); g.cyl("enamel", u[0], u[1] + 0.05, u[2], 0.16, 0.16, 0.42, 18, { solid: false, tint: 0xe0e4e4 }); for (const q of [0.12, 0.42]) g.cyl("enamel", u[0], u[1] + q, u[2], 0.168, 0.168, 0.02, 18, { solid: false, caps: false, tint: 0xa8acac }); g.dome("enamel", u[0], u[1] + 0.47, u[2], 0.155, 0.4, 0xe0e4e4, false); g.cyl("rubber", u[0], u[1] + 0.53, u[2], 0.025, 0.03, 0.04, 8, { solid: false }); g.box("zinc", u[0], u[1] + 0.1, u[2] - 0.2, 0.03, 0.03, 0.1, { solid: false, bevel: 0.006, tint: 0xc8b070 }); g.box("rubber", u[0], u[1] + 0.13, u[2] - 0.22, 0.02, 0.07, 0.02, { solid: false, bevel: 0 });
    for (let i = 0; i < 9; i++) mug(g, [25.2 + (i % 5) * 0.13 + l(-0.02, 0.02), y, 66.62 + Math.floor(i / 5) * 0.14], l); for (let i = 0; i < 4; i++) cup(g, [28.1 + i * 0.12, y, 66.9 + l(-0.05, 0.05)], l, i === 3); // buns under a glass lid
    g.box("limewash", 29.0, y, 66.78, 0.6, 0.02, 0.36, { solid: false, bevel: 0.006, tint: CREAM }); for (let i = 0; i < 7; i++) g.sack("paint", 28.8 + (i % 4) * 0.135, y + 0.02, 66.7 + Math.floor(i / 4) * 0.15, 0.12, 0.075, 0.12, l(0, 3), i === 5 ? 0x5a3a20 : 0xc88a4c);
    for (const [x, z] of [[29.3, 64.9], [32.1, 65.3], [24.7, 63.2]] as const) { mug(g, [x + l(-0.2, 0.2), BERM + 0.8, z + l(-0.1, 0.1)], l); mug(g, [x + 0.24, BERM + 0.8, z + 0.12], l); }
    // chalked up
    slabOn(back, "wood", 30.3, BERM + 1.45, 1.96, 1.16, 0.03, 0x7a5a3c); patch(back, "paint", 30.3, BERM + 1.51, 1.84, 1.04, 0x20302a, 0.034); ["TEA 5", "MORE TEA 10", "PIE OF THE DAM 25", "FISH NONE CAUGHT"].forEach((t, i) => words(back, t, 30.3, BERM + 2.36 - i * 0.23, 0.115, i === 3 ? 0xe8b0a0 : 0xe8e8dc, 0.037, l)); pole(g, paint("zinc", 0xd0a050), [24.95, BERM + 0.2, 66.3], [29.7, BERM + 0.2, 66.3], 0.024, false, 8); for (let i = 0; i < 5; i++) g.box("zinc", 25.1 + i * 1.11, BERM, 66.32, 0.04, 0.2, 0.04, { solid: false, bevel: 0, tint: 0xa88040 });
    slabOn(back, "wood", 30.3, BERM + 1.12, 1.9, 0.04, 0.26, 0xa87c50); for (let i = 0; i < 6; i++) g.cyl("paint", 29.5 + i * 0.32, BERM + 1.16, 68.55, 0.075, 0.075, l(0.16, 0.24), 10, { solid: false, tint: l.pick([0xb8382a, 0x3a6a8a, 0xe0b040, 0xe8e0cc]) });
    line(g, [24.6, 65.6], [30.2, 65.6], BERM + 0.012, 0.07, 0xe0b040, l); strip(front, "grime", 24.95, 29.7, BERM + 0.02, 0.3, { tint: DIRT, strength: 0.6 });
  });
}
/** The counter, and the units behind it. */
function serving(k: Kit) {
  const wood = 0x8a5a38, green = 0x5f746a, top = (g: Kit, a: number, b: number, y: number, c: number, d: number) => { for (let i = 0, n = Math.round((b - a) / 1.2); i < n; i++) g.slab("limewash", mix(a, b, i / n) + (i ? 0.003 : 0), mix(a, b, (i + 1) / n), y - 0.05, y, c, d, { solid: false, bevel: 0.008, tint: 0xb8b0a0 }); };
  instead(k, () => { k.slab("wood", 24.9, 29.74, BERM, BERM + 1.05, 66.5, 67.4, { bevel: 0, tint: wood }); k.slab("wood", 26.8, 29.2, BERM, BERM + 0.92, 68.06, 68.68, { bevel: 0, tint: green }); }, (g) => {
    const l = luck([27, BERM, 67], 349); pare(g, () => { g.slab("wood", 24.9, 29.74, BERM, BERM + 1.0, 66.5, 67.4, { bevel: 0, tint: wood }); g.slab("enamel", 26.8, 29.2, BERM, BERM + 0.88, 68.06, 68.68, { bevel: 0, tint: green }); }, (_x, y) => Math.abs(y) > 0.96); top(g, 24.84, 29.8, BERM + 1.05, 66.42, 67.46); top(g, 26.77, 29.23, BERM + 0.92, 68.02, 68.68);
    const f: Face = { k: g, side: "z-", at: 66.5 }, b: Face = { k: g, side: "z-", at: 68.06 }, back: Face = { k: g, side: "z+", at: 67.4 }, up: Face = { k: g, side: "z-", at: 68.36 };
    // boarded front: a frame round each panel, so it isn't one plank stretched the length of the room
    for (let i = 0; i < 6; i++) { const u = 25.32 + i * 0.8, t = shade(0xa06a42, l(0.85, 1.08)); slabOn(f, "wood", u, BERM + 0.2, 0.62, 0.62, 0.018, t, 0, 0.007); slabOn(f, "wood", u - 0.4, BERM + 0.1, 0.09, 0.88, 0.03, shade(wood, 0.8)); } for (const [y, h] of [[0.1, 0.07], [0.87, 0.11]] as const) slabOn(f, "wood", 27.32, BERM + y, 4.84, h, 0.03, shade(wood, 0.8)); slabOn(f, "wood", 29.69, BERM + 0.1, 0.09, 0.88, 0.03, shade(wood, 0.8));
    for (const [z, w] of [[66.95, 0.7]] as const) for (const [side, at] of [["x-", 24.9], ["x+", 29.74]] as const) slabOn({ k: g, side, at }, "wood", z, BERM + 0.2, w, 0.62, 0.018, 0xa06a42, 0, 0.007); for (let i = 0; i < 3; i++) patch(back, "rubber", 25.8 + i * 1.5, BERM + 0.14, 1.36, 0.74, 0x1c1814, 0.004);
    // doors and handles, a ring to boil a pan on, tiles and a cupboard on the wall
    for (let i = 0; i < 4; i++) { const u = 27.1 + i * 0.6; slabOn(b, "enamel", u, BERM + 0.12, 0.56, 0.72, 0.018, shade(green, l(0.95, 1.12)), 0, 0.006); slabOn(b, "zinc", u + (i % 2 ? -0.21 : 0.21), BERM + 0.58, 0.02, 0.14, 0.03, 0xb0b4b0, 0.018); } slabOn({ k: g, side: "z-", at: 68.66 }, "whiteTile", 28, BERM + 0.92, 2.4, 0.53, 0.012, 0xe0dccc);
    pare(g, () => g.slab("enamel", 27.1, 28.9, BERM + 1.45, BERM + 2.1, 68.36, 68.68, { bevel: 0.01, tint: green }), (_x, _y, z) => z > 0.96); for (let i = 0; i < 3; i++) { slabOn(up, "enamel", 27.4 + i * 0.6, BERM + 1.48, 0.56, 0.59, 0.018, shade(green, l(0.95, 1.12)), 0, 0.006); slabOn(up, "zinc", 27.6 + i * 0.6, BERM + 1.53, 0.02, 0.12, 0.03, 0xb0b4b0, 0.018); }
    g.slab("enamel", 28.35, 28.95, BERM + 0.92, BERM + 0.965, 68.12, 68.56, { solid: false, bevel: 0.01, tint: 0xe4e0d4 }); for (const x of [28.5, 28.8]) g.cyl("rubber", x, BERM + 0.965, 68.34, 0.1, 0.1, 0.015, 14, { solid: false, tint: 0x2a2826 }); g.cyl("enamel", 28.5, BERM + 0.98, 68.34, 0.1, 0.11, 0.13, 16, { solid: false, tint: 0x9a3428 }); g.cyl("enamel", 28.5, BERM + 1.11, 68.34, 0.114, 0.1, 0.015, 16, { solid: false, tint: 0x7a2a20 }); g.box("rubber", 28.5, BERM + 1.06, 68.16, 0.025, 0.02, 0.2, { solid: false, bevel: 0.004 });
    for (let i = 0; i < 5; i++) g.cyl("limewash", 27.2, BERM + 0.92 + i * 0.018, 68.36, 0.09, 0.12, 0.016, 14, { solid: false, tint: i % 2 ? 0xe8e4d8 : 0xc8d4d8 });
  });
}
/** The valve house, dug into the slope. You start on the terrace behind it, walk in upstairs and come out at the river. */
function valves(k: Kit) {
  const own = plan.by(OWN, THEIRS), st: Style = { ...STYLES.modern, wall: paint("concrete", 0xe0dace), upper: paint("tanBrick", 0xf0e4d4), frame: plan.by(0x7a3f28, 0x2a4f60), door: { ...STYLES.modern.door, tint: own }, storey: 3.2 };
  const b = building(k, { x0: 24.8, x1: 35.4, z0: 39.2, z1: 46.2, y: 4.4, floors: 2, style: st, doors: [["z-", 27.2, 0, { w: 1.8 }], ["z+", 27.4, 1, { w: 1.8 }], ["z+", 33, 1, { w: 1.6 }], ["x+", 41.4, 0, { w: 1.6 }]], windows: [["z-", 31, 0], ["z-", 27.4, 1, { w: 1.8 }], ["z-", 32.4, 1, { w: 1.8 }]], stairs: [{ side: "x-", from: 45.1, toward: "-", floors: [0, 1] }], dress: ["store", "office"], gaps: [["z-", 30, 2.2]] });
  k.slab("concrete", 24.8, 35.4, 6.6, 7.6, 46.2, 48.6, { bevel: 0, tint: 0xc8c2b6 }); plan.guard(b.windows[1]!, { marksman: true, every: 2 }); weatherHouse(b, { clutter: 0.25, tags: 0, brick: 0, coat: 0, grime: 0.9, sides: ["z-", "x+", "x-"] }); riser(k, 34.6, 4.4, 44.25, 3.0, "x-", 0x4f7a72, `V${plan.by(1, 3)}`); riser(k, 33.9, 4.4, 40.05, 3.0, "z+", 0x4f7a72, `V${plan.by(2, 4)}`); crates(k, [34.4, 7.6, 47.6], 0.2, 3);
}
/** Rocks along the river end of the bank, where the map stops. */
function stoneEdge(k: Kit) { for (let z = 26; z < 80; z += 5.6) boulder(k, land.at(54.6 + k.rand(-0.3, 0.6), z, -0.3), k.rand(1.3, 2), k.rand(1.4, 2.4), { tint: 0xe0dcd4 }); }

function middle(k: Kit) {
  land.build(k); tower(k); generator(k, 15, 0, 0, 0xd8b040, 2);
  // the lake that's left, the pool and the river
  k.slab("water", -420, -6.4, LAKE - 0.3, LAKE, -400, 400, { solid: false, bevel: 0 }); k.slab("river", 23, 62, -0.4, -0.2, -21.6, 21.6, { solid: false, bevel: 0 }); k.slab("river", 62, 300, -0.4, -0.2, -16, 16, { solid: false, bevel: 0 }); for (const [a, b] of [[-2.7, 2.7], [12.2, 16.4], [-16.4, -12.2]] as const) falls(k, [23.05, LIP + 0.04, mid(a, b)], b - a, LIP + 0.2, { yaw: Math.PI / 2, lip: 3, speed: 1.2, flow: 0.8 });
  // the rock the bridge stands on, a pillbox of concrete round its foot
  for (const [x, z, r, h] of [[41.4, -2.6, 2.6, 4.2], [46.4, 2.4, 2.8, 4.6], [46, -3.4, 2.4, 3], [41.6, 3.2, 2.2, 2.8], [44, 6.2, 1.7, 1.6], [43.4, -6.2, 1.8, 1.8]] as const) boulder(k, land.at(x, z, -0.4), r, h, { tint: 0xd8d4cc }); k.cyl("rubbleWall", BRIDGE, -1.5, 0, 2.9, 2.5, 11.2, 20, { tint: 0xd8d0c4 }); k.box("concrete", BRIDGE, 9.7, 0, 7.2, BERM + 0.36 - 9.7, 8.6, { tint: 0xd0cabe, bevel: 0.05 }); kerb(k, [BRIDGE + 3.4, -4.2], [BRIDGE + 3.4, 4.2], BERM + 0.36, 0.95, 0xd8d2c8, 0.35); for (const e of [-1, 1]) kerb(k, [BRIDGE - 3.4, e * 1.4], [BRIDGE - 3.4, e * 4.2], BERM + 0.36, 0.95, 0xd8d2c8, 0.35); stumps(k); k.box("concrete", BRIDGE, BERM + 0.36, 0, 1.7, 1.25, 1.7, { tint: 0xc0bab0, bevel: 0.05 }); seen(k, opened);
  seen(k, (g) => { const l = luck([4.8, BERM, 0], 347); for (const s of [1, -1]) { const f: Face = { k: g, side: s > 0 ? "z+" : "z-", at: s * 0.8 }; chevrons(f, 4.34, 5.26, BERM + 0.2, 0.3, l); chevrons(f, 4.34, 5.26, BERM + 0.62, 0.3, l); plate(f, ["HALF WAY", "KEEP GOING"], 4.8, BERM + 1.75, 0.12, { tint: 0x2f4a52, ink: 0xf0ece0 }); strip(f, "runoff", 4.32, 5.28, BERM + 1.9, 0.7, { tint: LIME, strength: 0.7 }); } for (const [s, at] of [["x+", 5.3], ["x-", 4.3]] as const) { const f: Face = { k: g, side: s, at }; strip(f, "runoff", -0.78, 0.78, BERM + 1.7, 0.9, { tint: LIME, strength: 0.7 }); strip(f, "grime", -0.78, 0.78, BERM, 0.7, { tint: SLIME, strength: 0.9 }); } });
  // inside: something in the way of a shot from end to end
  k.box("concrete", 4.8, BERM, 0, 1.0, 2.6, 1.6, { tint: PALE.tint, bevel: 0.03 }); for (const s of [-1, 1]) signboard({ k, side: s > 0 ? "z-" : "z+", at: s * (FLANK + 0.02) } as Face, "MIND YOUR HEAD", 4.8, 13.75, 0.2);
  for (const s of [1, -1]) { signboard({ k, side: s > 0 ? "z+" : "z-", at: s * 69 } as Face, "TEA", 28, BERM + 2.7, 0.5); signboard({ k, side: s > 0 ? "z-" : "z+", at: s * 39.2 } as Face, s > 0 ? "VALVES" : "MORE VALVES", 31, 7.2, 0.45); }
  signboard({ k, side: "x+", at: 3.02 }, "NO FISHING", 31.6, 18.4, 1.0, { board: paint("shipPaint", 0x2f4a52) }); signboard({ k, side: "x+", at: 3.02 }, "NO SWIMMING", -31.6, 18.4, 1.0, { board: paint("shipPaint", 0x2f4a52) });
  for (let i = 0; i < 90; i++) { const s = i % 2 ? 1 : -1, x = k.rand(-24, 170), z = s * k.rand(x > 60 ? 50 : 86, 118); pine(k, land.at(x, z, -0.2), { h: k.rand(9, 15), far: true }); }
  tufts(k, land, [8, 54], [-80, 80], 700, { cell: "straw", ok: (x, z) => Math.abs(z) > 38 && (Math.abs(z) < 58 || x < 21) }); tufts(k, land, [-23, -7], [-60, 60], 120, { cell: "straw", size: 0.7 }); tufts(k, land, [24, 54], [-36, 36], 160, { cell: "reed", size: 0.8, ok: (_x, z) => Math.abs(z) > 19 });
  hemIn(k, [-24, 55], [-END, END], 48, -4); k.clip(-24, 55, 47, 48, -END, END);
}
/** The block at the middle of the bridge: a plaque for each bank, an eye at each corner to lift it by, and the names of people who shouldn't have. */
function opened(g: Kit) {
  const l = luck([BRIDGE, BERM, 0], 348), y = BERM + 0.36; for (const s of ["z+", "z-", "x+", "x-"] as const) { const f: Face = { k: g, side: s, at: s[0] === "x" ? BRIDGE + (s === "x+" ? 0.85 : -0.85) : s === "z+" ? 0.85 : -0.85 }, u = s[0] === "x" ? 0 : BRIDGE; strip(f, "runoff", u - 0.8, u + 0.8, y + 0.62, 0.58, { tint: DIRT, strength: 0.8, slide: l() }); strip(f, "grime", u - 0.8, u + 0.8, y, 0.45, { tint: SLIME, strength: 0.8, slide: l() }); if (s[0] === "z") { plate(f, ["OPENED 1937", "BY THE MAYOR", "SHUT 1937", "BY THE RIVER"], u, y + 0.74, 0.085, { s: "zinc", tint: 0xb08a4a, ink: 0x2a2418 }); mark(f, "streakA", u + 0.2, y + 0.24, { wide: 0.4, tint: 0x3a7a68, strength: 0.6 }); } else words(f, s === "x+" ? "JOAN 4 TED" : "TED WAS HERE", u, y + 0.7, 0.12, 0x5a564c, 0.004, l); }
  for (const a of [-0.6, 0.6]) for (const b of [-0.6, 0.6]) { for (const [p, q] of [[[-0.07, 0], [-0.05, 0.1]], [[-0.05, 0.1], [0.05, 0.1]], [[0.05, 0.1], [0.07, 0]]] as const) pole(g, paint("rust"), [BRIDGE + a + p[0], y + 1.24 + p[1], b], [BRIDGE + a + q[0], y + 1.24 + q[1], b], 0.014, false, 6); }
  shy(g, l, [BRIDGE + 3.4, BERM + 1.308, -1.6], [0, 0, 1]);
}
/** What's left of the first bridge: three stumps, a sprint jump apart, from the lip of the spillway through the waterfall to the rock. */
function stumps(k: Kit) {
  STUMPS.forEach(([a, b], i) => { k.slab("rubbleWall", a + 0.12, b - 0.12, -1.6, LIP - 0.3, -1.3, 1.3, { bevel: 0.04, tint: 0xd0c8bc }); k.slab("concrete", a, b, LIP - 0.3, LIP, -1.5, 1.5, { bevel: 0.03, tint: 0xd8d2c6 }); k.slab("concrete", a - 0.25, b + 0.25, -1.6, 0.35, -1.7, 1.7, { bevel: 0.05, tint: 0xa8a69a }); for (const x of i < 2 ? [a + 0.08, b - 0.08] : [a + 0.08]) takeoff(k, [x, -1.1], [x, 1.1], LIP); for (const z of [-1.1, 0.6, 1.2]) beam(k, paint("rust"), [b - 0.3, LIP - 0.1, z], [b - 0.2 + k.rand(-0.1, 0.2), LIP + k.rand(0.2, 0.4), z], 0.03); }); takeoff(k, [22.93, -1.2], [22.93, 1.2], LIP);
}
/** The control tower, out of the lake and over everything. */
function tower(k: Kit) {
  k.slab(GREY.surf, -13, -6, 10, CREST, -4.6, 4.6, { bevel: 0, tint: GREY.tint }); seen(k, (g) => { for (const z of [-3.6, 3.6]) staff({ k: g, side: "x-", at: -13 }, z, 16.6, 21.6, 40); seep({ k: g, side: "x-", at: -13 }, -4.5, 4.5, 16.6, CREST, { every: 2.2, foot: 0, tides: [[16.6, 3.2, 0xd8d0bc, 0.34], [16.6, 2.2, 0x6a6452, 0.42], [16.6, 1.3, SLIME, 0.5]], keep: [[-4, -3.2], [3.2, 4]] }); for (const [side, z] of [["z+", 4.6], ["z-", -4.6]] as const) seep({ k: g, side, at: z }, -12.9, -6.1, 16.6, CREST, { every: 2.2, foot: 0, tides: [[16.6, 3.2, 0xd8d0bc, 0.34], [16.6, 2.2, 0x6a6452, 0.42], [16.6, 1.3, SLIME, 0.5]] }); });
  const st: Style = { ...STYLES.modern, wall: paint("concrete", 0xe0dace), upper: paint("concrete", 0xe0dace), frame: 0x3a4a50, storey: 3.5, floor: paint("floorTile", 0xd8d0c0) }, b = building(k, { x0: -13, x1: -6.2, z0: -4.6, z1: 4.6, y: CREST, floors: 3, style: st, doors: [["x+", 0, 0, { w: 1.8 }], ["x+", 3.6, 2, { w: 1.3 }], ["x+", -3.6, 2, { w: 1.3 }]], windows: [["z-", -8, 1], ["z+", -8, 1], ["x+", 0, 2, { w: 2.4 }]], stairs: [{ side: "x-", from: 3.4, toward: "-", floors: [0, 3] }], dress: ["office", "office", "office"], gaps: [["x+", 0, 2.4]] });
  weatherHouse(b, { clutter: 0, pipes: 0.4, tags: 0, brick: 0, coat: 0, bars: 0, streaks: 1 });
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
/** Open ground, with no cellar in it: not the dam and the hall, nor the valve house, whose floors are lower than the slope. */
const dug = (x: number, z: number) => { const s = Math.abs(z); return s < END - 2 && x > -23 && x < 54 && !(x > -14 && x < 24 && s < 60) && !(x > 23 && x < 38 && s > 36 && s < 50); };
const FLOORS = [[7.6, 20, 0, 26, 0], [7.2, 11, 0, 16.2, 4.2], [-5.8, 1.8, 0, 58, CREST], [3.5, 6.1, 0, FLANK, BERM], [3.1, 7.4, 27, 56, BERM]] as const;
const footing = (x: number, y: number, z: number) => { if (dug(x, z)) return land.at(x, z)[1]; const s = Math.abs(z); return FLOORS.find(([a, b, c, d, f]) => x > a && x < b && s >= c && s < d && Math.abs(y - f) < 0.2)?.[4]; };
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
  build: (k) => { horizon(k, "hills", { r: 230, y: 0, at: [20, 0], high: 1.9, tint: 0xe8e0c8 }); plan.build(k, half, middle); bury(k, footing, dug); },
};
export default spillway;
