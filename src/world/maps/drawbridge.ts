import { STONE_OUTER, along } from "./drawbridge/seams";
import type { Kit, MapPlan } from "../kit";
import { instead } from "../parts/hand";
import { building, mass, STYLES, type Built, type Style } from "../parts/buildings";
import { around, beam, IRON, paint, pole, prism, STONE, type Rect, type V2, type V3 } from "../parts/forms";
import { broadleaf, bush, reeds, tufts } from "../parts/green";
import { boulder, clamp, ground, hemIn, mix, noise, scatter, stones, type Land } from "../parts/ground";
import { item, signboard } from "../parts/inside";
import { lowWall, ruin } from "../parts/masonry";
import { lit } from "../parts/moods";
import { cable, hung } from "../parts/hung";
import { crumbles } from "../parts/loose";
import { Plan, type Spot } from "../parts/plan";
import { skiff } from "../parts/vehicles";
import { bridge, landing, mouth, rail, stairs, takeoff, tunnel, wallLamp } from "../parts/ways";
import { bale, baleStack, barrels, campfire, crates, fence, level, stall, tent } from "../parts/yard";
import { shade } from "../steelwork";
import { wholeChurch, wholeFarm } from "./drawbridge/repaired";
import { cart, gabions, mantlet, palisade, siegeTower, stakes, trebuchet } from "./drawbridge/camp";
import { ASHLAR, banner, BED, DEEP, DRESSED, drum, hanging, SLABS, WALK, wall } from "./drawbridge/stone";

/*
 * A castle in the middle of being taken. Team 0 has the castle (z 0 to 78), team 1 the camp in front of it (z -11 to -80).
 * Ways in: over the drawbridge, up the siege tower and down onto the wall, through the breach, up the drain from the moat, by boat through the water gate, and round the back over the postern bridge.
 * Up high: the wall walk goes all the way round. The keep looks down on it, and the siege tower, two trebuchets, a second tower and the chapel look back.
 */
const plan = new Plan("none"), X = 36, BACK = 78, IN = X - DEEP, EDGE = 55, CAMP = -81, PALE = -62;
const MOAT = [6, 11] as const, TOWER: V3 = [-20, 0, -4.4], DOCK: Rect = [-IN, -26, 31, 37.4], WELL: Rect = [-29.2, -26.8, 16, 20.7], RED = [0xb03a2c, 0xf0e0c0, 0xb03a2c], BLUE = [0x2f5f94, 0xf0e4c8, 0x2f5f94];
/** hills, once you're well past the edge */
const rise = (x: number, z: number) => { const t = clamp((Math.max(Math.abs(x) - EDGE, CAMP - z, z - BACK) - 35) / 110); return t * t * (3 - 2 * t); }, oak = paint("woodLight", 0xc49c78);

/** The ground it all stands on. Before there was a castle nobody had `dug` a moat, and `trod` says where feet have worn the grass off instead. */
export const earth = (dug: boolean, trod?: (x: number, z: number) => number) => ground({
  x: [-EDGE, EDGE], z: [CAMP, BACK + 12], s: "grass", tint: 0xf4f4dc, beyond: 170, steep: null,
  height: (x, z) => {
    const d = Math.hypot(Math.max(Math.abs(x) - X, 0), Math.max(-z, z - BACK, 0)), field = clamp((d - 13) / 9) * (z < 0 ? 1 : 0.4), far = clamp((Math.max(Math.abs(x) - EDGE, CAMP - z, 0)) / 40);
    const hump = (a: number, b: number, w: number, h: number) => h * Math.exp(-((x - a) ** 2 + (z - b) ** 2) / (w * w)), y = (noise(x / 14 + 3, z / 14) - 0.5) * 0.9 + hump(0, -34, 11, -0.5) + hump(-44, -30, 9, 1.3) + hump(46, -40, 10, 1.5) + far * 5 * noise(x / 40, z / 40 + 7) + 44 * rise(x, z) * (0.35 + noise(x / 60 + 2, z / 60));
    return dug && d < MOAT[1] ? mix(BED, 0, clamp((d - MOAT[0]) / (MOAT[1] - MOAT[0]))) : y * field;
  },
  ways: [{ pts: [[0, -11], [0.5, -26], [-1.5, -44], [0, -62], [0, -84], [6, -130]], w: 4.4, s: "soil", track: true, shoulder: 5, tint: 0xf0dcc0 }],
  pads: [{ x: 0, z: PALE - 0.5, w: 84, d: 8, y: 0.1, fade: 4 }, { x: -31, z: -38, w: 9, d: 14, y: 2.3, fade: 5 }, { x: 35, z: -31, w: 9, d: 14, y: 0.9, fade: 4 }, { x: 32.5, z: -54, w: 20, d: 11, y: 1.1, fade: 4 }, { x: 13, z: -46, w: 9, d: 10, y: 0.1, fade: 3 }, { x: 0, z: -12.5, w: 7, d: 4, y: 0, fade: 2 }, { x: -15.5, z: -44.7, w: 12, d: 10.4, y: 0, fade: 3 }],
  patches: [{ s: "soil", tint: 0xe8d8c4, where: trod ?? ((x, z) => { const d = Math.hypot(Math.max(Math.abs(x) - X, 0), Math.max(-z, z - BACK, 0)), trod = z < 0 ? clamp(1.5 - Math.abs(z + 40) / 34) * clamp(1.4 - Math.abs(x) / 46) : 0; return Math.max(clamp((9.2 - d) / 2), trod * clamp((noise(x / 7, z / 7 + 2) - 0.36) * 4)); }) }],
});
const land = earth(true);

// ---------------------------------------------------------------- the castle
const FOOT = { ...paint("rubbleWall", 0xe8ece0), high: 1.1 }, KEEP: Style = { ...STYLES.castle, wall: paint("castle", 0xfff8ec), inner: paint("limewash", 0xf0e4d4), roof: { kind: "merlons", m: SLABS }, trim: DRESSED, base: FOOT, window: { ...STYLES.castle.window, every: 4.4 } }, TOWERS: Style = { ...STYLES.castle, storey: 3.5, wall: ASHLAR, inner: paint("limewash", 0xf0e4d4), roof: { kind: "merlons", m: SLABS }, trim: DRESSED, base: FOOT, window: { ...STYLES.castle.window, every: 3.8 } };
const PLASTER: Style = { ...STYLES.timbered, thick: 0.3 }, OCHRE: Style = { ...PLASTER, wall: paint("limewash", 0xf4d8a8), window: { ...PLASTER.window, shutters: [0x3f6a58, 0x4a7a62] }, door: { ...PLASTER.door, tint: 0x3f6a58 } }, ROSE: Style = { ...PLASTER, wall: paint("limewash", 0xf0d4c0) };
const low = (k: Kit, a: V2, b: V2, y: number) => lowWall(k, a, b, y, 0.95, paint("rubbleWall", 0xf4ece0));
interface Stones { south: Spot[]; sides: Spot[]; gate: Built; west: Built; east: Built; keep: Built; drums: Spot[]; inn: Built; hall: Built; bakery: Built }

/** Furnishes the keep, whose rooms are laid out as if their corners were square. The first two barrels would stand inside the round one, so they go further along the wall. The dice never hear of it. */
function clearOfTurret<T>(k: Kit, make: () => T): T {
  const prop = k.prop; let moved = 0; k.prop = (id, x, ...rest) => { prop.call(k, id, id === "barrel_03" && moved++ < 2 ? x + 1.1 : x, ...rest); }; try { return make(); } finally { k.prop = prop; }
}

