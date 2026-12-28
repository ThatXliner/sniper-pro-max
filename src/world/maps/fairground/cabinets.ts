import type { Kit } from "../../kit";
import { DRINK_PARTS, DRINK_SHEET } from "../../marks";
import { blend, luck, near, type Luck } from "../../parts/hand";
import { cross, mix, rgb, sub, unit, type V2, type V3 } from "../../parts/mesh";
import { scrap, write } from "../../parts/odds";
import { DYES, flat, lathe, lump, stamp, tube } from "./quick";

/*
 * The penny arcade's machines. Only the picture: `machine` in stands.ts keeps the plain box that stops you.
 * Everything here is in the cabinet's own metres: back at z 0, looking along +z, x to the right of whoever is losing.
 */

const [CX, CY, CW, CH] = DRINK_PARTS.plain, UV: V2 = [(CX + CW / 2) / DRINK_SHEET, 1 - (CY + CH / 2) / DRINK_SHEET];
/** A flat piece with a light behind it. `lit` 1 is as bright as the room, and past that it glows. The way it faces is worked out from the order, like `flat`. */
export function lit(g: Kit, pts: V3[], tint: number, much: number | number[]) { g.poly("drinks", pts, unit(cross(sub(pts[1]!, pts[0]!), sub(pts[2]!, pts[0]!))), pts.map(() => UV), tint, false, false); const b = g.batches.get("drinks")!; b.fade ??= []; pts.forEach((_, i) => b.fade!.push(typeof much === "number" ? much : much[i]!)); }

/** Side of the cabinet as [z, y], from the back of the foot round the front to the back of the top. */
const SIDE: V2[] = [[0, 0], [0.55, 0], [0.6, 0.09], [0.6, 0.79], [0.84, 0.845], [0.86, 0.905], [0.62, 1], [0.545, 1.44], [0.68, 1.5], [0.68, 1.69], [0.61, 1.75], [0, 1.75]];
const W = 0.34, IN = 0.315, /** up the glass */ SLOPE: V3 = [0, 0.9858, -0.168];

/** 28 by 20 fat dots. `sx` and `sy` count from the bottom left. */
const COLS = 28, ROWS = 20;
type Dot = (x: number, y: number, w: number, h: number, tint: number) => void;
const sprite = (dot: Dot, x: number, y: number, rows: readonly string[], ink: Record<string, number>) => rows.forEach((row, j) => { for (let i = 0; i < row.length; ) { const c = row[i]!; let e = i + 1; while (row[e] === c) e++; if (ink[c] !== undefined) dot(x + i, y + rows.length - 1 - j, e - i, 1, ink[c]!); i = e; } });

