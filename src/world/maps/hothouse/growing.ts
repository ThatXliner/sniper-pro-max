import type { Kit } from "../../kit";
import { paint, pole, type V2, type V3 } from "../../parts/forms";
import { instead, lathe, luck, lump, near, seen, turned, uneven, type Luck } from "../../parts/hand";
import { add, card, limb, mix, noise, rgb, skin, stick, unit } from "../../parts/mesh";
import { mug, scrap, star, write } from "../../parts/odds";

/* What grows under the glass and what the gardener leaves about. All of it is only looked at. */
const TAU = Math.PI * 2, UP: V3 = [0, 1, 0], by = (c: V3, f: number): V3 => [c[0] * f, c[1] * f, c[2] * f], quiet = { solid: false, soup: false, crease: -1 } as const;

// ---------------------------------------------------------------- the rock

/** One stage of a block of rock as it's stood on: its corners, the heights it runs between, and how far its top draws in. */
export interface Stage { pts: V2[]; y0: number; y1: number; taper: number }
/** Weathers a stack of plain blocks into one piece of rock. It stays inside the blocks, by a hand's breadth at most, so bullets still land on what you see. `flat` keeps the top level, for people to stand on. */
export function weathered(k: Kit, stages: Stage[], flat: boolean, was: () => void) {
  instead(k, was, (g) => {
    const area = stages[0]!.pts.reduce((s, p, i, a) => { const q = a[(i + 1) % a.length]!; return s + p[0] * q[1] - q[0] * p[1]; }, 0), way = area > 0 ? -1 : 1, pts0 = stages[0]!.pts, s = luck([pts0[0]![0], stages[0]!.y0, pts0[0]![1]], 210)(0, 90);
    // where along the outline each column stands: corner number and how far on to the next
    const cols: V2[] = []; pts0.forEach((p, i) => { const q = pts0[(i + 1) % pts0.length]!, n = Math.max(2, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.55)); for (let j = 0; j < n; j++) cols.push([i, j / n]); }); if (way < 0) cols.reverse();
    const mid = (p: V2[]): V2 => [p.reduce((t, q) => t + q[0], 0) / p.length, p.reduce((t, q) => t + q[1], 0) / p.length], y0 = stages[0]!.y0, y1 = stages.at(-1)!.y1, rows = Math.round((y1 - y0) / 0.34);
    const edge = ([i, t]: V2, y: number): V2 => { const st = stages.find((q) => y <= q.y1 + 1e-6) ?? stages.at(-1)!, c = mid(st.pts), a = st.pts[i]!, b = st.pts[(i + 1) % st.pts.length]!, f = 1 + (st.taper - 1) * ((y - st.y0) / (st.y1 - st.y0)); return [c[0] + (mix(a[0], b[0], t) - c[0]) * f, c[1] + (mix(a[1], b[1], t) - c[1]) * f]; };
    const c = mid(pts0), P = cols.map((q) => Array.from({ length: rows + 1 }, (_, j): V3 => { const y = mix(y0, y1, j / rows), [x, z] = edge(q, y), corner = 1 - Math.min(1, Math.min(q[1], 1 - q[1]) * 4), crack = Math.max(0, 1 - Math.abs(noise(x * 0.8 + s, z * 0.8 + y * 0.35) - 0.5) * 11), top = j === rows ? (flat ? 0.02 : 0.1) : j === rows - 1 && !flat ? 0.03 : 0, inn = 0.005 + 0.09 * noise(x * 1.9 + s, z * 1.9 + y * 2.3) + 0.09 * corner * (flat && j === rows ? 0.4 : 1) + 0.07 * crack + top, L = Math.hypot(x - c[0], z - c[1]) || 1; return [x - ((x - c[0]) / L) * inn, j === rows && !flat ? y - 0.05 : j === rows ? y - 0.012 : y, z - ((z - c[1]) / L) * inn]; }));
    const shade = (p: V3): V3 => { const low = Math.max(0, 1 - (p[1] - y0) / 0.7) * (y0 < 0.1 ? 1 : 0), damp = noise(p[0] * 1.3 + s, p[2] * 1.3 + p[1]), v = (0.72 + 0.42 * damp) * (1 - 0.45 * low), m = Math.max(0, damp - 0.45) * 0.9; return [v * (1 - 0.3 * m) * 0.93, v * 0.98, v * (1 - 0.5 * m) * 0.98]; };
    skin(g, "mossRock", P, { closed: true, crease: 0.35, tint: (i, j) => shade(P[i]![j]!) }); if (!flat) return;
    const rim = P.map((p) => p[rows]!), rings = [1, 0.86, 0.55, 0].map((f) => rim.map((p): V3 => [c[0] + (p[0] - c[0]) * f, f === 1 ? p[1] : y1, c[1] + (p[2] - c[1]) * f])); skin(g, "mossRock", rim.map((_, i) => rings.map((r) => r[i]!)), { closed: true, crease: 0.2, tint: (i, j) => shade(rings[j]![i]!), uv: (i, j) => { const p = rings[j]![i % rim.length]!; return [p[0], p[2]]; } });
  });
}
/** The roof of the way through, hollowed by the water. */
export function hollow(k: Kit, x0: number, x1: number, y: number, z0: number, z1: number) { seen(k, (g) => { const nx = 6, nz = 12; skin(g, "mossRock", Array.from({ length: nx + 1 }, (_, i) => Array.from({ length: nz + 1 }, (_, j): V3 => { const x = mix(x0, x1, i / nx), z = mix(z0, z1, j / nz); return [x, y - 0.005 - 0.11 * noise(x * 1.7 + 3, z * 1.4) - 0.1 * Math.abs(i / nx - 0.5) * 2, z]; })), { crease: -1, uv: (i, j) => [(i / nx) * (x1 - x0), (j / nz) * (z1 - z0)], tint: (i, j) => { const v = 0.55 + 0.4 * noise(i * 0.8, j * 0.8); return [v * 0.9, v, v * 0.86]; } }); }); }
/** Water off the lip of the rock into the pond, in two ragged sheets that bend as they fall. `e` is which side of the rock. */
export function spout(k: Kit, e: number, x: number, z: number, high: number, low: number, was: () => void) {
  instead(k, was, (g) => {
    const l = luck([x, high, z], 211); for (const [o, wide, reach, lag] of [[0.1, 0.46, 0.62, 0], [-0.13, 0.38, 0.54, 0.02], [0.3, 0.24, 0.5, 0.01]] as const) { const n = 7, s = l(0, 90), P = Array.from({ length: 4 }, (_, i) => Array.from({ length: n + 1 }, (_, j): V3 => { const t = 1 - j / n, w = (i / 3 - 0.5) * wide * (0.75 + 0.6 * t) + (noise(i * 3 + s, t * 4) - 0.5) * 0.09 * t; return [x + e * (-0.2 + reach * Math.sqrt(t) - lag), mix(high, low, t * t * 0.55 + t * 0.45), z - e * (o + w)]; })); skin(g, "water", P, { solid: false, soup: false, crease: -1, tint: 0xd8f0f4, uv: (i, j) => [(i / 3) * wide * 13 + s, (j / n) * 26] }); }
    for (let i = 0; i < 9; i++) { const a = l(0, TAU), q = l(0.08, 0.42); lump(g, "snow", [x + e * (0.44 + Math.cos(a) * q * 0.7), low - 0.012, z + Math.sin(a) * q], [l(0.05, 0.12), l(0.02, 0.045), l(0.05, 0.12)], () => [0.8, 0.9, 0.95], { seg: 6, rows: 2 }); }
    lump(g, "mossRock", [x - e * 0.16, high - 0.02, z], [0.3, 0.12, 0.56], () => [0.6, 0.66, 0.55], { seg: 9, rows: 2, dent: uneven(l, 0.12) });
  });
}

