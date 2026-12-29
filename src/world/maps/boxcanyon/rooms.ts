/** What the two crews left about in their base, their tents and the caves of Box Canyon. All of it is only looked at: sheets a few millimetres off a wall, and small things on tables. */
import type { Kit, LooseKind } from "../../kit";
import { lathe, luck } from "../../parts/hand";
import { bottled, LOOSE, loose } from "../../parts/loose";
import { hash, mix, noise, placed, skin, type V2, type V3 } from "../../parts/mesh";
import { bit, board, DARK, GOLD, helmet, lead, ORANGE, TEAL, tin, WHITE } from "./props";
import { bottle } from "../../parts/odds";

type Board = ReturnType<typeof board>;
const PAPER = [0xf4f0e4, 0xece6d4, 0xe4ecea, 0xf2e8c8], INK = 0x2c3034, TAU = Math.PI * 2;
/** Which way is right on a wall, for somebody who looks at it. The name is the way the wall faces. */
const FACES = { "x+": [0, 0, -1], "x-": [0, 0, 1], "z+": [1, 0, 0], "z-": [-1, 0, 0] } as const satisfies Record<string, V3>;
const wall = (g: Kit, side: keyof typeof FACES, at: V3) => board(g, at, [...FACES[side]] as V3), flat = (g: Kit, at: V3, yaw = 0) => board(g, at, [Math.cos(yaw), 0, -Math.sin(yaw)], [-Math.sin(yaw), 0, -Math.cos(yaw)]);
/** A sheet of paper, a little crooked, with a pin in it. */
const sheet = (b: Board, u: number, v: number, w: number, h: number, tint: number, tip: number, out = 0.008) => { const c = Math.cos(tip), s = Math.sin(tip), at = (x: number, y: number): V2 => [u + x * c - y * s, v + x * s + y * c]; b.poly([at(-w / 2, -h / 2), at(w / 2, -h / 2), at(w / 2, h / 2), at(-w / 2, h / 2)], tint, out); return at; };

