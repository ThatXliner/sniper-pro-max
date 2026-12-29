import type { Kit } from "../kit";
import type { PropId } from "../props";
import { SIGNS, SIGN_SHEET, type SignId } from "../signs";
import { letters, shade, textWidth, write } from "../steelwork";
import type { SurfaceId } from "../surfaces";
import { bookcase, type Volume } from "./books";
import { GLOW, IRON, on, paint, spot, unseen, yawOf, type BoxOpts, type Face, type Paint, type Rect, type V3 } from "./forms";
import { spirit, standing } from "./drinks";
import { instead, luck } from "./hand";
import { hung } from "./hung";
import { tubes } from "./lamps";
import { place } from "./plan";

const GOODS = [0x8c3a2a, 0x2f5a4a, 0xc88a3a, 0x4a3a5a, 0xd8c0a0, 0x3a5a7a, 0xb85a40], BOOKS = [0xa04a3a, 0x3f6a78, 0xd8a868, 0x5a7a4a, 0xe8d8c0, 0x6a4a6a], GLASS = [0x2f6a4a, 0x8c4a2a, 0xc8a050, 0x4a6a8a];
/** Drawn only. */
const bit = (k: Kit, m: SurfaceId, x: number, y: number, z: number, w: number, h: number, d: number, tint = 0xffffff, o: BoxOpts = {}) => k.box(m, x, y, z, w, h, d, { solid: false, bevel: 0, tint, ...o });
/** One plain box for feet and bullets, whatever is drawn round it. */
const block = (k: Kit, m: SurfaceId, x: number, y: number, z: number, w: number, h: number, d: number) => unseen(k, () => k.box(m, x, y, z, w, h, d, { bevel: 0 }));