/** The gatehouse, and the square towers at the two front corners. */
export function gatehouse(k: Kit) {
  const slit = { w: 1.1, h: 1.45, sill: 0.95 };
  const gate = building(k, { x0: -8, x1: 8, z0: -1.5, z1: 10.6, floors: 3, style: TOWERS, doors: [["z-", 0, 0, { w: 3.6, h: 3.15, bare: true }], ["z+", 0, 0, { w: 3.6, h: 3.15, bare: true }], ["x-", 1.3, 2, { w: 1.3, bare: true }], ["x+", 1.3, 2, { w: 1.3, bare: true }]], windows: [["z-", -2.4, 2, slit], ["z-", 2.4, 2, slit], ["z+", 0, 1, { w: 1.8, h: 1.7, sill: 0.95 }]], stairs: [{ side: "x-", from: 3.9, toward: "+" }], head: "open", walls: [["z", -2.6, [2]], ["z", 2.6, [3]]], dress: [null, "barracks", "store"], clear: [[-3, 3, -2, 11]] });
  const corner = (s: 1 | -1) => building(k, { x0: s < 0 ? -40 : 31, x1: s < 0 ? -31 : 40, z0: -3.5, z1: 5.5, floors: 3, style: TOWERS, doors: [[s < 0 ? "x+" : "x-", 4, 0, { w: 1.2 }], [s < 0 ? "x+" : "x-", 1.3, 2, { w: 1.2, bare: true }], ["z+", s * 34.7, 2, { w: 1.3, bare: true }]], windows: [["z-", s * 35.5, 1, slit], ["z-", s * 35.5, 2, slit]], stairs: [{ side: "z-", from: s < 0 ? -38.6 : 38.6, toward: s < 0 ? "+" : "-" }], dress: ["store", "barracks", null] }), west = corner(-1), east = corner(1);
  for (const s of [-1, 1]) k.slab("rubbleWall", s * 35.5 - 4.7, s * 35.5 + 4.7, BED - 0.4, -0.02, -3.7, 5.5, { bevel: 0, tint: 0xe8ece0 }); k.slab("rubbleWall", -8.2, 8.2, BED - 0.4, -0.02, -1.7, 2.6, { bevel: 0, tint: 0xe8ece0, draw: { min: [0, 0, 0.018], max: [0, 0, -0.018] } });
  return { gate, west, east };
}
/** The walls between them and round the back. Without a moat there's no drain, no water gate and nothing for a siege tower to stand on. */
export function curtain(k: Kit, moat = true) {
  const weakOn = (run: "x" | "z", line: number, half = 0) => along(STONE_OUTER, run, line).filter((p) => !half || p * half > 0);
  const south = [
    ...wall(k, "z-", 0, -31, -8, moat ? { gaps: [[TOWER[0], 3.4]], open: [[-15.5, 5]], gate: { at: -28, w: 2, h: 2.3, sill: BED } } : { weak: weakOn("x", 1.3, -1) }),
    ...wall(k, "z-", 0, 8, 17.4, { stairs: { from: 9.2, toward: "+" } }), ...wall(k, "z-", 0, 26.6, 31, moat ? {} : { weak: weakOn("x", 1.3, 1) }),
  ];
  const sides = [
    ...wall(k, "x-", -X, 5.5, BACK - DEEP, { ...(moat ? { gate: { at: 34, w: 3.4, h: 3.5, sill: BED }, open: [[45.5, 7]] as [number, number][] } : { weak: weakOn("z", -34.7) }), stairs: { from: 9.2, toward: "+" }, buttress: [14, 24, 44, 54, 66] }),
    ...wall(k, "x+", X, 5.5, BACK - DEEP, { gate: { at: 38, w: 2.1, h: 2.6 }, stairs: { from: 62, toward: "-" }, ...(moat ? { open: [[51, 4]] as [number, number][] } : { weak: weakOn("z", 34.7) }), buttress: [12, 22, 50, 60, 70] }),
    ...wall(k, "z+", BACK, -X, X, { stairs: { from: -12, toward: "-" }, ...(moat ? { open: [[0, 2.4]] as [number, number][] } : { weak: weakOn("x", 76.7) }) }),
  ];
  for (const s of [-1, 1]) k.slab(SLABS.surf, Math.min(s * X, s * IN), Math.max(s * X, s * IN), WALK - 0.26, WALK - 0.001, BACK - DEEP, BACK, { bevel: 0, tint: SLABS.tint });
  const drums = [...drum(k, -9.4, -3, 2.9, BED - 0.4, 12.2, [[140, 350]]), ...drum(k, 9.4, -3, 2.9, BED - 0.4, 12.2, [[190, 400]]), ...drum(k, -X, BACK, 3.6, BED - 0.4, 8.4, [[20, 250]]), ...drum(k, X, BACK, 3.6, BED - 0.4, 8.4, [[-70, 160]])];
  // steps from the gatehouse roof up to its round towers, and from the walk to the corner ones
  for (const s of [-1, 1]) { k.box("wood", s * 6.6, 10.5, -0.35, 1.3, 0.85, 1.1, { tint: 0xa88868 }); k.box("slab", s * 33.6, WALK, 75.5, 1.2, 0.7, 1.2, { tint: SLABS.tint }); }
  return { south, sides, drums };
}
function castle(k: Kit): Stones {
  floor(k); const { gate, west, east } = gatehouse(k), { south, sides, drums } = curtain(k), slit = { w: 1.1, h: 1.45, sill: 0.95 };
  breach(k); span(k); portcullis(k);
  const K = 12, keep = clearOfTurret(k, () => building(k, { x0: -9, x1: 9, z0: 44, z1: 60, floors: 3, style: KEEP, doors: [["z-", 0, 0, { w: 2.2 }], ["z+", 0, 0, { w: 1.8 }], ["x-", 51.6, 1, { w: 1.5 }], ["z+", 0, 2, { w: 1.5, bare: true }]], windows: [["z-", -4.4, 1, slit], ["z-", 4.4, 2, slit], ["x+", 52, 1, slit]], balconies: [["z-", 0, 1, { w: 1.7 }]], stairs: [{ side: "x+", from: 58.2, toward: "-" }], dress: ["tavern", "home", "barracks"], clear: [[-2, 2, 44, 60]], chimneys: [] }));
  const turrets = ([[-9, 44, 100, 350], [9, 44, 190, 440], [-9, 60, 10, 260], [9, 60, -80, 170]] as const).flatMap(([x, z, a, b]) => drum(k, x, z, 2, 0, K + 1.7, [[a, b]])); drums.push(...turrets.filter((_, i) => i % 2 === 0));
  // the outside stair to the keep's first floor, and the bridge from the wall at the back to its second
  const [, , hz] = stairs(k, -10.1, 0, 44.6 + 1.6, "z+", 1.6, 4, { m: paint("castle", 0xfff4e4), rails: [1], run: 4.4, rail: "wood" }); k.slab("slab", -11, -9, 3.7, 4, hz - 0.02, 53, { bevel: 0, tint: SLABS.tint }); rail(k, [-10.95, 4, hz], [-10.95, 4, 53], "wood"); rail(k, [-10.95, 4, 52.95], [-9.05, 4, 52.95], "wood"); for (const z of [hz + 0.2, 52.7]) k.box("blocks", -10.8, 0, z, 0.4, 3.7, 0.4, { tint: 0xe8dccc });
  bridge(k, [0, WALK, BACK - DEEP], [0, 8, 60], { kind: "plank", w: 2.2, bed: 0 });
  hanging({ k, side: "z-", at: 44 }, -3, 10.8, 1.5, 4.6, BLUE, 0); hanging({ k, side: "z-", at: 44 }, 3, 10.8, 1.5, 4.6, BLUE, 1); hanging({ k, side: "z-", at: -1.5 }, 0, 9.6, 2.1, 3.6, BLUE);
  banner(k, [-9, K + 1.7, 44], BLUE, 5); banner(k, [9, K + 1.7, 60], BLUE, 5); banner(k, [-39, 10.5, -2.9], BLUE, 3.6); banner(k, [39, 10.5, -2.9], BLUE, 3.6); banner(k, [9.4, 12.2, -4.2], BLUE, 4.2);
  return { south, sides, gate, west, east, keep, drums, ...bailey(k) };
}

