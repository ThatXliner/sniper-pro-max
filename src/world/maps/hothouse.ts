import type { Kit, MapPlan } from "../kit";
import { building, STYLES } from "../parts/buildings";
import { beam, on, paint, pole, solid, type Paint, type Rect, type V2, type V3 } from "../parts/forms";
import { bigLeaf, birch, bush, clump, cypress, deadTree, fern, hedge, ivy, lilyPads, palm, pine } from "../parts/green";
import { boulder, ground, horizon } from "../parts/ground";
import { item, pendant, signboard } from "../parts/inside";
import { lowWall } from "../parts/masonry";
import { instead, luck, lump, seen } from "../parts/hand";
import { hung } from "../parts/hung";
import { noise } from "../parts/mesh";
import { MOODS } from "../parts/moods";
import { Plan } from "../parts/plan";
import { landing, rail, stairs, takeoff } from "../parts/ways";
import { bench, lampPost } from "../parts/yard";
import { glaze, mossed, spiral, WHITE, type Pane } from "./hothouse/glass";
import { breakTime, cactus as spiny, drain, fallen, hollow, potting, spout, tools, trailing, weathered } from "./hothouse/growing";
import { flags, frame, gate, heap, logs, lying, plinth, rained, snowman, spill, trained, urn as turned } from "./hothouse/winter";

/*
 * A palm house in a frozen garden. The hall is 20 by 18 m and 12 m high, a wing on each side of it, a walled garden at each end.
 * The whole of it is one half, turned half way round for the other: the south front, the west wing, the south garden. The west wing is planted wet and the east one dry.
 * Ways over: through the grotto under the rock, either wing, round the ends in the snow, and the run along the wing's ridge, through the hall at gallery height by way of the rock, and out along the other wing.
 */
const plan = new Plan("turn"), HX = 10, HZ = 9, G = 4.2, EAVE = 7, TOP = 13.5, WX = 20, WZ = 5, LOW = 2.8, SILL = 0.9, SIDE = 24.5, END = 32.5, FRONT = 20.4, UP = 1.5, ROCK = 3.7, SHED = [12.4, 21.4, 25.2, 30.4] as const;
const STAGE = paint("castle", 0xe8ecf4), BRICK = paint("oldBrick", 0xf0dccc), SNOW = 0xffffff, STONE = 0xe6ecf4;

const land = ground({
  x: [-SIDE, SIDE], z: [-END, END], s: "grass", tint: 0xe4ecd8, steep: null, beyond: 120,
  height: (x, z) => { const out = Math.max(Math.abs(x) - SIDE - 3, Math.abs(z) - END - 3, 0), u = -x * Math.sign(z), v = Math.abs(z); return (v > 21 ? UP : 0) - /* or the snow comes up through the floor of the shed */ (u > SHED[0] && u < SHED[1] && v > SHED[2] && v < SHED[3] ? 0.1 : 0) + Math.min(5, out * 0.12) * noise(x / 26, z / 26); },
  // the snow keeps off the glass, where it's warm
  patches: [{ s: "snow", where: (x, z) => { const near = Math.min(Math.hypot(Math.max(Math.abs(x) - HX, 0), Math.max(Math.abs(z) - HZ, 0)), Math.hypot(Math.max(Math.abs(x) - WX, 0), Math.max(Math.abs(z) - WZ, 0))); return near < 0.5 ? 0 : Math.min(1, near / 5 + noise(x / 4, z / 4) * 0.75 - 0.1); } }],
  ways: [-1, 1].flatMap((s) => [{ pts: [[0, s * 9.2], [0, s * 13], [0, s * 18.6]] as V2[], w: 3, s: "gravel" as const, tint: 0xb8ccec, shoulder: 0.1 }, { pts: [[-22.4, s * 12.6], [-12, s * 13.4], [0, s * 13.6], [12, s * 13.4], [22.4, s * 12.6]] as V2[], w: 2, s: "gravel" as const, tint: 0xb8ccec, shoulder: 0.1 }]),
});

function half(k: Kit) { hall(k); dome(k); wing(k); jungle(k); terrace(k); garden(k); fights(); }

// ---------------------------------------------------------------- the hall
const LEVELS = [SILL, 1.95, 3, G, 5.6, EAVE];
function hall(k: Kit) {
  k.slab("whiteTile", -HX, HX, -0.4, 0.03, 0, HZ, { bevel: 0, tint: 0xd8dcd4 });
  // stone foot, then glass: whitened low down, clear where somebody might look out
  const foot = (axis: "x" | "z", at: number, a: number, b: number, door: number) => { k.wall(STAGE.surf, axis, at, a, b, -0.3, SILL, 0.36, [{ at: door, w: 2, h: 1.2 }], { tint: STAGE.tint }); for (const [p, q] of [[a, door - 1], [door + 1, b]] as const) if (axis === "x") k.slab("limewash", p, q, SILL - 0.08, SILL + 0.02, at - 0.24, at + 0.24, { tint: STONE, bevel: 0.02 }); else k.slab("limewash", at - 0.24, at + 0.24, SILL - 0.08, SILL + 0.02, p, q, { tint: STONE, bevel: 0.02 }); };
  foot("x", HZ, -HX, HX, 0); foot("z", -HX, -HZ, HZ, 0);
  const south = (i: number, j: number): Pane => (j < 2 ? (i === 9 || i === 10 ? "gone" : i === 4 || i === 15 ? "clear" : "frost") : j === 2 ? "clear" : [3, 4, 9, 10, 15, 16].includes(i) ? "clear" : j === 4 ? "clear" : "frost");
  glaze(k, { n: [20, 5], at: (i, j) => [-HX + i, LEVELS[j]!, HZ], pane: south }); mossed(k, "z", HZ, -HX, HX, SILL, 3, [[-6, -5], [-1, 1], [5, 6]]);
  // where the wing joins on there's a wall of glass with a way through on both floors
  const west = (i: number, j: number): Pane => { const mid = i === 8 || i === 9; if (mid && j !== 2) return "gone"; if (i >= 4 && i < 14) return j < 2 ? "frost" : j === 2 ? "clear" : i === 6 || i === 11 ? "clear" : "frost"; return j < 2 ? "frost" : "clear"; };
  glaze(k, { n: [18, 5], at: (i, j) => [-HX, LEVELS[j]!, -HZ + i], pane: west, joinEnds: true }); mossed(k, "x", -HX, -HZ, HZ, SILL, 3, [[-1, 1]]);
  // iron: posts up the walls, a moulding at each floor, a gutter you can walk along
  for (const x of [-HX, -5, -1.06, 1.06, 5]) k.box(WHITE.surf, x, x === 1.06 || x === -1.06 ? 0 : SILL, HZ, 0.13, EAVE - (Math.abs(x) < 2 ? 0 : SILL), 0.2, { tint: WHITE.tint });
  for (const z of [-5, -1.06, 1.06, 5]) k.box(WHITE.surf, -HX, Math.abs(z) < 2 ? 0 : SILL, z, 0.2, EAVE - (Math.abs(z) < 2 ? 0 : SILL), 0.13, { tint: WHITE.tint });
  for (const y of [3, G]) { k.slab(WHITE.surf, -HX, HX, y - 0.09, y + 0.03, HZ - 0.09, HZ + 0.12, { tint: WHITE.tint, bevel: 0.02 }); k.slab(WHITE.surf, -HX - 0.12, -HX + 0.09, y - 0.09, y + 0.03, -HZ, HZ, { tint: WHITE.tint, bevel: 0.02 }); }
  k.slab("chequer", -HX - 1.1, HX, EAVE - 0.1, EAVE, HZ - 0.1, HZ + 1.1, { bevel: 0, tint: 0xe8f0ec }); k.slab("chequer", -HX - 1.1, -HX + 0.1, EAVE - 0.1, EAVE, -HZ - 0.1, HZ - 0.1, { bevel: 0, tint: 0xe8f0ec });
  k.slab(WHITE.surf, -HX - 1.12, HX, EAVE - 0.3, EAVE - 0.04, HZ + 1.04, HZ + 1.14, { bevel: 0.02, tint: WHITE.tint }); k.slab(WHITE.surf, -HX - 1.14, -HX - 1.04, EAVE - 0.3, EAVE - 0.04, -HZ - 1.1, HZ + 1.1, { bevel: 0.02, tint: WHITE.tint });
  for (let x = -HX; x <= HX - 0.5; x += 2) bracket(k, [x, EAVE - 0.12, HZ], [0, 1]); for (let z = -HZ + 1; z < HZ; z += 2) bracket(k, [-HX, EAVE - 0.12, z], [-1, 0]);
  // the porch: a gable of glass on two posts
  for (const s of [-1, 1]) { k.cyl(WHITE.surf, s * 1.7, 0, HZ + 1.7, 0.08, 0.07, 3.1, 10, { tint: WHITE.tint }); k.cyl("limewash", s * 1.7, 0, HZ + 1.7, 0.16, 0.13, 0.34, 10, { tint: STONE, solid: false }); }
  glaze(k, { n: [4, 1], at: (i, j) => [(-1 + 0.5 * i) * 1.9, 3.12 + (1 - Math.abs(i - 2) / 2) * 0.8, HZ + (j ? 1.9 : 0.1)], pane: () => "frost" }); for (const s of [-1, 1]) beam(k, WHITE, [s * 1.9, 3.1, HZ + 1.8], [0, 3.92, HZ + 1.8], 0.09, 0.14);
  gallery(k);
}
function bracket(k: Kit, [x, y, z]: V3, [ox, oz]: V2) { beam(k, WHITE, [x + ox * 0.06, y - 0.8, z + oz * 0.06], [x + ox * 0.95, y, z + oz * 0.95], 0.05, 0.07); }
/** The floor half way up, and what holds it. Its rail is open at the head of the stair and where the stub runs out toward the rock. */
function gallery(k: Kit) {
  const deck = (r: Rect) => { k.slab("chequer", r[0], r[1], G - 0.06, G, r[2], r[3], { bevel: 0, tint: 0xe8f0ec }); k.slab(WHITE.surf, r[0] + 0.04, r[1] - 0.04, G - 0.2, G - 0.06, r[2] + 0.04, r[3] - 0.04, { bevel: 0, tint: WHITE.tint }); }, bars = (a: V3, b: V3) => rail(k, a, b, "bars", WHITE.tint);
  deck([-HX + 0.1, -8.3, -HZ, HZ - 0.1]); deck([-8.3, 8.3, 7.3, HZ - 0.1]); deck([-8.3, -5.8, -1.1, 1.1]);
  bars([-8.34, G, -7.3], [-8.34, G, -1.1]); bars([-8.34, G, 1.1], [-8.34, G, 7.3]); bars([-5.5, G, 7.34], [8.3, G, 7.34]); bars([-8.34, G, 7.34], [-7.3, G, 7.34]); for (const z of [-1.06, 1.06]) bars([-8.3, G, z], [-5.8, G, z]);
  takeoff(k, [-5.9, -0.9], [-5.9, 0.9], G); spiral(k, -6.4, 0.03, 5.36, G - 0.03, Math.PI / 2);
  for (const [x, z] of [[-8.2, -7.2], [-8.2, -3.4], [-8.2, 3.2], [-6, -0.95], [-6, 0.95], [-3.4, 7.4], [0.0 + 2, 7.4], [5.6, 7.4]] as const) { k.cyl(WHITE.surf, x, 0, z, 0.075, 0.06, G - 0.2, 10, { tint: WHITE.tint }); k.cyl("limewash", x, 0, z, 0.16, 0.12, 0.3, 10, { tint: STONE, solid: false }); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) beam(k, WHITE, [x, G - 0.75, z], [x + a * 0.5, G - 0.18, z + b * 0.5], 0.035, 0.05); }
  for (const [x, z] of [[-5.4, 7.7], [6.6, 7.7], [-8.7, -4.6]] as const) hanging(k, x, G - 0.2, z - 0.6);
}
/** A basket of ferns on a chain. */
function hanging(k: Kit, x: number, top: number, z: number) { hung(k, [x, top + 0.1, z], () => { pole(k, paint("rubber"), [x, top - 0.7, z], [x, top + 0.1, z], 0.012); basket(k, x, top - 0.72, z, 0.55); }, { light: true, weight: 0.4 }); }
function basket(k: Kit, x: number, y: number, z: number, r: number) { k.cyl("bark", x, y - 0.22, z, r * 0.24, r * 0.46, 0.24, 10, { solid: false, tint: 0xb89a78 }); fern(k, [x, y - 0.02, z], r); fern(k, [x, y - 0.08, z], r * 0.8); }

