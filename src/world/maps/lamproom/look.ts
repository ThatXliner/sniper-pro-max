import type { Kit } from "../../kit";
import type { SurfaceId } from "../../surfaces";
import { IRON, paint, pole, type V2, type V3 } from "../../parts/forms";
import { lathe } from "../../parts/hand";
import { jar } from "../../parts/lamps";
import { clamp, hash, limb, mix, noise, rgb, skin, smooth } from "../../parts/mesh";
import { coat, within } from "../../parts/round";
import { rail } from "../../parts/ways";

/*
 * The lighthouse as you see it. Nothing here is solid: `tower.ts` has the blocks that stop you, and every curve lies just inside them so bullet holes show.
 * Angles run from +x toward +z, like everywhere on the tower.
 */
export interface Shell { base: number; rise: number; wind: number; inner: number; gallery: number; lamp: number; outer: (y: number) => number; /** the openings in sector `i` of 24 */ holes: (i: number) => [number, number][]; colour: (y: number) => number }
const TAU = Math.PI * 2, N = 24, sector = TAU / N, WHITE = 0xfbf7ee, RED = 0xc63a2e, BRASS = 0xc8963c, FRAME = 0xc8ccd0, GLASS = 0xd0e6e0;
const at = (a: number, r: number, y: number): V3 => [Math.cos(a) * r, y, Math.sin(a) * r];

interface Sweep { m?: number; a?: V2; /** seen from the middle, not from outside */ inside?: boolean; tint?: number | ((i: number, j: number) => V3); skip?: (a: number, y: number) => boolean; /** lies flat, so its texture runs straight across it */ flat?: boolean; crease?: number }
/** An outline of [radius, height] swept round the tower. For the outside of things: up a wall, outward along an underside, inward over a top. For the inside it's the other way about. */
function sweep(g: Kit, s: SurfaceId, line: readonly V2[], o: Sweep = {}) {
  const [a0, a1] = o.a ?? [0, TAU], full = a1 - a0 > TAU - 1e-6, m = o.m ?? 72, A = (i: number) => (o.inside ? mix(a0, a1, i / m) : mix(a1, a0, i / m)), P = Array.from({ length: full ? m : m + 1 }, (_, i) => line.map(([r, y]) => at(A(i), r, y)));
  skin(g, s, P, { closed: full, solid: false, soup: false, crease: o.crease ?? 0.6, tint: o.tint, ...(o.flat ? { uv: (i: number, j: number): V2 => { const p = P[i % P.length]![j]!; return [p[0], p[2]]; } } : {}), ...(o.skip ? { skip: (i: number, j: number) => o.skip!(A(i + 0.5), (line[j]![1] + line[j + 1]![1]) / 2) } : {}) });
}
export const edge = (g: Kit, line: V2[], s: SurfaceId, tint: number) => sweep(g, s, line, { tint });
/** One flat piece across the thickness of a wall, at angle `a`, looking along `way`. */
function cheek(g: Kit, s: SurfaceId, a: number, r0: V2, r1: V2, y: V2, way: 1 | -1, tint: number) { const f = [at(a, r0[0], y[0]), at(a, r1[0], y[0]), at(a, r1[1], y[1]), at(a, r0[1], y[1])], u: V2[] = [[r0[0], y[0]], [r1[0], y[0]], [r1[1], y[1]], [r0[1], y[1]]]; if (way < 0) { f.reverse(); u.reverse(); } g.poly(s, f, [-Math.sin(a) * way, 0, Math.cos(a) * way], u, tint, false, false); }

export function look(g: Kit, t: Shell) { hall(g, t); openings(g, t); for (const s of [0, 1]) stair(g, t, s * Math.PI); gallery(g, t); lantern(g, t.base + t.rise + t.lamp + 0.18); }

