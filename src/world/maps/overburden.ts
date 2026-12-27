import type { Kit, MapPlan } from "../kit";
import { barrier, beam, paint, type V2, type V3 } from "../parts/forms";
import { boulder, hemIn, horizon, scatter, stones as strewn, trace } from "../parts/ground";
import { broadleaf, bush, clump, tufts } from "../parts/green";
import { pare } from "../parts/hand";
import { hash, placed } from "../parts/mesh";
import { lit } from "../parts/moods";
import { flat } from "../shapes";
import { Plan } from "../parts/plan";
import { conveyor, pipes, pylon } from "../parts/steel";
import { excavator } from "../parts/vehicles";
import { barrels, barriers, crates, fence, lampPost, level } from "../parts/yard";
import { landing, rail, ramp, stairs } from "../parts/ways";
import { digger } from "./overburden/digger";
import { facing, redrawn, scree, sketch } from "./overburden/gear";
import { FLOOR, HALF, LEFT, WATER, buried, land, mesa, ring } from "./overburden/land";
import { cabin, hauler, plant, towers, tyres } from "./overburden/plant";
import { hopperWall, pumpRaft, rolling } from "./overburden/works";

/*
 * An open-cast mine: a hole three benches deep with the biggest machine anybody has seen standing in the bottom of it.
 * Laid out for the south end (z > 0) and turned half way round for the north. Ways across: over the machine from boom to boom, which starts and ends in a jump;
 * down the haul road and round a bench; the stairs and the floor, between the tracks; the belt; and the rim, which is long and looks at everything.
 */
const plan = new Plan("turn"), YAW = 0.187;
const g = (x: number, z: number, up = 0): V3 => land.at(x, z, up);

/** Loose stones, as the ground kit scatters them. */
const stones: typeof strewn = (k, ...rest) => scree(k, () => strewn(k, ...rest));

/** What stands along the benches. Worked out once, so both sides get the same. */
interface Cover { x: number; z: number; kind: number; yaw: number; out: V2 }
const busy = (x: number, z: number) => Math.abs(x) < 9 || Math.abs(x - 0.19 * z) < 11 || Math.hypot(x + 13 + ((z - 38) * 17) / 62, 0) < 7.5 || (x < -46 && Math.abs(z - 26) < 5) || (z < 8 && Math.abs(x) > 60);
const covers: Cover[] = []; for (const [d, gap, lag] of [[11.5, 14.5, 0], [27.5, 13.5, 0.5]] as const) { const line = trace(Array.from({ length: 41 }, (_, i) => ring(-88 + i * 4.4, d)), 1); let run = gap * lag, n = 0; for (let i = 1; i < line.length; i++) { const [x, z] = line[i]!, [a, b] = line[i - 1]!; run += Math.hypot(x - a, z - b); if (run < gap || busy(x, z) || land.clear(x, z) < 4.6 || land.slope(x, z, 2) > 0.3) continue; run = 0; const L = Math.hypot(x, z); covers.push({ x, z, kind: (n++ * 3 + (d > 20 ? 1 : 0)) % 7, yaw: Math.atan2(x - a, z - b), out: [x / L, z / L] }); } }
// two that the even spacing puts badly: a truck over the foot of the stair at z 26, and barriers up on a crest of spoil
Object.assign(covers[0]!, { x: -68.2, z: 41.5, yaw: 0.03 }); Object.assign(covers[1]!, { x: -53.4, z: 66.6 });

