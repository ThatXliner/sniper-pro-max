/** What the people of this town made by hand: jars, rugs, tiles, doors, washing and tea. All of it is only looked at. Whatever feet, bullets and the baked light know of a place is drawn where it always was, and these go in its stead. */
import type { Kit } from "../../kit";
import type { SurfaceId } from "../../surfaces";
import { surfaceOf } from "../../surfaces";
import { rod, shade } from "../../steelwork";
import { on, spot, step, type Face, type Rect } from "../../parts/forms";
import { weather, type OneWall, type Weather } from "../../parts/wear";
import { seen, blend, lathe, luck, lump, near, pare, sizes, squeeze, turned, uneven, type Luck } from "../../parts/hand";
import { add, cross, dot, hash, limb, noise, rgb, skin, sub, type V2, type V3 } from "../../parts/mesh";
import { bird, priceCard } from "../../parts/odds";

const TAU = Math.PI * 2, bare = { solid: false, bevel: 0 } as const, by = (c: V3, f: number): V3 => [c[0] * f, c[1] * f, c[2] * f];
/** A flat piece that faces `n`, whichever way round its corners were given. */
export function piece(g: Kit, s: SurfaceId, pts: V3[], n: V3, uv: V2[], tint: number) { if (dot(cross(sub(pts[1]!, pts[0]!), sub(pts[2]!, pts[0]!)), n) < 0) { pts = [...pts].reverse(); uv = [...uv].reverse(); } g.poly(s, pts, n, uv, tint, false, false); }
/** Somewhere flat to lay a pattern out: across, up, and how far off it. */
export interface Flat { put: (u: number, v: number, h: number) => V3; n: V3 }
export const onWall = (f: Face, u: number, y: number): Flat => { const [x, z] = step(f.side); return { put: (a, b, h) => spot(f, u + a, y + b, h), n: [x, 0, z] }; };
export const onFloor = (x: number, y: number, z: number, yaw = 0): Flat => { const c = Math.cos(yaw), s = Math.sin(yaw); return { put: (a, b, h) => [x + c * a + s * b, y + h, z - s * a + c * b], n: [0, 1, 0] }; };
const lay = (g: Kit, s: SurfaceId, f: Flat, pts: readonly V2[], h: number, tint: number) => piece(g, s, pts.map(([u, v]) => f.put(u, v, h)), f.n, pts.map((p): V2 => [p[0], p[1]]), tint);
const slab = (w: number, l: number, u = 0, v = 0): V2[] => [[u - w / 2, v - l / 2], [u + w / 2, v - l / 2], [u + w / 2, v + l / 2], [u - w / 2, v + l / 2]];
const gem = (w: number, l: number, u = 0, v = 0): V2[] => [[u, v - l / 2], [u + w / 2, v], [u, v + l / 2], [u - w / 2, v]];

// ---------------------------------------------------------------- leaving out what can't be seen

/** Builds, then takes away the triangles `gone` says yes to. The bake keeps them. */
export function without(k: Kit, make: () => void, gone: (a: V3, b: V3, c: V3) => boolean) {
  const was = sizes(k); make();
  for (const [s, b] of k.batches) {
    const [v0, i0] = was.get(s) ?? [0, 0], { idx, pos } = b; if (idx.length === i0 || surfaceOf(s).doubleSide) continue; let w = i0; const at = (i: number): V3 => { const q = idx[i]! * 3; return [pos[q]!, pos[q + 1]!, pos[q + 2]!]; };
    for (let i = i0; i < idx.length; i += 3) { if (gone(at(i), at(i + 1), at(i + 2))) continue; if (w !== i) for (let j = 0; j < 3; j++) idx[w + j] = idx[i + j]!; w += 3; }
    if (w === idx.length) continue; idx.length = w; squeeze(b, v0, i0);
  }
}
/** Nobody can get to the side of it that shows, not even with the free camera: the whole of the map lies behind it. */
export const turnedAway = ([ax, ay, az]: V3, [bx, by, bz]: V3, [cx, cy, cz]: V3) => {
  const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az, x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
  return x * ((x > 0 ? 47 : -47.5) - ax) + y * ((y > 0 ? 60 : -8) - ay) + z * ((z > 0 ? 79.5 : -79.5) - az) <= 0;
};
/** Takes out everything that's under the ground and every underside that lies on it, away from the `holes` in it. Not from `limewash`: the signs are written in it, and the tests find each word by its place in the list. */
export function underfoot(k: Kit, holes: readonly Rect[]) {
  for (const [s, b] of k.batches) {
    if (s === "limewash") continue; const { idx, pos } = b, n = idx.length; let w = 0;
    for (let i = 0; i < n; i += 3) {
      const p = idx[i]! * 3, q = idx[i + 1]! * 3, r = idx[i + 2]! * 3; let gone = false;
      if (pos[p + 1]! <= 0.031 && pos[q + 1]! <= 0.031 && pos[r + 1]! <= 0.031) {
        const x = pos[p]!, z = pos[p + 2]!, up = (pos[q + 2]! - z) * (pos[r]! - x) - (pos[q]! - x) * (pos[r + 2]! - z);
        gone = (up < -1e-6 || (up < 1e-6 && pos[p + 1]! <= 0.005 && pos[q + 1]! <= 0.005 && pos[r + 1]! <= 0.005)) && !holes.some(([x0, x1, z0, z1]) => x > x0 - 1 && x < x1 + 1 && z > z0 - 1 && z < z1 + 1);
      }
      if (gone) continue; if (w !== i) { idx[w] = idx[i]!; idx[w + 1] = idx[i + 1]!; idx[w + 2] = idx[i + 2]!; } w += 3;
    }
    if (w < n) { idx.length = w; squeeze(b, 0, 0); }
  }
}
/** Everything that lies wholly inside one of these boxes, given as x, y and z from and to. */
export const inside = (...boxes: [number, number, number, number, number, number][]) => (...t: [V3, V3, V3]) => boxes.some(([x0, x1, y0, y1, z0, z1]) => t.every((p) => p[0] >= x0 && p[0] <= x1 && p[1] >= y0 && p[1] <= y1 && p[2] >= z0 && p[2] <= z1));

