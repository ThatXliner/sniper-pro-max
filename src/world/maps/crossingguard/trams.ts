/** The two trams nobody drove away. What you stand on, hide behind and climb is a plain hull; everything you look at is drawn over it. */
import type { Kit } from "../../kit";
import { beam, paint, pole, type Face, type V2, type V3 } from "../../parts/forms";
import { instead, lathe, luck, near, pare, under, type Luck } from "../../parts/hand";
import { poster } from "../../parts/inside";
import { hung } from "../../parts/hung";
import { machine, runs } from "../../parts/machine";
import { limb, mix, noise, placed, rgb, skin } from "../../parts/mesh";
import { bottle, bird, mug, scrap, write } from "../../parts/odds";
import { mark, strip } from "../../parts/wear";
import { flat } from "../../shapes";
import { shade } from "../../steelwork";
import type { SurfaceId } from "../../surfaces";

/** Half its width, its floor, the sill of its windows, their heads, and its roof. */
const W = 1.3, D = 0.42, SILL = 1.25, HEAD = 2.4, R = 3.05, DOOR = 1.5, IRON = 0x33363a, BRASS = 0xb08a40, CREAM = 0xf0e4c8;
export interface Livery { tint: number; /** its number */ no: string; /** where it says it's going */ to: string; /** and what it says when its bell wakes it */ wakes: string; ads: [Parameters<typeof poster>[1], Parameters<typeof poster>[1]] }

/** `long` metres of it along z, with its doors open at both ends so it can be run through. */
export function tram(k: Kit, long: number, o: Livery) { instead(k, () => hull(k, long), (g) => drawn(g, long, o)); }
export const parked = (k: Kit, p: V3, yaw: number, pitch: number, long: number, o: Livery) => placed(k, p, yaw, () => tram(k, long, o), { pitch });

const seats = (L: number) => { const out: V2[] = []; for (let z = -L + DOOR + 1; z < L - DOOR - 0.8; z += 1.35) for (const e of [-1, 1]) if ((Math.round(z * 7) + e) % 3) out.push([e, z]); return out; };
const posts = (long: number) => { const L = long / 2, n = Math.round((long - 2 * DOOR - 0.8) / 1.25); return Array.from({ length: n + 1 }, (_, i) => mix(-L + DOOR + 0.45, L - DOOR - 0.45, i / n)); };

/** For feet, bullets and the baked light. */
function hull(k: Kit, long: number) {
  const L = long / 2, t = 0.08, box = (s: SurfaceId, a: number, b: number, c: number, d: number, e: number, f: number, tint: number) => k.slab(s, a, b, c, d, e, f, { bevel: 0, tint });
  box("siding", -W, W, D - 0.12, D, -L, L, 0x9a8468); box("plating", -W + 0.1, W - 0.1, 0.12, D - 0.12, -L + 0.5, L - 0.5, 0x4a4644); box("zinc", -W, W, R - 0.12, R, -L, L, 0xc8c4bc);
  for (const e of [-1, 1]) { const a = e > 0 ? W - t : -W, b = a + t; box("enamel", a, b, D, SILL, -L + DOOR + 0.4, L - DOOR - 0.4, 0x8a5a50); box("enamel", a, b, HEAD, R - 0.12, -L + 0.12, L - 0.12, CREAM); for (const z of posts(long)) box("enamel", a, b, SILL, HEAD, z - 0.05, z + 0.05, CREAM); for (const g of [-1, 1]) box("enamel", a, b, D, HEAD, g > 0 ? L - 0.4 : -L, g > 0 ? L : -L + 0.4, 0x8a5a50); }
  for (const g of [-1, 1]) { const a = g > 0 ? L - t : -L, b = a + t; box("enamel", -W, W, D, 1.2, a, b, 0x8a5a50); box("enamel", -W, W, 2.35, R - 0.12, a, b, CREAM); for (const x of [-W + 0.06, 0, W - 0.06]) box("enamel", x - 0.05, x + 0.05, 1.2, 2.35, a, b, CREAM); }
  for (const [e, z] of seats(L)) { k.box("wood", e * 0.88, D, z, 0.7, 0.42, 0.42, { tint: 0xa87850, bevel: 0 }); k.box("wood", e * 0.88, D + 0.42, z - 0.19, 0.7, 0.42, 0.05, { tint: 0xb88860, bevel: 0 }); }
}

