/** What you only notice from a metre away. Nearly all of it is drawn and nothing else: feet, bullets, the bake and the kit's dice never hear of it. */
import { linear, type Kit } from "../../kit";
import { beam, paint, pole, prism, type Paint, type V2, type V3 } from "../../parts/forms";
import { blend, lathe, luck, near, seen, sizes, squeeze, stain, uneven, type Lathe } from "../../parts/hand";
import { ball, batch, limb, mix, noise, placed, rgb, skin } from "../../parts/mesh";
import type { SurfaceId } from "../../surfaces";

const OAK = 0x8a6448, IRON = 0x4a4e52, plain = { bevel: 0, solid: false } as const;
/** Goes over what `make` drew on some surfaces and takes away the triangles whose middle is where `gone` says. */
export function prune(k: Kit, make: () => void, on: readonly SurfaceId[], gone: (x: number, y: number, z: number) => boolean) {
  const was = sizes(k); make();
  for (const s of on) {
    const b = k.batches.get(s); if (!b) continue; const [v0, i0] = was.get(s) ?? [0, 0], { idx, pos } = b; let w = i0;
    for (let i = i0; i < idx.length; i += 3) { const [p, q, r] = [idx[i]! * 3, idx[i + 1]! * 3, idx[i + 2]! * 3], m = (a: number) => (pos[p + a]! + pos[q + a]! + pos[r + a]!) / 3; if (gone(m(0), m(1), m(2))) continue; for (let j = 0; j < 3; j++) idx[w++] = idx[i + j]!; }
    idx.length = w; squeeze(b, v0, i0);
  }
}

// ---------------------------------------------------------------- things to put in place of other things