interface Game { name: string; body: number; art: number; sign: number; back: number; draw(dot: Dot, l: Luck): void }
const GAMES: Game[] = [
  { name: "INVADED", body: 0x2a2440, art: 0x7fd05a, sign: 0x9af06a, back: 0x070a1c, draw(dot, l) {
    for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) if (!l.one(6)) sprite(dot, 3 + i * 6, 7 + j * 4, j === 2 ? [".xxx.", "x.x.x", "x...x"] : [".x.x.", "xxxxx", "x...x"], { x: [0x7af05a, 0x5ad8f0, 0xf06ad0][j]! });
    sprite(dot, 11 + Math.floor(l(-6, 6)), 1, ["..x..", "xxxxx"], { x: 0xf4f4f4 }); dot(13, 4, 0.5, 2, 0xffe05a); for (const x of [2, 12, 22]) dot(x, 4, 4, 1, 0xe05a3a); dot(1, 18.6, 7, 0.8, 0xf4f4f4); dot(20, 18.6, 6, 0.8, 0xf06a5a); } },
  { name: "LATE BUS", body: 0xb03428, art: 0xf0d8a0, sign: 0xffc85a, back: 0x5ab4f0, draw(dot) {
    dot(0, 0, 28, 10, 0x4a9a4a); dot(19, 14, 4, 4, 0xffe27a); for (const [x, w, h] of [[0, 9, 2], [7, 8, 3], [20, 8, 2]] as V3[]) dot(x, 10, w, h, 0x3a6a8a); for (let y = 0; y < 10; y++) dot(3 + y, y, 22 - y * 2, 1, y % 4 < 2 ? 0x4a4a54 : 0x54545e); for (let y = 0; y < 10; y += 3) dot(13.6, y, 0.8, 1.4, 0xf4f4f4); sprite(dot, 14, 1, [".rrrr.", "rwwwwr", "rrrrrr", "k....k"], { r: 0xe03a2a, w: 0xbfe8ff, k: 0x101010 }); sprite(dot, 10, 7, ["bbb", "k.k"], { b: 0xf0c030, k: 0x101010 }); } },
  { name: "DUCK OFF", body: 0x27707a, art: 0xf2c040, sign: 0xffe27a, back: 0x7ad0f0, draw(dot, l) {
    dot(0, 0, 28, 6, 0x2a7ac0); for (let i = 0; i < 5; i++) dot(i * 6 + (i % 2) * 2, 2 + (i % 3), 3, 0.5, 0x7ac8f0); for (let i = 0; i < 7; i++) dot(i * 4.2, 0, 1.2, 3 + ((i * 5) % 4), 0x2f8a3a); for (const [x, y] of [[3, 5], [12, 5], [19, 12]] as V2[]) sprite(dot, x, y, [".yy..", ".ykyo", "yyyy.", ".yyy."], { y: 0xf8d040, k: 0x201008, o: 0xf07a20 }); const x = 9 + Math.floor(l(0, 5)), y = 9; dot(x, y + 2, 5, 0.6, 0xe02a2a); dot(x + 2.2, y, 0.6, 4.6, 0xe02a2a); dot(1, 18.4, 9, 0.9, 0xffffff); } },
  { name: "GREEDY", body: 0xd09a30, art: 0x2a3a90, sign: 0xffd84a, back: 0x05050c, draw(dot) {
    const wall = 0x3a5aff; for (const [x, y, w, h] of [[0, 0, 28, 0.6], [0, 19.4, 28, 0.6], [0, 0, 0.6, 20], [27.4, 0, 0.6, 20], [4, 4, 7, 0.6], [17, 4, 7, 0.6], [4, 15, 7, 0.6], [17, 15, 7, 0.6], [4, 7.5, 0.6, 4.5], [23.4, 7.5, 0.6, 4.5], [10, 8, 8, 0.6], [10, 8, 0.6, 3.6], [17.4, 8, 0.6, 3.6]] as const) dot(x, y, w, h, wall);
    for (let i = 0; i < 9; i++) dot(12 + i * 1.7, 1.9, 0.7, 0.7, 0xffd8b0); for (let i = 0; i < 6; i++) dot(6.8 + i * 3, 13, 0.7, 0.7, 0xffd8b0); sprite(dot, 6, 0.9, [".yy.", "yyy.", "yy..", "yyyy"], { y: 0xffe02a }); for (const [x, c] of [[12, 0xff4a5a], [20, 0x5af0f0]] as V2[]) sprite(dot, x, 9 + (x % 3) * 2, [".xx.", "xkxk", "xxxx", "x.x."], { x: c, k: 0xffffff }); } },
  { name: "KNITTER 3", body: 0x7c3a68, art: 0xf0a0b8, sign: 0xffa0c8, back: 0x301a48, draw(dot) {
    for (let i = 0; i < 9; i++) for (const e of [0, 1]) dot(4 + i * 2 + (e ? 1 : 0), 3 + (i % 2) + e * 2, 1.2, 3.2, [0xf05a8a, 0xf0d05a, 0x5ad0b0][(i + e) % 3]!); dot(2, 9.4, 21, 0.6, 0xe8e8f0); dot(22, 9, 1.6, 1.4, 0xe03a3a); for (let i = 0; i < 5; i++) dot(6 + i * 3, 10.6 + (i % 2) * 1.4, 1.6, 1.6, 0xf4f4f4); dot(2, 16.8, 24, 1.8, 0x181028); dot(2.4, 17.2, 15, 1, 0x7af05a); } },
];

