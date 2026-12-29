import type { Kit, MapPlan } from "../kit";
import { behind, bed, bollard, bottle, ceiling, chalkboard, coil, dado, fender, fishSlab, gondolaFittings, keg, mask, mug, near, oar, pare, picture, produce, rolled, runs, sandHeap, sandbags, shopWindow, shutShop, slippers, soaked, table, tarpaulin, tideline, tub, wellHead, workbench } from "./highwater/dressing";
import { bell } from "../parts/bells";
import { balcony, building, flowerBox, mass, skyline, STYLES, type Built, type Style } from "../parts/buildings";
import { CREAM, IRON, STONE, around, beam, on, paint, pole, prism, solid, type Dir, type Face, type Gap, type Paint, type Rect, type V2, type V3 } from "../parts/forms";
import { dressed } from "../parts/fronts";
import { cypress, ivy, olive } from "../parts/green";
import { floating, instead, lathe, luck, seen } from "../parts/hand";
import { afloat, flats } from "../parts/hung";
import { furnish, signboard, type Dress } from "../parts/inside";
import { colonnade, lowWall } from "../parts/masonry";
import { mix, rgb, skin } from "../parts/mesh";
import { lit } from "../parts/moods";
import { place, Plan } from "../parts/plan";
import { skiff } from "../parts/vehicles";
import { weather } from "../parts/wear";
import { bridge, landing, rail, ramp, stairs, takeoff, wallLamp } from "../parts/ways";
import { barrels, crates, lampPost, stall, umbrella } from "../parts/yard";

/*
 * A canal city on the morning of a flood. The canal bends one way at each end and widens in the middle round an islet, with a bell tower on it that everybody can see and be seen from.
 * It's drawn for z > 0 and turned half way round. Each side has a palace and the square on its own right hand, and a boatyard over the water on its left.
 * Three bridges: a roofed one with shops, a pair of humpbacked stone ones by way of the islet, and a closed one up in the air between two palaces, whose top joins the roofs.
 * The water is only chest deep, so falling in costs you your view and not your life.
 */
const plan = new Plan("turn"), WATER = -0.14, BED = -0.98, END = 57, SIDE = 25, F1 = 4, TOP = 8, ARCADE = 5.2;
/** The canal away from the middle runs between these, for z over 14. */
const WEST = -8, EAST = 3, BASIN = 12, ISLE: [number, number] = [5.6, 9.4];

const PLASTER = { rose: paint("rosePlaster", 0xffe4d8), ochre: paint("ochre", 0xffe8c0), cream: paint("limewash", 0xfff0d8), brick: paint("oldBrick", 0xffe0d0), sea: paint("blue", 0xf0fcff) } satisfies Record<string, Paint>;
/** Green and murky: the less green in a water tint, the less far down you see. The flood is only rain and canal, a thumb deep. */
const CANAL = 0xffa884, FLOOD = 0xffc0a8;
const TILE = paint("roof", 0xf4ece4), BRICK = paint("oldBrick", 0xffe4d4);
const palace = (wall: Paint, shutter: number): Style => ({ ...STYLES.townhouse, wall, inner: paint("limewash", 0xfff4e0), storey: F1, thick: 0.36, arch: true, crown: "cornice", trim: paint("limewash", 0xf8f0e4), window: { ...STYLES.townhouse.window, h: 1.8, w: 1.25, every: 2.6, shutters: [shutter], boxes: 0.2 }, door: { ...STYLES.townhouse.door, tint: shutter, h: 2.6 }, roof: { kind: "flat", m: paint("terracotta", 0xffe8dc) } });
/** This side's reds, that side's greens. */
const gothic = (s: Style): Style => ({ ...s, upper: paint("oldBrick", plan.by(0xffe4cc, 0xf0e0dc)), crown: undefined, quoins: false, window: { ...s.window, w: 0.95, h: 1.95, every: 1.9, shutters: undefined, boxes: 0.3 }, roof: { kind: "merlons", m: paint("terracotta", 0xffe8dc) } });
const own = () => plan.by(palace(PLASTER.rose, 0x3f6f5a), palace(PLASTER.sea, 0x8a4a3a)), other = () => plan.by(palace(PLASTER.ochre, 0x5a7a4a), palace(PLASTER.cream, 0x3f6a84));

/** What the water has done to the walls so far. */
function wet(g: Kit, h: Houses) {
  const on = (side: Dir, at: number): Face => ({ k: g, side, at }); soaked(g, h.home.fronts); soaked(g, h.far.fronts);
  // the wall behind the shops, the end of the arcade, and the long bare one past it
  tideline(on("x-", SIDE - 0.4), 26.5, 46.4, [], { high: 0.6, brick: false }); tideline(on("x-", SIDE - 0.4), 46.6, END, [], { high: 0.9 }); weather(on("x-", SIDE - 0.4), { from: 46.6, to: END, y0: 0, y1: 3.6, cracks: 0.8, brick: 0.7, fade: 0.8, streaks: 0.4 }); runs(on("x-", SIDE - 0.4), 46.6, END, 3.6, 1.5); tideline(on("z-", 46.5), 6.5, 19.5, [], { high: 0.7 }); tideline(on("x+", 6.7), 42.8, 46.4, []); tideline(on("x-", 6.3), 42.7, 46.4, []);
  // the quays, wetter than anything
  for (const [side, at, a, b] of [["x-", EAST, 14.2, END], ["x+", WEST, 14.2, END], ["x-", BASIN, 0, 14], ["x+", -BASIN, 0, 14]] as const) runs(on(side, at + (side === "x-" ? -0.02 : 0.02)), a, b, -0.18, 0.3, 0.8, 0.03);
}

/** The rooms: paint on the walls, things on them, and whatever got carried up out of the wet. */
function indoors(g: Kit) {
  const inside = (side: Dir, at: number): Face => ({ k: g, side, at }), hole = (at: number, w: number, lo = 0, hi = 3): Gap => ({ at, w: w + 0.1, lo, hi }), l = luck([12, 0, 21], 57);
  // the palace on the square: masks downstairs, and the family over the shop
  const [x0, x1, z0, z1] = [7.4, 16.6, 17.4, 26], wine = plan.by(0x7a2f38, 0x2f5a6a), up = plan.by(0x5f7f78, 0x8a5a48); dado(inside("z+", z0), x0, 15.2, 0, 1.1, wine, [hole(10.4, 1.4)]); dado(inside("x+", x0), z0, z1, 0, 1.1, wine, [hole(23.4, 1.6)]); dado(inside("z-", z1), x0, 16.5, 0, 1.1, wine, [hole(10, 1.6)]);
  for (const [f, u, n] of [[inside("z+", z0), 12.9, 6], [inside("x+", x0), 19.6, 7]] as const) { const W = n * 0.34 + 0.16; pare(g, () => { on(f, "cloth", u, 1.42, 0.012, W, 1.12, 0.02, { tint: 0x2a2026 }); for (const y of [1.38, 2.52]) on(f, "wood", u, y, 0.025, W + 0.08, 0.05, 0.05, { tint: 0x9a7040 }); for (const e of [-1, 1]) on(f, "wood", u + e * (W / 2 + 0.02), 1.38, 0.025, 0.05, 1.19, 0.05, { tint: 0x9a7040 }); }, behind(f.side)); for (let j = 0; j < 2; j++) for (let i = 0; i < n; i++) if (!l.one(11)) mask({ ...f, at: f.at + 0.022 }, u + (i - (n - 1) / 2) * 0.34, 1.72 + j * 0.5, l, l(0.95, 1.12)); }
  ceiling(g, x0, x1, z0, z1, F1 - 0.24, { beams: [18.6, 20.4, 22.2, 24, 25.6], stop: [x0, 15.2] }); picture(inside("x+", x0), 21.75, 1.95, 0.42, 0.56); slippers(g, [8.3, 0.013, 24.9], 1.9, 0xb84a4a); for (const [side, at, a, b, gaps] of [["z+", z0, x0, 15.2, [hole(10.4, 1.4)]], ["x+", x0, z0, z1, [hole(23.4, 1.6)]], ["z-", z1, x0, 16.5, [hole(10, 1.6)]]] as const) tideline(inside(side, at), a, b, gaps, { high: 0.42, brick: false, y: 0.13, out: 0.012, much: 0.8 });
  // upstairs
  const Y = F1 + 0.001; dado(inside("z+", z0), x0, 15.2, Y, 0.95, up, [hole(12, 1.7, 4.9, 8), hole(15, 1.4, 4, 7)]); dado(inside("z-", z1), x0, 15.2, Y, 0.95, up, [hole(9.6, 1.4, 4, 7), hole(13.6, 1.7, 4.9, 8)]); dado(inside("z-", 21.53), x0, 15.05, Y, 0.95, up, [hole(9.4, 1.5, 4, 7)]); dado(inside("z+", 21.67), x0, 15.05, Y, 0.95, up, [hole(9.4, 1.5, 4, 7)]); dado(inside("x+", x0), z0, z1, Y, 0.95, up, [hole(19.5, 1.7, 4, 7), hole(21.6, 0.2, 4, 8)]);
  ceiling(g, x0, x1, z0, z1, TOP - 0.265, { beams: [18.3, 19.8, 22.9, 24.6], stop: [x0, 15.2], plaster: { tint: 0xf4ead8, skip: [15.2, 16.7, 19.3, 24.5] } }); picture(inside("z-", 21.53), 11.6, F1 + 1.75, 0.95, 0.62); picture(inside("z-", 21.53), 13.5, F1 + 1.8, 0.44, 0.58); picture(inside("z+", 21.67), 13, F1 + 1.75, 0.8, 0.54); picture(inside("z+", 21.67), 11.2, F1 + 1.8, 0.42, 0.56); picture(inside("x+", x0), 23.6, F1 + 1.75, 0.8, 0.56);
  rolled(g, [14.85, F1 + 0.13, 22.2], [14.7, F1 + 0.12, 24.4], 0.12, 0x8a3038); rolled(g, [14.55, F1 + 0.1, 22.3], [14.46, F1 + 0.1, 24.1], 0.1, 0x3a5a7a); slippers(g, [10.8, F1 + 0.004, 19.6], 0.5, 0x4a6a8a);
  // the one across the water: a tavern, and somebody's room
  const [a0, a1, c0, c1] = [-20.6, -12.4, 9.4, 21.6], green = plan.by(0x3f5f4a, 0x7a4a34), blue = plan.by(0x8a7a9a, 0x5f7a6a); dado(inside("z+", c0), a0, a1, 0, 1.15, green, [hole(-15, 1.4)]); dado(inside("x-", a1), c0, c1, 0, 1.15, green, [hole(15.6, 1.6), hole(11.6, 1.4, 0.9, 3), hole(17.6, 0.2)]); dado(inside("z-", 17.53), -19.05, a1, 0, 1.15, green, [hole(-14, 1.5)]); dado(inside("z+", 17.67), -19.05, a1, 0, 1.15, green, [hole(-14, 1.5)]); dado(inside("z-", c1), -19.2, a1, 0, 1.15, green, [hole(-15.6, 1.4)]);
  for (const [side, at, a, b, gaps] of [["z+", c0, a0, a1, [hole(-15, 1.4)]], ["z-", 17.53, -19.05, a1, [hole(-14, 1.5)]], ["z+", 17.67, -19.05, a1, [hole(-14, 1.5)]], ["z-", c1, -19.2, a1, [hole(-15.6, 1.4)]]] as const) tideline(inside(side, at), a, b, gaps, { high: 0.42, brick: false, y: 0.13, out: 0.012, much: 0.8 });
  dado(inside("x+", a0), c0, 14.6, 0, 1.15, green); dado(inside("x+", a0), c0, 14.7, Y, 0.95, blue);
  ceiling(g, a0, a1, c0, c1, F1 - 0.24, { beams: [10.6, 12.4, 14.2, 16, 18.9, 20.4], stop: [-19.1, a1] }); chalkboard(inside("z-", 17.53), -16.9, 1.5, ["TODAY", "SOUP", "WET BREAD", "NO EELS"]); picture(inside("z-", 17.53), -18.2, 1.9, 0.7, 0.5); picture(inside("z+", 17.67), -16, 1.85, 0.9, 0.6); picture(inside("z+", 17.67), -17.6, 1.9, 0.42, 0.56);
  dado(inside("z+", c0), a0, a1, Y, 0.95, blue, [hole(-15, 1.7, 4.9, 8)]); dado(inside("x-", a1), c0, c1, Y, 0.95, blue, [hole(19.5, 1.7, 4, 7), hole(13, 1.7, 4.9, 8)]); dado(inside("z-", c1), -19.2, a1, Y, 0.95, blue, [hole(-13.8, 1.4, 4, 7)]); ceiling(g, a0, a1, c0, c1, TOP - 0.265, { beams: [10.8, 13.2, 15.6, 18, 20.2], stop: [-19.2, a1], plaster: { tint: 0xf0e6d8, skip: [-20.7, -19.2, 14.8, 20] } });
  picture(inside("x-", a1), 16.2, F1 + 1.75, 0.95, 0.62); picture(inside("x-", a1), 10.6, F1 + 1.8, 0.44, 0.58); picture(inside("z-", c1), -16.4, F1 + 1.75, 0.8, 0.54); rolled(g, [-12.75, F1 + 0.12, 16.9], [-12.7, F1 + 0.12, 14.7], 0.12, 0x5a3a6a); slippers(g, [-17.4, F1 + 0.004, 12.2], 2.6, 0xc87848);
  // the corridor between them
  for (const [side, at] of [["z+", 18.4], ["z-", 20.6]] as const) for (const [i, u] of [-11.3, -6.9, -5.2, 0.2, 1.9, 6.4].entries()) if (i % 3 || side === "z+") picture(inside(side, at), u, F1 + 1.75, i % 2 ? 0.8 : 0.42, i % 2 ? 0.54 : 0.56);
  // the boat shed: oars, paint and rope
  for (let i = 0; i < 4; i++) oar(g, [-19.5 - i * 0.34, 0.02, 38.1 + (i % 2) * 0.1], [-19.55 - i * 0.32, 2.7 + (i % 2) * 0.2, 38.68], [0xc03a34, 0x2f6f9a, 0xe0b850, 0xf0e8d8][i]!); coil(g, [-15.4, 0.012, 34.8], 0.26); coil(g, [-19.4, 0.012, 31.6], 0.2, 0x8a9a8a); for (const [x, z, c] of [[-16, 32.1, 0x2a3034], [-15.75, 32.3, 0xb83a34], [-18.6, 34.9, 0xe0dcd0]] as const) { lathe(g, "paint", [x, 0.012, z], [[0.085, 0], [0.085, 0.17], [0.092, 0.175], [0.078, 0.175], [0.078, 0.14], [0, 0.14]], { seg: 10, tint: (_, j) => rgb(j > 3 ? c : 0xa8aca8) }); }
}

