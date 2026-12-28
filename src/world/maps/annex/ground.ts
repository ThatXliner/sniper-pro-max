/** Everything on the ground in Night Shift, inside and out, and why it's there. The floors themselves, which stop you, are in `annex.ts`. */
import type { Kit } from "../../kit";
import { luck } from "../../parts/hand";
import type { V2, V3 } from "../../parts/mesh";
import { CREAM, RED, SUN, TEAL } from "./bits";
import { COFFEE, curve, DAMP, Floor, OIL, RUSTY, SEAM, TAR, UP, WHITE } from "./floors";

/** The tarmac as it's drawn: lighter than the light was baked for, or at night nothing on it could be told apart. */
export const TARMAC = 0xc6c9cc;
const CEMENT = { s: "paint", tint: 0x989488 } as const, OLD = { s: "paint", tint: 0x7a766e } as const, INSIDE = 0.02, NORTH: V2 = [0, 1], SOUTH: V2 = [0, -1];
const rect = (x0: number, x1: number, z0: number, z1: number): V2[] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
/** What feet do to a floor they cross every day. */
const TROD: V3 = [2, 1.95, 1.84], SCUFF: V3 = [0.2, 0.2, 0.22];

/** The tarmac: laid in one go, dug up since, and driven on every night. */
export function yard(g: Kit) {
  const f = new Floor(g, "slab", 0, TARMAC), l = luck([15, 0, 3]);
  // the trench for the cables runs the length of the yard, filled in three goes
  for (const [a, b, by] of [[-43.05, -13, 0.5], [-13, 16.5, 0.62], [16.5, 43.05, 0.46]] as const) { f.patch(rect(20.7, 21.75, a, b), by); for (const x of [20.7, 21.75]) f.line([[x, a], [x, b]], 0.075, TAR, { wobble: 0.3, s: "slab", lift: SEAM }); f.line([[20.7, b], [21.75, b]], 0.075, TAR, { wobble: 0.3, s: "slab", lift: SEAM }); }
  // holes that were filled, and slabs of the old concrete yard that were never covered
  for (const [x0, x1, z0, z1, by, seam] of [[16.7, 20.2, 1.2, 6.4, 1.65, 0.07], [13.5, 16.6, -8.8, -4.2, 0.5, 0.08], [14.3, 19.2, 24.2, 29.2, 1.55, 0.07], [16.4, 20.1, -31.4, -28.6, 0.48, 0.08], [22.3, 24.9, 14.6, 19, 0.52, 0.08], [22, 24.9, -20.4, -15.4, 1.6, 0.07], [-7.6, -2.9, 33.1, 36.7, 0.5, 0.08], [3.4, 9.1, 35.9, 40.4, 1.5, 0.07], [5.4, 10.3, -36.3, -32.4, 0.5, 0.08], [-9.4, -4.8, -41.6, -37.2, 1.5, 0.07]] as const) if (by > 1) f.cast(x0, x1, z0, z1, 0x868278, 2.3); else f.patch(rect(x0, x1, z0, z1), by, seam);
  // a gutter of concrete along the building, a slab at every door, and a course of kerbstones under the far wall
  for (let z = -29; z < 30; z += 2) f.patch(rect(12.34, 12.78, z + 0.012, z + 1.988), l() < 0.3 ? OLD : CEMENT);
  for (const z of [24.6, 2.2, -10.4]) { f.cast(12.8, 14.15, z - 1.3, z + 1.3, CEMENT.tint, 1.3); f.crack(13, z + 0.4, 0.4, 1.3, 0.014); f.hazard([12.93, z - 1.05], [12.93, z + 1.05]); }
  for (let i = 0; i < 43; i++) { const z = -43 + i * 2; if (i % 3 === 0) continue; f.patch(rect(24.93, 25.24, z + 0.02, z + 1.98), l() < 0.4 ? CEMENT : OLD); } for (const s of [-1, 1]) for (let x = -12; x < 24.5; x += 2) f.patch(rect(x + 0.02, x + 1.98, Math.min(s * 43.12, s * 43.43), Math.max(s * 43.12, s * 43.43)), l() < 0.4 ? CEMENT : OLD);

  // wheels: in off the lane and round into a bay, or straight through. They all brake in the same places
  f.tyres([[15.2, 21], [15.1, 27], [14.9, 31.5], [13, 35.2], [9.8, 37.3], [7.9, 39.3], [7.5, 42.2]]); f.tyres([[14.4, 30.8], [12.2, 35.6], [6, 37.7], [0, 37.6], [-5.4, 37.8], [-8.2, 38.6]], { k: 0.8 });
  f.tyres([[16.4, -16], [15.6, -24], [15.1, -31], [12.8, -35.4], [8.6, -37.4], [3.4, -38.3], [2.5, -42.3]]); f.tyres([[14.4, -33.6], [10, -36.9], [4.4, -37.4], [-1.4, -37.7], [-7.2, -39], [-7.5, -42.4]], { k: 0.8 });
  f.tyres([[15.9, 13.5], [16.1, 7], [16.3, 1], [16.5, -4]], { k: 0.7, ends: 3 }); f.tyres([[16.6, -1], [16.5, -5.2], [16.1, -8.8]], { by: [0.2, 0.2, 0.22], ends: 0.7, wide: 0.26 });
  f.tyres([[15.7, 21.6], [16.6, 17.6], [19, 16.2], [22.6, 15.4]], { k: 0.8 }); f.tyres([[16.2, -13], [17, -16.8], [19.4, -17.8], [23.2, -18.4]], { k: 0.8 });
  // somebody had the place to themselves
  f.tyres(Array.from({ length: 10 }, (_, i): V2 => { const a = 0.4 + i * 0.62; return [-7.4 + Math.cos(a) * (1.9 + i * 0.02), -34.2 + Math.sin(a) * (1.9 + i * 0.02)]; }), { by: [0.22, 0.22, 0.25], apart: 1.3, ends: 1 });

  // oil where things stand: under both cars, by the barrels, at the doors of the containers
  for (const [x, z, s] of [[-7.6, 40.5, 1], [9.4, -40.7, -1]] as const) { f.blot(x, z, 0.75, OIL, { stretch: 1.3 }); f.blot(x + s * 1.3, z - s * 0.5, 0.2, OIL); f.drips(curve([[x + s * 0.4, z - s * 1.2], [x + s * 1.2, z - s * 2.6], [x + s * 3.2, z - s * 3.3]], 0.5), OIL, 0.06); }
  for (const [x, z] of [[14.6, 29], [24.4, 12], [14.4, -1.2], [24.4, -12], [14.6, -29.2]] as const) { f.blot(x + (x > 20 ? -0.6 : 0.62), z + 0.4, 0.5, OIL, { stretch: 1.25, yaw: z }); f.blot(x + (x > 20 ? -1.4 : 1.5), z + 0.1, 0.13, OIL); }
  for (const [x, z, r] of [[18.6, 14.9, 0.55], [18.1, -16.6, 0.6], [23, 31, 0.6], [23.2, -30.6, 0.5], [13.4, 33.4, 0.5], [17.1, 8.8, 0.35], [15.2, 17.8, 0.42], [15.5, -20.2, 0.5], [2.6, 40.2, 0.6], [-2.4, -40.6, 0.55]] as const) { f.blot(x, z, r, OIL, { yaw: x, stretch: 1.3 }); f.blot(x + r * 1.5, z + r * 0.8, r * 0.28, OIL); }
  // a container stood here for years: clean where it was, rust where its corners were
  f.blot(18.6, 20.4, 1.6, 1.35, { stretch: 1.5, yaw: Math.PI / 2, core: 0.75 }); for (const x of [17.5, 19.8]) for (const z of [17.7, 23.1]) { f.blot(x, z, 0.32, RUSTY); const u = x < 18 ? 1 : -1, v = z < 20 ? 1 : -1; f.line([[x, z], [x + u * 0.7, z]], 0.1, WHITE, { worn: 0.5 }); f.line([[x, z], [x, z + v * 0.7]], 0.1, WHITE, { worn: 0.5 }); } f.say("B3", 18.65, 23.6, SOUTH, 0.62, 0xa8a494);

  // the lane down the middle, and the edge people keep to
  for (let i = 0; i < 26; i++) { const z = -38 + i * 3; if (i % 9 !== 4) f.line([[16, z], [16, z + 1.7]], 0.15, i % 4 ? WHITE : 0x9a978a, { worn: i % 5 === 2 ? 0.9 : 0.55 }); }
  f.say("SLOW", 14.4, 11.6, SOUTH, 0.55, 0xa8a494, 2); f.say("SLOWER", 14.2, -12.6, NORTH, 0.44, 0xa8a494, 2);
  for (const s of [-1, 1] as const) {
    for (let i = 0; i < 5; i++) f.line([[-10 + i * 5, s * 38.4], [-10 + i * 5, s * 43]], 0.11, WHITE, { worn: 0.6 }); for (let i = 0; i < 4; i++) f.say(`${s > 0 ? i + 1 : i + 5}`, -7.5 + i * 5, s * 38.9, s > 0 ? NORTH : SOUTH, 0.6, 0xa8a494);
    for (let i = 0; i < 6; i++) { const x = -2.2 + i * 0.86; f.line([[x, s * 33.7], [x, s * 35.3]], 0.42, WHITE, { worn: i === 2 ? 0.8 : 0.45 }); }
    f.grate(0, s * 32.5, 7.1, 0.24); f.band([[-3.4, s * 32.2], [3.4, s * 32.2]], 1.4, DAMP, { k: 0.7 }); f.crack(3.7, s * 32.6, s * 0.7, 2.4); f.crack(-3.8, s * 32.5, 3 - s * 0.6, 2);
    // the way over to the trains
    f.band(curve([[-11.9, s * 34], [-8, s * 33], [-3.6, s * 32.7]], 0.7), 1.2, 1.3, { edge: 0.6 }); f.hazard([-11.75, s * 34 - 1.2], [-11.75, s * 34 + 1.2]);
  }
  // keep out from between the doors of the one you can run through
  for (const [a, b] of [[-28.1, -25.5]] as const) { f.line([[17.3, b], [19.8, b], [19.8, a], [17.3, a], [17.3, b]], 0.1, SUN, { worn: 0.5 }); for (const [p, q] of [[[17.3, -26.6], [18.4, -25.5]], [[17.3, -27.7], [19.5, -25.5]], [[17.9, -28.1], [19.8, -26.2]], [[19, -28.1], [19.8, -27.3]]] as [V2, V2][]) f.line([p, q], 0.1, SUN, { worn: 0.6, lift: UP - 0.002 }); }

  for (const z of [9.6, -3.2, 27.6, -25.2]) { f.blot(13.05, z, 0.8, DAMP, { stretch: 1.6, yaw: Math.PI / 2 }); f.grate(12.98, z, 0.34, 0.5); } f.lid(21.2, 9.4, 0.34); f.lid(21.2, -23.2, 0.34); f.lid(15.05, 4.9, 0.3); f.lid(-1.6, 40.6, 0.34);
  for (const [x, z, a, L] of [[16.7, 6.4, 2.4, 2.8], [20.2, 1.2, -0.7, 1.4], [13.3, 9.9, 0.5, 2.6], [16.6, -4.2, 0.9, 3.4], [22, -15.4, 2.2, 2.2], [14.3, 24.2, -2, 2.6], [19.2, 29.2, 0.6, 1.8], [3.4, 40.4, 2.6, 2.4], [9.1, 35.9, -0.6, 2.8], [-2.9, 36.7, 0.8, 2.2], [5.4, -32.4, 2.4, 1.6], [-4.8, -37.2, 0.7, 2.6], [24.6, 22.4, 3.5, 2.6], [24.6, -36, 2.9, 3], [13.6, -34.4, -0.8, 2.4]] as const) f.crack(x, z, a, L, 0.022);
  // it rained this afternoon, and the low spots haven't heard
  for (const [x, z, r, s, a] of [[13.9, 8.9, 0.42, 1.7, 1.4], [22.6, 21.9, 0.55, 1.6, 0.3], [14.4, -26.4, 0.4, 1.5, 0.9], [22.4, -36.6, 0.6, 1.7, -0.4], [-10.4, 37.2, 0.5, 1.6, 0.5], [11, -31.6, 0.42, 1.8, 0.1], [21.3, -9.8, 0.38, 1.9, 1.5]] as const) f.puddle(x, z, r, s, a);
  f.done();
}

