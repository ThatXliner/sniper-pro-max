/** What people brought to the telescope and what holds it together, up close: cabinets, cable drums, sockets, radio gear. All of it is only looked at, so draw it on the kit that `seen` or `instead` hands you. */
import type { Kit } from "../../kit";
import type { SurfaceId } from "../../surfaces";
import type { LooseKind } from "../../kit";
import { beam, paint, prism, unseen, type V2, type V3 } from "../../parts/forms";
import { blend, ends, lathe, luck, near, pare, seen, under, type Luck } from "../../parts/hand";
import { hung as swings } from "../../parts/hung";
import { dish as lit } from "../../parts/lamps";
import { comesOff } from "../../parts/loose";
import { ECHOES, hullOf, machine, runs } from "../../parts/machine";
import { card, limb, noise, placed } from "../../parts/mesh";
import { write } from "../../parts/odds";
import { flat } from "../../shapes";

const TAU = Math.PI * 2, UP: V3 = [0, 1, 0], DARK = 0x24282a, CREAM = 0xf0e8d0, INK = 0x2a2622, HAZARD = 0xf0b41c, RED = 0xc8382a;
/** A plain box nobody bumps into. */
export const bit = (g: Kit, s: SurfaceId, x: number, y: number, z: number, w: number, h: number, d: number, tint = 0xffffff, o: Parameters<Kit["box"]>[7] = {}) => g.box(s, x, y, z, w, h, d, { solid: false, bevel: 0, tint, ...o });
/** A flat piece against an upright face at `x`, seen from its `s` side. Two triangles. */
export const plate = (g: Kit, m: SurfaceId, s: number, x: number, [y0, y1]: V2, [z0, z1]: V2, tint: number) => { const q: V3[] = [[x, y0, z1], [x, y0, z0], [x, y1, z0], [x, y1, z1]]; flat(g, m, s > 0 ? q : q.reverse(), tint, false); };
/** The same, facing along z. */
export const front = (g: Kit, m: SurfaceId, z: number, [x0, x1]: V2, [y0, y1]: V2, tint: number, s = 1) => { const q: V3[] = [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]]; flat(g, m, s > 0 ? q : q.reverse(), tint, false); };
/** A round bar or cone from `a` to `b`. */
export function taper(g: Kit, m: SurfaceId, a: V3, b: V3, r0: number, r1: number, tint: number, seg = 10, caps = true) { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as V3, L = Math.hypot(...d); g.cyl(m, ...a, r0, r1, L, seg, { yaw: Math.atan2(d[0], d[2]), pitch: Math.acos(d[1] / L), solid: false, caps, tint }); }
/** Solid as a plain box to feet, bullets and the bake, and drawn as something better. Stands at `p`, facing `yaw`. */
export function stand(k: Kit, p: V3, yaw: number, [w, h, d]: V3, m: SurfaceId, tint: number, draw: (g: Kit, l: Luck) => void) { const l = luck(p, 7); unseen(k, () => k.box(m, ...p, w, h, d, { yaw, bevel: 0, tint })); seen(k, (g) => placed(g, p, yaw, () => draw(g, l))); }

