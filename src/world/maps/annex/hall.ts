/** The long corridor and the bare walls of the rooms off it: paint, signs, doors, pipes. All of it is only looked at. */
import type { Kit } from "../../kit";
import type { Face } from "../../parts/forms";
import { lathe, luck } from "../../parts/hand";
import { mix, noise, rgb, type V2, type V3 } from "../../parts/mesh";
import { shade } from "../../steelwork";
import { box, coat, CREAM, DEEP, hang, on, picture, placed, print, RED, say, STEEL, SUN, TEAL } from "./bits";
import { hullOf, machine } from "../../parts/machine";
import { doorSign, extinguisher, leaf, note, noticeboard, switches, wallClock, wayTo } from "./gear";

/** What a room needs to know about itself to be painted. `x0` is the corridor's side of it and `x1` the far one. */
export interface Walls { name: string; s: 1 | -1; z0: number; z1: number; doors: number[]; windows: number[]; back?: number; /** where the ways through to the rooms at either end are, in x */ low?: number; high?: number; tiled: boolean; paint: number }
const HALL = 2.6, NEAR = 2.9, FAR = 12, TOP = 3.6;
const gap = (at: number | undefined, half: number): V2[] => (at === undefined ? [] : [[at - half, at + half]]);

/** Frame, name and folded-back doors of one way in off the corridor. */
export function doorway(g: Kit, s: 1 | -1, at: number, name: string) {
  const inner = s * (HALL + 0.15), t = 0x2f6266, l = luck([inner, 0, at]); for (const e of [-1, 1]) { box(g, "paint", inner, 0.02, at + e * 0.88, 0.42, 2.48, 0.08, t, 0.01); box(g, "paint", inner, 0.02, at + e * 0.845, 0.1, 2.48, 0.03, shade(t, 0.7)); } box(g, "paint", inner, 2.488, at, 0.42, 0.092, 1.84, t, 0.01); box(g, "paint", inner, 0.0205, at, 0.3, 0.012, 1.68, 0x8d9698);
  hang({ k: g, side: s < 0 ? "x+" : "x-", at: s * HALL }, at, 2.78, (q) => doorSign(q, name)); const room: Face = { k: g, side: s < 0 ? "x-" : "x+", at: s * NEAR }; for (const e of [-1, 1] as const) hang(room, at + e * 1.35, 0, (q) => leaf(q, (s < 0 ? -e : e) as 1 | -1, shade(0x4f8482, l(0.9, 1.08))));
}
/** Steel round a window with no glass left in it. */
export function window(g: Kit, s: 1 | -1, at: number) { const inner = s * (HALL + 0.15), t = 0x3c4a4e; box(g, "paint", inner, 1.02, at, 0.46, 0.07, 2.6, 0x55666a, 0.012); for (const e of [-1, 1]) box(g, "paint", inner, 1.09, at + e * 1.2, 0.4, 1.19, 0.06, t, 0.01); box(g, "paint", inner, 2.27, at, 0.4, 0.06, 2.46, t, 0.01); for (const q of [-1, 1]) { box(g, "rubber", inner + q * 0.06, 1.09, at, 0.03, 0.03, 2.3, 0x222222); } }
/** The way out the far side. */
export function backDoor(g: Kit, s: 1 | -1, at: number) { const t = 0xa8562c; for (const e of [-1, 1]) box(g, "paint", s * 12.15, 0.02, at + e * 0.93, 0.42, 2.5, 0.08, t, 0.01); box(g, "paint", s * 12.15, 2.488, at, 0.42, 0.102, 1.94, t, 0.01); if (s > 0) box(g, "paint", s * 12.15, 0.021, at, 0.3, 0.014, 1.78, 0x8d9698); hang({ k: g, side: s < 0 ? "x+" : "x-", at: s * FAR }, at, 2.78, (q) => doorSign(q, s < 0 ? "TRAINS" : "YARD")); }

