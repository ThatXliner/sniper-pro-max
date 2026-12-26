import type { Kit } from "../kit";
import { MARKS, MARK_SHEET, type MarkId } from "../marks";
import type { SurfaceId } from "../surfaces";
import type { Paint, V2, V3 } from "./forms";
import { clamp, hash, mix, noise, rgb, skin, smooth, unit } from "./mesh";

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

// ---------------------------------------------------------------- the round things themselves
const TAU = Math.PI * 2;
/** Whatever `make` builds is only for looking at: bullets, feet and the bake never hear of it. The other way round from `unseen`. */
export function drawn(k: Kit, make: () => void) { const real = k.soup; k.soup = { pos: [], surface: [], albedo: [], solid: [] }; try { make(); } finally { k.soup = real; } }
/**
 * How far out to draw a curve over a solid of `n` flat sides whose corners are at `r`: just inside the flats.
 * Any farther out and it hides the bullet holes, which sit on the solid. This way they stand off it, by `r * (1 - cos(pi / n))` at the corners and nothing in the middle of a side.
 */
export const within = (r: number, n: number) => r * Math.cos(Math.PI / n) - 0.003;

export interface Coat {
  /** the paint, or the paint at a height. With one that changes, `bands` says where, so the edge stays sharp */ tint: number | ((y: number) => number); bands?: number[];
  sides?: number; /** metres between rows, for the dirt to change over */ step?: number;
  /** openings, asked at the middle of each piece. Angles run from +x toward +z */ skip?: (a: number, y: number) => boolean; /** heights where an opening begins or ends */ cuts?: number[];
  /** things over it that drip: how high, how far down the runs get, how bad */ ledges?: readonly (readonly [y: number, reach: number, much?: number])[];
  /** where rain splashes mud up it */ foot?: number;
  /** how tired it is, 1 for fifty winters */ wear?: number; /** the runs under a ledge. Rust unless told otherwise */ run?: V3; /** which way the weather comes from */ lee?: number; crease?: number; seed?: number;
}
/**
 * A true curve with years on it, to draw over something round built of flat sides: hide those with `unseen` and put this `within` them.
 * `line` is its outline as [radius, height]. Up the outside of a wall, outward under an overhang, inward over a top.
 */
