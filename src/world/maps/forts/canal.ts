/** The canal and what runs under it, as far as it's only looked at. */
import type { Kit } from "../../kit";
import { around, paint, STONE, type Rect } from "../../parts/forms";
import { lump, luck, pare, seen, uneven } from "../../parts/hand";
import { clamp, mix, noise, rgb, skin, smooth, type V3 } from "../../parts/mesh";
import { blade, bottle, scrap } from "../../parts/odds";

const MUD = 0xd0c4a8;
/** How far the water reaches to either side of the middle of the canal at `x`. `x0` and `x1` are where the pool ends. */
const shore = (x: number, x0: number, x1: number, e: 1 | -1) => { const t = Math.min(Math.abs(x - x0) / 2.2, Math.abs(x1 - x) / 2.2, 1); return (0.55 + noise(x * 0.42 + e * 31, e * 5) * 1.15) * Math.sqrt(clamp(t)); };
/** What's left of the water: a pool that wanders, in mud that's still wet round it. The outer edge of the mud is the colour of the dry bed, on the same scan, so it has no edge. */
export function pool(g: Kit, x0: number, x1: number, bed: number, open?: number) {
  const n = Math.round((x1 - x0) / 1.1), base = rgb(MUD), wet = (f: number, a = 1): V3 => [base[0] * f, base[1] * f * a, base[2] * f * a * a], at = (i: number) => mix(x0, x1, i / n), end = (x: number) => (open !== undefined ? Math.abs(x - open) + 9 : 0), Z = (x: number, e: 1 | -1) => { const s = open === x0 ? shore(x, x0 - end(x), x1, e) : shore(x, x0, x1 + (open === x1 ? 9 : 0), e); return s; };
  for (const e of [-1, 1] as const) {
    const rows = [[0, 0.3, 0.92], [0.55, 0.36, 0.95], [1, 0.42, 0.96], [1.28, 0.62, 0.98], [1.9, 1, 1]] as const, P = Array.from({ length: n + 1 }, (_, i) => { const x = e > 0 ? at(i) : at(n - i), s = Z(x, e); return rows.map(([f], j): V3 => [x, bed + 0.008 + (j < 2 ? 0 : j === 2 ? 0.006 : 0.002), e * (j > 2 ? s + (f - 1) * 1.5 : s * f)]).reverse(); });
    skin(g, "cracked", P, { solid: false, uv: (i, j) => [P[i]![j]![0], P[i]![j]![2]], tint: (_i, j) => { const r = rows[4 - j]!; return wet(r[1], r[2]); } });
    const W = Array.from({ length: n + 1 }, (_, i) => { const x = e > 0 ? at(i) : at(n - i), s = Z(x, e); return [[x, bed + 0.026, e * s] as V3, [x, bed + 0.026, 0] as V3]; }); skin(g, "water", W, { solid: false, uv: (i, j) => [W[i]![j]![0], W[i]![j]![2]], tint: (_i, j) => (j ? [0.7, 0.8, 0.7] : [1, 1, 1]) });
  }
}
/** Stones, reeds and what people throw in, where nobody's feet care. */
export function bedClutter(g: Kit, bed: number, pools: readonly (readonly [number, number])[]) {
  for (const [x0, x1] of pools) for (let x = x0 + 1; x < x1; x += 1.35) for (const e of [-1, 1] as const) {
    const l = luck([x, bed, e], 3), z = e * (shore(x, x0, x1, e) + l(0.05, 0.5)), kind = l(), px = x + l(-0.5, 0.5);
    if (kind < 0.45) for (let i = 0, n = 1 + Math.floor(l(0, 3)); i < n; i++) { const r = l(0.06, 0.2), c = rgb(l.pick([0x9a9488, 0x7f7a70, 0xb0a490])), y = l(0.4, 0.7); lump(g, "sandstone", [px + i * l(0.15, 0.3), bed + r * 0.1, z + l(-0.2, 0.2)], [r, r * y, r * l(0.7, 1.2)], (_, j) => [c[0] * (0.55 + j * 0.25), c[1] * (0.55 + j * 0.25), c[2] * (0.5 + j * 0.25)], { seg: 6, rows: 2, yaw: l(0, 6), dent: uneven(l, 0.16) }); }
    else if (kind < 0.8) for (let i = 0; i < 9; i++) blade(g, [px + l(-0.28, 0.28), bed, z + l(-0.16, 0.16)], l(0, 6.28), l(0.3, 0.75), l(0.06, 0.3), 0.012, l.pick([0x6f8a3e, 0x557034, 0x93984c, 0xa89a58]));
    else if (kind < 0.88) bottle(g, [px, bed, z], l, true); else if (kind < 0.94) { const w = l(0.1, 0.16), a = l(0, 6), c = Math.cos(a), s = Math.sin(a); scrap(g, [[px, bed + 0.02, z], [px + c * w, bed + 0.03, z + s * w], [px + c * w - s * w * 1.3, bed + 0.05, z + s * w + c * w * 1.3], [px - s * w * 1.3, bed + 0.02, z + c * w * 1.3]], l.pick([0xe8e0cc, 0xc8b890])); }
  }
}
/** Beyond the gratings: banks for the water to lie between, and the weir that holds it back. */
export function beyond(k: Kit, side: number, bed: number) {
  seen(k, (g) => {
    for (const s of [-1, 1] as const) {
      for (const e of [-1, 1] as const) { const a: V3 = [s * (side + 0.4), bed, e * 7.4], b: V3 = [s * 260, bed, e * 7.4], q: V3[] = [a, b, [b[0], -0.09, b[2]], [a[0], -0.09, a[2]]], uv = q.map((p): [number, number] => [p[0], p[1]]); g.poly("blocks", s * e > 0 ? [...q].reverse() : q, [0, 0, -e], s * e > 0 ? uv.reverse() : uv, 0x9a9488); }
      pare(g, () => g.slab("blocks", s * (side + 0.3), s * (side + 0.72), bed - 0.1, bed + 0.58, -4.42, 4.42, { bevel: 0, solid: false, tint: 0xa8a890 }), (x, y) => y < -0.5 || x * s > 0.5);
    }
  });
}
/** The cistern's own ceiling, since the canal's bed was showing through, with ribs over the pillars. */
export function vault(k: Kit, floor: number, top: number, holes: Rect[]) {
  const m = paint("oldBrick", 0xd8c8bc);
  seen(k, (g) => {
    for (const [a, b, c, d] of around([-8.8, 8.8, -3, 3], holes)) { const nx = Math.max(1, Math.round((b - a) / 1.3)), nz = Math.max(1, Math.round((d - c) / 1.3)), P = Array.from({ length: nx + 1 }, (_, i) => Array.from({ length: nz + 1 }, (_, j): V3 => [mix(a, b, i / nx), top - 0.004, mix(c, d, j / nz)])); skin(g, m.surf, P, { solid: false, uv: (i, j) => [P[i]![j]![2], P[i]![j]![0]], tint: (i, j) => { const p = P[i]![j]!, t = mix(0.5, 1.05, noise(p[0] * 0.6 + 3, p[2] * 0.6)), w = smooth(0.55, 0.85, noise(p[0] * 0.9, p[2] * 0.9 + 40)), c = rgb(m.tint); return [c[0] * t * (1 - 0.35 * w), c[1] * t, c[2] * t * (1 - 0.3 * w)]; } }); }
    for (const x of [-6, 0, 6]) { pare(g, () => g.slab(m.surf, x - 0.24, x + 0.24, top - 0.22, top, -3, 3, { bevel: 0, solid: false, tint: 0xc0b0a4 }), (_x, y, z) => y > 0.5 || Math.abs(z) > 0.5); pare(g, () => g.slab("limewash", x - 0.36, x + 0.36, top - 0.34, top - 0.2, -0.36, 0.36, { bevel: 0, solid: false, tint: STONE }), (_x, y) => y > 0.5); }
  });
}
/** A flex from a lamp up to the ceiling, with a rose where it goes in. */
export const flex = (g: Kit, x: number, z: number, low: number, top: number) => { g.box("enamel", x, low, z, 0.022, top - low, 0.022, { solid: false, bevel: 0, tint: 0x2b3036 }); g.box("enamel", x, top - 0.035, z, 0.12, 0.035, 0.12, { solid: false, bevel: 0, tint: 0x2b3036 }); };
