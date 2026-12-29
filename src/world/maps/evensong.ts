import type { Kit, MapPlan } from "../kit";
import { bell } from "../parts/bells";
import { building, flatRoof, STYLES } from "../parts/buildings";
import { beam, paint, pole, prism, solid, type Paint, type V2, type V3 } from "../parts/forms";
import { birch, broadleaf, bush, cypress, ivy, tufts, flowers } from "../parts/green";
import { boulder, ground, horizon, stones } from "../parts/ground";
import { luck, mossy, near, seen, stain, there } from "../parts/hand";
import { item, signboard } from "../parts/inside";
import { machine, sheds } from "../parts/machine";
import { colonnade, column, curtainWall, lowWall, ruin } from "../parts/masonry";
import { noise, placed, skin, stick } from "../parts/mesh";
import { write } from "../parts/odds";
import { MOODS } from "../parts/moods";
import { place, Plan, type Spot } from "../parts/plan";
import { rail, stairs, takeoff, wallLamp } from "../parts/ways";
import { bench, gravestone } from "../parts/yard";
import { unseen } from "../shapes";
import { arched, around, chunk, cut, E, face, flagged, flags, ghost, grain, instead, inWall, N, quoined, reskin, S, spin, swap, TOP as LID, UNDER, W, ivyRolls, mossed, warp, without } from "./evensong/stone";
import { bale, candle, cask, chair, cloisterPier, drum, headstone, heap, openBook, pier, ringCross, well } from "./evensong/things";

/*
 * What's left of an abbey, an hour before sunset. The church lies along the map, open to the sky, with the bell tower standing over the middle of it.
 * One half is drawn and turned round for the other: a nave, its west front, a cloister on the left of it, graves on the right, and a yard to start in. So going up one side you pass a cloister and then a graveyard.
 * Ways over: the nave, straight through under the bell; either flank; and the high road, off the cloister roof, up a flying buttress, along the top of the nave wall and through the belfry.
 */
const plan = new Plan("turn"), SIDE = 26, END = 54, NAVE = 6.2, TOP = 8, WALK = 3.4, TZ = 6.5, TX = 7.4, ROOF = 13.6, FRONT = 30, WALL = 4;
const ASHLAR = paint("castle", 0xfff2e2), DRESSED = paint("limewash", 0xf2e4cc), WORN = paint("rubbleWall", 0xfff0e0), PAVE = paint("limewash", 0xd8ccb8), TRIM = [DRESSED, paint("limewash", 0xe2d2b8), paint("limewash", 0xeadbc2)], CASTLE = paint("castle", 0xfff0e0);

const paved = (x: number, z: number) => Math.min(1, Math.max(0, noise(x / 2.8, z / 2.8) * 1.5));
/** Inside either abbot's house, or close against its walls. */
const indoors = (x: number, z: number) => { const s = z < 0 ? -1 : 1; return x * s > -25.2 && x * s < -12.8 && z * s > 34 && z * s < 43.2; };
const land = ground({
  x: [-SIDE, SIDE], z: [-END, END], s: "meadow", tint: 0xfff4dc, steep: null, beyond: 160,
  height: (x, z) => { const out = Math.max(Math.abs(x) - SIDE - 4, Math.abs(z) - END - 4, 0); return Math.min(9, out * 0.1) * noise(x / 40 + 2, z / 40); },
  patches: [
    { s: "cobble", tint: 0xf0ece4, where: (x, z) => (Math.abs(x) < 11.4 && Math.abs(z) < 29.6 ? paved(x, z) : 0) },
    { s: "leafLitter", tint: 0xffd8a8, where: (x, z) => (!indoors(x, z) && (Math.abs(x) > 12 || Math.abs(z) > 31) ? Math.max(0, noise(x / 5 + 7, z / 5) * 1.7 - 0.95) : 0) },
  ],
  ways: [-1, 1].map((s) => ({ pts: [[0, s * 31], [s * 0.6, s * 38], [0, s * 45], [0, s * 53]] as V2[], w: 3, s: "gravel" as const, tint: 0xd4d0cc, shoulder: 0.1 })),
});

function half(k: Kit) { nave(k); front(k); tower(k); cloister(k); graves(k); yard(k); fights(); }