// ---------------------------------------------------------------- clay

/** Outlines of water jars, as shares of their width and height: a full one, a tall one and a squat one. */
const JARS: readonly V2[][] = [
  [[0.44, 0], [0.86, 0.26], [1, 0.52], [0.8, 0.74], [0.4, 0.86], [0.38, 0.93], [0.52, 1], [0.34, 0.97], [0.3, 0.8]],
  [[0.38, 0], [0.72, 0.28], [0.9, 0.6], [0.72, 0.78], [0.36, 0.88], [0.36, 0.94], [0.48, 1], [0.32, 0.97], [0.28, 0.82]],
  [[0.52, 0], [0.96, 0.24], [1.08, 0.48], [0.9, 0.72], [0.56, 0.84], [0.52, 0.92], [0.66, 1], [0.48, 0.97], [0.44, 0.8]],
];
const CLAYS = [0xc88a5e, 0xb8744a, 0xd8a878, 0xa86440, 0xc49a74] as const;
/** A water jar as it comes off the wheel: two handles or none, a band of slip, a lid or a rag tied on, and dark where the water sweats through. 110 to 190 triangles. */
export function jar(g: Kit, at: V3, r: number, h: number) {
  const l = luck(at, 51), line = l.pick(JARS).map(([q, y]): V2 => [q * r, y * h]), base = rgb(near(l, l.pick(CLAYS), 0.1)), slip = l.one(3) ? l.pick([0xe8dcc0, 0x3a2a24, 0x7a3a28]) : 0, band = l.pick([2, 3]), damp = l(0, 0.45), s = l(0, 90), yaw = l(0, TAU), top = line.length - 1, lid = l();
  lathe(g, "clay", at, line, { seg: 11, yaw, dent: uneven(l, 0.018), tint: (u, j) => { if (j === top) return [0.03, 0.02, 0.015]; const f = (1 - damp * Math.max(0, 1 - line[j]![1] / h / 0.6) * (0.5 + noise(u * 5 + s, j))) * (0.93 + 0.14 * noise(u * 9 + s, j * 2.3)); return by(slip && j === band ? rgb(slip) : base, f); } });
  if (lid < 0.3) lathe(g, "wood", add(at, [0, h, 0]), [[line[6]![0] * 1.04, -0.012], [line[6]![0] * 1.04, 0.016], [0.03, 0.02], [0.034, 0.05], [0, 0.055]], { seg: 8, yaw, tint: 0xc09468 });
  else if (lid < 0.45) { const c = l.pick([0xe8dcc4, 0xb85a3a, 0x4a86a0]), q = line[6]![0]; lathe(g, "cloth", add(at, [0, h, 0]), [[q * 1.5, -h * 0.13], [q * 1.12, -0.04], [q * 1.06, 0.012], [0, 0.03]], { seg: 9, yaw, dent: uneven(l, 0.09), tint: c }); }
  if (!l.one(3)) { const f = turned(at, yaw).put; for (const e of [-1, 1]) limb(g, "clay", [[line[4]![0] * 0.96, 0.885], [r * 0.82, 0.9], [r * 0.98, 0.8], [line[3]![0] * 0.97, 0.7]].map(([x, y]) => f([e * x!, y! * h, 0])), () => 0.021, 4, { solid: false, soup: false, crease: -0.5, tint: () => by(base, 0.96) }); }
}
/** Something round that holds water, with its wall, its rim and its floor. `line` goes up the outside, over and down the inside. */
export function basin(g: Kit, s: SurfaceId, at: V3, line: readonly V2[], seg: number, tint: number, turn = 0) { skin(g, s, Array.from({ length: seg }, (_, i) => { const a = turn - (i / seg) * TAU; return line.map(([r, y]): V3 => [at[0] + Math.cos(a) * r, at[1] + y, at[2] + Math.sin(a) * r]); }), { closed: true, solid: false, soup: false, tint, crease: 0.6 }); }
/** A flat round, a triangle for each side. */
export function round(g: Kit, s: SurfaceId, at: V3, r: number, seg: number, tint: number, turn = 0) { const p = Array.from({ length: seg }, (_, i): V3 => { const a = turn - (i / seg) * TAU; return [at[0] + Math.cos(a) * r, at[1], at[2] + Math.sin(a) * r]; }); piece(g, s, p, [0, 1, 0], p.map((q): V2 => [q[0], q[2]]), tint); }