// ---------------------------------------------------------------- the dome
const rise = (t: number) => EAVE + 6.5 * (1.95 * t - 0.95 * t * t), RX = (t: number) => HX - 6.5 * t, RZ = (t: number) => HZ - 6.5 * t;
function dome(k: Kit) {
  const M = 6, front = (i: number, j: number): V3 => [(-1 + (2 * i) / 10) * RX(j / M), rise(j / M), RZ(j / M)], side = (i: number, j: number): V3 => [-RX(j / M), rise(j / M), (-1 + (2 * i) / 9) * RZ(j / M)];
  // snow lies on the lower panes, and one has fallen in
  glaze(k, { n: [10, M], at: front, pane: (i, j) => ((i === 6 || i === 7) && (j === 3 || j === 4) ? "gone" : j === 0 && noise(i / 2.2, 1) > 0.3 ? "frost" : "clear"), bar: [0.05, 0.09] });
  glaze(k, { n: [9, M], at: side, pane: (i, j) => (j === 0 && noise(i / 2 + 9, 3) > 0.3 ? "frost" : "clear"), bar: [0.05, 0.09] });
  // the ribs that carry it. A hook holds on these
  const under = (p: V3): V3 => [p[0] * 0.985, p[1] - 0.16, p[2] * 0.985]; for (const i of [0, 3, 7]) for (let j = 0; j < M; j++) beam(k, WHITE, under(front(i, j)), under(front(i, j + 1)), 0.12, 0.2, true); for (const i of [2, 7]) for (let j = 0; j < M; j++) beam(k, WHITE, under(side(i, j)), under(side(i, j + 1)), 0.12, 0.2, true); for (const j of [2, 4]) { beam(k, WHITE, under(front(0, j)), under(front(10, j)), 0.08, 0.14, true); beam(k, WHITE, under(side(0, j)), under(side(9, j)), 0.08, 0.14, true); }
  // the lantern: a walk round a glass box at the very top
  const X = 3.5, Z = 2.5, A = 1.7, B = 1.15; k.slab("chequer", -X, X, TOP - 0.06, TOP, B, Z, { bevel: 0, tint: 0xe8f0ec }); k.slab("chequer", -X, -A, TOP - 0.06, TOP, -B, B, { bevel: 0, tint: 0xe8f0ec }); k.slab(WHITE.surf, -X, X, TOP - 0.1, TOP - 0.06, B, Z, { bevel: 0, tint: WHITE.tint }); k.slab(WHITE.surf, -X, -A, TOP - 0.1, TOP - 0.06, -B, B, { bevel: 0, tint: WHITE.tint }); k.slab(WHITE.surf, -X, X, TOP - 0.22, TOP - 0.05, Z - 0.1, Z + 0.04, { bevel: 0.02, tint: WHITE.tint }); k.slab(WHITE.surf, -X - 0.04, -X + 0.1, TOP - 0.22, TOP - 0.05, -Z, Z, { bevel: 0.02, tint: WHITE.tint });
  glaze(k, { n: [4, 2], at: (i, j) => [-A + (i / 4) * 2 * A, TOP + [0, 0.95, 2][j]!, B], pane: () => "frost" }); glaze(k, { n: [3, 2], at: (i, j) => [-A, TOP + [0, 0.95, 2][j]!, -B + (i / 3) * 2 * B], pane: () => "frost" });
  glaze(k, { n: [4, 3], at: (i, j) => { const q = 1.12 * (1 - j / 3) + 0.03; return [(-A + (i / 4) * 2 * A) * q, TOP + 2 + 2.7 * (j / 3) ** 1.15, B * q]; }, pane: () => "frost" }); glaze(k, { n: [3, 3], at: (i, j) => { const q = 1.12 * (1 - j / 3) + 0.03; return [-A * q, TOP + 2 + 2.7 * (j / 3) ** 1.15, (-B + (i / 3) * 2 * B) * q]; }, pane: () => "frost" });
  for (let x = -X; x <= X; x += 0.7) spike(k, x, TOP, Z); for (let z = -Z + 0.6; z < Z; z += 0.7) spike(k, -X, TOP, z); for (let x = -HX - 1; x < HX; x += 0.8) spike(k, x, EAVE, HZ + 1.08); for (let z = -HZ - 0.4; z < HZ + 1; z += 0.8) if (Math.abs(z + 5.9) > 0.65) spike(k, -HX - 1.08, EAVE, z);
}
/** Iron cresting. It stops nobody. */
function spike(k: Kit, x: number, y: number, z: number) { k.box(WHITE.surf, x, y, z, 0.03, 0.2, 0.03, { solid: false, bevel: 0, tint: WHITE.tint }); k.cyl(WHITE.surf, x, y + 0.2, z, 0.05, 0.005, 0.12, 4, { solid: false, tint: WHITE.tint }); }

