import type { Kit } from "../../kit";
import { surfaceOf, type SurfaceId } from "../../surfaces";
import { lathe, sizes, squeeze, type Lathe, type Luck } from "../../parts/hand";
import { limb, type V2, type V3 } from "../../parts/mesh";
import { letters, paint, rod, shade, textWidth, flight as steps } from "../../steelwork";

/** Colours the whole ship shares. */
export const WHITE = 0xdfe1da, GREY = 0x79848a, DARK = 0x2c3236, BLACK = 0x15191c, RED = 0xa33a2c, SEA_GREEN = 0x466f74, BUFF = 0xa9925e, YELLOW = 0xc9b13a, STEEL = 0xaab2b4, BRASS = 0xb08a3e;

/** A front to hang things on: `u` runs right and `v` up as you stand before it, and `d` comes out toward you. */
export interface Fit {
  g: Kit; at(u: number, v: number, d: number): V3;
  /** a box without a back: its middle at `u`, its foot at `v`, its back at `d`. Ten triangles */
  box(u: number, v: number, d: number, w: number, h: number, t: number, tint: number, s?: SurfaceId): void;
  /** one flat rectangle, for paint and for gaps */
  flat(u: number, v: number, d: number, w: number, h: number, tint: number, s?: SurfaceId): void;
  /** the same, looked at from behind */
  back(u: number, v: number, d: number, w: number, h: number, tint: number, s?: SurfaceId): void;
  /** any flat shape, given counter-clockwise */
  face(pts: V3[], n: V3, tint: number, s?: SurfaceId): void;
  /** turned on a lathe, sticking out toward you, or standing up */
  knob(u: number, v: number, d: number, line: V2[], tint: Lathe["tint"], seg?: number, s?: SurfaceId): void;
  pot(u: number, v: number, d: number, line: V2[], tint: Lathe["tint"], seg?: number, s?: SurfaceId): void;
  bar(a: V3, b: V3, r: number, tint: number, seg?: number): void;
  word(text: string, u: number, v: number, size: number, tint: number, d?: number): void;
}
export function fit(g: Kit, p: V3, yaw: number, S: SurfaceId = "shipPaint"): Fit {
  const c = Math.cos(yaw), s = Math.sin(yaw), at = (u: number, v: number, d: number): V3 => [p[0] + c * u + s * d, p[1] + v, p[2] - s * u + c * d], way = (n: V3): V3 => [c * n[0] + s * n[2], n[1], -s * n[0] + c * n[2]];
  // the scan is laid on by where a thing stands, so neighbours don't match
  const o = (p[0] * 1.7 + p[2]) % 7, quad = (S: SurfaceId, q: V3[], n: V3, tint: number) => g.poly(S, q.map((a) => at(...a)), way(n), q.map((a): V2 => (Math.abs(n[1]) > 0.7 ? [a[0] + o, a[2]] : Math.abs(n[0]) > 0.7 ? [a[2] + o, a[1] + p[1]] : [a[0] + o, a[1] + p[1]])), tint, false, false);
  return {
    g, at,
    box(u, v, d, w, h, t, tint, m = S) {
      const a = u - w / 2, b = u + w / 2, e = v + h, f = d + t;
      quad(m, [[a, v, f], [b, v, f], [b, e, f], [a, e, f]], [0, 0, 1], tint); quad(m, [[a, e, f], [b, e, f], [b, e, d], [a, e, d]], [0, 1, 0], tint); quad(m, [[a, v, d], [b, v, d], [b, v, f], [a, v, f]], [0, -1, 0], tint);
      quad(m, [[b, v, f], [b, v, d], [b, e, d], [b, e, f]], [1, 0, 0], tint); quad(m, [[a, v, d], [a, v, f], [a, e, f], [a, e, d]], [-1, 0, 0], tint);
    },
    flat(u, v, d, w, h, tint, m = S) { quad(m, [[u - w / 2, v, d], [u + w / 2, v, d], [u + w / 2, v + h, d], [u - w / 2, v + h, d]], [0, 0, 1], tint); },
    back(u, v, d, w, h, tint, m = S) { quad(m, [[u + w / 2, v, d], [u - w / 2, v, d], [u - w / 2, v + h, d], [u + w / 2, v + h, d]], [0, 0, -1], tint); },
    face(q, n, tint, m = S) { quad(m, q, n, tint); },
    knob(u, v, d, line, tint, seg = 8, m = "paint") { lathe(g, m, at(u, v, d), line, { seg, yaw, pitch: Math.PI / 2, tint }); },
    pot(u, v, d, line, tint, seg = 8, m = "paint") { lathe(g, m, at(u, v, d), line, { seg, yaw, tint }); },
    bar(a, b, r, tint, seg = 5) { rod(g, at(...a), at(...b), r, tint, S, seg); },
    word(text, u, v, size, tint, d = 0.006) { paint(g, { o: at(u - textWidth(text, size) / 2, v, d), u: way([1, 0, 0]), v: [0, 1, 0], n: way([0, 0, 1]) }, { tint, shapes: letters(text, 0, 0, size, 0.17) }, 0); },
  };
}

