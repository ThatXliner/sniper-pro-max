import type { Kit, MapPlan } from "../kit";
import { instead, luck, pare, seen } from "../parts/hand";
import { strip } from "../parts/wear";
import { broadleaf } from "../parts/green";
import { skin, skyline, surround } from "../parts/buildings";
import { around, beam, on, paint, solid, type Face, type Rect, type V3 } from "../parts/forms";
import { hung } from "../parts/hung";
import { item, pendant, signboard } from "../parts/inside";
import { barrier } from "../steelwork";
import { MOODS } from "../parts/moods";
import { place, Plan } from "../parts/plan";
import { bridge, stairs, takeoff } from "../parts/ways";
import { BACKING, BRASS, DARK, HALF, HIGH, OAK, shelved, stack, steps, wainscot, wallCase } from "./readingroom/books";
import { chart } from "./readingroom/heaven";
import { boardAt, fine, lug, openBook, paper, on3, pileUp, tome } from "./readingroom/joinery";
import { candles, drawer, glazed, hearth, reading, sitter, store, straightRail, trolley } from "./readingroom/things";
import { felt, swap } from "./readingroom/solids";
import { arcRail, arcWall, chair, desk, dome, drum, lampAt, orrery, polar, ring, spokes, SPRING, world } from "./readingroom/rotunda";

/*
 * One great room. A dome in the middle over the issue desk, a hall of bookstacks either side of it, and two tiers of gallery right round the walls.
 * Laid out for the south hall (z > 0) and turned half way round for the north. Windows are all on the east and books on the west, so you always know which way you face.
 * Ways over: the long side aisles, the middle past the desk, the tops of the stacks, the first gallery and its ring, and the second gallery, from which you can jump to the orrery that hangs under the dome.
 */
const plan = new Plan("turn"), X = 21, END = 34, WALL = 28, L1 = 4.2, L2 = 8.2, G1 = 17, G2 = 18.6, E2 = 31.8;
const wood = paint("wood", OAK), dark = paint("wood", DARK), cream = paint("paint", 0xf8ecd8), iron = paint("enamel", 0x3f6a60);
const WELL: Rect = [5.2, 11.2, 32.3, 33.9], AISLE = 10.4;
/** Where each row of stacks stands, and where it starts. The cross aisle is a jump wide. */
const ROWS = [[3.2, 13.4], [8, 11.2], [12.8, 8.6]] as const, CUT = 18, ON = 20.6, BACK = 25.6;

function half(k: Kit) {
  const hue = plan.by(paint("rosePlaster", 0xd88a78), paint("blue", 0x8ab8a4)), cloth = plan.by(0x9c3434, 0x2f6a58);
  floors(k, cloth); stacks(k); galleries(k, hue); lobby(k, hue, cloth); dressing(k, cloth); fights();
}

// ---------------------------------------------------------------- the room
function floors(k: Kit, cloth: number) {
  k.slab("parquet", -X, X, -0.4, 0, 0, END, { bevel: 0, tint: 0xf4dcc4 });
  for (const [x, w, z0, z1] of [[0, 2.8, 12.6, WALL + 3], [AISLE, 1.6, 12, WALL], [-AISLE, 1.6, 12, WALL]] as const) { k.slab("carpet", x - w / 2, x + w / 2, 0, 0.014, z0, z1, { solid: false, bevel: 0, tint: cloth }); for (const e of [-1, 1]) k.slab("carpet", x + e * (w / 2 - 0.12) - 0.04, x + e * (w / 2 - 0.12) + 0.04, 0.014, 0.018, z0, z1, { solid: false, bevel: 0, tint: 0xd8a850 }); }
  // ceiling, with a big light over the rows on each side
  const lights: Rect[] = [[-14.6, -5.4, 16.5, 25.5], [5.4, 14.6, 16.5, 25.5]];
  for (const r of around([-X, X, 0, END], [[-12.3, 12.3, 0, 12.3], ...lights])) k.slab("paint", r[0], r[1], SPRING, SPRING + 0.4, r[2], r[3], { bevel: 0, tint: 0xf4e4cc });
  for (const [a, b, c, d] of lights) { for (let x = a; x <= b + 0.01; x += (b - a) / 6) k.box("enamel", x, SPRING - 0.1, (c + d) / 2, 0.1, 0.34, d - c, { solid: false, bevel: 0, tint: 0x5a7068 }); for (let z = c; z <= d + 0.01; z += (d - c) / 5) k.box("enamel", (a + b) / 2, SPRING - 0.06, z, b - a, 0.24, 0.08, { solid: false, bevel: 0, tint: 0x5a7068 }); for (const [p, q, s, t] of [[a - 0.35, b + 0.35, c - 0.35, c], [a - 0.35, b + 0.35, d, d + 0.35], [a - 0.35, a, c, d], [b, b + 0.35, c, d]] as const) k.slab("paint", p, q, SPRING - 0.3, SPRING, s, t, { solid: false, tint: 0xe8d0a8, bevel: 0.03 }); }
  for (const x of [-17.6, -3.2, 3.2, 17.6]) k.slab("paint", x - 0.22, x + 0.22, SPRING - 0.34, SPRING, 12.8, END, { solid: false, bevel: 0.03, tint: 0xf0dcbc }); for (const z of [14.2, 28.4]) k.slab("paint", -X, X, SPRING - 0.38, SPRING, z - 0.24, z + 0.24, { solid: false, bevel: 0.03, tint: 0xf0dcbc });
}
function stacks(k: Kit) {
  const names = plan.by(["A - C", "D - F", "G - H", "I - L", "M - N", "O - P"], ["R - S", "T - U", "V - W", "MAPS", "SCORES", "ATLAS"]); let n = 0;
  for (const s of [-1, 1]) for (const [x, z] of ROWS) { const t = names[n++]!; stack(k, s * x, z, CUT, t); stack(k, s * x, ON, BACK, t); }
  steps(k, -9.31, BACK + 0.2, -1, 1); steps(k, 4.49, 18.8, -1, -1);
  // somebody left boards across some of the gaps
  for (const [a, b, z] of [[3.7, 7.5, 23.6], [-7.5, -3.7, 14.8], [8.5, 12.3, 14.8], [-12.3, -8.5, 13.7]] as const) { for (const e of [-0.3, 0, 0.3]) k.slab("woodLight", a - k.rand(0, 0.25), b + k.rand(0, 0.25), HIGH, HIGH + 0.05, z + e - 0.14, z + e + 0.14, { solid: false, bevel: 0.008, tint: k.pick([0xe0c090, 0xd0a878, 0xe8d0a0]) }); k.slab("wood", a, b, HIGH - 0.03, HIGH + 0.02, z - 0.44, z + 0.44, { bevel: 0, tint: OAK }); }
}