const NAMES = ["AMP 1", "AMP 2", "HV", "PUMP", "LNA 3", "FAN", "SPARE", "TEA", "AMP 7", "MOTOR", "NOT TEA", "LOUD"] as const;
/** A round flat face that looks along +z. */
export const disc = (g: Kit, m: SurfaceId, x: number, y: number, z: number, r: number, n: number, tint: number, turn = 0) => g.poly(m, Array.from({ length: n }, (_, i): V3 => [x + Math.cos(turn + (i / n) * TAU) * r, y + Math.sin(turn + (i / n) * TAU) * r, z]), [0, 0, 1], Array.from({ length: n }, (_, i): V2 => [Math.cos((i / n) * TAU) * r, Math.sin((i / n) * TAU) * r]), tint, false, false);
/** Sheets of paper: a hit sends them all over the room. */
export const PAPERS: LooseKind = { does: "bursts", bits: [{ n: 9, size: 0.2, hex: 0xf0ead8, cloth: true }, { n: 4, size: 0.12, hex: 0xe0dcc8, cloth: true }], off: ["page_burst", 0.9] };
/** Something live, `w` by `h` by `d` with its foot at the origin: it spits when it's hit. */
export const live = (g: Kit, w: number, h: number, d: number) => machine(g, 1.2, [], { cue: "wire_zap", sparks: true, under: 0.05, hull: hullOf([-w / 2, 0, -d / 2], [w / 2, h, d / 2]) });
/** What a round screen that looks along +z shows while the dish rings and plays it back: one spike for the hit and one for every echo. `hull` is what else sets it off. */
export function spikes(g: Kit, x: number, y: number, z: number, r: number, hull?: ReturnType<typeof hullOf>) {
  const trace = (tall: number) => () => { const pts = [-0.88, -0.5, -0.3, -0.2, -0.08, 0.04, 0.16, 0.28, 0.5, 0.88].map((u, i): V2 => [x + u * r, y + [0, 0.04, -0.1, 0.24, -0.5, 0.86, -0.72, 0.3, -0.06, 0][i]! * r * tall]); for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i]!, b = pts[i + 1]!, L = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (-(b[1] - a[1]) / L) * r * 0.045, v = ((b[0] - a[0]) / L) * r * 0.045; flat(g, "paint", [[a[0] - u, a[1] - v, z + 0.006], [b[0] - u, b[1] - v, z + 0.006], [b[0] + u, b[1] + v, z + 0.006], [a[0] + u, a[1] + v, z + 0.006]], 0xc8ffd8, false); } };
  machine(g, 5.4, [runs([x, y, z], () => disc(g, "paint", x, y, z, r, 14, 0x1f4a38)), ...[{ after: 0, loud: 1 }, ...ECHOES].map(({ after, loud }) => runs([x, y, z], trace(0.25 + 0.75 * loud), { wait: after, secs: 0.7 }))], { cue: hull ? "wire_zap" : null, sparks: !!hull, under: 0.05, hull: hull ?? { pos: [], idx: [] }, hears: true });
}
/** A steel cabinet of electronics, `w` by `h` by `d`, doors along both its long sides, which run along z. It fits inside a plain box of that size. 260 triangles for one two metres long. */
export function cabinet(g: Kit, l: Luck, w: number, h: number, d: number, hex: number) {
  const tint = near(l, hex, 0.07), dull = blend(tint, 0x3a3a34, 0.35), light = blend(tint, 0xffffff, 0.16), X = w / 2 - 0.035, n = Math.max(1, Math.round(d / 0.95)), wide = (d - 0.14) / n, named = Math.floor(l(0, n)), side = l.pick([-1, 1]);
  pare(g, () => bit(g, "rubber", 0, 0, 0, w - 0.14, 0.1, d - 0.14, 0x5a5a58), ends); pare(g, () => g.box("shipPaint", 0, 0.09, 0, X * 2, h - 0.15, d - 0.05, { solid: false, tint, bevel: 0.035 }), ends); bit(g, "shipPaint", 0, h - 0.07, 0, w, 0.07, d, dull);
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
    const z0 = -d / 2 + 0.07 + wide * i, z1 = z0 + wide, m = (z0 + z1) / 2, open = s * (l.one(2) ? 1 : -1), x = s * (X + 0.004), face = s * (X + 0.016), hinge = m - open * (wide / 2 - 0.04);
    plate(g, "rubber", s, x, [0.15, h - 0.11], [z0 + 0.02, z1 - 0.02], DARK); plate(g, "paint", s, s * (X + 0.01), [0.168, h - 0.128], [z0 + 0.036, z1 - 0.036], light); bit(g, "paint", s * (X + 0.02), h * 0.46, m + open * (wide / 2 - 0.1), 0.025, 0.15, 0.035, 0xa8acac); for (const y of [0.24, h - 0.32]) plate(g, "rubber", s, face, [y, y + 0.09], [hinge - 0.02, hinge + 0.02], 0x707070);
    for (let j = 0; j < 4; j++) plate(g, "rubber", s, face, [0.24 + j * 0.05, 0.262 + j * 0.05], [m - wide * 0.24, m + wide * 0.24], DARK);
    if (i === named) { const y = h * 0.74, name = l.pick(NAMES), half = Math.min(wide * 0.36, name.length * 0.036 + 0.03); plate(g, "paint", s, face, [y - 0.06, y + 0.06], [m - half, m + half], CREAM); write(g, name, [face + s * 0.004, y, m], [0, 0, -s], UP, 0.07, INK, { middle: true }); }
    else if (l.one(2)) { const y = h * 0.62, at = (a: number, b: number): V3 => [face, y + b, m - s * a]; flat(g, "paint", [at(-0.1, 0), at(0.1, 0), at(0, 0.17)], HAZARD, false); for (const q of [[0.055, 0.115], [0.025, 0.042]] as const) plate(g, "rubber", s, face + s * 0.004, [y + q[0], y + q[1]], [m - 0.009, m + 0.009], INK); }
  }
  live(g, w, h, d);
  // eyes to lift it by, and where its cables go down
  for (const e of [-1, 1]) bit(g, "rubber", e * (w / 2 - 0.12), h - 0.002, e * (d / 2 - 0.12), 0.03, 0.05, 0.09, 0x707070);
  const z = side * (d / 2 - 0.021); front(g, "rubber", z, [-w * 0.26, w * 0.26], [h * 0.5, h * 0.76], DARK, side); for (let j = 0; j < 4; j++) front(g, "paint", z + side * 0.006, [-w * 0.26, w * 0.26], [h * 0.52 + j * h * 0.062, h * 0.545 + j * h * 0.062], light, side);
  for (const e of [-0.12, 0.02]) taper(g, "rubber", [e, 0.02, z + side * 0.03], [e, h * 0.4, z + side * 0.03], 0.022, 0.022, 0x4a4c4e, 5, false); bit(g, "paint", -0.05, h * 0.36, z + side * 0.01, 0.26, 0.09, 0.09, 0x8a9296);
}
/** A cast counterweight: two halves, a chamfer all round, loops to lift it by and what it weighs. 170 triangles. */
export function weight(g: Kit, l: Luck, w: number, h: number, d: number) {
  const c = near(l, 0xd8d4c4, 0.06), half = d / 2 - 0.012; for (const e of [-1, 1]) g.box("concrete", 0, 0, (e * d) / 4, w, h, half, { solid: false, tint: near(l, c, 0.04), bevel: 0.05 }); bit(g, "rubber", 0, 0.05, 0, w - 0.12, h - 0.12, 0.05, 0x54524c);
  for (const e of [-1, 1]) limb(g, "plating", [[-0.13, h - 0.03, e * d * 0.25], [-0.12, h + 0.08, e * d * 0.25], [0, h + 0.13, e * d * 0.25], [0.12, h + 0.08, e * d * 0.25], [0.13, h - 0.03, e * d * 0.25]], () => 0.018, 3, { solid: false, soup: false, crease: -1, tint: 0x9a6a4a });
  for (const s of [-1, 1]) { const text = l.pick(["4 T", "4 T", "HEAVY", "4 T ISH"]); write(g, text, [s * (w / 2 + 0.004), h * 0.62, l.pick([-1, 1]) * d * 0.25], [0, 0, -s], UP, text.length > 5 ? 0.13 : 0.2, 0x5a5a54, { middle: true, l }); for (let i = 0; i < 8; i++) { const z = -d / 2 + 0.1 + (i * (d - 0.2)) / 8; flat(g, "paint", ([[z, 0.09], [z + 0.1, 0.09], [z + 0.2, 0.25], [z + 0.1, 0.25]] as V2[]).map(([q, y]): V3 => [s * (w / 2 + 0.003), y, q])[s > 0 ? "reverse" : "slice"](), HAZARD, false); } }
}

/** Between two points, along z from the origin: how far, and how steep. */
const slope = (g: Kit, a: V3, b: V3, make: (run: number, rise: number) => void) => placed(g, a, Math.atan2(b[0] - a[0], b[2] - a[2]), () => make(Math.hypot(b[0] - a[0], b[2] - a[2]), b[1] - a[1]));
/** A sheet of the dish that hangs down to the ground by its upper edge, with battens nailed over it and trestles under. */
export function hung(g: Kit, l: Luck, a: V3, b: V3, w: number) {
  slope(g, a, b, (run, rise) => {
    const y = (z: number) => (rise * z) / run, half = w / 2; for (let i = 0; i < 2; i++) prism(g, paint(i ? "paint" : "shipPaint", near(l, i ? 0xdcdacc : 0xccd2cc, 0.05)), "x", -half + i * half + 0.01, i * half - 0.01, [[0, 0.004], [run, rise + 0.004], [run, rise - 0.06], [0, -0.06]], false); for (const e of [-1, 1]) prism(g, paint("plating", 0x8a7468), "x", e * half - 0.03, e * half + 0.03, [[0, 0.03], [run, rise + 0.03], [run, rise - 0.12], [0, -0.12]], false);
    for (let z = 0.5; z < run - 0.3; z += l(0.75, 0.95)) g.box("woodLight", l(-0.04, 0.04), y(z), z, w - l(0.2, 0.5), 0.035, 0.09, { solid: false, bevel: 0, pitch: -Math.atan2(rise, run), yaw: 0, tint: near(l, 0xb89468, 0.14) });
    for (const t of [0.45, 0.8]) if (y(run * t) > 0.7) { const z = run * t; bit(g, "wood", 0, y(z) - 0.2, z, w + 0.3, 0.12, 0.12, 0x96704c); for (const e of [-1, 1]) { bit(g, "wood", e * half, -0.9, z, 0.12, y(z) + 0.72, 0.12, near(l, 0x96704c, 0.1)); } }
  });
}
/** A ramp cast in one, scored so that boots hold, on two legs, with a strip of iron where the wheels hit. */
export function cast(g: Kit, l: Luck, a: V3, b: V3, w: number) {
  slope(g, a, b, (run, rise) => {
    const y = (z: number) => (rise * z) / run, half = w / 2, c = near(l, 0xdcd8c8, 0.06); prism(g, paint("concrete", c), "x", -half, half, [[0, 0], [run, rise], [run, rise - 0.25], [0, -0.25]], false); const lay = (z: number, d: number, m: SurfaceId, tint: number, up: number) => flat(g, m, [[-half + 0.12, y(z) + up, z], [-half + 0.12, y(z + d) + up, z + d], [half - 0.12, y(z + d) + up, z + d], [half - 0.12, y(z) + up, z]], tint, false);
    for (let z = 0.35; z < run - 0.3; z += 0.3) lay(z, 0.045, "concrete", blend(c, 0x2a2824, 0.62), 0.004); lay(run - 0.14, 0.1, "plating", 0x9a6a4a, 0.005); for (const e of [-1, 1]) bit(g, "concrete", e * (half - 0.25), -0.8, run * 0.66, 0.26, y(run * 0.66) + 0.7, 0.3, blend(c, 0x807868, 0.3));
  });
}

