/** What the festival put up: paper lanterns and everything they hang from, banners, drying decks and the float. */
import type { Kit, LooseKind, Strung } from "../../kit";
import { barrier, beam, mix, on, paint, pole, solid, spot, step, unseen, type Dir, type Face, type Paint, type V2, type V3 } from "../../parts/forms";
import { billows, instead, luck, near, seen } from "../../parts/hand";
import { cable, hung, row } from "../../parts/hung";
import { LOOSE, loose } from "../../parts/loose";
import { rgb, unit, cross } from "../../parts/mesh";
import { landing, takeoff } from "../../parts/ways";
import type { SurfaceId } from "../../surfaces";
import { commas, disc, drum, dyed, facing, lanternStone, onion, sheet, spotOn, trestle, wheel, word } from "./craft";
import { cord, dye, paper } from "./paper";

export const LACQUER = 0xb8402e, DARKWOOD = 0x5c4438;
const HEMP = rgb(0x8a6a44);
export type Glow = "warm" | "cool";
const PAPER: Record<Glow, readonly SurfaceId[]> = { warm: ["winDim", "winWarm", "winDim"], cool: ["winBlue", "winBlue", "winWarm"] }, LIGHT = { warm: 0xffa058, cool: 0xa8c4ff };

/** Paper weighs nothing, and the air soon stops it. */
const PAPERY = { light: true, weight: 0.09, most: 0.9, dies: 0.15, soft: true } as const;
/** Metres a second a knock goes from lantern to lantern: slow enough to watch. */
export const WAVE = 6;
/** A round paper lantern hanging from `p`, `r` across the middle to its side. `light` puts a real lamp in it, and `strung` is where it is on its string. */
export function lantern(k: Kit, p: V3, r = 0.24, glow: Glow = "warm", light = 0, strung?: Strung) {
  instead(k, () => oldLantern(k, p, r, glow, light), (g) => hung(g, p, () => {
    const l = luck(p, 1), slim = l(), h = r * (slim < 0.2 ? 2.7 : slim < 0.35 ? 1.75 : 2.15), y = p[1] - 0.07, big = r >= 0.28, out = !light && !big && l.one(16), lean = big ? 0 : l(-0.09, 0.09);
    paper(g, { p: [p[0], y, p[2]], r: slim < 0.2 ? r * 0.88 : r, h, neck: slim < 0.2 ? 0.3 : 0.44, hoops: big ? 6 : light ? 4 : 3, seg: big ? 11 : light ? 9 : 8, dye: dye(l, glow === "cool"), lit: out ? 0 : l(0.85, 1.1), lean, word: big ? l.pick([0, 1, 2, 4]) : undefined });
    cord(g, [p[0], y - 0.01, p[2]], [p[0], p[1] + 0.015, p[2]]); if (big || l.one(3)) { const x = p[0] + Math.sin(lean) * h, b = y - h; cord(g, [x, b - 0.05, p[2]], [x, b, p[2]]); g.cyl("cloth", x, b - 0.05 - r * 0.45, p[2], r * 0.1, r * 0.04, r * 0.45, 5, { caps: false, tint: glow === "warm" ? 0xb8281c : 0x2c4c9c }); }
  }, { ...PAPERY, strung }));
}
/** What feet, the bake and the dice know of it. */
function oldLantern(k: Kit, p: V3, r: number, glow: Glow, light: number) {
  const s = k.pick(PAPER[glow]), h = r * 2.1, y = p[1] - h - 0.06, bare = { solid: false, caps: false }; const dyed = k.rand() < 0.45; for (const [a, b, c, d] of [[0, 0.26, 0.62, 1], [0.26, 0.74, 1, 1], [0.74, 1, 1, 0.62]] as const) k.cyl(dyed && c !== d ? "cloth" : s, p[0], y + h * a, p[2], r * c, r * d, h * (b - a), 9, dyed ? { ...bare, tint: glow === "warm" ? 0xe8301c : 0x2f58b8 } : bare);
  for (const t of [-0.05, 0.96]) k.cyl("enamel", p[0], y + h * t, p[2], r * 0.6, r * 0.6, h * 0.09, 8, { solid: false, tint: 0x2a2426 }); if (light) k.lamp([p[0], y - 0.35, p[2]], LIGHT[glow], light, 9);
}
/** A long one with a word on it, as they hang outside shops, on an arm that comes `arm` metres out of the wall. */
export function tall(k: Kit, p: V3, glow: Glow = "warm", arm = 0, r = 0.2, h = 0.72) {
  instead(k, () => oldTall(k, p, glow, r, h), (g) => {
    const l = luck(p, 2); hung(g, [p[0], p[1] + 0.05, p[2]], () => { const ink = rgb(glow === "warm" ? 0xe8361c : 0x2c62d8), sheet = rgb(glow === "warm" ? 0xffdc98 : 0xcfe0ff), kind = l(); paper(g, { p: [p[0], p[1] - 0.05, p[2]], r: r * 0.95, h, neck: 0.16, hoops: 7, seg: 9, dye: kind < 0.6 ? (t) => (t < 0.14 || t > 0.86 ? ink : sheet) : () => sheet, word: l.pick([0, 1, 2, 3, 4]), yaw: arm ? (arm > 0 ? Math.PI : 0) + Math.PI / 2 : 0, lit: l(0.85, 1.05) }); if (arm) cord(g, [p[0], p[1] - 0.06, p[2]], [p[0], p[1] + 0.05, p[2]]); }, PAPERY);
    if (arm) { beam(g, paint("wood", DARKWOOD), [p[0] - Math.sign(arm) * 0.07, p[1] + 0.07, p[2]], [p[0] + arm, p[1] + 0.07, p[2]], 0.035, 0.045); beam(g, paint("wood", DARKWOOD), [p[0] + arm * 0.45, p[1] + 0.05, p[2]], [p[0] + arm, p[1] - 0.2, p[2]], 0.025, 0.03); }
  });
}
function oldTall(k: Kit, p: V3, glow: Glow, r: number, h: number) { const y = p[1] - h - 0.05; k.cyl(PAPER[glow][glow === "warm" ? 1 : 0]!, p[0], y, p[2], r, r, h, 9, { solid: false, caps: false }); for (const t of [0, 0.31, 0.62, 0.93]) k.cyl("enamel", p[0], y + h * t, p[2], r * 1.03, r * 1.03, 0.045, 9, { solid: false, tint: 0x2a2426 }); }
/** A wire that hangs in a curve. */
export function wire(k: Kit, a: V3, b: V3, sag: number, r: number) { let at!: (t: number) => V3; instead(k, () => { at = k.cable(a, b, sag, r); }, (g) => { for (let i = 0; i < 7; i++) cord(g, at(i / 7), at((i + 1) / 7), r); }); return at; }
/** Draws `make` with its ropes laid from cord, three sides in place of a square bar with a cut across every end. */
export function roped(k: Kit, make: (k: Kit) => void) { instead(k, () => make(k), (g) => { g.cable = (a, b, sag, r = 0.012) => { const at = (t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t) - 4 * t * (1 - t) * sag, mix(a[2], b[2], t)]; for (let i = 0; i < 5; i++) cord(g, at(i / 5), at((i + 1) / 5), r, HEMP); return at; }; make(g); }); }
/** Lanterns on a wire from `a` to `b`, one every `gap` metres. `light` is what the middle one throws. Shoot one, and the rest swing one after another. */
export function string(k: Kit, a: V3, b: V3, glow: Glow = "warm", o: { gap?: number; sag?: number; r?: number; light?: number } = {}) {
  const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / (o.gap ?? 1.5))); let at!: (t: number) => V3, on!: (p: V3) => Strung;
  instead(k, () => { at = k.cable(a, b, o.sag ?? 0.5, 0.01); }, (g) => { on = cable(g, Array.from({ length: n + 1 }, (_, i) => at(i / n)), (_, i) => !i || i === n, (p, q) => cord(g, p, q, 0.01), { fast: WAVE }); });
  for (let i = 1; i < n; i++) { const p = at(i / n); lantern(k, p, (o.r ?? 0.21) * k.rand(0.9, 1.15), glow, i === Math.round(n / 2) ? o.light ?? 0 : 0, on(p)); }
}
/** A stone lantern as old as the street. */
export function stoneLantern(k: Kit, x: number, y: number, z: number, high = 1.7) {
  instead(k, () => oldStone(k, x, y, z, high), (g) => lanternStone(g, x, y, z, high));
}
function oldStone(k: Kit, x: number, y: number, z: number, high: number) {
  const s = high / 1.7, t = { tint: 0xd0d0c8 }; k.cyl("castle", x, y, z, 0.34 * s, 0.28 * s, 0.22 * s, 6, t); k.cyl("castle", x, y + 0.2 * s, z, 0.13 * s, 0.12 * s, 0.7 * s, 8, t); k.cyl("castle", x, y + 0.88 * s, z, 0.16 * s, 0.32 * s, 0.16 * s, 6, { ...t, solid: false }); k.cyl("winWarm", x, y + 1.03 * s, z, 0.15 * s, 0.15 * s, 0.24 * s, 6, { solid: false }); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; k.box("castle", x + Math.cos(a) * 0.2 * s, y + 1.03 * s, z + Math.sin(a) * 0.2 * s, 0.07 * s, 0.25 * s, 0.07 * s, { ...t, solid: false, bevel: 0, yaw: -a }); } k.cyl("castle", x, y + 1.26 * s, z, 0.42 * s, 0.08 * s, 0.26 * s, 6, t); k.cyl("castle", x, y + 1.5 * s, z, 0.07 * s, 0.02, 0.2 * s, 6, { ...t, solid: false });
}
/** A festival banner, taller than it's wide, on a bamboo pole: dyed at both ends, with words down it, tied on by tabs. */
export function banner(k: Kit, x: number, y: number, z: number, high: number, tints: number[], yaw = 0) {
  instead(k, () => oldBanner(k, x, y, z, high, tints, yaw), (g) => {
    const l = luck([x, y, z], 4), c = Math.cos(yaw), s = -Math.sin(yaw), P = (u: number, h: number, d = 0): V3 => [x + c * u + s * d, y + h, z + s * u - c * d], bamboo = paint("woodLight", 0xc8b070), top = high - 0.2, low = high * 0.24, ink = rgb(tints[0]!), cloth = rgb(near(l, tints[1]!, 0.05)), puff = l(0.05, 0.11), f0 = l(0, 6), inked = l.one(3);
    pole(g, bamboo, P(0, 0), P(0, high + 0.12), 0.032, false, 7); pole(g, bamboo, P(-0.05, high - 0.15), P(0.74, high - 0.15), 0.017, false, 5); for (const h of [0.31, 0.55, 0.8]) g.cyl("woodLight", ...P(0, high * h), 0.037, 0.037, 0.025, 7, { tint: 0x8a7440, caps: false });
    const S = (u: number, v: number, d = 0): V3 => P(0.05 + u * 0.63, mix(top, low, v) - 0.025 * Math.sin(u * 3) * v, d + puff * u * Math.sin(v * 5.2 + f0 + u * 1.4) + 0.02 * Math.sin(u * 9 + v * 3));
    // it's tied down one side and along the top
    billows(g, () => {
      sheet(g, "cloth", S, 4, 10, [0.63, top - low], (u, v) => { const dyed = v < 0.16 || v > 0.84, q = inked !== dyed ? ink : cloth, f = 0.9 + 0.1 * Math.sin(u * 9 + v * 5 + f0) - (v > 0.93 ? 0.12 : 0); return [q[0] * f, q[1] * f, q[2] * f]; });
      dyed(g, () => { for (const e of [1, -1]) [0, 1, 2].forEach((n) => word(g, (n * 2 + Math.floor(f0) + 1) % 5, 0.2, (u, v) => S(0.5 + (e * u) / 0.63, 0.29 + n * 0.21 - v / (top - low), -e * 0.012), [-s * e, 0, c * e], inked ? rgb(tints[1]!, 0.9) : [0.025, 0.018, 0.018])); });
    }, (p) => Math.min(c * (p[0] - x) + s * (p[2] - z) - 0.08, y + top - p[1]));
    for (let i = 0; i < 6; i++) { const h = mix(top - 0.05, low + 0.05, i / 5); beam(g, paint("cloth", inked ? tints[0]! : tints[1]!), P(-0.035, h), P(0.08, h), 0.075, 0.05); }
  });
}
function oldBanner(k: Kit, x: number, y: number, z: number, high: number, tints: number[], yaw: number) { const c = Math.cos(yaw), s = -Math.sin(yaw), P = (u: number, h: number): V3 => [x + c * u, y + h, z + s * u]; pole(k, paint("woodLight", 0xc8b070), P(0, 0), P(0, high), 0.035); pole(k, paint("woodLight", 0xc8b070), P(0, high - 0.15), P(0.72, high - 0.15), 0.02); k.drape(P(0.05, high - 0.2), P(0.05, high * 0.24), P(0.68, high * 0.24), P(0.68, high - 0.2), 0.06, tints, tints.length); }
/** Cloth over a shop door on a bamboo rod, split so you can duck through. */
export function noren(k: Kit, x: number, y: number, z: number, w: number, tints: number[], axis: "x" | "z" = "z") {
  instead(k, () => oldNoren(k, x, y, z, w, tints, axis), (g) => {
    const l = luck([x, y, z], 6), P = (u: number, h: number, d = 0): V3 => (axis === "z" ? [x + d, y - h, z + u] : [x + u, y - h, z + d]), n = w > 1.9 ? 4 : 3, e = w / n, dark = tints[0]!, pale = tints[1] ?? 0xf4e8d0, paled = rgb(pale), body = rgb(dark, 0.9);
    pole(g, paint("woodLight", 0xc8b070), P(-w / 2 - 0.12, -0.02), P(w / 2 + 0.12, -0.02), 0.018, false, 6);
    billows(g, () => { for (let i = 0; i < n; i++) {
      const a = -w / 2 + e * i + 0.012, wide = e - 0.024, f0 = l(0, 6), long = 0.62 + l(-0.012, 0.012), sway = l(-0.03, 0.03); const S = (u: number, v: number, d = 0): V3 => P(a + wide * u + sway * v * 0.3, long * v, d + (0.008 + 0.022 * v) * Math.sin(u * 7.5 + f0) + sway * v * v);
      sheet(g, "cloth", S, 5, 4, [wide, long], (u, v) => { const f = 0.88 + 0.14 * Math.sin(u * 7.5 + f0 + 1), c = v > 0.8 ? paled : body; return [c[0] * f, c[1] * f, c[2] * f]; });
      for (const q of [0.25, 0.75]) { const u = a + wide * q; beam(g, paint("cloth", dark), P(u - 0.02, -0.045), P(u + 0.02, -0.045), 0.05, 0.055); }
      // the shop's mark, half on one cloth and half on the next when there are four
      for (const q of [1, -1]) { const right: V3 = axis === "z" ? [0, 0, -q] : [q, 0, 0], out: V3 = axis === "z" ? [q, 0, 0] : [0, 0, q], u = a + wide * 0.5, b = { o: P(u, long * 0.42, q * (0.036 + Math.abs(sway) * 0.3)), right, up: [0, 1, 0] as V3, out }; if (n === 3 ? i === 1 : i === 1 || i === 2) dyed(g, () => { disc(g, b, 0, 0, 0.155, paled, 14); commas(g, b, 0.13, body, 0.003, 8); }); }
    } /* the top hangs against the lintel, and would go into it */ }, (p) => y - 0.13 - p[1]);
  });
}
function oldNoren(k: Kit, x: number, y: number, z: number, w: number, tints: number[], axis: "x" | "z") { const n = 3, e = w / n; for (let i = 0; i < n; i++) { const a = -w / 2 + e * i + 0.02, b = a + e - 0.04, P = (u: number, h: number): V3 => (axis === "z" ? [x, y - h, z + u] : [x + u, y - h, z]); k.drape(P(a, 0), P(b, 0), P(b, 0.62), P(a, 0.62), 0.03, [tints[i % tints.length]!]); } }