// ---------------------------------------------------------------- the west wing
const RIDGE = 1.3, STAIR = -11.72, DOOR_S = -12, DOOR_N = -17;
const roofAt = (z: number) => { const t = Math.min(1, Math.max(0, (WZ - Math.abs(z)) / (WZ - RIDGE))); return LOW + (G - LOW) * (1.25 * t - 0.25 * t * t); };
function wing(k: Kit) {
  k.slab(plan.by("whiteTile", "floorTile"), -WX, -HX, -0.4, 0.03, -WZ, WZ, { bevel: 0, tint: plan.by(0xb8ccb8, 0xffe8d0) });
  for (const [s, door] of [[1, DOOR_S], [-1, DOOR_N]] as const) {
    k.wall(STAGE.surf, "x", s * WZ, -WX, -HX, -0.3, SILL, 0.36, [{ at: door, w: 2, h: 1.2 }], { tint: STAGE.tint }); for (const [p, q] of [[-WX - 0.2, door - 1], [door + 1, -HX]] as const) k.slab("limewash", p, q, SILL - 0.08, SILL + 0.02, s * WZ - 0.24, s * WZ + 0.24, { tint: STONE, bevel: 0.02 });
    const gap = door + WX - 1, look = s > 0 ? 3 : 7; glaze(k, { n: [10, 2], at: (i, j) => [-WX + i, [SILL, 1.9, LOW][j]!, s * WZ], pane: (i) => (i === gap || i === gap + 1 ? "gone" : i === look ? "clear" : "frost") }); mossed(k, "z", s * WZ, -WX, -HX, SILL, LOW, [[door - 1, door + 1], [look - WX, look + 1 - WX]]);
    for (const x of [-WX, door - 1.05, door + 1.05, -15]) k.box(WHITE.surf, x, 0, s * WZ, 0.13, LOW, 0.2, { tint: WHITE.tint }); k.slab(WHITE.surf, -WX - 0.2, -HX, LOW - 0.1, LOW + 0.05, s * WZ - 0.1, s * WZ + 0.22, { bevel: 0.02, tint: WHITE.tint });
    // two slopes of glass, easy enough to run on
    glaze(k, { n: [10, 3], at: (i, j) => { const z = WZ - ((WZ - RIDGE) * j) / 3; return [-WX + i, roofAt(z), s * z]; }, pane: (i, j) => (i === 5 && j === 1 && s < 0 ? "gone" : (j === 0 && noise(i / 1.7 + s * 5, 3) > 0.4) ? "frost" : "clear"), bar: [0.045, 0.08], drawWidth: 0.055 });
    for (const x of [-WX + 0.1, -16.6, -13.3]) for (let j = 0; j < 3; j++) { const z = (q: number) => WZ - 0.05 - ((WZ - RIDGE) * q) / 3; beam(k, WHITE, [x, roofAt(z(j)) - 0.14, s * z(j)], [x, roofAt(z(j + 1)) - 0.14, s * z(j + 1)], 0.1, 0.16, true); }
    for (const x of [-16.6, -13.3]) { k.cyl(WHITE.surf, x, 0, s * RIDGE, 0.075, 0.06, G - 0.15, 10, { tint: WHITE.tint }); }
  }
  // the end: glass up to the curve of the roof, two panes of it kicked in by a football
  k.wall(STAGE.surf, "z", -WX, -WZ, WZ, -0.3, SILL, 0.36, [], { tint: STAGE.tint }); k.slab("limewash", -WX - 0.24, -WX + 0.24, SILL - 0.08, SILL + 0.02, -WZ - 0.2, WZ + 0.2, { tint: STONE, bevel: 0.02 });
  glaze(k, { n: [10, 3], at: (i, j) => { const z = -WZ + i, h = roofAt(z) - SILL; return [-WX, SILL + h * [0, 0.36, 0.7, 1][j]!, z]; }, pane: (i, j) => ((i === 7 || i === 8) && j < 2 ? "gone" : j === 2 || i === 2 ? "clear" : "frost") });
  mossed(k, "x", -WX, -WZ, WZ, SILL, LOW, [[-WZ + 2, -WZ + 3], [WZ - 3, WZ - 1]]); k.prop("football", plan.by(-18.6, -18.9), 0.03, plan.by(3.7, 1.7), 0);
  // along the ridge, and through the open door into the gallery
  k.slab("chequer", -WX - 0.1, -HX + 0.1, G - 0.06, G, -RIDGE, RIDGE, { bevel: 0, tint: 0xe8f0ec }); k.slab(WHITE.surf, -WX, -HX, G - 0.1, G - 0.06, -RIDGE, RIDGE, { bevel: 0, tint: WHITE.tint }); for (const s of [-1, 1]) k.slab(WHITE.surf, -WX - 0.1, -HX, G - 0.2, G - 0.02, s * RIDGE - 0.06, s * RIDGE + 0.06, { bevel: 0.02, tint: WHITE.tint });
  k.cyl(WHITE.surf, -WX, G, 0, 0.09, 0.05, 1, 10, { tint: WHITE.tint, solid: false }); ball(k, WHITE, -WX, G + 1, 0, 0.13);
  // iron stair up from the garden, over the glass to the ridge; and another to the gutter of the hall
  const [hx] = stairs(k, -19.2, 0, 6.05, "x+", 1.3, G + 0.02, { kind: "iron", rails: [1, -1], tint: WHITE.tint }); landing(k, hx, hx + 1.5, G + 0.02, RIDGE - 0.02, 6.7, { rails: ["x1", "z1"], tint: WHITE.tint }); rail(k, [hx, G, RIDGE + 0.1], [hx, G, 5.4], "iron", WHITE.tint); for (const z of [5.6, 6.6]) k.box(WHITE.surf, hx + 1.4, 0, z, 0.09, G - 0.1, 0.09, { tint: WHITE.tint });
  // it climbs beside the gutter and not under it, or people hit their heads on the way up
  const [, , hz] = stairs(k, STAIR, G, -RIDGE - 0.02, "z-", 0.95, EAVE - G, { kind: "iron", rails: [-1], tint: WHITE.tint }); landing(k, STAIR - 0.5, -HX - 1.1, EAVE, hz - 1.2, hz, { rails: ["x0", "z0"], tint: WHITE.tint }); for (const z of [hz - 1.1, hz - 0.1]) beam(k, WHITE, [-HX - 0.06, EAVE - 1.7, z], [STAIR - 0.42, EAVE - 0.2, z], 0.06, 0.09);
  beds(k);
}
/** The same stone beds and benches on both sides, planted wet on one and dry on the other. */
function beds(k: Kit) {
  const wet = plan.by(true, false), soil = wet ? "soil" : "sand", bed = (x0: number, x1: number, z0: number, z1: number, h: number) => { k.slab(STAGE.surf, x0, x1, 0, h - 0.08, z0, z1, { bevel: 0, tint: STAGE.tint }); for (const [a, b, c, d] of [[x0, x1, z0, z0 + 0.18], [x0, x1, z1 - 0.18, z1], [x0, x0 + 0.18, z0, z1], [x1 - 0.18, x1, z0, z1]] as Rect[]) k.slab("limewash", a - 0.03, b + 0.03, h - 0.08, h + 0.02, c - 0.03, d + 0.03, { tint: STONE, bevel: 0.015 }); k.slab(soil, x0 + 0.15, x1 - 0.15, h - 0.08, h - 0.02, z0 + 0.15, z1 - 0.15, { bevel: 0, solid: false }); };
  seen(k, (g) => { const l = luck([-15, 0, 1], 234), y = 0.034; for (const [x, z] of [[DOOR_S, 4.3], [DOOR_N, -4.3]] as const) { spill(g, "blotch", x, y + 0.001, z, 1.5, 0.9, l(-0.2, 0.2), 0xf4f8ff, 0.7); for (let i = 0; i < 2; i++) spill(g, i % 2 ? "flakeC" : "blotch", x + l(-0.7, 0.7), y, z * (0.88 - i * 0.12), l(0.7, 1.4), l(0.5, 1), l(0, 6), 0x4a3c2c, 0.5 - i * 0.06); } if (wet) { for (let i = 0; i < 3; i++) spill(g, "blotch", l(-19, -11), y, l.pick([-1, 1]) * l(1.6, 2.6), l(1, 2.2), l(0.5, 1), l(0, 6), 0x263a34, 0.5); fallen(g, l, -15.1, y, 0, 1.6, 4.6, 60, (x, z) => Math.abs(z) > 1.2 && Math.abs(z) < 4.7 && x > -19.7 && x < -10.3); } else for (let i = 0; i < 3; i++) spill(g, "blotch", -18.4 + i * 2.5, y, l.pick([-1, 1]) * l(1.25, 1.6), l(1, 2), l(0.4, 0.8), l(-0.3, 0.3), 0xc89858, 0.6); drain(g, -13.6, y - 0.002, 2.6, 1.4); });
  pendant(k, -15, G - 0.1, 0, 0.7, 22, 0x2f5a44); bed(-18, -12.2, -1.1, 1.1, 0.95); boulder(k, [-15.6, 0.9, 0.1], 0.95, 1.1, { s: wet ? "mossRock" : "cliff", tint: wet ? 0xffffff : 0xf0c8a0, yaw: 0.4 }); boulder(k, [-13.4, 0.9, -0.3], 0.6, 0.6, { s: wet ? "mossRock" : "cliff", tint: wet ? 0xffffff : 0xf0c8a0, yaw: 1.4 });
  for (const [x, z, r] of [[-17.3, 0.3, 1], [-16.9, -0.6, 0.8], [-14.5, 0.6, 0.9], [-14.4, -0.6, 0.8], [-12.7, 0.5, 0.75], [-12.8, -0.5, 0.7]] as const) if (wet) (r > 0.85 ? bigLeaf : fern)(k, [x, 0.92, z], r); else if (r > 0.85) k.prop("quiver_tree_01", x, 0.9, z, x * 3, 0.75); else cactus(k, x, 0.92, z, r);
  // potting benches against the glass
  for (const [x0, x1, z] of [[-19.6, -14.4, 4.4], [-15.2, -10.8, -4.4]] as const) { k.slab("wood", x0, x1, 0.78, 0.84, z - 0.42, z + 0.42, { tint: 0xb8a088, bevel: 0.01 }); for (let x = x0 + 0.1; x <= x1; x += (x1 - x0 - 0.2) / 3) for (const e of [-0.34, 0.34]) k.box("wood", x, 0, z + e, 0.08, 0.78, 0.08, { tint: 0x9a846c, bevel: 0 }); k.slab("wood", x0 + 0.1, x1 - 0.1, 0.22, 0.26, z - 0.36, z + 0.36, { tint: 0xa89078, bevel: 0, solid: false });
    for (let x = x0 + 0.35, i = 0; x < x1 - 0.2; x += 0.62, i++) { const at: V3 = [x, 0.84, z + ((i % 2) - 0.5) * 0.36]; if (i % 5 === 3) { k.prop("watering_can_metal_01", at[0], 0.84, at[2], i); continue; } k.prop("planter_pot_clay", at[0], 0.84, at[2], i, 0.6); if (wet) (i % 3 ? fern : bigLeaf)(k, [at[0], 1.0, at[2]], 0.42); else cactus(k, at[0], 1.0, at[2], 0.3); } for (let x = x0 + 0.6; x < x1; x += 1.3) k.prop("planter_pot_clay", x, 0.26, z, x, 0.7); const pots: V3[] = []; for (let x = x0 + 0.35, i = 0; x < x1 - 0.2; x += 0.62, i++) if (i % 5 !== 3) pots.push([x, 0.95, z + ((i % 2) - 0.5) * 0.36]); potting(k, x0, x1, 0.84, z, -Math.sign(z), wet, pots); }
  signboard({ k, side: "x-", at: -HX }, plan.by("FERNS", "CACTI"), 0, 3.42, 0.34, { board: paint("wood", 0x2f5a44) }); if (wet) { palm(k, [-16, 0.9, 0.5], { h: 4.6, lean: 1.4 }); for (let i = 0; i < 12; i++) (i % 2 ? fern : bigLeaf)(k, [k.rand(-17.8, -12.4), 0.92, k.rand(-0.9, 0.9)], k.rand(0.6, 1.2)); } k.prop("wooden_ladder", -10.4, 0.03, 4.2, 0.3);
}
/** Ribbed and round, or tall with arms. */
const cactus = (k: Kit, x: number, y: number, z: number, r: number) => spiny(k, x, y, z, r, () => plainCactus(k, x, y, z, r));
function plainCactus(k: Kit, x: number, y: number, z: number, r: number) { const t = k.pick([0x6f9a5a, 0x5f8a58, 0x86a468]); if (k.rand() < 0.45) { k.dome("grass", x, y, z, r * 0.45, 1.15, t, false); k.cyl("paint", x, y + r * 0.5, z, 0.05, 0.02, 0.06, 6, { solid: false, tint: 0xe8508a }); return; } const h = r * k.rand(1.4, 2.1), w = r * 0.17; k.cyl("grass", x, y - 0.05, z, w, w * 0.9, h, 9, { solid: false, tint: t }); k.dome("grass", x, y + h - 0.06, z, w * 0.9, 1, t, false); for (const s of [-1, 1]) { const b = h * k.rand(0.35, 0.6), q = x + s * w * 2.4; pole(k, paint("grass", t), [x, y + b, z], [q, y + b, z], w * 0.6); k.cyl("grass", q, y + b - w * 0.4, z, w * 0.62, w * 0.55, h * 0.3, 8, { solid: false, tint: t }); k.dome("grass", q, y + b + h * 0.3 - w * 0.42, z, w * 0.55, 1, t, false); } }