/** Eight scenes, drawn by somebody who can't. */
function storyboard(g: Kit, b: Board, moon: boolean) {
  b.rect(-1, -0.72, 1, 0.72, 0xb08a5c, 0.004); b.frame(-1.04, -0.76, 1.04, 0.76, 0.05, 0x6a4a34, 0.012); const l = luck(b.P(0, 0), 3), red = moon ? TEAL : ORANGE;
  for (let i = 0; i < 8; i++) {
    const at = sheet(b, -0.74 + (i % 4) * 0.49, i < 4 ? 0.34 : -0.34, 0.42, 0.52, l.pick(PAPER), l(-0.05, 0.05)), o = 0.012, line = (p: V2, q: V2, w = 0.012, t = INK) => b.line(at(...p), at(...q), w, t, o); b.disc(...at(0, 0.235), 0.012, red, 0.016, 5);
    line([-0.17, -0.08], [0.17, -0.08 + l(-0.02, 0.03)]); for (let q = 0; q < 2; q++) line([-0.16, -0.16 - q * 0.045], [l(0, 0.15), -0.16 - q * 0.045], 0.01, 0x8a8a88);
    if (i === 0) b.disc(...at(0.02, 0.08), 0.085, red, o, 10); if (i === 1 || i === 5) { line([-0.07, -0.08], [0, 0.06]); line([0.07, -0.08], [0, 0.06]); b.disc(...at(0, 0.09), 0.05, 0x9aa0a4, o, 6); if (i === 5) { line([-0.03, 0.16], [-0.08, 0.21], 0.016, red); line([0.03, 0.16], [0.08, 0.21], 0.016, red); } }
    if (i === 2 || i === 3 || i === 6) for (const x of i === 3 ? [-0.09, 0.08] : [0]) { line([x, -0.03], [x, 0.05]); line([x, -0.03], [x - 0.04, -0.08]); line([x, -0.03], [x + 0.04, -0.08]); line([x - 0.05, 0.05], [x + 0.05, 0.02]); b.disc(...at(x, 0.085), 0.032, i === 6 ? red : INK, o, 8); }
    if (i === 4) { b.text("?", ...at(0, 0.07), 0.18, red, { out: o }); } if (i === 7) { line([-0.15, -0.05], [0.15, 0.2], 0.03, 0xc03028); line([-0.15, 0.2], [0.15, -0.05], 0.03, 0xc03028); }
  }
}
/** A sky on canvas, for when the real one is the wrong colour. Its middle is the board's. */
function backdrop(g: Kit, b: Board, moon: boolean) {
  const W = 2.75, H = 1.25, l = luck(b.P(0, 0), 4); b.rect(-W, -H, W, H, moon ? 0x14161e : 0xe8a478, 0.03); if (!moon) { b.rect(-W, -0.2, W, 0.35, 0xf0bc90, 0.033); b.rect(-W, -0.55, W, -0.2, 0xf6d0a8, 0.034); }
  const hill = (n: number, v: number, high: number, tint: number, out: number) => { const T: V2[] = Array.from({ length: n + 1 }, (_, i) => [mix(-W, W, i / n), v + high * noise(i * 0.7 + v * 9, n)]); for (let i = 0; i < n; i++) b.poly([[T[i]![0], -H], [T[i + 1]![0], -H], T[i + 1]!, T[i]!], tint, out); };
  if (moon) { for (let i = 0; i < 26; i++) { const u = l(-W + 0.1, W - 0.1), v = l(-0.2, H - 0.1), r = l(0.012, 0.03); b.poly([[u - r, v], [u, v - r], [u + r, v], [u, v + r]], 0xf4f0e0, 0.034); } b.disc(1.1, 0.45, 0.42, 0x2c5c9c, 0.036, 18); for (const [u, v, r] of [[0.98, 0.58, 0.17], [1.24, 0.34, 0.13], [1.02, 0.24, 0.09]] as const) b.disc(u, v, r, 0x4c8a54, 0.04, 6); b.line([0.78, 0.5], [1.3, 0.62], 0.05, 0xf0f4f4, 0.043); b.line([0.86, 0.2], [1.36, 0.28], 0.04, 0xf0f4f4, 0.043); hill(9, -0.95, 0.5, 0x8a8c94, 0.045); hill(7, -1.15, 0.35, 0xb0b2b8, 0.05); }
  else { b.disc(-1.2, 0.62, 0.15, 0xfff4d8, 0.036, 12); b.disc(1.5, 0.75, 0.06, 0xf6d8b4, 0.036, 7); hill(9, -0.75, 0.75, 0xb8603c, 0.045); hill(7, -1.05, 0.5, 0x8e4028, 0.05); }
  // the bit nobody got round to, the timber it's nailed to, and the pot
  b.poly([[W - 0.7, -H], [W, -H], [W, -0.35], [W - 0.2, -0.5], [W - 0.45, -0.85]], 0xe8e0cc, 0.054); b.text("SKY 2/3", W - 0.36, -H + 0.14, 0.11, INK, { out: 0.058 }); for (const v of [-H, H]) b.line([-W - 0.05, v], [W + 0.05, v], 0.07, 0x8a6444, 0.056);
}
/** Nothing here is real, so all of it goes to crumbs. */
const china = (hex: number): LooseKind => ({ ...LOOSE.crockery, bits: LOOSE.crockery.bits.map((b) => ({ ...b, hex })) });
/** Words on a card. The first line is the big one. It comes off the wall when it's shot. */
function card(k: Kit, side: keyof typeof FACES, at: V3, w: number, h: number, lines: string[], tint: number, ink: number, big: number) { loose(k, "card", (g) => { const b = wall(g, side, at), [r, , q] = FACES[side], n: V3 = [q, 0, -r], back: V2[] = [[-w / 2, -h / 2], [-w / 2, h / 2], [w / 2, h / 2], [w / 2, -h / 2]]; g.poly("paint", back.map(([u, v]) => b.P(u, v, 0.002)), n, back, 0xb89a70, false, false); b.rect(-w / 2, -h / 2, w / 2, h / 2, tint, 0.006); b.frame(-w / 2 + 0.04, -h / 2 + 0.04, w / 2 - 0.04, h / 2 - 0.04, 0.02, ink, 0.01); lines.forEach((t, i) => b.text(t, 0, (lines.length / 2 - i - 0.5) * big * 1.5, i ? big * 0.72 : big, ink, { out: 0.012, thick: big * 0.15 })); }); }
const clock = (b: Board, u: number, v: number, name: string, h: number, m: number) => { b.disc(u, v, 0.21, DARK, 0.02, 16); b.disc(u, v, 0.18, 0xf4f0e6, 0.024, 16); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU; b.line([u + Math.cos(a) * 0.14, v + Math.sin(a) * 0.14], [u + Math.cos(a) * 0.17, v + Math.sin(a) * 0.17], 0.016, INK, 0.028); } for (const [a, r, w] of [[h, 0.09, 0.022], [m, 0.14, 0.014]] as const) b.line([u, v], [u + Math.sin(a) * r, v + Math.cos(a) * r], w, INK, 0.03); b.text(name, u, v - 0.31, 0.09, INK, { out: 0.008 }); };
export function mug(k: Kit, p: V3, tint: number) { loose(k, china(tint), (g) => lathe(g, "paint", p, [[0.036, 0], [0.04, 0.09], [0.034, 0.09], [0.032, 0.07], [0, 0.07]], { seg: 8, tint: (_, j) => (j < 3 ? [((tint >> 16) & 255) / 255, ((tint >> 8) & 255) / 255, (tint & 255) / 255] : [0.1, 0.05, 0.03]) })); }