// ---------------------------------------------------------------- plants

/** Creeper let go over an edge from `a` to `b`: strands of all lengths with a leaf at every joint. About 28 triangles a strand. */
export function trailing(k: Kit, a: V3, b: V3, out: V3, long: number, was: () => void, each = 0.2) {
  instead(k, was, (g) => {
    const l = luck(a, 212), L = Math.hypot(b[0] - a[0], b[2] - a[2]), d: V3 = [(b[0] - a[0]) / L, 0, (b[2] - a[2]) / L], thick = l(0, 90);
    for (let u = 0.08; u < L; u += each * l(0.5, 1.5)) {
      const h = long * (0.25 + 0.85 * noise(u * 0.9 + thick, 2)) * l(0.6, 1.1), n = Math.max(3, Math.round(h / 0.15)), sway = l(-0.14, 0.14), tint = by(rgb(near(l, 0xffffff, 0.2)), 0.9), at = (t: number): V3 => add(add(add(a, d, u + sway * t * t + 0.03 * Math.sin(t * 7 + u * 9)), out, 0.05 + 0.09 * Math.sin(Math.min(1, t * 2.2) * 2)), UP, 0.05 - h * t);
      limb(g, "bark", [at(0), at(0.3), at(0.65), at(1)], (t) => 0.007 * (1 - t * 0.6), 3, { ...quiet, tint: 0x6a7a48 });
      for (let i = 0; i < n; i++) { const t = (i + 0.4) / n, e = i % 2 ? 1 : -1, S = l(0.2, 0.31) * (1.1 - t * 0.45); card(g, { cell: "ivy", at: at(t), dir: unit([d[0] * e * 0.8 + out[0] * 0.5, l(-0.7, 0.2), d[2] * e * 0.8 + out[2] * 0.5]), side: unit([d[0] * 0.5 + out[0] * -0.35 * e, 0.85, d[2] * 0.5 + out[2] * -0.35 * e]), long: S, wide: S, up: 0.4, tint: by(tint, l(0.75, 1.15)), deep: 0.8 }); }
    }
  });
}

