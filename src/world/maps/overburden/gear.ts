/**
 * What the pit's machines and yards look like from a metre away: a haul truck, a tyre, a site cabin.
 * All of it is only drawn, over plain solid shapes in `plant.ts` that stay as they are, and all of it takes its chances from `luck`.
 */
import type { Kit } from "../../kit";
import { flat } from "../../shapes";
import type { SurfaceId } from "../../surfaces";
import type { V2, V3 } from "../../parts/forms";
import { lathe, luck, near, stain, type Luck } from "../../parts/hand";
import { coat } from "../../parts/marks";
import { cross, dot, hash, hoop, loft, noise, rgb, skin, smooth, sub } from "../../parts/mesh";
import { bird, glove, write } from "../../parts/odds";
import { notice } from "../../parts/street";

const UP: V3 = [0, 1, 0], TAU = Math.PI * 2, IRON = 0x3a3d40, BLACK = 0x1d1e20;
export const dim = (hex: number, f: number) => [16, 8, 0].reduce((c, s) => c | (Math.min(255, Math.round(((hex >> s) & 255) * f)) << s), 0);

/** A box with a hard edge and without the sides nobody sees: `skip` names them by axis and sign, as in "y- z+". Two triangles a side. */
export function cut(g: Kit, s: SurfaceId, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tint: number, skip = "") {
  if (!skip.includes("x+")) g.poly(s, [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], [[z1, y0], [z0, y0], [z0, y1], [z1, y1]], tint, false);
  if (!skip.includes("x-")) g.poly(s, [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], [[z0, y0], [z1, y0], [z1, y1], [z0, y1]], tint, false);
  if (!skip.includes("y+")) g.poly(s, [[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], [[x0, z1], [x1, z1], [x1, z0], [x0, z0]], tint, false);
  if (!skip.includes("y-")) g.poly(s, [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], tint, false);
  if (!skip.includes("z+")) g.poly(s, [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], tint, false);
  if (!skip.includes("z-")) g.poly(s, [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], [[x1, y0], [x0, y0], [x0, y1], [x1, y1]], tint, false);
}
/** A flat face that looks the way `out` points, whichever way round its corners come. */
export function facing(g: Kit, s: SurfaceId, pts: V3[], out: V3, tint: number) { flat(g, s, dot(cross(sub(pts[1]!, pts[0]!), sub(pts[2]!, pts[0]!)), out) < 0 ? [...pts].reverse() : pts, tint, false); }
/** Something turned, lying along an axis: `line` is [radius, distance along] from its near end. */
export const along = (g: Kit, s: SurfaceId, axis: "x" | "y" | "z", at: V3, line: readonly V2[], seg: number, tint: number | ((u: number, j: number) => V3)) => lathe(g, s, at, line, { seg, tint, ...(axis === "x" ? { roll: -Math.PI / 2 } : axis === "z" ? { pitch: Math.PI / 2 } : {}) });
/** A round bar between two points, open at its ends. Two triangles a side. */
export function rod(g: Kit, s: SurfaceId, a: V3, b: V3, r: number, tint: number, seg = 5) { const d = sub(b, a), L = Math.hypot(...d); lathe(g, s, a, [[r, 0], [r, L]], { seg, tint, yaw: Math.atan2(d[0], d[2]), pitch: Math.acos(Math.max(-1, Math.min(1, d[1] / L))) }); }
/** Bolt heads round a circle that faces along `axis`. Four triangles each. */
export function bolts(g: Kit, axis: "x" | "y" | "z", at: V3, r: number, n: number, size: number, tint: number, way = 1) { for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * TAU, c = Math.cos(a) * r, s = Math.sin(a) * r, p: V3 = axis === "x" ? [at[0], at[1] + c, at[2] + s] : axis === "y" ? [at[0] + c, at[1], at[2] + s] : [at[0] + c, at[1] + s, at[2]]; along(g, "zinc", axis, p, way > 0 ? [[size, 0], [size * 0.8, size]] : [[size * 0.8, -size], [size, 0]], 5, tint); lathe(g, "zinc", p, [[size * 0.8, size * way], [0, size * way]].slice(0, 2) as V2[], { seg: 5, tint, ...(axis === "x" ? { roll: -Math.PI / 2 } : axis === "z" ? { pitch: Math.PI / 2 } : {}) }); } }