// ---------------------------------------------------------------- galleries
function deck(k: Kit, x0: number, x1: number, y: number, z0: number, z1: number, holes: Rect[] = []) { for (const [a, b, c, d] of around([x0, x1, z0, z1], holes)) { k.slab("parquet", a, b, y - 0.2, y, c, d, { bevel: 0, tint: 0xf0d8c0 }); k.slab("paint", a, b, y - 0.3, y - 0.2, c, d, { bevel: 0, tint: 0xf0e0c8 }); } }
/** Edge of a gallery: panels to hide behind at `solid` places, and brass rails between them. Along z at `at` for "z", along x for "x". */
function edge(k: Kit, axis: "x" | "z", at: number, y: number, a: number, b: number, panels: [number, number][], open: [number, number][] = []) {
  const P = (u: number): V3 => (axis === "z" ? [at, y, u] : [u, y, at]), all = [...panels.map((p) => ({ p, kind: 1 })), ...open.map((p) => ({ p, kind: 0 }))].sort((p, q) => p.p[0] - q.p[0]); let from = a;
  for (const { p: [u, v], kind } of [...all, { p: [b, b] as [number, number], kind: 0 }]) {
    if (u - from > 0.15) straightRail(k, P(from), P(u)); from = v; if (!kind) continue; const m = (u + v) / 2, L = v - u, put = (w: number, h0: number, h: number, l: number, p: typeof wood, hard: boolean) => (axis === "z" ? k.box(p.surf, at, y + h0, m, w, h, l, { tint: p.tint, solid: hard, bevel: 0.012 }) : k.box(p.surf, m, y + h0, at, l, h, w, { tint: p.tint, solid: hard, bevel: 0.012 }));
    pare(k, () => put(0.14, 0, 0.94, L, wood, true), ends); put(0.24, 0.92, 0.07, L + 0.06, dark, false); put(0.2, 0, 0.14, L + 0.04, dark, false); const n = Math.max(1, Math.round(L / 0.8)); for (let i = 0; i < n; i++) { const c = u + (L * (i + 0.5)) / n; if (axis === "z") k.box("wood", at, y + 0.24, c, 0.17, 0.56, L / n - 0.2, { solid: false, tint: 0xf4cc9c, bevel: 0 }); else k.box("wood", c, y + 0.24, at, L / n - 0.2, 0.56, 0.17, { solid: false, tint: 0xf4cc9c, bevel: 0 }); }
  }
}
function galleries(k: Kit, hue: ReturnType<typeof paint>) {
  for (const s of [-1, 1]) {
    deck(k, Math.min(s * G1, s * X), Math.max(s * G1, s * X), L1, 0, WALL); deck(k, Math.min(s * G2, s * X), Math.max(s * G2, s * X), L2, 0, END);
    k.slab(iron.surf, s * G1 - 0.08, s * G1 + 0.08, L1 - 0.5, L1 + 0.03, 0, WALL, { bevel: 0, tint: iron.tint, solid: false }); k.slab(iron.surf, s * G2 - 0.07, s * G2 + 0.07, L2 - 0.46, L2 + 0.03, 0, E2, { bevel: 0, tint: iron.tint, solid: false });
    for (const z of [6.2, 11.6, 16.6, 22, 27.2]) { pare(k, () => k.cyl("enamel", s * G1, 0, z, 0.15, 0.12, L1 - 0.3, 12, { tint: iron.tint }), ends); for (const y of [0, L1 - 0.8]) k.cyl("enamel", s * G1, y, z, 0.22, 0.17, 0.26, 12, { solid: false, tint: BRASS }); k.cyl("enamel", s * (G2 + 0.12), L1, z, 0.09, 0.08, L2 - L1 - 0.3, 10, { tint: iron.tint }); for (const e of [-1, 1]) { beam(k, iron, [s * G1, L1 - 1, z], [s * G1, L1 - 0.4, z + e * 0.8], 0.06); beam(k, iron, [s * (G2 + 0.12), L2 - 0.9, z], [s * (G2 + 0.12), L2 - 0.4, z + e * 0.6], 0.05); } beam(k, iron, [s * G1, L1 - 0.4, z], [s * X, L1 - 0.4, z], 0.12, 0.2); }
  }
  deck(k, -X, X, L1, WALL, END, [WELL]); deck(k, -G2, G2, L2, E2, END); k.slab(iron.surf, -G1, G1, L1 - 0.5, L1 + 0.03, WALL - 0.14, WALL + 0.06, { bevel: 0, tint: iron.tint, solid: false }); k.slab(iron.surf, -G2, G2, L2 - 0.46, L2 + 0.03, E2 - 0.07, E2 + 0.07, { bevel: 0, tint: iron.tint, solid: false });
  for (const x of [-13, -6.5, 0, 6.5, 13]) { k.cyl("enamel", x, L1, E2 + 0.12, 0.09, 0.08, L2 - L1 - 0.3, 10, { tint: iron.tint }); }
  // up from the hall on the east, on up from the first gallery on the west
  const [, , h1] = stairs(k, 16.12, 0, 25, "z-", 1.5, L1, { kind: "open", hideStringerEnd: true, m: wood, rails: [1, -1], tint: BRASS }); deck(k, 15.37, G1, L1, h1 - 1.6, h1); straightRail(k, [15.41, L1, h1 - 1.56], [15.41, L1, h1]); straightRail(k, [15.41, L1, h1 - 1.56], [G1, L1, h1 - 1.56]);
  const [, , h2] = stairs(k, -17.8, L1, 26, "z-", 1.35, L2 - L1, { kind: "open", hideStringerEnd: true, m: wood, rails: [1, -1], tint: BRASS }); deck(k, -G2, -17.1, L2, h2 - 1.6, h2); straightRail(k, [-17.14, L2, h2 - 1.56], [-17.14, L2, h2]); straightRail(k, [-G2, L2, h2 - 1.56], [-17.14, L2, h2 - 1.56]);
  // the edges. Panels are where people hold, gaps are where they jump
  edge(k, "z", G1, L1, 0, WALL, [[9.4, 12], [20.6, 23.2]], [[1.4, 3.8], [13.6, 16], [h1 - 1.6, h1]]); edge(k, "z", -G1, L1, 0, WALL, [[4.6, 7.2], [18.4, 20]], [[12.4, 15]]);
  edge(k, "z", G2, L2, 0, E2, [[6, 8.6], [16, 18.6]], [[0, 0.01]]); edge(k, "z", -G2, L2, 0, E2, [[6, 8.6], [13.4, 16]], [[1.4, 3.8], [h2 - 1.6, h2]]);
  edge(k, "x", WALL, L1, -G1, G1, [[-13.6, -10.8], [-1.8, 1.8], [10.8, 13.6]], [[-9.2, -6.8], [6.8, 9.2], [-4.4, -2.2], [2.2, 4.4]]); edge(k, "x", E2, L2, -G2, G2, [[-9, -6], [6, 9]]);
  for (const x of [-8, -3.3, 3.3, 8]) takeoff(k, [x - 0.9, WALL - 0.02], [x + 0.9, WALL - 0.02], L1 + 0.03); takeoff(k, [G1 + 0.04, 13.7], [G1 + 0.04, 15.9], L1 + 0.03); takeoff(k, [-G1 - 0.04, 12.5], [-G1 - 0.04, 14.9], L1 + 0.03);
  straightRail(k, [WELL[0], L1, WELL[2]], [WELL[1], L1, WELL[2]]); straightRail(k, [WELL[0], L1, WELL[2]], [WELL[0], L1, WELL[3]]);
  bridge(k, [11.7, L1 + 0.02, 2.6], [G1 + 0.04, L1 + 0.02, 2.6], { kind: "steel", w: 2.3, tint: 0x3f6a60 }); bridge(k, [-G2 - 0.04, L2 + 0.02, 2.6], [-11.7, L2 + 0.02, 2.6], { kind: "steel", w: 2.3, tint: 0x3f6a60 });
  // the end wall: shelves on every floor, and the side's own colour between
  k.slab(hue.surf, -X, X, 0, SPRING, END, END + 0.5, { bevel: 0, tint: hue.tint }); const f: Face = { k, side: "z-", at: END };
  for (const [a, b] of [[-20.6, -12.4], [-10.8, -3.4], [3.4, 5], [12.2, 20.6]] as const) wallCase(f, a, b, L1, 2.9); for (const [a, b] of [[-20.6, -12.4], [-10.8, -3.4], [3.4, 10.8], [12.4, 20.6]] as const) wallCase(f, a, b, L2, 2.7);
  // and in between: panelling, the founders who gave less, and the world as it was thought to be
  seen(k, (g) => { const e: Face = { ...f, k: g }; for (const [a, b] of [[-12.3, -10.9], [-3.3, 3.3]] as const) { place(g, { y: L1 }, () => panel(e, a, b)); place(g, { y: L2 }, () => panel(e, a, b)); } place(g, { y: L2 }, () => panel(e, 10.9, 12.3));
    chart(g, e, 0, L1 + 2.45, 2.9, 1.45); strip(e, "runoff", -3.3, 3.3, L1 + 3.05, 0.65, { tint: 0x3a2820, strength: 0.5 }); for (const [u, y, h, who] of [[-2.55, L1 + 1.85, 1.15, 31], [2.55, L1 + 1.85, 1.15, 32], [-11.6, L1 + 1.9, 1.2, 33], [6.6, L1 + 1.5, 1.5, 34], [8.7, L1 + 1.35, 1.75, 35], [10.8, L1 + 1.5, 1.5, 36], [-2.2, L2 + 1.85, 1.2, 37], [0, L2 + 1.8, 1.4, 38], [2.2, L2 + 1.85, 1.2, 39], [-11.6, L2 + 1.85, 1.2, 40], [11.6, L2 + 1.85, 1.2, 41]] as const) sitter(g, e, u, y, h, who + plan.by(0, 11)); });
}

