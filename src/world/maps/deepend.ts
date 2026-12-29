import type { Kit, MapPlan } from "../kit";
import { duck } from "../parts/bells";
import { mass, skin, skyline, STYLES, building, type Built, type Style } from "../parts/buildings";
import { around, beam, IRON, on, paint, pole, prism, STONE, unseen, type Face, type Rect, type V2, type V3 } from "../parts/forms";
import { broadleaf } from "../parts/green";
import { furnish, item, pendant, poster, signboard, tubeLight } from "../parts/inside";
import { lowWall } from "../parts/masonry";
import { Plan } from "../parts/plan";
import { pipes, tank } from "../parts/steel";
import { van, car } from "../parts/vehicles";
import { catwalk, landing, planks, rail, ramp, spread, stairs, takeoff, wallLamp } from "../parts/ways";
import { bench, lampPost } from "../parts/yard";
import { lathe, luck, seen, uneven } from "../parts/hand";
import { placed } from "../parts/mesh";
import { clock, coal, column, cubicleRow, depth, gallerySeats, ladder, looseTiles, pallet, pitWindow, scales, skirting, STEEL, towelCounter, trolley } from "./deepend/pool";
import { chest, doorway, gully, louvres, manhole, painted, paintTin, pavement, spears, treeGrate } from "./deepend/outside";
import { bath, billiards, board, boiler, booth, crateCupboard, dado, filter, lost, pump, screen, seascape, washstand } from "./deepend/rooms";
import { bit, rod, row, swap, thinEdge, turnedAway, without, type Gone } from "./deepend/draw";

/*
 * Edwardian swimming baths, drained. The pool runs along x, shallow at the west and deep at the east, so both sides look over the same slope: gentlemen came in from the south (z > 0), ladies from the north.
 * Ways over: round either end of the pool, down the ramps and across the bottom, round the gallery, under the pool through the filter rooms, up the coal lane outside, and three jumps on the painters' cradles.
 * Over all of it is a glass roof with half its panes gone. You can walk the glass, jump the slot along the ridge, or drop through it.
 */
const plan = new Plan("mirror"), HX = 24, HZ = 14, PX = 17, PZ = 6.5, UP = 4.2, TOP = 8.4, RIDGE = 12.4, DEEP = -4.2, END = 35.5, LANE = -30.5, FLAT = 9.6, SLOT = 1.5, LIP = 2.5, CRADLE = -4;
/** The bottom of the pool: a long shallow slope, a steep one, then the diving pit. */
const bed = (x: number) => (x < 1 ? -1 - (0.6 * (x + PX)) / 18 : x < 9 ? -1.6 - (2.6 * (x - 1)) / 8 : DEEP);
/** The glass, from the leads up to the ridge. */
const slope = (z: number) => TOP + ((RIDGE - TOP) * (FLAT - z)) / (FLAT - LIP);
const GREEN = 0x2f6a52, YOLK = 0xd9a440, WHITE = 0xf2f0e8, MAHOGANY = 0xa86a48;
const BATHS: Style = { ...STYLES.tenement, storey: UP, wall: paint("oldBrick", 0xffe8dc), floor: paint("floorTile", 0xf0e4d4), inner: paint("limewash", 0xf4eee0), arch: true, window: { kind: "sash", w: 1.4, h: 2.1, sill: 0.95, every: 3.4 }, door: { kind: "panel", w: 1.6, h: 2.6, tint: GREEN }, roof: { kind: "flat", m: paint("tarRoof") } };
const tone = () => plan.by(GREEN, YOLK);

function half(k: Kit) {
  const w = wing(k); hall(k); gallery(k); cubicles(k); roof(k); under(k); street(k); fights(w);
}

// ---------------------------------------------------------------- front of house
function wing(k: Kit): Built {
  const st: Style = { ...BATHS, door: { ...BATHS.door, tint: tone() } }, z0 = HZ, z1 = 26, open = { w: 2.4 };
  const w = building(k, {
    x0: -HX, x1: HX, z0, z1, floors: 2, style: st, blank: ["z-", "x+"], bare: ["z-"],
    doors: [["z-", 0, 0, open], ["z-", -17.4], ["z-", 19], ["z+", 0, 0, open], ["z+", -20.6], ["z+", 14.6], ["z-", -12, 1], ["z-", 12, 1], ["x-", 20, 1, { shut: true }]],
    windows: [["z+", -4.2, 1], ["z+", 17.6, 1], ["z+", 7.6, 1]], stairs: [{ side: "z+", from: -8.6, toward: "-" }],
    walls: [["z", -7, [16.4]], ["z", 7, [16.4]], ["z", -7.6, [17.6], 1], ["z", 7, [17.6], 1]], dress: [null, null], gaps: [["z+", 4, 2.4]], chimneys: [[-20, 18], [20.4, 22], [9.4, 24]],
  });
  const a = z0 + 0.5, b = z1 - 0.5, high = UP - 0.26, stair: Rect = [-17.2, -7, 23, 26];
  furnish(k, "barracks", [-23.5, -7.2, a, b], 0, high, [stair, [-19, -15.8, a, 17], [-22, -19.2, 23.4, b], [-9, -7, 15, 18]], 1); furnish(k, "workshop", [7.2, 23.5, a, b], 0, high, [[17.6, 20.4, a, 17], [13.2, 16, 23.4, b], [7, 9, 15, 18]], 1);
  furnish(k, "tavern", [-23.5, -7.8, a, b], UP, high, [stair, [-13.4, -10.6, a, 17], [-9.6, -7, 16, 19], [-19.4, -13.8, 17.6, 21.6]], 1); furnish(k, "office", [-7.4, 6.8, a, b], UP, high, [[-7.6, -5.6, 16, 19], [5, 7, 16, 19], [-5.4, -3, 23.6, b]], 1); furnish(k, "home", [7.2, 23.5, a, b], UP, high, [[10.6, 13.4, a, 17], [7, 9, 16, 19], [16.6, 18.6, 23.6, b], [7, 8.8, 23.6, b]], 1);
  // the ticket hall: a booth in the middle that you go round
  const tile = st.door.tint!, dark = paint("wood", MAHOGANY); for (const [p, q] of [[-1.7, 1.7]] as const) swap(k, () => { k.slab(dark.surf, p, q, 0, 1.05, 19.2, 21.2, { tint: dark.tint }); k.slab("marble", p - 0.08, q + 0.08, 1.05, 1.12, 19.1, 21.3, { bevel: 0.02 }); k.slab(dark.surf, p, q, 2.35, 2.6, 19.2, 21.2, { tint: dark.tint, bevel: 0.03 }); for (const x of [p + 0.06, 0, q - 0.06]) for (const z of [19.26, 21.14]) k.box("wood", x, 1.1, z, 0.09, 1.28, 0.09, { tint: MAHOGANY, bevel: 0 }); }, (g) => booth(g, p, q, 19.2, 21.2, tile));
  seen(k, (g) => trimmings(g, tile));
  for (const s of [-1, 1]) { rail(k, [s * 2.6, 0, 19.2], [s * 2.6, 0, 21.2], "iron", 0xb08a4a); item(k, "bench", s * 5.6, 0, 25.55, Math.PI); k.prop("potted_plant_02", s * 6.4, 0, 23, s); }
  pendant(k, -4, UP - 0.24, 17, 0.8, 34, tone()); pendant(k, 4, UP - 0.24, 17, 0.8, 34, tone()); pendant(k, 0, UP - 0.24, 23.4, 0.8, 34, tone());
  // tubs in the slipper baths. The ladies' first one is short, or it would stand in the bed
  for (const x of [-22, -13.6]) swap(k, () => { k.box("limewash", x, 0.12, 19.6, 0.78, 0.5, 1.7, { tint: 0xffffff, bevel: 0.12 }); k.box("rubber", x, 0.6, 19.6, 0.58, 0.03, 1.46, { solid: false, bevel: 0 }); for (const s of [-1, 1]) for (const e of [-0.6, 0.6]) k.box("enamel", x + s * 0.28, 0, 19.6 + e, 0.09, 0.16, 0.09, { solid: false, tint: 0xb08a4a }); k.cyl("zinc", x, 0.55, 18.78, 0.03, 0.03, 0.35, 8, { solid: false }); }, (g) => (x < -20 && plan.side < 0 ? bath(g, x, 0, 19.36, tile, luck([x, 0, 19.6], 4), 1.2) : bath(g, x, 0, 19.62, tile, luck([x, 0, 19.6], 4))));
  // a screen between each tub, tables for the members, trunks nobody claimed
  for (const x of [-19.8, -11.4]) swap(k, () => { k.box("siding", x, 0.15, 19.4, 0.06, 1.85, 2.6, { tint: WHITE, bevel: 0 }); for (const e of [-1.3, 1.3]) k.box("siding", x, 0, 19.4 + e, 0.1, 2.1, 0.1, { tint: tile, bevel: 0 }); }, (g) => screen(g, x, 18.1, 20.7, tile));
  for (const [x, z] of [[-21.6, 21.8], [-11.6, 20.4], [-21.4, 16.9], [15.6, 19.6], [20, 17.4]] as const) { k.prop("wooden_table_02", x, UP, z, x); k.prop("plastic_monobloc_chair_01", x + 0.2, UP, z + 0.8, Math.PI + 0.2); k.prop("plastic_monobloc_chair_01", x - 0.3, UP, z - 0.8, 0.2); }
  for (const [x, z] of [[12, 19.4], [20.6, 21]] as const) swap(k, () => { k.box("oldBrick", x, 0, z, 2.6, 0.3, 1.8, { tint: 0xe8d8cc }); k.cyl("enamel", x - 0.9, 1.05, z, 0.7, 0.7, 1.9, 18, { roll: -Math.PI / 2, tint: tone() }); for (const e of [-0.7, 0.1, 0.8]) k.cyl("zinc", x + e, 1.05, z, 0.72, 0.72, 0.06, 18, { roll: -Math.PI / 2, solid: false, caps: false }); k.cyl("zinc", x + 0.5, 1.6, z, 0.1, 0.1, UP - 1.86, 10, { solid: false }); }, (g) => boiler(g, x, z, tile, UP - 0.26, luck([x, 0, z], 4)));
  // the members' billiard table, and the lamp still hanging over it
  { const x = -16.6, z = 19.6, rugs = tile === GREEN ? 0x8a4438 : 0x3f6a86; swap(k, () => { k.box("wood", x, UP + 0.62, z, 3.3, 0.26, 1.8, { tint: MAHOGANY, bevel: 0.03 }); k.box("cloth", x, UP + 0.885, z, 2.95, 0.012, 1.45, { solid: false, bevel: 0, tint: 0x3f8a5a }); for (const a of [-1.45, 0, 1.45]) for (const b of [-0.7, 0.7]) k.box("wood", x + a, UP, z + b, 0.17, 0.63, 0.17, { tint: MAHOGANY, bevel: 0.02 }); for (const [a, b, c] of [[-0.9, 0.2, 0xd8402f], [0.3, -0.35, 0xf4ece0], [0.75, 0.4, 0xe8b83a]] as const) k.cyl("enamel", x + a, UP + 0.892, z + b, 0.045, 0.03, 0.07, 8, { solid: false, tint: c }); }, (g) => billiards(g, x, UP, z, rugs)); pendant(k, x, UP + high, z, 1.1, 30, 0x3f7a5a); unseen(k, () => k.box("cloth", x, UP + 0.004, z, 5, 0.012, 3.2, { solid: false, bevel: 0, tint: rugs })); }
  // stone porch over the street door
  for (const s of [-1, 1]) { k.box("limewash", s * 1.7, 0, z1 + 0.75, 0.5, 3.1, 0.5, { tint: STONE, bevel: 0.03 }); } landing(k, -2.2, 2.2, 3.45, z1, z1 + 1.15, { kind: "stone" }); k.slab("limewash", -2.1, 2.1, 3.05, 3.25, z1, z1 + 1.05, { tint: STONE, bevel: 0.03 });
  k.slab("limewash", -9.6, 9.6, TOP + 0.6, TOP + 0.72, z1 - 0.4, z1 + 0.12, { tint: STONE, solid: false });
  return w;
}

