import type { Kit } from "../../kit";
import { building, STYLES, type Style } from "../../parts/buildings";
import { paint, solid, type V3 } from "../../parts/forms";
import { duck } from "../../parts/bells";
import { broadleaf, bush, hedge } from "../../parts/green";
import { bulbs, item, signboard } from "../../parts/inside";
import { tub } from "../../parts/pool";
import { landing, rail, ramp, stairs, takeoff } from "../../parts/ways";
import { bench, lampPost, tent } from "../../parts/yard";
import { weatherHouse } from "../../parts/wear";
import { arcade } from "./arcade";
import { GARAGE, garageRoom } from "./halls";
import { deco, dressing, falseFront, marquee, sawtooth } from "./fronts";
import { ALL, bunting, KERB, panes, plan, tower, rope } from "./kit";
import { boards, both, picnic, roofed, unit } from "./roofs";

const G = KERB;
/** East of the avenue between the railway and the cross street: grass, a fountain, a bandstand and what's left of the party. */
export function park(k: Kit) {
  k.slab("grass", 13, 78, -0.2, G + 0.03, 9, 38, { bevel: 0, tint: 0xdcecc0, draw: { min: [0.035, 0, 0], max: [-0.035, 0, -0.035] } });
  const walk = (a: number, b: number, c: number, d: number) => k.slab("gravel", a, b, G, G + 0.045, c, d, { bevel: 0, tint: 0xf4e4c8 }); walk(13, 78, 21.4, 24.6); walk(45.4, 48.6, 9, 38); k.cyl("gravel", 47, G - 0.1, 23, 8.2, 8.2, 0.155, 32, { tint: 0xf4e4c8 });
  // low wall and hedge round it, open at the middles
  for (const [a, b] of [[13, 23.2], [28.8, 44.6], [49.4, 78]] as const) { k.slab("blocks", a, b, 0, 0.62, 37.6, 38, { bevel: 0, tint: 0xe0d4c4 }); k.slab("limewash", a - 0.05, b + 0.05, 0.62, 0.72, 37.52, 38.08, { tint: 0xe8dccb }); } for (const [a, b] of [[9, 20.8], [25.2, 38]] as const) for (const x of [13.2, 77.8]) { k.slab("blocks", x - 0.2, x + 0.2, 0, 0.62, a, b, { bevel: 0, tint: 0xe0d4c4 }); k.slab("limewash", x - 0.28, x + 0.28, 0.62, 0.72, a, b, { tint: 0xe8dccb }); }
  hedge(k, [17, G, 27.4], [28, G, 27.4], { h: 1.3 }); hedge(k, [54, G, 19.4], [66, G, 19.4], { h: 1.3 }); hedge(k, [69.6, G, 27], [69.6, G, 35], { h: 1.3 }); hedge(k, [22.6, G, 13], [22.6, G, 19], { h: 1.3 });
  for (const [x, z, h] of [[17.6, 33.4, 8.5], [20.4, 31, 7], [37.6, 33.6, 9.4], [38.4, 15.4, 7.6], [55.6, 33, 8.6], [63.4, 28.4, 7.4], [73.8, 32.6, 9], [74, 14.6, 8.4], [59.4, 13.6, 7.4]] as const) broadleaf(k, [x, G, z], { h, tint: k.pick([0xf0d878, 0xe8a848, 0xd8e098, 0xe07a3c, 0xc8d888]) }); for (const [x, z] of [[14.6, 12], [35.4, 36.4], [52, 35.8], [76, 24], [66, 35.6], [43.4, 11]] as const) bush(k, [x, G, z], { r: 0.9, tint: 0xc8d8a0 });
  fountain(k, 47, 23); bandstand(k, 62.6, 23.4);
  tent(k, [21.4, G, 23], 1.57, { kind: "marquee", tint2: plan.by(0xb83a30, 0x2f7f90) }); for (const [x, z, y] of [[34.6, 26.6, 0.4], [36.2, 20, 1.2], [19.4, 22.6, 0.1], [23.6, 23.6, 1.7], [56.4, 26.6, 0.9]] as const) k.prop("wooden_picnic_table", x, G, z, y);
  for (const [x, z, y] of [[42, 31, 1.57], [52, 14, -1.57], [70.8, 20.6, 0], [30.6, 20.4, 0]] as const) bench(k, [x, G, z], y); for (const [x, z] of [[40, 20.6], [54, 25.4], [28, 25.4], [70, 25.4], [44.6, 12.4], [49.4, 33]] as const) lampPost(k, [x, G, z], 0, { kind: "old", on: true, power: 14 });
  bulbs(k, [28, 3.6, 25.4], [40, 3.6, 20.6], 10, 0.9); bulbs(k, [54, 3.6, 25.4], [70, 3.6, 25.4], 12, 1); bunting(k, [28, 3.4, 25.4], [44.6, 3.3, 12.4], 0.8); k.prop("football", 57, G + 0.03, 30, 0); k.prop("boombox", 35, G + 0.78, 26.6, 0); k.prop("concrete_cat_statue", 13.2, 0.72, 24.6, 1.2);
  kiosk(k); office(k);
}
function fountain(k: Kit, x: number, z: number) {
  const m = paint("limewash", 0xece0cc); /* two steps down into it, and a bowl over your head with a floor of its own */ tub(k, m.surf, [x, G, z], [[3.6, -0.05], [3.5, 0.57], [3.12, 0.57], [3.1, 0.3], [2.7, 0.3], [2.68, 0.06], [0, 0.06]], 40, m.tint); k.cyl("water", x, G + 0.47, z, 3.12, 3.12, 0.03, 40, { solid: false }); k.cyl(m.surf, x, G + 0.05, z, 0.6, 0.55, 0.45, 14, { tint: m.tint }); k.cyl(m.surf, x, G + 0.5, z, 0.55, 0.4, 1.3, 14, { tint: m.tint }); tub(k, m.surf, [x, G, z], [[0.3, 1.75], [0.5, 1.75], [1.6, 2.05], [1.6, 2.1], [1.42, 2.1], [1.3, 1.84], [0, 1.84]], 22, m.tint); k.cyl("water", x, G + 2.02, z, 1.39, 1.39, 0.03, 22, { solid: false }); k.cyl(m.surf, x, G + 1.83, z, 0.32, 0.2, 1.07, 12, { tint: m.tint }); k.cyl(m.surf, x, G + 2.85, z, 0.25, 0.8, 0.2, 18, { tint: m.tint }); k.dome(m.surf, x, G + 3.05, z, 0.4, 1.2, m.tint); duck(k, [x + 2.2, G + 0.48, z - 0.9], 1, 3); duck(k, [x - 1.6, G + 0.48, z + 1.9], 3.8, 2.4);
}
/** Eight posts and a copper hat you can climb onto. */
function bandstand(k: Kit, x: number, z: number) {
  const R = 4, n = 8, q = (i: number, r: number, y: number): V3 => { const a = ((i + 0.5) / n) * Math.PI * 2; return [x + Math.cos(a) * r, y, z + Math.sin(a) * r]; }; k.cyl("blocks", x, G - 0.05, z, R + 0.35, R + 0.35, 0.95, 8, { yaw: Math.PI / 8, tint: 0xe0d4c4 }); k.cyl("woodLight", x, G + 0.9, z, R + 0.2, R + 0.2, 0.05, 8, { yaw: Math.PI / 8, tint: 0xe0c49c });
  for (let i = 0; i < n; i++) { const p = q(i, R, G + 0.9); k.cyl("enamel", p[0], p[1], p[2], 0.09, 0.07, 2.7, 8, { tint: 0xf4ece0 }); if (i !== 3 && i !== 7) rail(k, p, q(i + 1, R, G + 0.9), "iron", 0xf4ece0, 0.95); solid(k, paint("zinc", plan.by(0x7fc0a8, 0xd89a70)), [[q(i, R + 0.6, G + 3.5), q(i + 1, R + 0.6, G + 3.5), [x, G + 5.2, z]], [q(i, R + 0.6, G + 3.4), q(i + 1, R + 0.6, G + 3.4), [x, G + 3.4, z]], [q(i, R + 0.6, G + 3.4), q(i + 1, R + 0.6, G + 3.4), q(i + 1, R + 0.6, G + 3.5), q(i, R + 0.6, G + 3.5)]]); }
  k.dome("paint", x, G + 5.1, z, 0.4, 1.4, 0xe8c050); for (const e of [-1, 1]) { ramp(k, [x + e * (R + 2.1), G + 0.03, z], [x + e * (R + 0.1), G + 0.95, z], 2.4, { m: paint("blocks", 0xe0d4c4), rails: false }); } k.lamp([x, G + 2.4, z], 0xffc880, 40, 9); item(k, "piano", x + 1, G + 0.95, z + 2.8, Math.PI); for (const [a, b] of [[-1.6, 0.6], [-0.4, -1.4], [1.8, -1]] as const) k.prop("plastic_monobloc_chair_01", x + a, G + 0.95, z + b, a * 3);
}
function kiosk(k: Kit) {
  const x = 33.4, z = 11.6; for (const [a, b, c, d] of [[-2, 2, -1.4, -1.2], [-2, -1.8, -1.2, 1.4], [1.8, 2, -1.2, 1.4]] as const) k.slab("siding", x + a, x + b, 0, 2.8, z + c, z + d, { bevel: 0, tint: plan.by(0x4a8a7a, 0xb85a3a) }); k.slab("siding", x - 1.8, x + 1.8, 0, 1, z + 1.2, z + 1.4, { bevel: 0, tint: 0xf4ece0 }); k.slab("wood", x - 2, x + 2, 1, 1.06, z + 1, z + 1.7, { tint: 0xc8a070 }); k.slab("zinc", x - 2.3, x + 2.3, 2.8, 2.96, z - 1.7, z + 2, { tint: 0xe0e4e0 }); signboard({ k, side: "z+", at: z + 1.4 }, plan.by("ICE CREAM", "COLD TEA"), x, 2.94, 0.5, { board: paint("wood", plan.by(0xb8483a, 0x2f6f80)) }); k.lamp([x, 1.7, z], 0xffd0a0, 12, 5); k.prop("small_lpg_tank", x - 1.2, 0.02, z - 0.6, 0);
}

