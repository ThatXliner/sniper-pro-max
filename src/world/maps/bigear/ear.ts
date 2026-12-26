/** The telescope: the dish and what holds it up, the ring you can run round, the towers, and the platform hung between them. */
import type { Kit } from "../../kit";
import { beam, paint, pole, type V2, type V3 } from "../../parts/forms";
import { hash, skin } from "../../parts/mesh";
import type { Plan } from "../../parts/plan";
import { trussTower } from "../../parts/steel";
import { landing, rail, ramp, stairs } from "../../parts/ways";
import { flat } from "../../shapes";
import { DISH, EDGE, TOWERS, WALK, dishY, land } from "./land";
import { tubes } from "../../parts/lamps";

const TAU = Math.PI * 2, SPOKES = 60, HUB = 6, STEP = 4, RINGS = (DISH - HUB) / STEP, STEEL = 0xb8beb8, WHITE = paint("shipPaint", 0xe8e8e0), GREY = paint("shipPaint", 0x8a9296);
/** Heights: the platform's deck, the arm slung under it, and where the catwalks leave the towers. */
export const DECK = 22, ARM = 17, GATE = 24, SPAN = 17, TOP = 46;

/** Panels that are gone: ring from and to, how many spokes round from +x toward +z it starts, how many wide. Mirrored. In some a tree has come up, in some what fell makes a ramp. */
export const HOLES = [[1, 3, 2, 5], [2, 4, 12, 3], [4, 6, 25, 2], [4, 6, 6, 2], [5, 7, 15, 2], [7, 9, 1, 1], [7, 9, 20, 2], [8, 10, 10, 2], [9, 11, 26, 1], [10, 12, 5, 1], [10, 12, 16, 1], [11, 13, 22, 1], [12, 14, 12, 1]] as const;
const spoke = (i: number) => ((i % SPOKES) + SPOKES) % SPOKES, folded = (i: number) => { const s = spoke(i); return s < SPOKES / 2 ? s : SPOKES - 1 - s; };
const gone = (ring: number, i: number) => HOLES.some(([a, b, from, n]) => ring >= a && ring < b && folded(i) >= from && folded(i) < from + n) || (hash(ring * 7.3, folded(i) * 3.1) > 0.965 && ring > 1);
/** A point on the dish, `up` off it. */
export const on = (r: number, turn: number, up = 0): V3 => [Math.cos(turn) * r, dishY(r) + up, Math.sin(turn) * r];
/** The middle of a hole. */
export const hole = (n: number): { r: number; turn: number; wide: number } => { const [a, b, from, w] = HOLES[n]!; return { r: HUB + ((a + b) / 2) * STEP, turn: ((from + w / 2) / SPOKES) * TAU, wide: (w / SPOKES) * TAU * (HUB + ((a + b) / 2) * STEP) }; };

