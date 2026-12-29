import type { Kit } from "../../kit";

import { paint, solid, type Dir, type Face, type V3 } from "../../parts/forms";

import { limb, loft, placed } from "../../parts/mesh";
import { backline } from "./stage";
import { boxTruck, bus, car, van } from "./parked";
import { barriers, bench, lampPost, level, stall, umbrella } from "../../parts/yard";
import { bay, falseFront } from "./fronts";
import { ball, balloons, bunting, KERB, litter, name, plan, tower } from "./kit";
import { ghost, later, over, without } from "./layers";
import { hydrant } from "./machines";
import { lathe } from "./soft";
import { at, redrawn } from "./things";

const flat = { solid: false, bevel: 0 } as const, WHITE = 0xe8e4dc, YELLOW = 0xe8b83c;

/** The blocks' pavements, as x0, x1, z0, z1. The rest is road. */
const BLOCKS = [[8, 80, 0, 41], [-80, -8, 0, 41], [8, 80, 51, 113], [-80, -8, 51, 113]] as const;
export function street(k: Kit) {
  k.slab("tarmac", -93, 93, -0.6, 0, 0, 130, { bevel: 0, tint: 0xfffaf4 });
  for (const [a, b, c, d] of BLOCKS) { { k.slab("limewash", a, b, -0.3, KERB, c, d, { bevel: 0, tint: 0xb8b0a6 }); for (let z = Math.ceil(c / 4) * 4; z < d; z += 4) k.slab("limewash", a, b, KERB, KERB + 0.004, z - 0.02, z + 0.02, { ...flat, tint: 0x807870 }); for (let x = a + 3; x < b; x += 4) k.slab("limewash", x - 0.02, x + 0.02, KERB, KERB + 0.004, c, d, { ...flat, tint: 0x807870 }); }; for (const x of [a, b]) k.box("concrete", x, 0, (c + d) / 2, 0.26, KERB + 0.012, d - c + 0.26, { ...flat, tint: 0xd8d4cc }); for (const z of c ? [c, d] : [d]) k.box("concrete", (a + b) / 2, 0, z, b - a, KERB + 0.012, 0.26, { ...flat, tint: 0xd8d4cc }); }
  for (const s of [-1, 1]) k.slab("limewash", Math.min(s * 90, s * 93), Math.max(s * 90, s * 93), -0.3, KERB, 0, 130, { bevel: 0, tint: 0xb8b0a6 }); k.slab("limewash", -90, 90, -0.3, KERB, 126, 130, { bevel: 0, tint: 0xb8b0a6 });
  marks(k); without(k, () => edges(k), () => over); party(k); parked(k);
}
function marks(k: Kit) {
  const z = (x: number, a: number, b: number, w = 0.15, tint = WHITE) => k.slab("limewash", x - w / 2, x + w / 2, 0, 0.011, a, b, { ...flat, tint }), x = (y: number, a: number, b: number, w = 0.15, tint = WHITE) => k.slab("limewash", a, b, 0, 0.011, y - w / 2, y + w / 2, { ...flat, tint });
  for (const [a, b] of [[0, 38], [54, 110]] as const) { for (const e of [-0.16, 0.16]) z(e, a, b, 0.12, YELLOW); for (let u = a + 1; u < b - 2; u += 6) for (const e of [-4, 4]) z(e, u, u + 2.4, 0.13); } for (const s of [-1, 1]) { x(46, Math.min(s * 11, s * 77), Math.max(s * 11, s * 77), 0.13, YELLOW); x(119.5, Math.min(s * 11, s * 90), Math.max(s * 11, s * 90), 0.13, YELLOW); for (const [a, b] of [[0, 38], [54, 110]] as const) z(s * 85, a, b, 0.13, YELLOW); }
  // zebras
  for (const c of [39.6, 52.4, 114.4]) for (let u = -7.2; u < 7.5; u += 1.2) z(u, c - 1.2, c + 1.2, 0.55); for (const s of [-1, 1]) for (let u = 42; u < 51; u += 1.2) { x(u, Math.min(s * 9.4, s * 11.8), Math.max(s * 9.4, s * 11.8), 0.55); x(u, Math.min(s * 76.6, s * 79), Math.max(s * 76.6, s * 79), 0.55); }
  for (const [a, b] of [[3, 60], [-5, 98], [-60, 46], [60, 119]] as const) { k.cyl("plating", a, -0.01, b, 0.42, 0.42, 0.025, 14, { solid: false, tint: 0x6a6668 }); }
}
/** A steep slate lid with a flat top, for houses seen from the street alone. */
function mansard(k: Kit, r: { x0: number; x1: number; z0: number; z1: number }, y: number) {
  const q = (o: number, h: number): V3[] => [[r.x0 + o, h, r.z0 + o], [r.x1 - o, h, r.z0 + o], [r.x1 - o, h, r.z1 - o], [r.x0 + o, h, r.z1 - o]], a = q(-0.35, y), b = q(1.7, y + 3.2), m = paint("slate", 0xc0c8cc); solid(k, m, [a, b, ...[0, 1, 2, 3].map((i) => [a[i]!, a[(i + 1) % 4]!, b[(i + 1) % 4]!, b[i]!])]); k.slab("zinc", r.x0 + 1.55, r.x1 - 1.55, y + 3.15, y + 3.32, r.z0 + 1.55, r.z1 - 1.55, { ...flat, tint: 0xa8b0ac });
}
/** The other side of the streets round the edge. Nobody crosses to it, so it's only fronts and outlines, and no two of those alike next to each other. */
function edges(k: Kit) {
  const P = [paint("tanBrick"), paint("limewash", 0xf4e8d4), paint("oldBrick"), paint("ochre", 0xf0e0cc), paint("rosePlaster", 0xf4e4dc), paint("concrete", 0xf0e8e0), paint("oldBrick", 0xe8d8d0)], S = ["brick", "bands", "arch", "loft", "piers"] as const, trim = paint("limewash", 0xf0e8d8); let i = plan.by(0, 3);
  const one = (r: { x0: number; x1: number; z0: number; z1: number }, side: Dir, a: number, b: number) => {
    const blind = (["x-", "x+", "z-", "z+"] as const).filter((d) => d !== side), wall = P[i % 7]!, skin = S[i % 5]!, X = side[0] === "x", high = Math.min(k.pick([9.5, 12, 15, 18, 23, 29]), b - a < 14 ? 15 : 99), step = high > 17 && skin !== "bands" ? high * 0.68 : high, cx = (r.x0 + r.x1) / 2, cz = (r.z0 + r.z1) / 2, W = r.x1 - r.x0, D = r.z1 - r.z0, lid = (y: number, w: number, d: number) => k.box("concrete", cx, y - 0.3, cz, w + 0.6, 0.5, d + 0.6, { ...flat, tint: 0xd8d0c4 }), f: Face = { k, side, at: X ? (side === "x-" ? r.x0 : r.x1) : r.z0 };
    tower(k, { ...r, high: step, skin, wall, shops: [side], blind, roof: false, names: false }); if (step < high) { const e = X ? { x0: r.x0 + 2.4, x1: r.x1 - 2.4, z0: r.z0 + 2.6, z1: r.z1 - 2.6 } : { x0: r.x0 + 2.6, x1: r.x1 - 2.6, z0: r.z0 + 2.4, z1: r.z1 - 2.4 }; lid(step, W, D); tower(k, { ...e, y0: step, high: high - step, skin, wall, blind, roof: false }); lid(high, W - 5, D - 5); }
    else if (i % 3 === 0) mansard(k, r, high - 0.26); else { lid(high, W, D); if (i % 3 === 1 && skin !== "bands") falseFront(f, a + 2.4, b - 2.4, high, k.pick(["steps", "gable", "round"]), wall, trim, 3.2); }
    if (high > 12 && i % 2) { const x = X ? cx : cx + W * 0.2, z = X ? cz + D * 0.15 : cz; k.box("enamel", x, high, z, 2.4, 2.2, 2.4, { ...flat, tint: 0x4a4440 }); ghost(k, () => { k.cyl("wood", x, high + 2.2, z, 1.8, 1.7, 2.8, 14, { solid: false, tint: 0xb09078 }); k.cyl("zinc", x, high + 5, z, 1.95, 0.1, 1, 14, { solid: false, tint: 0x9a9890 }); }); later(k, () => { lathe(k, "wood", [x, high + 2.2, z], [[1.8, 0], [1.7, 2.8]], 14, 0xb09078); lathe(k, "zinc", [x, high + 5, z], [[1.7, 0], [1.95, 0], [0.001, 1.05]], 14, 0x9a9890); }); } else if (high > 17) k.box("panel", cx, high, cz, 4, 2.4, 4, { ...flat, tint: 0xc8ccc8 });
    if (skin === "arch" || skin === "brick") bay(f, a + 2.6, 4.7, Math.max(1, Math.floor((step - 6.5) / 3.4)), 3.4, wall, trim); i++;
  };
  for (const s of [-1, 1] as const) for (let z = 0.4; z < 128; ) { const e = Math.min(z + k.rand(12, 21), 129); if (e - z < 6) break; one({ x0: s > 0 ? 93 : -107, x1: s > 0 ? 107 : -93, z0: z, z1: e - 0.3 }, s > 0 ? "x-" : "x+", z, e - 0.3); z = e; }
  for (let x = -90; x < 90; ) { const e = Math.min(x + k.rand(13, 23), 92); if (e - x < 6) break; one({ x0: x, x1: e - 0.3, z0: 130, z1: 144 }, "z-", x, e - 0.3); x = e; }
}
function party(k: Kit) {
  // flags over the avenue, low enough to be in every picture and high enough to run under
  for (const [w, a, e, b] of [[-14, 18, 12.6, 20], [-14, 32.4, 12.6, 34], [-14, 60, 14, 58], [-14, 73, 14, 74.6], [-10.6, 84, 14, 86], [-10.6, 91.6, 14, 92.6], [-13.8, 107.6, 14, 110]] as const) bunting(k, [w, 7.3 + (a % 3) * 0.2, a], [e, 7.2 + (b % 4) * 0.2, b], 1.5); bunting(k, [-14, 7, 33.8], [14, 8, 56.2], 1.6); for (const z of [20, 34]) { k.cyl("enamel", 12.6, KERB, z, 0.08, 0.06, 7.8, 8, { tint: plan.by(0x3a4a48, 0x5a3a34) }); k.box("concrete", 12.6, KERB, z, 0.7, 0.35, 0.7, { bevel: 0, tint: 0xd8d0c4 }); }
  // stalls either side of the road, never two in line
  const S: [number, number, number, "pots" | "cloth"][] = [[-6.6, 25, 1.57, "pots"], [5.6, 30.6, -1.57, "cloth"], [6.2, 72.6, -1.57, "pots"], [-6.4, 86, 1.57, "cloth"], [5.8, 99, -1.57, "cloth"]]; for (const [x, z, y, wares] of S) stall(k, [x, 0, z], y, { wares }); balloons(k, [-6.6, 1.2, 26.6], 5); balloons(k, [5.8, 1.2, 100.6], 6); balloons(k, [6.2, 1.2, 74], 4);
  // the band's float, and the one that broke down
  float(k, -2.2, 61.4, plan.by(0xe0483a, 0x3a90a8), true); float(k, 2.4, 92.6, plan.by(0xf0c040, 0xe88ab0), false);
  bus(k, [2.8, 0, 112.6], 1.5, { tint: plan.by(0xb03a30, 0x2f6a8a) }); boxTruck(k, [5.4, 0, 53.4], 0.06, { open: true, tint: plan.by(0x3a7a8a, 0xd8a040) }); 
  for (const [x, z, y] of [[-5.4, 71, 0.3], [-3.2, 100.6, 1.2], [6.4, 84, 0], [-6.2, 33.6, 1.5]] as const) k.prop("wooden_picnic_table", x, 0, z, y); umbrella(k, [-5.4, 0, 73.2]); umbrella(k, [6.4, 0, 86.6]); for (const [x, z] of [[-4.6, 74.2], [5.6, 87.4], [-2, 46.4], [1.2, 80.6], [-6.8, 102.6], [3.4, 26]] as const) k.prop("plastic_monobloc_chair_01", x, 0, z, x * z);
  barriers(k, level(0), [[-7.6, 108.4], [-1.6, 108.4]], "striped"); barriers(k, level(0), [[14, 43.4], [14, 49.4]], "striped"); barriers(k, level(0), [[-14, 42.6], [-14, 48.6]], "striped"); barriers(k, level(0), [[-3.6, 44.6], [2.4, 44.6]], "plastic");
  litter(k, -7.5, 7.5, 5, 112, 380); litter(k, -40, 40, 42, 50, 120); for (const [x, z] of [[9.2, 62], [-9.4, 78], [9.6, 90], [-9.2, 30.6], [9.4, 24], [-30, 40]] as const) { k.prop("metal_trash_can", x, KERB, z, x); k.prop("trashbag", x + 0.5, KERB, z + 0.5, z); k.prop("trashbag", x - 0.1, KERB, z + 0.8, x); }
  for (const [x, z, y] of [[9, 28, -1.57], [9, 60, -1.57], [9, 82, -1.57], [9, 104, -1.57], [-9, 18, 1.57], [-9, 70, 1.57], [-9, 94, 1.57], [82 - 3, 20, 1.57], [79, 66, 1.57], [79, 98, 1.57], [-79, 30, -1.57], [-79, 76, -1.57], [-79, 106, -1.57], [30, 40, 0], [60, 40, 0], [-50, 40, 0], [40, 112, 0], [-30, 112, 0], [-66, 112, 0]] as const) (Math.abs(x) < 10 ? lampPost : sideLamp)(k, [x, KERB, z], y, { tint: plan.by(0x3a4a48, 0x5a3a34) });
  for (const [x, z, y] of [[10.4, 78, -1.57], [-10.4, 62, 1.57], [-10.4, 104, 1.57], [22, 40, 0], [-64, 40, 0]] as const) bench(k, [x, KERB, z], y); for (const [x, z] of [[9.4, 70], [-9.4, 90], [9.4, 95.4], [-9.4, 56], [-9.4, 35]] as const) { k.box("concrete", x, KERB, z, 1.2, 0.62, 1.2, { tint: 0xd8d0c4 }); k.box("soil", x, KERB + 0.6, z, 1, 0.04, 1, flat); k.prop("potted_plant_02", x, KERB + 0.5, z, x + z, 1.7); }
  // hydrants, post boxes, a box office
  for (const [x, z, y] of [[8.7, 68, -Math.PI / 2], [-8.7, 82, Math.PI / 2], [81.2 - 2, 90, Math.PI / 2], [-36, 51.6, Math.PI]] as const) { redrawn(k, () => { k.cyl("paint", x, KERB, z, 0.14, 0.12, 0.62, 10, { tint: 0xd84a34 }); k.dome("paint", x, KERB + 0.62, z, 0.14, 0.8, 0xd84a34, false); k.box("paint", x, KERB + 0.4, z, 0.44, 0.12, 0.12, { solid: false, tint: 0xd84a34 }); }, () => at(k, x, KERB, z, y, (k) => hydrant(k, 0xd84a34))); }
}
/** A lamp post off the avenue: the same one to walk into, drawn with a quarter of the triangles. */
function sideLamp(k: Kit, p: V3, yaw: number, o: { tint: number }) {
  ghost(k, () => lampPost(k, p, yaw, o)); later(k, () => placed(k, p, yaw, () => {
    const { tint } = o, h = 6.5; lathe(k, "paint", [0, 0, 0], [[0.142, 0], [0.124, 0.9], [0.085, 0.97], [0.055, h - 0.4]], 8, tint); limb(k, "paint", [[0, h - 0.42, 0], [0, h, 0.12], [0, h + 0.2, 0.6], [0, h + 0.24, 1.44]], () => 0.042, 5, { soup: false, solid: false, crease: -0.2, tint });
    loft(k, "paint", ([[1.4, 0.05, 0.04], [1.62, 0.14, 0.08], [1.95, 0.14, 0.08], [2.16, 0.06, 0.04]] as const).map(([z, w, up]) => Array.from({ length: 6 }, (_, i): V3 => { const a = (i / 6) * Math.PI * 2; return [Math.cos(a) * w, h + 0.24 + Math.sin(a) * up, z]; })).reverse(), { soup: false, solid: false, tint: 0x9a9e9c }); k.box("limewash", 0, h + 0.14, 1.78, 0.18, 0.04, 0.42, flat);
  }));
}
/** A flat trailer with something daft on it: cover for the whole width of the road. */
function float(k: Kit, x: number, z: number, tint: number, band: boolean) {
  const W = 1.35, L = 3.4; k.slab("wood", x - W, x + W, 0.55, 0.75, z - L, z + L, { bevel: 0, tint: 0xd8b890 }); k.drape([x - W - 0.02, 0.74, z - L], [x - W - 0.02, 0.74, z + L], [x - W - 0.06, 0.14, z + L], [x - W - 0.06, 0.14, z - L], 0.02, [tint, 0xf4ece0], 9); k.drape([x + W + 0.02, 0.74, z + L], [x + W + 0.02, 0.74, z - L], [x + W + 0.06, 0.14, z - L], [x + W + 0.06, 0.14, z + L], 0.02, [tint, 0xf4ece0], 9); k.slab("rubber", x - W + 0.1, x + W - 0.1, 0.02, 0.55, z - L + 0.4, z + L - 0.4, { bevel: 0, tint: 0x606060 });
  if (band) { ghost(k, () => { for (const [a, b, h] of [[-0.8, -2.6, 1.5], [0.8, -2.6, 1.5], [-0.8, -2.5, 0]] as const) if (h) { k.box("rubber", x + a, 0.75, z + b, 0.9, h, 0.7, { tint: 0x8a8a90 }); for (const q of [0.4, 1.05]) k.cyl("plating", x + a, 0.75 + q, z + b + 0.36, 0.26, 0.26, 0.03, 14, { pitch: Math.PI / 2, solid: false }); } }); later(k, () => backline(k, x, 0.75, z, tint)); k.cyl("paint", x, 0.76, z + 0.2, 0.42, 0.42, 0.5, 16, { solid: false, tint: 0xf4ece0 }); for (const [a, b] of [[0.6, 0.5], [-0.6, 0.6]] as const) k.cyl("paint", x + a, 0.95, z + b, 0.2, 0.2, 0.3, 14, { solid: false, tint }); k.prop("boombox", x - 0.6, 0.75, z + 1.9, 1); for (const e of [-1, 1]) k.box("wood", x + e * 1.25, 0.75, z + 1.1, 0.12, 2.5, 0.12, { tint: 0xf0e0c0 }); k.slab("paint", x - 1.35, x + 1.35, 3.2, 3.8, z + 1.04, z + 1.16, { solid: true, bevel: 0, tint }); name({ k, side: "z-", at: z + 1.04 }, plan.by("STILL UP", "ENCORE"), x, 3.33, 0.34, 0xf4ecd8, 0.01); name({ k, side: "z+", at: z + 1.16 }, plan.by("STILL UP", "ENCORE"), x, 3.33, 0.34, 0xf4ecd8, 0.01); }
  else { for (const [r, h, y] of [[1.15, 0.7, 0.75], [0.85, 0.6, 1.45], [0.55, 0.5, 2.05]] as const) { k.cyl("paint", x, y, z, r, r, h, 20, { tint: 0xf8ecd8 }); k.cyl("paint", x, y + h - 0.12, z, r + 0.04, r + 0.04, 0.13, 20, { solid: false, tint }); for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; ball(k, [x + Math.cos(a) * r * 0.86, y + h + 0.05, z + Math.sin(a) * r * 0.86], 0.09, 0xe0483a, 6); } } k.cyl("lampWarm", x, 2.55, z, 0.03, 0.03, 0.4, 8, { solid: false }); balloons(k, [x, 0.75, z + 2.6], 6); }
}
function parked(k: Kit) {
  const C: [number, number, number, "hatch" | "saloon" | "estate" | "pickup"][] = [[81.8, 33, 0, "hatch"], [-30, 42.4, 1.57, "estate"]]; for (const [x, z, y, kind] of C) car(k, [x, 0, z], y, { kind }); van(k, [81.9, 0, 54.6], 0, { tint: 0xe8e4dc }); boxTruck(k, [85, 0, 40.4], 1.5, { tint: 0xc83a2e }); boxTruck(k, [-85.4, 0, 48], 1.62, { tint: 0xe8b83c }); for (const [x, z, y] of [[81.8, 102, 3.14], [-88.4, 36, 0], [88.4, 74, 0.02], [-81.8, 60, 0], [56, 124.6, 1.57], [24, 49.7, 1.57], [-14, 124.4, 1.55]] as const) k.prop("covered_car", x, 0, z, y);
}