function benches(k: Kit) {
  for (const { x, z, kind, yaw, out: [ox, oz] } of covers) {
    let wide = 2.2, deep = 2;
    if (kind === 0) { hauler(k, x, z, yaw, plan.by(0xe0a020, 0xd8dcd8)); wide = 8.4; deep = 1.4; } else if (kind === 1 || kind === 4) { boulder(k, g(x, z, -0.2), 2.1 + hash(x, z) * 0.7, 2.2); stones(k, land, x, z, 4, 8); wide = 3; deep = 2.8; } else if (kind === 2) { cabin(k, x, z, yaw + Math.PI / 2, plan.by(0xc8703c, 0x3f8296)); wide = 3.9; deep = 2.2; } else if (kind === 3) { const c = Math.sin(yaw) * 2.1, s = Math.cos(yaw) * 2.1; barriers(k, land, [[x - c, z - s], [x + c, z + s]]); wide = 2.9; deep = 1.2; } else if (kind === 5) { tyres(k, x, z, 2); tyres(k, x + Math.sin(yaw) * 2.6, z + Math.cos(yaw) * 2.6, 1); wide = 2.2; } else { crates(k, g(x, z), yaw); barrels(k, g(x - Math.sin(yaw) * 2.6, z - Math.cos(yaw) * 2.6), 3); wide = 2.4; }
    const side = hash(z, x) > 0.5 ? 1 : -1, sx = Math.sin(yaw) * side, sz = Math.cos(yaw) * side, r = wide; if ([[x + ox * deep, z + oz * deep], [x + sx * r, z + sz * r]].every(([u, v]) => land.slope(u!, v!, 1.5) < 0.3)) plan.post(g(x + ox * deep, z + oz * deep), g(x + sx * r - ox * 0.2, z + sz * r - oz * 0.2), hash(x, z) > 0.62 ? { marksman: true } : {});
  }
  // stairs from the rim to the floor, each hung off the edge of its bench
  for (const [x, head] of [[-3, 89.6], [-6, 71], [4, 52.4]] as const) flight(k, [x, head], [x, head + 4]);
  flight(k, [-75, 26], [-79, 26]); flight(k, [-59.4, 26], [-63.4, 26]);
}
/** An iron stair up to `head`, with a landing that runs from there back onto the bank. */
function flight(k: Kit, head: V2, back: V2) {
  const alongX = head[0] !== back[0], s = Math.sign(alongX ? back[0] - head[0] : back[1] - head[1]), top = Math.max(land.y(...back), land.y((head[0] + back[0]) / 2, (head[1] + back[1]) / 2)) + 0.06; let run = 9; for (let i = 0; i < 6; i++) run = (top - land.y(head[0] - (alongX ? s * run : 0), head[1] - (alongX ? 0 : s * run))) * 1.42;
  const fx = head[0] - (alongX ? s * run : 0), fz = head[1] - (alongX ? 0 : s * run), foot = land.y(fx, fz), W = 1.3; stairs(k, fx, foot, fz, alongX ? (s > 0 ? "x+" : "x-") : s > 0 ? "z+" : "z-", W * 2, top - foot, { kind: "iron", rails: [1, -1] });
  const [x0, x1] = alongX ? [Math.min(head[0], back[0]), Math.max(head[0], back[0])] : [head[0] - W, head[0] + W], [z0, z1] = alongX ? [head[1] - W, head[1] + W] : [Math.min(head[1], back[1]), Math.max(head[1], back[1])]; landing(k, x0, x1, top, z0, z1);
  if (alongX) for (const z of [z0, z1]) rail(k, [head[0], top, z], [head[0] + s * 2, top, z]); else for (const x of [x0, x1]) rail(k, [x, top, head[1]], [x, top, head[1] + s * 2]);
}

