import type { Kit } from "../../kit";
import { building, hipRoof, STYLES, type Style } from "../../parts/buildings";
import { bell } from "../../parts/bells";
import { beam, IRON, on, paint, pole, STONE, type Dir, type Face } from "../../parts/forms";
import { instead, luck } from "../../parts/hand";
import { signboard, tubeLight } from "../../parts/inside";
import { mix, rgb } from "../../parts/mesh";
import type { Plan } from "../../parts/plan";
import { landing, rail, spread, stairs, wallLamp } from "../../parts/ways";
import { lathe } from "../goatpath/turn";
import { bank, crest, icicles, patch, snowGable, snowHip } from "../thinice/snow";

const DOCK = 1.2, H = 2.8, BRIDGE = DOCK + H * 2, TOP = DOCK + H * 4, X0 = -18.8, X1 = -12.2, R = 3.3;
const BRICK: Style = { ...STYLES.tenement, wall: paint("oldBrick", 0xf0c8b8), trim: paint("limewash", 0xf4ece0), inner: paint("limewash", 0xf0e4cc), floor: paint("floorTile", 0xf0e4d8), door: { kind: "panel", w: 1.5, h: 2.35, tint: 0x2f6a58 }, window: { ...STYLES.tenement.window, h: 1.4, sill: 0.95, every: 2.4 } };