interface Houses { home: Built; far: Built; yard: Built }
function half(k: Kit) { ground(k); adrift(k); const h = houses(k); square(k); sighs(k); crossings(k); boatyard(k); market(k); court(k); edges(k); seen(k, (g) => { wet(g, h); indoors(g); }); fights(h); }

// ---------------------------------------------------------------- ground and water
function ground(k: Kit) {
  const pave = (x0: number, x1: number, z0: number, z1: number, tint = 0xf4e8dc) => k.slab("blocks", x0, x1, BED - 0.4, 0, z0, z1, { bevel: 0, tint });
  pave(BASIN, SIDE, 0, 14); pave(EAST, SIDE, 14, END, 0xe8dcd4); pave(-SIDE, -BASIN, 0, 14); pave(-SIDE, WEST, 14, END, 0xe8dcd4);
  k.slab("mud", -BASIN, BASIN, BED - 0.3, BED, 0, 14, { bevel: 0, tint: 0xa8b098 }); k.slab("mud", WEST, EAST, BED - 0.3, BED, 14, END, { bevel: 0, tint: 0xa8b098 });
  k.slab("water", -BASIN, BASIN, WATER - 0.02, WATER, 0, 14, { solid: false, bevel: 0, tint: CANAL }); k.slab("water", WEST, EAST, WATER - 0.02, WATER, 14, END, { solid: false, bevel: 0, tint: CANAL });
  const rim = (a: [number, number], b: [number, number]) => { const X = a[1] === b[1], [p, q] = X ? [a[0], b[0]] : [a[1], b[1]], n = Math.max(1, Math.round((q - p) / 1.5)); for (let i = 0; i < n; i++) { const u = p + ((q - p) * i) / n + 0.006, v = p + ((q - p) * (i + 1)) / n - 0.006, t = k.rand() < 0.3 ? 0xe0d4c4 : 0xf4ece0; if (X) k.slab("limewash", u, v, -0.2, 0.035, a[1] - 0.22, a[1] + 0.22, { bevel: 0.025, tint: t }); else k.slab("limewash", a[0] - 0.22, a[0] + 0.22, -0.2, 0.035, u, v, { bevel: 0.025, tint: t }); } };
  rim([BASIN, 0], [BASIN, 14]); rim([EAST, 14], [BASIN, 14]); rim([EAST, 14], [EAST, END]); rim([-BASIN, 0], [-BASIN, 14]); rim([-BASIN, 14], [WEST, 14]); rim([WEST, 14], [WEST, END]);
  // weed along the water line
  for (const [x, z0, z1] of [[BASIN - 0.02, 0, 14], [EAST - 0.02, 14, END], [-BASIN + 0.02, 0, 14], [WEST + 0.02, 14, END]] as const) k.slab("mud", x - 0.02, x + 0.02, BED, WATER + 0.06, z0, z1, { solid: false, bevel: 0, tint: 0x6a7a58 });
  // steps up out of the water, two to a side
  for (const [x, z, d] of [[EAST - 0.9, 37.6, "z+"], [WEST + 0.9, 24.4, "z-"], [BASIN - 0.9, 9.2, "z+"]] as [number, number, Dir][]) { const [, , hz] = stairs(k, x, BED, z, d, 1.7, -BED, { m: paint("limewash", 0xe0d8cc) }), e = d === "z+" ? 1 : -1; k.slab("limewash", x - 0.85, x + 0.85, BED, 0, Math.min(hz, hz + e * 1.2), Math.max(hz, hz + e * 1.2), { bevel: 0, tint: 0xe0d8cc }); }
  poles(k, EAST - 0.45, 30.2); poles(k, EAST - 0.45, 46.8); poles(k, WEST + 0.45, 28); poles(k, BASIN - 0.45, 12.6); poles(k, -BASIN + 0.45, 8.4);
}
/** Mooring poles in the colours of whoever's palace it is. */
function poles(k: Kit, x: number, z: number) { const c = plan.by(0xc03a34, 0x2f6f9a); for (const [dx, dz, h] of [[0, 0, 2.6], [0.1, 0.75, 2.3]] as const) { for (let i = 0; i < 9; i++) k.cyl("paint", x + dx, BED + (i * (h - BED)) / 9, z + dz, 0.085, 0.085, (h - BED) / 9, 8, { solid: false, tint: i % 2 ? 0xf4ece0 : c }); k.cyl("paint", x + dx, h, z + dz, 0.11, 0.03, 0.22, 8, { solid: false, tint: 0xe0b850 }); } }

/** What a flood picks up: leaves and petals off the window boxes, drawn out along the walls by the wind, and the odd board and bottle. Only ever drawn, and with dice of its own, so the bake and the way about stay as they are. */
function adrift(k: Kit) {
  let s = plan.by(7, 1907); const dice = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, by = (a: number, b: number) => a + (b - a) * dice(); for (let i = 0; i < 4; i++) dice();
  const bit = (m: Paint, x: number, z: number, yaw: number, hw: number, hl: number, up: number, leaf = false) => {
    const c = Math.cos(yaw), n = Math.sin(yaw), at = (u: number, v: number, y: number): V3 => [x + u * c + v * n, y, z - u * n + v * c], q: V2[] = leaf ? [[0, hl], [hw, hl * 0.2], [hw * 0.55, -hl * 0.7], [0, -hl], [-hw * 0.55, -hl * 0.7], [-hw, hl * 0.2]] : [[-hw, hl], [hw, hl], [hw, -hl], [-hw, -hl]], y = WATER + up;
    k.poly(m.surf, q.map(([u, v]) => at(u, v, y)), [0, 1, 0], q, m.tint, false, false);
    if (!leaf) q.forEach(([u, v], i) => { const [p, w] = q[(i + 1) % 4], N: V3 = [(((u + p) / 2 / hw) | 0) * c + (((v + w) / 2 / hl) | 0) * n, 0, -(((u + p) / 2 / hw) | 0) * n + (((v + w) / 2 / hl) | 0) * c]; k.poly(m.surf, [at(u, v, y), at(u, v, WATER - 0.03), at(p, w, WATER - 0.03), at(p, w, y)], N, [[u + v, up], [u + v, 0], [p + w, 0], [p + w, up]], m.tint, false, false); });
  };
  const LEAF = [0xb89048, 0x8a9a4a, 0xa8683a, 0xc8a858, 0x6f8240], PETAL = [0xe88a9a, 0xf4d0d0, 0xd84a50];
  // rafts of leaves: where they've gathered, which way they trail off, and how many
  floating(k, () => { for (const [x, z, long, n, petal] of [[EAST - 0.6, 41.6, 1.6, 60, 0], [WEST + 0.5, 22.6, 2.2, 50, 1], [EAST - 0.45, 51, 2.2, 34, 1], [EAST - 0.45, 18.4, 2.2, 36, 0], [BASIN - 0.5, 5.6, 2, 40, 1], [-BASIN + 0.5, 11.4, 1.6, 34, 0], [-1.8, 24.4, 2.6, 40, 0], [-4, 22, 3, 24, 1], [-3.4, 8.6, 2.6, 22, 0]] as const) for (let i = 0; i < n; i++) {
    const f = by(-1, 1) * dice(), side = Math.min(Math.abs(x - EAST), Math.abs(x - WEST), Math.abs(Math.abs(x) - BASIN)) < 1 ? 0.42 : 0.8, hues = petal && dice() < 0.6 ? PETAL : LEAF, h = by(0.045, 0.09);
    bit(paint("cloth", hues[Math.floor(dice() * hues.length)]), x + by(-1, 1) * side * (1 - Math.abs(f) * 0.6), z + f * long, by(0, 6.28), h * by(0.45, 0.7), h, 0.006 + dice() * 0.006, true);
  }
  for (let i = 0; i < 70; i++) { const z = by(1, END - 1), x = z < 14 ? by(-BASIN + 0.4, BASIN - 0.4) : by(WEST + 0.4, EAST - 0.4), h = by(0.03, 0.065); bit(paint("cloth", LEAF[Math.floor(dice() * LEAF.length)]), x, z, by(0, 6.28), h * 0.6, h, 0.008, true); } });
  for (const [x, z, yaw, w, l, hue] of [[1.7, 40.2, 0.5, 0.09, 0.7, 0xb09070], [-7, 21.4, 0.2, 0.11, 0.55, 0x9a8468], [-4.4, 24.6, 1.2, 0.08, 0.5, 0xb8a080], [9.8, 6.8, 2.3, 0.1, 0.65, 0xa88c6c], [-0.6, 48.6, 0.9, 0.2, 0.28, 0xc8a878]] as const) bit(paint("wood", hue), x, z, yaw, w, l, 0.022);
  for (const [x, z, yaw] of [[2.1, 41.8, 1.9], [-7.2, 20.6, 0.4], [10.9, 4.4, 2.6]] as const) { bit(paint("paint", 0x2f6a48), x, z, yaw, 0.036, 0.1, 0.03); bit(paint("paint", 0x2f6a48), x + Math.sin(yaw) * 0.14, z + Math.cos(yaw) * 0.14, yaw, 0.014, 0.05, 0.02); }
}

