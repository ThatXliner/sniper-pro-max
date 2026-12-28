import type { Kit, MapPlan } from "../kit";
import { building, STYLES, type Built, type Style } from "../parts/buildings";
import { around, beam, IRON, paint, pole, type Face, type Rect, type V3 } from "../parts/forms";
import { instead, luck, seen } from "../parts/hand";
import { item, poster, signboard, tubeLight } from "../parts/inside";
import { lit } from "../parts/moods";
import { Plan } from "../parts/plan";
import { pipes, tank, towerCrane } from "../parts/steel";
import { bridge, landing, rail, ramp, stairs, takeoff, type StairOpts } from "../parts/ways";
import { barrels, level, pallet as load, sandbags } from "../parts/yard";
import { container, rod, unseen } from "../steelwork";
import { city } from "./toppingout/city";
import { hung, shaft, strip } from "./toppingout/made";
import * as site from "./toppingout/site";

/*
 * Two towers racing to be finished first, 28 m of nothing between them.
 * Laid out for the south tower (z > 0) and turned half way round for the north one. Each has a deck open to the sky (0), a floor under it (-4), a slab over the back half with a helipad on it (4), and the lift core (8).
 * Ways over, from safe to silly: the link bridge at -4, its unfinished roof at 0 with a gap in the middle, a footbridge down each side, a slab hung from each crane that you jump to off a girder, and the crane jibs at 12.
 */
const plan = new Plan("turn"), W = 24, EDGE = 14, BACK = 54, LOW = -4, UP = 4, CORE = 8, JIB = 12, CRANE = 13, SIDE = 21, MAST = 29;
const flat = level(0);

const CONCRETE: Style = { ...STYLES.factory, wall: paint("limewash", 0xd8d0c4), base: undefined, trim: paint("concrete", 0xd8d0c4), inner: paint("limewash", 0xe8e4dc), floor: paint("concrete", 0xd0ccc4), frame: IRON, storey: 4, thick: 0.34, window: { ...STYLES.factory.window, w: 1.6, h: 1.3, sill: 0.95 }, door: { kind: "panel", w: 1.6, h: 2.4, tint: 0xd8a040 }, bands: false, roof: { kind: "flat", m: paint("concrete", 0xe0dcd4) } };
/** What the two firms are dressed in. */
const firm = () => plan.by(
  { net: 0xf07a2c, steel: 0xe8b23c, wood: 0xdcb070, slab: 0xf4ece0, glass: 0xa8c8d8, crane: 0xf0b030, box: 0xd8742a, ink: paint("wood", 0xb8542a), brick: 0xd0583c, ply: 0xf4dcb0, vest: 0xe8622a },
  { net: 0x38a08c, steel: 0xb84a34, wood: 0xd0b48c, slab: 0xd8dce0, glass: 0xc8a890, crane: 0xd84a34, box: 0x2f7f90, ink: paint("wood", 0x2a6a74), brick: 0xc4bcb0, ply: 0xe8c8a0, vest: 0x2f9a88 });

function half(k: Kit) {
  slabs(k); const core = back(k); front(k); below(k); crossings(k); climb(k); dress(k); fights(core);
}