/** The bailey's own ground, laid over a hollow the depth of the moat, so there's room for a drain and a dock under it. */
export function floor(k: Kit) {
  const holes = [DOCK, WELL]; for (const [a, b, c, d] of around([-IN, IN, DEEP, BACK - DEEP], holes)) k.slab("gravel", a, b, -0.5, 0, c, d, { bevel: 0, tint: 0xd8dcd4 });
  for (const [a, b, c, d] of [[-4.6, 4.6, 10.6, 44], [-14, -4.6, 33, 42], [4.6, IN, 36.8, 41.4], [-3, 3, 60, 66], [-24, 22, 62.5, 66]] as Rect[]) k.slab("cobble", a, b, -0.02, 0.016, c, d, { bevel: 0, solid: false, tint: 0xf0e4d4 });
  for (const [a, b, c, d] of [[22.5, IN, 9, 26], [-IN, -20, 60, 74], [11.6, 30, 67, 74]] as Rect[]) k.slab("grass", a, b, -0.02, 0.012, c, d, { bevel: 0, solid: false, tint: 0xf4f4dc });
  // the drain, up from the moat into the inn's yard
  const x = -28, m = paint("oldBrick", 0xe8dcd4); tunnel(k, [x, BED, 0.3], [x, BED, 16], 2, 2.2, { stream: true, kind: "concrete", draw: { floor: 0.035, jamb: 0.015 } }); stairs(k, x, BED, 16, "z+", 2, -BED, { m: paint("blocks", 0xdcd4cc) }); for (const [a, b] of [[WELL[0] - 0.3, WELL[0] + 0.2], [WELL[1] - 0.2, WELL[1] + 0.3]] as const) k.slab(m.surf, a, b, BED - 0.4, -0.02, 15.9, WELL[3] + 0.3, { bevel: 0, tint: m.tint }); k.slab(m.surf, x - 1.4, x + 1.4, BED + 2.2, -0.02, 15.7, 16, { bevel: 0, tint: m.tint, draw: { min: [0, -0.018, 0], max: [0, 0, 0.018] } });
  for (const [a, b] of [[[WELL[0], 0, 16], [WELL[0], 0, 20.4]], [[WELL[1], 0, 16], [WELL[1], 0, 20.4]], [[WELL[0], 0, 16], [WELL[1], 0, 16]]] as [V3, V3][]) rail(k, a, b, "wood"); mouth({ k, side: "z-", at: -0.02 }, x, BED, 2, 2); k.lamp([x, -0.6, 17.6], 0xffc080, 9, 7);
  // the dock behind the water gate: walls, water, a quay along one side and steps
  const [a, b, c, d] = DOCK; k.slab("blocks", a, b, BED - 0.4, BED - 0.06, c, d, { bevel: 0, tint: 0xb8b4a0 }); for (const [p, q, r, s] of [[a, b, c - 0.5, c], [a, b, d, d + 0.5], [b, b + 0.5, c - 0.5, d + 0.5]] as Rect[]) k.slab("blocks", p, q, BED - 0.4, -0.02, r, s, { bevel: 0, tint: 0xd8d0c4, draw: { min: [p === b ? -0.02 : 0, 0, r === d ? -0.02 : 0], max: [0, 0, s === c ? 0.02 : 0] } });
  k.slab("river", a - DEEP, b, BED + 0.4, BED + 0.44, c + 0.02, d - 0.02, { solid: false, bevel: 0 }); stairs(k, -31.8, BED, d - 0.85, "x+", 1.6, -BED, { m: paint("blocks", 0xdcd4cc), run: 4.6 }); k.slab("blocks", -27.2, b, BED, 0, d - 1.7, d, { bevel: 0, tint: 0xdcd4cc }); skiff(k, [-30.6, BED + 0.42, 32.6], 1.4, { tint: 0x3f6f8a });
  for (const [p, q] of [[[a, 0, c], [b, 0, c]], [[b, 0, c], [b, 0, d - 1.7]], [[a, 0, d], [-27.2, 0, d]]] as [V3, V3][]) rail(k, p, q, "wood"); for (let z = 32.6; z < 35.8; z += 0.42) k.box("enamel", -X + 0.5, -0.6, z, 0.07, 1.1, 0.07, { tint: IRON, solid: false, bevel: 0 });
}

/** The wall that came down: a heap of it either side to climb, and one tooth left standing in the gap to jump from. */
export function breach(k: Kit) {
  const heap = (x: number, z: number) => { const side = clamp(Math.min(x - 13.5, 30.5 - x) / 4.5), run = z < 0.6 ? mix(BED - 0.5, 2.3, clamp((z + 9.4) / 10)) : mix(2.3, -0.45, clamp((z - 1.6) / 7)), foot = z < 0.6 ? BED - 0.5 : -0.45; return mix(foot, run, side * side * (3 - 2 * side)) + (noise(x * 0.9, z * 0.9) - 0.5) * 0.5; };
  k.field("rubble", { x0: 13, z0: -10, step: 1, nx: 18, nz: 20 }, heap, (x, z) => { const v = 0.85 + 0.3 * noise(x / 2, z / 2); return [v * 0.62, v * 0.54, v * 0.42]; }, { skip: (x, z) => Math.max(heap(x, z), heap(x + 1, z + 1), heap(x, z + 1), heap(x + 1, z)) < (z < 0 ? BED - 0.1 : -0.05) });
  k.box(ASHLAR.surf, 22, BED - 0.4, 1.3, 3.4, WALK - BED + 0.4, DEEP, { tint: ASHLAR.tint, bevel: 0.06 }); for (const e of [-1, 1]) takeoff(k, [22 + e * 1.62, 0.3], [22 + e * 1.62, 2.3], WALK); takeoff(k, [17.3, 0.4], [17.3, 2.3], WALK); takeoff(k, [26.7, 0.4], [26.7, 2.3], WALK);
  // where it broke: courses sticking out by different amounts, showing the rubble inside
  for (const [x, s] of [[17.4, 1], [26.6, -1], [20.3, -1], [23.7, 1]] as const) { k.slab("rubble", x + s * 0.005, x + s * 0.03, 0, WALK - 0.4, 0.35, DEEP - 0.35, { solid: false, bevel: 0, tint: 0xf0e4d4 }); for (let y = 0.4; y < WALK - 1; y += 0.48) for (const z of [0.28, DEEP - 0.28]) { const w = k.rand(0.05, 0.42); k.box(ASHLAR.surf, x + s * w * 0.45, y, z, w, 0.46, k.rand(0.4, 0.55), { tint: shade(ASHLAR.tint, k.rand(0.86, 1.06)), bevel: 0.05, solid: false }); } }
  for (const [x, z, s] of [[16.6, -4.2, 1.1], [27.2, -3, 1.2], [20.2, 5.4, 1.0], [26.6, 6, 1.15], [23.8, -6.2, 0.9], [17.2, 6.8, 0.8], [29.4, 9.4, 0.9], [15.4, 10.2, 0.8]] as const) k.box(ASHLAR.surf, x, Math.max(heap(x, z), z > 0 ? 0 : BED) - 0.3, z, s * 1.5, s * 1.05, s, { yaw: k.rand(0, 3), pitch: k.rand(-0.2, 0.2), roll: k.rand(-0.25, 0.25), tint: shade(ASHLAR.tint, k.rand(0.88, 1.05)), bevel: 0.08 });
  for (let i = 0; i < 230; i++) { const x = k.rand(14.5, 29.5), z = k.rand(-9, 9.5), s = 0.12 + 0.5 * k.rand() ** 2; k.box("castle", x, Math.max(heap(x, z), z > 0 ? 0 : BED) - s * 0.3, z, s * k.rand(1.1, 1.8), s, s, { yaw: k.rand(0, 3), roll: k.rand(-0.4, 0.4), pitch: k.rand(-0.3, 0.3), solid: false, tint: shade(0xf0e8dc, k.rand(0.75, 1.05)), bevel: 0 }); }
  // the roof timbers of the walk, hanging out of it
  for (const [a, b] of [[[17.2, 6.7, 2.4], [19.8, 2.9, 4.6]], [[27, 6.7, 1.8], [25.6, 3, 4.4]]] as [V3, V3][]) beam(k, oak, a, b, 0.24, 0.26);
}

