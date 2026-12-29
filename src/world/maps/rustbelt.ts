import { linear, type Kit, type MapPlan } from "../kit";
import { surfaceOf } from "../surfaces";
import { batch } from "../parts/mesh";
import { building, mass, skin, skyline, STYLES, type Built, type Style } from "../parts/buildings";
import { beam, IRON, mix, paint, pole, prism, unseen, type Face, type V3 } from "../parts/forms";
import { clump } from "../parts/green";
import { hemIn } from "../parts/ground";
import { hung } from "../parts/hung";
import { item, SHADE, signboard, tubeLight } from "../parts/inside";
import { lowWall } from "../parts/masonry";
import { lit } from "../parts/moods";
import { Plan } from "../parts/plan";
import { conveyor, gantry, lattice, pipes, tank, trussTower } from "../parts/steel";
import { boxTruck, dumpTruck, excavator, locomotive, track, wagon } from "../parts/vehicles";
import { catwalk, landing, rail, stairs, takeoff, wallLamp } from "../parts/ways";
import { barriers, crates, lampPost, level, pallet, poles } from "../parts/yard";
import { container, shade } from "../steelwork";
import { catcher, CATCHER, CROWN, DRUM, furnace, gasholder, HOLDER, ladle, RING, RUNWAY, STOVES, stoves, torpedo, WALK } from "./rustbelt/furnace";
import { buckets, clock, FACES, goal, pegs, slate, spanners, switchgear } from "./rustbelt/walls";
import { ringOfHills } from "./rustbelt/horizon";
import { dish } from "../parts/lamps";
import { aglow, instead, luck, seen, turned } from "../parts/hand";
import { forget, side, stand } from "./rustbelt/copies";
import { cab, cabinet, cabWords, coil, hoist, hoistWords, ingot, louvres, melt, mended, mound, pipe, post, rocks, runner as channel, spill, spin, timber, turbine, wheels, type Box } from "./rustbelt/made";

/*
 * A steel mill that never got told to stop. One blast furnace stands in the open middle of a long casting hall, and everything else feeds it.
 * It's laid out for the south crew (z > 0) and mirrored, so west is the rail yard for both of them and east the ore yard.
 * Ways over: the rail yard (long), the casting hall (close), the ore yard round the gasholder (medium), the pipe bridge over the yard,
 * and the high loop: crane, hall roof, furnace ring, stoves, gasholder, belts, furnace crown, and back down the gas main.
 */
const plan = new Plan("mirror"), SIDE = 48, END = 75, HALL = 13, EAVE = 9, RIDGE = 12, GABLE = 36, RAILS = [-26.5, -32.5, -38.5] as const, BELT: V3 = [30, 9, 22], flat = level(0);
const HATCH: [number, number] = [20.8, 23.5], SOUTH = 0x9a4a38, NORTH = 0x3f6a72, brick: Style = { ...STYLES.factory, wall: paint("oldBrick", 0xf0dcd0), base: { ...paint("concrete", 0xb8b0a8), high: 0.8 }, inner: paint("tanBrick", 0xf4e8dc) };
const STEEL = 0x5f6b70;
/** A block to duck behind, drawn as the cabinet or chest it is. */
const box = (k: Kit, s: "shipPaint" | "enamel", at: V3, w: number, h: number, d: number, tint: number, kind: Box["kind"] = "doors") => instead(k, () => k.box(s, ...at, w, h, d, { tint, bevel: 0.04 }), (g) => cabinet(g, at, { w, h, d, tint, kind }));

function half(k: Kit) {
  const own = plan.by(SOUTH, NORTH), st: Style = { ...brick, frame: plan.by(0x5a3028, 0x2f4f54), door: { ...brick.door, tint: own } };
  floor(k); hall(k, own); const power = homes(k, st, own); railYard(k, own); pipeBridge(k); oreYard(k, own); belts(k); edge(k); fights(power);
}

// ---------------------------------------------------------------- ground
/** What the ground is made of at a spot, and how far it is to where that changes. */
function ground(x: number, z: number): { s: "gravel" | "cracked" | "asphalt"; tint: number; room: number } | null {
  const inside = (x0: number, x1: number, z0: number, z1: number) => Math.min(x - x0, x1 - x, z - z0, z1 - z), clear = (...r: [number, number, number, number]) => -inside(...r), room = Math.min(clear(-42.5, -22.5, 49.5, 62.5), clear(19.5, 38.5, 51.5, 61.5), clear(-48, -43, 41.5, 47.5)); if (room <= 0) return null;
  const list = [["asphalt", 0xb8b0a8, 14, 17.2, 0, 47], ["asphalt", 0xb8b0a8, -20.5, -14, 41, 47], ["gravel", 0xb8a698, -SIDE, -14, 0, 41], ["gravel", 0xb8a698, -SIDE, -20.5, 0, END], ["gravel", 0xb8a698, -SIDE, -14, 47, END], ["cracked", 0xc09c88, 17.2, SIDE, 0, 47], ["asphalt", 0xc4bcb4, -14, SIDE, 47, END]] as const;
  let best: ReturnType<typeof ground> = null; for (const [s, tint, x0, x1, z0, z1] of list) { const q = Math.min(room, inside(x0, x1, z0, z1)); if (q > (best?.room ?? 0)) best = { s, tint, room: q }; } return best;
}
function floor(k: Kit) {
  k.slab("concrete", -14, 14, -0.5, 0, 0, 47, { bevel: 0, tint: 0xb8aea6 }); k.slab("gravel", -SIDE, -14, -0.5, 0, 0, END, { bevel: 0, tint: 0xb8a698 }); k.slab("cracked", 14, SIDE, -0.5, 0, 0, 47, { bevel: 0, tint: 0xc09c88 }); k.slab("asphalt", -14, SIDE, -0.5, 0, 47, END, { bevel: 0, tint: 0xc4bcb4 });
  // the works road, worn through in places
  k.slab("asphalt", 14, 17.2, -0.02, 0.012, 0, 47, { solid: false, bevel: 0, tint: 0xb8b0a8 }); k.slab("asphalt", -20.5, -14, -0.02, 0.012, 41, 47, { solid: false, bevel: 0, tint: 0xb8b0a8 });
  for (let i = 0; i < 26; i++) { const a = k.pick([[-22.5, -14.4], [14.4, 27], [-47, -41], [20, 47]] as const), x = k.rand(a[0], a[1]), z = k.rand(1, 73), r = k.rand(0.6, 1.8); const s = k.pick(["rubble", "soil", "gravel"] as const), yaw = k.rand(0, 3), tint = k.pick([0x9a7a6a, 0x8a6a5c, 0xa89484]); instead(k, () => k.cyl(s, x, -0.03, z, r, r * 0.8, 0.045 + i * 0.0006, 11, { yaw, solid: false, tint }), (g) => { const on = ground(x, z), q = on && Math.min(r, on.room); if (q && q > 0.45) spill(g, on.s, x, 0.013 + i * 0.0002, z, q, on.tint, i); }); }
  for (let i = 0; i < 210; i++) { const near = k.rand(), x = near < 0.35 ? k.rand(-47.6, -41) : near < 0.6 ? k.pick(RAILS) + k.pick([-2.4, 2.4, -2.9]) + k.rand(-0.4, 0.4) : near < 0.8 ? k.rand(45.4, 47.7) : k.rand(-22, -14.5), z = k.rand(0.5, 74); if (Math.abs(x + 44.5) < 3.6 && z < 5) continue; clump(k, [x, 0, z], k.pick(["straw", "grass", "straw"] as const), k.rand(0.5, 1), k.pick([0xe8d8a0, 0xd0d090, 0xf0d8b0])); }
}

