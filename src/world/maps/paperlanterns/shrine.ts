/** What's in the pagoda, seen from a step away: stone children with candles, paper windows, straw mats and somebody's workbench. Only looked at. */
import type { Kit } from "../../kit";
import { hash, rgb } from "../../parts/mesh";
import { on, step, type Dir, type Face, type V2, type V3 } from "../../parts/forms";
import { lathe, luck } from "../../parts/hand";
import { cut, facing, sheet, spotOn, tile, type Board } from "./craft";
import { cord, dye, MATT, paper, patch } from "./paper";
import { coping } from "./temple";

const RED = 0xb8402e, LATTICE = 0x6a3024, INK: V3 = [0.03, 0.022, 0.02];
/** A stone child who looks after travellers. Somebody knits for them. `s` makes one bigger or smaller. */
function jizo(g: Kit, b: Board, u: number, v: number, d: number, s: number, cap: number) {
  const p = spotOn(b, u, v, d), l = luck(p, 41), stone = rgb(0xdcd4c0, l(1.5, 1.75)), tint = (q: V3): V3 => { const f = 0.8 + 0.25 * hash(Math.round(q[1] * 30), Math.round((q[0] + q[2]) * 30)); return [stone[0] * f, stone[1] * f, stone[2] * f * 0.94]; }, at = (h: number): V3 => [p[0], p[1] + h * s, p[2]];
  cut(g, p, 8, [[0.2 * s, 0], [0.2 * s, 0.05 * s], [0.15 * s, 0.08 * s]], tint); lathe(g, "greyRock", at(0.07), [[0.15 * s, 0], [0.155 * s, 0.05 * s], [0.13 * s, 0.32 * s], [0.12 * s, 0.4 * s], [0.05 * s, 0.47 * s]], { seg: 10, tint: (n) => { const f = 0.8 + 0.3 * hash(Math.round(n * 10), 3); return [stone[0] * f, stone[1] * f, stone[2] * f * 0.92]; } });
  lathe(g, "greyRock", at(0.62), [[0.045 * s, -0.12 * s], [0.095 * s, -0.06 * s], [0.108 * s, 0.01 * s], [0.09 * s, 0.07 * s]], { seg: 10, tint: () => stone }); lathe(g, "cloth", at(0.62), [[0.112 * s, 0.03 * s], [0.12 * s, 0.05 * s], [0.108 * s, 0.09 * s], [0.06 * s, 0.135 * s], [0.02 * s, 0.14 * s], [0.026 * s, 0.17 * s], [0, 0.175 * s]], { seg: 10, tint: cap });
  // eyes shut, a small smile, and a bib tied round the neck
  const round = (a: number, r: number, h: number): V3 => spotOn(b, u + Math.sin(a) * r, v + h * s, d + Math.cos(a) * r), mark = (a0: number, h0: number, a1: number, h1: number) => patch(g, [round(a0, 0.11 * s, h0 - 0.005), round(a1, 0.11 * s, h1 - 0.005), round(a1, 0.11 * s, h1 + 0.004), round(a0, 0.11 * s, h0 + 0.004)], b.out, INK, MATT); for (const e of [-1, 1]) { mark(e * 0.4 - 0.16, 0.632, e * 0.4, 0.626); mark(e * 0.4, 0.626, e * 0.4 + 0.16, 0.632); } mark(-0.17, 0.584, 0, 0.578); mark(0, 0.578, 0.17, 0.584);
  const bib = rgb(cap); sheet(g, "cloth", (x, y) => { const a = (x - 0.5) * 1.9, low = 0.47 - y * (0.19 + 0.05 * Math.cos(a * 1.6)); return round(a, (0.085 + 0.07 * Math.min(1, y * 2.4) + 0.012 * y) * s, low); }, 6, 3, [0.3 * s, 0.25 * s], (_, y) => bib.map((c) => c * (y > 0.9 ? 1.5 : 1)) as V3);
}
function candle(g: Kit, p: V3, h: number, lit: boolean) {
  lathe(g, "paint", p, [[0.034, 0], [0.024, 0.012], [0.021, h], [0, h - 0.004]], { seg: 6, tint: 0xf4ead4 }); if (!lit) return; const y = p[1] + h; for (const a of [0.3, 1.9]) { const x = Math.cos(a) * 0.013, z = Math.sin(a) * 0.013, n: V3 = [-Math.sin(a), 0, Math.cos(a)], P: V3[] = [[p[0] - x, y + 0.022, p[2] - z], [p[0], y, p[2]], [p[0] + x, y + 0.022, p[2] + z], [p[0], y + 0.075, p[2]]]; patch(g, P, n, rgb(0xffb040), [2.6, 1.6, 2.6, 3.4]); patch(g, [...P].reverse(), n, rgb(0xffb040), [3.4, 2.6, 1.6, 2.6]); }
}
/** A niche in the foot of the pagoda, with a roof of its own. `side` is the way it looks. */
export function niche(g: Kit, x: number, z: number, side: Dir) {
  const b = facing([x, 0, z], side), e = step(side)[1] as 1 | -1, l = luck([x, 1, z], 43), at = (u: number, v: number, d = 0) => spotOn(b, u, v, d), box = (s: "blocks" | "wood", u: number, y: number, w: number, h: number, d: number, tint: number, bevel = 0.02) => { const p = at(u, y, d / 2); g.box(s, p[0], y, p[2], w, h, d, { tint, bevel }); };
  box("blocks", 0, 0.76, 1.66, 0.16, 0.46, 0xd8d0c4, 0.03); box("blocks", 0, 0.36, 1.2, 0.4, 0.3, 0xb8b0a4); for (const s of [-1, 1]) { box("blocks", s * 0.68, 0.92, 0.18, 1.62, 0.3, 0xd0c8bc); } box("wood", 0, 2.54, 1.66, 0.16, 0.32, RED); coping(g, "x", x - 0.98, x + 0.98, z, 2.7, 0.52, [e], 0x8a96a0, 0.26);
  // soot over the candles, light behind them
  const wall = rgb(0xc88a4c), lit = (u: number, v: number) => 0.3 + 1.5 * Math.exp(-((u / 0.62) ** 2) - ((v - 1.2) / 0.62) ** 2); for (let i = 0; i < 4; i++) for (let j = 0; j < 5; j++) { const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, c]): V2 => [-0.6 + a! * 0.3, 0.92 + c! * 0.324]); patch(g, q.map(([u, v]) => at(u, v, 0.006)), b.out, wall, q.map(([u, v]) => lit(u, v))); }
  for (const s of [-1, 1]) { const P = [at(s * 0.59, 0.92, 0), at(s * 0.59, 0.92, 0.3), at(s * 0.59, 2.54, 0.3), at(s * 0.59, 2.54, 0)]; patch(g, s < 0 ? P : P.reverse(), b.right.map((v) => -s * v) as V3, wall, s < 0 ? [1.3, 1, 0.3, 0.3] : [0.3, 0.3, 1, 1.3]); }
  jizo(g, b, -0.06, 0.92, 0.17, 1.55, RED); jizo(g, b, 0.36, 0.92, 0.2, 0.85, l.pick([0x3a62a8, 0xd8a030, 0x4a8a50])); if (l.one(2)) jizo(g, b, -0.42, 0.92, 0.2, 0.7, 0xe8d8c0);
  for (let i = 0; i < 7; i++) { const u = -0.62 + i * 0.2 + l(-0.05, 0.05); candle(g, at(u, 0.92, 0.38 + l(-0.03, 0.04)), l(0.03, 0.15), !l.one(5)); }
  // two oranges, and what they were wrapped in
  for (const [u, h] of [[0.05, 0], [0.13, 0.004]] as const) lathe(g, "paint", at(u, 0.952 + h, 0.42), [[0, -0.034], [0.03, -0.02], [0.038, 0], [0.028, 0.024], [0, 0.03]], { seg: 7, tint: 0xf08020 });
}

