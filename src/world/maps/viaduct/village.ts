/** The buildings under the arches. No two have the same outline, so you can say where somebody is: the inn with the gallery, the forge with the stack, the chapel, the tall house, the one that isn't finished. */
import type { Kit } from "../../kit";
import { bell } from "../../parts/bells";
import { balcony, building, hipRoof, mass, STYLES, type Built, type Style } from "../../parts/buildings";
import { beam, paint, pole, prism } from "../../parts/forms";
import { signboard } from "../../parts/inside";
import type { Plan } from "../../parts/plan";
import { landing, rail, stairs } from "../../parts/ways";
import { pallet } from "../../parts/yard";
import { instead, lathe, seen } from "../../parts/hand";
import { anvil, crumbs, heap, prune, swapped } from "./detail";
import { bagged, sanctuary, smithy, taproom } from "./rooms";

const SLATE = paint("slate", 0xd8dce4), LEAD = 3.1;
export const STONEY: Style = { ...STYLES.cottage, wall: paint("rubbleWall", 0xe8e8ec), trim: paint("limewash", 0xe8dcc8), storey: LEAD, base: { ...paint("blocks", 0xb8b8bc), high: STYLES.cottage.base?.high ?? 0.5 }, chimney: paint("blocks", 0xd8d4d0), window: { ...STYLES.cottage.window, every: 4.6 }, roof: { kind: "gable", m: SLATE, pitch: 0.72, over: 0.3 } };
export const BRICK: Style = { ...STONEY, wall: paint("oldBrick", 0xf0dcd0), quoins: false, roof: { ...STONEY.roof, m: paint("roof", 0xf0dcd0) } };

export function village(k: Kit, plan: Plan): { inn: Built; forge: Built } {
  const made = { inn: inn(k, plan), forge: forge(k, plan) }; chapel(k, plan); tall(k, plan); unfinished(k); return made;
}

/** Timber over stone, with a gallery along the front that the road runs under the edge of. */
function inn(k: Kit, plan: Plan): Built {
  const oak = 0x8a6448, st: Style = { ...STYLES.timbered, wall: STONEY.wall, upper: paint("limewash", plan.by(0xfff2dc, 0xf4d8a8)), storey: LEAD, timber: { tint: oak, from: 1 }, window: { ...STYLES.timbered.window, every: 5.5 }, roof: { kind: "gable", m: plan.by(paint("thatch", 0xf4e8d0), paint("roof", 0xf0dcd0)), pitch: 0.74, over: 0.6 }, chimney: paint("blocks", 0xd8d4d0) };
  let b!: Built; swapped(k, () => (b = building(k, { x0: 18, x1: 30, z0: 14, z1: 24, floors: 2, style: st, ridge: "x", blank: ["x-", ["z+", 18, 24]], doors: [["z-", 23.5], ["z+", 25.5], ["x+", 21.5], ["z-", 24.5, 1, { bare: true }]], windows: [["z-", 21, 1], ["z-", 27.6, 1], ["x-", 18, 1]], stairs: [{ side: "x-", from: 22.8, toward: "-" }], dress: ["tavern", "bedroom"], chimneys: [[28.6, 19]] }))); taproom(k);
  landing(k, 18, 31.8, LEAD, 12.2, 14, { kind: "wood", legs: 0, rails: ["z0", "x0"], rail: "wood" }); stairs(k, 31, 0, 14 + 4.45, "z-", 1.5, LEAD, { kind: "open", hideStringerEnd: true, run: 4.45, rails: [-1, 1], rail: "wood", m: paint("woodLight", 0xd0b090) }); rail(k, [31.76, LEAD, 12.2], [31.76, LEAD, 14], "wood");
  for (const x of [18.4, 22, 26, 29.6]) { pole(k, paint("wood", oak), [x, LEAD, 12.4], [x, LEAD * 2 - 0.2, 12.4], 0.07); }
  prism(k, st.roof.m, "x", 17.6, 30.4, [[11.9, LEAD * 2 - 0.35], [14.1, LEAD * 2 + 0.35], [14.1, LEAD * 2 + 0.5], [11.9, LEAD * 2 - 0.2]]);
  return b;
}

