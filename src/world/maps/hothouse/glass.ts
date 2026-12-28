import type { Kit } from "../../kit";
import { instead, luck, pare, seen } from "../../parts/hand";
import { cross, dot, limb, mix, noise, skin, sub, unit } from "../../parts/mesh";
import { scrap, write } from "../../parts/odds";
import { barrier, beam, paint, pole, solid, unseen, type Dir, type Gap, type Paint, type V2, type V3 } from "../../parts/forms";
import { rail } from "../../parts/ways";
import { strip } from "../../parts/wear";

/** `clear` stops feet and nothing else, `frost` can't be seen through but can be shot through, and `gone` is a hole. */
export type Pane = "clear" | "frost" | "gone";
export const WHITE: Paint = paint("paint", 0xeaf4ff), FROST: Paint = paint("paint", 0xd4e4e6);

export interface Glazing { /** columns and rows */ n: [number, number]; /** a corner of the grid. Rows go up */ at: (i: number, j: number) => V3; pane: (i: number, j: number) => Pane; /** how thick a bar is, and how deep */ bar?: [number, number]; drawWidth?: number; /** Corner bars are drawn by the adjoining wall. */ joinEnds?: boolean; /** frost gathers in the corners of clear panes, from 0 to 1 */ rime?: number }
/** A wall or a roof of glass in thin iron bars. Bars stop nothing. */
export function glaze(k: Kit, g: Glazing) {
  const [N, M] = g.n, P = g.at, [w, h] = g.bar ?? [0.045, 0.07], kind = (i: number, j: number): Pane => (i < 0 || j < 0 || i >= N || j >= M ? "gone" : g.pane(i, j)), there = (i: number, j: number) => kind(i, j) !== "gone";
  const straight = (a: V3, b: V3, c: V3) => dot(unit(sub(b, a)), unit(sub(c, b))) > 0.9999;
  // bars run on as far as they're straight, and stop at a hole
  const runs = (n: number, at: (q: number) => V3, need: (q: number) => boolean) => { let from = -1; for (let q = 0; q <= n; q++) { const on = q < n && need(q); if (from >= 0 && (!on || !straight(at(from), at(q), at(q + 1)))) { bar(k, at(from), at(q), w, h, g.drawWidth); from = -1; } if (on && from < 0) from = q; } };
  for (let i = 0; i <= N; i++) { const column = () => runs(M, (j) => P(i, j), (j) => there(i, j) || there(i - 1, j)); if (g.joinEnds && (i === 0 || i === N)) unseen(k, column); else column(); }
  for (let j = 0; j <= M; j++) runs(N, (i) => P(i, j), (i) => there(i, j) || there(i, j - 1));
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) {
    const what = kind(i, j); if (what === "gone") continue;
    const q: V3[] = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], n = unit(cross(sub(q[1]!, q[0]!), sub(q[3]!, q[0]!))), slab = (t: number) => { const lo = q.map((p): V3 => [p[0] - n[0] * t, p[1] - n[1] * t, p[2] - n[2] * t]), hi = q.map((p): V3 => [p[0] + n[0] * t, p[1] + n[1] * t, p[2] + n[2] * t]); return [lo, hi, ...lo.map((_, e) => { const f = (e + 1) % 4; return [lo[e]!, lo[f]!, hi[f]!, hi[e]!]; })]; };
    if (what === "frost") { const v = k.rand(0.9, 1.04), c = [0xe2, 0xf2, 0xff].map((x) => Math.min(255, Math.round(x * v))); instead(k, () => solid(k, paint("paint", (c[0]! << 16) | (c[1]! << 8) | c[2]!), slab(0.012)), (d) => frosted(d, q, n, v)); continue; }
    barrier(k, () => solid(k, FROST, slab(0.02)));
    for (let e = 0; e < 4; e++) if (k.rand() < (g.rime ?? 0.35) * (e < 2 ? 1.4 : 0.6)) corner(k, q[e]!, q[(e + 1) % 4]!, q[(e + 3) % 4]!, n);
  }
}
/** A glazing bar. Its ends are always up against another one. */
function bar(k: Kit, a: V3, b: V3, w: number, h: number, drawWidth?: number) { const d = unit(sub(b, a)), draw = (g: Kit, wide: number) => beam(g, WHITE, a, b, wide, h); pare(k, () => { if (drawWidth) instead(k, () => draw(k, w), (g) => draw(g, drawWidth)); else draw(k, w); }, (x, y, z) => Math.abs(x * d[0] + y * d[1] + z * d[2]) > 0.96); }
/** What `glass` has to be multiplied by to come out as light as this. By itself it's nearly black. */
const pale = (r: number, g: number, b: number, f: number): V3 => [(r * f) / 0.0061, (g * f) / 0.0081, (b * f) / 0.0077];
/** Glass painted over with lime against the summer: brushed on by hand, thin in places, green along the bottom where the damp sits. One in a few has been changed, cracked or patched. 8 triangles, or 20 on a roof. */
function frosted(g: Kit, q: V3[], n: V3, v: number) {
  const l = luck(q[0]!, 220), P = (a: number, b: number, t: number): V3 => [0, 1, 2].map((i) => mix(mix(q[0]![i]!, q[1]![i]!, a), mix(q[3]![i]!, q[2]![i]!, a), b) + n[i]! * t) as V3, tall = Math.hypot(...sub(q[3]!, q[0]!)), nx = 1, nz = tall > 0.75 ? 2 : 1, upright = Math.abs(n[1]) < 0.2, newer = l.one(9) ? l(0.72, 0.86) : 1, up = n[1] > 0 ? 1 : -1;
  if (upright && tall > 0.8 && l.one(48)) { patched(g, l, P); return; }
  for (const e of [1, -1]) skin(g, "glass", Array.from({ length: nx + 1 }, (_, i) => Array.from({ length: nz + 1 }, (_, j) => P(e > 0 ? i / nx : 1 - i / nx, j / nz, e * 0.012))), { crease: -1, tint: (i, j) => {
    const p = P(e > 0 ? i / nx : 1 - i / nx, j / nz, 0), u = p[0] + p[2], brush = noise(u * 1.7 + p[1] * 0.6, p[1] * 1.1 + 5) * 0.6 + noise(u * 4.7, p[1] * 2.3) * 0.4, damp = (1 - j / nz) ** 2 * noise(u * 0.9 + 3, p[1] * 0.4) * (upright ? 0.55 : 0.3), f = v * newer * mix(0.74, 1.16, brush);
    if (!upright && e === up) { const melt = noise(u * 2.3 + 11, 2) * 0.6 + (j / nz) * 0.5; return pale(mix(0.76, 0.3, melt), mix(0.82, 0.42, melt), mix(0.88, 0.5, melt), mix(0.8, 1.1, brush)); } return pale(mix(0.53, 0.2, damp), mix(0.61, 0.3, damp), mix(0.56, 0.12, damp), f); } });
  // a crack runs in from the edge and forks
  if (upright && l.one(20)) { const a: V2 = [l(0.2, 0.8), 0], m: V2 = [l(0.3, 0.7), l(0.3, 0.6)], ends: V2[] = [[l.one(2) ? 0 : 1, l(0.6, 0.9)], [l(0.3, 0.7), 1]], line = (p: V2, r: V2, w: number) => { const L = Math.hypot(r[0] - p[0], r[1] - p[1]), s = (w * (r[1] - p[1])) / L, c = (w * (r[0] - p[0])) / L; for (const e of [1, -1]) scrap(g, [P(p[0] - s, p[1] + c, e * 0.014), P(p[0] + s, p[1] - c, e * 0.014), P(r[0], r[1], e * 0.014)], 0x8fa39c); }; line(m, a, 0.004); for (const r of ends) line(m, r, 0.004); }
  // snow lies along the foot of a pane that's part of a roof
  if (!upright && tall > 0.5) { const n = 3, Q = Array.from({ length: n + 1 }, (_, i): V3[] => { const a = up > 0 ? i / n : 1 - i / n, foot = P(a, 0, 0), h = mix(0.06, 0.6, noise((foot[0] + foot[2]) * 1.7, foot[1] + 4)) * Math.min(1, 1.3 / tall); return [P(a, 0.01, up * 0.016), P(a, h * 0.45, up * 0.065), P(a, h, up * 0.014)]; }); skin(g, "snow", Q, { crease: -1, tint: (_, j) => (j === 1 ? [1, 1, 1] : [0.86, 0.91, 0.98]) }); }
}
/** Two sheets of last week's paper where the glass was. */
function patched(g: Kit, l: ReturnType<typeof luck>, P: (a: number, b: number, t: number) => V3) {
  for (const e of [1, -1]) { const at = (a: number, b: number, t: number) => P(e > 0 ? a : 1 - a, b, e * t), wide = Math.hypot(...sub(P(1, 0, 0), P(0, 0, 0))), right = unit(sub(at(1, 0, 0), at(0, 0, 0))), up = unit(sub(at(0, 1, 0), at(0, 0, 0))); scrap(g, [at(0, 0, 0.01), at(1, 0, 0.01), at(1, 0.6, 0.01), at(0, 0.56, 0.01)], 0xc8bc9c); scrap(g, [at(0, 0.5, 0.013), at(1, 0.54, 0.013), at(1, 1, 0.013), at(0, 1, 0.013)], 0xd8ceb0);
    write(g, l.pick(["SNOW AGAIN", "LATE TRAIN", "PALM GROWS"]), at(0.5, 0.88, 0.016), right, up, wide * 0.12, 0x2c2a28, { middle: true }); write(g, "NEWS", at(0.3, 0.45, 0.014), right, up, wide * 0.17, 0x35322e, { middle: true }); for (let c = 0; c < 3; c++) for (let r = 0; r < 4; r++) scrap(g, [at(0.08 + c * 0.3, 0.6 + r * 0.05, 0.015), at(0.32 + c * 0.3 - l(0, 0.1), 0.6 + r * 0.05, 0.015), at(0.32 + c * 0.3 - l(0, 0.1), 0.62 + r * 0.05, 0.015), at(0.08 + c * 0.3, 0.62 + r * 0.05, 0.015)], 0x8a8474); for (const s of [0.03, 0.97]) scrap(g, [at(s - 0.03, 0.02, 0.017), at(s + 0.03, 0.02, 0.017), at(s + 0.03, 0.98, 0.017), at(s - 0.03, 0.98, 0.017)], 0xb09058); }
}
/** Green along the foot of a wall of whitened glass, on both sides of it. `gaps` are the panes that aren't there, or are clear. */
export function mossed(k: Kit, axis: "x" | "z", at: number, a: number, b: number, y0: number, y1: number, gaps: [from: number, to: number][]) {
  seen(k, (g) => { const l = luck([at, y0, a], 221), holes = gaps.map(([p, q]): Gap => ({ at: (p + q) / 2, w: q - p, lo: y0 - 1, hi: y1 + 1 })); for (const s of ["+", "-"] as const) { const f = { k: g, side: `${axis}${s}` as Dir, at: at + (s === "+" ? 0.015 : -0.015) }; strip(f, "grime", a, b, y0, l(0.28, 0.38), { tint: 0x46562a, strength: 0.85, slide: l(0, 1), gaps: holes }); } });
}
/** Frost creeping out of the corner at `a` toward `b` and `c`. */
function corner(k: Kit, a: V3, b: V3, c: V3, n: V3) {
  const s = k.rand(0.1, 0.32), t = k.rand(0.1, 0.32), to = (p: V3, q: number): V3 => [mix(a[0], p[0], q), mix(a[1], p[1], q), mix(a[2], p[2], q)], m: V3 = [0, 1, 2].map((i) => a[i]! + (b[i]! - a[i]!) * s * 0.36 + (c[i]! - a[i]!) * t * 0.36) as V3, pts = [a, to(b, s), m, to(c, t)], uv = pts.map((p): [number, number] => [p[0] + p[2], p[1]]);
  for (const half of [[0, 1, 2], [0, 2, 3]]) { const f = half.map((i) => pts[i]!), u = half.map((i) => uv[i]!), up = dot(cross(sub(f[1]!, f[0]!), sub(f[2]!, f[0]!)), n) > 0, [x, y] = up ? [f, u] : [[...f].reverse(), [...u].reverse()]; k.poly("paint", x, n, y, 0xf2faff, false, false); k.poly("paint", [...x].reverse(), [-n[0], -n[1], -n[2]], [...y].reverse(), 0xf2faff, false, false); }
}

