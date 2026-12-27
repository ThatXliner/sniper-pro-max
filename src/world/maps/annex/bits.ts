/** What everything small in Night Shift is put together from. All of it is only looked at, so hand it the kit that `seen` or `instead` gives you. */
import type { Kit } from "../../kit";
import { DRINK_PARTS, DRINK_SHEET, type DrinkCell, type DrinkPart } from "../../marks";
import { spot, yawOf, type Dir, type Face } from "../../parts/forms";
import { batch, cross, dot, mix, noise, placed, rgb, skin, sub, type V2, type V3 } from "../../parts/mesh";
import { letters, textWidth } from "../../steelwork";
import type { SurfaceId } from "../../surfaces";

export type Rect = readonly [x0: number, x1: number, y0: number, y1: number];
export const TEAL = 0x2e8a8a, DEEP = 0x1f5558, CREAM = 0xd8d4c4, INK = 0x15191c, STEEL = 0x9aa2a5, SUN = 0xe8b02e, RED = 0xb63a28;

/** Plain box standing at x, y, z with sharp edges. 12 triangles. */
export const box = (g: Kit, s: SurfaceId, x: number, y: number, z: number, w: number, h: number, d: number, tint: number, bevel = 0) => g.box(s, x, y, z, w, h, d, { solid: false, bevel, tint });
/** Something flat in any colour, off the drinks sheet's plain patches. `lit` is 1 for paint, and past that it shines by itself. */
export function print(g: Kit, pts: V3[], tint: number | V3, lit: number | number[] = 1, cell: DrinkCell | DrinkPart = "plain", at?: V2[]) {
  const [cx, cy, w, h] = typeof cell === "string" ? DRINK_PARTS[cell] : cell, b = batch(g, "drinks"), base = b.pos.length / 3, c = typeof tint === "number" ? rgb(tint) : tint, n = cross(sub(pts[1]!, pts[0]!), sub(pts[2]!, pts[0]!)), L = Math.sqrt(dot(n, n)) || 1, fade = (b.fade ??= []);
  pts.forEach((p, i) => { const [s, t] = at?.[i] ?? [0.5, 0.5]; b.pos.push(p[0], p[1], p[2]); b.nor.push(n[0] / L, n[1] / L, n[2] / L); b.uv.push(mix(cx + 0.75, cx + w - 0.75, s) / DRINK_SHEET, 1 - mix(cy + h - 0.75, cy + 0.75, t) / DRINK_SHEET); b.col.push(c[0], c[1], c[2]); fade.push(typeof lit === "number" ? lit : lit[i]!); });
  for (let i = 1; i < pts.length - 1; i++) b.idx.push(base, base + i, base + i + 1);
}
const WHOLE: V2[] = [[0, 0], [1, 0], [1, 1], [0, 1]];
/** An upright patch facing +z. */
export const plate = (g: Kit, [x0, x1, y0, y1]: Rect, z: number, tint: number, lit: number | number[] = 1, cell: DrinkPart = "plain") => print(g, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], tint, lit, cell);
/** A picture off the drinks sheet, facing +z. */
export const picture = (g: Kit, [x0, x1, y0, y1]: Rect, z: number, cell: DrinkPart, lit = 1, tint = 0xffffff) => print(g, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], tint, lit, cell, WHOLE);
/** A line from a to b, as wide as you say, facing +z. */
export function line(g: Kit, a: V2, b: V2, z: number, wide: number, tint: number, lit = 1) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, x = (-(b[1] - a[1]) / L) * wide * 0.5, y = ((b[0] - a[0]) / L) * wide * 0.5; print(g, [[a[0] - x, a[1] - y, z], [b[0] - x, b[1] - y, z], [b[0] + x, b[1] + y, z], [a[0] + x, a[1] + y, z]], tint, lit); }
/** A dot, facing +z. */
export const dotAt = (g: Kit, x: number, y: number, z: number, r: number, tint: number, lit = 1, n = 8) => print(g, Array.from({ length: n }, (_, i): V3 => { const a = (i / n) * Math.PI * 2; return [x + Math.cos(a) * r, y + Math.sin(a) * r, z]; }), tint, lit);
/** One stroke of a letter, a little longer at both ends so that it meets the next one without a notch. */
export function joined([a, b, c, d]: readonly V2[]): V2[] { const L = Math.hypot(b![0] - a![0], b![1] - a![1]) || 1, e = (Math.hypot(d![0] - a![0], d![1] - a![1]) * 0.21) / L, x = (b![0] - a![0]) * e, y = (b![1] - a![1]) * e; return [[a![0] - x, a![1] - y], [b![0] + x, b![1] + y], [c![0] + x, c![1] + y], [d![0] - x, d![1] - y]]; }
/** Words facing +z, `size` high, from x on, or round it with `mid`. Capitals, digits, - ! and a full stop. */
export function say(g: Kit, text: string, x: number, y: number, z: number, size: number, tint: number, o: { lit?: number; mid?: boolean; bold?: number; s?: SurfaceId } = {}) {
  const x0 = o.mid ? x - textWidth(text, size) / 2 : x, c = rgb(tint);
  for (const q of letters(text, x0, y, size, o.bold ?? 0.16)) { if (q.length > 4) continue; const p = joined(q).map(([u, v]): V3 => [u, v, z]); if (o.s) g.poly(o.s, p, [0, 0, 1], q, tint, false, false); else print(g, p, c, o.lit ?? 1); }
}
/** Which way to go, facing +z: 1 is right and -1 left. */
export function arrow(g: Kit, x: number, y: number, z: number, size: number, way: 1 | -1, tint: number, o: { lit?: number; s?: SurfaceId } = {}) {
  const h = size / 2, tri: V2[] = way > 0 ? [[x + h, y], [x, y + h], [x, y - h]] : [[x - h, y], [x, y - h], [x, y + h]], bar: V2[] = way > 0 ? [[x - h, y - h * 0.32], [x, y - h * 0.32], [x, y + h * 0.32], [x - h, y + h * 0.32]] : [[x, y - h * 0.32], [x + h, y - h * 0.32], [x + h, y + h * 0.32], [x, y + h * 0.32]];
  for (const q of [tri, bar]) { const p = q.map(([u, v]): V3 => [u, v, z]); if (o.s) g.poly(o.s, p, [0, 0, 1], q, tint, false, false); else print(g, p, tint, o.lit ?? 1); }
}