export function coat(k: Kit, s: SurfaceId, x: number, z: number, line: readonly V2[], o: Coat) {
  const M = o.sides ?? 96, step = o.step ?? 0.32, wear = o.wear ?? 1, seed = o.seed ?? 0, lee = o.lee ?? 0.9, run = o.run ?? [0.27, 0.1, 0.035], paintAt = typeof o.tint === "function" ? o.tint : () => o.tint as number, marks = [...(o.bands ?? []), ...(o.cuts ?? [])];
  // rows often enough for the dirt, and one wherever the paint changes or an opening starts
  const rows: V2[] = [line[0]! as V2]; for (let i = 0; i + 1 < line.length; i++) { const [r0, y0] = line[i]!, [r1, y1] = line[i + 1]!, n = Math.max(1, Math.round(Math.hypot(r1 - r0, y1 - y0) / step)), ts = new Set(Array.from({ length: n }, (_, j) => (j + 1) / n)); for (const y of marks) { const t = (y - y0) / (y1 - y0); if (t > 0.001 && t < 0.999) { for (const q of ts) if (q < 1 && Math.abs(q - t) * Math.abs(y1 - y0) < 0.1) ts.delete(q); ts.add(t); } } for (const t of [...ts].sort((a, b) => a - b)) rows.push([mix(r0, r1, t), mix(y0, y1, t)]); }
  const cut = [0, ...rows.flatMap(([, y], j) => (j && j < rows.length - 1 && o.bands?.some((b) => Math.abs(b - y) < 1e-6) ? [j] : [])), rows.length - 1];
  for (let c = 0; c + 1 < cut.length; c++) {
    const part = rows.slice(cut[c]!, cut[c + 1]! + 1), coatOf = rgb(paintAt((part[0]![1] + part.at(-1)![1]) / 2));
    const worn = (i: number, j: number): V3 => {
      const n = i % M, a = (-n / M) * TAU, [r, y] = part[j]!, u = Math.cos(a) * r * 0.7 + seed, v = Math.sin(a) * r * 0.7, side = 0.6 + 0.4 * Math.cos(a - lee), blotch = smooth(0.3, 0.8, noise(u * 0.8 + 40, v * 0.8 + y * 0.45 + 40)), under = (lid: number, reach: number) => (y < lid + 0.01 ? smooth(lid - reach * (0.35 + hash(n, 9 + seed)), lid, y) : 0);
      const wet = (o.ledges ?? []).reduce((q, [lid, reach, much = 1]) => q + under(lid, reach) * much, 0), drip = clamp(wet) * smooth(0.42, 0.95, hash(n, 5 + seed)) * (0.7 + 0.3 * side), soot = clamp(wet) * 0.24, foot = o.foot === undefined ? 0 : (1 - smooth(o.foot - 0.1, o.foot + 1 + blotch * 1.3 + hash(n, 2 + seed) * 0.5, y)) * 0.72, bare = smooth(0.66, 0.8, noise(u * 2.1 + 80, v * 2.1 + y * 1.7 + 80)) * side * 0.6, dull = 1 - (0.34 * blotch * side + 0.1 * hash(n, j + c * 31)) * wear;
      return coatOf.map((p, i3) => { let q = p * dull; for (const [w, to] of [[bare * wear, [0.44, 0.42, 0.38]], [foot, [0.25, 0.22, 0.16]], [soot, [0.2, 0.19, 0.17]], [drip * 0.85, run]] as const) q += (to[i3]! - q) * w; return q; }) as V3;
    };
    skin(k, s, Array.from({ length: M }, (_, i) => { const a = (-i / M) * TAU; return part.map(([r, y]): V3 => [x + Math.cos(a) * r, y, z + Math.sin(a) * r]); }), { closed: true, solid: false, soup: false, crease: o.crease ?? 0.5, tint: worn, ...(o.skip ? { skip: (i: number, j: number) => o.skip!((((-(i + 0.5) / M) % 1) + 1) * TAU, (part[j]![1] + part[j + 1]![1]) / 2) } : {}) });
  }
}
/** A bent tube, level, from angle `a` to `b`. */
export function hoop(k: Kit, s: SurfaceId, x: number, y: number, z: number, r: number, thick: number, tint: number | ((i: number) => V3), a = 0, b = TAU, seg = 6) {
  const n = Math.max(3, Math.ceil(((b - a) / TAU) * 96)), full = b - a > TAU - 1e-6, P = Array.from({ length: full ? n : n + 1 }, (_, i) => { const t = b - ((b - a) * i) / n; return Array.from({ length: seg + 1 }, (_, j): V3 => { const q = (j / seg) * TAU - Math.PI, R = r + Math.cos(q) * thick; return [x + Math.cos(t) * R, y + Math.sin(q) * thick, z + Math.sin(t) * R]; }); });
  skin(k, s, P, { closed: full, solid: false, soup: false, crease: -1, tint: typeof tint === "number" ? tint : (i) => tint(i) });
}
/** A handrail bent to a curve, for over one whose real rails are straight: hide those with `unseen`. From angle `a` to `b`. */
export function roundRail(k: Kit, x: number, y: number, z: number, r: number, a: number, b: number, tint: number, high = 1) {
  const base = rgb(tint), old = (h: number) => (i: number): V3 => { const w = smooth(0.55, 0.85, noise(i * 0.7 + h * 9, y + h * 5)) * 0.8, d = 0.82 + 0.18 * hash(i, h * 10); return [0, 1, 2].map((c) => mix(base[c]! * d, [0.24, 0.1, 0.045][c]!, w)) as V3; };
  for (const [h, t] of [[high - 0.025, 0.026], [high * 0.52, 0.016], [0.1, 0.016]] as const) hoop(k, "enamel", x, y + h, z, r, t, old(h), a, b);
  const n = Math.max(1, Math.round(((b - a) * r) / 1.3)); drawn(k, () => { for (let i = 0; i <= n; i++) { const t = a + ((b - a) * i) / n, px = x + Math.cos(t) * r, pz = z + Math.sin(t) * r; k.cyl("enamel", px, y, pz, 0.022, 0.022, high - 0.02, 6, { solid: false, caps: false, tint }); k.cyl("rust", px, y, pz, 0.055, 0.05, 0.018, 8, { solid: false, tint: 0xc8a090 }); } });
}

