import type { Kit } from "../../kit";
import { near, turned, type Luck } from "../../parts/hand";
import { card, limb, loft, mix, noise, rgb, type V2, type V3 } from "../../parts/mesh";

import { lathe, scrap } from "./turn";

const TAU = Math.PI * 2, SMOOTH = { solid: false, soup: false, crease: -0.3 } as const, by = (c: V3, f: number): V3 => [c[0] * f, c[1] * f, c[2] * f];
/** One slice across an animal, `z` along it. */
const slice = (z: number, y: number, w: number, h: number, n = 8): V3[] => Array.from({ length: n }, (_, i): V3 => { const a = (i / n) * TAU; return [Math.cos(a) * w, y + Math.sin(a) * h, z]; });

export interface Manner { /** what it's up to */ does?: "stands" | "eats" | "lies" | "looks up"; /** what it found to chew */ mouth?: number; /** its other colour */ patch?: number; bell?: boolean }
/** Nothing stands on a ledge like one. It stands on 0,0,0 and faces +z. 420 triangles. */
export function goat(g: Kit, l: Luck, tint: number, o: Manner = {}) {
  const does = o.does ?? "stands", low = does === "lies" ? 0.36 : 0, main = rgb(near(l, tint, 0.05)), other = rgb(o.patch ?? 0x4a382c), seed = l(0, 90), pied = l.pick(["blotches", "saddle", "belly"] as const), hoof = rgb(0x2a2220);
  const coat = (i: number, j: number, all: number): V3 => { const under = Math.sin((i / 8) * TAU) < -0.6; return pied === "blotches" ? (noise(i * 0.8 + seed, j * 0.9) > 0.55 ? other : main) : pied === "saddle" ? (j > all * 0.75 ? other : main) : by(under ? other : main, under ? 1 : 0.92 + 0.12 * noise(i + seed, j)); };
  const hull: V3[] = [[-0.47, 0.7, 0.05], [-0.43, 0.68, 0.125], [-0.27, 0.655, 0.175], [-0.02, 0.62, 0.205], [0.2, 0.64, 0.18], [0.34, 0.68, 0.135], [0.42, 0.72, 0.08]], tall = [0.06, 0.155, 0.2, 0.225, 0.215, 0.19, 0.12];
  loft(g, "cloth", hull.map(([z, y, w], i) => slice(z, y - low, w, tall[i]!)), { ...SMOOTH, tint: (i, j) => coat(i, j, 6) });
  // the neck goes where the head is
  const at: V3 = does === "eats" ? [0.03, 0.27 - low, 0.72] : does === "looks up" ? [0, 1.12, 0.5] : [0, 1.04 - low, 0.58], nod = does === "eats" ? 1.25 : does === "looks up" ? -0.25 : l(0.3, 0.55), face = l(-0.35, 0.35), H = turned(at, face, nod).put, neck: V3[] = [[0, 0.7 - low, 0.22], [at[0] * 0.5, mix(0.76 - low, at[1], 0.55), mix(0.4, at[2], 0.62)], H([0, -0.01, 0])];
  limb(g, "cloth", neck, (t) => mix(0.165, 0.07, t ** 0.7), 7, { ...SMOOTH, tint: (i, j) => (pied === "saddle" ? other : coat(i, j + 6, 9)) });
  loft(g, "cloth", ([[-0.07, 0.01, 0.045, 0.05], [0, 0.012, 0.072, 0.083], [0.09, 0, 0.062, 0.076], [0.19, -0.025, 0.04, 0.05], [0.25, -0.032, 0.03, 0.03]] as const).map(([z, y, w, h]) => slice(z, y, w, h, 7).map(H)), { ...SMOOTH, tint: (i, j) => (j > 3 ? [0.1, 0.06, 0.05] : pied === "blotches" && i > 1 && i < 5 ? main : by(pied === "belly" ? main : other, 1.05)) });
  for (const e of [-1, 1]) {
    // yellow eyes with a slot in them, ears that hang, horns that go back
    scrap(g, [H([e * 0.066, 0.02, 0.045]), H([e * 0.062, 0.016, 0.083]), H([e * 0.063, 0.042, 0.08]), H([e * 0.067, 0.044, 0.05])], 0xe0b040); scrap(g, [H([e * 0.0672, 0.028, 0.052]), H([e * 0.0645, 0.026, 0.078]), H([e * 0.0648, 0.033, 0.077]), H([e * 0.0675, 0.036, 0.053])], 0x0c0a08);
    scrap(g, [H([e * 0.06, 0.05, -0.03]), H([e * 0.13, 0.035, -0.01]), H([e * 0.19, -0.045, 0.0]), H([e * 0.115, -0.035, -0.045])], near(l, pied === "belly" ? tint : (o.patch ?? 0x4a382c), 0.1));
    limb(g, "rubber", ([[0.032, 0.07, -0.015], [0.05, 0.17, -0.05], [0.075, 0.24, -0.13], [0.105, 0.235, -0.22]] as V3[]).map(([x, y, z]) => H([x * e, y, z])), (t) => mix(0.024, 0.005, t), 4, { ...SMOOTH, tint: (_, j) => by(rgb(0xa89880), j % 2 ? 0.75 : 1) });
  }
  scrap(g, [H([-0.022, -0.055, 0.18]), H([0.022, -0.055, 0.18]), H([0, -0.17, 0.165])], tint); if (o.mouth !== undefined) { for (const [a, b] of [[0.05, 0.12], [-0.03, 0.15]] as V2[]) scrap(g, [H([a!, -0.045, 0.23]), H([a! + 0.035, -0.05, 0.24]), H([a! + 0.05, -0.05 - b!, 0.27]), H([a! - 0.01, -0.06 - b!, 0.25])], o.mouth); }
  scrap(g, [[-0.03, 0.78 - low, -0.44], [0.03, 0.78 - low, -0.44], [0.022, 0.92 - low, -0.52], [-0.022, 0.92 - low, -0.52]], near(l, tint, 0.1));
  if (o.bell !== false) { const c = neck[1]!; lathe(g, "paint", [c[0], c[1] - 0.15, c[2] + (does === "eats" ? 0.02 : 0.09)], [[0.036, 0], [0.026, 0.05], [0, 0.066]], { seg: 6, tint: 0xd0a850 }); }
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const X = x * 0.1, step = l(-0.05, 0.05); if (does === "lies") { limb(g, "cloth", [[X, 0.24, z * 0.28], [x * 0.19, 0.12, z * 0.22 + 0.06], [x * 0.17, 0.035, z * 0.22 + (z > 0 ? 0.26 : 0.3)]], (t) => mix(0.055, 0.022, t), 5, { ...SMOOTH, tint: (_, j) => (j > 1 ? hoof : by(main, 0.9)) }); continue; }
    const leg: V3[] = z > 0 ? [[X, 0.6, 0.27], [X * 1.05, 0.32, 0.29 + step * 0.4], [X * 1.05, 0.075, 0.27 + step]] : [[X * 1.1, 0.64, -0.3], [X * 1.2, 0.41, -0.27 + step * 0.3], [X * 1.15, 0.3, -0.38 + step * 0.6], [X * 1.15, 0.075, -0.35 + step]];
    limb(g, "cloth", leg, (t) => (z > 0 ? mix(0.056, 0.024, t ** 0.6) : mix(0.085, 0.024, t ** 0.55)), 5, { ...SMOOTH, tint: (_, j) => by(pied === "belly" && j ? other : main, 0.92) }); const foot = leg.at(-1)!; lathe(g, "rubber", [foot[0], 0, foot[2] + 0.008], [[0.037, 0], [0.027, 0.085]], { seg: 5, tint: 0x3a302a });
  }
}
/** Grass where nobody but them can get at it. 2 triangles a tuft. */
export function tufts(g: Kit, l: Luck, spots: readonly V3[], size = 0.3, tint: V3 = [1, 0.95, 0.7]) { for (const p of spots) { const a = l(0, Math.PI), s = size * l(0.6, 1.2); card(g, { cell: l.pick(["grass", "straw", "grass"] as const), at: [p[0], p[1] - 0.03, p[2]], dir: [l(-0.15, 0.15), 1, l(-0.15, 0.15)], side: [Math.cos(a), 0, Math.sin(a)], long: s, wide: s * 1.3, tint: by(tint, l(0.8, 1.1)), deep: 0.6 }); } }