/** Tiles of the corridor are this wide, and of the platform. */
const TILE = 0.48;
const tile = (f: Floor, i: number, j: number, by: number | V3, w = 1, d = 1) => f.patch(rect(i * TILE + 0.008, (i + w) * TILE - 0.008, j * TILE + 0.008, (j + d) * TILE - 0.008), by);

export function corridor(g: Kit) {
  const f = new Floor(g, "granite", INSIDE);
  // tiles that were changed when nobody had the right ones
  for (const [i, j, by, w, d] of [[-2, 38, 0.55, 2, 1], [1, 27, 1.6, 1, 2], [-3, 14, 0.6, 1, 1], [1, 9, 1.6, 2, 1], [-1, -6, 0.55, 1, 1], [0, -6, 1.6, 1, 1], [-3, -21, 1.6, 2, 2], [2, -38, 0.55, 1, 2], [-2, -47, 1.6, 1, 1], [1, 49, 0.6, 1, 1]] as const) tile(f, i, j, by, w, d);
  // everybody walks down the middle
  f.band(Array.from({ length: 15 }, (_, i): V2 => [Math.sin(i * 1.7) * 0.28, -28 + i * 4]), 1.7, TROD, { edge: 0.75, k: 0.75, ends: 2 });
  // trolleys, which only ever go to the workshop, the stores and the plant room
  for (const p of [[[-1.6, 2.6], [-0.9, 6], [0.2, 11], [1, 15], [2.5, 17]], [[0.6, -4], [0.1, -8], [-1, -12], [-2.5, -13.4]], [[-0.4, -11], [0.3, -15.6], [1.2, -18.2], [2.5, -19]]] as V2[][]) f.tyres(p, { apart: 0.52, wide: 0.05, by: SCUFF, ends: 0.6 });
  for (const z of [17, 27.4, -19, -27.6]) f.hazard([2.42, z - 0.85], [2.42, z + 0.85], 0.14); for (const z of [21, -13.4, -26]) f.line([[-2.42, z - 0.85], [-2.42, z + 0.85]], 0.08, SUN, { worn: 0.5 });
  // the skylights have let the rain in since they were put in
  for (const [x, z] of [[0.75, 9.3], [-0.6, -14.6]] as const) { f.blot(x * 0.4, z, 1.35, DAMP, { stretch: 1.3, yaw: 1.4, k: 0.8, core: 0.3 }); f.puddle(x, z, 0.34, 1.5, 0.7); f.drips([[x - 1, z - 0.7], [x - 1.2, z + 0.5], [x + 0.7, z + 1.1], [x + 0.2, z - 1.2]], DAMP, 0.07); }
  f.drips([[-2.1, 25], [-2.2, 20.3], [2.15, 5.6], [2.2, 5.2], [2.1, -9], [-2.2, -17.8], [-2.1, -18.1]], RUSTY, 0.09); f.blot(-1.4, 14.2, 0.16, COFFEE); f.drips(curve([[-1.4, 14.2], [-0.9, 13], [-1.6, 11.4]], 0.4), COFFEE, 0.035);
  for (const s of [-1, 1] as const) { f.mat(-1.9, 1.9, Math.min(s * 28.3, s * 29.5), Math.max(s * 28.3, s * 29.5)); f.blot(0, s * 27.4, 0.9, DAMP, { stretch: 1.6, k: 0.5, core: 0.2 }); }
  f.say("KEEP LEFT", 0, 22.6, SOUTH, 0.36, 0xc8a040, 1.5); f.say("OR RIGHT", 0, -22.6, NORTH, 0.36, 0xc8a040, 1.5); f.done();
}

