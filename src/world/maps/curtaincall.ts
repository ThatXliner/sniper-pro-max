import type { Kit, MapPlan } from "../kit";
import { skin, surround } from "../parts/buildings";
import { around, beam, mix, on, paint, type Face, type Rect, type V3 } from "../parts/forms";
import { item, pendant, poster, signboard } from "../parts/inside";
import { blend, instead, lathe, luck, near, seen, turned } from "../parts/hand";
import { flat } from "../shapes";
import { shade } from "../steelwork";
import { write } from "../parts/odds";
import { bow } from "../parts/round";
import { rgb, skin as bent } from "../parts/mesh";
import { MOODS } from "../parts/moods";
import { place, Plan } from "../parts/plan";
import { landing, rail as railing, stairs, takeoff } from "../parts/ways";
import { chandelier, curve, deck, BOWL, BRIDGE, FLY, GEM, GILT, LID, LOW, PIT, proscenium, rake, seat, stalls, T1, T2, tier, WINE, X } from "./curtaincall/house";
import { ball, bracket, cord, cut, doorway, flute, globe, hoop, ice, lying, panel, oval, panels, plush, portrait, programme, rod, sharp, sheet, slack, slim, topper } from "./curtaincall/craft";
import { cloud, cloudlet, costumes, DECK, flat as wingFlat, hamper, moon, pegs, props, rock, rolls, serpent, ship, tailor, vanity, waves } from "./curtaincall/scenery";

/*
 * An opera house on the night of a sea opera. The audience's side (z > 0) is red, gilt and round; the stage's side (z < 0) is brick, rope and moonlight.
 * The two aren't twins, but each has the same number of floors at the same heights, two stairs to each, and the same distance to the footlights.
 * Ways over, from the bottom: under the stage and through the orchestra pit, across the stage, the boxes, and the fly floors, which the top gallery opens straight onto.
 * Over the stage two clouds hang between the bridges. Over the stalls there's the chandelier, one jump down from the lighting bridge.
 */
const plan = new Plan("none", (p) => (p[2] > 2 ? 0 : 1)), UNDER = -2.9, REARWALL = -16, BACK = -27, FOYER = 27, END = 36, ROOF = 9.5;
const brick = paint("oldBrick", 0xe0ccc0), pine = paint("woodLight", 0xd8b080), black = paint("wood", 0xc8a484), brass = paint("enamel", GILT);

// ---------------------------------------------------------------- the audience's side
function house(k: Kit) {
  stalls(k); tier(k, T1, "boxes"); tier(k, T2, "gallery"); chandelier(k); proscenium(k); pit(k); lights(k); foyer(k);
  // walls and ceiling
  for (const s of [-1, 1]) { k.slab(WINE.surf, s * X, s * (X + 0.5), -0.4, LID + 0.3, 0, END + 0.5, { bevel: 0, tint: WINE.tint }); const f: Face = { k, side: s > 0 ? "x-" : "x+", at: s * X }; for (const y of [0, T1, T2]) { wainscot(f, 0, FOYER, y); } for (const y of [0, T1, T2]) { panels(f, 0.3, FOYER - 0.3, y + 1.32, 1.24, 0xa84c48, 4.2, 0.3); if (y) for (const z of [2.5, 11.6, 20.8]) portrait({ ...f, k }, z + (y === T1 ? 0 : 1.4), y + 1.94, luck([s * X, y, z], 21)); } }
  k.slab("paint", -X, X, LID, LID + 0.3, 0, FOYER, { bevel: 0, tint: 0xf0dcb8 }); rose(k);
  // the walk under the boxes: lamps, sofas, statues, the bar that never opens in time
  for (const s of [-1, 1]) for (const z of [3.4, 9, 14.6]) globe(k, s * 13, T1 - 0.3, z, 0.25, 26); for (const x of [-9, 0, 9]) globe(k, x, T1 - 0.3, 24.8, 0.25, 26); for (const s of [-1, 1]) for (const z of [3.4, 9.4, 15.4]) for (const y of [T2 - 0.3]) globe(k, s * 13.4, y, z, 0.25, 20); for (const x of [-8, 0, 8]) globe(k, x, T2 - 0.3, 25, 0.25, 22);
  for (const s of [-1, 1]) { item(k, "sofa", s * 14.95, 0, 6.6, (-s * Math.PI) / 2); plinth(k, s * 14.3, 0, 12.2, (-s * Math.PI) / 2); k.prop("potted_plant_02", s * 14.4, 0, 15.6, 1); item(k, "cabinet", s * 14.95, 0, 18.6, (-s * Math.PI) / 2); plinth(k, s * 5.6, 0, 26.1, Math.PI); plinth(k, s * 9.9, T2, 25.6, Math.PI); plinth(k, s * 3.4, T1, 26.1, Math.PI); item(k, "sofa", s * 9.4, T1, 26.7, Math.PI); hamper(k, s * 14.2, T2, 17.6, 0.2); hamper(k, s * 12.6, T2, 22.8, 0.8); item(k, "sofa", s * 14.95, T1, 13.6, (-s * Math.PI) / 2); plinth(k, s * 14.3, T1, 4.4, (-s * Math.PI) / 2); }
  for (const [side, at, u] of [["x+", -X, 7], ["x+", -X, 14.4], ["x-", X, 7], ["x-", X, 14.4], ["x+", -X, 21.6], ["x-", X, 21.6], ["z-", FOYER, -3], ["z-", FOYER, 3], ["z-", FOYER, -10], ["z-", FOYER, 10]] as const) bracket({ k, side, at }, u, T2 + 2.3, 18, 0xffdcb0);
  item(k, "counter", -8.6, 0, 26, Math.PI); item(k, "bar", -8.6, 0, 26.72, Math.PI); item(k, "counter", 8.6, 0, 26, Math.PI); item(k, "bar", 8.6, 0, 26.72, Math.PI); for (const [x, a] of [[-0.9, 0.3], [2.4, 1], [-3.2, 2]] as const) seat(k, x, 0, 23.6 + a * 0.3, a);
  bars(k);
  // programmes all over the stalls
  for (let i = 0; i < 40; i++) { const z = k.rand(7, 19.5), x = k.rand(-8.6, 8.6); const a = k.rand(0, 3), t = k.pick([0xf4ead4, 0xf4ead4, 0xd8a0a0]); seen(k, (g) => programme(g, x, rake(z) + 0.012, z, a, t)); }
}
/** The painted ceiling: gilt rings, a band of evening sky between two of them, and a picture in each part of it. */
function rose(k: Kit) {
  const [cx, y, cz] = [0, LID, GEM.z], side = 0.2, all: [number, number] = [0, Math.PI * 2], P = (a: number, r: number, h = 0.03): V3 => [cx + Math.cos(a) * r, y - h, cz + Math.sin(a) * r], n = 16, night = [0x3f5a90, 0x4a6a98, 0x6a5a90, 0x9a5a70] as const;
  for (const [r0, r1, h] of [[6.8, 7.2, 0.14], [4.2, 4.5, 0.14], [1.4, 1.75, 0.16]] as const) bow(k, brass, [cx, y, cz], [r0, r1], [-h, 0], all, { side, bare: ["top"] });
  seen(k, (g) => {
    bow(g, paint("paint", 0x7a94b8), [cx, y, cz], [4.5, 6.8], [-0.02, 0], all, { side: 0.4, bare: ["top", "in", "out"] }); const flat = (pts: V3[], s: "paint" | "enamel", tint: number) => { let e = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]!; e += p[0] * q[2] - q[0] * p[2]; }); const f = e > 0 ? pts : [...pts].reverse(); g.poly(s, f, [0, -1, 0], f.map((p) => [p[0], p[2]]), tint, false); };
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, m = a + Math.PI / n; beam(g, brass, P(a, 4.5, 0.02), P(a, 6.8, 0.02), 0.08, 0.1); const c = P(m, 5.65), round = (r: number, h: number, seg = 14, from = c): V3[] => Array.from({ length: seg }, (_, j) => { const t = (j / seg) * Math.PI * 2; return [from[0] + Math.cos(t) * r, y - h, from[2] + Math.sin(t) * r]; });
      flat(round(0.82, 0.035), "enamel", GILT); flat(round(0.72, 0.045), "paint", night[i % 4]!); const at = (u: number, v: number): V3 => { const t = m + u / 5.65; return P(t, 5.65 + v, 0.055); };
      if (i % 4 === 0) { flat(round(0.34, 0.052, 12, at(0.08, 0)), "paint", 0xf4ecc8); flat(round(0.3, 0.06, 12, at(-0.08, 0.06)), "paint", night[0]); } else if (i % 4 === 1) { flat([at(-0.4, -0.1), at(0.4, -0.1), at(0.28, -0.32), at(-0.26, -0.32)], "paint", 0x8a4a34); flat([at(-0.02, -0.06), at(0.34, -0.02), at(-0.02, 0.46)], "paint", 0xf4ead4); flat([at(-0.06, -0.06), at(-0.06, 0.36), at(-0.3, -0.02)], "paint", 0xf4ead4); }
      else if (i % 4 === 2) for (let j = 0; j < 5; j++) { const t = (j / 5) * Math.PI * 2 + 0.3, d = 0.44, w = 0.13; flat([at(Math.cos(t) * d, Math.sin(t) * d), at(Math.cos(t + 0.63) * w, Math.sin(t + 0.63) * w), at(0, 0), at(Math.cos(t - 0.63) * w, Math.sin(t - 0.63) * w)], "enamel", 0xf0d070); }
      else { flat([at(-0.36, 0.06), at(-0.1, -0.2), at(0.16, -0.12), at(0.3, 0.02), at(0.1, 0.18), at(-0.14, 0.2)], "paint", 0xf0b8a0); flat([at(0.26, 0.02), at(0.46, -0.16), at(0.46, 0.2)], "paint", 0xf0b8a0); }
    }
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2, r = i % 2 ? 3.9 : 3.2, w = 0.055; flat([P(a - w, 1.9), P(a, r), P(a + w, 1.9)], "enamel", i % 2 ? GILT : 0xf0d898); }
  });
}
/** Stairs as the rest of the world has them. A rounded edge to every nosing cost more than the steps did. */
const flight = (k: Kit, ...a: Parameters<typeof stairs> extends [Kit, ...infer R] ? R : never) => { let head: V3 = [0, 0, 0]; sharp(k, () => { head = stairs(k, ...a); }, a[3][0] === "x" ? [a[3][1] === "+" ? 1 : -1, 0] : [0, a[3][1] === "+" ? 1 : -1]); return head; };
const rail = (k: Kit, ...a: Parameters<typeof railing> extends [Kit, ...infer R] ? R : never) => sharp(k, () => railing(k, ...a));
/** Boards that stop at the rail, with a gilt line and raised panels. */
function wainscot(f: Face, a: number, b: number, y: number) { const k = f.k; slim(f, () => on(f, "wood", (a + b) / 2, y, 0.02, b - a, 1.1, 0.04, { tint: 0xe0a07c }), true); slim(f, () => on(f, "enamel", (a + b) / 2, y + 1.1, 0.03, b - a, 0.06, 0.07, { tint: GILT })); slim(f, () => lying(k, () => { on(f, "wood", (a + b) / 2, y, 0.03, b - a, 0.16, 0.07, { tint: 0x7a4634 }); on(f, "wood", (a + b) / 2, y + 0.98, 0.03, b - a, 0.12, 0.06, { tint: 0xc08060 }); })); const n = Math.round((b - a) / 1.5); for (let i = 0; i < n; i++) { const u = a + ((b - a) * (i + 0.5)) / n, w = (b - a) / n; slim(f, () => on(f, "wood", u - w / 2, y + 0.16, 0.035, 0.14, 0.82, 0.045, { tint: 0xc08060 }), true); } }
/** Stone stand with a foot, a cap and a carved panel. Somebody has been at a few of the great men. */
function plinth(k: Kit, x: number, y: number, z: number, yaw: number) {
  const l = luck([x, y, z], 9), t = l.pick([0xf4e8d8, 0xe8dcc8, 0xd8c8b8]); instead(k, () => { k.box("marble", x, y, z, 0.75, 1.02, 0.75, { tint: 0xf4e8d8, bevel: 0.03 }); k.box("limewash", x, y + 1.02, z, 0.86, 0.08, 0.86, { tint: 0xfff0d8, bevel: 0.02 }); }, (g) => { g.box("marble", x, y, z, 0.8, 0.14, 0.8, { bevel: 0, tint: t }); g.box("marble", x, y + 0.14, z, 0.66, 0.86, 0.66, { bevel: 0, tint: t }); for (const [h, w, high] of [[0.14, 0.74, 0.05], [0.93, 0.76, 0.07]] as const) g.box("marble", x, y + h, z, w, high, w, { bevel: 0, tint: t }); g.box("marble", x, y + 1, z, 0.86, 0.1, 0.86, { bevel: 0, tint: t }); for (const [side, at, u] of [["x+", x, z], ["x-", x, z], ["z+", z, x], ["z-", z, x]] as const) { const f: Face = { k: g, side, at: at + (side[1] === "+" ? 0.33 : -0.33) }, quad = (w: number, y0: number, y1: number): [number, number][] => [[u - w, y + y0], [u + w, y + y0], [u + w, y + y1], [u - w, y + y1]]; cut(f, "enamel", quad(0.21, 0.28, 0.8), 0.004, GILT); cut(f, "marble", quad(0.18, 0.31, 0.77), 0.008, 0xc8b8a8); } });
  k.prop("marble_bust_01", x, y + 1.1, z, yaw + l(-0.5, 0.5)); const kind = Math.floor(l(0, 5)); seen(k, (g) => { if (kind === 0) topper(g, [x, y + 1.1 + BUST, z], 0x202024); else if (kind === 1) plush(g, () => bow(g, paint("carpet", l.pick([0x3f7a5a, 0xb83a42, 0x3a5a98])), [x, y + 1.29, z], [0.06, 0.105], [0, 0.06], [0, Math.PI * 2], { side: 0.9 })); else if (kind === 2) lathe(g, "paint", [x, y + 1.08 + BUST, z], [[0.085, 0], [0, 0.24]], { seg: 8, tint: (u) => rgb(Math.round(u * 8) % 2 ? 0xe0b040 : 0xb83a42) }); });
}
/** How tall the bust is. */
const BUST = 0.44;
/** What the interval left on the two bars. Nobody has come back for their ices. */
function bars(k: Kit) { seen(k, (g) => { for (const s of [-1, 1]) { const l = luck([s, 0, 26], 12), y = 1.053, at = (u: number, v: number): V3 => [s * 8.6 + u, y, 25.67 + v]; for (let i = 0; i < 7; i++) flute(g, at(-1 + (i % 4) * 0.1 + l(-0.02, 0.02), -0.12 + Math.floor(i / 4) * 0.12), l.one(2)); lathe(g, "enamel", at(0.55, 0), [[0.2, 0], [0.24, 0.02], [0, 0.022]], { seg: 10, tint: 0xd8dce0 }); for (let i = 0; i < 5; i++) { const a = i * 1.26; ice(g, [s * 8.6 + 0.55 + Math.cos(a) * 0.13, y + 0.022, 25.67 + Math.sin(a) * 0.13], l); } ice(g, at(0.98, 0.1), l); for (let i = 0; i < 3; i++) sheet(g, s * 8.6 - 0.35 + l(-0.05, 0.05), y + 0.004 + i * 0.003, 25.65, l(-0.3, 0.3), 0.16, 0.22, 0xf4ead4); write(g, "ICES 2", [s * 8.6 + 0.05, y + 0.15, 25.55], [-1, 0, 0], [0, 1, 0], 0.09, 0x8a2c34, { middle: true }); cut({ k: g, side: "z-", at: 25.56 }, "limewash", [[s * 8.6 - 0.2, y], [s * 8.6 + 0.3, y], [s * 8.6 + 0.3, y + 0.28], [s * 8.6 - 0.2, y + 0.28]], 0, 0xf4ead4); } }); }