/** Tiled dados, prices, and what was never collected. */
function trimmings(g: Kit, tile: number) {
  const a = 14.38, b = 25.62, h = 0.84; dado(g, [["x", a, 1, -6.93, -1.45], ["x", a, 1, 1.45, 6.93], ["x", b, -1, -6.93, -1.45], ["x", b, -1, 1.45, 6.93], ["z", -6.93, 1, a, 15.7], ["z", -6.93, 1, 17.1, b], ["z", 6.93, -1, a, 15.7], ["z", 6.93, -1, 17.1, b]], 0, h, tile, 0x7a3c26);
  dado(g, [["x", a, 1, -23.62, -18.45], ["x", a, 1, -16.35, -7.07], ["z", -7.07, -1, a, 15.7], ["z", -7.07, -1, 17.1, 23], ["z", -23.62, 1, a, b], ["x", b, -1, -23.62, -21.65], ["x", b, -1, -19.55, -17.2]], 0, h, 0xd4ece8, tile);
  dado(g, [["x", a, 1, 7.07, 17.95], ["x", a, 1, 20.05, 23.62], ["z", 7.07, 1, a, 15.7], ["z", 7.07, 1, 17.1, b], ["z", 23.62, -1, a, b], ["x", b, -1, 7.07, 13.55], ["x", b, -1, 15.65, 23.62]], 0, h, 0xe0d0a8, 0x3a4a44);
  // upstairs: panelling for the members, green paint for the clerks, blue for whoever lives here
  dado(g, [["x", a, 1, -23.62, -13.05], ["x", a, 1, -10.95, -7.67], ["z", -7.67, -1, a, 16.9], ["z", -7.67, -1, 18.3, b], ["z", -23.62, 1, a, b], ["x", b, -1, -23.62, -17.3]], UP, 0.86, 0x7a4630, 0x5a3020, "paint"); dado(g, [["x", a, 1, -7.53, 6.93], ["z", -7.53, 1, a, 16.9], ["z", -7.53, 1, 18.3, b], ["z", 6.93, -1, a, 16.9], ["z", 6.93, -1, 18.3, b], ["x", b, -1, -7.53, 6.93]], UP, 0.86, 0x5a7a68, 0x3a5648, "paint"); dado(g, [["x", a, 1, 7.07, 10.95], ["x", a, 1, 13.05, 23.62], ["z", 7.07, 1, a, 16.9], ["z", 7.07, 1, 18.3, b], ["z", 23.62, -1, a, b], ["x", b, -1, 7.07, 23.62]], UP, 0.86, 0x6a8a9a, 0xe8e0d0, "paint");
  board(g, [-7.67, UP + 1.75, 21.4], [0, 0, 1], [-1, 0, 0], 1.25, [["D DUCK", "1"], ["P LUNGE", "2"], ["B FLOP", "3"], ["A NCHOR", "0"]], "CHAMPIONS", 0x7a3c26); board(g, [6.93, UP + 1.75, 21.8], [0, 0, 1], [-1, 0, 0], 1.1, [["COLD TAP", "ON"], ["HOT TAP", "NO"], ["DUCK", "IN"]], "TODAY", 0x3a5648); for (const [x, w, y] of [[8.6, 0.5, 1.7], [16.6, 0.8, 1.75], [18, 0.5, 1.68]] as const) seascape(g, x, UP + y, a, w, w * 0.72, luck([x, UP, a], 3));
  board(g, [6.93, 1.72, 20.4], [0, 0, 1], [-1, 0, 0], 1.25, [["PLUNGE", "2"], ["SLIPPER BATH", "5"], ["TOWEL", "1"], ["SOAP", "1"], ["RESCUE", "10"]], "PRICES", tile); lost(g, -5.6, 0.9, 25.6, luck([-5.6, 0, 25.6], 2)); washstand(g, -10.4, a, tile, luck([-10.4, 0, a], 2));
}

