/** What's inside the sheds: the crusher itself, an engine out of a truck, the model of the pit upstairs, racks of spares, and glass in the windows. */
import type { Kit } from "../../kit";
import type { SurfaceId } from "../../surfaces";
import { on, spot, type Face, type V2, type V3 } from "../../parts/forms";
import type { Built } from "../../parts/buildings";
import { luck, lump, near, sizes, squeeze, stain, uneven } from "../../parts/hand";
import { hung } from "../../parts/hung";
import { mix, noise, placed, rgb, skin, smooth } from "../../parts/mesh";
import { mug, write } from "../../parts/odds";
import { notice } from "../../parts/street";
import { along, bolts, cut, dim, facing, rod, sketch } from "./gear";
import { FLOOR, LEFT, WATER, land } from "./land";

const TAU = Math.PI * 2, UP: V3 = [0, 1, 0], IRON = 0x3a3d40, STEEL = 0x9a9c9a, BLACK = 0x232426, GOLD = 0xe8b030;
const facing2 = (f: Face): Face => ({ ...f, side: (f.side[0]! + (f.side[1] === "+" ? "-" : "+")) as Face["side"] });

/** Runs `make`, then throws dice until `n` have gone, so everything built after it stays where it always was. */
export function steady<T>(k: Kit, n: number, make: () => T): T {
  let used = 0; const roll = k.rand; k.rand = function (this: Kit, a?: number, b?: number) { used++; return roll.call(this, a, b); };
  try { return make(); } finally { k.rand = roll; if (used > n) throw new Error(`${used} dice, and there were only ${n}`); while (used++ < n) k.rand(); }
}

/** Builds a shed without the curtains its shut windows come with, and shows their panes from the inside instead. */
export function glazed(k: Kit, make: () => Built): Built {
  const was = sizes(k), hall = make(), T = 0.36, at = (d: Face["side"]) => hall.fronts.find((f) => f.face.side === d)!.face.at, [x0, x1, z0, z1] = [at("x-") + T, at("x+") - T, at("z-") + T, at("z+") - T];
  for (const s of ["cloth", "wood"] as const) {
    const b = k.batches.get(s), [v0, i0] = was.get(s) ?? [0, 0]; if (!b) continue; const { idx, pos } = b; let w = i0;
    for (let i = i0; i < idx.length; i += 3) { const [x, y, z] = [0, 1, 2].map((a) => pos[idx[i]! * 3 + a]!) as V3, up = hall.y.reduce((a, f) => (f < y + 0.02 ? f : a), hall.y[0]!); if (x > x0 && x < x1 && z > z0 && z < z1 && y - up > 0.4) continue; for (let j = 0; j < 3; j++) idx[w++] = idx[i + j]!; }
    idx.length = w; squeeze(b, v0, i0);
  }
  sketch(k, (g) => { for (const { face, gaps } of hall.fronts) { const f: Face = { ...facing2({ ...face, k: g }), at: face.at + (face.side[1] === "+" ? -1 : 1) * (T + 0.045) }; for (const h of gaps) if (h.shut && !h.door) panes(g, f, h.at, h.lo, h.w, h.hi - h.lo); } });
  return hall;
}
/** A steel window from the room side: sun on dirty glass, a pane or two mended with what there was. 60 triangles. */
function panes(g: Kit, f: Face, u: number, y: number, w: number, h: number) {
  const l = luck(spot(f, u, y, 0), 95), s = l(0, 90), n = 4, m = 3, out = spot({ ...f, at: 0 }, 0, 0, 1), q = (a: number, b: number, o: number) => spot(f, u - w / 2 + a * w, y + b * h, o), bad = Math.floor(l(0, 30));
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const dirt = 0.62 + 0.38 * noise(i * 0.9 + s, j * 1.1) - (j === 0 ? 0.12 : 0), odd = i + j * n === bad; facing(g, "paint", [q(i / n, j / m, 0.004), q((i + 1) / n, j / m, 0.004), q((i + 1) / n, (j + 1) / m, 0.004), q(i / n, (j + 1) / m, 0.004)], out, odd ? 0xa8845a : dim(l.one(16) ? 0xb8dcc8 : 0xdcecec, dirt)); }
  const bar = (a0: number, a1: number, b0: number, b1: number, o: number) => facing(g, "paint", [q(a0, b0, o), q(a1, b0, o), q(a1, b1, o), q(a0, b1, o)], out, 0x4a4a48), t = 0.016;
  for (let i = 1; i < n; i++) bar(i / n - t / 2, i / n + t / 2, 0, 1, 0.012); for (let j = 1; j < m; j++) bar(0, 1, j / m - t / 2, j / m + t / 2, 0.014);
  for (const [a, b, c, d] of [[u - w / 2 - 0.04, y + h / 2, 0.09, h + 0.18], [u + w / 2 + 0.04, y + h / 2, 0.09, h + 0.18], [u, y + h + 0.04, w, 0.09]] as const) { const p = (e: number, v: number) => spot(f, a + (e * c) / 2, b + (v * d) / 2, 0.02); facing(g, "paint", [p(-1, -1), p(1, -1), p(1, 1), p(-1, 1)], out, 0x6a6a64); }
  const [a, b] = [spot(f, u - w / 2 - 0.12, y - 0.07, 0), spot(f, u + w / 2 + 0.12, y - 0.01, 0.13)]; cut(g, "paint", Math.min(a[0], b[0]), Math.max(a[0], b[0]), a[1], b[1], Math.min(a[2], b[2]), Math.max(a[2], b[2]), 0x8a867c);
  if (l.one(3)) mug(g, spot(f, u + l(-0.9, 0.9), y - 0.01, 0.07), l);
}

