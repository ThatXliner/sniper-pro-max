import type { Kit, MapPlan, Taut } from "../kit";
import { shade } from "../steelwork";
import { building, STYLES, type Style } from "../parts/buildings";
import { around, beam, IRON, paint, pole, prism, unseen, type Paint, type Rect, type V2, type V3 } from "../parts/forms";
import { cable, hung } from "../parts/hung";
import { horizon, noise, smooth, stones, type Land } from "../parts/ground";
import { bush, pine } from "../parts/green";
import { signboard } from "../parts/inside";
import { loft } from "../parts/mesh";
import { lit } from "../parts/moods";
import { Plan } from "../parts/plan";
import { gantry, scaffold, tank } from "../parts/steel";
import { boxTruck, bus, car, excavator, fishingBoat, van } from "../parts/vehicles";
import { landing, rail, stairs, takeoff } from "../parts/ways";
import { barrels, barriers, bench, crates, fence, lampPost, level, pallet, stoneWall } from "../parts/yard";
import { tubes } from "../parts/lamps";
import { instead, lathe, luck, pare, seen, under as below } from "../parts/hand";
import { notice } from "../parts/street";
import { mark, strip } from "../parts/wear";
import { flat } from "../shapes";
import { arm, block, booth, buffer, saddle, soffit } from "./tollroad/toll";
import { band, bit, blot, fingers, gully, pane, parapet, rivets, ROPE, sockets, slat, stencil, thin, turned, without } from "./tollroad/steel";
import { chest, cooler, drum, gritBin, harnessBox, locker, spill, winchBox } from "./tollroad/stores";

/*
 * A suspension bridge on a morning when nobody can see the other end. Teams start behind the toll plazas and the halves mirror, but the paint doesn't:
 * the painters have got half way, so one tower is fresh green and the other still in red lead, with the crew's scaffold over the road where the colour changes.
 * Ways over: the road through the stopped traffic, a footpath outside each cable, the maintenance floor under the deck, and the main cables,
 * which you can run up from the anchor block to the top of a tower and down again to the middle.
 */
const plan = new Plan("mirror"), yard = level(0);
/** A sign that still reads the right way round on the mirrored side. */
function sign(f: Parameters<typeof signboard>[0], text: string, u: number, y: number, size: number, o: Parameters<typeof signboard>[5] = {}) {
  const put = () => signboard(f, text, u, y, size, o), back = plan.by(false, true); if (!back) put(); else if (f.side[0] === "z") plan.at({ x: 2 * u, flip: true }, put); else plan.at({ z: 2 * u, yaw: Math.PI, flip: true }, put);
}
const TZ = 76.4, TOP = 30, SAG = 2, CX = 12.5, HALF = 4.2, SHORE = 120, ANCHOR = 138, HIGH = 6; // towers, cables, where land starts, anchor blocks
const EDGE = 20, ROAD = 10.4, LOW = -6.5, GAL = 4.8, SEA = -46, END = 168, SIDE = 46; // footpath rail, kerb, the floor below, water, the ends of the map
const RED = 0xd0583a, GREEN = 0x4f8f84, own = () => plan.by(RED, GREEN), steel = (f = 1): Paint => paint("shipPaint", shade(own(), f));
/** Height of a cable's walkway: a curve between the towers, and a slacker one down to the anchor. */
function cableY(z: number) { const a = Math.abs(z), foot = TZ - HALF, back = TZ + HALF; if (a <= foot) return SAG + (TOP - SAG) * (a / foot) ** 2; if (a < back) return TOP; const t = (a - back) / (ANCHOR - back); return TOP + (HIGH - TOP) * t - 4 * 3 * t * (1 - t); }

// ---------------------------------------------------------------- the deck
const HOLES: Rect[] = [[3.6, 5.4, 22, 31.4], [-5.4, -3.6, 104, 113.4]];
function deck(k: Kit) {
  for (const [a, b, c, d] of around([-ROAD - 0.3, ROAD + 0.3, 0, SHORE + 0.4], HOLES)) { k.slab("asphalt", a, b, -0.12, 0, c, d, { bevel: 0, tint: 0xd0d0d4 }); k.slab("plating", a, b, -0.5, -0.12, c, d, { bevel: 0, tint: 0xa0a8a8 }); }
  for (const s of [-1, 1]) {
    // kerb, cable strip, footpath, rail
    k.slab("concrete", s * (ROAD + 0.3), s * 14.4, -0.5, 0.14, 0, SHORE + 0.4, { bevel: 0.02, tint: 0xd8d4cc }); k.slab("slab", s * 14.4, s * EDGE, -0.5, 0.14, 0, SHORE + 0.4, { bevel: 0.02, tint: 0xe0dcd4 }); k.slab(steel().surf, s * EDGE, s * (EDGE + 0.3), -0.9, 0.2, 0, SHORE + 0.4, { bevel: 0, tint: own() });
    for (let z = 0; z < SHORE; z += 8) { parapet(k, s, s * (EDGE - 0.08), 0.14, z, 8, own()); const brace = () => { k.box(steel().surf, s * (EDGE - 0.08), 0.1, z, 0.24, 1.5, 0.24, { tint: own(), bevel: 0.03 }); pare(k, () => beam(k, steel(0.9), [s * 11, -5.46, z], [s * EDGE, -0.7, z], 0.2, 0.3), (x) => Math.abs(x) > 0.8); }; if (z === 0 && plan.side < 0) unseen(k, brace); else brace(); }
    // the stiffening truss, which you look out through from below
    for (const y of [-0.7, LOW - 0.7]) beam(k, steel(), [s * 11, y, 0], [s * 11, y, SHORE], 0.5, 0.6, true); for (let z = 0; z < SHORE; z += 8) { const upright = () => pare(k, () => beam(k, steel(0.95), [s * 11, -0.9, z], [s * 11, LOW - 0.8, z], 0.35, 0.35, true), (_x, y) => Math.abs(y) > 0.9); if (z === 0 && plan.side < 0) unseen(k, upright); else upright(); const q = (z / 8) % 2; pare(k, () => beam(k, steel(0.95), [s * 11, q ? -0.9 : LOW - 0.7, z], [s * 11, q ? LOW - 0.7 : -0.9, z + 8], 0.3, 0.3), (_x, _y, n) => Math.abs(n) > 0.7); }
    pare(k, () => { for (let z = 1.5; z < SHORE; z += 5) if (HOLES.every(([a, b, c, d]) => s * 4 < a || s * 4 > b || z + 2.4 < c || z > d)) k.slab("limewash", s * 4.0 - 0.07, s * 4.0 + 0.07, 0, 0.008, z, z + 2.4, { solid: false, bevel: 0, tint: 0xe0dcd4 }); k.slab("limewash", s * (ROAD - 0.4) - 0.06, s * (ROAD - 0.4) + 0.06, 0, 0.008, 0, SHORE, { solid: false, bevel: 0, tint: 0xe0dcd4 }); }, (_x, y) => y < 0.9);
  }
  for (let z = plan.side > 0 ? 4 : 12; z < SHORE; z += 8) pare(k, () => { beam(k, steel(0.9), [-11, -0.85, z - 4], [z === 116 ? HOLES[1]![0] : 11, -0.85, z - 4], 0.4, 0.7); if (z === 116) beam(k, steel(0.9), [HOLES[1]![1], -0.85, z - 4], [11, -0.85, z - 4], 0.4, 0.7); beam(k, steel(0.9), [-11, LOW - 0.75, z - 4], [11, LOW - 0.75, z - 4], 0.4, 0.5); }, (x) => Math.abs(x) > 0.9 && z !== 116); for (let z = 16; z < SHORE; z += 24) instead(k, () => k.slab("plating", -ROAD, ROAD, 0, 0.012, z - 0.25, z + 0.25, { solid: false, bevel: 0, tint: 0x888c8c }), (g) => { const [a, b, c, d] = HOLES[1]!; if (z > c && z < d) { fingers(g, -ROAD, a - 0.12, z, 0.006); fingers(g, b + 0.12, ROAD, z, 0.006); } else fingers(g, -ROAD, ROAD, z, 0.006); }); mended(k);
  // what's left of the wall up the middle: enough to run along, first one side of you and then the other
  for (const [x, a, b] of [[1, 9, 20], [-1, 34, 42], [1, 46, 52], [-1, 56, 66], [1, 88, 100]] as const) barriers(k, yard, [[x, a], [x, b]], "concrete");
  // roadworks round the way down
  HOLES.forEach(([a, b, c, d], i) => { for (const x of [a, b]) rail(k, [x + (x === a ? -0.06 : 0.06), 0, c], [x + (x === a ? -0.06 : 0.06), 0, d], "iron", 0xe8b43c); rail(k, [a - 0.06, 0, c], [b + 0.06, 0, c], "iron", 0xe8b43c); const x = (a + b) / 2; stairs(k, x, LOW, d - 9.23, "z+", 1.6, -LOW, { kind: "iron", rails: [1, -1], tint: 0xe8b43c }); const s = Math.sign(x); bouncer(k, x - s * 0.2 - 1, x - s * 0.2 + 1.1, c - 1.6); sign({ k, side: "z-", at: c - 0.1 }, "MIND THE HOLE", x, 0.35, 0.16, { board: paint("wood", 0xe0903a) }); if (!i) { pallet(k, [7.6, 0, 26], 0.2, { load: "bricks" }); barrels(k, [8, 0, 29], 3); } });
}
/** What's in the painters' lockers, by how far along they stand, and what's written round the back. */
const STORES: [number, string, string][] = [[9, "BRUSHES", "7"], [19, "ROPE", "KEEP DRY"], [37, "RED", "NOT GREEN"], [47, "OVERALLS", "12"], [58, "BOLTS", "SPARE BOLTS"], [68, "GREEN", "NOT RED"], [84, "LUNCH", "3"], [94, "NETS", "MIND BACKS"]];
/** The floor under the road: grating, pipes, the painters' stores and one long view. */
function under(k: Kit) {
  k.slab("plating", -GAL, GAL, LOW - 0.1, LOW, 0, SHORE - 4, { bevel: 0, tint: 0xc8ccc8, draw: { min: [0, 0.01, 0] } }); for (const s of [-1, 1]) { const foot = HOLES[s > 0 ? 0 : 1]![2]; for (const [a, b] of [[0, foot + 0.1], [foot + 1.8, SHORE - 4]] as V2[]) rail(k, [s * (GAL - 0.06), LOW, a], [s * (GAL - 0.06), LOW, b], "iron", own()); k.box(steel().surf, s * GAL, LOW - 0.2 - 0.4 / 2, (SHORE - 4) / 2, 0.24, 0.4, SHORE - 4, { bevel: 0, tint: own(), solid: false, draw: { max: [0, -0.035, 0] } }); main(k, s); for (let z = 4; z < SHORE - 4; z += 8) { beam(k, steel(0.9), [s * GAL, LOW - 0.2, z], [s * 11, LOW - 0.6, z], 0.16, 0.24); if (z !== foot + 6 && z !== foot + 4) pare(k, () => beam(k, steel(0.9), [s * (GAL - 0.06), LOW, z], [s * (GAL - 0.06), -0.6, z], 0.12, 0.12, true), (_x, y) => Math.abs(y) > 0.9); } }
  k.wall("concrete", "x", SHORE - 3.9, -14, 14, LOW - 4, -0.5, 0.6, [], { tint: 0xd0ccc4 }); bulkhead(k);
  // cover down here is short and comes in steps, first one side and then the other
  for (const [x, z, w, d, h, t] of [[-2.8, 9, 2.6, 1.4, 1.9, 0x6a8a8a], [2.6, 19, 2.8, 1.2, 1.05, 0xc89a40], [-2.6, 37, 3, 1.4, 2.0, 0x8a5a44], [2.9, 47, 2.4, 1.4, 1.9, 0x6a8a8a], [-2.4, 58, 3, 1.2, 1.05, 0xc89a40], [2.6, 68, 2.8, 1.4, 2.0, 0x5a7a9a], [-2.7, 84, 2.8, 1.4, 1.9, 0x8a5a44], [2.4, 94, 3, 1.2, 1.05, 0xc89a40]] as const) { unseen(k, () => k.box("shutter", x, LOW, z, w, h, d, { tint: t })); const n = STORES.findIndex((q) => q[0] === z), [, name, back] = STORES[n]!; (h > 1.5 ? locker : chest)(k, [x, LOW, z], n % 2 ? Math.PI : 0, { w, h, d, tint: t, label: name, back, ink: h > 1.5 ? 0xece4d0 : 0x2a2622 }); }
  crates(k, [3.2, LOW, 32], 0.2, 4); barrels(k, [-3.4, LOW, 50], 5); barrels(k, [3.4, LOW, 80], 4); pallet(k, [-3.2, LOW, 72], 0.1, { load: "boxes" }); crates(k, [3, LOW, 104], 1.2, 4); k.prop("tool_cart", -3.6, LOW, 25, 1.4); k.prop("portable_generator", 3.4, LOW, 58, 0.3);
  for (let z = 4; z < SHORE - 6; z += 8) { instead(k, () => { k.box("enamel", 0, -1.0, z, 0.4, 0.14, 1.8, { solid: false, tint: IRON }); k.box("lampAmber", 0, -1.05, z, 0.28, 0.05, 1.6, { solid: false, bevel: 0 }); }, (g) => { pare(g, () => bit(g, "enamel", 0, -1.02, z, 0.42, 0.1, 1.9, 0x5a5e5a, { bevel: 0.02 }), (_x, y) => y > 0.9); tubes(g, 0, -1.1, z, 0.3, 0.09, 1.7); }); k.lamp([0, -2.4, z], 0xffd0a0, 46, 13); }
}

