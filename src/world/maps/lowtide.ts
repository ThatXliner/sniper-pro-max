import type { Kit, MapPlan } from "../kit";
import { aerial, building, STYLES, type Style } from "../parts/buildings";
import { beam, paint, pole, type V2, type V3 } from "../parts/forms";
import { bigLeaf, bush, fern, palm, tufts } from "../parts/green";
import { boulder, ground, hemIn, horizon, mix, noise, scatter, smooth, stones, type Pad } from "../parts/ground";
import { signboard } from "../parts/inside";
import { lowWall } from "../parts/masonry";
import { lit } from "../parts/moods";
import { place, Plan } from "../parts/plan";
import { tank, trussTower } from "../parts/steel";
import { airliner, fishingBoat, skiff, smallPlane, boxTruck, car } from "../parts/vehicles";
import { weatherHouse, type Weather } from "../parts/wear";
import { write } from "../parts/odds";
import { flat } from "../shapes";
import { landing, ramp, stairs, takeoff } from "../parts/ways";
import { barrels, campfire, crates, jetty, lampPost, pallet, poles, sandbags, tent } from "../parts/yard";
import { instead, luck, seen } from "../parts/hand";
import { bricks, fuelTank, gun, leg, pit, shed, streak, through, vault, windsock } from "./lowtide/detail";
import { craft } from "./lowtide/ship";
import { DECK, NESTS, wreck } from "./lowtide/wreck";

/*
 * A horseshoe of sand round a lagoon, open to the east. The airstrip runs the length of the west side and a freighter lies broken across the middle of the water.
 * North is south in a mirror, so both sides have the runway on the same hand of the sun and the same walk to the wreck.
 * Ways over: the runway; the dunes and bunkers on the ocean side; the taxiway past the tower; the sandbar through the break in the wreck; the pier, with two planks missing, onto the wreck's stern; and wading round the reef.
 */
const plan = new Plan("mirror"), X: V2 = [-92, 92], Z = 146, SEA = 0, PIER = 1.7;
const RUN = -60, TAXI = -40;

/** The middle of the island from the east tip round to the runway, with how wide it is to each side. */
const SPINE: [x: number, z: number, half: number][] = [[72, 112, 9], [54, 118, 18], [28, 123, 21], [-2, 120, 21], [-30, 108, 24], [-48, 86, 27], [-56, 56, 28], [-56, 0, 30]];
/** Metres from the shore: more than 0 is out at sea. */
const shore = (x: number, zz: number) => { const z = Math.abs(zz); let best = 1e9; for (let i = 1; i < SPINE.length; i++) { const a = SPINE[i - 1]!, b = SPINE[i]!, ux = b[0] - a[0], uz = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * ux + (z - a[1]) * uz) / (ux * ux + uz * uz))); best = Math.min(best, Math.hypot(x - a[0] - ux * t, z - a[1] - uz * t) - mix(a[2], b[2], t)); } return best + 5 * (noise(x / 14 + 5, z / 14) - 0.5); };
/** Sandbars: a path of corners with the height and half width of the sand. */
const BARS: { pts: V2[]; w: number; h: number }[] = [
  { pts: [[36, 100], [34, 84], [22, 68], [14, 52], [22, 34], [18, 14], [18, 0]], w: 4.2, h: 0.42 },
  { pts: [[-24, 66], [-15, 46], [-19, 24], [-17, 0]], w: 5, h: 0.5 },
  { pts: [[74, 104], [80, 84], [76, 60], [70, 36], [73, 14], [70, 0]], w: 4.6, h: 0.4 },
  { pts: [[22, 34], [40, 40], [58, 52], [75, 58]], w: 2.6, h: 0.18 },
];
const bar = (x: number, z: number) => { let up = -1; const ragged = 2.4 * (noise(x / 6, z / 6) - 0.5); for (const b of BARS) for (let i = 1; i < b.pts.length; i++) { const [p, q] = [b.pts[i - 1]!, b.pts[i]!], ux = q[0] - p[0], uz = q[1] - p[1], t = Math.min(1, Math.max(0, ((x - p[0]) * ux + (Math.abs(z) - p[1]) * uz) / (ux * ux + uz * uz))), d = Math.hypot(x - p[0] - ux * t, Math.abs(z) - p[1] - uz * t) + ragged; up = Math.max(up, mix(b.h, -1, smooth(b.w * 0.55, b.w + 3.5, d))); } return up; };
/** Islands in the lagoon, high enough to walk round: x, z, how wide, how high. */
const ISLETS: [number, number, number, number][] = [[2, 40, 7.5, 3.3], [32, 58, 7, 3.2], [60, 34, 7.5, 3.4], [58, 68, 6, 2.8], [7, 17, 5.4, 2.7], [85, 22, 5.6, 2.7], [-5, 60, 5.4, 2.6], [26, 40, 3.6, 1.6]];
const bump = (x: number, z: number, cx: number, cz: number, rx: number, rz: number) => Math.exp(-(((x - cx) / rx) ** 2) - ((z - cz) / rz) ** 2);
function height(x: number, zz: number) {
  const z = Math.abs(zz), d = shore(x, zz), dunes = 2.9 * bump(x, 0, -81, 0, 5.5, 1) * (0.45 + 0.75 * noise(4, z / 17)) * (1 - smooth(92, 112, z)) + 3.5 * bump(x, z, 24, 105, 27, 4.8) + 2.6 * bump(x, z, -23, 60, 4, 9) + 2.4 * bump(x, z, -22, 16, 4.2, 9) + 1.6 * bump(x, z, 58, 104, 9, 5) + 1.8 * bump(x, z, -34, 124, 14, 6), dry = 1.45 + 0.7 * noise(x / 16, z / 16) + dunes;
  const berm = 2.7 * Math.max(bump(x, z, -49, 32, 2.6, 7), bump(x, z, -49, 62, 2.6, 6), bump(x, z, -72, 72, 3, 7), bump(x, z, -21, 74, 4, 7)), islet = Math.max(...ISLETS.map(([a, b, q, h]) => (h + 1) * Math.exp(-((Math.hypot(x - a, z - b) / q) ** 4)) - 1));
  return Math.max(islet, berm + mix(dry, -0.75 - 0.35 * smooth(6, 20, d), smooth(-9, 5, d)), bar(x, zz));
}
const both = (list: Pad[]): Pad[] => list.flatMap((p) => [p, { ...p, z: -p.z }]);
const land = ground({
  x: [X[0] - 2, X[1] + 2], z: [-Z - 2, Z + 2], height, s: "sand", tint: 0xffffff, steep: null, beyond: 0,
  ways: [{ pts: [[RUN, -104], [RUN, -50], [RUN, 0], [RUN, 50], [RUN, 104]], w: 19, s: "tarmac", lines: true, tint: 0xf0e8dc, shoulder: 2.4 }, { pts: [[TAXI, -74], [TAXI, -30], [TAXI, 0], [TAXI, 30], [TAXI, 74]], w: 7, s: "tarmac", shoulder: 2.4, tint: 0xe8e0d4 }, ...[1, -1].flatMap((e) => [{ pts: [[-51, e * 68], [TAXI, e * 74], [-20, e * 96], [6, e * 118], [30, e * 124], [52, e * 118]] as V2[], w: 4.4, track: true, s: "gravel" as const }])],
  pads: both([{ x: -30, z: 42, w: 16, d: 18, fade: 4 }, { x: 26, z: 128, w: 40, d: 10, fade: 5 }, { x: -80, z: 58, w: 9, d: 9, fade: 3 }, { x: 14, z: 103.6, w: 9, d: 9, fade: 4, y: 3 }, { x: -29, z: 104, w: 9, d: 10, fade: 4 }, { x: -78, z: 26, w: 12, d: 12, fade: 4, y: 3.2 }]).concat([{ x: -30, z: 0, w: 14, d: 16, fade: 4 }]),
  patches: [
    { s: "tarmac", tint: 0xf0e8dc, where: (x, z) => (x > -62 && x < -50.6 && Math.abs(z) > 62 && Math.abs(z) < 75 ? 1 : 0) },
    { s: "meadow", tint: 0xf0f0c8, where: (x, z) => { if (Math.abs(x - RUN) < 11 && Math.abs(z) < 108) return 0; const n = smooth(0.32, 0.6, noise(x / 11, z / 11)); return n && n * smooth(-7, -13, shore(x, z)); } },
    { s: "jungle", where: (x, z) => { const n = x > -34 ? smooth(-34, -28, x) * smooth(0.6, 0.78, noise(x / 13 + 9, Math.abs(z) / 13)) : 0; return n && n * smooth(-9, -14, shore(x, z)); } },
  ],
});

