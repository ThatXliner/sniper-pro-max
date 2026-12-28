/** Inside the hotel and the bank: what's papered, panelled and hung on the walls, where it's come off, and what stands where people used to queue. */
import { Kit } from "../../kit";
import type { Built } from "../../parts/buildings";
import { opposite, paint, pole, sign, spot, step, type Dir, type Face, type Gap, type Paint, type Rect, type V2, type V3 } from "../../parts/forms";
import { lathe, luck, near, seen, turned, type Luck } from "../../parts/hand";
import { propOf } from "../../props";
import { item, poster } from "../../parts/inside";
import { limb, mix, noise, rgb, skin } from "../../parts/mesh";
import { bottle, cat, mug, posy, scrap } from "../../parts/odds";
import { mark, strip } from "../../parts/wear";
import { flat } from "../../shapes";
import { framed, put, words } from "./kerbside";
import { strewn } from "./rubble";

/** What the bank and the post office painted their panels, and the trim round them. */
const COAT = [0x3c5a4c, 0x6a3430] as const, TRIM = 0x4a3024;
/** Solid, and there for the light, but drawn by something else. */
const felt = (k: Kit, make: (g: Kit) => void) => { const g = new Kit(); g.soup = k.soup; g.mirrored = k.mirrored; make(g); };
/** Something solid added after the map's own dice were cast, so everything built later still lands where it did. */
export function extra(k: Kit, make: (g: Kit) => void) { const g = new Kit(); g.batches = k.batches; g.soup = k.soup; g.props = k.props; g.lamps = k.lamps; g.mirrored = k.mirrored; make(g); }

/** A packing case of a few planks. The scanned ones cost far more than a corner of a top floor is worth. */
function box(g: Kit, p: { id: Parameters<Kit["prop"]>[0]; pos: V3; yaw: number; scale: number }) {
  const [hw, h, hd] = propOf(p.id).box!, l = luck(p.pos, 3), s = p.scale / (propOf(p.id).scale ?? 1), c = Math.cos(p.yaw), n = Math.sin(p.yaw), one = (u: number, y: number, v: number, w: number, t: number, d: number, tint: number) => g.box("woodLight", p.pos[0] + (u * c + v * n) * s, p.pos[1] + y * s, p.pos[2] + (v * c - u * n) * s, w * s, t * s, d * s, { solid: false, bevel: 0, yaw: p.yaw, tint });
  one(0, 0.01, 0, hw * 2 - 0.03, h - 0.02, hd * 2 - 0.03, near(l, 0xc8a070)); for (const y of [0, h - 0.09]) one(0, y, 0, hw * 2, 0.09, hd * 2, near(l, 0xb08858));
}
/** One wall as you see it from in the room. `gaps` are its openings and `skip` where something tall stands against it. */
export interface Wall { face: Face; from: number; to: number; gaps: readonly Gap[]; /** where something hangs, so the paper behind it stays up */ calm?: readonly V2[] }
export interface Look { /** panelling at the bottom, and its rail */ dado: number; rail: number; /** strips of paper, wide and narrow */ paper: number; line: number; /** 0 to 1: how much of it has come away */ torn: number; /** panels painted this instead of left as wood, which costs less to draw */ painted?: number }

const free = (from: number, to: number, gaps: readonly Gap[], lo: number, hi: number, pad: number): V2[] => {
  let out: V2[] = [[from, to]]; for (const g of gaps) { if (g.hi <= lo || g.lo >= hi) continue; const a = g.at - g.w / 2 - pad, b = g.at + g.w / 2 + pad; out = out.flatMap(([p, q]): V2[] => (b <= p || a >= q ? [[p, q]] : [[p, a], [b, q]].filter(([u, v]) => v! - u! > 0.06) as V2[])); } return out;
};
/** A rail along a wall: its face and its top, which is all anybody sees. */
const batten = (f: Face, a: number, b: number, y: number, h: number, out: number, tint: number, s: Parameters<typeof flat>[1] = "wood") => { const right = f.side === "z+" || f.side === "x-", [p, q] = right ? [a, b] : [b, a]; for (const [lo, hi, d0, d1] of [[y, y + h, out, out], [y + h, y + h, out, 0], [y, y, 0, out]] as const) flat(f.k, s, [spot(f, p, lo, d0), spot(f, q, lo, d0), spot(f, q, hi, d1), spot(f, p, hi, d1)], tint, false); };
const pane = (f: Face, a: number, b: number, lo: number, hi: number, out: number, tint: number, s: Parameters<typeof flat>[1] = "paint") => { const right = f.side === "z+" || f.side === "x-", [p, q] = right ? [a, b] : [b, a]; flat(f.k, s, [spot(f, p, lo, out), spot(f, q, lo, out), spot(f, q, hi, out), spot(f, p, hi, out)], tint, false); };

