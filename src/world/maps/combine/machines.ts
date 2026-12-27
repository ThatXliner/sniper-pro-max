/** The farm's machinery and tanks as they look from close by. All of it is only drawn: `combine.ts` says what stops feet and bullets. */
import type { Kit } from "../../kit";
import type { SurfaceId } from "../../surfaces";
import { block8, flat, unseen } from "../../shapes";
import { bar, tube } from "./bits";
import { paint, pole, type V2, type V3 } from "../../parts/forms";
import { blend, lathe, luck, uneven, type Lathe } from "../../parts/hand";
import { batch, hoop, loft, noise, placed, rgb, skin } from "../../parts/mesh";
import { write } from "../../parts/odds";

const TAU = Math.PI * 2, DARK = 0x2a3034, STEEL = 0x9aa4a8;
/** Builds, then takes away everything it drew in one surface. For parts whose trim is wrong here. */
export function without(k: Kit, s: SurfaceId, make: () => void) { const b = batch(k, s), n = b.pos.length / 3, i = b.idx.length; make(); b.pos.length = b.nor.length = b.col.length = n * 3; b.uv.length = n * 2; b.idx.length = i; }

/** A steel cabinet on a plinth: two doors with a gap between them, hinges, a handle, slats to breathe through and a warning. It opens on both long sides. */
export function cabinet(g: Kit, p: V3, [w, h, d]: V3, yaw: number, tint: number, word: string) {
  placed(g, p, yaw, () => {
    g.box("concrete", 0, -0.12, 0, w + 0.14, 0.24, d + 0.14, { bevel: 0, tint: 0xc8c4b8 }); g.box("shipPaint", 0, 0.12, 0, w - 0.06, h - 0.18, d - 0.06, { bevel: 0.02, tint }); g.box("shipPaint", 0, h - 0.07, 0, w + 0.06, 0.07, d + 0.06, { bevel: 0.015, tint: blend(tint, 0xffffff, 0.2) });
    const q = w / 4, face = d / 2 - 0.03, pale = blend(tint, 0xffffff, 0.12);
    for (const s of [-1, 1]) for (const e of [-1, 1]) {
      g.box("shipPaint", e * q, 0.2, s * (face + 0.012), w / 2 - 0.1, h - 0.34, 0.024, { bevel: 0, tint: pale }); for (const y of [0.3, h - 0.36]) g.box("plating", e * (w / 2 - 0.05), y, s * (face + 0.02), 0.045, 0.13, 0.05, { bevel: 0, tint: STEEL });
      for (let i = 0; i < 4; i++) flat(g, "tyre", [[-1, 0], [1, 0], [1, 1], [-1, 1]].map(([u, v]): V3 => [e * q + s * u! * (q - 0.16), 0.32 + i * 0.07 + v! * 0.028, s * (face + 0.028)]), 0x20262a);
      if (e > 0) { g.box("tyre", 0.1 * s, h * 0.52, s * (face + 0.045), 0.035, 0.2, 0.05, { bevel: 0, tint: 0x1c2023 }); const Y = h * 0.74, x = -s * q; flat(g, "shipPaint", [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]): V3 => [x + s * u! * 0.2, Y + v! * 0.1, s * (face + 0.03)]), 0xf0c832); write(g, word, [x, Y, s * (face + 0.034)], [s, 0, 0], [0, 1, 0], 0.1, 0x20242a, { middle: true }); }
    }
  });
}
/** A bin the grain is tipped in: its sides fold outward at the lip, ribs hold them, and what's left lies in a heap. */
export function hopper(g: Kit, p: V3, [w, h, d]: V3, tint: number) {
  placed(g, p, 0, () => {
    const lo = [w / 2 - 0.12, d / 2 - 0.12], hi = [w / 2 + 0.03, d / 2 + 0.03], c = (r: number[], y: number): V3[] => [[-r[0]!, y, -r[1]!], [r[0]!, y, -r[1]!], [r[0]!, y, r[1]!], [-r[0]!, y, r[1]!]], a = c(lo, 0.16), b = c(hi, h), i0 = c([hi[0]! - 0.05, hi[1]! - 0.05], h), i1 = c([lo[0]!, lo[1]!], h - 0.42);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; flat(g, "shipPaint", [a[j]!, a[i]!, b[i]!, b[j]!], tint); flat(g, "shipPaint", [b[j]!, b[i]!, i0[i]!, i0[j]!], blend(tint, 0xffffff, 0.35)); flat(g, "plating", [i0[j]!, i0[i]!, i1[i]!, i1[j]!], 0xb8b0a0); for (const t of [0.25, 0.75]) { const m = (P: V3, Q: V3): V3 => [P[0] + (Q[0] - P[0]) * t, P[1], P[2] + (Q[2] - P[2]) * t]; bar(g, "shipPaint", m(a[i]!, a[j]!), m(b[i]!, b[j]!), 0.07, 0.07, blend(tint, 0, 0.3)); } }
    for (const x of [-1, 1]) for (const z of [-1, 1]) g.box("shipPaint", x * (w / 2 - 0.16), 0, z * (d / 2 - 0.16), 0.12, 0.3, 0.12, { bevel: 0, tint: DARK });
    grain(g, [0, h - 0.36, 0], w / 2 - 0.09, d / 2 - 0.09, 0.34); write(g, "OATS", [w / 2 - 0.03, h * 0.5, 0], [0, 0, -1], [0.17, 1, 0], 0.26, 0xf0e8d0, { middle: true });
  });
}
/** A heap of loose grain filling a box `rx` by `rz` from its middle. */
function grain(g: Kit, p: V3, rx: number, rz: number, high: number) { const N = 6; skin(g, "thatch", Array.from({ length: N + 1 }, (_, i) => Array.from({ length: N + 1 }, (_, j): V3 => { const u = 1 - (i / N) * 2, v = 1 - (j / N) * 2; return [p[0] - u * rx, p[1] + high * Math.max(0, 1 - Math.hypot(u, v * 0.9)) + 0.06 * noise(i * 1.7, j * 1.3), p[2] + v * rz]; })), { solid: false, soup: false, tint: 0xe8b860, crease: 0.2 }); }
/** What's still on the belt when it stops: a low ridge of grain along the middle, thin in places. `at` gives a point along the belt. */
export function spill(g: Kit, at: (t: number, side: number, up: number) => V3) { const n = 26; skin(g, "thatch", Array.from({ length: n + 1 }, (_, i) => [-1, 0, 1].map((s): V3 => { const q = noise(i * 0.7, 4.2), r = 0.08 + 0.34 * q; return at(0.04 + (i / n) * 0.9, s * r * (1 + 0.3 * noise(i * 1.9, s + 3)), s ? 0.004 : 0.03 + 0.1 * q); })), { solid: false, soup: false, tint: 0xe8b860, crease: -1 }); }