/** Up out of the pit on trestles, from a hopper on the floor to the tower on the plain. */
function belt(k: Kit) {
  const a: V3 = g(-13, 38, 0.1), b: V3 = [-30, 7, 100]; rolling(k, (b[1] - a[1]) / Math.hypot(b[0] - a[0], b[2] - a[2]), () => conveyor(k, a, b, FLOOR - 1 - a[1] + a[1], 2.5, { tint: plan.by(0xb8703a, 0x3a7a8c), load: plan.by(0x4a4442, 0xc8a878) }));
  const at = (t: number, e = 0, up = 0): V3 => { const L = Math.hypot(b[0] - a[0], b[2] - a[2]); return [a[0] + (b[0] - a[0]) * t + ((b[2] - a[2]) / L) * e, a[1] + (b[1] - a[1]) * t + up, a[2] + (b[2] - a[2]) * t - ((b[0] - a[0]) / L) * e]; }, yaw = Math.atan2(b[0] - a[0], b[2] - a[2]), pitch = -Math.atan((b[1] - a[1]) / Math.hypot(b[0] - a[0], b[2] - a[2])), tint = plan.by(0xe0c8a0, 0xc8d8dc);
  // ribs in a V, so the load doesn't slide back down
  sketch(k, (g) => { for (let t = 0.02; t < 0.985; t += 0.026) for (const e of [-1, 1]) facing(g, "tyre", [at(t, 0, 0.012), at(t + 0.0075, e * 1.05, 0.012), at(t + 0.0095, e * 1.05, 0.012), at(t + 0.002, 0, 0.012)], [0, 1, 0], 0xc4beb8); });
  // roofed in two lengths, and sheeted in a third, with sheets down one side or the other: stop under one, sprint to the next
  for (const [i, [p, q]] of ([[0.2, 0.32], [0.46, 0.58], [0.74, 0.86]] as V2[]).entries()) { const m = (p + q) / 2, L = (q - p) * 69; if (i < 2) k.box("corrugated", ...at(m, 0, 2.5), 3.1, 0.08, L, { yaw, pitch, bevel: 0, tint }); if (i < 2) for (const t of [p, m, q]) for (const e of [-1.42, 1.42]) k.box("enamel", ...at(t, e, -0.2), 0.1, 2.75, 0.1, { bevel: 0, tint: 0x5a5450 }); const e = i % 2 ? 1.42 : -1.42; k.box("corrugated", ...at(m, e, -0.1), 0.06, 1.15, L, { yaw, pitch, bevel: 0, tint }); plan.post(at(m), at(q + 0.012, 0), i ? { marksman: true } : {}); }
  k.slab("concrete", -16.4, -9.6, FLOOR - 1, a[1] - 0.06, 33.4, 38.3, { bevel: 0.03, tint: 0xc8beb0 }); for (const x of [-16, -10]) placed(k, [x, a[1] - 0.06, 35.4], 0, () => redrawn(k, () => k.box("plating", 0, 0, 0, 0.3, 1.5, 3.8, { tint: 0x8a7a6e, bevel: 0.04 }), (g) => hopperWall(g, x < -13 ? -1 : 1, plan.by(0xb8703a, 0x3a7a8c))));
}

/** What the machines dropped, all over: stones, tussocks where nobody drives, and the surveyors' flags along each edge. */
function litter(k: Kit) {
  scatter(k, land, [-86, 86], [2, 98], 200, 5, (p, i) => { if (i % 4 === 3) bush(k, p, { r: 0.45, tint: 0xc8c090 }); else stones(k, land, p[0], p[2], 1.2 + (i % 3), 3 + (i % 3), i % 2 ? "greyRock" : "rubble", 0xd8ccb8); });
  for (const d of [1.2, 15.8, 32.6]) for (let a = -86; a < 90; a += d > 30 ? 13 : 8.5) { const [x, z] = ring(a, d); if (land.clear(x, z) < 1 || land.slope(x, z) > 0.5 || z < 0) continue; const [, y] = g(x, z); k.box("wood", x, y - 0.1, z, 0.05, 1.3, 0.05, { solid: false, bevel: 0, tint: 0xe8dcc0 }); k.box("cloth", x + 0.17, y + 0.9, z, 0.32, 0.22, 0.02, { solid: false, bevel: 0, tint: plan.by(0xff7a2a, 0x3fb8d8) }); }
}

function rim(k: Kit) {
  // the long sides: a pipeline to duck behind, cabins, a parked truck, and the line of pylons outside the fence
  for (const s of [-1, 1]) {
    const x = s * 84.6, p: V3[] = [[x, 0.62, 92], [x + s * 1.6, 0.62, 70], [x, 0.62, 48]]; pipes(k, p.map(([u, , z]): V3 => [u, land.y(u, z) + 0.62, z]), 0.42, { tints: [plan.by(0xc8a070, 0x8ab0b8)], legs: -0.4 });
    cabin(k, s * 84, 38, 1.55, plan.by(0xe8d8b8, 0xe0e8e8)); barriers(k, land, [[s * 80.6, 56], [s * 80.4, 62]]); barriers(k, land, [[s * 80.4, 80], [s * 80.2, 74]]); crates(k, g(s * 82, 30), s); boulder(k, g(s * 82.6, 20, -0.2), 2, 2);
    plan.row(0, {}); for (const z of [58, 78]) plan.post(g(s * 82.2, z), g(s * 79.8, z + 3.6), { marksman: true }); plan.post(g(s * 82, 41.6), g(s * 80.6, 34.4)); plan.post(g(s * 84.6, 20.6), g(s * 81.4, 17.4));
  }
  cabin(k, 83.4, 7, 0.2, plan.by(0xd8a83c, 0x9cc0cc)); plan.post(g(83.4, 9.6), g(79.4, 8.6)); tyres(k, -80.5, 6, 2); lampPost(k, g(-79.6, 48), Math.PI / 2, { h: 8 }); lampPost(k, g(79.6, 68), -Math.PI / 2, { h: 8 });
  // the edge itself, looking down
  for (const [x, z] of [[-9, 98.2], [15, 97.8], [-61, 98.3], [55, 99.5]] as const) for (const e of [-1, 1]) plan.post(g(x + e, z + 1.6), g(x + e * 4.1, z + 0.4), { marksman: e > 0 });
}