// ---------------------------------------------------------------- towers and cables
function tower(k: Kit) {
  const L = 3.95, W = 1.9, T = 0.3, H = 3, run = H * 1.42, a = TZ - run / 2, b = TZ + run / 2, near = a - 0.75, far = b + 0.75, s = steel(), trim = steel(0.82);
  for (const g of [-1, 1]) {
    const x = g * CX, x0 = x - W, x1 = x + W, inner = -g;
    // down to the water
    for (const [w, d, y0, y1, m] of [[W * 2 + 0.8, L * 2 + 0.8, SEA + 8, -0.5, s], [W * 2 + 5, L * 2 + 6, SEA - 2, SEA + 8, paint("concrete", 0xc8c4bc)]] as const) k.box(m.surf, x, y0, TZ, w, y1 - y0, d, { tint: m.tint, bevel: 0.15 }); k.slab("tread", x0, x1, -0.5, 0.15, TZ - L, TZ + L, { bevel: 0 }); for (const p of [-1, 1]) for (const q of [-1, 1]) pare(k, () => k.slab(trim.surf, x + p * W - 0.25, x + p * W + 0.25, 0.15, TOP - 0.6, TZ + q * L - 0.25, TZ + q * L + 0.25, { tint: trim.tint, bevel: 0.03, solid: false }), below); legs(k, x, W, L, trim.tint);
    for (let i = 0; i < TOP / H; i++) {
      const y = 0.15 + i * H - (i ? 0.15 : 0), y1 = (i + 1) * H - (i === TOP / H - 1 ? 0.6 : 0), up = i % 2 === 0, hole = { h: 1.5, sill: i ? 1.0 : 0.95 }, level = i * H;
      for (const e of [-1, 1] as const) { const door = e === inner && (level === 12 || level === 21) ? [{ at: level === 12 ? near : far, w: 1.5, h: 2.3 }] : !i ? [{ at: near, w: 1.5, h: 2.3 }] : []; const open = door.length ? [...door, { at: door[0]!.at < TZ ? TZ + 1.6 : TZ - 1.6, w: 3, ...hole }] : [{ at: TZ, w: 5.6, ...hole }]; k.wall(s.surf, "z", x + e * (W - T / 2), TZ - L, TZ + L, y, y1, T, open, { tint: s.tint }); k.wall(s.surf, "x", TZ + e * (L - T / 2), x0 + T, x1 - T, y, y1, T, [{ at: x, w: 2, ...hole }], { tint: s.tint }); }
       for (const e of [-1, 1]) { k.box(trim.surf, x + e * (W + 0.02), y1 - 0.3, TZ, 0.16, 0.3, L * 2, { tint: trim.tint, solid: false, bevel: 0 }); k.box(trim.surf, x, y1 - 0.3, TZ + e * (L + 0.02), W * 2, 0.3, 0.16, { tint: trim.tint, solid: false, bevel: 0 }); }
      stairs(k, x + (up ? -0.8 : 0.8), i ? level : 0.15, up ? a : b, up ? "z+" : "z-", 1.4, i ? H : H - 0.15, { kind: "iron", rails: [1, -1], tint: 0xd8d8cc, run }); if (i < TOP / H - 1) landing(k, x0 + T, x1 - T, y1, up ? b : TZ - L + T, up ? TZ + L - T : a, { tint: 0xd8d8cc });
      if (i % 3 === 1) { tubes(k, x, level + 2.7, TZ + (up ? 1 : -1) * 3.4, 0.5, 0.06, 0.2); k.lamp([x, level + 1.7, TZ], 0xffd0a0, 8, 7); } if (i < TOP / H - 1) { const e = up ? 1 : -1; seen(k, (q) => { const l = luck([x, y1, TZ], 41); stencil(q, l, `${i + 1}`, [x + e * g * 1.28, y1 + 1.7, TZ + e * (L - T)], [0, -e], 0.42, 0xe8e0cc); if (l.one(4)) notice(q, l, [x - e * g * 1.27, y1 + 1.6, TZ + e * (L - T - 0.03)], e > 0 ? Math.PI : 0, l.pick(["LIFT BROKEN", "MIND PAINT", "NO RUNNING", "WET SINCE MAY", "KEEP GOING"]), 0.52); }); }
    }
  }
  // galleries from leg to leg
  for (const y of [12, 21]) { const w = CX - W, o = w + T; k.slab("plating", -o, o, y - 0.1, y, TZ - 3.95, TZ + 3.95, { bevel: 0, draw: { min: [-0.035, 0, 0], max: [0.035, 0.018, 0] } }); k.slab(s.surf, -w, w, y - 2, y - 0.1, TZ - 3.95, TZ + 3.95, { bevel: 0.05, tint: s.tint }); for (const e of [-1, 1]) { const z = TZ + e * 3.85; for (const [p, q] of [[-w, -7], [-4.6, 4.6], [7, w]] as V2[]) k.slab(s.surf, p, q, y, y + 0.95, z - 0.1, z + 0.1, { bevel: 0.02, tint: shade(s.tint, 1.05) }); for (const [p, q] of [[-7, -4.6], [4.6, 7]] as V2[]) rail(k, [p, y, z], [q, y, z], "iron", own()); for (let x = -9; x <= 9; x += 3) k.slab(trim.surf, x - 0.12, x + 0.12, y - 1.95, y - 0.15, z + e * 0.1, z + e * 0.2, { bevel: 0, solid: false, tint: trim.tint }); for (const g of [-1, 1]) prism(k, s, "z", z - 0.5 * (e + 1) * 0.7, z + 0.5 * (1 - e) * 0.7, [[g * w, y - 2], [g * (w - 3.4), y - 2], [g * w, y - 5.4]]); }
    unseen(k, () => k.box("shutter", -1.6 + (y === 12 ? 0 : 3.2), y, TZ, 1.6, 1.9, 1.8, { tint: 0xd8d8cc })); winchBox(k, [-1.6 + (y === 12 ? 0 : 3.2), y, TZ], y === 12 ? Math.PI / 2 : -Math.PI / 2, 0xc8c8b8, y === 12 ? "HOIST" : "TOP HOIST"); }
  // the top
  const x1 = 15.4, hole: Rect[] = [-1, 1].map((g): Rect => [g * CX + 0.1, g * CX + 1.5, a, b - 0.2]); for (const [p, q, c, d] of around([-x1, x1, TZ - HALF, TZ + HALF], hole)) { k.slab("plating", p, q, TOP - 0.1, TOP, c, d, { bevel: 0 }); k.slab(s.surf, p, q, TOP - 0.6, TOP - 0.1, c, d, { bevel: 0, tint: s.tint }); } for (const g of [-1, 1]) { const [p, q, c, d] = hole[(g + 1) / 2]!; for (const x of [p, q]) rail(k, [x, TOP, c + 0.1], [x, TOP, d], "iron", 0xd8d8cc); rail(k, [p, TOP, d], [q, TOP, d], "iron", 0xd8d8cc); }
  k.slab(s.surf, -CX + W, CX - W, TOP - 2.6, TOP - 0.6, TZ - 3, TZ + 3, { tint: s.tint, bevel: 0.05 }); for (const e of [-1, 1]) { const z = TZ + e * (HALF - 0.12); for (const [p, q] of [[-x1, -13.6], [-11.4, -5.5], [-2.6, 2.6], [5.5, 11.4], [13.6, x1]] as V2[]) k.slab(s.surf, p, q, TOP, TOP + 0.95, z - 0.12, z + 0.12, { tint: s.tint, bevel: 0.02 }); for (const [p, q] of [[-5.5, -2.6], [2.6, 5.5]] as V2[]) rail(k, [p, TOP, z], [q, TOP, z], "iron", own()); k.slab(s.surf, e * (x1 - 0.12) - 0.12, e * (x1 - 0.12) + 0.12, TOP, TOP + 0.95, TZ - HALF, TZ + HALF, { tint: s.tint, bevel: 0.02 }); }
  // the machine house, the lamp on its roof and a flag
  k.box(s.surf, 0, TOP, TZ, 4.6, 2.5, 3, { tint: shade(own(), 1.08), bevel: 0.05 }); k.box("zinc", 0, TOP + 2.5, TZ, 5, 0.14, 3.4, { tint: 0xd8dcd8, bevel: 0.02 }); for (const e of [-1, 1]) k.box("pane", e * 1.2, TOP + 1.1, TZ, 0.9, 0.8, 3.04, { solid: false, bevel: 0 }); pole(k, paint("enamel", 0xe8e4d8), [0, TOP + 2.6, TZ], [0, TOP + 9, TZ], 0.07, true); k.drape([0.08, TOP + 8.8, TZ], [0.08, TOP + 6.9, TZ], [3.4, TOP + 6.7, TZ + 0.5], [3.4, TOP + 8.6, TZ + 0.5], 0.14, plan.by([RED, 0xf4ece0, RED], [GREEN, 0xf4ece0, GREEN]), 3); unseen(k, () => k.box("lampAmber", 1.8, TOP + 2.64, TZ, 0.4, 0.5, 0.4, { solid: false })); motorRoom(k);
  for (const g of [-1, 1]) { unseen(k, () => k.box("shutter", g * 8, TOP, TZ + g * 1.2, 1.8, 1.1, 1, { tint: 0xd8d8cc })); chest(k, [g * 8, TOP, TZ + g * 1.2], g > 0 ? Math.PI : 0, { w: 1.8, h: 1.1, d: 1, tint: g > 0 ? 0xb8b49c : 0x5a7a9a, label: g > 0 ? "FLAGS" : "LIFE VESTS", back: "TOP", ink: g > 0 ? 0x2a2622 : 0xece4d0 }); lampPost(k, [g * 9.4, 0.0, TZ - 5.2], g > 0 ? -Math.PI / 2 : Math.PI / 2, { h: 7, on: true }); }
}
/** A striped barrier across the road. Hit, it bounces from one leg to the other, by no more than hides where the round really stopped. */
const bouncer = (k: Kit, x0: number, x1: number, z: number) => hung(k, [(x0 + x1) / 2, 0, z], () => barriers(k, yard, [[x0, z], [x1, z]], "striped"), { rocks: true, yoke: [0, 1], solid: true, under: 0.06, most: 0.08, weight: 1.5, beat: 15, dies: 0.16, cry: ["hit_wood", 0.7] });
/** How the cables quiver when they're hit, and how the pairs of ropes that hang from them do. A knock takes just over a second from the middle to a tower. */
const CABLE: Taut = { fast: 60, most: 0.1, beat: 23, rings: 0.28, far: 50, cry: ["cable_twang", 1.6] }, HANGER = { fast: 45, most: 0.13, rings: 0.3, far: 40 };
/** The hand lines on both sides of a stretch of the walk, and the posts at its start. */
const handline = (k: Kit, x: number, z0: number, z1: number) => { const [y0, y1] = [cableY(z0), cableY(z1)]; for (const e of [-0.8, 0.8]) { beam(k, paint("rubber", 0xd8d0c0), [x + e, y0 + 0.95, z0], [x + e, y1 + 0.95, z1], 0.03); k.box("enamel", x + e, y0 - 0.06, z0, 0.04, 1.02, 0.04, { solid: false, bevel: 0, tint: 0xd8d8cc }); } };
/** What there is to see of one cable from `from` to `to`, all of which quivers when any of it is hit: the tube, the hand lines, the clamps and the ropes that hold the road up. The walk on top is for feet, so that stays put. */
function rope(k: Kit, x: number, from: number, to: number, own: (z: number) => number) {
  const n = from < 0 ? Math.round(to / 3) * 2 : Math.round((to - from) / 3), N = 16, pts = Array.from({ length: n + 1 }, (_, i): V3 => { const z = from + ((to - from) * i) / n; return [x, cableY(z) - ROPE - 0.1, z]; }), far = pts.reduce<number[]>((a, p, i) => [...a, i ? a[i - 1]! + Math.hypot(p[1] - pts[i - 1]![1], p[2] - pts[i - 1]![2]) : 0], []);
  // round, with the way each corner faces shared by the stretches either side, so nobody sees where they join
  const way = (i: number, a: number): V3 => { const [, y0, z0] = pts[Math.max(0, i - 1)]!, [, y1, z1] = pts[Math.min(n, i + 1)]!, L = Math.hypot(y1 - y0, z1 - z0), [c, s] = [(z1 - z0) / L, (y1 - y0) / L], m = Math.hypot(Math.cos(a) * c, Math.sin(a) * c, Math.sin(a) * s); return [(Math.cos(a) * c) / m, (Math.sin(a) * c) / m, (-Math.sin(a) * s) / m]; };
  const on = cable(k, pts, (_p, i) => !i || i === n, (a, b, i) => seen(k, (q) => {
    const at = ([, y, z]: V3, t: number): V3 => [x + Math.cos(t) * ROPE, y + Math.sin(t) * ROPE, z], tint = shade(own((a[2] + b[2]) / 2), 1.05);
    for (let j = 0; j < N; j++) { const [u, v] = [(j / N) * 6.28318, ((j + 1) / N) * 6.28318]; q.poly("shipPaint", [at(a, u), at(b, u), at(b, v), at(a, v)].reverse(), [way(i, u), way(i + 1, u), way(i + 1, v), way(i, v)].reverse(), ([[u, far[i]!], [u, far[i + 1]!], [v, far[i + 1]!], [v, far[i]!]] as V2[]).map(([s, t]): V2 => [s * ROPE, t]).reverse(), tint, false, false); }
    if (from < 0 && a[2] * b[2] === 0) meeting(q, Math.sign(x), Math.sign(a[2] + b[2]));
  }), { taut: CABLE, under: 0.3 });
  for (let i = 0; i < n; i++) { const [a, b] = [pts[i]!, pts[i + 1]!]; hung(k, a, () => seen(k, (q) => pare(q, () => handline(q, x, a[2], b[2]), (_x, ny, nz) => Math.abs(nz) > 0.76 && Math.abs(ny) > 0.02)), { most: 0, strung: { ...on(a), to: on(b).from, way: [0, b[1] - a[1], b[2] - a[2]] } }); }
  for (let z = Math.ceil(from / 8) * 8; z < Math.min(to, SHORE); z += 8) {
    const c = cableY(z) - ROPE - 0.1, foot = 0.6, top = c - ROPE - 0.1; if (cableY(z) - 0.9 < 1.2) continue; hung(k, [x, c, z], () => seen(k, (q) => band(q, [x, c, z], Math.atan2(cableY(z + 0.5) - cableY(z - 0.5), 1), shade(own(z), 0.84))), { most: 0, strung: on([x, c, z]) });
    // a long rope quivers in as many halves as fit, about six metres each, and a short one all in one
    const L = top - foot, m = Math.max(4, Math.round(L / 1.5)), beat = (Math.max(1, Math.round(L / 6)) * Math.PI * HANGER.fast) / L;
    cable(k, Array.from({ length: m + 1 }, (_, i): V3 => [x, foot + (L * i) / m, z]), (_p, i) => !i || i === m, (a, b) => seen(k, (q) => pare(q, () => { for (const e of [-0.22, 0.22]) bit(q, "rubber", x + e, a[1], z, 0.07, b[1] - a[1], 0.07, 0xd8d0c4); }, (_x, ny) => Math.abs(ny) > 0.9)), { taut: { ...HANGER, beat, cry: ["cable_twang", 1.4, 1 + 0.2 * Math.max(0, 1 - L / 20)], on: on([x, c, z]) } });
  }
}
/** The big ropes. A tube to look at, a grated walk along the top to run on, hand lines you can jump over, and the wires that hold the road up. */
function cables(k: Kit) {
  const spans: V2[] = [[0, TZ - HALF], [TZ + HALF, ANCHOR]]; for (const g of [-1, 1]) for (const [from, to] of spans) {
    const n = Math.round((to - from) / 3), at = (i: number) => from + ((to - from) * i) / n, x = g * CX, R = ROPE;
    const N = 12, tube = (m: Kit) => loft(m, "shipPaint", Array.from({ length: n + 1 }, (_, i) => { const z = at(i), y = cableY(z) - R - 0.1; return Array.from({ length: N }, (_, j): V3 => { const q = (j / N) * 6.28318; return [x + Math.cos(q) * R, y + Math.sin(q) * R, z]; }); }), { tint: shade(own(), 1.05), crease: 0.3 }); instead(k, () => tube(k), () => {});
    for (let i = 0; i < n; i++) { const [z0, z1] = [at(i), at(i + 1)], [y0, y1] = [cableY(z0), cableY(z1)]; pare(k, () => prism(k, paint("plating", 0xd8dcd8), "x", x - 0.85, x + 0.85, [[z0, y0], [z1, y1], [z1, y1 - 0.08], [z0, y0 - 0.08]]), (nx, ny, nz) => Math.abs(nz) > 0.76 && Math.abs(ny) > 0.02); unseen(k, () => handline(k, x, z0, z1)); }
    seen(k, (q) => { for (const e of [-0.8, 0.8]) for (const z of [from, to]) { const y = cableY(z), i = z === from ? 1 : -1; if (z < 1) continue; bit(q, "enamel", x + e, y - 0.02, z, 0.07, 1.04, 0.07, 0xd8d8cc); bit(q, "plating", x + e, y - 0.02, z, 0.2, 0.05, 0.2, 0x8a8a84); beam(q, paint("enamel", 0xd8d8cc), [x + e, y + 0.8, z], [x + e, cableY(z + i * 0.9) + 0.05, z + i * 0.9], 0.04); } });
    for (let z = from ? 88 : 8; z < Math.min(to, SHORE); z += 8) { const y = cableY(z) - 0.9; if (y < 1.2) continue; seen(k, (q) => { sockets(q, luck([x, 0, z], 42), x, 0.14, z, shade(own(), 0.8)); }); unseen(k, () => k.box("rubber", x, 0.1, z, 0.12, Math.min(3, y), 0.12, { bevel: 0 })); }
  }
  for (const g of [-1, 1]) rope(k, g * CX, TZ + HALF, ANCHOR, own);
  // paint on the way up says where it's worth stopping
  for (const g of [-1, 1]) for (const z of [30, 52]) { const y = cableY(z); unseen(k, () => k.box("shutter", g * CX - g * 0.75, y - 0.05, z, 0.35, 0.95, 1.2, { tint: 0xe8b43c })); harnessBox(k, [g * CX - g * 0.75, y - 0.05, z], (g * Math.PI) / 2, cableY(z + 0.5) - cableY(z - 0.5)); }
}

