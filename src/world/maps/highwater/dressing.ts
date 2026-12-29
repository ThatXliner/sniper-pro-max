/** What makes High Water look lived in, and lately flooded. Only ever drawn: no feet, bullets, bake or dice hear of any of it. */
import type { Kit } from "../../kit";
import type { SurfaceId } from "../../surfaces";
import { around, on, paint, prism, spot, step, yawOf, type Dir, type Face, type Front, type Rect, type V2, type V3 } from "../../parts/forms";
import { signboard } from "../../parts/inside";
import { clump } from "../../parts/green";
import { blend, lathe, luck, lump, near, pare, turned, under, type Luck } from "../../parts/hand";
import { hash, limb, noise, placed, rgb, skin, stick } from "../../parts/mesh";
import { FRUIT, bottle, crock, duck, fruit, gull, mug, posy, priceCard, scrap, star, write, type Fruit } from "../../parts/odds";
import { mark, strip } from "../../parts/wear";

const TAU = Math.PI * 2, dull = { solid: false, bevel: 0 } as const, by = (c: V3, f: number): V3 => [c[0] * f, c[1] * f, c[2] * f];
/** For `pare`: the side against a wall that faces `d`. */
export const behind = (d: Dir) => { const [x, z] = step(d); return (a: number, _y: number, c: number) => a * x + c * z < -0.96; };
/** A ring turned on a lathe: a tyre, a wheel, a rim. `line` goes round its section. */
const ring = (g: Kit, s: SurfaceId, at: V3, r0: number, r1: number, w: number, o: { pitch?: number; roll?: number; yaw?: number; tint: number; seg?: number }) => lathe(g, s, at, [[r0, -w], [r1 - w * 0.5, -w], [r1, -w * 0.4], [r1, w * 0.4], [r1 - w * 0.5, w], [r0, w], [r0, -w]], { seg: 14, ...o });

// ---------------------------------------------------------------- the fish market

const CATCH = {
  mackerel: { long: 0.42, deep: 0.046, back: 0x24504e, side: 0x9ab4b8, belly: 0xe8ecea }, bream: { long: 0.38, deep: 0.088, back: 0x6a7c84, side: 0xb8c4c8, belly: 0xeceeea }, mullet: { long: 0.32, deep: 0.052, back: 0xa8362c, side: 0xd86a54, belly: 0xf0c8b4 }, bass: { long: 0.52, deep: 0.066, back: 0x4a5a5c, side: 0xa4b2b2, belly: 0xe8e8e0 }, sardine: { long: 0.23, deep: 0.026, back: 0x2f4a68, side: 0xb4c4d0, belly: 0xf0f0ec },
} as const;
type Catch = keyof typeof CATCH;
/** One fish lying on its side, nose along +z before it's turned. About 60 triangles. */
function fish(g: Kit, kind: Catch, p: V3, yaw: number, l: Luck) {
  const F = CATCH[kind], L = F.long * l(0.9, 1.1), D = F.deep * l(0.92, 1.08), T = D * 0.5, bend = l(-0.12, 0.12) * L, e = l.one(2) ? 1 : -1, f = turned(p, yaw).put, back = rgb(near(l, F.back, 0.08)), side = rgb(F.side), belly = rgb(F.belly);
  // how far along, how deep: snout, cheek, shoulder, waist, the root of its tail
  const line = [[0.5, 0.12], [0.36, 0.72], [0.12, 1], [-0.2, 0.72], [-0.4, 0.2]] as const, at = (t: number, u: number, y: number): V3 => f([(u + bend * (t * t * 4 - 0.4) * 0.3) * 1, y, t * L]);
  skin(g, "paint", [0, 1, 2, 3, 4].map((i) => line.map(([t, d]) => { const a = Math.PI * (1 - i / 4); return at(t, Math.cos(a) * D * d * e, Math.max(0.004, Math.sin(a) * T * d + 0.006)); })), { solid: false, soup: false, crease: -0.2, flip: e < 0, tint: (i, j) => (j === 0 ? by(back, 0.8) : kind === "mackerel" && i > 2 && j % 2 ? by(back, 0.5) : i < 1 ? belly : i < 3 ? side : back) });
  const y = T * 0.35, hue = blend(F.back, F.side, 0.4); scrap(g, [at(-0.38, 0, y), at(-0.56, D * 1.15, y * 0.6), at(-0.5, 0, y), at(-0.56, -D * 1.15, y * 0.6)], hue); scrap(g, [at(0.16, D * e * 0.95, y), at(-0.12, D * e * 0.8, y), at(-0.06, D * e * 1.35, y * 0.8)], hue);
  const eye = at(0.4, D * 0.22 * e, T * 0.62 + 0.012), r = D * 0.16 + 0.002; for (const [q, h, c] of [[r * 1.5, 0, 0xf0ecd8], [r * 0.8, 0.002, 0x14181a]] as const) scrap(g, [0, 1, 2, 3, 4, 5].map((i): V3 => [eye[0] + Math.cos(-i * 1.047) * q, eye[1] + h, eye[2] + Math.sin(-i * 1.047) * q]), c);
  scrap(g, [at(0.27, D * 0.55 * e, T * 0.86), at(0.3, 0, T * 1.02), at(0.27, -D * 0.5 * e, T * 0.86), at(0.255, 0, T * 1.03)], blend(F.back, 0x000000, 0.2));
}
/** Mussels in a heap, or a squid nobody has bought. */
function mussels(g: Kit, p: V3, l: Luck) { lump(g, "paint", [p[0], p[1] - 0.03, p[2]], [0.17, 0.085, 0.14], () => rgb(0x15181f), { seg: 9, rows: 2 }); for (let i = 0; i < 40; i++) { const a = i * 2.4, q = Math.sqrt(i / 40) * 0.21, f = turned([p[0] + Math.cos(a) * q, p[1] + 0.062 * (1 - (q / 0.23) ** 2) + 0.008, p[2] + Math.sin(a) * q * 0.85], l(0, TAU), l(-0.4, 0.4), l(-0.4, 0.4)).put; lathe(g, "paint", f([0, 0, 0]), [[0.012, -0.012], [0.03, 0.002], [0, 0.022]], { seg: 5, yaw: l(0, 6), roll: l(-0.7, 0.7), tint: near(l, l.one(5) ? 0x5a6a80 : 0x20242e, 0.2) }); } }
function squid(g: Kit, p: V3, yaw: number, l: Luck) { const f = turned(p, yaw).put, c = rgb(0xe0b8b0), d = rgb(0xa86a74); limb(g, "paint", [f([0, 0.03, 0.2]), f([0, 0.036, 0.06]), f([0, 0.03, -0.08])], (t) => 0.012 + 0.03 * Math.sin(Math.min(1, 0.15 + t) * 2.4), 7, { solid: false, soup: false, cap: true, crease: -0.3, tint: (i, j) => (hash(i * 3 + 1, j) < 0.4 ? d : c) }); for (const e of [-1, 1]) scrap(g, [f([0, 0.035, 0.21]), f([e * 0.085, 0.02, 0.13]), f([0, 0.035, 0.07])], 0xd8a8a4); for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.16; limb(g, "paint", [f([a * 0.12, 0.024, -0.09]), f([a * 0.4, 0.01, -0.17]), f([a * 0.75 + l(-0.03, 0.03), 0.008, -0.25])], (t) => 0.009 * (1.1 - t), 3, { solid: false, soup: false, crease: -0.5, tint: () => d }); } }