// ---------------------------------------------------------------- what grows in the hall
function jungle(k: Kit) {
  // the pond is a low stone ring with paths across it to the grotto
  const R = 4.9, N = 28; for (let i = 0; i < N; i++) { const a0 = (i / N) * Math.PI, a1 = ((i + 1) / N) * Math.PI, m = (a0 + a1) / 2; if (Math.abs(Math.cos(m) * R) < 1.35) continue; const P = (a: number, r: number, y: number): V3 => [Math.cos(a) * r, y, Math.sin(a) * r], lo = [P(a0, R - 0.36, 0), P(a1, R - 0.36, 0), P(a1, R, 0), P(a0, R, 0)]; solid(k, paint("limewash", STONE), [lo, lo.map((p): V3 => [p[0], 0.38, p[2]]), ...lo.map((p, e) => { const q = lo[(e + 1) % 4]!; return [p, q, [q[0], 0.38, q[2]] as V3, [p[0], 0.38, p[2]] as V3]; })]); }
  for (const s of [-1, 1]) { k.slab("limewash", s * 1.2, s * 1.5, 0, 0.38, 2.6, 4.75, { tint: STONE, bevel: 0.03 }); const ring = Array.from({ length: 13 }, (_, i): V3 => { const a = Math.PI / 2 - s * (0.3 + (i / 12) * (Math.PI / 2 - 0.3)); return [Math.cos(a) * (R - 0.3), 0.26, Math.sin(a) * (R - 0.3)]; }), pts: V3[] = [[s * 1.45, 0.26, 0], ...ring]; if (s < 0) pts.reverse(); k.poly("water", pts, [0, 1, 0], pts.map((p) => [p[0], p[2]]), 0xffffff, false); }
  lilyPads(k, -3.9, 0.26, 1.6, 0.75, 9); lilyPads(k, 2.6, 0.26, 3.6, 0.7, 8); for (const [x, z] of [[4.2, 1.6], [-2.2, 3.9], [4.3, 0.7], [-4.3, 0.6]] as const) clump(k, [x, 0.2, z], "reed", 0.7);
  // corner bed, a bank of earth and rock with a palm on it
  const bed: V2[] = [[4.3, 7.2], [4.3, 5.4], [5.6, 3.6], [8.2, 3.6], [8.2, 7.2]]; crag(k, bed, 0, 0.55, 0.97, paint("castle", 0xd8dce4)); crag(k, bed.map(([x, z]): V2 => [x + (6.6 - x) * 0.08, z + (5.6 - z) * 0.08]), 0.5, 0.62, 1, paint("soil", 0xffffff));
  boulder(k, [6.8, 0.5, 5.7], 1.25, 1.5, { s: "mossRock", yaw: 0.7 }); boulder(k, [5.3, 0.5, 6.4], 0.6, 0.7, { s: "mossRock", yaw: 2 }); palm(k, [7.3, 0.5, 4.6], { h: 7.4, lean: -1.1 }); palm(k, [5.6, 0.5, 5.2], { h: 5.6, lean: 0.5 });
  for (const [x, z, r] of [[5, 5.8, 1.1], [7.7, 6.4, 1.3], [6.2, 4.3, 1], [7.7, 4.2, 0.9]] as const) bigLeaf(k, [x, 0.55, z], r); for (const [x, z] of [[4.8, 6.6], [5.7, 6.9], [6.7, 4.1], [7.9, 5.4], [5.6, 4.4]] as const) fern(k, [x, 0.55, z], 0.75);
  for (let i = 0; i < 16; i++) { const a = k.rand(0, 6.28), q = Math.sqrt(k.rand()), x = 6.3 + Math.cos(a) * q * 1.7, z = 5.5 + Math.sin(a) * q * 1.6; (i % 3 ? bigLeaf : fern)(k, [x, 0.55, z], k.rand(0.8, 1.7), i % 4 ? 0xffffff : 0xd8f0a8); } bush(k, [7.4, 0.55, 5.6], { r: 1, h: 1.6, cell: "jungle" }); bush(k, [5.2, 0.55, 4.9], { r: 0.8, h: 1.1, cell: "jungle" });
  // whatever has got out of its bed: along the pond, and hung from the ribs
  for (let i = 0; i < 9; i++) { const a = 0.45 + i * 0.27 + (i > 3 ? 0.35 : 0); (i % 2 ? fern : bigLeaf)(k, [Math.cos(a) * 4.4, 0.24, Math.sin(a) * 4.4], k.rand(0.5, 0.9)); }
  for (const [x, z, y, h] of [[-4, 5.6, 8.9, 2.4], [2.6, 5.8, 8.6, 1.8], [-6.4, 2, 9, 2.6], [-5.6, -3.4, 9.6, 3], [5, 4.4, 10, 2.8]] as const) { pole(k, paint("rubber"), [x, y - h, z], [x, rise(Math.min(1, Math.min(HX - Math.abs(x), HZ - Math.abs(z)) / 6.5)) - 0.1, z], 0.018); basket(k, x, y - h, z, k.rand(0.6, 0.85)); }
  // under the gallery: pots, a bench, and creepers over the rail
  for (const [x, z, s] of [[-9.3, 7.9, 1], [9.2, 8.1, 1.1], [-9.3, -3, 0.9], [3.2, 8.2, 0.8]] as const) { k.prop("planter_pot_clay", x, 0.03, z, x, 1.5 * s); bigLeaf(k, [x, 0.45, z], 0.9 * s); } bench(k, [6.4, 0.03, 8.35], Math.PI); k.prop("potted_plant_02", -3.6, 0.03, 8.3, 1);
  for (const [a, b] of [[1.6, 4.4], [6, 8]] as const) trailing(k, [a, G + 0.06, 7.27], [b, G + 0.06, 7.27], [0, 0, -1], 1.5, () => ivy(k, [b, G - 1.5, 7.24], [a, G - 1.5, 7.24], 1.7, { hang: true, thick: 0.9 })); trailing(k, [-8.28, G + 0.06, 2], [-8.28, G + 0.06, 5.6], [1, 0, 0], 1.4, () => ivy(k, [-8.24, G - 1.3, 5.6], [-8.24, G - 1.3, 2], 1.5, { hang: true, thick: 0.9 }));
  breakTime(k, 6.4, 0.03, 8.35);
  // what's trodden in at the doors, what's dripped by the pond, and nobody with a broom
  seen(k, (g) => {
    const l = luck([0, 0, 5], 230), y = 0.034; for (let i = 0; i < 4; i++) spill(g, i % 2 ? "flakeC" : "blotch", l(-1.1, 1.1), y, 8.6 - i * 0.55, l(0.7, 1.5), l(0.5, 1), l(0, 6), 0x4a3c2c, 0.5 - i * 0.05); spill(g, "blotch", l(-0.6, 0.6), y + 0.001, 8.75, 1.3, 0.8, l(-0.3, 0.3), 0xf4f8ff, 0.75);
    for (let i = 0; i < 3; i++) { const a = 0.4 + i * 0.94; spill(g, "blotch", Math.cos(a) * 5.5, y, Math.sin(a) * 5.5, l(1.2, 2.4), l(0.6, 1.1), 1.57 - a, 0x2c3a36, 0.5); } for (const x of [-4.2, 4.2]) drain(g, x, y - 0.002, 6.55, 1.4);
    fallen(g, l, 6.3, y, 5.4, 2.2, 4.2, 46, (x, z) => x < 9.7 && z < 8.7 && z > 0 && !(x > 4.2 && x < 8.3 && z > 3.5 && z < 7.3) && Math.hypot(x, z) > 5); fallen(g, l, 0, y, 0, 5, 7, 40, (x, z) => z > 0 && x < 4);
  });
}
/** A block of rock with a flat top and uneven sides. */
function crag(k: Kit, pts: V2[], y0: number, y1: number, taper: number, m: Paint) { const c = pts.reduce((s, p): V2 => [s[0] + p[0] / pts.length, s[1] + p[1] / pts.length], [0, 0] as V2), lo = pts.map(([x, z]): V3 => [x, y0, z]), hi = pts.map(([x, z]): V3 => [c[0] + (x - c[0]) * taper, y1, c[1] + (z - c[1]) * taper]); solid(k, m, [lo, hi, ...lo.map((p, i) => { const j = (i + 1) % lo.length; return [p, lo[j]!, hi[j]!, hi[i]!]; })]); }