/** Yellow and black, on the floor round something that bites. `x` and `z` are half its size. */
function hazard(g: Kit, x: number, z: number, y = 0.009) {
  const W = 0.14, side = (n: number, at: (t: number, e: number) => V3) => { for (let i = 0; i < n; i++) facing(g, "paint", [at(i / n, 0), at((i + 0.55) / n, 0), at((i + 0.85) / n, 1), at((i + 0.3) / n, 1)], UP, GOLD); };
  for (const e of [-1, 1]) { side(Math.round(x * 5), (t, q) => [mix(-x, x, t), y, e * (z + q * W)]); side(Math.round(z * 5), (t, q) => [e * (x + q * W), y, mix(-z, z, t)]); }
}

/** A jaw crusher, for `k.box(…, 4, 2.2, 1.9)`: two flywheels, the jaws between them, a hopper on top, its motor, and the belt that takes the gravel out. */
export function crusher(g: Kit, tint: number) {
  const l = luck([0, 0, 0], 96), s: SurfaceId = "shipPaint", body = near(l, tint, 0.05), dark = dim(tint, 0.55); hazard(g, 2.35, 1.3);
  stain(g, () => {
    for (const e of [-1, 1]) { const z = e * 0.7; cut(g, "plating", -1.95, 1.95, 0, 0.07, Math.min(z, z - e * 0.2), Math.max(z, z - e * 0.2), IRON, "y-"); cut(g, "plating", -1.95, 1.95, 0.07, 0.2, z - 0.05 - e * 0.05, z - e * 0.05, IRON, "y- y+"); cut(g, "plating", -1.95, 1.95, 0.2, 0.25, Math.min(z, z - e * 0.16), Math.max(z, z - e * 0.16), IRON); }
    // the frame: two thick cheeks with ribs, and what ties them together
    const cheek: V2[] = [[-0.95, 0.25], [1.15, 0.25], [1.25, 1.1], [0.95, 1.72], [-1.05, 1.72]];
    for (const e of [-1, 1]) { facing(g, s, cheek.map(([x, y]): V3 => [x, y, e * 0.62]), [0, 0, e], body); for (const x of [-0.85, -0.42, 1.0]) cut(g, s, x - 0.035, x + 0.035, 0.25, 1.6, e > 0 ? 0.62 : -0.73, e > 0 ? 0.73 : -0.62, body, `y- ${e > 0 ? "z-" : "z+"}`); cut(g, s, -1.05, 1.2, 0.72, 0.8, e > 0 ? 0.62 : -0.71, e > 0 ? 0.71 : -0.62, body, e > 0 ? "z-" : "z+"); }
    cheek.forEach(([x, y], i) => { const [u, v] = cheek[(i + 1) % 5]!; facing(g, s, [[x, y, -0.62], [u, v, -0.62], [u, v, 0.62], [x, y, 0.62]], [v - y, x - u, 0].map((q) => q * -1).map((q, a) => (a < 2 ? -q : q)) as V3, dim(body, 0.86)); });
    // the hopper, flared, with its lip
    const H = (y: number, a: number, x0: number, x1: number): V3[] => [[x0, y, -a], [x1, y, -a], [x1, y, a], [x0, y, a]], lo = H(1.72, 0.6, -1.0, 0.25), hi = H(2.12, 0.92, -1.45, 0.5);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, m = [(lo[i]![0] + lo[j]![0]) / 2 + 0.38, 0, (lo[i]![2] + lo[j]![2]) / 2] as V3; facing(g, "plating", [lo[i]!, lo[j]!, hi[j]!, hi[i]!], m, 0xa89a88); facing(g, "plating", [lo[i]!, lo[j]!, hi[j]!, hi[i]!], [-m[0], 0.2, -m[2]], 0x6a6058); }
    cut(g, s, -1.5, 0.55, 2.1, 2.2, 0.88, 0.96, dark); cut(g, s, -1.5, 0.55, 2.1, 2.2, -0.96, -0.88, dark); cut(g, s, -1.5, -1.42, 2.1, 2.2, -0.88, 0.88, dark, "z+ z-"); cut(g, s, 0.47, 0.55, 2.1, 2.2, -0.88, 0.88, dark, "z+ z-");
  }, (p) => { const t = Math.max(0, noise(p[0] * 2 + 7, p[1] * 2 + p[2]) - 0.42) * 1.5 + Math.max(0, 0.5 - p[1]) * 0.5; return [1 - 0.12 * t, 1 - 0.2 * t, 1 - 0.32 * t]; });
  // what's in it
  for (let i = 0; i < 9; i++) { const r = l(0.16, 0.34); lump(g, "greyRock", [l(-1.05, 0.15), 1.86 + l(0, 0.2), l(-0.55, 0.55)], [r, r * 0.8, r * l(0.8, 1.2)], near(l, 0xd8c8b0, 0.12), { seg: 6, rows: 2, yaw: l(0, 6), dent: uneven(l, 0.2) }); }
  // flywheels on the shaft that shakes the jaw
  const X = 0.42, Y = 1.22, R = 0.78; rod(g, "paint", [X, Y, -0.98], [X, Y, 0.98], 0.07, STEEL, 8);
  for (const e of [-1, 1]) {
    const z = e * 0.84, t0 = l(0, 1); along(g, s, "z", [X, Y, z], [[R * 0.8, -0.08], [R, -0.08], [R, 0.08], [R * 0.8, 0.08], [R * 0.8, -0.08]], 22, (u) => rgb(e > 0 && u < 0.14 ? 0xf0ece0 : 0xb03a28)); along(g, s, "z", [X, Y, z], [[0.17, -0.09], [0.17, 0.1], [0.1, 0.12], [0, 0.12]].map(([r, q]): V2 => [r!, q!]), 10, dark);
    for (let i = 0; i < 5; i++) { const a = t0 + (i / 5) * TAU, c = Math.cos(a), n = Math.sin(a), P = (r: number, v: number, o: number): V3 => [X + c * r - n * v, Y + n * r + c * v, z + o]; for (const o of [-0.045, 0.045]) facing(g, s, [P(0.14, -0.08, o), P(R * 0.82, -0.055, o), P(R * 0.82, 0.055, o), P(0.14, 0.08, o)], [0, 0, o], 0x9a3626); for (const v of [-1, 1]) facing(g, s, [P(0.14, v * 0.08, -0.045), P(R * 0.82, v * 0.055, -0.045), P(R * 0.82, v * 0.055, 0.045), P(0.14, v * 0.08, 0.045)], [-n * v, c * v, 0], 0x6a2820); }
    bolts(g, "z", [-0.62, 1.2, e * 0.62], 0.2, 6, 0.03, STEEL, e);
  }
  // the motor, and three belts from it to the near wheel
  cut(g, "plating", 1.3, 1.95, 0.25, 0.42, -0.62, 0.62, IRON, "y-"); along(g, "paint", "z", [1.62, 0.72, -0.35], [[0, 0], [0.27, 0], [0.3, 0.05], [0.3, 0.62], [0.27, 0.68], [0, 0.68]], 12, (_, j) => rgb(j === 2 || j === 3 ? 0x3f7a86 : 0x2f5a66)); for (let i = 0; i < 5; i++) along(g, "paint", "z", [1.62, 0.72, -0.24 + i * 0.11], [[0.29, -0.012], [0.335, 0], [0.29, 0.012]], 12, 0x35687a); cut(g, "paint", 1.52, 1.72, 1.0, 1.16, -0.15, 0.12, 0x2f5a66, "y-");
  rod(g, "paint", [1.62, 0.72, 0.33], [1.62, 0.72, 0.95], 0.04, STEEL, 6); along(g, "paint", "z", [1.62, 0.72, 0.74], [[0.16, 0], [0.16, 0.2], [0, 0.2]], 10, 0x6a6c6a); for (const o of [0.79, 0.84, 0.89]) for (const [c, n] of [[0.778, 0.628], [0.103, -0.995]] as const) { const a: V2 = [1.62 + c * 0.17, 0.72 + n * 0.17], b: V2 = [X + c * (R + 0.01), Y + n * (R + 0.01)], w = 0.018, t = 0.03; facing(g, "tyre", [[...a, o - w], [...a, o + w], [...b, o + w], [...b, o - w]], [c, n, 0], BLACK); facing(g, "tyre", [[...a, o + w], [...b, o + w], [b[0] - c * t, b[1] - n * t, o + w], [a[0] - c * t, a[1] - n * t, o + w]], [0, 0, 1], 0x3a3b3c); }
  // the gravel comes out on a belt
  cut(g, s, -2.0, -0.9, 0.25, 0.4, 0.36, 0.42, dark); cut(g, s, -2.0, -0.9, 0.25, 0.4, -0.42, -0.36, dark); cut(g, "tyre", -1.94, -0.9, 0.36, 0.39, -0.36, 0.36, BLACK, "y- z+ z- x+"); along(g, "paint", "z", [-1.93, 0.32, -0.36], [[0.08, 0], [0.08, 0.72]], 8, 0x55585a);
  skin(g, "rubble", Array.from({ length: 6 }, (_, i) => Array.from({ length: 5 }, (_, j): V3 => { const u = i / 5, v = j / 4 - 0.5; return [-1.9 + u * 0.98, 0.385 + (1 - (v * 2) ** 2) * (0.07 + 0.08 * noise(i * 1.3, j * 1.7)) * smooth(0, 0.25, u), -v * 0.62]; })), { solid: false, soup: false, crease: 0.4, tint: 0xf0dcc0 });
  cut(g, "paint", -0.42, 0.0, 0.9, 1.12, 0.62, 0.636, 0xf0ece0, "z-"); write(g, "GNASHER", [-0.21, 1.01, 0.641], [1, 0, 0], UP, 0.075, 0xa83224, { middle: true }); notice(g, l, [-0.2, 0.5, 0.65], 0, "FINGERS OUT", 0.62, GOLD); notice(g, l, [-0.7, 0.98, -0.65], Math.PI, "IT BITES", 0.5, GOLD);
}