/** The inside of the wall, the post up the middle, and the floor, which goes on outside as a doorstep all the way round. */
function hall(g: Kit, t: Shell) {
  const { base, rise, lamp, inner } = t, deck = base + rise, top = deck + lamp, r = inner + 0.003, open = Array.from({ length: N }, (_, i) => t.holes(i)), cuts = [...new Set([base, base + 2.4, base + 2.9, base + 5.3, base + 6.4, base + 7.8, base + 8.3, base + 10.4, deck, deck + 2.25, top])];
  for (const [y0, y1] of [[base, base + 2.9], [base + 2.9, base + 5.3], [base + 5.3, base + 8.3], [base + 8.3, base + 10.4], [base + 10.4, top]] as const) { const c = rgb(t.colour((y0 + y1) / 2)), rows = cuts.filter((y) => y >= y0 && y <= y1); sweep(g, "paint", rows.map((y): V2 => [r, y]), { m: 36, inside: true, tint: (i, j) => { const v = 0.8 + 0.2 * noise(i * 0.9, rows[j]! * 1.3) - (rows[j]! < base + 0.1 ? 0.25 : 0); return [c[0] * v, c[1] * v, c[2] * v]; }, skip: (a, y) => open[Math.floor(a / sector) % N]!.some(([p, q]) => y > p && y < q) }); }
  coat(g, "paint", 0, 0, [[within(0.7, 16), base], [within(0.7, 16), top]], { tint: 0xe8e0d0, sides: 24, step: 1.7, foot: base, wear: 0.7 }); sweep(g, "concrete", [[0.6, top], [r, top]], { m: 48, flat: true, tint: 0xe0ddd4 });
  // cast in two rings of slabs, each its own mix, with tar in the joints
  const tone = (j: number) => (i: number) => rgb(0xd8d4cc, 0.86 + 0.2 * hash(Math.floor(i / 3) + j * 31, 7)); for (const [j, [a, b]] of [[0.6, inner], [inner, 5.05]].entries()) for (let i = 0; i < N; i += j ? 1.5 : 3) { const w = j ? 1.5 : 3, c = tone(j)(i * 2); sweep(g, "concrete", [[b!, base + 0.015], [a!, base + 0.015]], { m: w * 2, a: [i * sector, (i + w) * sector], flat: true, tint: () => c }); }
  sweep(g, "concrete", [[5.24, base - 0.12], [5.13, base], [5.05, base + 0.015]], { tint: 0xc8c4bc }); for (let i = 0; i < 16; i++) { const a = i * sector * 1.5, p = 0.012, q: V3[] = [at(a - p / 3, inner + 0.6, base + 0.018), at(a + p / 3, inner + 0.6, base + 0.018), at(a + p / 5, 5.06, base + 0.018), at(a - p / 5, 5.06, base + 0.018)]; g.poly("concrete", q, [0, 1, 0], q.map((v): V2 => [v[0], v[2]]), 0x4a4844, false, false); }
}

