import type { Kit, MapPlan } from "../kit";
import { building, mass, STYLES, type Built, type Style } from "../parts/buildings";
import { beam, IRON, paint, pole, prism, spot, type V3 } from "../parts/forms";
import { bush, clump, tufts } from "../parts/green";
import { instead, luck, pare, seen } from "../parts/hand";
import { boulder, ground, hemIn, horizon, noise, smooth, stones } from "../parts/ground";
import { item, signboard } from "../parts/inside";
import { lowWall } from "../parts/masonry";
import { limb, placed } from "../parts/mesh";
import { bottle, crock, fruit, mug } from "../parts/odds";
import { MOODS } from "../parts/moods";
import { Plan } from "../parts/plan";
import { fishingBoat, skiff } from "../parts/vehicles";
import { landing, rail, stairs, takeoff, wallLamp } from "../parts/ways";
import { barrels, bench, fence, stoneWall } from "../parts/yard";
import { bared, bed, bollard, bury, chair, davit, flagpole, horn, jaw, log, logbook, pin, pot, quoins, restone, stone, tank, torn, unmet, upturned, washing } from "./lamproom/things";
import { TOWER, tower } from "./lamproom/tower";

/*
 * A light on a rock, an hour after the storm. The tower stands in the middle, with a keeper's cottage at each end for two keepers who aren't speaking.
 * West is what people built: boathouse, slip, quay and the fog signal. East is what the sea left: the wall it broke through, and the pools behind it.
 * Drawn once for z > 0 and mirrored. The tower, boathouse and broken wall are the same from both ends.
 * Ways across: the wall top with its gap to jump, the pools below it, the yard round the tower, the boathouse, the quay, and the roofs from the fog signal to the boathouse. And up.
 */
const plan = new Plan("mirror"), WEST = 23, EAST = 22, END = 36, SEA = -2.4, POOL = -1.6, WALL = 2.4, { base, rise } = TOWER, GALLERY = base + rise;
const pools: [number, number, number][] = [[18.6, 5.4, 2.1], [16.6, 11.4, 1.7], [20, 15.6, 1.8], [18, -7.4, 2.3], [16.8, -13.2, 1.7], [20.2, -17, 1.6], [19.6, 0.4, 1.3]];
const height = (x: number, z: number) => {
  const a = Math.abs(z), knoll = base * smooth(9.5, 5.6, Math.hypot(x, z)), breach = smooth(2.6, 1.4, a), low = smooth(mixed(12.2, 11, breach), mixed(13.8, 16.4, breach), x) * smooth(25, 17.5, a), wild = (noise(x / 2.3, z / 2.3) - 0.5) * 0.35 * smooth(14.4, 16, x);
  let y = knoll + (POOL + wild) * low; for (const [u, v, r] of pools) y -= 0.55 * smooth(r, r * 0.45, Math.hypot(x - u, z - v)) * low;
  const out = Math.max(smooth(EAST - 0.4, EAST + 2.5 + 5 * noise(z / 6, 4), x), smooth(-18.6, -21.5, x), smooth(END + 0.6, END + 3 + 9 * noise(x / 6, z > 0 ? 1 : 7), a)); return y * (1 - out) + (-5 + noise(x / 4, z / 4) * 1.6) * out;
};
const mixed = (a: number, b: number, t: number) => a + (b - a) * t;
/** Nothing grows on the tower's doorstep, and no gravel lies on it. */
const step = (x: number, z: number) => smooth(4.9, 6, Math.hypot(x, z));
export const land = ground({ x: [-24, 24], z: [-40, 40], height, step: 1, s: "meadow", tint: 0xc8d4b0, beyond: 48, steep: "greyRock", patches: [
  { s: "greyRock", tint: 0xd0ccc4, where: (x, z) => step(x, z) * Math.max(smooth(11.4, 13, x) * smooth(27, 21, Math.abs(z)), smooth(19, 20.4, x), smooth(-17.6, -18.6, x), smooth(END - 1, END + 2, Math.abs(z)), 0.8 * smooth(0.62, 0.74, noise(x / 5 + 3, z / 5))) },
  { s: "gravel", tint: 0xe8dcc8, where: (x, z) => { const a = Math.abs(z); return step(x, z) * Math.max(smooth(7.6, 6, Math.hypot(x, z)), smooth(1.7, 0.7, Math.abs(x + 1.5)) * smooth(18, 16, a), smooth(1.6, 0.7, Math.abs(a - 15.4)) * smooth(-13, -11, x) * smooth(12.6, 11, x), smooth(1.4, 0.6, Math.abs(z)) * smooth(-11, -9, x) * smooth(13, 11, x), smooth(1.7, 0.7, Math.abs(x + 9.6)) * smooth(28, 25, a), smooth(1.6, 0.6, Math.abs(a - 28.8)) * smooth(12, 10, Math.abs(x))); } },
] });
const HOUSE: Style = { ...STYLES.cottage, wall: paint("plaster", 0xffffff), trim: paint("concrete", 0xd8dcdc), chimney: paint("oldBrick"), thick: 0.38, roof: { kind: "gable", m: paint("slate", 0xe4ecf4), pitch: 0.68, over: 0.3 }, window: { ...STYLES.cottage.window, boxes: 0 } };
const BOATS: Style = { ...STYLES.barn, wall: paint("siding", 0xdfe6e4), trim: paint("wood", 0x3a5a6a), frame: 0x3a5a6a, inner: paint("siding", 0xd8dcd8), floor: paint("concrete", 0xc8c4bc), storey: 3.7, thick: 0.22, door: { kind: "plank", w: 2.4, h: 2.7, tint: 0x3a5a6a }, roof: { kind: "gable", m: paint("corrugated", 0xa85a48), pitch: 0.5, over: 0.3, open: true } };
const HUT: Style = { ...STYLES.greek, wall: paint("plaster", 0xffffff), trim: paint("concrete", 0xd8dcdc), frame: 0x3a5a6a, storey: 3.2, thick: 0.34, arch: false, base: { ...paint("rubble", 0xd8d4cc), high: 0.6 }, window: { ...STYLES.greek.window, shutters: undefined, boxes: 0 }, door: { kind: "plank", w: 1.4, h: 2.3, tint: 0x3a5a6a }, roof: { kind: "flat", m: paint("concrete", 0xd8dcdc) } };