// ---------------------------------------------------------------- tiles

const GLAZES = [0x2a6f9e, 0x46a3ae, 0x2f7fa8, 0x5fb4b4] as const;
/** A band of glazed tile, cut by hand and set in cream: lozenges in two blues with a small dark one wherever four of them meet. No two came out of the kiln the same colour, and here and there one has dropped off. */
export function glazedBand(f: Face, a: number, b: number, y: number, rows: number, cell: number) {
  const g = f.k, n = Math.max(1, Math.round((b - a) / cell)), w = (b - a) / n, high = rows * cell, F = onWall(f, a, y), s = f.at * 3.7 + a, [nx, nz] = step(f.side);
  pare(g, () => { on(f, "limewash", (a + b) / 2, y - 0.05, 0.012, b - a + 0.1, high + 0.1, 0.03, { tint: 0xf0e4cc, bevel: 0 }); for (const q of [y - 0.075, y + high + 0.015]) on(f, "paint", (a + b) / 2, q, 0.024, b - a + 0.14, 0.06, 0.05, { tint: 0x24587c, bevel: 0 }); }, (x, _y, z) => x * nx + z * nz < -0.96);
  for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) {
    const u = w * (i + 0.5), v = cell * (j + 0.5), h = hash(i + s, j * 7 + y); if (h > 0.03) lay(g, "paint", F, gem(w * 0.92, cell * 0.92, u, v), 0.031, shade(GLAZES[((i + j) % 2) + (h > 0.86 ? 2 : 0)]!, 0.86 + ((h * 37) % 1) * 0.28));
    if (i && j) lay(g, "paint", F, slab(w * 0.2, cell * 0.2, w * i, cell * j), 0.031, h > 0.5 ? 0x1f3f60 : 0xc89a48);
  }
}

// ---------------------------------------------------------------- rugs

/** What the weavers here had: the field, its border, the big shape and the small ones. */
export const WOVEN = { red: [0x9a3426, 0x2c2430, 0xe0b878, 0x3a6a80], blue: [0x27566e, 0xd8c49a, 0xa8432e, 0xe4d4a8], sand: [0xd0ac74, 0x8a3828, 0x3a6276, 0x6a2c22] } as const;
export type Weave = keyof typeof WOVEN;
/** A flat-woven rug, `w` by `l`: a border of teeth, stepped lozenges down the middle, fringe at both ends. About 90 triangles. */
export function kilim(g: Kit, f: Flat, w: number, l: number, weave: Weave) {
  const [field, edge, big, small] = WOVEN[weave], m = Math.max(1, Math.round(l / (w * 0.72))), d = (l - 0.44) / m, teeth = Math.max(4, Math.round(l / 0.24)), t = (l - 0.2) / teeth, W = w / 2;
  lay(g, "carpet", f, slab(w, l), 0.012, edge); lay(g, "carpet", f, slab(w - 0.2, l - 0.2), 0.016, field);
  for (let i = 0; i < teeth; i++) for (const e of [-1, 1]) { const v = -l / 2 + 0.1 + t * i; lay(g, "carpet", f, [[e * (W - 0.1), v], [e * (W - 0.1), v + t], [e * (W - 0.19), v + t / 2]], 0.02, i % 2 ? big : small); }
  for (let i = 0; i < m; i++) { const v = -l / 2 + 0.22 + d * (i + 0.5), q = w * 0.62; lay(g, "carpet", f, gem(q, d * 0.94, 0, v), 0.02, i % 2 ? small : big); lay(g, "carpet", f, gem(q * 0.7, d * 0.66, 0, v), 0.024, edge); lay(g, "carpet", f, gem(q * 0.36, d * 0.34, 0, v), 0.028, i % 2 ? big : small); if (i) for (const e of [-1, 1]) lay(g, "carpet", f, gem(w * 0.15, d * 0.26, e * w * 0.27, v - d / 2), 0.02, big); }
  const threads = Math.round(w / 0.09); for (const e of [-1, 1]) for (let i = 0; i < threads; i++) { const u = -W + (w * (i + 0.5)) / threads, q = 0.05 + hash(i, e + l) * 0.05; lay(g, "carpet", f, [[u - 0.03, (e * l) / 2], [u + 0.03, (e * l) / 2], [u + (hash(i, l) - 0.5) * 0.05, e * (l / 2 + q)]], 0.012, 0xe4d8bc); }
}
/** A round one, with a star in it. 60 triangles. */
export function roundRug(g: Kit, at: V3, r: number, weave: Weave) {
  const [field, edge, big, small] = WOVEN[weave], [x, y, z] = at, f = onFloor(x, y, z, 0.2), P = (q: number, a: number): V2 => [Math.cos(a) * q, Math.sin(a) * q], n = 12;
  round(g, "carpet", [x, y + 0.012, z], r, 20, edge); round(g, "carpet", [x, y + 0.016, z], r - 0.13, 20, field);
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU, h = TAU / n / 2; lay(g, "carpet", f, [P(r * 0.42, a - h), P(r * 0.82, a), P(r * 0.42, a + h)], 0.02, i % 2 ? big : small); }
  round(g, "carpet", [x, y + 0.02, z], r * 0.4, 12, edge, 0.2); round(g, "carpet", [x, y + 0.024, z], r * 0.24, 8, big);
}

