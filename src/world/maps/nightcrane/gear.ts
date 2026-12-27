import type { Kit } from "../../kit";
import { lathe } from "../../parts/hand";
import { brick, clip, floor, hue, paintOn, Pen, tone, wall, type Ink, type Sheet } from "./draw";
import type { V2, V3 } from "../../parts/mesh";

/** The parts that machines in this port have in common: stripes, wheels, cabinets, drums, ladders and lamps. Looked at only, so each goes over a plain block that does the stopping. */
export const BLACK: Ink = [0.013, 0.013, 0.014], STEEL: Ink = [0.38, 0.41, 0.42], YELLOW = hue(0xe0b030), CREAM = hue(0xe8e4d8), RED: Ink = [0.42, 0.035, 0.02];

/** The left or right side of something that points along z, measured in `z` and `y` from the origin, `x` out from the middle. */
export class Flank {
  readonly f: Sheet;
  constructor(readonly p: Pen, readonly e: number, x: number, at: V3 = [0, 0, 0]) { this.f = wall(at[0] + e * x, at[1], at[2], (e * Math.PI) / 2); }
  private u(a: number, b: number): V2 { return this.e > 0 ? [-b, -a] : [a, b]; }
  rect(z0: number, z1: number, y0: number, y1: number, d: number, c: Ink, top?: Ink) { const [a, b] = this.u(z0, z1); this.p.plate(this.f, a, b, y0, y1, d, c, top); }
  boss(z0: number, z1: number, y0: number, y1: number, d0: number, d1: number, c: Ink, sides?: Ink) { const [a, b] = this.u(z0, z1); this.p.boss(this.f, a, b, y0, y1, d0, d1, c, sides); }
  /** An outline that goes round to the left with z to the right. */
  shape(q: readonly V2[], d: number, c: Ink) { this.p.shape(this.f, this.e > 0 ? q.map(([z, y]): V2 => [-z, y]).reverse() : q, d, c); }
  text(t: string, z: number, y: number, high: number, c: Ink, lift = 0.004) { paintOn(this.p, this.f, t, this.e > 0 ? -z : z, y, high, c, { middle: true, lift }); }
}

/** Slanting warning stripes in a rectangle. */
export function stripes(p: Pen, f: Sheet, u0: number, u1: number, v0: number, v1: number, d: number, a: Ink = YELLOW, b: Ink = BLACK, w = 0.16) {
  p.plate(f, u0, u1, v0, v1, d, a); const h = v1 - v0; for (let u = u0 - h + w / 2; u < u1; u += w * 2) { const q = clip([[u, v0], [u + w, v0], [u + w + h, v1], [u + h, v1]], u0, u1); if (q.length > 2) p.shape(f, q, d + 0.003, b); }
}
/** Louvres: a dark opening with slats across it. */
export function louvre(p: Pen, f: Sheet, u0: number, u1: number, v0: number, v1: number, d: number, c: Ink, n = 5) { p.plate(f, u0, u1, v0, v1, d + 0.002, BLACK); const s = (v1 - v0) / n; for (let i = 0; i < n; i++) { const v = v0 + i * s; p.dot(f, u0, v, d + 0.03, c, 0, 0.6, 0.8); p.dot(f, u1, v, d + 0.03, c, 0, 0.6, 0.8); p.dot(f, u1, v + s * 0.62, d + 0.004, c, 0, 0.6, 0.8); p.dot(f, u0, v + s * 0.62, d + 0.004, c, 0, 0.6, 0.8); p.fan(4); } }
/** Bolt heads in a row. */
export function bolts(p: Pen, f: Sheet, u0: number, u1: number, v: number, n: number, d: number, c: Ink, r = 0.022) { for (let i = 0; i < n; i++) p.stud(f, n > 1 ? u0 + ((u1 - u0) * i) / (n - 1) : u0, v, r, d, d + 0.016, c, 6, r * 0.8); }
/** Two rails and rungs, standing off a wall. */
export function ladder(p: Pen, f: Sheet, u: number, v0: number, v1: number, c: Ink, w = 0.4) { for (const e of [-1, 1]) { p.boss(f, u + (e * w) / 2 - 0.02, u + (e * w) / 2 + 0.02, v0, v1, 0.13, 0.18, c); for (let v = v0 + 0.25; v < v1; v += 2.2) p.boss(f, u + (e * w) / 2 - 0.02, u + (e * w) / 2 + 0.02, v, v + 0.05, 0, 0.14, c); } for (let v = v0 + 0.2; v < v1 - 0.05; v += 0.3) p.cross(f, u - w / 2 + 0.02, u + w / 2 - 0.02, v, 0.155, 0.014, c); }
/** A yellow three-cornered sign with a bolt of lightning, or an exclamation mark. */
export function warn(p: Pen, f: Sheet, u: number, v: number, r: number, d: number, zap = true) { p.shape(f, [[u - r, v - r * 0.6], [u + r, v - r * 0.6], [u, v + r * 1.1]], d, BLACK); const q = r * 0.8; p.shape(f, [[u - q, v - q * 0.6 - r * 0.02], [u + q, v - q * 0.6 - r * 0.02], [u, v + q * 1.1]], d + 0.002, YELLOW); if (zap) { p.shape(f, [[u - r * 0.2, v + r * 0.05], [u + r * 0.12, v + r * 0.02], [u + r * 0.2, v + r * 0.5]], d + 0.004, BLACK); p.shape(f, [[u + r * 0.2, v + r * 0.12], [u - r * 0.12, v + r * 0.14], [u - r * 0.14, v - r * 0.42]], d + 0.004, BLACK); } else { p.shape(f, [[u - r * 0.05, v - r * 0.08], [u + r * 0.05, v - r * 0.08], [u + r * 0.09, v + r * 0.55], [u - r * 0.09, v + r * 0.55]], d + 0.004, BLACK); p.plate(f, u - r * 0.07, u + r * 0.07, v - r * 0.36, v - r * 0.2, d + 0.004, BLACK); } }