/** A fishmonger's slab: marble on legs, broken ice, and whatever came in this morning. `s` is the side people buy from. */
export function fishSlab(g: Kit, x: number, z: number, s: number) {
  const l = luck([x, 0.9, z], 61), W = 1.1, D = 0.43, top = 0.9, kind = l(), swept = kind < 0.14, U = 18, V = 7, seed = l(0, 90), high = (u: number, v: number) => (Math.abs(u) > W - 0.02 || Math.abs(v) > D - 0.02 ? 0.004 : 0.035 + 0.06 * noise(u * 5 + seed, v * 6));
  // legs, a shelf under it and a drain at one end
  pare(g, () => { for (const e of [-0.95, 0.95]) for (const q of [-0.3, 0.3]) g.box("limewash", x + e, 0, z + q, 0.16, 0.72, 0.16, { ...dull, tint: 0xd8d2c6 }); }, under); g.box("limewash", x, 0.72, z, 2.2, 0.08, 0.8, { ...dull, tint: 0xd0c8ba }); g.box("limewash", x, 0.18, z, 1.86, 0.06, 0.66, { ...dull, tint: 0xc4bcae }); g.box("marble", x, 0.8, z, 2.5, 0.1, 1.1, { solid: false, bevel: 0.02 });
  for (let i = 0; i < 3; i++) if (!l.one(3)) { const u = x - 0.6 + i * 0.6 + l(-0.08, 0.08); if (l.one(2)) crate(g, [u, 0.24, z], l(-0.12, 0.12), 0.46, 0.42, 0.2, near(l, 0xd8c0a0, 0.1)); else lathe(g, "paint", [u, 0.24, z], [[0.13, 0], [0.17, 0.26], [0.16, 0.26], [0.125, 0.03], [0, 0.03]], { seg: 10, tint: l.pick([0x3f6f8a, 0xc8503c, 0xe8e0d0]) }); }
  if (swept) { for (let i = 0; i < 7; i++) lump(g, "paint", [x + l(-0.9, 0.9), top, z + l(-0.35, 0.35)], [l(0.03, 0.09), 0.012, l(0.03, 0.07)], () => rgb(0xe4eef0), { seg: 6, rows: 2 }); lathe(g, "paint", [x + 0.7, top, z], [[0.13, 0], [0.17, 0.26], [0.16, 0.26], [0.125, 0.03], [0, 0.03]], { seg: 10, tint: 0x3f6f8a }); priceCard(g, [x - 0.2, top, z + s * 0.2], s > 0 ? 0 : Math.PI, l, 0.05); return; }
  skin(g, "snow", Array.from({ length: U + 1 }, (_, i) => Array.from({ length: V + 1 }, (_, j): V3 => { const u = -W + (2 * W * i) / U, v = D - (2 * D * j) / V, r = Math.abs(u) > W - 0.01 || Math.abs(v) > D - 0.01 ? 0 : 1; return [x + u + r * 0.04 * (hash(i, j + seed) - 0.5), top + high(u, v) + r * 0.028 * hash(i * 7, j + seed), z + v + r * 0.04 * (hash(j, i + seed) - 0.5)]; })), { solid: false, soup: false, crease: 0.99, tint: (i, j) => { const q = 0.78 + 0.34 * hash(i + seed, j); return [q * 0.86, q * 1.0, q * 1.12]; } });
  for (let i = 0; i < 12; i++) { const a = l(-1, 1); lump(g, "paint", [x + a * W * 0.98, top, z + s * (D + l(0.01, 0.07))], [l(0.012, 0.03), l(0.01, 0.025), l(0.012, 0.03)], () => rgb(0xe0eef2), { seg: 4, rows: 1 }); }
  // four sorts, each laid out its own way
  const bag: (Catch | "mussels" | "squid")[] = ["mackerel", "bream", "mullet", "bass", "sardine", "mussels", "squid"], h = (u: number, v: number) => top + high(u, v) + 0.022; for (let q = 0; q < 4; q++) {
    const u0 = -0.82 + q * 0.545, what = bag.splice(Math.floor(l(0, bag.length)), 1)[0]!, yaw0 = l.pick([0.25, -0.25, 0.5, -0.4]) + (s > 0 ? 0 : Math.PI);
    if (what === "mussels") mussels(g, [x + u0, h(u0, 0), z], l); else if (what === "squid") for (let i = 0; i < 3; i++) squid(g, [x + u0 - 0.14 + i * 0.14, h(u0 - 0.14 + i * 0.14, 0), z + l(-0.04, 0.04)], yaw0 + l(-0.12, 0.12), l);
    else { const F = CATCH[what], pitch = F.deep * 2.15 + 0.012, n = Math.min(what === "sardine" ? 8 : 7, Math.floor(0.5 / pitch) + 1), rows = what === "sardine" ? 2 : 1, gone = l.one(3) ? Math.floor(l(0, n)) : -1; for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) { if (i === gone) continue; const u = u0 + (i - (n - 1) / 2) * pitch, v = rows > 1 ? (r - 0.5) * 0.32 : l(-0.03, 0.03); fish(g, what, [x + u, h(u, v), z + v], yaw0 * 0.6 + l(-0.07, 0.07), l); } }
    if (!l.one(4)) priceCard(g, [x + u0 + l(-0.08, 0.08), top + 0.02, z + s * (D - 0.05)], (s > 0 ? 0 : Math.PI) + l(-0.2, 0.2), l, 0.07);
  }
  if (l.one(2)) { const u = l(-0.7, 0.7); lathe(g, "paint", [x + u, top + 0.09, z - s * 0.24], [[0.05, -0.04], [0.056, 0], [0, 0.06]], { seg: 6, tint: 0xf4d030 }); } if (l.one(3)) gull(g, [x + l.pick([-1.12, 1.12]), top, z - s * 0.2], l(0, 6));
}

// ---------------------------------------------------------------- crates and barges

/** An open box made of slats, `w` wide, `d` deep and `h` high. 60 triangles. */
export function crate(g: Kit, p: V3, yaw: number, w: number, d: number, h: number, tint: number, n = 2) {
  placed(g, p, yaw, () => { const l = luck([0, 0, 0], 62), t = 0.018, gap = 0.022, s = h / n - gap; pare(g, () => { for (let i = 0; i < n; i++) for (const e of [-1, 1]) { g.box("woodLight", 0, (i * h) / n + gap * 0.6, e * (d / 2 - t / 2), w, s, t, { ...dull, tint: near(l, tint, 0.08), roll: l(-0.008, 0.008) }); g.box("woodLight", e * (w / 2 - t / 2), (i * h) / n + gap * 0.6, 0, t, s, d - t * 2, { ...dull, tint: near(l, tint, 0.08) }); } }, under); pare(g, () => { for (const a of [-1, 1]) for (const b of [-1, 1]) g.box("woodLight", a * (w / 2 - 0.035), 0, b * (d / 2 - 0.035), 0.035, h + 0.01, 0.035, { ...dull, tint: near(l, tint, 0.12) }); }, under); });
}
/** A crate heaped with one thing. The ones underneath are only a colour. */
export function produce(g: Kit, kind: Fruit, p: V3, yaw: number, w: number, d: number, h: number, tint: number) {
  crate(g, p, yaw, w, d, h, tint, h > 0.6 ? 4 : 2);
  placed(g, p, yaw, () => {
    const l = luck([0, 1, 0], 63), r = FRUIT[kind].r, long = kind === "carrot" || kind === "aubergine", px = long ? r * (kind === "carrot" ? 3.2 : 2.3) : r * 2.2, pz = long ? r * (kind === "carrot" ? 7 : 4) : r * 2.1, X = w / 2 - r - 0.03, Z = d / 2 - (long ? pz * 0.45 : r) - 0.03, nx = Math.max(1, Math.round((2 * X) / px)), nz = Math.max(1, Math.round((2 * Z) / pz)), dip = l(-0.6, 0.6), y = h - r * 0.55;
    g.poly("cloth", [[-w / 2 + 0.02, y - r * 0.3, d / 2 - 0.02], [w / 2 - 0.02, y - r * 0.3, d / 2 - 0.02], [w / 2 - 0.02, y - r * 0.3, -d / 2 + 0.02], [-w / 2 + 0.02, y - r * 0.3, -d / 2 + 0.02]], [0, 1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], blend(FRUIT[kind].skin[1], 0x120c08, 0.7), false, false);
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const u = -1 + (2 * i) / nx, v = -1 + (2 * j) / nz, heap = 1 - 0.5 * (u * u + v * v); if (l.one(16)) continue; fruit(g, kind, [u * X + (j % 2 ? px * 0.2 : 0) * (1 - Math.abs(u)) + l(-0.01, 0.01), y + Math.max(0, heap) * r * 1.5 - (Math.abs(u - dip) < 0.3 && v > 0.3 ? r * 0.5 : 0), v * Z + l(-0.01, 0.01)], l, { ripe: l(0.25, 0.75), bad: l.one(60), ...(long ? { yaw: l(-0.2, 0.2) } : {}) }); }
    if (l.one(2)) priceCard(g, [l(-0.15, 0.15), h, d * 0.36], l(-0.3, 0.3), l, 0.12);
  });
}
/** An old tyre on a rope, against a hull that faces `e` along x. */
export function fender(g: Kit, x: number, y: number, z: number, e: number, top: number) { const l = luck([x, y, z], 64), drop = l(-0.06, 0.04), c: V3 = [x, y + drop, z]; ring(g, "rubber", c, 0.13, 0.25, 0.075, { roll: Math.PI / 2, pitch: 0, tint: near(l, 0x26282a, 0.12), seg: 12 }); for (const q of [-0.05, 0.05]) stick(g, "cloth", [x - e * 0.04, top, z + q * 2.4], [x, y + drop + 0.2, z + q], 0.022, 0.022, 0xc8b48c); }
/** Rope coiled down flat, with its end left lying. */
export function coil(g: Kit, p: V3, r = 0.2, tint = 0xc8b48c) { const l = luck(p, 65), a0 = l(0, 6); for (let j = 0; j < 3; j++) ring(g, "cloth", [p[0] + l(-0.012, 0.012), p[1] + 0.02 + j * 0.036, p[2] + l(-0.012, 0.012)], r * 0.6, r - j * 0.012, 0.018, { tint: near(l, tint, 0.1), seg: 12 }); limb(g, "cloth", [0, 1, 2, 3].map((i): V3 => { const a = a0 + i * 0.4, q = r + i * 0.1; return [p[0] + Math.cos(a) * q, p[1] + 0.018, p[2] + Math.sin(a) * q]; }), () => 0.017, 4, { solid: false, soup: false, crease: -0.5, tint: () => rgb(tint, 0.9) }); }
/** Sand as it falls off a shovel: a heap `r` across with a bite out of it, and the shovel. */
export function sandHeap(g: Kit, p: V3, r: number, high: number) {
  const l = luck(p, 66), s = l(0, 90); const line: V2[] = [[1.12, 0], [0.9, 0.17], [0.58, 0.5], [0.3, 0.84], [0.1, 0.98], [0, 1]], N = 18; skin(g, "sand", Array.from({ length: N }, (_, i) => line.map(([q, y], j): V3 => { const u = 1 - i / N, a = u * TAU, d = 1 + 0.2 * (noise(u * 7 + s, j * 0.8) - 0.5) - (j > 0 && j < 4 && u > 0.55 && u < 0.8 ? 0.2 : 0); return [p[0] + Math.cos(a) * q * r * d, p[1] + y * high, p[2] + Math.sin(a) * q * r * d]; })), { closed: true, solid: false, soup: false, crease: 0.2, tint: (i, j) => { const q = 0.85 + 0.2 * hash(i, j); return [q, q * 0.95, q * 0.86]; } });
  const f = turned([p[0] - r * 0.3, p[1] + high * 0.62, p[2] - r * 0.42], 0.7, -0.35, 0.12).put; stick(g, "wood", f([0, 0, 0]), f([0, 0.95, 0]), 0.034, 0.034, 0xb8906a); stick(g, "wood", f([-0.09, 0.97, 0]), f([0.09, 0.97, 0]), 0.034, 0.034, 0xa87c58); scrap(g, [f([-0.11, 0.06, 0.012]), f([0.11, 0.06, 0.012]), f([0.1, -0.22, 0.02]), f([-0.1, -0.22, 0.02])], 0x6a6e70);
}

