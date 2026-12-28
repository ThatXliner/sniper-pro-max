import type { Kit, MapPlan } from "../kit";
import { on, paint, pole, beam, unseen, type Dir, type Face, type V2 } from "../parts/forms";
import { signboard } from "../parts/inside";
import { lit } from "../parts/moods";
import { cone } from "../parts/odds";
import { Plan } from "../parts/plan";
import { planks, rail } from "../parts/ways";
import { baleStack, barrels, barriers, bench, crate, crates, lampPost, level, pallet, sandbags, tent } from "../parts/yard";
import { ALLEY, BOOTH, FIELD, LEDGE, RANGE, SHAFT, STANDS, TARGETS, WINDOW } from "./yard/layout";

/*
 * The tutorial yard: a training yard behind a block wall, with a corner for each kind of lesson. Nobody fights here, so it's drawn once and nothing is mirrored.
 * The open field to run on, the ledge and the window to climb, two tall walls for Flow and a narrow shaft to climb between, and the range: the firing line under its roof, the ply wall to shoot through and the sandbagged pit.
 * Where each lesson starts is in layout.ts, which the tutorial reads too.
 */
const plan = new Plan("none"), ground = level(), W = 44, N = 32, S = -78;
const WHITE = 0xf2efe6, YELLOW = 0xf2c230, OLIVE = 0x6f7a52, STEEL = 0x56636a, PLY = 0xf0d6a8, CAP = 0xd8d4cc;

/** A flat strip of paint on the ground. */
const stripe = (k: Kit, x0: number, x1: number, z0: number, z1: number, tint = WHITE) => k.slab("paint", x0, x1, -0.02, 0.012, z0, z1, { solid: false, bevel: 0, tint });
/** A name board on two legs, read from the side `side` points to. */
function stand(k: Kit, text: string, x: number, z: number, side: Dir = "z+", size = 0.42) {
  const along = side[0] === "z", f: Face = { k, side, at: along ? z : x }, u = along ? x : z, half = text.length * size * 0.42 + 0.2; signboard(f, text, u, 1.5, size, { board: paint("wood", OLIVE), ink: 0xf4ead4 });
  for (const e of [-1, 1]) { const p: [number, number, number] = along ? [x + e * half, 0, z] : [x, 0, z + e * half]; pole(k, paint("paint", STEEL), p, [p[0], 1.55, p[2]], 0.04, true, 6); }
}
/** A wall with a coping along its top. */
function wall(k: Kit, x0: number, x1: number, high: number, z0: number, z1: number, s: "blocks" | "oldBrick" = "blocks", tint = 0xece6dc) {
  k.slab(s, x0, x1, -0.5, high, z0, z1, { bevel: 0, tint }); k.slab("concrete", x0 - 0.06, x1 + 0.06, high, high + 0.14, z0 - 0.06, z1 + 0.06, { tint: CAP, bevel: 0.02 });
}