/** Paper that's gone dark with wet, from `lo` to `hi` and from one shade to another, further in some places than in others. It's the paper itself, so nothing has to be drawn over it. */
function damp(f: Face, m: Paint, runs: readonly V2[], lo: number, hi: number, foot: number, head: number, s: number, out = 0.003) {
  const right = f.side === "z+" || f.side === "x-", c = rgb(m.tint), dark = Math.min(foot, head), rows = [0, 0.45, 1];
  for (const [a, b] of runs) { const N = Math.max(1, Math.round((b - a) / 1.3)), u = (i: number) => mix(a, b, (right ? i : N - i) / N), y = (j: number) => mix(lo, hi, rows[j]!);
    skin(f.k, m.surf, Array.from({ length: N + 1 }, (_, i) => rows.map((_t, j) => spot(f, u(i), y(j), out))), { solid: false, soup: false, uv: (i, j) => [u(i), y(j)], tint: (i, j) => {
      const w = noise(u(i) * 0.8 + s, s), wet = foot < head ? 1 - rows[j]! : rows[j]!, v = Math.min(1, wet === 0 ? 1 : mix(dark, 1, wet === 1 ? w * 0.5 : 0.35 + w * 0.75)); return [c[0] * v, c[1] * v * (0.985 + 0.015 * v), c[2] * v * (0.94 + 0.06 * v)]; } }); }
}
/** Panels to the waist, striped paper to a rail, and plaster and brick where it let go. */
export function papered(w: Wall, y: number, high: number, look: Look) {
  const { face: f, from, to, gaps } = w, l = luck(spot(f, from, y, 0), 31), D = 0.92, top = y + high - 0.34, trim = look.painted === undefined ? "wood" : "paint", rail = near(l, look.painted === undefined ? look.rail : TRIM, 0.05);
  for (const [a, b] of free(from, to, gaps, y, y + D, 0.16)) { pane(f, a, b, y + 0.14, y + D, 0.008, look.painted ?? look.dado, look.painted === undefined ? "wood" : "paint"); batten(f, a, b, y + D, 0.06, 0.045, rail, trim); const n = Math.max(1, Math.round((b - a) / 0.95)); for (let i = 0; i <= n; i++) pane(f, Math.max(a, mix(a, b, i / n) - 0.045), Math.min(b, mix(a, b, i / n) + 0.045), y + 0.14, y + D, 0.022, rail, trim); pane(f, a, b, y + 0.76, y + D, 0.02, rail, trim); }
  for (const [a, b] of free(from, to, gaps, top - 0.02, top + 0.08, 0.16)) batten(f, a, b, top, 0.07, 0.035, rail, trim);
  // paper goes up in lengths. Here and there one has peeled and hangs over itself
  const wide = 0.53, n = Math.floor((to - from) / wide), s = l(0, 60);
  let run: [from: number, to: number, high: number] | null = null; const up = () => { if (run) { const m = run[2] === top ? top - 0.42 : run[2]; pane(f, run[0], run[1], y + D + 0.06, m, 0.006, look.paper); if (m < top) damp(f, paint("paint", look.paper), [[run[0], run[1]]], m, top, 1, 0.62, s, 0.006); } run = null; };
  for (let i = 0; i < n; i++) { const a = from + i * wide + 0.02, b = a + wide; let hi = top, bare = false; if (!w.calm?.some(([p, q]) => b > p && a < q) && noise(i * 0.45 + s, y) < look.torn) { hi = mix(y + D + 0.2, top, l(0.1, 0.8)); bare = true; }
    const cut = gaps.filter((g) => g.at + g.w / 2 + 0.16 > a && g.at - g.w / 2 - 0.16 < b); if (cut.length) hi = Math.min(hi, ...cut.map((g) => g.lo - 0.2)); if (hi < y + D + 0.15) continue;
    if (bare && !cut.length) { const c = (a + b) / 2, d = l(0.08, 0.3), drop = l(0.1, 0.3), right = f.side === "z+" || f.side === "x-", [p, q] = right ? [a, b] : [b, a]; flat(f.k, "paint", [spot(f, p, y + D + 0.06, 0.006), spot(f, q, y + D + 0.06, 0.006), spot(f, q, hi - d, 0.006), spot(f, p, hi, 0.006)], look.paper, false); scrap(f.k, [spot(f, p, hi, 0.008), spot(f, q, hi - d, 0.008), spot(f, mix(q, c, 0.2), hi - d - drop, 0.07 + drop * 0.25), spot(f, mix(p, c, 0.3), hi - drop * 1.1, 0.06 + drop * 0.2)], 0xa89c84); } else if (run && run[2] === hi && a - run[1] < 1e-6) run[1] = b; else { up(); run = [a, b, hi]; }
    pane(f, a + 0.05, a + 0.085, y + D + 0.06, hi - (bare ? 0.32 : 0), 0.0085, look.line); }
  up();
  // a painted room does without cracks: they hardly show, and see-through things are dear up close. The dice are still thrown
  const cracks = look.painted === undefined ? f : { ...f, k: new Kit() }, flakes = Math.round(((to - from) / 6) * look.torn * 2.4); for (let i = 0; i < flakes; i++) { const u = l(from + 0.9, to - 0.9), v = l(y + 1.5, top - 0.3), W = l(0.9, 1.9); if (w.calm?.some(([p, q]) => u > p - 0.9 && u < q + 0.9)) continue; mark(f, l.pick(["flakeA", "flakeB", "flakeC"]), u, v, { wide: W, flip: l.one(2), out: 0.011, gaps: [...gaps.map((g) => ({ ...g, w: g.w + 0.34 })), { at: from - 5, w: 10, lo: y - 9, hi: y + 9 }, { at: to + 5, w: 10, lo: y - 9, hi: y + 9 }, { at: (from + to) / 2, w: to - from, lo: top, hi: top + 9 }, { at: (from + to) / 2, w: to - from, lo: y - 9, hi: y + D + 0.07 }] }); mark(cracks, l.pick(["crackA", "crackB", "crackC"]), u + l(-0.8, 0.8), v + 0.3, { wide: l(0.9, 1.6), tint: 0x3a3028, strength: 0.75, out: 0.0125, gaps: [...gaps, { at: from - 5, w: 10, lo: y - 9, hi: y + 9 }, { at: to + 5, w: 10, lo: y - 9, hi: y + 9 }, { at: u, w: 9, lo: top, hi: top + 9 }] }); }
}
/** Every wall of a room inside a house. `inner` lists the doors in the walls between rooms, by side. */
export function walls(k: Kit, b: Built, [x0, x1, z0, z1]: Rect, y: number, high: number, look: Look, inner: Partial<Record<Dir, number[]>> = {}, calm: Partial<Record<Dir, V2[]>> = {}) {
  for (const out of ["x-", "x+", "z-", "z+"] as const) { const side = opposite(out), at = { "x-": x0, "x+": x1, "z-": z0, "z+": z1 }[out], [from, to] = out[0] === "x" ? [z0, z1] : [x0, x1], own = inner[out];
    const gaps: Gap[] = own ? own.map((d) => ({ at: d, w: 1.5, lo: y, hi: y + 2.33 })) : b.fronts.filter((f) => f.face.side === out).flatMap((f) => f.gaps.map((g) => ({ ...g, w: g.w + 0.1 }))).filter((g) => g.hi > y && g.lo < y + high); papered({ face: { k, side, at }, from: from + 0.01, to: to - 0.01, gaps, calm: calm[out] }, y, high, look); }
}
/** What's left on a wall the weather gets at: the seams of its paper, paler where pictures were, one that stayed up, and brick where the plaster went. */
export function hung(w: Wall, y: number, top: number, plain: boolean, paper: Paint) {
  const { face: f, from, to, gaps } = w, L = to - from; if (L < 1.2) return; const l = luck(spot(f, from, y, 0), 33), hits = (a: number, b: number, lo: number, hi: number) => gaps.some((g) => g.at + g.w / 2 + 0.1 > a && g.at - g.w / 2 - 0.1 < b && g.hi > lo && g.lo < hi);
  const frame: Gap[] = [...gaps, { at: from - 5, w: 10, lo: y - 9, hi: y + 9 }, { at: to + 5, w: 10, lo: y - 9, hi: y + 9 }, { at: (from + to) / 2, w: L, lo: top, hi: top + 9 }, { at: (from + to) / 2, w: L, lo: y - 9, hi: y + 0.16 }];
  if (!plain) { for (const [a, b] of free(from, to, gaps, top - 0.45, top - 0.35, 0.02)) batten(f, a, b, top - 0.42, 0.05, 0.03, 0xe0d0b8); for (let u = from + 0.53; u < to; u += 0.53) l.one(6); /* a roll for every length of paper, so what hangs below stays where it was */ }
  const up: V2[] = []; for (let i = 0, n = Math.round(L / 2.4); i < n; i++) { const u = l(from + 0.6, to - 0.6), v = y + l(1.45, 1.8), W = l(0.42, 0.7), hi = W * l(0.7, 1.3); if (hits(u - W / 2, u + W / 2, v - hi / 2, v + hi / 2) || up.some(([a, b]) => u + W / 2 > a - 0.04 && u - W / 2 < b + 0.04)) continue; up.push([u - W / 2, u + W / 2]); const right = f.side === "z+" || f.side === "x-", [p, q] = right ? [u - W / 2, u + W / 2] : [u + W / 2, u - W / 2]; if (l.one(2) && !plain) { const tilt = l(-0.06, 0.06); put(f, "wood", u, v - hi / 2, W, hi, 0.025, near(l, 0xa87848)); const inset = 0.05; flat(f.k, "paint", [spot(f, p + Math.sign(q - p) * inset, v - hi / 2 + inset, 0.027), spot(f, q - Math.sign(q - p) * inset, v - hi / 2 + inset, 0.027), spot(f, q - Math.sign(q - p) * inset, v - 0.02 + tilt, 0.027), spot(f, p + Math.sign(q - p) * inset, v + 0.03 - tilt, 0.027)], l.pick([0x5a7a48, 0x4a6a80, 0x8a6a48, 0x7a4a3a]), false); flat(f.k, "paint", [spot(f, p + Math.sign(q - p) * inset, v + 0.03 - tilt, 0.027), spot(f, q - Math.sign(q - p) * inset, v - 0.02 + tilt, 0.027), spot(f, q - Math.sign(q - p) * inset, v + hi / 2 - inset, 0.027), spot(f, p + Math.sign(q - p) * inset, v + hi / 2 - inset, 0.027)], l.pick([0xb8ccd4, 0xe0c8a0, 0xd8d0bc]), false); } else flat(f.k, "paint", [spot(f, p, v - hi / 2, 0.0055), spot(f, q, v - hi / 2, 0.0055), spot(f, q, v + hi / 2, 0.0055), spot(f, p, v + hi / 2, 0.0055)], 0xd8ccb0, false); }
  for (let i = 0, n = Math.max(1, Math.round(L / 3.2)); i < n; i++) { const u = l(from + 0.5, to - 0.5), v = l(y + 0.8, top - 0.3); mark(f, l.pick(["flakeA", "flakeB", "flakeC"]), u, v, { wide: l(0.9, 2.1), flip: l.one(2), out: 0.007, gaps: frame }); mark(f, l.pick(["crackA", "crackB", "crackD"]), u + l(-0.6, 0.6), v + 0.2, { wide: l(1.0, 1.9), tint: 0x2a2018, strength: 0.7, out: 0.0085, gaps: frame }); }
  damp(f, paper, free(from, to, gaps, y + 0.14, y + 0.84, 0.02), y + 0.16, y + 0.8, 0.5, 1, l(0, 60)); damp(f, paper, free(from, to, gaps, top - 0.9, top, 0.02), top - 0.9, top - 0.002, 1, 0.55, l(0, 60));
}
/** Boards up the side of a stair, over what it was made of, with a door to the cupboard under it. `a` is the foot, `b` the head, along z or x. */
export function boxed(g: Kit, side: Dir, at: number, a: number, b: number, y: number, rise: number, tint: number, painted?: number) {
  const f: Face = { k: g, side, at }, up = rise - 0.2, right = f.side === "z+" || f.side === "x-", n = Math.round(Math.abs(b - a) / 0.42), l = luck(spot(f, a, y, 0), 8), H = (t: number) => Math.max(0, up * t - 0.12);
  for (let i = 0; i < n; i++) { const p = mix(a, b, i / n), q = mix(a, b, (i + 1) / n), h0 = H(i / n), h1 = H((i + 1) / n), pts: V3[] = [spot(f, p, y, 0.012), spot(f, q, y, 0.012), spot(f, q, y + h1, 0.012), spot(f, p, y + h0, 0.012)]; if (h1 < 0.05) continue; flat(g, painted === undefined ? "wood" : "paint", (q > p) === right ? pts : [...pts].reverse(), near(l, painted ?? tint, 0.07), false); if (i) put(f, painted === undefined ? "wood" : "paint", p, y, 0.035, h0, 0.03, near(l, painted === undefined ? tint : TRIM, 0.1)); }
  const u = mix(a, b, 0.82), c = Math.min(1.75, H(0.68)); put(f, "wood", u, y + 0.08, 0.78, c, 0.05, near(l, tint, 0.12)); for (const v of [0.35, c - 0.2]) put(f, "wood", u, y + v, 0.7, 0.1, 0.07, near(l, tint, 0.1)); const h = spot(f, u + (b > a ? -0.3 : 0.3), y + c * 0.55, 0.07); lathe(g, "paint", h, [[0.02, -0.02], [0.03, 0], [0.02, 0.02], [0, 0.02]], { seg: 7, tint: 0xb89048 });
}
/** Mats to the stairs, trodden down the middle. */
export function runner(g: Kit, line: readonly V2[], y: number, wide: number, tint: number) {
  for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i]!, line[i + 1]!], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / L, nz = -(b[0] - a[0]) / L, n = Math.max(2, Math.round(L / 0.8)), c = rgb(tint); for (const [lo, hi, hex, up] of [[-1, 1, 0xc8a050, 0.022], [-0.86, 0.86, tint, 0.028]] as const) { const base = hex === tint ? c : rgb(hex), P = [lo, 0, hi].map((s) => Array.from({ length: n + 1 }, (_, j): V3 => [mix(a[0], b[0], j / n) + (nx * wide * s) / 2, y + up + i * 0.002, mix(a[1], b[1], j / n) + (nz * wide * s) / 2])); skin(g, "cloth", P, { solid: false, soup: false, flip: true, tint: (p, j) => { const v = (p === 1 ? 0.6 : 0.95) * (0.85 + 0.3 * noise(j * 1.7, p + i * 5)); return [base[0] * v, base[1] * v, base[2] * v]; } }); } }
}

