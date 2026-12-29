import type { Kit, MapPlan } from "../kit";
import { aerial, building, mass, skyline, STYLES, type Built, type Style } from "../parts/buildings";
import { around, beam, on, paint, pole, type Dir, type Face, type Gap, type Rect, type V3 } from "../parts/forms";
import { luck, seen } from "../parts/hand";
import { hung } from "../parts/hung";
import { item, poster, SHADE, tubeLight } from "../parts/inside";
import { lowWall } from "../parts/masonry";
import { MOODS } from "../parts/moods";
import { Plan } from "../parts/plan";
import { pipes, tank } from "../parts/steel";
import { coach, track } from "../parts/vehicles";
import { catwalk, landing, ledge, stairs, takeoff } from "../parts/ways";
import { weather, weatherHouse, type Weather } from "../parts/wear";
import { barrels } from "../parts/yard";
import { capsules, hangingRoom, roofBar } from "./lastorders/addons";
import { ashtray, backbar, bottleAt, counter, drink, nuts, pendant, stool, taps, towel } from "./lastorders/bar";
import { awning, blade, chalk, empties, glass, neon, vending } from "./lastorders/neon";
import { distant, facing, instead, snug } from "./lastorders/pare";
import { at, block, on2 } from "./lastorders/small";
import { bill, bills, rooms } from "./lastorders/rooms";
import { cooler, kiosk, manhole, puddle, sandwich, shrine, shutter } from "./lastorders/street";

/*
 * One alley of tiny bars between two railway arches, in the rain, at closing time.
 * Drawn for the end at z > 0 and turned half way round. The street is y 0, upstairs 2.8, and the roofs, the platform and the third floor of the tall bar are all 5.6, so the high road is level:
 * platform, corner roof, jump, near roof, bridge, tall bar, gantry over the crossing, and theirs the other way round.
 */
const plan = new Plan("turn"), SIDE = 18, END = 35, F = 2.8, DECK = 5.6, BED = 4.6, V0 = 21.8, V1 = 29;
/** Everywhere an eye can be, and a bit over. */
const INSIDE = [[-18.5, -2, -35.5], [18.5, 16, 35.5]] as const;

const bar: Style = { ...STYLES.tenement, base: { ...paint("whiteTile", 0x9ab0b0), high: 0.9 }, trim: paint("enamel", 0x5a6068), frame: 0x3a4048, inner: paint("wood", 0xd0a078), floor: paint("woodLight", 0xb89070), ceiling: 0xb09880, storey: F, thick: 0.24, window: { kind: "sash", w: 1.15, h: 1.15, sill: 0.95, every: 2.4 }, door: { kind: "plank", w: 1.35, h: 2.15, tint: 0x5a3830 }, bands: false, crown: "coping", roof: { kind: "flat", m: paint("tarRoof", 0xc8ccd4) } };
const skins = (): Record<"corner" | "near" | "tall" | "end", Style> => ({
  corner: { ...bar, wall: paint("profile", plan.by(0xb08870, 0x5a8c98)), window: { ...bar.window, w: 1.8, h: 1.05, every: 3 } }, near: { ...bar, wall: paint("flakedPlaster", plan.by(0xf0c8a0, 0xa8c8c8)), upper: paint("limewash", plan.by(0xe0b890, 0x90b0bc)), window: { ...bar.window, kind: "lattice", w: 0.8, h: 1.5, sill: 0.7, every: 1.8 } },
  tall: { ...bar, wall: paint("oldBrick", plan.by(0xd0b4a8, 0x98a4b8)), upper: paint("whiteTile", plan.by(0xe0c4b4, 0xa8c0cc)) }, end: { ...bar, wall: paint("tanBrick", plan.by(0xd89878, 0x90a0b8)), trim: paint("blocks", 0xb8b0a8), arch: true, window: { ...bar.window, kind: "casement", w: 1, h: 1.35, every: 2 } },
});
const canvas = () => plan.by([0xc83a34, 0xf0e4d0], [0x2a6f80, 0xe4ece8]);

function half(k: Kit) { const st = skins(); ground(k); const b = bars(k, st); viaduct(k); facing(k, ...INSIDE, () => outer(k, st)); over(k); signs(k); clutter(k); insides(k); fights(b); }

// ---------------------------------------------------------------- the street, wet
function ground(k: Kit) {
  k.slab("asphalt", -SIDE, SIDE, -0.4, 0, 0, END, { bevel: 0, tint: 0x8a8e9a }); for (const x of [-2.2, 2.2]) k.slab("blocks", x - 0.12, x + 0.12, -0.02, 0.02, 4.5, V0, { solid: false, bevel: 0, tint: 0x6a6e78 });
  for (const [x, z, a, b] of [[-0.7, 15.4, 0.9, 1.7], [0.9, 9.6, 0.7, 1.3], [-4.4, 2.8, 1.4, 0.8], [5.2, 1.6, 1.1, 0.7], [-11.6, 11, 0.7, 1.6], [11.4, 16.2, 0.8, 1.7], [0.4, 25, 1.1, 1.9], [-8.4, 32.4, 1.8, 0.9], [6.2, 32.8, 1.3, 0.8], [-1.2, 19.6, 0.7, 1]] as const) pool(k, x, z, a, b);
  for (const [x, z] of [[1.6, 12.4], [-11.4, 16.8], [11.6, 6.6]] as const) instead(k, () => k.cyl("plating", x, 0, z, 0.36, 0.36, 0.014, 16, { solid: false, tint: 0x9a9ea4 }), (g) => manhole(g, x, z));
}
/** Rain lying in the low places. */
function pool(k: Kit, x: number, z: number, a: number, b: number) { instead(k, () => { for (let i = 0; i < 5; i++) k.cyl("glass", x + k.rand(-a, a) * 0.6, 0.004 + i * 0.0006, z + k.rand(-b, b) * 0.6, a * k.rand(0.4, 0.8), a * k.rand(0.4, 0.8), 0.006, 14, { solid: false }); }, (g) => puddle(g, x, z, a, b, plan.by(0xff4a78, 0x30d8d0))); }