function grounds(k: Kit) {
  k.slab("tarmac", -W, RANGE.x0, -0.5, 0, FIELD.z0, N, { bevel: 0, tint: 0xe8e8ec }); k.slab("concrete", -W, RANGE.x0, -0.5, 0, S, FIELD.z0, { bevel: 0, tint: 0xe6e2da }); k.slab("gravel", RANGE.x0, W, -0.5, 0, S, N, { bevel: 0, tint: 0xf0e8dc });
  // a running loop painted on the field, with a dashed line down its middle and cones at the bends
  const [x0, x1, z0, z1] = [-38, 8, -24, 26]; stripe(k, x0 - 0.06, x0 + 0.06, z0, z1); stripe(k, x1 - 0.06, x1 + 0.06, z0, z1); stripe(k, x0, x1, z0 - 0.06, z0 + 0.06); stripe(k, x0, x1, z1 - 0.06, z1 + 0.06);
  const y0 = x0 + 7, y1 = x1 - 7, w0 = z0 + 7, w1 = z1 - 7; stripe(k, y0 - 0.06, y0 + 0.06, w0, w1); stripe(k, y1 - 0.06, y1 + 0.06, w0, w1); stripe(k, y0, y1, w0 - 0.06, w0 + 0.06); stripe(k, y0, y1, w1 - 0.06, w1 + 0.06);
  for (let z = z1 - 4; z > z0 + 3; z -= 4) for (const x of [(x0 + y0) / 2, (x1 + y1) / 2]) stripe(k, x - 0.05, x + 0.05, z - 1.6, z);
  for (let x = x0 + 4; x < x1 - 3; x += 4) for (const z of [(z0 + w0) / 2, (z1 + w1) / 2]) stripe(k, x - 1.6, x, z - 0.05, z + 0.05);
  for (const [x, z] of [[x0, z0], [x0, z1], [x1, z0], [x1, z1], [y0, w0], [y0, w1], [y1, w0], [y1, w1]] as V2[]) cone(k, [x, 0, z], 0.4);
  // a pad at the start of each part, where the gold ring sits
  for (const s of Object.values(STANDS)) { const across = Math.abs(Math.sin(s.yaw)) > 0.5; for (const e of [-1, 1]) if (across) stripe(k, s.at[0] + e * 1.1 - 0.05, s.at[0] + e * 1.1 + 0.05, s.at[2] - 1.1, s.at[2] + 1.1, YELLOW); else stripe(k, s.at[0] - 1.1, s.at[0] + 1.1, s.at[2] + e * 1.1 - 0.05, s.at[2] + e * 1.1 + 0.05, YELLOW); }
}

/** The block wall right round it, high enough that nobody wonders what's past it. */
function bounds(k: Kit) {
  const H = 3.2; for (const s of [-1, 1]) wall(k, s * W - 0.25, s * W + 0.25, H, S, N); for (const z of [S, N]) wall(k, -W, W, H, z - 0.25, z + 0.25);
  // a painted band along the foot, and pilasters every few metres
  for (const s of [-1, 1]) { const x = s * (W - 0.27); k.slab("paint", x - 0.02, x + 0.02, 0, 0.9, S, N, { solid: false, bevel: 0, tint: OLIVE }); for (let z = S + 6; z < N; z += 6) k.box("blocks", x - s * 0.1, 0, z, 0.2, H, 0.5, { tint: 0xd8d2c6 }); }
  for (const z of [S + 0.27, N - 0.27]) { k.slab("paint", -W, W, 0, 0.9, z - 0.02, z + 0.02, { solid: false, bevel: 0, tint: OLIVE }); for (let x = -W + 6; x < W; x += 6) k.box("blocks", x, 0, z - Math.sign(z) * 0.1, 0.5, H, 0.2, { tint: 0xd8d2c6 }); }
  k.clip(-W - 1, W + 1, H, 16, N - 0.3, N + 1); k.clip(-W - 1, W + 1, H, 16, S - 1, S + 0.3); k.clip(-W - 1, -W + 0.3, H, 16, S, N); k.clip(W - 0.3, W + 1, H, 16, S, N);
}

function field(k: Kit) {
  stand(k, "START", -25.5, 20, "x-");
  // the stuff a yard keeps by its wall, out of the way of anybody running laps
  barriers(k, ground, [[-41, 20], [-41, -20]], "concrete"); for (let z = 20; z > -26; z -= 22) lampPost(k, [-42.6, 0, z], Math.PI / 2, { kind: "street" }); for (const x of [-18, 4]) lampPost(k, [x, 0, 30.6], Math.PI, { kind: "street" });
  tent(k, [-6, 0, 27], Math.PI, { kind: "army" }); tent(k, [6, 0, 27.2], Math.PI, { kind: "army" }); crates(k, [-40.4, 0, 28.4], 0.3); barrels(k, [11.6, 0, 27.6], 4); pallet(k, [11.8, 0, 18], 1.57, { n: 3, load: "sacks" });
  for (const [x, z] of [[-42.4, -4], [-42.4, 10]] as V2[]) for (let i = 0; i < 3; i++) k.prop("old_tyre", x, i * 0.22, z, i * 0.6);
  bench(k, [-41.6, 0, 3], Math.PI / 2); k.prop("metal_jerrycan", -42, 0, 0.6, 0.4); k.prop("korean_fire_extinguisher_01", -43.3, 0, 24, 1.2); k.prop("WetFloorSign_01", 12.3, 0, 8, 0.4);
  // the east side, against the range wall: striped barriers, a bag wall to practise behind, and what's left over from building it
  barriers(k, ground, [[12.4, 14], [12.4, -6]], "striped"); sandbags(k, ground, [[11.8, -10], [11.8, -20]], 3); baleStack(k, [11, 0, -24.4], Math.PI / 2, 3);
  pallet(k, [11.2, 0, 22.4], 0.1, { n: 2, load: "boxes" }); crate(k, [12.6, 0, 25.2], 1.1, 0.2); for (let i = 0; i < 4; i++) k.prop("old_tyre", 12.8, i * 0.22, -2.6 + (i % 2) * 0.1, i * 0.7);
  // the south edge, along the way to the ledge
  barrels(k, [-20, 0, -27.4], 3); pallet(k, [-14, 0, -27.6], 0, { n: 4, load: "bricks" }); crates(k, [2, 0, -27.2], Math.PI, 3); bench(k, [-6, 0, -27.8], 0);
}

