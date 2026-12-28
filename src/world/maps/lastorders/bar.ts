/** What a bar is made of, close up: stools, taps, glasses, lamps and the wall of bottles. All of it is drawn only, off the kit's dice. */
import type { Kit } from "../../kit";
import { blend, instead, luck, near, type Luck } from "../../parts/hand";
import { mix, rgb, type V2, type V3 } from "../../parts/mesh";
import { spirit, standing } from "../../parts/drinks";
import { at, block, face, hose, on2, round, type Spot } from "./small";

const CHROME = 0xb8bec4, RUST = 0x7a5234, CREAM = 0xf2e4c4;
const ring = (r: number, y: number, t: number): V2[] => [[r - t, y], [r, y - t], [r + t, y], [r, y + t], [r - t, y]];

/** A padded seat on a chrome post. No two are screwed up to the same height, and the odd one has been mended with tape. */
function pedestal(g: Kit, p: V3, tint: number, l: Luck) {
  const h = 0.6 + l(-0.025, 0.02), vinyl = near(l, tint, 0.1), dark = blend(vinyl, 0x180808, 0.55), worn = blend(vinyl, 0xf0b8a0, 0.22), dull = blend(CHROME, RUST, l(0.05, 0.35)), split = l(0, 1), taped = l.one(5);
  round(g, "metal", p, [[0.177, 0], [0.15, 0.026], [0.05, 0.044], [0.027, 0.09], [0.027, h]], { seg: 14, tint: (_, j) => rgb(j < 1 ? blend(dull, RUST, 0.5) : j < 3 ? dull : CHROME) });
  round(g, "metal", p, [[0.119, 0.211], [0.137, 0.211], [0.128, 0.224], [0.119, 0.211]], { seg: 14, tint: CHROME }); const s = at(p, l(0, 6.28)); for (const a of [0, 2.094, 4.189]) { const q = on2(s, [0, 0.215, 0], a); hose(g, "metal", [q.put([0.024, 0, 0]), q.put([0.122, 0, 0])], 0.006, 3, CHROME); }
  round(g, "metal", p, [[0.026, h], [0.172, h + 0.004], [0.179, h + 0.02], [0.17, h + 0.035]], { seg: 16, tint: (_, j) => rgb(j < 2 ? 0x6a6e74 : CHROME) });
  round(g, "gloss", p, [[0.17, h + 0.034], [0.184, h + 0.058], [0.166, h + 0.091], [0.09, h + 0.104], [0, h + 0.095]], { seg: 16, yaw: split * 6, tint: (u, j) => rgb(j === 0 || j === 4 ? dark : j > 2 ? worn : Math.abs(u - 0.5) < 0.03 ? dark : vinyl) });
  if (taped) { const q = on2(s, [0, h + 0.1045, 0], l(0, 6)), w = 0.018; face(g, [[-0.09, 0, -w], [0.1, 0, -w * 0.8], [0.1, 0, w], [-0.09, 0, w * 0.8]].map((v) => q.put(v as V3)), [0, 1, 0], 0x8d9296, 1, "matt"); }
}
/** Four legs, two rungs worn pale by feet, and a round seat somebody turned. */
function wooden(g: Kit, p: V3, l: Luck) {
  const wood = near(l, l.pick([0x7a4a2c, 0x8a5a34, 0x5c3622]), 0.12), s = at(p, l(0, 6.28)), h = 0.66 + l(-0.02, 0.02);
  round(g, "gloss", p, [[0.1, h], [0.155, h + 0.002], [0.163, h + 0.012], [0.163, h + 0.028], [0.15, h + 0.038], [0.09, h + 0.036], [0, h + 0.03]], { seg: 16, tint: (_, j) => rgb(j > 4 ? blend(wood, 0xd8b080, 0.3) : j ? wood : blend(wood, 0, 0.5)) });
  const C: V2[] = [[1, 1], [1, -1], [-1, -1], [-1, 1]], P = (i: number, t: number): V3 => { const [x, z] = C[i % 4]!, r = mix(0.15, 0.09, t); return s.put([x * r, h * t, z * r]); };
  for (let i = 0; i < 4; i++) { hose(g, "gloss", [P(i, 0), P(i, 0.3), P(i, 1)], 0.014, 6, wood); const y = i % 2 ? 0.28 : 0.38; hose(g, "gloss", [P(i, y), P(i + 1, y)], 0.009, 5, blend(wood, 0xd8b080, 0.4)); }
}
/** A stool at a bar. Out of `turned` ones, one in seven has come from somebody's kitchen. */
export const stool = (k: Kit, x: number, y: number, z: number, tint = 0xa83c34, o: { coat?: boolean; shift?: V2 } = {}) => {
  instead(k, () => { k.cyl("enamel", x, y, z, 0.17, 0.14, 0.04, 10, { solid: false, tint: 0x8a9096 }); k.cyl("enamel", x, y, z, 0.03, 0.03, 0.62, 8, { solid: false, tint: 0x8a9096 }); k.cyl("cloth", x, y + 0.62, z, 0.18, 0.17, 0.09, 12, { solid: false, tint }); }, (g) => {
    const l = luck([x, y, z], 3), [dx, dz] = o.shift ?? [l(-0.05, 0.05), l(-0.04, 0.04)], p: V3 = [x + dx, y, z + dz]; if (!o.coat && l.one(7)) wooden(g, p, l); else pedestal(g, p, tint, l); if (o.coat) coat(g, p);
  });
};
/** Left over a stool by somebody who said they'd be right back. */
function coat(g: Kit, p: V3) {
  const s = at([p[0], p[1], p[2]], 0.7), N = 18, H = 0.72, fall = (u: number) => 0.34 + 0.13 * Math.sin(u * Math.PI * 4 + 0.6) + 0.06 * Math.sin(u * Math.PI * 14), r = (u: number, t: number) => 0.196 + t * (0.03 + 0.035 * Math.sin(u * Math.PI * 12)) , P = (i: number, t: number): V3 => { const u = (i % N) / N, a = u * Math.PI * 2; return s.put([Math.cos(a) * r(u, t), H - t * fall(u), Math.sin(a) * r(u, t)]); }, tone = (i: number, t: number) => { const f = Math.sin(((i % N) / N) * Math.PI * 12); return blend(0x34506a, f > 0 ? 0x5a7a96 : 0x182634, Math.abs(f) * 0.6 * t); };
  for (let i = 0; i < N; i++) { const n = [i, i + 1].map((e) => s.way([Math.cos((e / N) * 6.283), 0.15, Math.sin((e / N) * 6.283)])); for (const [a, b] of [[0, 0.5], [0.5, 1]] as const) face(g, [P(i, b), P(i + 1, b), P(i + 1, a), P(i, a)], [n[0]!, n[1]!, n[1]!, n[0]!], [tone(i, b), tone(i + 1, b), tone(i + 1, a), tone(i, a)], [1 - b * 0.35, 1 - b * 0.35, 1, 1], "matt"); face(g, [P(i, 0), P(i + 1, 0), s.put([0, H + 0.012, 0])], [0, 1, 0], 0x3a5872, 1, "matt"); }
  hose(g, "matt", [[-0.12, H + 0.012, -0.05], [-0.05, H + 0.04, 0.09], [0.06, H + 0.04, 0.1], [0.13, H + 0.012, -0.03]].map((q) => s.put(q as V3)), 0.024, 5, 0x243a50);
}

