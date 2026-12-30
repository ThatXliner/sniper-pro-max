/** The rooms of a monastery, each laid out by hand. South's coordinates: the other half is turned round with everything in it. Doors, stairs and the ways bots run stay clear. */
import type { Kit } from "../../kit";
import type { Face } from "../../parts/forms";
import { luck, near, seen } from "../../parts/hand";
import { hung } from "../../parts/hung";
import { loose } from "../../parts/loose";
import type { V3 } from "../../parts/mesh";
import { altar, bar, bedroll, bigDrum, board, boots, churn, crocks, cushion, daub, flame, FIVE, GILT, gong, greatWheel, knocked, lamplet, library, lintel, lowTable, mandala, pack, pegs, pillar, quad, range, rice, robe, runner, sandPicture, scroll, sheetOn, strings, sutra, thing, throne, trunk, victory } from "./temple";

/** Colours each side keeps to: red and gold in the south, blue-green and white in the north. */
export interface Order { south: boolean; silk: number; pillar: number; mats: readonly number[]; paint: number }
export const order = (south: boolean): Order => (south ? { south, silk: 0xb83a30, pillar: 0x9a3428, mats: [0xa83a30, 0xc8842c, 0x8c3a30], paint: 0x3f6a78 } : { south, silk: 0x2f6f78, pillar: 0x2f6a68, mats: [0x2f6f78, 0xd8c8a0, 0x3f8a7a], paint: 0x9a4a34 });
/** A lantern, and the light the room was always lit by. */
const hang = (k: Kit, x: number, top: number, z: number, s = 1.7) => { seen(k, (g) => hung(g, [x, top, z], () => lamplet(g, [x, top - 0.62, z], top, s, true), { toll: "lantern", most: 0.5, weight: 0.45 })); k.lamp([x, top - 1.3, z], 0xffcf9c, 30, 8); };
/** A painted band round the foot of a room's walls, with a line over it, broken at the doors. */
function dado(g: Kit, f: Face, a: number, b: number, y: number, doors: readonly (readonly [number, number])[], hue: number) { let from = a; for (const [at, w] of [...doors, [b + 1, 2] as const].sort((p, q) => p[0] - q[0])) { const to = Math.min(b, at - w / 2 - 0.08); if (to - from > 0.1) { const L = to - from, c = sheetOn(f, (from + to) / 2, y, 0.008); daub(g, c, quad(-L / 2, L / 2, 0.12, 0.92), hue, 0, "limewash"); daub(g, c, quad(-L / 2, L / 2, 0.92, 0.97), 0xe8b83c, 0, "limewash"); daub(g, c, quad(-L / 2, L / 2, 0.97, 1.03), 0x2f4f6a, 0, "limewash"); } from = at + w / 2 + 0.08; } }

/** A strip of carpet along z in lengths, one of them from a different roll. */
function carpet(g: Kit, x: number, y: number, z0: number, z1: number, w: number, o: Order) { const n = Math.round((z1 - z0) / 1.7), d = (z1 - z0) / n; for (let i = 0; i < n; i++) { const z = z0 + (i + 0.5) * d, l = luck([x, y, z], 5), odd = l.one(6), c = { at: [x + l(-0.02, 0.02), y + 0.012, z] as V3, right: [1, 0, 0] as V3, up: [0, 0, -1] as V3 }, q = d / 2 - 0.02; daub(g, c, quad(-w / 2, w / 2, -q, q), odd ? 0xa88868 : near(l, o.mats[i % 2]!, 0.08), 0); daub(g, c, quad(-w / 2 + 0.16, w / 2 - 0.16, -q + 0.16, q - 0.16), near(l, 0xd8b078, 0.08), 1); daub(g, c, quad(-w / 2 + 0.2, w / 2 - 0.2, -q + 0.2, q - 0.2), near(l, o.mats[2]!, 0.1), 2); for (const [r, t] of [[1, 0xd8b078], [0.7, o.mats[(i + 1) % 2]!], [0.3, 0xd8b078]] as const) daub(g, c, [[-w * 0.3 * r, 0], [0, -q * 0.6 * r], [w * 0.3 * r, 0], [0, q * 0.6 * r]], t, r === 1 ? 3 : r === 0.7 ? 4 : 5); } }