// ---------------------------------------------------------------- structure
/** Holes in the main deck: two stairs down. */
const DOWN: Rect[] = [[-20.9, -19.1, 20.4, 25.3], [7.7, 9.5, 21.7, 27.1]];
function slabs(k: Kit) {
  const f = firm(), S = { bevel: 0, tint: f.slab } as const;
  for (const [a, b, c, d] of around([-W, W, EDGE, BACK], DOWN)) k.slab("concrete", a, b, -0.3, 0, c, d, { ...S, draw: { min: [0, 0.01, 0], max: [0, -0.008, 0] } });
  k.slab("concrete", -W, W, LOW - 0.4, LOW, EDGE, 34.3, { bevel: 0, tint: 0xd8d4cc });
  for (const [a, b, c, d] of around([-W, W, 35, BACK], [[-7, 7, 32, 44]])) k.slab("concrete", a, b, UP - 0.3, UP, c, d, S);
  for (const [a, b, c, d] of around([-W, W, EDGE, 34], DOWN)) k.slab("limewash", a, b, -0.32, -0.3, c, d, { ...S, solid: false }); for (const [a, b, c, d] of around([-W, W, 35, BACK], [[-7, 7, 32, 44]])) k.slab("limewash", a, b, UP - 0.32, UP - 0.3, c, d, { ...S, solid: false });
  // beams under each floor, so a ceiling has something to say
  for (const x of [-15.5, -7, 7, 15.5]) { k.slab("limewash", x - 0.2, x + 0.2, -0.65, -0.3, EDGE, 34, { bevel: 0, tint: 0xd0ccc4, solid: false }); if (Math.abs(x) > 8) k.slab("limewash", x - 0.2, x + 0.2, UP - 0.62, UP - 0.3, 35.1, BACK, { bevel: 0, tint: 0xd0ccc4, solid: false }); }
  for (const z of [22.5, 30]) k.slab("limewash", -W, W, -0.6, -0.3, z - 0.2, z + 0.2, { bevel: 0, tint: 0xccc8c0, solid: false }); for (const z of [44, 53.4]) k.slab("limewash", -W, W, UP - 0.58, UP - 0.3, z - 0.2, z + 0.2, { bevel: 0, tint: 0xccc8c0, solid: false });
  const col = (x: number, z: number, y0: number, y1: number) => { if (plan.side > 0) k.box("limewash", x, y0, z, 0.6, y1 - y0, 0.6, { tint: 0xd8d0c4, bevel: 0.03 }); else k.box("shipPaint", x, y0, z, 0.6, y1 - y0, 0.6, { tint: 0x9a4a38, bevel: 0.03 }); };
  for (const x of [-23.5, -15.5, -6.2, 6.2, 15.5, 23.5]) for (const z of [14.6, 22.5, 30]) col(x, z, LOW, -0.3);
  for (const x of [-23.5, -15.5, -9, 9, 15.5, 23.5]) for (const z of [35.6, 44, 53.4]) col(x, z, 0, UP - 0.3);
  // what's below: finished floors, glass and all, down to the street
  k.slab("concrete", -W, W, -95, LOW - 0.4, EDGE, BACK, { bevel: 0, tint: 0xb8b4b0 }); for (let y = -92; y < LOW - 4; y += 4) { shaft(k, "pane", 0, y, (EDGE + BACK) / 2, W * 2 + 0.16, 2.7, BACK - EDGE + 0.16, f.glass); }
  for (let x = -W; x <= W; x += 4) for (const z of [EDGE - 0.14, BACK + 0.14]) k.box("concrete", x, -95, z, 0.35, 90.4, 0.3, { solid: false, bevel: 0, tint: f.slab }); for (let z = EDGE; z <= BACK; z += 4) for (const s of [-1, 1]) k.box("concrete", s * (W + 0.14), -95, z, 0.3, 90.4, 0.35, { solid: false, bevel: 0, tint: f.slab });
}
/** A pallet from the parts, with its bricks and boxes drawn as bricks and boxes. */
function pallet(k: Kit, p: V3, yaw = 0, o: Parameters<typeof load>[3] = {}) {
  if (o.load !== "boxes" && o.load !== "bricks") return load(k, p, yaw, o); const all = strip(k, o.load === "boxes" ? "woodLight" : "oldBrick", () => load(k, p, yaw, o)), f = firm();
  seen(k, (g) => { for (const b of all) if (o.load === "boxes") site.carton(g, b, luck(b.o, 7)); else site.bricks(g, b, luck(b.o, 7), f.brick); });
}
/** Mesh along an open edge: stops feet, not bullets, and you can still jump it. */
function edge(k: Kit, a: V3, b: V3, net = true) {
  const f = firm(); rail(k, a, b, "iron", f.steel, 1.05); if (!net) return; const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 3)), P = (t: number, y: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + y, a[2] + (b[2] - a[2]) * t];
  for (let i = 0; i < n; i++) instead(k, () => hung(k, P(i / n, 0.98), P((i + 1) / n - 0.01, 0.98), P((i + 1) / n - 0.01, 0.12), P(i / n, 0.12), 0.03, f.net), (g) => site.net(g, P(i / n, 0.99), P((i + 1) / n - 0.01, 0.99), 0.88, f.net, luck(P(i / n, 0), 11)));
}
/** Shutters standing on edge, propped from behind. `s` is the side the props are on. */
function shutter(k: Kit, axis: "x" | "z", at: number, a: number, b: number, y: number, high: number, s: 1 | -1, text?: string) {
  const f = firm(), X = axis === "x", put = (u0: number, u1: number, v0: number, v1: number, y0: number, y1: number, m: "siding" | "wood", hard: boolean, t: number) => (X ? k.slab(m, u0, u1, y0, y1, at + v0, at + v1, { bevel: 0, solid: hard, tint: t }) : k.slab(m, at + v0, at + v1, y0, y1, u0, u1, { bevel: 0, solid: hard, tint: t }));
  instead(k, () => {
  const n = Math.max(1, Math.round((b - a) / 1.25)), w = (b - a) / n; put(a, b, -0.06, 0.06, y, y + high, "siding", true, f.wood);
  for (let i = 0; i < n; i++) { put(a + w * i + 0.015, a + w * (i + 1) - 0.015, -0.075, 0.075, y + 0.02, y + high - 0.02, "siding", false, k.pick([f.wood, 0xe4bc80, 0xd4a868])); } for (let i = 0; i <= n; i++) put(a + w * i - (i === n ? 0.1 : 0), a + w * i + (i ? 0 : 0.1), Math.min(0.06, s * 0.16), Math.max(-0.06, s * 0.16), y, y + high, "siding", false, 0xb07c40);
  for (const h of high > 1.5 ? [0.4, high - 0.5] : [high - 0.3]) put(a, b, Math.min(0, s * 0.18), Math.max(0, s * 0.18), y + h, y + h + 0.12, "siding", false, 0xb07c40); if (high > 1.5) for (let u = a + 0.6; u < b; u += 2.4) { const p = (v: number, h: number): V3 => (X ? [u, y + h, at + v] : [at + v, y + h, u]); beam(k, paint("enamel", 0x9aa4a8), p(s * 0.14, high - 0.4), p(s * 1.2, 0.02), 0.06); }
  }, (g) => { const l = luck(X ? [a, y, at] : [at, y, a], 21); site.formwork(g, axis, at, a, b, y, high, s, f.ply, l, text ?? (l.one(2) ? l.pick(["THIS WAY IN", "NOT A DOOR", "PANEL 4", "7 OF 6", "UP", "HOLD THIS", "WET SIDE"]) : undefined)); });
}
/** A column only half poured, with its bars sticking out. */
function starter(k: Kit, x: number, y: number, z: number, high: number) {
  const f = firm(); k.box("concrete", x, y, z, 0.62, high, 0.62, { tint: f.slab, bevel: 0.02 }); instead(k, () => { for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 1], [0, -1]] as const) rod(k, [x + a * 0.2, y + high - 0.05, z + b * 0.2], [x + a * 0.2 + k.rand(-0.03, 0.03), y + high + 1 + k.rand(0, 0.2), z + b * 0.2], 0.018, 0x9a5a3a); for (const h of [0.3, 0.6]) k.box("enamel", x, y + high + h, z, 0.46, 0.025, 0.46, { solid: false, bevel: 0, tint: 0x8a5038 }); }, (g) => { const l = luck([x, y, z], 22); site.starterBars(g, x, y, z, high, l, l.pick(["C1", "C2", "C3", "D4", "D5", "A7", "B2", "E1"]), plan.by(0xc0382c, 0x2a5ab0)); });
}
/** Scaffold boards on a thin steel frame, between a floor and a ceiling with only just room for somebody to stand both under it and on it. */
function perch(k: Kit, x0: number, x1: number, y: number, z0: number, z1: number, foot: number) {
  instead(k, () => {
    // the deck this replaced rolled twice for each of its seven boards, and everything after it counts on that
    for (let i = 0; i < 14; i++) k.rand(); k.slab("wood", x0, x1, y - 0.05, y, z0, z1, { bevel: 0 }); for (const x of [x0 + 0.1, x1 - 0.1]) for (const z of [z0 + 0.1, z1 - 0.1]) k.box("wood", x, foot, z, 0.1, y - 0.05 - foot, 0.1, { bevel: 0 });
  }, (g) => site.perch(g, x0, x1, y, z0, z1, foot, luck([x0, y, z0], 35), firm().steel));
}
/** Steel bars in a bundle on timbers. */
function bars(k: Kit, x: number, y: number, z: number, long: number, axis: "x" | "z") {
  instead(k, () => {
  const P = (u: number, v: number, h: number): V3 => (axis === "x" ? [x + u, y + h, z + v] : [x + v, y + h, z + u]); for (const u of [-long * 0.35, long * 0.35]) k.box("wood", ...P(u, 0, 0), axis === "x" ? 0.12 : 1.2, 0.12, axis === "x" ? 1.2 : 0.12, { tint: 0xc89058, bevel: 0 });
  for (let r = 0; r < 3; r++) for (let i = 0; i < 7 - r; i++) pole(k, paint("enamel", k.pick([0x9a5a3a, 0x8a4c34, 0xa86a48])), P(-long / 2 + k.rand(-0.2, 0.2), -0.45 + i * 0.15 + r * 0.07, 0.19 + r * 0.13), P(long / 2 + k.rand(-0.2, 0.2), -0.45 + i * 0.15 + r * 0.07, 0.19 + r * 0.13), 0.06, i === 3, 6);
  }, (g) => site.bundle(g, x, y, z, long, axis, luck([x, y, z], 23), plan.by(0xd8c040, 0x4a90b8)));
}

