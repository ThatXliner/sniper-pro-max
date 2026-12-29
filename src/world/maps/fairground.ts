import type { Kit, MapPlan } from "../kit";
import { building, mass, STYLES, type Built, type Style } from "../parts/buildings";
import { beam, paint, pole, type V2, type V3 } from "../parts/forms";
import { broadleaf, tufts } from "../parts/green";
import { luck, seen, taut } from "../parts/hand";
import { ground, hemIn, horizon, smooth } from "../parts/ground";
import { item, poster, signboard } from "../parts/inside";
import { MOODS } from "../parts/moods";
import { Plan } from "../parts/plan";
import { boxTruck, van } from "../parts/vehicles";
import { landing, takeoff } from "../parts/ways";
import { bale, barriers, bench, campfire, crates, fence, level, tent } from "../parts/yard";
import { CREAM, HELTER, MUSTARD, NAVY, RED, TEAL, dodgems, helter, tentTop } from "./fairground/rides";
import { balloons, booth, bunting, cableRun, festoon, hoopla, living, machine, payBox, roped, striker } from "./fairground/stands";
import { gallopers } from "./fairground/gallopers";
import { afar, away, cull, sides } from "./fairground/afar";
import { flames, prizes, tea } from "./fairground/indoors";
import { washing } from "./fairground/wagons";
import { globe, shade } from "./fairground/toys";
import { instead } from "./fairground/quick";

/*
 * A travelling fair on the village green, the last night before it moves on.
 * The horses are in the middle, the helter-skelter stands east of them and the dodgems west. All three look the same from either end, and everything else is laid out once for z > 0 and mirrored.
 * Ways across: the midway, 60 m of it between the tents and the stalls; the showmen's lane behind the stalls; the arcade and through the dodgems; and the tops, from the arcade to the dodgems to the horses to the tent, with the pay box as a step to the slide.
 */
const plan = new Plan("mirror"), W = 21, END = 34, ROOF = 4.2, ARCADE = 3.8, SLIDE = 13.4;
const land = ground({ x: [-W - 1, W + 1], z: [-END - 2, END + 2], height: () => 0, s: "grass", tint: 0xffffff, steep: null, beyond: 220, patches: [
  // where everybody has walked
  { s: "gravel", tint: 0xf4d8a8, where: (x, z) => { const a = Math.abs(z); return 0.95 * Math.max(smooth(4.4, 1.6, Math.abs(x - 7.2)) * smooth(33, 27, a), smooth(8.2, 5.2, Math.hypot(x, z)), smooth(3, 1, Math.abs(a - 9.2)) * smooth(-22, -18, x) * smooth(13, 9, x), smooth(3.4, 1.4, Math.abs(x + 6.6)) * smooth(30, 24, a), smooth(3, 1, Math.abs(a - 26)) * smooth(20, 15, Math.abs(x))); } },
  { s: "gravel", tint: 0xd8c098, where: (x, z) => 0.7 * smooth(3, 0.8, Math.abs(x - 15.6)) * smooth(30, 24, Math.abs(z)) },
] });

const shed: Style = { ...STYLES.shed, wall: paint("siding", 0xf0dcc0), base: { ...paint("paint", CREAM), high: 0.45 }, trim: paint("paint", CREAM), inner: paint("siding", 0xe8d0b8), floor: paint("woodLight", 0xb89878), ceiling: 0xc8b8a0, storey: ARCADE, thick: 0.24, window: { kind: "casement", w: 1.5, h: 1.3, sill: 0.95, every: 99 }, door: { kind: "plank", w: 1.4, h: 2.4, tint: 0xc23a30 }, crown: "coping", roof: { kind: "flat", m: paint("tarRoof") } };

/** For shared pieces with two sides in one plane, which shimmer: `by` says how far to move what's drawn of a box. What's solid stays put. */
function eased(k: Kit, make: () => void, by: (s: string, y: number, w: number) => { min: V3; max: V3 } | null) { const { box } = k; k.box = (s, x, y, z, w, h, d, o) => { const draw = by(s, y, w); box.call(k, s, x, y, z, w, h, d, draw ? { ...o, draw } : o); }; try { make(); } finally { k.box = box; } }