const FLOWERS = [0xe8508a, 0xf0b030, 0xf0e8d8, 0xd83a34];
/** Ribbed, with a pale star of spines at each joint: a fat one that flowers, or a tall one with arms. 150 to 260 triangles. */
export function cactus(k: Kit, x: number, y: number, z: number, r: number, was: () => void) {
  instead(k, was, (g) => {
    const l = luck([x, y, z], 213), hue = near(l, l.pick([0x5f8a4a, 0x4f7a50, 0x7a9a58, 0x5a8a78]), 0.1), c = rgb(hue), ribbed = (n: number, deep: number) => ({ dent: (u: number) => (Math.round(u * n * 2) % 2 ? 1 - deep : 1), tint: (u: number, j: number): V3 => by(c, (Math.round(u * n * 2) % 2 ? 0.5 : 1.15) * (0.75 + 0.07 * j)) });
    const thorns = (p: V3, out: V3, q: number) => star(g, add(p, out, 0.004), 3, q, q * 0.4, q * 0.1, 0xe8dcb8, l(0, 6));
    if (l.one(2)) {
      const R = r * 0.42, H = R * l(1.5, 2.1), line: V2[] = [[0.62, 0], [0.92, 0.18], [1, 0.45], [0.86, 0.75], [0.5, 0.96], [0, 0.93]].map(([a, b]): V2 => [a! * R, b! * H]); lathe(g, "paint", [x, y - 0.02, z], line, { seg: 20, ...ribbed(10, 0.16) });
      for (let i = 0; i < 20; i++) { const a = (Math.floor(l(0, 10)) / 10) * TAU, j = 1 + Math.floor(l(0, 3)), q = line[j]!; thorns([x + Math.cos(a) * q[0], y + q[1], z + Math.sin(a) * q[0]], [Math.cos(a), 0.2, Math.sin(a)], R * 0.2); }
      const n = Math.floor(l(1, 4.9)), f = l.pick(FLOWERS); for (let i = 0; i < n; i++) { const a = i * 2.2 + l(0, 1), q = R * (n > 1 ? 0.3 : 0), p: V3 = [x + Math.cos(a) * q, y + H * 0.93, z + Math.sin(a) * q]; star(g, p, 6, R * 0.26, R * 0.16, R * 0.09, f, a); star(g, add(p, [0, 0.006, 0]), 5, R * 0.1, R * 0.12, R * 0.05, 0xf4d860, a); } return;
    }
    const h = r * l(1.5, 2.2), w = r * 0.19, stem = (p: V3, rad: number, tall: number) => lathe(g, "paint", p, [[rad * 0.86, 0], [rad, tall * 0.3], [rad * 0.98, tall * 0.8], [rad * 0.66, tall * 0.96], [0, tall]], { seg: 16, yaw: l(0, 1), ...ribbed(8, 0.2) }); stem([x, y - 0.03, z], w, h); for (let i = 0; i < 12; i++) { const a = l(0, TAU), t = l(0.15, 0.85); thorns([x + Math.cos(a) * w * 0.97, y + h * t, z + Math.sin(a) * w * 0.97], [Math.cos(a), 0, Math.sin(a)], w * 0.42); }
    const turn = l(-0.6, 0.6); for (let i = 0, n = Math.floor(l(1, 3.6)); i < n; i++) { const a = turn + i * (n === 2 ? Math.PI : 2.1), q = h * l(0.28, 0.6), up = h * l(0.22, 0.42), o: V3 = [Math.cos(a), 0, Math.sin(a)], R = w * 0.62, P = (d: number, v: number): V3 => [x + o[0] * d, y + v, z + o[2] * d]; limb(g, "paint", [P(w * 0.6, q), P(w * 1.9, q + w * 0.1), P(w * 2.5, q + w * 0.75)], () => R * 0.9, 8, { ...quiet, tint: (j) => by(c, j % 2 ? 0.7 : 1.05) }); stem(P(w * 2.5, q + w * 0.6), R, up); }
    if (l.one(3)) star(g, [x, y + h - 0.03, z], 7, w * 0.8, w * 0.7, w * 0.24, l.pick(FLOWERS));
  });
}