// ---------------------------------------------------------------- on the counter

/** Something to drink. What's in it glows a little, as beer does with a lamp behind it. `left` is how much of it there is. */
export function pint(g: Kit, s: Spot, l: Luck, left = l(0, 1.3)) {
  const p = s.put([0, 0, 0]), seg = 10, full = left > 0.75, dregs = left < 0.25, top = full ? 0.118 : mix(0.02, 0.1, left), r = (y: number) => 0.03 + (y / 0.145) * 0.011, beer = l.pick([0xe08a1c, 0xd87414, 0xf0b43c, 0x5a2410]), pale = 0xa8b4b8;
  round(g, "gloss", p, dregs ? [[0.03, 0], [r(0.02), 0.02]] : [[0.03, 0], [r(top), top]], { seg, tint: beer }, dregs ? 1 : 1.35);
  if (!dregs) round(g, "matt", p, [[r(top), top], [r(top + 0.02), top + (full ? 0.02 : 0.004)], [0, top + (full ? 0.026 : 0.004)]], { seg, tint: CREAM }, 1.15);
  // you see through the rest of the glass, but for its rim and the light down its sides
  const y0 = dregs ? 0.02 : top + (full ? 0.02 : 0.004); if (y0 < 0.13) { round(g, "gloss", p, [[r(0.139), 0.139], [r(0.145), 0.145], [r(0.145) - 0.004, 0.139]], { seg: 14, tint: 0xdce8e8 }, 1.2); for (const [a, w, v] of [[0.3, 0.16, 1.5], [0.7, 0.05, 1.3], [2.2, 0.09, 1.2], [3.6, 0.2, 1], [5.1, 0.07, 1.35]] as const) { const P = (b: number, y: number, o = 0) => s.put([Math.cos(b) * (r(y) + o), y, Math.sin(b) * (r(y) + o)]), n = s.way([Math.cos(a), 0, Math.sin(a)]), m = s.way([-Math.cos(a), 0, -Math.sin(a)]), q = [P(a, y0), P(a + w, y0), P(a + w, 0.14), P(a, 0.14)]; face(g, q, n, pale, v, "gloss"); face(g, q, m, pale, v * 0.8, "gloss"); } if (dregs) round(g, "gloss", p, [[r(0.02), 0.02], [0, 0.02]], { seg, tint: beer }, 0.8); }
}
const mat = (g: Kit, s: Spot, l: Luck) => { const n = 10, r = 0.048, t = l.pick([0xc8b898, 0xb0402c, 0x2c6a58, 0xe0d4b8]); face(g, Array.from({ length: n }, (_, i): V3 => s.put([Math.cos((i / n) * 6.283) * r, 0.003, Math.sin((i / n) * 6.283) * r])), [0, 1, 0], t, 1, "cap"); };
/** A drink on its mat, with the ring the last one left. */
export function drink(g: Kit, p: V3, l: Luck) { const s = at(p, l(0, 6.28)); mat(g, s, l); pint(g, on2(s, [l(-0.008, 0.008), 0.003, l(-0.008, 0.008)]), l); if (l.one(2)) { const n = 12, c = on2(s, [l(0.09, 0.15), 0.0015, l(-0.08, 0.08)]), Q = (i: number, r: number) => c.put([Math.cos((i / n) * 6.283) * r, 0, Math.sin((i / n) * 6.283) * r]); for (let i = 0; i < n - 2; i++) face(g, [Q(i, 0.03), Q(i + 1, 0.03), Q(i + 1, 0.036), Q(i, 0.036)], [0, 1, 0], 0x4a2014, 1, "gloss"); } }
/** Beer taps: a chrome bar on two legs, a tray to catch the drips, and a handle for each. `z+` faces the drinker. */
export function taps(g: Kit, s: Spot, l: Luck) {
  block(g, s, 0, 0, 0.02, 0.44, 0.022, 0.2, 0x5a5e62, { part: "metal" }); for (let i = 0; i < 6; i++) block(g, s, -0.17 + i * 0.068, 0.022, 0.05, 0.03, 0.002, 0.12, 0x1c1c1e, { skip: "y-x+x-z+z-" });
  for (const x of [-0.13, 0.13]) round(g, "metal", s.put([x, 0.022, -0.02]), [[0.042, 0], [0.03, 0.015], [0.026, 0.03], [0.026, 0.3]], { seg: 10, tint: CHROME }); hose(g, "metal", [s.put([-0.2, 0.33, -0.02]), s.put([0.2, 0.33, -0.02])], 0.036, 10, CHROME, { ends: true });
  const inks = [0xb8322a, 0x1f4a7a, 0xe0a828, 0x2c6a48]; for (let i = 0; i < 3; i++) { const x = -0.13 + i * 0.13, t = inks[(i + Math.floor(l(0, 4))) % 4]!; hose(g, "metal", [s.put([x, 0.33, 0]), s.put([x, 0.325, 0.07]), s.put([x, 0.24, 0.085])], 0.011, 6, CHROME); const q = on2(s, [x, 0.36, -0.005], 0, l(-0.12, 0.12)); block(g, q, 0, 0, 0, 0.02, 0.04, 0.02, CHROME, { part: "metal" }); block(g, q, 0, 0.04, 0, 0.044, 0.15, 0.03, t, { part: "gloss" }); face(g, [[-0.018, 0.085, 0.0155], [0.018, 0.085, 0.0155], [0.018, 0.15, 0.0155], [-0.018, 0.15, 0.0155]].map((v) => q.put(v as V3)), q.way([0, 0, 1]), 0xf0e8d8, 1, "matt"); }
}
/** The till. It takes cash, when it's in the mood. */
export function till(g: Kit, s: Spot) {
  block(g, s, 0, 0, 0, 0.34, 0.1, 0.32, 0x4a3a32); block(g, s, 0, 0.015, 0.161, 0.3, 0.07, 0.006, 0x6a5648); block(g, s, 0, 0.045, 0.168, 0.06, 0.012, 0.012, CHROME, { part: "metal" }); const q = on2(s, [0, 0.1, 0.02], 0, 0.5); block(g, q, 0, 0, -0.03, 0.3, 0.1, 0.24, 0x8a2c24); for (let r = 0; r < 4; r++) for (let c = 0; c < 5; c++) block(g, q, -0.1 + c * 0.05, 0.1, -0.11 + r * 0.045, 0.034, 0.014, 0.03, c === 4 ? 0xd84a34 : 0xe8e0d0);
  block(g, s, 0, 0.2, -0.11, 0.24, 0.12, 0.07, 0x7a261e); face(g, [[-0.1, 0.225, -0.0735], [0.1, 0.225, -0.0735], [0.1, 0.3, -0.0735], [-0.1, 0.3, -0.0735]].map((v) => s.put(v as V3)), s.way([0, 0, 1]), 0x3a8a6a, 1.8); for (const [x, w] of [[-0.05, 0.018], [-0.02, 0.026], [0.015, 0.026], [0.05, 0.026]] as const) block(g, s, x, 0.24, -0.0735, w, 0.045, 0.001, 0xb8ffd8, { lit: 3, skip: "y-y+x-x+z-" });
}
/** A bowl of nuts nobody should touch. */
export function nuts(g: Kit, s: Spot, l: Luck) { const p = s.put([0, 0, 0]); round(g, "gloss", p, [[0.035, 0], [0.065, 0.03], [0.07, 0.042], [0.064, 0.04], [0.05, 0.03]], { seg: 12, tint: 0xe4dccc }); round(g, "matt", p, [[0.055, 0.031], [0.02, 0.044], [0, 0.042]], { seg: 8, tint: 0xa8743c, dent: () => 1 }); for (let i = 0; i < 6; i++) { const a = l(0, 6.28), r = l(0, 0.035); round(g, "matt", s.put([Math.cos(a) * r, 0.04, Math.sin(a) * r]), [[0.008, 0], [0.005, 0.008], [0, 0.009]], { seg: 5, tint: near(l, 0xb8864a, 0.2) }); } }
/** An ashtray with the evening in it. */
export function ashtray(g: Kit, s: Spot, l: Luck) { const p = s.put([0, 0, 0]); round(g, "gloss", p, [[0.05, 0], [0.056, 0.012], [0.056, 0.026], [0.046, 0.026], [0.04, 0.01], [0, 0.008]], { seg: 12, tint: (_, j) => rgb(j > 3 ? 0x3a3836 : 0x6a2c28) }); for (let i = 0; i < 3; i++) { const a = l(0, 6.28); hose(g, "matt", [s.put([Math.cos(a) * 0.01, 0.012, Math.sin(a) * 0.01]), s.put([Math.cos(a) * 0.052, 0.03, Math.sin(a) * 0.052])], 0.0042, 4, i ? 0xe8e0d0 : 0xc87a3c, { ends: true }); } }
/** Folded once and left where it dropped, half over the edge at `z` = 0. */
export function towel(g: Kit, s: Spot, l: Luck) { const w = 0.15, c = l.pick([0xe8dcc8, 0xd8e0e0]), b = l.pick([0xb0322c, 0x2c5a8a, 0x2c7a5a]), P = (x: number, y: number, z: number) => s.put([x, y, z]), up = [0, 1, 0] as V3, out = s.way([0, 0, 1]); for (const [x0, x1, t] of [[-w, -w + 0.03, c], [-w + 0.03, -w + 0.06, b], [-w + 0.06, w - 0.06, c], [w - 0.06, w - 0.03, b], [w - 0.03, w, c]] as const) { face(g, [P(x0, 0.006, -0.24), P(x1, 0.006, -0.24), P(x1, 0.007, -0.006), P(x0, 0.007, -0.006)], up, t, 1, "matt"); face(g, [P(x0, 0.007, -0.006), P(x1, 0.007, -0.006), P(x1, -0.004, 0.006), P(x0, -0.004, 0.006)], [up, up, out, out], t, 1, "matt"); face(g, [P(x0, -0.004, 0.006), P(x1, -0.004, 0.006), P(x1 + 0.004, -0.17, 0.012), P(x0 + 0.004, -0.17, 0.012)], out, t, [1, 1, 0.8, 0.8], "matt"); } }