/** What makes a tin drum a grain silo: rings of bolts, a hoop at the foot and the eaves, a roof with ribs, a hatch at the bottom and a caged ladder up to it. */
export function siloTrim(g: Kit, x: number, y: number, z: number, r: number, high: number) {
  const zinc = 0xc8d0d2, tone: Lathe["tint"] = (u) => { const f = 0.62 + 0.1 * (Math.round(u * 24) % 2); return [f, f * 1.03, f * 1.05]; };
  for (const q of [0.34, high * 0.34, high * 0.67, high + 0.1]) lathe(g, "shipPaint", [x, y + q, z], [[r + 0.055, 0], [r + 0.055, 0.12]], { seg: 24, tint: zinc });
  lathe(g, "shipPaint", [x, y + high + 0.24, z], [[r + 0.16, 0], [r + 0.16, 0.06], [0.42, r * 0.62 + 0.06], [0.42, r * 0.62 + 0.3], [0.52, r * 0.62 + 0.32], [0, r * 0.62 + 0.5]], { seg: 24, tint: tone });
  const L = z - r - 0.14; for (let q = 0.6; q < high; q += 0.38) flat(g, "plating", [[x - 0.2, y + q, L - 0.016], [x - 0.2, y + q + 0.032, L - 0.016], [x + 0.2, y + q + 0.032, L - 0.016], [x + 0.2, y + q, L - 0.016]], STEEL); for (const e of [-0.21, 0.21]) g.box("plating", x + e, y + 0.4, L, 0.035, high, 0.05, { bevel: 0, tint: STEEL });
  // a door to get at the last of it with a shovel, and the chute beside it
  const a = -Math.PI / 2 - 0.42, c = Math.cos(a), s = Math.sin(a), yaw = Math.PI / 2 - a, P = (u: number, v: number, o: number): V3 => [x + c * (r + o) - s * u, y + v, z + s * (r + o) + c * u];
  for (const [u, v, o, w, h, d, t] of [[0, 0.5, 0.02, 0.96, 1.36, 0.16, 0x8a979c], [0, 0.56, 0.05, 0.8, 1.24, 0.14, 0xd8b040], [0, 1.1, 0.14, 0.62, 0.05, 0.05, DARK], [0.3, 0.95, 0.15, 0.06, 0.34, 0.05, DARK]] as const) g.box("shipPaint", ...P(u, v, o), w, h, d, { yaw, tint: t, bevel: 0 });
}