function half(k: Kit) {
  const hall = arcade(k); marquee(k); midway(k); lane(k); yard(k); fights(hall);
}

function arcade(k: Kit): Built {
  const wall = plan.by(paint("siding", 0xc84a38), paint("siding", 0x3a7f88)); let b!: Built;
  // against the fence, and the ends of the treads against the wall: nobody gets behind either
  cull(k, () => eased(k, () => { b = building(k, { x0: -20.5, x1: -9, z0: 10.6, z1: 21, floors: 1, style: { ...shed, wall }, blank: ["x-", "x+", "z-", "z+"], dress: [null], doors: [["z-", -14.2, 0, { w: 2.6, h: 2.6, bare: true }], ["x+", 13.6, 0, { w: 2.4, h: 2.6, bare: true }], ["z+", -12, 0, { w: 1.6 }]], windows: [["x+", 18.4, 0, { w: 1.9 }]], stairs: [{ side: "x-", from: 19.9, toward: "-" }], gaps: [["z-", -14.2, 3.2], ["x+", 19, 2]] }); }, (s, y) => (s === "enamel" && y > ARCADE - 0.1 ? { min: [-0.004, -0.004, -0.004], max: [0.004, 0.004, 0.004] } : null)), (nx, _y, _z, x) => nx < -0.5 && x < -19.4);
  takeoff(k, [-15.6, 10.72], [-12.8, 10.72], ARCADE);
  // machines back to back down the middle, more along the walls
  for (let i = 0; i < 4; i++) { machine(k, -13.6, 15 + i * 0.9, Math.PI / 2, i); machine(k, -13.68, 15 + i * 0.9, -Math.PI / 2, i + 2); } for (let i = 0; i < 3; i++) machine(k, -9.32, 15.4 + i * 0.85, -Math.PI / 2, i + 1); for (let i = 0; i < 3; i++) machine(k, -17.4 + i * 0.86, 20.68, Math.PI, i + 3, i === 1);
  k.slab("wood", -11.8, -11, 0, 0.9, 11.1, 12.9, { tint: 0xb08860, bevel: 0.02 }); k.slab("paint", -11.9, -10.9, 0.9, 0.97, 11, 13, { tint: CREAM, bevel: 0.02 }); k.prop("CoffeeCart_01", -18.6, 0, 11.6, 0); k.prop("metal_trash_can", -16.3, 0, 11.2, 0);
  for (const [x, z] of [[-16, 13], [-11.4, 14], [-11.4, 18.6], [-16, 18]] as const) { instead(k, () => { k.cyl("enamel", x, 3.2, z, 0.24, 0.08, 0.2, 12, { solid: false, tint: RED }); k.cyl("lampWarm", x, 3.16, z, 0.07, 0.07, 0.08, 8, { solid: false }); }, (g) => shade(g, x, ARCADE - 0.2, z, 0.2, 0.26, RED, luck([x, 3, z], 41))); k.lamp([x, 2.7, z], 0xffc890, 15, 8); }
  seen(k, (g) => { prizes(g, -9.3, 20.7); for (const [side, at, id, u, y] of [["z+", 10.9, "dancing", -17.4, 1.75], ["z+", 10.9, "pigeons", -19.4, 1.8], ["z-", 20.7, "nobody", -16.5, 2.55]] as const) poster({ k: g, side, at }, id, u, y, 1.7); });
  // on the roof: the showman's chair, and boards to lie behind
  k.prop("plastic_monobloc_chair_01", -11.4, ARCADE, 17.6, 1); k.prop("plastic_crate_02", -12.2, ARCADE, 18.2, 0.4); k.slab("siding", -16.4, -13, ARCADE, ARCADE + 0.95, 15.6, 15.75, { tint: 0xd8c8a8, bevel: 0.01 }); for (const x of [-16, -13.4]) k.box("wood", x, ARCADE, 16.1, 0.09, 0.9, 0.7, { solid: false, pitch: -0.5 }); bunting(k, [-9.1, ARCADE + 0.9, 11], [-9.1, ARCADE + 0.9, 20.8], 0.2);
  return b;
}

