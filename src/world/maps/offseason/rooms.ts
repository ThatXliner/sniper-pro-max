/** What's in the halls. Each piece has its back to a wall and its front to +z of `yaw`. */
import type { Kit } from "../../kit";
import { beam, paint, type V2, type V3 } from "../../parts/forms";
import { instead, lathe, luck, lump, seen } from "../../parts/hand";
import { mix, rgb } from "../../parts/mesh";
import { duck, mug } from "../../parts/odds";
import { place } from "../../parts/plan";
import { aged, disc, flat, pipe, sheet, wheel, words } from "./shape";

const RED = 0xc8503c, CREAM = 0xf2e6cc, TEAL = 0x3f8f94, GOLD = 0xd8a43a, STEEL = 0x9aa0a4, DARK = 0x2a2c30, TAU = Math.PI * 2;
const bare = { solid: false, bevel: 0 } as const, UP: V3 = [0, 1, 0], RIGHT: V3 = [1, 0, 0], FRONT: V3 = [0, 0, 1];
const ring = (u: number, v: number, a: number, b = a, n = 12): V2[] => Array.from({ length: n }, (_, i) => { const q = (i / n) * TAU; return [u + Math.cos(q) * a, v + Math.sin(q) * b]; });
const fit = (say: string, wide: number, most: number) => Math.min(most, wide / ((say.length * 5.6 - 1.6) / 6));