/** The block the diggers went round, and the footbridge somebody slung out to it. */
function swing(k: Kit, a: V3, b: V3) {
  const n = 14, L = a[0] - b[0], P = (t: number, e = 0, up = 0): V3 => [a[0] - L * t, a[1] + (b[1] - a[1]) * t - 4 * t * (1 - t) * 1.5 + up, a[2] + e], W = 1.25, rope = paint("cloth", 0xb09a74), wood = paint("wood", 0x9a7a5c);
  for (let i = 0; i < n; i++) { const p = i / n, q = (i + 1) / n; ramp(k, P(p), P(q), W * 2, { thick: 0.07, cleats: false, m: paint("woodLight", i % 2 ? 0xc8b090 : 0xb8a080) }); for (const e of [-W, W]) { for (const h of [0.5, 1.02]) beam(k, rope, P(p, e, h), P(q, e, h), 0.045); beam(k, rope, P(p, e, 0), P(p, e, 1.02), 0.04); beam(k, rope, P(p, e, 0), P(q, e, 1.02), 0.025); barrier(k, () => beam(k, rope, P(p, e, 1), P(q, e, 1), 0.06, 1, true)); } }
  for (const t of [0, 1]) for (const e of [-W, W]) { const p = P(t, e, -0.8); k.box("wood", ...p, 0.24, 2.5, 0.24, { tint: 0x9a7a5c, bevel: 0.02 }); beam(k, rope, [p[0], p[1] + 2.2, p[2]], [p[0] + (t ? -2.6 : 3.4), 0, p[2] + e], 0.05); } beam(k, wood, P(0, -W, 1.6), P(0, W, 1.6), 0.16);
}
function left(k: Kit) {
  const T = LEFT.top; mesa(k); swing(k, [78, land.y(78, 25.5) + 0.1, 25.5], [40.4, T + 0.06, 25.5]); ramp(k, g(80, 25.5, 0.02), [77.98, land.y(78, 25.5) + 0.1, 25.5], 2.4, { cleats: false });
  broadleaf(k, [35, T - 0.1, 27.4], { h: 9, wide: 1.25 }); broadleaf(k, [34, T - 0.1, 9.6], { h: 6.5 }); fence(k, level(T), [[31.6, 9.6], [36, 6.8], [40.2, 9]], { kind: "rail", worn: 0.7 }); boulder(k, [34.4, T - 0.3, 18.6], 1.6, 1.5); boulder(k, [38.6, T - 0.3, 34.4], 1.4, 1.4);
  for (let i = 0; i < 70; i++) { const a = i * 2.4, q = Math.sqrt(i / 70) * 5.6; clump(k, [36 + Math.cos(a) * q, T, 24 + Math.sin(a) * q * 2.7], i % 5 ? "grass" : "flower", 0.9); } bush(k, [32.4, T, 22]); bush(k, [37.4, T, 38.6]); bush(k, [39.6, T, 13]);
  plan.post([35.6, T, 20.6], [32.6, T, 19], { marksman: true }); plan.post([38.6, T, 32.2], [36.8, T, 35], { marksman: true });
}