/** A deck for drying clothes, built over the tiles on posts. `under` gives the roof's height below a post. Leave rails off the ends people jump from. */
export function dryingDeck(k: Kit, x0: number, x1: number, y: number, z0: number, z1: number, under: (x: number, z: number) => number, rails: ("x0" | "x1" | "z0" | "z1")[] = []) {
  landing(k, x0, x1, y, z0, z1, { kind: "wood", rails }); for (const x of [x0 + 0.12, (x0 + x1) / 2, x1 - 0.12]) for (const z of [z0 + 0.7, z1 - 0.7]) { const g = under(x, z); if (y - g > 0.25) k.box("wood", x, g - 0.05, z, 0.13, y - g - 0.1, 0.13, { bevel: 0, tint: 0x9a7a60 }); }
}
/** Washing on a line between two posts. */
export function washing(k: Kit, a: V3, b: V3, tints: number[]) {
  const wet: { s: V3; t: V3; h: number; w: number; tint: number }[] = []; const p = wire(k, a, b, 0.14, 0.012), L = Math.hypot(b[0] - a[0], b[2] - a[2]), n = Math.max(1, Math.floor(L / 1.25));
  for (let i = 0; i < n; i++) instead(k, () => { const s = p((i + 0.14) / n), t = p((i + 0.86) / n), h = k.rand(0.8, 1.35), w = k.rand(0.02, 0.16), tint = k.pick(tints); k.drape([s[0], s[1], s[2]], [t[0], t[1], t[2]], [t[0] + w, t[1] - h, t[2] + w], [s[0] + w, s[1] - h, s[2] + w], 0.07, [tint]); wet.push({ s, t, h, w, tint }); }, (g) => billows(g, () => dried(g, wet[i]!)));
}
/** One thing on a line: a sheet, two towels, or a cotton robe with its arms out. */
function dried(g: Kit, { s, t, h, w, tint }: { s: V3; t: V3; h: number; w: number; tint: number }) {
  const l = luck(s, 7), kind = l(), W = Math.hypot(t[0] - s[0], t[2] - s[2]), n: V3 = unit(cross([t[0] - s[0], 0, t[2] - s[2]], [0, -1, 0])), f0 = l(0, 6), c = rgb(near(l, tint, 0.07)), dark = rgb(tint, 0.42);
  const S = (u: number, d: number, o = 0): V3 => { const v = d / 1.3, q = o + w * v * v + (0.012 + 0.05 * v) * Math.sin(u * 8 + f0 + d) + 0.02 * Math.sin(u * 19 + f0 * 2) * v; return [mix(s[0], t[0], u) + n[0] * q, mix(s[1], t[1], u) - d - 0.05 * Math.sin(u * Math.PI) * (d > 0.02 ? 1 : 0.4), mix(s[2], t[2], u) + n[2] * q]; };
  const cloth = (u0: number, u1: number, d0: number, d1: number, U: number, V: number, tone: (u: number, v: number) => V3 = () => c) => sheet(g, "cloth", (u, v) => S(mix(u0, u1, u), mix(d0, d1, v)), U, V, [W * (u1 - u0), d1 - d0], (u, v) => { const f = 0.9 + 0.1 * Math.sin(mix(u0, u1, u) * 19 + f0 * 2), q = tone(u, v); return [q[0] * f, q[1] * f, q[2] * f]; });
  const pegs = (...at: number[]) => { for (const u of at) { const q = S(u, 0.05), e = S(u, -0.05); cord(g, [q[0] + n[0] * 0.012, q[1], q[2] + n[2] * 0.012], [e[0] + n[0] * 0.012, e[1], e[2] + n[2] * 0.012], 0.013, [0.5, 0.32, 0.15]); } };
  const plain = (q: V3) => () => q;
  if (kind < 0.42) { cloth(0, 1, 0, h * 0.86, 9, 4); cloth(0, 1, h * 0.86, h, 9, 1, plain(dark)); pegs(0.04, 0.5, 0.96); }
  else if (kind < 0.62) { for (const [u0, u1, d] of [[0.02, 0.44, 0.75], [0.54, 0.95, 0.62]] as const) { const H = h * d; cloth(u0, u1, 0, H * 0.55, 5, 2); cloth(u0, u1, H * 0.55, H * 0.78, 5, 1, plain(dark)); cloth(u0, u1, H * 0.78, H, 5, 1); pegs(u0 + 0.03, u1 - 0.03); } }
  else {
    cloth(0.27, 0.73, 0, h * 0.4, 6, 2); cloth(0.265, 0.735, h * 0.4, h * 0.51, 6, 1, plain(dark)); cloth(0.27, 0.73, h * 0.51, h, 6, 3); for (const [u0, u1] of [[0.02, 0.27], [0.73, 0.98]] as const) { cloth(u0, u1, 0.02, 0.38, 3, 2); cloth(u0, u1, 0.38, 0.44, 3, 1, plain(dark)); } pegs(0.06, 0.32, 0.68, 0.94);
    // the collar crosses over in front, and there's a crest between the shoulders behind
    for (const e of [-1, 1]) { const P = [S(0.5 + e * 0.1, 0, 0.012), S(0.5 + e * 0.045, 0, 0.012), S(0.5 - e * 0.055, h * 0.39, 0.014), S(0.5 + e * 0.02, h * 0.39, 0.014)], b0 = g.batches.get("cloth")!; g.poly("cloth", P, n, [[0, 0], [0.06, 0], [0.06, 0.4], [0, 0.4]], 0xffffff, false, false); for (let q = b0.col.length - 12; q < b0.col.length; q++) b0.col[q] = dark[q % 3]!; }
  }
}

