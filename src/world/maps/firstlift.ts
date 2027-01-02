import type { Kit, MapPlan } from "../kit";
import { building, glazing, mass, STYLES, surround, type Built, type Style } from "../parts/buildings";
import { around, beam, paint, pole, prism, type V2, type V3 } from "../parts/forms";
import { pine } from "../parts/green";
import { instead, lathe, luck, lump, near, seen, uneven } from "../parts/hand";
import { boulder, ground, hemIn, horizon, noise, scatter, smooth, type Land } from "../parts/ground";
import { bulbs, item, signboard } from "../parts/inside";
import { lit } from "../parts/moods";
import { Plan } from "../parts/plan";
import { bus, car, van } from "../parts/vehicles";
import { bridge, landing, rail, stairs, takeoff, wallLamp } from "../parts/ways";
import { bench, lampPost, umbrella } from "../parts/yard";
import { unseen } from "../shapes";
import { belfry, dormer, leanTo, oriel } from "./firstlift/houses";
import { clock, crowd, eaves, finish, icePillar, kickerBox, logs, overhang, runs, slit, startGate, beyond } from "./firstlift/outside";
import { bar, bit, bootRack, bunks, coats, firstAid, hireStand, homely, kicker, longTable, mapBench, picture, planTable, sledge, trophy, wallMap } from "./firstlift/rooms";
import { berm, bullwheel, chair, engine, gate, groomer, icicles, lookout, mast, rope, sheaves, skis, snowFence, snowGun, snowman } from "./firstlift/things";

/*
 * Two lodges look at each other over a piste that runs downhill from west to east, so nobody starts above anybody.
 * The lift goes from one lodge to the other through the hut in the middle, and its benches are one jump apart: that's the way over the top.
 * Under it, west to east: the woods with their snow fences, the half-pipe, the open slope and its covered walk, the hamlet's roofs, the frozen stream.
 */
const plan = new Plan("mirror"), X = 76, Z = 136, LODGE = 11, UP = 3.3, DECK = LODGE + UP, HUT = 2, HUTTOP = HUT + UP * 3, MAST = 38, MASTY = 13.6;
const PIPE = -38, stream = (z: number) => 53 + 5 * Math.cos(Math.abs(z) / 21), bump = (x: number, z: number) => (noise(x / 9 + 30, Math.abs(z) / 9) - 0.5) * 1.1 + (noise(x / 24, Math.abs(z) / 24 + 7) - 0.5) * 1.6;

function height(x: number, z: number) {
  const a = Math.abs(z), d = Math.abs(x - PIPE), g = Math.abs(x - stream(z));
  let y = 2 - 0.1 * Math.max(-80, Math.min(80, x)) + 9 * smooth(22, 76, a) + bump(x, z) * smooth(12, 34, a + Math.max(0, Math.abs(x) - 30) * 0.8);
  // the half-pipe, open at both ends and where the piste crosses it
  const pipe = smooth(12, 18, a) * smooth(70, 60, a); y += pipe * (d < 7 ? -1 + 3.4 * (d / 7) ** 3 : 2.4 * smooth(13, 8.6, d));
  // the stream has cut itself a gully
  y -= 2.7 * smooth(6.2, 2.4, g) * smooth(104, 92, a);
  return y;
}
const HOUSES = [{ x0: 21.5, x1: 31.5, z0: 37, z1: 47, y: 3 }, { x0: 20.5, x1: 30.5, z0: 52, z1: 62, y: 5.6 }, { x0: 21.5, x1: 31.5, z0: 67, z1: 77, y: 7.4 }] as const;
const PATROL = { x0: -64, x1: -56, z0: 48, z1: 57, y: 13.6 } as const;
const pads = [-1, 1].flatMap((s) => [{ x: 0, z: s * 98, w: 42, d: 40, y: LODGE, fade: 7 }, ...[...HOUSES, PATROL].map((h) => ({ x: (h.x0 + h.x1) / 2, z: (s * (h.z0 + h.z1)) / 2, w: h.x1 - h.x0 + 2.4, d: h.z1 - h.z0 + 1.6, y: h.y, fade: 2 })), { x: 0, z: s * 126, w: 70, d: 14, y: LODGE, fade: 6 }, /* the shop's level ground would push snow in at the inn's back door */ { x: 26.5, z: s * 47.4, w: 11, d: 1.2, y: 2.96, fade: 0 }]);
const TRODDEN = 0xc4d0de, path = (pts: V2[], w = 3): { pts: V2[]; w: number; s: "snow"; tint: number; shoulder: number } => ({ pts, w, s: "snow", tint: TRODDEN, shoulder: 3 }), both = (pts: V2[], w?: number) => [path(pts, w), path(pts.map(([x, z]): V2 => [x, -z]), w)];
const land: Land = ground({
  x: [-X, X], z: [-Z, Z], height, s: "snow", step: 2, rim: { h: 16, w: 26 }, beyond: 170, tint: 0xf4f7fc,
  pads: [{ x: 0, z: 0, w: 20, d: 18, y: HUT, fade: 5 }, ...pads],
  ways: [...both([[13, 88], [14, 70], [15, 50], [12, 30], [5, 12]], 3.4), ...both([[-20, 100], [-34, 92], [-52, 80], [-52, 62], [-52, 44], [-58, 20], [-60, 0]], 3), ...both([[20, 104], [34, 90], [36, 72], [36, 50], [33, 32], [30, 12]], 3)],
  patches: [
    { s: "packIce", where: (x, z) => smooth(3.4, 2, Math.abs(x - stream(z))) * smooth(100, 92, Math.abs(z)) },
    { s: "snow", tint: TRODDEN, where: (x, z) => smooth(34, 29, Math.abs(x)) * smooth(114, 117, Math.abs(z)) * smooth(133, 130, Math.abs(z)) },
    { s: "needles", tint: 0xe8e0d8, where: (x, z) => (x < -54 || x > 62 ? 0.62 * smooth(0.55, 0.8, noise(x / 5 + 3, z / 5)) : 0) },
  ],
});
const at = (x: number, z: number, up = 0): V3 => land.at(x, z, up);

const RED: Style = { ...STYLES.chalet, crown: undefined, storey: UP, upper: paint("wood", 0xe08a58), inner: paint("siding", 0xe8c49a), floor: paint("woodLight", 0xf0e4d0), window: { ...STYLES.chalet.window, every: 3.9 }, roof: { kind: "gable", m: paint("snow", 0xf4f7fc), pitch: 0.42, over: 1.1 } };
const PINE: Style = { ...RED, inner: paint("siding", 0xe0dcc8), wall: paint("limewash", 0xe6eef0), upper: paint("wood", 0x86a8a0), trim: paint("wood", 0x9a8468), window: { ...RED.window, shutters: [0xc8503c, 0xd8a03a] }, door: { ...RED.door, tint: 0x3f6a68 } };