/** Seconds a tram stays awake after somebody has rung it. */
const AWAKE = 5.5;
/** The gong on the front, `z` along, on an arm that comes out from between the windows. A knock swings it. */
function gong(g: Kit, z: number, s: number) {
  const top = 2.09, mouth = 1.84, arm = paint("paint", IRON); beam(g, arm, [0, top + 0.05, z - s * 0.32], [0, top + 0.05, z + s * 0.05], 0.045, 0.05); beam(g, arm, [0, top - 0.17, z - s * 0.31], [0, top + 0.01, z - s * 0.12], 0.03, 0.03);
  return hung(g, [0, top, z], () => { lathe(g, "paint", [0, mouth, z], [[0, 0.1], [0.15, 0.004], [0.185, 0], [0.19, 0.012], [0.165, 0.05], [0.14, 0.11], [0.09, 0.165], [0.03, 0.185], [0.022, 0.25], [0, 0.25]], { seg: 14, tint: (_u, j) => rgb(j < 2 ? 0x5a4420 : j < 4 ? 0xf0c868 : 0xd8a848) }); lathe(g, "paint", [0, mouth - 0.035, z], [[0, 0], [0.028, 0.02], [0.028, 0.05], [0, 0.07]], { seg: 6, tint: 0x4a4440 }); }, { toll: "tram", weight: 0.55, most: 0.42 });
}

