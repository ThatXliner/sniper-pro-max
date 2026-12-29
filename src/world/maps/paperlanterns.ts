import type { Kit, MapPlan } from "../kit";
import { bell as cast, duck } from "../parts/bells";
import { aerial, balcony, building, hipRoof, mass, skyline, STYLES, type Built, type Style } from "../parts/buildings";
import { around, beam, paint, pole, prism, type Dir, type Face, type Rect, type V3 } from "../parts/forms";
import { broadleaf, bush, pine } from "../parts/green";
import { item, poster, signboard } from "../parts/inside";
import { lowWall } from "../parts/masonry";
import { instead, seen } from "../parts/hand";
import { prepare } from "./paperlanterns/ghost";
import { MOODS } from "../parts/moods";
import { Plan } from "../parts/plan";
import { row } from "../parts/hung";
import { dug, pool } from "../parts/pool";
import { bridge, landing, rail, ramp, stairs, takeoff, wallLamp } from "../parts/ways";
import { weatherHouse, type Weather } from "../parts/wear";
import { barrels, bench, crates, stall } from "../parts/yard";
import { arcade, banner, battens, DARKWOOD, crest, dryingDeck, float, LACQUER, lantern, noren, redBridge, roped, slats, stoneLantern, string, tall, washing, WAVE, type Glow } from "./paperlanterns/festival";
import { bay, fireTower, lookout, vent } from "./paperlanterns/fronts";
import { faraway, finish, laid } from "./paperlanterns/grain";
import { hollow } from "./paperlanterns/pond";
import { heap, masks, mountain, planter, taps, teaCounter } from "./paperlanterns/market";
import { pail, shut, stepping, facing } from "./paperlanterns/craft";
import { cushions, matted, screen, scroll } from "./paperlanterns/shrine";
import { GALLERY, HALF, LOFT, pagoda } from "./paperlanterns/pagoda";
import { basin, boulder, bronze, coping, flags as flagstones, footing, lines, offerings, raked, striker, terrace, wish } from "./paperlanterns/temple";

/*
 * An old quarter on the night of the lanterns. One market street, two alleys, and roofs that join up all the way round.
 * Drawn for the end at z > 0 and turned half way round for the other. West is the high way: temple steps, long roof, near roof, float, pagoda.
 * East is the way through people's homes: over the covered bridge, through two flats, over the red bridge, pagoda.
 * Outside those a third loop runs along the storehouses, the market hall, the inn and the bath house. Every jump on it works both ways.
 */
const plan = new Plan("turn"), SIDE = 25, END = 57, TEMPLE = 3, FRONT = 45, SQ = 14;
const S = 3, OVER = 0.5, T = 0.16;
/** Where the ground is dug out: under the bath, and for the garden pond. */
const BATH: Rect = [18.6, 22.2, 20, 25.8], POND = { x: 21.6, z: 35.6, r: 2.3 }, HOLLOW: Rect = [19.2, 24, 33.2, 38];
/** Height of the tiles, at `d` in from the wall under the eaves. */
const tiles = (eave: number, pitch: number, d: number) => eave + T + d * pitch;

const wood = (tint: number, upper: number, tile: number, beamTint: number): Style => ({ ...STYLES.timbered, timber: undefined, wall: paint("wood", tint), upper: paint("limewash", upper), base: { ...paint("blocks", 0xc4beb8), high: 0.4 }, trim: paint("wood", beamTint), frame: 0x5a4034, storey: S, thick: 0.28, inner: paint("limewash", 0xf4e2c8), floor: paint("woodLight", 0xd8c098), window: { ...STYLES.timbered.window, w: 1.3, shutters: undefined, boxes: 0, every: 2.6 }, door: { kind: "plank", w: 1.5, h: 2.25, tint: beamTint }, crown: undefined, roof: { kind: "gable", m: paint("slate", tile), pitch: 0.45, over: OVER } });
const WARM = wood(0xb08468, 0xffe8c8, 0xa8b4c4, 0x7a5442), COOL = wood(0x8a8c98, 0xd0dce4, 0xa4c0b4, 0x54505a);
const KURA = (st: Style): Style => ({ ...st, wall: paint("limewash", 0xfaf4ea), upper: undefined, storey: 4.6, base: { ...paint("slate", 0x8a94a0), high: 1.5 }, window: { ...st.window, kind: "barn", w: 0.9, h: 0.9, sill: 2.7, every: 3 }, door: { ...st.door, w: 1.8, h: 2.6 } });
/** Four neighbours, four builders: the tavern in red plaster with tall thin windows, the draper white over slate, the tea house green with wide ones. */
const tavern = (st: Style): Style => ({ ...st, wall: paint("wood", plan.by(0x8a5a48, 0x606878)), upper: paint("rosePlaster", plan.by(0xf0b098, 0x98b0d0)), window: { ...st.window, w: 0.85, h: 1.75, sill: 0.6, every: 1.9 }, roof: { ...st.roof, pitch: 0.38 } });
const draper = (st: Style): Style => ({ ...st, wall: paint("limewash", plan.by(0xfff4e0, 0xe0ecf4)), upper: paint("limewash", plan.by(0xfff4e0, 0xe0ecf4)), base: { ...paint("slate", 0x7c8894), high: 1.5 }, quoins: true, window: { ...st.window, kind: "barn", w: 1, h: 1.1, sill: 1, every: 3.4 }, roof: { ...st.roof, kind: "hip", pitch: 0.38 } });
const teahouse = (st: Style): Style => ({ ...st, upper: paint("limewash", plan.by(0xb8c8a0, 0xa0c4c0)), window: { ...st.window, w: 2, h: 1.05, every: 3.2 }, roof: { ...st.roof, m: paint("roof", plan.by(0xb0a8a0, 0x90a8b0)), pitch: 0.4 } });
/** Old, damp and looked after. The side people hang lanterns on is kept tidy, and everything the neighbours need goes round the back. */
type Keep = NonNullable<NonNullable<Parameters<typeof weatherHouse>[1]>["keep"]>[number];
function age(b: Pick<Built, "fronts">, front: Dir[], how: Weather, keep: Keep[] = [], back = 0.9) { const all: Weather = { tags: 0, coat: 0, bars: 0, brick: 0, ...how }; weatherHouse(b, { ...all, sides: front, clutter: 0, pipes: 0.35, keep }); weatherHouse(b, { ...all, sides: (["x-", "x+", "z-", "z+"] as const).filter((d) => !front.includes(d)), clutter: back, pipes: 0.9, keep }); }
const FLAGS = { warm: [0xc83c2c, 0xf4e8d0], cool: [0x2f5f9c, 0xe8eef0] }, SHEETS = [0xf4ede0, 0xe9a6a0, 0x8fb7c9, 0xf0cf8a, 0xd96b5a, 0xb7a3cf];
const glow = (): Glow => plan.by("warm", "cool"), flags = () => FLAGS[glow()];

function half(k: Kit) {
  const st = plan.by(WARM, COOL); ground(k); temple(k); const h = houses(k, st); edges(k, st); faces(k); roofs(k); street(k); square(k); alleys(k); fights(h);
}

// ---------------------------------------------------------------- ground
function ground(k: Kit) {
  for (const [a, b, c, d] of around([-SIDE, SIDE, SQ, FRONT], [dug(BATH), HOLLOW])) k.slab("cobble", a, b, -0.5, 0, c, d, { bevel: 0, tint: 0xd8d0cc }); k.slab("blocks", -SIDE, SIDE, -0.5, 0, 0, SQ, { bevel: 0, tint: 0xc8c0b8 });
  // flags down the middle of the street, worn smooth
  instead(k, () => { for (let z = SQ; z < 40; z += 1.3) k.slab("slab", -1.5 + k.rand(-0.1, 0.1), 1.5 + k.rand(-0.1, 0.1), -0.02, 0.012, z + 0.02, z + 1.27, { solid: false, bevel: 0, tint: k.pick([0xe0d8d0, 0xd0c8c4, 0xe8e0d4]) }); }, (g) => flagstones(g, -1.5, 1.5, 0.014, SQ, 40.5, STONES));
  for (const x of [-3.15, 3.15]) { k.slab("blocks", x - 0.14, x + 0.14, -0.02, 0.02, SQ, 40.6, { solid: false, bevel: 0, tint: 0x9a948c }); }
}