function half(k: Kit) {
  const st = plan.by(RED, PINE), accent = plan.by(0xd8402c, 0x2f7fa8);
  homely(k, () => { const l = lodge(k, st, accent); lift(k, accent); const h = hamlet(k, st); slope(k, accent); woods(k, st); gully(k); arrivals(k, accent); indoors(k);
  fights(l, h); });
}

/** What each room is for. The lodge: boots and coats by the west door, lunch in the middle, the bar on the east; bunks and table football upstairs, and the map everybody argues over on the way to the lift. */
function indoors(k: Kit) {
  const P = Math.PI / 2, y = LODGE + 0.012;
  for (const s of [-1, 1]) longTable(k, [s * 3.35, y, 98.4], P); trophy(k, [4.93, y + 1.75, 98.3], -P); if (plan.side > 0) { picture(k, [-4.93, y + 1.7, 97.9], P); picture(k, [-4.93, y + 1.6, 99.1], P, 0.6, 0.76); }
  bootRack(k, [-5.07, y, 98.2], -P); coats(k, [-5.07, y + 1.85, 98.2], -P, 6); bootRack(k, [-6.95, y, 92.45], 0, 2.2); wallMap(k, [-6.95, y + 1.3, 92.43], 0, 1.7, 1.05);
  bar(k, [13.55, y, 100.2], -P); coats(k, [5.07, y + 1.8, 98.2], P, 4); longTable(k, [7.4, y, 102.6], 0.04, 2.2);
  mapBench(k, [0, DECK, 100.6], 0); bunks(k, [-10, DECK, 98.9], 0); kicker(k, [10.2, DECK, 99], 0.15);
  const [inn, shop] = HOUSES; longTable(k, [25, inn.y + 0.012, 44.6], 0, 2.2); hireStand(k, [25.3, shop.y + 0.012, 57.2], P);
  const p = PATROL.y + 0.012; sledge(k, [-60.4, p, 52.9], 0.12); firstAid(k, [-58, p + 1.35, 56.68], Math.PI);
}

// ---------------------------------------------------------------- the lodge
function lodge(k: Kit, st: Style, accent: number) {
  const b = building(k, { x0: -15.5, x1: 15.5, z0: 92, z1: 106, y: LODGE, floors: 2, style: st, ridge: "x",
    doors: [["z-", -9.5, 0, { w: 1.8 }], ["z-", 9.5, 0, { w: 1.8 }], ["z+", 0, 0, { w: 2.4 }], ["x+", 95.5], ["x-", 95.5], ["z-", 0, 1, { w: 2.4 }], ["z+", 9.5, 1]], windows: [["z-", 0], ["z-", -10.6, 1], ["z-", 10.6, 1]],
    stairs: [{ side: "x-", from: 104.9, toward: "-" }], walls: [["z", -5, [95.5]], ["z", 5, [95.5]], ["z", -5, [95.5], 1], ["z", 5, [95.5], 1]], dress: ["tavern", "bedroom"], chimneys: [[-8, 101], [9, 101]] });
  // out at the back, a stair down from upstairs
  landing(k, 7.4, 12.4, DECK, 106, 107.8, { kind: "wood", rails: ["x1", "z1"], legs: LODGE }); stairs(k, 7.4 - UP * 1.42, LODGE, 106.9, "x+", 1.5, UP, { kind: "open", hideStringerEnd: true, rails: [1], rail: "wood", m: paint("woodLight", 0xd8b890) });
  // the terrace in front
  for (const s of [-1, 1]) { k.slab("blocks", s > 0 ? 5.4 : -16, s > 0 ? 16 : -5.4, LODGE - 0.6, LODGE + 0.04, 83.4, 92, { bevel: 0, tint: 0xd4dae0, draw: { max: [0, -0.018, 0] } }); for (const [x, z] of [[8.4, 86], [12.8, 87.4]] as const) { k.prop("wooden_picnic_table", s * x, LODGE + 0.04, z, 0.2 * s); if (x > 9) umbrella(k, [s * (x + 0.1), LODGE + 0.04, z - 1.9], { tints: [accent, 0xf4eee0] }); } skis(k, [s * 13.2, LODGE + 0.04, 91.2], Math.PI); }
  for (const s of [-1, 1]) berm(k, land, [[s * 16.6, 91], [s * 17, 84], [s * 9, 82.4]], 1, 1.1);
  signboard({ k, side: "z-", at: 92 }, plan.by("RED LODGE", "FAR LODGE"), 10, DECK - 0.42, 0.42, { board: paint("wood", 0x3a2c24) }); eaves(k, { x0: -15.5, x1: 15.5, z0: 92, z1: 106 }, LODGE + UP * 2, "x", 0.42, 1.1, plan.by(0xe0b080, 0xc8b8a0)); overhang(k, { x0: -15.5, x1: 15.5, z0: 92, z1: 106 }, LODGE + UP * 2, "x", 0.42, 1.1, (x, e) => plan.side < 0 && e > 0 && x > 13.4);
  for (const x of [-12.8, 12.6]) wallLamp({ k, side: "z-", at: 92 }, x, LODGE + 2.7); wallLamp({ k, side: "z+", at: 106 }, 3, LODGE + 2.7);
  // the two lodges were built by different families: one has rooms in the roof, the other a round tower
  if (plan.by(true, false)) for (const x of [-7.5, 7.5]) dormer(k, "z-", x, 93.8, LODGE + UP * 2 + 0.6, { wall: st.upper!, roof: st.roof.m, w: 2.6, h: 1.3, deep: 4 });
  else { k.cyl("rubble", 17, LODGE - 0.6, 104.4, 2.5, 2.3, 9.8, 18, { tint: 0xe8e4e0 }); k.cyl("limewash", 17, LODGE + 9.2, 104.4, 2.5, 2.5, 0.25, 18, { tint: 0xf4f0e6 }); k.cyl("snow", 17, LODGE + 9.45, 104.4, 2.9, 0.05, 4, 18, { tint: 0xf4f7fc }); unseen(k, () => { for (const y of [1.4, 4.6, 7.4]) for (const [side, u] of [["x+", 104.4], ["z-", 17]] as const) { const f = { k, side, at: side === "x+" ? 19.34 : 102.06 }; surround(f, u, LODGE + y, 0.6, 1.2, { m: paint("sandstone", 0xf0e8dc), inside: false, arch: true }); glazing(f, "lattice", u, LODGE + y, 0.6, 1.2, 0.02, 0xf0e4d0); } }); for (const y of [1.4, 4.6, 7.4]) { const r = 2.5 - y * 0.0204; slit(k, "x+", 104.4, 17 + r, LODGE + y); slit(k, "z-", 17, 104.4 - r * 0.985, LODGE + y); } }
  const e = LODGE + UP * 2 - 0.42; icicles(k, [-15, e, 90.86], [-6, e, 90.86], 18); icicles(k, [6, e, 90.86], [15, e, 90.86], 18);
  return b;
}