/** A wall with pointed openings in it, along x or z. */
function pierced(k: Kit, m: Paint, axis: "x" | "z", at: number, a: number, b: number, y0: number, y1: number, thick: number, holes: { at: number; w: number; sill: number; h: number }[]) {
  k.wall(m.surf, axis, at, a, b, y0, y1, thick, holes, { tint: m.tint }); for (const h of holes) { const top = y0 + h.sill + h.h; k.arch(m.surf, axis, at, h.at, h.w, top - h.w * 0.72, top, thick, 0.5, m.tint); }
}
/** Dressed stones up the sides of an opening and round its point, standing a little proud of both faces and cut to fit each other. `ch` is how far their edges are cut back, and none for a window nobody gets close to. `sides` is which faces of the wall can be seen. */
function dress(k: Kit, axis: "x" | "z", at: number, u: number, w: number, y0: number, top: number, thick: number, o: { ch?: number; sides?: readonly number[]; buried?: boolean } = {}) {
  const ghosted = (p: number, y: number, a: number, h: number, roll: number, t: number) => (axis === "x" ? ghost(k, DRESSED.surf, [p, y, at, a, h, thick + 0.12], { roll, solid: false, tint: t }) : ghost(k, DRESSED.surf, [at, y, p, thick + 0.12, h, a], { pitch: -roll, solid: false, tint: t })), spring = top - w * 0.72;
  for (const e of [-1, 1]) for (let y = y0, i = 0; y < spring - 0.05; y += 0.42, i++) ghosted(u + e * (w / 2 + (i % 2 ? 0.14 : 0.08)), y, i % 2 ? 0.34 : 0.24, Math.min(0.4, spring - y), 0, i % 3 ? DRESSED.tint : 0xe2d2b8);
  const P = (i: number, out = 0.06): V2 => { const c = -Math.cos((Math.PI * i) / 12), h = Math.sqrt(Math.max(0, 1 - c * c)) * (w / 2) * 0.8 + 0.25 * (1 - Math.abs(c)) * w; return [u + c * (w / 2 + out), Math.min(top - 0.02, spring + h)]; };
  for (let i = 0; i < 12; i++) { const [p, q] = [P(i), P(i + 1)], a = Math.atan2(q[1] - p[1], q[0] - p[0]), L = Math.hypot(q[0] - p[0], q[1] - p[1]); ghosted((p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - 0.1, L + 0.03, 0.24, a, i % 2 ? DRESSED.tint : 0xe2d2b8); }
  if (o.buried) return;
  seen(k, (g) => {
    const ch = o.ch ?? 0.016, half = thick / 2 + 0.06, n = Math.max(1, Math.round((spring - y0) / 0.42)), p = (spring - y0) / n, l = luck([u, y0, at], 41), tone = () => { const m = l.pick(TRIM); return { ...m, tint: near(l, m.tint, 0.05) }; };
    if (spring - y0 > 0.1) for (const e of [-1, 1]) for (let i = 0; i < n; i++) { const long = (i + (e > 0 ? 1 : 0)) % 2, a = u + e * (w / 2 - 0.04), b = u + e * (w / 2 + (long ? 0.31 : 0.2)); inWall(g, tone(), axis, at, half, [[a, y0 + p * i], [b, y0 + p * i], [b, y0 + p * (i + 1)], [a, y0 + p * (i + 1)]], ch, long ? [0, 1, 2, 3] : [1, 3], o.sides); }
    arched(g, TRIM.map((m) => ({ ...m, tint: near(l, m.tint, 0.04) })), axis, at, half, Array.from({ length: 13 }, (_, i) => P(i, 0)), 0.04, 0.2, top - y0 > 6 ? 0 : ch);
  });
}

// ---------------------------------------------------------------- the church
const PIERS = [6.9, 11.5, 16.1, 20.7, 25.3, 29.3], GAP: V2 = [17.0, 19.8];
function nave(k: Kit) {
  for (const s of [-1, 1] as const) {
    const X = s * NAVE;
    // arches down both sides, the wall over them pierced, and a walk along the top of it
    for (const z of PIERS) instead(k, () => { k.cyl("limewash", X, 0, z, 0.62, 0.62, 2.9, 14, { tint: 0xe6d8c0 }); for (const [a, b] of [[0.62, 0], [-0.62, 0], [0, 0.62], [0, -0.62]] as const) k.cyl(DRESSED.surf, X + a, 0.3, z + b, 0.15, 0.15, 2.4, 8, { solid: false, tint: DRESSED.tint }); k.box(DRESSED.surf, X, 0, z, 1.7, 0.32, 1.7, { tint: DRESSED.tint, bevel: 0.05 }); k.cyl(DRESSED.surf, X, 2.6, z, 0.66, 0.95, 0.4, 14, { tint: DRESSED.tint }); }, (g) => pier(g, X, z, paint("limewash", 0xe6d8c0), DRESSED, luck([X, 0, z], 42)));
    for (let i = 0; i + 1 < PIERS.length; i++) {
      const z0 = PIERS[i]!, z1 = PIERS[i + 1]!, c = (z0 + z1) / 2, w = z1 - z0 - 1.3, down = s > 0 && i === 2, top = down ? 5.2 : TOP; k.slab(ASHLAR.surf, X - 0.55, X + 0.55, 3, 5.2, z0 - (i ? 0 : 0.5), z0 + 0.65, { bevel: 0, tint: ASHLAR.tint }); k.slab(ASHLAR.surf, X - 0.55, X + 0.55, 3, 5.2, z1 - 0.65, z1 + (i === 4 ? 0.5 : 0), { bevel: 0, tint: ASHLAR.tint });
      k.arch(ASHLAR.surf, "z", X, c, w, 3, 5.2, 1.1, 0.35, ASHLAR.tint); voussoirs(k, X, c, w, 3);
      if (!down) { pierced(k, ASHLAR, "z", X, z0, z1, 5.2, top - 0.2, 1, [{ at: c, w: 1.5, sill: 0.35, h: 1.95 }]); dress(k, "z", X, c, 1.5, 5.55, 7.5, 1, { ch: 0 }); k.slab(DRESSED.surf, X - 0.62, X + 0.62, 5.1, 5.26, z0, z1, { tint: DRESSED.tint, bevel: 0.03, solid: false }); walked(k, X, z0 - (i ? 0 : 0.4), z1 + (i === 4 ? 0.7 : 0)); }
      else { // the bay that fell: jump it, or go down into it and up the other side
        for (const [a, b] of [[z0, GAP[0]], [GAP[1], z1]] as const) { k.slab(ASHLAR.surf, X - 0.5, X + 0.5, 5.2, TOP - 0.2, a, b, { bevel: 0, tint: ASHLAR.tint }); walked(k, X, a, b); } for (let j = 0; j < 7; j++) k.box(ASHLAR.surf, X + k.rand(-0.2, 0.2), 5.15, GAP[0] + 0.25 + j * 0.39, 0.9, k.rand(0.1, 0.5) + Math.abs(j - 3) * 0.22, 0.4, { tint: ASHLAR.tint, bevel: 0.04, yaw: k.rand(-0.2, 0.2) }); takeoff(k, [X - 0.6, GAP[0] - 0.12], [X + 0.6, GAP[0] - 0.12], TOP); takeoff(k, [X - 0.6, GAP[1] + 0.12], [X + 0.6, GAP[1] + 0.12], TOP); }
    }
    // stubs of the vault that used to spring across
    for (const z of PIERS.slice(1, 5)) { k.box(DRESSED.surf, X - s * 0.62, 5.2, z, 0.3, 0.5, 0.5, { tint: DRESSED.tint, solid: false }); for (let q = 0; q < 3; q++) { const a = q * 0.24, b = (q + 1) * 0.24; beam(k, DRESSED, [X - s * (0.6 + a * a * 2.2), 5.6 + q * 0.62, z], [X - s * (0.6 + b * b * 2.2), 5.6 + (q + 1) * 0.62, z], 0.3, 0.34); } seen(k, (g) => { const l = luck([X, 7, z], 43); for (const e of [-1, 1]) chunk(g, DRESSED, [X - s * (1.72 + e * 0.05), 7.28 + l(-0.06, 0.1), z + e * 0.08], [0.24, 0.26, 0.17], l, { roll: s * 0.8 }); spin(g, DRESSED, [X - s * 0.56, 4.74, z], [[0.04, 0], [0.1, 0.05], [0.12, 0.2], [0.24, 0.42], [0.25, 0.47]], { seg: 8 }); }); }
  }
  // the nave floor: what fell, and what has come up through it
  for (const [x, z, yaw, L] of [[-2.9, 12.4, 0.3, 2.8], [3.3, 20.4, -0.5, 3.2], [-3.2, 24.2, 1.35, 2.4]] as const) { fallen(k, x, z, yaw, L); } reskin(k, () => column(k, 2.6, 0, 9.6, 0.42, 1.5, { broken: true, m: ASHLAR }), { castle: paint("limewash", 0xe8dcc8) }); boulders(k, 4.3, 17.6, 1.3); boulders(k, 5.2, 19.2, 0.9); reskin(k, () => boulder(k, [7.7, 0, 18.4], 1.1, 1.3, { s: "rubbleWall", tint: 0xfff0e0 }), { rubbleWall: { ...paint("greyRock", 0xffe8d0), gain: 1.9 } });
  lowWall(k, [-4.6, 17.6], [-1.6, 17.6], 0, 0.95, WORN); lowWall(k, [1.9, 26.4], [4.6, 26.4], 0, 0.95, WORN); birch(k, [3.6, 0, 14.2], { h: 9.5, tint: 0xf0c860 });
  for (const [x, z] of [[-4.4, 9], [-4.6, 27.4]] as const) { bench(k, [x, 0, z], Math.PI / 2); }
  // tombs in the aisle, and the wall between the aisle and the graves, most of it down
  fell(k, "z", 11.6, 7.4, FRONT - 0.6, 0, 3.3, { m: WORN, thick: 0.7, holes: [{ at: 9.6, w: 2.2, h: 9 }, { at: 21.6, w: 2.4, h: 9 }, { at: 27.6, w: 1.8, h: 1.8, sill: 0.95 }] }); gravestone(k, [9, 0, 13], 0, "slab"); gravestone(k, [9.8, 0, 25], 0.1, "slab");
}
/** The walk along the top of the nave wall, paved. The end of it is under the west front, and the start in the belfry's doorway. */
const walked = (k: Kit, X: number, a: number, b: number) => flagged(k, PAVE, TOP, [[X - 0.77, X + 0.77, Math.max(a, TZ + 0.45), Math.min(b, FRONT - 2.3)]], () => k.slab(PAVE.surf, X - 0.78, X + 0.78, TOP - 0.2, TOP, a, b, { bevel: 0, tint: PAVE.tint }), { size: 0.78 });
/** A ruined wall, with what fell off it cut from the same stone. */
const fell = (k: Kit, ...o: Parameters<typeof ruin> extends [Kit, ...infer R] ? R : never) => warp(k, 0.03, 0.25, () => reskin(k, () => ruin(k, ...o), { blocks: paint("limewash", 0xd0bca0) }), "limewash");
const fallen = (k: Kit, x: number, z: number, yaw: number, L: number) => { const d: V2 = [Math.sin(yaw), Math.cos(yaw)], n = Math.round(L / 0.95); for (let i = 0; i < n; i++) { const a = -L / 2 + i * 0.97, m = paint("limewash", i % 2 ? 0xdccdb4 : 0xe8dac4), p: V3 = [x + d[0] * a, 0.46, z + d[1] * a]; instead(k, () => pole(k, m, p, [x + d[0] * (a + 0.9), 0.46, z + d[1] * (a + 0.9)], 0.5, true, 14), (g) => drum(g, m, p, yaw, 0.492, 0.93, luck(p, 44), [true, true])); } };
const boulders = (k: Kit, x: number, z: number, r: number) => { for (let i = 0; i < 5; i++) { const a = i * 1.3, s = r * k.rand(0.35, 0.62), at: V3 = [x + Math.cos(a) * r * 0.5, -0.05 + (i > 3 ? r * 0.42 : 0), z + Math.sin(a) * r * 0.5], size: V3 = [s * 1.5, s, s * 1.1], roll = k.rand(-0.15, 0.15); swap(k, "castle", [...at, ...size], { yaw: a * 2, roll, tint: 0xfff0e0 }, (g) => { const l = luck(at, 45), m = l.pick(TRIM); stain(g, () => chunk(g, { ...m, tint: near(l, m.tint, 0.1) }, at, size, l, { yaw: a * 2, roll }), mossy(l, 0, 1, 0.6)); }); } };
/** Dressed stones round an arch of the arcade, seen from both sides. */
function voussoirs(k: Kit, x: number, c: number, w: number, spring: number) {
  const P = (i: number): V2 => { const u = -Math.cos((Math.PI * i) / 14); return [c + (u * w) / 2, Math.min(5.12, spring + Math.sqrt(Math.max(0, 1 - u * u)) * (w / 2) * 0.8 + 0.35 * (1 - Math.abs(u)) * (w / 2))]; }, pts = Array.from({ length: 15 }, (_, i) => P(i));
  for (let i = 0; i < 14; i++) { const [p, q] = [pts[i]!, pts[i + 1]!], L = Math.hypot(q[0] - p[0], q[1] - p[1]); ghost(k, DRESSED.surf, [x, (p[1] + q[1]) / 2 - 0.08, (p[0] + q[0]) / 2, 1.24, 0.26, L + 0.03], { pitch: -Math.atan2(q[1] - p[1], q[0] - p[0]), solid: false, tint: i % 2 ? DRESSED.tint : 0xe2d2b8 }); }
  seen(k, (g) => { const l = luck([x, spring, c], 46); arched(g, TRIM.map((m) => ({ ...m, tint: near(l, m.tint, 0.05) })), "z", x, 0.62, pts, 0.07, 0.17, 0.018); });
}

/** The west front: a great door, a round window over it, and a ledge behind the window that joins the two wall tops. */
function front(k: Kit) {
  const Z = FRONT, T = 1.2, cy = 11.4, R = 2.15, STEP = 0.4, topAt = (x: number) => 16.2 - Math.abs(x) * 0.82 - (noise(x * 1.3 + 4, 2) > 0.62 && x > 2 ? 1.2 : 0);
  pierced(k, ASHLAR, "x", Z, -7.4, 7.4, 0, 8.4, T, [{ at: 0, w: 3.4, sill: 0, h: 5 }]); dress(k, "x", Z, 0, 3.4, 0, 5, T); dress(k, "x", Z, 0, 4.2, 0, 5.7, T - 0.3, { buried: true });
  for (let x = -7.4; x < 7.39; x += STEP) { const m = x + STEP / 2, top = topAt(m), h = Math.abs(m) < R ? Math.sqrt(R * R - m * m) : 0; if (h) { k.slab(ASHLAR.surf, x, x + STEP, 8.4, cy - h, Z - T / 2, Z + T / 2, { bevel: 0, tint: ASHLAR.tint }); k.slab(ASHLAR.surf, x, x + STEP, cy + h, top, Z - T / 2, Z + T / 2, { bevel: 0, tint: ASHLAR.tint }); } else k.slab(ASHLAR.surf, x, x + STEP, 8.4, top, Z - T / 2, Z + T / 2, { bevel: 0, tint: ASHLAR.tint }); swap(k, DRESSED.surf, [m, top - 0.02, Z, STEP + 0.02, 0.18, T + 0.16], { tint: DRESSED.tint }, (g) => { const l = luck([m, top, Z], 47); cut(g, DRESSED.surf, [m, top - 0.02, Z, STEP + 0.02, 0.18, T + 0.16], { tint: near(l, DRESSED.tint, 0.08), off: [l(0, 5), l(0, 5)] }); }); }
  for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2; ghost(k, DRESSED.surf, [Math.cos(a) * (R + 0.08), cy + Math.sin(a) * (R + 0.08) - 0.25, Z, 0.34, 0.5, T + 0.2], { roll: a, solid: false, tint: i % 2 ? DRESSED.tint : 0xe2d2b8 }); }
  seen(k, (g) => arched(g, TRIM, "x", Z, T / 2 + 0.1, Array.from({ length: 28 }, (_, i): V2 => { const a = Math.PI - (i / 27) * Math.PI * 2; return [Math.cos(a) * R, cy + Math.sin(a) * R]; }), 0.2, 0.25, 0.02, true));
  // tracery. The lower half has gone, and that's where you shoot from
  for (let i = 0; i <= 4; i++) { const a = (i / 4) * Math.PI; pole(k, DRESSED, [Math.cos(a) * 0.6, cy + Math.sin(a) * 0.6, Z], [Math.cos(a) * R, cy + Math.sin(a) * R, Z], 0.07); } for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI, b = ((i + 1) / 8) * Math.PI; pole(k, DRESSED, [Math.cos(a) * 0.6, cy + Math.sin(a) * 0.6, Z], [Math.cos(b) * 0.6, cy + Math.sin(b) * 0.6, Z], 0.08); pole(k, DRESSED, [Math.cos(a) * 1.45, cy + Math.sin(a) * 1.45, Z], [Math.cos(b) * 1.45, cy + Math.sin(b) * 1.45, Z], 0.05); }
  // the ledge
  flagged(k, PAVE, TOP, [[-NAVE - 0.77, NAVE + 0.77, Z - 2.29, Z - T / 2]], () => k.slab(PAVE.surf, -NAVE - 0.7, NAVE + 0.7, TOP - 0.25, TOP, Z - 2.3, Z - T / 2, { bevel: 0, tint: PAVE.tint }), { size: 0.82 }); for (let x = -5; x <= 5; x += 2) { k.box(DRESSED.surf, x, TOP - 0.85, Z - 1.1, 0.3, 0.6, 1.0, { tint: DRESSED.tint, solid: false, bevel: 0.05 }); }
  for (const s of [-1, 1]) { // a turret at each corner, and the ends of the aisles
    swap(k, ASHLAR.surf, [s * 8.3, 0, Z, 2.2, 11, 2.2], { tint: ASHLAR.tint }, (g) => quoined(g, ASHLAR, TRIM, [s * 8.3, 0, Z, 2.2, 11, 2.2], { rows: 0.55 })); k.box(DRESSED.surf, s * 8.3, 11, Z, 2.5, 0.25, 2.5, { tint: DRESSED.tint, bevel: 0.05 }); for (const y of [3.4, 7.8]) k.box(DRESSED.surf, s * 8.3, y, Z, 2.4, 0.2, 2.4, { tint: DRESSED.tint, bevel: 0.05, solid: false }); for (const y of [4.6, 8.6]) k.box("pane", s * 8.3, y, Z + 1.11, 0.24, 1.5, 0.03, { solid: false, bevel: 0 }); pyramid(k, s * 8.3, 11.25, Z, 1.15, 3.6);
    const inner = 9.4, outer = 11.95; pierced(k, ASHLAR, "x", Z, Math.min(s * inner, s * outer), Math.max(s * inner, s * outer), 0, 4.1, 0.9, [{ at: s * 10.65, w: 1.5, sill: 0, h: 2.7 }]); dress(k, "x", Z, s * 10.65, 1.5, 0, 2.7, 0.9); k.slab(DRESSED.surf, Math.min(s * inner, s * outer), Math.max(s * inner, s * outer), 4.1, 4.25, Z - 0.55, Z + 0.55, { tint: DRESSED.tint });
  }
  ivy(k, [-7.2, 0, Z + 0.62], [-2.4, 0, Z + 0.62], 7.5, { thick: 1.8, tint: plan.by(0xffffff, 0xf0a868) }); ivy(k, [4.4, 0, Z + 0.62], [9.4, 0, Z + 1.12], 4, { thick: 1.7, tint: plan.by(0xffffff, 0xf0a868) }); ivy(k, [7.2, 0, Z - 0.62], [3, 0, Z - 0.62], 5, { thick: 1.7, tint: plan.by(0xffffff, 0xf0a868) });
}
/** A slate spire on four sides with a stone flower on its point. `foot` stands it on a pier of its own that high. */
function pyramid(k: Kit, x: number, y: number, z: number, r: number, h: number, foot = 0) {
  const spire = (g: Kit, x: number, y: number, z: number, r: number, h: number) => { const c = ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as V2[]).map(([a, b]): V3 => [x + a * r, y, z + b * r]), top: V3 = [x, y + h, z]; solid(g, paint("slate", 0xf0e4dc), [c, ...c.map((p, i) => [p, c[(i + 1) % 4]!, top])], true, [0]); };
  instead(k, () => { spire(k, x, y, z, r, h); k.cyl(DRESSED.surf, x, y + h - 0.1, z, 0.1, 0.16, 0.3, 8, { solid: false, tint: DRESSED.tint }); }, (g) => {
    const b = r * 0.86, Y = y + foot; if (foot) { quoined(g, ASHLAR, TRIM, [x, y, z, r * 1.8, foot, r * 1.8], { rows: 0.3 }); spin(g, DRESSED, [x, Y, z], [[r * 0.9, 0], [r * 1.04, 0.07], [r * 1.04, 0.15], [b, 0.2]], { corner: 0.02 }); }
    spire(g, x, foot ? Y + 0.18 : y, z, foot ? b : r, h - foot); const q = r > 1 ? 1.5 : 1, tip = foot ? y + h + 0.18 : y + h; spin(g, DRESSED, [x, tip, z], ([[0.035, -0.34], [0.085, -0.3], [0.085, -0.24], [0.045, -0.2], [0.05, -0.06], [0.13, 0.02], [0.15, 0.08], [0.07, 0.12], [0.075, 0.2], [0, 0.3]] as V2[]).map(([a, b]): V2 => [a * q, b * q]), { seg: 8 });
  });
}

