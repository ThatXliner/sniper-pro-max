/** The rest of the site up close: tanks and what's bolted to them, the hut on the drill floor, the caravans, the pump house wall. Drawn only. */
import type { Kit } from "../../kit";
import { lathe, luck, lump, type Luck } from "../../parts/hand";
import { limb } from "../../parts/mesh";
import { duck, mug, scrap, write } from "../../parts/odds";
import { roundMark, type Drum } from "../../parts/round";
import { leftOn } from "../../parts/street";
import { around } from "../../parts/used";
import { mark, strip } from "../../parts/wear";
import type { Face } from "../../parts/forms";
import { shade } from "../../steelwork";
import { BRASS, DARK, P, S, STEEL, TAU, WHITE, add, arc, block, flange, hash, plate, rgb, rodOf, spill, spun, stud, studs, wheel, type V2, type V3 } from "./tools";

const GREY = 0x7a807c, UP: V3 = [0, 1, 0], RUST = 0x5a3018, IRON = 0x3a3f42;

/** Dirt that has run down a drum, a door to climb in by, a gauge, a name and a number. `a` is the side people pass, from +x toward +z. */
export function tankSide(g: Kit, t: { x: number; z: number; r: number; h: number }, a: number, name: string, own: number) {
  const l = luck([t.x, 0, t.z], 5), d: Drum = { k: g, x: t.x, z: t.z, r: () => t.r }, out = (q: number): V3 => [Math.cos(q), 0, Math.sin(q)], at = (q: number, y: number, o = 0): V3 => [t.x + Math.cos(q) * (t.r + o), y, t.z + Math.sin(q) * (t.r + o)];
  for (let i = 0; i < 5; i++) roundMark(d, l.pick(["streakA", "streakB", "streakC"] as const), a + (i - 2) * 0.55 + l(-0.15, 0.15), t.h * l.pick([0.7, 0.36, 0.98]) - 0.62, { wide: 0.8, high: 1.2, tint: RUST, strength: l(0.3, 0.55), out: 0.012 });
  const m = a + 0.62, n = out(m), c = at(m, 0.95, -0.05); spun(g, S, c, n, [[0.4, 0], [0.4, 0.09], [0.36, 0.09]], 18, shade(own, 0.75)); spun(g, S, c, n, [[0.37, 0.09], [0.37, 0.125], [0.1, 0.14], [0, 0.14]], 18, GREY); studs(g, add(c, n, 0.125), n, 0.325, 10, 0.022, 0.025, STEEL); const s: V3 = [-n[2], 0, n[0]]; arc(g, P, add(c, n, 0.135), s, UP, 0.12, 0, Math.PI, 6, 0.014, DARK); for (const v of [-0.12, 0.12]) rodOf(g, P, add(add(c, n, 0.12), [0, v, 0]), add(add(add(c, n, 0.12), [0, v, 0]), s, 0.47), 0.02, DARK);
  // how full it is, for anybody who still looks
  const q = a - 1.05, p = at(q, 0, 0.02), e = out(q), w: V3 = [-e[2], 0, e[0]], b = (u0: number, u1: number, y0: number, y1: number, o: number, tint: number) => plate(g, P, [add(add([p[0], y0, p[2]], w, u1), e, o), add(add([p[0], y0, p[2]], w, u0), e, o), add(add([p[0], y1, p[2]], w, u0), e, o), add(add([p[0], y1, p[2]], w, u1), e, o)], tint);
  b(-0.11, 0.11, 0.6, t.h - 0.35, 0.03, WHITE); for (let i = 0; i < 12; i++) b(i % 3 ? 0.03 : -0.03, 0.1, 0.7 + (i * (t.h - 1.2)) / 11, 0.715 + (i * (t.h - 1.2)) / 11, 0.034, 0x2a2826); b(-0.1, 0.06, 0.66, 0.72, 0.045, 0xc83a2c); rodOf(g, P, [p[0] + e[0] * 0.05, 0.7, p[2] + e[2] * 0.05], [p[0] + e[0] * 0.05, t.h - 0.1, p[2] + e[2] * 0.05], 0.006, 0x8a8e90, 3);
  const y = t.h * 0.53; around(g, l, name, [t.x, y, t.z], t.r + 0.012, Math.PI / 2 - a, 0.62, own);
}
/** A hatch on a tank's lid that somebody shut without looking. `b` turns its hinge. */
export function hatch(g: Kit, x: number, y: number, z: number, own: number, b: number) {
  spun(g, S, [x, y - 0.02, z], UP, [[0.4, 0], [0.4, 0.1], [0.34, 0.1]], 16, GREY); spun(g, S, [x, y, z], UP, [[0.38, 0.09], [0.38, 0.115], [0.28, 0.135], [0, 0.15]], 16, shade(own, 0.9)); studs(g, [x, y + 0.115, z], UP, 0.335, 8, 0.024, 0.03, STEEL); const c = Math.cos(b), s = Math.sin(b); arc(g, P, [x + c * 0.1, y + 0.14, z + s * 0.1], [-s, 0, c], UP, 0.09, 0, Math.PI, 5, 0.014, DARK); for (const e of [-0.1, 0.1]) rodOf(g, P, [x - c * 0.3 - s * e, y + 0.12, z - s * 0.3 + c * e], [x - c * 0.48 - s * e, y + 0.06, z - s * 0.48 + c * e], 0.02, DARK);
  spill(g, "blotch", [x + 0.4, y + 0.01, z + 0.3], 1.9, 1.3, b, 0x1a130c, 0.7);
}
/** A handrail bent round the lid, all but the gaps. Straight pieces, but short, and one post where two meet. */
export function bentRail(g: Kit, t: { x: number; z: number; r: number; h: number }, has: (a: number) => boolean, n: number, tint: number) {
  const r = t.r - 0.08, A = (i: number) => -Math.PI + (i / n) * TAU, C: V3 = [t.x, t.h, t.z], X: V3 = [1, 0, 0], Z: V3 = [0, 0, 1], on = (i: number) => has((A(i) + A(i + 1)) / 2), post = (i: number) => rodOf(g, "enamel", [t.x + Math.cos(A(i)) * r, t.h - 0.03, t.z + Math.sin(A(i)) * r], [t.x + Math.cos(A(i)) * r, t.h + 0.99, t.z + Math.sin(A(i)) * r], 0.026, tint);
  const from = Array.from({ length: n }, (_, i) => i).find((i) => on(i) && !on((i + n - 1) % n)) ?? 0; for (let j = 0; j < n; j++) { const i = (from + j) % n; if (!on(i)) continue; let m = 0; while (m < n && on((i + m) % n)) m++; for (const [h, k] of [[0.98, 0.032], [0.52, 0.02], [0.12, 0.02]] as const) arc(g, "enamel", [C[0], C[1] + h, C[2]], X, Z, r, A(i), A(i) + (m / n) * TAU, Math.ceil(m * 1.3), k, tint, h > 0.9 ? 4 : 3); for (let q = 0; q <= m; q++) post(i + q); j += m; }
}

