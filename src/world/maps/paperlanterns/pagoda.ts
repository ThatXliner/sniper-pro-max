/** The pagoda in the middle. The street runs under it, a gallery goes round it, and you can come out onto its tiles higher up. The same from both sides, so it's drawn once. */
import type { Kit } from "../../kit";
import { around, beam, on, paint, pole, sign, solid, type Dir, type Face, type Rect, type V3 } from "../../parts/forms";
import { instead, seen } from "../../parts/hand";
import { rail, stairs, takeoff } from "../../parts/ways";
import { drum, shut, trestle } from "./craft";
import { LACQUER, lantern, skirt } from "./festival";
import { bench, mats, niche, screens } from "./shrine";

export const GALLERY = 4.4, LOFT = 8, HALF = 6.2;
const RED = paint("wood", 0xd8503c), TILES = paint("slate", 0x9fb4b4), CORE = 3.9, NECK = 3.4;

/** Never four corners in one place: that's bad luck. */
const MATS = [[0, 0, 1], [1, 0, 0], [3, 0, 0], [1, 1, 0], [3, 1, 1], [4, 1, 1], [0, 2, 1], [1, 2, 0], [1, 3, 0], [3, 3, 0], [0, 4, 0], [2, 4, 1], [3, 4, 0], [0, 5, 0], [3, 5, 0]] as const;
export function pagoda(k: Kit) {
  // two stone piers with the street between them
  for (const s of [-1, 1]) {
    const [a, b] = [Math.min(s * 2.7, s * 5.6), Math.max(s * 2.7, s * 5.6)]; k.slab("castle", a, b, -0.3, 3.86, -5.6, 5.6, { bevel: 0, tint: 0xd8d8d0 }); k.slab("blocks", a - 0.12, b + 0.12, -0.3, 0.36, -5.72, 5.72, { bevel: 0.05, tint: 0xc8c4bc }); k.slab("blocks", a - 0.1, b + 0.1, 3.62, 3.88, -5.7, 5.7, { bevel: 0.04, tint: 0xd8d0c4 });
    // a niche on each end, with somebody's candles in it
    for (const e of [-1, 1]) { const x = s * 4.15, z = e * 5.6; instead(k, () => { k.box("blocks", x, 0.9, z, 1.5, 1.9, 0.24, { solid: false, tint: 0xe0d8cc }); k.box("winDim", x, 1.05, z + e * 0.08, 1.1, 1.5, 0.12, { solid: false, bevel: 0 }); k.box("castle", x, 1.05, z + e * 0.13, 0.34, 0.8, 0.12, { solid: false, tint: 0x9a948c }); k.cyl("castle", x, 1.85, z + e * 0.13, 0.17, 0.13, 0.28, 8, { solid: false, tint: 0x9a948c }); }, (g) => niche(g, x, z, e > 0 ? "z+" : "z-")); k.lamp([x, 1.9, z + e * 1.6], 0xff9a50, 9, 7); }
  }
  for (let z = -5; z <= 5; z += 2.5) { k.slab("wood", -2.72, 2.72, 3.5, 3.86, z - 0.16, z + 0.16, { solid: false, bevel: 0.02, tint: LACQUER }); for (const e of [-1, 1]) beam(k, RED, [e * 2.7, 2.7, z], [e * 1.7, 3.55, z], 0.14, 0.18); } for (const z of [-3.75, 0, 3.75]) lantern(k, [0, 3.86, z], 0.4, "warm", 16);

  // the gallery
  k.slab("woodLight", -HALF, HALF, GALLERY - 0.12, GALLERY, -HALF, HALF, { bevel: 0, tint: 0xd8b89c }); k.slab("wood", -HALF + 0.1, HALF - 0.1, GALLERY - 0.55, GALLERY - 0.12, -HALF + 0.1, HALF - 0.1, { bevel: 0, tint: 0xa84a38 }); k.slab("wood", -HALF - 0.05, HALF + 0.05, GALLERY - 0.3, GALLERY - 0.1, -HALF - 0.05, HALF + 0.05, { solid: false, bevel: 0.03, tint: LACQUER });
  const y = GALLERY, e = HALF - 0.08, gap = (p: V3, q: V3) => rail(k, p, q, "wood", LACQUER, 0.95);
  for (const s of [-1, 1]) { gap([-s * e, y, s * e], [-s * 5.9, y, s * e]); gap([-s * 4.1, y, s * e], [s * 4.06, y, s * e]); gap([s * 5.94, y, s * e], [s * e, y, s * e]); gap([s * e, y, s * e], [s * e, y, s * 0.8]); gap([s * e, y, -s * 1], [s * e, y, -s * e]); takeoff(k, [-s * 5.8, s * HALF], [-s * 4.2, s * HALF], y); for (const x of [-e, -4.0, 4.0, e]) k.box("wood", x, y, s * e, 0.16, 2.35, 0.16, { tint: LACQUER }); }
  // up from the square on both sides
  for (const s of [-1, 1] as const) { stairs(k, s * 7.1, 0, s * 7.05, s > 0 ? "z-" : "z+", 1.6, GALLERY, { rails: [1, -1], rail: "wood", m: paint("blocks", 0xd8d4cc) }); const [a, b] = [Math.min(s * HALF, s * 7.95), Math.max(s * HALF, s * 7.95)], [c, d] = [Math.min(s * 0.8, -s * 1), Math.max(s * 0.8, -s * 1)]; k.slab("blocks", a, b, 0, y - 0.02, c, d, { bevel: 0, tint: 0xd8d4cc }); rail(k, [s * 7.9, y, s * 0.8], [s * 7.9, y, -s * 0.96], "wood", LACQUER); rail(k, [s * HALF, y, -s * 0.96], [s * 7.9, y, -s * 0.96], "wood", LACQUER); }

  // the storeys: plaster between red posts, paper windows lit from behind, and a skirt of tiles over each
  const plank = (h: number, top: number, holes: Rect[] = []) => { for (const [a, b, c, d] of around([-h, h, -h, h], holes)) k.slab("woodLight", a, b, top - 0.16, top, c, d, { bevel: 0, tint: 0xd8b89c }); };
  storey(k, CORE, GALLERY, 3.2, { "z+": [0.6, 2], "z-": [-0.6, 2], "x+": [2.9, 1.3], "x-": [-2.9, 1.3] }); storey(k, NECK, LOFT, 3.0, { "z+": [0.8, 1.5], "z-": [-0.4, 1.5], "x+": [-0.6, 1.5], "x-": [2.2, 1.4] }); storey(k, 2.7, 11, 2.6, {});
  stairs(k, -2.4, GALLERY, 2.72, "z-", 1.4, LOFT - GALLERY, { run: 4.75, kind: "open", hideStringerEnd: true, rails: [1], rail: "wood", m: paint("woodLight", 0xd8b89c) }); k.slab("wood", -CORE + 0.24, -3.11, GALLERY, LOFT - 0.16, -2, 2.75, { bevel: 0, tint: 0xb89078 });
  plank(CORE, LOFT, [[-3.12, -1.68, -2.03, 1.1]]); rail(k, [-1.64, LOFT, 1.12], [-1.64, LOFT, -1.95], "wood", LACQUER); rail(k, [-3.1, LOFT, 1.14], [-1.64, LOFT, 1.14], "wood", LACQUER);
  k.slab("wood", -2.6, 2.6, 11, 13.6, -2.6, 2.6, { bevel: 0, tint: 0x6a4438 }); plank(NECK, 11.1);
  skirt(k, 0, 0, NECK, 6.6, LOFT, 6.78, TILES, { under: 0.56 }); skirt(k, 0, 0, 2.7, 5.5, 11.3, 10.25, TILES); skirt(k, 0, 0, 0, 4.7, 15.6, 13.6, TILES, { lift: 0.6 });
  // nothing to climb into between the top ceiling and the tiles
  shut(k, () => { const c = (h: number, y: number): V3[] => [[-h, y, -h], [h, y, -h], [h, y, h], [-h, y, h]], lo = c(2.72, 13.58), hi = c(2.72, 14.32), tip: V3 = [0, 15.46, 0]; solid(k, TILES, [lo, ...lo.flatMap((p, i) => { const j = (i + 1) % 4; return [[p, lo[j]!, hi[j]!, hi[i]!], [hi[i]!, hi[j]!, tip]]; })]); for (const y of [13.64, 14.05, 14.5, 14.9]) { const h = Math.min(2.7, (15.2 - y) / 0.42); k.slab("slate", -h, h, y, y + 0.25, -h, h, { bevel: 0 }); } });
  k.cyl("enamel", 0, 15.4, 0, 0.5, 0.3, 0.4, 12, { tint: 0xb89a50 }); pole(k, paint("enamel", 0xb89a50), [0, 15.7, 0], [0, 19.4, 0], 0.07); for (let i = 0; i < 6; i++) k.cyl("enamel", 0, 16.2 + i * 0.42, 0, 0.36 - i * 0.035, 0.36 - i * 0.035, 0.07, 12, { solid: false, tint: 0xc8a858 }); k.dome("enamel", 0, 19.2, 0, 0.16, 1.6, 0xc8a858, false);
  // a room with a drum in it, and a loft with a lamp
  instead(k, () => { k.cyl("wood", 2.6, GALLERY + 0.45, -2.4, 0.6, 0.6, 1.3, 16, { yaw: 0.6, pitch: 0.001, tint: 0xa84a34 }); k.cyl("cloth", 2.6, GALLERY + 1.74, -2.4, 0.63, 0.63, 0.07, 16, { solid: false, tint: 0xf0e0c0 }); k.box("wood", 2.6, GALLERY, -2.4, 1, 0.46, 1, { tint: 0x7a5444 }); }, (g) => { const p: V3 = [2.6, GALLERY + 1.12, -2.4]; drum(g, p, 0.56, 1.15, 0.8); trestle(g, p, 0.56, 1.15, 0.8, GALLERY, 0x6a4034); });
  seen(k, (g) => { mats(g, -1.35, GALLERY, -2.7, MATS); bench(g, 2.72, LOFT, 1.9, 1.7); }); k.lamp([0.6, GALLERY + 2, 0], 0xffb870, 26, 9); lantern(k, [0.6, LOFT - 0.2, 0], 0.36, "warm"); k.lamp([0.6, LOFT + 1.7, 0], 0xffb870, 20, 8); lantern(k, [0.6, 10.9, 0], 0.34, "warm");
  for (const [h, y, r] of [[6.5, 7.1, 0.3], [5.4, 10.6, 0.26], [4.6, 14, 0.24]] as const) for (const x of [-1, 1]) for (const z of [-1, 1]) lantern(k, [x * h, y - 0.25, z * h], r, "warm", y < 8 ? 12 : 5); for (const s of [-1, 1]) for (const x of [-1, 1]) lantern(k, [x * 2.4, 6.55, s * 6.45], 0.24, "warm", 0);
}
/** One storey's walls, `h` out from the middle. `holes` says where the way through each side is, and how wide. */
function storey(k: Kit, h: number, y: number, high: number, holes: Partial<Record<Dir, [at: number, w: number]>>) {
  const T = 0.24, wall = paint("limewash", 0xffe6c8); for (const side of ["x-", "x+", "z-", "z+"] as const) {
    const X = side[0] === "x", g = holes[side], f: Face = { k, side, at: sign(side) * h }, a = X ? h - T : h; k.wall(wall.surf, X ? "z" : "x", sign(side) * (h - T / 2), -a, a, y, y + high, T, g ? [{ at: g[0], w: g[1], h: 2.3 }] : [], { tint: wall.tint });
    for (const u of [-h + 0.1, h - 0.1]) on(f, "wood", u, y, 0.02, 0.24, high, 0.12, { tint: LACQUER }); for (const q of [0, 0.86, 2.3, high - 0.2]) for (const [p, r] of g && q < 2.2 ? [[-h, g[0] - g[1] / 2], [g[0] + g[1] / 2, h]] as const : [[-h, h]] as const) on(f, "wood", (p + r) / 2, y + q, 0.03, r - p, 0.14, 0.1, { tint: LACQUER, draw: { min: [0, -0.006, 0], max: [0, 0.012, 0] } });
    if (g) for (const e of [-1, 1]) { on(f, "wood", g[0] + e * (g[1] / 2 + 0.05), y, -T / 2, 0.12, 2.3, T + 0.12, { tint: LACQUER }); }
    instead(k, () => {
      const n = Math.round((h * 2 - 0.4) / 1.15), w = (h * 2 - 0.4) / n; for (let i = 0; i < n; i++) { const u = -h + 0.2 + w * (i + 0.5); if (g && Math.abs(u - g[0]) < (g[1] + w) / 2) continue; on(f, i % 2 ? "winDim" : "winWarm", u, y + 1.04, 0.01, w - 0.24, 1.2, 0.03); for (const e of [-0.25, 0, 0.25]) on(f, "wood", u + e * w, y + 1.02, 0.035, 0.035, 1.24, 0.03, { tint: 0x7a3428 }); for (const q of [1.4, 1.8]) on(f, "wood", u, y + q, 0.035, w - 0.2, 0.035, 0.03, { tint: 0x7a3428 }); }
    }, (q) => screens(q, { ...f, k: q }, side, h, y, T, g, Boolean(g) && !(side === "x-" && y === GALLERY)));
  }
}