// ---------------------------------------------------------------- the lift
const LINE = 2.65;
/** Height of the benches and of the rope at `z`, sagging a little between one tower and the next. */
const seat = (z: number) => { const [z0, y0, z1, y1] = z > MAST ? [MAST + 2, MASTY, 78, DECK] : [6, HUTTOP + 0.35, MAST - 2, MASTY], t = (z - z0) / (z1 - z0); return y0 + (y1 - y0) * t - 1.4 * t * (1 - t); };
function lift(k: Kit, accent: number) {
  // the station: a deck off the lodge's upstairs, a wheel, and a roof you can get onto
  landing(k, -5, 5, DECK, 78, 92, { kind: "wood", legs: LODGE - 0.3, rails: [] }); for (const s of [-1, 1]) { rail(k, [s * 4.95, DECK, 78], [s * 4.95, DECK, s > 0 ? 89.3 : 91.9], "wood"); }
  rail(k, [-1.5, DECK, 78.05], [1.5, DECK, 78.05], "wood"); for (const s of [-1, 1]) takeoff(k, [s * LINE - 0.9, 78.1], [s * LINE + 0.9, 78.1], DECK);
  stairs(k, 5 + UP * 1.42, LODGE, 90.7, "x-", 1.5, UP, { kind: "open", hideStringerEnd: true, rails: [1, -1], rail: "wood", m: paint("woodLight", 0xd8b890) });
  for (const s of [-1, 1]) for (const z of [81.4, 90.2]) { k.box("wood", s * 4.7, DECK, z, 0.26, 3.2, 0.26, { tint: 0xb88a5c }); beam(k, paint("wood", 0xb88a5c), [s * 4.7, DECK + 2.2, z], [s * 3.6, DECK + 3.1, z], 0.14); }
  k.slab("wood", -5.8, 5.8, DECK + 3.1, DECK + 3.3, 80.2, 90.6, { tint: 0xb88a5c, bevel: 0.03 }); k.slab("snow", -5.7, 5.7, DECK + 3.3, DECK + 3.56, 80.3, 90.5, { bevel: 0.1 }); icicles(k, [-5.7, DECK + 3.1, 80.22], [5.7, DECK + 3.1, 80.22], 26);
  bullwheel(k, 0, DECK + 2.6, 85.4, 2.78, accent, DECK + 3.1, 88); engine(k, 0, DECK, 88, accent, DECK + 3.1);
  signboard({ k, side: "z-", at: 80.2 }, plan.by("FIRST LIFT", "LAST LIFT"), 0, DECK + 3.02, 0.34, { board: paint("wood", 0x3a2c24) });
  mast(k, 0, land.y(0, MAST), MAST, MASTY, MASTY + 3.5, accent, 2);
  for (const s of [-1, 1]) for (const e of [-1, 1]) takeoff(k, [s * LINE - 0.65, MAST + e * 1.95], [s * LINE + 0.65, MAST + e * 1.95], MASTY);
  k.lamp([0, LODGE + 2.2, 84], 0xffc890, 20, 11); seen(k, (g) => { lathe(g, "enamel", [0, LODGE + 2.7, 84], [[0.3, 0], [0.27, 0.05], [0.1, 0.18], [0.06, 0.3], [0, 0.3]], { seg: 14, tint: 0x3f6a68 }); lathe(g, "lampWarm", [0, LODGE + 2.68, 84], [[0, 0], [0.09, 0.04], [0.09, 0.1], [0.05, 0.16]], { seg: 9, tint: 0xffffff }); g.box("rubber", 0, LODGE + 3, 84, 0.02, 0.2, 0.02, { solid: false, bevel: 0 }); });
  // the rope first: a point every two metres, and still where it's on the wheels. A knock runs down it from chair to chair
  /* it runs straight from the last chair at either end down onto the wheel */ const last = 74.5, first = 10, y = (z: number): number => (z >= 78 ? DECK + 2.68 : z <= 6 ? HUTTOP + 3.25 : z > MAST - 2 && z < MAST + 2 ? MASTY + 3.62 : z > last ? y(78) + ((y(last) - y(78)) * (78 - z)) / (78 - last) : z < first ? y(6) + ((y(first) - y(6)) * (z - 6)) / (first - 6) : seat(z) + 3.4), stops = [0, 6, 35.6, 37, 39, 40.4, 78, 85.4], zs = stops.flatMap((a, i) => { const b = stops[i + 1]; if (b === undefined) return [a]; const n = b - a > 8 ? Math.round((b - a) / 2) : 1; return Array.from({ length: n }, (_, j) => a + ((b - a) * j) / n); });
  const [left, right] = [-1, 1].map((s) => rope(k, zs.map((z): V3 => [s * LINE, y(z), z]), (z) => z <= 6 || z >= 78 || (z > 35 && z < 41))) as [ReturnType<typeof rope>, ReturnType<typeof rope>];
  // seven benches down to the tower, five more to the hut. Each is long enough to land on off a slide
  for (const [n, a, b] of [[7, MAST + 2, 78], [5, 6.1, MAST - 2]] as const) { const long = 3.2, gap = (b - a - n * long) / (n + 1); for (let i = 0; i < n; i++) { const z = a + gap + long / 2 + i * (long + gap), h = seat(z); for (const s of [-1, 1] as const) chair(k, s * LINE, h, z, s, h + 3.4, plan.by(0xd8402c, 0x2f7fa8), long, (n === 7 ? 1 : 8) + i + (s > 0 ? 0 : 12), (s < 0 ? left : right)([s * LINE, h + 3.4, z])); } }
}