/** Both halves at once, because each has its own words. */
export function signs(k: Kit, halt: number) {
  for (const s of [1, -1]) { signboard({ k, side: s > 0 ? "z-" : "z+", at: s * 12.16 }, s > 0 ? "THE STOPPED TRAIN" : "THE SLOW COACH", 24, LEAD - 0.5, 0.42, { board: paint("wood", s > 0 ? 0x2f5a4a : 0x7a2f34) }); signboard({ k, side: "x-", at: 9 }, s > 0 ? "UPPER HALT" : "LOWER HALT", s * 127.35, halt + 2.24, 0.26, { board: paint("wood", 0x2f5a4a) }); }
}

/** Brick and tin, a lean-to with the anvil under it and a stack you can see from the woods. */
function forge(k: Kit, plan: Plan): Built {
  const tin = paint("corrugated", plan.by(0xc87858, 0x9ab0a8)), b = ((): Built => { let b!: Built; prune(k, () => swapped(k, () => (b = building(k, { x0: 36, x1: 48, z0: 14, z1: 23, floors: 2, style: { ...BRICK, wall: paint("oldBrick", plan.by(0xf0dcd0, 0xd8c8c8)), arch: true, frame: 0x3a5a58, window: { kind: "factory", w: 1.9, h: 1.5, sill: 0.9, every: 5 }, roof: { kind: "gable", m: tin, pitch: 0.42, over: 0.4 } }, ridge: "x", blank: ["x+"], doors: [["z-", 40, 0, { w: 2 }], ["z+", 44.5], ["x-", 19.5]], windows: [["z-", 45, 1, { w: 1.4 }], ["z+", 40, 1, { w: 1.4 }]], stairs: [{ side: "x+", from: 21.8, toward: "-" }], dress: ["workshop", "home"] }))), ["cloth", "wood"], (_x, y, _z, s) => (s === "cloth" ? y < 3 : y > 2.38 && y < 2.47)); return b; })(); smithy(k);
  prism(k, tin, "z", 14.3, 22.7, [[48, 3.35], [51.8, 2.7], [51.8, 2.82], [48, 3.47]]); for (const z of [14.6, 18.5, 22.4]) { k.box("wood", 51.5, 0, z, 0.2, 2.7, 0.2, { tint: 0x9a7a5c }); beam(k, paint("wood", 0x9a7a5c), [48, 3.25, z], [51.7, 2.62, z], 0.12, 0.16); }
  instead(k, () => { k.box("wood", 50.3, 0, 16.4, 0.6, 0.55, 0.6, { tint: 0x8a6a50 }); k.box("plating", 50.3, 0.55, 16.4, 0.26, 0.3, 0.7, { tint: 0x50565a }); }, (g) => anvil(g, [50.3, 0, 16.4], 1.9)); k.box("oldBrick", 48.7, 0, 18.6, 1.3, 0.95, 2, { tint: 0xd8c4b8 }); instead(k, () => k.box("soil", 48.7, 0.95, 18.6, 1, 0.06, 1.6, { tint: 0x504840, bevel: 0 }), (g) => { heap(g, "soil", [48.7, 0.93, 18.6], [0.56, 0.17, 0.86], 0x4a4440, { rough: 0.3 }); crumbs(g, "soil", [48.7, 0.95, 18.6], 0.42, 7, 0.05, 0x35302e); });
  k.box("blocks", 38.4, 0, 24.3, 2.1, 1.3, 2.1, { tint: 0xc8ccd4 }); k.cyl("oldBrick", 38.4, 1.3, 24.3, 0.9, 0.62, 12.4, 16, { tint: 0xe8d0c4 }); for (const [y, r] of [[7, 0.84], [13.1, 0.78]] as const) k.cyl("limewash", 38.4, y, 24.3, r, r, 0.35, 16, { tint: 0xe0d4c4 }); return b;
}