function middle(k: Kit) {
  land.build(k);
  // the rock: two shoulders and a lid, with the way through under it
  const m = paint("mossRock", 0xc0d0dc);
  for (const s of [-1, 1]) {
    const L = ([[1.2, -2.7], [2.3, -3.2], [3.4, -2.1], [3.7, 0.2], [3.1, 2.3], [2, 3.0], [1.2, 2.6]] as V2[]).map(([x, z]): V2 => [s * x, s * z]); const M = L.map(([x, z]): V2 => [x * 0.98, z * 0.97]); weathered(k, [{ pts: L, y0: 0, y1: 1.5, taper: 0.95 }, { pts: M, y0: 1.5, y1: 2.72, taper: 0.93 }], false, () => { crag(k, L, 0, 1.5, 0.95, m); crag(k, M, 1.5, 2.72, 0.93, paint("mossRock", 0xccdce6)); });
    boulder(k, [s * 3.6, 0, s * 2.0], 1, 1.5, { s: "mossRock", yaw: s }); boulder(k, [s * 2.4, 0, s * -3.3], 0.7, 0.8, { s: "mossRock", yaw: 2 }); boulder(k, [s * -3.7, 0, s * 2.1], 0.6, 0.6, { s: "mossRock", yaw: 1 });
    for (const [x, z, r] of [[2.9, 1.4, 0.8], [2.6, -2.3, 0.7], [1.9, 2.5, 0.8]] as const) fern(k, [s * x, 2.7, s * z], r); takeoff(k, [s * 2.75, -0.9], [s * 2.75, 0.9], ROCK); clump(k, [s * 2.2, 0.2, s * 3.6], "reed", 0.8);
    // water comes out of the lid and down the side into the pond
    const x = s * 3.32, z = s * -1.2; spout(k, s, x, z, 3.3, 0.26, () => k.poly("water", ((): V3[] => { const q: V3[] = [[x + s * 0.55, 0.26, z - 0.5], [x + s * 0.55, 0.26, z + 0.5], [x - s * 0.1, 3.3, z + 0.35], [x - s * 0.1, 3.3, z - 0.35]]; return s > 0 ? q.reverse() : q; })(), [s * 0.98, 0.2, 0], [[0, 0], [1, 0], [1, 3], [0, 3]], 0xd8f0f4, false));
  }
  const LID: V2[] = [[-2.9, -2.2], [-1.2, -3], [1.4, -2.9], [2.9, -2], [3.2, 0.4], [2.8, 2.1], [1.1, 3], [-1.5, 2.8], [-3, 1.9], [-3.2, -0.3]]; weathered(k, [{ pts: LID, y0: 2.66, y1: ROCK, taper: 0.93 }], true, () => crag(k, LID, 2.66, ROCK, 0.93, paint("mossRock", 0xd4e2ea))); hollow(k, -1.4, 1.4, 2.66, -2.85, 2.75);
  palm(k, [0.15, ROCK - 0.1, 0.5], { h: 7.2, lean: 0.7 }); for (const [x, z, r] of [[0.8, 1.5, 1], [-0.9, 1.8, 0.8], [1.1, -1.9, 0.9], [-1.1, -1.9, 1]] as const) bigLeaf(k, [x, ROCK - 0.02, z], r); for (const [x, z] of [[-1.9, 1.7], [2, -1.6], [0.2, -2.3]] as const) fern(k, [x, ROCK - 0.02, z], 0.7);
  for (const s of [-1, 1]) { trailing(k, [s * 1.3, 3.1, s * 2.9], [s * -1.3, 3.1, s * 2.86], [0, 0, s], 1.15, () => ivy(k, [s * 1.1, 1.5, s * 2.86], [s * -1.1, 1.5, s * 2.86], 1.7, { hang: true, thick: 0.9 }), 0.13); k.lamp([0, 1.9, s * 1.5], 0xffe8c8, 5, 6); k.lamp([s * 6, 5.8, s * -4], 0xffe0b8, 10, 9); }
  k.slab(WHITE.surf, -0.03, 0.03, TOP + 4.6, TOP + 6.2, -0.03, 0.03, { bevel: 0, tint: WHITE.tint, solid: false }); ball(k, WHITE, 0, TOP + 4.75, 0, 0.18); k.slab("enamel", -0.5, 0.5, TOP + 5.7, TOP + 5.85, -0.015, 0.015, { bevel: 0, tint: 0xd8b060, solid: false });
  outside(k);
}

