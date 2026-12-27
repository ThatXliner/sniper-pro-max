import type { Kit } from "../../kit";
import { bar, crate, DESK, FACE, here, lid, moved, PART, picture, SHOP, turn, type Stand } from "./pieces";

/*
 * What stands on the back of the band's trailer. Drawn only: what stops a bullet is still two boxes.
 */
const BLACK = 0x34343a, STEEL = 0xc8ccd4;
/** A cabinet on wheels that lost its wheels: two cones and a horn one way, sockets and somebody's stickers the other. */
function speaker(s: Stand, i: number, tint: number) {
  crate(s, [-0.45, 0.45, 0.05, 1.5, -0.35, 0.35], BLACK, { show: "flrbt", cell: PART.matt, foot: 0.8 }); for (const x of [-0.34, 0.34]) crate(s, [x - 0.06, x + 0.06, 0, 0.05, -0.33, 0.33], 0x6a6c70, { show: "fb", cell: PART.gloss });
  for (const y of [0.42, 0.98]) { lid(moved(s, [0, y, 0.352], 0, Math.PI / 2), 0.3, 0, { cell: SHOP.cone, seg: 12, lit: 1.25 }); } picture(s, [-0.36, 0.36, 1.3, 1.44], 0.356, PART.grille, { tint: 0xb0b2b8 }); picture(s, [-0.45, 0.45, 0.05, 0.1], 0.357, PART.gloss, { tint });
  const b = moved(s, [0, 0, -0.35], Math.PI); picture(b, [-0.41, 0.41, 0.1, 1.46], 0.004, PART.wood, { tint: 0x4a4038 }); picture(b, [-0.2, 0.2, 0.5, 0.86], 0.008, PART.metal, { tint: STEEL }); for (const x of [-0.1, 0.1]) lid(moved(b, [x, 0.75, 0.012], 0, Math.PI / 2), 0.045, 0, { tint: 0x141418, seg: 6 }); picture(b, [-0.14, 0.14, 0.55, 0.63], 0.012, PART.label); picture(moved(b, [0.02, 1.0, 0.01], 0, 0, i ? 0.12 : -0.09), [-0.16, 0.16, 0, 0.32], 0, i ? FACE.pig : FACE.frog); picture(moved(b, [-0.24, 0.2, 0.01], 0, 0, 0.2), [-0.12, 0.12, 0, 0.16], 0, DESK.bingo);
  for (const e of [-1, 1]) { for (const y of [0.05, 1.4]) crate(s, [e * 0.41 - 0.05, e * 0.41 + 0.05, y, y + 0.1, -0.36, 0.36], 0x9a9ca4, { show: e > 0 ? "fbr" : "fbl", cell: PART.metal }); bar(s, [[e * 0.45, 0.95, -0.16], [e * 0.5, 0.95, -0.07], [e * 0.5, 0.95, 0.07], [e * 0.45, 0.95, 0.16]], 0.014, { seg: 3, tint: STEEL, cell: PART.metal }); }
}
/** Both cabinets, the leads that trip the singer, a cymbal and the microphone. */
export function backline(k: Kit, x: number, y: number, z: number, tint: number) {
  const s = moved(here(k), [x, y, z]); for (const [i, a] of [-0.8, 0.8].entries()) speaker(moved(s, [a, 0, -2.6]), i, tint);
  const cable = (p: [number, number, number][]) => bar(s, p, 0.014, { seg: 3, tint: 0x1c1c20, cell: PART.gloss }); for (const e of [-1, 1]) cable([[e * 0.7, 0.74, -2.98], [e * 0.66, 0.3, -3.12], [e * 0.45, 0.02, -3.16], [e * 0.16, 0.02, -2.9], [e * 0.1, 0.02, -2.1]]); cable([[-0.1, 0.02, -2.1], [0.5, 0.02, -1.5], [0.85, 0.02, -0.4], [0.3, 0.02, 0.9], [0.1, 0.02, 1.4]]);
  // the drums get skins and rims, and a face each
  for (const [a, b, r, h] of [[0, 0.2, 0.42, 0.51], [0.6, 0.5, 0.2, 0.5], [-0.6, 0.6, 0.2, 0.5]] as const) { const d = moved(s, [a, h, b]); turn(d, [[r + 0.015, -0.04], [r + 0.004, 0.012]], { seg: 12, tint: STEEL, cell: PART.chrome }); lid(d, r - 0.01, 0.006, { cell: r > 0.3 ? FACE.sun : PART.matt, tint: r > 0.3 ? 0xffffff : 0xf0e8d8, seg: 12 }); }
  const c = moved(s, [0.75, 0, 0.05]); bar(c, [[0, 0, 0], [0, 1.05, 0]], 0.013, { seg: 3, tint: STEEL, cell: PART.metal }); for (const w of [0, 1]) lid(moved(c, [0, 1.05, 0], 0, 0.22 + w * Math.PI), 0.26, 0.002, { cell: PART.brass, tint: 0xf0c050, seg: 11, lit: 1.1 });
  const m = moved(s, [0.1, 0, 1.4]); turn(m, [[0.16, 0.012], [0.02, 0.03]], { seg: 9, tint: 0x5a5c62, cell: PART.metal }); bar(m, [[0, 0.02, 0], [0, 1.42, 0], [0, 1.5, -0.09]], 0.012, { seg: 3, tint: STEEL, cell: PART.metal }); bar(m, [[0, 1.48, -0.07], [0, 1.56, -0.17], [0, 1.585, -0.2]], (t) => 0.018 + t * 0.014, { seg: 5, tint: 0x3a3a40, cell: PART.grille, ends: true });
}