/** A square skirt of tiles round a storey, turned up at the corners. Runs from `inner` at `yIn` out to `outer` at `yOut`. */
export function skirt(k: Kit, x: number, z: number, inner: number, outer: number, yIn: number, yOut: number, m: Paint, o: { lift?: number; trim?: Paint; /** how far down from the top something else covers it */ under?: number } = {}) {
  const lift = o.lift ?? 0.5, trim = o.trim ?? paint("wood", LACQUER), N = 8, up = (u: number) => lift * Math.abs(u) ** 4, T = 0.16, y0 = o.under ?? 0;
  for (let q = 0; q < 4; q++) {
    const c = Math.round(Math.cos((q * Math.PI) / 2)), s = Math.round(Math.sin((q * Math.PI) / 2)), P = (u: number, v: number, y: number): V3 => [x + c * u + s * v, y, z - s * u + c * v];
    for (let i = 0; i < N; i++) {
      const a = (i / N) * 2 - 1, b = ((i + 1) / N) * 2 - 1, A = P(a * inner, inner, yIn), B = P(b * inner, inner, yIn), C = P(b * outer, outer, yOut + up(b)), D = P(a * outer, outer, yOut + up(a)), low = (p: V3): V3 => [p[0], p[1] - T, p[2]];
      // two triangles, since the corners lift the tiles out of flat. Each is a closed wedge, so nothing shows through from below
      for (const t of [[A, D, C], [A, C, B]] as V3[][]) { if (inner < 0.05 && t[0] === t[2]) continue; const l = t.map(low); instead(k, () => solid(k, m, [t, l, ...t.map((p, j) => [p, t[(j + 1) % 3]!, l[(j + 1) % 3]!, l[j]!])]), (g) => slope(g, m, t, [c, 0, -s], [s, 0, c], T)); }
      beam(k, trim, [D[0], D[1] - 0.08, D[2]], [C[0], C[1] - 0.08, C[2]], 0.09, 0.2);
      if (inner > 0.05) beam(k, trim, [mix(A[0], B[0], 0.5), yIn - T - 0.02, mix(A[2], B[2], 0.5)], [mix(D[0], C[0], 0.5), (D[1] + C[1]) / 2 - T - 0.02, mix(D[2], C[2], 0.5)], 0.09, 0.12);
      seen(k, (g) => ribs(g, A, B, C, D, m.tint, y0 / (outer - inner))); const rows = Math.round((outer - inner) / 0.46); instead(k, () => { for (let r = 1; r < rows; r++) { const t = r / rows, L = (p: V3, w: V3): V3 => [mix(p[0], w[0], t), mix(p[1], w[1], t) + 0.012, mix(p[2], w[2], t)]; beam(k, paint(m.surf, 0x59626c), L(A, D), L(B, C), 0.05, 0.03); } }, () => {});
    }
    beam(k, paint(m.surf, 0x6a747e), P(inner, inner, yIn + 0.07), P(outer, outer, yOut + lift + 0.07), 0.26, 0.15); const tip = P(outer, outer, yOut + lift); k.cyl("enamel", tip[0], tip[1] - 0.52, tip[2], 0.11, 0.06, 0.2, 8, { solid: false, tint: 0xb89a50 });
  }
}