/** A low wall. The bake knows it in pebbledash; you see the stone it was built of. */
const dyke = (k: Kit, a: [number, number], b: [number, number], y: number, high = 0.95) => {
  restone(k, () => lowWall(k, a, b, y, high), "rubble", "rubbleWall", [0.87, 0.92, 1.02]);
  seen(k, (g) => g.box("concrete", (a[0] + b[0]) / 2, y + high - 0.13, (a[1] + b[1]) / 2, 0.43, 0.045, Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.03, { yaw: Math.atan2(b[0] - a[0], b[1] - a[1]), solid: false, bevel: 0, tint: 0xa8a294 })); // the bed of mortar the coping lies in
};

function half(k: Kit) { const h = cottage(k), f = fogSignal(k); seaWall(k); quay(k); yard(k); garden(k); fights(h, f); }

const TRIM = [0xb8443a, 0x2f6688] as const;
function cottage(k: Kit): Built {
  let b!: Built; const c = plan.by(...TRIM); quoins(k, () => { b = building(k, { x0: -7, x1: 4, z0: 18, z1: 26, floors: 2, ridge: "x", style: { ...HOUSE, frame: c, door: { ...HOUSE.door, tint: c } }, doors: [["z-", -1.5], ["z+", -4.6], ["x+", 23.6]], windows: [["z-", -4.8, 1], ["z-", 1.8, 1], ["z-", 2, 0]], stairs: [{ side: "x-", from: 24.7, toward: "-", floors: [0, 1] }], walls: [["z", 0.6, [20.4]]], dress: ["home", "bedroom"], chimneys: [[-5.4, 22], [2.6, 22]], lit: 0.3 }); }, [-7, 4, 18, 26], 0.78, 5.8, HOUSE.trim.tint); homely(k, b);
  // the coal store, a step on the way to the roof
  mass(k, { x0: 5.6, x1: 9.6, z0: 20, z1: 24.6, floors: 1, style: { ...HUT, storey: 2.6 }, faces: ["x-", "x+", "z-", "z+"], blank: ["x-", "x+", "z-", "z+"], doors: [["z-", 7.6, 0, { w: 1.4, h: 2.1 }]], bare: ["x-", "x+", "z-", "z+"] }); k.prop("watering_can_metal_01", 8.9, 0, 19.6, 0.6); item(k, "barrels", 9.6, 0, 22.4, Math.PI / 2);
  wallLamp({ k, side: "z-", at: 18 }, -0.2, 2.35, 16); for (const x of [-3, 0]) k.prop("planter_pot_clay", x, 0, 17.6, x); bench(k, [-4.9, 0, 17.45], Math.PI, c); return b;
}

/** What a keeper would have where the kit puts laptops and garden chairs, and glass in the casements. */
function homely(k: Kit, b: Built) {
  const gone = new Set(["classic_laptop", "plastic_monobloc_chair_01"]), was = k.props.filter((p) => gone.has(p.id)); k.props = k.props.filter((p) => !gone.has(p.id));
  seen(k, (g) => { for (const p of was) if (p.id === "classic_laptop") logbook(g, p.pos, p.yaw); else chair(g, p.pos, p.yaw, plan.by(0xb08a5c, 0x8aa0a4)); });
  glazed(k, b);
}
function glazed(k: Kit, b: Built) {
  seen(k, (g) => { for (const { face, gaps } of b.fronts) for (const w of gaps) if (!w.door && !w.shut && w.reach) for (const e of [-1, 1]) { const f = { ...face, k: g }, c = w.at + e * (w.w * 0.75 + 0.1), q = w.w / 4 - 0.03, right = face.side === "z+" || face.side === "x-" ? 1 : -1, P = (u: number, y: number) => spot(f, c + u * right, y, 0.09); g.poly("pane", [P(-q, w.lo + 0.06), P(q, w.lo + 0.06), P(q, w.hi - 0.06), P(-q, w.hi - 0.06)], face.side[0] === "x" ? [face.side[1] === "+" ? 1 : -1, 0, 0] : [0, 0, face.side[1] === "+" ? 1 : -1], [[0, 0], [q * 2, 0], [q * 2, 1], [0, 1]], 0xffffff, false, false); } });
}