const BUNKER: Style = { ...STYLES.castle, wall: paint("concrete", 0xe0d8c4), base: undefined, trim: paint("concrete", 0xd0c8b4), inner: paint("concrete", 0xf0e8d8), floor: paint("concrete", 0xc8c0b0), storey: 3, thick: 0.5, door: { kind: "plank", w: 1.8, h: 2.3, tint: 0x5a6a5a }, arch: false, quoins: false, bands: false, roof: { kind: "flat", m: paint("concrete", 0xd8d0c0) } };
/** What salt and rain do to a wall out here, without the city's pipes and tags. */
const WORN: Weather = { tags: 0, clutter: 0, pipes: 0, bars: 0, brick: 0, coat: 0, grime: 1, streaks: 1, cracks: 0.8 };
/** Sandbags without the undersides, which lie on the row below. */
const bags = (k: Kit, ...a: Parameters<typeof sandbags> extends [Kit, ...infer R] ? R : never) => {
  const i0 = k.batches.get("cloth")?.idx.length ?? 0; sandbags(k, ...a); const { idx, nor } = k.batches.get("cloth")!; let w = i0;
  // the corners stay behind unused: `pare` would close the gaps, and take longer over it than the bags did
  for (let i = i0; i < idx.length; i += 3) if (nor[idx[i]! * 3 + 1]! + nor[idx[i + 1]! * 3 + 1]! + nor[idx[i + 2]! * 3 + 1]! > -2.3) { idx[w++] = idx[i]!; idx[w++] = idx[i + 1]!; idx[w++] = idx[i + 2]!; } idx.length = w;
};
/** A pillbox with two wide slots at the front, a door at the back and a stair up the side. */
function bunker(k: Kit, x: number, z: number, yaw: number) {
  plan.at({ x, y: land.y(x, z) + 0.05, z, yaw }, () => {
    const b = building(k, { x0: -3.8, x1: 3.8, z0: -3.2, z1: 3.2, floors: 1, style: BUNKER, doors: [["z+", -1.6]], windows: [["z-", -1.9, 0, { w: 1.9, h: 1.1, sill: 0.9 }], ["z-", 1.9, 0, { w: 1.9, h: 1.1, sill: 0.9 }]], blank: ["x-", "x+", "z-", "z+"], dress: ["store"], gaps: [["x+", -1.9, 1.6]] });
    weatherHouse(b, WORN); const l = luck([0, 0, 0], 2); seen(k, (g) => { write(g, x < 0 ? "B4" : "B7", [0, 1.35, -3.215], [-1, 0, 0], [0, 1, 0], 0.7, 0x4a5a5c, { middle: true, l }); write(g, "THEY NEVER CAME", [-3.252, 1.95, 0.5], [0, 0, -1], [0, 1, 0], 0.2, 0x3a342c, { middle: true, l }); });
    stairs(k, 4.75, 0, 3.4, "z-", 1.8, 3, { m: paint("concrete", 0xd8d0c0) }); k.slab("concrete", 3.8, 5.65, -0.5, 3, -2.9, -0.86, { bevel: 0, tint: 0xd8d0c0 }); bags(k, level(3), [[-2.6, -2.2], [2.4, -2.2]], 3); bags(k, level(0), [[-5.4, -4.4], [-3.4, -5.2]], 5);
    k.box("concrete", 0, 2.35, -3.42, 7.9, 0.3, 0.6, { tint: 0xd0c8b8, bevel: 0.04 }); plan.guard(b.windows[0]!, { aside: 0.9 }); plan.post([-1, 3, 0.4], [-1, 3, -1.4], { marksman: true });
  });
}
const level = (y: number) => ({ y: () => y });