const GAMES: readonly (readonly [string, number, number])[] = [["SOUP WARS", RED, 0xe8c070], ["TIN PANIC", 0x3a5a8a, 0xf0a060], ["LOST DOG", 0x5a8a5a, CREAM], ["MOLE PATROL", 0x7a4a7a, GOLD], ["PARKING", 0x2f6f74, 0xf0d890], ["GOOSE", 0xc87838, CREAM], ["TAKE A SEAT", 0x4a4a6a, 0xe88a70], ["CLAW", 0xa83a40, CREAM]];
/** An old game with a screen, or a glass box of prizes you'll never get. 74 cm wide. */
function machine(g: Kit, u: number, n: number) {
  const [say, hue, ink] = GAMES[n % GAMES.length]!, l = luck([u, 0, 0], n), W = 0.35, side = aged(hue, 0, 0.4, 0.4), off = l.one(3);
  place(g, { x: u }, () => {
    const claw = say === "CLAW", S: V2[][] = claw ? [[[0, 0], [0.7, 0], [0.7, 0.82], [0, 0.82]], [[0, 1.46], [0.7, 1.46], [0.7, 1.74], [0, 1.74]]] : [[[0, 0], [0.68, 0], [0.7, 0.78], [0, 0.78]], [[0, 0.78], [0.7, 0.78], [0.82, 0.86], [0.81, 0.93], [0.54, 1.0], [0, 1.0]], [[0, 1.0], [0.54, 1.0], [0.44, 1.42], [0, 1.42]], [[0, 1.42], [0.44, 1.42], [0.66, 1.5], [0.66, 1.74], [0, 1.74]]];
    for (const p of S) for (const e of [-1, 1]) { const q = (e > 0 ? [...p].reverse() : p).map(([w, h]): V3 => [e * (W + 0.012), h, w]); g.poly("paint", q, [e, 0, 0], q.map((v): V2 => [v[2], v[1]]), hue, false, false); }
    const face = (w0: number, h0: number, w1: number, h1: number, t: number | ReturnType<typeof aged>, s: "paint" | "pane" | "rubber" | "winDim" = "paint", i = 0) => sheet(g, s, [-W + i, W - i].map((x): V3[] => [[x, h0, w0], [x, h1, w1]]), t);
    if (claw) {
      face(0.7, 0.1, 0.7, 0.82, side); face(0.7, 1.46, 0.7, 1.74, ink); for (const e of [-1, 1]) for (const w of [0.03, 0.67]) g.box("paint", e * (W - 0.01), 0.82, w, 0.05, 0.64, 0.05, { ...bare, tint: hue }); face(0.02, 0.82, 0.02, 1.46, 0x5a6a80); sheet(g, "paint", [-W, W].map((x): V3[] => [[x, 0.84, 0.7], [x, 0.84, 0]]), 0x3a4a5a);
      for (let i = 0; i < 6; i++) { const p: V3 = [l(-0.25, 0.25), 0.84, l(0.12, 0.56)]; if (i < 3) duck(g, p, l(0, 6), 1.9, l.pick([0xf2c422, 0xe87a9a, 0x8ac0d8])); else lump(g, "cloth", [p[0], 0.9, p[2]], [0.08, 0.08, 0.08], () => rgb(l.pick([0x7a5238, 0xc84a4a, 0x5a8ab0])), { seg: 7, rows: 2 }); } g.box("enamel", 0, 1.4, 0.36, 0.64, 0.03, 0.04, { ...bare, tint: STEEL }); g.cyl("enamel", 0.08, 1.24, 0.36, 0.012, 0.012, 0.17, 5, { tint: STEEL, caps: false }); for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU; beam(g, paint("enamel", 0xc0c4c4), [0.08, 1.25, 0.36], [0.08 + Math.cos(a) * 0.09, 1.17, 0.36 + Math.sin(a) * 0.09], 0.014); beam(g, paint("enamel", 0xc0c4c4), [0.08 + Math.cos(a) * 0.09, 1.17, 0.36 + Math.sin(a) * 0.09], [0.08 + Math.cos(a) * 0.03, 1.08, 0.36 + Math.sin(a) * 0.03], 0.014); }
      g.box("paint", 0, 0.72, 0.76, 0.5, 0.05, 0.14, { ...bare, tint: ink }); g.box("rubber", 0.16, 0.2, 0.703, 0.24, 0.28, 0.012, { ...bare, tint: DARK }); words(g, "LUCKY", [-0.14, 0.45, 0.706], RIGHT, 0.075, ink);
    } else {
      face(0.68, 0.1, 0.7, 0.78, side); face(0.7, 0.78, 0.82, 0.86, side); face(0.82, 0.86, 0.81, 0.93, DARK); face(0.81, 0.93, 0.54, 1.0, 0x33363c); face(0.44, 1.42, 0.66, 1.5, DARK); face(0.66, 1.5, 0.66, 1.74, ink); face(0.54, 1.0, 0.44, 1.42, DARK, "rubber");
      // the picture, leaning back a little: a few big square dots of it
      const tip = Math.atan2(0.1, 0.42), up: V3 = [0, Math.cos(tip), -Math.sin(tip)], mid: V3 = [0, 1.21, 0.497]; flat(g, off ? "pane" : "paint", mid, RIGHT, up, [[-0.28, -0.17], [0.28, -0.17], [0.28, 0.17], [-0.28, 0.17]], off ? 0xffffff : 0x1c2a3a);
      if (off) { flat(g, "cloth", [0.05, 1.2, 0.505], [0.998, 0.06, 0], up, [[-0.15, -0.08], [0.15, -0.08], [0.15, 0.09], [-0.15, 0.09]], 0xf0e8d0); words(g, "OUT OF", [0.05, 1.235, 0.505], [0.998, 0.06, 0], 0.045, RED); words(g, "ORDER", [0.05, 1.17, 0.52], [0.998, 0.06, 0], 0.045, RED); }
      else { for (let i = 0; i < 12; i++) { const x = Math.floor(l(-6, 6)) * 0.042, v = Math.floor(l(-3, 4)) * 0.042; flat(g, "winDim", mid, RIGHT, up, [[x, v], [x + 0.036, v], [x + 0.036, v + 0.036], [x, v + 0.036]], l.pick([0xffffff, 0xffc060, 0xff8060]), 0.004); } flat(g, "winDim", mid, RIGHT, up, [[-0.27, -0.155], [0.27, -0.155], [0.27, -0.14], [-0.27, -0.14]], 0xffd080, 0.004); }
      // a stick with a ball on it, worn buttons, the slot that ate your money
      pipe(g, "enamel", [[-0.17, 0.96, 0.67], [-0.16, 1.045, 0.68]], FRONT, 0.009, STEEL, { seg: 4 }); lump(g, "paint", [-0.16, 1.055, 0.68], [0.026, 0.026, 0.026], () => rgb(RED), { seg: 7, rows: 2 }); for (let i = 0; i < 4; i++) lathe(g, "paint", [0.02 + (i % 2) * 0.09 + i * 0.03, 0.955 + (i % 2) * 0.018, 0.71 - (i % 2) * 0.07], [[0.026, 0], [0.024, 0.02], [0, 0.022]], { seg: 7, pitch: 0.25, tint: [GOLD, RED, CREAM, GOLD][i]! });
      g.box("enamel", 0, 0.34, 0.7, 0.36, 0.3, 0.02, { ...bare, tint: 0x55585c }); for (const e of [-1, 1]) { g.box("rubber", e * 0.08, 0.5, 0.712, 0.05, 0.06, 0.01, { ...bare, tint: 0xa04030 }); g.box("rubber", e * 0.08, 0.38, 0.712, 0.07, 0.06, 0.008, { ...bare, tint: DARK }); }
    }
    words(g, say, [0, 1.62, claw ? 0.704 : 0.664], RIGHT, fit(say, 0.6, 0.13), claw ? RED : hue); g.box("rubber", 0, 0, 0.34, 0.68, 0.1, 0.62, { ...bare, tint: DARK });
  });
}
const SHAPES = ["TALL", "WIDE", "WISE", "LATE", "YOU", "NOT YOU", "THIN", "MOTHER"] as const;
/** A mirror that tells lies, in a frame that was gold. It bends as you look down it. */
function mirror(g: Kit, u: number, n: number) {
  const W = 0.31, l = luck([u, 0, 0], n), bend = (v: number, w: number) => 0.645 + 0.05 * Math.sin(v * (2.2 + (n % 3) * 1.6) + n) * (1 - (w / W) ** 2 * (n % 2)), gold = aged(n % 2 ? 0xd8a43a : 0xb88848, 0, 0.6, 0.5);
  place(g, { x: u }, () => {
    const lean = (n % 3 - 1) * 0.5, line = 0.62 + (n % 4) * 0.07, show = (x: number, y: number): V3 => { const h = line + x * lean + 0.04 * Math.sin(x * 14 + n), edge = 1 - 0.45 * Math.max(Math.abs(x) / W, Math.abs(y - 0.92) / 0.68) ** 5, c = rgb(y > h ? 0xa8b8bc : 0x7a7468), m = y > h ? 0.86 + 0.3 * Math.min(1, (y - h) / 0.8) : 1.1 - 0.3 * Math.min(1, (h - y) / 0.4); const f = 2.4 * m * edge; return [c[0] * f, c[1] * f, c[2] * f]; };
    sheet(g, "enamel", [-W, -W / 2, 0, W / 2, W].map((x) => Array.from({ length: 13 }, (_, j): V3 => { const v = 0.24 + j * 0.112; return [x, v, bend(v, x)]; })), ([x, y]) => show(x, y), { crease: 0 });
    for (const [u, w] of [[-0.12, 0.05], [0.0, 0.022]] as const) sheet(g, "enamel", [u, u + w].map((x) => Array.from({ length: 7 }, (_, j): V3 => { const v = 0.6 + j * 0.13, q = x + (v - 1) * 0.22; return [q, v, bend(v, q) + 0.005]; })), () => [2.2, 2.3, 2.3], { crease: 0 });
    for (const e of [-1, 1]) { pipe(g, "paint", [[e * (W + 0.03), 0.14, 0.68], [e * (W + 0.03), 1.6, 0.68]], RIGHT, 0.045, gold, { seg: 6 }); lump(g, "paint", [e * (W + 0.03), 1.66, 0.68], [0.05, 0.05, 0.05], () => rgb(GOLD), { seg: 7, rows: 2, whole: true }); }
    pipe(g, "paint", [[-W, 0.2, 0.68], [W, 0.2, 0.68]], UP, 0.045, gold, { seg: 6 }); pipe(g, "paint", [[-W, 1.6, 0.68], [-0.16, 1.68, 0.68], [0, 1.72, 0.68], [0.16, 1.68, 0.68], [W, 1.6, 0.68]], FRONT, 0.045, gold, { seg: 6 });
    g.box("wood", 0, 0, 0.36, 0.72, 0.15, 0.7, { ...bare, tint: 0x6a4a3a }); g.box("wood", 0, 0.15, 0.3, 0.72, 1.5, 0.56, { ...bare, tint: 0x7a5a48 }); const say = SHAPES[n % SHAPES.length]!; words(g, say, [0, 0.076, 0.715], RIGHT, fit(say, 0.5, 0.09), CREAM);
    if (l.one(4)) for (let i = 0; i < 5; i++) { const a = i * 1.3 + 0.4; beam(g, paint("rubber", DARK), [0.08, 1.1, 0.685], [0.08 + Math.cos(a) * 0.2, 1.1 + Math.sin(a) * 0.24, 0.685], 0.005, 0.005); }
  });
}
/** Two rows of four back to back down the middle of the hall: games on one side of the park, mirrors on the other. */
export function island(k: Kit, x: number, y: number, z: number, mirrors: boolean) {
  instead(k, () => k.box(mirrors ? "wood" : "paint", x, y, z, 1.44, 1.72, 3.04, { tint: 0x8a6a58, bevel: 0.02 }), (g) => { for (const e of [-1, 1]) place(g, { x, y, z, yaw: (e * Math.PI) / 2 }, () => { for (let i = 0; i < 4; i++) (mirrors ? mirror : machine)(g, -1.14 + i * 0.76, i + (e > 0 ? 4 : 0)); }); });
}