/** The drawbridge and its chains. */
export function span(k: Kit) {
  bridge(k, [0, 0.04, -11.6], [0, 0.04, -1.4], { kind: "plank", w: 4.6, bed: BED }); for (const s of [-1, 1]) { const a: V3 = [s * 2.15, 5.7, -1.6], b: V3 = [s * 2.15, 0.15, -8.6]; const at = (t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t) - 0.35 * 4 * t * (1 - t), mix(a[2], b[2], t)];
    // two links to a stretch: a knock runs down it to the bridge and back
    cable(k, Array.from({ length: 14 }, (_, i) => at(i / 13)), (_, i) => i === 0 || i === 13, (_, _b, j) => { for (const i of [j * 2, j * 2 + 1]) k.box("rust", ...at((i + 0.5) / 26), i % 2 ? 0.13 : 0.05, 0.05, 0.3, { pitch: 0.67, solid: false, bevel: 0, tint: 0x9a9088 }); }, { fast: 9 });
    k.box("limewash", s * 2.15, 5.5, -1.56, 0.5, 0.5, 0.2, { solid: false, tint: STONE }); }
}
/** The portcullis, and what the porter keeps. */
export function portcullis(k: Kit) {
  hung(k, [0, 3.55, -0.4], () => { for (let x = -1.7; x < 1.8; x += 0.425) { k.box("rust", x, 2.45, -0.4, 0.09, 1.1, 0.09, { solid: false, bevel: 0, tint: 0x8a8480 }); k.cyl("rust", x, 2.25, -0.4, 0.01, 0.06, 0.2, 4, { solid: false, tint: 0x8a8480 }); } for (const y of [2.6, 2.95]) k.box("rust", 0, y, -0.4, 3.5, 0.08, 0.06, { solid: false, bevel: 0, tint: 0x8a8480 }); }, { yoke: [0, 1], weight: 1, most: 0.05, dies: 0.9 });
  wallLamp({ k, side: "x+", at: -2.5 }, 6, 2.1, 9); wallLamp({ k, side: "x-", at: 2.5 }, 6, 2.1, 9); for (const s of [-1, 1]) { k.box("wood", s * 1.9, 0, 10.9, 0.12, 3, 1.7, { yaw: s * 0.35, tint: 0x8a6a50 }); }
  k.slab("cobble", -1.8, 1.8, -0.01, 0.03, -1.6, 10.6, { bevel: 0, solid: false, tint: 0xe8dccc });
}