// ---------------------------------------------------------------- the big doors

/** What a big door looks like from one side: boards that run up it, iron straps, and nails hammered in where the carpenter felt like it, as doors here have them. `put` takes the way along, up and out. */
export function studded(g: Kit, put: (u: number, y: number, o: number) => V3, n: V3, wide: number, high: number, tint: number, l: Luck) {
  const boards = Math.round(wide / 0.34), w = wide / boards, iron = 0x2c3238, brass = 0xb08a48, T = surfaceOf("siding").tile;
  for (let i = 0; i < boards; i++) { const u = w * i, c = near(l, tint, 0.07), at = l(0, 2), low = 0.45, face = (y0: number, y1: number, q: number) => piece(g, "siding", ([[u + 0.006, y0], [u + w - 0.006, y0], [u + w - 0.006, y1], [u + 0.006, y1]] as V2[]).map(([a, y]) => put(a, y, 0.077)), n, ([[y0, 0], [y0, w], [y1, w], [y1, 0]] as V2[]).map(([a, b]): V2 => [a + at, b * 0.46 + (Math.round(at * 7) % 14) * (T / 15) + 0.012]), shade(c, q)); face(0, low, 0.68); face(low, high, 1); }
  const plate = (u0: number, u1: number, y0: number, y1: number, o: number, c: number, tip = 0) => piece(g, "enamel", ([[u0, y0], [u1, y0], ...(tip ? [[u1 + tip, (y0 + y1) / 2]] : []), [u1, y1], [u0, y1]] as V2[]).map(([a, y]) => put(a, y, o)), n, ([[u0, y0], [u1, y0], ...(tip ? [[u1 + tip, y0]] : []), [u1, y1], [u0, y1]] as V2[]), c);
  const nail = (u: number, y: number, r: number, c: number) => { const top = put(u, y, 0.09 + r * 0.7), ring = Array.from({ length: 5 }, (_, i) => { const a = (i / 5) * TAU; return put(u + Math.cos(a) * r, y + Math.sin(a) * r, 0.082); }), col = rgb(c); skin(g, "enamel", ring.map((p) => [p, top]), { closed: true, solid: false, soup: false, crease: -0.5, tint: () => col, flip: dot(cross(sub(ring[1]!, ring[0]!), sub(top, ring[0]!)), n) < 0 }); };
  for (const q of [0.35, high * 0.36, high * 0.68, high - 0.4]) { plate(0.02, wide - 0.22, q, q + 0.18, 0.082, shade(iron, 0.7), 0.16); plate(0.02, wide - 0.24, q + 0.015, q + 0.165, 0.092, iron, 0.15); for (let i = 0; i < boards; i++) nail(w * (i + 0.5), q + 0.09, 0.05, brass); }
  // rings and arches of nails between the straps
  const c = wide / 2, dots = (q: number, r: number, m: number, a0 = 0, a1 = TAU) => { for (let i = 0; i < m; i++) { const a = a0 + ((a1 - a0) * i) / m; nail(c + Math.cos(a) * r, q + Math.sin(a) * r, 0.026, iron); } }, a = (0.35 + 0.18 + high * 0.36) / 2, b = (high * 0.52) + 0.09, d = (high * 0.84); dots(a, 0.3, 12); dots(b, 0.42, 16); dots(b, 0.24, 8); dots(d, 0.34, 12); nail(c, b, 0.06, brass); nail(c, a, 0.05, brass); nail(c, d, 0.05, brass);
  // a ring to pull on, and the lock under it, rubbed bright by hands
  const u = wide - 0.3, y = Math.min(1.3, high * 0.36 - 0.14); nail(u, y, 0.085, brass); const ring = Array.from({ length: 11 }, (_, i) => { const t = (i / 10) * TAU + Math.PI / 2; return put(u + Math.cos(t) * 0.1, y - 0.1 + Math.sin(t) * 0.1, 0.125); }); limb(g, "enamel", ring, () => 0.013, 4, { solid: false, soup: false, crease: -0.5, tint: 0xd8b060 }); plate(u - 0.05, u + 0.05, y - 0.44, y - 0.24, 0.084, brass); plate(u - 0.012, u + 0.012, y - 0.39, y - 0.32, 0.088, 0x18181a);
}

// ---------------------------------------------------------------- cloth

