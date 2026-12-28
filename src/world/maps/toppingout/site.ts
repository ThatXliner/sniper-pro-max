/** The things a building site is made of, drawn to be looked at from a metre away. Drawn only: every one takes a kit from `seen` or `instead`, and its dice from `luck`. */
import type { Kit } from "../../kit";
import { spot, type Dir, type Face, type V2, type V3 } from "../../parts/forms";
import { blend, lathe, near, type Luck } from "../../parts/hand";
import { write } from "../../parts/odds";
import type { SurfaceId } from "../../surfaces";
import { bar, disc, face, odd, plus, sheet, tube, type Block } from "./made";

const TAU = Math.PI * 2, UP: V3 = [0, 1, 0], RIGHT: Record<Dir, V3> = { "x+": [0, 0, -1], "x-": [0, 0, 1], "z+": [1, 0, 0], "z-": [-1, 0, 0] }, OUT: Record<Dir, V3> = { "x+": [1, 0, 0], "x-": [-1, 0, 0], "z+": [0, 0, 1], "z-": [0, 0, -1] };
const INK = 0x2a2824, STEEL = 0x9aa4a8, RUSTY = [0x9a5a3a, 0x8a4c34, 0xa86a48] as const, PAPER = 0xf2efe6;
const mid = (a: V3, b: V3, t: number): V3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// ---------------------------------------------------------------- on walls
/** A flat patch on a wall: its middle along and up, how far out, how wide and high. `lean` turns it. */
export function patch(f: Face, u: number, y: number, o: number, w: number, h: number, tint: number, s: SurfaceId = "paint", lean = 0) {
  const r = RIGHT[f.side], c = Math.cos(lean), q = Math.sin(lean), a: V3 = [r[0] * c, q, r[2] * c], b: V3 = [-r[0] * q, c, -r[2] * q], p = spot(f, u, y, o);
  face(f.k, s, plus(plus(p, a, -w / 2), b, -h / 2), [a[0] * w, a[1] * w, a[2] * w], [b[0] * h, b[1] * h, b[2] * h], tint);
}
/** A shallow box on a wall with its back left out. */
export function plate(f: Face, u: number, y: number, o: number, w: number, h: number, deep: number, tint: number, s: SurfaceId = "enamel") { const r = RIGHT[f.side]; bar(f.k, s, plus(spot(f, u, y, o + deep / 2), r, -w / 2), plus(spot(f, u, y, o + deep / 2), r, w / 2), deep, h, tint, { hide: "l" }); }
export const words = (f: Face, text: string, u: number, y: number, o: number, high: number, tint = INK, l?: Luck, thick?: number) => write(f.k, text, spot(f, u, y, o), RIGHT[f.side], UP, high, tint, { l, middle: true, thick });
/** Where a shutter's tie went through: a cone-shaped hole, stopped up with mortar that never matches. */
export const tie = (g: Kit, at: V3, n: V3, turn = 0) => { disc(g, "paint", at, n, 0.034, 6, 0x5f5a52, turn); disc(g, "paint", plus(at, n, 0.002), n, 0.022, 5, 0xc4beb2, turn); };
/** What the shutters leave on concrete when they come off: the joints between them and a row of filled tie holes. `gaps` are the doors and windows, as along from, to and up from, to. */
export function castMarks(f: Face, from: number, to: number, y0: number, y1: number, gaps: [number, number, number, number][], l: Luck, o: { wide?: number; high?: number; tint?: number } = {}) {
  const wide = o.wide ?? 2.4, high = o.high ?? 2.6, tint = o.tint ?? 0x7d766b, runs = (a: number, b: number, cuts: [number, number][]) => cuts.reduce<[number, number][]>((r, [c, d]) => r.flatMap(([p, q]): [number, number][] => (d <= p || c >= q ? [[p, q]] : [[p, Math.max(p, c)], [Math.min(q, d), q]])).filter(([p, q]) => q - p > 0.05), [[a, b]]);
  const n = Math.max(1, Math.round((to - from) / wide)), m = Math.max(1, Math.round((y1 - y0) / high)), W = (to - from) / n, H = (y1 - y0) / m;
  for (let i = 1; i < n; i++) { const u = from + i * W; for (const [a, b] of runs(y0, y1, gaps.filter((g) => u > g[0] && u < g[1]).map((g) => [g[2], g[3]]))) patch(f, u, (a + b) / 2, 0.004, 0.014, b - a, tint); }
  for (let j = 1; j < m; j++) { const y = y0 + j * H; for (const [a, b] of runs(from, to, gaps.filter((g) => y > g[2] && y < g[3]).map((g) => [g[0], g[1]]))) patch(f, (a + b) / 2, y, 0.004, b - a, 0.012, tint); }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) for (const [p, q] of [[0.22, 0.25], [0.78, 0.25], [0.22, 0.75], [0.78, 0.75]] as const) { const u = from + (i + p) * W, y = y0 + (j + q) * H; if (gaps.some((g) => u > g[0] - 0.05 && u < g[1] + 0.05 && y > g[2] - 0.05 && y < g[3] + 0.05)) continue; tie(f.k, spot(f, u, y, 0.004), OUT[f.side], l(0, 1)); }
}
/** A line where one day's pour stopped and the next began. */
export const joint = (g: Kit, a: V3, b: V3, tint = 0x8b867b, wide = 0.022) => { const x = Math.abs(b[0] - a[0]) > Math.abs(b[2] - a[2]), w = wide / 2; if (x) face(g, "paint", [Math.min(a[0], b[0]), a[1], a[2] + w], [Math.abs(b[0] - a[0]), 0, 0], [0, 0, -wide], tint); else face(g, "paint", [a[0] - w, a[1], Math.max(a[2], b[2])], [wide, 0, 0], [0, 0, -Math.abs(b[2] - a[2])], tint); };
/** Marks sprayed on a floor by whoever set the job out: a cross, and what it means. */
export function setOut(g: Kit, at: V3, text: string, tint: number, l: Luck, yaw = 0) {
  const c = Math.cos(yaw), s = Math.sin(yaw), r: V3 = [c, 0, -s], u: V3 = [-s, 0, -c], T = 0.018;
  for (const [a, b] of [[r, u], [u, r]] as const) { const L = l(0.2, 0.3), w = a === r ? 1 : -1; face(g, "paint", plus(plus(at, a, -L), b, -T * w), [a[0] * L * 2, 0, a[2] * L * 2], [b[0] * T * 2 * w, 0, b[2] * T * 2 * w], tint); }
  write(g, text, plus(plus(at, r, 0.3), u, 0.12), r, u, 0.2, tint, { l, thick: 0.03 });
}