/** Rubber that has been in the pit: dust packed in low and in patches, black where it rubs. */
const rubber = (l: Luck, dust = 0.5) => { const s = l(0, 90), a = rgb(0x4c4a48), b = rgb(0xb08c66); return (u: number, j: number): V3 => { const t = Math.min(1, Math.max(0, (noise(Math.cos(u * TAU) * 2 + s, Math.sin(u * TAU) * 2 + j * 0.8) - 0.3) * 1.5)) * dust; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }; };
/** The blocks of a tread, in two rows that lean away from each other. `P(across, out, round)` puts a point on the tyre: across from -1 to 1, metres from the axle, and radians. Six or eight triangles a block. */
function lugs(g: Kit, P: (u: number, r: number, a: number) => V3, r: number, n: number, high: number, tint: number, off: number, /** the row whose shoulders nobody sees */ plain: number) {
  const w = (TAU / n) * 0.27; for (const e of [-1, 1]) for (let i = 0; i < n; i++) {
    const a = off + ((i + (e > 0 ? 0.5 : 0)) / n) * TAU, b = a + w * 1.1, top = r + high, c = P(0, 0, a), mid = sub(P(0, 1, (a + b) / 2), c), side = sub(P(e, 0, a), c), lead = sub(P(0, 1, a + 1.5708), c);
    const i0 = P(e * 0.06, top, a - w), i1 = P(e * 0.06, top, a + w), o0 = P(e * 0.9, top, b - w), o1 = P(e * 0.9, top, b + w), s0 = P(e * 1.03, r * 0.88, b - w), s1 = P(e * 1.03, r * 0.88, b + w), j0 = P(e * 0.06, r * 0.99, a - w), j1 = P(e * 0.06, r * 0.99, a + w);
    facing(g, "tyre", [i0, o0, o1, i1], mid, tint); if (e !== plain) facing(g, "tyre", [o0, s0, s1, o1], side, tint); facing(g, "tyre", [i1, o1, s1, j1], lead, dim(tint, 0.7)); facing(g, "tyre", [i0, o0, s0, j0], [-lead[0], -lead[1], -lead[2]], dim(tint, 0.7));
  }
}

// ---------------------------------------------------------------- the haul truck