// ---------------------------------------------------------------- the hamlet: an inn, a ski shop and a chapel, their roofs in a row downhill
function hamlet(k: Kit, st: Style) {
  const out: Built[] = [], snow = RED.roof.m;
  const inn: Style = { ...st, storey: 2.9, thick: 0.3, wall: paint("limewash", plan.by(0xf0c890, 0xd8dcc8)), upper: paint("limewash", plan.by(0xfaf0dc, 0xe8ecec)), timber: { tint: plan.by(0x7a5038, 0x586a68), from: 1 }, window: { ...st.window, kind: "lattice", every: 3.3 } };
  const shop: Style = { ...st, storey: 2.9, thick: 0.3, wall: paint("siding", plan.by(0x7a9a8c, 0xb87850)), upper: paint("siding", plan.by(0x8aa898, 0xc88860)), trim: paint("limewash", 0xf4f0e6), window: { ...st.window, kind: "sash", w: 1.1, h: 1.5, sill: 0.8, shutters: undefined, boxes: 0, every: 3 }, roof: { ...st.roof, m: paint("corrugated", plan.by(0xc86a50, 0x88a8b0)), over: 0.7 }, crown: undefined };
  const chapel: Style = { ...st, storey: 5.8, thick: 0.4, wall: paint("limewash", plan.by(0xfffaf0, 0xf0e0b8)), upper: undefined, trim: paint("sandstone", 0xf0e4d0), arch: true, quoins: true, crown: "cornice", window: { ...st.window, kind: "lattice", w: 1.1, h: 2.9, sill: 1.5, every: 3.1, shutters: undefined, boxes: 0 }, door: { ...st.door, w: 1.6, h: 2.7 }, roof: { ...st.roof, over: 0.5 } };
  for (const [i, h] of HOUSES.entries()) {
    const s = [inn, shop, chapel][i]!, mx = (h.x0 + h.x1) / 2, eave = h.y + 5.8, slope = (d: number) => eave + 2.1 - d * 0.42;
    if (i < 2) out.push(building(k, { ...h, floors: 2, style: s, ridge: "z", doors: [["z-", mx - 2], ["z+", mx + 2], ["x+", h.z0 + 2.5]], windows: [["z-", mx, 1], ["x-", h.z0 + 3, 1]], balconies: i ? [] : [["x-", h.z1 - 2.4, 1]], stairs: [{ side: "x+", from: h.z1 - 1.1, toward: "-" }], dress: [i ? "shop" : "tavern", "bedroom"], chimneys: i ? [] : [[mx + 2.6, h.z1 - 2]] }));
    else mass(k, { ...h, floors: 1, style: s, ridge: "z", faces: ["x-", "x+", "z-", "z+"], doors: [["z-", mx]] });
    if (i === 0) { dormer(k, "x-", 44, mx - 3.6, slope(3.6) - 0.25, { wall: inn.upper!, roof: snow, w: 2.2, h: 1.5, deep: 2.8 }); dormer(k, "x+", 41.6, mx + 4.2, slope(4.2) - 0.25, { wall: inn.upper!, roof: snow, w: 2, h: 1.2, deep: 2.6 }); }
    if (i === 1) { leanTo(k, "x-", 57.4, 61.6, h.x0, h.y, { wall: paint("wood", 0xb88a5c), roof: s.roof.m, deep: 2.6, tint: 0xa83a30 }); oriel(k, "x+", 58.6, h.x1, h.y + 3.1, { wall: s.upper!, roof: s.roof.m, w: 3.2, h: 2.1, kind: "sash" }); dormer(k, "x-", 59.4, mx - 3.2, slope(3.2) - 0.25, { wall: s.wall, roof: s.roof.m, w: 2, h: 1.6, kind: "loft", tint: 0xa83a30 }); signboard({ k, side: "z-", at: h.z0 }, plan.by("SKI HIRE", "WAX AND SKIS"), mx + 1.6, h.y + 2.55, 0.4, { board: paint("wood", 0xf0ece0), ink: 0x24303a }); skis(k, [mx + 3.6, h.y, h.z0 - 0.5], Math.PI, 6); }
    if (i === 2) { belfry(k, mx, h.z1 + 1.5, h.y - 0.4, { w: 3.4, h: 11.6, wall: s.wall, roof: plan.by(paint("zinc", 0x6aa890), paint("slate", 0x8a98a8)), cap: plan.by("onion", "spire"), frame: 0xf0e4d0, clock: true }); dormer(k, "z-", mx, h.z0 - 1.5, h.y, { wall: s.wall, roof: snow, w: 2.8, h: 2.7, deep: 1.6, kind: "door", frame: 0xf0e4d0, tint: 0x7a4a34 }); }
    // boards along the ridge, for whoever clears the snow. It's also the run-up
    const top = h.y + 5.8 + 5 * 0.42 + 0.16; k.slab("wood", mx - 0.75, mx + 0.75, top - 0.3, top + 0.12, h.z0 - 0.5, h.z1 + 0.5, { bevel: 0, tint: 0xc8a478 }); for (let z = h.z0 - 0.2; z < h.z1 + 0.5; z += 1.1) k.box("wood", mx, top + 0.115, z, 1.5, 0.03, 0.09, { solid: false, bevel: 0, tint: 0x9a7650 }); takeoff(k, [mx - 0.7, h.z0 - 0.45], [mx + 0.7, h.z0 - 0.45], top + 0.12);
    if (i !== 1) eaves(k, h, h.y + 5.8, "z", 0.42, i ? 0.5 : 1.1, plan.by(0xe0b080, 0xc8b8a0), { struts: !i });
    if (i !== 1) overhang(k, h, h.y + 5.8, "z", 0.42, i ? 0.5 : 1.1);
    const e = h.y + 5.8 - 0.42; if (i === 0) for (const g of [-1, 1]) icicles(k, [mx + g * 6.05, e, h.z0], [mx + g * 6.05, e, h.z1], 9);
    if (i < 1) item(k, "barrels", mx + 3.6, h.y, h.z0 - 0.05, Math.PI);
  }
  // steps up onto the lowest roof, by the woodshed
  const w = HOUSES[0]; landing(k, 32, 35, w.y + 2.3, 39, 45, { kind: "wood", legs: 0 }); { const z = 48.4, y = land.y(33.5, z); stairs(k, 33.5, y, z, "z-", 1.5, w.y + 2.3 - y, { kind: "open", hideStringerEnd: true, run: z - 45, rails: [-1], rail: "wood", m: paint("woodLight", 0xd8b890) }); } k.slab("snow", 32.3, 34.9, w.y + 2.28, w.y + 2.4, 39.1, 42, { bevel: 0.05 });
  unseen(k, () => { for (let i = 0; i < 5; i++) pole(k, paint("wood"), [34.2, w.y + 0.16 + i * 0.28, 40.3], [34.2, w.y + 0.16 + i * 0.28, 41.8], 0.14, true, 7); }); logs(k, 34.32, w.y - 0.06, 40.3, 41.8, 6, 5); seen(k, (g) => { for (const x of [33.25, 34.25]) for (const z of [40.55, 41.55]) g.box("wood", x, w.y - 0.9, z, 0.2, 0.78, 0.2, { solid: false, tint: 0x8a6a50 }); });
  // the lane between the houses
  bulbs(k, [22, 9.2, 47], [16.5, 8.4, 50], 9, 0.5, 5); pole(k, paint("wood", 0x9a7a5c), at(16.5, 50, -0.3), [16.5, 8.6, 50], 0.09, true);
  berm(k, land, [[19, 36], [25, 34.4], [30, 35]], 1.05, 1.3); berm(k, land, [[40, 58], [40.6, 66], [39.4, 72]], 1.1, 1.3); berm(k, land, [[17, 64], [17.6, 72]], 1, 1.2);
  // the board with today's times, as big as a house front
  { const [bx, bz] = [17, 31.6], y = land.sit(bx, bz, 2.6); for (const e of [-1, 1]) k.box("wood", bx + e * 2.6, y - 0.4, bz, 0.26, 5.6, 0.26, { tint: 0xb88a5c }); k.box("paint", bx, y + 1.1, bz, 6, 4, 0.18, { tint: 0x24303a }); for (const e of [-1, 1] as const) { signboard({ k, side: e > 0 ? "z+" : "z-", at: bz + e * 0.09 }, "TODAY", bx, y + 4.5, 0.4, { board: paint("paint", 0xc8362c) }); runs(k, bx, y, bz + e * 0.09, e); } }
  bench(k, at(19.6, 53.6), -Math.PI / 2); snowman(k, at(19, 44), Math.PI + 0.4, plan.by(0xa8302c, 0x20242a)); skis(k, at(20.6, 41.4), -Math.PI / 2, 7); snowGun(k, at(38, 30), Math.PI - 0.3);
  return out;
}