// ---------------------------------------------------------------- the temple yard, where everybody starts
const STONES = [0xffecc8, 0xf0d8b4, 0xe4d4b8, 0xfff0d4], ROCKS = [[-18.9, 48.4, 0.62], [-19.9, 49.3, 0.42], [14.8, 48.8, 0.6]] as const;
function temple(k: Kit) {
  const stone = paint("castle", 0xd4d4cc), cap = paint("blocks", 0xdcd6cc);
  instead(k, () => { for (const [a, b, c, d] of around([-SIDE, SIDE, FRONT, END], [])) k.slab("gravel", a, b, TEMPLE - 0.4, TEMPLE, c, d, { bevel: 0, tint: 0xd8d0c0 }); }, (g) => terrace(g, [-SIDE, SIDE, FRONT, END], TEMPLE, [[-15.9, -14.1], [-2.5, 2.5], [19.05, 20.95], [6.95, 9.05], [-12.7, -10.5], [-23.4, -17.2]], 0xd8d0c0)); k.slab(stone.surf, -SIDE, SIDE, -0.4, TEMPLE - 0.4, FRONT, FRONT + 1, { bevel: 0, tint: stone.tint });
  instead(k, () => k.slab("slab", -2.4, 2.4, TEMPLE - 0.02, TEMPLE + 0.015, FRONT + 0.6, 52, { solid: false, bevel: 0 }), (g) => flagstones(g, -2.4, 2.4, TEMPLE + 0.015, FRONT + 0.34, 51.3, STONES));
  // three stairs down and one up, with a parapet between them
  const gaps: V3[] = [[-15, 1.8, 0], [0, 5, 0], [20, 1.9, 0], [8, 2.1, 0]], walls: Rect[] = around([-SIDE, SIDE, FRONT, FRONT + 0.4], [...gaps.map(([x, w]): Rect => [x - w / 2, x + w / 2, FRONT - 1, FRONT + 1]), [-12.7, -10.5, FRONT - 1, FRONT + 1], [-23.4, -17.2, FRONT - 1, FRONT + 1]]); for (const [a, b, c, d] of walls) { k.slab(stone.surf, a, b, TEMPLE - 0.4, TEMPLE + 0.85, c, d, { bevel: 0, tint: stone.tint }); k.slab(cap.surf, a - 0.04, b + 0.04, TEMPLE + 0.85, TEMPLE + 0.97, c - 0.06, d + 0.06, { tint: cap.tint }); }
  for (const [x, w] of [[-15, 1.8], [0, 5], [20, 1.9]] as const) stairs(k, x, 0, FRONT - 4.26, "z+", w, TEMPLE, { m: paint("blocks", 0xd8d0c8), rails: w > 4 ? [] : [1, -1], rail: "wood" });
  for (const s of [-1, 1]) { k.slab(stone.surf, s * 2.5, s * 2.95, 0, 0.9, 40.8, FRONT, { bevel: 0, tint: stone.tint }); k.slab(cap.surf, s * 2.46, s * 2.99, 0.9, 1.02, 40.74, FRONT, { tint: cap.tint }); stoneLantern(k, s * 2.72, 1.02, 41.1, 1.2); }
  // the gate, and a screen behind it so nobody shoots in from the street
  for (const s of [-1, 1]) { k.cyl("wood", s * 2.9, TEMPLE, 46.4, 0.24, 0.21, 4, 12, { tint: LACQUER }); instead(k, () => k.cyl("castle", s * 2.9, TEMPLE, 46.4, 0.34, 0.3, 0.3, 12, { tint: 0xc8c8c0 }), (g) => footing(g, s * 2.9, TEMPLE, 46.4, 0.38)); } k.slab("wood", -4, 4, 6.35, 6.65, 46.26, 46.54, { tint: LACQUER, bevel: 0.03 }); k.slab("wood", -4.5, 4.5, 7, 7.28, 46.18, 46.62, { tint: LACQUER, bevel: 0.03 }); k.slab("slate", -4.8, 4.8, 7.28, 7.42, 46.08, 46.72, { tint: 0x8a96a0, bevel: 0.03 }); k.slab("wood", -0.24, 0.24, 6.65, 7, 46.3, 46.5, { solid: false, tint: LACQUER });
  const on = row([-1.7, 6.34, 46.4], [1.7, 6.34, 46.4], WAVE), hang = (x: number, r: number, light = 0) => lantern(k, [x, 6.34, 46.4], r, glow(), light, on([x, 6.34, 46.4])); hang(0, 0.5, 22); for (const s of [-1, 1]) hang(s * 1.7, 0.26);
  k.slab("limewash", -3.1, 3.1, TEMPLE, TEMPLE + 2.1, 49.1, 49.34, { bevel: 0, tint: 0xf4e8d8 }); instead(k, () => { k.slab("slate", -3.4, 3.4, TEMPLE + 2.1, TEMPLE + 2.3, 48.9, 49.54, { tint: 0x8a96a0 }); k.slab("castle", -3.2, 3.2, TEMPLE, TEMPLE + 0.4, 49.04, 49.4, { tint: 0xc8c8c0, bevel: 0.02 }); }, (g) => { coping(g, "x", -3.45, 3.45, 49.22, TEMPLE + 2.1, 0.36, [1, -1], 0x8a96a0); for (let i = 0; i < 6; i++) g.slab("blocks", -3.2 + (i * 6.4) / 6 + 0.008, -3.2 + ((i + 1) * 6.4) / 6 - 0.008, TEMPLE, TEMPLE + 0.36 + (i % 3) * 0.015, 49.04, 49.4, { bevel: 0.025, tint: [0xc8c4bc, 0xb4b0a8, 0xd4d0c4][i % 3]! }); }); signboard({ k, side: "z-", at: 49.1 }, plan.by("MIND THE CANDLES", "PLEASE DRUM LATER"), 0, TEMPLE + 1.1, 0.34, { board: paint("wood", plan.by(0x8a3a2c, 0x34507a)) });
  // the hall at the back
  const hall: Style = { ...plan.by(WARM, COOL), upper: undefined, wall: paint("limewash", 0xffe8cc), storey: 3.6, trim: paint("wood", plan.by(LACQUER, 0x3f5474)), window: { ...STYLES.timbered.window, every: 2.2, shutters: undefined, boxes: 0 } };
  mass(k, { x0: -7, x1: 7, z0: 52.6, z1: END, y: TEMPLE, floors: 1, style: { ...hall, roof: { kind: "gable", m: hall.roof.m, pitch: 0.6, over: 1.2 } }, faces: ["z-", "x-", "x+"], doors: [["z-", 0, 0, { w: 2.4, h: 2.7 }]], ridge: "x", lit: 1 }); k.slab("woodLight", -8, 8, TEMPLE, TEMPLE + 0.36, 51.3, 52.6, { tint: 0xc8a888 }); for (const x of [-7.6, -2.6, 2.6, 7.6]) { const red = { tint: plan.by(LACQUER, 0x3f5474) }; instead(k, () => k.cyl("wood", x, TEMPLE + 0.3, 51.5, 0.13, 0.12, 3, 10, red), (g) => { g.cyl("wood", x, TEMPLE + 0.36, 51.5, 0.13, 0.12, 2.5, 10, red); footing(g, x, TEMPLE + 0.36, 51.5, 0.2, 0.14); }); } for (const x of [-5.1, 5.1]) instead(k, () => lantern(k, [x, 6.4, 51.6], 0.34, glow(), 14), (g) => lantern(g, [x, 5.85, 51.6], 0.34, glow(), 14)); instead(k, () => k.box("wood", 0, TEMPLE + 0.36, 51.9, 1.5, 0.7, 0.6, { tint: 0x8a6448 }), (g) => offerings(g, 0, TEMPLE + 0.36, 51.9, 6.1, 0x8a6448, flags()));
  // the bell, a tea bench, and the trees
  bell(k, 13.6, 52.4); stall(k, [-13, TEMPLE, 53.6], Math.PI, { tints: flags() }); bench(k, [-9.6, TEMPLE, 53.8], Math.PI); bench(k, [20.4, TEMPLE, 54.4], Math.PI); barrels(k, [23.4, TEMPLE, 47], 4, true); crates(k, [-22.8, TEMPLE, 54.4], 0.4, 4);
  for (const [x, z, h] of [[-19, 54.6, 8], [22.6, 52.6, 7]] as const) pine(k, [x, TEMPLE, z], { h, scots: true }); broadleaf(k, [9.6, TEMPLE, 55.4], { h: 6.4, tint: 0xf0a8b0 }); for (const x of [-23.6, -16.4, 17.4]) bush(k, [x, TEMPLE, 55.8], { r: 0.8 });
  for (const [x, z] of [[-4.6, 47.4], [4.6, 47.4], [-9, 50], [10, 50.4], [17, 47.6]] as const) stoneLantern(k, x, TEMPLE, z, 1.8);
  string(k, [-14, 6.9, 47], [-2.9, 6.9, 46.5], glow(), { light: 9 }); string(k, [2.9, 6.9, 46.5], [12.2, 7, 50.9], glow(), { light: 9 }); pole(k, paint("woodLight", 0xc8b070), [-14, TEMPLE, 47], [-14, 7, 47], 0.05); for (const x of [-20.4, -8.2, 6.2, 16]) banner(k, x, TEMPLE, 46.1, 4.4, flags());
  // a trough to wash your hands at, a rack of wishes, and raked lines in the gravel
  for (const e of [-1, 1]) for (const f of [-1, 1]) k.box("wood", -7.6 + e * 1.1, TEMPLE, 47.9 + f * 0.7 + 3, 0.14, 2.3, 0.14, { tint: DARKWOOD }); hipRoof(k, { x0: -8.9, x1: -6.3, z0: 50.1, z1: 51.7, y: TEMPLE + 2.3, m: paint("slate", 0xa8b4c4), wall: paint("wood"), pitch: 0.5, over: 0.3 }); instead(k, () => { k.slab("castle", -8.4, -6.8, TEMPLE, TEMPLE + 0.7, 50.6, 51.2, { tint: 0xc8c8c0 }); k.slab("water", -8.28, -6.92, TEMPLE + 0.68, TEMPLE + 0.71, 50.7, 51.1, { solid: false, bevel: 0 }); for (const x of [-8, -7.4]) k.cyl("woodLight", x, TEMPLE + 0.72, 50.7, 0.05, 0.06, 0.1, 8, { solid: false, tint: 0xd8b888 }); }, (g) => basin(g, -8.4, -6.8, TEMPLE, 50.6, 51.2, 0.7));
  for (const x of [5.6, 7.8]) k.box("wood", x, TEMPLE, 50.6 + 1.1, 0.12, 1.9, 0.12, { tint: DARKWOOD }); for (const y of [0.7, 1.2, 1.7]) { k.box("wood", 6.7, TEMPLE + y, 51.7, 2.2, 0.06, 0.08, { tint: DARKWOOD }); for (let i = 0; i < 9; i++) if (k.rand() < 0.85) { const roll = k.rand(-0.1, 0.1), tint = k.pick([0xf0d8b0, 0xe8c898, 0xf4e4c8]); instead(k, () => k.box("woodLight", 5.85 + i * 0.21, TEMPLE + y - 0.22, 51.64, 0.17, 0.2, 0.03, { solid: false, bevel: 0, roll, tint }), (g) => wish(g, 5.85 + i * 0.21, TEMPLE + y + 0.03, 51.652, roll, tint)); } }
  for (const [x0, x1] of [[-22, -16.4], [11, 19]] as const) instead(k, () => { for (let i = 0; i < 9; i++) k.slab("gravel", x0, x1, TEMPLE, TEMPLE + 0.02, 47.2 + i * 0.42, 47.4 + i * 0.42, { solid: false, bevel: 0 }); }, (g) => raked(g, x0, x1, TEMPLE, 47.2, 50.8, ROCKS)); for (const [x, z, r] of ROCKS) instead(k, () => k.sack("mossRock", x, TEMPLE - 0.12, z, 1.1, 0.75, 0.9, x, 0xd0d4cc), (g) => boulder(g, x, TEMPLE - 0.02, z, r * 2, r * 1.25, r * 1.7, 0xf4e4c4));
  // the wall round it
  const t = paint("limewash", 0xf0e4d4); for (const s of [-1, 1]) { k.slab(t.surf, s * SIDE, s * (SIDE + 0.4), TEMPLE - 0.4, TEMPLE + 2.4, FRONT, END, { bevel: 0, tint: t.tint }); instead(k, () => k.slab("slate", s * (SIDE - 0.2), s * (SIDE + 0.6), TEMPLE + 2.4, TEMPLE + 2.62, FRONT, END + 0.5, { tint: 0x8a96a0 }), (g) => { coping(g, "z", FRONT - 0.1, END + 0.6, s * (SIDE + 0.2), TEMPLE + 2.4, 0.5, [s < 0 ? 1 : -1], 0x8a96a0); lines(g, "z", FRONT + 0.4, END, s * SIDE, s < 0 ? 1 : -1, TEMPLE, 2.4); }); } k.slab(t.surf, -SIDE, SIDE, TEMPLE - 0.4, TEMPLE + 2.4, END, END + 0.4, { bevel: 0, tint: t.tint }); instead(k, () => k.slab("slate", -SIDE, SIDE, TEMPLE + 2.4, TEMPLE + 2.62, END - 0.2, END + 0.6, { tint: 0x8a96a0 }), (g) => { for (const [a, b] of [[-SIDE + 0.3, -6.9], [6.9, SIDE - 0.3]] as const) { coping(g, "x", a, b, END + 0.2, TEMPLE + 2.4, 0.5, [-1], 0x8a96a0); lines(g, "x", a - 0.3, b + 0.3, END, -1, TEMPLE, 2.4); } });
}
function bell(k: Kit, x: number, z: number) { const w = { tint: plan.by(0x8a4a38, 0x4a5060) }; for (const e of [-1, 1]) for (const f of [-1, 1]) k.box("wood", x + e * 1.5, TEMPLE, z + f * 1.5, 0.24, 3.2, 0.24, w); instead(k, () => k.slab("castle", x - 1.9, x + 1.9, TEMPLE, TEMPLE + 0.3, z - 1.9, z + 1.9, { tint: 0xc8c8c0 }), (g) => { flagstones(g, x - 1.9, x + 1.9, TEMPLE + 0.3, z - 1.9, z + 1.9, STONES); g.slab("blocks", x - 1.93, x + 1.93, TEMPLE, TEMPLE + 0.29, z - 1.93, z + 1.93, { bevel: 0, tint: 0xb8b4a8 }); }); for (const f of [-1, 1]) { k.slab("wood", x - 1.7, x + 1.7, TEMPLE + 2.9, TEMPLE + 3.1, z + f * 1.5 - 0.1, z + f * 1.5 + 0.1, w); } hipRoof(k, { x0: x - 1.7, x1: x + 1.7, z0: z - 1.7, z1: z + 1.7, y: TEMPLE + 3.2, m: paint("slate", 0xa8b4c4), wall: paint("wood"), pitch: 0.6, over: 0.6 }); cast(k, { at: [x, TEMPLE + 1.3, z], outline: [[0.52, 0], [0.42, 1.2]], m: paint("enamel", 0x5a7a68), seg: 14, pivot: TEMPLE + 3, toll: "temple", pitch: 1.2, weight: 0.8, clapper: false,
    own: () => instead(k, () => k.cyl("enamel", x, TEMPLE + 1.3, z, 0.52, 0.42, 1.2, 14, { tint: 0x5a7a68, caps: false }), (g) => bronze(g, x, TEMPLE + 1.3, z)) }).hang(() => instead(k, () => { k.cyl("enamel", x, TEMPLE + 1.24, z, 0.56, 0.54, 0.12, 14, { solid: false, caps: false }); k.cyl("enamel", x, TEMPLE + 2.5, z, 0.42, 0.14, 0.16, 14, { solid: false }); }, () => {}));
  const from: V3 = [x - 1.4, TEMPLE + 1.8, z - 0.4], to: V3 = [x - 0.62, TEMPLE + 1.8, z - 0.1]; instead(k, () => pole(k, paint("woodLight", 0xc8a878), from, to, 0.08), (g) => { striker(g, from, to, TEMPLE + 2.95); for (const e of [-1.23, -0.81, 0]) g.box("wood", x + e, TEMPLE + 2.92, z, e ? 0.1 : 0.2, e ? 0.12 : 0.2, 3, w); }); }