/** The range along the back of the shooting gallery, up at eye height. 3.4 m wide. */
export function range(k: Kit, x: number, y: number, z: number, yaw: number, tins: boolean) {
  seen(k, (g) => place(g, { x, y, z, yaw }, () => {
    const l = luck([0, 0, 0]), W = 1.7, sky = tins ? 0x5a8a94 : 0x3a6a8a; g.box("wood", 0, 0.92, 0.02, W * 2, 1.7, 0.03, { ...bare, tint: sky }); flat(g, "paint", [0, 0, 0.037], RIGHT, UP, [[-W, 0.95], [W, 0.95], [W, 1.6], [0.9, 1.9], [0.2, 1.55], [-0.6, 1.95], [-W, 1.6]], 0x4a7a54); disc(g, "paint", [1.2, 2.25, 0.038], FRONT, 0.16, 0xf0d070, 12);
    for (const e of [-1, 1]) g.box("paint", e * W, 0.9, 0.19, 0.08, 1.76, 0.36, { ...bare, tint: RED }); g.box("paint", 0, 2.58, 0.2, W * 2 + 0.1, 0.3, 0.42, { ...bare, tint: RED }); for (let i = 0; i < 12; i++) { const a = -W + ((i + 0.5) * W * 2) / 12; flat(g, "cloth", [a, 2.58, 0.415], RIGHT, UP, [[-0.142, 0], [0, -0.17], [0.142, 0]], i % 2 ? CREAM : GOLD); }
    words(g, tins ? "THREE TINS A TRY" : "HIT ONE WIN A FISH", [0, 2.73, 0.413], RIGHT, 0.15, CREAM);
    [0.92, 1.45, 1.96].forEach((h, r) => { g.box("paint", 0, h, 0.16, W * 2 - 0.08, 0.05, 0.27, { ...bare, tint: CREAM }); g.box("paint", 0, h - 0.06, 0.3, W * 2 - 0.08, 0.14, 0.02, { ...bare, tint: [TEAL, GOLD, TEAL][r]! }); });
    if (tins) for (const [h, r] of [[0.97, 3], [1.5, 2], [2.01, 2]] as const) for (const u of [-1.05, 0, 1.05]) { const gone = l.one(5); for (let row = 0; row < r; row++) for (let i = 0; i < r - row; i++) { if (gone && (row || i)) continue; const s = 0.055, p: V3 = [u + (i - (r - row - 1) / 2) * 0.125 + l(-0.008, 0.008), h + row * 0.142, 0.17], hex = l.pick([RED, GOLD, 0x5a7a9a, 0xb8bcc0]); lathe(g, "paint", p, [[s, 0], [s, 0.04]], { seg: 8, tint: 0xb8bcc0 }); lathe(g, "paint", p, [[s + 0.001, 0.04], [s + 0.001, 0.1]], { seg: 8, tint: hex }); lathe(g, "paint", p, [[s, 0.1], [s, 0.14], [0, 0.136]], { seg: 8, tint: 0xb8bcc0 }); } if (gone) lathe(g, "paint", [u + 0.3, h + 0.055, 0.2], [[0.055, 0], [0.055, 0.14], [0, 0.136]], { seg: 8, roll: 1.57, yaw: 0.5, tint: 0xb8bcc0 }); }
    else for (const [h, d] of [[0.97, 1], [1.5, -1], [2.01, 1]] as const) for (let i = 0; i < 7; i++) {
      if (l.one(7)) continue; const u = -1.4 + i * 0.47 + (d > 0 ? 0 : 0.1), hue = l.pick([0xf2c422, 0xe8e0d0, 0xd8843a]), at: V3 = [u, h, 0.17], P = (p: V2[]) => (d > 0 ? p : p.map(([a, b]): V2 => [-a, b]).reverse()); g.box("enamel", u, h, 0.16, 0.02, 0.12, 0.01, { ...bare, tint: STEEL });
      flat(g, "paint", at, RIGHT, UP, P([[-0.15, 0.2], [-0.1, 0.1], [0.1, 0.09], [0.15, 0.17], [0.08, 0.22], [-0.05, 0.19]]), hue); flat(g, "paint", at, RIGHT, UP, ring(d * 0.11, 0.27, 0.06, 0.06, 9), hue, 0.001); flat(g, "paint", at, RIGHT, UP, P([[0.16, 0.25], [0.24, 0.255], [0.16, 0.29]]), 0xd86a28); flat(g, "paint", at, RIGHT, UP, ring(0, 0.15, 0.05, 0.05, 9), RED, 0.003); flat(g, "paint", at, RIGHT, UP, ring(0, 0.15, 0.022, 0.022, 7), CREAM, 0.005); flat(g, "paint", at, RIGHT, UP, ring(d * 0.125, 0.285, 0.01, 0.01, 5), DARK, 0.004);
    }
    // where people missed
    for (let i = 0; i < 26; i++) { const s = l(0.008, 0.016), u = l(-1.6, 1.6), v = l(1.1, 2.5); flat(g, "rubber", [0, 0, 0.041], RIGHT, UP, ring(u, v, s, s, 5), 0x1c1a18); }
  }));
}
/** Prizes in bags, hung up in a row along x. Somebody still feeds them. */
export function goldfish(k: Kit, x: number, y: number, z: number, yaw: number, n: number) {
  seen(k, (g) => place(g, { x, y, z, yaw }, () => { const l = luck([0, 0, 0]); pipe(g, "wood", [[-n * 0.14 - 0.1, 0, 0], [n * 0.14 + 0.1, 0, 0]], UP, 0.018, 0xb08a60, { seg: 5 }); for (const e of [-1, 1]) g.box("rubber", e * n * 0.14, 0, 0, 0.012, 0.9, 0.012, bare); for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * 0.28, d = l(0.18, 0.3), a = l(-0.35, 0.35), c: V3 = [u, -d - 0.12, 0]; g.box("rubber", u, -d, 0, 0.007, d, 0.007, bare); lathe(g, "paint", [u, -d - 0.2, 0], [[0, 0], [0.06, 0.02], [0.082, 0.08], [0.06, 0.16]], { seg: 9, tint: 0x9ac4cc }); lathe(g, "cloth", [u, -d - 0.2, 0], [[0.06, 0.16], [0.014, 0.205], [0.034, 0.245]], { seg: 7, tint: 0xc8dcdc }); const q: V3 = [Math.cos(a), 0, Math.sin(a)], o: V3 = [c[0] - q[2] * 0.086, c[1], c[2] + q[0] * 0.086]; flat(g, "paint", o, q, UP, [[-0.03, 0], [0, -0.016], [0.026, 0], [0, 0.016]], 0xf07828); flat(g, "paint", o, q, UP, [[-0.05, -0.02], [-0.026, 0], [-0.05, 0.02]], 0xf07828); } }));
}