/** Paint up to the height of the sills with a stripe over it, or a band of coloured tile, and what hangs on the walls of every room. */
export function room(g: Kit, r: Walls) {
  const { s } = r, near: Face = { k: g, side: s < 0 ? "x-" : "x+", at: s * NEAR }, far: Face = { k: g, side: s < 0 ? "x+" : "x-", at: s * FAR }, lo: Face = { k: g, side: "z+", at: r.z0 < -29 ? -29.92 : r.z0 + 0.12 }, hi: Face = { k: g, side: "z-", at: r.z1 > 29 ? 29.92 : r.z1 - 0.12 }, xa = Math.min(s * NEAR, s * FAR), xb = Math.max(s * NEAR, s * FAR);
  const each: [Face, number, number, V2[]][] = [[near, lo.at, hi.at, r.doors.flatMap((d) => gap(d, 0.92))], [far, lo.at, hi.at, gap(r.back, 0.97)], [lo, xa, xb, gap(r.low, 0.91)], [hi, xa, xb, gap(r.high, 0.91)]];
  for (const [f, a, b, gaps] of each) if (r.tiled) { if (f === near) coat(f, "whiteTile", a, b, 0.02, 1.02, 0xf0f0e8, gaps, { dirt: 0.25, step: 3 }); coat(f, "whiteTile", a, b, 0.02, 0.24, shade(r.paint, 0.75), gaps, { dirt: 0.3, step: 4, out: 0.02 }); if (f === far && s > 0) coat(f, "whiteTile", a, b, 0.02, 2.55, 0xffffff, gaps, { dirt: 0.2, step: 2 }); if (f !== near) coat(f, "whiteTile", a, b, 1.2, 1.5, r.paint, gaps, { dirt: 0.15, step: 4, out: 0.02 }); } else { coat(f, "paint", a, b, 0.02, 1.0, r.paint, gaps, { dirt: 0.42, step: 2 }); coat(f, "paint", a, b, 1.0, 1.045, shade(r.paint, 0.5), gaps, { dirt: 0.2, step: 6 }); coat(f, "paint", a, b, 0.02, 0.16, 0x2a3032, gaps, { dirt: 0.2, step: 6, out: 0.02 }); }
  for (const [f, u] of [[lo, r.low], [hi, r.high]] as const) if (u !== undefined) { for (const e of [-1, 1]) on(f, "paint", u + e * 0.88, 0.02, 0.0, 0.07, 2.5, 0.05, { tint: 0x3c4a4e }); on(f, "paint", u, 2.5, 0, 1.83, 0.07, 0.05, { tint: 0x3c4a4e }); }
  for (const d of r.doors) { const u = d + (d - 2.05 > lo.at + 0.2 && !r.windows.some((w) => Math.abs(w - d + 2.05) < 1.5) ? -2.05 : 2.05); if (u > lo.at + 0.2 && u < hi.at - 0.2) hang(near, u, 1.2, (q) => switches(q, TOP - 1.3)); }
  // wires over the lamps go down one corner
  g.cyl("paint", s * (NEAR + 0.35), TOP - 0.06, lo.at, 0.025, 0.025, hi.at - lo.at, 5, { pitch: Math.PI / 2, solid: false, caps: false, tint: 0x8d9698 });
  const l = luck([s, r.z0, 1]);
  if (r.name === "SECURITY") { hang(near, 23.78, 1.35, (q) => noticeboard(q, l)); hang(lo, -5.6, 2.5, (q) => wallClock(q, 0.2)); eye(g, [-3.6, 3.32, 18.5], 0.9); }
  else if (r.name === "BREAK ROOM") { hang(hi, -5.2, 1.5, (q) => noticeboard(q, l)); hang(hi, -10.6, 2.5, (q) => wallClock(q, 0.2)); hang(lo, -8.4, 1.95, (q) => { box(q, "paint", 0, -0.42, 0.02, 1.3, 0.86, 0.035, 0x6a4c30, 0.006); picture(q, [-0.61, 0.61, -0.39, 0.41], 0.0455, "advertB", 1.1); }); }
  else if (r.name === "SERVERS") { hang(far, 0.2, 1.75, (q) => say(q, "KEEP COLD", 0, 0, 0.012, 0.5, 0x244a50, { mid: true, s: "paint" })); hang(hi, -8.2, 1.5, (q) => note(q, [0, 0, 0.003], l, "DO NOT", "UNPLUG")); trays(g, -6.72, -9.7, 3.6); trays(g, -9.45, -9.7, 3.6); hang(near, -5.4, 0, extinguisher); }
  else if (r.name === "STORES") { hang(far, -17.8, 1.75, (q) => say(q, "STORE 4", 0, 0, 0.012, 0.8, 0x2f5a5c, { mid: true, s: "paint" })); hang(near, -23.6, 1.35, (q) => note(q, [0, 0, 0.003], l, "COUNT IT", "TWICE")); hang(lo, -7, 1.8, (q) => wayTo(q, "TRAINS", 1)); hang(near, -16.2, 0, extinguisher); }
  else if (r.name === "WORKSHOP") { hang(near, 25.1, 0, extinguisher); hang(lo, 5.4, 1.35, (q) => noticeboard(q, l)); hang(hi, 8.6, 1.75, (q) => say(q, "MIND FINGERS", 0, 0, 0.012, 0.45, 0x8a3a28, { mid: true, s: "paint" })); hang(far, 16.4, 2.4, (q) => wallClock(q, 0.2)); }
  else if (r.name === "CONTROL") { hang(hi, 5.6, 1.6, (q) => say(q, "LINE CONTROL", 0, 0, 0.012, 0.42, 0x244a50, { mid: true, s: "paint" })); hang(lo, 8.4, 2.45, (q) => wallClock(q, 0.22)); hang(near, 5.9, 0, extinguisher); hang(far, 12.6, 1.4, (q) => note(q, [0, 0, 0.003], l, "NOTHING", "IS LATE")); }
  else if (r.name === "WASHROOM") { for (const u of [-13.2, -12.1]) hang(far, u, 1.25, dryer); hang(far, -12.65, 1.9, (q) => note(q, [0, 0, 0.003], l, "WASH HANDS", "OR GLOVES")); hang(lo, 5.4, 1.75, (q) => { box(q, "paint", 0, -0.44, 0.02, 1.4, 0.92, 0.035, STEEL, 0.006); picture(q, [-0.66, 0.66, -0.4, 0.44], 0.0455, "advertA", 1.1); }); }
  else { hang(far, -25.9, 2.35, (q) => { box(q, "paint", 0, -0.2, 0.015, 1.5, 0.42, 0.025, SUN, 0.004); say(q, "HOT PIPES", 0, -0.1, 0.0285, 0.2, 0x1a1e20, { mid: true }); }); hot(g, 11.86, 2.95, 0.08, -29.9, -16.3); for (const [y, r2, t] of [[2.95, 0.07, 0xa8432f], [3.18, 0.05, 0x8d9698]] as const) { g.cyl("paint", 11.86, y, -29.9, r2, r2, 13.6, 7, { pitch: Math.PI / 2, solid: false, caps: false, tint: t }); for (const z of [-24.4, -27.4]) g.cyl("paint", 8.54, y, z + (y > 3 ? 0.16 : -0.16), r2, r2, 3.3, 7, { roll: -Math.PI / 2, solid: false, caps: false, tint: t }); for (const z of [-24.4, -27.4]) box(g, "paint", 11.86, y - r2 - 0.025, z + (y > 3 ? 0.16 : -0.16), r2 * 2 + 0.05, r2 * 2 + 0.05, 0.2, shade(t, 0.8), 0.015); for (let z = -29; z < -17; z += 2.6) box(g, "paint", 11.92, y - r2 - 0.02, z, 0.16, r2 * 2 + 0.04, 0.05, 0x4a5256); } hang(near, -21.6, 0, extinguisher); }
}
/** A pipe along z that's full of steam, and lets it out where it's hit. */
function hot(g: Kit, x: number, y: number, r: number, z0: number, z1: number) { machine(g, 5, [], { cue: "steam_hiss", steam: true, hull: hullOf([x - r, y - r, z0], [x + r, y + r, z1]) }); }
/** Tray of wires hung from the ceiling over a row of racks. */
function trays(g: Kit, x: number, z0: number, z1: number) { const L = z1 - z0, m = (z0 + z1) / 2; for (const e of [-0.2, 0.2]) box(g, "paint", x + e, 2.95, m, 0.015, 0.07, L, 0x8d9698); for (let z = z0 + 0.3; z < z1; z += 0.8) box(g, "paint", x, 2.95, z, 0.4, 0.012, 0.03, 0x8d9698); for (const [o, t] of [[-0.12, 0x3a5a7a], [-0.06, 0x2a2c30], [0.0, 0xb08a2c], [0.08, 0x2a2c30], [0.13, 0x8a3428]] as const) box(g, "rubber", x + o, 2.963, m, 0.045, 0.04, L - 0.1, t); for (let z = z0 + 1; z < z1; z += 3) for (const e of [-0.2, 0.2]) box(g, "paint", x + e, 3.0, z, 0.012, 0.6, 0.012, 0x6a7276); }
/** Hand dryer with a chrome nose. */
function dryer(g: Kit) { box(g, "paint", 0, 0, 0.09, 0.28, 0.3, 0.18, 0xd8d8cc, 0.03); lathe(g, "paint", [0, 0.02, 0.16], [[0.03, -0.06], [0.036, 0.03]], { seg: 8, pitch: 0.5, tint: 0xc4ccce }); print(g, [[-0.04, 0.2, 0.1805], [0.04, 0.2, 0.1805], [0.04, 0.23, 0.1805], [-0.04, 0.23, 0.1805]], TEAL, 1.6); }
/** Camera on a bracket, watching the door. */
function eye(g: Kit, p: V3, yaw: number) { box(g, "paint", p[0], p[1] + 0.2, p[2], 0.1, 0.08, 0.1, 0xb8bcb4); box(g, "paint", p[0], p[1] + 0.08, p[2], 0.03, 0.14, 0.03, 0x8d9698); placed(g, p, yaw, () => { box(g, "paint", 0, 0, 0.03, 0.12, 0.11, 0.28, 0xc4c6bc, 0.012); box(g, "paint", 0, 0.11, 0.05, 0.15, 0.015, 0.33, 0xa8aca4); lathe(g, "paint", [0, 0.055, 0.17], [[0.042, 0], [0.042, 0.03], [0.034, 0.03], [0, 0.015]], { seg: 9, pitch: Math.PI / 2, tint: 0x15181a }); print(g, [[0.04, 0.085, 0.171], [0.052, 0.085, 0.171], [0.052, 0.097, 0.171], [0.04, 0.097, 0.171]], 0xff3a28, 2.6); }, { pitch: 0.35 }); }