// ---------------------------------------------------------------- the casting hall
function hall(k: Kit, own: number) {
  const wall = paint("corrugated", 0xb49484), sheet = paint("corrugated", 0xa08078), steel = paint("enamel", STEEL), roofAt = (x: number) => RIDGE - ((RIDGE - EAVE) * Math.abs(x)) / HALL;
  // side walls start 9 m from the middle: round the furnace the hall is open to both yards and to the sky
  for (const s of [-1, 1] as const) {
    skin(k, wall, "z", s * HALL, 9, GABLE, 0, EAVE, 0.24, [{ at: 14.5, w: 3.8, lo: 0, hi: 4 }, { at: 30, w: 3.4, lo: 0, hi: 4 }, { at: 22, w: 2.2, lo: RUNWAY, hi: RUNWAY + 2.5 }, { at: 12.4, w: 2, lo: RUNWAY + 0.9, hi: RUNWAY + 2.2 }, { at: 31.4, w: 2, lo: RUNWAY + 0.9, hi: RUNWAY + 2.2 }]);
    k.slab("concrete", s * HALL - 0.2, s * HALL + 0.2, 0, 0.7, 9, 12.6, { bevel: 0, tint: 0xb0a8a0 }); k.slab("concrete", s * HALL - 0.2, s * HALL + 0.2, 0, 0.7, 16.4, 28.3, { bevel: 0, tint: 0xb0a8a0 }); k.slab("concrete", s * HALL - 0.2, s * HALL + 0.2, 0, 0.7, 31.7, GABLE, { bevel: 0, tint: 0xb0a8a0 });
    for (const [z, w] of [[14.5, 3.8], [30, 3.4]] as const) { /* drawn a little proud of the kerb and the wall they'd otherwise lie level with */ const frame = (g: Kit, e: number) => { for (const o of [-1, 1]) g.box("enamel", s * HALL, 0, z + o * (w / 2 + 0.08 - e / 2), 0.4 + e, 4.1, 0.18 + e, { tint: 0xd0a040, bevel: 0.02 }); g.box("enamel", s * HALL, 4 - e, z, 0.42 + e, 0.22 + e, w + 0.34 + e, { tint: 0xd0a040, solid: false, bevel: 0.02 }); }; instead(k, () => frame(k, 0), (g) => frame(g, 0.03)); k.box("shutter", s * (HALL + 0.2), 3.5, z, 0.2, 0.7, w, { solid: false, tint: own, bevel: 0.02 }); }
    for (const z of [18.6, 26.6]) for (const o of [-1, 1]) k.box("pane", s * HALL + o * 0.13, 6.9, z, 0.03, 1.3, 3, { solid: false, bevel: 0 }); for (const z of [18.6, 26.6]) for (let i = 0; i < 6; i++) k.box("enamel", s * (HALL + 0.15), 6.9, z - 1.5 + i * 0.6, 0.05, 1.3, 0.05, { solid: false, bevel: 0, tint: IRON });
    for (let z = 0; z < GABLE + 0.1; z += 4.5) { if (z < 1 && plan.side < 0) continue; post(k, s * (HALL - 0.36), 0, z, 0.42, EAVE - 0.1, 0.3, { tint: STEEL, plate: z > 1 ? 0.4 : 0 }); if (z > 1) k.box("concrete", s * (HALL - 0.36), 0, z, 0.8, 0.4, 0.7, { tint: 0xb0a8a0, bevel: 0.03 }); }
    beam(k, steel, [s * (HALL - 0.36), EAVE - 0.1, 0], [s * (HALL - 0.36), EAVE - 0.1, 9], 0.36, 0.6); for (const z of [4.5]) beam(k, steel, [s * (HALL - 0.36), EAVE - 3, z], [s * (HALL - 0.36), EAVE - 0.6, z + 3], 0.14);
    for (const z of [11, 19.6, 26, 33.6]) wallLamp({ k, side: s > 0 ? "x+" : "x-", at: s * (HALL + 0.12) }, z, 3.6, s > 0 ? 60 : 36, 0xffd0a0);
    // the crane rail, wide enough to run along
    landing(k, Math.min(s * 12.75, s * 11.1), Math.max(s * 12.75, s * 11.1), RUNWAY, 0, GABLE + 0.2); k.slab("enamel", s * 11.1 - 0.09, s * 11.1 + 0.09, RUNWAY - 0.6, RUNWAY - 0.05, 0, GABLE - 0.2, { bevel: 0, tint: 0xc89a40 }); for (const [a, b] of [[1.15, 20.9], [23.1, 24.85]] as const) rail(k, [s * 11.16, RUNWAY, a], [s * 11.16, RUNWAY, b], "iron", 0xc89a40); rail(k, [s * 11.16, RUNWAY, 26.45], [s * 11.16, RUNWAY, GABLE - 0.2], "iron", 0xc89a40);
    // roof, one slope a side
    const slope = (z0: number, z1: number, x: number) => prism(k, sheet, "z", z0, z1, [[s * x, roofAt(x)], [s * (HALL + 0.6), roofAt(HALL + 0.6)], [s * (HALL + 0.6), roofAt(HALL + 0.6) - 0.2], [s * x, roofAt(x) - 0.2]]); slope(9, HATCH[0], 0); slope(...HATCH, 5); slope(HATCH[1], GABLE + 0.6, 0); beam(k, steel, [s * 5, roofAt(5) + 0.04, HATCH[0]], [s * 5, roofAt(5) + 0.04, HATCH[1]], 0.14, 0.34); for (let z = 9.2; z < GABLE + 0.4; z += 2.7) if (z < HATCH[0] || z > HATCH[1]) beam(k, paint("paint", 0x7a6458), [0, RIDGE + 0.05, z], [s * (HALL + 0.6), roofAt(HALL + 0.6) + 0.05, z], 0.09, 0.06);
    beam(k, paint("paint", 0x6a6460), [s * (HALL + 0.66), roofAt(HALL + 0.6) - 0.02, 9], [s * (HALL + 0.66), roofAt(HALL + 0.6) - 0.02, GABLE + 0.6], 0.16, 0.16); for (const z of [9.4, 24]) pole(k, paint("paint", 0x6a6460), [s * (HALL + 0.3), 0, z], [s * (HALL + 0.3), EAVE - 0.1, z], 0.07);
    prism(k, wall, "z", GABLE - 0.12, GABLE + 0.12, [[0, EAVE], [s * HALL, EAVE], [0, RIDGE - 0.2]]);
  }
  for (let z = 9.2; z < GABLE; z += 4.45) { beam(k, steel, [-HALL, EAVE - 0.05, z], [HALL, EAVE - 0.05, z], 0.14, 0.2); for (const s of [-1, 1]) for (const [a, b] of [[12.4, 9], [6, 9], [6, 3], [0, 3]] as const) beam(k, steel, [s * a, a === 0 ? RIDGE - 0.3 : a === 6 ? RIDGE - 0.25 - (3 * a) / HALL : EAVE, z], [s * b, b === 3 || b === 9 ? (a === 6 && b === 3 ? EAVE : b === 9 ? EAVE + 0.02 : EAVE) : EAVE, z], 0.08); beam(k, steel, [0, RIDGE - 0.2, z], [0, EAVE - 0.1, z], 0.08); }
  // end wall with the big gate, and the gangway doors up at the crane rail
  skin(k, wall, "x", GABLE, -HALL, HALL, 0, EAVE, 0.24, [{ at: 0, w: 5.6, lo: 0, hi: 4.8 }, { at: -11.9, w: 1.4, lo: RUNWAY, hi: RUNWAY + 2.4 }, { at: 11.9, w: 1.4, lo: RUNWAY, hi: RUNWAY + 2.4 }]); for (const [a, b] of [[-HALL, -2.8], [2.8, HALL]] as const) k.slab("concrete", a, b, 0, 0.7, GABLE - 0.2, GABLE + 0.2, { bevel: 0, tint: 0xb0a8a0 });
  for (const s of [-1, 1]) instead(k, () => k.box("enamel", s * 2.9, 0, GABLE, 0.2, 4.9, 0.44, { tint: 0xd0a040, bevel: 0.02 }), (g) => g.box("enamel", s * 2.895, 0, GABLE, 0.23, 4.9, 0.46, { tint: 0xd0a040, bevel: 0.02 })); k.box("shutter", 0, 4.2, GABLE + 0.22, 5.8, 0.8, 0.24, { solid: false, tint: own, bevel: 0.02 }); for (const x of [-7.4, 7.4]) { k.box("pane", x, 5.6, GABLE + 0.13, 4.4, 1.9, 0.03, { solid: false, bevel: 0 }); for (let i = 0; i < 9; i++) k.box("enamel", x - 2.2 + i * 0.55, 5.6, GABLE + 0.16, 0.05, 1.9, 0.05, { solid: false, bevel: 0, tint: IRON }); wallLamp({ k, side: "z+", at: GABLE + 0.12 }, x * 0.56, 4.4); }
  // the vent along the ridge: run down either side of it, or over the top
  for (const s of [-1, 1]) for (const [a, b] of [[14, HATCH[0] - 0.1], [HATCH[1] + 0.1, 32]] as const) { k.slab("corrugated", s * 1.9 - 0.08, s * 1.9 + 0.08, roofAt(1.9) - 0.1, 13.3, a, b, { bevel: 0, tint: 0x8a6254 }); stand(k, "louvres", [s, 0, a], () => { for (let z = a + 0.5; z < b; z += 0.75) k.box("enamel", s * 2, 12.1, z + 0.15, 0.05, 0.9, 0.5, { solid: false, bevel: 0, tint: 0x4a3f3a }); }, (g) => louvres(g, s * 1.98, 12.1, 0.9, a + 0.35, b - 0.35, s, 0x7a5c50)); }
  for (const [a, b] of [[14, HATCH[0] - 0.1], [HATCH[1] + 0.1, 32]] as const) { k.slab("paint", -2.25, 2.25, 13.3, 13.42, a - 0.2, b + 0.2, { bevel: 0, tint: 0x7a6458 }); for (const z of [a, b]) k.slab("corrugated", -1.9, 1.9, 11.4, 13.3, z - 0.08, z + 0.08, { bevel: 0, tint: 0x8a6254 }); }
  for (const s of [-1, 1]) stand(k, "vent", [s, 0, 17.2], () => { k.cyl("zinc", s * 8.4, roofAt(8.4) - 0.3, 17.2, 0.7, 0.7, 1.5, 14, { tint: 0xa89088 }); k.cyl("zinc", s * 8.4, roofAt(8.4) + 1.2, 17.2, 1, 0.3, 0.4, 14, { tint: 0x8a7a74 }); k.box("zinc", s * 7.6, roofAt(7.6) - 0.3, 29.4, 1.6, 1.4, 2.2, { tint: 0x9a8a82, bevel: 0.03 }); }, (g) => {
    const f = turned([s * 8.4, roofAt(8.4) - 0.3, 17.2]).put; spin(g, "paint", f, [[0.68, 0], [0.68, 0.62], [0.72, 0.63], [0.72, 0.72], [0.68, 0.73], [0.68, 1.3], [0.6, 1.34], [0.6, 1.52]], 24, { crease: 0.6, tint: (a, j) => [0.2, 0.13, 0.1].map((c) => c * (j > 4 ? 0.3 : 0.85 + 0.3 * Math.abs(Math.sin(a * 21 + j)))) as V3 }); spin(g, "paint", f, [[0.6, 1.5], [0.98, 1.44], [0.99, 1.53], [0.3, 1.88], [0.22, 1.9], [0, 1.94]], 24, { crease: 0.6, tint: (a, j) => [0.17, 0.11, 0.085].map((c) => c * (Math.round(a * 24) % 4 ? 1 : 0.72) * (j ? 1 : 0.4)) as V3 });
    const y = roofAt(7.6) - 0.3, X = s * 7.6; g.box("paint", X, y, 29.4, 1.56, 1.3, 2.16, { tint: 0x8a7468, bevel: 0 }); g.box("paint", X, y + 1.3, 29.4, 1.72, 0.09, 2.32, { tint: 0x6a5850, bevel: 0 }); for (const e of [-1, 1]) louvres(g, X + e * 0.78, y + 0.55, 0.62, 28.5, 30.3, e, 0x7a665c);
  });
  // off the end of the ridge onto the furnace, and off the eaves toward the crane
  for (const z of [HATCH[0] + 0.02, HATCH[1] - 0.02]) takeoff(k, [-1.2, z], [1.2, z], 13.43);
  takeoff(k, [-0.9, 9.14], [0.9, 9.14], RIDGE + 0.02);

  // ---- the floor: iron runs from the taphole down the middle, and off to the pots at the sides
  const runner = (x0: number, z0: number, x1: number, z1: number, w: number) => { const X = Math.abs(x1 - x0) > Math.abs(z1 - z0), a = (o: number, wide: number, h: number, s: "lampAmber" | "soil", t: number) => (X ? k.slab(s, x0, x1, 0.002, h, z0 + o - wide / 2, z0 + o + wide / 2, { solid: false, bevel: 0, tint: t }) : k.slab(s, x0 + o - wide / 2, x0 + o + wide / 2, 0.002, h, z0, z1, { solid: false, bevel: 0, tint: t })); aglow(k, () => a(0, w, 0.03, "lampAmber", 0xffffff)); for (const e of [-1, 1]) a(e * (w / 2 + 0.16), 0.32, 0.1, "soil", 0x6a5a50); };
  stand(k, "runners", [0, 0, 5.2], () => { runner(0, 5.2, 0, 20.4, 0.34); runner(0.2, 17.4, 5.4, 17.4, 0.26); runner(-5.4, 13, -0.2, 13, 0.26); }, (g) => { channel(g, [0, 5.25], [0, 20.6], 0.32, [[-1, 11.8, 12.5], [1, 7.4, 8.1]]); channel(g, [0.16, 17.4], [5.2, 17.4], 0.24); channel(g, [-0.16, 13], [-5.2, 13], 0.24); for (const [x, z, r, c] of [[5.3, 17.4, 0.42, 0.5], [-5.3, 13, 0.42, 0.5], [0, 21.2, 0.95, 0.9]] as const) melt(g, luck([x, 0, z]), [x, 0.056, z], r, c); }); k.slab("rubble", -1.4, 1.4, -0.02, 0.05, 20.4, 23.6, { solid: false, bevel: 0, tint: 0x5a4c46 });
  k.lamp([0, 2.6, 13], 0xff8a3c, 46, 13); k.lamp([0, 2.8, 19.6], 0xff8a3c, 34, 11);
  for (const [x, z, a] of [[6.8, 17.4, 0], [-6.8, 13, 0], [-7.6, 26, 0.5]] as const) ladle(k, x, 0, z, { full: a === 0, yaw: a + Math.PI / 2 });
  for (const [x, z] of [[-7, 16.6], [7, 12.6], [-7, 29.4], [7, 29.4], [0, 33]] as const) { hung(k, [x, 8.9, z], () => { k.cyl("rubber", x, 8.1, z, 0.012, 0.012, 0.8, 5, { solid: false }); k.cyl("enamel", x, 7.8, z, 0.5, 0.12, 0.34, 14, { solid: false, tint: 0x4f6a6a }); unseen(k, () => k.cyl("lampWarm", x, 7.76, z, 0.2, 0.2, 0.05, 10, { solid: false })); dish(k, x, 7.76, z, 0.3); }, SHADE); k.lamp([x, 6.4, z], 0xffd8a8, 150, 17); }
  // sand beds with pigs of iron cooling in them
  for (const z of [22, 24.6]) { k.slab("wood", 3.6, 9.4, 0, 0.42, z - 0.9, z + 0.9, { tint: 0x8a7464, bevel: 0.03 }); k.slab("soil", 3.7, 9.3, 0.4, 0.45, z - 0.8, z + 0.8, { solid: false, bevel: 0, tint: 0x9a8474 }); stand(k, "pigs", [6, 0, z], () => { for (let i = 0; i < 9; i++) aglow(k, () => k.box(i % 4 === 1 ? "lampAmber" : "rust", 4.1 + i * 0.6, 0.45, z, 0.26, 0.09, 1.3, { solid: false, bevel: 0.02, tint: 0xa89088 })); }, (g) => { const l = luck([6, 0, z]); for (let i = 0; i < 9; i++) { const x = 4.1 + i * 0.6, hot = i % 4 === 1, e = l(-0.05, 0.05); if (hot) aglow(g, () => g.box("lampAmber", x, 0.43, z + e, 0.22, 0.05, 1.1, { bevel: 0 })); for (const q of hot ? [-0.46, 0, 0.46] : [0]) ingot(g, x + l(-0.01, 0.01), 0.45, z + e + q, 0.27, l(0.08, 0.11), hot ? 0.42 : l(1.2, 1.36), hot ? 0x6a3c2c : l.pick([0xa89088, 0x8a7870, 0x98807a])); } }); }
  stand(k, "pile", [-9.4, 0, 20.6], () => { for (let i = 0; i < 3; i++) for (let j = 0; j < 4 - i; j++) k.box("rust", -9.4 + i * 0.1, 0.36 * i, 20.6 + j * 0.62 + i * 0.3, 1.5, 0.34, 0.54, { tint: 0xa08a80, bevel: 0.04 }); }, (g) => { const l = luck([-9.4, 0, 20.6]); for (let i = 0; i < 3; i++) for (let j = 0; j < 4 - i; j++) for (const h of [0, 0.18]) ingot(g, -9.4 + i * 0.1 + l(-0.05, 0.05), 0.36 * i + h, 20.6 + j * 0.62 + i * 0.3 + l(-0.02, 0.02), l(1.4, 1.54), 0.172, l(0.5, 0.56), l.pick([0xa08a80, 0x8a7870, 0xb09488])); });
  lowWall(k, [2.6, 28.6], [6.6, 28.6], 0); lowWall(k, [-4.4, 31.8], [-1.2, 31.8], 0); item(k, "machine", 6.1, 0, 35.7, Math.PI); item(k, "lockers", -8.6, 0, 35.7, Math.PI); item(k, "toolcart", -4.8, 0, 35.6, Math.PI); k.prop("portable_welding_cart", 10.2, 0, 19.9, 1); k.prop("Barrel_01", -10.6, 0, 18.4, 0); k.prop("Barrel_01", -10.2, 0, 19, 1.2); crates(k, [9.4, 0, 9.4], 0.2, 4); k.prop("tool_cart", 4.2, 0, 11.4, 0.7);
  // up to the crane rail, and the crane across it
  craneUp(k); overhead(k);
}
/** Stairs from the hall floor to the crane rail, one each side. */
function craneUp(k: Kit) { for (const s of [-1, 1] as const) { stairs(k, s * 10.35, 0, 36 - 1.2, "z-", 1.3, RUNWAY, { kind: "iron", rails: [1, -1] }); landing(k, Math.min(s * 9.7, s * 11.2), Math.max(s * 9.7, s * 11.2), RUNWAY, 24.9, 26.4, { rails: [s > 0 ? "x0" : "x1"] }); } }
/** The travelling crane: two girders with a floor between, a pot of iron on its hook. */
function overhead(k: Kit) {
  const y = RUNWAY, z = 22, t = paint("enamel", 0xc89a40); landing(k, -11.2, 11.2, y, z - 1, z + 1, { rails: [] }); for (const s of [-1, 1]) { k.slab("enamel", -11.2, 11.2, y - 0.75, y - 0.1, z + s * 1 - 0.09, z + s * 1 + 0.09, { bevel: 0.01, tint: t.tint }); rail(k, [-11, y, z + s * 0.96], [11, y, z + s * 0.96], "iron", t.tint); }
  stand(k, "hoist", [3.2, y, z], () => { k.box("enamel", 3.2, y, z, 1.7, 1.2, 1.1, { tint: 0x8a5a40, bevel: 0.04 }); pole(k, paint("zinc", 0x6a6a68), [2.6, y + 1.3, z], [3.8, y + 1.3, z], 0.3, false, 12); }, (g) => { hoist(g, [3.2, y, z], 1.7, 1.2, 1.1); /* what the pot hangs by */ for (const e of [-1, 1]) { g.box("paint", 3.2 + e * 1.52, 3.1, z, 0.07, 1.3, 0.24, { bevel: 0, tint: 0x5a4a3a }); g.box("paint", 3.2 + e * 1.52, 2.9, z + 0.05, 0.09, 0.22, 0.42, { bevel: 0, tint: 0x5a4a3a }); g.box("paint", 3.2 + e * 1.52, 3.05, z + 0.24, 0.09, 0.3, 0.12, { bevel: 0, tint: 0x5a4a3a }); } }, (g) => hoistWords(g, [3.2, y, z], 1.1)); for (const e of [-1, 1]) beam(k, paint("rubber", 0x807870), [3.2 + e * 1.5, y - 0.6, z], [3.2 + e * 1.5, 4.2, z], 0.06); beam(k, t, [1.5, 4.2, z], [4.9, 4.2, z], 0.24, 0.34); ladle(k, 3.2, 1.75 + 0.3, z, { stand: false, full: false, yaw: 0 });
  stand(k, "cab", [-8.6, y, z], () => { k.box("enamel", -8.6, y - 2.4, z + 1.7, 1.7, 2, 1.3, { tint: 0xb8b0a0, bevel: 0.04, solid: true }); k.box("pane", -8.6, y - 1.7, z + 2.37, 1.4, 1, 0.03, { solid: false, bevel: 0 }); }, (g) => cab(g, [-8.6, y - 2.4, z + 1.7], 1.7, 2, 1.3), (g) => cabWords(g, [-8.6, y - 2.4, z + 1.7], 1.3));
}