/** A counter people stand behind: `a` to `b` along z, its front toward `dir`. Solid. A bank's has painted panels and a marble top, which cost less to draw than boards when they fill the screen. */
function desk(k: Kit, x: number, a: number, b: number, y: number, dir: 1 | -1, front: number, top: number, bank?: number) {
  const m = (a + b) / 2, L = b - a; if (bank !== undefined) seen(k, (g) => { g.box("paint", x, y, m, 0.62, 1.02, L, { bevel: 0, tint: bank }); g.box("marbleRaw", x, y + 1.02, m, 0.78, 0.06, L + 0.12, { bevel: 0.015, tint: 0xf4ece0 }); });
  (bank === undefined ? extra : felt)(k, (g) => { g.box("wood", x, y, m, 0.62, 1.02, L, { bevel: 0, tint: front }); g.box("wood", x, y + 1.02, m, 0.78, 0.06, L + 0.12, { bevel: 0.015, tint: top }); });
  seen(k, (g) => { const l = luck([x, y, m], 3), trim = bank === undefined ? "wood" : "paint", rail = bank === undefined ? top : TRIM; for (const s of [1, -1] as const) { const f: Face = { k: g, side: s * dir > 0 ? "x+" : "x-", at: x + s * dir * 0.31 }, n = Math.round(L / 0.8); put(f, trim, m, y, L, 0.12, 0.03, near(l, bank === undefined ? front : TRIM, 0.1)); put(f, trim, m, y + 0.92, L, 0.08, 0.03, near(l, rail)); for (let i = 0; i <= n; i++) put(f, trim, mix(a + 0.04, b - 0.04, i / n), y + 0.12, 0.08, 0.8, 0.025, near(l, rail)); if (s < 0) for (let i = 0; i < n; i++) { const c = mix(a, b, (i + 0.5) / n); put(f, "wood", c, y + 0.66, 0.6, 0.2, 0.02 + (l.one(3) ? 0.14 : 0), near(l, 0xb88858)); } else if (bank === undefined) strip(f, "grime", a, b, y, 0.5, { tint: 0x1c140c, strength: 0.6, out: 0.032 }); } });
}
const papers = (g: Kit, l: Luck, p: V3, n: number, spread: number) => { for (let i = 0; i < n; i++) { const a = l(0, 6), c = Math.cos(a), s = Math.sin(a), u = p[0] + l(-spread, spread) * 0.4, v = p[2] + l(-spread, spread); scrap(g, ([[-0.1, -0.14], [-0.1, 0.14], [0.1, 0.14], [0.1, -0.14]] as V2[]).map(([q, r]): V3 => [u + q * c - r * s, p[1] + 0.003 + i * 0.002, v + q * s + r * c]), near(l, l.pick([0xf0e8d4, 0xe8dcb8, 0xd8e0dc]))); } };