interface Item { /** how wide along the wall, how far out, how tall */ w: number; d: number; h: number; draw(k: Kit): void }
const prop = (id: PropId, w: number, d: number, h: number, back = d / 2, y = 0, scale = 1): Item => ({ w, d, h, draw: (k) => k.prop(id, 0, y, back, 0, scale) });
/** Furniture that stands with its back to a wall. Each is drawn round x 0 with its back at z 0, looking along +z. */
export const ITEMS = {
  shelves: { w: 1.6, d: 0.42, h: 2, draw(k) { block(k, "wood", 0, 0, 0.21, 1.6, 2, 0.42); for (const e of [-0.77, 0.77]) bit(k, "wood", e, 0, 0.21, 0.06, 2, 0.42, 0xb08058); bit(k, "wood", 0, 0, 0.02, 1.5, 2, 0.03, 0x8a6448); for (const y of [0.12, 0.6, 1.08, 1.56, 1.95]) { bit(k, "woodLight", 0, y, 0.21, 1.5, 0.045, 0.4, 0xc8a078); if (y < 1.9) for (let x = -0.68; x < 0.66; x += k.rand(0.16, 0.34)) { const g = k.rand(0.1, 0.17); if (k.rand() < 0.4) k.cyl("enamel", x, y + 0.045, 0.22, g * 0.6, g * 0.55, k.rand(0.14, 0.32), 9, { solid: false, tint: k.pick(GOODS) }); else bit(k, "cloth", x, y + 0.045, 0.2, g, k.rand(0.12, 0.34), 0.24, k.pick(GOODS)); } } } },
  bookcase: { w: 1.3, d: 0.36, h: 2.1, draw(k) { block(k, "wood", 0, 0, 0.18, 1.3, 2.1, 0.36); const rows: Volume[][] = []; // the baked light saw a plain case with a box for each book, so that's what it still gets
    unseen(k, () => { bit(k, "wood", 0, 0, 0.16, 1.3, 2.1, 0.3, 0xa87850); for (const y of [0.14, 0.62, 1.1, 1.58]) { const row: Volume[] = []; rows.push(row); bit(k, "rubber", 0, y, 0.315, 1.2, 0.42, 0.01); for (let x = -0.56; x < 0.55;) { const from = x, b = k.rand() < 0.88 ? { high: k.rand(0.24, 0.36), hide: k.pick(BOOKS) } : null; if (b) bit(k, "cloth", x, y, 0.33, 0.045, b.high, 0.05, b.hide); x += k.rand(0.05, 0.09); if (b) row.push({ u: from - 0.02, w: Math.min(x, 0.6) - from - 0.002, set: Math.floor(from * 5), gilt: row.length % 3 === 0, ...b }); } } });
    bookcase(k, rows); } },
  counter: { w: 2.4, d: 0.66, h: 1.05, draw(k) { block(k, "wood", 0, 0, 0.33, 2.4, 1.05, 0.66); bit(k, "wood", 0, 0, 0.33, 2.36, 0.98, 0.56, 0xb87850); bit(k, "granite", 0, 0.98, 0.33, 2.48, 0.07, 0.72); for (const x of [-0.8, 0, 0.8]) bit(k, "wood", x, 0.14, 0.62, 0.66, 0.7, 0.02, 0xc89068); } },
  kitchen: { w: 2.4, d: 0.62, h: 0.92, draw(k) { block(k, "wood", -0.35, 0, 0.31, 1.7, 0.92, 0.62); bit(k, "wood", -0.35, 0, 0.3, 1.7, 0.86, 0.58, 0x9fb8a8); bit(k, "granite", -0.35, 0.86, 0.31, 1.74, 0.05, 0.64); for (const x of [-0.9, -0.35, 0.2]) { bit(k, "wood", x, 0.1, 0.595, 0.5, 0.7, 0.02, 0xb4ccbc); bit(k, "zinc", x + 0.17, 0.62, 0.62, 0.03, 0.12, 0.03); } bit(k, "wood", -0.35, 1.5, 0.17, 1.7, 0.66, 0.32, 0x9fb8a8); bit(k, "whiteTile", 0, 0.91, 0.012, 2.4, 0.58, 0.02); k.prop("electric_stove", 0.86, 0, 0.32, 0); k.prop("jug_01", -0.8, 0.91, 0.3, 1); k.cyl("zinc", 0.86, 0.87, 0.28, 0.12, 0.14, 0.15, 12, { solid: false }); } },
  desk: { w: 1.5, d: 0.72, h: 0.78, draw(k) { block(k, "wood", 0, 0.66, 0.36, 1.5, 0.12, 0.72); block(k, "wood", 0.5, 0, 0.36, 0.42, 0.7, 0.6); bit(k, "wood", 0, 0.72, 0.36, 1.5, 0.06, 0.72, 0xb88058); bit(k, "wood", 0.5, 0, 0.36, 0.42, 0.72, 0.62, 0x9a6a48); for (const y of [0.12, 0.42]) bit(k, "wood", 0.5, y, 0.675, 0.36, 0.24, 0.02, 0xb88058); for (const z of [0.06, 0.66]) bit(k, "wood", -0.7, 0, z, 0.06, 0.72, 0.06, 0x9a6a48); k.prop("classic_laptop", 0, 0.78, 0.36, 0); k.prop("plastic_monobloc_chair_01", -0.1, 0, 1.0, Math.PI + 0.3); bit(k, "cloth", -0.5, 0.78, 0.3, 0.3, 0.03, 0.22, 0xe8e0d0); } },
  bed: { w: 1.5, d: 2.1, h: 0.62, draw(k) { block(k, "cloth", 0, 0, 1.05, 1.46, 0.6, 2.08); bit(k, "wood", 0, 0, 0.05, 1.5, 1.05, 0.08, 0x9a6a48, { bevel: 0.02 }); bit(k, "wood", 0, 0.16, 1.05, 1.44, 0.16, 2.0, 0xa87850); for (const x of [-0.66, 0.66]) bit(k, "wood", x, 0, 2.0, 0.08, 0.5, 0.08, 0x9a6a48); bit(k, "cloth", 0, 0.32, 1.06, 1.38, 0.2, 1.94, 0xf0e8dc, { bevel: 0.05 }); const c = k.pick([0xb85a40, 0x5a80a0, 0x7f9a6a, 0xd8a858]); bit(k, "cloth", 0, 0.36, 1.36, 1.44, 0.2, 1.36, c, { bevel: 0.05 }); for (const x of [-0.34, 0.34]) bit(k, "cloth", x, 0.52, 0.34, 0.56, 0.13, 0.36, 0xfaf4ea, { bevel: 0.05 }); } },
  wardrobe: { w: 1.2, d: 0.58, h: 2.05, draw(k) { block(k, "wood", 0, 0, 0.29, 1.2, 2.05, 0.58); bit(k, "wood", 0, 0.08, 0.28, 1.16, 1.9, 0.52, 0xa87850); bit(k, "wood", 0, 1.96, 0.29, 1.28, 0.09, 0.62, 0x8a5c40, { bevel: 0.02 }); for (const x of [-0.28, 0.28]) { bit(k, "wood", x, 0.2, 0.55, 0.5, 1.66, 0.02, 0xc08c60); bit(k, "wood", x, 0.32, 0.565, 0.34, 0.6, 0.012, 0x9a6a48); bit(k, "wood", x, 1.08, 0.565, 0.34, 0.62, 0.012, 0x9a6a48); k.cyl("zinc", x * 0.18, 1.0, 0.57, 0.02, 0.02, 0.05, 8, { pitch: Math.PI / 2, solid: false }); } } },
  sofa: prop("sofa_02", 1.8, 0.85, 0.7),
  cabinet: prop("painted_wooden_cabinet", 1.2, 0.58, 1.16),
  hearth: { w: 1.7, d: 0.5, h: 1.25, draw(k) { block(k, "oldBrick", 0, 0, 0.25, 1.7, 1.25, 0.5); for (const e of [-0.64, 0.64]) bit(k, "oldBrick", e, 0, 0.25, 0.42, 1.12, 0.5); bit(k, "oldBrick", 0, 0.82, 0.25, 0.9, 0.3, 0.5); bit(k, "rubber", 0, 0, 0.06, 0.9, 0.84, 0.06, 0x555555); bit(k, "limewash", 0, 1.12, 0.28, 1.86, 0.11, 0.6, 0xe8dccb, { bevel: 0.025 }); bit(k, "blocks", 0, 0, 0.62, 1.7, 0.05, 0.5, 0xc8c0b8); for (const [x, r] of [[-0.14, 0.3], [0.1, -0.2], [0, 0.1]] as const) k.cyl("wood", x - 0.22, 0.08 + Math.abs(r) * 0.2, 0.24 + r * 0.2, 0.05, 0.05, 0.5, 7, { roll: -Math.PI / 2 + r * 0.3, solid: false, tint: 0x5a4030 }); bit(k, "lampAmber", 0, 0.03, 0.25, 0.42, 0.05, 0.16); k.lamp([0, 0.75, 1.2], 0xff9040, 9, 6); k.prop("brass_vase_03", -0.6, 1.23, 0.28, 0); } },
  crates: { w: 1.5, d: 0.8, h: 0.9, draw(k) { k.prop("wooden_crate_02", -0.4, 0, 0.42, k.rand(-0.2, 0.2)); k.prop("wooden_crate_01", 0.36, 0, 0.36, k.rand(-0.2, 0.2)); k.prop("wooden_crate_02", -0.38, 0.45, 0.4, k.rand(0.1, 0.4), 0.85); } },
  barrels: { w: 1.4, d: 0.75, h: 0.95, draw(k) { k.prop("barrel_03", -0.36, 0, 0.36, k.rand(0, 3)); k.prop("barrel_03", 0.34, 0, 0.36, k.rand(0, 3)); } },
  sacks: { w: 1.5, d: 0.7, h: 0.75, draw(k) { block(k, "cloth", 0, 0, 0.34, 1.4, 0.55, 0.6); for (const [x, y, z] of [[-0.4, 0, 0.34], [0.36, 0, 0.36], [0, 0.24, 0.32], [-0.35, 0.46, 0.3]] as const) k.sack("cloth", x, y, z, 0.76, 0.28, 0.5, k.rand(-0.2, 0.2), k.pick([0xd8c4a0, 0xc8b08c, 0xe0d0b0])); } },
  hay: { w: 1.7, d: 0.95, h: 0.95, draw(k) { for (const [x, y, t] of [[-0.42, 0, 0.04], [0.42, 0, -0.05], [0.02, 0.46, 0.1]] as const) { k.box("cloth", x, y, 0.46, 0.82, 0.46, 0.86, { yaw: t, tint: 0xd8b058, bevel: 0.05 }); for (const e of [-0.2, 0.2]) bit(k, "wood", x + e, y - 0.004, 0.46, 0.02, 0.47, 0.87, 0x8a6a30, { yaw: t }); } } },
  bench: { w: 2, d: 0.8, h: 0.92, draw(k) { block(k, "wood", 0, 0.7, 0.4, 2, 0.2, 0.8); block(k, "wood", 0, 0, 0.3, 1.8, 0.7, 0.5); bit(k, "wood", 0, 0.8, 0.4, 2, 0.1, 0.8, 0xb08860, { bevel: 0.015 }); for (const x of [-0.88, 0.88]) for (const z of [0.1, 0.7]) bit(k, "wood", x, 0, z, 0.1, 0.8, 0.1, 0x8a6448); bit(k, "wood", 0, 0.24, 0.4, 1.8, 0.05, 0.66, 0x9a7450); bit(k, "wood", 0, 1.2, 0.02, 2, 0.75, 0.03, 0x9a7a58); for (let i = 0; i < 8; i++) { const x = -0.84 + i * 0.24, h = k.rand(0.2, 0.42); bit(k, k.rand() < 0.5 ? "zinc" : "wood", x, 1.8 - h, 0.06, 0.05, h, 0.03, k.pick([0xb8c0c4, 0xa04a3a, 0xc89060])); } k.prop("metal_tool_chest", 0.5, 0.9, 0.4, 0.1); bit(k, "enamel", -0.6, 0.9, 0.56, 0.2, 0.16, 0.26, 0x3f5d70); } },
  lockers: { w: 1.6, d: 0.45, h: 1.9, draw(k) { block(k, "shutter", 0, 0, 0.225, 1.6, 1.9, 0.45); for (let i = 0; i < 4; i++) { const x = -0.6 + i * 0.4; bit(k, "enamel", x, 0.06, 0.22, 0.385, 1.84, 0.42, i % 2 ? 0x6a8a8c : 0x7a9a98, { bevel: 0.012 }); for (const y of [1.5, 1.58, 1.66]) bit(k, "rubber", x, y, 0.434, 0.2, 0.02, 0.006); bit(k, "zinc", x + 0.13, 0.95, 0.44, 0.025, 0.12, 0.03); } } },
  machine: { w: 2.1, d: 1.1, h: 1.6, draw(k) { block(k, "shutter", 0, 0, 0.55, 2.0, 1.05, 1.0); block(k, "shutter", -0.6, 1.05, 0.5, 0.7, 0.55, 0.8); const g = k.pick([0x5a7a6a, 0x4a6a80, 0x8a7a4a]); bit(k, "enamel", 0, 0, 0.55, 2.0, 0.24, 1.0, shade(g, 0.6)); bit(k, "enamel", 0, 0.24, 0.55, 1.9, 0.62, 0.8, g, { bevel: 0.03 }); bit(k, "zinc", 0.25, 0.86, 0.55, 1.4, 0.14, 0.6); bit(k, "enamel", -0.6, 0.86, 0.5, 0.7, 0.74, 0.8, g, { bevel: 0.03 }); k.cyl("zinc", -0.22, 1.25, 0.5, 0.2, 0.2, 0.1, 16, { roll: -Math.PI / 2, solid: false }); k.cyl("zinc", -0.12, 1.25, 0.5, 0.04, 0.04, 0.9, 10, { roll: -Math.PI / 2, solid: false }); bit(k, "enamel", 0.8, 1.0, 0.5, 0.22, 0.42, 0.36, g); for (const x of [-0.75, -0.6, -0.45]) bit(k, x < -0.7 ? "lampAmber" : "rubber", x, 1.3, 0.906, 0.06, 0.06, 0.02); k.cyl("enamel", 0.45, 0.55, 0.98, 0.14, 0.14, 0.04, 14, { pitch: Math.PI / 2, solid: false, tint: 0xa04a3a }); } },
  boiler: { w: 1.6, d: 1.5, h: 2.1, draw(k) { k.cyl("enamel", 0, 0.12, 0.75, 0.62, 0.62, 1.7, 18, { tint: 0x9a4a3a }); k.cyl("enamel", 0, 1.82, 0.75, 0.62, 0.2, 0.22, 18, { solid: false, tint: 0x9a4a3a }); for (const y of [0.3, 0.95, 1.6]) k.cyl("zinc", 0, y, 0.75, 0.64, 0.64, 0.06, 18, { solid: false, caps: false }); k.cyl("concrete", 0, 0, 0.75, 0.75, 0.75, 0.12, 18, { solid: false }); bit(k, "rubber", 0, 0.42, 1.36, 0.42, 0.36, 0.05); bit(k, "lampAmber", 0, 0.5, 1.39, 0.26, 0.08, 0.02); k.cyl("zinc", 0, 2.0, 0.75, 0.14, 0.14, 1.0, 10, { solid: false }); } },
  bar: { w: 2.6, d: 0.4, h: 2.1, draw(k) { block(k, "wood", 0, 0, 0.2, 2.6, 2.1, 0.4); bit(k, "wood", 0, 0, 0.2, 2.6, 0.9, 0.4, 0x8a5c40); bit(k, "wood", 0, 0.9, 0.03, 2.6, 1.2, 0.04, 0x6a4430); for (const y of [0.9, 1.3, 1.7]) { bit(k, "woodLight", 0, y, 0.16, 2.5, 0.04, 0.26, 0xc08c60); for (let x = -1.16; x < 1.2; x += 0.17) if (k.rand() < 0.8) { const t = k.pick(GLASS), at: V3 = [x, y + 0.04, 0.15]; instead(k, () => { k.cyl("enamel", ...at, 0.04, 0.036, 0.2, 7, { solid: false, tint: t }); k.cyl("enamel", x, y + 0.24, 0.15, 0.015, 0.013, 0.08, 5, { solid: false, tint: t }); }, (g) => { const l = luck(at); spirit(standing(g, at), l, l(0.22, 0.31), l(0.034, 0.042)); }); } } } },
  piano: { w: 1.5, d: 0.65, h: 1.2, draw(k) { block(k, "wood", 0, 0, 0.3, 1.5, 1.2, 0.6); bit(k, "wood", 0, 0, 0.2, 1.5, 1.2, 0.36, 0x6a3f2c, { bevel: 0.02 }); bit(k, "wood", 0, 0.62, 0.46, 1.5, 0.1, 0.3, 0x6a3f2c); bit(k, "limewash", 0, 0.72, 0.5, 1.3, 0.015, 0.16, 0xf8f4ea); for (let i = 0; i < 18; i++) if (i % 7 !== 2 && i % 7 !== 6) bit(k, "rubber", -0.62 + i * 0.073, 0.735, 0.46, 0.03, 0.015, 0.09, 0x444444); bit(k, "cloth", 0, 1.0, 0.39, 0.5, 0.14, 0.01, 0xf0e8d8); bit(k, "wood", 0, 0, 1.0, 0.7, 0.46, 0.34, 0x7a4a34); } },
  generator: prop("portable_generator", 1.0, 0.7, 0.6),
  toolcart: prop("tool_cart", 1.25, 0.8, 0.95),
} satisfies Record<string, Item>;
export type ItemId = keyof typeof ITEMS;
/** Stands a piece of furniture at `x,y,z` with its back to that spot, facing `yaw` (0 looks along +z). */
export function item(k: Kit, id: ItemId, x: number, y: number, z: number, yaw = 0) { place(k, { x, y, z, yaw }, () => (ITEMS[id] as Item).draw(k)); }