// ---------------------------------------------------------------- houses
function houses(k: Kit): Houses {
  // the palace over the square: up the stair to the closed bridge, or on to the roof
  const home = building(k, { x0: 7, x1: 17, z0: 17, z1: 26.4, floors: 2, style: own(), doors: [["x-", 23.4, 0, { w: 1.6 }], ["z+", 10, 0, { w: 1.6 }], ["z-", 10.4], ["x-", 19.5, 1, { w: 1.7, bare: true }], ["z-", 15, 1, { bare: true }]], windows: [["z+", 13.6, 1, { w: 1.7, h: 2.1 }], ["z-", 12, 1, { w: 1.7, h: 2.1 }]], balconies: [["z+", 9.6, 1]], stairs: [{ side: "x+", from: 25.1, toward: "-" }], dress: ["shop", null], blank: [["z+", 14.3, 17]], gaps: [["x-", 19.5, 2.4], ["z+", 16, 1.6]], chimneys: [[8.6, 25.56]] });
  // and the one across the water
  const far = building(k, { x0: -21, x1: -12, z0: 9, z1: 22, floors: 2, style: gothic(other()), doors: [["x+", 15.6, 0, { w: 1.6 }], ["z-", -15], ["z+", -15.6], ["z+", -13.8, 1], ["x+", 19.5, 1, { w: 1.7, bare: true }]], windows: [["x+", 11.6, 0], ["x+", 13, 1, { w: 1.7, h: 2.1 }], ["z-", -15, 1, { w: 1.7, h: 2.1 }]], stairs: [{ side: "x-", from: 20.6, toward: "-" }], dress: [null, "bedroom"], gaps: [["x+", 19.5, 2.4], ["z-", -17.4, 2.6], ["z+", -16, 2]], chimneys: [[-13.4, 10.6]] });
  // each has a wall across one floor, which stops at the stairs so nobody walks up into it
  partition(k, 21.6, 7.36, 15.12, 9.4, F1, home.style); partition(k, 17.6, -19.12, -12.36, -14, 0, far.style);
  for (const y of [0, F1]) { stringboard(k, 15.205, 25.1, y, home.style); stringboard(k, -19.205, 20.6, y, far.style); }
  const rooms = (kind: Dress, y: number, x0: number, x1: number, cuts: V2[], keep: Rect[], lanes: Rect[]) => { for (const [z0, z1] of cuts) furnish(k, kind, [x0, x1, z0, z1], y, F1 - 0.26, [...keep, ...lanes], undefined, lanes); };
  rooms("home", F1, 7.4, 16.6, [[17.4, 21.53], [21.67, 26]], [[8.4, 10.4, 20, 23.2], [7, 9.1, 18.3, 20.7], [14, 16, 17, 19.1], [11, 13, 17, 18.6], [8.6, 10.6, 24.3, 26.4], [12.6, 14.6, 24.8, 26.4]], [[15.24, 16.64, 18.2, 26.2], [14.1, 16.64, 24.7, 26.2], [14.1, 16.64, 18.2, 19.8]]);
  rooms("tavern", 0, -20.6, -12.4, [[9.4, 17.53], [17.67, 21.6]], [[-15, -13, 16, 19.2], [-14.1, -12, 14.4, 16.8], [-16, -14, 9, 11.1], [-16.6, -14.6, 19.9, 22], [-13.6, -12, 10.8, 12.4]], [[-20.64, -19.24, 13.7, 21.7], [-20.64, -18.1, 20.2, 21.7], [-20.64, -18.1, 13.7, 15.3]]);
  // a bench in the middle of the mask shop, and a barrel to stand round in the tavern
  instead(k, () => k.box("wood", 11.7, 0, 21.4, 1.7, 0.82, 0.8, { bevel: 0, tint: 0xa87c58 }), (g) => workbench(g, [11.7, 0.026, 21.4], 1.7, 0.8, 0.8));
  instead(k, () => { k.cyl("wood", -13.3, 0, 13.1, 0.36, 0.36, 0.95, 8, {}); k.cyl("wood", -13.3, 0.95, 13.1, 0.45, 0.45, 0.04, 14, {}); }, (g) => { const l = luck([-13.3, 0, 13.1], 56), Y = 0.99; keg(g, -13.3, 0.012, 13.1, 0.38, 0.94); lathe(g, "wood", [-13.3, 0.95, 13.1], [[0.43, 0], [0.45, 0.008], [0.45, 0.032], [0, 0.04]], { seg: 18, tint: 0xa87c58 }); bottle(g, [-13.42, Y, 13.0], l); bottle(g, [-13.1, Y, 13.3], l, true); mug(g, [-13.2, Y, 12.92], l); mug(g, [-13.5, Y, 13.26], l); });
  // the boat shed under its tiles
  const yard = building(k, { x0: -22, x1: -13, z0: 27, z1: 39, floors: 1, style: { ...STYLES.barn, wall: paint("wood", plan.by(0xb08868, 0x9aa894)), storey: 4, roof: { ...STYLES.barn.roof, m: TILE, pitch: 0.5, over: 0.3 } }, ridge: "z", doors: [["x+", 33.4, 0, { w: 3, h: 3 }], ["z-", -17.4, 0, { w: 2 }], ["z+", -17.4, 0, { w: 2 }]], windows: [["x+", 29.2]], dress: ["workshop"], clear: [[-20, -13.4, 31, 36]] });
  skiff(k, [-17.2, 0.55, 33.4], 0.1, { over: true, tint: 0x2a3034 }); seen(k, (g) => { for (const e of [-0.95, 0.95]) pare(g, () => g.box("wood", -17.2, 0, 33.4 + e, 1.7, 0.14, 0.2, { solid: false, bevel: 0.012, tint: 0xb89a78 }), (_x, y) => y < -0.96); }); return { home, far, yard };
}
/** The board up the open side of a palace stair. A handrail only stops bodies, and without this bots think they can step through it onto the treads. */
function stringboard(k: Kit, x: number, from: number, y: number, s: Style) {
  const m = paint("wood", s.frame), far = y ? 0.72 : 1, end = from - F1 * 1.42 * far, top = y + F1 * far, high = 0.55, foot = y ? 0.14 : 0, low = y + 0.001;
  prism(k, m, "x", x - 0.03, x + 0.03, foot ? [[from, low], [from, y + high], [end, top + high], [end, top - foot], [from - foot * 1.42, low]] : [[from, low], [from, y + high], [end, top + high], [end, low]]);
  beam(k, m, [x, y + high + 0.015, from + 0.03], [x, top + high + 0.015, end], 0.1, 0.04);
}
/** An inside wall along x with one doorway, and a post at the end by the stairs. */
function partition(k: Kit, z: number, x0: number, x1: number, door: number, y: number, s: Style) {
  k.wall(s.inner.surf, "x", z, x0, x1, y, y + F1 - 0.24, 0.14, [{ at: door, w: 1.35, h: 2.2 }], { tint: s.inner.tint }); k.box("wood", x0 < 0 ? x0 : x1, y, z, 0.12, F1 - 0.24, 0.2, { solid: false, bevel: 0.012, tint: s.frame });
  for (const side of ["z+", "z-"] as const) { const f: Face = { k, side, at: z + (side === "z+" ? 0.07 : -0.07) }; for (const g of [-1, 1]) on(f, "wood", door + g * 0.74, y, 0.015, 0.13, 2.26, 0.04, { tint: s.frame }); on(f, "wood", door, y + 2.2, 0.015, 1.6, 0.13, 0.045, { tint: s.frame }); }
}
/** A flat roof lookout on stilts, for drying sheets and shooting people. */
function altana(k: Kit, x0: number, x1: number, z0: number, z1: number, y: number) { landing(k, x0, x1, y + 1.5, z0, z1, { kind: "wood", legs: y, rails: ["x0", "x1", "z1"] }); for (const x of [x0 + 0.1, x1 - 0.1]) for (const z of [z0 + 0.1, z1 - 0.1]) k.box("wood", x, y + 1.5, z, 0.1, 2.3, 0.1, { tint: 0xa88868, solid: false }); for (const x of [x0 + 0.1, x1 - 0.1]) beam(k, paint("wood", 0xa88868), [x, y + 3.75, z0], [x, y + 3.75, z1], 0.1); k.drape([x0 + 0.1, y + 3.8, z0 + 0.1], [x1 - 0.1, y + 3.8, z0 + 0.1], [x1 - 0.1, y + 3.8, z1 - 0.1], [x0 + 0.1, y + 3.8, z1 - 0.1], 0.22, plan.by([0xf4ece0, 0xe0a878], [0xf4ece0, 0x8ab4b8]), 6); }

// ---------------------------------------------------------------- the square, under water
function square(k: Kit) {
  const film = (x0: number, x1: number, z0: number, z1: number) => instead(k, () => k.slab("water", x0, x1, 0.02, 0.05, z0, z1, { solid: false, bevel: 0, tint: FLOOD }), (g) => g.poly("water", [[x0, 0.05, z1], [x1, 0.05, z1], [x1, 0.05, z0], [x0, 0.05, z0]], [0, 1, 0], [[x0, z1], [x1, z1], [x1, z0], [x0, z0]], FLOOD, false, false)); film(EAST + 0.23, 24.6, 26.9, 42.6); film(EAST + 0.23, 6.8, 20.5, 26.9);
  // two arms of arcade with a walk along the top, joined at the corner
  const stone = paint("limewash", 0xfcf4e8), slab = (x0: number, x1: number, z0: number, z1: number) => { k.slab("sandstone", x0, x1, ARCADE - 0.3, ARCADE, z0, z1, { bevel: 0, tint: 0xfff4e4, draw: x1 === SIDE ? { max: [-0.035, 0, 0] } : undefined }); };
  colonnade(k, "x-", 21, 27.4, 42.9, 0, { bay: 3.1, high: 3, top: ARCADE - 0.3, m: stone, round: true, join: { end: { post: false, cap: 0.63 } } }); colonnade(k, "z-", 42.9, 6.6, 21, 0, { bay: 2.9, high: 3, top: ARCADE - 0.3, m: stone, round: true }); slab(20.7, SIDE, 27.1, 46.5); slab(6.3, 20.7, 42.6, 46.5);
  const lip = (a: [number, number], b: [number, number]) => lowWall(k, a, b, ARCADE, 0.62, stone, 0.3); lip([20.9, 30.1], [20.9, 35.6]); lip([20.9, 37.2], [20.9, 42.6]); lip([6.5, 42.8], [12.4, 42.8]); lip([14.8, 42.8], [20.9, 42.8]);
  k.slab("limewash", 6.3, 6.7, 0, ARCADE + 0.6, 42.6, 46.5, { bevel: 0, tint: stone.tint, draw: { min: [-0.035, 0, 0] } }); for (const [x0, x1, z0, z1] of around([SIDE - 0.4, SIDE, 26.4, 46.5], [])) k.slab("limewash", x0, x1, 0, ARCADE + 0.9, z0, z1, { bevel: 0, tint: 0xf4e4cc });
  // onto it: a stair inside the arcade's end, and a jump from the palace roof
  stairs(k, 23.4, 0, 19.5, "z+", 1.9, ARCADE, { m: paint("limewash", 0xe8e0d4), rails: [1], rail: "bars" }); k.slab("sandstone", 22.45, SIDE, ARCADE - 0.3, ARCADE, 26.88, 27.2, { bevel: 0, tint: 0xfff4e4 }); landing(k, 15, 18.6, ARCADE + 1.4, 26.4, 29.8, { kind: "wood", rails: ["z1"], legs: 0 }); takeoff(k, [18.52, 27.5], [18.52, 29.6], ARCADE + 1.4);
  // shops along the back wall of the arcade, shut for the flood
  seen(k, (g) => { const f: Face = { k: g, side: "x-", at: SIDE - 0.4 }, names = plan.by(["GONE ROWING", "PASTA", "HATS", "FISH SOUP", "LAMPS"], ["TOO WET", "NO PASTA", "MASKS", "WINE", "SHOES - WET"]); for (const [i, z] of [28.5, 31.9, 34.2, 37.65, 41.2].entries()) { shutShop(f, z, names[i]!, [0x5a7a6a, 0x9a5a4a, 0x4a6a84, 0x8a7a4a, 0x6a5a6a][(i * 2 + plan.by(0, 1)) % 5]!, [0xc85a48, 0x3f7f8c, 0xd8a040, 0x5a7a4a][(i + plan.by(0, 1)) % 4]!); sandbags(f, z, 0.42, 1.9); } });
  // duckboards: up at one end, along, and off at the other
  boards(k, [[4.9, 21.6], [4.9, 30], [4.9, 38.6]]); boards(k, [[4.9, 32.9], [11.6, 32.9], [19.4, 32.9]]); boards(k, [[13.6, 34.2], [13.6, 41.6]]);
  // what the cafe left out: chairs afloat, tables stacked, a well head with a dry top
  instead(k, () => { k.cyl("limewash", 12.6, 0, 37.6, 1.35, 1.25, 0.3, 8, { tint: 0xf4ece0 }); k.cyl("limewash", 12.6, 0.3, 37.6, 0.85, 0.95, 0.85, 8, { tint: 0xf8f0e4 }); k.cyl("zinc", 12.6, 1.15, 37.6, 0.7, 0.7, 0.05, 14, { tint: 0x6a7a74 }); }, (g) => wellHead(g, 12.6, 37.6));
  tables(k, 17.4, 30, 3); tables(k, 8.4, 29.2, 2); tables(k, 17.6, 38.6, 2); for (const [x, z, t] of [[15.2, 36.2, 0.7], [9.2, 36, 2], [16.4, 34.8, 4]] as const) k.prop("plastic_monobloc_chair_01", x, -0.3, z, t); k.prop("rubber_duck_toy", plan.by(9.4, 15.4), 0.05, 39.8, 1); lowWall(k, [8.4, 40], [10.8, 40], 0, 0.95, BRICK); umbrella(k, [17.8, 0, 36.4], { shut: true }); umbrella(k, [8.2, 0, 31.2], { shut: true });
  lampPost(k, [6.3, 0, 27.8], 0, { kind: "old" }); lampPost(k, [6.3, 0, 40.6], 0, { kind: "old" });
}
/** Trestles and planks laid across a flood, with a slope at each end. */
function boards(k: Kit, pts: [number, number][]) {
  const y = 0.3, w = 1.35; pts.forEach((p, i) => { const q = pts[i + 1]; if (!q) return; const L = Math.hypot(q[0] - p[0], q[1] - p[1]), first = i === 0, last = i === pts.length - 2, a = first ? 0.9 : 0, b = last ? 0.9 : 0; place(k, { x: p[0], z: p[1], yaw: Math.atan2(q[0] - p[0], q[1] - p[1]) }, () => {
    const m = paint("woodLight", 0xd8c4a8); landing(k, -w / 2, w / 2, y, a, L - b, { kind: "wood" }); if (first) ramp(k, [0, 0.02, 0], [0, y, a], w, { m, cleats: false }); if (last) ramp(k, [0, 0.02, L], [0, y, L - b], w, { m, cleats: false }); for (let z = a + 0.3; z < L - b; z += 1.6) for (const e of [-0.5, 0.5]) k.box("enamel", e, 0, z, 0.05, y - 0.1, 0.05, { solid: false, bevel: 0, tint: IRON });
  }); });
}
/** Cafe tables stacked out of the wet, on the barrel the cafe uses for a leg. */
function tables(k: Kit, x: number, z: number, n: number) { instead(k, () => { for (let i = 0; i < n; i++) k.cyl("limewash", x, 0.74 * i + 0.7, z, 0.47, 0.47, 0.035, 16, { solid: i === n - 1 }); k.cyl("wood", x, 0, z, 0.36, 0.36, 0.7, 8, {}); }, (g) => { const l = luck([x, 0, z], 60), hue = l.pick([0xe8e4da, 0x8a3a34, 0x3f6a5a]); keg(g, x, 0, z, 0.36, 0.7); lathe(g, "wood", [x, 0.7, z], [[0.44, 0], [0.46, 0.006], [0.46, 0.036], [0, 0.036]], { seg: 18, tint: 0xa87c58 }); for (let i = 1; i < n; i++) table(g, x + l(-0.03, 0.03), 0.74 * i, z + l(-0.03, 0.03), 0.47 - i * 0.012, l, hue); }); }