// ---------------------------------------------------------------- where the crews start
function homes(k: Kit, st: Style, own: number) {
  // the power house, straight across from the hall's gate
  const power = thinBars(k, [-10, 13, 47.5, 58], -1, () => building(k, { x0: -10, x1: 13, z0: 47.5, z1: 58, floors: 2, style: st, doors: [["z-", 0, 0, { w: 3 }], ["z+", 2, 0, { w: 3 }], ["z-", 11.4, 1, { w: 1.4, h: 2.4, bare: true }], ["x-", 53.4, 0, { w: 2 }], ["z-", -7.6]], windows: [["z-", -4, 1], ["z-", 5.6, 1]], stairs: [{ side: "x+", from: 56.7, toward: "-", floors: [0, 1] }, { side: "x-", from: 56.7, toward: "-", floors: [1, 2] }], walls: [["z", 7.4, [50.4], 0], ["z", 1.2, [55], 1]], dress: ["workshop", "office"], gaps: [["z-", 2, 2.4], ["x-", 50, 2]] }));
  for (const [x, z] of [[-5, 51], [2, 53.4]] as const) tubeLight(k, x, st.storey - 0.3, z, 2.2, "x", 0xf4e8d4, 60); turbine(k, -7.2, 56.76, st.storey - 0.2);
  catwalk(k, [[11.4, st.storey, 47.6], [11.8, RUNWAY, 38.4], [11.9, RUNWAY, 36]], 1.3); for (const z of [41, 45]) beam(k, paint("enamel", IRON), [11.6, 0, z], [11.6, mix(st.storey, RUNWAY, (47.6 - z) / 9.2) - 0.15, z], 0.16, 0.16, true);
  // the engine shed: three tracks go straight through it
  thinBars(k, [-42, -23, 50, 62], -1, () => building(k, { x0: -42, x1: -23, z0: 50, z1: 62, floors: 1, style: { ...st, storey: 5.4, roof: { kind: "gable", m: paint("corrugated", 0x9a8478), pitch: 0.36, over: 0.3, open: true } }, ridge: "z", blank: ["x-"], doors: RAILS.flatMap((x) => (["z-", "z+"] as const).map((d) => [d, x, 0, { w: 3.8, h: 4.5, bare: true }] as const)).map((d) => [...d]), dress: ["empty"] }));
  // stores on the ore side
  thinBars(k, [20, 38, 52, 61], -1, () => building(k, { x0: 20, x1: 38, z0: 52, z1: 61, floors: 1, style: { ...STYLES.shed, wall: paint("corrugated", plan.by(0xd0a898, 0xa8c0bc)), storey: 4.2, roof: { ...STYLES.shed.roof, pitch: 0.34 } }, ridge: "x", doors: [["z-", 25, 0, { w: 3, h: 3 }], ["z+", 33, 0, { w: 3, h: 3 }], ["x-", 56.5, 0, { w: 2, h: 2.6 }]], dress: ["store"] }));
  // yard at the back: covers the way out, and shows what the place is for
  container(k, 16.4, 0, 60.4, 6.06, "z", { tint: own, open: true }); container(k, -16.4, 0, 60.6, 6.06, "z", { tint: 0xa88a5a }); boxTruck(k, [44, 0, 62], Math.PI + 0.06, { tint: plan.by(0xc8b89a, 0x9ab0b0), worn: 0.6 }); lampPost(k, [-15.4, 0, 50.6], 1.2, { on: true }); lampPost(k, [17.6, 0, 49.6], -1.4, { on: true }); lampPost(k, [15.6, 0, 70], 2.4);
  for (const [x, z, a] of [[8, 60.2, 0.1], [9.4, 60.4, -0.2], [27.4, 63, 1.4], [-20, 72.4, 0.3]] as const) pallet(k, [x, 0, z], a, { load: k.pick(["sacks", "boxes", "bricks"] as const) }); item(k, "bench", -4, 0, 58.2, 0); item(k, "crates", -7.8, 0, 58.2, 0); item(k, "barrels", 6.4, 0, 58.2, 0); k.prop("covered_car", 4, 0, 72, 1.5); k.prop("covered_car", 10, 0, 72.2, 1.64);
  tank(k, -45.2, 0, 66, { r: 1.7, high: 3.4, legs: 4.2, steel: true, tint: plan.by(0xc88a70, 0x8aa8a8) }); for (const x of RAILS) { stand(k, "buffer", [x, 0.5, 72], () => k.box("wood", x, 0.5, 72, 2.5, 0.5, 0.5, { tint: 0x9a6a50, bevel: 0.04 }), (g) => { timber(g, x, 0.5, 72, 2.48, 0.48, 0.48, "x", 0xb08468); for (const e of [-1, 1]) { g.box("rust", x + e * 0.8, 0, 72.02, 0.16, 1.05, 0.2, { bevel: 0, tint: 0xa08878 }); for (const h of [0.62, 0.86]) g.box("paint", x + e * 0.8, h, 71.75, 0.26, 0.05, 0.03, { bevel: 0, tint: 0x3a3634 }); spin(g, "paint", turned([x + e * 0.8, 0.76, 71.77], 0, -Math.PI / 2).put, [[0.09, 0], [0.09, 0.2], [0.24, 0.21], [0.24, 0.27], [0.12, 0.3], [0, 0.31]], 14, { tint: 0x4a4644 }); g.box("paint", x + e * 1.12, 0.5, 72, 0.14, 0.49, 0.495, { bevel: 0, tint: e > 0 ? 0xd8d0c0 : 0xb03a2c }); } }); for (const e of [-1, 1]) beam(k, paint("enamel", 0xb04a38), [x + e * 0.8, 0.9, 72.1], [x + e * 0.8, 0, 73.6], 0.16, 0.16, true); }
  for (const [a, b] of [[-SIDE + 0.4, -43], /* the stair up to the pipes comes down between these two */ [-22.9, -21.1], [-18.4, -16], [38.8, SIDE - 0.4]] as const) lowWall(k, [a, 50.6], [b, 50.6], 0); lowWall(k, [14.8, 53], [18.6, 53], 0);
  for (const [x, z] of [[-6, 63.6], [17.4, 72.6]] as const) for (let i = 0; i < 4; i++) k.box("rust", x + k.rand(-0.1, 0.1), i * 0.24, z, 3.2, 0.2, 1.5, { yaw: k.rand(-0.05, 0.05), tint: 0xc8b0a4, bevel: 0.02 });
  for (const [x, z, a] of [[26, 71.6, 0], [28.2, 71.8, 0], [30.4, 71.6, 0]] as const) coil(k, [x - 0.9, 0.86, z], 0.86, 1.8, 18, () => k.cyl("zinc", x - 0.9, 0.86, z, 0.86, 0.86, 1.8, 18, { roll: -Math.PI / 2, yaw: a, tint: 0xa8acb0 })); heap(k, 40.4, 70, 3.4, 2.2, 0x6a5a58); ladle(k, 11.6, 0, 64.4, { yaw: 0.6 }); ladle(k, -10.6, 0, 73, { yaw: -0.3 }); lowWall(k, [-3, 64.4], [-3, 61.6], 0); barriers(k, flat, [[20.4, 65.6], [24.6, 65.6]]);
  stand(k, "wheels", [-16, 0, 66.5], () => { for (let i = 0; i < 4; i++) { k.cyl("enamel", -16 - i * 0.5, 0.48, 66.4, 0.48, 0.48, 0.14, 16, { pitch: Math.PI / 2, solid: false, tint: 0x6a5a54 }); } k.box("rust", -16.8, 0, 66.5, 2.2, 0.9, 0.5, { tint: 0x8a7468, bevel: 0.1 }); }, (g) => wheels(g, -17.92, -15.68, 66.5, 4)); for (const [x, z, r] of [[5, 65, 2.6], [14, 63.4, 1.7], [-8, 67.4, 2]] as const) instead(k, () => k.cyl("tarmac", x, -0.03, z, r, r, 0.047, 13, { solid: false, tint: 0x8a8480 }), (g) => mended(g, x, z, r * 1.05, r * 0.7, 0x8a8480));
  dress(k); return power;
}
/** What hangs on the walls of the hall, the power house, the engine shed and the stores. */
function dress(k: Kit) {
  {
    const g = k, W = FACES; seen(k, (g) => slate(g, [12.87, 2, 20.2], W["x-"], ["DAYS SINCE", "A SPILL", "0"])); buckets(g, [12.87, 1.1, 24.6], W["x-"]); switchgear(g, [-12.87, 1.0, 20.2], W["x+"], 4); pegs(g, [-12.87, 1.9, 24.7], W["x+"], 7); seen(k, (g) => goal(g, [6.6, 0.72, GABLE + 0.13], W["z+"], 3, 1.9));
    // power house: where you clock on, on both sides of the way in, and the board nobody touches
    clock(g, [7.32, 1.6, 52.6], W["x-"]); pegs(g, [7.32, 1.9, 55.3], W["x-"], 7); switchgear(g, [-1.9, 0.9, 57.59], W["z-"], 2.2); spanners(g, [-0.64, 1.6, 57.59], W["z-"]); buckets(g, [-2.3, 1.1, 47.91], W["z+"], 3);
    // engine shed
    const X = -41.59; seen(k, (g) => slate(g, [X, 2.1, 56], W["x+"], ["TRAINS TODAY", "LATE", "LATER", "NO"], 2.2, 1.4)); pegs(g, [X, 1.9, 52.6], W["x+"], 8); spanners(g, [X, 1.7, 59.2], W["x+"]); buckets(g, [-23.41, 1.1, 54], W["x-"], 2); switchgear(g, [-23.41, 1.0, 58], W["x-"], 3.2);
  }
}