/** A coast gun on a round of concrete, pointing out to sea where nobody came from. */
function battery(k: Kit, x: number, z: number, yaw: number) {
  plan.at({ x, y: land.y(x, z), z, yaw }, () => {
    k.cyl("concrete", 0, -0.5, 0, 5.2, 5.1, 0.62, 24, { tint: 0xe0d8c8 }); const l = luck([0, 0, 0], 1);
    instead(k, () => { for (let i = 0; i < 14; i++) { const a = (i / 18) * Math.PI * 2 - 0.62; k.box("concrete", Math.cos(a) * 4.75, 0.1, -Math.sin(a) * 4.75, 0.55, 0.95, 1.72, { yaw: a, tint: 0xd8d0c0, bevel: 0.03 }); } }, (g) => pit(g, l));
    instead(k, () => { k.cyl("shipPaint", 0, 0.1, 0, 1.5, 1.3, 0.7, 16, { tint: 0x6a7a62 }); k.box("shipPaint", 0, 0.8, 0.3, 2.3, 1.5, 1.9, { tint: 0x74846a, bevel: 0.12 }); k.box("shipPaint", 0, 0.8, -0.85, 2.7, 1.9, 0.14, { tint: 0x74846a, bevel: 0.03, pitch: -0.12 }); pole(k, paint("shipPaint", 0x5a6658), [0, 1.7, -0.6], [0, 2.9, -6.2], 0.17, true, 12); pole(k, paint("shipPaint", 0x5a6658), [0, 1.7, -0.6], [0, 2.1, -2.4], 0.26, true, 12); }, (g) => gun(g, l, plan.by("7", "4"))); crates(k, [2.8, 0.1, 2.6], 0.4, 3);
  });
}
/** A round-topped shed for aircraft, open at both ends. You can run over it. */
function hangar(k: Kit, x: number, z: number) {
  const y = land.y(x, z) - 0.02, W = 6.4, D = 8, H = 5.6, n = 12, P = (i: number): V2 => { const a = (i / n) * Math.PI; return [x - Math.cos(a) * W, y + 0.6 + Math.sin(a) * (H - 0.6)]; };
  k.slab("concrete", x - W - 0.4, x + W + 0.4, y - 0.4, y + 0.05, z - D - 0.6, z + D + 0.6, { bevel: 0, tint: 0xd0c8bc });
  instead(k, () => { for (let i = 0; i < n; i++) { const [a, b] = [P(i), P(i + 1)], mid: V2 = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], L = Math.hypot(b[0] - a[0], b[1] - a[1]); k.box("corrugated", mid[0], mid[1] - 0.05, z, L + 0.06, 0.1, D * 2, { roll: Math.atan2(b[1] - a[1], b[0] - a[0]), tint: i % 5 === 3 ? 0xc89a7a : 0xc0ccc0, bevel: 0 }); for (const e of [-1, 0, 1]) { const q = z + e * (D - 0.1); beam(k, paint("enamel", 0x4a5a50), [a[0], a[1] - 0.12, q], [b[0], b[1] - 0.12, q], 0.14, 0.14); } } }, (g) => { vault(g, x, y, z, W, H, D, plan.by(3, 11)); through(g, x, y, z, W, H, x + 5.7, [z + 1.5, z + 5.1], luck([x, y, z], 4)); });
  for (const e of [-1, 1]) k.slab("concrete", x + e * W - 0.2, x + e * W + 0.2, y - 0.4, y + 0.75, z - D, z + D, { bevel: 0, tint: 0xc8c0b4 });
  smallPlane(k, [x + 0.4, y + 0.05, z - 1], 0.12, { worn: 0.5 }); crates(k, [x - 4, y + 0.05, z + 5.4], 0.3, 4); pallet(k, [x + 4.2, y + 0.05, z + 5.6], 0.2, { load: "boxes" }); k.prop("tool_cart", x + 4.4, y + 0.05, z - 5, 1.2); k.prop("portable_generator", x - 4.6, y + 0.05, z - 5.8, 0.4); for (const e of [-1, 1]) { k.lamp([x, y + 3.6, z + e * 3.6], 0xffd8a0, 26, 11); k.box("lampWarm", x, y + H - 0.4, z + e * 3.6, 0.2, 0.06, 1.2, { solid: false }); }
  plan.row(y + 0.05, {}, [x - 3.4, z - 4.4, x - 2, z - 7]); return y + H;
}
/** A fisherman's hut on stilts with a deck all round. */
function hut(k: Kit, x: number, z: number, up: "z+" | "z-", tint: number) {
  const y = 2.1, st: Style = { ...STYLES.cottage, wall: paint("siding", tint), base: undefined, trim: paint("wood", 0xf0e8d4), inner: paint("siding", 0xe8dcc0), floor: paint("siding", 0xb8a080), storey: 2.7, thick: 0.2, door: { kind: "plank", w: 1.8, h: 2.2, tint: 0xc8a070 }, quoins: false, roof: { kind: "gable", m: paint("thatch", 0xf0e0c0), pitch: 0.7, over: 0.5 }, window: { ...STYLES.cottage.window, w: 1.2, h: 1.1, boxes: 0 } };
  const b = building(k, { x0: x - 3, x1: x + 3, z0: z - 2.4, z1: z + 2.4, y, floors: 1, style: st, ridge: "x", doors: [["z+", x - 1.2], ["z-", x - 1.2]], windows: [["z-", x + 1.5, 0, { w: 1.3 }]], dress: ["home"] }); plan.guard(b.windows[0]!);
  landing(k, x - 4.6, x + 4.6, y, z - 4.4, z - 2.4, { kind: "wood", legs: -1.2 }); landing(k, x - 4.6, x + 4.6, y, z + 2.4, z + 4.4, { kind: "wood", legs: -1.2 }); landing(k, x - 4.6, x - 3, y, z - 2.4, z + 2.4, { kind: "wood", legs: -1.2, rails: ["x0"] }); for (const dx of [-2.8, 0, 2.8]) for (const dz of [-2.2, 2.2]) k.cyl("bark", x + dx, -1.2, z + dz, 0.16, 0.14, 3.1, 8, { tint: 0xc8b8a0 });
  const e = up === "z+" ? -1 : 1, g = Math.max(-0.9, land.y(x + 2.4, z + e * 8)) - 0.03, foot = z + e * (4.4 + (y - g) * 1.5); ramp(k, [x + 2.4, g, foot], [x + 2.4, y, z + e * 4.4], 1.9, { cleats: true }); k.prop("lifebuoy", x + 3.1, y + 1, z, Math.PI / 2); return y;
}