// ---------------------------------------------------------------- the bridges
/** The closed one: a corridor of white stone from palace to palace, 4 m up, with two barred windows a side. */
function sighs(k: Kit) {
  const m = paint("limewash", plan.by(0xfcf4e8, 0xf0ece0)), [x0, x1] = [-12, 7], [z0, z1] = [18.1, 20.9], o = { bevel: 0, tint: m.tint };
  k.slab(m.surf, x0, x1, F1 - 0.42, F1 - 0.02, z0, z1, o); k.slab("floorTile", x0 - 0.02, x1 + 0.02, F1 - 0.03, F1 + 0.004, z0 + 0.3, z1 - 0.3, { bevel: 0, tint: 0xf0e0d0 }); k.slab(m.surf, x0, x1, F1 + 2.75, F1 + 3.05, z0, z1, o); prism(k, TILE, "x", x0, x1, [[z0 - 0.3, F1 + 3.05], [z1 + 0.3, F1 + 3.05], [z1 - 0.7, F1 + 3.6], [z0 + 0.7, F1 + 3.6]]);
  for (const [z, s] of [[z0 + 0.15, -1], [z1 - 0.15, 1]] as const) {
    const at = [-9.6, -2.5, 4.6]; k.wall(m.surf, "x", z, x0, x1, F1, F1 + 2.75, 0.3, at.map((a) => ({ at: a, w: 1.7, h: 1.15, sill: 0.95 })), { tint: m.tint });
    for (const a of at) { for (const e of [-0.95, 0.95]) k.box("limewash", a + e, F1 + 0.85, z + s * 0.17, 0.2, 1.4, 0.1, { solid: false, bevel: 0.02 }); k.box("limewash", a, F1 + 2.15, z + s * 0.17, 2.3, 0.18, 0.16, { solid: false, bevel: 0.03 }); k.box("limewash", a, F1 + 0.78, z + s * 0.17, 2.3, 0.14, 0.2, { solid: false, bevel: 0.03 }); }
    for (let x = x0 + 0.6; x < x1; x += 1.05) if (at.every((a) => Math.abs(a - x) > 1.3)) k.box("limewash", x, F1 + 0.1, z + s * 0.17, 0.16, 2.5, 0.07, { solid: false, bevel: 0 }); for (const y of [F1 - 0.05, F1 + 2.68]) k.slab("limewash", x0, x1, y, y + 0.16, z + s * 0.12, z + s * 0.26, { solid: false, bevel: 0 });
    // the arch under it springs from the two quays
    for (const [a, b] of [[x0, WEST], [EAST, x1]] as const) k.slab(m.surf, a, b, F1 - 0.7, F1 - 0.42, z - 0.15, z + 0.15, o);
  }
  k.arch(m.surf, "x", (z0 + z1) / 2, (WEST + EAST) / 2, EAST - WEST, 1.9, F1 - 0.42, z1 - z0, 0.05, m.tint); for (const x of [WEST - 0.35, EAST + 0.35]) k.slab(m.surf, x - 0.35, x + 0.35, 0, F1 - 0.42, z0, z1, o);
  k.slab("carpet", x0 + 0.2, x1 - 0.2, F1 + 0.003, F1 + 0.016, 19, 20, { solid: false, bevel: 0, tint: plan.by(0xc83a34, 0x3a6a9a) }); for (let x = x0 + 1.2; x < x1; x += 2.3) { k.slab("wood", x - 0.09, x + 0.09, F1 + 2.56, F1 + 2.76, z0 + 0.3, z1 - 0.3, { solid: false, bevel: 0, tint: 0xa88868 }); } for (const s of [0.31, 2.49]) for (const y of [0.02, 0.86]) k.slab("wood", x0, x1, F1 + y, F1 + y + 0.1, z0 + s - 0.02, z0 + s + 0.02, { solid: false, bevel: 0, tint: 0xc0a080 });
  k.lamp([-6, F1 + 1.9, 19.5], 0xffd8a0, 10, 6); k.lamp([1, F1 + 1.9, 19.5], 0xffd8a0, 10, 6); k.box("limewash", -2.5, F1 + 3.55, 19.5, 1, 0.95, 1.5, { bevel: 0.04 });
}
function crossings(k: Kit) {
  // the roofed one, with its shops shut
  bridge(k, [WEST - 1.6, 0.04, 33.4], [EAST + 1.4, 0.04, 33.4], { kind: "covered", w: 4.4, bed: BED, eaves: 2.6, roof: TILE, tint: plan.by(0x9a6a58, 0x6a8078) });
  // the humpbacked one to the islet: up, over, down
  const z = 4.2, w = 3.2, H = 1.5, m = paint("limewash", 0xf0e6d8), a = 3.75 + H * 1.42, b = 14 - H * 1.42; stairs(k, 3.75, 0, z, "x+", w, H, { m }); stairs(k, 14, 0, z, "x-", w, H, { m }); k.slab("limewash", a, b, H - 0.3, H, z - w / 2, z + w / 2, { bevel: 0, tint: m.tint }); k.arch("limewash", "x", z, (ISLE[0] + BASIN) / 2, 5.6, -0.3, H - 0.3, w - 0.1, 0.05, m.tint); k.slab("limewash", BASIN - 0.45, b, -0.3, H - 0.3, z - w / 2 + 0.05, z + w / 2 - 0.05, { bevel: 0, tint: m.tint });
  for (const e of [-1, 1]) { const q = z + e * (w / 2 - 0.12), o = z + e * (w / 2 + 0.04); // a string course and balusters on the parapet
    k.slab("limewash", a, b, H - 0.1, H + 0.06, o - 0.06, o + 0.06, { solid: false, bevel: 0.02, tint: 0xfff8ec }); for (let x = a + 0.4; x < b - 0.2; x += 0.52) k.box("limewash", x, H + 0.14, o, 0.16, 0.68, 0.09, { solid: false, bevel: 0.03, tint: 0xfff8ec });
    for (const [p, r, h0, h1] of [[3.9, a, 0, H], [a, b, H, H], [b, 13.85, H, 0]] as const) { prism(k, m, "z", q - 0.13, q + 0.13, [[p, h0 - 0.1], [r, h1 - 0.1], [r, h1 + 0.88], [p, h0 + 0.88]]); prism(k, paint("limewash", STONE), "z", q - 0.2, q + 0.2, [[p, h0 + 0.88], [r, h1 + 0.88], [r, h1 + 0.98], [p, h0 + 0.98]]); } }
  // a plank by the garden, for whoever is late
  bridge(k, [WEST - 0.4, 0.05, 53.4], [EAST + 0.4, 0.05, 53.4], { kind: "plank", w: 1.9, bed: BED });
  // by boat: a barge of vegetables between two jetties, and a sand barge by the islet
  landing(k, EAST - 1.4, EAST, 0.04, 43.2, 46, { kind: "wood", legs: BED }); landing(k, WEST, WEST + 1.4, 0.04, 43.2, 46, { kind: "wood", legs: BED }); takeoff(k, [EAST - 1.32, 43.4], [EAST - 1.32, 45.8], 0.04); takeoff(k, [WEST + 1.32, 43.4], [WEST + 1.32, 45.8], 0.04); barge(k, -2.5, 44.4, 0, 3.4, 10, "greens"); barge(k, 8.8, 9.8, 0, 2.6, 6.4, "sand");
  for (const [x, z, yaw, covered] of [[-5.1, 25.6, 0.04, true], [1.6, 25.4, 3.1, false], [-10.7, 5, 0.03, false]] as const) afloat(k, [x, WATER, z], yaw, 0.05, () => gondola(k, [x, WATER, z], yaw, covered));
  afloat(k, [-6.8, WATER, 16.4], 0.1, 0.045, () => skiff(k, [-6.8, WATER, 16.4], 0.1, { tint: 0x3f6f8a }), [-0.04, 0.35, 1.1]);
  // the bottle left in it would be the only paint on the move, and enamel is the same thing
  const rolls = k.hung.at(-1)!.drawn.body, bottle = rolls.get("paint"); if (bottle) { rolls.delete("paint"); rolls.set("enamel", bottle); }
}
const GREENS = ["cabbage", "tomato", "aubergine", "orange", "pepper", "carrot", "onion", "lemon"] as const;
/** A flat-bottomed working boat you can run over. Its deck is a step above the quay. */
function barge(k: Kit, x: number, z: number, yaw: number, w: number, long: number, load: "greens" | "sand") {
  afloat(k, [x, WATER, z], yaw, 0.04 / w, () => place(k, { x, z, yaw }, () => {
    const h = w / 2, l = long / 2, D = 0.14, hue = plan.by(0x4a6a5a, 0x5a4a6a); prism(k, paint("siding", hue), "x", -h, h, [[-l + 1, BED + 0.1], [l - 1, BED + 0.1], [l, D], [-l, D]]); k.slab("wood", -h, h, D - 0.02, D + 0.02, -l, l, { bevel: 0, tint: 0xc8b090 }); for (const e of [-1, 1]) { k.slab("siding", e * h - 0.07, e * h + 0.07, D - 0.16, D + 0.1, -l, l, { solid: false, bevel: 0.02, tint: plan.by(0xe0a050, 0xe8e0d0) }); seen(k, (g) => { for (const q of [-l * 0.62, -l * 0.18, l * 0.3, l * 0.7]) fender(g, e * (h + 0.15), 0.02, q, e, D + 0.1); }); }
    seen(k, (g) => { for (let i = 0; i < 9; i++) g.box("wood", -h + 0.1 + ((i + 0.5) * (w - 0.2)) / 9, D + 0.021, 0, 0.012, 0.002, long - 0.1, { solid: false, bevel: 0, tint: 0x5a4838 }); for (const e of [-1, 1]) { lathe(g, "wood", [e * (h - 0.28), D + 0.02, e * (l - 0.4)], [[0.08, 0], [0.075, 0.3], [0.1, 0.32], [0.1, 0.38], [0, 0.4]], { seg: 8, tint: 0x7a5a40 }); coil(g, [-e * (h - 0.42), D + 0.02, e * (l - 0.5)], 0.24); } });
  }), [0.3, w / 2, long / 2]);
  // the deck rolls a centimetre or two, which nobody sees under the load, so that stays where it is
  place(k, { x, z, yaw }, () => {
    const l = long / 2, D = 0.14; if (load === "sand") { instead(k, () => k.cyl("sand", 0, D, 1.6, 1.15, 0.2, 0.9, 14, { tint: 0xfff0dc }), (g) => sandHeap(g, [0, D + 0.01, 1.6], 1.12, 0.95)); return; }
    for (const q of [-l + 1.6, l - 1.6]) { for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const a = -0.9 + i * 0.9, b = q + (j - 0.5) * 0.75, high = 0.5 + ((i + j) % 2) * 0.42; instead(k, () => k.box("woodLight", a, D, b, 0.8, high, 0.66, { tint: 0xd8c0a0, bevel: 0.01 }), (g) => { const t = luck([a, D, b], 59); produce(g, GREENS[(i * 2 + j * 3 + (q > 0 ? 4 : 0) + plan.by(0, 3)) % GREENS.length]!, [a + t(-0.02, 0.02), D + 0.02, b], t(-0.05, 0.05), 0.79, 0.65, high - 0.06, near(t, 0xd8c0a0, 0.12)); }); } }
  });
}
/** Long, black and thin, with the comb on its bow. */
function gondola(k: Kit, p: V3, yaw: number, covered = false) {
  place(k, { x: p[0], y: p[1], z: p[2], yaw }, () => {
    const ribs: [number, number, number, number][] = [[-5, 0.03, 0.95, -0.55], [-4, 0.32, 0.55, 0], [-2, 0.62, 0.4, 0.14], [0, 0.7, 0.36, 0.16], [2, 0.6, 0.42, 0.14], [4, 0.28, 0.68, -0.05], [5.1, 0.03, 1.3, -0.95]], rib = ([z, b, h, d]: [number, number, number, number], g: number) => Array.from({ length: 9 }, (_, i): V3 => { const a = (i / 8) * Math.PI, c = Math.cos(a), s = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** 0.6 * Math.max(0.005, b - g), h - (h + d - g) * s ** 0.8, z]; }), turn = (R: V3[][]) => Array.from({ length: 9 }, (_, i) => R.map((r) => r[i]!));
    skin(k, "shipPaint", turn(ribs.map((r) => rib(r, 0))), { flip: true, solid: false, crease: 0.3, tint: 0x1c2024 }); skin(k, "shipPaint", turn(ribs.map((r) => rib(r, 0.05))), { solid: false, crease: 0.3, tint: 0x5a2a2a });
    if (!covered) k.box("cloth", 0, 0.18, -0.6, 0.9, 0.16, 0.6, { solid: false, tint: 0xa8303a, bevel: 0.04 }); if (!covered) k.box("cloth", 0, 0.3, -0.98, 0.95, 0.5, 0.1, { solid: false, tint: 0xa8303a, bevel: 0.04, pitch: -0.2 }); k.box("wood", 0, 0.38, -3.2, 0.7, 0.05, 1.4, { solid: false, tint: 0x3a3028 }); if (!covered) pole(k, paint("wood", 0xc8a878), [0.5, 0.5, -2.6], [1.0, 0.35, 1.2], 0.028);
    const across = (n: 1 | 2) => (z: number) => { const i = Math.max(0, ribs.findIndex((r) => r[0] >= z) - 1), a = ribs[i]!, b = ribs[i + 1]!; return mix(a[n], b[n], (z - a[0]) / (b[0] - a[0])); }; seen(k, (g) => { gondolaFittings(g, across(1), 0xa8303a, covered); if (covered) tarpaulin(g, across(1), across(2), plan.by(0x2f5a84, 0x2f6a5a)); });
  });
}