function bailey(k: Kit) {
  const g = level(0);
  // the inn, close enough to the wall to jump to, the smithy after it, then the hall by the west wall
  const inn = building(k, { x0: -20.6, x1: -9.4, z0: 5.3, z1: 16.6, floors: 2, style: { ...PLASTER, roof: { ...PLASTER.roof, over: 0.25 } }, ridge: "x", doors: [["x+", 13.4], ["x-", 13], ["z+", -12]], windows: [["x+", 11, 1], ["z+", -17, 1]], stairs: [{ side: "z-", from: -10.9, toward: "-" }], dress: ["tavern", "bedroom"], blank: ["z-"], chimneys: [[-11, 13.6]] });
  building(k, { x0: -19, x1: -8, z0: 19.6, z1: 30, floors: 1, style: { ...STYLES.tenement, wall: paint("rubbleWall", 0xf4ece0), base: undefined, storey: 3.5, bands: false, crown: "coping", chimney: paint("rubble"), roof: { kind: "flat", m: paint("concrete", 0xd8d0c4) }, inner: paint("rubbleWall", 0xf4ece0), door: { kind: "plank", w: 2, h: 2.5, tint: 0x7a5a44 } }, doors: [["x+", 26.6, 0, { w: 2.6 }], ["x-", 24]], windows: [["z-", -11], ["z+", -15]], dress: ["workshop"], gaps: [["z-", -13, 3], ["x-", 27, 2.4], ["z+", -10, 2]], chimneys: [[-17.6, 28.4]] });
  const hall = building(k, { x0: -30.6, x1: -20, z0: 41, z1: 57, floors: 1, style: { ...STYLES.barn, wall: paint("wood", 0xc09070), trim: paint("wood", 0x9a7a5c), roof: { ...STYLES.barn.roof, m: paint("thatch"), over: 0.3 } }, ridge: "z", doors: [["x+", 46, 0, { w: 2.4 }], ["z+", -25, 0, { w: 2.4 }], ["z-", -25, 0, { w: 2 }]], windows: [["x+", 53]], dress: ["barn"] });
  // the baker's and the stable, on the breach side
  const bakery = building(k, { x0: 9.4, x1: 19.6, z0: 12.4, z1: 23.4, floors: 2, style: { ...OCHRE, roof: { ...OCHRE.roof, over: 0.25 } }, ridge: "z", doors: [["x-", 15.4], ["x+", 20.6], ["z+", 12.4]], windows: [["x-", 19, 1], ["z-", 16.6, 1]], stairs: [{ side: "x+", from: 14, toward: "+" }], dress: ["shop", "home"], chimneys: [[17.6, 21.6]] });
  building(k, { x0: 8, x1: 21, z0: 26.4, z1: 35.6, floors: 1, style: { ...ROSE, storey: 3.5, roof: { kind: "gable", m: paint("thatch"), pitch: 0.6, over: 0.35, open: true } }, ridge: "x", doors: [["x-", 31, 0, { w: 2.2 }], ["x+", 31, 0, { w: 2.2 }], ["z+", 14]], windows: [["z-", 11]], dress: ["barn"] });
  building(k, { x0: 22, x1: 31, z0: 46, z1: 56, floors: 1, style: { ...STYLES.cottage, storey: 3.3, roof: { kind: "flat", m: paint("concrete", 0xdcd0c0) }, crown: "coping" }, doors: [["x-", 48.4], ["z+", 26.5]], windows: [["z-", 26.5]], dress: ["store"], gaps: [["x+", 51, 3], ["x-", 53, 2]] });
  // ways up onto roofs
  landing(k, -13.6, -9.8, 1.7, 30.1, 32, { kind: "wood", legs: 0 }); k.box("woodLight", -9.2, 0, 31.1, 0.9, 0.85, 0.9, { tint: 0xd8b890 }); takeoff(k, [-15.6, 2.5], [-13.2, 2.5], WALK); takeoff(k, [-IN - 0.1, 43.4], [-IN - 0.1, 47], WALK); takeoff(k, [IN + 0.1, 49.4], [IN + 0.1, 52.6], WALK);
  landing(k, 19.7, 21.6, 1.8, 13.2, 16.6, { kind: "wood", legs: 0 });
  // the street: a well house, stalls, a trough, a cart that didn't get out of the way
  k.cyl("blocks", 0.2, -0.1, 27, 1.1, 1.05, 0.95, 18, { tint: 0xdcd4cc }); k.cyl("limewash", 0.2, 0.84, 27, 1.2, 1.2, 0.1, 18, { tint: STONE }); k.cyl("rubber", 0.2, 0.95, 27, 0.8, 0.8, 0.012, 18, { solid: false }); for (const e of [-1, 1]) { k.box("wood", 0.2 + e, 0.9, 27, 0.14, 1.6, 0.14, { tint: 0xa88868 }); prism(k, paint("roof"), "x", -1.3, 1.7, [[27, 3.15], [27 + e * 1.3, 2.4], [27 + e * 1.3, 2.47], [27, 3.23]]); } pole(k, oak, [-0.9, 2, 27], [1.3, 2, 27], 0.07);
  stall(k, [-4.4, 0, 21.4], Math.PI / 2, { tints: [0xb03a2c, 0xf2e8d4], wares: "fruit" }); stall(k, [5, 0, 25], -Math.PI / 2, { tints: [0x2f5f94, 0xf2e8d4], wares: "cloth" }); stall(k, [-5.6, 0, 36.4], 2.2, { tints: [0xd89a2e, 0xf2e8d4], wares: "pots" }); cart(k, [3.4, 0, 34.6], 0.5, "hay"); cart(k, [6.4, 0, 9], -1.2, "none"); low(k, [-7.6, 40.6], [-3.4, 40.6], 0); low(k, [3.4, 40.6], [7.6, 40.6], 0);
  barrels(k, [-8.4, 0, 18], 4, true); item(k, "hay", 7.4, 0, 31, -Math.PI / 2); k.prop("wooden_crate_02", -7, 0, 11.2, 0.3); k.prop("wooden_crate_02", -7.1, 0.45, 11.2, 0.6); item(k, "sacks", 9.2, 0, 21.2, -Math.PI / 2);
  // breach yard: men with barrows had started to clear up. A barricade of what there was
  crates(k, [12.4, 0, 9.4], 0.2, 5); for (const [x, z, y] of [[23.6, 12.4, 0.2], [26.4, 13, -0.2]] as const) { cart(k, [x, 0, z], Math.PI / 2 + y, "stones"); } low(k, [28.4, 14.6], [32.4, 14.6], 0); wallLamp({ k, side: "x-", at: IN }, 17, 2.8, 11); k.slab("soil", 23, 30, -0.02, 0.018, 9.5, 17, { bevel: 0, solid: false, tint: 0xffffff }); broadleaf(k, [25, 0, 24], { h: 7 }); bush(k, [32.4, 0, 25], { r: 0.9 }); bush(k, [23.4, 0, 19], { r: 0.7 }); item(k, "bench", 21.7, 0, 20.6, Math.PI / 2);
  // stable yard and the postern
  fence(k, g, [[22, 27], [28.6, 27], [28.6, 34.6]]); bale(k, [24.4, 0, 29.4], 0.5); bale(k, [26.2, 0, 30.2], 1.9); item(k, "barrels", 21.1, 0, 28, Math.PI / 2); wallLamp({ k, side: "x-", at: IN }, 40.6, 2.4, 20); baleStack(k, [30.6, 0, 43], 0, 4); low(k, [24, 43.6], [28, 43.6], 0); cart(k, [16, 0, 40], 1.9, "hay");
  // the kitchen garden, west, and the inn's yard over the drain
  for (const z of [62.4, 65.4, 68.4]) { k.slab("wood", -32, -24.4, -0.05, 0.32, z - 0.6, z + 0.6, { tint: 0xb89070, bevel: 0.02 }); k.slab("soil", -31.9, -24.5, 0.3, 0.35, z - 0.5, z + 0.5, { solid: false, bevel: 0 }); for (let x = -31.4; x < -24.6; x += 0.9) bush(k, [x, 0.34, z], { r: 0.34, h: 0.5, cell: z > 64 && z < 67 ? "olive" : "broad", far: true }); }
  crates(k, [-23.4, 0, 19.2], 2, 5); barrels(k, [-31, 0, 24], 5, true); low(k, [-25, 27.4], [-21.4, 27.4], 0); k.cable([-20.7, 3.4, 14.6], [-31, 3.4, 12], 0.25); k.drape([-22.4, 3.25, 14.2], [-24.2, 3.2, 13.7], [-24.2, 1.9, 13.7], [-22.4, 2, 14.2], 0.08, [0xf4ece0]); k.drape([-25, 3.2, 13.5], [-26.6, 3.2, 13.1], [-26.6, 2.3, 13.1], [-25, 2.3, 13.5], 0.08, [0x3f6f8a]); cart(k, [-30, 0, 29], 0.3, "none"); low(k, [-19.6, 38], [-15, 38], 0);
  crates(k, [-23.4, 0, 33], 1.2, 4); k.prop("wooden_crate_02", -24.6, 0, 38.4, 0.2); for (let i = 0; i < 6; i++) pole(k, paint("bark", 0xd8c0a8), [-31.6 + (i % 3) * 0.42 + (i > 2 ? 0.2 : 0), 0.2 + (i > 2 ? 0.36 : 0), 58.4], [-31.6 + (i % 3) * 0.42 + (i > 2 ? 0.2 : 0), 0.2 + (i > 2 ? 0.36 : 0), 61], 0.2, true, 8);
  for (const [a, b, c, d] of [[-24, -19.6, 28.6, 36], [-12, -6, 12, 18], [22, 28, 28, 34], [10, 17, 45, 54], [-18, -12, 44, 52]] as Rect[]) k.slab("soil", a, b, -0.02, 0.01, c, d, { bevel: 0, solid: false, tint: 0xf0e4d4 });
  // where the garrison gets up: behind the keep, with straw men to hit
  for (const [x, z] of [[16, 70], [19, 71.4], [22, 70]] as const) { k.box("woodLight", x, 0, z, 0.1, 1.5, 0.1, { tint: 0xa88868 }); k.box("wood", x, 1.3, z, 1.1, 0.09, 0.09, { solid: false, tint: 0xa88868 }); k.cyl("thatch", x, 0.8, z, 0.24, 0.28, 0.72, 10); k.sack("cloth", x, 1.55, z, 0.3, 0.34, 0.3, 0, 0xd8c8a4); crumbles(k, [x - 0.28, 0.8, z - 0.28], [x + 0.28, 1.89, z + 0.28], "straw"); }
  mass(k, { x0: 24.6, x1: IN, z0: 64.4, z1: 73, floors: 1, style: { ...PLASTER, storey: 3.2 }, faces: ["x-", "z-", "z+"], ridge: "z", doors: [["x-", 68]] }); mass(k, { x0: -23.6, x1: -15, z0: 66.4, z1: 73, floors: 1, style: { ...ROSE, storey: 3.2 }, faces: ["x+", "z-", "x-"], ridge: "x", doors: [["z-", -19]] });
  item(k, "bench", -4, 0, 60.1, 0); item(k, "barrels", 5, 0, 60.1, 0); crates(k, [12.6, 0, 62], 0.4, 4); item(k, "hay", -12.8, 0, 58, -Math.PI / 2); low(k, [11, 58], [15, 58], 0); low(k, [-19, 60.6], [-15, 60.6], 0); wallLamp({ k, side: "z+", at: 60 }, 3, 2.7, 20); barrels(k, [13, 0, 52.4], 3, true); item(k, "sacks", 9.05, 0, 49, Math.PI / 2);
  const dirt = { y: () => 0, clear: () => 9, slope: () => 0, at: (x: number, z: number, up = 0): V3 => [x, up, z] } as unknown as Land; tufts(k, dirt, [22.8, IN], [10, 26], 150); tufts(k, dirt, [-IN, -20], [60, 74], 90); tufts(k, dirt, [11, 24], [66, 74], 110); tufts(k, dirt, [-32.6, -21], [6, 30], 60, { size: 0.8 });
  signboard({ k, side: "x+", at: -9.4 }, "THE LAST GOOSE", 9.6, 3.1, 0.34, { board: paint("wood", 0x3f6a58) }); signboard({ k, side: "x-", at: 9.4 }, "HOT PIES", 18.6, 2.9, 0.36, { board: paint("wood", 0xa8483a) });
  return { inn, hall, bakery };
}

