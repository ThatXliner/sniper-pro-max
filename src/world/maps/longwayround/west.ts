import type { Kit } from "../../kit";
import { building, mass, type Built } from "../../parts/buildings";
import { on, paint, prism, type Dir, type Rect } from "../../parts/forms";
import { palm } from "../../parts/green";
import { bulbs, item, signboard } from "../../parts/inside";
import { colonnade, gateway, lowWall } from "../../parts/masonry";
import { landing, rail, ramp, stairs, takeoff, wallLamp } from "../../parts/ways";
import { barrels, crates, stall } from "../../parts/yard";
import { barrel, bay, dovecote, screenBox, teeth, tinShade, vents } from "./houses";
import { brush, carpet, chalk, earth, EARTH, edges, facing, jars, ROOF, S, sails, SOUTH_CLOTH, tiled, TOP, vigas, washing } from "./look";

const flat = { bevel: 0 } as const;
/** The covered ways, as holes in one block of town. The room in the middle joins them. */
const LONG: Rect = [-40, -35, -14, 10], ROOM: Rect = [-42, -28, -28, -14], NORTH: Rect = [-36, -31, -50, -28], SHOPS: Rect = [-25, -21, -19, 10], CHANNEL: Rect = [-28, -7, -23, -19];
/** Where the sky comes in, and people can drop through. */
const SHAFTS: Rect[] = [[-39, -36, -5.4, -2], [-37.6, -32.4, -23.6, -18.4], [-24.2, -21.8, -7.4, -4.2], [-35, -32, -40.6, -37.6]];
/** The channel's floor dips, so the ground under it has to be left out. */
export const DIP: Rect = [-26, -9, -23, -19], DEEP = -1.2;