// ---------------------------------------------------------------- the back half: core, upper slab, helipad
function back(k: Kit): Built {
  const f = firm(), st: Style = { ...CONCRETE, wall: paint("limewash", plan.by(0xe4e0d8, 0xb8c8d0)), door: { ...CONCRETE.door, tint: f.steel } };
  const core = building(k, { x0: -7, x1: 7, z0: 33, z1: 44, floors: 2, style: st, blank: ["x-", "x+", "z-", "z+"], doors: [["z-", 3.4], ["x+", 40.5], ["z+", 0], ["x+", 38.4, 1], ["z+", 1.5, 1]], windows: [["z-", 0, 1, { w: 2.2 }]],
    stairs: [{ side: "x-", from: 42.4, toward: "-" }], walls: [["z", 0.8, [35.4, 41.6]], ["z", 0.8, [36, 41.6], 1]], dress: ["office", "workshop"], gaps: [["x+", 41, 1.7], ["z-", 0, 3]] });
  // up from the roof of the core to the crane
  stairs(k, 6.4, CORE, 41, "x+", 1.5, JIB - CORE, { kind: "iron", rails: [1, -1], tint: f.steel }); landing(k, 12.02, 12.52, JIB, 40.2, 41.8, { rails: ["z0", "z1"], tint: f.steel }); for (const z of [40.4, 41.6]) k.box("enamel", 11.9, UP, z, 0.16, JIB - UP - 0.2, 0.16, { tint: f.steel });
  // the slab's edge: shutters with gaps to shoot from, then mesh
  shutter(k, "x", 35.1, -11, -7.2, UP, 0.95, 1); shutter(k, "x", 35.1, 7.2, 11.4, UP, 0.95, 1); shutter(k, "x", 35.1, 19.6, 23.7, UP, 0.95, 1); edge(k, [-W + 0.1, UP, 35.1], [-20.9, UP, 35.1], false); edge(k, [-19.1, UP, 35.1], [-14.2, UP, 35.1]); edge(k, [11.4, UP, 35.1], [16, UP, 35.1]); takeoff(k, [16.2, 35.05], [19.4, 35.05], UP);
  for (const s of [-1, 1]) edge(k, [s * (W - 0.1), UP, 35.1], [s * (W - 0.1), UP, BACK - 0.1]); edge(k, [-W + 0.1, UP, BACK - 0.1], [W - 0.1, UP, BACK - 0.1]);
  // the helipad
  const [hx, hz, R] = [-15.6, 46.6, 6.2]; k.cyl("concrete", hx, UP, hz, R - 0.8, R, 1.1, 28, { tint: 0xc8c4bc }); k.cyl("tarRoof", hx, UP + 1.08, hz, R - 0.06, R - 0.06, 0.03, 28, { solid: false }); instead(k, () => { const mark = (x: number, z: number, w: number, d: number) => k.box("limewash", hx + x, UP + 1.1, hz + z, w, 0.02, d, { solid: false, bevel: 0 }); for (const s of [-1, 1]) mark(s * 1.3, 0, 0.55, 4); mark(0, 0, 2.05, 0.55);
  for (let i = 0; i < 28; i++) { const a = ((i + 0.5) / 28) * Math.PI * 2; k.box("limewash", hx + Math.cos(a) * 4.9, UP + 1.1, hz + Math.sin(a) * 4.9, 0.3, 0.02, 1.12, { yaw: -a, solid: false, bevel: 0, tint: 0xf0b83c }); if (i % 4 === 0) k.box("lampAmber", hx + Math.cos(a) * 5.9, UP + 1.1, hz + Math.sin(a) * 5.9, 0.14, 0.1, 0.14, { solid: false }); } }, (g) => site.helipad(g, hx, UP + 1.11, hz, luck([hx, UP, hz], 24), plan.by("2T", "1T")));
  ramp(k, [-15.6, UP + 0.01, 37.3], [-15.6, UP + 1.11, 40.7], 2.2, { rails: "iron", tint: f.steel });
  // a windsock, and what the crew left on the slab
  pole(k, paint("enamel", 0xe8e4dc), [-22.6, UP, 52.6], [-22.6, UP + 5.4, 52.6], 0.05, true); instead(k, () => { for (let i = 0; i < 5; i++) k.cyl("cloth", -22.6 + 0.1 + i * 0.42, UP + 5.1 - i * 0.05, 52.6, 0.27 - i * 0.03, 0.25 - i * 0.03, 0.42, 10, { solid: false, roll: -Math.PI / 2, tint: i % 2 ? 0xf4ece0 : f.net }); }, (g) => site.windsock(g, [-22.6, UP + 5.1, 52.6], f.net, luck([-22.6, UP, 52.6], 25)));
  for (const [x, z, h] of [[17.6, 40, 1], [21.4, 44.6, 1.15], [17.2, 48.6, 1]] as const) starter(k, x, UP, z, h); shutter(k, "z", 19.4, 45.8, 49.8, UP, 2.4, 1); shutter(k, "x", 42.6, 8.6, 11.2, UP, 0.95, 1);
  bars(k, 10.2, UP, 50.6, 5.2, "x"); pallet(k, [21.6, UP, 38.4], 0.1, { n: 1, load: "sacks" }); tank(k, 4.2, UP, 50.4, { r: 1.2, high: 1.9, legs: 0, steel: true, tint: plan.by(0xe8d8b0, 0xb0c8d0) }); pallet(k, [-3.6, UP, 47.4], 0.2, { load: "bricks" }); barrels(k, [-6.4, UP, 52], 4); k.prop("portable_generator", 0.6, UP, 45.2, 0); k.prop("tool_cart", -8.6, UP, 38.2, 1.57);
  // a table of falsework to climb, a mat of bars for the next pour, drums of cable, pipe for the plumbers
  landing(k, 8.2, 11.8, UP + 2.1, 45.2, 48.8, { kind: "wood", legs: UP }); for (const [a, b] of [[8.3, 45.3], [8.3, 48.7]] as const) beam(k, paint("enamel", 0x9aa4a8), [a, UP + 0.2, b], [11.7, UP + 1.9, b], 0.06); ramp(k, [13, UP, 45.9], [13, UP + 2.11, 49], 1.2, { rails: false }); landing(k, 11.8, 13.6, UP + 2.1, 49, 50.2, { kind: "wood" }); landing(k, 11.75, 12.4, UP + 2.1, 47.6, 49.02, { kind: "wood" });
  instead(k, () => { for (let i = 0; i < 9; i++) { k.box("enamel", 21.6, UP + 0.06, 48.2 + i * 0.42, 3.6, 0.025, 0.025, { solid: false, bevel: 0, tint: 0x9a5a3a }); k.box("enamel", 19.9 + i * 0.42, UP + 0.08, 49.9, 0.025, 0.025, 3.6, { solid: false, bevel: 0, tint: 0x8a4c34 }); } }, (g) => site.mat(g, 21.6, UP, 49.9, luck([21.6, UP, 49.9], 26)));
  for (const [x, z] of [[14.8, 38.2], [15.2, 51.4], [-8.6, 41.8]] as const) instead(k, () => { for (const e of [-0.42, 0.42]) k.cyl("woodLight", x, UP + 0.62, z + e - 0.05, 0.62, 0.62, 0.1, 18, { pitch: Math.PI / 2, tint: 0xe8c890 }); k.cyl("rubber", x, UP + 0.62, z - 0.4, 0.42, 0.42, 0.8, 16, { pitch: Math.PI / 2, tint: f.net }); }, (g) => site.reel(g, x, UP, z, x > 15 ? 0x2c2c2e : f.net, luck([x, UP, z], 27)));
  pipes(k, [[2, UP + 0.2, 52.4], [8.4, UP + 0.2, 52.4]], 0.16, { n: 4, tints: [0xc8d0d0, 0xe0884a] }); pallet(k, [22.2, UP, 41], 1.5, { load: "boxes" }); pallet(k, [-22, UP, 38.6], 0.2, { load: "bricks" }); sandbags(k, level(UP), [[-10.6, 52.8], [-7.6, 52.8]], 5); k.prop("plastic_monobloc_chair_01", -9.4, UP, 40, 1.2);
  return core;
}