/** Tall windows, no floor upstairs, and a tower with the bell still in it. */
function chapel(k: Kit, plan: Plan) {
  const [x0, x1, z0, z1, H] = [14.5, 22.5, 29.5, 39, 4.8]; prune(k, () => building(k, { x0, x1, z0, z1, floors: 1, style: { ...STONEY, wall: paint("rubbleWall", plan.by(0xe0e4ec, 0xf0e4d4)), storey: H, thick: 0.5, arch: true, window: { kind: "lattice", w: 1.1, h: 2.5, sill: 1.3, every: 3 }, door: { kind: "plank", w: 1.8, h: 2.7, tint: 0x8c3a30 }, roof: { ...STONEY.roof, pitch: 0.76, over: 0.25, open: true } }, ridge: "z", blank: ["z+"], doors: [["z-", 18.5], ["x+", 36.5]], dress: [null] }), ["cloth", "wood"], (_x, y, _z, s) => s === "cloth" || (y > 3.78 && y < 3.87)); sanctuary(k, plan.by(1, -1));
  for (const z of [32, 33.6, 35.2]) for (const s of [-1, 1]) { const x = 18.5 + s * 2.1; k.box("wood", x, 0, z, 2.2, 0.45, 0.42, { tint: 0xa87c58 }); k.box("wood", x, 0.45, z + 0.24, 2.2, 0.5, 0.07, { tint: 0xa87c58 }); }
  k.box("blocks", 18.5, 0, 37.9, 2.2, 1, 0.8, { tint: 0xe8e4dc }); instead(k, () => k.slab("cloth", 17.9, 19.1, 1, 1.03, 37.45, 38.35, { solid: false, bevel: 0, tint: 0x8c3a30 }), () => {}); k.lamp([18.5, 3.6, 34], 0xffc890, 16, 9); k.cyl("lampWarm", 18.5, 3.7, 34, 0.12, 0.12, 0.2, 8, { solid: false }); k.cyl("rubber", 18.5, 3.9, 34, 0.015, 0.015, 3.4, 5, { solid: false });
  // the tower: solid to the belfry, then four corners and a spire
  const [a, b, c, d, T] = [16.6, 20.4, 39, 42.8, 9.6], wall = paint("rubbleWall", plan.by(0xe0e4ec, 0xf0e4d4)); k.slab(wall.surf, a, b, -1, T, c, d, { bevel: 0, tint: wall.tint }); for (const y of [5.4, T - 0.22]) k.slab("limewash", a - 0.16, b + 0.16, y, y + 0.24, c - 0.16, d + 0.16, { tint: 0xe8dcc8 });
  for (const x of [a + 0.4, b - 0.4]) for (const z of [c + 0.4, d - 0.4]) k.box(wall.surf, x, T, z, 0.8, 3, 0.8, { tint: wall.tint, bevel: 0.03 }); k.slab("limewash", a - 0.1, b + 0.1, T + 3, T + 3.25, c - 0.1, d + 0.1, { tint: 0xe8dcc8 }); hipRoof(k, { x0: a, x1: b, z0: c, z1: d, y: T + 3.25, m: SLATE, wall, pitch: 2.1, over: 0.25 });
  const m = [18.5, 40.9] as const; bell(k, { at: [m[0], T + 1.6, m[1]], outline: [[0.62, 0], [0.5, 0.35], [0.4, 0.8], [0.12, 1.02]], m: paint("paint", 0xa87838), pivot: T + 2.72, yoke: [1, 0], toll: "church", weight: 0.7 }); k.box("wood", m[0], T + 2.6, m[1], 3, 0.24, 0.24, { tint: 0x9a7a5c });
  for (const [s, z] of [[-1, 40.9], [1, 40.9]] as const) { const x = s < 0 ? a : b; k.box("pane", x + s * 0.01, 6.6, z, 0.06, 1.7, 0.5, { solid: false }); k.box("limewash", x + s * 0.03, 6.45, z, 0.16, 0.16, 0.8, { solid: false, tint: 0xe8dcc8 }); }
}

/** One room wide and three high, boarded above the stone. */
function tall(k: Kit, plan: Plan) {
  const r = { x0: 53.4, x1: 59.4, z0: 14, z1: 21.4 }, st: Style = { ...STONEY, upper: paint("siding", plan.by(0xc8dce4, 0xe8d0b0)), quoins: false, window: { kind: "sash", w: 1, h: 1.6, sill: 0.8, every: 3.2 }, door: { kind: "panel", w: 1.4, h: 2.3, tint: 0x3f5a78 }, roof: { kind: "hip", m: SLATE, pitch: 0.7, over: 0.45 } };
  mass(k, { ...r, floors: 3, style: st, faces: ["x-", "x+", "z-", "z+"], doors: [["z-", 55.4]], chimneys: [[54.4, 20.2]] }); balcony({ k, side: "z-", at: r.z0 }, 56.4, LEAD * 2, 4.4, 1.4, { wood: true });
  // a lean-to for the coal, and a step up to everything else
  prism(k, SLATE, "z", 15, 20.6, [[59.4, 2.7], [61.6, 1.9], [61.6, 2.05], [59.4, 2.85]]); k.slab("siding", 59.4, 61.4, 0, 1.95, 15.2, 20.4, { bevel: 0, tint: 0xa8a090 });
}

