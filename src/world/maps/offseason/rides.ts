import type { Kit } from "../../kit";
import { bell } from "../../parts/bells";
import { beam, paint, pole, prism, unseen, type V2, type V3 } from "../../parts/forms";
import { instead, lathe, luck, near, seen } from "../../parts/hand";
import { mix, noise, rgb } from "../../parts/mesh";
import { duck, write } from "../../parts/odds";
import { place } from "../../parts/plan";
import { roundTower } from "../../parts/masonry";
import { aged, curve, disc, flat, pipe, sheet, shell, tub, wheel, words, wrapped } from "./shape";

const RED = 0xc8503c, CREAM = 0xf2e6cc, TEAL = 0x3f8f94, GOLD = 0xd8a43a, STEEL = 0x9aa0a4, DARK = 0x2a2c30, TAU = Math.PI * 2;
const plain = { solid: false } as const, bare = { solid: false, bevel: 0 } as const, UP: V3 = [0, 1, 0];

/** A bumper car with its pole up to the ceiling. The body stops at a crouched man's shoulder. */
export function dodgem(k: Kit, x: number, y: number, z: number, yaw: number, tint: number, ceiling: number) {
  place(k, { x, y, z, yaw }, () => {
    const l = luck([0, 0, 0], 3), indoors = ceiling > 2;
    instead(k, () => {
      k.box("rubber", 0, 0.08, 0, 1.36, 0.26, 2, { bevel: 0.1 }); k.box("paint", 0, 0.3, 0.42, 1.12, 0.42, 1.02, { tint, bevel: 0.14 }); k.box("paint", 0, 0.3, -0.72, 1.12, 0.66, 0.34, { tint, bevel: 0.1 });
      for (const e of [-1, 1]) k.box("paint", e * 0.5, 0.3, -0.2, 0.12, 0.34, 0.8, { tint, bevel: 0.03, ...plain }); k.box("cloth", 0, 0.42, -0.42, 0.86, 0.12, 0.34, { tint: DARK, ...plain });
    }, (g) => {
      // the rubber all round: a fat lip, rounded at the corners, with a white line worn off where it hits things
      const ring = Array.from({ length: 24 }, (_, i): V2 => { const a = -(i / 24) * TAU, c = Math.cos(a), s = Math.sin(a), q = (v: number, p: number) => Math.sign(v) * Math.abs(v) ** p; return [q(c, 0.42), q(s, 0.42)]; }), at = (off: number, h: number) => ([u, w]: V2): V3 => [u * (0.7 - off), h, w * (1.01 - off)];
      sheet(g, "rubber", ring.map((q) => ([[0.16, 0.05], [0.03, 0.09], [0, 0.2], [0.04, 0.3], [0.2, 0.335]] as V2[]).map(([o, h]) => at(o, h)(q))), ([a, h, b]) => { const f = 0.75 + 0.5 * noise(a * 3 + x, b * 3 + h * 4); return [f, f, f]; }, { closed: true });
      tub(g, "paint", { hw: 0.55, z0: -0.88, z1: 0.92, r: 0.34, y0: 0.31, top: (w) => (w > 0.1 ? 0.67 : w < -0.45 ? mix(0.62, 0.95, Math.min(1, (-0.45 - w) / 0.22)) : 0.62), dash: 0.12, crown: 0.77, floor: 0.36, body: aged(tint, 0.3, 0.3, 0.35), trim: CREAM, inside: 0x34363c });
      // bench, wheel, lamp
      const seat: V2[] = [[-0.1, 0.38], [-0.12, 0.52], [-0.46, 0.5], [-0.6, 0.56], [-0.7, 0.88], [-0.76, 0.9]]; for (let i = 0; i < 4; i++) { const u0 = -0.4 + i * 0.2, tone = rgb(i % 2 ? 0x8a2c28 : 0xb8b0a0); sheet(g, "cloth", [u0, u0 + 0.2].map((u) => seat.map(([w, h]): V3 => [u, h, w])), () => tone); }
      pipe(g, "enamel", [[0, 0.6, 0.2], [0, 0.78, -0.06]], [1, 0, 0], 0.022, STEEL, { seg: 5 }); const way: V3 = [0, 0.57, -0.82]; wheel(g, "rubber", [0, 0.79, -0.075], way, 0.16, 0.018, DARK, 13, 4); disc(g, "enamel", [0, 0.795, -0.085], way, 0.05, GOLD, 8); for (const a of [0.5, 2.6, 4.7]) beam(g, paint("enamel", STEEL), [0, 0.79, -0.075], [Math.cos(a) * 0.15, 0.79 + Math.sin(a) * 0.12, -0.075 + Math.sin(a) * 0.09], 0.02, 0.008);
      lathe(g, "enamel", [0, 0.56, 0.86], [[0.05, 0], [0.11, 0.05], [0.115, 0.113]], { seg: 11, pitch: Math.PI / 2, tint: 0xd8dcdc }); disc(g, indoors ? "lampWarm" : "pane", [0, 0.56, 0.973], [0, 0, 1], 0.09, indoors ? 0xffffff : 0xc8d0d0, 12);
      const n = String(Math.floor(l(1, 8))).replace("6", "9"); disc(g, "paint", [0, 0.66, -0.886], [0, 0, -1], 0.15, CREAM, 14); write(g, n, [0, 0.66, -0.892], [-1, 0, 0], UP, 0.2, DARK, { middle: true, thick: 0.035 }); for (const e of [-1, 1]) flat(g, "paint", [e * 0.557, 0.5, 0.05], [0, 0, -e], UP, [[-0.5, -0.03], [0.55, -0.03], [0.62, 0.03], [-0.38, 0.03]], CREAM);
      // the pole, its spring, and the brush that runs along the mesh
      g.cyl("enamel", 0, 0.88, -0.78, 0.05, 0.022, 0.14, 8, { tint: DARK, caps: false }); g.cyl("enamel", 0, 1, -0.78, 0.022, 0.022, indoors ? ceiling - 1.02 : 0.55, 6, { tint: STEEL, caps: false }); if (indoors) { for (let i = 0; i < 4; i++) g.cyl("enamel", 0, ceiling - 0.5 + i * 0.07, -0.78, 0.04, 0.04, 0.03, 7, { tint: 0x6a5a48, caps: false }); g.box("enamel", 0, ceiling - 0.035, -0.78, 0.07, 0.03, 0.26, { ...bare, tint: 0xb87a4a }); } else beam(g, paint("enamel", STEEL), [0, 1.54, -0.78], [0.26, 1.42, -0.9], 0.03);
    });
  });
}