/** An electric motor on its side, driving a gearbox: ribs to cool it, a cowl, a box where the wires go in, feet and a ring to lift it by. It fills the box 1.5 long and the drum on it. */
export function stirrer(g: Kit, x: number, y: number, z: number, name: string) {
  const l = luck([x, y, z], 4), hue = l.pick([0xd89a34, 0xc88a2c, 0x5a8a94]); g.slab(S, x - 0.75, x + 0.75, y, y + 0.14, z - 0.55, z + 0.55, { solid: false, bevel: 0.02, tint: 0x5a5e5c }); for (const a of [-0.68, 0.68]) for (const b of [-0.48, 0.48]) stud(g, [x + a, y + 0.14, z + b], UP, 0.034, 0.05);
  for (const u of [-0.12, 0.42]) block(g, S, x + u - 0.07, x + u + 0.07, y + 0.13, y + 0.4, z - 0.3, z + 0.3, shade(hue, 0.7));
  const line: V2[] = [[0, 0], [0.12, 0], [0.12, 0.04], [0.29, 0.06], [0.33, 0.12]]; for (let i = 0; i < 4; i++) line.push([0.35, 0.17 + i * 0.16], [0.35, 0.235 + i * 0.16], [0.3, 0.25 + i * 0.16], [0.3, 0.315 + i * 0.16]); line.push([0.34, 0.83], [0.34, 1.0], [0.27, 1.06], [0, 1.06]); const T = rgb(hue), low = rgb(hue, 0.55); spun(g, S, [x - 0.36, y + 0.62, z], [1, 0, 0], line, 12, (_, j) => (j < 3 ? [0.2, 0.2, 0.2] : j > 4 && j < 21 && (j - 5) % 4 > 1 ? low : T));
  for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; plate(g, P, [[0.06, -0.02], [0.24, -0.02], [0.24, 0.02], [0.06, 0.02]].map(([r, s]): V3 => [x + 0.703, y + 0.62 + Math.sin(a) * r! + Math.cos(a) * s!, z - Math.cos(a) * r! + Math.sin(a) * s!]), 0x16150f); }
  g.slab(S, x - 0.73, x - 0.34, y + 0.14, y + 0.92, z - 0.27, z + 0.27, { solid: false, bevel: 0.05, tint: GREY }); studs(g, [x - 0.53, y + 0.55, z + 0.27], [0, 0, 1], 0.14, 5, 0.026, 0.025, 0x4a4e50); studs(g, [x - 0.53, y + 0.55, z - 0.27], [0, 0, -1], 0.14, 5, 0.026, 0.025, 0x4a4e50); spun(g, P, [x - 0.53, y + 0.92, z], UP, [[0.05, 0], [0.05, 0.05], [0.03, 0.09], [0, 0.09]], 7, BRASS);
  block(g, S, x + 0.02, x + 0.3, y + 0.92, y + 1.05, z - 0.13, z + 0.13, shade(hue, 0.85)); arc(g, P, [x + 0.42, y + 0.96, z], [1, 0, 0], UP, 0.05, 0, Math.PI, 5, 0.013, DARK); limb(g, "rubber", [[x + 0.16, y + 0.98, z + 0.12], [x + 0.16, y + 0.97, z + 0.22], [x + 0.17, y + 0.86, z + 0.35], [x + 0.2, y + 0.5, z + 0.42], [x + 0.28, y + 0.13, z + 0.4]], () => 0.018, 4, { solid: false, soup: false, tint: 0x9a9a9a });
  for (const e of [-1, 1]) write(g, name, [x + 0.1, y + 0.075, z + e * 0.553], [e, 0, 0], UP, 0.09, WHITE, { middle: true }); spill(g, "blotch", [x - 0.5, y + 0.012, z + 0.8], 1.6, 0.8, 0.2, 0x1a130c, 0.7);
}
/** Mud with a skin on it, and bubbles that take all day. */
export function broth(g: Kit, x0: number, x1: number, y: number, z0: number, z1: number) {
  const l = luck([x0, y, z0], 6), n = 5, m = 6, P3 = Array.from({ length: n + 1 }, (_, i): V3[] => Array.from({ length: m + 1 }, (_, j) => [x0 + ((x1 - x0) * i) / n, y + hash(i * 3, j + z0) * 0.035, z1 - ((z1 - z0) * j) / m])), b = P3; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = [b[i]![j]!, b[i + 1]![j]!, b[i + 1]![j + 1]!, b[i]![j + 1]!]; g.poly(P, q, UP, q.map((p): V2 => [p[0], p[2]]), shade(0xb08a5c, 0.85 + 0.3 * hash(i + 9, j * 2 + z0)), false, false); }
  for (let i = 0; i < 7; i++) { const r = l(0.05, 0.17); lump(g, P, [l(x0 + 0.3, x1 - 0.2), y + 0.025, l(z0 + 0.95, z1 - 0.95)], [r, r * 0.6, r], () => rgb(0xb89468), { seg: 8, rows: 2 }); } spill(g, "blotch", [(x0 + x1) / 2, y + 0.05, (z0 + z1) / 2], 2.2, 2.4, 0.3, 0xb89a70, 0.55);
}
/** What's on the end wall of a mud tank: a name, a drain with a wheel, rust under the rim. `f` is that wall. */
export function tankEnd(g: Kit, x: number, z0: number, z1: number, top: number, name: string, own: number, drain: number) {
  const f: Face = { k: g, side: "x+", at: x }, m = (z0 + z1) / 2, l = luck([x, 0, m], 7); write(g, name, [x + 0.012, top - 0.85, m - 0.55], [0, 0, -1], UP, 0.42, WHITE, { middle: true }); strip(f, "runoff", z0 + 0.05, z1 - 0.05, top - 1.05, 0.5, { tint: RUST, strength: 0.7, slide: l() }); mark(f, "streakB", z0 + l(0.5, 1), 1.2, { tint: RUST, strength: 0.7 }); strip(f, "grime", z0 + 0.05, z1 - 0.05, 0.13, 0.55, { tint: 0x6a4a30, strength: 0.85, slide: l() });
  spun(g, S, [x, 0.5, drain], [1, 0, 0], [[0.16, 0], [0.16, 0.05], [0.09, 0.06], [0.09, 0.2], [0.12, 0.2], [0.12, 0.25], [0, 0.25]], 10, GREY); rodOf(g, P, [x + 0.13, 0.55, drain], [x + 0.13, 0.76, drain], 0.02, STEEL); wheel(g, [x + 0.13, 0.76, drain], UP, 0.13, own); spill(g, "blotch", [x + 0.45, 0.045, drain], 1.5, 1.1, 0.4, 0x2a1c10, 0.8);
}

