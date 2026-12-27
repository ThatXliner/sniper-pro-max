import type { Kit, MapPlan } from "../kit";
import { shade } from "../steelwork";
import { building, STYLES, type Style } from "../parts/buildings";
import { around, beam, IRON, paint, pole, prism, unseen, type Paint, type Rect, type V2, type V3 } from "../parts/forms";
import { horizon, noise, smooth, stones, type Land } from "../parts/ground";
import { bush, pine } from "../parts/green";
import { signboard } from "../parts/inside";
import { loft } from "../parts/mesh";
import { lit } from "../parts/moods";
import { Plan } from "../parts/plan";
import { gantry, pipes, scaffold, tank } from "../parts/steel";
import { boxTruck, bus, car, excavator, fishingBoat, van } from "../parts/vehicles";
import { landing, rail, stairs, takeoff } from "../parts/ways";
import { barrels, barriers, bench, crates, fence, lampPost, level, pallet, stoneWall } from "../parts/yard";
import { tubes } from "../parts/lamps";
import { without } from "./tollroad/steel";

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
    for (let z = 0; z < SHORE; z += 8) { rail(k, [s * (EDGE - 0.08), 0.14, z], [s * (EDGE - 0.08), 0.14, z + 8], "bars", own(), 1.15); k.box(steel().surf, s * (EDGE - 0.08), 0.1, z, 0.24, 1.5, 0.24, { tint: own(), bevel: 0.03 }); beam(k, steel(0.9), [s * 13, -4.4, z], [s * EDGE, -0.7, z], 0.2, 0.3); }
    // the stiffening truss, which you look out through from below
    for (const y of [-0.7, LOW - 0.7]) beam(k, steel(), [s * 11, y, 0], [s * 11, y, SHORE], 0.5, 0.6, true); for (let z = 0; z < SHORE; z += 8) { beam(k, steel(0.95), [s * 11, -0.9, z], [s * 11, LOW - 0.8, z], 0.35, 0.35, true); const q = (z / 8) % 2; beam(k, steel(0.95), [s * 11, q ? -0.9 : LOW - 0.7, z], [s * 11, q ? LOW - 0.7 : -0.9, z + 8], 0.3, 0.3); }
    for (let z = 1.5; z < SHORE; z += 5) k.slab("limewash", s * 4.0 - 0.07, s * 4.0 + 0.07, 0, 0.008, z, z + 2.4, { solid: false, bevel: 0, tint: 0xe0dcd4 }); k.slab("limewash", s * (ROAD - 0.4) - 0.06, s * (ROAD - 0.4) + 0.06, 0, 0.008, 0, SHORE, { solid: false, bevel: 0, tint: 0xe0dcd4 });
  }
  for (let z = 4; z < SHORE; z += 8) { beam(k, steel(0.9), [-11, -0.85, z - 4], [11, -0.85, z - 4], 0.4, 0.7); beam(k, steel(0.9), [-11, LOW - 0.75, z - 4], [11, LOW - 0.75, z - 4], 0.4, 0.5); } for (let z = 16; z < SHORE; z += 24) k.slab("plating", -ROAD, ROAD, 0, 0.012, z - 0.25, z + 0.25, { solid: false, bevel: 0, tint: 0x888c8c });
  // what's left of the wall up the middle: enough to run along, first one side of you and then the other
  for (const [x, a, b] of [[1, 9, 20], [-1, 34, 42], [1, 46, 52], [-1, 56, 66], [1, 88, 100]] as const) barriers(k, yard, [[x, a], [x, b]], "concrete");
  // roadworks round the way down
  HOLES.forEach(([a, b, c, d], i) => { for (const x of [a, b]) rail(k, [x + (x === a ? -0.06 : 0.06), 0, c], [x + (x === a ? -0.06 : 0.06), 0, d], "iron", 0xe8b43c); rail(k, [a - 0.06, 0, c], [b + 0.06, 0, c], "iron", 0xe8b43c); const x = (a + b) / 2; stairs(k, x, LOW, d - 9.23, "z+", 1.6, -LOW, { kind: "iron", rails: [1, -1], tint: 0xe8b43c }); const s = Math.sign(x); barriers(k, yard, [[x - s * 0.2 - 1, c - 1.6], [x - s * 0.2 + 1.1, c - 1.6]], "striped"); sign({ k, side: "z-", at: c - 0.1 }, "MIND THE HOLE", x, 0.35, 0.16, { board: paint("wood", 0xe0903a) }); if (!i) { pallet(k, [7.6, 0, 26], 0.2, { load: "bricks" }); barrels(k, [8, 0, 29], 3); } });
}
/** The floor under the road: grating, pipes, the painters' stores and one long view. */
function under(k: Kit) {
  k.slab("plating", -GAL, GAL, LOW - 0.1, LOW, 0, SHORE - 4, { bevel: 0, tint: 0xc8ccc8 }); for (const s of [-1, 1]) { rail(k, [s * (GAL - 0.06), LOW, 0], [s * (GAL - 0.06), LOW, SHORE - 4], "iron", own()); beam(k, steel(), [s * GAL, LOW - 0.2, 0], [s * GAL, LOW - 0.2, SHORE - 4], 0.24, 0.4); pipes(k, [[s * 6.4, LOW + 0.5, 0], [s * 6.4, LOW + 0.5, SHORE - 4]], 0.32, { tints: [s > 0 ? 0xc8b48c : 0x8a9aa0], solid: false }); for (let z = 4; z < SHORE - 4; z += 8) { beam(k, steel(0.9), [s * GAL, LOW - 0.2, z], [s * 11, LOW - 0.6, z], 0.16, 0.24); beam(k, steel(0.9), [s * (GAL - 0.06), LOW, z], [s * (GAL - 0.06), -0.6, z], 0.12, 0.12, true); } }
  k.wall("concrete", "x", SHORE - 3.9, -14, 14, LOW - 4, -0.5, 0.6, [], { tint: 0xd0ccc4 });
  // cover down here is short and comes in steps, first one side and then the other
  for (const [x, z, w, d, h, t] of [[-2.8, 9, 2.6, 1.4, 1.9, 0x6a8a8a], [2.6, 19, 2.8, 1.2, 1.05, 0xc89a40], [-2.6, 37, 3, 1.4, 2.0, 0x8a5a44], [2.9, 47, 2.4, 1.4, 1.9, 0x6a8a8a], [-2.4, 58, 3, 1.2, 1.05, 0xc89a40], [2.6, 68, 2.8, 1.4, 2.0, 0x5a7a9a], [-2.7, 84, 2.8, 1.4, 1.9, 0x8a5a44], [2.4, 94, 3, 1.2, 1.05, 0xc89a40]] as const) { k.box("shutter", x, LOW, z, w, h, d, { tint: t, bevel: 0.03 }); for (const e of [-1, 1]) k.box("plating", x, LOW + h * 0.3, z + e * (d / 2 + 0.01), w * 0.7, h * 0.4, 0.02, { solid: false, bevel: 0, tint: shade(t, 0.7) }); if (h > 1.5) k.box("shutter", x, LOW + h, z, w + 0.1, 0.06, d + 0.1, { tint: shade(t, 1.2) }); }
  crates(k, [3.2, LOW, 32], 0.2, 4); barrels(k, [-3.4, LOW, 50], 5); barrels(k, [3.4, LOW, 80], 4); pallet(k, [-3.2, LOW, 72], 0.1, { load: "boxes" }); crates(k, [3, LOW, 104], 1.2, 4); k.prop("tool_cart", -3.6, LOW, 25, 1.4); k.prop("portable_generator", 3.4, LOW, 58, 0.3);
  for (let z = 4; z < SHORE - 6; z += 8) { k.box("enamel", 0, -1.0, z, 0.4, 0.14, 1.8, { solid: false, tint: IRON }); k.box("lampAmber", 0, -1.05, z, 0.28, 0.05, 1.6, { solid: false, bevel: 0 }); k.lamp([0, -2.4, z], 0xffd0a0, 46, 13); }
}

