/** What the two climbable turbines look like. Everything here is only drawn: the plain shapes in `combine.ts` are what stops feet and bullets. */
import type { Kit } from "../../kit";
import { block8 } from "../../shapes";
import { bar } from "./bits";
import { paint, pole, type V2, type V3 } from "../../parts/forms";
import { bird, write } from "../../parts/odds";
import { blend, lathe, luck, stain, type Lathe } from "../../parts/hand";
import { loft, noise } from "../../parts/mesh";

const WHITE = 0xeef0ec, DARK = 0x3c454a, TAU = Math.PI * 2;

/** The mast in three rolled cans, with the flanges they're bolted by, a door at the foot and a lamp over it. `r` is how wide it is `h` up. */
export function mast(g: Kit, high: number, r: (h: number) => number, band: number) {
  const joints = [0.02, 7.1, 14.1, high - 0.1], tone: Lathe["tint"] = (u, j) => { const n = 0.86 + 0.14 * noise(u * 14, j * 3.7); return [n * 0.84, n * 0.86, n * 0.83]; };
  for (let i = 0; i < 3; i++) lathe(g, "shipPaint", [0, 0, 0], [[r(joints[i]!), joints[i]!], [r(joints[i]! + 3.4), joints[i]! + 3.4], [r(joints[i + 1]!), joints[i + 1]!]], { seg: 32, tint: tone });
  for (const h of joints.slice(1, 3)) lathe(g, "shipPaint", [0, h - 0.06, 0], [[r(h), -0.05], [r(h) + 0.045, 0], [r(h) + 0.045, 0.09], [r(h), 0.14]], { seg: 24, tint: 0xb8c0c0 });
  lathe(g, "shipPaint", [0, 0, 0], [[r(0) + 0.2, 0], [r(0) + 0.2, 0.06], [r(0), 0.1]], { seg: 24, tint: 0x9aa4a6 }); for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU; g.cyl("plating", Math.cos(a) * (r(0) + 0.12), 0.05, Math.sin(a) * (r(0) + 0.12), 0.035, 0.03, 0.07, 5, { tint: 0x8a9296 }); }
  lathe(g, "shipPaint", [0, 0, 0], [[r(3) + 0.012, 3], [r(3.9) + 0.012, 3.9]], { seg: 32, tint: band });
  // the way in, for whoever used to look after it: a steel door proud of the curve, two steps up to it
  const a = 0.35, c = Math.cos(a), s = Math.sin(a), R = r(1.2) + 0.03, P = (u: number, y: number, o: number): V3 => [c * (R + o) - s * u, y, s * (R + o) + c * u], yaw = -a + Math.PI / 2, slab = (u: number, y: number, o: number, w: number, h: number, d: number, tint: number, surf: "shipPaint" | "tread" | "tyre" = "shipPaint") => g.box(surf, ...P(u, y, o), w, h, d, { yaw, tint, bevel: 0 });
  slab(0, 0.3, 0.03, 1.06, 2.02, 0.3, 0xc4cccc); slab(0, 0.36, 0.08, 0.86, 1.88, 0.24, band); slab(0, 1.7, 0.21, 0.5, 0.24, 0.02, 0x2a3034, "tyre"); slab(-0.33, 1.2, 0.24, 0.05, 0.2, 0.07, 0x20262a, "tyre"); for (const y of [0.6, 1.9]) slab(0.42, y, 0.21, 0.05, 0.16, 0.05, DARK); slab(0, 0.0, 0.42, 1.0, 0.15, 0.6, 0xffffff, "tread"); slab(0, 0.15, 0.3, 1.0, 0.15, 0.34, 0xffffff, "tread"); slab(0, 2.4, 0.18, 0.24, 0.12, 0.3, DARK);
  slab(0, 1.36, 0.205, 0.26, 0.2, 0.012, 0xf0c832); write(g, "NO", P(0, 1.46, 0.216), [-s, 0, c], [0, 1, 0], 0.11, 0x20242a, { middle: true });
}
/** The housing on top. `rooms` are its side walls, from `p` to `q` along z, which each have a slot to shoot through. */
export function housing(g: Kit, H: number, W: number, z0: number, z1: number, rooms: readonly (readonly [side: number, p: number, q: number])[], band: number, name: string) {
  const white = (k: Kit, x0: number, x1: number, y0: number, y1: number, a: number, b: number, bevel = 0) => k.slab("shipPaint", x0, x1, y0, y1, a, b, { bevel, tint: WHITE }), l = luck([0, H, 0], 3);
  stain(g, () => {
    for (const [s, p, q] of rooms) {
      const X = (d: number) => s * (W + d), put = (d0: number, d1: number, y0: number, y1: number, a: number, b: number) => white(g, Math.min(X(d0), X(d1)), Math.max(X(d0), X(d1)), H + y0, H + y1, a, b);
      put(-0.07, 0.07, -0.3, 1.0, p, q); put(-0.07, 0.07, 2.0, 2.5, p, q); for (const v of [p, q - 0.14]) if (q - p > 0.3 || v === p) put(-0.068, 0.068, 1, 2, v, v + 0.14);
      // a rolled lip along the sill, so elbows don't get cut
      for (const [y, t] of [[0.98, 0x343c40], [1.975, 0x343c40]] as const) g.slab("tyre", s * W - 0.1, s * W + 0.1, H + y, H + y + 0.045, p + 0.14, q - 0.14, { bevel: 0, tint: t });
      // pressed ribs inside, the seams between panels outside, and the farm's stripe
      for (let v = p + 0.7; v < q - 0.3; v += 0.95) { g.box("shipPaint", s * (W - 0.1), H + 0.03, v, 0.07, 0.94, 0.09, { bevel: 0, tint: 0xb4bebe }); g.box("tyre", s * (W + 0.071), H - 0.28, v, 0.006, 1.26, 0.018, { bevel: 0, tint: 0x6a7478 }); }
      g.slab("shipPaint", s > 0 ? W + 0.07 : -W - 0.078, s > 0 ? W + 0.078 : -W - 0.07, H + 0.1, H + 0.32, p, q, { bevel: 0, tint: band });
    }
    white(g, -W, W, H - 0.3, H + 2.5, z0 - 0.08, z0 + 0.08); white(g, -W, W, H - 0.3, H + 1, z1 - 0.08, z1 + 0.08); g.slab("tyre", -W + 0.1, W - 0.1, H + 0.99, H + 1.035, z1 - 0.1, z1 + 0.1, { bevel: 0, tint: 0x343c40 });
    white(g, -W - 0.12, W + 0.12, H + 2.5, H + 2.66, z0 - 0.1, z1 + 0.15, 0.05); for (let v = z0 + 1.2; v < z1; v += 1.55) g.box("shipPaint", 0, H + 2.42, v, W * 2 - 0.1, 0.09, 0.1, { bevel: 0, tint: 0xb4bebe });
    // its belly: tapered, bolted to the ring it used to turn on
    block8(g, "shipPaint", [[-W + 0.3, H - 0.62, z0 + 0.5], [W - 0.3, H - 0.62, z0 + 0.5], [W - 0.3, H - 0.62, z1 - 0.5], [-W + 0.3, H - 0.62, z1 - 0.5], [-W, H - 0.2, z0], [W, H - 0.2, z0], [W, H - 0.2, z1], [-W, H - 0.2, z1]], 0xd4dada);
  }, ([x, y, z]) => { const t = Math.max(0, noise(z * 1.6 + 9, x + y * 0.35) - 0.5) * 0.42; return [1 - t, 1 - t * 1.05, 1 - t * 1.25]; });
  for (const s of [-1, 1]) write(g, name, [s * (W + 0.082), H + 0.62, -3.15], [0, 0, -s], [0, 1, 0], 0.4, band, { middle: true, thick: 0.07 });
  // what turned the blades into power fills the nose, behind a guard: main shaft, gearbox, brake and generator
  const deep = z0 + 0.12, iron = { bevel: 0, tint: 0x55636a } as const; g.box("shipPaint", 0, H + 0.03, deep + 0.36, 2.2, 0.34, 0.62, iron); lathe(g, "shipPaint", [0, H + 1.3, deep], [[0.62, 0], [0.62, 0.1], [0.4, 0.16], [0.4, 0.34]], { seg: 14, pitch: Math.PI / 2, tint: 0xa8b2b4 }); g.box("shipPaint", 0, H + 0.37, deep + 0.5, 1.5, 1.3, 0.34, { bevel: 0.05, tint: 0x4f7a78 }); lathe(g, "shipPaint", [0, H + 1.12, deep + 0.67], [[0.42, 0], [0.42, 0.05], [0.16, 0.08], [0.13, 0.17], [0, 0.17]], { seg: 14, pitch: Math.PI / 2, tint: 0x6a9490 });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; g.cyl("plating", Math.cos(a) * 0.34, H + 1.12 + Math.sin(a) * 0.34, deep + 0.7, 0.028, 0.028, 0.035, 5, { pitch: Math.PI / 2, tint: 0xb0b8ba }); }
  for (const e of [-1, 1]) { pole(g, paint("plating", 0x8a9498), [e * 1.05, H + 0.4, deep + 0.3], [e * 1.05, H + 2.42, deep + 0.3], 0.05, false, 7); pole(g, paint("tyre", 0x2a2e30), [e * 0.5, H + 1.66, deep + 0.5], [e * 0.95, H + 2.4, deep + 0.42], 0.03, false, 5); }
  g.slab("shipPaint", -W + 0.08, W - 0.08, H + 0.86, H + 0.93, deep + 0.86, deep + 0.92, { bevel: 0, tint: 0xe0b430 }); g.slab("shipPaint", -W + 0.08, W - 0.08, H + 0.42, H + 0.48, deep + 0.86, deep + 0.92, { bevel: 0, tint: 0xe0b430 }); for (const e of [-1.3, 0, 1.3]) g.box("shipPaint", e, H + 0.03, deep + 0.89, 0.06, 0.88, 0.05, { bevel: 0, tint: 0xe0b430 });
  // the switch box stands where the handrail outside is bolted through the wall
  g.box("shipPaint", 1.27, H + 0.03, -1.56, 0.4, 1.5, 0.72, { bevel: 0.02, tint: 0x9aa8a4 }); g.box("shipPaint", 1.062, H + 0.12, -1.56, 0.016, 1.32, 0.62, { bevel: 0, tint: 0xb0bcb8 }); g.box("tyre", 1.045, H + 0.75, -1.8, 0.03, 0.16, 0.05, { bevel: 0, tint: 0x20262a }); for (const [i, t] of [0xb8382c, 0x4a8a4a, 0xe0b430].entries()) g.cyl("paint", 1.052, H + 1.22, -1.72 + i * 0.14, 0.028, 0.028, 0.03, 7, { roll: Math.PI / 2, tint: t });
  // cables along the wall and a line of washing pegs nobody can explain
  for (const [i, t] of [0x2a2e30, 0xb8502c].entries()) pole(g, paint("tyre", t), [-W + 0.13 + i * 0.06, H + 2.36, z0 + 0.3], [-W + 0.13 + i * 0.06, H + 2.36, -1.2], 0.022, false, 5);
  // what stands on the floor at the back, and on the roof
  crate(g, [0, H + 0.03, 4], 1.3, 0.95, 0.9, 0x5a7a6a); fan(g, [-0.8, H + 2.66, 3.2], 0.8, 0.95, 1.4); hatch(g, [0.7, H + 2.66, -2.6], 1.1, 0.6, 1);
  pole(g, paint("plating", 0xa8b0b2), [1.35, H + 2.66, 4.2], [1.35, H + 4.1, 4.2], 0.025, false, 6); g.box("plating", 1.35, H + 4.08, 4.2, 0.5, 0.03, 0.03, { bevel: 0, tint: 0xa8b0b2 }); for (const e of [0, 2.09, 4.19]) g.box("shipPaint", 1.12 + Math.cos(e) * 0.1, H + 4.12, 4.2 + Math.sin(e) * 0.1, 0.09, 0.07, 0.07, { bevel: 0, tint: 0xd8483a }); g.box("shipPaint", 1.7, H + 4.12, 4.2, 0.34, 0.14, 0.012, { bevel: 0, tint: 0xd8483a }); if (l.one(2)) bird(g, [1.35, H + 4.11, 4.2], l(0, 6), 1.2);
}
/** The hydraulics: a tank with a filler, a pump lying on it, its valves, and a tray to catch what leaks. */
function crate(g: Kit, [x, y, z]: V3, w: number, h: number, d: number, tint: number) {
  g.box("shipPaint", x, y, z, w, 0.07, d, { bevel: 0, tint: DARK }); g.box("shipPaint", x, y + 0.07, z, w - 0.08, h - 0.33, d - 0.08, { bevel: 0.03, tint }); for (const e of [-0.32, 0.32]) g.box("shipPaint", x + e, y + 0.14, z - d / 2 + 0.035, 0.5, h - 0.48, 0.02, { bevel: 0, tint: blend(tint, 0xffffff, 0.16) });
  lathe(g, "plating", [x - w / 2 + 0.16, y + h - 0.13, z + 0.12], [[0, 0], [0.13, 0], [0.13, 0.52], [0.07, 0.58], [0.07, 0.74], [0, 0.74]], { seg: 9, roll: -Math.PI / 2, tint: 0xa0a8a8 }); lathe(g, "shipPaint", [x + 0.44, y + h - 0.27, z - 0.2], [[0.07, 0], [0.07, 0.12], [0.09, 0.12], [0.09, 0.17], [0, 0.18]], { seg: 9, tint: 0xd8a030 }); g.box("plating", x + 0.44, y + h - 0.27, z + 0.2, 0.2, 0.2, 0.2, { bevel: 0, tint: 0x8a9498 });
  for (const e of [-0.06, 0.06]) pole(g, paint("tyre", 0x24282a), [x + 0.44 + e, y + h - 0.1, z + 0.2], [x + 0.2 + e, y + h - 0.02, z + 0.2], 0.022, false, 5); g.cyl("lens", x - 0.32, y + 0.52, z - d / 2 + 0.01, 0.05, 0.05, 0.02, 10, { pitch: -Math.PI / 2, tint: 0xf0ece0 }); g.box("tyre", x + 0.14, y + 0.4, z - d / 2 + 0.01, 0.03, 0.12, 0.04, { bevel: 0, tint: 0x20262a });
}
/** The oil cooler: slats all round and a fan under a guard. */
function fan(g: Kit, [x, y, z]: V3, w: number, h: number, d: number) {
  g.box("shipPaint", x, y, z, w - 0.06, h - 0.1, d - 0.06, { bevel: 0, tint: 0x6a757a }); for (let i = 0; i < 6; i++) g.box("shipPaint", x, y + 0.1 + i * 0.125, z, w, 0.06, d, { bevel: 0, tint: 0xd4dad8 }); g.box("shipPaint", x, y + h - 0.1, z, w + 0.04, 0.1, d + 0.04, { bevel: 0.02, tint: 0xd8dedc });
  for (const e of [-0.33, 0.33]) { g.cyl("tyre", x, y + h - 0.001, z + e, 0.29, 0.29, 0.008, 14, { tint: 0x23282b }); for (let i = 0; i < 3; i++) g.box("plating", x, y + h + 0.012, z + e, 0.58, 0.012, 0.018, { yaw: (i / 3) * Math.PI, bevel: 0, tint: 0xb0b8ba }); }
}
/** A way out on to the roof: a coaming, a lid with a handle and hinges. */
function hatch(g: Kit, [x, y, z]: V3, w: number, h: number, d: number) { g.box("shipPaint", x, y, z, w - 0.1, h - 0.08, d - 0.1, { bevel: 0, tint: 0xc4cccc }); g.box("shipPaint", x, y + h - 0.09, z, w, 0.09, d, { bevel: 0.02, tint: 0xe0b430 }); g.box("plating", x, y + h, z + 0.28, 0.3, 0.035, 0.035, { bevel: 0, tint: 0x8a9296 }); for (const e of [-0.36, 0.36]) g.box("plating", x + e, y + h - 0.12, z - d / 2 - 0.01, 0.12, 0.13, 0.04, { bevel: 0, tint: 0x8a9296 }); }