/** A cask with iron hoops, standing up, 0.92 high. 134 triangles. */
export function cask(g: Kit, p: V3, r = 0.31, h = 0.9, lie?: number) {
  const l = luck(p, 11), hex = near(l, 0xa87c54, 0.12), dark = blend(hex, 0x3a2a1e, 0.55), at: V3 = lie === undefined ? p : [p[0], p[1] + r, p[2]], turn = lie === undefined ? { yaw: l(0, 6) } : { yaw: lie, pitch: Math.PI / 2 };
  lathe(g, "wood", at, [[r * 0.82, 0], [r * 0.98, h * 0.28], [r, h * 0.5], [r * 0.98, h * 0.72], [r * 0.82, h]], { seg: 10, tint: hex, ...turn });
  lathe(g, "wood", at, [[r * 0.82, h], [r * 0.76, h], [r * 0.75, h - 0.03], [0, h - 0.03]], { seg: 10, tint: dark, ...turn, from: 1 });
  for (const t of [0.05, 0.3, 0.66, 0.9]) { const q = (y: number) => r * (0.82 + 0.18 * Math.sin(Math.PI * y)) + 0.006; lathe(g, "plating", at, [[q(t), h * t], [q(t + 0.05), h * (t + 0.05)]], { seg: 10, tint: 0x5a5450, ...turn }); }
}
/** A kitchen chair of sticks, facing +z. */
export function chair(g: Kit, p: V3, yaw: number) {
  const l = luck(p, 12), hex = near(l, OAK, 0.12), m = paint("wood", hex); placed(g, p, yaw, () => {
    g.box("wood", 0, 0.43, 0, 0.42, 0.04, 0.4, { ...plain, bevel: 0.012, tint: hex });
    for (const x of [-0.17, 0.17]) { limbs(g, [x * 1.1, 0, 0.18], [x, 0.43, 0.15], 0.018, hex); limbs(g, [x * 1.1, 0, -0.2], [x, 0.43, -0.15], 0.018, hex); limbs(g, [x, 0.46, -0.17], [x * 0.95, 0.93, -0.25], 0.016, hex); }
    beam(g, m, [-0.18, 0.2, 0], [0.18, 0.2, 0], 0.02, 0.025); g.box("wood", 0, 0.82, -0.235, 0.4, 0.12, 0.025, { ...plain, pitch: -0.16, tint: hex }); g.box("wood", 0, 0.62, -0.2, 0.36, 0.06, 0.02, { ...plain, pitch: -0.16, tint: hex });
  });
}
const limbs = (g: Kit, a: V3, b: V3, r: number, tint: number, s: SurfaceId = "wood", seg = 5) => limb(g, s, [a, b], () => r, seg, { tint, solid: false });
export function stool(g: Kit, p: V3, h = 0.46) { const l = luck(p, 13), hex = near(l, OAK, 0.14); lathe(g, "wood", [p[0], p[1] + h - 0.045, p[2]], [[0.15, 0], [0.17, 0.02], [0.16, 0.045], [0, 0.04]], { seg: 10, tint: hex }); for (let i = 0; i < 3; i++) { const a = i * 2.094 + l(0, 1); limbs(g, [p[0] + Math.cos(a) * 0.18, p[1], p[2] + Math.sin(a) * 0.18], [p[0] + Math.cos(a) * 0.1, p[1] + h - 0.03, p[2] + Math.sin(a) * 0.1], 0.02, blend(hex, 0x000000, 0.15)); } }
/** An earthenware jug. */
function jug(g: Kit, p: V3, yaw: number, s = 1) {
  const hex = near(luck(p, 14), 0xb07850, 0.15), two = (_u: number, j: number) => rgb(j > 2 ? 0xe8dcc4 : hex);
  lathe(g, "enamel", p, [[0.055 * s, 0], [0.095 * s, 0.07 * s], [0.09 * s, 0.13 * s], [0.045 * s, 0.2 * s], [0.055 * s, 0.25 * s], [0.02 * s, 0.23 * s]], { seg: 9, tint: two });
  limb(g, "enamel", [[0.05, 0.23], [0.12, 0.2], [0.13, 0.13], [0.085, 0.09]].map(([r, y]): V3 => [p[0] + Math.cos(yaw) * r! * s, p[1] + y! * s, p[2] + Math.sin(yaw) * r! * s]), () => 0.011 * s, 4, { tint: 0xe8dcc4, solid: false });
}
/** An open account book, its pencil, and an ink bottle. The laptops came a century later. */
function ledger(g: Kit, p: V3, yaw: number) {
  placed(g, p, yaw, () => {
    g.box("wood", 0, 0, 0, 0.44, 0.012, 0.3, { ...plain, tint: 0x5a2a2c }); for (const e of [-1, 1]) skin(g, "limewash", [0, 0.35, 0.7, 1].map((t): V3[] => [[e * t * 0.205, 0.016 + 0.024 * Math.sin(Math.PI * Math.min(1, t * 1.25 + 0.12)) * (1 - t * 0.4), 0.14], [e * t * 0.205, 0.016 + 0.024 * Math.sin(Math.PI * Math.min(1, t * 1.25 + 0.12)) * (1 - t * 0.4), -0.14]]), { solid: false, tint: 0xf4ead0, flip: e < 0 });
    for (const e of [-1, 1]) for (let i = 0; i < 5; i++) g.poly("rubber", [[e * 0.11 - 0.07, 0.044, 0.09 - i * 0.045], [e * 0.11 + 0.05, 0.036, 0.09 - i * 0.045], [e * 0.11 + 0.05, 0.036, 0.084 - i * 0.045], [e * 0.11 - 0.07, 0.044, 0.084 - i * 0.045]], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], 0x5a5868, false);
    lathe(g, "enamel", [0.32, 0, -0.08], [[0.03, 0], [0.032, 0.035], [0.012, 0.045], [0.014, 0.06], [0, 0.058]], { seg: 7, tint: 0x24304a }); limbs(g, [0.31, 0.03, -0.08], [0.38, 0.17, -0.13], 0.004, 0xe8e0d0, "limewash", 3); g.box("limewash", -0.36, 0, 0.02, 0.2, 0.018, 0.27, { ...plain, yaw: 0.2, tint: 0xf0e4cc });
  });
}
/** An iron cooking range with two plates and a rail to hang a cloth on. Its flue goes into the wall. */
function range(g: Kit, p: V3, yaw: number) {
  placed(g, p, yaw, () => {
    g.box("plating", 0, 0.08, 0, 0.6, 0.78, 0.56, { ...plain, bevel: 0.015, tint: 0x3a3c3e }); g.box("plating", 0, 0.86, 0.01, 0.66, 0.04, 0.62, { ...plain, bevel: 0.01, tint: 0x2c2e30 }); for (const x of [-0.24, 0.24]) for (const z of [-0.2, 0.2]) g.box("plating", x, 0, z, 0.05, 0.08, 0.05, { ...plain, tint: 0x2c2e30 });
    for (const [x, y, w, h] of [[-0.1, 0.42, 0.34, 0.32], [0.18, 0.46, 0.14, 0.24], [-0.1, 0.14, 0.34, 0.2], [0.18, 0.14, 0.14, 0.24]] as const) { g.box("plating", x, y, 0.285, w, h, 0.02, { ...plain, tint: 0x4c4e50 }); g.box("paint", x + w / 2 - 0.03, y + h / 2, 0.305, 0.015, 0.06, 0.02, { ...plain, tint: 0xb88a3a }); }
    for (const x of [-0.16, 0.14]) lathe(g, "plating", [x, 0.9, 0.04], [[0.11, 0], [0.11, 0.008], [0.03, 0.01], [0, 0.004]], { seg: 10, tint: 0x4a4c4e }); limbs(g, [-0.28, 0.8, 0.34], [0.28, 0.8, 0.34], 0.01, 0xb88a3a, "paint"); lathe(g, "plating", [0.14, 0.9, -0.2], [[0.07, 0], [0.07, 1.2]], { seg: 8, tint: 0x34363a });
  });
}
/** A carpenter's chest with a rope handle, where a red steel one on wheels stood. */
function chest(g: Kit, p: V3, yaw: number) {
  placed(g, p, yaw, () => { g.box("wood", 0, 0, 0, 0.7, 0.4, 0.42, { ...plain, bevel: 0.01, tint: 0x8a6a4a }); g.box("wood", 0, 0.41, 0, 0.74, 0.07, 0.46, { ...plain, bevel: 0.015, tint: 0x9a7a58 }); for (const x of [-0.24, 0.24]) g.box("plating", x, 0, 0, 0.05, 0.485, 0.475, { ...plain, tint: IRON }); g.box("plating", 0, 0.34, 0.225, 0.09, 0.11, 0.02, { ...plain, tint: 0xb88a3a }); for (const e of [-1, 1]) limb(g, "wood", [-0.1, -0.05, 0.05, 0.1].map((z, i): V3 => [e * (0.36 + (i % 3 ? 0.04 : 0)), 0.3 - (i % 3 ? 0.06 : 0), z]), () => 0.012, 4, { tint: 0xc8b48c, solid: false }); });
}
const SWAP: Record<string, (g: Kit, p: V3, yaw: number, s: number) => void> = {
  classic_laptop: ledger, plastic_monobloc_chair_01: chair, electric_stove: range, metal_tool_chest: chest, jug_01: jug, barrel_03: (g, p) => cask(g, p),
};
/** Builds, then draws something that belongs here in place of each scan that doesn't. What stops bullets and feet stays as it was. Everything in `make` has to be drawn where it will stay. */
export function swapped(k: Kit, make: () => void, only?: readonly string[]) {
  const from = k.props.length; make(); const mine = k.props.splice(from);
  for (const q of mine) { const f = only && !only.includes(q.id) ? undefined : SWAP[q.id]; if (f) seen(k, (g) => f(g, q.pos, q.yaw, q.scale)); else k.props.push(q); }
}