// ---------------------------------------------------------------- where each side gets up
function lobby(k: Kit, hue: ReturnType<typeof paint>, cloth: number) {
  const doors = [[0, 2.8], [-AISLE, 2], [AISLE, 2], [-18.8, 1.8], [18.8, 1.8]] as const, H = L1 - 0.3;
  k.wall(hue.surf, "x", WALL + 0.2, -X, X, 0, H, 0.4, doors.map(([at, w]) => ({ at, w, h: 2.7 })), { tint: hue.tint });
  for (const [side, at] of [["z-", WALL], ["z+", WALL + 0.4]] as const) { const f: Face = { k, side, at }; for (const [u, w] of doors) instead(k, () => surround(f, u, 0, w, 2.7, { m: paint("wood", DARK) }), (g) => surround({ ...f, k: g }, u, 0, w, 2.7, { m: paint("wood", DARK), inside: false })); let from = -X; for (const [u, w] of [...doors].sort((a, b) => a[0] - b[0])) { panel(f, from, u - w / 2 - 0.2); from = u + w / 2 + 0.2; } panel(f, from, X); }
  const hall: Face = { k, side: "z-", at: WALL }, inside: Face = { k, side: "z+", at: WALL + 0.4 }, back: Face = { k, side: "z-", at: END }, first = plan.by(0, 2);
  [-15.4, -13.4, -7.2, -3.6, 3.6, 7.2, 13.4, 15.4].forEach((u, i) => { portrait(hall, u, 1.86, i % 2 ? 1.5 : 1.25, first + i); portrait(inside, u, 1.86, i % 2 ? 1.25 : 1.5, first + i + 3); }); [-14.4, -10.4, -1, 12.6].forEach((u, i) => portrait(back, u, 1.9, 1.4, first + i * 2));
  signboard(hall, plan.by("NO RUNNING", "NO SHOUTING"), 0, 3.05, 0.34, { board: paint("paint", 0x2f4a40), ink: 0xf0d890 });
  stairs(k, 5.25, 0, 33.1, "x+", 1.5, L1, { kind: "open", hideStringerEnd: true, m: wood, rails: [-1], tint: BRASS });
  // a card cabinet inside the middle door, so nobody is shot where they stand
  k.slab("wood", -2, 2, 0, 1.5, 30.4, 31, { tint: OAK }); for (const e of [-1, 1]) for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) { seen(k, (g) => drawer(boardAt(g, [-1.76 + i * 0.44, 0.3 + j * 0.32, 30.7 + e * 0.3], e > 0 ? 0 : Math.PI), 0.4, 0.28, luck([i, j, 30 + e], 5))); felt(k, (k) => { k.box("wood", -1.76 + i * 0.44, 0.16 + j * 0.32, 30.7 + e * 0.305, 0.4, 0.28, 0.02, { solid: false, bevel: 0, tint: j % 2 ? 0xffd8a8 : 0xf0c898 }); k.box("enamel", -1.76 + i * 0.44, 0.27 + j * 0.32, 30.7 + e * 0.32, 0.1, 0.05, 0.02, { solid: false, bevel: 0, tint: BRASS }); }); } k.slab("wood", -2.06, 2.06, 1.5, 1.57, 30.34, 31.06, { tint: DARK, bevel: 0.015 }); k.prop("marble_bust_01", -1.2, 1.57, 30.7, Math.PI); lampAt(k, 1.1, 1.57, 30.7, 0); seen(k, (g) => { pileUp(g, [0.1, 1.57, 30.72], 1.4, 6, plan.by(3, 40)); pileUp(g, [-0.3, 1.57, 30.66], 1.9, 3, plan.by(17, 71)); });
  k.slab("carpet", -16, 4.4, 0, 0.012, 31.4, 33.2, { solid: false, bevel: 0, tint: cloth });
  item(k, "lockers", -6, 0, END, Math.PI); item(k, "lockers", -7.8, 0, END, Math.PI); item(k, "bench", -12.6, 0, END, Math.PI); item(k, "sofa", -3, 0, END, Math.PI); item(k, "desk", 14.6, 0, END, Math.PI); for (const x of [17.4, 19.2]) swap(k, (k) => item(k, "shelves", x, 0, END, Math.PI), (g) => place(g, { x, z: END, yaw: Math.PI }, () => store(g))); item(k, "cabinet", 1.4, 0, END, Math.PI); item(k, "bookcase", -16, 0, END, Math.PI); item(k, "bookcase", -17.5, 0, END, Math.PI);
  cart(k, -14.6, 29.6, 0.3); cart(k, 7.2, 29.4, 1.5); for (const [x, z, a] of [[6.6, 31.6, 0.2], [-5.2, 29.2, 0.5]] as const) { k.prop("cardboard_box_01", x, 0, z, a); k.prop("cardboard_box_01", x + 0.5, 0, z + 0.1, a + 0.4); }
  for (const x of [-16, -5.4, 5.4, 15.6]) pendant(k, x, H, 31, 0.35, 30, 0x2f6a58);
}
/** Somebody who gave the library money, `h` tall in a gilt frame. */
function portrait(f: Face, u: number, y: number, h: number, who: number) {
  swap(f.k, (k) => {
    const s: Face = { ...f, k };
    const w = h * 0.78, [ground, coat, skinTone, hair] = ([[0x4a7470, 0x7a3a34, 0xe8b890, 0x5a4030], [0x8a7450, 0x3a4a6a, 0xc08860, 0x2a2420], [0x5a6a88, 0xb89058, 0xf0c8a4, 0xd8d0c4], [0x7a4a48, 0x3a5a48, 0x8a5a40, 0x302824], [0x6a7a5a, 0x5a3a5a, 0xe0b088, 0xb06a38]] as const)[who % 5]!;
    const at = (x: number, lo: number, ww: number, hh: number, o: number, tint: number) => on(s, "cloth", u + x * h, y + lo * h, o, ww * h, hh * h, 0.012, { tint });
    on(s, "enamel", u, y, 0.04, w, h, 0.06, { tint: BRASS, bevel: 0.025 }); at(0, 0.08, 0.62, 0.84, 0.072, ground); at(0, 0.08, 0.5, 0.2, 0.08, coat); at(0, 0.28, 0.36, 0.12, 0.08, coat); at(0, 0.36, 0.1, 0.12, 0.084, skinTone); at(0, 0.3, 0.12, 0.08, 0.088, 0xf4ead4); at(0, 0.46, 0.2, 0.26, 0.088, skinTone); at(0, 0.66, 0.24, 0.1, 0.092, hair); for (const e of [-1, 1]) at(e * 0.11, 0.54, 0.04, 0.16, 0.092, hair);
    on(s, "enamel", u, y - 0.13, 0.015, 0.34, 0.08, 0.02, { tint: BRASS });
  }, (g) => sitter(g, f, u, y, h, who * 2 + (f.at > 0 ? 0 : 1) + Math.abs(Math.round(u * 3)) + plan.by(0, 4)));
}
/** Ends of what stands on the floor and has something on top. */
const ends = (_: number, y: number) => Math.abs(y) > 0.9;
/** Panelling to the height of a hand. */
function panel(f: Face, a: number, b: number) { if (b - a < 0.3) return; pare(f.k, () => { const n = Math.max(1, Math.round((b - a) / 0.9)), p = (b - a) / n; on(f, "wood", (a + b) / 2, 0, 0.02, b - a, 1.5, 0.04, { tint: OAK }); on(f, "wood", (a + b) / 2, 1.5, 0.04, b - a, 0.08, 0.1, { tint: DARK }); on(f, "wood", (a + b) / 2, 0, 0.035, b - a, 0.18, 0.07, { tint: DARK }); for (let i = 0; i < n; i++) on(f, "wood", a + p * (i + 0.5), 0.34, 0.045, p - 0.2, 0.98, 0.03, { tint: 0xf4cc9c }); }, (_, y) => y < -0.9); }
function cart(k: Kit, x: number, z: number, yaw: number) { place(k, { x, z, yaw }, () => { k.slab("wood", -0.55, 0.55, 0.14, 1.05, -0.24, 0.24, { tint: 0xc89068 }); for (const [side, at] of [["z+", 0.24], ["z-", -0.24]] as const) shelved({ k, side, at }, -0.54, 0.54, 0.1, 0.95, 0.1); swap(k, (k) => { for (const a of [-0.46, 0.46]) for (const b of [-0.18, 0.18]) k.cyl("rubber", a, 0.07, b - 0.02, 0.07, 0.07, 0.04, 8, { pitch: Math.PI / 2, solid: false, tint: 0x444444 }); for (const e of [-1, 1]) k.box("enamel", e * 0.6, 0.9, 0, 0.03, 0.03, 0.4, { solid: false, bevel: 0, tint: BRASS }); }, trolley); }); }