/** Half of the tower: its south wall, its west wall, and one of the two stairs from the belfry to the roof. */
function tower(k: Kit) {
  const T = 0.9, z = TZ, x = -TX;
  pierced(k, ASHLAR, "x", z, -TX - T / 2, TX - T / 2, 0, TOP - 0.45, T, [{ at: 0, w: 9, sill: 0, h: 7.35 }]); dress(k, "x", z, 0, 9, 0, 7.35, T); pierced(k, ASHLAR, "z", x, -TZ + T / 2, TZ - T / 2, 0, TOP - 0.45, T, [{ at: 0, w: 7.4, sill: 0, h: 6.8 }]); dress(k, "z", x, 0, 7.4, 0, 6.8, T);
  // the belfry: one tall opening each side to shoot from, blind arches on the others, doors from the wall tops
  pierced(k, ASHLAR, "x", z, -TX - T / 2, TX - T / 2, TOP - 0.45, ROOF - 0.25, T, [{ at: -NAVE + 0.1, w: 1.3, sill: 0.45, h: 2.4 }, { at: 0, w: 3.2, sill: 1.4, h: 3.5 }, { at: NAVE - 0.1, w: 1.3, sill: 0.45, h: 2.4 }]); dress(k, "x", z, 0, 3.2, TOP + 0.95, TOP + 4.45, T); for (const s of [-1, 1]) dress(k, "x", z, s * (NAVE - 0.1), 1.3, TOP, TOP + 2.4, T); k.slab(DRESSED.surf, -1.8, 1.8, TOP + 0.85, TOP + 0.97, z - 0.55, z + 0.6, { tint: DRESSED.tint, bevel: 0.03 });
  k.wall(ASHLAR.surf, "z", x, -TZ + T / 2, TZ - T / 2, TOP - 0.45, ROOF - 0.25, T, [], { tint: ASHLAR.tint }); for (const c of [-3, 0, 3]) { swap(k, "pane", [x - T / 2 - 0.01, TOP + 1.2, c, 0.03, 2.8, 1.3], { solid: false }, (g) => cut(g, "wood", [x - T / 2 - 0.01, TOP + 1.2, c, 0.03, 2.8, 1.3], { tint: 0x201a16, skip: ~W })); dress(k, "z", x - 0.36, c, 1.3, TOP + 1.1, TOP + 4.2, 0.2, { sides: [-1] }); for (let y = TOP + 1.4; y < TOP + 3.8; y += 0.34) swap(k, "wood", [x - T / 2 - 0.06, y, c, 0.1, 0.05, 1.2], { solid: false, roll: 0.5, tint: 0x9a8878 }, (g) => { const l = luck([x, y, c], 48); cut(g, "wood", [x - T / 2 - 0.08, y - 0.1, c, 0.36, 0.026, Math.min(1.24, (TOP + 4.25 - y) * 1.5)], { roll: 0.95 + l(-0.05, 0.05), pitch: l.one(14) ? 0.07 : 0, tint: near(l, 0xc8b8a4, 0.12), grain: 2, skip: N | S | E, off: [l(0, 2), l(0, 2)] }); }); }
  for (const y of [TOP - 0.3, ROOF - 0.6]) { k.slab(DRESSED.surf, -TX - 0.6, TX - 0.3, y, y + 0.24, z + 0.4, z + 0.62, { tint: DRESSED.tint, bevel: 0.04, solid: false }); k.slab(DRESSED.surf, x - 0.62, x - 0.4, y, y + 0.24, -z - 0.3, z + 0.6, { tint: DRESSED.tint, bevel: 0.04, solid: false }); }
  // corner buttresses in three stages
  for (const [bx, bz] of [[-TX - 0.55, z + 0.3], [TX + 0.55, z + 0.3]] as const) for (const [y0, y1, q] of [[0, 4.4, 1.5], [4.4, 7.9, 1.2]] as const) { swap(k, ASHLAR.surf, [bx, y0, bz, q, y1 - y0, q], { tint: ASHLAR.tint }, (g) => quoined(g, ASHLAR, TRIM, [bx, y0, bz, q, y1 - y0, q], { rows: 0.42, skip: N | (bx < 0 ? E : W) })); k.box(DRESSED.surf, bx, y1, bz, q + 0.14, 0.16, q + 0.14, { tint: DRESSED.tint, bevel: 0.04 }); }
  const inside = { k, side: "z-", at: z - T / 2 } as const; wallLamp(inside, 3.2, TOP + 2.3, 15, 0xffcf98); wallLamp(inside, -3.2, TOP + 2.3, 15, 0xffcf98); wallLamp(inside, 5.6, 2.9, 18, 0xffcf98); wallLamp(inside, -5.6, 2.9, 18, 0xffcf98);
  const foot = 5.0, run = (ROOF - TOP) * 1.42; stairs(k, x + 1.25, TOP, foot, "z-", 1.4, ROOF - TOP, { kind: "open", rails: [1], rail: "wood", m: paint("woodLight", 0xd8c0a0) }); const end = foot - run; rail(k, [x + 2.05, ROOF, end + 0.1], [x + 2.05, ROOF, 0.9], "wood"); rail(k, [x + 0.5, ROOF, 0.95], [x + 2.05, ROOF, 0.95], "wood");
  // pinnacles over the teeth
  for (const s of [-1, 1]) pyramid(k, s * (TX + 0.1), ROOF + 0.9, z + 0.1, 0.55, 3.2, 1.22);
  seen(k, (g) => { for (const s of [-1, 1]) flags(g, PAVE, TOP + 0.014, [s * (NAVE - 0.1) - 0.65, s * (NAVE - 0.1) + 0.65, z - T / 2, z + T / 2], { size: 0.7, along: "x" }); ropes(g); });
  ivy(k, [-TX - 0.4, 0, z + 0.5], [-4.6, 0, z + 0.5], 9, { thick: 1.6, tint: plan.by(0xffffff, 0xf0a868) }); ivy(k, [x - 0.5, 0, -6.6], [x - 0.5, 0, -3.8], 6, { thick: 1.7, tint: plan.by(0xffffff, 0xf0a868) });
}
const STAIRS_OPEN = [[-TX + 0.5, -TX + 2.05, -2.95, 0.9], [TX - 2.05, TX - 0.5, -0.9, 2.95]] as [number, number, number, number][];
let teeth: Spot[] = [];
function middle(k: Kit) {
  land.build(k);
  // floors of the tower: ribs under the first, the bell between them
  flagged(k, PAVE, TOP, [[-TX + 0.45, TX - 0.45, -TZ + 0.45, TZ - 0.45]], () => k.slab(PAVE.surf, -TX + 0.45, TX - 0.45, TOP - 0.45, TOP, -TZ + 0.45, TZ - 0.45, { bevel: 0, tint: PAVE.tint }), { size: 0.95 }); seen(k, vaulted); for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const P = (q: number): V3 => { const u = -1 + (2 * q) / 8; return [u * (TX - 0.6), 3.6 + 3.9 * Math.sqrt(1 - u * u * 0.98), s * u * (TZ - 0.6)]; }; beam(k, DRESSED, P(i), P(i + 1), 0.34, 0.36); }
  flagged(k, PAVE, ROOF, around([-TX - 0.15, TX + 0.15, -TZ - 0.15, TZ + 0.15], STAIRS_OPEN), () => { teeth = flatRoof(k, { x0: -TX - 0.45, x1: TX + 0.45, z0: -TZ - 0.45, z1: TZ + 0.45, y: ROOF, wall: ASHLAR, floor: PAVE, coping: DRESSED, edge: "merlons", holes: STAIRS_OPEN }); }, { size: 0.95 }); k.slab("wood", -TX + 2.1, TX - 2.1, ROOF - 0.5, ROOF - 0.27, -0.2, 0.2, { tint: 0x9a8878, bevel: 0 });
  // the bell in its frame, big enough to stand behind
  for (const s of [-1, 1]) { for (const e of [-1, 1]) { beam(k, paint("wood", 0xb09070), [s * 1.5, TOP, e * 1.3], [s * 1.3, TOP + 3.4, e * 0.15], 0.26, 0.26, true); } k.box("wood", s * 1.5, TOP, 0, 0.34, 0.24, 3.2, { tint: 0xa08468 }); } k.box("wood", 0, TOP + 3.3, 0, 3.2, 0.36, 0.4, { tint: 0xa08468 }); shaken(k, abbeyBell(k, 0, TOP + 0.85, 0, true));
  // the one that came down
  k.cyl("rust", 2.6, -0.04, -0.4, 1.0, 1.0, 0.12, 20, { tint: 0xb8c4a0 }); abbeyBell(k, 2.6, 0.02, -0.4, false); stones(k, land, 2.6, -0.4, 1.9, 12, "castle", 0xfff0e0);
  swap(k, "castle", [-2.4, 0, 0.2, 1.3, 1.0, 2.4], { tint: 0xfff2e2 }, (g) => quoined(g, ASHLAR, TRIM, [-2.4, 0, 0.2, 1.3, 1.0, 2.4], { rows: 0.33 })); k.box(DRESSED.surf, -2.4, 1.0, 0.2, 1.5, 0.14, 2.6, { tint: DRESSED.tint, bevel: 0.03 }); for (const [z, h] of [[-0.6, 0.3], [-0.3, 0.2], [0.9, 0.26]] as const) instead(k, () => { k.cyl("limewash", -2.4, 1.14, z, 0.05, 0.045, h, 8, { solid: false, tint: 0xf8ecd0 }); k.cyl("lampAmber", -2.4, 1.14 + h, z, 0.02, 0.004, 0.08, 6, { solid: false }); }, (g) => candle(g, [-2.4, 1.14, z], 0.045, h, luck([-2.4, 1, z], 49))); seen(k, altar); k.lamp([-2.4, 3.4, 0.2], 0xffb060, 8, 7);
  tufts(k, land, [-11, 11], [-29, 29], 420, { tint: 0xf4e8b8 }); tufts(k, land, [-SIDE, SIDE], [-END, END], 900, { tint: 0xf4e8b8, ok: (x, z) => !indoors(x, z) && (Math.abs(x) > 12 || Math.abs(z) > 31) });
  outside(k);
}
/** The ceiling under the belfry: courses of stone that follow the walls in from all four sides, a boss where the ribs cross, and corbels for them to stand on. */
function vaulted(g: Kit) {
  const y = TOP - 0.462, n = 9, X = TX - 0.45, Z = TZ - 0.45, l = luck([0, y, 0], 50);
  for (let i = 0; i < n; i++) for (const [ax, s] of [[0, 1], [0, -1], [1, 1], [1, -1]] as const) { const a = i / n, b = (i + 1) / n - 0.004, P = (t: number, u: number): V3 => (ax ? [s * X * t, y, Z * t * u] : [X * t * u, y, s * Z * t]), m = l.pick(TRIM), parts = i > 5 ? 3 : i > 2 ? 2 : 1, o = l(0, 5); for (let j = 0; j < parts; j++) { const u0 = -1 + (2 * j) / parts, u1 = -1 + (2 * (j + 1)) / parts, q = [P(a, u0), P(a, u1), P(b, u1), P(b, u0)].slice(i ? 0 : 1); face(g, { ...m, tint: near(l, 0xd8c8b0, 0.09) }, q, [0, -1, 0], q.map((p): V2 => [p[0] + o, p[2] + o])); } }
  spin(g, DRESSED, [0, 7.42, 0], [[0, -0.42], [0.16, -0.4], [0.2, -0.34], [0.34, -0.3], [0.4, -0.2], [0.34, -0.1], [0.34, 0.1]], { seg: 12, dent: (u, j) => (j > 1 && j < 5 ? 1 + 0.1 * Math.cos(u * Math.PI * 12) : 1) });
  for (const a of [-1, 1]) for (const b of [-1, 1]) spin(g, DRESSED, [a * (TX - 0.62), 2.86, b * (TZ - 0.62)], [[0, 0], [0.06, 0.03], [0.1, 0.12], [0.16, 0.3], [0.26, 0.4], [0.3, 0.42], [0.3, 0.56], [0, 0.57]], { seg: 10 });
}
/** On the altar: the hymn book left open at tonight's, a cloth somebody still washes, and two candle ends. */
function altar(g: Kit) {
  const top = 1.142, red = 0x8a2f2a, gold = 0xd8a848, x = -1.644; cut(g, "cloth", [-2.4, top, 0.24, 1.5, 0.006, 0.78], { tint: red, skip: UNDER }); for (const e of [-1, 1]) { const X = -2.4 + e * 0.756; cut(g, "cloth", [X, 0.62, 0.24, 0.008, 0.527, 0.78], { tint: red, skip: UNDER | LID }); cut(g, "cloth", [X, 0.6, 0.24, 0.012, 0.045, 0.78], { tint: gold, skip: LID }); }
  for (const [w, h, y] of [[0.05, 0.3, 0.76], [0.2, 0.05, 0.92]] as const) cut(g, "cloth", [x + 0.004, y, 0.24, 0.008, h, w], { tint: gold, skip: W | UNDER | LID | N | S }); openBook(g, [-2.34, top + 0.006, 0.3], Math.PI / 2 - 0.12, 0.44); const l = luck([-2, 1, 1], 51); candle(g, [-1.92, top + 0.002, 1.18], 0.03, 0.05, l, false); candle(g, [-2.88, top + 0.002, -0.86], 0.034, 0.075, l, false);
}
/** In the belfry: a peg with the ringers' rope coiled on it, and the rules, which nobody signed. */
function ropes(g: Kit) {
  const z = TZ - 0.46, x = 2.55, l = luck([x, TOP, z], 52); cut(g, "wood", [x, TOP + 1.62, z - 0.03, 0.5, 0.1, 0.05], { tint: 0xa08468, grain: 0 }); for (const e of [-0.15, 0.15]) spin(g, paint("wood", 0xb89878), [x + e, TOP + 1.67, z - 0.05], [[0.018, 0], [0.016, 0.1], [0.026, 0.115], [0, 0.135]], { seg: 6, pitch: -Math.PI / 2 });
  for (let i = 0; i < 3; i++) { const r = 0.17 + i * 0.022, h = 0.3 + i * 0.03; arched(g, [paint("cloth", near(l, 0xc8a878, 0.08))], "x", z - 0.09 - i * 0.016, 0.012, Array.from({ length: 13 }, (_, j): V2 => { const a = Math.PI - (j / 12) * Math.PI * 2; return [x - 0.15 + Math.cos(a) * r * (0.55 + 0.3 * Math.sin(a) ** 2), TOP + 1.7 - h + Math.sin(a) * h]; }), 0.012, 0.012, 0, true); }
  const at: V3 = [x + 0.17, TOP + 1.3, z - 0.012]; cut(g, "limewash", [at[0], at[1], at[2], 0.26, 0.34, 0.01], { tint: 0xf4ead0, roll: 0.05, skip: S }); ["RING", "ONCE", "FOR TEA"].forEach((t, i) => write(g, t, [at[0], at[1] + 0.27 - i * 0.09, at[2] - 0.0075], [-1, -0.05, 0], [0.05, 1, 0], 0.045, 0x4a3a30, { middle: true }));
}
/** Lathe-turned, mouth at `y`. */
function abbeyBell(k: Kit, x: number, y: number, z: number, hung: boolean) {
  const { hang, n } = bell(k, { at: [x, y, z], outline: [[0.98, 0], [0.86, 0.16], [0.7, 0.5], [0.6, 1.0], [0.55, 1.4], [0.42, 1.66], [0.1, 1.78]], m: paint("rust", 0xc8c090), seg: 20, bands: [[0.2, 0.87, 0.84, 0.06], [1.3, 0.6, 0.59, 0.06]], band: paint("rust", 0xe8d8a0), pivot: y + 2.5, yoke: [1, 0], weight: 0.8, ...(hung ? { toll: "church" } : { toll: "cracked", most: 0, clapper: false }) });
  hang(() => k.cyl("rust", x, y + 1.74, z, 0.14, 0.14, 0.4, 8, { tint: 0xa8a080, solid: false })); unseen(k, () => k.cyl("rust", x, y - 0.12, z, 0.14, 0.05, 0.7, 10, { tint: 0x807868, solid: false })); return n;
}
/** When the good bell rings, the abbey feels it. Dust and crumbs come down from under every arch and ledge as the sound gets there, from the tower out to the west fronts. */
function shaken(k: Kit, n: number) {
  const own: [V3, V3, number][] = [], ledge = (at: V3, way: V3, long: number) => own.push([at, way, long / 2]);
  // two lines from the point of an arch down either side of it, just clear of the stone
  const under = ([x, y, z]: V3, along: "x" | "z", w: number, drop: number) => { for (const s of [-1, 1]) { const u = s * w * 0.15, L = Math.hypot(u, drop / 2), at: V3 = [x, y - drop / 2 - 0.06, z], way: V3 = [0, -drop / 2 / L, 0], i = along === "x" ? 0 : 2; at[i] += u; way[i] = u / L; own.push([at, way, L]); } };
  under([0, 6.72, TZ], "x", 9, 2); under([-TX, 6.28, 0], "z", 7.4, 1.7); under([0, TOP + 4.22, TZ], "x", 3.2, 0.7); under([0, 4.76, FRONT], "x", 3.4, 0.75); ledge([0, 13.2, FRONT], [1, 0, 0], 2); ledge([0, ROOF - 0.55, 0.4], [1, 0, 0], 7);
  for (const s of [-1, 1]) {
    ledge([s * 8.3, 7.7, FRONT + 1.25], [1, 0, 0], 2); for (const z of PIERS.slice(1, 5)) ledge([s * (NAVE - 1.72), 7.2, z], [1, 0, 0], 0.3);
    for (let i = 0; i + 1 < PIERS.length; i++) { const c = (PIERS[i]! + PIERS[i + 1]!) / 2, w = PIERS[i + 1]! - PIERS[i]! - 1.3; under([s * NAVE, 3 + w * 0.575, c], "z", w, w * 0.185); if (s < 0 || i !== 2) ledge([s * (NAVE - 0.85), TOP - 0.22, c], [0, 0, 1], w * 0.8); ledge([s * (NAVE - 0.68), 5.06, c], [0, 0, 1], w * 0.8); }
  }
  for (const [x, y, z] of [[-9.6, 4.9, 11.5], [-9.6, 4.9, 20.7], [10, 5, 25.3]] as V3[]) ledge([x, y, z], [1, 0, 0], 2.8);
  machine(k, 4, own.flatMap(([at, way, by]) => [sheds(at, way, by), sheds(plan.twinOf(at), way, by)]), { rung: n, cue: null, spread: { speed: 33, dust: 0xf4dcb0 } });
}