// ---------------------------------------------------------------- close up

/** Where the road has been dug up and filled in again, the gullies along its kerbs, and what drips out of a queue. */
function mended(k: Kit) {
  seen(k, (g) => {
    const l = luck([0, 0, 60], 48), tar = () => l.pick([0x7a7a80, 0x8c8a8a, 0x68686e, 0x9a9690]), clear = (x: number, z: number, q: number) => HOLES.every(([a, b, c, d]) => x + q < a || x - q > b || z + 4 < c || z - 4 > d);
    // squares cut out with a saw, most of them long and lying the way the pipes run
    const cut = (x: number, z: number, w: number, d: number, y: number) => { const j = () => l(-0.06, 0.06); flat(g, "tarRoof", [[x - w / 2 + j(), y, z + d / 2 + j()], [x + w / 2 + j(), y, z + d / 2 + j()], [x + w / 2 + j(), y, z - d / 2 + j()], [x - w / 2 + j(), y, z - d / 2 + j()]], tar(), false); };
    // and cracks somebody ran a tar bucket along
    const seam = (x: number, z: number, long: number) => { let [u, v, dir] = [x, z, l(-0.5, 0.5)]; for (let i = 0; i < long; i++) { const q = dir + l(-0.6, 0.6), a = u + Math.sin(q) * 0.8, b = v + Math.cos(q) * 0.8, w = l(0.03, 0.06); flat(g, "rubber", [[u - w, 0.0055, v], [a - w, 0.0055, b], [a + w, 0.0055, b], [u + w, 0.0055, v]], 0x3a3a3e, false); u = a; v = b; } };
    for (let i = 0; i < 16; i++) { const x = l(-8.6, 8.6), z = 4 + i * 7.1 + l(-2, 2), long = l.one(3); if (clear(x, z, 2)) cut(x, z, long ? l(0.7, 1.1) : l(1.2, 2.4), long ? l(4, 7) : l(1.2, 2.6), 0.0035); } for (let i = 0; i < 12; i++) { const x = l(-8, 8), z = l(3, 106); if (clear(x, z, 4)) seam(x, z, Math.floor(l(4, 9))); }
    for (let i = 0; i < 12; i++) cut(l(-26, 26), l(139, 165), l(0.9, 3), l(1.4, 5), 0.0035); for (let i = 0; i < 8; i++) seam(l(-24, 24), l(138, 160), Math.floor(l(4, 9)));
    // oil, under where the engines have been standing
    for (const [x, z] of [[6.7, 40.6], [-7, 67.6], [7, 58], [-2.6, 25], [2.6, 72], [7, 79], [-2.4, 43.4], [2.4, 107], [0.4, 133], [-9, 122]] as const) { blot(g, l, "tarRoof", x + l(-0.4, 0.4), 0.0065, z + l(-0.5, 0.5), l(0.3, 0.6), 0x2e2b28, 10, 0.4); blot(g, l, "tarRoof", x + l(-0.8, 0.8), 0.0065, z + l(-1.2, 1.2), 0.12, 0x2e2b28, 6, 0.3); }
    for (const s of [-1, 1]) for (let z = 10; z < 118; z += 18) gully(g, l, s * (ROAD - 0.03), z + (s > 0 ? 0 : 7));
    // the grime that never gets swept out from the foot of the kerb
    for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const z = 4 + i * 13 + l(-3, 3), long = l(2, 5), a = s * (ROAD + 0.29), b = s * (ROAD - l(0.12, 0.3)), q: V3[] = [[a, 0.0075, z - long / 2], [b, 0.0075, z - long * 0.2], [b, 0.0075, z + long * 0.15], [a, 0.0075, z + long / 2]]; flat(g, "gravel", s > 0 ? q.reverse() : q, 0x7a7268, false); }
  });
}
/** The feet of a tower leg: plates with nuts on, and rows of rivets as far up as anybody looks closely. */
function legs(k: Kit, x: number, W: number, L: number, tint: number) {
  seen(k, (g) => {
    pare(g, () => { for (const p of [-1, 1]) for (const q of [-1, 1]) { const [a, b] = [x + p * W, TZ + q * L]; bit(g, "shipPaint", a, 0.13, b, 0.86, 0.06, 0.86, tint, { bevel: 0.012 }); for (const u of [-0.34, 0.34]) for (const v of [-0.34, 0.34]) bit(g, "enamel", a + u, 0.19, b + v, 0.07, 0.07, 0.07, 0x9a948a, { yaw: 0.4 }); } }, below);
    for (const y of [2.82]) { for (const e of [-1, 1]) { rivets(g, [x + e * (W + 0.1), y + 0.03, TZ - L + 0.4], [x + e * (W + 0.1), y + 0.03, TZ + L - 0.4], [e, 0, 0], tint, 0.5, 0.036); rivets(g, [x - W + 0.4, y + 0.03, TZ + e * (L + 0.1)], [x + W - 0.4, y + 0.03, TZ + e * (L + 0.1)], [0, 0, e], tint, 0.5, 0.036); } }
    for (const p of [-1, 1]) for (const q of [-1, 1]) for (const u of [-0.17, 0.17]) { rivets(g, [x + p * (W + 0.25), 0.5, TZ + q * L + u], [x + p * (W + 0.25), 2.6, TZ + q * L + u], [p, 0, 0], tint, 0.5, 0.033); rivets(g, [x + p * W + u, 0.5, TZ + q * (L + 0.25)], [x + p * W + u, 2.6, TZ + q * (L + 0.25)], [0, 0, q], tint, 0.5, 0.033); }
  });
}
/** The hut on top of the tower: a door, a louvre, frames to its windows, a gutter, and the lamp that keeps aeroplanes off. */
function motorRoom(k: Kit) {
  seen(k, (g) => {
    const l = luck([0, TOP, TZ], 44), c = own(), dark = shade(c, 0.7);
    for (const e of [-1, 1]) {
      const f = TZ + e * 1.5; for (const u of [-1.2, 1.2]) { for (const [a, b, w, h] of [[u, 1.02, 1.06, 0.08], [u, 1.9, 1.06, 0.08], [u - 0.49, 1.1, 0.08, 0.8], [u + 0.49, 1.1, 0.08, 0.8], [u, 1.1, 0.04, 0.8]] as const) bit(g, "enamel", a, TOP + b, f + e * 0.025, w, h, 0.06, 0xe0d8c8); }
      strip({ k: g, side: e > 0 ? "z+" : "z-", at: f }, "runoff", -2.25, 2.25, TOP + 1.2, 1.25, { tint: 0x40352a, slide: l(0, 9), strength: 0.6 }); strip({ k: g, side: e > 0 ? "z+" : "z-", at: f }, "grime", -2.25, 2.25, TOP, 0.6, { tint: 0x40352a, slide: l(0, 9), strength: 0.7 }); bit(g, "enamel", 0, TOP + 2.42, TZ + e * 1.77, 5, 0.1, 0.1, 0xb8b8b0); bit(g, "enamel", 2.06, TOP + 0.1, f + e * 0.04, 0.07, 2.14, 0.07, 0xb8b8b0); beam(g, paint("enamel", 0xb8b8b0), [2.06, TOP + 2.22, f + e * 0.04], [2.06, TOP + 2.47, TZ + e * 1.75], 0.07);
      for (const u of [-2.3, 2.3]) rivets(g, [u * 0.965, TOP + 0.15, f], [u * 0.965, TOP + 2.35, f], [0, 0, e], c, 0.3, 0.03);
    }
    // the two ends: a mast's worth of cable going in at one, and what people think of the place at the other
    for (const e of [-1, 1]) { const q = e * 2.304, f = { k: g, side: e > 0 ? "x+" : "x-", at: e * 2.3 } as const; strip(f, "runoff", TZ - 1.45, TZ + 1.45, TOP + 1.1, 1.35, { tint: 0x40352a, slide: l(0, 9), strength: 0.7 }); strip(f, "grime", TZ - 1.45, TZ + 1.45, TOP, 0.55, { tint: 0x40352a, slide: l(0, 9), strength: 0.75 }); pare(g, () => { bit(g, "paint", q, TOP + 0.9, TZ + 0.75, 0.2, 0.5, 0.36, 0xb8b4a8); bit(g, "enamel", q, TOP, TZ + 0.68, 0.06, 0.9, 0.06, 0x8a8880); bit(g, "enamel", q, TOP + 1.4, TZ + 0.82, 0.06, 1.05, 0.06, 0x8a8880); }, below); for (const v of [-1.4, 1.4]) rivets(g, [e * 2.3, TOP + 0.15, TZ + v], [e * 2.3, TOP + 2.35, TZ + v], [e, 0, 0], c, 0.3, 0.03); notice(g, l, [q + e * 0.02, TOP + 1.55, TZ - 0.45], (e * Math.PI) / 2, e > 0 ? "NOT A FLAT" : "FOG COMES FREE", 1.1); }
    // the door, facing the middle of the bridge, and a louvre on the other side
    const z = TZ - 1.5; pare(g, () => { bit(g, "shipPaint", 0, TOP + 0.02, z - 0.02, 0.94, 2.1, 0.05, dark); bit(g, "shipPaint", 0, TOP + 0.08, z - 0.05, 0.8, 1.98, 0.05, plan.by(0xd8cfb8, 0xd8cfb8)); }, (_x, _y, n) => n > 0.9); bit(g, "enamel", 0.28, TOP + 1.0, z - 0.1, 0.12, 0.035, 0.05, 0xb8b4ac); for (const y of [0.3, 1.7]) bit(g, "enamel", -0.39, TOP + y, z - 0.08, 0.05, 0.12, 0.03, 0x8a8680); bit(g, "enamel", 0, TOP, z - 0.3, 0.9, 0.03, 0.4, 0x9a9a92); stencil(g, l, "MOTOR", [0, TOP + 1.62, z - 0.076], [0, -1], 0.12, 0x2a2622); stencil(g, l, "ROOM", [0, TOP + 1.44, z - 0.076], [0, -1], 0.12, 0x2a2622);
    const y = TOP + 0.3; pane(g, "paint", -0.42, 0.42, y, y + 0.62, TZ + 1.504, 0x201f1c); for (let i = 0; i < 6; i++) flat(g, "shipPaint", [[-0.42, y + i * 0.1, TZ + 1.56], [0.42, y + i * 0.1, TZ + 1.56], [0.42, y + 0.09 + i * 0.1, TZ + 1.51], [-0.42, y + 0.09 + i * 0.1, TZ + 1.51]], shade(c, 1.1), false);
    // the lamp, in its cage
    const p: V3 = [1.8, TOP + 2.62, TZ]; lathe(g, "enamel", p, [[0.17, 0], [0.17, 0.05], [0.12, 0.09]], { seg: 10, tint: IRON }); lathe(g, "lampAmber", [p[0], p[1] + 0.09, p[2]], [[0.11, 0], [0.12, 0.16], [0.08, 0.28], [0, 0.32]], { seg: 10 }); for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2 + 0.4, [u, v] = [Math.cos(a) * 0.17, Math.sin(a) * 0.17]; bit(g, "enamel", p[0] + u, p[1] + 0.05, p[2] + v, 0.018, 0.38, 0.018, IRON); bit(g, "enamel", p[0] + u / 2, p[1] + 0.42, p[2] + v / 2, 0.018, 0.018, 0.18, IRON, { yaw: Math.PI / 2 - a }); } lathe(g, "enamel", [0, TOP + 2.64, TZ], [[0.24, 0], [0.24, 0.04], [0.1, 0.06], [0.09, 0.22]], { seg: 8, tint: 0xb8b4a8 });
  });
}
/** The water main and the drain, slung under the road beside the walk: a flange every length, a saddle under it at each beam. */
function main(k: Kit, s: number) {
  const x = s * 6.4, y = LOW + 0.5, end = SHORE - 4, tint = s > 0 ? 0xc8b48c : 0x8a9aa0; unseen(k, () => pole(k, paint("shipPaint", tint), [x, y, 0], [x, y, end], 0.32, false, 10));
  seen(k, (g) => {
    const l = luck([x, y, 0], 49); for (let i = 0; i < 8; i++) { const a = (end * i) / 8, c = shade(tint, l(0.85, 1.1)); lathe(g, "shipPaint", [x, y, a], [[0.32, 0], [0.32, end / 8]], { seg: 14, pitch: Math.PI / 2, tint: c }); }
    for (let z = 3.6; z < end; z += 5.6) lathe(g, "shipPaint", [x, y, z - 0.07], [[0.32, 0], [0.43, 0], [0.43, 0.14], [0.32, 0.14]], { seg: 12, pitch: Math.PI / 2, tint: shade(tint, l(0.6, 0.85)) });
    pare(g, () => { for (let z = 4; z < end; z += 8) { bit(g, "shipPaint", x, LOW - 0.36, z, 0.2, 0.6, 0.12, shade(own(), 0.9)); bit(g, "shipPaint", x, LOW + 0.14, z, 0.62, 0.1, 0.2, shade(own(), 0.9)); } }, below);
    const z = 58, q = x - s * 0.33; stencil(g, l, s > 0 ? "WATER" : "NOT WATER", [q, y - 0.02, z], [-s, 0], 0.3, 0x2a2622);
  });
}
/** The end of the floor below: the wall that holds the shore back, and a door in it that's painted shut. */
function bulkhead(k: Kit) {
  seen(k, (g) => {
    const z = SHORE - 4.2, l = luck([0, LOW, z], 45), f = { k: g, side: "z-", at: z } as const; strip(f, "runoff", -11, 11, LOW + 2.6, 3.2, { slide: 2.3, tint: 0x4a4238, strength: 0.8 }); strip(f, "grime", -5, 5, LOW, 1.3, { tint: 0x40352a, slide: 1.1, strength: 0.9 }); mark(f, "crackB", 3.6, LOW + 2.2, { tint: 0x2c2520, strength: 0.8 });
    pare(g, () => { bit(g, "shipPaint", 0, LOW, z - 0.03, 1.5, 2.45, 0.1, shade(own(), 0.8), { bevel: 0.02 }); bit(g, "shipPaint", 0, LOW + 0.12, z - 0.1, 1.2, 2.2, 0.08, own(), { bevel: 0.03 }); for (const y of [0.55, 1.75]) bit(g, "shipPaint", 0, LOW + y, z - 0.15, 1.1, 0.1, 0.05, shade(own(), 0.9)); }, (_x, _y, n) => n > 0.9); for (const y of [0.45, 1.65]) bit(g, "enamel", -0.66, LOW + y, z - 0.13, 0.16, 0.24, 0.08, 0x8a8680);
    const c: V3 = [0.1, LOW + 1.24, z - 0.24]; for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.2832, b = ((i + 1) / 10) * 6.2832; beam(g, paint("enamel", 0xc0bab0), [c[0] + Math.cos(a) * 0.22, c[1] + Math.sin(a) * 0.22, c[2]], [c[0] + Math.cos(b) * 0.22, c[1] + Math.sin(b) * 0.22, c[2]], 0.03); } for (let i = 0; i < 2; i++) bit(g, "enamel", c[0], c[1] - 0.012, c[2], 0.44, 0.024, 0.024, 0xc0bab0, { roll: 0.4 + (i * Math.PI) / 2 }); lathe(g, "enamel", [c[0], c[1], z - 0.14], [[0.05, 0], [0.04, 0.12], [0, 0.12]], { seg: 6, pitch: -Math.PI / 2, tint: 0x9a948a });
    notice(g, l, [0, LOW + 2.75, z - 0.03], Math.PI, "NO WAY OUT", 1.5, 0xe8c43a); stencil(g, l, "MIND THE SEA", [-3.2, LOW + 1.5, z], [0, -1], 0.3, 0xa8402f);
  });
}
/** Posts for the lifebuoys to hang on. */
function buoys(k: Kit) {
  seen(k, (g) => { for (const [x, z] of [[17.7, 60], [-17.7, 20]] as const) { const s = Math.sign(x), q = x + s * 0.13; bit(g, "wood", q, 0.14, z, 0.09, 1.62, 0.09, 0xb8a890); bit(g, "paint", q - s * 0.05, 0.72, z, 0.03, 0.74, 0.62, 0xe8e0d0); for (const e of [-1, 1]) bit(g, "paint", q, 1.68, z + e * 0.21, 0.34, 0.03, 0.46, own(), { pitch: e * 0.24 }); stencil(g, luck([x, 0, z], 46), "THROW", [q - s * 0.066, 1.37, z], [-s, 0], 0.1, 0xa8302a); } });
}
/** Where the two paints meet, on the cable at the side `s` and the half `half`. Whoever had the red had the bigger brush, and stopped for lunch in the middle of a stroke. */
function meeting(g: Kit, s: number, half: number) {
  const l = luck([0, 0, 0], 47), N = 16, at = (q: number, z: number): V3 => { const a = (q / N) * 6.28318; return [s * CX + Math.cos(a) * (ROPE + 0.004), cableY(z) - ROPE - 0.1 + Math.sin(a) * (ROPE + 0.004), z]; };
  for (const e of [-1, 1]) for (let j = 0; j < N; j++) { if (Math.sin(((j + 0.5) / N) * 6.28) > 0.93) continue; const over = l.one(3) ? 1 : -1, long = l(0.15, 0.95) * over, a = l(0.05, 0.25), b = l(0.75, 0.95), q = [at(j, 0), at(j + 1, 0), at(j + b, long), at(j + a, long * l(0.8, 1))]; if (over === half && e === s) flat(g, "shipPaint", over > 0 ? q : q.reverse(), shade(over > 0 ? GREEN : RED, 1.05), false); }
}