// ---------------------------------------------------------------- west: the rail yard
function railYard(k: Kit, own: number) {
  for (const x of RAILS) track(k, [x, 0.02, 0], [x, 0.02, 72], { ballast: false });
  wagon(k, [RAILS[0], 0.02, 14], 0, { kind: "box", tint: 0x8a4a38, worn: 0.8 }); wagon(k, [RAILS[0], 0.02, 38.6], 0, { kind: "hopper", worn: 0.8 }); wagon(k, [RAILS[1], 0.02, 27.4], 0, { kind: "flat", worn: 0.6 }); wagon(k, [RAILS[2], 0.02, 16.4], 0, { kind: "tank", worn: 0.8, tint: 0x5a4a44 }); wagon(k, [RAILS[2], 0.02, 41.4], 0, { kind: "box", tint: plan.by(0x9a5a40, 0x4a6a70), worn: 0.7 }); torpedo(k, RAILS[1], 45.5, { hot: true });
  // coils of plate on the flat truck
  for (const z of [24.4, 27.2, 30]) coil(k, [RAILS[1] - 0.95, 2.05, z], 0.85, 1.9, 20, () => k.cyl("zinc", RAILS[1] - 0.95, 2.05, z, 0.85, 0.85, 1.9, 20, { roll: -Math.PI / 2, tint: 0x9aa0a4 }));
  if (plan.side > 0) locomotive(k, [RAILS[2], 0.02, 63.5], Math.PI, { diesel: true, tint: SOUTH }); else locomotive(k, [RAILS[2], 0.02, 63.5], Math.PI, { diesel: true, tint: NORTH });
  // footbridge from the pipes across to the wall
  catwalk(k, [[CATCHER - 0.7, WALK, 24], [-44, WALK, 24]], 1.7); stairs(k, -45, 0, 24.9 + 9.94, "z-", 1.5, WALK, { kind: "iron", rails: [1, -1] }); landing(k, -45.8, -43.9, WALK, 23.1, 24.95, { rails: ["x0", "z0"] }); for (const x of [-23.4, -29.5, -35.5, -41.4]) lattice(k, x, 0, 24, WALK - 0.2, 1, 1, { tint: STEEL, leg: 0.12 });
  // crossings of old sleepers, huts, relay boxes, the odd wheel set
  for (const z of [5.4, 33.4]) for (const x of RAILS) k.slab("wood", x - 1.3, x + 1.3, 0.02, 0.14, z - 1.2, z + 1.2, { solid: false, bevel: 0.01, tint: 0x9a8474 }); mass(k, { x0: -47.6, x1: -43.6, z0: 42, z1: 47, floors: 1, style: { ...STYLES.shed, wall: paint("wood", 0xc09078), storey: 2.8 }, faces: ["x+", "z-", "z+"], doors: [["x+", 44.5, 0, { shut: true, w: 1.3, h: 2.2 }]] });
  for (const [x, z] of [[-29.4, 8.6], [-35.6, 34.8], [-23.2, 30.8], [-41.6, 11]] as const) k.prop("utility_box_02", x, 0, z, Math.PI / 2); for (let i = 0; i < 7; i++) { const X = -29.6 + (i % 2) * 0.05, Y = 0.14 * Math.floor(i / 2), Z = 16.6 + (i % 2) * 0.3 + k.rand(0, 0.1); instead(k, () => k.box("wood", X, Y, Z, 0.26, 0.14, 2.5, { tint: 0x9a8474, bevel: 0.01 }), (g) => timber(g, X, Y, Z, 2.49, 0.135, 0.25, "z", shade(0x9a8474, 0.8 + 0.06 * i))); } lowWall(k, [-36.4, 6.2], [-34.4, 6.2], 0); lowWall(k, [-24, 21], [-24, 17.6], 0); lowWall(k, [-46.6, 14], [-42.6, 14], 0); lowWall(k, [-30.6, 36.6], [-28.4, 36.6], 0); crates(k, [-23, 0, 45.6], 0.2, 5); item(k, "sacks", -47.6, 0, 20, Math.PI / 2);
  poles(k, flat, [[-41.2, 6], [-41.2, 32], [-43, 58], [-43, 73]], { wires: 3 }); container(k, -45, 0, 54.6, 6.06, "z", { tint: own });
}
/** Two gas mains on trestles with a walk between them, going the length of the yard. The break in the middle is a jump. */
function pipeBridge(k: Kit) {
  const x = CATCHER; for (const [a, b] of [[4.15, 23.2], [24.8, 41.2]] as const) { k.slab("tread", x - 0.75, x + 0.75, WALK - 0.08, WALK, a, b, { bevel: 0, draw: a < 20 ? { max: [0, 0, -0.1] } : { min: [0, 0, 0.1] } }); } landing(k, x - 0.75, x + 0.75, WALK, 23.1, 24.9);
  for (const s of [-1, 1]) { pipes(k, [[x + s * 1.25, WALK - 0.1, 5.4], [x + s * 1.25, WALK - 0.1, s < 0 ? 22.6 : 40.6]], 0.45, { tints: [s < 0 ? 0xa86a50 : 0x8a8a78] }); if (s < 0) pipes(k, [[x + s * 1.25, WALK - 0.1, 25.4], [x + s * 1.25, WALK - 0.1, 40.6]], 0.45, { tints: [0xa86a50] }); }
  for (const z of [8, 16, 30, 38]) { for (const s of [-1, 1]) { post(k, x + s * 1.5, 0, z, 0.24, WALK - 0.6, 0.24, { tint: STEEL, plate: 0.3 }); beam(k, paint("enamel", STEEL), [x - s * 1.5, 0.6, z], [x + s * 1.5, WALK - 0.8, z], 0.08); k.box("concrete", x + s * 1.5, 0, z, 0.6, 0.3, 0.6, { tint: 0xb0a8a0, bevel: 0.02 }); } k.box("enamel", x, WALK - 0.72, z, 3.6, 0.2, 0.26, { tint: STEEL, solid: false }); }
  stairs(k, x, 0, 41.1 + 9.94, "z-", 1.5, WALK, { kind: "iron", rails: [1, -1] });
  // through the hall wall onto the crane rail
  catwalk(k, [[x + 0.7, WALK, 22], [-HALL - 0.1, RUNWAY + 0.02, 22], [-HALL + 0.5, RUNWAY + 0.02, 22]], 1.6);
  // a valve wheel and a box to duck behind, up there
  box(k, "shipPaint", [x, WALK, 13.4], 0.5, 1.05, 0.6, 0x4f6a6a); box(k, "shipPaint", [x, WALK, 33], 0.5, 1.05, 0.6, 0x4f6a6a);
}

