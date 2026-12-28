import type { Kit } from "../../kit";
import { rod, shade } from "../../steelwork";
import { STYLES, type Style } from "../../parts/buildings";
import { beam, on, paint, pole, spot, type Dir, type Face, type Paint, type Rect, type V3 } from "../../parts/forms";
import { instead, luck } from "../../parts/hand";
import { glazedBand, hung, jar, kilim, logEnd, onWall, studded, type Weave } from "./craft";

/** Floor to floor. Everything steps by this or by the 2.4 m of the high ground, so one roof leads to another. */
export const S = 3.6, HIGH = 2.4, ROOF = S, TOP = 2 * S;
/** The south is earth and red cloth, the north limewash and blue tile. */
export const EARTH: Paint[] = [paint("clay", 0xfff4e8), paint("plaster", 0xffe4c4), paint("mud", 0xfff0e0), paint("sandstone", 0xfff4e4), paint("rosePlaster", 0xffece0), paint("ochre", 0xfff0dc)];
export const CHALK: Paint[] = [paint("limewash", 0xfaf2e2), paint("plaster", 0xfff4e6), paint("limewash", 0xf0e6d4), paint("sandstone", 0xfff4e4), paint("limewash", 0xf6ead0)];
export const TILE = 0x2f7fa8, DOOR = 0x3f9cc8, RED = 0xa8442e, SOUTH_CLOTH = [0xc8502e, 0xf0dcb4, 0xd8902e] as const, NORTH_CLOTH = [0x2f7fa8, 0xf4ecd8, 0x5fa8a0] as const;

const base: Style = { ...STYLES.greek, storey: S, thick: 0.4, frame: 0x8a5c3c, trim: paint("sandstone", 0xfff0dc), inner: paint("limewash", 0xf8e4c8), floor: paint("terracotta", 0xf4dcc8), ceiling: 0xf0dcc0, window: { kind: "casement", w: 1.15, h: 1.3, sill: 1, every: 4.4, shutters: [0x8a5a38, 0x9a4a30, 0x6a7a58] }, door: { kind: "plank", w: 1.5, h: 2.5, tint: 0x9a6a44 }, arch: true, crown: "coping", quoins: false, bands: false, chimney: undefined };
/** How the windows go, and what else goes with them. Each house takes one, so they differ in more than colour. */
const CUT: Partial<Style>[] = [
  {},
  { arch: false, bands: true, window: { kind: "lattice", w: 0.8, h: 1.7, sill: 0.8, every: 2.5 }, crown: "cornice" },
  { arch: false, window: { kind: "slit", w: 0.42, h: 0.85, sill: 1.9, every: 1.7 }, crown: undefined },
  { arch: false, quoins: true, window: { kind: "casement", w: 1.5, h: 1.15, sill: 1.05, every: 4.6, shutters: [0x7a9a90, 0x9a6a48] } },
  { arch: true, window: { kind: "lattice", w: 1, h: 1.6, sill: 0.85, every: 3.2 }, crown: "brackets" },
  { arch: false, bands: true, window: { kind: "casement", w: 1.05, h: 1.05, sill: 1.15, every: 3.4 } },
];
/** A mud-brick house from the south end, with a foot of stone. */
export const earth = (i: number, o: Partial<Style> = {}): Style => ({ ...base, ...CUT[i % CUT.length], wall: EARTH[i % EARTH.length]!, base: { ...paint("rubble", 0xe8d4b8), high: 0.55 }, roof: { kind: "flat", m: paint("clay", 0xfff0e0) }, ...o });
/** A limewashed one from the north, blue at the foot and the shutters. */
export const chalk = (i: number, o: Partial<Style> = {}): Style => { const c = { ...base, ...CUT[(i + 3) % CUT.length] }; return { ...c, wall: CHALK[i % CHALK.length]!, frame: 0x3f86a0, base: { ...paint("limewash", 0x5a9cb0), high: i % 2 ? 0.45 : 0.85 }, window: { ...c.window, shutters: c.window.shutters && [0x2f7fa8, 0x4a98a8, 0x3a6f98] }, door: { ...base.door, tint: 0x3a88a4 }, floor: paint("floorTile", 0xf0ece4), roof: { kind: "flat", m: paint("limewash", 0xe8dcc4) }, ...o }; };