// ---------------------------------------------------------------- timber and steel
/** A wall of shuttering: boards on the side the concrete goes, studs, walings and props behind. Nailed up from what was there, splashed by the last pour. `s` is the side the props are on. */
export function formwork(g: Kit, axis: "x" | "z", at: number, a: number, b: number, y: number, high: number, s: 1 | -1, wood: number, l: Luck, text?: string) {
  const X = axis === "x", P = (u: number, h: number, v: number): V3 => (X ? [u, y + h, at + v] : [at + v, y + h, u]), n = Math.max(1, Math.round((b - a) / 1.25)), w = (b - a) / n, back: V3 = X ? [0, 0, s] : [s, 0, 0];
  const skin = (sg: 1 | -1, u0: number, u1: number, h0: number, h1: number, v: number, tint: number, off: number, m: SurfaceId = "woodLight") => { const fwd = X === sg > 0, o = P(fwd ? u0 : u1, h0, v * sg), e = P(fwd ? u1 : u0, h0, v * sg); face(g, m, o, [e[0] - o[0], 0, e[2] - o[2]], [0, h1 - h0, 0], tint, off); };
  const f = s > 0 ? -1 : 1;
  for (let i = 0; i < n; i++) {
    const u0 = a + w * i, u1 = u0 + w, t = near(l, wood, 0.13), off = l(0, 9), v = 0.07 + l(0, 0.006); skin(f, u0, u1, 0.01, high, v, t, off); skin(s, u0, u1, 0.01, high, 0.07, near(l, wood, 0.1), off + 3.3);
    if (i) skin(f, u0 - 0.007, u0 + 0.007, 0.01, high, 0.0775, 0x4a3420, 0, "paint");
    // cement that got out: along the foot, and down from the top
    const o = f * 0.0795, blot = (cu: number, ch: number, ru: number, rh: number) => { const q = 6, pts: V3[] = [], T: V2[] = []; for (let j = 0; j < q; j++) { const c = (j / q) * TAU * (X === f > 0 ? 1 : -1), r = l(0.6, 1.1), u = Math.min(u1 - 0.01, Math.max(u0 + 0.01, cu + Math.cos(c) * ru * r)), h = Math.min(high - 0.01, Math.max(0.012, ch + Math.sin(c) * rh * r)); pts.push(P(u, h, o)); T.push([u, h]); } g.poly("concrete", pts, X ? [0, 0, f] : [f, 0, 0], T, near(l, 0xe0dcd2, 0.06), false, false); };
    if (!l.one(3)) blot(l(u0 + 0.2, u1 - 0.2), 0.02, l(0.15, 0.45), l(0.05, 0.16)); if (l.one(3)) blot(l(u0 + 0.2, u1 - 0.2), high - 0.02, l(0.05, 0.16), l(0.12, 0.4));
    for (const h of high > 1.5 ? [0.46, high - 0.44] : [high - 0.24]) for (const u of [u0 + w * 0.28, u0 + w * 0.72]) { disc(g, "paint", P(u, h, f * 0.081), X ? [0, 0, f] : [f, 0, 0], 0.026, 6, 0x2e2a26); const q = P(u, h, s * 0.238); disc(g, "enamel", q, back, 0.055, 4, STEEL, 0.785); tube(g, "enamel", q, plus(q, back, 0.05), 0.014, 4, 0x6a5a4a); }
  }
  for (let i = 0; i <= n * 2; i++) { const u = Math.min(b - 0.045, Math.max(a + 0.045, a + (w * i) / 2)); bar(g, "woodLight", P(u, 0, s * 0.115), P(u, high - 0.03, s * 0.115), 0.085, 0.09, near(l, 0xd8a468, 0.1), { up: back, hide: "b", ends: false, off: l(0, 9) }); }
  for (const h of high > 1.5 ? [0.46, high - 0.44] : [high - 0.24]) for (const e of [-0.055, 0.055]) bar(g, "woodLight", P(a - l(0, 0.06), h + e, s * 0.198), P(b + l(0, 0.06), h + e, s * 0.198), 0.075, 0.08, near(l, 0xc89058, 0.1), { off: l(0, 9) });
  // a plank along the top, and its two ends
  bar(g, "woodLight", P(a, high - 0.015, s * 0.045), P(b, high - 0.015, s * 0.045), 0.24, 0.03, near(l, 0xe0b078, 0.08), { off: l(0, 9) }); for (const [u, e] of [[a, -1], [b, 1]] as const) { const o = P(u, 0.01, (X ? e : -e) * 0.07), q = P(u, 0.01, (X ? -e : e) * 0.07); face(g, "woodLight", o, [q[0] - o[0], 0, q[2] - o[2]], [0, high - 0.03, 0], near(l, 0xb88850, 0.1), 0, true); }
  if (high > 1.5) for (let u = a + 0.6; u < b; u += 2.4) { const p = P(u, high - 0.4, s * 0.24), q = P(u, 0.03, s * 1.2), m = mid(p, q, 0.42), t = near(l, 0x9aa4a8, 0.1); tube(g, "enamel", p, m, 0.024, 6, 0xb8bcbc); tube(g, "enamel", m, q, 0.033, 6, t, l(0, 5)); tube(g, "enamel", mid(p, q, 0.4), mid(p, q, 0.45), 0.05, 6, 0x7a3a2a); face(g, "enamel", plus(q, [-0.1, -0.022, 0.1]), [0.2, 0, 0], [0, 0, -0.2], t); }
  if (text) { const i = l.pick(Array.from({ length: n }, (_, j) => j)), r: V3 = X ? [f, 0, 0] : [0, 0, -f]; write(g, text, P(a + w * (i + 0.5), high > 1.5 ? high * 0.8 : high * 0.42, f * 0.083), r, UP, Math.min(0.15, 0.95 / (text.length * 0.71)), INK, { l, middle: true }); }
}
/** What sticks out of a half-poured column: bars with a cap on each so nobody falls on one, and the links that hold them together. */
export function starterBars(g: Kit, x: number, y: number, z: number, high: number, l: Luck, mark: string, ink: number) {
  const top = y + high; for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, 1], [0, -1]] as const) { const p: V3 = [x + a * 0.2, top - 0.02, z + b * 0.2], q: V3 = [p[0] + l(-0.03, 0.03), top + l(1, 1.2), p[2] + l(-0.03, 0.03)], cap = plus(q, UP, 0.03); tube(g, "enamel", p, q, 0.018, 5, l.pick(RUSTY), l(0, 6)); if (l.one(8)) continue; tube(g, "paint", plus(q, UP, -0.05), q, 0.024, 6, 0xe8742a); tube(g, "paint", q, cap, 0.044, 6, 0xf08434, 0, 0.034); disc(g, "paint", cap, UP, 0.034, 6, 0xf89a48); }
  for (const h of [0.24, 0.5, 0.78]) { const e = 0.224, t = l.pick(RUSTY), Y = top + h + l(-0.02, 0.02), tip = l(-0.012, 0.012), C = [[-e, -e, tip], [e, -e, -tip], [e, e, tip], [-e, e, -tip]] as const; C.forEach(([a, b, d], i) => { const [c, f, i2] = C[(i + 1) % 4]!; tube(g, "enamel", [x + a, Y + d, z + b], [x + c, Y + i2, z + f], 0.01, 4, t); }); }
  // the shutters' marks on its sides, and the level somebody has to pour to
  for (const side of ["x+", "x-", "z+", "z-"] as const) { const f: Face = { k: g, side, at: (side[0] === "x" ? x : z) + (side[1] === "+" ? 0.31 : -0.31) }, u = side[0] === "x" ? z : x; for (const h of [0.28, 0.82]) if (h < high - 0.1) tie(g, spot(f, u + l(-0.03, 0.03), y + h, 0.003), OUT[side], l()); }
  const f: Face = { k: g, side: "z-", at: z - 0.31 }; words(f, mark, x, y + 0.56, 0.004, 0.15, ink, l, 0.022); patch(f, x, y + high - 0.09, 0.004, 0.56, 0.012, 0x3a6ab8); patch(f, x + 0.2, y + high - 0.06, 0.004, 0.05, 0.05, 0x3a6ab8, "paint", 0.785);
  for (let i = 0; i < 3; i++) disc(g, "concrete", [x + l(-0.5, 0.5), y + 0.006, z - l(0.36, 0.55)], UP, l(0.03, 0.09), 6, near(l, 0xc4beb2, 0.08), l(0, 6));
}
/** Tubes in a bundle on two timbers, tied with wire. The ends are open, and dabbed with the paint that says how thick they are. */
export function bundle(g: Kit, x: number, y: number, z: number, long: number, axis: "x" | "z", l: Luck, dab: number) {
  const X = axis === "x", P = (u: number, v: number, h: number): V3 => (X ? [x + u, y + h, z + v] : [x + v, y + h, z + u]), n: V3 = X ? [1, 0, 0] : [0, 0, 1];
  for (const u of [-long * 0.35, long * 0.35]) bar(g, "wood", P(u, -0.62, 0.06), P(u, 0.62, 0.06), 0.12, 0.12, 0xc89058, { hide: "b" });
  for (let r = 0; r < 3; r++) for (let i = 0; i < 7 - r; i++) { const v = -0.45 + i * 0.15 + r * 0.07, h = 0.19 + r * 0.13, a = P(-long / 2 + l(-0.2, 0.2), v, h), b = P(long / 2 + l(-0.2, 0.2), v, h), t = near(l, l.pick(RUSTY), 0.12); tube(g, "enamel", a, b, 0.06, 7, t, l(0, 40)); for (const [p, s] of [[a, -1], [b, 1]] as const) { const m: V3 = [n[0] * s, 0, n[2] * s]; disc(g, "enamel", p, m, 0.06, 7, l.one(5) ? t : dab); disc(g, "rubber", plus(p, m, 0.003), m, 0.044, 7, 0x3a3230); } }
  for (const u of [-long * 0.24, long * 0.02, long * 0.27]) { const w = 0.012, e: V3 = [n[0] * w, 0, n[2] * w], C = [P(u, -0.52, 0.17), P(u, -0.4, 0.4), P(u, -0.31, 0.516), P(u, 0.31, 0.516), P(u, 0.42, 0.4), P(u, 0.52, 0.17)]; for (let i = 0; i < 5; i++) { const a = plus(C[i]!, e, X ? 1 : -1), d: V3 = [C[i + 1]![0] - C[i]![0], C[i + 1]![1] - C[i]![1], C[i + 1]![2] - C[i]![2]]; face(g, "enamel", a, d, [e[0] * (X ? -2 : 2), 0, e[2] * (X ? -2 : 2)], 0x4a4038); } }
}
/** Welded mesh waiting for the next pour, up on little blocks. */
export function mat(g: Kit, x: number, y: number, z: number, l: Luck) {
  for (let i = 0; i < 9; i++) { tube(g, "enamel", [x - 1.8, y + 0.06, z - 1.7 + i * 0.42], [x + 1.8 + l(-0.05, 0.05), y + 0.06, z - 1.7 + i * 0.42], 0.013, 5, l.pick(RUSTY), l(0, 9)); tube(g, "enamel", [x - 1.7 + i * 0.42, y + 0.083, z - 1.8], [x - 1.7 + i * 0.42, y + 0.083, z + 1.8 + l(-0.05, 0.05)], 0.013, 5, l.pick(RUSTY), l(0, 9)); }
  for (const a of [-1.28, 0.4, 1.24]) for (const b of [-1.28, -0.02, 1.24]) bar(g, "concrete", [x + a - 0.05, y + 0.024, z + b], [x + a + 0.05, y + 0.024, z + b], 0.08, 0.048, 0xf0ece4, { hide: "b" });
}
/** A drum of cable: boards bolted up into two wheels, the cable wound between them, and its loose end. It lies along z. */
export function reel(g: Kit, x: number, y: number, z: number, cable: number, l: Luck) {
  const R = 0.62, N = 22, turn = (Math.floor(l(0, N)) / N) * TAU, wood = near(l, 0xe8c890, 0.12);
  for (const e of [-1, 1]) for (const [v, s] of [[0.47, 1], [0.37, -1]] as const) { const n: V3 = [0, 0, e * s], c: V3 = [x, y + R, z + e * v]; disc(g, "woodLight", c, n, R, N, s > 0 ? wood : blend(wood, 0x6a4a30, 0.35), turn); if (s < 0) continue; disc(g, "enamel", plus(c, n, 0.004), n, 0.15, 10, 0x8a9094); disc(g, "rubber", plus(c, n, 0.007), n, 0.055, 8, 0x2a2624); for (let i = 0; i < 4; i++) { const a = turn + (i / 4) * TAU, q: V3 = [x + Math.cos(a) * 0.36, y + R + Math.sin(a) * 0.36, c[2]]; disc(g, "enamel", plus(q, n, 0.01), n, 0.028, 6, 0x6a6460); } write(g, l.pick(["40 M", "ISH", "25", "3 LEFT", "HOT"]), [x, y + R + 0.24, c[2] + n[2] * 0.006], [n[2], 0, 0], UP, 0.1, INK, { l, middle: true }); }
  for (const e of [-0.42, 0.42]) tube(g, "woodLight", [x, y + R, z + e - 0.05], [x, y + R, z + e + 0.05], R, N, blend(wood, 0x8a6238, 0.4), l(0, 3));
  // a wound layer is a row of round turns, so its edge goes in and out
  const T = 6; sheet(g, "paint", 16, T * 2, (u, v) => { const a = u * TAU, r = 0.4 + (Math.round(v * T * 2) % 2 ? 0.03 : 0); return [x + Math.cos(a) * r, y + R + Math.sin(a) * r, z - 0.37 + v * 0.74]; }, (_, v) => (Math.round(v * T * 2) % 2 ? cable : blend(cable, 0x000000, 0.55)));
  let p: V3 = [x + 0.43, y + R - 0.05, z + 0.12]; for (const q of [[0.45, 0.32, 0.14], [0.52, 0.12, 0.2], [0.68, 0.02, 0.32], [0.9, 0.018, 0.3], [1.02, 0.018, 0.16]] as const) { const o: V3 = [x + q[0], y + q[1], z + q[2]]; tube(g, "paint", p, o, 0.017, 5, cable); p = o; } disc(g, "enamel", p, [0.6, 0, -0.8], 0.012, 5, 0xc87a3a);
}

