import type { Kit } from "../../kit";
import { paint, type Paint, type V2, type V3 } from "../../parts/forms";
import { aglow, blend, near, own, uneven, type Luck } from "../../parts/hand";
import { noise, skin, stick } from "../../parts/mesh";
import { write } from "../../parts/odds";
import { arched, chunk, cut, E, face, N, S, spin, TOP, UNDER, W, warp } from "./stone";

/* What the monks left, and what people have brought since. All of it is only drawn. */

export const OAK = 0xa08468, IRON = 0x34302e;
const TAU = Math.PI * 2;

/** A pier of the nave: a round shaft with four thinner ones against it, on a moulded foot, under a moulded capital. The foot stands on a plinth 0.32 high. */
export function pier(g: Kit, x: number, z: number, m: Paint, trim: Paint, l: Luck) {
  const t = near(l, m.tint, 0.05), rows = [0.46, 0.98, 1.5, 2.02, 2.54], tone = rows.map(() => near(l, t, 0.07)); cut(g, trim.surf, [x, 0, z, 1.7, 0.27, 1.7], { tint: near(l, trim.tint, 0.05), skip: UNDER, off: [l(0, 5), l(0, 5)] });
  spin(g, trim, [x, 0, z], [[0.99, 0.27], [0.98, 0.34], [0.88, 0.37], [0.86, 0.42], [0.8, 0.47], [0.62, 0.49]], { seg: 18 });
  spin(g, m, [x, 0, z], rows.map((y): V2 => [0.612, y]), { seg: 18, tints: (j) => tone[j]!, off: l(0, 5) });
  for (const [a, b] of [[0.62, 0], [-0.62, 0], [0, 0.62], [0, -0.62]] as const) spin(g, trim, [x + a, 0, z + b], [[0.15, 0.46], [0.15, 2.54]], { seg: 9, off: l(0, 5) });
  spin(g, trim, [x, 0, z], [[0.62, 2.5], [0.8, 2.53], [0.83, 2.57], [0.8, 2.62], [0.75, 2.64], [0.79, 2.76], [0.9, 2.87], [0.965, 2.89], [0.965, 3.0]], { seg: 20 });
}
/** A square pier of the cloister with its corners taken off, on a foot and under a leafy block of a capital. */
export function cloisterPier(g: Kit, x: number, z: number, T: number, H: number, m: Paint, trim: Paint, l: Luck) {
  const r = T * 0.43, w = T * 0.65; cut(g, trim.surf, [x, 0, z, w * 2, 0.12, w * 2], { tint: trim.tint, skip: UNDER, off: [l(0, 5), l(0, 5)] });
  spin(g, trim, [x, 0, z], [[w - 0.02, 0.12], [w - 0.02, 0.17], [r + 0.02, 0.21], [r + 0.02, 0.24], [r, 0.26]], { corner: 0.05 }); spin(g, { ...m, tint: near(l, m.tint, 0.06) }, [x, 0, z], [[r, 0.26], [r, H - 0.27]], { corner: 0.05, off: l(0, 5) });
  spin(g, trim, [x, 0, z], [[r, H - 0.3], [r + 0.035, H - 0.28], [r + 0.035, H - 0.25], [r + 0.005, H - 0.235], [r + 0.02, H - 0.14], [T * 0.6, H - 0.06], [T * 0.6, H + 0.02]], { corner: 0.05 });
}
/** One drum of a fallen column, lying down. There's a socket in its end where they lifted it. */
export function drum(g: Kit, m: Paint, at: V3, yaw: number, r: number, long: number, l: Luck, ends: [boolean, boolean]) {
  const tilt = { yaw, pitch: Math.PI / 2, seg: 18, off: l(0, 5) } as const, dent = uneven(l, 0.012), e = 0.03; spin(g, { ...m, tint: near(l, m.tint, 0.06) }, at, [[r - e, 0], [r, e], [r, long - e], [r - e, long]], { ...tilt, dent });
  const d: V2 = [Math.sin(yaw), Math.cos(yaw)], turn = l(0, 6); for (const end of [0, 1] as const) { if (!ends[end]) continue; const c: V3 = [at[0] + d[0] * end * long, at[1], at[2] + d[1] * end * long], out: V3 = [d[0] * (end * 2 - 1), 0, d[1] * (end * 2 - 1)], P = (u: number, v: number, o = 0): V3 => [c[0] + d[1] * u + out[0] * o, c[1] + v, c[2] - d[0] * u + out[2] * o], ring = Array.from({ length: 18 }, (_, i): V2 => { const a = (i / 18) * TAU, q = (r - e) * dent(((end ? i : i) % 18) / 18, end ? 3 : 0); return [Math.cos(a) * q, Math.sin(a) * q]; }), o: V2 = [l(0, 5), l(0, 5)]; face(g, m, ring.map(([u, v]) => P(u, v)), out, ring.map(([u, v]): V2 => [u + o[0], v + o[1]])); const s = [[-0.09, -0.05], [0.09, -0.05], [0.09, 0.05], [-0.09, 0.05]].map(([u, v]): V2 => [u! * Math.cos(turn) - v! * Math.sin(turn), u! * Math.sin(turn) + v! * Math.cos(turn)]); face(g, paint("limewash", 0x3a3028), s.map(([u, v]) => P(u, v, 0.004)), out, s); }
}