// ---------------------------------------------------------------- east: the ore yard
function heap(k: Kit, x: number, z: number, r: number, h: number, tint: number) { const s = k.pick(["rubble", "gravel"] as const); mound(k, s, x, z, r, h, tint, () => { k.cyl(s, x, -0.1, z, r, r * 0.42, h * 0.62, 22, { tint, yaw: k.rand(0, 3), caps: false }); k.cyl(s, x, h * 0.62 - 0.12, z, r * 0.43, r * 0.12, h * 0.38, 22, { tint: shade(tint, 1.08), yaw: k.rand(0, 3) }); for (let i = 0; i < 26; i++) { const a = k.rand(0, 6.28), q = r * k.rand(0.85, 1.18), e = k.rand(0.1, 0.42); k.box(s, x + Math.cos(a) * q, -0.05, z + Math.sin(a) * q, e * 1.3, e, e, { yaw: a, roll: 0.3, bevel: e * 0.2, solid: false, tint: shade(tint, k.rand(0.8, 1.2)) }); } }); }
function oreYard(k: Kit, own: number) {
  const bin = paint("concrete", 0xb0a498); for (const z of [26, 38.4]) { k.slab(bin.surf, 34.6, SIDE, -0.2, 2.5, z - 0.3, z + 0.3, { bevel: 0.04, tint: bin.tint }); for (let x = 36; x < SIDE; x += 3) k.box(bin.surf, x, 0, z, 0.4, 2.3, 1.1, { bevel: 0.04, tint: 0xa09488 }); }
  heap(k, 42.2, 19, 4.6, 3.2, 0xa8583c); heap(k, 39.3, 31.5, 3.3, 2.3, 0x6a5a58); heap(k, 24.4, 33, 4.2, 2.9, 0xb06a48); heap(k, 42, 44.6, 4, 2.7, 0xb8a090);
  excavator(k, [37, 0, 35.6], -2.2, { reach: 0.6, tint: 0xd8a030, worn: 0.5 }); dumpTruck(k, [20.4, 0, 43.2], 0.35, { tint: plan.by(0xd8a030, 0xc89838), worn: 0.5 });
  // the ore bridge: up the tower, over the yard, and a drop onto the hall roof
  const top = trussTower(k, 45, 0, 30.4, 4, { tint: 0xc08a3a }); gantry(k, [43.5, 31], [16.4, 31], 0, top + 0.02, { w: 1.8, tint: 0xc08a3a, hoist: 0.72 }); takeoff(k, [16.46, 30.2], [16.46, 31.8], top + 0.02); box(k, "enamel", [31.5, top, 31.4], 1.5, 1.2, 0.8, 0x8a5a40, "chest"); box(k, "enamel", [22.4, top, 30.6], 1.2, 1.15, 0.7, 0x4f6a6a);
  // road side: things put down and forgotten
  lowWall(k, [15.4, 20.6], [18.6, 20.6], 0); lowWall(k, [24, 14], [27.4, 14], 0); lowWall(k, [35, 13.6], [38.4, 13.6], 0); barriers(k, flat, [[15.2, 36], [19.4, 36]]); barriers(k, flat, [[33, 46.6], [37.2, 47.4]]); container(k, 26, 0, 45.6, 6.06, "x", { tint: own, open: true }); crates(k, [46, 0, 10.6], 0.4, 5); k.prop("wooden_crate_02", 18, 0, 26, 0.4); k.prop("portable_generator", 18.4, 0, 28, 0.2); k.prop("old_tyre", 24, 0, 41, 0); k.prop("old_tyre", 24.2, 0.2, 41.1, 1); pallet(k, [33.4, 0, 27.6], 0.3, { load: "bricks" }); item(k, "generator", 34.5, 0, 20.4, 0.1);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3 - i; j++) { const X = 18.4 + (j + i / 2) * 0.86, Y = 0.42 + i * 0.74; pipe(k, X, Y, 14.2, 18.6, 0.42, 12, () => pole(k, paint("rust", 0xd0b0a0), [X, Y, 9 + 5.2], [X, Y, 9 + 9.6], 0.42, true, 12)); }
}
/** Ore goes up two belts to the top of the furnace. So can you. */
function belts(k: Kit) {
  const [x, y, z] = BELT, h = 2.3, tint = 0xb8904a; lattice(k, x, 0, z, y - 0.2, 4.6, 4.2, { tint: STEEL, leg: 0.26, bay: 3 }); landing(k, x - h, x + h, y, z - h, z + h); rail(k, [x - h + 0.04, y, z + h - 0.04], [x - 0.95, y, z + h - 0.04], "iron"); rail(k, [x + 0.95, y, z + h - 0.04], [x + h, y, z + h - 0.04], "iron"); rail(k, [x + h - 0.04, y, z + h], [x + h - 0.04, y, z + 0.2], "iron"); rail(k, [x - h + 0.04, y, z + 0.4], [x - h + 0.04, y, z + h], "iron"); rail(k, [x - 0.4, y, z - h + 0.04], [x + 1, y, z - h + 0.04], "iron");
  for (const a of [-1, 1]) for (const b of [-1, 1]) post(k, x + a * 2.15, y, z + b * 2.15, 0.16, 3.2, 0.16, { tint: STEEL, plate: 0 }); k.slab("corrugated", x - 2.8, x + 2.8, y + 3.2, y + 3.3, z - 2.8, z + 2.8, { bevel: 0, tint: 0xa88070 }); k.slab("corrugated", x + 2.2, x + 2.28, y + 0.02, y + 3.2, z - 0.4, z + 2.3, { bevel: 0, tint: 0xa88070 }); box(k, "shipPaint", [x + 1.2, y, z + 1.0], 1.3, 1.2, 1, 0x4f6a6a);
  rocks(k, () => conveyor(k, [x, 0.3, z + h + 21.4], [x, y, z + h - 0.05], 0, 1.7, { tint, load: 0x9a5a44 }));
  // the second one rides over the stoves and the hall roof, so it stands on two towers and not on trestles
  const a: V3 = [x - h + 0.1, y, z - 1.1], b: V3 = [5.05, CROWN, 3.75]; conveyor(k, a, b, CROWN, 1.7, { tint }); const at = (t: number) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)] as const; const p = at(0.36); lattice(k, p[0], 0, p[2], p[1] - 0.35, 2.4, 1.6, { tint: STEEL, leg: 0.2, bay: 2.6 }); const q = at(0.7); lattice(k, q[0], EAVE - 0.4, 9.4, q[1] - EAVE, 1.6, 1.4, { tint: STEEL, leg: 0.14 });
  k.box("concrete", x, -0.05, z + h + 21.9, 3.4, 0.5, 1.6, { tint: 0xb0a8a0, bevel: 0.04 });
  // over to the gasholder
  catwalk(k, [[x + 1.9, y, z - 2.1], [DRUM - 0.6, HOLDER + 0.06, 8], [DRUM - 0.4, HOLDER + 0.08, 7]], 1.5);
}