// ---------------------------------------------------------------- loads on pallets
/** Bricks as they come from the yard: courses with nothing between them, no two firings alike, and two straps. */
export function bricks(g: Kit, b: Block, l: Luck, tint: number) {
  const A = 5, D = 8, C = 11, e = 0.008, X = (t: number, u: number, v: number): V3 => plus(plus(plus(b.o, b.x, t), b.y, u), b.z, v), S = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s], dark = blend(tint, 0x1c1410, 0.78);
  const sides = [[X(0, 0, 1), b.x, A], [X(1, 0, 0), S(b.x, -1), A], [X(1, 0, 1), S(b.z, -1), D], [X(0, 0, 0), b.z, D]] as const;
  for (const [o, u, n] of sides) {
    const L = Math.hypot(...u), out: V3 = [(u[2] / L) * -0.004, 0, (u[0] / L) * 0.004]; face(g, "concrete", plus(o, out, -1), u, b.y, dark);
    for (let c = 0; c < C; c++) { const cut = Math.floor(l(1, n)); for (const [p, q] of [[0, cut], [cut, n]] as const) face(g, "concrete", plus(plus(o, b.y, c / C + e / 2), u, p / n + 0.002), S(u, (q - p) / n - 0.004), S(b.y, 1 / C - e * 1.4), near(l, tint, 0.2), l(0, 9)); }
    for (let i = 1; i < n; i++) face(g, "concrete", plus(plus(o, u, i / n - 0.004 / L), out, 0.5), S(u, 0.008 / L), b.y, dark);
  }
  face(g, "concrete", X(0, 0.997, 1), b.x, S(b.z, -1), dark); for (let i = 0; i < D; i++) { const cut = Math.floor(l(1, A)); for (const [p, q] of [[0, cut], [cut, A]] as const) face(g, "concrete", X(p / A + 0.003, 1.001, (i + 1) / D - 0.005), S(b.x, (q - p) / A - 0.006), S(b.z, -(1 / D - 0.01)), near(l, tint, 0.2), l(0, 9)); } for (let i = 1; i < A; i++) face(g, "concrete", X(i / A - 0.004, 1.003, 1), S(b.x, 0.008), S(b.z, -1), dark);
  for (const t of [0.27, 0.73]) { const w = S(b.x, 0.024), n = Math.hypot(...b.z), f: V3 = [b.z[0] / n, 0, b.z[2] / n]; face(g, "paint", plus(X(t, 0, 1), f, 0.007), w, b.y, 0x26303a); face(g, "paint", plus(plus(X(t, 0, 0), f, -0.007), w), S(w, -1), b.y, 0x26303a); face(g, "paint", plus(plus(X(t, 1, 1), UP, 0.006), f, 0.007), w, S(b.z, -1.015), 0x26303a); }
}
/** A cardboard box, taped down the middle, with a label and which way up it goes. */
export function carton(g: Kit, b: Block, l: Luck) {
  const S = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s], X = (t: number, u: number, v: number): V3 => plus(plus(plus(b.o, b.x, t), b.y, u), b.z, v), tint = near(l, 0xc49a68, 0.12), tape = l.one(3) ? 0xe8dcc0 : 0xa87848, lx = Math.hypot(...b.x), lz = Math.hypot(...b.z), nz: V3 = [b.z[0] / lz, 0, b.z[2] / lz], nx: V3 = [b.x[0] / lx, 0, b.x[2] / lx];
  const sides = [[X(0, 0, 1), b.x, nz], [X(1, 0, 0), S(b.x, -1), S(nz, -1)], [X(1, 0, 1), S(b.z, -1), nx], [X(0, 0, 0), b.z, S(nx, -1)]] as const, tag = Math.floor(l(0, 4));
  sides.forEach(([o, u, n], i) => {
    const o1 = plus(o, n, 0.003), at = (p: number, q: number) => plus(plus(o1, u, p), b.y, q), box = (p: number, q: number, w: number, h: number, t: number) => face(g, "clay", at(p, q), S(u, w), S(b.y, h), t); face(g, "clay", o, u, b.y, i > 1 ? blend(tint, 0x7a5a38, 0.12) : tint, l(0, 3));
    if (i > 1) { box(0.44, 0.76, 0.12, 0.24, tape); box(0.36, 0.52, 0.28, 0.1, 0x3a2a1c); } else box(0.02, 0.985, 0.96, 0.012, 0x7a5636);
    if (i === tag) { box(0.08, 0.14, 0.36, 0.34, PAPER); for (const [q, w] of [[0.4, 0.26], [0.33, 0.18], [0.2, 0.3]] as const) face(g, "clay", plus(at(0.11, q), n, 0.002), S(u, w), S(b.y, q < 0.3 ? 0.07 : 0.03), 0x3a3834); }
    if (i === (tag + 1) % 4) for (const p of [0.66, 0.8]) { const a = at(p, 0.14), w = S(u, 0.1); g.poly("clay", [plus(plus(a, b.y, 0.18), w, -0.25), plus(plus(a, b.y, 0.18), w, 1.25), plus(plus(a, b.y, 0.36), w, 0.5)], n, [[0, 0], [1, 0], [0.5, 1]], 0x4a3828, false, false); face(g, "clay", plus(a, w, 0.28), S(w, 0.44), S(b.y, 0.2), 0x4a3828); }
  });
  face(g, "clay", X(0, 1, 1), b.x, S(b.z, -1), blend(tint, 0xffffff, 0.08), l(0, 3)); face(g, "clay", plus(X(0, 1, 0.56), UP, 0.003), b.x, S(b.z, -0.12), tape); face(g, "clay", plus(X(0, 1, 0.505), UP, 0.005), b.x, S(b.z, -0.01), 0x6a4a30);
}

// ---------------------------------------------------------------- along the edge
/** One length of debris net, tied up at four places so it hangs in swags, dirtier toward its foot. */
export function net(g: Kit, a: V3, b: V3, high: number, tint: number, l: Luck) {
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(d[0], d[2]) || 1, n: V3 = [d[2] / L, 0, -d[0] / L], q = l(0, 9), belly = l(0.02, 0.06), low = blend(tint, 0x7a6a58, 0.45);
  sheet(g, "cloth", 9, 2, (u, v) => { const s = Math.abs(Math.sin(u * Math.PI * 3)), o = Math.sin(u * 21 + q + v * 4) * 0.012 + Math.sin(v * Math.PI) * belly; return [a[0] + d[0] * u + n[0] * o, a[1] + d[1] * u - (1 - v) * high - v * s * 0.045 - (1 - v) * Math.sin(u * 9 + q) * 0.015, a[2] + d[2] * u + n[2] * o]; }, (_, v) => (v < 0.3 ? low : tint), [L, high], q);
  for (const t of [0.01, 0.333, 0.667, 0.99]) { const p = mid(a, b, t); for (const s of [1, -1]) face(g, "rubber", plus(plus(p, n, 0.034 * s), [d[0] / L, 0, d[2] / L], -0.007 * s).map((c, i) => (i === 1 ? c - 0.03 : c)) as V3, [(d[0] / L) * 0.014 * s, 0, (d[2] / L) * 0.014 * s], [0, 0.085, 0], 0x55524c); }
}