/** Where you'd be served, if anybody were here: a counter with the works on it and the prices up behind. 2 m wide. */
export function servery(k: Kit, x: number, y: number, z: number, yaw: number, donuts: boolean) {
  place(k, { x, y, z, yaw }, () => instead(k, () => k.box("wood", 0, 0, 0.31, 2, 1, 0.62, { tint: 0xc09a78 }), (g) => {
    const l = luck([0, 0, 0]), hue = donuts ? 0x5a8aa0 : RED; for (let i = 0; i < 5; i++) g.box("siding", -0.8 + i * 0.4, 0.08, 0.31, 0.385, 0.86, 0.58, { ...bare, tint: i % 2 ? CREAM : hue }); g.box("rubber", 0, 0, 0.29, 1.94, 0.09, 0.54, { ...bare, tint: DARK }); g.box("woodLight", 0, 0.95, 0.32, 2.06, 0.05, 0.68, { solid: false, bevel: 0.015, tint: 0xd8b48c }); g.box("enamel", 0, 0.935, 0.665, 2.06, 0.03, 0.02, { ...bare, tint: STEEL });
    // the board
    const M: readonly (readonly [string, string])[] = donuts ? [["DONUT", "2"], ["HOT DONUT", "3"], ["DONUT HOLE", "1"], ["YESTERDAY", "0"]] : [["CHIPS", "2"], ["TEA", "1"], ["CHIPS AND TEA", "4"], ["TEA AND CHIPS", "5"]]; g.box("wood", 0, 1.62, 0.02, 1.76, 1.02, 0.04, { ...bare, tint: 0x9a6a48 }); g.box("rubber", 0, 1.67, 0.035, 1.64, 0.92, 0.02, { ...bare, tint: 0x3c4a44 }); M.forEach(([a, b], i) => { const v = 2.42 - i * 0.215, s = fit(a, 1.15, 0.105), w = (a.length * 5.6 - 1.6) * (s / 6); words(g, a, [-0.74 + w / 2, v, 0.047], RIGHT, s, i === 2 ? 0xf0d890 : CREAM); words(g, b, [0.68, v, 0.047], RIGHT, 0.12, i === 2 ? 0xf0d890 : CREAM); for (let j = 0; j < 4; j++) { const u = -0.66 + w + j * 0.09; if (u < 0.56) flat(g, "limewash", [u, v - 0.03, 0.047], RIGHT, UP, [[0, 0], [0.018, 0], [0.018, 0.018], [0, 0.018]], CREAM); } });
    // the till
    g.box("paint", 0.72, 1.0, 0.3, 0.38, 0.14, 0.4, { solid: false, bevel: 0.02, tint: 0x6a7a70 }); g.box("paint", 0.72, 1.14, 0.2, 0.36, 0.2, 0.18, { solid: false, bevel: 0.03, tint: 0x6a7a70 }); flat(g, "pane", [0.72, 1.26, 0.292], RIGHT, UP, [[-0.13, -0.04], [0.13, -0.04], [0.13, 0.04], [-0.13, 0.04]], 0xffffff); words(g, "0", [0.8, 1.26, 0.296], RIGHT, 0.055, 0xf0c060); for (let i = 0; i < 9; i++) g.box("paint", 0.62 + (i % 3) * 0.07, 1.14, 0.34 + Math.floor(i / 3) * 0.055, 0.05, 0.016, 0.038, { ...bare, tint: i === 8 ? RED : CREAM });
    if (donuts) {
      // the machine that drops them, a rack of them, and one somebody started
      g.box("enamel", -0.6, 1.0, 0.28, 0.62, 0.22, 0.44, { solid: false, bevel: 0.03, tint: 0xc8ccc8 }); lathe(g, "enamel", [-0.72, 1.24, 0.26], [[0.05, 0], [0.13, 0.12], [0.15, 0.3], [0.135, 0.31]], { seg: 12, tint: 0xd8dad4 }); g.box("rubber", -0.6, 1.219, 0.28, 0.5, 0.006, 0.34, { ...bare, tint: 0x6a5030 }); for (const e of [0, 1, 2]) lathe(g, "paint", [-0.76 + e * 0.12, 1.1, 0.5], [[0.024, 0], [0.024, 0.025], [0, 0.028]], { seg: 7, pitch: 1.57, tint: [RED, DARK, DARK][e]! });
      lathe(g, "enamel", [0.12, 1.0, 0.34], [[0.17, 0], [0.19, 0.015], [0.175, 0.012], [0, 0.012]], { seg: 14, tint: 0xd8d8d0 }); for (let i = 0; i < 7; i++) { const a = i * 1.05, r = i < 5 ? 0.095 : 0.03, p: V3 = [0.12 + Math.cos(a) * r, 1.034 + (i < 5 ? 0 : 0.045), 0.34 + Math.sin(a) * r]; wheel(g, "cloth", p, [l(-0.15, 0.15), 1, l(-0.15, 0.15)], 0.036, 0.024, 0xb87840, 9, 5); wheel(g, "paint", [p[0], p[1] + 0.012, p[2]], UP, 0.036, 0.018, l.pick([0xe88aa0, 0x5a3424, 0xf0e4d0]), 9, 4); }
    } else {
      // two baskets of fat, a tea urn, mugs, and the vinegar
      g.box("enamel", -0.62, 1.0, 0.3, 0.56, 0.2, 0.46, { solid: false, bevel: 0.025, tint: 0xc8ccc8 }); g.box("enamel", -0.62, 1.2, 0.1, 0.56, 0.18, 0.05, { ...bare, tint: 0xb8bcb8 }); for (const e of [-1, 1]) { const u = -0.62 + e * 0.13; g.box("rubber", u, 1.2, 0.32, 0.2, 0.006, 0.32, { ...bare, tint: 0x5a4a28 }); g.box("enamel", u, 1.17, 0.32, 0.17, 0.07, 0.26, { ...bare, tint: 0x8a8c88 }); beam(g, paint("rubber", DARK), [u, 1.24, 0.45], [u, 1.32, 0.68], 0.025, 0.02); for (let i = 0; i < 9; i++) g.box("paint", u + l(-0.06, 0.06), 1.23 + l(0, 0.02), 0.32 + l(-0.09, 0.09), 0.012, 0.012, 0.07, { ...bare, yaw: l(0, 3), pitch: l(-0.3, 0.3), tint: 0xe8c060 }); lathe(g, "paint", [u, 1.09, 0.53], [[0.026, 0], [0.024, 0.025], [0, 0.028]], { seg: 7, pitch: 1.57, tint: DARK }); }
      lathe(g, "enamel", [0.06, 1.0, 0.28], [[0.13, 0], [0.13, 0.05], [0.145, 0.06], [0.145, 0.4], [0.12, 0.44], [0.03, 0.47], [0.03, 0.5], [0, 0.51]], { seg: 14, tint: 0xd8dad4 }); g.box("enamel", 0.06, 1.1, 0.45, 0.025, 0.03, 0.08, { ...bare, tint: GOLD }); for (const e of [-1, 1]) wheel(g, "rubber", [0.06 + e * 0.17, 1.3, 0.28], FRONT, 0.04, 0.01, DARK, 8, 4); for (let i = 0; i < 4; i++) mug(g, [0.28 + (i % 2) * 0.1, 1.0, 0.24 + Math.floor(i / 2) * 0.13], l); lathe(g, "paint", [-0.24, 1.0, 0.5], [[0.03, 0], [0.032, 0.11], [0.012, 0.15], [0.012, 0.18], [0, 0.182]], { seg: 7, tint: 0x5a3018 });
    }
  }));
}