/** The orchestra, gone in a hurry. Their stands, chairs and one harp are still here. */
function pit(k: Kit) {
  k.slab("parquet", -BOWL, BOWL, UNDER - 0.3, UNDER, REARWALL - 0.3, PIT, { bevel: 0, tint: 0xc8a080 }); k.slab(WINE.surf, -BOWL, BOWL, UNDER - 0.3, LOW, PIT, PIT + 0.3, { bevel: 0, tint: WINE.tint });
  // the floor of the stalls ends in the same plane as this wall, so the side the band sees gets a skin of its own
  seen(k, (g) => cut({ k: g, side: "z-", at: PIT }, WINE.surf, [[-BOWL, UNDER], [BOWL, UNDER], [BOWL, LOW], [-BOWL, LOW]], 0.012, WINE.tint));
  k.slab("paint", -7.8, 7.8, LOW, LOW + 0.92, PIT - 0.02, PIT + 0.18, { tint: 0xa84048, bevel: 0.01 }); k.slab("carpet", -7.85, 7.85, LOW + 0.9, LOW + 0.98, PIT - 0.07, PIT + 0.23, { tint: 0xb83a42, bevel: 0.02 });
  // the front of the stage, with three doors under it
  k.wall("wood", "x", 1.05, -BOWL, BOWL, UNDER, -0.3, 0.3, [-5.6, 0, 5.6].map((at) => ({ at, w: 1.8, h: 2.25 })), { tint: 0xe0b498 }); for (const x of [-5.6, 0, 5.6]) surround({ k, side: "z+", at: 1.2 }, x, UNDER, 1.8, 2.25, { m: paint("wood", 0xa07054) });
  for (let x = -6; x <= 6; x += 1.2) seen(k, (g) => shell(g, x)); for (const x of [-4.8, 0, 4.8]) k.lamp([x, 1.5, -0.6], 0xffe0b0, 26, 10);
  for (const s of [-1, 1] as const) {
    flight(k, s * 5.6, UNDER, 4.9, s > 0 ? "x+" : "x-", 1.2, LOW - UNDER, { m: paint("wood", 0xe4b088), rails: [s], rail: "bars", tint: GILT }); k.slab("wood", Math.min(s * 7.86, s * BOWL), Math.max(s * 7.86, s * BOWL), UNDER, LOW, 3.1, PIT + 0.01, { bevel: 0, tint: 0xe4b088 });
    flight(k, s * 8.58, LOW, 3.12, "z-", 1.4, -LOW, { m: paint("wood", 0xe4b088) }); rail(k, [s * 7.9, LOW, 3.14], [s * 7.9, LOW, 4.26], "bars", GILT); rail(k, [s * 7.85, LOW, 3.12], [s * 7.85, 0, 1.24], "bars", GILT); k.slab("wood", Math.min(s * 7.84, s * BOWL), Math.max(s * 7.84, s * BOWL), UNDER, LOW, 1.2, 3.12, { bevel: 0, tint: 0xc49078 });
  }
  for (const [x, z, a] of [[-4, 3, 0.4], [-2.6, 2.4, 0.2], [-2.2, 3.8, 0.1], [2.2, 2.6, -0.1], [3.4, 3.2, -0.3], [4.6, 2.5, -0.5], [2.6, 4.2, -0.1], [-4.4, 4.2, 0.5]] as const) { seat(k, x, UNDER, z, a); stand(k, x + Math.sin(a) * 0.7, UNDER, z + Math.cos(a) * 0.7, a); }
  k.box("wood", 0, UNDER, 4.4, 1.2, 0.35, 1, { tint: 0x9a3a40 }); stand(k, 0, UNDER + 0.35, 4.05, Math.PI); item(k, "piano", -7.2, UNDER, 1.3, 0); for (const [x, z, r, h, foot] of [[6.6, 2.2, 0.5, 0.75, 0.42], [7.4, 3.1, 0.42, 0.7, 0.36]] as const) instead(k, () => { k.cyl("paint", x, UNDER, z, foot, r, h, 18, { tint: 0xc08048 }); k.cyl("limewash", x, UNDER + h, z, r, r, 0.03, 18, { solid: false }); }, (g) => kettle(g, [x, UNDER, z], r, h)); seen(k, (g) => harp(g, 2.62, UNDER, 1.46));
  for (const x of [-4.4, 0, 4.4]) k.lamp([x, UNDER + 1.9, 3.4], 0xffca90, 16, 8);
}
/** A desk on three feet with tonight's part on it, and a pencil note where the conductor always rushes. */
function stand(k: Kit, x: number, y: number, z: number, yaw: number) {
  seen(k, (g) => {
    const l = luck([x, y, z], 14), iron = 0x3a3e44, { put } = turned([x, y + 1.02, z], yaw + Math.PI, -0.35), P = (a: number, b: number, o = 0) => put([a, b, o]); for (let i = 0; i < 3; i++) { const a = yaw + i * 2.094; rod(g, "enamel", [x + Math.sin(a) * 0.24, y + 0.01, z + Math.cos(a) * 0.24], [x, y + 0.3, z], 0.009, iron, 3); } rod(g, "enamel", [x, y + 0.2, z], P(0, 0.06, -0.02), 0.012, iron, 5);
    g.box("enamel", x, y + 1.02, z, 0.5, 0.33, 0.012, { yaw: yaw + Math.PI, pitch: -0.35, bevel: 0, tint: iron }); const quad = (a: number, b: number, c: number, d: number, o: number, t: number, s: "limewash" | "enamel" | "paint" = "paint") => flat(g, s, [P(a, c, o), P(b, c, o), P(b, d, o), P(a, d, o)], t, false); quad(-0.25, 0.25, 0.0, 0.035, 0.03, 0x565c64, "enamel"); const page = l.pick([0xf8f0dc, 0xf0e4c8]); quad(-0.215, -0.004, 0.03, 0.31, 0.012, page, "limewash"); quad(0.004, 0.215, 0.03, 0.31, 0.012, page, "limewash");
    for (const a of [-0.195, 0.024]) for (let i = 0; i < 4; i++) { const h = 0.262 - i * 0.055; quad(a, a + 0.17, h, h + 0.006, 0.015, 0x5a5450); quad(a, a + 0.17, h + 0.02, h + 0.026, 0.015, 0x5a5450); const u = a + l(0.01, 0.12); quad(u, u + 0.035, h - 0.004, h + 0.014, 0.016, 0x3a3434); }
  });
}
/** Copper kettle drum on its legs. */
function kettle(g: Kit, [x, y, z]: V3, r: number, h: number) {
  lathe(g, "enamel", [x, y, z], [[r * 0.3, h * 0.24], [r * 0.7, h * 0.38], [r * 0.94, h * 0.66], [r * 0.98, h * 0.9]], { seg: 14, tint: (_, j) => rgb([0x8a4a2c, 0xb8683c, 0xd88850, 0xe89c60][j]!) }); lathe(g, "paint", [x, y, z], [[r, h * 0.88], [r * 1.02, h + 0.015], [r * 0.95, h + 0.03], [0, h + 0.03]], { seg: 14, tint: (_, j) => rgb(j < 2 ? 0x4a4c50 : 0xf0e4c8) });
  for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.5, c = Math.cos(a), s = Math.sin(a); rod(g, "enamel", [x + c * r * 0.72, y, z + s * r * 0.72], [x + c * r * 0.97, y + h * 0.86, z + s * r * 0.97], 0.02, 0x4a4c50, 4); rod(g, "enamel", [x + c * r * 1.02, y + h * 0.92, z + s * r * 1.02], [x + c * r * 1.02, y + h + 0.07, z + s * r * 1.02], 0.014, 0xd8b060, 4); }
  const l = luck([x, y, z], 15), a = l(0, 6); for (const e of [-0.06, 0.06]) { const p: V3 = [x + Math.cos(a) * e, y + h + 0.045, z + Math.sin(a) * e], q: V3 = [p[0] - Math.sin(a + e) * 0.34, p[1], p[2] + Math.cos(a + e) * 0.34]; rod(g, "wood", p, q, 0.009, 0xe0b080, 4); ball(g, "limewash", p, 0.032, 0xf4ecdc, 6); }
}
/** The harp, up against the front of the stage where nobody would have to carry it. */
function harp(g: Kit, x: number, y: number, z: number) {
  const at = (u: number, h: number, o = 0): V3 => [x + u, y + h, z + o], neck: V3[] = [at(-0.36, 1.62), at(-0.24, 1.72), at(-0.06, 1.6), at(0.12, 1.42), at(0.28, 1.42), at(0.37, 1.26)]; lathe(g, "enamel", at(-0.36, 0), [[0.09, 0], [0.08, 0.1], [0.04, 0.16], [0.045, 1.4], [0.08, 1.52], [0.055, 1.62], [0.08, 1.7], [0, 1.8]], { seg: 8, tint: GILT }); cord(g, "enamel", neck, 0.045, 0xd8a848, 6);
  bent(g, "wood", [0, 1, 2, 3, 4].map((i) => { const a = (i / 4) * Math.PI * 2 * 0.999, c = Math.cos(a), s = Math.sin(a); return [at(-0.24 + c * 0.14, 0.12, s * 0.15), at(0.38 + c * 0.05, 1.3, s * 0.06)]; }).reverse(), { soup: false, solid: false, tint: 0xd89060, crease: 0.9 }); g.box("wood", x - 0.28, y, z, 0.46, 0.12, 0.34, { bevel: 0, tint: 0xa86c48 });
  for (let i = 0; i < 9; i++) { const t = (i + 1) / 10, n = t * 5, j = Math.floor(n), a = neck[j]!, b = neck[j + 1]!; rod(g, "enamel", at(mix(-0.2, 0.34, t), mix(0.24, 1.2, t)), [mix(a[0], b[0], n - j), mix(a[1], b[1], n - j), z], 0.004, i % 3 ? 0xf4ecd8 : 0xc84a40, 3); }
}
/** Footlight: a gilt scallop shell with a lamp in it, its back to the house. */
function shell(g: Kit, x: number) {
  const n = 8, P = (i: number, r: number, h: number, back: number): V3 => { const a = Math.PI * (i / n); return [x - Math.cos(a) * r, h * Math.sin(a) + 0.012, 1.02 + back * Math.sin(a)]; }, tone = (d: number) => (i: number): V3 => rgb(i % 2 ? 0xe8bc60 : 0xb08438).map((v) => v * d) as V3, ribs = Array.from({ length: n + 1 }, (_, i) => [P(i, 0.1, 0.02, 0.1), P(i, 0.3 + (i % 2) * 0.03, 0.2 + (i % 2) * 0.02, 0.06), P(i, 0.27 + (i % 2) * 0.03, 0.27 + (i % 2) * 0.03, -0.08)]);
  bent(g, "enamel", ribs, { soup: false, solid: false, crease: 0.1, tint: tone(1) }); bent(g, "enamel", [...ribs].reverse(), { soup: false, solid: false, crease: 0.1, tint: (i) => tone(0.7)(n - i) }); g.box("enamel", x, 0, 1.03, 0.66, 0.02, 0.24, { bevel: 0, tint: 0x3a3430 }); lathe(g, "lampWarm", [x, 0.02, 0.97], [[0.05, 0], [0.075, 0.07], [0, 0.14]], { seg: 7 });
}