// ---------------------------------------------------------------- the pool hall
const DOORS = [{ at: 0, w: 2.4, lo: 0, hi: 2.6 }, { at: -17.4, w: 1.6, lo: 0, hi: 2.6 }, { at: 19, w: 1.6, lo: 0, hi: 2.6 }, { at: -12, w: 1.6, lo: UP, hi: UP + 2.6 }, { at: 12, w: 1.6, lo: UP, hi: UP + 2.6 }];
const WELL: Rect = [2.84, 8.4, 10.3, 11.7];
function hall(k: Kit) {
  const tile = tone(), wall: Face = { k, side: "z-", at: HZ };
  // poolside, with the edge you were told not to run along
  for (const [a, b, c, d] of around([-HX, HX, 0, HZ], [[-PX, PX, 0, PZ], WELL])) {
    k.slab("whiteTile", a, b, -0.35, 0, c, d, { bevel: 0, tint: 0xf4ead8, draw: { min: [a === PX && c < PZ ? 0.018 : 0, 0, c === PZ || c === WELL[3] ? 0.01 : 0], max: [b === -PX && c < PZ ? -0.018 : 0, 0.008, d === WELL[2] ? -0.01 : 0] } });
  }
  k.slab("limewash", -PX - 0.4, PX + 0.4, -0.02, 0.035, PZ - 0.04, PZ + 0.42, { solid: false, tint: WHITE, bevel: 0.015 }); k.slab("whiteTile", -PX - 0.9, PX + 0.9, -0.02, 0.012, PZ + 0.42, PZ + 0.62, { solid: false, bevel: 0, tint: tile });
  // pool wall, tiled, with the arch down in the pit
  k.wall("whiteTile", "x", PZ + 0.17, -PX - 0.34, PX + 0.34, DEEP - 0.4, -0.001, 0.34, [{ at: 13, w: 2.4, h: 2.4, sill: 0.4 }], { tint: 0xd8f0f0 }); k.slab("whiteTile", -PX, PX, -0.32, -0.18, PZ - 0.012, PZ + 0.02, { solid: false, bevel: 0, tint: tile });
  swap(k, () => { for (const x of [-9, -1, 15.8]) for (let y = -0.35; y > Math.max(bed(x), -2.6); y -= 0.32) k.box("zinc", x, y, PZ - 0.1, 0.5, 0.035, 0.05, { solid: false, bevel: 0 }); }, (g) => { for (const x of [-9, -1, 15.8]) ladder(g, x, PZ, Math.max(bed(x), -2.7), -0.03); for (const [x, t] of [[-14, "3 FT"], [-3.6, "5 FT"], [2.4, "7 FT"], [11, "13 FT"]] as const) depth(g, x, -0.58, PZ, t); });
  looseTiles(k, "z-", PZ, [[-15.6, -0.68, 0.4, 4], [-12.3, -0.76, 0.55], [-10.4, -0.8, 0.45], [-5.2, -0.8, 0.5, 6], [-2.3, -0.9, 0.42], [0.5, -0.95, 0.5, 6], [4, -1.25, 0.6, 6], [5.7, -2.2, 0.5], [7.3, -1.1, 0.6, 6], [8.3, -2.6, 0.6, 6], [9.7, -1.5, 0.5], [10.5, -2.7, 0.5, 6], [12.8, -0.8, 0.6], [15, -2.6, 0.45, 6]], 0xd8f0f0);
  // lanes along the bottom
  for (const z of [1.7, 4.7]) for (const [a, b] of [[-14.4, 1], [1, 9], [9, 15.6]] as const) prism(k, paint("whiteTile", 0x2f5f78), "z", z - 0.13, z + 0.13, [[a, bed(a) + 0.012], [b, bed(b) + 0.012], [b, bed(b) - 0.05], [a, bed(a) - 0.05]], false);
  // builders' ramp down into it
  ramp(k, [-7.4, bed(-7.4) + 0.05, 3.3], [-7.4, 0.04, PZ + 0.08], 1.6, { thick: 0.12 }); for (const e of [-0.6, 0.6]) k.box("wood", -7.4 + e, bed(-7.4), 5, 0.12, 0.62, 0.12, { solid: false, tint: 0xa88868 });
  // the wall over the changing rooms: a tiled dado, a band, and paint that's letting go
  const up = (y0: number, y1: number, m: ReturnType<typeof paint>, t: number) => skin(k, m, "x", HZ - t / 2, -HX, HX, y0, y1, t, DOORS); up(0, 2.9, paint("whiteTile", tile), 0.04); up(2.9, 3.1, paint("whiteTile", 0x24302c), 0.05); up(3.1, UP - 0.3, paint("whiteTile", 0xf4eedc), 0.04); up(UP, UP + 1.3, paint("whiteTile", tile), 0.04); up(UP + 1.3, UP + 1.42, paint("whiteTile", 0x24302c), 0.05); up(UP + 1.42, TOP - 0.25, paint("flakedPlaster", 0xfff6e4), 0.04);
  seen(k, (g) => { skirting(g, -HX + 0.02, HX - 0.04, HZ - 0.04, 0, DOORS.filter((d) => !d.lo), tile); });
  for (let x = -21; x <= 21; x += 6) if (Math.abs(Math.abs(x) - 12) > 1.4) on(wall, "limewash", x, UP, 0.08, 0.5, TOP - UP - 0.25, 0.16, { tint: STONE, bevel: 0.03 });
  // iron stair to the gallery
  const [hx] = stairs(k, -8, 0, 8.72, "x-", 1.3, UP, { kind: "iron", rails: [1, -1], tint: tile }); landing(k, hx - 1.44, hx, UP, 8.07, FLAT + 0.02, { legs: 0, tint: tile, rails: ["x0", "z0"] });
  // the well down to the filter room
  const [x0, x1, z0, z1] = WELL; rail(k, [x0 + 0.3, 0, z0 - 0.05], [x1 + 0.05, 0, z0 - 0.05], "bars", tile); rail(k, [x0 + 0.3, 0, z1 + 0.05], [x1 + 0.05, 0, z1 + 0.05], "bars", tile); rail(k, [x1 + 0.05, 0, z0], [x1 + 0.05, 0, z1], "bars", tile);
  // new tiles on their pallets, taller than you, for the refit nobody paid for
  for (const [x, z, a, high] of [[-1.6, 2.7, 0.12, 1.75], [-11.2, 2.9, -0.2, 1.3]] as const) { const y = bed(x) - 0.03; swap(k, () => { k.box("wood", x, y, z, 1.5, 0.16, 1.2, { yaw: a, tint: 0xb89878, bevel: 0 }); for (let q = 0.16, i = 0; q < high - 0.1; q += 0.4, i++) k.box("whiteTile", x + (i % 2) * 0.03, y + q, z, 1.4, 0.385, 1.1, { yaw: a, tint: i % 2 ? tile : 0xf4ead8, bevel: 0.015 }); }, (g) => placed(g, [x, y, z], a, () => pallet(g, high, tile, luck([x, y, z], 9)))); }
  // things left at the side
  k.prop("painted_wooden_bench", -11, 0, 7.6, Math.PI); k.prop("painted_wooden_bench", 8.6, 0, 9.2, 0); k.prop("lifebuoy", 9.6, 1.35, FLAT - 0.08, 0); for (const [x, z, y] of [[13.4, 11.6, 0.2], [14.1, 11.5, 0.5]] as const) k.prop("wooden_crate_02", x, 0, z, y); k.prop("WetFloorSign_01", -1.9, 0, 8.4, 0.6); k.prop("watering_can_metal_01", 2.2, 0, 12.8, 2);
  // lockers behind the stair, and the machine that spoke your weight
  for (const x of [3.6, 5.3]) item(k, "lockers", x, 0, 13.92, Math.PI); swap(k, () => { k.box("enamel", 7.6, 0, 13.6, 0.6, 1.5, 0.5, { tint: 0xa8443a, bevel: 0.04 }); k.cyl("limewash", 7.6, 1.42, 13.34, 0.24, 0.24, 0.08, 18, { pitch: -Math.PI / 2, solid: false, tint: WHITE }); k.box("tread", 7.6, 0, 13.1, 0.55, 0.1, 0.5, { bevel: 0.01 }); }, (g) => scales(g, 7.6, 13.5, plan.side > 0 ? 0xa8443a : 0x2f6a72));
  // a trolley of towels, and mats stacked for a gala that never came
  swap(k, () => k.box("wood", -19.6, 0.02, 8.2, 1.9, 0.3, 1.1, { tint: 0xc89868 }), (g) => trolley(g, -20.55, -18.65, 7.65, 8.75)); for (let i = 0; i < 9; i++) k.box("cloth", -19.6 + (i % 2) * 0.05, 0.32 + i * 0.16, 8.2, 1.7, 0.15, 1, { tint: i % 2 ? WHITE : tile, bevel: 0.05 });
  swap(k, () => { k.box("wood", 19, 0, 7.4, 2.4, 0.95, 0.7, { tint: MAHOGANY }); k.slab("marble", 17.7, 20.3, 0.95, 1.02, 7, 7.8, { bevel: 0.02 }); }, (g) => towelCounter(g, 17.8, 20.2, 7.05, 7.75, 0.95, luck([19, 0, 7.4], 8)));
  for (const x of [-14, -5, 10.4, 16]) pendant(k, x, UP - 0.25, 11.6, 0.5, 26, tile);
}

