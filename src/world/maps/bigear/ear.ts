/** The telescope: the dish and what holds it up, the ring you can run round, the towers, and the platform hung between them. */
import type { Kit } from "../../kit";
import { beam, paint, pole, type V2, type V3 } from "../../parts/forms";
import { blend, instead, lathe, luck, near, pare, seen, squeeze, stain, there } from "../../parts/hand";
import { cable } from "../../parts/hung";
import { hops, machine } from "../../parts/machine";
import { hash, limb, noise, placed, skin } from "../../parts/mesh";
import { write } from "../../parts/odds";
import type { Plan } from "../../parts/plan";
import { trussTower } from "../../parts/steel";
import { landing, rail, ramp, stairs } from "../../parts/ways";
import { flat } from "../../shapes";
import type { SurfaceId } from "../../surfaces";
import { BALL, DISH, EDGE, TOWERS, WALK, dishY, land } from "./land";
import { tubes } from "../../parts/lamps";
import { bay, bit, cabinet, cheeks, socket, spares, stand, taper } from "./things";

const TAU = Math.PI * 2, SPOKES = 60, HUB = 6, STEP = 4, RINGS = (DISH - HUB) / STEP, STEEL = 0xb8beb8, WHITE = paint("shipPaint", 0xe8e8e0), GREY = paint("shipPaint", 0x8a9296);
/** Heights: the platform's deck, the arm slung under it, and where the catwalks leave the towers. */
export const DECK = 22, ARM = 17, GATE = 24, SPAN = 17, TOP = 46;

/** Panels that are gone: ring from and to, how many spokes round from +x toward +z it starts, how many wide. Mirrored. In some a tree has come up, in some what fell makes a ramp. */
export const HOLES = [[1, 3, 2, 5], [2, 4, 12, 3], [4, 6, 25, 2], [4, 6, 6, 2], [5, 7, 15, 2], [7, 9, 1, 1], [7, 9, 20, 2], [8, 10, 10, 2], [9, 11, 26, 1], [10, 12, 5, 1], [10, 12, 16, 1], [11, 13, 22, 1], [12, 14, 12, 1]] as const;
const spoke = (i: number) => ((i % SPOKES) + SPOKES) % SPOKES, folded = (i: number) => { const s = spoke(i); return s < SPOKES / 2 ? s : SPOKES - 1 - s; };
const gone = (ring: number, i: number) => HOLES.some(([a, b, from, n]) => ring >= a && ring < b && folded(i) >= from && folded(i) < from + n) || (hash(ring * 7.3, folded(i) * 3.1) > 0.965 && ring > 1);
/** A point on the dish, `up` off it. */
export const on = (r: number, turn: number, up = 0): V3 => [Math.cos(turn) * r, dishY(r) + up, Math.sin(turn) * r];
/** Is there a sheet overhead here? */
export const covered = (r: number, turn: number) => !gone(Math.floor((r - HUB) / STEP), Math.floor((turn / TAU) * SPOKES));
/** The middle of a hole. */
export const hole = (n: number): { r: number; turn: number; wide: number } => { const [a, b, from, w] = HOLES[n]!; return { r: HUB + ((a + b) / 2) * STEP, turn: ((from + w / 2) / SPOKES) * TAU, wide: (w / SPOKES) * TAU * (HUB + ((a + b) / 2) * STEP) }; };

const LIP = paint("plating", 0x8a7468);
/** A bar whose ends run into something, so nobody draws them. 8 triangles. */
export const bar: typeof beam = (k, m, a, b, w, h) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const, L = Math.hypot(...d) || 1, was = k.batches.get(m.surf), v0 = (was?.pos.length ?? 0) / 3, i0 = was?.idx.length ?? 0; beam(k, m, a, b, w, h); const { idx, nor } = was ?? k.batches.get(m.surf)!, t = k.batches.get(m.surf)!; let n = i0;
  for (let i = i0; i < idx.length; i += 3) { const q = idx[i]! * 3; if (Math.abs(nor[q]! * d[0] + nor[q + 1]! * d[1] + nor[q + 2]! * d[2]) > 0.94 * L) continue; for (let j = 0; j < 3; j++) idx[n++] = idx[i + j]!; } idx.length = n; squeeze(t, v0, i0); };
