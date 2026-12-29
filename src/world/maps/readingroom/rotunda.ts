import type { Kit } from "../../kit";
import { beam, mix, paint, solid, type Face, type Paint, type V3 } from "../../parts/forms";
import { luck, seen } from "../../parts/hand";
import { hung, type Hang } from "../../parts/hung";
import { machine, turns } from "../../parts/machine";
import { bow } from "../../parts/round";
import { place } from "../../parts/plan";
import { rail } from "../../parts/ways";
import { BRASS, DARK, OAK } from "./books";
import { firmament, orb, PLANETS, rings, standing } from "./heaven";
import { arcTop, boardAt, boardOn, hoopBar, lug, pileUp, staves } from "./joinery";
import { felt, shows, swap } from "./solids";
import { banker, bentRail, bentWall, bentwood, dial, dish, drawer, reading } from "./things";

/** Angles are in degrees, 0 along +x and turning toward +z. */
export const RAD = Math.PI / 180, polar = (r: number, a: number, y: number): V3 => [Math.cos(a * RAD) * r, y, Math.sin(a * RAD) * r];
const facets = (a0: number, a1: number, most = 11.25) => { const n = Math.max(1, Math.round((a1 - a0) / most)); return Array.from({ length: n }, (_, i): [number, number] => [mix(a0, a1, i / n), mix(a0, a1, (i + 1) / n)]); };
/** Part of a ring: from one radius to another, one height to another. */
export function ring(k: Kit, m: Paint, r0: number, r1: number, y0: number, y1: number, a0 = 0, a1 = 360, hard = true, most?: number) {
  const parts = facets(a0, a1, most); felt(k, (k) => { for (const [p, q] of facets(a0, a1, most)) { const lo = [polar(r0, p, y0), polar(r1, p, y0), polar(r1, q, y0), polar(r0, q, y0)], hi = lo.map((v): V3 => [v[0], y1, v[2]]); solid(k, m, [lo, hi, ...lo.map((v, i) => [v, lo[(i + 1) % 4]!, hi[(i + 1) % 4]!, hi[i]!])], hard); } });
  if (shows(k)) bow(k, m, [0, 0, 0], [r0, r1], [y0, y1], [a0 * RAD, a1 * RAD], { side: !hard && y1 - y0 < 0.05 ? 0.01 : (parts[0]![1] - parts[0]![0]) * RAD }); // something let into the floor has no holes to show
}
export function arcRail(k: Kit, r: number, y: number, a0: number, a1: number) { felt(k, (k) => { for (const [p, q] of facets(a0, a1)) rail(k, polar(r, p, y), polar(r, q, y), "bars", BRASS); }); seen(k, (g) => bentRail(g, r * Math.cos(5.625 * RAD), y, a0 * RAD, a1 * RAD)); }
/** Panelled parapet you can duck behind. */
export function arcWall(k: Kit, r: number, y: number, a0: number, a1: number) { felt(k, (k) => { ring(k, paint("wood", OAK), r - 0.1, r + 0.1, y, y + 0.92, a0, a1); ring(k, paint("wood", DARK), r - 0.16, r + 0.16, y + 0.92, y + 0.99, a0, a1); ring(k, paint("wood", DARK), r - 0.13, r + 0.13, y, y + 0.14, a0, a1, false); }); seen(k, (g) => bentWall(g, r, y, a0 * RAD, a1 * RAD)); }