/** The tea tent, with a counter and tables under it. You can run over the top, and the roof dips where you land. */
function marquee(k: Kit) {
  roped(k, () => taut(k, () => tent(k, [0, 0, 19], 0, { kind: "marquee", tint2: plan.by(RED, TEAL) }), ([x, y, z]) => (Math.abs(y - 4.6 + Math.abs(x) / 2) < 0.01 ? Math.min(Math.abs(x), 4 - Math.abs(x), z - 13, 25 - z) : 0)), (b) => (b[0] > 5 && b[2] < -5 ? [b[0], b[1], -5.1] : b)); /* one rope goes round the coffee cart */ tentTop(k, 0, 19); takeoff(k, [-1.3, 13.1], [1.3, 13.1], 4.06);
  k.slab("wood", -2.2, 1.6, 0, 0.98, 23.2, 23.9, { tint: 0xb89068, bevel: 0.01 }); k.slab("woodLight", -2.3, 1.7, 0.98, 1.05, 23.1, 24, { tint: 0xf0dcb8, bevel: 0.02 }); instead(k, () => { for (const [x, z] of [[-1.6, 23.5], [-1.2, 23.6], [0.9, 23.5]] as const) k.cyl("zinc", x, 1.05, z, 0.11, 0.11, 0.34, 12, { solid: false, tint: 0xf0f0f0 }); for (let i = 0; i < 7; i++) k.cyl("whiteTile", -0.6 + (i % 4) * 0.17, 1.05, 23.4 + Math.floor(i / 4) * 0.2, 0.045, 0.055, 0.08, 8, { solid: false }); }, (g) => tea(g, 1.05, 23.55, 23.195));
  for (const [x, z, a] of [[-2.4, 16, 0.1], [2.2, 17.2, -0.1], [-2.1, 20.6, 0]] as const) k.prop("wooden_picnic_table", x, 0, z, a); item(k, "barrels", 2.9, 0, 24.2, Math.PI); k.prop("wicker_basket_01", 0.4, 1.05, 23.6, 0); bale(k, [2.6, 0, 20.9], 0.2, "square"); bale(k, [2.7, 0, 21.6], -0.1, "square"); bale(k, [2.65, 0.45, 21.2], 0.1, "square");
  festoon(k, [-3.8, 2.7, 13.4], [3.8, 2.7, 24.6], 16, 0.25, 9); festoon(k, [3.8, 2.7, 13.4], [-3.8, 2.7, 24.6], 16, 0.25, 9);
  hoopla(k, 0, 8.4, plan.by([RED, CREAM], [TEAL, CREAM]));
}

