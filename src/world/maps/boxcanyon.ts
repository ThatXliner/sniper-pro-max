import type { Kit, MapPlan } from "../kit";
import { building, STYLES, type Built, type Style } from "../parts/buildings";
import { beam, IRON, paint, pole, type V2, type V3 } from "../parts/forms";
import { bush, clump, deadTree, tufts } from "../parts/green";
import { boulder, clamp, ground, mix, noise, scatter, smooth, stones } from "../parts/ground";
import { instead, seen } from "../parts/hand";
import { flats, type Flat } from "../parts/hung";
import { item, signboard } from "../parts/inside";
import { placed, skin } from "../parts/mesh";
import { lit } from "../parts/moods";
import { Plan } from "../parts/plan";
import { lattice } from "../parts/steel";
import { boxTruck, van } from "../parts/vehicles";
import { landing, ramp, takeoff } from "../parts/ways";
import { barrels, barriers, crate, crates, sandbags, tent, umbrella } from "../parts/yard";
import { canyon, cave, chimney, collar, hoodoo, mesa, pebbles, span, stations, within, without, worn, type Tube, spine } from "./boxcanyon/rock";
import * as up from "./boxcanyon/props";
import * as rooms from "./boxcanyon/rooms";

/*
 * A red canyon shut at both ends. One film crew is making Mars at the south end; the other is making the moon at the north, and has painted the desert grey.
 * South (z > 0) is drawn and mirrored. West is the ledge that climbs from the floor to the stone bridge, east the caves that do the same inside the rock, and between them the track, the creek bed and the hats: standing stones a jump apart, down from the ledge.
 */
const plan = new Plan("mirror"), DECK = 13.2, B = 1, SHELF = 6.5;

// ---------------------------------------------------------------- the lie of the land
const HALF: V2[] = [[-45, 0], [-46, 14], [-50, 28], [-54, 43], [-55, 60], [-54, 76], [-50, 92], [-41, 106], [-27, 114], [-8, 117], [12, 116], [30, 113], [42, 104], [49, 92], [50, 80], [47, 66], [43, 53], [39, 40], [36, 26], [34, 12], [33, 0]], LOOP: V2[] = [...HALF, ...HALF.slice(1, -1).reverse().map(([x, z]): V2 => [x, -z])];
const CREEK: V2[] = [[38, 86], [34, 74], [31, 61], [26, 47], [21, 34], [19, 20], [23, 9], [24, 0]], TRACK: V2[] = [[11, 80], [3, 70], [-6, 60], [-8, 46], [-13, 30], [-21, 14], [-22, 0]], both = (l: V2[]): V2[] => [...l, ...l.slice(0, -1).reverse().map(([x, z]): V2 => [x, -z])];
const creekX = (z: number) => { const a = Math.abs(z), i = CREEK.findIndex((p) => p[1] <= a); if (i <= 0) return CREEK[0]![0]; const p = CREEK[i - 1]!, q = CREEK[i]!; return mix(q[0], p[0], (a - q[1]) / (p[1] - q[1])); };
/** The canyon floor: a long swell across each half, so you never see the whole of it, and dips to run in. */
const roll = (x: number, z: number) => { const a = Math.abs(z), flat = smooth(76, 90, a), off = smooth(3, 12, Math.abs(x - creekX(z))); return mix((noise(x / 17 + 5, a / 15) - 0.5) * 2.6 + (0.4 + 2.8 * off) * Math.exp(-(((a - 37 - x * 0.12) / 10) ** 2)) + 0.9 * off * Math.exp(-((x + 30) ** 2 + (a - 62) ** 2) / 160), 0.4 + 0.5 * noise(x / 14, a / 14), flat); };
const LEDGE = (z: number) => clamp(DECK * (1 - (Math.abs(z) - 10) / 66), -3, DECK);
const S = stations(LOOP, roll, (x, z) => (x < -20 ? { y: LEDGE(z), w: SHELF - 1.2 * smooth(20, 45, Math.abs(z)) + 1.6 * smooth(12, 0, Math.abs(z)) } : { y: -3, w: 0.6 }), (x, z) => 23 + 7 * noise(x / 15, Math.abs(z) / 15));
const behind = (x: number, z: number) => { let d = Infinity, out = 0; for (const s of S) { const q = (x - s.p[0]) ** 2 + (z - s.p[1]) ** 2; if (q < d) { d = q; out = -((x - s.p[0]) * s.n[0] + (z - s.p[1]) * s.n[1]); } } return out; };
const GREY = (x: number, z: number) => smooth(44, 58, -z + 7 * (noise(x / 9, z / 9) - 0.5)) * smooth(110, 60, -z - 40) + smooth(70, 74, -z);
/** How far into the rock each corner of the land is, kept because it's slow to work out. */
const SUNK = new Float32Array(66 * 122).fill(9), sunk = (x: number, z: number) => (z / 2 + 60) * 66 + x / 2 + 32;
const land = ground({
  x: [-60, 60], z: [-120, 120], step: 2, s: "sand", tint: 0xd8a888, beyond: 0, steep: null, rim: null,
  height: (x, z) => { const b = behind(x, z); if (!(x % 2) && !(z % 2)) SUNK[sunk(x, z)] = b; return mix(roll(x, z), -2.6, smooth(1.5, 4, b)); },
  ways: [{ pts: both(TRACK), w: 3, s: "grit", tint: 0xd8906c, track: true, shoulder: 3 }],
  rivers: [{ pts: both(CREEK), w: 3.4, depth: 1.5, bank: 3.4, bed: "cracked", dry: true, level: -0.5 }],
  pads: [1, -1].flatMap((s) => [{ x: 15, z: s * 93, w: 28, d: 24, y: B - 0.03, fade: 6 }, { x: -20, z: s * 92, w: 24, d: 18, y: 0.8, fade: 6 }]),
  patches: [
    { s: "cracked", tint: 0xe8a07c, where: (x, z) => smooth(0.62, 0.78, noise(x / 11 + 3, Math.abs(z) / 13)) * 0.9 }, { s: "grit", tint: 0xd08c68, where: (x, z) => smooth(0.5, 0.7, noise(x / 8 + 9, Math.abs(z) / 8 + 2)) * 0.8 },
    { s: "grit", tint: 0xb4c4e6, where: (x, z) => clamp(GREY(x, z)) },
  ],
});
const at = (x: number, z: number, up = 0): V3 => land.at(x, z, up);
/** Land that lies inside the canyon wall or under the ledge, where nobody will ever see it. */
const inside = (x: number, _y: number, z: number) => { const q = sunk(Math.floor(x / 2) * 2, Math.floor(z / 2) * 2), deep = x < -20 && Math.abs(z) < 56 ? -3 : 3; return SUNK[q]! > deep && SUNK[q + 1]! > deep && SUNK[q + 66]! > deep && SUNK[q + 67]! > deep; };

