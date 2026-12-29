import type { Kit } from "../../kit";
import { beam, paint, pole, unseen, type V2, type V3 } from "../../parts/forms";
import { lathe } from "../../parts/hand";
import { place } from "../../parts/plan";
import { landing, rail, stairs } from "../../parts/ways";
import { Pen, brick, chance, floor, hue, paintOn, wall } from "./draw";
import { STEEL, beacon, bogie, bolts, cabin, cabinet, leg, tractor, winch } from "./gear";
import { machine, sheds } from "../../parts/machine";
import { slung } from "../../parts/hung";
import { CAN_H, FT40, rod } from "../../steelwork";
import { drawBox, openTop, type Box } from "./box";

/** What stands in a container port: boxes, cranes, lorries and the lamps over them. */
export type S = 1 | -1;
const show = { solid: false, bevel: 0 } as const, plain = (tint: number) => paint("paint", tint);
export const SODIUM = 0xffa24a, WHITE = 0xd4e6ff;

/** Steel stair in a frame, `levels` flights of `rise`. Its foot is at the near end (local -z) and it turns back on itself. `exits` names a floor and the side its landing opens on. */
export function stairTower(k: Kit, x: number, z: number, yaw: number, levels: number, rise: number, tint: number, exits: [level: number, side: "x0" | "x1" | "end"][]) {
  const w = 3, run = rise * 1.42, deep = 1.5, half = run / 2 + deep, lane = w / 4, h = w / 2, t = plain(tint);
  place(k, { x, z, yaw }, () => {
    for (const a of [-1, 1]) for (const b of [-1, 1]) { k.box("paint", a * h, 0, b * half, 0.16, rise * levels + 1.05, 0.16, { tint, bevel: 0.01 }); k.box("concrete", a * h, -0.05, b * half, 0.5, 0.2, 0.5, { solid: false, tint: 0xc8c0b8 }); }
    for (let i = 0; i < levels; i++) {
      const Y = rise * i, up = i % 2 ? -1 : 1, top = Y + rise, open = (e: string) => exits.some(([l, side]) => l === i + 1 && side === e), z0 = (up * run) / 2, z1 = up * half;
      stairs(k, up * -lane, Y, -z0, up > 0 ? "z+" : "z-", w / 2 - 0.1, rise, { kind: "iron", rails: [1, -1] });
      landing(k, -h, h, top, Math.min(z0, z1), Math.max(z0, z1), { rails: [...(open("x0") ? [] : ["x0"] as const), ...(open("x1") ? [] : ["x1"] as const), ...(open("end") ? [] : [up > 0 ? "z1" : "z0"] as const)] });
      if (i === levels - 1) rail(k, [up * 0.04, top, z0], [up * h, top, z0], "iron");
      for (const a of [-1, 1]) { beam(k, t, [a * h, Y + 0.1, -half], [a * h, top, half], 0.07); beam(k, t, [a * h, top - 0.1, -half], [a * h, top - 0.1, half], 0.12, 0.18); beam(k, t, [-h, top - 0.1, a * half], [h, top - 0.1, a * half], 0.12, 0.18); }
    }
  });
}