// ---------------------------------------------------------------- the left bank: boats being made
function boatyard(k: Kit) {
  // a slip into the water, hulls on trestles, timber stacked to climb
  ramp(k, [WEST + 2.4, BED, 38], [WEST - 0.2, 0, 38], 2.6, { m: paint("wood", 0xb89a7a) }); for (const [x, z, y, t] of [[-10.6, 38.4, 0.55, 0.1], [-10.4, 28.6, 0.9, 1.4]] as const) { skiff(k, [x, y, z], t, { over: true, tint: k.pick([0x2a3034, 0x8a3a34, 0x3f6f5a]) }); for (const e of [-0.9, 0.9]) k.box("wood", x + Math.sin(t) * e, 0, z + Math.cos(t) * e, 1, y - 0.3, 0.14, { yaw: t, tint: 0xa88868 }); }
  for (let j = 0; j < 4; j++) for (let i = 0; i < 4 - (j > 2 ? 1 : 0); i++) k.box("woodLight", -23.4 + i * 0.4, j * 0.32, 31.6, 0.36, 0.3, 5.4 - j * 0.3, { tint: k.pick([0xd8c0a0, 0xc8b090, 0xe8d0b0]), bevel: 0.01 }); crates(k, [-23.6, 0, 25], 0.2, 5); barrels(k, [-11.4, 0, 25.8], 3); lowWall(k, [-10.6, 30.6], [-8.8, 30.6], 0, 0.95, BRICK); stall(k, [-9.8, 0, 11.2 + 14], -1.57, { wares: "none", tints: plan.by([0xc85a48, 0xf4ece0], [0x3f7f8c, 0xf4ece0]) });
  // up to the tiles by a lean-to, and over to the palace roof
  landing(k, -21.6, -18.8, 2.1, 24.8, 27, { kind: "wood", legs: 0 }); landing(k, -15.4, -12.2, F1 + 0.4, 25.4, 27, { kind: "wood", legs: 0, rails: ["x1"] }); takeoff(k, [-15.2, 25.48], [-12.6, 25.48], F1 + 0.4); landing(k, -15.4, -12.2, F1 + 0.02, 22, 23.1, { kind: "wood" }); takeoff(k, [-15.2, 23.02], [-12.4, 23.02], F1 + 0.02);
  // the garden at the end: cypresses, and a wall between it and the water
  mass(k, { x0: -22, x1: -14, z0: 43.6, z1: 50, floors: 1, style: { ...STYLES.cottage, wall: paint("rubbleWall", 0xfff0e0), base: undefined, storey: 3.2, roof: { kind: "gable", m: TILE, pitch: 0.6, over: 0.35 } }, faces: ["x-", "x+", "z-", "z+"], doors: [["x+", 46.8]] }); for (const [x, z] of [[-24, 42], [-24, 47], [-24, 52], [-12.6, 51.4]] as const) cypress(k, [x, 0, z], { h: k.rand(7, 10) }); olive(k, [-18.4, 0, 53.6], { h: 4.6 }); lowWall(k, [-13.4, 42], [-9.6, 42], 0, 0.95, BRICK); lowWall(k, [-9, 47.6], [-9, 50.4], 0, 0.95, BRICK); for (const z of [51.6, 55]) { instead(k, () => k.slab("oldBrick", -17, -10.5, -0.05, 0.3, z - 0.5, z + 0.5, { tint: 0xffe8dc }), (g) => bed(g, -17, -10.5, z - 0.5, z + 0.5, 0.3, [])); }
  ivy(k, [-22.03, 0, 39], [-22.03, 0, 34], 3.6, { thick: 0.8 });
}

// ---------------------------------------------------------------- the middle of each bank
function market(k: Kit) {
  // the fish market is half drawn here, and the other half is its twin: columns, a roof to run on, slabs of ice
  const stone = paint("sandstone", 0xfcecd8), y = ARCADE; for (const s of [-1, 1] as const) { const x0 = s > 0 ? 15.4 : -23.2, x1 = x0 + 7.8; colonnade(k, "z+", 6.2, x0 + 0.3, x1 - 0.3, 0, { bay: 3.6, high: 3.1, top: y - 0.3, m: stone, thick: 0.6 }); for (const x of [x0 + 0.3, x1 - 0.3]) colonnade(k, x < x0 + 1 ? "x-" : "x+", x, 0, 6.2, 0, { bay: 3.1, high: 3.1, top: y - 0.3, m: stone, thick: 0.6, join: { start: { post: plan.side > 0 ? undefined : false, cap: 0.3 }, end: { post: false, cap: 0.68 } } }); k.slab("sandstone", x0 - 0.1, x1 + 0.1, y - 0.3, y, 0, 6.6, { bevel: 0, tint: 0xfff4e4 }); for (const x of [x0, x1]) lowWall(k, [x, 2.2], [x, 6.4], y, 0.62, stone, 0.3); k.lamp([(x0 + x1) / 2, 2.9, 3], 0xffd8a8, 22, 9); slabs(k, x0 + 2.4, 2.4, s); slabs(k, x0 + 5.6, 4.4, s); }
  takeoff(k, [15.6, 6.52], [18, 6.52], y); takeoff(k, [-22.6, 6.52], [-20, 6.52], y); lowWall(k, [19.6, 6.4], [23.2, 6.4], y, 0.62, stone, 0.3); lowWall(k, [-19, 6.4], [-15.4, 6.4], y, 0.62, stone, 0.3);
  stairs(k, 24.15, 0, 8.4, "z-", 1.5, y, { m: paint("limewash", 0xe8e0d4), rails: [-1], rail: "bars" }); k.slab("sandstone", 23.2, SIDE, y - 0.3, y, -0.9, 1.04, { bevel: 0, tint: 0xfff4e4 }); rail(k, [23.3, y, -0.86], [SIDE, y, -0.86], "bars");
  // out of the palace's upstairs door, over the awnings, onto the market
  landing(k, 14, 17, F1 + 0.02, 9, 17, { kind: "wood", rails: ["x0", "x1"], legs: 0 }); takeoff(k, [14.2, 9.08], [16.8, 9.08], F1 + 0.02); takeoff(k, [-18.5, 9.1], [-16.3, 9.1], TOP); stall(k, [19.4, 0, 9.6], 0.1, { wares: "fruit" }); stall(k, [20.4, 0, 12.6], 3, { wares: "pots" }); stall(k, [13.4, 0, 9.6], -1.5, { wares: "cloth" }); crates(k, [23.6, 0, 13], 0.3, 4); barrels(k, [18.4, 0, 13.4], 3);
  lowWall(k, [-14, 1.4], [-14, 3.8], 0, 0.95, BRICK); lowWall(k, [13.4, 0.6], [13.4, 2], 0, 0.95, BRICK); k.prop("wooden_crate_02", -13.4, 0, 7, 0.4); k.prop("wooden_crate_01", -13.4, 0.45, 7, 0.9); umbrella(k, [-13.4, 0, 5.4], {}); altana(k, -20.6 + 4, -12.8, 12.6, 16.4, TOP); altana(k, 7.6, 11.4, 21.8, 25, TOP);
  wallLamp({ k, side: "z-", at: 17 }, 8.4, 3, 16); wallLamp({ k, side: "x+", at: -12 }, 11.2, 3, 16); wallLamp({ k, side: "x-", at: 7 }, 25.2, 3, 16);
}
/** Marble slabs with the morning's catch on ice. */
function slabs(k: Kit, x: number, z: number, s: number) { instead(k, () => { k.box("limewash", x, 0, z, 2.2, 0.8, 0.8, { tint: 0xe8e4dc, bevel: 0.02 }); k.box("marble", x, 0.8, z, 2.5, 0.1, 1.1, { bevel: 0.02 }); }, (g) => fishSlab(g, x, z, s)); }

