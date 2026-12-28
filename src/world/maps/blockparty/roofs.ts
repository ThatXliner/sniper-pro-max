import type { Kit } from "../../kit";
import { ROOF_FINISH } from "../../parts/buildings";
import { batch, rgb, type V3 } from "../../parts/mesh";
import { shade } from "../../steelwork";
import { ghost, later, without } from "./layers";
import { bar, crate, cut, FACE, here, lid, moved, PART, picture, piece, WHOLE, type Stand } from "./pieces";
import type { Cell } from "./sheet";
import { CAP, ROW, TOP, TYPE } from "./type";

/*
 * Flat roofs: felt in strips that lap over each other, and whatever the people underneath have left up there. All of it is drawn only, and none of it is higher than a shin.
 */
type Slab = [x0: number, x1: number, z0: number, z1: number];
export interface Roof { /** what's painted on it, for the pilots */ say?: string; /** where the words go, and how tall they are */ at?: [x: number, z: number, size: number]; things?: (s: Stand) => void }
const poly = (k: Kit, surf: "tarRoof" | "rubber", [a, b, c, d]: Slab, y: number, tint: number) => k.poly(surf, [[a, y, d], [b, y, d], [b, y, c], [a, y, c]], [0, 1, 0], [[a, d], [b, d], [b, c], [a, c]], tint, false, false);
/** Draws a roof the shared way, minus its strips and scattered patches, which are the same all over the map and read as mistakes. Then felts it again. `y` is the top of the floor. */
export function roofed<T>(k: Kit, draw: () => T, yOf: (made: T) => number, o: Roof = {}): T {
  const floor: Slab[] = []; let y = 0;
  const made = without(k, draw, (m) => { y = yOf(m); return (surf, a, b, c) => {
    const all = [a, b, c], h = (f: (n: number) => boolean) => all.every((p) => f(p[1] - y));
    if (surf === "tarRoof" && h((n) => Math.abs(n - ROOF_FINISH) < 1e-3)) { const s = (i: 0 | 2, g: "min" | "max") => Math[g](a[i], b[i], c[i]), r: Slab = [s(0, "min"), s(0, "max"), s(2, "min"), s(2, "max")]; if (!floor.some((q) => q.every((v, i) => Math.abs(v - r[i]!) < 1e-3))) floor.push(r); }
    return surf === "rubber" ? h((n) => n > -0.021 && n < ROOF_FINISH + 0.007) : surf === "tarRoof" && h((n) => n > -0.031 && n < 0.1) && !h((n) => Math.abs(n - ROOF_FINISH) < 1e-3); }; }, ["tarRoof", "rubber"]);
  if (!floor.length) return made;
  later(k, () => {
    const x0 = Math.min(...floor.map((f) => f[0])) + 0.32, x1 = Math.max(...floor.map((f) => f[1])) - 0.32, z0 = Math.min(...floor.map((f) => f[2])) + 0.32, z1 = Math.max(...floor.map((f) => f[3])) - 0.32, wide = 2.1, n = Math.round((z1 - z0) / wide), d = (z1 - z0) / n;
    const lay = (surf: "tarRoof" | "rubber", r: Slab, up: number, tint: number) => { for (const f of floor) { const q: Slab = [Math.max(r[0], f[0]), Math.min(r[1], f[1]), Math.max(r[2], f[2]), Math.min(r[3], f[3])]; if (q[1] - q[0] > 0.05 && q[3] - q[2] > 0.02) poly(k, surf, q, y + up, tint); } };
    // every other strip lies over its neighbours, and its edges have caught the dirt. A few have been done again since
    for (let i = 1; i < n; i += 2) { const a = z0 + i * d, seam = x0 + (x1 - x0) * (0.25 + ((i * 0.37) % 0.5)), T = [0xb4acac, 0xcfc6bc, 0xa29c9e, 0xc0b6b0][(i >> 1) % 4]!; lay("rubber", [x0, x1, a - 0.05, a + d + 0.05], ROOF_FINISH + 0.003, 0x8c8686); lay("tarRoof", [x0, seam, a, a + d], ROOF_FINISH + 0.009, T); lay("tarRoof", [seam + 0.05, x1, a, a + d], ROOF_FINISH + 0.009, shade(T, i % 4 === 1 ? 0.86 : 1.08)); }
    const s = here(k); if (o.say && o.at) painted(k, o.say, [o.at[0], y + 0.03, o.at[1]], o.at[2]); o.things?.(moved(s, [0, y + 0.013, 0]));
  });
  return made;
}
/** Words lying on their back, the right way up for somebody walking toward -z. */
function painted(k: Kit, text: string, [x, y, z]: V3, size: number, tint = 0xf0e8d8) {
  const b = batch(k, "partyink"), set = TYPE[0]!, m = size / CAP, wide = [...text].map((t) => (set[t] ? set[t][1] + 9 : 40)), col = rgb(tint); let at = (-wide.reduce((a, b) => a + b, -9) * m) / 2;
  [...text].forEach((t, i) => { const g = set[t]; if (g) { const [u, W, row] = g, p = at - m * 2, q = at + (W + 2) * m, near = (ROW - TOP - CAP) * m, far = -(CAP + TOP) * m, base = b.pos.length / 3; for (const [X, Z, U, V] of [[p, near, u - 2, ROW], [q, near, u + W + 2, ROW], [q, far, u + W + 2, 0], [p, far, u - 2, 0]] as const) { b.pos.push(x + X, y, z + Z); b.nor.push(0, 1, 0); b.uv.push(U / 2048, 1 - (row * ROW + V) / 2048); b.col.push(...col); (b.fade ??= []).push(0.85); } b.idx.push(base, base + 1, base + 2, base, base + 2, base + 3); } at += wide[i]! * m; });
}
const flat = (s: Stand, [a, b, c, d]: Slab, y: number, cell: Cell = PART.weave, tint = 0xffffff, at = WHOLE) => piece(s, [[a, y, d], [b, y, d], [b, y, c], [a, y, c]], [0, 1, 0], cell, at, tint);
/** Somebody's lunch: a rug, two cushions, a pie in its box and something cold. */
export const picnic = (x: number, z: number, yaw: number, tint: number) => (s: Stand) => {
  const p = moved(s, [x, 0.012, z], yaw); flat(p, [-1.1, 1.1, -0.8, 0.8], 0, PART.weave, 0xf0e4d0); for (const e of [-0.72, 0, 0.72]) flat(p, [e - 0.17, e + 0.17, -0.8, 0.8], 0.004, PART.weave, tint);
  for (const e of [-1, 1]) crate(moved(p, [e * 0.7, 0.005, -0.25 * e], e * 0.4), [-0.24, 0.24, 0, 0.13, -0.24, 0.24], e > 0 ? 0xe0a838 : 0x3a7a8a, { show: "flrbt", cell: PART.weave, foot: 0.8 });
  const box = moved(p, [0.05, 0.005, 0.3], -0.25); crate(box, [-0.2, 0.2, 0, 0.04, -0.2, 0.2], 0xe8d8b8, { show: "flrbt", cell: PART.matt }); lid(box, 0.17, 0.045, { cell: FACE.sun, seg: 10 }); for (const e of [0, 1]) { const c = moved(p, [-0.3 + e * 0.2, 0.005, -0.3 - e * 0.12]); crate(c, [-0.035, 0.035, 0, 0.12, -0.035, 0.035], e ? 0xc83a2e : 0x3a7a5a, { show: "flrbt", cell: PART.gloss }); }
};
/** A swimming pool, in paint. */
export const pool = (x: number, z: number, w: number, d: number) => (s: Stand) => { const p = moved(s, [x, 0.022, z]); flat(p, [-w / 2 - 0.16, w / 2 + 0.16, -d / 2 - 0.16, d / 2 + 0.16], 0, PART.matt, 0xf0ece0); flat(p, [-w / 2, w / 2, -d / 2, d / 2], 0.006, PART.matt, 0x3a9ab8); for (let i = 1; i < 4; i++) flat(p, [-w / 2, w / 2, -d / 2 + (d * i) / 4 - 0.05, -d / 2 + (d * i) / 4 + 0.05], 0.011, PART.matt, i % 2 ? 0x8ad0d8 : 0x2a7a9c); for (const e of [-1, 1]) bar(p, [[w / 2 - 0.5, 0, e * 0.24], [w / 2 - 0.1, 0.34, e * 0.24], [w / 2 + 0.24, 0.3, e * 0.24], [w / 2 + 0.3, 0, e * 0.24]], 0.02, { seg: 4, cell: PART.chrome }); };
/** Boards to walk on where the felt goes soft, and the drain they go round. */
export const boards = (x: number, z: number, long: number, yaw = 0) => (s: Stand) => { const p = moved(s, [x, 0, z], yaw), n = Math.round(long / 0.9); for (const e of [-0.3, 0, 0.3]) piece(p, [[e - 0.12, 0.045, long / 2], [e + 0.12, 0.045, long / 2], [e + 0.12, 0.045, -long / 2], [e - 0.12, 0.045, -long / 2]], [0, 1, 0], PART.wood, [[0, e], [0, e + 0.3], [1, e + 0.3], [1, e]].map(([u, v]) => [u!, (v! + 0.4) % 1]), 0xb09878, 0.9); for (let i = 0; i <= n; i += n) crate(p, [-0.46, 0.46, 0, 0.05, -long / 2 + (i / n) * long - 0.05, -long / 2 + (i / n) * long + 0.05], 0x8a7458, { show: "fbt", cell: PART.wood }); drain(s, x + Math.cos(yaw) * 0.9, z - Math.sin(yaw) * 0.9); };
/** Where the rain goes, when it goes. */
export function drain(s: Stand, x: number, z: number) { const p = moved(s, [x, 0.006, z]); lid(p, 0.62, 0, { cell: PART.gloss, tint: 0x4a4644, seg: 8 }); flat(p, [-0.17, 0.17, -0.17, 0.17], 0.006, PART.grille, 0xa8a8ac, cut(0.1, 0.9, 0.1, 0.9)); }
export const both = (...f: ((s: Stand) => void)[]) => (s: Stand) => { for (const g of f) g(s); };
/** What keeps the people downstairs cool: a steel box with a grille on every side, fans on top and a warning. */
export function unit(k: Kit, x: number, y: number, z: number, w: number, h: number, d: number, tint: number) {
  ghost(k, () => k.box("panel", x, y, z, w, h, d, { tint }));
  later(k, () => { k.box("panel", x, y, z, w, h, d, { solid: false, bevel: 0, tint }); const s = moved(here(k), [x, y, z]); for (let q = 0; q < 4; q++) { const [l, o] = q % 2 ? [d, w / 2] : [w, d / 2], p = moved(s, [0, 0, 0], (q * Math.PI) / 2); picture(p, [-l * 0.42, l * 0.18, h * 0.2, h * 0.84], o + 0.008, PART.grille, { tint: 0xa8b0b4 }); if (q < 2) picture(p, [l * 0.24, l * 0.24 + 0.32, h * 0.55, h * 0.55 + 0.16], o + 0.008, PART.label); }
    for (const e of [-1, 1]) lid(moved(s, w > d ? [e * w * 0.24, 0, 0] : [0, 0, e * d * 0.24]), Math.min(w, d) * 0.36, h + 0.01, { cell: PART.stool, tint: 0x8a9298, seg: 8 }); });
}
