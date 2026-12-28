import type { Kit, MapPlan } from "../kit";
import { building, STYLES, type Built, type Style } from "../parts/buildings";
import { beam, IRON, paint, pole, prism, STONE, type Face, type V3 } from "../parts/forms";
import { pine } from "../parts/green";
import { ground, mix, noise, smooth } from "../parts/ground";
import { item, pendant } from "../parts/inside";
import { lit } from "../parts/moods";
import { Plan } from "../parts/plan";
import { silo, tank } from "../parts/steel";
import { bridge, landing, ramp, stairs, takeoff, wallLamp } from "../parts/ways";
import { barrels, bench, campfire, crates, fence, lampPost, level, poles } from "../parts/yard";
import { station } from "./coldhalt/station";
import { trains } from "./coldhalt/trains";
import { bank, drift, icicles, patch, sledge, snowGable, snowHip } from "./thinice/snow";

/*
 * A country station after two days of snow. Everything runs along z: the main platform on the west side, a passenger train, the gap between the lines, a goods train, and the goods dock on the east.
 * You draw z > 0 and it's mirrored for the others, so the station, its clock tower and the goods shed stand square in the middle and belong to nobody.
 * Ways over: the forecourt lane behind the station, the long platform, the seats of the passenger train, both trains' roofs, the gap between them, the goods dock and shed, and the track through the pines.
 */
const plan = new Plan("mirror"), DOCK = 1.2, SIDE = 30, END = 57;
const rampFoot = 0.01;
const platformRamps = [
  { x: -9.4, foot: 43.6, head: 38, width: 6.3 },
  { x: 7.8, foot: 29, head: 24, width: 3.1 },
];

function snowHeight(x: number, z: number) {
  const end = Math.abs(z);
  let y = (noise(x / 5, z / 7) - 0.35) * 0.5 * Math.max(0, Math.min(1, (Math.abs(x) - 22) / 3));
  for (const approach of platformRamps) {
    const side = Math.abs(x - approach.x) - approach.width / 2;
    if (end < approach.head || end > approach.foot || side >= 2.7) continue;
    const rise = (approach.foot - end) / (approach.foot - approach.head);
    // Pack snow under the slab and let it fall away across the shoulder.
    const shoulder = (mix(rampFoot, DOCK, rise) - 0.05) * (1 - smooth(1, 2.7, side));
    y = Math.max(y, shoulder);
  }
  return y;
}

const land = ground({ x: [-SIDE, SIDE], z: [-END, END], step: 2, s: "snow", height: snowHeight, rim: { h: 12, w: 20 }, steep: "greyRock", beyond: 110 });

function half(k: Kit) { platforms(k); const p = pub(k), b = box(k); yard(k); woods(k); gantry(k); fights(p, b); }