/** Built houses between the covered ways, one storey, their roofs one street over the other streets. */
export function covered(k: Kit) {
  const all: Rect = [-46, -16, -50, 10], blocks: [Rect, number][] = [[[-46, -40, -14, 10], 0], [[-35, -25, -14, 10], 2], [[-21, -16, -19, 10], 4], [[-46, -42, -28, -14], 3], [[-28, -25, -19, -14], 1], [[-46, -36, -50, -28], 5], [[-31, -16, -50, -28], 0], [[-28, -16, -28, -23], 3]];
  for (const [r, i] of blocks) { const faces = edges(r, all).filter((d): d is "z-" | "z+" => d[0] === "z"), north = r[2] <= -50; mass(k, { x0: r[0], x1: r[1], z0: r[2], z1: r[3], floors: 1, style: north ? chalk(i) : earth(i), faces, bare: (["x-", "x+", "z-", "z+"] as Dir[]).filter((d) => !(faces as Dir[]).includes(d)), gaps: ([["z-", -25.2, 1.9], ["z+", -27.6, 2.2], ["z+", -43.8, 2.6]] as ["z-" | "z+", number, number][]).filter(([d, u]) => faces.includes(d) && u > r[0] && u < r[1]), blank: ["z-", ["z+", -34, -27]] }); }
  for (const [x0, x1, z0, z1] of [LONG, ROOM, NORTH, SHOPS, CHANNEL]) {
    const holes = SHAFTS.filter((h) => h[0] >= x0 && h[1] <= x1 && h[2] >= z0 && h[3] <= z1), cuts = [z0, ...holes.flatMap((h) => [h[2], h[3]]), z1];
    for (let i = 0; i + 1 < cuts.length; i++) { const h = holes.find((q) => q[2] === cuts[i]); if (h) { k.slab("clay", x0, h[0], ROOF - 0.3, ROOF, h[2], h[3], { ...flat, tint: 0xfff0e0 }); k.slab("clay", h[1], x1, ROOF - 0.3, ROOF, h[2], h[3], { ...flat, tint: 0xfff0e0 }); } else k.slab("clay", x0, x1, ROOF - 0.3, ROOF, cuts[i]!, cuts[i + 1]!, { ...flat, tint: 0xfff0e0 }); }
  }
  for (const [x0, x1, z0, z1] of SHAFTS) { k.slab("sandstone", x0 - 0.3, x0, ROOF, ROOF + 0.42, z0 - 0.3, z1 + 0.3, { tint: 0xffecd4 }); k.slab("sandstone", x1, x1 + 0.3, ROOF, ROOF + 0.42, z0 - 0.3, z1 + 0.3, { tint: 0xffecd4 }); for (let x = x0 + 0.5; x < x1; x += 0.95) k.box("wood", x, ROOF - 0.18, (z0 + z1) / 2, 0.12, 0.12, z1 - z0, { ...flat, solid: false, tint: 0xa88058 }); }
  inside(k);
}
function inside(k: Kit) {
  const rib = (axis: "x" | "z", at: number, mid: number, w: number, y = 0) => { k.arch("sandstone", axis, at, mid, w, y + 2.0, ROOF - 0.3, 0.5, 0.1, 0xffecd4); for (const e of [-1, 1]) { const p = mid + e * (w / 2 - 0.12); k.box("sandstone", axis === "x" ? p : at, y, axis === "x" ? at : p, axis === "x" ? 0.24 : 0.5, 2.05, axis === "x" ? 0.5 : 0.24, { ...flat, tint: 0xffecd4 }); } };
  for (const z of [8.6, 4, -0.6, -7, -11.4]) rib("x", z, -37.5, 5); for (const z of [-30, -34.6, -43, -48.6]) rib("x", z, -33.5, 5); for (const z of [8.8, 4.4, 0, -10, -14.4]) rib("x", z, -23, 4); for (const x of [-20, -15, -8]) rib("z", x, -21, 4, x === -8 ? 0 : DEEP);
  // floors: worn stone, and the channel with a little water still in it
  const pave = (r: Rect, tint: number) => k.slab("cobble", r[0], r[1], -0.1, 0.012, r[2], r[3], { ...flat, tint }); pave(LONG, 0xf8f0e4); pave(NORTH, 0xf0e4d4); pave(SHOPS, 0xf8f0e4); k.slab("floorTile", ROOM[0], ROOM[1], -0.1, 0.014, ROOM[2], ROOM[3], { ...flat, tint: 0xfff4e8 }); k.slab("blocks", DIP[0] + 4, DIP[1] - 4, DEEP - 0.3, DEEP, DIP[2], DIP[3], { ...flat, tint: 0xd8ccb8 });
  ramp(k, [DIP[0] + 4, DEEP, -21], [DIP[0], 0, -21], 4, { m: paint("blocks", 0xe0d0b8), thick: 0.3 }); ramp(k, [DIP[1] - 4, DEEP, -21], [DIP[1], 0, -21], 4, { m: paint("blocks", 0xe0d0b8), thick: 0.3 }); k.slab("water", -20.4, -14.4, DEEP + 0.02, DEEP + 0.035, -21.5, -20.5, { ...flat, solid: false }); for (const z of [-21.6, -20.4]) k.slab("sandstone", -20.6, -14.2, DEEP, DEEP + 0.09, z - 0.12, z + 0.12, { ...flat, solid: false, tint: 0xffecd4 });
  for (const z of [-23, -19]) { k.slab("blocks", DIP[0], DIP[1], DEEP - 0.3, 0, z === -23 ? -23.3 : -19, z === -23 ? -23 : -18.7, { ...flat, tint: 0xd8ccb8 }); }
  // the room: four columns round the light, and something to hide behind
  for (const x of [-38.6, -31.4]) for (const z of [-24.6, -17.4]) { k.box("sandstone", x, 0, z, 1, 0.3, 1, { tint: 0xf8e0c4 }); k.cyl("limewash", x, 0.3, z, 0.4, 0.34, 2.5, 14, { tint: 0xf8ead4 }); k.cyl("whiteTile", x, 0.3, z, 0.42, 0.41, 0.7, 14, { solid: false, tint: 0x55b0b8 }); k.box("sandstone", x, 2.8, z, 0.95, 0.5, 0.95, { tint: 0xf8e0c4 }); }
  k.cyl("sandstone", -35, 0, -21, 1.35, 1.25, 0.62, 16, { tint: 0xffe8cc }); k.cyl("whiteTile", -35, 0.62, -21, 1.36, 1.36, 0.08, 16, { tint: 0x6ab0b0 }); k.cyl("water", -35, 0.66, -21, 1.05, 1.05, 0.05, 16, { solid: false });
  item(k, "sacks", -41.9, 0, -20, Math.PI / 2); jars(k, -41.2, 0, -26.6, 4); jars(k, -29, 0, -15, 3); crates(k, [-30, 0, -26.4], 0.4, 3); carpet(facing(k, "x+", -42), -17, 2.5, 1.6, 1.7, 0xa84030); carpet(facing(k, "z+", -28), -40, 2.6, 1.8, 1.8, 0x2f6a80);
  // the arcade is all little shops, shut to the wall
  const w = facing(k, "x-", -21), e = facing(k, "x+", -25); for (const [f, z, t] of [[w, 6.6, 0x4a90a0], [w, -2.2, 0xb8603c], [w, -12.2, 0x8aa060], [e, 2.2, 0xc89040], [e, -2.4, 0x4a90a0], [e, -12, 0xa84a38]] as const) { on(f, "shutter", z, 0.1, 0.04, 2.6, 2.1, 0.06, { tint: t }); on(f, "wood", z, 2.2, 0.08, 2.9, 0.2, 0.16, { tint: 0xa87850 }); }
  for (const z of [6.6, -12.2]) { k.slab("wood", -21.65, -21, 0, 0.5, z - 1.2, z + 1.2, { tint: 0xc8986c }); for (let i = 0; i < 4; i++) k.cyl("gravel", -21.34, 0.5, z - 0.85 + i * 0.56, 0.24, 0.03, 0.24, 12, { solid: false, tint: [0xd98e1f, 0x9c3a1e, 0x7a8a2b, 0xe3c06a][i]! }); }
  barrels(k, [-24.2, 0, -0.4], 2, true); jars(k, -39.2, 0, 1.6, 4); crates(k, [-36, 0, -12.6], 0.2, 3); jars(k, -31.7, 0, -35, 3); barrels(k, [-35.1, 0, -45.6], 3, true); k.prop("hand_truck", -39.3, 0, -9.4, 1.4);
  for (const [x, y, z, p] of [[-37.5, 2.1, 6.4, 34], [-37.5, 2.1, -9.4, 34], [-33.5, 2.1, -32.4, 34], [-33.5, 2.1, -46, 34], [-23, 2.1, 6.6, 34], [-23, 2.1, 1.6, 30], [-23, 2.1, -12.2, 34], [-39.6, 2.1, -16.4, 26], [-30, 2.1, -23.6, 26], [-17.6, 0.9, -21, 30], [-11, 1.7, -21, 26]] as const) { k.lamp([x, y, z], 0xffdcb0, p, 10); k.prop("Lantern_01", x, y + 0.35, z, x, 1.4); k.cable([x, y + 0.85, z], [x, ROOF - 0.3, z], 0, 0.01); }
}