const WARES = ["flowers", "spots", "zigzag"] as const;
/** One cup, big enough to hide in. The gap in its side is at `turn`. */
function teacup(k: Kit, cx: number, q: number, cz: number, tint: number, turn: number, i: number, wet: boolean) {
  instead(k, () => {
    k.cyl("paint", cx, q, cz, 1.4, 1.5, 0.07, 18, { tint: CREAM });
    for (let j = 1; j < 12; j++) { const a = (j / 12) * TAU + turn; k.box("paint", cx + Math.cos(a) * 1.04, q + 0.07, cz + Math.sin(a) * 1.04, 0.09, 0.95, 0.6, { yaw: -a, tint, bevel: 0.02 }); k.box("paint", cx + Math.cos(a) * 1.045, q + 0.98, cz + Math.sin(a) * 1.045, 0.13, 0.07, 0.62, { yaw: -a, tint: GOLD, bevel: 0.02, ...plain }); }
  }, (g) => {
    const c: V3 = [cx, q, cz], a0 = turn + 0.285, a1 = turn + TAU - 0.285, trim = tint === CREAM ? RED : CREAM, l = luck(c), r = (h: number) => (h < 0.3 ? mix(0.9, 1.0, (h - 0.12) / 0.18) : h < 0.55 ? mix(1.0, 1.055, (h - 0.3) / 0.25) : mix(1.055, 1.085, (h - 0.55) / 0.41));
    shell(g, "paint", c, [[1.42, 0.02], [1.49, 0.085], [1.45, 0.09], [1.24, 0.06]], aged(CREAM, q, 0.16, 0.7), 26); shell(g, "paint", c, [[1.24, 0.06], [1.18, 0.072]], GOLD, 26); shell(g, "paint", c, [[1.18, 0.072], [0.84, 0.076]], aged(CREAM, q, 0.16, 0.7), 26); disc(g, "paint", [cx, q + 0.077, cz], UP, 0.86, 0xb4ab92, 20);
    shell(g, "paint", c, [[0.9, 0.078], [0.9, 0.12], [1.0, 0.3], [1.055, 0.55], [1.085, 0.96]], aged(tint, q, 0.5), 26, a0, a1);
    shell(g, "paint", c, [[1.085, 0.96], [1.12, 1.015], [1.06, 1.058], [1.015, 1.0]], aged(GOLD, q, 0.2), 26, a0, a1); shell(g, "paint", c, [[1.015, 1.0], [0.965, 0.44]], aged(CREAM, q + 0.4, 0.4), 26, a0, a1);
    // the bench inside, and its buttons
    shell(g, "rubber", c, [[0.97, 0.45], [0.74, 0.47], [0.68, 0.43]], 0x8a4438, 22, a0, a1); shell(g, "paint", c, [[0.68, 0.43], [0.7, 0.08]], aged(near(l, tint), q, 0.3), 22, a0, a1);
    // where the side stops for the door
    for (const [a, e] of [[a0, -1], [a1, 1]] as const) { const R: V3 = [Math.cos(a), 0, Math.sin(a)], n: V3 = [-Math.sin(a) * e, 0, Math.cos(a) * e]; for (const [m, o] of [[[[0.965, 0.44], [0.86, 0.08], [0.9, 0.08], [1.0, 0.3], [1.055, 0.55]], GOLD], [[[1.015, 1.0], [0.965, 0.44], [1.055, 0.55], [1.085, 0.96], [1.11, 1.0], [1.05, 1.055]], GOLD], [[[0.68, 0.08], [0.88, 0.08], [0.97, 0.45], [0.68, 0.45]], tint]] as [V2[], number][]) { const P = m.map(([u, h]): V3 => [cx + R[0] * u, q + h, cz + R[2] * u]); g.poly("paint", e > 0 ? P : P.reverse(), n, P.map((p): V2 => [p[0], p[1]]), o, false, false); } }
    // the pattern on the china
    const spot = (a: number, h: number, out = 0.013): V3 => { const k2 = r(h) + out; return [cx + Math.cos(a) * k2, q + h, cz + Math.sin(a) * k2]; }, bit = (pts: V2[], hex: number, out?: number) => { const m = pts.reduce((v, p) => v + p[0], 0) / pts.length; g.poly("paint", pts.map(([a, h]) => spot(a, h, out)), [Math.cos(m), 0, Math.sin(m)], pts, hex, false, false); }, kind = WARES[i % 3]!, far = turn + Math.PI;
    const n = kind === "zigzag" ? 22 : 9; for (let j = 0; j < n; j++) { const a = mix(a1 - 0.2, a0 + 0.2, j / (n - 1)); if (kind !== "zigzag" && Math.abs(a - far) < 0.2) continue;
      if (kind === "zigzag") { const d = (a1 - a0 - 0.4) / (n - 1) / 2; bit([[a + d, 0.5], [a - d, 0.5], [a, 0.7]], trim); bit([[a + d, 0.38], [a, 0.31], [a - d, 0.38], [a, 0.45]], GOLD); }
      else if (kind === "spots") for (const [da, h, s] of [[0, 0.68, 0.075], [0.17, 0.42, 0.05]] as const) bit(Array.from({ length: 9 }, (_, m): V2 => { const t = (-m / 9) * TAU; return [a + da + (Math.cos(t) * s) / 1.06, h + Math.sin(t) * s]; }), trim);
      else { const hex = j % 2 ? 0xd8584a : 0xe8b0a0; for (let m = 0; m < 5; m++) { const t = (m / 5) * TAU + j, P = (w: number, s: number): V2 => [a - (Math.cos(w) * s) / 1.06, 0.6 + Math.sin(w) * s]; bit([P(t, 0.02), P(t - 0.45, 0.075), P(t, 0.115), P(t + 0.45, 0.075)], trim === CREAM ? CREAM : hex); } bit(Array.from({ length: 6 }, (_, m): V2 => { const t = (-m / 6) * TAU; return [a + (Math.cos(t) * 0.03) / 1.06, 0.6 + Math.sin(t) * 0.03]; }), GOLD, 0.018); bit([[a + 0.02, 0.46], [a - 0.06, 0.34], [a - 0.1, 0.4]], 0x4a7a48); }
    }
    // a handle you could get your whole arm through
    const R = Math.cos(far), S = Math.sin(far), curl = ([[0.97, 0.8], [1.22, 0.92], [1.42, 0.92], [1.55, 0.8], [1.57, 0.62], [1.47, 0.44], [1.24, 0.31], [0.95, 0.31]] as V2[]).map(([u, h]): V3 => [cx + R * u, q + h, cz + S * u]); pipe(g, "paint", curve(curl), [-S, 0, R], (t) => 0.05 + 0.025 * Math.abs(t * 2 - 1), aged(tint, q, 0.4), { seg: 6, flat: 1.35 });
    // the wheel you turn yourself sick with
    g.cyl("enamel", cx, q + 0.08, cz, 0.13, 0.055, 0.12, 10, { tint: STEEL, caps: false }); g.cyl("enamel", cx, q + 0.2, cz, 0.045, 0.045, 0.46, 8, { tint: STEEL, caps: false }); wheel(g, "paint", [cx, q + 0.69, cz], UP, 0.31, 0.026, GOLD, 16, 5); lathe(g, "paint", [cx, q + 0.65, cz], [[0.09, 0], [0.09, 0.04], [0, 0.07]], { seg: 10, tint: tint }); for (let m = 0; m < 4; m++) { const a = (m / 4) * TAU + turn * 3; beam(g, paint("paint", GOLD), [cx, q + 0.68, cz], [cx + Math.cos(a) * 0.3, q + 0.69, cz + Math.sin(a) * 0.3], 0.04, 0.018); }
    if (wet) { disc(g, "water", [cx, q + 0.36, cz], UP, 0.7, 0xffe8a8, 16); duck(g, [cx + 0.42, q + 0.36, cz + 0.1], turn, 1.8); } else for (let m = 0; m < 5; m++) { const a = l(0, TAU), u = l(0.2, 0.6), w = l(0, TAU), p: V3 = [cx + Math.cos(a) * u, q + 0.088, cz + Math.sin(a) * u]; flat(g, "cloth", p, [Math.cos(w), 0, Math.sin(w)], [Math.sin(w), 0.1, -Math.cos(w)], [[-0.06, 0], [0, -0.035], [0.07, 0], [0, 0.035]], l.pick([0xc8782c, 0xd8a83a, 0x8a4a28])); }
  });
}
/** Teacups on a round deck. You can duck in any of them. */
export function teacups(k: Kit, x: number, y: number, z: number, tints: readonly number[], say = "TEA") {
  k.cyl("siding", x, y - 0.2, z, 5.6, 5.5, 0.38, 24, { tint: 0xc8bca4 }); k.cyl("paint", x, y - 0.1, z, 5.68, 5.6, 0.2, 24, { ...plain, tint: tints[0]! });
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + 0.5; teacup(k, x + Math.cos(a) * 3.6, y + 0.18, z + Math.sin(a) * 3.6, tints[i % tints.length]!, a + 2.4 + i, i, i === 3); }
  // the pot in the middle
  instead(k, () => { k.cyl("paint", x, y + 0.18, z, 0.9, 1.15, 0.8, 16, { tint: CREAM }); k.cyl("paint", x, y + 0.98, z, 1.15, 0.6, 0.8, 16, { tint: CREAM }); k.cyl("paint", x, y + 1.78, z, 0.66, 0.5, 0.14, 16, { tint: tints[0]! }); }, (g) => {
    const c: V3 = [x, y, z], body: V2[] = [[0.84, 0.18], [0.86, 0.25], [0.92, 0.29], [1.04, 0.5], [1.12, 0.78], [1.11, 1.05], [1.0, 1.36], [0.82, 1.63], [0.66, 1.76]], old = aged(CREAM, y + 0.18, 0.7), hue = tints[0]!, r = (h: number) => { for (let i = 1; i < body.length; i++) if (h <= body[i]![1]) return mix(body[i - 1]![0], body[i]![0], (h - body[i - 1]![1]) / (body[i]![1] - body[i - 1]![1])); return 0.66; };
    shell(g, "paint", c, body, old, 32); shell(g, "paint", c, [[0.66, 1.76], [0.72, 1.79], [0.71, 1.84], [0.64, 1.85]], GOLD, 24); shell(g, "paint", c, [[0.64, 1.84], [0.56, 1.95], [0.34, 2.03], [0.1, 2.06]], aged(hue, y, 1), 24); lathe(g, "paint", [x, y + 2.05, z], [[0.09, 0], [0.06, 0.05], [0.13, 0.13], [0.15, 0.2], [0.1, 0.29], [0, 0.32]], { seg: 14, tint: GOLD });
    for (const h of [0.36, 1.42]) shell(g, "paint", c, [[r(h) + 0.006, h], [r(h + 0.07) + 0.006, h + 0.07]], hue, 32); for (const a of [Math.PI / 2, -Math.PI / 2]) wrapped(g, say, c, r, a, 0.74, 0.36, hue);
    pipe(g, "paint", curve([[x + 0.98, y + 0.62, z], [x + 1.26, y + 0.7, z], [x + 1.46, y + 0.92, z], [x + 1.56, y + 1.2, z], [x + 1.68, y + 1.44, z], [x + 1.86, y + 1.6, z]]), [0, 0, 1], (t) => mix(0.24, 0.1, t ** 0.7), old, { seg: 10 }); disc(g, "rubber", [x + 1.86, y + 1.6, z], [0.75, 0.66, 0], 0.1, DARK, 10); wheel(g, "paint", [x + 1.86, y + 1.6, z], [0.75, 0.66, 0], 0.1, 0.02, GOLD, 12, 5);
    pipe(g, "paint", curve(([[-0.78, 1.4], [-1.2, 1.55], [-1.5, 1.5], [-1.68, 1.26], [-1.66, 0.96], [-1.46, 0.7], [-1.2, 0.58], [-1.0, 0.6]] as V2[]).map(([u, h]): V3 => [x + u, y + h, z])), [0, 0, 1], 0.085, aged(hue, y, 0.8), { seg: 8, flat: 1.2 });
  });
}