/** What stops people and bullets where a ball hangs: a plain drum. It stays out of the bake: a light probe caught inside one would turn it black. */
export function globe(k: Kit, p: V3, r: number, show: (g: Kit) => void) { felt(k, (k) => { k.cyl("enamel", p[0], p[1] - r * 0.72, p[2], r * 0.72, r * 0.72, r * 1.44, 10); }); seen(k, show); }
/** The world on a stand, as tall as a person. */
export function world(k: Kit, x: number, z: number) {
  const y = 1.22, r = 0.78; k.cyl("wood", x, 0, z, 0.62, 0.5, 0.14, 20, { tint: DARK }); k.cyl("wood", x, 0.14, z, 0.16, 0.12, 0.34, 14, { solid: false, tint: OAK }); globe(k, [x, y, z], r, (g) => standing(g, [x, y, z], r));
  // the hoops it turns in, for the light
  felt(k, (k) => { for (const flat of [true, false]) for (let i = 0; i < 28; i++) { const P = (n: number): V3 => { const a = (n / 28) * Math.PI * 2, c = Math.cos(a) * (r + 0.09), s = Math.sin(a) * (r + 0.09); return flat ? [x + c, y, z + s] : [x + c * 0.39, y + s, z + c * 0.92]; }; beam(k, flat ? paint("wood", OAK) : paint("enamel", BRASS), P(i), P(i + 1), flat ? 0.12 : 0.05, 0.05); } });
  for (const [dx, dz] of [[1, 0], [-0.5, 0.87], [-0.5, -0.87]] as const) seen(k, (g) => beam(g, paint("wood", OAK), [x + dx * 0.12, 0.2, z + dz * 0.12], [x + dx * 0.84, y - 0.02, z + dz * 0.84], 0.06, 0.07));
}

export const SPRING = 12.2, DOME = 12.2, SQUASH = 0.78;
/** Painted heaven: teal panels between gilt ribs, a row of round windows for the sun and an eye at the top. */
export function dome(k: Kit) {
  const N = 32, V = 8, P = (i: number, j: number, r = DOME): V3 => { const e = (j / V) * 78 * RAD, a = ((i / N) * 360 + 5.625) * RAD; return [Math.cos(a) * Math.cos(e) * r, SPRING + 0.5 + Math.sin(e) * r * SQUASH, Math.sin(a) * Math.cos(e) * r]; };
  const teal = [0x6fb8c0, 0x66b0ba, 0x5ca6b4, 0x529aac, 0x488ea4, 0x40829a, 0x387690, 0x306a86], gilt = paint("enamel", 0xe0b868);
  const open = (i: number, j: number) => j === 1 && i % 2 === 0; seen(k, (g) => firmament(g, { r: DOME, base: SPRING + 0.5, squash: SQUASH, n: N, v: V, top: 78, hole: open }));
  for (let i = 0; i < N; i++) for (let j = 0; j < V; j++) {
    const hole = open(i, j), lo = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], up = [P(i, j, DOME + 0.35), P(i + 1, j, DOME + 0.35), P(i + 1, j + 1, DOME + 0.35), P(i, j + 1, DOME + 0.35)];
    if (hole) { const m = (a: V3, b: V3): V3 => [0, 1, 2].map((q) => (a[q]! + b[q]!) / 2) as V3; beam(k, gilt, m(lo[0]!, lo[1]!), m(lo[2]!, lo[3]!), 0.06); beam(k, gilt, m(lo[1]!, lo[2]!), m(lo[3]!, lo[0]!), 0.06); continue; }
    felt(k, (k) => {
    solid(k, paint("paint", teal[j]!), [lo, up, ...lo.map((v, q) => [v, lo[(q + 1) % 4]!, up[(q + 1) % 4]!, up[q]!])]);
    // a star in every other panel
    if ((i + j) % 2) { const c = [0, 1, 2].map((q) => (lo[0]![q]! + lo[1]![q]! + lo[2]![q]! + lo[3]![q]!) / 4 * (q === 1 ? 1 : 0.99)) as V3; k.box("enamel", c[0], c[1] - 0.12, c[2], 0.16, 0.16, 0.05, { yaw: Math.atan2(c[0], c[2]), roll: 0.785, solid: false, bevel: 0, tint: 0xf4d890 }); }
    });
  }
  felt(k, (k) => { for (let i = 0; i < N; i++) for (let j = 0; j < V; j++) { if (i % 2 === 0) beam(k, gilt, P(i, j, DOME - 0.04), P(i, j + 1, DOME - 0.04), 0.2, 0.16); if (j === 1 || j === 2 || j === 5) beam(k, gilt, P(i, j, DOME - 0.04), P(i + 1, j, DOME - 0.04), 0.14, 0.12); } });
  // the eye: open to the sky, with iron across it
  const top = P(0, V)[1], e = Math.hypot(P(0, V)[0], P(0, V)[2]); ring(k, gilt, e - 0.12, e + 0.3, top - 0.25, top + 0.4); for (let i = 0; i < 8; i++) beam(k, paint("enamel", 0x4a5a58), [0, top + 0.6, 0], polar(e, i * 45, top + 0.1), 0.09); k.cyl("enamel", 0, top - 0.35, 0, 0.35, 0.5, 1.1, 16, { solid: false, tint: BRASS });
  // drum under it, with a cornice to catch the lamplight
  ring(k, paint("paint", 0xf6ead6), DOME, DOME + 0.4, SPRING - 0.1, SPRING + 0.56); ring(k, paint("paint", 0xfff4e0), DOME - 0.35, DOME + 0.05, SPRING + 0.28, SPRING + 0.5, 0, 360, false); ring(k, gilt, DOME - 0.2, DOME + 0.02, SPRING + 0.08, SPRING + 0.16, 0, 360, false);
  return top;
}