// ---------------------------------------------------------------- the garden
function terrace(k: Kit) {
  // a promenade along the top of a stone bank, three ways up it
  const steps: V2[] = [[0, 4], [-15, 2.2], [15, 2.2]]; k.slab("slab", -SIDE, SIDE, UP - 0.4, UP + 0.03, FRONT, 23.2, { bevel: 0, tint: 0xf0ece4 }); k.slab(STAGE.surf, -SIDE, SIDE, -0.4, UP - 0.1, FRONT + 0.06, 21.4, { bevel: 0, tint: STAGE.tint }); flags(k, -SIDE, SIDE, UP + 0.03, FRONT, 23.2); /* the edge of the paving, or it's a black stripe across the wall */ seen(k, (g) => on({ k: g, side: "z-", at: FRONT }, STAGE.surf, 0, UP - 0.42, 0.004, SIDE * 2, 0.31, 0.008, { tint: STAGE.tint })); k.slab("limewash", -SIDE, SIDE, UP - 0.12, UP + 0.03, FRONT - 0.06, FRONT + 0.5, { tint: STONE, bevel: 0.02, draw: { max: [0, 0.035, 0.035] } });
  for (const [x, w] of steps) { stairs(k, x, 0, FRONT - 2.13, "z+", w, UP + 0.03, { m: paint("castle", 0xe8ecf4) }); for (const e of [-1, 1]) { const q = x + e * (w / 2 + 0.22); k.box(STAGE.surf, q, 0, FRONT - 0.95, 0.42, 0.62, 2.3, { tint: STAGE.tint }); k.box("limewash", q, 0.62, FRONT - 0.95, 0.52, 0.1, 2.4, { tint: STONE }); if (x) continue; k.box("limewash", q, 0.72, FRONT - 1.8, 0.5, 0.5, 0.5, { tint: STONE, bevel: 0.04 }); urn(k, q, 1.22, FRONT - 1.8); } }
  const rows: V2[] = [[-SIDE, -16.3], [-13.7, -2.3], [2.3, 13.7], [16.3, SIDE]]; for (const [a, b] of rows) { lowWall(k, [a, FRONT + 0.3], [b, FRONT + 0.3], UP + 0.03, 0.95, paint("castle", 0xe8ecf4)); k.slab("limewash", a, b, UP + 0.86, UP + 1.0, FRONT + 0.02, FRONT + 0.58, { tint: STONE, bevel: 0.03, solid: false }); for (const x of [a + 0.25, b - 0.25]) { k.box("limewash", x, UP, FRONT + 0.3, 0.56, 1.12, 0.56, { tint: STONE, bevel: 0.03 }); snowed(k, x, UP + 1.11, FRONT + 0.3, 0.27, 0.13, () => k.dome("snow", x, UP + 1.1, FRONT + 0.3, 0.26, 0.6, SNOW, false)); } for (let x = a + 1.2; x < b - 0.8; x += k.rand(1.4, 2.6)) drift(k, x, UP + 0.96, FRONT + 0.3, k.rand(0.5, 1.1), 0.2, 0.07); }
  for (const [x, z, out, name] of [[-SIDE, 17.6, [1, 0, 0], "CONFERENCE"], [SIDE, 13, [-1, 0, 0], "VICTORIA"], [-7.4, END, [0, 0, -1], "GOLDEN DROP"], [16.6, END, [0, 0, -1], "MIRABELLE"]] as [number, number, V3, string][]) trained(k, [x, z > 20.4 ? UP : 0, z], [-out[2], 0, out[0]], out, name);
  // the gardener's shed, and across from it a yew room with somebody in it
  building(k, { x0: -SHED[1], x1: -SHED[0], z0: SHED[2], z1: SHED[3], y: UP, floors: 1, style: { ...STYLES.cottage, wall: BRICK, storey: 3 }, doors: [["z-", -14.4], ["x+", 28.6]], windows: [["z-", -18.8]], dress: ["workshop"], ridge: "x", chimneys: [[-20, 27.8]] }); tools(k, -17.5, UP, SHED[3] - 0.4); seen(k, (g) => { const l = luck([-16, UP, 27], 235); for (let i = 0; i < 5; i++) spill(g, i % 3 ? "blotch" : "flakeC", -14.4 + l(-0.5, 0.4) - (i > 4 ? l(0, 3) : 0), UP + 0.004, 25.8 + i * 0.36, l(0.8, 1.6), l(0.5, 1.1), l(0, 6), 0x3a2c1e, 0.6 - i * 0.04); });
  const yew = plan.by(0xc4dcc8, 0xd4d8b8), H = (a: V2, b: V2, h = 2) => hedge(k, [a[0], land.y(...a), a[1]], [b[0], land.y(...b), b[1]], { h, tint: yew, w: 1, cell: "olive" }); H([8.6, 25.2], [13.6, 25.2]); H([16.6, 25.2], [21.4, 25.2]); H([8.6, 25.2], [8.6, 29]); H([21.4, 25.2], [21.4, 30]); for (const [a, b] of [[[8.6, 25.2], [13.6, 25.2]], [[16.6, 25.2], [21.4, 25.2]], [[8.6, 25.4], [8.6, 29]], [[21.4, 25.4], [21.4, 30]], [[-9.6, 26.2], [-3.4, 26.2]], [[3.4, 26.2], [6.4, 26.2]]] as [V2, V2][]) snowOn(k, a, b, UP + (Math.abs(a[1] - 26.2) < 0.01 ? 1.76 : 1.86), 0.8);
  k.box("limewash", 15.1, UP, 28.8, 1.2, 0.8, 1.2, { tint: STONE, bevel: 0.04 }); plinth(k, 15.1, UP, 28.8, 1.2, 0.8, STONE); k.prop("gothic_statue", 15.1, UP + 0.8, 28.8, Math.PI); bench(k, [11.4, UP, 30.6], Math.PI); bench(k, [18.8, UP, 30.6], Math.PI); for (const x of [10, 20]) topiary(k, x, UP, 27, 2.1);
  hedge(k, [-9.6, UP, 26.2], [-3.4, UP, 26.2], { h: 1.9, tint: yew, w: 1, cell: "olive" }); hedge(k, [3.4, UP, 26.2], [6.4, UP, 26.2], { h: 1.9, tint: yew, w: 1, cell: "olive" });
  for (const s of [-1, 1]) { topiary(k, s * 3, UP, 23.9, 1.9); lampPost(k, [s * 2.9, UP, 21.8], 0, { kind: "old" }); }
}
function urn(k: Kit, x: number, y: number, z: number) { turned(k, x, y, z, STONE, () => oldUrn(k, x, y, z)); }
function oldUrn(k: Kit, x: number, y: number, z: number) { k.cyl("limewash", x, y, z, 0.16, 0.08, 0.14, 12, { tint: STONE, solid: false }); k.cyl("limewash", x, y + 0.13, z, 0.1, 0.34, 0.36, 14, { tint: STONE, solid: false }); k.cyl("limewash", x, y + 0.48, z, 0.38, 0.38, 0.06, 14, { tint: STONE, solid: false }); k.dome("snow", x, y + 0.53, z, 0.33, 0.6, SNOW, false); }
/** Snow lying on something. */
const snowOn = (k: Kit, a: V2, b: V2, y: number, w: number) => instead(k, () => sacked(k, a, b, y, w), (g) => lying(g, luck([a[0], y, a[1]], 231), [a[0], y - 0.03, a[1]], [b[0], y - 0.03, b[1]], w * 1.12, 0.17, 0.1)), sacked = (k: Kit, a: V2, b: V2, y: number, w: number) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let q = 0.4; q < L - 0.2; q += k.rand(0.7, 1.2)) { const t = q / L, r = k.rand(0.6, 1.1); k.sack("snow", a[0] + (b[0] - a[0]) * t, y - 0.1, a[1] + (b[1] - a[1]) * t, r, 0.22, w, Math.atan2(-(b[1] - a[1]), b[0] - a[0]), SNOW); } };
function drift(k: Kit, x: number, y: number, z: number, w: number, d: number, h: number) { instead(k, () => k.sack("snow", x, y - h * 0.3, z, w, h * 1.5, d * 2, 0, SNOW), (g) => heap(g, luck([x, y, z], 232), [x, y, z], w * 0.55, h * 1.15, d)); }
const snowed = (k: Kit, x: number, y: number, z: number, r: number, h: number, was: () => void) => instead(k, was, (g) => heap(g, luck([x, y, z], 233), [x, y, z], r, h, r));
/** A knob on the end of something. */
function ball(k: Kit, m: Paint, x: number, y: number, z: number, r: number) { instead(k, () => k.dome(m.surf, x, y, z, r, 1, m.tint, false), (g) => lump(g, m.surf, [x, y, z], [r, r, r], m.tint, { seg: 12, rows: 5, whole: true })); }
/** Yew, clipped: a cone on one side of the house, a ball on a stalk on the other. The same trunk of a thing in the middle of both. */
function topiary(k: Kit, x: number, y: number, z: number, h: number) {
  k.cyl("wood", x, y - 0.1, z, 0.1, 0.09, h * 0.8, 7, { tint: 0xa89080 }); const cone = plan.by(true, false), n = Math.round(h * 34); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, a = i * 2.4; if (cone) { const r = (1 - t) * h * 0.26 + 0.05; clump(k, [x + Math.cos(a) * r * 0.6, y + t * h * 0.92, z + Math.sin(a) * r * 0.6], "fir", (0.28 + (1 - t) * 0.12) * 0.9, 0xc8dccc); } }
  if (!cone) { bush(k, [x, y + h * 0.52, z], { r: h * 0.3, h: h * 0.6, tint: 0xd0d8b0 }); bush(k, [x, y, z], { r: h * 0.26, h: h * 0.36, tint: 0xd0d8b0 }); snowed(k, x, y + h * 0.9, z, h * 0.17, h * 0.07, () => k.dome("snow", x, y + h * 0.86, z, h * 0.14, 0.5, SNOW, false)); } else snowed(k, x, y + h * 0.92, z, 0.12, 0.14, () => k.dome("snow", x, y + h * 0.9, z, 0.09, 1.4, SNOW, false));
}
function garden(k: Kit) {
  const yew = plan.by(0xc4dcc8, 0xd4d8b8), low = (a: V2, b: V2) => (snowOn(k, a, b, 0.98, 0.5), hedge(k, [a[0], 0, a[1]], [b[0], 0, b[1]], { h: 0.95, w: 0.6, tint: yew, cell: "olive" }));
  // the parterre: box round four beds, open at the corners
  for (const s of [-1, 1]) { low([s * 2.7, 17.2], [s * 8.4, 17.2]); low([s * 2.7, 15.2], [s * 2.7, 17.2]); low([s * 9.4, 15.2], [s * 9.4, 16.6]); low([s * 3.4, 11.6], [s * 7.6, 11.6]); topiary(k, s * 6, 0, 15.9, 1.7); for (let i = 0; i < 14; i++) clump(k, [s * k.rand(3.4, 8.6), 0, k.rand(14.9, 16.8)], plan.by("flower", "straw"), 0.7); }
  // left: cold frames by the stair. Right: the snowman's end of the garden
  for (const x of [-22.6, -18.6, -14.8]) coldFrame(k, x, 9.6); k.prop("wooden_crate_02", -11.9, 0, 8.6, 0.3); k.prop("wooden_crate_01", -11.9, 0.45, 8.6, 0.8); k.prop("metal_trash_can", -22.9, 0, 6.2, 0); item(k, "barrels", -24.3, 0, 1.4, Math.PI / 2);
  lowWall(k, [13.4, 10.2], [19.4, 10.2], 0, 0.95, paint("rubbleWall", 0xf0ece8)); for (let x = 14; x < 19.2; x += 1.5) drift(k, x, 0.95, 10.2, k.rand(0.7, 1.3), 0.22, 0.08);
  pine(k, [21.6, 0, 16.6], { h: 9, snow: true }); snowman(k, 17.4, 0, 16, plan.by(0xc8503c, 0x2f7f90), () => plainSnowman(k, 17.4, 0, 16)); bench(k, [12, 0, 18.8], Math.PI); for (const [x, z] of [[-21, 16.6], [-10.6, 17]] as const) { boulder(k, [x, -0.1, z], 0.8, 0.9, { snow: true }); }
  low([-20.4, 15.6], [-16.8, 15.6]); low([-13.6, 15.6], [-11.2, 15.6]); woodpile(k, 24.0, 4.6); lowWall(k, [21.6, 7.6], [SIDE, 7.6], 0, 0.95, paint("rubbleWall", 0xf0ece8));
  birch(k, [-23, 0, 13.4], { h: 9, tint: 0xf4e8d0, wide: 0.7 }); k.prop("wooden_picnic_table", 11.4, UP, 23.6 + 0.8, Math.PI / 2);
}
const coldFrame = (k: Kit, x: number, z: number) => frame(k, x, z, BRICK, () => plainFrame(k, x, z));
function plainFrame(k: Kit, x: number, z: number) { k.box(BRICK.surf, x, 0, z, 2.4, 0.5, 1.5, { tint: BRICK.tint }); k.box(BRICK.surf, x, 0.5, z + 0.62, 2.4, 0.36, 0.26, { tint: BRICK.tint }); for (const e of [-0.6, 0.6]) { beam(k, paint("glass"), [x + e, 0.62, z - 0.72], [x + e, 0.94, z + 0.7], 1.08, 0.04, true); for (const u of [-0.53, 0, 0.53]) beam(k, WHITE, [x + e + u, 0.66, z - 0.74], [x + e + u, 0.98, z + 0.72], 0.06, 0.05); } drift(k, x + 0.4, 0.78, z + 0.3, 1.1, 0.3, 0.1); }
const woodpile = (k: Kit, x: number, z: number) => logs(k, x, z, () => plainLogs(k, x, z));
function plainLogs(k: Kit, x: number, z: number) { for (let j = 0; j < 4; j++) for (let i = 0; i < 9 - j; i++) pole(k, paint("bark", 0xc8b0a0), [x - 0.5, 0.13 + j * 0.23, z - 1.1 + i * 0.26 + j * 0.13], [x + 0.45, 0.13 + j * 0.23, z - 1.1 + i * 0.26 + j * 0.13], 0.13, true, 7); drift(k, x, 1.0, z, 0.9, 0.7, 0.14); }
/** Somebody has given it a gun. */
function plainSnowman(k: Kit, x: number, y: number, z: number) {
  k.dome("snow", x, y + 0.42, z, 0.62, 1, SNOW, false); k.cyl("snow", x, y - 0.05, z, 0.56, 0.62, 0.48, 16, { tint: SNOW }); k.dome("snow", x, y + 1.1, z, 0.42, 1, SNOW, false); k.cyl("snow", x, y + 0.8, z, 0.36, 0.42, 0.34, 14, { tint: SNOW }); k.dome("snow", x, y + 1.55, z, 0.28, 1, SNOW, false); k.cyl("snow", x, y + 1.36, z, 0.22, 0.28, 0.2, 12, { solid: false, tint: SNOW });
  for (const s of [-1, 1]) k.box("rubber", x + s * 0.1, y + 1.62, z - 0.26, 0.05, 0.05, 0.05, { solid: false }); pole(k, paint("paint", 0xe8782a), [x, y + 1.56, z - 0.26], [x, y + 1.54, z - 0.56], 0.03); for (const h of [0.9, 1.12]) k.box("rubber", x, y + h, z - 0.42, 0.06, 0.06, 0.04, { solid: false });
  k.cyl("rubber", x, y + 1.78, z, 0.34, 0.34, 0.03, 16, { solid: false }); k.cyl("rubber", x, y + 1.8, z, 0.22, 0.24, 0.3, 16, { solid: false }); k.cyl("cloth", x, y + 1.32, z, 0.3, 0.27, 0.12, 14, { solid: false, tint: plan.by(0xc8503c, 0x2f7f90) });
  pole(k, paint("bark"), [x - 0.35, y + 1.1, z], [x - 0.3, y + 1.0, z - 0.6], 0.025); pole(k, paint("bark"), [x + 0.35, y + 1.1, z], [x - 0.1, y + 1.0, z - 0.7], 0.025); beam(k, paint("wood", 0xb89070), [x - 0.22, y + 1.02, z - 0.1], [x - 0.16, y + 1.06, z - 1.2], 0.05, 0.07); pole(k, paint("rubber"), [x - 0.21, y + 1.16, z - 0.35], [x - 0.18, y + 1.18, z - 0.7], 0.035);
}