// ---------------------------------------------------------------- the open slope and the covered walk beside it
const WALK = -15;
function slope(k: Kit, accent: number) {
  // the walk: boarded to the waist on the west, open to the lift, snow on top
  const a = 17, b = 62, n = 15, d = (b - a) / n, wood = paint("wood", 0xb88a5c), roof = (z: number) => land.y(WALK, z) + 2.55;
  for (let i = 0; i < n; i++) {
    const z0 = a + i * d, z1 = z0 + d, y0 = land.y(WALK, z0), y1 = land.y(WALK, z1); if (i === 7) continue; // a way in, half way
    prism(k, paint("tyre", 0x8a8c90), "x", WALK - 0.95, WALK + 0.95, [[z0, y0 + 0.07], [z1, y1 + 0.07], [z1, y1 - 0.3], [z0, y0 - 0.3]]); for (let j = 0; j < 3; j++) k.box("plating", WALK, y0 + (y1 - y0) * (j / 3) + 0.07, z0 + (d * j) / 3, 1.7, 0.03, 0.06, { solid: false, bevel: 0, tint: 0xc8ccd0 });
    for (const e of [-1, 1]) k.box("wood", WALK + e * 1.4, Math.min(y0, land.y(WALK + e * 1.4, z0)) - 0.2, z0 + 0.08, 0.16, roof(z0) + 0.03 - Math.min(y0, land.y(WALK + e * 1.4, z0)) + 0.2, 0.16, { bevel: 0, tint: 0xa87c50 });
    for (let j = 0; j < 4; j++) beam(k, paint("wood", [0xc89a68, 0xb88a5c][j % 2]!), [WALK - 1.42, y0 + 0.12 + j * 0.27, z0], [WALK - 1.42, y1 + 0.12 + j * 0.27, z1], 0.05, 0.25); unseen(k, () => prism(k, wood, "x", WALK - 1.47, WALK - 1.37, [[z0, y0 - 0.2], [z1, y1 - 0.2], [z1, y1 + 1.05], [z0, y0 + 1.05]]));
    prism(k, wood, "x", WALK - 1.7, WALK + 1.7, [[z0, roof(z0)], [z1 + 0.05, roof(z1)], [z1 + 0.05, roof(z1) + 0.12], [z0, roof(z0) + 0.12]]); prism(k, paint("snow"), "x", WALK - 1.62, WALK + 1.62, [[z0, roof(z0) + 0.12], [z1, roof(z1) + 0.12], [z1, roof(z1) + 0.34], [z0, roof(z0) + 0.34]]);
  }
  // things in the way of a long shot
  groomer(k, at(9.4, 25, 0.02), -0.5, accent); snowGun(k, at(-24, 27), Math.PI + 0.2); snowGun(k, at(7.6, 58), Math.PI - 0.5, 0xe8e4dc);
  berm(k, land, [[-9.5, 20], [-5, 18.6], [-0.5, 19.6]], 1.15, 1.4); berm(k, land, [[-4, 47], [1, 45.6], [5.6, 46.6]], 1.1, 1.4); berm(k, land, [[-10.6, 66], [-5, 64.4]], 1.1, 1.3); berm(k, land, [[16.6, 12.6], [22, 14.4], [27, 13]], 1.1, 1.4); berm(k, land, [[-27, 13], [-21, 14.6]], 1.1, 1.4); berm(k, land, [[36, 15], [42, 13.4]], 1.1, 1.3);
  boulder(k, at(-7.4, 33), 1.3, 1.5, { snow: true }); boulder(k, at(17.6, 24), 1.1, 1.3, { snow: true }); boulder(k, at(-3, 71), 1.2, 1.3, { snow: true }); boulder(k, at(-22.6, 44), 1.4, 1.8, { snow: true });
  // the race that was on this morning
  for (const [i, x] of [-46, -30, 20, 36].entries()) gate(k, land, x, 5.4 + (i % 2) * 2.6, i % 2 ? 0x2f6fb0 : 0xd8402c);
  for (const [x, z, h] of [[-25, 55, 9], [-26, 64, 11], [-8, 76, 8], [-22.6, 73, 10], [8.8, 70, 7.5], [-27, 36, 8.4], [10.6, 41, 7]] as const) pine(k, at(x, z), { h, snow: true });
}

// ---------------------------------------------------------------- the woods up the west side
function woods(k: Kit, st: Style) {
  const p = PATROL, b = building(k, { ...p, floors: 1, style: { ...st, storey: 3, wall: paint("wood", plan.by(0xd87858, 0x88a8a8)), upper: undefined }, ridge: "z", doors: [["z-", -60.5], ["x+", 54.5]], windows: [["x+", 50.6]], dress: ["office"], chimneys: [[-62, 55]] }); eaves(k, p, p.y + 3, "z", 0.42, 1.1, plan.by(0xe0b080, 0xc8b8a0), { skip: (u, e) => e > 0 && u > 51 && u < 56 }); overhang(k, p, p.y + 3, "z", 0.42, 1.1); plan.guard(b.windows[0]!); plan.guard(b.doors[0]!.slice(0, 1));
  signboard({ k, side: "x+", at: p.x1 }, "PATROL", 52.7, p.y + 2.72, 0.3, { board: paint("paint", 0xc8362c) });
  lookout(k, -66, land.sit(-66, 26, 1.6), 26, -1, 3.6); snowFence(k, land, [-68, 38], [-57, 37], 1); snowFence(k, land, [-47, 74], [-56, 77], 1); snowFence(k, land, [-73, 66], [-65, 70], 1);
  berm(k, land, [[-55, 30], [-49, 28.6]], 1.1, 1.3); berm(k, land, [[-64, 12], [-57, 11]], 1.1, 1.3); boulder(k, at(-70, 14), 1.8, 2.4, { snow: true }); boulder(k, at(-54.6, 41), 1.2, 1.5, { snow: true }); boulder(k, at(-70, 78), 1.6, 2, { snow: true });
  // lips of the half-pipe, blue so you can see them
  for (const s of [-1, 1]) for (let z = 20; z < 60; z += 4) { const q = at(PIPE + s * 8.4, z), r = at(PIPE + s * 8.4, z + 4); beam(k, paint("paint", 0x3f8fd0), [q[0], q[1] + 0.05, q[2]], [r[0], r[1] + 0.05, r[2]], 0.16, 0.05); }
  for (const s of [-1, 1]) for (const z of [21, 34, 47, 60]) { const p = at(PIPE + s * 8.8, z); pole(k, paint("bark", 0xc8b090), [p[0], p[1] - 0.2, p[2]], [p[0], p[1] + 2.6, p[2]], 0.04); k.drape([p[0], p[1] + 2.55, p[2]], [p[0], p[1] + 1.9, p[2]], [p[0], p[1] + 1.8, p[2] + 1.1], [p[0], p[1] + 2.45, p[2] + 1.1], 0.1, [z % 2 ? 0x3f8fd0 : 0xf4c848]); }
  k.box("woodLight", PIPE, land.sit(PIPE, 40, 1) - 0.1, 40, 1.6, 1.0, 3, { tint: 0xd84a34, bevel: 0.03 }); k.box("paint", PIPE, land.sit(PIPE, 40, 1) + 0.9, 40, 0.5, 0.06, 3.2, { tint: 0xc8ccd0, solid: false }); kickerBox(k, PIPE, land.sit(PIPE, 40, 1) - 0.1, 40); berm(k, land, [[PIPE - 3.4, 27], [PIPE + 1, 26]], 1.05, 1.2); berm(k, land, [[PIPE - 1, 53], [PIPE + 3.6, 54]], 1.05, 1.2);
  scatter(k, land, [-75, -53], [8, 118], 70, 4.6, (q, i) => pine(k, q, { h: k.rand(7, 13), snow: true, scots: i % 5 === 4 }), (x, z) => !(x < -61 && x > -71 && z > 15 && z < 32) && !(z > 34 && z < 46 && x > -70)); scatter(k, land, [-50, -20], [74, 112], 26, 5, (q) => pine(k, q, { h: k.rand(7, 12), snow: true }), (x, z) => !(x > -24 && z > 80));
}

