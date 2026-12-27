import type { Kit } from "../../kit";
import { unseen } from "../../shapes";
import { shade } from "../../steelwork";
import type { SurfaceId } from "../../surfaces";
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
/** What feet, bullets, the bake and the dice know of the shared container, box for box in the order it draws them: its frame, floor and doors without folding a rib. Keep it like `container` in steelwork.ts. */
export function frame(k: Kit, x: number, y: number, z: number, L: number, axis: "x" | "z", hex: number, open: boolean) {
  const hw = W / 2, hl = L / 2, H = 2.6, tint = shade(hex, k.rand(0.88, 1.08)), rim = shade(tint, 0.82), turn = axis === "x", bv = open ? 1 : 0, bit = (s: SurfaceId, a: number, b: number, l: number, w: number, h: number, d: number, t: number, bevel = 0.012) => k.box(s, turn ? x + l : x + a, y + b, turn ? z - a : z + l, turn ? d : w, h, turn ? w : d, { tint: t, solid: false, bevel: bevel * bv });
  const solid = (a: number, b: number, w: number, h: number) => unseen(k, () => k.box("shipPaint", turn ? x : x + a, y + b, turn ? z - a : z, turn ? L : w, h, turn ? w : L, { tint, bevel: 0 }));
  if (open) { for (const s of [1, -1]) solid(s * (hw - 0.05), 0, 0.1, H); solid(0, H - 0.1, W, 0.1); solid(0, 0, W, 0.12); } else solid(0, 0, W, H);
  for (const a of [1, -1]) for (const l of [1, -1]) { bit("shipPaint", a * (hw - 0.075), 0.1, l * (hl - 0.075), 0.15, H - 0.2, 0.15, rim); for (const b of [0, H - 0.118]) bit("shipPaint", a * (hw - 0.083), b, l * (hl - 0.09), 0.178, 0.122, 0.19, shade(rim, 0.6), 0.02); }
  for (const a of [1, -1]) { bit("shipPaint", a * (hw - 0.045), 0.012, 0, 0.09, 0.15, L - 0.36, rim); bit("shipPaint", a * (hw - 0.035), H - 0.09, 0, 0.07, 0.085, L - 0.36, rim); }
  for (const l of [1, -1]) { bit("shipPaint", 0, 0.012, l * (hl - 0.05), W - 0.34, open ? 0.1 : 0.15, 0.1, rim); bit("shipPaint", 0, H - 0.115, l * (hl - 0.05), W - 0.34, 0.11, 0.1, rim); }
  k.rand(100000, 999999); const bar = (a: number, b: number, l: number, r: number, h: number, n: number, t: number) => k.cyl("plating", turn ? x + l : x + a, y + b, turn ? z - a : z + l, r, r, h, n, { solid: false, tint: t });
  if (open) { bit("wood", 0, 0.03, 0, W - 0.12, 0.09, L - 0.04, 0xb8a48c); for (const l of [1, -1]) for (const a of [1, -1]) { bit("shipPaint", a * (hw + 0.045), 0.14, l * (hl - 0.62), 0.05, H - 0.3, 1.1, shade(tint, 0.95)); for (const t of [0.35, 0.8]) bar(a * (hw + 0.095), 0.12, l * (hl - t), 0.018, H - 0.26, 6, 0xb9c0c2); } return; }
  bit("rubber", 0, 0.02, 0, W - 0.2, 0.05, L - 0.2, 0x333333, 0); bit("rubber", 0, 0.15, hl - 0.075, W - 0.28, H - 0.26, 0.04, 0x222222, 0);
  for (const a of [1, -1]) {
    bit("shipPaint", a * 0.532, 0.18, hl - 0.045, 1.04, H - 0.32, 0.05, tint); for (const b of [0.36, 0.95, 1.54]) bit("shipPaint", a * 0.532, b, hl - 0.018, 0.86, 0.44, 0.012, shade(tint, 0.96));
    for (const t of [0.24, 0.8]) { bar(a * t, 0.09, hl + 0.022, 0.017, H - 0.17, 7, 0xc3c9ca); for (const b of [0.1, 0.55, 1.75, H - 0.2]) bit("shipPaint", a * t, b, hl + 0.012, 0.1, 0.07, 0.05, rim); bit("plating", a * (t + 0.13), 1.02 + (t > 0.5 ? 0.12 : 0), hl + 0.034, 0.32, 0.035, 0.022, 0xc3c9ca); }
    for (const b of [0.3, 0.9, 1.5, 2.1]) bit("shipPaint", a * (hw - 0.13), b, hl + 0.004, 0.12, 0.08, 0.04, shade(rim, 0.8));
  }
}
/** The two long sides of one you can walk through, painted steel on the outside and dull on the inside. */
export function walls(g: Kit, x: number, z: number, L: number, yaw: number, hex: number) { for (const f of [0, 1]) { const s = spotAt(g, [x, 0, z], yaw + f * PI), t = spotAt(g, [x, 0, z], yaw + f * PI + PI), D = W / 2; ribbed(s, L - 0.3, D - 0.03, near(luck([x, 0, z]), hex, 0.07)); ribbed(t, L - 0.3, 0.075 - D, blend(hex, 0, 0.15)); } }
export function crate(g: Kit, x: number, z: number, L: number, axis: "x" | "z", hex: number) {
  const l = luck([x, 0, z]), tint = near(l, hex, 0.07), rim = blend(tint, 0, 0.22), yaw = axis === "x" ? 0 : PI / 2, code = `${l.pick(["KELP", "GULL", "MOTH", "WAIT"])} ${Math.floor(l(100000, 999999))}`; lids(g, x, z, L, yaw, tint, false);
  for (const f of [0, 1]) {
    const s = spotAt(g, [x, 0, z], yaw + f * PI), D = W / 2; ribbed(s, L - 0.3, D - 0.035, tint); block(s, "shipPaint", 0, 0.01, D - 0.045, L - 0.3, 0.15, 0.09, rim, { bare: "bulr" }); block(s, "shipPaint", 0, H - 0.11, D - 0.045, L - 0.3, 0.11, 0.09, rim, { bare: "blr" }); for (const e of [-1, 1]) { block(s, "shipPaint", e * (L / 2 - 0.08), 0.1, D - 0.08, 0.16, H - 0.2, 0.16, rim, { bare: "tu" }); for (const y of [0, H - 0.12]) block(s, "shipPaint", e * (L / 2 - 0.09), y, D - 0.085, 0.19, 0.122, 0.182, blend(rim, 0, 0.35), { bare: "b" }); }
    write(g, code, s.put([L / 2 - 1.2, 2.06, D - 0.02]), s.way([1, 0, 0]), [0, 1, 0], 0.15, 0xe8e6dc, { middle: true, l }); for (const u of [-L / 2 + 0.9, L / 2 - 0.9]) sheet(s, "shipPaint", [[u - 0.3, 0.03, D + 0.002], [u + 0.3, 0.03, D + 0.002], [u + 0.3, 0.12, D + 0.002], [u - 0.3, 0.12, D + 0.002]], 0x101010);
    const q = spotAt(g, [x, 0, z], yaw + PI / 2 + f * PI), E = L / 2; block(q, "shipPaint", 0, 0.01, E - 0.05, W - 0.32, 0.15, 0.1, rim, { bare: "bulr" }); block(q, "shipPaint", 0, H - 0.115, E - 0.05, W - 0.32, 0.11, 0.1, rim, { bare: "blr" }); if (f) { ribbed(q, W - 0.3, E - 0.035, tint); continue; }
    // the doors: two leaves, their panels, four bars with a cam top and bottom and a handle on each
    for (const e of [-1, 1]) {
      const c = e * 0.532; block(q, "shipPaint", c, 0.17, E - 0.045, 1.04, H - 0.31, 0.05, tint, { bare: "btu", low: 0.6 }); for (const y of [0.32, 0.96, 1.6]) sheet(q, "shipPaint", [[c - 0.44, y, E - 0.014], [c + 0.44, y, E - 0.014], [c + 0.44, y + 0.52, E - 0.014], [c - 0.44, y + 0.52, E - 0.014]], blend(tint, 0, 0.1)); for (const t of [0.24, 0.8]) { block(q, "plating", e * t, 0.09, E + 0.02, 0.032, H - 0.17, 0.032, 0xc3c9ca, { bare: "but" }); for (const y of [0.1, 0.6, 1.75, H - 0.2]) block(q, "shipPaint", e * t, y, E + 0.012, 0.1, 0.07, 0.05, rim, { bare: "bu" }); block(q, "plating", e * (t + 0.13), t > 0.5 ? 1.14 : 1.02, E + 0.045, 0.32, 0.035, 0.022, 0xc3c9ca, { bare: "b" }); } for (const y of [0.3, 1.2, 2.1]) block(q, "shipPaint", e * (W / 2 - 0.13), y, E + 0.004, 0.12, 0.1, 0.04, blend(rim, 0, 0.2), { bare: "bu" });
    }
    sheet(q, "paint", [[0.3, 1.45, E - 0.01], [0.62, 1.45, E - 0.01], [0.62, 1.68, E - 0.01], [0.3, 1.68, E - 0.01]], l.pick([0xf0ece0, 0xe8b830]));
  }
}