// ---------------------------------------------------------------- the deck
function front(k: Kit) {
  const f = firm(), y = 0;
  // the lip: solid enough to crouch behind in four places, mesh between, open where something leaves
  for (const [a, b] of [[-10.6, -6], [6, 10.6], [-18.8, -15.4], [15.4, 18.8]] as const) shutter(k, "x", EDGE + 0.12, a, b, y, 0.95, 1); for (const [a, b] of [[-15.4, -14.1], [-11.9, -10.6], [10.6, 11.9], [14.1, 15.4]] as const) edge(k, [a, y, EDGE + 0.1], [b, y, EDGE + 0.1], false); for (const s of [-1, 1]) { edge(k, [s * 23.9, y, EDGE + 0.1], [s * 22.3, y, EDGE + 0.1]); edge(k, [s * 18.8, y, EDGE + 0.1], [s * 19.8, y, EDGE + 0.1]); edge(k, [s * 5, y, EDGE + 0.1], [s * 6, y, EDGE + 0.1], false); }
  for (const s of [-1, 1]) edge(k, [s * (W - 0.1), y, EDGE + 0.1], [s * (W - 0.1), y, 38]);
  // down to the floor below, up to the slab
  stairs(k, -20, LOW, 19.6, "z+", 1.7, -LOW); stairs(k, 8.6, LOW, 27.4, "z-", 1.7, -LOW); for (const [a, b, c, d, open] of [[...DOWN[0]!, 1], [...DOWN[1]!, -1]] as const) { rail(k, [a, y, c], [a, y, d], "iron", f.steel); rail(k, [b, y, c], [b, y, d], "iron", f.steel); const z = open > 0 ? c : d; rail(k, [a, y, z], [b, y, z], "iron", f.steel); }
  stairs(k, -20, 0, 29.32, "z+", 1.7, UP, { rails: [1, -1] });
  // site cabins, one to run through
  container(k, -3.4, 0, 27.6, 6.06, "x", { tint: f.box, open: true }); container(k, 18.6, 0, 27.4, 6.06, "z", { tint: plan.by(0xe8e0d0, 0xc8d4d8), doors: 1 }); container(k, 18.6, 2.6, 26.8, 6.06, "z", { tint: f.box, doors: -1 }); stairs(k, 16.2, 0, 24.9, "z+", 1.2, 2.6, { kind: "iron", rails: [1], tint: f.steel }); landing(k, 15.6, 17.4, 2.6, 28.6, 32.2, { legs: 0, tint: f.steel, rails: ["x0"] }); takeoff(k, [15.7, 32.1], [17.3, 32.1], 2.6);
  // shutters waiting for a pour, and columns waiting for a floor
  shutter(k, "x", 19.6, -2.6, 2.6, 0, 2.6, 1, ""); shutter(k, "z", -7.2, 17.2, 21, 0, 2.6, -1); shutter(k, "z", 5.4, 26.4, 30.4, 0, 0.95, -1); shutter(k, "x", 24, 11.2, 14.8, 0, 0.95, 1); for (const [x, z, h] of [[-17, 18.6, 1.1], [11, 18.4, 1.1], [22, 19.6, 1.1], [-8.4, 24.4, 1.1], [2.8, 23.4, 1.1], [-22.6, 27, 1.1]] as const) starter(k, x, 0, z, h);
}
/** The floor under the deck. */
function below(k: Kit) {
  const f = firm(), y = LOW, block = paint("limewash", 0xd0c8bc); k.wall("limewash", "x", 34.15, -W, W, y, -0.3, 0.3, [], { tint: 0xe8e0d4 });
  // the edge: open in two bays a side, sheeted in the others
  for (const s of [-1, 1]) { k.slab(block.surf, s > 0 ? 5 : -W, s > 0 ? W : -5, y, y + 0.95, EDGE, EDGE + 0.25, { bevel: 0, tint: block.tint }); for (const [a, b] of [[s * 6.5, s * 15.2]] as const) if (s < 0) sheet(k, "x", EDGE + 0.12, Math.min(a, b), Math.max(a, b), y + 0.95, -0.3); for (const [a, b] of [[15.8, 23.2]] as const) if (s > 0) sheet(k, "x", EDGE + 0.12, a, b, y + 0.95, -0.3); k.slab(block.surf, s > 0 ? W - 0.25 : -W, s > 0 ? W : -W + 0.25, y, y + 0.95, EDGE, 34, { bevel: 0, tint: block.tint }); sheet(k, "z", s * (W - 0.12), 22.8, 29.7, y + 0.95, -0.3); }
  // stud walls, board and what goes in the ceiling
  studs(k, "x", 26.2, -14.8, -6.6, y); studs(k, "z", 13.2, 17.4, 23.4, y); studs(k, "x", 28.6, 11, 19, y); studs(k, "z", -2.4, 24.6, 30.6, y);
  pallet(k, [-11.4, y, 18.6], 0.1, { load: "boxes" }); pallet(k, [-9.8, y, 18.4], -0.1, { load: "sacks" }); pallet(k, [3.4, y, 20.4], 0.2, { load: "bricks" }); pallet(k, [3.5, y, 21.9], 0, { load: "bricks" }); pallet(k, [19.4, y, 18.4], 1.5, { load: "boxes" }); barrels(k, [21.8, y, 31.4], 4); k.prop("tool_cart", -4.6, y, 32, 0.4); item(k, "toolcart", 16.8, y, 33.9, Math.PI); item(k, "lockers", 1.6, y, 33.95, Math.PI); item(k, "bench", 4.6, y, 33.95, Math.PI); item(k, "crates", -11.4, y, 33.9, Math.PI); k.prop("portable_welding_cart", -17, y, 32.6, 0.3); k.prop("wooden_ladder", -8, y, 25.5, 0);
  pipes(k, [[-22, -0.95, 32.6], [22, -0.95, 32.6]], 0.22, { tints: [0xc8d0d0] , solid: false }); pipes(k, [[-4.4, -0.85, 15], [-4.4, -0.85, 32.4]], 0.16, { n: 2, tints: [0xc8d0d0, f.net], solid: false });
  for (const [x, z] of [[-17.6, 18.6], [-10, 21.4], [-11, 30], [-4.6, 27.6], [0, 18], [1.6, 26], [5, 31.6], [14.6, 31.4], [18, 19.8], [19, 25.8], [10.6, 20]] as const) tubeLight(k, x, -0.62, z, 1.6, "x", 0xfff6ea, 46);
}
/** Clear sheeting laced across an opening. Bullets go through it, and nobody sees much. */
function sheet(k: Kit, axis: "x" | "z", at: number, a: number, b: number, y0: number, y1: number) {
  const f = firm(), X = axis === "x"; if (X) k.slab("profile", a, b, y0, y1, at - 0.03, at + 0.03, { bevel: 0, tint: 0xf0ece0 }); else k.slab("profile", at - 0.03, at + 0.03, y0, y1, a, b, { bevel: 0, tint: 0xf0ece0 });
  for (let u = a; u <= b + 0.01; u += (b - a) / 4) for (const o of [-0.06, 0.06]) k.box("enamel", X ? u : at + o, y0, X ? at + o : u, 0.07, y1 - y0, 0.07, { solid: false, bevel: 0, tint: f.steel });
}
/** Metal studs, boarded for some of the way. */
function studs(k: Kit, axis: "x" | "z", at: number, a: number, b: number, y: number) {
  const X = axis === "x", H = 3.35, box = (u0: number, u1: number, w: number, y0: number, y1: number, m: "zinc" | "limewash", hard: boolean, t: number) => (X ? k.slab(m, u0, u1, y0, y1, at - w, at + w, { bevel: 0, solid: hard, tint: t }) : k.slab(m, at - w, at + w, y0, y1, u0, u1, { bevel: 0, solid: hard, tint: t })), done = a + (b - a) * 0.62;
  instead(k, () => { for (let u = a; u <= b; u += 0.6) box(u, u + 0.05, 0.05, y, y + H, "zinc", false, 0xd8dcdc); for (const h of [0, H - 0.05]) box(a, b, 0.055, y + h, y + h + 0.05, "zinc", false, 0xc8cccc); box(a, done, 0.075, y + 0.01, y + H - 0.02, "limewash", true, 0xf0e8dc); for (let u = a + 1.2; u < done; u += 1.2) box(u - 0.03, u + 0.03, 0.08, y + 0.02, y + H - 0.03, "limewash", false, 0xd8d0c4); box(done, b, 0.06, y, y + 1, "limewash", true, 0xe4dccc); }, (g) => site.stud(g, axis, at, a, b, done, y, H, luck(X ? [a, y, at] : [at, y, a], 28)));
}

