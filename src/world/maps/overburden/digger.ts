/** The bucket-wheel excavator, drawn round its own middle with its tracks on y 0: wheel boom toward -z, discharge boom toward +z. You run it end to end. */
import { redrawn, sketch } from "./gear";
import type { Kit } from "../../kit";
import { around, beam, paint, pole, prism, unseen, type Rect, type V3 } from "../../parts/forms";
import type { Plan } from "../../parts/plan";
import { trussTower } from "../../parts/steel";
import { landing, rail, stairs, takeoff } from "../../parts/ways";

import { placed } from "../../parts/mesh";
import { write } from "../../parts/odds";
import { bucketWheel, counterweight, engineRoom, hoist, machineBox, track, winch, type Case } from "./works";

export const RED = 0xc24a30, PALE = 0xe4ddce, DARK = 0x4a4c50;
/** Heights: the ring deck, the main deck, the house roof, the bench its booms reach. Then where the booms start, level off and stop, and where the bank begins. */
export const RING = 5, MAIN = 9, HOUSE = 13.6, BANK = 13, ROOT = 13, LEVEL = 60, TIP = 72, SHORE = 74.6;
const red = paint("shipPaint", RED), pale = paint("shipPaint", PALE), dark = paint("shipPaint", DARK);

/** Open girder under a deck, from `a` to `b`: chords, posts and braces. */
function girder(k: Kit, a: V3, b: V3, w: number, deep: number, m = red, bay = 4) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.round(L / bay)), P = (t: number, e: number, d: number): V3 => [a[0] + (b[0] - a[0]) * t + e * w / 2, a[1] + (b[1] - a[1]) * t - d, a[2] + (b[2] - a[2]) * t];
  for (const e of [-1, 1]) { beam(k, m, P(0, e, 0.1), P(1, e, 0.1), 0.26, 0.34); beam(k, m, P(0, e * 0.7, deep), P(1, e * 0.7, deep), 0.24, 0.24); for (let i = 0; i < n; i++) { beam(k, m, P(i / n, e, 0.2), P((i + 0.5) / n, e * 0.7, deep), 0.14); beam(k, m, P((i + 0.5) / n, e * 0.7, deep), P((i + 1) / n, e, 0.2), 0.14); } }
  for (let i = 0; i <= n; i++) { beam(k, m, P(i / n, -1, 0.25), P(i / n, 1, 0.25), 0.12, 0.16); if (i < n) beam(k, m, P((i + 0.5) / n, -0.7, deep), P((i + 0.5) / n, 0.7, deep), 0.12); }
}
/** A plain solid box, drawn as what it is: `size` stands on `at`. */
const cased = (k: Kit, kind: Case, at: V3, size: V3, tint: number, was: () => void) => redrawn(k, was, (g) => placed(g, at, 0, () => machineBox(g, kind, ...size, tint)));
/** A track you could park a house on. */
const crawler = (k: Kit, x: number, z: number) => redrawn(k, () => plainTrack(k, x, z), (g) => track(g, x, z));
function plainTrack(k: Kit, x: number, z: number) {
  const W = 3.2, L = 13, H = 2.5; k.box("plating", x, 0.25, z, W * 0.7, H - 0.5, L - 1.4, { tint: 0x6a5a50, bevel: 0.1 }); k.box("shipPaint", x, H * 0.62, z, W * 0.76, 0.5, L * 0.62, { tint: RED, bevel: 0.06, solid: false });
  unseen(k, () => { k.box("plating", x, 0, z, W, H, L - 2, { bevel: 0 }); k.box("plating", x, 0.7, z, W, H - 1.4, L, { bevel: 0 }); });
  const n = 13; for (let i = 0; i < n; i++) { const u = z - L / 2 + 1.2 + ((L - 2.4) * i) / (n - 1); for (const y of [0, H - 0.22]) k.box("plating", x, y, u, W, 0.24, 0.86, { solid: false, bevel: 0.03, tint: 0x5e5650 }); }
  for (const e of [-1, 1]) for (const a of [0.5, 0, -0.5]) k.box("plating", x, H / 2 - 0.12 + Math.sin(a * 1.9) * 1.02, z + e * (L / 2 - 1.25 + Math.cos(a * 1.9) * 1.12), W, 0.24, 0.9, { solid: false, bevel: 0.03, tint: 0x5e5650, pitch: e * (Math.PI / 2 - a * 1.9) });
  for (let i = 0; i < 5; i++) for (const e of [-1, 1]) k.cyl("plating", x + e * W * 0.36, 0.75, z - 4 + i * 2, 0.62, 0.62, 0.12, 14, { roll: -Math.PI / 2, solid: false, tint: 0x3f3a38 });
}
/** The wheel, its hub on `x, y, z`, turning about x: a ring you can stand in, with buckets round it. */
const wheel = (k: Kit, x: number, y: number, z: number, r: number) => redrawn(k, () => plainWheel(k, x, y, z, r), (g) => bucketWheel(g, x, y, z, r));
function plainWheel(k: Kit, x: number, y: number, z: number, r: number) {
  const n = 16, w = 2.1, at = (i: number, q: number, u: number): V3 => { const a = (i / n) * Math.PI * 2; return [x + u, y + Math.sin(a) * q, z + Math.cos(a) * q]; };
  for (let i = 0; i < n; i++) {
    for (const u of [-w / 2, w / 2]) { beam(k, red, at(i, r, u), at(i + 1, r, u), 0.22, 0.7); if (i % 2 === 0) beam(k, red, at(i, 1, u * 0.7), at(i, r, u), 0.2, 0.3); beam(k, red, at(i, r * 0.55, u * 0.85), at(i + 1, r * 0.55, u * 0.85), 0.14, 0.2); }
    const [, b, c] = at(i + 0.5, r, 0), a = ((i + 0.5) / n) * Math.PI * 2; k.box("plating", x, b - 0.14, c, w, 0.28, 2.55, { pitch: -a - Math.PI / 2 + Math.PI, tint: 0x7a6e66, bevel: 0 });
    if (i % 2 === 0) { const [, p, q] = at(i, r + 0.55, 0); k.box("plating", x, p - 0.65, q, w * 0.95, 1.3, 1.1, { pitch: -a, tint: 0x8a7466, bevel: 0.08 }); for (const e of [-0.7, 0, 0.7]) { const [, s, t] = at(i - 0.24, r + 1.15, 0); k.box("plating", x + e, s - 0.12, t, 0.22, 0.24, 0.6, { pitch: -a + 0.5, solid: false, tint: 0xb0a8a0, bevel: 0.03 }); } }
  }
  k.cyl("shipPaint", x - 1.9, y, z, 1.3, 1.3, 3.8, 20, { roll: -Math.PI / 2, tint: PALE }); k.cyl("plating", x - 2.05, y, z, 0.6, 0.6, 4.1, 14, { roll: -Math.PI / 2, solid: false, tint: 0x5a5450 });
}

