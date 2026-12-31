/** Walls laid a stone at a time, for ruins you can walk right up to. It's only what you see: feet and bullets meet the plain wall it goes over. */
import type { Kit } from "../kit";
import { shade } from "../steelwork";
import type { Paint, V3 } from "./forms";
import { noise } from "./ground";
import { luck, stain, type Luck } from "./hand";

export interface Gap { at: number; w: number; h: number; sill?: number }
export interface Broken { axis: "x" | "z"; fixed: number; a: number; b: number; y: number; thick: number; holes: readonly Gap[]; /** how high what's left of it is, from one end to the other */ tops: readonly { u0: number; u1: number; top: number }[] }
/** Metres a stone's edges are worn back, and how far the mortar is behind their faces. */
const WORN = 0.028, SUNK = 0.05;

/** Rock as it comes is darker than the stone people build with, so it's let up this much, a little warm. */
export const PALE: V3 = [2.15, 1.98, 1.72];

type Out = readonly [along: number, up: number, out: number];
/** One stone: `u0` to `u1` along the wall, `v0` to `v1` up it, and from the middle of the wall out to `face`. Its corners are knocked about and its edges shaded round, so it looks hewn and not sawn. `bare` is which of its sides nothing is up against: start, end, top, and the one in the middle of the wall. */
function stone(k: Kit, w: Broken, l: Luck, side: 1 | -1, [u0, u1, v0, v1]: readonly [number, number, number, number], face: number, tint: number, bare: readonly [boolean, boolean, boolean, boolean], surf: Paint["surf"]) {
  const at = ([u, v, o]: Out): V3 => (w.axis === "x" ? [u, v, w.fixed + o * side] : [w.fixed + o * side, v, u]), turn = ([u, v, o]: Out): V3 => { const n = Math.hypot(u, v, o); return w.axis === "x" ? [u / n, v / n, (o * side) / n] : [(o * side) / n, v / n, u / n]; };
  const j = Math.min(0.035, (v1 - v0) * 0.16, (u1 - u0) * 0.16), wu = Math.min(WORN, (u1 - u0) * 0.15), wv = Math.min(WORN, (v1 - v0) * 0.15), lift = (u: number, v: number) => v + (noise(u * 0.8 + w.fixed, v * 0.9 + 5) - 0.5) * 0.16 * Math.min(1, Math.max(0, v - w.y)), c = [[u0, lift(u0, v0), -1, -1], [u1, lift(u1, v0), 1, -1], [u1, lift(u1, v1), 1, 1], [u0, lift(u0, v1), -1, 1]] as const, mu = l(0, 40), mv = l(0, 40), flip = (side > 0) === (w.axis === "x");
  const back = c.map(([u, v, a, b]): Out => [u - a * l(0.004, j * 0.7), v - b * l(0.004, j * 0.6), face - WORN * l(0.9, 1.7)]), front = back.map(([u, v], i): Out => [u - c[i]![2] * wu * l(0.6, 1.5), v - c[i]![3] * wv * l(0.5, 1.2), face + l(-0.012, 0.012)]);
  const put = (p: readonly Out[], n: readonly Out[]) => { const q = p.map(at), m = n.map(turn), uv = p.map(([u, v, o]): [number, number] => [u + mu + o * 0.7, v + mv + o * 0.7]); if (!flip) { q.reverse(); m.reverse(); uv.reverse(); } k.poly(surf, q, m, uv, tint, false, false); };
  const fn = c.map(([, , a, b]): Out => [a * 0.3, b * 0.3, 1]), bn = c.map(([, , a, b]): Out => [a, b, 0.75]);
  put(front, fn); for (let i = 0; i < 4; i++) { const e = (i + 1) % 4; put([back[i]!, back[e]!, front[e]!, front[i]!], [bn[i]!, bn[e]!, fn[e]!, fn[i]!]); }
  // the sides that show go right back to the middle of the wall
  for (const [on, i, n] of [[bare[0], 3, [-1, 0.1, 0.15]], [bare[1], 1, [1, 0.1, 0.15]], [bare[2], 2, [0, 1, 0.15]]] as const) if (on) { const e = (i + 1) % 4, p = back[i]!, q = back[e]!; put([[p[0], p[1], -0.01], [q[0], q[1], -0.01], q, p], [n, n, n, n]); }
  if (bare[3]) put([1, 0, 3, 2].map((i): Out => [back[i]![0], back[i]![1], -0.01]), [0, 0, 0, 0].map((): Out => [0, 0, -1]));
}
/** Lays the whole of a broken wall, both faces of it, in courses that run its length. */
export function laid(k: Kit, w: Broken, m: Paint) {
  const l = luck(w.axis === "x" ? [w.a, w.y, w.fixed] : [w.fixed, w.y, w.a], 91), half = w.thick / 2, high = Math.max(...w.tops.map((t) => t.top)), hue = [0xe8dcc8, 0xd2c8b8, 0xf6ecdc, 0xc4bcb0, 0xdccbb0];
  const topAt = (u: number) => (w.tops.find((t) => u <= t.u1) ?? w.tops[w.tops.length - 1]!).top;
  // the mortar and small stuff in the middle, a little behind the stones
  stain(k, () => w.tops.forEach(({ u0, u1, top }, i) => { k.wall(m.surf, w.axis, w.fixed, u0 + (i ? 0 : SUNK), u1 - (i < w.tops.length - 1 ? 0 : SUNK), w.y, w.y + top - 0.1, w.thick - SUNK * 2, w.holes.map((g) => ({ at: Math.max(u0, g.at - g.w / 2 - SUNK), to: Math.min(u1, g.at + g.w / 2 + SUNK), g })).filter((c) => c.to - c.at > 0.01).map(({ at, to, g }) => ({ at: (at + to) / 2, w: to - at, h: g.h + 0.02, sill: g.sill && g.sill - 0.02 })), { tint: 0xb0a48e }); }), () => PALE);
  const rows: [number, number][] = []; for (let v = -0.06; v < high + 0.1; ) { const h = l(0.16, 0.36); rows.push([v, v + h]); v += h; }
  // courses meet the bottoms and tops of the openings, as they would if somebody had built them
  for (const g of w.holes) for (const edge of [g.sill ?? 0, (g.sill ?? 0) + g.h]) if (edge > 0.05) { let best = 0; rows.forEach((r, i) => { if (Math.abs(r[1] - edge) < Math.abs(rows[best]![1] - edge)) best = i; }); if (rows[best + 1] && edge - rows[best]![0] > 0.09 && rows[best + 1]![1] - edge > 0.09) { rows[best]![1] = edge; rows[best + 1]![0] = edge; } }
  // the long stone over each opening, as far along as there's still wall on it
  const beams = w.holes.flatMap((g) => { const v = (g.sill ?? 0) + g.h, on = (u: number) => u > w.a && u < w.b && topAt(u) > v + 0.14, l0 = g.at - g.w / 2, l1 = g.at + g.w / 2; let u0 = Infinity, u1 = -Infinity; for (let u = l0 - 0.24; u <= l1 + 0.25; u += 0.04) if (on(u)) { u0 = Math.min(u0, u); u1 = Math.max(u1, u); } return u1 - u0 > 0.3 ? [{ u0, u1, v }] : []; });
  const holeAt = (u0: number, u1: number, v0: number, v1: number) => w.holes.find((g) => { const lo = g.sill ?? 0; return u1 > g.at - g.w / 2 + 0.01 && u0 < g.at + g.w / 2 - 0.01 && v1 > lo + 0.05 && v0 < lo + g.h - 0.05; });
  stain(k, () => { for (const side of [1, -1] as const) {
    let under: [number, number][] = [[w.a, w.b]]; const course = rows.map(([v0, v1]) => { const out: [number, number][] = [], ends = [w.a, ...w.holes.filter((g) => holeAt(g.at - 0.01, g.at + 0.01, v0, v1)).sort((p, q) => p.at - q.at).flatMap((g) => [g.at - g.w / 2, g.at + g.w / 2]), w.b];
      for (let e = 0; e < ends.length; e += 2) { const from = ends[e]!, to = ends[e + 1]!; for (let u = from; u < to - 0.02; ) { let n = u + (l.one(4) ? l(0.6, 0.9) : l(0.24, 0.56)) * (0.7 + (v1 - v0) * 1.4); /* no slivers at the end of a run */ if (to - n < 0.17) n = to; out.push([u, n]); u = n; } }
      // what's left of it: a stone goes with the top of the wall under it, give or take
      const rest = [...under, ...beams.filter((b) => b.v > v0 - 0.12 && b.v < v0 + 0.12).map((b): [number, number] => [b.u0, b.u1])], held = (u0: number, u1: number) => rest.reduce((n, [p, q]) => n + Math.max(0, Math.min(q, u1) - Math.max(p, u0)), 0) > (u1 - u0) * 0.55;
      return (under = out.filter(([u0, u1]) => (v0 + v1) / 2 < topAt((u0 + u1) / 2) + (v0 < 0.3 ? 1 : l(-0.13, 0.09)) && held(u0, u1))); });
    course.forEach((stones, r) => { const [v0, v1] = rows[r]!, over = course[r + 1] ?? []; stones.forEach(([u0, u1], i) => {
      const covered = over.reduce((s, [p, q]) => s + Math.max(0, Math.min(q, u1) - Math.max(p, u0)), 0) > (u1 - u0) * 0.98, top = !covered, big = l.one(9), tint = shade(l.pick(hue), l(0.72, 1.06));
      const face = () => half + (big ? l(0.015, 0.045) : l(-0.035, 0.02)), sides = [stones[i - 1]?.[1] !== u0, stones[i + 1]?.[0] !== u1] as const, cut = v1 - v0 > 0.2 && l.one(2) ? v0 + (v1 - v0) * l(0.35, 0.65) : 0, slip = u1 - u0 > 0.6 ? l(0.35, 0.65) : 0;
      const put = (a: number, b: number, c: number, d: number, up: boolean, s: boolean, e: boolean, t = shade(tint, l(0.9, 1.08))) => stone(k, w, l, side, [a + 0.006, b - 0.006, c + w.y + 0.005, d + w.y - 0.005], face(), t, [s, e, up, d > topAt((a + b) / 2) - 0.5], m.surf);
      // some of a course is two thin ones, one on the other, and the top one may be two again
      if (!cut) put(u0, u1, v0, v1, top, ...sides); else { put(u0, u1, v0, cut, false, ...sides); if (slip) { const u = u0 + (u1 - u0) * slip; put(u0, u, cut, v1, top, sides[0], false); put(u, u1, cut, v1, top, false, sides[1]); } else put(u0, u1, cut, v1, top, ...sides); } }); });
  }
  for (const b of beams) for (const side of [1, -1] as const) stone(k, w, l, side, [b.u0, b.u1, w.y + b.v - 0.02, w.y + b.v + 0.21], half + 0.05, shade(hue[2]!, l(0.9, 1)), [true, true, true, true], m.surf); }, () => PALE);
}
