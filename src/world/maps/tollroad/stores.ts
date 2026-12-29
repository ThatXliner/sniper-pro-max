/** What the bridge's painters and fitters keep their things in. Each is drawn where a plain box stops feet and bullets, so give it that box's own size. Its front faces +z of `yaw`. */
import type { Kit } from "../../kit";
import { crumbles, loose, painted } from "../../parts/loose";
import { lathe, luck, near, own, pare, seen, under, type Luck } from "../../parts/hand";
import { type V2, type V3 } from "../../parts/forms";
import { placed } from "../../parts/mesh";
import { mug, write } from "../../parts/odds";
import { leftOn } from "../../parts/street";
import { strip } from "../../parts/wear";
import { flat } from "../../shapes";
import { shade } from "../../steelwork";
import { bit, blot, floor, pane, stencil } from "./steel";

/** For `pare`: what lies flat against something behind it. */
const unseenBy = (_x: number, _y: number, z: number) => z < -0.9;
const DARK = 0x26241f, STEEL = 0xb0aca4;
/** Rust run down from the top edge of the front, and splashed dirt along its foot. Four triangles. */
const worn = (g: Kit, l: Luck, w: number, h: number, z: number) => { const f = { k: g, side: "z+", at: z } as const; strip(f, "runoff", -w / 2, w / 2, h * 0.45, h * 0.52, { slide: l(0, 9), tint: 0x6a3a20, strength: l(0.35, 0.75), out: 0.004 }); strip(f, "grime", -w / 2, w / 2, 0.03, Math.min(0.5, h * 0.4), { tint: 0x40352a, slide: l(0, 9), strength: l(0.4, 0.8), out: 0.004 }); };
const latch = (g: Kit, x: number, y: number, z: number, locked: boolean) => { bit(g, "enamel", x, y, z + 0.012, 0.05, 0.15, 0.024, STEEL); if (locked) { bit(g, "enamel", x, y - 0.075, z + 0.035, 0.055, 0.055, 0.025, 0xb89a50); bit(g, "enamel", x, y - 0.03, z + 0.035, 0.036, 0.05, 0.012, 0xc8c8c4); } };
/** Three slots under a lip, for the damp to get out. */
const slots = (g: Kit, x: number, y: number, z: number, w: number) => { for (let i = 0; i < 3; i++) { pane(g, "paint", x - w / 2, x + w / 2, y + i * 0.055, y + i * 0.055 + 0.026, z + 0.002, DARK); flat(g, "paint", [[x - w / 2, y + i * 0.055 + 0.022, z + 0.022], [x + w / 2, y + i * 0.055 + 0.022, z + 0.022], [x + w / 2, y + i * 0.055 + 0.04, z + 0.002], [x - w / 2, y + i * 0.055 + 0.04, z + 0.002]], 0xc8c4bc, false); } };