// ---------------------------------------------------------------- towers and cables
function tower(k: Kit) {
  const L = 3.95, W = 1.9, T = 0.3, H = 3, run = H * 1.42, a = TZ - run / 2, b = TZ + run / 2, near = a - 0.75, far = b + 0.75, s = steel(), trim = steel(0.82);
  for (const g of [-1, 1]) {
    const x = g * CX, x0 = x - W, x1 = x + W, inner = -g;
    // down to the water
    for (const [w, d, y0, y1, m] of [[W * 2 + 0.8, L * 2 + 0.8, SEA + 8, -0.5, s], [W * 2 + 5, L * 2 + 6, SEA - 2, SEA + 8, paint("concrete", 0xc8c4bc)]] as const) k.box(m.surf, x, y0, TZ, w, y1 - y0, d, { tint: m.tint, bevel: 0.15 }); k.slab("tread", x0, x1, -0.5, 0.15, TZ - L, TZ + L, { bevel: 0 });
    for (let i = 0; i < TOP / H; i++) {
      const y = 0.15 + i * H - (i ? 0.15 : 0), y1 = (i + 1) * H - (i === TOP / H - 1 ? 0.6 : 0), up = i % 2 === 0, hole = { h: 1.5, sill: i ? 1.0 : 0.95 }, level = i * H;
      for (const e of [-1, 1] as const) { const door = e === inner && (level === 12 || level === 21) ? [{ at: level === 12 ? near : far, w: 1.5, h: 2.3 }] : !i ? [{ at: near, w: 1.5, h: 2.3 }] : []; const open = door.length ? [...door, { at: door[0]!.at < TZ ? TZ + 1.6 : TZ - 1.6, w: 3, ...hole }] : [{ at: TZ, w: 5.6, ...hole }]; k.wall(s.surf, "z", x + e * (W - T / 2), TZ - L, TZ + L, y, y1, T, open, { tint: s.tint }); k.wall(s.surf, "x", TZ + e * (L - T / 2), x0 + T, x1 - T, y, y1, T, [{ at: x, w: 2, ...hole }], { tint: s.tint }); }
      for (const p of [-1, 1]) for (const q of [-1, 1]) k.box(trim.surf, x + p * W, y, TZ + q * L, 0.5, y1 - y, 0.5, { tint: trim.tint, bevel: 0.03, solid: false }); for (const e of [-1, 1]) { k.box(trim.surf, x + e * (W + 0.02), y1 - 0.3, TZ, 0.16, 0.3, L * 2, { tint: trim.tint, solid: false, bevel: 0.02 }); k.box(trim.surf, x, y1 - 0.3, TZ + e * (L + 0.02), W * 2, 0.3, 0.16, { tint: trim.tint, solid: false, bevel: 0.02 }); }
      stairs(k, x + (up ? -0.8 : 0.8), i ? level : 0.15, up ? a : b, up ? "z+" : "z-", 1.4, i ? H : H - 0.15, { kind: "iron", rails: [1, -1], tint: 0xd8d8cc, run }); if (i < TOP / H - 1) landing(k, x0 + T, x1 - T, y1, up ? b : TZ - L + T, up ? TZ + L - T : a, { tint: 0xd8d8cc });
      if (i % 3 === 1) { k.box("lampWarm", x, level + 2.7, TZ + (up ? 1 : -1) * 3.4, 0.5, 0.06, 0.2, { solid: false, bevel: 0 }); k.lamp([x, level + 1.7, TZ], 0xffd0a0, 8, 7); }
    }
  }
  // galleries from leg to leg
  for (const y of [12, 21]) { const w = CX - W, o = w + T; k.slab("plating", -o, o, y - 0.1, y, TZ - 3.95, TZ + 3.95, { bevel: 0 }); k.slab(s.surf, -w, w, y - 2, y - 0.1, TZ - 3.95, TZ + 3.95, { bevel: 0.05, tint: s.tint }); for (const e of [-1, 1]) { const z = TZ + e * 3.85; for (const [p, q] of [[-w, -7], [-4.6, 4.6], [7, w]] as V2[]) k.slab(s.surf, p, q, y, y + 0.95, z - 0.1, z + 0.1, { bevel: 0.02, tint: shade(s.tint, 1.05) }); for (const [p, q] of [[-7, -4.6], [4.6, 7]] as V2[]) rail(k, [p, y, z], [q, y, z], "iron", own()); for (let x = -9; x <= 9; x += 3) k.slab(trim.surf, x - 0.12, x + 0.12, y - 1.95, y - 0.15, z + e * 0.1, z + e * 0.2, { bevel: 0, solid: false, tint: trim.tint }); for (const g of [-1, 1]) prism(k, s, "z", z - 0.5 * (e + 1) * 0.7, z + 0.5 * (1 - e) * 0.7, [[g * w, y - 2], [g * (w - 3.4), y - 2], [g * w, y - 5.4]]); }
    k.box("shutter", -1.6 + (y === 12 ? 0 : 3.2), y, TZ, 1.6, 1.9, 1.8, { tint: 0xd8d8cc, bevel: 0.03 }); }
  // the top
  const x1 = 15.4, hole: Rect[] = [-1, 1].map((g): Rect => [g * CX + 0.1, g * CX + 1.5, a, b - 0.2]); for (const [p, q, c, d] of around([-x1, x1, TZ - HALF, TZ + HALF], hole)) { k.slab("plating", p, q, TOP - 0.1, TOP, c, d, { bevel: 0 }); k.slab(s.surf, p, q, TOP - 0.6, TOP - 0.1, c, d, { bevel: 0, tint: s.tint }); } for (const g of [-1, 1]) { const [p, q, c, d] = hole[(g + 1) / 2]!; for (const x of [p, q]) rail(k, [x, TOP, c + 0.1], [x, TOP, d], "iron", 0xd8d8cc); rail(k, [p, TOP, d], [q, TOP, d], "iron", 0xd8d8cc); }
  k.slab(s.surf, -CX + W, CX - W, TOP - 2.6, TOP - 0.6, TZ - 3, TZ + 3, { tint: s.tint, bevel: 0.05 }); for (const e of [-1, 1]) { const z = TZ + e * (HALF - 0.12); for (const [p, q] of [[-x1, -13.6], [-11.4, -5.5], [-2.6, 2.6], [5.5, 11.4], [13.6, x1]] as V2[]) k.slab(s.surf, p, q, TOP, TOP + 0.95, z - 0.12, z + 0.12, { tint: s.tint, bevel: 0.02 }); for (const [p, q] of [[-5.5, -2.6], [2.6, 5.5]] as V2[]) rail(k, [p, TOP, z], [q, TOP, z], "iron", own()); k.slab(s.surf, e * (x1 - 0.12) - 0.12, e * (x1 - 0.12) + 0.12, TOP, TOP + 0.95, TZ - HALF, TZ + HALF, { tint: s.tint, bevel: 0.02 }); }
  // the machine house, the lamp on its roof and a flag
  k.box(s.surf, 0, TOP, TZ, 4.6, 2.5, 3, { tint: shade(own(), 1.08), bevel: 0.05 }); k.box("zinc", 0, TOP + 2.5, TZ, 5, 0.14, 3.4, { tint: 0xd8dcd8, bevel: 0.02 }); for (const e of [-1, 1]) k.box("pane", e * 1.2, TOP + 1.1, TZ, 0.9, 0.8, 3.04, { solid: false, bevel: 0 }); pole(k, paint("enamel", 0xe8e4d8), [0, TOP + 2.6, TZ], [0, TOP + 9, TZ], 0.07, true); k.drape([0.08, TOP + 8.8, TZ], [0.08, TOP + 6.9, TZ], [3.4, TOP + 6.7, TZ + 0.5], [3.4, TOP + 8.6, TZ + 0.5], 0.14, plan.by([RED, 0xf4ece0, RED], [GREEN, 0xf4ece0, GREEN]), 3); k.box("lampAmber", 1.8, TOP + 2.64, TZ, 0.4, 0.5, 0.4, { solid: false });
  for (const g of [-1, 1]) { k.box("shutter", g * 8, TOP, TZ + g * 1.2, 1.8, 1.1, 1, { tint: 0xd8d8cc, bevel: 0.03 }); lampPost(k, [g * 9.4, 0.0, TZ - 5.2], g > 0 ? -Math.PI / 2 : Math.PI / 2, { h: 7, on: true }); }
}
/** The big ropes. A tube to look at, a grated walk along the top to run on, hand lines you can jump over, and the wires that hold the road up. */
function cables(k: Kit) {
  const spans: V2[] = [[0, TZ - HALF], [TZ + HALF, ANCHOR]]; for (const g of [-1, 1]) for (const [from, to] of spans) {
    const n = Math.round((to - from) / 3), at = (i: number) => from + ((to - from) * i) / n, x = g * CX, R = 0.46;
    loft(k, "shipPaint", Array.from({ length: n + 1 }, (_, i) => { const z = at(i), y = cableY(z) - R - 0.1; return Array.from({ length: 12 }, (_, j): V3 => { const q = (j / 12) * 6.28318; return [x + Math.cos(q) * R, y + Math.sin(q) * R, z]; }); }), { tint: shade(own(), 1.05), crease: 0.3 });
    for (let i = 0; i < n; i++) { const [z0, z1] = [at(i), at(i + 1)], [y0, y1] = [cableY(z0), cableY(z1)]; prism(k, paint("plating", 0xd8dcd8), "x", x - 0.85, x + 0.85, [[z0, y0], [z1, y1], [z1, y1 - 0.08], [z0, y0 - 0.08]]); for (const e of [-0.8, 0.8]) { beam(k, paint("rubber", 0xd8d0c0), [x + e, y0 + 0.95, z0], [x + e, y1 + 0.95, z1], 0.03); k.box("enamel", x + e, y0 - 0.06, z0, 0.04, 1.02, 0.04, { solid: false, bevel: 0, tint: 0xd8d8cc }); } if (i % 3 === 1) k.cyl("shipPaint", x, y0 - R - 0.2, z0 - 0.35, R + 0.06, R + 0.06, 0.7, 12, { pitch: Math.PI / 2, solid: false, tint: shade(own(), 0.8) }); }
    for (let z = from ? 88 : 8; z < Math.min(to, SHORE); z += 8) { const y = cableY(z) - 0.9; if (y < 1.2) continue; for (const e of [-0.22, 0.22]) k.box("rubber", x + e, 0.1, z, 0.05, y - 0.1, 0.05, { solid: false, bevel: 0, tint: 0xd8d0c4 }); k.box("plating", x, 0.12, z, 0.8, 0.5, 0.5, { tint: 0xa8aca8, solid: false, bevel: 0.03 }); unseen(k, () => k.box("rubber", x, 0.1, z, 0.12, Math.min(3, y), 0.12, { bevel: 0 })); }
  }
  // paint on the way up says where it's worth stopping
  for (const g of [-1, 1]) for (const z of [30, 52]) { const y = cableY(z); k.box("shutter", g * CX - g * 0.75, y - 0.05, z, 0.35, 0.95, 1.2, { tint: 0xe8b43c, bevel: 0.03 }); }
}