// ---------------------------------------------------------------- what the gardener leaves about

const SEEDS: readonly [string, number, number][] = [["PEAS", 0x6a9a48, 0xf0e8c8], ["BEETS", 0x8a2a48, 0xf4dcd8], ["LEEKS", 0x3a7a68, 0xe8f0d8], ["PEPPERS", 0xc83a28, 0xf8e8b0], ["NO IDEA", 0x5a6a88, 0xf0f0e8], ["POPPIES", 0xd85a30, 0xf8ecd8]];
/** A packet of seeds, propped up or lying down. */
function packet(g: Kit, l: Luck, p: V3, yaw: number, down: boolean) { const [name, ink, back] = l.pick(SEEDS), { put, way } = turned(add(p, [0, down ? 0.006 : 0, 0]), yaw, down ? -Math.PI / 2 : -0.22, 0), q = (a: number, b: number, c: number, d: number, o: number): V3[] => [put([a, b, o]), put([c, b, o]), put([c, d, o]), put([a, d, o])]; scrap(g, q(-0.055, 0, 0.055, 0.15, 0), back); scrap(g, q(-0.048, 0.01, 0.048, 0.085, 0.002), ink); star(g, put([0, 0.048, 0.006]), 5, 0.03, 0.004, 0.012, l.pick([0xf0c840, 0xf4ecd8, 0x88b858]), l(0, 1)); write(g, name, put([0, 0.117, 0.004]), way([1, 0, 0]), way(UP), 0.018, ink, { middle: true, thick: 0.003 }); }
function trowel(g: Kit, p: V3, yaw: number, tint: number) { const f = turned(p, yaw).put; limb(g, "paint", [f([0, 0.018, 0]), f([0, 0.02, 0.12])], () => 0.015, 6, { ...quiet, tint, cap: true }); stick(g, "zinc", f([0, 0.022, 0.12]), f([0, 0.03, 0.2]), 0.01, 0.01, 0xa8acb0); scrap(g, [f([-0.04, 0.026, 0.2]), f([0.04, 0.026, 0.2]), f([0.036, 0.018, 0.29]), f([0, 0.012, 0.35]), f([-0.036, 0.018, 0.29])], 0x8a8e92); }
const TAGS = ["FERN", "ALSO FERN", "NOT FERN", "TED", "KEEP WET", "LATE", "MAYBE", "DEAD"], DRY = ["OUCH", "SPIKE", "DO NOT HUG", "TED 2", "KEEP DRY", "ASLEEP", "SPIKE 2"];
/** Spilt earth, packets, a trowel, a mug and labels among the pots on a bench from `x0` to `x1`, with its top at `y`. `front` is the way its near edge faces. */
export function potting(k: Kit, x0: number, x1: number, y: number, z: number, front: number, wet: boolean, pots: V3[]) {
  seen(k, (g) => {
    const l = luck([x0, y, z], 214), face = front > 0 ? 0 : Math.PI, near_ = (o: number) => z + front * o;
    for (const p of pots) { const t = l.pick(wet ? TAGS : DRY), { put, way } = turned(add(p, [l(-0.05, 0.05), 0.1, front * 0.1]), face + l(-0.5, 0.5), -0.2, l(-0.15, 0.15)); if (l.one(4)) continue; stick(g, "wood", put([0, 0, 0]), put([0, 0.16, 0]), 0.01, 0.006, 0xe8dcc0); const w = 0.02 + t.length * 0.0125; scrap(g, [put([-w, 0.12, 0.006]), put([w, 0.12, 0.006]), put([w, 0.17, 0.006]), put([-w, 0.17, 0.006])], 0xf0ead8); write(g, t, put([0, 0.145, 0.009]), way([1, 0, 0]), way(UP), 0.032, 0x2a2a28, { middle: true, thick: 0.005 }); }
    const u = mix(x0, x1, l(0.3, 0.6)); trowel(g, [u, y + 0.004, near_(0.16)], face + l(-1.4, 1.4), l.pick([0x3a6a4a, 0xb8402c])); for (let i = 0; i < 3; i++) packet(g, l, [u + 0.4 + i * 0.13, y, near_(l(0.12, 0.26))], face + l(-0.7, 0.7), i > 0); mug(g, [mix(x0, x1, l(0.72, 0.86)), y, near_(0.27)], l);
    lump(g, "cloth", [u - 0.7, y + 0.045, near_(0.22)], [0.05, 0.046, 0.05], (_, j) => by([0.55, 0.4, 0.2], j % 2 ? 1 : 0.7), { seg: 9, rows: 5, whole: true, roll: 0.5 });
    // a sack that has split under the bench, and pots one inside another
    const sx = mix(x0, x1, 0.86), sz = near_(-0.1); lump(g, "cloth", [sx, 0.26, sz], [0.26, 0.2, 0.17], () => rgb(wet ? 0x7a8a5a : 0xb89868), { seg: 9, rows: 3, dent: uneven(l, 0.1) }); for (let i = 0; i < 4; i++) lathe(g, "paint", [sx - 0.52, 0.262 + i * 0.045, sz], [[0.065, 0], [0.085, 0.12], [0.095, 0.12], [0.095, 0.15], [0.08, 0.15], [0.062, 0.03]], { seg: 9, tint: near(l, 0xa8623e, 0.12) });
  });
}

