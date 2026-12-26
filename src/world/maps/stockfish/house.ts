import type { Kit } from "../../kit";
import { on, paint, pole, beam, type Face } from "../../parts/forms";
import { clump } from "../../parts/green";
import { landing, rail, stairs } from "../../parts/ways";
import { pallet } from "../../parts/yard";

/** A house somebody is still building, 10 by 7: a slab, posts, an upstairs with half its boards down, and a roof that's only rafters. You can run through it, stand on the boards, and shoot between the studs. */
export function halfHouse(k: Kit, x0: number, z0: number, y: number, tint: number) {
  const x1 = x0 + 10, z1 = z0 + 7, up = y + 2.9, eave = up + 2.5, ridge = eave + 2.2, wood = paint("woodLight", 0xe8c898), zm = (z0 + z1) / 2, box = (x: number, h0: number, z: number, w: number, h: number, d: number) => k.box("woodLight", x, h0, z, w, h, d, { bevel: 0, tint: wood.tint });
  k.slab("blocks", x0 - 0.2, x1 + 0.2, y - 1.2, y, z0 - 0.2, z1 + 0.2, { bevel: 0.02, tint: 0xc8c4bc });
  // the frame. Studs are close together in the corners and open in the middle of each side, which is the way through
  for (const x of [x0, x0 + 3.3, x0 + 6.7, x1]) for (const z of [z0, z1]) box(x, y, z, 0.18, eave - y, 0.18); for (const x of [x0, x1]) box(x, y, zm, 0.18, ridge - y - 0.2, 0.18);
  for (const z of [z0, z1]) for (const h of [up - 0.2, eave - 0.1]) box((x0 + x1) / 2, h, z, 10.2, 0.2, 0.2); for (const x of [x0, x1]) for (const h of [up - 0.2, eave - 0.1]) box(x, h, zm, 0.2, 0.2, 7);
  for (const [x, z] of [[x0 + 0.7, z0], [x0 + 1.4, z0], [x0 + 2.1, z0], [x0 + 7.4, z0], [x0 + 8.1, z0], [x0 + 0.7, z1], [x0 + 1.4, z1], [x0 + 8.6, z1], [x0 + 9.2, z1]] as const) k.box("woodLight", x, y, z, 0.1, up - y - 0.2, 0.12, { bevel: 0, tint: 0xf0d4a8, solid: false });
  // boards on two corners already, with the paint on one of them
  k.slab("siding", x0 - 0.12, x0 + 2.4, y, up, z0 - 0.14, z0 - 0.08, { bevel: 0, tint }); k.slab("siding", x1 + 0.08, x1 + 0.14, y, eave - 0.6, z0 - 0.1, z0 + 2.6, { bevel: 0, tint: 0xe8c898 }); k.slab("siding", x0 - 0.14, x0 - 0.08, up, eave, zm, z1 + 0.1, { bevel: 0, tint: 0xe8c898 });
  // upstairs: joists all the way, boards over the west half
  for (let x = x0 + 0.6; x < x1; x += 0.6) k.box("woodLight", x, up - 0.2, zm, 0.08, 0.18, 6.9, { bevel: 0, solid: false, tint: wood.tint }); landing(k, x0 + 0.1, x0 + 6.2, up, z0 + 0.1, z1 - 0.1, { kind: "wood", rails: [] }); k.slab("wood", x0 + 6.2, x1, up - 0.02, up + 0.04, z0 + 0.3, z0 + 1.7, { bevel: 0, tint: 0xd0b088 });
  stairs(k, x0 + 6.2 + 2.9 * 1.42, y, z1 - 1.5, "x-", 1.5, 2.9, { kind: "open", rails: [], m: wood }); rail(k, [x0 + 6.2, up, z0 + 1.8], [x0 + 6.2, up, z1 - 2.4], "wood", 0xe8c898);
  k.box("woodLight", x0 + 2.4, up, z0 + 0.5, 2.2, 1.05, 0.7, { bevel: 0.02, tint: 0xf0d4a8 }); k.box("woodLight", x0 + 1, up, z1 - 1.1, 1, 1, 1, { bevel: 0.02, tint: 0xd8b888 });
  // the roof, so far
  box((x0 + x1) / 2, ridge - 0.22, zm, 10.6, 0.22, 0.12); for (let x = x0; x <= x1 + 0.1; x += 1.25) for (const e of [-1, 1]) beam(k, wood, [x, ridge, zm], [x, eave - 0.2, zm + e * 3.85], 0.08, 0.18); for (let i = 0; i < 4; i++) for (const e of [-1, 1]) { const t = 0.12 + i * 0.1; k.box("wood", x0 + 1.9, ridge - 2.2 * (1 - t) * 1 + 0.05, zm + e * 3.5 * (1 - t), 4.2, 0.04, 0.3, { bevel: 0, solid: false, tint: 0xd8b888 }); }
  // the scaffold in front, a branch on the ridge for luck, and what's left to use
  for (const x of [x0 + 3, x0 + 6, x0 + 9]) for (const z of [z0 - 0.35, z0 - 1.5]) pole(k, paint("plating", 0xc0c8cc), [x, y - 1, z], [x, up + 1.1, z], 0.035, false, 6); landing(k, x0 + 2.9, x0 + 9.1, up, z0 - 1.55, z0 - 0.1, { kind: "steel", rails: ["z0"] });
  const f: Face = { k, side: "z-", at: z0 }; on(f, "cloth", x0 + 4.9, up + 0.1, 1.62, 3.4, 0.9, 0.02, { tint: 0x3f8ac8 }); clump(k, [x1, ridge - 0.1, zm], "birch", 0.8); pallet(k, [x0 + 4.4, y, z0 + 2], 0.1, { n: 6 });
}