// ---------------------------------------------------------------- things to hide behind and look at
/** A bookcase out from the wall, with books on both faces: it makes a bay to read in. */
function bay(k: Kit, s: 1 | -1, z: number, y: number, long = 1.7) { const [a, b] = [Math.min(s * X, s * (X - long)), Math.max(s * X, s * (X - long))]; k.slab("wood", a, b, y, y + 2.3, z - 0.16, z + 0.16, { bevel: 0, tint: BACKING }); for (const [side, at] of [["z+", z + 0.16], ["z-", z - 0.16]] as const) shelved({ k, side, at }, a + (s < 0 ? 0.4 : 0.04), b - (s > 0 ? 0.4 : 0.04), y, 2.3); k.slab("wood", a, b, y + 2.3, y + 2.42, z - 0.34, z + 0.34, { tint: DARK, bevel: 0.02 }); on({ k, side: s > 0 ? "x-" : "x+", at: s * (X - long) }, "wood", z, y, 0.02, 0.6, 2.3, 0.05, { tint: OAK }); }
/** Free-standing case with books on both faces, `half` its length each way from the middle. */
function isle(k: Kit, half: number, high: number) { k.slab("wood", -half, half, 0, high, -0.16, 0.16, { bevel: 0, tint: BACKING }); for (const [side, at] of [["z+", 0.16], ["z-", -0.16]] as const) shelved({ k, side, at }, -half + 0.05, half - 0.05, 0, high); k.slab("wood", -half - 0.04, half + 0.04, high, high + 0.12, -0.34, 0.34, { tint: DARK, bevel: 0.02 }); for (const e of [-1, 1]) k.slab("wood", e * half - 0.03, e * half + 0.03, 0, high, -0.31, 0.31, { tint: OAK, bevel: 0.01 }); k.prop("marble_bust_01", 0, high + 0.12, 0, Math.PI); }
/** Table with lamps and a chair or two pushed back. */
function table(k: Kit, x: number, z: number, y = 0, yaw = 0) { place(k, { x, y, z, yaw }, () => { k.slab("wood", -1.1, 1.1, 0.7, 0.78, -0.5, 0.5, { tint: 0xe8b484, bevel: 0.015 }); pare(k, () => { k.slab("wood", -0.85, 0.85, 0, 0.7, -0.1, 0.1, { tint: DARK, bevel: 0.01 }); for (const e of [-0.9, 0.9]) k.slab("wood", e - 0.05, e + 0.05, 0, 0.7, -0.42, 0.42, { solid: false, tint: OAK, bevel: 0.01 }); }, ends); k.slab("carpet", -0.95, 0.95, 0.775, 0.786, -0.38, 0.38, { solid: false, bevel: 0, tint: 0x3f6a54 }); for (const e of [-0.5, 0.5]) lampAt(k, e, 0.785, 0, 0); k.lamp([0, 2.3, 0], 0xffd8a0, 9, 6); chair(k, -0.5, 0, 0.8, Math.PI + 0.2); chair(k, 0.5, 0, -0.85, 0.15); swap(k, (k) => k.slab("cloth", -0.7, -0.3, 0.786, 0.81, 0.08, 0.34, { solid: false, bevel: 0, tint: 0xf4ead4 }), (g) => { reading(g, [-0.5, 0.787, 0.22], 0); reading(g, [0.5, 0.787, -0.22], Math.PI); }); }); }
/** Glass-topped case for something nobody may touch. */
function vitrine(k: Kit, x: number, y: number, z: number, yaw: number, what: "bust" | "book") { place(k, { x, y, z, yaw }, () => { pare(k, () => k.slab("wood", -0.75, 0.75, 0, 0.92, -0.32, 0.32, { tint: OAK }), ends); k.slab("wood", -0.8, 0.8, 0.92, 0.99, -0.37, 0.37, { tint: DARK, bevel: 0.015 }); for (const e of [-0.38, 0.38]) k.slab("wood", e - 0.3, e + 0.3, 0.2, 0.76, -0.335, 0.335, { solid: false, tint: 0xf4cc9c, bevel: 0 }); if (what === "bust") k.prop("marble_bust_01", 0, 0.99, 0, 0); else { felt(k, (k) => { for (const e of [-1, 1]) k.box("cloth", e * 0.17, 1.02, 0, 0.34, 0.04, 0.44, { roll: e * 0.1, solid: false, bevel: 0, tint: 0xf4ead0 }); k.slab("wood", -0.4, 0.4, 0.985, 1.02, -0.26, 0.26, { solid: false, tint: 0x8c3438, bevel: 0.01 }); }); }
  seen(k, (g) => { const l = luck([0, 0, 0], 8); if (what === "book") { g.slab("carpet", -0.62, 0.62, 0.99, 1.0, -0.26, 0.26, { solid: false, bevel: 0, tint: 0x5a2430 }); openBook(g, [0, 1.0, 0], l(-0.1, 0.1), 1.35, 0x6a3424); glazed(g, 0.99, 1.36, 0.34, 0.6); } else g.box("marble", 0, 0.985, 0, 0.44, 0.045, 0.38, { solid: false, tint: 0x6a6460, bevel: 0.012 }); // the plinth a head stands on
    const b = boardAt(g, [0, 0.5, 0.335], 0); lug(b, "enamel", 0, 0.33, 0.24, 0.07, 0, 0.01, BRASS, 0.003); paper(g, [on3(b, -0.05, 0.305, 0.0115), on3(b, 0.05, 0.305, 0.0115), on3(b, 0.05, 0.355, 0.0115), on3(b, -0.05, 0.355, 0.0115)], [1792, 1664, 128, 64], 0xf4e8d0); }); }); }