// ---------------------------------------------------------------- platforms
function platforms(k: Kit) {
  const brick = paint("oldBrick", 0xd8c0b4), top = paint("slab", 0xe4e0dc), edge = (x0: number, x1: number, z0: number, z1: number) => { k.slab(brick.surf, x0, x1, -0.3, DOCK - 0.12, z0, z1, { bevel: 0, tint: brick.tint }); k.slab(top.surf, x0 - 0.02, x1 + 0.02, DOCK - 0.12, DOCK, z0, z1 + 0.02, { bevel: 0, tint: top.tint }); };
  edge(-21, -6.25, 0, 20); edge(-12.6, -6.25, 20, 38); edge(6.25, 22.6, 0, 18); edge(6.25, 9.4, 18, 24);
  // white line, and a stone lip over the rails
  for (const [s, z1] of [[-1, 38], [1, 24]] as const) { k.slab("limewash", Math.min(s * 6.25, s * 6.75), Math.max(s * 6.25, s * 6.75), DOCK - 0.1, DOCK + 0.014, 0, z1, { bevel: 0, tint: STONE }); k.slab("limewash", Math.min(s * 7, s * 7.12), Math.max(s * 7, s * 7.12), DOCK, DOCK + 0.016, 0, z1, { solid: false, bevel: 0, tint: 0xf6d060 }); }
  for (const { x, foot, head, width } of platformRamps)
    ramp(k, [x, rampFoot, foot], [x, DOCK, head], width, { m: top, cleats: false, thick: 0.5 });
  ramp(k, [16.5, rampFoot, 23], [16.5, DOCK, 18], 4, { cleats: true, m: paint("woodLight", 0xc8b498) });
  stairs(k, -22.7, 0, 17, "x+", 3, DOCK, { m: paint("blocks", 0xe0dcd8), rails: [1, -1], rail: "iron" });
  // swept paths between heaps
  for (let i = 0; i < 9; i++) patch(k, k.rand(-12, -10.4), DOCK + i * 0.001, 22.4 + i * 2.6, k.rand(0.6, 1), k.rand(1, 1.6)); for (const [x, z] of [[-18, 18.4], [-15, 16.4], [-19.6, 15.4], [9.6, 16.4], [13.6, 16.8], [20, 16.6], [8.4, 9]] as const) patch(k, x, DOCK, z, k.rand(0.9, 1.6), k.rand(0.7, 1.2));
  bank(k, [-9.9, 22.4], [-8.2, 22.8], DOCK, 0.9, 1.1); bank(k, [-11.6, 31], [-9.9, 31.4], DOCK, 0.9, 1.1); bank(k, [7.6, 15.2], [9.4, 15.6], DOCK, 0.9, 1.1);
  bench(k, [-12.1, DOCK, 26], Math.PI / 2); bench(k, [-12.1, DOCK, 35], Math.PI / 2); for (const z of [21.4, 33.6]) lampPost(k, [-11.9, DOCK, z], 0, { kind: "old", on: true, power: 16 }); lampPost(k, [9, DOCK, 21.6], 0, { kind: "old", on: true, power: 16 });
  fence(k, level(DOCK), [[-12.5, 20.6], [-12.5, 24.4]], { kind: "picket", tint: 0xf0ece0 }); fence(k, level(DOCK), [[-12.5, 27.6], [-12.5, 33.8]], { kind: "picket", tint: 0xf0ece0 }); fence(k, level(DOCK), [[-12.5, 36], [-12.5, 38]], { kind: "picket", tint: 0xf0ece0 });
  // luggage nobody came back for
  const case_ = (x: number, z: number, y: number, w: number, h: number, d: number, yaw: number, tint: number) => { k.box("siding", x, y, z, w, h, d, { yaw, tint, bevel: 0.03 }); for (const e of [-0.28, 0.28]) k.box("rubber", x + Math.cos(yaw) * e * w, y - 0.002, z - Math.sin(yaw) * e * w, 0.05, h + 0.01, d + 0.02, { yaw, solid: false, bevel: 0, tint: 0x8a6a48 }); };
  case_(-15.6, 18.6, DOCK, 1.3, 0.7, 0.75, 0.2, 0x7a4a34); case_(-15.5, 18.6, DOCK + 0.7, 1.0, 0.36, 0.6, 0.45, 0x3f6a58); case_(-14.4, 18.9, DOCK, 0.9, 0.95, 0.5, -0.3, 0xa87840); case_(-8.6, 25.4, DOCK, 1.1, 0.8, 0.7, 0.1, 0x35506a); k.prop("hand_truck", -13.6, DOCK, 17.6, 1); k.box("wood", -18.6, DOCK, 18.6, 2.2, 0.5, 1.2, { tint: 0x9a6a48, bevel: 0.03 }); k.box("wood", -18.6, DOCK + 0.5, 18.6, 1.0, 0.55, 0.9, { tint: 0xb89068, bevel: 0.03 });
}