function midway(k: Kit) {
  const a = plan.by<[number, number]>([RED, CREAM], [TEAL, CREAM]), b: [number, number] = [NAVY, CREAM], c: [number, number] = [MUSTARD, CREAM];
  booth(k, 10.8, 10.9, -Math.PI / 2, 4.2, "ducks", a); booth(k, 10.8, 16.4, -Math.PI / 2, 4.4, "coconuts", b); booth(k, 10.8, 22, -Math.PI / 2, 4.4, plan.by("sweets", "cans"), c);
  for (const [z0, z1] of [[13, 14.2], [18.6, 19.8]] as const) { takeoff(k, [11.2, z0], [13, z0], 2.95); takeoff(k, [11.2, z1], [13, z1], 2.95); }
  striker(k, 9.2, 6.6, -0.75 - Math.PI / 2); k.prop("CoffeeCart_01", 5.1, 0, 12.6, Math.PI / 2 + 0.2); balloons(k, [5.2, 1, 13.3]); bench(k, [4.75, 0, 16.6], Math.PI / 2); k.prop("metal_trash_can", 4.8, 0, 18, 0.4); bench(k, [4.75, 0, 21.4], Math.PI / 2);
  for (const [x, z, y] of [[8.4, 14.5, 0.2], [8.55, 15.1, 0.05]] as const) { bale(k, [x, 0, z], y, "square"); bale(k, [x, 0.45, z], y + 0.1, "square"); } barriers(k, level(), [[5.8, 23.6], [7.9, 24.4]], "striped"); k.prop("wooden_crate_02", 9.8, 0, 25.2, 0.3); k.prop("wooden_crate_01", 9.7, 0.45, 25.2, 0.1); k.prop("painted_wooden_bench", 9.9, 0, 19.2, -Math.PI / 2);
  for (const z of [9.4, 17.2, 24.8]) { festoon(k, [4, 4.4, z], [10.9, 4.2, z + 0.8], 14, 0.5, 11); pole(k, paint("paint", CREAM), [10.75, 2.9, z + 0.8], [10.75, 4.3, z + 0.8], 0.04, false, 8); pole(k, paint("paint", CREAM), [4, 0, z], [4, 4.5, z], 0.05, false, 8); } bunting(k, [4, 4.3, 13], [10.8, 3.4, 20.4], 0.6); bunting(k, [4, 4.3, 21], [10.8, 3.4, 13.4], 0.6);
  // between the tent and the arcade
  // a gull sits on this one with its head in the arcade's wall, so it has flown off
  cull(k, () => bench(k, [-8.7, 0, 15.8], Math.PI / 2), (_nx, _ny, _nz, _x, y) => y > 0.882); k.prop("wine_barrel_01", -5.3, 0, 13.6, 0); k.prop("wine_barrel_01", -5.1, 0, 14.4, 1); balloons(k, [-5.3, 0.9, 13.6], 7, 1.6); k.prop("metal_trash_can", -8.6, 0, 20.4, 0.4); festoon(k, [-9, 3.6, 12.2], [-4, 2.7, 15], 10, 0.35, 9); festoon(k, [-9, 3.6, 20], [-4, 2.7, 17], 10, 0.35, 9);
  k.prop("wooden_crate_02", -6, 0, 10.6, 0.5); k.prop("wooden_crate_02", -5.7, 0, 11.3, 0.1); k.prop("wooden_crate_02", -5.9, 0.45, 10.9, 0.9); bunting(k, [-7.3, 5, 7.6], [-1.8, 2.8, 8.4], 0.6);
}

/** Behind the stalls: where the showmen live, and what the electric comes out of. */
function lane(k: Kit) {
  living(k, 19, 9.6, 0, plan.by(0x9c2f2c, 0x24605c), MUSTARD); parked(k, 18.8, 19.6, 0, () => boxTruck(k, [18.8, 0, 19.6], Math.PI, { tint: plan.by(RED, NAVY), box: plan.by(0xf0dcb0, 0xd0e0dc), open: true }));
  cull(k, () => campfire(k, [16.6, 0, 14.6]), (_x, ny, _z, _u, y) => ny < -0.25 && y < 0.2); seen(k, (g) => flames(g, [16.6, 0, 14.6])); k.prop("plastic_monobloc_chair_01", 17.6, 0, 15.3, -2.2); k.prop("plastic_monobloc_chair_01", 15.6, 0, 15.3, 2.4); k.prop("wooden_crate_02", 16.9, 0, 13.4, 1.2);
  k.prop("portable_generator", 14.4, 0, 13.6, 0.1); cableRun(k, [[14.4, 13.9], [14.1, 15.6], [14.5, 18], [14, 20.4], [14.3, 23]]); k.prop("small_lpg_tank", 13.95, 0, 12.6, 0); cull(k, () => crates(k, [14.6, 0, 24.6], 0.2, 4), (_x, ny, _z, _u, y) => ny < -0.9 && y < 1.2); landing(k, 13.7, 15.2, 1.5, 19.3, 21, { kind: "wood", legs: 0 });
  roped(k, () => void k.cable([17.4, 2.3, 12.8], [20.6, 2.1, 14.4], 0.1)); k.box("wood", 20.6, 0, 14.4, 0.09, 2.2, 0.09, { solid: false }); instead(k, () => { k.drape([17.8, 2.22, 13], [18.7, 2.15, 13.45], [18.7, 1.3, 13.45], [17.8, 1.35, 13], 0.06, [CREAM]); k.drape([19, 2.12, 13.6], [20, 2.1, 14.1], [20, 1.1, 14.1], [19, 1.15, 13.6], 0.06, [plan.by(RED, TEAL), CREAM], 5); }, (g) => washing(g, [17.4, 2.3, 12.8], [20.6, 2.1, 14.4], 0.1, plan.side > 0 ? RED : TEAL, CREAM));
  k.lamp([16.4, 2.6, 11], 0xffc070, 9, 8); k.lamp([16.4, 2.4, 23], 0xffc070, 9, 8);
}