// ---------------------------------------------------------------- gondolas

/** What a gondola was missing: a floor over the water, a proper seat, a fork for the oar and the iron on its bow. In its own coordinates, water at 0. `width` is half the hull at `z`. */
export function gondolaFittings(g: Kit, width: (z: number) => number, cloth: number, covered: boolean) {
  const l = luck([0, 0, 0], 67), Y = 0.055, zs = [-3.6, -2.4, -1.2, 0, 1.2, 2.4, 3.6]; for (let i = 0; i + 1 < zs.length; i++) for (let q = 0; q < 4; q++) { const [a, b] = [zs[i]!, zs[i + 1]!], [wa, wb] = [width(a) * 0.86, width(b) * 0.86], u = -1 + q / 2, v = u + 0.5 - 0.02; g.poly("wood", [[u * wb, Y, b], [v * wb, Y, b], [v * wa, Y, a], [u * wa, Y, a]], [0, 1, 0], [[u, b], [v, b], [v, a], [u, a]], near(l, 0x6a4a38, 0.14), false, false); }
  if (!covered) {
  // the seat has a box under it, a rounded back and gilt along the top
  pare(g, () => { g.box("wood", 0, Y, -0.6, 0.94, 0.15, 0.62, { ...dull, tint: 0x2a2422 }); }, under); limb(g, "enamel", [[-0.52, 0.4, -0.86], [-0.42, 0.66, -1.02], [-0.18, 0.8, -1.08], [0.18, 0.8, -1.08], [0.42, 0.66, -1.02], [0.52, 0.4, -0.86]], () => 0.026, 5, { solid: false, soup: false, crease: -0.4, tint: () => rgb(0xd8a848) });
  for (const e of [-1, 1]) { g.box("cloth", e * 0.22, 0.34, -0.58, 0.4, 0.07, 0.5, { solid: false, bevel: 0.025, tint: near(l, cloth, 0.08) }); lathe(g, "enamel", [e * 0.36, Y, 0.62], [[0.15, 0], [0.16, 0.2], [0.13, 0.24], [0, 0.26]], { seg: 9, tint: (_, j) => (j > 1 ? rgb(cloth) : rgb(0x2a2422)) }); }
  g.box("cloth", 0, Y, 0.62, 0.5, 0.012, 1.5, { ...dull, tint: blend(cloth, 0x000000, 0.25) });
  }
  // the fork
  limb(g, "wood", [[0.62, 0.3, -2.5], [0.66, 0.5, -2.5], [0.6, 0.62, -2.46], [0.68, 0.74, -2.44]], (t) => 0.045 - t * 0.016, 6, { solid: false, soup: false, cap: true, crease: -0.4, tint: () => rgb(0x8a5a38) }); limb(g, "wood", [[0.64, 0.56, -2.49], [0.72, 0.62, -2.56], [0.7, 0.7, -2.58]], () => 0.022, 5, { solid: false, soup: false, cap: true, crease: -0.4, tint: () => rgb(0x8a5a38) });
  // the iron: a blade down the stem, six teeth forward and one back, and a doge's hat
  const steel = paint("enamel", 0x8d99a6), T = 0.016, bit = (p: V2[]) => prism(g, steel, "x", -T, T, p, false); bit([[4.98, 0.62], [5.12, 0.6], [5.22, 1.0], [5.1, 1.02]]); bit([[5.1, 1.0], [5.22, 0.99], [5.25, 1.44], [5.14, 1.44]]); for (let i = 0; i < 6; i++) { const y = 0.82 + i * 0.095, z = 5.14 + i * 0.015; bit([[z, y], [z + 0.19, y + 0.005], [z + 0.19, y + 0.055], [z, y + 0.055]]); } bit([[5.12, 1.2], [4.98, 1.21], [4.98, 1.255], [5.12, 1.255]]);
  bit([[5.12, 1.42], [5.3, 1.44], [5.44, 1.56], [5.42, 1.62], [5.28, 1.66], [5.13, 1.6]]); limb(g, "shipPaint", [[0, 0.93, -4.96], [0, 1.08, -5.06], [0, 1.16, -5.2]], (t) => 0.035 * (1.15 - t), 5, { solid: false, soup: false, cap: true, crease: -0.4, tint: () => rgb(0x1c2024) });
}
/** The tarpaulin they button over one that isn't going anywhere. */
export function tarpaulin(g: Kit, width: (z: number) => number, high: (z: number) => number, tint: number) {
  const zs = Array.from({ length: 9 }, (_, i) => -3.1 + i * 0.75); skin(g, "cloth", [-1.05, -0.62, 0, 0.62, 1.05].map((u) => zs.map((z, j): V3 => [-u * width(z), high(z) + (Math.abs(u) > 1 ? -0.1 : Math.abs(u) > 0.1 ? 0.14 : 0.3) - (j % 2 && Math.abs(u) < 1 ? 0.05 : 0), z])), { solid: false, soup: false, flip: true, crease: 0.6, tint: (_, j) => rgb(tint, j % 2 ? 0.86 : 1.04) });
}

// ---------------------------------------------------------------- the square

