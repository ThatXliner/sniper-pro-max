import type { Kit } from "../../kit";
import { shade } from "../../steelwork";
import { board, books, panel, post, recess, shelfCard, type Pile, type Volume } from "../../parts/books";
import { seen } from "../../parts/hand";
import { on, paint, step, beam, type Face } from "../../parts/forms";
import { signboard } from "../../parts/inside";
import { rail, spread, stairs, takeoff } from "../../parts/ways";
import { dice, mark, strip, trim } from "../../parts/wear";
import { boardOn, lug } from "./joinery";
import { felt } from "./solids";

export const OAK = 0xf0c494, DARK = 0xc08c62, BACKING = 0xa07858, BRASS = 0xd8a850;
/** Leather and cloth, a set to a row of volumes. */
const HIDES = [0x8c3428, 0x2f5548, 0xb8803c, 0x3c4a78, 0xe0ccA4, 0x6a3a50, 0x9a5a30, 0x4a6a70, 0xc85a3c, 0x7a7a48];

/** Shelves full of books on a flat face, from `u0` to `u1`. `hollow` is how much room there is behind the face for the books to go back into.
 * What's drawn stands apart from what the baked light was made with, which is the plain joinery: change either, or the order the dice are rolled in, and the map needs baking again. */
export function shelved(f: Face, u0: number, u1: number, y: number, high: number, deep = 0.12, hollow = 0) {
  const { k } = f, rows = Math.round((high - 0.3) / 0.37), rise = (high - 0.3) / rows, bays = spread(u0, u1, 1.25), back = 0.006 - hollow, lip = deep * 0.7;
  felt(k, (k) => { const s: Face = { ...f, k };
    on(s, "wood", (u0 + u1) / 2, y, deep / 2 + 0.02, u1 - u0, 0.16, deep + 0.04, { tint: DARK });
    for (let r = 0; r <= rows; r++) on(s, "wood", (u0 + u1) / 2, y + 0.14 + r * rise, deep / 2, u1 - u0, 0.035, deep, { tint: OAK });
    for (const u of bays) on(s, "wood", u, y, deep / 2 + 0.01, 0.07, high, deep + 0.02, { tint: DARK });
  });
  board(f, u0, u1, y + 0.16, 0.16, 0, deep + 0.04, DARK); for (let r = 0; r <= rows; r++) board(f, u0, u1, y + 0.175 + r * rise, 0.035, back, deep, OAK);
  bays.forEach((u, i) => post(f, u, 0.07, y, y + high, back, deep + 0.02, DARK, i ? (i === bays.length - 1 ? 1 : 0) : -1)); recess(f, u0, u1, y + 0.17, y + high - 0.15, back); panel(f, u0, u1, y + high - 0.16, y + high, deep * 0.6, DARK);
  for (let i = 0; i + 1 < bays.length; i++) for (let r = 0; r < rows; r++) {
    const base = y + 0.175 + r * rise, end = bays[i + 1]! - 0.05, volumes: Volume[] = [], piles: Pile[] = []; let u = bays[i]! + 0.05, sets = 0;
    while (u < end - 0.05) {
      // now and then a pile lying down
      if (k.rand() < 0.07) { const long = Math.min(0.3, end - u), hides: number[] = []; for (let n = Math.floor(k.rand(1, 5)); n >= 0; n--) { hides.push(k.pick(HIDES)); k.rand(0, 0.03); k.rand(0, 0.03); } piles.push({ from: u, to: u + long, hides }); u += long + 0.05; continue; }
      const set = Math.floor(k.rand(3, 11)), hide = shade(k.pick(HIDES), k.rand(0.85, 1.15)), h = k.rand(0.48, 0.84) * rise, w = k.rand(0.045, 0.085), gilt = k.rand() < 0.35; sets++;
      for (let n = 0; n < set && u + w < end; n++, u += w) volumes.push({ u: u + 0.001, w: w - 0.002, high: h * (gilt ? 1 : k.rand(0.92, 1.06)), hide, set: sets, gilt });
      if (k.rand() < 0.22) u += k.rand(0.05, 0.2);
    }
    books(f, { y: base, roof: base + rise - 0.035, front: lip, back, volumes, piles, from: bays[i]! + 0.035, to: end + 0.015, close: r < 3 });
    if ((i * 7 + r * 5 + Math.round(u0 * 3)) % 11 === 0) shelfCard(f, bays[i]! + 0.2 + ((i * 5 + r * 3) % 7) * 0.12, base - 0.0345, deep + 0.003, i + r);
  }
}
/** Bookcase built into a wall, with a cornice over it and a brass rail for a ladder. */
export function wallCase(f: Face, u0: number, u1: number, y: number, high: number) {
  felt(f.k, (k) => on({ ...f, k }, "wood", (u0 + u1) / 2, y, 0.12, u1 - u0, high, 0.24, { tint: BACKING, solid: true })); shelved({ ...f, at: f.at + step(f.side)[f.side[0] === "x" ? 0 : 1] * 0.24 }, u0, u1, y, high, 0.12, 0.2);
  on(f, "wood", (u0 + u1) / 2, y + high, 0.22, u1 - u0 + 0.1, 0.16, 0.48, { tint: DARK, bevel: 0.03 }); on(f, "enamel", (u0 + u1) / 2, y + high - 0.3, 0.44, u1 - u0, 0.035, 0.035, { tint: BRASS });
}
/** Old painted panelling on a stretch of bare wall, `out` from it: a skirting, a rail at the height of a chair back, a frame above and one below. Drawn only. */
export function wainscot(f: Face, u0: number, u1: number, y: number, high: number, out = 0) {
  const roll = dice(f.side, Math.round(u0 * 100), Math.round(y * 100)), wide = u1 - u0, mid = (u0 + u1) / 2, edge = Math.min(0.12, wide * 0.16), cream = 0xf0e0c4, narrow = wide < 0.6;
  const bar = (u: number, h: number, w: number, t: number, o = 0.018) => on(f, "paint", u, h, out + o / 2, w, t, o, { tint: cream, bevel: 0.005 }), frame = (lo: number, hi: number) => { const a = u0 + edge, b = u1 - edge; for (const h of [lo, hi - 0.028]) on(f, "paint", mid, h, out + 0.008, b - a, 0.028, 0.016, { tint: cream }); for (const u of [a + 0.014, b - 0.014]) on(f, "paint", u, lo, out + 0.008, 0.028, hi - lo, 0.016, { tint: cream }); };
  trim(f.k, () => { bar(mid, y, wide, 0.15, 0.024); if (!narrow) bar(mid, y + 0.94, wide, 0.05, 0.03); if (narrow) frame(y + 0.3, y + high - 0.3); else { frame(y + 0.25, y + 0.84); frame(y + 1.1, y + high - 0.25); } });
  strip(f, "grime", u0, u1, y + 0.15, 0.5, { tint: 0x4a3a2a, strength: 0.8, out: out + 0.004, slide: roll() });
  // where shoulders, hands and the backs of chairs have been
  if (narrow) { mark(f, "blotch", mid, y + roll(1.1, 1.5), { wide: wide * 0.9, tint: 0x6a5640, strength: 0.32, out: out + 0.004 }); return; }
  mark(f, "blotch", mid + roll(-0.2, 0.2), y + roll(1.2, 1.45), { wide: wide * 0.8, tint: 0x6a5640, strength: 0.34, out: out + 0.004 }); mark(f, roll() < 0.5 ? "crackB" : "crackD", mid + roll(-0.1, 0.1), y + high - roll(0.7, 1), { wide: wide * 0.6, tint: 0x4a3a2c, strength: 0.85, out: out + 0.004, flip: roll() < 0.5 }); mark(f, "streakB", mid + roll(-0.25, 0.25), y + high - 0.75, { wide: 0.5, tint: 0x7a5c3a, strength: 0.75, out: out + 0.004 });
}
/** A free-standing bookstack along z, books on both sides, whose top is a street of its own. */
export const HIGH = 2.9, HALF = 0.66;
export function stack(k: Kit, x: number, z0: number, z1: number, label?: string) {
  felt(k, (k) => k.slab("wood", x - HALF, x + HALF, 0, HIGH, z0, z1, { bevel: 0 })); felt(k, (k) => k.slab("rubber", x - HALF + 0.13, x + HALF - 0.13, 0, HIGH - 0.05, z0 + 0.03, z1 - 0.03, { solid: false, bevel: 0, tint: 0x9a7a60 }));
  for (const s of [-1, 1] as const) shelved({ k, side: s > 0 ? "x+" : "x-", at: x + s * (HALF - 0.13) }, z0 + 0.06, z1 - 0.06, 0, HIGH - 0.12, 0.12, 0.24);
  k.slab("wood", x - HALF - 0.06, x + HALF + 0.06, HIGH - 0.13, HIGH - 0.015, z0 - 0.05, z1 + 0.05, { solid: false, tint: DARK, bevel: 0.03 }); k.slab("parquet", x - HALF + 0.03, x + HALF - 0.03, HIGH - 0.03, HIGH, z0 + 0.04, z1 - 0.04, { solid: false, bevel: 0, tint: 0xf0dcc8 });
  for (const [z, side] of [[z0, "z-"], [z1, "z+"]] as const) { const f: Face = { k, side, at: z }; felt(k, (k) => { const s: Face = { ...f, k }; on(s, "wood", x, 0, 0, HALF * 2, HIGH - 0.13, 0.06, { tint: OAK }); for (const e of [-1, 1]) on(s, "wood", x + e * (HALF - 0.09), 0, 0.04, 0.16, HIGH - 0.13, 0.05, { tint: DARK, bevel: 0.01 }); on(s, "wood", x, 0.3, 0.035, 0.8, 1.0, 0.03, { tint: 0xd8a070, bevel: 0.012 }); });
    seen(k, (g) => { const H = HIGH - 0.13, b = boardOn(g, { ...f, k: g }, x, H / 2); lug(b, "wood", 0, 0, HALF * 2, H, -0.03, 0.03, OAK); for (const e of [-1, 1]) lug(b, "wood", e * (HALF - 0.09), 0, 0.16, H, 0.03, 0.065, DARK, 0.008); lug(b, "wood", 0, 0.8 - H / 2, 0.8, 1.0, 0.03, 0.05, 0xd8a070, 0.012); }); if (label) signboard(f, label, x, 1.7, 0.26, { board: paint("paint", 0x2f4a40), ink: 0xf0d890 }); }
  for (const z of [z0, z1]) takeoff(k, [x - HALF + 0.1, z + (z === z0 ? 0.14 : -0.14)], [x + HALF - 0.1, z + (z === z0 ? 0.14 : -0.14)], HIGH + 0.004);
}
/** Library steps on wheels: a stair with a small platform at the head, level with the stacks. Foot at `z`, climbing toward `to`. */
export function steps(k: Kit, x: number, z: number, to: 1 | -1, open: 1 | -1, y = 0, high = HIGH) {
  const run = high * 1.36, head = z + to * run, end = head + to * 1.15, wood = paint("wood", 0xf4cc9c); stairs(k, x, y, z, to > 0 ? "z+" : "z-", 1.1, high, { kind: "open", hideStringerEnd: true, run, m: wood });
  const [a, b] = [Math.min(head, end), Math.max(head, end)]; k.slab("wood", x - 0.55, x + 0.55, y + high - 0.1, y + high, a, b, { tint: 0xf4cc9c, bevel: 0.01 });
  for (const zz of [a + 0.08, b - 0.08]) for (const e of [-1, 1]) { k.box("wood", x + e * 0.48, y + 0.16, zz, 0.08, high - 0.26, 0.08, { tint: OAK, bevel: 0 }); k.cyl("enamel", x + e * 0.48 - 0.03, y + 0.08, zz, 0.08, 0.08, 0.06, 10, { roll: -Math.PI / 2, solid: false, tint: BRASS }); }
  beam(k, paint("wood", OAK), [x - 0.48, y + 0.5, a + 0.08], [x - 0.48, y + high - 0.3, b - 0.08], 0.05, 0.05); beam(k, paint("wood", OAK), [x + 0.48, y + 0.5, b - 0.08], [x + 0.48, y + high - 0.3, a + 0.08], 0.05, 0.05);
  const side = x - open * 0.52; rail(k, [side, y, z], [side, y + high, head], "iron", BRASS); rail(k, [side, y + high, head], [side, y + high, end], "iron", BRASS); rail(k, [x - 0.52, y + high, end], [x + 0.52, y + high, end], "iron", BRASS);
}
