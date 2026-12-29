/** What makes the dam's machinery and concrete worth walking up to. Drawn only, on the kit `seen` or `instead` hands over, so feet, bullets and the light know nothing of it. */
import type { Kit } from "../../kit";
import type { SurfaceId } from "../../surfaces";
import { flat } from "../../shapes";
import { shade } from "../../steelwork";
import { beam, IRON, mix, on, paint, pole, prism, spot, step, yawOf, type Face, type V2, type V3 } from "../../parts/forms";
import { instead, lathe, luck, own, pare, seen, stain, type Luck } from "../../parts/hand";
import { lowWall } from "../../parts/masonry";
import { mug, write } from "../../parts/odds";
import { place } from "../../parts/plan";
import { pipes } from "../../parts/steel";
import { rusty } from "../../parts/used";
import { mark, strip } from "../../parts/wear";

export const DIRT = 0x40352a, SLIME = 0x3e4630, LIME = 0xe4e0d4, YELLOW = 0xd8a030, INK = 0x24282a, CREAM = 0xe4dcc8;
const UP: V3 = [0, 1, 0];

// ---------------------------------------------------------------- on a flat face

/** Which way you read along a face. */
export const along = (f: Face): V3 => { const a = yawOf(f.side); return [Math.cos(a), 0, -Math.sin(a)]; };
/** One flat patch of colour on a face, `u` its middle and `y` its foot. 2 triangles. */
export function patch(f: Face, s: SurfaceId, u: number, y: number, w: number, h: number, tint: number, o = 0.004) {
  const [dx, dz] = step(f.side), right = f.side === "z+" || f.side === "x-", [a, b] = right ? [u - w / 2, u + w / 2] : [u + w / 2, u - w / 2], P = [[a, y], [b, y], [b, y + h], [a, y + h]] as V2[];
  f.k.poly(s, P.map(([p, q]) => spot(f, p, q, o)), [dx, 0, dz], P, tint, false, false);
}
/** A box on a face without the side that lies against it. */
export function lump(f: Face, s: SurfaceId, u: number, y: number, w: number, h: number, deep: number, tint: number, o = 0, bevel = 0) { const [dx, dz] = step(f.side); pare(f.k, () => on(f, s, u, y, o + deep / 2, w, h, deep, { tint, bevel }), (x, _y, z) => x * dx + z * dz < -0.96); }
/** Something round standing out of a face: an outline of [radius, how far out]. */
export function knob(f: Face, s: SurfaceId, u: number, y: number, line: V2[], tint: number, seg = 12, o = 0) { const t = { "x+": { roll: -Math.PI / 2 }, "x-": { roll: Math.PI / 2 }, "z+": { pitch: Math.PI / 2 }, "z-": { pitch: -Math.PI / 2 } }[f.side]; lathe(f.k, s, spot(f, u, y, o), line, { seg, tint, ...t }); }
export const bolt = (f: Face, u: number, y: number, r = 0.016, tint = 0x6a6e70, o = 0) => knob(f, "zinc", u, y, [[r, 0], [r * 0.85, r * 0.8], [0, r * 0.8]], tint, 6, o);
/** Words on a face, `y` their middle. */
export const words = (f: Face, text: string, u: number, y: number, high: number, tint = INK, o = 0.007, l?: Luck) => write(f.k, text, spot(f, u, y, o), along(f), UP, high, tint, { middle: true, l });
/** A riveted plate with words on it. */
export function plate(f: Face, lines: string[], u: number, y: number, high: number, o: { tint?: number; ink?: number; s?: SurfaceId; out?: number } = {}) {
  const w = Math.max(...lines.map((t) => t.length)) * high * 0.71 + high * 1.3, h = lines.length * high * 1.7 + high * 0.8, out = o.out ?? 0; lump(f, o.s ?? "paint", u, y - h / 2, w, h, 0.012, o.tint ?? CREAM, out);
  lines.forEach((t, i) => words(f, t, u, y + h / 2 - high * (1.25 + i * 1.7), high, o.ink ?? INK, out + 0.015)); const q = Math.min(0.022, high * 0.24); for (const a of [-1, 1]) for (const b of [-1, 1]) patch(f, "zinc", u + a * (w / 2 - high * 0.3), y + b * (h / 2 - high * 0.3) - q / 2, q, q, 0x5a5e60, out + 0.014);
}
/** The triangle that says it bites. */
export function danger(f: Face, u: number, y: number, s = 0.2, o = 0.004) {
  const r = along(f), T = (k: number, out: number, tint: number) => { const c = spot(f, u, y, out), p = [[-k, -k * 0.58], [k, -k * 0.58], [0, k * 1.15]].map(([a, b]): V3 => [c[0] + r[0] * a!, c[1] + b!, c[2] + r[2] * a!]); flat(f.k, "paint", p, tint, false); };
  T(s * 0.62, o, INK); T(s * 0.5, o + 0.002, 0xe8b428); const z = (a: V2, b: V2) => { const c = spot(f, u, y, o + 0.004), P = (q: V2, d: number): V3 => [c[0] + r[0] * (q[0] + d) * s, c[1] + q[1] * s, c[2] + r[2] * (q[0] + d) * s]; flat(f.k, "paint", [P(b, -0.045), P(b, 0.045), P(a, 0.045), P(a, -0.045)], INK, false); }; z([0.08, 0.32], [-0.08, 0.05]); z([0.09, 0.08], [-0.03, -0.2]);
}
/** Slats over a dark hole. */
export function louvre(f: Face, u: number, y: number, w: number, h: number, tint: number, n = 5, o = 0) {
  patch(f, "rubber", u, y, w, h, 0x16181a, o + 0.003); const t = 0.03; for (const e of [-1, 1]) lump(f, "enamel", u + e * (w / 2 + t / 2), y - t, t, h + t * 2, 0.022, tint, o); for (const e of [-t, h]) lump(f, "enamel", u, y + e, w, t, 0.022, tint, o);
  const [dx, dz] = step(f.side), r = along(f), p = h / n; for (let i = 0; i < n; i++) { const P = (a: number, up: number, out: number): V3 => { const c = spot(f, u, y + i * p + up, o + out); return [c[0] + r[0] * a, c[1], c[2] + r[2] * a]; }, d = p * 0.62, L = Math.hypot(0.022, d); f.k.poly("enamel", [P(-w / 2, 0, 0.028), P(w / 2, 0, 0.028), P(w / 2, d, 0.006), P(-w / 2, d, 0.006)], [(dx * d) / L, 0.022 / L, (dz * d) / L], [[0, 0], [w, 0], [w, d], [0, d]], shade(tint, 0.92), false, false); }
}
/** Black and yellow stripes, leaning, cut square at the ends. */
export function chevrons(f: Face, a: number, b: number, y: number, h: number, l: Luck, o = 0.004) {
  patch(f, "limewash", (a + b) / 2, y, b - a, h, 0xe0a828, o); const r = along(f), c = spot(f, (a + b) / 2, y, o + 0.002), W = (b - a) / 2, n = Math.round((b - a) / (h * 1.15)), p = (b - a) / n;
  for (let i = 0; i < n; i++) { if (l.one(14)) continue; const x = -W + i * p, q = [[x, 0], [x + p * 0.5, 0], [x + p, h], [x + p * 0.5, h]].map(([u, v]): V3 => [c[0] + r[0] * u!, c[1] + v!, c[2] + r[2] * u!]); flat(f.k, "limewash", q, 0x2a2a28, false); }
}
/** Dial with a needle. */
export function gauge(f: Face, u: number, y: number, r: number, l: Luck, o = 0) {
  knob(f, "enamel", u, y, [[r, 0], [r, 0.03], [r * 0.86, 0.034], [r * 0.84, 0.024]], INK, 14, o); knob(f, "paint", u, y, [[r * 0.86, 0.023], [0, 0.024]], 0xf0ece0, 14, o); const right = along(f), a = l(-1.9, 1.9), c = spot(f, u, y, o + 0.028), P = (d: number, s: number): V3 => { const p = Math.sin(a) * d + Math.cos(a) * s, q = Math.cos(a) * d - Math.sin(a) * s; return [c[0] + right[0] * p, c[1] + q, c[2] + right[2] * p]; }; flat(f.k, "paint", [P(-r * 0.2, -0.006), P(-r * 0.2, 0.006), P(r * 0.68, 0.002), P(r * 0.68, -0.002)], 0xb02818, false);
  for (let i = 0; i < 7; i++) { const b = -2 + (i * 4) / 6, p = spot(f, u, y, o + 0.026), Q = (d: number, s: number): V3 => { const m = Math.sin(b) * d + Math.cos(b) * s, q = Math.cos(b) * d - Math.sin(b) * s; return [p[0] + right[0] * m, p[1] + q, p[2] + right[2] * m]; }; flat(f.k, "paint", [Q(r * 0.62, -0.003), Q(r * 0.62, 0.003), Q(r * 0.8, 0.003), Q(r * 0.8, -0.003)], INK, false); }
}
/** Four faces of a box standing at x, z. `hide` leaves some out. */
export const sides = (g: Kit, x: number, z: number, w: number, d: number): { "x+": Face; "x-": Face; "z+": Face; "z-": Face } => ({ "x+": { k: g, side: "x+", at: x + w / 2 }, "x-": { k: g, side: "x-", at: x - w / 2 }, "z+": { k: g, side: "z+", at: z + d / 2 }, "z-": { k: g, side: "z-", at: z - d / 2 } });