/** The bit of the cloth scan between two seams, so a shirt isn't sewn together down its front. */
const weaveAt = (u: number, v: number): V2 => [0.31 + u * 0.3, v * 0.32];
/** One thing on a washing line: hung over it and swinging a little. `q` takes the way along the line and down from it. 20 to 40 triangles. */
export function hung(g: Kit, q: (u: number, y: number, o: number) => V3, tint: number, l: Luck) {
  const kind = l(), swing = l(-0.1, 0.1), sheet = (rows: readonly (readonly [y: number, half: number])[], cols: number, c: number, mid = 0, dye?: readonly V3[]) => { const s = l(0, 9), w = rgb(near(l, c, 0.05)), top = Math.max(...rows.map((r) => r[1])); skin(g, "cloth", Array.from({ length: cols + 1 }, (_, i) => [...rows].reverse().map(([y, half]) => { const t = (i / cols) * 2 - 1; return q(mid + t * half, y, swing * y + Math.sin(t * 5 + s) * 0.035 * Math.min(1, y * 2.5)); })), { solid: false, soup: false, crease: -1, tint: (i, j) => by(dye?.[rows.length - 1 - j] ?? w, 0.9 + 0.1 * Math.abs(Math.sin(i * 1.7 + s)) + j * 0.02), uv: (i, j) => weaveAt((i / cols) * top * 2, rows[rows.length - 1 - j]![0]) }); };
  if (kind < 0.42) { // a long shirt with its arms down
    const long = l(0.85, 1.15); sheet([[-0.01, 0.15], [0.05, 0.27], [0.4, 0.23], [long, 0.34]], 4, tint); for (const e of [-1, 1]) sheet([[0.04, 0.02], [0.12, 0.08], [0.5, 0.075]], 2, tint, e * 0.31); lump(g, "cloth", q(0, 0.035, 0), [0.045, 0.03, 0.045], rgb(shade(tint, 0.45)) && (() => rgb(shade(tint, 0.45))), { seg: 5, rows: 1 });
  } else if (kind < 0.62) { const long = l(0.8, 0.95); sheet([[-0.01, 0.2], [0.22, 0.22]], 3, tint); for (const e of [-1, 1]) sheet([[0.2, 0.1], [long, 0.075]], 2, tint, e * 0.115); } // trousers
  else { const long = l(0.55, 1.1), half = l(0.26, 0.36); const c = rgb(near(l, tint, 0.05)), d = rgb(blend(tint, 0x7a3a2a, 0.55)), t = long - 0.12; sheet([[-0.01, half], [t - 0.053, half], [t - 0.05, half], [t, half], [t + 0.003, half], [long, half * 0.98]], 4, tint, 0, [c, c, d, d, c, c]); } // a towel with a stripe
  for (const e of [-0.17, 0.17]) { const p = q(e, -0.035, 0); g.box("woodLight", p[0], p[1] - 0.03, p[2], 0.016, 0.085, 0.024, { ...bare, tint: 0xf0dcb8 }); }
}
/** A cushion to sit on. 40 triangles. */
export function cushion(g: Kit, at: V3, yaw: number, tint: number) { const l = luck(at, 61), c = rgb(near(l, tint, 0.08)), edge = by(c, 0.6), f = turned(at, yaw, l(-0.06, 0.06), l(-0.06, 0.06)).put, ring = (r: number, y: number) => Array.from({ length: 8 }, (_, i): V3 => { const a = -(i / 8) * TAU + Math.PI / 8, q = i % 2 ? 0 : 0, k = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); return f([Math.cos(a) * r * (k * 0.86 + q), y, Math.sin(a) * r * k * 0.86]); }), R = [ring(0.2, 0), ring(0.27, 0.07), ring(0.18, 0.135)], top = f([0, 0.145, 0]); skin(g, "cloth", Array.from({ length: 8 }, (_, i) => [...R.map((r) => r[i]!), top]), { closed: true, solid: false, soup: false, crease: -0.3, tint: (_i, j) => (j === 1 ? edge : c), uv: (i, j) => weaveAt(i / 8, j * 0.2) }); }

// ---------------------------------------------------------------- tea and trade