/** The hut with the horns on: a flat roof, and stairs up the side of it. */
function fogSignal(k: Kit): Built {
  const y = HUT.storey, b = building(k, { x0: -18, x1: -12.6, z0: 8, z1: 13.6, style: HUT, doors: [["z-", -14.4], ["z+", -15.4]], windows: [["x-", 10.8]], blank: ["x+"], dress: ["workshop"], bare: ["x+"], gaps: [["z-", -15.3, 3.2]] }); glazed(k, b);
  const m = paint("concrete", 0xd0d2ce); stairs(k, -11.95, 0, 13.3, "z-", 1.26, y, { m, rails: [1], rail: "iron" }); k.slab("concrete", -12.6, -11.32, y - 0.3, y, 7.7, 8.8, { bevel: 0, tint: m.tint }); instead(k, () => k.box("blocks", -11.5, 0, 7.9, 0.34, y - 0.3, 0.34, { tint: m.tint }), (g) => { g.box("concrete", -11.5, 0, 7.9, 0.32, y - 0.3, 0.32, { solid: false, tint: m.tint, bevel: 0.03 }); g.box("concrete", -11.5, -0.1, 7.9, 0.52, 0.22, 0.52, { solid: false, tint: 0xc0c2be, bevel: 0.02 }); }); rail(k, [-11.36, y, 7.75], [-11.36, y, 8.8]); rail(k, [-12.6, y, 7.75], [-11.36, y, 7.75]); rail(k, [-12.62, y, 9], [-12.62, y, 13.5]);
  takeoff(k, [-16.7, 8.1], [-13.9, 8.1], y);
  // the horns, pointing out to sea, and the tank they're blown from
  const horns = [10.6, 12.3]; instead(k, () => {
    for (const z of [10.6, 12.3]) { const r = [0.1, 0.12, 0.2, 0.34, 0.62], q = [0, 0.7, 1.2, 1.6, 1.9]; for (let i = 0; i < 4; i++) k.cyl("enamel", -16.2 - q[i]!, y + 1.15, z, r[i]!, r[i + 1]!, q[i + 1]! - q[i]!, 14, { roll: Math.PI / 2, tint: 0xc63a2e, solid: false, caps: i === 0 }); k.cyl("rubber", -17.95, y + 1.15, z, 0.4, 0.4, 0.04, 14, { roll: Math.PI / 2, solid: false }); k.box("blocks", -16.5, y, z, 0.6, 0.95, 0.5, { tint: 0xd8d0c4, bevel: 0.03 }); } k.cyl("enamel", -15.9, y + 0.15, 9.9, 0.42, 0.42, 3, 14, { yaw: 0, pitch: Math.PI / 2, tint: 0x5a7a80 });
  }, (g) => { for (const z of horns) { horn(g, [-16.2, y + 1.15, z], 0.2); g.box("concrete", -16.5, y, z, 0.6, 0.95, 0.5, { solid: false, bevel: 0.04, tint: 0xd4d6d2 }); } tank(g, [-15.9, y + 0.15, 9.9], 3, 0.42, horns.map((z): V3 => [-16.2, y + 1.15, z])); });
  return b;
}

/** Twelve feet of masonry against the sea, with a walk along the top. In the middle it lost. */
function seaWall(k: Kit) {
  const m = 0xd8d4cc, [a, b] = [1.45, 17]; k.slab("castle", 12, 14, -3, WALL - 0.16, a, b, { bevel: 0, tint: m }); k.slab("concrete", 11.94, 14.06, WALL - 0.16, WALL, a, b, { bevel: 0.02, tint: 0xd8dad6 });
  for (const [z0, z1] of [[a + 1.2, 7.6], [9.6, 15.4]] as const) { k.slab("castle", 13.6, 14, WALL, WALL + 0.86, z0, z1, { bevel: 0, tint: m }); k.slab("concrete", 13.54, 14.08, WALL + 0.86, WALL + 0.95, z0 - 0.04, z1 + 0.04, { bevel: 0.02, tint: 0xd8dad6 }); }
  stairs(k, 13, 0, b + 3.41, "z-", 1.9, WALL, { m: paint("concrete", 0xc8ccc8), rails: [-1], rail: "iron" }); takeoff(k, [12.2, a + 0.08], [13.8, a + 0.08], WALL); for (const z of [4, 8, 12, 16]) k.box("castle", 14.1, -2.6, z, 0.7, 4.2, 0.9, { tint: 0xc8c4bc, bevel: 0.04 });
  // what came out of the hole, most of it still lying where it stopped
  for (const [x, z, s, y] of [[11.2, 2.3, 0.9, 0.4], [10.6, 3.2, 0.6, 1], [15.2, 2.6, 1.1, 0.2], [16.3, 3.3, 0.8, 0.8], [9.4, 2.2, 0.5, 2]] as const) instead(k, () => k.box("castle", x, land.y(x, z) - 0.12, z, s * 1.3, s, s, { yaw: y, pitch: 0.1, tint: m, bevel: 0.05 }), (g) => stone(g, x, land.y(x, z) - 0.12, z, s, y)); seen(k, (g) => torn(g, 12, 14, -0.3, 2, a, -1)); stones(k, land, 13, 0.6, 2.6, 16); wallLamp({ k, side: "x-", at: 12 }, 9.4, 1.9, 12);
  // the shore below: rock to hide behind, and pools to splash through
  for (const [x, z, r, h] of [[20.6, 8.6, 1.5, 2], [16, 7.9, 1.1, 1.2], [18.9, 11.6, 1.3, 1.7], [15.6, 15.2, 0.9, 1], [21, 2.6, 1.4, 1.9], [17.6, 18.8, 1.3, 1.5], [21.2, 20.4, 1.7, 2.2], [17, 2.4, 0.8, 1]] as const) boulder(k, [x, land.sit(x, z, r * 0.6), z], r, h, { s: x > 19 ? "greyRock" : "mossRock" });
  for (let i = 0; i < 26; i++) { const x = k.rand(14.6, 21.6), z = k.rand(3, 19); bush(k, land.at(x, z, -0.12), { r: k.rand(0.2, 0.42), h: 0.16, cell: "fern", tint: k.pick([0x8a6a3a, 0x6a5a30, 0x7a8a40]) }); } ashore(k, [18.6, land.y(18.6, 14.6) + 0.5, 14.6], 0.7, plan.by(...TRIM)); k.prop("ocean_buoy", 16.4, land.y(16.4, 13.4), 13.4, 0.8, 0.8);
}