/** Something on wheels, without the backs of the wheels or anything underneath. `turn` is how far it stands off straight, `across` if it's nose to the side. */
function parked(k: Kit, x: number, z: number, turn: number, make: () => void, across = false) { const c = Math.cos(turn), s = Math.sin(turn); cull(k, make, (nx, ny, nz, px, py, pz) => { const u = px - x, w = pz - z, side = across ? w * c + u * s : u * c - w * s, n = across ? nz * c + nx * s : nx * c - nz * s; return (ny < -0.6 && py < 0.9) || (py < 0.85 && Math.abs(side) > 0.35 && n * Math.sign(side) < -0.4); }); }

/** Where each lot gets up in the morning. */
function yard(k: Kit) {
  living(k, -0.4, 28.6, Math.PI / 2, plan.by(0x2c5a52, 0x8c3a34), CREAM); living(k, -11.6, 28.4, -Math.PI / 2, plan.by(0xb87a2a, 0x3a5a8a), plan.by(0x7a2a28, 0xe0b04a)); parked(k, 10.6, 28.2, 0.06, () => van(k, [10.6, 0, 28.2], Math.PI / 2 + 0.06, { tint: 0xe8dcc0, camper: true }), true); parked(k, 16.4, 28.6, 0.1, () => van(k, [16.4, 0, 28.6], -Math.PI / 2 + 0.1, { tint: 0x7a9a94 }), true);
  const f = level(), tint = plan.by(0xd8b890, 0xb8c4c0); // the boards touch, so their edges, their feet and their backs aren't drawn
  const boards = (...line: V2[]) => { const along = line[0]![0] === line[1]![0], at = line[0]![along ? 0 : 1], out = Math.sign(at); sides(k, () => fence(k, f, line, { kind: "board", h: 2.2, tint }), (nx, ny, nz, x, y, z) => { const n = along ? nx : nz, q = along ? x : z; return ny < -0.9 || n * out > 0.9 || (Math.abs(q - at) > 0.02 && y < 2.1 && Math.abs(along ? nz : nx) > 0.9); }); };
  boards([-W, END], [-1.8, END]); boards([1.8, END], [W, END]); boards([W, END], [W, 0]); boards([-W, 21], [-W, END]); boards([-W, 8], [-W, 10.7]); fence(k, f, [[-1.8, END], [1.8, END]], { kind: "iron", h: 2 });
  for (const e of [-1, 1]) { k.box("siding", e * 1.9, 0, END - 0.1, 0.5, 4, 0.5, { tint: CREAM, draw: { min: [e > 0 ? -0.004 : 0, 0, 0], max: [e > 0 ? 0 : 0.004, -0.29, 0] } }); // up to the sign, not through it
    instead(k, () => { for (let y = 0.4; y < 4; y += 0.45) k.box("lampWarm", e * 1.9, y, END - 0.38, 0.09, 0.09, 0.06, { solid: false, bevel: 0 }); }, (g) => { for (let y = 0.4; y < 4; y += 0.45) globe(g, [e * 1.9, y + 0.045, END - 0.39], 0.05, [0, 0, -1]); }); } k.box("paint", 0, 3.7, END - 0.1, 5, 0.9, 0.3, { tint: plan.by(RED, TEAL) }); k.lamp([0, 2.6, END - 2], 0xffc070, 12, 9);
  item(k, "hay", -17.4, 0, 33.7, Math.PI); item(k, "crates", 7.6, 0, 33.7, Math.PI); item(k, "sacks", -6.6, 0, 33.7, Math.PI); k.prop("wooden_picnic_table", 13.6, 0, 32, Math.PI / 2); k.prop("old_tyre", 18.4, 0, 31.6, 0.2); k.prop("metal_jerrycan", 17.9, 0, 32.1, 0.6); eased(k, () => roped(k, () => tent(k, [-18.4, 0, 25.2], Math.PI / 2 + 0.2, { kind: "ridge" })), (s, _y, w) => (s === "wood" && w > 0.055 ? { min: [0, 0, 0.012], max: [0, 0, -0.012] } : null)); k.prop("wooden_crate_02", -16, 0, 24, 0.3); bale(k, [-7, 0, 24.4], 0.2, "square"); bale(k, [-7, 0.45, 24.45], 0.1, "square"); bale(k, [-6, 0, 24.3], 0, "square"); cull(k, () => crates(k, [4.6, 0, 27.4], 0.4, 3), (_x, ny, _z, _u, y) => ny < -0.9 && y < 1.2); festoon(k, [-8.4, 3.2, 28.4], [-3.4, 3.2, 28.6], 10, 0.4, 9); festoon(k, [2.8, 3.2, 28.6], [8, 2.5, 28.2], 10, 0.4, 9);
  bunting(k, [-1.9, 3.9, 33.6], [-12, 3, 29.6], 0.7, undefined, [-2, 3.4, 33.62]); bunting(k, [1.9, 3.9, 33.6], [10, 2.4, 29.2], 0.7, undefined, [2, 3.4, 33.62]);
}