/** Helter-skelter: a tower with stairs inside, and a chute round it that's just as good going up. Returns the gaps at the top. */
export function helter(k: Kit, x: number, y: number, z: number, high: number, tints: readonly [number, number], land: (x: number, z: number) => number = () => y) {
  const r = 3.1, gaps = roundTower(k, x, y, z, r, high, { m: paint("siding", tints[0]), trim: paint("paint", tints[1]) });
  // stripes winding up it, then the chute itself, out from the top and down to a mat at the foot
  const R = r + 0.95, turns = 1.12, n = 30, start = 0.35, at = (t: number, q: number, up = 0): V3 => { const a = start + t * turns * TAU; return [x + Math.cos(a) * q, y + 0.12 + (high - 0.15) * t + up, z + Math.sin(a) * q]; };
  unseen(k, () => { for (let i = 0; i < n; i++) { beam(k, paint("siding", 0xd0b488), at(i / n, R), at((i + 1.06) / n, R), 1.35, 0.12, true); beam(k, paint("paint", tints[1]), at(i / n, R + 0.68, 0.32), at((i + 1.06) / n, R + 0.68, 0.32), 0.07, 0.4); } });
  seen(k, (g) => {
    const M = 52, top = 1 + 0.06 / n, band = (s: "paint" | "siding", line: V2[], t: (i: number, j: number, p: V3) => V3) => { for (let i = 0; i < 1; i++) { const P = Array.from({ length: M + 1 }, (_, m) => line.map(([o, up]) => at(top * (1 - m / M), R + o, up))), tone = new Map<V3, V3>(); P.forEach((c, m) => c.forEach((p, j) => tone.set(p, t(m, j, p)))); sheet(g, s, P, (p) => tone.get(p)!); } };
    const slide = rgb(0xe0c498), under = aged(0xb09468, y, 3), side = aged(tints[1], y, 2.5, 0.5), pale = aged(CREAM, y, 2.5, 0.5);
    band("siding", [[-0.69, -0.07], [0.7, -0.07]], (_i, _j, p) => under(p)); band("siding", [[0.44, 0.066], [0.1, 0.062], [-0.25, 0.062], [-0.54, 0.066]], (i, j, p) => { const f = (j === 1 || j === 2 ? 1.12 : 0.8) * (0.85 + 0.25 * noise(i * 0.35, j * 2)) * (0.75 + 0.25 * Math.min(1, (p[1] - y) / 2)); return [slide[0] * f, slide[1] * f, slide[2] * f]; });
    // the outer wall in stripes, each its own piece of sheet so the colours meet in a line, then the padded edge on it and a lip on the inside
    for (let c = 0; c < 26; c++) { const P = Array.from({ length: 3 }, (_, m) => ([[0.62, -0.08], [0.72, -0.05], [0.735, 0.46]] as V2[]).map(([o, up]) => at(top * (1 - (c + m / 2) / 26), R + o, up))); sheet(g, "paint", P, c % 2 ? side : pale); }
    band("paint", [[0.735, 0.46], [0.755, 0.5], [0.72, 0.545], [0.665, 0.54], [0.64, 0.49]], (_i, _j, p) => side(p)); band("paint", [[0.64, 0.49], [0.62, 0.24], [0.55, 0.11], [0.44, 0.066]], (_i, _j, p) => pale(p)); band("paint", [[-0.54, 0.066], [-0.6, 0.15], [-0.66, 0.17], [-0.7, 0.12], [-0.69, -0.07]], (_i, _j, p) => side(p));
    for (const [t, e] of [[0, -1], [top, 1]] as const) { const a = start + t * turns * TAU, d: V3 = [-Math.sin(a) * e, 0, Math.cos(a) * e]; for (const f of [[[-0.69, -0.07], [0.72, -0.07], [0.72, 0.066], [-0.69, 0.066]], [[0.58, 0.066], [0.73, 0.066], [0.735, 0.5], [0.64, 0.5]]] as V2[][]) { const P = f.map(([o, up]) => at(t, R + o, up)); g.poly("paint", e > 0 ? P : P.reverse(), d, P.map((p): V2 => [p[0] + p[2], p[1]]), tints[1], false, false); } }
  });
  const m = paint("wood", 0xb09878); for (let i = 0; i < n; i += 3) {
    const h = at(i / n, 0)[1] - y, c = at(i / n, R + 0.3, -0.12); if (h > 1.2 && i % 6 === 0) { const foot = Math.min(y, land(c[0], c[2])); pole(k, m, [c[0], foot - 0.1, c[2]], c, 0.09, true); seen(k, (g) => lathe(g, "concrete", [c[0], foot - 0.06, c[2]], [[0.2, 0], [0.18, 0.14], [0.09, 0.17]], { seg: 9, tint: 0xc8c0b4 })); }
    if (h > 0.45) seen(k, (g) => { beam(g, m, at(i / n, r - 0.1, -0.13), at(i / n, R + 0.66, -0.13), 0.12, 0.13); beam(g, m, at(i / n, R + 0.4, -0.18), at(i / n, r - 0.08, Math.max(-1.25, 0.1 - h)), 0.1, 0.1); });
  }
  k.box("cloth", at(0, R)[0], y + 0.01, at(0, R)[2] - 1.3, 1.8, 0.06, 1.6, { tint: tints[1], ...plain });
  // the roof over the top deck: poles and a striped cone, open all round
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.26; pole(k, paint("paint", tints[1]), [x + Math.cos(a) * (r - 0.35), y + high, z + Math.sin(a) * (r - 0.35)], [x + Math.cos(a) * (r - 0.35), y + high + 3, z + Math.sin(a) * (r - 0.35)], 0.06, true); }
  for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, b = ((i + 1) / 12) * TAU, P = (t: number, q: number, h: number): V3 => [x + Math.cos(t) * q, y + high + h, z + Math.sin(t) * q], tint = i % 2 ? tints[1] : CREAM; k.drape(P(a, r + 0.3, 2.9), P(b, r + 0.3, 2.9), P(b, 0.05, 4.9), P(a, 0.05, 4.9), 0, [tint]); seen(k, (g) => { const Q = [P(b, r + 0.31, 2.92), P((a + b) / 2, r + 0.36, 2.5), P(a, r + 0.31, 2.92)]; g.poly("cloth", Q, [Math.cos((a + b) / 2), 0, Math.sin((a + b) / 2)], [[1, 0], [0.5, 0.5], [0, 0]], i % 2 ? CREAM : tints[1], false, false); }); }
  pole(k, paint("wood", 0xb09878), [x, y + high + 4.6, z], [x, y + high + 6.4, z], 0.04); k.drape([x, y + high + 6.3, z], [x, y + high + 5.7, z], [x + 1.3, y + high + 5.7, z + 0.2], [x + 1.3, y + high + 6.2, z + 0.2], 0.06, [tints[1]]);
  return gaps;
}