// ---------------------------------------------------------------- the ways over
function crossings(k: Kit) {
  const f = firm(), slab = { bevel: 0, tint: f.slab } as const;
  // the link: a room with its sides out below, a roof that stops short of theirs above
  k.slab("concrete", -5, 5, LOW - 0.4, LOW, 0, EDGE, { bevel: 0, tint: 0xd8d4cc }); k.slab("concrete", -5, 5, -0.3, 0, 1.45, EDGE, slab); takeoff(k, [-4.6, 1.55], [4.6, 1.55], 0);
  for (const s of [-1, 1]) {
    k.slab("limewash", s > 0 ? 4.75 : -5, s > 0 ? 5 : -4.75, LOW, LOW + 0.95, 0, EDGE, { bevel: 0, tint: 0xd8d0c4 }); for (const z of [1.9, 7.6]) k.box("limewash", s * 4.75, LOW, z, 0.45, 3.7, 0.45, { tint: 0xe0dcd4 }); beam(k, paint("enamel", f.steel), [s * 4.7, LOW - 0.9, 0], [s * 4.7, LOW - 0.9, EDGE], 0.4, 0.9); for (let z = 1.4; z < EDGE - 2; z += 3.4) { beam(k, paint("enamel", f.steel), [s * 4.7, LOW - 1.1, z], [s * 1.2, LOW - 2.6, z], 0.16); }
    edge(k, [s * 4.92, 0, 1.6], [s * 4.92, 0, 5]); edge(k, [s * 4.92, 0, 9], [s * 4.92, 0, EDGE - 0.1]); shutter(k, "z", s * 4.9, 5, 9, 0, 0.95, s > 0 ? -1 : 1);
  }
  sheet(k, "z", 4.88, 7.9, EDGE - 0.1, LOW + 0.95, -0.3); beam(k, paint("enamel", f.steel), [0, LOW - 2.7, 0], [0, LOW - 2.7, EDGE], 0.5, 0.5); shutter(k, "x", 8.4, -3.6, -0.4, 0, 0.95, 1); shutter(k, "x", 11.6, 1.2, 4, 0, 2.4, 1); pallet(k, [3.4, 0, 4.4], 0.1, { load: "boxes" });
  pallet(k, [-3.6, LOW, 5.4], 0, { load: "bricks" }); pallet(k, [-2.2, LOW, 5.5], 0.1, { load: "sacks" }); k.prop("concrete_road_barrier", 2.6, LOW, 9.8, 0.1); perch(k, 2.9, 4.7, LOW + 1.875, 0.2, 2.4, LOW); for (const z of [4, 11]) tubeLight(k, 0, -0.3, z, 1.6, "x", 0xfff0dc, 60);
  // a girder out from the edge, and the slab hung off the crane that it was meant for
  for (const s of [-1, 1]) { k.slab("enamel", s * CRANE - 0.8, s * CRANE + 0.8, -0.1, 0, 6.95, EDGE + 0.6, { bevel: 0.01, tint: f.steel }); k.slab("enamel", s * CRANE - 0.12, s * CRANE + 0.12, -0.7, -0.1, 7, EDGE, { bevel: 0, tint: f.steel }); k.slab("enamel", s * CRANE - 0.6, s * CRANE + 0.6, -0.8, -0.7, 7, EDGE, { bevel: 0, tint: f.steel }); k.slab("tread", s * CRANE - 0.74, s * CRANE + 0.74, 0, 0.015, 7.2, EDGE + 0.4, { bevel: 0, solid: false }); takeoff(k, [s * CRANE - 0.7, 7.08], [s * CRANE + 0.7, 7.08], 0.01); }
  k.slab("concrete", CRANE - 2.6, CRANE + 2.6, -0.35, 0, -4.05, 4.05, { bevel: 0.03, tint: 0xe8e4dc }); for (const e of [-1, 1]) { takeoff(k, [CRANE - 2.2, e * 3.95], [CRANE + 2.2, e * 3.95], 0); for (const a of [-1, 1]) { rod(k, [CRANE + a * 2.45, 0, e * 3.7], [CRANE, 5.6, 0], 0.03, 0x4a4c50); k.box("enamel", CRANE + a * 2.45, -0.02, e * 3.7, 0.24, 0.14, 0.24, { solid: false, tint: f.steel }); } rod(k, [CRANE + e * 0.2, 5.6, 0], [CRANE + e * 0.2, JIB - 1.3, 0], 0.025, 0x4a4c50); } k.box("enamel", CRANE, 5.4, 0, 0.6, 0.5, 0.35, { solid: false, tint: f.crane }); pallet(k, [CRANE - 1.4, 0, 0.7], 0, { n: 1, load: "bricks" }); pallet(k, [CRANE + 1.4, 0, -0.7], 0, { n: 1, load: "bricks" });
  // footbridge down the side, sheeted against the wind on its outside
  bridge(k, [SIDE, 0, -EDGE - 0.4], [SIDE, 0, EDGE + 0.4], { kind: "steel", w: 2.4, tint: f.steel }); k.slab("tread", SIDE - 1.2, SIDE + 1.2, 0, 0.02, EDGE - 0.1, EDGE + 0.5, { bevel: 0 });
  for (const e of [-1, 1]) for (let z = -12.6; z < 13; z += 4.2) { const x = SIDE + e * 1.14; k.box("enamel", x, 0, z, 0.08, 2.5, 0.08, { tint: f.steel, bevel: 0, solid: false }); if (z < 12) beam(k, paint("enamel", f.steel), [x, e * z > 0 ? 1.0 : 2.5, z], [x, e * z > 0 ? 2.5 : 1.0, z + 4.2], 0.06); if (z < 12) beam(k, paint("enamel", f.steel), [x, 2.5, z], [x, 2.5, z + 4.2], 0.08); }
  for (const [a, b] of [[-10.5, -4.2], [4.2, 10.5]] as const) k.slab("profile", SIDE + 1.08, SIDE + 1.14, 0.05, 1.05, a, b, { bevel: 0, tint: 0xf0ece0 }); k.slab("profile", SIDE - 1.14, SIDE - 1.08, 0.05, 1.05, -3.2, 3.2, { bevel: 0, tint: f.net });
  // the crane
  towerCrane(k, CRANE, 0, MAST, JIB, MAST + 21.75, Math.PI, f.crane); k.slab("concrete", CRANE - 2.01, CRANE + 2.01, -0.1, 0.62, MAST - 2.01, MAST + 2.01, { bevel: 0.03, tint: 0xd0ccc4, solid: false });
}
/** Three flights up to the end of the other firm's crane. */
function climb(k: Kit) {
  const f = firm(), x = -CRANE, a = x - 0.8, b = x + 0.8, [z0, z1] = [23.1, 31], foot = 24.3, head = foot + 5.68, t = f.steel, o: StairOpts = { kind: "iron", rails: [1, -1], tint: t }; stairs(k, a, 0, foot, "z+", 1.5, 4, o); stairs(k, b, 4, head, "z-", 1.5, 4, o); stairs(k, a, 8, foot, "z+", 1.5, 4, o);
  landing(k, x - 1.6, x + 1.6, 4, head, z1, { rails: ["x0", "x1"], tint: t }); landing(k, x - 1.6, x + 1.6, 8, z0, foot, { rails: ["x0", "x1", "z0"], tint: t }); landing(k, x - 1.6, x + 1.6, JIB, head, z1, { rails: ["x0", "x1", "z1"], tint: t }); landing(k, x + 0.02, x + 1.6, JIB, foot - 0.2, head, { rails: ["x1"], tint: t }); landing(k, x - 1.6, x + 1.6, JIB, 21.7, foot - 0.2, { rails: ["x0", "x1"], tint: t });
  rail(k, [x - 1.56, JIB, 21.74], [x - 0.7, JIB, 21.74], "iron", t); rail(k, [x + 0.7, JIB, 21.74], [x + 1.56, JIB, 21.74], "iron", t); rail(k, [x - 1.56, JIB, foot - 0.24], [x + 0.02, JIB, foot - 0.24], "iron", t); rail(k, [x + 0.02, JIB, foot - 0.2], [x + 0.02, JIB, head], "iron", t);
  for (const e of [-1, 1]) for (const z of [z0 + 0.05, foot + 2.9, z1 - 0.05]) { k.box("enamel", x + e * 1.62, 0, z, 0.12, JIB + (z < 25 ? 0 : 0), 0.12, { tint: t, bevel: 0 }); } for (let i = 0; i < 3; i++) for (const e of [-1, 1]) beam(k, paint("enamel", t), [x + e * 1.62, i * 4 + 0.1, i % 2 ? z1 : z0], [x + e * 1.62, i * 4 + 4, i % 2 ? z0 : z1], 0.06);
  // sheeted half way up, so the climb isn't all in view
  for (const y of [4, 8]) k.slab("profile", x + 1.64, x + 1.68, y + 0.1, y + 1.2, foot, head, { bevel: 0, tint: f.net, solid: false }); landing(k, x - 1, x + 1, 4, z1, 35.02, { rails: ["x0", "x1"], tint: t });
}