/** A blade lying along `a` from the hub: thick and round at the root, a wing the rest of the way. Its flat side is up, and the red bands near the tip are for aeroplanes. */
export function rotor(g: Kit, hy: number, hz: number, stations: V3[], tips: number) {
  const AIR: V2[] = [[-1, 0], [-0.88, 0.34], [-0.45, 0.5], [0.35, 0.5], [1, 0.1], [0.35, -0.4], [-0.45, -0.5], [-0.88, -0.36]], S = [...stations.slice(0, 2), ...[0.33, 0.67].map((t): V3 => [0, 1, 2].map((i) => stations[1]![i as 0]! + (stations[2]![i as 0]! - stations[1]![i as 0]!) * t) as V3), stations[2]!, [13, 1.12, 0.26], [14.2, 1.0, 0.24], stations[3]!, [16.9, 0.36, 0.1]] as V3[];
  for (const [n, a] of [0, TAU / 3, (TAU * 2) / 3].entries()) {
    const c = Math.cos(a), s = Math.sin(a), ring = ([r, wide, thin]: V3, i: number) => AIR.map(([d, v]): V3 => { const round = i ? 1 : 0.94, w = v * thin * round; return [c * r - s * w, hy + s * r + c * w, hz + d * wide * 0.5]; });
    stain(g, () => loft(g, "shipPaint", S.map(ring), { solid: false, soup: false, crease: 0.55, sharp: true, tint: (_, j) => { const red = n && (j === 5 || j === 7), f = (S[j]![0] > 9 ? 0.8 : 0.86); return red ? [0.62, 0.065, 0.04] : [f, f, f * 0.98]; } }), ([x, y, z]) => { const r = Math.hypot(x, y - hy); return r > 0.6 ? 1 - 0.28 * Math.max(0, noise(r * 0.9 + n * 5, (z - hz) * 2.4) - 0.45) - (z < hz - 0.3 ? 0.1 : 0) : 0.9; });
    lathe(g, "shipPaint", [c * 0.95, hy + s * 0.95, hz], [[0.52, 0], [0.56, 0.05], [0.56, 0.17], [0.46, 0.22]], { seg: 14, roll: a - Math.PI / 2, tint: 0x7a868a }); if (tips) bar(g, "tyre", [c * 4, hy + s * 4 + c * 0.2, hz + 0.45], [c * 9.4, hy + s * 9.4 + c * 0.155, hz + 0.42], 0.05, 0.012, 0x6a7478);
  }
  // the hub, with its nose pointing out over the field
  lathe(g, "shipPaint", [0, hy, hz + 0.86], [[0.78, 0], [1.05, 0.25], [1.08, 0.9], [1.0, 1.32], [0.74, 1.72], [0.36, 1.95], [0, 2.02]], { seg: 24, pitch: -Math.PI / 2, tint: WHITE });
}