/** Builds with the tiniest rounded edges left off: under a centimetre nobody sees them, and each costs a box four times its triangles. The bake never had them. */
export function crisp(k: Kit, make: () => void, under = 0.0081) { const box = k.box; k.box = (s, x, y, z, w, h, d, o = {}) => box.call(k, s, x, y, z, w, h, d, o.bevel !== undefined && o.bevel < under ? { ...o, bevel: 0 } : o); try { make(); } finally { k.box = box; } }
/** The shared steel stair, crisp. */
export const flight = (...a: Parameters<typeof steps>) => crisp(a[0], () => steps(...a));

/** Builds, then takes out the triangles `gone` says nobody can see, going by the middle of each and the way it faces. The bake keeps them. */
export function hide(k: Kit, make: () => void, gone: (x: number, y: number, z: number, nx: number, ny: number, nz: number) => boolean) {
  const was = sizes(k), poly = k.poly, late: Parameters<Kit["poly"]>[] = [];
  // loose faces, letters among them, wait until the rest is swept: once drawn, nothing moves them, and what's hidden is never drawn
  k.poly = (...a) => { if (a[6] === false) late.push(a); else poly.apply(k, a); };
  try { make(); } finally { k.poly = poly; }
  for (const [s, b] of k.batches) {
    const [v0, i0] = was.get(s) ?? [0, 0], { idx, nor, pos } = b; if (b.pos.length === v0 * 3) continue; let w = i0;
    for (let i = i0; i < idx.length; i += 3) {
      const p = idx[i]! * 3, q = idx[i + 1]! * 3, r = idx[i + 2]! * 3; if (gone((pos[p]! + pos[q]! + pos[r]!) / 3, (pos[p + 1]! + pos[q + 1]! + pos[r + 1]!) / 3, (pos[p + 2]! + pos[q + 2]! + pos[r + 2]!) / 3, nor[p]!, nor[p + 1]!, nor[p + 2]!)) continue;
      idx[w++] = idx[i]!; idx[w++] = idx[i + 1]!; idx[w++] = idx[i + 2]!;
    }
    if (w === idx.length) continue; idx.length = w; squeeze(b, v0, i0);
  }
  for (const a of late) {
    const n = (Array.isArray(a[2][0]) ? a[2][0] : a[2]) as V3, p = a[1][0]!, q = a[1][a[1].length >> 1]!;
    if (!gone((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, n[0], n[1], n[2])) poly.apply(k, a);
  }
}

/** A bar bent into a ring round `c`, lying across `a` and `b`. */
export function ring(g: Kit, c: V3, a: V3, b: V3, r: number, thick: number, tint: number, n = 12, seg = 4, s: SurfaceId = "paint") {
  limb(g, s, Array.from({ length: n + 1 }, (_, i): V3 => { const t = (i / n) * Math.PI * 2, x = Math.cos(t) * r, y = Math.sin(t) * r; return [c[0] + a[0] * x + b[0] * y, c[1] + a[1] * x + b[1] * y, c[2] + a[2] * x + b[2] * y]; }), () => thick, seg, { solid: false, soup: false, crease: -0.5, tint });
}
/** A wheel to turn a valve or a brake with. */
export function handwheel(f: Fit, u: number, v: number, d: number, r: number, tint: number) {
  const o = f.at(0, 0, 0), x = f.at(1, 0, 0), a: V3 = [x[0] - o[0], 0, x[2] - o[2]]; ring(f.g, f.at(u, v, d), a, [0, 1, 0], r, r * 0.11, tint, 12, 4); f.knob(u, v, d - 0.06, [[r * 0.2, 0], [r * 0.2, 0.08], [0, 0.09]], tint, 6);
  for (const t of [0.3, 2.4, 4.5]) f.bar([u, v, d], [u + Math.cos(t) * r, v + Math.sin(t) * r, d], r * 0.08, tint, 4);
}
/** A dial with a needle. */
export function gauge(f: Fit, u: number, v: number, d: number, r: number, turn: number, rim = DARK) {
  f.knob(u, v, d, [[r, 0], [r, 0.022], [r * 0.86, 0.026], [r * 0.82, 0.012]], rim, 12); f.knob(u, v, d, [[r * 0.84, 0.011], [0, 0.0125]], 0xe8e4d4, 12);
  const c = Math.cos(turn), s = Math.sin(turn), q = r * 0.68, w = r * 0.07; f.face([[u - s * w - c * r * 0.2, v + c * w - s * r * 0.2, d + 0.016], [u + s * w - c * r * 0.2, v - c * w - s * r * 0.2, d + 0.016], [u + c * q, v + s * q, d + 0.016]], [0, 0, 1], RED, "paint");
  for (let i = 0; i < 7; i++) { const a = -0.6 + (i / 6) * 4.34; f.flat(u + Math.cos(a) * r * 0.68, v + Math.sin(a) * r * 0.68 - r * 0.03, d + 0.015, r * 0.07, r * 0.07, BLACK, "paint"); }
}
/** Slits to let air through, `n` of them, their bottom edges leaning out. */
export function louvres(f: Fit, u: number, v: number, d: number, w: number, h: number, n: number, tint: number) {
  f.flat(u, v, d, w, h, BLACK, "paint"); const q = h / n;
  for (let i = 0; i < n; i++) { const y = v + i * q, t = q * 0.55; f.face([[u - w / 2, y, d + t], [u + w / 2, y, d + t], [u + w / 2, y + q * 0.86, d + 0.004], [u - w / 2, y + q * 0.86, d + 0.004]], [0, 0.45, 0.89], tint); f.face([[u - w / 2, y, d + 0.002], [u + w / 2, y, d + 0.002], [u + w / 2, y, d + t], [u - w / 2, y, d + t]], [0, -1, 0], tint); }
}
/** Four strips round an opening or a door. */
export function trim(f: Fit, u: number, v: number, d: number, w: number, h: number, wide: number, t: number, tint: number, foot = true) {
  for (const e of [-1, 1]) f.box(u + e * (w + wide) / 2, v, d, wide, h, t, tint); f.box(u, v + h, d, w + wide * 2, wide, t, tint); if (foot) f.box(u, v - wide, d, w + wide * 2, wide, t, tint);
}
/** What makes a plain slab a weathertight door: frame, hinges, the clips that squeeze it shut, a lever and a little round window. `d` is the face of the slab. */
export function steelDoor(f: Fit, u: number, v: number, d: number, w: number, h: number, tint: number, l: Luck, lit = false) {
  const far = shade(tint, 0.82); trim(f, u, v, d - 0.05, w, h, 0.07, 0.085, far, false); f.box(u, v, d - 0.02, w, 0.09, 0.06, GREY);
  for (const y of [0.32, h - 0.24]) f.box(u, v + y, d, w - 0.16, 0.035, 0.018, tint); f.box(u, v + 0.12, d, w - 0.12, 0.17, 0.008, STEEL);
  for (const y of [0.3, h * 0.5, h - 0.34]) { f.pot(u - w / 2 - 0.02, v + y, d + 0.045, [[0.022, 0], [0.022, 0.13], [0, 0.135]], DARK, 6); f.box(u - w / 2 + 0.06, v + y + 0.035, d, 0.16, 0.06, 0.014, DARK); }
  for (const [x, y] of [[0.5, 0.22], [0.5, 0.78], [-0.18, 1], [0.24, 1]] as const) { const p: V3 = [u + x * w, v + (y === 1 ? h : h * y), d + 0.045], a = l(-0.35, 0.35), q: V3 = y === 1 ? [p[0] + a * 0.1, p[1] - 0.13, p[2] + 0.01] : [p[0] - 0.13, p[1] + a * 0.1, p[2] + 0.01]; f.knob(p[0], p[1], d + 0.02, [[0.022, 0], [0.022, 0.04], [0, 0.045]], DARK, 6); f.bar(p, q, 0.013, STEEL, 4); }
  f.knob(u + w * 0.33, v + h * 0.5, d, [[0.045, 0], [0.04, 0.03], [0.018, 0.035], [0.018, 0.07], [0, 0.075]], DARK, 8); f.bar([u + w * 0.33, v + h * 0.5, d + 0.06], [u + w * 0.33 - 0.17, v + h * 0.5 + l(-0.05, 0.02), d + 0.06], 0.014, STEEL, 5);
  f.knob(u, v + h * 0.76, d, [[0.165, 0], [0.165, 0.022], [0.12, 0.026], [0.115, 0.008]], far, 14); f.knob(u, v + h * 0.76, d, [[0.118, 0.007], [0, 0.009]], lit ? 0x6a5a40 : BLACK, 14, lit ? "lampWarm" : "rubber");
}
/** The doors of a tall steel locker, on a plain box whose face is at `d`. */
export function lockerDoors(f: Fit, u: number, v: number, d: number, w: number, h: number, tint: number, n: number, l: Luck) {
  const q = w / n; for (let i = 0; i < n; i++) {
    const x = u - w / 2 + (i + 0.5) * q, lean = l.one(5) ? 0.02 : 0; f.flat(x, v + 0.05, d + 0.004, q - 0.015, h - 0.09, BLACK, "paint"); f.box(x, v + 0.06, d, q - 0.04, h - 0.11, 0.016 + lean, shade(tint, l(0.93, 1.06)));
    const e = d + 0.016 + lean; for (const y of [0.2, h - 0.36]) for (let j = 0; j < 3; j++) f.box(x, v + y + j * 0.05, e, q * 0.5, 0.014, 0.012, shade(tint, 0.6)); f.box(x + q * 0.32, v + h * 0.5, e, 0.03, 0.13, 0.03, DARK); f.knob(x + q * 0.32, v + h * 0.5 - 0.05, e, [[0.014, 0], [0.014, 0.01], [0, 0.01]], BRASS, 6);
  }
}
/** Bolt heads round a circle that lies flat. */
export function bolts(g: Kit, at: V3, r: number, n: number, size: number, tint: number, from = 0) { for (let i = 0; i < n; i++) { const a = from + (i / n) * Math.PI * 2; lathe(g, "paint", [at[0] + Math.cos(a) * r, at[1], at[2] + Math.sin(a) * r], [[size, 0], [size, size * 1.1], [0, size * 1.15]], { seg: 6, yaw: a, tint }); } }
/** Moves what one surface has drawn over to another cut from the same scan, which saves a draw call. */
export function fold(k: Kit, from: SurfaceId, to: SurfaceId) {
  const a = k.batches.get(from), b = k.batches.get(to); if (!a || !b) return; const n = b.pos.length / 3, f = surfaceOf(from).tile / surfaceOf(to).tile; for (const v of a.pos) b.pos.push(v); for (const v of a.nor) b.nor.push(v); for (const v of a.col) b.col.push(v); for (const v of a.uv) b.uv.push(v * f); for (const v of a.idx) b.idx.push(v + n); k.batches.delete(from);
}