// ---------------------------------------------------------------- dressing
function dress(k: Kit) {
  const f = firm(), face: Face = { k, side: "z-", at: 33 }; signboard(face, plan.by("MERIDIAN", "NORTHLIGHT"), -2.6, 6.5, 0.9, { board: f.ink }); signboard({ k, side: "z-", at: 19.5 }, plan.by("WE ARE HIGHER", "NO YOU ARE NOT"), 0, 1.5, 0.34, { board: f.ink });
  // under the slab, where the crew gets up: finished glass at the back, walls to keep it private
  k.slab("limewash", -W, W, 0, 0.5, BACK - 0.3, BACK, { bevel: 0, tint: f.slab }); unseen(k, () => k.slab("pane", -W, W, 0.5, UP - 0.3, BACK - 0.2, BACK - 0.1, { bevel: 0, tint: f.glass })); for (let x = -W + 2; x < W; x += 2) k.box("enamel", x, 0, BACK - 0.2, 0.08, UP - 0.3, 0.22, { solid: false, bevel: 0, tint: f.steel });
  for (const s of [-1, 1]) { const x = s * W; k.slab("limewash", Math.min(x, x - s * 0.3), Math.max(x, x - s * 0.3), 0, 0.5, 38, BACK, { bevel: 0, tint: f.slab }); unseen(k, () => k.slab("pane", Math.min(x - s * 0.1, x - s * 0.2), Math.max(x - s * 0.1, x - s * 0.2), 0.5, UP - 0.3, 38, BACK, { bevel: 0, tint: f.glass })); for (let z = 38; z < BACK; z += 2) k.box("enamel", x - s * 0.2, 0, z, 0.22, UP - 0.3, 0.08, { solid: false, bevel: 0, tint: f.steel }); }
  seen(k, (g) => {
    for (let x = -W + 1; x < W; x += 2) site.glazed({ k: g, side: "z-", at: BACK - 0.2 }, x, 1.92, 0.5, UP - 0.3, luck([x, 0, BACK], 30), f.steel);
    for (const s of [-1, 1]) for (let z = 39; z < BACK; z += 2) site.glazed({ k: g, side: s > 0 ? "x-" : "x+", at: s * (W - 0.2) }, z, 1.92, 0.5, UP - 0.3, luck([s * W, 0, z], 30), f.steel);
  });
  const wall = (a: number, b: number, gaps: number[]) => k.wall("limewash", "x", 40.2, a, b, 0, UP - 0.3, 0.2, gaps.map((at) => ({ at, w: 1.9, h: 2.5 })), { tint: 0xe8ecec }); wall(-W + 0.3, -7, [-18.4]); wall(7, W - 0.3, [19.2]);
  // the firm's colours round the walls, and who's playing on Friday
  for (const [a, b] of [[-W + 0.4, -19.4], [-17.4, -7], [7, 18.2], [20.2, W - 0.4]] as const) k.slab("paint", a, b, 1.2, 1.5, 40.29, 40.32, { solid: false, bevel: 0, tint: f.net }); const crew: Face = { k, side: "z+", at: 40.31 }, lift: Face = { k, side: "z+", at: 44 }; signboard(crew, "NO HAT NO WORK", -13.6, 2.7, 0.34, { board: f.ink }); poster(crew, "orbit", 13.4, 2.45, 0.4); poster(lift, "dancing", -3.4, 1.7); poster(lift, "nobody", 3.6, 1.7); signboard(lift, "LIFT NOT WORKING", 0, 2.95, 0.24, { board: f.ink });
  pallet(k, [-17, 0, 51.6], 0.2, { load: "boxes" }); pallet(k, [-6.6, 0, 51.8], 1.5, { n: 5 }); pallet(k, [14.2, 0, 44.8], 0.1, { load: "sacks" }); item(k, "crates", 23.6, 0, 45.6, -Math.PI / 2); instead(k, () => { for (let i = 0; i < 6; i++) k.box("wood", -23.4 + i * 0.09, 0, 49.6, 0.05, 2.2, 1.1, { roll: -0.12, bevel: 0, solid: i === 3, tint: k.pick([0xd8a878, 0xc89868]) }); }, (g) => site.sheets(g, -23.4, 0, 49.6, luck([-23.4, 0, 49.6], 31)));
  item(k, "lockers", -12.4, 0, 40.4, 0); item(k, "bench", -10.4, 0, 40.4, 0); item(k, "lockers", 12.4, 0, 40.4, 0); item(k, "toolcart", 15, 0, 40.4, 0); k.prop("wooden_table_02", -4, 0, 48, 0.2); k.prop("plastic_monobloc_chair_01", -4.9, 0, 48.6, 2); k.prop("plastic_monobloc_chair_01", -3, 0, 47.4, -1); k.prop("CoffeeCart_01", -7.8, 0, 46.6, 1.57); pallet(k, [6, 0, 49.6], 0.1, { load: "boxes" }); pallet(k, [7.4, 0, 49.8], 0.1, { load: "bricks" }); pallet(k, [-21, 0, 43.4], 0, { load: "sacks" }); barrels(k, [20.8, 0, 51.6], 5); k.prop("sofa_02", 0, 0, 52.8, Math.PI); k.prop("WetFloorSign_01", 2.4, 0, 45.8, 0.6);
  for (const [x, z] of [[-19, 47], [-10, 50], [0, 48.6], [10, 47], [19, 48], [-15, 37.4], [14, 37.4]] as const) tubeLight(k, x, UP - 0.32, z, 1.6, "x", 0xfff6ea, 60);
  // the deck: stock, a skip, a mixer, hoses, somebody's lunch
  bars(k, -2.2, 0, 23, 5.6, "x"); bars(k, 20.6, 0, 33, 4.4, "x"); pallet(k, [-11.2, 0, 18.4], 0.15, { load: "bricks" }); pallet(k, [-11.1, 0, 19.7], 0, { load: "bricks" }); pallet(k, [6.4, 0, 32], 0.3, { load: "sacks" }); pallet(k, [16.8, 0, 18.4], 0.1, { load: "sacks" }); pallet(k, [-16.8, 0, 26.8], 1.5, { n: 6 }); sandbags(k, flat, [[-22.4, 31.6], [-22.4, 34]], 5); k.prop("concrete_cat_statue", plan.by(4, -4), CORE, 33.9, Math.PI); k.prop("portable_generator", 9.8, 0, 31.4, 0.4); k.prop("tool_cart", -9.8, 0, 32.2, 0.1); k.prop("hand_truck", -17.4, 0, 30.6, 0.6); k.prop("utility_box_02", 7.6, 0, 33.4, Math.PI); barrels(k, [-22.6, 0, 17.6], 3); k.prop("boombox", -3.94, 0.8, 47.96, 0.24); k.prop("football", 2, 0, 31.4, 0);
  // skip full of rubble
  for (const [x, z, w, d] of [[-13.6, 20.6, 0.08, 1.6]] as const) instead(k, () => { for (const e of [-1, 1]) { k.box("shipPaint", x + e * 1.3, 0, z, w, 1.05, d, { tint: f.box }); k.box("shipPaint", x, 0, z + e * 0.8, 2.6, 1.05, 0.08, { tint: f.box }); } k.box("rubble", x, 0, z, 2.5, 0.8, 1.5, { tint: 0xd8d0c4 }); }, (g) => site.skip(g, x, 0, z, f.box, luck([x, 0, z], 32)));
  // the core's roof: plant, and the tree they put up when a building tops out
  instead(k, () => { k.box("panel", -1.6, CORE, 40, 2.4, 1.5, 1.8, { tint: 0xd8dcd8 }); k.box("zinc", -1.6, CORE + 1.5, 40, 1.6, 0.12, 1.2, { tint: 0x5a6468 }); k.box("panel", 3.4, CORE, 36.6, 1.6, 1.0, 2.4, { tint: 0xc8d0cc }); }, (g) => site.plant(g, CORE, luck([-1.6, CORE, 40], 33), plan.by(0xd4d6cc, 0xb4c4c4))); pole(k, paint("enamel", 0xe8e4dc), [0.4, CORE, 43.2], [0.4, CORE + 6.5, 43.2], 0.06, true); k.drape([0.46, CORE + 6.4, 43.2], [0.46, CORE + 4.8, 43.2], [3.4, CORE + 4.7, 43.5], [3.4, CORE + 6.2, 43.5], 0.15, [f.net, 0xf4ece0, f.net], 3);
  // nets slung out under the edges
  for (let x = -W + 1; x < W - 3; x += 4.6) { if (Math.abs(x + 2.2) < 7 || Math.abs(Math.abs(x + 2.2) - SIDE) < 2.6) continue; instead(k, () => hung(k, [x, LOW - 0.6, EDGE], [x + 4.4, LOW - 0.6, EDGE], [x + 4.4, LOW + 0.2, EDGE - 1.7], [x, LOW + 0.2, EDGE - 1.7], 0.5, f.net), (g) => site.sling(g, x, x + 4.4, LOW, EDGE, f.net, luck([x, LOW, EDGE], 34))); for (const u of [x, x + 4.4]) beam(k, paint("enamel", 0x9aa4a8), [u, LOW - 0.7, EDGE], [u, LOW + 0.24, EDGE - 1.75], 0.05); }
  seen(k, (g) => marks(g));
}
/** What's only on the surface: how it was poured, who has been here, and what they wrote. */
function marks(g: Kit) {
  const f = firm(), wall = (side: Face["side"], at: number): Face => ({ k: g, side, at }), l = luck([0, 0, 40], 40), ink = plan.by(0xc0382c, 0x2a5ab0), grey = plan.by(0x8c8274, 0x74848a);
  // the core came up in lifts, and every shutter left its edges and its ties
  site.castMarks(wall("z-", 33), -7, 7, 0, CORE, [[2.35, 4.45, 0, 2.7], [-1.35, 1.35, UP + 0.7, UP + 2.55]], l, { tint: grey }); site.castMarks(wall("x+", 7), 33, 44, 0, CORE, [[39.45, 41.55, 0, 2.7], [37.35, 39.45, UP, UP + 2.7]], l, { tint: grey }); site.castMarks(wall("x-", -7), 33, 44, 0, CORE, [], l, { tint: grey }); site.castMarks(wall("z+", 44), -7, 7, 0, CORE, [[-1.05, 1.05, 0, 2.7], [0.45, 2.55, UP, UP + 2.7], [-6.4, -3.6, 0, 2.4]], l, { tint: grey });
  site.castMarks(wall("z-", 34), -W, W, LOW, -0.3, [], l, { wide: 3, high: 1.85, tint: 0x968b7c }); for (const u of [-20.4, 9.8]) site.words(wall("z-", 34), plan.by("LEVEL 23", "LEVEL 24"), u, LOW + 2.35, 0.008, 0.5, ink, l, 0.075);
  // numbers on the columns, and dents where the barrows go past
  if (plan.side > 0) for (const [x, z, y, n] of COLUMNS) { const side = z > 40 ? "z+" : "z-", F = wall(side, z + (side === "z+" ? 0.3 : -0.3)); site.words(F, n, x, y + 2.15, 0.005, 0.2, ink, l, 0.028); for (const h of [0.5, 1.35, 3]) site.tie(g, [x + l(-0.03, 0.03), y + h, F.at + (side === "z+" ? 0.004 : -0.004)], [0, 0, side === "z+" ? 1 : -1]); }
  else for (const [x, z, y, n] of COLUMNS) { const side = z > 40 ? "z+" : "z-", F = wall(side, z + (side === "z+" ? 0.3 : -0.3)); site.words(F, n, x, y + 2.15, 0.005, 0.2, 0xf0e4d0, l, 0.028); site.shoe(g, x, y, z, 0x8a4434); }
  // day joints across the floors, clear of the holes in them
  const line = (y: number, ...all: [number, number, number, number][]) => { for (const [a, c, b, d] of all) site.joint(g, [a, y + 0.004, c], [b, y + 0.004, d], 0x857f74); };
  line(0, [-15.5, EDGE + 0.4, -15.5, 40.1], [15.5, EDGE + 0.4, 15.5, 40.1], [-W, 29.2, -20.9, 29.2], [-19.1, 29.2, W, 29.2], [-7, EDGE, 7, EDGE], [-W, 48.8, W, 48.8], [-9, 44, -9, 53.7], [9, 44, 9, 53.7], [-4, 1.8, -4, EDGE], [-5, 7.4, 5, 7.4]);
  line(LOW, [-W, 22.5, -20.9, 22.5], [-19.1, 22.5, 7.7, 22.5], [9.5, 22.5, W, 22.5], [-15.5, EDGE + 0.3, -15.5, 34], [15.5, EDGE + 0.3, 15.5, 34], [-5, 7, 5, 7]); line(UP, [7.05, 44.3, W, 44.3], [-W, 39.8, -7.05, 39.8], [15.5, 35.2, 15.5, 53.8]);
  // setting out: crosses and what they mean, sprayed by whoever had the drawing
  for (const [x, y, z, t, a] of [[-12.4, 0, 16.6, "+0.00", 0], [4.6, 0, 18, "B4", 0.2], [13.6, 0, 20.6, "HOLE HERE", -0.1], [-4.8, 0, 30.9, "NOT HERE", 0], [-1.6, 0, 5.6, "MIND THE GAP", 0], [19.4, UP, 43, "D2", 0.3], [8.4, UP, 37.6, "LEVEL?", 0], [-9, LOW, 16.4, "DRAIN", 0.1], [12, LOW, 30.8, "A7", 0], [-2, 0, 45.8, "LIFT", 0]] as const) site.setOut(g, [x, y + 0.006, z], t, plan.by(0xd8482c, 0x2a7ab8), l, a);
  // the lobby: the lift nobody can use and a board to read while you don't
  site.lift(wall("z+", 44), -5.2, 0, l); site.board(wall("z+", 44), 5.5, 1.62, l, f.vest);
  // where the crew gets dressed
  site.pegs(wall("z+", 40.3), -15.7, 1.86, l, f.vest); site.castMarks(wall("z+", 40.3), -W + 0.3, -7, 0, UP - 0.3, [[-19.4, -17.4, 0, 2.6], [-17, -9.2, 0, 3.2]], l, { tint: 0x968b7c }); site.castMarks(wall("z+", 40.3), 7, W - 0.3, 0, UP - 0.3, [[18.2, 20.2, 0, 2.6], [11.4, 16.6, 0, 3.4]], l, { tint: 0x968b7c });
  // the site office and the workshop over it
  site.plans(wall("z+", 33.38), -4.9, 1.86, l, "WHICH WAY UP"); site.plans(wall("z+", 33.38), -1.1, 1.86, l, "TALLER"); site.rules(wall("x+", 0.87), 38.6, 1.6, f.vest); site.programme(wall("x-", 0.73), 38.8, UP + 1.72, l);
  site.wet(g, 1.9, LOW, 24.4, l); site.tree(g, 0.4, CORE + 2.5, 43.2, l, f.net); site.cab(g, plan.by("BIG JILL", "TINY"), f.crane); site.supper(g, [-4, 0.8, 48], l);
}
/** Where the numbered columns stand: x, z, the floor, and what's written on them. */
const COLUMNS = [...[-23.5, -15.5, -6.2, 6.2, 15.5, 23.5].flatMap((x, i) => [14.6, 22.5, 30].map((z, j) => [x, z, LOW, `${"ABCDEF"[i]}${j + 1}`] as const)), ...[-23.5, -15.5, -9, 9, 15.5, 23.5].flatMap((x, i) => [35.6, 44, 53.4].map((z, j) => [x, z, 0, `${"ABCDEF"[i]}${j + 4}`] as const))];
function middle(k: Kit) {
  city(k);
  // nobody leaves: well out over the drop, with a lid far over the cranes
  for (const s of [-1, 1]) { k.clip(Math.min(s * 33, s * 36), Math.max(s * 33, s * 36), -20, 31, -63, 63); k.clip(-36, 36, -20, 31, Math.min(s * 60, s * 63), Math.max(s * 60, s * 63)); } k.clip(-36, 36, 30, 31, -63, 63);
}