/** The second storey of the town: rooms put up on the roofs, washing, and somebody's pigeons. */
export function upper(k: Kit): void {
  const at = (x0: number, x1: number, z0: number, z1: number, i: number, faces: Dir[], north = false) => { mass(k, { x0, x1, z0, z1, y: ROOF, floors: 1, style: north ? chalk(i) : earth(i), faces, doors: [[faces.includes("x+") ? "x+" : "x-", (z0 + z1) / 2 + 0.6]] }); for (const f of faces) if (f[0] === "x") vigas(facing(k, f, f === "x+" ? x1 : x0), z0, z1, TOP); };
  at(-46, -42.4, -9, 6, 1, ["x+", "z-", "z+"]); teeth(facing(k, "x+", -42.4), -8.8, 5.8, TOP + 0.66, 0xfaf0e0); screenBox(facing(k, "x+", -42.4), -6, ROOF + 0.9, 1.8); at(-33.4, -28.6, -9.6, 2.6, 3, ["x-", "x+", "z-", "z+"]); mass(k, { x0: -46, x1: -42.4, z0: -30, z1: -16, y: ROOF, floors: 1, style: earth(4, { roof: { kind: "gable", m: paint("corrugated", 0xd8b8a0), pitch: 0.4, over: 0.45 }, crown: undefined }), faces: ["x+", "z-", "z+"], doors: [["x+", -21]], ridge: "z" }); at(-46, -39.4, -46.4, -34, 1, ["x+", "z-", "z+"], true); at(-28.6, -20.4, -46, -36, 3, ["x-", "x+", "z-", "z+"], true); at(-28, -22, -28.4, -23.4, 2, ["x-", "x+", "z-", "z+"]); vents(facing(k, "x+", -22), -26, ROOF + 2.3, 4); barrel(k, "x", -25.9, 4.2, -27.6, -22.4, TOP, 1.5);
  for (const [x, z, r, t] of [[-24.6, -41, 2.3, 0x4aa0b0], [-30.8, -3.4, 1.7, 0xf4d8b0], [-42.6, -40.4, 2.1, 0xfaf2e2]] as const) { k.cyl("limewash", x, TOP, z, r + 0.12, r + 0.12, 0.5, 20, { tint: 0xf8ecd4 }); k.dome(t === 0x4aa0b0 ? "whiteTile" : "limewash", x, TOP + 0.5, z, r, 0.92, t); }
  // low things to get down behind on the way over
  for (const [a, b, i] of [[[-41.6, -12.4], [-38.4, -12.4], 0], [[-26, 7], [-22, 7], 1], [[-19.6, -10], [-19.6, -13.4], 2], [[-31.6, -30.6], [-28.6, -30.6], 3], [[-18.6, -30], [-18.6, -33.2], 0], [[-36.6, 1.4], [-34.4, 1.4], 3], [[-38, -31.4], [-38, -28.6], 1]] as const) lowWall(k, [a[0], a[1]], [b[0], b[1]], ROOF, 0.95, EARTH[i]!, 0.34);
  washing(k, [-39.6, ROOF + 2.2, 4.6], [-33.6, ROOF + 2.2, 4], [0xf4ecd8, 0xc8502e, 0x5a90a0, 0xf0c878]); washing(k, [-27.8, ROOF + 2.2, -13], [-20, ROOF + 2.2, -15], [0xf4ecd8, 0x4a7a98, 0xd8902e]); washing(k, [-38.6, ROOF + 2.2, -36.6], [-29, ROOF + 2.2, -35.4], [0x2f7fa8, 0xf4ecd8, 0x5fa8a0]);
  // the pigeons have the best house in the street
  dovecote(k, -19.2, ROOF, -4.6); tinShade(k, -37, -33.6, -8.8, -5.8, ROOF, 2.1, 2.7);
  for (const [x, z, w, l, t] of [[-37.4, -10, 1.6, 2.4, 0xa84030], [-30.4, 6.4, 2.6, 1.6, 0x2f6a80], [-19, 3.4, 1.6, 2.6, 0xa84030], [-23, -31, 2.6, 1.6, 0x2f6a80]] as const) { k.box("carpet", x, ROOF - 0.02, z, w, 0.035, l, { ...flat, solid: false, tint: t }); k.box("carpet", x, ROOF - 0.015, z, w - 0.4, 0.035, l - 0.4, { ...flat, solid: false, tint: 0xe8d0a0 }); } brush(k, -20, -16.8, ROOF, 1.6, 5.4); crates(k, [-33.6, ROOF, -13.2], 0.4, 3); lowWall(k, [-40, -24], [-40, -20.4], ROOF, 0.95, EARTH[4]!, 0.34);
  jars(k, -40.6, ROOF, 8.4, 3); jars(k, -29, ROOF, -33.6, 3); crates(k, [-18.4, ROOF, -24.6], 0.6, 2); k.prop("plastic_monobloc_chair_01", -27, ROOF, 4.4, 0.6); k.prop("plastic_monobloc_chair_01", -26.2, ROOF, 5.2, 2.6); k.prop("potted_plant_02", -34.4, ROOF, 9.2, 1); k.prop("potted_plant_02", -17, ROOF, 9, 1); brush(k, -27.6, -24.2, ROOF, -18.6, -15.4); k.cyl("carpet", -26, ROOF - 0.01, -17, 1.3, 1.3, 0.03, 16, { solid: false, tint: 0xa84030 });
}