// ---------------------------------------------------------------- the cloister, and the way up from it
const CX: V2 = [-25, -11.6], CZ: V2 = [8.6, 28], WIDE = 2.7;
function cloister(k: Kit) {
  const [x0, x1] = CX, [z0, z1] = CZ, gx: V2 = [x0 + WIDE, x1 - WIDE], gz: V2 = [z0 + WIDE, z1 - WIDE], o = { bay: 2.4, high: 2.05, top: WALK - 0.28, thick: 0.42, m: ASHLAR, trim: DRESSED };
  without(k, () => { colonnade(k, "x+", gx[0], gz[0], gz[1], 0, o); colonnade(k, "x-", gx[1], gz[0], gz[1], 0, o); colonnade(k, "z+", gz[0], gx[0], gx[1], 0, o); colonnade(k, "z-", gz[1], gx[0], gx[1], 0, o); }, (s, b, i, j, q) => (s === "castle" || s === "limewash") && Math.max(b.pos[i + 1]!, b.pos[j + 1]!, b.pos[q + 1]!) < o.high + 0.021);
  seen(k, (g) => { const put = (x: number, z: number) => cloisterPier(g, x, z, o.thick, o.high, paint("limewash", 0xe8dac2), DRESSED, luck([x, 0, z], 53)), n = Math.round((gz[1] - gz[0]) / o.bay), m = Math.round((gx[1] - gx[0]) / o.bay); for (const x of gx) for (let i = 0; i <= n; i++) put(x, gz[0] + ((gz[1] - gz[0]) * i) / n); for (const z of gz) for (let i = 1; i < m; i++) put(gx[0] + ((gx[1] - gx[0]) * i) / m, z);
    // and a ring of cut stones to each arch
    const ring = (axis: "x" | "z", at: number, a: number, p: number, i: number) => { const h = (p - o.thick) / 2, c = a + p * (i + 0.5), l = luck([at, i, c], 65); arched(g, TRIM.map((q) => ({ ...q, tint: near(l, q.tint, 0.06) })), axis, at, o.thick / 2 + 0.02, Array.from({ length: 10 }, (_, j): V2 => { const u = -Math.cos((Math.PI * j) / 9); return [c + u * h, o.high + Math.sqrt(Math.max(0, 1 - u * u)) * h * 0.8 + 0.05 * (1 - Math.abs(u)) * h]; }), 0.02, 0.15, 0); };
    for (const x of gx) for (let i = 0; i < n; i++) ring("z", x, gz[0], (gz[1] - gz[0]) / n, i); for (const z of gz) for (let i = 0; i < m; i++) ring("x", z, gx[0], (gx[1] - gx[0]) / m, i); });
  // walls round the outside, doors where people come through
  pierced(k, WORN, "z", x1, z0 - 0.4, FRONT - 0.4, 0, WALK - 0.2, 0.8, [{ at: 11.4, w: 1.9, sill: 0, h: 2.5 }, { at: 24, w: 1.9, sill: 0, h: 2.5 }]); for (const z of [11.4, 24]) dress(k, "z", x1, z, 1.9, 0, 2.5, 0.8); pierced(k, WORN, "x", z0, x0, x1, 0, WALK - 0.2, 0.7, [{ at: -22, w: 1.9, sill: 0, h: 2.5 }, { at: -16, w: 1.6, sill: 0.95, h: 1.5 }]); dress(k, "x", z0, -22, 1.9, 0, 2.5, 0.7); dress(k, "x", z0, -16, 1.6, 0.95, 2.45, 0.7); pierced(k, WORN, "x", z1, x0, x1, 0, WALK - 0.2, 0.7, [{ at: -13.2, w: 1.9, sill: 0, h: 2.5 }]); dress(k, "x", z1, -13.2, 1.9, 0, 2.5, 0.7); k.wall(WORN.surf, "z", x0 - 0.2, z0 - 0.4, z1 + 0.4, 0, WALK - 0.2, 0.7, [], { tint: WORN.tint });
  // the roof over the walks is flat, and is the first step of the high road
  const lid = (a: number, b: number, c: number, d: number) => { flagged(k, PAVE, WALK, [[a, b, c, d]], () => k.slab(PAVE.surf, a, b, WALK - 0.2, WALK, c, d, { bevel: 0, tint: PAVE.tint }), { size: 0.92 }); k.slab("wood", a + 0.05, b - 0.05, WALK - 0.26, WALK - 0.2, c + 0.05, d - 0.05, { bevel: 0, tint: 0xc0a488, solid: false }); };
  lid(x0 - 0.5, gx[0] + 0.35, z0 - 0.4, z1 + 0.4); lid(gx[1] - 0.35, x1 + 0.45, z0 - 0.4, z1 + 0.4); lid(gx[0] + 0.35, gx[1] - 0.35, z0 - 0.4, gz[0] + 0.35); lid(gx[0] + 0.35, gx[1] - 0.35, gz[1] - 0.35, z1 + 0.4);
  for (let z = gz[0]; z <= gz[1]; z += 1.9) for (const [a, b] of [[x0 + 0.15, gx[0]], [gx[1], x1 - 0.4]] as const) k.box("wood", (a + b) / 2, WALK - 0.42, z, b - a, 0.17, 0.14, { solid: false, bevel: 0, tint: 0xa08468 });
  for (let i = 0; i < 5; i++) lowWall(k, [gx[0] + 1 + i * 1.75, z0 - 0.15], [gx[0] + 2 + i * 1.75, z0 - 0.15], WALK, 0.95, ASHLAR); lowWall(k, [x1 + 0.25, 13], [x1 + 0.25, 15.4], WALK, 0.95, ASHLAR); lowWall(k, [x1 + 0.25, 20.2], [x1 + 0.25, 22.8], WALK, 0.95, ASHLAR); lowWall(k, [gx[0] - 0.05, 16.4], [gx[0] - 0.05, 20.2], WALK, 0.95, ASHLAR);
  // stone stair to the roof, in the north walk's outer corner
  stairs(k, -19.4, 0, z1 + 1.2, "x-", 1.5, WALK, { m: paint("castle", 0xf4e8d8), rails: [1], rail: "wood" }); flagged(k, PAVE, WALK, [[-25.5, -19.4 - WALK * 1.42, z1 + 0.4, z1 + 1.95]], () => k.slab(PAVE.surf, -25.5, -19.4 - WALK * 1.42, WALK - 0.25, WALK, z1 + 0.3, z1 + 1.95, { bevel: 0, tint: PAVE.tint }), { size: 0.8 }); k.slab(WORN.surf, -25.5, -19.4 - WALK * 1.42 - 0.02, 0, WALK - 0.25, z1 + 0.35, z1 + 1.9, { bevel: 0, tint: WORN.tint });
  for (const u of [11.6, 25]) wallLamp({ k, side: "x+", at: x0 + 0.15 }, u, 2.1, 13, 0xffcf98); wallLamp({ k, side: "z+", at: z0 + 0.35 }, -18.9, 2.1, 13, 0xffcf98); wallLamp({ k, side: "z-", at: z1 - 0.35 }, -18.3, 2.1, 13, 0xffcf98); wallLamp({ k, side: "x-", at: x1 - 0.4 }, 17.6, 2.1, 13, 0xffcf98);
  // the garth: herbs in four beds round a well
  const cx = (gx[0] + gx[1]) / 2, cz = (gz[0] + gz[1]) / 2; instead(k, () => { k.cyl("castle", cx, 0, cz, 1.1, 1.05, 0.85, 16, { tint: ASHLAR.tint }); k.cyl(DRESSED.surf, cx, 0.85, cz, 1.2, 1.2, 0.12, 16, { tint: DRESSED.tint }); k.cyl("rubber", cx, 0.96, cz, 0.8, 0.8, 0.02, 16, { solid: false }); for (const e of [-1, 1]) k.box("wood", cx + e * 0.98, 0.9, cz, 0.13, 1.5, 0.13, { tint: 0xa88868 }); pole(k, paint("wood", 0xa88868), [cx - 1.1, 2.3, cz], [cx + 1.1, 2.3, cz], 0.08); }, (g) => place(g, { x: cx, z: cz }, () => well(g, ASHLAR, TRIM, luck([0, 0, 0], 54))));
  for (const a of [-1, 1]) for (const b of [-1, 1]) { const u = cx + a * 2.5, v = cz + b * 4; bed(k, u, v); for (let i = 0; i < 9; i++) bush(k, [u + (i % 2 ? 0.45 : -0.45), 0.3, v - 1.5 + i * 0.37], { r: k.rand(0.28, 0.46), cell: a * b * plan.side > 0 ? "olive" : "broad", tint: a * b > 0 ? 0xd8d0f0 : 0xf4f0c0 }); }
  k.prop("gothic_statue", -18.3, 0, 27.2, Math.PI); bench(k, [-24.1, 0, 18.4], Math.PI / 2); bench(k, [-24.1, 0, 13], Math.PI / 2); item(k, "barrels", -19.6, 0, 9.05, 0); k.prop("wooden_crate_02", -13, 0, 17.6, 0.2);
  // buttresses that fly from its roof to the top of the nave wall
  for (const z of [11.5, 20.7]) flyer(k, -13.6, WALK, -NAVE - 0.5, TOP, z); flyer(k, 14.2, WALK, NAVE + 0.5, TOP, 25.3); flyer(k, 14.2, WALK, NAVE + 0.5, TOP, 11.5, [0.38, 0.72]);
}
/** A bed with a kerb of odd stones round it, and earth heaped up in the middle. */
function bed(k: Kit, u: number, v: number) {
  ghost(k, "castle", [u, 0, v, 2.4, 0.32, 4], { tint: 0xf4e4d0 }); ghost(k, "soil", [u, 0.32, v, 2, 0.34 - 0.32, 3.6], { solid: false });
  seen(k, (g) => {
    const l = luck([u, 0, v], 55), stone = (x: number, z: number, w: number, d: number) => { const m = l.pick(TRIM); cut(g, m.surf, [x, -0.02, z, w, 0.33 + l(0, 0.035), d], { tint: near(l, m.tint, 0.1), skip: UNDER, off: [l(0, 5), l(0, 5)], rough: 0.005, l }); };
    for (const e of [-1, 1]) { for (let z = -2, L = 0; z < 1.99; z += L) { L = l(0.42, 0.78); if (2 - z - L < 0.4) L = 2 - z; stone(u + e * 1.09, v + z + L / 2, 0.22, L - 0.012); } for (let x = -0.98, L = 0; x < 0.97; x += L) { L = l(0.42, 0.7); if (0.98 - x - L < 0.4) L = 0.98 - x; stone(u + x + L / 2, v + e * 1.89, L - 0.012, 0.22); } }
    skinned(g, u, v, l(0, 9));
  });
}
const skinned = (g: Kit, u: number, v: number, s: number) => skin(g, "soil", Array.from({ length: 5 }, (_, i) => Array.from({ length: 8 }, (_, j): V3 => { const x = -0.99 + i * 0.495, z = 1.79 - j * 0.5114, e = i % 4 && j % 7 ? 1 : 0; return [u + x, 0.28 + e * (0.05 + 0.07 * noise(x * 3 + s, z * 3)), v + z]; })), { solid: false, soup: false, crease: 0.2 });
/** A flying buttress from `x0` up to the wall at `x1`. Its back is cut in steps shallow enough to run up. `gone` leaves out the middle. */
function flyer(k: Kit, x0: number, y0: number, x1: number, y1: number, z: number, gone?: V2) {
  const L = x1 - x0, H = y1 - y0, W = 0.55, top = (t: number) => y0 + H * t, low = (t: number) => y0 - 1.1 + (H + 0.1) * Math.sin((t * Math.PI) / 2) ** 0.9, n = 12;
  for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; if (gone && b > gone[0] && a < gone[1]) continue; prism(k, i % 2 ? ASHLAR : paint("castle", 0xf6e8d6), "z", z - W, z + W, [[x0 + L * a, top(a)], [x0 + L * b, top(b)], [x0 + L * b, Math.min(top(b) - 0.35, low(b))], [x0 + L * a, Math.min(top(a) - 0.35, low(a))]]); for (const s of [-1, 1]) prism(k, DRESSED, "z", z + s * W - 0.09, z + s * W + 0.09, [[x0 + L * a, top(a) + 0.015], [x0 + L * b, top(b) + 0.015], [x0 + L * b, top(b) - 0.16], [x0 + L * a, top(a) - 0.16]], false); }
  for (let i = 1; i < 18; i++) { const t = i / 18; if (gone && t > gone[0] && t < gone[1]) continue; const lip = [x0 + L * t, top(t) - 0.03, z, 0.05, 0.05, W * 1.8] as [number, number, number, number, number, number]; /* one of these hung in the air where its stone had gone */ if (gone && Math.floor(t * n + 1e-6) / n < gone[1] && Math.ceil(t * n - 1e-6) / n > gone[0]) ghost(k, DRESSED.surf, lip, { solid: false, tint: 0xd8c8b0 }); else k.box(DRESSED.surf, ...lip, { solid: false, bevel: 0, tint: 0xd8c8b0 }); }
  if (gone) seen(k, (g) => { const l = luck([x0, y0, z], 56); for (const [t, e] of [[Math.floor(gone[0] * n) / n, 1], [Math.ceil(gone[1] * n) / n, -1]] as const) for (let i = 0; i < 6; i++) { const u = t + e * l(-0.012, 0.012), hi = top(t) - 0.12, lo = Math.min(top(t) - 0.35, low(t)), s = l(0.24, 0.42), y = lo + (hi - lo) * ((i % 3) / 3) + l(0, 0.05); chunk(g, l.pick(TRIM), [x0 + L * u, y, z + (i < 3 ? -0.27 : 0.27) + l(-0.05, 0.05)], [s, Math.min(0.3, hi - y + 0.06), 0.44], l, { yaw: l(-0.25, 0.25), roll: l(-0.2, 0.2) }); } });
}