/** A cafe table with a cast iron foot. The solid it stands for is drawn by the map. */
export function table(g: Kit, x: number, y: number, z: number, r: number, l: Luck, top = l.pick([0xe8e4da, 0x8a3a34, 0x3f6a5a])) {
  lathe(g, "paint", [x, y + 0.7, z], [[0, 0], [r - 0.012, 0], [r, 0.008], [r, 0.028], [r - 0.012, 0.035], [0, 0.035]], { seg: 20, tint: (_, j) => (j < 4 && j > 0 ? rgb(0xa8acaa) : rgb(top)) }); lathe(g, "enamel", [x, y, z], [[0.05, 0.05], [0.03, 0.12], [0.026, 0.3], [0.042, 0.34], [0.026, 0.38], [0.028, 0.64], [0.09, 0.7]], { seg: 7, tint: 0x2e3234 }); const a0 = l(0, 2); for (let i = 0; i < 3; i++) { const a = a0 + (i * TAU) / 3, c = Math.cos(a), s = Math.sin(a); limb(g, "enamel", [[x + c * 0.02, y + 0.11, z + s * 0.02], [x + c * 0.16, y + 0.07, z + s * 0.16], [x + c * 0.27, y + 0.02, z + s * 0.27]], (t) => 0.024 - t * 0.008, 5, { solid: false, soup: false, cap: true, crease: -0.4, tint: () => rgb(0x2e3234) }); }
}
/** A barrel on its end that does for a table leg: staves and three hoops. */
export function keg(g: Kit, x: number, y: number, z: number, r: number, h: number) { const l = luck([x, y, z], 68), s = l(0, 60), line: V2[] = [[0.8, 0], [0.88, 0.1], [0.905, 0.15], [0.99, 0.36], [1, 0.43], [1, 0.57], [0.99, 0.64], [0.905, 0.85], [0.88, 0.9], [0.8, 1], [0, 1]]; lathe(g, "wood", [x, y, z], line.map(([q, t]): V2 => [q * r, t * h]), { seg: 14, tint: (u, j) => by(rgb([1, 3, 6, 8].includes(j) ? 0xb88a60 : 0xb08258), 0.82 + 0.36 * hash(Math.round(u * 14) + s, 1)) }); for (const [t, q] of [[0.1, 0.9], [0.37, 1.0], [0.585, 1.012], [0.85, 0.915]] as const) lathe(g, "enamel", [x, y + t * h, z], [[q * r + 0.002, 0], [q * r + 0.006 + (t < 0.5 ? 0.006 : -0.004), 0.045]], { seg: 14, tint: 0x4a443e }); }
/** The well: a carved stone drum on a round step, with a lid of boards strapped down over it. */
export function wellHead(g: Kit, x: number, z: number) {
  const seg = 32, l = luck([x, 0, z], 69), stone = rgb(0xf0e8da), worn = (u: number, j: number): V3 => { const q = 0.86 + 0.2 * noise(u * 14, j * 1.3), w = j < 3 ? 0.82 : 1; return [stone[0] * q * w, stone[1] * q * (j < 3 ? 0.9 : 1), stone[2] * q * w]; };
  lathe(g, "limewash", [x, 0, z], [[1.33, 0], [1.33, 0.2], [1.29, 0.255]], { seg, tint: worn }); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU + 0.012, b = ((i + 1) / 10) * TAU - 0.012, m = (a + b) / 2, P = (q: number, o: number): V3 => [x + Math.cos(q) * o, 0.255, z + Math.sin(q) * o], pts = [P(b, 0.8), P(m, 0.8), P(a, 0.8), P(a, 1.292), P((a + m) / 2, 1.292), P(m, 1.292), P((b + m) / 2, 1.292), P(b, 1.292)].reverse(); g.poly("limewash", pts, [0, 1, 0], pts.map((q): V2 => [q[0], q[2]]), near(l, 0xece2d2, 0.1), false, false); } lathe(g, "limewash", [x, 0.246, z], [[1.29, 0], [0.8, 0.001]], { seg: 20, tint: 0x8a8274 }); // eight panels round it, with a post between each and the next
  lathe(g, "limewash", [x, 0, z], [[0.9, 0.25], [0.9, 0.36], [0.83, 0.42], [0.79, 0.46], [0.83, 0.84], [0.9, 0.9], [0.96, 0.98], [0.97, 1.09], [0.93, 1.15], [0.74, 1.15]], { seg, tint: (u, j) => { const c = worn(u, j + 3); return (j === 3 || j === 4) && Math.round(u * seg) % 4 ? by(c, 0.84) : c; }, dent: (u, j) => ((j === 3 || j === 4) && Math.round(u * seg) % 4 === 0 ? 1.075 : 1) });
  for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + TAU / 16, c = Math.cos(a), s = Math.sin(a), P = (u: number, y: number, o = 0.845): V3 => [x + c * o - s * u, y, z + s * o + c * u]; if (i % 2) for (const [q, h] of [[0.11, 0], [0.065, 0.02]] as const) scrap(g, Array.from({ length: 8 }, (_, n) => P(Math.cos(-n * 0.785) * q, 0.66 + Math.sin(-n * 0.785) * q, 0.85 + h)), h ? 0xe0d4c0 : 0xb8ac98); else { scrap(g, [P(0.1, 0.78), P(0.1, 0.64), P(0, 0.5), P(-0.1, 0.64), P(-0.1, 0.78)], 0xb8ac98); scrap(g, [P(0.075, 0.76, 0.86), P(0.075, 0.65, 0.86), P(0, 0.54, 0.86), P(-0.075, 0.65, 0.86), P(-0.075, 0.76, 0.86)], 0xe4d8c4); } }
  for (let i = 0; i < 7; i++) { const u = -0.6 + i * 0.2, w = Math.sqrt(Math.max(0.02, 0.73 ** 2 - (Math.abs(u) + 0.06) ** 2)); pare(g, () => g.box("wood", x + u, 1.15, z, 0.188, 0.045, w * 2, { ...dull, tint: near(l, 0x9a7a5c, 0.16) }), under); } for (const e of [-0.36, 0.36]) pare(g, () => g.box("enamel", x, 1.19, z + e, 1.24, 0.014, 0.07, { ...dull, tint: 0x3c3a38 }), under); ring(g, "enamel", [x, 1.205, z], 0.06, 0.085, 0.012, { tint: 0x3c3a38, seg: 10 }); posy(g, [x + 0.3, 1.195, z - 0.12], l); lathe(g, "paint", [x - 0.32, 1.195, z + 0.14], [[0.1, 0], [0.11, 0.02], [0, 0.006]], { seg: 10, tint: 0xe8e4da });
}
/** A shop shut for the flood: the roller in its frame and its box, a lock at the foot, a striped awning with a scalloped edge and a name over it. */
export function shutShop(f: Face, u: number, name: string, hue: number, trade: number) {
  const g = f.k, l = luck(spot(f, u, 0, 0), 70), W = 2, H = 2.5, back = behind(f.side), roller = near(l, hue, 0.08), up = l.one(3) ? l(0.06, 0.24) : 0;
  pare(g, () => {
    on(f, "rubber", u, 0, 0.012, W, H, 0.02, { tint: 0x2c2826 }); on(f, "paint", u, 0.12 + up, 0.03, W, H - 0.12 - up, 0.03, { tint: roller }); for (let y = 0.24 + up; y < H - 0.1; y += 0.155) on(f, "paint", u, y, 0.055, W, 0.1, 0.03, { tint: near(l, roller, 0.03) }); on(f, "enamel", u, 0.04 + up, 0.06, W, 0.09, 0.05, { tint: 0x5a5e5e });
    for (const e of [-1, 1]) { on(f, "limewash", u + e * (W / 2 + 0.09), 0, 0.05, 0.18, H + 0.02, 0.14, { tint: 0xeee4d4 }); on(f, "enamel", u + e * (W / 2 - 0.03), 0.02, 0.08, 0.06, H, 0.06, { tint: 0x5a5e5e }); on(f, "limewash", u + e * (W / 2 + 0.09), 0, 0.07, 0.24, 0.32, 0.18, { tint: 0xe0d4c4 }); } on(f, "limewash", u, H, 0.08, W + 0.5, 0.17, 0.2, { tint: 0xeee4d4 });
    on(f, "enamel", u, 0.12 + up, 0.1, 0.22, 0.03, 0.03, { tint: 0x3a3e3e }); on(f, "paint", u + 0.32, 0.04 + up, 0.11, 0.07, 0.08, 0.03, { tint: 0xd0a040 });
  }, back);
  // the awning, wound half in
  const n = 9, w = (W + 0.24) / n, out = 0.86, y0 = 3.04, y1 = 2.72; for (let i = 0; i < n; i++) { const a = u - (W + 0.24) / 2 + i * w, b = a + w, tint = i % 2 ? 0xf0e8d8 : trade, m = (a + b) / 2; scrap(g, [spot(f, a, y0, 0.06), spot(f, b, y0, 0.06), spot(f, b, y1, out), spot(f, a, y1, out)], tint); scrap(g, [spot(f, a, y1, out), spot(f, b, y1, out), spot(f, b, y1 - 0.14, out + 0.015), spot(f, m + w * 0.25, y1 - 0.2, out + 0.02), spot(f, m - w * 0.25, y1 - 0.2, out + 0.02), spot(f, a, y1 - 0.14, out + 0.015)], blend(tint, 0x000000, 0.08)); }
  for (const e of [-1, 1]) stick(g, "enamel", spot(f, u + e * (W / 2 + 0.06), 2.3, 0.05), spot(f, u + e * (W / 2 + 0.06), y1 + 0.01, out - 0.03), 0.028, 0.028, 0x4a4e50); signboard(f, name, u, 3.2, 0.24, { board: paint("wood", blend(trade, 0x2a2420, 0.25)), ink: 0xf4ead4 });
  if (l.one(2)) { const p = spot(f, u - 0.5, 1.5, 0.078), yaw = yawOf(f.side); placed(g, p, yaw + 0, () => { scrap(g, [[-0.16, -0.12, 0], [0.16, -0.12, 0], [0.16, 0.12, 0], [-0.16, 0.12, 0]], 0xf0e8d4); for (let i = 0; i < 3; i++) scrap(g, [[-0.11, 0.05 - i * 0.055, 0.003], [0.11 - i * 0.04, 0.05 - i * 0.055, 0.003], [0.11 - i * 0.04, 0.066 - i * 0.055, 0.003], [-0.11, 0.066 - i * 0.055, 0.003]], 0x3a3e4a); }, { roll: l(-0.08, 0.08) }); }
}
/** Sandbags along a doorstep, two deep where somebody took it seriously. `at` is the middle of the row. */
export function sandbags(f: Face, u: number, out: number, wide: number) {
  const g = f.k, l = luck(spot(f, u, 0, out), 71), n = Math.round(wide / 0.56), rows = l.one(3) ? 1 : 2; for (let j = 0; j < rows; j++) for (let i = 0; i < n - j; i++) { if (j && l.one(5)) continue; const q = u + (i - (n - 1 - j) / 2) * 0.56 + l(-0.03, 0.03), p = spot(f, q, 0.02 + j * 0.17, out + l(-0.03, 0.03)), X = f.side[0] === "x", c = near(l, l.one(7) ? 0x7a8a6a : 0xc8b48c, 0.14); g.sack("cloth", p[0], p[1], p[2], 0.6, 0.21, 0.36, (X ? Math.PI / 2 : 0) + l(-0.1, 0.1), blend(c, 0x5a5a48, j ? 0 : 0.35)); }
}