/** An engine out of one of the trucks, on its stand, for the same solid box: twelve cylinders in a V, a blower on the end, and the fan. */
export function engine(g: Kit, tint: number) {
  const l = luck([0, 0, 0], 97), s: SurfaceId = "shipPaint", c = near(l, tint, 0.05), dark = dim(tint, 0.6); hazard(g, 2.35, 1.3);
  for (const e of [-1, 1]) { cut(g, s, -1.8, 1.8, 0.14, 0.28, e * 0.72 - 0.07, e * 0.72 + 0.07, 0xc8942c); for (const x of [-1.25, 1.2]) { cut(g, s, x - 0.06, x + 0.06, 0.28, 0.95, e * 0.72 - 0.06, e * 0.72 + 0.06, 0xc8942c, "y-"); cut(g, s, x - 0.06, x + 0.06, 0.88, 0.98, Math.min(e * 0.4, e * 0.72), Math.max(e * 0.4, e * 0.72), 0xc8942c); rod(g, s, [x - 0.5 * Math.sign(x), 0.28, e * 0.72], [x, 0.8, e * 0.72], 0.035, 0xc8942c, 4); } for (const x of [-1.65, 1.65]) along(g, "tyre", "z", [x, 0.08, e * 0.72 - 0.04], [[0, 0], [0.08, 0], [0.08, 0.08], [0, 0.08]], 8, 0x3a3a3a); } for (const x of [-1.7, 1.7]) cut(g, s, x - 0.06, x + 0.06, 0.15, 0.27, -0.65, 0.65, 0xc8942c, "z+ z-");
  // a tray for the oil, not quite under it
  cut(g, "plating", -0.5, 0.45, 0, 0.09, -0.3, 0.42, 0x6a6058, "y-"); cut(g, "tyre", -0.46, 0.41, 0.089, 0.093, -0.26, 0.38, 0x1c1a18, "y- x+ x- z+ z-"); facing(g, "tyre", Array.from({ length: 9 }, (_, i): V3 => { const a = (i / 9) * TAU, r = l(0.28, 0.38); return [0.85 + Math.cos(a) * r, 0.008, 0.2 + Math.sin(a) * r]; }), UP, 0x2a2622);
  stain(g, () => {
    cut(g, s, -1.05, 1.0, 0.5, 0.74, -0.3, 0.3, dark); cut(g, s, -1.2, 1.1, 0.74, 1.24, -0.42, 0.42, c); for (let i = 0; i < 7; i++) for (const e of [-1, 1]) cut(g, s, -1.17 + i * 0.36, -1.11 + i * 0.36, 0.74, 1.2, e > 0 ? 0.42 : -0.47, e > 0 ? 0.47 : -0.42, c, `y- ${e > 0 ? "z-" : "z+"}`);
    for (const e of [-1, 1]) {
      placed(g, [0, 1.16, e * 0.24], e > 0 ? 0 : Math.PI, () => { cut(g, s, -1.16, 1.08, 0, 0.34, -0.19, 0.2, c, "y-"); for (let i = 0; i < 6; i++) { const x = -0.97 + i * 0.372; cut(g, "paint", x - 0.16, x + 0.16, 0.34, 0.47, -0.17, 0.17, l.one(7) ? 0xb8402c : 0xd0ccc0, "y-"); cut(g, "zinc", x - 0.03, x + 0.03, 0.47, 0.51, -0.03, 0.03, 0x6a6c6a, "y-"); rod(g, "paint", [x, 0.2, 0.18], [x, 0.39, 0.3], 0.055, 0x7a5a48, 6); rod(g, "tyre", [x + 0.1, 0.42, 0.16], [x + 0.14, 0.12, 0.26], 0.012, 0x2a2a2a, 3); } }, { pitch: 0.62 });
      rod(g, "paint", [-1.2, 1.31, e * 0.72], [1.35, 1.31, e * 0.72], 0.095, 0x8a5c44, 8);
    }
    // the blower where the two pipes meet, and its breather
    along(g, "paint", "x", [1.18, 1.35, 0], [[0.2, 0], [0.42, 0.04], [0.42, 0.22], [0.3, 0.3], [0.2, 0.3], [0.2, 0.44], [0.16, 0.44], [0.12, 0.3], [0, 0.3]], 11, (_, j) => rgb(j > 5 ? 0x2a2a2a : 0xa8a49c)); for (const e of [-1, 1]) rod(g, "paint", [1.35, 1.31, e * 0.72], [1.36, 1.35, e * 0.3], 0.095, 0x8a5c44, 8); along(g, "paint", "x", [-0.75, 1.86, 0], [[0, -0.14], [0.12, -0.14], [0.2, -0.12], [0.2, 0.62], [0.12, 0.66], [0, 0.66]], 12, (_, j) => rgb(j === 2 || j === 3 ? 0xe8e0cc : 0x4a4a48)); rod(g, "paint", [-0.1, 1.86, 0], [1.3, 1.62, 0], 0.08, 0xa8a8a0, 8);
    along(g, s, "x", [1.1, 1.0, 0], [[0, 0.16], [0.44, 0.16], [0.5, 0.1], [0.5, 0]], 16, dark);
  }, (p) => { const t = Math.max(0, noise(p[0] * 2.4 + 3, p[2] * 3 + p[1] * 2) - 0.45) * 1.4 + Math.max(0, 0.9 - p[1]) * 0.45; return [1 - 0.5 * t, 1 - 0.55 * t, 1 - 0.6 * t]; });
  bolts(g, "x", [1.26, 1.0, 0], 0.38, 6, 0.028, STEEL);
  // pulleys, their belt, and the fan
  const x = -1.2; for (const [y, z, r] of [[0.92, 0, 0.2], [1.42, 0, 0.13], [1.22, 0.34, 0.1]] as const) along(g, "paint", "x", [x, y, z], [[0, -0.1], [r, -0.1], [r * 0.85, -0.06], [r, -0.02], [r * 0.5, 0]], 12, 0x7a7c7a); rod(g, "paint", [x, 1.42, 0], [x - 0.35, 1.42, 0], 0.05, STEEL, 6);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.3, C = Math.cos(a), S = Math.sin(a), P = (r: number, v: number, o: number): V3 => [x - 0.3 + o, 1.42 + C * r - S * v, S * r + C * v], q = [P(0.06, -0.06, -0.03), P(0.5, -0.12, -0.06), P(0.5, 0.1, 0.05), P(0.06, 0.05, 0.03)]; facing(g, "paint", q, [-1, 0, 0], i ? GOLD : 0xf0ece0); facing(g, "paint", q, [1, 0, 0], 0xb88820); } along(g, "paint", "x", [x - 0.3, 1.42, 0], [[0, -0.06], [0.09, -0.05], [0.09, 0.05]], 8, 0x4a4c4c);
  write(g, "NO 7", [0, 0.98, 0.475], [1, 0, 0], UP, 0.16, 0xf0ece0, { middle: true }); notice(g, l, [-0.3, 0.6, 0.33], 0, "MOSTLY WORKS", 0.75); notice(g, l, [0.2, 0.62, -0.33], Math.PI, "DO NOT START", 0.75, 0xe8b030);
}