// ---------------------------------------------------------------- the graves and the precinct wall
let walk: Spot[] = [];
function graves(k: Kit) {
  // piers the buttresses stand on. One has a heap against it you can climb
  for (const z of [11.5, 25.3]) { swap(k, ASHLAR.surf, [14.9, 0, z, 1.7, WALK, 1.7], { tint: ASHLAR.tint }, (g) => { quoined(g, ASHLAR, TRIM, [14.9, 0.5, z, 1.7, WALK - 0.5, 1.7]); topped(g, 14.9, WALK, z, 1.7, 1.7); }); k.box(DRESSED.surf, 14.9, 0, z, 2, 0.5, 2, { tint: DRESSED.tint, bevel: 0.06 }); }
  instead(k, () => prism(k, paint("rubbleWall", 0xffecd8), "x", 14, 15.8, [[12.35, 0], [12.35, WALK], [16.9, 0]]), (g) => heap(g, 14.9, 12.35, 16.9, WALK, 0.9, luck([14.9, 0, 11.5], 57), TRIM)); stones(k, land, 14.9, 16, 1.6, 16, "castle", 0xfff0e0); stairs(k, 14.9, 0, 25.3 - 0.85 - WALK * 1.42, "z+", 1.5, WALK, { m: paint("castle", 0xf0e2d0) });
  swap(k, ASHLAR.surf, [14.9, 0, 18.4, 1.6, 2.2, 1.6], { tint: ASHLAR.tint }, (g) => { quoined(g, ASHLAR, TRIM, [14.9, 0, 18.4, 1.6, 2.2, 1.6]); topped(g, 14.9, 2.2, 18.4, 1.6, 1.6); });
  // rows of stones, none of them straight
  const rows: [number, number][] = []; for (const x of [17, 19.4, 21.4]) for (let z = 8.4; z < 29; z += 2.3) rows.push([x + k.rand(-0.25, 0.25), z + k.rand(-0.35, 0.35)]); rows.forEach(([x, z], i) => { if (Math.hypot(x - 19.4, z - 18.4) < 3.4) return; grave(k, [x, 0, z], Math.PI / 2 + k.rand(-0.12, 0.12), i % 7 === 3 ? "slab" : i % 5 === 1 ? "cross" : i % 11 === 6 ? "obelisk" : "round", 0xe8dccc); });
  // a tomb with a flat roof in among them
  swap(k, "castle", [19.4, 0, 18.4, 3.4, 2.5, 3.8], { tint: 0xfff0e0 }, (g) => { quoined(g, CASTLE, TRIM, [19.4, 0.4, 18.4, 3.4, 2.1, 3.8], { rows: 0.42 }); tombDoor(g); }); flagged(k, PAVE, 2.72, [[17.5, 21.3, 16.3, 20.5]], () => k.box(DRESSED.surf, 19.4, 2.5, 18.4, 3.9, 0.22, 4.3, { tint: DRESSED.tint, bevel: 0.05 }), { size: 1.05 }); k.box(DRESSED.surf, 19.4, 0, 18.4, 3.8, 0.4, 4.2, { tint: DRESSED.tint, bevel: 0.05 }); k.box("wood", 17.69, 0.4, 18.4, 0.06, 1.9, 1.1, { solid: false, tint: 0x5a4a3c, bevel: 0 }); dress(k, "z", 17.72, 18.4, 1.1, 0.4, 2.4, 0.1); lowWall(k, [19.4, 16.9], [19.4, 19.9], 2.72, 0.95, ASHLAR); /* cut into the lintel, so its letters are dark */ without(k, () => stain(k, () => signboard({ k, side: "x-", at: 17.7 }, plan.by("EARLY TO RISE", "SAFE AT LAST"), 18.4, 2.2, 0.2, { board: DRESSED }), (p) => (p[0] < 17.605 ? 0.13 : 1)), (s) => s === "wood");
  cypress(k, [17.6, 0, 22.4], { h: 10 }); cypress(k, [21.2, 0, 13.6], { h: 11 }); gravestone(k, [16.6, 0, 28.8], -Math.PI / 2, "angel", 0xf0e4d4);
  // the precinct wall, with a walk along it that looks over the graves
  flagged(k, PAVE, WALL, [[23.3, 25.2, 9, 32]], () => reskin(k, () => { walk = curtainWall(k, "x-", 23, 9, 32, 0, WALL, { m: WORN, trim: DRESSED, thick: 2.2, buttress: false }); }, { rubble: paint("castle", 0xf4e4d0), slab: PAVE }), { size: 0.9 }); stairs(k, 24.2, 0, 32 + WALL * 1.42, "z-", 1.7, WALL, { m: paint("castle", 0xf0e2d0), rails: [1], rail: "wood" }); stairs(k, 24.2, 0, 9 - WALL * 1.42, "z+", 1.7, WALL, { m: paint("castle", 0xf0e2d0), rails: [-1], rail: "wood" });
  ivy(k, [22.98, 0, 12], [22.98, 0, 20], 3.4, { thick: 1.6 }); ivy(k, [22.98, 0, 24], [22.98, 0, 30], 3.6, { thick: 1.7, tint: 0xf0a868 });
}