// ---------------------------------------------------------------- the wall round it, and beyond
function outside(k: Kit) {
  for (const s of [-1, 1]) {
    const wall = (x0: number, x1: number, z0: number, z1: number, y: number) => { k.slab(BRICK.surf, x0, x1, y - 0.6, y + 3.1, z0, z1, { bevel: 0, tint: BRICK.tint }); k.slab("limewash", x0 - 0.08, x1 + 0.08, y + 3.1, y + 3.24, z0 - 0.08, z1 + 0.08, { tint: STONE, bevel: 0.03 }); };
    const X = s * SIDE, [x0, x1] = [Math.min(X, X + s * 0.45), Math.max(X, X + s * 0.45)]; wall(x0, x1, -20.4, 20.4, 0); for (const e of [-1, 1]) wall(x0, x1, Math.min(e * 20.4, e * END), Math.max(e * 20.4, e * END), UP);
    for (let z = -30; z <= 30; z += 5) k.box(BRICK.surf, X - s * 0.02, -0.4, z, 0.3, (Math.abs(z) > 20.4 ? UP : 0) + 3.5, 0.7, { tint: 0xe0c8b8, bevel: 0.02 }); for (let z = -31; z < 31; z += k.rand(1.6, 3)) drift(k, X + s * 0.22, (Math.abs(z) > 20.4 ? UP : 0) + 3.24, z, 0.5, k.rand(0.4, 1), 0.1);
    const Z = s * END, [z0, z1] = [Math.min(Z, Z + s * 0.45), Math.max(Z, Z + s * 0.45)]; for (const e of [-1, 1]) wall(Math.min(e * 1.8, e * SIDE), Math.max(e * 1.8, e * SIDE), z0, z1, UP);
    rained(k, s > 0 ? "x-" : "x+", X, -20.4, 20.4, 0); for (const e of [-1, 1]) { rained(k, s > 0 ? "x-" : "x+", X, Math.min(e * 20.4, e * END), Math.max(e * 20.4, e * END), UP); rained(k, s > 0 ? "z-" : "z+", Z, Math.min(e * 2.45, e * SIDE), Math.max(e * 2.45, e * SIDE), UP); }
    // the gate, shut
    gate(k, UP, Z, s);
    for (const e of [-1, 1]) { k.box("blocks", e * 2.05, UP - 0.3, Z + s * 0.2, 0.8, 4.3, 0.8, { tint: STAGE.tint, bevel: 0.03 }); k.box("limewash", e * 2.05, UP + 4, Z + s * 0.2, 1, 0.16, 1, { tint: STONE, bevel: 0.03 }); ball(k, paint("limewash", STONE), e * 2.05, UP + 4.4, Z + s * 0.2, 0.34); k.cyl("limewash", e * 2.05, UP + 4.1, Z + s * 0.2, 0.3, 0.2, 0.32, 14, { tint: STONE, solid: false }); }
    k.slab("enamel", -1.7, 1.7, UP + 0.15, UP + 0.25, Z + s * 0.18, Z + s * 0.24, { tint: 0x2c3a34, bevel: 0 }); k.slab("enamel", -1.7, 1.7, UP + 2.4, UP + 2.5, Z + s * 0.18, Z + s * 0.24, { tint: 0x2c3a34, bevel: 0 }); for (let x = -1.6; x <= 1.61; x += 0.2) k.box("enamel", x, UP + 0.05, Z + s * 0.21, 0.035, 3.3 - Math.abs(Math.abs(x) - 1.6) * 0.5, 0.035, { tint: 0x2c3a34, bevel: 0 });
    ivy(k, [s * (SIDE - 0.02), 0, s * -9], [s * (SIDE - 0.02), 0, s * -17], 2.8, { thick: 0.8, tint: 0xd8e0c8 }); ivy(k, [s * 5, UP, s * (END - 0.02)], [s * 12, UP, s * (END - 0.02)], 2.8, { thick: 0.7, tint: 0xe0c0a8 });
    // trees over the wall
    for (let i = 0; i < 10; i++) { const x = s * (SIDE + k.rand(5, 16)), z = -36 + i * 8 + k.rand(-2, 2); if (i % 3 === 0) deadTree(k, land.at(x, z), { h: k.rand(9, 13), snow: true }); else pine(k, land.at(x, z), { h: k.rand(9, 15), snow: true, far: i % 3 === 1 }); } for (let i = 0; i < 6; i++) { const x = -22 + i * 9 + k.rand(-2, 2), z = s * (END + k.rand(6, 15)); if (Math.abs(x) < 5) cypress(k, land.at(x, z), { h: 12 }); else pine(k, land.at(x, z), { h: k.rand(9, 14), snow: true, far: i % 2 === 0 }); }
    k.clip(Math.min(s * (SIDE + 0.45), s * (SIDE + 3)), Math.max(s * (SIDE + 0.45), s * (SIDE + 3)), -3, 27, -END - 3, END + 3); k.clip(-SIDE - 3, SIDE + 3, -3, 27, Math.min(s * (END + 0.45), s * (END + 3)), Math.max(s * (END + 0.45), s * (END + 3)));
  }
  k.clip(-SIDE - 3, SIDE + 3, 26, 27, -END - 3, END + 3); horizon(k, "forest", { r: 110, tint: 0xe8f0f0 });
}