/** A boat turned over for the winter. */
const ashore = (k: Kit, p: V3, yaw: number, tint: number) => instead(k, () => skiff(k, p, yaw, { over: true, tint }), (g) => upturned(g, p, yaw, tint));

/** The west side, squared off for boats. */
function quay(k: Kit) {
  k.slab("castle", -WEST - 1, -18.4, -5, -0.14, 2.6, 18, { bevel: 0, tint: 0xd0ccc4 }); k.slab("concrete", -WEST - 1, -18.4, -0.14, 0.02, 2.6, 18, { bevel: 0.02, tint: 0xe0d8cc }); k.slab("concrete", -WEST - 1, -WEST - 0.4, 0.02, 0.32, 2.6, 18, { bevel: 0.05, tint: 0xd8dad6 });
  for (const z of [5.4, 15]) instead(k, () => { k.cyl("enamel", -WEST + 0.7, 0, z, 0.2, 0.15, 0.5, 12, { tint: IRON }); k.cyl("enamel", -WEST + 0.7, 0.5, z, 0.25, 0.25, 0.1, 12, { tint: IRON }); }, (g) => bollard(g, -WEST + 0.7, z, 0.02)); dyke(k, [-21.6, 7.4], [-19.2, 7.4], 0.02); for (const [x, y, z, a] of [[-20.6, 0.02, 11, 0.2], [-21.7, 0.02, 11.2, -0.1], [-21.1, 0.47, 11.1, 0.5], [-19.4, 0.02, 16.6, 0.9]] as const) instead(k, () => trap(k, x, y, z, a), (g) => pot(g, x, y, z, a)); barrels(k, [-20, 0.02, 14], 3); k.prop("lifebuoy", -20.3, 0.9, 7.12, 0);
  // the davit
  instead(k, () => { pole(k, paint("enamel", 0x3a5a6a), [-21.8, 0, 9.2], [-21.8, 3.6, 9.2], 0.1, true); beam(k, paint("enamel", 0x3a5a6a), [-21.8, 3.5, 9.2], [-24, 4.2, 9.2], 0.12); k.cable([-23.8, 4.1, 9.2], [-23.8, 1.4, 9.2], 0, 0.015); k.box("enamel", -23.8, 1.2, 9.2, 0.12, 0.22, 0.06, { solid: false, tint: IRON }); }, (g) => davit(g, -21.8, 9.2, 2.2));
}
/** A lobster pot, as far as anybody's knees can tell. */
function trap(k: Kit, x: number, y: number, z: number, yaw: number) { k.box("woodLight", x, y, z, 0.86, 0.06, 0.6, { yaw, bevel: 0, solid: false, tint: 0xb0a080 }); k.box("wood", x, y + 0.04, z, 0.8, 0.4, 0.54, { yaw, bevel: 0.08, tint: 0x6a7a70 }); for (const e of [-0.36, 0, 0.36]) { const c = Math.cos(yaw), s = Math.sin(yaw); k.box("woodLight", x + c * e, y + 0.02, z - s * e, 0.05, 0.46, 0.62, { yaw, bevel: 0.01, solid: false, tint: 0xd0c0a0 }); } }