/** Two slabs of paving on top of a pier, with a joint between. */
function topped(g: Kit, x: number, y: number, z: number, w: number, d: number) { cut(g, PAVE.surf, [x, y - 0.12, z, w, 0.1, d], { tint: 0x5a5046, skip: ~LID }); flags(g, PAVE, y, [x - w / 2, x + w / 2, z - d / 2, z + d / 2], { size: 0.8 }); }
/** Iron on the tomb's door: two straps, a ring to pull and a keyhole somebody has scratched round. */
function tombDoor(g: Kit) {
  const x = 17.655, m = { tint: 0x4a403a, skip: E }; for (const y of [0.75, 1.75]) { cut(g, "rust", [x, y, 18.3, 0.014, 0.07, 0.86], m); for (let i = 0; i < 4; i++) spin(g, paint("rust", 0x6a5c50), [x - 0.006, y + 0.035, 17.98 + i * 0.22], [[0.018, 0], [0, 0.014]], { seg: 6, roll: Math.PI / 2 }); }
  spin(g, paint("rust", 0x5a4c44), [x - 0.005, 1.3, 18.78], [[0.05, 0], [0.04, 0.016], [0, 0.02]], { seg: 8, roll: Math.PI / 2 }); arched(g, [paint("rust", 0x5a4c44)], "z", x - 0.022, 0.008, Array.from({ length: 11 }, (_, i): V2 => { const a = Math.PI - (i / 10) * Math.PI * 2; return [18.78 + Math.cos(a) * 0.07, 1.23 + Math.sin(a) * 0.07]; }), 0.008, 0.008, 0, true); cut(g, "rust", [x + 0.002, 1.02, 18.78, 0.01, 0.09, 0.05], { ...m, tint: 0x2a2422 });
}
const WORDS = ["AT REST", "AT LAST", "HERE LIES TOM", "TOLD YOU", "BACK SOON", "MUM", "UNCLE TED", "GONE HOME", "GOOD DOG", "NOT NOW", "SAFE IN PORT", "HE FELL"];
/** A headstone or a cross of our own, where the plain one stands. It leans the way that one does. */
function grave(k: Kit, p: V3, yaw: number, kind: "slab" | "cross" | "obelisk" | "round", tint: number) {
  if (kind !== "round" && kind !== "cross") return gravestone(k, p, yaw, kind, tint);
  // the same rolls it's about to make: how it leans, how wide and how high
  let seed = k["seed"]; const roll = (a: number, b: number) => { seed = (seed * 16807) % 2147483647; return a + ((seed - 1) / 2147483646) * (b - a); }, lean = roll(-0.09, 0.09), w = kind === "round" ? roll(0.27, 0.36) : 0, h = kind === "round" ? roll(0.7, 1.05) : 0, l = luck(p, 58), m = paint(l.one(3) ? "greyRock" : "limewash", near(l, l.pick([0xe0d6c4, 0xd0c8b8, 0xe8dcc8]), 0.05));
  instead(k, () => gravestone(k, p, yaw, kind, tint), (g) => placed(g, [p[0], p[1] - 0.12, p[2]], yaw, () => mossed(g, l, 0.1, 1.2, 0.85, () => { if (kind === "cross") ringCross(g, m, l); else headstone(g, m, w, h, l, l.pick(WORDS), `${Math.floor(l(1680, 1899))}`); }), { pitch: lean, roll: lean * 0.5 }));
}