/** The window you'd pay at, on the wall of the gate: glass gone dusty, a hole to talk through, and what it costs. 2.2 m wide. */
export function tickets(k: Kit, x: number, y: number, z: number, yaw: number, twin: boolean) {
  seen(k, (g) => place(g, { x, y, z, yaw }, () => {
    const hue = twin ? RED : TEAL; g.box("wood", -0.4, 0.98, 0.03, 1.24, 1.06, 0.06, { ...bare, tint: hue }); flat(g, "pane", [-0.4, 1.52, 0.063], RIGHT, UP, [[-0.53, -0.44], [0.53, -0.44], [0.53, 0.44], [-0.53, 0.44]], 0xffffff); flat(g, "rubber", [-0.4, 1.08, 0.065], RIGHT, UP, [[-0.16, 0], [0.16, 0], [0.16, 0.12], [0.08, 0.2], [-0.08, 0.2], [-0.16, 0.12]], DARK); flat(g, "rubber", [-0.4, 1.56, 0.065], RIGHT, UP, ring(0, 0, 0.08, 0.08, 10), DARK); wheel(g, "enamel", [-0.4, 1.56, 0.067], FRONT, 0.085, 0.01, GOLD, 12, 4); for (let i = 0; i < 5; i++) flat(g, "paint", [-0.4, 1.4 + i * 0.04, 0.069], RIGHT, UP, [[-0.075, 0], [0.075, 0], [0.075, 0.008], [-0.075, 0.008]], STEEL);
    g.box("woodLight", -0.4, 0.96, 0.13, 1.34, 0.045, 0.26, { solid: false, bevel: 0.012, tint: 0xd8b48c }); g.box("paint", -0.4, 2.1, 0.05, 1.36, 0.3, 0.05, { ...bare, tint: GOLD }); words(g, "TICKETS", [-0.4, 2.25, 0.077], RIGHT, 0.17, DARK); flat(g, "cloth", [-0.12, 1.68, 0.068], [0.995, -0.1, 0], [0.1, 0.995, 0], [[-0.17, -0.09], [0.17, -0.09], [0.17, 0.09], [-0.17, 0.09]], CREAM); words(g, "BACK IN", [-0.12, 1.72, 0.071], [0.995, -0.1, 0], 0.05, RED); words(g, "SPRING", [-0.125, 1.64, 0.071], [0.995, -0.1, 0], 0.05, RED);
    g.box("paint", 0.72, 1.15, 0.02, 0.72, 1.1, 0.03, { ...bare, tint: CREAM }); g.box("paint", 0.72, 2.05, 0.03, 0.72, 0.2, 0.03, { ...bare, tint: hue }); words(g, "PRICES", [0.72, 2.15, 0.048], RIGHT, 0.1, CREAM); (twin ? [["TALL", "3"], ["SHORT", "2"], ["IN A HAT", "4"], ["GEESE", "0"]] : [["ONE", "2"], ["TWO", "4"], ["THREE", "7"], ["AGAIN", "1"]]).forEach(([a, b], i) => { const v = 1.93 - i * 0.2, s = fit(a!, 0.4, 0.075); words(g, a!, [0.42 + (a!.length * 5.6 - 1.6) * (s / 12), v, 0.038], RIGHT, s, DARK); words(g, b!, [0.99, v, 0.038], RIGHT, 0.1, RED); });
  }));
}
/** A turnstile that only ever turned one way. Its arms reach toward +x. */
export function turnstile(k: Kit, x: number, y: number, z: number, yaw: number) {
  place(k, { x, y, z, yaw }, () => instead(k, () => k.box("paint", 0, 0, 0, 0.32, 1.02, 0.86, { tint: 0x6a7a80 }), (g) => {
    g.box("enamel", 0, 0, 0, 0.3, 0.9, 0.82, { solid: false, bevel: 0.04, tint: 0x9aa8a8 }); g.box("enamel", 0, 0.88, 0, 0.34, 0.14, 0.86, { solid: false, bevel: 0.05, tint: 0xc8ccc8 }); g.box("paint", 0, 0.2, 0, 0.31, 0.12, 0.83, { ...bare, tint: RED }); const c: V3 = [0.19, 0.84, 0]; lathe(g, "enamel", [0.14, 0.84, 0], [[0.1, 0], [0.09, 0.06], [0, 0.08]], { seg: 10, roll: -Math.PI / 2 + 0.5, tint: 0x8a8e90 }); for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU, d: V3 = [0.36 + 0.16 * Math.cos(a), -0.1 - 0.42 * Math.cos(a), 0.46 * Math.sin(a)].map((v, j) => (i ? v : [0.52, 0.02, 0][j]!)) as V3; pipe(g, "enamel", [c, [c[0] + d[0], c[1] + d[1], c[2] + d[2]]], i ? UP : FRONT, 0.022, 0xd0d4d4, { seg: 6, cap: true }); }
    g.box("rubber", 0, 1.02, 0.2, 0.1, 0.004, 0.016, { ...bare, tint: DARK }); for (const e of [-1, 1]) flat(g, "paint", [0, 0.62, e * 0.412], [e, 0, 0], UP, [[-0.05, -0.09], [0.05, -0.09], [0.05, 0.02], [0.1, 0.02], [0, 0.13], [-0.1, 0.02], [-0.05, 0.02]].slice(0, 3).concat([[-0.05, 0.02]]) as V2[], CREAM);
  }));
}