function truckWheel(g: Kit, l: Luck, x: number, y: number, z: number, r: number, w: number, hub: number) {
  const e = Math.sign(x), h = w / 2, turn = l(0, 1), way = (line: V2[]) => (e > 0 ? line : line.map(([q, u]): V2 => [q, -u]).reverse());
  along(g, "tyre", "x", [x, y, z], way([[r * 0.5, -h * 0.7], [r * 0.86, -h * 1.02], [r, -h * 0.8], [r, h * 0.8], [r * 0.9, h * 1.02], [r * 0.72, h * 1.06], [r * 0.56, h * 0.9]]), 16, rubber(l));
  lugs(g, (u, q, a) => [x + u * h, y + Math.sin(a) * q, z + Math.cos(a) * q], r, 12, r * 0.05, 0x5c5650, turn, -e);
  along(g, "shipPaint", "x", [x, y, z], way([[r * 0.57, h * 0.9], [r * 0.53, h * 0.98], [r * 0.5, h * 0.42], [r * 0.28, h * 0.3], [r * 0.26, h * 0.72], [r * 0.17, h * 0.8], [0, h * 0.8]]), 14, (_, j) => rgb(hub, (e > 0 ? j : 6 - j) === 2 ? 0.55 : 0.95));
  along(g, "plating", "x", [x, y, z], way([[0, -h * 0.68], [r * 0.52, -h * 0.68]]), 10, 0x2c2a28);
  for (let i = 0; i < 8; i++) { const a = turn + (i / 8) * TAU, c = Math.cos(a) * r * 0.39, s = Math.sin(a) * r * 0.39; along(g, "zinc", "x", [x + e * h * 0.34, y + c, z + s], way([[r * 0.045, 0], [0, h * 0.2]]), 4, 0x8a8680); }
}
/** Drawn over the solid shape of `dumpTruck`, in its own measure: half a metre here is a metre in the pit. */
export function haulTruck(g: Kit, tint: number) {
  const l = luck([0, 0, 0], 71), s: SurfaceId = "shipPaint", no = String(Math.floor(l(1, 90))), F = 1.45, W = 1.42, dark = dim(tint, 0.62), body = near(l, tint, 0.05);
  for (const e of [-1, 1]) { truckWheel(g, l, e * 1.17, 0.73, 2.35, 0.7, 0.46, dark); truckWheel(g, l, e * 1.15, 0.7, -1.05, 0.67, 0.5, dark); truckWheel(g, l, e * 1.15, 0.7, -2.65, 0.67, 0.5, dark); }
  // the frame, with its axles, a tank on one side and the steps' box of batteries on the other
  for (const e of [-1, 1]) cut(g, "plating", e * 0.5 - 0.1, e * 0.5 + 0.1, 1.12, F, -3.4, 1.5, IRON, "y+ z+"); for (const z of [-3.3, -1.85, -0.2, 0.9]) cut(g, "plating", -0.4, 0.4, 1.16, 1.36, z - 0.08, z + 0.08, IRON, "x+ x-");
  for (const z of [2.35, -1.05, -2.65]) { rod(g, "plating", [-1, 0.72, z], [1, 0.72, z], 0.1, 0x35322f, 6); if (z < 0) { along(g, "plating", "z", [0, 0.74, z - 0.24], [[0.1, 0], [0.27, 0.12], [0.27, 0.36], [0.1, 0.5]], 8, 0x4a4540); for (const e of [-1, 1]) cut(g, "plating", e * 0.5 - 0.06, e * 0.5 + 0.06, 0.78, 1.12, z - 0.1, z + 0.1, 0x45423e, "y+ y-"); } }
  along(g, s, "z", [1, 0.98, -0.1], [[0, 0], [0.27, 0], [0.3, 0.03], [0.3, 1.27], [0.27, 1.3], [0, 1.3]], 12, 0x8a8478); for (const z of [0.15, 0.95]) along(g, "plating", "z", [1, 0.98, z], [[0.31, 0], [0.31, 0.07]], 12, IRON); rod(g, "zinc", [1.12, 1.22, 0.2], [1.17, 1.33, 0.2], 0.06, 0xb03a2a, 6);
  cut(g, s, -1.3, -0.7, 0.72, 1.28, 0.05, 1.05, 0x4a4c4e, "x+"); for (const z of [0.36, 0.72]) cut(g, "paint", -1.31, -1.3, 0.78, 1.22, z - 0.012, z + 0.012, BLACK, "x+ y+ y- z+ z-"); cut(g, "tread", -1.42, -1.3, 0.7, 0.74, 0.1, 1, 0x9a9488, "x+");
  // cab: the engine between the wheels, a nose right across in front of them, and the hull that sits on both
  cut(g, s, -0.88, 0.88, 0.7, 1.62, 1.35, 3.2, dim(tint, 0.4), "z+ y+"); cut(g, s, -1.2, 1.2, 0.72, 1.62, 3.18, 3.6, body, "y+");
  loft(g, s, ([[1.35, 1.25, 1.58, 2.75, 0.12], [1.5, 1.3, 1.58, 2.85, 0.14], [2.6, 1.3, 1.58, 2.85, 0.14], [2.85, 1.28, 1.58, 1.94, 0.1], [3.5, 1.23, 1.6, 1.79, 0.05], [3.61, 1.2, 1.6, 1.72, 0.04]] as const).map(([z, w, a, b, r]) => hoop(z, w, a, b, r, 2)), { solid: false, soup: false, crease: 0.72, tint: coat(l, tint, 12) });
  // windscreen in two halves with a frame round it, wipers, and a visor over the lot
  flat(g, "glass", [[-1.05, 1.98, 2.862], [1.05, 1.98, 2.862], [1.02, 2.66, 2.662], [-1.02, 2.66, 2.662]], 0xffffff, false); const G = (x: number, t: number, o = 0.02): V3 => [x, 1.98 + 0.68 * t, 2.862 - 0.2 * t + o]; for (const [a, b, r] of [[G(-1.08, 0), G(1.08, 0), 0.03], [G(-1.05, 1), G(1.05, 1), 0.03], [G(-1.07, 0), G(-1.04, 1), 0.03], [G(1.07, 0), G(1.04, 1), 0.03], [G(0, 0), G(0, 1), 0.025], [G(-0.12, 0, 0.03), G(-0.62, 0.62, 0.03), 0.01], [G(0.9, 0, 0.03), G(0.42, 0.62, 0.03), 0.01]] as const) rod(g, "tyre", a, b, r, 0x2a2a2a, 4);
  for (const e of [-1, 1]) {
    const X = e * 1.3, away = e > 0 ? "x-" : "x+", side = (z0: number, z1: number, y0: number, y1: number, out: number, m: SurfaceId, t: number) => cut(g, m, Math.min(X, X + e * out), Math.max(X, X + e * out), y0, y1, z0, z1, t, away);
    facing(g, "glass", [[X + e * 0.006, 1.95, 1.7], [X + e * 0.006, 1.95, 2.5], [X + e * 0.006, 2.6, 2.5], [X + e * 0.006, 2.6, 1.7]], [e, 0, 0], 0xffffff); for (const [a, b, c, d] of [[1.66, 2.54, 1.91, 1.95], [1.66, 2.54, 2.6, 2.64], [1.66, 1.7, 1.95, 2.6], [2.5, 2.54, 1.95, 2.6], [2.08, 2.11, 1.95, 2.6]] as const) side(a, b, c, d, 0.02, "tyre", 0x2a2a2a);
    for (const [a, b, c, d] of [[1.585, 1.6, 1.62, 2.72], [2.6, 2.615, 1.62, 2.72]] as const) side(a, b, c, d, 0.004, "paint", 0x2a2018); side(1.68, 1.84, 1.8, 1.84, 0.05, "zinc", 0xa8a49c); // a door, and its handle
    cut(g, s, e > 0 ? 0.88 : -1.46, e > 0 ? 1.46 : -0.88, 1.57, 1.61, 1.5, 3.3, dark, e > 0 ? "x-" : "x+"); cut(g, "tyre", e > 0 ? 0.95 : -1.42, e > 0 ? 1.42 : -0.95, 0.75, 1.57, 1.47, 1.5, 0x2c2b2a, "y+");
    rod(g, "plating", [e * 1.28, 2.5, 2.72], [e * 1.52, 2.46, 2.86], 0.018, BLACK, 4); cut(g, "tyre", e * 1.56 - 0.09, e * 1.56 + 0.09, 2.12, 2.5, 2.85, 2.89, BLACK); facing(g, "zinc", [[e * 1.56 - 0.07, 2.15, 2.848], [e * 1.56 + 0.07, 2.15, 2.848], [e * 1.56 + 0.07, 2.47, 2.848], [e * 1.56 - 0.07, 2.47, 2.848]], [0, 0, -1], 0xd8e4ec);
    // lamps, and the rail along the edge of the bonnet
    along(g, "plating", "z", [e * 0.92, 1.24, 3.6], [[0.17, 0], [0.16, 0.05], [0.13, 0.055]], 10, BLACK); for (const [r, z, t] of [[0.135, 3.65, 0xd8d4c8], [0.06, 3.656, 0xfff8e0]] as const) flat(g, "paint", Array.from({ length: 10 }, (_, i): V3 => [e * 0.92 + Math.cos((i / 10) * TAU) * r, 1.24 + Math.sin((i / 10) * TAU) * r, z]), t, false); cut(g, "paint", e * 0.92 - 0.12, e * 0.92 + 0.12, 0.92, 1, 3.6, 3.62, 0xe07a20, "z-");
    rod(g, "plating", [e * 1.18, 1.86, 2.95], [e * 1.18, 2.2, 2.95], 0.018, IRON, 4); rod(g, "plating", [e * 1.18, 1.74, 3.52], [e * 1.18, 2.18, 3.52], 0.018, IRON, 4); rod(g, "plating", [e * 1.18, 2.2, 2.95], [e * 1.18, 2.18, 3.52], 0.02, IRON, 4); rod(g, "plating", [e * 1.18, 2.18, 3.52], [e * 0.62, 2.18, 3.55], 0.02, IRON, 4); rod(g, "plating", [e * 0.62, 1.72, 3.55], [e * 0.62, 2.18, 3.55], 0.018, IRON, 4);
  }
  // radiator, bumper, and the ladder up to the bonnet
  cut(g, "tyre", -0.66, 0.66, 0.92, 1.54, 3.6, 3.615, 0x141414, "z-"); for (let i = 0; i < 6; i++) cut(g, s, -0.64, 0.64, 0.96 + i * 0.095, 1.0 + i * 0.095, 3.615, 3.65, dark, "z- x+ x-"); for (const x of [-0.66, 0, 0.66]) cut(g, s, x - 0.03, x + 0.03, 0.92, 1.54, 3.61, 3.665, body, "z- y-");
  cut(g, "plating", -1.34, 1.34, 0.56, 0.86, 3.42, 3.74, 0x55524c); for (const e of [-1, 1]) { rod(g, "zinc", [e * 0.36, 0.5, 3.76], [e * 0.36, 0.82, 3.76], 0.05, 0xb03a2a, 6); for (let i = 0; i < 3; i++) facing(g, "paint", [[e * (0.6 + i * 0.24), 0.58, 3.744], [e * (0.72 + i * 0.24), 0.58, 3.744], [e * (0.84 + i * 0.24), 0.84, 3.744], [e * (0.72 + i * 0.24), 0.84, 3.744]], [0, 0, 1], 0xe8c040); }
  write(g, no, [0, 0.71, 3.75], [1, 0, 0], UP, 0.2, 0xf0ece0, { middle: true });
  // the body it carries: a floor with bearers under it, ribbed sides worn bright inside, and what's left of the last load
  cut(g, "plating", -W, W, F, F + 0.14, -3.6, 1.2, 0x8a8478); for (const z of [-3.1, -2.2, -1.5, -0.5, 0.3]) cut(g, "plating", -1.3, 1.3, F - 0.09, F, z - 0.06, z + 0.06, 0x4a4640, "y+");
  for (const e of [-1, 1]) {
    const o = e * (W + 0.05), i = e * (W - 0.05), [a, b] = e > 0 ? [i, o] : [o, i], inner = e > 0 ? "x-" : "x+"; cut(g, s, a, b, F, 2.7, -3.6, 1.2, body, inner); facing(g, "plating", [[i, F + 0.14, -3.6], [i, F + 0.14, 1.12], [i, 2.7, 1.12], [i, 2.7, -3.6]], [-e, 0, 0], 0xa89c8c);
    for (let n = 0; n < 6; n++) { const z = -3.45 + n * 0.86; cut(g, s, e > 0 ? o : o - 0.1, e > 0 ? o + 0.1 : o, F - 0.04, 2.62, z - 0.06, z + 0.06, dim(tint, 0.86), inner); } cut(g, s, e > 0 ? a - 0.02 : a - 0.12, e > 0 ? b + 0.12 : b + 0.02, 2.62, 2.74, -3.62, 1.22, dim(tint, 0.92)); cut(g, s, e > 0 ? o : o - 0.12, e > 0 ? o + 0.12 : o, F - 0.06, F + 0.06, -3.6, 1.2, dim(tint, 0.8), inner);
    write(g, no, [o + e * 0.012, 2.12, -1.3], [0, 0, -e], UP, 0.48, 0x2a2622, { middle: true }); cut(g, "paint", e * 1.2 - 0.09, e * 1.2 + 0.09, 1.2, 1.36, -3.66, -3.6, 0xa82018); cut(g, "tyre", e > 0 ? 0.92 : -1.4, e > 0 ? 1.4 : -0.92, 0.5, F, -3.5, -3.47, 0x2c2b2a, "y+");
  }
  cut(g, s, -W, W, F, 2.95, 1.12, 1.22, body, "y-"); for (const x of [-0.9, 0, 0.9]) cut(g, s, x - 0.06, x + 0.06, F + 0.14, 2.95, 1.05, 1.12, dim(tint, 0.86), "z+ y-"); cut(g, s, -W - 0.04, W + 0.04, 2.95, 3.03, 1.1, 2.38, body); for (const x of [-1, -0.35, 0.35, 1]) cut(g, s, x - 0.05, x + 0.05, 2.87, 2.95, 1.22, 2.36, dim(tint, 0.8), "y+");
  const heap = Array.from({ length: 8 }, (_, i): V3[] => Array.from({ length: 5 }, (_, j): V3 => { const x = (i / 7) * 2 - 1, t = j / 4; return [-x * 1.36, F + 0.13 + 0.17 * (1 - t) * (0.5 + hash(i + Number(no), j)), 1.13 - t * (0.9 + 0.9 * hash(i, 7 + Number(no)))]; })); skin(g, "grit", heap.map((r) => r.reverse()), { solid: false, soup: false, tint: 0xc89868, crease: 0.6 });
  // a lamp that turns, two that light the road, and a word to whoever is behind
  along(g, "plating", "y", [0.9, 3.03, 1.7], [[0.1, 0], [0.1, 0.05]], 8, BLACK); along(g, "paint", "y", [0.9, 3.08, 1.7], [[0.075, 0], [0.075, 0.12], [0.05, 0.16], [0, 0.17]], 8, 0xff9a20); for (const x of [-0.7, 0.4]) { cut(g, "tyre", x - 0.12, x + 0.12, 3.04, 3.2, 2.2, 2.34, BLACK, "z+ y-"); facing(g, "limewash", [[x - 0.12, 3.04, 2.34], [x + 0.12, 3.04, 2.34], [x + 0.12, 3.2, 2.34], [x - 0.12, 3.2, 2.34]], [0, 0, 1], 0xfff4d8); }
  cut(g, "paint", -0.8, 0.8, 1.1, 1.42, -3.62, -3.58, 0xe8c040, "y+"); write(g, l.pick(["KEEP BACK", "WIDE LOAD", "HONK HONK", "STOPS A LOT", "MIND OUT"]), [0, 1.26, -3.63], [-1, 0, 0], UP, 0.17, 0x1d1a16, { middle: true });
}
/** The colour of a machine gone low down with the dust of the road. For what was drawn in `make`, standing on y 0. */
export const dusty = (g: Kit, high: number, make: () => void) => stain(g, make, (p) => { const t = smooth(high, 0, p[1]) * 0.55 * (0.55 + noise(p[0] * 1.3 + 9, p[2] * 1.3)); return [1 - 0.12 * t, 1 - 0.3 * t, 1 - 0.42 * t]; });