// ---------------------------------------------------------------- pipes and wheels

/** A handwheel on a face: rim, spokes and a nut. */
export function wheel(f: Face, u: number, y: number, r: number, tint: number, o = 0.1) {
  const e = along(f), c = spot(f, u, y, o), t = r * 0.075, P = (a: number, q: number): V3 => [c[0] + e[0] * Math.cos(a) * q, c[1] + Math.sin(a) * q, c[2] + e[2] * Math.cos(a) * q]; pole(f.k, paint("zinc", 0x9a9e9c), spot(f, u, y, 0), spot(f, u, y, o + t * 2.4), t * 0.9, false, 8);
  knob(f, "paint", u, y, Array.from({ length: 6 }, (_, i): V2 => { const a = -Math.PI / 2 + (i / 5) * Math.PI * 2; return [r + Math.cos(a) * t, Math.sin(a) * t]; }), tint, 14, o); for (let i = 0; i < 4; i++) beam(f.k, paint("paint", tint), P((i / 4) * Math.PI * 2 + 0.3, t), P((i / 4) * Math.PI * 2 + 0.3, r), t * 1.1);
}
/** Two flanges bolted face to face, on a pipe that runs along z or up. */
export function joint(g: Kit, p: V3, r: number, tint: number, axis: "y" | "z" | "x", bolts = 6) {
  const t = axis === "z" ? { pitch: Math.PI / 2 } : axis === "x" ? { roll: -Math.PI / 2 } : {}, R = r * 1.42; lathe(g, "enamel", p, [[r * 0.98, -0.045], [R, -0.045], [R, 0.045], [r * 0.98, 0.045]], { seg: 14, tint, ...t });
  const h = 0.062, w = 0.026; pare(g, () => { for (let i = 0; i < bolts; i++) { const a = ((i + 0.5) / bolts) * Math.PI * 2, c = Math.cos(a) * r * 1.21, s = Math.sin(a) * r * 1.21, q: V3 = axis === "z" ? [c, s, 0] : axis === "x" ? [0, c, s] : [c, 0, s], d: V3 = axis === "z" ? [w, w, h * 2] : axis === "x" ? [h * 2, w, w] : [w, h * 2, w]; g.box("zinc", p[0] + q[0], p[1] + q[1] - d[1] / 2, p[2] + q[2], ...d, { solid: false, bevel: 0, tint: 0x8a8c88 }); } }, (a, b, c) => (axis === "z" ? c < -0.96 : axis === "x" ? a < -0.96 : b < -0.96));
}
/** The shared green main, drawn round and with proper joints, brackets to the wall at x - `reach` and a stripe that says what's in it. `x`, `y` is its middle. */
export function main(k: Kit, x: number, y: number, z0: number, z1: number, r: number, tint: number, reach: number, gaps: number[] = []) {
  instead(k, () => pipes(k, [[x, y, z0], [x, y, z1]], r, { n: 1, tints: [tint] }), (g) => {
    const l = luck([x, y, (z0 + z1) / 2], 301), n = Math.max(1, Math.round((z1 - z0) / 5.5)); for (let i = 0; i < n; i++) stain(g, () => pole(g, paint("paint", shade(tint, l(0.9, 1.06))), [x, y, mix(z0, z1, i / n)], [x, y, mix(z0, z1, (i + 1) / n)], r, false, 16), rusty(l, 0.7));
    for (let i = 1; i < n; i++) joint(g, [x, y, mix(z0, z1, i / n)], r, shade(tint, 0.8), "z"); for (let i = 0; i < n; i++) { const z = mix(z0, z1, (i + 0.45) / n); if (gaps.some((q) => Math.abs(q - z) < 0.8)) continue; g.box("enamel", x - reach / 2, y - r - 0.06, z, reach, 0.05, 0.09, { solid: false, bevel: 0, tint: IRON }); beam(g, paint("enamel", IRON), [x - reach, y - r - 0.42, z], [x + r * 0.5, y - r - 0.06, z], 0.045); lathe(g, "enamel", [x, y, z], [[r + 0.012, -0.03], [r + 0.012, 0.03]], { seg: 14, tint: IRON, pitch: Math.PI / 2 }); if (i % 2) lathe(g, "paint", [x, y, z + 0.7], [[r + 0.004, -0.09], [r + 0.004, 0.09]], { seg: 16, tint: 0x3a78b0, pitch: Math.PI / 2 }); }
    for (const [z, s] of [[z0, -1], [z1, 1]] as const) lathe(g, "enamel", [x, y, z], s > 0 ? [[r * 1.4, 0], [r * 1.4, 0.04], [0, 0.04]] : [[0, -0.04], [r * 1.4, -0.04], [r * 1.4, 0]], { seg: 16, tint: shade(tint, 0.8), pitch: Math.PI / 2 });
  });
}
/** A riser from floor to ceiling with a gate valve in it and a wheel facing `side`. Solid, as wide as the valve. */
export function riser(k: Kit, x: number, y: number, z: number, high: number, side: Face["side"], tint: number, name: string) {
  instead(k, () => k.cyl("shutter", x, y, z, 0.3, 0.3, high, 10, { tint }), (g) => {
    const l = luck([x, y, z], 302), r = 0.2, dark = shade(tint, 0.78); stain(g, () => { pole(g, paint("paint", tint), [x, y, z], [x, y + high, z], r, false, 16); g.box("paint", x, y + 0.98, z, 0.46, 0.5, 0.46, { solid: false, bevel: 0.09, tint }); }, rusty(l, 0.7)); joint(g, [x, y + 0.92, z], r, dark, "y"); joint(g, [x, y + 1.55, z], r, dark, "y");
    for (const v of [0, high - 0.05]) lathe(g, "enamel", [x, y + v, z], [[r * 1.4, 0], [r * 1.4, 0.05], [r, 0.05]], { seg: 14, tint: dark }); const s = sides(g, x, z, 0.46, 0.46)[side], u = side[0] === "x" ? z : x; wheel(s, u, y + 1.24, 0.34, 0xb8382a, 0.24); knob(s, "paint", u, y + 1.24, [[0.12, 0], [0.12, 0.05], [0.07, 0.08], [0.07, 0.15], [0.04, 0.17]], dark, 12); plate(s, [name], u, y + 1.86, 0.075, { out: r - 0.23 + 0.03 }); lathe(g, "paint", [x, y + 2.15, z], [[r + 0.004, 0], [r + 0.004, 0.16]], { seg: 16, tint: 0x3a78b0 });
  });
}

