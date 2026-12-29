/**
 * What the pit's machines and yards look like from a metre away: a haul truck, a tyre, a site cabin.
 * All of it is only drawn, over plain solid shapes in `plant.ts` that stay as they are, and all of it takes its chances from `luck`.
 */
import { Kit, linear } from "../../kit";
import { flat } from "../../shapes";
import { surfaceOf, type SurfaceId } from "../../surfaces";
import type { V2, V3 } from "../../parts/forms";
import { lathe, luck, lump, near, stain, uneven, type Luck } from "../../parts/hand";
import { coat } from "../../parts/marks";
import { batch, hash, hoop, loft, noise, rgb, skin, smooth, sub } from "../../parts/mesh";
import { bird, glove, write } from "../../parts/odds";
import { notice } from "../../parts/street";

const UP: V3 = [0, 1, 0], TAU = Math.PI * 2, IRON = 0x3a3d40, BLACK = 0x1d1e20;
export const dim = (hex: number, f: number) => [16, 8, 0].reduce((c, s) => c | (Math.min(255, Math.round(((hex >> s) & 255) * f)) << s), 0);

/** A box with a hard edge and without the sides nobody sees: `skip` names them by axis and sign, as in "y- z+". Two triangles a side. */
export function cut(g: Kit, s: SurfaceId, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tint: number, skip = "") {
  const b = batch(g, s), t = surfaceOf(s).tile, [r, h, l] = linear(tint), { pos, nor, uv, col, idx } = b;
  const side = (x: number, y: number, z: number, ...p: number[]) => { const v = pos.length / 3; pos.push(...p); nor.push(x, y, z, x, y, z, x, y, z, x, y, z); col.push(r, h, l, r, h, l, r, h, l, r, h, l); for (let i = 0; i < 12; i += 3) uv.push((x ? p[i + 2]! : p[i]!) / t, (y ? p[i + 2]! : p[i + 1]!) / t); idx.push(v, v + 1, v + 2, v, v + 2, v + 3); };
  if (!skip.includes("x+")) side(1, 0, 0, x1, y0, z1, x1, y0, z0, x1, y1, z0, x1, y1, z1); if (!skip.includes("x-")) side(-1, 0, 0, x0, y0, z0, x0, y0, z1, x0, y1, z1, x0, y1, z0);
  if (!skip.includes("y+")) side(0, 1, 0, x0, y1, z1, x1, y1, z1, x1, y1, z0, x0, y1, z0); if (!skip.includes("y-")) side(0, -1, 0, x0, y0, z0, x1, y0, z0, x1, y0, z1, x0, y0, z1);
  if (!skip.includes("z+")) side(0, 0, 1, x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1); if (!skip.includes("z-")) side(0, 0, -1, x1, y0, z0, x0, y0, z0, x0, y1, z0, x1, y1, z0);
}
const molds = new Map<string, Kit["batches"]>();
/** Puts down a copy of what `make` draws round 0,0,0, which is drawn only the first time somebody asks for that `name`. For things there are dozens of, like wheels. */
export function stamp(g: Kit, name: string, [x, y, z]: V3, make: (g: Kit) => void) {
  let mold = molds.get(name); if (!mold) { const g0 = new Kit(); g0.drawnOnly = true; make(g0); molds.set(name, (mold = g0.batches)); }
  for (const [s, m] of mold) { const b = batch(g, s), v = b.pos.length / 3, { pos, nor, uv, col, idx } = m; for (let i = 0; i < pos.length; i += 3) { b.pos.push(pos[i]! + x, pos[i + 1]! + y, pos[i + 2]! + z); b.nor.push(nor[i]!, nor[i + 1]!, nor[i + 2]!); b.col.push(col[i]!, col[i + 1]!, col[i + 2]!); } for (let i = 0; i < uv.length; i++) b.uv.push(uv[i]!); for (let i = 0; i < idx.length; i++) b.idx.push(idx[i]! + v); }
}
/** A flat face that looks the way `out` points, whichever way round its corners come. */
export function facing(g: Kit, s: SurfaceId, pts: readonly V3[], out: V3, tint: number) {
  // drawn thousands of times, so it goes straight into the lists without an array for each corner
  const [a, b, c] = pts as [V3, V3, V3], ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx;
  const L = Math.hypot(x, y, z) || 1, away = x * out[0] + y * out[1] + z * out[2] < 0, k = (away ? -1 : 1) / L, X = Math.abs(x), Y = Math.abs(y), Z = Math.abs(z), side = X > Y && X > Z ? 0 : Y > Z ? 1 : 2, m = batch(g, s), v = m.pos.length / 3, n = pts.length, tile = surfaceOf(s).tile; x *= k; y *= k; z *= k;
  const col = linear(tint);
  for (let q = 0; q < n; q++) { const p = pts[away ? (n - q) % n : q]!; m.pos.push(p[0], p[1], p[2]); m.nor.push(x, y, z); m.uv.push((side ? p[0] : p[2]) / tile, (side === 1 ? p[2] : p[1]) / tile); m.col.push(col[0], col[1], col[2]); }
  for (let q = 1; q < n - 1; q++) m.idx.push(v, v + q, v + q + 1);
}
let pen: Kit | null = null;
/** `seen` and `instead` with one kit that serves every drawing: a new one for each of a few hundred stones and rollers costs more than the stones do. */
export function sketch(k: Kit, draw: (g: Kit) => void) { const g = (pen ??= new Kit()); g.drawnOnly = true; g.batches = k.batches; g.mirrored = k.mirrored; g.panes = k.panes; g.hung = k.hung; g.works = k.works; g.looseThings = k.looseThings; try { draw(g); } finally { g.batches = new Map(); g.panes = []; } }
export function redrawn(k: Kit, was: () => void, now: (g: Kit) => void) { const drawn = k.batches; k.batches = new Map(); try { was(); } finally { k.batches = drawn; } sketch(k, now); }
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