/** Dish panels nobody has put up yet, on edge in a rack. `long` along z, on a floor that climbs `tan` for every metre along x. 220 triangles. */
export function spares(g: Kit, l: Luck, long: number, tan: number) {
  const iron = 0x6e5a4c, whites = [0xe4e4da, 0xd4d6ce, 0xf0eee4, 0xc4c8c2];
  for (let i = 0; i < 4; i++) { const x = -0.165 + i * 0.11, y = tan * x + 0.01, h = l(1.24, 1.34) - y, d = long * l(0.86, 0.99); const z = l(-0.04, 0.04) * long, c = near(l, whites[i]!, 0.05), roll = l(-0.02, 0.02); pare(g, () => g.box(i % 2 ? "shipPaint" : "paint", x, y, z, 0.045, h, d, { solid: false, tint: c, bevel: 0, roll }), (u, v) => v < -0.9 || (i > 0 && u < -0.9) || (i < 3 && u > 0.9)); }
  // the folded edge each one bolts down by
  for (const s of [-1, 1]) for (const y of [0.2, 0.66, 1.12]) plate(g, "paint", s, s * 0.212, [y, y + 0.03], [-long * 0.42, long * 0.42], 0x9aa098);
  for (const e of [-1, 1]) { const z = e * long * 0.36; for (const s of [-1, 1]) { beam(g, paint("plating", iron), [s * 0.36, tan * s * 0.36 - 0.01, z], [s * 0.235, 1.4, z], 0.07, 0.05); bit(g, "plating", s * 0.38, tan * s * 0.38 - 0.005, z, 0.2, 0.03, 0.16, iron, { roll: Math.atan(tan) }); } bit(g, "plating", 0, 1.37, z, 0.56, 0.06, 0.08, iron); }
  const s = l.pick([-1, 1]); write(g, l.pick(["SPARE", "THIS WAY UP", "MIND EDGES", "NOT A TABLE"]), [s * 0.232, 0.86, 0], [0, 0, -s], UP, 0.13, 0x5a6468, { middle: true, l });
}

/** A drum of cable on its edge, its axle along x and its middle at the origin. 420 triangles. */
export function drum(g: Kit, l: Luck) {
  const tint = near(l, 0xc8a880, 0.12), R = 0.99, half = l(0.3, 0.75), black = l.pick([0x34363a, 0x2c3a44, 0x5a2c24]);
  for (const e of [-1, 1]) {
    const x = e < 0 ? -0.45 : 0.46; lathe(g, "wood", [x, 0, 0], [[R, 0], [R, 0.08]], { seg: 20, roll: -Math.PI / 2, tint }); for (const [q, s] of [[x, -1], [x + 0.08, 1]] as const) { const rim = Array.from({ length: 20 }, (_, i): V2 => [Math.sin((i / 20) * TAU) * R, -Math.cos((i / 20) * TAU) * R * s]); g.poly("wood", rim.map(([y, z]): V3 => [q, y, z]), [s, 0, 0], rim.map(([y, z]): V2 => [z, y]), tint, false, false); } const out = e < 0 ? x : x + 0.08;
    for (const q of [-0.62, 0, 0.62]) bit(g, "woodLight", out + e * 0.02, q - 0.075, 0, 0.045, 0.15, Math.sqrt(R * R - q * q) * 1.9, blend(tint, 0x6a4a30, 0.35)); g.cyl("plating", e < 0 ? out - 0.05 : out, 0, 0, 0.16, 0.16, 0.05, 9, { roll: -Math.PI / 2, solid: false, tint: 0x8a8078 }); g.cyl("rubber", e < 0 ? out - 0.055 : out + 0.005, 0, 0, 0.07, 0.07, 0.05, 6, { roll: -Math.PI / 2, solid: false });
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.5; plate(g, "zinc", e, out + e * 0.004, [Math.sin(a) * 0.4 - 0.025, Math.sin(a) * 0.4 + 0.025], [Math.cos(a) * 0.4 - 0.025, Math.cos(a) * 0.4 + 0.025], 0x908a80); }
  }
  const line: V2[] = Array.from({ length: 9 }, (_, i) => [half + 0.16 - (i % 2) * 0.045, i * 0.0998]); lathe(g, "rubber", [-0.38, 0, 0], line, { seg: 12, roll: -Math.PI / 2, tint: black });
  const r = half + 0.16, x = l(-0.2, 0.3); limb(g, "rubber", [[x, r * 0.1, r], [x, -0.5, r + 0.12], [x + 0.1, -0.86, r + 0.4], [x + 0.32, -0.9, r + 0.95], [x + 0.2, -0.91, r + 1.4]], () => 0.035, 5, { solid: false, soup: false, crease: -1, tint: black, cap: true });
}

/** A lamp under the dish: a rod from the rib, a deep shade and the glass in it. `y` is the panel over it and `top` where the light hangs. */
export function underLamp(g: Kit, x: number, y: number, z: number, top: number) {
  bit(g, "plating", x, y - 0.05, z, 0.24, 0.04, 0.24, 0x8a8078); swings(g, [x, y - 0.03, z], () => { taper(g, "rubber", [x, top + 0.1, z], [x, y, z], 0.018, 0.018, 0x50585a, 4, false); lathe(g, "enamel", [x, top - 0.1, z], [[0.32, 0], [0.24, 0.12], [0.08, 0.18], [0.05, 0.28]], { seg: 9, tint: 0x3f5a50 }); lathe(g, "paint", [x, top - 0.1, z], [[0.09, 0.15], [0.31, 0]], { seg: 9, tint: 0xf4ecd8 }); lit(g, x, top - 0.07, z, 0.2); }, { light: true, weight: 0.4, most: 0.6, cry: ["hit_metal", 0.4, 1.2] });
}

/** What the end of a thick cable is poured into: a cone, a collar and the pin it hangs by. `from` is where the rope goes off to. */
export function socket(g: Kit, end: V3, from: V3, r: number, tint = 0x8a9296) {
  const d = [from[0] - end[0], from[1] - end[1], from[2] - end[2]] as V3, L = Math.hypot(...d), P = (t: number): V3 => [end[0] + (d[0] / L) * t, end[1] + (d[1] / L) * t, end[2] + (d[2] / L) * t];
  taper(g, "shipPaint", P(-0.05), P(r * 7), r * 2.1, r * 1.25, tint, 9); taper(g, "zinc", P(r * 7), P(r * 8.4), r * 1.5, r * 1.5, 0xb8bcb8, 9); taper(g, "rubber", P(r * 8.4), P(r * 13), r * 1.25, r * 1.02, 0x34383a, 8, false);
}
/** Two cheeks and a pin through them, for a socket to turn on. Across z, its foot at `p`. */
export function cheeks(g: Kit, p: V3, wide: number, high: number, tint = 0x8a9296) { for (const e of [-1, 1]) { const z = p[2] + (e * wide) / 2; prism(g, paint("plating", tint), "z", z - 0.03, z + 0.03, [[p[0] - high * 0.8, p[1]], [p[0] + high * 0.8, p[1]], [p[0] + high * 0.3, p[1] + high], [p[0] - high * 0.3, p[1] + high]], false); } taper(g, "zinc", [p[0], p[1] + high * 0.68, p[2] - wide / 2 - 0.07], [p[0], p[1] + high * 0.68, p[2] + wide / 2 + 0.07], 0.05, 0.05, 0xc8ccc8, 8); }