/** Swing chairs, all hung up for the winter. A drum to run round, the size of a carousel. */
export function swings(k: Kit, x: number, y: number, z: number) {
  const R = 4.4, n = 12, P = (a: number, q: number, h: number): V3 => [x + Math.cos(a) * q, y + h, z + Math.sin(a) * q];
  k.cyl("siding", x, y - 0.1, z, R + 0.1, R, 0.42, 24, { tint: 0xc8bca4 }); k.cyl("paint", x, y, z, R + 0.16, R + 0.1, 0.26, 24, { ...plain, tint: TEAL });
  k.cyl("paint", x, y + 0.3, z, 1.5, 1.35, 3.6, 16, { tint: CREAM });
  for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * TAU, b = ((i + 1) / (n * 2)) * TAU; k.drape(P(a, R + 0.4, 3.9), P(b, R + 0.4, 3.9), P(b, 0.4, 5), P(a, 0.4, 5), 0, [i % 2 ? TEAL : CREAM]); k.poly("paint", [P(b, R + 0.4, 3.45), P(a, R + 0.4, 3.45), P(a, R + 0.4, 3.92), P(b, R + 0.4, 3.92)], [Math.cos((a + b) / 2), 0, Math.sin((a + b) / 2)], [[0, 0], [1, 0], [1, 0.5], [0, 0.5]], i % 2 ? CREAM : GOLD, false); }
  k.cyl("siding", x, y + 3.8, z, R + 0.36, R + 0.36, 0.08, 24, { tint: 0xe0d4b8 }); k.dome("paint", x, y + 5, z, 0.4, 1.3, GOLD, false);
  seen(k, (g) => {
    // ribbons painted up the drum, and a rail round its foot
    const skinR = (h: number) => mix(1.47, 1.33, (h - 0.3) / 3.6); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU, tone = aged(i % 2 ? TEAL : GOLD, y + 0.3, 1.2); sheet(g, "paint", [0.17, 0, -0.17].map((e) => Array.from({ length: 8 }, (_, j) => { const h = mix(0.32, 3.78, j / 7); return P(a + j * 0.11 + e, skinR(h) + 0.012, h); })), tone); }
    shell(g, "paint", [x, y, z], [[1.62, 0.32], [1.62, 0.5], [1.55, 0.56], [1.46, 0.57]], aged(RED, y + 0.3, 0.4), 28); shell(g, "paint", [x, y, z], [[1.36, 3.5], [1.52, 3.6], [1.52, 3.8]], GOLD, 24);
    // points of board hung round the edge of the canopy
    for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * TAU, b = ((i + 1) / (n * 2)) * TAU, m = (a + b) / 2, d: V3 = [Math.cos(m), 0, Math.sin(m)], Q = [P(b, R + 0.4, 3.46), P(mix(a, b, 0.7), R + 0.39, 3.26), P(mix(a, b, 0.3), R + 0.39, 3.26), P(a, R + 0.4, 3.46)]; for (const f of [1, -1]) g.poly("paint", f > 0 ? Q : [...Q].reverse(), [d[0] * f, 0, d[2] * f], Q.map((p): V2 => [p[0] + p[2], p[1]]), i % 2 ? CREAM : GOLD, false, false); disc(g, "paint", P(m, R + 0.405, 3.68), d, 0.07, i % 2 ? RED : TEAL, 7); }
  });
  for (let i = 0; i < n; i++) {
    if (i === 4 || i === 9) continue; const a = (i / n) * TAU, q = i % 2 ? 3.7 : 2.7, s = 0.95 + (i % 3) * 0.04, tint = [RED, TEAL, GOLD][i % 3]!;
    seen(k, (g) => {
      const c = P(a, q, s), o: V3 = [Math.cos(a), 0, Math.sin(a)], t: V3 = [-o[2], 0, o[0]], at = (u: number, h: number, f: number): V3 => [c[0] + t[0] * u + o[0] * f, c[1] + h, c[2] + t[2] * u + o[2] * f], hue = aged(tint, c[1], 0.3, 0.3);
      // one bent sheet for seat and back, its edge turned over, and a slot to hold it by
      const line: V2[] = [[-0.25, -0.05], [-0.23, 0], [0, -0.02], [0.17, 0.01], [0.24, 0.1], [0.27, 0.36], [0.3, 0.42]], S = [-0.22, 0, 0.22].map((u) => line.map(([f, h]) => at(u, h - (u ? 0 : 0.015), f))); sheet(g, "paint", S, hue, { flip: true }); sheet(g, "paint", S, hue);
      for (const e of [-1, 1]) { const u = e * 0.235; pipe(g, "enamel", [at(u, 0, -0.2), at(u, 0.2, -0.21), at(u, 0.25, -0.12), at(u, 0.25, 0.24)], t, 0.014, STEEL, { seg: 4 }); for (const f of [-0.14, 0.2]) { const p = at(u, 0.25, f), up = P(a, q + f * 0.35, 3.8), b: V3 = [up[0] + t[0] * u * 0.8, up[1], up[2] + t[2] * u * 0.8]; pipe(g, "enamel", [p, b], t, 0.0075, 0x6a6e72, { seg: 3 }); } }
      pipe(g, "enamel", [at(-0.235, 0.2, -0.21), at(-0.1, 0.14, -0.27), at(0.1, 0.14, -0.27), at(0.235, 0.2, -0.21)], [0, 1, 0], 0.01, STEEL, { seg: 3 });
    });
  }
}