/** A paper window, `w` by `h`, with its middle at the foot of `b`. The light is strongest low down, where the lamp is. One pane in a few has been mended with a flower. */
export function shoji(g: Kit, b: Board, w: number, h: number, light: number, tint = LATTICE) {
  const at = (u: number, v: number, d = 0) => spotOn(b, u, v, d), l = luck(at(0, h / 2), 45), C = rgb(light > 0 ? 0xffc878 : 0xc8b49c), glow = (u: number, v: number) => (light ? 1 + light * (0.35 + 0.8 * Math.exp(-((u / w) ** 2) * 5 - ((v / h - 0.36) ** 2) * 5)) : 0.8 + 0.12 * (v / h));
  const X = [-w / 2, 0, w / 2], Y = [0, h * 0.36, h], bent = l(0.9, 1.08); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const P: V2[] = [[X[i]!, Y[j]!], [X[i + 1]!, Y[j]!], [X[i + 1]!, Y[j + 1]!], [X[i]!, Y[j + 1]!]]; patch(g, P.map(([u, v]) => at(u, v, 0.012)), b.out, C, P.map(([u, v]) => glow(u, v) * bent)); }
  const bar = (u0: number, v0: number, u1: number, v1: number, d: number) => { const P = [at(u0, v0, d), at(u1, v0, d), at(u1, v1, d), at(u0, v1, d)], up = v1 - v0 > u1 - u0; tile(g, "wood", P, b.out, up ? [[0.07, 0], [0.1, 0], [0.1, h], [0.07, h]] : [[0.07, 0], [0.07, w], [0.1, w], [0.1, 0]], rgb(tint)); }, cols = Math.max(2, Math.round(w / 0.26)), rows = 4;
  for (let i = 1; i < cols; i++) { const u = -w / 2 + (i * w) / cols; bar(u - 0.011, 0, u + 0.011, h, 0.026); } for (let j = 1; j < rows; j++) { const v = (j * h) / rows; bar(-w / 2, v - 0.011, w / 2, v + 0.011, 0.024); }
  if (l.one(3)) { const u = -w / 2 + ((Math.floor(l(0, cols)) + 0.5) * w) / cols, v = ((Math.floor(l(0, rows)) + 0.5) * h) / rows, r = 0.055, c = rgb(0xffe8cc), n = 10; patch(g, [at(u, v, 0.018), ...Array.from({ length: n + 1 }, (_, i): V3 => { const a = (i / n) * Math.PI * 2, q = r * (i % 2 ? 0.62 : 1); return at(u + Math.cos(a) * q, v + Math.sin(a) * q, 0.018); })], b.out, c, light ? glow(u, v) * 1.12 : 0.95); }
}
/** The windows of one wall of the pagoda, between its posts and round its door, outside and in. `h` is how far the wall is from the middle. */
export function screens(g: Kit, f: Face, side: Dir, h: number, y: number, T: number, door: readonly [number, number] | undefined, inside: boolean) {
  const X = side[0] === "x", [sx, sz] = step(side), s = X ? sx : sz, back = ({ "x-": "x+", "x+": "x-", "z-": "z+", "z+": "z-" } as const)[side], rooms = door ? [[-h + 0.2, door[0] - door[1] / 2 - 0.14], [door[0] + door[1] / 2 + 0.14, h - 0.2]] as const : [[-h + 0.2, h - 0.2]] as const, red = { tint: RED };
  for (const [a, b] of rooms) {
    const n = Math.round((b - a) / 1.15) || (b - a > 0.4 ? 1 : 0), w = (b - a) / n; if (!n) continue;
    for (let i = 0; i <= n; i++) if (i && i < n) on(f, "wood", a + w * i, y + 0.98, 0.02, 0.09, 1.36, 0.07, red);
    for (let i = 0; i < n; i++) { const u = a + w * (i + 0.5), l = luck([u, y, s * h], 47), dim = l.one(4); shoji(g, facing(X ? [s * h, y + 1.0, u] : [u, y + 1.0, s * h], side), w - 0.1, 1.31, dim ? 0.12 : l(0.5, 0.75)); if (inside) shoji(g, facing(X ? [s * (h - T), y + 1.0, u] : [u, y + 1.0, s * (h - T)], back), w - 0.1, 1.31, 0); }
    // the frame shows indoors as well
    if (inside) for (const q of [0.88, 2.3]) for (const [p, e] of [[a - 0.06, b + 0.06]] as const) on(f, "wood", (p + e) / 2, y + q, -T - 0.03, e - p, 0.13, 0.06, red); if (inside) for (let i = 0; i <= n; i++) on(f, "wood", a + w * i, y + (i && i < n ? 1 : 0), -T - 0.025, 0.1, i && i < n ? 1.31 : 2.98, 0.05, red);
  }
}
/** Straw mats, each edged with dark cloth down its long sides. `x`,`z` is a corner, and `plan` says where each one lies and which way, in mats' widths. */
export function mats(g: Kit, x: number, y: number, z: number, plan: readonly (readonly [number, number, 0 | 1])[], W = 0.9) {
  for (const [i, j, along] of plan) {
    const l = luck([x + i, y, z + j], 49), w = along ? W : W * 2, d = along ? W * 2 : W, x0 = x + i * W + 0.006, z0 = z + j * W + 0.006, x1 = x0 + w - 0.012, z1 = z0 + d - 0.012, h = y + 0.012, c = rgb(l.pick([0xd8c890, 0xd0c488, 0xdccc9c]), l(0.8, 1.02)), v = l(0, 3);
    const flat = (a: number, b: number, e: number, q: number, t: number, col: V3, k: number) => { const P: V3[] = [[a, t, q], [b, t, q], [b, t, e], [a, t, e]]; tile(g, k > 1 ? "thatch" : "cloth", P, [0, 1, 0], P.map(([p, , r]): V2 => (along ? [(p + v) * k, r * 0.7] : [(r + v) * k, p * 0.7])), col); }; flat(x0, x1, z0, z1, h, c, 2.8);
    for (const s of [0, 1]) { const e = 0.045, dark: V3 = [0.05, 0.075, 0.06]; if (along) flat(s ? x1 - e : x0, s ? x1 : x0 + e, z0, z1, h + 0.003, dark, 1); else flat(x0, x1, s ? z1 - e : z0, s ? z1 : z0 + e, h + 0.003, dark, 1); }
  }
}
/** Where the lanterns get made: a low table with paint and brushes on it, hoops, and a row of new ones drying with no light in them yet. `yaw` 0 has the wall at +x. */
export function bench(g: Kit, x: number, y: number, z: number, long: number) {
  const l = luck([x, y, z], 51), top = y + 0.36, dark = { tint: 0x6a4838, bevel: 0.01 }; g.box("wood", x, top - 0.05, z, 0.62, 0.05, long, dark); for (const e of [-1, 1]) for (const f of [-1, 1]) g.box("wood", x + e * 0.24, y, z + f * (long / 2 - 0.12), 0.07, 0.31, 0.07, { ...dark, bevel: 0 });
  for (const [u, v, hex] of [[-0.14, -0.42, 0xc02818], [-0.02, -0.5, 0x2848a0], [-0.16, -0.27, 0x100c0c], [0.06, -0.34, 0xe0a030]] as const) { const p: V3 = [x + u, top, z + v]; lathe(g, "clay", p, [[0.03, 0], [0.055, 0.035], [0.047, 0.035], [0, 0.02]], { seg: 9, tint: (_, j) => (j < 2 ? rgb(0xf0e8dc) : rgb(hex)) }); }
  for (let i = 0; i < 3; i++) { const a = l(-0.4, 0.4), p: V3 = [x - 0.05 + i * 0.05, top + 0.008, z - 0.1 + i * 0.035]; cord(g, p, [p[0] + Math.sin(a) * 0.2, p[1], p[2] + Math.cos(a) * 0.2], 0.006, rgb(0xc8a060)); }
  // a sheet half painted, one lantern on its side in the middle of getting its hoops, and the finished ones
  const S = (a: number, b: number): V3 => [x - 0.1 + a * 0.2, top + 0.004, z + 0.2 + b * 0.26]; patch(g, [S(-0.5, 0.5), S(0.8, 0.6), S(0.9, -0.5), S(-0.6, -0.4)], [0, 1, 0], rgb(0xf4e8d0), 1); patch(g, [S(-0.2, 0.2), S(0.5, 0.26), S(0.5, 0.12), S(-0.2, 0.08)], [0, 1, 0], rgb(0xc02818), 1); patch(g, [S(0.05, 0.4), S(0.2, 0.4), S(0.24, -0.3), S(0.1, -0.3)], [0, 1, 0], rgb(0xc02818), 1);
  for (let i = 0; i < 4; i++) { const p: V3 = [x + 0.16, top + 0.012 + i * 0.011, z + 0.5 + (i % 2) * 0.015]; lathe(g, "woodLight", p, [[0.15, -0.005], [0.158, 0], [0.15, 0.005]], { seg: 12, tint: 0xd8b870 }); }
  const rail = y + 1.94, X = x + 0.12; cord(g, [X, rail, z - long / 2 - 0.2], [X, rail, z + long / 2 + 0.2], 0.014, rgb(0xb89858)); for (let i = 0; i < 4; i++) { const q = z - long / 2 + 0.12 + (i * (long - 0.24)) / 3; cord(g, [X, rail, q], [X, rail - 0.08, q], 0.005); paper(g, { p: [X, rail - 0.07, q], r: i % 2 ? 0.17 : 0.2, h: i % 2 ? 0.42 : 0.36, neck: 0.4, hoops: 5, seg: 9, dye: i === 2 ? () => rgb(0xf0e4cc) : dye(l, false), lit: 0, word: i === 1 ? 2 : undefined, yaw: Math.PI }); }
}
