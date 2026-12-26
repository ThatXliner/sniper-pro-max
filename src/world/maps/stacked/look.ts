import { paint, spot, yawOf, type Face, type Paint, type V3 } from "../../parts/forms";
import { STYLES, type Style } from "../../parts/buildings";

/** The z > 0 side is painted warm and the other cool, so you always know whose end you're looking at. */
export const WARM = [0xf2b470, 0xe88a78, 0xf8d87c, 0xf4bcb0, 0xec9c64, 0xfcecc8] as const, COOL = [0x7cc4d0, 0x7ea6dc, 0xaad8a4, 0xb8e0e0, 0x74bcb0, 0xe8f2e4] as const;
const base: Style = {
  ...STYLES.greek, trim: paint("concrete", 0xe8dcc8), frame: 0xf4ece0, inner: paint("limewash", 0xf4e8d4), floor: paint("floorTile", 0xf0dcc8), ceiling: 0xf4ecdc, storey: 3, thick: 0.3, arch: false,
  window: { kind: "casement", w: 1.15, h: 1.12, sill: 0.95, every: 3.1, boxes: 0.12 }, door: { kind: "plank", w: 1.4, h: 2.25, tint: 0xf4ece0 }, roof: { kind: "flat", m: paint("concrete", 0xe0d4c4) },
};
/** Windows a street collects over fifty years. Any of the first five can be a real one: the last two are too small to climb through. */
export const WINDOWS = {
  plain: base.window,
  sash: { kind: "sash", w: 1, h: 1.4, sill: 0.85, every: 2.7 },
  sliding: { kind: "modern", w: 1.6, h: 1.1, sill: 0.95, every: 3.3 },
  lattice: { kind: "lattice", w: 1.05, h: 1.1, sill: 0.95, every: 2.8 },
  shutters: { kind: "casement", w: 1, h: 1.3, sill: 0.9, every: 3.2, shutters: [0x3f7a9c, 0x4a7a50, 0xb8604a, 0x5fa3a0], boxes: 0.4 },
  small: { kind: "casement", w: 0.7, h: 0.75, sill: 1.35, every: 2.2 },
  strip: { kind: "factory", w: 2, h: 0.6, sill: 1.7, every: 3.4 },
} as const satisfies Record<string, Style["window"]>;
export interface Looks { upper?: Paint; /** what the foot of the wall is done in, or null for nothing */ foot?: number | Paint | null; /** how high that goes. 1.9 is as far as somebody could reach with a roller */ high?: number; door?: number; kind?: Style["door"]["kind"]; roof?: Style["roof"]; win?: keyof typeof WINDOWS; arch?: boolean; quoins?: boolean; bands?: boolean; crown?: Style["crown"] }
/** Painted downstairs and bare brick above, the way a house grows here a floor at a time, or done some other way altogether. */
export const house = (wall: number | Paint, o: Looks = {}): Style => ({ ...base, wall: typeof wall === "number" ? paint("limewash", wall) : wall, upper: o.upper, base: o.foot === null ? undefined : { ...(typeof o.foot === "object" ? o.foot : paint("limewash", o.foot ?? 0xf4ece0)), high: o.high ?? 0.85 }, window: WINDOWS[o.win ?? "plain"], door: { ...base.door, kind: o.kind ?? "plank", tint: o.door ?? 0xf4ece0 }, arch: o.arch ?? false, quoins: o.quoins, bands: o.bands, crown: o.crown, roof: o.roof ?? base.roof });
/** A terrace floored with whatever was left: tiles, red floor paint, bare screed. */
export const terrace = (m: Paint): Style["roof"] => ({ kind: "flat", m });
export const CLAY: Style["roof"] = { kind: "hip", m: paint("roof", 0xfff0e0), pitch: 0.42, over: 0.4 };
export const BRICK = paint("oldBrick", 0xffe8dc), HOLLOW = paint("tanBrick", 0xffeadc), RENDER = paint("concrete", 0xd8d0c4), FLAKED = paint("flakedPlaster", 0xfff0e0);
export const HALL: Style = { ...base, wall: paint("limewash", 0xf8f2e4), upper: paint("limewash", 0xe8705c), base: { ...paint("blocks", 0xd8ccc0), high: 0.7 }, floor: paint("floorTile", 0xfff0e4), window: { kind: "factory", w: 2, h: 1.3, sill: 0.95, every: 3.6 }, door: { kind: "glazed", w: 2, h: 2.35, tint: 0xf4ece0 }, crown: "coping", roof: { kind: "flat", m: paint("terracotta", 0xf0dcd0) } };
/** Triangles of leftover house paint, all over a wall that had nothing on it. */
export function mural(f: Face, u0: number, u1: number, y0: number, y1: number, tints: readonly number[], cell = 0.8) {
  const { k } = f, yaw = yawOf(f.side), r: V3 = [Math.cos(yaw), 0, -Math.sin(yaw)], n: V3 = [Math.sin(yaw), 0, Math.cos(yaw)], c = spot(f, (u0 + u1) / 2, (y0 + y1) / 2, 0.012), W = u1 - u0, H = y1 - y0, nx = Math.max(1, Math.round(W / cell)), ny = Math.max(1, Math.round(H / cell)), w = W / nx, h = H / ny;
  const P = (a: number, b: number): V3 => [c[0] + r[0] * a, c[1] + b, c[2] + r[2] * a], tri = (q: [number, number][]) => k.poly("limewash", q.map(([a, b]) => P(a, b)), n, q, k.pick(tints), false, false);
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = -W / 2 + i * w, b = -H / 2 + j * h, A: [number, number] = [a, b], B: [number, number] = [a + w, b], C: [number, number] = [a + w, b + h], D: [number, number] = [a, b + h]; if ((i + j) % 2) { tri([A, B, C]); tri([A, C, D]); } else { tri([A, B, D]); tri([B, C, D]); } }
}