// ---------------------------------------------------------------- the frozen stream
function gully(k: Kit) {
  // the fall it comes from, stopped in January
  const x = stream(98); for (let i = 0; i < 9; i++) { const u = x - 2.6 + i * 0.65, h = k.rand(2, 3.4); const y = land.y(u, 93) - 0.4, z = 93.6 + k.rand(-0.4, 0.4); instead(k, () => k.cyl("packIce", u, y, z, 0.5, 0.24, h, 8), (g) => icePillar(g, u, y, z, h)); } seen(k, (g) => { for (const [q, w] of [[-1.7, 1.5], [0.3, 1.8], [2, 1.3]] as const) lump(g, "snow", [x + q, land.y(x + q, 94) + 1.85, 94.35], [w, 0.95, 0.75], 0xf4f7fc, { rows: 3, seg: 10, dent: uneven(luck([q, 0, 94]), 0.12) }); }); boulder(k, at(x - 4.4, 94), 1.5, 2, { snow: true }); boulder(k, at(x + 4.4, 95), 1.7, 2.3, { snow: true });
  for (const [z, s] of [[70, 1], [52, -1], [31, 1], [16, -1]] as const) { const u = stream(z) + s * 2.1; boulder(k, at(u, z), 1.05, 1.25, { snow: true }); }
  bridge(k, [stream(42) - 6.6, land.y(stream(42) - 6.6, 42) + 0.05, 42], [stream(42) + 6.6, land.y(stream(42) + 6.6, 42) + 0.05, 42], { kind: "plank", w: 2.2, bed: land.y(stream(42), 42) - 0.2 });
  // a fisherman's hut on the far bank, and the trees behind it
  const hx = 66, y = land.sit(hx, 62, 2.4); mass(k, { x0: hx - 2.6, x1: hx + 2.6, z0: 59, z1: 65, y: y - 0.2, floors: 1, style: { ...STYLES.chalet, crown: undefined, storey: 2.7, wall: paint("wood", 0xc88858), base: undefined, roof: { kind: "gable", m: paint("snow", 0xf4f7fc), pitch: 0.5, over: 0.6 } }, faces: ["x-", "z-", "z+"], doors: [["x-", 62]] }); eaves(k, { x0: hx - 2.6, x1: hx + 2.6, z0: 59, z1: 65 }, y + 2.5, "z", 0.5, 0.6, 0xe0b080, { struts: false }); overhang(k, { x0: hx - 2.6, x1: hx + 2.6, z0: 59, z1: 65 }, y + 2.5, "z", 0.5, 0.6);
  snowFence(k, land, [63, 26], [71, 24], 1); berm(k, land, [[62, 48], [68, 46.6]], 1.1, 1.3); berm(k, land, [[62, 78], [69, 79]], 1.1, 1.3); berm(k, land, [[45, 24], [45.6, 30]], 1, 1.2); lookout(k, 68, land.sit(68, 12, 1.6), 12, -1, 3.4);
  scatter(k, land, [62, 75], [22, 118], 44, 4.6, (q) => pine(k, q, { h: k.rand(6, 12), snow: true }), (px, z) => Math.abs(z - 62) > 6 && Math.abs(z - 25) > 3); scatter(k, land, [36, 50], [54, 112], 30, 4.6, (q) => pine(k, q, { h: k.rand(6, 11), snow: true }), (px, z) => stream(z) - px > 5.6 && px > 39.5);
}

// ---------------------------------------------------------------- where people got off the bus
function arrivals(k: Kit, accent: number) {
  bus(k, [-21, LODGE, 118.6], Math.PI / 2, { tint: accent }); van(k, [10.4, LODGE, 119.4], Math.PI / 2 + 0.06, { tint: 0xe8e4da, camper: true }); car(k, [21, LODGE, 121.6], 0.1, { kind: "estate" }); car(k, [25.4, LODGE, 121.2], -0.08, { kind: "hatch" }); car(k, [-4.6, LODGE, 117.8], Math.PI / 2, { kind: "estate" });
  berm(k, land, [[-32, 113], [-24, 112.4], [-17, 113]], 1.2, 1.4); berm(k, land, [[17, 112.6], [26, 113.4], [33, 112.8]], 1.2, 1.4); berm(k, land, [[-34, 133], [0, 134], [34, 133]], 2, 2);
  for (const x of [-14, 16.6]) lampPost(k, [x, LODGE, 113.4], 0, { kind: "old" }); for (const [x, z, h] of [[-27, 108, 9], [29.6, 108.6, 10], [-2.6, 121.8, 4.2]] as const) pine(k, [x, LODGE - 0.1, z], { h, snow: true }); skis(k, [16.3, LODGE, 101], Math.PI / 2); bench(k, [-6, LODGE, 107], 0); bench(k, [4.6, LODGE, 109.6], 0); item(k, "barrels", -11, LODGE, 106.05, 0); snowman(k, [15.4, LODGE, 112], 0.6);
  scatter(k, land, [-70, 70], [118, 135], 40, 5, (q) => pine(k, q, { h: k.rand(8, 13), snow: true }), (x) => Math.abs(x) > 38);
}