// ---------------------------------------------------------------- concrete

/** Water over a concrete face for ninety years. `lime` is what seeps out of it, `slime` how far the green comes up, `tide` the marks a lake leaves. */
export function seep(f: Face, a: number, b: number, y0: number, y1: number, o: { every?: number; lime?: number; foot?: number; top?: number; tides?: [y: number, high: number, tint: number, strength: number][]; salt?: number; keep?: readonly [number, number][] } = {}) {
  const l = luck(spot(f, (a + b) / 2, y0, 0), 303 + (o.salt ?? 0)), H = y1 - y0, free = (u: number, w: number) => u - w / 2 > a && u + w / 2 < b && !(o.keep ?? []).some(([p, q]) => u + w / 2 > p && u - w / 2 < q);
  for (const [y, h, tint, s] of o.tides ?? []) strip(f, "grime", a, b, y, h * 1.25, { tint, strength: Math.min(1, s * 1.5), slide: l() });
  if (o.top !== 0) strip(f, "runoff", a, b, y1 - Math.min(H, 1.3), Math.min(H, 1.3), { tint: DIRT, strength: o.top ?? 0.75, slide: l() }); if (o.foot !== 0) strip(f, "grime", a, b, y0, Math.min(H, 0.9), { tint: SLIME, strength: o.foot ?? 0.75, slide: l() });
  const n = Math.round((b - a) / (o.every ?? 4)); for (let i = 0; i < n; i++) {
    const u = a + ((i + l(0.15, 0.85)) * (b - a)) / n, t = l(), w = l(0.7, 1.5), h = w * 2, id = l.pick(["streakA", "streakB", "streakC"] as const); const top = y1 - (t < 0.5 ? 0 : l(0, Math.max(0, H - h))); if (h < H * 1.02 && free(u, w)) { if (top < y1 - 0.05) /* it has to come out of something */ for (const q of [-0.24, 0.13]) patch(f, "concrete", u + q * w, top - 0.03, w * (q < 0 ? 0.42 : 0.3), 0.022, 0x3a352c, 0.006); mark(f, id, u, top - h / 2, { wide: w, tint: l() < (o.lime ?? 0.45) ? LIME : DIRT, strength: l(0.3, 0.55), flip: l.one(2) }); }
    if (l.one(2)) { const c = l(1.1, 2.1), v = u + l(-1, 1), k2 = l.pick(["crackA", "crackB", "crackC"] as const), ch = k2 === "crackB" ? c * 2 : k2 === "crackC" ? c / 2 : c; if (ch < H && free(v, c)) mark(f, k2, v, l(y0 + ch / 2, y1 - ch / 2), { wide: c, tint: 0x2c2520, strength: 0.75, flip: l.one(2) }); }
    if (l.one(3)) { const c = Math.min(4, H * 1.8, b - a - 0.1), v = l(a + c / 2, b - c / 2); mark(f, "blotch", v, l(y0 + c / 4, y1 - c / 4), { wide: c, tint: l.one(2) ? 0x4a4438 : 0xf4ecdc, strength: 0.24, flip: l.one(2) }); }
  }
}
/** The dam's own kerb: the same solid as a low wall, but cast in one piece with a coping that throws the rain clear. */
export function kerb(k: Kit, a: V2, b: V2, y: number, high: number, tint: number, thick = 0.4, striped = false) {
  instead(k, () => lowWall(k, a, b, y, high, paint("concrete", tint), thick), (g) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), T = thick / 2; place(g, { x: a[0], y, z: a[1], yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) }, () => {
      const l = luck([0, 0, L / 2], 304), n = Math.max(1, Math.round(L / 2.6)); own(g, l, () => pare(g, () => g.slab("concrete", -T, T, -0.1, high - 0.13, 0, L, { bevel: 0, tint }), (_x, ny) => Math.abs(ny) > 0.96), 0.07);
      for (let i = 0; i < n; i++) own(g, l, () => pare(g, () => g.slab("limewash", -T - 0.05, T + 0.05, high - 0.14, high, (L * i) / n + (i ? 0.008 : -0.05), (L * (i + 1)) / n - (i < n - 1 ? 0.008 : -0.05), { bevel: 0.028, tint: shade(tint, 0.86) }), (_x, ny) => ny < -0.96), 0.06);
      for (const s of ["x+", "x-"] as const) { const f: Face = { k: g, side: s, at: s === "x+" ? T : -T }; if (striped) chevrons(f, 0.04, L - 0.04, high - 0.36, 0.2, l); strip(f, "runoff", 0.01, L - 0.01, high - 0.62, 0.48, { tint: DIRT, strength: 0.7, slide: l() }); strip(f, "grime", 0.01, L - 0.01, 0, 0.34, { tint: SLIME, strength: 0.8, slide: l() }); }
      for (const [s, at] of [["z+", L], ["z-", 0]] as const) strip({ k: g, side: s, at }, "grime", -T + 0.01, T - 0.01, 0, 0.34, { tint: SLIME, strength: 0.8, slide: l() });
    });
  });
}
/** A gauge board for the water: white, a mark every ten centimetres, and a number every metre counted from the sea. */
export function staff(f: Face, u: number, y0: number, y1: number, from: number) {
  lump(f, "paint", u, y0, 0.34, y1 - y0, 0.03, 0xe8e4d8); for (let i = 0; i <= Math.floor((y1 - y0) / 0.1); i++) { const y = y0 + i * 0.1, whole = i % 10 === 0; if (y + 0.05 > y1) break; if (i % 2 === 0) patch(f, "paint", u + (f.side === "x-" || f.side === "z+" ? -0.1 : 0.1), y, whole ? 0.14 : 0.1, 0.05, whole ? 0xb02818 : INK, 0.034); if (whole && y + 0.2 < y1) words(f, String(from + i / 10), u + (f.side === "x-" || f.side === "z+" ? 0.07 : -0.07), y + 0.1, 0.12, 0xb02818, 0.036); }
  strip(f, "grime", u - 0.17, u + 0.17, y0, Math.min(1.4, y1 - y0), { tint: SLIME, strength: 0.7, out: 0.04 });
}
/** Paint on a floor that thousands of boots have been over. */
export function line(g: Kit, a: V2, b: V2, y: number, w: number, tint: number, l: Luck) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, sx = -dz * w * 0.5, sz = dx * w * 0.5; for (let t = 0; t < L - 0.05; ) { const n = Math.min(L, t + l(0.7, 2.4)), e = n - (l.one(3) ? l(0.05, 0.4) : 0), P = (u: number, s: number): V3 => [a[0] + dx * u + sx * s, y + 0.012, a[1] + dz * u + sz * s], q = [P(t, -1), P(t, 1), P(e, 1), P(e, -1)]; const up = (q[1]![2] - q[0]![2]) * (q[2]![0] - q[0]![0]) - (q[1]![0] - q[0]![0]) * (q[2]![2] - q[0]![2]); flat(g, "limewash", up > 0 ? q : q.reverse(), shade(tint, l(0.72, 1)), false); t = n; }
}
/** A steel plate let into a floor with a slot for each rope, so none of them goes through solid ground. */
export function slots(g: Kit, xs: number[], y: number, z: number, w = 0.44) {
  const a = Math.min(...xs) - 0.3, b = Math.max(...xs) + 0.3; pare(g, () => g.slab("enamel", a, b, y - 0.01, y + 0.02, z - w / 2, z + w / 2, { bevel: 0.006, tint: 0x5a5f60 }), (_x, ny) => ny < -0.96); for (const x of xs) flat(g, "rubber", [[x - 0.1, y + 0.0225, z - 0.13], [x - 0.1, y + 0.0225, z + 0.13], [x + 0.1, y + 0.0225, z + 0.13], [x + 0.1, y + 0.0225, z - 0.13]], 0x0c0d0e, false);
  for (const x of [a + 0.07, b - 0.07]) for (const e of [-1, 1]) lathe(g, "zinc", [x, y + 0.02, z + e * (w / 2 - 0.07)], [[0.022, 0], [0.018, 0.012], [0, 0.012]], { seg: 6, tint: 0x9a9c98 });
}