export function dish(k: Kit) {
  const at = (j: number, i: number, up: number): V3 => on(HUB + j * STEP, (i / SPOKES) * TAU, up);
  for (let j = 0; j < RINGS; j++) for (let i = 0; i < SPOKES; i++) {
    if (gone(j, i)) continue; const v = 0.84 + 0.16 * hash(j * 3.7, i * 1.9) - (hash(i, j) > 0.93 ? 0.2 : 0), c = Math.round(v * 246), tint = (c << 16) | (c << 8) | Math.round(c * 0.96);
    flat(k, "limewash", [at(j, i, 0), at(j, i + 1, 0), at(j + 1, i + 1, 0), at(j + 1, i, 0)], tint); flat(k, "limewash", [at(j, i, -0.07), at(j + 1, i, -0.07), at(j + 1, i + 1, -0.07), at(j, i + 1, -0.07)], 0xb4bab4);
    // the gaps between sheets, and a lip wherever the next one is missing
    beam(k, paint("plating", 0x7a807c), at(j, i, 0.012), at(j + 1, i, 0.012), 0.05, 0.03); beam(k, paint("plating", 0x7a807c), at(j, i, 0.012), at(j, i + 1, 0.012), 0.05, 0.03);
    if (gone(j, i + 1)) beam(k, paint("plating", 0x8a7468), at(j, i + 1, 0.02), at(j + 1, i + 1, 0.02), 0.09, 0.16); if (j + 1 < RINGS && gone(j + 1, i)) beam(k, paint("plating", 0x8a7468), at(j + 1, i, 0.02), at(j + 1, i + 1, 0.02), 0.09, 0.16); if (gone(j, i - 1)) beam(k, paint("plating", 0x8a7468), at(j, i, 0.02), at(j + 1, i, 0.02), 0.09, 0.16); if (j === 0 || gone(j - 1, i)) beam(k, paint("plating", 0x8a7468), at(j, i, 0.02), at(j, i + 1, 0.02), 0.09, 0.16);
  }
  // ribs and hoops underneath, and the posts they rest on
  const rust = paint("shipPaint", 0x9a5a40);
  for (let i = 0; i < SPOKES; i += 3) for (let j = 1; j < RINGS; j += 2) { if (gone(j, i) && gone(j, i - 1)) continue; beam(k, rust, at(j, i, -0.09), at(Math.min(RINGS, j + 2), i, -0.09), 0.14, 0.3); }
  for (const [j, n] of [[2, 10], [5, 15], [8, 20], [11, 30]] as const) for (let i = 0; i < n; i++) { const q = ((i + 0.5) * SPOKES) / n; beam(k, rust, at(j, q - SPOKES / n / 2, -0.35), at(j, q + SPOKES / n / 2, -0.35), 0.16, 0.24); if (gone(j, Math.floor(q)) || gone(j - 1, Math.floor(q))) continue; const [x, y, z] = at(j, q, -0.5), foot = land.y(x, z); k.cyl("concrete", x, foot - 0.4, z, 0.55, 0.42, 0.8, 10, { tint: 0xc8c8bc }); k.cyl("plating", x, foot + 0.3, z, 0.15, 0.15, y - foot - 0.28, 8, { tint: 0xa89888 }); }
}
/** Ring wall round the edge, on legs you can duck between. Its top is a road of its own. */
export function ringwalk(k: Kit) {
  const n = 72, P = (r: number, i: number, y: number): V3 => [Math.cos((i / n) * TAU) * r, y, Math.sin((i / n) * TAU) * r], [a, b] = WALK, y = EDGE + 0.06, t = 0.42;
  for (let i = 0; i < n; i++) {
    const c = i % 2 ? 0xe0dccc : 0xd8d4c4; flat(k, "concrete", [P(a, i, y), P(a, i + 1, y), P(b, i + 1, y), P(b, i, y)].reverse(), c); flat(k, "concrete", [P(a, i, y - t), P(a, i + 1, y - t), P(b, i + 1, y - t), P(b, i, y - t)], c); flat(k, "concrete", [P(b, i, y - t), P(b, i, y), P(b, i + 1, y), P(b, i + 1, y - t)], c); flat(k, "concrete", [P(a, i + 1, y - t), P(a, i + 1, y), P(a, i, y), P(a, i, y - t)], c);
    if (i % 3 === 0) for (const r of [a + 0.4, b - 0.4]) { const [x, , z] = P(r, i, 0), foot = land.y(x, z) - 0.4; k.box("concrete", x, foot, z, 0.45, y - t - foot, 0.45, { yaw: (-i / n) * TAU, tint: 0xd0ccbc, bevel: 0.03 }); }
  }
}
/** A shield of spare panels leaning on a frame, for somebody to work behind. */
export function stack(k: Kit, r: number, turn: number, long = 3) {
  const [x, y, z] = on(r, turn), yaw = -turn; k.box("shipPaint", x, y - 0.35, z, 0.5, 1.7, long, { yaw, tint: 0xd8d8cc, bevel: 0.03 }); k.box("plating", x, y + 1.35, z, 0.62, 0.08, long + 0.1, { yaw, tint: 0x8a7468, bevel: 0 }); for (const e of [-0.36, 0.36]) k.box("plating", x - Math.sin(turn) * e * long, y - 0.2, z + Math.cos(turn) * e * long, 0.7, 1.4, 0.1, { yaw, solid: false, bevel: 0, tint: 0x8a7468 });
}