// ---------------------------------------------------------------- bots
function fights() {
  const far = { marksman: true }, T = UP + 0.03;
  plan.line([-13, FRONT + 0.6], [-3, FRONT + 0.6], T, [0, -1], 2, far); plan.line([3, FRONT + 0.6], [13, FRONT + 0.6], T, [0, -1], 2, far); plan.row(T, {}, [-20.2, 22.8, -18.8, 21.3], [20.4, 22.8, 19, 21.3], [-17.4, 26.8, -18.8, 26.2], [-3.4, 24.6, -1.2, 22.6]);
  plan.row(0, {}, [-7, 18.2, -4.4, 18.1], [7, 18.2, 4.4, 18.1], [-10.4, 13, -9, 12.8], [18.8, 11.2, 16.6, 11], [22.6, 8.7, 21, 9.2], [-20.7, 9, -20.6, 7.8], [-13, 11.2, -11, 10.6]);
  plan.row(0.03, {}, [-2.6, 8.1, -0.6, 8.2], [-9.2, 5.2, -9.2, 2.2], [9.2, 6.2, 9.2, 3], [-18.9, -2.6, -18.9, 1.4], [-14.6, 2.4, -11.2, 2.8], [-11.4, -3, -11.2, 0], [-16, -3.2, -17, -3.4]);
  plan.row(G, {}, [-9.2, 6.8, -9.2, 4], [4, 8.2, 0.5, 8.2], [8, 8.2, 6, 8.2], [-9.2, -6, -9.2, -3.2], [-13.6, 0, -17, 0]);
}
const MAIN: V3[] = [[0, UP, 28], [0, UP, 21], [0, 0, 17], [0, 0, 10], [0, 0, 6], [0, 0, 1.5]], join = (a: V3[], b: V3[]): V3[] => [...a, ...b.map((p) => plan.twinOf(p)).reverse()];
const WET: V3[] = [[-6, UP, 28], [-9.4, UP, 24], [-15, UP, 22], [-15, 0, 17], [-12, 0, 8], [-12, 0, 3.4], [-15, 0, 3], [-19, 0, 2.4], [-19, 0, -2.6], [-17, 0, -3], [-17, 0, -7]], DRY: V3[] = [[6, UP, 28], [7, UP, 24], [15, UP, 22], [15, 0, 17], [12, 0, 12], [12, 0, 8]];
const ROUND: V3[] = [[-10, UP, 27], [-9.4, UP, 24], [-15, UP, 22], [-15, 0, 17], [-20.4, 0, 12], [-22.6, 0, 7.4], [-22, 0, 0]], BACK: V3[] = [[10, UP, 27], [7, UP, 24], [15, UP, 22], [15, 0, 17], [20.6, 0, 12.4], [20.6, 0, 8], [22, 0, 5]];
const OVER: V3[] = [[-8, UP, 28], [-9.4, UP, 24], [-15, UP, 22], [-15, 0, 17], [-20, 0, 12], [-20.4, 0, 6.2], [-19.4, 0, 6.05], [-13, G, 6.05], [-12.4, G, 2], [-12, G, 0], [-9.2, G, 0], [-9.2, G, 8], [-6.4, G, 8], [0, G, 8.2], [9.2, G, 8.2], [9.2, G, 0]], DOWN: V3[] = [[0, UP, 28], [0, UP, 21], [0, 0, 17], [0, 0, 10], [-3, 0, 8.2], [-9.2, 0, 7], [-9.2, 0, 0]];

const hothouse: MapPlan = {
  sky: { ...MOODS.morning.sky, sunAzimuth: 1.25, sunColor: [10, 9.3, 8.4], skyScale: 1.35 }, look: { ...MOODS.morning.look, exposure: 1, fogDensity: 0.005, shafts: 1.3, fogTint: [0.96, 1, 1.05], gain: [0.96, 1, 1.05] }, id: "hothouse", sound: { music: "annex", bed: "quarry" },
  bounds: { min: [-SIDE - 1, -2.3, -END - 1], max: [SIDE + 1, 16, END + 1] },
  wide: { cell: 0.5, roof: 8, reach: 1 }, uniform: { enemy: 0xd0523c, friend: 0x3f7fa8 },
  lanes: plan.lanes(join(MAIN, MAIN), join(WET, DRY), join(ROUND, BACK), join(OVER, DOWN)),
  spawns: plan.spawns([[-9, UP, 29], [-5.6, UP, 30.6], [-2, UP, 29.4], [2.4, UP, 30.8], [5.6, UP, 29], [11, UP, 28.4], [18.4, UP, 28.4], [-6, UP, 28]]),
  posts: plan.posts, menu: { pos: [12, 4.2, 25], look: [-2, 5, 0] },
  ambience: [{ cue: "fountain", at: [0, 1, 0], radius: 15, gain: 0.6 }, { cue: "creak", at: [-15, 3, 0], radius: 12, gain: 0.4 }, { cue: "creak", at: [15, 3, 0], radius: 12, gain: 0.4 }, { cue: "wind", at: [0, 12, 0], radius: 45, gain: 0.45 }],
  build: (k) => { plan.build(k, half, middle); inOrder(k); },
};
/** Batches are drawn in the order they were begun. What hides the most goes first, and the ground and the floors last, so little of what's hidden is painted at all. */
function inOrder(k: Kit) { const first = ["mossRock", "castle", "glass", "oldBrick", "blocks", "chequer"], last = ["whiteTile", "floorTile", "sand", "gravel", "grass", "snow"], rank = (s: string) => (first.includes(s) ? first.indexOf(s) - 9 : last.indexOf(s) + 1), all = [...k.batches].sort((a, b) => rank(a[0]) - rank(b[0])); k.batches.clear(); for (const [s, b] of all) k.batches.set(s, b); }

export default hothouse;