// ---------------------------------------------------------------- the houses people run through
type Houses = Record<"longWest" | "nearWest" | "farEast" | "tea" | "bath", Built>;
function houses(k: Kit, st: Style): Houses {
  const longWest = building(k, { x0: -13, x1: -3.5, z0: 29, z1: 41, floors: 2, style: st, ridge: "z", doors: [["x+", 31.6, 0, { w: 2.2 }], ["x+", 38, 0, { w: 2.2 }], ["x-", 31.4]], windows: [["x+", 36, 1, { w: 1.6 }], ["z-", -6, 1]], stairs: [{ side: "x-", from: 39.9, toward: "-" }], walls: [["x", 34.8, [-7]], ["x", 34.8, [-7], 1]], dress: ["shop", "home"], lit: 0.8 });
  const nearWest = building(k, { x0: -13, x1: -3.5, z0: 15, z1: 25, floors: 2, style: tavern(st), ridge: "z", doors: [["x+", 18, 0, { w: 2.2 }], ["x-", 23.2], ["z-", -10]], windows: [["x+", 21.6, 1, { w: 1.6 }], ["z-", -10, 1], ["z+", -6, 1]], stairs: [{ side: "x-", from: 16.1, toward: "+" }], dress: ["tavern", "bedroom"], lit: 0.8 });
  const farEast = building(k, { x0: 3.5, x1: 13, z0: 29, z1: 41, floors: 2, style: draper(st), ridge: "z", doors: [["x-", 31.6, 0, { w: 2.2 }], ["x-", 38.2, 0, { w: 2.2 }], ["x+", 31.4], ["z+", 8, 1, { bare: true }], ["z-", 8, 1, { bare: true }]], windows: [["x-", 34, 1, { w: 1.6 }]], stairs: [{ side: "x+", from: 39.9, toward: "-" }], walls: [["x", 35, [8]], ["x", 35, [8], 1]], dress: ["store", "home"], clear: [[7, 9, 29, 41]], lit: 0.8 });
  const tea = building(k, { x0: 3.5, x1: 13, z0: 15, z1: 25, floors: 2, style: teahouse(st), ridge: "x", doors: [["x-", 18, 0, { w: 2.2 }], ["x-", 17.4, 1, { bare: true }], ["z+", 6], ["z-", 10.4], ["z+", 8, 1, { bare: true }], ["z-", 5.4, 1, { bare: true, w: 1.7 }]], windows: [["x-", 21.6, 1, { w: 1.6 }], ["z-", 9.4, 1]], stairs: [{ side: "x+", from: 23.9, toward: "-" }], dress: ["tavern", "tavern"], clear: [[7, 9, 20, 25], [4, 7, 15, 20]], lit: 0.9 });
  const bath = building(k, { x0: 17.4, x1: SIDE, z0: 16, z1: 31, floors: 1, style: { ...st, wall: paint("limewash", plan.by(0xffe4d0, 0xd8e8ec)), upper: undefined, base: { ...paint("whiteTile", 0xd8f0f0), high: 1.2 }, storey: 5.6, window: { ...st.window, sill: 3.1, h: 1.5, every: 2.8 }, inner: paint("whiteTile", 0xf4faf8), floor: paint("floorTile", 0xd8e4e4), roof: { kind: "flat", m: paint("slab", 0xc8c0b8) }, quoins: true, crown: "coping" }, doors: [["x-", 18.2, 0, { w: 1.8 }], ["x-", 27.6, 0, { w: 1.8 }], ["z+", 19.4, 0, { w: 1.8 }]], stairs: [{ side: "x+", from: 29.9, toward: "-" }], dress: [null], sunk: [dug(BATH)], gaps: [["x-", 24.9, 2.6], ["z-", 21, 2.8], ["z+", 19.6, 2.4]], blank: ["x+"], lit: 1 });
  const across = (side: Dir): Keep => ({ side, at: 8, w: 3.4, lo: 2.86, hi: 6 });
  age(longWest, ["x+"], { cracks: 0.35, streaks: 0.9, grime: 0.9 }); age(nearWest, ["x+", "z-"], { brick: 0.5, cracks: 0.9, streaks: 0.7 }, [{ side: "x+", at: 17.6, w: 3.9, lo: 2.2, hi: 5.8 }]); age(farEast, ["x-"], { brick: 0.35, cracks: 0.6, streaks: 1, grime: 0.6 }, [across("z+"), across("z-")]);
  age(tea, ["x-", "z-"], { cracks: 0.5, streaks: 0.6, fade: 0.9 }, [across("z+"), { side: "x+", at: 20.4, w: 3.1, lo: 2.2, hi: 5.8 }], 0.5); age(bath, ["z-"], { brick: 0.6, cracks: 0.8, streaks: 1 }, [{ side: "x-", at: 22.9, w: 5, lo: 1.9, hi: 2.9 }, { side: "x-", at: 24.9, w: 3, lo: 4, hi: 5.6 }]);
  // straw on the floors upstairs, and pictures on the walls
  seen(k, (g) => {
    const up = S + 0.02; matted(g, -11.9, up, 30.1, 4, 2); matted(g, -10, up, 35.1, 3, 3); matted(g, -10.3, up, 16.4, 3, 4); matted(g, 4.2, up, 29.4, 4, 3); matted(g, 4.2, up, 35.25, 3, 3); matted(g, 4.2, up, 15.6, 3, 5);
    for (const [x, y, z, side, kind] of [[-10.4, up, 34.66, "z-", 0], [-4.7, 0, 34.66, "z-", 1], [5.2, up, 34.86, "z-", 2], [5.2, 0, 34.86, "z-", 0], [7.4, up, 15.34, "z+", 1], [11.6, up, 35.2, "z+", 1]] as const) scroll(g, facing([x, y + 2.05, z], side), kind);
    screen(g, facing([-10.4, 0, 34.6], "z-"), plan.by(false, true)); screen(g, facing([10.9, up, 34.8], "z-"), plan.by(true, false)); cushions(g, 6.4, up + 0.014, 21.9); cushions(g, 6.2, up + 0.014, 18.6, 3); cushions(g, -7.4, up + 0.014, 18.6);
  });
  return { longWest, nearWest, farEast, tea, bath };
}