/** The hotel's front desk, with its keys, its bell, and whoever was meant to be on it. `x0` is the wall the keys hang on. */
function reception(k: Kit, x0: number, z0: number, y: number, south: boolean) {
  const x = x0 + 2.6, a = z0 + 1.1, b = z0 + 4.1, T = y + 1.08; desk(k, x, a, b, y, 1, 0x8a5a3c, 0xb07848);
  seen(k, (g) => { const l = luck([x, y, a], 5), f: Face = { k: g, side: "x+", at: x0 }, m = a + 1.4; put(f, "wood", m, y + 1.05, 2.1, 1.15, 0.05, 0x7a4c34); for (const v of [1.05, 2.14]) put(f, "wood", m, y + v, 2.2, 0.06, 0.09, 0xa87048); words(f, "KEYS", m, y + 2.33, 0.13, 0x5a3024, 0.02);
    for (let i = 0; i < 24; i++) { const u = m - 0.92 + (i % 8) * 0.263, v = y + 1.98 - Math.floor(i / 8) * 0.33; put(f, "paint", u, v, 0.02, 0.02, 0.04, 0xc8a050, 0.05); if (l.one(4)) continue; put(f, "paint", u, v - 0.13, 0.035, 0.12, 0.012, 0xc8a050, 0.075); put(f, "wood", u, v - 0.2, 0.06, 0.09, 0.02, near(l, 0xa83a30), 0.07); }
    // a bell nobody answers, the book, and tea gone cold
    lathe(g, "paint", [x + 0.12, T, a + 0.7], [[0.07, 0], [0.07, 0.012], [0.058, 0.03], [0.03, 0.062], [0.01, 0.068], [0.01, 0.085], [0, 0.088]], { seg: 11, tint: 0xd8b458 }); for (const s of [-1, 1]) g.box("limewash", x, T, a + 1.5 + s * 0.155, 0.4, 0.035, 0.3, { solid: false, bevel: 0, tint: 0xf0e6cc, pitch: s * -0.06 }); g.box("wood", x, T - 0.004, a + 1.5, 0.44, 0.016, 0.64, { solid: false, bevel: 0, tint: 0x5a2c24 }); mug(g, [x - 0.18, T, a + 2.1], l); posy(g, [x + 0.18, T, b - 0.35], l, 6); papers(g, l, [x, T, a + 2.45], 4, 0.25); cat(g, [x - 0.05, T, b - 0.75], 0.6, l);
    framed({ k: g, side: "x+", at: x0 }, l, a + 3.3, y + 1.25, 0.5, 0.72, south ? "dancing" : "pigeons", 0x7a5038); });
}
/** Tellers behind brass, a door in the wall that weighs more than the wall, and what was dropped on the way out of it. */
function tellers(k: Kit, x: number, x1: number, y: number, south: boolean) {
  const a = 10.7, b = 15.9, T = y + 1.08; desk(k, x, a, b, y, -1, south ? 0x7a5038 : 0x8a6244, 0xa87048, south ? COAT[0] : COAT[1]);
  seen(k, (g) => { const l = luck([x, y, a], 7), B = 0xc09a50, brass = paint("paint", B);
    for (let i = 0; i <= 3; i++) { const z = mix(a + 0.1, b - 0.1, i / 3); g.box("wood", x, T, z, 0.09, 0.92, 0.09, { solid: false, bevel: 0, tint: 0xa87048 }); lathe(g, "paint", [x, T + 0.92, z], [[0.04, 0], [0.055, 0.03], [0.04, 0.08], [0, 0.1]], { seg: 7, tint: B }); } g.box("wood", x, T + 0.84, (a + b) / 2, 0.07, 0.07, b - a - 0.2, { solid: false, bevel: 0, tint: 0xa87048 });
    for (let i = 0; i < 3; i++) { const p = mix(a + 0.1, b - 0.1, i / 3), q = mix(a + 0.1, b - 0.1, (i + 1) / 3), m = (p + q) / 2; for (let j = 1; j < 14; j++) { const z = mix(p, q, j / 14), hole = Math.abs(z - m) < 0.27; if (i === 1 && j > 8 && j < 11) continue; pole(g, brass, [x, T + (hole ? 0.34 : 0), z], [x, T + 0.84, z], 0.009, false, 4); } pole(g, brass, [x, T + 0.34, m - 0.28], [x, T + 0.34, m + 0.28], 0.012, false, 5); for (const s of [-1, 1] as const) { const f: Face = { k: g, side: s < 0 ? "x-" : "x+", at: x + s * 0.03 }; put(f, "paint", m, T + 0.68, 0.62, 0.15, 0.015, 0x2a3c38); words(f, ["CLOSED", "NEXT", south ? "LOANS" : "PARCELS"][i]!, m, T + 0.755, 0.08, 0xf0e0b0, 0.018); } papers(g, l, [x, T, m], 3, 0.3); lathe(g, "wood", [x + 0.2, T, m + 0.42], [[0.03, 0], [0.032, 0.03], [0.012, 0.045], [0.02, 0.09], [0, 0.1]], { seg: 7, tint: 0x8a4a34 }); }
    const f: Face = { k: g, side: "x-", at: x1 };
    if (south) { // the vault
      const c = 13.2, v = y + 1.18, disc = (r: number, d0: number, d: number, t: number, seg = 24) => lathe(g, "paint", [x1 - d0, v, c], [[r, 0], [r, d], [0, d]], { seg, roll: Math.PI / 2, tint: t }); put(f, "plating", c, y, 2.7, 2.42, 0.06, 0xb0aca4); disc(1.08, 0.04, 0.1, 0x6a6c6e); disc(0.96, 0.13, 0.1, 0x9a9c9c); disc(0.5, 0.22, 0.04, 0x74787a); for (let i = 0; i < 12; i++) { const t = (i / 12) * 6.283; lathe(g, "paint", [x1 - 0.22, v + Math.sin(t) * 0.8, c + Math.cos(t) * 0.8], [[0.05, 0], [0.045, 0.04], [0, 0.045]], { seg: 6, roll: Math.PI / 2, tint: B }); } for (let i = 0; i < 3; i++) { const t = (i / 3) * Math.PI + 0.3; pole(g, brass, [x1 - 0.36, v + Math.sin(t) * 0.36, c + Math.cos(t) * 0.36], [x1 - 0.36, v - Math.sin(t) * 0.36, c - Math.cos(t) * 0.36], 0.02, false, 6); } limb(g, "paint", Array.from({ length: 15 }, (_, i): V3 => { const t = (i / 14) * 6.283; return [x1 - 0.36, v + Math.sin(t) * 0.33, c + Math.cos(t) * 0.33]; }), () => 0.018, 5, { solid: false, soup: false, tint: B }); words({ k: g, side: "x-", at: x1 - 0.06 }, "STAFF ONLY", c, y + 2.33, 0.1, 0x3a3a38);
      for (let i = 0; i < 40; i++) { const p: V3 = [l(x + 1, x1 - 0.5), y, l(11.4, 15.4)], t = l(0, 6), u = Math.cos(t), w = Math.sin(t); if (i % 3) lathe(g, "paint", [p[0], y + 0.012, p[2]], [[0.018, 0], [0.018, 0.004], [0, 0.004]], { seg: 6, tint: l.pick([B, 0xc8c8c0]) }); else scrap(g, ([[-0.075, -0.035], [-0.075, 0.035], [0.075, 0.035], [0.075, -0.035]] as V2[]).map(([q, r]): V3 => [p[0] + q * u - r * w, y + 0.015 + i * 0.0002, p[2] + q * w + r * u]), near(l, 0xa8c098)); } }
    else { // the sorting office
      put(f, "wood", 13.2, y + 0.7, 3.6, 1.62, 0.03, 0x6a4430); for (let i = 0; i <= 9; i++) put(f, "wood", 11.4 + i * 0.4, y + 0.7, 0.025, 1.62, 0.24, near(l, 0xa87850)); for (let j = 0; j <= 5; j++) put(f, "wood", 13.2, y + 0.7 + j * 0.32, 3.62, 0.025, 0.25, near(l, 0xa87850)); for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) if (!l.one(3)) put(f, "limewash", 11.6 + i * 0.4 + l(-0.06, 0.06), y + 0.725 + j * 0.32, l(0.16, 0.28), l(0.03, 0.17), l(0.12, 0.2), near(l, l.pick([0xf0e8d4, 0xe0d0a8, 0xc8d8dc]))); words(f, "SORTED  -  NEARLY", 13.2, y + 2.46, 0.12, 0x5a3024);
      for (let i = 0; i < 9; i++) { const s = l(0.2, 0.42), h = l(0.14, 0.34), p: V3 = [l(x + 0.7, x + 1.3), y, 11.2 + i * 0.5], yaw = l(-0.4, 0.4); g.box("woodLight", p[0], y, p[2], s, h, s * l(0.7, 1.1), { solid: false, bevel: 0, tint: near(l, 0xd8b080, 0.12), yaw }); g.box("cloth", p[0], y + 0.001, p[2], s + 0.006, h + 0.003, 0.012, { solid: false, bevel: 0, tint: 0x8a6a40, yaw }); } } });
}
/** A mattress against a window, sagging, ticking stripes and all. */
function mattress(g: Kit, p: V3, side: Dir, lean = 0.22) {
  const [ox, oz] = step(side), n = 6, m = 5, W = 1.0, H = 1.9, at = (u: number, v: number, d: number): V3 => { const h = v * H * Math.cos(lean), o = -v * H * Math.sin(lean) + d + 0.55; return oz ? [p[0] + u * W * sign(side) * 0.5, p[1] + h, p[2] + oz * o] : [p[0] + ox * o, p[1] + h, p[2] - u * W * sign(side) * 0.5]; };
  for (const face of [1, -1]) { const P = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j): V3 => { const u = (i / n) * 2 - 1, v = j / m; return at(u * face, v, face * (0.075 + 0.03 * noise(i * 0.9 + 3, j * 0.9)) - 0.12 * Math.sin(v * 3.1)); })), a = rgb(0xe8dcc4), b = rgb(0x8a98b0); skin(g, "cloth", P, { solid: false, soup: false, tint: (i) => { const v = 0.8 + 0.3 * noise(i * 2, 4), c = i % 2 ? a : b; return [c[0] * v, c[1] * v, c[2] * v]; } }); if (face > 0) for (const e of [-1, 1]) { const Q = [face, -face].map((s) => Array.from({ length: m + 1 }, (_, j): V3 => at(e, j / m, s * 0.09 - 0.12 * Math.sin((j / m) * 3.1)))); skin(g, "cloth", e > 0 ? Q : [...Q].reverse(), { solid: false, soup: false, tint: 0xd8ccb4 }); } }
}