/** Sodium floods on a mast. Two heads throw along `yaw` and back. */
export function mast(k: Kit, x: number, z: number, h: number, yaw: number, power: number, hex = SODIUM) {
  k.cyl("paint", x, 0, z, 0.24, 0.12, h, 10, { tint: 0x8a9296 }); k.cyl("concrete", x, -0.05, z, 0.62, 0.55, 0.65, 14, { tint: 0xd0ccc4 }); const s = Math.sin(yaw), c = Math.cos(yaw), lamp = hex === SODIUM ? "lampAmber" : "lampCool"; k.box("paint", x, h - 0.1, z, 2.6, 0.12, 0.12, { ...show, yaw, tint: 0x5a6266 });
  const p = new Pen(k, "paint"), grey = hue(0x7a8286), f = wall(x + Math.sin(yaw) * 0.21, 0.6, z + Math.cos(yaw) * 0.21, yaw); brick(p, x, 0.6, z, 0.62, 0.05, 0.62, grey, "y"); for (const a of [-1, 1]) for (const b of [-1, 1]) bolts(p, floor(x + a * 0.25, 0.65, z + b * 0.25), 0, 0, 0, 1, 0, STEEL, 0.03); p.boss(f, -0.09, 0.09, 0.35, 0.85, 0, 0.04, grey); p.stud(f, 0.05, 0.6, 0.014, 0.04, 0.05, hue(0x202020), 6); p.boss(f, -0.11, 0.11, 1.15, 1.4, 0, 0.035, hue(0xe8e4d8)); paintOn(p, f, `${10 + Math.floor(chance(x, z, 4) * 80)}`, 0, 1.21, 0.13, hue(0x202428), { middle: true, lift: 0.038 });
  for (const e of [-1, 1]) { for (const u of [-0.9, 0, 0.9]) { const p: V3 = [x + c * u + s * e * 0.22, h, z - s * u + c * e * 0.22]; k.box("paint", p[0], p[1], p[2], 0.6, 0.42, 0.24, { ...show, yaw: yaw + (e < 0 ? Math.PI : 0), pitch: 0.6, tint: 0x3a4146 }); k.box(lamp, p[0] + s * e * 0.09, p[1] - 0.02, p[2] + c * e * 0.09, 0.5, 0.32, 0.14, { ...show, yaw: yaw + (e < 0 ? Math.PI : 0), pitch: 0.6 }); } k.lamp([x + s * e * 2.2, h - 0.6, z + c * e * 2.2], hex, power, 46); }
}
/** A flood fixed under something, looking down. */
export function under(k: Kit, x: number, y: number, z: number, power: number, radius: number, hex = SODIUM) { k.box("paint", x, y - 0.16, z, 0.9, 0.16, 0.5, { ...show, tint: 0x3a4146 }); k.box(hex === SODIUM ? "lampAmber" : "lampCool", x, y - 0.2, z, 0.76, 0.05, 0.38, show); k.lamp([x, y - 1, z], hex, power, radius); }

/** Yard tractor and trailer, 15 m long, its nose at local +z. The bed is at 1.2, and `load` puts something on it. Under what's drawn stand the plain blocks that stop feet and bullets. */
export function lorry(k: Kit, x: number, z: number, yaw: number, tint: number, load?: (k: Kit) => void) {
  place(k, { x, z, yaw }, () => {
    k.slab("paint", -1.2, 1.2, 1.02, 1.2, -7.4, 5, { tint: 0x33393d, bevel: 0 }); for (const e of [-1, 1]) k.slab("paint", e * 0.5 - 0.1, e * 0.5 + 0.1, 0.72, 1.02, -7.2, 5.6, { tint: 0x3f474c, bevel: 0 });
    unseen(k, () => { for (const zz of [-6.2, -4.9, 2.9, 4.2]) for (const e of [-1, 1]) k.box("tyre", e * 1.0, 0, zz, 0.36, 1.02, 0.9); k.box("paint", 0, 0.62, 6.75, 2.36, 1.1, 2.3, { tint, bevel: 0.08 }); k.box("paint", 0, 1.7, 6.7, 2.3, 1.35, 2.1, { tint, bevel: 0.14 }); });
    tractor(k, tint, !!load, 100 + Math.floor(chance(x, z) * 899)); load?.(k);
  });
}