const ARCADE: Style = { ...STYLES.townhouse, storey: 3.9, roof: { kind: "flat", m: paint("tarRoof") }, window: { ...STYLES.modern.window, w: 1.8, h: 1.9, sill: 0.85, every: 4.4 }, door: { ...STYLES.townhouse.door, w: 2, h: 2.7 }, chimney: undefined, quoins: false, crown: undefined };
/** West of it, along the same street: an arcade you can run through and over, a tall office, and a garage. */
function office(k: Kit) {
  const st: Style = { ...ARCADE, wall: plan.by(paint("rosePlaster"), paint("ochre", 0xf4e8dc)), upper: undefined, inner: plan.by(paint("paint", 0x6a5ab0), paint("paint", 0xf4e8d4)), floor: plan.by(paint("carpet", 0x6a5cb0), paint("parquet", 0xd8d4d0)), ceiling: plan.by(0x4a4470, 0xf4f0e8) };
  const shut = panes(k, { x0: -36, x1: -14, z0: 11.3, z1: 34, y: G, floors: 2, storey: 3.9, w: 1.8, h: 1.9, sill: 0.85, every: 3.6, trim: st.trim, sides: ["x-", "x+", "z+"], keep: [["x+", 16, 0, 2.4], ["x+", 28, 0, 3.2], ["x-", 18, 0, 2.4], ["z+", -24, 0, 3.2], ["z+", -24, 1, 3], ["x+", 20, 1, 2.4], ["z+", -32, 1, 2.4], ["x-", 26, 1, 2.4], ["x+", 22, 0, 9]] });
  const a = roofed(k, () => building(k, { x0: -36, x1: -14, z0: 11.3, z1: 34, y: G, floors: 2, style: st, doors: [["x+", 16], ["x+", 28, 0, { w: 2.6 }], ["x-", 18], ["z+", -24, 0, { w: 2.6 }], ["z+", -24, 1, { h: 2.4 }]], windows: [["x+", 20, 1], ["z+", -32, 1], ["x-", 26, 1]], blank: ALL, stairs: [{ side: "z-", from: -34.6, toward: "+" }, ], walls: [["x", 22, [-31, -22]], ["x", 22, [-28, -18], 1]], dress: [null, null], gaps: [["x+", 12.95, 2.4], ["x-", 32.9, 1.5]] }), (b) => b.y.at(-1)!, { say: plan.by("HELLO PLANE", "HI MUM"), at: [-25, 25.8, 1.3], things: both(picnic(-19.4, 21.6, 0.5, 0xc83a2e), boards(-17.2, 31, 4.4)) });
  const top = a.y.at(-1)!; dressing(k, { x0: -36, x1: -14, z0: 11.3, z1: 34 }, top, st.trim, true); // a corner of roof on legs, one jump from the platform
  k.slab("slab", -14.02, -11.2, top - 0.2, top, 11.3, 14.8, { bevel: 0.02, tint: 0xe8dccc }); for (const z of [11.6, 14.5]) k.box("limewash", -11.5, G, z, 0.36, top - 0.2 - G, 0.36, { bevel: 0, tint: 0xe8dccb }); rail(k, [-11.26, top, 11.35], [-11.26, top, 14.75], "iron", 0x3a4448); rail(k, [-14, top, 14.75], [-11.26, top, 14.75], "iron", 0x3a4448); takeoff(k, [-13.8, 11.4], [-12.1, 11.4], top);
 // the back of it, which the trains go past, is one big picture
  weatherHouse(a, { sides: ["z-"], mural: { id: plan.side > 0 ? "octopus" : "soup", side: "z-", at: [plan.side > 0 ? -30.4 : -29.6, 4.15], wide: plan.side > 0 ? 5.6 : 8.6 }, above: 0.4, tags: 1, clutter: 0, pipes: 0.6, cracks: 0.9, brick: 0.5 }); weatherHouse(a, { sides: ["x+", "z+"], keep: [...shut, { side: "x+", at: 22, w: 13.6, lo: G, hi: top }], clutter: 0, tags: 0.1, pipes: 0.7, coat: 0 }); weatherHouse(a, { sides: ["x-"], keep: shut, clutter: 0, tags: 0.9, pipes: 1, cracks: 0.9 });
  arcade(k); plan.guard(a.windows[1]!); plan.guard(a.doors[0]!.slice(0, 2)); marquee(k, 22); falseFront({ k, side: "x+", at: -14 }, 16, 28, top, "round", st.wall, st.trim, 3.4); falseFront({ k, side: "z+", at: 34 }, -28.6, -19.4, top, "steps", st.wall, st.trim, 2.6); for (const [x, z] of [[-30, 28], [-22, 29]] as const) unit(k, x, top, z, 2.2, 1.3, 1.5, 0xd0d4d0);
  const w = plan.by(paint("tanBrick"), paint("limewash", 0xd8e0e4)); deco(k, -62, -44, 9, 36, w, plan.by(0xa0b0b8, 0x88b0c8)); tower(k, { x0: -80 + 1, x1: -67, z0: 9, z1: 36, high: 6.4, skin: "loft", wall: paint("oldBrick"), shops: ["z+"], blind: ["x+"], roof: false, hollow: GARAGE }); garageRoom(k); sawtooth(k, -79, -67, 9, 36, 6.14, paint("corrugated", plan.by(0xb8c8c0, 0xd0a890)));
  // the lanes between them: fire stairs up to the arcade's roof, bins, washing
  const f = stairs(k, -37.1, G, 32.6, "z-", 1.4, 3.9, { kind: "iron", rails: [1, -1] }); stairs(k, -38.7, G + 3.9, f[2] - 0.05, "z+", 1.4, 3.9, { kind: "iron", rails: [1, -1] }); landing(k, -39.4, -36.4, G + 3.9, f[2] - 1.6, f[2], { rails: ["x0", "z0"], legs: G });
  landing(k, -39.4, -36, top, 32.55, 33.9, { rails: ["x0", "z1"], legs: G }); for (const [x, z] of [[-42.6, 14], [-42.8, 27]] as const) { k.box("shipPaint", x, G, z, 1.3, 1.25, 2.4, { tint: 0x3a6a5a }); k.box("rubber", x, G + 1.25, z, 1.34, 0.08, 2.44, { tint: 0x707070 }); } k.prop("wooden_crate_02", -38.4, G, 14.4, 0.3); k.prop("wooden_crate_01", -38.6, G, 16, 0.9); for (const z of [12, 22]) rope(k, [-44, 9 + z / 10, z], [-36, 7, z + 2], 0.4); k.drape([-43, 8.7, 22.3], [-41, 8.4, 22.8], [-41, 7, 22.8], [-43, 7.3, 22.3], 0.1, [0xf4ece0]); k.prop("covered_car", -64.6, G, 20, 0.02);
}