const GREEN: Look = { dado: 0x98b898, rail: 0x8a5c40, paper: 0xf0e0b8, line: 0xb8a060, torn: 0.3 }, ROSE: Look = { dado: 0xd8c8a8, rail: 0xb89468, paper: 0xe8c0b0, line: 0xb87868, torn: 0.34 }, BLUE: Look = { dado: 0x90acc0, rail: 0xa88860, paper: 0xc8d4d0, line: 0x7a98a0, torn: 0.34 }, DUST: Look = { dado: 0xa89c88, rail: 0x7a6450, paper: 0xd8d0b8, line: 0xa09880, torn: 0.62 };
/** The hotel, floor by floor: its lobby, its rooms, and the top that nobody's been up to since the roof started letting in. */
export function hotel(k: Kit, b: Built, south: boolean) {
  const [X0, X1, Z0, Z1] = [-32 + 0.38, -10 - 0.38, 9.38, 20.62], H = 3.4 - 0.26, [y0, y1, y2] = b.y as [number, number, number], lobby: Rect = [X0, -17.47, Z0, Z1], bar: Rect = [-17.33, X1, Z0, Z1];
  reception(k, X0, Z0, y0, south); extra(k, (g) => { for (const [id, x, z, yaw] of [["bed", -26.8, 20.6, Math.PI], ["bed", -23.6, 20.6, Math.PI], ["wardrobe", -25.2, 13.4, 0], ["bookcase", -25.2, 13.38, Math.PI], ["wardrobe", -17.8, 16.2, Math.PI / 2], ["cabinet", -17.8, 14.6, -Math.PI / 2]] as const) item(g, id, x, y2, z, yaw); const n = g.props.length; item(g, "crates", -12.6, y2, 20.4, Math.PI); seen(g, (d) => { for (const p of g.props.splice(n)) box(d, p); }); });
  seen(k, (g) => {
    const l = luck([X0, y0, Z0], south ? 1 : 2); walls(g, b, lobby, y0, H, south ? GREEN : ROSE, { "x+": [12.6] }, { "x-": [[10.4, 14.4]] }); walls(g, b, bar, y0, H, south ? GREEN : ROSE, { "x-": [12.6] });
    walls(g, b, [X0, -24.67, Z0, Z1], y1, H, south ? ROSE : BLUE, { "x+": [16] }); walls(g, b, [-24.53, -17.47, Z0, Z1], y1, H, south ? BLUE : GREEN, { "x-": [16], "x+": [16] }); walls(g, b, [-17.33, X1, Z0, Z1], y1, H, south ? ROSE : BLUE, { "x-": [16] }); walls(g, b, [X0, X1, Z0, Z1], y2, H, DUST);
    boxed(g, "x+", X0 + 1.37, 19.6, 14.77, y0, 3.4, 0x8a5c40); runner(g, [[-21, 9.5], [-21, 20.4]], y0, 1.5, 0x8a2f34); runner(g, [[-21, 19.8], [-29.9, 19.8]], y0 + 0.012, 1.2, 0x8a2f34);
    for (const [x, z, s] of [[-27, 9.36, "z+"], [-14, 20.64, "z-"], [-14, 9.36, "z+"], [-10.36, 12.6, "x-"]] as const) mattress(g, [x, y2, z], s); strewn(g, Array.from({ length: 34 }, (): V2 => [l(X0 + 0.5, X1 - 0.5), l(Z0 + 0.5, Z1 - 0.5)]), () => y2 + 0.012, [paint("limewash", 0xd8d0b8)]); strewn(g, Array.from({ length: 14 }, (): V2 => [l(-23, -17.8), l(Z0 + 0.4, 12)]), () => y1 + 0.012, [paint("limewash", 0xd8d0b8)]);
    for (const [u, id] of [[-29.4, "orbit"], [-19.4, "sardine"]] as const) poster({ k: g, side: "z+", at: Z0 }, id, u, y1 + 1.85, 0.16, 0.03); for (let i = 0; i < 5; i++) bottle(g, [l(-23, -20), y2, l(17, 19.5)], l, l.one(2)); });
}
/** A typewriter, its keys toward +z, with a letter somebody never got to the end of. */
function typewriter(g: Kit, at: V3, yaw: number, l: Luck) {
  const { put } = turned(at, yaw), quad = (s: "paint" | "enamel" | "zinc", q: V3[], tint: number) => flat(g, s, q.map(put), tint, false), body = near(l, l.pick([0x23282a, 0x2c4038, 0x5a2a24, 0x3a4450]), 0.08), W = 0.16;
  // the case: a skirt, a slope for the keys, and a hood the type comes up through
  const side: V2[] = [[0.17, 0.015], [0.17, 0.045], [0.02, 0.085], [-0.01, 0.135], [-0.13, 0.135], [-0.16, 0.08], [-0.16, 0.015]];
  for (let i = 0; i + 1 < side.length; i++) { const [a, b] = [side[i]!, side[i + 1]!]; quad("enamel", [[-W, a[1], a[0]], [W, a[1], a[0]], [W, b[1], b[0]], [-W, b[1], b[0]]], body); }
  for (const e of [1, -1]) for (const [p, q, r, t] of [[0, 1, 2, 6], [2, 3, 4, 5], [2, 5, 6, 6]] as const) { const c = [p, q, r, t].map((i): V3 => [e * W, side[i]![1], side[i]![0]]); quad("enamel", e > 0 ? c : [c[1]!, c[0]!, c[3]!, c[2]!], body); }
  quad("paint", [[-0.06, 0.1, 0.012], [0.06, 0.1, 0.012], [0.05, 0.128, -0.004], [-0.05, 0.128, -0.004]], 0xc8a850);
  // four rows of keys, and a bar for the gaps
  for (let r = 0; r < 4; r++) for (let i = 0; i < 10; i++) { const x = (i - 4.5) * 0.027 + (r % 2 ? 0.007 : 0), z = 0.142 - r * 0.028, y = 0.064 + r * 0.0085, h = 0.0098; quad("paint", [[x - h, y, z + h], [x + h, y, z + h], [x + h, y + 0.003, z - h], [x - h, y + 0.003, z - h]], 0xe8e0cc); }
  quad("paint", [[-0.08, 0.056, 0.168], [0.08, 0.056, 0.168], [0.08, 0.06, 0.154], [-0.08, 0.06, 0.154]], 0x1a1a1c);
  // the carriage, stopped wherever the line did, with its lever and the page
  const u = l(-0.05, 0.05), rod = (x0: number, x1: number, y: number, z: number, r: number, tint: number, s: "paint" | "zinc") => limb(g, s, [put([x0, y, z]), put([x1, y, z])], () => r, 8, { solid: false, soup: false, tint }); rod(u - 0.19, u + 0.19, 0.158, -0.08, 0.021, 0x1c1c1e, "paint"); for (const e of [-1, 1]) { const k = u + e * 0.19; rod(Math.min(k, k + e * 0.022), Math.max(k, k + e * 0.022), 0.158, -0.08, 0.027, 0x2a2a2c, "paint"); quad("zinc", e > 0 ? [[k - 0.012, 0.135, -0.056], [k, 0.135, -0.056], [k, 0.185, -0.066], [k - 0.012, 0.185, -0.066]] : [[k, 0.135, -0.056], [k + 0.012, 0.135, -0.056], [k + 0.012, 0.185, -0.066], [k, 0.185, -0.066]], 0xc8ccd0); }
  rod(u - 0.25, u - 0.2, 0.172, -0.045, 0.004, 0xd0d4d8, "zinc"); const page = l(0.08, 0.17), white = near(l, 0xf0e8d4, 0.04); scrap(g, ([[-0.09, 0.16, -0.055], [0.09, 0.16, -0.055], [0.09, 0.18 + page, -0.1], [-0.09, 0.18 + page, -0.1]] as V3[]).map(([x, y, z]) => put([x + u, y, z])), white);
  for (let i = 0; i < 4; i++) { const y = 0.19 + i * 0.018; if (y > 0.16 + page) break; const z = -0.0535 - ((y - 0.16) / (0.02 + page)) * 0.045 + 0.0025; quad("paint", [[u - 0.07, y, z], [u + (i ? 0.07 : l(-0.03, 0.05)), y, z], [u + (i ? 0.07 : 0), y + 0.004, z], [u - 0.07, y + 0.004, z]], 0x5a5450); }
}
/** An electric cooker, its door toward +z. The scan of one takes twenty draws, a knob at a time. */
function cooker(g: Kit, at: V3, yaw: number, l: Luck) {
  const { put, way } = turned(at, yaw), white = near(l, 0xf6f4f2, 0.03), dark = 0x0c0c0d, slab = (x: number, y: number, z: number, w: number, h: number, d: number, tint: number, bevel = 0.012) => g.box("paint", ...put([x, y, z]), w, h, d, { yaw, solid: false, bevel, tint }), quad = (s: "paint" | "enamel", x: number, y: number, w: number, h: number, z: number, tint: number) => flat(g, s, ([[-w / 2, 0], [w / 2, 0], [w / 2, h], [-w / 2, h]] as V2[]).map(([u, v]) => put([x + u, y + v, z])), tint, false), rod = (a: V3, b: V3, r: number, tint: number, seg = 8) => limb(g, "paint", [put(a), put(b)], () => r, seg, { solid: false, soup: false, tint });
  const disc = (n: V3, spotOn: (u: number, v: number) => V3, r: number, seg: number, tint: number) => { const ring = Array.from({ length: seg }, (_, i): V2 => [Math.cos((i / seg) * Math.PI * 2) * r, Math.sin((i / seg) * Math.PI * 2) * r]); g.poly("paint", ring.map(([u, v]) => spotOn(u, v)), n, ring, tint, false, false); };
  slab(0, 0.05, -0.005, 0.5, 0.805, 0.57, white); slab(0, 0, -0.02, 0.47, 0.06, 0.53, near(l, 0x8a8478)); slab(0, 0.855, -0.285, 0.5, 0.035, 0.03, white, 0.006);
  // drawer, door and its window, with a rail across each
  slab(0, 0.075, 0.285, 0.485, 0.17, 0.02, white, 0.006); slab(0, 0.265, 0.287, 0.485, 0.4, 0.024, white, 0.008); quad("enamel", 0, 0.32, 0.36, 0.21, 0.303, 0x141416); quad("paint", 0, 0.045, 0.485, 0.004, 0.2805, 0x6a645a);
  for (const [y, z] of [[0.225, 0.325], [0.625, 0.332]] as const) { rod([-0.21, y, z], [0.21, y, z], 0.0105, white); for (const e of [-1, 1]) rod([e * 0.195, y, 0.29], [e * 0.195, y, z], 0.009, white, 6); }
  // knobs, two little lamps, and four plates on top
  for (let i = 0; i < 6; i++) { const x = -0.12 + i * 0.062, y = 0.765, a = l(-1.2, 1.2), c = Math.cos(a) * 0.016, s = Math.sin(a) * 0.016; rod([x, y, 0.278], [x, y, 0.302], 0.0195, 0x2a2826, 10); disc(way([0, 0, 1]), (u, v) => put([x + u, y + v, 0.302]), 0.0195, 10, 0x2a2826); flat(g, "paint", ([[-c - s * 0.25, -s + c * 0.25], [-c + s * 0.25, -s - c * 0.25], [c + s * 0.25, s - c * 0.25], [c - s * 0.25, s + c * 0.25]] as V2[]).map(([u, v]) => put([x + u, y + v, 0.3035])), 0xc8c0b0, false); }
  quad("paint", -0.2, 0.775, 0.032, 0.014, 0.2812, 0xd08a30); quad("paint", -0.2, 0.75, 0.032, 0.014, 0.2812, 0xa02a20);
  for (const [x, z, r] of [[-0.115, 0.13, 0.092], [0.12, 0.14, 0.07], [-0.115, -0.13, 0.07], [0.12, -0.12, 0.092]] as const) for (const [q, y, tint] of [[r, 0.8565, dark], [r * 0.42, 0.858, 0x1c1a19]] as const) disc(way([0, 1, 0]), (u, v) => put([x + u, y, z - v]), q, 16, tint);
}
/** Two scans that cost more to draw than the rooms they're in, made again out of a few boxes each: nobody here ever got a computer, and the cooker is much the same cooker. What stops you or a bullet is left as it was. */
export function plainer(k: Kit) {
  const made = { classic_laptop: typewriter, electric_stove: cooker }, own = k.props.filter((p) => p.id in made); k.props = k.props.filter((p) => !own.includes(p));
  seen(k, (g) => { for (const p of own) made[p.id as keyof typeof made](g, p.pos, p.yaw, luck(p.pos, 40)); });
}
/** The bank, or the post office: a hall with a counter across it, and rooms over the top. */
export function bank(k: Kit, b: Built, south: boolean) {
  const [X0, X1, Z0, Z1] = [10.36, 29.64, 9.36, 20.64], H = 4 - 0.26, [y0, y1] = b.y as [number, number], coat = south ? COAT[0] : COAT[1]; tellers(k, 24.4, X1, y0, south);
  const hall: Look = south ? { dado: 0x6a4a38, rail: 0xa87048, paper: 0xe8d4a8, line: 0xb08a50, torn: 0.26, painted: coat } : { dado: 0x90b0a0, rail: 0x8a6448, paper: 0xe8dcc0, line: 0x8aa088, torn: 0.36, painted: coat };
  seen(k, (g) => { const l = luck([X0, y0, Z0], south ? 1 : 2); walls(g, b, [X0, 16.53, Z0, Z1], y0, H, hall, { "x+": [14] }); walls(g, b, [16.67, X1, Z0, Z1], y0, H, hall, { "x-": [14] }, { "x+": [[11.2, 15.2]], "x-": [[10.3, 12.5], [15.9, 19.4]] }); walls(g, b, [X0, 18.33, Z0, Z1], y1, H, south ? ROSE : BLUE, { "x+": [16] }); walls(g, b, [18.47, X1, Z0, Z1], y1, H, south ? BLUE : ROSE, { "x-": [16] }, { "x+": [[15.1, 16.9]] }); boxed(g, "z-", Z1 - 1.37, 28.9, 23.22, y0, 4, 0x7a5038, coat);
    // somewhere to queue, and somewhere to fill the form in
    runner(g, [[20, 9.5], [20, 20.4]], y0, 1.5, south ? 0x2f5a48 : 0x8a2f34); for (const z of [11.6, 13.4, 15.2]) lathe(g, "paint", [22.6, y0, z], [[0.16, 0], [0.15, 0.03], [0.025, 0.05], [0.025, 0.92], [0.045, 0.95], [0, 1]], { seg: 9, tint: 0xc09a50 }); for (const z of [11.6, 13.4]) limb(g, "cloth", [0, 0.25, 0.5, 0.75, 1].map((t): V3 => [22.6, y0 + 0.9 - 0.25 * (1 - (2 * t - 1) ** 2), mix(z, z + 1.8, t)]), () => 0.022, 5, { solid: false, soup: false, tint: 0x8a2a30 });
    papers(g, l, [21.8, y0 + 0.012, 14], 9, 2.6); strewn(g, Array.from({ length: 16 }, (): V2 => [l(17.2, 24), l(9.8, 18.6)]), () => y0 + 0.012, [paint("limewash", 0xe8d4a8)]); const f: Face = { k: g, side: "x+", at: 16.67 }; framed(f, l, 10.8, y0 + 1.3, 0.62, 0.9, "nobody", 0x7a5038); framed(f, l, 12, y0 + 1.3, 0.55, 0.8, "slipper", 0x7a5038); words(f, south ? "SAVE SOMETHING" : "LETTERS", 18, y0 + 2.6, 0.2, 0x8a5a30, 0.02); });
}