// ---------------------------------------------------------------- listening

/** A round dial on a panel that faces +z. */
function dial(g: Kit, l: Luck, x: number, y: number, z: number, r: number) { const a = l(-1, 1); disc(g, "rubber", x, y, z + 0.003, r * 1.16, 10, 0x505050); disc(g, "paint", x, y, z + 0.007, r, 10, CREAM); flat(g, "paint", [[x - 0.006, y - r * 0.4, z + 0.011], [x + 0.006, y - r * 0.4, z + 0.011], [x + Math.sin(a) * r * 0.8, y + Math.cos(a) * r * 0.75, z + 0.011]], RED, false); for (const e of [-0.6, 0, 0.6]) front(g, "rubber", z + 0.01, [x + Math.sin(e) * r * 0.86 - 0.004, x + Math.sin(e) * r * 0.86 + 0.004], [y + Math.cos(e) * r * 0.74, y + Math.cos(e) * r * 0.9], INK); }
/** A knob to turn, on the same sort of face. 12 triangles. */
const knob = (g: Kit, x: number, y: number, z: number, r: number, tint: number) => bit(g, "rubber", x, y - r, z + 0.012, r * 1.7, r * 2, 0.026, tint, { bevel: 0 });
/** A reel of tape on a face that looks along +z. */
export function reel(g: Kit, l: Luck, x: number, y: number, z: number, r: number) { const full = l(0.45, 0.85), t = l(0, 2); lathe(g, "rubber", [x, y, z], [[r * full, 0], [r * full, 0.03]], { seg: 10, pitch: Math.PI / 2, tint: 0x6a4a38 }); disc(g, "paint", x, y, z + 0.034, r, 14, l.pick([0xd8dcd8, 0xc8d4d8, 0xd8c8b0])); for (let i = 0; i < 3; i++) { const a = t + (i / 3) * TAU, c = Math.cos(a), s = Math.sin(a), q = (u: number, v: number): V3 => [x + c * u - s * v, y + s * u + c * v, z + 0.037]; flat(g, "rubber", [q(r * 0.28, -r * 0.12), q(r * 0.8, -r * 0.24), q(r * 0.8, r * 0.24), q(r * 0.28, r * 0.12)], 0x5a4638, false); } disc(g, "rubber", x, y, z + 0.042, r * 0.14, 6, 0x303030); }

/** A bay of radio gear, 0.6 wide, 1.9 high and 0.5 deep, its back at z 0. 250 triangles. */
export function bay(g: Kit, l: Luck, x: number, kind: "tape" | "dials" | "scope") {
  const grey = l.pick([0x8a9894, 0xa0a498, 0x7f8f98]), Z = 0.47; bit(g, "enamel", x, 0.05, 0.235, 0.59, 1.85, 0.46, blend(grey, 0x20282a, 0.45)); bit(g, "rubber", x, 0, 0.24, 0.52, 0.06, 0.4, 0x505050);
  let y = 0.12; const unit = (h: number, draw: (m: number) => void, tint = near(l, grey, 0.1)) => { bit(g, "paint", x, y, Z, 0.54, h - 0.012, 0.018, tint); const m = y + h / 2; for (const e of [-0.245, 0.245]) front(g, "rubber", Z + 0.0105, [x + e - 0.008, x + e + 0.008], [m - 0.012, m + 0.012], 0x808080); draw(m); y += h; }, z = Z + 0.01;
  const knobs = (m: number, n = 4) => { for (let i = 0; i < n; i++) knob(g, x - 0.18 + (i * 0.36) / (n - 1), m, z, 0.02, l.pick([0x404448, 0x404448, 0xa83428])); }, vents = (m: number) => { for (let i = 0; i < 4; i++) front(g, "rubber", z + 0.001, [x - 0.2, x + 0.2], [m - 0.07 + i * 0.04, m - 0.055 + i * 0.04], DARK); };
  const lights = (m: number) => { for (let i = 0; i < 6; i++) front(g, i === 2 || l.one(3) ? "lampAmber" : "rubber", z + 0.002, [x - 0.17 + i * 0.06, x - 0.15 + i * 0.06], [m - 0.01, m + 0.01], 0x606060); };
  unit(0.24, vents); unit(0.2, (m) => knobs(m, 5));
  if (kind === "tape") { unit(0.62, (m) => { reel(g, l, x - 0.13, m + 0.13, z, 0.12); reel(g, l, x + 0.13, m + 0.13, z, 0.12); bit(g, "paint", x, m - 0.14, z, 0.2, 0.07, 0.04); for (const e of [-1, 1]) flat(g, "rubber", [[x + e * 0.11, m - 0.1, z + 0.012], [x + e * 0.11 + 0.012, m - 0.1, z + 0.012], [x + e * 0.2 + 0.012, m + 0.05, z + 0.012], [x + e * 0.2, m + 0.05, z + 0.012]], 0x6a4a38, false); knobs(m - 0.24); }); unit(0.36, (m) => { dial(g, l, x - 0.14, m, z, 0.075); dial(g, l, x + 0.06, m, z, 0.075); knobs(m - 0.13, 3); }); }
  else if (kind === "scope") { unit(0.3, (m) => { lights(m + 0.06); knobs(m - 0.05); }); unit(0.44, (m) => { disc(g, "rubber", x - 0.08, m + 0.03, z + 0.01, 0.15, 16, 0x404040); disc(g, "paint", x - 0.08, m + 0.03, z + 0.02, 0.125, 16, 0x1f4a38); spikes(g, x - 0.08, m + 0.03, z + 0.04, 0.122, hullOf([x - 0.3, 0, 0], [x + 0.3, 1.9, 0.5])); const wave = Array.from({ length: 9 }, (_, i): V2 => [x - 0.19 + i * 0.0275, m + 0.03 + (i === 5 ? 0.09 : l(-0.014, 0.014))]); for (let i = 0; i < 8; i++) { const a = wave[i]!, b = wave[i + 1]!; flat(g, "paint", [[a[0], a[1] - 0.005, z + 0.034], [b[0], b[1] - 0.005, z + 0.034], [b[0], b[1] + 0.005, z + 0.034], [a[0], a[1] + 0.005, z + 0.034]], 0x9cf4b8, false); } for (const e of [-0.1, 0, 0.1]) knob(g, x + 0.17, m + 0.03 + e, z, 0.022, 0x404448); }); unit(0.24, vents); }
  else { unit(0.34, (m) => { for (const e of [-0.17, 0, 0.17]) dial(g, l, x + e, m + 0.03, z, 0.066); lights(m - 0.1); }); unit(0.34, (m) => { for (const e of [-0.12, 0.12]) dial(g, l, x + e, m, z, 0.09); }); unit(0.3, (m) => { knobs(m + 0.05, 5); lights(m - 0.06); }); }
  unit(Math.max(0.1, 1.86 - y), (m) => { front(g, "paint", z + 0.002, [x - 0.13, x + 0.13], [m - 0.04, m + 0.04], CREAM); write(g, l.pick(["HISS", "HUM", "BEEP", "MOON", "TAXI", "EAR 2", "SHH"]), [x, m, z + 0.005], [1, 0, 0], UP, 0.055, INK, { middle: true }); });
}