// ---------------------------------------------------------------- the bars
type Keep = NonNullable<NonNullable<Parameters<typeof weatherHouse>[1]>["keep"]>[number];
type Bars = Record<"corner" | "near" | "tall" | "end", Built>;
function bars(k: Kit, st: ReturnType<typeof skins>): Bars {
  const near = building(k, { x0: -10, x1: -2.2, z0: 5, z1: 12, floors: 2, style: st.near, doors: [["x+", 7], ["x-", 6.4], ["x+", 9.4, 1, { bare: true }]], windows: [["z-", -4.4, 1]], stairs: [{ side: "z+", from: -8.9, toward: "+" }], dress: [null, "bedroom"], gaps: [["x+", 9.4, 1.6], ["z+", -4, 2], ["z-", -7, 1.8], ["x-", 9, 2]], lit: 0.9 });
  const corner = building(k, { x0: -10, x1: -2.2, z0: 13.9, z1: 20.6, floors: 2, style: st.corner, doors: [["x+", 18.6], ["x-", 18.4]], windows: [["x+", 16.4, 1]], stairs: [{ side: "z-", from: -8.9, toward: "+" }], dress: [null, "home"], gaps: [["z-", -4, 2], ["z+", -6, 2.2], ["x-", 17, 2]], lit: 0.9 });
  const tall = building(k, { x0: 2.2, x1: 10, z0: 4.5, z1: 11.6, floors: 3, style: st.tall, doors: [["x-", 6], ["x+", 6.4], ["x-", 9.4, 1, { bare: true }], ["x-", 9.4, 2, { bare: true }], ["z+", 3.6, 2, { bare: true }], ["z-", 7, 2, { bare: true }]], windows: [["x-", 6.6, 2], ["z-", 4, 1]], stairs: [{ side: "x+", from: 10.6, toward: "-" }], dress: [null, "tavern", "office"], clear: [[2.4, 5, 8, 11.6]], lit: 0.9 });
  const end = building(k, { x0: 2.2, x1: 10, z0: 13.4, z1: 20.6, floors: 2, style: st.end, doors: [["x-", 15.2], ["x+", 18.6]], windows: [["x-", 18.4, 1]], stairs: [{ side: "z+", from: 3.6, toward: "+" }], dress: [null, "store"], gaps: [["z-", 3.6, 2.2], ["z+", 3.8, 2.2], ["x+", 16, 2]], lit: 0.9 });
  // the alley side is all signs already, so it only gets the damp. The passages get everything else
  const front = (b: Built, sides: Dir[], how: Weather) => weatherHouse(b, { sides, tags: 0, clutter: 0, bars: 0, coat: 0, grime: 1, streaks: 1, ...how }), back = (b: Built, sides: Dir[], how: Weather, keep: Keep[]) => weatherHouse(b, { sides, tags: 0.2, clutter: 1, pipes: 1, grime: 1, streaks: 1, coat: 0, ...how, keep });
  front(near, ["x+", "z-"], { brick: 0.8, cracks: 0.9 }); front(corner, ["x+", "z-"], { pipes: 1 }); front(tall, ["x-", "z-"], { cracks: 0.6 }); front(end, ["x-", "z+"], { cracks: 1, pipes: 0.8 });
  const shelf = (side: Dir, a: number, b: number): Keep => ({ side, at: (a + b) / 2, w: b - a, lo: 1.8, hi: 4.8 }); back(near, ["x-", "z+"], { brick: 0.7, cracks: 0.8 }, [shelf("x-", 5.2, 11.6)]); back(corner, ["x-", "z+"], { tags: 0.35 }, [{ side: "z+", at: -6, w: 2.6, lo: 4.6, hi: 5.6 }]); back(tall, ["x+", "z+"], { cracks: 0.7 }, [shelf("x+", 5.2, 7.6), { side: "z+", at: 3.6, w: 2.8, lo: 2.6, hi: 8.4 }]); back(end, ["x+", "z-"], { cracks: 1 }, [shelf("x+", 14, 17.4)]);
  return { near, corner, tall, end };
}