// ---------------------------------------------------------------- the moat and what crosses it
export function moat(k: Kit) {
  const y = BED + 0.42, q = MOAT[0] + 0.75; for (const [a, b, c, d] of [[-X - q, X + q, -q, -0.02], [-X - q, -X, 0, BACK + q], [X, X + q, 0, BACK + q], [-X, X, BACK, BACK + q]] as Rect[]) for (let u = c; u < d - 0.1; u += 12) k.slab("river", a, b, y - 0.03, y, u, Math.min(d, u + 12), { solid: false, bevel: 0 });
  reeds(k, land, [[-34, -7.4], [-24, -7.6], [-14, -7.2], [-5, -7.6]], 34, 0.7, 0.8); reeds(k, land, [[42.6, 8], [43, 24], [42.8, 34]], 40, 0.8, 0.9); reeds(k, land, [[-42.8, 6], [-43, 30], [-42.8, 60]], 50, 0.8, 0.9); for (const [x, z, r] of [[8, -4.4, 0.8], [-38.8, 22, 0.8], [39.4, 27, 0.9], [-39, 52, 0.9], [12.8, -6.6, 0.6], [39.6, 56, 0.8]] as const) boulder(k, [x, BED, z], r);
  // the besiegers filled it in to get their tower across
  const [tx] = TOWER, fill = (g: Kit, y: number) => prism(g, paint("soil", 0xe8d8c4), "z", -13, -0.02, [[tx - 5.2, BED - 0.3], [tx - 3.9, y], [tx + 3.9, y], [tx + 5.2, BED - 0.3]]); instead(k, () => fill(k, 0), (g) => fill(g, 0.018)); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) for (let z = -10; z < -0.5; z += 3.2) pole(k, paint("bark", 0xd0b898), [tx + s * (5.0 - i * 0.34), BED + 0.45 + i * 0.86, z], [tx + s * (5.0 - i * 0.34), BED + 0.45 + i * 0.86, z + 3], 0.4, false, 7); for (let z = -12.8; z < -0.4; z += 0.8) k.box("wood", tx, -0.06, z, 7.6 + k.rand(-0.4, 0.4), 0.09, 0.34, { solid: false, bevel: 0, tint: shade(0xc0a080, k.rand(0.8, 1.1)), yaw: k.rand(-0.03, 0.03) });
  siegeTower(k, TOWER, 3, { clad: true, drop: [5, WALK + 0.03] }); banner(k, [tx - 2.85, 10.4, -11.2], RED, 3.6);
  // the postern bridge, at the back where nobody's looking
  bridge(k, [X - 0.2, 0.04, 38], [X + 11.6, 0.04, 38], { kind: "plank", w: 2, bed: BED }); signboard({ k, side: "x+", at: X }, "NO CALLERS", 38, 2.75, 0.26, { board: paint("wood", 0x8a6a50) });
  // a boat drawn up on the west bank, and a tree that fell across
  skiff(k, [-49, land.y(-49, 30), 30], 0.4, { tint: 0xb0502f, over: true }); pole(k, paint("bark"), [-48.4, 0.35, 44], [-39.4, BED + 0.7, 40.4], 0.36, true, 9);
}