function dressing(k: Kit, cloth: number) {
  for (const [s, z] of [[-1, 9.4], [-1, 17], [-1, 24.4], [1, 8], [1, 16], [1, 24]] as const) bay(k, s, z, 0); for (const [s, z] of [[-1, 12], [1, 8], [1, 16], [1, 24]] as const) bay(k, s, z, L1, 1.3);
  for (const [x, z] of [[-19.4, 13.2], [-19.4, 20.7], [19.4, 12], [19.4, 20]] as const) table(k, x, z, 0, Math.PI / 2);
  // under the ends of the rows
  for (const [x, z, a] of [[14.9, 14.6, 0.4], [-14.8, 22.6, 1.3], [-5.6, 21.2, 0.1], [10.6, 12.4, 0.8]] as const) cart(k, x, z, a); vitrine(k, 0, 0, 16.4, 0, "bust"); vitrine(k, 0, 0, 23.4, 0, "book"); vitrine(k, -15.2, 0, 11, Math.PI / 2, "bust"); vitrine(k, 14.9, 0, 9.6, Math.PI / 2, "book");
  vitrine(k, 18.6, L1, 20, Math.PI / 2, "book"); vitrine(k, -18.8, L1, 8.4, Math.PI / 2, "bust"); vitrine(k, -18.8, L1, 16.6, Math.PI / 2, "book"); table(k, -14.6, 30.6, L1); table(k, -5.7, 30.3, L1); table(k, 14.4, 30.4, L1); vitrine(k, 0, L1, 30.2, 0, "bust"); vitrine(k, 19.9, L2, 12, Math.PI / 2, "bust"); vitrine(k, -19.9, L2, 10.6, Math.PI / 2, "bust"); vitrine(k, 0, L2, 33.2, 0, "book"); vitrine(k, 19.9, L2, 23, Math.PI / 2, "book");
  steps(k, 20.1, 29.4, -1, 1, L1, 1.75); // any taller and you duck under the gallery over it
  for (const x of [-12.2, 12.2]) k.drape([x - 1.1, L2 - 0.4, E2 - 0.12], [x + 1.1, L2 - 0.4, E2 - 0.12], [x + 1.1, L1 + 1.6, E2 - 0.12], [x - 1.1, L1 + 1.6, E2 - 0.12], 0.04, [cloth, cloth, 0xd8a850, cloth, cloth], 5, "wall");
  for (const x of [-AISLE, 0, AISLE]) chandelier(k, x, 19.3); world(k, 0, 19.3);
  // a light down every aisle, or the bottom shelves are only a rumour
  for (const x of [-AISLE, -5.6, 0, 5.6, AISLE]) for (const z of [14.6, 23.4]) pendant(k, x, SPRING, z, 7.3, 24, 0x2f6a58);
  for (const z of [9, 19.4]) for (const s of [-1, 1]) pendant(k, s * 19.4, L1 - 0.3, z, 0.3, 26, 0x2f6a58);
  for (const s of [-1, 1]) for (const z of [7, 20]) { pendant(k, s * 19.9, L2 - 0.3, z, 0.3, 22, 0x2f6a58); }
  // things that fell off the shelves
  for (let i = 0; i < 26; i++) { const x = k.rand(-14.5, 14.5), z = k.rand(12.8, 27.4); if (ROWS.some(([r]) => Math.abs(Math.abs(x) - r) < HALF + 0.3)) continue; const yaw = k.rand(0, 3), hide = k.pick([0x8c3428, 0x2f5548, 0xb8803c, 0x3c4a78]); swap(k, (k) => k.box("cloth", x, 0.012, z, 0.2, 0.045, 0.28, { yaw, solid: false, bevel: 0, tint: hide }), (g) => (i % 4 === 1 ? openBook(g, [x, 0.016, z], yaw, 0.95, hide) : tome(g, [x, 0.018, z], yaw, 0.2, 0.28, 0.045, hide, i * 5)));
    if (i % 3 === 0) { const turn = k.rand(0, 3), c = Math.cos(turn), s = Math.sin(turn), P = (a: number, b: number): V3 => [x + 0.3 + a * c + b * s, 0.022, z + 0.2 - a * s + b * c]; swap(k, (k) => k.box("cloth", x + 0.3, 0.012, z + 0.2, 0.22, 0.006, 0.3, { yaw: turn, solid: false, bevel: 0, tint: 0xf4ead4 }), (g) => paper(g, [P(-0.1, 0.14), P(0.1, 0.14), P(0.1, -0.14), P(-0.1, -0.14)], [1792, 1536, 64, 128], 0xfff2d8)); } }
}
/** Brass hoop of candles gone electric. */
function chandelier(k: Kit, x: number, z: number) { const y = 8.4, brass = paint("enamel", BRASS); swap(k, (k) => { for (let i = 0; i < 16; i++) { const P = (n: number, r: number, up: number): V3 => { const a = (n / 16) * Math.PI * 2; return [x + Math.cos(a) * r, y + up, z + Math.sin(a) * r]; }; beam(k, brass, P(i, 1.1, 0), P(i + 1, 1.1, 0), 0.06, 0.1); if (i % 2) { const p = P(i, 1.1, 0); k.cyl("limewash", p[0], p[1], p[2], 0.03, 0.03, 0.16, 6, { solid: false }); k.cyl("lampWarm", p[0], p[1] + 0.16, p[2], 0.05, 0.01, 0.14, 7, { solid: false }); } if (i % 4 === 0) beam(k, brass, P(i, 1.1, 0), [x, y + 1.5, z], 0.03); } k.cyl("enamel", x, y + 1.4, z, 0.03, 0.03, SPRING - y - 1.4, 6, { solid: false, tint: BRASS }); }, (g) => hung(g, [x, SPRING, z], () => candles(g, x, y, z, SPRING), { toll: "lantern", weight: 1.1, most: 0.16, dies: 0.14 })); k.lamp([x, y - 1.2, z], 0xffe0b8, 46, 13); }