// ---------------------------------------------------------------- big things
/** A skip: ribs, a rolled rim, lugs for the chains, and whatever came out of the building today. */
export function skip(g: Kit, x: number, y: number, z: number, tint: number, l: Luck) {
  const W = 1.34, D = 0.84, H = 1.05, dark = blend(tint, 0x2a1a10, 0.35), n = odd(l(0, 50));
  for (const side of ["z+", "z-", "x+", "x-"] as const) {
    const X = side[0] === "x", f: Face = { k: g, side, at: X ? x + (side === "x+" ? W : -W) : z + (side === "z+" ? D : -D) }, u = X ? z : x, half = X ? D : W, r = RIGHT[side], c = spot(f, u, y, 0); face(g, "shipPaint", plus(plus(c, r, -half), UP, 0.06), [r[0] * half * 2, 0, r[2] * half * 2], [0, H - 0.06, 0], tint, l(0, 7));
    const inner: V3 = [-OUT[side][0] * 0.07, 0, -OUT[side][2] * 0.07]; face(g, "shipPaint", plus(plus(plus(c, r, half - 0.07), UP, 0.6), inner), [-r[0] * (half - 0.07) * 2, 0, -r[2] * (half - 0.07) * 2], [0, H - 0.62, 0], dark, l(0, 7));
    bar(g, "shipPaint", plus(plus(c, r, -half - 0.03), [0, H - 0.03, 0]), plus(plus(c, r, half + 0.03), [0, H - 0.03, 0]), 0.12, 0.09, blend(tint, 0xffffff, 0.08), { off: l(0, 5) }); bar(g, "shipPaint", plus(plus(c, r, -half - 0.02), [0, 0.05, 0]), plus(plus(c, r, half + 0.02), [0, 0.05, 0]), 0.07, 0.1, dark, { hide: "b", off: l(0, 5) });
    for (const t of X ? [-0.4, 0.4] : [-0.92, -0.3, 0.32, 0.94]) bar(g, "shipPaint", plus(plus(c, r, t), [0, 0.1, 0]), plus(plus(c, r, t), [0, H - 0.075, 0]), 0.08, 0.07, blend(tint, 0x2a1a10, 0.12), { up: OUT[side], ends: false, hide: "b", off: l(0, 5) });
    if (X) for (const t of [-0.6, 0.6]) { const p = plus(plus(c, r, t), [0, 0.78, 0]); tube(g, "enamel", p, plus(p, OUT[side], 0.1), 0.045, 7, 0x6a6460); disc(g, "enamel", plus(p, OUT[side], 0.1), OUT[side], 0.07, 8, 0x8a8480); } else { for (const t of [-1.2, 1.2]) for (let i = 0; i < 4; i++) patch(f, u + t, y + 0.24 + i * 0.16, 0.004, 0.16, 0.08, i % 2 ? 0xe8e4dc : 0xb83028); words(f, side === "z+" ? "NO CATS" : "SKIP TO THE END", u, y + 0.6, 0.075, side === "z+" ? 0.17 : 0.11, 0xf0e8d8, l); }
  }
  sheet(g, "rubble", 9, 6, (u, v) => [x - 1.26 + u * 2.52, y + 0.7 + Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * 0.2 + n(Math.round(u * 9), Math.round(v * 6)) * 0.12, z + 0.76 - v * 1.52], (u, v) => blend(0xe4dccc, 0x9a8a78, n(Math.round(u * 9) + 20, Math.round(v * 6))), [2.5, 1.5]);
  for (let i = 0; i < 11; i++) { const p: V3 = [x + l(-1.05, 1.05), y + 0.87 + l(0, 0.06), z + l(-0.55, 0.55)], a = l(0, TAU), t = l(-0.35, 0.35), L = i < 6 ? l(0.07, 0.14) : l(0.25, 0.7), d: V3 = [Math.cos(a) * L, t * L, Math.sin(a) * L], wood = i > 5, stay = (v: number, c: number, r: number) => Math.min(c + r, Math.max(c - r, v)); p[0] = stay(p[0], x, 1.18 - Math.abs(d[0])); p[2] = stay(p[2], z, 0.68 - Math.abs(d[2])); bar(g, wood ? "woodLight" : "concrete", plus(p, d, -1), plus(p, d), wood ? 0.09 : l(0.1, 0.2), wood ? 0.035 : l(0.08, 0.14), wood ? near(l, 0xd8b080, 0.15) : l.pick([0xb8543a, 0xd8d0c4, 0xc8c0b4, 0xa84a34]), { off: l(0, 9) }); }
  tube(g, "enamel", [x + 0.3, y + 0.85, z - 0.2], [x + 1.02, y + 1.5, z + 0.34], 0.019, 7, 0xd8b078, 0, 0.022); tube(g, "enamel", [x + 0.92, y + 1.41, z + 0.265], [x + 1.02, y + 1.5, z + 0.34], 0.026, 7, 0xb83028); disc(g, "enamel", [x + 1.02, y + 1.5, z + 0.34], [0.65, 0.59, 0.48], 0.026, 7, 0xb83028);
}
/** Paint and lamps on the helipad, and the seam round its edge. */
export function helipad(g: Kit, x: number, y: number, z: number, l: Luck, limit: string) {
  const Y = y + 0.012, N = 44, at = (a: number, r: number): V3 => [x + Math.cos(a) * r, Y, z + Math.sin(a) * r];
  // the ring is worn through in places, where the skids come down
  for (let i = 0; i < N; i++) { const a = (i / N) * TAU, b = ((i + 1) / N) * TAU, p = at(a, 4.76), q = at(a, 5.05), r = at(b, 5.05), s = at(b, 4.76); g.poly("paint", [p, s, r, q], UP, [p, s, r, q].map((c): V2 => [c[0], c[2]]), near(l, l.one(9) ? 0xb89a5a : 0xf0b83c, 0.06), false, false); }
  const block = (cx: number, cz: number, w: number, d: number) => face(g, "paint", [x + cx - w / 2, Y, z + cz + d / 2], [w, 0, 0], [0, 0, -d], 0xf0ebe0); for (const s of [-1, 1]) block(s * 1.3, 0, 0.55, 4); block(0, 0, 2.05, 0.55);
  // scuffs across it, in the roof's own colour
  for (let i = 0; i < 9; i++) { const a = l(0, TAU), r = l(0.4, 2.1), t = l(-0.5, 0.5), L = l(0.2, 0.7), c = Math.cos(t), s = Math.sin(t); face(g, "tarRoof", [x + Math.cos(a) * r, Y + 0.003, z + Math.sin(a) * r], [c * L, 0, s * L], [s * 0.05, 0, -c * 0.05], 0xffffff, l(0, 5)); }
  write(g, limit, [x, Y, z + 3.3], [-1, 0, 0], [0, 0, 1], 0.7, 0xf0ebe0, { middle: true, thick: 0.1 });
  for (let i = 0; i < 28; i += 4) { const a = ((i + 0.5) / 28) * TAU, p = at(a, 5.9); lathe(g, "enamel", [p[0], y, p[2]], [[0.13, 0], [0.13, 0.03], [0.085, 0.045]], { seg: 9, tint: 0x4a4e52 }); lathe(g, "lampAmber", [p[0], y, p[2]], [[0.07, 0.045], [0.065, 0.09], [0.035, 0.118], [0, 0.125]], { seg: 8 }); for (const t of [0, 1.57]) { const c = Math.cos(t) * 0.085, s = Math.sin(t) * 0.085, Q = [[-1, 0.04], [-0.75, 0.115], [0, 0.145], [0.75, 0.115], [1, 0.04]] as const; for (let j = 0; j < 4; j++) tube(g, "enamel", [p[0] + c * Q[j]![0], y + Q[j]![1], p[2] + s * Q[j]![0]], [p[0] + c * Q[j + 1]![0], y + Q[j + 1]![1], p[2] + s * Q[j + 1]![0]], 0.006, 3, 0x3a3e42); } }
}
/** A windsock on its hoop, half full of wind. */
export function windsock(g: Kit, at: V3, tint: number, l: Luck) {
  const q = l(0, 6), r = (t: number) => 0.27 - t * 0.15, y = (t: number) => -0.08 * t - 0.28 * t * t, P = (t: number, a: number, k = 1): V3 => [at[0] + 0.12 + t * 2.1, at[1] + y(t) + Math.sin(a) * r(t) * k, at[2] + Math.sin(t * 4 + q) * 0.05 * t + Math.cos(a) * r(t) * k];
  for (let i = 0; i < 5; i++) sheet(g, "cloth", 10, 2, (u, v) => P((i + v) / 5, -u * TAU, 1 + Math.sin(u * TAU * 3 + v * 3 + i * 2) * 0.035 * (i + v)), i % 2 ? 0xf4ece0 : tint, [1.5, 0.42], i);
  for (let i = 0; i < 12; i++) tube(g, "enamel", P(0, (i / 12) * TAU, 1.02), P(0, ((i + 1) / 12) * TAU, 1.02), 0.012, 4, STEEL); for (const a of [0.2, 2.2, 4.3]) tube(g, "enamel", [at[0], at[1] + 0.05, at[2]], P(0, a), 0.006, 3, STEEL); tube(g, "enamel", [at[0], at[1] - 0.12, at[2]], [at[0], at[1] + 0.16, at[2]], 0.062, 8, 0x5a6064);
}
/** A louvred opening on one side of a machine: a dark hole, a frame and the blades across it. */
function louvre(f: Face, u: number, y: number, w: number, h: number, tint: number, n: number) {
  patch(f, u, y, 0.004, w, h, 0x1c1e20); const r = RIGHT[f.side], out = OUT[f.side]; for (let i = 0; i < n; i++) { const p = plus(spot(f, u, y - h / 2 + ((i + 0.1) / n) * h, 0.034), r, -w / 2); face(f.k, "enamel", p, [r[0] * w, 0, r[2] * w], [-out[0] * 0.026, (h / n) * 0.66, -out[2] * 0.026], tint, i * 0.3); }
  for (const e of [-1, 1]) { plate(f, u + e * (w / 2 + 0.02), y, 0, 0.04, h + 0.08, 0.045, tint); plate(f, u, y + e * (h / 2 + 0.02), 0, w, 0.04, 0.045, tint); }
}
/** A fan set in the top of something: a cowl, blades that stopped, and the guard that keeps fingers out. */
function fan(g: Kit, x: number, y: number, z: number, r: number, l: Luck, tint: number, high = 0.1) {
  const a0 = l(0, 6); lathe(g, "enamel", [x, y, z], [[r + 0.05, 0], [r + 0.03, high], [r, high], [r - 0.01, 0.01]], { seg: 18, tint }); disc(g, "rubber", [x, y + 0.012, z], UP, r, 18, 0x2a2c2e);
  for (let i = 0; i < 4; i++) { const a = a0 + (i / 4) * TAU, P = (t: number, q: number, h: number): V3 => [x + Math.cos(a + t) * q, y + h, z + Math.sin(a + t) * q]; g.poly("enamel", [P(0.55, r * 0.24, 0.05), P(0.5, r * 0.92, 0.055), P(0, r * 0.92, 0.02), P(0, r * 0.24, 0.02)], UP, [[0, 0], [1, 0], [1, 1], [0, 1]], 0x5a6268, false, false); } disc(g, "enamel", [x, y + 0.06, z], UP, r * 0.26, 10, 0x8a9296);
  for (const q of [0.36, 0.68]) for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU, b = ((i + 1) / 14) * TAU, A: V3 = [x + Math.cos(a) * r * q, y + high, z + Math.sin(a) * r * q], B: V3 = [x + Math.cos(b) * r * q, y + high, z + Math.sin(b) * r * q]; bar(g, "enamel", A, B, 0.012, 0.008, 0xb8c0c2, { ends: false, hide: "blr" }); } for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI + 0.4, c = Math.cos(a) * r, s = Math.sin(a) * r; bar(g, "enamel", [x - c, y + high + 0.002, z - s], [x + c, y + high + 0.002, z + s], 0.014, 0.008, 0xb8c0c2, { ends: false, hide: "blr" }); }
}
/** The air for a whole building that nobody has moved into yet: a big cased unit with louvres and a door, and a pair of outdoor coolers. */
export function plant(g: Kit, y: number, l: Luck, tint: number) {
  const box = (x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, t: number) => { for (const [side, at, a, b] of [["x+", x1, z0, z1], ["x-", x0, z0, z1], ["z+", z1, x0, x1], ["z-", z0, x0, x1]] as const) patch({ k: g, side, at }, (a + b) / 2, (y0 + y1) / 2, 0, b - a, y1 - y0, t, "shipPaint"); face(g, "shipPaint", [x0, y1, z1], [x1 - x0, 0, 0], [0, 0, z0 - z1], blend(t, 0xffffff, 0.12), 2); };
  const feet = (xs: readonly number[], z0: number, z1: number) => { for (const x of xs) bar(g, "enamel", [x, y + 0.05, z0], [x, y + 0.05, z1], 0.1, 0.1, 0x4a4e52, { hide: "b" }); };
  // the cased one, on two rails
  const a = tint, dark = blend(tint, 0x30363a, 0.35); box(-2.8, -0.4, y + 0.1, y + 1.5, 39.1, 40.9, a); feet([-2.7, -0.5], 39.08, 40.92);
  const S: Face = { k: g, side: "z-", at: 39.1 }, N: Face = { k: g, side: "z+", at: 40.9 }, E: Face = { k: g, side: "x+", at: -0.4 }, W: Face = { k: g, side: "x-", at: -2.8 };
  for (const [f, u] of [[S, -1.6], [N, -1.6], [E, 40], [W, 40]] as const) { const w = f.side[0] === "x" ? 0.9 : 1.2; for (const e of [-1, 1]) plate(f, u + e * (w - 0.03), y + 0.8, 0, 0.06, 1.38, 0.014, dark); plate(f, u, y + 1.47, 0, w * 2, 0.06, 0.016, dark); }
  louvre(S, -1, y + 0.84, 0.9, 0.96, dark, 9); louvre(W, 40, y + 0.84, 1.2, 0.96, dark, 9);
  for (const f of [S, N]) { const u = f === S ? -2.16 : -1.05; plate(f, u, y + 0.82, 0, 0.78, 1.16, 0.022, blend(a, 0xffffff, 0.06), "shipPaint"); for (const h of [0.42, 1.2]) plate(f, u + (f === S ? 0.38 : -0.38), y + h, 0.02, 0.05, 0.13, 0.02, 0x6a7074); plate(f, u - (f === S ? 0.28 : -0.28), y + 0.8, 0.022, 0.035, 0.2, 0.04, 0x3a3e42); patch(f, u, y + 1.2, 0.025, 0.2, 0.2, 0xf0c030, "paint", 0.785); words(f, "!", u, y + 1.2, 0.028, 0.12); patch(f, u, y + 1.2, 0.03, 0.022, 0.1, INK); patch(f, u, y + 1.12, 0.03, 0.022, 0.022, INK); words(f, f === S ? "FAN 1" : "HUMS", u, y + 0.98, 0.025, 0.09, INK, l); }
  plate(N, -2.2, y + 0.9, 0, 0.56, 0.62, 0.05, dark, "shipPaint"); for (let i = 0; i < 3; i++) patch(N, -2.36 + i * 0.16, y + 1.06, 0.054, 0.07, 0.07, [0x3a8a4a, 0xc0382c, 0xe8c040][i]!); patch(N, -2.2, y + 0.86, 0.054, 0.4, 0.16, 0x20262a); words(N, "0 0 0", -2.2, y + 0.86, 0.057, 0.09, 0x9ad0a0);
  box(-2.38, -0.82, y + 1.5, y + 1.56, 39.42, 40.58, dark); fan(g, -1.6, y + 1.56, 40, 0.5, l, dark, 0.06);
  // lagged pipes out of its end, down and along the roof to the hut
  for (const [e, t] of [[39.62, 0xd8d8d0], [39.86, 0x3a6a8a]] as const) { const P: V3[] = [[-0.4, y + 0.42, e], [-0.16, y + 0.42, e], [-0.095, y + 0.393, e], [-0.068, y + 0.328, e], [-0.068, y + 0.01, e]]; for (let i = 1; i < P.length; i++) tube(g, "paint", P[i - 1]!, P[i]!, 0.055, 8, t, i); for (const [a, c] of [[[-0.2, 0.42], [-0.17, 0.42]], [[-0.068, 0.3], [-0.068, 0.27]]] as const) tube(g, "enamel", [a[0], y + a[1], e], [c[0], y + c[1], e], 0.063, 8, 0x8a9094); disc(g, "enamel", [-0.068, y + 0.01, e], UP, 0.11, 10, 0x6a7074); }
  // the coolers: fins all round, corner posts, two fans on top
  const b = blend(tint, 0xf0ece0, 0.45); box(2.6, 4.2, y + 0.1, y + 0.97, 35.4, 37.8, b); feet([2.75, 4.05], 35.38, 37.82);
  for (const [side, at, u, w] of [["x+", 4.2, 36.6, 2.4], ["x-", 2.6, 36.6, 2.4], ["z+", 37.8, 3.4, 1.6], ["z-", 35.4, 3.4, 1.6]] as const) { const f: Face = { k: g, side, at }; patch(f, u, y + 0.52, 0.004, w - 0.18, 0.66, 0x8a9296, "zinc"); for (const e of side[0] === "x" ? [-0.6, 0, 0.6] : [-0.36, 0.36]) plate(f, u + e, y + 0.52, 0, 0.03, 0.66, 0.016, b); for (const h of [0.34, 0.7]) plate(f, u, y + h, 0.004, w - 0.18, 0.014, 0.012, b); }
  const V: Face = { k: g, side: "x-", at: 2.6 }; plate(V, 35.72, y + 0.6, 0, 0.34, 0.5, 0.03, blend(b, 0x30363a, 0.15), "shipPaint"); words(V, "COLD", 35.72, y + 0.72, 0.033, 0.08, 0x2a5a8a, l); words(V, "MOSTLY", 35.72, y + 0.6, 0.033, 0.055, INK, l);
  for (const z of [36, 37.2]) fan(g, 3.4, y + 0.97, z, 0.46, l, blend(b, 0x30363a, 0.25), 0.035);
}
/** The front of a crane cab: glass in a frame, a wiper, a rail for whoever cleans it, and its name. */
export function cab(g: Kit, name: string, tint: number) {
  const f: Face = { k: g, side: "z-", at: 27.7 }, w: Face = { k: g, side: "x-", at: 10.9 }, Y = 10.1, dark = 0x3a4044;
  for (const [s, u, half] of [[f, 11.5, 0.56], [w, 28.3, 0.53]] as const) { for (const e of [-1, 1]) plate(s, u + e * half, Y + 1.17, 0, 0.07, 1.06, 0.05, dark); for (const h of [0.66, 1.68]) plate(s, u, Y + h, 0, half * 2 + 0.07, 0.07, 0.05, dark); plate(s, u, Y + 0.32, 0, half * 2, 0.36, 0.012, tint); }
  plate(f, 11.32, Y + 1.17, 0.02, 0.03, 1, 0.03, dark); bar(g, "rubber", [11.7, Y + 0.72, 27.655], [11.95, Y + 1.3, 27.655], 0.02, 0.02, 0x2a2a2a); words(f, name, 11.5, Y + 0.32, 0.015, 0.2, 0xf4ecd8, undefined, 0.032);
  // its door, a grab rail and the hatch in the roof
  plate(w, 28.35, Y + 0.33, 0.012, 0.3, 0.04, 0.03, dark); const T = Y + 1.8; bar(g, "enamel", [11.2, T + 0.02, 28.5], [11.8, T + 0.02, 28.5], 0.6, 0.04, 0xd8d4c8, { hide: "b" }); bar(g, "enamel", [11.42, T + 0.055, 28.28], [11.58, T + 0.055, 28.28], 0.03, 0.03, dark); for (const e of [11, 12]) tube(g, "enamel", [e, T, 28.95], [e, T + 0.09, 28.95], 0.012, 5, dark); tube(g, "enamel", [11, T + 0.09, 28.95], [12, T + 0.09, 28.95], 0.012, 5, dark);
}