/** The ends of the roof poles, sticking out of a wall under its parapet. */
export function vigas(f: Face, a: number, b: number, y: number, every = 1.25) { const each = (make: (u: number, long: number) => void) => { for (let u = a + 0.7; u < b - 0.4; u += every) make(u, 0.55 + (u * 7.3 % 1) * 0.16); }; instead(f.k, () => each((u, long) => on(f, "wood", u, y - 0.42, 0.2, 0.15, 0.15, long, { tint: 0xb08860, bevel: 0 })), (g) => each((u, long) => { const l = luck(spot(f, u, y, 0), 3); logEnd(g, { ...f, k: g }, u + l(-0.05, 0.05), y - 0.345 + l(-0.015, 0.015), l(0.068, 0.088), 0.2 + long / 2); })); }
/** A band of glazed tile along a wall, two blues and white, laid in lozenges. */
export function tiled(f: Face, a: number, b: number, y: number, rows = 3, cell = 0.3) { instead(f.k, () => checked(f, a, b, y, rows, cell), (g) => glazedBand({ ...f, k: g }, a, b, y, rows, cell)); }
/** The same as the baked light knows it. */
function checked(f: Face, a: number, b: number, y: number, rows: number, cell: number) { const n = Math.round((b - a) / cell), w = (b - a) / n; on(f, "whiteTile", (a + b) / 2, y - 0.05, 0.012, b - a + 0.1, rows * cell + 0.1, 0.03, { tint: 0xf4ecd8, bevel: 0 }); for (let i = 0; i < n; i++) for (let j = 0; j < rows; j++) if ((i + j) % 2) on(f, "whiteTile", a + w * (i + 0.5), y + cell * j + 0.015, 0.03, w - 0.03, cell - 0.03, 0.012, { tint: (i + j * 3) % 4 === 1 ? TILE : 0x55b0b8, bevel: 0 }); }
/** Strips of cloth from wall to wall across a lane, for shade. Where there's no wall at one end, `poles` holds it up: which end, and the ground it stands on. */
export function sails(k: Kit, x0: number, x1: number, z0: number, z1: number, y: number, tints: readonly number[], sag = 0.5, poles: [end: 0 | 1, foot: number][] = []) { const n = Math.max(1, Math.round((z1 - z0) / 2.4)), d = (z1 - z0) / n; for (let i = 0; i < n; i++) { const a = z0 + d * i + 0.12, b = a + d - 0.35, h = y + ((i * 0.37) % 0.5), l = h - ((i * 0.61) % 0.6); k.drape([x0, h, a], [x0, h, b], [x1, l, b], [x1, l, a], sag, [tints[i % tints.length]!], 7); for (const z of [a, b]) k.cable([x0, h, z], [x1, l, z], sag, 0.012); } for (const [e, foot] of poles) { const x = e ? x1 : x0, q = y + 0.5; for (const z of [z0 + 0.12, z1 - 0.23]) pole(k, paint("wood", 0xb08860), [x, foot, z], [x, q, z], 0.07, true); beam(k, paint("wood", 0xb08860), [x, q, z0], [x, q, z1], 0.09); } }
/** One leaf of the big doors, hung at `x,z` and standing open by `yaw`. It hangs toward +x before it's turned. */
export function gateLeaf(k: Kit, x: number, y: number, z: number, yaw: number, wide: number, high: number, tint = DOOR) {
  const c = Math.cos(yaw), s = Math.sin(yaw), put = (u: number, q: number, o: number): V3 => [x + c * u + s * o, y + 0.06 + q, z - s * u + c * o];
  instead(k, () => boarded(k, x, y, z, yaw, wide, high, tint), (g) => { const m = put(wide / 2, 0, 0); g.box("paint", ...m, wide, high, 0.14, { yaw, tint: shade(tint, 0.55), solid: false, bevel: 0 }); for (const e of [-1, 1] as const) studded(g, (u, q, o) => put(u, q, o * e), [s * e, 0, c * e], wide, high, tint, luck([x, y, z], 4 + e)); for (const q of [0.5, high - 0.6]) g.cyl("enamel", x, y + q, z, 0.09, 0.09, 0.34, 8, { solid: false, tint: 0x39434a }); });
}
/** The leaf the light was baked with. */
function boarded(k: Kit, x: number, y: number, z: number, yaw: number, wide: number, high: number, tint: number) {
  const c = Math.cos(yaw), s = Math.sin(yaw), at = (u: number, o: number): [number, number] => [x + c * u + s * o, z - s * u + c * o], put = (surf: "wood" | "enamel" | "woodLight", u: number, q: number, o: number, w: number, h: number, d: number, t: number, solid = false) => { const [a, b] = at(u, o); k.box(surf === "wood" ? "siding" : surf, a, y + q, b, w, h, d, { yaw, tint: t, solid, bevel: solid ? 0.03 : 0.012 }); };
  put("wood", wide / 2, 0.06, 0, wide, high, 0.14, tint, true); const n = Math.round(wide / 0.42);
  for (const e of [-1, 1]) {
    for (let i = 1; i < n; i++) put("wood", (wide * i) / n, 0.06, e * 0.071, 0.025, high, 0.006, shade(tint, 0.45));
    for (const q of [0.35, high * 0.36, high * 0.68, high - 0.4]) { put("enamel", wide / 2, q, e * 0.085, wide - 0.06, 0.2, 0.03, 0x39434a); for (let i = 0; i < n; i++) put("enamel", (wide * (i + 0.5)) / n, q + 0.05, e * 0.11, 0.1, 0.1, 0.05, 0xb08a4a); }
    put("enamel", wide - 0.3, 1.25, e * 0.12, 0.09, 0.36, 0.06, 0xb08a4a);
  }
  for (const q of [0.5, high - 0.6]) { k.cyl("enamel", x, y + q, z, 0.09, 0.09, 0.34, 8, { solid: false, tint: 0x39434a }); }
}
/** Water jars standing together. */
export function jars(k: Kit, x: number, y: number, z: number, n = 3) { for (let i = 0; i < n; i++) { const a = i * 2.2 + x, r = i ? 0.46 : 0, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r, h = 0.62 + ((i * 0.37 + z * 0.13) % 0.3), t = [0xe8b890, 0xd89a70, 0xf0c8a0][i % 3]!; instead(k, () => { k.cyl("terracotta", X, y, Z, 0.13, 0.25, h * 0.55, 12, { tint: t, caps: false }); k.cyl("terracotta", X, y + h * 0.55, Z, 0.25, 0.11, h * 0.35, 12, { tint: t, caps: false }); k.cyl("terracotta", X, y + h * 0.9, Z, 0.11, 0.15, h * 0.12, 12, { solid: false, tint: t }); }, (g) => jar(g, [X, y, Z], 0.25, h * 1.02)); } }
/** Drying carpet over a wall or a rail: [near bottom, far bottom] on the outside of a face. */
export function carpet(f: Face, u: number, y: number, w: number, h: number, tint: number, weave: Weave = "red", side = 0) { instead(f.k, () => plainCarpet(f, u, y, w, h, tint), (g) => { const q = { ...f, k: g }; kilim(g, onWall(q, u + side, y - h / 2), w, h, weave); on(q, "wood", u + side, y - 0.015, 0.035, w + 0.24, 0.045, 0.045, { tint: 0xa07850 }); }); }
function plainCarpet(f: Face, u: number, y: number, w: number, h: number, tint: number) { on(f, "carpet", u, y - h, 0.035, w, h, 0.03, { tint, bevel: 0 }); on(f, "carpet", u, y - h + 0.16, 0.054, w - 0.3, h - 0.32, 0.01, { tint: shade(tint, 0.62), bevel: 0 }); on(f, "carpet", u, y - h * 0.5 - 0.22, 0.062, 0.5, 0.44, 0.01, { tint: 0xf0dcb4, bevel: 0 }); }
/** Washing on a line. */
export function washing(k: Kit, a: V3, b: V3, tints: readonly number[]) { for (const p of [a, b]) if (p[1] > 0) pole(k, paint("wood", 0xa88058), [p[0], p[1] - 2, p[2]], p, 0.04); const p = k.cable(a, b, 0.25, 0.008), L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.floor(L / 0.95), dx = (b[0] - a[0]) / L, dz = (b[2] - a[2]) / L; instead(k, () => { for (let i = 0; i < n; i++) { const q = p((i + 0.5) / n), w = 0.34, h = 0.6 + ((i * 0.43) % 0.6); k.drape([q[0] - dx * w, q[1], q[2] - dz * w], [q[0] + dx * w, q[1], q[2] + dz * w], [q[0] + dx * w, q[1] - h, q[2] + dz * w], [q[0] - dx * w, q[1] - h, q[2] - dz * w], 0.03, [tints[i % tints.length]!], 3); } }, (g) => { for (let i = 0; i < n; i++) { const l = luck(p((i + 0.5) / n), 5), t = (i + 0.5 + l(-0.12, 0.12)) / n; hung(g, (u, down, o) => { const c = p(Math.min(1, Math.max(0, t + u / L))); return [c[0] - dz * o, c[1] - down, c[2] + dx * o]; }, tints[i % tints.length]!, l); } }); }
/** A straw awning on poles against a wall. */
export function brush(k: Kit, x0: number, x1: number, y: number, z0: number, z1: number) { for (const x of [x0 + 0.1, x1 - 0.1]) for (const z of [z0 + 0.1, z1 - 0.1]) pole(k, paint("bark", 0xd8b890), [x, y, z], [x, y + 2.5, z], 0.06, true); for (const x of [x0 + 0.1, x1 - 0.1]) beam(k, paint("wood", 0xc09868), [x, y + 2.52, z0], [x, y + 2.52, z1], 0.1); k.slab("thatch", x0 - 0.15, x1 + 0.15, y + 2.56, y + 2.7, z0 - 0.15, z1 + 0.15, { tint: 0xe8c890, bevel: 0.05 }); for (let x = x0; x < x1; x += 0.45) rod(k, [x, y + 2.72, z0 - 0.3], [x + 0.1, y + 2.72, z1 + 0.3], 0.025, 0xc8a070, "wood", 4); }
/** Which outside faces of `b` a rectangle touches. */
export const edges = (r: Rect, b: Rect): Dir[] => [...(r[0] <= b[0] ? ["x-" as const] : []), ...(r[1] >= b[1] ? ["x+" as const] : []), ...(r[2] <= b[2] ? ["z-" as const] : []), ...(r[3] >= b[3] ? ["z+" as const] : [])];
export const facing = (k: Kit, side: Dir, at: number): Face => ({ k, side, at });
export { spot };