// ---------------------------------------------------------------- the middle, and everything outside
function middle(k: Kit) {
  for (const [r0, r1, n] of [[4.6, 6.4, 32], [6.4, 8.8, 32], [8.8, 12.2, 32]] as const) for (let i = 0; i < n; i++) ring(k, (i + Math.round(r0)) % 2 ? paint("marble", 0xf8ece0) : paint("granite", 0xc8a898), r0, r1, 0, 0.016, (i * 360) / n, ((i + 1) * 360) / n, false);
  for (const r of [4.6, 8.8, 12.2]) ring(k, paint("enamel", BRASS), r - 0.04, r + 0.04, 0, 0.02, 0, 360, false);
  drum(k, L1, L2); desk(k); spokes(k); orrery(k, dome(k));
  // banners in the corners of the round, so the top gallery can't watch all of itself at once
  for (const a of [45, 135, 225, 315]) { const c = a < 180 ? 0x9c3434 : 0x2f6a58, l = polar(12.3, a - 8, 0), r = polar(12.3, a + 8, 0); k.drape([l[0], SPRING - 0.1, l[2]], [r[0], SPRING - 0.1, r[2]], [r[0], L2 + 1.15, r[2]], [l[0], L2 + 1.15, l[2]], 0.05, [c, 0xd8a850, c, c, c, 0xd8a850, c], 7, "wall"); }
  // tall double-sided cases on the round's corners: the floor is a set of rooms, not one shooting range
  for (const a of [45, 135, 225, 315]) { const [x, , z] = polar(11.2, a, 0); place(k, { x, z, yaw: Math.PI / 2 - a * Math.PI / 180 }, () => isle(k, 1.3, 2.3)); }
  // ceiling between the round and the square
  for (let i = 0; i < 32; i++) { const at = (n: number): [V3, V3] => { const p = polar(12.15, n * 11.25, SPRING), q = 12.32 / Math.max(Math.abs(p[0]), Math.abs(p[2])); return [p, [p[0] * Math.max(1, q), SPRING, p[2] * Math.max(1, q)]]; }, [a, b] = at(i), [c, d] = at(i + 1), lo = [a, b, d, c], hi = lo.map((v): V3 => [v[0], SPRING + 0.4, v[2]]); solid(k, cream, [lo, hi, ...lo.map((v, q) => [v, lo[(q + 1) % 4]!, hi[(q + 1) % 4]!, hi[q]!])]); }
  // the rings: rails, panels to hide behind, gaps where the bridges land and where you jump to the orrery
  for (const t of [0, 180]) {
    arcRail(k, 11.95, L1, t + 19.5, t + 67); arcRail(k, 11.95, L1, t + 113, t + 180); arcRail(k, 11.95, L1, t, t + 6); arcRail(k, 11.95, L2, t, t + 161); arcRail(k, 11.95, L2, t + 174, t + 180); arcRail(k, 11.95, L1, t + 74, t + 106);
    arcWall(k, 9.2, L1, t + 24, t + 46); arcWall(k, 9.2, L1, t + 100, t + 124); arcRail(k, 9.2, L1, t, t + 24); arcRail(k, 9.2, L1, t + 46, t + 100); arcRail(k, 9.2, L1, t + 124, t + 180);
    for (const q of [0, 90]) { arcRail(k, 9.2, L2, t + q + 12, t + q + 32); arcWall(k, 9.2, L2, t + q + 32, t + q + 58); arcRail(k, 9.2, L2, t + q + 58, t + q + 78); }
  }
  for (const s of [-1, 1]) { takeoff(k, [-1.5, s * 9.1], [1.5, s * 9.1], L2 + 0.03); takeoff(k, [s * 9.1, -1.5], [s * 9.1, 1.5], L2 + 0.03); takeoff(k, [-1.2, s * 6.2], [1.2, s * 6.2], 8.054); takeoff(k, [s * 6.2, -1.2], [s * 6.2, 1.2], 8.054); }
  // east: windows to the garden, three high. West: books, three high, and a fire
  const at = [4, 12, 20, 28].flatMap((z) => [-z, z]), tiers = [[1.1, 3.5], [L1 + 0.95, 7.7], [L2 + 0.95, 11.85]] as const, W = 2.8; skin(k, cream, "z", X + 0.25, -END - 0.5, END + 0.5, 0, SPRING, 0.5, at.flatMap((z) => tiers.map(([lo, hi]) => ({ at: z, w: W, lo, hi })))); const e: Face = { k, side: "x-", at: X };
  pare(k, () => { for (const z of at) for (const [lo, hi] of tiers) {
    instead(k, () => surround(e, z, lo, W, hi - lo, { m: paint("limewash", 0xf0dcb8), sill: true }), (g) => surround({ ...e, k: g }, z, lo, W, hi - lo, { m: paint("limewash", 0xf0dcb8), sill: true, thick: 0.5 })); const n = 5, m = 5; for (let i = 0; i <= n; i++) k.box("enamel", X + 0.3, lo, z - W / 2 + (W * i) / n, 0.05, hi - lo, i % n ? 0.03 : 0.08, { solid: false, bevel: 0, tint: 0x4a5a54 }); for (let j = 0; j <= m; j++) k.box("enamel", X + 0.3, lo + ((hi - lo) * j) / m - 0.02, z, 0.05, j % m ? 0.03 : 0.08, W, { solid: false, bevel: 0, tint: 0x4a5a54 });
    barrier(k, () => k.slab("pane", X + 0.2, X + 0.4, lo - 0.05, hi + 0.05, z - W / 2 - 0.05, z + W / 2 + 0.05, { bevel: 0 }));
  } }, (x) => x > 0.9);
  for (const z of at) { k.slab("wood", X - 0.5, X, 0, 0.5, z - W / 2, z + W / 2, { tint: OAK }); k.slab("carpet", X - 0.48, X - 0.02, 0.5, 0.56, z - W / 2 + 0.04, z + W / 2 - 0.04, { solid: false, tint: z > 0 ? 0x9c3434 : 0x2f6a58, bevel: 0.02 }); }
  const w: Face = { k, side: "x+", at: -X }; k.slab(cream.surf, -X - 0.5, -X, 0, SPRING, -END - 0.5, END + 0.5, { bevel: 0, tint: cream.tint });
  for (const [y, h] of [[0, 3.3], [L1, 3.2], [L2, 2.9]] as const) for (let i = 0; i < 8; i++) { const z0 = -32 + i * 8 + 0.35; if (y === 0) { wallCase(w, z0 + (i === 4 ? 2 : 0), z0 + 7.3 - (i === 3 ? 2 : 0), y, h); } else wallCase(w, z0, z0 + 7.3, y, h); }
  for (const [y, h] of [[0, 3.3], [L1, 3.2], [L2, 2.9]] as const) for (const z of [-24, -16, -8, 0, 8, 16, 24]) wallCase(e, z - 2.3, z + 2.3, y, h);
  for (const [f, s] of [[e, 1.62], [w, 0]] as const) for (let z = -32; z <= 32; z += 8) { const y = f === w && !z ? L1 : 0; on(f, "paint", z + s, y, 0.12, 0.42, SPRING - y, 0.24, { tint: 0xfff0d8, bevel: 0.02 }); } // the chimney comes up in the middle of the west side
  // the bare plaster between the cases on the west side, and the piers
  for (const [y, h] of [[0, 3.7], [L1, 3.6], [L2, 3.3]] as const) { for (const s of [-1, 1]) wainscot(w, Math.min(s * 32.21, s * END), Math.max(s * 32.21, s * END), y, h); for (let z = -32; z <= 32; z += 8) if (z || y) wainscot(w, z - 0.19, z + 0.19, y, h, 0.24); } for (const s of [-1, 1]) wainscot(w, Math.min(s * 0.97, s * 2.3), Math.max(s * 0.97, s * 2.3), 0, 3.7);
  swap(k, (k) => item(k, "hearth", -X, 0, 0, Math.PI / 2), (g) => place(g, { x: -X, yaw: Math.PI / 2 }, () => hearth(g, L1 - 0.3))); portrait({ ...w, at: -X + 0.37 }, 0, 1.98, 1.42, 3); k.slab("carpet", -20.2, -17.6, 0, 0.014, -1.8, 1.8, { solid: false, bevel: 0, tint: 0x9c3434 }); item(k, "sofa", -18, 0, 2, 0 + Math.PI); item(k, "sofa", -18, 0, -2, 0);
  // the town round it, seen through the windows
  k.slab("grass", X + 0.5, 240, -0.7, -0.2, -240, 240, { bevel: 0, solid: false }); for (const z of [-26, -13, 9, 24]) broadleaf(k, [X + 14 + (z % 5), -0.3, z], { h: 9 }); pare(k, () => skyline(k, { clear: [-34, X + 34, -60, 60], deep: 40, count: 34, high: [8, 15], sides: ["x+"] }), (x, y) => x > 0.9 || y < -0.9); // nobody sees the back of the town
  // nobody gets out: the walls and the roof do most of it
  k.clip(-X - 3, -X - 0.4, -1, 28, -END - 3, END + 3); k.clip(X + 0.45, X + 3, -1, 28, -END - 3, END + 3); for (const s of [-1, 1]) k.clip(-X - 3, X + 3, -1, 28, Math.min(s * (END + 0.4), s * (END + 3)), Math.max(s * (END + 0.4), s * (END + 3))); for (const r of around([-X, X, -END, END], [[-12, 12, -12, 12]])) k.clip(r[0], r[1], SPRING + 0.3, 28, r[2], r[3]); k.clip(-13, 13, 23, 28, -13, 13);
}