// ---------------------------------------------------------------- the hut in the middle, the start and the finish
function middle(k: Kit) {
  land.build(k);
  const st: Style = { ...RED, wall: paint("limewash", 0xfff0d8), upper: paint("wood", 0xf0b050), roof: { kind: "flat", m: paint("snow", 0xf0f4fa) } };
  let b!: Built; homely(k, () => { b = building(k, { x0: -7.5, x1: 7.5, z0: -6, z1: 6, y: HUT, floors: 3, style: st, doors: [["z-", 2.5], ["z+", 2.5], ["x+", -3.5]], windows: [["z-", 1.4, 1], ["z+", 1.4, 1], ["x-", 3.6, 2], ["x+", 0, 2]], stairs: [{ side: "x-", from: 4.6, toward: "-" }], dress: ["tavern", "office", "store"], gaps: [["z-", -LINE, 1.7], ["z+", -LINE, 1.7], ["z-", LINE, 1.7], ["z+", LINE, 1.7]] }); });
  longTable(k, [4.6, HUT + 0.012, 1.9], Math.PI / 2, 2.4); longTable(k, [-1.4, HUT + 0.012, 3.7], 0, 2.4); planTable(k, [0.4, HUT + UP, 0.2], 0.1); wallMap(k, [-2, HUT + UP + 0.95, 5.66], Math.PI, 2.2, 1.35); trophy(k, [-0.4, HUT + 1.75, -5.66], 0);
  // boards under the flat roof, so the top room isn't lidded with snow
  seen(k, (g) => { for (const [x0, x1, z0, z1] of around([-7.2, 7.2, -5.7, 5.7], [[-7.3, -5.7, -0.2, 3.95]])) for (let z = z0; z < z1 - 0.01; z += 1.2) { const e = Math.min(z1, z + 1.2), l = luck([x0, HUTTOP, z]); g.poly("woodLight", [[x0, HUTTOP - 0.275, z], [x1, HUTTOP - 0.275, z], [x1, HUTTOP - 0.275, e], [x0, HUTTOP - 0.275, e]], [0, -1, 0], [[z, x0], [z, x1], [e, x1], [e, x0]], near(l, 0xfff0d8, 0.06), false, false); } });
  plan.guard(b.windows.flat()); for (const e of [-1, 1]) { plan.line([-0.9, e * 6], [5.4, e * 6], HUTTOP, [0, e], 2, { marksman: true }); } plan.post([5.6, HUTTOP, 0.6], [7, HUTTOP, 0.6]);
  for (const s of [-1, 1]) for (const e of [-1, 1]) takeoff(k, [s * LINE - 0.75, e * 5.9], [s * LINE + 0.75, e * 5.9], HUTTOP);
  // the clock everybody skis home by
  const m = 0xd8402c; for (const s of [-1, 1]) { k.box("paint", s * 1, HUTTOP, 0, 0.3, 5.4, 0.3, { tint: m }); for (let i = 0; i < 3; i++) beam(k, paint("paint", m), [-1, HUTTOP + i * 1.75 + 0.1, 0.02 * s], [1, HUTTOP + i * 1.75 + 1.75, 0.02 * s], 0.09); } k.box("paint", 0, HUTTOP + 3.2, 0, 6.2, 0.3, 0.44, { tint: m }); for (const s of [-1, 1] as const) sheaves(k, s * LINE, HUTTOP + 3.05, 0, s, [-0.5, 0, 0.5]);
  k.box("paint", 0, HUTTOP + 5.2, 0, 3, 3, 1.5, { tint: 0x2a3038, bevel: 0.08 }); k.box("snow", 0, HUTTOP + 8.2, 0, 3.3, 0.3, 1.8, { bevel: 0.1 }); seen(k, (g) => { for (const e of [-1, 1]) clock(g, [0, HUTTOP + 6.7, e * 0.775], [0, 0, e], 1.3, { dial: 0xfffaf0, ink: 0x20242a, hour: 10, min: 8, rim: m }); for (const s of [-1, 1]) for (const [y, w] of [[0.12, 1.3], [2.86, 1.3]] as const) bit(g, "paint", s * 1.503, HUTTOP + 5.2 + y, 0, 0.012, 0.05, w, 0x5a6470); });
  seen(k, (g) => { for (const e of [-1, 1]) { bit(g, "wood", 0, HUTTOP - 0.34, e * 6.05, 15.3, 0.26, 0.1, 0xb08a68, 0, true); bit(g, "wood", e * 7.55, HUTTOP - 0.34, 0, 0.1, 0.26, 12.2, 0xb08a68, 0, true); } });
  for (const s of [-1, 1]) { k.prop("wooden_picnic_table", s * 4.4, HUTTOP + 0.02, -0.4, Math.PI / 2); } snowman(k, [5.4, HUTTOP, 4.4], -0.7); snowman(k, [5.4, HUTTOP, -4.4], -2.4, 0x2f6fb0);
  signboard({ k, side: "x+", at: 7.5 }, "HALF WAY", 2.8, HUT + 2.75, 0.4, { board: paint("wood", 0x3a2c24) }); skis(k, [7.6, HUT, 2.6], Math.PI / 2, 8);
  // top of the run: the start hut, on a scaffold. Bottom: the finish
  const sy = land.sit(-62, 0, 3), S = sy + 2.4; landing(k, -66, -60, S, -3, 3, { kind: "wood", legs: sy - 0.6, rails: ["x0"] }); for (const e of [-1, 1]) { for (const [x0, x1] of e > 0 ? [[-66, -63.85], [-62.15, -60]] as const : [[-66, -60]] as const) rail(k, [x0, S, e * 2.95], [x1, S, e * 2.95], "wood"); k.box("wood", -65.6, S, e * 2.6, 0.18, 2.6, 0.18, { tint: 0xb88a5c }); k.box("wood", -61.6, S, e * 2.6, 0.18, 2.6, 0.18, { tint: 0xb88a5c }); } k.slab("snow", -66.4, -61, S + 2.6, S + 2.95, -3.3, 3.3, { bevel: 0.1 }); k.slab("wood", -65.7, -65.55, S, S + 2.6, -2.6, 2.6, { bevel: 0, tint: 0xd84a34 });
  { const x1 = -54.2, y1 = land.y(x1, 0); prism(k, paint("snow"), "z", -1.7, 1.7, [[-60, S], [x1, y1 + 0.04], [x1, y1 - 0.8], [-60, y1 - 0.8]]); } for (const e of [-1, 1]) k.box("paint", -60.1, S, e * 1.5, 0.1, 1.1, 0.1, { tint: 0xd84a34 }); stairs(k, -63, land.y(-63, 6.6), 3 + 3.6, "z-", 1.5, S - land.y(-63, 6.6), { kind: "open", hideStringerEnd: true, run: 3.6, rail: "wood", rails: [1], m: paint("woodLight", 0xd8b890) });
  startGate(k, -60.1, S); coats(k, [-65.53, S + 1.8, 1.55], Math.PI / 2, 4); wallMap(k, [-65.53, S + 0.85, -1.2], Math.PI / 2, 1.9, 1.2); seen(k, (g) => g.poly("woodLight", [[-66.38, S + 2.594, -3.28], [-61.02, S + 2.594, -3.28], [-61.02, S + 2.594, 3.28], [-66.38, S + 2.594, 3.28]], [0, -1, 0], [[-66.38, -3.28], [-61.02, -3.28], [-61.02, 3.28], [-66.38, 3.28]], 0xf0d0a0, false, false));
  signboard({ k, side: "x+", at: -61 }, "START", 0, S + 2.68, 0.36, { board: paint("paint", 0xc8362c) });
  const fx = 40, fy = land.y(fx, 0); for (const e of [-1, 1]) { k.box("paint", fx, land.y(fx, e * 7) - 0.3, e * 7, 0.9, 5, 0.9, { tint: e > 0 ? 0xd8402c : 0x2f7fa8, bevel: 0.1 }); } k.box("paint", fx, fy + 4.3, 0, 0.8, 1.2, 14.8, { tint: 0xf4f0e8, bevel: 0.1 }); signboard({ k, side: "x-", at: fx - 0.4 }, "FINISH", 0, fy + 4.7, 0.6); signboard({ k, side: "x+", at: fx + 0.4 }, "FINISH", 0, fy + 4.7, 0.6);
  finish(k, fx, fy, [[-7, land.y(fx, -7), 0x2f7fa8], [7, land.y(fx, 7), 0xd8402c]]);
  bridge(k, [stream(0) - 6.4, land.y(stream(0) - 6.4, 0) + 0.05, 0], [stream(0) + 6.4, land.y(stream(0) + 6.4, 0) + 0.05, 0], { kind: "plank", w: 3, bed: land.y(stream(0), 0) - 0.2 });
  for (const s of [-1, 1]) { crowd(k, 42, land.sit(44, s * 12, 1.6), s > 0 ? 9 : -16, s > 0 ? 16 : -9); for (let i = 0; i < 3; i++) { const y = land.sit(44, s * 12, 1.6); k.slab("woodLight", 42 + i * 0.9, 42.9 + i * 0.9 + (i === 2 ? 0.7 : 0), y - 0.4, y + 0.45 + i * 0.45, s > 0 ? 9 : -16, s > 0 ? 16 : -9, { tint: [0xd8b080, 0xcca070, 0xd8b080][i]!, bevel: 0.02 }); } }
  // out past the edge
  hemIn(k, [-X, X], [-Z, Z], 38, -14); horizon(k, "snowyMountains", { r: 230, y: 4 }); for (const [x, z, h] of beyond(X + 4, Z + 4)) pine(k, at(x, z), { h, snow: true, far: true });
}