export type Dress = "home" | "bedroom" | "shop" | "tavern" | "office" | "workshop" | "store" | "barn" | "barracks" | "empty";
/** What goes round the walls of each kind of room, most wanted first, and what stands in the middle. */
const ROOMS: Record<Dress, { walls: ItemId[]; middle?: "table" | "rug" | "crates"; lamp: "pendant" | "tube" | "lantern" }> = {
  home: { walls: ["kitchen", "sofa", "hearth", "bookcase", "cabinet", "desk"], middle: "table", lamp: "pendant" }, bedroom: { walls: ["bed", "wardrobe", "desk", "bookcase"], middle: "rug", lamp: "pendant" },
  shop: { walls: ["shelves", "counter", "shelves", "cabinet", "shelves"], middle: "rug", lamp: "pendant" }, tavern: { walls: ["bar", "piano", "barrels", "hearth", "bar"], middle: "table", lamp: "lantern" },
  office: { walls: ["desk", "bookcase", "desk", "lockers", "cabinet"], lamp: "tube" }, workshop: { walls: ["bench", "machine", "shelves", "toolcart", "machine", "lockers"], lamp: "tube" },
  store: { walls: ["crates", "shelves", "barrels", "sacks", "crates", "shelves"], middle: "crates", lamp: "lantern" }, barn: { walls: ["hay", "sacks", "bench", "hay", "barrels"], lamp: "lantern" },
  barracks: { walls: ["lockers", "bed", "crates", "bed", "bench"], middle: "table", lamp: "lantern" }, empty: { walls: [], lamp: "lantern" },
};
/**
 * Furnishes a room and hangs its lamp. `room` is the clear floor inside the walls and `keep` is what must stay clear of furniture: doorways, stairs, windows people climb through.
 * Nothing goes where it would leave less than a body's width to get by. `share` is how much of what fits is used.
 */
