/** Small things this yard is made of, all of them only drawn: wheels, boards, wires, marks on the ground. */
import type { Kit } from "../../kit";
import { linear, vertex } from "../../kit";
import { shade } from "../../steelwork";
import { lathe, luck, seen, type Luck } from "../../parts/hand";
import { batch, limb, rgb } from "../../parts/mesh";
import { MARKS, MARK_SHEET, type MarkId } from "../../marks";
import type { V2, V3 } from "../../parts/forms";
import type { SurfaceId } from "../../surfaces";
import { at, type Face } from "./letters";
import { chip } from "./box";

/** The six ways a face can look, for something square to the map. `o` is its lower left corner as you look at it. */
export const facing = (way: "x+" | "x-" | "z+" | "z-" | "up" | "down", o: V3): Face => ({ o, ...({ "x+": { u: [0, 0, -1], v: [0, 1, 0], n: [1, 0, 0] }, "x-": { u: [0, 0, 1], v: [0, 1, 0], n: [-1, 0, 0] }, "z+": { u: [1, 0, 0], v: [0, 1, 0], n: [0, 0, 1] }, "z-": { u: [-1, 0, 0], v: [0, 1, 0], n: [0, 0, -1] }, up: { u: [1, 0, 0], v: [0, 0, -1], n: [0, 1, 0] }, down: { u: [1, 0, 0], v: [0, 0, 1], n: [0, -1, 0] } } as const satisfies Record<string, Omit<Face, "o">>)[way] }) as unknown as Face;
/** A box without its underside, or without whichever ends are named. */
export function lump4(k: Kit, s: SurfaceId, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, tint: number, o: { top?: boolean; under?: boolean; e?: number } = {}) {
  const sides: [Face, number, number][] = [[facing("x+", [x1, y0, z1]), z1 - z0, y1 - y0], [facing("x-", [x0, y0, z0]), z1 - z0, y1 - y0], [facing("z+", [x0, y0, z1]), x1 - x0, y1 - y0], [facing("z-", [x1, y0, z0]), x1 - x0, y1 - y0]]; if (o.top !== false) sides.push([facing("up", [x0, y1, z1]), x1 - x0, z1 - z0]); if (o.under) sides.push([facing("down", [x0, y0, z0]), x1 - x0, z1 - z0]);
  for (const [f, w, h] of sides) quad(k, s, f, 0, w, 0, h, 0, linear(tint));
}
const TILE: Partial<Record<SurfaceId, number>> = { shipPaint: 3.4, plating: 3.6, wood: 1.6, woodLight: 1.6, rubber: 2, enamel: 7, paint: 3, tread: 1, corrugated: 1.6, zinc: 1.6, cloth: 0.7 };
export function quad(k: Kit, s: SurfaceId, f: Face, u0: number, u1: number, v0: number, v1: number, d: number, c: Readonly<V3>, hi: Readonly<V3> = c) {
  const b = batch(k, s), q = b.pos.length / 3, t = TILE[s] ?? 3, U = f.o[0] + f.o[2] * 0.77, V = f.o[1]; for (const [u, v, e] of [[u0, v0, c], [u1, v0, c], [u1, v1, hi], [u0, v1, hi]] as const) { const p = at(f, u, v, d); vertex(b, p[0], p[1], p[2], f.n[0], f.n[1], f.n[2], (u + U) / t, (v + V) / t, e); } b.idx.push(q, q + 1, q + 2, q, q + 2, q + 3);
}
// where the boards on the light wood scan lie, from the bottom up, clear of the joints between them
const GRAIN = [[0.012, 0.088], [0.112, 0.188], [0.212, 0.293], [0.317, 0.412], [0.437, 0.518], [0.542, 0.618], [0.642, 0.738], [0.762, 0.852], [0.877, 0.985]] as const;
/** One sawn board, cut from a board of the scan so no joint runs across it. `up` turns its grain to run along v. */
export function plank(k: Kit, f: Face, u0: number, u1: number, v0: number, v1: number, d: number, tint: number, l: Luck, up = false, ends?: number) {
  const b = batch(k, "woodLight"), q = b.pos.length / 3, [g0, g1] = l.pick(GRAIN), s = l(0, 1), c = linear(tint), L = (up ? v1 - v0 : u1 - u0) / 1.6, worn = ends === undefined ? c : linear(ends);
  for (const [u, v, a, w] of [[u0, v0, 0, 0], [u1, v0, 1, 0], [u1, v1, 1, 1], [u0, v1, 0, 1]] as const) { const p = at(f, u, v, d), [x, y] = up ? [w, a] : [a, w]; vertex(b, p[0], p[1], p[2], f.n[0], f.n[1], f.n[2], s + x * L, y ? g1 : g0, x ? worn : c); } b.idx.push(q, q + 1, q + 2, q, q + 2, q + 3);
}
/** A wire seen from the front only: two slopes with a ridge, four triangles. */
export function wire(k: Kit, f: Face, a: V2, b: V2, r: number, c: Readonly<V3>, d = 0, s: SurfaceId = "plating") {
  const m = batch(k, s), L = Math.hypot(b[0] - a[0], b[1] - a[1]), x = -(b[1] - a[1]) / L, y = (b[0] - a[0]) / L;
  for (const e of [1, -1]) { const q = m.pos.length / 3, n = [0, 1, 2].map((i) => (f.u[i]! * x * e + f.v[i]! * y * e) * 0.75 + f.n[i]! * 0.66), P: [V2, number, number][] = e > 0 ? [[a, 0, 0], [b, 0, 1], [b, 1, 1], [a, 1, 0]] : [[a, -1, 0], [b, -1, 1], [b, 0, 1], [a, 0, 0]]; for (const [p, w, t] of P) { const z = at(f, p[0] + x * w * r, p[1] + y * w * r, d + (w ? 0 : r)); vertex(m, z[0], z[1], z[2], n[0]!, n[1]!, n[2]!, (t * L) / 3.6, w / 9, c); } m.idx.push(q, q + 1, q + 2, q, q + 2, q + 3); }
}
/** The same line with its corners rounded off. */
const eased = (p: V3[]): V3[] => [p[0]!, ...p.slice(1, -1).flatMap((q, i) => [p[i]!, p[i + 2]!].map((e) => { const t = 0.3; return [q[0] + (e[0] - q[0]) * t, q[1] + (e[1] - q[1]) * t, q[2] + (e[2] - q[2]) * t] as V3; })), p[p.length - 1]!];
/** A hose or a cable that hangs or lies through some points. */
export const hose = (k: Kit, pts: V3[], r: number, tint: number, s: SurfaceId = "rubber", seg = 5) => limb(k, s, pts.length > 3 ? eased(pts) : pts, () => r, seg, { tint, solid: false, soup: false, crease: -1 });
/** A dirty mark on the ground, `w` by `h`. */
export function stainAt(k: Kit, id: MarkId, x: number, y: number, z: number, yaw: number, w: number, h: number, tint: number, strength: number) {
  const [a, b, W, H] = MARKS[id], c = Math.cos(yaw), s = Math.sin(yaw), q = batch(k, "wear"), n = q.pos.length / 3, t = linear(tint), e = 2; q.fade ??= []; while (q.fade.length < n) q.fade.push(1);
  for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]] as const) { const u = (i - 0.5) * w, v = (j - 0.5) * h; vertex(q, x + u * c - v * s, y, z - u * s - v * c, 0, 1, 0, (a + e + i * (W - 2 * e)) / MARK_SHEET, 1 - (b + H - e - j * (H - 2 * e)) / MARK_SHEET, t); q.fade.push(strength); } q.idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
}

