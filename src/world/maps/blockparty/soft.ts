import { aglow, billows } from "../../parts/hand";
import { WALLED, type Kit } from "../../kit";
import { spot, type Face, type Paint, type Rect } from "../../parts/forms";
import { hash, limb, loft, mix, noise, rgb, skin, smooth, type V2, type V3 } from "../../parts/mesh";
import type { SurfaceId } from "../../surfaces";
import { shade } from "../../steelwork";

/*
 * Cloth, upholstery, glass and bent metal, and what gets left on them. Everything here goes through `later`: nobody bumps into it and it has no say in the light.
 * Nothing rolls the map's dice. A `seed` makes two of a thing differ.
 */
const TAU = Math.PI * 2, soup = false;
export const blend = (a: number, b: number, t: number) => [16, 8, 0].reduce((c, s) => c | (Math.round(mix((a >> s) & 255, (b >> s) & 255, t)) << s), 0);
/** Something turned on a lathe: radius and height, from the bottom up. */
export function lathe(k: Kit, s: SurfaceId, [x, y, z]: V3, profile: V2[], seg: number, tint: number, o: { crease?: number; wave?: (a: number, j: number) => number } = {}) {
  skin(k, s, Array.from({ length: seg }, (_, i) => profile.map(([r, h], j): V3 => { const a = (-i / seg) * TAU, q = r * (o.wave?.(a, j) ?? 1); return [x + Math.cos(a) * q, y + h, z + Math.sin(a) * q]; })), { closed: true, tint, soup, crease: o.crease ?? 0.4 });
}
export interface Cushion { w: number; d: number; h: number; tint: number; yaw?: number; seed?: number; /** how deep the last person left it */ dent?: number; /** how square it still is: 2 is a pebble, 6 a box */ square?: number; piping?: number; surf?: SurfaceId; fine?: boolean; /** folded washing, seen from across a room */ plain?: boolean }
/** Points round a square, thickest at its corners, as the angles a lathe wants. */
const corners = (seg: number): number[] => { const per = seg / 4; return Array.from({ length: seg }, (_, i) => { const side = Math.floor(i / per), t = (i % per) / per, v = -1 + 2 * (t < 0.5 ? 2 * t * t * 0.9 + t * 0.1 : 1 - (2 * (1 - t) ** 2 * 0.9 + (1 - t) * 0.1)); return -(side * Math.PI * 0.5 + Math.atan2(v, 1)); }); };
/** A cushion, a pillow or a mattress. Fat in the middle, pulled in at the corners, piped round the edge, with creases running into the dent. */
export function cushion(k: Kit, [x, y, z]: V3, c: Cushion) {
  const { w, d, h, seed = 0, dent = 0, square = 4 } = c, seg = c.plain || Math.max(w, d) < 0.5 ? 12 : c.fine ? 20 : 16, ring = corners(seg), off: V2 = [(hash(seed, 3) - 0.5) * w * 0.24, (hash(seed, 5) - 0.5) * d * 0.2], C = Math.cos(c.yaw ?? 0), S = Math.sin(c.yaw ?? 0), body = rgb(c.tint), pipe = rgb(c.piping ?? shade(c.tint, 1.35)), low = rgb(c.tint, 0.62), rows: [r: number, h: number][] = [[0.93, 0], [1, 0.62], [1.022, 0.69], [0.96, 0.76], [0.62, 1.01], [0.0005, 1.05]]; if (c.plain) rows.splice(0, 6, [0.96, 0.05], [1, 0.55], [0.86, 0.96], [0.0005, 1.02]); else if (!c.fine) rows.splice(3, 2, [0.72, 0.98]);
  skin(k, c.surf ?? "cloth", Array.from({ length: seg }, (_, i) => rows.map(([r, v], j): V3 => {
    const a = ring[i]!, ca = Math.cos(a), sa = Math.sin(a), q = r / (Math.abs(ca) ** square + Math.abs(sa) ** square) ** (1 / square), px = (ca * q * w) / 2, pz = (sa * q * d) / 2, corner = Math.abs(ca * sa) * 2, sink = dent * Math.exp(-(((px - off[0]) / (w * 0.3)) ** 2) - ((pz - off[1]) / (d * 0.3)) ** 2), fold = !c.plain && j > 2 ? (noise(px * 9 + seed * 7, pz * 9 + seed) - 0.5) * h * 0.13 + Math.sin(a * 5 + seed) * h * 0.035 * (1 - r) : 0;
    const top = v * h - (v > 0.65 ? sink + corner * h * 0.1 : 0) + fold; return [x + px * C + pz * S, y + Math.max(0.01, top), z - px * S + pz * C];
  })), { closed: true, soup, crease: 0.1, tint: (i, j) => (c.plain ? (j ? body : low) : j === 2 ? pipe : j < 1 ? low : j > 3 ? rgb(c.tint, 1.06 + hash(i, seed) * 0.05) : body) });
}
/** A cylinder of stuffing with gathered ends, along x unless turned. */
export function bolster(k: Kit, [x, y, z]: V3, long: number, r: number, tint: number, yaw = 0, sag = 0.05) {
  const C = Math.cos(yaw), S = Math.sin(yaw), n = Math.max(4, Math.round(long / 0.4)), at: [number, number][] = [[-0.5, 0.1], [-0.495, 0.7], [-0.47, 1], ...Array.from({ length: n - 1 }, (_, i): [number, number] => [-0.46 + (0.92 * (i + 1)) / n, i % 2 ? 1.03 : 0.95]), [0.47, 1], [0.495, 0.7], [0.5, 0.1]];
  loft(k, "cloth", at.map(([t, q]) => Array.from({ length: 9 }, (_, i): V3 => { const a = (i / 9) * TAU, u = t * long, v = Math.sin(a) * r * q, w = Math.cos(a) * r * q * (v < 0 ? 1.12 : 1); return [x + u * C + w * S, y + r + Math.max(v, -r * 0.72) - sag * r * Math.cos(t * 9), z - u * S + w * C]; }).reverse()), { tint, soup, ends: false });
}
/** Padded cloth with buttons pulled into it, standing up against something: `f` is the wall behind. */
export function tufted(f: Face, u: number, y: number, w: number, h: number, tint: number, deep = 0.14, base = 0) {
  const n = Math.max(3, Math.round(w / 0.4)) * 2, rows = 6, edge = (t: number) => smooth(0, 0.12, t) * smooth(1, 0.88, t), P = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: rows + 1 }, (_, j): V3 => { const a = i / n, b = j / rows, button = (i + (j % 4 === 2 ? 1 : 0)) % 2 === 0 && j % 2 === 0 && j > 0 && j < rows; return spot(f, u + (f.side === "z+" || f.side === "x-" ? 1 : -1) * (a - 0.5) * w, y + b * h, base + deep * (0.18 + 0.82 * Math.min(edge(a) + 0.2, 1) * Math.min(1, edge(b) + 0.25)) - (button ? deep * 0.5 : 0) + (hash(i, j) - 0.5) * 0.012); }));
  skin(f.k, "cloth", P, { soup, crease: 0.2, tint: (i, j) => rgb(tint, (i + (j % 4 === 2 ? 1 : 0)) % 2 === 0 && j % 2 === 0 ? 0.62 : 1.05) });
}
/** Cloth hanging round something to the floor. `path` goes round it once, with the way out at each point. Folds get deeper on the way down. */
function hang(k: Kit, path: { p: V2; n: V2; at: number }[], y: number, high: number, tint: number, o: { folds?: number; seed?: number; hem?: number; surf?: SurfaceId; lift?: number } = {}) {
  const rows = [0, 0.3, 0.68, 1], per = o.folds ?? 9, seed = o.seed ?? 0, hem = rgb(o.hem ?? shade(tint, 0.9)), wave = (at: number) => Math.sin(at * per) * 0.62 + Math.sin(at * per * 0.53 + seed) * 0.38;
  skin(k, o.surf ?? "cloth", path.map(({ p, n, at }) => rows.map((_, r): V3 => { const t = rows[rows.length - 1 - r]!, out = 0.012 + t * 0.045 + wave(at + seed) * 0.052 * t, up = r === 0 ? 0.012 + (o.lift ?? 0) * Math.max(0, wave(at * 0.4 + 2)) : high * (1 - t); return [p[0] + n[0] * out, y + up, p[1] + n[1] * out]; })), { closed: true, soup, crease: -0.2, tint: (i, r) => { const g = wave(path[i % path.length]!.at + seed), low = r === 0 ? 0.86 : 1; return r === 0 && o.hem ? hem : rgb(tint, (0.86 + g * 0.2) * low); } });
}
/** A round table's cloth: one top that dips over the edge, and folds to the floor. */
export function tableCloth(k: Kit, [x, y, z]: V3, r: number, high: number, tint: number, seed = 0) {
  const n = 22; hang(k, Array.from({ length: n }, (_, i) => { const a = (-i / n) * TAU; return { p: [x + Math.cos(a) * r, z + Math.sin(a) * r] as V2, n: [Math.cos(a), Math.sin(a)] as V2, at: a + 7 }; }), y, high - 0.015, tint, { seed, folds: 9, lift: 0.05 });
  lathe(k, "cloth", [x, y, z], [[r + 0.012, high - 0.016], [r * 0.93, high + 0.004], [0.001, high + 0.006]], 14, blend(tint, 0xffffff, 0.15), { crease: -0.2 }); for (const a of [seed, seed + 1.7]) creaseLine(k, [x + Math.cos(a) * r * 0.9, y + high + 0.011, z + Math.sin(a) * r * 0.9], [x - Math.cos(a) * r * 0.9, y + high + 0.011, z - Math.sin(a) * r * 0.9], shade(tint, 0.86));
}
/** The fold a cloth keeps from the cupboard. */
export function creaseLine(k: Kit, a: V3, b: V3, tint: number, w = 0.012, s: SurfaceId = "cloth") { const L = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1, nx = (-(b[2] - a[2]) / L) * w * 0.5, nz = ((b[0] - a[0]) / L) * w * 0.5; flatPoly(k, s, [[a[0] + nx, a[1], a[2] + nz], [b[0] + nx, b[1], b[2] + nz], [b[0] - nx, b[1], b[2] - nz], [a[0] - nx, a[1], a[2] - nz]], tint); }
/** A flat shape lying face up, whichever way round its corners come. */
export function flatPoly(k: Kit, s: SurfaceId, ring: V3[], tint: number) { let area = 0; ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]!; area += p[0] * q[2] - q[0] * p[2]; }); const w = area > 0 ? [...ring].reverse() : ring, n = w.length;
  // poly() fans out from the first corner, so a ring with a hollow in it starts from one that sees all the others
  const over = (a: V3, b: V3, c: V3) => (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2]) <= 1e-9, from = Math.max(0, w.findIndex((a, i) => w.every((_, j) => j < 1 || j > n - 2 || over(a, w[(i + j) % n]!, w[(i + j + 1) % n]!)))), r = [...w.slice(from), ...w.slice(0, from)];
  k.poly(s, r, [0, 1, 0], r.map((p) => [p[0], p[2]]), tint, false, false); }