// ---------------------------------------------------------------- bots
function fights() {
  const far = { marksman: true };
  plan.row(0, {}, [-9.8, 19.6, -10.4, 18.6], [9.9, 19.4, 10.4, 18.4], [1.9, 19.2, 1.4, 18.2], [-1.8, 26.4, -1.2, 25.4], [14.4, 19, 14.4, 17.6], [-14.6, 26.8, -14.6, 25.4], [-19.2, 18.2, -18.4, 16.6], [19, 25.4, 18.2, 23.6], [18.6, 9.4, 18.2, 7.4], [-18.6, 10.8, -18.2, 8.8], [-10.2, 9.4, -9.6, 8.2], [6.6, 10.6, 5.8, 9.6], [1, 11.4, 1.6, 10.4]);
  plan.row(L1, far, [18.2, 11.8, 17.5, 10.6], [18.2, 22.4, 17.5, 21.6], [-18.2, 6.6, -17.5, 5.8], [-12, 29.6, -12, 28.5], [12, 29.6, 12, 28.5], [-0.8, 29.4, -0.8, 28.5]);
  plan.row(L1, {}, [6.4, 9, 7.2, 6.2], [-4.4, 10.4, -3, 9.6]);
  plan.row(L2, far, [19.8, 7, 19.1, 7], [-19.8, 14.8, -19.1, 14.8], [8.6, 7.2, 6.9, 6.9], [-7.6, 32.8, -7.6, 32.2]);
}
const through = (...l: V3[]): V3[] => [...l, ...l.map((p) => plan.twinOf(p)).reverse()];
const library: MapPlan = {
  id: "readingroom", sound: { music: "quarry", bed: "annex", space: { open: { ir: "ir_hall", wet: 0.34 }, shut: 0.42 } },
  bounds: { min: [-21, -2, -34], max: [21, 12.6, 34] },
  sky: { ...MOODS.morning.sky, sunAzimuth: 1.35, sunColor: [15, 12, 8], skyScale: 1.5 },
  look: { ...MOODS.indoorWarm.look, exposure: 1.02, fogTint: [1, 0.97, 0.92], gain: [0.99, 1, 1.05], saturation: 1.04 },
  wide: { cell: 0.5, roof: 9, reach: 1 }, uniform: { enemy: 0xc85a40, friend: 0x3f8a9c },
  lanes: plan.lanes(
    through([-3.6, 0, 32], [-3, 0, 29.6], [0, 0, 29.3], [1.4, 0, 27], [1.7, 0, 20], [1.4, 0, 13], [6.4, 0, 1.6]),
    [[-9, 0, 31], [-AISLE, 0, 28.6], [-AISLE, 0, 26.6], [-15.4, 0, 20], [-15.6, 0, 10], [-15, 0, 0], [-15, 0, -8], [-13.9, 0, -18], [-14.3, 0, -26.8], [-AISLE, 0, -27.2], [-AISLE, 0, -29.4], [-9, 0, -31]],
    through([12, 0, 31], [AISLE, 0, 28.6], [AISLE, 0, 26.8], [AISLE, 0, 19], [8, 0, 9.8], [9, 0, 1]),
    [[4, 0, 31.8], [5, 0, 33.1], [11.8, L1, 33.1], [14, L1, 29], [18, L1, 27], [18, L1, 14], [18, L1, 4], [16.6, L1, 2.6], [11.4, L1, 2.6], [7.4, L1, 7.6], [0, L1, 10.6], [-7.4, L1, 7.6], [-10.6, L1, 0], [-11.4, L1, -2.6], [-16.6, L1, -2.6], [-18, L1, -4], [-18, L1, -14], [-18, L1, -27], [-14, L1, -29], [-11.8, L1, -33.1], [-5, 0, -33.1], [-4, 0, -31.8]],
    [[-14, 0, 32], [-18.8, 0, 28.2], [-18.2, 0, 22], [-18.2, 0, 12], [-16, 0, 0], [-18, 0, -12], [-18, 0, -22], [-18.8, 0, -28.2], [-13, 0, -31]],
  ),
  spawns: plan.spawns([[-14.6, 0, 32.4], [-12.4, 0, 31.2], [-7.6, 0, 31.4], [-4.6, 0, 32.4], [3.6, 0, 31.6], [13.4, 0, 31.4], [15.6, 0, 30.2], [-16.4, 0, 30]]),
  posts: plan.posts, menu: { pos: [2.6, 9.1, 27.4], look: [-0.6, 5.6, 0] },
  ambience: [{ cue: "wind", at: [0, 12, 0], radius: 26, gain: 0.35 }, { cue: "creak", at: [0, 8, 0], radius: 14, gain: 0.5 }, { cue: "aircon", at: [0, 3, 31], radius: 14, gain: 0.25 }, { cue: "aircon", at: [0, 3, -31], radius: 14, gain: 0.25 }],
  build: (k) => fine(k, () => plan.build(k, half, middle)),
};
export default library;