// ---------------------------------------------------------------- the garden, and stone things

/** A raised bed: a kerb of brick with a stone lip, dark soil in it, and something out in flower. */
export function bed(g: Kit, x0: number, x1: number, z0: number, z1: number, high: number, gaps: readonly number[]) {
  const l = luck([x0, 0, z0], 72), T = 0.13; pare(g, () => { for (const [a, b, c, d] of [[x0, x1, z0, z0 + T], [x0, x1, z1 - T, z1], [x0, x0 + T, z0 + T, z1 - T], [x1 - T, x1, z0 + T, z1 - T]] as const) { g.slab("oldBrick", a, b, -0.05, high - 0.05, c, d, { ...dull, tint: 0xffe8dc }); const X = b - a > d - c, L = X ? b - a : d - c, n = Math.max(1, Math.round(L / 0.9)); for (let i = 0; i < n; i++) { const p = (X ? a : c) + (L * i) / n + 0.006, q = (X ? a : c) + (L * (i + 1)) / n - 0.006, tint = near(l, 0xe8dcc8, 0.09); if (X) g.slab("limewash", p, q, high - 0.05, high + l(-0.004, 0.012), c - 0.025, d + 0.025, { solid: false, bevel: 0.012, tint }); else g.slab("limewash", a - 0.025, b + 0.025, high - 0.05, high + l(-0.004, 0.012), p, q, { solid: false, bevel: 0.012, tint }); } } }, under);
  const nx = Math.round((x1 - x0) / 0.55), zs = [z0 + T, (z0 + z1) / 2, z1 - T], s = l(0, 90); skin(g, "mud", Array.from({ length: nx + 1 }, (_, i) => [...zs].reverse().map((z, j): V3 => [x0 + T + ((x1 - x0 - T * 2) * i) / nx, high - 0.1 + (j === 1 ? 0.05 + 0.06 * noise(i * 0.7 + s, 1) : 0), z])), { solid: false, soup: false, crease: 0, tint: () => [0.42, 0.33, 0.26] });
  const hues = [0xffd0d8, 0xffe8a0, 0xffffff, 0xf0b8ff]; for (let i = 0, n = Math.round((x1 - x0) * 2.2); i < n; i++) { const x = x0 + 0.3 + ((x1 - x0 - 0.6) * (i + l(0, 0.8))) / n; if (gaps.some((q) => Math.abs(q - x) < 0.16)) continue; clump(g, [x, high - 0.08, l(z0 + 0.24, z1 - 0.24)], l.one(3) ? "grass" : "flower", l(0.4, 0.75), l.pick(hues)); }
}
/** A round stone tub: turned mouldings, a wet ring round its foot and earth in the top. */
export function tub(g: Kit, x: number, z: number, r: number, high: number) {
  const l = luck([x, 0, z], 73), c = rgb(0xf0e6d6); lathe(g, "limewash", [x, 0, z], [[r * 1.05, 0], [r * 1.05, high * 0.16], [r * 0.95, high * 0.24], [r * 0.93, high * 0.66], [r * 1.02, high * 0.8], [r * 1.02, high * 0.97], [r * 0.98, high], [r * 0.82, high], [r * 0.82, high - 0.09]], { seg: 28, tint: (u, j) => { const q = (j < 2 ? 0.74 : 0.92) + 0.16 * noise(u * 12, j); return [c[0] * q, c[1] * q * (j < 2 ? 1.06 : 1), c[2] * q]; } });
  lathe(g, "mud", [x, high - 0.09, z], [[r * 0.84, 0], [r * 0.5, 0.05], [0, 0.08]], { seg: 14, tint: () => [0.42, 0.33, 0.26], dent: (u, j) => 1 + 0.06 * noise(u * 9, j) }); for (let i = 0; i < 9; i++) { const a = i * 0.7 + l(-0.2, 0.2), q = r * l(0.55, 0.72); clump(g, [x + Math.cos(a) * q, high - 0.06, z + Math.sin(a) * q], i % 3 ? "flower" : "grass", l(0.4, 0.65), l.pick([0xffffff, 0xffe0e8, 0xffe8a0])); }
}
/** A turned bollard on a square foot, `r` half as wide as what it stands for, with a rope groove polished into it. */
export function bollard(g: Kit, x: number, z: number, r: number, h: number) { const l = luck([x, 0, z], 74), c = rgb(near(l, 0xf0e8da, 0.06)); pare(g, () => g.box("limewash", x, 0, z, r * 2, h * 0.26, r * 2, { solid: false, bevel: 0.02, tint: near(l, 0xe0d6c6, 0.06) }), under); lathe(g, "limewash", [x, 0, z], [[r * 0.86, h * 0.26], [r * 0.8, h * 0.36], [r * 0.66, h * 0.5], [r * 0.66, h * 0.66], [r * 0.92, h * 0.8], [r * 0.92, h * 0.92], [r * 0.6, h * 1.02], [0, h * 1.06]], { seg: 14, tint: (u, j) => by(c, j === 3 || j === 2 ? 0.72 : 0.9 + 0.14 * noise(u * 9, j)) }); if (l.one(2)) { for (let i = 0; i < 2; i++) ring(g, "cloth", [x, h * (0.54 + i * 0.075), z], r * 0.6, r * 0.78, 0.019, { tint: 0xc8b48c, seg: 12 }); } }