/** Earphones lying on something. */
export function phones(g: Kit, p: V3, yaw: number) { placed(g, p, yaw, () => { limb(g, "rubber", Array.from({ length: 7 }, (_, i): V3 => { const a = Math.PI * (i / 6); return [Math.cos(a) * 0.09, 0.03, Math.sin(a) * 0.12]; }), () => 0.011, 4, { solid: false, soup: false, crease: -1, tint: 0x3a3a3c }); for (const e of [-1, 1]) { g.cyl("rubber", e * 0.09 - 0.02, 0.036, -0.01, 0.036, 0.036, 0.04, 9, { roll: -Math.PI / 2, solid: false, tint: 0x5a3028 }); } }); }
export const mug = (g: Kit, p: V3, tint: number) => comesOff(g, "crockery", () => { lathe(g, "paint", p, [[0.036, 0], [0.04, 0.09], [0.033, 0.086], [0, 0.074]], { seg: 7, tint: (_, j) => (j > 2 ? [0.03, 0.015, 0.006] : [((tint >> 16) & 255) / 255, ((tint >> 8) & 255) / 255, (tint & 255) / 255]) }); limb(g, "paint", [[p[0] + 0.038, p[1] + 0.075, p[2]], [p[0] + 0.07, p[1] + 0.06, p[2]], [p[0] + 0.065, p[1] + 0.03, p[2]], [p[0] + 0.037, p[1] + 0.02, p[2]]], () => 0.007, 3, { solid: false, soup: false, crease: -1, tint }); });

/** A pen recorder and the paper it has let run on to the floor, with the one spike anybody ever ringed. Sits on a table `high` up, over the edge at `edge`. */
export function recorder(g: Kit, l: Luck, x: number, high: number, edge: number) {
  bit(g, "enamel", x, high, edge - 0.27, 0.52, 0.2, 0.34, 0x6f8288); bit(g, "glass", x, high + 0.2, edge - 0.3, 0.44, 0.015, 0.2, 0xffffff); for (const e of [-0.16, 0, 0.16]) knob(g, x + e, high + 0.06, edge - 0.1, 0.02, 0x404448);
  // out over the edge, down, and folded up on the floor
  const W = 0.2, path: V2[] = [[edge - 0.14, high + 0.205], [edge - 0.08, high + 0.2], [edge + 0.03, high + 0.05], [edge + 0.05, high * 0.55], [edge + 0.09, 0.12], [edge + 0.24, 0.02], [edge + 0.62, 0.012], [edge + 0.98, 0.02]], sheet = (i: number, a: number, up = 0): V3 => { const [z, y] = path[i]!, [z2, y2] = path[Math.min(path.length - 1, i + 1)]!, [z0, y0] = path[Math.max(0, i - 1)]!, L = Math.hypot(z2 - z0, y2 - y0); return [x + a + (i > 5 ? (i - 5) * 0.05 : 0), y + ((z2 - z0) / L) * up, z + (-(y2 - y0) / L) * up]; };
  const at = (t: number, a: number, up: number): V3 => { const i = Math.min(path.length - 2, Math.floor(t)), f = t - i, p = sheet(i, a, up), q = sheet(i + 1, a, up); return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f]; };
  for (let i = 0; i + 1 < path.length; i++) flat(g, "cloth", [sheet(i, -W), sheet(i + 1, -W), sheet(i + 1, W), sheet(i, W)], i % 2 ? 0xf6f2e2 : 0xe8e4d4, false);
  const trace = (off: number, tint: number, spike: boolean) => { let last: V2 = [0.3, off]; for (let j = 1; j < 42; j++) { const t = 0.3 + j * 0.16, a = off + (spike && j === 38 ? 0.17 : l(-0.013, 0.013)), p = at(last[0], last[1], 0.006), q = at(t, a, 0.006), w = 0.0035; flat(g, "paint", [[p[0] - w, p[1], p[2]], [q[0] - w, q[1], q[2]], [q[0] + w, q[1], q[2]], [p[0] + w, p[1], p[2]]], tint, false); last = [t, a]; } }; trace(-0.1, 0x30465a, true); trace(0.12, 0x5a4634, false);
  const c = at(6.38, 0.02, 0.012), N = 14; for (let i = 0; i < N; i++) { const P = (j: number, r: number): V3 => { const a = (j / N) * TAU; return [c[0] + Math.cos(a) * r * 1.1, c[1] + 0.004, c[2] + Math.sin(a) * r * 0.7]; }; flat(g, "paint", [P(i, 0.15), P(i + 1, 0.15), P(i + 1, 0.166), P(i, 0.166)].reverse(), RED, false); } write(g, "WOW", [c[0] - 0.02, c[1] + 0.004, c[2] + 0.18], [1, 0, 0], [0, 0, -1], 0.09, RED, { middle: true });
}

/** The desk where somebody listens: 3.6 along x and 0.8 deep, 0.78 high, with gear at the back of it that stands to 1.35. Sat at from +z. */
export function console(g: Kit, l: Luck) {
  const H = 0.78, wood = near(l, 0xb88058, 0.08); bit(g, "wood", 0, H - 0.06, 0, 3.6, 0.06, 0.8, wood); for (const x of [-1.72, -0.55, 0.75, 1.72]) bit(g, "wood", x, 0, 0, 0.06, H - 0.06, 0.7, 0x8a5c40); bit(g, "wood", 0, 0.1, -0.33, 3.4, H - 0.16, 0.03, 0x7a5038);
  for (const [x, w, h] of [[-1.35, 0.6, 0.46], [-0.55, 0.7, 0.56], [0.3, 0.7, 0.5]] as const) for (let i = 0; i < 5; i++) front(g, "rubber", -0.362, [x - w / 2, x + w / 2], [H + h - 0.09 - i * 0.045, H + h - 0.068 - i * 0.045], DARK, -1); for (const [x, y] of [[-1.5, 0.1], [-1.2, 0.14], [-0.75, 0.12], [-0.3, 0.08], [0.45, 0.1]] as const) limb(g, "rubber", [[x, H + y, -0.36], [x, H + y - 0.03, -0.44], [x + 0.05, 0.4, -0.43], [x * 0.8, 0.03, -0.5], [0.1, 0.02, -0.62]], () => 0.013, 3, { solid: false, soup: false, crease: -1, tint: l.pick([0x34383a, 0x34383a, 0x8a3a2c]) });
  for (const [x, w, h] of [[-1.35, 0.7, 0.46], [-0.55, 0.8, 0.56], [0.3, 0.8, 0.5]] as const) { const t = l.pick([0x8a9894, 0x9c9a88, 0x6f8288]); bit(g, "enamel", x, H, -0.2, w, h, 0.32, t); front(g, "paint", -0.038, [x - w / 2 + 0.02, x + w / 2 - 0.02], [H + 0.02, H + h - 0.02], blend(t, 0xffffff, 0.2)); if (h > 0.55) { for (const e of [-0.2, 0.2]) reel(g, l, x + e, H + 0.34, -0.036, 0.17); bit(g, "paint", x, H + 0.08, -0.02, 0.24, 0.07, 0.04, 0xb0b4b4); } else for (let i = 0; i < 3; i++) dial(g, l, x - w * 0.28 + i * w * 0.28, H + h * 0.66, -0.036, 0.075); for (let i = 0; i < 5; i++) knob(g, x - w * 0.32 + i * w * 0.16, H + 0.12 - (h > 0.55 ? 0.07 : 0), -0.036, 0.018, i === 3 ? 0xa83428 : 0x505458); }
  recorder(g, l, 1.3, H, 0.4); phones(g, [-0.7, H, 0.2], 0.4); mug(g, [0.1, H, 0.25], l.pick([0xd8a03a, 0x3f7f9c])); mug(g, [0.24, H, 0.17], 0xe8e4da); comesOff(g, PAPERS, () => { bit(g, "cloth", -1.25, H, 0.2, 0.3, 0.02, 0.22, 0xf0ead8, { yaw: 0.2 }); bit(g, "cloth", -1.2, H + 0.02, 0.21, 0.3, 0.015, 0.22, 0xe0dcc8, { yaw: -0.1 }); write(g, "WOW?", [-1.2, H + 0.037, 0.2], [1, 0, 0], [0, 0, -1], 0.07, 0x2f4f8f, { middle: true, l }); });
}