/** Rain runs to the middle of the dish and leaves what it carries at the seams. Lichen comes in patches. */
const weather = ([x, , z]: V3, n: V3): V3 => {
  const r = Math.hypot(x, z), a = Math.atan2(Math.abs(z), x), patch = Math.max(0, noise(x / 5 + 40, Math.abs(z) / 5) - 0.52) * 2.2, run = Math.max(0, noise(a * 26, r / 13) - 0.5) * 1.1, low = 0.13 * Math.max(0, 1 - r / 34), f = 1 - run * 0.34 - low; if (n[1] < 0) return [f * 0.96, f, f * 0.95];
  return [f * (1 - patch * 0.24), f * (1 - patch * 0.17), f * (1 - patch * 0.3)];
};
/** One sheet from ring `j0` to `j1` and spoke `i0` to `i1`, with the seam along two of its sides and the rivets that are still in. 8 triangles or so. */
function sheet(g: Kit, at: (j: number, i: number, up: number) => V3, j0: number, j1: number, i0: number, i1: number, m: SurfaceId, tint: number, rivets: boolean) {
  const o = [at(j0, i0, 0), at(j0, i1, 0)] as const, wide = Math.hypot(o[0][0] - o[1][0], o[0][2] - o[1][2]), a = 0.032 / STEP, b = Math.min(0.2, 0.032 / Math.max(0.2, wide)) * (i1 - i0), A = a * 2.4, B = b * 2.4, d = -0.012, seam = blend(tint, 0x4a443c, 0.82);
  flat(g, m, [at(j0 + a, i0 + b, 0.012), at(j0 + a, i1 - b, 0.012), at(j1 - a, i1 - b, 0.012), at(j1 - a, i0 + b, 0.012)], tint, false); flat(g, m, [at(j0 - A, i0, d), at(j0 - A, i1, d), at(j0 + A, i1, d), at(j0 + A, i0, d)], seam, false); flat(g, m, [at(j0 + A, i0 - B, d), at(j0 + A, i0 + B, d), at(j1 - A, i0 + B, d), at(j1 - A, i0 - B, d)], seam, false);
  if (rivets) for (const [u, v] of [[a * 5, 0], [1 - a * 5, 1]] as const) { if (hash(j0 * 3.3 + u, i0 * 1.7 + v) > 0.75) continue; const j = j0 + (j1 - j0) * u, i = v ? i1 - b * 5 : i0 + b * 5, h = (0.035 / Math.max(0.3, wide)) * (i1 - i0); flat(g, "plating", [at(j, i - h, 0.022), at(j, i + h, 0.022), at(j + 0.0175, i + h, 0.022), at(j + 0.0175, i - h, 0.022)], 0x9a9488, false); }
}
export function dish(k: Kit) {
  const at = (j: number, i: number, up: number): V3 => on(HUB + j * STEP, (i / SPOKES) * TAU, up), panels: [number, number][] = []; for (let j = 0; j < RINGS; j++) for (let i = 0; i < SPOKES; i++) if (!gone(j, i)) panels.push([j, i]);
  const under = (g: Kit, j: number, i: number, tint: number) => flat(g, "limewash", [at(j, i, -0.07), at(j + 1, i, -0.07), at(j + 1, i + 1, -0.07), at(j, i + 1, -0.07)], tint);
  // a lip wherever the next one is missing
  const lips = (g: Kit, j: number, i: number) => { if (gone(j, i + 1)) bar(g, LIP, at(j, i + 1, 0.02), at(j + 1, i + 1, 0.02), 0.09, 0.16); if (j + 1 < RINGS && gone(j + 1, i)) bar(g, LIP, at(j + 1, i, 0.02), at(j + 1, i + 1, 0.02), 0.09, 0.16); if (gone(j, i - 1)) bar(g, LIP, at(j, i, 0.02), at(j + 1, i, 0.02), 0.09, 0.16); if (j === 0 || gone(j - 1, i)) bar(g, LIP, at(j, i, 0.02), at(j, i + 1, 0.02), 0.09, 0.16); };
  // it hears whatever hits it, and says it again from the middle, and its plates lie loose on their ribs
  const hull = { pos: [] as number[], idx: [] as number[] }; for (const [j, i] of panels) { const o = hull.pos.length / 3; hull.pos.push(...at(j, i, 0), ...at(j, i + 1, 0), ...at(j + 1, i + 1, 0), ...at(j + 1, i, 0)); hull.idx.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  instead(k, () => { for (const [j, i] of panels) { const v = 0.84 + 0.16 * hash(j * 3.7, i * 1.9) - (hash(i, j) > 0.93 ? 0.2 : 0), c = Math.round(v * 246); flat(k, "limewash", [at(j, i, 0), at(j, i + 1, 0), at(j + 1, i + 1, 0), at(j + 1, i, 0)], (c << 16) | (c << 8) | Math.round(c * 0.96)); under(k, j, i, 0xb4bab4); } }, (g) => machine(g, 5.4, panels.map(([j, i]) => {
      const mid = at(j + 0.5, i + 0.5, 0), n = mid.map((v, a) => ((a === 1 ? dishY(0) + BALL : 0) - v) / BALL) as V3; return hops(mid, n, 0.2, () => stain(g, () => {
      const q = hash(j * 5.1, folded(i) * 2.3), v = 0.87 + 0.13 * hash(j * 3.7, i * 1.9), c = Math.round(v * 250), odd = q > 0.955, tint = odd ? (q > 0.985 ? 0xe0a878 : 0xc4d4d4) : (c << 16) | (c << 8) | Math.round(c * (0.95 + 0.05 * hash(i, j * 2.2))), m = odd || q < 0.05 ? "shipPaint" : "limewash";
      // far out they are too wide to press in one
      if (j >= 6) { sheet(g, at, j, j + 1, i, i + 0.5, m, tint, true); sheet(g, at, j, j + 1, i + 0.5, i + 1, m, q > 0.5 ? tint : blend(tint, 0xb8b4a4, 0.14), true); } else sheet(g, at, j, j + 1, i, i + 1, m, tint, j > 0);
      under(g, j, i, blend(0xaab0aa, 0x8f8a7c, hash(i * 1.3, j * 4.1) * 0.6)); lips(g, j, i);
      }, weather)); }), { cue: null, hull, under: 0.1, echo: [0, dishY(0) + 1.5, 0] }));
  // ribs and hoops underneath, and the posts they rest on
  const rust = paint("shipPaint", 0x9a5a40);
  for (let i = 0; i < SPOKES; i += 3) for (let j = 1; j < RINGS; j += 2) { if (gone(j, i) && gone(j, i - 1)) continue; bar(k, rust, at(j, i, -0.09), at(Math.min(RINGS, j + 2), i, -0.09), 0.14, 0.3); }
  for (const [j, n] of [[2, 10], [5, 15], [8, 20], [11, 30]] as const) for (let i = 0; i < n; i++) { const q = ((i + 0.5) * SPOKES) / n; bar(k, rust, at(j, q - SPOKES / n / 2, -0.35), at(j, q + SPOKES / n / 2, -0.35), 0.16, 0.24); if (gone(j, Math.floor(q)) || gone(j - 1, Math.floor(q))) continue; const [x, y, z] = at(j, q, -0.5), foot = land.y(x, z); k.cyl("concrete", x, foot - 0.4, z, 0.55, 0.42, 0.8, 10, { tint: 0xc8c8bc }); k.cyl("plating", x, foot + 0.3, z, 0.15, 0.15, y - foot - 0.28, 8, { tint: 0xa89888 }); seen(k, (g) => { bit(g, "plating", x, foot + 0.39, z, 0.5, 0.05, 0.5, 0x8a7a70); bit(g, "plating", x, y - 0.03, z, 0.46, 0.05, 0.46, 0x8a5a48); }); }
}
/** Ring wall round the edge, on legs you can duck between. Its top is a road of its own. */
export function ringwalk(k: Kit) {
  const n = 72, [a, b] = WALK, y = EDGE + 0.06, t = 0.42, P = (r: number, i: number, h: number): V3 => [Math.cos((i / n) * TAU) * r, h, Math.sin((i / n) * TAU) * r];
  const run = (g: Kit, i: number, j: number, c: number, solid: boolean) => { flat(g, "concrete", [P(a, i, y), P(a, j, y), P(b, j, y), P(b, i, y)].reverse(), c, solid); flat(g, "concrete", [P(a, i, y - t), P(a, j, y - t), P(b, j, y - t), P(b, i, y - t)], c, solid); flat(g, "concrete", [P(b, i, y - t), P(b, i, y), P(b, j, y), P(b, j, y - t)], c, solid); flat(g, "concrete", [P(a, j, y - t), P(a, j, y), P(a, i, y), P(a, i, y - t)], c, solid); };
  // cast in lengths, leg to leg, with a gap of tar between: cut finer than it is walked on, so the edge of it bends
  instead(k, () => { for (let i = 0; i < n; i++) run(k, i, i + 1, i % 2 ? 0xe0dccc : 0xd8d4c4, true); }, (g) => stain(g, () => { for (let i = 0; i < n; i += 3) { const l = luck(P(63, i, y), 3), c = near(l, 0xdcd8c8, 0.07), gap = 0.012, q = (3 - gap) / 6; for (let j = 0; j < 6; j++) run(g, i + gap / 2 + j * q, i + gap / 2 + (j + 1) * q, c, false); const e = gap / 2; for (const [p, w] of [[P(a, i + e, 0), P(a, i - e, 0)], [P(b, i - e, 0), P(b, i + e, 0)]] as const) flat(g, "rubber", [[p[0], y - t, p[2]], [p[0], y - 0.01, p[2]], [w[0], y - 0.01, w[2]], [w[0], y - t, w[2]]], 0x50504c, false); flat(g, "rubber", [P(b, i - e, y - 0.01), P(b, i + e, y - 0.01), P(a, i + e, y - 0.01), P(a, i - e, y - 0.01)], 0x50504c, false); } }, (p, m) => { const damp = Math.max(0, noise(p[0] / 3 + 9, p[2] / 3) - 0.45) * 0.5, f = Math.abs(m[1]) < 0.5 && p[1] < y - 0.2 ? 0.74 : 1; return [f * (1 - damp), f * (1 - damp * 0.7), f * (1 - damp * 1.2)]; }));
  for (let i = 0; i < n; i += 3) for (const r of [a + 0.4, b - 0.4]) { const [x, , z] = P(r, i, 0), foot = land.y(x, z) - 0.4; k.box("concrete", x, foot, z, 0.45, y - t - foot, 0.45, { yaw: (-i / n) * TAU, tint: 0xd0ccbc, bevel: 0.03 }); }
}
/** A shield of spare panels leaning on a frame, for somebody to work behind. */
export function stack(k: Kit, r: number, turn: number, long = 3) {
  const [x, y, z] = on(r, turn), yaw = -turn; instead(k, () => { k.box("shipPaint", x, y - 0.35, z, 0.5, 1.7, long, { yaw, tint: 0xd8d8cc, bevel: 0.03 }); k.box("plating", x, y + 1.35, z, 0.62, 0.08, long + 0.1, { yaw, tint: 0x8a7468, bevel: 0 }); }, (g) => { const l = luck([x, y, z], 5); placed(g, [x, y, z], yaw, () => spares(g, l, long, r / Math.sqrt(BALL * BALL - r * r))); });
}

/** Open girder from `a` to `b`: four chords and their bracing. */
export function girder(k: Kit, a: V3, b: V3, w: number, deep: number, m = WHITE, bay = 3.4, bow = 0) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), H = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, sx = -(b[2] - a[2]) / H, sz = (b[0] - a[0]) / H, n = Math.max(1, Math.round(L / bay)), P = (t: number, e: number, low: boolean): V3 => [a[0] + (b[0] - a[0]) * t + (sx * e * w) / 2, a[1] + (b[1] - a[1]) * t - (low ? deep + bow * 4 * t * (1 - t) : 0.1), a[2] + (b[2] - a[2]) * t + (sz * e * w) / 2];
  for (let i = 0; i < n; i++) { const p = i / n, q = (i + 0.5) / n, s = (i + 1) / n; for (const e of [-1, 1]) { bar(k, m, P(p, e, false), P(s, e, false), 0.2, 0.26); bar(k, m, P(p, e, true), P(s, e, true), 0.2, 0.22); bar(k, m, P(p, e, false), P(q, e, true), 0.11); bar(k, m, P(q, e, true), P(s, e, false), 0.11); } bar(k, m, P(q, -1, true), P(q, 1, true), 0.1); bar(k, m, P(p, -1, false), P(p, 1, false), 0.1); }
}
/** A strip of deck between two points at one height. */
const strip = (k: Kit, a: V2, b: V2, y: number, w: number, rails: number[] = []) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = Math.atan2(b[0] - a[0], b[1] - a[1]), sx = Math.cos(yaw), sz = -Math.sin(yaw); k.box("tread", (a[0] + b[0]) / 2, y - 0.1, (a[1] + b[1]) / 2, w, 0.1, L, { yaw, bevel: 0, tint: 0xf0ece4, draw: rails.length ? { min: [0, 0.035, 0], max: [0, 0.008, 0] } : undefined }); for (const e of rails) { const o = e * (w / 2 - 0.05); rail(k, [a[0] + sx * o, y, a[1] + sz * o], [b[0] + sx * o, y, b[1] + sz * o], "iron", 0xc8ccc4); } };

