import type { Kit } from "../../kit";
import { building, STYLES, type Built, type Style } from "../../parts/buildings";
import { beam, paint, pole, solid, type V2, type V3 } from "../../parts/forms";
import { signboard } from "../../parts/inside";
import { ball, stick } from "../../parts/mesh";
import { instead, luck, seen } from "../../parts/hand";
import { place } from "../../parts/plan";
import { rail, stairs, takeoff } from "../../parts/ways";
import { anchor, bitts, capstan, cargo, hatch, hull, porthole, tally, torn } from "./ship";

/** The deck of the wreck, the floor of its holds, and where its bridge roof is. */
export const DECK = 6.4, HOLD = 0.55;
const RUST = 0xb87858, HULL = 0x4a5a62, LOW = 0xa8503c, WHITE = 0xf0ece0;
/** Half the outline, bow to break and break to stern: along x, and how far out the side is. */
const FORE: V2[] = [[-14, 0.25], [-11.6, 2], [-8, 4], [-3, 5.7], [3, 6.5], [15.2, 6.5]], AFT: V2[] = [[21, 6.5], [40, 6.5], [46, 5.6], [49.4, 3.6]];
/** Ladders between hold and deck, one in each half. */
const HATCH = { fore: [-1.6, 9.2] as V2, aft: [25.9, 34.9] as V2 };

/** Upright plate from `a` to `b`, painted in bands: weed and red lead below, grey above, rust where it likes. */
function plate(k: Kit, a: V2, b: V2) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = Math.atan2(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 3));
  const low: boolean[] = [], high: boolean[] = [], one = (list: boolean[], tint: number, plain: number) => (list.push(tint !== plain), tint);
  instead(k, () => { for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t, w = L / n + 0.03; for (const [y0, y1, tint] of [[-1.6, 0.9, LOW], [0.9, 3.7, one(low, k.pick([HULL, HULL, RUST]), HULL)], [3.7, DECK, one(high, k.pick([HULL, HULL, 0x5a666a]), HULL)]] as const) k.box("shipPaint", x, y0, z, 0.24, y1 - y0, w, { yaw, tint, bevel: 0 }); } }, (g) => hull(g, a, b, n, DECK, low, high));
  // strakes that run the length of the hull, and pale old paint on the inside so the holds aren't pitch black
  const out = Math.sign(a[1] + b[1]) || 1; for (const [y, h, tint] of [[3.62, 0.16, 0x3a464c], [DECK - 0.12, 0.2, WHITE], [0.84, 0.08, WHITE]] as const) beam(k, paint("shipPaint", tint), [a[0], y + h, a[1] + out * 0.15], [b[0], y + h, b[1] + out * 0.15], 0.1, h);
  if (Math.abs(a[1]) > 1.5) beam(k, paint("shipPaint", 0xd8d4c0), [a[0], 3.7, a[1] - out * 0.15], [b[0], 3.7, b[1] - out * 0.15], 0.05, DECK - 1.6);
}
/** Flat deck between two outlines, with a slot cut along one side for the ladder. */
function deck(k: Kit, line: V2[], y: number, slot: V2 | null, side: 1 | -1) {
  const wide = (x: number) => { for (let i = 1; i < line.length; i++) { const [p, q] = [line[i - 1]!, line[i]!]; if (x <= q[0]) return p[1] + ((q[1] - p[1]) * (x - p[0])) / (q[0] - p[0]); } return line.at(-1)![1]; }, xs = [...new Set([...line.map((p) => p[0]), ...(slot ?? [])])].sort((p, q) => p - q), m = paint("deckPaint", 0xc8b8a8);
  const piece = (x0: number, x1: number, a0: number, a1: number, b0: number, b1: number) => { const at = (h: number): V3[] => [[x0, h, a0], [x1, h, b0], [x1, h, b1], [x0, h, a1]], lo = at(y - 0.2), hi = at(y); solid(k, m, [lo, hi, ...lo.map((p, i) => [p, lo[(i + 1) % 4]!, hi[(i + 1) % 4]!, hi[i]!])]); };
  for (let i = 1; i < xs.length; i++) { const [x0, x1] = [xs[i - 1]!, xs[i]!], [w0, w1] = [wide(x0), wide(x1)]; if (!slot || x0 < slot[0] - 0.01 || x1 > slot[1] + 0.01) { piece(x0, x1, -w0, w0, -w1, w1); continue; } if (side > 0) { piece(x0, x1, -w0, 1.4, -w1, 1.4); piece(x0, x1, 3.2, w0, 3.2, w1); } else { piece(x0, x1, -1.4, w0, -1.4, w1); piece(x0, x1, -w0, -3.2, -w1, -3.2); } }
}