// ---------------------------------------------------------------- where a team starts, and the edges
function court(k: Kit) {
  mass(k, { x0: 6.3, x1: 19.6, z0: 46.5, z1: 50.4, floors: 2, style: { ...STYLES.tenement, storey: 3.7, arch: true, wall: plan.by(PLASTER.ochre, PLASTER.cream), roof: { kind: "gable", m: TILE, pitch: 0.5, over: 0.3 } }, ridge: "x", faces: ["x-", "x+", "z-", "z+"], blank: [["z-", 6, 20]], doors: [["z+", 13]] }); k.slab("limewash", SIDE - 0.4, SIDE, 0, 3.6, 46.5, END, { bevel: 0, tint: 0xf4e4cc, draw: { max: [0.035, 0, 0] } });
  instead(k, () => k.cyl("limewash", 12.6, 0, 54, 1.2, 1.1, 0.5, 20, { tint: 0xf4ece0 }), (g) => tub(g, 12.6, 54, 1.14, 0.5)); olive(k, [12.6, 0.4, 54], { h: 4.4 }); k.prop("painted_wooden_bench", 16.6, 0, 51, 0); gondolaRack(k, 21.8, 53.6); for (const x of [9.4, 16.6]) wallLamp({ k, side: "z+", at: 50.4 }, x, 3.1, 26); barrels(k, [7.4, 0, 51.6], 3, true); k.prop("wooden_crate_02", 18.8, 0, 56, 0.2); k.prop("planter_pot_clay", 11.6, 0, 50.8, 0); k.prop("planter_pot_clay", 14.4, 0, 50.8, 1); lowWall(k, [EAST + 0.6, 50.4], [5.6, 50.4], 0, 0.95, BRICK); stairs(k, 21.4, 0, 53.2, "z-", 1.7, ARCADE, { kind: "open", m: paint("limewash", 0xe8e0d4), rails: [1, -1], rail: "bars", run: 6.7 });
}
/** One pulled out for paint. */
function gondolaRack(k: Kit, x: number, z: number) { for (const e of [0, 0.5, 1]) k.prop("wooden_crate_02", x + 2, e * 0.9, z + 1.6, e); }
/** A hole's outline: square, round or pointed at the top. */
type Head = "square" | "round" | "point";
/** One side of a pointed arch, from the springing to the tip. */
const OGEE: V2[] = [[1, 0.8], [0.955, 0.62], [0.82, 0.42], [0.6, 0.24], [0.32, 0.1], [0, 0]];
const outline = (u: number, y: number, w: number, h: number, head: Head): V2[] => { const q = w / 2, a: V2 = [u - q, y], b: V2 = [u + q, y]; if (head === "square") return [a, b, [u + q, y + h], [u - q, y + h]]; if (head === "point") return [a, b, ...OGEE.map(([a, b]): V2 => [u + q * a, y + h - w * b]), ...[...OGEE].reverse().slice(1).map(([a, b]): V2 => [u - q * a, y + h - w * b])]; return [a, b, ...Array.from({ length: 9 }, (_, i): V2 => { const t = (i / 8) * Math.PI; return [u + Math.cos(t) * q, y + h - q + Math.sin(t) * q]; })]; };
/** A flat shape standing `o` out from a wall. */
const plate = (f: Face, m: Paint, pts: V2[], o: number, back = -0.02) => { const s = f.side[1] === "+" ? 1 : -1; prism(f.k, m, f.side[0] as "x" | "z", f.at + s * back, f.at + s * o, pts, false); };
type Kind = "shutters" | "gothic" | "store" | "jettied" | "church" | "loggia";
interface Row { face: Dir; at: number; a: number; b: number; kind: Kind; /** heights of the storeys, from the ground up */ storeys: number[]; wall: Paint; hue: number }
const WHITE = 0xf8f0e4, TRIM = paint("limewash", WHITE), VOID = paint("pane");
/** The front of a house nobody goes in, at a tenth the price of a `mass`. Six kinds, and no two neighbours the same. */
function front(k: Kit, { face, at, a, b, kind, storeys, wall, hue }: Row, /** what goes in the windows, for once the front is up */ later: ((g: Kit) => void)[]) {
  const f: Face = { k, side: face, at }, X = face[0] === "x", g = face[1] === "+" ? 1 : -1, deep = 9, wide = b - a, mid = (a + b) / 2, levels = storeys.reduce((l, h) => [...l, l.at(-1)! + h], [0]), high = levels.at(-1)! + 0.4, dark = paint("wood", hue), gaps: Gap[] = [];
  const block = (o0: number, o1: number, u0: number, u1: number, y0: number, y1: number, m: Paint, hard = true) => { const [p, q] = [Math.min(at + g * o0, at + g * o1), Math.max(at + g * o0, at + g * o1)]; if (X) k.slab(m.surf, p, q, y0, y1, u0, u1, { bevel: 0, tint: m.tint, solid: hard }); else k.slab(m.surf, u0, u1, y0, y1, p, q, { bevel: 0, tint: m.tint, solid: hard }); };
  const course = (y: number, h = 0.16, d = 0.12, u0 = a, u1 = b, o = 0) => on(f, "limewash", (u0 + u1) / 2, y, o + d / 2, u1 - u0, h, d, { tint: WHITE });
  const hole = (u: number, y: number, w: number, h: number, head: Head, m = VOID, o = 0) => { plate(f, TRIM, outline(u, y - 0.05, w + 0.3, h + 0.2, head), o + 0.07, o - 0.02); plate(f, m, outline(u, y, w, h, head), o + 0.09, o); if (m === VOID) { const back = behind(face), shop = y < 2 && w > 1.8, spring = head === "square" ? h : head === "round" ? h - w / 2 : h - w * 0.8; gaps.push({ at: u, w: w + 0.4, lo: y - 0.2, hi: y + h + 0.2, reach: kind === "shutters" ? w * 1.1 : undefined, shut: true }); later.push((g) => { if (shop) shopWindow({ ...f, k: g }, u, y + 0.06, w - 0.1, spring - 0.1, o + 0.092); else dressed({ ...f, k: g }, u, y + 0.03, w - 0.06, spring - 0.03, o + 0.065, false); }); seen(k, (g) => { const F = { ...f, k: g }; pare(g, () => { if (shop) { if (spring < h) on(F, "enamel", u, y + spring, o + 0.105, 0.05, h - spring - 0.02, 0.03, { tint: WHITE }); return; } on(F, "enamel", u, y, o + 0.105, 0.05, h - 0.02, 0.03, { tint: WHITE }); for (let q = 1, n = Math.max(2, Math.round(spring / 0.62)); q < n + (head === "square" ? 0 : 1); q++) on(F, "enamel", u, y + (spring * q) / n - 0.02, o + 0.105, w, 0.04, 0.028, { tint: WHITE }); for (const e of [-1, 1]) on(F, "enamel", u + e * (w / 2 - 0.025), y, o + 0.105, 0.05, spring, 0.03, { tint: WHITE }); on(F, "enamel", u, y, o + 0.105, w, 0.06, 0.03, { tint: WHITE }); }, back); }); on(f, "limewash", u, y - 0.14, o + 0.12, w + 0.44, 0.11, 0.24, { tint: WHITE }); } };
  const shutter = (u: number, y: number, w: number, h: number) => { for (const e of [-1, 1]) { const c = u + e * (w * 0.75 + 0.18); on(f, "enamel", c, y, 0.05, w / 2, h, 0.05, { tint: hue }); for (let q = 0.3; q < h - 0.2; q += 0.36) on(f, "enamel", c, y + q, 0.08, w / 2 - 0.1, 0.05, 0.02, { tint: hue }); } };
  const even = (n: number) => Array.from({ length: n }, (_, i) => a + (wide * (i + 0.5)) / n), P = (o: number, u: number, y: number): V3 => (X ? [at + g * o, y, u] : [u, y, at + g * o]);
  const hip = (o: number, rise: number) => { const lo = [P(-deep - 0.4, a - 0.05, high), P(o, a - 0.05, high), P(o, b + 0.05, high), P(-deep - 0.4, b + 0.05, high)], c = (o - deep - 0.4) / 2, [r0, r1] = [P(c, a + 3, high + rise), P(c, b - 3, high + rise)]; solid(k, TILE, [lo, [lo[0]!, lo[1]!, r0], [lo[2]!, lo[3]!, r1], [lo[1]!, lo[2]!, r1, r0], [lo[3]!, lo[0]!, r0, r1]]); };
  const flue = (u: number) => { k.box("oldBrick", ...P(-2.4, u, high), 0.8, 2.2, 0.8, { bevel: 0 }); k.cyl("terracotta", ...P(-2.4, u, high + 2.2), 0.2, 0.42, 0.6, 10, { solid: false }); };
  if (kind === "shutters" || kind === "gothic" || kind === "loggia") later.push((g) => weather({ ...f, k: g }, { from: a, to: b, y0: 0, y1: high - 0.3, foot: 0.7, wall, gaps, grime: 0.6, streaks: 0.7, cracks: 0.45, brick: 0.4, fade: 0.6, pipes: 0.6, clutter: 0.12 }));
  block(0, -deep, a, b, -0.3, high, wall); if (kind !== "church") on(f, "blocks", mid, 0, 0.03, wide, 0.7, 0.08, { tint: 0xe0d4c8 });
  if (kind === "shutters") {
    const at0 = even(Math.max(2, Math.round(wide / 3))), door = at0[at0.length >> 1]!; for (const u of at0) storeys.forEach((h, j) => { if (!j && u === door) return hole(u, 0.1, 1.4, 2.7, "round", dark); const t = Math.min(1.8, h - 1.7), y = levels[j]! + 0.95; hole(u, y, 1.05, t, "square"); shutter(u, y, 1.05, t); if (j && k.rand() < 0.3) flowerBox(f, u, y, 1.05); });
    for (const y of levels.slice(1, -1)) course(y); course(high - 0.24, 0.24, 0.34); hip(0.45, 1.9); flue(a + 2.2);
  } else if (kind === "gothic") {
    // a row of pointed windows sharing one balcony, plain wall to either side, and a frill along the top
    const n = wide > 11 ? 5 : 4, p = 1.12; storeys.forEach((h, j) => { const y = levels[j]!; if (!j) { hole(mid, 0.1, 1.7, 3, "point", dark); for (const u of [a + 1.6, b - 1.6]) hole(u, 1.3, 0.9, 1.1, "square"); return; } const t = Math.min(2.5, h - 0.9); on(f, "limewash", mid, y + 0.1, 0.02, n * p + 0.5, t + 0.75, 0.05, { tint: WHITE }); for (let i = 0; i < n; i++) { hole(mid + (i - (n - 1) / 2) * p, y + 0.3, 0.72, t, "point"); } for (let i = 0; i < n - 1; i++) k.cyl("limewash", ...P(0.1, mid + (i - (n - 2) / 2) * p, y + t + 0.32), 0.17, 0.17, 0.05, 12, { pitch: X ? 0 : Math.PI / 2, roll: X ? Math.PI / 2 : 0, solid: false, tint: hue }); balcony(f, mid, y + 0.18, n * p + 0.7, 0.85); for (const u of [a + 1.3, b - 1.3]) hole(u, y + 0.75, 0.8, t - 0.5, "point"); });
    for (const y of levels.slice(1, -1)) course(y); course(high - 0.2, 0.2, 0.22); for (const [i, u] of even(Math.round(wide / 0.8)).entries()) plate(f, TRIM, outline(u, high, i % 2 ? 0.42 : 0.6, i % 2 ? 0.6 : 1.05, "point"), 0.1, -0.12); flue(b - 2);
  } else if (kind === "store") {
    // a warehouse: brick piers, arches to unload through, and a stepped gable with a hoist
    const n = Math.max(3, Math.round(wide / 3.4)), p = wide / n; for (let i = 0; i <= n; i++) block(0, 0.2, Math.max(a, a + p * i - 0.28), Math.min(b, a + p * i + 0.28), 0, high, wall, false);
    for (const [i, u] of even(n).entries()) storeys.forEach((h, j) => { const y = levels[j]!; if (!j) return hole(u, 0.05, p * 0.58, h - 0.6, "round", i % 2 ? dark : VOID); if (u === even(n)[n >> 1]) return hole(u, y + 0.1, 1.4, h - 0.9, "round", dark); for (const e of [-0.55, 0.55]) hole(u + e, y + 1, 0.62, 1.15, "round"); });
    for (const y of levels.slice(1)) for (let u = a + 0.2; u < b; u += 0.5) on(f, wall.surf, u, y - 0.12, 0.1, 0.24, 0.2, 0.2, { tint: wall.tint }); const c = even(n)[n >> 1]!, reach = Math.min(c - a, b - c); for (let i = 0; i < 4; i++) { const w = reach * (1 - i * 0.23), y = high + i * 0.72; block(0.04, -0.5, c - w, c + w, y, y + 0.72, wall); block(0.12, -0.58, c - w - 0.08, c + w + 0.08, y + 0.72, y + 0.84, TRIM); } hole(c, high + 0.4, 0.9, 1.5, "round"); beam(k, paint("wood", 0x8a6a50), P(-0.5, c, high + 2.6), P(1, c, high + 2.6), 0.16, 0.22); k.cyl("rubber", ...P(0.85, c, high + 0.9), 0.02, 0.02, 1.5, 5, { solid: false });
    prism(k, TILE, X ? "x" : "z", at - g * deep, at - g * 0.55, [[c - reach, high], [c + reach, high], [c, high + 2.4]]);
  } else if (kind === "jettied") {
    // the upstairs hangs out over the lane on beams, with a window to every arm's length
    const out = 0.85, up = levels[1]!; block(0, out, a, b, up, high, wall); for (let u = a + 0.25; u < b; u += 0.95) { beam(k, paint("wood", 0x8a6a50), P(0, u, up), P(out + 0.12, u, up), 0.16, 0.2); beam(k, paint("wood", 0x8a6a50), P(0, u, up - 0.75), P(out - 0.1, u, up - 0.18), 0.12, 0.12); } block(out, out + 0.05, a, b, up, up + 0.24, paint("wood", 0x8a6a50), false);
    storeys.forEach((h, j) => { if (!j) { const n = even(Math.max(2, Math.round(wide / 3.4))); n.forEach((u, i) => (i === 0 ? hole(u, 0.1, 1.3, 2.4, "square", dark) : (hole(u, 0.75, 2.1, 1.65, "square"), [0, 1, 2, 3, 4].forEach((q) => prism(k, paint("cloth", q % 2 ? WHITE : hue), X ? "z" : "x", u - 1.3 + q * 0.52, u - 0.78 + q * 0.52, [[at, 2.85], [at + g * 0.95, 2.5], [at + g * 0.95, 2.46], [at, 2.81]], false))))); return; } for (const u of even(Math.round(wide / 1.45))) hole(u, levels[j]! + 0.85, 0.72, Math.min(1.45, h - 1.35), "square", VOID, out); });
    hip(out + 0.45, 2.3); flue(a + 2); flue(b - 3.2);
  } else if (kind === "loggia") {
    // the top floor is open: arches with a dark room behind, under a low roof on deep eaves
    storeys.forEach((h, j) => { const y = levels[j]!, last = j === storeys.length - 1; if (last) { const n = even(Math.round(wide / 1.75)); for (const u of n) { plate(f, TRIM, outline(u, y + 0.75, 1.5, h - 0.95, "round"), 0.08); plate(f, paint("wood", 0x3a3028), outline(u, y + 0.8, 1.16, h - 1.15, "round"), 0.1); k.cyl("limewash", ...P(0.16, u + wide / n.length / 2, y + 0.8), 0.12, 0.1, h - 1.75, 10, { solid: false, tint: WHITE }); } course(y + 0.62, 0.16, 0.24); return; } for (const [i, u] of even(Math.max(2, Math.round(wide / 3.6))).entries()) if (!j && i === 1) hole(u, 0.1, 1.5, 2.9, "round", dark); else { hole(u, y + (j ? 0.7 : 1.1), 1.2, h - 1.5, j ? "round" : "square"); if (j) on(f, "limewash", u, y + 0.35, 0.18, 1.9, 0.16, 0.36, { tint: WHITE }); } });
    for (const y of levels.slice(1, -1)) course(y); for (let u = a + 0.4; u < b; u += 0.8) beam(k, paint("wood", 0x8a6a50), P(0, u, high), P(0.85, u, high), 0.12, 0.18); hip(0.95, 1.5);
  } else {
    // the church over the square: four half columns, a rose window, and a gable for the pigeons
    const top = high - 0.02; for (const e of [-0.46, -0.2, 0.2, 0.46]) { k.cyl("limewash", ...P(0.1, mid + wide * e, 0.6), 0.42, 0.36, top - 1.2, 14, { solid: false, tint: WHITE }); for (const [y, w] of [[0, 1.1], [top - 0.6, 1]] as const) on(f, "limewash", mid + wide * e, y, 0.2, w, 0.6, 0.7, { tint: WHITE }); }
    course(top, 0.5, 0.75); course(levels[1]!, 0.3, 0.35, mid - wide * 0.2, mid + wide * 0.2); hole(mid, 0.1, 2.2, 3.6, "round", dark); for (const e of [-0.33, 0.33]) { hole(mid + wide * e, levels[1]! + 1.4, 1.1, 3.4, "round"); hole(mid + wide * e, 1.2, 1.1, 2.4, "round", paint("limewash", 0xd8ccbc)); }
    const R = 1.35, y = levels[1]! + 3.2, disc = (o: number, r: number, m: Paint) => plate(f, m, Array.from({ length: 28 }, (_, i): V2 => [mid + Math.cos((i / 28) * Math.PI * 2) * r, y + Math.sin((i / 28) * Math.PI * 2) * r]), o + 0.04, o - 0.04); disc(0.06, R + 0.25, TRIM); disc(0.12, R, paint("pane", 0xb8d0e8)); for (let i = 0; i < 6; i++) { const t = (i / 6) * Math.PI, c = Math.cos(t) * R, s = Math.sin(t) * R; beam(k, TRIM, P(0.17, mid - c, y - s), P(0.17, mid + c, y + s), 0.09, 0.09); } disc(0.2, 0.34, TRIM);
    plate(f, wall, [[mid - wide * 0.52, top + 0.48], [mid + wide * 0.52, top + 0.48], [mid + wide * 0.52, top + 0.62], [mid, top + 3.95], [mid - wide * 0.52, top + 0.62]], 0.15, -0.5); for (const e of [-1, 1]) beam(k, TRIM, P(0.2, mid + e * wide * 0.53, top + 0.62), P(0.2, mid, top + 3.95), 0.9, 0.3); for (const [u, h] of [[mid, top + 3.8], [a + 0.5, top + 0.5], [b - 0.5, top + 0.5]] as const) { k.box("limewash", ...P(0, u, h), 0.55, 0.5, 0.55, { solid: false, tint: WHITE }); k.cyl("limewash", ...P(0, u, h + 0.5), 0.2, 0.1, 1, 8, { solid: false, tint: WHITE }); k.dome("limewash", ...P(0, u, h + 1.45), 0.15, 1.2, WHITE, false); }
    prism(k, paint("zinc", 0x9ab4a8), X ? "x" : "z", at - g * deep, at - g * 0.5, [[a, high], [b, high], [mid, high + 3]]);
  }
}
function edges(k: Kit) {
  // houses all round: near enough to be the walls of it
  const { rose, ochre, cream, brick, sea } = PLASTER, row = (face: Dir, at: number, a: number, b: number, kind: Kind, storeys: number[], wall: Paint, hue: number) => { const later: ((g: Kit) => void)[] = []; pare(k, () => front(k, { face, at, a, b, kind, storeys, wall, hue }, later), behind(face)); seen(k, (g) => { for (const f of later) f(g); }); };
  row("x-", SIDE, 0, 13.7, "gothic", [3.9, 3.9, 3.5], rose, 0x3f6f5a); row("x-", SIDE, 14, 25.8, "shutters", [3.7, 3.4], cream, 0x5a7a4a); row("x-", SIDE, 26.1, 40, "church", [5.2, 7], paint("sandstone", 0xfff4e8), 0x5a3a30); row("x-", SIDE, 40.3, END, "loggia", [4.4, 3.2], sea, 0x8a4a3a);
  row("x+", -SIDE, 0, 11.8, "store", [4.2, 3.4], brick, 0x3f6f5a); row("x+", -SIDE, 12.1, 25, "jettied", [3.5, 3.1, 2.9], ochre, 0x8a4a3a); row("x+", -SIDE, 25.3, 40, "loggia", [4, 3.4, 3.1], cream, 0x3f6a84); row("x+", -SIDE, 40.3, END, "shutters", [3.7, 3.4], rose, 0x5a7a4a);
  row("z-", END, EAST + 0.5, 13.8, "jettied", [3.4, 3, 2.8], sea, 0x3f6f5a); row("z-", END, 14.1, SIDE, "store", [4, 3.2], paint("tanBrick", 0xffe8d8), 0x8a4a3a); row("z-", END, -SIDE, -17.2, "shutters", [3.5, 3.2, 3], ochre, 0x3f6a84); row("z-", END, -16.9, WEST - 0.5, "gothic", [3.8, 3.8], cream, 0x5a7a4a);
  // where the canal leaves: a house built over it, and a grille
  k.arch("oldBrick", "x", END + 0.3, (WEST + EAST) / 2, EAST - WEST + 1, 1.2, 4, 0.6, 0.05, 0xffe0d0); k.slab("oldBrick", WEST - 0.5, EAST + 0.5, 4, 9.4, END, END + 9, { bevel: 0, tint: 0xffe0d0 }); prism(k, TILE, "x", WEST - 0.8, EAST + 0.8, [[END - 0.3, 9.4], [END + 9, 9.4], [END + 4.5, 11.6]]); for (const x of [-6, -2.5, 1]) { k.box("pane", x, 5.4, END - 0.01, 1.1, 1.8, 0.05, { solid: false, bevel: 0 }); k.box("limewash", x, 5.2, END - 0.05, 1.5, 0.14, 0.2, { solid: false }); k.box("limewash", x, 7.2, END - 0.05, 1.5, 0.18, 0.16, { solid: false }); } for (let x = WEST + 0.2; x < EAST; x += 0.5) k.box("enamel", x, BED, END + 0.3, 0.06, 5, 0.06, { solid: false, bevel: 0, tint: IRON });
  k.slab("water", WEST, EAST, WATER - 0.02, WATER, END, END + 160, { solid: false, bevel: 0, tint: CANAL });
}