function middle(k: Kit) {
  land.build(k); gallopers(k, [RED, CREAM]); helter(k, SLIDE, 0); dodgems(k, -W, -7.4, 8, ROOF); payBox(k, 7.1, 0); takeoff(k, [7.95, -0.8], [7.95, 0.8], 2.72); 
  // the plank somebody nailed to the top of the helter-skelter, for a dare
  k.slab("woodLight", 8.6, SLIDE - 3.5, HELTER.deck - 0.12, HELTER.deck + 0.015, -1.6, -0.62, { tint: 0xe8c890, bevel: 0.015 }); for (const z of [-1.4, -0.82]) beam(k, paint("paint", NAVY), [8.9, HELTER.deck - 0.14, z], [SLIDE - 3.7, HELTER.deck - 0.9, z], 0.07); takeoff(k, [8.7, -1.55], [8.7, -0.67], HELTER.deck + 0.015);
  for (const e of [-1, 1]) { festoon(k, [SLIDE - 3.4, 11.2, e * 0.6], [0, 5.5, 0], 18, 0.9, 6); festoon(k, [-7.3, 5.2, e * 7.6], [0, 5.5, 0], 14, 0.5, 6); }
  for (const team of [0, 1] as const) plan.post([SLIDE + 1.4, HELTER.deck, -2.8], [SLIDE + (team ? -1.4 : 0.2), HELTER.deck, -3], { team, marksman: true });
  // both ends are written here, because each has its own words
  eased(k, () => {
  const lit = { lit: true } as const; for (const [e, one, two, three, out] of [[1, "HOOK A DUCK", "COCONUT SHY", "CANDY FLOSS", "FAIR ENOUGH"], [-1, "EVERYONE LOSES", "ALL ARE FIXED", "TIN CAN ALLEY", "NO REFUNDS"]] as const) {
    const f = { k, side: "x-", at: 10.62 } as const; signboard(f, one, e * 10.9, 2.98, 0.3, { board: paint("paint", NAVY) }); signboard(f, two, e * 16.4, 2.98, 0.32, { board: paint("paint", RED) }); signboard(f, three, e * 22, 2.98, 0.32, { board: paint("paint", e > 0 ? 0xb85a80 : TEAL) });
    signboard({ k, side: "x+", at: -9 }, e > 0 ? "PENNY ARCADE" : "FUN HOUSE", e * 15.8, 2.86, 0.46, { board: paint("paint", NAVY), ...lit }); signboard({ k, side: e > 0 ? "z-" : "z+", at: e * 10.6 }, e > 0 ? "THIS WAY TO WIN" : "MIND YOUR HEAD", -14.2, 2.8, 0.3, { board: paint("paint", MUSTARD), ink: 0x3a2418 });
    signboard({ k, side: e > 0 ? "z-" : "z+", at: e * (END - 0.25) }, out, 0, 3.78, 0.42, { board: paint("paint", e > 0 ? RED : TEAL) }); poster({ k, side: e > 0 ? "z+" : "z-", at: e * 21 }, "dancing", -15, 1.6, 2); poster({ k, side: "x+", at: -9 }, "slipper", e * 20.4, 1.6, 1.6);
  }
  signboard({ k, side: "x+", at: -7.28 }, "DODGEMS", 4.6, ROOF + 0.16, 0.5, { board: paint("paint", NAVY) }); signboard({ k, side: "x+", at: -7.28 }, "DODGEMS", -4.6, ROOF + 0.16, 0.5, { board: paint("paint", NAVY) });
  }, (s) => (s === "wood" ? { min: [0, -0.004, 0], max: [0, 0.004, 0] } : null));
  // the village the fair has come to
  // nobody can get round behind these houses, so their backs aren't drawn, and from here nobody can see a rounded edge
  afar(k, () => sides(k, () => { for (const s of [-1, 1]) { for (const [z0, z1, style] of [[-30, -20, "cottage"], [-15, -4, "timbered"], [2, 12, "cottage"], [18, 29, "timbered"]] as const) mass(k, { x0: s > 0 ? 40 : -50, x1: s > 0 ? 50 : -40, z0: z0 + s * 3, z1: z1 + s * 3, style, floors: 2, faces: [s > 0 ? "x-" : "x+", "z-", "z+"], ridge: "z", lit: 0.5 }); for (const x of [-26, 14]) mass(k, { x0: x, x1: x + 13, z0: s > 0 ? 58 : -67, z1: s > 0 ? 67 : -58, style: "cottage", floors: 2, faces: [s > 0 ? "z-" : "z+", "x-", "x+"], ridge: "x", lit: 0.5 }); } }, away), 0.12);
  church(k, -16, 74); const trees: [number, number][] = [[27, -34], [28, -10], [30, 14], [26, 32], [-28, -36], [-29, -18], [-27, 14], [-30, 33], [-8, 44], [9, 47], [24, 45], [-24, 48], [6, -46], [-12, -45], [22, -48], [34, 34], [-36, 2], [36, -22]]; afar(k, () => { for (const [x, z] of trees) broadleaf(k, [x, 0, z], { h: k.rand(9, 14) }); }, 0);
  afar(k, () => sides(k, () => { for (const [x, z, a] of [[25, 6, 0.1], [25.4, -16, 3.1], [-25.2, 27, 0.05], [-25, -28, 3.2]] as const) boxTruck(k, [x, 0, z], a, { tint: k.pick([RED, NAVY, MUSTARD]), box: 0xe8dcc0 }); }, () => false), 0.07); tufts(k, land, [-40, 40], [-55, 55], 900, { size: 0.8, ok: (x, z) => Math.abs(x) > W + 0.4 || Math.abs(z) > END + 0.4 }); tufts(k, land, [-20, 20], [-33, 33], 260, { size: 0.55, ok: (x, z) => Math.abs(z) > 22 && Math.abs(x) > 3 });
  afar(k, () => horizon(k, "hills", { r: 170, tint: 0xa8b8a0 }), 0); hemIn(k, [-W - 0.15, W + 0.15], [-END - 0.15, END + 0.15], 28, -2);
}
/** The church over the roofs to the south, so there's always a south. */
function church(k: Kit, x: number, z: number) { k.box("castle", x, 0, z, 7, 17, 7, { bevel: 0.05, solid: false }); k.cyl("slate", x, 17, z, 5, 0.05, 13, 4, { solid: false, yaw: Math.PI / 4 }); k.box("castle", x + 14, 0, z, 21, 8, 9, { bevel: 0, solid: false }); for (const y of [4, 11]) k.box("winWarm", x, y, z - 3.52, 1.2, 2.6, 0.04, { solid: false, bevel: 0 }); for (let i = 0; i < 4; i++) k.box("winWarm", x + 7 + i * 4.4, 2.6, z - 4.52, 1.3, 3.2, 0.04, { solid: false, bevel: 0 }); }