/** Woodwork on the plaster upstairs, the mark in each gable, and slats where there's no door. */
function faces(k: Kit) {
  const t = plan.by(0x7a5442, 0x54505a), mark = plan.by(0xc83c2c, 0x2f5f9c);
  battens(k, { x0: -13, x1: -3.5, z0: 29, z1: 41 }, S, S, t); battens(k, { x0: -13, x1: -3.5, z0: 15, z1: 25 }, S, S, t); battens(k, { x0: 3.5, x1: 13, z0: 15, z1: 25 }, S, S, t, [["z+", 8], ["z-", 5.4], ["x-", 17.4]]); battens(k, { x0: -SIDE, x1: -17, z0: 16, z1: 27 }, 2.6, 2.6, t, [], ["x+", "z-", "z+"]); battens(k, { x0: 17, x1: SIDE, z0: 1.5, z1: 13 }, 2.6, 2.6, t, [], ["x-", "z-", "z+"]);
  for (const [x, z0, z1, y] of [[-8.25, 29, 41, 7.19], [-8.25, 15, 25, 7.0], [-21, 31, 37.1, 5.6], [-21, 16, 27, 6.2], [21, 1.5, 13, 6.2]] as const) { crest({ k, side: "z-", at: z0 }, x, y, mark); crest({ k, side: "z+", at: z1 }, x, y, mark); } for (const [side, at] of [["x-", 3.5], ["x+", 13]] as const) crest({ k, side, at }, 20, 7.12, mark); 
  // the tavern's best room hangs over the street, and the tea house has a balcony across from it
  const slate = paint("slate", plan.by(0xa8b4c4, 0xa4c0b4)); bay({ k, side: "x+", at: -3.5 }, 17.6, 3.4, S + 0.08, 2.15, 0.95, paint("rosePlaster", plan.by(0xf0b098, 0x98b0d0)), slate, t); balcony({ k, side: "x-", at: 3.5 }, 17.4, S, 3.2, 1.1, { wood: true, tint: plan.by(LACQUER, 0x3f5474) }); bay({ k, side: "x+", at: 13 }, 20.4, 2.6, S + 0.08, 2.1, 0.6, paint("limewash", plan.by(0xb8c8a0, 0xa0c4c0)), slate, t);
  slats({ k, side: "x+", at: -3.5 }, 34.8, 3, 0.45, 2.1, t); slats({ k, side: "x-", at: 3.5 }, 34.9, 3, 0.45, 2.1, t); slats({ k, side: "x+", at: -3.5 }, 21.4, 2.4, 0.45, 1.9, t); slats({ k, side: "x-", at: 3.5 }, 21.4, 2.4, 0.45, 1.9, t);
}