/** The south plaza: a market in red and earth, with the covered ways going in under the houses on its far side. */
export function market(k: Kit) {
  k.slab("cobble", -46, -16, -0.1, 0.012, 10, 50, { ...flat, tint: 0xfff4e4 }); for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; k.box("terracotta", -31 + Math.cos(a) * 5.6, -0.08, 30 + Math.sin(a) * 5.6, 1.35, 0.1, 0.5, { ...flat, solid: false, yaw: -a + Math.PI / 2, tint: 0xe8a888 }); }
  // mouths of the covered ways, and the stair to the roofs between them
  const f = facing(k, "z+", 10); gateway(f, -37.5, 0, 4.4, 3.2, { m: EARTH[0]!, trim: paint("sandstone", 0xffe8cc) }); gateway(f, -23, 0, 3.6, 3.2, { m: EARTH[2]!, trim: paint("sandstone", 0xffe8cc) }); for (const [a, b] of [[-40, -39.7], [-35.3, -35], [-25, -24.8], [-21.2, -21]] as const) k.slab("sandstone", a, b, 0, ROOF - 0.3, 9.5, 10, { ...flat, tint: 0xffe8cc });
  k.slab("sandstone", -40, -35, ROOF - 0.3, ROOF + 0.62, 9.7, 10, { ...flat, tint: 0xffe8cc }); k.slab("sandstone", -25, -21, ROOF - 0.3, ROOF + 0.62, 9.7, 10, { ...flat, tint: 0xffe8cc }); signboard(f, "SPICE AND SHADE", -23, ROOF - 0.14, 0.42, { board: paint("wood", 0xa8583a), ink: 0xf8e8c8 });
  const [hx] = stairs(k, -34, 0, 10.95, "x+", 1.7, S, { m: paint("sandstone", 0xf8dcc0), rails: [1], rail: "wood" }); landing(k, hx, -26.4, S, 10, 11.8, { kind: "stone", rails: ["x1", "z1"], rail: "wood" }); k.slab("clay", hx, -26.4, 0, S - 0.2, 10, 11.8, { ...flat, tint: 0xffe2c4 }); vigas(f, -46, -40.4, S); vigas(f, -21, -16, S);
  // a well under a palm
  k.cyl("sandstone", -31, 0, 30, 1.5, 1.4, 0.75, 18, { tint: 0xffe4c4 }); k.cyl("water", -31, 0.7, 30, 1.1, 1.1, 0.06, 18, { solid: false }); for (const e of [-1.25, 1.25]) k.box("wood", -31 + e, 0.6, 30, 0.18, 2.3, 0.18, { tint: 0xb08058 }); k.box("wood", -31, 2.9, 30, 3, 0.2, 0.2, { tint: 0xb08058 }); k.cyl("wood", -31, 2.3, 30, 0.2, 0.2, 0.5, 10, { solid: false, tint: 0xc89868 }); palm(k, [-35.4, 0, 33.6], { h: 9, lean: 1.4 }); palm(k, [-27.2, 0, 24.2], { h: 7.6, lean: -1 }); for (const [x, z] of [[-35.4, 33.6], [-27.2, 24.2]] as const) { k.cyl("sandstone", x, 0, z, 1, 0.95, 0.5, 14, { tint: 0xf8dcc0 }); k.cyl("soil", x, 0.42, z, 0.84, 0.84, 0.1, 14, { solid: false }); }
  // an arcade down the west side, its roof a place to watch from
  colonnade(k, "x+", -42, 13, 47, 0, { bay: 4.25, high: 2.5, top: S, m: EARTH[1]!, trim: paint("sandstone", 0xffe8cc), thick: 0.6 }); k.slab("terracotta", -46, -41.7, S - 0.24, S, 13, 47.2, { ...flat, tint: 0xf4d0b4 }); k.slab("terracotta", -46, -42, -0.1, 0.02, 13, 47, { ...flat, tint: 0xf4d0b4 }); for (const [a, b] of [[13.4, 17.6], [21, 26], [34, 39], [43, 46.6]] as const) lowWall(k, [-41.95, a], [-41.95, b], S, 0.85, EARTH[1]!, 0.36);
  // up from the covered roofs, over the corner
  k.slab("clay", -46, -41.7, 0, S, 10, 13, { ...flat, tint: 0xffe2c4 });
  for (const [z, t] of [[18, 0xb8603c], [26.5, 0x4a90a0], [35, 0x9a4a30], [43.4, 0xc89040]] as const) { on(facing(k, "x+", -46), "shutter", z, 0.05, 0.05, 2.8, 2.3, 0.08, { tint: t }); on(facing(k, "x+", -46), "wood", z, 2.4, 0.1, 3.1, 0.2, 0.2, { tint: 0xa87850 }); }
  item(k, "sacks", -45.9, 0, 22.4, Math.PI / 2); item(k, "crates", -45.9, 0, 31, Math.PI / 2); jars(k, -45.2, 0, 39.4, 4); bulbs(k, [-44, 3.1, 14], [-44, 3.1, 46], 18, 0.35, 8);
  // stalls, not in a row
  stall(k, [-37.4, 0, 18.4], 0.3, { tints: [0xc8502e, 0xf4e4c4], wares: "fruit" }); stall(k, [-26.4, 0, 17.6], -0.5, { tints: [0xd8902e, 0xf4e4c4], wares: "pots" }); stall(k, [-24.4, 0, 35.4], 1.9, { tints: [0xa84030, 0xf4e4c4], wares: "cloth" }); stall(k, [-36.8, 0, 42.4], 2.9, { tints: [0x4a90a0, 0xf4e4c4], wares: "fruit" }); stall(k, [-20.6, 0, 27], 1.4, { tints: [0xc8502e, 0xf4e4c4], wares: "pots" });
  crates(k, [-39, 0, 25.6], 0.7, 3); barrels(k, [-29.6, 0, 42.8], 4, true); jars(k, -23.6, 0, 22.4, 5); lowWall(k, [-32.4, 38.6], [-28.6, 38.6], 0, 0.95, EARTH[3]!); lowWall(k, [-33.6, 21.6], [-33.6, 24.6], 0, 0.95, EARTH[3]!); k.prop("hand_truck", -28, 0, 40.4, 2); k.prop("CoffeeCart_01", -19.4, 0, 43, -0.6);
  sails(k, -25, -16.4, 44, 49.4, 4.6, SOUTH_CLOTH, 0.5, [[0, 0]]); 
}