/** Where the gardener sits when it's snowing: a straw hat on the bench, the wireless next to it and boots underneath. The bench faces -z. */
export function breakTime(k: Kit, x: number, y: number, z: number) {
  seen(k, (g) => {
    const l = luck([x, y, z], 215); lathe(g, "cloth", [x + 0.44, y + 0.475, z - 0.08], [[0.17, 0.012], [0.19, 0], [0.12, 0.018], [0.112, 0.03], [0.105, 0.075], [0.09, 0.12], [0.05, 0.135], [0, 0.125]], { seg: 12, yaw: 1, roll: 0.05, dent: uneven(l, 0.05), tint: (u, j) => (j === 3 || j === 4 ? rgb(0x7a2f2c) : by([0.74, 0.55, 0.24], Math.round(u * 12) % 2 ? 1 : 0.82)) });
    const r: V3 = [x - 0.48, y + 0.462, z + 0.08], F = r[2] - 0.055; g.box("wood", r[0], r[1], r[2], 0.34, 0.21, 0.1, { solid: false, bevel: 0.02, tint: 0xb0703c }); g.box("cloth", r[0] - 0.06, r[1] + 0.03, F, 0.17, 0.15, 0.012, { solid: false, bevel: 0, tint: 0xc8a868 }); g.box("enamel", r[0] + 0.095, r[1] + 0.12, F, 0.1, 0.045, 0.012, { solid: false, bevel: 0, tint: 0xf0e4b8 }); stick(g, "paint", [r[0] + 0.085, r[1] + 0.165, F - 0.008], [r[0] + 0.0851, r[1] + 0.12, F - 0.008], 0.005, 0.004, 0xc83a28); for (const e of [-1, 1]) lathe(g, "enamel", [r[0] + 0.095 + e * 0.028, r[1] + 0.065, F + 0.002], [[0.02, 0], [0.017, 0.016], [0, 0.017]], { seg: 8, pitch: -Math.PI / 2, tint: 0x2a2420 }); pole(g, paint("zinc", 0xc8ccd0), [r[0] - 0.13, r[1] + 0.2, r[2]], [r[0] - 0.24, r[1] + 0.48, r[2] + 0.06], 0.005, false, 4);
    mug(g, [r[0] + 0.33, y + 0.462, z - 0.02], l, 0x3f6f8a); for (const e of [-1, 1]) { const b = turned([x + e * 0.09 + 0.1, 0.03, z - 0.12 + e * 0.03], Math.PI + e * 0.14).put; limb(g, "paint", [b([0, 0.33, -0.03]), b([0, 0.18, -0.03]), b([0, 0.08, -0.02]), b([0, 0.05, 0.08]), b([0, 0.045, 0.17])], (t) => (t < 0.3 ? 0.066 : 0.052), 8, { ...quiet, tint: (_, j) => by([0.09, 0.17, 0.09], j ? 1 : 1.5) }); lathe(g, "paint", b([0, 0.317, -0.03]), [[0.064, 0], [0.066, 0.02], [0.055, 0.02], [0, -0.09]], { seg: 8, tint: (_, j) => (j > 2 ? [0.02, 0.02, 0.02] : [0.14, 0.24, 0.13]) }); lump(g, "paint", b([0, 0.03, 0.17]), [0.05, 0.05, 0.05], () => [0.09, 0.17, 0.09], { seg: 8, rows: 2 }); }
  });
}