/** The ledge, the window and the walls for Flow, each with its board. */
function climbs(k: Kit) {
  // the field's south side: walls either side of the ledge, so it's clear what's for climbing
  wall(k, -44, -36, 2.4, -40.3, -39.7, "blocks"); wall(k, -26, RANGE.x0, 2.4, -40.3, -39.7, "blocks");
  const L = LEDGE; k.slab("concrete", L.x0, L.x1, 0, L.top, L.back, L.face, { tint: 0xe0dcd2, bevel: 0.03 });
  // hazard paint along the lip you grab, and the line to run from
  for (let x = L.x0, i = 0; x < L.x1 - 0.1; x += 0.5, i++) k.slab("paint", x, x + 0.5, L.top - 0.16, L.top - 0.02, L.face, L.face + 0.012, { solid: false, bevel: 0, tint: i % 2 ? 0x2a2a2a : YELLOW });
  stripe(k, L.x0, L.x1, L.face + 1.4, L.face + 1.55, YELLOW); stand(k, "LEDGE", -38.5, L.face + 4, "z+"); pallet(k, [L.x0 - 1.4, 0, L.back + 1.8], 0.2, { n: 4, load: "bricks" }); crate(k, [L.x1 + 1.3, 0, L.face - 1.2], 1.1, 0.3);
  // the window: a brick wall right across, with a timber frame round the hole
  const w = WINDOW, hole = { at: w.x, w: w.w, h: w.top - w.sill, sill: w.sill };
  // too high to climb over, so the window is the way through
  wall(k, -44, w.x0, WINDOW.high, w.z - 0.15, w.z + 0.15, "blocks"); k.wall("tanBrick", "x", w.z, w.x0, w.x1, 0, WINDOW.high, 0.3, [hole], { tint: 0xf4e6d8 }); k.slab("concrete", w.x0 - 0.06, w.x1 + 0.06, WINDOW.high, WINDOW.high + 0.12, w.z - 0.2, w.z + 0.2, { tint: CAP, bevel: 0.02 }); wall(k, w.x1, RANGE.x0, WINDOW.high, w.z - 0.15, w.z + 0.15, "blocks");
  for (const s of [-1, 1]) { const f: Face = { k, side: s > 0 ? "z+" : "z-", at: w.z + s * 0.15 }; on(f, "wood", w.x, w.sill - 0.08, 0.02, w.w + 0.24, 0.08, 0.06, { tint: 0xa47c54 }); on(f, "wood", w.x, w.top, 0.02, w.w + 0.24, 0.1, 0.06, { tint: 0xa47c54 }); for (const e of [-1, 1]) on(f, "wood", w.x + e * (w.w / 2 + 0.06), w.sill, 0.02, 0.1, w.top - w.sill, 0.06, { tint: 0xa47c54 }); }
  stand(k, "WINDOW", -35.4, w.z + 4.6); stripe(k, w.x - 2, w.x + 2, w.z + 1.4, w.z + 1.55, YELLOW);
  // two walls to run on and climb between, with a band of paint at every storey so you can see how high you got
  const A = ALLEY; for (const [z0, z1] of [[A.z0 - 1, A.z0], [A.z1, A.z1 + 1]] as V2[]) wall(k, A.x0, A.x1, A.high, z0, z1, "oldBrick", 0xf0dcd0);
  for (let y = 3; y < A.high; y += 3) for (const [z, side] of [[A.z0, "z+"], [A.z1, "z-"]] as const) on({ k, side, at: z }, "paint", (A.x0 + A.x1) / 2, y, 0.005, A.x1 - A.x0, 0.18, 0.01, { tint: y % 6 ? YELLOW : WHITE });
  stand(k, "FLOW", A.x0 - 5, A.z1 + 2.4, "x-"); stripe(k, A.x0 - 0.75, A.x0 - 0.6, A.z0, A.z1, YELLOW);
  shaft(k);
  // the corner past the walls, and what's kept there
  barrels(k, [-41.6, 0, -76], 3); crates(k, [-36, 0, -75.8], 0.2, 4); tent(k, [-10, 0, -72], 0, { kind: "army" }); pallet(k, [2, 0, -75.6], 0.1, { n: 2, load: "boxes" }); crate(k, [-42.4, 0, -52], 1, 0.4);
  for (const x of [-38, -6]) lampPost(k, [x, 0, -77.4], 0, { kind: "street" });
}