export interface Bow {
  /** how much of a turn one flat side of the solid spans */ side: number;
  /** the paint, or the paint at an angle and a height */ tint?: number | ((a: number, y: number) => number); /** faces nobody sees */ bare?: readonly ("in" | "out" | "top" | "under" | "ends")[]; /** metres between rows up the sides, for a tint that changes */ step?: number;
}
/**
 * Part of a ring drawn as a true curve: from radius `q0` to `q1`, height `h0` to `h1`, angle `a0` to `a1`, round `c`. For one the solids make out of flat blocks, which you hide with `unseen`.
 * The outside lies just inside the flats and the hollow side just behind them, so bullet holes show on both. At a loose end it follows the last flat out to the corner, and meets whatever straight thing is there.
 */
export function bow(k: Kit, m: Paint, c: V3, [q0, q1]: V2, [h0, h1]: V2, [a0, a1]: V2, o: Bow) {
  const full = a1 - a0 > TAU - 1e-6, half = o.side / 2, bare = (f: NonNullable<Bow["bare"]>[number]) => o.bare?.includes(f) ?? false, fine = 2 * Math.acos(1 - 0.008 / Math.max(q1, 0.1)), n = Math.max(2, Math.ceil((a1 - a0) / (half > 0.02 ? Math.min(fine, half) : fine))), tintOf = o.tint;
  const outer = (a: number) => { const e = full ? half : Math.min(a - a0, a1 - a, half); return (q1 * Math.cos(half)) / Math.cos(half - e) - 0.003; }, inner = q0 < 0.02 ? q0 : q0 + 0.003, P = (a: number, r: number, h: number): V3 => [c[0] + Math.cos(a) * r, c[1] + h, c[2] + Math.sin(a) * r], A = (i: number) => mix(a0, a1, i / n);
  const paintAt = (a: number, h: number) => (typeof tintOf === "function" ? tintOf(a, h) : tintOf ?? m.tint), rows = Math.max(1, Math.round((h1 - h0) / (o.step ?? 99))), cols = full ? n : n + 1;
  for (const out of [true, false]) { if (bare(out ? "out" : "in") || (!out && q0 < 0.02)) continue; const at = (i: number) => A(out ? n - i : i), R = (a: number) => (out ? outer(a) : inner); skin(k, m.surf, Array.from({ length: cols }, (_, i) => Array.from({ length: rows + 1 }, (_, j) => P(at(i), R(at(i)), mix(h0, h1, j / rows)))), { closed: full, solid: false, soup: false, crease: 0.5, tint: typeof tintOf === "function" ? (i, j) => rgb(paintAt(at(i), mix(h0, h1, j / rows))) : tintOf ?? m.tint, uv: (i, j) => [at(i) * q1 * (out ? -1 : 1), c[1] + mix(h0, h1, j / rows)] }); }
  const plate = (up: boolean) => { const h = up ? h1 : h0; for (let i = 0; i < n; i++) { const a = A(i), b = A(i + 1), l = [P(a, outer(a), h), P(b, outer(b), h), P(b, inner, h), P(a, inner, h)], f = up ? l.reverse() : l; k.poly(m.surf, f, [0, up ? 1 : -1, 0], f.map((p) => [p[0], up ? -p[2] : p[2]]), paintAt((a + b) / 2, h), false, false); } };
  if (!bare("top")) plate(true); if (!bare("under")) plate(false);
  if (!full && !bare("ends")) for (const e of [-1, 1]) { const a = e < 0 ? a0 : a1, f = [P(a, q0, h0), P(a, q1, h0), P(a, q1, h1), P(a, q0, h1)]; if (e < 0) f.reverse(); k.poly(m.surf, f, [-Math.sin(a) * e, 0, Math.cos(a) * e], f.map((p) => [Math.hypot(p[0] - c[0], p[2] - c[2]), p[1]]), paintAt(a, h0), false, false); }
}
/** The stretches of a ring of `n` sides, starting at angle `from`, that `has` says are there. As angles, for `bow`. */
export function runs(n: number, has: (i: number) => boolean, from = 0): V2[] {
  const all = Array.from({ length: n }, (_, i) => has(i)), gap = all.indexOf(false), out: V2[] = [], A = (i: number) => from + (i / n) * TAU; if (gap < 0) return [[from, from + TAU]];
  for (let j = 1; j <= n; j++) { if (!all[(gap + j) % n]) continue; let e = j; while (all[(gap + e + 1) % n] && e < j + n) e++; out.push([A(gap + j), A(gap + e + 1)]); j = e; } return out;
}