/** The ground between the cottage and the tower. */
function yard(k: Kit) {
  // the old ring wall, broken where the paths come in
  for (const [a, b] of [[0.42, 0.98], [2.0, 2.62]] as const) { const at = (t: number): [number, number] => [Math.cos(t) * 8.8, Math.sin(t) * 8.8], n = 3; for (let i = 0; i < n; i++) { const p = at(a + ((b - a) * i) / n), q = at(a + ((b - a) * (i + 1)) / n); const y = Math.min(land.y(...p), land.y(...q)) - 0.02; dyke(k, p, q, y, 1.05);
    if (i) seen(k, (g) => { const yaw = -a - ((b - a) * i) / n; g.box("rubbleWall", p[0], y - 0.1, p[1], 0.5, 1.13, 0.46, { yaw, solid: false, bevel: 0, tint: 0xd0cec8 }); g.box("concrete", p[0], y + 1.03, p[1], 0.6, 0.11, 0.56, { yaw, solid: false, bevel: 0.02, tint: 0xd0d0cc }); }); } }
  // a whale's jaw over the path, from before anybody minded
  instead(k, () => { for (const e of [-1, 1]) limb(k, "paint", Array.from({ length: 13 }, (_, i): V3 => { const t = i / 12; return [-1.5 + e * 1.9 * Math.cos(t * 1.57) ** 0.75 * (0.9 + 0.1 * Math.sin(t * 3)), -0.2 + 4.2 * Math.sin(t * 1.57), 13]; }), (t) => 0.2 - t * 0.11, 8, { tint: 0xe8e0cc, cap: true }); }, (g) => { for (const e of [-1, 1]) jaw(g, -1.5 + e * 1.71, [-1.5, 4, 13 + e * 0.03], 0.1); pin(g, [-1.5, 4, 13]); });
  dyke(k, [3.4, 14.2], [8.4, 14.2], 0); dyke(k, [-11, 16.8], [-8.4, 16.8], 0); k.prop("wooden_crate_02", 5, 0, 13.4, 0.3); k.prop("wooden_crate_01", 9.6, 0, 11.6, 0.9); k.prop("wooden_crate_02", 10.7, 0, 11.4, 0.2); k.prop("wooden_crate_02", 10.6, 0.45, 11.5, 0.7); k.prop("barrel_03", -7.6, 0, 11, 0);
  // the washing's out again, for luck
  const c = plan.by(...TRIM); instead(k, () => { for (const x of [2.8, 9]) { k.box("wood", x, 0, 16.4, 0.1, 2.3, 0.1, { tint: 0xb89a78, solid: false }); } k.cable([2.8, 2.2, 16.4], [9, 2.2, 16.4], 0.14); for (const [x, w, d, t] of [[3.4, 1.5, 1.2, 0xf4f0e4], [5.4, 0.9, 0.8, c], [6.8, 1.7, 1.3, 0xf4f0e4]] as const) k.drape([x, 2.12, 16.4], [x + w, 2.1, 16.4], [x + w, 2.1 - d, 16.45], [x, 2.12 - d, 16.45], 0.12, t === c ? [c, 0xf4f0e4] : [t], 5); }, (g) => { for (const x of [2.8, 9]) g.box("wood", x, 0, 16.4, 0.1, 2.36, 0.1, { tint: 0xb89a78, solid: false, bevel: 0.012 }); washing(g, [2.8, 2.24, 16.4], [9, 2.24, 16.4], [["sheet", 0.35, 0xf4f0e4], ["socks", 2, c], ["shirt", 2.5, c], ["johns", 3.75, plan.by(0xe8dcc0, 0xb85a4a)], ["towel", 4.5, c], ["socks", 5.4, 0x8a8a90]]); });
  instead(k, () => { pole(k, paint("limewash"), [7, 0, 10.2], [7, 7.4, 10.2], 0.07); k.cyl("blocks", 7, 0, 10.2, 0.5, 0.4, 0.4, 10, { tint: 0xd8dad6 }); }, (g) => flagpole(g, 7, 10.2, 7.4)); k.drape([7.05, 7.3, 10.2], [7.05, 5.9, 10.2], [9.2, 5.8, 10.6], [9.2, 7.1, 10.6], 0.15, [0xf4f0e4, c, 0xf4f0e4], 3);
}

/** What came up this year: cabbages, onions, and whatever the geese left. */
function crop(g: Kit, what: number, x: number) {
  for (let i = 0; i < 10; i++) {
    const p: V3 = [x + 0.3 + (i % 5) * 0.45, 0.29, 31.6 + Math.floor(i / 5) * 0.6], l = luck(p, 70);
    if (what === 1) { clump(g, [p[0], 0.28, p[2]], "grass", 0.7 + l(0, 0.2), 0xb8d8a0); fruit(g, "onion", [p[0] + 0.03, 0.29, p[2]], l, { r: 0.05, whole: true }); clump(g, [p[0] + 0.22, 0.28, p[2] + 0.02], "grass", 0.6 + l(0, 0.2), 0xb8d8a0); }
    else if (what === 2 && !l.one(4)) { g.cyl("paint", p[0], 0.24, p[2], 0.026, 0.022, l(0.07, 0.14), 6, { solid: false, tint: 0xa8b888 }); if (l.one(2)) bush(g, [p[0], 0.25, p[2]], { r: 0.1, h: 0.08, cell: "big", far: true, tint: 0xb8a868 }); }
    else { fruit(g, "cabbage", [p[0], 0.38, p[2]], l, { r: l(0.13, 0.17), whole: true, ripe: l(0.1, 0.6) }); bush(g, [p[0], 0.27, p[2]], { r: 0.2, h: 0.12, cell: "big", far: true, tint: 0xb8d0a0 }); }
  }
}