/** Open girder from `a` to `b`: four chords and their bracing. */
export function girder(k: Kit, a: V3, b: V3, w: number, deep: number, m = WHITE, bay = 3.4, bow = 0) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), H = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, sx = -(b[2] - a[2]) / H, sz = (b[0] - a[0]) / H, n = Math.max(1, Math.round(L / bay)), P = (t: number, e: number, low: boolean): V3 => [a[0] + (b[0] - a[0]) * t + (sx * e * w) / 2, a[1] + (b[1] - a[1]) * t - (low ? deep + bow * 4 * t * (1 - t) : 0.1), a[2] + (b[2] - a[2]) * t + (sz * e * w) / 2];
  for (let i = 0; i < n; i++) { const p = i / n, q = (i + 0.5) / n, s = (i + 1) / n; for (const e of [-1, 1]) { beam(k, m, P(p, e, false), P(s, e, false), 0.2, 0.26); beam(k, m, P(p, e, true), P(s, e, true), 0.2, 0.22); beam(k, m, P(p, e, false), P(q, e, true), 0.11); beam(k, m, P(q, e, true), P(s, e, false), 0.11); } beam(k, m, P(q, -1, true), P(q, 1, true), 0.1); beam(k, m, P(p, -1, false), P(p, 1, false), 0.1); }
}
/** A strip of deck between two points at one height. */
const strip = (k: Kit, a: V2, b: V2, y: number, w: number, rails: number[] = []) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = Math.atan2(b[0] - a[0], b[1] - a[1]), sx = Math.cos(yaw), sz = -Math.sin(yaw); k.box("tread", (a[0] + b[0]) / 2, y - 0.1, (a[1] + b[1]) / 2, w, 0.1, L, { yaw, bevel: 0, tint: 0xf0ece4 }); for (const e of rails) { const o = e * (w / 2 - 0.05); rail(k, [a[0] + sx * o, y, a[1] + sz * o], [b[0] + sx * o, y, b[1] + sz * o], "iron", 0xc8ccc4); } };