/** Where they sit and drone. In by the two front doors, out by the two at the back. */
export function prayerHall(k: Kit, o: Order) {
  const Y = 0.012, TOP = 3.76, wall: Face = { k, side: "z-", at: 60.43 }, front: Face = { k, side: "z+", at: 50.47 }, left: Face = { k, side: "x+", at: -11.48 }, right: Face = { k, side: "x-", at: 11.48 };
  for (const x of [-3.7, 3.4]) for (const z of [53, 57.4]) pillar(k, x, Y, z, TOP - 0.26, "z", o.pillar);
  altar(k, [-0.3, Y, 60.41], Math.PI, o.silk); for (const x of [-1.5, 0.95]) for (const z of [53.6, 56.4]) lowTable(k, [x, Y, z], 0.42, 0.36, 2.3); bigDrum(k, [9.2, Y, 58.9], 0.5); gong(k, [-10.7, Y, 52.5], Math.PI / 2 + 0.2);
  for (const x of [-7.6, 0, 7.6]) hang(k, x, TOP, 55.4);
  seen(k, (g) => {
    for (const x of [-3.7, 3.4]) lintel(g, [x, 50.5], [x, 60.4], TOP - 0.26, o.pillar);
    for (const [x, s] of [[-2.25, -1], [-0.7, 1], [0.15, -1], [1.7, 1]] as const) runner(g, x + s * 0.08, Y, 52.3, 57.7, 0.66, o.mats); for (const [x, z, yaw, open] of [[-1.52, 52.9, 0, true], [-1.46, 54.2, 0.1, false], [0.93, 53.2, 0.05, true], [0.97, 54.2, 0, true], [-1.5, 56, 0, true], [0.95, 56.1, -0.08, false], [0.93, 57, 0, true]] as const) sutra(g, [x, Y + 0.36, z], yaw, luck([x, 0, z], 3), 0.5, open);
    for (const [x, z] of [[-1.4, 53.5], [1.05, 55.4], [-1.6, 57.2]] as const) knocked(g, "brass", "bowl", [x, Y + 0.36, z], 0.065, 0.06, 0xb8843c, { full: 0xc89868, seg: 7 }); cushion(g, [-0.28, Y, 58.6], 0.4, 0xe0a030, 0.18);
    for (const z of [51.7, 55.2, 58.2]) victory(g, [-0.28, TOP - 0.02, z], 1.05, o.south ? FIVE : [0xf4efe4, 0x3f8a7a, 0xe8b83c, 0x2f6f8f]);
    dado(g, wall, -11.4, 11.4, Y, [[-6, 1.7], [5, 1.7], [-0.3, 3.7]], o.pillar); dado(g, front, -11.4, 11.4, Y, [[-8, 2.1], [8, 2.1]], o.pillar); dado(g, left, 50.5, 60.4, Y, [[58.6, 1.9]], o.pillar); dado(g, right, 50.5, 60.4, Y, [], o.pillar);
    for (const [f, u, w, h, kind] of [[wall, -3.4, 0.95, 1.9, "wheel"], [wall, 2.75, 0.95, 1.9, "peaks"], [wall, -8.6, 1.25, 2, "eyes"], [wall, 7.4, 1.15, 2, "wheel"], [front, -4.6, 1.15, 2, "wheel"], [front, 0, 1.5, 2.1, "peaks"], [front, 4.6, 1.15, 2, "eyes"]] as const) scroll(g, f, u, 3.2, w, h, kind);
    // a rack of lamps by the wall, for a small coin each
    for (let i = 0; i < 3; i++) { board(g, 11.2 - i * 0.16, Y, 53.4, 0.18, 0.5 + (2 - i) * 0.17, 2.2, i % 2 ? 0x7a3a2c : 0x8c4a38); board(g, 11.2 - i * 0.16, Y + 0.5 + (2 - i) * 0.17, 53.4, 0.2, 0.025, 2.24, 0xc8923c, "paint"); for (let j = 0; j < 9; j++) { const l = luck([i, j, 0], 4); if (!l.one(6)) flame(g, [11.18 - i * 0.16, Y + 0.525 + (2 - i) * 0.17, 52.45 + j * 0.24], 1.1); } }
    boots(g, [-6.6, Y, 50.75], 5, "x"); boots(g, [6.4, Y, 50.75], 2, "x"); pegs(g, front, 5.4, 6.8, 1.95);
    for (const [x, z0, z1] of [[-7.6, 51.6, 59.6], [6.6, 51.6, 59.6]] as const) carpet(g, x, Y, z0, z1, 1.3, o);
  });
}
/** Behind it: the books, the great wheel, and the stair to the roof. */
export function books(k: Kit, o: Order) {
  const Y = 0.012, TOP = 3.76, wall: Face = { k, side: "z+", at: 60.57 }, back: Face = { k, side: "z-", at: 70.53 };
  for (const x of [-1.7, 2.2]) pillar(k, x, Y, 65.6, TOP - 0.26, "x", o.pillar); library(k, [-0.6, Y, 60.59], 0, 8, 5); library(k, [-11.37, Y, 67.6], Math.PI / 2, 4, 5); library(k, [0.4, Y, 70.42], Math.PI, 5, 5);
  greatWheel(k, [-9.2, Y, 63.6], TOP, o.silk); lowTable(k, [0.25, Y, 67.4], 0.5, 0.4, 1.9, Math.PI / 2 + 0.06); for (const x of [-7.6, 0.2, 7.6]) hang(k, x, TOP, 64.6);
  seen(k, (g) => { lintel(g, [-11.4, 65.6], [9.7, 65.6], TOP - 0.26, o.pillar); dado(g, wall, -11.4, 11.4, Y, [[-6, 1.7], [5, 1.7], [-0.6, 3.4]], o.pillar); dado(g, back, -11.4, 9.9, Y, [[-4, 2.3], [7, 2.1], [0.6, 2.2]], o.pillar); scroll(g, wall, -8.6, 3.1, 1, 1.8, "peaks"); scroll(g, wall, 7.6, 3.1, 1, 1.8, "eyes"); scroll(g, back, -8, 3.1, 1, 1.9, "wheel");
    const l = luck([0, 0, 67.4], 6); sutra(g, [-0.2, Y + 0.4, 67.42], 1.6, l, 0.5, true); sutra(g, [0.55, Y + 0.4, 67.36], 1.5, l); sutra(g, [0.56, Y + 0.51, 67.37], 1.62, l); thing(g, "goblet", [0.98, Y + 0.4, 67.3], 0.05, 0.08, GILT, { full: 0x201814 }); for (const [x, z] of [[-0.35, 68.15], [0.7, 68.1]] as const) cushion(g, [x, Y, z], 0.32, o.mats[0]!);
    for (const [x, z0, z1] of [[-5, 61.4, 69.6], [6, 61.4, 69.6]] as const) carpet(g, x, Y, z0, z1, 1.3, o);
    // a pile of the long mats, and the ladder for the top shelves
    for (let i = 0; i < 5; i++) g.box("cloth", 4.2 + l(-0.04, 0.04), Y + i * 0.1, 70, 1.5, 0.1, 0.7, { solid: false, bevel: 0.035, tint: o.mats[i % 3]!, yaw: l(-0.05, 0.05) }); for (const e of [-0.2, 0.2]) bar(g, "wood", [1.6 + e, Y, 61.75], [1.6 + e, 2.2, 61.15], 0.05, 0xb88858); for (let i = 1; i < 7; i++) board(g, 1.6, Y + i * 0.3, 61.75 - i * 0.082, 0.4, 0.035, 0.05, 0xc89868);
  });
  k.box("cloth", 4.2, Y, 70, 1.45, 0.45, 0.66, { bevel: 0, tint: o.mats[0]! });
}
/** Where they sleep: four beds, four trunks, and pegs. */
export function dorm(k: Kit, o: Order) {
  const Y = 4, TOP = 7.76, right: Face = { k, side: "x-", at: 6.51 }, front: Face = { k, side: "z+", at: 55.49 }, back: Face = { k, side: "z-", at: 67.91 }; for (const z of [56.4, 58.7, 61, 63.3]) { bedroll(k, [6.46, Y, z], -Math.PI / 2); trunk(k, [6.47, Y, z + 1.15], -Math.PI / 2, 0.8, [0x3f6a78, 0x8c3a30, 0x3f7a5a, 0xb8782c][Math.round(z * 3) % 4]!); }
  bedroll(k, [-4.6, Y, 55.5], 0); trunk(k, [-3.4, Y, 55.52], 0, 0.8, o.paint); library(k, [3.35, Y, 67.84], Math.PI, 3, 4); for (const x of [-3.25, 3.25]) for (const z of [58.6, 64.8]) hang(k, x, TOP, z);
  seen(k, (g) => { dado(g, right, 55.5, 67.9, Y, [], o.pillar); dado(g, front, -6.5, 6.5, Y, [[0, 2.3]], o.pillar); dado(g, back, -4.9, 6.5, Y, [[0, 2.1], [3.35, 1.35]], o.pillar); pegs(g, front, 1.5, 3.7, Y + 1.9); pegs(g, back, -3.8, -1.4, Y + 1.9); scroll(g, right, 64.45, Y + 3.1, 1, 1.8, "wheel"); boots(g, [4.1, Y, 56.2], 2, "z"); boots(g, [4.1, Y, 63.2], 1, "z"); for (const z of [57.55, 62.15]) flame(g, [6.22, Y + 0.47, z], 1.4);
    carpet(g, 0, Y + 0.014, 56.3, 66.8, 1.5, o); });
}
/** Where they eat. */
export function refectory(k: Kit, o: Order) {
  const Y = 8, TOP = 11.76, right: Face = { k, side: "x-", at: 6.51 }, front: Face = { k, side: "z+", at: 55.49 }, back: Face = { k, side: "z-", at: 67.91 };
  for (const x of [-2.4, 3.6]) lowTable(k, [x, Y, 62.6], 0.9, 0.42, 4.4); crocks(k, [2.8, Y, 67.9], Math.PI, 2.2); churn(k, [4.5, Y, 67.5]); for (const x of [-3.25, 3.25]) for (const z of [58.6, 64.8]) hang(k, x, TOP, z);
  seen(k, (g) => {
    for (const x of [-2.4, 3.6]) { const l = luck([x, 8, 62.6], 7); for (const e of [-1, 1]) for (let i = 0; i < 4; i++) { const z = 61 + i * 1.07 + l(-0.05, 0.05), at: V3 = [x + e * (0.86 + l(0, 0.1)), Y, z]; cushion(g, at, 0.33, [o.silk, 0xe0a030, o.paint][(i + (e > 0 ? 1 : 0)) % 3]!); if (l.one(6)) robe(g, [at[0], Y + 0.12, at[2]], l); if (l.one(5)) continue; const q: V3 = [x + e * l(0.24, 0.32), Y + 0.42, z]; const clay = l.pick([0xe8dcc0, 0xb86a48, 0xe8dcc0]), full = l.pick([0xf0e8d4, 0x5a3420, 0xc89868]); if (l.one(2)) knocked(g, "brass", "goblet", [q[0] + l(-0.02, 0.05), q[1], z + 0.17], 0.04, 0.07, GILT, { full: 0xd8b888, seg: 6 }); const sticks = l.one(3); loose(g, "crockery", (d) => { thing(d, "bowl", q, 0.085, 0.07, clay, { full, seg: 8 }); if (sticks) bar(d, "wood", [q[0] - 0.02, q[1] + 0.075, z - 0.12], [q[0] + 0.06, q[1] + 0.075, z + 0.1], 0.012, 0xb08050); }); }
      knocked(g, "brass", "teapot", [x + 0.02, Y + 0.42, 62.1], 0.12, 0.24, 0xb07038, { seg: 9 }); thing(g, "cauldron", [x - 0.03, Y + 0.42, 63.4], 0.2, 0.2, 0x6a5a4c, { seg: 11, full: 0xe8dcc0 }); flame(g, [x, Y + 0.42, 61.2], 1.2); flame(g, [x + 0.02, Y + 0.42, 64.3], 1.2); }
    dado(g, right, 55.5, 67.9, Y, [[57.4, 2.1]], o.pillar); dado(g, front, -6.5, 6.5, Y, [[0, 2.4]], o.pillar); dado(g, back, -4.9, 6.5, Y, [[2.8, 2.2]], o.pillar); scroll(g, front, -2.6, Y + 3.2, 1.1, 2, "peaks"); scroll(g, front, 2.6, Y + 3.2, 1.1, 2, "wheel"); scroll(g, back, -2.35, Y + 3.2, 1.4, 2.1, "eyes"); strings(g, 5.5, TOP - 0.2, 64.6, 5, "z"); board(g, 5.5, TOP - 0.24, 65.1, 0.06, 0.06, 1.6, 0x9a7050);
  });
}
/** The top: a picture in coloured sand that nobody has finished, and two chairs that look out over the bridge at two more. */
export function sandRoom(k: Kit, o: Order) {
  const Y = 12, TOP = 15.76, front: Face = { k, side: "z+", at: 55.49 }, back: Face = { k, side: "z-", at: 67.91 }, right: Face = { k, side: "x-", at: 6.51 };
  sandPicture(k, [0.6, Y, 61.2]); for (const x of [-1.2, 2.4]) throne(k, [x, Y, 67.88], Math.PI, o.silk); trunk(k, [6.47, Y, 59.6], -Math.PI / 2, 1, o.paint); for (const x of [-3.25, 3.25]) for (const z of [58.6, 64.8]) hang(k, x, TOP, z);
  seen(k, (g) => { dado(g, right, 55.5, 67.9, Y, [], o.pillar); dado(g, front, -6.5, 6.5, Y, [[-3.2, 1.3], [3.2, 1.3]], o.pillar); dado(g, back, -4.9, 6.5, Y, [[-1.2, 1.3], [2.4, 1.3]], o.pillar); g.box("cloth", 0.6, Y - 0.002, 66, 4.9, 0.018, 1.5, { solid: false, bevel: 0, tint: o.mats[0]! }); board(g, 0.6, Y + 0.0165, 66, 4.5, 0.003, 1.14, 0xd8b078, "cloth"); mandala(g, { at: [0.6, Y + 0.022, 66], right: [1, 0, 0], up: [0, 0, -1] }, 0.5, 0); scroll(g, front, -1.6, Y + 3.2, 1.1, 2, "eyes"); scroll(g, front, 1.6, Y + 3.2, 1.1, 2, "peaks"); scroll(g, right, 59.45, Y + 3.2, 1.1, 2, "wheel"); for (const z of [58, 59.2]) flame(g, [6.25, Y + 0.47, z + 0.7], 1.5); victory(g, [-1.2, TOP - 0.24, 65.2], 0.9); victory(g, [2.4, TOP - 0.24, 65.2], 0.9); for (const [i, z] of [62.5, 63.1, 63.7].entries()) knocked(g, "crockery", "pot", [6.2, Y, z], 0.16, 0.32, FIVE[i]!, { full: FIVE[i]! }); });
}
/** For whoever walked up here: tea by the door, beds upstairs. */
export function guests(k: Kit, o: Order) {
  const TOP = 3.76, Y = 0.012, back: Face = { k, side: "z-", at: 62.51 }, left: Face = { k, side: "x+", at: 15.14 }, front: Face = { k, side: "z+", at: 52.49 }, right: Face = { k, side: "x-", at: 25.51 };
  lowTable(k, [17.4, Y, 57.2], 0.85, 0.42, 1.9); crocks(k, [15.26, Y, 60.8], Math.PI / 2, 2); trunk(k, [21, Y, 62.48], Math.PI, 1, o.paint); trunk(k, [22.3, Y, 62.48], Math.PI, 0.8, 0x8c3a30); hang(k, 20.3, TOP, 57.5); churn(k, [15.5, Y, 59.4]);
  seen(k, (g) => { for (const [x, z] of [[16.55, 56.6], [16.6, 57.8], [18.25, 56.5], [18.3, 57.7]] as const) cushion(g, [x, Y, z], 0.34, luck([x, 0, z]).pick(o.mats)); knocked(g, "brass", "teapot", [17.38, Y + 0.42, 57.1], 0.12, 0.23, 0xb07038, { seg: 9 }); for (const [x, z] of [[17.15, 56.6], [17.7, 57.6], [17.12, 57.8]] as const) knocked(g, "crockery", "bowl", [x, Y + 0.42, z], 0.06, 0.055, 0xe8dcc0, { full: 0xc89868, seg: 7 }); g.box("cloth", 17.4, Y - 0.002, 57.2, 3, 0.018, 3, { solid: false, bevel: 0, tint: o.mats[2]! }); board(g, 17.4, Y + 0.0165, 57.2, 2.66, 0.003, 2.66, 0xd8b078, "cloth");
    pack(g, [21.1, Y + 0.47, 62.24], Math.PI, 0xc8643a); pack(g, [22.95, Y, 62.45], Math.PI + 0.12, 0x3f6f8f); pack(g, [23.65, Y, 62.42], Math.PI - 0.1, 0x5a7a4a); for (const x of [24.3, 24.42]) { bar(g, "wood", [x, Y, 62.1], [x + 0.1, 1.35, 62.48], 0.028, 0xb88858); } boots(g, [20.95, Y, 52.75], 4, "x"); pegs(g, left, 56.4, 58.4, 1.95); scroll(g, back, 16.1, 3.15, 0.95, 1.8, "peaks"); dado(g, back, 15.2, 25.5, Y, [[18, 1.9]], o.pillar); dado(g, front, 15.2, 25.5, Y, [[20, 1.9]], o.pillar); dado(g, left, 52.5, 62.5, Y, [[60.8, 2]], o.pillar);
    // the walk so far, on a map with pins in it
    const c = sheetOn(front, 22.4, 1.75, 0.03); daub(g, c, quad(-0.62, 0.62, -0.42, 0.42), 0xe8dcc0, 0); daub(g, c, [[-0.5, -0.3], [-0.05, -0.34], [0.05, 0.05], [-0.2, 0.3], [-0.52, 0.2]], 0xb8c090, 1); daub(g, c, [[0.12, -0.3], [0.52, -0.2], [0.5, 0.28], [0.2, 0.32], [0.08, 0.02]], 0xd8a888, 1); for (let i = 0; i < 6; i++) daub(g, c, quad(-0.42 + i * 0.15, -0.34 + i * 0.15, -0.2 + Math.sin(i * 1.7) * 0.1, -0.185 + Math.sin(i * 1.7) * 0.1), 0xb82a20, 2); });
  // upstairs
  const U = 4, T2 = 7.76; for (const z of [57.8, 59.4]) bedroll(k, [15.18, U, z], Math.PI / 2); for (const x of [20.6, 22.2]) bedroll(k, [x, U, 62.46], Math.PI); trunk(k, [21.4, U, 52.52], 0, 0.9, o.paint); trunk(k, [15.17, U, 60.6], Math.PI / 2, 0.9, 0x8c3a30); hang(k, 20.3, T2, 57.5);
  seen(k, (g) => { g.box("cloth", 19.6, U - 0.002, 57.4, 2.2, 0.018, 3, { solid: false, bevel: 0, tint: o.mats[0]! }); board(g, 19.6, U + 0.0165, 57.4, 1.86, 0.003, 2.66, 0xd8b078, "cloth"); mandala(g, { at: [19.6, U + 0.022, 57.4], right: [1, 0, 0], up: [0, 0, -1] }, 0.7, 0); for (const [f, a, b, doors] of [[back, 15.2, 25.5, []], [front, 15.2, 25.5, [[18, 1.3], [23.4, 1.3]]], [left, 52.5, 62.5, [[56, 1.9]]], [right, 59.4, 62.5, [[60, 1.9]]]] as [Face, number, number, [number, number][]][]) dado(g, f, a, b, U, doors, o.pillar); scroll(g, back, 18.4, U + 3.15, 1.2, 2, "eyes"); scroll(g, left, 54, U + 3.1, 0.95, 1.7, "wheel"); pegs(g, front, 21.2, 22.6, U + 1.95); pack(g, [21.45, U + 0.47, 52.74], 0.1, 0x8c5a9a); pack(g, [16.2, U, 52.55], 0, 0xd8982c); flame(g, [15.42, U + 0.47, 60.6], 1.5); boots(g, [17.35, U, 58.2], 1, "z"); });
}
/** The kitchen: three fires, a chopping bench, tea by the barrel. */
export function kitchen(k: Kit, o: Order) {
  const Y = 0.012, TOP = 3.76, back: Face = { k, side: "z-", at: 65.51 }, right: Face = { k, side: "x-", at: -15.14 }, front: Face = { k, side: "z+", at: 56.49 };
  range(k, [-25.52, Y, 58.4], Math.PI / 2); crocks(k, [-21, Y, 65.4], Math.PI, 2.4); crocks(k, [-15.26, Y, 63.2], -Math.PI / 2, 2); rice(k, [-25.5, Y, 62], Math.PI / 2); rice(k, [-24.6, Y, 65.4], Math.PI - 0.05); churn(k, [-16.4, Y, 57]); churn(k, [-17.1, Y, 56.8]); lowTable(k, [-20.4, Y, 61.2], 0.9, 0.86, 2.6, Math.PI / 2 + 0.04, 0x8a6448); hang(k, -20.3, TOP, 61);
  seen(k, (g) => { const T = Y + 0.86, l = luck([-20, 0, 61], 8); board(g, -20.9, T, 61.2, 0.55, 0.05, 0.36, 0xd8b078); for (let i = 0; i < 7; i++) slice(g, [-20.7 - i * 0.06, T + 0.05, 61.12 + l(-0.03, 0.03)], l); board(g, -20.75, T + 0.05, 61.34, 0.2, 0.05, 0.012, 0xc8ccd0, "zinc"); board(g, -20.6, T + 0.05, 61.34, 0.13, 0.03, 0.025, 0x4a3024); knocked(g, "crockery", "bowl", [-20, T, 61.05], 0.2, 0.12, 0xb86a48, { full: 0xf0e8d4, seg: 11 }); knocked(g, "crockery", "bowl", [-19.6, T, 61.4], 0.13, 0.09, 0x3f6a78, { full: 0x6a8a3a, seg: 9 }); knocked(g, "crockery", "pot", [-19.35, T, 61.0], 0.09, 0.2, 0xa86848); knocked(g, "brass", "teapot", [-21.35, T, 61.3], 0.13, 0.24, 0xb07038, { seg: 9 });
    board(g, -20.3, TOP - 0.5, 61.2, 3, 0.07, 0.07, 0x9a7050); for (const x of [-21.6, -19]) board(g, x, TOP - 0.45, 61.2, 0.03, 0.45, 0.03, 0x4a4540); for (let i = 0; i < 6; i++) { const p: V3 = [-21.5 + i * 0.36, TOP - 0.5, 61.2], r = luck(p, 9)(0.1, 0.17); board(g, p[0], p[1] - 0.24, p[2], 0.015, 0.28, 0.03, 0x3a3430, "paint"); pan(g, [p[0], p[1] - 0.24 - r, p[2]], r, i % 2 ? 0xb07038 : 0x4a4440); } strings(g, -19.2, TOP - 0.47, 61.2, 4); strings(g, -25.44, 3.2, 60.4, 4, "z");
    for (let i = 0; i < 9; i++) { const q = luck([i, 9, 0], 9); g.cyl("bark", -25.1 + (i % 4) * 0.2 + (i > 3 ? 0.1 : 0) + (i > 7 ? 0.1 : 0), Y + (i > 7 ? 2 : i > 3 ? 1 : 0) * 0.16, 56.55, 0.085, 0.09, q(0.5, 0.62), 7, { solid: false, pitch: Math.PI / 2, tint: 0xb09078 }); } daub(g, sheetOn({ k: g, side: "x+", at: -25.54 }, 58.4, 1.35, 0.02), [[-1.5, 0], [1.5, 0], [1.1, 1.1], [0.3, 2.3], [-0.5, 2.35], [-1.2, 1]], 0x6a5a50, 0, "limewash"); pegs(g, right, 57.0, 58.0, 1.9); for (const f of [back, front]) dado(g, f, -25.5, -15.2, Y, f === back ? [[-16.3, 1.9], [-21, 2.4]] : [[-20, 1.9]], o.pillar); });
}
const slice = (g: Kit, p: V3, l: ReturnType<typeof luck>) => thing(g, "bowl", p, 0.035, 0.018, l.pick([0xe87a2c, 0xe88a3c, 0xf0e8d4]), { full: 0xf0a050, seg: 6 });
const pan = (g: Kit, p: V3, r: number, tint: number) => g.cyl("paint", p[0], p[1], p[2] - 0.02, r, r * 0.86, 0.05, 11, { solid: false, pitch: Math.PI / 2, tint });