function floor(k: Kit) {
  hauler(k, 20, 39, 1.7, plan.by(0xe0a020, 0xd8dcd8)); excavator(k, g(-34, 26), 0.8, { reach: 0.8 }); boulder(k, g(17, 29, -0.3), 2.4, 2.4); boulder(k, g(20.4, 30.4, -0.3), 1.5, 1.4); boulder(k, g(-20, 27, -0.3), 2.1, 2); boulder(k, g(18, 10, -0.3), 1.8, 1.7); stones(k, land, 18, 31, 7, 24); stones(k, land, -30, 4, 9, 24, "rubble", 0x8a8480); stones(k, land, 30, 14, 8, 20, "rubble", 0x8a8480);
  tyres(k, 13, 42, 2); crates(k, g(-24.5, 41.5), 0.6); barriers(k, land, [[-4, 30], [1.6, 30.6]]); barrels(k, g(-9, 24), 4); left(k);
  // the pump on its raft, and the pipe it sends the water up
  placed(k, [-29, WATER - 0.35, 12], 0, () => redrawn(k, () => { k.box("shipPaint", 0, 0, 0, 5, 0.7, 3.4, { tint: 0xd0a040, bevel: 0.08 }); k.box("shipPaint", -0.6, 0.7, 0, 1.8, 1.2, 1.4, { tint: 0x5c7a80, bevel: 0.05 }); k.cyl("plating", 1.1, 0.7, 0, 0.5, 0.5, 1.1, 14, { tint: 0x8a7a6e }); }, pumpRaft)); pipes(k, [[-30.8, WATER + 0.9, 12], [-38, FLOOR + 1.2, 13.5], [-45, FLOOR + 1.4, 14], [-52, -12.2, 14.4], [-61, -6 + 0.7, 15], [-66, -5.6, 15], [-76, 0.9, 15.4], [-86, 1, 15.6]], 0.3, { tints: [0x5a7a88] });
  for (const [a, b, c, d] of [[24, 43.6, 28.2, 43], [15.4, 32.4, 13.6, 29.4], [-22.6, 28.6, -22.8, 25.4], [17.8, 12.4, 15.4, 9.6], [-24.6, 43.6, -21.9, 40.2], [-1.4, 32, 3, 30.2], [11.4, 43.4, 10.6, 40.4], [-37.4, 28.8, -30, 28.6], [-9.4, 26.4, -6.6, 24]] as const) plan.post(g(a, b), g(c, d));
  plan.post([-13, land.y(-13, 36) + 0.95, 36.2], [-13, land.y(-13, 34) + 0.95, 34.2]);
}

function half(k: Kit) {
  const hall = plant(k, plan); benches(k); belt(k); rim(k); floor(k); litter(k);
  plan.guard(hall.windows[1]!, { marksman: true }); plan.guard(hall.windows[0]!); plan.guard(hall.doors[0]!.slice(0, 1)); const top = hall.y.at(-1)!; plan.line([-10, 103.2], [5, 103.2], top, [0, -1], 3, { marksman: true }); plan.line([52, 112.2], [64, 112.2], land.y(58, 117) + 4.45, [0, -1], 2, { marksman: true }); plan.post([-27, 7, 104.4], [-28.8, 7, 101.2], { marksman: true });
  scatter(k, land, [-88, 88], [96, 131], 70, 7, (p, i) => (i % 3 ? bush(k, p, { r: 0.7, tint: 0xc8c890 }) : stones(k, land, p[0], p[2], 1.6, 7)), (x, z) => x < -62 || x > 70 || z > 126);
  tufts(k, land, [-89, 89], [96, 134], 420, { cell: "straw", ok: (x) => x < -40 || x > 14 }); for (const s of [-1, 1]) tufts(k, land, [s > 0 ? 79 : -89, s > 0 ? 89 : -79], [2, 96], 130, { cell: "straw" });
}
function middle(k: Kit) {
  land.build(k); plan.at({ y: FLOOR - 0.05, yaw: YAW }, () => digger(k, plan));
  for (const s of [1, -1]) { const N = 30, at = (i: number, q: number): V3 => { const a = (i / N) * 6.28318; return [s * 25 + Math.cos(a) * 17 * q, WATER, s * -10 - Math.sin(a) * 13 * q]; }; for (let i = 0; i < N; i++) flat(k, "water", [at(i, 0), at(i, 1), at(i + 1, 1)], 0xa8f0e0, false); }
  pare(k, () => towers(k), (_x, _y, z) => z > 0.25); horizon(k, "forest", { r: 262, y: 1 });
  // nobody gets round behind the line, so only what faces the pit is drawn
  let was: V3[] | null = null; pare(k, () => { for (const z of [-220, -150, -80, -10, 60, 130, 200]) { const now = pylon(k, 118, land.y(118, z) - 0.3, z, 22, 0); if (was) now.forEach((p, i) => k.cable(was![i]!, p, 2.4, 0.03)); was = now; } }, (x) => x > 0.2);
  for (let i = 0; i < 46; i++) { const a = (i / 46) * 6.283 + hash(i, 1) * 0.12, r = 1.22 + hash(i, 2) * 0.5, x = Math.cos(a) * 112 * r, z = -Math.abs(Math.sin(a) * 160 * r); if (x > 100 && x < 135) continue; broadleaf(k, land.at(x, z, -0.2), { far: true, h: 9 + hash(i, 3) * 5 }); }
  hemIn(k, [-HALF[0], HALF[0]], [-HALF[1], HALF[1]], 42, FLOOR - 6);
}