// ---------------------------------------------------------------- caves
/** Up through the rock from the floor by the base to the far end of the bridge. Drawn whole, because both halves are one cave. */
const rise = (z: number) => { const a = Math.abs(z), y = a > 60 ? mix(1.1, 0.2, (a - 60) / 12) : a > 34 ? mix(8, 1.1, (a - 34) / 26) : a > 27 ? 8 : a > 9 ? mix(DECK, 8, (a - 9) / 18) : DECK; return y; };
const bore = (pts: V2[], y: (x: number, z: number) => number, gap = 1.4): V3[] => pts.flatMap((p, i) => { const q = pts[i + 1]; if (!q) return [[p[0], y(...p), p[1]] as V3]; const n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / gap); return Array.from({ length: n }, (_, j): V3 => { const x = mix(p[0], q[0], j / n), z = mix(p[1], q[1], j / n); return [x, y(x, z), z]; }); });
const MAIN: V2[] = [[44, 74], [50, 69.5], [54, 63], [55.5, 54], [55, 44], [53.5, 34], [53, 27], [51, 17], [49, 8], [48, 0]], CHAMBER: V2 = [48, 0];
const main: Tube = { path: bore(both(MAIN), (_, z) => rise(z)), r: () => 2.9, h: () => 3.7 }; { const n = main.path.length - 1, room = (t: number) => smooth(13, 3, Math.abs(main.path[Math.round(t * n)]![2])); main.r = (t) => 2.9 + 5.2 * room(t); main.h = (t) => 3.7 + 4.2 * room(t); }
const door: Tube = { path: bore([[43, 0], [33.6, 0]], () => DECK + 0.02), r: () => 2.7, h: () => 3.6 };
const window = (s: number): Tube => ({ path: bore([[51.2, s * 30.4], [35, s * 30.4]], (x) => mix(roll(36, 30) + 0.25, 8.02, clamp((x - 36.5) / 13.5))), r: () => 2.5, h: (t) => 3.4 + 0.8 * t });
const TUBES = [main, door, window(1), window(-1)], SKY = 2.4;
/** Where a cave's own wall would show outside the thick rock round the way in, or hang across the daylight shaft. */
const inRock = (i: number, p: V3) => (i === 0 ? (Math.abs(p[2]) > 66 && p[0] - 46 - 0.75 * (Math.abs(p[2]) - 72.3) < -1.2) || (p[1] > DECK + 5 && Math.hypot(p[0] - CHAMBER[0], p[2]) < SKY + 1.5) : p[0] < (i === 1 ? 34.4 : 36.7));
function caves(k: Kit) {
  const well = (p: V3) => p[1] > DECK + 5.5 && Math.hypot(p[0] - CHAMBER[0], p[2]) < SKY + 0.5;
  canyon(k, S, (p) => p[0] > 28 && (TUBES.some((t) => within(t, p, -0.4)) || well(p)), (p) => p[0] > 45 && p[1] < 5 && Math.abs(Math.abs(p[2]) - 68.2) < 1.6 && within(main, p, -1.3), (x, z) => clamp(GREY(x, z)));
  TUBES.forEach((t, i) => cave(k, t, (p) => TUBES.some((o, j) => j !== i && within(o, p, 0.15)) || well(p), i * 7 + 1, (p) => inRock(i, p))); chimney(k, ...CHAMBER, SKY, DECK + 6.4, 31);
  k.clip(CHAMBER[0] - 4, CHAMBER[0] + 4, DECK + 8.5, DECK + 9.5, -4, 4);
  for (const s of [-1, 1]) { collar(k, [46, rise(72) + 0.1, s * 72.3], [1, -0.75 * s], 3, 3.8, 1.25, s + 3); collar(k, [36.7, roll(36, 30) + 0.2, s * 30.4], [1, 0], 2.6, 3.7, 1.15, s + 6); collar(k, [50.6, 8, s * 30.4], [1, 0], 2.5, 3.4, 0.55, s + 9); }
  collar(k, [34.4, DECK, 0], [1, 0], 2.8, 3.7, 1, 2); collar(k, [40.8, DECK, 0], [1, 0], 2.8, 3.7, 0.7, 5);
  // whoever strings the lights has been all the way through
  const lamp = (p: V3, power: number, radius: number) => { k.lamp(p, 0xffd2a0, power * 1.7, radius); k.cyl("lampAmber", p[0], p[1] + 0.02, p[2], 0.09, 0.11, 0.16, 8, { solid: false }); k.cyl("enamel", p[0], p[1] + 0.18, p[2], 0.2, 0.06, 0.12, 10, { solid: false, tint: IRON }); };
  const line = (s: number) => ([[51.6, 67, 2.7], [55, 56, 2.8], [55.2, 45, 2.8], [53.4, 33, 2.8], [52, 21, 2.8], [44, 30.4, 2.9]] as const).map(([x, z, up]): V3 => [x, (x === 44 ? 5.6 : rise(z)) + up, s * z]), room = ([[43.6, 4], [52, -4.4], [52.4, 4.6]] as const).map(([x, z]): V3 => [x, DECK + 3.4, z]);
  for (const s of [-1, 1]) for (const p of line(s)) lamp(p, 30, 10); for (const p of room) lamp(p, 34, 12);
  seen(k, (g) => { for (const s of [-1, 1]) { line(s).forEach((p, i, l) => rooms.cord(g, p, i > 4 ? 0.7 : 1.1, i < 4 ? l[i + 1] : undefined)); rooms.drift(g, [35, roll(36, 30) + 0.25, s * 30.4], 2.6, land.y, (p) => { const v = 0.94 + 0.14 * noise(p[0] / 4, p[2] / 4); return [1.02 * v, 0.86 * v, 0.75 * v]; }); rooms.chocks(g, [54.8, rise(47) + 0.03, s * 47], s as 1 | -1); } for (const p of room) rooms.cord(g, p, 3.2); });
}