/** One of the two triangles a stretch of tiles is made of: slates on top, courses level, and boards underneath. `x` runs along the eaves and `z` out over them. */
function slope(g: Kit, m: Paint, t: V3[], x: V3, z: V3, deep: number) {
  const n = unit(cross([t[1]![0] - t[0]![0], t[1]![1] - t[0]![1], t[1]![2] - t[0]![2]], [t[2]![0] - t[0]![0], t[2]![1] - t[0]![1], t[2]![2] - t[0]![2]])), dot = (p: V3, q: V3) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], top = n[1] > 0 ? t : [...t].reverse(), up: V3 = n[1] > 0 ? n : [-n[0], -n[1], -n[2]], low = [...top].reverse().map((p): V3 => [p[0], p[1] - deep, p[2]]);
  g.poly(m.surf, top, up, top.map((p): V2 => [dot(p, x), -dot(p, z) * 1.12]), m.tint, false, false); g.poly("wood", low, [-up[0], -up[1], -up[2]], low.map((p): V2 => [dot(p, z), dot(p, x)]), 0xb07860, false, false);
}
/** A round tile off a roof here. It takes one or two of its neighbours along. */
export const SLATE: LooseKind = { ...LOOSE.tile, shy: 0.4, bits: [{ n: 8, size: 0.06, hex: 0x6a7884 }], dust: { n: 4, hex: 0xa0a4a8 } };
/** How long the last tile of each row is. */
const EAVE = 0.42;
/** Rolls of round tile down a slope from A-B to D-C, each with a stamped end over the eaves. They follow the fold from A to C. */
function ribs(g: Kit, A: V3, B: V3, C: V3, D: V3, tint: number, s0: number) {
  const N = 4, L = (p: V3, q: V3, t: number): V3 => [mix(p[0], q[0], t), mix(p[1], q[1], t), mix(p[2], q[2], t)], along = unit([C[0] - D[0], 0, C[2] - D[2]]), out = unit(cross(along, [0, 1, 0])), l = luck(D, 11), base = rgb(tint);
  for (let i = 0; i < N; i++) {
    const u = (i + 0.5) / N, pts = [L(A, B, u), L(A, C, u), L(D, C, u)], f = l(0.72, 1.05) * (l.one(9) ? 0.75 : 1), c: V3 = [base[0] * f, base[1] * f, base[2] * f], narrow = Math.hypot(B[0] - A[0], B[2] - A[2]) / (N * 0.3); const from = Math.max(s0, narrow < 0.05 ? 0.12 * u : 0), first = from >= u ? 1 : 0; pts[first] = first ? L(pts[1]!, pts[2]!, (from - u) / (1 - u)) : L(pts[0]!, pts[1]!, from / u);
    const h = 0.075, wide = (t: number) => Math.min(0.075, 0.075 * Math.max(0.35, mix(narrow, 1.2, t))), P = (o: V3, s: number, up: number): V3 => [o[0] + along[0] * s, o[1] + up, o[2] + along[2] * s];
    const roll = (g: Kit, p: V3, q: V3, w0: number) => { const w1 = 0.075, len = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]);
      for (const s of [-1, 1]) { const quad = [P(p, 0, h), P(p, s * w0, -0.01), P(q, s * w1, -0.01), P(q, 0, h)], up = unit([out[0] * 0.25 + along[0] * s * 0.9, 0.8, out[2] * 0.25 + along[2] * s * 0.9]), top: V3 = [out[0] * 0.3, 0.95, out[2] * 0.3]; g.poly("slate", s > 0 ? quad.reverse() : quad, s > 0 ? [top, up, up, top] : [top, up, up, top], [[0.1, 0], [0.2, 0], [0.2, len], [0.1, len]], 0xffffff, false, false); const b = g.batches.get("slate")!; for (let z = b.col.length - 12; z < b.col.length; z += 3) { b.col[z] = c[0]; b.col[z + 1] = c[1]; b.col[z + 2] = c[2]; } } };
    if (!first) roll(g, pts[0]!, pts[1]!, wide(0));
    // the last one over the eaves comes off when it's shot, and there's plain roof under it
    const p = pts[1]!, q = pts[2]!, down: V3 = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], len = Math.hypot(...down), last = len < EAVE * 1.3 ? p : L(q, p, EAVE / len); if (last !== p) roll(g, p, last, 0.075);
    loose(g, SLATE, (g) => { roll(g, last, q, 0.075); const o: V3 = [q[0] + out[0] * 0.02, q[1] + 0.005, q[2] + out[2] * 0.02]; disc(g, { o, right: along, up: [0, 1, 0], out }, 0, 0, 0.082, [c[0] * 0.35, c[1] * 0.35, c[2] * 0.38], 8); }, { slope: { down, far: EAVE / 2 } });
  }
}

