import type { Kit } from "../../kit";
import { blend, luck, near, turned } from "../../parts/hand";
import { mix, rgb, skin, type V2, type V3 } from "../../parts/mesh";
import { write } from "../../parts/odds";
import { TAU, barber, dim, ring, round, rosette, wrap } from "./bends";
import { globe } from "./toys";
import { flat, lathe, tube } from "./quick";

/** What the helter-skelter looks like, about its own middle. `helter` in rides.ts says what's solid, and each of these stands in for one piece of that. */
const GOLD = 0xe0a63c, RED = 0xc23a30, CREAM = 0xf4e8cc, NAVY = 0x2f4f7c, loose = { solid: false, soup: false } as const;
/** How much of the wall stands above the deck, by angle. */
export interface Tower { r: number; T: number; lip: number; deck: number; turns: number; top: (a: number) => number; door: (a: number) => boolean; /** where the stair starts, and how often it goes round */ from: number; wind: number; hub: number }

export function tower(g: Kit, t: Tower) {
  const { r, T, deck } = t, band = deck / 6, l = luck([0, 1, 0], 81), n = 40, foot = (a: number) => (t.door(a) ? 2.5 : 0);
  barber(g, "siding", r, n, band, band * 2, [CREAM, RED], (a) => [foot(a), t.top(a)]);
  for (const a of [1.6, 4.62]) round(g, "HELTER SKELTER", a, r + 0.012, band * 2.5 + (a * band) / Math.PI, 0.62, NAVY, { climb: band / Math.PI, thick: 0.1, l, s: "siding" });
  // muddy round the foot, and nailed on a kickboard
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU, b = ((i + 1) / n) * TAU, m = (a + b) / 2; if (!t.door(m)) { const f = (r0: number, y0: number, r1: number, y1: number, s: "paint" | "enamel", tint: number) => g.poly(s, [ring(b, r0, y0), ring(a, r0, y0), ring(a, r1, y1), ring(b, r1, y1)], [b, a, a, b].map((q) => ring(q, 1, 0)), [[-b * r, y0], [-a * r, y0], [-a * r, y1], [-b * r, y1]], tint, false, false); f(r + 0.025, 0, r + 0.025, 0.2, "paint", blend(NAVY, 0x3a2c24, 0.45)); f(r + 0.025, 0.2, r, 0.215, "paint", NAVY); }
    // inside: boards the smoke has been at, and a painted dado that goes up with the stair
    const y = (q: number, turn: number) => ((q - t.from) / (t.wind * TAU) + turn / t.wind) * deck, lo = foot(m), hi = t.top(m), inner = (q0: V2, q1: V2, tint: number) => { const c = (v: number) => Math.min(hi, Math.max(lo, v)); if (c(q0[1]) - c(q0[0]) < 0.004 && c(q1[1]) - c(q1[0]) < 0.004) return; const R = r - T; g.poly("siding", [ring(a, R, c(q0[0])), ring(b, R, c(q1[0])), ring(b, R, c(q1[1])), ring(a, R, c(q0[1]))], [a, b, b, a].map((q) => ring(q, -1, 0)), [[a * R, c(q0[0])], [b * R, c(q1[0])], [b * R, c(q1[1])], [a * R, c(q0[1])]], tint, false, false); };
    for (let j = -1; j < 4; j++) { const s = (k: number): [V2, V2] => [[y(a, j), y(a, j) + k], [y(b, j), y(b, j) + k]], [p, q] = s(1.02), e = deck / t.wind; inner(p, q, 0x5f8a86); inner([p[1], p[0] + e], [q[1], q[0] + e], 0xe4d4b0); } }
  // a gold cap on the wall, closed off where it steps down
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU, b = ((i + 1) / n) * TAU, y = t.top((a + b) / 2); if (y > deck) { const f = (r0: number, y0: number, r1: number, y1: number, m: V3) => g.poly("enamel", [ring(a, r0, y0), ring(a, r1, y1), ring(b, r1, y1), ring(b, r0, y0)], m, [[0, 0], [0, 0.1], [0.3, 0.1], [0.3, 0]], GOLD, false, false); f(r + 0.03, y + 0.02, r - T - 0.03, y + 0.02, [0, 1, 0]); f(r + 0.03, y - 0.05, r + 0.03, y + 0.02, ring((a + b) / 2, 1, 0)); f(r - T - 0.03, y + 0.02, r - T - 0.03, y - 0.05, ring((a + b) / 2, -1, 0)); }
    const next = t.top(b + 0.05); if (Math.abs(next - y) > 0.1) { const lo = Math.min(y, next), hi = Math.max(y, next) + 0.02, f = [ring(b, r + 0.03, lo - 0.05), ring(b, r - T - 0.03, lo - 0.05), ring(b, r - T - 0.03, hi), ring(b, r + 0.03, hi)]; flat(g, "enamel", next > y ? f : f.reverse(), GOLD, false); } }
  // the post up the middle, with a word of encouragement every so often
  barber(g, "enamel", t.hub, 14, 0.5, 1, [0xf0e2c0, 0xf0e2c0, 0xb8503c], () => [0, deck + 0.95]); const y = (q: number) => (q / t.wind) * deck + 1.42; for (const [q, words] of [[0.42, "NO RUNNING"], [0.98, "HALF WAY"], [1.42, "KEEP GOING"], [1.78, "HOLD ON"]] as const) round(g, words, t.from + q * TAU, t.hub + 0.004, y(q), 0.1, 0x2a2426, { climb: deck / t.wind / TAU, l });
  lathe(g, "enamel", [0, deck + 0.95, 0], [[t.hub + 0.04, -0.03], [t.hub + 0.04, 0.03], [t.hub - 0.04, 0.05], [0, 0.05]], { seg: 14, tint: (_, j) => dim(rgb(j === 3 || j === 2 ? 0x5a4a40 : GOLD), 1) });
  // a rope to hold, on iron eyes, and boards to stand on at the bottom
  const N = 44, R = r - T - 0.07, rope = (i: number): V3 => { const q = 0.02 + (i / N) * 0.95, sag = Math.abs(Math.sin((i / 4) * Math.PI)) * 0.045; return ring(t.from + q * t.wind * TAU, R, q * deck + 0.92 - sag); }; tube(g, "cloth", Array.from({ length: N + 1 }, (_, i) => rope(i)), () => 0.02, 5, { tint: (i, j) => dim(rgb(0xc8a870), (i + j) % 2 ? 1.1 : 0.7) }); for (let i = 0; i <= N; i += 4) { const p = rope(i), a = Math.atan2(p[2], p[0]); tube(g, "enamel", [p, ring(a, r - T, p[1] + 0.03)], () => 0.014, 4, { tint: 0x3a3634 }); }
  const floor = Array.from({ length: 40 }, (_, i) => ring(-(i / 40) * TAU, r - T + 0.004, 0.018)); g.poly("woodLight", floor, [0, 1, 0], floor.map(([x, , z]): V2 => [z, x]), 0x9a8468, false, false);
  // through the wall at the door: a board underfoot, the wall's two ends boxed in, and a lining overhead
  const way = [2, 1, 0, -1, -2].map((i) => Math.PI + (i / 40) * TAU), lay = (y: number, r1: number, up: number, s: "woodLight" | "paint", tint: number) => { for (let i = 1; i < way.length; i++) { const a = way[i - 1]!, b = way[i]!, f = [ring(a, r - T, y), ring(b, r - T, y), ring(b, r1, y), ring(a, r1, y)]; if (up > 0) f.reverse(); g.poly(s, f, [0, up, 0], f.map(([x, , z]): V2 => [z, x]), tint, false, false); } };
  lay(0.018, r + 0.03, 1, "woodLight", 0x8a7458); lay(2.5, r, -1, "paint", 0xd8a858); for (const e of [-1, 1]) { const a = Math.PI + (e * TAU) / 20, f = [ring(a, r, 0), ring(a, r - T - 0.01, 0), ring(a, r - T - 0.01, 2.5), ring(a, r, 2.5)]; flat(g, "paint", e > 0 ? f : f.reverse(), GOLD, false); }
}
/** Over the door. */
export function lintel(g: Kit, t: Tower) {
  const x = -t.r - 0.02, l = luck([2, 0, 0], 82); g.box("paint", x, 2.44, 0, 0.32, 0.42, 1.96, { solid: false, bevel: 0.02, tint: NAVY }); const f = x - 0.163; for (const [y0, y1] of [[2.46, 2.485], [2.815, 2.84]] as const) flat(g, "enamel", [[f, y0, -0.95], [f, y0, 0.95], [f, y1, 0.95], [f, y1, -0.95]], GOLD, false);
  write(g, "WAY UP", [f - 0.002, 2.65, 0], [0, 0, 1], [0, 1, 0], 0.2, 0xffe6b0, { middle: true, l, s: "enamel", thick: 0.032 }); for (const e of [-1, 1]) flat(g, "enamel", [[f - 0.002, 2.56, e * 0.72 - 0.08], [f - 0.002, 2.56, e * 0.72 + 0.08], [f - 0.002, 2.75, e * 0.72]], 0xffe6b0, false); for (let i = 0; i < 6; i++) globe(g, [x - 0.06, 2.9, -0.8 + i * 0.32], 0.045);
  // two posts with a plinth each and a stripe of wear where hands go round them
  for (const e of [-1, 1]) { const a = Math.PI + e * (TAU / 20) * 0.98, p = ring(a, t.r - 0.02, 0), y = -a + Math.PI / 2; g.box("paint", ...p, 0.3, 2.5, 0.14, { solid: false, bevel: 0.012, yaw: y, tint: GOLD }); g.box("paint", ...p, 0.37, 0.34, 0.19, { solid: false, bevel: 0.015, yaw: y, tint: NAVY }); g.box("paint", p[0], 2.32, p[2], 0.35, 0.07, 0.18, { solid: false, bevel: 0.01, yaw: y, tint: NAVY }); const h = turned([p[0], 1.25, p[2]], y).put; flat(g, "enamel", [[-0.1, -0.7], [0.1, -0.7], [0.1, 0.9], [-0.1, 0.9]].map(([u, v]) => h([u!, v!, 0.074])) as V3[], RED, false); }
  const p = ring(Math.PI + 0.62, t.r + 0.01, 1.45); const q = turned(p, -(Math.PI + 0.62) + Math.PI / 2, 0, 0.03).put, s = (pts: V2[], z: number, tint: number) => flat(g, "enamel", pts.map(([u, v]) => q([u, v, z])), tint, false); s([[-0.2, -0.3], [0.2, -0.3], [0.2, 0.3], [-0.2, 0.3]], 0.03, 0xf2e6c6); const R = turned([0, 0, 0], -(Math.PI + 0.62) + Math.PI / 2, 0, 0.03).way; for (const [i, w] of ["TAKE", "A MAT", "SHOES", "OFF"].entries()) write(g, w, q([0, 0.2 - i * 0.133, 0.034]), R([1, 0, 0]), R([0, 1, 0]), 0.082, i < 2 ? 0x2a2426 : 0xa83028, { middle: true, l });
}
/** The edge of the deck. */
export function brim(g: Kit, t: Tower, a0: number, a1: number) {
  const { lip, deck } = t, n = 36, red = rgb(RED), cream = rgb(CREAM); skin(g, "paint", Array.from({ length: n + 1 }, (_, i) => { const a = mix(a0, a1, i / n), q = (r: number, y: number) => ring(a, r, y); return [q(lip - 0.05, deck + 0.002), q(lip - 0.05, deck + 0.04), q(lip + 0.06, deck + 0.04), q(lip + 0.06, deck - 0.34), q(lip - 0.05, deck - 0.34), q(lip - 0.05, deck - 0.2)]; }), { ...loose, sharp: true, tint: (i, j) => (j < 2 ? rgb(GOLD) : Math.floor(i / 2) % 2 ? red : cream) });
  for (let i = 0; i < 7; i++) { const a = mix(a0, a1, (i * 2) / 14); globe(g, ring(a, lip + 0.1, deck - 0.15), 0.05, ring(a, 1, 0)); }
}
/** The slide: planks laid the long way, polished down the middle by forty years of doormats. */
export function chute(g: Kit, t: Tower, y: (t: number) => number) {
  const { r, lip, turns } = t, S = 60, climb = turns * TAU, l = luck([3, 0, 0], 83), along = <T,>(f: (a: number, h: number) => T) => Array.from({ length: S + 1 }, (_, i) => f((i / S) * climb, y(i / S))), rows = [r - 0.05, r + 0.3, r + 0.62, lip - 0.3, lip], shine = [0xa87c48, 0xd8b078, 0xf0d29a, 0xc89a60].map((c) => rgb(c)), planks = along(() => l(0.88, 1.1));
  skin(g, "woodLight", along((a, h) => rows.map((q) => ring(a, q, h))), { ...loose, sharp: true, tint: (i, j) => dim(shine[j]!, planks[Math.floor(i / 5) * 5 + (j % 3)] ?? 1) }); skin(g, "wood", along((a, h) => [ring(a, lip + 0.02, h - 0.14), ring(a, r - 0.05, h - 0.14)]), { ...loose, tint: 0xb08a5c });
  // the side, a lick of paint every metre and a gold rail to it, chipped where people hang on
  const red = rgb(RED), cream = rgb(CREAM), gold = rgb(GOLD); skin(g, "paint", along((a, h) => [ring(a, lip, h - 0.01), ring(a, lip, h + 0.38), ring(a, lip - 0.012, h + 0.42), ring(a, lip + 0.1, h + 0.42), ring(a, lip + 0.09, h + 0.37), ring(a, lip + 0.09, h - 0.24), ring(a, lip, h - 0.24), ring(a, lip, h - 0.12)]), { ...loose, crease: 0.5, sharp: true, tint: (i, j) => (j > 0 && j < 4 ? gold : Math.floor(i / 2) % 2 ? red : cream) });
  for (const [q, s] of [[0, 1], [S, -1]] as const) { const a = (q / S) * climb, h = y(q / S), f = [ring(a, lip, h - 0.24), ring(a, lip + 0.09, h - 0.24), ring(a, lip + 0.09, h + 0.42), ring(a, lip, h + 0.42)]; flat(g, "paint", s < 0 ? f : f.reverse(), GOLD, false); } flat(g, "wood", [ring(0, r - 0.05, y(0) - 0.14), ring(0, lip, y(0) - 0.14), ring(0, lip, y(0)), ring(0, r - 0.05, y(0))], 0xa07c50, false);
  for (let i = 1; i < S; i += 2) { const a = (i / S) * climb; globe(g, ring(a, lip + 0.05, y(i / S) + 0.46), 0.042); }
  for (const [a, turn, w] of [[0.95, 1, "FASTER"], [2.5, 0, "WHEE"], [5.5, 0, "NO BRAKES"]] as const) round(g, w, a, lip + 0.096, y((a + turn * TAU) / climb) + 0.09, 0.27, NAVY, { climb: (y(1) - y(0)) / climb, l, thick: 0.045 });
}
/** Something soft to land on that isn't, and the doormats you come down on. */
export function mats(g: Kit, x: number, z: number) {
  const l = luck([x, 0, z], 84), at = (u: number, v: number, y = 0.052): V3 => [x + u, y, z + v], q = (u0: number, u1: number, v0: number, v1: number, tint: number, y?: number) => flat(g, "enamel", [at(u0, v1, y), at(u1, v1, y), at(u1, v0, y), at(u0, v0, y)], tint, false); g.box("enamel", x, 0, z, 1.5, 0.05, 2, { solid: false, bevel: 0.015, tint: 0x7a2824 });
  for (let i = 0; i < 4; i++) q(-0.68, 0.68, -0.92 + i * 0.465, -0.92 + i * 0.465 + 0.445, near(l, [0xb43c32, 0xa83830][i % 2]!, 0.07)); write(g, "OOF", at(0.02, -0.02, 0.0535), [0, 0, 1], [1, 0, 0], 0.62, 0xe8d8b4, { middle: true, l, thick: 0.1 }); q(-0.5, -0.3, 0.5, 0.52, 0xd8d0c0, 0.054); q(-0.41, -0.39, 0.41, 0.61, 0xd8d0c0, 0.0542);
  for (let i = 0; i < 6; i++) { const p: V3 = [1.05 + x + l(-0.05, 0.05), 0.005 + i * 0.055, z - 1.38 + l(-0.05, 0.05)], yaw = 1.2 + l(-0.16, 0.16), T = turned(p, yaw).put, c = near(l, 0xb88c50, 0.16); g.box("thatch", ...p, 0.52, 0.05, 0.8, { solid: false, bevel: 0.016, yaw, tint: c }); tube(g, "cloth", [T([-0.09, 0.03, 0.4]), T([-0.06, 0.02, 0.47]), T([0.06, 0.02, 0.47]), T([0.09, 0.03, 0.4])], () => 0.011, 4, { tint: 0xd8c8a0 }); }
}
/** The hat: stripes, a scalloped hem, and ribs you can count from underneath. */
export function hat(g: Kit, eave: number) {
  const red = rgb(RED), cream = rgb(CREAM), gold = rgb(GOLD), pick = (i: number, n: number, f = 1) => dim(Math.floor(i / n) % 2 ? red : cream, f); wrap(g, "paint", 32, () => [[3.52, eave], [1.4, eave + 1.2], [0.03, eave + 2.28]], (i) => pick(i, 2), 0.3); wrap(g, "enamel", 32, () => [[3.52, eave - 0.03], [3.58, eave], [3.5, eave + 0.035]], () => gold);
  const hem = (i: number) => eave - 0.27 - Math.sin(((i % 4) / 4) * Math.PI) * 0.13; wrap(g, "paint", 64, (i) => [[3.53, hem(i)], [3.53, hem(i) + 0.035], [3.53, eave]], (i, j) => (j ? pick(i + 4, 4) : gold)); skin(g, "paint", Array.from({ length: 32 }, (_, i) => [ring((i / 32) * TAU, 3.51, hem(i * 2)), ring((i / 32) * TAU, 3.51, eave)]), { ...loose, closed: true, tint: 0xd8c8a4 });
  skin(g, "cloth", Array.from({ length: 24 }, (_, i) => [ring((i / 24) * TAU, 3.545, eave - 0.01), ring((i / 24) * TAU, 1.4, eave + 1.18), ring((i / 24) * TAU, 0.05, eave + 2.26)]), { ...loose, closed: true, sharp: true, tint: (i) => rgb(Math.floor(i / 3) % 2 ? 0xc88078 : 0xf0e4c8) });
  for (let i = 0; i < 6; i++) { const a = Math.PI + 0.62 + (i / 6) * TAU; tube(g, "enamel", [ring(a, 3.48, eave - 0.03), ring(a, 1.4, eave + 1.14), ring(a, 0.05, eave + 2.2)], () => 0.035, 4, { tint: 0x8a6a44 }); tube(g, "paint", [ring(a, 2.35, eave + 0.05), ring(a, 2.35, eave + 0.62)], () => 0.05, 6, { tint: GOLD }); } wrap(g, "enamel", 24, () => [[2.33, eave - 0.02], [2.4, eave - 0.02], [2.4, eave + 0.06], [2.33, eave + 0.06]], () => gold, 0.3);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; globe(g, ring(a, 3.6, eave - 0.05), 0.055, ring(a, 1, 0)); if (i % 2) rosette(g, ((i + 0.5) / 16) * TAU, 3.545, eave - 0.17, 0.075, RED); }
}