// ---------------------------------------------------------------- the bridge
const arcs = [[-22.5, 15.5], [17.5, 16.3]] as const, under = (x: number) => { for (const [c, a] of arcs) { const t = (x - c) / a; if (Math.abs(t) < 1) return -2 + (DECK - 0.6) * (1 - Math.abs(t) ** 2.6) ** 0.62; } return -2.4; };
function bridge(k: Kit) {
  span(k, -40.4, 35, () => 0, () => DECK + 0.05, 3, under);
  worn(k, (k) => boulder(k, [-3, DECK - 0.1, 0], 1.25, 3, { s: "cliff", tint: 0xf0a888 }));
  // rocks along the top: never a whole line of them, and always from both sides
  spine(k, -37.5, -5.2, 0, DECK, 2.8, 3); spine(k, -0.8, 31.6, 0, DECK, 2.8, 8); for (const s of [-1, 1]) spine(k, -49.5, -43.6, s * 11.3, 17, 3.2, 5); for (const [x, z, r] of [[-14.5, -2.7, 0.6], [8, 2.7, 0.6]] as const) worn(k, (k) => boulder(k, [x, DECK - 0.1, z], r, 1.25, { s: "cliff", tint: 0xf0a888 }));
}

// ---------------------------------------------------------------- one film crew
const st = (): Style => ({ ...STYLES.modern, storey: 3.8, wall: paint("enamel", 0xf6f2ea), upper: undefined, base: { ...paint("enamel", plan.by(0xe0703a, 0x3f8fa0)), high: 0.9 }, trim: paint("enamel", plan.by(0xd8642c, 0x2f8094)), frame: 0x3a4044, inner: paint("enamel", 0xf0ece4), floor: paint("tread", 0xd8d4cc), window: { ...STYLES.modern.window, w: 1.7, h: 1.4, sill: 0.95, every: 5 }, door: { kind: "panel", w: 1.6, h: 2.4, tint: plan.by(0xd8642c, 0x2f8094) }, roof: { kind: "flat", m: paint("concrete", 0xe8e0d4) } });
interface Camp { hall: Built; tower: Built }
function base(k: Kit): Camp {
  const style = st(), F = 3.8, hall = building(k, { x0: 4, x1: 24, z0: 83, z1: 95, y: B, floors: 1, style, doors: [["z-", 7.5], ["z-", 19.5], ["z+", 8], ["x-", 91.6]], windows: [["z-", 13.5], ["x+", 89]], dress: ["barracks"], walls: [["z", 13.6, [92.4]]], gaps: [["x-", 86.2, 2.2], ["x+", 91, 2.2], ["z-", 10, 2], ["z-", 18, 2]] });
  const tower = building(k, { x0: 16, x1: 24, z0: 95, z1: 103.6, y: B, floors: 2, style, doors: [["z+", 18.4], ["z-", 18, 1]], windows: [["x-", 99, 1], ["z+", 18.4, 1]], stairs: [{ side: "x+", from: 102.3, toward: "-" }], dress: ["store", "office"], head: "open", gaps: [["z-", 20, 2.4]] });
  // two ways up outside, one from the back and one from the front
  const deck = { kind: "steel", legs: B } as const; ramp(k, [2.9, B, 95.4], [2.9, B + F, 88.2], 1.9, { m: paint("tread"), rails: "iron" }); landing(k, 1.95, 4.02, B + F, 85, 88.2, { ...deck, rails: ["x0", "z0"] }); ramp(k, [25.1, B, 81.6], [25.1, B + F, 89], 1.9, { m: paint("tread"), rails: "iron" }); landing(k, 23.98, 26.05, B + F, 89, 92.6, { ...deck, rails: ["x1", "z1"] });
  // the dish: which way home is, from anywhere
  lattice(k, 30.5, B, 98, 7, 2, 1.1, { tint: 0xe8e4dc }); dish(k, [30.5, B + 8.4, 98], 4.2, plan.by(0xe0703a, 0x3f8fa0)); instead(k, () => k.box("enamel", 28.4, B, 98.8, 1.2, 1.5, 0.7, { tint: 0xd8d4cc }), (g) => placed(g, [28.4, B, 98.8], 0, () => up.cabinet(g, 1.2, 1.5, 0.7)));
  pole(k, paint("enamel", 0xe8e4dc), [5, B + F, 94], [5, B + F + 7, 94], 0.06); k.drape([5.05, B + F + 6.9, 94], [5.05, B + F + 5.3, 94], [8, B + F + 5.2, 93.6], [8, B + F + 6.8, 93.6], 0.14, plan.by([0xe0602c, 0xf6eedc, 0xe0602c], [0x3f8fa0, 0xf6eedc, 0x3f8fa0]), 3);
  k.prop("exterior_aircon_unit", 8, B + F, 91.6, 0); crate(k, [21, B + F, 85.6], 1.1, 0.2); crate(k, [12.4, B + F, 90], 1.1, -0.1); instead(k, () => k.box("enamel", 15, B + F, 91.5, 2.4, 1.1, 1.2, { tint: 0xc8ccc8, bevel: 0.03 }), (g) => placed(g, [15, B + F, 91.5], 0, () => up.plant(g, 2.4, 1.1, 1.2))); seen(k, (g) => { up.roof(g, B + F); rooms.base(g, B, B + F); });
  return { hall, tower };
}
/** A radio dish, looking up at nothing. */
function dish(k: Kit, p: V3, r: number, tint: number) {
  const N = 20, tip = 0.62, put = (a: number, q: number, up: number): V3 => { const x = Math.cos(a) * q, y = up, z = Math.sin(a) * q; return [p[0] + x, p[1] + y * Math.cos(tip) + z * Math.sin(tip), p[2] + z * Math.cos(tip) - y * Math.sin(tip)]; };
  instead(k, () => { for (const [back, t] of [[0, 0xf4f0e8], [0.12, tint]] as const) skin(k, "enamel", Array.from({ length: N + 1 }, (_, i) => [0.02, 0.3, 0.6, 0.85, 1].map((q) => put((-(i % N) / N) * Math.PI * 2, r * q, 1.5 * q * q - back))), { closed: false, flip: !back, crease: 0.5, tint: t });
  for (let i = 0; i < 3; i++) beam(k, paint("enamel", 0xd8d4cc), put(i * 2.09, r * 0.86, 1.1), put(0, 0, 3.1), 0.08); k.box("enamel", ...put(0, 0, 2.9), 0.5, 0.5, 0.5, { tint: 0x3a4044, solid: false }); k.cyl("enamel", p[0], p[1] - 1.5, p[2], 0.55, 0.4, 1.5, 12, { tint: 0xd8d4cc }); }, (g) => up.dish(g, p, put, r, tint));
}
/** Four legs, a tin can and a ladder. One is painted for the moon and one for Mars, and neither has been anywhere. */
function lander(k: Kit, x: number, z: number) {
  const y = land.y(x, z); instead(k, () => { const foil = paint("zinc", plan.by(0xe8a050, 0xf0d070)), skinned = paint("enamel", plan.by(0xe88850, 0xf4f4f0)), dark = paint("enamel", 0x3a4044);
  k.cyl(foil.surf, x, y + 1.95, z, 2.5, 2.5, 1.5, 8, { tint: foil.tint, yaw: 0.39 }); k.cyl("tread", x, y + 3.45, z, 2.75, 2.75, 0.1, 8, { yaw: 0.39 }); k.cyl(skinned.surf, x, y + 3.55, z - 0.3, 1.5, 1.35, 1.5, 8, { tint: skinned.tint, yaw: 0.39 }); k.cyl("enamel", x, y + 5.05, z - 0.3, 0.6, 0.5, 0.25, 10, { tint: 0xd8d4cc }); k.cyl("enamel", x, y + 1.1, z, 1.05, 0.5, 0.85, 14, { tint: 0x4a4e52 });
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const) { const u = x + a * 3, v = z + b * 3, g = land.y(u, v); pole(k, paint("zinc", 0xe0dcd0), [x + a * 1.7, y + 3.1, z + b * 1.7], [u, g + 0.2, v], 0.13, true); beam(k, foil, [x + a * 1.6, y + 2, z + b * 1.6], [x + a * 2.7, g + 0.9, z + b * 2.7], 0.08); k.cyl("zinc", u, g - 0.05, v, 0.5, 0.42, 0.2, 12, { solid: false, tint: 0xe0dcd0 }); }
    for (const e of [-0.6, 0.6]) k.box("glass", x + e, y + 4.1, z + 1.03, 0.5, 0.55, 0.1, { solid: false, yaw: 0 }); pole(k, dark, [x + 1, y + 5, z - 0.6], [x + 1.2, y + 6.8, z - 0.6], 0.03);
  }, (g) => up.lander(g, x, y, z, land.y));
  ramp(k, [x, land.y(x, z + 7.6) + 0.04, z + 7.6], [x, y + 3.52, z + 2.5], 1.3, { m: paint("tread"), cleats: true }); instead(k, () => k.drape([x - 2.45, y + 3.1, z + 1], [x - 2.45, y + 2.1, z + 1], [x - 2.45, y + 2.1, z - 0.8], [x - 2.45, y + 3.1, z - 0.8], 0.02, plan.by([0xe0602c, 0xf6eedc], [0x3f8fa0, 0xf6eedc]), 3), () => {});
}
/** Panels to the sun: something to hide behind that you can see under. */
function solar(k: Kit, x: number, z: number, yaw: number) { const y = land.y(x, z), c = Math.cos(yaw), s = Math.sin(yaw); instead(k, () => { k.box("enamel", x, y + 0.75, z, 4.2, 0.09, 2.3, { yaw, pitch: 0.5, tint: 0xe0dcd4, bevel: 0 }); for (let i = 0; i < 4; i++) for (const j of [-0.55, 0.55]) k.box("glass", x + c * (-1.55 + i * 1.03) + s * j * 0.88, y + 0.83 - j * 0.48, z - s * (-1.55 + i * 1.03) + c * j * 0.88, 0.95, 0.03, 1.02, { yaw, pitch: 0.5, tint: 0x5a78c8, bevel: 0, solid: false }); for (const e of [-1.6, 1.6]) { beam(k, paint("zinc"), [x + c * e, y - 0.2, z - s * e], [x + c * e, y + 0.8, z - s * e], 0.1); } }, (g) => placed(g, [x, y, z], yaw, () => up.solar(g))); }
/** A lamp on a stand, for pretending it's day in the day. */
function flood(k: Kit, x: number, z: number, h: number, to: V2) { const y = land.y(x, z), yaw = Math.atan2(to[0] - x, to[1] - z); instead(k, () => { for (let i = 0; i < 3; i++) { const a = i * 2.09 + yaw; pole(k, paint("enamel", IRON), [x + Math.cos(a) * 0.7, land.y(x + Math.cos(a) * 0.7, z + Math.sin(a) * 0.7), z + Math.sin(a) * 0.7], [x, y + 1.3, z], 0.025); } pole(k, paint("enamel", IRON), [x, y + 0.6, z], [x, y + h, z], 0.04); k.box("enamel", x, y + h, z, 0.95, 0.7, 0.35, { yaw, pitch: 0.25, tint: 0x3a4044, solid: false }); k.box("lampWarm", x + Math.sin(yaw) * 0.2, y + h + 0.03, z + Math.cos(yaw) * 0.2, 0.82, 0.58, 0.02, { yaw, pitch: 0.25, solid: false }); for (const e of [-0.55, 0.55]) k.box("enamel", x + Math.cos(yaw) * e + Math.sin(yaw) * 0.3, y + h, z - Math.sin(yaw) * e + Math.cos(yaw) * 0.3, 0.03, 0.66, 0.4, { yaw: yaw + e * 0.7, pitch: 0.25, tint: 0x3a4044, solid: false }); }, (g) => up.flood(g, [x, y, z], h, yaw, land.y)); }
const camera = (k: Kit, x: number, z: number, yaw: number) => { const y = land.y(x, z); instead(k, () => { for (let i = 0; i < 3; i++) { const a = i * 2.09 + yaw; pole(k, paint("wood", 0xb89068), [x + Math.cos(a) * 0.6, land.y(x + Math.cos(a) * 0.6, z + Math.sin(a) * 0.6), z + Math.sin(a) * 0.6], [x, y + 1.25, z], 0.03); } k.box("enamel", x, y + 1.25, z, 0.28, 0.42, 0.7, { yaw, tint: 0x2a2e30 }); for (const e of [-0.18, 0.2]) k.cyl("enamel", x + Math.sin(yaw) * e, y + 1.68, z + Math.cos(yaw) * e, 0.19, 0.19, 0.1, 14, { yaw: yaw + Math.PI / 2, pitch: Math.PI / 2, tint: 0x2a2e30, solid: false }); k.cyl("enamel", x + Math.sin(yaw) * 0.35, y + 1.46, z + Math.cos(yaw) * 0.35, 0.09, 0.13, 0.25, 12, { yaw, pitch: Math.PI / 2, tint: 0x1a1c1e, solid: false }); }, (g) => up.camera(g, [x, y, z], yaw, land.y)); };