/** The three-cornered platform and everything that hangs off it. Same on both sides of z = 0. */
export function platform(k: Kit, plan: Plan) {
  const V = [0, 1, 2].map((i): V2 => [Math.cos((i * TAU) / 3) * SPAN, Math.sin((i * TAU) / 3) * SPAN]), lerp = (a: V2, b: V2, t: number): V2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  V.forEach((a, i) => {
    const b = V[(i + 1) % 3]!, f: V3 = [a[0], DECK - 0.1, a[1]], t: V3 = [b[0], DECK - 0.1, b[1]]; strip(k, lerp(a, b, 0.05), lerp(a, b, 0.95), DECK, 3.2); girder(k, f, t, 2.9, 3.4);
    // a rail on the outside with gaps in it to drop from
    const out = (u: number): V3 => { const p = lerp(a, b, u), m = lerp(a, b, 0.5), l = Math.hypot(...m); return [p[0] + (m[0] / l) * 1.55, DECK, p[1] + (m[1] / l) * 1.55]; }; for (const [p, q] of [[0.1, 0.34], [0.44, 0.56], [0.66, 0.9]] as const) rail(k, out(p), out(q), "iron", 0xc8ccc4);
    k.cyl("tread", a[0], DECK - 0.11, a[1], 2.5, 2.5, 0.12, 14, { tint: 0xf0ece4 }); k.cyl("shipPaint", a[0], DECK - 3.6, a[1], 0.5, 0.5, 3.5, 12, { tint: 0xe8e8e0 });
    strip(k, lerp(a, [0, 0], 0.08), lerp(a, [0, 0], 0.7), DECK, 2.6, [-1, 1]); girder(k, f, [0, DECK - 0.1, 0], 2.3, 2.4, GREY);
    // boxes of electronics, big enough for one
    const c = lerp(a, b, 0.5), yaw = Math.atan2(b[0] - a[0], b[1] - a[1]); k.box("shipPaint", c[0], DECK, c[1], 1.1, 1.25, 2.2, { yaw, tint: 0xe0a83c, bevel: 0.05 }); for (const u of [0.24, 0.76]) { const p = lerp(a, b, u); k.box("shipPaint", p[0] * 0.95, DECK, p[1] * 0.95, 0.8, 1.15, 1.3, { yaw, tint: 0x8fa8b0, bevel: 0.05 }); }
  });
  // the hub, with the cabin the receivers are worked from
  k.cyl("tread", 0, DECK - 0.12, 0, 6.4, 6.4, 0.12, 24, { tint: 0xf0ece4 }); k.cyl("shipPaint", 0, DECK - 1, 0, 6.5, 6.5, 0.8, 24, { solid: false, caps: false, tint: 0xd8d8cc }); const W = 2.9; for (const e of [-1, 1]) { k.wall("siding", "x", e * W, -W, W, DECK, DECK + 2.7, 0.16, [{ at: 0, w: 1.7, h: 2.3 }], { tint: 0xe8e4d8 }); k.wall("siding", "z", e * W, -W, W, DECK, DECK + 2.7, 0.16, [{ at: 0, w: e > 0 ? 2.6 : 1.7, h: e > 0 ? 1.2 : 2.3, sill: e > 0 ? 0.95 : 0 }], { tint: 0xe8e4d8 }); }
  k.slab("zinc", -W - 0.4, W + 0.4, DECK + 2.7, DECK + 2.86, -W - 0.4, W + 0.4, { tint: 0xe4e8e4, bevel: 0.02 }); tubes(k, 0, DECK + 2.6, 0, 1.4, 0.06, 0.16, "cool"); k.lamp([0, DECK + 1.4, 0], 0xffe8c8, 18, 7); k.box("shipPaint", 1.6, DECK + 2.86, 0, 1.4, 1, 1.8, { tint: 0x8fa8b0, bevel: 0.05 }); pole(k, WHITE, [-2, DECK + 2.8, 0], [-2, DECK + 8, 0], 0.05); k.box("lampAmber", -2, DECK + 8, 0, 0.2, 0.25, 0.2, { solid: false });
  // down to the arm: a bow of steel that swings under the lot
  k.cyl("shipPaint", 0, ARM + 0.4, 0, 1.4, 1.4, DECK - ARM - 0.6, 18, { tint: 0xd8d8cc }); k.box("tread", 0, ARM - 0.1, 0, 44, 0.1, 3, { bevel: 0, tint: 0xf0ece4 }); girder(k, [-22, ARM - 0.1, 0], [5.6, ARM - 0.1, 0], 2.8, 0.9, WHITE, 3.2, 3.6); girder(k, [5.6, ARM - 0.1, 0], [22, ARM - 0.1, 0], 2.8, 0.9, WHITE, 3.2); for (const e of [-1, 1]) for (const [a, b] of [[-21.9, -19.3], [-17, -3], [3, 6.5], [17.5, 21.9]] as const) rail(k, [a, ARM, e * 1.45], [b, ARM, e * 1.45], "iron", 0xc8ccc4); for (const e of [-1, 1]) rail(k, [e * 21.95, ARM, -1.4], [e * 21.95, ARM, 1.4], "iron", 0xc8ccc4);
  for (const s of [1, -1] as const) { stairs(k, -17.2, ARM, s * 3, "x+", 2.1, DECK - ARM, { kind: "iron", rails: [1, -1] }); landing(k, -19.3, -17.2, ARM, s > 0 ? 1.3 : -4.1, s > 0 ? 4.1 : -1.3, { rails: ["x0", s > 0 ? "z1" : "z0"] }); }
  for (const x of [-14.5, 19.5]) k.box("shipPaint", x, ARM, 0, 1.2, 1.15, 1.4, { tint: 0xe0a83c, bevel: 0.05 });
  // the long needle at one end of it
  k.box("shipPaint", -17, ARM - 4.4, 0, 2, 2.2, 2, { tint: 0xe0a83c, bevel: 0.06 }); for (let i = 0; i < 7; i++) k.cyl("shipPaint", -17, ARM - 4.6 - (i + 1) * 1.9, 0, 0.18 + (6 - i) * 0.09, 0.26 + (6 - i) * 0.09, 1.86, 12, { tint: i % 2 ? 0xd8583a : 0xf0ece0 });
  dome(k); for (const s of [1, -1]) plan.post([0.4, DECK, s * 4.6], [2.4, DECK, s * 4.4], { team: s > 0 ? 0 : 1, marksman: true });
}
/** The great white ball at the other end: a room with a hole in the floor. Drop in from the arm, or hook in at a door. */
export const DOME = { x: 12, y: 11, r: 5.2 };
function dome(k: Kit) {
  const { x, y, r } = DOME, U = 28, E = [-0.62, -0.4, -0.12, 0.16, 0.44, 0.7, 0.95, 1.2], P = (q: number) => Array.from({ length: U }, (_, i) => E.map((e): V3 => [x + Math.cos((-i / U) * TAU) * Math.cos(e) * q, y + Math.sin(e) * q, Math.sin((-i / U) * TAU) * Math.cos(e) * q])), door = (i: number, j: number) => { const a = i % (U / 2); return j >= 1 && j < 4 && (a === 6 || a === 7); };
  skin(k, "paint", P(r), { closed: true, crease: 0.3, tint: 0xfaf8f0, skip: door }); skin(k, "paint", P(r - 0.16), { closed: true, crease: 0.3, flip: true, tint: 0xd8dcd8, skip: door });
  const floor = y - 2.05, n = 24; for (let i = 0; i < n; i++) { const p = (q: number, j: number, h: number): V3 => [x + Math.cos((j / n) * TAU) * q, h, Math.sin((j / n) * TAU) * q], hi = [p(1.7, i, floor), p(1.7, i + 1, floor), p(4.75, i + 1, floor), p(4.75, i, floor)]; flat(k, "tread", [...hi].reverse(), 0xf0ece4); flat(k, "shipPaint", [p(1.7, i, floor - 0.14), p(1.7, i + 1, floor - 0.14), p(4.75, i + 1, floor - 0.14), p(4.75, i, floor - 0.14)], 0xc8c8bc); flat(k, "shipPaint", [p(1.7, i, floor - 0.14), p(1.7, i, floor), p(1.7, i + 1, floor), p(1.7, i + 1, floor - 0.14)].reverse(), 0xe0a83c); }
  for (const s of [1, -1]) { landing(k, x - 1.4, x + 1.4, floor, s > 0 ? 4.4 : -6, s > 0 ? 6 : -4.4, { rails: ["x0", "x1"] }); k.lamp([x + 1.6 * s, y + 1.4, s * 1.4], 0xffe0b0, 30, 8); }
  k.box("shipPaint", x + 3.1, floor, 0, 1.2, 1.3, 2, { tint: 0x8fa8b0, bevel: 0.05 }); k.cyl("shipPaint", x, y + r - 0.6, 0, 1.9, 1.9, ARM - y - r + 0.4, 18, { tint: 0xe0a83c });
}