// ---------------------------------------------------------------- what's stopped on it
function traffic(k: Kit) {
  const W = 0xe8e6e0; boxTruck(k, [-6.4, 0, 38], 1.15, { tint: own(), box: W, open: true }); seated(k, [6.7, 0, 45], 0.03, { tint: plan.by(0x2f5f8f, 0xb43a32) }); seated(k, [-7, 0, 63], 3.12, { tint: 0xe0a83a, school: true }); roofs(k); boxTruck(k, [5.4, 0, 98], 0.5, { tint: 0xb43a32, box: W, open: true }); van(k, [-2.6, 0, 27], 3.3, { tint: 0xd8dce0 }); van(k, [2.4, 0, 57], 0.1, { tint: 0xc8b04a, camper: true }); van(k, [-6.8, 0, 90], 3, { tint: 0x3f6f9a }); van(k, [7.6, 0, 112], 0.04, { tint: W });
  for (const [x, z, y, t, kind] of [[-7.4, 17, 3.2, 0xb43a32, "hatch"], [-2.4, 45, 3.1, 0x2f5f8f, "saloon"], [2.3, 39, -0.1, 0xe8e4da, "estate"], [-2.7, 71, 3, 0x4a6a4a, "hatch"], [2.6, 74, 0.2, 0xd9a13a, "saloon"], [7, 53.7, 0.05, 0x3a3f46, "estate"], [2.6, 88.5, -0.05, 0x7a2f3a, "hatch"], [-2.3, 97, 3.4, 0x8a9aa4, "pickup"], [2.4, 109, 0.1, 0x2f5f8f, "hatch"], [-7.6, 111, 3.14, 0xd9a13a, "saloon"]] as const) car(k, [x, 0, z], y, { tint: t, kind });
  // things people left when they got out to look
  for (const [x, z] of [[16.6, 20], [-16.6, 48], [16.6, 100]] as const) { bench(k, [x, 0.14, z], x > 0 ? -Math.PI / 2 : Math.PI / 2); } for (const [x, z, s] of [[14.9, 40, 1], [-14.9, 28, 1], [15, 60, 1], [-15, 94, 1], [15, 112, 1], [-15, 66, 1]] as const) { unseen(k, () => { k.box("shutter", x, 0.14, z, 1.1 * s, 1.15, 1.9, { tint: 0xd8d4c8 }); k.box("shutter", x, 1.29, z, 1.2, 0.08, 2, { tint: own() }); }); gritBin(k, [x, 0.14, z], x > 0 ? Math.PI / 2 : -Math.PI / 2, own(), z % 3 ? "GRIT" : "SAND"); } for (const z of [24, 58, 108]) for (const g of [-1, 1]) lampPost(k, [g * 10.9, 0.14, z], g > 0 ? -Math.PI / 2 : Math.PI / 2, { h: 7.5 }); k.prop("football", 15.8, 0.14, 33, 0); k.prop("lifebuoy", 17.7, 0.7, 60, 1.57); k.prop("lifebuoy", -17.7, 0.7, 20, 1.57); buoys(k);
  // the sign over the road, which is also a place to lie down
  gantry(k, [-11.6, 54], [11.6, 54], 0.1, 6.4, { w: 1.7, tint: own() }); for (const s of ["z-", "z+"] as const) sign({ k, side: s, at: s === "z-" ? 53.05 : 54.95 }, s === "z-" ? plan.by("TOLL AHEAD", "TOLL AGAIN") : "KEEP MOVING", s === "z-" ? 5.4 : -5.4, 6.6, 0.8, { board: paint("wood", 0x2f5f4f) }); stairs(k, 13.4, 0.14, 44.6, "z+", 1.3, 6.26, { kind: "iron", rails: [1, -1], tint: 0xd8d8cc }); landing(k, 11.5, 14.1, 6.4, 53.45, 54.9, { rails: ["x1", "z1"], tint: 0xd8d8cc });
}