// ---------------------------------------------------------------- what the water did to the walls

/** Where the flood has been: a green tide line at the foot of a wall, dirt over it and plaster gone where the salt got in. `gaps` are the doors. */
export function tideline(f: Face, a: number, b: number, gaps: readonly { at: number; w: number; lo: number; hi: number }[] = [], o: { y?: number; high?: number; much?: number; brick?: boolean; out?: number } = {}) {
  const y = o.y ?? 0, h = o.high ?? 0.75, l = luck(spot(f, (a + b) / 2, y, 0), 75), slide = l(0, 6), out = o.out ?? 0.006; strip(f, "grime", a, b, y, h * 1.7, { tint: 0x4a4636, strength: 0.55 * (o.much ?? 1), gaps, slide: slide + 2, out }); strip(f, "grime", a, b, y, h * 0.8, { tint: 0x2f4028, strength: 0.95 * (o.much ?? 1), gaps, slide, out: out + 0.003 });
  if (o.brick === false) return; for (let u = a + l(0.8, 2.4); u < b - 0.9; u += l(2.6, 4.6)) { const w = l(1, 1.7); if (gaps.some((q) => Math.abs(q.at - u) < q.w / 2 + w / 2 + 0.15)) continue; mark(f, l.pick(["flakeLow", "flakeA", "flakeC"]), u, y + l(0.5, 0.95), { wide: w, flip: l.one(2), out: out - 0.002 }); }
}
/** Runs down a wall from a ledge at `y`. */
export const runs = (f: Face, a: number, b: number, y: number, h: number, strength = 0.6, out = 0.006) => strip(f, "runoff", a, b, y - h, h, { tint: 0x4a463a, strength, slide: luck(spot(f, a, y, 0), 76)(0, 6), out });

/** The same for a whole house, over the stone course at its foot and up the plaster above it. */
export function soaked(g: Kit, fronts: readonly Front[], dry: readonly Dir[] = []) {
  for (const o of fronts) { if (dry.includes(o.face.side)) continue; const f = { ...o.face, k: g }, foot = o.foot ?? 0, l = luck(spot(f, o.from, 0, 0), 79), low = o.gaps.filter((q) => q.lo < 2.4).map((q) => ({ at: q.at, w: q.w + 0.44, lo: q.lo - 0.2, hi: q.hi + 0.3 })), at = (y: number) => low.filter((q) => q.lo < y);
    if (foot) strip(f, "grime", o.from, o.to, 0, foot + 0.3, { tint: 0x2f4028, strength: 1, gaps: [...at(foot), { at: (o.from + o.to) / 2, w: o.to - o.from + 1, lo: foot - 0.005, hi: 9 }], slide: l(0, 6), out: 0.078 }); strip(f, "grime", o.from, o.to, foot, 0.75, { tint: 0x35452c, strength: 0.95, gaps: at(foot + 0.75), slide: l(0, 6), out: 0.009 }); strip(f, "grime", o.from, o.to, foot, 1.5, { tint: 0x4a4636, strength: 0.6, gaps: at(foot + 1.5), slide: l(0, 6), out: 0.006 });
    for (let u = o.from + l(0.8, 2.2); u < o.to - 0.8; u += l(2.2, 4.2)) { const w = l(0.9, 1.6); if (!low.some((q) => Math.abs(q.at - u) < (q.w + w) / 2)) mark(f, l.pick(["flakeLow", "flakeA", "flakeC"]), u, foot + l(0.45, 0.8), { wide: w, flip: l.one(2), out: 0.004 }); } }
}
/** Where the glazing bars of a shop window stand, and how deep the case behind them is. Any farther out and somebody against the wall would look into it: people are 34 cm to a side. */
const BARS = 0.175;
/** A shop window: a shallow case standing out from the glass at `o`, with a curtain across its top and two shelves of whatever they sell. Its goods are half round, since nobody gets to see their backs. */
export function shopWindow(f: Face, u: number, y: number, w: number, h: number, o: number) {
  const g = f.k, l = luck(spot(f, u, y, 0), 80), r = f.side === "z+" || f.side === "x-" ? 1 : -1, kind = l.pick(["pots", "loaves", "hats"] as const), cloth = l.pick([0x8a3a3a, 0x3a5a6a, 0xc8a868]), P = (x: number, v: number, d: number): V3 => spot(f, u + r * x, v, o + d), box = (s: SurfaceId, x: number, v: number, d: number, W: number, H: number, D: number, tint: number) => on(f, s, u + r * x, v, o + d, W, H, D, { tint });
  /** Half of something turned: an outline of [how far out, how high] standing at `x`, `n` flats to it. `flat` squashes it front to back. */
  const half = (s: SurfaceId, x: number, v: number, line: readonly V2[], tint: (i: number, j: number) => V3, flat = 1, n = 4) => skin(g, s, Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * (1 - i / n); return line.map(([q, t]) => P(x + Math.cos(a) * q, v + t, 0.018 + Math.sin(a) * q * flat)); }), { solid: false, soup: false, crease: 0.35, tint });
  // the case, its bars, and a curtain in folds on a brass rail
  pare(g, () => { for (const e of [-1, 1]) box("limewash", e * (w / 2 + 0.02), y - 0.02, BARS / 2, 0.06, h + 0.05, BARS + 0.02, 0xf4ecdf); box("limewash", 0, y + h, BARS / 2, w + 0.16, 0.07, BARS + 0.04, 0xf4ecdf); box("limewash", 0, y - 0.08, BARS / 2, w + 0.2, 0.08, BARS + 0.05, 0xe8dfd0); for (const q of [-1, 0, 1]) box("enamel", q * (w / 2 - 0.025), y, BARS, 0.05, h, 0.03, 0xf8f0e4); for (const t of [0, 0.31, 0.625, 1]) box("enamel", 0, y + h * t - (t ? 0.04 : 0), BARS, w, 0.05, 0.026, 0xf8f0e4); box("paint", 0, y + h * 0.95, BARS * 0.62, w, 0.018, 0.018, 0xc8a050); }, behind(f.side));
  const N = 18; skin(g, "cloth", Array.from({ length: N + 1 }, (_, i) => [0, 1].map((j): V3 => P(-w / 2 + (w * i) / N, j ? y + h * 0.95 : y + h * (0.66 + 0.012 * hash(i, 3)), BARS * 0.5 + (i % 2 ? 0.022 : -0.022)))), { solid: false, soup: false, crease: 0.99, tint: (i, j) => rgb(cloth, (i % 2 ? 1 : 0.72) * (j ? 0.8 : 1)) });
  for (const base of [0.03, 0.33]) {
    const v = y + h * base + 0.03; pare(g, () => box("wood", 0, v - 0.03, BARS / 2 - 0.012, w, 0.03, BARS - 0.03, 0x9a7450), behind(f.side)); let x = -w / 2 + l(0.05, 0.14); while (x < w / 2 - 0.36) {
      if (l.one(5)) { x += 0.3; continue; }
      if (kind === "pots") { const R = l(0.085, 0.125), H = l(0.22, 0.36), c = rgb(near(l, l.pick([0xb8613a, 0xe8dcc4, 0x4a7a8a, 0xd8a840, 0x4a7a54]), 0.1)), d = rgb(l.pick([0xf0e8d8, 0x2f4a5a, 0x8a3a30])), low = l.one(3); half("paint", x + R, v, (low ? [[0.6, 0], [1, 0.34], [0.94, 0.62], [0.7, 0.72], [0.8, 0.78]] : [[0.5, 0], [0.96, 0.32], [0.9, 0.55], [0.42, 0.8], [0.6, 1]]).map(([q, t]): V2 => [q! * R, t! * H]), (_, j) => (j === 2 ? d : by(c, j ? 1 : 0.7))); x += R * 2 + l(0.05, 0.16); }
      else if (kind === "loaves") { const L = l(0.25, 0.33), H = l(0.12, 0.16), c = rgb(near(l, 0xc08a48, 0.14)), n = 7, bun = (t: number) => Math.sqrt(Math.max(0, 1 - (t * 2 - 1) ** 2 * 0.94)); skin(g, "paint", Array.from({ length: n + 1 }, (_, i) => [0, 1, 2, 3].map((j): V3 => { const t = i / n, a = -0.35 + (j / 3) * 1.92; return P(x + L * t, v + H * (0.36 + 0.64 * Math.sin(a) * bun(t)) - (j ? 0 : H * 0.14), 0.02 + 0.105 * Math.cos(a) * bun(t)); })), { solid: false, soup: false, crease: 0.2, tint: (i, j) => (j === 0 ? by(c, 0.62) : j === 2 && i % 2 && i < n ? [0.78, 0.6, 0.36] : c) }); x += L + l(0.03, 0.1); }
      else { const R = l(0.14, 0.16), hex = l.pick([0x3a3a44, 0x8a4a3e, 0xd8c8a0, 0x4a6078]), c = rgb(hex), band = rgb(l.pick([0xc83a34, 0xf0e8d8, 0xd8a840])); box("wood", R + x, v, 0.06, 0.03, 0.13, 0.03, 0x7a583e); half("cloth", x + R, v + 0.13, [[R, 0], [R * 1.02, 0.014], [R * 0.62, 0.03], [R * 0.6, 0.07], [R * 0.52, 0.17], [R * 0.3, 0.185], [0.004, 0.165]], (_, j) => (j === 2 || j === 3 ? band : c), 0.85); x += R * 2 + l(0.06, 0.16); }
    } }
}