// ---------------------------------------------------------------- the railway
const ARCHES = [-11.5, 0, 11.5], WIDE = 4;
function viaduct(k: Kit) {
  const brick = paint("tanBrick", plan.by(0xb8a098, 0x9aa0ac)), stone = paint("blocks", 0xb0aca8), solid: Rect[] = around([-SIDE, SIDE, V0, V1], ARCHES.map((x): Rect => [x - WIDE / 2, x + WIDE / 2, V0 - 1, V1 + 1]));
  for (const [a, b, c, d] of solid) { k.slab(brick.surf, a, b, -0.4, 3.96, c, d, { bevel: 0, tint: brick.tint }); for (const [z, o] of [[V0, -1], [V1, 1]] as const) { const p = Math.min(z, z + o * 0.1), q = Math.max(z, z + o * 0.1); k.slab(stone.surf, a, b, 0, 0.5, p, q, { bevel: 0.02, tint: stone.tint }); } }
  k.slab(brick.surf, -SIDE, SIDE, 3.9, BED, V0, V1, { bevel: 0, tint: brick.tint, draw: { min: [0, 0.015, 0], max: [0, -0.035, 0] } }); k.slab(stone.surf, -SIDE, SIDE, BED - 0.42, BED - 0.12, V0 - 0.14, V1 + 0.14, { bevel: 0.03, tint: stone.tint });
  for (const x of ARCHES) for (const z of [V0 + 0.2, V1 - 0.2]) { k.arch(brick.surf, "x", z, x, WIDE, 2.5, 3.95, 0.4, 0, brick.tint); for (const f of [{ k, side: "z-", at: V0 }, { k, side: "z+", at: V1 }] as Face[]) for (let i = 0; i < 11; i++) { const a = (Math.PI * (i + 0.5)) / 11, h = 2.5 + Math.sin(a) * 1.74; if ((z < 25) === (f.side === "z-")) k.box(stone.surf, x + Math.cos(a) * 2.18, h - 0.16, f.at + (f.side === "z-" ? -0.02 : 0.02), 0.34, 0.5, 0.14, { roll: a - Math.PI / 2, solid: false, bevel: 0.015, tint: stone.tint }); } }
  for (const x of ARCHES) for (const z of [23.6, 27.2]) tubeLight(k, x, 3.9, z, 1.6, "z", plan.by(0xffd8b0, 0xc8dcff), 20);
  seen(k, (g) => { const says = plan.by([["GIG", "TONIGHT"], ["LOST CAT", "VERY LOST"], ["MIME ACT", "SOLD OUT"], ["JAZZ", "SORRY"]], [["GIG", "LAST NIGHT"], ["FREE HATS", "NOT FREE"], ["LOST DOG", "FOUND CAT"], ["TWO SHOWS", "ONE ACT"]]); bills(g, "x+", -2, [23.9, 24.55, 26.6], says); bills(g, "x-", 2, [24.3, 25.7, 26.3, 27.8], says.slice(1)); bills(g, "x-", -9.5, [23.2, 25.4, 26.1], says.slice(2)); bills(g, "x+", 9.5, [24.8, 27, 27.7], says); });
  // a hundred years of soot
  const kept: Gap[] = [-5.7, -3.9, 3.9, 5.9].map((at) => ({ at, w: 3.2, lo: 0, hi: 3.5 })); for (const [side, at] of [["z-", V0], ["z+", V1]] as const) for (const [from, to] of [[-SIDE, -13.7], [-9.3, -2.2], [2.2, 9.3], [13.7, SIDE]] as const) weather({ k, side, at }, { from, to, y0: 0.5, y1: 3.96, wall: brick, gaps: kept.filter((g) => side === "z-" ? Math.abs(g.at) > 5 : Math.abs(g.at) < 5), streaks: 1, grime: 0.8, cracks: 1, tags: 0.25, above: 1.8, clutter: side === "z+" ? 0.5 : 0, pipes: 0.6 });
  // platforms either side of the line, and the parapets
  const top = paint("concrete", 0xb8bcc4); k.slab(top.surf, -SIDE, SIDE, BED, DECK, V0, 24.2, { bevel: 0, tint: top.tint }); k.slab(top.surf, -SIDE, SIDE, BED, DECK, 27.5, V1, { bevel: 0, tint: top.tint }); for (const z of [23.95, 27.62]) k.slab("limewash", -SIDE, SIDE, DECK, DECK + 0.012, z, z + 0.2, { solid: false, bevel: 0, tint: 0xe8c048 });
  k.wall(brick.surf, "x", V0 + 0.15, -SIDE, SIDE, DECK, DECK + 0.85, 0.3, [{ at: -6, w: 2.2, h: 2 }, { at: 3.8, w: 2.2, h: 2 }], { tint: brick.tint }); k.wall(brick.surf, "x", V1 - 0.15, -SIDE, SIDE, DECK, DECK + 0.85, 0.3, [{ at: -6.9, w: 2, h: 2 }, { at: 6.9, w: 2, h: 2 }], { tint: brick.tint });
  for (const [a, b] of [[-SIDE, -7.1], [-4.9, 2.7], [4.9, SIDE]] as const) k.slab(stone.surf, a, b, DECK + 0.85, DECK + 0.96, V0 - 0.05, V0 + 0.35, { tint: stone.tint }); for (const [a, b] of [[-SIDE, -7.9], [-5.9, 5.9], [7.9, SIDE]] as const) k.slab(stone.surf, a, b, DECK + 0.85, DECK + 0.96, V1 - 0.35, V1 + 0.05, { tint: stone.tint });
  track(k, [-SIDE, BED, 25.85], [SIDE, BED, 25.85]); coach(k, [2.4, BED, 25.85], Math.PI / 2, { tint: plan.by(0xb83a34, 0x2a6a80), cream: plan.by(0xf0e0c4, 0xe0e8e8), lit: true });
  // planks to the roofs, and two stairs up from the yard
  for (const x of [-6, 3.8]) { landing(k, x - 1, x + 1, DECK, 20.6, V0 + 0.02, { kind: "steel", rails: ["x0", "x1"] }); } for (const s of [-1, 1] as const) { const [hx] = stairs(k, s * 15.4, 0, 29.9, s < 0 ? "x+" : "x-", 1.6, DECK, { kind: "iron", rails: [s], rail: "iron" }); const [a, b] = [Math.min(hx, hx - s * 1.6), Math.max(hx, hx - s * 1.6)]; landing(k, a, b, DECK, V1 - 0.02, 30.7, { rails: ["z1", s < 0 ? "x1" : "x0"], legs: 0 }); }
  // what a station has
  for (const x of [-14.6, -8.6]) { for (const e of [-1, 1]) pole(k, paint("enamel", 0x4a5058), [x + e * 0.0, DECK, 22.6], [x, DECK + 2.9, 22.6], 0.06, true); } k.slab("zinc", -16.4, -7, DECK + 2.9, DECK + 3.02, 22, 24, { tint: 0x9aa0a8, bevel: 0.02 }); for (const x of [-14, -9.4]) tubeLight(k, x, DECK + 2.9, 23, 1.6, "x", 0xe0ecff, 14); instead(k, () => item(k, "bench", -11.6, DECK, 22.16, 0), (g) => kiosk(g, at([-11.6, DECK, 22.57]), luck([-11.6, DECK, 22.16], 34)));
  neon({ k, side: "z-", at: 22 }, plan.by("LAST TRAIN", "NO TRAIN"), -11.7, DECK + 1.9, 0.5, plan.by("rose", "teal"), { power: 10, back: true, hung: 0.12 }); vending({ k, side: "z+", at: 22.1 }, 12.6, DECK, plan.by(0xc83a34, 0x3a6fa0)); for (const x of [-17.4, 15.6]) { k.box("enamel", x, DECK, 28.3, 0.3, 1.2, 0.3, { tint: 0x6a7078 }); }
  for (const x of [-15.5, 15.5]) { pole(k, paint("enamel", 0x5a6068), [x, BED, 27.9], [x, BED + 6.4, 27.9], 0.09, true); pole(k, paint("enamel", 0x5a6068), [x, BED + 6, 27.9], [x, BED + 6, 24.2], 0.06); } for (const z of [25.3, 26.4]) k.cable([-SIDE, BED + 5.7, z], [SIDE, BED + 5.7, z], 0.1, 0.012);
}