/** A steel cabinet with doors on its long sides, slats to breathe through and a lid. */
export function cabinet(k: Kit, x: number, y: number, z: number, w: number, h: number, d: number, tint: number, o: { name?: string; lid?: number; ink?: Ink; plinth?: number } = {}) {
  const p = new Pen(k, "paint"), c = hue(tint), rim = tone(c, 0.62), low = tone(c, 0.7), along = w >= d, L = along ? w : d, D = along ? d : w, q = o.plinth ?? 0.09, top = h - 0.05; brick(p, x, y, z, w - 0.08, q, d - 0.08, BLACK, "yY"); brick(p, x, y + q, z, w - 0.04, top - q, d - 0.04, c, "yY", low); brick(p, x, y + top, z, w + 0.02, 0.05, d + 0.02, tone(hue(o.lid ?? tint), 0.85), ""); 
  for (const e of [0, 1]) {
    const yaw = (along ? 0 : Math.PI / 2) + e * Math.PI, f = wall(x + (along ? 0 : (e ? -1 : 1) * (D / 2 - 0.02)), y, z + (along ? (e ? -1 : 1) * (D / 2 - 0.02) : 0), yaw), g = wall(x + (along ? (e ? -1 : 1) * (L / 2 - 0.02) : 0), y, z + (along ? 0 : (e ? 1 : -1) * (L / 2 - 0.02)), yaw + Math.PI / 2), n = L > 1.7 ? 3 : 2, s = (L - 0.12) / n;
    for (let i = 0; i < n; i++) { const a = -L / 2 + 0.06 + i * s, b = a + s, hinge = i % 2 ? b - 0.05 : a + 0.02, pull = i % 2 ? a + 0.08 : b - 0.12; p.plate(f, a + 0.006, b - 0.006, q + 0.02, top - 0.03, 0.003, rim); p.plate(f, a + 0.018, b - 0.018, q + 0.032, top - 0.042, 0.006, low, c); for (const v of [q + 0.14, top - 0.2]) p.boss(f, hinge, hinge + 0.03, v, v + 0.09, 0.006, 0.024, rim); p.boss(f, pull, pull + 0.04, h * 0.5, h * 0.5 + 0.16, 0.006, 0.04, BLACK); if (i !== 1 || n === 2) louvre(p, f, a + 0.12, b - 0.12, h * 0.66, h * 0.86, 0.006, c, 4); }
    if (o.name) paintOn(p, f, o.name, 0, h * 0.24, 0.12, o.ink ?? (c[0] + c[1] > 0.9 ? BLACK : CREAM), { middle: true, lift: 0.009 }); warn(p, f, -L / 2 + 0.06 + s * (n === 2 ? 1.5 : 1.5), h * (n === 2 ? 0.46 : 0.7), 0.1, 0.009); louvre(p, g, -D / 2 + 0.16, D / 2 - 0.16, h * 0.3, h * 0.8, 0, c, 6);
  }
}
/** Rope on a drum between two cheeks, with the motor on one end. It lies along x or z. */
export function winch(k: Kit, x: number, y: number, z: number, L: number, h: number, d: number, axis: "x" | "z", tint: number) {
  const p = new Pen(k, "paint"), c = hue(tint), r = h / 2 - 0.06, X = axis === "x", put = (l: number, up: number, a = 0): V3 => (X ? [x + l, y + up, z + a] : [x + a, y + up, z + l]), spin = X ? { roll: -Math.PI / 2 } : { pitch: Math.PI / 2 }, a = -L / 2 + 0.42, b = L / 2 - 0.1; brick(p, x, y, z, X ? L : d, 0.1, X ? d : L, tone(c, 0.7), "y");
  lathe(k, "paint", put(a, h / 2 + 0.02), [[r * 0.4, 0], [r, 0], [r, 0.05], [r * 0.72, 0.05]], { seg: 18, tint, ...spin }); lathe(k, "paint", put(b, h / 2 + 0.02), [[r * 0.72, -0.05], [r, -0.05], [r, 0], [0.12, 0.01], [0.1, 0.06], [0, 0.06]], { seg: 18, tint, ...spin });
  const n = Math.max(4, Math.round((b - a) / 0.17)) * 2, rope: V2[] = [[r * 0.72, 0.05]]; for (let i = 1; i <= n; i++) rope.push([r * (i % 2 ? 0.84 : 0.72), 0.05 + ((b - a - 0.1) * i) / n]); lathe(k, "wood", put(a, h / 2 + 0.02), rope, { seg: 16, tint: (_, j) => (j % 2 ? [0.2, 0.19, 0.17] : [0.05, 0.05, 0.05]), ...spin });
  lathe(k, "paint", put(-L / 2, h / 2 + 0.02), [[0, 0], [r * 0.3, 0], [r * 0.3, 0.03], [r * 0.5, 0.03], [r * 0.5, 0.33], [r * 0.62, 0.33], [r * 0.62, 0.42]], { seg: 14, tint: 0x3f6a78, ...spin }); for (const l of [a + 0.02, b - 0.02]) { const m = put(l, 0.1); brick(p, m[0], m[1], m[2], X ? 0.09 : d * 0.5, h / 2 - 0.12, X ? d * 0.5 : 0.09, tone(c, 0.8), "yY"); }
  const m = put(-L / 2 + 0.2, 0.1); brick(p, m[0], m[1], m[2], X ? 0.3 : 0.4, h * 0.32, X ? 0.4 : 0.3, tone(c, 0.7), "yY");
}
/** A lamp on a stalk: a dome that glows, in a collar. */
export function beacon(k: Kit, x: number, y: number, z: number, s: "lampAmber" | "neonRose" = "lampAmber", r = 0.07) { lathe(k, "paint", [x, y, z], [[r * 1.5, 0], [r * 1.3, r * 0.8], [r, r * 0.8]], { seg: 8, tint: 0x24282a }); lathe(k, s, [x, y + r * 0.8, z], [[r, 0], [r * 0.95, r * 1.1], [r * 0.5, r * 1.8], [0, r * 2]], { seg: 8 }); }
/** A lorry's wheel: tyre, dished rim and nuts, facing out along x on side `e`. `w` wide, its outer face at `x`. */
export function wheel(k: Kit, x: number, y: number, z: number, r: number, w: number, e: number, deep = 0.1) {
  const o = { roll: (-e * Math.PI) / 2 }, at: V3 = [x - e * w, y, z]; lathe(k, "tyre", at, [[r * 0.97, 0.02], [r, w * 0.2], [r, w * 0.82], [r * 0.93, w], [r * 0.6, w * 0.98]], { seg: 18, tint: 0xd0d0d0, ...o }); lathe(k, "paint", at, [[r * 0.61, w * 0.98], [r * 0.56, w], [r * 0.5, w - deep], [r * 0.24, w - deep * 0.8], [r * 0.2, w + 0.02], [0, w + 0.03]], { seg: 12, tint: 0xa8acac, ...o });
  const p = new Pen(k, "paint"), f = wall(x, y, z, (e * Math.PI) / 2); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; p.disc(f, Math.cos(a) * r * 0.37, Math.sin(a) * r * 0.37, r * 0.045, 0.012 - deep * 0.85, BLACK, 5); }
}