/** A dressed frame round every door and window, bent to the wall it's set in. */
function openings(g: Kit, t: Shell) {
  const { base, rise, inner } = t, deck = base + rise, r0 = inner + 0.003, face = (y: number) => within(t.outer(y), N);
  for (const s of [0, 12]) for (const [i0, i1, lo, hi, over, sill] of [[5, 7, base, base + 2.4, 0.26, 0], [1, 3, deck, deck + 2.25, 0.18, 0], [11, 12, base + 6.4, base + 7.8, 0.2, 0.12]] as const) {
    const a = (i0 + s) * sector, b = (i1 + s) * sector, w = 0.2 / t.outer(lo), R = (y: number, o: number) => face(y) + o, m = 4 * (i1 - i0), dark = 0xd8d0c0;
    for (const [c, way] of [[a, 1], [b, -1]] as const) { // the way through, the frame's face and its far side
      cheek(g, "paint", c, [r0, r0], [R(lo, 0), R(hi, 0)], [lo, hi], way, dark); cheek(g, "concrete", c, [R(lo, -0.004), R(hi, -0.004)], [R(lo, 0.07), R(hi, 0.07)], [lo, hi], way, FRAME);
      const far = c - way * w, l = Math.min(c, far), h = Math.max(c, far); sweep(g, "concrete", [[R(lo, 0.07), lo], [R(hi, 0.07), hi]], { m: 1, a: [l, h], tint: FRAME }); cheek(g, "concrete", far, [R(lo, -0.03), R(hi, -0.03)], [R(lo, 0.07), R(hi, 0.07)], [lo, hi], (way * -1) as 1 | -1, FRAME);
    }
    sweep(g, "paint", [[r0, hi], [R(hi, 0), hi]], { m, a: [a, b], flat: true, tint: dark });
    const e = w + 0.03, y1 = hi + over; sweep(g, "concrete", [[R(hi, -0.03), hi], [R(hi, 0.1), hi], [R(y1, 0.1), y1 - 0.04], [R(y1, 0.06), y1], [R(y1, -0.03), y1 + 0.02]], { m: m + 2, a: [a - e, b + e], tint: 0xd4d8da }); for (const [c, way] of [[a - e, -1], [b + e, 1]] as const) cheek(g, "concrete", c, [R(hi, -0.03), R(y1, -0.03)], [R(hi, 0.1), R(y1, 0.1)], [hi, y1], way, 0xd4d8da);
    if (sill) { sweep(g, "concrete", [[R(lo, -0.03), lo - sill], [R(lo, 0.16), lo - sill], [R(lo, 0.17), lo - 0.04], [r0 - 0.05, lo + 0.012]], { m: m + 2, a: [a - e, b + e], tint: 0xd4d8da }); sweep(g, "concrete", [[r0 - 0.05, lo + 0.012], [r0 - 0.05, lo - 0.08], [r0, lo - 0.08]], { m, a: [a - 0.02, b + 0.02], inside: false, tint: 0xd4d8da }); for (const [c, way] of [[a - e, -1], [b + e, 1]] as const) cheek(g, "concrete", c, [R(lo, -0.03), R(lo, -0.03)], [R(lo, 0.17), R(lo, 0.17)], [lo - sill, lo - 0.03], way, 0xd4d8da); }
  }
}

/** One stair: a folded slab, worn down the middle, with a handrail and four lamps. `turn` is half a circle for the other one. */
function stair(g: Kit, t: Shell, turn: number) {
  const { base, rise, wind, inner } = t, deck = base + rise, a0 = 6 * sector + 0.1 + turn, spin = wind * TAU, n = Math.round(rise / 0.2), d = spin / n, r0 = 0.66, r1 = inner + 0.02, T = 0.17, lap = 0.045, mid: readonly number[] = [r0, 1.35, 2.35, r1], flat = (p: V3[], n: V3, tint: number) => g.poly("concrete", p, n, p.map((q): V2 => (n[1] ? [q[0], q[2]] : [Math.hypot(q[0], q[2]), q[1]])), tint, false, false);
  const plate = (a: number, b: number, h: number, worn: number) => { for (let j = 0; j < 3; j++) flat([at(a, mid[j]!, h), at(b, mid[j]!, h), at(b, mid[j + 1]!, h), at(a, mid[j + 1]!, h)], [0, 1, 0], j === 1 ? worn : 0xd8d2c6); }, under = (a: number, b: number, h: number) => flat([at(a, r1, h), at(b, r1, h), at(b, r0, h), at(a, r0, h)], [0, -1, 0], 0xd4cec2), front = (a: number, lo: number, hi: number, way: 1 | -1, tint: number) => { const f = [at(a, r0, lo), at(a, r1, lo), at(a, r1, hi), at(a, r0, hi)]; if (way < 0) f.reverse(); flat(f, [-Math.sin(a) * way, 0, Math.cos(a) * way], tint); };
  for (let i = 0; i < n; i++) {
    const a = a0 + i * d, b = a + d, h = base + (i + 1) * 0.2, last = i === n - 1, c = 0.9 + 0.14 * hash(i, turn + 3), grey = (v: number) => { const q = Math.min(255, Math.round(v * c)); return (q << 16) | (Math.round(q * 0.975) << 8) | Math.round(q * 0.93); };
    plate(a, b + 0.002, h, grey(0xee)); front(a, i ? h - 0.2 : base, h - 0.03, -1, grey(0xc0)); front(a - 0.006, h - 0.034, h, -1, grey(0xe8)); flat([at(a - 0.006, r0, h), at(a, r0, h), at(a, r1, h), at(a - 0.006, r1, h)], [0, 1, 0], 0x9a948a); under(i ? a + lap : a, last ? b : b + lap, h - T); if (!last) front(b + lap, h - T, h + 0.2 - T, 1, 0xb8b2a6);
  }
  const e = a0 + spin, L = 0.24; for (let i = 0; i < 4; i++) { plate(e + i * L, e + (i + 1) * L, deck, 0xeae6dc); under(e + i * L, e + (i + 1) * L, deck - T); } front(e + 4 * L, deck - T, deck, 1, 0xc8c2b6); rail(g, at(e + 0.94, 0.72, deck), at(e + 0.94, inner - 0.05, deck), "iron");
  const line = (u: number): V3 => at(a0 + u * spin, inner - 0.075, base + rise * u + 0.95), M = 48; limb(g, "enamel", Array.from({ length: M + 1 }, (_, i) => line(i / M)), () => 0.026, 6, { solid: false, soup: false, crease: -1, cap: true, tint: 0x9a4a30 });
  for (let i = 0; i < 17; i++) { const u = (i + 0.4) / 17, p = line(u), q = at(a0 + u * spin, inner + 0.01, p[1] - 0.1); pole(g, paint("enamel", IRON), [p[0], p[1] - 0.02, p[2]], q, 0.011, false, 5); }
  for (const u of [0.12, 0.34, 0.56, 0.78]) { const a = a0 + u * spin, y = base + rise * u + 2.1, p = at(a, inner - 0.13, y); jar(g, p, 0.085, 0.17); lathe(g, "enamel", p, [[0.1, -0.012], [0.1, 0.012], [0.05, 0.07], [0, 0.075]], { seg: 10, tint: IRON }); pole(g, paint("enamel", IRON), [p[0], y + 0.045, p[2]], at(a, inner + 0.01, y + 0.045), 0.022, false, 6); lathe(g, "enamel", at(a, inner - 0.012, y + 0.045), [[0.075, -0.02], [0.075, 0.012], [0, 0.014]], { seg: 10, tint: IRON, yaw: -Math.PI / 2 - a, pitch: Math.PI / 2 }); }
}