/** The hall and the tower, on their floors at `y` and `y2`. */
export function base(g: Kit, y: number, y2: number) {
  const moon = g.mirrored, main = moon ? TEAL : ORANGE, f = y + 0.012;
  // the room with the beds
  storyboard(g, wall(g, "z-", [11.8, y + 2.2, 94.655]), moon);
  card(g, "z-", [5.85, y + 1.95, 94.655], 1.5, 0.95, ["QUIET PLEASE", "SPACE IS SILENT"], WHITE, main, 0.13);
  card(g, "x-", [13.525, y + 2.85, 89.4], 1.7, 0.5, ["SMALL STEPS ONLY"], main, WHITE, 0.12);
  // the other one: a sky, and the pot it came out of
  backdrop(g, wall(g, "x+", [13.675, y + 1.75, 87.4]), moon); tin(g, [14.1, f, 84.4], moon ? 0x2c5c9c : 0xb8603c); card(g, "x-", [23.655, y + 1.8, 87.6], 0.95, 0.7, ["LUNCH 1 PM", "SOUP - AGAIN"], 0xf0d488, INK, 0.1);
  // where the wall between them runs into the middle of a window
  bit(g, "paint", 13.6, y + 0.95, 83.24, 0.3, 1.4, 0.06, 0x3a4044);
  for (const x of [7.5, 19.5]) { const b = flat(g, [x, f, 84.05]); b.rect(-0.62, -0.36, 0.62, 0.36, 0x4a3a30, 0.004); b.frame(-0.62, -0.36, 0.62, 0.36, 0.05, 0x2c2420, 0.007); b.text(moon ? "NO DUST" : "NO SAND", 0, 0, 0.17, 0xd8b890, { out: 0.009, thick: 0.03 }); }
  // tape on the floor for where to stand, which has been moved
  for (const [x, z, n] of [[6.4, 87.6, "1"], [10.4, 86.6, "2"], [16.2, 90.6, "3"], [21.4, 86.8, "4"]] as const) { const b = flat(g, [x, f, z], hash(x, z)); b.line([-0.2, -0.2], [0.2, 0.2], 0.05, main, 0.005); b.line([-0.2, 0.2], [0.2, -0.2], 0.05, main, 0.007); b.text(n, 0.34, 0, 0.2, WHITE, { out: 0.006, thick: 0.03 }); }
  // the tower: a store, and an office on top
  card(g, "x+", [16.345, y + 1.85, 97], 1.7, 0.8, ["NO REAL", "ASTRONAUTS"], 0xf0c848, INK, 0.2);
  { const b = wall(g, "x+", [16.345, y2 + 2.3, 96.8]); clock(b, -0.62, 0, "HERE", 0.4, 2.1); clock(b, 0, 0, moon ? "MOON" : "MARS", 3.6, 5.2); clock(b, 0.62, 0, "LUNCH", 0.52, 0); }
  { // a chart of somewhere nobody here has been, with string
    const b = wall(g, "x+", [16.345, y2 + 1.75, 101.8]), l = luck([16, y2, 101], 7), P: V2[] = [[-0.7, -0.35], [-0.2, 0.2], [0.35, -0.1], [0.75, 0.4]]; b.rect(-1.05, -0.7, 1.05, 0.7, moon ? 0xc8ccd0 : 0xe0a078, 0.006); b.frame(-1.05, -0.7, 1.05, 0.7, 0.03, 0x6a4a34, 0.012); for (let i = 0; i < 9; i++) { const u = l(-0.9, 0.9), v = l(-0.45, 0.55), r = l(0.04, 0.15); b.disc(u, v, r, moon ? 0xa4a8b0 : 0xc47c54, 0.009, 9); b.disc(u + r * 0.15, v - r * 0.15, r * 0.7, moon ? 0xb8bcc4 : 0xd48c64, 0.011, 7); }
    for (let i = 0; i < 3; i++) b.line(P[i]!, P[i + 1]!, 0.012, 0xc03028, 0.02); P.forEach((p) => b.disc(p[0], p[1], 0.03, 0xc03028, 0.024, 6)); b.text(moon ? "MOON" : "MARS", -0.7, 0.56, 0.12, INK, { out: 0.016 }); b.text("YOU ARE NOT HERE", 0.3, -0.58, 0.075, 0xc03028, { out: 0.016 });
  }
}