/** The pipe between the two oil tanks, with its corners bent and not butted, a valve in the middle and timber under it. */
export function crossover(g: Kit, x: number, y: number, z0: number, z1: number, xt: number, own: number) {
  const r = 0.16, turn = 0.42, pts: V3[] = [[xt, y, z0]]; for (const [zc, s] of [[z0, 1], [z1, -1]] as const) { const q = Array.from({ length: 5 }, (_, i): V3 => { const a = ((s > 0 ? i : 4 - i) / 4) * (Math.PI / 2); return [x + turn - Math.sin(a) * turn, y, zc + s * (turn - Math.cos(a) * turn)]; }); pts.push(...q); } pts.push([xt, y, z1]);
  limb(g, S, pts, () => r, 12, { solid: false, soup: false, tint: 0x7a807c }); for (const z of [z0 + 0.7, z1 - 0.7]) flange(g, [x, y, z], [0, 0, 1], r, 0x5a5e60, 8); const m = (z0 + z1) / 2 - 0.3;
  spun(g, S, [x, y, m - 0.24], [0, 0, 1], [[0.16, -0.08], [0.25, -0.08], [0.25, 0], [0.2, 0.02], [0.22, 0.24], [0.2, 0.46], [0.25, 0.48], [0.25, 0.56], [0.16, 0.56]], 12, 0x8a4a3a); studs(g, [x, y, m - 0.32], [0, 0, -1], 0.205, 8, 0.018, 0.02); spun(g, S, [x, y + 0.18, m], UP, [[0.12, 0], [0.12, 0.06], [0.06, 0.09], [0.05, 0.2], [0.024, 0.2], [0.024, 0.34], [0, 0.34]], 8, 0x8a4a3a); wheel(g, [x, y + 0.46, m], UP, 0.24, own);
  for (const z of [z0 + 1.2, z1 - 1.5, m + 1]) block(g, "wood", x - 0.42, x + 0.42, 0, y - r + 0.03, z - 0.1, z + 0.1, 0xa89078); spill(g, "blotch", [x - 0.3, 0.05, m + 0.2], 2.2, 1.6, 1, 0x1a130c, 0.75);
}