// ---------------------------------------------------------------- the edge of the works
type Plot = readonly [x0: number, x1: number, z0: number, z1: number];
/** Which sides of a box soup triangles run round, as `k.box` has them. */
const SIDES = [[5, 1, 3, 7], [0, 4, 6, 2], [6, 7, 3, 2], [0, 1, 5, 4], [4, 5, 7, 6], [1, 0, 2, 3]] as const;
/**
 * Bars in and round the windows of the house on `r` are drawn without the back that lies on the glass and the ends that butt into the next bar.
 * Houses out of reach, where no one gets within eight metres, are plainer still: bars and panes are only fronts, and no box has an edge rounded, a foot, or the side `away` that faces out of the map.
 */
function thinBars<T>(k: Kit, r: Plot, away: number, make: () => T): T {
  const { box } = k, far = away >= 0; k.box = (s, x, y, z, w, h, d, o) => {
    if (o?.yaw || o?.pitch || o?.roll) return box.call(k, s, x, y, z, w, h, d, far ? { ...o, bevel: 0 } : o);
    const x0 = Math.abs(x - r[0]), x1 = Math.abs(x - r[1]), z0 = Math.abs(z - r[2]), z1 = Math.abs(z - r[3]), out = Math.min(x0, x1, z0, z1), bar = o?.solid === false && Math.min(w, h, d) <= (far ? 0.11 : 0.09) && (s === "enamel" || s === "paint" || (far && (s === "pane" || s === "concrete")));
    if (!far && (!bar || out > 0.2)) return box.call(k, s, x, y, z, w, h, d, o);
    const c = linear(o?.tint ?? 0xffffff), Y = y + h / 2, a = w / 2, e = h / 2, f = d / 2; let show: number;
    if (bar) { const i = out === x0 ? 1 : out === x1 ? 0 : out === z0 ? 5 : 4, wide = i < 2 ? d : w, stone = !far || s === "concrete"; show = 1 << i; if (stone) show |= wide > h ? 12 : i < 2 ? 48 : 3; else if (away === 4 && s !== "pane" && wide < h) show |= 2; /* the sun comes along this wall and catches one side of each bar */ }
    else {
      const p = (q: number): V3 => [x + (q & 1 ? a : -a), Y + (q & 2 ? e : -e), z + (q & 4 ? f : -f)]; for (const q of SIDES) { k.tri(s, p(q[0]), p(q[1]), p(q[2]), c, o?.solid ?? true); k.tri(s, p(q[0]), p(q[2]), p(q[3]), c, o?.solid ?? true); }
      if (s === "oldBrick" && o?.tint === 0x333333) return; show = y < 1 ? 55 : 63;
    }
    if (far) show &= ~(1 << away); const b = batch(k, s), tile = surfaceOf(s).tile; for (let i = 0; i < 6; i++) if (show & (1 << i)) side(b, tile, i >> 1, i & 1 ? -1 : 1, x, Y, z, a, e, f, c);
  }; try { return make(); } finally { k.box = box; }
}
const afar = (k: Kit, r: Plot, make: () => void) => void thinBars(k, r, r[0] >= SIDE ? 0 : r[1] <= -SIDE ? 1 : 4, make);
function edge(k: Kit) {
  const m = paint("oldBrick", 0xd8c0b4); for (const s of [-1, 1]) { k.slab(m.surf, s * SIDE, s * (SIDE + 0.5), -0.5, 4.2, 0, END + 0.5, { bevel: 0, tint: m.tint }); k.slab("limewash", s * SIDE - 0.08, s * SIDE + 0.58 * s, 4.2, 4.36, 0, END + 0.5, { tint: 0xb8aca0, bevel: 0 }); for (let z = 3; z < END; z += 6) k.box(m.surf, s * SIDE, 0, z, 0.36, 4.2, 0.8, { solid: false, bevel: 0.02, tint: 0xc8aea2 }); }
  k.slab(m.surf, -SIDE, SIDE, -0.5, 4.2, END, END + 0.5, { bevel: 0, tint: m.tint }); k.slab("limewash", -SIDE, SIDE, 4.2, 4.36, END - 0.08, END + 0.58, { tint: 0xb8aca0, bevel: 0 }); for (let x = -45; x < SIDE; x += 6) k.box(m.surf, x, 0, END, 0.8, 4.2, 0.36, { solid: false, bevel: 0.02, tint: 0xc8aea2 });
  const st: Style = { ...brick, wall: paint("oldBrick", 0xe0c8bc) }; for (const [z0, z1, f] of [[4, 24, 3], [27, 44, 2], [47, 74, 3]] as const) afar(k, [SIDE + 7, SIDE + 20, z0, z1], () => mass(k, { x0: SIDE + 7, x1: SIDE + 20, z0, z1, floors: f, style: st, faces: ["x-", "z-", "z+"] })); for (const [z0, z1, f] of [[10, 34, 2], [38, 70, 2]] as const) afar(k, [-SIDE - 22, -SIDE - 8, z0, z1], () => mass(k, { x0: -SIDE - 22, x1: -SIDE - 8, z0, z1, floors: f, style: { ...st, roof: { kind: "gable", m: paint("slate", 0xb0a8a4), pitch: 0.5, over: 0.3 } }, ridge: "z", faces: ["x+", "z-", "z+"] }));
    afar(k, [-30, 26, END + 8, END + 22], () => mass(k, { x0: -30, x1: 26, z0: END + 8, z1: END + 22, floors: 2, style: st, faces: ["z-", "x-", "x+"] }));
  // stacks: the skyline you find your way by
  for (const [x, z, h, r] of [[SIDE + 28, 14, 46, 2.6], [SIDE + 30, 40, 52, 2.8], [-SIDE - 34, 30, 40, 2.4], [-14, END + 34, 48, 2.6], [22, END + 40, 42, 2.4]] as const) { k.cyl("oldBrick", x, -1, z, r, r * 0.62, h, 16, { solid: false, tint: 0xc8a898 }); for (const q of [0.82, 0.93]) k.cyl("limewash", x, h * q, z, r * 0.74, r * 0.72, 1.1, 16, { solid: false, caps: false, tint: 0xd8ccc0 }); k.cyl("lampAmber", x, h - 1, z, 0.4, 0.4, 0.2, 8, { solid: false }); }
}
function middle(k: Kit) {
  furnace(k); catcher(k); stoves(k); gasholder(k); signalBox(k);
  // the pipes stop short of each other over the middle of the yard, where the bottle stands; the hall's own bay stays open
  k.slab("gravel", -950, -SIDE - 0.4, -0.7, -0.12, -950, 950, { bevel: 0, solid: false, tint: 0xa89888 }); k.slab("gravel", SIDE + 0.4, 950, -0.7, -0.12, -950, 950, { bevel: 0, solid: false, tint: 0xa89888 }); for (const s of [-1, 1]) k.slab("gravel", -SIDE - 0.4, SIDE + 0.4, -0.7, -0.12, s * (END + 0.4), s * 950, { bevel: 0, solid: false, tint: 0xa89888 });
  skyline(k, { clear: [-SIDE - 44, SIDE + 44, -END - 48, END + 48], deep: 70, count: 70, high: [5, 14], lit: 0.05, paints: [paint("oldBrick", 0xe8d4c8), paint("tanBrick"), paint("oldBrick", 0xc8b8b0)], roofs: paint("slate", 0xb0a8a4) }); ringOfHills(k, "hills", { r: 260, y: -2, tint: 0xc8b8a0 });
  // names on the hall, so nobody has to read them backwards
  const board = { board: paint("shipPaint", 0x3a3432), ink: 0xe8dccb }; for (const s of [-1, 1] as const) { const f: Face = { k, side: s > 0 ? "z+" : "z-", at: s * (GABLE + 0.14) }; signboard(f, s > 0 ? "STILL HOT" : "MIND THE IRON", 0, 7.9, 0.9, board); signboard({ k, side: s > 0 ? "z-" : "z+", at: s * 47.5 }, s > 0 ? "DAY SHIFT" : "NIGHT SHIFT", 0, 4.6, 0.6, board); }
  for (const s of [-1, 1]) { for (const [x, z] of [[-9.4, 5.6], [9.4, 5.6]] as const) k.slab("concrete", x - 1.6, x + 1.6, 0, 0.95, s * z - 0.22, s * z + 0.22, { tint: 0xb0a8a0, bevel: 0.03 }); lowWall(k, [27.2 - 1.4, s * 9.6], [27.2, s * 9.6], 0); }
  lowWall(k, [-15.6, 1.4], [-15.6, -1.4], 0); lowWall(k, [16.2, -1.4], [16.2, 1.4], 0); wagon(k, [RAILS[1], 0.02, 0], 0, { kind: "hopper", worn: 0.8, tint: 0x7a5a4c }); for (const s of [-1, 1]) crates(k, [46.6, 0, s * 3.4], s, 3);
  hemIn(k, [-SIDE, SIDE], [-END, END], 44, -3); k.clip(-SIDE, SIDE, 43, 44, -END, END);
}
/** The signalman could see the whole yard, and so can you. */
function signalBox(k: Kit) {
  const st: Style = { ...STYLES.shed, wall: paint("oldBrick", 0xe8d0c4), upper: paint("wood", 0xc8a080), inner: paint("wood", 0xd8c0a0), floor: paint("woodLight", 0xc8b090), storey: 3.2, thick: 0.2, roof: { kind: "gable", m: paint("slate", 0xb8b0ac), pitch: 0.55, over: 0.5 }, window: { kind: "sash", w: 1.8, h: 1.2, sill: 1.0, every: 2.4 }, door: { kind: "plank", w: 1.4, h: 2.2, tint: 0x4a5a50 } };
  const b = thinBars(k, [-47.4, -42, -5, 5], -1, () => building(k, { x0: -47.4, x1: -42, z0: -5, z1: 5, floors: 2, style: st, ridge: "z", doors: [["x+", -3.4, 0], ["x+", 3.4, 0], ["z-", -44.6, 1], ["z+", -44.6, 1]], windows: [["x+", 0, 1, { w: 2.4 }]], stairs: [{ side: "x-", from: 3.9, toward: "-" }], dress: ["empty", "office"], chimneys: [[-46.4, 0]] }));
  for (const s of [-1, 1]) { landing(k, -47.2, -42.2, 3.2, Math.min(s * 5, s * 6.9), Math.max(s * 5, s * 6.9), { kind: "wood", rails: [s > 0 ? "z1" : "z0"], legs: 0 }); }
  for (const s of [-1, 1]) { const g = s > 0 ? 0 : 1; plan.post([-46.4, 3.2, s * 5.9], [-43.4, 3.2, s * 6], { team: g as 0 | 1, marksman: true }); } void b;
}