/** Something to sit down to: a script, mugs, and what's left on the plates. `yaw` is the table's. */
export function lunch(g: Kit, p: V3, yaw: number, seed: number) { placed(g, p, yaw + Math.PI / 2, () => {
  const b = flat(g, [0, 0, 0]), l = luck([0, seed, 0], 5); mug(g, [-0.5, 0, 0.2], l.pick([ORANGE, TEAL, WHITE])); mug(g, [0.58, 0, -0.18], l.pick([GOLD, WHITE, 0x7a3a2a])); for (const [x, z] of [[-0.28, -0.2], [0.3, 0.22]] as const) loose(g, china(0xf0ece4), (g) => { const b = flat(g, [0, 0, 0]); lathe(g, "paint", [x, 0, z], [[0.07, 0.002], [0.125, 0.016], [0.08, 0.008], [0, 0.008]], { seg: 10, tint: 0xf0ece4 }); b.disc(x + 0.02, -z, 0.045, l.pick([0xc89048, 0x7a9a44, 0xb04028]), 0.013, 6); });
  const at = sheet(b, 0.72, -0.2, 0.21, 0.29, PAPER[seed % 4]!, 0.4, 0.004); for (let i = 0; i < 4; i++) b.line(at(-0.07, 0.07 - i * 0.04), at(0.07 - 0.05 * hash(i, seed), 0.07 - i * 0.04), 0.008, 0x6a6a6a, 0.006); for (const [x, z, hex] of [[0.05, 0.26, 0x5a9a68], [-0.12, 0.22, 0xb87838], [0.16, -0.1, 0xc8e0d4]] as const) loose(g, bottled(hex), (g) => bottle(g, [x, 0, z], l, false, hex));
}); }
/** The table in the big cave, and a line down the middle of the floor so that nobody has to share. */
export function truce(g: Kit, y: number, table: V3) {
  placed(g, table, 0.4, () => { const b = flat(g, [0, 0, 0]), at = sheet(b, 0.02, 0.02, 0.62, 0.44, 0xe8dcc0, 0.08, 0.004); for (let i = 1; i < 3; i++) b.line(at(-0.31, -0.22 + i * 0.147), at(0.31, -0.22 + i * 0.147), 0.004, 0xb0a080, 0.006); b.line(at(-0.24, -0.12), at(-0.05, 0.08), 0.014, ORANGE, 0.007); b.line(at(-0.05, 0.08), at(0.22, 0.02), 0.014, TEAL, 0.007); const x = at(0.22, 0.02); for (const s of [-1, 1]) b.line([x[0] - 0.03, x[1] - 0.03 * s], [x[0] + 0.03, x[1] + 0.03 * s], 0.012, 0xc03028, 0.009);
    sheet(b, -0.38, -0.2, 0.2, 0.28, 0xf4f0e4, -0.3, 0.005); sheet(b, -0.4, -0.17, 0.2, 0.28, 0xece6d4, 0.15, 0.008); mug(g, [0.38, 0, 0.2], ORANGE); mug(g, [0.44, 0, -0.16], TEAL); bit(g, "paint", 0.24, 0.006, 0.24, 0.15, 0.008, 0.008, GOLD, { yaw: 0.5 }); for (let i = 0; i < 5; i++) bit(g, "paint", -0.36 + (i % 3) * 0.05, 0.002 + (i > 2 ? 0.016 : 0), 0.24 + (i % 2) * 0.03, 0.03, 0.016, 0.03, i % 2 ? WHITE : DARK); });
  g.cyl("lampAmber", table[0], table[1] + 0.07, table[2], 0.028, 0.02, 0.07, 6, { solid: false });
  const b = flat(g, [48.4, y, 0.02]); for (let i = 0; i < 9; i++) { const u = -5 + i * 1.16, v = 0.03 * (hash(i, 4) - 0.5); if (i !== 4) b.line([u, v], [u + 1.08, 0.03 * (hash(i, 5) - 0.5)], 0.07, 0xf0ece0, 0.006); }
  const S = flat(g, [44.2, y, 0.9], -Math.PI / 2); S.text("MARS", 0, 0, 0.42, ORANGE, { thick: 0.07, out: 0.006 }); const N = flat(g, [44.2, y, -0.9], -Math.PI / 2); N.text("MOON", 0, 0, 0.42, 0xa8c8d0, { thick: 0.07, out: 0.006 });
}
/** What holds a cave lamp up, and the cable on to the next one. */
export const cord = (g: Kit, p: V3, up: number, next?: V3) => { bit(g, "tyre", p[0], p[1] + 0.3, p[2], 0.016, up, 0.016, 0x2a2624); if (next) lead(g, [p[0], p[1] + 0.34, p[2]], [next[0], next[1] + 0.34, next[2]], 0.12, 0.007, 0x2a2624, 5); };
/** Sand that has blown up against the edge of a floor, all round its end. `at` is the middle of that end, `half` how wide it is each way, and it runs out toward -x. */
export function drift(g: Kit, at: V3, half: number, land: (x: number, z: number) => number, tint: (p: V3) => V3) {
  const N = 15, P = Array.from({ length: N + 1 }, (_, i) => { const a = mix(-2.15, 2.15, i / N), c = -Math.cos(a), s = Math.sin(a), q = Math.min(1.5 / Math.max(0.01, Math.abs(c)), (half - 0.1) / Math.max(0.01, Math.abs(s))), run = 0.9 + 1.1 * noise(i * 0.8, at[2]); return [[q - 0.35, 0.012], [q + 0.06, 0.012], [q + run * 0.5, 0], [q + run, 0]].map(([r, up], j): V3 => { const x = at[0] + 1.5 + c * r!, z = at[2] + s * r!, y = land(x, z); return [x, j < 2 ? at[1] + up! + (x > at[0] ? (x - at[0]) * 0.0 : 0) : j === 2 ? mix(at[1], y, 0.6) + 0.05 : y - 0.02, z]; }); });
  skin(g, "grit", P, { solid: false, soup: false, crease: 0.2, flip: true, tint: (i, j) => tint(P[i]![j]!) });
}
/** What's in the round tent: a rug, a bed that rolls up, and a box for a table. */
export function camp(g: Kit, at: V3, yaw: number, land: (x: number, z: number) => number) { const [X, , Z] = at, c = Math.cos(yaw), s = Math.sin(yaw), put = (x: number, z: number, up: number): V3 => { const u = X + c * x + s * z, v = Z - s * x + c * z; return [u, land(u, v) + up, v]; }, moon = g.mirrored;
  const R = Array.from({ length: 7 }, (_, i) => Array.from({ length: 6 }, (_, j) => put(-1.5 + j * 0.6, -1.45 + i * 0.42, 0.03))); skin(g, "cloth", R.map((r) => r), { solid: false, soup: false, sharp: true, flip: false, tint: (i, j) => (i === 0 || i === 5 || j === 0 || j === 4 ? [0.42, 0.12, 0.1] : (i + j) % 2 ? (moon ? [0.25, 0.42, 0.46] : [0.72, 0.4, 0.2]) : [0.8, 0.7, 0.52]) });
  const b = put(-0.95, -0.35, 0.03); placed(g, b, yaw, () => { bit(g, "cloth", 0, 0, 0, 0.72, 0.1, 1.75, moon ? 0x4a6a74 : 0x8a5a3a, { bevel: 0.03 }); bit(g, "cloth", 0, 0.1, -0.62, 0.52, 0.1, 0.3, 0xe8e0d0, { bevel: 0.03 }); bit(g, "cloth", 0.03, 0.1, 0.3, 0.74, 0.05, 1.05, moon ? 0x9ab4b8 : 0xe0a070, { bevel: 0.02 }); });
  const t = put(0.95, -0.9, 0.03); placed(g, t, yaw + 0.3, () => { bit(g, "wood", 0, 0, 0, 0.5, 0.4, 0.4, 0xb89068); mug(g, [0.12, 0.4, 0.06], ORANGE); const q = flat(g, [-0.08, 0.4, 0]); sheet(q, 0, 0, 0.2, 0.27, 0xf4f0e4, 0.2, 0.004); }); helmet(g, put(0.75, 0.15, 0.03), 0.7, moon ? 0xf0f0ec : ORANGE);
}
/** Words on the back of a board somebody only painted the front of. */
export const back = (g: Kit, side: keyof typeof FACES, at: V3, text: string, high: number, tint: number, struck = false) => { const b = wall(g, side, at), l = luck(at, 6); b.text(text, 0, 0, high, tint, { l, thick: high * 0.16 }); if (struck) b.line([-high * 2.1, -high * 0.12], [high * 2.1, high * 0.2], high * 0.14, 0xc03028, 0.012); };
/** A crate stands level on a slope because somebody pushed timber under the low side. `down` is which way that is along z. */
export function chocks(g: Kit, at: V3, down: 1 | -1) { for (const x of [-0.72, -0.12, 0.3, 0.86]) bit(g, "wood", at[0] + x, at[1] - 0.16, at[2] + down * 0.18 - x * 0.2, 0.13, 0.17, 0.34, 0xa88058, { yaw: 0.2 }); }