// ---------------------------------------------------------------- the camp
interface Works { chapel: Built }
export const farmhouse = (k: Kit) => (k.mended.has("farm") ? k.instead(brokenFarm, () => wholeFarm(k)) : brokenFarm(k));
export const church = (k: Kit): Built => (k.mended.has("tower") ? k.instead(brokenChurch, () => wholeChurch(k, steeple)) : brokenChurch(k));
/** What the ruins are built of, a stone at a time. */
const ROCK = paint("greyRock");
function brokenFarm(k: Kit) {
  const fy = 0.02, farm = paint("rubbleWall", 0xf4ece0); ruin(k, "x", -48.4, -20, -11, fy, 2.9, { m: farm, stones: ROCK, holes: [{ at: -15.6, w: 1.5, h: 2.2 }] }); ruin(k, "x", -41, -20, -11, fy, 2.2, { m: farm, stones: ROCK, holes: [{ at: -13, w: 1.6, h: 2.2 }] }); ruin(k, "z", -20, -48.4, -41, fy, 3.4, { m: farm, stones: ROCK, holes: [{ at: -44.6, w: 1.2, h: 1.2, sill: 1 }] }); ruin(k, "z", -11, -48.4, -41, fy, 1.6, { m: farm, stones: ROCK, holes: [{ at: -45, w: 1.8, h: 2 }] }); pole(k, paint("bark", 0xc8b49c), [-19.6, 2.8, -47.6], [-12.4, 0.1, -43], 0.14, false, 10); item(k, "hay", -15.5, fy, -41.4, Math.PI);
}
/** The chapel's tower, which outlived the rest of it. */
const steeple = (k: Kit, cy: number) => building(k, { x0: 34.5, x1: 41.5, z0: -58, z1: -50, y: cy, floors: 3, style: { ...STYLES.castle, storey: 3.3, thick: 0.45, wall: paint("rubbleWall", 0xf8f0e4), roof: { kind: "merlons", m: paint("concrete", 0xd8d0c4) } }, doors: [["x-", -53, 0, { w: 1.5 }], ["z+", 38, 0, { w: 1.4 }]], windows: [["z+", 38.6, 1, { w: 1.1, h: 1.5, sill: 0.95 }], ["z+", 36.4, 2, { w: 1.1, h: 1.5, sill: 0.95 }]], stairs: [{ side: "x+", from: -56.8, toward: "+", w: 1.3 }], dress: ["store", "empty", "empty"], head: "open" });
function brokenChurch(k: Kit): Built {
  const cy = 1.1, chapel = steeple(k, cy);
  const nave = paint("rubbleWall", 0xf8f0e4); ruin(k, "x", -56.6, 23.4, 34.5, cy, 4.6, { m: nave, stones: ROCK, holes: [{ at: 27, w: 1.1, h: 2, sill: 1.2 }, { at: 31, w: 1.1, h: 2, sill: 1.2 }] }); ruin(k, "x", -50.4, 23.4, 34.5, cy, 3.4, { m: nave, stones: ROCK, holes: [{ at: 28.6, w: 1.8, h: 2.4 }, { at: 32, w: 1.1, h: 1.6, sill: 1.1 }] }); ruin(k, "z", 23.4, -56.6, -50.4, cy, 5, { m: nave, stones: ROCK, holes: [{ at: -53.5, w: 1.9, h: 2.8 }] }); k.slab("slab", 23.6, 34.6, cy - 0.3, cy + 0.03, -56.4, -50.6, { bevel: 0, tint: 0xd8d0c4 }); for (const x of [27, 29.6]) for (const z of [-55, -52]) k.box("wood", x, cy + 0.02, z, 0.4, 0.46, 1.9, { tint: 0xa88868, yaw: k.rand(-0.3, 0.3) }); banner(k, [40.9, cy + 9.9, -51], RED, 4);
  return chapel;
}
function camp(k: Kit): Works {
  // in front: stakes, shields on wheels and baskets of earth
  stakes(k, land, [-13, -16], [-4.6, -15.4]); stakes(k, land, [5, -15.6], [12.6, -16.4]); stakes(k, land, [30, -16], [38, -15]); stakes(k, land, [-38, -16], [-28, -16.4]);
  for (const [x, z, y] of [[-7, -22, 0.1], [7.6, -21, -0.15], [20, -17.4, 0], [24.6, -18.6, 0.2], [-14, -26, 0.2], [30.6, -22, -0.2], [-3.6, -30.6, 0.1], [-27.6, -20, 0]] as const) mantlet(k, land, x, z, y);
  gabions(k, land, [-13, -33.4], [-6.4, -33.4]); gabions(k, land, [5.6, -29.4], [12, -29.4]); gabions(k, land, [16, -25], [21.6, -25]); gabions(k, land, [-25.6, -27], [-20, -27]); gabions(k, land, [-46, -24], [-41, -23]); gabions(k, land, [43, -26], [48, -25.4]); gabions(k, land, [23, -39.6], [28.6, -39.6]);
  trebuchet(k, [-31, 2.3, -38]); trebuchet(k, [35, 0.9, -31], -0.12); siegeTower(k, [13, 0.1, -43], 3);
  // a farm that was in the way: walls to the waist and one gable
  farmhouse(k);
  // the chapel, roof gone, with somebody else's flag on its tower
  const chapel = church(k);
  // behind the palisade: tents, fires, stores
  palisade(k, PALE, -40, -4, 0.1, [[-9.5, -1], [-34, 1]]); palisade(k, PALE, 4, 40, 0.1, [[9.5, 1], [34, -1]]); for (const s of [-1, 1]) { k.box("wood", s * 3.7, -0.2, PALE, 0.5, 5.4, 0.5, { tint: 0xa88868 }); banner(k, [s * 3.7, 5.1, PALE], RED, 2.6); } k.box("wood", 0, 4.6, PALE, 8.4, 0.4, 0.36, { tint: 0xa88868 }); signboard({ k, side: "z-", at: PALE - 0.18 }, "HOME FOR HARVEST", 0, 4.68, 0.32, { board: paint("wood", 0x8a6a50) });
  for (const [x, z, y, kind] of [[-13, -72, 0.2, "army"], [14, -72.4, -0.15, "army"], [-25, -71, 0.4, "bell"], [26, -70, -0.3, "bell"], [-36, -73, 0.7, "army"], [37, -73, -0.6, "army"], [-44, -56, 1.2, "bell"], [-30, -53, 0.5, "bell"], [47, -60, -1.4, "bell"]] as const) tent(k, land.at(x, z), y, { kind, tint: k.pick(kind === "bell" ? [0xe8dcc0, 0xe0cca8] : [0xe0d0ac, 0xc8a884]), tint2: 0xb03a2c });
  tent(k, land.at(-7.6, -54), Math.PI / 2 + 0.06, { kind: "marquee", tint: 0xf0e4c8, tint2: 0xb03a2c }); k.prop("wooden_table_02", -6.4, land.y(-6.4, -54), -54, 0.2); k.prop("wooden_table_02", -9, land.y(-9, -53.4), -53.4, 0); campfire(k, land.at(6.6, -56)); campfire(k, land.at(-20, -67)); campfire(k, land.at(20.6, -67.4)); for (const [x, z, y] of [[8.6, -57, 2.2], [5, -58, -2.6], [-21.8, -66, 1.2]] as const) k.box("bark", x, land.y(x, z) - 0.05, z, 0.42, 0.42, 1.9, { yaw: y, bevel: 0.1, tint: 0xd8c0a4 });
  cart(k, land.at(-22, -58), 0.8, "stones"); cart(k, land.at(17.6, -57), -0.5, "hay"); cart(k, land.at(-2.4, -20.4), 1.2, "none"); cart(k, land.at(4.6, -38), 0.7, "stones"); crates(k, land.at(-24.6, -46.4), 0.3, 5); crates(k, land.at(28.4, -45), 1.1, 4); barrels(k, land.at(-3.8, -47.6), 4, true); barrels(k, land.at(20.6, -52), 5, true); baleStack(k, land.at(-37, -50), 0.4, 3); bale(k, land.at(40, -44), 0.8); bale(k, land.at(-45, -44), 2);
  for (let i = 0; i < 10; i++) { const row = i < 4 ? 0 : i < 7 ? 1 : i < 9 ? 2 : 3, n = i - [0, 4, 7, 9][row]!; pole(k, paint("bark", 0xd8c0a8), [5 + n * 0.5 + row * 0.25, 0.2 + row * 0.42, -50.8], [5 + n * 0.5 + row * 0.25, 0.2 + row * 0.42, -46.6], 0.24, true, 8); }
  fence(k, land, [[42, -64], [42, -72], [50, -72]]); fence(k, land, [[-52, -64], [-46, -66], [-46, -76]]); banner(k, land.at(-12.4, -34.6), RED, 4.6); banner(k, land.at(16.4, -26.2), RED, 4.6);
  return { chapel };
}

/** Woods all round, fields past them, and the banks people run along to the back door. */
export function country(k: Kit, land: Land) {
  land.build(k);
  for (const s of [-1, 1]) { for (const [z, o] of [[2, 0], [17, 1.6], [30, -0.8], [50, 1], [63, -0.6], [74, 1.2]] as const) { const x = s * (51.6 + o); broadleaf(k, land.at(x, z + s * 2), { h: k.rand(7, 9.5) }); bush(k, land.at(x - s * 2.2, z + 3.6), { r: k.rand(0.7, 1.1) }); } for (const [z, r] of [[9, 1.1], [24.6, 1.3], [44, 1.2], [57, 1.1], [69, 1.2]] as const) boulder(k, land.at(s * 50, z), r, r * 1.1); for (let z = 12; z < 74; z += 15) stones(k, land, s * 49.6, z, 2, 6); low(k, [s * 47.6, 20 + s * 3], [s * 51.4, 20 + s * 3], 0); low(k, [s * 47.6, 54 - s * 3], [s * 51.4, 54 - s * 3], 0); }
  fence(k, land, [[47.4, 78.6], [EDGE, 78.6]], { h: 1.3 }); fence(k, land, [[-47.4, 78.6], [-EDGE, 78.6]], { h: 1.3 });
  scatter(k, land, [-52, 52], [-60, -14], 26, 9, (p, i) => (i % 3 ? bush(k, p, { r: k.rand(0.6, 1) }) : boulder(k, p, k.rand(0.6, 1))), (x) => Math.abs(x) > 40);
  for (const [x, z] of [[-50, -20], [-48.6, -36], [-51, -50], [50.6, -18], [51, -34], [50, -50], [-52, -70], [52, -67]] as const) broadleaf(k, land.at(x, z), { h: k.rand(7.5, 10) });
  for (let i = 0; i < 120; i++) { const a = k.rand(0, 6.283), r = k.rand(0, 1), x = Math.cos(a) * mix(64, 170, r), z = Math.sin(a) * mix(92, 200, r) - 2; if (Math.abs(x) < 9 && z < 0) continue; broadleaf(k, land.at(x, z), { h: k.rand(9, 14), far: true }); }
  tufts(k, land, [-54, 54], [-60, -13], 620, { size: 0.9 }); for (const s of [-1, 1]) tufts(k, land, [Math.min(s * 47, s * 55), Math.max(s * 47, s * 55)], [0, 78], 240); tufts(k, land, [-50, 50], [-80, -64], 260); tufts(k, land, [-40, 40], [-60, -14], 160, { cell: "flower", size: 0.8 });
  hemIn(k, [-EDGE, EDGE], [CAMP, BACK + 2.4], 30, -8); k.clip(-EDGE, EDGE, 29, 30, CAMP, BACK + 2.4);
}