/** A red bridge with a hump in it. It climbs from `a` to `b` along z, `w` wide. */
export function redBridge(k: Kit, x: number, ya: number, za: number, yb: number, zb: number, w = 1.8, hump = 0.55) {
  const N = 10, y = (t: number) => mix(ya, yb, t) + hump * 4 * t * (1 - t), z = (t: number) => mix(za, zb, t), red = paint("wood", 0xd8503c), h = w / 2;
  for (let i = 0; i < N; i++) { const [p, q] = [i / N, (i + 1) / N], r = (b: number, t: number, x0: number, x1: number): V3[][] => { const c = (u: number, e: number, X: number): V3 => [X, y(u) + e, z(u)], A = [c(p, b, x0), c(q, b, x0), c(q, t, x0), c(p, t, x0)], B = [c(p, b, x1), c(q, b, x1), c(q, t, x1), c(p, t, x1)]; return [A, B, ...A.map((v, j) => [v, A[(j + 1) % 4]!, B[(j + 1) % 4]!, B[j]!])]; };
    solid(k, paint("woodLight", 0xe0c8a8), r(-0.14, 0, x - h, x + h)); for (const e of [-1, 1]) { const X = x + e * (h + 0.02); solid(k, red, r(-0.3, 0.04, X - 0.07, X + 0.07), false); solid(k, red, r(0.92, 1.02, X - 0.05, X + 0.05), false); solid(k, red, r(0.5, 0.56, X - 0.025, X + 0.025), false); barrier(k, () => solid(k, red, r(0, 1, X - 0.05, X + 0.05))); } }
  for (let i = 0; i <= 5; i++) { const t = i / 5; for (const e of [-1, 1]) { const X = x + e * (h + 0.02); k.box("wood", X, y(t) - 0.2, z(t), 0.13, 1.34, 0.13, { solid: false, bevel: 0.02, tint: 0xd8503c }); instead(k, () => k.cyl("enamel", X, y(t) + 1.14, z(t), 0.075, 0.03, 0.14, 8, { solid: false, tint: 0x2a2e30 }), (g) => onion(g, X, y(t) + 1.14, z(t))); } }
}