/** Tea for however many: a brass tray, a pot with a spout, and small glasses, some still full. 160 triangles and up. */
export function tea(g: Kit, at: V3, r = 0.3, glasses = 4) {
  const l = luck(at, 62), brass = 0xc89a48, yaw = l(0, TAU); lathe(g, "paint", at, [[r * 0.86, 0], [r, 0.028], [r * 0.95, 0.024], [r * 0.86, 0.01], [0, 0.01]], { seg: 14, tint: (_, j) => by(rgb(brass), j > 2 ? 0.8 : 1.1) });
  const P = add(at, [Math.cos(yaw) * r * 0.25, 0.012, Math.sin(yaw) * r * 0.25]), f = turned(P, yaw).put, tin = 0xb8bcc0; lathe(g, "paint", P, [[0.05, 0], [0.078, 0.05], [0.066, 0.105], [0.036, 0.13], [0.04, 0.142], [0.014, 0.168], [0.016, 0.186], [0, 0.192]], { seg: 9, tint: tin }); limb(g, "paint", [f([0.066, 0.05, 0]), f([0.108, 0.082, 0]), f([0.132, 0.14, 0])], (t) => 0.014 - t * 0.007, 4, { solid: false, soup: false, crease: -0.5, tint: tin }); limb(g, "paint", [f([-0.05, 0.12, 0]), f([-0.115, 0.115, 0]), f([-0.115, 0.05, 0]), f([-0.07, 0.035, 0])], () => 0.008, 4, { solid: false, soup: false, crease: -0.5, tint: 0x2a2624 });
  for (let i = 0; i < glasses; i++) { const a = yaw + 1.1 + (i / glasses) * 4.4, q = r * l(0.58, 0.7), p = add(at, [Math.cos(a) * q, 0.012, Math.sin(a) * q]), full = l.one(2), c = rgb(l.pick([0x8ac0a8, 0xc89040, 0x9ab0c8])); lathe(g, "paint", p, [[0.02, 0], [0.026, 0.062], [0.023, 0.062], [0, full ? 0.05 : 0.01]], { seg: 6, tint: (_, j) => (j === 3 ? (full ? [0.22, 0.07, 0.01] : by(c, 0.3)) : c) }); }
}
/** A clay fire bowl on feet with coals in it. 90 triangles. */
export function brazier(g: Kit, at: V3) { const l = luck(at, 63); lathe(g, "clay", at, [[0.13, 0], [0.1, 0.1], [0.22, 0.24], [0.24, 0.29], [0.2, 0.28], [0.17, 0.22]], { seg: 10, tint: (_, j) => by(rgb(0xa8623e), j > 3 ? 0.3 : 1) }); lump(g, "rubber", add(at, [0, 0.21, 0]), [0.18, 0.06, 0.18], (u, j) => (hash(Math.round(u * 8), j) > 0.6 ? [0.5, 0.42, 0.38] : [0.12, 0.1, 0.1]), { seg: 8, rows: 2, dent: uneven(l, 0.2) }); }
/** An open sack with its neck rolled down and spice heaped in it, a scoop stuck in some and a price on others. 110 triangles. */
export function spice(g: Kit, at: V3, tint: number, r = 0.24, card = 0) {
  const l = luck(at, 64), jute = rgb(near(l, 0xc8ac7c, 0.08)); lathe(g, "cloth", at, [[r * 0.8, 0], [r * 0.98, r * 0.4], [r * 0.93, r * 0.86], [r * 1.1, r * 0.94], [r * 1.06, r * 1.12], [r * 0.86, r * 1.06]], { seg: 11, dent: uneven(l, 0.045), tint: (_, j) => by(jute, [0.6, 0.86, 0.8, 1, 1.05, 0.6][j]!) });
  const c = rgb(tint), lean = l(0, TAU), high = r * l(0.4, 0.62); lathe(g, "gravel", add(at, [0, r * 0.98, 0]), [[r * 0.9, 0], [r * 0.52, high * 0.55], [r * 0.2, high * 0.93], [0, high]], { seg: 11, yaw: lean, dent: uneven(l, 0.06), tint: (u, j) => by(c, 0.82 + j * 0.06 + 0.12 * hash(Math.round(u * 11), j)) });
  if (l.one(2)) { const f = turned(add(at, [0, r * 0.98 + high * 0.6, 0]), lean).put; limb(g, "woodLight", [f([r * 0.3, 0, 0]), f([r * 0.62, r * 0.55, 0])], () => 0.013, 4, { solid: false, soup: false, crease: -0.5, tint: 0xd8b080 }); lump(g, "woodLight", f([r * 0.25, -0.01, 0]), [0.045, 0.03, 0.06], () => rgb(0xc89c68), { seg: 6, rows: 2 }); }
  else if (card) priceCard(g, add(at, [0, r * 0.95, 0]), card, l, 0.17);
}
/** Tyres thrown on a heap, lying down. 130 triangles each. */
export function tyres(g: Kit, at: V3, n: number) { const l = luck(at, 65); for (let i = 0, y = 0; i < n; i++) { const r = l(0.3, 0.335), h = l(0.17, 0.2), p = add(at, [i ? l(-0.06, 0.06) : 0, y, i ? l(-0.06, 0.06) : 0]), dust = l(0, 0.5), c = rgb(blend(0x26262a, 0x8a7458, dust)); lathe(g, "tyre", p, [[r * 0.56, h * 0.16], [r * 0.7, 0.004], [r * 0.95, h * 0.12], [r, h * 0.3], [r, h * 0.7], [r * 0.95, h * 0.88], [r * 0.7, h], [r * 0.56, h * 0.84]], { seg: 14, yaw: l(0, TAU), tint: (_, j) => by(c, j === 3 || j === 4 ? 0.75 : 1) }); y += h * 0.985; } }

// ---------------------------------------------------------------- wood and mud