export interface Row { tea: Built; home: Built; inn: Built }
/** The houses between the west side and the middle. */
export function row(k: Kit): Row {
  const x0 = -16, x1 = -7, wide = { w: 2, bare: true };
  const tea = building(k, { x0, x1, z0: 30, z1: 50, floors: 2, style: earth(1, { upper: EARTH[4]! }), doors: [["x-", 37], ["x+", 45], ["x-", 33, 1], ["z+", -10.4], ["z-", -11.4, 1, { w: 1.6, bare: true }]], balconies: [["x+", 46.6, 1]], windows: [["x+", 34.4, 1], ["x+", 42.8, 1], ["x-", 45, 1], ["x-", 47.4, 0]], blank: ["z-"], stairs: [{ side: "x+", from: 39.6, toward: "-" }], walls: [["x", 43, [-14]]], dress: ["home", "store"], gaps: [["z-", -13.4, 2.4], ["x+", 37, 2.4]], head: "hut" });
  landing(k, -17.4, -16, S, 31.4, 34.6, { kind: "wood", rails: ["x0", "z0", "z1"], rail: "wood" }); signboard(facing(k, "x-", x0), "THE LONG TEA", 40.4, 2.9, 0.5, { board: paint("wood", 0x8a4030), ink: 0xf8e8c8 }); vigas(facing(k, "x+", x1), 30, 50, TOP); vigas(facing(k, "x-", x0), 30, 50, TOP); tinShade(k, -14.8, -10.6, 44.6, 49, TOP, 2.2, 2.8, 0xc8d0c8);
  const home = building(k, { x0, x1, z0: 10, z1: 25.6, floors: 1, style: earth(3), doors: [["x-", 14.4], ["x+", 20], ["z-", -9, 0, { shut: true }]], windows: [["x+", 14, 0], ["x-", 21, 0]], blank: [], dress: ["shop"], walls: [["x", 17.4, [-11.6]]], bare: [], gaps: [["z+", -11.4, 1.6], ["z+", -14.9, 1.7], ["x-", 11.6, 2.2]], stairs: [{ side: "x+", from: 23.6, toward: "-" }], head: "open" }); vigas(facing(k, "x+", x1), 10, 25.6, S); vigas(facing(k, "x-", x0), 10, 25.6, S);
  // the short way through between them, with a beam or two to swing from
  for (const z of [26.6, 27.8, 29]) k.box("wood", -11.5, 3.1, z, 9, 0.2, 0.2, { tint: 0xa87850 }); k.slab("cobble", x0, x1, -0.1, 0.012, 25.6, 30, { ...flat, tint: 0xf0d4b8 }); sails(k, -15.6, -7.4, 26, 29.6, 3.5, SOUTH_CLOTH, 0.3); jars(k, -15.2, 0, 29.3, 3); takeoff(k, [-15.6, 25.75], [-14.2, 25.75], S);
  // a room over the way through, from the roof on one side into the house on the other
  k.slab("wood", -13.8, -8.6, S - 0.3, S, 25.6, 30, { ...flat, tint: 0xc09870 }); for (const z of [25.75, 27.1, 28.5, 29.8]) k.box("wood", -11.2, S - 0.52, z, 5.2, 0.24, 0.22, { ...flat, solid: false, tint: 0x9a7048 }); const room = earth(4); k.wall(room.wall.surf, "z", -8.75, 25.6, 30, S, S + 3, 0.3, [{ at: 27.8, w: 1.6, h: 1.3, sill: 1 }], { tint: room.wall.tint }); k.wall(room.wall.surf, "z", -13.65, 25.6, 30, S, S + 3, 0.3, [{ at: 27.8, w: 1.2, h: 1.1, sill: 1.1 }], { tint: room.wall.tint }); k.wall(room.wall.surf, "x", 25.75, -13.5, -8.9, S, S + 3, 0.3, [{ at: -11.4, w: 1.6, h: 2.4 }], { tint: room.wall.tint }); prism(k, paint("terracotta", 0xffd8c0), "z", 25.3, 30, [[-14.2, S + 2.95], [-8.2, S + 2.95], [-11.2, S + 4.2]]); for (const e of [-1, 1]) for (let i = 1; i < 6; i++) { const t = i / 6, u = -11.2 + e * 3 * t, v = S + 4.22 - 1.25 * t; k.box("terracotta", u, v - 0.02, 27.65, 0.07, 0.06, 4.7, { ...flat, solid: false, tint: 0xc88868 }); } k.lamp([-11.2, S + 2.1, 27.8], 0xffd8a8, 20, 7); screenBox(facing(k, "x-", -13.8), 28.9, S + 0.8, 1.2, 1.6, 0.6);
  mass(k, { x0, x1, z0: -2.5, z1: 10, floors: 2, style: earth(0, { upper: EARTH[3]! }), faces: ["x+", "x-", "z+", "z-"], doors: [["x+", 5.4]], gaps: [["x+", 0, 2.4], ["x+", 6.3, 3], ["z-", -11.6, 2.4], ["z+", -11.6, 2.4]] }); bay(k, "x+", x1, 3.4, 9.4, S, 1.2, earth(5, { wall: EARTH[4]! }));
  mass(k, { x0, x1, z0: -19, z1: -2.5, floors: 1, style: chalk(3), faces: ["x+"], bare: ["x-", "z-", "z+"], doors: [["x+", -7.4], ["x+", -14.4]], gaps: [["x+", -11, 2.4]] }); vigas(facing(k, "x+", x1), -19, -2.6, S);
  gateway(facing(k, "x+", x1), -21, 0, 3.6, 3.2, { m: paint("limewash", 0xf6ead0), trim: paint("sandstone", 0xfff4e4) }); k.slab("limewash", -7.3, -7, S - 0.3, S + 0.62, -23, -19, { ...flat, tint: 0xf6ead0 }); for (const [a, b] of [[-23, -22.8], [-19.2, -19]] as const) k.slab("limewash", -7.5, -7, 0, S, a, b, { ...flat, tint: 0xf6ead0 });
  const inn = building(k, { x0, x1, z0: -50, z1: -23, floors: 2, style: chalk(0, { upper: paint("plaster", 0xfff4e6) }), doors: [["x+", -30], ["z-", -11], ["x-", -32, 1, wide], ["z+", -14, 1, wide]], windows: [["x+", -26, 1], ["x+", -36.4, 1], ["x+", -42, 1]], blank: ["x-"], stairs: [{ side: "x-", from: -47.6, toward: "+" }], walls: [["x", -39.4, [-12]]], dress: ["home", "bedroom"], gaps: [["x+", -34, 2.4], ["x-", -28, 2.4]], head: "hut" }); vigas(facing(k, "x+", x1), -50, -23, TOP); screenBox(facing(k, "x+", x1), -31, S + 0.75, 2.2, 1.9, 0.8, 0x5a98a0); screenBox(facing(k, "x+", x1), -46.6, S + 0.75, 1.8, 1.9, 0.8, 0x5a98a0); barrel(k, "x", -46.6, 4.6, -13.6, -7.6, TOP, 1.7); tiled(facing(k, "x+", x1), -49.6, -23.4, S - 0.2, 3); return { tea, home, inn };
}
/** Out of the north yard and round to the covered ways. */
export function northLane(k: Kit) {
  k.slab("cobble", -45, -30, -0.1, 0.012, -62, -50, { ...flat, tint: 0xf4ecdc }); const f = facing(k, "z-", -50); gateway(f, -33.5, 0, 4.4, 3.2, { m: paint("limewash", 0xf0e6d4), trim: paint("sandstone", 0xfff4e4) }); k.slab("limewash", -36, -31, ROOF - 0.3, ROOF + 0.62, -50, -49.7, { ...flat, tint: 0xf0e6d4 }); for (const [a, b] of [[-36, -35.7], [-31.3, -31]] as const) k.slab("sandstone", a, b, 0, ROOF - 0.3, -50, -49.5, { ...flat, tint: 0xfff4e4 });
  const [hx] = stairs(k, -18.4, 0, -50.95, "x-", 1.7, S, { m: paint("limewash", 0xf4ecdc), rails: [1], rail: "wood" }); landing(k, -26.2, hx, S, -51.8, -50, { kind: "stone", rails: ["x0", "z0"], rail: "wood" }); k.slab("limewash", -26.2, hx, 0, S - 0.2, -51.8, -50, { ...flat, tint: 0xf4ecdc }); tiled(f, -45.6, -36.6, 1.9, 4); vigas(f, -46, -36.4, S);
  jars(k, -38, 0, -51.2, 4); crates(k, [-42.6, 0, -53], 0.5, 3); lowWall(k, [-37.4, -56.4], [-33.8, -56.4], 0, 0.95, paint("limewash", 0xf4ecdc)); palm(k, [-41.6, 0, -59], { h: 8.4, lean: 1 }); wallLamp(f, -30.2, 2.7, 20); rail(k, [-26.2, S, -51.8], [-26.2, S, -50.1], "wood");
}