// ---------------------------------------------------------------- the pub and the signal box
const PUB: Style = { ...STYLES.chalet, storey: 3.1 };
function pub(k: Kit): Built {
  const spot = { x0: -22, x1: -13.4, z0: 25.6, z1: 35.6 }, b = building(k, { ...spot, floors: 2, style: { ...PUB, upper: paint("wood", plan.by(0xd89a68, 0xb8c49a)), window: { ...PUB.window, shutters: plan.by([0xa8443a, 0xb85040], [0x3f6f88, 0x4a7f98]) }, roof: { ...PUB.roof, kind: "gable", m: paint("slate", 0xd4d8e4), pitch: 0.62, over: 0.7 } }, ridge: "x", doors: [["x+", 27.6], ["x-", 33.4], ["z+", -16.4], ["z-", -16], ["x+", 31, 1]], windows: [["z-", -16, 1], ["x+", 33.6]], stairs: [{ side: "x-", from: 26.8, toward: "+", floors: [0, 1] }], dress: ["tavern", "bedroom"], chimneys: [[-19.4, 30.6]], lit: 0.5 });
  snowGable(k, { ...spot, y: 6.2, pitch: 0.62, over: 0.7, ridge: "x" }, 0.16);
  // a gallery to step from the upstairs onto a drift, or shoot down the platform from
  landing(k, -13.4, -12.1, 3.1, 28.6, 34.6, { kind: "wood", rails: ["x1", "z1"], rail: "wood" }); for (const z of [28.9, 31.6, 34.3]) k.box("wood", -12.25, 0, z, 0.16, 2.95, 0.16, { bevel: 0.01, tint: 0xb08860 }); takeoff(k, [-13.3, 28.66], [-12.2, 28.66], 3.1); for (const [side, at] of [["z-", 25.6], ["z+", 35.6]] as const) icicles({ k, side, at }, -21.8, -13.2, 5.75, 0.72); wallLamp({ k, side: "x+", at: -13.4 }, 29.4, 2.4, 18);
  return b;
}
/** All glass upstairs: it sees every signal, and every signal sees it. */
function box(k: Kit): Built {
  const spot = { x0: 10, x1: 15.6, z0: 29.4, z1: 37.2 }, st: Style = { ...STYLES.barn, storey: 3.2, thick: 0.26, wall: paint("oldBrick", 0xe0c0b0), upper: paint("siding", plan.by(0xd8c49a, 0xa8c4c8)), base: { ...paint("blocks", 0xd8d0c8), high: 0.5 }, trim: paint("limewash", 0xf4ece0), frame: 0xf4ece0, floor: paint("woodLight", 0xc8b090), inner: paint("limewash", 0xf0e6d4), window: { kind: "sash", w: 1.5, h: 1.5, sill: 0.9, every: 1.9 }, door: { kind: "plank", w: 1.4, h: 2.3, tint: plan.by(0xa8443a, 0x3f6f88) }, roof: { kind: "hip", m: paint("slate", 0xd4d8e4), pitch: 0.55, over: 0.6 } };
  const b = building(k, { ...spot, floors: 2, style: st, doors: [["x-", 35.6], ["z+", 12.2], ["z-", 12, 1]], windows: [["x-", 31.4, 1], ["z-", 14.2, 1], ["x-", 35.2, 1]], stairs: [{ side: "x+", from: 30.6, toward: "+", floors: [0, 1] }], dress: ["workshop", null], lit: 0 });
  // the lever frame
  for (let i = 0; i < 9; i++) { const z = 31.4 + i * 0.36; pole(k, paint("enamel", [0xb83a30, 0x2f5f8f, 0xf0ece0][i % 3]!), [11.7, 3.2, z], [11.6 + (i % 4 ? 0 : 0.3), 4.35, z], 0.022); k.box("enamel", 11.7, 3.2, z, 0.5, 0.16, 0.3, { solid: false, bevel: 0.02, tint: 0x33383c }); } pendant(k, 12.8, 6.1, 33.2, 0.4, 14);
  // outside steps, up to the door that looks down the line
  landing(k, 10.6, 13.4, 3.2, 28.1, 29.4, { kind: "wood", rails: ["z0", "x1"], rail: "wood", legs: 0 }); stairs(k, 6.2, 0, 28.75, "x+", 1.2, 3.2, { kind: "open", hideStringerEnd: true, m: paint("woodLight", 0xd0bca0), rails: [1, -1], rail: "wood", run: 4.4 });
  snowHip(k, { ...spot, y: 6.4, pitch: 0.55, over: 0.6 }); icicles({ k, side: "x-", at: 10 }, 29, 37.6, 6.35, 0.6);
  return b;
}