export interface CraneLook { main: number; dark: number; shell: number }
/** The two leg lines, the middle of its boom, and the heights of its walks. */
export const CRANE = { water: -30.5, land: -14, z: 27, half: 5, portal: 8.5, boom: 17, tip: -52, tail: 5, house: [-11.5, -2.5] as V2, box: { x: -25.5, y: 3.7, z: 28 } };
/** Ship-to-shore crane. Stairs up the land side, a walk across the portal, and a boom you can run from over the ship to over the stacks. */
export function crane(k: Kit, s: S, look: CraneLook) {
  const { water, land, z: Z, half, portal, boom, tip, tail, house: [h0, h1] } = CRANE, m = plain(look.main), t = { tint: look.main }, dark = { tint: look.dark }, zc = s * Z, W = 1.75, legs: V3[] = [];
  for (const x of [water, land]) {
    for (const e of [-1, 1]) { const z = s * Z + e * half; legs.push([x, 0, z]); k.box("paint", x, 1.2, z, 1.1, boom - 1.8, 1.1, { ...t, bevel: 0.05 }); unseen(k, () => k.box("paint", x, 0.3, z, 0.95, 0.95, 5, { ...dark, bevel: 0.06 })); bogie(k, x, 0.3, z, look.dark); leg(k, x, 1.2, z, 1.1, look.main, `${s > 0 ? "S" : "N"}${x === water ? 1 : 2}`, -e); }
    k.slab("paint", x - 0.42, x + 0.42, 3.4, 4.3, zc - half, zc + half, { ...t, bevel: 0.04 }); k.slab("paint", x - 0.6, x + 0.6, boom - 1.15, boom - 0.12, zc - half - 0.6, zc + half + 0.6, { ...t, bevel: 0.05 });
    for (const e of [-1, 1]) beam(k, m, [x, 4.3, zc + e * half], [x, boom - 1.2, zc - e * half], 0.28);
  }
  for (const e of [-1, 1]) { k.slab("paint", water, land, portal - 0.95, portal - 0.08, zc + e * half - 0.4, zc + e * half + 0.4, { ...t, bevel: 0.04 }); beam(k, m, [water, portal, zc + e * half], [land, boom - 1.2, zc + e * half], 0.3); }
  // portal walk, and the way to it from the stairs
  const pz = zc - s * half, stairZ = s * (Z + half + 3.2); k.slab("tread", water + 0.6, land - 0.6, portal - 0.08, portal, pz - 1.1, pz + 1.1, { bevel: 0 }); rail(k, [water + 0.6, portal, pz - s * 1.06], [land - 0.6, portal, pz - s * 1.06]); rail(k, [water + 0.6, portal, pz + s * 1.06], [-21.1, portal, pz + s * 1.06]); rail(k, [-19.4, portal, pz + s * 1.06], [land - 0.6, portal, pz + s * 1.06]); for (const x of [water + 0.62, land - 0.62]) for (const e of [-1, 1]) rail(k, [x, portal, pz + e * 0.55], [x, portal, pz + e * 1.06]); block(k, -24.5, portal, pz - s * 0.55, 1.6, 1.05, 0.7, look.dark, "BRAKES"); block(k, -17, portal, pz - s * 0.6, 1.2, 1.05, 0.6, look.dark, "LAMPS");
  const a = pz + s * 1.1, b = stairZ - s * 1.5; k.slab("tread", -21.1, -19.4, portal - 0.08, portal, a, b, { bevel: 0 }); for (const x of [-21.06, -19.44]) rail(k, [x, portal, a], [x, portal, b]);
  stairTower(k, -17.6, stairZ, -Math.PI / 2, 6, boom / 6, look.dark, [[3, s > 0 ? "x0" : "x1"], [6, s > 0 ? "x0" : "x1"]]);
  const c = zc + s * W; k.slab("tread", -15.6, -14, boom - 0.1, boom, c, b, { bevel: 0 }); for (const x of [-15.56, -14.04]) rail(k, [x, boom, c], [x, boom, b]);

  // the boom: two girders with a deck over them
  k.slab("tread", tip, tail, boom - 0.1, boom, zc - W, zc + W, { bevel: 0 }); for (const e of [-1, 1]) { k.slab("paint", tip, tail, boom - 1.0, boom - 0.1, zc + e * 1.3 - 0.28, zc + e * 1.3 + 0.28, { ...t, bevel: 0.03 }); k.slab("paint", tip, tail, boom - 0.12, boom + 0.16, zc + e * W - 0.05, zc + e * W + 0.05, { ...show, tint: look.dark }); }
  const out = zc - s * W, back = zc + s * W, runs = (z: number, gaps: V2[]) => { let from = tip; for (const [p, q] of [...gaps, [tail, tail] as V2]) { rail(k, [from, boom, z], [p, boom, z], "iron", look.dark); from = q; } }; runs(out, [[-46.5, -44.5], [-34, -32], [h0, h1], [1.4, 3.4]]); runs(back, [[-41, -39], [-15.56, -14.04], [h0, h1]]); rail(k, [tip, boom, zc - W], [tip, boom, zc - 0.8], "iron", look.dark); rail(k, [tip, boom, zc + 0.8], [tip, boom, zc + W], "iron", look.dark); for (const e of [-1, 1]) rail(k, [tail, boom, zc + e * 0.8], [tail, boom, zc + e * W], "iron", look.dark);
  for (const [x, e] of [[-48.6, 1], [-41.5, -1], [-34.8, 1], [-23.5, -1], [-18.6, 1]] as const) { if (x === -41.5 || x === -23.5) { unseen(k, () => k.box("paint", x, boom, zc + e * s * 0.95, 1.5, 1.08, 1.2, dark)); winch(k, x, boom, zc + e * s * 0.95, 1.5, 1.08, 1.1, "x", look.dark); } else block(k, x, boom, zc + e * s * 0.95, 1.5, 1.08, 1.2, look.dark, x === -34.8 ? "HOIST" : x < -40 ? "LUFF" : "TROLLEY"); }
  // machinery house, open at both ends, with a roof to hold
  const H = 3, wide = 2.6, shell = { tint: look.shell }; k.slab("tread", h0, h1, boom - 0.12, boom + 0.004, zc - wide, zc + wide, { bevel: 0 }); for (const x of [h0 + 0.08, h1 - 0.08]) k.wall("corrugated", "z", x, zc - wide, zc + wide, boom, boom + H, 0.16, [{ at: zc, w: 1.9, h: 2.35 }], shell); for (const e of [-1, 1]) k.wall("corrugated", "x", zc + e * (wide - 0.08), h0, h1, boom, boom + H, 0.16, [{ at: (h0 + h1) / 2, w: 2, h: 1.1, sill: 0.95 }], shell); k.slab("paint", h0 - 0.2, h1 + 0.2, boom + H, boom + H + 0.16, zc - wide - 0.2, zc + wide + 0.2, { tint: look.main, bevel: 0.03 });
  for (const e of [-1, 1]) { k.slab("paint", h0, h1, boom + 2.55, boom + 2.95, zc + e * wide - 0.03, zc + e * wide + 0.03, { ...show, tint: look.main }); } block(k, h0 + 1.7, boom + H + 0.16, zc - s * 1.5, 1.7, 0.95, 1.1, 0xb8bcb8); block(k, h1 - 1.9, boom + H + 0.16, zc + s * 1.4, 1.5, 0.95, 1.2, 0xb8bcb8); unseen(k, () => k.cyl("paint", h0 + 2.2, boom + 0.75, zc + s * 1.55, 0.55, 0.55, 1.9, 18, { roll: -Math.PI / 2, tint: look.dark })); winch(k, h0 + 2.95, boom, zc + s * 1.55, 2.5, 1.36, 1.1, "x", look.dark); block(k, h1 - 1.4, boom, zc - s * 1.9, 1.3, 1.9, 0.7, 0x7a8a80, "DANGER"); k.box("lampWarm", (h0 + h1) / 2, boom + 2.9, zc, 1.6, 0.05, 0.16, show); k.lamp([(h0 + h1) / 2, boom + 2.2, zc], 0xffd0a0, 26, 9);
  // A-frame over the legs, its stays, and a ledge at the peak for whoever gets up there
  const top = 27.5, ax = -23.5; for (const [x, , z] of legs) beam(k, m, [x, boom, z], [ax, top, zc + Math.sign(z - zc) * 1.9], 0.5); k.slab("paint", ax - 0.9, ax + 0.9, top - 0.1, top + 0.3, zc - 2.6, zc + 2.6, { ...t, bevel: 0.04 }); for (const e of [-1, 1]) { rod(k, [ax, top, zc + e * 1.6], [tip + 3, boom + 0.1, zc + e * 1.6], 0.07, 0x59636a); rod(k, [ax, top, zc + e * 1.6], [-37, boom + 0.1, zc + e * 1.6], 0.07, 0x59636a); rod(k, [ax, top, zc + e * 1.6], [tail - 1, boom + 0.1, zc + e * 1.6], 0.07, 0x59636a); beacon(k, ax, top + 0.3, zc + e * 2.4, "neonRose", 0.12); } beacon(k, tip + 0.15, boom + 1.02, zc, "neonRose", 0.1);
  // trolley and driver's cab. What hangs from it is `lifted`
  const { x: bx, y: by, z: bz } = CRANE.box; k.box("paint", bx, boom - 1.35, zc, 3.4, 0.3, 3, { ...show, ...dark }); unseen(k, () => k.box("paint", bx - 3.2, boom - 3.6, zc, 1.9, 2.2, 1.9, { tint: 0xe8e4d8, bevel: 0 })); cabin(k, bx - 3.2, boom - 3.6, zc, 1.9, 2.2, 1.9, 0xe8e4d8);
  const sy = by + CAN_H + 0.35; unseen(k, () => { k.box("paint", bx, sy - 0.28, s * bz, 1.6, 0.42, 12, { ...show, tint: 0xe0b030 }); for (const e of [-1, 1]) for (const f of [-1, 1]) rod(k, [bx + e * 1.0, boom - 1.3, zc + f * 1.1], [bx + e * 0.6, sy, s * bz + f * 2], 0.025, 0x2a2e30); });
}
const ROPE = (k: Kit) => (a: V3, b: V3, sling: boolean) => rod(k, a, b, sling ? 0.02 : 0.025, sling ? 0x8a8f90 : 0x2a2e30), FOUR = [[-1, -1], [-1, 1], [1, -1], [1, 1]] as const;
/** Flakes of rust, let go all along both bottom edges of a box as it's knocked. */
const rusts = (k: Kit, x: number, y: number, z: number, bells: number[]) => machine(k, 3, [-1, 1].flatMap((e) => [-4.5, -1.5, 1.5, 4.5].map((d) => sheds([x + e * 1.1, y - 0.05, z + d], [0, 0, 1], 1.4))), { bells, cue: null, spread: { speed: 30, dust: 0xa8623c } });
/** The box that crane was holding when the whistle went, locked to its beam, on four long ropes. Only drawn: `crane` has its shape. */
export function lifted(k: Kit, s: S, b: Box) {
  const { box: { x, y, z }, boom, z: Z } = CRANE, top = boom - 1.3, sy = y + CAN_H + 0.35;
  rusts(k, x, y, s * z, slung(k, [x, top, s * z], { load: () => { drawBox(k, b); k.box("paint", x, sy - 0.28, s * z, 1.6, 0.42, 12, { ...show, tint: 0xe0b030 }); }, up: FOUR.map(([e, f]) => [[x + e, top, s * Z + f * 1.1], [x + e * 0.6, sy, s * z + f * 2]]), rope: ROPE(k) }));
}
/** The open box in the middle, that people run through: it hangs in slings from a beam with its lights on, and the beam from the yard crane at `top`. */
export function lastLift(k: Kit, x: number, y: number, z: number, top: number) {
  const rim = y + CAN_H + 0.12; rusts(k, x, y - 0.1, z, slung(k, [x, top, z], {
    load: () => openTop(k, x, y, z, FT40, 0xd8dcd4, "LAST LIFT"), beam: { y: rim + 1.2, draw: () => { k.box("paint", x, rim + 1, z, 1.6, 0.4, 11.6, { ...show, tint: 0xe0b030 }); k.box("lampWarm", x, rim + 0.95, z, 0.3, 0.05, 6, show); } },
    down: FOUR.map(([e, f]) => [[x + e * 0.7, rim + 1.1, z + f * 5.6], [x + e * 1.15, rim - 0.15, z + f * 6]]), up: FOUR.map(([e, f]) => [[x + e * 0.9, top, z + f * 1.2], [x + e * 0.6, rim + 1.3, z + f * 2]]), rope: ROPE(k),
  }));
}
/** Bollard for a hawser. */
export function bollard(k: Kit, x: number, z: number) {
  unseen(k, () => { k.cyl("paint", x, 0, z, 0.32, 0.24, 0.5, 14, { tint: 0xd8a830 }); k.cyl("paint", x, 0.5, z, 0.4, 0.34, 0.16, 14, { tint: 0x33393d }); }); const worn = hue(0x7a8286), gold = hue(0xd8a830), dark = hue(0x33393d);
  lathe(k, "paint", [x, 0, z], [[0.46, 0], [0.46, 0.05], [0.31, 0.06], [0.25, 0.18], [0.25, 0.4], [0.36, 0.5], [0.41, 0.56], [0.39, 0.62], [0.26, 0.67], [0, 0.69]], { seg: 18, tint: (_, j) => (j < 3 ? gold : j < 6 ? worn : dark) }); const p = new Pen(k, "paint"); for (let i = 0; i < 6; i++) p.stud(floor(x, 0.05, z), Math.cos(i * 1.047) * 0.39, Math.sin(i * 1.047) * 0.39, 0.028, 0, 0.03, STEEL, 6);
}
/** A steel cabinet over the plain block that stops you. */
export const block = (k: Kit, x: number, y: number, z: number, w: number, h: number, d: number, tint: number, name?: string, s: "paint" | "shipPaint" = "paint") => { unseen(k, () => k.box(s, x, y, z, w, h, d, { tint, bevel: 0 })); cabinet(k, x, y, z, w, h, d, tint, { name }); };
/** Rope in a hanging curve from a bollard to the ship. */
export function hawser(k: Kit, a: V3, b: V3) { const n = 8, sag = Math.hypot(b[0] - a[0], b[2] - a[2]) * 0.07, P = (t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - 4 * t * (1 - t) * sag, a[2] + (b[2] - a[2]) * t]; for (let i = 0; i < n; i++) pole(k, paint("cloth", 0xc8b890), P(i / n), P((i + 1) / n), 0.045, false, 6); }
/** Painted dashes along a line. */
export function dashes(k: Kit, a: V2, b: V2, w: number, dash: number, gap: number, tint: number, y = 0) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), X = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1]); for (let t = 0; t + dash <= L + 0.01; t += dash + gap) { const p = X ? a[0] + Math.sign(b[0] - a[0]) * (t + dash / 2) : a[0], q = X ? a[1] : a[1] + Math.sign(b[1] - a[1]) * (t + dash / 2); k.box("limewash", p, y - 0.01, q, X ? dash : w, 0.018, X ? w : dash, { ...show, tint }); } }