// ---------------------------------------------------------------- what's stopped on it
function traffic(k: Kit) {
  const W = 0xe8e6e0; boxTruck(k, [-6.4, 0, 38], 1.15, { tint: own(), box: W, open: true }); bus(k, [6.7, 0, 45], 0.03, { tint: plan.by(0x2f5f8f, 0xb43a32) }); bus(k, [-7, 0, 63], 3.12, { tint: 0xe0a83a, school: true }); roofs(k); boxTruck(k, [5.4, 0, 98], 0.5, { tint: 0xb43a32, box: W, open: true }); van(k, [-2.6, 0, 27], 3.3, { tint: 0xd8dce0 }); van(k, [2.4, 0, 57], 0.1, { tint: 0xc8b04a, camper: true }); van(k, [-6.8, 0, 90], 3, { tint: 0x3f6f9a }); van(k, [7.6, 0, 112], 0.04, { tint: W });
  for (const [x, z, y, t, kind] of [[-7.4, 17, 3.2, 0xb43a32, "hatch"], [-2.4, 45, 3.1, 0x2f5f8f, "saloon"], [2.3, 39, -0.1, 0xe8e4da, "estate"], [-2.7, 71, 3, 0x4a6a4a, "hatch"], [2.6, 74, 0.2, 0xd9a13a, "saloon"], [7, 53.7, 0.05, 0x3a3f46, "estate"], [2.6, 88.5, -0.05, 0x7a2f3a, "hatch"], [-2.3, 97, 3.4, 0x8a9aa4, "pickup"], [2.4, 109, 0.1, 0x2f5f8f, "hatch"], [-7.6, 111, 3.14, 0xd9a13a, "saloon"]] as const) car(k, [x, 0, z], y, { tint: t, kind });
  // things people left when they got out to look
  for (const [x, z] of [[16.6, 20], [-16.6, 48], [16.6, 100]] as const) { bench(k, [x, 0.14, z], x > 0 ? -Math.PI / 2 : Math.PI / 2); } for (const [x, z, s] of [[14.9, 40, 1], [-14.9, 28, 1], [15, 60, 1], [-15, 94, 1], [15, 112, 1], [-15, 66, 1]] as const) { k.box("shutter", x, 0.14, z, 1.1 * s, 1.15, 1.9, { tint: 0xd8d4c8, bevel: 0.05 }); k.box("shutter", x, 1.29, z, 1.2, 0.08, 2, { tint: own(), bevel: 0.02 }); } for (const z of [24, 56, 108]) for (const g of [-1, 1]) lampPost(k, [g * 10.9, 0.14, z], g > 0 ? -Math.PI / 2 : Math.PI / 2, { h: 7.5 }); k.prop("football", 15.8, 0.14, 33, 0); k.prop("lifebuoy", 17.7, 0.7, 60, 1.57); k.prop("lifebuoy", -17.7, 0.7, 20, 1.57);
  // the sign over the road, which is also a place to lie down
  gantry(k, [-11.6, 54], [11.6, 54], 0.1, 6.4, { w: 1.7, tint: own() }); for (const s of ["z-", "z+"] as const) sign({ k, side: s, at: s === "z-" ? 53.05 : 54.95 }, s === "z-" ? plan.by("TOLL AHEAD", "TOLL AGAIN") : "KEEP MOVING", s === "z-" ? 5.4 : -5.4, 6.6, 0.8, { board: paint("wood", 0x2f5f4f) }); stairs(k, 13.4, 0.14, 44.6, "z+", 1.3, 6.26, { kind: "iron", rails: [1, -1], tint: 0xd8d8cc }); landing(k, 11.5, 14.1, 6.4, 53.45, 54.9, { rails: ["x1", "z1"], tint: 0xd8d8cc });
}