/** A dry-stone wall that has settled: no two lengths of it are quite the same height. */
function dry(k: Kit, line: V2[], o: { h: number; w?: number; ivy?: number; worn?: number; /** it goes round the edge of the map, so only the side toward the middle shows */ edge?: boolean }) {
  const w = o.w ?? 0.55; for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i]!, line[i + 1]!], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 1.8)), p = L / n, yaw = Math.atan2(b[0] - a[0], b[1] - a[1]), P = (t: number): V2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], e: V2 = [Math.cos(yaw), -Math.sin(yaw)], at = there([a[0], 0, a[1]]), to = there([a[0] + e[0], 0, a[1] + e[1]]), inward = (to[0] - at[0]) * at[0] + (to[2] - at[2]) * at[2] < 0, blind = o.edge ? (inward ? W : E) : 0;
    const moss = mossy(luck([a[0], 0, a[1]], 63), 0, o.h * 1.1, 0.6); let group = 0, left = 0, off: V2 = [0, 0]; for (let j = 0; j < n; j++) {
      const [x, z] = P((j + 0.5) / n), h = o.h * (1 - (o.worn ?? 0.15) * Math.max(0, noise(x / 3, z / 3) - 0.4)), l = luck([x, 0, z], 59); ghost(k, WORN.surf, [x, -0.3, z, w, h + 0.3, p + 0.01], { yaw, tint: WORN.tint });
      const copes = [0, 1, 2, 3].map((q) => { const [u, v] = P((j + (q + 0.5) / 4) / n), box: [number, number, number, number, number, number] = [u, h - 0.03, v, w * k.rand(0.9, 1.12), k.rand(0.1, 0.2), (p / 4) * 0.94], turn = yaw + k.rand(-0.1, 0.1), roll = k.rand(-0.06, 0.06), tint = k.pick([0xffffff, 0xe8dccc, 0xf4e8d8]); ghost(k, WORN.surf, box, { yaw: turn, roll, solid: false, tint }); return { box, turn, roll, tint }; });
      seen(k, (g) => {
        // each few metres comes from its own part of the scan, and the join is behind a pier
        if (!left) { left = 2 + Math.floor(l(0, 3)); group = j; off = [l(0, 2.6), l(-0.4, 0.4)]; if (j) { const [u, v] = P(j / n); cut(g, WORN.surf, [u, -0.1, v, w + 0.05, h + 0.1, l(0.42, 0.6)], { yaw, tint: near(l, WORN.tint, 0.05), skip: UNDER | blind, off: [l(0, 2.6), l(0, 2.6)], rough: 0.012, l }); } } left--;
        stain(g, () => cut(g, WORN.surf, [x, -0.1, z, w, h + 0.1, p], { yaw, tint: near(l, WORN.tint, 0.05), skip: LID | UNDER | blind | (j ? N : 0) | (j < n - 1 ? S : 0), off: [off[0] + (j - group) * p, off[1] + h / 2] }), moss);
        for (const { box, turn, roll, tint } of copes) { const long = p / 4 + l(-0.06, 0.03); cut(g, WORN.surf, [box[0], box[1], box[2], box[3], 0.1 + (box[4] - 0.1) * 0.75, long], { yaw: turn, roll: roll * 1.6, pitch: l(-0.05, 0.05), tint: near(l, tint, 0.1), skip: UNDER | blind, off: [l(0, 2.6), l(0, 2.6)], rough: 0.026, l }); }
      });
    }
    if (o.ivy) for (let q = 0; q < L - 4; q += 5) if (k.rand() < o.ivy * 1.6) { const [s, f] = [P(q / L), P((q + 4) / L)], c: V2 = [e[0] * w * 0.52, e[1] * w * 0.52], grow = (side: number, from: V2, till: V2) => { const make = () => ivy(k, [from[0] + side * c[0], 0, from[1] + side * c[1]], [till[0] + side * c[0], 0, till[1] + side * c[1]], o.h, { thick: 1.1 }); if (blind && (side > 0 ? blind === E : blind === W)) ivyRolls(k, Math.hypot(till[0] - from[0], till[1] - from[1]), o.h, 1.1); else make(); }; grow(1, f, s); grow(-1, s, f); } }
}
// ---------------------------------------------------------------- the yard in front, and between the halves
function yard(k: Kit) {
  seen(k, supper);
  // the abbot's house, still with its roof on
  building(k, { x0: -24.6, x1: -13.4, z0: 34.6, z1: 42.6, floors: 2, style: { ...STYLES.cottage, wall: paint("castle", 0xfff0dc), base: { ...paint("castle", 0xe4d6c4), high: 0.7 }, storey: 3 }, doors: [["z-", -16], ["x+", 40.4], ["z+", -20.6]], windows: [["z-", -20.4], ["z-", -16, 1], ["z-", -21.4, 1], ["x+", 37.4, 1]], stairs: [{ side: "x-", from: 41.4, toward: "-" }], dress: ["tavern", "bedroom"], ridge: "x", chimneys: [[-14.6, 38.6]] });
  // the barn's walls, and an orchard
  fell(k, "x", 37.4, 9.6, 20.4, 0, 3.6, { m: WORN, holes: [{ at: 12.4, w: 2, h: 9 }, { at: 17.6, w: 1.6, h: 1.4, sill: 0.95 }] }); fell(k, "z", 9.6, 37.4, 45, 0, 3.4, { m: WORN, holes: [{ at: 41.6, w: 2, h: 9 }] }); fell(k, "z", 20.4, 37.4, 46, 0, 3.6, { m: WORN }); hay(k, 19.9, 42.6, -Math.PI / 2); item(k, "crates", 15, 0, 38, 0);
  for (const [x, z, t] of [[-6.4, 44.6, 0xe8a848], [5.4, 41.6, 0xd87838], [-9.6, 50.6, 0xe0b850], [14.6, 49.8, 0xe89848]] as const) broadleaf(k, [x, 0, z], { h: k.rand(6, 7.4), tint: t });
  lowWall(k, [-8.8, 36.4], [-3.2, 36.4], 0, 0.95, WORN); lowWall(k, [3.2, 35.2], [7.4, 35.2], 0, 0.95, WORN); dry(k, [[-11.6, 46.8], [-3, 46.8]], { h: 1.9, ivy: 0.4 }); dry(k, [[3, 46.2], [9.4, 46.2]], { h: 1.9, ivy: 0.4 });
  hay(k, 13, 53.4, Math.PI); bench(k, [-4.8, 0, 53], Math.PI); k.prop("wooden_picnic_table", 5.8, 0, 50.4, 0.5); item(k, "barrels", -25.2, 0, 47.4, Math.PI / 2); flowers(k, land, -8, 34, 1.6); flowers(k, land, 9, 34, 1.4); flowers(k, land, 2.4, 44, 1.2);
  // in the middle: the ends of the transept, still up to the height of a door
  fell(k, "z", -14.6, -5.2, 5.6, 0, 3.6, { m: WORN, thick: 0.8, holes: [{ at: -2.6, w: 2.2, h: 9 }, { at: 3.2, w: 1.8, h: 1.6, sill: 0.95 }] }); lowWall(k, [-22.6, 1.8], [-18.4, 1.8], 0, 0.95, WORN); boulders(k, -11, 2.6, 1.2); boulders(k, -9.4, -4.4, 0.9); reskin(k, () => boulder(k, [-24, 0, -1.6], 1, 1.2, {}), { greyRock: { ...paint("greyRock", 0xffe4c4), gain: 1.15 } }); broadleaf(k, [-20.6, 0, 5.2], { h: 8, tint: 0xe0a040 }); gravestone(k, [-11.6, 0, -1.6], 0.2, "slab", 0xf0e4d4);
}
const hay = (k: Kit, x: number, z: number, yaw: number) => instead(k, () => item(k, "hay", x, 0, z, yaw), (g) => place(g, { x, z, yaw }, () => { const l = luck([0, 0, 0], 60); for (const [u, y, t] of [[-0.42, 0, 0.04], [0.42, 0, -0.05], [0.02, 0.45, 0.1]] as const) bale(g, [u, y, 0.46], t, [0.83, 0.46, 0.86], l); }));
/** One leaf of the gate: boards that touch, three rails, a brace, straps with their nails, and a ring. `e` is which side it hangs on, and it's seen from `s` of z. */
function leaf(g: Kit, e: number, s: number) {
  const z = s * (END + 0.55), front = z - s * 0.05, l = luck([e, 0, z], 61), far = s > 0 ? S : N; for (let i = 0; i < 6; i++) cut(g, "wood", [e * (0.128 + i * 0.25), 0, z, 0.246, 3.36 + l(-0.03, 0.06), 0.1], { tint: near(l, i % 2 ? 0xa8876a : 0x98785c, 0.1), skip: UNDER | far | E | W, off: [l(0, 1.6), l(0, 1.6)] }); cut(g, "wood", [e * 0.76, 0, z + s * 0.03, 1.5, 3.3, 0.02], { tint: 0x2a201a, skip: ~(s > 0 ? N : S) });
  for (const y of [0.45, 1.65, 2.75]) cut(g, "wood", [e * 0.75, y, front - s * 0.03, 1.46, 0.17, 0.06], { tint: near(l, 0x9a7c60, 0.08), grain: 0, skip: far, off: [l(0, 2), l(0, 2)] }); for (const [y, h] of [[0.62, 1.03], [1.82, 0.93]] as const) stick(g, "wood", [e * 0.14, y + h - 0.02, front - s * 0.03], [e * 1.4, y + 0.02, front - s * 0.03], 0.055, 0.14, 0x94765a);
  for (const y of [0.505, 2.805]) { cut(g, "rust", [e * 0.86, y, front - s * 0.066, 1.24, 0.06, 0.012], { tint: 0x4a403a, skip: far }); for (let i = 0; i < 5; i++) spin(g, paint("rust", 0x6a5c50), [e * (0.34 + i * 0.26), y + 0.03, front - s * 0.072], [[0.02, 0], [0, 0.016]], { seg: 6, pitch: -s * Math.PI / 2 }); }
  if (e > 0) return; cut(g, "wood", [0, 0, front - s * 0.016, 0.11, 3.34, 0.032], { tint: 0x8a6c50, skip: UNDER | far }); cut(g, "wood", [0, 1.22, front - s * 0.1, 1.3, 0.13, 0.08], { tint: 0xa88868, grain: 0, skip: 0 }); for (const x of [-0.45, 0.45]) cut(g, "rust", [x, 1.19, front - s * 0.09, 0.05, 0.19, 0.12], { tint: 0x4a403a, skip: far });
}
/** What stood here was from another century, or from a harbour: casks for the oil drums, oak for the plastic chairs, and a book where the laptop was. The boxes that stop you are the same. */
const supper = (g: Kit) => { const y = 0.802, at: V3 = [-19.02, y, 38.72], l = luck(at, 64); spin(g, paint("limewash", 0xf0e8d8), at, [[0.07, 0], [0.13, 0.018], [0.125, 0.022], [0, 0.01]], { seg: 14 }); warp(g, 0.01, 0.08, () => spin(g, paint("soil", 0xf0b070), [at[0] - 0.02, y + 0.012, at[2]], [[0.05, 0], [0.075, 0.03], [0.055, 0.06], [0, 0.072]], { seg: 9 })); candle(g, [-19.3, y, 38.5], 0.02, 0.13, l); spin(g, paint("paint", 0x5a1420), [-19.2, y, 38.84], [[0.032, 0], [0.006, 0.006], [0.006, 0.06], [0.034, 0.09], [0.036, 0.13], [0.031, 0.13], [0, 0.1]], { seg: 10 }); cut(g, "zinc", [-18.86, y, 38.74, 0.016, 0.004, 0.19], { yaw: 0.2, skip: UNDER }); };
function furnished(k: Kit) {
  const old = k.props.filter((p) => ["barrel_03", "plastic_monobloc_chair_01", "classic_laptop"].includes(p.id)); k.props = k.props.filter((p) => !old.includes(p));
  seen(k, (g) => { for (const { id, pos, yaw } of old) { const l = luck(pos, 62); if (id === "barrel_03") cask(g, pos, 0.31, 0.88, l); else if (id === "classic_laptop") openBook(g, [pos[0], pos[1] + 0.004, pos[2]], yaw + 0.1, 0.42, 0x2f4a3a); else chair(g, pos, yaw, l); } });
}
function outside(k: Kit) {
  for (const s of [-1, 1]) {
    dry(k, [[s * (SIDE + 0.6), -END - 0.6], [s * (SIDE + 0.6), -20], [s * (SIDE + 0.6), 20], [s * (SIDE + 0.6), END + 0.6]], { h: 2.9, w: 0.8, ivy: 0.35, worn: 0.3, edge: true }); for (const e of [-1, 1]) dry(k, [[e * 1.9, s * (END + 0.6)], [e * (SIDE + 0.6), s * (END + 0.6)]], { h: 2.9, w: 0.8, ivy: 0.35, worn: 0.3, edge: true });
    // the gate they came in by, shut behind them
    for (const e of [-1, 1]) { swap(k, ASHLAR.surf, [e * 2.1, 0, s * (END + 0.6), 1.2, 4.6, 1.4], { tint: ASHLAR.tint }, (g) => { quoined(g, ASHLAR, TRIM, [e * 2.1, 0, s * (END + 0.6), 1.2, 4.6, 1.4], { skip: s > 0 ? S : N }); cut(g, DRESSED.surf, [e * 2.1, 4.52, s * (END + 0.6), 1.4, 0.14, 1.6], { tint: DRESSED.tint }); }); pyramid(k, e * 2.1, 4.6, s * (END + 0.6), 0.7, 1.2); instead(k, () => { for (let i = 0; i < 6; i++) k.box("wood", e * (0.16 + i * 0.25), 0, s * (END + 0.55), 0.24, 3.4, 0.1, { tint: i % 2 ? 0x9a7a5c : 0x8a6c50, bevel: 0.01 }); for (const y of [0.6, 2.6]) k.box("enamel", e * 0.8, y, s * (END + 0.48), 1.5, 0.1, 0.05, { tint: 0x2b3036, solid: false, bevel: 0 }); }, (g) => leaf(g, e, s)); }
    for (let i = 0; i < 11; i++) { const x = s * (SIDE + k.rand(7, 26)), z = -56 + i * 11 + k.rand(-4, 4); broadleaf(k, land.at(x, z), { h: k.rand(9, 14), tint: k.pick([0xe8a040, 0xd87030, 0xe8c050, 0xc8b860]), far: i % 3 !== 0 }); } for (let i = 0; i < 6; i++) { const x = -26 + i * 10 + k.rand(-3, 3), z = s * (END + k.rand(8, 24)); (i % 2 ? broadleaf : cypress)(k, land.at(x, z), { h: k.rand(9, 13), far: i % 3 === 0, ...(i % 2 ? { tint: 0xe09040 } : {}) }); }
    k.clip(Math.min(s * (SIDE + 1), s * (SIDE + 4)), Math.max(s * (SIDE + 1), s * (SIDE + 4)), -3, 33, -END - 4, END + 4); k.clip(-SIDE - 4, SIDE + 4, -3, 33, Math.min(s * (END + 1), s * (END + 4)), Math.max(s * (END + 1), s * (END + 4)));
  }
  k.clip(-SIDE - 4, SIDE + 4, 32, 33, -END - 4, END + 4); horizon(k, "hills", { r: 170 });
}