/** Iron stair winding round a post, from `y` up `high` to a landing its last step meets. `end` is the way that step points, in radians from +x toward +z. */
export function spiral(k: Kit, x: number, y: number, z: number, high: number, end: number, o: { r?: number; turns?: number } = {}) {
  const R = o.r ?? 1.9, turns = o.turns ?? 1.1, n = Math.round(high / 0.2), a0 = end - turns * Math.PI * 2, hub = 0.12, A = (i: number) => a0 + (i / n) * (end - a0), at = (a: number, r: number, h: number): V3 => [x + Math.cos(a) * r, y + h, z + Math.sin(a) * r];
  k.cyl(WHITE.surf, x, y, z, hub, hub, high + 1.2, 12, { tint: WHITE.tint }); k.cyl(WHITE.surf, x, y + high + 1.2, z, 0.2, 0.02, 0.3, 12, { tint: WHITE.tint, solid: false });
  for (let i = 0; i < n; i++) { const h = (high * (i + 1)) / n, [p, q] = [A(i), A(i + 1.12)], foot: V3[] = [at(p, hub * 0.8, h - 0.06), at(q, hub * 0.8, h - 0.06), at(q, R, h - 0.06), at(p, R, h - 0.06)]; solid(k, paint("chequer", 0xffffff), [foot, foot.map((v): V3 => [v[0], v[1] + 0.06, v[2]]), ...foot.map((v, e) => { const u = foot[(e + 1) % 4]!; return [v, u, [u[0], u[1] + 0.06, u[2]] as V3, [v[0], v[1] + 0.06, v[2]] as V3]; })]); }
  for (let i = 1; i < n - 1; i += 2) { const b = Math.min(n - 1, i + 2), h = (q: number) => (high * (q + 0.5)) / n; rail(k, at(A(i), R - 0.05, h(i)), at(A(b), R - 0.05, h(b)), "iron", WHITE.tint); instead(k, () => pole(k, WHITE, at(A(i), R - 0.02, h(i) - 0.16), at(A(b), R - 0.02, h(b) - 0.16), 0.05), () => {}); }
  // one bent tube under the ends of the steps
  seen(k, (g) => limb(g, WHITE.surf, Array.from({ length: n }, (_, i) => at(A(i + 0.5), R - 0.02, (high * (i + 1)) / n - 0.16)), () => 0.045, 6, { solid: false, soup: false, crease: -1, cap: true, tint: WHITE.tint }));
}