/** Half a tree with seats in it. */
export function logBoat(k: Kit, p: V3, yaw: number, pitch = 0) {
  const c = Math.cos(yaw), s = Math.sin(yaw), at = (u: number, v: number, w: number): V3 => { const h = v * Math.cos(pitch) - w * Math.sin(pitch), f = w * Math.cos(pitch) + v * Math.sin(pitch); return [p[0] + u * c + f * s, p[1] + h, p[2] - u * s + f * c]; };
  instead(k, () => { pole(k, paint("bark", 0xc89a6a), at(0, 0.5, -1.5), at(0, 0.5, 1.5), 0.55, true, 12); pole(k, paint("wood", 0xe0b888), at(0, 0.5, -1.52), at(0, 0.5, 1.52), 0.47, false, 12); }, (g) => {
    const l = luck(p, 5), O = at(0, 0, 0), way = (u: number, v: number, w: number): V3 => { const q = at(u, v, w); return [q[0] - O[0], q[1] - O[1], q[2] - O[2]]; }, seed = l(0, 40), RIM = 0.72, from = Math.PI / 2 + RIM, to = Math.PI * 2.5 - RIM, N = 15, W = [-1.531, -0.9, -0.3, 0.3, 0.9, 1.531];
    const bark = rgb(0xd0a070), moss = rgb(0x8a9a58), inner = rgb(0xd8b080);
    // bark, lumpy, with the damp in it underneath; then the sawn edge and the hollow
    sheet(g, "bark", Array.from({ length: N + 1 }, (_, i) => { const a = mix(from, to, i / N); return W.map((w, j): V3 => { const r = 0.525 * (1 - 0.05 * (noise(i * 0.9 + seed, j * 1.3) - 0.2) * (i % N ? 1 : 0)); return at(Math.cos(a) * r, 0.5 + Math.sin(a) * r, w); }); }), (q) => { const t = noise(q[0] * 1.6 + seed, q[2] * 1.6 + q[1]) * 1.3 - 0.35, m = Math.max(0, Math.min(1, t)); return [0, 1, 2].map((e) => mix(bark[e]!, moss[e]! * 0.7, m)) as V3; });
    const rim: V2 = [Math.cos(Math.PI / 2 - RIM) * 0.525, 0.5 + Math.sin(Math.PI / 2 - RIM) * 0.525], hollow: V2[] = [rim, [rim[0] - 0.05, rim[1] + 0.012], [rim[0] - 0.07, 0.74], [rim[0] - 0.12, 0.66], [-rim[0] + 0.12, 0.66], [-rim[0] + 0.07, 0.74], [-rim[0] + 0.05, rim[1] + 0.012], [-rim[0], rim[1]]];
    sheet(g, "wood", hollow.map(([u, v]) => [-1.42, 0, 1.42].map((w) => at(u, v, w))), (q) => { const f = 0.7 + 0.5 * noise(q[0] * 3 + seed, q[2] * 3); return [inner[0] * f, inner[1] * f, inner[2] * f]; });
    // sawn ends: years, a split, and a coat of varnish that didn't last
    const rings: [number, number][] = [[0.522, 0x8a6844], [0.485, 0xe8c494], [0.4, 0xcfa06c], [0.36, 0xe4bc8a], [0.26, 0xc89560], [0.22, 0xdcb07c], [0.11, 0xb8824e]]; for (const e of [-1, 1]) { rings.forEach(([r, hex], j) => disc(g, "paint", at(0.02 * (j / 6), 0.5 + 0.015 * j * 0.4, e * (1.53 + j * 0.0022)), way(0, 0, e), r, near(l, hex, 0.05), j < 3 ? 18 : 12)); flat(g, "rubber", at(0, 0.5, e * 1.549), way(e, 0, 0), way(0, 1, 0), [[-0.02, 0], [0.03, -0.02], [0.3, 0.2], [0.42, 0.24], [0.28, 0.22]], 0x4a3828); sheet(g, "bark", Array.from({ length: 6 }, (_, i) => { const a = Math.PI / 2 + mix(-RIM, RIM, i / 5) ; return (e > 0 ? [1.4, 1.531] : [-1.531, -1.4]).map((w) => at(Math.cos(a) * 0.522, 0.5 + Math.sin(a) * 0.522, w)); }), 0xc89868); disc(g, "wood", at(0, 0.5, e * 1.4), way(0, 0, -e), 0.52, 0xc89c6c, 18); }
    // two to a log: seat, padded back, and a bar to hold
    for (const w of [-0.75, 0.35]) { const b = at(0, 0.86, w + 0.02), d = at(0, 1.02, w - 0.4), h = at(0, 1.04, w - 0.345), box = { yaw, pitch: -pitch, solid: false } as const; g.box("rubber", ...b, 0.56, 0.12, 0.56, { ...box, tint: 0x7a3a30, bevel: 0.04 }); g.box("wood", d[0], d[1] - 0.02, d[2], 0.7, 0.4, 0.07, { ...box, tint: 0xc09060, bevel: 0.02 }); g.box("rubber", h[0], h[1], h[2], 0.54, 0.26, 0.06, { ...box, tint: 0x7a3a30, bevel: 0.025 }); pipe(g, "enamel", [at(-0.3, 0.86, w + 0.44), at(-0.28, 1.08, w + 0.42), at(0.28, 1.08, w + 0.42), at(0.3, 0.86, w + 0.44)], way(0, 0, 1), 0.022, 0xc8b070, { seg: 5 }); }
    // iron bands round it, a buffer on the nose, and which one it is
    for (const w of [-1.15, 1.15]) sheet(g, "enamel", Array.from({ length: 13 }, (_, i) => { const a = mix(from + 0.02, to - 0.02, i / 12); return [-0.035, 0.035].map((o) => at(Math.cos(a) * 0.548, 0.5 + Math.sin(a) * 0.548, w + o)); }), 0x6a5c50);
    const num = l.pick(["1", "2", "3", "4", "7", "9", "12", "13"]); for (const e of [-1, 1]) { const m = at(e * 0.553, 0.5, 0.1), right = way(0, 0, -e), up = way(0, 1, 0), i = (e + 1) / 2; flat(g, "paint", m, right, up, [[-0.24, -0.13], [0.24, -0.13], [0.24, 0.13], [-0.24, 0.13]], [TEAL, RED][i]!); words(g, num, [m[0] + way(e, 0, 0)[0] * 0.006, m[1] + way(e, 0, 0)[1] * 0.006, m[2] + way(e, 0, 0)[2] * 0.006], right, 0.17, CREAM, { up }); }
  });
}