/** A beam along under the ceiling with a trolley on it and a hook on a chain. `a` to `b` along x, its top at `y`. */
export function chainHoist(g: Kit, a: number, b: number, y: number, z: number, at: number) {
  const s: SurfaceId = "shipPaint", c = 0xd0a030; for (const [h0, h1, w] of [[-0.03, 0, 0.09], [-0.2, -0.03, 0.012], [-0.23, -0.2, 0.09]] as const) cut(g, s, a, b, y + h0, y + h1, z - w, z + w, c, w < 0.05 ? "y+ y- x+ x-" : ""); for (const x of [a + 0.3, (a + b) / 2, b - 0.3]) cut(g, s, x - 0.05, x + 0.05, y, y + 0.12, z - 0.05, z + 0.05, IRON, "y+ y-");
  cut(g, "paint", at - 0.2, at + 0.2, y - 0.55, y - 0.28, z - 0.13, z + 0.13, 0xc03a28); for (const e of [-1, 1]) for (const q of [-0.11, 0.11]) along(g, "paint", "z", [at + q, y - 0.17, z + (e > 0 ? 0.02 : -0.06)], [[0, 0], [0.05, 0], [0.05, 0.04], [0, 0.04]], 8, 0x4a4c4c); for (const e of [-1, 1]) cut(g, "zinc", at - 0.14, at + 0.14, y - 0.3, y - 0.12, z + e * 0.075 - 0.008, z + e * 0.075 + 0.008, 0x6a6c6a);
  hung(g, [at, y - 0.55, z], () => { rod(g, "paint", [at, y - 0.55, z], [at, y - 1.0, z], 0.016, STEEL, 4); cut(g, "paint", at - 0.07, at + 0.07, y - 1.14, y - 1.0, z - 0.05, z + 0.05, GOLD); const hook = Array.from({ length: 7 }, (_, i): V3 => { const t = 1.57 - i * 0.72; return [at + Math.cos(t) * 0.09, y - 1.29 + Math.sin(t) * 0.09, z]; }); hook[0]![1] = y - 1.13; for (let i = 0; i < 6; i++) rod(g, "paint", hook[i]!, hook[i + 1]!, 0.02, 0x6a6c6a, 4); }, { weight: 0.5 });
  // the pendant with its two buttons
  rod(g, "tyre", [at + 0.16, y - 0.55, z + 0.1], [at + 0.5, y - 1.7, z + 0.1], 0.012, BLACK, 3); cut(g, "paint", at + 0.44, at + 0.56, y - 1.96, y - 1.7, z + 0.06, z + 0.14, GOLD); for (const [i, t] of [0x3aa84a, 0xc03a28].entries()) cut(g, "paint", at + 0.475, at + 0.525, y - 1.8 - i * 0.09, y - 1.75 - i * 0.09, z + 0.14, z + 0.155, t, "z-");
}