// ---------------------------------------------------------------- walls half built
/** A stud wall: boards up for some of the way, taped and filled but not painted, and bare steel after. Runs from `a` to `b`, boarded to `done`, and to waist height past it. */
export function stud(g: Kit, axis: "x" | "z", at: number, a: number, b: number, done: number, y: number, H: number, l: Luck) {
  const X = axis === "x", board = 0xe4ded2, tape = 0xf8f4ec, zinc = 0xb8c0c2, P = (u: number, h: number, v: number): V3 => (X ? [u, y + h, at + v] : [at + v, y + h, u]);
  for (const side of (X ? ["z+", "z-"] : ["x+", "x-"]) as Dir[]) {
    const f: Face = { k: g, side, at: at + (side[1] === "+" ? 0.075 : -0.075) }, low: Face = { ...f, at: at + (side[1] === "+" ? 0.06 : -0.06) }; let i = 0;
    for (let u = a; u < done - 0.01; u += 1.2, i++) { const e = Math.min(done, u + 1.2), m = (u + e) / 2, w = e - u; patch(f, m, y + H / 2, 0, w, H - 0.03, near(l, board, 0.05), "clay"); patch(f, m, y + 0.045, 0.001, w, 0.05, 0x9a9184, "clay"); if (u > a) patch(f, u, y + H / 2, 0.003, l(0.13, 0.19), H - 0.04, near(l, tape, 0.02), "clay", l(-0.006, 0.006)); for (const x of [0.3, 0.6, 0.9]) if (x < w - 0.1) for (const h of [0.45, 1.1, 1.75, 2.4, 3]) disc(g, "clay", spot(f, u + x + l(-0.012, 0.012), y + h + l(-0.03, 0.03), 0.003), OUT[side], l(0.026, 0.045), 6, tape, l(0, 6)); }
    patch(low, (done + b) / 2, y + 0.5, 0, b - done, 1, near(l, board, 0.05), "clay"); for (let u = done + 0.3; u < b - 0.05; u += 0.6) for (const h of [0.12, 0.5, 0.88]) disc(g, "paint", spot(low, u, y + h, 0.003), OUT[side], 0.009, 5, 0x3a3a38); words(low, side[1] === "+" ? l.pick(["1200", "CUT HERE", "NOT YET"]) : l.pick(["LEFT A BIT", "MORE HERE", "??"]), (done + b) / 2, y + 0.68, 0.004, 0.09, 0x6a7a9a, l, 0.008);
  }
  // what shows at the edges of the boards
  bar(g, "clay", P(done, 0.02, 0), P(done, H - 0.02, 0), X ? 0.012 : 0.15, X ? 0.15 : 0.012, 0xc8c0b0, { up: [0, 0, 1], ends: false }); bar(g, "clay", P(a, 0.02, 0), P(a, H - 0.02, 0), X ? 0.012 : 0.15, X ? 0.15 : 0.012, 0xc8c0b0, { up: [0, 0, 1], ends: false }); bar(g, "clay", P(done, 0.995, 0), P(b, 0.995, 0), 0.12, 0.012, 0xc8c0b0, { hide: "b" }); bar(g, "clay", P(b - 0.006, 0, 0), P(b - 0.006, 1, 0), X ? 0.012 : 0.12, X ? 0.12 : 0.012, 0xc8c0b0, { up: [0, 0, 1], ends: false });
  bar(g, "enamel", P(a, H - 0.025, 0), P(b, H - 0.025, 0), 0.11, 0.05, zinc); for (let u = a + Math.ceil((done - a) / 0.6 + 0.02) * 0.6; u <= b + 0.01; u += 0.6) { const v = Math.min(b - 0.03, u); bar(g, "enamel", P(v, 1, 0), P(v, H - 0.05, 0), X ? 0.045 : 0.1, X ? 0.1 : 0.045, near(l, zinc, 0.06), { up: [0, 0, 1], ends: false, off: l(0, 9) }); for (const h of [1.45, 2.15, 2.85]) for (const s of [-1, 1]) patch({ k: g, side: (X ? (s > 0 ? "x+" : "x-") : s > 0 ? "z+" : "z-"), at: v + s * 0.0225 }, at, y + h, 0.002, 0.032, 0.085, 0x2a2e30); }
}

