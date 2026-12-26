import type { Kit } from "../../kit";
import { cross, dot, mix, sub, unit } from "../../parts/mesh";
import { barrier, beam, paint, pole, solid, type Paint, type V3 } from "../../parts/forms";
import { rail } from "../../parts/ways";

/** `clear` stops feet and nothing else, `frost` can't be seen through but can be shot through, and `gone` is a hole. */
export type Pane = "clear" | "frost" | "gone";
export const WHITE: Paint = paint("paint", 0xeaf4ff), FROST: Paint = paint("paint", 0xd4e4e6);

export interface Glazing { /** columns and rows */ n: [number, number]; /** a corner of the grid. Rows go up */ at: (i: number, j: number) => V3; pane: (i: number, j: number) => Pane; /** how thick a bar is, and how deep */ bar?: [number, number]; /** frost gathers in the corners of clear panes, from 0 to 1 */ rime?: number }
/** A wall or a roof of glass in thin iron bars. Bars stop nothing. */
export function glaze(k: Kit, g: Glazing) {
  const [N, M] = g.n, P = g.at, [w, h] = g.bar ?? [0.045, 0.07], kind = (i: number, j: number): Pane => (i < 0 || j < 0 || i >= N || j >= M ? "gone" : g.pane(i, j)), there = (i: number, j: number) => kind(i, j) !== "gone";
  const straight = (a: V3, b: V3, c: V3) => dot(unit(sub(b, a)), unit(sub(c, b))) > 0.9999;
  // bars run on as far as they're straight, and stop at a hole
  const runs = (n: number, at: (q: number) => V3, need: (q: number) => boolean) => { let from = -1; for (let q = 0; q <= n; q++) { const on = q < n && need(q); if (from >= 0 && (!on || !straight(at(from), at(q), at(q + 1)))) { beam(k, WHITE, at(from), at(q), w, h); from = -1; } if (on && from < 0) from = q; } };
  for (let i = 0; i <= N; i++) runs(M, (j) => P(i, j), (j) => there(i, j) || there(i - 1, j));
  for (let j = 0; j <= M; j++) runs(N, (i) => P(i, j), (i) => there(i, j) || there(i, j - 1));
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) {
    const what = kind(i, j); if (what === "gone") continue;
    const q: V3[] = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], n = unit(cross(sub(q[1]!, q[0]!), sub(q[3]!, q[0]!))), slab = (t: number) => { const lo = q.map((p): V3 => [p[0] - n[0] * t, p[1] - n[1] * t, p[2] - n[2] * t]), hi = q.map((p): V3 => [p[0] + n[0] * t, p[1] + n[1] * t, p[2] + n[2] * t]); return [lo, hi, ...lo.map((_, e) => { const f = (e + 1) % 4; return [lo[e]!, lo[f]!, hi[f]!, hi[e]!]; })]; };
    if (what === "frost") { const v = k.rand(0.9, 1.04), c = [0xe2, 0xf2, 0xff].map((x) => Math.min(255, Math.round(x * v))); solid(k, paint("paint", (c[0]! << 16) | (c[1]! << 8) | c[2]!), slab(0.012)); continue; }
    barrier(k, () => solid(k, FROST, slab(0.02)));
    for (let e = 0; e < 4; e++) if (k.rand() < (g.rime ?? 0.35) * (e < 2 ? 1.4 : 0.6)) corner(k, q[e]!, q[(e + 1) % 4]!, q[(e + 3) % 4]!, n);
  }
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
  for (let i = 1; i < n - 1; i += 2) { const b = Math.min(n - 1, i + 2), h = (q: number) => (high * (q + 0.5)) / n; rail(k, at(A(i), R - 0.05, h(i)), at(A(b), R - 0.05, h(b)), "iron", WHITE.tint); pole(k, WHITE, at(A(i), R - 0.02, h(i) - 0.16), at(A(b), R - 0.02, h(b) - 0.16), 0.05); }
}
