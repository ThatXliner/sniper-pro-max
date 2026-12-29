import type { Kit } from "../../kit";
import { gravestone } from "../../parts/yard";
import { blend, instead, lathe, luck, lump, near, seen, turned, uneven, type Luck } from "../../parts/hand";
import { hung } from "../../parts/hung";
import { add, batch, cross, mix, rgb, stick, sub, unit, type V2, type V3 } from "../../parts/mesh";
import { write } from "../../parts/odds";
import { place } from "../../parts/plan";
import { flat, unseen } from "../../shapes";
import type { SurfaceId } from "../../surfaces";

/** What a fishing village leaves lying about. All of it is only drawn, on the kit that `seen` hands you, except the furniture at the bottom, which is one plain box each to walk into. */

const TAU = Math.PI * 2, ROPE = 0xc8b080, IRON = 0x33393d, NETS = [0x3f8a7a, 0x2f6f86, 0xc8662a];
const quad = (g: Kit, s: SurfaceId, a: V3, b: V3, c: V3, d: V3, tint: number) => flat(g, s, [a, b, c, d], tint, false);
/** A round float with a painted band and an eye for its rope. 60 triangles. */
export function float(g: Kit, p: V3, r: number, tint: number, l: Luck) {
  const main = rgb(tint), band = rgb(l.one(3) ? 0xf0ece0 : blend(tint, 0x2a2420, 0.35));
  lathe(g, "paint", p, [[0, -r], [r * 0.72, -r * 0.7], [r, -r * 0.12], [r, r * 0.12], [r * 0.72, r * 0.7], [0, r]].filter((_, j) => r > 0.1 || (j !== 1 && j !== 4)) as V2[], { seg: r > 0.18 ? 12 : r > 0.1 ? 9 : 6, pitch: l(-0.7, 0.7), roll: l(-0.7, 0.7), tint: (_, j) => (r > 0.1 && (j === 2 || j === 3) ? band : main) });
}
/** Floats in a heap, `wide` across, sitting on each other. */
export function floats(g: Kit, p: V3, l: Luck, rings: readonly number[] = [7, 4, 1], r = 0.2) {
  rings.forEach((n, up) => { const out = n < 2 ? 0 : (r * 1.04) / Math.sin(Math.PI / n), a0 = l(0, TAU); for (let i = 0; i < n; i++) { const a = a0 + (i / n) * TAU; float(g, [p[0] + Math.cos(a) * out, p[1] + r * (1 + up * 1.32), p[2] + Math.sin(a) * out], r * l(0.93, 1), l.pick([0xe8782a, 0xe8782a, 0xf0c83a, 0xd8402c]), l); } });
}
/** Rope laid down in a coil. 160 triangles, or fewer turns for fewer. */
export function coil(g: Kit, p: V3, l: Luck, r = 0.3, turns = 3, tint = ROPE) {
  const t = 0.05, line: V2[] = []; for (let i = 0; i < turns; i++) { const w = r * l(0.97, 1.03); line.push([w - t * 0.55, i * t * 1.4], [w, i * t * 1.4 + t * 0.7]); } const top = turns * t * 1.4; line.push([r * 0.9, top], [r * 0.66, top * 0.96], [r * 0.6, top * 0.3]);
  const c = rgb(tint); lathe(g, "cloth", p, line, { seg: 11, yaw: l(0, 6), tint: (u, j) => { const f = (j > turns * 2 + 1 ? 0.35 : j % 2 ? 1.05 : 0.4) * (0.9 + 0.2 * Math.abs(((u * 11) % 2) - 1)); return [c[0] * f, c[1] * f, c[2] * f]; } });
}
/** A tyre, flat on its side unless it's tipped. 120 triangles. */
export function tyre(g: Kit, p: V3, r = 0.43, o: { yaw?: number; pitch?: number; tint?: number } = {}) { lathe(g, "rubber", p, [[r * 0.56, -r * 0.2], [r * 0.9, -r * 0.24], [r, -r * 0.1], [r, r * 0.1], [r * 0.9, r * 0.24], [r * 0.56, r * 0.2], [r * 0.56, -r * 0.2]], { seg: 12, tint: o.tint ?? 0x6a6660, yaw: o.yaw, pitch: o.pitch }); }
/** An iron post for a ship's rope, sometimes with one still on it. */
export function bollard(g: Kit, p: V3, l: Luck) {
  const c = rgb(IRON), shiny = rgb(0x8a8a84); lathe(g, "plating", p, [[0.27, 0], [0.25, 0.05], [0.15, 0.09], [0.135, 0.32], [0.26, 0.4], [0.27, 0.46], [0.19, 0.53], [0, 0.55]], { seg: 10, tint: (_, j) => (j > 2 && j < 5 ? shiny : c) });
  if (!l.one(3)) { const t = l.pick([ROPE, ROPE, 0x4a7a9a]); lathe(g, "cloth", add(p, [0, 0.12, 0]), [[0.14, 0], [0.19, 0.035], [0.15, 0.07], [0.19, 0.105], [0.14, 0.14]], { seg: 8, tint: t, pitch: l(-0.12, 0.12) }); }
}
/** A net between four corners, a, b along the top and d, c under them: knots, floats on the head rope, and a sag. */
export function net(g: Kit, a: V3, b: V3, c: V3, d: V3, l: Luck, o: { cell?: number; sag?: number; tint?: number; corks?: number } = {}) {
  const long = Math.hypot(...sub(b, a)), tall = Math.hypot(...sub(d, a)), cell = o.cell ?? 0.34, U = Math.max(2, Math.round(long / cell)), V = Math.max(2, Math.round((tall / cell) * 1.6)), sag = o.sag ?? 0.2, tint = o.tint ?? l.pick(NETS), n = unit(cross(sub(b, a), sub(a, d))), s0 = l(0, 9);
  const P = (u: number, v: number): V3 => { const q = [0, 1, 2].map((i) => mix(mix(a[i]!, b[i]!, u), mix(d[i]!, c[i]!, u), v)) as V3; return add(add(q, [0, -sag * 4 * u * (1 - u) * (1 - v * 0.4), 0]), n, 0.09 * v * Math.sin(u * 9 + s0 + v * 2)); };
  const strand = (p: V3, q: V3, w: number, col: number) => { const e = unit(cross(n, sub(q, p))), h = w / 2; g.poly("cloth", [add(p, e, -h), add(q, e, -h), add(q, e, h), add(p, e, h)], n, [[0, 0], [0.1, 0], [0.1, 0.01], [0, 0.01]], col, false, false); };
  for (let j = 0; j < V; j++) for (let i = 0; i <= U; i++) { const off = j % 2 ? 0.5 : 0, u = (i + off) / U; if (u > 1.001) continue; for (const e of [-0.5, 0.5]) { const w = u + e / U; if (w < -0.001 || w > 1.001) continue; strand(P(u, j / V), P(w, (j + 1) / V), 0.016, tint); } }
  for (let i = 0; i < U; i++) strand(P(i / U, 0), P((i + 1) / U, 0), 0.034, ROPE); const N = o.corks ?? Math.round(long * 2); for (let i = 0; i < N; i++) { const p = P((i + 0.5) / N, 0); lathe(g, "paint", add(p, [0, -0.05, 0]), [[0, -0.01], [0.055, 0.02], [0.055, 0.08], [0, 0.11]], { seg: 6, tint: near(l, 0xe0782e, 0.15) }); }
}
/** Netting thrown down in a pile, the mesh of it lying over the folds, and a few floats still tied in. `r` is how far it reaches along x, up and along z. 290 triangles. */
export function heap(g: Kit, p: V3, r: V3, l: Luck, tint = l.pick(NETS)) {
  const N = 14, M = 4, wild = uneven(l, 0.15), yaw = l(0, 6), dark = blend(tint, 0x0c1414, 0.62), line = Array.from({ length: M + 1 }, (_, j): V2 => { const a = mix(-0.35, Math.PI / 2, j / M); return [j === M ? 0 : Math.cos(a), Math.sin(a) * r[1]]; });
  // an outline turned on a lathe, pulled out of round to fit, so the mesh can be laid on exactly the same corners
  const dent = (u: number, j: number) => { const a = u * TAU - yaw; return wild(u, j) / Math.hypot(Math.cos(a) / r[0], Math.sin(a) / r[2]); }, c = rgb(dark), at = (i: number, j: number): V3 => { const u = (((i % N) + N) % N) / N, a = u * TAU, R = line[j]![0] * dent(u, j) * 1.012, X = Math.cos(a) * R, Z = Math.sin(a) * R; return [p[0] + Math.cos(yaw) * X + Math.sin(yaw) * Z, p[1] + line[j]![1] + 0.012, p[2] - Math.sin(yaw) * X + Math.cos(yaw) * Z]; };
  lathe(g, "cloth", p, line, { seg: N, yaw, dent, tint: (u, j) => { const f = 0.7 + 0.6 * wild(u * 3.7, j + 9) - 0.3; return [c[0] * f, c[1] * f, c[2] * f]; } });
  const strand = (a: V3, b: V3, w: number, col: number) => { const n = unit([(a[0] + b[0]) / 2 - p[0], r[1] * 0.9, (a[2] + b[2]) / 2 - p[2]]), e = unit(cross(n, sub(b, a))); g.poly("cloth", [add(a, e, -w), add(b, e, -w), add(b, e, w), add(a, e, w)], n, [[0, 0], [0.1, 0], [0.1, 0.01], [0, 0.01]], col, false, false); };
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { strand(at(i, j), at(i + 1, j + 1), 0.011, blend(tint, 0xffffff, 0.12)); if (j < M - 1) strand(at(i + 1, j), at(i, j + 1), 0.011, tint); } for (let i = 0; i < 5; i++) strand(at(i + 2, 3 - (i >> 1)), at(i + 3, 3 - ((i + 1) >> 1)), 0.02, ROPE);
  for (let i = 0; i < 4; i++) { const q = at(Math.floor(l(0, N)), 1 + (i % 3)); float(g, [q[0], q[1] + 0.03, q[2]], 0.085, l.pick([0xe8782a, 0xf0c83a, 0xf0ece0]), l); }
}
/** A cod that was swimming this morning, lying on its side with its nose along `yaw`. 66 triangles. */
export function wetCod(g: Kit, p: V3, yaw: number, l: Luck, s = 1) {
  const { put } = turned(p, yaw), back = rgb(l.pick([0x6a6a48, 0x746c4c, 0x5a6250])), belly = rgb(0xe8e6da), L = 0.62 * s, R = 0.085 * s;
  lathe(g, "enamel", add(p, [0, R * 0.62, 0]), [[0, 0], [R * 0.62, L * 0.07], [R, L * 0.27], [R * 0.78, L * 0.55], [R * 0.24, L * 0.88], [0, L * 0.92]], { seg: 7, yaw, pitch: Math.PI / 2, tint: (u) => { const t = Math.min(1, Math.max(0, 0.5 + Math.cos(u * TAU) * 1.2)); return [0, 1, 2].map((i) => mix(belly[i]!, back[i]!, t)) as V3; }, dent: (u) => 1 / Math.hypot(Math.cos(u * TAU), Math.sin(u * TAU) / 0.62) });
  const y = R * 0.6, fin = (pts: V2[], tint: number) => flat(g, "cloth", pts.map(([x, z]) => put([x * s, y, z * s])), tint, false); fin([[0.02, 0.52], [0.1, 0.66], [0, 0.62], [-0.1, 0.66], [-0.02, 0.52]], 0x6a6448); fin([[R / s - 0.02, 0.14], [0.13, 0.26], [0.05, 0.32]], 0x6a6448); fin([[0.05, 0.34], [0.1, 0.42], [0.03, 0.46]], 0x6a6448);
}
/** A plastic fish box, open on top: ice, and some of the catch. `full` 0 is an empty one. */
export function fishBox(g: Kit, p: V3, yaw: number, l: Luck, o0: { w?: number; h?: number; d?: number; tint?: number; full?: number; brine?: boolean; /** another box stands on it, so nobody sees in */ under?: boolean } = {}) {
  const { put } = turned(p, yaw), w = (o0.w ?? 0.82) / 2, d = (o0.d ?? 0.5) / 2, h = o0.h ?? 0.27, t = 0.035, tint = o0.tint ?? near(l, l.pick([0x3f7fb0, 0xe8e4da, 0xd8692e, 0x3f7fb0]), 0.08), deep = (o0.full ?? 1) ? h * 0.78 : 0.04, B = 0.93, dark = blend(tint, 0x101010, 0.3), C = [[-1, 1], [1, 1], [1, -1], [-1, -1]] as V2[];
  C.forEach(([x, z], i) => { const [X, Z] = C[(i + 1) % 4]!, o = (a: number, b: number, y: number, k: number, e = 0): V3 => put([a * (w * k - e), y, b * (d * k - e)]); quad(g, "enamel", o(x, z, 0, B), o(X, Z, 0, B), o(X, Z, h, 1), o(x, z, h, 1), tint); if (o0.under) return; quad(g, "enamel", o(x, z, h, 1), o(X, Z, h, 1), o(X, Z, h, 1, t), o(x, z, h, 1, t), blend(tint, 0xffffff, 0.25)); quad(g, "enamel", o(X, Z, deep, 1, t), o(x, z, deep, 1, t), o(x, z, h, 1, t), o(X, Z, h, 1, t), dark); });
  if (!o0.under) {
    const lie = C.map(([x, z]): V3 => put([x * (w - t), deep, z * (d - t)])) as [V3, V3, V3, V3]; quad(g, o0.brine ? "pane" : "enamel", ...lie, o0.brine ? 0xb8c8c0 : (o0.full ?? 1) ? 0xf4faff : dark);
  }
  for (const e of [-1, 1]) { const x = e * (w * 0.985), y = h * 0.72, q = [put([x, y, -0.09]), put([x, y, 0.09]), put([x, y + 0.045, 0.09]), put([x, y + 0.045, -0.09])] as [V3, V3, V3, V3]; if (e > 0) q.reverse(); quad(g, "rubber", ...q, 0x333333); }
  for (let i = 0; i < (o0.under ? 0 : Math.round((o0.full ?? 1) * 3)); i++) wetCod(g, put([-w * 0.62 + l(0, 0.06), deep - 0.02, (i - 1) * d * 0.5]), yaw + Math.PI / 2 + l(-0.12, 0.12), l, l(0.86, 1));
}
/** Boxes stacked a little crooked, the top one with something in it. */
export function boxes(g: Kit, p: V3, yaw: number, n: number, l: Luck, full = 1) { for (let i = 0; i < n; i++) fishBox(g, add(p, [l(-0.03, 0.03), i * 0.255, l(-0.03, 0.03)]), yaw + l(-0.07, 0.07), l, { full, under: i < n - 1 }); }
/** Oilskins on a peg against a wall that looks along `yaw`, with the boots under them. `p` is the peg. */
export function oilskin(g: Kit, p: V3, yaw: number, l: Luck, floor?: number) {
  const { put } = turned(p, yaw), tint = l.pick([0xe8b428, 0xe8b428, 0xd8702a, 0x3f5a4a]), dark = blend(tint, 0x30200a, 0.35), q = l(0.94, 1.06); stick(g, "wood", put([0, 0.02, 0]), put([0, 0.05, 0.12]), 0.03, 0.03, 0x8a6a48);
  const body: V2[] = [[0.07, 0], [0.24, -0.1], [0.27, -0.5], [0.33 * q, -1.02], [-0.33 * q, -1.02], [-0.27, -0.5], [-0.24, -0.1], [-0.07, 0]]; const mid = (y: number) => 0.09 + 0.07 * Math.min(1, -y * 2);
  for (let i = 0; i < 3; i++) { const [a, b] = [body[i]!, body[i + 1]!]; for (const e of [-1, 1]) { const f = [put([0, a[1], mid(a[1])]), put([0, b[1], mid(b[1])]), put([e * b[0], b[1], 0.03]), put([e * a[0], a[1], 0.03])] as [V3, V3, V3, V3]; if (e > 0) f.reverse(); quad(g, "paint", ...f.reverse() as [V3, V3, V3, V3], e > 0 ? tint : blend(tint, 0x30200a, 0.1)); } }
  for (const e of [-1, 1]) { const s = [put([e * 0.24, -0.1, 0.05]), put([e * 0.4, -0.34, 0.07]), put([e * 0.42, -0.72, 0.08]), put([e * 0.29, -0.74, 0.08]), put([e * 0.26, -0.36, 0.09])]; for (const f of [[s[0]!, s[1]!, s[4]!], [s[1]!, s[2]!, s[3]!, s[4]!]]) flat(g, "paint", e > 0 ? f.reverse() : f, blend(tint, 0x30200a, 0.18), false); } for (let i = 0; i < 4; i++) lathe(g, "paint", put([0.02, -0.16 - i * 0.2, mid(-0.16 - i * 0.2) + 0.004]), [[0.018, 0], [0, 0.008]], { seg: 5, yaw, pitch: Math.PI / 2, tint: dark });
  if (floor !== undefined) for (const e of [-1, 1]) boot(g, [put([e * 0.1, 0, 0.2])[0], floor, put([e * 0.1, 0, 0.2])[2]], yaw + l(-0.3, 0.3));
}
/** One rubber boot. 40 triangles. */
export function boot(g: Kit, p: V3, yaw: number, over = false) { const tint = 0x3a5a44, r = turned(p, yaw, over ? Math.PI / 2 : 0); lathe(g, "rubber", over ? add(p, [0, 0.07, 0]) : p, [[0.062, 0], [0.058, 0.12], [0.07, 0.34], [0.058, 0.34], [0, 0.2]], { seg: 7, yaw, pitch: over ? Math.PI / 2 : 0, tint: (_, j) => (j > 2 ? [0.02, 0.02, 0.02] : rgb(blend(tint, 0xffffff, j === 2 ? 0.25 : 0.06))) }); if (!over) lump(g, "rubber", r.put([0, 0.02, 0.09]), [0.052, 0.06, 0.11], tint, { seg: 7, rows: 2, yaw }); }
/** A dial scale hung from a beam, with its pan. `p` is the hook. */
export function scale(g: Kit, p: V3, yaw: number) { hung(g, p, () => {
  const { put } = turned(p, yaw); stick(g, "zinc", p, add(p, [0, -0.5, 0]), 0.02, 0.02, 0x9a9a94); const m = add(p, [0, -0.66, 0]); lathe(g, "enamel", add(m, sub(put([0, 0, -0.05]), p)), [[0, 0], [0.17, 0], [0.17, 0.1], [0.15, 0.115], [0, 0.105]], { seg: 14, yaw, pitch: Math.PI / 2, tint: (_, j) => (j > 3 ? [0.9, 0.88, 0.8] : j > 2 ? [0.05, 0.05, 0.05] : [0.5, 0.06, 0.04]) });
  stick(g, "rubber", put([0, -0.66, 0.064]), put([0.06, -0.57, 0.064]), 0.014, 0.004, 0xd03020); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; stick(g, "rubber", put([Math.cos(a) * 0.115, -0.66 + Math.sin(a) * 0.115, 0.062]), put([Math.cos(a) * 0.14, -0.66 + Math.sin(a) * 0.14, 0.062]), 0.01, 0.003, 0x222222); }
  for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; stick(g, "zinc", add(m, [0, -0.16, 0]), add(m, [Math.cos(a) * 0.24, -0.62, Math.sin(a) * 0.24]), 0.01, 0.01, 0x9a9a94); } lathe(g, "enamel", add(m, [0, -0.7, 0]), [[0, 0], [0.18, 0.02], [0.27, 0.1], [0.25, 0.1], [0.16, 0.035], [0, 0.03]], { seg: 12, tint: 0xd8dcdc });
}, { light: true, weight: 0.3, twist: 2 });
}
/** A bundle of dried fish roped up to go: tails out at both ends. `p` is the middle of its underside, `r` half its size. */
export function bale(g: Kit, p: V3, r: V3, yaw: number, l: Luck) {
  const { put } = turned(p, yaw), rows = 4; for (let j = 0; j < rows; j++) { const y = (j / rows) * r[1] * 2, h = (r[1] * 2) / rows, w = r[0] * (0.9 + 0.12 * Math.sin(((j + 0.5) / rows) * Math.PI)), tint = near(l, l.pick([0xb8a478, 0xa08c60, 0xc8b88c, 0x8c7a54]), 0.08); g.box("cloth", ...put([l(-0.03, 0.03), y, l(-0.02, 0.02)]), w * 2, h * 0.9, r[2] * 2 * l(0.86, 1), { yaw: yaw + l(-0.07, 0.07), tint, solid: false, bevel: 0 }); for (const e of [-1, 1]) for (let i = 0; i < 5; i++) { const z = (-0.8 + i * 0.4) * r[2] + l(-0.04, 0.04), m = y + h / 2; flat(g, "cloth", [put([e * w, m, z]), put([e * (w + l(0.1, 0.17)), m + l(-0.04, 0.03), z - 0.07]), put([e * (w + l(0.1, 0.17)), m + l(-0.04, 0.03), z + 0.07])], blend(tint, 0x6a5030, 0.25), false); } }
  for (const x of [-0.5, 0.5]) { const X = x * r[0], q = r[2] + 0.02, t = r[1] * 2 + 0.01; for (const [A, B] of [[[X, 0, q], [X, t, q]], [[X, t, q], [X, t, -q]], [[X, t, -q], [X, 0, -q]], [[X, 0, -q], [X, 0, q]]] as [V3, V3][]) stick(g, "cloth", put(A), put(B), 0.035, 0.035, 0x7a6a48); }
}
/** Four ropes from the corners of a load to the hook above it. */
export function sling(g: Kit, p: V3, r: V3, hook: V3) { for (const x of [-0.5, 0.5]) for (const z of [-1, 1]) stick(g, "cloth", [p[0] + x * r[0], p[1] + r[1] * 2, p[2] + z * r[2]], hook, 0.03, 0.03, 0x7a6a48); lathe(g, "plating", add(hook, [0, -0.02, 0]), [[0, 0], [0.07, 0.05], [0.05, 0.2], [0, 0.24]], { seg: 7, tint: IRON }); }
/** A lifebelt on a wall. `p` is its middle. 120 triangles. */
export function lifebelt(g: Kit, p: V3, yaw: number) { const c = rgb(0xf0ece0), d = rgb(0xd8402c); lathe(g, "paint", p, [[0.2, 0.0], [0.23, 0.07], [0.3, 0.1], [0.36, 0.06], [0.37, 0]], { seg: 12, yaw, pitch: Math.PI / 2, roll: 0, tint: (u) => (Math.floor(u * 12 + 0.01) % 3 === 0 ? d : c) }); }
/** A round window in a brass ring, on something that faces `yaw`. */
export function porthole(g: Kit, p: V3, yaw: number, r = 0.2, tint = 0xb8924a) { lathe(g, "paint", p, [[r * 1.25, 0], [r * 1.2, 0.05], [r, 0.055], [r * 0.95, 0.02]], { seg: 12, yaw, pitch: Math.PI / 2, tint }); lathe(g, "pane", p, [[r * 0.98, 0.02], [0, 0.021]], { seg: 12, yaw, pitch: Math.PI / 2, tint: 0xffffff }); for (let i = 0; i < 4; i++) { const a = (i / 4 + 0.125) * TAU, { put } = turned(p, yaw); lathe(g, "paint", put([Math.cos(a) * r * 1.12, Math.sin(a) * r * 1.12, 0.05]), [[0.022, 0], [0, 0.016]], { seg: 5, yaw, pitch: Math.PI / 2, tint: blend(tint, 0, 0.35) }); } }

