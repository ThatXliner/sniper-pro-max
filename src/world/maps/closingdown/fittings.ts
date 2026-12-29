/** What a shopping mall is made of: escalators, planters that got away, skylights, shop fronts and what they left on the floor. */
import type { Kit } from "../../kit";
import { barrier, beam, on, paint, pole, prism, step, unseen, type Dir, type Face, type Paint, type V2, type V3 } from "../../parts/forms";
import { bush, fern, bigLeaf, ivy } from "../../parts/green";
import { blend, instead, luck, seen } from "../../parts/hand";
import { leafy, loose } from "../../parts/loose";
import { place } from "../../parts/plan";
import { spread } from "../../parts/ways";
import { escalatorLook, trolleyLook } from "./fixtures";
import { jumble, mannequin, rail as clothesRail, trail } from "./goods";

export const CREAM = 0xf0e8d8, BRONZE = 0x8a6a48, DARK = 0x3a3f42;
/** Frosted glass from underneath. */
export const GLOW = 0x39424a;
/** How far an escalator reaches for a rise. */
export const REACH = 1.6;
/** A dead escalator, foot in the middle at `x,y,z`. Its sides are chest high and stop bullets. */
export function escalator(k: Kit, x: number, y: number, z: number, dir: Dir, rise: number, tint: number, w = 1.3) {
  const run = rise * REACH, [dx, dz] = step(dir), n = Math.round(rise / 0.21), h = w / 2;
  place(k, { x, y, z, yaw: Math.atan2(dx, dz) }, () => {
    const S = (t: number, up: number): V2 => [t, (rise * t) / run + up], line = (a: number, b: number, lo: number, hi: number): V2[] => [S(a, hi), S(b, hi), S(b, lo), S(a, lo)];
    const l = luck([0, 0, 0], 5); unseen(k, () => prism(k, paint("tread"), "x", -h, h, line(0, run, -0.35, 0))); instead(k, () => {
    for (let i = 0; i < n; i++) { k.box("tread", 0, (rise * i) / n, (run * (i + 0.5)) / n, w, rise / n, run / n, { solid: false, bevel: 0, tint: 0xb8bcc0 }); k.box("enamel", 0, (rise * (i + 1)) / n - 0.012, (run * i) / n + 0.02, w, 0.02, 0.04, { solid: false, bevel: 0, tint: 0xd8b040 }); }
    prism(k, paint("enamel", CREAM), "x", -h - 0.14, h + 0.14, [[0.9, 0], [run, rise - 0.36], [run, rise - 0.9], [2.2, 0]]);
    const sides: V2[][] = [[[-0.5, 0], [-0.5, 0.88], S(0.3, 0.92), [0.6, 0]], [[0.6, 0], S(0.3, 0.92), S(run, 0.92), [run, rise - 0.36]], [[run, rise - 0.36], [run, rise + 0.92], [run + 0.3, rise + 0.92], [run + 0.3, rise - 0.36]]];
    for (const e of [-1, 1]) { for (const p of sides) prism(k, paint("enamel", tint), "x", e * (h + 0.09) - 0.05, e * (h + 0.09) + 0.05, p); prism(k, paint("rubber", 0x777777), "x", e * (h + 0.09) - 0.07, e * (h + 0.09) + 0.07, [[-0.55, 0.88], S(0.3, 0.92), S(0.3, 0.99), [-0.55, 0.95]], false); prism(k, paint("rubber", 0x777777), "x", e * (h + 0.09) - 0.07, e * (h + 0.09) + 0.07, line(0.3, run, 0.92, 0.99), false); }
    }, (g) => { escalatorLook(g, l, run, rise, w, tint); prism(g, paint("paint", 0xd8d4c8), "x", -h - 0.14, h + 0.14, [[0.9, 0], [run, rise - 0.36], [run, rise - 0.9], [2.2, 0]]); });
    // boxed in underneath, where nobody could stand anyway
    const low = 2.1 / (rise / run); prism(k, paint("paint", 0xc8c4bc), "x", -h - 0.1, h + 0.1, [[1.6, 0], [Math.min(low + 0.6, run), 0], [Math.min(low + 0.6, run), (rise * Math.min(low + 0.6, run)) / run - 0.8], [1.6, 0.05]]);
  });
}
/** How the shrubs shed when they're shot: a handful at a time. */
export const SHRUB = { leaf: 0.2, many: 45, times: 3 };
/** A planter nobody has pruned for years: a box to crouch behind, and what's living in it. */
export function planter(k: Kit, x: number, y: number, z: number, w: number, d: number, o: { h?: number; tint?: number; tall?: number; n?: number } = {}) {
  const h = o.h ?? 0.95, tint = o.tint ?? CREAM; k.box("limewash", x, y, z, w, h - 0.08, d, { tint, bevel: 0 }); k.box("wood", x, y + h - 0.1, z, w + 0.14, 0.1, d + 0.14, { tint: 0xb88860, bevel: 0.02 }); k.box("soil", x, y + h, z, w - 0.2, 0.02, d - 0.2, { solid: false, bevel: 0 });
  const n = o.n ?? Math.max(2, Math.round((w * d) / 1.3)); leafy(k, () => { for (let i = 0; i < n; i++) { const a = x + k.rand(-0.5, 0.5) * (w - 0.7), c = z + k.rand(-0.5, 0.5) * (d - 0.7), kind = i % 3; if (kind === 0) bush(k, [a, y + h, c], { r: k.rand(0.4, 0.6), h: k.rand(0.45, 0.75) * (o.tall ?? 1), cell: "broad" }); else if (kind === 1) fern(k, [a, y + h, c], k.rand(0.5, 0.75)); else bigLeaf(k, [a, y + h, c], k.rand(0.5, 0.8) * (o.tall ?? 1)); } }, SHRUB);
  const long = w > d, p: V3 = long ? [x - w / 2, y + h * 0.95, z + d / 2 - 0.02] : [x + w / 2 - 0.02, y + h * 0.95, z + d / 2], q: V3 = long ? [x + w / 2, y + h * 0.95, z + d / 2 - 0.02] : [x + w / 2 - 0.02, y + h * 0.95, z - d / 2]; drape(k, [p[0], y, p[2]], [q[0], y, q[2]], h, 1);
  const l = luck([x, y, z], 4); seen(k, (g) => { g.box("limewash", x, y, z, w + 0.05, 0.07, d + 0.05, { solid: false, bevel: 0, tint: blend(tint, 0, 0.5) }); if (l.one(3)) g.box("paint", x + (long ? l(-0.3, 0.3) * w : (w / 2 + 0.012)), y + h * 0.42, z + (long ? d / 2 + 0.012 : l(-0.3, 0.3) * d), long ? 0.34 : 0.012, 0.16, long ? 0.012 : 0.34, { solid: false, bevel: 0, tint: 0xb8944a }); });
}
/** Ivy over an edge. The old big sprays still count for the kit's dice, and what's drawn is small leaves on strings. */
export function drape(k: Kit, a: V3, b: V3, h: number, thick: number, o: { hang?: boolean; much?: number; /** it faces the other way: the wall is on the left going from `a` to `b` */ turn?: boolean } = {}) { const l = luck(a, 6), hang = o.hang ?? true; instead(k, () => ivy(k, a, b, h, { hang, thick }), (g) => trail(g, o.turn ? b : a, o.turn ? a : b, h, l, { hang, much: o.much })); }
/** Skylight along z from `z0` to `z1` in bays: `line` is its cross-section on one side, from the kerb to the ridge, and `gone` says which panes are missing, bay by bay for each strip. You can walk what's left. */
export function skylight(k: Kit, z0: number, z1: number, line: V2[], gone: string[], side: 1 | -1, frame: Paint) {
  const n = gone[0]!.length, w = (z1 - z0) / n; for (let r = 0; r + 1 < line.length; r++) {
    const [a, b] = [line[r]!, line[r + 1]!], strip = (z: number, q: number, up: number, down: number, m: Paint, collide = true) => prism(k, m, "z", z, q, [[side * a[0], a[1] + up], [side * b[0], b[1] + up], [side * b[0], b[1] - down], [side * a[0], a[1] - down]], collide);
    for (let i = 0; i <= n; i++) { const z = z0 + w * i; strip(Math.max(z0, z - 0.09), Math.min(z1, z + 0.09), 0.03, 0.26, frame); }
    for (let i = 0; i < n; i++) { const p = z0 + w * i + 0.09, q = p + w - 0.18; for (const e of [1 / 3, 2 / 3]) strip(p + (q - p) * e - 0.02, p + (q - p) * e + 0.02, 0.015, 0.08, frame, false); if (gone[r]![i] === "x") continue; strip(p, q, 0, 0.03, paint("glass", 0xb8d8d8)); strip(p, q, -0.035, 0.045, paint("lampCool", GLOW), false); }
  }
  // the light that comes through the frosting, which the panes themselves are too thin to carry
  const [lo, hi] = [line[0]!, line[line.length - 1]!]; for (let i = 0; i < n; i += 2) k.lamp([side * (lo[0] + hi[0]) * 0.42, (lo[1] + hi[1]) / 2 - 1.1, z0 + w * (i + 0.5)], 0xe4f0ff, 85, 19);
  for (const [x, y] of line) k.slab(frame.surf, side * x - 0.09, side * x + 0.09, y - 0.22, y + 0.04, z0, z1, { bevel: 0, tint: frame.tint });
}
export interface Unit { /** where its middle is along the wall */ at: number; w: number; high: number; y: number; open: boolean; board: Paint; shutter: number }
/** A shop front in a wall: pilasters, a board for its name, and a shutter that's either down or stuck half way. */
export function shopfront(f: Face, u: Unit) {
  const W = u.w, [a, b] = [u.at - W / 2, u.at + W / 2], H = 3.2; for (const e of [a, b]) on(f, "limewash", e, u.y, 0.06, 0.6, u.high, 0.14, { tint: 0xe8dcc8, draw: { min: [0, 0, -0.018], max: [0, 0, 0.018] } });
  on(f, u.board.surf, u.at, u.y + H, 0.08, W - 0.6, 0.85, 0.16, { tint: u.board.tint, bevel: 0.02 }); on(f, "enamel", u.at, u.y + H - 0.06, 0.1, W - 0.6, 0.06, 0.22, { tint: DARK });
  { const l = luck([u.at, u.y, f.at]); seen(f.k, (k) => { const q = { ...f, k }; for (const e of [a, b]) { on(q, "limewash", e, u.y, 0.08, 0.68, 0.3, 0.16, { tint: 0x8a7a68 }); on(q, "limewash", e, u.y + H - 0.12, 0.08, 0.66, 0.1, 0.17, { tint: 0xf4ead8 }); } if (!u.open) { for (const e of [-1, 1]) { on(q, "paint", u.at + e * W * 0.3, u.y + 0.06, 0.11, 0.16, 0.1, 0.03, { tint: 0xb8bec2 }); on(q, "paint", u.at + e * W * 0.3 + 0.02, u.y + 0.02, 0.135, 0.06, 0.07, 0.03, { tint: 0xc8a040 }); } on(q, "paint", u.at + l(-2, 2), u.y + 0.45, 0.07, 0.3, 0.05, 0.03, { tint: DARK }); } }); }
  if (!u.open) { on(f, "shutter", u.at, u.y, 0.03, W - 0.6, H, 0.06, { tint: u.shutter }); on(f, "enamel", u.at, u.y, 0.07, W - 0.6, 0.1, 0.06, { tint: DARK }); return; }
  on(f, "shutter", u.at, u.y + H - 0.55, -0.1, W - 1.4, 0.55, 0.05, { tint: u.shutter }); on(f, "enamel", u.at, u.y + H - 0.62, -0.1, W - 1.4, 0.08, 0.08, { tint: DARK });
}
/** A round rail of coats nobody bought. Something soft between you and a bullet. */
export function rack(k: Kit, x: number, y: number, z: number, yaw: number, tints: readonly number[]) {
  const was = () => { for (const e of [-0.8, 0.8]) { k.box("enamel", e, 0, 0, 0.04, 1.45, 0.04, { solid: false, bevel: 0, tint: 0xa8b0b4 }); k.box("enamel", e, 0, 0, 0.05, 0.05, 0.55, { solid: false, bevel: 0, tint: 0xa8b0b4 }); } k.box("zinc", 0, 1.42, 0, 1.66, 0.04, 0.04, { solid: false, bevel: 0 }); for (let i = 0; i < 11; i++) k.box("cloth", -0.7 + i * 0.14, 1.38 - k.rand(0.75, 1), 0, 0.08, k.rand(0.7, 0.95), k.rand(0.4, 0.5), { solid: false, bevel: 0, tint: k.pick(tints), pitch: k.rand(-0.04, 0.04) }); unseen(k, () => k.box("cloth", 0, 0, 0, 1.6, 1.4, 0.4, { bevel: 0 })); };
  place(k, { x, y, z, yaw }, () => { const l = luck([0, 0, 0], 2); instead(k, was, (g) => clothesRail(g, l, tints)); });
}
/** A shop dummy, still dressed for a summer long gone. */
export function dummy(k: Kit, x: number, y: number, z: number, yaw: number, tint: number) {
  const was = () => { const t = { solid: false, tint: 0xf4ece0 } as const; k.cyl("zinc", 0, 0, 0, 0.24, 0.24, 0.03, 14, { solid: false }); for (const e of [-0.09, 0.09]) k.cyl("limewash", e, 0.03, 0, 0.05, 0.085, 0.85, 8, t); k.cyl("cloth", 0, 0.62, 0, 0.24, 0.15, 0.42, 10, { solid: false, tint }); k.cyl("cloth", 0, 1.02, 0, 0.14, 0.2, 0.42, 10, { solid: false, tint }); k.cyl("limewash", 0, 1.43, 0, 0.055, 0.05, 0.12, 8, t); k.cyl("limewash", 0, 1.53, 0, 0.085, 0.09, 0.2, 10, t); for (const e of [-1, 1]) pole(k, paint("limewash", 0xf4ece0), [e * 0.2, 1.4, 0], [e * 0.3, 0.85, 0.08], 0.04); };
  place(k, { x, y, z, yaw }, () => { const l = luck([0, 0, 0], 2); instead(k, was, (g) => loose(g, "dummy", (q) => mannequin(q, l, tint))); });
}
/** A table piled with whatever wouldn't sell. */
export function bargains(k: Kit, x: number, y: number, z: number, w = 2.2, d = 1.1, cloth = 0xc8402f) {
  k.box("wood", x, y, z, w, 0.9, d, { tint: cloth, bevel: 0 }); k.box("woodLight", x, y + 0.9, z, w + 0.1, 0.05, d + 0.1, { bevel: 0.01 }); const heap = () => { for (let i = 0; i < 9; i++) k.box("cloth", x + k.rand(-0.42, 0.42) * w, y + 0.95, z + k.rand(-0.36, 0.36) * d, k.rand(0.2, 0.4), k.rand(0.06, 0.2), k.rand(0.2, 0.34), { yaw: k.rand(0, 3), solid: false, bevel: 0, tint: k.pick([0xf0e8d8, 0x3f7a86, 0xd8a040, 0xb85a48, 0x6a8a5a]) }); }, l = luck([x, y, z], 2), long = w >= d;
  instead(k, heap, (g) => place(g, { x, y: y + 0.952, z, yaw: long ? 0 : Math.PI / 2 }, () => jumble(g, l, long ? w : d, long ? d : w, JUMPERS))); seen(k, (g) => { g.box("wood", x, y, z, w + 0.03, 0.09, d + 0.03, { solid: false, bevel: 0, tint: blend(cloth, 0, 0.6) }); g.box("wood", x, y + 0.84, z, w + 0.05, 0.06, d + 0.05, { solid: false, bevel: 0, tint: blend(cloth, 0, 0.45) }); });
}
const JUMPERS = [0xe8dcc8, 0x3f7a86, 0xd8a040, 0xb85a48, 0x6a8a5a, 0x4a4a5a, 0xc88a90];
/** See-through rail with a wooden top. Feet stop, bullets don't. */
export function guard(k: Kit, a: V3, b: V3, tint = BRONZE) {
  const L = Math.hypot(b[0] - a[0], b[2] - a[2]), yaw = Math.atan2(b[0] - a[0], b[2] - a[2]); if (L < 0.1) return; place(k, { x: a[0], y: a[1], z: a[2], yaw }, () => { for (const z of spread(0.05, L - 0.05, 1.8)) k.box("zinc", 0, -0.25, z, 0.05, 1.25, 0.09, { solid: false, bevel: 0 }); for (const y of [0.18, 0.4, 0.62, 0.8]) k.box("zinc", 0, y, L / 2, 0.018, 0.018, L, { solid: false, bevel: 0 }); k.box("wood", 0, 0.98, L / 2, 0.12, 0.07, L, { solid: false, bevel: 0, tint }); }); barrier(k, () => place(k, { x: a[0], y: a[1], z: a[2], yaw }, () => k.slab("zinc", -0.03, 0.03, 0, 1.03, 0, L, { bevel: 0 })));
}
/** Ceiling tiles that came down, and the hole's edges hanging where they were. */
export function rubble(k: Kit, x: number, y: number, z: number, r = 1.4, n = 9) { for (let i = 0; i < n; i++) { const a = k.rand(0, 6.28), q = k.rand(0.1, 1) * r; k.box("limewash", x + Math.cos(a) * q, y + 0.005 + i * 0.002, z + Math.sin(a) * q, 0.6, 0.03, 0.6 * k.rand(0.4, 1), { yaw: k.rand(0, 3), pitch: k.rand(-0.06, 0.06), solid: false, bevel: 0, tint: k.pick([0xf0ece4, 0xd8d0c4, 0xe8dcc8]) }); } }
/** A shopping trolley, on its wheels or on its side. */
export function trolley(k: Kit, x: number, y: number, z: number, yaw: number, over = false) {
  const m = paint("zinc", 0xc8d0d4), P: V3[] = [[-0.24, 0.45, -0.4], [0.24, 0.45, -0.4], [0.2, 0.5, 0.4], [-0.2, 0.5, 0.4], [-0.3, 1, -0.45], [0.3, 1, -0.45], [0.24, 0.92, 0.5], [-0.24, 0.92, 0.5]];
  place(k, { x, y: y + (over ? 0.3 : 0), z, yaw }, () => { const l = luck([0, 0, 0]); instead(k, () => { const at = (p: V3): V3 => (over ? [p[1] - 0.6, p[0], p[2]] : p), rod = (a: V3, b: V3) => pole(k, m, at(a), at(b), 0.014, false, 4); for (const [i, j] of [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]] as const) rod(P[i]!, P[j]!); for (let i = 1; i < 6; i++) { const t = i / 6, l = (a: V3, b: V3): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; rod(l(P[0]!, P[3]!), l(P[4]!, P[7]!)); rod(l(P[1]!, P[2]!), l(P[5]!, P[6]!)); rod(l(P[0]!, P[3]!), l(P[1]!, P[2]!)); } for (const e of [-0.22, 0.22]) { rod([e, 0.12, -0.42], [e, 0.45, -0.4]); rod([e, 0.12, 0.42], [e, 0.14, -0.42]); } beam(k, paint("rubber", 0xc83a2e), at([-0.32, 1.02, -0.5]), at([0.32, 1.02, -0.5]), 0.04); }, (g) => place(g, { y: over ? -0.3 : 0 }, () => trolleyLook(g, l, over))); });
}
