import type { Kit, LooseKind } from "../../kit";
import type { V2, V3 } from "../../parts/forms";
import { blend, luck, near, seen, type Luck } from "../../parts/hand";
import { loose } from "../../parts/loose";
import { machine, spins } from "../../parts/machine";
import { mix, placed, rgb } from "../../parts/mesh";
import { write } from "../../parts/odds";
import type { airliner } from "../../parts/vehicles";
import type { SurfaceId } from "../../surfaces";
import { cabin } from "./cabin";
import { airframe } from "./solid";
import { Foil, Hull, ROUND, WING, isDoor, aged, crate, cutCorners, face, flapped, ragged, sheet, spin, times, DEG, TAU, type Across } from "./skin";

/*
 * The planes as you see them. Feet, bullets and the light still go by the plain airliner everybody shares (`vehicles.ts`), so these keep to its shape and only add what a plain one hasn't got:
 * a windscreen, a nose that's a separate piece, doors with edges, engines you can look into, wings that are thin at the back, and paint with a story.
 */
type Part = "nose" | "cabin" | "tail" | "left" | "right";
export interface Plane extends NonNullable<Parameters<typeof airliner>[3]> { /** what's inside, when it isn't seats */ inside?: "bare" | "home" | "masks"; /** the tall round tail the parked ones have */ tall?: boolean; /** colours besides the stripe */ second?: number; /** whose it was */ airline?: number; /** the mark on its tail */ badge?: Badge }
export const ZINC = 0xa9ad5c, BARE = 0xc4c8c8, DARK = 0x2a2c2e, NIGHT = 0x121416, DUST = 0xd8c09a;
/** Airlines nobody misses. */
const NAMES = ["AIR MAYBE", "SOGGY AIR", "BUMP", "LATE", "AIR EGG", "NOPE", "GUST", "WHOOPS"] as const;

// ---------------------------------------------------------------- badges
export type Badge = "sun" | "bird" | "star" | "egg" | "moon" | "bolt";
/** A picture on a round field. `P` puts a place on it, from -1 to 1, onto the tail. */
function badge(P: (x: number, y: number, lift: number) => V3, draw: (pts: V3[], tint: number) => void, what: Badge, field: number, ink: number) {
  const ring = (r: number, n: number, x = 0, y = 0, q = 1): V2[] => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * TAU) * r, y + Math.sin((i / n) * TAU) * r * q]), put = (p: V2[], tint: number, lift: number) => draw(p.map(([x, y]) => P(x, y, lift)), tint), fan = (p: V2[], tint: number, lift: number) => p.forEach((a, i) => put([[0, 0], a, p[(i + 1) % p.length]!], tint, lift));
  fan(ring(1, 20), field, 1);
  if (what === "sun") { put(ring(0.42, 12), ink, 2); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU, c = Math.cos, s = Math.sin; put([[c(a - 0.17) * 0.52, s(a - 0.17) * 0.52], [c(a) * 0.86, s(a) * 0.86], [c(a + 0.17) * 0.52, s(a + 0.17) * 0.52]], ink, 2); } }
  else if (what === "star") fan(Array.from({ length: 10 }, (_, i): V2 => { const a = Math.PI / 2 + (i / 10) * TAU, r = i % 2 ? 0.33 : 0.82; return [Math.cos(a) * r, Math.sin(a) * r]; }), ink, 2);
  else if (what === "moon") for (let i = 0; i < 8; i++) { const c = (t: number, r: number, x: number): V2 => { const a = (t / 8 - 0.5) * Math.PI; return [Math.cos(a) * r * (x ? 0.62 : 1) - 0.2, Math.sin(a) * r]; }; put([c(i, 0.76, 0), c(i + 1, 0.76, 0), c(i + 1, 0.76, 1), c(i, 0.76, 1)], ink, 2); }
  else if (what === "bolt") { put([[0.1, 0.8], [-0.45, -0.1], [0.05, -0.1]], ink, 2); put([[-0.05, 0.1], [0.45, 0.1], [-0.15, -0.8]], ink, 2); }
  else if (what === "egg") { put(ring(0.68, 14, 0, 0, 0.85), ink, 2); put(ring(0.28, 10, 0.1, 0.06), 0xe8a020, 3); }
  else { for (const e of [-1, 1]) { put([[0, -0.1], [e * 0.42, 0.42], [e * 0.36, 0.14]] as V2[], ink, 2); put([[e * 0.42, 0.42], [e * 0.86, 0.12], [e * 0.36, 0.14]], ink, 2); } put([[-0.13, 0.05], [0, -0.42], [0.13, 0.05], [0, 0.24]], ink, 2); }
}
/** On both faces of a fin, `r` across the chord and up it. */
function tailBadge(g: Kit, f: Foil, k: number, t: number, r: number, chord: number, tall: number, what: Badge, field: number, ink: number) {
  for (const e of [-1, 1] as const) badge((x, y, lift) => f.on(k + (y * r) / tall, t - (x * r) / chord, e, 0.004 + lift * 0.007), (p, tint) => { const w = f.span[0]!.n, a = p[0]!, b = p[1]!, c = p[2]!, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = (u[1]! * v[2]! - u[2]! * v[1]!) * w[0] + (u[2]! * v[0]! - u[0]! * v[2]!) * w[1] + (u[0]! * v[1]! - u[1]! * v[0]!) * w[2]; face(g, "paint", n * e > 0 ? p : [...p].reverse(), tint); }, what, field, ink);
}