/** Four walls, half a floor and the roof timbers. The builders went to look at the train. */
function unfinished(k: Kit) {
  const m = paint("rubbleWall", 0xf0e8dc), t = { tint: m.tint }, [x0, x1, z0, z1] = [44, 55, 28.5, 36], wood = paint("woodLight", 0xe8cca0), E = LEAD + 2.7;
  k.wall(m.surf, "x", z0 + 0.2, x0, x1, 0, LEAD - 0.12, 0.4, [{ at: 47.5, w: 1.5, h: 2.3 }, { at: 52.5, w: 1.3, h: 1.3, sill: 0.95 }], t); k.wall(m.surf, "x", z1 - 0.2, x0, x1, 0, LEAD - 0.12, 0.4, [{ at: 46.5, w: 1.3, h: 1.3, sill: 0.95 }], t);
  k.wall(m.surf, "z", x0 + 0.2, z0 + 0.4, z1 - 0.4, 0, LEAD - 0.12, 0.4, [{ at: 32.5, w: 1.5, h: 2.3 }], t); k.wall(m.surf, "z", x1 - 0.2, z0 + 0.4, z1 - 0.4, 0, 1.35, 0.4, [{ at: 30.5, w: 1.6, h: 1.35 }], t);
  landing(k, x0, 49.4, LEAD, z0, z1, { kind: "wood" }); stairs(k, 53.9, 0, 34.8, "x-", 1.4, LEAD, { kind: "open", hideStringerEnd: true, run: 4.5, rails: [-1], rail: "wood", m: wood }); rail(k, [49.35, LEAD, z0], [49.35, LEAD, 33.9], "wood");
  // the frame, with slates on one corner of it
  for (const x of [44.2, 46.8, 49.2]) for (const z of [z0 + 0.2, z1 - 0.2]) k.box("woodLight", x, LEAD, z, 0.2, E - LEAD, 0.2, { tint: wood.tint }); for (const z of [z0 + 0.2, z1 - 0.2]) k.slab("woodLight", x0, 49.4, E, E + 0.18, z - 0.1, z + 0.1, { tint: wood.tint }); const mid = (z0 + z1) / 2, top = E + 2.75;
  for (let x = 44.2; x < 49.5; x += 1) for (const z of [z0 - 0.2, z1 + 0.2]) beam(k, wood, [x, E, z], [x, top, mid], 0.09, 0.16); beam(k, wood, [x0, top, mid], [49.4, top, mid], 0.1, 0.22);
  prism(k, SLATE, "x", 43.8, 46.4, [[z0 - 0.4, E + 0.02], [mid, top + 0.14], [mid, top + 0.26], [z0 - 0.4, E + 0.14]]);
  // boards for the masons outside, blocks to lay, sand, and a mixer's worth of mess
  landing(k, x0, 50.6, LEAD - 0.9, 27.2, 28.4, { kind: "wood", legs: 0 }); for (const x of [44.1, 47.2, 50.4]) pole(k, paint("wood", 0xb09070), [x, 0, 27.3], [x, E + 0.6, 27.3], 0.05); beam(k, paint("wood", 0xb09070), [44.1, 0.2, 27.3], [47.2, LEAD - 1, 27.3], 0.06, 0.08); pallet(k, [52.6, 0, 31.4], 0.2, { n: 1, load: "bricks" }); bagged(k, () => pallet(k, [46.2, LEAD, 30.4], 1.4, { n: 1, load: "sacks" })); seen(k, (g) => { heap(g, "sand", [57, -0.01, 33], [1.45, 0.85, 1.2], 0xf0dcb8, { seg: 18, rows: [1.15, 0.85, 0.55, 0.28, 0.08] }); shovel(g, [57.5, 0.36, 32.6]); });
}
/** Left standing in the sand. */
function shovel(g: Kit, [x, y, z]: readonly [number, number, number]) { pole(g, paint("wood", 0xc89a68), [x, y, z], [x + 0.32, y + 1.05, z - 0.2], 0.018, false, 6); pole(g, paint("wood", 0xc89a68), [x + 0.24, y + 1.05, z - 0.25], [x + 0.4, y + 1.05, z - 0.15], 0.016, false, 6); lathe(g, "plating", [x - 0.1, y - 0.3, z + 0.06], [[0.05, 0], [0.13, 0.1], [0.12, 0.34], [0.03, 0.4]], { seg: 6, roll: -0.3, tint: 0x7a7e82, dent: (u) => (Math.abs(Math.sin(u * 6.283)) > 0.5 ? 0.15 : 1) }); }