/** The end of a roof pole: a trunk with its bark off, sawn through and split by the sun. 16 triangles. */
export function logEnd(g: Kit, f: Face, u: number, y: number, r: number, out: number) {
  const n = 6, l = luck(spot(f, u, y, 0), 66), P = (o: number, q: number) => Array.from({ length: n }, (_, i): V3 => { const a = (i / n) * TAU + 0.3; return spot(f, u + Math.cos(a) * r * q, y + Math.sin(a) * r * q, o); }), a = P(-0.02, 1.04), b = P(out, 0.94), [x, z] = step(f.side), at = Math.floor(l(0, 8)) * 0.181 + 0.02, c = rgb(near(l, 0xb08a64, 0.12)), flip = f.side === "z+" || f.side === "x-";
  skin(g, "wood", a.map((p, i) => [p, b[i]!]), { closed: true, solid: false, soup: false, crease: -0.5, flip: !flip, tint: (_, j) => by(c, j ? 1.05 : 0.7), uv: (i, j) => [at + Math.abs(i - 3) * 0.045, j * out] }); piece(g, "wood", b, [x, 0, z], b.map((_, i): V2 => [at + 0.02 + (i % 3) * 0.02, i * 0.02]), 0xd8b890);
}
/** Where a pigeon goes in: a dark arch in a ring of whitewash, `r` out from the middle of the tower and leaning with its side. 7 triangles. */
export function pigeonhole(g: Kit, x: number, y: number, z: number, a: number, r: (h: number) => number) {
  const c = Math.cos(a), s = Math.sin(a), arch = (w: number, h0: number, h1: number, o: number, surf: SurfaceId, tint: number) => { const pts: V2[] = [[-w, h0], [w, h0], [w, h1 - w], [w * 0.62, h1 - w * 0.25], [0, h1], [-w * 0.62, h1 - w * 0.25], [-w, h1 - w]], n: V3 = [c, 0.06, s]; piece(g, surf, pts.map(([u, v]) => { const q = r(v) + o; return [x + c * q - s * u, y + v, z + s * q + c * u]; }), n, pts, tint); };
  arch(0.17, -0.05, 0.36, 0.012, "limewash", 0xf4e8d0); arch(0.1, 0.0, 0.27, 0.018, "rubber", 0x2a201a);
}
export const pigeon = (g: Kit, p: V3, yaw: number) => { const l = luck(p, 67); bird(g, p, yaw, 1.5, l.pick([0x7a808a, 0x5a606c, 0xe8e4dc, 0x8a7468]), l.pick([0x8a8496, 0xc8c0b8])); };
/** A length of masonry that came down in one piece, corners knocked off, and a few stones that didn't. */
export function fallen(g: Kit, at: V3, w: number, h: number, d: number, yaw: number) {
  const l = luck(at, 68), chunk = (p: V3, W: number, H: number, D: number, y: number, rough: number) => { const f = turned(p, y, l(-0.05, 0.05), l(-0.08, 0.08)).put, N = 8, rows = rough > 0.1 ? 3 : 2, c = rgb(near(l, 0xffe0bc, 0.08)); skin(g, "blocks", Array.from({ length: N }, (_, i) => { const a = -(i / N) * TAU + Math.PI / 8, k = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); return [...Array.from({ length: rows }, (_, j): V3 => { const m = 1 - l(0, rough) - (j === rows - 1 ? rough * 0.5 : 0); return f([Math.cos(a) * k * W * 0.5 * m, (H * j) / (rows - 1) - (j ? l(0, rough) * H : 0), Math.sin(a) * k * D * 0.5 * m]); }), f([0, H * 0.96, 0])]; }), { closed: true, solid: false, soup: false, crease: 0.75, tint: () => c }); };
  chunk(at, w, h, d, yaw, 0.16); for (let i = 0; i < 4; i++) { const a = l(0, TAU), q = Math.max(w, d) * 0.62 + l(0, 0.45), s = l(0.14, 0.26); chunk([at[0] + Math.cos(a) * q, at[1], at[2] + Math.sin(a) * q], s * 1.5, s * 0.75, s, l(0, 3), 0.09); }
}
/** Three logs burnt through and what they left. 50 triangles. */
export function embers(g: Kit, at: V3) { const l = luck(at, 69); lump(g, "gravel", at, [0.46, 0.05, 0.46], (u, j) => { const f = 0.1 + 0.25 * hash(Math.round(u * 9), j); return [f, f * 0.96, f * 0.93]; }, { seg: 9, rows: 2, dent: uneven(l, 0.12) }); for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.4, c = Math.cos(a), s = Math.sin(a); rod(g, [at[0] + c * 0.42, at[1] + 0.05, at[2] + s * 0.42], [at[0] - c * 0.05, at[1] + 0.15, at[2] - s * 0.05], 0.045, 0x3a302a, "bark", 6); } }
/** A roller shutter as a shopkeeper leaves it: a box it winds into, rails at its sides, a bar along the bottom, a hasp and a padlock. */
export function shopShutter(f: Face, u: number, y: number, w: number, h: number, tint: number, off = 0) {
  const g = f.k, l = luck(spot(f, u, y, 0), 70), [x, z] = step(f.side), dark = shade(tint, 0.6), c = near(l, tint, 0.06);
  pare(g, () => { on(f, "shutter", u, y + 0.1, off + 0.035, w, h - 0.1, 0.05, { tint: c, bevel: 0 }); on(f, "enamel", u, y, off + 0.05, w, 0.1, 0.07, { tint: dark, bevel: 0 }); for (const e of [-1, 1]) on(f, "enamel", u + e * (w / 2 + 0.03), y, 0.05 + off / 2, 0.08, h, 0.1 + off, { tint: dark, bevel: 0 }); on(f, "enamel", u, y + h - 0.02, 0.11 + off / 2, w + 0.2, 0.26, 0.22 + off, { tint: shade(tint, 0.8), bevel: 0.02 }); on(f, "enamel", u, y + 0.02, off + 0.095, 0.16, 0.05, 0.02, { tint: 0x9a948a, bevel: 0 }); on(f, "enamel", u + 0.02, y - 0.03, off + 0.12, 0.055, 0.05, 0.03, { tint: 0xc09a4a, bevel: 0 }); }, (a, _b, q) => a * x + q * z < -0.96);
}