/** A line of old paint on the runway, `w` wide, that follows the ground. */
function stripe(k: Kit, x: number, z0: number, z1: number, w: number, tint = 0xd4ccb8, rubber = false) {
  const l = luck([x, 0, z0], 9), s = l(0, 90), n = z1 - z0, m = Math.ceil(n / 2); instead(k, () => { for (let i = 0; i < m; i++) { const [a, b] = [z0 + (n * i) / m, z0 + (n * (i + 1)) / m]; flat(k, "limewash", [land.at(x - w / 2, a, 0.075), land.at(x - w / 2, b, 0.075), land.at(x + w / 2, b, 0.075), land.at(x + w / 2, a, 0.075)], tint, false); } }, (g) => streak(g, rubber ? "grime" : "coat", (u, v) => land.at(u, v, 0.08), (z) => x + (rubber ? 0.4 * (noise(z / 18 + s, 4) - 0.5) : 0), z0, z1, w * (rubber ? 1.9 : 1.12), tint, (t, z) => (rubber ? Math.min(1, t * 3, ((1 - t) * n) / 9) * (0.45 + 0.5 * noise(z / 3 + s, 8)) : 0.62 + 0.38 * noise(z / 2 + s, x))));
}
function runway(k: Kit) {
  for (let z = 18; z < 84; z += 13) stripe(k, RUN, z, z + 7, 0.5); for (let i = 0; i < 8; i++) stripe(k, RUN - 7.35 + i * 2.1, 90, 98, 1); for (const e of [-1, 1]) stripe(k, RUN + e * 3.6, 66, 76, 1.4);
  for (const [x, a, b] of [[-62.4, 22, 58], [-61.8, 30, 70], [-57.4, 40, 82]] as const) stripe(k, x, a, b, 0.26, 0x1c1b1a, true);
  // left where they stopped: a fuel lorry, a plane that never got its wheels back, drums and a windsock
  boxTruck(k, land.at(-64.4, 66), 0.25, { tint: 0xc8a040, worn: 0.6 }); smallPlane(k, land.at(-56, 90, -0.35), 2.6, { worn: 0.7, roll: 0.16 }); barrels(k, land.at(-63.4, 49), 4); crates(k, land.at(-57.4, 34), 0.8, 4); { const p = land.at(-55.4, 47); instead(k, () => pallet(k, p, 0.4, { load: "bricks" }), (g) => { pallet(g, p, 0.4); place(g, { x: p[0], y: p[1], z: p[2], yaw: 0.4 }, () => bricks(g, 0.15, luck([0, 0, 0], 4))); }); } pole(k, paint("paint", 0xf0ece0), land.at(-72.4, 47), land.at(-72.4, 47, 6), 0.06, true); const w = land.at(-72.4, 47, 5.9); instead(k, () => { for (let i = 0; i < 4; i++) { const p: V3 = [w[0] + i * 0.62, w[1] - i * 0.09, w[2]]; k.cyl("cloth", p[0], p[1], p[2], 0.34 - i * 0.05, 0.29 - i * 0.05, 0.62, 10, { roll: -Math.PI / 2 - 0.14, solid: false, caps: false, tint: i % 2 ? 0xf4ece0 : 0xd8602c }); } }, (g) => windsock(g, w));
}
function half(k: Kit) {
  runway(k);
  // ---- the ocean side
  bunker(k, -80, 58, -0.5); battery(k, -78, 26, Math.PI / 2); for (const [x, z] of [[-86, 76], [-84, 43], [-82, 92]] as const) tetra(k, x, z); bags(k, land, [[-76, 74], [-72.6, 72]], 5); bags(k, land, [[-76.6, 43], [-73, 42.4]], 5);
  // ---- the airstrip
  const roof = hangar(k, -30, 42); smallPlane(k, land.at(-46.4, 57), 2.2, { worn: 0.4 }); for (const [x, z, a] of [[-66, 84, 0.1], [-54.6, 62, 0.3], [-65.6, 40, -0.2], [-55, 22, 0.1]] as const) { bags(k, land, [[x - 2, z - a * 2], [x + 2, z + a * 2]], 5); plan.row(land.y(x, z), { crouch: true }, [x, z + 1.6, x, z + 0.75]); } barrels(k, land.at(-47.6, 38), 6); barrels(k, land.at(-49.4, 82), 5); crates(k, land.at(-70.4, 58), 0.4, 5); crates(k, land.at(-46.6, 20), 1.2, 4); k.prop("concrete_road_barrier", ...land.at(-59, 73), 0.1); k.prop("concrete_road_barrier", ...land.at(-61.6, 30), 0.2);
  for (const [x, z, r, high, tint, name] of [[-26, 21, 2.6, 3.2, 0xd8dcd0, "AVGAS"], [-31.6, 23, 2, 2.4, 0xc8d0c8, "OIL"]] as const) { const y = land.y(x, z); instead(k, () => tank(k, x, y, z, { r, high, legs: 0, steel: true, tint }), (g) => fuelTank(g, luck([x, y, z], 2), x, y, z, r, high, tint, name)); } lowWall(k, [-35.4, 18.6], [-35.4, 26], land.y(-35, 22) - 0.08, 0.95, paint("concrete", 0xd8d0c4)); car(k, land.at(-35, 63), 0.5, { kind: "pickup", worn: 0.6, tint: 0x5a7a62 });
  // up the back of the hangar, for people who like roofs
  const hy = land.y(-22, 46); ramp(k, [-21.6, hy - 0.05, 54.6], [-21.6, roof - 2.3, 47.2], 1.8, { cleats: true, rails: "wood" }); landing(k, -24.4, -20.6, roof - 2.3, 43.4, 47.2, { kind: "wood", legs: hy - 0.3, rails: ["x1", "z0"] });
  // ---- the corner: a watchtower in the palms
  const top = trussTower(k, -29, land.y(-29, 104) - 0.02, 104, 2, { rise: 3.2, w: 4, tint: plan.by(0x7a8f86, 0xa8806a) }); plan.row(top, { marksman: true }, [-30, 104.4, -30, 101.4]); bags(k, land, [[-24.4, 97.6], [-20.6, 95.8]], 5); boxTruck(k, land.at(-17, 106), 0.9, { tint: 0x6a7a5a, worn: 0.6, open: true });
  // ---- the arm: camp, a bunker over the lagoon, huts, and the pier
  bunker(k, 14, 103.6, 0); camp(k); tetra(k, 60, 97); tetra(k, 66, 124); skiff(k, land.at(6, 90, 0.1), 0.6); skiff(k, land.at(27, 94, 0.25), 2.2, { over: true }); fishingBoat(k, land.at(63, 111, -0.1), 0.7, { ashore: true, worn: 0.5 }); crates(k, land.at(46, 101), 0.3, 5); bags(k, land, [[30, 101.4], [34, 100.8]], 5);
  hut(k, -8, 82, "z-", plan.by(0x9fcac4, 0xe8b89a)); hut(k, 6, 72, "z-", plan.by(0xf0d8a0, 0xa8c4d8)); landing(k, -3.4, 1.4, 2.1, 75.6, 76.4, { kind: "wood", legs: -1.2 });
  pier(k);
  // ---- in the lagoon
  fishingBoat(k, [-9, -0.15, 44], 2.5, { worn: 0.6 }); skiff(k, [28, -0.05, 60], 1); hulk(k, 66, 80, 0.5); hulk(k, -4, 24, -0.8); for (const [x, z, r, h] of [[12, 44, 1.7, 2], [26, 24, 1.8, 2.2], [31, 78, 1.5, 1.8], [-16, 34, 1.6, 1.9], [-20, 12, 1.8, 2.3], [60, 28, 2, 2.4], [78, 72, 2, 2.6], [71, 48, 2.2, 2.8], [76, 24, 2, 2.3], [66, 8, 1.7, 2], [86, 40, 1.8, 2.2], [48, 60, 1.6, 1.8], [-10, 54, 1.4, 1.7], [22, 82, 1.4, 1.7]] as const) { boulder(k, land.at(x, z, -0.1), r, h, { s: "greyRock", tint: 0xf0e4d0 }); stones(k, land, x + r, z + 1, 2.4, 6, "greyRock", 0xe8dccc); }
  plan.row(0, {}, [12.4, 46.4, 14.4, 45.2], [26.8, 26.6, 23.8, 25.4], [71, 51.4, 73.8, 49.4], [76.6, 27, 73.6, 25.6], [-16.6, 36.6, -18.8, 35.4], [-20, 15, -17.6, 13.4]);
  for (const [x, z, q] of ISLETS) { if (q > 4) boulder(k, land.at(x + 1, z - 0.6, -0.2), q * 0.34, q * 0.42, { tint: 0xe8dcc8 }); for (let i = 0; i < 3; i++) { const a = i * 2.1 + x, u = x + Math.cos(a) * q * 0.45, v = z + Math.sin(a) * q * 0.45; if (i < 2) palm(k, land.at(u, v), { h: k.rand(5.5, 8), lean: k.rand(1, 2.4) }); bush(k, land.at(u + 0.9, v), { r: 0.9, cell: "jungle" }); boulder(k, land.at(x + Math.cos(a + 1) * q, z + Math.sin(a + 1) * q, -0.1), k.rand(0.9, 1.5), undefined, { tint: 0xf0e4d0 }); } }
  growth(k);
}
/** Four concrete legs, thrown down to stop boats. */
function tetra(k: Kit, x: number, z: number) {
  for (let i = 0; i < 3; i++) {
    const p = land.at(x + i * 2.3 - 2, z + (i % 2) * 1.6, 0.55), yaw = k.rand(0, 6), m = paint("concrete", 0xd0c8b8), mid: V3 = [p[0], p[1] + 0.35, p[2]], tip: V3 = [p[0], p[1] + 1.15, p[2]], feet = [0, 1, 2].map((j): V3 => [p[0] + Math.cos(yaw + j * 2.094) * 0.95, p[1] - 0.75, p[2] + Math.sin(yaw + j * 2.094) * 0.95]);
    instead(k, () => { for (const f of feet) pole(k, m, f, mid, 0.24, true, 7); pole(k, m, [p[0], p[1] + 0.2, p[2]], tip, 0.24, true, 7); }, (g) => { for (const f of feet) leg(g, mid, f, true); leg(g, [p[0], p[1] + 0.2, p[2]], tip, false); });
  }
}
/** A landing craft that got this far. The ramp is down, so it's a box to hide in. */
function hulk(k: Kit, x: number, z: number, yaw: number) {
  plan.at({ x, y: Math.max(-0.5, land.y(x, z) - 0.15), z, yaw }, () => { const m = { tint: 0xa87a60, bevel: 0.02 }; k.slab("rust", -1.9, 1.9, 0, 0.35, -4.6, 4.6, m); for (const e of [-1, 1]) { k.slab("rust", e * 1.9 - 0.12, e * 1.9 + 0.12, 0, 2.1, -4.6, 4.2, m); for (let q = -4; q < 4; q += 1.3) k.box("rust", e * 2.06, 0.2, q, 0.1, 1.8, 0.14, { solid: false, bevel: 0, tint: 0x8a6450 }); } k.slab("rust", -1.9, 1.9, 0.35, 1.5, -4.6, -3.2, m); k.slab("rust", -1.1, 1.1, 1.5, 2.4, -4.5, -3.5, m); ramp(k, [0, -0.35, 7], [0, 0.35, 4.55], 3.4, { m: paint("rust", 0xa87a60) }); k.prop("Barrel_01", 1.1, 0.35, -2.4, 0.3); k.prop("wooden_crate_02", -1.1, 0.35, 0.6, 0.2); seen(k, (g) => craft(g, x > 0 ? "41" : "17")); });
}
/** Where a team wakes up, with a dune between them and the water. */
function camp(k: Kit) {
  const y = land.y(26, 128); tent(k, [13, y, 129], 0, { kind: "army", tint: plan.by(0x8a8a62, 0xa88a66) }); tent(k, [24, y, 130], 0.08, { kind: "army", tint: plan.by(0x8a8a62, 0xa88a66) }); tent(k, [39, y, 129.4], -0.1, { kind: "army", tint: plan.by(0x7a8468, 0xb09470) }); campfire(k, [31.6, y, 125.4], false); crates(k, [18.6, y, 125.6], 0.4, 5); barrels(k, [45, y, 126], 5); pallet(k, [31.4, y, 132], 0.3, { load: "sacks" }); k.prop("portable_generator", 34.4, y, 131, 1); k.prop("old_military_crate", 28.4, y, 126.4, 0.8); bags(k, land, [[6, 112.6], [10, 112]], 5); bags(k, land, [[36, 111.8], [40, 111]], 5); bags(k, land, [[-4, 101.6], [-7.6, 102.6]], 5);
  pole(k, paint("wood", 0xd8c8b0), [21, y, 124], [21, y + 8, 124], 0.06, true); k.drape([21, y + 7.9, 124], [21, y + 6.2, 124], [23.7, y + 6, 124.4], [23.7, y + 7.6, 124.4], 0.12, plan.by([0x2f7f90, 0xf4ece0, 0x2f7f90], [0xc8503c, 0xf4ece0, 0xc8503c]), 3); poles(k, land, [[-12, 112], [8, 121], [33, 134.4]], { h: 6.4, wires: 2 });
}
/** The pier runs out to the wreck's stern. Two bays of it have gone. */
function pier(k: Kit) {
  const x = 44, o = { w: 2.6, deep: 2.6 }; ramp(k, [x, land.y(x, 100), 100], [x, PIER, 96], 2.4, { m: paint("siding", 0xb0a490) }); jetty(k, [x, PIER, 96], [x, PIER, 72], o); jetty(k, [x, PIER, 69.1], [x, PIER, 53], o); jetty(k, [x, PIER, 50.1], [x, PIER, 30], o);
  for (const [a, e] of [[72, 1], [69.1, -1], [53, 1], [50.1, -1]] as const) takeoff(k, [x - 1.2, a + e * 0.12], [x + 1.2, a + e * 0.12], PIER);
  // the end of it: a platform with a shed, and a gangway up to the deck
  landing(k, x - 5, x + 4, PIER, 22, 30, { kind: "wood", legs: -1.2 }); k.slab("siding", x + 0.6, x + 3.8, PIER, PIER + 2.4, 25.6, 29.4, { tint: plan.by(0x9fcac4, 0xe8b89a), bevel: 0.02 }); k.box("corrugated", x + 2.2, PIER + 2.42, 27.5, 3.8, 0.1, 4.4, { tint: 0xc8c0b8, roll: 0.08 }); instead(k, () => k.box("wood", x + 0.55, PIER, 27.5, 0.08, 2, 1.1, { solid: false, tint: 0x6a5a48 }), (g) => shed(g, x + 0.6, x + 3.8, PIER, 25.6, 29.4, luck([x, PIER, 27.5], 5))); barrels(k, [x - 4, PIER, 28.6], 3); k.prop("lifebuoy", x + 0.5, PIER + 1.4, 26.2, -Math.PI / 2);
  ramp(k, [x - 9, PIER, 23.4], [x - 9, DECK + 0.02, 6.6], 2, { rails: "rope", m: paint("woodLight", 0xc8b090) }); landing(k, x - 10.2, x - 5, PIER, 22.6, 25.6, { kind: "wood", legs: -1.2 });
  crates(k, [x - 0.6, PIER, 84], 0.2, 1); pallet(k, [x + 0.7, PIER, 61], 0.3, { load: "boxes" }); for (const z of [78, 60, 38]) lampPost(k, [x + 1.15, PIER, z], -Math.PI / 2, { kind: "old", h: 2.6 });
  // back up out of the water beside each gap
  for (const z of [61, 42.6]) ramp(k, [x - 2.5, -0.9, z + 4.6], [x - 2.5, PIER, z + 0.2], 1.8, { cleats: true, m: paint("siding", 0xa89c88) }), landing(k, x - 3.4, x - 1.2, PIER, z - 1.4, z + 0.3, { kind: "wood", legs: -1.2 });
  plan.row(PIER, {}, [x - 4, 24, x - 2, 22.6], [x + 0.4, 63, x - 0.4, 60]);
}
/** A cable is ten little boxes end to end. This leaves out the ends, which sit against each other: a third of the triangles in every rope on the map. */
function hollow(k: Kit) {
  k.cable = (...a) => {
    const i0 = k.batches.get("rubber")?.idx.length ?? 0, p = Object.getPrototypeOf(k).cable.apply(k, a) as ReturnType<Kit["cable"]>, { idx, nor } = k.batches.get("rubber")!, d = [a[1][0] - a[0][0], a[1][1] - a[0][1], a[1][2] - a[0][2]], L = Math.hypot(d[0]!, d[1]!, d[2]!) * 0.72; let w = i0;
    for (let i = i0; i < idx.length; i += 3) { const n = idx[i]! * 3; if (Math.abs(nor[n]! * d[0]! + nor[n + 1]! * d[1]! + nor[n + 2]! * d[2]!) < L) { idx[w++] = idx[i]!; idx[w++] = idx[i + 1]!; idx[w++] = idx[i + 2]!; } } idx.length = w; return p;
  };
}
/** Takes the faces that lie wholly under the sand out of the picture: the roots of rocks, and posts driven in. Feet, bullets and the bake keep theirs. The corners stay behind unused, as closing the gaps takes longer than it saves. */
function buried(k: Kit) {
  const under = (pos: number[], v: number) => { const x = pos[v * 3]!, y = pos[v * 3 + 1]!, z = pos[v * 3 + 2]!; return y < 2.4 && Math.abs(x) < 90 && Math.abs(z) < 144 && y < land.y(x, z) - 0.04; };
  for (const s of ["greyRock", "wood", "siding", "tyre", "bark", "woodLight"] as const) {
    const b = k.batches.get(s); if (!b) continue; const { pos, idx } = b; let w = 0;
    for (let i = 0; i < idx.length; i += 3) {
      const p = idx[i]!, q = idx[i + 1]!, r = idx[i + 2]!;
      if (under(pos, p) && under(pos, q) && under(pos, r)) { const c = (j: number) => (pos[p * 3 + j]! + pos[q * 3 + j]! + pos[r * 3 + j]!) / 3; if (c(1) < land.y(c(0), c(2)) - 0.04) continue; }
      idx[w++] = p; idx[w++] = q; idx[w++] = r;
    }
    idx.length = w;
  }
}
/** Floors, where nothing grows. */
const indoors = (x: number, z: number) => Math.hypot(x + 80, z - 58) < 5 || (Math.abs(x - 14) < 5 && Math.abs(z - 103.6) < 5) || (Math.abs(x + 30) < 7 && (z < 8 || Math.abs(z - 42) < 9)) || Math.hypot(x + 78, z - 26) < 5.6 || (x < -60 && z < 4);
/** Palms and what grows under them. The groves are thick on the arm and thin by the airstrip. */
function growth(k: Kit) {
  const clear = (x: number, z: number) => shore(x, z) < -7 && land.clear(x, z) > 1.4 && !(x < -44) && !(x > 4 && x < 48 && z > 121 && z < 134) && !(Math.abs(x - 44) < 3 && z < 104) && Math.hypot(x + 21, z - 50) > 6;
  scatter(k, land, [-46, 72], [16, 138], 420, 5.4, (p, i) => { palm(k, p, { h: k.rand(6.5, 11), lean: k.rand(0.4, 2.4), far: false }); if (i % 2) fern(k, land.at(p[0] + 1, p[2] + 0.6), k.rand(0.6, 1)); if (i % 3 === 0) bigLeaf(k, land.at(p[0] - 1, p[2] + 0.4), k.rand(0.8, 1.3)); if (i % 3 === 1) bush(k, land.at(p[0] - 0.8, p[2] - 1.2), { r: k.rand(0.6, 1), cell: "jungle" }); }, (x, z) => clear(x, z) && noise(x / 15 + 2, z / 15) > (x < -18 ? 0.5 : 0.36));
  for (const [x, z] of [[-86, 66], [-73.6, 88], [-72.4, 64], [-74, 36], [-85, 14], [-73, 14], [-47.6, 96], [-22, 60], [-23.6, 32]] as const) palm(k, land.at(x, z), { h: k.rand(6, 9), lean: k.rand(1, 2.6) });
  for (let i = 0; i < 9; i++) { const x = k.rand(-10, 50), z = k.rand(98, 112); if (clear(x, z)) boulder(k, land.at(x, z), k.rand(0.7, 1.1), undefined, { tint: 0xf0e4d0 }); }
  tufts(k, land, [-88, 78], [4, 140], 1500, { cell: "straw", size: 0.8, tint: 0xf0ecc0, ok: (x, z) => shore(x, z) < -6 && !indoors(x, z) }); tufts(k, land, [-50, 78], [4, 140], 700, { cell: "grass", size: 1.1, ok: (x, z) => shore(x, z) < -8 && !indoors(x, z) });
}