/** One clockwork drives all of it. */
const HEAVENS = { train: "heavens", cry: ["clockwork", 1.2] } as const satisfies Hang;
/** How high the orrery's walk is, and from which radius to which. */
export const ORB = { y: 8.05, r0: 3.7, r1: 6.4 };
/** Clockwork heavens hung under the dome: a lit sun, and a brass road round it wide enough to run on. The planets are the only cover up there. */
export function orrery(k: Kit, top: number) {
  const { y, r0, r1 } = ORB, brass = paint("enamel", BRASS), dark = paint("enamel", 0x6a5028);
  ring(k, paint("tread", 0xf0d8a8), r0, r1, y - 0.08, y); ring(k, brass, r1 - 0.06, r1 + 0.05, y - 0.34, y + 0.05); ring(k, brass, r0 - 0.05, r0 + 0.06, y - 0.34, y + 0.05); ring(k, dark, (r0 + r1) / 2 - 0.05, (r0 + r1) / 2 + 0.05, y - 0.3, y - 0.08, 0, 360, false);
  for (let i = 0; i < 24; i++) beam(k, dark, polar(r0, i * 15, y - 0.12), polar(r1, i * 15, y - 0.12), 0.05, 0.1);
  for (let i = 0; i < 8; i++) { const a = i * 45 + 22.5; beam(k, brass, polar(r1 - 0.1, a, y), polar(1.6, a, top - 0.2), 0.05); }
  for (let i = 0; i < 4; i++) { const a = i * 90 + 45; beam(k, brass, polar(0.5, a, y + 0.02), polar(r0 + 0.05, a, y + 0.02), 0.62, 0.14, true); }
  k.cyl("enamel", 0, y - 0.5, 0, 0.25, 0.95, 0.5, 20, { tint: BRASS }); k.cyl("enamel", 0, y, 0, 0.16, 0.3, 0.5, 14, { tint: BRASS }); k.cyl("enamel", 0, y - 1.1, 0, 0.04, 0.25, 0.62, 14, { solid: false, tint: BRASS });
  hung(k, [0, y + 2.6, 0], () => globe(k, [0, y + 1.5, 0], 1.12, (g) => orb(g, "lampWarm", [0, y + 1.5, 0], 1.12, () => [1, 1, 1], 36, 18)), { weight: 2, most: 0.05, dies: 0.16, solid: true, ...HEAVENS }); k.cyl("enamel", 0, y + 2.5, 0, 0.07, 0.07, top - y - 2.6, 8, { solid: false, tint: BRASS });
  // hit any of it and the whole of heaven runs: the hoops wheel round the sun, one each way, and every planet turns on its axle
  for (const tilt of [0.5, -0.4]) seen(k, (g) => hung(g, [0, y + 1.5, 0], () => { const r = tilt > 0 ? 2.1 : 1.75, out = (t: number): V3 => [Math.cos(t), Math.sin(t) * Math.sin(tilt), Math.sin(t) * Math.cos(tilt)]; hoopBar(g, "enamel", (t) => { const d = out(t); return [d[0] * r, y + 1.5 + d[1] * r, d[2] * r]; }, () => [0, Math.cos(tilt), -Math.sin(tilt)], out, 0.09, 0.05, 64, BRASS); }, { toll: "lantern", weight: 0.7, most: 0.35, beat: 1.9, dies: 0.12, ...HEAVENS, spins: tilt > 0 ? 4 : -5 }));
  felt(k, (k) => { for (const tilt of [0.5, -0.4]) for (let i = 0; i < 32; i++) { const P = (q: number): V3 => { const a = (q / 32) * Math.PI * 2, r = tilt > 0 ? 2.1 : 1.75, z = Math.sin(a) * r; return [Math.cos(a) * r, y + 1.5 + z * Math.sin(tilt), z * Math.cos(tilt)]; }; beam(k, brass, P(i), P(i + 1), 0.07, 0.07); } });
  for (const a of [0, 90, 180, 270]) { k.lamp(polar(2.9, a, y + 2.1), 0xffe0b8, 22, 16); k.lamp(polar(8, a + 45, y + 2.4), 0xffe0b8, 26, 12); } for (const a of [45, 225]) k.lamp(polar(3, a, y - 1.6), 0xffe0b8, 22, 11);
  // planets, one to a corner, standing on their axles, where they rock and turn
  ([[42, 0.86], [138, 0.74], [222, 0.8], [318, 0.78]] as const).forEach(([a, r], i) => {
    const p = polar((r0 + r1) / 2, a, y + r + 0.12); k.cyl("enamel", p[0], y, p[2], 0.3, 0.16, 0.24, 14, { solid: false, tint: BRASS });
    hung(k, [p[0], y + 0.2, p[2]], () => { globe(k, p, r, (g) => { orb(g, "paint", p, r, PLANETS[i]!, 32, 16); if (i === 3) rings(g, p); }); k.cyl("enamel", p[0], p[1] + r, p[2], 0.05, 0.03, 0.3, 8, { solid: false, tint: BRASS }); }, { weight: 0.9, most: 0.2, beat: 2.6, dies: 0.16, solid: true, ...HEAVENS, spins: [3, -4, 4, -3][i]! });
  });
}