function drawn(g: Kit, long: number, o: Livery) {
  // what comes on when its bell is rung: the lamps on the ends, where it says it's going, and the lights inside one after another
  const bells: number[] = [], lights: Parameters<typeof machine>[2] = [], lit = (from: V3, wait: number, draw: () => void) => { for (const [a, b] of [[0, 0.16], [0.36, AWAKE - 0.8]] as const) lights.push(runs(from, draw, { wait: wait + a, secs: b })); };
  const L = long / 2, l = luck([0, 0, 0], long), m = L - DOOR - 0.4, cols = posts(long), wash = l(0, 90), bit = (s: SurfaceId, x: number, y: number, z: number, w: number, h: number, d: number, tint: number, more = {}) => g.box(s, x, y, z, w, h, d, { solid: false, bevel: 0, tint, ...more });
  // paint that has been out in the rain since it stopped: darker low down, chalky in patches, rust where it's wettest
  const worn = (hex: number, low = 0.5) => { const c = rgb(hex); return ([x, y, z]: V3): V3 => { const v = 0.82 + 0.36 * noise(z * 0.9 + wash, y * 1.7 + x), d = Math.max(0, 1 - (y - 0.2) / low) * (0.35 + 0.5 * noise(z * 2.3 + wash, 7)); return [mix(c[0] * v, 0.1, d), mix(c[1] * v, 0.06, d), mix(c[2] * v, 0.035, d)]; }; };
  /** A sheet that keeps one outline all along: points are [out from the middle, up]. */
  const sheet = (e: number, line: V2[], a: number, b: number, hex: number, s: SurfaceId = "paint", step = 1.1) => { const n = Math.max(1, Math.round((b - a) / step)), P = Array.from({ length: n + 1 }, (_, i) => { const z = e > 0 ? mix(b, a, i / n) : mix(a, b, i / n); return line.map(([x, y]): V3 => [e * x, y, z]); }), c = worn(hex); skin(g, s, P, { solid: false, soup: false, crease: 0.7, tint: (i, j) => c(P[i]![j]!) }); };
  const face = (e: number): Face => ({ k: g, side: e > 0 ? "x+" : "x-", at: e * W });

  // ---- floor, frame and wheels
  bit("siding", 0, D - 0.12, 0, 2 * W, 0.12, long, 0x9a8468); bit("plating", 0, 0.16, 0, 2 * W - 0.3, D - 0.28, long - 1.2, 0x3a3836);
  for (const c of [-L * 0.55 + 0.75, L * 0.55 - 0.75]) for (const e of [-1, 1]) { for (const z of [-0.75, 0.75]) lathe(g, "plating", [e * 1.04, 0.31, c + z], [[0.33, 0], [0.33, 0.05], [0.27, 0.07], [0.2, 0.04], [0.09, 0.05], [0, 0.1]], { seg: 12, yaw: (e * Math.PI) / 2, pitch: Math.PI / 2, tint: 0x6a5c52, from: 1 }); bit("plating", e * 1.13, 0.22, c, 0.06, 0.13, 2.1, 0x47413c); for (const z of [-0.3, 0, 0.3]) bit("plating", e * 1.17, 0.1, c + z, 0.05, 0.14, 0.12, 0x5a4a40); }

  // ---- sides
  for (const e of [-1, 1]) {
    sheet(e, [[1.2, 0.2], [1.285, 0.36], [W + 0.004, 0.5], [W + 0.004, SILL - 0.02]], -m, m, o.tint); // the panels are pinned on in lengths
    for (const z of cols.slice(1, -1)) flat(g, "paint", (e > 0 ? [[z + 0.012, 0.42], [z - 0.012, 0.42], [z - 0.012, SILL], [z + 0.012, SILL]] : [[z - 0.012, 0.42], [z + 0.012, 0.42], [z + 0.012, SILL], [z - 0.012, SILL]]).map(([q, y]): V3 => [e * (W + 0.007), y!, q!]), shade(o.tint, 0.45), false);
    for (const [y, h] of [[0.52, 0.018], [1.13, 0.03]] as const) flat(g, "paint", (e > 0 ? [[m, y], [-m, y], [-m, y + h], [m, y + h]] : [[-m, y], [m, y], [m, y + h], [-m, y + h]]).map(([q, v]): V3 => [e * (W + 0.009), v!, q!]), 0xd8b04a, false);
    // boards inside, and a rail to rest an elbow on
    flat(g, "wood", (e > 0 ? [[-m, D], [m, D], [m, SILL], [-m, SILL]] : [[m, D], [-m, D], [-m, SILL], [m, SILL]]).map(([q, y]): V3 => [e * (W - 0.07), y!, q!]), 0xb08a64, false); bit("wood", e * (W - 0.03), SILL - 0.03, 0, 0.12, 0.05, 2 * m, 0x9a6a48); for (const z of [-m, m]) bit("paint", e * (W - 0.039), D, z, 0.08, SILL - D, 0.05, shade(o.tint, 0.8));
    for (const z of cols) bit("paint", e * (W - 0.035), SILL, z, 0.075, HEAD - SILL, 0.085, near(l, CREAM, 0.05));
    // the corners of the windows are rounded at the top
    cols.slice(0, -1).forEach((a, i) => { const b = cols[i + 1]!; for (const [z, s] of [[a + 0.042, 1], [b - 0.042, -1]] as const) for (const x of [W + 0.002, W - 0.072]) { const q: V3[] = [[e * x, HEAD, z], [e * x, HEAD - 0.2, z], [e * x, HEAD - 0.06, z + s * 0.06], [e * x, HEAD, z + s * 0.2]]; turn(g, q, [x > W ? e : -e, 0, 0], CREAM); } });
    sheet(e, [[W + 0.004, HEAD], [W + 0.004, 2.8], [1.27, 2.92], [1.18, 3.01], [1.04, R]], -L + 0.04, L - 0.04, CREAM); flat(g, "wood", (e > 0 ? [[-L, HEAD], [L, HEAD], [L, R - 0.13], [-L, R - 0.13]] : [[L, HEAD], [-L, HEAD], [-L, R - 0.13], [L, R - 0.13]]).map(([q, y]): V3 => [e * (W - 0.07), y!, q!]), 0xc0a078, false); bit("paint", e * (W - 0.03), HEAD - 0.02, 0, 0.09, 0.045, long - 0.1, CREAM); bit("paint", e * (W + 0.02), 2.79, 0, 0.05, 0.025, long - 0.3, shade(CREAM, 0.6));
    // adverts over the windows, the line's name under them, and who's been past with a tin since
    o.ads.forEach((id, i) => { const u = (e > 0 ? 1 : -1) * (i ? -1 : 1) * L * 0.42; bit("wood", e * (W + 0.008), 2.44, u, 0.012, 0.35, 0.68, 0x5a4030); poster(face(e), id, u, 2.615, id === "sardine" || id === "soap" ? 0.1 : 0.115, 0.017); });
    write(g, "CROSSTOWN", [e * (W + 0.012), 0.83, 0], [0, 0, -e], [0, 1, 0], 0.2, 0xe0b850, { middle: true }); write(g, o.no, [e * (W + 0.012), 0.83, e * (m - 0.55)], [0, 0, -e], [0, 1, 0], 0.26, 0xe0b850, { middle: true });
    if (e > 0 === l.one(2)) mark(face(e), l.pick(["kwib", "snail", "toof", "glorp"]), -e * m * 0.55, 0.82, { wide: 1.2, tint: 0xf2efe6, strength: 0.85, out: 0.013 }); strip(face(e), "runoff", -m, m, 0.62, 0.62, { tint: 0x30261c, strength: 0.55, out: 0.011, slide: l(0, 5) });
    // ways in: a step on two brackets, and brass to pull yourself up by
    for (const s of [-1, 1]) { const z = s * (L - 0.4 - DOOR / 2); bit("tread", e * (W + 0.15), 0.15, z, 0.3, 0.04, 1.3, 0x7a746c); bit("plating", e * (W + 0.29), 0.13, z, 0.03, 0.08, 1.32, 0xb8a050); for (const q of [-0.5, 0.5]) beam(g, paint("plating", IRON), [e * (W + 0.26), 0.17, z + q], [e * (W - 0.1), 0.36, z + q], 0.05, 0.03); for (const q of [z - DOOR / 2 + 0.05, z + DOOR / 2 - 0.05]) { pole(g, paint("paint", BRASS), [e * (W - 0.02), 0.72, q], [e * (W - 0.02), 1.95, q], 0.017, false, 5); } bit("paint", e * (W - 0.04), D, s * (L - 0.2), 0.085, HEAD - D, 0.4, near(l, o.tint, 0.06)); }
  }

  // ---- ends, bowed a little
  const bow = (x: number) => 0.13 * (1 - (x / W) ** 2), across = [-1, -0.7, -0.35, 0, 0.35, 0.7, 1];
  for (const s of [-1, 1]) {
    const at = (x: number, y: number, out = 0): V3 => [x * W, y, s * (L + bow(x * W) + out)], order = s > 0 ? across : [...across].reverse(), arc = (ys: V2[], hex: number, low?: number) => { const P = order.map((x) => ys.map(([y, out]) => at(x, y, out))), c = worn(hex, low); skin(g, "paint", P, { solid: false, soup: false, crease: 0.6, tint: (i, j) => c(P[i]![j]!) }); };
    arc([[0.24, -0.06], [0.4, 0], [1.2, 0]], o.tint); arc([[1.1, 0.006], [1.13, 0.006]], 0xd8b04a, 0.01); arc([[1.2, 0.012], [1.26, 0.012], [1.27, -0.08]], CREAM); arc([[2.33, 0.004], [2.8, 0.004], [2.93, -0.05], [3.02, -0.18], [R, -0.4]], CREAM);
    flat(g, "wood", (s > 0 ? [[W, D], [-W, D], [-W, 1.2], [W, 1.2]] : [[-W, D], [W, D], [W, 1.2], [-W, 1.2]]).map(([x, y]): V3 => [x!, y!, s * (L - 0.08)]), 0xa88460, false); flat(g, "wood", (s > 0 ? [[W, 2.35], [-W, 2.35], [-W, 2.92], [W, 2.92]] : [[-W, 2.35], [W, 2.35], [W, 2.92], [-W, 2.92]]).map(([x, y]): V3 => [x!, y!, s * (L - 0.08)]), 0xc0a078, false); bit("paint", 0, 1.19, s * (L - 0.02), 2 * W, 0.03, 0.16, shade(CREAM, 0.8)); bit("paint", 0, 2.32, s * (L - 0.02), 2 * W, 0.03, 0.16, shade(CREAM, 0.8));
    for (const x of [-0.95, 0, 0.95]) { const p = at(x, 1.2, -0.05); bit("paint", p[0], 1.2, p[2], 0.08, 1.15, 0.09, CREAM); }
    // one lamp, long out, in a rim. Its wiper, its number and where it was off to
    const f = at(0, 0.78), put = { seg: 14, pitch: (s * Math.PI) / 2 }; lathe(g, "paint", [0, 0.78, f[2] - s * 0.01], [[0.17, 0], [0.17, 0.07], [0.135, 0.085]], { ...put, tint: 0x9a968a }); lathe(g, "lens", [0, 0.78, f[2] + s * 0.05], [[0.138, 0], [0.09, 0.035], [0, 0.05]], { ...put, tint: 0x9a9688 }); for (const x of [-0.72, 0.72]) { const q = at(x, 0.7, -0.01); lathe(g, "paint", q, [[0.06, 0], [0.055, 0.05], [0, 0.065]], { ...put, seg: 8, tint: x * s > 0 ? 0x8a2018 : 0xb87820 }); }
    bells.push(gong(g, s * (L + 0.42), s)); lit([0, 0.78, f[2] + s * 0.05], 0.05, () => lathe(g, "lampWarm", [0, 0.78, f[2] + s * 0.054], [[0.134, 0], [0.09, 0.037], [0, 0.052]], put));
    write(g, o.no, at(0.42, 0.78, 0.02), [s, 0, -s * 0.09], [0, 1, 0], 0.22, 0xe0b850, { middle: true }); beam(g, paint("paint", IRON), at(-0.18, 2.3, 0.02), at(-0.42, 1.75, 0.02), 0.012, 0.02);
    const b = at(0, 2.44); bit("paint", 0, 2.42, b[2] - s * 0.01, 1.3, 0.35, 0.1, shade(o.tint, 0.55)); bit("rubber", 0, 2.46, b[2] + s * 0.042, 1.2, 0.27, 0.004, 0x3a3a38); write(g, o.to, [0, 2.6, b[2] + s * 0.048], [s, 0, 0], [0, 1, 0], 0.17, 0xf0e8c8, { middle: true });
    lit([0, 2.595, b[2] + s * 0.05], 0.3, () => { bit("winWarm", 0, 2.455, b[2] + s * 0.058, 1.24, 0.28, 0.008, 0xffffff); write(g, o.wakes, [0, 2.595, b[2] + s * 0.066], [s, 0, 0], [0, 1, 0], 0.17, 0x1a1410, { middle: true, thick: 0.034 }); });
    limb(g, "plating", [-1, -0.6, 0, 0.6, 1].map((x) => at(x * 0.86, 0.24, 0.09)), () => 0.065, 6, { solid: false, soup: false, tint: 0x504a46 }); bit("plating", 0, 0.16, s * (L + 0.27), 0.1, 0.1, 0.3, 0x6a5a4c); lathe(g, "plating", [0, 0.13, s * (L + 0.42)], [[0.07, 0], [0.07, 0.16], [0, 0.16]], { seg: 7, tint: 0x6a5a4c });
  }

  // ---- the roof: flat for feet, with its canvas going at the seams
  { const n = Math.round(long / 1.5), tar = rgb(0x77766e), P = [-1.04, 0, 1.04].map((x) => Array.from({ length: n + 1 }, (_, i): V3 => [x, R + 0.002, mix(L - 0.3, -L + 0.3, i / n)])); skin(g, "paint", P, { solid: false, soup: false, tint: (i, j) => { const v = 0.7 + 0.6 * noise(i * 1.3 + wash, j * 0.8); return [tar[0] * v, tar[1] * v, tar[2] * v]; } }); for (let i = 1; i < n; i++) bit("paint", 0, R, mix(-L, L, i / n), 2.1, 0.006, 0.05, 0x55534c); }
  for (const z of [-L * 0.62, -L * 0.3, L * 0.34, L * 0.66]) { bit("paint", 0, R, z, 0.34, 0.09, 0.5, 0x8a887e); bit("paint", 0, R + 0.09, z, 0.42, 0.02, 0.58, 0x9c9a90); }
  bit("plating", 0, R, -0.8, 0.8, 0.05, 0.5, 0x55504a); for (const x of [-0.5, 0.5]) beam(g, paint("plating", 0x5a544e), [x * 0.6, R + 0.07, -0.8], [0, R + 1.25, 0.5], 0.045); beam(g, paint("plating", 0x6a6460), [-0.75, R + 1.25, 0.5], [0.75, R + 1.25, 0.5], 0.07, 0.03); for (const x of [-0.75, 0.75]) beam(g, paint("plating", 0x6a6460), [x, R + 1.24, 0.5], [x * 1.18, R + 1.08, 0.5], 0.06, 0.03); if (l.one(1)) bird(g, [0.45, R + 1.26, 0.5], l(0, 6), 1.4, 0x6a7078, 0x8a8f98);

  // ---- inside
  flat(g, "paint", [[-W, R - 0.125, -L], [W, R - 0.125, -L], [W, R - 0.125, L], [-W, R - 0.125, L]], 0xd8ceb4, false); pare(g, () => { for (const z of cols) bit("wood", 0, R - 0.17, z, 2 * W - 0.14, 0.05, 0.06, 0x9a7450); }, (_x, y) => y > 0.9);
  for (let i = 0; i < 3; i++) lathe(g, "lens", [0, R - 0.13, (i - 1) * L * 0.5], [[0.13, 0], [0.12, 0.05], [0, 0.11]], { seg: 9, pitch: Math.PI, tint: 0xb8b4a4 }); for (let i = 0; i < 3; i++) { const z = (i - 1) * L * 0.5; lit([0, R - 0.13, z], 0.5 + i * 0.22, () => lathe(g, "lampWarm", [0, R - 0.132, z], [[0.134, 0], [0.124, 0.054], [0, 0.114]], { seg: 9, pitch: Math.PI })); }
  machine(g, AWAKE, lights, { bells });
  const side = l.pick([-1, 1]); for (const e of [-0.5, 0.5]) { pole(g, paint("paint", BRASS), [e, 2.55, -L + 1.6], [e, 2.55, L - 1.6], 0.018, false, 5); for (let z = -L + 2.2; z < L - 1.8; z += 0.8) { if (l.one(7)) continue; const a = l(-0.12, 0.12), roll = l(-0.1, 0.1); hung(g, [e, 2.57, z], () => { bit("paint", e, 2.34, z, 0.035, 0.23, 0.012, 0x5a3c28, { pitch: a, roll }); bit("paint", e, 2.31, z + a * 0.11, 0.14, 0.03, 0.03, 0xc09060, { pitch: a, roll }); }, { light: true, weight: 0.4, most: 0.9 }); } }
  for (const [e, z] of seats(L)) seat(g, luck([e, 0, z], 8), e * 0.88, z);
  // what people left when they got off in a hurry
  for (let i = 0, n = Math.round(long); i < n; i++) { const x = l(-0.5, 0.5), z = l(-L + 0.5, L - 0.5), a = l(0, 6), c = Math.cos(a), s = Math.sin(a), [w, d] = l.one(3) ? [0.11, 0.15] : [0.018, 0.035], y = D + 0.004 + i * 0.0004; scrap(g, ([[-w, -d], [w, -d], [w, d], [-w, d]] as V2[]).map(([u, v]): V3 => [x + u * c - v * s, y, z + u * s + v * c]).reverse(), l.pick([0xe8e0cc, 0xd8a8a0, 0xc8d0b8])); }
  const last = seats(L); for (const [i, made] of [[1, "bag"], [Math.floor(last.length / 2), "mug"], [last.length - 2, "bottle"]] as const) { const [e, z] = last[i]!, p: V3 = [e * 0.95, D + 0.425, z + 0.02]; if (made === "mug") mug(g, p, l); else if (made === "bottle") bottle(g, [e * 0.7, D, z + 0.32], l, true); else satchel(g, p, side); }
}
/** A four-cornered patch, whichever way round its corners come. */
function turn(g: Kit, q: V3[], n: V3, tint: number) { for (const t of [[0, 1, 2], [0, 2, 3]]) { const [a, b, c] = t.map((i) => q[i]!) as [V3, V3, V3], ny = (b[2] - a[2]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[2] - a[2]), way = -ny * n[0]; g.poly("paint", way > 0 ? [a, b, c] : [a, c, b], n, (way > 0 ? [a, b, c] : [a, c, b]).map((p) => [p[2], p[1]]), tint, false, false); } }
/** Slats on two iron ends. One in five has lost a slat. */
function seat(g: Kit, l: Luck, x: number, z: number) {
  const gone = l.one(5) ? Math.floor(l(0, 4)) : -1, slat = (i: number, y: number, dz: number, h: number, d: number, pitch = 0) => { if (i !== gone) g.box("wood", x, y, z + dz, 0.68, h, d, { solid: false, bevel: 0, tint: near(l, 0xb88454, 0.13), pitch }); };
  pare(g, () => { [-0.09, 0.02, 0.13].forEach((dz, i) => slat(i, D + 0.395, dz, 0.025, 0.095)); [0.5, 0.64, 0.78].forEach((y, i) => slat(i + 3, D + y - 0.06, -0.19 - i * 0.012, 0.11, 0.022, -0.09)); for (const e of [-0.3, 0.3]) { g.box("paint", x + e, D, z + 0.13, 0.035, 0.4, 0.04, { solid: false, bevel: 0, tint: IRON }); g.box("paint", x + e, D, z - 0.17, 0.035, 0.84, 0.035, { solid: false, bevel: 0, tint: IRON, pitch: -0.05 }); g.box("paint", x + e, D + 0.36, z - 0.02, 0.03, 0.035, 0.32, { solid: false, bevel: 0, tint: IRON }); } }, under);
}
/** A school satchel: leather, two straps and brass buckles. */
export function satchel(g: Kit, p: V3, side: number, yaw = 0.3 * side) {
  placed(g, p, yaw, () => { const b = (x: number, y: number, z: number, w: number, h: number, d: number, tint: number, s: SurfaceId = "wood") => g.box(s, x, y, z, w, h, d, { solid: false, bevel: s === "wood" && w > 0.2 ? 0.012 : 0, tint }); b(0, 0, 0, 0.34, 0.25, 0.1, 0x8a4e2c); b(0, 0.09, 0.053, 0.345, 0.165, 0.012, 0x9a5a34); for (const x of [-0.1, 0.1]) { b(x, 0.04, 0.062, 0.028, 0.2, 0.006, 0x5a3018); b(x, 0.08, 0.067, 0.04, 0.03, 0.006, 0xc8a048, "paint"); } limb(g, "wood", [[-0.12, 0.25, 0], [-0.08, 0.31, 0], [0.08, 0.31, 0], [0.12, 0.25, 0]], () => 0.009, 4, { solid: false, soup: false, tint: 0x5a3018 }); });
}
