import type { Kit } from "../../kit";
import { instead } from "../../parts/hand";
import { gableRoof, hipRoof } from "../../parts/buildings";
import { beam, on, paint, prism, sign, spot, type Face, type Paint, type V2, type V3 } from "../../parts/forms";
import { hung } from "../../parts/hung";
import { landing, takeoff } from "../../parts/ways";
import { DARKWOOD, LACQUER } from "./festival";
import { fireBell } from "./market";

/** A room hung out over the street on brackets, all window, with a strip of tiles on top you can land on. */
export function bay(f: Face, u: number, w: number, y: number, high: number, deep: number, wall: Paint, tile: Paint, trim: number) {
  const { k } = f, s = sign(f.side), a = u - w / 2, b = u + w / 2, wood = { tint: trim };
  on(f, wall.surf, u, y, deep / 2, w, high, deep, { solid: true, tint: wall.tint, bevel: 0.02 }); for (const q of [0, 0.62, high - 0.16]) on(f, "wood", u, y + q, deep + 0.02, w + 0.1, 0.13, 0.12, wood);
  const n = Math.round(w / 0.8); for (let i = 0; i < n; i++) { const c = a + (w * (i + 0.5)) / n; on(f, i % 3 === 1 ? "winDim" : "winWarm", c, y + 0.75, deep + 0.01, w / n - 0.1, high - 0.9, 0.03); on(f, "wood", c, y + 0.75, deep + 0.04, 0.035, high - 0.9, 0.03, wood); on(f, "wood", c, y + 0.75 + (high - 0.9) / 2, deep + 0.04, w / n, 0.035, 0.03, wood); }
  for (let i = 0; i <= n; i++) on(f, "wood", a + (w * i) / n, y, deep + 0.04, 0.09, high, 0.1, wood); for (const c of [a + 0.2, b - 0.2]) beam(k, paint("wood", trim), spot(f, c, y - 0.7, 0.05), spot(f, c, y + 0.02, deep - 0.1), 0.13);
  const o = (d: number) => f.at + s * d, line: V2[] = [[o(0), y + high + 0.42], [o(deep + 0.32), y + high + 0.08], [o(deep + 0.32), y + high - 0.02], [o(0), y + high - 0.02]]; prism(k, tile, f.side[0] === "x" ? "z" : "x", a - 0.22, b + 0.22, line);
}
/** The raised strip along a ridge that lets the smoke out. */
export function vent(k: Kit, x: number, z0: number, z1: number, ridge: number, tile: Paint, trim: number) {
  k.slab("wood", x - 0.5, x + 0.5, ridge - 0.5, ridge + 0.75, z0, z1, { tint: trim }); for (let z = z0 + 0.25; z < z1; z += 0.42) for (const e of [-1, 1]) k.box("winDim", x + e * 0.505, ridge + 0.2, z, 0.02, 0.4, 0.26, { solid: false, bevel: 0 });
  gableRoof(k, { x0: x - 0.5, x1: x + 0.5, z0, z1, y: ridge + 0.75, m: tile, wall: paint("wood", trim), pitch: 0.45, over: 0.24, ridge: "z", trim: paint("wood", trim) });
}
/** A little room on the roof, all paper and light, for looking at the moon. */
export function lookout(k: Kit, x: number, y: number, z: number, w: number, d: number, high: number, tile: Paint) {
  k.slab("wood", x - w / 2, x + w / 2, y - 1, y + 0.5, z - d / 2, z + d / 2, { tint: DARKWOOD }); k.slab("winWarm", x - w / 2 + 0.08, x + w / 2 - 0.08, y + 0.5, y + high, z - d / 2 + 0.08, z + d / 2 - 0.08, { bevel: 0 });
  const post = (px: number, pz: number, t = 0.09) => k.box("wood", px, y + 0.5, pz, t, high - 0.5, t, { solid: false, tint: DARKWOOD }); for (const e of [-1, 1]) { for (let i = 0; i <= 4; i++) post(x - w / 2 + 0.06 + ((w - 0.12) * i) / 4, z + e * (d / 2 - 0.06), i % 4 ? 0.05 : 0.12); post(x + e * (w / 2 - 0.06), z, 0.05); }
  hipRoof(k, { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y: y + high, m: tile, wall: paint("wood"), pitch: 0.55, over: 0.45 });
}
/** The fire watch's tower, stood astride a ridge so the way along the roof goes under it. `floor` is where the watchman stands. */
export function fireTower(k: Kit, x: number, z: number, foot: number, floor: number, tile: Paint) {
  const R = 1.25, m = paint("wood", LACQUER); for (const e of [-1, 1]) for (const f of [-1, 1]) { beam(k, m, [x + e * (R + 0.2), foot, z + f * (R + 0.2)], [x + e * R * 0.92, floor + 2.3, z + f * R * 0.92], 0.18, 0.18, true); beam(k, m, [x + e * (R + 0.1), floor - 0.9, z + f * R], [x + e * 0.3, floor - 0.1, z + f * R], 0.09); }
  landing(k, x - R, x + R, floor, z - R, z + R, { kind: "wood", rails: ["x0", "x1"], legs: 0 }); for (const f of [-1, 1]) takeoff(k, [x - R + 0.1, z + f * (R - 0.05)], [x + R - 0.1, z + f * (R - 0.05)], floor);
  hipRoof(k, { x0: x - R, x1: x + R, z0: z - R, z1: z + R, y: floor + 2.3, m: tile, wall: paint("wood"), pitch: 0.6, over: 0.5 }); instead(k, () => { k.cyl("enamel", x + 0.7, floor + 1.45, z, 0.24, 0.2, 0.5, 12, { solid: false, tint: 0x9a7a48 }); k.cyl("rubber", x + 0.7, floor + 1.9, z, 0.015, 0.015, 0.5, 5, { solid: false }); }, (g) => { const p: V3 = [x + 0.7, floor + 2.02, z]; hung(g, p, () => fireBell(g, p), { toll: "chapel", pitch: 1.7, weight: 0.8, most: 0.4 }); }); k.lamp([x - 0.3, floor + 1.8, z], 0xffb060, 12, 8);
}