/** One tower, drawn with the platform away along -x: the concrete, the stair up the back of it, the footbridge out, and the cables both ways. */
export function tower(k: Kit) {
  const c = paint("concrete", 0xe0dccc); k.box("concrete", 0, -1, 0, 9, 1.5, 9, { tint: 0xd0ccbc, bevel: 0.06 }); for (const [a, b, q0, q1] of [[-1, 15, 4.2, 3.8], [15, 31, 3.6, 3.2], [31, TOP, 3, 2.6]] as const) { k.cyl(c.surf, 0, a, 0, (q0 / 2) * 1.41, (q1 / 2) * 1.41, b - a, 4, { yaw: Math.PI / 4, tint: c.tint }); k.box("concrete", 0, b - 0.2, 0, q1 + 0.5, 0.4, q1 + 0.5, { tint: 0xc8c4b4, bevel: 0.04 }); } k.box("shipPaint", 0, TOP + 0.2, 0, 2.2, 0.7, 2.8, { tint: 0xd8583a, bevel: 0.06 }); k.cyl("shipPaint", 0, TOP + 0.9, 0, 1.9, 0.05, 2.6, 4, { yaw: Math.PI / 4, tint: 0xd8583a });
  trussTower(k, 7.4, 0.5, 0, 8, { w: 4.6, rise: (GATE - 0.5) / 8, tint: STEEL }); landing(k, 2.1, 5.15, GATE, -2.6, 2.6, {}); landing(k, -4.6, -2.1, GATE, -2.6, 2.6, {}); for (const e of [-1, 1]) { landing(k, -4.6, 5.15, GATE, e > 0 ? 1.9 : -3.8, e > 0 ? 3.8 : -1.9, { rails: [e > 0 ? "z1" : "z0"] }); beam(k, GREY, [0, GATE - 4, e * 1.7], [0, GATE - 0.2, e * 3.6], 0.2); beam(k, GREY, [-1.7, GATE - 4, e * 1], [-4.4, GATE - 0.2, e * 2.4], 0.2); rail(k, [-4.55, GATE, e * 1.4], [-4.55, GATE, e * 3.75]); }
  // the footbridge out, hung from two cables of its own
  const from = -4.6, to = -(TOWERS[0].x - SPAN - 1.6), n = 14, P = (t: number, e = 0, up = 0): V3 => [from + (to - from) * t, GATE + (DECK - GATE) * t - 4 * t * (1 - t) * 2 + up, e], W = 1.35, L = from - to; for (let i = 0; i < n; i++) { const p = i / n, q = (i + 1) / n; ramp(k, P(p), P(q), W * 2, { m: paint("tread", 0xf0ece4), thick: 0.08, cleats: false }); for (const e of [-W, W]) { rail(k, P(p, e * 0.97), P(q, e * 0.97), "iron", 0xc8ccc4); const hang = (t: number) => P(t, e * 1.25, 1.4 + (2 * t - 1) ** 2 * 6); beam(k, GREY, hang(p), hang(q), 0.07); beam(k, GREY, P(p, e), hang(p), 0.04); } if ((i > 0 && i < 5) || i === 8 || i === 9) { const e = i < 3 || i > 6 ? W : -W, at = P((p + q) / 2, e, 0.05); k.box("corrugated", ...at, L / n - 0.06, 1.95, 0.06, { roll: Math.atan2(P(p)[1] - P(q)[1], L / n), bevel: 0, tint: 0xd8dcd4 }); } if (i % 4 === 2) k.box("shipPaint", ...P((p + q) / 2, i % 8 === 2 ? 0.75 : -0.75, -0.05), 1.7, 1.15, 0.9, { tint: 0xe0a83c, bevel: 0.05 }); }
  // what really holds the platform up, and what holds the tower up against it
  for (const e of [-0.9, -0.3, 0.3, 0.9]) pole(k, paint("shipPaint", 0x5a6064), [-1, TOP + 0.6, e], [-(TOWERS[0].x - SPAN) + 0.6, DECK + 0.2, e], 0.09, false, 6); for (const e of [-1, 1]) { pole(k, paint("shipPaint", 0x5a6064), [1, TOP + 0.6, e * 0.8], [47, 2, e * 2.4], 0.11, false, 6); }
}