/** One of them, by number. `dead` has had its last coin. About 420 triangles. */
export function cabinet(g: Kit, i: number, dead = false) {
  const l = luck([0, 1, 0], 71); stamp(g, `cabinet ${i} ${dead}`, (q) => built(q, i, dead, l), [0, 0, 0], { dyes: [rgb(near(l, GAMES[i % GAMES.length]!.body, 0.07))] });
  write(g, String(l.pick([1, 2, 5, 10])), [0, 0.43, COIN + 0.004], [1, 0, 0], [0, 1, 0], 0.045, 0x2a2430, { middle: true });
}
const COIN = 0.6;
/** All but the price, painted in the first of `DYES`. */
function built(g: Kit, i: number, dead: boolean, l: Luck) {
  const G = GAMES[i % GAMES.length]!, trim = blend(G.art, 0xffffff, 0.15), body = DYES[0], dark = 0x17151a, F = (y0: number, z0: number, y1: number, z1: number, tint: number, w = W - 0.006, s: "enamel" | "paint" | "rubber" = "enamel") => flat(g, s, [[-w, y0, z0], [w, y0, z0], [w, y1, z1], [-w, y1, z1]], tint, false);
  // two sides cut from one board, with the edging that comes unstuck
  for (const e of [-1, 1]) {
    const face = (pts: V2[], tint: number, out = 0) => { const p = pts.map(([z, y]): V3 => [e * (W + out), y, z]); flat(g, "enamel", e > 0 ? p.reverse() : p, tint, false); };
    face([[0, 0], [0.55, 0], [0.6, 0.09], [0.6, 0.79], [0.62, 1], [0, 1]], body); face([[0.6, 0.79], [0.84, 0.845], [0.86, 0.905], [0.62, 1]], body); face([[0, 1], [0.62, 1], [0.545, 1.44], [0, 1.44]], body); face([[0, 1.44], [0.545, 1.44], [0.68, 1.5], [0.68, 1.69], [0.61, 1.75], [0, 1.75]], body);
    face([[0.02, 0.3], [0.6, 0.52], [0.6, 0.66], [0.02, 0.44]], G.art, 0.002); face([[0.02, 0.5], [0.6, 0.72], [0.6, 0.76], [0.02, 0.54]], blend(G.art, 0xffffff, 0.5), 0.002); face([[0.1, 0.92], [0.34, 0.86], [0.24, 1.1], [0.44, 1.1], [0.16, 1.5], [0.24, 1.2], [0.08, 1.2]].slice(0, 3) as V2[], G.art, 0.002); face([[0.24, 1.08], [0.46, 1.1], [0.14, 1.52]], G.art, 0.002);
    for (let j = 1; j < SIDE.length - 1; j++) { const [z0, y0] = SIDE[j]!, [z1, y1] = SIDE[j + 1]!, a = e > 0 ? [IN, W + 0.003] : [-W - 0.003, -IN]; flat(g, "rubber", [[a[0]!, y0, z0], [a[1]!, y0, z0], [a[1]!, y1, z1], [a[0]!, y1, z1]], trim, false); }
  }
  F(0, 0.545, 0.09, 0.595, dark, W - 0.006, "rubber"); F(0.09, 0.594, 0.79, 0.594, body); F(0.79, 0.596, 0.845, 0.836, dark); F(0.845, 0.835, 0.905, 0.855, dark); F(0.905, 0.856, 1, 0.616, blend(G.body, 0x100c14, 0.55)); F(1.69, 0.676, 1.75, 0.606, body); F(1.75, 0.61, 1.75, 0, body); F(1.44, 0.543, 1.5, 0.676, dark, W - 0.006, "rubber");
  // the tube, sunk in behind its frame
  const at = (x: number, t: number, deep: number): V3 => [x, mix(1, 1.44, t) + deep * 0.17, mix(0.619, 0.544, t) - deep], S = 0.238, L = 0.09, H = 0.93, D = 0.05, ring: [number, number][] = [[-1, 0], [1, 0], [1, 1], [-1, 1]];
  for (let j = 0; j < 4; j++) { const [a, b] = [ring[j]!, ring[(j + 1) % 4]!], q = ([x, y]: [number, number], inner: boolean) => (inner ? at(x * S, y ? H : L, D) : at(x * (W - 0.006), y, 0)); flat(g, "rubber", [q(a, false), q(b, false), q(b, true), q(a, true)], j === 0 ? 0x4a4650 : 0x2c2a32, false); }
  const spot = (x: number, y: number, deep: number) => at(mix(-S, S, x / COLS), mix(L, H, y / ROWS), D - deep), glow = dead ? 1 : 2.5, done: number[][] = [];
  /** what lies over something else is a hair nearer, so neither shimmers */ const dot: Dot = (x, y, w, h, tint) => { let on = 1; for (const [a, b, c, d, n] of done as [number, number, number, number, number][]) if (x < a + c && a < x + w && y < b + d && b < y + h) on = Math.max(on, n + 1); done.push([x, y, w, h, on]); const up = on * 0.0017; lit(g, [spot(x, y, up), spot(x + w, y, up), spot(x + w, y + h, up), spot(x, y + h, up)], tint, glow); };
  lit(g, [spot(0, 0, 0), spot(COLS, 0, 0), spot(COLS, ROWS, 0), spot(0, ROWS, 0)], dead ? 0x15181c : G.back, dead ? 0.8 : [1.7, 1.7, 2.3, 2.3]);
  if (dead) { lit(g, [spot(16, 0, 0.0018), spot(21, 0, 0.0018), spot(27, ROWS, 0.0018), spot(22, ROWS, 0.0018)], 0x2a3036, 1); const P = [[5, 6.2], [21, 5], [21.8, 13.5], [5.8, 14.6]].map(([x, y]) => spot(x!, y!, 0.004)); scrap(g, P, 0xefe6cc); for (const [x, y] of [[4.6, 13.6], [20.6, 12.6]] as V2[]) scrap(g, [spot(x, y, 0.006), spot(x + 2.4, y + 0.2, 0.006), spot(x + 2.2, y + 1.6, 0.006), spot(x - 0.2, y + 1.4, 0.006)], 0xb89a5a); write(g, "ATE MY", spot(13.3, 11.4, 0.007), [1, 0, 0], SLOPE, 0.052, 0x2a2026, { l, middle: true }); write(g, "COIN", spot(13.3, 7.8, 0.007), [1, 0, 0], SLOPE, 0.06, 0xb02a20, { l, middle: true }); }
  else G.draw(dot, l);
  // the name, lit from behind
  F(1.5, 0.6765, 1.69, 0.6765, dark); lit(g, [[-IN + 0.01, 1.51, 0.678], [IN - 0.01, 1.51, 0.678], [IN - 0.01, 1.68, 0.678], [-IN + 0.01, 1.68, 0.678]], G.sign, dead ? 0.7 : [2.1, 2.1, 1.7, 1.7]); const high = Math.min(0.1, 0.54 / (G.name.length * 0.71)); write(g, G.name, [0.006, 1.591, 0.681], [1, 0, 0], [0, 1, 0], high, 0xffffff, { middle: true, thick: high * 0.2 }); write(g, G.name, [0, 1.595, 0.683], [1, 0, 0], [0, 1, 0], high, blend(G.body, 0x100818, 0.5), { middle: true, thick: high * 0.2 });
  // stick and buttons
  const deck = (x: number, t: number, up = 0): V3 => [x, mix(0.905, 1, t) + up * 0.93, mix(0.856, 0.616, t) + up * 0.37], tilt = 0.376;
  lathe(g, "rubber", deck(-0.17, 0.42), [[0.05, 0], [0.046, 0.007], [0, 0.009]], { seg: 9, pitch: tilt, tint: 0x0c0b0e }); const lean = l(-0.012, 0.012); tube(g, "zinc", [deck(-0.17, 0.42), deck(-0.17 + lean, 0.42, 0.075)], () => 0.007, 5); lump(g, "enamel", deck(-0.17 + lean * 1.2, 0.42, 0.09), [0.026, 0.026, 0.026], () => [0.62, 0.05, 0.04], { seg: 8, rows: 4, whole: true });
  for (let j = 0; j < 4; j++) { const x = 0 + (j % 2) * 0.085 + (j > 1 ? 0.17 : 0) - (j > 1 ? 0.03 : 0), c = [0xe8c030, 0x3a8ad0, 0xd84030, 0x4aa850][(j + i) % 4]!; if (j === 3 && l.one(3)) { lathe(g, "rubber", deck(x, 0.55), [[0.02, 0], [0, 0.002]], { seg: 7, pitch: tilt, tint: 0x050505 }); continue; } lathe(g, "enamel", deck(x, j % 2 ? 0.58 : 0.4), [[0.027, 0], [0.027, 0.006], [0.019, 0.008], [0.018, 0.017], [0, 0.019]], { seg: 8, pitch: tilt, tint: (_, q) => { const v = q < 2 ? 0x1a181c : c; return [16, 8, 0].map((s) => (((v >> s) & 255) / 255) ** 2.2) as V3; } }); }
  // where the money goes: a steel door with two slots, a light, and a cup for what comes back
  const Z = COIN; flat(g, "enamel", [[-0.13, 0.28, Z], [0.13, 0.28, Z], [0.13, 0.62, Z], [-0.13, 0.62, Z]], 0x8a8e96, false); for (const [x0, x1, y0, y1, c] of [[-0.142, 0.142, 0.618, 0.63, 0x3a383e], [-0.142, 0.142, 0.27, 0.282, 0x3a383e], [-0.142, -0.13, 0.27, 0.63, 0x3a383e], [0.13, 0.142, 0.27, 0.63, 0x3a383e], [-0.09, -0.03, 0.32, 0.38, 0x0c0b0e], [0.03, 0.09, 0.32, 0.38, 0x0c0b0e]] as const) flat(g, "rubber", [[x0, y0, Z + 0.003], [x1, y0, Z + 0.003], [x1, y1, Z + 0.003], [x0, y1, Z + 0.003]], c, false);
  for (const e of [-1, 1]) { lit(g, [[e * 0.06 - 0.028, 0.47, Z + 0.004], [e * 0.06 + 0.028, 0.47, Z + 0.004], [e * 0.06 + 0.028, 0.56, Z + 0.004], [e * 0.06 - 0.028, 0.56, Z + 0.004]], 0xe03020, dead ? 0.7 : 2.4); flat(g, "rubber", [[e * 0.06 - 0.004, 0.485, Z + 0.006], [e * 0.06 + 0.004, 0.485, Z + 0.006], [e * 0.06 + 0.004, 0.545, Z + 0.006], [e * 0.06 - 0.004, 0.545, Z + 0.006]], 0x0a0808, false); }
}