function truckWheel(g: Kit, l: Luck, x: number, y: number, z: number, r: number, w: number, hub: number) { const e = Math.sign(x), n = Math.floor(l(0, 2)); stamp(g, `wheel ${e} ${r} ${hub} ${n}`, [x, y, z], (g) => wheelOf(g, luck([e, r, n], 71), e, r, w, hub)); }
/** One of the few wheels that all the others are copies of. */
function wheelOf(g: Kit, l: Luck, e: number, r: number, w: number, hub: number) {
  const x = 0, y = 0, z = 0, h = w / 2, turn = l(0, 1), way = (line: V2[]) => (e > 0 ? line : line.map(([q, u]): V2 => [q, -u]).reverse());
  along(g, "tyre", "x", [x, y, z], way([[r * 0.5, -h * 0.7], [r * 0.86, -h * 1.02], [r, -h * 0.8], [r, h * 0.8], [r * 0.9, h * 1.02], [r * 0.72, h * 1.06], [r * 0.56, h * 0.9]]), 16, rubber(l));
  lugs(g, (u, q, a) => [x + u * h, y + Math.sin(a) * q, z + Math.cos(a) * q], r, 12, r * 0.05, 0x5c5650, turn, -e);
  along(g, "shipPaint", "x", [x, y, z], way([[r * 0.57, h * 0.9], [r * 0.53, h * 0.98], [r * 0.5, h * 0.42], [r * 0.28, h * 0.3], [r * 0.26, h * 0.72], [r * 0.17, h * 0.8], [0, h * 0.8]]), 14, (_, j) => rgb(hub, (e > 0 ? j : 6 - j) === 2 ? 0.55 : 0.95));
  along(g, "plating", "x", [x, y, z], way([[0, -h * 0.68], [r * 0.52, -h * 0.68]]), 10, 0x2c2a28);
  for (let i = 0; i < 8; i++) { const a = turn + (i / 8) * TAU, c = Math.cos(a) * r * 0.39, s = Math.sin(a) * r * 0.39; along(g, "zinc", "x", [x + e * h * 0.34, y + c, z + s], way([[r * 0.045, 0], [0, h * 0.2]]), 4, 0x8a8680); }
}
/** Drawn over the solid shape of `dumpTruck`, in its own measure: half a metre here is a metre in the pit. */
export function haulTruck(g: Kit, tint: number) {
  const l = luck([0, 0, 0], 71), s: SurfaceId = "shipPaint", no = String(Math.floor(l(1, 90))).replace(/8/g, "6"), F = 1.45, W = 1.42, dark = dim(tint, 0.62), body = near(l, tint, 0.05);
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
    const o = e * (W + 0.05), i = e * (W - 0.05), [a, b] = e > 0 ? [i, o] : [o, i], inner = e > 0 ? "x-" : "x+"; cut(g, s, a, b, F + 0.018, 2.7, -3.6, 1.2, body, inner); facing(g, "plating", [[i, F + 0.14, -3.6], [i, F + 0.14, 1.12], [i, 2.7, 1.12], [i, 2.7, -3.6]], [-e, 0, 0], 0xa89c8c);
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
  const n = Math.floor(l(0, 4)); stamp(g, `tyre ${r} ${h} ${n}`, at, (g) => tyreOf(g, r, h, luck([r, h, n], 72)));
  if (last && l.one(2)) lathe(g, "grit", [at[0], at[1] + h * 0.3, at[2]], [[r * 0.65, 0], [r * 0.3, 0.06], [0, 0.09]], { seg: 9, tint: 0xb88a5c });
}
function tyreOf(g: Kit, r: number, h: number, l: Luck) {
  const at: V3 = [0, 0, 0];
  const mid: V3 = [at[0], at[1] + h / 2, at[2]], m = h / 2, line: V2[] = [[r * 0.88, 0.01], [r, h * 0.16], [r, h * 0.84], [r * 0.88, h - 0.01], [r * 0.74, h], [r * 0.58, h * 0.9], [r * 0.55, h * 0.8], [r * 0.66, h * 0.5], [r * 0.66, h * 0.06]];
  lathe(g, "tyre", at, line, { seg: 18, yaw: l(0, 1), tint: rubber(l, 0.75) }); lugs(g, (u, q, a) => [mid[0] + Math.cos(a) * q, mid[1] + u * m, mid[2] + Math.sin(a) * q], r, 13, 0.055, 0x5c5650, l(0, 1), -1);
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

// ---------------------------------------------------------------- a site cabin

const DOORS = ["OFFICE", "CANTEEN", "FIRST AID", "SURVEY", "STORES", "KNOCK", "DRYING ROOM", "WC", "BOSS", "NOT THE BOSS"], ONDOOR = ["BACK IN 5", "SHUT", "TEA AT 3", "WIPE BOOTS", "NO DAVE", "PULL", "GONE FISHING"];
/** A window in a wall that faces +z or, with `w` -1, -z: glass set back in a frame, two sashes, a sill that drips. Some have a blind down, some a board. */
function cabinWindow(g: Kit, l: Luck, x: number, w: 1 | -1, trim: number) {
  const z = w * 1.25, out: V3 = [0, 0, w], a = x - 0.75, b = x + 0.75, y0 = 1.15, y1 = 2.1, bar = (x0: number, x1: number, ya: number, yb: number, d: number, t: number, s: SurfaceId = "paint") => cut(g, s, x0, x1, ya, yb, Math.min(z, z + w * d), Math.max(z, z + w * d), t, w > 0 ? "z-" : "z+"), pane = (s: SurfaceId, x0: number, x1: number, ya: number, yb: number, d: number, t: number) => facing(g, s, [[x0, ya, z + w * d], [x1, ya, z + w * d], [x1, yb, z + w * d], [x0, yb, z + w * d]], out, t);
  bar(a - 0.08, b + 0.08, y1, y1 + 0.08, 0.07, trim); bar(a - 0.08, a, y0, y1, 0.06, trim); bar(b, b + 0.08, y0, y1, 0.06, trim); bar(a - 0.13, b + 0.13, y0 - 0.07, y0, 0.13, trim);
  if (l.one(6)) { for (let i = 0; i < 4; i++) bar(a + i * 0.375 + 0.005, a + i * 0.375 + 0.37, y0 + l(0, 0.03), y1 + l(-0.05, 0.04), 0.07 + (i % 2) * 0.008, near(l, 0xc8a880, 0.2), "wood"); for (const y of [1.28, 1.86]) bar(a - 0.05, b + 0.05, y, y + 0.1, 0.105, 0x8a6a4a, "paint"); return; }
  pane("glass", a, b, y0, y1, 0.012, 0xffffff); const m = l.one(3) ? x + 0.25 : x; bar(m - 0.03, m + 0.03, y0, y1, 0.04, dim(trim, 0.9)); for (const q of [a, m]) { const e = q === a ? m : b; bar(q, e, y0, y0 + 0.045, 0.032, dim(trim, 0.85)); bar(q, e, y1 - 0.045, y1, 0.032, dim(trim, 0.85)); } bar(m + 0.05, m + 0.075, 1.55, 1.68, 0.05, 0x55585c, "zinc");
  if (!l.one(3)) { const down = l(0.15, 0.7), t = l.pick([0xe8dcc0, 0xc8d0c0, 0xd8b890]); pane("cloth", a, m - 0.03, y1 - 0.045 - down, y1 - 0.045, 0.02, t); pane("cloth", m + 0.03, b, y1 - 0.045 - (l.one(3) ? 0.12 : down * l(0.85, 1.1)), y1 - 0.045, 0.02, t); }
}
/** Six metres of tin on two sleepers, with its door at +z. About 500 triangles, and no two the same. */
export function siteCabin(g: Kit, tint: number) {
  const l = luck([0, 0, 0], 75), body = near(l, tint, 0.07), trim = l.pick([0xf0ece0, 0xf0ece0, 0x6a7a80, 0x8a4a34]), post = dim(tint, 0.62), W = 3, D = 1.25, B = 0.15, T = 2.75, green = l(0, 50);
  // walls with the dirt splashed up them and streaks under the eaves, steel at the corners and along the bottom
  stain(g, () => { for (let i = 0; i < 6; i++) { const a = -W + i, b = a + 1; for (const [y0, y1] of [[B + 0.12, 0.75], [0.75, T - 0.1]] as const) for (const w of [1, -1] as const) facing(g, "corrugated", [[a, y0, w * D], [b, y0, w * D], [b, y1, w * D], [a, y1, w * D]], [0, 0, w], body); } for (const e of [-1, 1]) for (const [y0, y1] of [[B + 0.12, 0.75], [0.75, T - 0.1]] as const) facing(g, "corrugated", [[e * W, y0, -D], [e * W, y0, D], [e * W, y1, D], [e * W, y1, -D]], [e, 0, 0], body); }, (p) => { const low = p[1] < 0.5 ? 0.62 : 1, f = (0.84 + 0.22 * noise(p[0] * 1.7 + green, p[1] * 0.8 + p[2])) * low; return low < 1 ? [f * 1.12, f * 0.94, f * 0.78] : f; });
  for (const x of [-1, 1]) for (const z of [-1, 1]) cut(g, "shipPaint", x > 0 ? W - 0.09 : -W - 0.03, x > 0 ? W + 0.03 : -W + 0.09, B, T, z > 0 ? D - 0.09 : -D - 0.03, z > 0 ? D + 0.03 : -D + 0.09, post, `y+ y- ${x > 0 ? "x-" : "x+"} ${z > 0 ? "z-" : "z+"}`); for (const w of [-1, 1]) for (const [y0, y1] of [[B, B + 0.13], [T - 0.12, T]] as const) cut(g, "shipPaint", -W, W, y0, y1, w > 0 ? D : -D - 0.03, w > 0 ? D + 0.03 : -D, post, `x+ x- y- ${w > 0 ? "z-" : "z+"}`); for (const e of [-1, 1]) for (const [y0, y1] of [[B, B + 0.13], [T - 0.12, T]] as const) cut(g, "shipPaint", e > 0 ? W : -W - 0.03, e > 0 ? W + 0.03 : -W, y0, y1, -D, D, post, `z+ z- y- ${e > 0 ? "x-" : "x+"}`); cut(g, "shipPaint", -W, W, B - 0.01, B, -D, D, 0x2c2a28, "y+ x+ x- z+ z-");
  cut(g, "zinc", -3.1, 3.1, T, 2.87, -1.35, 1.35, 0xd8dcdc); for (const u of [-2.4, 2.4]) cut(g, "concrete", u - 0.25, u + 0.25, -0.3, B, -1.15, 1.15, near(l, 0xb8b0a4, 0.1), "y+ y-");
  cabinWindow(g, l, -1.2, 1, trim); cabinWindow(g, l, -1.2, -1, trim);
  // the door: a frame, a leaf with a pane in it, hinges, a handle, a step, and a lamp over it
  const z = D, dx = 1.6, leaf = l.pick([0xd8d0bc, 0x5a7a88, 0xa8503a, 0x6a7a5a]); for (const [a, b, c, d] of [[dx - 0.56, dx - 0.48, B, 2.36], [dx + 0.48, dx + 0.56, B, 2.36], [dx - 0.48, dx + 0.48, 2.28, 2.36]] as const) cut(g, "paint", a, b, c, d, z, z + 0.07, trim, "z- y-");
  cut(g, "shipPaint", dx - 0.48, dx + 0.48, B + 0.05, 2.28, z, z + 0.03, leaf, "z- y- y+ x+ x-"); cut(g, "plating", dx - 0.44, dx + 0.44, B + 0.09, B + 0.36, z + 0.03, z + 0.036, 0xb8b8b0, "z- y- x+ x-"); cut(g, "paint", dx - 0.26, dx + 0.26, 1.5, 2.06, z + 0.03, z + 0.05, dim(leaf, 0.75), "z-"); facing(g, "glass", [[dx - 0.21, 1.55, z + 0.052], [dx + 0.21, 1.55, z + 0.052], [dx + 0.21, 2.01, z + 0.052], [dx - 0.21, 2.01, z + 0.052]], [0, 0, 1], 0xffffff);
  for (const y of [0.42, 1.2, 1.98]) cut(g, "zinc", dx - 0.49, dx - 0.45, y, y + 0.13, z + 0.03, z + 0.055, 0x8a8c8c, "z-"); cut(g, "zinc", dx + 0.33, dx + 0.42, 1.08, 1.26, z + 0.03, z + 0.045, 0x9a9c9c, "z-"); rod(g, "zinc", [dx + 0.39, 1.19, z + 0.085], [dx + 0.25, 1.19, z + 0.085], 0.014, 0xc8c8c4, 5); rod(g, "zinc", [dx + 0.38, 1.19, z + 0.04], [dx + 0.38, 1.19, z + 0.09], 0.014, 0xc8c8c4, 4);
  cut(g, "tread", dx - 0.5, dx + 0.5, 0.08, 0.13, z + 0.06, z + 0.42, 0x9a9890, "z-"); for (const e of [-1, 1]) cut(g, "shipPaint", dx + e * 0.44 - 0.025, dx + e * 0.44 + 0.025, -0.3, 0.08, z + 0.08, z + 0.4, 0x45423e, "y+ y-");
  cut(g, "tyre", dx - 0.11, dx + 0.11, 2.45, 2.56, z, z + 0.1, 0x2a2a2a, "z-"); facing(g, "limewash", [[dx - 0.09, 2.44, z + 0.02], [dx + 0.09, 2.44, z + 0.02], [dx + 0.09, 2.44, z + 0.12], [dx - 0.09, 2.44, z + 0.12]], [0, -1, 0], 0xfff0d0); cut(g, "paint", dx - 0.13, dx + 0.13, 2.4, 2.45, z + 0.02, z + 0.13, 0xe8e4d0, "z-");
  const name = l.pick(DOORS), wide = Math.min(1.3, name.length * 0.13 + 0.15), sx = 0.42; cut(g, "paint", sx - wide / 2, sx + wide / 2, 2.2, 2.44, z, z + 0.03, 0x2f4a5a, "z-"); write(g, name, [sx, 2.32, z + 0.034], [1, 0, 0], UP, 0.15, 0xf4ecd8, { middle: true }); if (l.one(2)) notice(g, l, [dx, 1.36, z + 0.05], 0, l.pick(ONDOOR), 0.44); if (l.one(2)) notice(g, l, [0.4, 1.55, z + 0.02], 0, l.pick(["HARD HATS", "MIND THE HOLE", "DAYS SINCE: 0", "LOST: 1 TRUCK", "FOUND: 1 BOOT"]), 0.62, 0xf0c838);
  // round the ends: a box that keeps it cool or a vent, a gutter's pipe, a gas bottle, a flue
  const e = l.one(2) ? 1 : -1, X = e * W, side = (y0: number, y1: number, z0: number, z1: number, o: number, t: number, s: SurfaceId = "paint") => cut(g, s, Math.min(X, X + e * o), Math.max(X, X + e * o), y0, y1, z0, z1, t, e > 0 ? "x-" : "x+");
  if (!l.one(3)) { side(1.62, 2.22, -0.5, 0.32, 0.34, 0xdcd8cc); along(g, "tyre", "x", [X + e * (e > 0 ? 0.342 : 0.342), 1.92, -0.12], e > 0 ? [[0.24, 0], [0, 0.002]] : [[0, -0.002], [0.24, 0]], 12, 0x232527); for (let i = 0; i < 5; i++) cut(g, "paint", X + e * 0.346 - 0.004, X + e * 0.346 + 0.004, 1.71 + i * 0.1, 1.725 + i * 0.1, -0.38, 0.14, 0xb8b4a8, "y+ y- z+ z-"); side(1.54, 1.62, -0.44, -0.38, 0.32, 0x55524c, "plating"); side(1.54, 1.62, 0.2, 0.26, 0.32, 0x55524c, "plating"); rod(g, "tyre", [X + e * 0.05, 1.62, 0.36], [X + e * 0.05, 0.2, 0.4], 0.018, 0x2a2a2a, 4); }
  else { side(1.9, 2.3, -0.32, 0.32, 0.035, 0x8a8c88, "zinc"); for (let i = 0; i < 4; i++) side(1.94 + i * 0.085, 1.985 + i * 0.085, -0.28, 0.28, 0.06, 0x6a6c6a, "zinc"); }
  for (let i = 0, n = Math.floor(l(0, 3)); i < n; i++) { const p: V3 = [-e * (W + 0.26), 0, -0.3 + i * 0.42]; along(g, "shipPaint", "y", [p[0], -0.1, p[2]], [[0.17, 0], [0.17, 1.05], [0.12, 1.16], [0.05, 1.2], [0.05, 1.28], [0, 1.28]], 9, i ? 0xb8402c : 0x3f6a8a); }
  rod(g, "zinc", [2.92, 2.74, -1.33], [2.92, 0.12, -1.31], 0.035, 0xb8bab4, 6); cut(g, "paint", -3.12, 3.12, 2.68, 2.77, -1.45, -1.35, 0x9a9c98, "z+"); if (l.one(3)) { along(g, "zinc", "y", [-2.4, 2.87, -0.5], [[0.07, 0], [0.07, 0.62]], 7, 0x8a8478); along(g, "zinc", "y", [-2.4, 3.5, -0.5], [[0.14, 0], [0, 0.1]], 7, 0x8a8478); }
}

// ---------------------------------------------------------------- the ground

/** The stones of `stones`, drawn as broken lumps with a flat side or two instead of bevelled boxes: 15 or 25 triangles where a box has 44. */
export function scree(k: Kit, make: (k: Kit) => void) {
  const put: { s: SurfaceId; p: V3; r: V3; yaw: number; tint: number }[] = [], box = k.box;
  k.box = function (this: Kit, s, x, y, z, w, h, d, o = {}) { put.push({ s, p: [x, y, z], r: [w, h, d], yaw: o.yaw ?? 0, tint: o.tint ?? 0xffffff }); box.call(this, s, x, y, z, w, h, d, o); };
  redrawn(k, () => { try { make(k); } finally { k.box = box; } }, (g) => { for (const { s, p, r: [w, h, d], yaw, tint } of put) {
    const l = luck([p[0], 0, p[2]], 91), wash: V3 | 0 = h > 0.12 && l.one(70) ? l.pick<V3>([[1, 0.12, 0.08], [0.2, 0.4, 1.1], [1.2, 0.9, 0.15]]) : 0, f = l(0.82, 1.12), c = rgb(tint), t: V3 = wash || [f, f, f], big = h > 0.16;
    lump(g, s, [p[0], p[1] + h * 0.42, p[2]], [w * 0.56, h * 0.58, d * 0.56], (_, j) => { const v = j ? 1 : 0.72; return [c[0] * t[0] * v, c[1] * t[1] * v, c[2] * t[2] * v]; }, { seg: big ? 7 : 5, rows: 2, yaw, pitch: l(-0.25, 0.25), roll: l(-0.25, 0.25), dent: uneven(l, 0.2) });
  } });
}