// ---------------------------------------------------------------- bots
function fights(power: Built) {
  const far = { marksman: true }; plan.guard(power.windows[1]!); plan.guard(power.doors[0]!.slice(0, 1)); plan.line([-7, 47.5], [9, 47.5], power.y.at(-1)!, [0, -1], 3, far);
  // hall floor, crane, crane rail
  plan.row(0, {}, [8.8, 18.6, 8.8, 16.2], [-8.8, 14.2, -8.6, 11.6], [4.6, 29.6, 3.6, 27.6], [-2.8, 32.8, -0.8, 30.8], [-9.4, 27.4, -9.4, 24.6], [5.2, 38, 3.2, 38], [-9.6, 7, -11.4, 4.6]); plan.row(RUNWAY, {}, [5.4, 22, 1.6, 22], [-12, 17, -12, 13], [12, 30, 12, 24], [11.9, 6, 11.9, 2.6]);
  // yard, pipes, footbridge
  plan.row(0, {}, [-35.4, 7.4, -33.9, 6.4], [-25, 20.4, -25, 22.6], [-44.4, 15.2, -41.9, 13.4], [-29.4, 37.8, -27.6, 37], [-23.6, 9, -24, 7], [-41.6, 47.2, -41.6, 49], [-22, 46.8, -22, 43.4], [-29.5, 21, -29.5, 25]); plan.row(WALK, far, [-20, 14.6, -20, 12.4], [-20, 34.4, -20, 31.8], [-31, 24.3, -33, 23.6], [-20.4, 26, -20, 21]);
  // ore yard, bridge, tower, gasholder, crown
  plan.row(0, {}, [17, 21.8, 14.9, 19.8], [25.6, 15.2, 23.4, 13.4], [36.8, 14.8, 34.4, 13], [17.4, 37.2, 14.9, 35.4], [30.6, 47, 28.2, 43.4], [46, 13.4, 44.8, 11.6], [33, 26.4, 32.8, 24.4], [22.6, 27.6, 21, 26]); plan.row(BELT[1], {}, [29.4, 23.4, 29.2, 20.4], [30.4, 20.8, 32, 20]); plan.row(HOLDER + 0.3, {}, [DRUM, 3.4, DRUM - 2.4, 2.2]); plan.row(12.02, far, [33.4, 30.6, 30.2, 30.7], [24, 31.3, 21.2, 31.4]); plan.row(RING, {}, [STOVES + 3.4, 9.4, STOVES + 3.4, 5.4], [3.8, 5.4, 1.6, 6.6]); plan.row(CROWN, far, [2, 5, 3.4, 4]);
  // hall roof
  plan.post([7.2, 10.3, 31.2], [5.6, 10.7, 31.4], far); plan.post([-5, 10.85, 18], [-5, 10.85, 13], {});
}