// ---------------------------------------------------------------- the harvester

/** A big tyre: a tread with bars that wrap over its shoulder, and a dished rim bolted to the axle. It stands on y 0, turning about x. */
function wheel(g: Kit, x: number, z: number, r: number, w: number, hub: number, lugs = 14) {
  const s = Math.sign(x) || 1, side = -Math.PI / 2 * s, at: V3 = [x - (s * w) / 2, r, z], n = r > 0.6 ? 20 : 14;
  lathe(g, "tyre", at, [[r * 0.6, 0], [r * 0.9, 0], [r * 0.97, w * 0.14], [r * 0.97, w * 0.86], [r * 0.9, w], [r * 0.62, w], [r * 0.58, w * 0.9]], { seg: n, roll: side, tint: 0x5a5a58, from: r > 0.6 ? 0 : 1 });
  lathe(g, "shipPaint", at, [[r * 0.6, w * 0.93], [r * 0.56, w * 0.93], [r * 0.46, w * 0.58], [r * 0.22, w * 0.62], [r * 0.2, w * 0.8], [0, w * 0.82]], { seg: 14, roll: side, tint: hub });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; g.box("plating", x + s * w * 0.13, r + Math.sin(a) * r * 0.32 - 0.02, z + Math.cos(a) * r * 0.32, 0.04, 0.04, 0.04, { bevel: 0, tint: 0x6a7276 }); }
  for (let i = 0; i < lugs; i++) for (const e of [-1, 1]) { const a = ((i + (e > 0 ? 0.5 : 0)) / lugs) * TAU, b = a + 0.2, P = (t: number, u: number, q: number): V3 => [x + e * u * w, r + Math.sin(t) * q, z + Math.cos(t) * q], [q0, q1] = [r * 0.965, r * 1.0], f = (t: number) => t + 0.13; block8(g, "tyre", [P(b, 0.02, q0), P(f(b), 0.02, q0), P(f(a), 0.49, q0 - 0.05), P(a, 0.49, q0 - 0.05), P(b, 0.02, q1), P(f(b), 0.02, q1), P(f(a), 0.49, q1), P(a, 0.49, q1)], 0x4c4c4a); }
}
/** Panels on the side of the machine: x, then a rectangle along z and y. */
const plate = (g: Kit, s: SurfaceId, x: number, z0: number, z1: number, y0: number, y1: number, tint: number, lean = 0) => flat(g, s, x > 0 ? [[x, y0, z1], [x, y0, z0], [x - lean, y1, z0], [x - lean, y1, z1]] : [[x, y0, z0], [x, y0, z1], [x + lean, y1, z1], [x + lean, y1, z0]], tint);
/** What of it is in the way, the same boxes as `combine` in vehicles.ts. The top is a perch at 3.4. */
export function harvesterHull(k: Kit) { unseen(k, () => { const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, s: SurfaceId = "panel") => k.slab(s, x0, x1, y0, y1, z0, z1, { bevel: 0, tint: 0xa85040 }); box(-1.42, 1.42, 0.9, 3.36, -3.1, 1.2); box(-0.92, 0.92, 0.9, 3.5, 1.2, 2.7); for (const e of [-1, 1]) { box(e * 1.45 - 0.32, e * 1.45 + 0.32, 0, 1.7, 0.05, 1.45, "tyre"); box(e * 1.15 - 0.2, e * 1.15 + 0.2, 0, 0.95, -3, -2.2, "tyre"); } box(-2.7, 2.7, 0.05, 1.15, 3, 4.1); box(-0.6, 0.6, 0.3, 1.2, 1.2, 3); }); }
/** The machine the place is known for, nose along +z, drawn round `harvesterHull`. */
export function harvester(g: Kit, tint: number, name: string) {
  const dim = blend(tint, 0, 0.35), cream = 0xf0e4bc, S: SurfaceId = "shipPaint", l = luck([0, 0, 0], 8); {
    // body: a skirted lower half, the grain tank above it with a flared collar, the engine deck behind
    const soft = { solid: false, soup: false, crease: 0.72 } as const, body = (tone: number, at: readonly (readonly [number, number, number, number, number])[]) => loft(g, S, at.map(([z, w, a, b, r]) => hoop(z, w, a, b, r, 2)), { ...soft, tint: (i, j) => { const c = rgb(tone), f = 0.88 + 0.16 * noise(i * 1.3, j * 2.1 + 5); return [c[0] * f, c[1] * f, c[2] * f]; } });
    body(tint, [[-3.4, 1.05, 1.35, 2.25, 0.18], [-3.1, 1.36, 1.05, 2.85, 0.22], [-1.5, 1.4, 0.95, 2.95, 0.16], [1.15, 1.4, 0.95, 2.95, 0.1]]); block8(g, S, [[-1.2, 2.9, -1.35], [1.2, 2.9, -1.35], [1.2, 2.9, 1.1], [-1.2, 2.9, 1.1], [-1.42, 3.34, -1.55], [1.42, 3.34, -1.55], [1.42, 3.34, 1.2], [-1.42, 3.34, 1.2]], cream);
    // the tank stays full, so there's something to stand on
    skin(g, "thatch", [0, 1, 2, 3, 4].map((i) => [0, 1, 2, 3, 4].map((j): V3 => [-1.36 + i * 0.68, 3.345 + 0.05 * noise(i * 2.1, j * 1.7) * (i % 4 && j % 4 ? 1 : 0), 1.14 - j * 0.66])), { ...soft, tint: 0xe8b860, crease: 0 });
    g.box(S, 0, 2.84, -2.35, 2.3, 0.5, 1.3, { bevel: 0.04, tint: dim }); for (let i = 0; i < 6; i++) g.box("tyre", 0, 3.341, -2.86 + i * 0.13, 1.5, 0.008, 0.06, { bevel: 0, tint: 0x1c2124 });
    for (const e of [-1, 1]) {
      // side doors with a gap round each, slats over the radiator, a pale stripe and the maker's name along it
      const X = e * 1.408; for (const [z0, z1, y0, y1, t] of [[-3.0, -2.02, 1.35, 2.15, dim], [-1.97, -0.62, 1.3, 2.15, tint], [-0.57, 1.05, 1.68, 2.15, tint], [-3.0, 1.12, 2.21, 2.52, cream]] as const) { plate(g, "tyre", X, z0 - 0.02, z1 + 0.02, y0 - 0.02, y1 + 0.02, 0x20262a); plate(g, S, X + e * 0.006, z0, z1, y0, y1, t); }
      for (let i = 0; i < 6; i++) plate(g, "tyre", X + e * 0.012, -2.9, -2.12, 1.44 + i * 0.11, 1.49 + i * 0.11, 0x20262a); write(g, name, [X + e * 0.014, 2.365, -1.0], [0, 0, -e], [0, 1, 0], 0.22, tint, { middle: true, thick: 0.04 });
      for (const [z, y] of [[-1.28, 1.95], [0.24, 1.95]] as const) g.box("tyre", X + e * 0.012, y, z, 0.03, 0.045, 0.2, { bevel: 0, tint: 0x15191b }); plate(g, S, X + e * 0.013, -1.75, -1.5, 1.42, 1.67, 0xf0c832);
      // belt and pulleys behind the front wheel, where the guard has been left off
      for (const [z, y, r] of [[-1.55, 1.16, 0.2], [-0.35, 1.2, 0.13]] as const) lathe(g, "plating", [e * 1.4, y, z], [[r, 0], [r, 0.03], [r * 0.8, 0.045], [r, 0.06], [r, 0.09], [0, 0.07]], { seg: 10, roll: -Math.PI / 2 * e, tint: 0x9aa4a6 }); for (const u of [-1, 1]) bar(g, "tyre", [e * 1.45, 1.185 + u * 0.19, -1.55], [e * 1.45, 1.21 + u * 0.13, -0.35], 0.045, 0.015, 0x1c2022);
      wheel(g, e * 1.45, 0.75, 0.9, 0.62, cream, 13); wheel(g, e * 1.15, -2.6, 0.52, 0.34, cream, 11); lathe(g, "paint", [e * 0.88, 1.9, -3.37], [[0.09, 0], [0.09, 0.04], [0, 0.06]], { seg: 8, pitch: -Math.PI / 2, tint: 0xc8301c });
      // mirrors out on their arms, working lights over the glass
      tube(g, "tyre", [e * 0.86, 3.1, 2.4], [e * 1.36, 3.0, 2.62], 0.018, DARK, 5); g.box("tyre", e * 1.38, 2.68, 2.62, 0.22, 0.36, 0.05, { bevel: 0, tint: 0x20262a }); for (const x of [0.32, 0.68]) lathe(g, "lens", [e * x, 3.41, 2.6], [[0.075, 0], [0.09, 0.06], [0, 0.07]], { seg: 8, pitch: Math.PI / 2, tint: 0xf4f0dc });
    }
    g.box(S, 0, 0.42, -2.6, 2.1, 0.2, 0.2, { bevel: 0, tint: DARK }); g.box(S, 0, 0.78, 0.75, 2.4, 0.26, 0.3, { bevel: 0, tint: DARK });
    // cab: posts, a big pane in front, a seat and a wheel behind it, a door with a handle and a roof that overhangs
    loft(g, "glass", ([[1.2, 3.35], [1.3, 3.38], [2.5, 3.38], [2.74, 2.0]] as V2[]).map(([z, y]) => hoop(z, 0.86, 1.86, y, 0.05, 2)), { ...soft, crease: 0.8 }); g.box(S, 0, 3.38, 1.92, 1.96, 0.12, 1.72, { bevel: 0.04, tint: cream }); g.box(S, 0, 1.58, 1.98, 1.82, 0.3, 1.5, { bevel: 0.03, tint }); for (const e of [-1, 1]) { bar(g, S, [e * 0.87, 1.88, 2.73], [e * 0.87, 3.4, 2.5], 0.07, 0.07, DARK); g.box(S, e * 0.87, 1.88, 1.26, 0.07, 1.5, 0.07, { bevel: 0, tint: DARK }); g.box(S, e * 0.874, 1.88, 1.92, 0.04, 1.5, 0.05, { bevel: 0, tint: DARK }); } g.box("tyre", -0.895, 2.35, 1.84, 0.03, 0.05, 0.16, { bevel: 0, tint: 0x15191b });
    lathe(g, "paint", [0.7, 3.5, 1.3], [[0.07, 0], [0.07, 0.12], [0, 0.16]], { seg: 8, tint: 0xe88420 }); bar(g, "tyre", [0.1, 1.9, 2.745], [-0.34, 2.72, 2.655], 0.02, 0.03, 0x15191b);
    // ladder and landing on the left, rail in the farm's paint
    g.box("tread", -1.2, 1.84, 1.62, 0.6, 0.05, 0.8, { bevel: 0 }); for (let i = 0; i < 5; i++) g.box("tread", -1.62, 0.5 + i * 0.3, 1.62, 0.22, 0.035, 0.5, { bevel: 0 }); for (const z of [1.36, 1.88]) { bar(g, S, [-1.68, 0.42, z], [-1.5, 1.9, z], 0.04, 0.05, DARK); tube(g, S, [-1.5, 1.86, z], [-1.5, 2.8, z], 0.022, 0xe0b430, 6); } tube(g, S, [-1.5, 2.8, 1.36], [-1.5, 2.8, 1.88], 0.022, 0xe0b430, 6);
    // throat, and the header in front: back sheet, floor, dividers, the auger with its flights, the reel
    const H = 2.7; block8(g, S, [[-0.6, 0.9, 1.1], [0.6, 0.9, 1.1], [0.6, 0.25, 3], [-0.6, 0.25, 3], [-0.6, 1.6, 1.1], [0.6, 1.6, 1.1], [0.6, 0.95, 3], [-0.6, 0.95, 3]], dim); for (const e of [-1, 1]) tube(g, "plating", [e * 0.72, 0.85, 1.2], [e * 0.72, 0.5, 2.95], 0.05, STEEL, 7);
    g.box(S, 0, 0.18, 3.03, H * 2, 0.97, 0.06, { bevel: 0, tint }); g.box(S, 0, 1.12, 3.0, H * 2, 0.09, 0.14, { bevel: 0, tint: dim }); for (const x of [-1.8, -0.9, 0.9, 1.8]) g.box(S, x, 0.2, 2.97, 0.08, 0.9, 0.08, { bevel: 0, tint: dim }); g.box("plating", 0, 0.12, 3.75, H * 2, 0.05, 1.4, { bevel: 0, tint: 0xb0b4b0 });
    for (const e of [-1, 1]) { block8(g, S, [[e * H - 0.05, 0.1, 3], [e * H + 0.05, 0.1, 3], [e * H + 0.05, 0.08, 4.75], [e * H - 0.05, 0.08, 4.75], [e * H - 0.05, 1.18, 3], [e * H + 0.05, 1.18, 3], [e * H + 0.05, 0.18, 4.75], [e * H - 0.05, 0.18, 4.75]], tint); plate(g, S, e * (H + 0.055), 3.1, 3.4, 0.55, 0.85, 0xf0c832); bar(g, S, [e * (H - 0.09), 1.12, 3.05], [e * (H - 0.09), 0.98, 4.05], 0.06, 0.09, dim); }
    tube(g, "plating", [-H + 0.06, 0.47, 3.42], [H - 0.06, 0.47, 3.42], 0.13, 0x9aa09c, 9); for (let i = 0; i < 26; i++) { const e = i < 13 ? -1 : 1, x = e * (0.34 + (i % 13) * 0.18), a = i * 1.25; g.box("plating", x, 0.47 + Math.cos(a) * 0.17 - 0.09, 3.42 + Math.sin(a) * 0.17, 0.02, 0.18, 0.28, { pitch: a, yaw: 0.35 * e, bevel: 0, tint: 0xb8bcb8 }); }
    const R = 0.55, cy = 0.98, cz = 4.05; tube(g, "plating", [-H + 0.1, cy, cz], [H - 0.1, cy, cz], 0.055, 0x6a6458, 8); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.2, y = cy + Math.sin(a) * R, z = cz + Math.cos(a) * R; bar(g, "wood", [-H + 0.12, y, z], [H - 0.12, y, z], 0.03, 0.08, 0xe0b430); for (const x of [-H + 0.16, 0, H - 0.16]) bar(g, "plating", [x, cy, cz], [x, y, z], 0.03, 0.03, 0xc09430); for (let j = 0; j < 9; j++) { const x = -2.3 + j * 0.575; flat(g, "cloth", [[x - 0.012, y, z], [x + 0.012, y, z], [x, y - 0.24, z - 0.04]], 0x4a4438); } }
    // the knife along the front, and a few stalks it never let go of
    for (let i = 0; i < 24; i++) { const x = -H + 0.16 + (i / 23) * (H * 2 - 0.32); flat(g, "plating", [[x - 0.06, 0.175, 4.44], [x + 0.06, 0.175, 4.44], [x, 0.15, 4.68]], 0xc0c4c0); } for (let i = 0; i < 12; i++) { const x = l(-2.4, 2.4), z = l(3.6, 4.4); bar(g, "thatch", [x, 0.18, z], [x + l(-0.3, 0.3), 0.2 + l(0, 0.2), z + l(-0.35, 0.2)], 0.012, 0.012, 0xf0d080); }
    // unloading spout folded back along the shoulder, exhaust, straw chopper under the tail
    const arm: V3[] = [[1.24, 3.0, -0.55], [1.5, 3.42, -0.85], [1.62, 3.48, -3.5], [1.62, 3.24, -4.05]]; for (let i = 0; i < 3; i++) pole(g, paint(S, tint), arm[i]!, arm[i + 1]!, 0.15, false, 10); lathe(g, "tyre", [1.62, 3.3, -3.95], [[0.17, 0], [0.19, 0.3], [0, 0.29]], { seg: 9, pitch: Math.PI + 0.35, tint: 0x2a2e30 }); lathe(g, "rust", [-0.9, 3.3, -1.95], [[0.085, 0], [0.085, 0.42], [0.06, 0.46], [0.06, 0.74], [0, 0.6]], { seg: 9, tint: 0xb08a70 });
    block8(g, S, [[-0.95, 0.72, -3.75], [0.95, 0.72, -3.75], [0.95, 0.8, -3.0], [-0.95, 0.8, -3.0], [-0.95, 1.0, -3.72], [0.95, 1.0, -3.72], [0.95, 1.45, -3.1], [-0.95, 1.45, -3.1]], dim); for (let i = 0; i < 7; i++) g.box("tyre", -0.78 + i * 0.26, 0.62, -3.62, 0.03, 0.2, 0.34, { bevel: 0, yaw: (i - 3) * 0.12, tint: 0x24292c });
    flat(g, "tyre", [[0.75, 1.55, -3.41], [-0.75, 1.55, -3.41], [-0.75, 2.1, -3.41], [0.75, 2.1, -3.41]], 0x1c2124); for (let i = 0; i < 5; i++) flat(g, S, [[0.7, 1.6 + i * 0.1, -3.415], [-0.7, 1.6 + i * 0.1, -3.415], [-0.7, 1.645 + i * 0.1, -3.415], [0.7, 1.645 + i * 0.1, -3.415]], dim); write(g, "WIDE LOAD", [0, 1.215, -3.449], [-1, 0, 0], [0, 0.588, 0.809], 0.17, cream, { middle: true, thick: 0.03 });
  }
}