/** The float they drag round on the big night: a wheeled house with a flat top, roof at `top`. */
export function float(k: Kit, x: number, z: number, top: number, glow: Glow, tints: number[]) {
  const w = 3.4, d = 3.9, wood = { tint: 0x8a4a38 }, body = top - 0.5; for (const e of [-1, 1]) for (const f of [-1, 1]) instead(k, () => { k.cyl("wood", x + e * 1.75 - 0.1, 0.62, z + f * 1.3, 0.62, 0.62, 0.2, 16, { roll: -Math.PI / 2, tint: 0x6a5040 }); k.cyl("enamel", x + e * 1.75 - 0.13, 0.62, z + f * 1.3, 0.16, 0.16, 0.26, 10, { roll: -Math.PI / 2, solid: false, tint: 0xb89a50 }); }, (g) => wheel(g, x + e * 1.75, 0.62, z + f * 1.3, 0.62, 0.2, e as 1 | -1));
  k.slab("wood", x - w / 2, x + w / 2, 0.5, 1.2, z - d / 2, z + d / 2, wood); k.slab("wood", x - w / 2 - 0.12, x + w / 2 + 0.12, 1.2, 1.34, z - d / 2 - 0.12, z + d / 2 + 0.12, { tint: 0xb89a50 });
  for (const e of [-1, 1]) for (const f of [-1, 1]) k.box("wood", x + e * (w / 2 - 0.14), 1.34, z + f * (d / 2 - 0.14), 0.2, body - 1.34, 0.2, { tint: LACQUER }); unseen(k, () => k.slab("wood", x - 0.9, x + 0.9, 1.34, body, z - 0.7, z + 0.7, { bevel: 0 }));
  k.drape([x - w / 2, body - 0.1, z - d / 2 - 0.02], [x + w / 2, body - 0.1, z - d / 2 - 0.02], [x + w / 2, body - 0.95, z - d / 2 - 0.02], [x - w / 2, body - 0.95, z - d / 2 - 0.02], 0.1, tints, 8); k.drape([x - w / 2, body - 0.1, z + d / 2 + 0.02], [x + w / 2, body - 0.1, z + d / 2 + 0.02], [x + w / 2, body - 0.95, z + d / 2 + 0.02], [x - w / 2, body - 0.95, z + d / 2 + 0.02], 0.1, tints, 8);
  // the drum it carries
  instead(k, () => { k.cyl("wood", x, 1.5, z, 0.62, 0.62, 1.4, 16, { solid: false, tint: 0xa84a34 }); for (const y of [1.46, 2.86]) k.cyl("cloth", x, y, z, 0.66, 0.66, 0.08, 16, { solid: false, tint: 0xf0e0c0 }); }, (g) => { drum(g, [x, 2.42, z], 0.72, 1.5, 0); trestle(g, [x, 2.42, z], 0.72, 1.5, 0, 1.34, 0x4a2a20); });
  k.slab("wood", x - w / 2 - 0.5, x + w / 2 + 0.5, body, body + 0.2, z - d / 2 - 0.25, z + d / 2 + 0.25, { tint: 0x7a3428 }); k.slab("woodLight", x - w / 2 - 0.3, x + w / 2 + 0.3, body + 0.2, top, z - d / 2 - 0.1, z + d / 2 + 0.1, { tint: 0xc8a888 }); for (const f of [-1, 1]) takeoff(k, [x - 1.6, z + f * (d / 2)], [x + 1.6, z + f * (d / 2)], top);
  for (const e of [-1, 1]) { const X = x + e * (w / 2 + 0.36), on = row([X, body, z - 1.6], [X, body, z + 1.6], WAVE); for (const f of [-1, 0, 1]) { const p: V3 = [X, body, z + f * 1.6]; lantern(k, p, 0.2, glow, f ? 0 : 7, on(p)); } }
}
/** Slats over a market street that you can run along the top of. Its top is at `y`. */
export function arcade(k: Kit, x0: number, x1: number, y: number, z0: number, z1: number, glow: Glow) {
  unseen(k, () => k.slab("wood", x0, x1, y - 0.14, y, z0, z1, { bevel: 0 })); const n = Math.round((z1 - z0) / 0.34), wood = 0xa88a70; for (let i = 0; i < n; i++) { const z = mix(z0, z1, (i + 0.5) / n); k.box("woodLight", (x0 + x1) / 2, y - 0.05, z, x1 - x0, 0.05, 0.2, { solid: false, bevel: 0, tint: k.pick([0xd8c0a0, 0xc8b090, 0xe0ccb0]) }); }
  for (const x of [x0 + 0.1, (x0 + x1) / 2, x1 - 0.1]) k.slab("wood", x - 0.07, x + 0.07, y - 0.25, y - 0.05, z0, z1, { solid: false, bevel: 0, tint: wood }); const cols: V2 = [x0 + 0.16, x1 - 0.16];
  for (let z = z0 + 0.3; z <= z1; z += (z1 - z0 - 0.6) / 2) { for (const x of cols) { k.box("wood", x, 0, z, 0.2, y - 0.2, 0.2, { tint: wood }); k.box("blocks", x, 0, z, 0.32, 0.24, 0.32, { tint: 0xc8c0b8 }); } k.slab("wood", x0, x1, y - 0.42, y - 0.24, z - 0.09, z + 0.09, { solid: false, bevel: 0, tint: wood }); }
  const on = row([0, y, z0], [0, y, z1], WAVE); for (let z = z0 + 1.2; z < z1; z += 2) for (const e of [-1, 0, 1]) { const p: V3 = [(x0 + x1) / 2 + e * 1.9, y - 0.42 + (e ? 0 : 0.1), z]; lantern(k, p, e ? 0.2 : 0.28, glow, e ? 0 : 11, on(p)); }
}