// ---------------------------------------------------------------- the middle
function middle(k: Kit) {
  land.build(k); k.slab("water", -420, 420, SEA - 0.01, SEA, -420, 420, { solid: false, bevel: 0 }); horizon(k, "sea", { r: 420, y: -0.6 });
  // the far sea starts inside the near one, where you'd see its edge through the clear water
  k.batches.get("sea")!.idx.splice(0, 64 * 6);
  k.slab("sand", -420, 420, -3.2, -3, -420, 420, { bevel: 0, solid: false });
  const ship = wreck(k); plan.guard(ship.windows[1]!.filter((s) => s.out[0] < 0), { marksman: true }); plan.guard(ship.windows[1]!.filter((s) => s.out[1] !== 0), { marksman: true }); plan.guard(ship.gaps, { every: 3 }); for (const e of [-1, 1]) for (const [y, spots] of NESTS) plan.row(y, {}, ...spots.filter(([, z]) => !(e < 0 && y === DECK && Math.abs(z) < 2.3)).map(([a, b, c, d]): [number, number, number, number] => [a, b * e, c, d * e]));
  // the liner that missed: nose on the grass, tail over the beach, half the strip still clear
  airliner(k, [-77, land.y(-77, 0) + 0.1, 0], Math.PI / 2, { worn: 0.5, stripe: 0x2f7f8c });
  tower(k); for (const e of [-1, 1]) { k.prop("ocean_buoy", 56, -0.4, e * 15, e); lampPost(k, land.at(-49.6, e * 12), Math.PI / 2, { kind: "twin" }); }
  hemIn(k, X, [-Z, Z], 38, -6);
  for (const [x, z, r] of [[190, 60, 24], [240, -120, 34], [-230, 150, 20]] as const) { k.dome("sand", x, -1.5, z, r, 0.14, 0xfff0d8, false); for (let i = 0; i < 9; i++) { const a = i * 2.4, q = r * 0.55 * Math.sqrt(i / 9); palm(k, [x + Math.cos(a) * q, r * 0.09, z + Math.sin(a) * q], { h: 9, far: true, lean: 1.5 }); } }
}
/** The control tower, halfway down the strip: three floors and a glass room, the same from either end. */
function tower(k: Kit) {
  const y = land.y(-30, 0) + 0.05, st: Style = { ...STYLES.modern, wall: paint("limewash", 0xf8f0e0), upper: paint("limewash", 0xf8f0e0), storey: 3.3, base: { ...paint("concrete", 0xd0c8bc), high: 0.6 }, door: { ...STYLES.modern.door, w: 1.8 }, trim: paint("paint", 0xc8583c), roof: { kind: "flat", m: paint("tarRoof", 0xe8e4dc) } };
  const low = building(k, { x0: -35.5, x1: -24, z0: -7, z1: 7, y, floors: 1, style: st, doors: [["z+", -31], ["z-", -31], ["x-", 0]], windows: [["x-", -4], ["x-", 4]], stairs: [{ side: "x+", from: 5.2, toward: "-" }], dress: ["office"], gaps: [["x-", 0, 2], ["z+", -31, 2], ["z-", -31, 2]], head: "open" });
  const up = building(k, { x0: -32.8, x1: -26.8, z0: -3.75, z1: 3.75, y: y + 3.3, floors: 2, style: { ...st, storey: 3.1 }, doors: [["x-", 0]], windows: [["z+", -29.5, 1, { w: 1.9 }], ["z-", -29.5, 1, { w: 1.9 }], ["x-", 0, 1, { w: 1.9 }]], stairs: [{ side: "x+", from: 2.7, toward: "-", w: 1.6, floors: [0, 1] }, { side: "x-", from: -2.7, toward: "+", w: 1.6, floors: [1, 2] }], head: "open", dress: ["office", "office"], gaps: [["x-", 0, 1.8], ["x+", 0, 1.8]] }), top = up.y.at(-1)!;
  weatherHouse(low, WORN); weatherHouse(up, WORN);
  // plaster under both roofs, with a lip round the stair holes, and what's left of the name on the billboard
  seen(k, (g) => {
    for (const [h, x0, x1, z0, z1, a0, a1, b0, b1] of [[y + 2.996, -35.2, -24.3, -6.7, 6.7, -25.7, -24.3, 0.514, 4.5], [y + 9.236, -32.5, -27.1, -3.45, 3.45, -32.5, -30.9, -2, 1.702]] as const) {
      for (const [p, q, u, v] of [[x0, x1, z0, b0], [x0, x1, b1, z1], [x0, a0, b0, b1], [a1, x1, b0, b1]] as const) if (q - p > 0.01) g.poly("limewash", [[p, h, u], [q, h, u], [q, h, v], [p, h, v]], [0, -1, 0], [[p, u], [q, u], [q, v], [p, v]], 0xf4ecdc, false, false);
      g.slab("limewash", a0, a1, h - 0.01, h + 0.12, b0 - 0.03, b0, { solid: false, bevel: 0, tint: 0xe8e0d0 }); g.slab("limewash", a0, a1, h - 0.01, h + 0.12, b1, b1 + 0.03, { solid: false, bevel: 0, tint: 0xe8e0d0 }); const e = a1 === x1 ? a0 : a1; g.slab("limewash", e - 0.015, e + 0.015, h - 0.01, h + 0.12, b0, b1, { solid: false, bevel: 0, tint: 0xe8e0d0 });
    }
    for (const e of [-1, 1]) { write(g, e > 0 ? "LOW" : "TIDE", [-26.935, top + 1.35, e * 2.2], [0, 0, -1], [0, 1, 0], 1.05, 0x2f5f6a, { middle: true, l: luck([-27, top, e], 1), thick: 0.17 }); for (const h of [0.06, 2.44]) g.box("wood", -26.93, top + h - 0.04, e * 2.2, 0.05, 0.09, 2.78, { solid: false, bevel: 0, tint: 0x9a8a72 }); }
  });
  // the old billboard along the lagoon side of the roof: it hides whoever is up there from half the island, and half the island from them
  for (const e of [-1, 1]) { k.box("paint", -27, top, e * 2.2, 0.12, 2.5, 2.7, { tint: 0xe8dcc0, bevel: 0.02 }); for (const q of [1.1, 3.3]) pole(k, paint("enamel", 0x5a6468), [-27.9, top, e * q], [-27.1, top + 2.2, e * q], 0.04); }
  aerial(k, -28, top, 2.4, 4); for (const e of [-1, 1]) signboard({ k, side: e > 0 ? "z+" : "z-", at: e * 3.77 }, "MIND THE SEA", -29.5, y + 3.3 + 3.2, 0.5, { board: paint("wood", 0x2f5f6a) }); signboard({ k, side: "x-", at: -35.52 }, "ARRIVALS", 0, y + 2.75, 0.42, { board: paint("wood", 0x2f5f6a) });
  plan.guard(up.windows[1]!.filter((s) => s.out[1] !== 0), { marksman: true }); plan.guard(low.windows[0]!);
}