/** A headstone facing +z, standing on 0,0,0: `w` half its width and `h` to where its head begins. */
export function headstone(g: Kit, m: Paint, w: number, h: number, l: Luck, text: string, year: string) {
  const t = 0.075, kind = Math.floor(l(0, 4)), n = 8, head: V2[] = kind === 1 ? [[w, h + 0.02], [w * 0.72, h + 0.04], ...arc(w * 0.72, h + 0.04, n)] : kind === 2 ? [[w, h], [w * 0.86, h + w * 0.42], [w * 0.5, h + w * 0.78], [0, h + w * 1.05], [-w * 0.5, h + w * 0.78], [-w * 0.86, h + w * 0.42], [-w, h]] : kind === 3 ? [[w, h + w * 0.3], [w * 0.5, h + w * 0.36], [w * 0.34, h + w * 0.62], [0, h + w * 0.76], [-w * 0.34, h + w * 0.62], [-w * 0.5, h + w * 0.36], [-w, h + w * 0.3]] : arc(w, h, n);
  const line: V2[] = [[-w, 0.12], [w, 0.12], ...head], e = 0.022, mid: V2 = [0, h * 0.62], shrink = (by: number) => line.map(([x, y]): V2 => { const d = Math.hypot(x - mid[0], y - mid[1]); return [x - ((x - mid[0]) / d) * by, y - ((y - mid[1]) / d) * by]; }), inn = shrink(e), rim = shrink(0.065), o: V2 = [l(0, 5), l(0, 5)], uv = (q: V2[]) => q.map(([x, y]): V2 => [x + o[0], y + o[1]]), P = (q: V2, z: number): V3 => [q[0], q[1], z], c = line.length, dark = { ...m, tint: near(l, 0xd8ccb8, 0.05) };
  // a raised border round a face that was cut back for the words
  for (let i = 0; i < c; i++) { const j = (i + 1) % c; if (i === 0) continue; const a = line[i]!, b = line[j]!, out: V3 = [(a[0] + b[0]) / 2 - mid[0], (a[1] + b[1]) / 2 - mid[1], 0], q = (x: V2[], z: number[]) => x.map((p, u) => P(p, z[u]!)); face(g, m, q([a, b, b, a], [-t, -t, t - e, t - e]), out, [[0, a[1]], [0, b[1]], [0.13, b[1]], [0.13, a[1]]]); face(g, m, q([a, b, inn[j]!, inn[i]!], [t - e, t - e, t, t]), [out[0], out[1], 1], uv([a, b, inn[j]!, inn[i]!])); face(g, m, q([inn[i]!, inn[j]!, rim[j]!, rim[i]!], [t, t, t - 0.012, t - 0.012]), [0, 0, 1], uv([inn[i]!, inn[j]!, rim[j]!, rim[i]!])); }
  const words = rim.map((q, i): V2 => (i < 2 ? [q[0], 0.12] : q)); /* filled in from the middle of its foot, which sees every corner of a stone with shoulders */ const fill = (q: V2[]): V2[] => [[0, 0.12], ...q.slice(1), q[0]!], front = fill(words), rear = fill(line); face(g, dark, front.map((q) => P(q, t - 0.012)), [0, 0, 1], uv(front)); face(g, m, rear.map((q) => P(q, -t)), [0, 0, -1], uv(rear)); cut(g, m.surf, [0, 0, 0, w * 2 + 0.2, 0.2, 0.36], { tint: m.tint, skip: UNDER, off: o, rough: 0.012, l });
  const ink = 0x4a4238, up: V3 = [0, 1, 0], z = t - 0.008; write(g, text, [0, h * 0.86, z], [1, 0, 0], up, Math.min(0.095, (w * 1.5) / (text.length * 0.71)), ink, { middle: true }); cut(g, "limewash", [0, h * 0.7, z, w * 0.8, 0.008, 0.004], { tint: ink, skip: N | E | W | TOP | UNDER }); write(g, year, [0, h * 0.58, z], [1, 0, 0], up, 0.06, ink, { middle: true });
}
const arc = (w: number, h: number, n: number): V2[] => Array.from({ length: n + 1 }, (_, i): V2 => { const a = (i / n) * Math.PI; return [Math.cos(a) * w, h + Math.sin(a) * w * 0.8]; });
/** A stone cross with a ring behind its arms, standing on two steps. */
export function ringCross(g: Kit, m: Paint, l: Luck) {
  const o = (): V2 => [l(0, 5), l(0, 5)]; cut(g, m.surf, [0, 0, 0, 0.7, 0.17, 0.5], { tint: m.tint, skip: UNDER, off: o(), rough: 0.012, l }); cut(g, m.surf, [0, 0.17, 0, 0.5, 0.13, 0.36], { tint: near(l, m.tint, 0.05), skip: UNDER, off: o() });
  const box = (at: V3, s: V3) => g.box(m.surf, ...at, ...s, { tint: m.tint, solid: false, bevel: 0.025 }); box([0, 0.28, 0], [0.18, 1.25, 0.14]); for (const e of [-1, 1]) box([e * 0.225, 1.02, 0], [0.27, 0.18, 0.138]);
  const pts = Array.from({ length: 17 }, (_, i): V2 => { const a = Math.PI - (i / 16) * TAU; return [Math.cos(a) * 0.23, 1.11 + Math.sin(a) * 0.23]; }); arched(g, [m], "x", 0, 0.045, pts, 0.028, 0.028, 0, true); spin(g, m, [0, 1.11, 0.068], [[0.055, 0], [0.045, 0.03], [0, 0.04]], { seg: 8, pitch: Math.PI / 2 });
}