/** A coffin stood up against the wall. Either somebody's home or he left a note. */
export function coffin(k: Kit, x: number, y: number, z: number, yaw: number, home: boolean) {
  place(k, { x, y, z, yaw }, () => instead(k, () => k.box("wood", 0, 0, 0.22, 0.76, 2.04, 0.44, { tint: 0x5a4238 }), (g) => {
    const O: V2[] = [[0.2, 0], [0.36, 1.48], [0.24, 2.02], [-0.24, 2.02], [-0.36, 1.48], [-0.2, 0]], inner = O.map(([u, v]): V2 => [u * 0.86, 0.07 + v * 0.93]), side = aged(0x8a5c44, 0, 0.5, 0.5);
    sheet(g, "wood", [...O, O[0]!].map(([u, v]): V3[] => [[u, v, 0.01], [u, v, 0.42]]), side, { crease: 0.95 }); sheet(g, "paint", [...O, O[0]!].map(([u, v], i): V3[] => { const q = inner[i % 6]!; return [[u, v, 0.42], [q[0], q[1], 0.42]]; }), GOLD, { crease: 0.9 }); sheet(g, "cloth", [...inner, inner[0]!].map(([u, v]): V3[] => [[u, v, 0.42], [u, v, 0.1]]), 0x7a2434, { crease: 0.9 }); flat(g, "cloth", [0, 0, 0.1], RIGHT, UP, inner, 0x8a2a3c);
    for (let i = 0; i < 7; i++) for (const e of [-1, 1]) flat(g, "cloth", [e * 0.12, 0.3 + i * 0.23, 0.106], RIGHT, UP, ring(0, 0, 0.018, 0.018, 5), 0x5a1624);
    // the lid, leaning
    place(g, { x: 0.55, z: 0.06, yaw: 0.12 }, () => { const L = O.map(([u, v]): V2 => [u, v]), tip = 0.1, up: V3 = [0, Math.cos(tip), -Math.sin(tip)]; flat(g, "wood", [0, 0, 0.26], RIGHT, up, L, 0x8a5c44); sheet(g, "wood", [...L, L[0]!].map(([u, v]): V3[] => [0.21, 0.26].map((w) => [u, v * up[1], w + v * up[2]])), 0x7a4e3a, { crease: 0.9 }); const m: V3 = [0, 0, 0.264]; flat(g, "paint", m, RIGHT, up, [[-0.025, 1.0], [0.025, 1.0], [0.025, 1.8], [-0.025, 1.8]], GOLD); flat(g, "paint", m, RIGHT, up, [[-0.16, 1.5], [0.16, 1.5], [0.16, 1.55], [-0.16, 1.55]], GOLD); });
    const bone = 0xe8e0c8, b = rgb(bone); if (home) {
      lathe(g, "paint", [0, 1.54, 0.24], [[0.05, 0], [0.085, 0.05], [0.104, 0.12], [0.092, 0.195], [0.055, 0.24], [0, 0.255]], { seg: 11, tint: bone }); g.box("paint", 0, 1.52, 0.27, 0.11, 0.06, 0.09, { solid: false, bevel: 0.015, tint: bone }); for (const e of [-1, 1]) disc(g, "rubber", [e * 0.042, 1.67, 0.352], FRONT, 0.026, 0x141210, 8); flat(g, "rubber", [0, 1.61, 0.353], RIGHT, UP, [[-0.014, 0], [0.014, 0], [0, 0.03]], 0x141210); for (let i = -2; i < 3; i++) flat(g, "rubber", [i * 0.018, 1.548, 0.317], RIGHT, UP, [[-0.002, -0.02], [0.002, -0.02], [0.002, 0.02], [-0.002, 0.02]], 0x141210);
      g.cyl("paint", 0, 0.92, 0.2, 0.025, 0.02, 0.58, 6, { tint: bone, caps: false }); for (let i = 0; i < 5; i++) { const w = 0.15 - Math.abs(i - 3) * 0.018; pipe(g, "paint", [[-w * 0.4, 1.1 + i * 0.075, 0.18], [-w, 1.08 + i * 0.075, 0.24], [0, 1.05 + i * 0.075, 0.31], [w, 1.08 + i * 0.075, 0.24], [w * 0.4, 1.1 + i * 0.075, 0.18]], UP, 0.011, bone, { seg: 4 }); } lump(g, "paint", [0, 0.92, 0.21], [0.13, 0.07, 0.07], () => b, { seg: 8, rows: 4, whole: true });
      for (const e of [-1, 1]) { for (const [a, c, r] of [[[e * 0.15, 1.42, 0.2], [e * 0.21, 1.14, 0.24], 0.018], [[e * 0.21, 1.14, 0.24], [e * 0.04, 1.02, 0.34], 0.015], [[e * 0.08, 0.9, 0.22], [e * 0.1, 0.5, 0.24], 0.022], [[e * 0.1, 0.5, 0.24], [e * 0.09, 0.12, 0.22], 0.018]] as [V3, V3, number][]) pipe(g, "paint", [a, c], FRONT, r, bone, { seg: 5 }); g.box("paint", e * 0.09, 0.085, 0.27, 0.06, 0.04, 0.17, { ...bare, tint: bone }); } mug(g, [0, 1.02, 0.36], luck([0, 0, 0]), 0xb8402c);
    } else { flat(g, "cloth", [0.01, 1.4, 0.112], [0.998, 0.05, 0], [-0.05, 0.998, 0], [[-0.17, -0.12], [0.17, -0.12], [0.17, 0.12], [-0.17, 0.12]], CREAM); words(g, "AT", [0.01, 1.46, 0.116], [0.998, 0.05, 0], 0.055, DARK); words(g, "LUNCH", [0.012, 1.36, 0.116], [0.998, 0.05, 0], 0.07, DARK); lump(g, "cloth", [0, 0.1, 0.24], [0.13, 0.07, 0.1], () => rgb(0xd8ccb4), { seg: 8, rows: 2 }); }
  }));
}
/** Cobweb across a corner: `c` is where the walls meet the ceiling, `a` and `b` point along them. */
export function web(k: Kit, c: V3, a: V3, b: V3, size: number) {
  seen(k, (g) => {
    const down: V3 = [0, -1, 0], ends = [a, [a[0] * 0.8 + b[0] * 0.12, -0.45, a[2] * 0.8 + b[2] * 0.12], [(a[0] + b[0]) * 0.55, -0.65, (a[2] + b[2]) * 0.55], [b[0] * 0.8 + a[0] * 0.12, -0.45, b[2] * 0.8 + a[2] * 0.12], b] as V3[], P = (i: number, t: number): V3 => ends[i]!.map((v, j) => c[j]! + v * t * size * (i % 2 ? 0.92 : 1)) as V3, th = (p: V3, q: V3, w: number) => { const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], L = Math.hypot(...d) || 1, n: V3 = [(a[0] + b[0]) * 0.6, -0.5, (a[2] + b[2]) * 0.6], s: V3 = [((d[1]! * n[2] - d[2]! * n[1]) / L) * w, ((d[2]! * n[0] - d[0]! * n[2]) / L) * w, ((d[0]! * n[1] - d[1]! * n[0]) / L) * w]; g.poly("cloth", [[p[0] - s[0], p[1] - s[1], p[2] - s[2]], [p[0] + s[0], p[1] + s[1], p[2] + s[2]], [q[0] + s[0], q[1] + s[1], q[2] + s[2]], [q[0] - s[0], q[1] - s[1], q[2] - s[2]]], n, [[0, 0], [0.02, 0], [0.02, 1], [0, 1]], 0xd8d4cc, false, false); }; void down;
    for (let i = 0; i < 5; i++) th(c, P(i, 1), 0.004); for (const t of [0.3, 0.5, 0.7, 0.9]) for (let i = 0; i < 4; i++) { const p = P(i, t), q = P(i + 1, t), m = p.map((v, j) => (v + q[j]!) / 2 + (c[j]! - (v + q[j]!) / 2) * 0.12) as V3; th(p, m, 0.0035); th(m, q, 0.0035); }
  });
}
/** Somebody's uncle, in oils. His eyes don't follow you, he's looking at his nose. */
export function portrait(k: Kit, x: number, y: number, z: number, yaw: number, roll: number) {
  seen(k, (g) => place(g, { x, y, z, yaw }, () => {
    const l = luck([0, 0, 0]), c = Math.cos(roll), s = Math.sin(roll), R: V3 = [c, s, 0], U: V3 = [-s, c, 0], put = (p: V2[], t: number, j: number) => flat(g, "paint", [0, 0, 0.03 + j * 0.0022], R, U, p, t), skin = l.pick([0xd8b090, 0xa8b890, 0xb8a8b8, 0xe0c4a8]), hair = l.pick([0x3a2a24, 0xc8c4bc, 0x8a4a28]), W = 0.27, H = 0.36;
    const outer: V2[] = [[W + 0.07, -H - 0.07], [W + 0.07, H + 0.07], [-W - 0.07, H + 0.07], [-W - 0.07, -H - 0.07]], inn: V2[] = [[W, -H], [W, H], [-W, H], [-W, -H]], at = ([u, v]: V2, w: number): V3 => [R[0] * u + U[0] * v, R[1] * u + U[1] * v, w]; sheet(g, "paint", [0, 1, 2, 3, 0].map((i): V3[] => [at(outer[i]!, 0), at(outer[i]!, 0.035), at([(outer[i]![0] + inn[i]![0]) / 2, (outer[i]![1] + inn[i]![1]) / 2], 0.055), at(inn[i]!, 0.028)]), l.pick([GOLD, 0x7a5a30, 0x5a4038]), { crease: 0.8 });
    put([[-W, -H], [W, -H], [W, H], [-W, H]], l.pick([0x3a4a3c, 0x4a3a34, 0x344050]), 0); put([[-0.22, -H], [0.22, -H], [0.17, -0.16], [0.06, -0.1], [-0.06, -0.1], [-0.17, -0.16]], l.pick([0x2a2630, 0x5a2a2a, 0x2a3a4a]), 1); put([[-0.05, -0.16], [0.05, -0.16], [0.045, 0], [-0.045, 0]], skin, 2); put(ring(0, 0.18, 0.15, 0.14, 12), hair, 2); put(ring(0, 0.1, 0.115, 0.15, 14), skin, 3); const wide = l(0.022, 0.034); for (const e of [-1, 1]) { put(ring(e * 0.045, 0.12, wide, wide, 9), 0xf4f0e4, 4); put(ring(e * 0.034, 0.108, 0.011, 0.011, 7), DARK, 5); put([[e * 0.045 - 0.035, 0.165 - e * 0.008], [e * 0.045 + 0.035, 0.165 + e * 0.008], [e * 0.045 + 0.035, 0.177 + e * 0.008], [e * 0.045 - 0.035, 0.177 - e * 0.008]], hair, 5); } put([[-0.02, 0.05], [0.022, 0.05], [0.008, 0.11], [-0.006, 0.11]], 0xb87a60, 4); if (l.one(2)) put([[-0.075, 0.02], [0, 0.036], [0.075, 0.02], [0.04, 0.055], [-0.04, 0.055]].reverse() as V2[], hair, 5); else put([[-0.04, 0.006], [0.04, 0.014], [0.04, 0.024], [-0.04, 0.016]], 0x7a3430, 5); put([[-0.1, -0.14], [-0.02, -0.17], [-0.02, -0.21], [-0.1, -0.24]], RED, 5); put([[0.02, -0.17], [0.1, -0.14], [0.1, -0.24], [0.02, -0.21]], RED, 5);
  })); void mix;
}