/** Tapes in their boxes on open shelves, seen from both sides: 3 along x, 0.5 deep, 1.9 high. 700 triangles. */
export function tapes(g: Kit, l: Luck) {
  for (const x of [-1.47, 0, 1.47]) for (const z of [-0.21, 0.21]) bit(g, "enamel", x, 0, z, 0.045, 1.9, 0.045, 0x55696c); for (let j = 0; j < 4; j++) { const y = 0.12 + j * 0.46; bit(g, "enamel", 0, y, 0, 3, 0.03, 0.48, 0x6a8084); for (let x = -1.38; x < 1.36;) { const w = l(0.05, 0.075), run = Math.floor(l(2, 9)); if (l.one(4)) { x += l(0.15, 0.4); continue; } const tint = l.pick([0xc85a38, 0x3f6f88, 0xd8b45a, 0x5a6a5a, 0xe4dcc8, 0x7a3a34]), end = Math.min(1.38, x < 0 && x + run * w > -0.06 ? -0.06 : x + run * w), n = Math.max(1, Math.round((end - x) / w)), v = (end - x) / n; pare(g, () => bit(g, "paint", (x + end) / 2, y + 0.03, 0, end - x, 0.3, 0.33, blend(tint, 0x2a2622, 0.45)), under); for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const a = x + i * v, c = near(l, tint, 0.14), h = 0.3 * l(0.94, 1.04); front(g, "paint", s * 0.172, [a + 0.004, a + v - 0.004], [y + 0.03, y + 0.03 + h], c, s); front(g, "paint", s * 0.176, [a + v * 0.2, a + v * 0.8], [y + 0.12, y + 0.23], CREAM, s); } x = end < 0 && end > -0.07 ? 0.07 : end; } }
  for (const x of [-0.74, 0.74]) front(g, "paint", 0.232, [x - 0.34, x + 0.34], [1.79, 1.93], 0x4a3a30); write(g, "NOISE", [-0.74, 1.86, 0.236], [1, 0, 0], UP, 0.09, CREAM, { middle: true }); write(g, "MORE NOISE", [0.74, 1.86, 0.236], [1, 0, 0], UP, 0.09, CREAM, { middle: true });
}

/** The whole telescope as a model on a plinth 1.7 square and 0.85 high. */
export function model(g: Kit, l: Luck) {
  g.box("wood", 0, 0, 0, 1.7, 0.78, 1.7, { solid: false, tint: 0x8a5c40, bevel: 0.02 }); g.box("woodLight", 0, 0.78, 0, 1.78, 0.07, 1.78, { solid: false, tint: 0xc89a68, bevel: 0.015 }); g.cyl("cloth", 0, 0.85, 0, 0.82, 0.74, 0.05, 24, { solid: false, tint: 0x6a8a48 });
  lathe(g, "paint", [0, 0.936, 0], [[0.62, -0.05], [0.6, 0.012], [0.56, 0.012], [0.4, -0.012], [0.2, -0.028], [0, -0.032]], { seg: 24, tint: (u, j) => (j < 2 ? [0.4, 0.38, 0.34] : Math.floor(u * 24) % 5 === j ? [0.35, 0.34, 0.3] : [0.75, 0.73, 0.66]) }); const Y = 1.16;
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU, c = Math.cos(a), s = Math.sin(a); g.cyl("paint", c * 0.68, 0.88, s * 0.68, 0.028, 0.02, 0.44, 6, { solid: false, tint: 0xd8d4c4 }); g.cyl("paint", c * 0.68, 1.32, s * 0.68, 0.026, 0, 0.05, 5, { solid: false, tint: RED }); for (const e of [-0.03, 0.03]) taper(g, "rubber", [c * 0.67, 1.31, s * 0.67], [c * 0.16 - s * e, Y, s * 0.16 + c * e], 0.004, 0.004, 0x303030, 4, false); const b = ((i + 1) / 3) * TAU; beam(g, paint("zinc", 0xd8dcd8), [c * 0.17, Y, s * 0.17], [Math.cos(b) * 0.17, Y, Math.sin(b) * 0.17], 0.02); }
  lathe(g, "paint", [0.1, 1.0, 0], [[0.03, 0], [0.06, 0.03], [0.05, 0.08], [0, 0.1]], { seg: 10, tint: CREAM }); taper(g, "paint", [-0.14, 0.96, 0], [-0.14, Y, 0], 0.006, 0.016, RED, 6);
  for (const s of [-1, 1]) { const q: V3[] = [[-0.45, 0.42, s * 0.856], [0.45, 0.42, s * 0.856], [0.45, 0.66, s * 0.856], [-0.45, 0.66, s * 0.856]]; flat(g, "paint", s > 0 ? q : q.reverse(), 0xd8a848, false); write(g, "BIG EAR", [0, 0.585, s * 0.86], [s, 0, 0], UP, 0.1, INK, { middle: true }); write(g, s > 0 ? "DO NOT SHOUT" : "IT HEARD YOU", [0, 0.47, s * 0.86], [s, 0, 0], UP, 0.05, INK, { middle: true }); } void l;
}