/** Out of the wind behind the cottage: cabbages, coal, and somewhere to wake up. */
function garden(k: Kit) {
  // nobody can get round the far side of the end wall
  pare(k, () => stoneWall(k, land, [[-17, END], [EAST - 6, END]], { h: 1.5 }), (_x, y, z) => z > 0.5 || y < -0.5); stoneWall(k, land, [[-17, END], [-17.6, 28], [-17.6, 19]], { h: 1.4 }); stoneWall(k, land, [[EAST - 6, END], [EAST - 4.6, 28], [EAST - 5.6, 24.6]], { h: 1.4 }); dyke(k, [-7.4, 27.4], [-13.6, 27.4], 0, 1.5); dyke(k, [4.2, 27.4], [11, 27.4], 0, 1.5);
  for (const [i, x] of [-6, -2.6, 0.8].entries()) instead(k, () => { k.slab("wood", x, x + 2.4, -0.1, 0.28, 31.2, 32.6, { tint: 0xa89070, bevel: 0.02 }); k.slab("soil", x + 0.08, x + 2.32, 0.26, 0.3, 31.28, 32.52, { bevel: 0, solid: false }); for (let i = 0; i < 10; i++) bush(k, [x + 0.3 + (i % 5) * 0.45, 0.28, 31.6 + Math.floor(i / 5) * 0.6], { r: 0.2, h: 0.24, cell: "big", tint: 0xb8d0a0 }); }, (g) => bed(g, x, x + 2.4, 31.2, 32.6, (g) => crop(g, (i + plan.by(0, 1)) % 3, x)));
  quoins(k, () => mass(k, { x0: 11.6, x1: 15, z0: 30, z1: 33.4, floors: 1, style: { ...HOUSE, storey: 2.4 }, faces: ["x-", "x+", "z-", "z+"], blank: ["x-", "x+", "z-", "z+"], doors: [["x-", 31.6]] }), [11.6, 15, 30, 33.4], 0.78, 2.4, HOUSE.trim.tint); item(k, "crates", -12.2, 0, 35.6, Math.PI); item(k, "barrels", 7.4, 0, 35.6, Math.PI); item(k, "sacks", 2.6, 0, 26.05, 0); item(k, "bench", -1, 0, 26.05, 0); k.prop("wooden_ladder", -6.4, 0, 26.2, 0); fence(k, land, [[-15.8, 29.4], [-13, 29.4], [-13, 33]], { kind: "picket", h: 0.9 });
  for (let i = 0; i < 12; i++) { const p: V3 = [-15.8 + (i % 4) * 0.36 + (Math.floor(i / 4) % 2) * 0.18, 0.16 + Math.floor(i / 4) * 0.3, 24]; instead(k, () => k.cyl("bark", ...p, 0.17, 0.17, 1.6, 8, { pitch: Math.PI / 2, tint: 0xd8c0a0 }), (g) => log(g, p, 0.178, 1.6)); } k.prop("tree_stump_01", -13.6, 0, 24.6, 0); ashore(k, [12, 0.45, 26.4], 1.2, plan.by(0xe0dcd0, 0xd9a13a));
}

/** Where there's a floor over the ground, on both sides of the middle. */
const FLOORS = [[-7, 4, 18, 26], [-18, -12.6, 8, 13.6], [-19.4, -10.6, 0, 5]] as const;
/** The places nobody sees the ground: deep in the sea, under the tower and its doorstep, and under each floor. One bit each. */
const hidden = (x: number, y: number, z: number) => { const a = Math.abs(z); let q = +(y < SEA - 0.5) | (x * x + z * z < 25 ? 2 : 0); for (let i = 0; i < 3; i++) { const [x0, x1, z0, z1] = FLOORS[i]!; if (x >= x0 && x <= x1 && a >= z0 && a <= z1) q |= (z < 0 && z0 ? 32 : 4) << i; } return q; };
function middle(k: Kit) {
  // no ground under a floor or the doorstep, none under the sea, and no grass under solid rock
  bury(k, () => bared(k, () => land.build(k), ["greyRock", "gravel"]), hidden); tower(k); boathouse(k);
  for (const [x, z, r] of pools) { const n = 16; k.poly("river", Array.from({ length: n }, (_, i): V3 => { const a = (-i / n) * Math.PI * 2; return [x + Math.cos(a) * r, POOL - 0.3, z + Math.sin(a) * r]; }), [0, 1, 0], Array.from({ length: n }, (_, i): [number, number] => [Math.cos(i), Math.sin(i)]), 0xffffff, false, false); }
  for (const [s, out] of [[1, "NO VISITORS"], [-1, "ESPECIALLY YOU"]] as const) { const sign = (k: Kit, u: number) => signboard({ k, side: s > 0 ? "z-" : "z+", at: s * 18 }, out, u, 2.72, 0.24, { board: paint("wood", TRIM[s > 0 ? 0 : 1]) }); instead(k, () => sign(k, 0.8), (g) => sign(g, 1.9)); }
  // the rest of the reef, and the coast they'd rather be on
  for (const [x, z, r, h] of [[34, -12, 5, 3], [39, 9, 7, 5], [31, 30, 4, 3], [-38, 22, 5, 4], [-42, -14, 7, 5], [-33, -34, 4, 3], [12, 55, 6, 4], [-14, -56, 7, 5], [48, -36, 9, 8]] as const) boulder(k, [x, SEA - 1.5, z], r, h, { s: "greyRock", tint: 0xc8c4bc }); horizon(k, "sea", { r: 90, y: SEA }); for (let i = 0; i < 26; i++) { const side = i % 4, u = k.rand(-1, 1), x = side < 2 ? u * 24 : (side === 2 ? -27 : 28) + k.rand(-1, 2), z = side < 2 ? (side ? -46 : 46) + k.rand(-2, 3) : u * 42; if (side === 2 && Math.abs(z) < 21) continue; const r = k.rand(1.2, 3.2); boulder(k, [x, SEA - 0.6, z], r, r * k.rand(0.7, 1.2), { s: "greyRock", tint: 0xc4c0b8 }); }
  bury(k, () => tufts(k, land, [-17, 11.5], [-34, 34], 700, { size: 0.62, ok: (x, z) => { const a = Math.abs(z); return !(x < -10 && a < 5.4) && !(x < -11.2 && a > 7.6 && a < 14) && !(x > -7.2 && x < 9.8 && a > 17.8 && a < 26.2); } }), (x, _y, z) => +(Math.hypot(x, z) < 5.25), "leaves"); for (let i = 0; i < 60; i++) { const x = k.rand(-17, 11), z = k.rand(19, 34) * (i % 2 ? 1 : -1); if (Math.abs(x + 1.5) > 7) clump(k, land.at(x, z), "flower", 0.7, 0xffd0e0); }
  unmet(k, SEA - 0.1, [[-WEST - 2, -1.6, -END - 2], [EAST + 2, 21, END + 2]]);
  hemIn(k, [-WEST - 0.1, EAST], [-END - 0.3, END + 0.3], 34, -6);
}