// ---------------------------------------------------------------- where people are
/** What's hung up by the lockers: hats, waistcoats and one coat that's been there since the foundations. */
export function pegs(f: Face, u: number, y: number, l: Luck, team: number) {
  const g = f.k, r = RIGHT[f.side], o = OUT[f.side]; plate(f, u, y, 0, 2.3, 0.13, 0.03, 0xc89a62, "woodLight");
  const things = ["vest", "hat", "coat", "vest", "hat"] as const; things.forEach((t, i) => {
    const p = u - 0.92 + i * 0.46, c = spot(f, p, y, 0.03); tube(g, "enamel", c, plus(plus(c, o, 0.09), UP, 0.025), 0.012, 5, 0x8a9094);
    if (t === "hat") { const col = l.pick([0xf2f0ea, 0xf0c030, team, 0x3a78b8]), n: V3 = [o[0] * 0.94, 0.34, o[2] * 0.94], e: V3 = [-o[0] * 0.34, 0.94, -o[2] * 0.34], m = plus(plus(c, o, 0.05), UP, -0.06); sheet(g, "paint", 12, 4, (a, b) => { const q = a * TAU, h = (b * Math.PI) / 2, k = Math.cos(h) * 0.125 * (1 + 0.12 * Math.abs(Math.sin(q))); return plus(plus(plus(m, r, Math.cos(q) * k), e, Math.sin(q) * k), n, Math.sin(h) * 0.13); }, (a) => (Math.abs(((a * 4) % 2) - 1) < 0.1 ? blend(col, 0xffffff, 0.3) : col)); sheet(g, "paint", 12, 1, (a, b) => { const q = a * TAU, k = 0.128 + (1 - b) * (Math.sin(q) < -0.3 ? 0.06 : 0.018); return plus(plus(plus(m, r, Math.cos(q) * k), e, Math.sin(q) * k), n, b * 0.004); }, blend(col, 0x000000, 0.12)); return; }
    const coat = t === "coat", L = coat ? 0.95 : 0.66, col = coat ? 0x4a5648 : i ? 0xe8e038 : 0xf08030, top = plus(c, UP, 0.02), S = (a: number, b: number, k = 0): V3 => { const w = (coat ? 0.2 : 0.21) * (1 - 0.32 * b ** 3) * (1 + 0.05 * Math.sin(b * 5)), x = (a * 2 - 1) * w; return plus(plus([top[0], top[1] - (1 - b) * L + Math.abs(a - 0.5) * -0.1 * b, top[2]], r, x), o, 0.02 + Math.cos((a - 0.5) * Math.PI) * 0.075 * (1.1 - 0.5 * b) + Math.sin(a * 17 + i) * 0.01 * (1 - b) + k); };
    sheet(g, "cloth", 8, 5, (a, b) => S(a, b), (a, b) => (Math.abs(a - 0.5) < 0.01 ? blend(col, 0x000000, 0.35) : b < 0.1 ? blend(col, 0x5a4a38, 0.3) : col), [0.42, L], i);
    if (!coat) { for (const b of [0.22, 0.42]) sheet(g, "paint", 8, 1, (a, q) => S(a, b + q * 0.075, 0.005), 0xe4e8e8); for (const a of [0.2, 0.68]) sheet(g, "paint", 1, 3, (p, q) => S(a + p * 0.12, 0.5 + q * 0.45, 0.005), 0xe4e8e8); }
  });
}
/** Two doors that don't open, the button everybody still presses, and where it says the lift is. */
export function lift(f: Face, u: number, y: number, l: Luck) {
  const steel = 0xb4bcbe, dark = 0x5a6266; for (const e of [-1, 1]) { patch(f, u + e * 0.475, y + 1.06, 0.006, 0.94, 2.1, near(l, steel, 0.03), "enamel"); plate(f, u + e * 1.02, y + 1.1, 0, 0.14, 2.2, 0.05, dark); patch(f, u + e * 0.475, y + 0.14, 0.009, 0.9, 0.22, 0x8a9294, "plating"); }
  patch(f, u, y + 1.06, 0.009, 0.012, 2.1, 0x14181a); plate(f, u, y + 2.18, 0, 2.18, 0.14, 0.05, dark); patch(f, u, y + 0.012, 0.03, 1.9, 0.02, 0x3a3e40); patch(f, u, y + 2.18, 0.053, 0.44, 0.1, 0x14181a); words(f, "-1/2", u, y + 2.18, 0.056, 0.07, 0xf09a3c);
  // shut with whatever was to hand
  for (const [a, h] of [[0.5, 1.15], [-0.42, 1.02]] as const) for (let i = -4; i <= 4; i++) patch(f, u + i * 0.232, y + h + i * 0.232 * Math.tan(a), 0.012 + (a > 0 ? 0.002 : 0), 0.118 / Math.cos(a) * 2 + 0.002, 0.07, i % 2 ? 0x24262a : 0xf0c030, "paint", a);
  plate(f, u + 1.4, y + 1.15, 0, 0.13, 0.3, 0.025, steel); for (const [h, t] of [[1.21, 0xf0ece0], [1.09, 0xe8a040]] as const) disc(f.k, "paint", spot(f, u + 1.4, y + h, 0.028), OUT[f.side], 0.032, 9, t); patch(f, u + 1.42, y + 0.8, 0.005, 0.26, 0.2, PAPER, "paint", 0.05); words(f, "PRESSED IT", u + 1.42, y + 0.84, 0.008, 0.028, INK, l); words(f, "41 TIMES", u + 1.42, y + 0.77, 0.008, 0.034, 0xb02a20, l);
}
/** A corkboard: the drawing nobody follows, a rota, a lost glove, and a cake sale. */
export function board(f: Face, u: number, y: number, l: Luck, team: number) {
  patch(f, u, y, 0.012, 1.7, 1.05, 0xb08a5a, "clay"); for (const e of [-1, 1]) { plate(f, u + e * 0.86, y, 0, 0.05, 1.12, 0.03, 0xd0a878, "woodLight"); plate(f, u, y + e * 0.54, 0, 1.72, 0.05, 0.03, 0xd0a878, "woodLight"); }
  const note = (a: number, h: number, w: number, k: number, t: number, lean: number) => { patch(f, u + a, y + h, 0.016 + Math.abs(lean) * 0.02, w, k, t, "clay", lean); disc(f.k, "paint", spot(f, u + a, y + h + k * 0.42, 0.024), OUT[f.side], 0.012, 6, l.pick([0xc0302a, 0x2a6ab0, 0xe8c040])); };
  const s = f.side === "x+" || f.side === "z-" ? -1 : 1; note(-0.42 * s, 0.06, 0.66, 0.8, PAPER, 0.015); elevation(f, u - 0.42 * s, y + 0.03, 0.024, 0.5, 0.6, 0x3a5a9a); note(0.18 * s, 0.24, 0.34, 0.42, 0xf4e8b0, -0.05); words(f, "ROTA", u + 0.18 * s, y + 0.36, 0.022, 0.05); for (let i = 0; i < 5; i++) { patch(f, u + 0.18 * s, y + 0.29 - i * 0.045, 0.022, l(0.16, 0.26), 0.012, 0x5a5a58); } note(0.58 * s, 0.22, 0.3, 0.34, 0xf0b8b0, 0.08); words(f, "CAKE", u + 0.58 * s, y + 0.27, 0.022, 0.065, 0xa02a4a, l); words(f, "FRIDAY", u + 0.58 * s, y + 0.18, 0.022, 0.045, INK, l); note(0.4 * s, -0.26, 0.6, 0.34, 0xe4eef0, -0.02); words(f, "LOST", u + 0.4 * s, y - 0.2, 0.022, 0.07, INK, l); words(f, "ONE GLOVE", u + 0.4 * s, y - 0.31, 0.022, 0.05, team, l);
}
/** A drawing of the tower, all lines, the way it was meant to be. */
export function elevation(f: Face, u: number, y: number, o: number, w: number, h: number, ink: number) {
  const L = (a: number, b: number, c: number, d: number) => patch(f, u + a, y + b, o, c, d, ink); for (const e of [-1, 1]) { L(e * w * 0.3, -h * 0.08, 0.006, h * 0.72); } for (let i = 0; i < 7; i++) L(0, -h * 0.44 + i * h * 0.12, w * 0.6, i ? 0.004 : 0.01); L(0, h * 0.28, w * 0.24, 0.006); for (const e of [-1, 1]) L(e * w * 0.12, h * 0.2, 0.005, h * 0.16); L(w * 0.42, -h * 0.08, 0.003, h * 0.72); for (const e of [-1, 1]) L(w * 0.42, -h * 0.08 + e * h * 0.36, 0.05, 0.004); L(w * 0.34, -h * 0.46, w * 0.3, 0.03);
}
/** The drawing on a wall by itself, with what the engineer thinks of it. */
export function plans(f: Face, u: number, y: number, l: Luck, said: string) { const t = l(-0.03, 0.03); patch(f, u, y, 0.005, 0.92, 0.66, 0xe8eef4, "clay", t); elevation(f, u - 0.2, y, 0.009, 0.42, 0.56, 0x3a5a9a); elevation(f, u + 0.22, y, 0.009, 0.36, 0.5, 0x3a5a9a); for (const [a, b] of [[-0.42, 0.29], [0.42, 0.29], [-0.42, -0.29], [0.42, -0.29]] as const) patch(f, u + a, y + b, 0.01, 0.1, 0.035, 0xd8d0a8, "paint", a * b > 0 ? 0.8 : -0.8); words(f, said, u + 0.02, y + 0.04, 0.012, 0.085, 0xc0302a, l, 0.012); }
/** The programme, on a whiteboard: how long everything was going to take, and in red how long it did. */
export function programme(f: Face, u: number, y: number, l: Luck) {
  patch(f, u, y, 0.02, 2.4, 1.15, 0xf6f6f2); for (const e of [-1, 1]) { plate(f, u + e * 1.21, y, 0, 0.04, 1.21, 0.035, 0xa8b0b2); plate(f, u, y + e * 0.585, 0, 2.4, 0.04, 0.035, 0xa8b0b2); } plate(f, u, y - 0.63, 0, 1.1, 0.02, 0.07, 0xa8b0b2); for (let i = 0; i < 3; i++) patch(f, u - 0.3 + i * 0.22, y - 0.612, 0.05, 0.13, 0.018, [0xc0302a, 0x2a5ab0, 0x2a2a2a][i]!);
  const s = f.side === "x+" || f.side === "z-" ? -1 : 1; ["DIG", "FLOORS", "LIFT", "GLASS", "PARTY"].forEach((t, i) => { const h = y + 0.36 - i * 0.18; words(f, t, u - 0.92 * s, h, 0.024, 0.07, INK, l); const a = -0.5 + i * 0.24, w = [0.3, 0.42, 0.2, 0.3, 0.16][i]!; patch(f, u + (a + w / 2) * s, h + 0.02, 0.024, w, 0.05, 0x4a8ac0); if (i !== 4) patch(f, u + (a + w / 2 + 0.14) * s, h - 0.05, 0.024, w + 0.28, 0.022, 0xc0302a); }); words(f, "??", u + 0.95 * s, y - 0.36, 0.024, 0.13, 0xc0302a, l); for (let i = 0; i < 5; i++) patch(f, u + (-0.5 + i * 0.36) * s, y, 0.022, 0.004, 1.06, 0xc8d0d4);
}
/** The site rules, on a painted board. */
export function rules(f: Face, u: number, y: number, tint: number) { plate(f, u, y, 0, 1, 1.24, 0.02, 0xf0ece0); patch(f, u, y + 0.5, 0.023, 1, 0.24, tint); words(f, "RULES", u, y + 0.5, 0.027, 0.13, 0xf8f4e8, undefined, 0.022); ["1 HAT", "2 BOOTS", "3 NO RACING", "4 LOOK UP", "5 DONT LOOK DOWN"].forEach((t, i) => words(f, t, u, y + 0.27 - i * 0.18, 0.024, 0.068, INK)); }
/** New glass between two uprights. The pane itself is left out, or there'd be nothing to see through it. What tells you it's there is what the glaziers left: tape, film, a sticker. */
export function glazed(f: Face, u: number, w: number, y0: number, y1: number, l: Luck, tint: number) {
  const m = (y0 + y1) / 2, h = y1 - y0, kind = l(); plate(f, u, y0 + 0.03, 0, w, 0.06, 0.06, tint); plate(f, u, y1 - 0.04, 0, w, 0.08, 0.06, tint);
  const cross = (cy: number, a: number, t: number) => { for (const e of [-1, 1]) patch(f, u, cy + l(-0.04, 0.04), 0.012 + e * 0.001, Math.hypot(w * 0.98, a), 0.055, t, "paint", e * Math.atan2(a, w * 0.98)); };
  if (kind < 0.42) cross(m + l(-0.2, 0.1), l(1.7, 2.4), l.pick([0xf4f0e4, 0xf4f0e4, 0xf0c030])); else if (kind < 0.66) { const top = l(0.35, 0.8) * h, q = l(0, 9), r = RIGHT[f.side]; sheet(f.k, "paint", 7, 3, (a, b) => { const e = b * (top + Math.sin(a * 7 + q) * 0.12 + (a > 0.7 ? (a - 0.7) * -1.2 : 0)); return plus(plus(spot(f, u, y0 + 0.06 + e, 0.012 + (b === 1 ? 0.02 + 0.05 * Math.abs(Math.sin(a * 5 + q)) : 0)), r, (a - 0.5) * (w - 0.1)), UP, 0); }, (_, b) => blend(0x4a86b8, 0x9ac4dc, b * 0.7)); for (const e of [0.22, 0.42]) words(f, "SMASHPROOF ISH", u, y0 + e * h * 0.8, 0.018, 0.07, 0xd8ecf4); }
  if (kind < 0.8) { const a = u + l.pick([-1, 1]) * (w / 2 - 0.26), b = y1 - 0.34; patch(f, a, b, 0.014, 0.22, 0.16, 0xf6f4ee); patch(f, a, b + 0.045, 0.016, 0.22, 0.05, 0x3a8a5a); for (const q of [-0.005, -0.04]) patch(f, a, b + q, 0.016, 0.15, 0.012, 0x6a6a68); }
}
/** Concrete that went down this morning, with a board to say so and the boots of whoever didn't read it. */
export function wet(g: Kit, x: number, y: number, z: number, l: Luck) {
  const N = 16, pts: V3[] = [], T: V2[] = []; for (let i = 0; i < N; i++) { const a = (i / N) * -TAU, c = Math.cos(a), s = Math.sin(a), q = 1 / Math.max(Math.abs(c), Math.abs(s)) ** 0.7; const p: V3 = [x + c * q * 1.2 * l(0.95, 1.06), y + 0.012, z + s * q * 0.85 * l(0.95, 1.06)]; pts.push(p); T.push([p[0], p[2]]); } g.poly("concrete", pts, UP, T, 0x827e76, false, false);
  for (const e of [-1, 1]) bar(g, "woodLight", [x - 1.5, y + 0.03, z + e * 1.06], [x + 1.45, y + 0.03, z + e * 1.06 + l(-0.05, 0.05)], 0.05, 0.06, near(l, 0xd8b080, 0.1), { hide: "b" });
  // trowel sweeps, then eight steps straight across and off the far side, fainter each time
  for (let i = 0; i < 7; i++) { const a = l(0.2, 2.6), cx = x + l(-0.7, 0.7), cz = z + l(-0.4, 0.4); for (let j = 0; j < 3; j++) { const b = a + j * 0.35, r = 0.42, p: V3 = [cx + Math.cos(b) * r, y + 0.0145, cz + Math.sin(b) * r * 0.6], q: V3 = [cx + Math.cos(b + 0.35) * r, y + 0.0145, cz + Math.sin(b + 0.35) * r * 0.6]; bar(g, "concrete", p, q, 0.012, 0.002, 0x736f68, { ends: false, hide: "blr" }); } }
  for (let i = 0; i < 9; i++) { const u = x - 0.95 + i * 0.36, side = i % 2 ? 0.11 : -0.11, on = u < x + 1.18, t = on ? 0x3f3d39 : blend(0x8a867c, 0xc4beb0, (i - 6) / 3), c: V3 = [u, y + (on ? 0.016 : 0.008), z + 0.1 + side + (i - 4) * 0.05], print = (cx: number, a: number, b: number) => { const P: V3[] = [], U: V2[] = []; for (let j = 0; j < 7; j++) { const w = (j / 7) * -TAU; P.push([c[0] + cx + Math.cos(w) * a, c[1], c[2] + Math.sin(w) * b]); U.push([j, 0]); } g.poly("rubber", P, UP, U, t, false, false); }; print(0.05, 0.095, 0.05); print(-0.1, 0.042, 0.038); }
  // the board leans on a bucket's worth of nothing: two legs and a crosspiece
  const f: Face = { k: g, side: "z-", at: z - 1.16 }; for (const e of [-0.24, 0.24]) bar(g, "woodLight", [x - 0.9 + e, y, z - 1.13], [x - 0.9 + e, y + 0.72, z - 1.13], 0.045, 0.03, 0xc89a62, { up: [0, 0, 1] }); bar(g, "woodLight", [x - 1.24, y + 0.56, z - 1.14], [x - 0.56, y + 0.56, z - 1.14], 0.03, 0.26, 0xe8c890, {}); words(f, "WET", x - 0.9, y + 0.56, 0.002, 0.15, 0xf8f0dc, l, 0.026);
}
/** The tree they put up when a building can't get any higher, lashed to the flagpole. */
export function tree(g: Kit, x: number, y: number, z: number, l: Luck, team: number) {
  const n = odd(l(0, 40)); tube(g, "wood", [x + 0.09, y - 0.35, z], [x + 0.09, y + 1.9, z], 0.05, 6, 0x9a7050, 0, 0.02); for (const h of [-0.2, 0.05]) tube(g, "cloth", [x + 0.04, y + h, z], [x + 0.04, y + h + 0.06, z], 0.13, 8, 0xe8dcc0);
  for (let t = 0; t < 5; t++) { const lo = y + t * 0.36, r = 0.72 - t * 0.125, hi = lo + 0.62 - t * 0.03; sheet(g, "cloth", 18, 2, (u, v) => { const i = Math.round(u * 18) % 18, a = -(u * TAU) + t, q = r * (i % 2 ? 0.66 : 1) * (0.9 + n(i, t) * 0.25); return [x + 0.09 + Math.cos(a) * q * (1.04 - v), lo + (hi - lo) * v - (i % 2 ? 0 : 0.12) * (1 - v), z + Math.sin(a) * q * (1.04 - v)]; }, (_, v) => blend(0x6a9a50, 0x2c5430, v * 0.8), [2, 0.6], t); }
  for (let i = 0; i < 12; i++) { const a = l(0, TAU), t = l(0, 4), r = (0.7 - t * 0.13) * 0.92, p: V3 = [x + 0.09 + Math.cos(a) * r, y + t * 0.36 + 0.02, z + Math.sin(a) * r], w: V3 = [-Math.sin(a) * 0.05, 0, Math.cos(a) * 0.05]; face(g, "cloth", plus(plus(p, UP, -0.34), w, 0.4), w, [Math.cos(a) * 0.03 - w[0] * 0.4, 0.34, Math.sin(a) * 0.03 - w[2] * 0.4], [team, 0xf4ece0, 0xd8342c, 0xf0c030][i % 4]!); }
}
/** Sheets stood on edge against the glass: some ply, some plasterboard, none of them quite square to the next. */
export function sheets(g: Kit, x: number, y: number, z: number, l: Luck) {
  for (let i = 0; i < 6; i++) { const ply = i < 3, w = ply ? 1.1 : 1.02, h = 2.16 - (i % 3) * 0.05 - (ply ? 0 : 0.2), t = 0.24, a = x - 0.13 + i * 0.09 + 0.12, zz = z + l(-0.05, 0.05), up: V3 = [-Math.sin(t) * h * 0.5, Math.cos(t) * 0 + h * 0.99, 0], s: SurfaceId = ply ? "woodLight" : "clay", c = ply ? near(l, 0xf0d4a4, 0.1) : near(l, 0xe0dace, 0.05); face(g, s, [a + 0.03, y, zz + w / 2], [0, 0, -w], up, c, l(0, 6), ply); for (const e of [-1, 1]) face(g, "clay", e > 0 ? [a - 0.03, y, zz + w / 2] : [a + 0.03, y, zz - w / 2], [e * 0.06, 0, 0], up, ply ? 0xb88a58 : 0xd0c8b8); face(g, "clay", plus([a - 0.03, y, zz + w / 2], up), [0.06, 0, 0], [0, 0, -w], ply ? 0xc89a66 : 0xd8d0c0); }
  const a = x + 0.47, up: V3 = [-0.114, 0.993, 0]; write(g, "LAST ONE", [a - 0.15 + 0.012, y + 1.25, z], [0, 0, -1], up, 0.11, 0x8a3a2a, { l, middle: true });
}
/** A net slung out under the edge on two arms, with what it has caught. */
export function sling(g: Kit, x0: number, x1: number, y: number, z: number, tint: number, l: Luck) {
  const q = l(0, 9), at = (u: number, v: number): V3 => [x0 + (x1 - x0) * u, y - 0.6 + v * 0.8 - 4 * u * (1 - u) * (0.35 + 2.6 * v * (1 - v)) * 0.5 + Math.sin(u * 21 + v * 5 + q) * 0.02, z - v * 1.7]; sheet(g, "cloth", 8, 5, at, (_, v) => (v < 0.7 ? blend(tint, 0x6a5a48, 0.3) : tint), [x1 - x0, 1.9], q);
  for (let i = 0; i < 3; i++) { const p = plus(at(l(0.35, 0.65), l(0.3, 0.6)), UP, 0.05), a = l(0, 3); bar(g, "woodLight", p, plus(p, [Math.cos(a) * 0.4, 0.02, Math.sin(a) * 0.4]), 0.08, 0.04, near(l, 0xd8b080, 0.15), { off: l(0, 9) }); }
}
/** Six scaffold boards with bands round their ends, on a frame of thin tube with a foot under each leg. */
export function perch(g: Kit, x0: number, x1: number, y: number, z0: number, z1: number, foot: number, l: Luck, steel: number) {
  const n = 6, w = (x1 - x0) / n; for (let i = 0; i < n; i++) { const x = x0 + w * (i + 0.5), a = z0 - l(0, 0.05), b = z1 + l(0, 0.05); bar(g, "woodLight", [x, y - 0.019, a], [x, y - 0.019, b], w - 0.014, 0.038, near(l, 0xd8b888, 0.14), { off: l(0, 9) }); for (const e of [a + 0.03, b - 0.03]) bar(g, "zinc", [x - w / 2 + 0.006, y - 0.019, e], [x + w / 2 - 0.006, y - 0.019, e], 0.035, 0.042, 0xb8c0c0); }
  for (const z of [z0 + 0.1, z1 - 0.1]) bar(g, "enamel", [x0, y - 0.05, z], [x1, y - 0.05, z], 0.05, 0.024, steel); for (const x of [x0 + 0.1, x1 - 0.1]) bar(g, "enamel", [x, y - 0.05, z0 + 0.02], [x, y - 0.05, z1 - 0.02], 0.05, 0.022, steel);
  for (const x of [x0 + 0.1, x1 - 0.1]) for (const z of [z0 + 0.1, z1 - 0.1]) { tube(g, "enamel", [x, foot, z], [x, y - 0.05, z], 0.04, 9, near(l, steel, 0.08), l(0, 5)); tube(g, "enamel", [x, foot + 0.55, z], [x, foot + 0.62, z], 0.052, 9, 0x8a9094); bar(g, "enamel", [x - 0.09, foot + 0.006, z], [x + 0.09, foot + 0.006, z], 0.18, 0.012, 0x8a9094, { hide: "b" }); }
}
/** Plates and bolts where a steel column comes down on the slab. */
export function shoe(g: Kit, x: number, y: number, z: number, tint: number) { bar(g, "shipPaint", [x - 0.41, y + 0.015, z], [x + 0.41, y + 0.015, z], 0.82, 0.03, tint, { hide: "b" }); for (const a of [-1, 1]) for (const b of [-1, 1]) { const p: V3 = [x + a * 0.355, y + 0.03, z + b * 0.355]; tube(g, "enamel", p, plus(p, UP, 0.03), 0.026, 6, 0x8a8c8c); disc(g, "enamel", plus(p, UP, 0.03), UP, 0.026, 6, 0xa0a4a4); } }
/** Somebody's lunch, left on the table the wireless is on: the paper, half a sandwich and a hand of cards. */
export function supper(g: Kit, at: V3, l: Luck) {
  const on = (x: number, z: number, h: number): V3 => [at[0] + x * 0.98 + z * 0.2, at[1] + h, at[2] - x * 0.2 + z * 0.98], flat = (x: number, z: number, w: number, d: number, a: number, h: number, t: number) => { const c = Math.cos(a), s = Math.sin(a); face(g, "clay", plus(plus(on(x, z, h), [c, 0, -s], -w / 2), [-s, 0, -c], -d / 2), [c * w, 0, -s * w], [-s * d, 0, -c * d], t); };
  flat(-0.36, 0.16, 0.3, 0.24, 0.5, 0.004, PAPER); for (let i = 0; i < 4; i++) flat(-0.36 + (i - 1.5) * 0.055, 0.16, 0.04, 0.17, 0.5, 0.006, 0x8a8a86); for (let i = 0; i < 5; i++) flat(0.36 + i * 0.022, 0.2 - i * 0.006, 0.05, 0.075, 0.35 - i * 0.18, 0.005 + i * 0.001, i === 2 ? 0xc0382c : 0xf4f0e8);
  const p = on(-0.4, 0.12, 0.022); bar(g, "clay", plus(p, [-0.055, 0, 0]), plus(p, [0.055, 0, 0.02]), 0.09, 0.03, 0xd8a868, { hide: "b" }); bar(g, "clay", plus(p, [-0.05, 0.001, 0]), plus(p, [0.06, 0.001, 0.022]), 0.096, 0.008, 0x7aa050, { hide: "bat" }); void l;
}
