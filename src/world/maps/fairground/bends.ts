import type { Kit } from "../../kit";
import type { SurfaceId } from "../../surfaces";
import { flat } from "../../shapes";
import type { Luck } from "../../parts/hand";
import { add, skin, type V2, type V3 } from "../../parts/mesh";
import { write } from "../../parts/odds";

/** Round things that look round: everything here is drawn about the y axis, with the light running smoothly over it. Angles run from +x towards +z. */
export const TAU = Math.PI * 2;
export const ring = (a: number, r: number, y: number): V3 => [Math.cos(a) * r, y, Math.sin(a) * r];
export const dim = (c: V3, f: number): V3 => [c[0] * f, c[1] * f, c[2] * f];
/** Wrapped all the way round, `n` pieces to the turn, through [radius, height] from the bottom up seen from outside. */
export const wrap = (g: Kit, s: SurfaceId, n: number, line: (i: number) => readonly V2[], tint: (i: number, j: number) => V3, crease = 0.6) => skin(g, s, Array.from({ length: n }, (_, i) => line(i).map(([r, y]) => ring(-(i / n) * TAU, r, y))), { solid: false, soup: false, closed: true, crease, sharp: true, tint });

const clip = (pts: V2[], y: number, up: 1 | -1): V2[] => pts.flatMap((p, i) => { const q = pts[(i + 1) % pts.length]!, a = (p[1] - y) * up, b = (q[1] - y) * up, cut: V2[] = a * b < 0 ? [[p[0] + ((q[0] - p[0]) * a) / (a - b), y]] : []; return a >= 0 ? [p, ...cut] : cut; });
/** Barber's stripes up a drum. They climb by `rise` for every turn, are `band` high, and keep a clean edge. `span` gives the foot and the top at a piece, or nothing where there's a hole. */
export function barber(g: Kit, s: SurfaceId, r: number, n: number, band: number, rise: number, tints: readonly number[], span: (a: number) => V2 | null) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, b = ((i + 1) / n) * TAU, at = span((a + b) / 2); if (!at) continue; const [lo, hi] = at, y0 = (i / n) * rise, y1 = ((i + 1) / n) * rise;
    for (let j = Math.floor((lo - y1) / band); j * band + y0 < hi; j++) {
      const f = clip(clip([[b, j * band + y1], [a, j * band + y0], [a, (j + 1) * band + y0], [b, (j + 1) * band + y1]], lo, 1), hi, -1); if (f.length < 3) continue;
      g.poly(s, f.map(([q, y]) => ring(q, r, y)), f.map(([q]) => ring(q, 1, 0)), f.map(([q, y]): V2 => [-q * r, y]), tints[((j % tints.length) + tints.length) % tints.length]!, false, false);
    }
  }
}
/** Words painted round a drum, a letter at a time, their middle at angle `a`. `climb` is how much higher they get for each radian. */
export function round(g: Kit, text: string, a: number, r: number, y: number, high: number, tint: number, o: { climb?: number; l?: Luck; thick?: number; s?: SurfaceId } = {}) { const step = (high * 0.71) / r; [...text].forEach((ch, i) => { const d = ((text.length - 1) / 2 - i) * step * (g.mirrored ? -1 : 1), m = a + d; if (ch !== " ") write(g, ch, ring(m, r, y + d * (o.climb ?? 0)), [Math.sin(m), 0, -Math.cos(m)], [0, 1, 0], high, tint, { middle: true, s: o.s ?? "enamel", thick: o.thick, l: o.l }); }); }
/** Eight petals painted on something round. */
export function rosette(g: Kit, m: number, r: number, y: number, s: number, tint: number) { const o = ring(m, r, y), P = (a: number, d: number): V3 => add(o, [Math.sin(m) * Math.cos(a) * d, Math.sin(a) * d, -Math.cos(m) * Math.cos(a) * d]); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; flat(g, "enamel", [P(a, 0.02), P(a - 0.3, s * 0.62), P(a, s), P(a + 0.3, s * 0.62)], tint, false); } }
/** A striped top with a gold edge and a scalloped hem, seen from above and below: `r` out to the eaves at `y`, `up` to its point. `n` scallops, and a stripe for each. */
export function canopy(g: Kit, r: number, y: number, up: number, drop: number, n: number, tints: readonly [V3, V3], gold: V3, liner: V3) {
  const m = n * 2, pick = (i: number, by: number) => tints[Math.floor(i / by) % 2]!, hem = (i: number) => y - drop + (i % 4 === 0 ? 0.05 : i % 2 ? 0.01 : 0); wrap(g, "paint", m, () => [[r, y + 0.02], [0.03, y + up]], (i) => pick(i, 2), 0.3); wrap(g, "enamel", m, () => [[r + 0.01, y - 0.02], [r + 0.045, y + 0.01], [r - 0.02, y + 0.035]], () => gold);
  wrap(g, "paint", n * 4, (i) => [[r + 0.01, hem(i)], [r + 0.01, hem(i) + 0.025], [r + 0.01, y]], (i, j) => (j ? pick(i + 4, 4) : gold)); skin(g, "paint", Array.from({ length: m }, (_, i) => [ring((i / m) * TAU, r - 0.005, hem(i * 2)), ring((i / m) * TAU, r - 0.005, y), ring((i / m) * TAU, 0.05, y + up - 0.03)]), { solid: false, soup: false, closed: true, crease: 0.5, sharp: true, tint: (i, j) => (j ? dim(liner, Math.floor(i / 2) % 2 ? 1 : 0.72) : dim(liner, 0.9)) });
}