// ---------------------------------------------------------------- bots
function fights(core: Built) {
  const far = { marksman: true }; plan.guard(core.windows[1]!); plan.guard(core.doors[0]!.filter((s) => s.out[1] < 0));
  plan.line([-3, 33.3], [6, 33.3], CORE, [0, -1], 3, far); plan.row(UP, far, [-9, 37.2, -9, 35.8], [9.4, 37.2, 9.4, 35.8], [21.6, 37.2, 21.6, 35.8]);
  plan.row(UP, {}, [-15.6, 38, -17.2, 36.3], [18, 43, 17.8, 37]);
  plan.row(0, {}, [-8.4, 16.4, -8.4, 14.9], [8.4, 16.4, 8.4, 14.9], [-17, 16.4, -17, 14.9], [17, 16.4, 17, 14.9], [-3.4, 20.8, -3.6, 18.4], [3.4, 20.8, 3.6, 18.4], [-13.4, 22.2, -11.4, 21.8], [13, 25.4, 13, 24.7], [-22.8, 24, -22, 20], [21.4, 24, 21.2, 20.6], [-1, 29.8, 2.4, 29.6], [-2, 9.7, -2, 9.1]);
  plan.row(LOW, {}, [-19, 16.4, -19, 15], [10.6, 16.4, 10.6, 15], [-3, 7, -1, 6], [2.6, 11.2, 0.8, 10.6], [-12, 24.6, -5.8, 23.2], [15, 25, 12, 25.4], [-1, 23.4, 0.4, 22]);
}