/** Over the life jackets: a shelf on brackets with the tins on it, and pegs under it to hang the jackets from. */
function shelf(g: Kit, e: number) {
  const X = -10.83, z0 = e * 3.64; g.box("woodLight", X - 0.16, 2.3, z0, 0.32, 0.035, 2.1, { solid: false, bevel: 0.008, tint: 0xd0b890 }); g.box("woodLight", X - 0.015, 2.1, z0, 0.03, 0.11, 2.1, { solid: false, bevel: 0, tint: 0xb89a70 });
  for (const u of [-0.85, 0, 0.85]) { beam(g, paint("woodLight", 0xb89a70), [X - 0.02, 2.06, z0 + u], [X - 0.27, 2.29, z0 + u], 0.04, 0.04); } for (let i = 0; i < 3; i++) pole(g, paint("woodLight", 0xd8c098), [X - 0.02, 2.13, e * (3.02 + i * 0.62)], [X - 0.13, 2.16, e * (3.02 + i * 0.62)], 0.014, false, 6);
  const l = luck([X, 2.3, z0], 71); for (const [i, u] of [-0.9, -0.62, -0.3, 0.35, 0.62, 0.9].entries()) { const p: V3 = [X - 0.16 + l(-0.04, 0.04), 2.335, z0 + u]; if (i === 1) mug(g, p, l); else if (i === 4) bottle(g, p, l); else if (i === 2) crock(g, "jug", p, 0.075, 0.18, l); else { const r = l(0.055, 0.085), h = l(0.1, 0.17), t = l.pick([0xb8443a, 0x2f6688, 0xd8a83a, 0x5a7a4a, 0xe0dcd0]); g.cyl("enamel", ...p, r, r, h, 10, { solid: false, tint: t }); g.cyl("enamel", p[0], p[1] + h, p[2], r + 0.004, r + 0.004, 0.012, 10, { solid: false, tint: 0xa8aaa8 }); } }
}

/** Straddles the slip, doors at both ends, wide open to the water. */
function boathouse(k: Kit) {
  const [x0, x1] = [-19.4, -10.6]; building(k, { x0, x1, z0: -5, z1: 5, floors: 1, ridge: "x", style: BOATS, blank: ["x-", "x+", "z-", "z+"], dress: [null], doors: [["z+", -13], ["z-", -13], ["x-", 0, 0, { w: 4.6, h: 3.2, bare: true }], ["x+", 0, 0, { w: 1.8 }]] });
  placed(k, [-15.5, 0.02, 0], -Math.PI / 2, () => fishingBoat(k, [0, 0, 0], 0, { tint: 0xd8742a, ashore: true }), { scale: 0.76 }); for (const e of [-1, 1]) { instead(k, () => k.box("woodLight", -11, 2.6, e * 3.2, 0.3, 0.05, 2, { solid: false }), (g) => shelf(g, e)); for (let i = 0; i < 3; i++) k.prop("life_jacket", -10.95, 1.3, e * (3.02 + i * 0.62), -Math.PI / 2); item(k, "bench", -17.4, 0.012, e * 4.7, e > 0 ? Math.PI : 0); k.lamp([-13, 3, e * 3], 0xfff0dc, 14, 9); k.lamp([-17.5, 3, e * 3], 0xfff0dc, 14, 9); }
  // the slip, its rails, and the plank across it
  prism(k, paint("concrete", 0xb8b8b0), "z", -2.6, 2.6, [[-19.2, 0.01], [-26, -3], [-26, -5], [-19.2, -5]]); for (const z of [-0.9, 0.9]) beam(k, paint("plating", 0x9a8a80), [-19, 0.1, z], [-25.6, -2.74, z], 0.12, 0.12); for (const e of [-1, 1]) k.slab("castle", -WEST - 1, -19.4, -5, -0.02, e * 2.6 - 0.1, e * 2.6 + 0.1, { bevel: 0, tint: 0xc8c4bc }); landing(k, -21.9, -20.5, 0.14, -2.9, 2.9, { kind: "wood" });
}