/** The house's mark on a board in the gable. `y` is its middle. */
export function crest(f: Face, u: number, y: number, tint: number, r = 0.74) {
  instead(f.k, () => oldCrest(f, u, y, tint, r), (g) => {
    const b = facing(spot(f, u, y, 0), f.side), n = 24, q = (i: number, d: number, o: number) => spotOn(b, Math.cos((i / n) * Math.PI * 2) * d, Math.sin((i / n) * Math.PI * 2) * d, o), l = luck(b.o, 8);
    for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * Math.PI * 2, out = [0, 1, 2].map((c) => b.right[c]! * Math.cos(a) + b.up[c]! * Math.sin(a)) as V3, put = (P: V3[], m: V3) => g.poly("wood", P, m, [[0.02, i * 0.19], [0.1, i * 0.19], [0.1, i * 0.19 + 0.19], [0.02, i * 0.19 + 0.19]], DARKWOOD, false, false); put([q(i, r, -0.01), q(i + 1, r, -0.01), q(i + 1, r, 0.165), q(i, r, 0.165)], out); put([q(i, r * 0.87, 0.165), q(i, r, 0.165), q(i + 1, r, 0.165), q(i + 1, r * 0.87, 0.165)], b.out); }
    const P = Array.from({ length: n }, (_, i) => q(i, r * 0.88, 0.135)); g.poly("limewash", P, b.out, P.map((_, i): V2 => [Math.cos((i / n) * 6.283) * r, Math.sin((i / n) * 6.283) * r]), near(l, 0xe6dac4, 0.05), false, false); commas(g, b, r * 0.78, rgb(tint, 0.8), 0.143, 14);
  });
}
function oldCrest(f: Face, u: number, y: number, tint: number, r: number) {
  const [x, , z] = spot(f, u, y, 0.02), t = f.side === "z+" ? { pitch: Math.PI / 2 } : f.side === "z-" ? { pitch: -Math.PI / 2 } : { roll: f.side === "x+" ? -Math.PI / 2 : Math.PI / 2 }, o = { ...t, solid: false }; f.k.cyl("wood", x, y, z, r, r, 0.1, 20, { ...o, tint: DARKWOOD }); f.k.cyl("limewash", x, y, z, r * 0.86, r * 0.86, 0.112, 20, { ...o, tint: 0xf4e8d4 });
  const [ox, oz] = step(f.side), side: V2 = [oz, ox]; for (const [a, b, q] of [[0, 0.3, 0.27], [-0.27, -0.16, 0.27], [0.27, -0.16, 0.27]] as const) f.k.cyl("cloth", x + side[0] * a * r * 1.2, y + b * r * 1.2, z + side[1] * a * r * 1.2, q * r, q * r, 0.122, 14, { ...o, tint });
}
/** Posts at the corners and rails along a plaster storey, straight and level. `doors` are the gaps a low rail leaves. */
export function battens(k: Kit, r: { x0: number; x1: number; z0: number; z1: number }, y: number, high: number, tint: number, doors: [Dir, number][] = [], sides: Dir[] = ["x-", "x+", "z-", "z+"]) {
  for (const side of sides) { const X = side[0] === "x", f: Face = { k, side, at: { "x-": r.x0, "x+": r.x1, "z-": r.z0, "z+": r.z1 }[side] }, [a, b] = X ? [r.z0, r.z1] : [r.x0, r.x1]; for (const q of [0, high - 0.24]) on(f, "wood", (a + b) / 2, y + q, 0.03, b - a + 0.1, 0.22, 0.1, { tint }); for (const u of [a + 0.08, b - 0.08]) on(f, "wood", u, y, 0.03, 0.2, high, 0.1, { tint });
    let from = a; for (const at of [...doors.filter((d) => d[0] === side).map((d) => d[1]).sort((p, q) => p - q), b + 1]) { const end = Math.min(b, at - 1); if (end - from > 0.3) on(f, "wood", (from + end) / 2, y + 0.62, 0.025, end - from, 0.1, 0.06, { tint }); from = at + 1; } }
}
/** Upright slats over a stretch of wall, the way shops shut up for the night. */
export function slats(f: Face, u: number, w: number, y: number, h: number, tint: number) { const n = Math.round(w / 0.13); for (let i = 0; i < n; i++) on(f, "wood", u - w / 2 + (w * (i + 0.5)) / n, y, 0.06, 0.05, h, 0.06, { tint }); for (const q of [0, h - 0.1]) on(f, "wood", u, y + q, 0.07, w + 0.1, 0.1, 0.1, { tint }); }