// ---------------------------------------------------------------- what stands about
function yard(k: Kit) {
  // between the lines: the long view, with things to break it
  bank(k, [-2, 8.6], [0.2, 8.2]); bank(k, [0.2, 17.6], [2.2, 18]); bank(k, [-1.4, 27.4], [0.6, 27]); bank(k, [-0.4, 37.6], [1.8, 38]); for (let z = 2; z < 50; z += 5.4) { drift(k, -2.4, 0, z, k.rand(0.6, 1), 0.3); drift(k, 2.3, 0, z + 2.4, k.rand(0.6, 1), 0.3); }
  signal(k, -0.2, 13.4, plan.by(0, 1)); signal(k, 0.4, 33, plan.by(1, 0)); campfire(k, [0.4, 0.06, 22.4]); barrels(k, [-1.6, 0, 22.8], 2); k.prop("wooden_crate_02", 1.6, 0, 21.4, 0.3);
  // a board crossing past the ends of the trains
  for (const x of [-4.4, 4.4]) { k.slab("wood", x - 0.6, x + 0.6, 0, 0.26, 45.6, 48.4, { bevel: 0.02, tint: 0xa89078 }); for (const e of [-1, 1]) prism(k, paint("wood", 0xa89078), "z", 45.6, 48.4, [[x + e * 0.8, 0.26], [x + e * 1.9, 0.02], [x + e * 0.8, 0]]); }
  // west: the lane behind the station
  fence(k, land, [[-28.6, 4], [-28.6, 20]], { kind: "rail" }); fence(k, land, [[-28.8, 27], [-28.8, 42]], { kind: "rail" }); bank(k, [-24.6, 9.4], [-22.2, 9]); bank(k, [-27.8, 23.4], [-25.2, 23]); bank(k, [-24.2, 37], [-22.8, 38.6]); k.prop("covered_car", -26.4, 0, 14.4, 0.1); k.dome("snow", -26.4, 1.2, 14, 0.85, 0.2, 0xffffff, false); sledge(k, -24.4, 0, 28.4, 0.3, "wood"); lampPost(k, [-23, 0, 21.6], 0, { kind: "old", on: true, power: 14 }); for (let i = 0; i < 9; i++) k.cyl("bark", -22.9 + (i % 5) * 0.02, 0.12 + Math.floor(i / 4) * 0.2, 1 + (i % 4) * 0.24 + (i > 3 ? 0.1 : 0), 0.11, 0.11, 1.2, 7, { roll: Math.PI / 2, solid: false, tint: 0xd8b898 });
  bank(k, [-17.6, 21.6], [-15, 22]); barrels(k, [-20.6, 0, 22.4], 3, true); item(k, "bench", -17.8, 0, 35.7, 0); sledge(k, -17.4, 0, 38.8, 1.2, "sacks"); bank(k, [-18, 40.4], [-14.8, 40]); snowman(k, -20, 39.4, plan.by(0xc84a34, 0x3f7a9c));
  // east: timber, coal and the water tower
  tank(k, 20.4, 0, 27.6, { r: 2, high: 2.4, legs: 4.4 }); k.slab("snow", 19.3, 21.5, 7.6, 7.72, 26.6, 28.6, { solid: false, bevel: 0.06 }); logs(k, 24.6, 6, 5.4, 4); logs(k, 19, 34.2, 4.6, 3); crates(k, [12.4, 0, 21.4], 0.4, 6); bank(k, [17, 29.4], [18.6, 31.2]); bank(k, [22.6, 20.6], [25, 20.2]); bank(k, [11, 25], [13.4, 25.4]); bank(k, [9.4, 41.2], [12.2, 41]); bank(k, [24, 36.4], [26.4, 36.8]); silo(k, 25.8, 0, 14.6, 1.5, 4.6, 0xc8d0cc); campfire(k, [16, 0.05, 41.6], true); for (const [x, yaw] of [[14.2, Math.PI / 2], [17.8, -Math.PI / 2]] as const) bench(k, [x, 0, 41.6], yaw); sledge(k, 13.4, 0, 45, 2.2, "wood"); k.box("rubble", 21.6, -0.1, 22.6, 3, 0.9, 2, { tint: 0x4a4a50, bevel: 0.2 }); drift(k, 21.6, 0.72, 22.6, 1.1, 0.18);
  poles(k, land, [[-24.6, 0], [-24.6, 26], [-23.6, 50]], { h: 7.5 }); patch(k, 0, 0.02, 47, 2, 3); for (const x of [-26, -10, 10, 18, 26]) drift(k, x, 0, 55, k.rand(1.2, 2.2), 0.4);
}
/** A semaphore: `on` at danger, or not. */
function signal(k: Kit, x: number, z: number, on: 0 | 1) { k.box("wood", x, 0, z, 0.24, 7, 0.24, { tint: 0xf4ece0, bevel: 0.02 }); k.box("wood", x, 0, z, 0.27, 1.2, 0.27, { solid: false, tint: 0x2a2e30, bevel: 0.02 }); k.cyl("plating", x, 7, z, 0.12, 0.02, 0.5, 8, { solid: false, tint: 0xa83028 }); beam(k, paint("enamel", 0xc83a2e), [x, 6.4, z + 0.16], [x - 1.5, on ? 6.4 : 5.5, z + 0.16], 0.05, 0.3); beam(k, paint("enamel", 0xf4ece0), [x - 1.0, on ? 6.4 : 5.8, z + 0.19], [x - 1.18, on ? 6.4 : 5.7, z + 0.19], 0.05, 0.31); k.box("enamel", x + 0.22, 6.0, z, 0.2, 0.34, 0.2, { solid: false, tint: IRON }); k.box(on ? "neonRose" : "lampTeal", x + 0.22, 6.08, z + 0.11, 0.12, 0.14, 0.02, { solid: false, bevel: 0 }); pole(k, paint("enamel", 0x8a8f92), [x + 0.18, 0, z], [x + 0.18, 6.8, z], 0.02); }
function snowman(k: Kit, x: number, z: number, scarf: number) { const y = land.y(x, z); for (const [h, r] of [[-0.1, 0.62], [0.72, 0.44], [1.36, 0.29]] as const) { k.dome("snow", x, y + h + r * 0.8, z, r, 1, 0xffffff, r > 0.5); k.cyl("snow", x, y + h, z, r * 0.62, r, r * 0.8, 20, { caps: false, solid: false }); } k.cyl("cloth", x, y + 1.36, z, 0.31, 0.28, 0.13, 14, { solid: false, tint: scarf }); k.box("cloth", x + 0.2, y + 0.85, z - 0.34, 0.13, 0.55, 0.06, { solid: false, bevel: 0.01, tint: scarf }); k.cyl("rubber", x, y + 1.8, z, 0.3, 0.3, 0.04, 14, { solid: false, tint: 0x2a2a2e }); k.cyl("rubber", x, y + 1.82, z, 0.19, 0.18, 0.34, 14, { solid: false, tint: 0x2a2a2e }); k.cyl("paint", x, y + 1.6, z - 0.26, 0.045, 0.005, 0.3, 7, { pitch: -Math.PI / 2, solid: false, tint: 0xe8782a }); }
/** Felled pines in a stack you can climb, `rows` high. */
function logs(k: Kit, x: number, z: number, long: number, rows: number) { const y = land.sit(x, z, long / 2) - 0.05, r = 0.3; for (let j = 0; j < rows; j++) for (let i = 0; i < rows + 1 - j; i++) { const u = x + (i - (rows - j) / 2) * r * 2.02, h = y + r + j * r * 1.75; k.cyl("bark", u, h, z - long / 2 + k.rand(-0.2, 0.2), r, r * 0.94, long, 9, { pitch: Math.PI / 2, tint: k.pick([0xd8b898, 0xc8a888, 0xe0c4a4]) }); } k.slab("snow", x - 0.4, x + 0.4, y + r * 2 + (rows - 1) * r * 1.75 - 0.03, y + r * 2 + (rows - 1) * r * 1.75 + 0.1, z - long * 0.4, z + long * 0.35, { solid: false, bevel: 0.06 }); }