/** A front you can crouch behind: iron panels under a wooden rail, with ways out through it. */
function front(k: Kit, axis: "x" | "z", at: number, a: number, b: number, out: 1 | -1, gaps: { at: number; w: number }[], tint: number) {
  let from = a; for (const g of [...gaps, { at: b + 1, w: 2 }].sort((p, q) => p.at - q.at)) {
    const end = Math.min(b, g.at - g.w / 2), put = (m: "enamel" | "wood", p: number, q: number, y0: number, y1: number, t: number, o: number, t0: number, solid = false) => (axis === "x" ? k.slab(m, p, q, y0, y1, at + o - t / 2, at + o + t / 2, { tint: t0, solid, bevel: 0 }) : k.slab(m, at + o - t / 2, at + o + t / 2, y0, y1, p, q, { tint: t0, solid, bevel: 0 }));
    if (end - from > 0.1) { put("enamel", from, end, UP - 0.05, UP + 0.95, 0.07, 0, WHITE, true); put("wood", from, end, UP + 0.95, UP + 1.02, 0.17, 0, MAHOGANY, true); put("enamel", from, end, UP + 0.04, UP + 0.12, 0.03, out * 0.05, tint); put("wood", from, end, UP, UP + 0.16, 0.04, out * -0.05, MAHOGANY); put("enamel", from, end, UP + 0.8, UP + 0.86, 0.03, out * 0.05, tint);
      for (const u of spread(from + 0.06, end - 0.06, 1.5)) { put("enamel", u - 0.05, u + 0.05, UP, UP + 0.95, 0.05, out * 0.06, tint); put("enamel", u - 0.05, u + 0.05, UP, UP + 0.95, 0.05, out * -0.05, tint); } const n = Math.max(1, Math.round((end - from) / 1.5)); for (let i = 0; i < n; i++) { const u = from + ((end - from) * (i + 0.5)) / n; put("enamel", u - 0.3, u + 0.3, UP + 0.24, UP + 0.68, 0.02, out * 0.045, tint); } }
    from = g.at + g.w / 2;
  }
}
/** A cable with a weight on it hangs straight, so one bar draws it. */
const taut = (k: Kit, a: V3, b: V3, r: number) => swap(k, () => k.cable(a, b, 0, r), (g) => rod(g, "rubber", a, b, r, 0xffffff, 5));
function gallery(k: Kit) {
  const tile = tone(), board = paint("woodLight", 0xd8b890);
  const deck = (a: number, b: number, c: number, d: number) => { k.slab(board.surf, a, b, UP - 0.08, UP, c, d, { bevel: 0, tint: board.tint }); k.slab("limewash", a, b, UP - 0.26, UP - 0.08, c, d, { bevel: 0, tint: 0xf4f0e4 }); };
  deck(-HX, HX, FLAT, HZ); deck(-HX, -20.4, 0, FLAT); deck(20.4, HX, 0, FLAT);
  front(k, "x", FLAT + 0.04, -20.4, 20.4, -1, [{ at: -14.7, w: 1.36 }, { at: CRADLE, w: 2.6 }], tile); front(k, "z", -20.44, 0.95, FLAT, 1, [], tile); front(k, "z", 20.44, 2.6, FLAT, -1, [], tile);
  // iron columns that carry it, and the roof above it
  const posts = [-20.2, -12, -7.5, 0.6, 9.6, 14.6, 20.2]; swap(k, () => { for (const x of posts) { k.cyl("enamel", x, 0, FLAT + 0.14, 0.13, 0.11, TOP - 0.2, 12, { tint: tile }); for (const y of [0, UP - 0.5, UP + 0.02, TOP - 0.5]) k.cyl("enamel", x, y, FLAT + 0.14, y ? 0.12 : 0.24, y % UP > 1 ? 0.24 : 0.14, 0.24, 12, { solid: false, tint: WHITE }); for (const e of [-1, 1]) { beam(k, paint("enamel", tile), [x, UP - 1, FLAT + 0.14], [x + e * 0.8, UP - 0.28, FLAT + 0.14], 0.05, 0.08); beam(k, paint("enamel", tile), [x, TOP - 1.2, FLAT + 0.14], [x + e * 1, TOP - 0.3, FLAT + 0.14], 0.05, 0.08); } } }, (g) => row(g, "paint", posts, (x) => column(g, x, FLAT + 0.14, UP, TOP, tile)));
  // two steps of benches along the back
  for (const [a, b] of [[-23.4, -13.6], [-10.4, 10.4], [13.6, 23.4]] as const) swap(k, () => { k.slab("wood", a, b, UP, UP + 0.4, 12.7, 13.9, { tint: 0xc09070, bevel: 0.02 }); k.slab("wood", a, b, UP + 0.4, UP + 0.8, 13.3, 13.9, { tint: 0xc09070, bevel: 0.02 }); for (const x of spread(a + 0.1, b - 0.1, 2.2)) k.slab("wood", x - 0.04, x + 0.04, UP, UP + 0.41, 12.68, 12.7, { solid: false, bevel: 0, tint: 0x7a4a34 }); }, (g) => gallerySeats(g, a, b, UP, Math.round((a + 24) / 1.6) + 1));
  for (const z of [3.4, 7]) k.prop("painted_wooden_bench", z < 5 ? 23.5 : -23.5, UP, z, z < 5 ? -Math.PI / 2 : Math.PI / 2);
  // the painters' cradles, hung from the roof and left there
  const y = UP - 0.2; planks(k, CRADLE - 1.5, CRADLE + 1.5, y, 3.85, 7.4, "x"); takeoff(k, [CRADLE - 1.2, FLAT - 0.02], [CRADLE + 1.2, FLAT - 0.02], UP); takeoff(k, [CRADLE - 1.3, 7.3], [CRADLE + 1.3, 7.3], y); takeoff(k, [CRADLE - 1.3, 3.95], [CRADLE + 1.3, 3.95], y);
  for (const e of [-1, 1]) for (const z of [4.1, 7.2]) taut(k, [CRADLE + e * 1.42, y - 0.1, z], [CRADLE + e * 1.42, slope(z) - 0.2, z], 0.016); for (const e of [-1, 1]) rail(k, [CRADLE + e * 1.44, y, 3.95], [CRADLE + e * 1.44, y, 7.3], "rope");
  for (const [x, c] of [[-1.1, 0xf4ece0], [-0.8, tile]] as const) swap(k, () => k.cyl("enamel", CRADLE + x, y, 6.9, 0.13, 0.14, 0.28, 12, { solid: false, tint: c }), (g) => paintTin(g, [CRADLE + x, y, 6.9], c, x < -1));
}

/** Two rows of changing cubicles. Some doors stand open, and those are the ones to watch. */
function cubicles(k: Kit) {
  const tile = tone(), W = 1.25, z0 = 12.55, z1 = 13.96, H = 2.05;
  for (const [a, b] of [[-16, -2.2], [9.2, 17.4], [-23.6, -19]] as const) swap(k, () => {
    const n = Math.floor((b - a) / W), w = (b - a) / n; for (let i = 0; i <= n; i++) { const x = a + w * i; k.slab("siding", x - 0.03, x + 0.03, 0.12, H, z0, z1, { bevel: 0, tint: WHITE }); k.slab("siding", x - 0.05, x + 0.05, 0, H + 0.12, z0 - 0.06, z0 + 0.04, { bevel: 0, tint: tile }); }
    k.slab("siding", a - 0.05, b + 0.05, H, H + 0.14, z0 - 0.08, z0 + 0.05, { bevel: 0.015, tint: tile });
    for (let i = 0; i < n; i++) {
      const x = a + w * (i + 0.5), open = i % 3 === 1; k.slab("siding", x - w / 2 + 0.04, x + w / 2 - 0.04, 0.42, 0.48, 13.5, z1, { solid: false, bevel: 0, tint: 0xc09070 }); k.box("zinc", x, 1.6, 13.92, 0.3, 0.04, 0.08, { solid: false, bevel: 0 });
      if (open) { k.slab("siding", x - w / 2 + 0.04, x - w / 2 + 0.09, 0.25, H - 0.1, z0 - w + 0.12, z0 - 0.02, { bevel: 0, tint: tile }); if (i % 2) k.box("cloth", x + 0.2, 0.9, 13.88, 0.4, 0.7, 0.06, { solid: false, tint: WHITE, bevel: 0.02 }); continue; }
      k.slab("siding", x - w / 2 + 0.05, x + w / 2 - 0.05, 0.25, H - 0.1, z0 - 0.02, z0 + 0.03, { bevel: 0, tint: tile }); k.box("siding", x, 0.45, z0 - 0.03, w - 0.42, 0.55, 0.02, { solid: false, bevel: 0, tint: WHITE }); k.box("siding", x, 1.2, z0 - 0.03, w - 0.42, 0.5, 0.02, { solid: false, bevel: 0, tint: WHITE });
    }
  }, (g) => cubicleRow(g, a, b, Math.floor((b - a) / W), z0, z1, H, tile, (i) => i % 3 === 1, a < -20 ? 1 : a < 0 ? 4 : 15));
}

// ---------------------------------------------------------------- the glass roof
/** Panes that are gone, bay by bay from the west: lower, then upper. */
const GONE = ["x.x..xx..x.x..x.", ".xx.x.xx.x.xx.x."];
function roof(k: Kit) {
  const iron = paint("enamel", 0xe4e8e0), n = 16, w = (HX * 2) / n, mid = (FLAT + LIP) / 2, S = (z: number, up: number): V2 => [z, slope(z) + up];
  // leads over the gallery, level with the roof of the wing
  k.slab("zinc", -HX, HX, TOP - 0.1, TOP, FLAT - 0.1, HZ + 0.36, { bevel: 0, tint: 0xd4dce0, draw: { max: [0, 0.016, 0] } }); k.slab("limewash", -HX, HX, TOP - 0.26, TOP - 0.1, FLAT - 0.1, HZ, { bevel: 0, tint: 0xf4f0e4 }); for (let x = -22; x < 24; x += 2) k.box("zinc", x, TOP - 0.01, 11.9, 0.05, 0.045, 4.4, { solid: false, bevel: 0, tint: 0xa8b0b8 });
  for (let i = 0; i <= n; i++) { const x = -HX + w * i, r = i % 2 ? 0.07 : 0.14; prism(k, iron, "x", Math.max(-HX, x - r), Math.min(HX, x + r), [S(FLAT, 0.02), S(LIP, 0.02), S(LIP, i % 2 ? -0.16 : -0.34), S(FLAT, i % 2 ? -0.16 : -0.34)]); }
  for (const z of [FLAT - 0.06, mid, LIP + 0.06]) prism(k, iron, "x", -HX, HX, [S(z + 0.07, 0.025), S(z - 0.07, 0.025), S(z - 0.07, -0.18), S(z + 0.07, -0.18)]);
  GONE.forEach((row, r) => [...row].forEach((c, i) => {
    const x0 = -HX + w * i + 0.08, x1 = x0 + w - 0.16, [za, zb] = r ? [mid - 0.07, LIP + 0.13] : [FLAT - 0.13, mid + 0.07];
    for (const e of [1, 2]) prism(k, iron, "x", x0 + (w * e) / 3 - 0.02 - 0.05, x0 + (w * e) / 3 + 0.02 - 0.05, [S(za, 0.01), S(zb, 0.01), S(zb, -0.07), S(za, -0.07)], false);
    if (c === "x") { for (let j = 0; j < 3; j++) { if (k.rand() < 0.45) continue; const u = x0 + 0.1 + (w * j) / 3, long = k.rand(0.2, 1.5), wide = k.rand(0.2, 0.8), g = j % 2 ? za : zb, q = g + (j % 2 ? -long : long), tri: V3[] = [[u, slope(g) - 0.02, g], [u + wide, slope(g) - 0.02, g], [u + wide * k.rand(-0.1, 1), slope(q) - 0.02, q]]; k.poly("glass", q > g ? tri.reverse() : tri, [0, 1, 0], [[0, 0], [1, 0], [0, 1]], 0xb8d8d8, false, false); } return; }
    prism(k, paint("glass", 0xb8d8d8), "x", x0, x1, [S(za, 0), S(zb, 0), S(zb, -0.03), S(za, -0.03)]); prism(k, paint("lampCool", 0x343c40), "x", x0, x1, [S(za, -0.035), S(zb, -0.035), S(zb, -0.045), S(za, -0.045)], false);
  }));
  // ribs and ties you can see from the water
  for (let x = -18; x <= 18; x += 6) { pole(k, paint("enamel", 0xb8c0b8), [x, TOP - 0.34, 0], [x, TOP - 0.34, FLAT], 0.045); pole(k, paint("enamel", 0xb8c0b8), [x, TOP - 0.34, 5], [x, slope(5) - 0.3, 5], 0.03); }
  // the walk along the ridge, either side of the slot where the vents were
  k.slab("zinc", -HX, HX, RIDGE - 0.14, RIDGE, SLOT, LIP + 0.06, { bevel: 0.02, tint: 0xd4dce0 }); for (const x of [-13.5, 16.5]) takeoff(k, [x - 1, SLOT + 0.08], [x + 1, SLOT + 0.08], RIDGE);
  // things to hide behind up here
  for (const x of [-19, -3.4, 11.6]) swap(k, () => { k.box("zinc", x, TOP, 11.6, 1.5, 0.95, 1.1, { tint: 0xb8c4c4, bevel: 0.03 }); k.box("zinc", x, TOP + 1.05, 11.6, 1.8, 0.1, 1.4, { tint: 0xc8d0d0, bevel: 0.02 }); for (const e of [-0.6, 0.6]) k.box("rubber", x + e, TOP + 0.93, 11.6, 0.1, 0.14, 0.9, { solid: false, bevel: 0 }); }, (g) => louvres(g, x, TOP, 11.6, [1.5, 0.95, 1.1], 0x9aa8a6));
  const paintwork = tone(); for (const x of [-9.5, 14]) swap(k, () => { k.box("enamel", x, RIDGE, LIP - 0.42, 1.5, 0.95, 0.6, { tint: paintwork, bevel: 0.03 }); for (const y of [0.2, 0.45, 0.7]) k.box("rubber", x, RIDGE + y, LIP - 0.11, 1.2, 0.06, 0.03, { solid: false, bevel: 0 }); }, (g) => chest(g, x, RIDGE, LIP - 0.42, [1.5, 0.95, 0.6], 1, paintwork, x < 0 ? "PANES" : "PUTTY"));
  // lead over the seam where the leads meet the roof of the front, and stone on the end of the wall
  seen(k, (g) => { bit(g, "paint", [-HX - 0.35, HX, TOP - 0.02, TOP + 0.025, HZ - 0.12, HZ + 0.5], 0xa8b0b4, "y"); bit(g, "limewash", [-HX - 0.4, -HX + 0.06, TOP - 0.02, TOP + 0.06, FLAT, HZ - 0.12], STONE, "yZ"); });
}