function yard(k: Kit) {
  // the back lot, where the crew gets up
  tent(k, at(-17, 98), 0.2, { kind: "army", tint: plan.by(0xe0a070, 0x9ab4b8) }); tent(k, at(-27, 90), -0.5, { kind: "army", tint: plan.by(0xd89060, 0x8aa8ae) }); tent(k, at(-6, 107), 2.9, { kind: "bell" }); seen(k, (g) => rooms.camp(g, at(-6, 107), 2.9, land.y));
  boxTruck(k, at(-31, 101), 0.9, { tint: plan.by(0xe0703a, 0x3f8fa0), open: true }); van(k, at(34, 104), -2.2, { tint: 0xf0ece0 });
  k.prop("wooden_picnic_table", ...at(-8, 98), 0.3); k.prop("wooden_picnic_table", ...at(-9.6, 101.4), 1.2); seen(k, (g) => { rooms.lunch(g, at(-8, 98, 0.78), 0.3, 1); rooms.lunch(g, at(-9.6, 101.4, 0.78), 1.2, 2); }); umbrella(k, at(-8, 98), {}); k.prop("CoffeeCart_01", ...at(-3.5, 101), 2.6); k.prop("portable_generator", ...at(11.4, 97, 0.02), 0.2); barrels(k, at(13.6, 98.6), 4); k.prop("metal_trash_can", ...at(-5, 97.6), 1); crates(k, at(3, 104.5), 0.4, 5); item(k, "toolcart", 14.9, B, 95.05, 0);
  for (const [x, z, yaw] of [[-13, 81.5, 0.1], [-19.5, 80.5, -0.05], [-13.6, 86.6, 0.1]] as const) solar(k, x, z, Math.PI + yaw);
  // costumes, out to dry
  for (const x of [22.5, 29.5]) pole(k, paint("wood", 0xc8a888), at(x, 108), at(x, 108, 2.3), 0.06, true); k.cable(at(22.5, 108, 2.25), at(29.5, 108, 2.25), 0.12); instead(k, () => { for (const x of [23.6, 25.6, 27.6]) { const y = land.y(x, 108); k.drape([x - 0.35, y + 2.1, 108], [x - 0.35, y + 0.75, 108], [x + 0.35, y + 0.75, 108], [x + 0.35, y + 2.1, 108], 0.05, plan.by([0xe0703a], [0xf0f0ec])); k.drape([x - 0.75, y + 1.95, 108.02], [x - 0.75, y + 1.7, 108.02], [x + 0.75, y + 1.7, 108.02], [x + 0.75, y + 1.95, 108.02], 0.02, plan.by([0xe0703a], [0xf0f0ec])); } }, (g) => { [23.6, 25.6, 27.6].forEach((x, i) => up.suit(g, [x, land.y(x, 108) + 2.03, 108], i)); up.helmet(g, at(22.5, 108, 2.3), 0.4, g.mirrored ? 0xf0f0ec : up.ORANGE); up.helmet(g, at(28.7, 108.5), 2.6, 0xf0f0ec); });
  // out in front: somewhere to stop between the doors and the open
  const low = { y: land.y }; // the side a bag lies on
  without(k, () => { sandbags(k, low, [[1, 77.5], [6, 76]], 5); sandbags(k, low, [[17, 76], [23, 77]], 5); }, (_x, _y, _z, up) => up < -0.45); barriers(k, low, [[-7, 73], [-1, 75]], "concrete"); barriers(k, low, [[27, 78], [32, 80]], "concrete"); crate(k, at(10, 79.4), 1.1, 0.3); crate(k, at(29.5, 86), 1.2, 0.1); crate(k, at(30.6, 86.7), 0.9, 0.5); barrels(k, at(0, 83.6), 3);
  { const g = at(-2, 66.4); for (const x of [-3.6, -0.4]) k.box("wood", x, g[1] - 0.4, g[2] + 0.1, 0.12, 2.7, 0.12, { tint: 0xb89878 }); }
  // paint pots where the grey stops, and pumps where the red one's been touched up
  for (const [x, z] of [[-14, 49], [-13.3, 49.7], [16, 52], [-30, 47]] as const) instead(k, () => { k.cyl("zinc", ...at(x, z), 0.17, 0.17, 0.36, 12, {}); k.cyl("enamel", ...at(x, z, 0.36), 0.15, 0.15, 0.012, 12, { solid: false, tint: plan.by(0xc85028, 0xc4ccd4) }); }, (g) => up.tin(g, at(x, z), g.mirrored ? 0xc4ccd4 : 0xc85028));
}