function woods(k: Kit) {
  for (const [x, z, h] of [[28.4, 1.4, 11], [28.4, 7.4, 13], [27.8, 19.4, 10], [23.6, 24.6, 12], [28.6, 28.4, 12], [25.4, 31.6, 9], [22.4, 40, 11], [27.4, 41, 13], [24.2, 47, 10], [19.6, 50.4, 12], [-28.6, 22, 11], [-27.4, 33, 12], [-24.6, 44, 10], [-28.2, 48, 13], [-19.4, 52, 11], [-29, 1.6, 12]] as const) pine(k, land.at(x, z), { h, snow: true });
  for (let i = 0; i < 34; i++) { const s = i % 2 ? 1 : -1, x = s * k.rand(SIDE + 2, SIDE + 26), z = k.rand(2, END + 14); pine(k, land.at(x, z), { h: k.rand(9, 15), snow: true }); } for (let i = 0; i < 12; i++) { const x = k.rand(-SIDE, SIDE), z = END + k.rand(6, 24); pine(k, land.at(x, z), { h: k.rand(9, 14), snow: true }); }
}
/** The signal gantry: a way over both trains, out in the open. */
const GANTRY = 7, GZ = 23.4;
function gantry(k: Kit) {
  bridge(k, [-7.6, GANTRY, GZ], [7.8, GANTRY, GZ], { kind: "steel", w: 1.5, tint: 0x3f5058 }); for (const x of [-7.6, 7.8]) for (const e of [-0.65, 0.65]) k.box("enamel", x, DOCK, GZ + e, 0.2, GANTRY - DOCK - 0.1, 0.2, { tint: 0x3f5058, bevel: 0.02 });
  for (const [x, hue] of [[-4.4, 0], [4.4, 1]] as const) { k.box("enamel", x, GANTRY, GZ - 0.85, 0.18, 2.6, 0.18, { tint: 0xf4ece0, bevel: 0.02 }); k.box("enamel", x - 0.6, GANTRY + 2.1, GZ - 0.98, 1.3, 0.28, 0.05, { solid: false, bevel: 0, tint: 0xc83a2e }); k.box("enamel", x - 0.95, GANTRY + 2.1, GZ - 0.99, 0.16, 0.28, 0.06, { solid: false, bevel: 0, tint: 0xf4ece0 }); k.box(hue ? "neonRose" : "lampTeal", x + 0.15, GANTRY + 2.12, GZ - 0.96, 0.16, 0.2, 0.04, { solid: false, bevel: 0 }); }
  k.slab("snow", -7.4, -5, GANTRY, GANTRY + 0.06, GZ - 0.6, GZ + 0.2, { solid: false, bevel: 0.03 });
  // up from the goods side
  stairs(k, 8.6, DOCK, GZ - 9.4, "z+", 1.2, GANTRY - DOCK, { kind: "iron", rails: [1, -1], run: 8.4 }); landing(k, 7.7, 9.3, GANTRY, GZ - 1, GZ + 0.8, { rails: ["x1", "z1"], legs: DOCK });
}