/** A trough of planks from `x0` high to `x1` low, along x, drained for the winter. The bed is flat enough to run up. */
export function chute(k: Kit, z: number, x0: number, y0: number, x1: number, y1: number, w: number) {
  const bed = paint("siding", 0xb8a488), h = w / 2, n = Math.round(Math.abs(x0 - x1) / 3), at = (x: number) => y0 + ((x - x0) * (y1 - y0)) / (x1 - x0);
  prism(k, bed, "z", z - h - 0.12, z + h + 0.12, [[x0, y0 - 0.18], [x0, y0], [x1, y1], [x1, y1 - 0.18]]);
  for (const e of [-1, 1]) { const q = z + e * (h + 0.06); prism(k, paint("siding", 0x9a8a70), "z", q - 0.07, q + 0.07, [[x0, y0 - 0.2], [x0, y0 + 0.62], [x1, y1 + 0.62], [x1, y1 - 0.2]]); prism(k, paint("paint", TEAL), "z", q - 0.11, q + 0.11, [[x0, y0 + 0.62], [x0, y0 + 0.72], [x1, y1 + 0.72], [x1, y1 + 0.62]], false); }
  seen(k, (g) => {
    // the lining: pool blue where it's dry, a green line where the water stood, brown down the middle where it still seeps
    const L = 30, blue = rgb(0x7ab4bc), slime = rgb(0x66784a), silt = rgb(0x6a5a40), line: V2[] = [[h - 0.004, 0.4], [h - 0.012, 0.1], [h - 0.14, 0.014], [h * 0.45, 0.012], [0, 0.012], [-h * 0.45, 0.012], [-h + 0.14, 0.014], [-h + 0.012, 0.1], [-h + 0.004, 0.4]];
    sheet(g, "paint", Array.from({ length: L + 1 }, (_, i) => { const x = mix(x1, x0, i / L); return line.map(([u, v]): V3 => [x, at(x) + v, z + u]); }), ([x, y, q]) => { const u = Math.abs(q - z) / h, d = noise(x * 0.8, q * 1.7), edge = Math.max(0, 1 - Math.abs(y - at(x) - 0.13) * 7) * 0.7 + (u < 0.9 ? 0.35 * noise(x * 1.7 + 9, q * 3 + 4) : 0), mud = Math.max(0, 1 - u * (1.5 + d)) * (0.55 + 0.45 * noise(x * 1.2 + 30, 2)), f = 0.8 + 0.3 * d; return [0, 1, 2].map((e) => mix(mix(blue[e]! * f, slime[e]!, Math.min(1, edge)), silt[e]!, mud * 0.85)) as V3; });
    const l = luck([x0, y0, z], 2); for (let i = 0; i < 46; i++) { const x = l(x1 + 0.4, x0 - 0.6), u = l(-1, 1), q = z + Math.sign(u) * Math.abs(u) ** 0.6 * (h - 0.12), a = l(0, TAU), s = l(0.05, 0.09), tilt = (y1 - y0) / (x1 - x0), R: V3 = [Math.cos(a), Math.cos(a) * tilt, Math.sin(a)], U: V3 = [Math.sin(a), Math.sin(a) * tilt, -Math.cos(a)]; flat(g, "cloth", [x, at(x) + 0.026, q], R, U, [[-s, 0], [0, -s * 0.5], [s, 0], [0, s * 0.5]], l.pick([0xc8782c, 0xd8a83a, 0x8a4a28, 0xa85a30])); }
    // bolts and straps along the outside, one to a trestle
    for (let i = 0; i <= n * 2; i++) { const x = mix(x1 + 0.15, x0 - 0.15, i / (n * 2)); for (const e of [-1, 1]) g.box("wood", x, at(x) - 0.2, z + e * (h + 0.16), 0.12, 0.8, 0.06, { ...bare, tint: 0x8a7a62 }); }
  });
  for (let i = 1; i < n; i++) {
    const t = i / n, x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t - 0.2; if (y < 0.7) continue; const m = paint("wood", 0xa8967c), leg = (v: number) => h + 0.5 * (1 - (v + 0.1) / (y + 0.1));
    for (const e of [-1, 1]) { beam(k, m, [x, -0.1, z + e * (h + 0.5)], [x, y, z + e * h], 0.18, 0.18, true); seen(k, (g) => g.box("concrete", x, -0.05, z + e * (h + 0.5), 0.42, 0.2, 0.42, { bevel: 0.03, tint: 0xc8c0b4 })); } k.box("wood", x, y - 0.16, z, 0.16, 0.18, w + 0.5, { ...plain, tint: 0xa8967c });
    // crossed braces that meet the legs where the legs are
    if (y > 1.6) for (const e of [-1, 1]) { const hi = y - 0.35, lo = Math.max(0.25, y - 2.4); beam(k, m, [x + e * 0.12, hi, z - e * leg(hi)], [x + e * 0.12, lo, z + e * leg(lo)], 0.06, 0.13); }
  }
}