function fights(hall: Built) {
  const far = { marksman: true }; plan.guard(hall.windows[0]!); plan.guard(hall.doors[0]!.slice(0, 2));
  plan.post([-10.4, ARCADE, 20.2], [-9.8, ARCADE, 19], far); plan.post([-17.6, ARCADE, 13], [-15.4, ARCADE, 11.6]); plan.post([-14.6, ARCADE, 16.7], [-12.6, ARCADE, 16.4], far);
  for (const z of [10.9, 16.4, 22]) plan.post([12.6, 0.06, z - 1.2], [11.95, 0.06, z + 0.5]); // over the counters
  plan.row(0, {}, [-9.6, 5.2, -8.4, 3], [-8.9, 6.6, -6.8, 6.6], [-17.8, 6.6, -17.4, 5.6], [-3, 11, -2.6, 9.6], [2.9, 9.4, 3.2, 7.2], [5, 14, 6, 13.2], [8.7, 16.2, 7.5, 14.8], [4.9, 19, 5.9, 18], [6.4, 25, 5.2, 23.4], [9.9, 26.2, 8.8, 25], [-2.8, 18.3, -1.6, 15.4], [1.6, 21.2, 0.8, 18.8], [-6, 12.3, -6.9, 11.2], [-7.4, 25.2, -8.2, 23.8], [17, 8.6, 17.2, 5.6], [15.2, 12.8, 16.2, 11.4], [15.7, 19.2, 15.8, 16], [15.6, 25.8, 16.3, 24]);
}