export function digger(k: Kit, plan: Plan) {
  // tracks, and the frame that stands on them. You can run straight through underneath
  for (const x of [-9.2, 9.2]) for (const z of [-8.5, 8.5]) crawler(k, x, z);
  for (const x of [-9.2, 9.2]) { k.box("shipPaint", x, 2.4, 0, 1.6, RING - 2.65, 22, { tint: RED, bevel: 0.08, draw: { min: [0, 0.035, 0] } }); for (const z of [-8.5, 8.5]) k.box("shipPaint", x, 2.3, z, 2.4, RING - 2.6, 3, { tint: RED, bevel: 0.08, draw: { min: [0, 0.035, 0] } }); }
  for (const z of [-8.5, 0, 8.5]) k.box("shipPaint", 0, RING - 1.3, z, 18, 1.05, 1.5, { tint: RED, bevel: 0.06 });
  for (const x of [-4.5, 4.5]) for (const z of [-9, 0, 9]) { k.box("lampCool", x, RING - 1.42, z, 0.9, 0.08, 0.3, { solid: false, bevel: 0 }); k.lamp([x, 1.8, z], 0xffe6c0, 60, 13); }
  for (const s of [-1, 1]) for (const e of [-1, 1]) { k.box("lampCool", s * 6.6, MAIN - 0.62, e * 6.6, 0.8, 0.08, 0.3, { solid: false, bevel: 0 }); k.lamp([s * 7.2, RING + 1.8, e * 7.2], 0xffe6c0, 24, 9); }
  // the ring deck, round the bearing the whole thing turns on
  landing(k, -10.4, 10.4, RING, -10.4, 10.4, { tint: RED }); k.cyl("shipPaint", 0, RING, 0, 5.2, 5.2, MAIN - RING - 0.5, 28, { tint: PALE }); k.cyl("plating", 0, RING + 0.4, 0, 5.6, 5.6, 0.5, 28, { solid: false, tint: 0x6a625c }); for (let i = 0; i < 28; i++) { const a = (i / 28) * 6.2832; k.box("plating", Math.cos(a) * 5.65, RING + 0.42, Math.sin(a) * 5.65, 0.16, 0.46, 0.3, { yaw: -a, solid: false, bevel: 0, tint: 0x8a8078 }); }
  for (const s of [1, -1] as const) plan.at({ yaw: s > 0 ? 0 : Math.PI }, () => {
    // up from the ground to the ring, along the outside of the tracks; then on up through the main deck
    stairs(k, 12, 0, -1.6, "z+", 2.3, RING, { kind: "iron", rails: [1, -1] }); landing(k, 10.4, 13.2, RING, 5.5, 8.6, { rails: ["x1", "z1"], tint: RED }); rail(k, [10.4, RING, -10.4], [10.4, RING, 5.5]); rail(k, [10.4, RING, 8.6], [10.4, RING, 10.4]); for (const z of [5.7, 8.4]) k.box("shipPaint", 13, 0, z, 0.2, RING - 0.1, 0.2, { tint: DARK, bevel: 0 });
    rail(k, [-10.4, RING, 10.36], [10.4, RING, 10.36]); for (const x of [-2.6, 2.6]) cased(k, x > 0 ? "engine" : "switch", [x, RING, 8.9], [1.5, 1.15, 1], x > 0 ? 0xd0a040 : 0x5c7a80, () => k.box("plating", x, RING, 8.9, 1.5, 1.15, 1, { tint: 0x5c7a80, bevel: 0.05 }));
    stairs(k, 8.1, RING, -7.6, "z+", 2.2, MAIN - RING, { kind: "iron", rails: [-1] });
    plan.post([4.4, RING, 8.9], [6.6, RING, 9.2]); plan.post([-4.4, RING, 9], [0, RING, 9.3]);
  });
  // the main deck
  const wells: Rect[] = [[6.95, 9.3, -7.4, -1.9], [-9.3, -6.95, 1.9, 7.4]]; for (const [a, b, c, d] of around([-10.4, 10.4, -ROOT, ROOT], wells)) { k.slab("tread", a, b, MAIN - 0.1, MAIN, c, d, { bevel: 0, tint: 0xe8ddd0 }); k.slab("shipPaint", a, b, MAIN - 0.5, MAIN - 0.1, c, d, { bevel: 0, tint: RED }); }
  for (const s of [1, -1] as const) plan.at({ yaw: s > 0 ? 0 : Math.PI }, () => {
    rail(k, [6.95, MAIN, -7.4], [6.95, MAIN, -1.9]); rail(k, [6.95, MAIN, -7.4], [9.3, MAIN, -7.4]); rail(k, [10.36, MAIN, -ROOT], [10.36, MAIN, ROOT]); for (const e of [-1, 1]) rail(k, [e * 2.2, MAIN, ROOT - 0.04], [e * 10.4, MAIN, ROOT - 0.04]);
    cased(k, "engine", [5.6, MAIN, 11.4], [2.6, 1.15, 1.2], 0x5c8a80, () => k.box("shipPaint", 5.6, MAIN, 11.4, 2.6, 1.15, 1.2, { tint: 0x5c7a80, bevel: 0.05 })); cased(k, "switch", [-5.4, MAIN, 11.6], [1.8, 2, 1.4], PALE, () => { k.box("shipPaint", -5.4, MAIN, 11.6, 1.8, 2, 1.4, { tint: PALE, bevel: 0.05 }); k.box("plating", -5.4, MAIN + 0.3, 12.32, 1.3, 1.3, 0.04, { solid: false, bevel: 0, tint: 0x3a4044 }); });
    // the way up onto the house
    stairs(k, -8.7, MAIN, 0.4 - 7.6, "z+", 2, HOUSE - MAIN - 0.0, { kind: "iron", rails: [-1, 1] }); landing(k, -9.8, -6, HOUSE, -0.7, 1.4, { rails: ["x0", "z1"], tint: RED, draw: { max: [0, 0.018, 0] } });
    plan.post([5.6, MAIN, 9.9], [3.4, MAIN, 11.6]); plan.post([-3.6, MAIN, 9.6], [-1.2, MAIN, 12.2], { marksman: true }); 
  });
  // the machine house: a hall you run through, with the drums that wind the booms up and down
  const W = 6, Z = 8; for (const e of [-1, 1]) { k.wall("corrugated", "x", e * Z, -W, W, MAIN, HOUSE - 0.2, 0.2, [{ at: 0, w: 2.6, h: 2.7 }], { tint: PALE }); k.wall("corrugated", "z", e * W, -Z, Z, MAIN, HOUSE - 0.2, 0.2, [{ at: e * -4.2, w: 2, h: 2.5 }, { at: e * 3.6, w: 2.6, h: 1.3, sill: 1 }], { tint: PALE }); for (const c of [-1, 1]) k.box("shipPaint", e * W, MAIN, c * Z, 0.36, HOUSE - MAIN - 0.2, 0.36, { tint: RED, bevel: 0.03 }); k.box("shipPaint", 0, MAIN + 2.75, e * (Z + 0.12), 3, 0.24, 0.16, { solid: false, tint: RED }); for (const g of [-1, 1]) k.box("shipPaint", g * 1.42, MAIN, e * (Z + 0.08), 0.18, 2.75, 0.14, { solid: false, tint: RED }); }
  k.slab("shipPaint", -W - 0.3, W + 0.3, HOUSE - 0.24, HOUSE, -Z - 0.3, Z + 0.3, { tint: PALE, bevel: 0.04 }); k.slab("chequer", -W, W, HOUSE, HOUSE + 0.012, -Z, Z, { solid: false, bevel: 0 });
  for (const [x, z] of [[3.6, -2], [-3.6, 2]] as const) redrawn(k, () => { k.cyl("plating", x - 1.4, MAIN + 1.05, z, 0.85, 0.85, 2.8, 18, { roll: -Math.PI / 2, tint: 0x6a625c }); for (const e of [-1.45, 1.35]) k.cyl("shipPaint", x + e, MAIN + 1.05, z, 1.1, 1.1, 0.12, 20, { roll: -Math.PI / 2, solid: false, tint: 0xd0a040 }); k.box("shipPaint", x, MAIN, z, 2.2, 0.5, 1.1, { tint: DARK }); }, (g) => winch(g, x, MAIN + 1.05, z, MAIN, HOUSE - 0.24));
  sketch(k, (g) => { for (const yaw of [0, Math.PI]) placed(g, [0, 0, 0], yaw, () => engineRoom(g, MAIN, HOUSE - 0.24)); hoist(g, HOUSE - 0.24, Z - 0.1, -2.2); });
  // what they call it, down both sides of its house
  sketch(k, (g) => { for (const e of [-1, 1]) for (const [dx, tint] of [[0.105, 0x3a2a24], [0.112, RED]] as const) write(g, "DORIS", [e * (W + dx), MAIN + 3.35 - (dx > 0.11 ? 0 : 0.05), e * -0.35 + (dx > 0.11 ? 0 : 0.05)], [0, 0, -e], [0, 1, 0], 1.35, tint, { middle: true, thick: 0.22 }); });
  for (const z of [-4.5, 4.5]) { k.box("lampCool", 0, HOUSE - 0.34, z, 1.6, 0.06, 0.14, { solid: false, bevel: 0 }); k.lamp([0, HOUSE - 1.7, z], 0xffe8c0, 26, 10); }
  // rails round the roof, open where the stairs come up; boxes to fight from
  for (const s of [1, -1] as const) plan.at({ yaw: s > 0 ? 0 : Math.PI }, () => { rail(k, [-W - 0.2, HOUSE, 1.4], [-W - 0.2, HOUSE, Z + 0.2]); rail(k, [-W - 0.2, HOUSE, -Z - 0.2], [-W - 0.2, HOUSE, -0.7]); for (const e of [-1, 1]) rail(k, [e * 1.6, HOUSE, Z + 0.2], [e * (W + 0.2), HOUSE, Z + 0.2]); cased(k, "air", [3.6, HOUSE, 6.2], [2.2, 1.1, 1.2], PALE, () => { k.box("shipPaint", 3.6, HOUSE, 6.2, 2.2, 1.1, 1.2, { tint: PALE, bevel: 0.05 }); k.box("plating", 3.6, HOUSE + 0.2, 6.82, 1.8, 0.7, 0.04, { solid: false, bevel: 0, tint: 0x3a4044 }); }); plan.post([3.6, HOUSE, 4.6], [1.9, HOUSE, 6.6], { marksman: true }); });
  // the mast: stairs inside, a deck at the top, and the frame the stays hang from
  const crow = trussTower(k, 0, HOUSE, 0, 4, { w: 5, rise: 3, tint: RED }), PEAK = 42; for (const e of [-1, 1]) for (const f of [-1, 1]) pole(k, red, [e * 5.4, HOUSE, f * 5], [e * 1.1, PEAK, 0], 0.26, true, 10); for (const y of [30, 36]) { const t = (y - HOUSE) / (PEAK - HOUSE), a = 5.4 - 4.3 * t, b = 5 * (1 - t); for (const e of [-1, 1]) { beam(k, red, [e * a, y, -b], [e * a, y, b], 0.2); beam(k, red, [-a, y, e * b], [a, y, e * b], 0.2); } } k.box("shipPaint", 0, PEAK - 0.4, 0, 3.4, 0.4, 1.6, { tint: RED, bevel: 0.05 }); prism(k, red, "x", -1.7, 1.7, [[-0.8, PEAK], [0.8, PEAK], [0, PEAK + 1.5]]); k.box("lampAmber", 0, PEAK + 1.4, 0, 0.3, 0.4, 0.3, { solid: false }); for (const e of [-1, 1]) k.box("shipPaint", e * 1.75, crow, 0, 0.12, 1.1, 2.4, { tint: PALE, bevel: 0 });
  // stays out to the ends of the booms
  for (const s of [1, -1]) for (const e of [-1, 1]) { pole(k, dark, [e * 1.4, PEAK, 0], [e * 1.5, BANK + 0.4, s * LEVEL], 0.09, false, 6); pole(k, dark, [e * 1.4, PEAK, 0], s > 0 ? [e * 1.5, 12, 48] : [e * 1.5, 11, -36], 0.09, false, 6); }
  // the two booms: the same deck to run on, dressed differently
  for (const s of [1, -1] as const) plan.at({ yaw: s > 0 ? 0 : Math.PI }, () => {
    const w = 3.4, rise = BANK - MAIN, y = (z: number) => MAIN + rise * Math.min(1, (z - ROOT) / (LEVEL - ROOT)), body = s > 0 ? pale : red;
    const deck = (z0: number, z1: number) => { const L = Math.hypot(z1 - z0, y(z1) - y(z0)); k.box("tread", 0, (y(z0) + y(z1)) / 2 - 0.12, (z0 + z1) / 2, w, 0.12, L, { pitch: -Math.asin((y(z1) - y(z0)) / L), bevel: 0, tint: 0xe8ddd0 }); }; deck(ROOT - 0.02, LEVEL); deck(LEVEL - 0.02, TIP);
    girder(k, [0, MAIN, ROOT], [0, BANK, LEVEL], w, 3, body, 4.4); girder(k, [0, BANK, LEVEL], [0, BANK, TIP], w, 2.2, body, 4);
    // rails with gaps in them, so you can drop off to either side
    for (const e of [-1, 1]) for (const [a, b] of [[ROOT, 24], [27, 38], [41, 52], [55, LEVEL], [LEVEL, TIP - 2.4]] as const) rail(k, [e * (w / 2 - 0.05), y(a), a], [e * (w / 2 - 0.05), y(b), b], "iron", s > 0 ? 0x6a7074 : DARK);
    takeoff(k, [-1.5, TIP - 0.12], [1.5, TIP - 0.12], BANK);
    // motors and switch boxes, one side then the other: something to duck behind every ten metres
    for (const [i, z] of [21, 33, 45, 56].entries()) { const e = i % 2 ? 1 : -1; cased(k, i % 2 ? "switch" : "engine", [e * 0.95, y(z) - 0.09, z], [1.3, 1.27, 1.7], i % 2 ? 0x5c7a80 : 0xd0a040, () => { k.box("shipPaint", e * 0.95, y(z) - 0.12, z, 1.3, 1.3, 1.7, { tint: i % 2 ? 0x5c7a80 : 0xd0a040, bevel: 0.05 }); for (const q of [-0.5, 0, 0.5]) k.box("plating", e * 0.95, y(z) + 0.2, z + q, 1.34, 0.6, 0.08, { solid: false, bevel: 0, tint: 0x3a4044 }); }); plan.post([e * 0.95, y(z - 1.6), z - 1.6], [-e * 0.6, y(z - 1), z - 0.9], i === 3 ? { marksman: true } : {}); }
    // steel arches over the middle of the pale one, with sheeting where the rain would get at the belt
    if (s > 0) for (const [a, b] of [[27.4, 37.6]] as const) { for (let z = a; z <= b + 0.1; z += (b - a) / 4) { for (const e of [-1, 1]) k.box("shipPaint", e * (w / 2 + 0.05), y(z) - 0.1, z, 0.14, 2.7, 0.14, { tint: PALE, bevel: 0 }); } const L = Math.hypot(b - a, y(b) - y(a)), pitch = -Math.asin((y(b) - y(a)) / L), m = (a + b) / 2; k.box("corrugated", 0, y(m) + 2.5, m, w + 0.5, 0.1, L + 0.5, { pitch, bevel: 0, tint: 0xd8dcd8 }); }
    // the bank it reaches for
    for (let i = 0; i < 3; i++) k.slab("concrete", -3.6, 3.6, BANK - 1.6, BANK + 0.06, SHORE + i * 2.7, SHORE + i * 2.7 + 2.66, { bevel: 0.03, tint: 0xd8d0c4 }); takeoff(k, [-1.5, SHORE + 0.12], [1.5, SHORE + 0.12], BANK + 0.06);
  });
  // wheel, and the ladder of plates that carries it
  wheel(k, 4.6, BANK - 0.5, -65, 6); beam(k, red, [1.7, BANK - 0.6, -52], [3, BANK + 0.6, -65], 0.5, 1.2, true); k.box("shipPaint", 2.2, BANK - 0.9, -65, 1.4, 0.9, 1.6, { tint: RED });
  // the pale boom ends in a chute; over the deck hangs the counterweight on an arm of its own
  k.cyl("plating", 0, BANK - 4.6, TIP - 4, 0.8, 1.5, 3.6, 12, { solid: false, caps: false, tint: 0x8a7a6e }); girder(k, [0, 25.4, 3.4], [0, 23.7, 25], 3, 2, red, 3.6); k.box("tread", 0, 24.47, 14.2, 3, 0.12, 21.7, { pitch: Math.asin(1.7 / 21.66), bevel: 0, tint: 0xe8ddd0 }); redrawn(k, () => k.box("concrete", 0, 19.4, 27, 5.6, 4.2, 4, { tint: 0xc8c4bc, bevel: 0.08 }), (g) => counterweight(g, 0, 19.4, 27, 5.6, 4.2, 4)); k.box("shipPaint", 0, 23.5, 27, 5.8, 0.14, 4.2, { tint: RED }); for (const e of [-1, 1]) pole(k, dark, [e * 1.2, PEAK, 0], [e * 1.4, 23.7, 25], 0.08, false, 6); for (const e of [-1, 1]) cased(k, e > 0 ? "air" : "switch", [e * 2, 23.64, 27], [1.2, 1, 0.8], 0x8a8e92, () => k.box("enamel", e * 2, 23.64, 27, 1.2, 1, 0.8, { tint: DARK, bevel: 0.03 }));
}
