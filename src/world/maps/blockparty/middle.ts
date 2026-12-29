import type { Kit } from "../../kit";
import { duck, duckShape } from "../../parts/bells";
import { paint, solid } from "../../parts/forms";
import { shade } from "../../steelwork";
import { away, ghost, without } from "./layers";

const flat = { solid: false, bevel: 0 } as const;
/** What there's only one of: the duck, the city beyond, and the walls nobody sees. */
export function middle(k: Kit) {
  /* the parade's biggest balloon, still tied to the station. You can stand on it */ duck(k, [0, 17, 0], 0, 36, { solid: true }); ghost(k, () => { for (const slice of duckShape([0, 17, 0], 0, 36)) solid(k, paint("paint", 0xe8a020), slice); }); without(k, () => beyond(k), () => (s, a, b, c) => away(s, a, b, c) || (s === "pane" && Math.abs(a[1] - b[1]) + Math.abs(a[1] - c[1]) < 1e-3));
  for (const s of [-1, 1]) { k.clip(Math.min(s * 92.2, s * 95), Math.max(s * 92.2, s * 95), -2, 56, -132, 132); k.clip(-95, 95, -2, 56, Math.min(s * 129.2, s * 132), Math.max(s * 129.2, s * 132)); } k.clip(-95, 95, 55, 56, -132, 132);
}
/** Midtown, going pale. A box, a band a storey and something on the roof. */
function beyond(k: Kit) {
  k.slab("slab", -420, 420, -0.6, -0.1, -420, 420, { ...flat, tint: 0xb8b4b0 });
  for (let i = 0; i < 48; i++) {
    const X = i % 2 === 0, s = i % 4 < 2 ? 1 : -1, out = k.rand(0, 1) ** 1.2 * 130, w = k.rand(16, 26), d = k.rand(16, 26), h = k.rand(22, 44) + out * k.rand(0.05, 0.45), u = X ? k.rand(-190, 190) : k.rand(-140, 140), x = X ? s * (110 + d / 2 + out) : u, z = X ? u : s * (147 + d / 2 + out), wall = k.pick([["limewash", 0xe8dcc8], ["tanBrick", 0xf0dcc8], ["concrete", 0xe0d8d0], ["oldBrick", 0xe8d0c4], ["ochre", 0xf0e0cc]] as const), step = h > 40 ? h * 0.7 : h;
    k.box(wall[0], x, -1, z, w, step + 1, d, { ...flat, tint: wall[1] }); if (step < h) k.box(wall[0], x, step, z, w * 0.66, h - step, d * 0.66, { ...flat, tint: shade(wall[1], 0.95) }); for (let y = 3; y < h - 3; y += 4) { const f = y > step - 2 ? 0.66 : 1; k.box("pane", x, y, z, w * f + 0.14, 2.1, d * f + 0.14, { ...flat, tint: 0x90a0a8 }); } for (const e of [-1, 0, 1]) { k.box(wall[0], x + (e * w) / 2.05, 0, z, 1.4, step, d + 0.5, { ...flat, tint: wall[1] }); k.box(wall[0], x, 0, z + (e * d) / 2.05, w + 0.5, step, 1.4, { ...flat, tint: wall[1] }); }
    k.box("panel", x + 2, h, z, 5, 2.6, 4, { ...flat, tint: 0xc8c4bc }); if (h > 56) k.cyl("enamel", x, h, z, 0.3, 0.06, 13, 6, { solid: false, tint: 0xe0dcd4 });
  }
}