// ---------------------------------------------------------------- the outer ring
function edges(k: Kit, st: Style) {
  const kura = KURA(st), low: Style = { ...st, storey: 2.6 }, faces = ["x-", "x+", "z-", "z+"] as const;
  // west: two storehouses, then a row house
  age(mass(k, { x0: -SIDE, x1: -17, z0: 38.3, z1: 44.3, floors: 1, style: { ...kura, wall: paint("wood", plan.by(0x7a5a4c, 0x5c6470)), roof: { ...kura.roof, kind: "hip", pitch: 0.6 } }, faces: [...faces], blank: ["x-"], doors: [["x+", 41.4]] }), [], { streaks: 0.6 }, [], 0.5); age(mass(k, { x0: -SIDE, x1: -17, z0: 31, z1: 37.1, floors: 1, style: kura, ridge: "z", faces: [...faces], blank: ["x-"], doors: [["x+", 34]] }), ["z-"], { brick: 0.6, cracks: 0.9, streaks: 1 }, [{ side: "x+", at: 36, w: 1.6, lo: 0.8, hi: 2.8 }], 0.6); k.slab("limewash", -SIDE, -17.3, 0, 3.4, 37.1, 38.3, { bevel: 0, tint: 0xe8dccc });
  age(mass(k, { x0: -SIDE, x1: -17, z0: 16, z1: 27, floors: 2, style: low, ridge: "z", faces: [...faces], blank: ["x-"], doors: [["x+", 18.6], ["x+", 24.4]], lit: 0.6 }), ["z-"], { cracks: 0.4, fade: 0.8 }, [], 1);
  // the market hall on the square: a roof on posts
  const m = paint("wood", 0x9a7a60), eave = 4.3; for (const x of [-24.6, -21, -17.2]) for (const z of [1.8, 5.4, 9, 12.7]) { k.box(m.surf, x, 0, z, 0.26, eave - 0.1, 0.26, { tint: m.tint }); k.box("blocks", x, 0, z, 0.4, 0.3, 0.4, { tint: 0xc8c0b8 }); if (x > -18) for (const e of [-1, 1]) beam(k, m, [x, eave - 0.9, z], [x, eave - 0.1, z + e * 0.8], 0.1, 0.12); } for (const x of [-24.6, -21, -17.2]) k.slab(m.surf, x - 0.13, x + 0.13, eave - 0.28, eave, 1.5, 13, { bevel: 0, tint: m.tint });
  mass(k, { x0: -SIDE, x1: -17, z0: 1.5, z1: 13, y: eave, floors: 0, draw: { min: [0, -0.018, 0], max: [0, -0.018, 0] }, style: { ...st, wall: m, upper: undefined, roof: { ...st.roof, pitch: 0.4 } }, ridge: "z", faces: [] }); shut(k, () => { prism(k, m, "z", 1.5, 13, [[-SIDE, eave - 0.02], [-17, eave - 0.02], [-21, eave + 1.62]]); for (const y of [4.32, 4.7, 5.1, 5.45]) { const h = (5.66 - y) / 0.4; k.slab(m.surf, -21 - h, -21 + h, y, y + 0.25, 1.5, 13, { bevel: 0 }); } }); k.slab("wood", -SIDE, -24.8, 0, eave, 1.5, 13, { bevel: 0, tint: 0x8a6a54 });
  for (const [z, w] of [[3.6, "fruit"], [7.2, "pots"], [10.8, "cloth"]] as const) laid(k, () => stall(k, [-22.6, 0, z], Math.PI / 2, { wares: w, tints: flags() })); barrels(k, [-18.6, 0, 11.9], 4, true); item(k, "sacks", -19.4, 0, 1.9, 0); for (const z of [3.6, 7.2, 10.8]) lantern(k, [-19, eave - 0.2, z], 0.3, glow(), 13);
  // east: an inn on the square, and a garden behind the bath house
  age(mass(k, { x0: 17, x1: SIDE, z0: 1.5, z1: 13, floors: 2, style: { ...low, wall: paint("limewash", plan.by(0xe8b070, 0xa8b8d8)), window: { ...low.window, w: 1.7, h: 1.2, every: 2.7 } }, ridge: "z", faces: [...faces], blank: ["x+"], doors: [["x-", 4.4, 0, { w: 2 }], ["x-", 10]], lit: 0.9 }), ["x-"], { brick: 0.4, cracks: 0.7 }, [{ side: "x-", at: 7.2, w: 9.4, lo: 2.55, hi: 4 }], 0.5); garden(k); balcony({ k, side: "x-", at: 17 }, 7.2, 2.62, 9, 1.05, { wood: true, tint: plan.by(LACQUER, 0x3f5474) }); moved(k, (g, y, at) => signboard({ k: g, side: "x-", at }, plan.by("THE LONG PILLOW", "THE THIN PILLOW"), 7.2, y, 0.32, { board: paint("wood", 0x4a3830) }), [1.9, 17], [2.04, 15.95]);
  k.slab("limewash", SIDE - 0.3, SIDE, 0, 3.2, -1.5, 1.5, { bevel: 0, tint: 0xe8dccc }); k.slab("limewash", -SIDE, -SIDE + 0.3, 0, 3.2, 13, 16, { bevel: 0, tint: 0xe8dccc }); k.slab("limewash", SIDE - 0.3, SIDE, 0, 3.2, 13, 16, { bevel: 0, tint: 0xe8dccc }); k.slab("limewash", -SIDE, -SIDE + 0.3, 0, 3.2, 27, 31, { bevel: 0, tint: 0xe8dccc });
}
function garden(k: Kit) {
  for (const [a, b, c, d] of around([17.6, SIDE, 31, FRONT - 4.4], [HOLLOW])) k.slab("meadow", a, b, -0.02, 0.02, c, d, { solid: false, bevel: 0, tint: 0xb8c4a0 }); k.slab("limewash", SIDE - 0.3, SIDE, 0, 3.2, 31, FRONT, { bevel: 0, tint: 0xe8dccc }); instead(k, () => k.slab("slate", SIDE - 0.5, SIDE + 0.1, 3.2, 3.36, 31, FRONT, { bevel: 0, tint: 0x8a96a0 }), (g) => coping(g, "z", 31, FRONT, SIDE - 0.1, 3.2, 0.44, [-1], 0x8a96a0));
  // a pond with a path of stones over it
  hollow(k, POND, HOLLOW, 0.02, 0xb8c4a0); k.cyl("water", POND.x, -0.1, POND.z, 2.3, 2.3, 0.02, 22, { solid: false }); for (let i = 0; i < 17; i++) { const a = (i / 17) * Math.PI * 2, r = k.rand(0.3, 0.5), X = 21.6 + Math.cos(a) * 2.35, Z = 35.6 + Math.sin(a) * 2.35; instead(k, () => k.sack("greyRock", X, -0.05, Z, r * 1.5, r * 0.9, r * 1.2, a, 0xc4c4bc), (g) => boulder(g, X, -0.06, Z, r * 1.7, r * 1.05, r * 1.6, 0xf0e8d8, i % 3 ? "greyRock" : "mossRock", 8)); } for (const [x, z] of [[19.4, 32.4], [19.9, 33.7], [20.6, 34.9], [21.4, 36], [21.6, 37.3], [21, 38.5], [20.4, 39.7]] as const) { const wet = Math.hypot(x - POND.x, z - POND.z) < 2; instead(k, () => (wet ? k.cyl("castle", x, -0.75, z, 0.46, 0.42, 0.83, 9) : k.cyl("castle", x, -0.02, z, 0.42, 0.4, 0.1, 9, { solid: false })), (g) => { stepping(g, x, 0.08, z, 0.44); if (wet) boulder(g, x, -0.8, z, 0.95, 0.82, 0.9, 0xa8a898, "mossRock", 9); }); }
  pine(k, [23.4, 0, 39.4], { h: 5.6, scots: true }); bush(k, [18.9, 0, 36.9], { r: 0.9 }); bush(k, [23.8, 0, 32.4], { r: 0.8, tint: 0xf0b0b8 }); bush(k, [18.7, 0, 40], { r: 0.7 }); stoneLantern(k, 19.2, 0, 34.4, 1.6); instead(k, () => k.box("mossRock", 23.7, -0.2, 34.6, 1.1, 1.3, 1.4, { yaw: 0.5, tint: 0xd8d8d0, bevel: 0.2 }), (g) => boulder(g, 23.7, -0.1, 34.6, 1.5, 1.35, 1.75, 0xf0e8d8, "mossRock", 11));
  for (const [a, b] of [[31.4, 34.4], [37.2, 40.6]] as const) { k.slab("limewash", 17.3, 17.6, 0, 1.9, a, b, { bevel: 0, tint: 0xf0e4d4 }); instead(k, () => k.slab("slate", 17.1, 17.8, 1.9, 2.08, a - 0.1, b + 0.1, { tint: 0x8a96a0 }), (g) => coping(g, "z", a - 0.1, b + 0.1, 17.45, 1.9, 0.38, [1, -1], 0x8a96a0)); }
}