/** Standing stones, a jump apart, from the ledge down to the middle of the canyon. */
const HATS: [x: number, z: number, y: number][] = [[-41.2, 40, 6.6], [-33.1, 40, 5.7], [-25, 40, 4.9], [-25, 32, 4.1]], HAT = 2.75;
function rocks(k: Kit) {
  HATS.forEach(([x, z, y], i) => hoodoo(k, x, z, land.sit(x, z, 2) - 0.1, y, HAT, i * 5 + 2));
  const e = HAT * 0.9 - 0.1; for (const [i, a, b] of [[0, 1, 0], [1, 1, 0], [2, 0, -1]] as const) { const [x, z, y] = HATS[i]!, [u, v, w] = HATS[i + 1]!; if (a) { takeoff(k, [x + e, z - 0.8], [x + e, z + 0.8], y + 0.03); takeoff(k, [u - e, v - 0.8], [u - e, v + 0.8], w + 0.03); } else { takeoff(k, [x - 0.8, z + b * e], [x + 0.8, z + b * e], y + 0.03); takeoff(k, [u - 0.8, v - b * e], [u + 0.8, v - b * e], w + 0.03); } } takeoff(k, [-41.2 - e, 39.2], [-41.2 - e, 40.8], 6.63);
  { const p = shelfAt(40, 5.1); takeoff(k, [-46.75, 39.2], [-46.75, 40.8], p[1] + 0.02); }
  // big ones that stand by themselves
  hoodoo(k, 9, 34, land.sit(9, 34, 2) - 0.1, 7.4, 2.2, 31); hoodoo(k, 36.5, 47, land.sit(36.5, 47, 2) - 0.1, 7.2, 1.9, 37); hoodoo(k, -38, 76, land.sit(-38, 76, 2) - 0.1, 6.6, 2.1, 43);
  const red = { s: "cliff", tint: 0xf0a888 } as const; for (const [x, z, r, h] of [[-32, 60, 2.4, 2.2], [-28.6, 62, 1.3, 1.2], [-20, 68, 1.6, 1.5], [-40, 56, 1.7, 1.5], [16, 63, 2, 1.9], [18.4, 61.4, 1.1, 1.1], [-3, 40, 1.7, 1.5], [1, 28, 2.1, 1.6], [3.4, 29.6, 1.1, 1.1], [-34, 23, 2.2, 1.7], [-13, 19, 1.7, 1.4], [12, 15, 2.1, 1.8], [9.4, 13.6, 1.1, 1], [30, 20, 1.8, 1.5], [15.4, 45, 1.4, 1.3], [40, 66, 1.6, 1.5], [-6, 9, 1.7, 1.5], [-33, 9, 1.5, 1.3], [37.6, 88, 1.8, 1.6], [-44, 88, 2, 1.7], [-24, 50, 1.2, 1.2], [26, 70, 1.5, 1.4]] as const) { worn(k, (k) => boulder(k, at(x, z, -0.05), r, h, red), k.mirrored && z > 48 ? 1 : 0); if (r > 1.6) pebbles(k, (k) => stones(k, land, x, z, r * 1.9, 9, "cliff", 0xe89a78)); }
  // on the ledge: along the lip, with room to get by
  for (const [z, o, r] of [[66, 4.4, 0.8], [54, 4.6, 0.95], [47, 1.2, 0.9], [30, 5.2, 0.95], [21, 1.4, 0.9], [12, 5.8, 0.95]] as const) { const s = S.find((q) => q.p[0] < -20 && q.p[1] <= z && q.p[1] > 0) ?? S[0]!; const w = [...S].filter((q) => q.p[0] < -20 && q.p[1] > 0).sort((a, b) => Math.abs(a.p[1] - z) - Math.abs(b.p[1] - z))[0] ?? s; worn(k, (k) => boulder(k, [w.p[0] + w.n[0] * o, w.ledge - 0.1, w.p[1] + w.n[1] * o], r, 1.15, red), k.mirrored && z > 50 ? 1 : 0); }
}
/** Where the tents stand: nothing grows on a floor people sleep on. */
const TENTS = [[-17, 98, 3], [-27, 90, 3], [-6, 107, 2.3]] as const, tented = (x: number, _: number, z: number) => TENTS.some(([u, v, r]) => Math.hypot(x - u, Math.abs(z) - v) < r);
function growth(k: Kit) {
  without(k, () => scatter(k, land, [-46, 44], [6, 112], 170, 6, (p, i) => { if (Math.abs(behind(p[0], p[2])) < 2) return; if (i % 9 === 0) k.prop("quiver_tree_01", p[0], p[1] - 0.08, p[2], i, k.rand(1, 1.7)); else if (i % 3 === 0) k.prop("wild_rooibos_bush", p[0], p[1] - 0.03, p[2], i, k.rand(0.5, 1)); else if (i % 3 === 1) pebbles(k, (k) => stones(k, land, p[0], p[2], 1.6, 7, "cliff", 0xe89a78)); else for (let j = 0; j < 4; j++) { const u = p[0] + k.rand(-1.2, 1.2), v = p[2] + k.rand(-1.2, 1.2); clump(k, land.at(u, v), "straw", k.rand(0.7, 1.2), 0xe8c890); } }, (x, z) => !(x > 0 && x < 34 && z > 78 && z < 106) && !(x < 0 && z > 78 && z < 106 && x > -34) && behind(x, z) < -1.5), tented);
  tufts(k, land, [-44, 40], [4, 80], 420, { cell: "straw", tint: 0xe8c890, size: 0.85, ok: (x, z) => behind(x, z) < -1.5 }); for (const [x, z] of [[27, 55], [17, 27], [36, 80]] as const) bush(k, at(x, z), { cell: "olive", r: 1, tint: 0xd8d8a0 }); deadTree(k, at(33, 60), { h: 5 }); deadTree(k, at(-46, 98), { h: 6 });
}
function half(k: Kit) { const c = base(k); lander(k, 5, 53); yard(k); rocks(k); growth(k); fights(c); }