// ---------------------------------------------------------------- what gets towed

/** A plough parked on its feet: a sloping beam, four curved shares and the wheel that says how deep. 3 m long, lying along z. */
export function plough(g: Kit, p: V3, yaw: number, tint: number) {
  placed(g, p, yaw, () => {
    bar(g, "shipPaint", [-0.55, 0.92, -1.4], [0.55, 0.92, 1.4], 0.14, 0.16, tint); bar(g, "shipPaint", [-0.5, 0.9, 1.35], [0.5, 0.9, 1.35], 0.1, 0.12, tint); for (const x of [-0.42, 0.42]) bar(g, "shipPaint", [x, 0.9, 1.35], [0, 1.45, 1.2], 0.06, 0.08, tint);
    for (let i = 0; i < 4; i++) { const t = i / 3, x = -0.42 + t * 0.84, z = -1.1 + t * 2.15; bar(g, "shipPaint", [x, 0.86, z], [x - 0.05, 0.2, z + 0.12], 0.06, 0.12, tint); skin(g, "plating", [0, 1, 2, 3].map((u) => [0, 1, 2, 3].map((v): V3 => { const a = v / 3; return [x - 0.02 - u * 0.15 - a * a * 0.1 * u * 0.5, 0.02 + v * 0.17, z + 0.34 - u * 0.2 + Math.sin(a * 2.4) * 0.1 - a * u * 0.05]; })).reverse(), { solid: false, soup: false, tint: 0xc8ccc8, crease: 0.2 }); skin(g, "plating", [0, 3].map((u) => [0, 1, 2, 3].map((v): V3 => { const a = v / 3; return [x - 0.02 - u * 0.15 - a * a * 0.1 * u * 0.5, 0.02 + v * 0.17, z + 0.33 - u * 0.2 + Math.sin(a * 2.4) * 0.1 - a * u * 0.05]; })), { solid: false, soup: false, tint: 0x7a6a58, crease: 0.2 }); }
    wheel(g, 0.72, -1.0, 0.27, 0.14, tint, 0); bar(g, "shipPaint", [-0.35, 0.86, -1.0], [0.62, 0.3, -1.0], 0.06, 0.06, tint);
  });
}
/** A trailer with its tailboard down, on two wheels with its drawbar on a block. 3.6 long along z, floor at 0.86. */
export function cart(g: Kit, p: V3, yaw: number, tint: number, load: (h: number) => void) {
  placed(g, p, yaw, () => {
    for (let i = 0; i < 5; i++) g.box("wood", -0.72 + i * 0.36, 0.78, 0, 0.35, 0.08, 3.5, { bevel: 0, tint: i % 2 ? 0xc8a884 : 0xb89874 }); for (const e of [-1, 1]) { g.box("shipPaint", e * 0.6, 0.66, 0, 0.1, 0.12, 3.5, { bevel: 0, tint: DARK }); for (const y of [0.86, 1.06]) g.box("wood", e * 0.93, y, 0, 0.05, 0.18, 3.5, { bevel: 0, tint }); for (const z of [-1.7, -0.6, 0.6, 1.7]) g.box("shipPaint", e * 0.965, 0.72, z, 0.035, 0.56, 0.08, { bevel: 0, tint: DARK }); wheel(g, e * 0.8, -0.3, 0.36, 0.2, 0xd8c890, 0); }
    g.box("wood", 0, 0.86, 1.73, 1.84, 0.4, 0.05, { bevel: 0, tint }); g.box("wood", 0, 0.42, -1.79, 1.84, 0.38, 0.05, { bevel: 0, tint }); g.box("shipPaint", 0, 0.3, -0.3, 1.6, 0.1, 0.1, { bevel: 0, tint: DARK }); for (const e of [-1, 1]) bar(g, "shipPaint", [e * 0.6, 0.72, 1.7], [0, 0.44, 2.9], 0.08, 0.1, DARK); lathe(g, "plating", [0, 0.38, 2.96], [[0.09, 0], [0.09, 0.05], [0.04, 0.05]], { seg: 8, tint: STEEL }); g.box("wood", 0, 0, 2.72, 0.3, 0.38, 0.3, { bevel: 0, tint: 0x9a7a58 }); load(0.86);
  });
}
/** An old engine up on a stand, with whatever came off it on the floor. */
export function engine(g: Kit, p: V3, yaw: number, tint: number) {
  placed(g, p, yaw, () => {
    for (const z of [-0.5, 0.5]) for (const e of [-1, 1]) bar(g, "shipPaint", [e * 0.38, 0, z], [e * 0.2, 0.62, z], 0.07, 0.07, 0xc8402c); g.box("shipPaint", 0, 0.52, 0, 0.44, 0.09, 1.3, { bevel: 0, tint: 0xc8402c }); g.box("shipPaint", 0, 0.61, 0, 0.5, 0.42, 1.15, { bevel: 0.03, tint }); g.box("plating", 0, 1.03, 0, 0.36, 0.17, 1.05, { bevel: 0.02, tint: 0xa8b0b0 });
    for (let i = 0; i < 4; i++) { const z = -0.38 + i * 0.25; g.cyl("plating", 0, 1.2, z, 0.05, 0.05, 0.07, 6, { tint: 0x6a7276 }); tube(g, "rust", [0.2, 1.08, z], [0.36, 1.02, z], 0.035, 0xb88a70, 6); } tube(g, "rust", [0.36, 1.02, -0.45], [0.36, 1.02, 0.45], 0.05, 0xb88a70, 7);
    lathe(g, "plating", [0, 0.8, 0.58], [[0.27, 0], [0.27, 0.07], [0.1, 0.07], [0.1, 0.13], [0, 0.13]], { seg: 14, pitch: Math.PI / 2, tint: 0x8a9294 }); lathe(g, "shipPaint", [-0.3, 0.72, 0.1], [[0.08, 0], [0.08, 0.2], [0, 0.22]], { seg: 9, tint: 0xe0a030 }); lathe(g, "tyre", [0, 0.002, 0.1], [[0.3, 0], [0, 0.004]], { seg: 9, tint: 0x201c1a, dent: uneven(luck(p, 4), 0.2) });
    for (const [x, z, r] of [[0.75, 0.2, 0.12], [0.6, -0.35, 0.09]] as const) lathe(g, "plating", [x, 0, z], [[r, 0], [r, 0.05], [r * 0.5, 0.05], [r * 0.5, 0.11], [0, 0.11]], { seg: 9, tint: 0xa0a8a8 });
  });
}
/** Tractor tyres piled by a wall. */
export function tyres(g: Kit, p: V3, n: number, r = 0.62) { const l = luck(p, 12); for (let i = 0; i < n; i++) lathe(g, "tyre", [p[0] + l(-0.06, 0.06), p[1] + i * 0.36, p[2] + l(-0.06, 0.06)], [[r * 0.9, 0], [r, 0.09], [r, 0.27], [r * 0.9, 0.36], ...(i === n - 1 ? [[r * 0.55, 0.31], [r * 0.5, 0.05]] as V2[] : [])], { seg: 12, tint: i % 2 ? 0x5c5a56 : 0x4a4a48 }); }
/** What turns the belt: a drum at each end, a motor in a box, and rollers under the edge where you can see them. */
export function beltEnds(g: Kit, at: (t: number, side: number, up: number) => V3, w: number, tint: number) {
  for (const t of [0, 1]) { const p = at(t, -w / 2, -0.02); g.cyl("plating", ...p, 0.16, 0.16, w, 12, { yaw: Math.PI / 2, pitch: Math.PI / 2, tint: 0xa8b0b2 }); } const m = at(0.985, w / 2 + 0.28, -0.25); g.box("shipPaint", ...m, 0.5, 0.36, 0.34, { bevel: 0.02, tint: blend(tint, 0, 0.35) });
  for (let i = 1; i < 12; i++) for (const e of [-1, 1]) lathe(g, "plating", at(i / 12, e * (w / 2 + 0.09), -0.08), [[0.06, 0], [0.06, 0.03], [0, 0.03]], { seg: 6, pitch: (Math.PI / 2) * e, tint: 0xa8b0b2 });
}
/** A plain wheel for the irrigator: a tyre and a dished steel disc, both sides, turning about x. */
export function towerWheel(g: Kit, x: number, y: number, z: number, r: number, w: number) { for (const s of [-1, 1]) lathe(g, "tyre", [x, y, z], [[r, 0], [r * 0.95, w / 2], [r * 0.6, w / 2]], { seg: 12, roll: (-Math.PI / 2) * s, tint: 0x5a5a58 }); for (const s of [-1, 1]) lathe(g, "shipPaint", [x, y, z], [[r * 0.6, w * 0.45], [r * 0.48, w * 0.12], [0, w * 0.4]], { seg: 9, roll: (-Math.PI / 2) * s, tint: 0xd0c8a8 }); }
