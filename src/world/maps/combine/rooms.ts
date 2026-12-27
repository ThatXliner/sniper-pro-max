/** What stands in the barns, the shed and the farmhouse, put there by hand. Big pieces stop feet and bullets with one plain box each, and the rest is only drawn. */
import type { Kit } from "../../kit";
import type { SurfaceId } from "../../surfaces";
import { flat, unseen } from "../../shapes";
import { bag, bar, tube } from "./bits";
import { around, type Rect, type V2, type V3 } from "../../parts/forms";
import { blend, lathe, luck, lump, pare, seen, sizes, squeeze, type Luck } from "../../parts/hand";
import { item, pendant, tubeLight } from "../../parts/inside";
import { placed, rgb } from "../../parts/mesh";
import { bottle, cat, crock, football, hen, mug, posy, write } from "../../parts/odds";
import { nest } from "../../parts/used";
import { cart, engine, plough, tyres } from "./machines";

const PINE = 0xc8a47c, OAK = 0x9a7450, OLD = 0x7a6450, IRON = 0x33393d, SACK = [0xd8c4a0, 0xc8b08c, 0xe0d0b0];
const hard = (k: Kit, s: SurfaceId, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => unseen(k, () => k.slab(s, x0, x1, y0, y1, z0, z1, { bevel: 0 }));
const bit = (g: Kit, s: SurfaceId, tint: number, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => g.slab(s, x0, x1, y0, y1, z0, z1, { bevel: 0, tint });
/** A flat piece facing up, or down. */
const sheet = (g: Kit, s: SurfaceId, tint: number, [x0, x1, z0, z1]: Rect, y: number, down = false) => flat(g, s, down ? [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]] : [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], tint);

/** Builds a house, then drops what lies flat against its walls and can't be seen: the backs of boards, frames and shutters. In a barn the rails of its curtains go as well. `rods` are the heights they hang at. */
export function trimmed<T>(k: Kit, b: { x0: number; x1: number; z0: number; z1: number }, thick: number, open: readonly (readonly [side: "x-" | "x+" | "z-" | "z+", at: number])[], rods: readonly number[], make: () => T): T {
  const was = sizes(k), out = make(), WALLS = [["x-", 0, b.x0, 1], ["x+", 0, b.x1, -1], ["z-", 2, b.z0, 1], ["z+", 2, b.z1, -1]] as const;
  for (const s of ["wood", "enamel", "blocks", "limewash", "cloth", "zinc"] as const) {
    const c = k.batches.get(s); if (!c) continue; const [v0, i0] = was.get(s) ?? [0, 0], { pos, nor, idx } = c, m = idx.length, wood = s === "wood"; if (m === i0) continue; let w = i0;
    // the sides of boards that lie edge to edge, a finger's width apart: what each is called, and what the one it would touch is called
    const mine = new Float64Array(wood ? (m - i0) / 3 : 0), other = new Float64Array(mine.length), SIZE = 65535, table = new Float64Array(wood ? SIZE + 1 : 0), slot = (e: number) => { let h = (e % 1048573) * 40503 & SIZE; while (table[h] && table[h] !== e) h = (h + 1) & SIZE; return h; };
    for (let t = 0, i = i0; t < mine.length; t++, i += 3) {
      const p = idx[i]! * 3, nx = nor[p]!, nz = nor[p + 2]!, ax = nx > 0.985 || nx < -0.985 ? 0 : nz > 0.985 || nz < -0.985 ? 2 : -1; if (ax < 0) continue;
      const q = idx[i + 1]! * 3, r = idx[i + 2]! * 3, o = 2 - ax, A = pos[p + o]!, B = pos[q + o]!, C = pos[r + o]!, deep = Math.min(A, B, C); if (Math.max(A, B, C) - deep > 0.05) continue;
      const g = (ax ? nz : nx) > 0 ? 1 : 0, at = pos[p + ax]! + 160, rest = 1 + (Math.round(Math.min(pos[p + 1]!, pos[q + 1]!, pos[r + 1]!) * 25) & 1023) * 1024 + (Math.round(deep * 12) & 1023);
      const e = mine[t] = ((ax + g) * 65536 + Math.round(at * 200)) * 1048576 + rest; other[t] = ((ax + 1 - g) * 65536 + Math.round((at + (g ? 0.01 : -0.01)) * 200)) * 1048576 + rest; table[slot(e)] = e;
    }
    for (let i = i0, t = 0; i < m; i += 3, t++) {
      const p = idx[i]! * 3, q = idx[i + 1]! * 3, r = idx[i + 2]! * 3; let gone = wood && other[t]! > 0 && table[slot(other[t]!)] !== 0;
      if (!gone) for (let n = 0; n < 4; n++) {
        const [side, ax, at, inn] = WALLS[n]!, deep = (pos[p + ax]! - at) * inn; if (deep < -0.06 || deep > thick + 0.12) continue; const u = pos[p + 2 - ax]!;
        if (deep < 0.05) { if (nor[p + ax]! * inn > 0.96 && !open.some(([d, o]) => d === side && Math.abs(u - o) < 2.4)) gone = true; }
        else if (wood && deep > thick + 0.03) for (const y of rods) if (Math.abs(pos[p + 1]! - y) < 0.07 && Math.abs(pos[q + 1]! - y) < 0.07 && Math.abs(pos[r + 1]! - y) < 0.07 && Math.min((pos[q + ax]! - at) * inn, (pos[r + ax]! - at) * inn) > thick + 0.02) gone = true;
        if (gone) break;
      }
      if (!gone) { if (w !== i) { idx[w] = idx[i]!; idx[w + 1] = idx[i + 1]!; idx[w + 2] = idx[i + 2]!; } w += 3; }
    }
    if (w === m) continue; idx.length = w; squeeze(c, v0, i0);
  }
  return out;
}
/** A clean floor over the shell's own, which the yard's gravel shows through. */
export const screed = (g: Kit, room: Rect, y: number, tint: number) => sheet(g, "concrete", tint, room, y + 0.036);
/** Boards under a floor and over it, where the plain shell has plaster and concrete. `well` is the hole for the stair. */
export const boards = (g: Kit, room: Rect, well: Rect, y: number) => { for (const r of around(room, [well])) { sheet(g, "wood", 0xb89878, r, y - 0.246, true); sheet(g, "wood", 0xd0b494, r, y + 0.008); } };

// ---------------------------------------------------------------- things on a farm

/** Square bales in columns, `high[i][j]` of them at each place along x and z. Only the sides that show are drawn, each with its twine. */
function hay(k: Kit, x0: number, y: number, z0: number, high: readonly (readonly number[])[]) {
  const [w, h, d] = [1.25, 0.52, 0.8], at = (i: number, j: number) => high[i]?.[j] ?? 0;
  high.forEach((row, i) => row.forEach((n, j) => { if (n) hard(k, "thatch", x0 + i * w, x0 + (i + 1) * w, y, y + n * h, z0 + j * d, z0 + (j + 1) * d); }));
  seen(k, (g) => high.forEach((row, i) => row.forEach((n, j) => { for (let q = 0; q < n; q++) {
    if (!q) g.box("thatch", x0 + (i + 0.5) * w, y, z0 + (j + 0.5) * d, w - 0.06, n * h - 0.06, d - 0.06, { bevel: 0, tint: 0x6a5434 }); const c: V3 = [x0 + (i + 0.5) * w, y + q * h, z0 + (j + 0.5) * d], l = luck(c, 2), side = [at(i + 1, j) <= q, at(i - 1, j) <= q, at(i, j + 1) <= q, at(i, j - 1) <= q], top = q === n - 1; if (!top && !side.some(Boolean)) continue;
    pare(g, () => g.box("thatch", c[0], c[1], c[2], w, h, d, { bevel: 0.03, tint: l.pick([0xffffff, 0xf0e4c8, 0xfff0d0, 0xe4d8b8]) }), (nx, ny, nz) => ny < -0.9 || (ny > 0.9 && !top) || (nx > 0.9 && !side[0]) || (nx < -0.9 && !side[1]) || (nz > 0.9 && !side[2]) || (nz < -0.9 && !side[3]));
    for (const e of [-0.3, 0.3]) { const X = c[0] + e, T = 0x9a5030; if (top) sheet(g, "cloth", T, [X - 0.01, X + 0.01, c[2] - d / 2, c[2] + d / 2], c[1] + h + 0.008); for (const s of [1, -1]) if (side[s > 0 ? 2 : 3]) { const Z = c[2] + s * (d / 2 + 0.006); flat(g, "cloth", [[X - s * 0.01, c[1], Z], [X + s * 0.01, c[1], Z], [X + s * 0.01, c[1] + h, Z], [X - s * 0.01, c[1] + h, Z]], T); } }
  } })));
}
/** A ragged flat shape in triangles from its middle, which keeps every one of them facing up. */
const patch = (g: Kit, s: SurfaceId, c: V3, P: V3[], tint: number) => P.forEach((p, i) => flat(g, s, [c, p, P[(i + 1) % P.length]!], tint));
/** Straw trodden about on a floor: a ragged patch and some stalks. */
function litter(g: Kit, x: number, y: number, z: number, rx: number, rz: number) { const l = luck([x, y, z], 5), n = 11, P = Array.from({ length: n }, (_, i): V3 => { const a = (-i / n) * 6.2832, q = l(0.72, 1.12); return [x + Math.cos(a) * rx * q, y + 0.046, z + Math.sin(a) * rz * q]; }); patch(g, "thatch", [x, y + 0.046, z], P, 0xe8d8b0); for (let i = 0; i < 9; i++) { const a = l(0, 6.28), X = x + Math.cos(a) * rx * l(0.5, 1.4), Z = z + Math.sin(a) * rz * l(0.5, 1.4), b = l(0, 6.28); flat(g, "thatch", [[X, y + 0.052, Z], [X + Math.cos(b) * 0.3, y + 0.06, Z + Math.sin(b) * 0.3], [X + Math.cos(b) * 0.3 + Math.sin(b) * 0.02, y + 0.06, Z + Math.sin(b) * 0.3 - Math.cos(b) * 0.02]], 0xffffff); } }
/** Loose hay in a heap. */
const mound = (g: Kit, p: V3, r: V3) => { const l = luck(p, 6), s = l(0, 9); lump(g, "thatch", p, r, (u, j) => { const f = 0.62 + j * 0.13 + 0.12 * Math.sin(u * 25 + s); return [f, f * 0.95, f * 0.8]; }, { seg: 13, rows: 4, dent: (u, j) => 1 + 0.16 * Math.sin(u * 18.85 + s + j) }); };
/** A pumpkin, ribbed, on whatever side it was put down on. */
function pumpkin(g: Kit, p: V3, r: number, l: Luck) { const c = rgb(l.pick([0xe07820, 0xd86018, 0xe89030, 0x7a8a50])), y = p[1] + r * 0.36; lump(g, "paint", [p[0], y, p[2]], [r, r * 0.74, r], (u, j) => { const f = (Math.round(u * 12) % 2 ? 1 : 0.68) * (0.78 + j * 0.12); return [c[0] * f, c[1] * f, c[2] * f]; }, { seg: 12, rows: 2, yaw: l(0, 6), dent: (u) => (Math.round(u * 12) % 2 ? 1.04 : 0.93) }); bar(g, "bark", [p[0], y + r * 0.66, p[2]], [p[0] + r * 0.12, y + r * 1.02, p[2] + r * 0.1], r * 0.16, r * 0.16, 0xa0a070); }
/** Full sacks in a pile against a wall, along x. */
function sacks(k: Kit, x: number, y: number, z: number, n: number) { hard(k, "cloth", x, x + n * 0.72, y, y + 0.62, z - 0.34, z + 0.34); seen(k, (g) => { const l = luck([x, y, z], 1); for (let r = 0; r < 3; r++) for (let i = 0; i < n - (r % 2); i++) bag(g, x + 0.36 + (i + (r % 2) * 0.5) * 0.72, y + r * 0.2, z + l(-0.04, 0.04), 0.82, 0.29, 0.6, l(-0.1, 0.1), l.pick(SACK)); }); }
/** Sixteen sacks on a pallet, four to a layer. */
export function sackPile(g: Kit, p: V3, yaw: number) { placed(g, p, yaw, () => { const l = luck([0, 0, 0], 5); for (let r = 0; r < 4; r++) for (const e of [-1, 1]) for (const f of [-1, 1]) bag(g, e * 0.3 + l(-0.02, 0.02), 0.14 + r * 0.175, f * 0.245 + l(-0.015, 0.015), 0.68, 0.25, 0.54, l(-0.06, 0.06), l.pick(SACK)); }); }
/** Milk churns. */
const churn = (g: Kit, x: number, y: number, z: number, l: Luck) => { lathe(g, "plating", [x, y, z], [[0.19, 0], [0.2, 0.04], [0.19, 0.46], [0.11, 0.58], [0.11, 0.66], [0.145, 0.68], [0.13, 0.74], [0, 0.75]], { seg: 10, yaw: l(0, 6), tint: 0xc4ccd0 }); };
/** Long tools hung along a wall, `t` along it: a fork, a shovel, a rake and a scythe. The wall faces `n`. */
function tools(g: Kit, p: V3, t: V2, n: V2) {
  const P = (u: number, y: number, o = 0.06): V3 => [p[0] + t[0] * u + n[0] * o, p[1] + y, p[2] + t[1] * u + n[1] * o], stick = (a: V3, b: V3, w: number, tint: number, s: SurfaceId = "wood") => bar(g, s, a, b, w, w, tint); stick(P(-0.2, 1.72, 0.03), P(2.1, 1.72, 0.03), 0.07, OLD);
  for (const [i, u] of [0, 0.55, 1.1, 1.75].entries()) { stick(P(u, 0.45), P(u, 1.9), 0.03, PINE); if (i === 0) for (const e of [-0.09, -0.03, 0.03, 0.09]) stick(P(u + e, 0.12), P(u + e * 0.6, 0.46), 0.014, 0x8a9296, "plating"); if (i === 1) flat(g, "plating", [P(u - 0.12, 0.14), P(u + 0.12, 0.14), P(u + 0.12, 0.48), P(u - 0.12, 0.48)], 0xa8b0b2); if (i === 1) flat(g, "plating", [P(u + 0.12, 0.14, 0.05), P(u - 0.12, 0.14, 0.05), P(u - 0.12, 0.48, 0.05), P(u + 0.12, 0.48, 0.05)], 0xa8b0b2); if (i === 2) { stick(P(u - 0.26, 0.45), P(u + 0.26, 0.45), 0.04, PINE); for (let e = -2; e <= 2; e++) stick(P(u + e * 0.12, 0.44), P(u + e * 0.12, 0.34), 0.016, 0x8a9296, "plating"); } if (i === 3) for (let q = 0; q < 4; q++) stick(P(u - q * 0.16, 0.46 - q * q * 0.02), P(u - (q + 1) * 0.16, 0.46 - (q + 1) * (q + 1) * 0.02), 0.03, 0xa8b0b2, "plating"); }
}
/** Slatted shelves for keeping things through the winter, along x with the back at `z`, open toward `s`. */
function store(k: Kit, x: number, y: number, z: number, w: number, s: 1 | -1, what: "pumpkins" | "apples") {
  const D = 0.62, z0 = Math.min(z, z + s * D), z1 = z0 + D; hard(k, "wood", x, x + w, y, y + 1.5, z0, z1);
  seen(k, (g) => { const l = luck([x, y, z], 9); for (const X of [x + 0.04, x + w - 0.04]) for (const Z of [z0 + 0.04, z1 - 0.04]) bit(g, "wood", OLD, X - 0.035, X + 0.035, y, y + 1.55, Z - 0.035, Z + 0.035); for (let r = 0; r < 3; r++) { const Y = y + 0.22 + r * 0.52; for (let i = 0; i < 4; i++) bit(g, "wood", i % 2 ? PINE : blend(PINE, OLD, 0.4), x, x + w, Y, Y + 0.025, z0 + 0.03 + i * 0.148, z0 + 0.15 + i * 0.148); if (what === "pumpkins") for (let u = x + 0.26; u < x + w - 0.2; u += l(0.44, 0.6)) { if (!l.one(7)) pumpkin(g, [u, Y + 0.025, z0 + D / 2], l(0.15, 0.21), l); } else for (let u = x + 0.1; u < x + w - 0.08; u += 0.16) for (const e of [0.2, 0.42]) if (!l.one(8)) { const c = rgb(l.pick([0xc8302c, 0xd8a030, 0x9ab040])); lathe(g, "paint", [u, Y + 0.025, z0 + e], [[0.062, 0.03], [0.045, 0.085], [0, 0.092]], { seg: 5, yaw: u * 40, tint: () => c }); } } });
}
/** Boards across to keep animals apart: posts, four rails, a gate folded back on it. Along x. */
function partition(k: Kit, x0: number, x1: number, y: number, z: number) { hard(k, "wood", x0, x1, y, y + 1.3, z - 0.06, z + 0.06); seen(k, (g) => { for (const x of [x0 + 0.07, (x0 + x1) / 2, x1 - 0.07]) bit(g, "wood", OLD, x - 0.07, x + 0.07, y, y + (x > x1 - 0.1 ? 1.5 : 1.3), z - 0.07, z + 0.07); for (let i = 0; i < 4; i++) bit(g, "wood", i % 2 ? PINE : OAK, x0, x1, y + 0.12 + i * 0.3, y + 0.36 + i * 0.3, z - 0.025, z + 0.025); }); }
const lamps = (k: Kit, y: number, list: readonly V2[], power: number, tint: number, drop = 0.4) => { for (const [x, z] of list) pendant(k, x, y, z, drop, power, tint); };
/** Drawn barrel on its side in a cradle, end toward `s`. */
const cask = (g: Kit, [x, y, z]: V3, r: number, long: number) => { lathe(g, "wood", [x, y + r + 0.12, z - long / 2], [[0, 0.03], [r * 0.8, 0.03], [r * 0.82, 0], [r, long * 0.36], [r, long * 0.64], [r * 0.82, long], [r * 0.8, long - 0.03], [0, long - 0.03]], { seg: 14, pitch: Math.PI / 2, tint: OAK }); for (const t of [0.12, 0.32, 0.68, 0.88]) lathe(g, "plating", [x, y + r + 0.12, z - long / 2 + long * t - 0.02], [[r * (t < 0.2 || t > 0.8 ? 0.9 : 1) + 0.008, 0], [r * (t < 0.2 || t > 0.8 ? 0.9 : 1) + 0.008, 0.05]], { seg: 14, pitch: Math.PI / 2, tint: IRON }); for (const e of [-0.3, 0.3]) bit(g, "wood", OLD, x - r * 0.8, x + r * 0.8, y, y + 0.16, z + e * long - 0.05, z + e * long + 0.05); };

// ---------------------------------------------------------------- the big barn

export const BARN_WELL: Rect = [39.5, 41.78, 100.4, 106.7];
/** Stalls down the west side, a cart waiting to be unloaded, an engine nobody has time for. Straight through the middle stays clear. */
export function barnFloor(k: Kit, y: number, red: boolean, top: number) {
  partition(k, 24.3, 27.5, y, 95.9); partition(k, 24.3, 27.5, y, 98.6); hard(k, "wood", 24.3, 24.85, y, y + 0.8, 93.8, 95.4); hard(k, "wood", 24.3, 24.85, y, y + 0.8, 96.4, 98.1);
  hard(k, "wood", 26.7, 28.7, y, y + 1.3, 103.7, 107.3); hard(k, "plating", 36.95, 37.85, y, y + 1.2, 96, 97.3); hard(k, "tyre", 40.4, 41.6, y, y + 1.08, 93.6, 94.8); item(k, "bench", 37.9, y, 93.36, 0); sacks(k, 35.6, y, 108.3, 3); hard(k, "plating", 38.4, 39.2, y, y + 0.75, 99.2, 100.4);
  lamps(k, top, [[28, 97], [38, 97], [28, 105], [37, 105]], 26, IRON);
  seen(k, (g) => {
    const l = luck([30, y, 100], 1); for (const [z0, z1, n] of [[93.8, 95.4, "DAISY"], [96.4, 98.1, "ROSIE"]] as const) { bit(g, "wood", OAK, 24.3, 24.34, y + 0.42, y + 0.8, z0, z1); for (const z of [z0, z1]) bit(g, "wood", OLD, 24.3, 24.85, y, y + 0.82, z - 0.04, z + 0.04); bar(g, "wood", [24.82, y + 0.6, z0], [24.82, y + 0.6, z1], 0.05, 0.3, PINE); mound(g, [24.56, y + 0.62, (z0 + z1) / 2], [0.27, 0.32, 0.72]); litter(g, 25.9, y, (z0 + z1) / 2, 1.3, 0.9); bit(g, "paint", 0xe8dcc0, 24.3, 24.33, y + 2.44, y + 2.7, (z0 + z1) / 2 - 0.48, (z0 + z1) / 2 + 0.48); write(g, n, [24.336, y + 2.57, (z0 + z1) / 2], [0, 0, -1], [0, 1, 0], 0.15, 0x3a2a20, { middle: true }); }
    hen(g, [26.2, y, 97.5], l(0, 6), l); hen(g, [29.3, y, 99.8], l(0, 6), l); hen(g, [30.1, y, 102.6], l(0, 6), l); cat(g, [37.4, y + 0.63, 108.25], l(0, 6), l);
    cart(g, [27.7, y, 105.5], 0, red ? 0x5a8a80 : 0xb8503c, (h) => { for (let i = 0; i < 11; i++) pumpkin(g, [-0.56 + (i % 3) * 0.55 + (Math.floor(i / 3) % 2) * 0.1, h, -1.3 + Math.floor(i / 3) * 0.72], l(0.2, 0.28), l); });
    engine(g, [37.4, y, 96.65], 0, red ? 0x3f7a40 : 0xb8382c); tyres(g, [41, y, 94.2], 3, 0.58); for (const [x, z] of [[38.6, 99.45], [39, 99.8], [38.62, 100.15]] as const) churn(g, x, y, z, l);
    tools(g, [28.4, y, 93.3], [1, 0], [0, 1]); litter(g, 33.4, y, 98, 1.6, 0.9); litter(g, 32.6, y, 104.4, 1.2, 1.4); nest(g, l, [29.1, y + 3.36, 99.86], 0.9);
    for (let i = 0; i < 3; i++) lathe(g, "cloth", [41.62, y + 1.7, 96.4 + i * 0.7], [[0.13, 0], [0.2, 0.03], [0.2, 0.07], [0.13, 0.1]], { seg: 10, roll: Math.PI / 2, tint: [0xc8a868, 0x8a6a48, 0x4a5a6a][i]! });
  });
}
/** The hay, stacked in steps, and what gets kept up here because it's dry. */
export function barnLoft(k: Kit, y: number, top: number) {
  hay(k, 24.36, y, 93.5, [[4, 4, 4, 3, 3, 2], [4, 4, 3, 3, 2, 1], [3, 3, 2, 2, 1, 0], [2, 1, 1, 0, 0, 0]]); hay(k, 35.6, y, 106.2, [[1, 2, 3], [2, 3, 3], [1, 2, 3]]); hay(k, 37.6, y, 93.5, [[3, 2], [3, 3], [3, 3]]); sacks(k, 28.2, y, 108.3, 3);
  lamps(k, top, [[28.6, 97.2], [37.4, 97.2], [28.6, 104.8], [37.4, 104.8]], 26, IRON, 0.5);
  seen(k, (g) => { const l = luck([30, y, 100], 2); mound(g, [25.7, y, 107.3], [1.15, 0.8, 1.1]); bar(g, "wood", [26.1, y + 0.4, 107], [27.1, y + 1.7, 106.7], 0.035, 0.035, PINE); litter(g, 30.6, y + 0.008, 97.6, 1.6, 1.1); litter(g, 34.6, y + 0.008, 103.6, 1.3, 1.2); hen(g, [30.7, y + 0.01, 94.2], 1, l);
    // the hoist by the front doors: beam, pulley, rope and a hook with nothing on it
    bar(g, "wood", [33, y + 3.72, 93.4], [33, y + 3.72, 97.4], 0.16, 0.2, OLD); lathe(g, "plating", [32.95, y + 3.36, 94.6], [[0.14, 0], [0.11, 0.03], [0.11, 0.07], [0.14, 0.1], [0, 0.1]], { seg: 10, roll: -Math.PI / 2, tint: IRON }); bar(g, "cloth", [32.9, y + 2.5, 94.6], [32.9, y + 3.36, 94.6], 0.03, 0.03, 0xc8a868); tube(g, "plating", [32.9, y + 2.3, 94.6], [32.9, y + 2.52, 94.6], 0.035, IRON, 6); });
}

// ---------------------------------------------------------------- the machine shed

export function shedFloor(k: Kit, y: number, red: boolean, top: number) {
  hard(k, "shipPaint", 66.3, 67.8, y, y + 1.0, 110.2, 113.2); hard(k, "wood", 56.4, 58.4, y, y + 1.3, 109.2, 112.8); hard(k, "plating", 76.1, 77.1, y, y + 1.2, 110.2, 111.6); hard(k, "tyre", 56.5, 59.2, y, y + 1.4, 119.3, 120.7); hard(k, "shipPaint", 74.6, 76.4, y, y + 1.5, 119.6, 120.7);
  item(k, "bench", 61.6, y, 120.74, Math.PI); item(k, "bench", 71.4, y, 120.74, Math.PI); item(k, "shelves", 63.9, y, 120.74, Math.PI); for (const [i, [x, z]] of ([[77.2, 118.2], [77.2, 117.5], [76.5, 118.1]] as V2[]).entries()) k.prop("barrel_03", x, y, z, i);
  for (const x of [59.8, 67, 74.2]) for (const z of [111.3, 117.7]) tubeLight(k, x, top, z, 2.4, "x", undefined, 26);
  seen(k, (g) => {
    const l = luck([67, y, 114], 1); plough(g, [67.05, y, 111.7], 0, red ? 0x2f6a94 : 0xc8402c); cart(g, [57.4, y, 110.9], 0, red ? 0xc88a34 : 0x5a7a9a, (h) => { for (let i = 0; i < 6; i++) bag(g, -0.42 + (i % 2) * 0.84, h + (i > 3 ? 0.2 : 0), -1.2 + Math.floor(i / 2) * 0.62 - (i > 3 ? 0.9 : 0), 0.78, 0.24, 0.5, l(-0.1, 0.1), l.pick(SACK)); }); engine(g, [76.5, y, 110.9], 0, 0xc8a040);
    tyres(g, [57.15, y, 120], 4, 0.6); tyres(g, [58.55, y, 120.02], 2, 0.6); lathe(g, "tyre", [59.75, y + 0.58, 120.3], [[0.33, 0], [0.54, 0], [0.6, 0.09], [0.6, 0.25], [0.54, 0.34], [0.33, 0.34]], { seg: 14, pitch: -Math.PI / 2 + 0.2, tint: 0x565450 });
    // fuel for the tractors, in a tank on a stand with a hose
    lathe(g, "shipPaint", [74.6, y + 1.0, 120.15], [[0, 0], [0.4, 0.05], [0.46, 0.14], [0.46, 1.66], [0.4, 1.75], [0, 1.8]], { seg: 14, roll: -Math.PI / 2, tint: red ? 0x4f7f5a : 0xb86a34 }); for (const x of [74.95, 76.05]) bit(g, "shipPaint", IRON, x - 0.05, x + 0.05, y, y + 0.6, 119.8, 120.5); write(g, "DIESEL", [75.5, y + 1.04, 119.686], [-1, 0, 0], [0, 1, 0], 0.2, 0xf0e8d0, { middle: true }); tube(g, "tyre", [74.8, y + 0.62, 119.76], [74.7, y + 0.1, 119.6], 0.02, 0x202426, 5);
    // oil on the floor, and yellow lines for parking between
    for (const [x, z, r] of [[62.4, 112.6, 0.5], [71.6, 113.4, 0.7], [72.6, 111.2, 0.3]] as const) { const P = Array.from({ length: 11 }, (_, i): V3 => { const a = (-i / 11) * 6.2832, q = r * l(0.8, 1.12); return [x + Math.cos(a) * q, y + 0.046, z + Math.sin(a) * q * 0.8]; }); patch(g, "tyre", [x, y + 0.046, z], P, 0x5a544e); } for (const x of [59.6, 64.5, 69.5, 74.5]) sheet(g, "paint", 0xd8b040, [x - 0.05, x + 0.05, 109, 114], y + 0.047);
    tools(g, [77.76, y, 113.4], [0, 1], [-1, 0]); football(g, [64.3, y, 118.6], l);
  });
}

// ---------------------------------------------------------------- the stone barn

export const OLD_WELL: Rect = [79.4, 81.6, 6.7, 11.9];
export function oldFloor(k: Kit, y: number, top: number) {
  hard(k, "wood", 68.3, 70.3, y, y + 1.3, 9.9, 13.5); hard(k, "wood", 66.5, 68, y, y + 1.1, 3.5, 4.7); hard(k, "wood", 77, 78.4, y, y + 1.9, 11.9, 13.3); hard(k, "wood", 77.4, 81.5, y, y + 0.6, 3.5, 5.3); sacks(k, 68.6, y, 3.86, 2);
  lamps(k, top, [[70.2, 9], [77.6, 9]], 30, IRON, 0.3);
  seen(k, (g) => {
    const l = luck([74, y, 9], 1); cart(g, [69.3, y, 11.7], 0, 0x8a7a5a, (h) => { mound(g, [0, h + 0.1, -0.2], [0.86, 0.62, 1.5]); }); for (const x of [66.9, 67.6]) cask(g, [x, y, 4.1], 0.33, 0.95);
    // the apple press: a slatted tub, a screw in a frame, a trough and a pail
    lathe(g, "wood", [77.7, y + 0.5, 12.6], [[0.46, 0], [0.48, 0.3], [0.46, 0.62], [0.4, 0.62], [0.4, 0.5], [0, 0.5]], { seg: 16, tint: (u) => (Math.round(u * 16) % 2 ? [0.42, 0.27, 0.15] : [0.27, 0.17, 0.1]) }); for (const h of [0.6, 0.98]) lathe(g, "plating", [77.7, y + h, 12.6], [[0.49, 0], [0.49, 0.05]], { seg: 16, tint: IRON }); for (const e of [-1, 1]) { bit(g, "wood", OLD, 77.7 + e * 0.62 - 0.07, 77.7 + e * 0.62 + 0.07, y, y + 1.9, 12.52, 12.68); bit(g, "wood", OLD, 77.7 + e * 0.62 - 0.08, 77.7 + e * 0.62 + 0.08, y, y + 0.1, 12, 13.2); } bit(g, "wood", OAK, 77.02, 78.38, y + 1.66, y + 1.88, 12.48, 12.72); bit(g, "wood", OAK, 77.1, 78.3, y + 0.34, y + 0.5, 12.1, 13.1); tube(g, "plating", [77.7, y + 1.1, 12.6], [77.7, y + 2.1, 12.6], 0.045, 0x8a9092, 7); bar(g, "plating", [77.25, y + 2.06, 12.45], [78.15, y + 2.06, 12.75], 0.04, 0.04, IRON); lathe(g, "plating", [77.7, y, 11.72], [[0.12, 0], [0.16, 0.28], [0.145, 0.28], [0, 0.2]], { seg: 9, tint: 0xb0b8ba });
    // potatoes behind boards
    bit(g, "wood", PINE, 77.4, 81.55, y, y + 0.3, 5.24, 5.3); bit(g, "wood", OAK, 77.4, 81.55, y + 0.31, y + 0.6, 5.24, 5.3); bit(g, "wood", OAK, 77.4, 77.46, y, y + 0.6, 3.45, 5.3); lump(g, "rubble", [79.5, y + 0.2, 4.3], [1.95, 0.55, 0.92], 0xd8b080, { seg: 14, rows: 3, dent: (u, j) => 1 + 0.06 * Math.sin(u * 40 + j * 3) }); for (let i = 0; i < 16; i++) lump(g, "clay", [77.9 + l(0, 3.1), y + 0.56 + l(0, 0.05), 4.9 + l(-0.2, 0.2)], [0.07, 0.05, 0.05], 0xb88a58, { seg: 5, rows: 2, yaw: l(0, 6) });
    tools(g, [81.56, y, 13.0], [0, 0.62], [-1, 0]); litter(g, 73.4, y, 6, 1.1, 1.4); litter(g, 74.8, y, 12.4, 1, 1.2); hen(g, [75.8, y, 7.4], 2, l); hen(g, [71.6, y, 8.4], 4, l); nest(g, l, [72.6, y + 2.88, 14.4], 0.9);
  });
}
export function oldLoft(k: Kit, y: number, top: number) {
  store(k, 70.6, y, 14.56, 2.6, -1, "pumpkins"); store(k, 74, y, 14.56, 2.6, -1, "apples"); hay(k, 72.4, y, 3.44, [[2, 1], [3, 2], [3, 1]]); hard(k, "wood", 66.5, 67.5, y, y + 0.36, 11.9, 14.1); lamps(k, top, [[70.2, 9], [76.8, 9]], 30, IRON, 0.3);
  seen(k, (g) => { const l = luck([74, y, 9], 2), Y = y + 0.008;
    // somebody sleeps here at harvest time
    bit(g, "wood", OLD, 66.5, 67.5, Y, Y + 0.18, 11.9, 14.1); g.box("cloth", 67, Y + 0.16, 13, 0.92, 0.18, 2.1, { bevel: 0.05, tint: 0xe0d4b8 }); g.box("cloth", 67.01, Y + 0.24, 12.65, 0.98, 0.13, 1.36, { bevel: 0.05, tint: 0x7a4a40 }); g.box("cloth", 67, Y + 0.33, 13.82, 0.6, 0.11, 0.34, { bevel: 0.04, tint: 0xf0ead8 }); bottle(g, [67.8, Y, 13.4], l); mug(g, [67.86, Y, 13.0], l); crock(g, "jug", [68.0, Y, 13.8], 0.09, 0.22, l);
    // onions on strings from the tie beam
    for (let i = 0; i < 5; i++) { const x = 71.2 + i * 1.3, z = 12.9; bar(g, "cloth", [x, y + 1.95, z], [x, y + 2.95, z], 0.012, 0.012, 0xc8a868); for (let j = 0; j < 7; j++) lathe(g, "paint", [x + Math.cos(j * 2.4) * 0.05, y + 1.95 + j * 0.1, z + Math.sin(j * 2.4) * 0.05], [[0.02, 0], [0.05, 0.035], [0, 0.1]], { seg: 5, yaw: j, tint: j % 3 ? 0xc87a34 : 0xe0b070 }); } bar(g, "wood", [70.6, y + 2.98, 12.9], [77, y + 2.98, 12.9], 0.07, 0.09, OLD); litter(g, 71, Y, 6.4, 1, 0.8); });
}

// ---------------------------------------------------------------- the farmhouse

export function houseDown(k: Kit, y: number, red: boolean, top: number) {
  const cup = red ? 0x8fae9c : 0xd8c088, S: SurfaceId = "wood";
  hard(k, S, -55.5, -51.6, y, y + 0.92, 106.45, 107.06); hard(k, "blocks", -55.55, -55, y, y + 1.3, 109.5, 111.5); hard(k, S, -55.55, -55.05, y, y + 2, 112.6, 114.2); hard(k, S, -53.6, -51.4, y + 0.7, y + 0.78, 109.05, 109.95); hard(k, S, -53.3, -51.7, y, y + 0.7, 109.35, 109.65); hard(k, S, -41.3, -40.85, y, y + 2, 114.15, 114.55);
  item(k, "sofa", -43.1, y, 106.46, 0); item(k, "bookcase", -45.9, y, 106.46, 0); lamps(k, top, [[-52, 109.6], [-43.4, 109.2]], 30, red ? 0x9c3f34 : 0x4a7a70);
  seen(k, (g) => {
    const l = luck([-48, y, 110], 1), Z = 107.06;
    // cupboards along the front, a stone sink under the window, a rack of plates over them
    bit(g, S, blend(cup, 0, 0.3), -55.5, -51.6, y, y + 0.1, 106.45, Z - 0.06); bit(g, S, cup, -55.5, -51.6, y + 0.1, y + 0.86, 106.45, Z - 0.02); bit(g, S, OAK, -55.52, -51.56, y + 0.86, y + 0.92, 106.45, Z + 0.03); for (let i = 0; i < 6; i++) { const x = -55.42 + i * 0.64; if (i === 3) continue; bit(g, S, blend(cup, 0xffffff, 0.25), x, x + 0.56, y + 0.16, y + 0.8, Z - 0.02, Z); bit(g, S, blend(cup, 0, 0.12), x + 0.09, x + 0.47, y + 0.25, y + 0.71, Z, Z + 0.004); bit(g, "plating", 0x8a7a50, x + (i % 2 ? 0.05 : 0.47), x + (i % 2 ? 0.09 : 0.51), y + 0.5, y + 0.6, Z, Z + 0.035); }
    bit(g, "limewash", 0xf4f0e8, -53.52, -52.9, y + 0.62, y + 0.925, 106.52, Z + 0.05); sheet(g, "tyre", 0x8a9296, [-53.46, -52.96, 106.58, Z - 0.01], y + 0.928); tube(g, "plating", [-53.21, y + 0.92, 106.5], [-53.21, y + 1.16, 106.5], 0.018, 0xb0a070, 6); tube(g, "plating", [-53.21, y + 1.15, 106.49], [-53.21, y + 1.12, 106.72], 0.016, 0xb0a070, 6); crock(g, "jug", [-54.3, y + 0.92, 106.72], 0.08, 0.2, l); posy(g, [-52.3, y + 0.92, 106.66], l); mug(g, [-51.9, y + 0.92, 106.8], l); crock(g, "bowl", [-55.05, y + 0.92, 106.75], 0.13, 0.1, l);
    // the range, in the chimney that was there before it
    for (const [z0, z1] of [[109.42, 109.66], [111.34, 111.58]] as const) bit(g, "oldBrick", 0xffffff, -55.58, -54.98, y, y + 1.36, z0, z1); bit(g, S, OAK, -55.6, -54.88, y + 1.36, y + 1.46, 109.32, 111.68); bit(g, "oldBrick", 0xe8dcd0, -55.6, -55.52, y, y + 1.36, 109.66, 111.34); bit(g, "shipPaint", 0x2f4a48, -55.52, -55.0, y + 0.08, y + 0.88, 109.7, 111.3); bit(g, "plating", 0x6a7072, -55.52, -54.97, y + 0.88, y + 0.92, 109.68, 111.32); for (const [z, h, q] of [[110.0, 0.5, 0.2], [110.72, 0.5, 0.3], [110.02, 0.24, 0.2], [110.72, 0.2, 0.3]] as const) { bit(g, "shipPaint", 0x3f625e, -55, -54.98, y + (h > 0.3 ? 0.42 : 0.14), y + (h > 0.3 ? 0.82 : 0.37), z - q, z + q + 0.05); bit(g, "plating", 0xc0c4c0, -54.98, -54.94, y + (h > 0.3 ? 0.74 : 0.3), y + (h > 0.3 ? 0.765 : 0.325), z - q * 0.6, z + q * 0.6); } tube(g, "plating", [-54.92, y + 0.92, 109.72], [-54.92, y + 0.92, 111.28], 0.014, 0xc0c4c0, 5); lathe(g, "shipPaint", [-55.25, y + 0.92, 110.1], [[0.12, 0], [0.13, 0.12], [0.06, 0.18], [0, 0.2]], { seg: 10, tint: 0xb8402c }); lathe(g, "plating", [-55.25, y + 0.92, 110.8], [[0.15, 0], [0.15, 0.16], [0.13, 0.16], [0, 0.12]], { seg: 12, tint: 0x8a9092 }); for (const z of [109.6, 110.4, 111.4]) crock(g, "jar", [-55.25, y + 1.46, z], 0.05, 0.13, l);
    // the dresser, with the good plates
    bit(g, S, OAK, -55.55, -55.05, y, y + 0.9, 112.6, 114.2); bit(g, S, OLD, -55.56, -55.52, y + 0.9, y + 2, 112.64, 114.16); for (const z of [112.62, 114.18]) bit(g, S, OAK, -55.55, -55.3, y + 0.9, y + 2, z - 0.025, z + 0.025); for (const h of [1.25, 1.62, 1.98]) bit(g, S, OAK, -55.55, -55.28, y + h, y + h + 0.03, 112.6, 114.2); for (const z of [112.98, 113.78]) { bit(g, S, PINE, -55.05, -55.03, y + 0.08, y + 0.6, z - 0.36, z + 0.36); bit(g, S, PINE, -55.05, -55.03, y + 0.65, y + 0.84, z - 0.36, z + 0.36); bit(g, "plating", 0x8a7a50, -55.03, -55, y + 0.73, y + 0.76, z - 0.06, z + 0.06); } for (const h of [1.28, 1.65]) for (let i = 0; i < 5; i++) if (!l.one(6)) lathe(g, "paint", [-55.47, y + h + 0.13, 112.82 + i * 0.29], [[0.125, 0.03], [0.07, 0.012], [0, 0.012]], { seg: 10, roll: -Math.PI / 2 + 0.16, tint: i % 2 ? 0x8aa8c8 : 0xf0ece0 });
    // the table, laid for two
    for (let i = 0; i < 3; i++) bit(g, S, i % 2 ? 0xb8906a : 0xa88058, -53.6, -51.4, y + 0.73, y + 0.78, 109.05 + i * 0.3, 109.344 + i * 0.3); for (const x of [-53.4, -51.6]) { for (const z of [109.15, 109.85]) bit(g, S, OAK, x - 0.045, x + 0.045, y, y + 0.73, z - 0.045, z + 0.045); bit(g, S, OAK, x - 0.03, x + 0.03, y + 0.6, y + 0.73, 109.15, 109.85); } for (const z of [108.62, 110.38]) { bit(g, S, PINE, -53.4, -51.6, y + 0.41, y + 0.45, z - 0.15, z + 0.15); for (const x of [-53.2, -51.8]) bit(g, S, OAK, x - 0.03, x + 0.03, y, y + 0.41, z - 0.12, z + 0.12); }
    for (const [x, z] of [[-53, 109.22], [-52, 109.76]] as const) { lathe(g, "paint", [x, y + 0.782, z], [[0.13, 0.014], [0.08, 0.004], [0, 0.004]], { seg: 10, tint: 0xf0ece0 }); mug(g, [x + 0.24, y + 0.78, z], l); } lump(g, "thatch", [-52.45, y + 0.8, 109.5], [0.15, 0.1, 0.09], 0xc88a50, { seg: 8, rows: 2 }); crock(g, "jug", [-52.8, y + 0.78, 109.62], 0.08, 0.2, l);
    // a rug by the sofa, boots by the back door, coats over them, and a tall clock that's wrong
    sheet(g, "cloth", red ? 0x8a3f34 : 0x3f6a78, [-44.7, -41.5, 107.5, 109.9], y + 0.016); sheet(g, "cloth", 0xd8b078, [-44.5, -41.7, 107.7, 109.7], y + 0.02); sheet(g, "cloth", red ? 0xa85a44 : 0x5a8a94, [-44.2, -42, 108, 109.4], y + 0.024); cat(g, [-42.6, y + 0.03, 109.1], 1, l);
    bit(g, S, OAK, -43.5, -42, y + 1.62, y + 1.72, 114.5, 114.56); for (const [i, t] of [0x5a6a48, 0xc8a040, 0x4a4a5a].entries()) { const x = -43.25 + i * 0.5; bit(g, "plating", IRON, x - 0.015, x + 0.015, y + 1.64, y + 1.7, 114.4, 114.5); g.box("cloth", x, y + 0.86, 114.43, 0.34, 0.8, 0.13, { bevel: 0.05, tint: t }); } for (const x of [-43.2, -43.02, -42.6, -42.42]) { lathe(g, "tyre", [x, y, 114.36], [[0.05, 0], [0.055, 0.3], [0.042, 0.3], [0, 0.25]], { seg: 7, tint: 0x3f5a40 }); bit(g, "tyre", 0x3f5a40, x - 0.045, x + 0.045, y, y + 0.08, 114.14, 114.36); }
    bit(g, S, 0x7a4a34, -41.3, -40.86, y, y + 0.42, 114.18, 114.55); bit(g, S, 0x8a5a40, -41.24, -40.92, y + 0.42, y + 1.44, 114.24, 114.55); bit(g, S, 0x7a4a34, -41.32, -40.84, y + 1.44, y + 1.98, 114.16, 114.55); lathe(g, "paint", [-41.08, y + 1.71, 114.16], [[0.17, 0], [0.17, 0.012], [0, 0.012]], { seg: 14, pitch: -Math.PI / 2, tint: 0xf4ead0 }); bar(g, "tyre", [-41.08, y + 1.71, 114.14], [-41.08, y + 1.84, 114.14], 0.014, 0.01, IRON); bar(g, "tyre", [-41.08, y + 1.71, 114.14], [-40.99, y + 1.67, 114.14], 0.014, 0.01, IRON); football(g, [-41.2, y, 107.1], l);
  });
}
export function houseUp(k: Kit, y: number, red: boolean, top: number) {
  item(k, "bed", -49.7, y, 106.46, 0); item(k, "wardrobe", -47.3, y, 106.46, 0); item(k, "bed", -54.7, y, 114.54, Math.PI); item(k, "bed", -43.4, y, 114.54, Math.PI); item(k, "wardrobe", -40.46, y, 108, -Math.PI / 2); hard(k, "wood", -41, -40.45, y, y + 0.8, 111.4, 112.6); hard(k, "wood", -55.55, -55.05, y, y + 0.8, 107, 108.1); lamps(k, top, [[-51.4, 109.8], [-43, 110]], 30, red ? 0xc8a050 : 0x9c3f34);
  seen(k, (g) => {
    const l = luck([-48, y, 110], 3), chest = (x: number, s: 1 | -1, z0: number, z1: number) => { const f = x + s * 0.5; bit(g, "wood", OAK, Math.min(x, f), Math.max(x, f), y, y + 0.8, z0, z1); bit(g, "wood", OLD, Math.min(x, f + s * 0.03), Math.max(x, f + s * 0.03), y + 0.8, y + 0.83, z0 - 0.03, z1 + 0.03); for (const h of [0.08, 0.32, 0.56]) { bit(g, "wood", PINE, Math.min(f, f + s * 0.015), Math.max(f, f + s * 0.015), y + h, y + h + 0.21, z0 + 0.05, z1 - 0.05); for (const t of [0.25, 0.75]) { const z = z0 + (z1 - z0) * t; bit(g, "plating", 0x8a7a50, Math.min(f, f + s * 0.045), Math.max(f, f + s * 0.045), y + h + 0.09, y + h + 0.12, z - 0.04, z + 0.04); } } };
    chest(-55.55, 1, 107, 108.1); chest(-40.45, -1, 111.4, 112.6); crock(g, "bowl", [-55.3, y + 0.83, 107.5], 0.16, 0.12, l); crock(g, "jug", [-55.3, y + 0.83, 107.88], 0.08, 0.24, l); posy(g, [-40.7, y + 0.83, 111.7], l); bottle(g, [-40.7, y + 0.83, 112.3], l);
    sheet(g, "cloth", red ? 0x5a7a5a : 0xa04a3a, [-52.4, -49.2, 109.4, 111.4], y + 0.01); sheet(g, "cloth", 0xe0c898, [-52.2, -49.4, 109.6, 111.2], y + 0.014); sheet(g, "cloth", red ? 0xa04a3a : 0x3f6a78, [-44.6, -41.8, 109.4, 111.6], y + 0.01); sheet(g, "cloth", 0xe0c898, [-44.4, -42, 109.6, 111.4], y + 0.014); football(g, [-45, y, 113.9], l);
    // a wooden tractor somebody is proud of
    bit(g, "wood", red ? 0xb8382c : 0x3f7a40, -42.5, -42.26, y + 0.1, y + 0.22, 110.3, 110.62); bit(g, "wood", red ? 0xb8382c : 0x3f7a40, -42.5, -42.26, y + 0.22, y + 0.36, 110.46, 110.62); for (const [z, r] of [[110.58, 0.09], [110.34, 0.055]] as const) for (const e of [-1, 1]) lathe(g, "tyre", [-42.38 + e * 0.13, y + r + 0.014, z], [[r, 0], [r, 0.04], [0, 0.04]], { seg: 9, roll: (-Math.PI / 2) * e, tint: 0x3a3a38 });
  });
}
