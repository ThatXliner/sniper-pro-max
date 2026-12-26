/** The dam's machinery. */
import type { Kit } from "../../kit";
import { shade } from "../../steelwork";
import { beam, IRON, paint, pole } from "../../parts/forms";

const GREEN = 0x4f7a72;
/** A pier between two gates, with the slots the gates slide in. */
export function pier(k: Kit, z: number, y0: number, y1: number) { k.slab("concrete", -6, 2, y0, y1, z - 0.6, z + 0.6, { bevel: 0, tint: 0xd8d2c8 }); k.cyl("concrete", -6, y0 - 1.6, z, 0.6, 0.6, y1 - y0 + 1.6, 14, { tint: 0xd8d2c8 }); k.slab("concrete", -6.63, 1.9, y0, y0 + 0.9, z - 0.615, z + 0.615, { solid: false, bevel: 0, tint: 0x98968a }); }
/** Steel gate between two piers, lifted `up`. */
export function gate(k: Kit, z: number, up: number) {
  const x = -3.6, y = 17.9 + up, w = 6, top = Math.min(21.15, y + 3.25); k.slab("shipPaint", x - 0.09, x + 0.09, y, top, z - w / 2, z + w / 2, { bevel: 0, tint: 0x6a5a4c }); for (let q = y + 0.05; q < top - 0.1; q += 0.8) k.slab("shipPaint", x + 0.09, x + 0.38, q, q + 0.14, z - w / 2, z + w / 2, { bevel: 0, solid: false, tint: GREEN }); for (let i = 0; i <= 6; i++) k.box("shipPaint", x + 0.2, y, z - w / 2 + 0.06 + (i * (w - 0.12)) / 6, 0.26, top - y, 0.12, { solid: false, bevel: 0, tint: GREEN });
}
/** A generator: the round lid you see, over the shaft you don't. */
export function generator(k: Kit, x: number, y: number, z: number, tint: number) {
  k.cyl("whiteTile", x, y, z, 3.1, 3.1, 0.35, 28, { tint: 0xd8d8cc }); k.cyl("shipPaint", x, y + 0.35, z, 2.6, 2.6, 1.5, 28, { tint }); k.cyl("shipPaint", x, y + 1.85, z, 2.6, 2.2, 0.3, 28, { tint: shade(tint, 0.85) }); k.cyl("shipPaint", x, y + 2.15, z, 1.0, 0.9, 0.9, 20, { tint: 0xe0dccc }); k.cyl("zinc", x, y + 3.05, z, 0.5, 0.3, 0.3, 14, { tint: 0xc8ccc8 });
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; k.box("enamel", x + Math.cos(a) * 2.62, y + 0.6, z + Math.sin(a) * 2.62, 0.06, 0.9, 0.8, { yaw: -a, solid: false, bevel: 0, tint: shade(tint, 0.55) }); } for (const e of [-1, 1]) pole(k, paint("enamel", GREEN), [x - 2.4, y + 0.25, z + e * 0.7], [x - 4.2, y + 0.25, z + e * 0.7], 0.2, false, 10);
}
/** Oil-filled transformer with its cooling fins and bushings. A good thing to hide behind and a poor one to stand by. */
export function transformer(k: Kit, x: number, y: number, z: number) {
  k.slab("concrete", x - 1.7, x + 1.7, y - 0.1, y + 0.2, z - 2, z + 2, { tint: 0xc0bab0, bevel: 0.03 }); k.box("shipPaint", x, y + 0.2, z, 1.9, 2.1, 3, { tint: 0x7f948a, bevel: 0.05 }); for (const s of [-1, 1]) { k.box("shipPaint", x + s * 1.22, y + 0.5, z, 0.5, 1.5, 2.5, { tint: 0x5f746a, bevel: 0 }); for (let i = 0; i < 9; i++) k.box("shipPaint", x + s * 1.25, y + 0.45, z - 1.2 + i * 0.3, 0.56, 1.6, 0.07, { solid: false, bevel: 0, tint: 0x7f948a }); }
  k.cyl("shipPaint", x - 0.2, y + 2.75, z - 1.1, 0.3, 0.3, 2.2, 14, { pitch: Math.PI / 2, tint: 0x8fa49a }); for (const e of [-0.8, 0, 0.8]) { beam(k, paint("enamel", IRON), [x + e, y + 2.2, z], [x + e, y + 2.5, z], 0.14); for (let i = 0; i < 5; i++) k.cyl("whiteTile", x + e, y + 2.45 + i * 0.22, z, 0.15 - i * 0.015, 0.08, 0.17, 9, { solid: false, tint: 0x9a5a44 }); }
}