// ---------------------------------------------------------------- the islet and its tower
function islet(k: Kit) {
  const [w, d] = ISLE; k.slab("blocks", -w, w, BED - 0.3, 0, -d, d, { bevel: 0, tint: 0xf4e8dc }); for (const s of [-1, 1]) { for (let z = -d; z < d - 0.1; z += 1.567) k.slab("limewash", s * w - 0.2, s * w + 0.2, -0.2, 0.035, z + 0.006, z + 1.56, { bevel: 0.025, tint: 0xf4ece0 }); k.slab("limewash", -w, w, -0.2, 0.035, s * d - 0.2, s * d + 0.2, { bevel: 0.025, tint: 0xf4ece0 }); stairs(k, s * 1.4, BED, s * (d + 1.6), s > 0 ? "z-" : "z+", 2.6, -BED, { m: paint("limewash", 0xe0d8cc) }); }
  campanile(k); for (const s of [-1, 1]) { lowWall(k, [s * -4.6, s * 5.8], [s * -1.6, s * 5.8], 0, 0.95, BRICK); k.prop("painted_wooden_bench", s * 4.6, 0, s * -4.4, s * 1.57); lampPost(k, [s * -4.8, 0, s * 8.4], 0, { kind: "old" }); for (const e of [-1, 1]) { instead(k, () => k.box("limewash", s * 3.4 + e * 0.9, 0, s * 8.2, 0.5, 0.5, 0.5, { tint: 0xf4ece0 }), (g) => bollard(g, s * 3.4 + e * 0.9, s * 8.2, 0.25, 0.5)); } }
}
/** Brick to the bells, white above them. A stair goes round the inside of the shaft, and the middle of it is open all the way up, which is quicker with a hook. */
function campanile(k: Kit) {
  const R = 3.1, T = 0.42, I = R - T, W = 1.28, flights = 8, rise = 1.85, high = flights * rise, brick = paint("oldBrick", 0xffdccc), white = paint("limewash", 0xfcf4e8), tread = paint("limewash", 0xe0d8cc);
  const wall = (axis: "x" | "z", at: number, holes: { at: number; w: number; h: number; sill?: number }[]) => k.wall(brick.surf, axis, at, axis === "x" ? -R : -I, axis === "x" ? R : I, 0, high - 0.3, T, holes, { tint: brick.tint });
  const slit = (y: number, u: number) => ({ at: u, w: 0.7, h: 1.2, sill: y }); wall("x", R - T / 2, [{ at: 1.8, w: 1.3, h: 2.5 }]); wall("x", -R + T / 2, [{ at: -1.8, w: 1.3, h: 2.5 }]); wall("z", R - T / 2, [slit(8.9, 0)]); wall("z", -R + T / 2, [slit(8.9, 0)]);
  for (const s of [-1, 1]) { for (const e of [-0.78, 0.78]) k.box("limewash", s * 1.8 + e, 0, s * (R + 0.06), 0.26, 2.6, 0.2, { solid: false, bevel: 0.03, tint: 0xfcf4e8 }); k.box("limewash", s * 1.8, 2.55, s * (R + 0.08), 2.1, 0.3, 0.28, { solid: false, bevel: 0.04, tint: 0xfcf4e8 }); for (const y of [4.6, 9.4]) { k.slab("limewash", -R - 0.1, R + 0.1, y, y + 0.22, s * (R + 0.09) - 0.09, s * (R + 0.09) + 0.09, { solid: false, bevel: 0, tint: 0xf4ece0 }); k.slab("limewash", s * (R + 0.09) - 0.09, s * (R + 0.09) + 0.09, y, y + 0.22, -R - 0.1, R + 0.1, { solid: false, bevel: 0, tint: 0xf4ece0 }); } }
  // eight flights, a landing in every corner. The first starts by the north door and by the south one alike: it goes round once from each
  for (const s of [-1, 1]) for (const x of [-1, 1]) { for (let y = 0.9; y < high - 1; y += 1.05) k.box("limewash", x * (R - 0.12), y, s * (R - 0.12), Math.round(y / 1.05) % 2 ? 0.46 : 0.5, 0.5, Math.round(y / 1.05) % 2 ? 0.5 : 0.46, { solid: false, bevel: 0.02, tint: near(luck([x, y, s], 58), 0xf4ece0, 0.07) }); k.box(brick.surf, x * (R - 0.3), 0, s * (R + 0.04), 0.6, high - 0.3, 0.1, { solid: false, bevel: 0, tint: 0xf0ccbc }); k.box(brick.surf, x * (R + 0.04), 0, s * (R - 0.3), 0.1, high - 0.3, 0.6, { solid: false, bevel: 0, tint: 0xf0ccbc }); }
  const c = I - W / 2, L = 2 * (I - W); for (let i = 0; i < flights; i++) { const y = rise * i, q = i % 4, [x, z, dir] = ([[-c, -L / 2, "z+"], [-L / 2, c, "x+"], [c, L / 2, "z-"], [L / 2, -c, "x-"]] as [number, number, Dir][])[q]!, [cx, cz] = ([[-c, c], [c, c], [c, -c], [-c, -c]] as const)[q]!; stairs(k, x, y, z, dir, W, rise, { kind: "open", m: tread, run: L, rails: [-1], rail: "bars" }); if (i < flights - 1) k.box("limewash", cx, y + rise - 0.16, cz, W, 0.16, W, { bevel: 0, tint: tread.tint }); }
  // the bell floor, with a hole where the stair comes up and another down the middle, railed
  for (const [a, b, e, f] of around([-I, I, -I, I], [[-L / 2 - 0.02, I, -I, -0.8], [-0.95, 0.95, -0.8, 0.95]])) k.slab("limewash", a, b, high - 0.25, high, e, f, { bevel: 0, tint: 0xe8e0d4 }); for (const [a, b] of [[[-L / 2, -0.8], [-0.95, -0.8]], [[0.95, -0.8], [I, -0.8]], [[-0.95, -0.8], [-0.95, 0.95]], [[0.95, -0.8], [0.95, 0.95]], [[-0.95, 0.95], [0.95, 0.95]]] as const) rail(k, [a[0], high, a[1]], [b[0], high, b[1]], "bars");
  k.slab(white.surf, -R - 0.25, R + 0.25, high - 0.3, high - 0.05, -R - 0.25, -I, { tint: white.tint }); k.slab(white.surf, -R - 0.25, R + 0.25, high - 0.3, high - 0.05, I, R + 0.25, { tint: white.tint }); for (const s of [-1, 1]) k.slab(white.surf, s > 0 ? I : -R - 0.25, s > 0 ? R + 0.25 : -I, high - 0.3, high - 0.05, -I, I, { tint: white.tint });
  const top = high + 3.2; for (const s of [-1, 1]) { for (const ax of ["x", "z"] as const) { k.wall(white.surf, ax, s * (R - T / 2), ax === "x" ? -R : -I, ax === "x" ? R : I, high - 0.05, top, T, [{ at: -1.15, w: 1.6, h: 2.6, sill: 0.9 }, { at: 1.15, w: 1.6, h: 2.6, sill: 0.9 }], { tint: white.tint }); for (const u of [-1.15, 1.15]) k.arch(white.surf, ax, s * (R - T / 2), u, 1.6, high + 2.4, high + 2.75, T, 0, white.tint); } }
  k.slab(white.surf, -R - 0.35, R + 0.35, top, top + 0.3, -R - 0.35, R + 0.35, { tint: white.tint, bevel: 0.05 }); const A = (h: number, r: number): V3[] => [[-r, h, -r], [r, h, -r], [r, h, r], [-r, h, r]], lo = A(top + 1.2, R - 0.7), hi: V3[] = [[0, top + 5.6, 0]]; k.slab(brick.surf, -R + 0.6, R - 0.6, top + 0.3, top + 1.2, -R + 0.6, R - 0.6, { bevel: 0, tint: brick.tint }); solid(k, paint("zinc", 0x9ac4b0), [lo, ...lo.map((p, i) => [p, lo[(i + 1) % 4]!, hi[0]!])]); k.cyl("zinc", 0, top + 5.4, 0, 0.12, 0.05, 1.3, 8, { solid: false, tint: 0xf0c860 }); k.box("zinc", 0.4, top + 6.2, 0, 0.9, 0.35, 0.04, { solid: false, bevel: 0, tint: 0xf0c860 });
  bell(k, { at: [0, high + 1.5, 0], outline: [[0.62, 0], [0.55, 0.07], [0.44, 0.24], [0.37, 0.5], [0.34, 0.7], [0.27, 0.82], [0.12, 0.88]], bands: [[0.03, 0.605, 0.585, 0.035], [0.13, 0.525, 0.51, 0.025], [0.6, 0.37, 0.365, 0.03], [0.66, 0.36, 0.352, 0.02]], seg: 24, m: paint("enamel", 0x9a7440), band: paint("enamel", 0xb89050), pivot: high + 2.5, yoke: [1, 0], toll: "church", weight: 0.7, ripples: 56 }).hang(() => { for (const e of [-0.07, 0.07]) k.box("rust", e, high + 2.34, 0, 0.035, 0.2, 0.06, { solid: false, bevel: 0, tint: 0x6a625a }); }); beam(k, paint("wood", 0x8a6a50), [-I, high + 2.5, 0], [I, high + 2.5, 0], 0.2, 0.24); for (const y of [2.6, 8, 13]) k.lamp([0, y, 0], 0xffd8a8, 16, 7);
  // a clock on two faces, one of them right
  for (const [s, t] of [[1, 0.6], [-1, 2.2]] as const) { k.cyl("limewash", 0, high - 2.4, s * R, 1.05, 1.05, 0.1, 24, { pitch: s * Math.PI / 2, solid: false }); for (let i = 0; i < 12; i++) k.box("enamel", Math.sin((i * Math.PI) / 6) * 0.85, high - 2.44 + Math.cos((i * Math.PI) / 6) * 0.85, s * (R + 0.11), 0.07, 0.09, 0.03, { solid: false, bevel: 0, tint: 0x2a4a6a }); for (const [a, l] of [[t, 0.5], [t * 5, 0.75]] as const) beam(k, paint("enamel", 0x2a4a6a), [0, high - 2.4, s * (R + 0.13)], [Math.sin(a) * l, high - 2.4 + Math.cos(a) * l, s * (R + 0.13)], 0.07, 0.03); }
}
function middle(k: Kit) {
  islet(k);
  const o = { bevel: 0, solid: false }; for (const s of [-1, 1]) { k.slab("blocks", s * SIDE, s * 200, -0.6, -0.05, -200, 200, o); k.slab("blocks", s > 0 ? EAST : -SIDE, s > 0 ? SIDE : -EAST, -0.6, -0.05, s * END, s * 200, o); k.slab("blocks", s > 0 ? -SIDE : -WEST, s > 0 ? WEST : SIDE, -0.6, -0.05, s * END, s * 200, o); }
  skyline(k, { clear: [-38, 38, -70, 70], deep: 60, count: 110, high: [7, 12], roofs: TILE, keep: [[-14, 14, -300, 300]] });
  // two domes over the roofs, so the ends don't look alike from far off
  for (const [x, z, r, c] of [[62, 34, 9, 0x9ab4b0], [-66, -48, 7.5, 0xc8b098]] as const) { k.cyl("limewash", x, -1, z, r + 0.6, r + 0.6, 17, 24, { solid: false, tint: 0xf4e8d8 }); k.dome("zinc", x, 16, z, r, 1.05, c, false); k.cyl("limewash", x, 15.6 + r * 1.05, z, 1.2, 1, 2.4, 12, { solid: false }); k.dome("zinc", x, 18 + r * 1.05, z, 1.1, 1.2, c, false); }
  signboard({ k, side: "z+", at: 26.4 }, "WET FLOOR", 10, 3.05, 0.4, { board: paint("wood", 0x8a3a34), ink: CREAM }); signboard({ k, side: "z-", at: -26.4 }, "WE SAID THIS IN MAY", -10, 3.05, 0.3, { board: paint("wood", 0x2f5a70), ink: CREAM });
  for (const s of [-1, 1]) { k.clip(Math.min(s * (SIDE + 0.03), s * (SIDE + 3)), Math.max(s * (SIDE + 0.03), s * (SIDE + 3)), -3, 40, -END - 3, END + 3); k.clip(-SIDE - 3, SIDE + 3, -3, 40, Math.min(s * (END + 0.03), s * (END + 3)), Math.max(s * (END + 0.03), s * (END + 3))); } k.clip(-SIDE - 3, SIDE + 3, 39, 40, -END - 3, END + 3);
}