// ---------------------------------------------------------------- up on the tiles
const LONG = tiles(6, 0.45, 4.75) + 0.12, NEAR = tiles(6, 0.38, 4.75) + 0.12, TEA = 6.35, FAR = 7.12, STORE = tiles(4.6, 0.45, 4) + 0.1, ROW = tiles(5.2, 0.45, 4) + 0.1, HALL = tiles(4.3, 0.4, 4) + 0.1, FLOAT = 5;
function roofs(k: Kit) {
  const r = -8.25, west = (eave: number, p: number) => (x: number) => tiles(eave, p, 4.75 - Math.abs(x - r)), outer = (eave: number, p: number, mid: number) => (x: number) => tiles(eave, p, 4 - Math.abs(x - mid));
  // up from the temple: steps to a landing, and planks onto the long roof
  stairs(k, -11.6, TEMPLE, 50.1, "z-", 1.7, 3.2, { m: paint("blocks", 0xd8d0c8), rails: [1, -1], rail: "wood" }); landing(k, -12.7, -10.5, 6.2, 43.4, 45.56, { kind: "wood", rails: ["x0", "x1"], legs: 0 }); ramp(k, [-11.6, 6.2, 43.45], [-11.6, tiles(6, 0.45, 1.4) + 0.04, 41.2], 1.5, { m: paint("woodLight", 0xc8b090), rails: "wood" }); lantern(k, [-12.6, 8.6, 45.4], 0.26, glow(), 8); pole(k, paint("wood", DARKWOOD), [-12.6, 6.2, 45.4], [-12.6, 8.7, 45.4], 0.05);
  // the long roof to the near one, level, and the near one down to the float
  dryingDeck(k, r - 1.5, r + 1.5, LONG, 28.4, 31.4, west(6, 0.45), ["x1"]); takeoff(k, [r - 1.4, 28.45], [r + 1.4, 28.45], LONG); dryingDeck(k, r - 1.5, r + 1.5, NEAR, 22.6, 25.6, west(6, 0.38), ["x0"]); takeoff(k, [r - 1.4, 25.55], [r + 1.4, 25.55], NEAR);
  dryingDeck(k, r - 1.4, -4.4, NEAR, 15.4, 18.2, west(6, 0.38), ["x0", "x1"]); rail(k, [r - 1.36, NEAR, 15.44], [-6.9, NEAR, 15.44], "wood"); takeoff(k, [-6.8, 15.45], [-4.5, 15.45], NEAR); float(k, -5.6, 10.4, FLOAT, glow(), flags());
  // over the alley: the near roof and the row house, both ways
  dryingDeck(k, -13.8, -12.4, tiles(6, 0.38, 0.6), 18.4, 21.6, west(6, 0.38)); takeoff(k, [-13.75, 18.5], [-13.75, 21.5], tiles(6, 0.38, 0.6)); dryingDeck(k, -17.6, -16.4, tiles(5.2, 0.45, 0.6), 18.4, 21.6, outer(5.2, 0.45, -21)); takeoff(k, [-16.45, 18.5], [-16.45, 21.5], tiles(5.2, 0.45, 0.6));
  // storehouse, row house, market hall, inn: the outside loop
  const o = -21; dryingDeck(k, o - 1.4, o + 1.4, STORE, 30.4, 33, outer(4.6, 0.45, o), ["x0"]); takeoff(k, [o - 1.3, 30.45], [o + 1.3, 30.45], STORE); dryingDeck(k, o - 1.4, o + 1.4, ROW, 24.8, 27.6, outer(5.2, 0.45, o), ["x1"]); takeoff(k, [o - 1.3, 27.55], [o + 1.3, 27.55], ROW); dryingDeck(k, o - 1.4, o + 1.4, ROW, 15.4, 18, outer(5.2, 0.45, o)); takeoff(k, [o - 1.3, 15.45], [o + 1.3, 15.45], ROW); dryingDeck(k, o - 1.4, o + 1.4, HALL, 10, 12.7, outer(4.3, 0.4, o)); takeoff(k, [o - 1.3, 12.65], [o + 1.3, 12.65], HALL); dryingDeck(k, o - 1.4, o + 1.4, HALL, 1.3, 3.9, outer(4.3, 0.4, o)); takeoff(k, [o - 1.3, 1.35], [o + 1.3, 1.35], HALL);
  dryingDeck(k, 21 - 1.4, 21 + 1.4, ROW, 1.3, 3.9, outer(5.2, 0.45, 21)); takeoff(k, [19.7, 1.35], [22.3, 1.35], ROW); dryingDeck(k, 21 - 1.4, 21 + 1.4, ROW, 10.6, 13.2, outer(5.2, 0.45, 21)); takeoff(k, [19.7, 13.15], [22.3, 13.15], ROW); takeoff(k, [19.7, 16.05], [22.3, 16.05], 5.6);
  // east: a stair up the alley, over the eaves, and across to the bath house
  const [, , head] = stairs(k, 14.4, 0, 15.7, "z+", 1.5, TEA, { kind: "open", run: 8.4, rails: [1, -1], rail: "wood", m: paint("woodLight", 0xb89878) }); landing(k, 13.6, 15.3, TEA, head, 26.2, { kind: "wood", rails: ["z1"], legs: 0 }); takeoff(k, [15.25, head + 0.2], [15.25, 26], TEA); takeoff(k, [17.45, 23.8], [17.45, 26], 5.6);
  dryingDeck(k, 8.6, 13.62, TEA, 24.3, 25.7, (_, z) => tiles(6, 0.4, 25 - z)); takeoff(k, [11, 25.65], [13.5, 25.65], TEA); dryingDeck(k, 11, 13.7, FAR, 28.4, 31.4, (x, z) => 6.12 + (Math.min(13 - x, z - 29) + OVER) * 0.38, ["x1"]); takeoff(k, [11.1, 28.45], [13.6, 28.45], FAR);
  // over the street, from the near roof to the tea house
  roped(k, (k) => ramp(k, [-3.1, tiles(6, 0.38, 0) - 0.05, 21.4], [3.1, tiles(6, 0.4, 3.6), 21.4], 1.4, { m: paint("woodLight", 0xc8b090), rails: "rope", cleats: true })); const on = row([-2, 5.8, 21.4], [2, 6.6, 21.4], WAVE); for (const x of [-2, 0, 2]) { const p: V3 = [x, 6.2 + x * 0.2, 21.4]; lantern(k, p, 0.32, glow(), x ? 0 : 14, on(p)); }
  arcade(k, -3.3, 3.3, 3.85, 30, 38, glow());
  // what people leave on roofs
  washing(k, [r + 1.4, LONG + 1.9, 30], [r + 1.4, LONG + 1.9, 34.6], SHEETS); for (const z of [30, 34.6]) pole(k, paint("woodLight", 0xc8b070), [r + 1.4, 7.6, z], [r + 1.4, LONG + 2, z], 0.03); washing(k, [18.4, 7.5, 27], [23, 7.5, 27], SHEETS); for (const x of [18.4, 23]) pole(k, paint("woodLight", 0xc8b070), [x, 5.6, 27], [x, 7.6, 27], 0.03);
  washing(k, [o - 1.3, ROW + 1.8, 18], [o - 1.3, ROW + 1.8, 24.8], SHEETS); for (const z of [18, 24.8]) pole(k, paint("woodLight", 0xc8b070), [o - 1.3, 6.4, z], [o - 1.3, ROW + 1.9, z], 0.03);
  aerial(k, -11.4, 6.8, 38, 3.2); aerial(k, 10.6, 7, 39, 2.8, 1.2); aerial(k, -22.8, 6.2, 22, 2.8, 0.8); const tile = paint("slate", plan.by(0xa8b4c4, 0xa4c0b4)); vent(k, r, 34.6, 39.4, 8.25, tile, DARKWOOD); lookout(k, 6.2, 8.1, 20, 2.2, 1.8, 1.6, tile); fireTower(k, o, 21.4, 5.6, ROW + 2.45, tile); k.slab("wood", 8.05, 8.45, 7.9, 9.3, 33.4, 35.4, { tint: 0x9a7a60 }); k.slab("slate", 7.85, 8.65, 9.3, 9.42, 33.2, 35.6, { tint: 0x8a96a0 });
  // the bath house: its chimney, its tank, its steam
  k.cyl("oldBrick", 18.8, 5.5, 20.6, 0.75, 0.55, 8.6, 14, { tint: 0xe8c8b8 }); k.cyl("concrete", 18.8, 14.1, 20.6, 0.64, 0.64, 0.24, 14, { tint: 0xd8d0c4 }); k.box("enamel", 21.2, 5.6, 28.7, 1.6, 1.2, 1.4, { tint: plan.by(0xb86848, 0x4f7f98) }); k.prop("wooden_crate_02", 19.2, 5.6, 28.4, 0.3); k.prop("planter_pot_clay", 18.2, 5.6, 29.8, 0); k.prop("planter_pot_clay", 24.2, 5.6, 17, 1);
}