/** A straw bale round 0,0 in its own place, tied twice. 60 triangles. */
export function bale(g: Kit, at: V3, yaw: number, size: V3, l: Luck) {
  own(g, l, () => warp(g, 0.035, 0.3, () => g.box("thatch", ...at, ...size, { yaw, tint: 0xf0dca0, solid: false, bevel: 0.055 })), 0.1); const c = Math.cos(yaw), s = Math.sin(yaw), [w, h, d] = size;
  for (const e of [-0.21, 0.21]) { const x = at[0] + c * e, z = at[2] - s * e; for (const [y, high, deep, skip] of [[at[1] + h + 0.004, 0.012, d - 0.06, E | W | UNDER | N | S], [at[1] + 0.02, h - 0.03, d + 0.034, E | W | TOP | UNDER]] as const) cut(g, "wood", [x, y, z, 0.022, high, deep], { yaw, tint: 0x7a5a30, skip }); }
  // loose ends
  for (let i = 0; i < 5; i++) { const u = l(-0.5, 0.5) * w, v = l.pick([-1, 1]) * (d / 2 + 0.02), a: V3 = [at[0] + c * u + s * v, at[1] + l(0.02, h), at[2] - s * u + c * v]; stick(g, "thatch", a, [a[0] + l(-0.14, 0.14), a[1] + l(-0.12, 0.1), a[2] + l(-0.14, 0.14)], 0.014, 0.008, 0xffecb0); }
}