export function furnish(k: Kit, kind: Dress, room: Rect, y: number, high: number, keep: Rect[] = [], share = 0.8, /** where no lamp hangs: over stairs */ shafts: Rect[] = [], /** the roof over it, where there's no ceiling: how high it is at x, z */ under?: Under) {
  const [x0, x1, z0, z1] = room, w = x1 - x0, d = z1 - z0, R = ROOMS[kind], used: Rect[] = [...keep], clash = (r: Rect, pad: number) => used.some((u) => r[0] - pad < u[1] && r[1] + pad > u[0] && r[2] - pad < u[3] && r[3] + pad > u[2]);
  const walls = ([["z0", w], ["x1", d], ["z1", w], ["x0", d]] as const).map(([side, long]) => ({ side, long, at: 0.12 })).sort((a, b) => b.long - a.long), todo = [...R.walls]; let area = w * d * 0.3 * share;
  for (let n = 0; n < 26 && walls.length && todo.length && area > 0; n++) {
    const s = walls[n % walls.length]!, id = todo[0]!, it = ITEMS[id] as Item; if (s.at + it.w > s.long - 0.1 || it.d + 1.5 > (s.side[0] === "z" ? d : w)) { walls.splice(walls.indexOf(s), 1); if (!walls.length && todo.length > 1) todo.shift(); continue; }
    const m = s.at + it.w / 2, r: Rect = s.side === "z0" ? [x0 + s.at, x0 + s.at + it.w, z0, z0 + it.d] : s.side === "z1" ? [x1 - s.at - it.w, x1 - s.at, z1 - it.d, z1] : s.side === "x0" ? [x0, x0 + it.d, z1 - s.at - it.w, z1 - s.at] : [x1 - it.d, x1, z0 + s.at, z0 + s.at + it.w];
    if (clash(r, 0.1) || it.h > high - 0.1) { s.at += 0.5; continue; }
    if (s.side === "z0") item(k, id, x0 + m, y, z0 + 0.03, 0); else if (s.side === "z1") item(k, id, x1 - m, y, z1 - 0.03, Math.PI); else if (s.side === "x0") item(k, id, x0 + 0.03, y, z1 - m, Math.PI / 2); else item(k, id, x1 - 0.03, y, z0 + m, -Math.PI / 2);
    used.push([r[0] - 0.75, r[1] + 0.75, r[2] - 0.75, r[3] + 0.75]); area -= it.w * it.d; s.at += it.w + k.rand(0.3, 1.1); todo.push(todo.shift()!);
  }
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  if (R.middle && w > 3.8 && d > 3.8 && !clash([cx - 1, cx + 1, cz - 0.8, cz + 0.8], 0.3)) {
    if (R.middle !== "crates") { const t = k.pick([0xa04a3a, 0x3f6a78, 0x7a5a3a, 0x5a7a5a]); bit(k, "cloth", cx, y - 0.01, cz, 2.6, 0.024, 1.8, t); bit(k, "cloth", cx, y, cz, 2.3, 0.022, 1.5, 0xd8b078); }
    if (R.middle === "table" && w > 4.6 && d > 4.4) { k.prop("wooden_table_02", cx, y, cz, 0.06); k.prop("plastic_monobloc_chair_01", cx + 0.1, y, cz + 0.75, Math.PI + 0.2); k.prop("plastic_monobloc_chair_01", cx - 0.3, y, cz - 0.75, 0.3); k.prop("jug_01", cx + 0.2, y + 0.8, cz, 0.4); }
    if (R.middle === "crates" && w > 4.6 && d > 4.6) { k.prop("wooden_crate_02", cx, y, cz, 0.3); k.prop("wooden_crate_01", cx + 0.1, y + 0.45, cz, 0.6); }
  }
  const nx = Math.max(1, Math.round(w / 7)), nz = Math.max(1, Math.round(d / 7)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const x = x0 + (w * (i + 0.5)) / nx, z = z0 + (d * (j + 0.5)) / nz, top = y + high; if (shafts.some((r) => x > r[0] - 0.3 && x < r[1] + 0.3 && z > r[2] - 0.3 && z < r[3] + 0.3) && nx * nz > 1) continue; if (R.lamp === "tube") tubeLight(k, x, top, z, Math.min(2.4, w * 0.4), "x", undefined, 26, under); else pendant(k, x, top, z, R.lamp === "lantern" ? 0.3 : 0.4, 30, R.lamp === "lantern" ? IRON : k.pick([0x9c3f34, 0x4a7a70, 0xc8a050]), under); }
}

