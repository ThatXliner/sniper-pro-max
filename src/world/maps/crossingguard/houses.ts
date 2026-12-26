/** What keeps the street in Crossing Guard from being a row of boxes: a bar over an arcade, a house over the lane, a turret, a portico, attics, and a floor nobody finished. */
import type { Kit } from "../../kit";
import { balcony, mass, STYLES, type Style } from "../../parts/buildings";
import { beam, IRON, paint, pole, prism, STONE, type Paint, type Rect } from "../../parts/forms";
import { colonnade } from "../../parts/masonry";
import { tank } from "../../parts/steel";

const bare = (st: Style, o: Partial<Style>): Style => ({ ...st, ...o, window: { ...st.window, ...o.window } });

/** The corner bar. Its upstairs hangs over the pavement on arches, so you can run along under it, and there's a room on the roof. */
export function bar(k: Kit, [x0, x1, z0, z1]: Rect, y: number, out: number, south: boolean) {
  const low = bare(STYLES.townhouse, { wall: paint(south ? "limewash" : "tanBrick", south ? 0xe8d8b8 : 0xf4e4d8), quoins: false, crown: undefined, roof: { kind: "flat", m: paint("tarRoof") }, window: { kind: "shop", w: 2.2, h: 1.9, sill: 0.55, every: 4 } });
  const up = south ? bare(STYLES.timbered, { storey: 3.2, base: undefined, crown: undefined, roof: { kind: "flat", m: paint("terracotta", 0xf0d0c0) }, window: { ...STYLES.timbered.window, boxes: 0, every: 3.4 } }) : bare(STYLES.tenement, { storey: 3.2, base: undefined, wall: paint("tanBrick", 0xf4e4d8), arch: true, roof: { kind: "flat", m: paint("terracotta", 0xf0d0c0) }, window: { ...STYLES.tenement.window, w: 0.95, h: 1.8, sill: 0.6, every: 2.8 } });
  const below = mass(k, { x0, x1, z0, z1, y, floors: 1, style: low, faces: ["x-", "x+", "z-", "z+"], doors: [["z-", (x0 + x1) / 2, 0, { w: 2, shut: true }]] });
  colonnade(k, "z-", out + 0.28, x0 + 0.3, x1 - 0.3, y, { bay: 2.9, high: 2.3, top: 3.2, m: low.wall, thick: 0.5 });
  const above = mass(k, { x0, x1, z0: out, z1, y: y + 3.2, floors: 1, style: up, faces: ["x-", "x+", "z-", "z+"] });
  // the room on the roof, set back at the corner
  const den = mass(k, { x0: x0 + 0.6, x1: x0 + 5, z0: out + 1.6, z1: out + 6.4, y: y + 6.4, floors: 1, style: bare(STYLES.cottage, { storey: 2.5, wall: paint("limewash", south ? 0xe8c0a0 : 0xc0d4d0), base: undefined, quoins: false, roof: { kind: "gable", m: paint("roof"), pitch: 0.6, over: 0.4 } }), faces: ["x-", "x+", "z-", "z+"], ridge: "z" });
  return { below, above, den };
}
/** A room somebody built across the lane. Run under it, or over its tiles from one roof to the next. */
export function across(k: Kit, [x0, x1, z0, z1]: Rect, y: number, south: boolean) {
  const st = bare(STYLES.cottage, { storey: 2.7, wall: south ? paint("wood", 0xb89878) : paint("siding", 0xa8c0bc), base: undefined, quoins: false, chimney: undefined, window: { ...STYLES.cottage.window, every: 2.2 }, roof: { kind: "gable", m: paint("roof", 0xf0e0d8), pitch: 0.55, over: 0.4 } });
  mass(k, { x0, x1, z0, z1, y, floors: 1, style: st, faces: ["z-", "z+"], ridge: "x" });
  for (const z of [z0 + 0.3, (z0 + z1) / 2, z1 - 0.3]) { beam(k, paint("wood", 0x8a6a50), [x0, y - 0.12, z], [x1, y - 0.12, z], 0.22, 0.24); for (const [a, b] of [[x0, x0 + 0.9], [x1, x1 - 0.9]] as const) beam(k, paint("wood", 0x8a6a50), [a, y - 1, z], [b, y - 0.2, z], 0.16, 0.16); }
}
/** A round turret on a corner, from the first floor up past the roof. */
export function turret(k: Kit, x: number, y: number, z: number, r: number, high: number, wall: Paint, cone: Paint) {
  const trim = paint("limewash", STONE); k.cyl(trim.surf, x, y - 0.9, z, 0.35, r, 0.9, 20, { tint: trim.tint }); k.cyl(wall.surf, x, y, z, r, r, high, 20, { tint: wall.tint }); for (const h of [0, 3.4, high - 0.3]) k.cyl(trim.surf, x, y + h, z, r + 0.12, r + 0.12, 0.2, 20, { solid: false, tint: trim.tint });
  k.cyl(cone.surf, x, y + high, z, r + 0.4, 0.05, r * 2.1, 20, { tint: cone.tint }); k.cyl("enamel", x, y + high + r * 2.1 - 0.1, z, 0.03, 0.02, 1.1, 6, { solid: false, tint: 0xd8b04a });
  for (let h = 0.75; h < high - 1.8; h += 3.4) for (let i = 0; i < 5; i++) { const a = -Math.PI * (0.9 - i * 0.2), c = Math.cos(a), s = Math.sin(a); for (const [surf, w, e, d, t] of [["limewash", 0.86, 1.86, 0, STONE], ["pane", 0.62, 1.6, 0.05, 0xffffff]] as const) k.box(surf, x + c * (r * 0.985 + d), y + h + (1.86 - e) / 2, z + s * (r * 0.985 + d), w, e, 0.08, { yaw: Math.PI / 2 - a, solid: false, bevel: 0, tint: t }); }
}
/** Four columns and a flat lid over a front door. The lid is a terrace under the first-floor windows. */
export function portico(k: Kit, x: number, z: number, out: number, y: number, top: number, tint: number) {
  const m = paint("limewash", tint); for (const u of [-3.1, -1.5, 1.5, 3.1]) { k.box(m.surf, x + u, y - 0.2, out + 0.45, 0.72, 0.4, 0.72, { tint }); k.cyl(m.surf, x + u, y + 0.2, out + 0.45, 0.29, 0.24, top - y - 0.95, 16, { tint }); k.box(m.surf, x + u, top - 0.75, out + 0.45, 0.66, 0.2, 0.66, { tint, solid: false }); }
  k.slab(m.surf, x - 3.6, x + 3.6, top - 0.55, top - 0.1, out, z, { tint, bevel: 0.03 }); k.slab("slab", x - 3.75, x + 3.75, top - 0.1, top, out - 0.15, z, { tint: 0xe8e0d8, bevel: 0.03 });
}
/** What stands over the middle of a front: a stone gable, or one that goes up in steps. */
export function crest(k: Kit, x: number, z: number, y: number, w: number, m: Paint, steps: boolean) {
  if (!steps) { prism(k, m, "z", z, z + 0.4, [[x - w, y], [x + w, y], [x, y + w * 0.5]]); for (const s of [-1, 1]) beam(k, paint("limewash", STONE), [x + s * (w + 0.1), y + 0.05, z + 0.15], [x, y + w * 0.5 + 0.1, z + 0.15], 0.6, 0.18, true); k.cyl("limewash", x, y + w * 0.2, z - 0.02, 0.42, 0.42, 0.06, 20, { pitch: -Math.PI / 2, solid: false, tint: 0x4a5a60 }); return; }
  for (let i = 0; i < 4; i++) { const h = w * (1 - i * 0.24); k.slab(m.surf, x - h, x + h, y + i * 0.6, y + (i + 1) * 0.6, z, z + 0.4, { bevel: 0, tint: m.tint }); for (const s of [-1, 1]) k.box("limewash", x + s * (h - w * 0.12), y + (i + 1) * 0.6, z + 0.2, w * 0.24 + 0.1, 0.09, 0.52, { tint: STONE, solid: false }); }
}
/** Another floor, as far as it got: columns with their rods showing, beams, and half a slab. */
export function unfinished(k: Kit, [x0, x1, z0, z1]: Rect, y: number) {
  const C = paint("concrete", 0xe0d8cc), H = 2.9, xs = [x0 + 0.2, (x0 + x1) / 2, x1 - 0.2], zs = [z0 + 0.2, z1 - 0.2];
  for (const x of xs) for (const z of zs) { k.box(C.surf, x, y, z, 0.36, H, 0.36, { tint: C.tint, bevel: 0.02 }); if (x === xs[2]) for (const [a, b] of [[-0.1, -0.1], [0.1, -0.1], [-0.1, 0.1], [0.1, 0.1]] as const) pole(k, paint("rust"), [x + a, y + H, z + b], [x + a * 1.8, y + H + 0.9, z + b * 1.4], 0.015); }
  for (const z of zs) beam(k, C, [x0, y + H - 0.16, z], [x1, y + H - 0.16, z], 0.3, 0.32, true); for (const x of xs) beam(k, C, [x, y + H - 0.16, z0], [x, y + H - 0.16, z1], 0.3, 0.32, true); k.slab(C.surf, x0 - 0.15, xs[1]! + 0.4, y + H, y + H + 0.16, z0 - 0.15, z1 + 0.15, { tint: C.tint, bevel: 0.02 });
  for (let i = 0; i < 4; i++) k.slab("blocks", x0 + 0.4, xs[1]! - 0.2 - i * 0.5, y + i * 0.24, y + (i + 1) * 0.24, z1 - 0.3, z1 - 0.1, { bevel: 0.01, tint: 0xd0c8c0 });
}
/** An attic on the bit of a block that still has walls: a tall tiled gable, or a tin box with a water tank on it. */
export function attic(k: Kit, [x0, x1, z0, z1]: Rect, y: number, wall: Paint, gable: boolean) {
  const room = mass(k, { x0, x1, z0, z1, y: y - 0.26, floors: 1, style: bare(gable ? STYLES.townhouse : STYLES.tenement, { storey: 2.5, wall, base: undefined, quoins: false, bands: false, crown: undefined, chimney: undefined, window: { kind: "casement", w: 0.9, h: 1.2, sill: 0.8, every: 2.4 }, arch: gable, roof: gable ? { kind: "gable", m: paint("roof"), pitch: 0.8, over: 0.3 } : { kind: "flat", m: paint("tarRoof") } }), faces: ["x-", "x+", "z-", "z+"], ridge: "z" });
  if (!gable) tank(k, (x0 + x1) / 2, y + 2.24, (z0 + z1) / 2, { r: 1.05, high: 1.7, legs: 1.1 });
  return room;
}
/** Shade on a roof: posts and a sheet of tin you can stand on, with a table under it. */
export function shade(k: Kit, [x0, x1, z0, z1]: Rect, y: number, tin: number) {
  for (const x of [x0 + 0.15, x1 - 0.15]) for (const z of [z0 + 0.15, z1 - 0.15]) k.box("wood", x, y, z, 0.12, 2.4, 0.12, { tint: 0xa88868 }); for (const z of [z0 + 0.15, z1 - 0.15]) beam(k, paint("wood", 0xa88868), [x0, y + 2.42, z], [x1, y + 2.42, z], 0.1, 0.14);
  k.slab("corrugated", x0 - 0.3, x1 + 0.3, y + 2.5, y + 2.56, z0 - 0.3, z1 + 0.3, { tint: tin, bevel: 0 });
}
/** Balconies along a front, each `[along, height, width]`. */
export const balconies = (k: Kit, z: number, list: [number, number, number][]) => { for (const [u, y, w] of list) balcony({ k, side: "z-", at: z }, u, y, w, 1.15, { tint: IRON }); };