/** A bus and two lorries nose to tail under the tower. Up the estate car behind them and along the roofs. */
function roofs(k: Kit) {
  bus(k, [7, 0, 62.5], 0, { tint: 0x4a7a5a }); boxTruck(k, [7, 0, 74.5], 0, { tint: 0x4a6a4a, box: 0xc8d4d0 }); boxTruck(k, [7, 0, 82.5], 0, { tint: 0xd9a13a, box: 0xe8e2d4 });
  for (const [z, y] of [[67.6, 3.05], [70.8, 3.35], [75.9, 3.35], [78.8, 3.35]] as const) takeoff(k, [6.2, z], [7.8, z], y);
}
// ---------------------------------------------------------------- the shore
const wood = (x: number, z: number) => { const a = Math.abs(z), out = smooth(SIDE + 1, SIDE + 60, Math.abs(x)) + smooth(END + 2, END + 90, a), y = -0.12 + out * (16 + 34 * noise(x / 60 + 3, a / 60)); return SEA - 4 + (y + 4 - SEA) * smooth(100 + 12 * noise(x / 14, 5) - Math.max(0, Math.abs(x) - 30) * 0.12, SHORE - 0.5 + 3 * noise(x / 9, 2) * Math.min(1, Math.max(0, (Math.abs(x) - 24) / 10)), a); };
const land = { y: wood, at: (x: number, z: number, up = 0): V3 => [x, wood(x, z) + up, z], clear: () => 9, slope: () => 0 } as unknown as Land;
function shore(k: Kit) {
  k.field("meadow", { x0: -232, z0: 92, step: 4, nx: 116, nz: 50 }, wood, (x, z, y, n) => { const v = n[1] < 0.75 || y < -6 ? 0.75 : 1, r = 0.9 + 0.2 * noise(x / 13, z / 13); if (y < -3) return [0.8 * r, 0.62 * r, 0.7 * r]; const wood = smooth(0.4, 0.6, noise(x / 24 + 9, z / 24)) * (y > 3 ? 1 : 0); return [v * r * (0.8 - 0.4 * wood), v * r * (0.95 - 0.35 * wood), v * r * (0.95 - 0.35 * wood)]; }, { skip: (x, z) => Math.abs(x + 2) < 14 && z < SHORE - 1 && z > 100 });
  k.slab("concrete", -EDGE - 1.5, EDGE + 1.5, -14, -0.55, SHORE - 4, SHORE + 3, { tint: 0xd0ccc4, bevel: 0.05 }); k.slab("asphalt", -30, 30, -0.4, 0, SHORE + 0.3, END + 6, { bevel: 0, tint: 0xd0d0d4 }); for (const s of [-1, 1]) { k.slab("meadow", s * 30, s * (SIDE + 2), -0.5, 0.005, SHORE + 1, END + 6, { bevel: 0 }); k.slab("limewash", s * 30, s * 30.25, -0.4, 0.1, SHORE + 1, END, { tint: 0xe0dcd0, bevel: 0.02 }); k.wall("concrete", "x", SHORE + 1, s > 0 ? EDGE + 0.2 : -SIDE - 1, s > 0 ? SIDE + 1 : -EDGE - 0.2, -1, 1, 0.4, [], { tint: 0xd8d4cc }); }
  // anchor blocks, where the cables go to ground: a stair at the back, a wall to hide behind on top
  for (const g of [-1, 1]) { const x0 = Math.min(g * 9.5, g * 19), x1 = Math.max(g * 9.5, g * 19); prism(k, paint("concrete", 0xdcd6cc), "x", x0, x1, [[ANCHOR, 0], [ANCHOR, HIGH], [ANCHOR + 12, HIGH], [ANCHOR + 13.2, 0]]); for (const z of [ANCHOR + 0.12]) for (let x = x0 + 1.6; x < x1; x += 3.1) k.box("concrete", x, 0, z - 0.2, 0.5, HIGH - 0.4, 0.4, { solid: false, tint: 0xc8c2b8, bevel: 0.03 }); k.slab("concrete", x0 - 0.15, x1 + 0.15, HIGH - 0.35, HIGH + 0.0, ANCHOR - 0.15, ANCHOR + 12.1, { tint: 0xe8e2d8, bevel: 0.03 });
    for (const [a, b] of (g > 0 ? [[x0, CX - 1.1], [CX + 1.1, x1]] : [[x0, -CX - 1.1], [-CX + 1.1, x1]]) as V2[]) k.slab("concrete", a, b, HIGH, HIGH + 0.95, ANCHOR, ANCHOR + 0.35, { tint: 0xe8e2d8, bevel: 0.03 }); k.box("shipPaint", g * CX, HIGH, ANCHOR + 6.4, 2.2, 1.5, 3.4, { tint: own(), bevel: 0.1 }); beam(k, steel(), [g * CX, HIGH - 0.6, ANCHOR], [g * CX, HIGH + 0.6, ANCHOR + 4.6], 0.9, 0.9); const ox = g * 20; stairs(k, ox, 0, ANCHOR + 1.2, "z+", 1.6, HIGH, { m: paint("concrete", 0xd8d2c8), rails: [1, -1], rail: "bars", run: 8.6 }); k.slab("concrete", ox - 0.85, ox + 0.85, 0, HIGH, ANCHOR + 9.8, ANCHOR + 11.8, { tint: 0xd8d2c8, bevel: 0 }); sign({ k, side: "z-", at: ANCHOR - 0.3 }, g > 0 ? "NO CLIMBING" : "WE MEAN IT", g * 16, 3.4, 0.5, { board: paint("wood", 0xa8402f) }); k.prop("old_military_crate", g * 17, HIGH, ANCHOR + 3.4, 0.3); k.prop("old_military_crate", g * 11, HIGH, ANCHOR + 9.4, 1.4); }
  plaza(k); behindIt(k);
}
/** Seven lanes, six booths, one roof over the lot. */
function plaza(k: Kit) {
  const z = 129, y = 5.2, cream = paint("limewash", 0xf4ece0); k.slab(cream.surf, -24, 24, y - 0.5, y, z - 4, z + 4, { tint: cream.tint, bevel: 0.05 }); for (const e of [-1, 1]) { k.slab("shipPaint", -24.1, 24.1, y - 0.4, y - 0.1, z + e * 4.06 - 0.05, z + e * 4.06 + 0.05, { solid: false, bevel: 0, tint: own() }); for (const [a, b] of [[-24, -17], [-7.4, -1.6], [1.6, 7.4], [17, 24]] as V2[]) k.slab(cream.surf, a, b, y, y + 0.9, z + e * 3.85 - 0.12, z + e * 3.85 + 0.12, { tint: cream.tint, bevel: 0.02 }); }
  for (const x of [-20, -12.6, -5, 5, 12.6, 20]) {
    k.slab("concrete", x - 1, x + 1, 0, 0.22, z - 6.4, z + 6.4, { tint: 0xe0dcd4, bevel: 0.06 }); for (const e of [-1, 1]) { k.box("shipPaint", x, 0.2, z + e * 3.2, 0.36, y - 0.7, 0.36, { tint: own(), bevel: 0.03 }); k.cyl("shutter", x, 0.2, z + e * 5.8, 0.5, 0.5, 1.0, 14, { tint: 0xe8c040 }); k.cyl("shutter", x, 0.55, z + e * 5.8, 0.52, 0.52, 0.3, 14, { solid: false, tint: 0x33363a }); }
    // the booth: a door at the back, a hatch to the driver, a stool
    k.wall("panel", "z", x - 0.9, z - 1.4, z + 1.4, 0.2, 2.75, 0.1, [{ at: z + 0.2, w: 1.5, h: 1.1, sill: 1.0 }], { tint: 0xf0ece0 }); k.wall("panel", "z", x + 0.9, z - 1.4, z + 1.4, 0.2, 2.75, 0.1, [{ at: z + 0.2, w: 1.5, h: 1.1, sill: 1.0 }], { tint: 0xf0ece0 }); k.wall("panel", "x", z - 1.4, x - 0.9, x + 0.9, 0.2, 2.75, 0.1, [{ at: x, w: 1.2, h: 1.1, sill: 1.0 }], { tint: 0xf0ece0 }); k.box("zinc", x, 2.75, z, 2.2, 0.12, 3.3, { tint: own(), bevel: 0.02 }); k.box("wood", x, 0.95, z - 1.1, 1.6, 0.08, 0.5, { solid: false, tint: 0xa87850 });
    for (const e of [-1, 1]) { const px = x + 1.0 * Math.sign(-x || 1); if (e > 0) continue; k.box("shutter", px, 0.2, z + 2.2, 0.24, 1.0, 0.3, { tint: 0xe8c040, bevel: 0.03 }); for (let i = 0; i < 6; i++) k.box("enamel", px + Math.sign(-x || 1) * (0.3 + i * 0.55), 1.05 + (Math.abs(x) === 5 ? 0 : i * 0.5), z + 2.2, 0.56, 0.1, 0.05, { solid: false, bevel: 0, roll: Math.abs(x) === 5 ? 0 : Math.sign(-x || 1) * 0.74, tint: i % 2 ? 0xc8402f : 0xf4f0e8 }); }
  }
  for (const x of [-16.3, -8.8, 0, 8.8, 16.3]) { sign({ k, side: "z-", at: z - 4.1 }, x ? "SHUT" : "ANY COINS", x, y - 0.42, 0.24, { board: paint("wood", x ? 0xa8402f : 0x3f7a4a) }); tubes(k, x, y - 0.56, z, 0.4, 0.06, 1.8); if (Math.abs(x) < 12) k.lamp([x, y - 1.9, z], 0xffd8a8, 16, 9); } sign({ k, side: "z+", at: z + 4.1 }, plan.by("RED END", "GREEN END"), 0, y + 0.25, 1.1, { board: paint("wood", own()) });
  stairs(k, 24.9, 0, z - 4.2, "z+", 1.5, y, { kind: "iron", rails: [1, -1], tint: 0xd8d8cc }); landing(k, 24, 25.7, y, z + 3.18, z + 4.6, { rails: ["x1", "z1"], legs: 0, tint: 0xd8d8cc }); k.box("shutter", -13, y, z, 2.4, 1.2, 1.8, { tint: 0xc8ccc8, bevel: 0.04 }); k.box("shutter", 12, y, z + 0.6, 2, 1.3, 1.6, { tint: 0xc8ccc8, bevel: 0.04 });
  takeoff(k, [7.9, z - 3.86], [9.7, z - 3.86], y);
  car(k, [0.4, 0, 136.6], 0.1, { tint: 0x7a2f3a, kind: "estate" }); boxTruck(k, [8.8, 0, 119.5], 0, { tint: 0x2f5f8f, box: 0xe8e6de }); van(k, [-9, 0, 137.6], 3.1, { tint: 0xe8e4da }); car(k, [-16.4, 0, 124.4], 3.16, { tint: 0xd9a13a, kind: "hatch" }); barriers(k, yard, [[-28, 124], [-28, 134]]); barriers(k, yard, [[20, 122.6], [28, 122.6]]);
}
function behindIt(k: Kit) {
  const st: Style = { ...STYLES.chalet, upper: paint("siding", plan.by(0xe8c8b0, 0xb8d4cc)), base: { ...paint("blocks", 0xd8d4cc), high: 0.9 } };
  // the toll keeper's house one side, the cafe with the view the other
  const h = building(k, { x0: 29, x1: 41.4, z0: 140, z1: 150, floors: 2, style: { ...st, roof: { kind: "flat", m: paint("tarRoof") } }, doors: [["x-", 146.5], ["z-", 33.5]], windows: [["x-", 143, 1], ["z-", 34, 1], ["z-", 38, 1]], stairs: [{ side: "x+", from: 141.6, toward: "+" }], dress: ["office", "bedroom"], gaps: [["z-", 34.5, 2.4]] }); plan.guard(h.windows[1]!); sign({ k, side: "x-", at: 29 }, "TOLL HOUSE", 143, 3.0, 0.4, { board: paint("wood", own()) });
  building(k, { x0: -42, x1: -29, z0: 141, z1: 150, floors: 1, style: { ...STYLES.modern, storey: 3.4 }, doors: [["x+", 145.5], ["z-", -38.5]], windows: [["z-", -33.5], ["x+", 148]], stairs: [{ side: "x-", from: 142.4, toward: "+" }], dress: ["tavern"] }); sign({ k, side: "x+", at: -29 }, "LAST TEA", 143, 2.75, 0.45, { board: paint("wood", own()) }); for (const [x, z] of [[-34, 137], [-39, 136.6]] as const) k.prop("wooden_picnic_table", x, 0, z, 0.3 + x);
  // a screen of trees, a wall and parked lorries between the plaza and where people start
  boxTruck(k, [-4, 0, 153.6], 1.6, { tint: own(), box: 0xe8e6de }); boxTruck(k, [5, 0, 153.2], 1.5, { tint: 0x4a6a4a, box: 0xd8dcd4 }); bus(k, [18.4, 0, 155.4], 1.5, { tint: own(), shut: true }); bus(k, [-17.4, 0, 155], 1.62, { tint: 0xe8e4d8, shut: true }); stoneWall(k, yard, [[-44, 154.4], [-31.4, 154.4]], { h: 1.6 }); stoneWall(k, yard, [[31.4, 154.4], [44, 154.4]], { h: 1.6 });
  car(k, [-24.6, 0, 163], 1.4, { kind: "estate" }); car(k, [24, 0, 164.6], 1.7, { kind: "hatch" }); van(k, [13, 0, 165.6], 1.5, { tint: 0xe8e6e0 }); crates(k, [9, 0, 160.6], 0.3, 4); barrels(k, [-9, 0, 166], 4); tank(k, 38, 0, 161, { r: 1.5, legs: 3, high: 2.2 }); pallet(k, [-8, 0, 159.4], 0.2, { load: "sacks" }); lampPost(k, [0, 0, 158], 0, { h: 6, on: true });
  for (const s of [-1, 1]) { fence(k, yard, [[s * (SIDE - 0.4), 122], [s * (SIDE - 0.4), END]], { kind: "rail" }); for (const [x, z] of [[34, 125], [41, 130], [33.4, 134], [43, 137], [43.6, 157], [35, 158], [32.6, 165]] as const) pine(k, [s * x, 0, z], { h: k.rand(8, 13), scots: true }); for (const [x, z] of [[37, 127], [31.6, 129], [39, 134.4], [40, 165], [28.6, 160]] as const) bush(k, [s * x, 0, z], { cell: "olive" }); }
  for (let i = 0; i < 190; i++) { const x = k.rand(-190, 190), z = k.rand(124, 280); if (Math.abs(x) < SIDE + 3 && z < END + 8) continue; const y = wood(x, z); if (y > -2) pine(k, [x, y - 0.2, z], { h: k.rand(9, 16), far: true }); } stones(k, land, 60, 116, 14, 20); stones(k, land, -60, 116, 14, 20); k.slab("asphalt", -7, 7, -0.6, -0.05, END + 6, 330, { bevel: 0, solid: false });
}