/** How far below a ceiling its light is baked from. Nearer than this and a coarse bake leaves a black patch over the lamp. */
const UNDER = 1.3;
/** How high a roof is at x, z, from inside. */
export type Under = (x: number, z: number) => number;
/** How a shade on a flex swings. */
export const SHADE = { light: true, toll: "lantern", weight: 0.45, most: 0.8 } as const;
/** Flex up to an open roof, for a light with no ceiling at `top` to hang from. */
const flex = (k: Kit, x: number, top: number, z: number, under: Under) => k.cyl("rubber", x, top, z, 0.012, 0.012, under(x, z) - top, 5, { solid: false, caps: false });
/** Shade on a flex from a ceiling at `top`, or from the roof `under` says is over it. It swings. */
export function pendant(k: Kit, x: number, top: number, z: number, drop = 0.4, power = 16, tint = 0x9c3f34, under?: Under) { hung(k, [x, under ? under(x, z) : top, z], () => { if (under) flex(k, x, top, z, under); k.cyl("rubber", x, top - drop, z, 0.01, 0.01, drop, 5, { solid: false }); k.cyl("enamel", x, top - drop - 0.2, z, 0.26, 0.07, 0.22, 16, { solid: false, tint }); k.cyl("lampWarm", x, top - drop - 0.2, z, 0.08, 0.06, 0.1, 10, { solid: false }); }, SHADE); k.lamp([x, top - Math.max(drop + 0.42, UNDER), z], 0xffcf9c, power, 8); }
/** Strip light against a ceiling at `top`, or on two flexes from the roof `under` says is over it, when it swings. */
export function tubeLight(k: Kit, x: number, top: number, z: number, long: number, axis: "x" | "z", tint = 0xe4ecff, power = 15, under?: Under) { const draw = () => { if (under) for (const e of [-0.4, 0.4]) flex(k, x + (axis === "x" ? e * long : 0), top, z + (axis === "z" ? e * long : 0), under); const [w, d] = axis === "x" ? [long, 0.16] : [0.16, long]; bit(k, "enamel", x, top - 0.07, z, w + 0.08, 0.07, d + 0.06); tubes(k, x, top - 0.1, z, axis === "x" ? w - 0.06 : 0.07, 0.04, axis === "x" ? 0.07 : d - 0.06, "cool"); }; if (under) hung(k, [x, under(x, z), z], draw, { yoke: axis === "x" ? [1, 0] : [0, 1], light: true, weight: 0.7, most: 0.45 }); else draw(); k.lamp([x, top - UNDER, z], tint, power, 8); }
/** Little bulbs on a sagging wire, out of doors. Each swings by itself. */
export function bulbs(k: Kit, a: V3, b: V3, n = 14, sag = 0.4, power = 7) { const p = k.cable(a, b, sag, 0.008); for (let i = 1; i < n; i++) { const q = p(i / n); hung(k, q, () => { bit(k, "rubber", q[0], q[1] - 0.09, q[2], 0.04, 0.07, 0.04); k.cyl("lampWarm", q[0], q[1] - 0.17, q[2], 0.028, 0.045, 0.09, 7, { solid: false }); }, { ...SHADE, most: 1 }); } for (const t of [0.3, 0.7]) { const q = p(t); k.lamp([q[0], q[1] - 0.3, q[2]], 0xffb870, power, 8); } }