// ---------------------------------------------------------------- the filter rooms
function under(k: Kit) {
  const y = DEEP, tint = tone(), brick = paint("whiteTile", 0xe8e0cc), X0 = 8.4, X1 = 21.6, Z0 = PZ + 0.34, [wx0, wx1, wz0, wz1] = WELL;
  k.slab("concrete", 2, X1 + 0.3, y - 0.4, y, Z0 - 0.4, HZ + 0.3, { bevel: 0, tint: 0xd0ccc0, draw: { max: [0, 0.018, 0] } });
  k.slab(brick.surf, X0 - 0.3, X1 + 0.3, y - 0.4, -0.35, HZ, HZ + 0.3, { bevel: 0, tint: brick.tint }); k.slab(brick.surf, X1, X1 + 0.3, y - 0.4, -0.35, Z0, HZ, { bevel: 0, tint: brick.tint }); k.wall(brick.surf, "z", X0 - 0.15, Z0, HZ, y - 0.4, -0.35, 0.3, [{ at: 11, w: 1.4, h: 4.05, sill: 0.4 }], { tint: brick.tint }); k.wall(brick.surf, "x", Z0 + 0.15, PX + 0.34, X1, y - 0.4, -0.35, 0.3, [{ at: 18.9, w: 2.2, h: 2.5, sill: 0.4 }], { tint: brick.tint });
  // the stair down, between its own two walls
  for (const z of [wz0, wz1]) k.slab(brick.surf, wx0 - 0.3, wx1 - 0.3, y - 0.4, -0.001, z - (z === wz0 ? 0.3 : 0), z + (z === wz0 ? 0 : 0.3), { bevel: 0, tint: brick.tint }); k.slab(brick.surf, wx0 - 0.3, wx0, y, -0.001, wz0, wz1, { bevel: 0, tint: brick.tint }); stairs(k, 8.8, y, 11, "x-", 1.36, -y, { m: paint("concrete", 0xdcd4c8) });
  // passage behind the deep end, with the window the instructor watched from
  k.slab("concrete", PX, 20.6, y - 0.4, y, 0, Z0, { bevel: 0, tint: 0xd0ccc0 }); k.slab(brick.surf, 20.2, 20.5, y - 0.4, -0.35, 0, Z0, { bevel: 0, tint: brick.tint });
  // filters, pumps, and pipes in the colours nobody remembers the meaning of
  for (const x of [11, 16.4]) swap(k, () => { k.cyl("enamel", x, y, 12.5, 0.95, 0.95, 2.5, 18, { tint }); k.cyl("enamel", x, y + 2.5, 12.5, 0.95, 0.3, 0.3, 18, { solid: false, tint }); for (const h of [0.3, 1.25, 2.2]) k.cyl("zinc", x, y + h, 12.5, 0.98, 0.98, 0.07, 18, { solid: false, caps: false }); k.cyl("zinc", x, y + 1.3, 11.52, 0.2, 0.2, 0.06, 14, { pitch: Math.PI / 2, solid: false }); }, (g) => filter(g, x, y, 12.5, tint, x < 12 ? "1" : "2", luck([x, y, 12.5], 4)));
  item(k, "boiler", 20.8, y, 13.9, Math.PI); item(k, "machine", 21.55, y, 9.6, -Math.PI / 2); swap(k, () => k.box("oldBrick", 13.9, y, 9.6, 1.6, 1, 0.9, { tint: 0xe8d8cc }), (g) => pump(g, 13.9, y, 9.6, tint)); k.prop("tool_cart", 9.4, y, 8, 1.4);
  pipes(k, [[8.8, -0.75, 7.4], [21.2, -0.75, 7.4]], 0.11, { n: 3, tints: [GREEN, 0xb0442f, YOLK] }); pipes(k, [[11, y + 2.7, 12.5], [11, -0.9, 12.5], [16.4, -0.9, 12.5], [16.4, y + 2.7, 12.5]], 0.1, { tints: [0xb0442f] });
  for (const [x, z] of [[11.2, 9.4], [18.4, 9.6]] as const) pendant(k, x, -0.36, z, 0.5, 34, IRON); tubeLight(k, 18.9, -0.36, 3, 2, "z", 0xffe4b8, 20); k.lamp([5.6, -1, 11], 0xffd8a0, 14, 7);
  for (const x of [9.2, 16.8]) swap(k, () => k.slab("wood", x - 0.4, x + 0.4, y, y + 0.9, 7.1, 7.7, { tint: MAHOGANY }), (g) => crateCupboard(g, x, y, 7.13, 7.68, x < 12 ? "CHLORINE" : "SPARES"));
}