// ---------------------------------------------------------------- the ground, heaped up

/** A heap of something loose: steep in the middle, running out thin at the edges, never quite round. `tris` 2 × seg × 3. */
export function heap(g: Kit, s: SurfaceId, at: V3, [rx, h, rz]: V3, tint: number, o: { seg?: number; rows?: readonly number[]; rough?: number } = {}) {
  const l = luck(at, 21), seg = o.seg ?? 14, rows = o.rows ?? [1.08, 0.72, 0.38, 0.1], rough = o.rough ?? 0.16, off = l(0, 50), [mx, mz] = [l(-0.14, 0.14), l(-0.14, 0.14)];
  const P = Array.from({ length: seg }, (_, i) => [...rows, 0].map((r): V3 => { const a = (-i / seg) * Math.PI * 2, n = 1 + (noise(Math.cos(a) * 1.7 + off, Math.sin(a) * 1.7 + r * 2) - 0.5) * 2 * rough, q = r * n, up = Math.max(0, 1 - r) ** 0.85 * (1 + (noise(off + i * 1.3, r * 5) - 0.5) * rough); return [at[0] + (Math.cos(a) * q + mx * (1 - r)) * rx, at[1] + up * h, at[2] + (Math.sin(a) * q + mz * (1 - r)) * rz]; }));
  const c = rgb(tint); skin(g, s, P, { closed: true, solid: false, crease: 0.2, tint: (i, j) => { const f = (j ? 1 : 0.72) * (0.9 + 0.2 * noise(i * 0.9 + off, j)); return [c[0] * f, c[1] * f, c[2] * f]; }, uv: (i, j) => [P[i % seg]![j]![0], P[i % seg]![j]![2]] });
}
/** Loose lumps round a heap. 20 triangles each. */
export function crumbs(g: Kit, s: SurfaceId, at: V3, r: number, n: number, size: number, tint: number, up = 0) { const l = luck(at, 22); for (let i = 0; i < n; i++) { const a = l(0, 6.28), d = r * l(0.75, 1.2), q = size * l(0.6, 1.4); lathe(g, s, [at[0] + Math.cos(a) * d, at[1] + up, at[2] + Math.sin(a) * d], [[q, 0], [q * 0.8, q * 0.7], [0, q]], { seg: 5, yaw: l(0, 6), pitch: l(-0.3, 0.3), tint: near(l, tint, 0.2), dent: uneven(l, 0.2) }); } }