const RUNWAY: V3[] = [[14, 0, 121], [-14, 0, 112], [-36, 0, 84], [-50, 0, 66], [-58, 0, 50], [-57, 0, 20], [-52, 0, 0]].map(([x, , z]) => land.at(x!, z!));
const BEACH: V3[] = [[2, 0, 124], [-22, 0, 117], [-50, 0, 104], [-72, 0, 82], [-74, 0, 56], [-74, 0, 34], [-72, 0, 20], [-66, 0, 8], [-56, 0, 0]].map(([x, , z]) => land.at(x!, z!));
const SAND: V3[] = [[36, 0, 119], [36, 0, 100], [34, 0, 84], [22, 0, 68], [14, 0, 53], [21, 0, 34], [18, 0, 14], [18, 0, 0]].map(([x, , z]) => land.at(x!, z!));
const REEF: V3[] = [[52, 0, 119], [70, 0, 108], [79, 0, 84], [77, 0, 62], [71, 0, 36], [73, 0, 14], [70, 0, 0]].map(([x, , z]) => land.at(x!, z!));
const INNER: V3[] = [[24, 0, 119], [2, 0, 104], [-16, 0, 86], [-23, 0, 66], [-15, 0, 46], [-19, 0, 24], [-17, 0, 0]].map(([x, , z]) => land.at(x!, z!));
const lowtide: MapPlan = {
  id: "lowtide", sound: { music: "dunes", bed: "dunes" },
  bounds: { min: [X[0], -2.6, -Z], max: [X[1], 26, Z] }, ...lit("tropical", 1.4),
  wide: { cell: 0.75, roof: 17, reach: 2.2, snipers: 4 }, uniform: { enemy: 0xa03c30, friend: 0x2f7080 },
  lanes: plan.lanes(...[RUNWAY, BEACH, SAND, REEF, INNER].map((l) => [...l, ...l.slice(0, -1).map((p) => plan.twinOf(p)).reverse()])),
  spawns: plan.spawns([[17, 0, 126.6], [21, 0, 127.6], [28, 0, 129], [33.4, 0, 128], [36, 0, 125.6], [42, 0, 125], [10, 0, 126], [47, 0, 129]].map(([x, , z]) => land.at(x!, z!))),
  posts: plan.posts, menu: { pos: [30, 5.2, 92], look: [14, 5, 0] },
  ambience: [{ cue: "waves", at: [-90, 1, 0], radius: 60, gain: 0.8 }, { cue: "waves", at: [20, 1, 95], radius: 40, gain: 0.5 }, { cue: "waves", at: [20, 1, -95], radius: 40, gain: 0.5 }, { cue: "creak", at: [18, 5, 0], radius: 34, gain: 0.8 }],
  build: (k) => { hollow(k); plan.build(k, half, middle); buried(k); },
};
export default lowtide;