// ---------------------------------------------------------------- the middle
/** The rover from both films. It stopped working on the first day of the first one. */
function rover(k: Kit, x: number, z: number, yaw: number) {
  const y = land.y(x, z), C = Math.cos(yaw), N = Math.sin(yaw), low = (u: number, v: number) => land.y(x + C * u + N * v, z - N * u + C * v) - y; instead(k, () => plan.at({ x, y, z, yaw }, () => {
    k.box("enamel", 0, 0.85, 0, 2.6, 0.75, 5.6, { tint: 0xf4eee2, bevel: 0.06 }); k.box("zinc", 0, 0.7, 0, 2.2, 0.2, 5.2, { tint: 0xc8c0b0 }); k.box("enamel", 0, 1.6, -0.9, 2.3, 0.75, 2.8, { tint: 0xe8dccc, bevel: 0.05 }); k.box("glass", 0, 1.7, 0.53, 2, 0.5, 0.06, { solid: false }); k.box("enamel", 0, 1.6, 2, 2.5, 0.05, 1.4, { tint: 0xd8642c, solid: false });
    for (const [s, t] of [[-1, 0], [1, 1]] as const) for (const z0 of [-2.2, 0, 2.2]) { const flat = t && z0 > 1 ? 0.12 : 0; k.cyl("tyre", s * 1.42 - 0.3, 0.62 - flat, z0, 0.66, 0.66, 0.6, 18, { yaw: Math.PI / 2, pitch: Math.PI / 2, tint: 0x9a9088 }); k.cyl("zinc", s * 1.42 - 0.32, 0.62 - flat, z0, 0.36, 0.36, 0.64, 12, { yaw: Math.PI / 2, pitch: Math.PI / 2, solid: false }); }
    pole(k, paint("zinc", 0xe8e4dc), [0.8, 1.6, 2.2], [0.8, 3.5, 2.2], 0.06); k.box("enamel", 0.8, 3.5, 2.25, 0.7, 0.32, 0.3, { tint: 0xf0ece0, solid: false }); for (const e of [0.62, 0.98]) k.cyl("rubber", e, 3.66, 2.4, 0.09, 0.09, 0.06, 10, { pitch: Math.PI / 2, solid: false, tint: 0x444444 });
    for (const [a, b] of [[-0.7, 0], [0.5, 0]] as const) k.box("glass", a, 2.4, -0.9 + b, 1.05, 0.04, 2.5, { tint: 0x5a78c8, solid: false, bevel: 0 }); pole(k, paint("zinc", 0xe8e4dc), [-0.7, 1.4, 2.8], [-1.3, 1.9, 4], 0.05); pole(k, paint("zinc", 0xe8e4dc), [-1.3, 1.9, 4], [-1.1, 0.5, 4.8], 0.05); k.box("zinc", -1.1, 0.3, 4.85, 0.4, 0.24, 0.3, { solid: false });
  }), (g) => placed(g, [x, y, z], yaw, () => up.rover(g, low)));
}
/** Nobody stands on the rim: from up there you'd see everything, and nobody could do a thing about it. */
const rim = (s: (typeof S)[number]): [number, number, number, number, number, number] => { const back = 1.6 + s.high * 0.1, x = s.p[0] - s.n[0] * back, z = s.p[1] - s.n[1] * back; return [x - 1.6, x + 1.6, 16.6, 31, z - 1.6, z + 1.6]; };
function middle(k: Kit) {
  without(k, () => land.build(k), inside); caves(k); bridge(k); rover(k, -21, 0.4, 1.25);
  // the set around it
  flood(k, -27.5, 5.2, 3.6, [-21, 0]); flood(k, -28.6, -4.6, 3.2, [-21, 0]); flood(k, -13.4, -6.2, 3.8, [-21, 0]); camera(k, -13, 3.6, -1.9); camera(k, -29.4, 0.4, 1.5); for (const [x, z, yaw] of [[-11.4, 4.8, -1.8], [-11.8, 2.6, -1.6], [-30.8, 1.8, 1.4]] as const) k.prop("plastic_monobloc_chair_01", ...at(x, z), yaw); umbrella(k, at(-11, 3.6), {}); crate(k, at(-12.6, -9.4), 1.1, 0.3); crate(k, at(-11.6, -10), 0.8, 0.1); k.prop("boombox", ...at(-12.6, -9.4, 1.1), 1);
  instead(k, () => { const g = at(-16.4, 2.9); k.box("wood", g[0], g[1], g[2], 0.9, 0.7, 0.05, { yaw: -0.7, pitch: -0.2, tint: 0x2a2a2a, solid: false }); k.box("limewash", g[0] + 0.05, g[1] + 0.7, g[2] - 0.05, 0.9, 0.1, 0.05, { yaw: -0.7, roll: 0.25, solid: false }); }, () => {});
  for (const s of [-1, 1]) { const p = at(-19, s * 9); signboard({ k, side: s > 0 ? "z+" : "z-", at: p[2] }, "TAKE 47", p[0], p[1] + 1.2, 0.34, { board: paint("wood", 0x2e2e30) }); for (const e of [-0.8, 0.8]) k.box("wood", p[0] + e, p[1] - 0.2, p[2] - s * 0.09, 0.08, 1.9, 0.08, { tint: 0xb89878 }); seen(k, (g) => rooms.back(g, s > 0 ? "z-" : "z+", [p[0], p[1] + 1.49, p[2] + s * 0.008], "TAKE 46", 0.3, 0xd8d0c0, true)); }
  // words, which mirroring would turn back to front
  for (const [s, big, small, tint] of [[1, "MARS", "MARS - WIPE YOUR FEET", 0xd8642c], [-1, "MOON", "MOON - WET PAINT", 0x2f8094]] as const) { const side = s > 0 ? "z-" : "z+"; signboard({ k, side, at: s * 83 }, big, 13.6, B + 2.72, 0.75, { board: paint("enamel", tint) }); signboard({ k, side, at: s * 66.4 }, small, -2, land.y(-2, 66.4) + 1.55, 0.3, { board: paint("enamel", 0xf4ecdc), ink: tint }); seen(k, (g) => rooms.back(g, s > 0 ? "z+" : "z-", [-2, land.y(-2, 66.4) + 1.805, s * 66.392], `NOW LEAVING ${big}`, 0.24, tint)); }
  // the store in the big cave: neither crew will say whose it is
  const y = DECK + 0.03; crates(k, [51.6, y, -2.8], 0.5, 5); crates(k, [51.4, y, 3.4], 2.2, 4); crate(k, [45.6, y, -5], 1.2, 0.3); crate(k, [45, y, 5.2], 1.2, -0.2); barrels(k, [47.6, y, 6.6], 3); barrels(k, [47.4, y, -6.8], 3); k.prop("wooden_table_02", 47.8, y, 0.3, 0.4); k.prop("Lantern_01", 47.8, y + 0.78, 0.3, 0); seen(k, (g) => rooms.truce(g, DECK + 0.02, [47.8, y + 0.802, 0.3])); for (const s of [-1, 1]) { k.prop("old_military_crate", 54.8, rise(47) + 0.03, s * 47, 0.2); k.prop("wooden_crate_02", 52.4, rise(37) + 0.1, s * 36.6, 0.5); barrels(k, [55.4, rise(31) + 0.02, s * 30.2], 3); crate(k, [50.2, rise(15.5) + 0.05, s * 13.6], 1, 0.4); k.prop("hand_truck", 57.2, rise(56) + 0.05, s * 57, -1.6); }
  // far off, over the rim
  for (const [a, d, r, h] of [[0.42, 330, 60, 74], [1.95, 420, 85, 98], [2.8, 300, 34, 78], [3.75, 390, 90, 92], [4.55, 310, 40, 80], [5.6, 430, 70, 104]] as const) mesa(k, Math.cos(a) * d, Math.sin(a) * d, r, h, a * 9);
  for (const q of S) k.clip(...rim(q)); k.clip(33.2, 39, 16.8, 31, -4.5, 4.5); k.clip(-90, 90, 25, 36, -150, 150);
}