/** The gap for going wall to wall: two blocks a short hop apart with flat roofs to climb onto, a mark on each wall where you touch it on the way up, a band at each height to climb past, and hazard paint along the lips. */
function shaft(k: Kit) {
  const S = SHAFT, mid = (S.x0 + S.x1) / 2, x = STANDS.shaft.at[0], north: Face = { k, side: "z-", at: S.z1 }, south: Face = { k, side: "z+", at: S.z0 };
  for (const [z0, z1] of [[S.z0 - S.deep, S.z0], [S.z1, S.z1 + S.deep]] as V2[]) wall(k, S.x0, S.x1, S.high - 0.14, z0, z1, "blocks", 0xe8e2d6);
  for (const y of S.marks.slice(0, -1)) for (const f of [north, south]) on(f, "paint", mid, y, 0.005, S.x1 - S.x0, 0.14, 0.01, { tint: WHITE });
  // the lip you climb over, striped like the ledge's
  for (const f of [north, south]) for (let u = S.x0, n = 0; u < S.x1 - 0.1; u += 0.5, n++) on(f, "paint", u + 0.25, S.high - 0.44, 0.006, 0.5, 0.3, 0.012, { tint: n % 2 ? 0x2a2a2a : YELLOW });
  // where each kick meets a wall when you tap as the key lights: the one beside the ring first, then across, higher each time. They run on a little ahead of the ring, so you see them looking along the gap
  [1.2, 2.8, 4.4].forEach((feet, n) => { const f = n % 2 ? south : north, u = x + 0.9; on(f, "paint", u, feet + 0.45, 0.005, 2.2, 0.9, 0.01, { tint: 0x2a2a2a }); on(f, "paint", u, feet + 0.55, 0.01, 2, 0.7, 0.01, { tint: YELLOW }); });
  // a lamp high on each wall either side of the marks, since the gap is in shade most of the day
  for (const [z, s] of [[S.z1, -1], [S.z0, 1]] as V2[]) for (const u of [x - 2.6, x + 3.4]) { const y = S.high - 1.6; k.box("paint", u, y + 0.1, z + s * 0.09, 0.18, 0.08, 0.18, { tint: STEEL, solid: false }); k.cyl("enamel", u, y - 0.06, z + s * 0.18, 0.16, 0.06, 0.16, 10, { solid: false, tint: 0x2f3a3e }); k.cyl("lampWarm", u, y - 0.12, z + s * 0.18, 0.08, 0.08, 0.06, 10, { solid: false }); k.lamp([u, y - 0.4, z + s * 0.5], 0xffe2b8, 10, 9); }
  stand(k, "WALL TO WALL", S.x1 + 2.6, (S.z0 + S.z1) / 2, "x-");
}