// ---------------------------------------------------------------- the middle, where the paint changes
function middle(k: Kit) {
  // the painters' scaffold: two runs of it with a deck between, over both roads
  for (const e of [-1, 1]) without(k, [[e * 1.4 - 0.06, e * 1.4 + 0.06, 6.95, 7.93, -1.37, 1.37]], () => scaffold(k, e > 0 ? 1.4 : -9.4, e > 0 ? 9.4 : -1.4, 0, -1.4, 1.4, 3, { lift: 2.3, open: e > 0 ? "z+" : "z-", netting: e > 0 ? RED : GREEN })); landing(k, -1.6, 1.6, 6.9, -1.4, 1.4, { kind: "wood", rails: ["z0", "z1"] });
  for (const [x, z, t] of [[-10, 3.4, RED], [-9.2, 3.8, GREEN], [10, -3.6, RED], [3, 4.2, GREEN], [-3.4, -4, RED], [2.4, 4.9, RED]] as const) { k.cyl("shutter", x, 0, z, 0.3, 0.3, 0.42, 14, { tint: 0xc8ccc8 }); k.cyl("shipPaint", x, 0.42, z, 0.26, 0.26, 0.01, 14, { solid: false, tint: t }); } for (const [x, z, r, t] of [[-9, 4.6, 0.9, GREEN], [3.4, 5.6, 0.7, RED], [9, -5.2, 1.1, RED]] as const) k.cyl("shipPaint", x, 0.003, z, r, r * 0.8, 0.008, 12, { solid: false, tint: t });
  excavator(k, [-6.4, 0, 8.4], 0.4, { turn: 1.2 }); car(k, [6.2, 0, -8.4], 0.2, { kind: "pickup", tint: 0xe8e4da }); crates(k, [5, 0, 7.6], 0.3, 5); crates(k, [-5, 0, -7.8], 0.3, 5); for (const e of [-1, 1]) { barriers(k, yard, [[e * 2.4, 6 * e], [e * 2.4 + 2, 6 * e]], "striped"); k.box("concrete", e * 16, 0.14, e * 5, 1.4, 1, 1, { tint: 0xd8d4cc, bevel: 0.05 }); }
  // up onto the cables at their lowest
  for (const g of [-1, 1]) { landing(k, g * CX - 0.9, g * CX + 0.9, SAG + 0.01, -1.6, 1.6, { legs: 0.14, tint: 0xd8d8cc }); stairs(k, g * (CX + 0.9 + 2.66), 0.14, 0.5, g > 0 ? "x-" : "x+", 1.6, SAG - 0.13, { kind: "iron", rails: [1, -1], tint: 0xd8d8cc }); }
  crates(k, [-2.6, LOW, 1], 0.4, 4); barrels(k, [3, LOW, -1.4], 4);
  // the water, a long way down, and what's on it
  k.slab("sea", -240, 240, SEA - 1, SEA, -330, 330, { bevel: 0, solid: false }); horizon(k, "sea", { r: 420, y: SEA - 0.4 }); horizon(k, "mountains", { r: 520, y: SEA, high: 0.6, tint: 0xd8e0e4 }); fishingBoat(k, [52, SEA, 30], 0.7); fishingBoat(k, [-70, SEA, -40], 2.4); fishingBoat(k, [120, SEA, -90], 1.9);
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
  bounds: { min: [-SIDE - 1, -8, -END - 1], max: [SIDE + 1, 34, END + 1] }, wide: { cell: 1, roof: 31, reach: 2.2, snipers: 4 }, uniform: { enemy: 0x3a4652, friend: 0xd8a860 },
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