// ---------------------------------------------------------------- the street
/** The houses past the lane stand 3.6 m behind its wall, so you only see them from upstairs and the roofs. A metre apart, they hide each other's sides. */
const edges = thinEdge(0), overTheWall: Gone = (x, y, z, nx, ny, nz, b, i) => edges(x, y, z, nx, ny, nz, b, i) || (x < LANE - 5.6 && z > 0 && z < 16.2 && y < 6 && Math.abs(nz) < 0.96 && (z < 1.2 || z > 14.8));
/** The same from the first floor up on the terrace over the road, which nobody gets nearer to than 5 m. */
const frontage = thinEdge(2), upstairs: Gone = (x, y, z, nx, ny, nz, b, i) => y > 4.1 && frontage(x, y, z, nx, ny, nz, b, i);
const street = (k: Kit) => without(k, () => outdoors(k), turnedAway);
function outdoors(k: Kit) {
  const z0 = 26; swap(k, () => { k.slab("slab", LANE, HX + 0.4, -0.5, -0.0, z0, 29.4, { bevel: 0, tint: 0xe4dcd0 }); k.slab("blocks", LANE, HX + 0.4, -0.5, 0.015, 29.4, 29.65, { bevel: 0, tint: 0xd8d0c4 }); }, (g) => { pavement(g, LANE, HX + 0.4, z0, 29.4, 29.65); for (const x of [-16.5, 2, 14]) gully(g, x, -0.12, 29.85); manhole(g, -4.6, -0.12, 31.4); }); k.slab("cobble", LANE, HX + 0.4, -0.5, -0.12, 29.65, END + 0.4, { bevel: 0, tint: 0xe8dcd0 }); k.slab("cobble", LANE, -HX, -0.5, 0, 0, z0, { bevel: 0, tint: 0xe0d8d0 });
  // the terrace over the road, behind its railings
  for (const [a, b, style, floors] of [[-32, -19, "tenement", 2], [-18.6, -5, "townhouse", 3], [-4.4, 11, "tenement", 3], [11.4, 26, "townhouse", 2]] as const) without(k, () => mass(k, { x0: a, x1: b, z0: END + 2.4, z1: END + 11, floors, style, faces: ["z-"], ridge: "x", chimneys: [[a + 2, END + 7]] }), upstairs);
  k.slab("oldBrick", LANE, HX + 0.4, -0.4, 0.7, END, END + 0.35, { bevel: 0, tint: 0xe8d8cc }); k.slab("limewash", LANE, HX + 0.4, 0.7, 0.8, END - 0.06, END + 0.41, { tint: STONE }); swap(k, () => { for (let x = LANE + 0.4; x < HX; x += 0.42) k.box("enamel", x, 0.8, END + 0.17, 0.035, 1.05, 0.035, { solid: false, bevel: 0, tint: IRON }); k.slab("enamel", LANE, HX, 1.75, 1.8, END + 0.14, END + 0.2, { solid: false, bevel: 0, tint: IRON }); }, (g) => spears(g, LANE + 0.4, HX, 0.42, 0.8, 1.05, END + 0.17, IRON)); k.slab("slab", LANE, HX + 0.4, -0.5, -0.1, END + 0.3, END + 2.5, { bevel: 0, solid: false });
  if (plan.side > 0) { van(k, [11.6, -0.12, 32], Math.PI / 2 + 0.03, { tint: 0x3f6a78 }); car(k, [-12.4, -0.12, 33.6], Math.PI / 2, { kind: "saloon", tint: 0xe8e0d0 }); } else { car(k, [11.8, -0.12, 32.2], Math.PI / 2 + 0.05, { kind: "estate", tint: 0x8a3a30 }); van(k, [-12.2, -0.12, 33.4], Math.PI / 2, { tint: 0xe0d4bc }); }
  for (const x of [-21, 4.6, 21]) lampPost(k, [x, 0, 28.9], 0, { kind: "old" }); for (const x of [-9.4, 17]) { broadleaf(k, [x, 0, 28.4], { h: 7.4, wide: 0.8 }); swap(k, () => k.box("blocks", x, -0.02, 28.4, 1.3, 0.08, 1.3, { solid: false, tint: 0xc8c0b4 }), (g) => treeGrate(g, x, 28.4)); } bench(k, [-5.4, 0, 27.2], 0); bench(k, [8.6, 0, 27.2], 0);
  // coal lane: what the boilers ate, and what the kitchens threw out
  lowWall(k, [LANE + 0.2, 20], [-27.6, 20], 0, 0.95, paint("oldBrick", 0xe0d4c8)); lowWall(k, [-26.6, 9], [-HX - 0.4, 9], 0, 0.95, paint("oldBrick", 0xe0d4c8)); k.prop("Barrel_01", -29.6, 0, 6.6, 0); k.prop("Barrel_01", -29.7, 0, 7.4, 2); item(k, "crates", -24.45, 0, 14.6, -Math.PI / 2); const heaps = [[-29.4, 13.8, 1.2], [-29.8, 12.8, 0.9], [-29, 14.7, 0.8]] as const; swap(k, () => { for (const [x, z, s] of heaps) k.cyl("rubble", x, -0.1, z, s, 0.1, s * 0.8, 9, { tint: 0x3a3a40 }); }, (g) => coal(g, heaps, 0, luck([-29.4, 0, 13.8], 6))); k.prop("metal_trash_can", -24.9, 0, 17.4, 1); k.prop("trashbag", -25, 0, 18.1, 2);
  seen(k, (g) => { doorway(g, -HX - 0.35, -HX + 0.04, 10.8, 1.8, 2.6); painted(g, ["NO BATHING", "IN THE", "COAL"], [LANE + 0.006, 3.3, 9.75], [0, 0, -1], 0.5, 0xd8b8a0, luck([LANE, 0, 9.75])); });
  const f: Face = { k, side: "x-", at: -HX - 0.35 }; wallLamp(f, 12, 3); wallLamp({ k, side: "z+", at: 26 }, -2.9, 2.6); wallLamp({ k, side: "z+", at: 26 }, 2.9, 2.6);
  k.slab("oldBrick", LANE - 0.35, LANE, -0.5, 4.2, 0, END + 0.4, { bevel: 0, tint: 0xe8d8cc }); k.slab("limewash", LANE - 0.42, LANE + 0.07, 4.2, 4.32, 0, END + 0.4, { tint: STONE }); for (let z = 3; z < END; z += 4.5) k.box("oldBrick", LANE + 0.02, 0, z, 0.24, 4.2, 0.5, { solid: false, bevel: 0.02, tint: 0xd8c8bc });
  for (const [a, b, style] of [[1, 15, "townhouse"], [16, 30, "tenement"]] as const) without(k, () => mass(k, { x0: LANE - 13, x1: LANE - 3.6, z0: a, z1: b, floors: 2, style, faces: ["x+", "z+", "z-"], ridge: "z", chimneys: [[LANE - 8, a + 2]] }), overTheWall);
  mass(k, { x0: HX + 0.4, x1: HX + 12, z0: 10.4, z1: 27, floors: 3, style: "tenement", faces: ["z+", "x-"], blank: ["x-"] }); k.slab("oldBrick", HX, HX + 0.4, -0.5, 5, 26, END + 0.4, { bevel: 0, tint: 0xe8d8cc }); k.slab("limewash", HX - 0.06, HX + 0.46, 5, 5.12, 27, END + 0.4, { tint: STONE });
}