/** The range: a roofed firing line, frames for the targets to stand at, the bank that stops it all, and the ply wall and the pit. */
function range(k: Kit) {
  const R = RANGE, y = 3.3, z0 = R.line - 7.5, z1 = R.line + 0.6;
  // its wall to the west, so nothing fired up it gets out onto the field
  wall(k, R.x0 - 0.2, R.x0 + 0.2, 3.2, WINDOW.z - 0.15, N, "blocks");
  // the shelter over the firing line
  for (let x = 16; x <= 44; x += 7) for (const z of [z0, z1]) if (x < 44) k.box("paint", x, 0, z, 0.2, y, 0.2, { tint: STEEL });
  for (const z of [z0, z1]) k.box("paint", 30, y - 0.25, z, 28.4, 0.25, 0.22, { tint: STEEL }); unseen(k, () => k.slab("corrugated", 15.6, 43.6, y, y + 0.1, z0 - 0.6, z1 + 0.6, { bevel: 0 })); k.slab("corrugated", 15.6, 43.6, y, y + 0.08, z0 - 0.6, z1 + 0.6, { tint: 0xd8e4e4, solid: false, bevel: 0 });
  for (let x = 19.5; x < 44; x += 7) beam(k, paint("paint", STEEL), [x, y - 0.1, z0], [x, y - 0.1, z1], 0.12);
  // a low wall of bags to lean on, with a gap at each lane, and benches behind it
  for (const [a, b] of [[15, 18.4], [21.6, 26.4], [29.6, 37.4], [40.6, 43.4]] as V2[]) sandbags(k, ground, [[a, R.line], [b, R.line]], 3);
  for (const x of [24, 33]) bench(k, [x, 0, R.line - 6.6], Math.PI); crates(k, [42.4, 0, z0 + 0.6], 0, 3); k.prop("portable_generator", 16.4, 0, z0 + 0.6, 0.4); k.prop("metal_tool_chest", 18.6, 0, z0 + 0.2, 0); k.prop("old_military_crate", 36, 0, z0 + 0.3, 0.1); k.prop("old_military_crate", 36.9, 0, z0 + 0.4, -0.08);
  planks(k, 26.4, 29.6, 0.86, z0 + 0.4, z0 + 1.2, "x"); for (const x of [26.8, 29.2]) k.box("wood", x, 0, z0 + 0.8, 0.08, 0.86, 0.7, { tint: 0xb89a74 });
  // a frame behind each target, and lane markers out to the far one
  const frame = (x: number, z: number, h = 2.2) => { for (const e of [-1, 1]) k.box("wood", x + e * 0.9, 0, z + 1.6, 0.12, h, 0.12, { tint: 0xa08060 }); k.box("woodLight", x, 0.5, z + 1.62, 1.9, h - 0.6, 0.04, { tint: PLY }); k.box("paint", x, h - 0.5, z + 1.6, 2, 0.12, 0.14, { tint: OLIVE }); };
  for (const [x, , z] of [...TARGETS.near, TARGETS.far]) { frame(x, z); stripe(k, x - 1.2, x + 1.2, z - 0.95, z - 0.8, WHITE); }
  for (let z = R.line + 10, i = 0; z < R.berm - 4; z += 10, i++) for (const x of [R.x0 + 1, R.x1 - 1]) k.box("paint", x, 0, z, 0.14, 0.7, 0.14, { tint: i % 2 ? WHITE : YELLOW });
  // the bank at the end, faced with bags
  k.slab("soil", R.x0 + 0.2, W, 0, 4.4, R.berm + 3, N, { tint: 0xc8b090, bevel: 0 }); k.slab("soil", R.x0 + 0.2, W, 0, 2.6, R.berm + 1.2, R.berm + 3, { tint: 0xc8b090, bevel: 0 }); sandbags(k, ground, [[R.x0 + 0.7, R.berm + 0.7], [W - 0.5, R.berm + 0.7]], 4);
  stand(k, "RANGE", 17, -66, "x-");
  // the ply wall to shoot through: what you see is painted sheet, what the round meets is the wood inside it
  const B = BOOTH; k.wall("paint", "x", B.z, B.x0, B.x1, 0, B.high, 0.08, [], { tint: PLY, solid: false }); unseen(k, () => k.wall("woodLight", "x", B.z, B.x0, B.x1, 0, B.high, 0.07, []));
  for (let x = B.x0 + 1.22; x < B.x1; x += 1.22) for (const s of [-1, 1]) on({ k, side: s > 0 ? "z+" : "z-", at: B.z + s * 0.04 }, "wood", x, 0, 0.001, 0.012, B.high, 0.006, { tint: 0xb8905c });
  for (let x = B.x0; x <= B.x1 + 0.01; x += 2) k.box("wood", x, 0, B.z + 0.1, 0.06, B.high, 0.1, { tint: 0xd8ac74, solid: false }); k.slab("paint", B.x0, B.x1, B.high, B.high + 0.05, B.z - 0.09, B.z + 0.09, { tint: YELLOW, bevel: 0.01 });
  for (const x of [B.x0 + 0.4, B.x1 - 0.4]) for (const g of [-1, 1]) beam(k, paint("wood", 0xd8ac74), [x, 0, B.z + 1.1 * g], [x, 1.8, B.z], 0.06);
  // the pit: a ring of bags round where the grenade wants to go, open toward the line
  const [px, , pz] = TARGETS.pit; for (let i = 0; i < 6; i++) { const a = 0.55 + (i / 6) * (2 * Math.PI - 1.1), b = a + (2 * Math.PI - 1.1) / 6; sandbags(k, ground, [[px + Math.sin(a) * 3.4, pz - Math.cos(a) * 3.4], [px + Math.sin(b) * 3.4, pz - Math.cos(b) * 3.4]], 3); }
  barrels(k, [43, 0, -20], 3); crates(k, [42.6, 0, 6], Math.PI / 2, 4); pallet(k, [16, 0, -2], 0.4, { n: 2 }); rail(k, [R.x0 + 0.6, 0, -47.6], [R.x0 + 0.6, 0, -45], "iron"); stand(k, "THROUGH", BOOTH.x0 - 2.2, BOOTH.z - 1.2, "z-"); stand(k, "GRENADES", 20, TARGETS.pit[2] - 5.6, "z-");
  for (const z of [-30, 4]) lampPost(k, [R.x1 - 0.3, 0, z], -Math.PI / 2, { kind: "street" });
}