export function platform(g: Kit) {
  const f = new Floor(g, "granite", INSIDE), l = luck([-14, 0, 9]);
  for (const [i, j, by, w, d] of [[-29, 11, 1.5, 2, 1], [-33, 25, 0.6, 1, 2], [-31, -9, 0.6, 2, 2], [-28, -31, 1.5, 1, 1], [-34, -46, 0.6, 2, 1], [-29, 52, 1.5, 1, 2], [-53, 21, 0.6, 1, 1], [-51, -13, 1.5, 2, 1], [-30, 38, 0.6, 1, 1], [-33, 3, 1.5, 1, 1], [-30, -36, 0.55, 2, 1], [-29, -40, 1.6, 1, 2], [-33, -33, 0.6, 1, 1], [-31, -52, 1.6, 2, 1], [-32, 17, 0.55, 2, 1], [-28, 31, 1.6, 1, 1], [-32, 45, 0.55, 1, 2], [-30, -20, 1.6, 1, 1], [-34, -24, 0.6, 1, 2], [-52, 40, 0.6, 2, 1], [-54, -36, 1.5, 1, 2], [-51, 5, 0.6, 1, 1]] as const) tile(f, i, j, by, w, d);
  // off the train, round the pillars and out
  for (const z of [-7.4, 0, 7.4]) for (const s of [-1, 1] as const) { const x = s > 0 ? -16.45 : -21.55, d: V2 = [-s, 0]; f.blot(x + s * 1.15, z, 0.95, TROD, { core: 0.25 }); for (const e of [-1.15, 1.15]) { f.line([[x - s * 0.1, z + e], [x + s * 0.75, z + e]], 0.07, CREAM, { worn: 0.4 }); const a: V2 = [x - s * 0.1, z + e * 1.4], b: V2 = [x + s * 0.5, z + e * 1.4]; f.line([a, b], 0.07, CREAM, { worn: 0.35 }); f.flat([[a[0] + d[0] * 0.18, a[1]], [a[0], a[1] - 0.14], [a[0], a[1] + 0.14]], CREAM); } }
  f.band(curve([[-13.9, 37], [-13.7, 26], [-14.1, 14], [-13.8, 2], [-14.1, -12], [-13.7, -25], [-13.9, -37]], 4), 1.7, TROD, { edge: 0.75, k: 0.65, ends: 2 });
  for (const [z, to] of [[28, 24], [6, 7.4], [-5.2, -7.4], [-28, -23]] as const) { f.band(curve([[-12.3, z], [-13.6, z * 0.6 + to * 0.4], [-15.3, to]], 0.9), 1.2, TROD, { edge: 0.7, k: 0.6, ends: 0.3 }); f.mat(-13.35, -12.5, z - 0.8, z + 0.8); }
  for (const s of [-1, 1] as const) { f.hazard([-12.6, s * 34 - 1.2], [-12.6, s * 34 + 1.2]); f.blot(-13.6, s * 34, 1.1, DAMP, { stretch: 1.4, k: 0.55, core: 0.2 }); f.hazard([-20.4, s * 28.3], [-17.6, s * 28.3], 0.2); f.crack(-16.4, s * 31, s * 1.9, 2.6, 0.012); }
  // gum, thickest where people wait
  for (const [x, z] of [[-13.7, 21], [-13.7, 9], [-13.7, -9], [-13.7, -21], [-16.2, 1.8], [-16.3, -5.6], [-16.2, 9.2], [-25.4, 9], [-25.4, -9], [-22, 0.8], [-25.4, 21]] as const) for (let i = 0; i < 6; i++) { const u = x + l(-0.8, 0.8), v = z + l(-1.5, 1.5), r = l(0.018, 0.034), t = l.pick([0x2a2826, 0x3a3632, 0x23262a, 0xa89c94]); f.flat(Array.from({ length: 5 }, (_, q): V2 => [u + Math.cos(q * 1.257) * r, v + Math.sin(q * 1.257) * r * 0.8]), t); }
  f.blot(-12.9, 19.2, 0.36, COFFEE); f.blot(-13, -7.4, 0.42, OIL, { k: 0.6 }); f.drips([[-12.6, 16.5], [-12.55, 12.8], [-12.6, -0.8], [-12.6, -13.2], [-26.5, 4], [-26.5, -15]], DAMP, 0.16); f.crack(-13.4, -17.6, 2.6, 2.6, 0.012); f.crack(-14.6, 11.4, 0.6, 2.2, 0.012); f.blot(-14.4, -15.4, 0.3, COFFEE); f.drips([[-14.2, -15], [-14, -14.4], [-13.9, -13.6]], COFFEE, 0.06); f.blot(-13, -15.9, 0.5, DAMP, { stretch: 1.7, yaw: 1.4 }); f.blot(-25.6, 14.6, 0.5, DAMP, { stretch: 1.6, yaw: 1.5 }); f.lid(-14.9, 20.9, 0.36); f.grate(-14.8, -21.2, 0.8, 0.6); f.done();
}