// ---------------------------------------------------------------- the ends of the hall, and what stands between
function ends(k: Kit) {
  const gable: V2[] = [[-FLAT, TOP], [FLAT, TOP], [LIP, RIDGE], [-LIP, RIDGE]], out = paint("oldBrick", 0xffe8dc), W = 0.35, arches = [-7.4, 0, 7.4];
  // west: doors to the lane, and three tall windows with nothing in them
  const west = [...[-10.8, 10.8].map((at) => ({ at, w: 1.8, lo: 0, hi: 2.6 })), ...arches.map((at) => ({ at, w: 3.4, lo: UP + 1, hi: TOP - 0.5 }))];
  skin(k, out, "z", -HX - W / 2, -HZ, HZ, -0.5, TOP, W, west); skin(k, paint("whiteTile", 0xf4eedc), "z", -HX + 0.02, -HZ, HZ, 0, TOP - 0.2, 0.04, west); prism(k, out, "x", -HX - W, -HX, gable); prism(k, paint("limewash", STONE), "x", -HX - W - 0.05, -HX + 0.1, [[FLAT + 4.6, TOP], [FLAT, TOP + 0.02], [LIP, RIDGE + 0.02], [LIP, RIDGE + 0.2], [FLAT, TOP + 0.2], [FLAT + 4.6, TOP + 0.2]].slice(1, 5) as V2[], false); prism(k, paint("limewash", STONE), "x", -HX - W - 0.05, -HX + 0.1, [[-FLAT, TOP + 0.02], [-LIP, RIDGE + 0.02], [-LIP, RIDGE + 0.2], [-FLAT, TOP + 0.2]], false);
  const lane: Face = { k, side: "x-", at: -HX - W }, inW: Face = { k, side: "x+", at: -HX }; for (const at of arches) { for (const f of [lane, inW]) { on(f, "limewash", at, UP + 0.86, 0.06, 3.9, 0.14, 0.2, { tint: STONE, bevel: 0.02 }); on(f, "limewash", at, TOP - 0.5, 0.03, 3.9, 0.22, 0.1, { tint: STONE }); for (const e of [-1, 1]) on(f, "limewash", at + e * 1.82, UP + 1, 0.03, 0.24, 2.7, 0.1, { tint: STONE }); } for (const e of [-1, 1]) k.box("enamel", -HX - 0.17, UP + 1, at + e * 0.6, 0.06, 2.7, 0.06, { solid: false, bevel: 0, tint: WHITE }); k.box("enamel", -HX - 0.17, UP + 2.7, at, 0.06, 0.06, 3.4, { solid: false, bevel: 0, tint: WHITE }); }
  // east: the same windows with their glass still in, and daylight behind it
  k.slab(out.surf, HX, HX + W, -0.5, TOP, -HZ, HZ, { bevel: 0, tint: out.tint }); prism(k, out, "x", HX, HX + W, gable); const east: Face = { k, side: "x-", at: HX }; k.slab("whiteTile", HX - 0.04, HX, 0, UP - 0.26, -HZ, HZ, { solid: false, bevel: 0, tint: 0xf4eedc }); k.slab("whiteTile", HX - 0.04, HX, UP, UP + 1.3, -HZ, HZ, { solid: false, bevel: 0, tint: 0xa8d0cc }); k.slab("flakedPlaster", HX - 0.04, HX, UP + 1.3, TOP - 0.26, -HZ, HZ, { solid: false, bevel: 0, tint: 0xfff6e4 });
  for (const at of arches) { on(east, "lampCool", at, UP + 1.4, 0.05, 3.2, 2.4, 0.03, { tint: 0x444c50 }); for (const e of [-1, 1]) { on(east, "limewash", at + e * 1.72, UP + 1.3, 0.08, 0.24, 2.6, 0.1, { tint: STONE }); on(east, "enamel", at + e * 0.55, UP + 1.4, 0.08, 0.06, 2.4, 0.04, { tint: WHITE }); } on(east, "limewash", at, UP + 1.22, 0.12, 3.9, 0.14, 0.2, { tint: STONE, bevel: 0.02 }); on(east, "enamel", at, UP + 2.9, 0.08, 3.2, 0.06, 0.04, { tint: WHITE }); }
  // the clock over the deep end stopped at closing time
  swap(k, () => { k.cyl("enamel", HX - 0.02, 10.1, 0, 1, 1, 0.1, 28, { roll: Math.PI / 2, solid: false, tint: 0x24302c }); k.cyl("limewash", HX - 0.1, 10.1, 0, 0.88, 0.88, 0.05, 28, { roll: Math.PI / 2, solid: false, tint: WHITE }); beam(k, paint("rubber"), [HX - 0.18, 10.1, 0], [HX - 0.18, 10.75, -0.1], 0.05, 0.05); beam(k, paint("rubber"), [HX - 0.18, 10.1, 0], [HX - 0.18, 9.8, 0.4], 0.07, 0.05); }, (g) => clock(g, HX - 0.01, 10.1, 0, 1));

  // the bottom of the pool
  const floor = (a: number, b: number) => prism(k, paint("whiteTile", 0xc4e4e4), "z", -PZ, PZ, [[a, bed(a)], [b, bed(b)], [b, bed(b) - 0.4], [a, bed(a) - 0.4]]); floor(-PX, 1); floor(1, 9); floor(9, PX);
  k.slab("whiteTile", -PX - 0.34, -PX, -1.6, -0.001, -PZ, PZ, { bevel: 0, tint: 0xd8f0f0 }); k.wall("whiteTile", "z", PX + 0.17, -PZ, PZ, DEEP - 0.4, -0.001, 0.34, [{ at: 0, w: 2.6, h: 1.15, sill: 1.35 }], { tint: 0xd8f0f0 }); for (const s of [-1, 1]) { k.slab("limewash", Math.min(s * (PX - 0.04), s * (PX + 0.42)), Math.max(s * (PX - 0.04), s * (PX + 0.42)), -0.02, 0.035, -PZ, PZ, { solid: false, tint: WHITE, bevel: 0.015 }); }
  looseTiles(k, "x-", PX, [[-4.6, -1.3, 0.6, 6], [-2.8, -2.7, 0.55], [3.2, -1.2, 0.55, 6], [4.8, -2.8, 0.6, 6]], 0xd8f0f0); looseTiles(k, "x+", -PX, [[-5.4, -0.68, 0.5, 4], [0.2, -0.68, 0.55, 4], [5.5, -0.68, 0.45, 4]], 0xd8f0f0);
  k.slab("whiteTile", PX - 0.02, PX + 0.012, -0.32, -0.18, -PZ, PZ, { solid: false, bevel: 0, tint: 0x2f5f78 }); swap(k, () => { for (const y of [2.1, 0.83]) on({ k, side: "x-", at: PX }, "zinc", 0, DEEP + y, 0.02, 2.9, 0.12, 0.08); }, (g) => pitWindow(g, PX, DEEP + 0.95, DEEP + 2.1, 2.6));
  for (const z of [-1, 1]) { stairs(k, -PX + 1.5, bed(-PX + 1.5), z * 2.9, "x-", 3, -bed(-PX + 1.5), { m: paint("whiteTile", 0xf0f4ec), run: 1.5 }); }
  // what's left of the water, and who's left in it
  swap(k, () => k.slab("water", 9.6, PX - 0.03, DEEP + 0.012, DEEP + 0.035, -4.4, 3.6, { solid: false, bevel: 0 }), (g) => { const wet = uneven(luck([13, DEEP, 0]), 0.09); lathe(g, "water", [13.2, DEEP + 0.03, -0.4], [[3.85, 0], [0, 0.0001]], { seg: 26, dent: (u, j) => wet(u, j) }); }); duck(k, [12.6, DEEP - 0.04, -0.3], -2.2, 8.4, { solid: true, under: 0.6 }); unseen(k, () => { k.cyl("cloth", 12.6, DEEP, -0.3, 1.05, 1, 1.3, 12); k.cyl("cloth", 12.3, DEEP + 1.3, -0.6, 0.62, 0.55, 1.1, 10); }); k.prop("football", 15.6, DEEP, 4.4, 0); k.prop("lifebuoy", 10.4, DEEP + 0.46, PZ - 0.1, 0);
  k.prop("old_tyre", -2.48, bed(-2.48) + 0.29, -2.6, Math.PI / 2 + 0.14); k.prop("wooden_crate_02", 3.2, bed(3.2) - 0.05, 2.8, 0.5); k.prop("wooden_crate_02", 3.6, bed(3.6) - 0.05, -3, 1.2); k.box("whiteTile", -10.4, bed(-10.4) - 0.1, 0, 0.8, 1.05, 2.6, { tint: 0xd8f0f0 }); k.box("limewash", -10.4, bed(-10.4) + 0.95, 0, 0.92, 0.08, 2.72, { tint: WHITE });
  tower(k); walk(k);
}
/** Boards at the gallery's height and at the roof's, over the deepest water there used to be. */
function tower(k: Kit) {
  const white = paint("limewash", 0xfaf6ec), Y2 = 7.8; k.slab(white.surf, 13.6, 20.42, UP - 0.24, UP, -2.6, 2.6, { tint: white.tint, bevel: 0.03 });
  for (const z of [-2.2, 2.2]) for (const x of [17.8, 20]) k.box(white.surf, x, 0, z, 0.4, UP - 0.2, 0.4, { tint: white.tint, bevel: 0.04 }); for (const z of [-2.2, 2.2]) beam(k, white, [17.8, 2, z], [14.2, UP - 0.24, z], 0.24, 0.3);
  for (const s of [-1, 1]) { rail(k, [13.7, UP, s * 2.54], [20.36, UP, s * 2.54], "bars", GREEN); rail(k, [13.66, UP, s * 0.8], [13.66, UP, s * 2.54], "bars", GREEN); } k.box("woodLight", 12.9, UP, 0, 3.4, 0.07, 0.62, { tint: 0xe0c8a0 }); swap(k, () => k.box("rubber", 12.6, UP + 0.07, 0, 2.6, 0.012, 0.56, { solid: false, bevel: 0, tint: 0x9a4a38 }), (g) => { bit(g, "paint", [11.35, 13.85, UP + 0.07, UP + 0.082, -0.27, 0.27], 0x8a4030, "y"); for (const x of [14.1, 14.42]) { bit(g, "paint", [x - 0.05, x + 0.05, UP + 0.07, UP + 0.085, -0.31, 0.31], STEEL, "y"); for (const z of [-0.2, 0.2]) lathe(g, "paint", [x, UP + 0.085, z], [[0.03, 0], [0.026, 0.02], [0, 0.022]], { seg: 6, tint: 0xb8924c }); } bit(g, "paint", [13.5, 13.62, UP - 0.1, UP, -0.36, 0.36], STEEL, "Y"); }); takeoff(k, [11.3, -0.28], [11.3, 0.28], UP + 0.08);
  const [hx] = stairs(k, 21.5, UP, 0, "x-", 1.2, Y2 - UP, { kind: "iron", rails: [1, -1], tint: GREEN }); k.slab(white.surf, 12.4, hx, Y2 - 0.22, Y2, -1.9, 1.9, { tint: white.tint, bevel: 0.03 });
  for (const z of [-1.55, 1.55]) for (const x of [14, 16]) k.box(white.surf, x, UP, z, 0.26, Y2 - UP - 0.2, 0.26, { tint: white.tint, bevel: 0.03 }); for (const s of [-1, 1]) { rail(k, [12.5, Y2, s * 1.84], [hx, Y2, s * 1.84], "bars", GREEN); rail(k, [hx - 0.05, Y2, s * 0.66], [hx - 0.05, Y2, s * 1.84], "bars", GREEN); } swap(k, () => { k.box("enamel", 14.6, Y2, 1.4, 1.2, 0.95, 0.5, { tint: WHITE }); k.box("enamel", 14.6, Y2, -1.4, 1.2, 0.95, 0.5, { tint: WHITE }); }, (g) => { chest(g, 14.6, Y2, 1.4, [1.2, 0.95, 0.5], -1, 0x3f6a86, "ROPES"); chest(g, 14.6, Y2, -1.4, [1.2, 0.95, 0.5], 1, 0xb8402c, "NERVE"); });
  takeoff(k, [12.5, -1.4], [12.5, 1.4], Y2);
}
/** The lamp man's walk under the ridge, and the cradle that hangs below it. */
function walk(k: Kit) {
  const y = TOP; stairs(k, -21.7, UP, 0, "x+", 1.3, y - UP, { kind: "iron", rails: [1, -1], tint: IRON }); const hx = -21.7 + (y - UP) * 1.42; catwalk(k, [[hx, y, 0], [9.6, y, 0]], 1.5, { open: [0] });
  for (const x of [-9, 2.6]) { k.slab("tread", x - 1.5, x + 1.5, y - 0.1, y + 0.004, -1.5, 1.5, { bevel: 0 }); for (const s of [-1, 1]) { k.box("enamel", x, y, s * 1.42, 2.6, 0.95, 0.12, { tint: 0x8aa098 }); rail(k, [x + 1.44, y, s * 0.75], [x + 1.44, y, s * 1.46], "iron"); rail(k, [x - 1.44, y, s * 0.75], [x - 1.44, y, s * 1.46], "iron"); } }
  for (const s of [-1, 1]) for (const [a, b] of [[hx, -10.5], [-7.5, 1.1], [4.1, 9.5]] as const) rail(k, [a, y, s * 0.72], [b, y, s * 0.72], "iron"); takeoff(k, [9.5, -0.6], [9.5, 0.6], y);
  const c = UP - 0.2; planks(k, CRADLE - 1.5, CRADLE + 1.5, c, -1.75, 1.75, "x"); for (const s of [-1, 1]) { takeoff(k, [CRADLE - 1.3, s * 1.65], [CRADLE + 1.3, s * 1.65], c); rail(k, [CRADLE + s * 1.44, c, -1.65], [CRADLE + s * 1.44, c, 1.65], "rope"); for (const z of [-1.6, 1.6]) taut(k, [CRADLE + s * 1.42, c - 0.1, z], [CRADLE + s * 1.42, y - 0.1, z * 0.44], 0.016); }
  for (const x of [-16, 7]) for (const s of [-1, 1]) taut(k, [x, y, s * 0.7], [x, RIDGE - 0.1, s * SLOT], 0.02); for (let x = -21; x < 24; x += 6) beam(k, paint("enamel", 0xe4e8e0), [x, RIDGE - 0.1, -SLOT], [x, RIDGE - 0.1, SLOT], 0.05, 0.07);
}
/** Words are drawn once, or the other half's would be back to front. */
function words(k: Kit) {
  const gents = paint("enamel", GREEN), ladies = paint("enamel", 0xb8862c), white = paint("enamel", WHITE);
  swap(k, () => { signboard({ k, side: "z+", at: 26.02 }, "GENTLEMEN", 0, 3.62, 0.62, { board: gents }); signboard({ k, side: "z-", at: -26.02 }, "LADIES", 0, 3.62, 0.62, { board: ladies }); }, (g) => { signboard({ k: g, side: "z+", at: 27.13 }, "GENTLEMEN", 0, 3.0, 0.27, { board: gents }); signboard({ k: g, side: "z-", at: -27.13 }, "LADIES", 0, 3.0, 0.27, { board: ladies }); });
  for (const [side, at, m, t] of [["z+", 26.02, gents, "MUNICIPAL PLUNGE"], ["z-", -26.02, ladies, "MUNICIPAL PLUNGE"]] as const) signboard({ k, side, at }, t, 0, TOP - 1, 0.5, { board: m });
  signboard({ k, side: "z-", at: 13.94 }, "NO RUNNING", -9.2, 2.3, 0.34, { board: white, ink: GREEN }); signboard({ k, side: "z+", at: -13.94 }, "NO SPLASHING", -9.2, 2.3, 0.34, { board: white, ink: 0x8a6420 }); signboard({ k, side: "z-", at: 13.94 }, "NO SHOUTING", 9.6, 2.3, 0.34, { board: white, ink: GREEN }); signboard({ k, side: "z+", at: -13.94 }, "NO SULKING", 9.6, 2.3, 0.34, { board: white, ink: 0x8a6420 });
  signboard({ k, side: "x-", at: HX - 0.04 }, "DEEP END", 0, 2.5, 0.5, { board: paint("enamel", 0x2f5f78) }); signboard({ k, side: "x+", at: -HX + 0.06 }, "SHALLOW END", 0, 2.7, 0.5, { board: paint("enamel", 0x2f5f78) }); signboard({ k, side: "x-", at: -HX - 0.36 }, "COAL ONLY", 6.6, 2.8, 0.34, { board: white, ink: 0x333333 });
  swap(k, () => { poster({ k, side: "z-", at: 25.6 }, "slipper", -5.4, 1.6, 1.4); poster({ k, side: "z+", at: -25.6 }, "nobody", -5.4, 1.6, 1.2); }, (g) => { poster({ k: g, side: "x+", at: -6.92 }, "slipper", 20.6, 1.75, 1.4); poster({ k: g, side: "x+", at: -6.92 }, "nobody", -20.6, 1.75, 1.2); });
}
function middle(k: Kit) {
  ends(k); words(k); tank(k, -27.3, 0, 0, { r: 1.9, high: 2.6, legs: 8.2, steel: true, tint: 0x7f9a8c });
  without(k, () => town(k), turnedAway);
}
function town(k: Kit) {
  const far = (a: number, b: number, c: number, d: number) => k.slab("cobble", a, b, -0.7, -0.2, c, d, { bevel: 0, solid: false }); far(-220, LANE - 0.3, -220, 220); far(HX + 0.3, 220, -220, 220); for (const s of [-1, 1]) far(LANE - 0.3, HX + 0.3, Math.min(s * (END + 2), s * 220), Math.max(s * (END + 2), s * 220)); mass(k, { x0: HX + 0.4, x1: HX + 10, z0: -10, z1: 10, floors: 2, style: "tenement", faces: ["z+", "z-"] });
  skyline(k, { clear: [LANE - 15, HX + 14, -END - 13, END + 13], deep: 40, count: 90, high: [7, 14] });
  const T = 28; for (const s of [-1, 1]) { k.clip(LANE - 3, HX + 3, -1, T, Math.min(s * (END - 0.02), s * (END + 3)), Math.max(s * (END - 0.02), s * (END + 3))); } k.clip(LANE - 3, LANE + 0.02, -1, T, -END - 3, END + 3); k.clip(HX + 0.02, HX + 3, 5.12, T, -END - 3, END + 3); k.clip(LANE - 3, HX + 3, T - 1, T, -END - 3, END + 3);
}