const HITS = [["WIMP", "FEEDS PIGEONS", "SO SO", "NOT AWFUL", "SHOWOFF", "MENACE"], ["DAMP", "HAS A COLD", "HM", "ALL RIGHT", "OH MY", "PAY UP"]] as const;
/** Hit it with a hammer and ring the bell. */
export function striker(k: Kit, x: number, y: number, z: number, yaw: number, tint: number, twin = 0) {
  place(k, { x, y, z, yaw }, () => {
    k.box("siding", 0, 0, 0, 1.7, 0.95, 0.7, { tint, bevel: 0.03 }); instead(k, () => k.box("paint", 0, 0.9, 0, 0.62, 5.2, 0.16, { tint: CREAM, bevel: 0.02 }), (g) => {
      // the tower: a board that widens at every other rung, a slot down it, and what each rung calls you
      const old = aged(CREAM, 0.9, 2.5, 0.5); sheet(g, "paint", [[-0.31, -0.08], [-0.31, 0.06], [-0.28, 0.085], [0.28, 0.085], [0.31, 0.06], [0.31, -0.08], [-0.31, -0.08]].map(([u, w]) => Array.from({ length: 8 }, (_, j): V3 => [u!, mix(0.9, 6.1, j / 7), w!])), old); g.poly("paint", [[-0.31, 6.1, 0.08], [0.31, 6.1, 0.08], [0.31, 6.1, -0.08], [-0.31, 6.1, -0.08]], [0, 1, 0], [[0, 0], [0.6, 0], [0.6, 0.2], [0, 0.2]], CREAM, false, false);
      const hue = [TEAL, 0x5a9a7a, GOLD, 0xd8843a, RED, 0xa83430]; for (let i = 0; i < 6; i++) { const h = 1.22 + i * 0.77; g.box("paint", 0, h, 0.09, 0.74, 0.3, 0.035, { ...plain, bevel: 0.012, tint: hue[i]! }); const say = HITS[twin % 2]![i]!, size = Math.min(0.13, 0.56 / ((say.length * 5.6 - 1.6) / 6)); words(g, say, [0, h + 0.15, 0.1115], [1, 0, 0], size, CREAM, { weight: 0.16 }); for (let j = 1; j < 4; j++) g.box("rubber", 0.2, h + 0.3 + j * 0.115, 0.086, j === 2 ? 0.14 : 0.08, 0.018, 0.006, { ...bare, tint: DARK }); }
      g.box("rubber", -0.2, 1, 0.088, 0.05, 4.95, 0.012, bare); for (const e of [-0.24, -0.16]) g.box("enamel", e, 1, 0.095, 0.016, 4.95, 0.022, { ...bare, tint: STEEL }); g.box("paint", -0.2, 1.02, 0.115, 0.13, 0.11, 0.05, { ...plain, bevel: 0.02, tint: RED });
      // stays to the box, corner boards, a frame, and the name of the thing
      for (const e of [-1, 1]) { beam(g, paint("wood", 0x8a6a4a), [e * 0.7, 0.96, -0.05], [e * 0.3, 1.9, -0.05], 0.07); for (const w of [-1, 1]) g.box("paint", e * 0.83, 0, w * 0.33, 0.08, 0.96, 0.08, { ...bare, tint: CREAM }); } for (const h of [0, 0.88]) g.box("paint", 0, h, 0.358, 1.7, 0.09, 0.025, { ...bare, tint: CREAM }); words(g, twin ? "HIT ME" : "RING IT", [0, 0.49, 0.362], [1, 0, 0], 0.27, CREAM); g.box("paint", 0, 0.945, 0, 1.78, 0.045, 0.78, { ...plain, bevel: 0.015, tint: near(luck([0, 1, 0]), tint) });
      // the pad on its lever, with the print of a lot of hammers, and the hammer
      lathe(g, "rubber", [0, 0.22, 1], [[0.27, 0], [0.27, 0.05], [0.23, 0.09], [0.08, 0.075], [0, 0.07]], { seg: 16, tint: 0xc0bcb8 }); for (const e of [-1, 1]) g.box("enamel", e * 0.36, 0.215, 1, 0.05, 0.03, 0.86, { ...bare, tint: GOLD }); g.box("enamel", 0, 0.08, 0.45, 0.2, 0.06, 0.3, { ...bare, tint: STEEL });
      pipe(g, "wood", [[1.06, 0.12, 0.24], [0.9, 1.15, 0.12]], [0, 0, 1], 0.024, 0xd8b078, { seg: 6 }); lathe(g, "wood", [0.9, 0.11, 0.24], [[0.09, 0], [0.105, 0.03], [0.105, 0.31], [0.09, 0.34], [0, 0.34]], { seg: 10, roll: -Math.PI / 2, tint: 0x9a6a42 }); disc(g, "woodLight", [0.897, 0.11, 0.24], [-1, 0, 0], 0.09, 0xd8b484, 10); for (const u of [0.95, 1.18]) lathe(g, "enamel", [u, 0.11, 0.24], [[0.109, 0], [0.109, 0.025]], { seg: 10, roll: -Math.PI / 2, tint: 0x5a5c5e });
    });
    bell(k, { at: [0, 6.1, 0.06], outline: [[0.28, 0], [0.12, 0.26]], m: paint("paint", GOLD), seg: 14, solid: false, pivot: 6.4, toll: "chapel", pitch: 1.3, weight: 0.5, most: 0.3 }).hang(() => k.dome("paint", 0, 6.36, 0.06, 0.12, 1, GOLD, false)); k.box("tread", 0, 0, 1, 0.8, 0.22, 0.9, { bevel: 0.02 });
  });
}
/** A round bed of what used to be flowers, walled at the height of a crouch. */
export function planter(k: Kit, x: number, y: number, z: number, r: number, tint: number) {
  k.cyl("blocks", x, y - 0.2, z, r, r, 1.08, 20, { tint: 0xe0d4c4, caps: false }); unseen(k, () => { k.cyl("paint", x, y + 0.86, z, r + 0.08, r + 0.08, 0.1, 20, { tint }); k.cyl("soil", x, y + 0.95, z, r - 0.25, r - 0.3, 0.05, 18, { ...plain, tint: 0xd8c0a0 }); });
  // a rolled edge people sat on until the paint went, and earth heaped up in the middle of it
  seen(k, (g) => { const c: V3 = [x, y, z], old = aged(tint, y + 0.6, 0.3, 0.2), wear = rgb(0xb8aca0); shell(g, "paint", c, [[r - 0.02, 0.855], [r + 0.06, 0.865], [r + 0.075, 0.91], [r + 0.03, 0.955], [r - 0.22, 0.96], [r - 0.26, 0.93], [r - 0.26, 0.84]], (p) => { const q = old(p), t = p[1] > y + 0.93 ? Math.max(0, noise(p[0] * 1.9, p[2] * 1.9) * 2 - 0.9) : 0; return [0, 1, 2].map((e) => mix(q[e]!, wear[e]!, Math.min(1, t))) as V3; }, 32); shell(g, "soil", c, [[r - 0.25, 0.88], [r * 0.6, 0.955], [r * 0.3, 1.0], [0.02, 1.02]], (p) => { const f = 0.75 + 0.5 * noise(p[0] * 2.3, p[2] * 2.3); return [0.7 * f, 0.55 * f, 0.38 * f]; }, 22); });
}