// ---------------------------------------------------------------- furniture

/** Where fish get split: a zinc top on trestles, somebody halfway through the job, 2.4 by 0.9. */
export function splittingTable(k: Kit, x: number, y: number, z: number, yaw: number) {
  place(k, { x, y, z, yaw }, () => {
    unseen(k, () => k.box("wood", 0, 0, 0, 2.4, 0.9, 0.9, { bevel: 0 }));
    seen(k, (g) => {
      const l = luck([0, 0, 0], 51), p = { solid: false, bevel: 0 } as const; g.box("enamel", 0, 0.84, 0, 2.4, 0.06, 0.9, { ...p, bevel: 0.012, tint: 0xb4bcbc }); for (const e of [-1, 1]) { g.box("wood", e * 1.0, 0.72, 0, 0.1, 0.12, 0.84, { ...p, tint: 0xa08058 }); for (const f of [-1, 1]) stick(g, "wood", [e * 1.0, 0.76, f * 0.26], [e * 1.0, 0, f * 0.4], 0.09, 0.09, 0xa08058); } stick(g, "wood", [-1, 0.28, 0], [1, 0.28, 0], 0.1, 0.05, 0x8a6c4a);
      g.box("woodLight", -0.35, 0.9, 0.08, 0.72, 0.035, 0.46, { ...p, tint: 0xe8d8b8 }); wetCod(g, [-0.62, 0.93, 0.08], Math.PI / 2 + 0.1, l); for (let i = 0; i < 3; i++) wetCod(g, [0.28 + i * 0.2, 0.9 + (i % 2) * 0.01, -0.3], l(-0.15, 0.15), l, l(0.9, 1.05));
      stick(g, "zinc", [0.06, 0.945, 0.25], [0.3, 0.945, 0.3], 0.035, 0.006, 0xf0f4f4); stick(g, "wood", [0.3, 0.952, 0.3], [0.43, 0.952, 0.33], 0.028, 0.022, 0x5a3a24); fishBox(g, [-0.95, 0.9, 0], Math.PI / 2, l, { w: 0.6, d: 0.36, h: 0.18, full: 0, tint: 0xe8e4da });
    });
  });
}
/** A big tub of brine, or of ice, 1.2 by 1. */
export function tub(k: Kit, x: number, y: number, z: number, yaw: number, brine = true) { place(k, { x, y, z, yaw }, () => { unseen(k, () => k.box("wood", 0, 0, 0, 1.2, 0.8, 1, { bevel: 0 })); seen(k, (g) => { const l = luck([0, 0, 0], 52); for (const e of [-0.4, 0.4]) g.box("rubber", e, 0, 0, 0.2, 0.1, 0.94, { solid: false, bevel: 0, tint: 0x555555 }); fishBox(g, [0, 0.09, 0], 0, l, { w: 1.2, d: 1, h: 0.71, tint: near(l, 0x8fa8a8, 0.05), brine, full: 0.7 }); }); }); }
/** Stacks of fish boxes on a pallet's worth of floor, 1.7 by 0.55: how many high each is. */
export function boxStacks(k: Kit, x: number, y: number, z: number, yaw: number, high: readonly [number, number]) { place(k, { x, y, z, yaw }, () => { unseen(k, () => { high.forEach((n, i) => k.box("wood", i ? 0.44 : -0.44, 0, 0, 0.84, n * 0.255, 0.52, { bevel: 0 })); }); seen(k, (g) => high.forEach((n, i) => boxes(g, [i ? 0.44 : -0.44, 0, 0], 0, n, luck([i, 0, 0], 53), i ? 1 : 0))); }); }
/** Dried fish, baled and stacked, 1.9 by 0.8 by 1.1. */
export function bales(k: Kit, x: number, y: number, z: number, yaw: number) { place(k, { x, y, z, yaw }, () => { unseen(k, () => k.box("cloth", 0, 0, 0, 1.9, 1.05, 0.8, { bevel: 0 })); seen(k, (g) => { const l = luck([0, 0, 0], 54); for (const [X, Y] of [[-0.48, 0], [0.48, 0], [0.05, 0.53]] as const) bale(g, [X, Y, 0], [0.36, 0.26, 0.38], l(-0.05, 0.05), l); }); }); }
/** A boat upside down on trestles, half of her in her new paint. 3.6 long, 1.4 wide. */
export function boatOnTrestles(k: Kit, x: number, y: number, z: number, yaw: number, tint: number) {
  place(k, { x, y, z, yaw }, () => {
    unseen(k, () => k.box("wood", 0, 0.3, 0, 1.3, 0.85, 3.4, { bevel: 0 })); seen(k, (g) => {
      const at: [number, number, number][] = [[-1.75, 0.5, 0.4], [-1.1, 0.68, 0.47], [0, 0.72, 0.5], [0.9, 0.6, 0.48], [1.5, 0.3, 0.4], [1.8, 0.03, 0.22]], ring = ([Z, w, h]: [number, number, number]): V3[] => ([[1, 0], [0.93, 0.45], [0.62, 0.85], [0, 1], [-0.62, 0.85], [-0.93, 0.45], [-1, 0]] as V2[]).map(([a, b]): V3 => [a * w, 0.68 + b * h, Z]);
      const R = at.map(ring); for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < 6; j++) { const q = [R[i]![j]!, R[i]![j + 1]!, R[i + 1]![j + 1]!, R[i + 1]![j]!].reverse() as [V3, V3, V3, V3]; flat(g, "siding", q, i > 2 || (i === 2 && j < 3) ? 0x9a8a70 : tint, false); }
      flat(g, "siding", [...R[0]!], tint, false); stick(g, "wood", [0, 1.2, -1.76], [0, 1.18, 1.5], 0.06, 0.07, 0xb09070); for (const e of [-1, 1]) stick(g, "wood", [e * 0.71, 0.72, -1.3], [e * 0.66, 0.72, 0.9], 0.05, 0.06, 0xd8c8a8);
      for (const Z of [-1.1, 0.8]) { g.box("wood", 0, 0.6, Z, 1.5, 0.08, 0.1, { solid: false, bevel: 0, tint: 0xa08058 }); for (const e of [-1, 1]) for (const f of [-1, 1]) stick(g, "wood", [e * 0.6, 0.62, Z], [e * 0.7, 0, Z + f * 0.24], 0.06, 0.06, 0x8a6c4a); }
      for (const [X, Z, c] of [[0.95, -0.3, tint], [1.05, 0.02, 0xf0ece0]] as const) { lathe(g, "zinc", [X, 0, Z], [[0.09, 0], [0.09, 0.2], [0.08, 0.2], [0.08, 0.17], [0, 0.17]], { seg: 9, tint: (_, j) => (j > 2 ? rgb(c) : [0.55, 0.56, 0.56]) }); } stick(g, "wood", [0.86, 0.19, -0.3], [1.1, 0.24, -0.26], 0.03, 0.012, 0xc8a070);
    });
  });
}
/** A stone for somebody, cut to one of the usual shapes, where a plain block stands for walking into. The rock is laid on it flat from each side, or it swirls round the middle of the face. */
export function grave(k: Kit, p: V3, i: number, was: () => void) {
  instead(k, was, (g) => {
    const l = luck(p, 56), b = batch(g, "greyRock"), from = b.pos.length / 3; for (let j = 0; j < 1 + ((i * 5) % 7); j++) g.rand(); gravestone(g, p, l(-0.06, 0.06), (["round", "cross", "round", "round", "round", "cross", "round", "obelisk", "round"] as const)[i % 9]!, l.pick([0xd8d4cc, 0xb8b8b0, 0xc4c8b8]));
    for (let v = from; v < b.pos.length / 3; v++) { const [x, y, z] = b.pos.slice(v * 3, v * 3 + 3) as V3, [a, c, d] = b.nor.slice(v * 3, v * 3 + 3).map(Math.abs) as V3; [b.uv[v * 2], b.uv[v * 2 + 1]] = d >= a && d >= c ? [x / 2.4, y / 2.4] : a > c ? [z / 2.4, y / 2.4] : [x / 2.4, z / 2.4]; }
  });
}
/** A concrete barrier in red and white, 1.6 long, along x. */
export function barrier(g: Kit, p: V3) {
  const prof: V2[] = [[0.3, 0], [0.3, 0.14], [0.17, 0.36], [0.1, 0.95]], N = 4, X = (i: number) => p[0] - 0.8 + (i / N) * 1.6; for (let i = 0; i < N; i++) { const c = i % 2 ? 0xf0ece0 : 0xd8402c; for (const e of [-1, 1]) for (let j = 0; j < 3; j++) { const [a, b] = [prof[j]!, prof[j + 1]!], f = [[X(i), p[1] + a[1], p[2] + e * a[0]], [X(i + 1), p[1] + a[1], p[2] + e * a[0]], [X(i + 1), p[1] + b[1], p[2] + e * b[0]], [X(i), p[1] + b[1], p[2] + e * b[0]]] as [V3, V3, V3, V3]; if (e < 0) f.reverse(); quad(g, "paint", ...f, c); } quad(g, "paint", [X(i), p[1] + 0.95, p[2] + 0.1], [X(i + 1), p[1] + 0.95, p[2] + 0.1], [X(i + 1), p[1] + 0.95, p[2] - 0.1], [X(i), p[1] + 0.95, p[2] - 0.1], c); }
  for (const e of [-1, 1]) for (let j = 0; j < 3; j++) { const [a, b] = [prof[j]!, prof[j + 1]!], x = p[0] + e * 0.8, f = [[x, p[1] + a[1], p[2] + a[0]], [x, p[1] + a[1], p[2] - a[0]], [x, p[1] + b[1], p[2] - b[0]], [x, p[1] + b[1], p[2] + b[0]]] as [V3, V3, V3, V3]; if (e < 0) f.reverse(); quad(g, "paint", ...f, e < 0 ? 0xd8402c : 0xf0ece0); }
}
/** Words painted on something, letters `high`, from the middle, facing `yaw`. */
export const painted = (g: Kit, text: string, p: V3, yaw: number, high: number, tint: number, l?: Luck) => write(g, text, p, [Math.cos(yaw), 0, -Math.sin(yaw)], [0, 1, 0], high, tint, { l, middle: true, thick: high * 0.17 });