/** The lighting bridge: across the whole house over the front stalls, and one jump from the chandelier. */
function lights(k: Kit) {
  const z0 = 4.6, z1 = 6.4, iron = 0x4a4038; k.slab("tread", -X, X, BRIDGE - 0.08, BRIDGE, z0, z1, { bevel: 0, tint: 0xe8d8c0 }); for (const z of [z0 + 0.05, z1 - 0.05]) k.slab("enamel", -X, X, BRIDGE - 0.36, BRIDGE - 0.02, z - 0.05, z + 0.05, { solid: false, bevel: 0, tint: iron }); for (let x = -14; x <= 14; x += 4) { for (const z of [z0 + 0.05, z1 - 0.05]) beam(k, paint("enamel", iron), [x, BRIDGE, z], [x, LID, z], 0.07); k.box("enamel", x, BRIDGE - 0.24, (z0 + z1) / 2, 0.08, 0.16, z1 - z0, { solid: false, bevel: 0, tint: iron }); }
  const front = (a: number, b: number) => rail(k, [a, BRIDGE, z0 + 0.05], [b, BRIDGE, z0 + 0.05], "iron", iron), back = (a: number, b: number) => rail(k, [a, BRIDGE, z1 - 0.05], [b, BRIDGE, z1 - 0.05], "iron", iron), sheet = (a: number, b: number, z: number) => { k.slab("shutter", a, b, BRIDGE, BRIDGE + 0.95, z - 0.03, z + 0.03, { bevel: 0, tint: 0x9a5a50 }); k.slab("enamel", a, b, BRIDGE + 0.95, BRIDGE + 1.0, z - 0.05, z + 0.05, { solid: false, bevel: 0, tint: iron }); };
  front(-X, -8.6); sheet(-8.6, -5.8, z0 + 0.05); front(-5.8, -1.2); sheet(-1.2, 1.2, z0 + 0.05); front(1.2, 5.8); sheet(5.8, 8.6, z0 + 0.05); front(8.6, X); back(-13.1, -7.4); sheet(-7.4, -4.8, z1 - 0.05); back(-4.8, -1.7); back(1.7, 4.8); sheet(4.8, 7.4, z1 - 0.05); back(7.4, 13.1); takeoff(k, [-1.5, z1 - 0.13], [1.5, z1 - 0.13], BRIDGE + 0.003);
  for (const x of [-11.6, -10, -4.6, -3, 3, 4.6, 10, 11.6]) { k.cyl("enamel", x, BRIDGE - 0.62, z0 - 0.35, 0.18, 0.15, 0.6, 12, { pitch: -Math.PI / 2 - 0.5, solid: false, tint: 0x2b2b30 }); k.cyl("lampWarm", x, BRIDGE - 0.93, z0 - 0.92, 0.14, 0.14, 0.02, 12, { pitch: -Math.PI / 2 - 0.5, solid: false }); beam(k, paint("enamel", 0x2b2b30), [x, BRIDGE - 0.1, z0], [x, BRIDGE - 0.6, z0 - 0.4], 0.05); }
  for (const s of [-1, 1] as const) { const [, , h] = flight(k, s * 13.95, T2, 11, "z-", 1.3, BRIDGE - T2, { kind: "iron", rails: [-s as 1 | -1] }); landing(k, Math.min(s * 13.2, s * X), Math.max(s * 13.2, s * X), BRIDGE, z1 - 0.01, h + 0.02, { kind: "steel", rails: [s > 0 ? "x0" : "x1"] }); }
  for (const x of [-9, 0, 9]) k.lamp([x, BRIDGE + 2.2, 5.5], 0xffd8a0, 20, 9);
}

function foyer(k: Kit) {
  const doors = [[0, 0, 3, 2.7], [-12.1, 0, 2, 2.5], [12.1, 0, 2, 2.5], [-6.5, T1, 2, 2.4], [6.5, T1, 2, 2.4], [-6.5, T2, 2, 2.5], [6.5, T2, 2, 2.5]] as const, rose = paint("rosePlaster", 0xf0d0b8);
  skin(k, WINE, "x", FOYER + 0.2, -X, X, 0, LID, 0.4, doors.map(([at, lo, w, h]) => ({ at, w, lo, hi: lo + h }))); for (const [u, y, w, h] of doors) doorway(k, "x", FOYER, FOYER + 0.4, u, y, w, h, paint("enamel", GILT));
  k.slab("floorTile", -X, X, -0.4, 0, FOYER, END, { bevel: 0, tint: 0xf8ecdc }); k.slab(rose.surf, -X - 0.5, X + 0.5, -0.4, LID, END, END + 0.5, { bevel: 0, tint: rose.tint });
  const h1 = (s: number): Rect => [Math.min(s * 13.2, s * X), Math.max(s * 13.2, s * X), 29.6, 33], h2 = (s: number): Rect => [Math.min(s * 11.1, s * 12.75), Math.max(s * 11.1, s * 12.75), 30.2, 33.8];
  deck(k, [-X, X, FOYER, END], T1, [h1(-1), h1(1)], paint("carpet", 0x9c3a42)); deck(k, [-X, X, FOYER, END], T2, [h2(-1), h2(1)], paint("carpet", 0x9c3a42)); const lid = (g: Kit, z: number) => g.slab("paint", -X, X, ROOF, ROOF + 0.3, z, END, { bevel: 0, tint: 0xf4e2c4 }); instead(k, () => lid(k, FOYER), (g) => lid(g, FOYER + 0.3)); // its end would show through the wall of the house
  for (const s of [-1, 1] as const) {
    flight(k, s * 14.05, 0, 28.6, "z+", 1.6, T1, { m: paint("marble", 0xf8ece0), rails: [s], rail: "bars", tint: GILT }); flight(k, s * 11.9, T1, 34.6, "z-", 1.5, T1, { m: paint("marble", 0xf8ece0), kind: "open", rails: [1, -1], rail: "bars", tint: GILT });
    rail(k, [s * 13.25, T1, 29.6], [s * 13.25, T1, 33], "bars", GILT); rail(k, [s * 13.25, T1, 29.6], [s * X, T1, 29.6], "bars", GILT); rail(k, [s * 11.05, T2, 30.2], [s * 11.05, T2, 33.8], "bars", GILT); rail(k, [s * 12.8, T2, 30.2], [s * 12.8, T2, 33.8], "bars", GILT); rail(k, [s * 11.05, T2, 33.85], [s * 12.8, T2, 33.85], "bars", GILT);
  }
  // box office in the middle, so nobody can shoot in through the big doors
  k.slab("wood", -2.4, 2.4, 0, 1.05, 30.2, 31.8, { tint: 0xd8906c, bevel: 0 }); k.slab("granite", -2.5, 2.5, 1.05, 1.12, 30.1, 31.9, { tint: 0xf4e4d4, bevel: 0.02 }); k.slab("wood", -2.2, 2.2, 1.12, 2.5, 30.7, 31.3, { tint: 0xe0a07c, bevel: 0 }); lying(k, () => k.slab("wood", -2.35, 2.35, 2.5, 2.62, 30.55, 31.45, { tint: 0x6a3a2c, bevel: 0.03 }));
  for (const [side, at] of [["z-", 30.7], ["z+", 31.3]] as const) {
    const f: Face = { k, side, at }, way = side === "z-" ? -1 : 1; signboard({ k, side, at: at + way * 0.13 }, side === "z-" ? "SOLD OUT" : "TICKETS", 0, 2.35, 0.25, { board: paint("wood", 0x3a2a40), ink: 0xf4d890 });
    // two windows with the blinds down, or as far down as the one on the right will go
    seen(k, (g) => { const h: Face = { ...f, k: g }; for (const u of [-1.1, 1.1]) {
      on(h, "enamel", u, 1.22, 0.02, 1.62, 1.08, 0.04, { tint: GILT }); on(h, "wood", u, 1.28, 0.035, 1.48, 0.96, 0.02, { tint: 0x2a1c1c }); const open = u * way > 0 ? 0.34 : 0; on(h, "limewash", u, 1.28 + open, 0.05, 1.42, 0.96 - open, 0.012, { tint: 0xecdcb0 }); on(h, "woodLight", u, 1.27 + open, 0.055, 1.44, 0.035, 0.025, { tint: 0xb88858 });
      for (let i = -3; i <= 3; i++) rod(g, "enamel", [u + i * 0.22, 1.26, at + way * 0.09], [u + i * 0.22, 2.24, at + way * 0.09], 0.011, GILT); write(g, u * way > 0 ? "BACK IN 5" : "CLOSED", [u, 1.94, at + way * 0.062], [way, 0, 0], [0, 1, 0], 0.13, 0x7a2c30, { middle: true }); }
      const l = luck([way, 1, 31], 4); for (let i = 0; i < 5; i++) sheet(g, l(-2, 2), 1.124, at + way * l(0.14, 0.5), l(0, 3), 0.07, 0.14, l.pick([0xf0b8a0, 0xf4ead4, 0xa8c8d0])); lathe(g, "enamel", [0, 1.12, at + way * 0.3], [[0.07, 0], [0.065, 0.02], [0.05, 0.05], [0, 0.07], [0.012, 0.075], [0, 0.095]], { seg: 9, tint: GILT });
    });
    for (const u of [-1.75, -0.6, 0.6, 1.75]) panel({ k, side, at: side === "z-" ? 30.2 : 31.8 }, u - 0.5, u + 0.5, 0.2, 0.66, 0x7a3440, 0.03);
  }
  // tall windows on to the night, with their curtains drawn back
  const back: Face = { k, side: "z-", at: END }; for (const x of [-9, -4.4, 4.4, 9]) { on(back, "enamel", x, 1.17, 0.03, 1.5, 1.52, 0.06, { tint: GILT }); on(back, "pane", x, 1.24, 0.065, 1.36, 1.38, 0.02); seen(k, (g) => { const h: Face = { ...back, k: g }; on(h, "enamel", x, 1.24, 0.085, 0.05, 1.38, 0.03, { tint: GILT }); for (const y of [1.66, 2.1]) on(h, "enamel", x, y, 0.082, 1.36, 0.035, 0.024, { tint: GILT }); drapes(g, x, 2.72, 1.18, 1.05); }); }
  poster(back, "dancing", 0, 1.74, 1.5, 0.05); signboard(back, "TONIGHT - THE DROWNED MOON", 0, 2.32, 0.24, { board: paint("wood", 0x3a2a40), ink: 0xf4d890 });
  for (const y of [0, T1, T2]) { wainscot({ k, side: "z-", at: END }, -X, X, y); for (const s of [-1, 1]) wainscot({ k, side: s > 0 ? "x-" : "x+", at: s * X }, FOYER + 0.4, END, y); }
  for (const s of [-1, 1]) { item(k, "sofa", s * 6.6, 0, 35.9, Math.PI); k.prop("potted_plant_02", s * 8.2, 0, 35.3, 0.4); k.prop("potted_plant_02", s * 4.9, 0, 35.3, 1.4); plinth(k, s * 9.6, 0, 28.4, 0); item(k, "cabinet", s * 4.6, 0, 27.45, 0); seen(k, (g) => { for (const z of [30.4, 32.4]) lathe(g, "enamel", [s * 4, 0, z], [[0.16, 0], [0.15, 0.03], [0.03, 0.07], [0.026, 0.86], [0.05, 0.9], [0.03, 0.94], [0.055, 1], [0, 1.05]], { seg: 9, tint: GILT }); plush(g, () => cord(g, "carpet", slack([s * 4, 0.9, 30.4], [s * 4, 0.9, 32.4], 0.25, 9), 0.028, 0xb83a42, 6)); });
    item(k, "sofa", s * 7.6, T1, 35.9, Math.PI); plinth(k, s * 3.2, T1, 35.2, Math.PI); plinth(k, s * 9, T1, 31, Math.PI / 2); hamper(k, s * 7.6, T2, 34.8, 0.1); item(k, "sofa", s * 3, T2, 35.9, Math.PI); plinth(k, s * 8.6, T2, 30.6, Math.PI / 2); }
  const front: Face = { k, side: "z+", at: FOYER + 0.4 }; for (const y of [0, T1, T2]) { for (const x of [-14.6, -9.4, -3.4, 3.4, 9.4, 14.6]) { on(front, "enamel", x, y, 0.05, 0.26, 2.7, 0.1, { tint: GILT, bevel: 0 }); on(front, "paint", x, y + 0.2, 0.08, 0.14, 2.3, 0.08, { tint: 0xf4e2c4, bevel: 0 }); } on(front, "enamel", 0, y + (y === T2 ? 3.1 : 2.72), 0.05, X * 2, 0.08, 0.12, { tint: GILT }); }
  (["dancing", "pigeons", "tejados", "slipper"] as const).forEach((id, i) => { for (const y of [0, T1]) { let x = [-7.9, -4.9, 4.9, 7.9][i]!; if (y && Math.abs(Math.abs(x) - 6.5) < 1.3) continue; x = y || Math.abs(x) > 6 ? x : x * 1.245; on(front, "enamel", x, y + 1.02, 0.02, 1.02, 1.5, 0.05, { tint: GILT, bevel: 0.015 }); poster(front, id, x, y + 1.77, id === "slipper" ? 2 : id === "tejados" ? 1.45 : 1.95, 0.05); } });
  // the great and the good, all the way up the stairs, and a paler oblong where one has gone
  for (const [y, xs] of [[T1, [-10.4, -5.2, 0, 5.2, 10.4]], [T2, [-9.4, -6, 0, 6, 9.4]]] as const) { panels(back, -X + 0.4, X - 0.4, y + 1.32, y === T1 ? 1.24 : 1.5, 0xc08070, 2.4, 0.3); for (const x of xs) if (x !== 5.2) portrait(back, x, y + (y === T1 ? 1.96 : 2.1), luck([x, y, END], 22), 1.05); else { on(back, "rosePlaster", x, y + 1.46, 0.045, 0.72, 0.96, 0.01, { tint: 0xe0a898 }); seen(k, (g) => rod(g, "enamel", [x, y + 2.5, END - 0.05], [x, y + 2.5, END - 0.09], 0.008, 0x888888)); } }
  for (const s of [-1, 1]) for (const y of [0, T1, T2]) { const f: Face = { k, side: s > 0 ? "x-" : "x+", at: s * X }; if (y === T2) panels(f, FOYER + 0.6, END - 0.2, y + 1.32, 1.5, 0xc08070, 2.4, 0.3); else panels(f, 33.4, END - 0.2, y + 1.32, 1.24, 0xc08070, 2.4, 0.3); }
  for (const y of [T1, T2]) for (const [a, b] of [[-14.4, -9.6], [-3.2, 3.2], [9.6, 14.4]] as const) { panels(front, a, b, y + 0.2, 0.7, 0xa84c48, 1.5, 0.16); panels(front, a, b, y + 1.06, 1.46, 0xa84c48, 1.5, 0.16); }
  // a woven border to the carpets upstairs, and a lozenge under each lamp
  seen(k, (g) => { for (const y of [T1, T2]) { const h = y + 0.006, [x0, x1, z0, z1] = [-10.6, 10.6, FOYER + 0.75, END - 0.95], strip = (a: number, b: number, c: number, d: number, t: number, up = 0) => sheet(g, (a + b) / 2, h + up, (c + d) / 2, 0, b - a, d - c, t, "carpet"); for (const [e, w, t] of [[0, 0.34, 0x3a2438], [0.09, 0.05, 0xd8a850], [0.2, 0.05, 0xd8a850]] as const) { const u = e ? 0.002 : 0; strip(x0 + e, x1 - e, z0 + e, z0 + e + w, t, u); strip(x0 + e, x1 - e, z1 - e - w, z1 - e, t, u); strip(x0 + e, x0 + e + w, z0 + e + w, z1 - e - w, t, u); strip(x1 - e - w, x1 - e, z0 + e + w, z1 - e - w, t, u); } for (let i = 0; i < 7; i++) for (const [q, t] of [[1.5, 0x3a2438], [1.24, 0xd8a850], [1.14, 0x7a2c40], [0.5, 0xd8a850]] as const) sheet(g, -8.7 + i * 2.9, h + (1.6 - q) * 0.004, 31.4, Math.PI / 4, q, q, t, "carpet"); } });
  // torn tickets by the doors, and confetti nobody will own up to
  seen(k, (g) => { const l = luck([0, 0, 28], 31); for (let i = 0; i < 46; i++) { const a = l(-1, 1); sheet(g, a * Math.abs(a) * 5, 0.004 + i * 0.0002, 28.6 + l(-1.1, 1.3), l(0, 3), 0.05, l.one(3) ? 0.12 : 0.06, l.pick([0xf0b8a0, 0xf4ead4, 0xa8c8d0, 0xf4ead4])); } });
  for (const x of [-9.5, -3.4, 3.4, 9.5]) for (const [y, z] of [[T1 - 0.3, 33.4], [T2 - 0.3, 31.6], [ROOF, 31.6]] as const) globe(k, x, y, z, 0.35, 28); for (const s of [-1, 1]) globe(k, s * 12.1, T1 - 0.3, 28.8, 0.3, 20);
}