// ---------------------------------------------------------------- engines
/** A turbofan with its mouth toward +z, 0.82 across the lip. `off` has lost its back cowls, `shut` still has the red cover in its mouth. */
export function turbofan(g: Kit, at: V3, tint: number, l: Luck, o: { off?: boolean; shut?: boolean; short?: number } = {}) {
  const N = 14, lip = l.one(3) ? 0x8f9496 : 0xe2e4e2, s = l(0, 40), b = o.short ?? 0, soot = (u: number, j: number) => 1 - 0.3 * Math.max(0, ragged(Math.floor(u * 16), s, 1)) * (j < 9 ? 1.3 : 0.5) - 0.18 * Math.max(0, -Math.sin(u * TAU));
  const mouth: V2[] = [[0.802, 1.2], [0.768, 1.5], [0.715, 1.585], [0.655, 1.5], [0.62, 0.98]]; // rounder than the rest, since it's what you look into
  spin(g, "paint", at, mouth, 26, (j) => (j < 3 ? lip : 0x92969a), { dirt: (u, j) => 1 - 0.14 * Math.max(0, -Math.sin(u * TAU)) - (j > 3 ? 0.3 : 0) });
  if (o.off) {
    // the hot half with nothing over it: casings, a loom and the pipes that go everywhere
    spin(g, "plating", at, [[0, -1.75 + b], [0.24, -1.3], [0.38, -1.3], [0.36, -1.62 + b], [0.42, -1.6 + b], [0.45, -0.95], [0.52, -0.92], [0.52, -0.78], [0.4, -0.74], [0.4, -0.1], [0.5, 0.08], [0.5, 0.2], [0.77, 0.24], [0.8, 0.26], [0.81, 1.22]], N, (j) => [0x6a6058, NIGHT, 0x4a4440, 0x8a7a6a, 0xa08a74, 0x8a7a6a, 0xb8b0a4, 0x9a8a78, 0x9a9890, 0xa8a69c, 0xc0beb4, NIGHT, 0x8f9496, tint][j]!);
    for (let i = 0; i < 5; i++) { const a = l(-0.4, 3.6), h = 0.455 + (i % 2) * 0.035, z0 = l(-0.7, -0.4), z1 = l(0, 0.22), w = 0.09, c = [0xb87840, 0xd8d8d0, 0x2a2a2a, 0xc8a040, 0x9a9a94][i]!; const P = (q: number, z: number, r: number): V3 => [at[0] + Math.cos(q) * r, at[1] + Math.sin(q) * r, at[2] + z]; for (const [q, r, q2, r2] of [[a - w, h - 0.05, a, h + 0.03], [a, h + 0.03, a + w, h - 0.05]] as const) face(g, "paint", [P(q, z0, r), P(q2, z0, r2), P(q2, z1, r2), P(q, z1, r)], c); }
    for (let i = 0; i < 2; i++) { const a = -0.5 + i * 2.6 + l(0, 0.7), c = Math.cos(a) * 0.5, d = Math.sin(a) * 0.5; crate(g, "enamel", at[0] + c - 0.12, at[0] + c + 0.12, at[1] + d - 0.1, at[1] + d + 0.1, at[2] - 0.62, at[2] - 0.2, i ? 0x4a5458 : 0x8a8f86, ""); }
  } else spin(g, "paint", at, [[0, -2.0 + b], [0.24, -1.45], [0.4, -1.45], [0.38, -1.78 + b], [0.43, -1.76 + b], [0.49, -1.2], [0.6, -1.2], [0.58, -1.36], [0.61, -1.38], [0.71, -0.7], [0.79, 0.1], [0.81, 1.22]], N, (j) => [0x6a625a, NIGHT, 0x4a4440, 0x9a8a78, 0x8a8078, NIGHT, 0x5a5c5e, 0xa8acac, tint, tint, tint][j]!, { dirt: soot });
  const z = at[2] + 0.98; if (o.shut) { spin(g, "cloth", at, [[0.63, 1.3], [0.6, 1.36], [0, 1.37]], 16, 0xb8382c); write(g, l.pick(["REMOVE", "OUT", "NO"]), [at[0], at[1], at[2] + 1.385], [1, 0, 0], [0, 1, 0], 0.2, 0xf0ece0, { middle: true }); return; }
  spin(g, "tyre", at, [[0.625, 0.985], [0, 0.985]], N, NIGHT); const B = 15, lost = l.one(3) ? Math.floor(l(0, B)) : -1;
  const fan = () => { for (let i = 0; i < B; i++) { if (i === lost) continue; const a = (i / B) * TAU, w = [0.2, 0.17] as const, P = (q: number, r: number, h: number): V3 => [at[0] + Math.cos(q) * r, at[1] + Math.sin(q) * r, z + h]; face(g, "plating", [P(a, 0.15, 0.09), P(a + 0.05, 0.615, 0.11), P(a + w[0] + 0.12, 0.615, 0.012), P(a + w[1] * 1.9, 0.15, 0.012)], [0xa8acae, 0x9a9ea2, 0xb0b4b4][i % 3]!); }
  spin(g, "paint", at, [[0.17, 1.02], [0.12, 1.2], [0, 1.31]], 10, 0x3a3e42); for (let i = 0; i < 3; i++) { const a = i * 1.1, P = (q: number, t: number): V3 => { const r = mix(0.155, 0.02, t) + 0.012; return [at[0] + Math.cos(q) * r, at[1] + Math.sin(q) * r, at[2] + mix(1.07, 1.3, t)]; }; face(g, "paint", [P(a, i * 0.28), P(a + 1.1, i * 0.28 + 0.24), P(a + 1.1, i * 0.28 + 0.42), P(a, i * 0.28 + 0.2)], 0xf4f0e4); } };
  // a round down its throat sets it turning. Bullets stop level with the lip
  machine(g, 7, [spins([at[0], at[1], z], [0, 0, 1], 5, fan)], { cue: null, under: 0.8 });
}

// ---------------------------------------------------------------- parts of a plane
const tyreAt = (g: Kit, x: number, r: number, z: number, w: number) => { const line: V2[] = [[r * 0.55, -w * 0.46], [r * 0.93, -w / 2], [r, -w * 0.28], [r, w * 0.28], [r * 0.93, w / 2], [r * 0.55, w * 0.46]]; placed(g, [x, r - 0.02, z], Math.PI / 2, () => { spin(g, "tyre", [0, 0, 0], line, 14, 0x4a4a4a); for (const e of [0, Math.PI]) placed(g, [0, 0, 0], e, () => spin(g, "paint", [0, 0, 0], (e > 0) === (x > 0) ? [[r * 0.6, w * 0.36], [0, w * 0.36]] : [[r * 0.6, w * 0.3], [r * 0.28, w * 0.36], [r * 0.22, w * 0.56], [0, w * 0.56]], 8, (j) => [0xb8bcbe, 0x8a8e90, 0x6a6e70][j]!)); }); };