// ---------------------------------------------------------------- the far sides of the two passages
function outer(k: Kit, st: ReturnType<typeof skins>) {
  const old = (b: Built, how: Weather = {}) => weatherHouse(b, { sides: ["x-", "x+"], tags: 0.25, clutter: 0.9, pipes: 1, grime: 1, streaks: 1, coat: 0, cracks: 0.8, brick: 0.7, keep: [{ side: "x+", at: 8.4, w: 1.4, lo: 2.4, hi: 5.4 }, { side: "x+", at: 16.6, w: 4, lo: 2.5, hi: 3.5 }, { side: "x-", at: 12.4, w: 1.4, lo: 2.4, hi: 5.6 }, { side: "x-", at: 6.6, w: 4, lo: 2.5, hi: 3.5 }], ...how });
  const f = ["x-", "x+", "z-", "z+"] as const; old(mass(k, { x0: -SIDE, x1: -13, z0: 4, z1: 13.4, floors: 3, style: { ...st.end, arch: false, wall: paint("corrugated", plan.by(0xc09478, 0x688c98)) }, faces: [...f], blank: ["x-"], doors: [["x+", 6.2], ["x+", 10.6]], lit: 0.6 })); old(mass(k, { x0: -SIDE, x1: -13, z0: 13.4, z1: V0, floors: 2, style: st.tall, faces: ["x+", "z-", "z+"], doors: [["x+", 19.6]], gaps: [["x+", 17, 2.4]], lit: 0.6 }));
  old(mass(k, { x0: 13, x1: SIDE, z0: 3, z1: 12.4, floors: 2, style: { ...st.corner, crown: undefined, roof: { kind: "gable", m: paint("zinc", plan.by(0xc89888, 0x88a8b0)), pitch: 0.38, over: 0.24 } }, ridge: "z", faces: [...f], blank: ["x+"], doors: [["x-", 9.6]], lit: 0.6 })); old(mass(k, { x0: 13, x1: SIDE, z0: 12.4, z1: V0, floors: 2, style: st.near, faces: ["x-", "z-", "z+"], doors: [["x-", 14.4], ["x-", 20]], gaps: [["x-", 16, 2.4], ["z-", 15, 2]], bare: ["z-"], lit: 0.6 }));
  // the pocket beside the crossing: a shrine the width of a cupboard, and somebody's scooters
  k.slab("oldBrick", -SIDE, -SIDE + 0.3, 0, 4.2, -3, 4, { bevel: 0, tint: 0xa89890 }); k.slab("castle", -17.6, -15.8, 0, 0.5, -0.4, 1.8, { tint: 0xa8a8a4 }); instead(k, () => { for (const z of [-0.2, 1.6]) k.cyl("wood", -15.9, 0.5, z, 0.08, 0.07, 2, 8, { tint: plan.by(0xc8483a, 0x3a5a78) }); k.slab("wood", -16, -15.8, 2.4, 2.56, -0.7, 2.1, { tint: plan.by(0xc8483a, 0x3a5a78) }); k.box("wood", -17, 0.5, 0.7, 0.8, 1.2, 0.9, { tint: 0x8a6a50 }); k.box("winWarm", -16.59, 0.8, 0.7, 0.02, 0.6, 0.6, { solid: false, bevel: 0 }); k.slab("slate", -17.6, -16.3, 1.7, 1.84, 0, 1.4, { tint: 0x8a96a0 }); }, (g) => shrine(g, plan.by(0xc8483a, 0x3a5a78))); k.lamp([-15.2, 1.5, 0.7], 0xffb060, 10, 7);
  vending({ k, side: "x+", at: -SIDE + 0.3 }, 3, 0, plan.by(0xe0e4e8, 0xc83a34)); vending({ k, side: "x+", at: -SIDE + 0.3 }, -1.9, 0, plan.by(0x3a6fa0, 0xe8b838));
}

// ---------------------------------------------------------------- everything that crosses overhead
function over(k: Kit) {
  // upstairs to upstairs, and the near roof to the third floor
  for (const [y, w] of [[F, 1.5], [DECK, 1.5]] as const) { landing(k, -2.24, 2.24, y + 0.004, 9.4 - w / 2, 9.4 + w / 2, { kind: y === F ? "wood" : "steel", rails: ["z0", "z1"] }); for (const e of [-1, 1]) beam(k, paint("enamel", 0x4a5058), [e * 2.18, y - 1, 9.4], [e * 1.1, y - 0.16, 9.4], 0.07); }
  // the tall bar to the end roof: a jump, with a plate to land on
  landing(k, 2.5, 4.7, DECK, 11.6, 12.2, { rails: ["x0", "x1"] }); takeoff(k, [2.6, 12.16], [4.6, 12.16], DECK); takeoff(k, [2.6, 13.45], [4.6, 13.45], DECK); takeoff(k, [-5, 11.95], [-3, 11.95], DECK); takeoff(k, [-5, 13.95], [-3, 13.95], DECK);
  // over the passages
  takeoff(k, [-9.95, 16.1], [-9.95, 17.9], DECK); takeoff(k, [-13.05, 16], [-13.05, 18], DECK); takeoff(k, [9.95, 15.1], [9.95, 16.9], DECK); takeoff(k, [13.05, 15], [13.05, 17], DECK);
  // the gantry across the crossing. It lands on their third floor
  catwalk(k, [[-7, DECK, 5.05], [-7, DECK, -4.45]], 1.5, { kind: "steel" }); for (const s of [-1, 1]) for (const z of [2.4, -2.4]) { k.box("enamel", -7 + s * 0.68, 0, z, 0.16, DECK - 0.15, 0.16, { tint: 0x4a5058 }); } for (const z of [2.4, -2.4]) { beam(k, paint("enamel", 0x4a5058), [-7.68, 3.2, z], [-6.32, DECK - 0.3, z], 0.07); beam(k, paint("enamel", 0x4a5058), [-6.32, 3.2, z], [-7.68, DECK - 0.3, z], 0.07); }
  neon({ k, side: "x+", at: -6.2 }, plan.by("OPEN LATE", "OPEN LATER"), 0, DECK - 1.05, 0.56, plan.by("amber", "teal"), { power: 18, back: true }); neon({ k, side: "x-", at: -7.8 }, plan.by("NO SINGING", "PLEASE SING"), 0, DECK - 1.05, 0.5, plan.by("rose", "blue"), { power: 14, back: true });
  // ledges to come up by: an awning over every door, a shelf over those
  const west: Face = { k, side: "x+", at: -2.2 }, east: Face = { k, side: "x-", at: 2.2 }; ledge(west, 14.6, 17.6, F - 0.05, 0.62); ledge(east, 16.8, 20, F - 0.05, 0.62); ledge({ k, side: "x-", at: -10 }, 7.8, 11.4, F - 0.05, 0.7); ledge({ k, side: "x+", at: 10 }, 14.2, 17.2, F - 0.05, 0.7); ledge({ k, side: "z-", at: 4.5 }, 2.6, 5.4, F - 0.05, 0.7);
  for (const [x, z] of [[-1.85, 17.2], [1.85, 19.7], [-10.4, 11.1], [10.4, 14.5]] as const) k.prop("planter_pot_clay", x, F - 0.05, z, z, 0.8);
  // wires
  for (let i = 0; i < 9; i++) { const z = 5 + i * 1.9 + k.rand(-0.4, 0.4); k.cable([-2.2, k.rand(3.4, 5.2), z], [2.2, k.rand(3.4, 5.2), z + k.rand(-1.4, 1.4)], k.rand(0.1, 0.4), 0.014); } for (let i = 0; i < 4; i++) { k.cable([-13, k.rand(3.6, 5.2), 7 + i * 4], [-10, k.rand(3.8, 5.2), 8 + i * 3.6], 0.2, 0.014); k.cable([13, k.rand(3.6, 5.2), 6 + i * 4], [10, k.rand(3.8, 5.2), 7 + i * 3.6], 0.2, 0.014); }
}