// ---------------------------------------------------------------- a bar, end to end

/** A lamp over the bar: a spun shade, white inside, on a flex from a rose in the ceiling. */
export function pendant(g: Kit, p: V3, up: number, tint: number) {
  round(g, "gloss", p, [[0.205, 0], [0.2, 0.012], [0.15, 0.06], [0.075, 0.13], [0.045, 0.165], [0.03, 0.2], [0.012, 0.21]], { seg: 20, tint: (_, j) => rgb(j < 1 ? CHROME : j > 4 ? 0x3a3c40 : tint) }); round(g, "plain", p, [[0.04, 0.12], [0.075, 0.115], [0.148, 0.055], [0.205, 0]], { seg: 20, tint: 0xffd8a0 }, (q) => 1.6 + (1 - Math.hypot(q[0] - p[0], q[2] - p[2]) / 0.2) * 5); round(g, "plain", p, [[0, -0.004], [0.026, 0.004], [0.042, 0.03], [0.036, 0.06], [0.02, 0.1]], { seg: 10, tint: 0xffe0b0 }, 8.5);
  hose(g, "matt", [[p[0], p[1] + 0.2, p[2]], [p[0], p[1] + up, p[2]]], 0.006, 4, 0x1c1a18); round(g, "matt", [p[0], p[1] + up - 0.03, p[2]], [[0.012, 0], [0.05, 0.012], [0.055, 0.03]], { seg: 10, tint: 0x4a3a30 });
}
/** The shelves behind a bar, seen from `z+`: a frame down to the floor, lit glass behind the bottles, brackets, and tickets nobody's collected. `s` stands on the floor in the middle of the shelves' own line. */
export function backbar(g: Kit, s: Spot, wide: number, rows: readonly number[], l: Luck) {
  const W = wide / 2, back = -0.135, oak = 0x4e2a1a, dark = 0x3c2118, n = Math.round(wide / 0.92), bay = wide / n, y0 = rows[0]! - 0.1, y1 = 2.42;
  // panes of old glass with the lights on behind them, no two the same
  const cols = n * 4, tall = 5, cx = (i: number) => -W + (i * wide) / cols, cy = (j: number) => mix(y0, y1, j / tall), hue = [0xffb468, 0xffa854, 0xffc684, 0xf49a4c]; for (let i = 0; i < cols; i++) for (let j = 0; j < tall; j++) { const t = l.pick(hue), e = l(0.85, 1.15), low = 1.25 + 0.75 * Math.abs(Math.sin(((i % 4) + 0.5) * 0.785)); face(g, [[cx(i) + 0.006, cy(j) + 0.006, back], [cx(i + 1) - 0.006, cy(j) + 0.006, back], [cx(i + 1) - 0.006, cy(j + 1) - 0.006, back], [cx(i) + 0.006, cy(j + 1) - 0.006, back]].map((v) => s.put(v as V3)), s.way([0, 0, 1]), t, [low * e * 0.92, low * e * 0.92, low * e, low * e]); }
  face(g, [[-W, y0, back - 0.004], [W, y0, back - 0.004], [W, y1, back - 0.004], [-W, y1, back - 0.004]].map((v) => s.put(v as V3)), s.way([0, 0, 1]), 0x2a1810, 1, "matt"); face(g, [[-W, y0, back - 0.02], [W, y0, back - 0.02], [W, y1, back - 0.02], [-W, y1, back - 0.02]].map((v) => s.put(v as V3)), s.way([0, 0, -1]), 0x4a2c20, 1, "matt");
  for (let i = 0; i <= n; i++) { const end = !i || i === n, x = -W + i * bay; block(g, s, x, 0, back + (end ? 0.13 : 0.012), end ? 0.05 : 0.036, y1 + 0.02, end ? 0.29 : 0.03, oak, { part: "gloss", foot: 0.6 }); if (end) block(g, s, x, 0, back + 0.13, 0.07, 0.1, 0.31, dark, { part: "gloss" }); }
  block(g, s, 0, y1, back + 0.14, wide + 0.12, 0.07, 0.34, oak, { part: "gloss", skip: "" }); block(g, s, 0, y1 + 0.07, back + 0.15, wide + 0.18, 0.03, 0.38, dark, { part: "gloss" }); block(g, s, 0, y1 - 0.03, back + 0.27, wide - 0.05, 0.02, 0.02, 0xffd090, { lit: 5, skip: "y+z-x+x-" }); block(g, s, 0, y0 - 0.06, back + 0.02, wide, 0.06, 0.05, dark, { part: "gloss" });
  for (const y of rows) { block(g, s, 0, y + 0.002, 0.143, wide - 0.05, 0.034, 0.012, 0x5e3420, { part: "gloss", skip: "x+x-z-" }); for (let i = 1; i < n; i++) block(g, s, -W + i * bay, y - 0.07, back + 0.09, 0.02, 0.07, 0.14, dark, { part: "gloss", skip: "y+z-" }); }
  // prices, a photograph and a postcard, tucked where they'd stay
  for (const y of rows) for (let i = 0; i < n; i++) if (!l.one(3)) { const x = -W + bay * (i + l(0.2, 0.8)), q = on2(s, [x, y + 0.02, 0.15], 0, 0, l(-0.05, 0.05)); face(g, [[-0.032, -0.024, 0], [0.032, -0.024, 0], [0.032, 0.022, 0], [-0.032, 0.022, 0]].map((v) => q.put(v as V3)), q.way([0, 0, 1]), l.pick([0xf4ecd8, 0xf0d860, 0xe8e8e0]), 1, "matt"); block(g, q, l(-0.006, 0.006), -0.008, 0.0005, 0.036, 0.004, 0.001, 0x3a2018, { skip: "y+y-x+x-z-" }); block(g, q, 0, 0.004, 0.0005, 0.026, 0.006, 0.001, 0xb0322c, { skip: "y+y-x+x-z-" }); }
}
/** A shelf's worth of spirits: runs of one kind, gaps where something sold out, and a stack of glasses. */
export const bottleAt = (g: Kit, p: V3, yaw: number, h: number) => { const l = luck(p), s = standing(g, p, yaw); if (l.one(13)) return; if (l.one(12)) { const q = at(p, yaw); for (let i = 0; i < 2; i++) round(g, "gloss", q.put([0, i * 0.05, 0]), [[0.026, 0], [0.036, 0.085], [0.033, 0.085], [0.024, 0.02]], { seg: 9, tint: (_, j) => rgb(j === 1 ? 0xe0f0f0 : j > 1 ? 0x4a3830 : 0x7c9490) }, 1.1); return; } spirit(s, l, h * l(0.94, 1.06), l(0.031, 0.042), { lit: [1.05, 1.25] }); };
/** The front of a counter and what's on it. `s` is on the floor under the middle of it, and `z+` is where people sit. */
export function counter(g: Kit, s: Spot, wide: number, l: Luck) {
  const W = wide / 2, F = 0.24, top = 1.08; hose(g, "metal", [s.put([-W + 0.05, 0.2, F + 0.13]), s.put([W - 0.05, 0.2, F + 0.13])], 0.02, 8, 0xc09a50, { ends: true }); for (let x = -W + 0.25; x < W; x += (wide - 0.5) / 3) { const q = [[x, 0.012, F + 0.01], [x, 0.1, F + 0.03], [x, 0.18, F + 0.11]] as V3[]; hose(g, "metal", q.map(s.put), 0.011, 5, 0x9a7a40); round(g, "metal", s.put([x, 0.2, F + 0.13]), ring(0.012, 0, 0.012), { seg: 6, tint: 0x9a7a40 }); }
  block(g, s, 0, 0.0, F + 0.006, wide, 0.11, 0.014, 0x2c1810, { skip: "y-z-", foot: 0.6 }); block(g, s, 0, 0.93, F + 0.012, wide, 0.05, 0.026, 0x4c2817, { part: "gloss", skip: "z-" });
  // framed panels, so the front isn't one run of planks
  const n = Math.round(wide / 0.85); for (let i = 0; i <= n; i++) block(g, s, -W + 0.03 + (i * (wide - 0.06)) / n, 0.11, F + 0.008, 0.06, 0.82, 0.018, 0x4c2817, { part: "gloss", skip: "y-y+z-", foot: 0.75 });
  // a rail to lean on, worn bright where elbows go
  hose(g, "gloss", [s.put([-W - 0.05, top - 0.012, F + 0.075]), s.put([W + 0.05, top - 0.012, F + 0.075])], 0.022, 8, 0x6a3820, { ends: true });
  const y = top + 0.001, spotAt = (x: number, z: number, yaw = 0) => on2(s, [x, y, z], yaw); taps(g, spotAt(l(-0.35, 0.35), -0.08), l); till(g, spotAt((l.one(2) ? 1 : -1) * (W - 0.35), -0.1, Math.PI + l(-0.2, 0.2))); towel(g, on2(s, [l(0.55, 0.9) * (l.one(2) ? 1 : -1), top + 0.001, 0.3], l(-0.06, 0.06)), l);
  for (let x = -W + 0.4; x < W - 0.1; x += 0.75) { const what = l(), z = l(0.12, 0.2), q = x + l(-0.12, 0.12); if (what < 0.6) drink(g, s.put([q, y, z]), l); if (what > 0.35 && what < 0.5) pint(g, spotAt(q + 0.13, z - 0.05), l, 0.1); if (what > 0.6 && what < 0.75) ashtray(g, spotAt(q, z), l); if (what > 0.8) nuts(g, spotAt(q, z), l); }
}