// ---------------------------------------------------------------- the market street
function street(k: Kit) {
  const west: Face = { k, side: "x+", at: -3.5 }, east: Face = { k, side: "x-", at: 3.5 }, board = (t: number) => ({ board: paint("wood", t) });
  // lanterns across it, higher where the roofs are bare
  for (const [z, y] of [[15.4, 5.6], [18, 5.2], [24.8, 5.4], [28, 4.9], [40, 5.3]] as const) string(k, [-3.4, y, z], [3.4, y, z + 0.4], glow(), { gap: 1.15, light: 14 }); string(k, [-3.4, 5.2, 25.4], [3.4, 5.2, 28.6], plan.by("cool", "warm"), { gap: 1.2 });
  // shop signs, and cloth over the doors
  moved(k, (g, u) => signboard({ ...west, k: g }, plan.by("NOODLES", "DUMPLINGS"), u, 2.75, 0.34, board(0x7a2c24)), [34.8], [35.85]); signboard(west, plan.by("FANS", "KITES"), 21.2, 2.55, 0.36, board(0x2f4a5c)); moved(k, (g, u) => signboard({ ...east, k: g }, plan.by("CANDLES", "LAMP OIL"), u, 2.75, 0.34, board(0x4a3a2c)), [35], [35.85]); signboard(east, plan.by("TEA", "TEA AGAIN"), 21.2, 2.55, 0.36, board(0x3f5a40));
  for (const [x, z] of [[-3.42, 31.6], [-3.42, 38], [-3.42, 18], [3.42, 31.6], [3.42, 38.2], [3.42, 18]] as const) { noren(k, x, 2.3, z, 2.1, flags()); for (const e of [-1, 1]) tall(k, [x - Math.sign(x) * 0.32, 2.75, z + e * 1.45], glow(), Math.sign(x) * 0.4); }
  // things to get behind. They sit to one side or the other, so there's always a way down the middle
  laid(k, () => stall(k, [-2.4, 0, 27], Math.PI / 2, { wares: "fruit", tints: flags() })); stall(k, [2.4, 0, 35], -Math.PI / 2, { wares: "cloth", tints: flags() }); laid(k, () => stall(k, [2.4, 0, 24.2], -Math.PI / 2, { wares: "pots", tints: flags() })); crates(k, [-2.5, 0, 22.4], 0.3, 3); barrels(k, [-2.6, 0, 34.8], 3, true); k.prop("wooden_crate_02", 2.7, 0, 28.6, 0.2); k.prop("wooden_crate_01", 2.7, 0.45, 28.6, 0.6); instead(k, () => { const n = k.props.length; item(k, "bench", 3.3, 0, 21.2, -Math.PI / 2); k.props.length = n; }, (g) => teaCounter(g, 3.3, 21.2)); for (const z of [15.4, 28.8]) for (const s of [-1, 1]) banner(k, s * 3.2, 0, z, 4.2, flags(), s > 0 ? Math.PI / 2 : -Math.PI / 2); k.prop("planter_pot_clay", -3.1, 0, 29.4, 0); k.prop("planter_pot_clay", 3.1, 0, 25.5, 1);
  poster({ k, side: "x+", at: -17 }, "sardine", 36, 1.8, 0.22); poster(east, "moth", 36.2, 1.6, 0.24);
}

// ---------------------------------------------------------------- the square round the pagoda
function square(k: Kit) {
  redBridge(k, 5, TEMPLE + 0.02, 14.4, GALLERY + 0.02, HALF - 0.05); landing(k, 3.9, 6.8, TEMPLE + 0.01, 13.95, 15, { kind: "wood", rails: ["x0", "x1"] }); for (const x of [4, 6.7]) k.box("wood", x, 0, 14.1, 0.18, TEMPLE - 0.15, 0.18, { tint: LACQUER }); rail(k, [5.95, TEMPLE, 14], [6.8, TEMPLE, 14], "wood");
  // a second balcony a jump from its neighbour: the flats
  landing(k, 6.9, 9.1, TEMPLE + 0.01, 25, 25.95, { kind: "wood", rails: ["x0", "x1"] }); takeoff(k, [7, 25.9], [9, 25.9], TEMPLE + 0.01); landing(k, 6.9, 9.1, TEMPLE + 0.01, 28.2, 29, { kind: "wood", rails: ["x0", "x1"] }); takeoff(k, [7, 28.25], [9, 28.25], TEMPLE + 0.01);
  bridge(k, [8, TEMPLE + 0.02, FRONT + 0.3], [8, TEMPLE + 0.02, 40.9], { kind: "covered", w: 2.1, bed: 0, eaves: 2.35, roof: paint("slate", 0xa0acb8) });
  stoneLantern(k, -2, 0, 12.4, 2); stoneLantern(k, 9, 0, 12.2, 2); stoneLantern(k, 9, 0, 6, 1.8); broadleaf(k, [12.4, 0, 9.2], { h: 7, tint: 0xf4a8b4 }); instead(k, () => { k.cyl("castle", 12.4, 0, 9.2, 1.25, 1.2, 0.5, 14, { tint: 0xc8c8c0 }); k.cyl("soil", 12.4, 0.46, 9.2, 1.08, 1.08, 0.06, 14, { solid: false }); }, (g) => planter(g, 12.4, 9.2, 1.24, 0.5));
  laid(k, () => stall(k, [-12, 0, 12], Math.PI, { wares: "fruit", tints: flags() })); stall(k, [-13.2, 0, 5.6], Math.PI / 2, { wares: "none", tints: flags() }); seen(k, (g) => masks(g, facing([-13.58, 0.93, 5.6], "x+"))); bench(k, [14.6, 0, 6.2], -Math.PI / 2); lowWall(k, [-11.4, 8.4], [-8.4, 8.4], 0, 0.95, paint("castle", 0xd8d8d0)); lowWall(k, [9.4, 2.6], [12.6, 2.6], 0, 0.95, paint("castle", 0xd8d8d0)); k.prop("wooden_crate_02", 15.6, 0, 11.8, 0.3); k.prop("wooden_crate_01", 15.6, 0.45, 11.8, 0.7); barrels(k, [14.6, 0, 12.6], 3, true); k.prop("wooden_table_02", -14.6, 0, 9.4, 0.4); k.prop("plastic_monobloc_chair_01", -14.4, 0, 10.4, Math.PI); k.prop("plastic_monobloc_chair_01", -15.8, 0, 9.2, 1.4);
  // wires from the pagoda out to the houses, all round
  for (const [a, b] of [[[6.5, 7, 6.5], [12.6, 6, 14.9]], [[-6.5, 7, 6.5], [-12.6, 6, 14.9]], [[0, 7.4, 6.4], [0, 6, 15]], [[6.6, 7, 3], [17, 5, 7]], [[-6.6, 7, 3], [-17, 4.6, 6]]] as [V3, V3][]) string(k, a, b, glow(), { gap: 1.35, sag: 0.9, light: 13 });
}

/** Keeps something for bullets and the light where it was, and draws it where nothing hides it. */
function moved(k: Kit, make: (g: Kit, a: number, b: number) => void, was: number[], now: number[]) { instead(k, () => make(k, was[0]!, was[1]!), (g) => make(g, now[0]!, now[1]!)); }
function stoneWall(k: Kit, a: [number, number], b: [number, number]) { instead(k, () => lowWall(k, a, b, 0), (g) => lowWall(g, a, b, 0, 0.95, paint("castle", 0xd8d8d0))); }

// ---------------------------------------------------------------- the alleys, and who left what in them
function alleys(k: Kit) {
  wallLamp({ k, side: "x-", at: -13 }, 34, 2.9, 20); wallLamp({ k, side: "x-", at: 17.4 }, 23, 3, 20); wallLamp({ k, side: "x+", at: 13 }, 34.4, 2.9, 20); wallLamp({ k, side: "x+", at: -17 }, 21.4, 2.8, 20);
  // west
  crates(k, [-16.2, 0, 29.4], 0.2, 5); item(k, "barrels", -13.1, 0, 38.6, -Math.PI / 2); k.prop("wooden_ladder", -16.8, 0, 36, 0.2); stoneWall(k, [-17, 27.6], [-14.9, 27.6]); item(k, "sacks", -16.95, 0, 32.4, Math.PI / 2); k.prop("planter_pot_clay", -13.4, 0, 20.4, 0); k.prop("planter_pot_clay", -16.7, 0, 16.6, 0); washing(k, [-13.2, 4.6, 26], [-17, 4.6, 26.6], SHEETS); k.prop("wooden_crate_02", -16.4, 0, 22, 0.3); string(k, [-13.1, 4.4, 30.6], [-16.9, 4.2, 36], glow(), { gap: 1.2, light: 9 });
  // east
  item(k, "crates", 13.1, 0, 28.4 + 8, Math.PI / 2); stoneWall(k, [15, 27.4], [17.3, 27.4]); k.prop("covered_car", 15.9, 0, 40.2, 0.1, 0.9); item(k, "barrels", 17.3, 0, 21.4, -Math.PI / 2); k.prop("planter_pot_clay", 16.9, 0, 30.4, 0); washing(k, [13.1, 4.8, 31], [17.4, 4.8, 30.2], SHEETS); string(k, [13.1, 4.3, 36], [17.4, 2.9, 38.6], glow(), { gap: 1.2, light: 9 }); k.prop("street_rat", 16.8, 0, 19, 0.7);
  // the bath house inside: a tiled pool sunk in the floor with a ledge to sit on, buckets, and a curtain by the door
  pool(k, { at: BATH, top: 0.42, water: 0.34, seat: 0.005, floor: -0.41, cap: paint("whiteTile", 0xd8f0ec), side: paint("whiteTile", 0xa8d8d8), bed: paint("whiteTile", 0x78bcc8), line: paint("whiteTile", 0x2f6f94) }); for (const [x, z] of [[18.3, 19.5], [22.6, 21], [22.5, 26.3]] as const) instead(k, () => k.cyl("woodLight", x, 0.01, z, 0.16, 0.2, 0.26, 10, { solid: false }), (g) => pail(g, x, 0.01, z, 0.2, 0.26));
  seen(k, (g) => { mountain(g, facing([18, 0.62, 16.33], "z+"), 5.3, 2.3, plan.by(false, true)); taps(g, 17.72, 20.2, 24.6, 4); heap(g, 23.1, 26.6, 3); }); noren(k, 17.3, 2.35, 18.2, 1.7, [plan.by(0xb03a30, 0x2f5080)]); noren(k, 17.3, 2.35, 27.6, 1.7, [plan.by(0x2f5080, 0xb03a30)]); k.lamp([20.2, 3.6, 19.4], 0xffd8a8, 26, 10); k.lamp([20.2, 3.6, 27.4], 0xffd8a8, 26, 10); for (const z of [19.4, 27.4]) lantern(k, [20.2, 5.3, z], 0.4, "warm"); signboard({ k, side: "x-", at: 17.4 }, plan.by("HOT WATER", "HOTTER WATER"), 22.9, 2.15, 0.4, { board: paint("wood", 0x34505c) }); k.slab("wood", 18.5, 21.5, 0.01, 0.46, 28.9, 29.3, { tint: 0xc8a888 }); duck(k, [20.4, 0.32, 23], 0.6);
}