function posts() {
  // nobody fights here, but the bots that stand in for targets come from somewhere
  plan.row(0, {}, [-31, 18, -31, 14], [-31, -22, -31, -26], [28, -62, 28, -58], [20, -62, 20, -58]);
  plan.row(0, { team: 1 }, [28, 24, 28, 22], [22, -13, 22, -16], [34, -13, 34, -16], [39, -38, 39, -40.6]);
}

const morning = lit("morning", -0.6, { exposure: 0.8 });
const yard: MapPlan = {
  id: "yard", sound: { music: "quarry", bed: "quarry" }, ...morning,
  bounds: { min: [-W, -1, S], max: [W, 16, N] }, uniform: { enemy: 0xd8642c, friend: 0x2f7f9c },
  lanes: [[[-31, 0, 22], [-31, 0, -26], [-31, 0, -43.5], [-30, 0, -60], [12, 0, -60], [28, 0, -58], [28, 0, -16], [28, 0, 22]]],
  spawns: [[[-31, 0, 22], [-24, 0, 22], [-38, 0, 22], [-31, 0, 16], [-20, 0, 18], [-36, 0, 14]], [[28, 0, 22], [22, 0, -16], [34, 0, -16], [28, 0, -20], [39, 0, -40.6], [20, 0, -42]]],
  posts: plan.posts, menu: { pos: [-41, 9, 29], look: [-10, 1, -20] },
  ambience: [{ cue: "generator", at: [16.4, 0.6, -61.9], radius: 12, gain: 0.35 }, { cue: "wind", at: [-6, 10, -60], radius: 22, gain: 0.4 }, { cue: "traffic", at: [0, 2, 31], radius: 40, gain: 0.3 }],
  build: (k) => plan.build(k, (k) => { grounds(k); bounds(k); field(k); climbs(k); range(k); posts(); }),
};
export default yard;