const across = (l: V3[]): V3[] => [...l, ...l.map((p) => plan.twinOf(p)).reverse()];
const toppingout: MapPlan = {
  id: "toppingout", sound: { music: "rooftops", bed: "rooftops" },
  bounds: { min: [-32, -6, -59], max: [32, 18, 59] },
  ...lit("highNoon", 1.35, { fogDensity: 0.002, haze: 0.0014 }),
  wide: { cell: 0.5, roof: 13, reach: 1.1, snipers: 3 }, uniform: { enemy: 0xb83a2c, friend: 0x2f6f90 },
  lanes: plan.lanes(
    across([[0, 0, 50], [0, 0, 46], [9.6, 0, 42], [19, 0, 42], [19.2, 0, 37], [13.4, 0, 33.4], [8.6, 0, 29], [8.6, LOW, 28.6], [3.4, LOW, 25], [0, LOW, 15], [0, LOW, 3]]),
    [[-10, 0, 48], [-18.4, 0, 42], [-18.4, 0, 37], [-17.4, 0, 28], [-21.2, 0, 17], [-SIDE, 0, 13], [-SIDE, 0, 0], [-SIDE, 0, -13], [-21, 0, -18], [-21, 0, -30], [-14, 0, -36], [-19.2, 0, -39], [-19.2, 0, -42], [-10, 0, -48]],
    [[4, 0, 48], [0, 0, 45.4], [2.6, 0, 41.6], [-1, 0, 41.6], [-6, 0, 43.2], [-6, UP, 36.4], [-3, UP, 42], [-6, UP, 43.2], [-6, CORE, 36], [4, CORE, 39], [6, CORE, 41], [12.3, JIB, 41], [13, JIB, 38], [13, JIB, 10], [13, JIB, -10], [13, JIB, -22.4], [12.2, JIB, -27], [13.8, 8, -23.7], [12.2, UP, -30.5], [13, UP, -34], [15, UP, -36.6], [20, UP, -36], [20, 0, -28.4], [18, 0, -36.4], [18.4, 0, -42], [10, 0, -48]],
  ),
  spawns: plan.spawns([[-20, 0, 49], [-14, 0, 50], [-9, 0, 48.6], [2, 0, 50.4], [10, 0, 47.4], [14, 0, 50.4], [19, 0, 48], [-15, 0, 45.6]]),
  posts: plan.posts, menu: { pos: [19.4, 9.6, 33], look: [-4, 1.5, -16] },
  ambience: [{ cue: "wind", at: [0, 10, 0], radius: 45, gain: 0.7 }, { cue: "creak", at: [CRANE, 8, 0], radius: 18, gain: 0.7 }, { cue: "creak", at: [-CRANE, 8, 0], radius: 18, gain: 0.7 }, { cue: "traffic", at: [0, -6, 0], radius: 60, gain: 0.25 }],
  build: (k) => plan.build(k, half, middle),
};
export default toppingout;