export interface Store { w: number; h: number; d: number; tint: number; label?: string; /** what's stencilled round the back */ back?: string; ink?: number }
/** A tall steel locker with double doors: hinges, a hasp, slots to breathe through and a name on it. */
export function locker(k: Kit, p: V3, yaw: number, o: Store) {
  seen(k, (g) => placed(g, p, yaw, () => {
    const { w, h, d } = o, l = luck([0, 0, 0], 21), n = Math.max(1, Math.round(w / 1.05)), z = d / 2 - 0.02, ink = o.ink ?? 0xece4d0, y0 = 0.1, top = h - 0.1;
    pare(g, () => { bit(g, "rubber", 0, 0, 0, w - 0.1, y0, d - 0.12, 0x3a3834); bit(g, "paint", 0, y0, 0, w - 0.04, h - y0 - 0.04, d - 0.04, o.tint, { bevel: 0.02 }); }, under); bit(g, "paint", 0, h - 0.05, 0, w + 0.06, 0.06, d + 0.06, shade(o.tint, 1.14));
    const each = (w - 0.12) / n; for (let i = 0; i < n; i++) {
      const x = -w / 2 + 0.06 + (i + 0.5) * each, ajar = l.one(9), hinge = i % 2 ? 1 : -1, c = near(l, o.tint, 0.09); own(g, l, () => pare(g, () => bit(g, "paint", x, y0 + 0.05, z + 0.012, each - 0.03, top - y0 - 0.05, 0.028, c), unseenBy), 0.05, 9);
      for (const y of [0.32, h - 0.42]) bit(g, "enamel", x + hinge * (each / 2 - 0.05), y, z + 0.03, 0.09, 0.1, 0.02, 0x8a8680); latch(g, x - hinge * (each / 2 - 0.1), h * 0.52, z + 0.026, !ajar && i % 2 === 0); slots(g, x, h - 0.42, z + 0.027, each * 0.42); if (i < n - 1) pane(g, "paint", x + each / 2 - 0.012, x + each / 2 + 0.012, y0 + 0.05, top, z + 0.003, DARK);
    }
    if (o.label) write(g, o.label, [0, h * 0.69, z + 0.031], [1, 0, 0], [0, 1, 0], Math.min(0.17, (w * 0.8) / (o.label.length * 0.71)), ink, { middle: true, l, s: "paint" });
    // the back is pressed into two panels, with whatever number the last lot gave it
    for (const e of n > 1 ? [-1, 1] : [0]) own(g, l, () => pare(g, () => bit(g, "paint", e * w * 0.24, y0 + 0.14, -z - 0.012, w * (n > 1 ? 0.42 : 0.8), top - y0 - 0.26, 0.024, near(l, o.tint, 0.06)), (_x, _y, q) => q > 0.9), 0.05); if (o.back) stencil(g, l, o.back, [0, h * 0.6, -z - 0.026], [0, -1], 0.26, ink);
    worn(g, l, w - 0.1, h, z + 0.028); floor(g, "paint", -w / 2 + 0.1, w / 2 - 0.1, -d / 2 + 0.1, d / 2 - 0.1, h + 0.013, shade(o.tint, 0.78));
    if (l.one(2)) tin(g, l, [l(-0.35, 0.35) * w, h + 0.014, l(-0.25, 0.25) * d], o.ink === undefined ? 0xd0583a : ink, 0.8); else leftOn(g, l, [l(-0.35, 0.35) * w, h + 0.014, 0.1], 2);
  }));
}
/** A waist-high chest: a lid with a lip, two catches, a rope handle at each end. */
export function chest(k: Kit, p: V3, yaw: number, o: Store) {
  seen(k, (g) => placed(g, p, yaw, () => {
    const { w, h, d } = o, l = luck([0, 0, 0], 22), lid = 0.17, z = d / 2 - 0.025, ink = o.ink ?? 0x2a2622;
    pare(g, () => { for (const e of [-1, 1]) bit(g, "wood", e * (w / 2 - 0.25), 0, 0, 0.12, 0.08, d - 0.08, 0x8a7258); bit(g, "paint", 0, 0.08, 0, w - 0.06, h - lid - 0.1, d - 0.05, o.tint, { bevel: 0.02 }); bit(g, "paint", 0, h - lid, 0, w, lid, d, shade(near(l, o.tint, 0.06), 1.12), { bevel: 0.03 }); }, under);
    for (const e of [-1, 1]) { pare(g, () => { bit(g, "paint", e * (w / 2 - 0.16), 0.1, z + 0.012, 0.06, h - lid - 0.13, 0.024, shade(o.tint, 0.82)); bit(g, "paint", e * (w / 2 - 0.16), 0.1, -z - 0.012, 0.06, h - lid - 0.13, 0.024, shade(o.tint, 0.82)); }, under); latch(g, e * w * 0.24, h - lid - 0.05, z + 0.02, e > 0 && l.one(2)); const x = e * (w / 2 - 0.03); for (const q of [-0.13, 0.13]) bit(g, "enamel", x + e * 0.02, h * 0.5, q, 0.05, 0.06, 0.05, STEEL); bit(g, "cloth", x + e * 0.045, h * 0.5 - 0.05, 0, 0.025, 0.03, 0.27, 0xc8b48c); }
    pane(g, "paint", -w / 2 + 0.03, w / 2 - 0.03, h - lid - 0.028, h - lid, z + 0.004, DARK);
    if (o.label) write(g, o.label, [0, h * 0.4, z + 0.006], [1, 0, 0], [0, 1, 0], Math.min(0.22, (w * 0.62) / (o.label.length * 0.71)), ink, { middle: true, l, s: "paint" }); if (o.back) stencil(g, l, o.back, [0, h * 0.4, -z], [0, -1], 0.2, ink);
    worn(g, l, w - 0.1, h - lid, z + 0.001);
    if (l.one(2)) { brush(g, l, [l(-0.3, 0.3) * w, h + 0.002, l(-0.2, 0.2) * d], l.pick([0xd0583a, 0x4f8f84])); } else mug(g, [l(-0.35, 0.35) * w, h, l(-0.2, 0.2) * d], l);
  }));
}
/** A bin of grit for the ice, with a lid that slopes to the path and a scatter of what missed the shovel. */
export function gritBin(k: Kit, p: V3, yaw: number, lid: number, words: string) {
  seen(k, (g) => placed(g, p, yaw, () => {
    const l = luck([0, 0, 0], 23), W = 1.9, D = 1.1, H = 1.13, c = near(l, 0xe0b84a, 0.07), z = D / 2 - 0.01, s = shade(c, 0.86);
    const ring = (y: number, q: number): V3[] => [[-W / 2 + q, y, z - q], [W / 2 - q, y, z - q], [W / 2 - q, y, -z + q], [-W / 2 + q, y, -z + q]], a = ring(0, 0.09), b = ring(H, 0.01); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; flat(g, "paint", [a[i]!, a[j]!, b[j]!, b[i]!], c, false); }
    pare(g, () => { for (const x of [-0.62, 0.62]) bit(g, "paint", x, 0.06, z - 0.045, 0.09, H - 0.14, 0.06, s, { pitch: 0.07 }); bit(g, "paint", 0, H - 0.09, 0, W + 0.05, 0.09, D + 0.05, s, { bevel: 0.02 }); }, under);
    // the lid, a little dished, with a lip in front to lift it by
    const T: V3[] = [[-W / 2 - 0.05, H + 0.06, z + 0.07], [W / 2 + 0.05, H + 0.06, z + 0.07], [W / 2 + 0.05, H + 0.15, -z - 0.05], [-W / 2 - 0.05, H + 0.15, -z - 0.05]], B = T.map(([x, , q]): V3 => [x, H, q]); flat(g, "paint", T, lid, false); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; flat(g, "paint", [B[i]!, B[j]!, T[j]!, T[i]!], shade(lid, 0.85), false); }
    for (const x of [-0.5, 0.5]) { bit(g, "enamel", x, H + 0.02, -z - 0.06, 0.16, 0.1, 0.05, 0x8a8680); } bit(g, "enamel", 0, H + 0.0, z + 0.09, 0.3, 0.03, 0.05, STEEL);
    write(g, words, [0, H * 0.54, z - 0.012], [1, 0, 0], [0, 0.995, 0.07], 0.24, 0x33302a, { middle: true, l, s: "paint" });
    for (let i = 0; i < 3; i++) blot(g, l, "concrete", l(-0.7, 0.7), 0.006 + i * 0.003, z + l(-0.05, 0.12), l(0.08, 0.24), 0xa8a090, 10, 0.4);
    if (l.one(2)) leftOn(g, l, [l(-0.7, 0.7), H + 0.11, 0], 1);
  }));
}
/** The box that works the hoist: one door, a dial, a red button nobody should press, and its cables going down through the floor. */
export function winchBox(k: Kit, p: V3, yaw: number, tint: number, words: string) {
  locker(k, p, yaw, { w: 1.8, h: 1.9, d: 1.6, tint, ink: 0x2a2622, back: "440" });
  seen(k, (g) => placed(g, p, yaw, () => {
    const l = luck([0, 0, 0], 24), z = 0.8; pare(g, () => { bit(g, "paint", 0.34, 1.0, z + 0.03, 0.42, 0.34, 0.07, 0x3a4044, { bevel: 0.012 }); }, unseenBy);
    lathe(g, "paint", [0.24, 1.22, z + 0.06], [[0.06, 0], [0.06, 0.012], [0, 0.012]], { seg: 8, pitch: Math.PI / 2, tint: 0xf0ece0 }); lathe(g, "paint", [0.44, 1.16, z + 0.06], [[0.045, 0], [0.04, 0.045], [0, 0.05]], { seg: 8, pitch: Math.PI / 2, tint: 0xc83028 }); bit(g, "paint", 0.24, 1.215, z + 0.074, 0.006, 0.045, 0.004, 0x1a1a1a, { roll: l(-1, 1) });
    // a yellow triangle with a bolt of lightning in it
    flat(g, "paint", [[-0.56, 1.06, z + 0.03], [-0.24, 1.06, z + 0.03], [-0.4, 1.34, z + 0.03]], 0xe8c030, false); flat(g, "paint", [[-0.41, 1.09, z + 0.034], [-0.35, 1.2, z + 0.034], [-0.42, 1.18, z + 0.034]], 0x1e1c1a, false); flat(g, "paint", [[-0.38, 1.29, z + 0.034], [-0.45, 1.17, z + 0.034], [-0.38, 1.19, z + 0.034]], 0x1e1c1a, false);
    write(g, words, [0.42, 0.72, z + 0.012], [1, 0, 0], [0, 1, 0], Math.min(0.13, 0.68 / (words.length * 0.71)), 0xa8302a, { middle: true, l, s: "paint" });
    for (const x of [-0.5, -0.38, -0.26]) lathe(g, "rubber", [x, 0, -0.86], [[0.035, 0], [0.035, 0.62], [0.05, 0.62], [0.05, 0.7], [0, 0.7]], { seg: 6, tint: 0x6a6864 });
  }));
}
/** A narrow locker on the cable walk, on legs because the walk slopes under it. Harnesses go in it, and stay in it. */
export function harnessBox(k: Kit, p: V3, yaw: number, slope: number) {
  seen(k, (g) => placed(g, p, yaw, () => {
    const l = luck([0, 0, 0], 25), W = 1.2, H = 0.95, D = 0.35, z = D / 2, c = near(l, 0xe8b43c, 0.05); bit(g, "paint", 0, 0.03, 0, W, H - 0.03, D, c, { bevel: 0.02 });
    for (const e of [-1, 1]) { const low = 0.04 - e * Math.sign(yaw) * slope * (W / 2 - 0.08); if (low < 0) for (const q of [-0.06, 0.12]) bit(g, "enamel", e * (W / 2 - 0.08), low, q, 0.05, 0.04 - low, 0.05, 0x7a7872); pare(g, () => bit(g, "paint", e * 0.295, 0.09, z + 0.01, 0.54, H - 0.19, 0.024, near(l, c, 0.07)), unseenBy); latch(g, e * 0.07, 0.55, z + 0.02, e > 0); for (const y of [0.2, 0.72]) bit(g, "enamel", e * 0.55, y, z + 0.02, 0.05, 0.07, 0.02, 0x8a8680); }
    write(g, "CLIP ON", [0, 0.79, z + 0.024], [1, 0, 0], [0, 1, 0], 0.1, 0x2a2622, { middle: true, l, s: "paint" }); worn(g, l, W - 0.06, H, z + 0.022);
    // one strap got shut in the door
    const x = l(-0.3, 0.3); flat(g, "cloth", [[x, 0.09, z + 0.03], [x, -0.12, z + 0.03], [x + 0.045, -0.12, z + 0.035], [x + 0.045, 0.09, z + 0.03]], 0xc8402f, false);
  }));
}
/** A cooling unit on a roof: a cage of fins, a fan under a guard, and two lagged pipes that go where they like. */
export function cooler(k: Kit, p: V3, yaw: number, w: number, h: number, d: number) {
  seen(k, (g) => placed(g, p, yaw, () => {
    const l = luck([0, 0, 0], 26), c = near(l, 0xc8c8bc, 0.05), z = d / 2, r = Math.min(w, d) * 0.36, line: V2[] = [[r + 0.05, 0], [r + 0.05, 0.07], [r, 0.07], [r - 0.02, 0.005]];
    pare(g, () => { for (const e of [-1, 1]) bit(g, "wood", e * w * 0.34, 0, 0, 0.14, 0.1, d + 0.12, 0x7a6a58); bit(g, "paint", 0, 0.1, 0, w - 0.04, h - 0.15, d - 0.04, c, { bevel: 0.02 }); bit(g, "paint", 0, h - 0.07, 0, w, 0.07, d, shade(c, 1.1), { bevel: 0.015 }); }, under);
    // the fins, as dark strips with a light edge, on both long sides
    for (const e of [-1, 1]) { const n = 9, q = e * (z - 0.017), wide = w - 0.34; placed(g, [0, 0, q], e > 0 ? 0 : Math.PI, () => { pane(g, "paint", -wide / 2, wide / 2, 0.24, h - 0.2, 0.002, 0x24241f); for (let i = 0; i < n; i++) { const y = 0.25 + (i * (h - 0.47)) / n; flat(g, "paint", [[-wide / 2, y, 0.03], [wide / 2, y, 0.03], [wide / 2, y + 0.055, 0.004], [-wide / 2, y + 0.055, 0.004]], shade(c, 0.92 + (i % 3) * 0.05), false); } worn(g, l, w - 0.1, h - 0.1, 0.003); }); }
    lathe(g, "paint", [0, h, 0], line, { seg: 14, tint: shade(c, 0.9) }); lathe(g, "paint", [0, h + 0.004, 0], [[r, 0], [0, 0.001]], { seg: 14, tint: 0x1a1a18 }); for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.283 + l(0, 1), u = a + 0.6; flat(g, "paint", [[0, h + 0.03, 0], [Math.cos(u) * r * 0.9, h + 0.015, Math.sin(u) * r * 0.9], [Math.cos(a) * r * 0.9, h + 0.045, Math.sin(a) * r * 0.9]], 0x6a6c68, false); } for (let i = 0; i < 4; i++) bit(g, "enamel", 0, h + 0.06, 0, r * 2, 0.012, 0.012, 0x9a9890, { yaw: (i * Math.PI) / 4 }); lathe(g, "paint", [0, h + 0.05, 0], [[0.09, 0], [0.09, 0.03], [0, 0.04]], { seg: 8, tint: 0x8a8a82 });
    for (const [q, t] of [[-0.12, 0x3a3834], [0.08, 0xc8b48c]] as const) { bit(g, "cloth", w / 2 + 0.09, 0.32, q, 0.2, 0.075, 0.075, t); bit(g, "cloth", w / 2 + 0.17, 0.03, q, 0.075, 0.36, 0.075, t); bit(g, "cloth", w / 2 + 0.5, 0.02, q, 0.7, 0.075, 0.075, t); }
    write(g, l.pick(["HUM", "UNIT 7", "DO NOT SIT"]), [w * 0.18, h - 0.135, z - 0.012], [1, 0, 0], [0, 1, 0], 0.07, 0x3a3834, { middle: true, l, s: "paint" });
  }));
}