// ---------------------------------------------------------------- bots
function fights(s: Stones, c: Works) {
  const far = { marksman: true }, every = (l: Spot[], n: number, from = 0) => l.filter((_, i) => i % n === from);
  plan.guard(every(s.south, 3, 1)); plan.guard(every(s.sides, 13, 6)); plan.guard(s.gate.windows[2]!, far); plan.guard(s.keep.windows.flat(), far); plan.guard(s.west.windows.flat()); plan.guard(s.east.windows.flat()); plan.guard(s.inn.windows.flat()); plan.guard(s.bakery.windows.flat()); plan.line([-6, 44], [6, 44], 12, [0, -1], 2, far); plan.line([-6, -1.5], [6, -1.5], 10.5, [0, -1], 2, far);
  plan.row(0, {}, [-6.6, 41.6, -5.4, 41.4], [6.6, 41.6, 5.4, 41.4], [30.6, 15.8, 29.6, 15.4], [-23, 28.4, -22.6, 28.1], [26.4, 44.6, 25.4, 44.3], [-17.6, 39, -16.4, 38.7], [2, 28.6, 0.2, 29], [13.6, 59, 12.4, 58.7]);
  // the camp: the palisade's step, the baskets, the shields, both towers, the trebuchets, the farm and the chapel
  plan.guard(c.chapel.windows.flat(), far); plan.line([35.5, -50], [40, -50], 11, [0, 1], 2, far); for (const [a, b] of [[-31, -13], [13, 31]] as V2[]) plan.line([a, PALE - 0.2], [b, PALE - 0.2], 2.05, [0, 1], 4, { marksman: true });
  const field = (l: [number, number, number, number][], extra = {}) => { for (const [a, b, p, q] of l) plan.post(land.at(a, b), land.at(p, q), extra); };
  field([[-9.6, -35, -5.4, -34.2], [8.8, -31, 13, -30.2], [18.8, -26.6, 22.6, -25.6], [-22.8, -28.6, -19, -27.8], [45.4, -27.4, 42, -26.8], [-43.4, -25, -40, -24], [-7, -23.6, -5.2, -22.8], [7.6, -22.6, 9.4, -21.8], [-14, -27.6, -12.2, -26.8], [25.8, -41, 29.6, -40.2], [-15.5, -46.4, -15.6, -49.4], [30.6, -23.6, 32.6, -22.8]]);
  plan.row(7.9, far, [11.4, -47, 14.8, -44], [11.4, -46, 11.4, -44]); plan.row(7.8, far, [-19.8, -8, -20, -5.4]);
}
/** Its light and its sky. */
export const own = lit("morning", 1.8, { exposure: 0.84, lift: [0.006, 0.011, 0.018], fogDensity: 0.0016, haze: 0.0009 });
const lane = (...l: V3[]) => l, out = (...l: V2[]) => l.map(([x, z]) => land.at(x, z));
const drawbridge: MapPlan = {
  ...own, sky: { ...own.sky, skyScale: 1.9 }, id: "drawbridge", sound: { music: "dunes", bed: "quarry" },
  bounds: { min: [-EDGE, -5, CAMP], max: [EDGE, 18, BACK + 2] },
  wide: { cell: 0.5, roof: 13, reach: 1.5 },
  lanes: [
    lane([0, 0, 69], [0, 0, 62], [0, 0, 52], [0, 0, 42], [-3, 0, 30], [0, 0, 14], [0, 0, 4], [0, 0.04, -6], ...out([0, -15], [0, -28], [0, -46], [0, -62], [0, -72])),
    lane([-8, 0, 67], [-13, 0, 60], [-17, 0, 40], [-24, 0, 33], [-24, 0, 24], [-31, 0, 8], [-32.5, 0, 8], [-32.5, WALK, 19.8], [-34.7, WALK, 19.8], [-34.7, WALK, 7], [-34.7, WALK, 3], [-30, WALK, 1.3], [-20, WALK, 1.3], [-20, 7.8, -6], [-22.15, 7.8, -6], [-22.15, 5.2, -10.9], [-17.85, 5.2, -9.9], [-17.85, 2.6, -5], [-22.15, 2.6, -6.2], [-22.15, 0.02, -10.9], ...out([-20, -15], [-17, -32], [-8, -37], [0, -48], [0, -62], [-2, -72])),
    lane([6, 0, 70], [13.6, 0, 60.4], [16, 0, 43], [22, 0, 42], [30.6, 0, 37], [30.6, 0, 18], [27, 0, 10], [24.7, 2.3, 1.3], ...out([24, -13], [22, -21], [14, -34], [2, -50], [0, -62], [3, -74])),
    lane([10, 0, 68], [14, 0, 60], [20, 0, 41], [31, 0, 38.4], [35, 0, 38], [46, 0.04, 38], ...out([49, 32], [48.6, 14], [46, -10], [44, -22], [41, -42], [19, -58], [2, -60], [0, -72])),
    lane([-5, 0, 70], [-13, 0, 60], [-17, 0, 40], [-24, 0, 36.6], [-26.6, 0, 36.6], [-32.4, BED, 36.6], [-34.7, BED, 34], [-38, BED, 34], [-40.6, BED, 28], ...out([-47.6, 26], [-49.4, 10], [-45, -12], [-39, -32], [-38, -44], [-26, -59], [-3, -60], [0, -72])),
    lane([-8, 0, 67], [-13, 0, 60], [-17, 0, 40], [-24, 0, 26], [-28, 0, 22], [-28, BED, 14], [-28, BED, -3], ...out([-27, -13], [-24, -22], [-17, -32], [-8, -37], [0, -48], [0, -62], [6, -76])),
  ],
  spawns: [[[-10, 0, 71], [-5, 0, 70], [1, 0, 72], [6, 0, 70], [10, 0, 68], [-8, 0, 67], [14, 0, 73], [4, 0, 73.5]], [[-19, 0, -76], [-6, 0, -76], [-2, 0, -74], [6, 0, -76], [3, 0, -78], [20, 0, -76], [8, 0, -68], [-7, 0, -67.6]].map(([x, , z]): V3 => land.at(x!, z!))],
  posts: plan.posts, menu: { pos: [-41, 6.5, -34], look: [2, 4, 8] },
  ambience: [{ cue: "creak", at: [-20, 5, -8], radius: 16, gain: 0.6 }, { cue: "creak", at: [0, 2, -8], radius: 12, gain: 0.5 }, { cue: "fountain", at: [-30, -2, 34], radius: 14, gain: 0.35 }, { cue: "wind", at: [0, 12, 20], radius: 70, gain: 0.45 }],
  build: (k) => plan.build(k, (kit) => { country(kit, land); const s = castle(kit); moat(kit); fights(s, camp(kit)); }),
};
export default drawbridge;