/** Something round, turned on a wheel or a lathe, all in one colour. */
export const lathed = (g: Kit, s: SurfaceId, at: V3, line: readonly V2[], tint: number, seg = 10) => lathe(g, s, at, line, { seg, tint });
/** A round bed for a tree: a wall, a rim to sit on, and earth that has sunk a little. */
export function planter(g: Kit, s: SurfaceId, [x, y, z]: V3, r: number, h: number, tint: number) { const seg = 24; basin(g, s, [x, y, z], [[r + 0.03, 0], [r - 0.03, h - 0.1]], seg, tint); basin(g, "blocks", [x, y, z], [[r - 0.04, h - 0.11], [r + 0.05, h - 0.09], [r + 0.05, h - 0.015], [r + 0.02, h + 0.01], [r - 0.2, h + 0.01], [r - 0.22, h - 0.12]], seg, shade(tint, 0.98)); round(g, "soil", [x, y + h - 0.09, z], r - 0.2, 18, 0xffffff); }
/** Everybody sat down on a rug: cushions round the edge, tea in the middle, coals to keep it hot. */
export function teaParty(g: Kit, [x, y, z]: V3, r: number, weave: Weave, tints: readonly number[]) { roundRug(g, [x, y, z], r, weave); const l = luck([x, y, z], 71), a0 = l(0, TAU); tints.forEach((t, i) => { const a = a0 + (i / tints.length) * TAU * 0.86 + l(-0.12, 0.12), q = r * l(0.72, 0.86); cushion(g, [x + Math.cos(a) * q, y + 0.02, z + Math.sin(a) * q], -a + l(-0.4, 0.4), t); }); tea(g, [x + l(-0.12, 0.12), y + 0.028, z + l(-0.12, 0.12)], 0.3, tints.length); const a = a0 - 0.55; brazier(g, [x + Math.cos(a) * (r + 0.3), y, z + Math.sin(a) * (r + 0.3)]); }
/** A game of backgammon somebody was called away from, and their tea. */
export function spreadTable(g: Kit, [x, y, z]: V3, yaw: number) {
  const f = onFloor(x, y, z, yaw), l = luck([x, y, z], 72), at = (u: number, v: number, h: number) => f.put(u, v, h); { const p = at(-0.12, 0, 0); g.box("wood", p[0], p[1], p[2], 0.52, 0.035, 0.4, { ...bare, yaw, tint: 0x9a6038 }); }
  const F: Flat = { put: (u, v, h) => at(u - 0.12, v, h), n: f.n }; for (const e of [-1, 1]) { lay(g, "paint", F, slab(0.225, 0.35, e * 0.122), 0.037, 0xd8b888); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const u = e * 0.122 + (i - 2.5) * 0.036; lay(g, "paint", F, [[u - 0.016, s * 0.172], [u + 0.016, s * 0.172], [u, s * 0.04]], 0.039, (i + (s > 0 ? 1 : 0)) % 2 ? 0x7a2c20 : 0x2f2a28); } }
  for (let i = 0; i < 11; i++) { const e = l.one(2) ? 1 : -1, s = l.one(2) ? 1 : -1, p = F.put(e * 0.122 + (Math.floor(l(0, 6)) - 2.5) * 0.036, s * (0.155 - Math.floor(l(0, 3)) * 0.032), 0.039); lathe(g, "paint", p, [[0.015, 0], [0.015, 0.009], [0, 0.011]], { seg: 6, tint: i % 2 ? 0xf0e8d8 : 0x3a2018 }); }
  tea(g, at(0.36, 0.05, 0), 0.16, 2);
}
/** A palm in a bed with its fallen husks swept up: they'd stick out through the wall. */
export const swept = (k: Kit, x: number, z: number, make: () => void, y = 0) => without(k, make, (...t) => t.every((p) => p[1] < y + 0.5 && Math.hypot(p[0] - x, p[2] - z) > 0.32));
/** What years of sun and hands do to a wall here: dirt at its foot, runs under its sills, a crack or two and the brick coming through. */
export const AGE: Weather = { grime: 1, streaks: 0.8, cracks: 0.7, brick: 0.6, fade: 0.6, coat: 0.25, tags: 0, pipes: 0, clutter: 0, bars: 0 };
/** Ages both sides of a yard wall that stands on its own. It's drawn and nothing else. */
export function aged(k: Kit, faces: readonly Face[], o: Pick<OneWall, "from" | "to" | "y1" | "gaps" | "wall">) { seen(k, (g) => { for (const f of faces) weather({ ...f, k: g }, { ...AGE, y0: 0, ...o }); }); }