function middle(k: Kit) {
  land.build(k); trains(k, plan); station(k, plan);
  // tunnels at both ends, blocked by the snow
  const m = paint("blocks", 0xd8d4d0); for (const s of [-1, 1]) {
    const z = s * (END + 0.6); k.wall(m.surf, "x", z, -13, 13, -0.5, 8.6, 1.2, [-4.4, 4.4].map((at) => ({ at, w: 4.6, h: 5.9, sill: 0.5 })), { tint: m.tint, draw: { min: [0, -0.018, 0], max: [0, 0.018, 0] } }); k.slab("limewash", -13.3, 13.3, 8.6, 8.95, z - 0.8, z + 0.8, { tint: STONE }); k.slab("snow", -13.2, 13.2, 8.94, 9.12, z - 0.7, z + 0.7, { solid: false, bevel: 0.07 }); const f: Face = { k, side: s > 0 ? "z-" : "z+", at: s * END };
    for (const x of [-4.4, 4.4]) { k.arch(m.surf, "x", z, x, 4.6, 3.6, 5.95, 1.2, 0, m.tint); for (let i = 0; i <= 12; i++) { const t = (Math.PI * i) / 12, r = 2.48; if (i) k.box("limewash", x + Math.cos(t) * r, 3.4 + Math.sin(t) * r * 0.82, s * (END - 0.03), 0.36, 0.62, 0.14, { roll: t - Math.PI / 2, solid: false, bevel: 0.03, tint: i % 2 ? STONE : 0xcfc4b8 }); } for (const e of [-1, 1]) k.slab(m.surf, x + e * 2.3 - 0.2, x + e * 2.3 + 0.2, -0.3, 6, z, z + s * 9, { bevel: 0, tint: 0x6a6460, draw: { max: [0, -0.035, 0] } }); k.slab(m.surf, x - 2.4, x + 2.4, 5.7, 6, z, z + s * 9, { bevel: 0, tint: 0x5a5450 }); k.slab("rubber", x - 2.5, x + 2.5, -0.3, 6, z + s * 9, z + s * 9.3, { bevel: 0, tint: 0x111111, draw: { max: [0, 0.015, 0] } }); bank(k, [x - 1.6, s * (END - 1.2)], [x + 1.7, s * (END - 1.4)], 0, 1.3, 1.8); }
    for (const x of [-12, 0, 12]) k.box(m.surf, x, -0.3, s * (END - 0.25), 1.3, 9.1, 0.7, { tint: 0xc8c4c0, bevel: 0.04 }); icicles(f, -2, 2, 8.6, 0.1); icicles(f, -11, -7, 8.6, 0.1); icicles(f, 7, 11, 8.6, 0.1);
  }
  for (const s of [-1, 1]) { k.clip(Math.min(s * SIDE, s * (SIDE + 3)), Math.max(s * SIDE, s * (SIDE + 3)), -2, 31, -END - 3, END + 3); k.clip(-SIDE - 3, SIDE + 3, -2, 31, Math.min(s * (END - 0.1), s * (END + 3)), Math.max(s * (END - 0.1), s * (END + 3))); } k.clip(-SIDE - 3, SIDE + 3, 30, 31, -END - 3, END + 3);
}