/** A pair of short curtains held back to either side of a window, and the pole they hang from. */
function drapes(g: Kit, x: number, top: number, low: number, half: number) { const c = rgb(0xa83238); plush(g, () => { for (const s of [-1, 1]) { const n = 8; bent(g, "carpet", Array.from({ length: n + 1 }, (_, i) => { const t = i / n, w = Math.sin(i * 2.1) * 0.03; return [[low, 0.16], [mix(low, top, 0.42), 0.13], [top, 0.42]].map(([y, wide]): V3 => { const u = half - t * wide!; return [x - (s > 0 ? u : -(half - wide! + t * wide!)), y!, END - 0.13 + w]; }); }).reverse(), { soup: false, solid: false, crease: 0.1, tint: (i) => { const q = 0.8 + 0.35 * Math.sin(i * 2.1); return [c[0] * q, c[1] * q, c[2] * q]; } }); } }); rod(g, "enamel", [x - half - 0.12, top, END - 0.13], [x + half + 0.12, top, END - 0.13], 0.022, GILT, 6); }

// ---------------------------------------------------------------- the stage's side
const traps: Rect[] = [[3.6, 5.4, -5, -3.2], [-5.4, -3.6, -5, -3.2]];
function stageSide(k: Kit) {
  for (const r of around([-X, X, REARWALL, 0], traps)) k.slab("woodLight", r[0], r[1], -0.3, 0, r[2], r[3], { bevel: 0, tint: 0xe4d0b8 }); k.slab("woodLight", -BOWL, BOWL, -0.3, 0, 0, 1.2, { bevel: 0, tint: 0xe4d0b8 });
  for (const s of [-1, 1]) { k.slab(brick.surf, s * X, s * (X + 0.5), -0.4, FLY, BACK - 0.5, 0, { bevel: 0, tint: brick.tint }); }
  k.slab(brick.surf, -X - 0.5, X + 0.5, -0.4, FLY, BACK - 0.5, BACK, { bevel: 0, tint: brick.tint }); k.slab("concrete", -X, X, FLY, FLY + 0.3, BACK, 0, { bevel: 0, tint: 0x9a948c });
  ship(k); waves(k, -5.4, -1.1, -2.2, 0x3f8aa0); waves(k, 1.7, 6.2, -2.4, 0x3f8aa0); waves(k, -2.6, 2.9, -5.9, 0x2f6f90); waves(k, -7.4, -4.2, -6.3, 0x2f6f90);
  for (const [x, z, w, h] of [[0.2, -3.6, 1.7, 2.3], [-6.9, -3.3, 1.5, 2.1], [7.2, -4.4, 1.6, 2.5]] as const) rock(k, x, z, w, h); moon(k, 0, 10.7, -15.5, 3, FLY);
  for (const [z, h] of [[-3, 4.6], [-6.9, 4.6], [-11.2, 4.6]] as const) for (const s of [-1, 1]) wingFlat(k, s * 9.3, z, 2.6, h, s > 0 ? 0x5a7a88 : 0x6a8078);
  // the traps: a lift stuck half way, so it's one climb down and one climb up
  for (const [a, b, c, d] of traps) { k.slab("wood", a + 0.05, b - 0.05, UNDER, -1.5, c + 0.05, d - 0.05, { tint: 0xe4bc8c, bevel: 0.01 }); for (const x of [a + 0.03, b - 0.03]) k.slab("enamel", x - 0.02, x + 0.02, UNDER, -0.02, c, c + 0.05, { solid: false, bevel: 0, tint: 0x3a4044 }); for (const [p, q, r, t] of [[a, b, c, c + 0.09], [a, b, d - 0.09, d], [a, a + 0.09, c, d], [b - 0.09, b, c, d]] as const) k.slab("limewash", p, q, 0, 0.008, r, t, { solid: false, bevel: 0, tint: 0xe8b43c }); }
  flies(k); under(k); behind(k);
  for (const [x, y] of [[-8, 5], [0, 5], [8, 5]] as const) for (const z of [-3, -10.6]) k.lamp([x, y, z], 0xc4d4ff, 58, 15); for (const s of [-1, 1]) for (const z of [-4, -11]) k.lamp([s * 12.4, 4.6, z], 0xffd8a8, 26, 10);
  for (const x of [-6, 0, 6]) k.lamp([x, 2.5, -13], 0xe4e4ff, 34, 10); for (const x of [-3, 3]) k.lamp([x, 1.4, -8.8], 0xffd8a8, 7, 5);
  for (const s of [-1, 1]) { rolls(k, s * 13.4 - 0.4, 0, -9.6, 3.6); hamper(k, s * 13.9, 0, -4.4, 1.4); hamper(k, s * 11.9, 0, -13.2, 0.3); costumes(k, s * 13.8, 0, -13.4, Math.PI / 2 + 0.1); k.prop("wooden_ladder", s * 14.6, 0, -6.4, s * 1.5); k.prop("korean_fire_extinguisher_01", s * 14.8, 0.6, -2.2, 0); }
  seen(k, wings);
}
/** Fly floors down each side, two bridges between them, clouds between those, and everything hung out of sight above. */
function flies(k: Kit) {
  const iron = 0x5a6068, slim = (x0: number, x1: number, z0: number, z1: number) => { k.slab("woodLight", x0, x1, T2 - 0.1, T2, z0, z1, { bevel: 0, tint: 0xe4ccb0 }); k.slab("enamel", x0, x1, T2 - 0.32, T2 - 0.1, z0 + 0.02, z1 - 0.02, { bevel: 0, tint: iron }); }, B = [[-5.4, -3.6], [-13.6, -11.8]] as const, W = 11;
  for (const s of [-1, 1]) slim(Math.min(s * W, s * X), Math.max(s * W, s * X), REARWALL, -0.8); for (const [a, b] of B) slim(-W, W, a, b);
  const r = (a: V3, b: V3) => rail(k, a, b, "iron", 0x8a4a40), sheet = (a: number, b: number, z: number) => { k.slab("wood", a, b, T2, T2 + 0.95, z - 0.04, z + 0.04, { tint: 0xc49078, bevel: 0.01 }); };
  for (const s of [-1, 1]) { const x = s * (W + 0.05); r([x, T2, -0.8], [x, T2, -3.6]); r([x, T2, -5.4], [x, T2, -7.2]); k.slab("wood", x - 0.05, x + 0.05, T2, T2 + 0.95, -9.8, -7.2, { tint: 0xc49078, bevel: 0.01 }); r([x, T2, -9.8], [x, T2, -11.8]); r([x, T2, -13.6], [x, T2, REARWALL]);
    // the pin rail, with a rope for everything overhead
    k.slab("wood", s * 14.1 - 0.08, s * 14.1 + 0.08, T2 + 0.9, T2 + 1.02, -14.6, -8, { solid: false, tint: 0xd49c74 }); for (const z of [-14.4, -11.3, -8.2]) k.box("wood", s * 14.1, T2, z, 0.14, 0.95, 0.14, { tint: 0xd49c74 }); seen(k, (g) => { const l = luck([s, T2, -11], 41); for (let i = 0; i < 16; i++) { const z = -14.3 + i * 0.4, x = s * 14.1, y = T2 + 0.96; lathe(g, "wood", [x, y - 0.3, z], [[0.018, 0], [0.018, 0.33], [0.034, 0.45], [0, 0.5]], { seg: 4, tint: 0xd8a878 }); rod(g, "enamel", [x, y, z], [s * 14.3, FLY - 0.6, z], 0.013, 0xc8a878, 3); if (l.one(6)) continue; const hue = l.pick([0xd8b888, 0xc8a878, 0xb89868]), px = x - s * 0.1, long = l(0.42, 0.66); cord(g, "enamel", [[x, y + 0.04, z], [px, y - 0.12, z - 0.075], [px, y - long, z - 0.05], [px, y - long, z + 0.05], [px, y - 0.12, z + 0.075], [x, y + 0.04, z]], 0.026, hue, 4); } write(g, s > 0 ? "OARS UP" : "MOON SEA FOG", [s * (X - 0.02), T2 + 1.75, -11.2], [0, 0, s], [0, 1, 0], 0.24, 0xf0e8d8, { l, middle: true }); }); hamper(k, s * 12.6, T2, -7.2, 0.2); }
  // bridge rails: open where the clouds are, boarded where somebody might want to hold
  const [f, g] = B; r([-W, T2, f[1] - 0.05], [-8.2, T2, f[1] - 0.05]); sheet(-8.2, -5.6, f[1] - 0.05); r([-2.4, T2, f[1] - 0.05], [2.4, T2, f[1] - 0.05]); sheet(5.6, 8.2, f[1] - 0.05); r([8.2, T2, f[1] - 0.05], [W, T2, f[1] - 0.05]); r([-W, T2, g[0] + 0.05], [-5.6, T2, g[0] + 0.05]); r([-2.4, T2, g[0] + 0.05], [2.4, T2, g[0] + 0.05]); r([5.6, T2, g[0] + 0.05], [W, T2, g[0] + 0.05]);
  for (const z of [f[0] + 0.05, g[1] - 0.05]) { r([-W, T2, z], [-5.9, T2, z]); r([-2.5, T2, z], [-1.4, T2, z]); sheet(-1.4, 1.4, z); r([1.4, T2, z], [2.5, T2, z]); r([5.9, T2, z], [W, T2, z]); for (const s of [-1, 1]) takeoff(k, [s * 4.2 - 1.4, z], [s * 4.2 + 1.4, z], T2 + 0.003); }
  // tall boards behind each landing, or a slide off a cloud would carry on over the far rail
  for (const z of [f[1] - 0.05, g[0] + 0.05]) for (const s of [-1, 1]) { const [a, b] = [Math.min(s * 2.4, s * 5.6), Math.max(s * 2.4, s * 5.6)]; k.slab("wood", a, b, T2, T2 + 2.4, z - 0.03, z + 0.03, { tint: 0x5a7a98, bevel: 0.01 }); for (const x of [a + 0.05, (a + b) / 2, b - 0.05]) k.slab("woodLight", x - 0.05, x + 0.05, T2, T2 + 2.4, z - 0.07, z + 0.07, { solid: false, bevel: 0, tint: 0xd8b080 }); }
  for (const s of [-1, 1]) cloud(k, s * 4.2, T2, -8.6, 3.4, 2.6, FLY); cloudlet(k, -7.8, 9.6, -7, 1, FLY - 0.4); cloudlet(k, 3.2, 9.6, -14.6, 1.3, FLY - 0.4); cloudlet(k, 8, 11.4, -4, 1.1, FLY - 0.4);
  // cloths flown out, on battens, and the grid they hang from
  for (const [z, y, t, w] of [[-2.2, 11, 0x8c3a40, 9], [-6.6, 12.4, 0x4a6a88, 8], [-10.4, 13.6, 0x7a9a78, 8.6], [-14.2, 14, 0xd0b888, 7]] as const) { seen(k, (g) => cloth(g, w, y, FLY - 1.4, z, t)); for (const h of [y, FLY - 1.4]) k.slab("enamel", -w - 0.3, w + 0.3, h - 0.04, h + 0.04, z - 0.04, z + 0.04, { solid: false, bevel: 0, tint: 0x9aa0a6 }); seen(k, (g) => { for (const x of [-w, -w / 2, 0, w / 2, w]) rod(g, "enamel", [x, FLY - 1.4, z], [x, FLY - 0.4, z], 0.014, 0xc8a878, 3); }); } for (let x = -12; x <= 12; x += 3) k.slab("enamel", x - 0.08, x + 0.08, FLY - 0.5, FLY - 0.3, REARWALL, -0.8, { solid: false, bevel: 0, tint: iron });
  for (const [z, n] of [[-3.3, 7], [-11.5, 7]] as const) for (let i = 0; i < n; i++) { const x = -9 + (18 * i) / (n - 1); k.box("enamel", x, T2 - 0.62, z, 0.8, 0.26, 0.3, { solid: false, bevel: 0.02, tint: 0x2b2b30 }); k.box("lampCool", x, T2 - 0.64, z, 0.66, 0.03, 0.22, { solid: false, bevel: 0 }); }
  for (const s of [-1, 1]) for (const z of [-3, -9.5]) k.lamp([s * 12.6, T2 + 2.6, z], 0xffdcb8, 40, 12); for (const x of [-5, 5]) for (const z of [-4.5, -12.7]) k.lamp([x, T2 + 2.8, z], 0xc4d4ff, 42, 13);
}
/** A cloth flown out of the way, painted both sides with the next act but one. */
function cloth(g: Kit, w: number, y0: number, y1: number, z: number, tint: number) {
  const n = 12, lo = shade(tint, 1.25); for (const s of [1, -1]) { bent(g, "paint", Array.from({ length: n + 1 }, (_, i) => { const x = s * mix(-w, w, i / n), q = Math.sin(i * 2.2) * 0.03; return [[x, y0, z + s * 0.012 + q], [x, y0 + 0.5, z + s * 0.012 + q], [x, y1, z + s * 0.012]] as V3[]; }), { soup: false, solid: false, crease: 0.1, tint: (i, j) => rgb(shade(j ? tint : lo, (j === 2 ? 0.6 : 1) * (i % 2 ? 0.9 : 1.05))) });
    const f: Face = { k: g, side: s > 0 ? "z+" : "z-", at: z + s * 0.05 }; for (let i = 0; i < n; i++) { const a = mix(-w, w, i / n), b = mix(-w, w, (i + 1) / n), m = (a + b) / 2; cut(f, "paint", [[a, y0 + 0.55], [m, y0 + 0.2], [b, y0 + 0.55], [b, y0 + 0.7], [m, y0 + 0.36], [a, y0 + 0.7]], 0, 0xe8c070); cut(f, "enamel", [[m, y0 + 0.75], [m + 0.13, y0 + 1], [m, y0 + 1.25], [m - 0.13, y0 + 1]], 0, i % 2 ? 0xe8c070 : lo); } }
}
/** Down the long brick walls of the wings: rules, buckets of sand, rope on hooks, and what holds up the extinguisher. */
function wings(g: Kit) {
  for (const s of [-1, 1]) {
    const f: Face = { k: g, side: s > 0 ? "x-" : "x+", at: s * X }, l = luck([s * X, 1, -7], 16), r: V3 = [0, 0, s], put = (z: number, y: number, words: string, high: number, t: number) => write(g, words, [s * (X - 0.03), y, z], r, [0, 1, 0], high, t, { l, middle: true });
    on(f, "wood", -2.2, 0.5, 0.2, 0.5, 0.06, 0.4, { tint: 0xb83a34 }); on(f, "wood", -2.2, 0.56, 0.015, 0.5, 0.85, 0.03, { tint: 0xb83a34 }); put(-2.2, 1.28, "FIRE", 0.13, 0xf8f0e0);
    const [a, b, y0] = [-10.9, -6.9, 1.5]; cut(f, "limewash", [[a, y0 + 0.03], [b, y0], [b + 0.05, y0 + 1.02], [a - 0.04, y0 + 0.98]], 0.012, 0xe8e0d0); put((a + b) / 2, y0 + 0.72, s < 0 ? "NO WHISTLING" : "MIND THE MOON", 0.34, 0xa83a34); put((a + b) / 2, y0 + 0.26, s < 0 ? "(THE GULLS COME)" : "SHE SWINGS", 0.2, 0x3a4a5a);
    for (let i = 0; i < 3; i++) { const z = -4.9 + i * 0.42, x = s * (X - 0.17); lathe(g, "enamel", [x, 1.35, z], [[0.09, 0], [0.13, 0.22], [0.115, 0.215], [0, 0.17]], { seg: 9, tint: (_, j) => rgb(j === 3 ? 0xd8b880 : 0xc03a30) }); cord(g, "enamel", [[x, 1.56, z - 0.125], [x, 1.72, z], [x, 1.56, z + 0.125]], 0.007, 0x3a3a3e, 3); on(f, "enamel", z, 1.71, 0.09, 0.02, 0.02, 0.18, { tint: 0x3a3a3e }); }
    for (let i = 0; i < 4; i++) { const z = -12 - i * 0.62 + l(-0.05, 0.05), y = 1.55 + l(-0.1, 0.1); on(f, "enamel", z, y + 0.2, 0.06, 0.03, 0.03, 0.12, { tint: 0x3a3a3e }); for (const [q, o] of [[0.21, 0.07]] as const) hoop(g, "enamel", [s * (X - o), y - q * 0.2, z], [0, 0, 1], [0, 1.25, 0], q, 0.075, 0.07, near(l, 0xc8a878, 0.1), 10); }
  }
}
/** The sea a long way off, painted on the back wall: three rows of waves, an island and a lighthouse. */
function horizon(g: Kit) {
  const f: Face = { k: g, side: "z+", at: REARWALL }; for (const [a, b] of [[-14.9, -12.8], [-10, -1.8], [1.8, 10], [12.8, 14.9]] as const) { const n = Math.max(2, Math.round((b - a) / 0.7)), w = (b - a) / n; for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) { const u = a + w * i, y = 1.02 - r * 0.38, m = r % 2 ? 0.32 : 0.68; cut(f, "paint", [[u, y], [u + w * m, y - 0.12], [u + w, y], [u + w * m, y - 0.06]], 0.024, [0x7ab0c0, 0x5a98ac, 0x4a8498][r]!); } }
  for (const [u, w, h, t] of [[-6.8, 1.9, 0.5, 0x4a6888], [-5.4, 1.4, 0.8, 0x3f5c7c], [6.4, 2.2, 0.62, 0x4a6888], [8, 1.3, 0.4, 0x3f5c7c]] as const) cut(f, "paint", [[u - w, 1.42], [u + w, 1.42], [u + w * 0.55, 1.42 + h * 0.6], [u + w * 0.1, 1.42 + h], [u - w * 0.5, 1.42 + h * 0.55]], 0.014 + h * 0.004, t);
  const u = -5.2; for (let i = 0; i < 4; i++) { const w = 0.17 - i * 0.018, y = 2.14 + i * 0.22; cut(f, "paint", [[u - w, y], [u + w, y], [u + w - 0.018, y + 0.22], [u - w + 0.018, y + 0.22]], 0.02, i % 2 ? 0xc04a40 : 0xf4ecdc); } cut(f, "lampAmber", [[u - 0.08, 3.02], [u + 0.08, 3.02], [u + 0.08, 3.16], [u - 0.08, 3.16]], 0.02, 0xffffff); cut(f, "paint", [[u - 0.13, 3.16], [u + 0.13, 3.16], [u, 3.3]], 0.02, 0x9a3a34);
}
/** Notes, bills and a love letter, one pin each. */
function board(f: Face, x: number, y: number, notes: readonly { u: number; h: number; tall: number; hue: number }[]) {
  const l = luck([x, y, 0], 17); on(f, "wood", x, y, 0.02, 1.9, 1.15, 0.04, { tint: 0x9a6a4c }); cut(f, "carpet", [[x - 0.9, y + 0.05], [x + 0.9, y + 0.05], [x + 0.9, y + 1.1], [x - 0.9, y + 1.1]], 0.044, 0xb08a5c);
  notes.forEach(({ u, h, tall, hue }, i) => { const e = l(-0.02, 0.02), q = 0.12, o = 0.05 + i * 0.0006; cut(f, "limewash", [[u - q - e, h], [u + q - e, h + e], [u + q + e, h + tall + e], [u - q + e, h + tall]], o, hue); const pin = l.pick([0xc83a34, 0x3a6aa8, 0xe0b040]); cut(f, "paint", oval(u, h + tall - 0.03, 0.014, 0.014, 6), o + 0.008, pin); if (i % 4 === 1) cut(f, "paint", [[u - 0.08, h + 0.12], [u + 0.08, h + 0.12], [u + 0.08, h + tall - 0.07], [u - 0.08, h + tall - 0.07]], o + 0.003, l.pick([0x6a8aa0, 0xa86a58, 0x6a8a6a])); else for (let n = 0; n < 4; n++) { const v = h + tall - 0.09 - n * 0.05; if (v > h + 0.03) cut(f, "paint", [[u - 0.09, v], [u - 0.09 + l(0.1, 0.18), v], [u - 0.09 + 0.1, v + 0.012], [u - 0.09, v + 0.012]], o + 0.003, 0x6a625c); } });
}
/** What makes it a trap room: two lifts with their tackle, paint up the walls to shoulder height, and act three hung from the beams. */
function trapRoom(g: Kit) {
  const walls: [Face, number, number][] = [[{ k: g, side: "x+", at: -BOWL }, REARWALL, 0], [{ k: g, side: "x-", at: BOWL }, REARWALL, 0], [{ k: g, side: "z+", at: REARWALL }, -BOWL, -1.25], [{ k: g, side: "z+", at: REARWALL }, 1.25, BOWL]]; for (const [f, a, b] of walls) for (const [y0, y1, t] of [[0, 1.15, 0x4a5a64], [1.15, 1.2, 0xd8b878], [2.02, 2.6, 0xd8d0bc]] as const) cut(f, "limewash", [[a, UNDER + y0], [b, UNDER + y0], [b, UNDER + y1], [a, UNDER + y1]], 0.012, t);
  traps.forEach(([a, b, c, d], i) => {
    const l = luck([a, UNDER, c], 18), iron = 0x4a5058, front: Face = { k: g, side: "z+", at: d }, mid = (a + b) / 2; write(g, i ? "GHOST" : "DEVIL", [mid, -1.82, d - 0.035], [1, 0, 0], [0, 1, 0], 0.26, 0xf0d890, { l, middle: true }); cut(front, "enamel", [[a + 0.06, UNDER + 0.03], [b - 0.06, UNDER + 0.03], [b - 0.06, UNDER + 0.14], [a + 0.06, UNDER + 0.14]], -0.04, 0xe0b040); for (let n = 0; n < 6; n++) { const u = a + 0.12 + n * 0.28; cut(front, "enamel", [[u, UNDER + 0.03], [u + 0.12, UNDER + 0.03], [u + 0.2, UNDER + 0.14], [u + 0.08, UNDER + 0.14]], -0.036, 0x2a2a2e); }
    // a winch on the side, the rope up over a wheel, and the iron that balances it
    const s = i ? 1 : -1, x = i ? b : a, z = (c + d) / 2; g.box("enamel", x + s * 0.05, UNDER + 0.55, z, 0.1, 0.34, 0.5, { bevel: 0, tint: 0x7a3a34 }); lathe(g, "enamel", [x + s * 0.1, UNDER + 0.72, z], [[0.11, 0], [0.11, 0.05], [0.07, 0.06], [0.07, 0.12], [0.11, 0.13], [0, 0.14]], { seg: 10, roll: -s * Math.PI / 2, tint: (_, j) => rgb(j === 2 || j === 3 ? 0xc8a878 : iron) }); rod(g, "enamel", [x + s * 0.24, UNDER + 0.72, z], [x + s * 0.24, UNDER + 0.95, z + 0.1], 0.014, iron, 4); rod(g, "wood", [x + s * 0.24, UNDER + 0.95, z + 0.1], [x + s * 0.34, UNDER + 0.95, z + 0.1], 0.02, 0xc09068, 5); rod(g, "enamel", [x + s * 0.17, UNDER + 0.72, z], [x + s * 0.12, -0.5, z], 0.012, 0xc8a878, 3); hoop(g, "enamel", [x + s * 0.12, -0.46, z], [0, 0, 1], [0, 1, 0], 0.1, 0.05, 0.05, iron, 10);
  });
  // hung out of the way, over everybody's heads
  const at = (x: number, y: number, z: number): V3 => [x, y, z], line = (x: number, z: number, y: number) => rod(g, "enamel", [x, y, z], [x, -0.5, z], 0.006, 0xc8a878, 3); for (const [x, z, r, t] of [[-3.6, -7, 0.17, 0xf0d070], [-1.1, -7, 0.13, 0xe8e0c8], [1.2, -7, 0.19, 0xf0d070], [5.4, -7, 0.14, 0xe8e0c8], [-4.4, -12.4, 0.16, 0xf0d070], [3.6, -1.6, 0.15, 0xf0d070]] as const) { const y = -0.86; line(x, z + 0.14, y + r); for (const s of [1, -1]) { const f: Face = { k: g, side: s > 0 ? "z+" : "z-", at: z + 0.14 }; for (let n = 0; n < 5; n++) { const a = (n / 5) * Math.PI * 2 + Math.PI / 2, p = (b: number, q: number): [number, number] => [x + Math.cos(b) * q, y + Math.sin(b) * q]; cut(f, "enamel", [[x, y], p(a - 0.63, r * 0.42), p(a, r)], 0.004, t); cut(f, "enamel", [[x, y], p(a, r), p(a + 0.63, r * 0.42)], 0.004, shade(t, 0.78)); } } }
  for (const [x, z, t] of [[-5.6, -12.4, 0xc87a5a], [5.4, -1.6, 0x6a98a0], [0.2, -12.4, 0xd8a848]] as const) { line(x - 0.2, z + 0.15, -0.8); line(x + 0.22, z + 0.15, -0.8); lathe(g, "paint", at(x - 0.32, -0.86, z + 0.15), [[0.02, 0], [0.09, 0.14], [0.1, 0.3], [0.03, 0.52]], { seg: 7, roll: -Math.PI / 2, tint: (_, j) => rgb(shade(t, 1 - j * 0.1)) }); for (const s of [1, -1]) { const f: Face = { k: g, side: s > 0 ? "z+" : "z-", at: z + 0.15 }; cut(f, "paint", [[x + 0.18, -0.86], [x + 0.4, -0.99], [x + 0.35, -0.86], [x + 0.4, -0.73]], 0.002, shade(t, 0.7)); cut(f, "paint", oval(x - 0.22, -0.835, 0.024, 0.024, 6), 0.076, 0xf4ecd8); cut(f, "paint", oval(x - 0.225, -0.835, 0.011, 0.011, 5), 0.08, 0x201c1c); } }
}
/** Under the stage: posts, the trap lifts, the wave machine, and dead scenery. */
function under(k: Kit) {
  seen(k, (g) => { serpent({ k: g, side: "x-", at: BOWL - 0.02 }, -9.6 + 1.2, UNDER, 1.1); write(g, "WET PAINT", [BOWL - 0.05, UNDER + 0.55, -10.9], [0, 0, 1], [0, 1, 0], 0.16, 0xf4ead4, { l: luck([9, 0, -11], 3) }); });
  for (const s of [-1, 1]) { k.slab(brick.surf, s * BOWL, s * (BOWL + 0.3), UNDER - 0.3, -0.3, REARWALL - 0.3, 0, { bevel: 0, tint: brick.tint }); k.slab(brick.surf, Math.min(s * 0.95, s * BOWL), Math.max(s * 0.95, s * BOWL), UNDER - 0.3, -0.3, REARWALL - 0.3, REARWALL, { bevel: 0, tint: brick.tint }); k.slab(brick.surf, s * 0.95, s * 1.25, UNDER - 0.3, -0.02, -21.6, REARWALL, { bevel: 0, tint: brick.tint }); }
  k.slab("concrete", -1, 1, UNDER - 0.3, UNDER, -21.6, REARWALL, { bevel: 0, tint: 0xc8c0b4 }); flight(k, 0, UNDER, -17.2, "z-", 1.9, -UNDER, { m: paint("concrete", 0xd8d0c4) }); for (const s of [-1, 1]) rail(k, [s * 1.1, 0, -21.3], [s * 1.1, 0, -17.8], "iron"); rail(k, [-1.1, 0, -17.75], [1.1, 0, -17.75], "iron");
  for (const x of [-7, -2.3, 2.3, 7]) for (const z of [-1.6, -7, -12.4]) { k.box("wood", x, UNDER, z, 0.22, 2.6, 0.22, { tint: 0xd8ac80, bevel: 0.01 }); for (const e of [-1, 1]) beam(k, black, [x, -1, z], [x + e * 0.8, -0.35, z], 0.1); } lying(k, () => { for (const z of [-1.6, -7, -12.4]) k.slab("wood", -BOWL, BOWL, -0.56, -0.3, z - 0.12, z + 0.12, { solid: false, bevel: 0, tint: 0xd8ac80 }); });
  // whitewashed overhead, the only thing that makes it bright enough to work in
  for (const q of around([-BOWL, BOWL, REARWALL, 0], traps)) k.slab("paint", q[0], q[1], -0.32, -0.3, q[2], q[3], { solid: false, bevel: 0, tint: 0xf0e8d8 });
  seen(k, trapRoom); pegs(k, { k, side: "x+", at: -BOWL }, -10.6, -6.2, UNDER); tailor(k, -8.2, UNDER, -5.6, Math.PI / 2); pegs(k, { k, side: "z+", at: REARWALL }, 2, 4.9, UNDER);
  // the drum that makes the waves go, belts and all
  k.cyl("wood", -1.6, UNDER + 1.0, -9.6, 0.75, 0.75, 3.2, 16, { roll: -Math.PI / 2, tint: 0xe4b488 }); for (const x of [-1.7, 1.7]) { k.box("wood", x, UNDER, -9.6, 0.16, 1.5, 0.9, { tint: 0xb89070 }); k.cyl("enamel", x + 0.1 * Math.sign(x), UNDER + 1, -9.6, 0.9, 0.9, 0.06, 20, { roll: -Math.PI / 2, solid: false, tint: 0x8a4a40 }); }
  // its end plates are cast wheels: rim, six spokes, an axle, and a crank for whoever is on waves tonight
  seen(k, (g) => { for (const s of [-1, 1]) { const f: Face = { k: g, side: s > 0 ? "x+" : "x-", at: s > 0 ? 1.86 : -1.8 }, cy = UNDER + 1, cz = -9.6, P = (a: number, r: number): [number, number] => [cz + Math.cos(a) * r, cy + Math.sin(a) * r]; for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, b = a + Math.PI / 3; cut(f, "paint", [P(a + 0.28, 0.24), P(a + 0.1, 0.74), P((a + b) / 2, 0.77), P(b - 0.1, 0.74), P(b - 0.28, 0.24)], 0.004, 0x3a241e); } lathe(g, "enamel", [f.at, cy, cz], [[0.17, 0], [0.13, 0.05], [0.06, 0.06], [0.06, 0.14], [0, 0.145]], { seg: 10, roll: -s * Math.PI / 2, tint: (_, j) => rgb(j < 2 ? GILT : 0x5a6068) }); } const x = 1.98; rod(g, "enamel", [x, UNDER + 1, -9.6], [x, UNDER + 1.42, -9.42], 0.028, 0x5a6068, 5); rod(g, "wood", [x, UNDER + 1.42, -9.42], [x + 0.22, UNDER + 1.42, -9.42], 0.03, 0xd8a878, 6); write(g, "WAVES", [-0.0, UNDER + 1.1, -8.835], [1, 0, 0], [0, 1, 0], 0.26, 0xf0d890, { l: luck([0, UNDER, -9], 6), middle: true }); });
  hamper(k, -8.3, UNDER, -4, 1.5); hamper(k, 8.2, UNDER, -9, 1.4); hamper(k, -5.4, UNDER, -14.8, 0.2); hamper(k, -5.4, UNDER + 0.9, -14.9, 0.5); rolls(k, 5.6, UNDER, -15.4, 3.6); costumes(k, -6.4, UNDER, -9.6, Math.PI / 2); item(k, "crates", 8.9, UNDER, -13.4, -Math.PI / 2); props(k, -BOWL, UNDER, -12, Math.PI / 2); props(k, BOWL, UNDER, -5, -Math.PI / 2); k.prop("horse_statue_01", 0.6, UNDER + 1.8, -9.5, 0.4);
  for (const [x, z] of [[-4.6, -1], [4.6, -7], [-4.6, -8.6], [4.6, -12.6], [0, -5], [0, -14.4], [-7.6, -14], [7.6, -1.6]] as const) { k.cyl("enamel", x, -0.62, z, 0.13, 0.05, 0.16, 10, { solid: false, tint: 0x2b3036 }); k.cyl("lampAmber", x, -0.68, z, 0.05, 0.07, 0.08, 8, { solid: false }); k.lamp([x, UNDER + 1.25, z], 0xffd4a0, 18, 8); } k.lamp([0, UNDER + 1.7, -17], 0xffc080, 9, 6);
}
/** A rug that has seen better dressing rooms. */
function rug(g: Kit, x: number, y: number, z: number, yaw: number, w: number, d: number, tint: number) { for (const [i, q, t] of [[0, 0, tint], [1, 0.14, 0xd8b070], [2, 0.18, shade(tint, 0.6)], [3, 0.5, tint]] as const) sheet(g, x, y + i * 0.002, z, yaw, w - q * 2, d - q * 2, t, "carpet"); sheet(g, x, y + 0.008, z, yaw + Math.PI / 4, d * 0.36, d * 0.36, 0xd8b070, "carpet"); const c = Math.cos(yaw), s = Math.sin(yaw); for (const e of [-1, 1]) for (let i = 0; i < 9; i++) { const v = mix(-d / 2, d / 2, (i + 0.5) / 9), u = e * (w / 2 + 0.05); sheet(g, x + c * u + s * v, y, z - s * u + c * v, yaw, 0.1, 0.05, 0xe8dcc0, "carpet"); } }
/** Behind the back wall: dressing rooms, wardrobe over them, and the loft over that. */
function behind(k: Kit) {
  const doors = [[0, 0, 3.2, 2.7], [-11.4, 0, 2.4, 2.7], [11.4, 0, 2.4, 2.7], [-5.5, T1, 2, 2.4], [5.5, T1, 2, 2.4]] as const, room = paint("limewash", 0xc8dcd0), lid = paint("paint", 0xdcd8c8), well: Rect = [-0.95, 0.95, -21.3, -17.8];
  skin(k, paint("limewash", 0x5a7a98), "x", REARWALL - 0.15, -X, X, 0, T2 - 0.02, 0.3, doors.map(([at, lo, w, h]) => ({ at, w, lo, hi: lo + h }))); for (const [u, y, w, h] of doors) doorway(k, "x", REARWALL - 0.3, REARWALL, u, y, w, h, paint("wood", 0x4a5a70));
  // night sky painted on it, lighter toward the sea
  const f: Face = { k, side: "z+", at: REARWALL }; for (let i = 0; i < 44; i++) { const u = k.rand(-14, 14), y = k.rand(2.9, 5.8); if (doors.some(([a, lo, w, h]) => Math.abs(u - a) < w / 2 + 0.4 && y > lo - 0.3 && y < lo + h + 0.4)) continue; seen(k, (g) => { const h: Face = { ...f, k: g }, r = 0.06 + ((i * 7) % 5) * 0.022, t = i % 4 ? 0xf8f0d0 : 0xf0c870; cut(h, "paint", [[u, y - r], [u + r * 0.24, y], [u, y + r], [u - r * 0.24, y]], 0.006, t); cut(h, "paint", [[u - r, y], [u, y - r * 0.24], [u + r, y], [u, y + r * 0.24]], 0.007, t); }); } for (const [a, b] of [[-14.9, -12.8], [-10, -1.8], [1.8, 10], [12.8, 14.9]] as const) { on(f, "paint", (a + b) / 2, 0, 0.01, b - a, 1.3, 0.02, { tint: 0x2f6080 }); on(f, "paint", (a + b) / 2, 1.3, 0.01, b - a, 0.12, 0.024, { tint: 0xb8d8e0 }); }
  // the loft floor ends in the plane of this wall: a beam over the seam
  seen(k, (g) => { const h: Face = { k: g, side: "z+", at: REARWALL }; slim(h, () => lying(g, () => on(h, "wood", 0, T2 - 0.34, 0.03, X * 2, 0.35, 0.08, { tint: 0xa87850 }))); });
  seen(k, horizon);
  // the painters' balcony, and a gangplank from it down to the ship
  landing(k, -7.4, 7.4, T1, REARWALL + 0.02, -14.7, { kind: "wood", legs: 0 }); rail(k, [-7.36, T1, -14.74], [1.3, T1, -14.74], "wood"); rail(k, [2.7, T1, -14.74], [7.36, T1, -14.74], "wood"); for (const s of [-1, 1]) rail(k, [s * 7.36, T1, -14.74], [s * 7.36, T1, REARWALL], "wood");
  { const a: V3 = [2, T1, -14.72], b: V3 = [2, DECK, -10.15]; stairsless(k, a, b); }
  for (const r of around([-X, X, BACK, REARWALL], [well])) k.slab("concrete", r[0], r[1], -0.3, 0, r[2], r[3], { bevel: 0, tint: 0xd0c4b4 });
  const h1 = (s: number): Rect => [Math.min(s * 13.2, s * X), Math.max(s * 13.2, s * X), -21.6, -18.2], h2 = (s: number): Rect => [Math.min(s * 11.1, s * 12.75), Math.max(s * 11.1, s * 12.75), -25, -21.4];
  deck(k, [-X, X, BACK, REARWALL - 0.3], T1, [h1(-1), h1(1)], paint("woodLight", 0xd8b898), lid); deck(k, [-X, X, BACK, REARWALL], T2, [h2(-1), h2(1)], paint("woodLight", 0xc8a888), lid); rail(k, [-W2, T2, REARWALL + 0.05], [-3.6, T2, REARWALL + 0.05], "iron", 0x8a4a40); k.slab("wood", -3.6, 3.6, T2, T2 + 0.95, REARWALL - 0.02, REARWALL + 0.08, { tint: 0xc49078, bevel: 0.01 }); rail(k, [3.6, T2, REARWALL + 0.05], [W2, T2, REARWALL + 0.05], "iron", 0x8a4a40);
  for (const s of [-1, 1] as const) {
    flight(k, s * 14.05, 0, -17.2, "z-", 1.6, T1, { rails: [-s as 1 | -1] }); flight(k, s * 11.9, T1, -25.8, "z+", 1.5, T1, { kind: "open", rails: [1, -1] });
    rail(k, [s * 13.25, T1, -21.6], [s * 13.25, T1, -18.2], "iron"); rail(k, [s * 13.25, T1, -18.2], [s * X, T1, -18.2], "iron"); for (const x of [11.05, 12.8]) rail(k, [s * x, T2, -25], [s * x, T2, -21.4], "iron"); rail(k, [s * 11.05, T2, -25.05], [s * 12.8, T2, -25.05], "iron");
    k.wall(room.surf, "z", s * 6.4, BACK, -18.6, 0, T1 - 0.3, 0.2, [{ at: -23.6, w: 2, h: 2.4 }], { tint: room.tint }); doorway(k, "z", s * 6.4 - 0.1, s * 6.4 + 0.1, -23.6, 0, 2, 2.4, paint("wood", 0xb89070));
    for (const x of [8.2, 9.8]) vanity(k, s * x, 0, BACK, 0); seat(k, s * 8.2, 0, BACK + 1.1, Math.PI); costumes(k, s * 7.1, 0, -20.2, Math.PI / 2); hamper(k, s * 10.6, 0, -18.4, 0.3);
    for (const x of [2, 4.4]) costumes(k, s * x, T1, -24.6, 0.1); vanity(k, s * 7, T1, BACK, 0); vanity(k, s * 8.6, T1, BACK, 0); props(k, s * 4.6, T1, BACK, 0); costumes(k, s * 8.4, T1, -20.4, 1.4); hamper(k, s * 2.4, T1, -18.4, 0.2); item(k, "bench", s * 1.4, T1, BACK, 0);
    rolls(k, s * 7.4 - 0.4, T2, -25.6, 4); hamper(k, s * 9.2, T2, -18, 0.4); hamper(k, s * 4.4, T2, -20.6, 1.1); k.prop("wooden_crate_02", s * 2.2, T2, -23, 0.4); k.prop("wooden_crate_01", s * 2.3, T2 + 0.45, -23, 0.9); costumes(k, s * 13.8, T2, -23.6, 1.6); props(k, s * 3.4, T2, BACK, 0); flat2(k, s * 9.6, T2, BACK + 0.3);
    for (const [x, y, z] of [[3.4, T1 - 0.3, -24.4], [9.4, T1 - 0.3, -22.4], [4, T2 - 0.3, -21], [10, T2 - 0.3, -19]] as const) pendant(k, s * x, y, z, 0.3, 26, 0x4a7a70); k.lamp([s * 6, T2 + 2.6, -21.4], 0xffd0a0, 34, 13); k.lamp([s * 3.4, 1.7, -20], 0xffe4c0, 22, 9); k.lamp([s * 3, T1 + 1.6, -19], 0xffe4c0, 16, 9); k.lamp([s * 13, 2, -24.6], 0xffd8a8, 14, 7);
  }
  seen(k, (g) => {
    for (const s of [-1, 1]) for (const [x, y, z, w, d, a, c] of [[10.4, 0, -22.4, 2.6, 1.8, 0.12, 0x9a3a40], [3.4, 0, -22.6, 2.9, 2, -0.2, 0x3f5a80], [8, T1, -22.6, 3, 2, 0.1, 0x4a6a58], [3.6, T1, -21.2, 2.6, 1.7, -0.14, 0x9a5a3a]] as const) rug(g, s * x, y + 0.004, z, s * a, w, d, c); const f: Face = { k: g, side: "z+", at: BACK }; on(f, "wood", 0, T2 + 2.75, 0.05, 5, 0.07, 0.07, { tint: 0xd8b088 }); cut(f, "limewash", [[-2.4, T2 + 0.35], [2.4, T2 + 0.35], [2.4, T2 + 2.76], [-2.4, T2 + 2.76]], 0.03, 0xb8d0d0); cut(f, "paint", [[-2.4, T2 + 0.35], [2.4, T2 + 0.35], [2.4, T2 + 0.9], [-2.4, T2 + 0.9]], 0.034, 0x3f7a90); serpent({ ...f, at: BACK + 0.03 }, 0.1, T2 + 0.8, 1.02); write(g, "SCENE DOCK", [0, T2 + 4.6, BACK + 0.02], [1, 0, 0], [0, 1, 0], 1.25, 0xc8a890, { l: luck([1, T2, BACK], 4), middle: true, thick: 0.2, s: "limewash" }); write(g, "ALL TREES MUST BE PUT BACK", [0, T2 + 3.42, BACK + 0.02], [1, 0, 0], [0, 1, 0], 0.4, 0xc8a890, { l: luck([2, T2, BACK], 4), middle: true, thick: 0.06, s: "limewash" }); write(g, "BOO", [1.25, T2 + 1.95, BACK + 0.045], [1, 0, 0], [0, 1, 0], 0.3, 0xa83a34, { l: luck([0, T2, BACK], 4) });
  });
  const inner: Face = { k, side: "z-", at: REARWALL - 0.3 }; for (const y of [0, T1]) { on(inner, "paint", 0, y + 2.62, 0.02, X * 2, 0.08, 0.04, { tint: 0xe0b458 }); for (const [h, r, t] of [[2.5, 0.07, 0x9a5a48], [2.36, 0.045, 0x8a9aa0]] as const) for (const [a, b] of y ? [[-15, -6.7], [-4.3, 4.3], [6.7, 15]] : [[-15, -12.8], [-10, -1.8], [1.8, 10], [12.8, 15]]) on(inner, "enamel", (a! + b!) / 2, y + h, r + 0.04, b! - a!, r * 2, r * 2, { tint: t }); }
  for (const [x0, y] of [[-8.4, 0], [8.4, 0], [-3.6, 0], [3.6, 0], [0, T1], [-9.4, T1], [9.4, T1]] as const) { const x = Math.abs(x0) === 3.6 ? Math.sign(x0) * 2.95 : x0, notes = Array.from({ length: 9 }, (_, i) => ({ u: x - 0.7 + (i % 5) * 0.35, h: y + 1.02 + Math.floor(i / 5) * 0.54, tall: k.rand(0.3, 0.42), hue: k.pick([0xf4ead4, 0xf0d890, 0xd8e4e8, 0xe8b0a0]) })); seen(k, (g) => board({ ...inner, k: g }, x, y + 0.95, notes)); } for (const x of [-5, 5]) item(k, "bench", x, 0, REARWALL - 0.33, Math.PI);
  item(k, "lockers", -2.6, 0, BACK, 0); item(k, "sofa", 0, 0, BACK, 0); item(k, "lockers", 2.6, 0, BACK, 0); signboard({ k, side: "z-", at: REARWALL - 0.3 }, "SILENCE", 0, 2.78, 0.22, { board: paint("wood", 0xa83238) }); signboard({ k, side: "z+", at: BACK }, "MIND THE SEA", 0, 2.1, 0.28, { board: paint("wood", 0x2f5a70) }); poster({ k, side: "z+", at: BACK }, "nobody", 5.4, 1.5, 1.4);
}
const W2 = 11;
function stairsless(k: Kit, a: V3, b: V3) { plank(k, a, b); for (const e of [-0.56, 0.56]) instead(k, () => rail(k, [a[0] + e, a[1], a[2]], [b[0] + e, b[1], b[2]], "rope"), (g) => { const n = 4, P = (i: number, h: number): V3 => [a[0] + e, mix(a[1], b[1], i / n) + h, mix(a[2], b[2], i / n)]; for (let i = 0; i <= n; i++) { beam(g, paint("wood", 0xc09068), P(i, -0.05), P(i, 1), 0.07); if (i < n) for (const h of [0.55, 0.94]) cord(g, "enamel", slack(P(i, h), P(i + 1, h), 0.07, 3), 0.017, 0xc8a878, 4); } }); }
function plank(k: Kit, a: V3, b: V3) { const n = 12; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; k.box("wood", a[0], a[1] + (b[1] - a[1]) * t + 0.0, a[2] + (b[2] - a[2]) * t, 1.0, 0.03, 0.05, { solid: false, bevel: 0, tint: 0x8a6448 }); } beam(k, pine, a, b, 1.2, 0.1, true); }
/** Old flats leaning on the wall of the loft. */
function flat2(k: Kit, x: number, y: number, z: number) {
  const all = [[0, 0x7a9a78, 2.2], [0.14, 0xc08a68, 1.8], [0.28, 0x5a7a98, 2]] as const;
  instead(k, () => { for (const [e, t, w] of all) k.box("cloth", x + e, y, z + e + 0.1, w, 2.9, 0.05, { pitch: -0.08, solid: false, bevel: 0, tint: t }); }, (g) => all.forEach(([e, t, w], i) => place(g, { x: x + e, y, z: z + e + 0.1, yaw: 0 }, () => {
    // each leans on the one behind, so they're drawn sheared: every point goes back as it goes up
    const back = (h: number) => -0.08 * h, poly = (P: [number, number][], o: number, c: number, s: "paint" | "woodLight" | "limewash" = "paint") => g.poly(s, P.map(([u, h]): V3 => [u, h, back(h) + o]), [0, 0.08, 1], P, c, false), a = w / 2, l = luck([x, y, i], 19); g.box("woodLight", -a, 0, back(1.4), 0.05, 2.8, 0.05, { pitch: -0.08, solid: false, bevel: 0, tint: 0xe0b888 }); g.box("woodLight", a, 0, back(1.4) + 0.0, 0.05, 2.8, 0.05, { pitch: -0.08, solid: false, bevel: 0, tint: 0xe0b888 });
    poly([[-a, 0], [a, 0], [a, 2.9], [-a, 2.9]], 0.026, blend(t, 0xffffff, 0.45)); if (i === 2) { poly([[-a, 0], [a, 0], [a, 0.7], [-a, 0.9]], 0.03, shade(t, 0.8)); poly([[-0.6, 0.7], [0.5, 0.7], [0.5, 2.1], [-0.6, 2.1]], 0.034, 0xe8c890); poly([[-0.75, 2.05], [0.65, 2.05], [-0.05, 2.7]], 0.038, 0xb05a48); poly([[-0.2, 0.7], [0.2, 0.7], [0.2, 1.35], [-0.2, 1.35]], 0.038, 0x5a4a58); for (const u of [-0.38, 0.32]) poly([[u - 0.1, 1.5], [u + 0.1, 1.5], [u + 0.1, 1.8], [u - 0.1, 1.8]], 0.038, 0x4a6a88); write(g, "INN", [-0.05, 1.93, back(1.93) + 0.042], [1, 0, 0], [0, 1, -0.08], 0.15, 0x8a3a30, { l, middle: true }); }
    else for (let n = 0; n < 4; n++) { const u = -a + 0.25 + n * 0.45, h = 1.6 + l(0, 0.9); poly([[u - 0.05, 0], [u + 0.05, 0], [u + 0.04, h - 0.6], [u - 0.04, h - 0.6]], 0.03, 0x7a5a48); poly([[u - 0.24, h - 0.9], [u + 0.24, h - 0.9], [u, h]], 0.034, shade(t, 0.75)); }
  })));
}