/** Eight piers, the columns inside them and two ring galleries: one at the height of the side walks, one under the dome. */
export function drum(k: Kit, L1: number, L2: number) {
  const marble = paint("marble", 0xf4e8d8), stone = paint("paint", 0xf0e2cc);
  for (let i = 0; i < 8; i++) {
    const a = i * 45 + 22.5, [x, , z] = polar(12.45, a, 0), yaw = -a * RAD, o = { yaw, bevel: 0.03 }; k.box("marble", x, 0, z, 0.9, SPRING, 0.9, { ...o, tint: marble.tint });
    for (const [y, w, h] of [[0, 1.16, 0.5], [0.5, 1.04, 0.1], [L1 - 0.75, 1.06, 0.12], [L2 - 0.75, 1.06, 0.12], [SPRING - 0.5, 1.1, 0.14], [SPRING - 0.36, 1.26, 0.36]] as const) k.box("paint", x, y, z, w, h, w, { ...o, solid: false, tint: stone.tint });
    const p = polar(9.35, a, 0); k.cyl("enamel", p[0], 0, p[2], 0.13, 0.11, L2 - 0.3, 12, { tint: 0x3f6a60 }); for (const y of [0, L1 - 0.6, L1 + 0.02, L2 - 0.6]) k.cyl("enamel", p[0], y, p[2], 0.2, 0.16, 0.24, 12, { solid: false, tint: BRASS });
    for (const y of [L1, L2]) { beam(k, paint("enamel", 0x3f6a60), polar(9.2, a, y - 0.16), polar(12.1, a, y - 0.16), 0.12, 0.3); beam(k, paint("enamel", 0x3f6a60), polar(9.45, a, y - 1.2), polar(10.6, a, y - 0.3), 0.07); }
  }
  for (const y of [L1, L2]) { ring(k, paint("parquet", 0xf4e4d4), 9.1, 12.05, y - 0.1, y); ring(k, paint("enamel", 0x3f6a60), 9.02, 9.14, y - 0.36, y + 0.03); ring(k, paint("enamel", 0x3f6a60), 11.98, 12.1, y - 0.36, y + 0.02); ring(k, stone, 9.2, 11.98, y - 0.14, y - 0.1, 0, 360, false); for (let i = 0; i < 8; i++) { const [x, , z] = polar(10.6, i * 45, 0); swap(k, (k) => k.cyl("lampWarm", x, y - 0.24, z, 0.16, 0.2, 0.1, 12, { solid: false }), (g) => dish(g, x, y - 0.14, z)); k.lamp([x, y - 1.5, z], 0xffe0bc, 17, 8); } }
}