/** The hut on the drill floor from inside and out: frames round its doors, hats on pegs, a chart nobody likes the look of. `x0`, `x1`, `z0`, `z1` are its walls and `y` its floor. */
export function hut(g: Kit, x0: number, x1: number, z0: number, z1: number, y: number, h: number, own: number, theirs: boolean) {
  const l = luck([x0, y, z0], 9), a = x0 + 0.08, d = z1 - 0.08;
  for (const m of [1.5, -2.1]) { for (const e of [-1, 1]) block(g, S, x0 - 0.02, x0 + 0.1, y, y + 2.2, m + e * 0.7 - 0.04, m + e * 0.7 + 0.04, own); block(g, S, x0 - 0.02, x0 + 0.1, y + 2.12, y + 2.2, m - 0.74, m + 0.74, own); block(g, "tread", x0 - 0.06, x0 + 0.14, y, y + 0.012, m - 0.66, m + 0.66, 0xc8b89c); }
  block(g, "wood", a, a + 0.03, y + 1.66, y + 1.8, -1.3, 0.72, 0x8a6a4c);
  // hats and a jacket on the pegs, and one peg that's waiting
  const HATS = theirs ? [0x2f7f86, 0xe8e0d0, 0x2f7f86] : [0xb8452c, 0xe8c43a, 0xe8e0d0]; for (let i = 0; i < 5; i++) { const z = -1.1 + i * 0.4; rodOf(g, P, [a + 0.02, y + 1.72, z], [a + 0.12, y + 1.75, z], 0.012, DARK); if (i === 3) continue; if (i === 4) { const o = theirs ? 0xe8b43c : 0xe87a2c; for (const [e, s] of [[-1, 1], [1, 1]] as const) scrap(g, [[a + 0.05, y + 1.72, z], [a + 0.09, y + 1.6, z + e * 0.19], [a + 0.1, y + 1.02, z + e * 0.2 * s], [a + 0.07, y + 1.0, z + e * 0.02]], o); for (const v of [1.22, 1.36]) scrap(g, [[a + 0.112, y + v, z + 0.2], [a + 0.112, y + v, z - 0.2], [a + 0.112, y + v + 0.05, z - 0.2], [a + 0.112, y + v + 0.05, z + 0.2]], 0xe8ecec); continue; }
    lathe(g, P, [a + 0.09, y + 1.66, z], [[0.16, 0], [0.135, 0.02], [0.13, 0.08], [0.09, 0.13], [0, 0.15]], { seg: 10, tint: HATS[i]!, roll: 0.25 }); }
  // the chart: how deep they've got, and what they found there
  const w = d - 0.006, chart = (u: number, v: number): V3 => [8.62 - u, y + v, w]; plate(g, "cloth", [chart(-0.4, 1.0), chart(0.4, 1.0), chart(0.4, 1.95), chart(-0.4, 1.95)], 0xe8dcc0); const beds = [0xd8b880, 0xb88a58, 0xc8a070, 0x8a6a50, 0xa07850, 0x6a5a50]; beds.forEach((t, i) => plate(g, P, [chart(-0.32, 1.72 - i * 0.12), chart(-0.02, 1.72 - i * 0.12), chart(-0.02, 1.83 - i * 0.12), chart(-0.32, 1.83 - i * 0.12)].map((p): V3 => [p[0], p[1], p[2] - 0.005]), t)); ["SAND", "SAND", "ROCK", "SAND", "DUCK", "SAND"].forEach((s, i) => write(g, s, [chart(0.18, 0)[0], y + 1.775 - i * 0.12, w - 0.008], [-1, 0, 0], UP, 0.062, 0x3a3028, { middle: true, l })); write(g, "SO FAR", [8.62, y + 1.89, w - 0.008], [-1, 0, 0], UP, 0.075, 0xb02a20, { middle: true, l });
  // on the desk, and on the shelves
  plate(g, "cloth", [[9.18, y + 0.618, 1.9], [9.5, y + 0.618, 1.95], [9.52, y + 0.618, 1.5], [9.2, y + 0.618, 1.46]], 0xf0ead8); block(g, P, 9.26, 9.54, y + 0.612, y + 0.64, 1.38, 1.6, theirs ? 0x3a5a7a : 0x7a3a34); mug(g, [9.2, y + 0.612, 2.1], l); rodOf(g, P, [9.3, y + 0.626, 1.72], [9.42, y + 0.626, 1.82], 0.006, 0xd8a83c, 3);
  const bx = (u: number, v: number, wide: number, high: number, t: number) => block(g, P, u - wide / 2, u + wide / 2, y + v, y + v + high, -2.98, -2.7, t, 0.012);
  bx(8.76, 0.105, 0.36, 0.26, 0x5a6a62); bx(9.2, 0.105, 0.3, 0.32, 0xb8a080); for (const [i, t] of [0xd8c8a0, 0xb88a58, 0x8a6a50, 0xd8b880, 0x9a7a5a, 0xd8c8a0].entries()) spun(g, P, [8.62 + i * 0.15, y + 0.565, -2.85], UP, [[0.045, 0], [0.045, 0.13], [0.03, 0.14], [0.036, 0.145], [0.036, 0.17], [0, 0.17]], 8, (_, j) => (j < 2 ? rgb(t) : [0.5, 0.5, 0.48]));
  bx(8.7, 1.015, 0.22, 0.3, 0x7a3a34); bx(8.92, 1.015, 0.14, 0.31, 0x3a5a7a); bx(9.06, 1.015, 0.1, 0.28, 0xd8a83c); bx(9.32, 1.015, 0.2, 0.12, 0xe8e0d0); lathe(g, P, [8.75, y + 1.475, -2.85], [[0.16, 0], [0.135, 0.02], [0.13, 0.08], [0.09, 0.13], [0, 0.15]], { seg: 10, tint: HATS[1]! }); duck(g, [9.2, y + 1.475, -2.82], 0.4, 1.6);
  // everybody comes in the same way
  spill(g, "blotch", [x0 + 0.9, y + 0.01, 1.3], 2.3, 1.7, 0.2, 0x3a2614, 0.55); spill(g, "blotch", [x0 + 0.8, y + 0.012, -2], 2, 1.6, 1.7, 0x3a2614, 0.5);
  const o: Face = { k: g, side: "x+", at: x1 }; strip(o, "runoff", z0 + 0.05, -1.5, y + h - 0.75, 0.75, { tint: 0x6a5038, strength: 0.6 }); strip(o, "runoff", 0.95, z1 - 0.05, y + h - 0.75, 0.75, { tint: 0x6a5038, strength: 0.55, slide: 0.4 }); strip(o, "grime", z0 + 0.05, z1 - 0.05, y, 0.5, { tint: 0x8a6038, strength: 0.7 });
}