function middle(k: Kit) {
  pagoda(k); for (const s of [-1, 1]) { k.slab("gravel", s * SIDE, s * 240, -0.6, -0.1, -240, 240, { bevel: 0, solid: false, tint: 0xa8a49c }); k.slab("gravel", -SIDE, SIDE, -0.6, -0.1, s * END, s * 240, { bevel: 0, solid: false, tint: 0xa8a49c }); }
  faraway(k, paperlanterns.bounds, () => skyline(k, { clear: [-SIDE - 5, SIDE + 5, -END - 5, END + 5], deep: 46, count: 130, high: [4, 8.5], size: [7, 12], lit: 0.4, roofs: paint("slate", 0x98a4b0), paints: [paint("limewash", 0xe8dccc), paint("wood", 0xa08870), paint("limewash", 0xc8d0d8)] }));
  for (const s of [-1, 1]) { k.clip(Math.min(s * (SIDE + 0.5), s * (SIDE + 3)), Math.max(s * (SIDE + 0.5), s * (SIDE + 3)), -1, 32, -END - 3, END + 3); k.clip(-SIDE - 3, SIDE + 3, -1, 32, Math.min(s * (END + 0.1), s * (END + 3)), Math.max(s * (END + 0.1), s * (END + 3))); } k.clip(-SIDE - 3, SIDE + 3, 31, 32, -END - 3, END + 3);
}

// ---------------------------------------------------------------- bots
function fights(h: Houses) {
  const far = { marksman: true }; plan.guard(h.nearWest.windows[1]!.slice(0, 2)); plan.guard(h.farEast.windows[1]!); plan.guard(h.tea.windows[1]!); plan.guard(h.tea.doors[1]!); plan.guard(h.bath.doors[0]!.slice(0, 2)); plan.guard(h.nearWest.doors[0]!.slice(0, 1)); plan.guard(h.tea.doors[0]!.slice(0, 1));
  // over a ridge: down one side of the tiles, up to look over
  plan.post([-10.4, tiles(6, 0.45, 2.6), 33], [-8.7, tiles(6, 0.45, 4.3), 33], far); plan.post([-10.2, tiles(6, 0.38, 2.8), 20], [-8.6, tiles(6, 0.38, 4.4), 20], far); plan.post([-6.2, tiles(6, 0.38, 2.7), 18.6], [-7.2, NEAR, 17], far);
  plan.post([8, tiles(6, 0.4, 3), 22], [8, tiles(6, 0.4, 4.6), 20.5], far); plan.row(5.6, {}, [23.6, 17.6, 21, 17], [19.6, 23, 18.6, 24.4]);
  // the pagoda: each side holds the storey facing its own way
  plan.post([2, LOFT, -1.6], [2.6, LOFT, -0.6], far); plan.row(GALLERY, {}, [-3, 4.8, -5.2, 5.6], [2, 4.6, 0.6, 5.5], [2.2, 0.8, 0.6, 3.2], [5.2, -3, 5.6, -5]);
  plan.row(0, {}, [-10.8, 9.4, -9, 9.2], [11.8, 3.6, 10, 3.4], [-8, 12.4, -6, 13.2], [-3, 24.6, -1, 25.4], [3, 26, 1, 25.4], [3, 37, 0.8, 36.6], [-16.4, 28.6, -15.4, 28.4], [16.6, 28.4, 15.8, 28.2], [-24, 9, -20, 9], [-14.4, 15.8, -14, 13.6], [16.4, 14.6, 15.8, 12.8], [15.4, 35, 15.2, 33], [-2.7, 40, -1.6, 39.4]);
}

const OUT: V3 = [0, TEMPLE, 46.6];
const across = (l: V3[]): V3[] => [...l, ...l.map((p) => plan.twinOf(p)).reverse()];
const STREET: V3[] = [[-4.6, TEMPLE, 49.6], OUT, [0, 0, 40.2], [0, 0, 30], [0, 0, 20], [-1.8, 0, 13.4], [0, 0, 8], [0, 0, 0]], FLATS: V3[] = [[7.6, TEMPLE, 49], [8, TEMPLE, 45.6], [8, S, 39.4], [8, S, 33], [6.4, S, 36.4], [10, S, 34.2], [11, S, 34.4], [11.4, 0, 40.2], [8, 0, 38.6], [8, 0, 33], [11.4, 0, 31.4], [15.4, 0, 31], [16.2, 0, 24], [16, 0, 13.4], [9.6, 0, 9.8], [7.1, 0, 7.6], [7, GALLERY, 0], [3.4, GALLERY, 5], [0.6, GALLERY, 4.6], [0.6, GALLERY, 2], [-0.6, GALLERY, -2]];
const WEST: V3[] = [[-9, TEMPLE, 52], [-15, TEMPLE, 46.4], [-15, 0, 40], [-15, 0, 32], [-14, 0, 27], [-15, 0, 20], [-15.4, 0, 13.6], [-9, 0, 11], [-10, 0, 6], [-10, 0, 0], [-9, 0, -7]], EAST: V3[] = [[12, TEMPLE, 48.6], [20, TEMPLE, 46.2], [20, 0, 40.4], [16.2, 0, 35.8], [15.8, 0, 31], [19.6, 0, 29.8], [20, 0, 27.4], [17.9, 0, 18.2], [16.2, 0, 14], [14, 0, 7.6], [14, 0, 0], [10, 0, -4.4], [9, 0, -8]];
const HIGH: V3[] = [[-9.4, TEMPLE, 52], [-11.6, TEMPLE, 50.8], [-11.6, 6.2, 44.4], [-11, tiles(6, 0.45, 2), 38], [-9.4, tiles(6, 0.45, 3.6), 33], [-9.4, tiles(6, 0.45, 3.6), 38], [-11.6, 6.2, 44.4], [-11.6, TEMPLE, 50.8], [-15, TEMPLE, 46.4], [-15, 0, 40], [-14, 0, 27], [-7.8, 0, 27], [0, 0, 27], [0, 0, 14], [0, 0, 0]];
const { sky } = MOODS.dusk, look = { ...MOODS.dusk.look, fogTint: [0.9, 0.98, 1.12] as V3, gain: [0.93, 1.04, 1.07] as V3 };
const paperlanterns: MapPlan = {
  id: "paperlanterns", sound: { music: "rooftops", bed: "rooftops" },
  bounds: { min: [-26, -1.5, -58], max: [26, 17, 58] }, sky, look,
  wide: { cell: 0.5, roof: 12, reach: 1 }, uniform: { enemy: 0xf0d8b8, friend: 0x3f7f9c },
  lanes: plan.lanes(across(STREET), across(FLATS), [...WEST, ...EAST.map((p) => plan.twinOf(p)).reverse()], across(HIGH)),
  spawns: plan.spawns([[-4.6, TEMPLE, 50.4], [4.6, TEMPLE, 50.4], [-9.4, TEMPLE, 48], [8.8, TEMPLE, 48.6], [-16.6, TEMPLE, 50], [17.6, TEMPLE, 50.6], [-20.4, TEMPLE, 50.6], [21.6, TEMPLE, 49]]),
  posts: plan.posts, menu: { pos: [13.5, 9.6, 24], look: [-3, 6.6, -4] },
  ambience: [{ cue: "wind", at: [0, 12, 0], radius: 45, gain: 0.35 }, { cue: "creak", at: [-5.6, 4, 10.6], radius: 12, gain: 0.5 }, { cue: "creak", at: [5.6, 4, -10.6], radius: 12, gain: 0.5 }, { cue: "fountain", at: [21.6, 0.5, 35.6], radius: 12, gain: 0.35 }],
  build: (k) => { prepare(k); plan.build(k, half, middle); finish(k); },
};
export default paperlanterns;
