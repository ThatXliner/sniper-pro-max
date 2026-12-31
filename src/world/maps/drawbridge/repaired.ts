import type { Kit } from "../../kit";
import { building, STYLES, type Built } from "../../parts/buildings";
import { beam, paint, prism } from "../../parts/forms";
import { item } from "../../parts/inside";
import { lowWall } from "../../parts/masonry";
import { landing, stairs, wallLamp } from "../../parts/ways";
import { banner, hanging } from "./stone";

/*
 * What the two ruins in the field come to once they've been repaired. They stand on the same ground as what's left of them, with doors in the same places, and in every place a run goes through.
 */
const GOLD = [0xc08a2e, 0xf0e0c0, 0xc08a2e], OAK = paint("woodLight", 0xc49c78), FIELD = paint("rubbleWall", 0xf4ece0), CHAPEL = paint("rubbleWall", 0xf8f0e4), THATCH = paint("thatch"), CAP = 0xe4dcd0;

/** The farm as a small fort: walls you can shoot over from a step, three gaps to board up and a roof in the corner. */
export function wholeFarm(k: Kit) {
  const y = 0.02, T = 0.6, high = 2.75, x0 = -20, x1 = -11, z0 = -48.4, z1 = -41, step = 1.6;
  k.wall(FIELD.surf, "x", z0, x0 - 0.3, x1 + 0.3, y - 0.4, high, T, [{ at: -15.6, w: 1.5, h: 2.2, sill: 0.4 }, { at: -13, w: 1, h: 1, sill: 1.6 }], { tint: FIELD.tint }); k.wall(FIELD.surf, "x", z1, x0 - 0.3, x1 + 0.3, y - 0.4, high, T, [{ at: -13, w: 1.6, h: 2.2, sill: 0.4 }], { tint: FIELD.tint });
  k.wall(FIELD.surf, "z", x0, z0 + 0.3, z1 - 0.3, y - 0.4, high, T, [{ at: -44.6, w: 1.1, h: 1, sill: 1.6 }], { tint: FIELD.tint }); k.wall(FIELD.surf, "z", x1, z0 + 0.3, z1 - 0.3, y - 0.4, high, T, [{ at: -45, w: 1.8, h: 2, sill: 0.4 }], { tint: FIELD.tint });
  for (const z of [z0, z1]) k.slab("blocks", x0 - 0.36, x1 + 0.36, high, high + 0.1, z - 0.36, z + 0.36, { tint: CAP, bevel: 0.03 }); for (const x of [x0, x1]) k.slab("blocks", x - 0.36, x + 0.36, high, high + 0.1, z0 + 0.36, z1 - 0.36, { tint: CAP, bevel: 0.03 });
  for (const [x, z, w, h, X] of [[-15.6, z0, 1.5, 2.2, true], [-13, z1, 1.6, 2.2, true], [x1, -45, 1.8, 2, false]] as const) k.box("wood", x, y + h - 0.02, z, X ? w + 0.7 : T + 0.12, 0.24, X ? T + 0.12 : w + 0.7, { tint: 0xa88868, bevel: 0.02 });
  // the step behind the front, wide enough for a gun, and the stair to it
  landing(k, x0 + 0.3, -16.6, step, z0 + 0.3, -46.2, { kind: "wood", legs: y, rails: ["x1"], rail: "wood" }); stairs(k, -18.9, y, -46.2 + step * 1.42, "z-", 1.4, step - y, { kind: "open", m: paint("woodLight", 0xd8b890), run: step * 1.42, hideStringerEnd: true });
  // a thatched roof over the corner away from them
  const a = x0 + 0.3, b = -15.4, back = z1 - 0.3, front = -43.4; for (const x of [a + 0.12, b - 0.12]) k.box("woodLight", x, y, front + 0.1, 0.18, 2.62, 0.18, { tint: 0xc49c78, bevel: 0.02 }); beam(k, OAK, [a, 2.6, front + 0.1], [b, 2.6, front + 0.1], 0.16, 0.2);
  prism(k, THATCH, "x", a, b + 0.25, [[z1 + 0.42, 3.75], [front - 0.3, 2.62], [front - 0.3, 2.84], [z1 + 0.42, 3.99]]); for (const x of [a + 0.12, b - 0.12]) beam(k, OAK, [x, 2.72, front + 0.1], [x, 3.55, z1], 0.14, 0.16); k.slab(FIELD.surf, a, b, high + 0.1, 3.5, z1 - 0.2, z1 + 0.2, { tint: FIELD.tint, bevel: 0 });
  item(k, "hay", -16.7, y, back, Math.PI); k.prop("wooden_crate_02", -11.9, y, -47.4, 0.3); k.prop("wooden_crate_02", -11.9, y + 0.45, -47.4, 0.7);
  for (const [p, q] of [[[x0 - 0.3, -46.6], [-25, -45.4]], [[x1 + 0.3, -46.9], [-6.4, -46.1]]] as [[number, number], [number, number]][]) lowWall(k, p, q, -0.35, 1.35, FIELD);
  banner(k, [x1 - 0.1, high + 0.1, z0 + 0.1], GOLD, 2.8); wallLamp({ k, side: "z-", at: back }, -14.6, 2.2, 8);
}

/** The chapel with its nave built up again and a roof on that, and the tower that was always there with new colours on it. */
export function wholeChurch(k: Kit, steeple: (k: Kit, y: number) => Built): Built {
  const y = 1.1, tower = steeple(k, y);
  building(k, { x0: 23.4, x1: 34.48, z0: -56.6, z1: -50.4, y, floors: 1, ridge: "x", style: { ...STYLES.castle, inner: paint("limewash", 0xf0ece4), storey: 4.4, thick: 0.45, wall: CHAPEL, quoins: true, bands: false, window: { ...STYLES.castle.window, w: 0.8, h: 2, sill: 1.5, every: 2.8 }, roof: { kind: "gable", m: paint("roof"), pitch: 0.75, over: 0.3, open: true } }, doors: [["x-", -53.5, 0, { w: 1.8 }], ["z+", 28.6, 0, { w: 1.7, h: 2.5 }], ["x+", -53, 0, { w: 1.5, h: 2.8, bare: true }]], blank: ["x+"], dress: [null] });
  for (const x of [26.4, 28.8]) for (const z of [-55.2, -51.8]) k.box("wood", x, y + 0.02, z, 0.4, 0.46, 1.5, { tint: 0xa88868 });
  banner(k, [40.9, y + 9.9, -51], GOLD, 4); hanging({ k, side: "z+", at: -50 }, 40.4, 10.2, 1.2, 4.2, GOLD); wallLamp({ k, side: "z+", at: -50 }, 36.4, y + 2.7, 10); k.lamp([29, y + 3.4, -53.5], 0xffe2c0, 16, 11);
  return tower;
}