/** An oak cask on its end, 0.9 high unless it's told to be another size. 190 triangles. */
export function cask(g: Kit, at: V3, r: number, h: number, l: Luck) {
  const tint = near(l, 0xb08c68, 0.1), p = (t: number): V2 => [r * (0.82 + 0.18 * Math.sin(Math.PI * t)), h * t]; spin(g, paint("wood", tint), at, [0, 0.14, 0.32, 0.68, 0.86, 1].map(p), { seg: 14, yaw: l(0, 6), off: l(0, 3) });
  const top = Array.from({ length: 14 }, (_, i): V2 => { const a = (i / 14) * TAU; return [Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8]; }); face(g, paint("wood", near(l, 0x8a6c50, 0.1)), top.map(([x, z]): V3 => [at[0] + x, at[1] + h - 0.035, at[2] + z]), [0, 1, 0], top.map(([x, z]): V2 => [x, z])); spin(g, paint("wood", tint), at, [[r * 0.82, h], [r * 0.77, h], [r * 0.77, h - 0.035]], { seg: 14 });
  for (const t of [0.07, 0.27, 0.73, 0.93]) { const [q, y] = p(t); spin(g, paint("rust", 0x6a5a50), at, [[q + 0.004, y - 0.024], [q + 0.012, y + 0.02]], { seg: 14 }); }
}
/** A plain oak chair with a rush seat, facing +z. */
export function chair(g: Kit, at: V3, yaw: number, l: Luck) {
  const c = Math.cos(yaw), s = Math.sin(yaw), tint = near(l, OAK, 0.1), put = (x: number, y: number, z: number, w: number, h: number, d: number, skip = 0, surf: "wood" | "thatch" = "wood", t = tint) => cut(g, surf, [at[0] + c * x + s * z, at[1] + y, at[2] - s * x + c * z, w, h, d], { yaw, tint: t, skip, off: [x * 3 + at[0], z * 2] });
  for (const e of [-1, 1]) { put(e * 0.2, 0, 0.19, 0.045, 0.43, 0.045, TOP | UNDER); put(e * 0.2, 0, -0.19, 0.045, 0.96, 0.045, UNDER); put(e * 0.2, 0.18, 0, 0.026, 0.035, 0.34, N | S); } put(0, 0.42, 0, 0.45, 0.05, 0.43, 0, "thatch", 0xe8d0a0); for (const [y, h] of [[0.6, 0.07], [0.8, 0.11]] as const) put(0, y, -0.195, 0.36, h, 0.022, E | W); put(0, 0.22, 0.19, 0.36, 0.035, 0.026, E | W);
}
/** A book left open, `size` across, on something flat. It faces whoever stands toward +z. */
export function openBook(g: Kit, at: V3, yaw: number, size: number, cover = 0x6a2a24) {
  const c = Math.cos(yaw), s = Math.sin(yaw), P = (x: number, y: number, z: number): V3 => [at[0] + c * x + s * z, at[1] + y, at[2] - s * x + c * z], w = size / 2, d = size * 0.36; cut(g, "cloth", [...at, size * 1.04, 0.008, size * 0.76], { yaw, tint: cover, skip: UNDER });
  for (const e of [-1, 1]) skin(g, "limewash", Array.from({ length: 4 }, (_, i) => { const t = i / 3, x = e < 0 ? -w * (1 - t) : w * t, y = 0.012 + 0.03 * Math.sin(Math.PI * (e < 0 ? 1 - t : t) ** 0.6); return [P(x, y, d), P(x, y, -d)]; }), { solid: false, soup: false, tint: 0xf4ead0 });
  for (const e of [-1, 1]) for (let i = 0; i < 6; i++) { if (e > 0 && i > 3) continue; const y = 0.0435 - (i % 2) * 0.0004, z = -d * 0.72 + i * d * 0.27; cut(g, "limewash", [P(e * w * 0.5, 0, z)[0], at[1] + y - 0.0125, P(e * w * 0.5, 0, z)[2], w * (i % 3 === 2 ? 0.4 : 0.62), 0.012, d * 0.05], { yaw, tint: 0x5a4a3a, skip: UNDER | E | W | N | S }); }
}
/** A candle that has been burning a while, in a pool of its own wax. */
export function candle(g: Kit, at: V3, r: number, h: number, l: Luck, lit = true) {
  const dent = uneven(l, 0.1); spin(g, paint("limewash", 0xfff4dc), at, [[r * 2.4, 0], [r * 1.9, 0.012], [r * 1.15, 0.02], [r, h * 0.5], [r * 1.04, h - 0.015], [r * 0.82, h], [r * 0.5, h - 0.012], [0, h - 0.014]], { seg: 9, dent, off: l(0, 5) }); spin(g, paint("paint", 0x1c1614), at, [[0.003, h - 0.014], [0.003, h + 0.014]], { seg: 4 });
  for (let i = 0; i < 2; i++) { const a = l(0, TAU), q = l(0.3, 0.75) * h; spin(g, paint("limewash", 0xfff0d0), [at[0] + Math.cos(a) * r * 0.96, at[1] + h - q, at[2] + Math.sin(a) * r * 0.96], [[0, -0.006], [r * 0.28, 0.006], [r * 0.16, q - 0.01], [0, q]], { seg: 5 }); }
  if (lit) aglow(g, () => spin(g, paint("lampAmber", 0xffffff), at, [[0.004, h + 0.004], [0.013, h + 0.022], [0.009, h + 0.045], [0, h + 0.082]], { seg: 6 }));
}

