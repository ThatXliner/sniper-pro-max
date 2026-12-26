import { CREAM, IRON, STONE, paint, type Paint } from "./forms";

export type WindowKind = "casement" | "sash" | "lattice" | "factory" | "slit" | "shop" | "barn" | "modern";
export type RoofKind = "flat" | "merlons" | "gable" | "hip";
/** How a building looks. Everything here is data, so a new look is a spread of an old one: `{ ...STYLES.cottage, wall: paint("blue") }`. */
export interface Style {
  wall: Paint; /** the storeys above the first, when they're different */ upper?: Paint; /** a course of something tougher along the ground */ base?: Paint & { high: number };
  /** stone or timber round openings, bands and corners */ trim: Paint; /** window frames and door posts */ frame: number;
  inner: Paint; floor: Paint; ceiling: number;
  /** floor to floor, and how thick the walls are */ storey: number; thick: number;
  window: { kind: WindowKind; w: number; h: number; sill: number; /** metres between the ones nobody opens */ every: number; /** colours to pick a pair of shutters from */ shutters?: readonly number[]; /** share with a flower box */ boxes?: number };
  door: { kind: "plank" | "panel" | "glazed" | "roller"; w: number; h: number; tint: number };
  /** round heads over doors and windows */ arch?: boolean;
  /** exposed timber frame in this colour, from this storey up */ timber?: { tint: number; from: number };
  quoins?: boolean; bands?: boolean; /** what runs along the top of the wall */ crown?: "cornice" | "coping" | "brackets";
  roof: { kind: RoofKind; m: Paint; /** rise over run. Bots and people can walk 0.75 and under */ pitch?: number; /** how far the eaves hang out */ over?: number; /** no ceiling: you look up at the rafters */ open?: boolean };
  chimney?: Paint;
}
const BLUES = [0x3f78a8, 0x4a8ab8], FADED = [0x5fa3a0, 0xb8604a, 0x7d9a62, 0x5a80b0];
const def = <T extends Record<string, Style>>(t: T): Record<keyof T, Style> => t;
export const STYLES = def({
  /** whitewashed, blue shutters, flat roof to run across */
  greek: { wall: paint("limewash", 0xfffaf2), trim: paint("limewash", 0xffffff), frame: 0x3f78a8, inner: paint("limewash", 0xf4ece0), floor: paint("floorTile", 0xf0e0d0), ceiling: 0xf4ece0, storey: 3.2, thick: 0.4, window: { kind: "casement", w: 1.2, h: 1.35, sill: 0.95, every: 3.4, shutters: BLUES, boxes: 0.3 }, door: { kind: "plank", w: 1.4, h: 2.35, tint: 0x3f78a8 }, arch: true, roof: { kind: "flat", m: paint("terracotta", 0xf4d8c8) } },
  /** city brick with stone lintels, sashes and a heavy cornice */
  tenement: { wall: paint("oldBrick"), base: { ...paint("blocks", 0xc0b8b4), high: 0.55 }, trim: paint("limewash", STONE), frame: CREAM, inner: paint("ochre", 0xfff0dc), floor: paint("parquet"), ceiling: 0xf0e8dc, storey: 3.3, thick: 0.34, window: { kind: "sash", w: 1.2, h: 1.6, sill: 0.8, every: 2.7 }, door: { kind: "panel", w: 1.4, h: 2.4, tint: 0x3f6a58 }, bands: true, crown: "cornice", roof: { kind: "flat", m: paint("tarRoof") }, chimney: paint("oldBrick") },
  /** warm plaster over a shopping street */
  townhouse: { wall: paint("ochre", 0xfff0dc), base: { ...paint("blocks", 0xd0c4b8), high: 0.5 }, trim: paint("limewash", STONE), frame: CREAM, inner: paint("rosePlaster", 0xffe8dc), floor: paint("parquet"), ceiling: 0xf4e8d8, storey: 3.2, thick: 0.32, window: { kind: "casement", w: 1.2, h: 1.45, sill: 0.85, every: 2.8, shutters: FADED, boxes: 0.35 }, door: { kind: "panel", w: 1.4, h: 2.35, tint: 0x5a7a74 }, bands: true, quoins: true, crown: "cornice", roof: { kind: "hip", m: paint("roof"), pitch: 0.55, over: 0.35 }, chimney: paint("tanBrick") },
  /** timber frame and plaster over a stone foot */
  timbered: { wall: paint("limewash", 0xffeed4), base: { ...paint("blocks", 0xd8ccc0), high: 0.9 }, trim: paint("wood", 0xa88868), frame: 0x8a5a40, inner: paint("limewash", 0xf4e6d0), floor: paint("woodLight", 0xd8c0a0), ceiling: 0xe8dcc8, storey: 3.4, thick: 0.34, window: { kind: "lattice", w: 1.25, h: 1.3, sill: 0.92, every: 3.0, shutters: [0x9a3f34, 0x8c3a30], boxes: 0.4 }, door: { kind: "plank", w: 1.5, h: 2.35, tint: 0x8c4a38 }, timber: { tint: 0x9a7658, from: 0 }, crown: "brackets", roof: { kind: "gable", m: paint("roof"), pitch: 0.7, over: 0.5 }, chimney: paint("blocks", 0xe0d4c8) },
  /** low, whitewashed or stone, one storey and a loft */
  cottage: { wall: paint("limewash", 0xfff4e4), base: { ...paint("rubble", 0xe0d8d0), high: 0.7 }, trim: paint("blocks", 0xe4dace), frame: CREAM, inner: paint("limewash", 0xf4e6d0), floor: paint("woodLight", 0xc8b090), ceiling: 0xe8dcc8, storey: 2.9, thick: 0.4, window: { kind: "casement", w: 1.1, h: 1.2, sill: 0.95, every: 3.2, boxes: 0.6 }, door: { kind: "plank", w: 1.35, h: 2.2, tint: 0x4f8a80 }, quoins: true, roof: { kind: "gable", m: paint("slab", 0xc8d0dc), pitch: 0.72, over: 0.3 }, chimney: paint("blocks") },
  /** red boards, white crosses on the doors, open to the rafters */
  barn: { wall: paint("wood", 0xe06a50), base: { ...paint("blocks", 0xd0c8c0), high: 0.5 }, trim: paint("limewash", 0xf4ece0), frame: 0xf4ece0, inner: paint("wood", 0xd0b090), floor: paint("gravel", 0xe0ccb0), ceiling: 0xc8a888, storey: 3.6, thick: 0.22, window: { kind: "barn", w: 1.3, h: 1.3, sill: 0.95, every: 3.8 }, door: { kind: "plank", w: 2.8, h: 2.9, tint: 0xd05a44 }, quoins: false, roof: { kind: "gable", m: paint("corrugated", 0xc8c0bc), pitch: 0.7, over: 0.45, open: true } },
  /** stone below, dark logs above, wide eaves you can stand on */
  chalet: { wall: paint("limewash", 0xfaf2e6), upper: paint("wood", 0xd8a070), base: { ...paint("rubble", 0xe8e4e0), high: 1.0 }, trim: paint("wood", 0xc08858), frame: 0xf0e4d0, inner: paint("woodLight", 0xe8d0b0), floor: paint("woodLight", 0xd0b088), ceiling: 0xd8b890, storey: 3.1, thick: 0.34, window: { kind: "casement", w: 1.2, h: 1.25, sill: 0.95, every: 2.7, shutters: [0x4a7a52, 0xa8443a], boxes: 0.85 }, door: { kind: "plank", w: 1.4, h: 2.25, tint: 0x7a4a34 }, crown: "brackets", roof: { kind: "gable", m: paint("wood", 0xb8a8a0), pitch: 0.42, over: 1.1 }, chimney: paint("rubble") },
  /** cut stone, arrow slits, battlements */
  castle: { wall: paint("blocks", 0xe4dcd4), base: { ...paint("rubble", 0xd8d4cc), high: 1.1 }, trim: paint("sandstone", 0xf0e8dc), frame: 0x6a5040, inner: paint("blocks", 0xf0e8e0), floor: paint("slab", 0xf0e8e0), ceiling: 0xb09070, storey: 4.0, thick: 0.6, window: { kind: "slit", w: 0.42, h: 1.5, sill: 1.1, every: 3.4 }, door: { kind: "plank", w: 1.8, h: 2.8, tint: 0x7a5a44 }, arch: true, quoins: true, bands: true, roof: { kind: "merlons", m: paint("slab", 0xe8e0d8) } },
  /** long brick shed with steel windows by the acre */
  factory: { wall: paint("tanBrick", 0xf0dcd0), base: { ...paint("concrete", 0xc8c0b8), high: 0.8 }, trim: paint("concrete", 0xd8d0c4), frame: 0x3a5a58, inner: paint("tanBrick", 0xfff4ec), floor: paint("concrete", 0xc8c4bc), ceiling: 0xc0bcb4, storey: 4.4, thick: 0.36, window: { kind: "factory", w: 2.4, h: 2.3, sill: 1.0, every: 3.5 }, door: { kind: "roller", w: 3.0, h: 3.0, tint: 0x9ab0ac }, bands: true, crown: "coping", roof: { kind: "flat", m: paint("tarRoof") } },
  /** the show home: smooth render, big dark-framed glass, a flat white edge */
  modern: { wall: paint("limewash", 0xfcfaf6), upper: paint("woodLight", 0xd8a878), trim: paint("limewash", 0xffffff), frame: 0x2e3438, inner: paint("limewash", 0xfaf6f0), floor: paint("parquet", 0xf4e4d0), ceiling: 0xfaf8f4, storey: 3.1, thick: 0.3, window: { kind: "modern", w: 2.2, h: 1.6, sill: 0.75, every: 4.0 }, door: { kind: "glazed", w: 1.5, h: 2.35, tint: 0x3a4a50 }, crown: "coping", roof: { kind: "flat", m: paint("gravel", 0xe8e4e0) } },
  /** corrugated shed for ports, farms and yards */
  shed: { wall: paint("corrugated", 0xd8e0dc), base: { ...paint("concrete", 0xc0bab0), high: 0.4 }, trim: paint("zinc", 0xb8c0c0), frame: IRON, inner: paint("profile", 0xc8c4bc), floor: paint("concrete", 0xc4beb4), ceiling: 0xa8a8a4, storey: 3.8, thick: 0.18, window: { kind: "factory", w: 1.8, h: 1.2, sill: 1.1, every: 4.2 }, door: { kind: "roller", w: 3.0, h: 3.0, tint: 0xe0a848 }, roof: { kind: "gable", m: paint("corrugated", 0xc4ccc8), pitch: 0.3, over: 0.3, open: true } },
});
export type StyleId = keyof typeof STYLES;