/** The desk everybody is told to be quiet at, with a clock that shows four different times over it. */
export function desk(k: Kit) {
  const oak = paint("wood", OAK), dark = paint("wood", DARK);
  k.cyl("wood", 0, 0, 0, 4.6, 4.5, 0.12, 40, { tint: 0xd8a070 });
  for (const m of [0, 90, 180, 270]) { const [a, b] = [m - 31, m + 31]; felt(k, (k) => { ring(k, oak, 3.15, 3.8, 0.12, 1.04, a, b); }); seen(k, (g) => counter(g, a, b)); ring(k, paint("granite", 0xf0e4d8), 3.05, 3.92, 1.04, 1.1, a, b); felt(k, (k) => { ring(k, dark, 3.78, 3.86, 0.12, 0.3, a, b, false); for (let i = -2; i <= 2; i++) { const p = polar(3.8, m + i * 11.5, 0.38); k.box("wood", p[0], 0.38, p[2], 0.56, 0.52, 0.05, { yaw: Math.PI / 2 - (m + i * 11.5) * RAD, solid: false, tint: 0xf4cc9c, bevel: 0.012 }); } }); for (const i of [-20, 12]) lampAt(k, ...polar(3.5, m + i, 1.1), 0, Math.PI / 2 - (m + i) * RAD); const q = polar(3.45, m - 6, 1.1); felt(k, (k) => { for (let i = 0; i < 4; i++) k.box("cloth", q[0], 1.1 + i * 0.05, q[2], 0.26, 0.05, 0.34, { yaw: m + i * 0.3, solid: false, bevel: 0, tint: [0x8c3428, 0x2f5548, 0xb8803c, 0x3c4a78][i]! }); }); seen(k, (g) => { pileUp(g, q, 1.2 - m * RAD, 3 + (m / 90) % 3, m + 5); reading(g, polar(3.42, m + 22, 1.102), Math.PI / 2 - (m + 22) * RAD); }); }
  // card index, a drawer for every book
  k.cyl("wood", 0, 0.12, 0, 1.5, 1.5, 2.3, 24, { tint: OAK }); k.cyl("wood", 0, 2.42, 0, 1.68, 1.68, 0.14, 24, { tint: DARK }); k.cyl("wood", 0, 0.12, 0, 1.6, 1.6, 0.18, 24, { solid: false, tint: DARK });
  for (let i = 0; i < 24; i++) for (let j = 0; j < 6; j++) { const a = i * 15 + 7.5, p = polar(1.5, a, 0), yaw = Math.PI / 2 - a * RAD, y = 0.42 + j * 0.32; seen(k, (g) => drawer(boardAt(g, polar(1.487, a, y + 0.135), yaw), 0.33, 0.27, luck(polar(1.5, a, y), 5))); felt(k, (k) => { k.box("wood", p[0], y, p[2], 0.32, 0.27, 0.03, { yaw, solid: false, bevel: 0, tint: j % 2 ? 0xffd8a8 : 0xf0c898 }); const h = polar(1.53, a, 0); k.box("enamel", h[0], y + 0.1, h[2], 0.09, 0.05, 0.03, { yaw, solid: false, bevel: 0, tint: BRASS }); }); }
  // the clock. Hit a face and the hands of all four race through half a day
  const faces: Face[] = [];
  k.box("wood", 0, 2.56, 0, 0.7, 0.5, 0.7, { tint: DARK }); k.box("wood", 0, 3.06, 0, 1.15, 1.15, 1.15, { tint: OAK, bevel: 0.04 }); k.box("wood", 0, 4.21, 0, 1.35, 0.14, 1.35, { tint: DARK, bevel: 0.03 }); k.cyl("enamel", 0, 4.35, 0, 0.5, 0.06, 0.5, 4, { solid: false, yaw: 0.785, tint: BRASS });
  (["x+", "z+", "x-", "z-"] as const).forEach((side, i) => { const f: Face = { k, side, at: side[1] === "+" ? 0.575 : -0.575 }, X = side[0] === "x", o = side[1] === "+" ? 1 : -1; seen(k, (g) => { const b = boardOn(g, f, 0, 3.635); faces.push(f); for (const e of [-1, 1]) { lug(b, "wood", e * 0.53, 0, 0.09, 1.12, 0, 0.03, DARK, 0.008); lug(b, "wood", 0, e * 0.53, 0.97, 0.09, 0, 0.026, DARK, 0.008); } }); felt(k, (k) => { k.cyl("limewash", X ? o * 0.57 : 0, 3.635, X ? 0 : o * 0.57, 0.48, 0.48, 0.03, 24, { solid: false, ...(X ? { roll: -o * Math.PI / 2 } : { pitch: o * Math.PI / 2 }), tint: 0xfffaf0 });
    for (const [len, t] of [[0.3, i * 1.7 + 0.6], [0.42, i * 2.9 + 2]] as const) { const u = Math.sin(t) * len, v = Math.cos(t) * len, g = X ? -o : o, at = (q: number): V3 => (X ? [f.at + o * 0.045, 3.635 + v * q, g * u * q] : [g * u * q, 3.635 + v * q, f.at + o * 0.045]); beam(k, paint("rubber", 0x222222), at(-0.15), at(1), 0.03); } }); });
  seen(k, (g) => machine(g, 6, faces.flatMap((f, i) => { const b = boardOn(g, f, 0, 3.635); return ([["face", 0], ["hour", 1], ["minute", 12]] as const).map(([part, by]) => turns(b.c, [-b.n[0], -b.n[1], -b.n[2]], by, () => dial(b, 0.44, [4.62, 9.13, 7.4, 1.86][i]!, part))); }), { cue: "clock_race" }));
}
/** The front of the desk: boards bent round, five raised panels, a black foot, and the inside where the librarian sits. */
function counter(g: Kit, a: number, b: number) {
  const f = Math.cos(5.625 * RAD), out = 3.8 * f - 0.003, A = a * RAD, B = b * RAD; staves(g, out, 1, 0.12, 1.04, A, B, OAK, { wide: 0.32 }); staves(g, 3.153, -1, 0.12, 1.04, A, B, OAK, { wide: 0.32 }); staves(g, 3.84, 1, 0.12, 0.29, A, B, DARK, { along: true }); arcTop(g, "wood", 3.76, 3.84, 0.29, A, B, DARK); staves(g, 3.815, 1, 0.95, 1.04, A, B, DARK, { along: true });
  for (let i = 0; i < 5; i++) { const m = mix(A, B, (i + 0.5) / 5); lug(boardAt(g, [Math.cos(m) * (out - 0.02), 0.62, Math.sin(m) * (out - 0.02)], Math.PI / 2 - m), "wood", 0, 0, 0.6, 0.5, 0, 0.045, 0xf4cc9c, 0.018); }
  for (const [m, e] of [[A, -1], [B, 1]] as const) { const c = Math.cos(m), s = Math.sin(m); lug({ g, c: [c * 3.475, 0.58, s * 3.475], r: [-e * c, 0, -e * s], u: [0, 1, 0], n: [-s * e, 0, c * e] }, "wood", 0, 0, 0.68, 0.92, -0.01, 0.006, OAK); }
}
/** Green-shaded lamp for reading by. The light was worked out from a plain one. */
export function lampAt(k: Kit, x: number, y: number, z: number, power = 7, yaw = 0) { swap(k, (k) => { k.cyl("enamel", x, y, z, 0.1, 0.07, 0.03, 12, { solid: false, tint: BRASS }); k.cyl("enamel", x, y + 0.03, z, 0.012, 0.012, 0.36, 6, { solid: false, tint: BRASS }); k.cyl("paint", x, y + 0.34, z, 0.17, 0.09, 0.11, 14, { solid: false, tint: 0x2f8f60 }); k.cyl("lampWarm", x, y + 0.33, z, 0.13, 0.13, 0.015, 12, { solid: false }); }, (g) => banker(g, [x, y, z], yaw)); if (power) k.lamp([x, y + 1.5, z], 0xffd8a0, power, 6); }
/** Desks like the spokes of a wheel: readers either side of a screen that hides a crouching body. */
export function spokes(k: Kit) {
  for (let i = 0; i < 8; i++) place(k, { yaw: -(i * 45 + 22.5) * RAD }, () => {
    const a = 5.9, b = 8.5; felt(k, (k) => { k.slab("wood", a, b, 0, 0.78, -0.66, 0.66, { bevel: 0 }); k.slab("wood", a, b, 0.78, 1.2, -0.07, 0.07, { bevel: 0 }); });
    for (const e of [-1, 1]) { k.slab("wood", a, b, 0.72, 0.78, e * 0.06, e * 0.7, { solid: false, tint: 0xe8b484, bevel: 0.01 }); k.slab("carpet", a + 0.12, b - 0.12, 0.775, 0.786, e * 0.16, e * 0.62, { solid: false, bevel: 0, tint: 0x3f6a54 }); for (const x of [a + 0.08, b - 0.08]) k.slab("wood", x - 0.05, x + 0.05, 0, 0.72, e * 0.1, e * 0.64, { solid: false, tint: DARK, bevel: 0 });
      for (const x of [a + 0.65, b - 0.65]) { lampAt(k, x, 0.78, e * 0.2, 0); swap(k, (k) => k.slab("cloth", x - 0.42, x - 0.12, 0.786, 0.81, e * 0.3, e * 0.52, { solid: false, bevel: 0, tint: 0xf4ead4 }), (g) => reading(g, [x - 0.02, 0.787, e * 0.44], e > 0 ? 0 : Math.PI)); chair(k, x, 0, e * 1.02, e > 0 ? Math.PI : 0); } }
    k.slab("wood", a, b, 0, 1.16, -0.035, 0.035, { solid: false, tint: OAK, bevel: 0 }); k.slab("wood", a - 0.03, b + 0.03, 1.16, 1.21, -0.07, 0.07, { solid: false, tint: DARK, bevel: 0.01 }); k.lamp([(a + b) / 2, 2.4, 0], 0xffd8a0, 9, 6);
  });
}
/** Bentwood chair. Nobody catches on it. */
export function chair(k: Kit, x: number, y: number, z: number, yaw = 0, tint = 0xd89c70) { seen(k, (g) => { const l = luck([x, y, z], 6), t = yaw + l(-0.38, 0.38), out = l.one(4) ? l(0.12, 0.3) : l(-0.12, 0.06); bentwood(g, [x - Math.sin(t) * out, y, z - Math.cos(t) * out], t); }); felt(k, (k) => place(k, { x, y, z, yaw }, () => { const b = (px: number, py: number, pz: number, w: number, h: number, d: number, t = tint) => k.box("wood", px, py, pz, w, h, d, { solid: false, bevel: 0, tint: t }); b(0, 0.43, 0, 0.42, 0.05, 0.42); k.box("cloth", 0, 0.48, 0, 0.36, 0.03, 0.36, { solid: false, bevel: 0, tint: 0x8c3038 }); for (const e of [-1, 1]) { b(e * 0.18, 0, 0.17, 0.04, 0.43, 0.04); b(e * 0.18, 0, -0.18, 0.04, 0.95, 0.04); } for (const h of [0.6, 0.76, 0.9]) b(0, h, -0.18, 0.36, 0.05, 0.03); })); }