/** Yard tractor and trailer to look at, over the blocks in `port.ts`. Its nose is at +z. */
export function tractor(k: Kit, tint: number, loaded: boolean, no: number) {
  const p = new Pen(k, "paint"), g = new Pen(k, "glass"), t = new Pen(k, "tyre"), c = hue(tint), low = tone(c, 0.72), dark = hue(0x33393d), mid = hue(0x3f474c), pale = c[0] + c[1] + c[2] > 1.4 ? hue(0x2b4468) : CREAM, rub: Ink = [0.03, 0.03, 0.033];
  // ---- the cab: its outline from the side, front to the right
  const F = 7.9, B = 5.62, w = 1.17, belt = 1.72, brow = 2.78, lean = 7.72;
  for (const e of [-1, 1]) {
    const s = new Flank(p, e, w), v = new Flank(g, e, w);
    s.rect(B, 5.95, 0.72, brow, 0, low, c); s.rect(5.95, 7.55, 1.12, belt, 0, low, c); s.shape([[7.55, 1.12], [F, 0.9], [F, belt], [7.55, belt]], 0, c); s.shape([[5.95, 0.72], [6.42, 0.72], [6.56, 1.12], [5.95, 1.12]], 0, low); s.shape([[7.64, 0.72], [F, 0.72], [F, 0.9], [7.55, 1.12]], 0, low); // round the wheel
    s.shape([[5.95, belt], [6.12, belt], [6.12, brow], [5.95, brow]], 0, c); s.shape([[7.5, belt], [F, belt], [lean, brow], [7.36, brow]], 0, c); s.shape([[B, brow], [lean, brow], [7.5, 3.0], [B + 0.12, 3.0]], 0, tone(c, 1.05)); s.rect(6.12, 7.5, belt, belt + 0.03, 0, rub);
    v.shape([[6.12, belt + 0.03], [7.5, belt + 0.03], [7.36, brow], [6.12, brow]], -0.03, [0.5, 0.5, 0.5]); s.shape([[6.78, belt], [6.82, belt], [6.82, brow], [6.78, brow]], -0.022, rub);
    for (const [a, b, q, r] of [[6.06, 6.075, 1.14, brow + 0.03], [7.53, 7.545, 1.14, belt], [6.06, 7.545, 1.125, 1.14], [6.06, 7.4, brow + 0.02, brow + 0.035]] as const) s.rect(a, b, q, r, 0.003, rub); // the door
    s.rect(5.95, 7.55, 1.42, 1.5, 0.003, pale); s.boss(6.14, 6.36, 1.56, 1.62, 0, 0.045, rub); s.text(`${no}`, 6.8, 1.2, 0.17, pale); s.boss(6.0, 6.03, 1.6, 2.5, 0.03, 0.06, STEEL); for (const y of [0.36, 0.62]) { s.boss(5.72, 6.34, y, y + 0.05, -0.22, 0.02, STEEL, mid); } s.rect(5.76, 6.3, 0.34, 0.72, -0.2, rub);
    s.rect(6.3, F, 0.34, 1.14, -0.42, BLACK); // the arch over the front wheel
    const arc = Array.from({ length: 8 }, (_, i): V2 => { const a = Math.PI * (0.06 + (0.88 * i) / 7); return [7.1 + Math.cos(a) * 0.6, 0.56 + Math.sin(a) * 0.6]; }); for (let i = 0; i < 7; i++) { const [a, b] = [arc[i]!, arc[i + 1]!], out = (q: V2, m: number): V2 => [7.1 + (q[0] - 7.1) * m, 0.56 + (q[1] - 0.56) * m]; s.shape([a, out(a, 1.1), out(b, 1.1), b], 0.03, rub); }
    s.boss(5.66, 5.9, 1.95, 2.55, 0, 0.02, rub); // breather
    // a mirror on its arm
    s.boss(7.48, 7.52, 2.5, 2.54, 0, 0.26, rub); s.boss(7.48, 7.52, 1.86, 1.9, 0, 0.26, rub); s.boss(7.46, 7.58, 1.8, 2.42, 0.13, 0.34, rub); p.plate(wall(e * (w + 0.235), 2.11, 7.458, Math.PI), -0.09, 0.09, -0.28, 0.28, 0.003, [0.5, 0.55, 0.6]);
    wheel(k, e * 1.16, 0.5, 7.1, 0.5, 0.3, e, 0.05);
  }
  const f = wall(0, 0, F, 0), M = Math.hypot(F - lean, brow - belt), glassy: Sheet = { o: [0, belt, F], u: [1, 0, 0], v: [0, (brow - belt) / M, (lean - F) / M], n: [0, (F - lean) / M, (brow - belt) / M] };
  p.plate(f, -w, w, 0.95, belt, 0, low, c); p.plate(glassy, -w, w, 0, 0.06, 0, rub); p.plate(glassy, -w, -w + 0.1, 0.06, M, 0, c); p.plate(glassy, w - 0.1, w, 0.06, M, 0, c); p.plate(glassy, -w + 0.1, w - 0.1, M - 0.07, M, 0, rub); g.plate(glassy, -w + 0.1, w - 0.1, 0.06, M - 0.07, -0.02, [0.5, 0.5, 0.5]); p.plate(glassy, -0.02, 0.02, 0.06, M - 0.07, 0, rub);
  for (const u of [-0.55, 0.3]) { p.shape(glassy, [[u, 0.05], [u + 0.03, 0.05], [u + 0.48, 0.52], [u + 0.45, 0.52]], 0.012, rub); p.stud(glassy, u + 0.015, 0.05, 0.035, 0, 0.03, rub, 6); }
  const L = Math.hypot(lean - 7.5, 3 - brow), brows: Sheet = { o: [0, brow, lean], u: [1, 0, 0], v: [0, (3 - brow) / L, (7.5 - lean) / L], n: [0, (lean - 7.5) / L, (3 - brow) / L] }; p.plate(brows, -w, w, 0, L, 0, c); p.boss(f, -w + 0.04, w - 0.04, brow - 0.02, brow + 0.1, -0.16, 0.06, rub); p.plate(floor(0, 3, 0), -w, w, -7.5, -5.74, 0, tone(c, 0.9)); // visor and roof
  for (const u of [-0.9, -0.3, 0.3, 0.9]) { p.boss(f, u - 0.07, u + 0.07, brow + 0.14, brow + 0.2, -0.2, -0.1, rub); new Pen(k, "lampAmber").plate(f, u - 0.055, u + 0.055, brow + 0.148, brow + 0.192, -0.097, [1, 1, 1]); }
  p.plate(f, -0.72, 0.72, 1.06, 1.5, 0.004, BLACK); for (let i = 0; i < 5; i++) p.boss(f, -0.7, 0.7, 1.08 + i * 0.084, 1.12 + i * 0.084, 0.004, 0.035, i === 2 ? STEEL : tone(STEEL, 0.55)); paintOn(p, f, "MULE", 0, 1.56, 0.1, pale, { middle: true }); // grille and what it's called
  p.boss(f, -w - 0.03, w + 0.03, 0.44, 0.94, -0.18, 0.09, mid, dark); p.plate(f, -0.5, 0.5, 0.5, 0.62, 0.093, BLACK); p.plate(f, -0.27, 0.27, 0.68, 0.8, 0.095, [0.6, 0.5, 0.1]); paintOn(p, f, `KLP ${no}`, 0, 0.71, 0.06, BLACK, { middle: true, lift: 0.098 });
  for (const e of [-1, 1]) { p.plate(f, e * 0.83 - 0.2, e * 0.83 + 0.2, 0.62, 0.86, 0.094, BLACK); const lamp = new Pen(k, "lampCool"); lamp.disc(f, e * 0.83 - 0.09, 0.74, 0.082, 0.1, [1, 1, 1], 12); lamp.disc(f, e * 0.83 + 0.1, 0.74, 0.06, 0.1, [0.7, 0.7, 0.7], 10); p.disc(f, e * 0.83 - 0.09, 0.74, 0.1, 0.103, STEEL, 12, 0.082); new Pen(k, "lampAmber").plate(f, e * 1.08 - 0.03, e * 1.08 + 0.03, 0.64, 0.84, 0.097, [1, 1, 1]); }
  const b = wall(0, 0, B, Math.PI); p.plate(b, -w, w, 0.72, 3.0, 0, low, c); g.plate(b, -0.6, 0.6, 2.1, 2.62, 0.004, [0.4, 0.4, 0.4]); p.boss(b, -0.5, -0.1, 1.24, 1.5, 0, 0.06, dark); for (const [u, h] of [[-0.4, RED], [-0.3, hue(0x3060b0)], [-0.2, YELLOW]] as const) { p.bar(b, u, 0.98, 1.3, 0.1, 0.018, h); p.cross(b, u - 0.01, u + 0.24, 0.98, 0.1, 0.018, h); }
  for (const [y0, y1, r, m] of [[1.2, 1.5, 0.05, STEEL], [1.5, 2.7, 0.085, tone(STEEL, 0.8)], [2.7, 3.25, 0.05, STEEL]] as const) lathe(k, "plating", [-0.92, y0, 5.46], [[r, 0], [r, y1 - y0]], { seg: 9, tint: m === STEEL ? 0xc0c4c4 : 0x8a8e8e }); for (let i = 0; i < 5; i++) p.plate(wall(-0.92, 1.7 + i * 0.2, 5.36, Math.PI), -0.05, 0.05, 0, 0.09, 0.003, BLACK);

  // ---- the trailer
  for (const e of [-1, 1]) {
    for (const z of [-6.2, -4.9, 2.9, 4.2]) wheel(k, e * 1.17, 0.5, z, 0.5, 0.34, e); const s = new Flank(p, e, 1.2); for (let z = -7.2; z < 4.6; z += 0.62) s.rect(z, z + 0.3, 1.08, 1.14, 0.003, Math.round((z + 7.2) / 0.62) % 2 ? RED : [0.6, 0.6, 0.58]);
    for (const [z0, z1] of [[-7, -4.1], [2.1, 5]] as const) { const m = [[z0, 0.78], [z0 + 0.12, 1.0], [z1 - 0.12, 1.0], [z1, 0.78], [z1, 0.72], [z0, 0.72]] as V2[]; s.shape([m[0]!, [z0 + 0.03, 0.78], [z0 + 0.14, 0.96], m[1]!], 0.01, rub); s.rect(z0 + 0.12, z1 - 0.12, 0.985, 1.02, 0.012, rub); }
    for (const y of [0.52, 0.76]) s.boss(-3.8, 1.7, y, y + 0.1, -0.06, -0.02, tone(STEEL, 0.7)); for (const z of [-3.6, -1.6, 0.4, 1.5]) s.boss(z, z + 0.06, 0.5, 1.02, -0.1, -0.05, mid); // so nobody goes under
    s.boss(-0.7, -0.5, 0.16, 1.02, -0.6, -0.42, STEEL); s.boss(-0.78, -0.42, 0.02, 0.16, -0.68, -0.36, mid); if (e > 0) s.boss(0.5, 1.3, 0.55, 1.0, -0.5, -0.12, hue(0x5a6266));
    t.boss(wall(e * 0.95, 0, -7.1, Math.PI), -0.27, 0.27, 0.2, 0.86, 0, 0.02, rub);
    const r = wall(e * 0.86, 0, -7.4, Math.PI); p.boss(r, -0.26, 0.26, 0.8, 0.98, 0, 0.05, BLACK); p.disc(r, -0.15, 0.89, 0.07, 0.054, RED, 10); new Pen(k, "neonRose").disc(r, -0.15, 0.89, 0.028, 0.057, [0.8, 0.8, 0.8], 6); p.disc(r, 0.02, 0.89, 0.07, 0.054, [0.6, 0.2, 0.01], 10); p.disc(r, 0.17, 0.89, 0.055, 0.054, [0.5, 0.5, 0.5], 8);
  }
  const r = wall(0, 0, -7.4, Math.PI); stripes(p, r, -1.18, 1.18, 1.04, 1.18, 0.004, [0.6, 0.6, 0.58], RED, 0.13); p.boss(r, -1.1, 1.1, 0.5, 0.62, -0.12, 0.02, hue(0xc8ccc8)); for (const e of [-1, 1]) p.boss(r, e * 0.55 - 0.04, e * 0.55 + 0.04, 0.6, 1.02, -0.1, -0.03, mid); p.plate(r, -0.24, 0.24, 0.8, 0.92, 0.006, [0.6, 0.5, 0.1]); p.boss(r, -0.26, 0.26, 0.78, 0.94, -0.03, 0.004, dark); paintOn(p, r, `T ${no * 7}`, 0, 0.83, 0.06, BLACK, { middle: true, lift: 0.01 });
  const lock = floor(0, 1.2, 0); if (!loaded) { const wood = new Pen(k, "wood"); wood.plate({ ...lock, su: no }, -1.08, -0.02, -4.9, 7.3, 0.004, hue(0xb8a48c)); wood.plate({ ...lock, su: no + 3.3 }, 0.02, 1.08, -4.9, 7.3, 0.004, hue(0xa8957e)); for (const z of [-7.1, -1.2, 4.7]) { p.plate(lock, -1.1, 1.1, -z - 0.16, -z + 0.16, 0.008, mid); for (const e of [-1, 1]) { p.boss(lock, e * 1.02 - 0.08, e * 1.02 + 0.08, -z - 0.1, -z + 0.1, 0.008, 0.05, YELLOW); p.boss(lock, e * 1.02 - 0.03, e * 1.02 + 0.03, -z - 0.06, -z + 0.06, 0.05, 0.1, STEEL); } } }
}
/** A crane driver's cab: posts, a roof, a low wall, and windows set back in it. */
export function cabin(k: Kit, x: number, y: number, z: number, w: number, h: number, d: number, tint: number) {
  const p = new Pen(k, "paint"), g = new Pen(k, "glass"), c = hue(tint), q = 0.09, sill = h * 0.34; brick(p, x, y, z, w, sill, d, c, "", tone(c, 0.7)); brick(p, x, y + h - 0.14, z, w + 0.16, 0.14, d + 0.16, tone(c, 0.8), ""); brick(p, x, y + h, z, w * 0.5, 0.16, d * 0.4, tone(c, 0.6), "y");
  for (const a of [-1, 1]) for (const b of [-1, 1]) brick(p, x + a * (w / 2 - q / 2), y + sill, z + b * (d / 2 - q / 2), q, h - sill - 0.14, q, c, "yY");
  for (let i = 0; i < 4; i++) { const yaw = (i * Math.PI) / 2, X = i % 2, f = wall(x + (X ? (i === 1 ? 1 : -1) * (w / 2) : 0), y, z + (X ? 0 : (i ? -1 : 1) * (d / 2)), yaw), m = (X ? d : w) / 2 - q; g.plate(f, -m, m, sill, h - 0.14, -0.06, [0.5, 0.5, 0.5]); p.boss(f, -0.025, 0.025, sill, h - 0.14, -0.06, -0.02, tone(c, 0.7)); p.plate(f, -m - q, m + q, sill * 0.4, sill * 0.56, 0.003, BLACK); }
}
/** The foot of a crane: a beam 5 m long with four flanged wheels in it, and a buffer on each end. */
export function bogie(k: Kit, x: number, y: number, z: number, tint: number) {
  const p = new Pen(k, "paint"), c = hue(tint), low = tone(c, 0.6), W = 0.95, H = 0.95; brick(p, x, y, z, W, H, 5, c, "", low);
  for (const e of [-1, 1]) { const s = new Flank(p, e, W / 2, [x, y, z]); for (const q of [-1.9, -0.65, 0.65, 1.9]) { const u = -e * q; p.shape(s.f, [[u - 0.4, 0], [u + 0.4, 0], [u + 0.4, 0.3], [u + 0.2, 0.52], [u - 0.2, 0.52], [u - 0.4, 0.3]], 0.004, BLACK); p.stud(s.f, u, 0.04, 0.33, 0, 0.07, STEEL, 16, 0.31); p.stud(s.f, u, 0.04, 0.11, 0.07, 0.13, YELLOW, 8); } for (const q of [-1.27, 0, 1.27]) { s.boss(q - 0.13, q + 0.13, 0.06, 0.7, 0, 0.05, low); bolts(p, s.f, -e * q, -e * q, 0.6, 1, 0.05, STEEL, 0.03); } s.rect(-2.4, 2.4, 0.76, 0.82, 0.003, YELLOW);
    const f = wall(x, y, z + e * 2.5, e > 0 ? 0 : Math.PI); stripes(p, f, -W / 2, W / 2, 0.02, 0.93, 0.003); p.stud(f, 0, 0.45, 0.17, 0, 0.1, STEEL, 10); p.stud(f, 0, 0.45, 0.21, 0.1, 0.24, BLACK, 12, 0.17); beacon(k, x, y + H, z + e * 2.32); }
}
/** What makes a crane's leg more than a post: a bolted joint, stripes a lorry can see, its number, what it may lift and a box to stop it with. */
export function leg(k: Kit, x: number, y: number, z: number, w: number, tint: number, name: string, inside: number) {
  const p = new Pen(k, "paint"), c = hue(tint), h = w / 2; for (const at of [y + 1.35, y + 4.1]) { brick(p, x, at, z, w + 0.16, 0.12, w + 0.16, tone(c, 0.75), ""); if (at < 4) for (let i = 0; i < 4; i++) bolts(p, floor(x, at + 0.12, z, (i * Math.PI) / 2), -h, h, h + 0.03, 4, 0, STEEL, 0.024); }
  for (let i = 0; i < 4; i++) { const yaw = (i * Math.PI) / 2, f = wall(x + Math.sin(yaw) * h, y, z + Math.cos(yaw) * h, yaw); stripes(p, f, -h + 0.02, h - 0.02, 0.06, 0.86, 0.004); if (i % 2) paintOn(p, f, name, 0, 2.6, 0.62, CREAM, { middle: true, weight: 0.17 }); }
  const f = wall(x, y, z + inside * h, inside > 0 ? 0 : Math.PI); p.boss(f, -0.24, 0.24, 0.2, 0.92, 0, 0.16, hue(0xa8aca8)); p.plate(f, -0.2, 0.2, 0.24, 0.88, 0.163, hue(0x8a9090)); p.stud(f, 0, 0.7, 0.085, 0.163, 0.175, YELLOW, 10); p.stud(f, 0, 0.7, 0.05, 0.175, 0.225, RED, 10); for (const [u, q] of [[-0.1, [0.03, 0.3, 0.08]], [0.1, STEEL]] as const) p.stud(f, u, 0.48, 0.03, 0.163, 0.185, q, 8); p.bar(f, 0, 0.92, 3.4, 0.03, 0.025, BLACK); paintOn(p, f, "STOP", 0, 0.32, 0.07, BLACK, { middle: true, lift: 0.166 });
}
/** An open skip of pressed steel with something in it. */
export function bin(k: Kit, x: number, z: number, w: number, h: number, d: number, tint: number, roll: (i: number) => number) {
  const p = new Pen(k, "paint"), r = new Pen(k, "rust"), c = hue(tint), low = tone(c, 0.6), in_ = 0.08; brick(p, x, 0.1, z, w, h - 0.1, d, c, "yY", low); for (const a of [-1, 1]) brick(p, x + a * (w / 2 - 0.14), 0, z, 0.12, 0.1, d, BLACK, "yY");
  for (let i = 0; i < 4; i++) { const X = i % 2, yaw = (i * Math.PI) / 2, f = wall(x + (Math.sin(yaw) * w) / 2, 0, z + (Math.cos(yaw) * d) / 2, yaw), m = (X ? d : w) / 2; for (let j = 0; j < 4; j++) { const u = -m + 0.1 + ((2 * m - 0.2) * j) / 3; p.boss(f, u - 0.035, u + 0.035, 0.1, h - 0.1, 0, 0.04, c, low); } p.boss(f, -m - 0.04, m + 0.04, h - 0.1, h, 0, 0.05, tone(c, 1.05)); const g = wall(x - Math.sin(yaw) * (w / 2 - in_), 0, z - Math.cos(yaw) * (d / 2 - in_), yaw); p.plate(g, -m, m, h - 0.32, h, 0, low, c); if (!i || i === 2) paintOn(p, f, "LOCKS", 0, 0.42, 0.2, BLACK, { middle: true, lift: 0.045 }); }
  const lid = floor(x, h, z), W = w / 2, D = d / 2; for (const [a, b, e, g] of [[-W, W, -D, -D + in_], [-W, W, D - in_, D], [-W, -W + in_, -D + in_, D - in_], [W - in_, W, -D + in_, D - in_]] as const) p.plate(lid, a, b, e, g, 0, c); r.plate(lid, -W, W, -D, D, -0.24, [0.3, 0.26, 0.24]);
  for (let i = 0; i < 13; i++) { const u = (roll(i) - 0.5) * (w - 0.42), v = (roll(i + 20) - 0.5) * (d - 0.42), at = floor(x + u, h - 0.2 + roll(i + 40) * 0.08, z + v, roll(i + 60) * 6); r.boss(at, -0.09, 0.09, -0.055, 0.055, -0.1, 0.03, [0.8, 0.7, 0.62]); r.boss(at, -0.035, 0.035, -0.03, 0.03, 0.03, 0.12, [1, 0.8, 0.5]); if (i % 3 === 0) p.boss(at, 0.09, 0.26, -0.014, 0.014, -0.02, 0.01, YELLOW); }
}
/** A tyre hung flat against a wall on two chains. */
export function fender(k: Kit, f: Sheet, u: number, v: number, r = 0.42) { const at: V3 = [f.o[0] + f.u[0] * u + f.n[0] * 0.01, f.o[1] + v, f.o[2] + f.u[2] * u + f.n[2] * 0.01]; lathe(k, "tyre", at, [[r, 0], [r, 0.15], [r * 0.86, 0.22], [r * 0.56, 0.2], [r * 0.52, 0.04]], { seg: 16, tint: 0xc8c8c8, yaw: Math.atan2(f.n[0], f.n[2]), pitch: Math.PI / 2 }); const p = new Pen(k, "paint"); p.disc(f, u, v, r * 0.56, 0.012, BLACK, 10); for (const e of [-1, 1]) for (let i = 0; i < 4; i++) { const a = v + r * 0.8 + i * 0.13; p.boss(f, u + e * 0.2 - (i % 2 ? 0.012 : 0.028), u + e * 0.2 + (i % 2 ? 0.012 : 0.028), a, a + 0.12, 0.01, i % 2 ? 0.06 : 0.03, hue(0x6a5a50)); } }
/** A window you can look at but not through: frame, bars, sill, and light behind. */
export function pane(k: Kit, f: Sheet, u0: number, u1: number, v0: number, v1: number, frame: Ink, bars = 2, blind = 0) {
  const p = new Pen(k, "paint"), w = new Pen(k, "winWarm"), b = 0.055; w.plate(f, u0, u1, v0, v1, 0.004, [1, 1, 1]); { const m = (u0 + u1) / 2, dim: Ink = [0.05, 0.03, 0.02], far: Ink = [0.3, 0.17, 0.07], H = v1 - v0, r = (Math.abs(f.o[0] * 3.1 + f.o[2] * 7.7 + u0 * 5) % 1) * 0.3; p.plate(f, u0, u1, v0, v0 + H * 0.16, 0.0055, dim); p.plate(f, u0 + 0.06 + r, u0 + 0.3 + r, v0 + H * 0.16, v0 + H * 0.66, 0.005, far); p.plate(f, m + 0.1, m + 0.36, v0 + H * 0.55, v0 + H * 0.85, 0.005, far); p.shape(f, [[m + r * 0.4, v0 + H * 0.4], [m + 0.2 + r * 0.4, v0 + H * 0.4], [m + 0.14 + r * 0.4, v0 + H * 0.54], [m + 0.06 + r * 0.4, v0 + H * 0.54]], 0.0055, dim); p.plate(f, m + 0.09 + r * 0.4, m + 0.11 + r * 0.4, v0 + H * 0.16, v0 + H * 0.4, 0.0055, dim); p.plate(f, u1 - 0.2, u1 - 0.12, v0 + H * 0.16, v0 + H * 0.27, 0.0055, dim); } /* what stands inside: a cupboard, a lamp, a calendar, a mug */ for (const [a, c, d, e] of [[u0 - b, u0, v0, v1], [u1, u1 + b, v0, v1], [u0 - b, u1 + b, v1, v1 + b]] as const) p.boss(f, a, c, d, e, 0, 0.05, frame); p.boss(f, u0 - b - 0.04, u1 + b + 0.04, v0 - b, v0, 0, 0.1, tone(frame, 1.15)); for (let i = 1; i <= bars; i++) { const u = u0 + ((u1 - u0) * i) / (bars + 1); p.boss(f, u - 0.018, u + 0.018, v0, v1, 0.004, 0.035, frame); }
  if (blind) for (let i = 0; i < blind; i++) { const v = v1 - 0.03 - i * 0.06; p.plate(f, u0, u1, v - 0.032, v, 0.008, hue(0xc8c0a8)); }
}
/** A steel or wooden door seen shut: frame, leaf, two sunk panels, handle, hinges, kick plate and a step. */
export function door(k: Kit, f: Sheet, u: number, w: number, h: number, tint: number, sign?: string) {
  const p = new Pen(k, "paint"), c = hue(tint), a = u - w / 2, b = u + w / 2, dark = tone(c, 0.55); for (const [q, r, s, t] of [[a - 0.07, a, 0, h + 0.07], [b, b + 0.07, 0, h + 0.07], [a, b, h, h + 0.07]] as const) p.boss(f, q, r, s, t, 0, 0.06, tone(c, 0.75)); p.plate(f, a, b, 0, h, 0.012, tone(c, 0.7), c); p.boss(f, a - 0.07, b + 0.07, 0, 0.05, 0, 0.12, STEEL);
  for (const [v0, v1] of [[0.38, h * 0.46], [h * 0.52, h - 0.16]] as const) { p.plate(f, a + 0.12, b - 0.12, v0, v1, 0.015, dark); p.plate(f, a + 0.135, b - 0.12, v0, v1 - 0.015, 0.017, tone(c, 0.9)); } p.plate(f, a + 0.04, b - 0.04, 0.07, 0.3, 0.018, tone(STEEL, 0.8)); p.boss(f, b - 0.1, b - 0.05, h * 0.46, h * 0.55, 0.012, 0.03, STEEL); p.boss(f, b - 0.2, b - 0.06, h * 0.5, h * 0.5 + 0.025, 0.045, 0.07, STEEL); for (const v of [0.25, h - 0.35]) p.boss(f, a - 0.012, a + 0.02, v, v + 0.12, 0.012, 0.035, dark);
  if (sign) { p.boss(f, u - 0.26, u + 0.26, h * 0.7, h * 0.7 + 0.16, 0.017, 0.028, CREAM); paintOn(p, f, sign, u, h * 0.7 + 0.045, 0.075, BLACK, { middle: true, lift: 0.031 }); }
}
/** A round window in a bolted rim. */
export function porthole(k: Kit, f: Sheet, u: number, v: number, r: number, lit = true) { const p = new Pen(k, "paint"); p.stud(f, u, v, r, 0, 0.05, hue(0x8a7a4a), 18); new Pen(k, lit ? "winWarm" : "glass").disc(f, u, v, r * 0.76, 0.053, [1, 1, 1], 16); p.disc(f, u, v, r * 0.8, 0.056, BLACK, 18, r * 0.74); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; p.disc(f, u + Math.cos(a) * r * 0.9, v + Math.sin(a) * r * 0.9, 0.018, 0.054, BLACK, 5); } }
/** A ship's door: round corners, dogs to clamp it, a wheel and a high sill. */
export function hatch(k: Kit, f: Sheet, u: number, v: number, w: number, h: number, tint: number) {
  const p = new Pen(k, "paint"), c = hue(tint), pts = (m: number): V2[] => { const W = w / 2 + m, H = h + m, q = 0.2; return [[u - W + q, v - m], [u + W - q, v - m], [u + W, v - m + q], [u + W, v + H - q], [u + W - q, v + H], [u - W + q, v + H], [u - W, v + H - q], [u - W, v - m + q]]; }; p.shape(f, pts(0.09), 0.012, tone(c, 0.55)); p.shape(f, pts(0.03), 0.02, BLACK); p.shape(f, pts(0), 0.035, c); p.shape(f, pts(-0.16), 0.038, tone(c, 0.82)); p.shape(f, pts(-0.18), 0.041, c);
  for (const e of [-1, 1]) for (const q of [0.24, 0.52, 0.8]) p.boss(f, u + e * (w / 2 + 0.02) - 0.075, u + e * (w / 2 + 0.02) + 0.075, v + h * q, v + h * q + 0.045, 0.035, 0.08, STEEL); p.disc(f, u, v + h * 0.52, 0.19, 0.12, STEEL, 16, 0.155); for (const q of [0, Math.PI / 2]) { const [a, b] = q ? [0.016, 0.16] : [0.16, 0.016]; p.plate(f, u - a, u + a, v + h * 0.52 - b, v + h * 0.52 + b, 0.118, STEEL); } p.stud(f, u, v + h * 0.52, 0.04, 0.04, 0.13, STEEL, 8); p.boss(f, u - w / 2, u + w / 2, v - 0.14, v - 0.1, 0, 0.1, STEEL);
}
/** Ribs along a slab of steel, all round, with eyes to lift it by. Its middle is at x, z and it goes from y0 to y1. */
export function ribbed(k: Kit, x: number, z: number, w: number, d: number, y0: number, y1: number, tint: number, gap: number, name?: string, sides: readonly number[] = [0, 1, 2, 3]) {
  const p = new Pen(k, "shipPaint"), c = hue(tint, 0.92), low = tone(c, 0.7), W = w / 2, D = d / 2; for (const i of sides) { const yaw = (i * Math.PI) / 2, X = i % 2, m = X ? D : W, f = wall(x + Math.sin(yaw) * W, 0, z + Math.cos(yaw) * D, yaw), n = Math.round((2 * m) / gap); p.boss(f, -m, m, y1 - 0.07, y1 - 0.01, 0, 0.05, c, low); for (let j = 0; j <= n; j++) { const u = -m + 0.08 + ((2 * m - 0.16) * j) / n; p.plate(f, u - 0.03, u + 0.03, y0, y1 - 0.07, 0.05, low, c); for (const e of [-1, 1]) { const s: Sheet = { ...f, o: [f.o[0] + f.u[0] * (u + e * 0.03), 0, f.o[2] + f.u[2] * (u + e * 0.03)], u: [-e * f.n[0], 0, -e * f.n[2]], n: [e * f.u[0], 0, e * f.u[2]] }; p.plate(s, e > 0 ? -0.05 : 0, e > 0 ? 0 : 0.05, y0, y1 - 0.07, 0, low); } } if (name && i % 2) paintOn(p, f, name, 0, y0 + (y1 - y0) * 0.3, (y1 - y0) * 0.42, YELLOW, { middle: true, lift: 0.056 }); }
}
/** A mushroom vent: a pipe through the deck with a hood over it and a wheel to shut it. */
export function vent(k: Kit, x: number, y: number, z: number, tint: number) { lathe(k, "shipPaint", [x, y, z], [[0.44, 0], [0.44, 0.03], [0.3, 0.04], [0.3, 0.98], [0.28, 1.0], [0.44, 0.96], [0.48, 1.0], [0.46, 1.1], [0.3, 1.19], [0, 1.22]], { seg: 16, tint }); lathe(k, "paint", [x, y + 1.21, z], [[0.03, 0], [0.03, 0.07], [0.14, 0.08], [0.14, 0.1], [0, 0.1]], { seg: 10, tint: 0xb03a2a }); const p = new Pen(k, "paint"); for (let i = 0; i < 8; i++) p.stud(floor(x, y + 0.03, z), Math.cos(i * 0.785) * 0.38, Math.sin(i * 0.785) * 0.38, 0.02, 0, 0.02, STEEL, 5); }