// ---------------------------------------------------------------- bots
const on = (x: number, z: number): V3 => at(x, z);
function fights(l: Built, h: Built[]) {
  const far = { marksman: true }, g = (cx: number, cz: number, px: number, pz: number, extra = {}) => plan.post(at(cx, cz), at(px, pz), extra);
  plan.guard(l.windows[1]!, far); plan.guard(l.doors[0]!.slice(0, 2)); for (const b of h) { plan.guard(b.windows.flat()); }
  plan.row(DECK, far, [-1, 82.6, -4.2, 79], [1, 82.6, 4.2, 79]);
  g(-6, 21.4, -8, 21.4); g(2.4, 21.6, 1.2, 19.4); g(1, 48, 6.6, 47.8, far); g(-6, 67, -3, 66.4); g(22, 16.4, 28.4, 15); g(-24, 16.4, -19.6, 15.6); g(12.6, 27.6, 13.4, 23.4); g(WALK, 30, WALK, 24); g(WALK, 52, WALK + 1.8, 50);
  g(PIPE, 43.4, PIPE + 1.6, 41); g(PIPE - 1.4, 28.6, PIPE + 2.8, 27.6); g(-52, 30.8, -48, 30); g(-60, 13.6, -55.6, 12.6); g(-62, 39.2, -55.6, 38.4, far); g(-71.6, 17, -72.6, 13);
  g(26, 36.4, 31.6, 36.2); g(43, 66, 42.6, 57); g(15.4, 73.4, 15.4, 62.6, far); g(65, 50, 70, 49); g(66, 27, 61.6, 25.4); g(46.8, 27, 46.6, 23); g(stream(33), 34, stream(33) - 0.8, 29.6);
  plan.post([-66, land.sit(-66, 26, 1.6) + 3.6, 26.8], [-66, land.sit(-66, 26, 1.6) + 3.6, 25], far); plan.post([68, land.sit(68, 12, 1.6) + 3.4, 12.8], [68, land.sit(68, 12, 1.6) + 3.4, 11], far);
}
const across = (l: V3[]): V3[] => [...l, ...l.map((p) => plan.twinOf(p)).reverse()];

const firstlift: MapPlan = {
  ...lit("highNoon", 1.35, { exposure: 0.42, fogTint: [0.94, 0.98, 1.05], saturation: 1.12, haze: 0.0007, fogDensity: 0.0016 }),
  id: "firstlift", sound: { music: "alpine", bed: "dunes" },
  bounds: { min: [-X, -13, -Z], max: [X, 27, Z] },
  wide: { cell: 1, roof: 20, reach: 2.2 },
  lanes: [
    across([on(0, 114), [0, LODGE, 104], [0, LODGE, 95], [-9.5, LODGE, 94.6], [-9.5, LODGE, 90], on(-15, 66), on(WALK, 58), on(WALK, 30), on(WALK, 14)]),
    across([on(16, 114), on(20, 104), on(15, 70), on(15, 50), on(12, 30), on(12, 10)]),
    across([on(-26, 110), on(-34, 92), on(-38, 72), on(PIPE + 2, 50), on(PIPE - 2, 34), on(PIPE, 14)]),
    across([on(-26, 110), on(-52, 80), on(-52, 62), on(-52, 44), on(-58, 20), on(-54, 8)]),
    across([on(26, 110), on(34, 90), on(36, 72), on(36, 52), on(33, 32), on(32, 10)]),
    across([on(28, 110), on(44, 88), on(stream(82), 82), on(stream(60), 60), on(stream(40), 40), on(stream(20), 20), on(stream(8), 8)]),
  ],
  spawns: plan.spawns([[-12, LODGE, 125], [-6, LODGE, 127], [0, LODGE, 125], [6, LODGE, 127], [12, LODGE, 125], [-18, LODGE, 127], [18, LODGE, 127], [0, LODGE, 129]]),
  posts: plan.posts, menu: { pos: [24, 17, 60], look: [-8, 7, -20] },
  ambience: [{ cue: "wind", at: [0, 16, 0], radius: 70, gain: 0.45 }, { cue: "creak", at: [0, MASTY, MAST], radius: 26, gain: 0.5 }, { cue: "creak", at: [0, MASTY, -MAST], radius: 26, gain: 0.5 }, { cue: "engine", at: [9.4, 1, 25], radius: 16, gain: 0.3 }],
  build: (k) => plan.build(k, half, middle),
};
export default firstlift;