export function rooms(g: Kit) {
  let f = new Floor(g, "slab", INSIDE);
  // WORKSHOP: a bay to fix things in, and most of what came out of them
  f.patch(rect(4.2, 6.2, 23.6, 26.4), 1.7, 0.03); f.crack(6.2, 23.6, -0.7, 1.9, 0.014); f.crack(3.4, 16, 1.2, 1.8, 0.012);
  f.band(curve([[3.2, 17], [4.6, 16.6], [6.6, 16.2], [9.2, 14.3]], 0.9), 1.2, TROD, { edge: 0.7, ends: 0.4 }); f.band(curve([[3.2, 27.4], [6, 26.8], [9, 25.4], [11.45, 24.6]], 0.9), 1.3, TROD, { edge: 0.7, ends: 0.4 });
  f.tyres([[12, 24.6], [10, 24], [8, 22.4], [7.2, 20.4]], { apart: 0.62, wide: 0.08, ends: 0.5 }); f.blot(7.4, 19.1, 0.62, OIL, { stretch: 1.4, yaw: 0.4 }); f.blot(6.2, 20.9, 0.25, OIL); f.blot(8.2, 20.7, 0.16, OIL); f.drips(curve([[7.6, 18.4], [8.6, 17.8], [9.4, 18.4]], 0.35), OIL, 0.05); f.drips(curve([[8.2, 21], [9.4, 23], [11.6, 24.4]], 0.55), OIL, 0.045);
  f.blot(10.6, 15.7, 0.45, OIL, { stretch: 1.4 }); f.blot(5, 28.4, 0.3, RUSTY);
  f.line([[5.3, 17.5], [8.8, 17.5], [8.8, 21.9], [5.3, 21.9], [5.3, 17.5]], 0.08, SUN, { worn: 0.5 }); for (const [x, z, u, v] of [[5.3, 17.5, 1, 1], [8.8, 17.5, -1, 1], [8.8, 21.9, -1, -1], [5.3, 21.9, 1, -1]] as const) f.hazard([x + u * 0.1, z + v * 0.17], [x + u * 0.8, z + v * 0.17], 0.14); f.say("LIFT WITH KNEES", 7.05, 22.25, SOUTH, 0.23, 0xc8a040);
  f.mat(9.45, 10.35, 17.5, 20.5); f.hazard([11.75, 23.7], [11.75, 25.5]);
  // PLANT: a ring to stay out of round each boiler, and what drips from the taps
  for (const z of [-24.4, -27.4]) { const ring = (r: number, i: number): V2 => [8.54 + Math.cos(i * 0.349) * r, z + Math.sin(i * 0.349) * r]; for (let i = 0; i < 18; i++) f.flat([ring(1.22, i), ring(1.38, i), ring(1.38, i + 1), ring(1.22, i + 1)], i % 2 ? SUN : 0x1a1c1e); f.blot(7.35, z + 0.1, 0.42, RUSTY, { stretch: 1.4 }); f.band(curve([[7.2, z], [6.6, z * 0.6 - 10.4], [6, -25.9]], 0.4), 0.28, RUSTY, { ends: 0.2 }); }
  f.blot(5.9, -25.9, 0.75, DAMP); f.grate(5.9, -25.9, 0.56, 0.56); f.puddle(6.9, -26.6, 0.2, 1.6, 0.8); f.way(curve([[3, -19], [5, -19.3], [8.8, -20.6], [11.6, -21]], 0.45), 1, 0x2f5f50); f.band(curve([[3.2, -27.6], [4.4, -26.4], [5, -23], [6, -20.2]], 0.6), 1, TROD, { edge: 0.7, ends: 0.4 });
  f.hazard([11.75, -21.9], [11.75, -20.1]); f.say("HOT", 8.54, -22.55, SOUTH, 0.5, 0xc86038); f.patch(rect(8.8, 11.2, -19.3, -17.2), 0.55, 0.03); f.crack(8.8, -19.3, 3.6, 2, 0.014); f.drips([[11.7, -23], [11.7, -25.4], [11.75, -28.6]], RUSTY, 0.12);
  // STORES: lines to push a trolley between, and a letter for each set of shelves
  for (const x of [-8.5, -6.4]) f.line([[x, -23.7], [x, -13.3]], 0.08, SUN, { worn: 0.55 }); for (const [i, z] of [-14.6, -17.2, -19.8, -22.4].entries()) { f.say("ABCD"[i]!, -8.1, z, [-1, 0], 0.34, 0xc8a040); f.line([[-8.5, z - 1.3], [-9.1, z - 1.3]], 0.08, SUN, { worn: 0.4 }); }
  f.tyres([[-3.2, -13.4], [-5, -13.6], [-7.2, -15.2], [-7.5, -19], [-7.3, -23.4], [-5.4, -25.7], [-3.2, -26]], { apart: 0.52, wide: 0.07, ends: 0.4 }); f.band(curve([[-3.2, -26], [-6, -26.6], [-9.6, -27.6], [-11.45, -28]], 0.9), 1.3, TROD, { edge: 0.7, ends: 0.4 }); f.band(curve([[-3.2, -13.4], [-4.2, -15], [-4.4, -20], [-3.6, -25]], 0.7), 1.1, TROD, { edge: 0.7, ends: 0.4 });
  for (const [x, z, a] of [[-7.4, -16, 0.5], [-6.6, -20, 2.6], [-7.9, -24.4, 1]] as const) for (const e of [-0.2, 0.16]) f.band([[x - Math.sin(a) * e, z + Math.cos(a) * e], [x + Math.cos(a) * 1.7 - Math.sin(a) * e, z + Math.sin(a) * 1.7 + Math.cos(a) * e]], 0.05, 1.9, { ends: 0.5 }); f.patch(rect(-5.6, -3.4, -23.2, -20.6), 1.6, 0.03); f.crack(-5.6, -20.6, 1.9, 2, 0.014); f.blot(-10.4, -25.3, 0.4, OIL);
  // SERVERS: grilles in the floor for the cold air, tape round the racks, and a cable somebody covered
  for (let z = -9; z < -5.3; z += 0.62) { f.rect(-8.38, -7.8, z, z + 0.58, 0x8d9698); for (let i = 0; i < 6; i++) f.rect(-8.31, -7.87, z + 0.06 + i * 0.08, z + 0.1 + i * 0.08, 0x07090a, { lift: UP + 0.004 }); }
  for (const p of [[[-7.35, -9.2], [-7.35, -5.6], [-6, -5.6], [-6, -9.2]], [[-10.1, -2.6], [-8.8, -2.6], [-8.8, 1.1], [-10.1, 1.1], [-10.1, -2.6]], [[-7.35, 0.3], [-7.35, 3.5], [-6, 3.5], [-6, 0.3], [-7.35, 0.3]]] as V2[][]) f.line(p, 0.07, 0x3f8fa0, { worn: 0.4 });
  f.band(curve([[-3.2, 0.6], [-4.3, -1], [-4.4, -5], [-3.2, -7.6]], 0.9), 1.2, TROD, { edge: 0.7, ends: 0.4 }); f.band(curve([[-4.4, -3.8], [-7.6, -4.4], [-11.45, -5.2]], 0.6), 1, TROD, { edge: 0.7, ends: 0.4 }); f.hazard([-5.95, -1.6], [-3.1, -1.6], 0.2); f.patch(rect(-5.6, -3.3, -9.7, -8.3), 0.55, 0.03); f.blot(-9.6, 2.9, 0.55, DAMP); f.say("COLD FEET", -8.1, -4.7, SOUTH, 0.2, 0x6fb0bc); f.done();

  f = new Floor(g, "rubber", INSIDE);
  // SECURITY: where the chairs roll, where everybody queues, and where nobody mopped
  f.band(curve([[-3.2, 21], [-4.4, 21.8], [-5, 25.6], [-8, 28.8], [-11.45, 28]], 0.9), 1.3, TROD, { edge: 0.7, ends: 0.4, k: 1 }); f.band([[-10.6, 18.7], [-10.6, 22.4]], 0.8, TROD, { edge: 0.7 }); for (const [x, z] of [[-7, 23.4], [-7, 27.8]] as const) { f.blot(x, z, 0.95, [1.8, 1.75, 1.65], { core: 0.3, stretch: 1.2 }); for (let i = 0; i < 4; i++) { const a = i * 1.5 + z; f.band(curve(Array.from({ length: 4 }, (_, j): V2 => [x + Math.cos(a + j * 0.35) * (0.45 + i * 0.09), z + Math.sin(a + j * 0.35) * (0.45 + i * 0.09)]), 0.2), 0.035, 0.35, { ends: 0.15 }); } }
  f.line([[-8.6, 21.7], [-5.4, 21.7]], 0.09, SUN, { worn: 0.45 }); f.say("WAIT HERE", -7, 21.3, NORTH, 0.26, 0xc8a040); f.say("LONGER", -7, 20.8, NORTH, 0.26, 0xc8a040); f.blot(-8.3, 25.6, 0.22, COFFEE); f.blot(-8, 25.9, 0.08, COFFEE); f.mat(-4, -3.05, 20.2, 21.8);
  // CONTROL: the three lines on the wall start here
  const lines: [number, number][] = [[TEAL, 0], [SUN, 0.14], [RED, 0.28]]; for (const [t, o] of lines) { f.line([[3.2, 3.4 + o], [5.2 - o * 0.4, 3.4 + o], [6.15 - o, 4.35 + o * 0.4], [6.15 - o, 12.6 + o]], 0.075, t, { worn: 0.3 }); for (const z of [5.4, 8, 10.6]) { const x = 6.15 - o, r = 0.085; for (const [q, c, lift] of [[r, 0x14181a, UP + 0.004], [r * 0.62, CREAM, UP + 0.008]] as const) f.flat(Array.from({ length: 8 }, (_, i): V2 => [x + Math.cos(i * 0.785) * q, z + o * 1.6 + Math.sin(i * 0.785) * q]), c, { lift }); } }
  for (const z of [5.4, 8, 10.6]) { f.blot(7.75, z, 0.75, [1.8, 1.75, 1.65], { core: 0.3 }); f.band(curve([[7.3, z - 0.5], [7.1, z], [7.4, z + 0.5]], 0.25), 0.04, 0.35, { ends: 0.2 }); f.band(curve([[7.6, z - 0.4], [7.35, z + 0.1], [7.8, z + 0.6]], 0.25), 0.035, 0.35, { ends: 0.2 }); } f.band(curve([[3.2, 3.6], [4.4, 5], [4.6, 9], [5.4, 13.9]], 0.9), 1.2, TROD, { edge: 0.7, ends: 0.4 }); f.hazard([9.4, 6.7], [11.8, 6.7], 0.2); f.hazard([9.4, 9.3], [11.8, 9.3], 0.2); f.blot(8.4, 12.2, 0.2, COFFEE); f.hazard([11.75, 1.3], [11.75, 3.1]); f.done();

  f = new Floor(g, "whiteTile", INSIDE);
  // BREAK ROOM: coffee, mostly
  f.band(curve([[-3.2, 7], [-6, 7], [-9, 6.6], [-11.45, 6]], 0.6), 1.2, 0.66, { edge: 0.8, ends: 0.4 }); f.band(curve([[-3.2, 15.4], [-5, 14.8], [-8, 15.4], [-9.8, 13.4], [-9.9, 10.8]], 0.6), 1.1, 0.66, { edge: 0.8, ends: 0.4 });
  f.blot(-7.6, 16.2, 0.42, COFFEE, { stretch: 1.5, yaw: 0.6 }); f.blot(-6.9, 15.7, 0.12, COFFEE); f.drips(curve([[-7.5, 15.8], [-7.6, 14.6], [-8.2, 13.8]], 0.3), COFFEE, 0.045); f.blot(-7.6, 10.1, 0.2, COFFEE); f.mat(-10.6, -9.85, 10.6, 13.4, 0x4a3a2c, 0x7a4a2c);
  for (const [x, z, w, d, t] of [[-6, 9.75, 0.6, 0.75, [0.95, 0.5, 0.25]], [-4.2, 11.7, 0.9, 0.45, [0.5, 0.75, 0.72]], [-9, 8.4, 0.45, 0.6, 0.6], [-5.4, 13.2, 0.3, 0.45, [0.95, 0.5, 0.25]]] as [number, number, number, number, number | V3][]) f.patch(rect(x, x + w, z, z + d), t); for (const [x, z, a] of [[-6.4, 8.9, 0.4], [-8.5, 10.7, 3], [-7.2, 13.9, 1], [-9.2, 12.4, 4.4]] as const) for (const e of [-0.2, 0.2]) f.band(curve([[x + Math.sin(a) * e, z - Math.cos(a) * e], [x + Math.cos(a) * 0.4 + Math.sin(a) * e, z + Math.sin(a) * 0.4 - Math.cos(a) * e], [x + Math.cos(a + 0.3) * 0.8 + Math.sin(a) * e, z + Math.sin(a + 0.3) * 0.8 - Math.cos(a) * e]], 0.25), 0.035, 0.3, { ends: 0.2 });
  f.hazard([-11.75, 5.1], [-11.75, 6.9]);
  // WASHROOM: wet by the showers, and wet all the way back to the door
  for (const z of [-6.1, -7.9]) { f.blot(10.2, z, 0.8, [0.5, 0.54, 0.56], { stretch: 1.6, core: 0.55 }); f.grate(11, z, 0.36, 0.36, 0x8d9698); } f.mat(6, 6.75, -9.7, -7, 0x2f5558, 0x7fa8a6); f.blot(8.3, -7.6, 0.5, [0.6, 0.62, 0.64], { stretch: 1.4 }); f.band(curve([[3.2, -3.6], [5.2, -4.6], [5.4, -9], [5, -12.4], [3.2, -13]], 0.6), 1.1, 0.7, { edge: 0.8, ends: 0.4 });
  curve([[9.1, -6.4], [8.5, -5.4], [7, -4.4], [5.4, -3.8], [3.6, -3.5]], 0.36).forEach(([x, z], i, p) => { const q = p[Math.min(p.length - 1, i + 1)]!, o = p[Math.max(0, i - 1)]!, a = Math.atan2(q[1] - o[1], q[0] - o[0]), e = i % 2 ? 0.1 : -0.1, k = 0.95 - i * 0.05, X = x - Math.sin(a) * e, Z = z + Math.cos(a) * e; f.blot(X + Math.cos(a) * 0.06, Z + Math.sin(a) * 0.06, 0.055, [0.45, 0.47, 0.5], { stretch: 1.6, yaw: a, core: 0.75, k }); f.blot(X - Math.cos(a) * 0.09, Z - Math.sin(a) * 0.09, 0.04, [0.45, 0.47, 0.5], { core: 0.75, k }); });
  for (const [x, z, w, d, t] of [[4.05, -7.5, 0.9, 0.6, [0.55, 0.85, 0.82]], [6.75, -13.5, 0.6, 0.6, [0.55, 0.85, 0.82]], [3.6, -11.4, 0.45, 0.45, 0.6], [8.25, -13.2, 0.75, 0.45, 0.62]] as [number, number, number, number, number | V3][]) f.patch(rect(x, x + w, z, z + d), t); f.hazard([11.75, -11.3], [11.75, -9.5]); f.done();
}