// ---------------------------------------------------------------- a tyre off it, lying on its side

/** Lies on `y`, `r` across the half and `h` thick. `last` if nothing lies on top of it. 480 triangles. */
export function oldTyre(g: Kit, at: V3, r: number, h: number, l: Luck, last: boolean) {
  const mid: V3 = [at[0], at[1] + h / 2, at[2]], m = h / 2, line: V2[] = [[r * 0.88, 0.01], [r, h * 0.16], [r, h * 0.84], [r * 0.88, h - 0.01], [r * 0.74, h], [r * 0.58, h * 0.9], [r * 0.55, h * 0.8], [r * 0.66, h * 0.5], [r * 0.66, h * 0.06]];
  lathe(g, "tyre", at, line, { seg: 18, yaw: l(0, 1), tint: rubber(l, 0.75) }); lugs(g, (u, q, a) => [mid[0] + Math.cos(a) * q, mid[1] + u * m, mid[2] + Math.sin(a) * q], r, 13, 0.055, 0x5c5650, l(0, 1), -1);
  if (last && l.one(2)) lathe(g, "grit", [at[0], at[1] + h * 0.3, at[2]], [[r * 0.65, 0], [r * 0.3, 0.06], [0, 0.09]], { seg: 9, tint: 0xb88a5c });
}

