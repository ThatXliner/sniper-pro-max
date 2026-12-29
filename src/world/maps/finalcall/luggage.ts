import type { Kit } from "../../kit";
import type { V2, V3 } from "../../parts/forms";
import { blend, luck, near, type Luck } from "../../parts/hand";
import { loose } from "../../parts/loose";
import { duck, write } from "../../parts/odds";
import { band, block, inner, pad, ribbon, sheet, shell, spotAt, type Spot } from "./shape";

/*
 * Other people's luggage. Each bag stands on its foot at 0,0,0 with its front to +z. The ones in a heap leave out the sides that lie against the rest of it.
 */
const TAU = Math.PI * 2, HARD = [0xb4402e, 0x2f6480, 0xd0a03c, 0x5c7a48, 0x3a4048, 0xd8ccb4, 0x7a4a6a, 0x4a9090, 0xd87a4a], CLOTH = [0x34404e, 0x7a3230, 0x3e5a44, 0x4c4a52, 0x6a5a40, 0x2c5a78, 0x8a5a34], BLACK = 0x22252a;
export type Sort = "hard" | "soft" | "trunk" | "holdall" | "pack" | "carton" | "guitar";
interface How { /** nobody sees its back */ back?: boolean; /** it lies flat, so its wheels show at the end */ flat?: boolean }

/** A paper label round a handle, always with the wrong airport on it. */
function tag(s: Spot, p: V3, l: Luck) { const q = inner(s, p, l(-0.5, 0.5), l(-0.2, 0.3), l(-0.4, 0.4)); sheet(q, "paint", [[-0.022, -0.13, 0], [0.022, -0.13, 0], [0.022, 0, 0], [-0.022, 0, 0]], 0xf0ece0, { both: true }); sheet(q, "paint", [[-0.022, -0.06, 0.002], [0.022, -0.06, 0.002], [0.022, -0.035, 0.002], [-0.022, -0.035, 0.002]], l.pick([0xd8483a, 0x3a78b0, 0xe8a838])); }
const grip = (s: Spot, y: number, z: number, wide: number, high = 0.05, tint = BLACK, both = true) => ribbon(s, "paint", [[wide / 2, y - 0.004, z], [wide * 0.36, y + high, z], [-wide * 0.36, y + high, z], [-wide / 2, y - 0.004, z]], [0, 0, 1], 0.03, tint, both);
/** Stickers from places it has been without its owner. */
function stickers(s: Spot, l: Luck, [w, h, d]: V3, n: number) { for (let i = 0; i < n; i++) { const a = l(0.045, 0.075), b = a * l(0.55, 1), q = inner(s, [l(-0.5, 0.5) * (w - 0.24), l(0.24, 0.8) * h, d / 2 + 0.003 + i * 0.001], 0, 0, l(-0.5, 0.5)), c = l.pick([0xf0e8d0, 0xe0a030, 0xc83c30, 0x3a80a8, 0x4a8a58]); sheet(q, "paint", [[-a, -b, 0], [a, -b, 0], [a, b, 0], [-a, b, 0]], c); sheet(q, "paint", [[-a * 0.8, -b * 0.5, 0.0006], [a * 0.8, -b * 0.5, 0.0006], [a * 0.5, b * 0.6, 0.0006], [-a * 0.2, b * 0.1, 0.0006]], blend(c, l.pick([0x20242c, 0xffffff]), 0.6)); } }