/** One dish panel on trestles, half mended: 3.2 along x, 1.8 deep, 0.86 high. */
export function mending(g: Kit, l: Luck) {
  for (const x of [-1.1, 1.1]) { bit(g, "wood", x, 0.72, 0, 0.1, 0.08, 1.7, 0xa88058); for (const z of [-0.7, 0.7]) for (const e of [-1, 1]) beam(g, paint("wood", 0x96704c), [x + e * 0.3, 0, z], [x + e * 0.02, 0.74, z * 0.96], 0.07, 0.05); }
  g.box("paint", 0, 0.8, 0, 3.2, 0.04, 1.8, { solid: false, tint: 0xe4e2d8, bevel: 0 }); for (const z of [-0.88, 0.88]) bit(g, "paint", 0, 0.755, z, 3.2, 0.05, 0.03, 0xb8b8ac); for (const x of [-0.8, 0, 0.8]) bit(g, "zinc", x, 0.76, 0, 0.04, 0.04, 1.76, 0xc0c4c0);
  // a patch let in, and rivets waiting to hold it
  bit(g, "shipPaint", 0.7, 0.84, 0.2, 0.7, 0.012, 0.6, 0xc8d0cc, { yaw: 0.06 }); for (let i = 0; i < 9; i++) bit(g, "zinc", 0.4 + (i % 3) * 0.3, 0.852, -0.05 + Math.floor(i / 3) * 0.25, 0.022, 0.008, 0.022, 0x707470); for (let i = 0; i < 5; i++) bit(g, "zinc", -0.2 + l(-0.12, 0.12), 0.84, 0.5 + l(-0.12, 0.12), 0.02, 0.014, 0.02, 0xb8b0a0);
  bit(g, "woodLight", 0.05, 0.845, -0.35, 0.34, 0.03, 0.035, 0xb88858, { yaw: 0.7 }); bit(g, "plating", 0.16, 0.84, -0.44, 0.05, 0.05, 0.12, 0x8a8078, { yaw: 0.7 }); mug(g, [-1.35, 0.84, 0.6], 0x8fa8b0);
}

/** Somebody's log, on a table 1.6 by 0.8 and 0.78 high: the pen that never stops, and what they made of it. 480 triangles. */
export function logbook(g: Kit, l: Luck) {
  bit(g, "wood", 0, 0.72, 0, 1.6, 0.06, 0.8, 0xb88058); for (const x of [-0.72, 0.72]) for (const z of [-0.33, 0.33]) bit(g, "wood", x, 0, z, 0.07, 0.72, 0.07, 0x8a5c40); for (const z of [-0.33, 0.33]) bit(g, "wood", 0, 0.6, z, 1.38, 0.12, 0.03, 0x9a6a48);
  recorder(g, l, 0.36, 0.78, 0.4); mug(g, [-0.62, 0.78, 0.24], l.pick([0xd8a03a, 0x3f7f9c, 0xb8402c])); phones(g, [-0.2, 0.78, -0.12], l(-0.6, 0.6)); comesOff(g, PAPERS, () => { for (let i = 0; i < 4; i++) bit(g, "cloth", -0.45 + l(-0.05, 0.05), 0.78 + i * 0.012, 0.08 + l(-0.05, 0.05), 0.3, 0.012, 0.22, i % 2 ? 0xf4eedc : 0xe4dcc4, { yaw: l(-0.3, 0.3) }); write(g, l.pick(["HISS", "HELLO?", "FROGS"]), [-0.45, 0.832, 0.08], [1, 0, 0], [0, 0, -1], 0.06, 0x2f4f8f, { middle: true, l }); });
}

// ---------------------------------------------------------------- buildings and gardens

/** Boards round a hole in a wall that looks along z, `w` wide from `y0` to `y1` over `p`: a sill if it's a window, a threshold if it's a door. 48 triangles. */
export const frame = (g: Kit, p: V3, yaw: number, w: number, y0: number, y1: number, thick: number, trim: number) => placed(g, p, yaw, () => { for (const e of [-1, 1]) bit(g, "paint", e * (w / 2 + 0.05), y0, 0, 0.12, y1 - y0 + 0.1, thick + 0.08, trim); bit(g, "paint", 0, y1, 0, w + 0.22, 0.12, thick + 0.1, trim); bit(g, y0 ? "paint" : "zinc", 0, y0 ? y0 - 0.06 : 0, 0, w + (y0 ? 0.3 : 0), y0 ? 0.07 : 0.02, thick + (y0 ? 0.2 : 0.06), y0 ? trim : 0xc8ccc8); });

/** Somebody's bed in the trees, 0.9 by 2 along z: it keeps under 0.5 but for the pillow. 170 triangles. */
export function bunk(g: Kit, l: Luck) {
  const wool = l.pick([0xa8483a, 0x3f6f7c]); for (const x of [-0.4, 0.4]) { bit(g, "wood", x, 0.2, 0, 0.06, 0.14, 1.96, 0x9a7048); for (const z of [-0.95, 0.95]) bit(g, "wood", x, 0, z, 0.08, z < 0 ? 0.74 : 0.5, 0.08, 0x8a6040); } bit(g, "wood", 0, 0.5, -0.95, 0.74, 0.2, 0.04, 0x9a7048);
  g.box("cloth", 0, 0.3, 0, 0.78, 0.14, 1.86, { solid: false, tint: 0xe4dcc8, bevel: 0.03 }); g.box("cloth", 0.03, 0.43, -0.68, 0.56, 0.1, 0.34, { solid: false, tint: 0xf0e8d8, bevel: 0.04, yaw: l(-0.2, 0.2) }); g.box("cloth", 0, 0.31, 0.28, 0.86, 0.17, 1.24, { solid: false, tint: wool, bevel: 0.03 }); for (const z of [-0.2, 0.05, 0.7]) flat(g, "cloth", [[-0.42, 0.483, z], [-0.42, 0.483, z + 0.07], [0.42, 0.483, z + 0.07], [0.42, 0.483, z]], CREAM, false);
}

/** A square bed for a palm, as big as the plain block it stands for: four kerbs, earth, and what fell on it. 70 triangles. */
export function planter(g: Kit, l: Luck, w: number, h: number, tint: number) {
  for (let i = 0; i < 4; i++) placed(g, [0, 0, 0], (i * Math.PI) / 2, () => { g.box("limewash", 0, 0, w / 2 - 0.09, w, h, 0.18, { solid: false, bevel: 0, tint: near(l, tint, 0.05) }); front(g, "limewash", w / 2 + 0.004, [-w / 2, w / 2], [0, 0.1], blend(tint, 0x6a5a44, 0.5)); });
  flat(g, "soil", [[-w / 2, h - 0.07, w / 2], [w / 2, h - 0.07, w / 2], [w / 2, h - 0.07, -w / 2], [-w / 2, h - 0.07, -w / 2]], 0xb8a890, false); for (let i = 0; i < 6; i++) { const x = l(-0.6, 0.6), z = l(-0.6, 0.6); lathe(g, "mossRock", [x, h - 0.08, z], [[l(0.05, 0.1), 0], [l(0.03, 0.07), l(0.03, 0.06)], [0, l(0.06, 0.08)]], { seg: 5, yaw: l(0, 6) }); }
}