// ---------------------------------------------------------------- paint

/** A brush somebody put down, still wet with `tint`. */
export function brush(g: Kit, l: Luck, p: V3, tint: number) { placed(g, p, l(0, 6), () => { bit(g, "wood", 0, 0.012, -0.12, 0.035, 0.022, 0.2, 0xc89a60); bit(g, "enamel", 0, 0.008, 0.01, 0.085, 0.03, 0.06, STEEL); bit(g, "cloth", 0, 0.004, 0.08, 0.08, 0.032, 0.085, tint); }); }
/** A small tin with its lid off and a run down the side. It's knocked off what it stands on when it's shot, and throws its paint. */
export function tin(k: Kit, l: Luck, p: V3, tint: number, s = 1) {
  const r = 0.11 * s, h = 0.2 * s; loose(k, painted("pail", tint), (g) => { lathe(g, "enamel", p, [[r, 0], [r, h], [r * 0.9, h], [r * 0.9, h * 0.82]], { seg: 9, tint: 0xc8c4bc }); lathe(g, "shipPaint", [p[0], p[1] + h * 0.8, p[2]], [[r * 0.92, 0], [0, 0.001]], { seg: 9, tint }); drips(g, l, p, r, h, tint, 3); });
}
/** Paint that ran over the rim of something round, `r` across and `h` high. */
function drips(g: Kit, l: Luck, p: V3, r: number, h: number, tint: number, n: number) { const a0 = l(0, 6); for (let i = 0; i < n; i++) { const a = a0 + i * l(0.35, 0.6), w = l(0.1, 0.2), long = h * l(0.25, 0.8), P = (q: number, y: number): V3 => [p[0] + Math.sin(q) * (r + 0.004), p[1] + y, p[2] + Math.cos(q) * (r + 0.004)]; flat(g, "shipPaint", [P(a - w, h), P(a - w * 0.45, h - long), P(a + w * 0.45, h - long), P(a + w, h)], tint, false); } }
/** One of the drums the bridge paint comes in, open, with a stirring stick, its wire handles and a good deal down the outside. As big as the cylinder that stands for it: 0.3 across the middle, 0.42 high. Shot, it stands there and runs out of the hole. */
export function drum(k: Kit, x: number, y: number, z: number, tint: number) {
  crumbles(k, [x - 0.3, y, z - 0.3], [x + 0.3, y + 0.42, z + 0.3], painted("paint", tint));
  seen(k, (g) => {
    const l = luck([x, y, z], 27), R = 0.3, H = 0.42, p: V3 = [x, y, z]; lathe(g, "enamel", p, [[R - 0.01, 0], [R, 0.03], [R - 0.006, 0.05], [R - 0.006, 0.36], [R + 0.004, 0.38], [R + 0.004, H], [R - 0.02, H], [R - 0.025, 0.36]], { seg: 14, tint: 0xc4c0b8 }); lathe(g, "paint", [x, y + 0.365, z], [[R - 0.02, 0], [0, 0.002]], { seg: 14, tint });
    lathe(g, "paint", p, [[R + 0.001, 0.12], [R + 0.001, 0.29]], { seg: 14, tint: tint === 0xd0583a ? 0xe8dcc0 : 0xd8d8c4 }); drips(g, l, p, R + 0.004, H, tint, 6);
    if (l.one(2)) { const a = l(0, 6); placed(g, [x, y + 0.36, z], a, () => bit(g, "wood", 0.1, 0, 0, 0.05, 0.4, 0.014, 0xd8b888, { roll: -0.5 })); } else { const a = l(0, 6); brush(g, l, [x + Math.cos(a) * 0.55, y, z + Math.sin(a) * 0.55], tint); }
    blot(g, l, "paint", x + l(-0.2, 0.2), y + 0.004, z + l(-0.2, 0.2), 0.4, tint, 14, 0.35);
  });
}
/** Paint that went over: a pool with a ragged edge, a tongue where it ran, and the drops it threw. */
export function spill(g: Kit, l: Luck, x: number, y: number, z: number, r: number, tint: number) {
  blot(g, l, "paint", x, y + 0.009, z, r * 0.8, tint, 20, 0.36); const a = l(0, 6); blot(g, l, "paint", x + Math.cos(a) * r * 0.8, y + 0.0075, z + Math.sin(a) * r * 0.8, r * 0.36, tint, 12, 0.3, 1.8);
  for (let i = 0; i < 7; i++) { const b = a + l(-1.2, 1.2), q = r * l(1, 1.9); blot(g, l, "paint", x + Math.cos(b) * q, y + 0.0075, z + Math.sin(b) * q, l(0.03, 0.1), tint, 7, 0.2); }
}