/** The walk round the outside, its rail, and the brackets that hold it up. */
function gallery(g: Kit, t: Shell) {
  const deck = t.base + t.rise, r1 = t.gallery - 0.05, wall = within(t.outer(deck), N) - 0.03;
  for (let i = 0; i < N; i++) {
    const a = i * sector, b = a + sector, door = t.holes(i).some(([p]) => p === deck), east = i < 2 || i > 21, c = rgb(0xe8e8e4, 0.9 + 0.12 * hash(i >> 1, 91));
    sweep(g, "concrete", [[r1, deck], [door ? t.inner : wall, deck]], { m: 3, a: [a, b], flat: true, tint: () => c });
    // the bracket: two sides and the slope under them
    const p = a + 0.08, q = a + 0.17, y0 = deck - 1.3, y1 = deck - 0.34, f = within(t.outer(y0), N) - 0.03, F = within(t.outer(y1), N) - 0.03, o = t.gallery - 0.34; for (const [e, way] of [[p, -1], [q, 1]] as const) { const l = [at(e, f, y0), at(e, f + 0.14, y0), at(e, mix(f, o, 0.42), mix(y0, y1, 0.62)), at(e, o, y1 - 0.12), at(e, o, y1), at(e, F, y1)]; if (way < 0) l.reverse(); else l.unshift(l.pop()!); g.poly("paint", l, [-Math.sin(e) * way, 0, Math.cos(e) * way], l.map((v): V2 => [Math.hypot(v[0], v[2]), v[1]]), 0xe8e2d4, false, false); } sweep(g, "paint", [[f, y0], [f + 0.14, y0], [mix(f, o, 0.42), mix(y0, y1, 0.62)], [o, y1 - 0.12], [o, y1]], { m: 1, a: [p, q], tint: 0xe0d8c8, crease: 0.9 });
    if (i === 12 || i === 11 || east) continue;
    const r = t.gallery - 0.08, m = paint("enamel", 0x7a2a24); for (const [h, w] of [[0.98, 0.026], [0.52, 0.015], [0.1, 0.015]] as const) pole(g, m, at(a, r, deck + h), at(b, r, deck + h), w, false, 6); for (const e of i === 10 || i === 21 ? [a, b] : [a]) { g.cyl("enamel", ...at(e, r, deck), 0.024, 0.02, 0.985, 6, { solid: false, caps: false, tint: m.tint }); lathe(g, "enamel", at(e, r, deck), [[0.06, 0], [0.055, 0.02], [0.02, 0.03]], { seg: 8, tint: 0x5a3028 }); }
  }
}