export function plane(k: Kit, p: V3, yaw: number, o: Plane = {}) {
  airframe(k, p, yaw, o); seen(k, (g) => placed(g, p, yaw, () => build(g, o, !p[1] && !o.gear), { pitch: o.pitch, roll: o.roll }));
}
/** `lies` on the ground, so nobody sees its keel. */
function build(g: Kit, o: Plane, lies = false) {
  const bald = (o.worn ?? 0.5) > 0.7, has = (q: Part) => !o.parts || o.parts.includes(q), l = luck([0, 0, 0], 71), s: SurfaceId = bald ? "panel" : "paint", tint = o.tint ?? 0xf0f0ec, stripe = o.stripe ?? 0x2f5f8f, second = o.second ?? blend(stripe, 0xf0c048, 0.6), worn = 0.5 + (o.worn ?? 0.5) * 0.7, R = 1.95, cy = o.gear ? 3.35 : 1.85, F = cy - 0.78, old = aged(l(0, 60), worn);
  const hull = new Hull(cy, [[-17.6, 0.3, 1.05], [-16, 0.75, 0.85], [-13.5, 1.35, 0.45], [-11, 1.8, 0.12], [-9, R, 0], [10.2, R, 0], [11.6, 1.75, -0.06], [12.8, 1.35, -0.2], [13.7, 0.8, -0.38], [14.1, 0.25, -0.5], [14.17, 0.1, -0.52]], 0.9835);
  const style = bald ? 2 : Math.floor(l(0, 2)), belly = rgb(bald ? 0xb4b0a4 : 0xaeb4b8), main = rgb(tint), line = rgb(stripe), thin = rgb(second);
  const BAND = ROUND.slice(1).map((_, i): V3 => { const q = i < 15 ? i : 29 - i; if (q < 3) return style === 1 ? line : belly; if (q === 6) return line; if (q === 5 && style !== 1) return thin; if (q < 6) return style === 1 ? line : main; return main; });
  const paint = (i: number, a: number, z: number) => { const p: V3 = [Math.cos(a) * R, Math.sin(a) * R, z], up = Math.sin(a), f = old(p, up); return times(BAND[i]!, f); };
  if (has("cabin")) {
    const Z = [-9, -8, -7, -2.5, 2.5, 7, 8, 9]; hull.lay(g, s, ROUND, Z, 0, paint, { skip: (i, j) => (lies && (!i || i === 29)) || (isDoor(i) && (j === 1 || j === 5)) });
    // panels that came off another one, or never got painted again
    for (let i = 0; i < 3; i++) { const q = l.pick([1, 2, 10, 11, 12, 15, 17, 18, 26, 27]), z = l(-6.4, 5), c = l.pick([ZINC, BARE, 0xb8bcb0, 0x8a9a6a, tint]); const z1 = z + l(0.7, 1.7), hue = times(rgb(c), l(0.75, 0.95)); if (q > 3 && q < 25) panel(g, hull, s, q, z, z1, hue); else hull.lay(g, s, [ROUND[q]!, ROUND[q + 1]!, ROUND[q + 2]!], [z, z1], 0.005, hue); }
    { const m = luck([0, 0, 0], 78); for (const q of [11, 16]) { const z = m(-6.2, 4.8); panel(g, hull, s, q, z, z + m(0.6, 1.1), times(main, m(0.8, 0.92))); } }
    for (const e of [-1, 1] as const) {
      const A = (d: number) => (e > 0 ? d : 180 - d) * DEG;
      for (let z = -6.6; z < 6.6; z += 0.75) { const blind = l(), a = A(9.2); hull.sticker(g, s, a, z, cutCorners(0.245, 0.185, 0.1), 0.006, blend(tint, 0x6a6e70, 0.35)); if (blind < 0.05) hull.sticker(g, s, a, z, cutCorners(0.2, 0.14, 0.07), 0.012, BARE); else hull.sticker(g, blind < 0.3 ? "paint" : "glass", a, z, cutCorners(0.2, 0.14, 0.07), 0.012, blind < 0.3 ? 0xd8d4c4 : 0xffffff); if (blind > 0.8) { const h = mix(0.02, 0.12, l()); hull.sticker(g, "paint", a, z, (e > 0 ? [[h, -0.13], [0.19, -0.13], [0.19, 0.13], [h, 0.13]] : [[-0.19, -0.13], [-h, -0.13], [-h, 0.13], [-0.19, 0.13]]) as V2[], 0.016, 0xe0dccc); } }
      // dirt that has run down from the windows and the wing root
      for (let i = 0; i < 3; i++) { const z = l(-6, 6), w = l(0.35, 0.8); hull.lay(g, "wear", (e > 0 ? [-56, -30, 2] : [178, 210, 236]).map((d) => d * DEG), e > 0 ? [z, z + w] : [z + w, z], 0.012, rgb(0x5a4a3a), { mark: l.pick(["streakA", "streakB", "streakC"] as const), strength: 0.55, flip: e < 0 }); }
      // who it flew for, and its number
      const name = NAMES[(o.airline ?? Math.floor(l(0, 8))) % 8]!, w = hull.words(A(33), e * 0.3 + 1.4, 0.012), n = hull.words(A(-17), -5.2, 0.013); if (style < 2) write(g, name, w.at, w.right, w.up, 0.74, style === 1 ? stripe : blend(stripe, DARK, 0.25), { middle: true, thick: 0.12, s }); write(g, l.pick(["N0-PE", "OO-PS", "G-ONE", "EX-PLN", "4U-2C"]), n.at, n.right, n.up, 0.2, style === 1 ? 0xf0ece0 : 0x3a3c40, { middle: true });
      for (const d of [-7.5, 7.5]) door(g, hull, A, d, tint, stripe, l, e);
      // the way out over the wing, and the hold
      frame(g, hull, A(-10), A(33), -2.15, -1.45, 0.022, 0x6a6e70); frame(g, hull, A(-50), A(-25), 3.2, 5.2, 0.022, 0x5a5e60);
    }
    // the ends, where it was cut: skin, ribs and what's under the floor
    for (const e of [-1, 1] as const) if (!(e > 0 ? has("nose") : has("tail"))) cut(g, hull, e * 9, e, l, F);
    cabin(g, hull, l, { F, ends: [!has("tail"), !has("nose")], lit: o.lit !== false, inside: o.seats === false ? (o.inside ?? "bare") : "seats", stripe, old: bald });
    if (o.gear) for (const x of [-1.9, 1.9]) { const m = x * 0.8, top = cy - 1.4; for (const z of [-2.03, -1.17]) for (const q of [-0.26, 0.26]) tyreAt(g, x + q, 0.41, z, 0.28); post(g, [x, 0.5, -1.6], [m, top, -1.6], 0.1, 0xd0d4d4); post(g, [x, 0.95, -1.6], [m * 1.03, top - 0.1, -1.6], 0.145, 0xa8acae); post(g, [x, 0.8, -1.6], [m * 0.55, top, -1.6], 0.05, 0xb8bcbc); crate(g, "plating", x - 0.09, x + 0.09, 0.42, 0.6, -2.0, -1.2, 0x9a9ea0, ""); sheet(g, s, [[x * 1.13, 0.75, -2.0], [x * 1.13, 0.75, -1.2], [m * 1.12, top, -1.15], [m * 1.12, top, -2.05]].map((q) => q as V3), 0xd8dcdc, 0x9a9ea0); if (l.one(2)) sheet(g, "cloth", [[x * 0.93, 0.9, -1.48], [x * 0.93, 0.9, -1.4], [x * 0.9, 0.35, -1.36], [x * 0.9, 0.35, -1.44]], 0xc83a2c); }
  }
  if (has("nose")) nose(g, hull, l, { paint, stripe, F, gear: !!o.gear, loose: !has("cabin"), tint, cy });
  if (has("tail")) tail(g, hull, l, { paint, stripe, second, F, loose: !has("cabin"), tint, cy, tall: !!o.tall, badge: o.badge ?? l.pick(["sun", "bird", "star", "egg", "moon", "bolt"] as const), old });
  for (const e of [-1, 1] as const) if (has(e > 0 ? "right" : "left")) wing(g, e, cy, l, { stripe, loose: !has("cabin") && !(o.gear && has("tail")), old, second });
}
/** Its rivets went years ago. A round sends it sliding down the side to clatter on the ground, and there's the frame it was on. */
const PANEL: LooseKind = { does: "slides", leaves: "whole", dust: { n: 10, hex: DUST }, off: ["hit_metal", 0.7], land: ["hit_metal", 1.1] };
function panel(g: Kit, h: Hull, s: SurfaceId, q: number, z0: number, z1: number, col: V3) {
  const A = [ROUND[q]!, ROUND[q + 1]!, ROUND[q + 2]!], in1 = 0.03, B = [A[0]! + in1, A[1]!, A[2]! - in1], m = A[1]!, e = Math.cos(m) < 0 ? -1 : 1; h.lay(g, "paint", B, [z0 + 0.06, z1 - 0.06], 0.004, rgb(0x55583c)); for (let i = 1; i < 3; i++) { const z = mix(z0, z1, i / 3); h.lay(g, "paint", B, [z - 0.025, z + 0.025], 0.009, rgb(ZINC)); }
  loose(g, PANEL, (k) => { h.lay(k, s, A, [z0, z1], 0.017, col); h.lay(k, "paint", A, [z0, z1], 0.013, rgb(ZINC), { flip: true }); }, { slope: { down: [e * Math.sin(m), -Math.abs(Math.cos(m)), 0], far: 0.9 } });
}
/** A round strut. */
const post = (g: Kit, a: V3, b: V3, r: number, tint: number) => { const n = 7, d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], flatY = Math.abs(d[1]) > Math.abs(d[2]), P = (q: V3, i: number): V3 => { const t = (i / n) * TAU, c = Math.cos(t) * r, h = Math.sin(t) * r; return flatY ? [q[0] + c, q[1], q[2] - h] : [q[0] + c, q[1] + h, q[2]]; }; for (let i = 0; i < n; i++) face(g, "paint", [P(a, i), P(a, i + 1), P(b, i + 1), P(b, i)], tint); };
/** A thin line round a hatch. */
function frame(g: Kit, h: Hull, a0: number, a1: number, z0: number, z1: number, wide: number, tint: number, out = 0.012) {
  const c = rgb(tint), q = wide / 1.93, [lo, hi] = a0 < a1 ? [a0, a1] : [a1, a0], m = (lo + hi) / 2; for (const z of [z0, z1]) h.lay(g, "paint", [lo, m, hi], [z - wide / 2, z + wide / 2], out, c); for (const a of [lo, hi]) h.lay(g, "paint", [a - q / 2, a + q / 2], [z0, z1], out, c);
}
/** The edges of a doorway, a band of paint round it, and now and then the door itself, swung out along the side. */
function door(g: Kit, h: Hull, A: (d: number) => number, z: number, tint: number, stripe: number, l: Luck, e: 1 | -1) {
  const D = [-22.5, -9, 5, 19, 28, 37.5].map(A), c = rgb(0xb8bcb8), inner = 1.83, out = h.r(z), P = (a: number, r: number, w: number): V3 => [Math.cos(a) * r, h.cy + Math.sin(a) * r, w];
  for (const v of [-1, 1] as const) { const w = z + v * 0.5; for (let i = 0; i < 5; i++) { const q = [P(D[i]!, out, w), P(D[i + 1]!, out, w), P(D[i + 1]!, inner, w), P(D[i]!, inner, w)]; face(g, "panel", v * e > 0 ? q : q.reverse(), c); } h.lay(g, "paint", e > 0 ? D : [...D].reverse(), v > 0 ? [w, w + 0.07] : [w - 0.07, w], 0.007, rgb(stripe)); }
  for (const [a, up] of [[D[0]!, 1], [D[5]!, -1]] as const) { const q = [P(a, out, z + 0.5), P(a, out, z - 0.5), P(a, inner, z - 0.5), P(a, inner, z + 0.5)]; face(g, up > 0 ? "plating" : "panel", up * e > 0 ? q : q.reverse(), up > 0 ? 0x9a9c98 : c); const b = [a, a + (up * e > 0 ? -1 : 1) * 0.036].sort((x, y) => x - y); h.lay(g, "paint", b, [z - 0.57, z + 0.57], 0.007, rgb(stripe)); }
  if (!l.one(3)) return; const w0 = z > 0 ? 8.06 : -8.96, w1 = w0 + 0.92, L = e > 0 ? D : [...D].reverse(), col = rgb(blend(tint, 0xb8b0a0, 0.2)); h.lay(g, "paint", L, [w0, w1], 0.13, col); h.lay(g, "paint", L, [w0, w1], 0.045, rgb(ZINC), { flip: true });
  for (const [w, v] of [[w0, -1], [w1, 1]] as const) for (let i = 0; i < 5; i++) { const q = [P(L[i]!, out + 0.045, w), P(L[i + 1]!, out + 0.045, w), P(L[i + 1]!, out + 0.13, w), P(L[i]!, out + 0.13, w)]; face(g, "panel", v > 0 ? q.reverse() : q, 0x8a8e88); }
  h.sticker(g, "glass", A(12), w0 + 0.46, cutCorners(0.17, 0.12, 0.06), 0.137, 0xffffff); h.sticker(g, "plating", A(-6), w0 + 0.46, [[-0.03, -0.16], [0.03, -0.16], [0.03, 0.16], [-0.03, 0.16]], 0.137, 0x4a4e50);
}
/** Where a saw went through: the thickness of the wall, bent skin, the ends of the long ribs and the hold under the floor. */
function cut(g: Kit, h: Hull, z: number, e: 1 | -1, l: Luck, F: number) {
  const s = l(0, 50), N = ROUND.length - 1, P = (a: number, r: number, w = 0): V3 => { const c = h.at(a, z - e * 0.01); const q = h.r(z - e * 0.01); return [(c[0] * r) / q, h.cy + ((c[1] - h.cy) * r) / q, z + e * w]; }, R = h.r(z), a0 = Math.asin((F - 0.1 - h.cy) / 1.83);
  for (let i = 0; i < N; i++) { const a = ROUND[i]!, b = ROUND[i + 1]!, q = [P(a, 1.83), P(a, R), P(b, R), P(b, 1.83)]; face(g, "plating", e > 0 ? q : q.reverse(), i % 3 ? 0xc8ccca : 0xa8aca4); if (i % 3 === 1) { const t = 0.06 + Math.abs(ragged(i, s, 0.16)), m = 1.875 + ragged(i + 40, s, 0.13), n = a + (b - a) * 0.8; sheet(g, "panel", [P(a, R), P(n, R), P((a + n) / 2 + 0.03, m, t)], 0xd0d4d4, ZINC); } }
  // under the floor
  const under = Array.from({ length: 12 }, (_, i) => P(Math.PI - a0 + ((Math.PI + 2 * a0) * i) / 11, 1.83, -0.12)), top = F - 0.1; face(g, "rubber", e > 0 ? under : under.reverse(), 0x3a3a34); const beam = (x0: number, x1: number, y0: number, y1: number, tint: number) => face(g, "plating", e > 0 ? [[x0, y0, z - 0.03], [x1, y0, z - 0.03], [x1, y1, z - 0.03], [x0, y1, z - 0.03]] : [[x1, y0, z + 0.03], [x0, y0, z + 0.03], [x0, y1, z + 0.03], [x1, y1, z + 0.03]], tint);
  beam(-1.66, 1.66, top - 0.13, top, 0x9aa060); for (const x of [-1.05, -0.35, 0.35, 1.05]) { const b = h.cy - Math.sqrt(1.83 * 1.83 - x * x); beam(x - 0.035, x + 0.035, b, top - 0.13, 0x8a9058); }
  // wiring nobody labelled
  for (let i = 0; i < 4; i++) { const a = l(0.5, 2.6), long = l(0.25, 0.75), p = P(a, 1.8, 0.01), x = l(-0.12, 0.12), c = l.pick([0xc83a2c, 0x2a2a2a, 0xe0b040, 0x3a6a9a, 0xd8d4c8]); sheet(g, "cloth", [[p[0] - 0.011, p[1], p[2]], [p[0] + 0.011, p[1], p[2]], [p[0] + 0.011 + x, p[1] - long, p[2] + e * 0.1], [p[0] - 0.011 + x, p[1] - long, p[2] + e * 0.1]], c); }
}
type Coat = { paint: (i: number, a: number, z: number) => V3; stripe: number; F: number; loose: boolean; tint: number; cy: number };
function nose(g: Kit, h: Hull, l: Luck, o: Coat & { gear: boolean }) {
  const dark = rgb(blend(o.tint, DARK, 0.72)), cap = l.one(2), radome = rgb(cap ? 0x34373a : 0xc8c4b4), D = (...a: number[]) => a.map((d) => d * DEG); h.lay(g, "paint", ROUND, [9, 10.2, 11.6, 12.3, 12.8, 13.25], 0, o.paint); h.lay(g, "paint", ROUND, [13.25, 13.75, 14.17], 0, (_, a) => times(radome, 1 - 0.12 * Math.max(0, -Math.sin(a)))); h.lay(g, "tyre", ROUND, [13.235, 13.262], 0.006, rgb(0x4a4c4e));
  face(g, "paint", Array.from({ length: 12 }, (_, i) => h.at((i / 12) * TAU, 14.17)), times(radome, 1)); for (const x of [-0.25, 0.25]) { const p = h.at(Math.PI / 2 - x * 7, 12.95, 0); crate(g, "plating", p[0] - 0.015, p[0] + 0.015, p[1], p[1] + 0.07, p[2], p[2] + 0.2, 0x8a8e90); }
  // the windscreen, in its dark surround
  h.lay(g, "paint", D(28, 37.5, 48, 58.5, 69, 79.5, 90, 100.5, 111, 121.5, 132, 142.5, 152), [11.6, 12.3, 12.8], 0.006, dark);
  for (const e of [-1, 1] as const) for (const [a, m, b, z0, z1] of [[70.3, 79.5, 88.8, 11.74, 12.7], [49.8, 58.5, 67.7, 11.68, 12.66], [31, 37.5, 47, 11.66, 12.24]] as const) { const q = e > 0 ? [a, m, b] : [180 - b, 180 - m, 180 - a]; h.lay(g, l.one(10) ? "paint" : "glass", q.map((d) => d * DEG), z1 > 12.3 ? [z0, 12.3, z1] : [z0, z1], 0.016, [1, 1, 1]); }
  for (const e of [-1, 1]) { const p = h.at((90 - e * 7) * DEG, 12.68, 0.022), q = h.at((90 - e * 19) * DEG, 12.1, 0.022); face(g, "tyre", e > 0 ? [[p[0] - 0.012, p[1], p[2]], [q[0] - 0.012, q[1], q[2]], [q[0] + 0.012, q[1], q[2]], [p[0] + 0.012, p[1], p[2]]].reverse() as V3[] : [[p[0] - 0.012, p[1], p[2]], [q[0] - 0.012, q[1], q[2]], [q[0] + 0.012, q[1], q[2]], [p[0] + 0.012, p[1], p[2]]].reverse() as V3[], 0x1a1a1a); const n = h.words(e > 0 ? 9 * DEG : 171 * DEG, 9.72, 0.016); if (!o.loose || l.one(2)) write(g, NAMED[Math.floor(l(0, NAMED.length))]!, n.at, n.right, n.up, 0.19, 0x3a3c40, { l, middle: true }); }
  for (const [a, m, b, z0, z1] of [[70.3, 79.5, 88.8, 11.76, 12.7], [92, 100.5, 109.7, 11.76, 12.7], [49.8, 58.5, 67.7, 11.7, 12.66], [112.3, 121.5, 130.2, 11.7, 12.66]] as const) h.lay(g, "glass", [a, m, b].map((d) => d * DEG), [z0, 12.3, z1], -0.105, [1, 1, 1], { flip: true });
  // inside: a lining, the dashboard, two seats and a lot of dials
  h.lay(g, "paint", ROUND.slice(4, 27), [9, 10.2, 11.6, 12.8], -0.09, (_, a) => times(rgb(0x9aa294), 0.75 + 0.25 * Math.sin(a)), { flip: true }); const F = o.F; crate(g, "tyre", -1.6, 1.6, F - 0.1, F, 9, 11.6, 0x6a6c6c, "y-x+x-z+z-");
  crate(g, "tyre", -1.3, 1.3, F, F + 0.66, 11.08, 11.5, 0xc8d4cc, "y-z+"); face(g, "tyre", [[1.3, F + 0.66, 11.08], [-1.3, F + 0.66, 11.08], [-1.3, F + 1.0, 11.3], [1.3, F + 1.0, 11.3]], 0xa0b0a8); crate(g, "rubber", -1.36, 1.36, F + 1.0, F + 1.05, 11.05, 11.6, 0x2a2a2a, "");
  const dial = (x: number, t: number, r: number, c: number) => { const y = mix(F + 0.66, F + 1.0, t), z = mix(11.08, 11.3, t) - 0.008, n = 8, P = (a: number, q: number, d: number): V3 => [x - Math.cos(a) * q, y + Math.sin(a) * q * 0.84, z + Math.sin(a) * q * 0.54 - d]; face(g, "paint", Array.from({ length: n }, (_, i) => P((i / n) * TAU, r, 0)), c); const a = l(0, TAU); face(g, "paint", [P(a, r * 0.8, 0.004), P(a + 2.6, r * 0.2, 0.004), P(a - 2.6, r * 0.2, 0.004)], 0xe87a2c); };
  for (const x of [-1, -0.72, 0.72, 1]) for (const t of [0.28, 0.72]) dial(x, t, 0.075, l.one(5) ? 0xd8d4c4 : NIGHT); for (const x of [-0.3, 0, 0.3]) dial(x, 0.6, 0.09, NIGHT); crate(g, "tyre", -0.17, 0.17, F, F + 0.55, 10.35, 11.08, 0xd0d8d0, "y-z+"); for (const x of [-0.07, 0.07]) crate(g, "paint", x - 0.02, x + 0.02, F + 0.55, F + 0.72 + x, 10.7 + x, 10.74 + x, 0xe0dcd0);
  if (o.loose || l.one(2)) for (const e of [-1, 1]) { if (l.one(5)) continue; const x = e * 0.72; crate(g, "cloth", x - 0.24, x + 0.24, F + 0.3, F + 0.44, 9.95, 10.45, 0x5a4a3a, ""); crate(g, "cloth", x - 0.23, x + 0.23, F + 0.44, F + 1.12, 9.88, 10.0, 0x6a5846, "y-"); crate(g, "enamel", x - 0.12, x + 0.12, F, F + 0.3, 10.05, 10.35, 0x4a4e4e, "y-y+"); face(g, "tyre", [[x - 0.17, F + 0.8, 10.78], [x + 0.17, F + 0.8, 10.78], [x + 0.17, F + 0.86, 10.8], [x - 0.17, F + 0.86, 10.8]].reverse() as V3[], 0x2a2a2a); }
  if (o.gear) { for (const x of [-0.19, 0.19]) tyreAt(g, x, 0.42, 10.6, 0.2); const top = o.cy - 1.7; post(g, [0, 0.4, 10.6], [0, top, 10.6], 0.065, 0xd0d4d4); post(g, [0, 0.8, 10.6], [0, top, 10.6], 0.1, 0xa8acae); post(g, [0, 0.85, 10.6], [0, top, 11.4], 0.04, 0xb8bcbc); for (const e of [-1, 1]) sheet(g, "panel", [[e * 0.34, top + 0.12, 10.0], [e * 0.34, top + 0.12, 11.2], [e * 0.46, top - 0.42, 11.1], [e * 0.46, top - 0.42, 10.1]], 0xd8dcdc, 0x9a9ea0); sheet(g, "cloth", [[0.08, 0.95, 10.52], [0.08, 0.95, 10.44], [0.12, 0.45, 10.4], [0.12, 0.45, 10.48]], 0xc83a2c); }
  if (o.loose) cut(g, h, 9, -1, l, F);
}
/** Painted under the pilot's window by somebody who loved it. */
const NAMED = ["OLD BETTY", "DENISE", "SORRY MUM", "LAST ONE", "BIG KEITH", "PATIENCE", "NOT MINE"] as const;
function tail(g: Kit, h: Hull, l: Luck, o: Coat & { second: number; tall: boolean; badge: Badge; old: (p: V3, up: number) => number }) {
  const y = o.cy + 1.4, F = o.F; h.lay(g, "paint", ROUND, [-17.45, -16, -13.5, -11, -9], 0, o.paint); const end = Array.from({ length: 12 }, (_, i) => h.at((i / 12) * TAU, -17.45)), pipe = end.map(([a, b, c]): V3 => [a * 0.7, mix(h.at(0, -17.45)[1], b, 0.7), c + 0.3]); end.forEach((p, i) => { const j = (i + 1) % 12; face(g, "plating", [end[j]!, p, pipe[i]!, pipe[j]!], 0x6a625a); }); face(g, "tyre", [...pipe].reverse(), NIGHT);
  // where everybody queued: the back wall, with its little door
  h.lay(g, "paint", ROUND.slice(4, 27), [-10.7, -9], -0.09, (_, a) => times(rgb(o.loose ? ZINC : 0xd8d4c8), 0.75 + 0.25 * Math.sin(a)), { flip: true }); crate(g, "tyre", -1.62, 1.62, F - 0.1, F, -10.8, -9, 0x7a7c7a, "y-x+x-z+z-"); face(g, "panel", ROUND.slice(4, 27).map((a) => { const p = h.at(a, -10.7, -0.085); return p; }), 0xdcd8cc); const Z = -10.69; face(g, "paint", [[-0.36, F, Z], [0.36, F, Z], [0.36, F + 1.88, Z], [-0.36, F + 1.88, Z]], 0xb8c0b8); for (const x of [-0.37, 0.35]) face(g, "tyre", [[x, F, Z + 0.004], [x + 0.02, F, Z + 0.004], [x + 0.02, F + 1.9, Z + 0.004], [x, F + 1.9, Z + 0.004]], 0x4a4c4c); write(g, l.pick(["TOILET", "TAKEN", "NO", "STILL TAKEN"]), [0, F + 1.62, Z + 0.008], [1, 0, 0], [0, 1, 0], 0.09, 0xb03a34, { middle: true }); crate(g, "plating", 0.22, 0.27, F + 0.92, F + 0.97, Z, Z + 0.05, 0x8a8e90, "z-"); crate(g, "panel", -1.4, -0.55, F, F + 1.05, Z, Z + 0.5, 0xc8ccc8, "y-z-x-"); crate(g, "panel", 0.6, 1.4, F, F + 1.5, Z, Z + 0.4, 0xb8bcb8, "y-z-x+");
  // the fin
  const up = 5.2, span: Across[] = (o.tall ? [[0, -12.3, -17.35], [0.42, -12.5, -17.75], [0.72, -12.95, -18.05], [0.88, -13.7, -18.25], [0.97, -15, -18.35], [1, -16.4, -18.4]] : [[0, -12.45, -17.4], [0.35, -13.85, -17.82], [0.7, -15.25, -18.24], [0.94, -16.2, -18.52], [1, -16.95, -18.58]]).map(([t, a, b]) => ({ le: [0, y + up * t!, a!], te: [0, y + up * t!, b!], n: [1, 0, 0], h: mix(0.155, 0.068, t!) * (t === 1 ? 0.5 : 1) })), band = [o.stripe, o.stripe, o.tint, o.stripe, o.stripe].map((c) => rgb(c)), last = span.length - 1.35, f = flapped(g, span, [0.05, last], 0.74, (k, _, p, t) => times(band[k]!, o.old(p, 0.4) * (t > 0.95 ? 0.85 : 1)), { tip: o.stripe }, (w) => { if (!o.tall) for (const e of [-1, 1] as const) w.gap(g, [1.2, 0.76], [1.2, 1], e, 0.03); });
  if (o.tall) tailBadge(g, f, 1.02, 0.4, 0.98, 5.2, 1.85, o.badge, o.second, blend(o.stripe, DARK, 0.2)); else tailBadge(g, f, 0.7, 0.4, 0.62, 4.1, 1.82, o.badge, o.second, o.stripe);
  for (const e of [-1, 1]) { const w: Across[] = [[0.4, -14.25, -17.15, -0.18], [2.9, -15.45, -17.55, -0.02], [4.9, -16.4, -17.88, 0.12], [5.35, -16.95, -17.97, 0.15]].map(([x, a, b, v]) => ({ le: [e * x!, y + v!, a!], te: [e * x!, y + v!, b!], n: [0, 1, 0], h: mix(0.115, 0.05, x! / 5.4) })), paint = [rgb(0xd4d8da), rgb(o.stripe)]; flapped(g, w, [0.15, 1.9], 0.68, (k, _, p) => times(paint[k === 2 ? 1 : 0]!, o.old(p, p[1] > y ? 0.4 : -0.3)), { tip: o.stripe, root: 0x3a3c3c }); }
  if (o.loose) cut(g, h, -9, 1, l, F);
}
function wing(g: Kit, e: 1 | -1, cy: number, l: Luck, o: { stripe: number; second: number; loose: boolean; old: (p: V3, up: number) => number }) {
  const y = cy - 1.05, at = (x: number): Across => { const s = (x - 1.2) / 13.4, lo = mix(y - 0.3, y + 0.75, s), hi = mix(y + 0.3, y + 0.93, s); return { le: [e * x, (lo + hi) / 2, mix(2.6, -3.6, s)], te: [e * x, (lo + hi) / 2, mix(-3.6, -5.2, s)], n: [0, 1, 0], h: (hi - lo) / 2 }; }, X = [1.2, 3.4, 5.6, 9.2, 13.4, 14.35, 14.6], f = new Foil(X.map((x, i) => { const a = at(x); return i === 6 ? { ...a, h: a.h * 0.55, le: [a.le[0], a.le[1], a.le[2] - 0.35] } : a; }), WING), pale = rgb(0xccd0d0), tipc = rgb(o.stripe), lead = rgb(0xdee0de);
  const oil = (x: number, t: number) => 1 - 0.34 * Math.max(0, 1 - Math.abs(Math.abs(x) - 5.2) / 1.6) * Math.max(0, t - 0.3); f.skin(g, "paint", (k, j, p, t) => times(k > 3 ? tipc : j > 3 && j < 7 ? lead : pale, o.old(p, j > 6 ? 0.6 : -0.45) * (j < 4 ? oil(p[0], t) : 1)), { tip: o.stripe, root: o.loose ? 0x4a4e48 : undefined });
  const k = (x: number) => { let i = 0; while (i < X.length - 2 && x > X[i + 1]!) i++; return i + (x - X[i]!) / (X[i + 1]! - X[i]!); };
  // flaps, ailerons and the lids along the top
  for (const v of [-1, 1] as const) { f.gap(g, [k(1.9), 0.75], [k(9.1), 0.75], v, 0.045); f.gap(g, [k(9.5), 0.72], [k(13.2), 0.72], v, 0.04); if (v > 0) for (const x of [5.4, 9.3, 13.2]) f.gap(g, [k(x), 0.73], [k(x), 0.995], v, 0.045); } for (const x of [2.6, 4.4, 6.2, 8]) f.gap(g, [k(x), 0.57], [k(x), 0.74], 1, 0.025); f.gap(g, [k(2.6), 0.57], [k(8), 0.57], 1, 0.025); f.gap(g, [k(1.4), 0.15], [k(13.2), 0.14], 1, 0.02, 0x6a6c6c);
  // some of them are still on somebody's shelf
  if (l.one(3)) { const a = l.pick([5.45, 9.35]), b = a < 6 ? 9.2 : 13.15; f.patch(g, "plating", [[k(a), 0.76], [k(b), 0.76], [k(b), 0.99], [k(a), 0.99]], 1, 0x585c44, 0.01); for (let i = 1; i < 6; i++) { const x = mix(a, b, i / 6); f.gap(g, [k(x), 0.76], [k(x), 0.98], 1, 0.07, 0xa8ac74); } }
  // where you may walk, and where not that anybody cares
  f.patch(g, "rubber", [[k(1.95), 0.2], [k(4.3), 0.24], [k(4.3), 0.5], [k(1.95), 0.5]], 1, 0x5a5c5c, 0.007); const w = f.on(k(7.2), 0.36, 1, 0.012), slope = (0.63 / 13.4) * e, m = Math.hypot(1, slope), r: V3 = e > 0 ? [0.92 / m, (0.92 * slope) / m, -0.39] : [0.92 / m, (0.92 * slope) / m, 0.39]; write(g, l.pick(["NO STEP", "NO STEP", "GO ON THEN", "NO DANCING"]), w, r, [-e * 0.39, 0, -0.92], 0.3, 0xb03a34, { middle: true, l });
  for (const x of [3.2, 7.2, 10.6]) { const p = f.on(k(x), 0.42, 1, 0.008), n = 8; face(g, "plating", Array.from({ length: n }, (_, i) => [p[0] + Math.cos((-i / n) * TAU) * 0.13, p[1] + Math.cos((-i / n) * TAU) * 0.13 * slope, p[2] + Math.sin((-i / n) * TAU) * 0.13]), 0x8a8e8e); }
  // what the flaps ride on, underneath
  for (const x of [3.1, 7.4, 10.2]) { const p = f.on(k(x), 0.66, -1, 0), q = f.on(k(x), 1, -1, 0); spin(g, "paint", [p[0], p[1] - 0.02, 0], [[0, q[2] - 0.35], [0.13, p[2] - 0.4], [0.1, p[2] + 0.6], [0, p[2] + 1.1]], 5, 0xc0c4c4); }
  { const p = f.on(5, 0.06, 1, 0); spin(g, "paint", [p[0], p[1] - 0.04, p[2]], [[0.05, -0.05], [0.05, 0.1], [0, 0.16]], 6, e > 0 ? 0xc83028 : 0x2f8a4a); }
  if (o.loose) root(g, f, e, l);
  // the engine, and what holds it on
  const E: V3 = [e * 5.2, y - 0.42, 1.4], lean = f.on(k(5.2), 0.0, 1, 0), tint = l.one(4) ? BARE : o.stripe; turbofan(g, [E[0], E[1], E[2] + 0.08], tint, l, { off: l.one(4), shut: l.one(4) }); const T = 0.1, py = E[1] + 0.74, top = lean[1] + 0.14; for (const v of [-1, 1]) { const q: V3[] = [[E[0] + v * T, py - 0.2, 2.6], [E[0] + v * T, py - 0.2, 0.3], [E[0] + v * T, top, 0.3], [E[0] + v * T, top, lean[2] + 0.1], [E[0] + v * T * 0.5, py + 0.1, 2.5]]; face(g, "paint", v > 0 ? q : q.reverse(), 0xc0c4c4); } face(g, "paint", [[E[0] - T, top, lean[2] + 0.1], [E[0] - T * 0.5, py + 0.1, 2.5], [E[0] + T * 0.5, py + 0.1, 2.5], [E[0] + T, top, lean[2] + 0.1]], 0xd0d4d4);
}
/** The end that was bolted to a plane: spars, pipes and a few wires. */
function root(g: Kit, f: Foil, e: 1 | -1, l: Luck) {
  const P = (t: number, v: number, out: number): V3 => { const a = f.on(0, t, 1), b = f.on(0, t, -1); return [a[0] - e * out, mix(b[1], a[1], v), a[2]]; };
  for (const [t0, t1] of [[0.17, 0.2], [0.44, 0.47], [0.69, 0.72]] as const) { const q = [P(t0, 0.02, 0.02), P(t1, 0.02, 0.02), P(t1, 0.98, 0.02), P(t0, 0.98, 0.02)]; face(g, "plating", e > 0 ? q.reverse() : q, 0xc8ccc4); } const n = (t: number, v: number, r: number, c: number) => { const q = P(t, v, 0.025), ring = Array.from({ length: 8 }, (_, i): V3 => [q[0], q[1] + Math.sin((i / 8) * TAU) * r, q[2] + Math.cos((i / 8) * TAU) * r]); face(g, "plating", e > 0 ? ring : ring.reverse(), c); };
  for (const [t, v, r, c] of [[0.27, 0.5, 0.12, NIGHT], [0.36, 0.5, 0.12, NIGHT], [0.54, 0.5, 0.1, NIGHT], [0.62, 0.5, 0.08, NIGHT], [0.1, 0.5, 0.06, 0xb87840]] as const) n(t, v, r, c); for (let i = 0; i < 4; i++) { const p = P(l(0.2, 0.7), 0.75, 0.03), z = l(-0.1, 0.1), long = l(0.2, 0.42); sheet(g, "cloth", [[p[0], p[1], p[2] - 0.012], [p[0], p[1], p[2] + 0.012], [p[0] - e * 0.12, p[1] - long, p[2] + z + 0.012], [p[0] - e * 0.12, p[1] - long, p[2] + z - 0.012]], l.pick([0xc83a2c, 0x2a2a2a, 0xe0b040, 0xd8d4c8])); }
}