/** Everything that stands on the halfway line: the clock tower, the rooms either side of it, the footbridge and the goods shed. */
export function station(k: Kit, plan: Plan) {
  // ---- the tower
  const st: Style = { ...BRICK, storey: H, thick: 0.4, quoins: true, crown: "cornice", roof: { kind: "flat", m: paint("snow") } };
  building(k, { x0: X0, x1: X1, z0: -R, z1: R, y: DOCK, floors: 4, style: st, doors: [["x+", 1.6], ["x-", -1.4], ["x+", 0, 2, { w: 1.6 }], ["z+", -14, 0, { bare: true }], ["z-", -14, 0, { bare: true }]], stairs: [{ side: "x-", from: -2.15, toward: "+", w: 1.2 }], head: "open", dress: ["office", "store", "empty", "empty"], blank: ["x-", "x+", ["z+", -30, 0], ["z-", -30, 0]] });
  // the clock, on all four sides, stopped at the minute the snow came
  const clock = (side: Dir, at: number, u: number) => { const f: Face = { k, side, at }, y = TOP - 1.45, r = 1.12; const sd = side[1] === "+" ? 1 : -1, X = side[0] === "x", turn = X ? { roll: (-Math.PI / 2) * sd } : { pitch: (Math.PI / 2) * sd }, put = (q: number, o: number, deep: number, tint: number) => k.cyl("limewash", X ? at + sd * o : u, y, X ? u : at + sd * o, q, q, deep, 32, { ...turn, solid: false, tint });
    put(r + 0.16, 0.02, 0.1, 0x2f4a44); put(r, 0.04, 0.12, 0xfaf4e4); for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2, l = i % 3 ? 0.12 : 0.24, q = r - 0.1 - l / 2; on(f, "enamel", u + Math.sin(a) * q, y + Math.cos(a) * q - (i % 3 === 0 && i % 6 === 0 ? l / 2 : 0.05), 0.17, i % 6 === 0 ? 0.07 : i % 3 === 0 ? l : 0.08, i % 6 === 0 ? l : i % 3 === 0 ? 0.07 : 0.1, 0.03, { tint: IRON }); }
    const g = X ? -sd : sd, hand = (a: number, l: number, w: number) => { const p = (q: number): [number, number, number] => (X ? [at + sd * 0.2, y + Math.cos(a) * q, u + g * Math.sin(a) * q] : [u + g * Math.sin(a) * q, y + Math.cos(a) * q, at + sd * 0.2]); beam(k, paint("enamel", IRON), p(-0.16), p(l), X ? 0.03 : w, X ? w : 0.03); beam(k, paint("enamel", IRON), p(-0.16), p(l), w, 0.03); }; hand((10.2 / 12) * Math.PI * 2, 0.55, 0.09); hand((12 / 60) * Math.PI * 2, 0.88, 0.06); };
  clock("x+", X1, 0); clock("x-", X0, 0); clock("z+", R, (X0 + X1) / 2); clock("z-", -R, (X0 + X1) / 2);
  // the belfry: four posts and a hat. Anybody up here is seen from both ends of the line
  for (const x of [X0 + 0.35, X1 - 0.35]) for (const z of [-R + 0.35, R - 0.35]) { k.box("oldBrick", x, TOP, z, 0.62, 2.7, 0.62, { bevel: 0.02, tint: 0xf0c8b8 }); k.box("limewash", x, TOP + 2.4, z, 0.76, 0.14, 0.76, { bevel: 0.03, tint: STONE }); } const roof = { x0: X0, x1: X1, z0: -R, z1: R, y: TOP + 2.8 }; hipRoof(k, { ...roof, m: paint("slate", 0xd0d8e4), wall: paint("oldBrick"), pitch: 0.75, over: 0.45 }); k.slab("wood", X0 + 0.1, X1 - 0.1, TOP + 2.62, TOP + 2.78, -R + 0.1, R - 0.1, { bevel: 0, tint: 0xc8a888 });
  snowHip(k, { ...roof, pitch: 0.75, over: 0.45 }); pole(k, paint("plating", IRON), [-15.5, TOP + 5.4, 0], [-15.5, TOP + 7.2, 0], 0.04); beam(k, paint("plating", 0xc89a3a), [-15.5, TOP + 6.8, -0.7], [-15.5, TOP + 6.8, 0.7], 0.03, 0.08);
  const B = TOP + 1.6; bell(k, { at: [-15.2, B, 0], outline: [[0.46, 0], [0.42, 0.06], [0.2, 0.55]], m: paint("paint", 0xc89a3a), seg: 18, solid: false, own: () => instead(k, () => { k.cyl("paint", -15.2, B + 0.05, 0, 0.42, 0.2, 0.5, 18, { solid: false, tint: 0xc89a3a }); k.cyl("paint", -15.2, B, 0, 0.46, 0.42, 0.06, 18, { solid: false, tint: 0xa87a2a }); }, (g) => { const c = rgb(0xc89a3a); lathe(g, "paint", [-15.2, B, 0], [[0, 0.46], [0.16, 0.44], [0.32, 0.1], [0.42, 0], [0.46, 0.015], [0.36, 0.14], [0.28, 0.33], [0.24, 0.46], [0.15, 0.54], [0, 0.56]], { seg: 20, tint: (_, j) => { const f = j < 3 ? 0.4 : j === 5 || j === 7 ? 0.8 : 1; return [c[0] * f, c[1] * f, c[2] * f]; } }); }), pivot: TOP + 2.2, yoke: [0, 1], toll: "chapel", weight: 0.7 }); beam(k, paint("wood", 0x9a7a5c), [-15.2, TOP + 2.25, -R + 0.5], [-15.2, TOP + 2.25, R - 0.5], 0.16, 0.2);
  signboard({ k, side: "x+", at: X1 }, "COLD HALT", 0, DOCK + 4.35, 0.62, { board: paint("wood", 0x2f4a58) });

  // ---- waiting room and tea room, with a canopy out over the platform
  for (const s of [1, -1] as const) {
    const [z0, z1] = s > 0 ? [R, 13.4] : [-13.4, -R], wing = { x0: -20, x1: -12.6, z0, z1 }; const b = building(k, { ...wing, y: DOCK, floors: 1, style: { ...BRICK, storey: 3.5, window: { ...BRICK.window, w: 1.4, h: 1.7 }, roof: { kind: "gable", m: paint("slate", 0xd0d8e4), pitch: 0.6, over: 0.2 } }, ridge: "z", doors: [["x+", s * 8.2, 0, { w: 1.7 }], ["x-", s * 9.8], [s > 0 ? "z+" : "z-", -16.4], [s > 0 ? "z-" : "z+", -14, 0, { bare: true }]], windows: [["x+", s * 11.4]], dress: [s > 0 ? "tavern" : "office"], lit: 0.5 });
    snowGable(k, { ...wing, y: DOCK + 3.5, pitch: 0.6, over: 0.2, ridge: "z" }); plan.guard(b.windows[0]!); plan.guard(b.doors[0]!.slice(0, 1));
    const hung = s > 0 ? "TEA ROOM" : "LOST AND FOUND", at = s * 6.4; for (const e of [-1, 1]) signboard({ k, side: e > 0 ? "z+" : "z-", at }, hung, -10.7, DOCK + 2.4, 0.22, { board: paint("wood", 0x2f6a58) }); for (const x of [-11.4, -10]) k.box("enamel", x, DOCK + 2.7, at, 0.03, 0.26, 0.03, { solid: false, bevel: 0 });
    canopy(k, s); signboard({ k, side: s > 0 ? "z+" : "z-", at: s * 13.4 }, s > 0 ? "WINTER ON THE LINE" : "ALL TRAINS LATE", -16.4, DOCK + 2.7, 0.3, { board: paint("limewash", 0xf4ead4), ink: 0x8c2018 });
    for (const z of [s * 30, s * 17]) { for (const e of [-1, 1]) k.box("wood", -12.03, DOCK, z + e * 1.7, 0.14, 2.5, 0.14, { tint: 0xf0e4cc, bevel: 0.02 }); signboard({ k, side: "x+", at: -11.95 }, "COLD HALT", z, DOCK + 1.7, 0.44, { board: paint("wood", 0x2f4a58) }); instead(k, () => k.slab("snow", -12, -11.8, DOCK + 2.45, DOCK + 2.55, z - 1.7, z + 1.7, { solid: false, bevel: 0.03 }), (g) => crest(g, luck([-11.9, DOCK, z], 72), (t) => [-11.9, DOCK + 2.445, z - 1.7 + 3.4 * t], 9, [1, 0, 0], 0.22, 0.1)); }
  }
  k.box("limewash", -9.2, DOCK, 0, 0.9, 0.95, 2.4, { tint: 0xc8a888, bevel: 0.04 }); for (let i = 0; i < 4; i++) k.sack("cloth", -9.2, DOCK + 0.93, -0.75 + i * 0.5, 0.7, 0.3, 0.45, 0.1, i % 2 ? 0xc8b48c : 0xa89a78);

  // ---- the footbridge, boarded to the waist
  const F = 1.25, a = X1 - 0.02, b = 10.4, tint = 0x3f5a58; k.slab("woodLight", a, b, BRIDGE - 0.1, BRIDGE + 0.014, -F, F, { bevel: 0, tint: 0xd0bca0 }); for (const x of spread(a + 0.6, b - 0.6, 1.2)) k.slab("rubber", x - 0.012, x + 0.012, BRIDGE, BRIDGE + 0.017, -F, F, { solid: false, bevel: 0, tint: 0x5a4a3c });
  for (const s of [-1, 1]) { k.slab("enamel", a, b, BRIDGE - 0.3, BRIDGE - 0.1, s * F - 0.07, s * F + 0.07, { solid: false, bevel: 0, tint }); const end = b - 1.7, from = -10.1; k.slab("siding", a, -11.5, BRIDGE, BRIDGE + 0.95, s * F - 0.05, s * F + 0.05, { bevel: 0, tint: 0xe8dcc0 }); k.slab("siding", from, end, BRIDGE, BRIDGE + 0.95, s * F - 0.05, s * F + 0.05, { bevel: 0, tint: 0xe8dcc0 }); k.slab("wood", from, end, BRIDGE + 0.95, BRIDGE + 1.05, s * F - 0.1, s * F + 0.1, { bevel: 0.02, tint: 0x8a5a40 }); instead(k, () => k.slab("snow", from + 0.5, end - 0.4, BRIDGE + 1.05, BRIDGE + 1.13, s * F - 0.08, s * F + 0.08, { solid: false, bevel: 0.03 }), (g) => crest(g, luck([from, BRIDGE, s * F], 72), (t) => [mix(from + 0.5, end - 0.4, t), BRIDGE + 1.045, s * F], 44, [0, 0, s], 0.18, 0.09)); for (const x of spread(from + 0.05, end, 2.6)) k.box("enamel", x, BRIDGE - 0.1, s * (F + 0.09), 0.1, 1.15, 0.07, { solid: false, bevel: 0, tint }); }
  rail(k, [b - 0.05, BRIDGE, -F], [b - 0.05, BRIDGE, F], "iron"); for (const x of [-7.6, 7.3]) for (const s of [-1, 1]) { k.box("enamel", x, DOCK, s * F, 0.2, BRIDGE - DOCK - 0.1, 0.2, { tint, bevel: 0.02 }); beam(k, paint("enamel", tint), [x, BRIDGE - 1.4, s * F], [x + (x < 0 ? 1.2 : -1.2), BRIDGE - 0.2, s * F], 0.1, 0.12); }
  for (const s of [-1, 1] as const) { stairs(k, b - 0.85, DOCK, s * (F + 7.8), s > 0 ? "z-" : "z+", 1.6, BRIDGE - DOCK, { kind: "iron", rails: [1, -1], run: 7.8 }); plan.post([-1, BRIDGE, -s * 0.2], [-1, BRIDGE, s * 0.7], { team: s > 0 ? 0 : 1, marksman: true }); plan.post([4, BRIDGE, -s * 0.2], [4, BRIDGE, s * 0.7], { team: s > 0 ? 0 : 1 }); plan.post([-15, TOP, -s * 1], [-14.2, TOP, s * 2.4], { team: s > 0 ? 0 : 1, marksman: true }); }
  shed(k, plan);
}