/** A table for `k.box(…, 3.2, 1, 2.1)`, with the whole pit on it in plaster, 1 to 85, and Doris standing in the bottom. */
export function pitModel(g: Kit) {
  const X = 1.6, Z = 1.05, s = 1 / 85, base = 0.92, NU = 26, NV = 18, l = luck([0, 0, 0], 98), wood = 0xb08a60, high = (h: number) => base + h * s * 1.5;
  for (const e of [-1, 1]) { cut(g, "wood", -X, X, 0.5, 1, e > 0 ? Z - 0.05 : -Z, e > 0 ? Z : -Z + 0.05, wood); cut(g, "wood", e > 0 ? X - 0.05 : -X, e > 0 ? X : -X + 0.05, 0.5, 1, -Z + 0.05, Z - 0.05, wood, "z+ z-"); for (const q of [-1, 1]) cut(g, "wood", e * (X - 0.12) - 0.06, e * (X - 0.12) + 0.06, 0, 0.5, q * (Z - 0.12) - 0.06, q * (Z - 0.12) + 0.06, 0x8a6a48, "y+ y-"); } cut(g, "wood", -X + 0.12, X - 0.12, 0.14, 0.2, -Z + 0.12, Z - 0.12, 0x8a6a48);
  const at = (u: number, v: number): V3 => { const wz = u * 85, wx = -v * 85; return [u, high(Math.abs(wx) < 89 && Math.abs(wz) < 134 ? land.y(wx, wz) : 0), v]; }, U = X - 0.05, V = Z - 0.05;
  const beds = [[-2, rgb(0xc8b47a)], [-7, rgb(0xd08850)], [-13, rgb(0xe4d8b0)], [-19, rgb(0x58504c)], [-99, rgb(0x8a7a6a)]] as const;
  skin(g, "paint", Array.from({ length: NU }, (_, i) => Array.from({ length: NV }, (_, j) => at(-U + (2 * U * i) / (NU - 1), V - (2 * V * j) / (NV - 1)))), { solid: false, soup: false, crease: 0.55, tint: (i, j) => { const p = at(-U + (2 * U * i) / (NU - 1), V - (2 * V * j) / (NV - 1)), h = (p[1] - base) / s / 1.5; return (beds.find(([q]) => h > q + 1) ?? beds[4]!)[1] as V3; } });
  // water in the sumps, the block they left, and her
  for (const e of [1, -1]) facing(g, "paint", Array.from({ length: 10 }, (_, i): V3 => { const a = (i / 10) * TAU; return [(e * -10 + Math.sin(a) * 9) * s, high(WATER) + 0.012, -(e * 25 + Math.cos(a) * 12) * s]; }), UP, 0x4aa0b0);
  for (const e of [1, -1]) placed(g, [e * 24 * s, 0, -e * 36 * s], 0, () => { const lo = high(FLOOR), hi = high(LEFT.top); skin(g, "paint", Array.from({ length: 10 }, (_, i) => [[0.23, 0.1, lo], [0.2, 0.09, mix(lo, hi, 0.45)], [0.19, 0.08, hi - 0.03], [0.16, 0.06, hi], [0, 0, hi + 0.012]].map(([a, b, y]): V3 => { const t = (-i / 10) * TAU; return [Math.cos(t) * a!, y!, Math.sin(t) * b!]; })), { solid: false, soup: false, closed: true, crease: 0.5, tint: (_, j) => rgb(j > 2 ? 0x7a9a4a : j ? 0xd08850 : 0x8a7a6a) }); });
  placed(g, [0, high(FLOOR), 0], Math.PI / 2 + 0.187, () => { const R = 0xc84a30; for (const e of [-1, 1]) cut(g, "paint", e * 0.075 - 0.03, e * 0.075 + 0.03, 0, 0.05, -0.13, 0.13, BLACK, "y-"); cut(g, "paint", -0.1, 0.1, 0.05, 0.16, -0.12, 0.12, R, "y-"); cut(g, "paint", -0.04, 0.04, 0.16, 0.3, -0.04, 0.05, 0xe8dcc8, "y-"); for (const e of [-1, 1]) { rod(g, "paint", [e * 0.03, 0.17, -0.1], [e * 0.02, 0.21, -0.68], 0.008, R, 4); rod(g, "paint", [e * 0.03, 0.15, 0.1], [e * 0.02, 0.24, 0.42], 0.008, R, 4); rod(g, "paint", [e * 0.02, 0.3, 0], [e * 0.02, 0.21, -0.68], 0.004, 0x55585a, 3); } cut(g, "paint", -0.05, 0.05, 0.2, 0.28, 0.36, 0.44, 0x8a8a84); along(g, "paint", "x", [0.02, 0.2, -0.72], [[0, 0], [0.085, 0], [0.085, 0.04], [0, 0.04]], 10, R); });
  // pins with threads between them, a mug on the plain, and a cork
  const pins = ([[-1.2, 0.6], [-0.62, 0.3], [0.2, 0.52], [0.9, -0.5], [1.25, 0.35]] as V2[]).map(([u, v]) => at(u, v)); pins.forEach((p, i) => { const top: V3 = [p[0], p[1] + 0.16, p[2]]; rod(g, "paint", p, top, 0.004, STEEL, 3); lump(g, "paint", top, [0.018, 0.018, 0.018], [0xd83a2c, 0x3f8fc0, 0xf0c030][i % 3], { seg: 5, rows: 2, whole: true }); const q = pins[i + 1]; if (q && i !== 2) rod(g, "cloth", top, [q[0], q[1] + 0.16, q[2]], 0.003, 0xd83a2c, 3); }); mug(g, at(-1.35, -0.72), l);
  write(g, "THE BIG HOLE", [0, 0.76, Z + 0.006], [1, 0, 0], UP, 0.2, 0xf4ead4, { middle: true }); write(g, "PLEASE DO NOT TIDY", [0, 0.76, -Z - 0.006], [-1, 0, 0], UP, 0.13, 0xf4ead4, { middle: true });
}