/** A cabinet of electronics, big enough for one to hide behind. */
export const box = (k: Kit, p: V3, yaw: number, w: number, h: number, d: number, tint: number) => stand(k, p, yaw, [w, h, d], "shipPaint", tint, (g, l) => cabinet(g, l, w, h, d, tint));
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
    const c = lerp(a, b, 0.5), yaw = Math.atan2(b[0] - a[0], b[1] - a[1]); box(k, [c[0], DECK, c[1]], yaw, 1.1, 1.25, 2.2, 0xe0a83c); for (const u of [0.24, 0.76]) { const p = lerp(a, b, u); box(k, [p[0] * 0.95, DECK, p[1] * 0.95], yaw, 0.8, 1.15, 1.3, 0x8fa8b0); }
  });
  // the hub, with the cabin the receivers are worked from
  k.cyl("tread", 0, DECK - 0.12, 0, 6.4, 6.4, 0.12, 24, { tint: 0xf0ece4 }); k.cyl("shipPaint", 0, DECK - 1, 0, 6.5, 6.5, 0.8, 24, { solid: false, caps: false, tint: 0xd8d8cc }); const W = 2.9; for (const e of [-1, 1]) { k.wall("siding", "x", e * W, -W, W, DECK, DECK + 2.7, 0.16, [{ at: 0, w: 1.7, h: 2.3 }], { tint: 0xe8e4d8 }); k.wall("siding", "z", e * W, -W, W, DECK, DECK + 2.7, 0.16, [{ at: 0, w: e > 0 ? 2.6 : 1.7, h: e > 0 ? 1.2 : 2.3, sill: e > 0 ? 0.95 : 0 }], { tint: 0xe8e4d8 }); }
  k.slab("zinc", -W - 0.4, W + 0.4, DECK + 2.7, DECK + 2.86, -W - 0.4, W + 0.4, { tint: 0xe4e8e4, bevel: 0.02 }); tubes(k, 0, DECK + 2.6, 0, 1.4, 0.06, 0.16, "cool"); k.lamp([0, DECK + 1.4, 0], 0xffe8c8, 18, 7); box(k, [1.6, DECK + 2.86, 0], 0, 1.4, 1, 1.8, 0x8fa8b0); pole(k, WHITE, [-2, DECK + 2.8, 0], [-2, DECK + 8, 0], 0.05); k.box("lampAmber", -2, DECK + 8, 0, 0.2, 0.25, 0.2, { solid: false });
  // a kerb round the hub, frames round the openings, and the sets they listen on
  seen(k, (g) => {
    lathe(g, "shipPaint", [0, DECK, 0], [[6.4, -0.22], [6.53, -0.22], [6.53, 0.05], [6.36, 0.05], [6.36, 0]], { seg: 40, tint: 0xd0d2c8 }); const trim = 0x3f7f8c, frame = (yaw: number, w: number, y0: number, y1: number) => placed(g, [0, DECK, 0], yaw, () => { for (const e of [-1, 1]) bit(g, "paint", e * (w / 2 + 0.05), y0, W, 0.12, y1 - y0 + 0.1, 0.24, trim); bit(g, "paint", 0, y1, W, w + 0.22, 0.12, 0.26, trim); bit(g, y0 ? "paint" : "zinc", 0, y0 ? y0 - 0.06 : 0, W, w + (y0 ? 0.3 : 0), y0 ? 0.07 : 0.02, y0 ? 0.36 : 0.22, y0 ? trim : 0xc8ccc8); });
    for (const a of [0, Math.PI, -Math.PI / 2]) frame(a, 1.7, 0, 2.3); frame(Math.PI / 2, 2.6, 0.95, 2.15); for (const x of [-W, W]) for (const z of [-W, W]) bit(g, "paint", x, DECK, z, 0.22, 2.7, 0.22, 0xf0ece0); for (const e of [-1, 1]) write(g, "QUIET", [e > 0 ? 1.85 : -1.85, DECK + 1.75, e * (W + 0.09)], [e, 0, 0], [0, 1, 0], 0.26, 0x2a2622, { middle: true });
    // the sun shade over the window, and the lamp's bracket up the mast
    g.box("corrugated", W + 0.42, DECK + 2.3, 0, 0.8, 0.03, 2.9, { solid: false, bevel: 0, roll: -0.3, tint: 0xd8dcd4 }); for (const e of [-1.3, 1.3]) beam(g, GREY, [W + 0.1, DECK + 1.95, e], [W + 0.75, DECK + 2.2, e], 0.04); g.cyl("rubber", -2, DECK + 7.92, 0, 0.13, 0.13, 0.1, 8, { solid: false }); lathe(g, "rubber", [-2, DECK + 8.25, 0], [[0.14, 0], [0.12, 0.05], [0, 0.09]], { seg: 8, tint: 0x505050 }); for (const a of [0.6, 2.7, 4.8]) taper(g, "rubber", [-2, DECK + 6.4, 0], [-2 + Math.cos(a) * 2, DECK + 2.88, Math.sin(a) * 2], 0.012, 0.012, 0x404040, 4, false);
  });
  for (const e of [-1, 1]) stand(k, [1.86, DECK, e * 2.55], e > 0 ? Math.PI : 0, [1.84, 1.94, 0.5], "enamel", 0x8a9894, (g, l) => (["tape", "scope", "dials"] as const).forEach((kind, i) => placed(g, [0, 0, -0.24], 0, () => bay(g, l, (i - 1) * 0.61, kind))));
  // down to the arm: a bow of steel that swings under the lot
  k.cyl("shipPaint", 0, ARM + 0.4, 0, 1.4, 1.4, DECK - ARM - 0.6, 18, { tint: 0xd8d8cc }); k.box("tread", 0, ARM - 0.1, 0, 44, 0.1, 3, { bevel: 0, tint: 0xf0ece4 }); girder(k, [-22, ARM - 0.1, 0], [5.6, ARM - 0.1, 0], 2.8, 0.9, WHITE, 3.2, 3.6); girder(k, [5.6, ARM - 0.1, 0], [22, ARM - 0.1, 0], 2.8, 0.9, WHITE, 3.2); for (const e of [-1, 1]) for (const [a, b] of [[-21.9, -19.3], [-17, -3], [3, 6.5], [17.5, 21.9]] as const) rail(k, [a, ARM, e * 1.45], [b, ARM, e * 1.45], "iron", 0xc8ccc4); for (const e of [-1, 1]) rail(k, [e * 21.95, ARM, -1.4], [e * 21.95, ARM, 1.4], "iron", 0xc8ccc4);
  for (const s of [1, -1] as const) { stairs(k, -17.2, ARM, s * 3, "x+", 2.1, DECK - ARM, { kind: "iron", rails: [1, -1] }); landing(k, -19.3, -17.2, ARM, s > 0 ? 1.3 : -4.1, s > 0 ? 4.1 : -1.3, { rails: ["x0", s > 0 ? "z1" : "z0"] }); }
  for (const x of [-14.5, 19.5]) box(k, [x, ARM, 0], 0, 1.2, 1.15, 1.4, 0xe0a83c);
  // the long needle at one end of it
  k.box("shipPaint", -17, ARM - 4.4, 0, 2, 2.2, 2, { tint: 0xe0a83c, bevel: 0.06 }); for (let i = 0; i < 7; i++) k.cyl("shipPaint", -17, ARM - 4.6 - (i + 1) * 1.9, 0, 0.18 + (6 - i) * 0.09, 0.26 + (6 - i) * 0.09, 1.86, 12, { tint: i % 2 ? 0xd8583a : 0xf0ece0 });
  dome(k); for (const s of [1, -1]) plan.post([0.4, DECK, s * 4.6], [2.4, DECK, s * 4.4], { team: s > 0 ? 0 : 1, marksman: true });
}
/** The great white ball at the other end: a room with a hole in the floor. Drop in from the arm, or hook in at a door. */
export const DOME = { x: 12, y: 11, r: 5.2 };
function dome(k: Kit) {
  const { x, y, r } = DOME, U = 28, E = [-0.62, -0.4, -0.12, 0.16, 0.44, 0.7, 0.95, 1.2], grid = (U: number, E: readonly number[], q: number) => Array.from({ length: U }, (_, i) => E.map((e): V3 => [x + Math.cos((-i / U) * TAU) * Math.cos(e) * q, y + Math.sin(e) * q, Math.sin((-i / U) * TAU) * Math.cos(e) * q])), door = (i: number, j: number) => { const a = i % (U / 2); return j >= 1 && j < 4 && (a === 6 || a === 7); };
  instead(k, () => { skin(k, "paint", grid(U, E, r), { closed: true, crease: 0.3, tint: 0xfaf8f0, skip: door }); skin(k, "paint", grid(U, E, r - 0.16), { closed: true, crease: 0.3, flip: true, tint: 0xd8dcd8, skip: door }); }, (g) => ball(g));
  const floor = y - 2.05, n = 24; for (let i = 0; i < n; i++) { const p = (q: number, j: number, h: number): V3 => [x + Math.cos((j / n) * TAU) * q, h, Math.sin((j / n) * TAU) * q], hi = [p(1.7, i, floor), p(1.7, i + 1, floor), p(4.75, i + 1, floor), p(4.75, i, floor)]; flat(k, "tread", [...hi].reverse(), 0xf0ece4); flat(k, "shipPaint", [p(1.7, i, floor - 0.14), p(1.7, i + 1, floor - 0.14), p(4.75, i + 1, floor - 0.14), p(4.75, i, floor - 0.14)], 0xc8c8bc); flat(k, "shipPaint", [p(1.7, i, floor - 0.14), p(1.7, i, floor), p(1.7, i + 1, floor), p(1.7, i + 1, floor - 0.14)].reverse(), 0xe0a83c); }
  for (const s of [1, -1]) { const z0 = s > 0 ? 4.4 : -6, z1 = s > 0 ? 6 : -4.4; instead(k, () => landing(k, x - 1.4, x + 1.4, floor, z0, z1, { rails: ["x0", "x1"] }), (g) => { landing(g, x - 1.4, x + 1.4, floor, z0, z1, {}); for (const e of [-1.37, 1.37]) rail(g, [x + e, floor, s * 5.12], [x + e, floor, s * 6], "iron"); }); k.lamp([x + 1.6 * s, y + 1.4, s * 1.4], 0xffe0b0, 30, 8); }
  stand(k, [x + 3.1, floor, 0], 0, [1.2, 1.3, 2], "shipPaint", 0x8fa8b0, (g, l) => cabinet(g, l, 1.2, 1.3, 2, 0x8fa8b0)); k.cyl("shipPaint", x, y + r - 0.6, 0, 1.9, 1.9, ARM - y - r + 0.4, 18, { tint: 0xe0a83c });
  // what all of it is for: the horn that hears, looking down through the floor
  seen(k, (g) => {
    const top = y + r - 0.6; lathe(g, "shipPaint", [x, top - 2.2, 0], [[0.98, 0], [1.02, 0.03], [0.98, 0.06], [0.46, 1.05], [0.42, 1.5], [0.5, 1.52], [0.5, 1.6], [0.36, 1.62], [0.36, 2.2]], { seg: 20, tint: (_, j) => (j < 3 || (j > 4 && j < 8) ? [0.72, 0.5, 0.2] : [0.82, 0.8, 0.72]) }); lathe(g, "paint", [x, top - 2.2, 0], [[0, 1.05], [0.44, 1.04], [0.47, 0.99], [0.58, 0.78], [0.6, 0.72], [0.96, 0]], { seg: 20, tint: (_, j) => (j < 2 ? [0.05, 0.05, 0.05] : j === 2 || j === 4 ? [0.3, 0.26, 0.2] : [0.62, 0.52, 0.38]) }); for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5; beam(g, paint("plating", 0x8a9296), [x + Math.cos(a) * 0.47, top - 0.72, Math.sin(a) * 0.47], [x + Math.cos(a) * 1.5, top, Math.sin(a) * 1.5], 0.05); }
    // its cables, down the wall to the cabinet
    for (const [z, c] of [[-0.35, 0x34383a], [-0.2, 0x8a3a2c], [-0.08, 0x34383a]] as const) limb(g, "rubber", [[x + 0.3, top - 0.5, z * 0.5], [x + 1.2, top - 0.14, z], ...[1.05, 0.75, 0.45, 0.15, -0.1].map((e): V3 => [x + Math.cos(e) * 4.93, y + Math.sin(e) * 4.93, z]), [x + 4.2, floor + 0.5, z], [x + 3.6, floor + 0.6, z]], () => 0.028, 5, { solid: false, soup: false, crease: -1, tint: c });
    limb(g, "enamel", Array.from({ length: 25 }, (_, i): V3 => [x + Math.cos((i / 24) * TAU) * 1.71, floor + 0.025, Math.sin((i / 24) * TAU) * 1.71]), () => 0.035, 5, { solid: false, soup: false, crease: -1, tint: 0xf0b41c });
  });
}
/** The ball as it's seen: the same shell cut four times as fine, with its seams, its door frames and the weather on it. */
function ball(g: Kit) {
  const { x, y, r } = DOME, U = 56, rows = [-0.62, -0.51, -0.4, -0.26, -0.12, 0.02, 0.16, 0.3, 0.44, 0.57, 0.7, 0.825, 0.95, 1.075, 1.2], P = (i: number, e: number, q: number): V3 => { const a = (-i / U) * TAU; return [x + Math.cos(a) * Math.cos(e) * q, y + Math.sin(e) * q, Math.sin(a) * Math.cos(e) * q]; }, shell = (q: number) => Array.from({ length: U }, (_, i) => rows.map((e) => P(i, e, q))), door = (i: number, j: number) => { const a = i % (U / 2); return j >= 2 && j < 8 && a >= 12 && a < 16; }, R = r - 0.05, I = r - 0.21;
  const dirt = (i: number, j: number): V3 => { const run = Math.max(0, noise((i % U) * 0.9 + 3, 2) - 0.42) * Math.max(0, 1 - Math.abs(j - 7) / 9) * 0.5, low = j < 3 ? 0.16 - j * 0.04 : 0, f = 1.1 - run - low - 0.05 * hash(Math.floor((i % U) / 4), Math.floor(j / 4)); return [f, f * 0.985, f * 0.94]; };
  skin(g, "paint", shell(R), { closed: true, crease: 0.3, tint: dirt, skip: door }); skin(g, "paint", shell(I), { closed: true, crease: 0.3, flip: true, tint: (_, j) => (j < 2 ? [0.62, 0.64, 0.62] : [0.7, 0.72, 0.7]), skip: door });
  // it came up the hill in fourteen pieces: a strip over every joint
  const across = (i: number, e0: number, e1: number, q: number, w: number, out: boolean, tint: number) => { const p = [P(i - w, e0, q), P(i - w, e1, q), P(i + w, e1, q), P(i + w, e0, q)]; flat(g, "paint", out ? p.reverse() : p, tint, false); };
  for (let i = 0; i < U; i += 4) for (let j = 0; j < rows.length - 1; j++) { if (door(i, j) || door((i + U - 1) % U, j)) continue; const e0 = rows[j]!, e1 = rows[j + 1]!, w = 0.075 / Math.cos((e0 + e1) / 2); across(i, e0, e1, R + 0.016, w, true, 0xd4d2c6); across(i, e0, e1, I - 0.014, w * 0.8, false, 0xa8b0ac); }
  for (const e of [-0.12 - 0.14, 0.44 + 0.13, 0.95]) for (let i = 0; i < U; i++) { const j = rows.findIndex((v) => v > e + 0.001) - 1; if (door(i, j) || (j > 0 && Math.abs(rows[j]! - e) < 0.001 && door(i, j - 1))) continue; const h = 0.008; const p = [P(i, e - h, R + 0.012), P(i, e + h, R + 0.012), P(i + 1, e + h, R + 0.012), P(i + 1, e - h, R + 0.012)]; flat(g, "paint", p.reverse(), 0xcac8bc, false); }
  // the edge of the shell, where it's cut
  for (let i = 0; i < U; i++) flat(g, "paint", [P(i, -0.62, R), P(i + 1, -0.62, R), P(i + 1, -0.62, I), P(i, -0.62, I)].reverse(), 0xa8a89c, false); limb(g, "enamel", Array.from({ length: U + 1 }, (_, i) => P(i, -0.62, R - 0.03)), () => 0.055, 5, { solid: false, soup: false, crease: -1, tint: 0xd8583a });
  for (const s of [0, U / 2]) {
    const e = rows.slice(2, 9), ring: [number, number][] = [...[12, 13, 14, 15].map((i): [number, number] => [i, e[0]!]), ...e.slice(0, -1).map((v): [number, number] => [16, v]), ...[16, 15, 14, 13].map((i): [number, number] => [i, e.at(-1)!]), ...e.slice(1).reverse().map((v): [number, number] => [12, v])]; ring.push(ring[0]!);
    for (let n = 0; n + 1 < ring.length; n++) { const [i, a] = ring[n]!, [j, b] = ring[n + 1]!; flat(g, "paint", [P(s + i, a, R), P(s + i, a, I), P(s + j, b, I), P(s + j, b, R)].reverse(), 0xc4c4b8, false); }
    for (const q of [R + 0.01, I - 0.01]) limb(g, "enamel", ring.map(([i, v]) => P(s + i, v, q)), () => 0.055, 5, { solid: false, soup: false, crease: 0.2, tint: 0xd8583a });
  }
}