/** Iron and glass over the platform. Its top is a step from the trains. */
function canopy(k: Kit, s: 1 | -1) {
  const y = DOCK + 3.05, [z0, z1] = s > 0 ? [3.4, 20] : [-20, -3.4], x0 = -12.6, x1 = -7.3, t = 0x2f6a58; k.slab("zinc", x0, x1, y - 0.1, y, z0, z1, { bevel: 0, tint: 0xc8d0d4 }); k.slab("snow", x0 + 0.1, x1 - 0.5, y - 0.01, y + 0.02, z0 + 0.1, z1 - 0.1, { bevel: 0.01 });
  for (const z of spread(z0 + 0.6, z1 - 0.6, 4)) { k.cyl("enamel", -8.4, DOCK, z, 0.14, 0.1, y - DOCK - 0.1, 12, { tint: t }); k.cyl("enamel", -8.4, DOCK, z, 0.24, 0.18, 0.5, 12, { solid: false, tint: t }); beam(k, paint("enamel", t), [x0, y - 0.2, z], [x1, y - 0.2, z], 0.08, 0.2); for (const e of [-1, 1]) beam(k, paint("enamel", t), [-8.4, y - 0.95, z], [-8.4 + e * 0.85, y - 0.2, z], 0.06, 0.08); }
  for (let z = z0 + 0.13; z < z1; z += 0.26) k.box("siding", x1 + 0.02, y - 0.36 - (Math.round((z - z0) / 0.26) % 2) * 0.08, z, 0.04, 0.4, 0.23, { solid: false, bevel: 0, tint: 0xf0e4cc });
  for (const z of [s * 7, s * 15]) tubeLight(k, -10.4, y - 0.2, z, 1.4, "z", 0xffe0b0, 12); icicles({ k, side: "x+", at: x1 }, z0, z1, y - 0.36, 0.02, y - 0.36, 0.035); patch(k, -10, y + 0.01, s * 11, 1.6, 4);
  // and a stair from the top of it up to the footbridge
  stairs(k, -10.8, y + 0.02, s * 4.9, s > 0 ? "z-" : "z+", 1.2, BRIDGE - y - 0.02, { kind: "iron", rails: [s > 0 ? 1 : -1], run: 3.6 }); bank(k, [-9.8, s * 18.8], [-8.2, s * 18.4], y, 0.85, 1);
}