/** Spade, fork, rake and hoe on nails along a shed wall that faces -z, with a shelf of pots over them. */
export function tools(k: Kit, x: number, y: number, wall: number) {
  seen(k, (g) => {
    const l = luck([x, y, wall], 216), at = wall - 0.035, ash = 0xc8a070, iron = 0x7a8086; g.box("wood", x, y + 1.62, wall - 0.012, 1.6, 0.1, 0.024, { solid: false, bevel: 0.004, tint: 0x8a6a4c });
    const shaft = (u: number, low: number, high: number) => { limb(g, "wood", [[u, y + low, at], [u + l(-0.01, 0.01), y + high, at]], () => 0.016, 6, { ...quiet, tint: near(l, ash, 0.12) }); for (const e of [-1, 1]) stick(g, "enamel", [u + e * 0.026, y + 1.6, wall], [u + e * 0.026, y + 1.6, at - 0.03], 0.008, 0.008, 0x3a3e42); }, blade = (pts: [number, number][], tint = iron) => g.poly("enamel", [...pts].reverse().map(([a, b]): V3 => [a, b, at - 0.012]), [0, 0, -1], [...pts].reverse(), tint, false, false), grip = (u: number, h: number) => { stick(g, "wood", [u - 0.06, y + h, at], [u + 0.06, y + h, at], 0.028, 0.03, ash); for (const e of [-1, 1]) stick(g, "wood", [u, y + h - 0.1, at], [u + e * 0.05, y + h - 0.012, at], 0.014, 0.014, ash); };
    const Q = (u: number, a: number, b: number): [number, number] => [x + u + a, y + b]; shaft(x - 0.62, 0.72, 1.72); grip(x - 0.62, 1.72); blade([Q(-0.62, -0.1, 0.72), Q(-0.62, -0.09, 0.42), Q(-0.62, 0, 0.38), Q(-0.62, 0.09, 0.42), Q(-0.62, 0.1, 0.72)], 0x9aa0a4);
    shaft(x - 0.22, 0.74, 1.72); grip(x - 0.22, 1.72); blade([Q(-0.22, -0.095, 0.7), Q(-0.22, 0.095, 0.7), Q(-0.22, 0.095, 0.735), Q(-0.22, -0.095, 0.735)]); for (let i = 0; i < 4; i++) stick(g, "enamel", [x - 0.22 - 0.087 + i * 0.058, y + 0.72, at - 0.004], [x - 0.22 - 0.08 + i * 0.053, y + 0.4, at - 0.02], 0.014, 0.014, iron);
    shaft(x + 0.2, 0.42, 1.9); stick(g, "enamel", [x - 0.02, y + 0.43, at - 0.01], [x + 0.42, y + 0.43, at - 0.01], 0.022, 0.026, 0x8a4a38); for (let i = 0; i < 9; i++) stick(g, "enamel", [x - 0.005 + i * 0.051, y + 0.42, at - 0.012], [x - 0.005 + i * 0.051, y + 0.35, at - 0.02], 0.01, 0.01, 0x8a4a38);
    shaft(x + 0.62, 0.45, 1.86); blade([Q(0.62, -0.08, 0.36), Q(0.62, 0.08, 0.36), Q(0.62, 0.03, 0.47), Q(0.62, -0.03, 0.47)]);
    // the shelf over them
    g.box("wood", x, y + 2.06, wall - 0.13, 1.7, 0.03, 0.26, { solid: false, bevel: 0.004, tint: 0xa07c58 }); for (const e of [-0.65, 0.65]) stick(g, "wood", [x + e, y + 1.84, wall - 0.01], [x + e, y + 2.06, wall - 0.22], 0.03, 0.03, 0x8a6a4c); for (let i = 0, u = -0.72; u < 0.74; i++, u += l(0.19, 0.28)) { const p: V3 = [x + u, y + 2.09, wall - 0.13 + l(-0.03, 0.03)], s = l(0.75, 1.15); if (i % 4 === 3) { lathe(g, "paint", p, [[0.06, 0], [0.06, 0.13], [0.045, 0.15], [0.05, 0.17], [0, 0.17]], { seg: 9, tint: (_, j) => (j < 2 ? [0.3, 0.36, 0.3] : [0.5, 0.36, 0.14]) }); continue; } for (let q = 0, n = Math.floor(l(1, 3.5)); q < n; q++) lathe(g, "paint", add(p, [0, q * 0.04 * s, 0]), [[0.052 * s, 0], [0.076 * s, 0.11 * s], [0.084 * s, 0.11 * s], [0.084 * s, 0.14 * s], [0.07 * s, 0.14 * s], [0.055 * s, 0.03 * s]], { seg: 9, tint: near(l, 0xb8643e, 0.14) }); }
  });
}