// ---------------------------------------------------------------- the fence round it all

/** Posts that have stood a while with wire pulled tight between them, barbs and all. `y` is the ground. Under 60 triangles a length. */
export function wireFence(g: Kit, y: (x: number, z: number) => number, line: readonly V2[], h: number) {
  for (let n = 0; n + 1 < line.length; n++) {
    const [ax, az] = line[n]!, [bx, bz] = line[n + 1]!, m = Math.round(Math.hypot(bx - ax, bz - az) / 3.1), at = (i: number): V3 => { const x = ax + ((bx - ax) * i) / m, z = az + ((bz - az) * i) / m; return [x, y(x, z), z]; };
    for (let i = 0; i <= m; i++) {
      const p = at(i), l = luck(p, 73), iron = l.one(5), t = near(l, iron ? 0x6a5a50 : 0xa08c74, 0.18), W = iron ? 0.035 : l(0.055, 0.075), lean = l(-0.05, 0.05), over = l(-0.05, 0.05), H = h + l(0.02, 0.2);
      lathe(g, iron ? "shipPaint" : "wood", [p[0], p[1] - 0.1, p[2]], [[W * 1.1, 0], [W, H], [0, H + W * 0.5]], { seg: 5, yaw: l(0, TAU), pitch: lean, roll: over, tint: t }); if (i === m) continue;
      const q = at(i + 1), k = luck(q, 74);
      for (const [j, u] of [0.4, 0.85, 1.3, 1.75].entries()) { const a: V3 = [p[0], p[1] + u * (h / 2.2) + l(-0.04, 0.04), p[2] - W], b: V3 = [q[0], q[1] + u * (h / 2.2) + k(-0.04, 0.04), q[2] - W]; if (j === 1 && l.one(16)) continue; rod(g, "zinc", a, b, 0.007, 0x8a8078, 3); if (j % 2) for (let c = 1; c < 8; c++) { const f = c / 8, r: V3 = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; facing(g, "zinc", [[r[0] - 0.03, r[1] - 0.035, r[2]], [r[0] + 0.012, r[1], r[2]], [r[0] + 0.03, r[1] + 0.035, r[2]]], [0, 0, -1], 0x8a8078); } }
      if (l.one(11)) notice(g, l, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 + 1.35, p[2] - 0.12], Math.PI, l.pick(["MIND THE HOLE", "VERY DEEP", "BLASTING", "NO SWIMMING", "HARD HATS", "KEEP OUT"]), 1); else if (l.one(9)) glove(g, [p[0], p[1] + H - 0.08, p[2]], l); else if (l.one(8)) bird(g, [p[0], p[1] + H - 0.08, p[2]], l(0, 6), 1.2, 0x4a4038, 0xb0603a);
    }
  }
}