/** One car of a train that never left, facing +z of `yaw`, on the track at `p`. */
export function coasterCar(k: Kit, p: V3, tint: number, n: number, lead: boolean) {
  const [x, y, z] = p; instead(k, () => { k.box("paint", x, y, z, 1.05, 0.5, 1.9, { tint, bevel: 0.1 }); k.box("paint", x, y + 0.48, z - 0.8, 1.0, 0.5, 0.14, { tint, bevel: 0.04 }); k.box("cloth", x, y + 0.48, z - 0.35, 0.86, 0.1, 0.6, { tint: DARK, solid: false }); }, (g) => place(g, { x, y, z }, () => {
    const at = (w: number) => (w > 0.55 ? mix(0.5, 0.62, (w - 0.55) / 0.4) : w > -0.2 ? 0.5 : mix(0.5, 0.97, Math.min(1, (-0.2 - w) / 0.5) ** 1.6));
    tub(g, "paint", { hw: 0.525, z0: -0.94, z1: 0.95, r: lead ? 0.4 : 0.16, y0: 0.02, top: at, dash: 0.42, crown: 0.72, floor: 0.2, body: aged(tint, 0, 0.3, 0.4), trim: GOLD, inside: 0x3a3230 });
    const seat: V2[] = [[0.02, 0.2], [0.0, 0.44], [-0.45, 0.42], [-0.58, 0.48], [-0.68, 0.9], [-0.78, 0.93]]; for (let i = 0; i < 4; i++) { const u = -0.4 + i * 0.2; sheet(g, "cloth", [u, u + 0.2].map((q) => seat.map(([w, h]): V3 => [q, h, w])), i % 2 ? 0x6a2c2a : 0x54282a); }
    // the bar that's supposed to keep you in, a stripe, a number, wheels under the skirt
    pipe(g, "enamel", [[-0.42, 0.42, 0.3], [-0.42, 0.72, 0.12], [-0.36, 0.76, 0.08], [0.36, 0.76, 0.08], [0.42, 0.72, 0.12], [0.42, 0.42, 0.3]], [0, 0.5, 0.86], 0.022, STEEL, { seg: 5 }); pipe(g, "rubber", [[-0.28, 0.76, 0.08], [0.28, 0.76, 0.08]], [0, 0, 1], 0.036, DARK, { seg: 6 });
    for (const e of [-1, 1]) { flat(g, "paint", [e * 0.531, 0.25, 0], [0, 0, -e], UP, [[-0.7, -0.035], [0.7, -0.035], [0.7, 0.035], [-0.7, 0.035]], CREAM); disc(g, "paint", [e * 0.534, 0.27, -0.42], [e, 0, 0], 0.15, CREAM, 14); write(g, String(n), [e * 0.54, 0.27, -0.42], [0, 0, -e], UP, 0.2, DARK, { middle: true, thick: 0.034 }); for (const w of [-0.6, 0.6]) lathe(g, "rubber", [e * 0.36, -0.03, w], [[0.13, 0], [0.13, 0.09], [0.05, 0.1], [0, 0.1]], { seg: 10, roll: (-e * Math.PI) / 2, tint: 0xb0aca8 }); }
    g.box("enamel", 0, -0.02, 0, 0.6, 0.07, 1.7, { ...bare, tint: 0x4a4c50 }); if (!lead) g.box("enamel", 0, 0.06, 1.14, 0.12, 0.06, 0.46, { ...bare, tint: 0x5a5c5e }); else { disc(g, "paint", [0, 0.36, 0.957], [0, 0, 1], 0.17, GOLD, 16); for (const e of [-1, 1]) disc(g, "pane", [e * 0.07, 0.41, 0.962], [0, 0, 1], 0.035, 0xffffff, 8); flat(g, "rubber", [0, 0.31, 0.962], [1, 0, 0], UP, [[-0.09, 0.02], [-0.05, -0.03], [0.05, -0.03], [0.09, 0.02], [0.04, -0.005], [-0.04, -0.005]].slice(0, 4) as V2[], DARK); }
  }));
}