// ---------------------------------------------------------------- indoors

/** A carnival mask on a nail: half painted, gilt round the eyes, and some with feathers. 60 triangles or so. */
export function mask(f: Face, u: number, y: number, l: Luck, size = 1) {
  placed(f.k, spot(f, u, y, 0.012), yawOf(f.side), () => {
    const g = f.k, W = 0.095 * size, H = 0.13 * size, hue = l.pick([0xa82a34, 0x2a5a8a, 0x2f7a5a, 0x5a3a7a, 0x26262a, 0xe8e0d0]), kind = l(), half = kind < 0.35, face = rgb(0xf0e8da), dyed = rgb(hue), gilt = rgb(0xd8a840), U = 8, V = half ? 3 : 5;
    const P = (i: number, j: number): V3 => { const a = -1 + (2 * i) / U, v = half ? -0.05 + (j / V) * 0.95 : -1 + (2 * j) / V, w = Math.sqrt(Math.max(0, 1 - v * v * 0.82)) * (v < 0 ? 1 + v * 0.22 : 1); return [a * W * w, v * H, 0.075 * size * Math.sqrt(Math.max(0, 1 - a * a * 0.92)) * (1 - v * v * 0.35) + (Math.abs(a) < 0.15 && v < 0.2 && v > -0.35 ? 0.03 * size : 0)]; };
    skin(g, "paint", Array.from({ length: U + 1 }, (_, i) => Array.from({ length: V + 1 }, (_, j) => P(i, j))), { solid: false, soup: false, crease: 0.2, tint: (i, j) => { const v = half ? j / V : -1 + (2 * j) / V; return j === V ? gilt : v > 0 || kind > 0.8 ? (kind > 0.6 && (i + j) % 2 ? gilt : dyed) : (i === 4 && v < -0.4 && v > -0.75) ? dyed : face; } });
    for (const e of [-1, 1]) scrap(g, [0, 1, 2, 3, 4, 5].map((i): V3 => { const a = i * 1.047; return [e * W * 0.42 + Math.cos(a) * W * 0.24, H * 0.2 + Math.sin(a) * H * 0.1 + e * 0 + Math.cos(a) * e * H * 0.05, 0.082 * size - Math.cos(a) * e * 0.006]; }), 0x0c0a0c);
    if (kind > 0.4 && kind < 0.6) limb(g, "paint", [[0, H * 0.05, 0.08 * size], [0, -H * 0.15, 0.16 * size], [0, -H * 0.55, 0.23 * size]], (t) => 0.024 * size * (1.15 - t), 6, { solid: false, soup: false, crease: -0.3, cap: true, tint: () => face });
    if (l.one(3)) for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.32, c = near(l, hue === 0xe8e0d0 ? 0xa82a34 : hue, 0.2), r = H * 2.1; scrap(g, [[Math.sin(a) * H * 0.4 - 0.008, H * 0.8, 0.03], [Math.sin(a) * H * 0.4 + 0.008, H * 0.8, 0.03], [Math.sin(a + 0.09) * r * 0.75, H * 0.8 + Math.cos(a) * r * 0.55, 0.05], [Math.sin(a) * r, H * 0.8 + Math.cos(a) * r * 0.75, 0.035], [Math.sin(a - 0.09) * r * 0.75, H * 0.8 + Math.cos(a) * r * 0.55, 0.05]], c); }
    else for (const e of [-1, 1]) scrap(g, [[e * W * 0.94, H * 0.15, 0.02], [e * W * 1.02, H * 0.15, 0.02], [e * W * 1.2, -H * 1.9 + l(-0.03, 0.03), 0.004], [e * W * 1.02, -H * 1.95, 0.004]], hue);
  });
}
/** A picture in a gilt frame: the canal on a better day, or somebody's uncle. */
export function picture(f: Face, u: number, y: number, w: number, h: number) {
  const g = f.k, l = luck(spot(f, u, y, 0), 77), tilt = l(-0.03, 0.03); placed(g, spot(f, u, y, 0), yawOf(f.side), () => {
    const q = (x0: number, x1: number, y0: number, y1: number, hex: number, o = 0.03) => scrap(g, [[x0 * w, y0 * h, o], [x1 * w, y0 * h, o], [x1 * w, y1 * h, o], [x0 * w, y1 * h, o]], hex), T = 0.05, gold = l.pick([0xc89a40, 0x6a4a30, 0xc89a40]);
    pare(g, () => { for (const e of [-1, 1]) { g.box("paint", e * (w / 2 + T / 2), -h / 2 - T, 0.025, T, h + T * 2, 0.05, { ...dull, tint: gold }); g.box("paint", 0, e * (h / 2 + T / 2) - T / 2, 0.022, w, T, 0.044, { ...dull, tint: gold }); } }, (_x, _y, z) => z < -0.96);
    if (w > h) { q(-0.5, 0.5, -0.05, 0.5, 0xb8c8d0, 0.02); q(-0.5, 0.5, -0.5, -0.05, 0x5a8a84, 0.02); let x = -0.5; while (x < 0.46) { const a = l(0.08, 0.16), b = Math.min(0.5, x + a), t = l(0.1, 0.32); q(x, b, -0.05, t, l.pick([0xc87a5a, 0xe0b070, 0xe8dcc4, 0xb85a48]), 0.022); q(x + a * 0.3, x + a * 0.55, 0.02, t * 0.6, 0x3a3030, 0.024); q(x + 0.01, b - 0.01, -0.2 - t * 0.3, -0.06, 0x7a8a74, 0.022); x = b; } const b = l(-0.25, 0.2); scrap(g, [[b * w, -0.2 * h, 0.026], [(b + 0.22) * w, -0.2 * h, 0.026], [(b + 0.27) * w, -0.13 * h, 0.026], [(b - 0.05) * w, -0.13 * h, 0.026]], 0x1c1c20); }
    else { q(-0.5, 0.5, -0.5, 0.5, 0x3a3028, 0.02); scrap(g, [[-0.4 * w, -0.5 * h, 0.024], [0.4 * w, -0.5 * h, 0.024], [0.24 * w, -0.08 * h, 0.024], [-0.24 * w, -0.08 * h, 0.024]], l.pick([0x6a2a2e, 0x2a3a5a, 0x26262a])); scrap(g, Array.from({ length: 8 }, (_, i): V3 => [Math.cos(i * 0.785) * w * 0.17, h * 0.1 + Math.sin(i * 0.785) * h * 0.17, 0.028]), 0xd8a888); scrap(g, [[-0.26 * w, 0.17 * h, 0.032], [0.26 * w, 0.17 * h, 0.032], [0.12 * w, 0.34 * h, 0.032], [-0.12 * w, 0.34 * h, 0.032]], 0x1c1a1c); for (const e of [-1, 1]) q(e * 0.07 - 0.02, e * 0.07 + 0.02, 0.1, 0.13, 0x1c1410, 0.034); q(-0.06, 0.06, -0.01, 0.012, 0x7a3a34, 0.034); }
  }, { roll: tilt });
}
/** Boards along the lower half of a wall inside, painted, with a rail along the top. Two triangles for the paint, and 8 for each rail. */
export function dado(f: Face, a: number, b: number, y: number, high: number, tint: number, gaps: readonly { at: number; w: number; lo: number; hi: number }[] = []) {
  strip(f, "coat", a, b, y + 0.12, high + 0.2, { tint, gaps: [...gaps, { at: (a + b) / 2, w: b - a + 1, lo: y + high + 0.01, hi: 99 }], strength: 0.92, slide: luck(spot(f, a, y, 0), 78)(0, 6), out: 0.006 }); let from = a; for (const h of [...gaps].filter((q) => q.lo < y + high && q.hi > y + high - 0.05).sort((p, q) => p.at - q.at).concat({ at: b + 1, w: 2, lo: 0, hi: 0 })) { const to = Math.min(b, h.at - h.w / 2 - 0.13); if (to - from > 0.1) pare(f.k, () => on(f, "wood", (from + to) / 2, y + high, 0.008, to - from, 0.055, 0.018, { tint: blend(tint, 0x3a2a20, 0.45) }), behind(f.side)); from = h.at + h.w / 2 + 0.13; }
}
/** Things for a ceiling: beams under it, and plaster where the roof would show. `skip` is the hole the stairs go through. */
export function ceiling(g: Kit, x0: number, x1: number, z0: number, z1: number, y: number, o: { beams: readonly number[]; stop?: V2; plaster?: { tint: number; skip: Rect } }) {
  if (o.plaster) for (const [a, b, c, d] of around([x0, x1, z0, z1], [o.plaster.skip])) g.poly("limewash", [[a, y, c], [b, y, c], [b, y, d], [a, y, d]], [0, -1, 0], [[a, c], [b, c], [b, d], [a, d]], o.plaster.tint, false, false);
  const [a, b] = o.stop ?? [x0, x1]; for (const z of o.beams) pare(g, () => g.box("wood", (a + b) / 2, y - 0.17, z, b - a, 0.17, 0.15, { ...dull, tint: near(luck([a, y, z], 81), 0x8a6448, 0.12) }), (_x, ny) => ny > 0.96);
}
/** A carpet somebody rolled up and carried upstairs. */
export function rolled(g: Kit, a: V3, b: V3, r: number, tint: number) { const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d); lathe(g, "cloth", a, [[r * 0.3, 0.01], [r * 0.55, 0], [r * 0.62, 0.02], [r * 0.95, 0], [r, 0.02], [r, L * 0.12], [r * 0.96, L * 0.14], [r * 0.96, L * 0.17], [r, L * 0.19], [r, L * 0.81], [r * 0.96, L * 0.83], [r * 0.96, L * 0.86], [r, L * 0.88], [r, L], [r * 0.4, L - 0.01], [0, L - 0.02]], { seg: 10, yaw: Math.atan2(d[0], d[2]), pitch: Math.acos(d[1] / L), tint: (_, j) => rgb([5, 6, 7, 10, 11, 12].includes(j) ? blend(tint, 0xf0e0c0, 0.6) : tint, j < 3 ? 0.6 : 1) }); }
/** A pair of slippers that floated off, or stayed. */
export function slippers(g: Kit, p: V3, yaw: number, tint: number) { for (const e of [-1, 1]) placed(g, [p[0] + e * 0.07 * Math.cos(yaw), p[1], p[2] - e * 0.07 * Math.sin(yaw)], yaw + e * 0.12, () => { lump(g, "cloth", [0, 0.012, 0.05], [0.045, 0.05, 0.085], () => rgb(tint), { seg: 7, rows: 2 }); scrap(g, Array.from({ length: 8 }, (_, i): V3 => [Math.cos(-i * 0.785) * 0.046, 0.014, Math.sin(-i * 0.785) * 0.13]), blend(tint, 0xe0c8a0, 0.5)); }); }
/** Oars, or anything long, leaned on a wall together. */
export function oar(g: Kit, a: V3, b: V3, tint: number) { stick(g, "wood", a, b, 0.04, 0.04, 0xc8a880); const d: V3 = [(b[0] - a[0]) * 0.24, (b[1] - a[1]) * 0.24, (b[2] - a[2]) * 0.24]; stick(g, "wood", [b[0] - d[0], b[1] - d[1], b[2] - d[2]], b, 0.15, 0.022, tint); }
/** The mask maker's bench, `w` by `d` and `h` high: blanks still white, pots of paint and a cold cup of coffee. */
export function workbench(g: Kit, p: V3, w: number, d: number, h: number) {
  placed(g, p, 0, () => { const l = luck([0, 0, 0], 83), top = h; pare(g, () => { for (const a of [-1, 1]) for (const b of [-1, 1]) g.box("wood", a * (w / 2 - 0.09), 0, b * (d / 2 - 0.09), 0.09, h - 0.05, 0.09, { ...dull, tint: near(l, 0x8a6448, 0.08) }); for (const a of [-1, 1]) g.box("wood", 0, h - 0.17, a * (d / 2 - 0.09), w - 0.2, 0.12, 0.03, { ...dull, tint: 0x7a583e }); for (let i = 0; i < 4; i++) g.box("wood", 0, h - 0.05, -d / 2 + ((i + 0.5) * d) / 4, w, 0.05, d / 4 - 0.006, { ...dull, tint: near(l, 0xa87c58, 0.12) }); g.box("wood", 0, 0.16, 0, w - 0.2, 0.03, d - 0.24, { ...dull, tint: 0x8a6448 }); }, under);
    for (let i = 0; i < 5; i++) { const u = -w / 2 + 0.2 + i * 0.27, v = l(-0.18, 0.12); if (i === 3) continue; lump(g, "paint", [u, top + 0.01, v], [0.085, 0.07, 0.12], () => rgb(i === 1 ? 0xd8a840 : 0xf0e8da), { seg: 9, rows: 3, yaw: l(-0.3, 0.3) }); for (const e of [-1, 1]) lump(g, "paint", [u + e * 0.035, top + 0.062, v - 0.03], [0.018, 0.012, 0.01], () => rgb(0x1a1414), { seg: 6, rows: 1 }); }
    for (let i = 0; i < 6; i++) { const x = w / 2 - 0.16 - (i % 3) * 0.12, z = 0.02 + Math.floor(i / 3) * 0.14, c = [0xb83a34, 0x2f5f9a, 0xd8a840, 0x2f7a5a, 0x26262a, 0xf0ece0][i]!; lathe(g, "paint", [x + l(-0.02, 0.02), top, z + l(-0.02, 0.02)], [[0.036, 0], [0.038, 0.07], [0.031, 0.07], [0, 0.055]], { seg: 8, tint: (_, j) => rgb(j > 1 ? c : 0xc8ccc4) }); } mug(g, [w / 2 - 0.5, top, -0.22], l); for (let i = 0; i < 4; i++) stick(g, "wood", [0.28 + i * 0.03, top + 0.008, 0.2 - i * 0.02], [0.36 + i * 0.02, top + 0.012, -0.02 + i * 0.03], 0.009, 0.009, [0xc83a34, 0x3a5a8a, 0xd8b078, 0x26262a][i]!);
    lathe(g, "paint", [-w / 2 + 0.24, 0.19, 0], [[0.13, 0], [0.17, 0.22], [0.16, 0.22], [0.125, 0.03], [0, 0.03]], { seg: 10, tint: 0x4a6a84 }); for (const u of [0, 0.42]) crate(g, [u, 0.19, 0], l(-0.1, 0.1), 0.36, 0.4, 0.2, near(l, 0xd8c0a0, 0.1)); });
}
/** The board with today's menu on it, in chalk. */
export function chalkboard(f: Face, u: number, y: number, lines: readonly string[]) { const g = f.k, W = 0.8, H = 0.2 + lines.length * 0.19, [x, z] = step(f.side); pare(g, () => { on(f, "wood", u, y, 0.02, W, H, 0.04, { tint: 0x7a5236 }); on(f, "paint", u, y + 0.05, 0.03, W - 0.1, H - 0.1, 0.03, { tint: 0x23302c }); }, behind(f.side)); lines.forEach((t, i) => write(g, t, spot(f, u, y + H - 0.19 - i * 0.19, 0.049), [z, 0, -x], [0, 1, 0], 0.095, i ? 0xe8e4d8 : 0xf0c860, { l: luck(spot(f, u, y + i, 0), 82), middle: true })); }
export { bottle, mug, crock, duck, gull, lump, luck, posy, star, scrap, near, blend, limb, rgb, lathe, pare, under };