const l = (pts: V2[]): V3[] => pts.map(([x, z]) => g(x, z)), turned = (p: V3[]) => p.map((q) => plan.twinOf(q)).reverse();
const START: V2[] = [[4, 128], [10, 121], [12, 100]], WEST: V2[] = [[-24, 128], [-40, 112], [-66, 104], [-81, 92], [-81.6, 70], [-81, 48], [-80.6, 24], [-81, 0]], EAST: V2[] = [[26, 128], [40, 120], [44, 100], [68, 92], [80.8, 84], [81.6, 60], [81, 40], [80, 20], [79.6, 0]];
const overburden: MapPlan = {
  id: "overburden", sound: { music: "dunes", bed: "quarry" },
  bounds: { min: [-HALF[0], FLOOR - 4, -HALF[1]], max: [HALF[0], 26, HALF[1]] },
  ...lit("highNoon", 1.5, { haze: 0.0011, fogTint: [1.02, 0.99, 0.95] }),
  wide: { cell: 1, roof: 14, reach: 2.2, snipers: 4 }, uniform: { enemy: 0x2f5fa8, friend: 0xe0dccc },
  lanes: plan.lanes(
    [...l([...START, [-3, 95]]), ...l([[-3, 80], [-6, 76]]), ...l([[-6, 58.6], [2, 57]]), ...l([[4, 42], [0, 24], [0, 8]]), ...turned([...l([...START, [-3, 95]]), ...l([[-3, 80], [-6, 76]]), ...l([[-6, 58.6], [2, 57]]), ...l([[4, 42], [0, 24], [0, 8]])])],
    [...l([[4, 128], [14, 119], [27, 112]]), ...Array.from({ length: 9 }, (_, i) => { const t = 0.1 + i * 0.1, [x, z] = ring(18 + 132 * t, -6 + 51 * t); return g(x, z); }), ...l([[16, -44], [4, -42]]), ...turned(l([[4, 128], [12, 100], [-3, 95], [-3, 80], [-6, 76], [-6, 58.6], [2, 57], [4, 42]])).slice(1)],
    [...l(WEST), ...turned(l(EAST)).slice(1)],
  ),
  spawns: plan.spawns([[-26, 0, 127.6], [-16, 0, 129], [-8, 0, 127], [3, 0, 129], [14, 0, 127.4], [22, 0, 129], [32, 0, 127.8], [-34, 0, 129.4]].map(([x, , z]) => g(x!, z!))),
  posts: plan.posts, menu: { pos: [58, 8, 78], look: [-6, -6, -8] },
  ambience: [{ cue: "engine", at: [0, FLOOR + 10, 0], radius: 34, gain: 0.7 }, { cue: "creak", at: [0, FLOOR + 14, 0], radius: 40, gain: 0.6 }, { cue: "wind", at: [0, 8, 100], radius: 50, gain: 0.5 }, { cue: "wind", at: [0, 8, -100], radius: 50, gain: 0.5 }],
  build: (k) => { plan.build(k, half, middle); buried(k); },
};
export default overburden;