/** The lamp. The storm took its glass and left the light burning. */
function lantern(g: Kit, F: number) {
  sweep(g, "concrete", [[4.063, F], [1.8, F]], { flat: true, m: 48, tint: (i, j) => rgb(0xe8e8e4, 0.84 + 0.18 * noise(i * 0.6, j * 3)) }); const R = within(1.9, 16);
  coat(g, "paint", 0, 0, [[R, F], [R, F + 0.62]], { tint: WHITE, sides: 48, step: 0.31, foot: F, wear: 0.8 }); sweep(g, "paint", [[R, F + 0.6], [R + 0.05, F + 0.62], [R + 0.05, F + 0.69], [R, F + 0.7], [0.5, F + 0.703]], { m: 48, tint: 0xe8e2d4 });
  const m = paint("enamel", RED), brass = paint("enamel", BRASS), P = (i: number, r: number, y: number) => at((i / 12) * TAU, r, y);
  for (let i = 0; i < 12; i++) {
    pole(g, m, P(i, 1.8, F + 0.7), P(i, 1.8, F + 2.6), 0.04, false, 8); lathe(g, "enamel", P(i, 1.8, F + 0.7), [[0.07, 0], [0.065, 0.035], [0.04, 0.05]], { seg: 8, tint: BRASS });
    for (const [y, r] of [[0.74, 0.024], [1.65, 0.022], [2.55, 0.024]] as const) pole(g, y === 1.65 ? m : brass, P(i, 1.8, F + y), P(i + 1, 1.8, F + y), r, false, 6);
    // what's left of the panes, still in their putty
    const a = P(i, 1.8, 0), b = P(i + 1, 1.8, 0), on = (u: number, y: number): V3 => [mix(a[0], b[0], u), F + y, mix(a[2], b[2], u)], out = at(((i + 0.5) / 12) * TAU, 1, 0); for (const [y, up, s] of [[0.755, 1, 0], [1.635, -1, 1], [1.665, 1, 2], [2.535, -1, 3]] as const) for (const [u, way] of [[0.03, 1], [0.97, -1]] as const) { const l = hash(i * 5 + s, u * 9); if (l < 0.5) continue; const f = [on(u, y), on(u + way * (0.06 + (l - 0.5) * 0.5), y), on(u + way * 0.045, y + up * 0.05), on(u, y + up * (0.07 + hash(i, s + u) * 0.22))]; for (const e of [1, -1]) { const h = e * up * way > 0 ? [f[0]!, f[3]!, f[2]!, f[1]!] : f; g.poly("paint", h, [out[0] * e, 0, out[2] * e], h.map((_, q): V2 => [q, 0]), GLASS, false, false); } }
  }
  // the lens: a glass barrel cut into rings, each bent to throw its light level, with a bull's eye on four sides
  const y = F + 1.63, wide = (h: number) => 0.8 - 0.42 * h * h; g.cyl("lampWarm", 0, F + 0.86, 0, 0.3, 0.3, 1.54, 14, { solid: false, caps: false });
  for (const e of [-1, 1]) for (let j = 0; j < 4; j++) { const h0 = 0.27 + j * 0.135, r = wide(h0 + 0.05), line: V2[] = [[r - 0.13, e * (h0 + 0.105)], [r, e * (h0 + 0.02)], [r - 0.12, e * h0]]; if (e < 0) line.reverse(); lathe(g, "paint", [0, y, 0], e > 0 ? line.reverse() : line.reverse(), { seg: 20, tint: (_, q) => rgb(GLASS, q === 1 ? 1.1 : 0.62) }); }
  lathe(g, "paint", [0, y, 0], [[0.7, -0.235], [0.77, -0.2], [0.77, 0.2], [0.7, 0.235]], { seg: 24, tint: (_, q) => rgb(GLASS, q % 3 ? 0.95 : 0.6) });
  for (let i = 0; i < 4; i++) { const a = (i + 0.5) * (TAU / 4), p = at(a, 0.755, y), o = { yaw: Math.PI / 2 - a, pitch: Math.PI / 2 }; lathe(g, "paint", p, [[0.225, 0], [0.215, 0.05], [0.16, 0.03], [0.15, 0.07], [0.09, 0.05]], { ...o, seg: 14, tint: (_, q) => rgb(q % 2 ? 0xe0f4ec : GLASS, 0.9) }); lathe(g, "lampWarm", p, [[0.09, 0.05], [0.05, 0.085], [0, 0.095]], { ...o, seg: 10 }); }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; limb(g, "enamel", Array.from({ length: 7 }, (_, j) => { const h = -0.86 + j * (1.72 / 6); return at(a, wide(Math.min(0.8, Math.abs(h))) + 0.012, y + h); }), () => 0.018, 4, { solid: false, soup: false, tint: BRASS }); }
  lathe(g, "enamel", [0, F + 0.7, 0], [[0.62, 0], [0.62, 0.05], [0.5, 0.07], [0.5, 0.1], [0.56, 0.12], [0.3, 0.17]], { seg: 24, tint: BRASS }); lathe(g, "enamel", [0, F + 2.4, 0], [[0.3, 0], [0.56, 0.05], [0.56, 0.09], [0.4, 0.13], [0.3, 0.2]], { seg: 24, tint: BRASS });
  // the roof, its vent, and a fish that always knows where the wind is
  const roof = [[1.9, 2.6], [2.09, 2.6], [2.125, 2.63], [2.125, 2.71], [2.0, 2.75], ...[14, 30, 48, 68].map((d) => [Math.cos((d * Math.PI) / 180) * 1.98, 2.74 + Math.sin((d * Math.PI) / 180) * 1.1]), [0.2, 3.84]].map(([r, h]): V2 => [r!, F + h!]), red = rgb(RED), rust = rgb(0x5a3020); sweep(g, "enamel", [[0.05, F + 2.6], [1.9, F + 2.6]], { m: 40, tint: 0xb83a30 });
  sweep(g, "enamel", roof, { m: 40, tint: (i, j) => { const w = 0.65 * smooth(0.5, 0.8, noise(i * 0.55 + 7, j * 0.8)) + (j === 4 ? 0.3 : 0); return [0, 1, 2].map((c) => mix(red[c]!, rust[c]!, clamp(w))) as V3; } });
  lathe(g, "enamel", [0, F + 3.78, 0], [[0.2, 0], [0.16, 0.06], [0.16, 0.1], [0.26, 0.16], [0.3, 0.28], [0.24, 0.42], [0.1, 0.5], [0.05, 0.56], [0, 0.6]], { seg: 14, tint: BRASS }); pole(g, paint("enamel", IRON), [0, F + 4.3, 0], [0, F + 5.8, 0], 0.024, false, 8);
  const c = Math.cos(0.6), s = Math.sin(0.6), fish: V2[][] = [[[0.5, 0], [0.32, 0.1], [0.1, 0.13], [-0.12, 0.09], [-0.32, 0.02], [-0.32, -0.02], [-0.12, -0.08], [0.1, -0.11], [0.32, -0.08]], [[-0.3, 0.02], [-0.56, 0.17], [-0.48, 0], [-0.56, -0.17], [-0.3, -0.02]], [[0.12, 0.12], [-0.04, 0.24], [-0.1, 0.09]]]; for (const part of fish) for (const e of [1, -1]) { const p = part.map(([u, v]): V3 => [c * u + s * 0.012 * e, F + 5.55 + v, -s * u + c * 0.012 * e]); if (part.reduce((q, [u, v], i) => { const n = part[(i + 1) % part.length]!; return q + u * n[1] - n[0] * v; }, 0) * e < 0) p.reverse(); for (let i = 1; i + 1 < p.length; i++) g.poly("enamel", [p[0]!, p[i]!, p[i + 1]!], [s * e, 0, c * e], [[0, 0], [1, 0], [1, 1]], BRASS, false, false); }
}