/** What makes a box into a caravan: a door with a handle, blinds, seams, lights, a tow bar and gas. In its own coordinates, its door side facing -z. */
export function caravan(g: Kit, own: number, bone: number, l: Luck, name: string) {
  const f: Face = { k: g, side: "z-", at: -1.2 }, r: Face = { k: g, side: "z+", at: 1.2 }, box = (x0: number, x1: number, y0: number, y1: number, z: number, t: number, o = 0.012, s: Parameters<typeof block>[1] = P) => { if (o > 0.008) return block(g, s, x0, x1, y0, y1, z - o, z + o, t); /* too thin to see the edge of */ const e = Math.sign(z), a = e > 0 ? x0 : x1, b = e > 0 ? x1 : x0, q = z + e * o; plate(g, s, [[a, y0, q], [b, y0, q], [b, y1, q], [a, y1, q]], t); };
  // the door
  for (const e of [-1, 1]) box(1.6 + e * 0.45 - 0.025, 1.6 + e * 0.45 + 0.025, 0.48, 2.48, -1.21, WHITE, 0.03); box(1.125, 2.075, 2.45, 2.5, -1.21, WHITE, 0.03); box(1.35, 1.85, 1.62, 2.18, -1.226, WHITE); box(1.39, 1.81, 1.66, 2.14, -1.236, 0xffffff, 0.008, "glass"); box(1.32, 1.88, 0.62, 1.42, -1.226, shade(own, 1.14), 0.01); box(1.24, 1.3, 1.36, 1.56, -1.23, 0xb8bcc0); spun(g, P, [1.27, 1.5, -1.24], [0, 0, -1], [[0.014, 0], [0.014, 0.05], [0.035, 0.055], [0.035, 0.08], [0, 0.085]], 8, 0xb8bcc0); for (const v of [0.75, 2]) box(2.02, 2.07, v, v + 0.12, -1.235, 0xb8bcc0);
  // blinds behind the glass at two heights, a bar across, a sill
  for (const [u, drop] of [[-2.2, l(0.15, 0.5)], [-0.3, l(0.25, 0.65)]] as const) { box(u - 0.53, u + 0.53, 2.1 - drop, 2.09, -1.2465, 0x8f8672, 0.002); for (let v = 2.06; v > 2.1 - drop; v -= 0.055) box(u - 0.53, u + 0.53, v - 0.006, v, -1.249, 0x5a5446, 0.001); box(u - 0.025, u + 0.025, 1.36, 2.09, -1.25, WHITE, 0.008); box(u - 0.64, u + 0.64, 1.25, 1.3, -1.23, WHITE, 0.05); }
  mark(f, "streakA", -2.7, 0.72, { wide: 0.7, tint: 0x5a3622, strength: 0.6 }); mark(f, "streakC", 0.35, 0.74, { wide: 0.6, tint: 0x5a3622, strength: 0.6 });
  // round the back: a long window and a small frosted one, and a flap for the gas
  for (const [a, b, y0] of [[-2.6, -0.6, 1.38], [1.2, 1.75, 1.7]] as const) { box(a, b, y0, 2.18, 1.206, WHITE, 0.03); box(a + 0.06, b - 0.06, y0 + 0.06, 2.12, 1.24, y0 > 1.5 ? 0xc8d8d8 : 0xffffff, 0.004, y0 > 1.5 ? P : "glass"); box((a + b) / 2 - 0.02, (a + b) / 2 + 0.02, y0 + 0.05, 2.13, 1.246, WHITE, 0.008); box(a - 0.04, b + 0.04, y0 - 0.05, y0, 1.22, WHITE, 0.05); } box(-1.55, -0.68, 1.5, 2.11, 1.2455, 0xb87a5a, 0.001); box(2.2, 2.8, 0.55, 0.98, 1.206, shade(bone, 0.9)); box(2.46, 2.54, 0.86, 0.92, 1.222, DARK); for (let i = 0; i < 4; i++) box(2.28, 2.72, 0.61 + i * 0.045, 0.625 + i * 0.045, 1.22, DARK, 0.003);
  write(g, name, [0.3, 1.75, 1.213], [1, 0, 0], UP, 0.215, own, { middle: true });
  strip(r, "runoff", -3.3, 3.3, 1.9, 0.62, { tint: 0x5a3a24, strength: 0.6, slide: l() }); strip(r, "grime", -3.3, 3.3, 0.46, 0.45, { tint: 0x8a6038, strength: 0.8 }); strip(f, "grime", -3.3, 3.3, 0.46, 0.4, { tint: 0x8a6038, strength: 0.8, slide: 0.5 });
  for (const e of [-1, 1]) { for (const x of [-1.25, 0.95]) box(x - 0.008, x + 0.008, 0.5, 2.52, e * 1.2, shade(bone, 0.55), 0.004); // the wheels are under an arch, with a hub and nuts
    const rim = Array.from({ length: 8 }, (_, i): V3 => { const q = (e * Math.PI * i) / 7 + (e < 0 ? Math.PI : 0); return [Math.cos(q) * 0.45, 0.45 + Math.abs(Math.sin(q)) * 0.42, e * 1.203]; }); g.poly(P, rim, [0, 0, e], rim.map((p): V2 => [p[0], p[1]]), 0x14120f, false, false);
    spun(g, P, [0, 0.36, e * 1.215], [0, 0, e], [[0.2, 0], [0.19, 0.012], [0.12, 0.006], [0.05, 0.03], [0, 0.03]], 12, 0xc8ccc8); arc(g, S, [0, 0.42, e * 1.2], [1, 0, 0], UP, 0.46, 0.06, Math.PI - 0.06, 10, 0.03, shade(own, 0.7)); }
  // ends: lights and a plate, then the tow bar and its bottles
  const end = (z0: number, z1: number, y0: number, y1: number, t: number, o = 0.012) => block(g, P, 3.4 - o, 3.4 + o, y0, y1, z0, z1, t); for (const e of [-1, 1]) { end(e * 0.95 - 0.09, e * 0.95 + 0.09, 0.62, 0.92, 0xa8261c, 0.03); end(e * 0.95 - 0.09, e * 0.95 + 0.09, 0.92, 0.99, 0xe08a2c, 0.03); } end(-0.28, 0.28, 0.64, 0.78, 0xe8c43a, 0.02); write(g, l.pick(["OIL 1", "DRY 1", "RIG 2"]), [3.424, 0.71, 0], [0, 0, -1], UP, 0.09, DARK, { middle: true }); end(-0.7, 0.7, 1.45, 2.15, WHITE, 0.03); block(g, "glass", 3.425, 3.436, 1.51, 2.09, -0.64, 0.64, 0xffffff);
  for (const e of [-1, 1]) { rodOf(g, S, [-3.3, 0.36, e * 0.7], [-3.9, 0.36, 0], 0.045, IRON); spun(g, P, [-3.56, 0.4, e * 0.17], UP, [[0.13, 0], [0.13, 0.42], [0.1, 0.5], [0.05, 0.53], [0.05, 0.6], [0, 0.6]], 10, e > 0 ? 0x2f6aa8 : 0xc8402c); } block(g, S, -3.75, -3.38, 0.36, 0.4, -0.36, 0.36, IRON); spun(g, P, [-3.86, 0, 0], UP, [[0.03, 0.14], [0.03, 0.62], [0, 0.64]], 6, 0xb8bcc0); spun(g, "tyre", [-3.86, 0.1, -0.04], [0, 0, 1], [[0, 0], [0.1, 0], [0.1, 0.08], [0, 0.08]], 9, 0x6a6a6a);
  // on the roof
  block(g, S, 1.2, 1.7, 2.62, 2.78, -0.25, 0.25, WHITE, 0.03); rodOf(g, P, [-2.9, 2.6, 0.9], [-2.9, 3.7, 0.9], 0.012, 0xb8bcc0); for (const [v, w] of [[3.6, 0.35], [3.45, 0.28], [3.3, 0.22]] as const) rodOf(g, P, [-2.9 - w, v, 0.9], [-2.9 + w, v, 0.9], 0.009, 0xb8bcc0, 3); block(g, "rubber", 1.05, 2.15, 0.24, 0.262, -2.1, -1.32, 0x8a9a7a); leftOn(g, l, [1.1, 0.262, -1.45], 1, false);
}