// ---------------------------------------------------------------- bots
function fights(w: Built) {
  const far = { marksman: true }; plan.guard(w.windows[1]!, { every: 3 }); plan.guard(w.doors[0]!.filter((d) => d.out[1] < 0)); plan.guard(w.doors[1]!.filter((d) => d.out[1] < 0));
  plan.row(0, {}, [-2.8, 13.2, -2.8, 11.8], [-10.3, 13.2, -10.3, 11.8], [15.3, 13.1, 15.3, 11.8], [-20.4, 10, -20.6, 8.9], [17.4, 9, 18.6, 8.7], [14.6, 12.4, 13, 10.6], [-26.2, 10.4, -28, 10], [-28.6, 21, -27, 21.2], [-19.4, 12.2, -18, 9.6]);
  plan.line([-20, FLAT], [-15.6, FLAT], UP, [0, -1], 2); plan.line([-2, FLAT], [19.6, FLAT], UP, [0, -1], 4, far); plan.row(UP, {}, [-22.4, 7.6, -21.2, 6.4], [22.6, 7, 21.2, 5.6]);
  plan.row(TOP, far, [-19, 13, -20.4, 11.6], [11.6, 13, 10, 11.4]); plan.row(DEEP, {}, [10.2, 9.6, 12.4, 8], [19.6, 9.2, 18.9, 7.8], [18.9, 4, 18, 0.8]); plan.post([5.5, bed(5.5), 5.2], [3.2, bed(3.2), 4.4]);
}
const MID: V3[] = [[0, 0, 27.6], [0, 0, 23], [3, 0, 20], [0, 0, 16], [0, 0, 11.2]];
const across = (l: V3[]): V3[] => [...l, ...l.map((p) => plan.twinOf(p)).reverse()];
const deepend: MapPlan = {
  id: "deepend", sound: { music: "annex", bed: "annex" },
  bounds: { min: [LANE - 0.5, -5.8, -END - 0.5], max: [HX + 0.6, 15, END + 0.5] },
  sky: { hdr: "kloofendal_38d_partly_cloudy_puresky", sunAzimuth: -1.5, sunColor: [12, 10.4, 8], skyScale: 1.3 },
  look: { exposure: 0.95, fogDensity: 0.006, fogHeight: 10, fogTint: [1, 0.99, 0.94], shafts: 1.4, lift: [0, 0.004, 0.01], gain: [1.02, 1, 0.98], saturation: 1.08, bloom: 0.09 },
  wide: { cell: 0.5, roof: 13, reach: 0.85 }, uniform: { enemy: 0xc4552f, friend: 0x3f7f9c },
  lanes: plan.lanes(
    across([...MID, [-5, 0, 9], [-12, 0, 7.6], [-19.4, 0, 6], [-19.4, 0, 1]]), across([...MID, [9.6, 0, 9.2], [15.4, 0, 8.4], [21.6, 0, 6], [21.6, 0, 1]]),
    across([...MID, [-7.4, 0, 9], [-7.4, bed(-7.4), 2.6]]), across([...MID, [2, 0, 11], [9.6, DEEP, 11], [13, DEEP, 9], [13, DEEP, 5], [15.4, DEEP, 1]]),
    across([[-16, 0, 30], [-26, 0, 28], [-27.2, 0, 17], [-27.6, 0, 8], [-27.4, 0, 2]]), across([...MID.slice(0, 2), [-6.2, 0, 17], [-8, 0, 16.6], [-8, 0, 24], [-15.6, UP, 24.6], [-12, UP, 17], [-12, UP, 12], [-22, UP, 9], [-22, UP, 3]]),
  ),
  spawns: plan.spawns([[-8, 0, 27.4], [-4, -0.12, 31], [0.6, -0.12, 33.4], [3, 0, 27.8], [7, -0.12, 31], [16, -0.12, 33.6], [12.6, 0, 27.8], [-12, -0.12, 31]]),
  posts: plan.posts, menu: { pos: [-19, 6.6, 7.6], look: [8, 1.6, -1.6] },
  ambience: [{ cue: "fountain", at: [13, DEEP, 0], radius: 16, gain: 0.3 }, { cue: "generator", at: [18, DEEP, 10], radius: 11, gain: 0.35 }, { cue: "generator", at: [18, DEEP, -10], radius: 11, gain: 0.35 }, { cue: "wind", at: [0, 12, 0], radius: 40, gain: 0.45 }],
  build: (k) => plan.build(k, half, middle),
};
export default deepend;