// ---------------------------------------------------------------- bots
function fights() {
  const far = { marksman: true };
  plan.row(0, {}, [-3.4, 18.6, -2.4, 18.3], [3, 27.4, 1.6, 27.4], [-8.8, 13, -8.6, 10.4], [9.2, 22.4, 9, 20.6], [-4.4, 24, -2.4, 26], [3.4, 1.6, 0.8, 1.4], [-10.6, 28.4, -9.2, 27]);
  plan.row(0, {}, [-13.2, 13.4, -13.4, 10.4], [-23.4, 12.6, -22, 10.2], [-23.6, 20.4, -23.4, 16.4], [-13, 26.4, -15.2, 26.6], [-18.6, 21.4, -18.6, 18.6], [-21, 3, -19.8, 2.9], [-15.8, 5, -15.8, 3.2], [-12.4, 4, -12.2, -2.6]);
  plan.row(0, {}, [16.4, 14.6, 16.2, 10], [21.8, 20.6, 21.8, 16.4], [16.2, 20.8, 16.2, 17.6], [13.2, 26.6, 13.2, 23.6], [-5.6, 37.6, -4, 37.4], [5.4, 36.4, 4, 36.2], [2.6, 32.2, 0.8, 32], [12, 39, 12.4, 38.2]);
  plan.row(TOP, far, [-3.4, 28.6, -0.6, 29.1], [-1.9, 4.6, -0.7, 5.6], [3.4, 5, 0.9, 5.6]); plan.row(TOP, {}, [-NAVE, 25.6, -NAVE, 22], [NAVE, 26, NAVE, 21.6]); plan.row(WALK, {}, [-13.4, 14.2, -12.2, 14.2], [-13.4, 21.4, -12.2, 21.4], [-20.4, 9.6, -20.1, 9.0], [-23.6, 18.2, -22.8, 18.2]);
  for (const g of [1, 4, 7]) if (walk[g]) plan.guard([walk[g]!], far);
}
const join = (a: V3[], b: V3[]): V3[] => [...a, ...b.map((p) => plan.twinOf(p)).reverse()];
const MAIN: V3[] = [[0, 0, 50], [0, 0, 44], [0, 0, 32], [0, 0, 28], [0, 0, 18], [0, 0, 8], [0, 0, 3]];
const LEFT: V3[] = [[-5, 0, 50.5], [-1.6, 0, 47], [-9.6, 0, 40], [-11.4, 0, 33], [-13.2, 0, 30.8], [-13.2, 0, 26.6], [-13, 0, 20], [-13, 0, 11.4], [-20, 0, 10], [-22, 0, 10], [-22, 0, 7], [-17, 0, 3], [-17, 0, 0]], RIGHT: V3[] = [[5, 0, 51], [1.6, 0, 47], [7.8, 0, 37], [10, 0, 33], [13.2, 0, 32], [16.2, 0, 24], [16.2, 0, 14.6], [16.2, 0, 7], [17, 0, 1]];
const HIGH: V3[] = [[-10, 0, 48], [-12.6, 0, 44], [-12, 0, 33], [-17.6, 0, 29.4], [-19, 0, 29.2], [-24.6, WALK, 29.2], [-24, WALK, 27], [-14, WALK, 26.8], [-13.6, WALK, 20.7], [-6.4, TOP, 20.7], [-6.2, TOP, 9], [-6.1, TOP, 5.6], [-3, TOP, 3], [0, TOP, 3.4]], AISLE: V3[] = [[8, 0, 51], [1.6, 0, 47], [7.8, 0, 37], [10.65, 0, 32], [10.65, 0, 28.6], [9, 0, 20], [9, 0, 9], [10, 0, 2]], ALURE: V3[] = [[12, 0, 48], [22, 0, 47], [24.2, 0, 39], [24.2, WALL, 31.4], [24.2, WALL, 20], [24.2, WALL, 9.6], [24.2, 0, 2.6]];

const evensong: MapPlan = {
  sky: { ...MOODS.golden.sky, sunAzimuth: 1.15, skyScale: 1.1 }, look: { ...MOODS.golden.look, exposure: 0.95, lift: [0.004, 0.007, 0.016] }, id: "evensong", sound: { music: "quarry", bed: "souk" },
  bounds: { min: [-SIDE - 1.6, -2.3, -END - 1.6], max: [SIDE + 1.6, 19, END + 1.6] },
  wide: { cell: 0.5, roof: 15, reach: 1.15 }, uniform: { enemy: 0xb83a2c, friend: 0x3a78a8 },
  lanes: plan.lanes(join(MAIN, MAIN), join(LEFT, RIGHT), join(HIGH, HIGH), join(AISLE, AISLE), join(ALURE, LEFT)),
  spawns: plan.spawns([[-9.8, 0, 48.6], [-6.4, 0, 51.4], [-3, 0, 50.4], [2.6, 0, 51.6], [6.6, 0, 48.4], [9.6, 0, 51.8], [12.4, 0, 47.4], [-12.6, 0, 51.6]]),
  posts: plan.posts, menu: { pos: [19, 6.4, 37], look: [-2, 7, 4] },
  ambience: [{ cue: "wind", at: [0, 11, 0], radius: 45, gain: 0.5 }, { cue: "creak", at: [0, 10, 0], radius: 14, gain: 0.6 }],
  build: (k) => plan.build(k, half, (m) => { middle(m); plan.guard(teeth.filter((g) => g.out[1] !== 0), { every: 3, marksman: true }); furnished(m); grain(m, ["wood", "woodLight"]); }),
};
export default evensong;