/** Tools hung over their own outlines on the bare wall of a pump house. The wall is `x` and faces -x. */
export function shadowBoard(g: Kit, x: number, y: number, z: number, own: number) {
  const l = luck([x, y, z], 10), q = (z0: number, z1: number, y0: number, y1: number, o: number, t: number) => block(g, P, x - o, x, y + y0, y + y1, z + z0, z + z1, t); block(g, "wood", x - 0.03, x, y, y + 1.05, z - 0.95, z + 0.95, 0xc8b088); const o = 0.036, spanner = (u: number, L: number, hung: boolean, t: number) => { const w = L * 0.09; for (const [d, c] of hung ? [[o, 0x8a5a3a], [0.055, t]] as const : [[o, 0xe8e0d0]] as const) { q(u - w / 2, u + w / 2, 0.85 - L, 0.85, d, c); q(u - w, u + w, 0.83, 0.93, d, c); q(u - w, u + w, 0.79 - L, 0.88 - L, d, c); } };
  for (const [i, L] of [0.6, 0.52, 0.44, 0.37, 0.3].entries()) spanner(-0.75 + i * 0.2, L, i !== 2, 0x9a9ea0); q(0.3, 0.34, 0.25, 0.8, 0.06, 0xa87848); q(0.2, 0.44, 0.76, 0.88, 0.09, 0x5a5e60); q(0.55, 0.88, 0.62, 0.66, 0.05, 0x5a5e60); q(0.55, 0.62, 0.52, 0.74, 0.05, own); q(0.82, 0.88, 0.3, 0.66, 0.05, 0x5a5e60); write(g, "PUT IT BACK", [x - 0.034, y + 0.12, z - 0.1], [0, 0, 1], UP, 0.11, WHITE, { middle: true, l });
}
/** The waste gas flame, a tongue at a time. */
export function flame(g: Kit, x: number, y: number, z: number) {
  const tongue = (dx: number, dz: number, h: number, r: number) => { const pts = Array.from({ length: 8 }, (_, i): V3 => { const t = i / 7; return [x + dx * t * t + Math.sin(t * 7 + dx * 9) * 0.16 * t, y + h * t, z + dz * t * t + Math.cos(t * 6 + dz * 5) * 0.12 * t]; }); limb(g, "lampAmber", pts, (t) => r * (0.55 + 2.2 * t) * (1 - t) ** 0.9 + 0.012, 7, { solid: false, soup: false }); }; tongue(1.1, 0.3, 4.6, 0.5); tongue(-0.3, -0.6, 2.7, 0.36); tongue(2.1, 0.8, 3, 0.3);
  spun(g, S, [x, y - 0.35, z], UP, [[0.3, 0], [0.42, 0.12], [0.42, 0.4], [0.34, 0.4], [0.3, 0.1]], 12, 0x3a322c);
}