/** A long table's cloth, with corners that bunch. */
export function longCloth(k: Kit, [x0, x1, z0, z1]: Rect, y: number, high: number, tint: number, o: { seed?: number; hem?: number } = {}) {
  const path: { p: V2; n: V2; at: number }[] = [], gap = 0.17; let at = 0; const side = (a: V2, b: V2, n: V2) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(2, Math.round(L / gap)); for (let i = 1; i < m; i++) path.push({ p: [mix(a[0], b[0], i / m), mix(a[1], b[1], i / m)], n, at: at + (L * i) / m }); at += L; path.push({ p: b, n: [n[0] * 1.6 + (b[0] > (x0 + x1) / 2 ? 0.7 : -0.7) * (n[0] ? 0 : 1), n[1] * 1.6 + (b[1] > (z0 + z1) / 2 ? 0.7 : -0.7) * (n[1] ? 0 : 1)], at }); };
  side([x0, z0], [x0, z1], [-1, 0]); side([x0, z1], [x1, z1], [0, 1]); side([x1, z1], [x1, z0], [1, 0]); side([x1, z0], [x0, z0], [0, -1]); hang(k, path, y, high, tint, { folds: 11, ...o, lift: 0.03 });
  const nx = Math.round((x1 - x0) / 0.8), P = Array.from({ length: nx + 1 }, (_, i) => [0, 0.5, 1].map((v): V3 => { const u = i / nx, e = Math.min(u, 1 - u) < 0.01 || v % 1 === 0; return [mix(x0 - 0.01, x1 + 0.01, u), y + high + (e ? -0.004 : 0.008 + (noise(i * 1.3, v * 5) - 0.5) * 0.008), mix(z1 + 0.01, z0 - 0.01, v)]; })); skin(k, "cloth", P, { soup, tint: (i, j) => rgb(tint, 0.98 + (hash(i, j) - 0.5) * 0.1) });
  for (let x = x0 + 1.1; x < x1 - 0.5; x += 1.25) creaseLine(k, [x, y + high + 0.014, z0 + 0.03], [x + 0.02, y + high + 0.014, z1 - 0.03], shade(tint, 0.84));
}
/** A curtain on a rail against `f`: gathered at the top, breaking on the floor. */
export function curtain(f: Face, a: number, b: number, y: number, high: number, tint: number, o: { out?: number; deep?: number; tie?: number; /** it stops short of the floor */ short?: boolean } = {}) {
  const w = b - a, n = Math.max(6, Math.round(w / 0.085)), rows = [0, 0.05, 0.42, 0.8, 1], out = o.out ?? 0.14, deep = o.deep ?? 0.075, sign = f.side === "z+" || f.side === "x-" ? 1 : -1;
  billows(f.k, () => skin(f.k, "cloth", Array.from({ length: n + 1 }, (_, i) => rows.map((v, j): V3 => { const t = sign > 0 ? i / n : 1 - i / n, u = a + w * t, fold = Math.sin(u * 23 + Math.sin(u * 3.1) * 1.3) * deep * (1.12 - v * 0.55), pull = o.tie !== undefined ? Math.exp(-(((v - 0.42) / 0.22) ** 2)) * 0.62 : 0; return spot(f, mix(u, o.tie ?? u, pull), y + (j ? v * high : 0.01), out + fold * (1 - pull * 0.5) + (j === 0 && !o.short ? 0.06 + hash(i, 4) * 0.05 : 0)); })), { soup, crease: -0.3, tint: (i, j) => { const u = a + w * (sign > 0 ? i / n : 1 - i / n); return rgb(tint, (0.8 + Math.sin(u * 23 + Math.sin(u * 3.1) * 1.3) * 0.3) * (j === 0 ? 0.72 : 1)); } }), ([, q]) => WALLED * (y + high * (o.tie === undefined ? 1 : 0.42) - q));
}
export const bottle = (k: Kit, p: V3, h: number, tint: number, i: number) => { const r = 0.036 + hash(i, 2) * 0.016, body = i % 3 === 0 ? 0.46 : i % 3 === 1 ? 0.6 : 0.36, belly = i % 3 === 2 ? 1.35 : 1; lathe(k, i % 4 === 1 ? "glass" : "paint", p, [[r * 0.9, 0], [r * belly, h * 0.06], [r * (belly > 1 ? 1.2 : 1), h * body], [r * 0.34, h * (body + 0.2)], [r * 0.32, h]], 6, tint, { crease: 0.2 }); lathe(k, "paint", [p[0], p[1] + h, p[2]], [[r * 0.42, -0.012], [0.001, 0.018]], 5, i % 2 ? 0xd8b060 : 0x3a2a24); if (i % 2 === 0) lathe(k, "paint", p, [[r * belly * 1.03, h * 0.14], [r * (belly > 1 ? 1.27 : 1.03), h * Math.min(0.34, body)]], 6, i % 5 ? 0xf0e4c8 : 0x2a2a30); };
/** A tumbler somebody meant to come back to. */
export function tumbler(k: Kit, [x, y, z]: V3, tint: number, full = 0.45, tall = 0.11) { const r = 0.034, shell = rgb(tall > 0.1 && tint % 3 === 0 ? 0xc84038 : 0xe4e8e4), wet = rgb(tint), h = tall * full, rows: V2[] = [[r * 0.76, 0], [r, tall], [r * 0.8, h + 0.004], [0.0005, h]]; skin(k, "paint", Array.from({ length: 6 }, (_, i) => rows.map(([q, v]): V3 => { const a = (-i / 6) * TAU; return [x + Math.cos(a) * q, y + v, z + Math.sin(a) * q]; })), { closed: true, soup, crease: 0.3, tint: (_, j) => (j < 2 ? shell : wet) }); }
/** A candle that's been burning a while, in what it's dripped. */
export function candle(k: Kit, p: V3, h: number) { lathe(k, "limewash", p, [[0.045, 0], [0.022, 0.014], [0.019, h], [0.0005, h]], 6, 0xf6ecd8); aglow(k, () => lathe(k, "lampWarm", [p[0], p[1] + h, p[2]], [[0.009, 0.002], [0.0005, 0.045]], 4, 0xffffff)); }
export function plate(k: Kit, p: V3, r = 0.13, tint = 0xf4f0e6) { lathe(k, "paint", p, [[r * 0.6, 0], [r, 0.018], [r * 0.93, 0.02], [r * 0.62, 0.008], [0.001, 0.008]], 11, tint, { crease: 0.1 }); }
/** One shoe, on its side if you like. */
export function shoe(k: Kit, [x, y, z]: V3, yaw: number, tint: number) {
  const C = Math.cos(yaw), S = Math.sin(yaw), q = (u: number, v: number, w: number): V3 => [x + u * C + w * S, y + v, z - u * S + w * C];
  loft(k, "paint", ([[-0.125, 0.03, 0.02, 0.085], [-0.07, 0.044, 0.02, 0.09], [-0.01, 0.043, 0.012, 0.06], [0.07, 0.056, 0.002, 0.05], [0.12, 0.05, 0.002, 0.036], [0.142, 0.02, 0.002, 0.02]] as const).map(([u, w, lo, hi]) => [[w, hi * 0.6 + lo], [w * 0.6, hi], [-w * 0.6, hi], [-w, hi * 0.6 + lo], [-w * 0.8, lo], [w * 0.8, lo]].map(([a, b]) => q(u, b!, a!)).reverse()), { tint, soup }); limb(k, "paint", [q(-0.105, 0, 0), q(-0.1, 0.045, 0)], (t) => 0.007 + t * 0.012, 5, { tint: shade(tint, 0.7), soup });
  flatPoly(k, "cloth", [q(-0.112, 0.112, 0), q(-0.075, 0.116, 0.03), q(-0.02, 0.088, 0.024), q(-0.012, 0.082, 0), q(-0.02, 0.088, -0.024), q(-0.075, 0.116, -0.03)], 0x1c1814);
}
export function handbag(k: Kit, [x, y, z]: V3, yaw: number, tint: number) {
  const C = Math.cos(yaw), S = Math.sin(yaw), q = (u: number, v: number, w: number): V3 => [x + u * C + w * S, y + v, z - u * S + w * C]; loft(k, "cloth", ([[0, 0.15, 0.055], [0.06, 0.165, 0.07], [0.16, 0.135, 0.05], [0.2, 0.12, 0.018]] as const).map(([v, w, d]) => Array.from({ length: 8 }, (_, i): V3 => { const a = (-(i + 0.5) / 8) * TAU, r = 1 / (Math.abs(Math.cos(a)) ** 4 + Math.abs(Math.sin(a)) ** 4) ** 0.25; return q(Math.cos(a) * r * w, v, Math.sin(a) * r * d); })), { tint, soup }); limb(k, "cloth", [q(-0.09, 0.19, 0), q(-0.1, 0.29, 0.02), q(0, 0.35, 0.05), q(0.1, 0.28, 0.03), q(0.09, 0.19, 0)], () => 0.008, 3, { tint: shade(tint, 0.6), soup }); lathe(k, "enamel", q(0, 0.15, 0.054), [[0.018, 0.015], [0.001, 0.021]], 5, 0xe0b860);
}
/** A coat over the back of a chair, or over anything with an edge at `y`: longer behind than in front, one sleeve hanging. */
export function coat(k: Kit, [x, y, z]: V3, yaw: number, tint: number, seed = 0, wide = 0.5) {
  const C = Math.cos(yaw), S = Math.sin(yaw), q = (u: number, v: number, w: number): V3 => [x + u * C + w * S, y + v, z - u * S + w * C], n = 6, rows: V2[] = [[-0.62, -0.09], [-0.3, -0.06], [-0.02, -0.045], [0.018, 0], [-0.03, 0.05], [-0.34 - hash(seed, 1) * 0.1, 0.075]];
  skin(k, "cloth", Array.from({ length: n + 1 }, (_, i) => rows.map(([v, w], j): V3 => { const t = 1 - i / n - 0.5, fold = Math.sin(t * 17 + seed) * 0.022 * Math.min(1, Math.abs(j - 3)); return q(t * wide * (1 + 0.14 * Math.abs(j - 3) * 0.5) + (j === 0 ? 0.03 : 0), v + (j === 0 || j === 5 ? (hash(i, seed) - 0.5) * 0.05 : 0), w + fold); })), { soup, crease: -0.2, tint: (i, j) => rgb(tint, 0.8 + hash(i, j + seed) * 0.34) });
  const e = wide * 0.5; limb(k, "cloth", [q(e, -0.02, -0.02), q(e + 0.045, -0.2, -0.06), q(e + 0.02, -0.42, -0.04), q(e + 0.04, -0.55, -0.05)], (t) => 0.05 - t * 0.012, 5, { tint: shade(tint, 0.86), soup });
}
/** A jacket dropped over a round seat with its top at `y`, one sleeve reaching for the floor. */
export function dropped(k: Kit, [x, y, z]: V3, yaw: number, tint: number, trim: number) {
  const C = Math.cos(yaw), S = Math.sin(yaw), q = (u: number, v: number, w: number): V3 => [x + u * C + w * S, y + v, z - u * S + w * C], rows: V2[] = [[-0.4, -0.235], [-0.2, -0.225], [-0.02, -0.19], [0.018, -0.1], [0.022, 0.08], [-0.015, 0.195], [-0.17, 0.225], [-0.27, 0.235]];
  skin(k, "cloth", Array.from({ length: 7 }, (_, i) => rows.map(([v, w], j): V3 => { const t = 0.5 - i / 6, end = j === 0 || j === 7, fold = Math.sin(t * 15 + j) * 0.02 * (Math.abs(w) > 0.2 ? 1 : 0.25); return q(t * (0.42 + (j < 2 ? 0.1 : 0)), v - Math.max(0, Math.abs(t) - 0.3) * 0.22 + (end ? (hash(i, j) - 0.5) * 0.05 : 0), w + fold); })), { soup, crease: -0.2, tint: (i, j) => (j === 0 || j === 7 ? rgb(trim) : rgb(tint, 0.84 + hash(i, j) * 0.28)) });
  limb(k, "cloth", [q(0.19, -0.01, 0.09), q(0.25, -0.12, 0.12), q(0.25, -0.34, 0.1), q(0.27, -0.45, 0.13)], (t) => 0.052 - t * 0.01, 6, { tint: shade(tint, 0.88), soup });
}
/** A lead that was too long, from here to there by way of everywhere. */
export function lead(k: Kit, pts: V3[], tint = 0x1c1c20, r = 0.009) { const out: V3[] = []; pts.forEach((p, i) => { const q = pts[i + 1]; out.push(p); if (q) { const dx = q[0] - p[0], dz = q[2] - p[2]; out.push([(p[0] + q[0]) / 2 - dz * (hash(i, 9) - 0.5) * 0.4, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2 + dx * (hash(i, 9) - 0.5) * 0.4]); } }); limb(k, "rubber", out, () => r, 3, { tint, soup }); }
export function mop(k: Kit, [x, y, z]: V3, yaw: number, tint: number) {
  lathe(k, "paint", [x, y, z], [[0.14, 0], [0.18, 0.3], [0.19, 0.31], [0.17, 0.3], [0.15, 0.16], [0.001, 0.16]], 12, tint); limb(k, "enamel", Array.from({ length: 6 }, (_, i): V3 => { const a = (i / 5) * Math.PI; return [x + Math.cos(a) * 0.185 * Math.cos(yaw), y + 0.29 - Math.sin(a) * 0.12, z + 0.05 + Math.sin(a) * 0.14]; }), () => 0.006, 3, { tint: 0xb0b4b8, soup }); const top: V3 = [x + Math.sin(yaw) * 0.5, y + 1.32, z + Math.cos(yaw) * 0.5]; limb(k, "wood", [[x, y + 0.2, z], top], () => 0.014, 5, { tint: 0xd8b080, soup, cap: true }); for (let i = 0; i < 8; i++) { const a = i * 0.79, r = 0.07 + hash(i, 1) * 0.12; limb(k, "cloth", [[x, y + 0.36, z], [x + Math.cos(a) * r * 0.8, y + 0.31, z + Math.sin(a) * r * 0.8], [x + Math.cos(a) * r, y + 0.17 + (i % 3) * 0.03, z + Math.sin(a) * r]], (t) => 0.017 - t * 0.006, 3, { tint: i % 2 ? 0xd8d0bc : 0xc0b8a4, soup }); }
}
export function tray(k: Kit, p: V3, yaw: number, tint = 0xb8bcc0) { lathe(k, "zinc", p, [[0.19, 0.004], [0.215, 0.022], [0.205, 0.022], [0.185, 0.009], [0.001, 0.009]], 14, tint, { crease: 0.1 }); for (let i = 0; i < 3; i++) { const a = yaw + i * 2.2; tumbler(k, [p[0] + Math.cos(a) * 0.1, p[1] + 0.01, p[2] + Math.sin(a) * 0.1], [0xd89040, 0x8a2434, 0xe8d8a0][i]!, 0.15 + hash(i, 6) * 0.5); } }
/** Arms bent by hand, cups, and candles that have been burning a while. */
export function bentChandelier(k: Kit, x: number, top: number, z: number, r: number, arms: number, metal: number) {
  lathe(k, "enamel", [x, top - 1.12, z], [[0.004, 0], [0.06, 0.06], [0.09, 0.13], [0.04, 0.24], [0.075, 0.4], [0.024, 0.52]], 6, metal, { crease: 0.2 }); lathe(k, "enamel", [x, top - 0.08, z], [[0.03, 0], [0.13, 0.07]], 8, metal); limb(k, "enamel", [[x, top - 0.6, z], [x, top - 0.04, z]] as V3[], () => 0.013, 4, { tint: shade(metal, 0.8), soup });
  for (let i = 0; i < arms; i++) { const a = (i / arms) * TAU + (hash(i, 7) - 0.5) * 0.07, R = r * (0.97 + hash(i, 8) * 0.06), lift = (hash(i, 9) - 0.5) * 0.04, c = Math.cos(a), s = Math.sin(a), P = (q: number, h: number): V3 => [x + c * q, top + h, z + s * q]; limb(k, "enamel", [P(0.03, -0.84), P(R * 0.34, -1.01), P(R * 0.76, -1.08), P(R, -0.94 + lift)], (t) => 0.017 - t * 0.006, 3, { tint: metal, soup }); const cup = P(R, -0.94 + lift); lathe(k, "enamel", cup, [[0.012, 0], [0.055, 0.03]], 4, metal); const h = 0.07 + hash(i, 2) * 0.08; lathe(k, "limewash", [cup[0], cup[1] + 0.012, cup[2]], [[0.03, 0], [0.022, h]], 4, 0xf6ecd8, { wave: (b, j) => (j < 1 ? 1 + Math.max(0, Math.sin(b * 3 + i)) * 0.35 : 1) }); aglow(k, () => lathe(k, "lampWarm", [cup[0], cup[1] + 0.012 + h, cup[2]], [[0.014, 0], [0.001, 0.062]], 3, 0xffffff)); if (i % 6 === 1) limb(k, "limewash", [[cup[0] + c * 0.026, cup[1] + 0.05, cup[2] + s * 0.026], [cup[0] + c * 0.05, cup[1] + 0.03, cup[2] + s * 0.05], [cup[0] + c * 0.052, cup[1] - 0.045 - h * 0.4, cup[2] + s * 0.052]], (t) => 0.009 - t * 0.006, 3, { tint: 0xf6ecd8, soup }); }
}
/** The nosing on the front of a bar, rubbed pale where people lean. */
export function nosing(k: Kit, a: V3, b: V3, r: number, tint: number, surf: SurfaceId = "wood") { limb(k, surf, [0, 0.2, 0.45, 0.7, 1].map((t): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]), () => r, 8, { soup, cap: true, tint: (_, j) => rgb(tint, j === 2 || j === 1 ? 1.35 : 0.95) }); }
/** Bedclothes: a mattress with a tuck, a duvet somebody threw back, pillows with heads in them. Its head is at z 0. */
export function bedding(k: Kit, tint: number, made: boolean, seed = 0) {
  cushion(k, [0, 0.22, 1.05], { w: 1.62, d: 2.02, h: 0.33, tint: 0xf2ead8, square: 9, piping: 0xc8b898, seed, dent: 0.02, fine: true }); const nx = 12, nz = 9, from = made ? 0.62 : 0.95, D = rgb(tint), under = rgb(blend(tint, 0xf8f0e0, 0.6));
  skin(k, "cloth", Array.from({ length: nx + 1 }, (_, i) => Array.from({ length: nz + 1 }, (_, j): V3 => { const u = (i / nx) * 2 - 1, v = 1 - j / nz, z = mix(from + (made ? 0 : 0.3 * Math.max(0, u + 0.2)), 2.13, v), over = Math.max(0, Math.abs(u) - 0.78) / 0.22, foot = Math.max(0, v - 0.9) / 0.1, drop = Math.max(over, foot), rum = (noise(u * 3.4 + seed * 5, z * 3.1 + seed) - 0.5) * (made ? 0.045 : 0.13) + Math.sin(u * 5 + z * 4.2 + seed) * (made ? 0.008 : 0.024); return [Math.sign(u) * (Math.min(Math.abs(u), 0.8) * 1.02 + over * 0.05) + Math.sin(z * 11) * 0.02 * over, 0.585 + (1 - drop) * Math.max(-0.02, rum) - drop * (0.32 + hash(i, 3) * 0.05) + (j === nz ? 0.035 : 0), z + foot * 0.02]; })), { soup, crease: -0.1, tint: (i, j) => (j >= nz - 1 ? under : [D[0] * (0.86 + hash(i, j) * 0.24), D[1] * (0.86 + hash(i, j) * 0.24), D[2] * (0.86 + hash(i, j) * 0.24)]) });
  cushion(k, [-0.4, 0.55, 0.34], { w: 0.66, d: 0.42, h: 0.17, tint: 0xf8f2e6, square: 3, dent: 0.07, seed: seed + 1, yaw: 0.12 }); cushion(k, [0.42, 0.55, made ? 0.33 : 0.4], { w: 0.64, d: 0.42, h: 0.19, tint: 0xf4ecdc, square: 3, dent: made ? 0.02 : 0.1, seed: seed + 2, yaw: made ? -0.06 : -0.5 });
}
export type { Paint, V2, V3 };
