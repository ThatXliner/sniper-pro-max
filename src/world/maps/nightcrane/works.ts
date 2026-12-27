import type { Kit } from "../../kit";
import { lathe } from "../../parts/hand";
import type { V2, V3 } from "../../parts/mesh";
import { brick, floor, hue, paintOn, Pen, tone, wall, type Ink } from "./draw";
import { BLACK, CREAM, RED, STEEL, YELLOW, bolts, cabinet, door, hatch, ladder, louvre, pane, porthole, stripes, warn, wheel } from "./gear";

/** The one-off pieces of this map, each over its plain block. Nothing here stops a foot or a bullet. */
type S = 1 | -1;
const up = (s: S) => (s > 0 ? 0 : Math.PI);

/** A foot of the yard crane: a beam between two pairs of tyres. */
export function foot(k: Kit, x: number, z: number, tint: number) {
  const p = new Pen(k, "paint"), c = hue(0x3f474c); brick(p, x, 0.42, z, 0.5, 0.93, 2.5, c, "", tone(c, 0.6)); for (const e of [-1, 1]) { for (const q of [-0.72, 0.72]) wheel(k, x + e * 0.47, 0.5, z + q, 0.5, 0.26, e, 0.06); const f = wall(x, 0, z + e * 1.25, up(e as S)); stripes(p, f, -0.25, 0.25, 0.44, 1.33, 0.003); brick(p, x + e * 0.36, 1.12, z, 0.24, 0.05, 2.5, hue(tint), ""); }
}
/** The ship's wall that looks along the deck: two doors, round windows, a ladder, a fire hose and pipes. */
export function deckhouse(k: Kit, s: S) {
  const y = 4.4, f = wall(-46.3, y, s * 65, s > 0 ? Math.PI : 0), p = new Pen(k, "paint"), a = (x: number) => (s > 0 ? -(x + 46.3) : x + 46.3), pale = hue(0xe0e0d8);
  hatch(k, f, a(-43.4), 0.22, 0.86, 1.86, 0x5c7a78); hatch(k, f, a(-50.6), 0.22, 0.86, 1.86, 0x5c7a78); for (const x of [-41.6, -45.6, -48.8]) porthole(k, f, a(x), 1.62, 0.24); ladder(p, f, a(-47.3), 0.1, 2.75, pale);
  p.boss(f, a(-44.6) - 0.3, a(-44.6) + 0.3, 0.7, 1.4, 0, 0.18, RED); p.plate(f, a(-44.6) - 0.25, a(-44.6) + 0.25, 0.75, 1.35, 0.183, tone(RED, 1.4)); paintOn(p, f, "HOSE", a(-44.6), 1.0, 0.11, CREAM, { middle: true, lift: 0.187 }); p.boss(f, a(-44.6) + 0.17, a(-44.6) + 0.21, 0.85, 1.0, 0.183, 0.21, STEEL);
  for (const [v, r, c] of [[2.46, 0.045, hue(0x5c7a78)], [2.58, 0.03, RED]] as const) { p.cross(f, -5.5, 5.5, v, r + 0.03, r, c); for (let u = -5; u < 5.5; u += 2) p.boss(f, u - 0.03, u + 0.03, v - 0.07, v + 0.07, 0, r * 2 + 0.05, STEEL); } p.plate(f, -5.88, 5.88, 0, 0.16, 0.004, hue(0x5c7a78));
  paintOn(p, f, "KEEP SHUT", a(-43.4), 2.23, 0.09, RED, { middle: true }); paintOn(p, f, "PAINT", a(-50.6), 2.23, 0.09, RED, { middle: true });
}
/** The funnel: eight-sided, a band with the heron on it, a black top and the pipes that come out of it. */
export function funnel(k: Kit, x: number, y: number, z: number, hull: number) {
  const P = "shipPaint" as const, p = new Pen(k, P), W = 1.1, D = 1.2, q = 0.42, ring = (m: number): V2[] => [[-W + q, -D], [W - q, -D], [W, -D + q], [W, D - q], [W - q, D], [-W + q, D], [-W, D - q], [-W, -D + q]].map(([a, b]): V2 => [a! * m, b! * m]);
  const strip = (y0: number, y1: number, m0: number, m1: number, c: Ink) => { const a = ring(m0), b = ring(m1); for (let i = 0; i < 8; i++) { const [p0, p1, q0, q1] = [a[i]!, a[(i + 1) % 8]!, b[i]!, b[(i + 1) % 8]!], L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), n: V3 = [(p1[1] - p0[1]) / L, 0, -(p1[0] - p0[0]) / L]; const f = { o: [x + p0[0], y + y0, z + p0[1]] as V3, u: [-(p1[0] - p0[0]) / L, 0, -(p1[1] - p0[1]) / L] as V3, v: [0, 1, 0] as V3, n }; void q0; void q1; const s = m1 / m0, e = (L * (1 - s)) / 2; p.dot(f, -L, 0, 0, c); p.dot(f, 0, 0, 0, c); p.dot(f, -e, y1 - y0, 0, c); p.dot(f, -L + e, y1 - y0, 0, c); p.fan(4); } };
  strip(2.6, 3.4, 1, 1, hue(hull)); strip(3.4, 4.1, 1.02, 1.02, hue(0xd08a30)); strip(4.1, 4.6, 1, 1, hue(hull)); strip(4.6, 5, 1.03, 1.03, BLACK); const top = floor(x, y + 5, z); p.shape(top, ring(1.03).map(([a, b]): V2 => [a, -b]).reverse(), 0, BLACK); for (const [a, b, r, h] of [[-0.35, 0, 0.26, 0.55], [0.4, 0.35, 0.16, 0.4], [0.4, -0.35, 0.16, 0.75]] as const) lathe(k, "plating", [x + a, y + 5, z + b], [[r, 0], [r, h], [r * 0.8, h]], { seg: 12, tint: 0x4a4844 });
  for (const e of [1, -1] as const) { const f = wall(x + e * (W * 1.02 + 0.004), y + 3.4, z, (e * Math.PI) / 2); paintOn(p, f, "SH", 0, 0.12, 0.46, CREAM, { middle: true, weight: 0.17 }); const g = wall(x + e * 1.2, y, z, (e * Math.PI) / 2); louvre(p, g, -0.8, 0.8, 1.5, 2.2, 0, hue(0x9aa49c), 7); ladder(p, wall(x, y, z + e * 1.3, up(e)), e * 0.6, 0.1, 2.6, hue(0xe0e0d8)); hatch(k, wall(x, y, z + e * 1.3, up(e)), -e * 0.35, 0.2, 0.76, 1.7, 0x5c7a78); }
}
/** Her name on the hull, marks for how deep she sits, and rust under the drains. */
export function hullPaint(k: Kit, x: number, deck: number) {
  const p = new Pen(k, "shipPaint"), f = wall(x + 0.012, 0, 0, Math.PI / 2), c = hue(0xe0e0d8); for (const z of [40.6, -40.6]) paintOn(p, f, "SLOW HERON", -z, deck - 2.6, 1.5, c, { middle: true });
  for (const z of [70, 30, -30, -70]) for (let i = 0; i < 6; i++) { const v = -2.3 + i * 0.75; paintOn(p, f, `${i + 4}`, -z, v, 0.34, c, { weight: 0.18 }); p.plate(f, -z - 0.36, -z - 0.1, v, v + 0.04, 0.004, c); }
  for (let z = -69; z < 70; z += 9.2) { const u = -z, w = 0.1 + (Math.abs(z * 7.3) % 1) * 0.12, l = 1.2 + (Math.abs(z * 3.7) % 1) * 1.6; p.plate(f, u - 0.12, u + 0.12, deck - 0.86, deck - 0.72, 0.004, BLACK); p.shape(f, [[u - w * 0.3, deck - 0.86 - l], [u + w * 0.2, deck - 0.86 - l * 0.92], [u + w, deck - 0.86], [u - w, deck - 0.86]], 0.003, hue(0x5a3a30)); }
  p.stud(f, -20, -1.2, 0.5, 0, 0.006, c, 24); p.disc(f, -20, -1.2, 0.42, 0.009, hue(0x2b4a5c), 24); p.plate(f, -20.75, -19.25, -1.235, -1.165, 0.011, c); 
}
/** A clerk's booth at the gate: a sliding window with a shelf, a door on the back, a lamp and its number. The box under it is 3 by 2.7 by 1.7. */
export function booth(k: Kit, x: number, y: number, z: number, no: number) {
  const p = new Pen(k, "paint"), rib = hue(0x3a6f78), g = hue(0xe0dcd0); for (const e of [1, -1] as const) { const f = wall(x, y, z + e * 0.85, up(e)); pane(k, f, -1.2, 0.35, 1.1, 2.05, rib, 1, 3); p.boss(f, -1.1, 0.25, 0.98, 1.03, 0, 0.26, STEEL); p.plate(f, -0.85, -0.15, 1.12, 1.17, 0.012, BLACK); door(k, f, 0.95, 0.72, 2.05, 0x3a6f78); p.plate(f, -1.5, 0.52, 0.02, 0.3, 0.004, rib); p.boss(f, -0.7, -0.15, 2.2, 2.55, 0, 0.05, rib); paintOn(p, f, `${no}`, -0.42, 2.26, 0.23, CREAM, { middle: true, lift: 0.054 }); for (const [u, v, w, h] of [[-0.95, 1.5, 0.18, 0.24], [-0.7, 1.46, 0.14, 0.2], [0.12, 1.6, 0.16, 0.12]] as const) p.plate(f, u, u + w, v, v + h, 0.012, CREAM); /* notes stuck on the glass */ }
  const f = wall(x - 1.5, y, z, -Math.PI / 2); pane(k, f, -0.6, 0.6, 1.1, 2.05, rib, 1); p.plate(f, -0.83, 0.83, 0.02, 0.3, 0.004, rib); stripes(p, f, -0.83, 0.83, 0.34, 0.6, 0.004); paintOn(p, f, "PAPERS", 0, 0.74, 0.17, rib, { middle: true }); p.boss(f, -0.06, 0.06, 2.3, 2.42, 0, 0.12, BLACK); const b = wall(x + 1.5, y, z, Math.PI / 2); louvre(p, b, -0.4, 0.4, 0.4, 0.8, 0, g, 5); p.boss(b, -0.25, 0.25, 1.4, 2, 0, 0.12, hue(0xa8aca8)); warn(p, b, 0, 1.7, 0.12, 0.123); p.bar(b, 0.18, 2, 2.7, 0.03, 0.02, STEEL);
}
/** The arm across the lane, with its weight, its stripes and a board to stop for. */
export function barrier(k: Kit, x: number, s: S) {
  const p = new Pen(k, "paint"), z = s * 2.7; for (const e of [-1, 1]) { const f = wall(x + e * 0.05, 0.95, 0, (e * Math.PI) / 2), a = (q: number) => -e * q, lo = Math.min(a(s * 0.1), a(s * 2.7)); p.plate(f, lo, lo + 2.6, 0, 0.1, 0, CREAM); for (let i = 0; i < 5; i++) p.plate(f, lo + 0.1 + i * 0.52, lo + 0.36 + i * 0.52, 0, 0.1, 0.002, RED); if (e < 0) { p.disc(f, a(s * 1.1), 0.05, 0.22, 0.02, RED, 8); p.disc(f, a(s * 1.1), 0.05, 0.19, 0.023, CREAM, 8); paintOn(p, f, "STOP", a(s * 1.1), 0.01, 0.09, RED, { middle: true, lift: 0.026 }); } }
  for (const [v, d] of [[1.05, 0], [0.95, 1]] as const) { const f = d ? { ...floor(x, v, s * 1.4), v: [0, 0, 1] as V3, n: [0, -1, 0] as V3 } : floor(x, v, s * 1.4); p.plate(f, -0.05, 0.05, -1.3, 1.3, 0, CREAM); } brick(p, x, 0.8, z + s * 0.42, 0.26, 0.4, 0.3, BLACK, ""); brick(p, x, 0.95, z + s * 0.2, 0.08, 0.1, 0.2, STEEL, ""); brick(p, x, 1.15, z, 0.34, 0.05, 0.34, BLACK, "y");
  const f = wall(x - 0.15, 0, z, -Math.PI / 2); p.plate(f, -0.11, 0.11, 0.3, 0.72, 0.003, tone(YELLOW, 0.7)); p.plate(f, -0.1, 0.1, 0.31, 0.71, 0.005, YELLOW); p.stud(f, 0.06, 0.52, 0.015, 0.005, 0.02, BLACK, 6);
}
/** A cooling plant for a roof: two fans on top, fins down its sides, feet, a pipe and a panel. */
export function cooler(k: Kit, x: number, y: number, z: number, w: number, h: number, d: number) {
  const p = new Pen(k, "paint"), c = hue(0xb8c0bc), low = tone(c, 0.7), t = floor(x, y + h, z); for (const e of [-1, 1]) brick(p, x + e * (w / 2 - 0.2), y, z, 0.12, 0.12, d - 0.05, BLACK, "yY"); brick(p, x, y + 0.12, z, w, h - 0.12, d, c, "y", low);
  for (const e of [1, -1] as const) { const f = wall(x, y, z + (e * d) / 2, up(e)); louvre(p, f, -w / 2 + 0.12, w / 2 - 0.62, 0.24, h - 0.14, 0, c, 9); p.plate(f, w / 2 - 0.54, w / 2 - 0.1, 0.2, h - 0.12, 0.004, low); p.plate(f, w / 2 - 0.52, w / 2 - 0.12, 0.22, h - 0.14, 0.007, tone(c, 0.95)); warn(p, f, w / 2 - 0.32, h * 0.6, 0.1, 0.01); const g = wall(x + (e * w) / 2, y, z, (e * Math.PI) / 2); for (const u of [-0.3, 0.3]) p.boss(g, u * d, u * d + 0.04, 0.2, h - 0.1, 0, 0.02, low); }
  for (const e of [-1, 1]) { const u = (e * w) / 4; p.stud(t, u, 0, 0.42, 0, 0.08, low, 16); p.disc(t, u, 0, 0.38, 0.083, BLACK, 16); for (let i = 0; i < 4; i++) { const a = i * 1.571 + e, P = (r: number, q: number): V2 => [u + Math.cos(a + q) * r, Math.sin(a + q) * r]; p.shape(t, [P(0.06, 0), P(0.35, 0), P(0.35, 0.7), P(0.08, 0.9)], 0.086, tone(STEEL, 0.4)); } p.disc(t, u, 0, 0.09, 0.09, STEEL, 8); for (const r of [0.22, 0.32]) p.disc(t, u, 0, r, 0.1, STEEL, 16, r - 0.012); for (const [a, b] of [[0.38, 0.01], [0.01, 0.38]] as const) p.plate(t, u - a, u + a, -b, b, 0.1, STEEL); }
}
/** The hut behind the start: a row of lit windows, a door, a gutter and a board for the shift. */
export function hut(k: Kit, s: S) {
  const p = new Pen(k, "paint"), X = 42.5, tint = s > 0 ? 0x5f9fb8 : 0xc89a50, c = hue(tint), trim = hue(0xe8e4d8), low = tone(c, 0.6);
  for (const e of [1, -1] as const) {
    const front = e === -s, f = wall(X, 0, s * 66 + e * 1.3, up(e)); for (let u = -2.9; u < 2.95; u += 0.29) if (!(front && Math.abs(u) < 0.6) && !(Math.abs(Math.abs(u) - 1.7) < 0.72)) p.plate(f, u - 0.012, u + 0.012, 0.32, 2.55, 0.003, low); for (const m of [-1.7, 1.7]) { pane(k, f, m - 0.6, m + 0.6, 1.02, 1.92, trim, 1, m > 0 ? 6 : 0); for (const q of [-1, 1]) p.plate(f, m + q * 0.36 - 0.012, m + q * 0.36 + 0.012, 0.32, 0.92, 0.003, low); }
    p.plate(f, -2.98, 2.98, 0, 0.3, 0.005, tone(c, 0.45)); p.boss(f, -3.05, 3.05, 2.58, 2.68, 0, 0.13, trim); p.bar(f, 2.85, 0.1, 2.58, 0.05, 0.04, trim); if (front) { door(k, f, 0, 0.9, 2.08, 0x3a4a50, "CREW"); p.boss(f, -0.5, 0.5, 2.24, 2.5, 0.02, 0.06, trim); paintOn(p, f, s > 0 ? "NIGHTS" : "LATES", 0, 2.3, 0.14, BLACK, { middle: true, lift: 0.064 }); }
  }
  for (const e of [1, -1] as const) { const f = wall(X + e * 3, 0, s * 66, (e * Math.PI) / 2); p.plate(f, -1.28, 1.28, 0, 0.3, 0.005, tone(c, 0.45)); for (let u = -1.16; u < 1.2; u += 0.29) p.plate(f, u - 0.012, u + 0.012, 0.32, 2.65, 0.003, low); if (e < 0) { p.boss(f, -0.5, 0.5, 1.1, 1.9, 0, 0.04, hue(0x6a5038)); for (const [u, v, w, h] of [[-0.42, 1.5, 0.24, 0.32], [-0.1, 1.42, 0.2, 0.26], [0.18, 1.56, 0.26, 0.2], [-0.36, 1.16, 0.3, 0.22], [0.1, 1.16, 0.3, 0.3]] as const) { p.plate(f, u, u + w, v, v + h, 0.044, CREAM); for (let i = 0; i < 3; i++) p.plate(f, u + 0.03, u + w - 0.03 - i * 0.02, v + h - 0.06 - i * 0.05, v + h - 0.045 - i * 0.05, 0.046, tone(BLACK, 6)); } paintOn(p, f, "SHIFT", 0, 1.94, 0.1, trim, { middle: true }); } else { cabinet(k, X + 3.22, 0, s * 66, 0.4, 0.9, 0.9, 0xa8aca8); } }
  void bolts;
}
/** The port's own fence down one side of the map: posts, welded mesh, three strands of barbed wire leaning out. Nobody ever stands behind it, so it has only a front. `z` runs from 0 to `L` on side `s`. */
export function mesh(k: Kit, x: number, s: S, L: number, h: number) {
  const p = new Pen(k, "paint"), f = wall(x, 0, 0, -Math.PI / 2), grey = hue(0x8a9296), wire = hue(0xa4acae), at = (z: number) => s * z, span = (a: number, b: number): V2 => (s > 0 ? [a, b] : [-b, -a]), [u0, u1] = span(0, L);
  for (let z = 0; z <= L + 0.01; z += 2.5) { brick(p, x + 0.05, 0, at(Math.min(L - 0.05, z + 0.05)), 0.08, h, 0.08, grey, "yX"); const t = at(Math.min(L - 0.05, z + 0.05)); p.dot(f, t - 0.03, h, 0, grey); p.dot(f, t + 0.03, h, 0, grey); p.dot(f, t + 0.03, h + 0.36, 0.26, grey); p.dot(f, t - 0.03, h + 0.36, 0.26, grey); p.fan(4); }
  for (let z = 0.2; z < L; z += 0.2) p.plate(f, at(z) - 0.005, at(z) + 0.005, 0.04, h - 0.02, 0.012, wire); for (let v = 0.06; v < h; v += 0.39) p.plate(f, u0, u1, v, v + 0.012, 0.016, wire); for (const t of [0.12, 0.24, 0.36]) p.plate(f, u0, u1, h + t - 0.008, h + t + 0.008, t * 0.72, wire); for (let z = 0.25; z < L; z += 0.5) { const v = h + 0.12 * (1 + (Math.round(z * 2) % 3)); p.shape(f, [[at(z) - 0.05, v - 0.03], [at(z) + 0.05, v + 0.025], [at(z) + 0.05, v + 0.035], [at(z) - 0.05, v - 0.02]], (v - h) * 0.72 + 0.004, wire); }
  for (const [z, t] of [[8, "NO WAY OUT"], [35, "BEWARE OF THE DUCK"], [62, "SMILE"]] as const) { const w = t.length > 12 ? 0.86 : 0.6; p.boss(f, at(z) - w, at(z) + w, 1.55, 1.95, 0.016, 0.035, YELLOW); paintOn(p, f, t, at(z), 1.68, 0.14, BLACK, { middle: true, lift: 0.039 }); } const c = new Pen(k, "cloth"); for (const z of [21.4, 47.3, 70.8]) c.shape(f, [[at(z) - 0.12, 0.5], [at(z) + 0.05, 0.42], [at(z) + 0.2, 0.55], [at(z) + 0.1, 0.78], [at(z) - 0.08, 0.74]], 0.05, [0.6, 0.62, 0.62]);
}
/** An oil tank past the fence: a drum with a low cone on it, two bands and a stair winding up. */
export function tank(k: Kit, x: number, z: number, r: number, tint: number, no: number) {
  const c = hue(tint), low = tone(c, 0.7), band = hue(0x5a6468), h = r * 1.35, at: V3 = [x, -0.1, z]; lathe(k, "enamel", at, [[r, 0], [r, h], [r * 0.2, h + 0.9], [0, h + 0.9]], { seg: 28, tint: (_, j) => (j ? c : low) }); for (const q of [0.33, 0.66, 0.985]) lathe(k, "paint", at, [[r + 0.05, h * q], [r + 0.05, h * q + 0.12]], { seg: 28, tint: () => band });
  const p = new Pen(k, "paint"), n = 16; for (let i = 0; i < n; i++) { const a = -Math.PI / 2 - 0.9 + (i / n) * 1.8, w = r * (1.8 / n) * 1.04, f = wall(x + Math.sin(a) * (r + 0.5), (h * i) / n, z + Math.cos(a) * (r + 0.5), a); p.shape(f, [[-w / 2, 0], [w / 2, h / n], [w / 2, h / n + 0.16], [-w / 2, 0.16]], 0, band); p.shape(f, [[-w / 2, 1], [w / 2, h / n + 1], [w / 2, h / n + 1.05], [-w / 2, 1.05]], 0, band); }
  paintOn(p, wall(x - r - 0.06, 0, z, -Math.PI / 2), `${no}`, 0, h * 0.72, 1.3, CREAM, { middle: true, weight: 0.18 });
}
