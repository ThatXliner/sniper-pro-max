import type { Kit } from "../../kit";
import { blend, luck, near } from "../../parts/hand";
import { write } from "../../parts/odds";
import { block, sheet, spotAt, type Spot } from "./shape";

/*
 * Shipping containers for a place that has ten of them. The shared ones have every rib bent out of steel, 3600 triangles each; here the ribs are in the sheet's own normal map and the frame, the doors and their bars stand proud of it.
 */
const PI = Math.PI, W = 2.44, H = 2.59;
/** A ribbed side `w` long, a little inside its frame, dirtier at the foot. */
const ribbed = (s: Spot, w: number, z: number, tint: number) => { const low = blend(tint, 0x3a2a1c, 0.45), a = w / 2, y = 0.14, m = 0.5, t = H - 0.1; sheet(s, "corrugated", [[-a, y, z], [a, y, z], [a, m, z], [-a, m, z]], [low, low, tint, tint], { fine: 0.8 }); sheet(s, "corrugated", [[-a, m, z], [a, m, z], [a, t, z], [-a, t, z]], tint, { fine: 0.8 }); };
/** The roof, and the ceiling under it when you can walk in. */
export function lids(g: Kit, x: number, z: number, L: number, yaw: number, tint: number, under: boolean) { const s = spotAt(g, [x, 0, z], yaw + PI / 2), a = W / 2 - 0.06, b = L / 2 - 0.1, up = H - 0.012; sheet(s, "corrugated", [[-a, up, b], [a, up, b], [a, up, -b], [-a, up, -b]], blend(tint, 0x6a5a48, 0.25), { fine: 0.8 }); if (under) sheet(s, "corrugated", [[-a, H - 0.05, -b], [a, H - 0.05, -b], [a, H - 0.05, b], [-a, H - 0.05, b]], blend(tint, 0, 0.2), { fine: 0.8 }); }
/** The two long sides of one you can walk through, painted steel on the outside and dull on the inside. */
export function walls(g: Kit, x: number, z: number, L: number, yaw: number, hex: number) { for (const f of [0, 1]) { const s = spotAt(g, [x, 0, z], yaw + f * PI), t = spotAt(g, [x, 0, z], yaw + f * PI + PI), D = W / 2; ribbed(s, L - 0.3, D - 0.03, near(luck([x, 0, z]), hex, 0.07)); ribbed(t, L - 0.3, 0.075 - D, blend(hex, 0, 0.15)); } }
export function crate(g: Kit, x: number, z: number, L: number, axis: "x" | "z", hex: number) {
  const l = luck([x, 0, z]), tint = near(l, hex, 0.07), frame = blend(tint, 0, 0.22), yaw = axis === "x" ? 0 : PI / 2, code = `${l.pick(["KELP", "GULL", "MOTH", "WAIT"])} ${Math.floor(l(100000, 999999))}`; lids(g, x, z, L, yaw, tint, false);
  for (const f of [0, 1]) {
    const s = spotAt(g, [x, 0, z], yaw + f * PI), D = W / 2; ribbed(s, L - 0.3, D - 0.035, tint); block(s, "shipPaint", 0, 0.01, D - 0.045, L - 0.3, 0.15, 0.09, frame, { bare: "bulr" }); block(s, "shipPaint", 0, H - 0.11, D - 0.045, L - 0.3, 0.11, 0.09, frame, { bare: "blr" }); for (const e of [-1, 1]) { block(s, "shipPaint", e * (L / 2 - 0.08), 0.1, D - 0.08, 0.16, H - 0.2, 0.16, frame, { bare: "tu" }); for (const y of [0, H - 0.12]) block(s, "shipPaint", e * (L / 2 - 0.09), y, D - 0.085, 0.19, 0.122, 0.182, blend(frame, 0, 0.35), { bare: "b" }); }
    write(g, code, s.put([L / 2 - 1.2, 2.06, D - 0.02]), s.way([1, 0, 0]), [0, 1, 0], 0.15, 0xe8e6dc, { middle: true, l }); for (const u of [-L / 2 + 0.9, L / 2 - 0.9]) sheet(s, "shipPaint", [[u - 0.3, 0.03, D + 0.002], [u + 0.3, 0.03, D + 0.002], [u + 0.3, 0.12, D + 0.002], [u - 0.3, 0.12, D + 0.002]], 0x101010);
    const q = spotAt(g, [x, 0, z], yaw + PI / 2 + f * PI), E = L / 2; block(q, "shipPaint", 0, 0.01, E - 0.05, W - 0.32, 0.15, 0.1, frame, { bare: "bulr" }); block(q, "shipPaint", 0, H - 0.115, E - 0.05, W - 0.32, 0.11, 0.1, frame, { bare: "blr" }); if (f) { ribbed(q, W - 0.3, E - 0.035, tint); continue; }
    // the doors: two leaves, their panels, four bars with a cam top and bottom and a handle on each
    for (const e of [-1, 1]) {
      const c = e * 0.532; block(q, "shipPaint", c, 0.17, E - 0.045, 1.04, H - 0.31, 0.05, tint, { bare: "btu", low: 0.6 }); for (const y of [0.32, 0.96, 1.6]) sheet(q, "shipPaint", [[c - 0.44, y, E - 0.014], [c + 0.44, y, E - 0.014], [c + 0.44, y + 0.52, E - 0.014], [c - 0.44, y + 0.52, E - 0.014]], blend(tint, 0, 0.1)); for (const t of [0.24, 0.8]) { block(q, "plating", e * t, 0.09, E + 0.02, 0.032, H - 0.17, 0.032, 0xc3c9ca, { bare: "but" }); for (const y of [0.1, 0.6, 1.75, H - 0.2]) block(q, "shipPaint", e * t, y, E + 0.012, 0.1, 0.07, 0.05, frame, { bare: "bu" }); block(q, "plating", e * (t + 0.13), t > 0.5 ? 1.14 : 1.02, E + 0.045, 0.32, 0.035, 0.022, 0xc3c9ca, { bare: "b" }); } for (const y of [0.3, 1.2, 2.1]) block(q, "shipPaint", e * (W / 2 - 0.13), y, E + 0.004, 0.12, 0.1, 0.04, blend(frame, 0, 0.2), { bare: "bu" });
    }
    sheet(q, "paint", [[0.3, 1.45, E - 0.01], [0.62, 1.45, E - 0.01], [0.62, 1.68, E - 0.01], [0.3, 1.68, E - 0.01]], l.pick([0xf0ece0, 0xe8b830]));
  }
}