/** How big one of each comes out, w by h by d. */
export const sizeOf = (kind: Sort, l: Luck): V3 => { const f = l(0.86, 1.1); return kind === "hard" ? [0.46 * f, 0.68 * f, 0.27] : kind === "soft" ? [0.45 * f, 0.66 * f, 0.26] : kind === "trunk" ? [0.62 * f, 0.44 * f, 0.2] : kind === "holdall" ? [0.66 * f, 0.31, 0.31] : kind === "pack" ? [0.33, 0.52 * f, 0.22] : kind === "guitar" ? [0.42, 1.12, 0.14] : [0.46 * f, 0.38 * f, 0.36]; };
export function bag(s: Spot, kind: Sort, l: Luck, [w, h, d]: V3, o: How = {}) {
  const bare = o.back ? (["back"] as const) : [], at: V3 = [0, 0, 0], all = !o.back, wall = !!o.back && !o.flat;
  if (kind === "hard") {
    // moulded shell: ribs down it, a rubber seam where it opens, and wheels
    const t = near(l, l.pick(HARD), 0.12), up = 0.035, H = h - up, plain = l.one(3); shell(s, plain ? "paint" : "shutter", [0, up, 0], [w, H, d], { r: 0.075, b: 0.045, tint: t, bare, fine: 1.7, up: true, foot: !o.flat }); band(s, "paint", [0, up, 0], [w, H], 0.075, 0, 0.022, BLACK, 0.005, !wall); grip(s, h, 0, 0.17, 0.05, BLACK, !wall);
    if (!o.flat) for (const e of [-1, 1]) block(s, "paint", e * (w / 2 - 0.05), 0, o.back ? d / 2 - 0.06 : 0, 0.045, up + 0.03, o.back ? 0.05 : d - 0.06, BLACK, { bare: all ? "tb" : wall ? "tbulr" : "tbu" }); if (plain) stickers(s, l, [w, h, d], 1 + Math.floor(l(0, 3)));
  } else if (kind === "soft") {
    const t = near(l, l.pick(CLOTH), 0.12), m = blend(t, 0x101214, 0.45), up = 0.03; shell(s, "cloth", [0, up, 0], [w, h - up, d], { r: 0.05, b: 0.03, tint: t, bare, foot: !o.flat }); if (!wall) band(s, "paint", [0, up, 0], [w, h - up], 0.05, d * 0.22, 0.014, m); pad(s, "cloth", [0, up + 0.05, d / 2 - 0.002], [w - 0.07, h * 0.44, 0.04], blend(t, 0xffffff, 0.06));
    sheet(s, "paint", [[-w / 2 + 0.06, h * 0.62, d / 2 + 0.002], [w / 2 - 0.06, h * 0.62, d / 2 + 0.002], [w / 2 - 0.06, h * 0.635, d / 2 + 0.002], [-w / 2 + 0.06, h * 0.635, d / 2 + 0.002]], m); grip(s, h, -0.03, 0.18, 0.045, m, !wall); if (!o.flat) for (const e of [-1, 1]) block(s, "paint", e * (w / 2 - 0.05), 0, o.back ? d / 2 - 0.06 : 0, 0.045, up + 0.02, o.back ? 0.05 : d - 0.04, BLACK, { bare: all ? "tb" : wall ? "tbulr" : "tbu" });
  } else if (kind === "trunk") {
    // somebody's grandfather's: leather, two straps and brass
    const t = near(l, l.pick([0x7a4a2c, 0x9a6a3c, 0x5a3626, 0x8a7a58]), 0.1), m = blend(t, 0x1c1008, 0.5); shell(s, "paint", at, [w, h, d], { r: 0.03, b: 0.014, tint: t, bare, foot: !o.flat }); band(s, "paint", at, [w, h], 0.03, d * 0.2, 0.012, m, 0.004, !wall); for (const e of [-1, 1]) { const x = e * w * 0.29; sheet(s, "paint", [[x - 0.018, 0.004, d / 2 + 0.003], [x + 0.018, 0.004, d / 2 + 0.003], [x + 0.018, h - 0.004, d / 2 + 0.003], [x - 0.018, h - 0.004, d / 2 + 0.003]], m); sheet(s, "paint", [[x - 0.018, h + 0.002, d / 2], [x + 0.018, h + 0.002, d / 2], [x + 0.018, h + 0.002, -d / 2], [x - 0.018, h + 0.002, -d / 2]], m); block(s, "paint", x, h * 0.72, d / 2 + 0.006, 0.05, 0.035, 0.012, 0xc89a48, { bare: "bu" }); for (const y of [0.004, h - 0.058]) sheet(s, "paint", [[e * (w / 2 - 0.028) - 0.027, y, d / 2 + 0.004], [e * (w / 2 - 0.028) + 0.027, y, d / 2 + 0.004], [e * (w / 2 - 0.028) + 0.027, y + 0.054, d / 2 + 0.004], [e * (w / 2 - 0.028) - 0.027, y + 0.054, d / 2 + 0.004]], blend(m, 0xc89a48, 0.45)); }
    grip(s, h, 0, 0.16, 0.05, m, !wall); stickers(s, l, [w * 0.9, h, d], 1 + Math.floor(l(0, 4)));
  } else if (kind === "holdall") {
    const t = near(l, l.pick([...CLOTH, 0xc85a34, 0x3a8a8a]), 0.12), m = blend(t, 0xf0e8d8, l.one(2) ? 0.7 : 0.15), q = inner(s, [0, 0, 0], Math.PI / 2); shell(q, "cloth", at, [d, h, w], { r: 0.12, b: 0.06, tint: t, low: 0.6, taper: 0.06, foot: true }); for (const e of [-1, 1]) band(q, "paint", at, [d, h], 0.12, e * w * 0.2, 0.034, m, 0.006);
    for (const e of [-1, 1]) ribbon(s, "paint", [[-w * 0.2, h * 0.86, e * d * 0.4], [-w * 0.13, h + 0.09, e * 0.05], [w * 0.13, h + 0.09, e * 0.05], [w * 0.2, h * 0.86, e * d * 0.4]], [0, 0, 1], 0.026, m); sheet(s, "paint", [[-w * 0.4, h + 0.002, 0.006], [w * 0.4, h + 0.002, 0.006], [w * 0.4, h + 0.002, -0.006], [-w * 0.4, h + 0.002, -0.006]], BLACK);
  } else if (kind === "pack") {
    const t = near(l, l.pick([0xc85a34, 0x3a6a8a, 0x5a7a4a, 0xd8a83c, 0x8a3a4a, 0x3a3e46]), 0.12), m = blend(t, 0x14161a, 0.5); shell(s, "cloth", at, [w, h, d], { r: 0.09, b: 0.05, tint: t, bare, taper: 0.18, foot: !o.flat }); pad(s, "cloth", [0, 0.03, d / 2 - 0.004], [w * 0.8, h * 0.44, 0.075], blend(t, 0xffffff, 0.1), 0.045); ribbon(s, "paint", [[-w * 0.36, h * 0.7, d / 2 - 0.02], [-w * 0.24, h * 0.74, d / 2 + 0.006], [w * 0.24, h * 0.74, d / 2 + 0.006], [w * 0.36, h * 0.7, d / 2 - 0.02]], [0, 1, 0], 0.016, m, false); grip(s, h, 0, 0.1, 0.05, m);
    if (!o.back) for (const e of [-1, 1]) ribbon(s, "cloth", [[e * 0.07, h * 0.9, -d / 2 + 0.03], [e * 0.1, h * 0.62, -d / 2 - 0.06], [e * 0.11, h * 0.25, -d / 2 - 0.04], [e * 0.13, 0.05, -d / 2 + 0.03]], [1, 0, 0], 0.06, m);
  } else if (kind === "guitar") {
    // the one bag nobody has thrown
    const t = l.pick([0x1f2226, 0x5a2a24, 0x2a3a4c]); shell(s, "paint", at, [w, h * 0.44, d], { r: 0.15, b: 0.02, per: 2, tint: t, bare }); shell(s, "paint", [0, h * 0.36, 0], [w * 0.74, h * 0.3, d - 0.004], { r: 0.12, b: 0.02, tint: t, bare }); shell(s, "paint", [0, h * 0.6, 0], [0.15, h * 0.4, d * 0.8], { r: 0.03, b: 0.02, tint: t, bare }); for (const y of [0.2, 0.62]) block(s, "paint", w * (y < 0.5 ? 0.49 : 0.36), h * y, 0, 0.02, 0.05, 0.05, 0xc8a050); stickers(s, l, [w, h * 0.42, d], 3);
  } else {
    const t = near(l, 0xb48a58, 0.12); block(s, "paint", 0, 0, 0, w, h, d, t, { low: 0.75, bare: o.back ? "ub" : "u" }); const T = 0xd8c08c; sheet(s, "paint", [[-w / 2, h + 0.002, 0.026], [w / 2, h + 0.002, 0.026], [w / 2, h + 0.002, -0.026], [-w / 2, h + 0.002, -0.026]], T); for (const e of [-1, 1]) sheet(s, "paint", e > 0 ? [[w / 2 + 0.002, h * 0.7, 0.026], [w / 2 + 0.002, h * 0.7, -0.026], [w / 2 + 0.002, h, -0.026], [w / 2 + 0.002, h, 0.026]] : [[-w / 2 - 0.002, h * 0.7, -0.026], [-w / 2 - 0.002, h * 0.7, 0.026], [-w / 2 - 0.002, h, 0.026], [-w / 2 - 0.002, h, -0.026]], T);
    if (l.one(wall ? 4 : 2)) write(s.g, l.pick(["SOUP", "WASPS", "FRAGILE", "THIS WAY", "HATS", "NOT EGGS"]), s.put([0, h * 0.55, d / 2 + 0.003]), s.way([1, 0, 0]), s.way([0, 1, 0]), 0.062, l.pick([0x3a2a20, 0xb03024]), { middle: true, l });
  }
  if (kind !== "carton" && kind !== "guitar" && l.one(wall ? 6 : 3)) tag(s, [kind === "holdall" ? w * 0.2 : 0.09, h + 0.02, d * (o.back ? 0.35 : 0.2)], l);
}
const MIX: readonly Sort[] = ["hard", "hard", "hard", "soft", "soft", "soft", "trunk", "holdall", "pack", "carton"];
/** What the outside of a heap is made of: more of the wide, square things, or it takes twenty bags to go round it. */
const WALL: readonly Sort[] = ["hard", "hard", "soft", "soft", "trunk", "trunk", "carton", "carton", "hard", "pack"];
/** One bag lying down, its foot at `at`. The top of it is `d` up. */
function lying(g: Kit, [x, y, z]: V3, yaw: number, l: Luck, kind: Sort, room?: V2): number {
  const size = sizeOf(kind, l); if (kind === "holdall" || kind === "carton") { bag(spotAt(g, [x, y, z], yaw), kind, l, size); return size[1]; }
  const [, h, d] = size, f = room ? Math.min(1.3, room[1] / h) : 1, e = room ? Math.min(1.3, room[0] / size[0]) : 1; bag(inner(spotAt(g, [x, y, z], yaw), [0, d / 2 - (kind === "hard" ? 0 : 0.004), (h * f) / 2], 0, -Math.PI / 2), kind, l, [size[0] * e, h * f, d], { back: true, flat: true }); return d;
}
/** Something on its own, on a belt or a trolley. It bursts when it's shot. */
export const lone = (g: Kit, at: V3, yaw: number, salt = 0) => loose(g, "suitcase", (q) => single(q, at, yaw, salt));
/** One lying on a slope that goes down toward +z, `far` metres from the foot of it. A round sends it down. */
export function sliding(g: Kit, at: V3, pitch: number, yaw: number, far: number) { const l = luck(at, 3), kind = l.pick(["hard", "trunk"] as const), size = sizeOf(kind, l); loose(g, { does: "slides", leaves: "whole", off: ["hit_cloth", 1, 0.85], land: ["hit_cloth", 1.3, 0.75] }, (q) => bag(inner(spotAt(q, at, 0, pitch), [0, size[2] / 2, 0], yaw, -Math.PI / 2), kind, l, size, { flat: true }), { slope: { down: [0, -Math.sin(pitch), Math.cos(pitch)], far } }); }
/** What `lone` draws, for a belt that takes it along. */
export function single(g: Kit, at: V3, yaw: number, salt = 0) { const l = luck(at, salt), kind = l.one(16) ? "guitar" : l.pick(MIX); lying(g, at, yaw, l, kind); if (l.one(9) && kind === "carton") duck(g, [at[0], at[1] + 0.4, at[2]], l(0, TAU), 1.3); }
/** A case standing on its wheels, its handle pulled out. */
function wheeled(g: Kit, p: V3, yaw: number, l: Luck) { const s = spotAt(g, p, yaw), kind = l.pick(["hard", "soft"] as const), size = sizeOf(kind, l), [, h, d] = size, z = -d / 2 + 0.05; bag(s, kind, l, size); for (const e of [-1, 1]) block(s, "paint", e * 0.1, h - 0.03, z, 0.016, 0.36, 0.016, 0xb8bec2, { bare: "tu" }); block(s, "paint", 0, h + 0.32, z, 0.25, 0.035, 0.03, BLACK); }
/** Luggage stacked round and over a solid block `w` by `h` by `d` that nobody gets to see: a wall of it standing on edge, a layer lying on top, then whatever was thrown on last. */
export function pile(g: Kit, [x, y, z]: V3, [w, h, d]: V3, o: { /** how far up the first layer lies */ loose?: number; /** nobody sees these sides: x-, x+, z-, z+ */ bare?: string; tidy?: boolean } = {}) {
  const l = luck([x, y, z], 7); block(spotAt(g, [x, y, z]), "cloth", 0, 0, 0, w - 0.2, h - 0.2, d - 0.2, 0x1c1b1a, { bare: "u" });
  for (const [side, long, deep, yaw] of [["z+", w, d, 0], ["x+", d, w, Math.PI / 2], ["z-", w, d, Math.PI], ["x-", d, w, -Math.PI / 2]] as const) {
    if (o.bare?.includes(side)) continue; const face = spotAt(g, [x, y, z], yaw);
    for (let u = -long / 2 - 0.02; u < long / 2 - 0.14;) {
      let kind = l.pick(WALL), size = sizeOf(kind, l); if (kind !== "pack") size = [size[0] * 1.12, size[1], size[2]]; const left = long / 2 - u; if (size[0] > left + 0.16) { kind = left < 0.4 ? "pack" : l.pick(["hard", "soft"] as const); size = sizeOf(kind, l); }
      const out = deep / 2 - 0.05 + size[2] / 2 * 0.55 + l(0, 0.05), tall = kind === "carton" || kind === "holdall" ? 2 : 1; let up = 0; for (let i = 0; i < tall; i++) { const q = i ? ([size[0], h - 0.04 - up, size[2]] as V3) : size, kindOf = i && kind === "holdall" ? "carton" : kind; if (q[1] < 0.2) break; bag(inner(face, [u + size[0] / 2, up, out], l(-0.07, 0.07), tall > 1 ? 0 : l(-0.09, -0.02), l(-0.03, 0.03)), kindOf, l, q, { back: true }); up += q[1]; }
      u += size[0] - 0.01;
    }
  }
  // the layer on top. Its undersides never show
  const nx = Math.max(1, Math.round(w / 0.72)), nz = Math.max(1, Math.round(d / 0.84)), top = h - 0.24; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) loose(g, "suitcase", (q) => lying(q, [x + ((i + 0.5) / nx - 0.5) * w, y + top + l(-0.02, 0.03), z + ((j + 0.5) / nz - 0.5) * d], l.one(2) ? 0 : Math.PI + l(-0.14, 0.14), l, l.pick(["hard", "soft", "trunk", "soft", "hard"] as const), [(w / nx) * 1.02, (d / nz) * 1.08]));
  if (o.tidy) return; const R = Math.min(w, d) * 0.3; for (let i = 0, n = Math.round(w * d * 0.45); i < n; i++) { const a = i * 2.4 + l(0, 1), q = Math.sqrt((i + 0.4) / n) * R, p: V3 = [x + Math.cos(a) * q, y + h + 0.03, z + Math.sin(a) * q]; loose(g, "suitcase", (g) => { if (i === 0 && l.one(4)) bag(inner(spotAt(g, p, l(0, TAU)), [0, 0.07, -0.5], 0, -Math.PI / 2), "guitar", l, sizeOf("guitar", l)); else if (l.one(3)) bag(spotAt(g, p, l(0, TAU)), "pack", l, sizeOf("pack", l)); else lying(g, p, l(0, TAU), l, l.pick(MIX)); }); }
  // and one or two that slid off. The first still stands on its wheels with its handle up, and goes off when it's hit
  for (let i = 0; i < (w > 2 ? 2 : 1); i++) { const a = l(0, TAU), side = l.one(2), p: V3 = [x + (side ? Math.sign(Math.cos(a)) * (w / 2 + (i ? 0.46 : 0.62)) : Math.cos(a) * w * 0.4), y, z + (side ? Math.sin(a) * d * 0.4 : Math.sign(Math.sin(a)) * (d / 2 + (i ? 0.46 : 0.62)))]; if (o.bare && ((o.bare.includes("x-") && p[0] < x - w / 2) || (o.bare.includes("x+") && p[0] > x + w / 2))) continue; if (i) loose(g, "suitcase", (q) => lying(q, p, l(0, TAU), l, l.pick(MIX))); else loose(g, "wheelie", (q) => wheeled(q, p, l(0, TAU), l)); }
}