/** What's only a front: both crews' halls, which are a wall held up by the rest, the cabins on the landers, and the boards out on the set. */
function fronts(k: Kit) {
  const list = [1, -1].flatMap((s): Flat[] => { const z = (a: number, b: number) => [Math.min(s * a, s * b), Math.max(s * a, s * b)] as const, [h0, h1] = z(82.6, 83.36), [c0, c1] = z(50.75, 54.6), [t0, t1] = z(8.7, 9.3), [w0, w1] = z(66.1, 66.8), y = land.y(5, 53) + 3.54, t = at(-19, s * 9)[1], w = land.y(-2, 66.4);
    return [{ lo: [3.9, B - 0.4, h0], hi: [24.1, B + 6, h1], along: [1, 0], most: 0.075, tall: 5 }, { lo: [3.05, y, c0], hi: [6.95, y + 4, c1], most: 0.05, tall: 1.8 }, { lo: [-21.2, t - 0.6, t0], hi: [-16.8, t + 2.2, t1], along: [1, 0], most: 0.07, tall: 1.9 }, { lo: [-6.5, w - 0.6, w0], hi: [2.5, w + 2.6, w1], along: [1, 0], most: 0.07, tall: 2.3 }]; });
  flats(k, list);
}

// ---------------------------------------------------------------- bots
const shelfAt = (z: number, o = 3): V3 => { const s = S.filter((q) => q.p[0] < -20).sort((a, b) => Math.abs(a.p[1] - z) - Math.abs(b.p[1] - z))[0]!; return [s.p[0] + s.n[0] * o, Math.max(s.ledge + 0.03, land.y(s.p[0] + s.n[0] * o, s.p[1] + s.n[1] * o)), s.p[1] + s.n[1] * o]; };
function fights({ hall, tower }: Camp) {
  const far = { marksman: true }, floor = (extra: object, ...l: [number, number, number, number][]) => { for (const [a, b, c, d] of l) plan.post(at(a, b), at(c, d), extra); };
  plan.guard([...hall.windows.flat(), hall.doors[0]![0]!, hall.doors[0]![1]!]); plan.guard(tower.windows[1]!.slice(0, 1));
  plan.line([5, 83], [23, 83], B + 3.8, [0, -1], 4, far); plan.line([17, 95], [23, 95], B + 7.6, [0, -1], 2, far);
  floor({}, [3, 79, 3.4, 76], [20, 78.6, 20, 76], [-4, 76.6, -4, 73.6], [-32, 64.6, -34.6, 61], [-31, 20, -31, 26.4], [16.4, 66.4, 13.6, 64.4], [11.4, 34.8, 12, 32], [-3.4, 42.6, -5.6, 40.6], [1, 31.4, -2, 28.4], [12.4, 18, 9.4, 16.8], [-14, 21.6, -10.8, 19.6], [-6, 11.8, -8.6, 9.6], [33, 21.6, 31, 23], [-26.6, 43, -29, 42]);
  floor({}, [26, 46, 25, 44], [19.6, 24, 19, 20], [23.6, 6, 24, 1.5]);
  for (const [z, o, a] of [[56.4, 3.6, 3], [32.6, 4.2, 2.6], [15, 5, 3.6]] as const) plan.post(shelfAt(z, o), shelfAt(z - 3.4, a), far);
  for (const s of [-1, 1]) for (const x of [-24, -9, 6, 21]) plan.post([x + s * 3, DECK + 0.05, s * 1.5], [x, DECK + 0.05, s * 2.4], far);
  plan.post([54, rise(38), 38], [53.4, 8, 30.4]); plan.post([52.6, rise(24), 24], [47, 7.2, 30.4]); plan.post([45, DECK, 3], [40, DECK, 0.6]);
}
const lane = (...l: [number, number][]): V3[] => l.map(([x, z]) => at(x, z)), over = (l: V3[]): V3[] => [...l, ...l.map((p): V3 => [p[0], p[1], -p[2]]).reverse()];
const TRAIL = lane([-2, 104], [-2, 90], [2, 78], [-1, 68], [-6, 58], [-8, 46], [-14, 28], [-17, 12]), HIGH: V3[] = [...lane([-14, 104], [-22, 86], [-38, 82]), shelfAt(68), shelfAt(54, 2.4), shelfAt(40), shelfAt(26), shelfAt(13, 2.6), shelfAt(3, 4)], DEEP: V3[] = [...lane([28, 104], [36, 92], [42, 78]), ...[66, 54, 44, 34, 27, 17, 9].map((z): V3 => { const p = main.path.reduce((a, b) => (Math.abs(b[2] - z) < Math.abs(a[2] - z) ? b : a)); return [p[0], p[1], p[2]]; })];
const BED = lane([12, 108], [8, 98], [1, 92], [-1, 82], [10, 74], [22, 66], [30, 58], [26, 47], [21, 34], [19, 20], [23, 9]);
/** The rock throws so much red about that the shade needs more sky in it, and less colour. */
const noon = lit("highNoon", 1.57, { gusts: 0.35, exposure: 0.68, saturation: 1 }), LIGHT = { ...noon, sky: { ...noon.sky, skyScale: 1.9 } };
const boxcanyon: MapPlan = {
  id: "boxcanyon", sound: { music: "dunes", bed: "dunes" }, bounds: { min: [-61, -4.6, -119], max: [61, 22, 119] }, ...LIGHT, 
  wide: { cell: 1, roof: 15, reach: 2 }, uniform: { enemy: 0x2f6f88, friend: 0xe8e0d0 },
  lanes: [over(TRAIL), over(HIGH), over(DEEP), over(BED), [...HIGH, [-26, DECK, 2], [-3, DECK, 2.1], [19, DECK, 2], [36, DECK, 0], [44, DECK, 1], ...DEEP.map((p): V3 => [p[0], p[1], -p[2]]).reverse()], [...DEEP, [44, DECK, -1], [36, DECK, 0], [19, DECK, -2], [-3, DECK, -2.1], [-26, DECK, -2], ...HIGH.map((p): V3 => [p[0], p[1], -p[2]]).reverse()]],
  spawns: plan.spawns(([[-24, 106], [-16, 107], [-11, 109], [2, 109], [8, 107], [14, 109], [20, 108], [30, 106]] as const).map(([x, z]) => at(x, z))),
  posts: plan.posts, menu: { pos: [-30, 9, 62], look: [2, 7, -4] },
  ambience: [{ cue: "wind", at: [-3, DECK, 2.1], radius: 45, gain: 0.8 }, { cue: "wind", at: [46, 9, 30], radius: 22, gain: 0.6 }, { cue: "wind", at: [46, 9, -30], radius: 22, gain: 0.6 }, { cue: "creak", at: [-21, 2, 0], radius: 18, gain: 0.5 }],
  build: (k) => { plan.build(k, half, middle); fronts(k); },
};
export default boxcanyon;