// ---------------------------------------------------------------- wood and iron

/** A felled trunk from `a` to `b`: bark round the outside, and pale ends that darken toward the edge. */
export function log(g: Kit, a: V3, b: V3, r: number) {
  const l = luck([(a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2], 31), d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]] as const, L = Math.hypot(...d), yaw = Math.atan2(d[0], d[2]), pitch = Math.acos(d[1] / L), bark = near(l, 0xc8a888, 0.16), q = r * l(0.94, 1.03), sun = near(l, 0xe8c898, 0.1), rim = rgb(blend(sun, 0x5a3a24, 0.72)), mid = rgb(sun), heart = rgb(blend(sun, 0x9a5a34, 0.4)), end = (_u: number, j: number) => (j === 0 ? rim : j === 1 ? mid : heart);
  lathe(g, "bark", a, [[q, 0], [q * 0.96, L]], { seg: 9, yaw, pitch, tint: bark });
  lathe(g, "woodLight", b, [[q * 0.96, 0], [q * 0.84, 0.012], [0, 0.014]], { seg: 9, yaw, pitch, tint: end }); lathe(g, "woodLight", a, [[q, 0], [q * 0.86, 0.012], [0, 0.014]], { seg: 9, yaw: yaw + Math.PI, pitch: Math.PI - pitch, tint: end });
}
/** A milk churn with its lid on and two handles. */
export function churn(g: Kit, p: V3) {
  const l = luck(p, 32), hex = near(l, 0xaab2b4, 0.06), low = rgb(blend(hex, 0x6a5a48, 0.35)), c = rgb(hex); lathe(g, "enamel", p, [[0.19, 0], [0.195, 0.04], [0.195, 0.44], [0.11, 0.58], [0.11, 0.64], [0.145, 0.66], [0.14, 0.7], [0, 0.72]], { seg: 11, yaw: l(0, 6), tint: (_u, j) => (j < 2 ? low : c) });
  for (const y of [0.05, 0.42]) lathe(g, "enamel", [p[0], p[1] + y, p[2]], [[0.203, 0], [0.203, 0.022]], { seg: 11, tint: blend(hex, 0x303436, 0.4) }); const a = l(0, 6); for (const e of [0, Math.PI]) { const w = (r: number, y: number): V3 => [p[0] + Math.cos(a + e) * r, p[1] + y, p[2] + Math.sin(a + e) * r]; limb(g, "plating", [w(0.13, 0.55), w(0.2, 0.6), w(0.19, 0.48)], () => 0.009, 4, { tint: 0x5a5e60, solid: false }); }
}
/** An anvil on a stump, horn toward -x of its own. Its face is at 0.86. */
export function anvil(g: Kit, p: V3, yaw: number) {
  const l = luck(p, 33); lathe(g, "bark", p, [[0.3, 0], [0.27, 0.12], [0.26, 0.56]], { seg: 9, tint: 0xb89878, dent: uneven(l, 0.04) }); lathe(g, "woodLight", p, [[0.26, 0.56], [0.23, 0.57], [0, 0.57]], { seg: 9, tint: (_u, j) => rgb([0x5a4030, 0xc0a078, 0x9a7450][j]!), dent: (u, j) => (j ? 1 : uneven(l, 0)(u, j)) }); lathe(g, "plating", p, [[0.268, 0.42], [0.266, 0.47]], { seg: 9, tint: 0x4a4440 });
  placed(g, [p[0], p[1] + 0.57, p[2]], yaw, () => {
    prism(g, paint("plating", 0x4a4e54), "z", -0.1, 0.1, [[-0.17, 0], [0.17, 0], [0.1, 0.07], [-0.1, 0.07]], false); g.box("plating", 0, 0.07, 0, 0.17, 0.1, 0.11, { ...plain, tint: 0x44484e }); g.box("plating", 0.06, 0.17, 0, 0.38, 0.12, 0.15, { ...plain, bevel: 0.012, tint: 0x6a7078 }); limb(g, "plating", [[-0.12, 0.23, 0], [-0.24, 0.245, 0], [-0.33, 0.265, 0]], (t) => 0.058 - 0.05 * t, 7, { tint: 0x5c6268, cap: true, solid: false });
    limbs(g, [0.02, 0.305, -0.13], [0.12, 0.305, 0.16], 0.014, 0xa8805a); g.box("plating", 0.13, 0.29, 0.18, 0.05, 0.05, 0.12, { ...plain, yaw: 1.9, bevel: 0.006, tint: 0x3a3e42 });
  });
}
/** A horseshoe lying in a plane: `at` its middle, `n` "up" lies it flat, a yaw hangs it on a wall that faces that way. */
export function shoe(g: Kit, at: V3, turn: { yaw?: number; pitch?: number; roll?: number }, tint = 0x5a5e64) {
  placed(g, at, turn.yaw ?? 0, () => skin(g, "plating", Array.from({ length: 9 }, (_, i): V3[] => { const a = -0.95 + (i / 8) * (Math.PI + 1.9), c = Math.cos(a), s = Math.sin(a); return [[c * 0.075, s * 0.085, 0.004], [c * 0.074, s * 0.084, 0.014], [c * 0.047, s * 0.056, 0.014], [c * 0.046, s * 0.055, 0.004]].map(([x, y, z]): V3 => [x!, y!, z!]); }), { tint, solid: false, crease: 0.4, flip: true }), { pitch: turn.pitch, roll: turn.roll });
}
/** A tapering post with a cap, for signals. */
export function signalKit(g: Kit, x: number, y: number, z: number, e: number) {
  const m = paint("plating", 0x3c4246); g.box("blocks", x, y, z, 0.42, 0.16, 0.42, { ...plain, bevel: 0.03, tint: 0xc4c8d0 }); lathe(g, "plating", [x, y + 0.16, z], [[0.17, 0], [0.17, 0.03], [0.13, 0.05], [0.125, 0.22]], { seg: 10, tint: 0x3c4246 });
  for (const u of [-0.13, 0.13]) beam(g, m, [x + u, y + 0.25, z + 0.34], [x + u, y + 5.5, z + 0.17], 0.03, 0.04); for (let i = 0; i < 13; i++) { const t = (i + 0.7) / 13.5; beam(g, m, [x - 0.13, y + mix(0.25, 5.5, t), z + mix(0.34, 0.17, t)], [x + 0.13, y + mix(0.25, 5.5, t), z + mix(0.34, 0.17, t)], 0.022, 0.022); }
  g.box("plating", x - e * 0.05, y + 5.02, z, 0.34, 0.46, 0.1, { ...plain, tint: 0x2e3236 }); for (const [u, tint] of [[0.12, 0xd8402e], [0.33, 0x2f8a6a]] as const) lathe(g, "enamel", [x + e * 0.24, y + 4.95 + u, z - 0.06], [[0.08, 0], [0.085, 0.02], [0.05, 0.03], [0, 0.036]], { seg: 9, pitch: -Math.PI / 2, tint }); g.box("plating", x + e * 0.24, y + 4.96, z, 0.24, 0.48, 0.05, { ...plain, tint: 0x2e3236 });
  limbs(g, [x + e * 0.16, y + 0.6, z], [x + e * 0.16, y + 5.0, z], 0.012, 0x5a6064, "plating", 4); g.box("plating", x + e * 0.2, y + 0.62, z, 0.36, 0.05, 0.05, { ...plain, roll: e * 0.18, tint: 0xc83a2e }); g.box("plating", x + e * 0.4, y + 0.56, z, 0.1, 0.18, 0.1, { ...plain, bevel: 0.012, tint: 0x2e3236 });
}