// ---------------------------------------------------------------- signs
function signs(k: Kit) {
  const west: Face = { k, side: "x+", at: -2.2 }, east: Face = { k, side: "x-", at: 2.2 }, own = plan.by("rose", "teal") as "rose" | "teal", other = plan.by("amber", "blue") as "amber" | "blue";
  awning(west, 7, 2, 2.75, canvas()); awning(west, 18.6, 2, 2.75, canvas()); awning(east, 6, 2, 2.75, canvas()); awning(east, 15.2, 2, 2.75, canvas()); awning({ k, side: "x-", at: -10 }, 6.4, 1.9, 2.75, canvas()); awning({ k, side: "x+", at: 10 }, 6.4, 1.9, 2.75, canvas());
  blade(west, 5.6, 3.2, plan.by("RAMEN", "OYSTER"), own, { lit: true }); blade(west, 14.4, 3.1, plan.by("GIN", "TEA"), other, {}); blade(east, 11.2, 3.1, plan.by("SOUP", "SOFT"), other, { lit: true }); blade(east, 13.8, 3.0, plan.by("CLUB", "KARAOKE").replace("CLUB", "DARTS"), own, {}); blade(west, 20.2, 3.1, plan.by("HOTEL", "HOTEL"), other, { lit: true, size: 0.36 });
  neon(west, plan.by("ONE MORE", "ONE LESS"), 9.4 + 1.8, 1.55, 0.26, other, { power: 6 }); neon(east, plan.by("TINY PLACE", "TINIER PLACE"), 18.1, 2.36, 0.2, own, { power: 7, drawn: [0.3, 0.02, 0.6, 0.22] }); neon({ k, side: "z-", at: 5 }, plan.by("STANDING ONLY", "LEANING ONLY"), -6.1, 2.95, 0.34, own, { power: 14, drawn: [0.33, 0, 0, 0.34] }); neon({ k, side: "z-", at: 4.5 }, plan.by("THE LAST DROP", "THE FIRST DROP"), 6.6, 2.0, 0.36, other, { power: 14, drawn: [1.1, 0.05, 0, 0.32] });
  // under the arches, facing the bars and facing home
  for (const [side, at] of [["z-", V0], ["z+", V1]] as const) { const f: Face = { k, side, at }; neon(f, plan.by("SAUNA", "ARCADE"), side === "z-" ? 6 : -3.9, 2.7, 0.44, own, { power: 8 }); neon(f, plan.by("PAWN", "KEYS CUT"), side === "z-" ? -5.6 : 3.9, 2.7, 0.44, other, { power: 12 }); for (const x of side === "z-" ? [-5.7, 5.9] : [-3.9, 3.9]) { on(f, "shutter", x, 0, 0.05, 2.8, 2.4, 0.08, { tint: 0x8a96a0 }); seen(k, (g) => shutter(g, { ...f, k: g }, x, 2.8, 2.4)); } }
  // down the passages
  blade({ k, side: "x+", at: -13 }, 8.4, 2.9, plan.by("DVD", "VHS"), own, { size: 0.36 }); neon({ k, side: "x+", at: -13 }, plan.by("CASH ONLY", "NO CASH"), 16.6, 2.75, 0.34, other, { power: 11 }); blade({ k, side: "x-", at: 13 }, 12.4, 2.9, plan.by("UDON", "CURRY"), other, { lit: true, size: 0.36 }); neon({ k, side: "x-", at: 13 }, plan.by("COAT CHECK", "HAT CHECK"), 6.6, 2.75, 0.34, own, { power: 11 }); neon({ k, side: "x+", at: 10 }, plan.by("SMALL PLATES", "SMALLER PLATES"), 11, 2.7, 0.24, other, { power: 8 }); neon({ k, side: "x-", at: -10 }, plan.by("MIND YOUR HEAD", "MIND YOUR FEET"), 10, 2.0, 0.22, own, { power: 7 });
  capsules(k, [-15.6, 4], plan.by(0xe8dcc8, 0xc8d8dc)); roofBar(k, -5.4, -1.9, 17, 20.3, DECK, canvas()); hangingRoom({ k, side: "z-", at: 5 }, -8.95, 1.7, F + 0.1, 2.2, 0.85, plan.by(0xe0b890, 0x90b0bc));
  // on the roof of the tall one, for everybody to steer by
  neon({ k, side: "z-", at: 5.3 }, plan.by("HOTEL PALMS", "HOTEL OSLO"), 6.1, DECK + F + 0.75, 0.8, own, { power: 24 }); for (const x of [3.4, 8.8]) beam(k, paint("enamel", 0x4a5058), [x, DECK + F, 6.6], [x, DECK + F + 2, 5.4], 0.08); k.slab("enamel", 2.6, 9.6, DECK + F + 0.6, DECK + F + 2.3, 5.3, 5.4, { tint: 0x2a2e36, bevel: 0 }); seen(k, (g) => { const s = at([6.1, DECK + F + 0.6, 5.4]); for (const y of [0.06, 0.82, 1.58]) block(g, s, 0, y, 0.03, 7, 0.06, 0.06, 0x5a6068, { part: "metal", skip: "z-" }); for (let i = 0; i < 9; i++) block(g, s, -3.44 + i * 0.86, 0, 0.018, 0.045, 1.7, 0.036, 0x444a52, { part: "metal", skip: "z-y-" }); for (const x of [-1.7, 1.1]) { block(g, s, x, 0.3, 0.08, 0.42, 0.26, 0.16, 0x8a9094, { skip: "z-" }); block(g, s, x, 0.36, 0.161, 0.2, 0.1, 0.002, 0xe8c040, { skip: "z-x+x-" }); } });
}