/** One of the great cables. It hums when it's hit, and the knock runs along it. */
function wire(g: Kit, a: V3, b: V3, r: number, tint: number) { const n = 12, pts = Array.from({ length: n + 1 }, (_, i) => a.map((v, j) => v + ((b[j]! - v) * i) / n) as V3); cable(g, pts, (_, i) => i === 0 || i === n, (p, q) => taper(g, "shipPaint", p, q, r, r, tint, 8, false), undefined, { cry: ["bell_temple", 0.4] }); }
/** One tower, drawn with the platform away along -x: the concrete, the stair up the back of it, the footbridge out, and the cables both ways. */
export function tower(k: Kit, anchor?: number) {
  const c = paint("concrete", 0xe0dccc); k.box("concrete", 0, -1, 0, 9, 1.5, 9, { tint: 0xd0ccbc, bevel: 0.06 }); for (const [a, b, q0, q1] of [[-1, 15, 4.2, 3.8], [15, 31, 3.6, 3.2], [31, TOP, 3, 2.6]] as const) { k.cyl(c.surf, 0, a, 0, (q0 / 2) * 1.41, (q1 / 2) * 1.41, b - a, 4, { yaw: Math.PI / 4, tint: c.tint }); k.box("concrete", 0, b - 0.2, 0, q1 + 0.5, 0.4, q1 + 0.5, { tint: 0xc8c4b4, bevel: 0.04 }); } k.box("shipPaint", 0, TOP + 0.2, 0, 2.2, 0.7, 2.8, { tint: 0xd8583a, bevel: 0.06 }); k.cyl("shipPaint", 0, TOP + 0.9, 0, 1.9, 0.05, 2.6, 4, { yaw: Math.PI / 4, tint: 0xd8583a });
  k.box("concrete", 7.3, -1, 0, 5.7, 1.5, 7.7, { tint: 0xc8c4b4, bevel: 0.05 }); ramp(k, [7.3, 0.02, -5.7], [7.3, 0.5, -3.84], 2.6, { m: paint("concrete", 0xd0ccbc), cleats: false, thick: 0.4 }); trussTower(k, 7.4, 0.5, 0, 8, { w: 4.6, rise: (GATE - 0.5) / 8, tint: STEEL }); landing(k, 2.1, 5.15, GATE, -1.9, 1.9, {}); landing(k, -4.6, -2.1, GATE, -1.9, 1.9, {}); for (const e of [-1, 1]) { landing(k, -4.6, 5.15, GATE, e > 0 ? 1.9 : -3.8, e > 0 ? 3.8 : -1.9, { rails: [e > 0 ? "z1" : "z0"] }); beam(k, GREY, [0, GATE - 4, e * 1.7], [0, GATE - 0.2, e * 3.6], 0.2); beam(k, GREY, [-1.7, GATE - 4, e * 1], [-4.4, GATE - 0.2, e * 2.4], 0.2); rail(k, [-4.55, GATE, e * 1.4], [-4.55, GATE, e * 3.75]); }
  // the footbridge out, hung from two cables of its own
  const from = -4.6, to = -(TOWERS[0].x - SPAN - 1.6), n = 14, P = (t: number, e = 0, up = 0): V3 => [from + (to - from) * t, GATE + (DECK - GATE) * t - 4 * t * (1 - t) * 2 + up, e], W = 1.35, L = from - to; for (let i = 0; i < n; i++) { const p = i / n, q = (i + 1) / n; ramp(k, P(p), P(q), W * 2, { m: paint("tread", 0xf0ece4), thick: 0.08, cleats: false }); for (const e of [-W, W]) { rail(k, P(p, e * 0.97), P(q, e * 0.97), "iron", 0xc8ccc4); const hang = (t: number) => P(t, e * 1.25, 1.4 + (2 * t - 1) ** 2 * 6); bar(k, GREY, hang(p), hang(q), 0.07); bar(k, GREY, P(p, e), hang(p), 0.04); } if ((i > 0 && i < 5) || i === 8 || i === 9) { const e = i < 3 || i > 6 ? W : -W, at = P((p + q) / 2, e, 0.05); k.box("corrugated", ...at, L / n - 0.06, 1.95, 0.06, { roll: Math.atan2(P(p)[1] - P(q)[1], L / n), bevel: 0, tint: 0xd8dcd4 }); } if (i % 4 === 2) { const z = i % 8 === 2 ? 0.75 : -0.75, tint = 0xe0a83c; instead(k, () => k.box("shipPaint", ...P((p + q) / 2, z, -0.05), 1.7, 1.15, 0.9, { tint, bevel: 0.05 }), (g) => placed(g, P((p + q) / 2, z, 0.005), 0, () => placed(g, [0, 0, 0], Math.PI / 2, () => cabinet(g, luck([i, 0, z]), 0.9, 1.12, 1.68, tint)), { roll: Math.atan2(P(p)[1] - P(q)[1], L / n) })); } }
  seen(k, (g) => {
    // posts for the screens, stays from their heads, and somewhere for the bridge's own cables to end
    for (const i of [1, 2, 3, 4, 8, 9]) { const e = i < 3 || i > 6 ? W : -W, o = e + Math.sign(e) * 0.07; for (const t of [i / n + 0.003, (i + 1) / n - 0.003]) { const a = P(t, o, -0.05), b = P(t, o, 2.02); bar(g, GREY, a, b, 0.07); bar(g, GREY, P(t, o, 1.6), P(t, o + Math.sign(e) * 0.5, -0.02), 0.04); } bar(g, GREY, P(i / n, o, 1.98), P((i + 1) / n, o, 1.98), 0.06, 0.05); }
    for (const e of [-1, 1]) { const z = e * W * 1.25, a = P(0, z, 7.4), b = P(1, z, 7.4); bar(g, GREY, a, [-1.55, GATE + 9.3, e * 1.2], 0.07); bit(g, "plating", -1.62, GATE + 9.05, e * 1.2, 0.12, 0.5, 0.4, 0x8a5a48); taper(g, "shipPaint", [b[0], DECK, z], [b[0], b[1] + 0.12, z], 0.12, 0.08, 0xd8583a, 10); bit(g, "plating", b[0], DECK, z, 0.5, 0.05, 0.5, 0x8a8078); bar(g, GREY, b, [b[0] - 6, DECK + 0.1, e * 1.27], 0.06); for (const h of [2.9, 5.2]) if (e > 0) bar(g, paint("shipPaint", 0xd8583a), [b[0], DECK + h, -z], [b[0], DECK + h, z], 0.12); }
  });
  // what really holds the platform up, and what holds the tower up against it
  const rope = paint("shipPaint", 0x5a6064), foot: V3 = [-(TOWERS[0].x - SPAN) + 0.6, DECK + 0.2, 0]; for (const e of [-0.9, -0.3, 0.3, 0.9]) instead(k, () => pole(k, rope, [-1, TOP + 0.6, e], [foot[0], foot[1], e], 0.09, false, 6), (g) => { const head: V3 = [-1, TOP + 0.6, e], end: V3 = [foot[0], DECK + 0.32, e]; wire(g, end, head, 0.09, rope.tint); socket(g, end, head, 0.09); cheeks(g, [end[0], DECK, e], 0.34, 0.46); });
  const ends = anchor === undefined ? 2 : anchor + 0.36, wide = anchor === undefined ? 2.4 : 1.1; for (const e of [-1, 1]) instead(k, () => pole(k, rope, [1, TOP + 0.6, e * 0.8], [47, 2, e * 2.4], 0.11, false, 6), (g) => { const head: V3 = [1, TOP + 0.6, e * 0.8], end: V3 = [47, ends, e * wide]; wire(g, end, head, 0.11, rope.tint); if (anchor !== undefined) { socket(g, end, head, 0.11); cheeks(g, [47, anchor - 0.02, e * wide], 0.42, 0.56); } });
  seen(k, (g) => {
    bit(g, "plating", foot[0], DECK, 0, 1.1, 0.04, 2.5, 0x7a7068); const c = there([0, 0, 0]); for (const e of [-0.9, -0.3, 0.3, 0.9]) g.cyl("plating", -1.02, TOP + 0.52, e - 0.07, 0.46, 0.46, 0.14, 9, { pitch: Math.PI / 2, solid: false, tint: 0x8a8078 }); for (const e of [-0.8, 0.8]) g.cyl("plating", 1.02, TOP + 0.5, e - 0.08, 0.5, 0.5, 0.16, 9, { pitch: Math.PI / 2, solid: false, tint: 0x8a8078 });
    // which one it is, for whoever is out on the dish; and plates over the gap round the shaft
    write(g, Math.abs(c[2]) < 1 ? "1" : g.mirrored ? "3" : "2", [-1.8, 19.6, 0], [0, 0, 1], [0, 1, 0], 3, 0xe85a34, { middle: true, thick: 0.5 }); for (const x of [-1.9, 1.9]) bit(g, "tread", x, GATE - 0.05, 0, 0.5, 0.055, 3.9, 0xd8d4cc); for (const z of [-1.75, 1.75]) bit(g, "tread", 0, GATE - 0.05, z, 3.4, 0.055, 0.42, 0xd8d4cc);
    // a ladder of cramps up the back, that only the painter uses
    for (let y = GATE + 1; y < TOP - 0.6; y += 0.42) { const x = y < 31 ? 1.8 - (y - 15) * 0.0125 : 1.5 - (y - 31) * 0.0133; pare(g, () => bit(g, "rubber", x + 0.03, y, 0.9, 0.08, 0.03, 0.32, 0x8a5a48), (nx, _y, nz) => nx < -0.9 || Math.abs(nz) > 0.9); }
  });
}
