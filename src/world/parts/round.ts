import type { Kit } from "../kit";
import { MARKS, MARK_SHEET, type MarkId } from "../marks";
import type { V2, V3 } from "./forms";
import { hash, unit } from "./mesh";

/*
 * Dirt and paint for round things: towers, silos, tanks. `parts/wear.ts` does the same for flat walls.
 * It's all pictures: never solid, not in the bake, and the same draw call as everything else off the `wear` sheet.
 */

/** Something round standing up. Give the radius of what's drawn, not of a flat-sided shape inside it. */
export interface Drum { k: Kit; x: number; z: number; r: (y: number) => number }
/** Metres of a bend one flat piece may cover before it cuts into the curve. */
const PIECE = 0.3, /** and how much of a turn, or it would go straight through a thin pole */ TURN = 0.75;

/** Bends part of the sheet round a drum, from angle `a` to `b` and height `y0` to `y1`. Angles run from +x towards +z. `skip` leaves out pieces over an opening. */
function bend(d: Drum, [a, b, y0, y1]: readonly [number, number, number, number], U: (t: number) => number, V: V2, o: { tint?: number; strength?: number; out?: number; skip?: (a: number) => boolean }) {
  const { k } = d, r0 = d.r(y0) + (o.out ?? 0.008), r1 = d.r(y1) + (o.out ?? 0.008), n = Math.max(1, Math.ceil(((b - a) * r0) / PIECE), Math.ceil((b - a) / TURN)), at = (q: number, r: number, y: number): V3 => [d.x + Math.cos(q) * r, y, d.z + Math.sin(q) * r];
  for (let i = 0; i < n; i++) {
    const p = a + ((b - a) * i) / n, q = a + ((b - a) * (i + 1)) / n, m = (p + q) / 2; if (o.skip?.(m)) continue;
    const [u, w] = [U(1 - i / n), U(1 - (i + 1) / n)];
    k.poly("wear", [at(q, r0, y0), at(p, r0, y0), at(p, r1, y1), at(q, r1, y1)], unit([Math.cos(m), (r0 - r1) / (y1 - y0), Math.sin(m)]), [[w, V[0]], [u, V[0]], [u, V[1]], [w, V[1]]], o.tint, false, false);
    const s = k.batches.get("wear")!; for (let j = 0; j < 4; j++) (s.fade ??= []).push(o.strength ?? 1);
  }
}
/** One thing off the sheet, such as a flake of paint or a streak of rust, centred at angle `a` and height `y`. 2 triangles for every 30 cm of width. */
export function roundMark(d: Drum, id: MarkId, a: number, y: number, o: { wide?: number; high?: number; tint?: number; strength?: number; out?: number } = {}) {
  const [x, top, w, h, metres] = MARKS[id], wide = o.wide ?? metres, high = o.high ?? (wide * h) / w, half = wide / 2 / d.r(y), e = 1.5;
  bend(d, [a - half, a + half, y - high / 2, y + high / 2], (t) => (x + e + (w - e * 2) * t) / MARK_SHEET, [1 - (top + h - e) / MARK_SHEET, 1 - (top + e) / MARK_SHEET], o);
}
/** Dirt round the foot, or runs from under a ledge, all the way round. The pattern meets itself where it ends. 2 triangles for every 30 cm. */
export function roundStrip(d: Drum, id: "grime" | "runoff", y: number, high: number, o: { tint?: number; strength?: number; out?: number; skip?: (a: number) => boolean } = {}) {
  const [, top, , h, metres] = MARKS[id], turns = Math.max(1, Math.round((Math.PI * 2 * d.r(y)) / metres)), slide = hash(d.x + y, d.z);
  bend(d, [0, Math.PI * 2, y, y + high], (t) => slide + t * turns, [1 - (top + h - 2) / MARK_SHEET, 1 - (top + 2) / MARK_SHEET], o);
}