// ---------------------------------------------------------------- what's been left out in the rain
function clutter(k: Kit) {
  const alley = (s: -1 | 1): Face => ({ k, side: s < 0 ? "x+" : "x-", at: s * 2.2 });
  vending(alley(-1), 13.1 + 1.6, 0, plan.by(0xd8dce0, 0x3a6fa0)); vending(alley(1), 20, 0, plan.by(0xc83a34, 0x3f8f5a)); empties(k, -1.85, 0, 11.4, 0.1, 4); empties(k, 1.85, 0, 8.2, -0.1, 3); empties(k, 1.85, 0, 16.6, 0.1, 4); barrels(k, [-1.7, 0, 20.7], 2); for (const z of [16.6, 17]) k.prop("trashbag", -1.7, 0, z, z * 3);
  // stools and an upturned crate outside; a sandwich board
  for (const [x, z] of [[1.6, 7.5], [1.5, 4.9], [-1.6, 8.3]] as const) stool(k, x, 0, z, plan.by(0xc83c34, 0x2f7f8c)); instead(k, () => { for (const e of [-1, 1]) k.box("wood", -1.2, 0, 4.9 + e * 0.16, 0.55, 0.9, 0.04, { pitch: e * -0.2, tint: 0x3a3430, solid: e > 0 }); }, (g) => sandwich(g, at([-1.2, 0, 4.9]), plan.by(["SOUP", "AND SAD", "SONGS"], ["NO SOUP", "NO REFUNDS", "NO SONGS"]), (t, u, v, size, put, n, tint) => chalk(g, t, u, v, size, put, n, tint)));
  // passages
  item(k, "crates", -12.95, 0, 14.2, Math.PI / 2); empties(k, -10.4, 0, 13.2, 0.2, 5); k.prop("exterior_aircon_unit", -13 + 0.7, 2.2, 12.4, Math.PI / 2, 0.8); lowWall(k, [-13, 3.4], [-11.4, 3.4], 0, 0.95, paint("blocks", 0x9a9ea4)); vending({ k, side: "x+", at: -13 }, 17.8 + 3.2, 0, 0xe8b838); k.prop("metal_trash_can", -10.6, 0, 20.2, 0.4); k.prop("trashbag", -10.5, 0, 16.4, 1); k.prop("trashbag", -10.8, 0, 16.9, 2);
  item(k, "crates", 12.95, 0, 18, -Math.PI / 2); empties(k, 10.4, 0, 12.6, 0.2, 5); k.prop("small_lpg_tank", 10.4, 0, 9.4, 0); k.prop("small_lpg_tank", 10.4, 0, 9.9, 1); lowWall(k, [11.4, 2.6], [13, 2.6], 0, 0.95, paint("blocks", 0x9a9ea4)); k.prop("hand_truck", 12.6, 0, 11.4, 1.8); pipes(k, [[10.2, 0.2, 12.9], [10.2, 5.2, 12.9]], 0.07, { n: 2 }); pipes(k, [[-10.2, 0.2, 12.7], [-10.2, 5.2, 12.7]], 0.07, { n: 2 });
  // the crossing
  empties(k, -9, 0, 3.6, 0.3, 3); empties(k, -8.5, 0, 3.9, 0.9, 2); barrels(k, [9.2, 0, 3.5], 3); k.prop("concrete_road_barrier", 9.4, 0, 0.4, Math.PI / 2 + 0.1); k.prop("wooden_table_02", -5.2, 0, 3.2, 0.2); seen(k, (g) => { const l = luck([-5.2, 0.8, 3.2], 25), t = at([-5.2, 0.802, 3.2], 0.2); drink(g, t.put([-0.3, 0, -0.14]), l); drink(g, t.put([0.34, 0, 0.1]), l); ashtray(g, on2(t, [0.05, 0, -0.05]), l); nuts(g, on2(t, [-0.02, 0, 0.16]), l); }); for (const [x, z] of [[-5.9, 2.5], [-4.3, 2.5], [-5.2, 4.2]] as const) stool(k, x, 0, z, plan.by(0xc83c34, 0x2f7f8c));
  // the yard where the shift begins
  k.prop("covered_car", 13.6, 0, 32.6, 1.5); k.prop("covered_car", -14.4, 0, 33, 1.64); empties(k, -5.9, 0, 29.4, 0, 5); empties(k, -5.4, 0, 29.5, 0.2, 3); item(k, "crates", 4.4, 0, 34.4, Math.PI); barrels(k, [8.8, 0, 33.9], 4); vending({ k, side: "z-", at: 34.7 }, 0, 0, plan.by(0xc83a34, 0x3a6fa0)); vending({ k, side: "z-", at: 34.7 }, 1.1, 0, 0xe0e4e8); k.prop("street_rat", 3, 0, 33.6, 0.5);
  const w = paint("tanBrick", plan.by(0xb0a098, 0x98a0ac)); k.slab(w.surf, -SIDE, SIDE, -0.4, 4.4, END - 0.3, END, { bevel: 0, tint: w.tint }); for (const s of [-1, 1]) k.slab(w.surf, s * (SIDE - 0.3), s * SIDE, -0.4, 4.4, V1, END, { bevel: 0, tint: w.tint }); weather({ k, side: "z-", at: END - 0.3 }, { from: -17.6, to: 17.6, y0: 0, y1: 4.4, wall: w, streaks: 1, grime: 1, cracks: 0.8, tags: 0.15, clutter: 0, gaps: [{ at: -5.6, w: 5, lo: 2, hi: 3.4 }, { at: 6.8, w: 2, lo: 1.4, hi: 3.2 }, { at: 0.5, w: 3, lo: 0, hi: 2 }] }); neon({ k, side: "z-", at: END - 0.3 }, plan.by("GO HOME", "GOODNIGHT"), -5.6, 2.3, 0.6, plan.by("rose", "teal"), { power: 22 }); poster({ k, side: "z-", at: END - 0.3 }, "moth", 6.8, 2.2, 0.6); k.lamp([-11, 3, 32], 0xffc890, 34, 13); k.lamp([10, 3, 32], 0xffc890, 34, 13); for (const x of [-11, 10]) { on({ k, side: "z-", at: END - 0.3 }, "enamel", x, 3.3, 0.35, 0.1, 0.08, 0.7, { tint: 0x5a6068 }); on({ k, side: "z-", at: END - 0.3 }, "lampWarm", x, 3.18, 0.7, 0.3, 0.1, 0.3); }
  // up top
  tank(k, -8.6, DECK, 19.2, { r: 0.8, high: 1.5, legs: 0.7 }); tank(k, 8.6, DECK, 19, { r: 0.8, high: 1.5, legs: 0.7, steel: true }); aerial(k, -3, DECK, 14.6, 3); aerial(k, 9.4, DECK, 14, 3.4, 1.1); for (const [x, z] of [[-3.2, 6], [-8.8, 7.2]] as const) instead(k, () => { k.box("enamel", x, DECK, z, 0.9, 0.95, 0.5, { tint: 0xb0b8bc }); k.cyl("rubber", x, DECK + 0.4, z - 0.26, 0.3, 0.3, 0.03, 14, { solid: false, pitch: Math.PI / 2 }); }, (g) => cooler(g, at([x, DECK, z], Math.PI), 0.9, 0.95, 0.5, 0xb8bcb8, luck([x, DECK, z], 35)));
  const box = (x: number, z: number, w: number, d: number, yaw: number) => instead(k, () => k.box("enamel", x, DECK, z, w, 1, d, { tint: 0xa8b0b4 }), (g) => cooler(g, at([x, DECK, z], yaw), yaw % Math.PI ? d : w, 1, yaw % Math.PI ? w : d, 0xa8aeb0, luck([x, DECK, z], 35))); box(7.6, 15.4, 1.8, 1, Math.PI); empties(k, -8.55, DECK, 16.2, 0.04, 3); empties(k, 4.1, DECK, 18.5, 0.1, 3); box(-15.6, 19, 1.4, 1.6, Math.PI / 2); box(16, 18.6, 1.4, 1.4, -Math.PI / 2);
}
/** Four bars. A counter, bottles behind it, stools in front and hardly room for anybody. */
function insides(k: Kit) {
  const one = (x0: number, x1: number, z: number, back: -1 | 1, hue: number, /* which stool somebody got up from */ odd = -1, /* how far the shelves have to stand out from the side of a stair */ off = 0) => { let n = 0; const f = z + back * 1.15, F = f - back * off; k.slab("wood", x0, x1, 0.012, 1.02, z - 0.24, z + 0.24, { tint: 0x9a6248 }); k.slab("woodLight", x0 - 0.05, x1 + 0.05, 1.02, 1.08, z - 0.3, z + 0.3, { tint: 0xb88060, bevel: 0.015 }); for (let x = x0 + 0.4; x < x1; x += 0.75) stool(k, x, 0.012, z - back * 0.62, hue, odd === n++ ? { shift: [0.12, -back * 0.26] } : {});
    for (const y of [1.2, 1.62, 2.04]) { const plank = (k: Kit, f: number) => k.slab("wood", x0, x1, y, y + 0.04, f - 0.14, f + 0.14, { solid: false, bevel: 0, tint: 0x8a5a44 }); instead(k, () => plank(k, f), (g) => plank(g, F)); for (let x = x0 + 0.12; x < x1 - 0.05; x += 0.17) { const h = k.rand(0.2, 0.3); instead(k, () => k.cyl("glass", x, y + 0.04, f, 0.038, 0.03, h, 7, { solid: false }), (g) => bottleAt(g, [x, y + 0.04, F], back > 0 ? Math.PI : 0, h)); } } const yaw = back > 0 ? Math.PI : 0, mid = (x0 + x1) / 2; instead(k, () => k.slab("winDim", x0, x1, 1.16, 2.4, f + back * 0.15, f + back * 0.17, { solid: false, bevel: 0 }), (g) => { backbar(g, at([mid, 0.012, F], yaw), x1 - x0, [1.2, 1.62, 2.04], luck([mid, 0, f], 21)); counter(g, at([mid, 0, z], yaw), x1 - x0, luck([mid, 0, z], 22)); });
    for (const x of [x0 + 0.8, x1 - 0.8]) instead(k, () => { k.cyl("enamel", x, 1.9, z, 0.2, 0.06, 0.16, 12, { solid: false, tint: hue }); k.cyl("lampWarm", x, 1.88, z, 0.07, 0.06, 0.05, 8, { solid: false }); k.cyl("rubber", x, 2.05, z, 0.01, 0.01, 0.5, 5, { solid: false }); }, (g) => hung(g, [x, 2.55, z], () => pendant(g, [x, 1.86, z], 0.69, hue), SHADE)); k.lamp([(x0 + x1) / 2, 1.5, z - back * 1.2], 0xffb070, 20, 8); };
  const red = plan.by(0xc83c34, 0x2f7f8c); one(-8.2, -4.6, 9.2, 1, red, -1, 0.13); one(-8.2, -4.6, 17, -1, red); one(3.9, 7.4, 9.4, 1, red); one(4, 8, 17, 1, red, 1);
  seen(k, (g) => rooms(g, F, DECK, (a, b) => plan.by(a, b)));
}