/** A bus, without the undersides of its forty seats. */
const seated = (...a: Parameters<typeof bus>) => thin(a[0], "cloth", () => bus(...a), (_p, n) => n[1] < -0.5);
/** A bus and two lorries nose to tail under the tower. Up the estate car behind them and along the roofs. */
function roofs(k: Kit) {
  seated(k, [7, 0, 62.5], 0, { tint: 0x4a7a5a }); boxTruck(k, [7, 0, 74.5], 0, { tint: 0x4a6a4a, box: 0xc8d4d0 }); boxTruck(k, [7, 0, 82.5], 0, { tint: 0xd9a13a, box: 0xe8e2d4 });
  for (const [z, y] of [[67.6, 3.05], [70.8, 3.35], [75.9, 3.35], [78.8, 3.35]] as const) takeoff(k, [6.2, z], [7.8, z], y);
}
// ---------------------------------------------------------------- the shore
const wood = (x: number, z: number) => { const a = Math.abs(z), out = smooth(SIDE + 1, SIDE + 60, Math.abs(x)) + smooth(END + 2, END + 90, a), y = -0.12 + out * (16 + 34 * noise(x / 60 + 3, a / 60)); return SEA - 4 + (y + 4 - SEA) * smooth(100 + 12 * noise(x / 14, 5) - Math.max(0, Math.abs(x) - 30) * 0.12, SHORE - 0.5 + 3 * noise(x / 9, 2) * Math.min(1, Math.max(0, (Math.abs(x) - 24) / 10)), a); };
/** The colour of the grass on it, darker under the trees and bare where it's steep. */
const turf = (x: number, z: number, y: number, n: V3): V3 => { const v = n[1] < 0.75 || y < -6 ? 0.75 : 1, r = 0.9 + 0.2 * noise(x / 13, z / 13); if (y < -3) return [0.8 * r, 0.62 * r, 0.7 * r]; const wood = smooth(0.4, 0.6, noise(x / 24 + 9, z / 24)) * (y > 3 ? 1 : 0); return [v * r * (0.8 - 0.4 * wood), v * r * (0.95 - 0.35 * wood), v * r * (0.95 - 0.35 * wood)]; };
/** The dry grass round the shops at the side `s`, which gives way to the green of the hill in tongues before it ends. */
const lawn = (k: Kit, s: number) => seen(k, (g) => g.field("meadow", { x0: s > 0 ? 30 : -SIDE - 2, z0: SHORE + 1, step: 2, nx: 9, nz: 27 }, () => 0.005, (x, z, y, n) => { const left = Math.min(SIDE + 2 - Math.abs(x), END + 4 - z), green = left < 1 ? 1 : smooth(9, 2.5, left + 9 * (noise(x / 5, z / 5) - 0.5)); return turf(x, z, y, n).map((c) => 1 + (c - 1) * green) as V3; }));
const land = { y: wood, at: (x: number, z: number, up = 0): V3 => [x, wood(x, z) + up, z], clear: () => 9, slope: () => 0 } as unknown as Land;
function shore(k: Kit) {
  thin(k, "meadow", () => k.field("meadow", { x0: -232, z0: 92, step: 4, nx: 116, nz: 50 }, wood, turf, { skip: (x, z) => Math.abs(x + 2) < 14 && z < SHORE - 1 && z > 100 }), (p, n, q, r) => p[1] < SEA - 1.5 || turned(p, n, q, r));
  k.slab("concrete", -EDGE - 1.5, EDGE + 1.5, -14, -0.55, SHORE - 4, SHORE + 3, { tint: 0xd0ccc4, bevel: 0.05 }); k.slab("asphalt", -30, 30, -0.4, 0, SHORE + 0.3, END + 6, { bevel: 0, tint: 0xd0d0d4 }); for (const s of [-1, 1]) { unseen(k, () => k.slab("meadow", s * 30, s * (SIDE + 2), -0.5, 0.005, SHORE + 1, END + 6, { bevel: 0 })); lawn(k, s); k.slab("limewash", s * 30, s * 30.25, -0.4, 0.1, SHORE + 1, END, { tint: 0xe0dcd0, bevel: 0.02 }); k.wall("concrete", "x", SHORE + 1, s > 0 ? EDGE + 0.2 : -SIDE - 1, s > 0 ? SIDE + 1 : -EDGE - 0.2, -1, 1, 0.4, [], { tint: 0xd8d4cc }); }
  // anchor blocks, where the cables go to ground: a stair at the back, a wall to hide behind on top
  for (const g of [-1, 1]) { const x0 = Math.min(g * 9.5, g * 19), x1 = Math.max(g * 9.5, g * 19); prism(k, paint("concrete", 0xdcd6cc), "x", x0, x1, [[ANCHOR, 0], [ANCHOR, HIGH], [ANCHOR + 12, HIGH], [ANCHOR + 13.2, 0]]); for (const z of [ANCHOR + 0.12]) for (let x = x0 + 1.6; x < x1; x += 3.1) k.box("concrete", x, 0, z - 0.2, 0.5, HIGH - 0.4, 0.4, { solid: false, tint: 0xc8c2b8, bevel: 0.03 }); k.slab("concrete", x0 - 0.15, x1 + 0.15, HIGH - 0.35, HIGH, ANCHOR - 0.15, ANCHOR + 12.1, { tint: 0xe8e2d8, bevel: 0.03, draw: { max: [0, 0.01, 0] } });
    for (const [a, b] of (g > 0 ? [[x0, CX - 1.1], [CX + 1.1, x1]] : [[x0, -CX - 1.1], [-CX + 1.1, x1]]) as V2[]) k.slab("concrete", a, b, HIGH, HIGH + 0.95, ANCHOR, ANCHOR + 0.35, { tint: 0xe8e2d8, bevel: 0.03 }); unseen(k, () => { k.box("shipPaint", g * CX, HIGH, ANCHOR + 6.4, 2.2, 1.5, 3.4, { tint: own() }); beam(k, steel(), [g * CX, HIGH - 0.6, ANCHOR], [g * CX, HIGH + 0.6, ANCHOR + 4.6], 0.9, 0.9); }); saddle(k, [g * CX, HIGH, ANCHOR + 6.4], [g * CX, HIGH - ROPE - 0.1, ANCHOR], own()); block(k, x0, x1, HIGH - 0.4, ANCHOR, 12, g); const ox = g * 20; pare(k, () => stairs(k, ox, 0, ANCHOR + 1.2, "z+", 1.6, HIGH, { m: paint("concrete", 0xd8d2c8), rails: [1, -1], run: 8.6 }), (_x, y, n) => y < -0.9 || n > 0.99); k.slab("concrete", ox - 0.85, ox + 0.85, 0, HIGH, ANCHOR + 9.8, ANCHOR + 11.8, { tint: 0xd8d2c8, bevel: 0 }); sign({ k, side: "z-", at: ANCHOR - 0.3 }, g > 0 ? "NO CLIMBING" : "WE MEAN IT", g * 16, 3.4, 0.5, { board: paint("wood", 0xa8402f) }); k.prop("old_military_crate", g * 17, HIGH, ANCHOR + 3.4, 0.3); k.prop("old_military_crate", g * 11, HIGH, ANCHOR + 9.4, 1.4); }
  plaza(k); behindIt(k);
}
/** Seven lanes, six booths, one roof over the lot. */
function plaza(k: Kit) {
  const z = 129, y = 5.2, cream = paint("limewash", 0xf4ece0); k.slab(cream.surf, -24, 24, y - 0.5, y, z - 4, z + 4, { tint: cream.tint, bevel: 0.05 }); for (const e of [-1, 1]) { k.slab("shipPaint", -24.1, 24.1, y - 0.4, y - 0.1, z + e * 4.06 - 0.05, z + e * 4.06 + 0.05, { solid: false, bevel: 0, tint: own() }); for (const [a, b] of [[-24, -17], [-7.4, -1.6], [1.6, 7.4], [17, 24]] as V2[]) k.slab(cream.surf, a, b, y, y + 0.9, z + e * 3.85 - 0.12, z + e * 3.85 + 0.12, { tint: cream.tint, bevel: 0.02 }); }
  for (const x of [-20, -12.6, -5, 5, 12.6, 20]) {
    k.slab("concrete", x - 1, x + 1, 0, 0.22, z - 6.4, z + 6.4, { tint: 0xe0dcd4, bevel: 0.06 }); for (const e of [-1, 1]) { k.box("shipPaint", x, 0.2, z + e * 3.2, 0.36, y - 0.7, 0.36, { tint: own(), bevel: 0.03 }); unseen(k, () => { k.cyl("shutter", x, 0.2, z + e * 5.8, 0.5, 0.5, 1.0, 14, { tint: 0xe8c040 }); k.cyl("shutter", x, 0.55, z + e * 5.8, 0.52, 0.52, 0.3, 14, { solid: false, tint: 0x33363a }); }); buffer(k, x, 0.2, z + e * 5.8, e > 0 ? 0.25 : 0.75); }
    // the booth: a door at the back, a hatch to the driver, a stool
    k.wall("panel", "z", x - 0.9, z - 1.4, z + 1.4, 0.2, 2.75, 0.1, [{ at: z + 0.2, w: 1.5, h: 1.1, sill: 1.0 }], { tint: 0xf0ece0 }); k.wall("panel", "z", x + 0.9, z - 1.4, z + 1.4, 0.2, 2.75, 0.1, [{ at: z + 0.2, w: 1.5, h: 1.1, sill: 1.0 }], { tint: 0xf0ece0 }); k.wall("panel", "x", z - 1.4, x - 0.9, x + 0.9, 0.2, 2.75, 0.1, [{ at: x, w: 1.2, h: 1.1, sill: 1.0 }], { tint: 0xf0ece0 }); k.box("zinc", x, 2.75, z, 2.2, 0.12, 3.3, { tint: own(), bevel: 0.02 }); k.box("wood", x, 0.95, z - 1.1, 1.6, 0.08, 0.5, { solid: false, tint: 0xa87850 });
    const lane = [-20, -12.6, -5, 5, 12.6, 20].indexOf(x), way = Math.sign(-x), low = Math.abs(x) === 5, px = x + way; booth(k, x, z, lane + 1, own(), !low); arm(k, [px, 0.2, z + 2.2], way, low ? 0 : 0.74);
    unseen(k, () => { k.box("shutter", px, 0.2, z + 2.2, 0.24, 1.0, 0.3, { tint: 0xe8c040 }); for (let i = 0; i < 6; i++) k.box("enamel", px + way * (0.3 + i * 0.55), 1.05 + (low ? 0 : i * 0.5), z + 2.2, 0.56, 0.1, 0.05, { solid: false, roll: low ? 0 : way * 0.74, tint: i % 2 ? 0xc8402f : 0xf4f0e8 }); });
  }
  for (const x of [-16.3, -8.8, 0, 8.8, 16.3]) { sign({ k, side: "z-", at: z - 4.1 }, x ? "SHUT" : "ANY COINS", x, y - 0.42, 0.24, { board: paint("wood", x ? 0xa8402f : 0x3f7a4a) }); tubes(k, x, y - 0.56, z, 0.4, 0.06, 1.8); if (Math.abs(x) < 12) k.lamp([x, y - 1.9, z], 0xffd8a8, 16, 9); } sign({ k, side: "z+", at: z + 4.1 }, plan.by("RED END", "GREEN END"), 0, y + 0.25, 1.1, { board: paint("wood", own()) });
  stairs(k, 24.9, 0, z - 4.2, "z+", 1.5, y, { kind: "iron", rails: [1, -1], tint: 0xd8d8cc }); landing(k, 24, 25.7, y, z + 3.18, z + 4.6, { rails: ["x1", "z1"], legs: 0, tint: 0xd8d8cc }); unseen(k, () => { k.box("shutter", -13, y, z, 2.4, 1.2, 1.8, { tint: 0xc8ccc8 }); k.box("shutter", 12, y, z + 0.6, 2, 1.3, 1.6, { tint: 0xc8ccc8 }); }); cooler(k, [-13, y, z], 0, 2.4, 1.2, 1.8); cooler(k, [12, y, z + 0.6], Math.PI, 2, 1.3, 1.6); soffit(k, z, y - 0.5, own());
  takeoff(k, [7.9, z - 3.86], [9.7, z - 3.86], y);
  car(k, [0.4, 0, 136.6], 0.1, { tint: 0x7a2f3a, kind: "estate" }); boxTruck(k, [8.8, 0, 119.5], 0, { tint: 0x2f5f8f, box: 0xe8e6de }); van(k, [-9, 0, 137.6], 3.1, { tint: 0xe8e4da }); car(k, [-16.4, 0, 124.4], 3.16, { tint: 0xd9a13a, kind: "hatch" }); barriers(k, yard, [[-28, 124], [-28, 134]]); barriers(k, yard, [[20, 122.6], [28, 122.6]]);
}
/** A building with less to its shutters than anybody will miss. */
function thinned(k: Kit, make: () => ReturnType<typeof building>) { let out!: ReturnType<typeof building>; thin(k, "enamel", () => { out = make(); }, slat); return out; }
function behindIt(k: Kit) {
  const st: Style = { ...STYLES.chalet, upper: paint("siding", plan.by(0xe8c8b0, 0xb8d4cc)), base: { ...paint("blocks", 0xd8d4cc), high: 0.9 } };
  // the toll keeper's house one side, the cafe with the view the other
  const h = thinned(k, () => building(k, { x0: 29, x1: 41.4, z0: 140, z1: 150, floors: 2, style: { ...st, roof: { kind: "flat", m: paint("tarRoof") } }, doors: [["x-", 146.5], ["z-", 33.5]], windows: [["x-", 143, 1], ["z-", 34, 1], ["z-", 38, 1]], stairs: [{ side: "x+", from: 141.6, toward: "+" }], dress: ["office", "bedroom"], gaps: [["z-", 34.5, 2.4]] })); plan.guard(h.windows[1]!); sign({ k, side: "x-", at: 29 }, "TOLL HOUSE", 143, 3.0, 0.4, { board: paint("wood", own()) });
  building(k, { x0: -42, x1: -29, z0: 141, z1: 150, floors: 1, style: { ...STYLES.modern, storey: 3.4 }, doors: [["x+", 145.5], ["z-", -38.5]], windows: [["z-", -33.5], ["x+", 148]], stairs: [{ side: "x-", from: 142.4, toward: "+" }], dress: ["tavern"] }); sign({ k, side: "x+", at: -29 }, "LAST TEA", 143, 2.75, 0.45, { board: paint("wood", own()) }); for (const [x, z] of [[-34, 137], [-39, 136.6]] as const) k.prop("wooden_picnic_table", x, 0, z, 0.3 + x);
  // a screen of trees, a wall and parked lorries between the plaza and where people start
  boxTruck(k, [-4, 0, 153.6], 1.6, { tint: own(), box: 0xe8e6de }); boxTruck(k, [5, 0, 153.2], 1.5, { tint: 0x4a6a4a, box: 0xd8dcd4 }); seated(k, [18.4, 0, 155.4], 1.5, { tint: own(), shut: true }); seated(k, [-17.4, 0, 155], 1.62, { tint: 0xe8e4d8, shut: true }); stoneWall(k, yard, [[-44, 154.4], [-31.4, 154.4]], { h: 1.6 }); stoneWall(k, yard, [[31.4, 154.4], [44, 154.4]], { h: 1.6 });
  car(k, [-24.6, 0, 163], 1.4, { kind: "estate" }); car(k, [24, 0, 164.6], 1.7, { kind: "hatch" }); van(k, [13, 0, 165.6], 1.5, { tint: 0xe8e6e0 }); crates(k, [9, 0, 160.6], 0.3, 4); barrels(k, [-9, 0, 166], 4); tank(k, 38, 0, 161, { r: 1.5, legs: 3, high: 2.2 }); pallet(k, [-8, 0, 159.4], 0.2, { load: "sacks" }); lampPost(k, [0, 0, 158], 0, { h: 6, on: true });
  for (const s of [-1, 1]) { fence(k, yard, [[s * (SIDE - 0.4), 122], [s * (SIDE - 0.4), END]], { kind: "rail" }); for (const [x, z] of [[34, 125], [41, 130], [33.4, 134], [43, 137], [43.6, 157], [35, 158], [32.6, 165]] as const) pine(k, [s * x, 0, z], { h: k.rand(8, 13), scots: true }); for (const [x, z] of [[37, 127], [31.6, 129], [39, 134.4], [40, 165], [28.6, 160]] as const) bush(k, [s * x, 0, z], { cell: "olive" }); }
  thin(k, "bark", () => { for (let i = 0; i < 190; i++) { const x = k.rand(-190, 190), z = k.rand(124, 280); if (Math.abs(x) < SIDE + 3 && z < END + 8) continue; const y = wood(x, z); if (y > -2) pine(k, [x, y - 0.2, z], { h: k.rand(9, 16), far: true }); } }, turned); stones(k, land, 60, 116, 14, 20); stones(k, land, -60, 116, 14, 20); k.slab("asphalt", -7, 7, -0.6, -0.05, END + 6, 330, { bevel: 0, solid: false });
}