// ---------------------------------------------------------------- bots
function fights(h: Houses) {
  const far = { marksman: true }; for (const b of [h.home, h.far]) plan.guard(b.windows.flat()); plan.guard(h.home.doors[0]!.slice(0, 2)); plan.guard(h.far.doors[0]!.slice(0, 2)); plan.guard(h.yard.doors[0]!.slice(0, 1)); plan.guard(h.yard.windows[0]!);
  plan.row(0, {}, [9.6, 41.4, 9.6, 40.6], [16.8, 44.6, 16.2, 41.8], [22.6, 38, 19.8, 37], [22.8, 31, 19.8, 30.4], [-10, 31.6, -9.6, 29.8], [-11.6, 43, -10.6, 41.2], [-15.4, 2.6, -13.4, 2.2], [14.4, 0.4, 12.8, 1.4], [20.4, 5, 19.8, 7.6], [-3, 6.6, -3.2, 5]);
  plan.row(ARCADE, far, [22.6, 34.4, 21.5, 33], [12, 44.8, 13.6, 43.6], [17, 4, 16.8, 5.8], [-17.4, 2, -16, 4]); plan.row(F1, {}, [-5, 19.6, -2.6, 19], [6, 20, 4.6, 20.2]); plan.row(TOP, far, [10.4, 20.4, 8.4, 18.2], [-16, 10.4, -14, 9.7], [13.4, 20.6, 12.6, 18.2]); plan.row(8 * 1.85, far, [2, 0.7, 2.2, -0.4]);
}

/** The boats that lie upside down on trestles, on one side of the map: they rock when they're shot. */
const UPTURNED = [[-17.2, 33.4, 0.1], [-10.6, 38.4, 0.1], [-10.4, 28.6, 1.4]] as const;
const across = (l: V3[]): V3[] => [...l, ...l.map((p) => plan.twinOf(p)).reverse()];
const FRONT: V3[] = [[5, 0, 52.6], [4.6, 0, 45], [5.2, 0, 39.6], [5.4, 0, 28], [5, 0, 16], [11, 0, 15.6], [13, 0, 8]], LEFT: V3[] = [[4.2, 0, 53.4], [-9.4, 0, 53.4], [-11, 0, 44.6], [-10.6, 0, 40.8], [-10.8, 0, 33.4], [-10.6, 0, 23.6], [-10.6, 0, 15.6], [-14, 0, 15.6], [-15, 0, 11], [-15, 0, 7.4]];
const highwater: MapPlan = {
  id: "highwater", sound: { music: "rooftops", bed: "rooftops" }, ...lit("morning", 1.35, { fogDensity: 0.0075, fogHeight: 5, haze: 0.0024, exposure: 1.05, saturation: 1, lift: [0.004, 0.009, 0.016] }),
  bounds: { min: [-SIDE - 1, -2.4, -END - 1], max: [SIDE + 1, 25, END + 1] }, wide: { cell: 0.5, roof: 15.4, reach: 1 }, uniform: { enemy: 0xb8443a, friend: 0x2f6f8c },
  lanes: plan.lanes(
    // by the islet and out of its other side
    across([...FRONT, [14.6, 0, 4.2], [9, 1.5, 4.2], [3.4, 0, 4.2], [4.2, 0, 0]]),
    // down one bank all the way: the square, the market, their boatyard
    [...FRONT, [13.4, 0, 3], ...LEFT.map((p) => plan.twinOf(p)).reverse()],
    // over the roofed bridge and down the other bank
    [[22.6, 0, 52], [22.6, 0, 47], [22.8, 0, 40], [19, 0, 33], [12, 0, 33], [5, 0, 33.4], [-2.5, 0.05, 33.4], [-10.8, 0, 33.4], [-10.6, 0, 23.6], [-10.6, 0, 15.6], [-14, 0, 15.6], [-15, 0, 11], [-15, 0, 7.4], [-13.4, 0, -3], ...FRONT.map((p) => plan.twinOf(p)).reverse()],
    // through the palace and the closed bridge
    across([[12, 0, 52], [22.6, 0, 52], [22.6, 0, 47], [22.8, 0, 40], [19, 0, 33], [10, 0, 28.4], [10, 0, 24.8], [14, 0, 25.4], [15.9, F1, 18.4], [11, F1, 18.4], [6, F1, 19.5], [-10, F1, 19.5], [-14, F1, 18], [-19, F1, 13.6], [-19.9, 0, 21.2], [-15.6, 0, 20], [-15.6, 0, 23.6], [-10.6, 0, 22], [-10.6, 0, 15.6], [-14, 0, 15.6], [-15, 0, 11], [-15, 0, 7.4]]),
  ),
  spawns: plan.spawns([[8, 0, 53.6], [9.6, 0, 55.6], [10.4, 0, 51.8], [15.4, 0, 55.4], [15.6, 0, 52.6], [18, 0, 54], [19.4, 0, 52], [12.4, 0, 56]]),
  posts: plan.posts, menu: { pos: [0, 12, 43], look: [0, 1.6, 0] },
  ambience: [{ cue: "waves", at: [0, 0, 20], radius: 22, gain: 0.35 }, { cue: "waves", at: [0, 0, -20], radius: 22, gain: 0.35 }, { cue: "creak", at: [-2.5, 1, 44], radius: 14, gain: 0.5 }, { cue: "creak", at: [2.5, 1, -44], radius: 14, gain: 0.5 }],
  build: (k) => { plan.build(k, half, middle); flats(k, UPTURNED.flatMap(([x, z, yaw]) => [1, -1].map((s) => { const w = Math.abs(Math.sin(yaw)) * 1.2 + 0.85, d = Math.abs(Math.cos(yaw)) * 1.2 + 0.85; return { lo: [s * x - w, -0.2, s * z - d] as V3, hi: [s * x + w, 1.4, s * z + d] as V3, along: [Math.sin(yaw), Math.cos(yaw)] as V2, most: 0.03 }; }))); },
};
export default highwater;