function fights(house: Built, hut: Built) {
  const far = { marksman: true }; plan.guard(house.windows[1]!, far); plan.guard(house.windows[0]!); plan.guard(house.doors[0]!.slice(0, 1)); plan.guard(hut.windows[0]!); plan.guard(hut.doors[0]!.slice(0, 1));
  plan.post([13, WALL, 6.2], [13, WALL, 8.7], far); plan.post([12.8, WALL, 12], [13.1, WALL, 9.2]); plan.post([12.7, WALL, 3], [12.4, WALL, 2]); plan.post([-13.6, HUT.storey, 12.4], [-13.4, HUT.storey, 9], far);
  plan.row(0, {}, [4.4, 15.2, 5.6, 15], [8.6, 15.4, 9.4, 13.6], [-9.2, 17.7, -8, 17.4], [-9.6, 6, -9.4, 3.4], [7.6, 25.6, 10.4, 25], [-9, 26.2, -9.2, 24], [10.2, 17.8, 10.8, 16], [-20.4, 8.4, -21.8, 6.4], [-20.4, 12.4, -21.9, 13.6], [-12, 3.9, -12.9, 2.6], [-18.6, 3.6, -20.2, 3.4], [-6, 12.4, -5, 10.6]);
  for (const [a, b, c, d] of [[15.2, 9.4, 17.8, 9], [20.6, 11.4, 19.4, 9.6], [15.6, 5.2, 17.2, 4], [19.6, 18.4, 18.6, 16.4]] as const) plan.post([a, land.y(a, b), b], [c, land.y(c, d), d]);
  const at = (t: number, q: number): V3 => [Math.cos(t) * q, GALLERY, Math.sin(t) * q]; plan.post(at(1.9, 4.2), at(1.35, 4.8), far); plan.post(at(2.7, 4.3), at(2.2, 4.8), far);
}

const g = (x: number, z: number): V3 => [x, land.y(x, z), z], over = (l: V3[]): V3[] => [...l, ...l.map((p) => plan.twinOf(p)).reverse()];
/** Up the south stair. */
const climb = (): V3[] => { const { wind } = TOWER, up = Array.from({ length: 10 }, (_, i): V3 => { const t = i / 9, a = Math.PI / 2 + 0.1 + t * wind * Math.PI * 2; return [Math.cos(a) * 2, base + rise * t, Math.sin(a) * 2]; }); return up; };
const lamproom: MapPlan = {
  id: "lamproom", sound: { music: "quarry", bed: "freighter" }, bounds: { min: [-WEST - 0.6, -5.6, -END - 0.8], max: [EAST + 0.6, 21, END + 0.8] },
  sky: { ...MOODS.highNoon.sky, sunAzimuth: 1.35 }, look: { ...MOODS.highNoon.look, exposure: 0.74, haze: 0.0012 },
  wide: { cell: 0.5, roof: 13, reach: 1, snipers: 3 }, uniform: { enemy: 0xd8562f, friend: 0x2f7fa8 },
  lanes: plan.lanes(
    over([[-4, 0, 33.6], [-4.6, 0, 28.6], [-4.6, 0, 24.8], [-1.5, 0, 20], [-1.5, 0, 16], [-1.5, 0, 11], g(-5.4, 5), g(-6.6, 1)]),
    over([[4, 0, 33.6], [12.6, 0, 28.6], [13, 0, 21.4], [13, WALL, 16.6], [13, WALL, 8], [12.8, WALL, 3]]),
    over([[6, 0, 33.6], [13.6, 0, 28.4], g(16.6, 23.4), g(18.8, 19.6), g(17.4, 9.4), g(17, 5), g(16.6, 0.8)]),
    over([[-8, 0, 33.6], [-15.4, 0, 27], [-15.4, 0, 16], [-15.4, 0, 12.6], [-14.4, 0, 9.4], [-13, 0, 6.4], [-13, 0, 3.6], [-11.6, 0, 1.4]]),
    over([[-10, 0, 33.6], [-10, 0, 28.6], [-9.6, 0, 20], [-20, 0, 15.6], [-21.2, 0, 8.6], [-21.2, 0, 3.6], [-21.2, 0.14, 0.8]]),
    [[-1.5, 0, 16], g(0, 7), ...climb()],
  ),
  spawns: plan.spawns([[-9, 0, 34.4], [-5, 0, 34], [-1.4, 0, 34.4], [2.4, 0, 34], [6, 0, 34.2], [9.4, 0, 33], [-3, 0, 29.6], [4, 0, 29.8]]),
  posts: plan.posts, menu: { pos: [13, 5.2, 23], look: [-3.4, 5.6, -2] },
  ambience: [{ cue: "waves", at: [EAST, -1, 4], radius: 26, gain: 0.7 }, { cue: "waves", at: [-WEST, -1, 0], radius: 24, gain: 0.7 }, { cue: "wind", at: [0, GALLERY, 0], radius: 40, gain: 0.5 }, { cue: "creak", at: [-15, 2, 0], radius: 11, gain: 0.5 }],
  build: (k) => plan.build(k, half, middle),
};
export default lamproom;