function build(k: Kit) {
  house(k); stageSide(k);
  // out of bounds: only solid walls ever stop anybody, so this just catches bugs
  for (const s of [-1, 1]) { k.clip(Math.min(s * (X + 0.4), s * (X + 3)), Math.max(s * (X + 0.4), s * (X + 3)), -5, 22, BACK - 3, END + 3); } k.clip(-X - 3, X + 3, -5, 22, BACK - 3, BACK - 0.4); k.clip(-X - 3, X + 3, -5, 22, END + 0.4, END + 3); k.clip(-X - 1, X + 1, FLY + 0.2, 22, BACK - 1, 0); k.clip(-X - 1, X + 1, LID + 0.2, 22, 0, FOYER); k.clip(-X - 1, X + 1, ROOF + 0.2, 22, FOYER, END + 1);
  fights();
}

// ---------------------------------------------------------------- bots
function fights() {
  const far = { marksman: true }, box = curve(0.75);
  // the house: boxes, gallery, bridge, stalls, the walk
  for (const [i, y] of [[1, T1], [6, T1], [10, T1], [14, T1], [17, T1], [4, T2], [9, T2], [12, T2], [19, T2]] as const) { const [x, z] = box[i]!, c = curve(2.6)[i]!; plan.post([c[0], y, c[1]], [x, y, z], y === T2 ? far : {}); }
  plan.post([-6.4, BRIDGE, 5.8], [-4.4, BRIDGE, 5.3], far); plan.post([6.4, BRIDGE, 5.8], [4.6, BRIDGE, 5.3], far);
  plan.row(0, {}, [-12, 15.2, -11.4, 13.6], [12, 15.2, 11.4, 13.6], [-12.6, 6, -11.4, 4.4], [12.6, 6, 11.4, 4.4], [-1.6, 28, -0.6, 26.6], [6.8, 22.6, 7.6, 21]);
  plan.post([0, rake(13.3), 13.3], [0, rake(11.6), 11.6]); plan.post([7.8, rake(15), 15], [7.8, rake(13), 13]); plan.post([-7.8, rake(17), 17], [-7.8, rake(15), 15]); plan.post([3, UNDER, 3.6], [1, UNDER, 4.0 - 0.9], {});
  // the stage: waves, ship, wings, bridges, traps
  plan.row(0, {}, [-3.4, -3.1, -0.7, -2.6], [4, -2.9 + 0.0, 1.2, -2.6], [0, -6.8, 3.4, -6.4], [-9.4, -4, -7.4, -3.6], [9.4, -4, 7.4, -3.6], [-9.4, -12.2, -7.4, -12], [9.4, -12.2, 7.4, -12], [-12.6, -17.4, -11.6, -15.6], [12.6, -17.4, 11.6, -15.6]);
  plan.row(DECK, far, [-2.6, -9.4, -2.4, -8], [2.6, -9.4, 2.4, -8]); plan.row(T2, far, [-7, -4.9, -7, -4.3], [7, -4.9, 7, -4.3], [0, -13.2, 0, -12.4], [-12.6, -8.6, -11.7, -8.6], [12.6, -8.6, 11.7, -8.6]); plan.row(T2, {}, [-2, -17.4, -2, -16.5], [2, -17.4, 2, -16.5]); plan.row(T1, {}, [-5.8, -17.4, -5.4, -15.4], [5.8, -17.4, 5.4, -15.4]); plan.row(UNDER, {}, [-3.4, -8, -2.8, -5.4]);
}
const lanes: V3[][] = [
  [[-5, 0, 33.6], [-3.4, 0, 29.6], [0, 0, 28.4], [0, 0, 24], [0, rake(18), 18], [0, rake(13.3), 13.3], [7.8, rake(13.3), 13.3], [8.4, LOW, 5], [8.58, 0, 0.8], [5.6, 0, -0.4], [6.8, 0, -5], [7.2, 0, -11.6], [0, 0, -15], [0, 0, -17], [3.6, 0, -19], [3.4, 0, -24]],
  [[-8, 0, 33], [-12.1, 0, 28.4], [-12.1, 0, 25], [-12, 0, 14], [-12.4, 0, 3], [-13, 0, 1], [-13, 0, -1.8], [-11.8, 0, -6], [-11.6, 0, -11.6], [-11.4, 0, -17], [-10, 0, -22], [-8.6, 0, -24.4]],
  [[8, 0, 33], [12.1, 0, 28.4], [12.1, 0, 25], [12, 0, 14], [12.4, 0, 3], [13, 0, 1], [13, 0, -1.8], [11.8, 0, -6], [11.6, 0, -11.6], [11.4, 0, -17], [10, 0, -22], [8.6, 0, -24.4]],
  [[4, 0, 29.6], [0, 0, 28.4], [0, 0, 24], [-7.8, 0, 20.6], [-7.8, rake(13.3), 13.3], [-8.4, LOW, 5], [-5.2, UNDER, 4.9], [0, UNDER, 2.4], [0, UNDER, -1], [0, UNDER, -7.4], [3.4, UNDER, -11], [0, UNDER, -14], [0, UNDER, -17], [0, 0, -22], [-3.4, 0, -24]],
  [[11, 0, 29.4], [14, 0, 28.4], [14, T1, 33.6], [12, T1, 35], [12, T2, 29.4], [6.5, T2, 28.6], [6.5, T2, 25.4], [12.8, T2, 18], [12, T2, 8], [13, T2, 1], [13, T2, -1.8], [12.4, T2, -9], [12.4, T2, -17.6], [9.8, T2, -20.4], [11.9, T2, -20.8], [11.9, T1, -26.2], [14, T1, -22.4], [14, 0, -16.8], [11, 0, -19], [9, 0, -23]],
  [[-11, 0, 29.4], [-14, 0, 28.4], [-14, T1, 33.6], [-8, T1, 32], [-6.5, T1, 28.4], [-6.5, T1, 25.4], [-12.8, T1, 18], [-12.8, T1, 22], [-6.5, T1, 25.4], [-6.5, T1, 28.4], [-9, T1, 33.8], [-12, T1, 35], [-12, T2, 29.4], [-6.5, T2, 28.6], [-6.5, T2, 25.4], [-12.8, T2, 18], [-12, T2, 8], [-13, T2, -1.8], [-12.4, T2, -4.5], [0, T2, -4.5], [12.4, T2, -4.5], [12.4, T2, -12.7], [0, T2, -12.7], [-12.4, T2, -12.7], [-12.4, T2, -17.6], [-11.9, T2, -20.8], [-11.9, T1, -26.2], [-5.5, T1, -19], [-5.5, T1, -15.4], [2, T1, -15.3], [2, DECK, -9.4], [5, DECK, -9.6], [9, 0, -9.6], [11.4, 0, -14], [11.4, 0, -17], [9, 0, -23]],
];
const opera: MapPlan = {
  id: "curtaincall", sound: { music: "souk", bed: "annex", space: { open: { ir: "ir_hall", wet: 0.3 }, shut: { ir: "ir_hall", wet: 0.38 } } },
  bounds: { min: [-15, -4.3, -27], max: [15, 13.2, 36] },
  sky: { ...MOODS.indoorWarm.sky, sunColor: [0.4, 0.4, 0.5] }, look: { ...MOODS.indoorWarm.look, exposure: 1.12, shafts: 0.3, fogTint: [1.02, 1, 0.98], gain: [0.98, 1, 1.06], saturation: 1 },
  wide: { cell: 0.5, roof: 9.6, reach: 1, snipers: 2 }, uniform: { enemy: 0xd8a030, friend: 0x3f8a9c },
  lanes, spawns: plan.spawns([[-8.6, 0, 33.8], [-5.6, 0, 33.4], [-3.4, 0, 34.6], [0, 0, 34.2], [3.4, 0, 34.6], [5.6, 0, 33.4], [8.6, 0, 33.8], [-10.4, 0, 31.4]], [[-9.4, 0, -24.8], [-8.6, 0, -21.6], [-4.6, 0, -25], [-2.6, 0, -23.4], [2.6, 0, -23.4], [4.6, 0, -25], [8.6, 0, -21.6], [9.4, 0, -24.8]]),
  posts: plan.posts, menu: { pos: [0, 8.6, 24], look: [0, 4, -6] },
  ambience: [{ cue: "creak", at: [0, 8, -8], radius: 18, gain: 0.55 }, { cue: "creak", at: [0, 9, 11], radius: 12, gain: 0.35 }, { cue: "waves", at: [0, -1.6, -9.6], radius: 9, gain: 0.3 }, { cue: "aircon", at: [0, 3, 32], radius: 12, gain: 0.25 }],
  build: (k) => plan.build(k, build),
};
export default opera;