/** A wheel with a dished rim, nuts and lugs that run over its shoulders. It turns about x or z, its middle at `p`. `out` is the side with the dish, and 0 gives it one on both. */
export function wheel(k: Kit, p: V3, r: number, w: number, axis: "x" | "z", out: 1 | -1 | 0, o: { rim?: number; seg?: number; nuts?: number } = {}) {
  const seg = o.seg ?? 24, h = w / 2, rim = o.rim ?? 0xd8d2c4, turn = axis === "x" ? { roll: -Math.PI / 2 } : { pitch: Math.PI / 2 }, l = luck(p, 71), start = l(0, 9), q = r * 0.58, RUB = 0x4a4a4a, f = rgb(RUB), grey = rgb(0x6a6660);
  lathe(k, "tyre", p, [[q, -h * 0.86], [r * 0.8, -h], [r * 0.95, -h * 0.9], [r, -h * 0.6], [r, h * 0.6], [r * 0.95, h * 0.9], [r * 0.8, h], [q, h * 0.86]], { ...turn, seg, yaw: 0, tint: (u, j) => { const m = j === 3 || j === 4 ? grey : f, e = Math.round(u * seg) % 2 && j > 1 && j < 6 ? 0.55 : 1; return [m[0] * e, m[1] * e, m[2] * e]; }, dent: (u, j) => (Math.round(u * seg) % 2 && (j === 2 || j === 5) ? 0.955 : 1) });
  const put = (a: number, x: number, y: number): V3 => { const c = Math.cos(a) * x, s = Math.sin(a) * x; return axis === "x" ? [p[0] + y, p[1] + c, p[2] + s] : [p[0] + c, p[1] + s, p[2] + y]; };
  for (const e of out ? [out] : ([1, -1] as const)) {
    const dir = axis === "x" ? 1 : 1, g = e * dir, line = [[q, h * 0.84], [q * 0.95, h * 0.9], [q * 0.88, h * 0.72], [q * 0.8, h * 0.38], [q * 0.46, h * 0.34], [q * 0.42, h * 0.62], [q * 0.2, h * 0.68], [0, h * 0.68]] as V2[]; const c = rgb(rim), dirt = (j: number): V3 => { const m = [0.7, 1, 0.9, 0.5, 0.62, 0.8, 0.5, 0.45][j]!; return [c[0] * m, c[1] * m, c[2] * m * 0.96]; };
    // a lathe looks outward, so the far side is spun the other way up
    const flip = g > 0 ? turn : axis === "x" ? { roll: Math.PI / 2 } : { pitch: -Math.PI / 2 }; lathe(k, "paint", p, line.map(([a, y]): V2 => [a, y]), { ...flip, seg: Math.min(seg, 18), tint: (_, j) => dirt(j) });
    for (let i = 0, n = o.nuts ?? 8; i < n; i++) { const a = start + (i / n) * Math.PI * 2; lathe(k, "plating", put(a, q * 0.63, e * h * 0.36), [[0.026, 0], [0.024, 0.03], [0, 0.034]], { ...flip, seg: 5, tint: 0xc0bcb0 }); }
  }
}
/** Old tyres lying in a heap, none of them quite straight. */
export function tyres(k: Kit, x: number, z: number, n: number) {
  seen(k, (g) => { const l = luck([x, 0, z], 72); for (let i = 0; i < n; i++) { const m = l(0.62, 0.95), f: V3 = [0.29 * m, 0.29 * m, 0.29 * m], old: V3 = [0.44 * m, 0.42 * m, 0.39 * m], e = 0.075, j = i ? 0.05 : 0; lathe(g, "tyre", [x + l(-j, j), 0.088 + i * 0.172, z + l(-j, j)], [[0.2, 0.05], [0.185, -e], [0.2, -e * 1.08], [0.27, -e * 1.1], [0.315, -e * 0.7], [0.32, 0], [0.315, e * 0.7], [0.27, e * 1.1], [0.2, e * 1.08], [0.185, e], [0.2, 0.05]], { seg: 28, yaw: l(0, 6), roll: i ? l(-0.03, 0.03) : 0, tint: (u, q) => q === 0 || q === 10 ? [0.05, 0.05, 0.05] : q > 3 && q < 7 ? (Math.round(u * 28) % 2 ? old : f) : f, dent: (u, q) => (q === 4 || q === 6 ? (Math.round(u * 28) % 2 ? 0.975 : 1) : 1) }); } });
}
export { chip, luck, seen, shade };
