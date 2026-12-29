/** What stands in the temple yard, seen from a step away: the bell, the box for coins, the wishes, the basin, the raked gravel and the wall round it. Only looked at. */
import type { Kit } from "../../kit";
import { batch, hash, mix, rgb, unit } from "../../parts/mesh";
import { beam, paint, type Rect, type V2, type V3 } from "../../parts/forms";
import { lathe, luck } from "../../parts/hand";
import { boulder, cut, flags, GILT, tile } from "./craft";
import { loose } from "../../parts/loose";
import { SLATE } from "./festival";
import { cord, MATT, patch } from "./paper";

const INK: V3 = [0.03, 0.022, 0.02];
/** The gravel stops behind the wall it's held in by, and there's a kerb wherever the wall has a gap. */
export function terrace(g: Kit, r: Rect, y: number, gaps: readonly (readonly [number, number])[], tint: number) {
  const [x0, x1, z0, z1] = r; g.poly("gravel", [[x0, y, z1], [x1, y, z1], [x1, y, z0 + 0.3], [x0, y, z0 + 0.3]], [0, 1, 0], [[x0, z1], [x1, z1], [x1, z0 + 0.3], [x0, z0 + 0.3]], tint, false, false);
  for (const [a, b] of gaps) for (let i = 0, n = Math.max(2, Math.round((b - a) / 1.1)); i < n; i++) g.slab("blocks", mix(a, b, i / n) + 0.008, mix(a, b, (i + 1) / n) - 0.008, y - 0.4, y + 0.004, z0, z0 + 0.32, { bevel: 0.02, tint: [0xd8d0c4, 0xc4bcb0, 0xe0d8cc][i % 3]! });
}
/** Lines a monk drew this morning. They go round whatever stands in the way. */
export function raked(g: Kit, x0: number, x1: number, y: number, z0: number, z1: number, rocks: readonly (readonly [x: number, z: number, r: number])[]) {
  const N = 17, M = 10, c = rgb(0xfff6e4), at = (i: number, t: number): V3 => { const x = mix(x0, x1, t); let z = mix(z0, z1, i / (N - 1)); for (const [a, b, r] of rocks) { const dx = x - a, dz = z - b, q = Math.exp(-(dx * dx) / (r * r * 1.1)) * Math.exp(-Math.abs(dz) / r) * r * 0.9; z += (dz < 0 ? -1 : 1) * q; } return [x, y, z]; };
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const p = at(i, j / M), q = at(i, (j + 1) / M), w = 0.075, uv: V2[] = [[p[0], p[2]], [q[0], q[2]], [q[0], q[2] - 0.08], [p[0], p[2] - 0.08]]; tile(g, "gravel", [[p[0], y + 0.001, p[2] + w], [q[0], y + 0.001, q[2] + w], [q[0], y + 0.032, q[2]], [p[0], y + 0.032, p[2]]], [0, 0.78, 0.62], uv, c); tile(g, "gravel", [[p[0], y + 0.032, p[2]], [q[0], y + 0.032, q[2]], [q[0], y + 0.001, q[2] - w], [p[0], y + 0.001, p[2] - w]], [0, 0.78, -0.62], uv, [c[0] * 0.72, c[1] * 0.72, c[2] * 0.74]); }
}
/** The bell: ribs and bosses cast into it, a lip, and dark inside. `y` is its mouth. */
export function bronze(g: Kit, x: number, y: number, z: number) {
  const c = rgb(0x4a6a58), m = rgb(0x6e5a30), tint = (u: number, j: number): V3 => { const run = hash(Math.round(u * 20), 5), f = 0.7 + 0.4 * run, q = j < 2 ? 0.55 : 0.1 + 0.35 * run; return [mix(c[0], m[0], q) * f, mix(c[1], m[1], q) * f, mix(c[2], m[2], q) * f]; }, at: V3 = [x, y, z];
  lathe(g, "enamel", at, [[0.5, 0], [0.57, 0.02], [0.57, 0.1], [0.515, 0.14], [0.5, 0.4], [0.515, 0.41], [0.515, 0.47], [0.495, 0.48], [0.47, 0.82], [0.45, 1], [0.36, 1.15], [0.16, 1.22], [0, 1.23]], { seg: 20, tint }); lathe(g, "enamel", at, [[0, 1.05], [0.3, 1], [0.42, 0.7], [0.5, 0]], { seg: 16, tint: 0x14100c });
  // bosses in four fields, and a flat round where the log strikes
  for (let q = 0; q < 4; q++) for (let i = 0; i < 9; i++) { const a = (q / 4) * Math.PI * 2 + 0.78 + (Math.floor(i / 3) - 1) * 0.2, h = 0.66 + (i % 3) * 0.11, r = 0.487 - (h - 0.48) * 0.075, n: V3 = [Math.cos(a), 0, Math.sin(a)], t: V3 = [-n[2], 0, n[0]], P = (u: number, v: number, d: number): V3 => [x + n[0] * (r + d) + t[0] * u, y + h + v, z + n[2] * (r + d) + t[2] * u], e = 0.034, tip = P(0, 0, 0.05); for (const [u0, v0, u1, v1] of [[e, -e, -e, -e], [e, e, e, -e], [-e, e, e, e], [-e, -e, -e, e]] as const) { const A = P(u0, v0, 0), B = P(u1, v1, 0), k = unit([n[0] + (t[0] * (u0 + u1)) / e / 2, (v0 + v1) / e / 2, n[2] + (t[2] * (u0 + u1)) / e / 2]); tile(g, "enamel", [A, B, tip], k, [[0, 0], [0.05, 0], [0.02, 0.05]], [c[0] * 1.3, c[1] * 1.25, c[2] * 1.1]); } }
  for (const s of [-1, 1]) { beam(g, paint("enamel", 0x5a5236), [x + s * 0.11, y + 1.2, z], [x + s * 0.05, y + 1.42, z], 0.06); } beam(g, paint("enamel", 0x5a5236), [x - 0.09, y + 1.41, z], [x + 0.09, y + 1.41, z], 0.07); lathe(g, "rubber", [x, y + 1.36, z], [[0.03, 0], [0.03, 0.34]], { seg: 6, tint: 0x6a6460 });
}
/** The log that strikes it, slung on two ropes from the beam at `top`. */
export function striker(g: Kit, a: V3, b: V3, top: number) {
  const yaw = Math.atan2(b[0] - a[0], b[2] - a[2]), L = Math.hypot(b[0] - a[0], b[2] - a[2]), bark = rgb(0xa88860); lathe(g, "wood", a, [[0, -0.02], [0.085, 0], [0.095, 0.05], [0.09, L * 0.9], [0.075, L], [0, L + 0.015]], { seg: 9, yaw, pitch: Math.PI / 2, tint: (_, j) => (j < 2 || j > 3 ? rgb(0xe8c898) : bark) });
  for (const t of [0.22, 0.75]) { const p: V3 = [mix(a[0], b[0], t), a[1], mix(a[2], b[2], t)]; cord(g, [p[0], p[1] + 0.08, p[2]], [p[0], top, p[2]], 0.016, [0.42, 0.32, 0.18]); lathe(g, "cloth", [p[0] - Math.sin(yaw) * 0.03, p[1], p[2] - Math.cos(yaw) * 0.03], [[0.1, 0], [0.105, 0.03], [0.1, 0.06]], { seg: 9, yaw, pitch: Math.PI / 2, tint: 0xc0a070 }); }
}
/** A box for coins with bars across its open top, and the rope you shake to wake whoever lives here. `top` is where the rope hangs from. */
export function offerings(g: Kit, x: number, y: number, z: number, top: number, tint: number, cloth: readonly number[]) {
  const w = 1.5, h = 0.7, d = 0.6, dark = 0x3a261c; g.slab("wood", x - w / 2 + 0.05, x + w / 2 - 0.05, y + 0.1, y + h - 0.06, z - d / 2 + 0.05, z + d / 2 - 0.05, { tint, bevel: 0 });
  patch(g, [[x - w / 2 + 0.07, y + h - 0.056, z + d / 2 - 0.07], [x + w / 2 - 0.07, y + h - 0.056, z + d / 2 - 0.07], [x + w / 2 - 0.07, y + h - 0.056, z - d / 2 + 0.07], [x - w / 2 + 0.07, y + h - 0.056, z - d / 2 + 0.07]], [0, 1, 0], [0.02, 0.012, 0.01], MATT);
  for (const e of [-1, 1]) { g.slab("wood", x - w / 2, x + w / 2, y + h - 0.12, y + h, z + e * (d / 2 - 0.035) - 0.035, z + e * (d / 2 - 0.035) + 0.035, { tint: dark, bevel: 0.01 }); g.slab("wood", x - w / 2, x + w / 2, y, y + 0.13, z + e * (d / 2 - 0.035) - 0.035, z + e * (d / 2 - 0.035) + 0.035, { tint: dark, bevel: 0.01 }); for (const f of [-1, 1]) { g.box("wood", x + e * (w / 2 - 0.05), y, z + f * (d / 2 - 0.05), 0.1, h, 0.1, { tint: dark, bevel: 0.01 }); g.box("enamel", x + e * (w / 2 - 0.05), y + h - 0.13, z + f * (d / 2 - 0.05), 0.115, 0.14, 0.115, { tint: GILT, bevel: 0 }); } g.slab("wood", x + e * (w / 2 - 0.035) - 0.035, x + e * (w / 2 - 0.035) + 0.035, y + h - 0.12, y + h, z - d / 2 + 0.07, z + d / 2 - 0.07, { tint: dark, bevel: 0 }); }
  for (let i = 0; i < 9; i++) { const u = x - w / 2 + 0.16 + (i * (w - 0.32)) / 8; g.box("wood", u, y + h - 0.05, z, 0.05, 0.05, d - 0.12, { yaw: 0, roll: Math.PI / 4, tint: 0x8a5a3c, bevel: 0 }); }
  // people miss
  const l = luck([x, y, z], 31); for (let i = 0; i < 7; i++) { const a = l(0, 6.28), p: V3 = [x + l(-0.9, 0.9), y + 0.006, z - d / 2 - l(0.06, 0.4)]; patch(g, Array.from({ length: 6 }, (_, q): V3 => [p[0] + Math.cos(a - q * 1.047) * 0.02, p[1], p[2] + Math.sin(a - q * 1.047) * 0.02]), [0, 1, 0], l.pick([rgb(GILT), [0.5, 0.52, 0.55]]), 1); }
  // red and white twisted together, thick as a wrist
  const N = 22, long = top - (y + h + 0.32); for (let s = 0; s < 3; s++) for (let i = 0; i < N; i++) { const q = (e: number): V3 => { const a = e * 1.05 + (s / 3) * Math.PI * 2; return [x + Math.cos(a) * 0.026, top - (e / N) * long, z + Math.sin(a) * 0.026]; }; cord(g, q(i - 0.2), q(i + 1.2), 0.03, rgb(cloth[s ? s % 2 : 0]!)); }
  lathe(g, "cloth", [x, top - long - 0.3, z], [[0.09, 0], [0.075, 0.2], [0.035, 0.31]], { seg: 9, tint: cloth[0]! }); lathe(g, "enamel", [x, top - 0.16, z], [[0, -0.12], [0.1, -0.07], [0.13, 0], [0.135, 0.015], [0.1, 0.08], [0, 0.12]], { seg: 12, tint: (_, j) => rgb(GILT, j === 2 || j === 3 ? 0.55 : 1) });
}
/** One wish: a little house of pale wood on a string, with somebody's handwriting. */
export function wish(g: Kit, x: number, rail: number, z: number, roll: number, tint: number) {
  const l = luck([x, rail, z], 33), c = Math.cos(roll), s = Math.sin(roll), P = (u: number, v: number, d = 0): V3 => [x + c * u - s * v, rail - 0.045 + s * u + c * v, z - d], w = 0.082, body = rgb(tint, l(1.05, 1.45)), u0 = l.pick([0.02, 0.31, 0.62]), front = l.one(3);
  const shape: V2[] = [[-w, -0.15], [-w, -0.055], [0, -0.012], [w, -0.055], [w, -0.15]]; tile(g, "woodLight", shape.map(([u, v]) => P(u, v, 0.008)), [0, 0, -1], shape.map(([u, v]) => [v * 2, u0 + u * 0.4]), body); tile(g, "woodLight", [...shape].reverse().map(([u, v]) => P(u, v, -0.004)), [0, 0, 1], [...shape].reverse().map(([u, v]) => [v * 2, u0 + u * 0.4]), body);
  cord(g, P(0, -0.02, 0.01), [x - 0.012, rail + 0.055, z - 0.02], 0.004, [0.5, 0.05, 0.03]);
  if (front) { const q = l.pick([rgb(0xd8402c), rgb(0x3a62a8), rgb(0x4a8a50)]); patch(g, Array.from({ length: 7 }, (_, i) => P(-0.03 + Math.cos((i / 7) * -6.283) * -0.034, -0.095 + Math.sin((i / 7) * -6.283) * -0.034, 0.011)).reverse(), [0, 0, -1], q, 1); }
  for (let i = front ? 2 : 0; i < 4; i++) { let v = -0.062 - l(0, 0.012); const u = 0.054 - i * 0.034; for (const end = i === 3 ? -0.105 : -0.142; v > end; ) { const h = l(0.01, 0.028), t = l(0.004, 0.009), e = u + l(-0.003, 0.003); patch(g, [P(e - t, v - h, 0.011), P(e - t * 0.6, v, 0.011), P(e + t, v - 0.002, 0.011), P(e + t * 0.5, v - h, 0.011)], [0, 0, -1], INK, MATT); v -= h + 0.006; } }
}
/** Hollowed from one stone and full to just under the lip, with ladles laid over it on two canes. */
export function basin(g: Kit, x0: number, x1: number, y: number, z0: number, z1: number, h: number) {
  const t = 0.11, l = luck([x0, y, z0], 35), c = rgb(0xc4c4b8), low = (p: V3): V3 => { const f = p[1] < y + 0.1 ? 0.5 : p[1] < y + h - 0.02 ? 0.85 : 1; return [c[0] * f * 0.92, c[1] * f, c[2] * f * 0.86]; }, face = (P: V3[], n: V3, f = 1) => { tile(g, "mossRock", P, n, P.map((p): V2 => [(p[0] + p[2]) * 1.4, (p[1] + (n[1] > 0.5 ? p[2] : 0)) * 1.4]), c); const { col } = batch(g, "mossRock"); P.forEach((p, i) => { const q = low(p); for (let e = 0; e < 3; e++) col[col.length - (P.length - i) * 3 + e] = q[e]! * f; }); };
  const R = (o: number, h0: number): V3[] => [[x0 + o, h0, z1 - o], [x1 - o, h0, z1 - o], [x1 - o, h0, z0 + o], [x0 + o, h0, z0 + o]], out = [[0, 0, 1], [1, 0, 0], [0, 0, -1], [-1, 0, 0]] as V3[], ring = (a: V3[], b: V3[], n: (i: number) => V3, f = 1) => { for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; face([a[i]!, a[j]!, b[j]!, b[i]!], n(i), f); } }, top = y + h, mid = R(0.02, y + h * 0.5);
  ring(R(0.05, y), mid, (i) => out[i]!); ring(mid, R(0, top - 0.03), (i) => out[i]!); ring(R(0, top - 0.03), R(0.03, top), (i) => unit([out[i]![0], 1, out[i]![2]])); ring(R(0.03, top), R(t, top), () => [0, 1, 0]); ring(R(t, top), R(t + 0.03, top - 0.16), (i) => out[i]!.map((v) => -v) as V3, 0.45);
  const w = top - 0.05, W = R(t + 0.008, w); g.poly("water", W, [0, 1, 0], W.map((p): V2 => [p[0], p[2]]), 0xffffff, false, false);
  for (const z of [z0 + 0.17, z1 - 0.17]) beam(g, paint("woodLight", 0xb8a058), [x0 - 0.06, top + 0.03, z], [x1 + 0.06, top + 0.03, z], 0.028);
  for (const [t0, e] of [[0.25, 1], [0.48, 1], [0.8, -1]] as const) { const x = mix(x0, x1, t0), z = (z0 + z1) / 2 - e * 0.06, a = l(-0.15, 0.15); beam(g, paint("woodLight", 0xd0b070), [x + a * 0.5, top + 0.075, z + e * 0.42], [x, top + 0.07, z - e * 0.16], 0.02, 0.016); lathe(g, "woodLight", [x - a * 0.05, top + 0.035, z - e * 0.2], [[0.04, 0], [0.047, 0.075], [0.04, 0.075], [0.034, 0.02], [0, 0.02]], { seg: 8, tint: (_, j) => rgb(0xd8b070, j > 2 ? 0.4 : 1) }); }
}
/** Tiles over a wall: a slope each way, a ridge, and a round tile every step. `axis` is the way the wall runs. `sides` picks which ones anybody sees. */
export function coping(g: Kit, axis: "x" | "z", a: number, b: number, at: number, y: number, half: number, sides: readonly (1 | -1)[], tint: number, high = 0.2) {
  const c = rgb(tint), P = (u: number, s: number, h: number): V3 => (axis === "x" ? [u, y + h, at + s] : [at + s, y + h, u]), N = (s: number, up: number): V3 => (axis === "x" ? unit([0, up, s]) : unit([s, up, 0])), wind = (Q: V3[], s: number) => ((axis === "x") === (s > 0) ? Q : [...Q].reverse()), run = high / half;
  for (const s of sides) {
    const Q = wind([P(a, s * half, 0.02), P(b, s * half, 0.02), P(b, 0, high), P(a, 0, high)], s); tile(g, "slate", Q, N(s, 1 / run), Q.map((p): V2 => [axis === "x" ? p[0] : p[2], (p[1] - y) / Math.sin(Math.atan(run))]), c); const F = wind([P(a, s * half, -0.05), P(b, s * half, -0.05), P(b, s * half, 0.02), P(a, s * half, 0.02)], s); tile(g, "slate", F, N(s, 0), F.map((p): V2 => [axis === "x" ? p[0] : p[2], p[1]]), [c[0] * 0.6, c[1] * 0.6, c[2] * 0.6]); const U = wind([P(a, 0, -0.05), P(b, 0, -0.05), P(b, s * half, -0.05), P(a, s * half, -0.05)], s); tile(g, "wood", U, [0, -1, 0], U.map((p): V2 => [axis === "x" ? p[2] : p[0], axis === "x" ? p[0] : p[2]]), [0.3, 0.22, 0.17]);
    const n = Math.round((b - a) / 0.42); for (let i = 0; i < n; i++) { const u = mix(a, b, (i + 0.5) / n), f = 0.75 + 0.35 * hash(i, Math.round(at * 10)), k: V3 = [c[0] * f, c[1] * f, c[2] * f], e = s * (half + 0.015); loose(g, SLATE, (g) => { for (const q of [-1, 1]) { const R = [P(u + q * 0.055, 0, high), P(u + q * 0.055, e, 0.02), P(u, e, 0.085), P(u, 0, high + 0.05)], m = N(s * 0.3, 1), side: V3 = axis === "x" ? unit([q, m[1], m[2]]) : unit([m[0], m[1], q]); tile(g, "slate", wind(R, -s * q), side, [[0.1, 0], [0.1, 0.4], [0.16, 0.4], [0.16, 0]], k); } const T = wind([P(u - 0.06, e, 0), P(u + 0.06, e, 0), P(u + 0.045, e, 0.075), P(u, e, 0.095), P(u - 0.045, e, 0.075)], s); tile(g, "slate", T, N(s, 0), [[0.1, 0.1], [0.2, 0.1], [0.18, 0.2], [0.15, 0.22], [0.12, 0.2]], [k[0] * 0.55, k[1] * 0.55, k[2] * 0.55]); }, { slope: { down: axis === "x" ? [0, -high, s * half] : [s * half, -high, 0], far: Math.hypot(half, high) / 2 } }); }
  }
  // the ends are stopped with plaster
  for (const [u, e] of [[a, -1], [b, 1]] as const) { const q = (axis === "x" ? e : -e) * half, E = [P(u, q, -0.05), P(u, -q, -0.05), P(u, -q, 0.02), P(u, 0, high), P(u, q, 0.02)], n: V3 = axis === "x" ? [e, 0, 0] : [0, 0, e]; tile(g, "limewash", E, n, [[0, 0], [half, 0], [half, 0.07], [half / 2, high], [0, 0.07]], rgb(0xe8dccc)); }
  const m = (a + b) / 2, L = b - a; if (axis === "x") g.box("slate", m, y + high - 0.01, at, L, 0.12, 0.15, { tint, bevel: 0 }); else g.box("slate", at, y + high - 0.01, m, 0.15, 0.12, L, { tint, bevel: 0 });
}
/** Five pale lines along a wall, for a temple somebody important once gave money to, and a course of stone along its foot. */
export function lines(g: Kit, axis: "x" | "z", a: number, b: number, at: number, out: 1 | -1, y: number, high: number) {
  const P = (u: number, h: number, d: number): V3 => (axis === "x" ? [u, y + h, at + out * d] : [at + out * d, y + h, u]), n: V3 = axis === "x" ? [0, 0, out] : [out, 0, 0], wind = (Q: V3[]) => ((axis === "x") === (out > 0) ? Q : Q.reverse());
  for (let i = 0; i < 5; i++) { const h = high * (0.42 + i * 0.105), Q = wind([P(a, h, 0.006), P(b, h, 0.006), P(b, h + 0.045, 0.006), P(a, h + 0.045, 0.006)]); tile(g, "limewash", Q, n, Q.map((p): V2 => [p[0] + p[2], p[1]]), rgb(0xfffaf0)); }
  const N = Math.round((b - a) / 1.3), l = luck(P(a, 0, 0), 37); for (let i = 0; i < N; i++) { const u0 = mix(a, b, i / N) + 0.01, u1 = mix(a, b, (i + 1) / N) - 0.01, h = 0.4 + l(-0.05, 0.05), d = 0.07 + l(0, 0.04), c = rgb(l.pick([0xd8d0c0, 0xc8c0b0, 0xe4dccc])), F = wind([P(u0, 0, d), P(u1, 0, d), P(u1, h, d), P(u0, h, d)]), T = wind([P(u0, h, d), P(u1, h, d), P(u1, h + 0.02, 0), P(u0, h + 0.02, 0)]); tile(g, "mossRock", F, n, F.map((p): V2 => [(p[0] + p[2]) * 1.5, p[1] * 1.5]), c); tile(g, "mossRock", T, [0, 1, 0], T.map((p): V2 => [p[0] * 1.5, p[2] * 1.5]), [c[0] * 1.1, c[1] * 1.1, c[2] * 1.1]); }
}
/** The stone a post stands on, cut with eight sides. */
export function footing(g: Kit, x: number, y: number, z: number, r: number, h = 0.3) {
  const c = rgb(0xb4b0a4); cut(g, [x, y, z], 8, [[r, 0], [r, h * 0.7], [r * 0.84, h], [r * 0.5, h]], (p) => { const f = p[1] < y + 0.05 ? 0.6 : 0.95; return [c[0] * f, c[1] * f, c[2] * f * 0.95]; }, { yaw: Math.PI / 8 });
}
export { boulder, flags };