// ---------------------------------------------------------------- tails and engines on their own
/** A fin that somebody has stood up on its foot, `h` high, along z from its front to its back. `bands` from the ground up. */
export function standing(g: Kit, h: number, bands: readonly number[], o: { disc?: number; lean?: number; badge: Badge; ink: number; name?: string }) {
  const n = bands.length, l = luck([0, 0, 0], 72), old = aged(l(0, 60), 0.9), W = h * 0.028, T = [...bands.map((_, i) => i / n), 0.94, 1], lean = o.lean ?? 0, span = T.map((t, i): Across => { const v = t * h, u0 = h * (-0.42 - 0.08 * t), u1 = h * (0.42 - 0.44 * t), end = i === T.length - 1; return { le: [0, v, u1 + lean * v - (end ? h * 0.13 : 0)], te: [0, v, u0 + lean * v + (end ? h * 0.01 : 0)], n: [1, 0, 0], h: W * (1 - 0.55 * t) * (end ? 0.45 : 0.98) }; }), col = [...bands, bands[n - 1]!].map((c) => rgb(near(l, c, 0.05))), K = (t: number) => { let i = 0; while (i < T.length - 2 && t > T[i + 1]!) i++; return i + (t - T[i]!) / (T[i + 1]! - T[i]!); };
  const f = flapped(g, span, [K(0.06), K(0.93)], 0.75, (k, _, p, t) => times(col[k]!, old(p, 0.3) * (t > 0.95 ? 0.86 : 1) * (p[1] < 0.02 ? 0.72 : 1)), { tip: bands[n - 1]! }, (w) => { for (const e of [-1, 1] as const) w.gap(g, [K(0.5), 0.77], [K(0.5), 1], e, 0.04); });
  for (const e of [-1, 1] as const) { f.gap(g, [K(0.05), 0.12], [K(0.05), 0.95], e, 0.03); for (const t of [0.2, 0.42, 0.66]) { const a = f.on(K(t), 0.75, e, 0.012); crate(g, "plating", a[0] - 0.02, a[0] + 0.02, a[1] - 0.07, a[1] + 0.07, a[2] - 0.16, a[2] + 0.1, 0x9a9e9c, ""); } if (h <= 6.5 && l.one(2)) { const t = l(0.1, 0.35), q = l(0.15, 0.4); f.patch(g, "panel", [[K(t), q], [K(t), q + 0.18], [K(t + 0.13), q + 0.18], [K(t + 0.13), q]], e, l.pick([ZINC, BARE, 0x9aa07a]), 0.006); } if (o.name && h > 6.5) { const m = f.on(K(0.17), 0.4, e, 0.012); write(g, o.name, m, [0, 0, -e], [0, 1, 0], h * 0.06, 0x3a3c40, { middle: true }); } }
  if (o.disc !== undefined) tailBadge(g, f, K(0.52), 0.38, h * 0.135, h * 0.63, h / n, o.badge, o.disc, o.ink);
  // the bolts and the stubs it stood on
  for (const z of [-0.26, 0.02, 0.24]) crate(g, "plating", -W * 1.25, W * 1.25, 0, 0.16, z * h - 0.14, z * h + 0.14, 0x9a9688, "y-");
}