const HOME: V3[] = [[2, 0, 67], [2, 0, 60]], swap = (l: V3[]): V3[] => [...l, ...l.map((p) => plan.twinOf(p)).reverse()];
const rustbelt: MapPlan = {
  ...lit("morning", -1.2, { exposure: 0.84, haze: 0.0012 }), id: "rustbelt", sound: { music: "freighter", bed: "annex" },
  bounds: { min: [-SIDE - 1, -2, -END - 1], max: [SIDE + 1, 31, END + 1] }, wide: { cell: 0.5, roof: 21, reach: 1.35 }, uniform: { enemy: 0x2f4a55, friend: 0xb8683c },
  lanes: plan.lanes(
    swap([...HOME, [2, 0, 56], [0, 0, 49], [0, 0, 41], [0, 0, 34], [-1.6, 0, 27], [2.6, 0, 20], [8.8, 0, 12], [9.6, 0, 3]]),
    swap([[-12, 0, 66], [-20.4, 0, 60], [-20.4, 0, 53], [-24, 0, 47], [-29.4, 0, 33], [-29.4, 0, 12], [-29.4, 0, 3]]),
    swap([[-24, 0, 67], [-32.5, 0, 63], [-32.5, 0, 56], [-35.4, 0, 47], [-35.4, 0, 30], [-41.6, 0, 16], [-40, 0, 3]]),
    swap([[12, 0, 66], [18.4, 0, 57], [18.4, 0, 49], [16, 0, 40], [16, 0, 24], [16, 0, 10], [16.4, 0, 3]]),
    swap([[24, 0, 67], [41, 0, 58], [41, 0, 49], [34, 0, 43], [32, 0, 29], [30, 0, 16], [25.4, 0, 9], [25.2, 0, 2]]),
    swap([[-12, 0, 66], [-20, 0, 60], [-20, 0, 52], [-20, WALK, 40], [-20, WALK, 26], [-20, WALK, 22], [-12, RUNWAY, 22], [-12, RUNWAY, 10], [-12, RUNWAY, 1]]),
    swap([[24, 0, 67], [41, 0, 58], [33, 0, 48], [30, 0.4, 45.4], [30, 9, 23], [32, 9, 20], [35.4, HOLDER + 0.1, 7.6], [33, HOLDER + 0.4, 3]]),
  ),
  spawns: plan.spawns([[-12, 0, 68], [-7, 0, 69.6], [-2, 0, 67], [3, 0, 69], [7, 0, 66.4], [12, 0, 68], [-14, 0, 71.6], [20, 0, 68]]), posts: plan.posts, menu: { pos: [-37, 13, 47], look: [-4, 9.5, 0] },
  ambience: [{ cue: "generator", at: [0, 3, 0], radius: 34, gain: 0.8 }, { cue: "creak", at: [CATCHER, WALK, 0], radius: 24, gain: 0.6 }, { cue: "wind", at: [0, CROWN + 4, 0], radius: 40, gain: 0.6 }, { cue: "engine", at: [-34, 1, 0], radius: 26, gain: 0.35 }],
  build: (k) => { forget(); plan.build(k, half, middle); forget(); },
};
export default rustbelt;