/** The smallest bar of all, in the middle of the crossing, with the biggest sign. */
function crossing(k: Kit) {
  const R = 1.55; for (const s of [-1, 1]) for (const [x, z] of [[s * R, R], [s * R, -R]] as const) k.box("wood", x, 0, z, 0.16, 2.9, 0.16, { tint: 0x7a4a3c }); for (const s of [-1, 1]) { k.slab("wood", -R, R, 0, 1.02, s * R - 0.12, s * R + 0.12, { tint: 0x9a5a48 }); k.slab("woodLight", -R - 0.1, R + 0.1, 1.02, 1.08, s * R - 0.28, s * R + 0.28, { tint: 0xc08a68, bevel: 0.015 }); k.slab("wood", s * R - 0.12, s * R + 0.12, 0, 1.02, -R, R, { tint: 0x9a5a48 }); for (const x of [-0.9, 0, 0.9]) stool(k, x, 0, s * (R + 0.65), s > 0 ? 0xc83c34 : 0x2f7f8c); }
  k.box("wood", 0, 0, 0, 1.1, 2.86, 1.1, { tint: 0x5a3a34 }); for (const s of [-1, 1]) for (const y of [1.2, 1.7, 2.2]) for (let i = 0; i < 6; i++) { const x = -0.42 + i * 0.17; instead(k, () => k.cyl("glass", x, y, s * 0.66, 0.04, 0.03, 0.26, 7, { solid: false }), (g) => bottleAt(g, [x, y, s * 0.66], s > 0 ? 0 : Math.PI, 0.26)); if (!i) k.slab("wood", -0.55, 0.55, y - 0.04, y, s * 0.54 - 0.02, s * 0.54 + s * 0.26 + 0.02, { solid: false, bevel: 0, tint: 0x8a5a44 }); }
  seen(k, (g) => { for (const s of [-1, 1]) { const l = luck([0, 1, s * R], 23), top = (x: number, z: number, yaw = 0) => at([x, 1.081, s * R + s * z], (s > 0 ? 0 : Math.PI) + yaw); taps(g, top(s * 0.35, -0.12), l); towel(g, top(-s * 0.55, 0.28, 0.05), l); for (const x of [-1.05, -0.1, 0.85]) if (l.one(5)) nuts(g, top(x, 0.12), l); else drink(g, [x + l(-0.1, 0.1), 1.081, s * R + s * l(0.1, 0.2)], l); } });
  seen(k, (g) => { for (const s of [-1, 1]) { const q = at([s * 0.554, 0, 0], (s * Math.PI) / 2), n = q.way([0, 0, 1]), l = luck([s, 1, 0], 24), P = (z: number) => (a: number, b: number) => q.put([a, b, z]); block(g, q, 0, 1.22, 0.012, 0.92, 1.02, 0.024, 0x7a4a30, { part: "gloss", skip: "z-" }); block(g, q, 0, 1.26, 0.022, 0.84, 0.94, 0.008, 0x1c2422, { part: "matt", skip: "z-" }); chalk(g, "DRINKS", 0, 2.04, 0.1, P(0.028), n, 0xf0e8d8); (s > 0 ? [["WET", "3"], ["WETTER", "4"], ["BEIGE", "2"], ["REGRET", "9"], ["WATER", "12"]] : [["COLD", "3"], ["WARM", "3"], ["BROWN", "4"], ["THE USUAL", "7"], ["AIR", "1"]]).forEach(([a, b], i) => { const v = 1.86 - i * 0.12; chalk(g, a!, -0.36 + a!.length * 0.0285, v, 0.058, P(0.028), n, i === 3 ? 0xf0a878 : 0xd8e0d8); chalk(g, b!, 0.32, v, 0.058, P(0.028), n, 0xf0d078); }); bill(g, on2(q, [0.02, 0.52, 0.004], 0, 0, 0.04), s > 0 ? ["NO TABS", "ASK DAVE"] : ["NO TABS", "NO DAVE"], l, 0.4); } });
  k.slab("zinc", -2.1, 2.1, 2.86, 3, -2.1, 2.1, { tint: 0x8a9096, bevel: 0.03 }); for (const side of ["x-", "x+", "z-", "z+"] as const) neon({ k, side, at: side[1] === "+" ? 1.98 : -1.98 }, "LAST ORDERS", 0, 2.5, 0.27, side[0] === "x" ? "amber" : "rose", { power: 9 }); k.lamp([0, 1.7, 1.2], 0xffb070, 12, 6); k.lamp([0, 1.7, -1.2], 0xffb070, 12, 6);
  glass(k, 0, 3, 0, 0.5);
}
function middle(k: Kit) {
  snug(k, () => crossing(k));
  for (const s of [-1, 1]) { k.slab("asphalt", s * SIDE, s * 220, -0.6, -0.1, -220, 220, { bevel: 0, solid: false, tint: 0x8a8e98 }); k.slab("asphalt", -SIDE, SIDE, -0.6, -0.1, s * END, s * 220, { bevel: 0, solid: false, tint: 0x8a8e98 }); }
  distant(k, ...INSIDE, () => skyline(k, { clear: [-SIDE - 1, SIDE + 1, -END - 1, END + 1], deep: 60, count: 110, high: [9, 26], size: [8, 15], roof: "flat", lit: 0.42, paints: [paint("concrete", 0x8a90a0), paint("tanBrick", 0x9a8c90), paint("whiteTile", 0x8a98a8), paint("oldBrick", 0x9a8890)] }));
  for (const s of [-1, 1]) { k.clip(Math.min(s * (SIDE + 0.02), s * (SIDE + 3)), Math.max(s * (SIDE + 0.02), s * (SIDE + 3)), -1, 27, -END - 3, END + 3); k.clip(-SIDE - 3, SIDE + 3, -1, 27, Math.min(s * (END + 0.02), s * (END + 3)), Math.max(s * (END + 0.02), s * (END + 3))); } k.clip(-SIDE - 3, SIDE + 3, 26, 27, -END - 3, END + 3);
}