/** A rail of hooks on a wall with hard hats and a coat on it, `long` wide from its middle. */
export function hats(f: Face, u: number, y: number, long: number) {
  const g = f.k, l = luck(spot(f, u, y, 0), 99), n = Math.round(long / 0.42), out = spot({ ...f, at: 0 }, 0, 0, 1); on(f, "wood", u, y, 0.02, long, 0.12, 0.03, { solid: false, bevel: 0, tint: 0x9a7650 });
  for (let i = 0; i < n; i++) { const v = u - long / 2 + (i + 0.5) * (long / n); rod(g, "paint", spot(f, v, y + 0.06, 0.02), spot(f, v, y + 0.08, 0.11), 0.008, STEEL, 3); if (l.one(5)) continue; const c = l.pick([0xf0c030, 0xf0c030, 0xf0ece0, 0xd8502c, 0x3f8fc0]), p = spot(f, v, y - 0.05, 0.13);
    if (l.one(5)) { const q = (a: number, b: number, o: number) => spot(f, v + a, y + b, o), t = near(l, 0xe87a28, 0.1); for (const [a, b, d, e] of [[-0.2, 0, 0.05, 0.12], [0, 0.2, 0.12, 0.05]] as const) facing(g, "cloth", [q(a, -0.95, d), q(b, -0.95 + l(-0.05, 0.05), e), q(b * 0.55, 0.06, e * 0.7), q(a * 0.55, 0.06, d * 0.7)], out, t); facing(g, "paint", [q(-0.17, -0.55, 0.13), q(0.17, -0.55, 0.13), q(0.17, -0.49, 0.13), q(-0.17, -0.49, 0.13)], out, 0xf0ece0); continue; }
    lathe2(g, p, out, c, l(-0.2, 0.2)); }
}
const lathe2 = (g: Kit, p: V3, out: V3, c: number, tip: number) => { placed(g, p, Math.atan2(out[0], out[2]), () => { lump(g, "paint", [0, 0, 0], [0.125, 0.15, 0.15], c, { seg: 8, rows: 3 }); cut(g, "paint", -0.02, 0.02, 0.05, 0.155, -0.12, 0.12, dim(c, 0.9), "y-"); facing(g, "paint", [[-0.12, -0.03, 0.06], [0.12, -0.03, 0.06], [0.08, -0.05, 0.21], [-0.08, -0.05, 0.21]], UP, c); }, { pitch: 0.9, roll: tip }); };