/** Up the middle, then the same the other way out. */
const over = (l: V3[]): V3[] => [...l, ...l.map((p) => plan.twinOf(p)).reverse()];
const fairground: MapPlan = {
  id: "fairground", sound: { music: "rooftops", bed: "rooftops" }, bounds: { min: [-W - 0.6, -1.4, -END - 0.6], max: [W + 0.6, 15.5, END + 0.6] },
  ...MOODS.dusk, look: { ...MOODS.dusk.look, exposure: 1.42 }, wide: { cell: 0.5, roof: 9.5, reach: 1 }, uniform: { enemy: 0xd8663a, friend: 0x3f9fb4 },
  lanes: plan.lanes(
    over([[5, 0, 31.6], [6.4, 0, 26.4], [7, 0, 20], [6.6, 0, 12], [6, 0, 3]]),
    over([[14, 0, 31.4], [13.4, 0, 26.6], [16, 0, 22], [15.6, 0, 12], [18.6, 0, 5], [19.6, 0, 1.2]]),
    over([[-15, 0, 31.6], [-15.6, 0, 26], [-12, 0, 22.6], [-12, 0, 19.6], [-11.2, 0, 14.2], [-14.2, 0, 12.4], [-14.2, 0, 9.2], [-14.2, 0.05, 6.4], [-12.4, 0.05, 1]]),
    over([[-6, 0, 31.8], [-6, 0, 26.4], [-6.6, 0, 17], [-7, 0, 9.4], [-6, 0, 3]]),
    over([[1.6, 0, 31.8], [4.4, 0, 30], [3.4, 0, 26], [0, 0, 21.8], [0, 0, 16], [-2.9, 0, 11.6], [-3.6, 0, 6.6], [-5.8, 0, 2]]),
  ),
  spawns: plan.spawns([[-14, 0, 31], [-10.4, 0, 31.4], [-2, 0, 31.6], [1.2, 0, 31.8], [10, 0, 31], [16.2, 0, 31.4], [-12.4, 0, 32.6], [-0.4, 0, 30.8]]),
  posts: plan.posts, menu: { pos: [6.6, 3.7, 21.5], look: [5.6, 4.6, -4] },
  ambience: [{ cue: "generator", at: [14.4, 1, 13.6], radius: 13, gain: 0.5 }, { cue: "generator", at: [14.4, 1, -13.6], radius: 13, gain: 0.5 }, { cue: "creak", at: [SLIDE, 6, 0], radius: 14, gain: 0.5 }, { cue: "wind", at: [0, 9, 0], radius: 45, gain: 0.3 }],
  build: (k) => plan.build(k, half, middle),
};
export default fairground;
