import type { Kit } from "../../kit";
import type { V2, V3 } from "../../parts/forms";
import { blend, lathe, luck, near, pare, turned, under, type Luck } from "../../parts/hand";
import { add, cross, mix, noise, stick, unit } from "../../parts/mesh";
import { write } from "../../parts/odds";
import { place } from "../../parts/plan";
import { flat } from "../../shapes";
import { packing, ring, rivet, rod, smudge } from "./detail";

/* The parts of the wreck, and of the landing craft by it, that are only looked at. */
const UP: V3 = [0, 1, 0], HULL = 0x4a5a62, LOW = 0xa8503c, RUST = 0xb06a44, IRON = 0x3a3a38;
const plain = { solid: false, bevel: 0 } as const;

/** Hull plating from `a` to `b` in `n` plates: red lead under the waterline, grey above, and rust where water runs. `low` and `high` say which plates have gone. */
export function hull(g: Kit, a: V2, b: V2, n: number, deck: number, low: boolean[], high: boolean[]) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), yaw = Math.atan2(b[0] - a[0], b[1] - a[1]), dir: V3 = [(b[0] - a[0]) / L, 0, (b[1] - a[1]) / L], flip = -dir[2] * (a[0] + b[0] - 36) + dir[0] * (a[1] + b[1]) > 0 ? 1 : -1, N: V3 = [-dir[2] * flip, 0, dir[0] * flip], right = cross(UP, N), l = luck([a[0], deck, a[1]], 3);
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, x = mix(a[0], b[0], t), z = mix(a[1], b[1], t), w = L / n + 0.03, on = (u: number, y: number): V3 => [x + N[0] * 0.126 + right[0] * u, y, z + N[2] * 0.126 + right[2] * u];
    // nobody sees the joints: only the top edge and the two ends of the whole run
    for (const [y0, y1, tint] of [[-1.6, 0.9, near(l, LOW, 0.06)], [0.9, 3.7, near(l, HULL, 0.07)], [3.7, deck, near(l, HULL, 0.07)]] as const) pare(g, () => g.box("shipPaint", x, y0, z, 0.24, y1 - y0 - (y1 === deck ? 0.012 : 0), w, { ...plain, yaw, tint, draw: { min: [0, 0, i > 0 || a[0] === b[0] && a[1] === 0 ? 0.015 : 0], max: [0, 0, i < n - 1 ? -0.015 : 0] } }), (nx, ny, nz) => { const e = nx * dir[0] + nz * dir[2]; return ny < -0.9 || (ny > 0.9 && y1 < deck) || (e > 0.9 && i < n - 1) || (e < -0.9 && i > 0); });
    if (low[i]) { smudge(g, "blotch", on(l(-0.2, 0.2), 2.3), right, UP, w * 1.05, 2.9, 0x6e4634, 0.6); smudge(g, l.pick(["streakA", "streakB"] as const), on(l(-0.5, 0.5), 2.0), right, UP, 1.5, 2.6, 0x7a4a30, 0.9); }
    if (high[i]) smudge(g, "blotch", on(0, 5.0), right, UP, w, 2.2, 0x7a8284, 0.55);
    if (l.one(2)) smudge(g, l.pick(["streakA", "streakB", "streakC"] as const), on(l(-0.9, 0.9), 5.0), right, UP, 1.1, 2.4, 0x7a4428, 0.8); smudge(g, "grime", on(0, 1.15), right, UP, w, 0.5, 0x2c3a24, 0.7);
  }
}
/** A plate of the hull that bent instead of breaking. It's fixed at u = 0 and `long` in the frame's x. */
export function torn(g: Kit, p: V3, dir: number, long: number, yaw: number, roll: number) {
  const l = luck(p, 7), F = turned([p[0] - (dir * long) / 2, p[1], p[2]], yaw, 0, roll), curl = l(-0.45, 0.45), n = 3, tip = Array.from({ length: n + 1 }, () => l(0.55, 1.15)), P = (i: number, j: number): V3 => { const u = (i / 2) * tip[j]!; return F.put([dir * long * u, (j / n) * 0.98, curl * u * u]); };
  for (let i = 0; i < 2; i++) for (let j = 0; j < n; j++) { const q = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], N = unit(cross(add(q[1]!, q[0]!, -1), add(q[3]!, q[0]!, -1))), uv = q.map((v): V2 => [v[0], v[1]]), c = near(l, blend(0x8a6a58, RUST, i), 0.12); g.poly("rust", q, N, uv, c, false, false); g.poly("rust", [...q].reverse(), [-N[0], -N[1], -N[2]], [...uv].reverse(), c, false, false); }
}
/** A tarpaulin over a cargo hatch, tucked under a batten all round and roped down. The coaming below is 0.92 high. */
export function hatch(g: Kit, x0: number, x1: number, y: number, z0: number, z1: number) {
  const l = luck([x0, y, z0], 8), s = l(0, 90), nx = 8, nz = 6, top = y + 0.95, X = (i: number) => mix(x0 - 0.05, x1 + 0.05, i / nx), Z = (j: number) => mix(z0 - 0.05, z1 + 0.05, j / nz), P = (i: number, j: number): V3 => { const edge = i === 0 || j === 0 || i === nx || j === nz; return [X(i), edge ? top : Math.max(y + 0.935, top + 0.05 * Math.cos((i / nx) * Math.PI * 6) + 0.07 * (noise(X(i) * 1.5 + s, Z(j) * 1.5) - 0.3)), Z(j)]; };
  const N = (i: number, j: number): V3 => { const a = P(Math.max(0, i - 1), j), b = P(Math.min(nx, i + 1), j), c = P(i, Math.max(0, j - 1)), d = P(i, Math.min(nz, j + 1)); return unit(cross(add(d, c, -1), add(b, a, -1))); }, green = 0x7a7e5c;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const q: [number, number][] = [[i, j + 1], [i + 1, j + 1], [i + 1, j], [i, j]]; g.poly("cloth", q.map(([a, b]) => P(a, b)), q.map(([a, b]) => N(a, b)), q.map(([a, b]): V2 => [X(a), Z(b)]), green, false, false); }
  for (const [n, at, len, axis] of [[nx, z1 + 0.055, 1, 0], [nx, z0 - 0.055, -1, 0], [nz, x1 + 0.055, 1, 2], [nz, x0 - 0.055, -1, 2]] as const) {
    const V: V3 = axis ? [len, 0, 0] : [0, 0, len], hang = Array.from({ length: n + 1 }, () => l(0.26, 0.42)), Q = (i: number, y: number, o: number): V3 => (axis ? [at + o * len, y, Z(i)] : [X(i), y, at + o * len]);
    for (let i = 0; i < n; i++) { const f = [Q(i, top - hang[i]!, 0.03), Q(i + 1, top - hang[i + 1]!, 0.03), Q(i + 1, top, 0), Q(i, top, 0)]; if ((axis ? -1 : 1) * len < 0) f.reverse(); g.poly("cloth", f, V, f.map((p): V2 => [p[0] + p[2], p[1]]), near(l, 0x6e7252, 0.06), false, false); }
    const [a, b] = [Q(0, top - 0.16, 0.03), Q(n, top - 0.16, 0.03)]; stick(g, "shipPaint", a, b, 0.035, 0.07, 0x8a5a40); const c = Math.round(n / 2); for (let i = 0; i <= c; i++) { const p = Q((i / c) * n * 0.9 + n * 0.05, top - 0.92 + 0.02, -0.03); if (axis) stick(g, "shipPaint", [p[0], p[1], p[2]], [p[0], p[1] + 0.55, p[2]], 0.07, 0.07, 0x5c6a62); else stick(g, "shipPaint", p, [p[0], p[1] + 0.55, p[2]], 0.07, 0.07, 0x5c6a62); }
  }
  for (const t of [0.24, 0.72]) { const x = mix(x0, x1, t); rod(g, "cloth", [[x, top - 0.5, z0 - 0.1], [x, top + 0.02, z0 - 0.06], [x, top + 0.1, mix(z0, z1, 0.5)], [x, top + 0.02, z1 + 0.06], [x, top - 0.5, z1 + 0.1]], 0.018, 0xd8c498, 4); }
}
/** The capstan, with the chain still on it, running forward to where the anchor went out. */
export function capstan(g: Kit, x: number, y: number, z: number) {
  lathe(g, "shipPaint", [x, y, z], [[0.42, 0], [0.42, 0.07], [0.3, 0.1], [0.23, 0.42], [0.27, 0.6], [0.36, 0.66], [0.36, 0.84], [0.3, 0.9], [0, 0.93]], { seg: 14, tint: 0x5f7068 }); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); stick(g, "shipPaint", [x + c * 0.29, y + 0.12, z + s * 0.29], [x + c * 0.26, y + 0.58, z + s * 0.26], 0.05, 0.05, 0x4c5a54); flat(g, "pane", [[x + c * 0.364 - s * 0.05, y + 0.72, z + s * 0.364 + c * 0.05], [x + c * 0.364 + s * 0.05, y + 0.72, z + s * 0.364 - c * 0.05], [x + c * 0.364 + s * 0.05, y + 0.79, z + s * 0.364 - c * 0.05], [x + c * 0.364 - s * 0.05, y + 0.79, z + s * 0.364 + c * 0.05]], 0xffffff, false); }
  ring(g, "rust", [x, y + 0.3, z], UP, 0.29, 0.045, 0x9a7258, 12, 4); const a: V3 = [x - 0.25, y + 0.05, z - 0.15], b: V3 = [x - 2.9, y + 0.05, z - 1.35], n = 16; for (let i = 0; i < n; i++) { const t = i / (n - 1), p: V3 = [mix(a[0], b[0], t), y + (i % 2 ? 0.03 : 0.07), mix(a[2], b[2], t) + 0.1 * Math.sin(t * 5)]; ring(g, "rust", p, i % 2 ? UP : unit([0.45, 0.45, -1]), 0.085, 0.022, 0x9a7258, 6, 3); }
}
/** An anchor hauled up tight to the bow. The frame's z points out of the hull, and its middle is at 0. */
export function anchor(g: Kit, l: Luck) {
  const c = 0x6a5248; lathe(g, "rust", [0, 0.72, 0.03], [[0.3, 0], [0.3, 0.07], [0.2, 0.1], [0.18, 0.02]], { seg: 12, pitch: Math.PI / 2, tint: 0x5a5048 }); flat(g, "pane", Array.from({ length: 10 }, (_, i): V3 => [Math.cos((i / 10) * Math.PI * 2) * 0.19, 0.72 + Math.sin((i / 10) * Math.PI * 2) * 0.19, 0.06]), 0xffffff, false);
  stick(g, "rust", [0, 0.75, 0.14], [0, -0.62, 0.17], 0.13, 0.1, c); stick(g, "rust", [-0.36, -0.62, 0.17], [0.36, -0.62, 0.17], 0.18, 0.2, c); for (const e of [-1, 1]) { stick(g, "rust", [e * 0.3, -0.62, 0.17], [e * 0.4, 0.02, 0.24], 0.13, 0.08, c); stick(g, "rust", [e * 0.4, 0, 0.24], [e * 0.37, 0.2, 0.25], 0.05, 0.05, c); } smudge(g, "streakA", [l(-0.1, 0.1), -1.3, 0.03], [1, 0, 0], UP, 0.9, 1.9, 0x7a4428, 0.9);
}
/** A round window in a brass ring, green under it where it has wept. */
export function porthole(g: Kit, x: number, y: number, z: number, e: number) {
  const n = 12; flat(g, "pane", Array.from({ length: n }, (_, i): V3 => { const a = (i / n) * Math.PI * 2 * e; return [x + Math.cos(a) * 0.2, y + Math.sin(a) * 0.2, z + e * 0.02]; }), 0xffffff, false); lathe(g, "shipPaint", [x, y, z], [[0.29, 0], [0.29, 0.035], [0.25, 0.06], [0.2, 0.055], [0.19, 0.015]], { seg: n, pitch: (e * Math.PI) / 2, tint: 0xb89a5c }); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.3; rivet(g, [x + Math.cos(a) * 0.262, y + Math.sin(a) * 0.262, z + e * 0.045], [0, 0, e], 0.018, 0x8a7a50); }
  smudge(g, "streakC", [x, y - 0.75, z + e * 0.004], [e, 0, 0], UP, 0.5, 1.2, 0x5a7a62, 0.7);
}
/** Two iron posts on a plate, for ropes. */
export function bitts(g: Kit, x: number, y: number, z: number, yaw: number) { place(g, { x, y, z, yaw }, () => { g.box("shipPaint", 0, 0, 0, 0.8, 0.05, 0.3, { ...plain, tint: IRON }); for (const e of [-1, 1]) lathe(g, "shipPaint", [e * 0.22, 0.05, 0], [[0.1, 0], [0.09, 0.3], [0.14, 0.33], [0.14, 0.38], [0, 0.41]], { seg: 8, tint: 0x5f7068 }); }); }
/** What was in the hold. The box it stands for is `w` by `h` by `d`. */
export const cargo = (g: Kit, x: number, y: number, z: number, yaw: number, w: number, h: number, d: number, tint: number, words: string) => place(g, { x, y, z, yaw }, () => packing(g, luck([0, 0, 0], 2), w, h, d, tint, words));
/** The days somebody spent down here, on the wall at `z`, read from inside. */
export const tally = (g: Kit, x: number, y: number, z: number, e: number) => { for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { const l = luck([x + i, y, z + j], 1), u = x - e * (i * 0.42 + j * 0.075 - 0.6); g.poly("paint", ([[-0.012, 0], [0.012, 0], [0.012, 0.24], [-0.012, 0.24]] as V2[]).map(([a, b]): V3 => [u - e * (a + l(-0.004, 0.004)), y + b + l(-0.015, 0.015), z]), [0, 0, -e], [[0, 0], [1, 0], [1, 1], [0, 1]], 0x3a302a, false, false); if (j === 3) write(g, "/", [u + e * 0.11, y + 0.12, z], [-e, 0, 0], UP, 0.3, 0x3a302a, { middle: true, thick: 0.024 }); } };