/** Pallet racking for `k.box(…, w, 2.3, 0.9)`: painted uprights, beams, and a back of sheet you can't see through. Spares on three shelves, both ways out when `both`. */
export function rack(g: Kit, w: number, both: boolean, salt = 0) {
  const l = luck([0, 0, 0], 100 + salt), s: SurfaceId = "shipPaint", X = w / 2, bays = Math.round(w / 1.4), W = w / bays, blue = 0x35608a, Y = [0.1, 0.86, 1.62];
  for (let i = 0; i <= bays; i++) for (const z of both ? [-0.42, 0.42] : [0.42]) { const x = -X + i * W + (i ? (i === bays ? -0.04 : 0) : 0.04); cut(g, s, x - 0.04, x + 0.04, 0, 2.3, z - 0.03, z + 0.03, blue, "y-"); }
  for (const e of [-1, 1]) for (const [a, b] of [[0.1, 0.85], [0.85, 1.6], [1.6, 2.25]] as const) rod(g, s, [e * (X - 0.02), a, -0.4], [e * (X - 0.02), b, 0.4], 0.016, blue, 3);
  cut(g, "paint", -X + 0.02, X - 0.02, 0.02, 2.28, both ? -0.02 : -0.44, both ? 0.02 : -0.4, 0xc4c6c0, both ? "" : "z-");
  for (const y of Y) { cut(g, "wood", -X, X, y - 0.03, y, -0.4, 0.4, 0xb89a70, "z+ z-"); for (const e of both ? [-1, 1] : [1]) cut(g, s, -X, X, y - 0.1, y, e > 0 ? 0.4 : -0.44, e > 0 ? 0.44 : -0.4, 0xe07a28, `x+ x- ${e > 0 ? "z-" : "z+"}`); }
  for (const e of both ? [-1, 1] : [1]) for (const [j, y] of Y.entries()) for (let i = 0; i < bays; i++) { const x = -X + (i + 0.5) * W, z = both ? e * 0.21 : 0.02, deep = both ? 0.17 : 0.34; spare(g, luck([x, y, z], 101 + salt), x, y, z, W - 0.2, deep, e); if (j < 2 && l.one(3)) { const q = (a: number, b: number): V3 => [x + e * a, y - 0.05 + b, e * 0.446]; facing(g, "paint", [q(-0.13, -0.035), q(0.13, -0.035), q(0.13, 0.035), q(-0.13, 0.035)], [0, 0, e], 0xf0ece0); write(g, l.pick(["BITS", "MORE BITS", "ODDS", "TEETH", "LEFT", "OTHER LEFT", "GASKETS", "MISC"]), [x, y - 0.05, e * 0.449], [e, 0, 0], UP, 0.04, 0x2a2622, { middle: true }); } }
}
/** One bay of a shelf. 20 to 110 triangles. */
function spare(g: Kit, l: ReturnType<typeof luck>, x: number, y: number, z: number, w: number, d: number, e: number) {
  const kind = l(), H = w / 2;
  if (kind < 0.24) { for (let i = 0, a = -H; a < H - 0.2; i++) { const b = Math.min(H, a + l(0.24, 0.46)), h = l(0.18, 0.42), c = near(l, l.pick([0xb8905c, 0xb8905c, 0x9a7a50, 0xd8d0c0]), 0.1), q = l(0, d * 0.3); cut(g, "paint", x + a, x + b - 0.02, y, y + h, z - d, z + d - q, c, "y-"); const f = e > 0 ? z + d - q + 0.003 : z - d - 0.003, m = x + (a + b) / 2 - 0.01; facing(g, "paint", [[m - 0.03, y, f], [m + 0.03, y, f], [m + 0.03, y + h, f], [m - 0.03, y + h, f]], [0, 0, e], 0xd8c090); if (l.one(3)) cut(g, "paint", x + a + 0.03, x + b - 0.06, y + h, y + h + 0.13, z - d * 0.7, z + d * 0.6, near(l, 0xc8a070, 0.1), "y-"); a = b; } }
  else if (kind < 0.42) { const r = Math.min(0.27, d * 1.5), n = Math.floor(w / (r * 2.1)); for (let i = 0; i < n; i++) { const c = x - H + (i + 0.5) * (w / n), t = near(l, l.pick([0xc85030, 0x3f7a86, 0x6a6c6a]), 0.08), q = Math.min(r, d); for (let j = l.one(3) ? 1 : 0; j < 2; j++) along(g, "paint", "y", [c, y + j * 0.13, z], j ? [[q, 0], [q, 0.1], [q * 0.6, 0.12], [0, 0.05]] : [[q, 0], [q, 0.12]], 9, t); } } // hubs and drums
  else if (kind < 0.58) { for (let i = 0; i < 4; i++) for (let j = 0; j < (i < 3 ? 2 : 1); j++) { const c = x - H + 0.14 + (i + j * 0.5) * 0.27, h = y + 0.125 + j * 0.22, t = near(l, 0x9a9488, 0.14), ring = (r: number, o: number, m: number) => facing(g, "paint", Array.from({ length: 8 }, (_, q): V3 => [c + Math.cos((q / 8) * TAU) * r, h + Math.sin((q / 8) * TAU) * r, z + e * (d + o)]), [0, 0, e], m); rod(g, "paint", [c, h, z - d], [c, h, z + d], 0.125, t, 8); ring(0.125, 0, dim(t, 0.8)); ring(0.04, 0.004, BLACK); } } // rollers off the belt
  else if (kind < 0.74) { for (let i = 0; i < 3; i++) { const c = x - H + (i + 0.5) * (w / 3); if (l.one(5)) continue; const t = l.pick([0xc03a28, 0x35608a, 0xe0a828, 0x4a7a4a]), W = w / 6 - 0.03; cut(g, "paint", c - W, c + W, y, y + 0.2, z - d, z + d, near(l, t, 0.06), "y- y+"); cut(g, "tyre", c - W + 0.015, c + W - 0.015, y + 0.15, y + 0.155, z - d + 0.015, z + d - 0.015, 0x4a4844, "y- x+ x- z+ z-"); for (let j = 0; j < 3; j++) { const a = l(-0.08, 0.08), b = l(-0.5, 0.5) * d; rod(g, "paint", [c + a, y + 0.14, z + b], [c + a + l(-0.05, 0.05), y + l(0.26, 0.4), z + b * 0.6], 0.018, near(l, STEEL, 0.15), 4); } } } // bins of long things
  else if (kind < 0.88) { for (let i = 0; i < 3; i++) { const r = l(0.15, 0.25), c = x - H + (i + 0.5) * (w / 3), h = y + r + 0.02, f = z + e * l(0, d * 0.6), turn = l(0, 1), t = near(l, 0xa09c94, 0.12), n = 40, P = (q: number, a: number, o: number): V3 => [c + Math.cos(a) * q, h + Math.sin(a) * q, f + e * o]; rod(g, "paint", [c, h, f - e * 0.06], [c, h, f + e * 0.03], r * 0.9, dim(t, 0.7), 8); facing(g, "paint", [P(0, 0, 0.03), ...Array.from({ length: n + 1 }, (_, j) => P(r * (j % 4 < 2 ? 1.05 : 0.88), turn + (j / n) * TAU, 0.03))], [0, 0, e], t); facing(g, "paint", Array.from({ length: 8 }, (_, j) => P(r * 0.32, (j / 8) * TAU, 0.036)), [0, 0, e], 0x3a3a38); } } // gears
  else if (l.one(2)) notice(g, l, [x, y + 0.3, z + e * (d * 0.4)], e > 0 ? 0 : Math.PI, l.pick(["SOLD OUT", "BACK SOON", "ASK DORIS", "RESERVED"]), Math.min(0.7, w * 0.7));
}
