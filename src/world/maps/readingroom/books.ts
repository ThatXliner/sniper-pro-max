import type { Kit } from "../../kit";
import { shade } from "../../steelwork";
import { on, paint, spot, step, unseen, beam, type Face, type Paint, type V2, type V3 } from "../../parts/forms";
import { signboard } from "../../parts/inside";
import { rail, spread, stairs, takeoff } from "../../parts/ways";

export const OAK = 0xf0c494, DARK = 0xc08c62, BACKING = 0xa07858, BRASS = 0xd8a850;
/** Leather and cloth, a set to a row of volumes. */
const HIDES = [0x8c3428, 0x2f5548, 0xb8803c, 0x3c4a78, 0xe0ccA4, 0x6a3a50, 0x9a5a30, 0x4a6a70, 0xc85a3c, 0x7a7a48];

/** One flat face of a wall, facing out, drawn and nothing else. */
function plate(f: Face, m: Paint, u0: number, u1: number, y0: number, y1: number, o: number) {
  const [dx, dz] = step(f.side), a = spot(f, u0, y0, o), b = spot(f, u1, y0, o), up = y1 - y0, flip = f.side === "x+" || f.side === "z-";
  const q: V3[] = flip ? [b, a, [a[0], a[1] + up, a[2]], [b[0], b[1] + up, b[2]]] : [a, b, [b[0], b[1] + up, b[2]], [a[0], a[1] + up, a[2]]], uv: V2[] = flip ? [[u1, y0], [u0, y0], [u0, y1], [u1, y1]] : [[u0, y0], [u1, y0], [u1, y1], [u0, y1]];
  f.k.poly(m.surf, q, [dx, 0, dz], uv, m.tint, false, false);
}
/** Shelves full of books on a flat face, from `u0` to `u1`. Only the spines are drawn, a pair of triangles each, so a hall of them stays cheap. */
export function shelved(f: Face, u0: number, u1: number, y: number, high: number, deep = 0.12) {
  const { k } = f, rows = Math.round((high - 0.3) / 0.37), rise = (high - 0.3) / rows;
  on(f, "wood", (u0 + u1) / 2, y, deep / 2 + 0.02, u1 - u0, 0.16, deep + 0.04, { tint: DARK });
  for (let r = 0; r <= rows; r++) on(f, "wood", (u0 + u1) / 2, y + 0.14 + r * rise, deep / 2, u1 - u0, 0.035, deep, { tint: OAK });
  const bays = spread(u0, u1, 1.25); for (const u of bays) on(f, "wood", u, y, deep / 2 + 0.01, 0.07, high, deep + 0.02, { tint: DARK });
  for (let i = 0; i + 1 < bays.length; i++) for (let r = 0; r < rows; r++) {
    const base = y + 0.175 + r * rise, end = bays[i + 1]! - 0.05; let u = bays[i]! + 0.05;
    while (u < end - 0.05) {
      // now and then a pile lying down
      if (k.rand() < 0.07) { const long = Math.min(0.3, end - u); for (let n = Math.floor(k.rand(1, 5)); n >= 0; n--) plate(f, paint("cloth", k.pick(HIDES)), u + k.rand(0, 0.03), u + long - k.rand(0, 0.03), base + n * 0.045, base + n * 0.045 + 0.04, deep * 0.7); u += long + 0.05; continue; }
      const set = Math.floor(k.rand(3, 11)), hide = shade(k.pick(HIDES), k.rand(0.85, 1.15)), h = k.rand(0.48, 0.84) * rise, w = k.rand(0.045, 0.085), gilt = k.rand() < 0.35;
      for (let n = 0; n < set && u + w < end; n++, u += w) { const top = base + h * (gilt ? 1 : k.rand(0.92, 1.06)); plate(f, paint("cloth", hide), u + 0.004, u + w - 0.004, base, top, deep * 0.7); if (gilt) plate(f, paint("enamel", BRASS), u + 0.008, u + w - 0.008, base + h * 0.72, base + h * 0.78, deep * 0.7 + 0.003); }
      if (k.rand() < 0.22) u += k.rand(0.05, 0.2);
    }
  }
}
/** Bookcase built into a wall, with a cornice over it and a brass rail for a ladder. */
export function wallCase(f: Face, u0: number, u1: number, y: number, high: number) {
  on(f, "wood", (u0 + u1) / 2, y, 0.12, u1 - u0, high, 0.24, { tint: BACKING, solid: true }); shelved({ ...f, at: f.at + step(f.side)[f.side[0] === "x" ? 0 : 1] * 0.24 }, u0, u1, y, high);
  on(f, "wood", (u0 + u1) / 2, y + high, 0.22, u1 - u0 + 0.1, 0.16, 0.48, { tint: DARK, bevel: 0.03 }); on(f, "enamel", (u0 + u1) / 2, y + high - 0.3, 0.44, u1 - u0, 0.035, 0.035, { tint: BRASS });
}
/** A free-standing bookstack along z, books on both sides, whose top is a street of its own. */
export const HIGH = 2.9, HALF = 0.66;
export function stack(k: Kit, x: number, z0: number, z1: number, label?: string) {
  unseen(k, () => k.slab("wood", x - HALF, x + HALF, 0, HIGH, z0, z1, { bevel: 0 })); k.slab("rubber", x - HALF + 0.13, x + HALF - 0.13, 0, HIGH - 0.05, z0 + 0.03, z1 - 0.03, { solid: false, bevel: 0, tint: 0x9a7a60 });
  for (const s of [-1, 1] as const) shelved({ k, side: s > 0 ? "x+" : "x-", at: x + s * (HALF - 0.13) }, z0 + 0.06, z1 - 0.06, 0, HIGH - 0.12);
  k.slab("wood", x - HALF - 0.06, x + HALF + 0.06, HIGH - 0.13, HIGH - 0.015, z0 - 0.05, z1 + 0.05, { solid: false, tint: DARK, bevel: 0.03 }); k.slab("parquet", x - HALF + 0.03, x + HALF - 0.03, HIGH - 0.03, HIGH, z0 + 0.04, z1 - 0.04, { solid: false, bevel: 0, tint: 0xf0dcc8 });
  for (const [z, side] of [[z0, "z-"], [z1, "z+"]] as const) { const f: Face = { k, side, at: z }; on(f, "wood", x, 0, 0, HALF * 2, HIGH - 0.13, 0.06, { tint: OAK }); for (const e of [-1, 1]) on(f, "wood", x + e * (HALF - 0.09), 0, 0.04, 0.16, HIGH - 0.13, 0.05, { tint: DARK, bevel: 0.01 }); on(f, "wood", x, 0.3, 0.035, 0.8, 1.0, 0.03, { tint: 0xd8a070, bevel: 0.012 }); if (label) signboard(f, label, x, 1.7, 0.26, { board: paint("paint", 0x2f4a40), ink: 0xf0d890 }); }
  for (const z of [z0, z1]) takeoff(k, [x - HALF + 0.1, z + (z === z0 ? 0.14 : -0.14)], [x + HALF - 0.1, z + (z === z0 ? 0.14 : -0.14)], HIGH + 0.004);
}
/** Library steps on wheels: a stair with a small platform at the head, level with the stacks. Foot at `z`, climbing toward `to`. */
export function steps(k: Kit, x: number, z: number, to: 1 | -1, open: 1 | -1, y = 0, high = HIGH) {
  const run = high * 1.36, head = z + to * run, end = head + to * 1.15, wood = paint("wood", 0xf4cc9c); stairs(k, x, y, z, to > 0 ? "z+" : "z-", 1.1, high, { kind: "open", run, m: wood });
  const [a, b] = [Math.min(head, end), Math.max(head, end)]; k.slab("wood", x - 0.55, x + 0.55, y + high - 0.1, y + high, a, b, { tint: 0xf4cc9c, bevel: 0.01 });
  for (const zz of [a + 0.08, b - 0.08]) for (const e of [-1, 1]) { k.box("wood", x + e * 0.48, y + 0.16, zz, 0.08, high - 0.26, 0.08, { tint: OAK, bevel: 0 }); k.cyl("enamel", x + e * 0.48 - 0.03, y + 0.08, zz, 0.08, 0.08, 0.06, 10, { roll: -Math.PI / 2, solid: false, tint: BRASS }); }
  beam(k, paint("wood", OAK), [x - 0.48, y + 0.5, a + 0.08], [x - 0.48, y + high - 0.3, b - 0.08], 0.05, 0.05); beam(k, paint("wood", OAK), [x + 0.48, y + 0.5, b - 0.08], [x + 0.48, y + high - 0.3, a + 0.08], 0.05, 0.05);
  const side = x - open * 0.52; rail(k, [side, y, z], [side, y + high, head], "iron", BRASS); rail(k, [side, y + high, head], [side, y + high, end], "iron", BRASS); rail(k, [x - 0.52, y + high, end], [x + 0.52, y + high, end], "iron", BRASS);
}