/** A landing craft's number, fenders, pipe work and old paint, over the hull `hulk` makes. */
export function craft(g: Kit, name: string) {
  const l = luck([0, 0, 0], 5); for (const e of [-1, 1]) {
    const X = e * 2.026, right: V3 = [0, 0, -e]; rod(g, "shipPaint", [[e * 1.9, 2.13, -4.6], [e * 1.9, 2.13, 4.2]], 0.1, 0x7c6a5c, 7); for (const z of [-4.6, 4.2]) lathe(g, "shipPaint", [e * 1.9, 2.13, z], [[0.1, 0], [0, 0.03]], { seg: 7, pitch: z > 0 ? Math.PI / 2 : -Math.PI / 2, tint: 0x7c6a5c });
    smudge(g, "blotch", [X, 1.2, -2.1], right, UP, 3.4, 1.9, 0x8c989a, 0.95); smudge(g, "blotch", [X, 1.1, 2.2], right, UP, 3.6, 1.7, 0x7c8a8c, 0.8); write(g, name, [X + e * 0.006, 1.35, -2.05], right, UP, 0.62, 0xe8e0cc, { middle: true, l }); smudge(g, "grime", [X, 0.35, -0.2], right, UP, 8.6, 0.7, 0x2c3a24, 0.8);
    for (const z of [-3.35, 0.55, 3.15]) { const y = l(0.95, 1.15); lathe(g, "rubber", [e * 2.13, y, z], [[0.2, -0.09], [0.34, -0.1], [0.38, 0], [0.34, 0.1], [0.2, 0.09], [0.2, -0.09]], { seg: 14, roll: (-e * Math.PI) / 2, tint: 0x5a5a5c }); stick(g, "cloth", [e * 2.1, y + 0.3, z], [e * 2.02, 2.14, z], 0.03, 0.03, 0xb8a888); }
    // inside: a rail to hold, and paint the salt hasn't reached
    smudge(g, "blotch", [e * 1.776, 1.25, 1], [0, 0, e], UP, 4.6, 1.8, 0x8c989a, 0.75); rod(g, "shipPaint", [[e * 1.7, 1.5, -2.8], [e * 1.7, 1.5, 3.9]], 0.025, 0x9a8a70, 5); for (const z of [-2.7, 0.5, 3.8]) stick(g, "shipPaint", [e * 1.78, 1.5, z], [e * 1.7, 1.5, z], 0.04, 0.04, 0x9a8a70);
    // where the ramp was hung from
    stick(g, "shipPaint", [e * 1.72, 0.35, 4.25], [e * 1.72, 1.5, 4.25], 0.16, 0.16, 0x6a5a50); g.slab("pane", e * 1.101, e * 1.106, 2.0, 2.16, -4.25, -3.75, plain);
  }
  g.slab("pane", -0.75, 0.75, 2.0, 2.16, -3.5, -3.494, plain); g.box("shipPaint", 0, 2.18, -3.45, 1.7, 0.03, 0.16, { ...plain, pitch: 0.3, tint: 0x7c6a5c }); smudge(g, "streakB", [0.3, 1.72, -3.494], [1, 0, 0], UP, 1, 0.5, RUST, 0.8); smudge(g, "blotch", [0, 0.95, -3.194], [1, 0, 0], UP, 3.2, 1.1, 0x8c989a, 0.7); pare(g, () => g.box("shipPaint", 0.75, 2.4, -4.2, 0.09, 0.75, 0.09, { ...plain, tint: 0x9a8a70 }), under);
}