/** The corridor from end to end. */
export function hall(g: Kit, doors: readonly [V2[], V2[]]) {
  for (const [i, s] of [[0, -1], [1, 1]] as const) {
    const f: Face = { k: g, side: s < 0 ? "x+" : "x-", at: s * HALL }, gaps = doors[i]; coat(f, "paint", -30, 30, 0.2, 0.98, 0x8fb8b0, gaps, { dirt: 0.5, step: 1.5 }); coat(f, "paint", -30, 30, 0.98, 1.05, DEEP, gaps, { dirt: 0.25, step: 4 }); coat(f, "paint", -30, 30, 0.02, 0.21, 0x2a3032, gaps, { dirt: 0.25, step: 4, out: 0.018 });
    // a rail along the wall to keep trolleys off it, bent where one didn't
    const l = luck([s * 3, 0, 0]); let at = -30; for (const [a, b] of [...gaps].sort((p, q) => p[0] - q[0]).concat([[30, 30]])) { const z0 = at + 0.12, z1 = a - 0.12; at = b; if (z1 - z0 < 0.8) continue; const m = (z0 + z1) / 2; box(g, "woodLight", s * (HALL - 0.055), 0.72, m, 0.035, 0.13, z1 - z0, shade(0xa87a50, l(0.85, 1.1)), 0.006); for (let z = z0 + 0.3; z < z1; z += 1.4) box(g, "paint", s * (HALL - 0.02), 0.75, z, 0.04, 0.07, 0.07, 0x5a6266); }
  }
  // the two yellow lines, worn thin where people cut across them
  for (const s of [-1, 1]) for (let i = 0; i < 40; i++) { const z = -30 + i * 1.5, w = noise(i * 0.8 + s * 9, 5), c = rgb(0xe0a42e, 0.55 + 0.55 * noise(i * 0.6, s + 20)), a = z + (w > 0.72 ? 0.25 : 0), b = z + 1.5 - (w < 0.2 ? 0.3 : 0), x = s * 1.66, h = w > 0.8 ? 0.028 : 0.04; g.poly("paint", [[x - h, 0.0245, b], [x + h, 0.0245, b], [x + h, 0.0245, a], [x - h, 0.0245, a]], [0, 1, 0], [[x - h, b], [x + h, b], [x + h, a], [x - h, a]], hex(c), false, false); }
  // pipes under the ceiling, each with its own colour and its joints, hung off the beams
  for (const [x, y, r, t] of [[-2.25, 3.3, 0.09, 0x8f9a98], [-2.02, 3.36, 0.06, 0xa8432f], [2.2, 3.28, 0.12, 0xb8b4a0], [1.9, 3.4, 0.045, 0x3f7a80]] as const) {
    g.cyl("paint", x, y, -30, r, r, 60, 10, { pitch: Math.PI / 2, solid: false, caps: false, tint: t }); const n = r > 0.1 ? 6 : 8; for (let z = -28 + (r < 0.06 ? 1.3 : r < 0.08 ? 2.2 : 0.7); z < 29; z += n) lathe(g, "paint", [x, y, z], [[r, -0.07], [r + 0.018, -0.06], [r + 0.018, 0.06], [r, 0.07]], { seg: 8, pitch: Math.PI / 2, tint: shade(t, 0.72) }); if (r > 0.08) for (let z = -24; z < 28; z += 12) for (const e of [0, 0.16]) lathe(g, "paint", [x, y, z + e], [[r + 0.002, 0], [r + 0.002, 0.1]], { seg: 10, pitch: Math.PI / 2, tint: e ? SUN : TEAL });
  }
  for (let z = -30; z < 30; z += 10) hot(g, -2.02, 3.36, 0.07, z, z + 10);
  for (const [x, w] of [[-2.13, 0.5], [2.08, 0.52]] as const) for (let z = -28; z <= 28; z += 4) { box(g, "paint", x, 3.14 + (x > 0 ? 0 : 0.05), z + 0.09, w, 0.025, 0.05, 0x5a6266); for (const e of [-0.5, 0.5]) box(g, "paint", x + e * w, 3.14, z + 0.09, 0.018, 0.46, 0.018, 0x5a6266); }
  // what's on the walls between the doors
  const west: Face = { k: g, side: "x+", at: -HALL }, east: Face = { k: g, side: "x-", at: HALL }; hang(west, 4.2, 1.95, (q) => wayTo(q, "TRAINS", -1)); hang(west, -23.8, 1.95, (q) => wayTo(q, "TRAINS", 1)); hang(west, 23.5, 1.95, (q) => wayTo(q, "TRAINS", 1)); hang(east, 0, 1.95, (q) => wayTo(q, "YARD", 1)); hang(east, 25, 1.95, (q) => wayTo(q, "YARD", -1)); hang(east, -11, 1.95, (q) => wayTo(q, "YARD", -1));
  for (const [f, z] of [[west, 13.4], [east, 19.2], [east, -16], [west, -11.2]] as const) hang(f, z, 0, extinguisher); hang(west, 18.3, 1.32, (q) => noticeboard(q, luck([9, 0, 18]))); hang(east, 14.4, 1.32, (q) => noticeboard(q, luck([9, 0, 14]))); hang(west, -9.9, 2.35, (q) => wallClock(q, 0.24)); hang(east, 6.0, 2.35, (q) => wallClock(q, 0.24));
  hang(east, -15.0, 1.75, (q) => { box(q, "paint", 0, -0.42, 0.02, 1.3, 0.86, 0.035, 0x3a4448, 0.006); picture(q, [-0.61, 0.61, -0.39, 0.41], 0.0455, "advertB", 1.2); }); hang(west, 2.6, 1.55, (q) => { box(q, "paint", 0, -0.4, 0.09, 0.62, 0.8, 0.18, RED, 0.015); print(q, [[-0.24, -0.05, 0.187], [0.24, -0.05, 0.187], [0.24, 0.32, 0.187], [-0.24, 0.32, 0.187]], 0x2a3a3c, 1.2, "gloss"); say(q, "HOSE", -0.05, -0.24, 0.194, 0.11, CREAM, { mid: true }); box(q, "paint", 0.25, -0.28, 0.19, 0.03, 0.12, 0.02, STEEL); });
}
const hex = (c: V3) => c.reduce((h, v) => (h << 8) | Math.min(255, Math.round(mix(0, 255, Math.min(1, v) ** 0.4545))), 0);