/** The well in the garth, round 0,0: a kerb of cut stones worn by the rope, water a long way down, and a windlass with its bucket up. The posts are 0.98 out along x. */
export function well(g: Kit, m: Paint, trim: readonly Paint[], l: Luck) {
  const n = 12, at = (a: number, r: number, y: number): V3 => [Math.cos(a) * r, y, Math.sin(a) * r];
  for (let row = 0; row < 2; row++) for (let i = 0; i < n; i++) { const a0 = ((i + row / 2) / n) * TAU, a1 = a0 + TAU / n, y0 = row * 0.43, y1 = y0 + 0.43, r = 1.075 - row * 0.02, t = { ...m, tint: near(l, i % 5 === 2 ? 0xe8d4bc : m.tint, 0.1) }, o = l(0, 5), e = 0.007, q = [at(a0 + e, r, y0 + e), at(a1 - e, r, y0 + e), at(a1 - e, r, y1 - e), at(a0 + e, r, y1 - e)], mid = (a0 + a1) / 2; face(g, t, q, at(mid, 1, 0), [[o, y0 + o], [o + 0.55, y0 + o], [o + 0.55, y1 + o], [o, y1 + o]]); }
  spin(g, { ...m, tint: 0x9a8a78 }, [0, 0, 0], [[1.018, 0], [1.018, 0.86]], { seg: n * 2 });
  // the rim, and down inside it
  for (let i = 0; i < 9; i++) { const a0 = (i / 9) * TAU + 0.2, a1 = a0 + TAU / 9 - 0.009, t = { ...trim[0]!, tint: near(l, trim[i % trim.length]!.tint, 0.05) }, o: V2 = [l(0, 5), l(0, 5)], N2 = 3, A = (j: number) => a0 + ((a1 - a0) * j) / N2, line: V2[] = [[1.18, 0.85], [1.2, 0.87], [1.2, 0.945], [1.175, 0.97], [0.83, 0.97], [0.8, 0.945], [0.8, 0.7]]; skin(g, t.surf, Array.from({ length: N2 + 1 }, (_, j) => line.map(([r, y]) => at(A(N2 - j), r, y))), { solid: false, soup: false, tint: t.tint, crease: 0.8, uv: (j, q) => [o[0] + j * 0.28, o[1] + line.slice(0, q).reduce((s, p, u) => s + Math.hypot(line[u + 1]![0] - p[0], line[u + 1]![1] - p[1]), 0)] }); }
  const deep = Array.from({ length: 16 }, (_, i): V2 => [Math.cos((i / 16) * TAU) * 0.84, Math.sin((i / 16) * TAU) * 0.84]); for (let i = 0; i < 16; i++) { const a = deep[i]!, b = deep[(i + 1) % 16]!; for (const [y1, y0, f] of [[0.72, 0.4, 0x6a5e52], [0.4, 0.06, 0x2c2824]] as const) face(g, { ...m, tint: f }, [[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], [-a[0] - b[0], 0, -a[1] - b[1]], [[i * 0.31, y0], [i * 0.31 + 0.31, y0], [i * 0.31 + 0.31, y1], [i * 0.31, y1]]); }
  face(g, paint("rubber", 0x1c2a30), deep.map(([x, z]): V3 => [x, 0.06, z]), [0, 1, 0], deep);
  const w = { tint: 0xb89878, grain: 1 as const }; for (const e of [-1, 1]) { cut(g, "wood", [e * 0.98, 0.9, 0, 0.13, 1.5, 0.13], { ...w, skip: UNDER, off: [e, 0] }); for (const s of [-1, 1]) stick(g, "wood", [e * 0.98, 1.35, s * 0.04], [e * 0.98, 0.96, s * 0.22], 0.05, 0.05, 0x9a7c60); }
  // a drum on a bar, with the rope wound on and hanging
  spin(g, paint("wood", 0xb08c68), [-0.86, 2.3, 0], [[0, 0], [0.09, 0.001], [0.09, 1.72], [0, 1.721]], { roll: -Math.PI / 2, seg: 10 }); spin(g, paint("rust", 0x5a4c44), [-1.1, 2.3, 0], [[0, -0.02], [0.028, -0.019], [0.028, 2.36], [0, 2.361]], { roll: -Math.PI / 2, seg: 6 }); const rope = paint("cloth", 0xc8ac78); spin(g, rope, [-0.24, 2.3, 0], Array.from({ length: 13 }, (_, i): V2 => [i % 2 ? 0.118 : 0.095, i * 0.026]), { roll: -Math.PI / 2, seg: 9 });
  stick(g, "rust", [1.24, 2.3, 0], [1.24, 2.02, 0.12], 0.03, 0.03, 0x5a4c44); spin(g, paint("wood", 0xc8a480), [1.22, 2.02, 0.12], [[0, 0], [0.026, 0.001], [0.03, 0.12], [0.024, 0.2], [0, 0.201]], { roll: -Math.PI / 2, seg: 7 }); spin(g, rope, [0.1, 1.5, 0.11], [[0.014, 0], [0.014, 0.82]], { seg: 5 });
  spin(g, paint("wood", 0xa07c5c), [0.1, 1.06, 0.11], [[0.105, 0], [0.135, 0.26]], { seg: 11, off: 1.3 }); spin(g, paint("wood", 0x6a503c), [0.1, 1.06, 0.11], [[0.128, 0.26], [0.105, 0.03], [0, 0.03]], { seg: 11 }); for (const y of [0.035, 0.2]) spin(g, paint("rust", 0x5a4c44), [0.1, 1.06 + y, 0.11], [[0.112 + y * 0.115, 0], [0.114 + y * 0.115, 0.024]], { seg: 11 }); for (const e of [-1, 1]) stick(g, "rust", [0.1 + e * 0.13, 1.3, 0.11], [0.1, 1.52, 0.11], 0.012, 0.012, 0x5a4c44);
}

/** A heap of fallen wall on a slope from `y` high at `z0` down to the ground at `z1`, `w` to either side of `x`. The slope you walk up is flat: stones stand out of it by a hand's breadth at most. */
export function heap(g: Kit, x: number, z0: number, z1: number, y: number, w: number, l: Luck, stones: readonly Paint[]) {
  const n = 9, L = z1 - z0, tilt = Math.atan2(y, L), at = (t: number) => y * (1 - t), foot = (t: number) => 0.06 + 0.4 * (1 - t), cols = [[-1, 1], [-1, 0.45], [-1, 0], [-0.4, 0], [0.35, 0], [1, 0], [1, 0.45], [1, 1]] as const;
  // earth has washed down over most of it, and out at the sides
  skin(g, "soil", cols.map(([u, down]) => Array.from({ length: n + 1 }, (_, j): V3 => { const t = 1 - j / n, r = (noise(u * 2.7 + x + down * 5, t * 9 + down * 3) - 0.5) * (down === 1 ? 0 : 0.09); return [x + u * w + Math.sign(u) * (down ** 1.5 * foot(t) + (down ? r : 0)), at(t) * (1 - down) - 0.03 - down * 0.04 + (down ? 0 : r), z0 + L * t]; })), { solid: false, soup: false, crease: 0.35, tint: 0xe8d8b0 });
  // more of them low down and at the tall end, where there is more side to see
  for (let i = 0; i < 100; i++) { const side = i % 5 < 2 || i > 61, t = side ? 1 - Math.sqrt(l(0.02, 0.99)) : l(0.02, 0.97), f = side ? l(0, 0.92) ** 1.25 : 0, e = l.pick([-1, 1]), s = l(0.24, 0.5), h = s * l(0.6, 0.9), m = l.pick(stones), tint = near(l, blend(m.tint, 0x9a8a74, l(0.1, 0.7)), 0.08); chunk(g, { ...m, tint }, side ? [x + e * (w + foot(t) * (1 - f) - s * 0.42), at(t) * f - h * 0.4, z0 + L * t] : [x + l(-1, 1) * w, at(t) - h * 0.86 + l(-0.05, 0.04), z0 + L * t], [s * 1.35, h, s], l, { yaw: side ? Math.PI / 2 + l(-0.4, 0.4) : l(-0.7, 0.7), pitch: side ? l(-0.3, 0.3) : tilt + l(-0.16, 0.16), roll: l(-0.2, 0.2) }); }
}