/** A picture from the sign sheet, centred on a wall `y` up. */
export function poster(f: Face, id: SignId, u: number, y: number, scale = 1, o = 0.012) {
  const [px, py, pw, ph, metres] = SIGNS[id], w = (metres * scale) / 2, h = (w * ph) / pw, yaw = yawOf(f.side), c = Math.cos(yaw), s = Math.sin(yaw), [x, , z] = spot(f, u, y, o), e = 2;
  const P = (a: number, b: number): V3 => [x + c * a * w, y + b * h, z - s * a * w], U = (a: number, b: number): [number, number] => [(!!a !== f.k.mirrored ? px + pw - e : px + e) / SIGN_SHEET, 1 - (b ? py + e : py + ph - e) / SIGN_SHEET];
  f.k.poly("signs", [P(-1, -1), P(1, -1), P(1, 1), P(-1, 1)], [s, 0, c], [U(0, 0), U(1, 0), U(1, 1), U(0, 1)], 0xffffff, false);
}
/** Painted board with your own words on it. Capitals, digits and - ! . only (no B, J, Q, X, Z, 6, 8 or 9). */
export function signboard(f: Face, text: string, u: number, y: number, size = 0.5, o: { board?: Paint; ink?: number; lit?: boolean } = {}) {
  const w = textWidth(text, size), hi = size * 1.7, wide = w + size * 1.2, m = o.board ?? paint("wood", 0x4a6a60); on(f, m.surf, u, y, 0.05, wide, hi, 0.08, { tint: m.tint, bevel: 0.015 }); for (const q of [0, hi - 0.05]) on(f, "wood", u, y + q, 0.09, wide + 0.06, 0.05, 0.05, { tint: shade(m.tint, 0.7) });
  const yaw = yawOf(f.side), r: V3 = [Math.cos(yaw), 0, -Math.sin(yaw)], n: V3 = [Math.sin(yaw), 0, Math.cos(yaw)], c = spot(f, u, y + size * 0.35, 0.097);
  write(f.k, "limewash", letters(text, -w / 2, 0, size, 0.13), 0, (a, b) => [c[0] + r[0] * a, c[1] + b, c[2] + r[2] * a], n, o.ink ?? 0xf4ead4);
  if (o.lit) f.k.lamp(spot(f, u, y + hi + 0.5, GLOW), 0xffd9a8, 9, 6);
}
/** Rows of seats facing `yaw`, `cols` wide, with an aisle up the middle when there are five or more. `rise` lifts each row over the last. The backs are low enough to see and step over. */
export function seating(k: Kit, x: number, y: number, z: number, yaw: number, rows: number, cols: number, o: { kind?: "pew" | "seat"; rise?: number; tint?: number } = {}) {
  const pew = o.kind === "pew", tint = o.tint ?? (pew ? 0x9a6a48 : 0x8c3038), W = 0.56, aisle = cols >= 5 ? 1.3 : 0, D = pew ? 1.05 : 0.95, total = cols * W + aisle;
  place(k, { x, y, z, yaw }, () => { for (let r = 0; r < rows; r++) { const Y = r * (o.rise ?? 0), Z = -r * D; if (Y > 0) k.box("concrete", 0, 0, Z, total + 1.6, Y, D, { tint: 0xc8c0b8, bevel: 0.01 });
    for (const [a, n] of aisle ? [[-1, Math.floor(cols / 2)], [1, Math.ceil(cols / 2)]] as const : [[0, cols]] as const) { const w = n * W, cx = a * (aisle / 2 + w / 2); block(k, "wood", cx, Y, Z, w, 0.46, 0.44); block(k, "wood", cx, Y + 0.4, Z - 0.24, w, 0.42, 0.08);
      if (pew) { bit(k, "wood", cx, Y + 0.4, Z, w, 0.06, 0.44, tint); bit(k, "wood", cx, Y + 0.44, Z - 0.24, w, 0.42, 0.05, tint); for (const e of [-1, 1]) bit(k, "wood", cx + e * (w / 2), Y, Z - 0.04, 0.07, 0.86, 0.52, shade(tint, 0.8)); }
      else for (let i = 0; i < n; i++) { const sx = cx - w / 2 + W * (i + 0.5); bit(k, "cloth", sx, Y + 0.34, Z, W - 0.1, 0.12, 0.44, tint, { bevel: 0.03 }); bit(k, "cloth", sx, Y + 0.42, Z - 0.24, W - 0.08, 0.42, 0.1, tint, { bevel: 0.03 }); bit(k, "enamel", sx + W / 2, Y, Z - 0.04, 0.05, 0.6, 0.4, IRON); } } } });
}
/** Boarded stage with its front at `z1` and curtains at the back, `high` off the floor. Steps go up at both ends. */
export function stage(k: Kit, x0: number, x1: number, y: number, z0: number, z1: number, high = 0.9, tall = 4.4, tint = 0x8c2c34) {
  k.slab("wood", x0, x1, y, y + high - 0.06, z0, z1, { bevel: 0, tint: 0x6a4a3a }); k.slab("parquet", x0 - 0.04, x1 + 0.04, y + high - 0.06, y + high, z0, z1 + 0.06, { bevel: 0.01 });
  for (let x = x0; x < x1 - 0.2; x += 0.42) bit(k, "cloth", x + 0.21, y + high, z0 + 0.12 + (Math.round(x / 0.42) % 2 ? 0.06 : 0), 0.42, tall - high, 0.1, tint, { bevel: 0.03 }); bit(k, "wood", (x0 + x1) / 2, y + tall, z0 + 0.15, x1 - x0, 0.14, 0.24, 0xc8a050);
  for (const e of [x0, x1]) { bit(k, "cloth", e, y + high, z1 - 0.3, 0.9, tall - high, 0.24, tint, { bevel: 0.05 }); } bit(k, "cloth", (x0 + x1) / 2, y + tall - 0.6, z1 - 0.3, x1 - x0, 0.7, 0.2, tint); bit(k, "wood", (x0 + x1) / 2, y + tall + 0.1, z1 - 0.3, x1 - x0 + 1, 0.3, 0.3, 0xc8a050, { bevel: 0.03 });
  for (const s of [x0 + 0.6, x1 - 0.6]) for (let i = 0; i < 4; i++) k.box("wood", s, y, z1 + 0.2 + (3 - i) * 0.28, 1.0, (high * (i + 1)) / 5, 0.28, { bevel: 0.01, tint: 0x8a6448 }); for (let i = 0; i < 5; i++) { const x = x0 + ((x1 - x0) * (i + 0.5)) / 5; bit(k, "enamel", x, y + high, z1 - 0.06, 0.2, 0.12, 0.14, IRON); bit(k, "lampWarm", x, y + high + 0.02, z1 - 0.14, 0.14, 0.08, 0.03); } k.lamp([(x0 + x1) / 2, y + high + 1.8, z1 - 1.4], 0xffc890, 26, 10);
}