/** Builds something against a wall: +x runs right as you look at it, +z comes out. */
export const hang = (f: Face, u: number, y: number, make: (g: Kit) => void) => placed(f.k, spot(f, u, y, 0), yawOf(f.side), () => make(f.k));
/** The stretches of `from` to `to` that no gap takes. */
export function between(from: number, to: number, gaps: readonly V2[]): V2[] { const out: V2[] = []; let at = from; for (const [a, b] of [...gaps].sort((p, q) => p[0] - q[0])) { if (a - at > 0.05) out.push([at, Math.min(a, to)]); at = Math.max(at, b); } if (to - at > 0.05) out.push([at, to]); return out; }
const RIGHT: Record<Dir, 1 | -1> = { "x+": -1, "x-": 1, "z+": 1, "z-": -1 };
/** A coat of paint on a wall, rubbed and dirtied most along its foot, with nothing where the gaps are. 4 triangles for every 1.5 m. */
export function coat(f: Face, s: SurfaceId, from: number, to: number, y0: number, y1: number, hex: number, gaps: readonly V2[] = [], o: { out?: number; dirt?: number; step?: number } = {}) {
  const c = rgb(hex), dirt = o.dirt ?? 0.4, up = y1 - y0 > 0.4 ? [y0, y0 + (y1 - y0) * 0.35, y1] : [y0, y1], way = RIGHT[f.side];
  for (const [a, b] of between(from, to, gaps)) {
    const n = Math.max(1, Math.round((b - a) / (o.step ?? 1.5))), us = Array.from({ length: n + 1 }, (_, i) => mix(a, b, i / n)); if (way < 0) us.reverse();
    skin(f.k, s, us.map((u) => up.map((y) => spot(f, u, y, o.out ?? 0.012))), { solid: false, soup: false, uv: (i, j) => [us[i]!, up[j]!], tint: (i, j) => { const q = 1 - dirt * (j === 0 ? 0.45 + 0.55 * noise(us[i]! * 0.9 + 7, f.at) : 0.5 * noise(us[i]! * 0.7 + 31, f.at + j * 3)); return [c[0] * q, c[1] * q, c[2] * q * (1 - dirt * 0.08)]; } });
  }
}
/** Goes through as many of a kit's dice as it takes for two things drawn alike to come out differently. */
export const spin = (g: Kit, n: number) => { for (let i = 0; i < n; i++) g.rand(); };