// ---------------------------------------------------------------- bots
function fights(p: Built, b: Built) {
  plan.guard(p.windows.flat()); plan.guard(p.doors[1]!.slice(0, 1)); plan.guard(b.windows[1]!, { every: 2, marksman: true });
  plan.row(DOCK, {}, [-9.4, 23.8, -7.6, 23.4], [-11.2, 32.4, -9.2, 32.2], [-13.4, 19.2, -13.2, 16.6], [8.6, 16.6, 10, 16.4], [-10.6, 15, -9, 14], [11, 14.6, 10, 12.6]);
  plan.row(0, {}, [-1.4, 9.6, 1, 9.4], [1.2, 19, -0.8, 18.8], [-0.6, 28.4, 1.4, 28], [0.8, 39, -1, 38.8], [-23.6, 10.4, -25.4, 10], [-26.8, 24.4, -24.4, 24], [-16.6, 23, -14.2, 23], [12.4, 26.4, 14.4, 26], [23.8, 21.8, 21.6, 21.4], [18.6, 31.6, 20, 30], [10.8, 42.2, 8.4, 42], [25.4, 38, 23, 37.6], [24.6, 10, 22.9, 9], [-23.2, 39.2, -24.8, 38.4]);
  plan.row(GANTRY, { marksman: true }, [-2, GZ + 0.2, -2, GZ - 0.3], [3, GZ + 0.2, 3, GZ - 0.3]);
}
const mirror = (l: V3[]): V3[] => [...l, ...l.map((p) => plan.twinOf(p)).reverse()];
const mood = lit("highNoon", 1.0, { exposure: 0.56, fogTint: [0.94, 1, 1.08], saturation: 1.08 });
const coldhalt: MapPlan = {
  id: "coldhalt", ...mood, sound: { music: "quarry", bed: "dunes" },
  bounds: { min: [-SIDE - 0.5, -1.6, -END - 0.5], max: [SIDE + 0.5, 19, END + 0.5] },
  wide: { cell: 0.6, roof: 14, reach: 1.25, snipers: 3 }, uniform: { enemy: 0xc04428, friend: 0x2a6a98 },
  lanes: plan.lanes(
    mirror([[-16, 0, 47], [-9.4, 0, 44.4], [-9.4, DOCK, 36], [-9.4, DOCK, 27], [-9.2, DOCK, 16], [-9.2, DOCK, 6]]),
    mirror([[-14, 0, 47], [-9.4, 0, 44.4], [-9.4, DOCK, 36], [-8, DOCK, 26], [-4.9, 1.46, 25.9], [-4.9, 1.46, 15], [-4.9, 1.46, 5]]),
    mirror([[-18, 0, 47], [-24, 0, 42], [-25, 0, 30], [-25, 0, 18], [-25, 0, 6]]),
    mirror([[-10, 0, 47], [0, 0, 46], [0, 0, 36], [-0.6, 0, 24], [0.8, 0, 14], [0, 0, 5]]),
    mirror([[12, 0, 47], [7.8, 0, 40], [7.8, 0, 30], [7.8, DOCK, 22], [12, DOCK, 16.6], [16.5, DOCK, 11], [16.5, DOCK, 4]]),
    mirror([[18, 0, 46], [22, 0, 38], [23.8, 0, 28.6], [22.8, 0, 22.4], [25.2, 0, 11.4], [26.2, 0, 4]]),
  ),
  spawns: plan.spawns([[-19, 0, 45], [-16, 0, 48], [-13, 0, 46], [-15.6, 0, 43.4], [13.4, 0, 48], [16.4, 0, 47], [19, 0, 45], [21.4, 0, 48.4]]),
  posts: plan.posts, menu: { pos: [9.5, 8.2, 38], look: [-6, 5.4, 0] },
  ambience: [{ cue: "engine", at: [4.4, 2, 40], radius: 16, gain: 0.4 }, { cue: "engine", at: [-4.4, 2, -40], radius: 16, gain: 0.4 }, { cue: "wind", at: [0, 12, 0], radius: 60, gain: 0.4 }],
  build: (k) => plan.build(k, half, middle),
};
export default coldhalt;