/** Ivy that has a root and goes somewhere: stems up the wall from `a` to `b`, forking, with leaves all along them. Seen from the side that is on the right of the way from `a` to `b` turned back. */
export function climber(g: Kit, l: Luck, a: V3, b: V3, high: number) {
  const L = Math.hypot(b[0] - a[0], b[2] - a[2]), d: V3 = [(b[0] - a[0]) / L, 0, (b[2] - a[2]) / L], out: V3 = [-d[2], 0, d[0]], at = (u: number, v: number, o: number): V3 => [a[0] + d[0] * u + out[0] * o, a[1] + v, a[2] + d[2] * u + out[2] * o];
  const leaf = (u: number, v: number, s: number) => { const t = l(-1.1, 1.1), c = Math.cos(t), n = Math.sin(t), f = l(0.42, 0.85); card(g, { cell: "ivy", at: at(u - n * s * 0.45, v - c * s * 0.45, l(0.02, 0.08)), dir: [d[0] * n + out[0] * 0.22, c, d[2] * n + out[2] * 0.22], side: [d[0] * c, -n, d[2] * c], long: s, wide: s * l(0.7, 1.05), round: at(u, v - 0.5, -1.5), tint: [f, f, f * l(0.8, 1)] }); };
  const stem = (u: number, v: number, lean: number, len: number, r: number, forks: number) => { let p: V2 = [u, v]; const n = Math.ceil(len / 0.42); for (let i = 0; i < n; i++) { lean += l(-0.32, 0.32); lean *= 0.9; const q: V2 = [p[0] + Math.sin(lean) * 0.42, Math.min(high, p[1] + Math.cos(lean) * 0.42)], w = r * (1 - (i / n) * 0.7), c = Math.cos(lean) * w, s = Math.sin(lean) * w; if (q[0] < 0.1 || q[0] > L - 0.1) return; const o = [at(p[0] - c, p[1] + s, 0.012), at(p[0] + c, p[1] - s, 0.012), at(q[0] + c, q[1] - s, 0.012), at(q[0] - c, q[1] + s, 0.012)]; flat(g, "bark", g.mirrored ? o : o, 0x8a7458, false); if (v + i * 0.42 > 0.3 || i) for (let j = 0; j < 5; j++) leaf(q[0] + l(-0.24, 0.24), q[1] + l(-0.36, 0.14), l(0.26, 0.5) * (1 - (i / n) * 0.4)); if (forks && i > 0 && l.one(3)) stem(q[0], q[1], lean + l.pick([-0.9, 0.9]), len * 0.55, r * 0.6, forks - 1); p = q; if (p[1] >= high) return; } };
  for (let u = l(0.6, 2); u < L - 0.5; u += l(2, 5)) { const grown = l(0.45, 1.1); stem(u, 0, l(-0.3, 0.3), high * grown, 0.035, 2); for (let i = 0; i < 6; i++) leaf(u + l(-0.6, 0.6), l(0.08, 0.3), l(0.25, 0.45)); }
}

/** The dish they practised on, tipped to look out over the big one: a bowl with a thickness and a rolled rim, ribs behind it and a yoke to swing in. Its foot is at `foot` below. 1000 triangles. */
export function little(g: Kit, l: Luck) {
  const N = 32, radii = [0.02, 0.8, 1.6, 2.4, 3, 3.56], P = Array.from({ length: N }, (_, i) => radii.map((r): V3 => [Math.cos((i / N) * TAU) * r, r * r * 0.075, Math.sin((i / N) * TAU) * r])), up = P.map((row) => row.map(([x, y, z]): V3 => [x, y - 0.07, z])), hue = l(0, 9), shade = (f: number) => (i: number, j: number): V3 => { const v = f * (1 - (j < 2 ? 0.14 : 0) - 0.09 * noise(i * 0.7 + hue, j * 0.8)); return [v, v, v * 0.95]; };
  for (const [Q, f, side] of [[P, 0.92, 1], [up, 0.7, -1]] as const) for (let i = 0; i < N; i++) for (let j = 0; j + 1 < radii.length; j++) { const A = Q[i]!, B = Q[(i + 1) % N]!, c = shade(f)(Math.floor(i / 4), j).map((v) => Math.round(255 * Math.sqrt(v))), q = [A[j]!, B[j]!, B[j + 1]!, A[j + 1]!]; flat(g, "limewash", side > 0 ? q : q.reverse(), (c[0]! << 16) | (c[1]! << 8) | c[2]!, false); }
  const rim = Array.from({ length: 33 }, (_, i): V3 => [Math.cos((i / 32) * TAU) * 3.57, 0.92, Math.sin((i / 32) * TAU) * 3.57]); limb(g, "paint", rim, () => 0.055, 5, { solid: false, soup: false, crease: -1, tint: 0xd8583a });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, c = Math.cos(a), s = Math.sin(a); for (const [p, q] of [[0.4, 2], [2, 3.4]] as const) beam(g, paint("plating", 0x8a9296), [c * p, p * p * 0.075 - 0.13, s * p], [c * q, q * q * 0.075 - 0.13, s * q], 0.05, 0.14); flat(g, "plating", ([[0.3, -0.008], [3.5, -0.008], [3.5, 0.008], [0.3, 0.008]] as V2[]).map(([r, t]): V3 => [Math.cos(a + 0.39 + t / Math.max(0.6, r / 2)) * r, r * r * 0.075 + 0.008, Math.sin(a + 0.39 + t / Math.max(0.6, r / 2)) * r]).reverse(), 0x7a807c, false); }
  for (const a of [0, 2.1, 4.2]) taper(g, "shipPaint", [Math.cos(a) * 3.4, 0.85, Math.sin(a) * 3.4], [Math.cos(a) * 0.2, 2.66, Math.sin(a) * 0.2], 0.035, 0.035, 0x8a9296, 6, false); lathe(g, "shipPaint", [0, 2.3, 0], [[0, 0.02], [0.2, 0], [0.26, 0.06], [0.24, 0.3], [0.18, 0.42], [0.18, 0.62], [0, 0.68]], { seg: 12, tint: 0xd8583a }); lathe(g, "plating", [0, -0.62, 0], [[0.42, -0.05], [0.56, 0.1], [0.6, 0.5], [0.4, 0.6]], { seg: 12, tint: 0x8a9296 }); void l;
}

/** Three wires along `line`, on posts that have had enough, and what they are meant to say. Drawn in place of cables of a hundred triangles each. */
export function strands(g: Kit, land: { y(x: number, z: number): number }, line: readonly V2[], h: number) {
  const [a, b] = line as [V2, V2], n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 3), l = luck([a[0], h, Math.abs(a[1])], 6), P = (i: number, up: number): V3 => { const x = a[0] + ((b[0] - a[0]) * i) / n, z = a[1] + ((b[1] - a[1]) * i) / n; return [x, land.y(x, z) + up, z]; };
  for (let i = 0; i <= n; i++) { bit(g, "wood", ...P(i, -0.2), 0.12, h + 0.3, 0.12, near(l, 0x9a8f80, 0.12), { yaw: l(-0.2, 0.2), roll: l(-0.03, 0.03), pitch: l(-0.03, 0.03) }); if (i < n) for (const y of [0.58, 1.17, 1.75]) { const mid = P(i + 0.5, y - l(0.02, 0.09)), from = P(i, y), to = P(i + 1, y); taper(g, "rubber", from, mid, 0.011, 0.011, 0x8a8a84, 3, false); taper(g, "rubber", mid, to, 0.011, 0.011, 0x8a8a84, 3, false); } }
  const q = P((n >> 1) + 0.5, 0.92); swings(g, [q[0], q[1] + 0.4, q[2]], () => { bit(g, "paint", q[0], q[1], q[2], 0.03, 0.4, 0.9, CREAM); for (const e of [-1, 1]) write(g, "NO DOGS", [q[0] + e * 0.019, q[1] + 0.2, q[2]], [0, 0, -e], UP, 0.15, RED, { middle: true, l }); }, { yoke: [0, 1], weight: 0.3, most: 1, cry: ["hit_metal", 0.6, 1.15] });
}