// ---------------------------------------------------------------- machines

/** One bay of switchgear against a wall that faces x+: `x` is its middle, 0.7 or 0.8 deep. The box itself is still the kit's. */
export function bay(k: Kit, x: number, y: number, z: number, deep: number, high: number, wide: number, no: number, roof: number) {
  seen(k, (g) => {
    const l = luck([x, y, z], 305), f: Face = { k: g, side: "x+", at: x + deep / 2 }, green = shade(0x7f948a, l(0.92, 1.05)), W = wide - 0.1, dark = shade(green, 0.72), kind = l.one(3) ? 1 : 0;
    lump(f, "rubber", z, y, wide - 0.02, 0.09, 0.012, 0x1c1e1f); lump(f, "shipPaint", z, y + 0.13, W, high * 0.52, 0.018, green, 0, 0.007); lump(f, "shipPaint", z, y + 0.17 + high * 0.52, W, high * 0.48 - 0.24, 0.018, green, 0, 0.007);
    const top = y + 0.17 + high * 0.52, o = 0.018; for (const t of [0.24, 0.24 + high * 0.38]) for (const q of [0, 1]) if (!q || t < 0.5) lump(f, "zinc", z - W / 2 + 0.02, y + t, 0.03, 0.11, 0.022, 0x70767a, o); lump(f, "zinc", z + W / 2 - 0.08, y + high * 0.34, 0.035, 0.2, 0.03, 0x9aa09c, o, 0.006); lump(f, "rubber", z + W / 2 - 0.08, y + high * 0.34 + 0.13, 0.03, 0.12, 0.05, INK, o + 0.02, 0.006);
    if (kind) { louvre(f, z, top + 0.12, W - 0.26, 0.42, dark, 6, o); } else { gauge(f, z - 0.2, top + 0.42, 0.115, l, o); gauge(f, z + 0.2, top + 0.42, 0.115, l, o); for (let i = 0; i < 4; i++) { const u = z - 0.27 + i * 0.18; knob(f, "enamel", u, top + 0.16, [[0.034, 0], [0.034, 0.014], [0.022, 0.018]], INK, 8, o); knob(f, i === no % 4 ? "lampAmber" : "paint", u, top + 0.16, [[0.022, 0.016], [0.014, 0.03], [0, 0.034]], i === no % 4 ? 0xffffff : l.pick([0x7a1e18, 0x1e4a2a, 0x7a5a18]), 8, o); } }
    louvre(f, z, y + 0.24, W - 0.3, 0.2, dark, 3, o); plate(f, [`BAY ${no}`], z, y + high - 0.12, 0.06, { out: o }); danger(f, z - W * 0.2, y + high * 0.42, 0.17, o + 0.003); if (l.one(3)) words(f, l.pick(["HUMS", "DO NOT LEAN", "NOT A FRIDGE", "KETTLE", "ASK JOAN"]), z + 0.03, y + high * 0.22 + 0.24, 0.07, 0xf0ece0, o + 0.003, l);
    mark(f, "streakC", z + l(-0.25, 0.25), y + 0.62, { wide: 0.4, tint: 0x5a3622, strength: 0.5, out: o + 0.004 }); for (const e of [-0.22, 0.22]) pole(g, paint("paint", 0x8a8e8a), [x - 0.12, y + high, z + e], [x - 0.12, roof, z + e], 0.035, false, 8);
  });
}
/** A steel cabinet in the open with a lid, a door, vents and a lock. `door` is the side it opens on. */
export function locker(k: Kit, x: number, y: number, z: number, w: number, h: number, d: number, tint: number, door: "x+" | "x-", name: string) {
  k.box("shipPaint", x, y, z, w, h, d, { tint, bevel: 0.04 }); seen(k, (g) => {
    const l = luck([x, y, z], 306), S = sides(g, x, z, w, d), f = S[door], dark = shade(tint, 0.72), D = d - 0.14, out = (e: number) => z + e * (D / 4 + 0.005), o = 0.016;
    g.box("shipPaint", x, y + h - 0.035, z, w + 0.1, 0.05, d + 0.1, { solid: false, bevel: 0.012, tint: shade(tint, 0.9) }); for (const s of [S["z+"], S["z-"], S["x+"], S["x-"]]) lump(s, "concrete", s.side[0] === "x" ? z : x, y, (s.side[0] === "x" ? d : w) + 0.14, 0.07, 0.07, 0xa8a49a);
    for (const e of [-1, 1]) { lump(f, "shipPaint", out(e), y + 0.14, D / 2 - 0.02, h - 0.24, o, tint, 0, 0.006); louvre(f, out(e), y + 0.22, D / 2 - 0.26, 0.2, dark, 4, o); for (const v of [0.3, h - 0.3]) lump(f, "zinc", z + e * (D / 2 - 0.02), y + v, 0.03, 0.1, 0.02, 0x70767a, o); lump(f, "zinc", z + e * 0.07, y + h * 0.5, 0.03, 0.15, 0.03, 0x9aa09c, o, 0.006); }
    danger(f, out(-1), y + h * 0.66, 0.2, o + 0.003); plate(f, [name], out(1), y + h * 0.68, 0.06, { out: o }); lump(f, "zinc", z, y + h * 0.5 - 0.04, 0.05, 0.06, 0.03, 0xb09040, 0.05, 0.005);
    for (const s of [S["z+"], S["z-"]]) { louvre(s, x, y + h * 0.45, w - 0.3, 0.32, dark, 5); mark(s, "streakC", x + l(-0.15, 0.15), y + 0.3, { wide: 0.3, tint: 0x5a3622, strength: 0.65 }); strip(s, "grime", x - w / 2 + 0.05, x + w / 2 - 0.05, y + 0.07, 0.3, { tint: DIRT, strength: 0.7 }); } strip(f, "grime", z - d / 2 + 0.05, z + d / 2 - 0.05, y + 0.07, 0.3, { tint: DIRT, strength: 0.7, out: o + 0.004 });
    if (l.one(2)) mug(g, [x + l(-0.2, 0.2), y + h + 0.016, z + l(-0.5, 0.5)], l);
  });
}
/** The winch over a gate: a cover on skids, a motor's vents, a wheel to wind it by hand and a drum with rope on it. */
export function winch(k: Kit, x: number, y: number, z: number, no: number) {
  instead(k, () => { k.box("shipPaint", x, y, z, 1.1, 1.15, 1.9, { tint: YELLOW, bevel: 0.05 }); k.cyl("zinc", x - 0.5, y + 0.75, z + 1.35, 0.42, 0.42, 0.9, 14, { roll: -Math.PI / 2, solid: false }); }, (g) => {
    const l = luck([x, y, z], 307), Y = shade(YELLOW, l(0.92, 1.04)), D = shade(YELLOW, 0.7), S = sides(g, x, z, 1.1, 1.9);
    for (const e of [-0.42, 0.42]) { for (const v of [0, 0.12]) g.box("enamel", x + e, y + v, z + 0.35, 0.2, 0.025, 2.9, { solid: false, bevel: 0, tint: 0x3a4044 }); g.box("enamel", x + e, y, z + 0.35, 0.03, 0.14, 2.9, { solid: false, bevel: 0, tint: 0x33383c }); }
    stain(g, () => { prism(g, paint("shipPaint", Y), "z", z - 0.95, z + 0.95, [[x - 0.55, y + 0.14], [x + 0.55, y + 0.14], [x + 0.55, y + 0.92], [x + 0.4, y + 1.15], [x - 0.4, y + 1.15], [x - 0.55, y + 0.92]], false); }, rusty(l, 0.9)); for (const e of [-0.66, 0, 0.66]) { prism(g, paint("shipPaint", D), "z", z + e - 0.03, z + e + 0.03, [[x - 0.565, y + 0.14], [x + 0.565, y + 0.14], [x + 0.565, y + 0.925], [x + 0.408, y + 1.165], [x - 0.408, y + 1.165], [x - 0.565, y + 0.925]], false); }
    for (const s of [S["x+"], S["x-"]]) { louvre(s, z + 0.33, y + 0.34, 0.44, 0.4, D, 6); plate(s, [`GATE ${no}`, "5 TONS"], z - 0.33, y + 0.66, 0.07); for (const e of [-0.6, 0.6]) for (const v of [0.22, 0.84]) bolt(s, z + e, y + v, 0.016, 0x54585a); mark(s, "streakC", z + l(-0.6, 0.6), y + 0.5, { wide: 0.36, tint: 0x5a3018, strength: 0.7, out: 0.018 }); }
    wheel(S["z-"], x, y + 0.6, 0.3, 0xb8382a, 0.2); knob(S["z-"], "enamel", x, y + 0.6, [[0.13, 0], [0.13, 0.05], [0.06, 0.08]], 0x3a4044, 12); chevrons(S["z-"], x - 0.5, x + 0.5, y + 0.17, 0.12, l);
    // the drum, with its last few turns of rope
    const c: V3 = [x, y + 0.6, z + 1.35], t = { roll: -Math.PI / 2 }, turns = Array.from({ length: 9 }, (_, i): V2 => [i % 2 ? 0.3 : 0.265, -0.38 + i * 0.095]); lathe(g, "rubber", c, turns, { seg: 16, tint: 0x5a5a56, ...t }); for (const e of [-1, 1]) lathe(g, "enamel", [c[0] + e * 0.41, c[1], c[2]], [[0, -0.025], [0.44, -0.025], [0.44, 0.025], [0, 0.025]], { seg: 20, tint: 0x4f7a72, ...t }); pole(g, paint("zinc", 0x9a9e9c), [x - 0.56, c[1], c[2]], [x + 0.56, c[1], c[2]], 0.05, false, 10);
    for (const e of [-0.52, 0.52]) prism(g, paint("enamel", 0x4f7a72), "x", x + e - 0.03, x + e + 0.03, [[z + 1.05, y + 0.14], [z + 1.65, y + 0.14], [z + 1.45, y + 0.72], [z + 1.25, y + 0.72]], false);
  });
}
/** Hook, block and end trucks for the crane in the hall, whose girder runs along x at `z`. */
export function hook(k: Kit, x: number, z: number) {
  seen(k, (g) => {
    const l = luck([x, 6, z], 308); for (const s of ["z+", "z-"] as const) { const f: Face = { k: g, side: s, at: z + (s === "z+" ? 0.3 : -0.3) }; words(f, "10 TONS", 12.2, 6.8, 0.34, INK, 0.006, l); words(f, "AND NO MORE", 16.8, 6.8, 0.2, INK, 0.006, l); for (const v of [6.5, 7.02]) lump(f, "enamel", 14.85, v, 9.2, 0.07, 0.07, 0xc89028); for (let i = 0; i < 8; i++) lump(f, "enamel", 10.6 + i * 1.22, 6.57, 0.03, 0.45, 0.05, 0xc89028); }
    for (const e of [10.35, 19.35]) { g.box("enamel", e, 7.12, z, 0.3, 0.3, 1.5, { solid: false, bevel: 0.03, tint: 0x3a4046 }); for (const w of [-0.5, 0.5]) lathe(g, "zinc", [e, 7.42, z + w], [[0, -0.1], [0.17, -0.1], [0.17, 0.1], [0, 0.1]], { seg: 12, tint: 0x7a7e80, roll: Math.PI / 2 }); }
    for (const e of [-0.1, 0.1]) pole(g, paint("rubber", 0x6a6a66), [x + e, 6.2, z], [x + e, 4.5, z], 0.014, false, 5); for (const e of [-0.17, 0.17]) g.box("enamel", x + e, 4.18, z, 0.03, 0.44, 0.34, { solid: false, bevel: 0.006, tint: YELLOW }); lathe(g, "zinc", [x, 4.44, z], [[0, -0.15], [0.17, -0.15], [0.15, -0.02], [0.15, 0.02], [0.17, 0.15], [0, 0.15]], { seg: 14, tint: 0x8a8e90, roll: Math.PI / 2 });
    const P = (i: number): V3 => { const a = Math.PI / 2 + (i / 7) * Math.PI * 1.45; return [x, 3.86 + Math.sin(a) * 0.14, z + Math.cos(a) * 0.14]; }; pole(g, paint("zinc", 0x5a5e60), [x, 4.24, z], P(0), 0.04, false, 8); for (let i = 0; i < 7; i++) pole(g, paint("zinc", 0x5a5e60), P(i), P(i + 1.12), 0.044 - i * 0.003, false, 8);
  });
}