/** The goods shed: a long floor with three doors a side and a roof to run along. */
function shed(k: Kit, plan: Plan) {
  const s: Style = { ...STYLES.barn, wall: paint("siding", 0x9a4a3a), storey: 4.8, inner: paint("limewash", 0xf0e4cc), floor: paint("woodLight", 0xb8a488), roof: { kind: "gable", m: paint("slate", 0xd0d8e4), pitch: 0.5, over: 0.5, open: true }, window: { ...STYLES.barn.window, sill: 1.6 } }, r = { x0: 12, x1: 22, z0: -13, z1: 13 }, b = building(k, { ...r, y: DOCK, floors: 1, style: s, ridge: "z", doors: [["x-", -7], ["x-", 7], ["z-", 16.6], ["z+", 16.6], ["x+", 0, 0, { w: 2.2 }]], windows: [["x-", 0, 0, { sill: 0.95 }]], dress: [null] }); snowGable(k, { ...r, y: DOCK + 4.8, pitch: 0.5, over: 0.5, ridge: "z" });
  plan.guard(b.doors[0]!.slice(0, 2)); const crate = (x: number, z: number, w: number, h: number, d: number, y = DOCK, yaw = 0) => { k.box("woodLight", x, y, z, w, h, d, { yaw, tint: 0xd0ac80, bevel: 0.02 }); for (const e of [-1, 1]) for (const u of [0, h - 0.14]) k.box("wood", x + Math.sin(yaw) * e * (d / 2), y + u, z + Math.cos(yaw) * e * (d / 2), w + 0.04, 0.14, 0.05, { yaw, solid: false, bevel: 0, tint: 0xa88058 }); };
  for (const e of [-1, 1]) { crate(20.4, e * 8.4, 2, 1.9, 2.2); crate(20.6, e * 5.6, 1.5, 1.0, 1.6); crate(20.4, e * 8.6, 1.2, 0.9, 1.2, DOCK + 1.9, 0.2); crate(14.2, e * 2.6, 1.4, 1.1, 1.8); crate(18.2, e * 2.9, 1.8, 1.0, 1.2, DOCK, 0.12); crate(13.4, e * 11.4, 1.4, 1.3, 1.4); k.prop("hand_truck", 15.6, DOCK, e * 10.4, e); k.prop("barrel_03", 21.2, DOCK, e * 11.6, 0); k.prop("barrel_03", 20.4, DOCK, e * 11.9, 1); for (const z of [4, 10]) { k.lamp([17, DOCK + 4, e * z], 0xffd8b0, 60, 14); k.prop("hanging_industrial_lamp", 17, DOCK + 4.6, e * z, 0); } plan.post([18.4, DOCK, e * 4.6], [16.6, DOCK, e * 4.4], { team: e > 0 ? 0 : 1 }); plan.post([20.4, DOCK, e * 10.2], [18.6, DOCK, e * 9.6], { team: e > 0 ? 0 : 1 }); wallLamp({ k, side: "x-", at: 12 }, e * 10.4, DOCK + 3, 20); crate(10.9, e * 3.4, 1.2, 0.95, 1.5); }
  signboard({ k, side: "x-", at: 12 }, "GOODS - THIS WAY UP", 0, DOCK + 3.2, 0.34, { board: paint("wood", 0xf0e4cc), ink: 0x3a3028 }); landing(k, 22, 23.6, DOCK, -1.6, 1.6, { kind: "wood", legs: 0 }); stairs(k, 22.8, 0, 3.3, "z-", 1.4, DOCK, { kind: "open", hideStringerEnd: true, m: paint("woodLight", 0xd0bca0) }); stairs(k, 22.8, 0, -3.3, "z+", 1.4, DOCK, { kind: "open", hideStringerEnd: true, m: paint("woodLight", 0xd0bca0) });
}