/** A freighter with its back broken over the bar. It lies across the lagoon, the same from both ends of the island. */
export function wreck(k: Kit): Built {
  for (const [line, slot, side] of [[FORE, HATCH.fore, 1], [AFT, HATCH.aft, -1]] as const) {
    for (const e of [1, -1]) for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1]!, line[i]!]; plate(k, [a[0], a[1] * e], [b[0], b[1] * e]); }
    deck(k, line, DECK, slot, side); deck(k, line.map(([x, w]): V2 => [x, Math.max(0.1, w - 0.1)]), HOLD, null, 1);
    // the ladder, and a rail round its hole
    const [s0, s1] = slot, up = side > 0 ? "x-" : "x+", foot = side > 0 ? s1 - 0.5 : s0 + 0.5, z = side * 2.3; stairs(k, foot, HOLD, z, up, 1.7, DECK - HOLD, { kind: "iron", rails: [1, -1] });
    for (const q of [1.4, 3.2]) rail(k, [s0, DECK, side * q], [s1, DECK, side * q]); const back = side > 0 ? s1 : s0; rail(k, [back, DECK, side * 1.4], [back, DECK, side * 3.2]);
    // ribs down the inside, bulwark along the top with gaps to shoot and climb through
    for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1]!, line[i]!], n = Math.round((b[0] - a[0]) / 1.9); for (let j = 0; j < n; j++) { const t = j / n, x = a[0] + (b[0] - a[0]) * t, w = a[1] + (b[1] - a[1]) * t; if (w < 1.6) continue; for (const e of [-1, 1]) { k.box("shipPaint", x, HOLD, e * (w - 0.22), 0.12, DECK - HOLD - 0.2, 0.22, { tint: RUST, bevel: 0, solid: false }); const gap = j % 5 === 3; if (gap) { const x1 = Math.min(b[0], x + (b[0] - a[0]) / n), w1 = a[1] + (b[1] - a[1]) * ((x1 - a[0]) / (b[0] - a[0])); for (const h of [0.5, 0.96]) k.cable([x, DECK + h, e * w], [x1, DECK + h, e * w1], 0.04, 0.02); } else { const x1 = Math.min(b[0], x + (b[0] - a[0]) / n), w1 = a[1] + (b[1] - a[1]) * ((x1 - a[0]) / (b[0] - a[0])); beam(k, paint("shipPaint", HULL), [x, DECK + 0.48, e * w], [x1, DECK + 0.48, e * w1], 0.14, 0.96, true); beam(k, paint("shipPaint", WHITE), [x, DECK + 1, e * w], [x1, DECK + 1, e * w1], 0.24, 0.07); seen(k, (g) => { const p: V3[] = [[x, DECK, e * (w - 0.42)], [x, DECK, e * (w - 0.06)], [x, DECK + 0.9, e * (w - 0.06)]], uv: V2[] = [[0, 0], [0.4, 0], [0.4, 0.9]]; g.poly("shipPaint", p, [-e, 0, 0], uv, 0x5f7078, false, false); g.poly("shipPaint", [...p].reverse(), [e, 0, 0], [...uv].reverse(), 0x5f7078, false, false); }); } } } }
  }
  for (const e of [-1, 1]) for (const [x, z0, z1] of [[49.4, 0, 3.6]] as const) plate(k, [x, z0 * e], [x, z1 * e]);
  // plates torn and bent along the break, and girders sticking out of it
  for (const [x, g] of [[15.2, 1], [21, -1]] as const) for (const e of [-1, 1]) for (let i = 0; i < 6; i++) { const y = 0.6 + i * 1.05, q = k.rand(0.35, 1.0), p: V3 = [x + g * q * 0.4, y, e * (6.5 + k.rand(-0.15, 0.2))], yaw = k.rand(-0.45, 0.45), roll = k.rand(-0.2, 0.2); instead(k, () => k.box("rust", ...p, q, 0.85, 0.1, { yaw, roll, solid: false, bevel: 0, tint: RUST }), (d) => torn(d, p, g, q * 1.15, yaw, roll)); }
  for (const [x, z, l] of [[15.2, -4.4, 1.4], [15.2, 4.8, 1.1], [21, 5, -1.3], [21, -4.7, -1.2]] as const) stick(k, "rust", [x, DECK - 0.35, z], [x + l, DECK - 1.1, z + 0.3], 0.16, 0.24, RUST); for (const [x, g] of [[15, 1], [21.2, -1]] as const) takeoff(k, [x, -1.3], [x, 1.3], DECK + 0.005 * g);
  // planks over half of the gap: a long step short of a bridge
  for (const z of [-0.95, -0.32, 0.32, 0.95]) k.box("woodLight", 16.6, DECK - 0.07, z, 3.2, 0.07, 0.56, { tint: k.pick([0xc8b090, 0xb8a080]), bevel: 0, draw: { min: [0.2, 0, 0] } }); takeoff(k, [18.1, -1.2], [18.1, 1.2], DECK);
  // cargo hatches, winches, a mast on each half
  for (const [x, w] of [[-5.4, 3.4], [30.4, 4.4]] as const) { k.slab("shipPaint", x - w / 2, x + w / 2, DECK, DECK + 0.92, x > 0 ? 0.6 : -1.9, x > 0 ? 3.6 : 1.1, { tint: 0x6a7a72, bevel: 0.03 }); instead(k, () => k.drape([x - w / 2, DECK + 0.96, x > 0 ? 0.5 : -2], [x + w / 2, DECK + 0.96, x > 0 ? 0.5 : -2], [x + w / 2, DECK + 0.96, x > 0 ? 3.7 : 1.2], [x - w / 2, DECK + 0.96, x > 0 ? 3.7 : 1.2], -0.05, [0x8a8a6a]), (g) => hatch(g, x - w / 2, x + w / 2, DECK, x > 0 ? 0.6 : -1.9, x > 0 ? 3.6 : 1.1)); }
  for (const [x, h] of [[-9.4, 9], [24.2, 11]] as const) { pole(k, paint("shipPaint", 0xd8b070), [x, DECK, x > 0 ? 4.4 : 0], [x, DECK + h, x > 0 ? 4.4 : 0], 0.22, true, 10); const z = x > 0 ? 4.4 : 0, top: V3 = [x, DECK + h - 0.4, z]; pole(k, paint("shipPaint", 0xd8b070), [x, DECK + 1.6, z], [x + 7.5, DECK + 4.6, z * 0.3], 0.12); k.cable(top, [x + 7.5, DECK + 4.6, z * 0.3], 0.02, 0.02); k.cable([x + 7.5, DECK + 4.6, z * 0.3], [x + 7.5, DECK + 1.4, z * 0.3], 0, 0.02); ball(k, "rust", [x + 7.5, DECK + 1.3, z * 0.3], 0.16, RUST); for (const e of [-1, 1]) k.cable(top, [x - 3, DECK + 0.9, e * (x > 0 ? 6.4 : 3.2)], 0.05, 0.016); }
  instead(k, () => k.cyl("shipPaint", -7.8, DECK, 2.2, 0.34, 0.34, 0.9, 12, { tint: 0x5a6a62 }), (g) => capstan(g, -7.8, DECK, 2.2));
  for (const e of [-1, 1]) {
    instead(k, () => k.box("plating", -11.7, 3.6, e * 1.95, 0.5, 1.5, 0.3, { tint: 0x5a5048, yaw: e * 0.6 }), (g) => place(g, { x: -11.7 - 0.589 * 0.13, y: 4.1, z: e * (1.93 + 0.808 * 0.13), yaw: e > 0 ? -0.63 : Math.PI + 0.63 }, () => anchor(g, luck([0, 0, 0], 6))));
    instead(k, () => k.box("wood", 6, HOLD, e * 4.6, 1.6, 1.1, 1.6, { tint: 0xb09070, yaw: e * 0.2 }), (g) => cargo(g, 6, HOLD, e * 4.6, e * 0.2, 1.6, 1.1, 1.6, 0xb89a74, e > 0 ? "SPARE" : "BOLTS"));
    seen(k, (g) => { for (const [x, z] of [[4.4, 6.0], [13.6, 6.0], [23.1, 6.0], [36.2, 6.0]] as const) bitts(g, x, DECK, e * z, 0); tally(g, 27.6, HOLD + 1.45, e * 6.318, e); });
  }
  for (const [x, z, s] of [[11.6, -3.6, 1.4], [2.2, -3.4, 1.2], [24.4, 3.6, 1.4], [34.2, 3.8, 1.2], [38.2, -3.4, 1.4]] as const) instead(k, () => k.box("woodLight", x, HOLD, z, s, s, s, { tint: 0xb89a74, yaw: x, bevel: 0.03 }), (g) => cargo(g, x, HOLD, z, x, s, s, s, 0xc0a07c, luck([x, 0, z], 3).pick(["TEA", "TINS", "SOAP", "HATS"])));
  // light falls through rust holes; a few lamps for the rest
  for (const x of [-2, 8.6, 27.6, 38]) { k.lamp([x, 3.4, 0], 0xffd0a0, 90, 16); k.cyl("lampAmber", x, DECK - 0.75, 0, 0.1, 0.12, 0.14, 8, { solid: false }); k.cyl("enamel", x, DECK - 0.62, 0, 0.16, 0.08, 0.42, 8, { solid: false, tint: 0x2b3036 }); }
  for (const e of [-1, 1]) { signboard({ k, side: e > 0 ? "z+" : "z-", at: e * 6.63 }, "SLOW GRACE", 8.6, 4.9, 0.95, { board: paint("shipPaint", HULL), ink: WHITE }); for (const x of [25, 28.2, 31.4, 36, 39.2]) instead(k, () => { k.cyl("enamel", x, 4.9, e * 6.6, 0.24, 0.24, 0.08, 12, { pitch: Math.PI / 2, solid: false, tint: 0xc8b070 }); k.cyl("rubber", x, 4.9, e * 6.64, 0.17, 0.17, 0.08, 12, { pitch: Math.PI / 2, solid: false }); }, (g) => porthole(g, x, 4.9, e * 6.625, e)); }
  // the bridge
  const st: Style = { ...STYLES.modern, wall: paint("shipPaint", WHITE), upper: paint("shipPaint", WHITE), trim: paint("shipPaint", 0xd8c8b0), frame: 0x4a5a5c, inner: paint("shipPaint", 0xd8dcc8), floor: paint("deckPaint", 0xb0a898), storey: 2.9, thick: 0.22, window: { kind: "modern", w: 1.3, h: 1.05, sill: 0.95, every: 2.8 }, door: { kind: "panel", w: 1.5, h: 2.1, tint: 0x5a7a74 }, roof: { kind: "flat", m: paint("deckPaint", 0xb0a898) } };
  const b = building(k, { x0: 37.4, x1: 47.4, y: DECK, z0: -4.5, z1: 4.5, floors: 2, style: st, doors: [["x-", 0], ["z+", 45.4], ["z-", 45.4]], windows: [["x-", -2.6, 1], ["x-", 2.6, 1], ["z+", 40.4, 1], ["z-", 40.4, 1]], stairs: [{ side: "x+", from: 3.55, toward: "-" }], head: "open", dress: ["barracks", "office"], gaps: [["x-", 0, 2.2], ["z+", 40, 1.8], ["z-", 40, 1.8]] }), top = b.y.at(-1)!;
  // painted panels under the roof, where you'd see the deck's own paint from below
  seen(k, (g) => { const h = top - 0.264; for (const [x0, x1, z0, z1] of [[37.62, 47.18, -4.28, -0.568], [37.62, 47.18, 2.85, 4.28], [37.62, 45.78, -0.568, 2.85]] as const) g.poly("limewash", [[x0, h, z0], [x1, h, z0], [x1, h, z1], [x0, h, z1]], [0, -1, 0], [[x0, z0], [x1, z0], [x1, z1], [x0, z1]], 0xe0e4d8, false, false); });
  // weather screens along both wings of the roof, so from up here you watch one shore at a time and only past their ends
  for (const e of [-1, 1]) { k.slab("shipPaint", 38.9, 43.6, top, top + 2.15, e * 3.95 - 0.06, e * 3.95 + 0.06, { tint: WHITE, bevel: 0.02 }); for (const x of [39.2, 41.2, 43.2]) { const stay = (d: Kit, u: number) => stick(d, "shipPaint", [u, top, e * 3], [u, top + 1.9, e * 3.85], 0.07, 0.07, 0xd8c8b0); instead(k, () => stay(k, x), (g) => stay(g, x === 41.2 ? 40.45 : x)); } k.prop("lifebuoy", 41.2, top + 0.7, e * 3.82, e > 0 ? Math.PI : 0); }
  k.cyl("shipPaint", 42.4, top, 0, 1.35, 1.2, 3.4, 18, { tint: 0xb84a38 }); instead(k, () => k.cyl("shipPaint", 42.4, top + 2.3, 0, 1.3, 1.26, 0.6, 18, { tint: WHITE, solid: false }), (g) => g.cyl("shipPaint", 42.4, top + 2.3, 0, 1.263, 1.236, 0.6, 18, { tint: WHITE, solid: false, caps: false })); k.cyl("rust", 42.4, top + 3.4, 0, 1.28, 0.08, 1.5, 18, { tint: 0x8a6a58 }); pole(k, paint("shipPaint", WHITE), [39.4, top, 3.4], [39.4, top + 6, 3.4], 0.08, true); stick(k, "enamel", [39.4, top + 5, 2.2], [39.4, top + 5, 4.6], 0.06, 0.06, 0xc8c8c0); k.cable([39.4, top + 5.9, 3.4], [24.2, DECK + 10.6, 4.4], 0.3, 0.012);
  return b;
}
/** Where bots fight from on it. Rows of [cover x, cover z, peek x, peek z] with the height they stand at. */
export const NESTS: [y: number, spots: [number, number, number, number][]][] = [[DECK, [[-5.4, 3.6, -4.4, 4.6], [9.6, 4.2, 10.4, 5.6], [24.2, 2.4, 26, 5.6], [33.8, 4.4, 32.6, 5.6], [2.4, 4.2, 1.6, 5.4]]], [HOLD, [[12.6, 5, 14.6, 4.2], [23.8, 5.2, 21.8, 3.6]]]];