/** An iron grating let into the floor, long along x. */
export function drain(g: Kit, x: number, y: number, z: number, long: number) { const w = 0.24; g.poly("rubber", [[x - long / 2, y + 0.002, z + w / 2], [x + long / 2, y + 0.002, z + w / 2], [x + long / 2, y + 0.002, z - w / 2], [x - long / 2, y + 0.002, z - w / 2]], UP, [[0, 0], [1, 0], [1, 1], [0, 1]], 0x151515, false, false); for (const [q, a] of [[w / 2, 0.03], [-w / 2, 0.03]] as const) g.poly("enamel", [[x - long / 2, y + 0.006, z + q + a / 2], [x + long / 2, y + 0.006, z + q + a / 2], [x + long / 2, y + 0.006, z + q - a / 2], [x - long / 2, y + 0.006, z + q - a / 2]], UP, [[0, 0], [1, 0], [1, 1], [0, 1]], 0x6a7478, false, false); for (let u = -long / 2; u <= long / 2 + 0.01; u += 0.07) g.poly("enamel", [[x + u - 0.014, y + 0.005, z + w / 2], [x + u + 0.014, y + 0.005, z + w / 2], [x + u + 0.014, y + 0.005, z - w / 2], [x + u - 0.014, y + 0.005, z - w / 2]], UP, [[0, 0], [1, 0], [1, 1], [0, 1]], 0x5a6468, false, false); }
/** Leaves nobody has swept up yet, thickest in the middle of a ring round `x`, `z`. Four triangles each. */
export function fallen(g: Kit, l: Luck, x: number, y: number, z: number, r0: number, r1: number, n: number, ok: (x: number, z: number) => boolean) { for (let i = 0; i < n; i++) { const a = l(0, TAU), q = mix(r0, r1, l() ** 1.7), u = x + Math.cos(a) * q, v = z + Math.sin(a) * q; if (!ok(u, v)) continue; const s = l(0.035, 0.075), f = turned([u, y + 0.006, v], l(0, TAU), l(-0.12, 0.12), l(-0.12, 0.12)).put; scrap(g, [f([-s, 0.004, 0]), f([-s * 0.35, 0.012, s * 0.4]), f([s * 0.4, 0.012, s * 0.27]), f([s * 1.1, 0.004, 0]), f([s * 0.4, 0.01, -s * 0.27]), f([-s * 0.35, 0.01, -s * 0.4])], near(l, l.pick([0x5e5228, 0x6a4826, 0x4a6030, 0x7a6632]), 0.15)); } }