// ---------------------------------------------------------------- bots
function fights(b: Bars) {
  const far = { marksman: true }; for (const h of [b.near, b.tall]) { plan.guard(h.windows[1]!); plan.guard(h.doors[0]!); } plan.guard(b.tall.windows[2]!);
  plan.line([-16, V0], [10, V0], DECK, [0, -1], 4, far); plan.row(DECK, {}, [-8.4, 8.6, -7.6, 5.8], [-3.4, 8, -3.4, 5.8], [-4.4, 18.4, -3, 17.6], [6.4, 18, 3, 16.6]);
  // out of the doors of the far bars, far enough to look down the alley and the passages
  plan.row(0, {}, [-3.6, 18.6, -1.2, 18.4], [3.6, 15.2, 1.2, 15.2], [-8.6, 18.4, -11.4, 18.2], [8.6, 18.6, 11.4, 18.4]);
  plan.row(0, {}, [-7, 3.8, -4.4, 1.2], [6.6, 3.6, 4, 2.4], [-12.4, 5, -12.2, 2.6], [12.4, 3.8, 12.2, 1.8], [-1.6, 13.2, -0.4, 12], [1.7, 21, 0.6, 20.4], [-11, 21, -11.4, 19], [11, 20.8, 11.4, 19.4], [-2.6, 30, -0.8, 29.4]);
}
const across = (l: V3[]): V3[] => [...l, ...l.map((p) => plan.twinOf(p)).reverse()];
const lastorders: MapPlan = {
  id: "lastorders", sound: { music: "annex", bed: "rooftops" }, look: { ...MOODS.neonNight.look, wind: [0.8, 0.5] }, sky: { ...MOODS.neonNight.sky, sunAzimuth: 1.9, sunColor: [0.7, 0.65, 1.3], skyScale: 0.4 }, weather: { rain: 0.55, wind: [0.8, 0.5] },
  bounds: { min: [-18, -1.5, -35], max: [18, 14, 35] }, wide: { cell: 0.5, roof: 9, reach: 1 }, uniform: { enemy: 0xe8c8b0, friend: 0x3a9aa8 },
  lanes: plan.lanes(
    across([[2, 0, 32.6], [0, 0, 29.6], [0, 0, 21], [0, 0, 13], [0.6, 0, 5], [3.4, 0, 2.6]]),
    across([[-9, 0, 32.4], [-11.5, 0, 29.6], [-11.5, 0, 21], [-11.5, 0, 13], [-11.7, 0, 5], [-10, 0, 1]]),
    across([[-13, 0, 31.8], [-15.9, 0, 30.6], [-15.4, 0, 29.9], [-7, DECK, 29.9], [-7, DECK, 28.2], [-7.2, DECK, 23.2], [-6, DECK, 21.2], [-6, DECK, 17.6], [-4, DECK, 14.6], [-4, DECK, 11], [-7, DECK, 8], [-7, DECK, 0]]),
    across([[12, 0, 31.6], [15.9, 0, 30.8], [15.4, 0, 29.9], [7, DECK, 29.9], [7, DECK, 28.2], [11.6, DECK, 23.2], [3.8, DECK, 21.2], [3.8, DECK, 17], [3.6, DECK, 13.8], [3.6, DECK, 11.2], [3.4, DECK, 9.4], [6, DECK, 9], [7, DECK, 5.4], [7, DECK, 0]]),
  ),
  spawns: plan.spawns([[2, 0, 32.6], [-5, 0, 33.4], [-9, 0, 32.6], [6.6, 0, 32.4], [10.4, 0, 32], [-12, 0, 31.8], [-1.6, 0, 33.6], [4.4, 0, 32]]), posts: plan.posts, menu: { pos: [6.2, 6.9, 3.8], look: [-6, 5.4, -10] },
  ambience: [{ cue: "aircon", at: [-12.3, 2.4, 12.4], radius: 12, gain: 0.6 }, { cue: "aircon", at: [12.3, 2.4, -12.4], radius: 12, gain: 0.6 }, { cue: "traffic", at: [0, 6, 34], radius: 34, gain: 0.5 }, { cue: "traffic", at: [0, 6, -34], radius: 34, gain: 0.5 }],
  build: (k) => plan.build(k, (g) => snug(g, () => half(g)), middle),
};
export default lastorders;