// ---------------------------------------------------------------- the middle, where the paint changes
function middle(k: Kit) {
  // the painters' scaffold: two runs of it with a deck between, over both roads
  for (const e of [-1, 1]) without(k, [[e * 1.4 - 0.06, e * 1.4 + 0.06, 6.95, 7.93, -1.37, 1.37]], () => scaffold(k, e > 0 ? 1.4 : -9.4, e > 0 ? 9.4 : -1.4, 0, -1.4, 1.4, 3, { lift: 2.3, open: e > 0 ? "z+" : "z-", netting: e > 0 ? RED : GREEN })); landing(k, -1.6, 1.6, 6.9, -1.4, 1.4, { kind: "wood", rails: ["z0", "z1"] });
  for (const [x, z, t] of [[-10, 3.4, RED], [-9.2, 3.8, GREEN], [10, -3.6, RED], [3, 4.2, GREEN], [-3.4, -4, RED], [2.4, 4.9, RED]] as const) { unseen(k, () => { k.cyl("shutter", x, 0, z, 0.3, 0.3, 0.42, 14, { tint: 0xc8ccc8 }); k.cyl("shipPaint", x, 0.42, z, 0.26, 0.26, 0.01, 14, { solid: false, tint: t }); }); drum(k, x, 0, z, t); } seen(k, (q) => { for (const [x, z, r, t] of [[-9, 4.6, 0.9, GREEN], [3.4, 5.6, 0.7, RED], [9, -5.2, 1.1, RED], [16.8, -1.2, 0.5, GREEN], [-17.4, 1.6, 0.6, RED]] as const) spill(q, luck([x, 0, z], 43), x, Math.abs(x) > ROAD ? 0.14 : 0, z, r, t); }); for (const g of [-1, 1]) rope(k, g * CX, HALF - TZ, TZ - HALF, (z) => (z > 0 ? RED : GREEN));
  excavator(k, [-6.4, 0, 8.4], 0.4, { turn: 1.2 }); car(k, [6.2, 0, -8.4], 0.2, { kind: "pickup", tint: 0xe8e4da }); crates(k, [5, 0, 7.6], 0.3, 5); crates(k, [-5, 0, -7.8], 0.3, 5); for (const e of [-1, 1]) { bouncer(k, e * 2.4, e * 2.4 + 2, 6 * e); k.box("concrete", e * 16, 0.14, e * 5, 1.4, 1, 1, { tint: 0xd8d4cc, bevel: 0.05 }); }
  // up onto the cables at their lowest
  for (const g of [-1, 1]) { landing(k, g * CX - 0.9, g * CX + 0.9, SAG + 0.01, -1.6, 1.6, { legs: 0.14, tint: 0xd8d8cc }); stairs(k, g * (CX + 0.9 + 2.66), 0.14, 0.5, g > 0 ? "x-" : "x+", 1.6, SAG - 0.13, { kind: "iron", rails: [1, -1], tint: 0xd8d8cc }); }
  crates(k, [-2.6, LOW, 1], 0.4, 4); barrels(k, [3, LOW, -1.4], 4);
  // the water, a long way down, and what's on it
  k.slab("sea", -240, 240, SEA - 1, SEA, -330, 330, { bevel: 0, solid: false }); horizon(k, "sea", { r: 420, y: SEA - 0.4 }); thin(k, "massif", () => horizon(k, "mountains", { r: 520, y: SEA, high: 0.6, tint: 0xd8e0e4 }), turned); fishingBoat(k, [52, SEA, 30], 0.7); fishingBoat(k, [-70, SEA, -40], 2.4); fishingBoat(k, [120, SEA, -90], 1.9);
  for (const s of [-1, 1]) { k.clip(Math.min(s * SIDE, s * (SIDE + 3)), Math.max(s * SIDE, s * (SIDE + 3)), -14, 46, -END - 3, END + 3); k.clip(-SIDE - 3, SIDE + 3, -14, 46, Math.min(s * END, s * (END + 3)), Math.max(s * END, s * (END + 3))); } k.clip(-SIDE - 3, SIDE + 3, 46, 47, -END - 3, END + 3);
}
function half(k: Kit) {
  deck(k); under(k); tower(k); cables(k); traffic(k); shore(k); const far = { marksman: true };
  plan.row(TOP, far, [4, 75, 4, 73.2], [-4, 75, -4, 73.2], [12, 73.6, 12, 72.8], [-9, 76, -9, 73.2]); plan.row(12, far, [3, 75.4, 3, 73.8], [-6, 75.4, -6, 73.8]); plan.row(21, far, [-3, 75.4, -3, 73.8], [6, 75.4, 6, 73.8]); plan.row(HIGH, far, [15.6, 141, 15.6, 139], [-15.6, 141, -15.6, 139]); plan.row(5.2, far, [-5, 128, -5, 126], [5, 128, 5, 126], [20, 128, 20, 126]); plan.row(6.4, far, [-4, 54.4, -4, 53.7]);
  plan.row(0, {}, [-9.8, 41.4, -10, 36.4], [4.6, 51.4, 4.7, 40], [-4.6, 69, -4.8, 57.6], [9.4, 69, 9.4, 72], [2.4, 61, 3.8, 55], [7.6, 102, 8.4, 95.6], [-6.6, 93.8, -5, 91], [-7.4, 20.4, -5.8, 16.4], [-20, 138, -22, 126], [12.6, 137, 14.4, 131], [-1, 19, -1.4, 7.4], [7.6, 11, 7.8, 8]); plan.row(0.14, {}, [15, 42.2, 16.3, 41], [-15, 30.2, -16.3, 29], [15, 62.2, 16.3, 61], [-15, 96.2, -16.3, 95], [15, 114.2, 16.3, 113]);
  plan.row(LOW, {}, [-2.8, 11, -0.9, 10.4], [-2.6, 39, -0.5, 38.6], [2.9, 49, 1.1, 48.5], [2.6, 70, 0.6, 69.5], [-2.7, 86, -0.7, 85.5]);
}
const over = (l: V3[]): V3[] => [...l, ...l.map((p) => plan.twinOf(p)).reverse()], g = (y: number, ...p: V2[]): V3[] => p.map(([x, z]) => [x, y, z]);
const tollroad: MapPlan = {
  ...lit("morning", 1.25, { fogDensity: 0.0095, fogHeight: 9, fogTint: [1.02, 1, 0.95], haze: 0.0026, shafts: 1.7, bloom: 0.11 }), id: "tollroad", sound: { music: "freighter", bed: "rooftops" },
  bounds: { min: [-SIDE - 1, -8, -END - 1], max: [SIDE + 1, 34, END + 1] }, wide: { cell: 1, roof: 31, reach: 2.2 }, uniform: { enemy: 0x3a4652, friend: 0xd8a860 },
  lanes: [
    over(g(0, [0, 161], [0, 148], [0.6, 131], [-4.6, 121], [-4.6, 100], [-4.8, 80], [-0.6, 68], [0, 52], [-4.8, 47], [-4.6, 32], [-4.6, 14], [-0.5, 3])),
    over([...g(0, [11, 161], [22.6, 150], [22.6, 136], [16.4, 128], [16.4, 121]), ...g(0.14, [16.4, 112], [16.4, 92], [16.4, 76], [16.4, 56], [16.6, 36], [16.6, 16], [16.8, 2])]),
    over([...g(0, [-11, 161], [-23, 150], [-23, 136], [-16.4, 128], [-16.4, 121]), ...g(0.14, [-16.4, 112], [-16.4, 92], [-16.4, 76], [-16.4, 56], [-16.6, 36], [-16.6, 16], [-16.8, 2])]),
    over([...g(0, [-2, 161], [0, 148], [-2, 121], [-4.5, 115.4]), ...g(LOW, [-4.5, 102.6], [0, 98], [0, 80], [0, 60], [0, 40], [0, 20], [0, 4])]),
    over([...g(0, [11, 161], [21, 152], [20, 137.6]), ...g(HIGH, [20, 149], [14.6, 140]), ...[132, 118, 104, 90].map((z): V3 => [CX, cableY(z), z]), ...g(TOP, [11.5, 80], [11.5, 73.4]), ...[64, 50, 36, 22, 10].map((z): V3 => [CX, cableY(z), z]), [CX, SAG, 1]]),
  ],
  spawns: plan.spawns([[-13, 0, 161], [-6, 0, 162.4], [0, 0, 162], [6, 0, 163], [18, 0, 161], [-19, 0, 160.6], [-16, 0, 165.6], [22, 0, 160]]),
  posts: plan.posts, menu: { pos: [22, 7.5, 34], look: [4, 12, -60] },
  ambience: [{ cue: "wind", at: [0, 28, TZ], radius: 60, gain: 0.8 }, { cue: "wind", at: [0, 28, -TZ], radius: 60, gain: 0.8 }, { cue: "creak", at: [0, -4, 0], radius: 40, gain: 0.7 }, { cue: "waves", at: [0, -7, 60], radius: 50, gain: 0.3 }],
  build: (k) => plan.build(k, half, middle),
};
export default tollroad;