// ---------------------------------------------------------------- stone

/** Three corners or more, seen from the side they turn left round. */
export function face(g: Kit, s: SurfaceId, pts: V3[], n: V3, uv: (p: V3) => V2, tints: readonly V3[]) { const b = batch(g, s), i0 = b.col.length; g.poly(s, pts, n, pts.map(uv), 0xffffff, false, false); tints.forEach((c, i) => { b.col[i0 + i * 3] = c[0]; b.col[i0 + i * 3 + 1] = c[1]; b.col[i0 + i * 3 + 2] = c[2]; }); }
const shaded = (c: Readonly<V3>, f: number, green = 0): V3 => [c[0] * f * (1 - green * 0.45), c[1] * f * (1 - green * 0.12), c[2] * f * (1 - green * 0.6)];
export interface Span { c: number; r: number; spring: number; crown: number; top: number; half: number; /** the way through the pier below, half as wide as this and this high */ gate: number; clear: number; whole: boolean; stone: Paint; pale: Paint }
/** One arch: a smooth vault and wedge-shaped dressed stones round it, with nothing drawn between two pieces of it. */
export function vault(g: Kit, o: Span) {
  const N = o.whole ? 22 : 11, from = o.whole ? 0 : N, all = o.whole ? N : N * 2, H = o.crown - o.spring, c = linear(o.stone.tint), at = (t: number): V2 => { const a = Math.PI * (1 - t); return [o.c + Math.cos(a) * o.r, o.spring + Math.sin(a) * H]; }, inward = (t: number): V3 => { const a = Math.PI * (1 - t), y = -Math.sin(a) / H, z = -Math.cos(a) / o.r, L = Math.hypot(y, z); return [0, y / L, z / L]; };
  const damp = (z: number, y: number) => shaded(c, 0.9 + 0.16 * noise(z * 0.7, y * 0.5), 0.8 * Math.max(0, noise(z * 0.45 + 9, y * 0.2) - 0.45) * (y > o.top - 2.2 ? 1.4 : 0.5));
  let run = 0; const strip = (x0: number, x1: number, p: V2, q: V2, n0: V3, n1: V3, a0: number, a1: number) => { const b = batch(g, o.stone.surf), i0 = b.col.length; g.poly(o.stone.surf, [[x0, p[1], p[0]], [x1, p[1], p[0]], [x1, q[1], q[0]], [x0, q[1], q[0]]], [n0, n0, n1, n1], [[x0, a0], [x1, a0], [x1, a1], [x0, a1]], o.stone.tint, false, false); for (let i = 0; i < 4; i++) { const w = shaded(c, 0.86 + 0.14 * noise((i < 2 ? a0 : a1) * 0.6, i % 3 ? x1 : x0), 0.35 * noise((i < 2 ? a0 : a1) * 0.4 + 5, 2)); for (let j = 0; j < 3; j++) b.col[i0 + i * 3 + j] = w[j]!; } };
  for (let i = from; i < all; i++) {
    const [t, u] = [i / all, (i + 1) / all], [p, q] = [at(t), at(u)], L = Math.hypot(q[0] - p[0], q[1] - p[1]), low = Math.min(p[1], q[1]) < o.clear;
    for (const e of [-1, 1]) { const x = e * o.half, side: V3[] = [[x, p[1], p[0]], [x, q[1], q[0]], [x, o.top, q[0]], [x, o.top, p[0]]]; face(g, o.stone.surf, e > 0 ? side.reverse() : side, [e, 0, 0], (v) => [v[2], v[1]], (e > 0 ? side : side).map((v) => damp(v[2], v[1]))); }
    if (!low) strip(-o.half, o.half, p, q, inward(t), inward(u), run, run + L);
    else for (const e of [-1, 1]) { const [x0, x1] = e > 0 ? [o.gate, o.half] : [-o.half, -o.gate]; strip(x0, x1, p, q, inward(t), inward(u), run, run + L); const [yp, yq] = [Math.min(p[1], o.clear), Math.min(q[1], o.clear)], x = e * o.gate, cheek: V3[] = [[x, yp, p[0]], [x, yq, q[0]], [x, o.clear, q[0]], [x, o.clear, p[0]]]; g.poly(o.stone.surf, e < 0 ? cheek.reverse() : cheek, [-e, 0, 0], cheek.map((v) => [v[2], v[1]]), o.stone.tint, false, false); }
    if (low) { const lid = [[-o.gate, Math.max(p[1], o.clear), p[0]], [o.gate, Math.max(p[1], o.clear), p[0]], [o.gate, Math.max(q[1], o.clear), q[0]], [-o.gate, Math.max(q[1], o.clear), q[0]]] as V3[]; g.poly(o.stone.surf, lid, [0, -1, 0], lid.map((v) => [v[0], v[2]]), o.stone.tint, false, false); } run += L;
  }
  // an odd number of them, so there's one at the top to hold the rest
  const M = 17, l = luck([0, o.spring, o.c], 41), pale = linear(o.pale.tint); for (let i = o.whole ? 0 : (M - 1) / 2; i < M; i++) {
    const key = i === (M - 1) / 2, [t0, t1] = [(i + 0.05) / M, (i + 0.95) / M], pt = (t: number, out: number): V2 => { const n = inward(Math.min(1, Math.max(0, t))), p = at(t); return [Math.max(p[0] - n[2] * out, o.whole ? -1e9 : 0), p[1] - n[1] * out]; }, deep = key ? 0.95 : i % 2 ? 0.7 : 0.58, stand = key ? 0.17 : 0.09, tone = l(0.9, 1.06) * (key ? 1.05 : 1), wet = i < 2 || i > M - 3 ? 0.35 : 0.1 * l();
    const a = pt(t0, key ? 0.02 : 0), b = pt(t1, key ? 0.02 : 0), d = pt(t1, deep), f = pt(t0, deep), x0 = o.half, x1 = o.half + stand; for (const e of [-1, 1]) { const V = (p: V2, x: number): V3 => [e * x, p[1], p[0]], put = (q: V3[], n: V3, tint: V3) => face(g, o.pale.surf, e > 0 ? [...q].reverse() : q, n, (v) => (Math.abs(n[0]) > 0.5 ? [v[2], v[1]] : [v[0], v[2]]), q.map(() => tint)); put([V(a, x1), V(b, x1), V(d, x1), V(f, x1)], [e, 0, 0], shaded(pale, tone, wet)); for (const [p, q, n] of [[a, b, inward((t0 + t1) / 2)], [b, d, [0, d[0] - b[0], b[1] - d[1]]], [d, f, inward((t0 + t1) / 2).map((v) => -v)], [f, a, [0, a[0] - f[0], f[1] - a[1]]]] as [V2, V2, V3][]) { const L = Math.hypot(...n) || 1, nn = n.map((v) => v / L) as V3, w: V3[] = [V(p, x0), V(q, x0), V(q, x1), V(p, x1)]; const m: V2 = [(a[0] + d[0]) / 2, (a[1] + d[1]) / 2], c0: V2 = [(p[0] + q[0]) / 2 - m[0], (p[1] + q[1]) / 2 - m[1]]; const good = nn[2] * c0[0] + nn[1] * c0[1] < 0 ? (nn.map((v) => -v) as V3) : nn; wind(g, o.pale.surf, w, good, shaded(pale, tone * 0.82, wet)); } }
  }
}
/** A flat face turned whichever way round makes it look along `n`. */
function wind(g: Kit, s: SurfaceId, q: V3[], n: V3, tint: V3) { const [a, b, c] = [q[0]!, q[1]!, q[2]!], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], d = (u[1]! * v[2]! - u[2]! * v[1]!) * n[0] + (u[2]! * v[0]! - u[0]! * v[2]!) * n[1] + (u[0]! * v[1]! - u[1]! * v[0]!) * n[2]; const p = d < 0 ? [...q].reverse() : q; face(g, s, p, n, (w) => (Math.abs(n[1]) > 0.7 ? [w[0], w[2]] : [w[0] + w[2], w[1]]), p.map(() => tint)); }
/** One stretch of a dry-stone wall in its own frame, `l` long and rising by `up`, `run` metres along: faces that lean in, and copes on edge that follow the slope. */
export function drystone(g: Kit, l: number, up: number, high: number, tint: number, run: number, ends: readonly [boolean, boolean]) {
  const q = luck([0, 0, 0], 42), c = linear(tint), foot = shaded(c, 0.66, 0.5), mid = shaded(c, 1), top = high - 0.12, o = 0.035, at = (z: number) => (up * z) / l; for (const e of [-1, 1]) wind2(g, "rubbleWall", [[e * 0.27, at(-o) - 0.5, -o], [e * 0.27, at(l + o) - 0.5, l + o], [e * 0.2, at(l + o) + top, l + o], [e * 0.2, at(-o) + top, -o]], [e, 0.04, 0], [foot, foot, mid, mid], run);
  if (ends[0]) wind2(g, "rubbleWall", [[-0.27, -0.5, -o], [0.27, -0.5, -o], [0.2, top, -o], [-0.2, top, -o]], [0, 0, -1], [foot, foot, mid, mid]); if (ends[1]) wind2(g, "rubbleWall", [[-0.27, up - 0.5, l + o], [0.27, up - 0.5, l + o], [0.2, up + top, l + o], [-0.2, up + top, l + o]], [0, 0, 1], [foot, foot, mid, mid]);
  // the bigger stone of two hides the end of the smaller, so only its own is drawn
  const cut = [-0.02, l * q(0.24, 0.4), l * q(0.6, 0.76), l + 0.02], big = [q(), q(), q()], rock = linear(0xf0ece4); for (let i = 0; i < 3; i++) {
    const v = big[i]!, w = 0.215 + 0.075 * v, h = 0.12 + 0.17 * v, [z0, z1] = [cut[i]!, cut[i + 1]!], t = shaded(rock, q(0.78, 1.08), q.one(3) ? 0.5 : 0.08), dark = shaded(t, 0.72), lean = q(-0.035, 0.035), s = 0.62 + 0.1 * v;
    const ring = (z: number): V3[] => [[-w, at(z) + top - 0.03, z], [-w * s, at(z) + top + h - 0.03 + lean, z], [w * s, at(z) + top + h - 0.03 - lean, z], [w, at(z) + top - 0.03, z]], A = ring(z0), B = ring(z1);
    wind2(g, "greyRock", [A[1]!, A[2]!, B[2]!, B[1]!], [0, 1, 0], [t, t, t, t], run); wind2(g, "greyRock", [A[3]!, B[3]!, B[2]!, A[2]!], [0.9, 0.4, 0], [dark, dark, t, t], run); wind2(g, "greyRock", [A[0]!, B[0]!, B[1]!, A[1]!], [-0.9, 0.4, 0], [dark, dark, t, t], run);
    if (i ? v > big[i - 1]! : true) wind2(g, "greyRock", A, [0, 0, -1], [dark, t, t, dark]); if (i < 2 ? v > big[i + 1]! : true) wind2(g, "greyRock", B, [0, 0, 1], [dark, t, t, dark]);
  }
}
function wind2(g: Kit, s: SurfaceId, q: V3[], n: V3, tints: V3[], run = 0) { const [a, b, c] = [q[0]!, q[1]!, q[2]!], u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], w: V3 = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!], L = Math.hypot(...w) || 1, back = w[0] * n[0] + w[1] * n[1] + w[2] * n[2] < 0, sg = back ? -1 : 1, nn: V3 = [(w[0] / L) * sg, (w[1] / L) * sg, (w[2] / L) * sg]; face(g, s, back ? [...q].reverse() : q, nn, (p) => (Math.abs(nn[1]) > 0.7 ? [p[0], p[2] + run] : Math.abs(nn[0]) > 0.5 ? [p[2] + run, p[1]] : [p[0], p[1]]), back ? [...tints].reverse() : tints); }
/** One leg of a pier: `x0` to `x1` at the foot, `x2` to `x3` at the top. Green and dark from the ground up. */
export function leg(g: Kit, m: Paint, [x0, x1, x2, x3]: readonly [number, number, number, number], z0: number, z1: number, y0: number, y1: number, ground: number) {
  const c = linear(m.tint), ys = [y0, ground + 2.4, ground + 5.2, y1], ring = (y: number): V3[] => { const t = (y - y0) / (y1 - y0), a = mix(x0, x2, t), b = mix(x1, x3, t); return [[a, y, z0], [b, y, z0], [b, y, z1], [a, y, z1]]; }, tone = (p: V3) => { const u = Math.max(0, 1 - (p[1] - ground - 1.5) / 4); return shaded(c, 1 - 0.3 * u, 0.75 * u * (0.5 + noise(p[0] * 0.8, p[2] * 0.6 + 3) * 0.8)); };
  for (let i = 0; i < 3; i++) { const A = ring(ys[i]!), B = ring(ys[i + 1]!); for (let j = 0; j < 4; j++) { const q: V3[] = [A[j]!, A[(j + 1) % 4]!, B[(j + 1) % 4]!, B[j]!]; wind2(g, m.surf, q, [[0, 0, -1], [Math.sign(x1 - x0), 0, 0], [0, 0, 1], [Math.sign(x0 - x1), 0, 0]][j] as V3, q.map(tone)); } }
}
export { limbs, OAK, IRON, plain };
void ball; void pole; void stain; void 0 as unknown as Lathe;