// ---------------------------------------------------------------- what nobody can see

/** Takes out what's drawn but can't be looked at: the undersides of whatever stands on a floor, and what's buried in the ground. `floor` gives the height of what you walk on there, `soft` is true where nothing can be dug in below it. Feet, bullets and the light still have it all. */
export function bury(k: Kit, floor: (x: number, y: number, z: number) => number | undefined, soft: (x: number, z: number) => boolean) {
  for (const [surface, b] of k.batches) {
    if (surface === "paint" || surface === "limewash" || surface === "shipPaint") continue; // these have lettering on them, which stays where the check for backwards signs saw it drawn
    const P = b.pos, n = P.length / 3, move = new Int32Array(n).fill(-1), idx = b.idx.splice(0), deep = (x: number, y: number, z: number) => { const f = soft(x, z) ? floor(x, y, z) : undefined; return f !== undefined && y < f - 0.12; }; const fade: number[] = []; let w = 0;
    for (let i = 0; i < idx.length; i += 3) {
      const [p, q, r] = [idx[i]! * 3, idx[i + 1]! * 3, idx[i + 2]! * 3], at = (a: number, c: number, d: number): V3 => [P[p]! * a + P[q]! * c + P[r]! * d, P[p + 1]! * a + P[q + 1]! * c + P[r + 1]! * d, P[p + 2]! * a + P[q + 2]! * c + P[r + 2]! * d], C = [at(1, 0, 0), at(0, 1, 0), at(0, 0, 1)], big = Math.max(...[0, 1, 2].map((e) => Math.hypot(...C[e]!.map((v, a) => v - C[(e + 1) % 3]![a]!)))) > 6;
      const down = b.nor[p + 1]!, flatOn = !big && down < -0.3 && C.every(([x, y, z]) => { const f = floor(x, y, z); return f !== undefined && y < f + (down < -0.96 ? 0.03 : 0.09) && (soft(x, z) || y > f - 0.12); });
      if (flatOn || (!big && [...C, at(0.5, 0.5, 0), at(0, 0.5, 0.5), at(0.5, 0, 0.5)].every((c) => deep(...c)))) continue;
      for (let j = 0; j < 3; j++) { const v = idx[i + j]!; move[v] = 1; b.idx.push(v); }
    }
    for (let v = 0; v < n; v++) if (move[v]! > 0) { move[v] = w; if (b.fade && v < b.fade.length) fade.push(b.fade[v]!); if (b.free) b.free[w] = b.free[v] ?? 0; if (w !== v) { for (let j = 0; j < 3; j++) { P[w * 3 + j] = P[v * 3 + j]!; b.nor[w * 3 + j] = b.nor[v * 3 + j]!; b.col[w * 3 + j] = b.col[v * 3 + j]!; } b.uv[w * 2] = b.uv[v * 2]!; b.uv[w * 2 + 1] = b.uv[v * 2 + 1]!; } w++; }
    if (b.fade) b.fade = fade; if (b.free) b.free.length = w; P.length = b.nor.length = b.col.length = w * 3; b.uv.length = w * 2; for (let i = 0; i < b.idx.length; i++) b.idx[i] = move[b.idx[i]!]!;
  }
}
