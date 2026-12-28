/** The small buildings and boards that stand about outside. Each has its front to +z of `yaw`, or says otherwise. */
import type { Kit } from "../../kit";
import { around, beam, paint, type V2, type V3 } from "../../parts/forms";
import { instead, lathe, luck, near, seen } from "../../parts/hand";
import { mix } from "../../parts/mesh";
import { weeds } from "../../parts/used";
import { place } from "../../parts/plan";
import { aged, curve, disc, flat, pipe, sheet, wheel, words } from "./shape";

const RED = 0xc8503c, CREAM = 0xf2e6cc, TEAL = 0x3f8f94, GOLD = 0xd8a43a, STEEL = 0x9aa0a4, DARK = 0x2a2c30, TAU = Math.PI * 2;
const bare = { solid: false, bevel: 0 } as const, UP: V3 = [0, 1, 0], RIGHT: V3 = [1, 0, 0], FRONT: V3 = [0, 0, 1];
const nails = (g: Kit, at: V3, n: readonly V2[]) => { for (const [u, v] of n) flat(g, "enamel", [at[0] + u, at[1] + v, at[2]], RIGHT, UP, [[-0.014, -0.014], [0.014, -0.014], [0.014, 0.014], [-0.014, 0.014]], 0x4a4844); };
/** Boards up the corners of a hut, and one round its foot. Half sizes `w` and `d`. */
function corners(g: Kit, w: number, d: number, high: number, tint: number) { for (const a of [-1, 1]) for (const b of [-1, 1]) g.box("paint", a * (w - 0.03), 0, b * (d - 0.03), 0.1, high, 0.1, { ...bare, tint }); for (const e of [-1, 1]) { g.box("paint", 0, 0, e * (d + 0.005), w * 2 - 0.1, 0.16, 0.03, { ...bare, tint }); g.box("paint", e * (w + 0.005), 0, 0, 0.03, 0.16, d * 2 - 0.1, { ...bare, tint }); } }
/** Louvres in a frame, facing +z. */
function louvre(g: Kit, x: number, y: number, z: number, w: number, h: number, tint: number) { g.box("rubber", x, y, z, w, h, 0.012, { ...bare, tint: DARK }); const n = Math.round(h / 0.085); for (let i = 0; i < n; i++) g.box("paint", x, y + 0.02 + (i * (h - 0.03)) / n, z + 0.022, w - 0.04, 0.06, 0.012, { ...bare, pitch: -0.6, tint }); for (const e of [-1, 1]) g.box("paint", x + (e * w) / 2, y - 0.03, z + 0.015, 0.05, h + 0.06, 0.05, { ...bare, tint }); for (const v of [-0.03, h - 0.02]) g.box("paint", x, y + v, z + 0.015, w, 0.05, 0.05, { ...bare, tint }); }

/** Put your face through the hole. The holes are round now, and somebody can paint, a bit. */
export function photo(k: Kit, x: number, y: number, z: number, yaw: number, twin = 0) {
  const holes = [[-0.53, 1.59, 0.19], [0.47, 1.325, 0.175]] as const;
  place(k, { x, y, z, yaw }, () => instead(k, () => { for (const [a, b, c, d] of around([-1.1, 1.1, 0, 2.1], [[-0.72, -0.34, 1.4, 1.78], [0.3, 0.64, 1.15, 1.5]])) k.slab("paint", a, b, c, d, -0.03, 0.03, { tint: 0x7ab0b8, bevel: 0 }); for (const e of [-1, 1]) beam(k, paint("wood", 0xb09878), [e * 0.8, 1.7, -0.04], [e * 0.8, 0, -0.8], 0.07, 0.07); }, (g) => {
    const sky = twin ? 0xe8b48a : 0x8ac0c8, sea = twin ? 0x4a7a50 : 0x3a7f94, squares = holes.map(([u, v, r]) => [u - r - 0.03, u + r + 0.03, v - r - 0.03, v + r + 0.03] as [number, number, number, number]);
    // the board both sides, with a ring of paint round each hole that runs from its square corners to the circle
    for (const s of [1, -1]) { const o: V3 = [0, 0, s * 0.024], R: V3 = [s, 0, 0], hue = s > 0 ? sky : 0xb8a080, m = s > 0 ? "paint" : "wood"; for (const [a, b, c, d] of around([-1.1, 1.1, 0.02, 2.1], squares)) flat(g, m, o, R, UP, s > 0 ? [[a, c], [b, c], [b, d], [a, d]] : [[-b, c], [-a, c], [-a, d], [-b, d]], hue);
      holes.forEach(([u, v, r]) => { const h = r + 0.03, q = (i: number): V2 => { const a = (i / 16) * TAU, c = Math.cos(a), t = Math.sin(a), f = h / Math.max(Math.abs(c), Math.abs(t)); return [c * f, t * f]; }; for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, b = ((i + 1) / 16) * TAU, [A, B] = [q(i), q(i + 1)], P: V2[] = [[u + A[0], v + A[1]], [u + B[0], v + B[1]], [u + Math.cos(b) * r, v + Math.sin(b) * r], [u + Math.cos(a) * r, v + Math.sin(a) * r]]; flat(g, m, o, R, UP, s > 0 ? P.reverse().map(([x0, y0]): V2 => [x0, y0]).reverse() : P.map(([x0, y0]): V2 => [-x0, y0]).reverse(), hue); } }); }
    for (const [u, v, r] of holes) sheet(g, "wood", Array.from({ length: 17 }, (_, i) => { const a = (i / 16) * TAU; return [-0.024, 0.024].map((w): V3 => [u + Math.cos(a) * r, v + Math.sin(a) * r, w]); }), 0xd0b088);
    for (const e of [-1, 1]) g.box("paint", e * 1.1, 0, 0, 0.07, 2.14, 0.08, { ...bare, tint: CREAM }); g.box("paint", 0, 2.1, 0, 2.27, 0.07, 0.09, { ...bare, tint: CREAM });
    const at: V3 = [0, 0, 0.026], put = (pts: V2[], t: number, j = 1) => flat(g, "paint", at, RIGHT, UP, pts, t, j * 0.0022), oval = (u: number, v: number, a: number, b: number, t: number, j = 1, n = 12) => put(Array.from({ length: n }, (_, i): V2 => { const q = (i / n) * TAU; return [u + Math.cos(q) * a, v + Math.sin(q) * b]; }), t, j);
    // the sun, and the hills or the sea along the foot
    oval(0.02, 1.86, 0.13, 0.13, 0xf0d070); put([[-1.06, 0.02], [1.06, 0.02], [1.06, 0.34], [0.5, 0.42], [-0.2, 0.36], [-1.06, 0.44]], sea);
    if (!twin) {
      // the strong man, and the thing he's lifting
      const [u, v] = [-0.53, 1.59], skin = 0xe8b890; put([[u - 0.08, 1.32], [u + 0.08, 1.32], [u + 0.08, 1.44], [u - 0.08, 1.44]], skin, 2); put([[u - 0.16, 0.76], [u + 0.16, 0.76], [u + 0.3, 1.2], [u + 0.22, 1.36], [u - 0.22, 1.36], [u - 0.3, 1.2]], RED, 3); for (const h of [0.84, 0.98, 1.12]) put([[u - 0.2, h], [u + 0.2, h], [u + 0.22, h + 0.06], [u - 0.22, h + 0.06]], CREAM, 4);
      for (const e of [-1, 1]) { const f = (p: V2[]) => (e > 0 ? p : p.map(([a, b]): V2 => [2 * u - a, b]).reverse()); put(f([[u + 0.22, 1.24], [u + 0.36, 1.3], [u + 0.45, 1.86], [u + 0.36, 1.86], [u + 0.2, 1.36]]), skin, 2); put(f([[u + 0.02, 0.34], [u + 0.14, 0.34], [u + 0.17, 0.78], [u + 0.01, 0.78]]), skin, 3); put(f([[u + 0.01, 0.28], [u + 0.2, 0.28], [u + 0.2, 0.36], [u + 0.01, 0.4]]), DARK, 4); oval(u + e * 0.44, 1.9, 0.07, 0.07, DARK, 4); } put([[u - 0.5, 1.88], [u + 0.62, 1.88], [u + 0.62, 1.93], [u - 0.5, 1.93]], STEEL, 5); put([[u - 0.48, 1.76], [u - 0.4, 1.76], [u - 0.4, 2.04], [u - 0.48, 2.04]], DARK, 6); put([[0.0, 1.76], [0.08, 1.76], [0.08, 2.04], [0.0, 2.04]], DARK, 6); void v;
      // somebody else's mermaid
      const m = 0.47; put([[m - 0.18, 0.86], [m + 0.18, 0.86], [m + 0.22, 1.1], [m + 0.1, 1.15], [m - 0.1, 1.15], [m - 0.22, 1.1]], skin, 2); put([[m - 0.19, 0.62], [m + 0.17, 0.6], [m + 0.19, 0.9], [m - 0.19, 0.9]], TEAL, 3); put([[m - 0.02, 0.36], [m + 0.2, 0.38], [m + 0.17, 0.62], [m - 0.19, 0.64]], TEAL, 3); put([[m + 0.08, 0.26], [m + 0.42, 0.44], [m + 0.44, 0.62], [m + 0.18, 0.44]], 0x2f6f74, 4); put([[m + 0.02, 0.26], [m + 0.14, 0.4], [m - 0.02, 0.48], [m - 0.2, 0.34]], 0x2f6f74, 4); for (const e of [-1, 1]) oval(m + e * 0.09, 1.02, 0.075, 0.065, 0xc86a80, 4, 9); for (let i = 0; i < 5; i++) oval(m - 0.12 + (i % 3) * 0.12, 0.78 - Math.floor(i / 3) * 0.12, 0.045, 0.035, 0x5ab0a8, 4, 7);
    } else {
      // a bear in his good waistcoat, and what he caught
      const u = -0.53, fur = 0x7a5238; for (const e of [-1, 1]) oval(u + e * 0.2, 1.8, 0.085, 0.085, fur, 2); put([[u - 0.26, 0.5], [u + 0.26, 0.5], [u + 0.34, 1.0], [u + 0.2, 1.38], [u - 0.2, 1.38], [u - 0.34, 1.0]], fur, 2); put([[u - 0.18, 0.72], [u + 0.18, 0.72], [u + 0.22, 1.1], [u + 0.12, 1.34], [u - 0.12, 1.34], [u - 0.22, 1.1]], RED, 3); for (const h of [0.84, 1.0, 1.16]) oval(u, h, 0.022, 0.022, GOLD, 4, 7); for (const e of [-1, 1]) { oval(u + e * 0.15, 0.42, 0.13, 0.12, fur, 3); oval(u + e * 0.32, 1.02, 0.09, 0.2, fur, 3); }
      const m = 0.47; oval(m + 0.02, 0.98, 0.34, 0.16, 0xd8843a, 2, 14); put([[m + 0.3, 0.98], [m + 0.56, 0.78], [m + 0.52, 1.0], [m + 0.56, 1.18]], 0xd8843a, 2); for (const d of [-0.08, 0.06, 0.18]) put([[m + d, 0.86], [m + d + 0.04, 0.86], [m + d + 0.06, 1.1], [m + d + 0.02, 1.1]], CREAM, 3);
    }
    words(g, twin ? "WISH YOU WERE" : "HAVING A LOVELY TIME", [0, 0.16, 0.034], RIGHT, twin ? 0.15 : 0.1, CREAM); for (const e of [-1, 1]) beam(g, paint("wood", 0xb09878), [e * 0.8, 1.7, -0.05], [e * 0.8, 0, -0.8], 0.06, 0.06); beam(g, paint("wood", 0xb09878), [-0.8, 0.45, -0.6], [0.8, 0.45, -0.6], 0.05, 0.05);
  }));
}

/** Ticket box: shut, boarded, flat on top. Its hatch faces -z. */
export function kiosk(k: Kit, x: number, z: number, tint: number) {
  k.box("siding", x, 0, z, 2, 2.35, 2, { tint: CREAM, bevel: 0.03 }); k.box("paint", x, 2.35, z, 2.5, 0.16, 2.5, { tint, bevel: 0.04 });
  place(k, { x, z, yaw: Math.PI }, () => seen(k, (g) => {
    const l = luck([0, 0, 0]); corners(g, 1.01, 1.01, 2.34, tint); for (const e of [-1, 1]) { g.box("paint", 0, 2.27, e * 1.14, 2.3, 0.08, 0.05, { ...bare, tint: GOLD }); g.box("paint", e * 1.14, 2.27, 0, 0.05, 0.08, 2.24, { ...bare, tint: GOLD }); }
    // the hatch: a frame, a roller that's down, a slot for money, and two planks somebody nailed up anyway
    for (const e of [-1, 1]) g.box("paint", e * 0.68, 0.9, 1.02, 0.1, 0.95, 0.08, { ...bare, tint }); g.box("paint", 0, 1.8, 1.02, 1.46, 0.1, 0.08, { ...bare, tint }); sheet(g, "enamel", [-0.63, 0.63].map((u) => Array.from({ length: 15 }, (_, i): V3 => [u, 0.94 + i * 0.062, i % 2 ? 1.02 : 1.04])), aged(0xb0aca0, 0.9, 0.5), { crease: 0.95 }); g.box("wood", 0, 0.88, 1.17, 1.5, 0.05, 0.36, { ...bare, tint }); for (const e of [-0.6, 0.6]) beam(g, paint("wood", tint), [e, 0.6, 1.02], [e, 0.88, 1.28], 0.05, 0.05);
    for (const [v, r] of [[1.17, 0.1], [1.52, -0.12]] as const) { g.box("woodLight", 0, v, 1.075, 1.72, 0.16, 0.03, { ...bare, roll: r, tint: near(l, 0xe0d0b0) }); nails(g, [0, v + 0.08, 1.092], [-0.78, -0.72, 0.72, 0.78].map((u, i): V2 => [u, u * r + (i % 2 ? 0.035 : -0.035)])); }
    // prices, a lamp over the hatch, a door round the side
    g.box("paint", 0, 2.0, 1.03, 1.1, 0.25, 0.03, { ...bare, tint: 0x6a3a30 }); words(g, "CLOSED", [0, 2.125, 1.047], RIGHT, 0.17, CREAM); for (const [u, a, b] of [[-0.8, "ALL", "2"], [0.8, "DAY", "5"]] as const) { g.box("paint", u, 1.2, 1.015, 0.2, 0.34, 0.02, { ...bare, tint: CREAM }); words(g, a, [u, 1.46, 1.027], RIGHT, 0.06, RED); words(g, b, [u, 1.33, 1.027], RIGHT, 0.13, DARK); }
    place(g, { yaw: Math.PI / 2 }, () => { g.box("paint", 0, 0.16, 1.01, 0.86, 1.9, 0.04, { ...bare, tint }); for (const v of [0.3, 1.16]) g.box("paint", 0, v, 1.032, 0.62, 0.7, 0.012, { ...bare, tint: near(l, tint, 0.14) }); lathe(g, "enamel", [0.33, 1.1, 1.03], [[0.012, 0], [0.034, 0.04], [0.03, 0.065], [0, 0.07]], { seg: 8, pitch: Math.PI / 2, tint: GOLD }); g.box("enamel", 0.31, 1.24, 1.05, 0.17, 0.05, 0.02, { ...bare, tint: 0x6a6c70 }); g.box("enamel", 0.36, 1.14, 1.06, 0.08, 0.1, 0.035, { ...bare, tint: GOLD }); });
    place(g, { yaw: -Math.PI / 2 }, () => louvre(g, 0, 1.6, 1.01, 0.6, 0.36, tint));
    place(g, { yaw: Math.PI }, () => { g.box("paint", 0, 1.86, 1.03, 1.7, 0.36, 0.04, { ...bare, tint }); words(g, "TICKETS", [0, 2.04, 1.052], RIGHT, 0.23, CREAM); g.box("wood", 0, 0.8, 1.02, 1.3, 0.9, 0.04, { ...bare, tint: 0x5a4a3a }); for (const [u, v, r, hex] of [[-0.35, 1.32, 0.05, 0xe8dcc0], [0.05, 1.28, -0.04, 0xd8a890], [0.4, 1.36, 0.03, 0xb8ccc4], [-0.1, 0.98, 0.1, 0xe8d8a0]] as const) { const c = Math.cos(r), s = Math.sin(r); flat(g, "paint", [u, v, 1.043], [c, s, 0], [-s, c, 0], [[-0.15, -0.14], [0.15, -0.14], [0.15, 0.14], [-0.15, 0.14]], hex); flat(g, "paint", [u, v, 1.045], [c, s, 0], [-s, c, 0], [[-0.1, 0.02], [0.1, 0.02], [0.1, 0.09], [-0.1, 0.09]], RED); for (const o of [-0.03, -0.07]) flat(g, "paint", [u, v, 1.045], [c, s, 0], [-s, c, 0], [[-0.1, o - 0.008], [0.06, o - 0.008], [0.06, o + 0.008], [-0.1, o + 0.008]], 0x6a6860); } });
    for (const [u, w] of [[-1.05, 0.6], [1.06, -0.4], [0.3, 1.08]] as const) weeds(g, l, [u, 0, w], 5);
  }));
}

/** Where the flume's pumps are. `out` is the side its door is on, along z. */
export function pumpHouse(k: Kit, x: number, z: number, out: 1 | -1) {
  k.box("siding", x, -0.05, z, 2, 2.2, 1.6, { tint: 0x5a8a86, bevel: 0.02 }); k.box("corrugated", x, 2.14, z, 2.4, 0.08, 2, { tint: 0xc8c0b8, roll: 0.06 });
  place(k, { x, z, yaw: out > 0 ? 0 : Math.PI }, () => seen(k, (g) => {
    const l = luck([0, 0, 0]), wood = 0xd8ccb4; corners(g, 1.01, 0.81, 2.1, wood);
    // double doors, one of them not quite shut
    for (const e of [-1, 1]) { g.box("paint", e * 0.3 - 0.25, 0.1, 0.82 + (e > 0 ? 0.015 : 0), 0.58, 1.8, 0.035, { ...bare, tint: near(l, 0x3f6f74, 0.1) }); louvre(g, e * 0.3 - 0.25, 1.36, 0.845 + (e > 0 ? 0.015 : 0), 0.4, 0.34, 0x5f8f90); for (const v of [0.4, 1.6]) g.box("enamel", e * 0.45 - 0.25, v, 0.85, 0.2, 0.035, 0.02, { ...bare, tint: 0x4a4844 }); } for (const u of [-0.88, 0.38]) g.box("paint", u, 0, 0.83, 0.08, 1.96, 0.06, { ...bare, tint: wood }); g.box("paint", -0.25, 1.92, 0.83, 1.34, 0.08, 0.06, { ...bare, tint: wood }); g.box("enamel", -0.25, 1.0, 0.86, 0.24, 0.05, 0.02, { ...bare, tint: STEEL }); g.box("enamel", -0.25, 0.9, 0.875, 0.09, 0.11, 0.035, { ...bare, tint: GOLD });
    g.box("paint", 0.7, 1.45, 0.82, 0.46, 0.3, 0.02, { ...bare, tint: GOLD }); words(g, "PUMPS", [0.7, 1.64, 0.832], RIGHT, 0.09, DARK); words(g, "AND A NEST", [0.7, 1.53, 0.832], RIGHT, 0.045, DARK);
    // the main coming out of the wall, with a wheel to turn, a gauge that says no, and a leak
    pipe(g, "enamel", curve([[0.7, 0.72, 0.8], [0.7, 0.72, 0.98], [0.7, 0.6, 1.06], [0.7, -0.06, 1.06]]), RIGHT, 0.085, aged(0x4a7f94, 0, 0.7), { seg: 9 }); for (const v of [0.14, 0.5]) lathe(g, "enamel", [0.7, v, 1.06], [[0.12, 0], [0.12, 0.04]], { seg: 9, tint: 0x3a6a7a }); lathe(g, "concrete", [0.7, -0.02, 1.06], [[0.26, 0], [0.24, 0.06], [0.08, 0.07]], { seg: 10, tint: 0xb8b0a4 }); g.cyl("enamel", 0.7, 0.68, 1.0, 0.02, 0.02, 0.2, 6, { tint: STEEL, caps: false }); wheel(g, "paint", [0.7, 0.88, 1.0], UP, 0.12, 0.014, RED, 12, 5); for (const a of [0.3, 1.87]) beam(g, paint("paint", RED), [0.7 - Math.cos(a) * 0.12, 0.88, 1 - Math.sin(a) * 0.12], [0.7 + Math.cos(a) * 0.12, 0.88, 1 + Math.sin(a) * 0.12], 0.018, 0.012);
    lathe(g, "enamel", [0.7, 1.12, 0.81], [[0.1, 0], [0.1, 0.05], [0.085, 0.055]], { seg: 12, pitch: Math.PI / 2, tint: 0x6a6c70 }); disc(g, "paint", [0.7, 1.12, 0.863], FRONT, 0.086, CREAM, 12); flat(g, "paint", [0.7, 1.12, 0.866], [0.8, 0.6, 0], [-0.6, 0.8, 0], [[-0.01, -0.02], [0.012, -0.02], [0, 0.075]], RED);
    place(g, { yaw: Math.PI / 2 }, () => louvre(g, 0, 1.3, 1.01, 0.7, 0.4, wood)); place(g, { yaw: -Math.PI / 2 }, () => { g.box("wood", 0.35, 0.6, 1.03, 0.06, 1.3, 0.05, { ...bare, tint: 0xc8a878, roll: 0.05 }); for (let i = 0; i < 9; i++) beam(g, paint("thatch", 0xb8a070), [0.35 + (i - 4) * 0.018, 0.6, 1.03], [0.35 + (i - 4) * 0.045, 0.24, 1.03 + (i % 2) * 0.03], 0.018); });
    for (const [u, w] of [[-0.9, 0.9], [1.08, 0.2], [0.45, 0.92], [-1.06, -0.5]] as const) weeds(g, l, [u, 0, w], 5);
  }));
}

/** The box beside the big wheel where they take your money, no higher than a crouch. Long on x, front to `out` on z. */
export function counter(k: Kit, x: number, z: number, out: 1 | -1, say: string) {
  k.box("siding", x, 0, z, 2.6, 0.95, 0.5, { tint: TEAL, bevel: 0.03 });
  seen(k, (g) => place(g, { x, z, yaw: out > 0 ? 0 : Math.PI }, () => {
    const l = luck([0, 0, 0]); corners(g, 1.31, 0.26, 0.93, CREAM); g.box("paint", 0, 0.93, 0, 2.72, 0.05, 0.62, { solid: false, bevel: 0.018, tint: GOLD }); for (const e of [1, -1]) place(g, { yaw: e > 0 ? 0 : Math.PI }, () => { g.box("paint", 0, 0.26, 0.258, 2.0, 0.52, 0.02, { ...bare, tint: RED }); words(g, e > 0 ? say : "MIND THE GAP", [0, 0.52, 0.27], RIGHT, e > 0 ? Math.min(0.26, 1.8 / ((say.length * 5.6 - 1.6) / 6)) : 0.16, CREAM); });
    // stop, go, and the one nobody will explain
    g.box("enamel", 0.8, 0.975, 0, 0.42, 0.06, 0.28, { solid: false, bevel: 0.015, tint: 0x6a7074 }); [RED, 0x4a9a5a, GOLD].forEach((hex, i) => lathe(g, "paint", [0.68 + i * 0.12, 1.035, 0.04], [[0.035, 0], [0.035, 0.018], [0, 0.024]], { seg: 8, tint: hex })); pipe(g, "enamel", [[0.92, 1.02, -0.08], [0.98, 1.2, -0.08]], FRONT, 0.012, STEEL, { seg: 5 }); lathe(g, "rubber", [0.98, 1.18, -0.08], [[0.02, 0], [0.032, 0.025], [0.02, 0.055], [0, 0.06]], { seg: 7, tint: DARK });
    for (let i = 0; i < 4; i++) { const u = l(-1.1, 0.4), w = l(-0.2, 0.2), a = l(0, 3); flat(g, "cloth", [u, 0.985, w], [Math.cos(a), 0, Math.sin(a)], [Math.sin(a), 0, -Math.cos(a)], [[-0.035, -0.016], [0.035, -0.016], [0.035, 0.016], [-0.035, 0.016]], l.pick([0xe8a0a0, 0xe8e0b0])); }
  }));
}

const LAST: readonly (readonly [string, string])[] = [["RIP", "OFF"], ["DEAD", "TIRED"], ["TOLD", "YOU SO"], ["HERE", "LIES"], ["GONE", "FISHING"], ["NOT", "TONIGHT"]];
/** A headstone from the workshop: plywood, painted, with a round top. It faces +x of the box it stands in for. */
export function headstone(k: Kit, p: V3, yaw: number, roll: number, n: number) {
  instead(k, () => k.box("castle", p[0], p[1], p[2], 0.16, 0.95, 0.62, { yaw, tint: 0xc4c4bc, roll, bevel: 0.05 }), (g) => place(g, { x: p[0], y: p[1], z: p[2], yaw: yaw + Math.PI / 2 }, () => {
    const c = Math.cos(roll), s = Math.sin(roll), old = aged(0xb0b4ac, 0, 0.8, 0.9), put = ([u, v]: V2, w: number): V3 => [u, v * c + w * s, w * c - v * s], line: V2[] = n % 3 === 1 ? [[0.3, 0], [0.3, 0.62], [0.2, 0.68], [0.2, 0.78], [0, 0.98], [-0.2, 0.78], [-0.2, 0.68], [-0.3, 0.62], [-0.3, 0]] : [[0.3, 0], [0.3, 0.66], ...Array.from({ length: 7 }, (_, i): V2 => { const a = ((i + 0.5) / 7) * Math.PI; return [Math.cos(a) * 0.3, 0.68 + Math.sin(a) * 0.28]; }), [-0.3, 0.66], [-0.3, 0]];
    for (const [w0, w1] of [[-0.07, 0.07]] as const) { sheet(g, "concrete", line.map((q) => [w1, w0].map((w) => put(q, w))).reverse(), old, { crease: 0.6, flip: true }); g.poly("concrete", line.map((q) => put(q, w1)), [0, s, c], line, 0xa0a49c, false, false); g.poly("concrete", [...line].reverse().map((q) => put(q, w0)), [0, -s, -c], [...line].reverse(), 0x90948c, false, false); }
    const [a, b] = LAST[n % LAST.length]!, dark = 0x3a3e3a, low = n % 3 === 1 ? 0.07 : 0, wide = low ? 0.4 : 0.44, o = put([0, 0.62 - low], 0.074), q = put([0, 0.47 - low], 0.074), up: V3 = [0, c, -s]; words(g, a, o, RIGHT, Math.min(0.14, wide / ((a.length * 5.6 - 1.6) / 6)), dark, { up }); words(g, b, q, RIGHT, Math.min(0.09, wide / ((b.length * 5.6 - 1.6) / 6)), dark, { up }); g.box("concrete", 0, 0, 0.02, 0.74, 0.13, 0.28, { solid: false, bevel: 0.02, tint: 0x9a9c94 });
    const l = luck([0, 0, 0]); for (const e of [-0.34, 0.36]) weeds(g, l, [e, 0.05, 0.1], 5); if (n % 3 === 0) { lathe(g, "paint", [0.16, 0.13, 0.12], [[0.04, 0], [0.055, 0.1]], { seg: 7, tint: 0x9a5a3a }); for (let i = 0; i < 4; i++) beam(g, paint("cloth", 0x6a6a40), [0.16, 0.2, 0.12], [0.16 + l(-0.1, 0.1), 0.4, 0.12 + l(-0.06, 0.1)], 0.008); }
  }));
}

/** You have to be taller than this, the goose says. */
export function tallEnough(k: Kit, p: V3, yaw: number) {
  seen(k, (g) => place(g, { x: p[0], y: p[1], z: p[2], yaw }, () => {
    const oval = (u: number, v: number, a: number, b: number, t: number, w: number, n = 12) => flat(g, "paint", [u, v, w], RIGHT, UP, Array.from({ length: n }, (_, i): V2 => { const q = (i / n) * TAU; return [Math.cos(q) * a, Math.sin(q) * b]; }), t);
    g.box("wood", 0, -0.1, 0, 0.09, 1.1, 0.06, { ...bare, tint: 0xa8967c }); for (const s of [1, -1]) place(g, { yaw: s > 0 ? 0 : Math.PI }, () => { oval(-0.04, 0.72, 0.27, 0.25, s > 0 ? CREAM : 0xa8906c, 0.034, 14); flat(g, "paint", [0, 0, 0.0345], RIGHT, UP, [[0.0, 0.85], [0.17, 0.72], [0.17, 1.3], [0.06, 1.3]], s > 0 ? CREAM : 0xa8906c); oval(0.12, 1.34, 0.1, 0.095, s > 0 ? CREAM : 0xa8906c, 0.035); });
    flat(g, "paint", [0.2, 1.33, 0.036], RIGHT, UP, [[0, -0.045], [0.16, -0.01], [0, 0.04]], 0xe08a30); oval(0.15, 1.37, 0.016, 0.016, DARK, 0.038, 7); flat(g, "paint", [-0.1, 0.72, 0.037], RIGHT, UP, [[0.14, -0.08], [0.1, 0.1], [-0.22, 0.12], [-0.08, -0.1]], 0xd0c4a8); for (const e of [-0.1, 0.05]) g.box("paint", e, 0.02, 0.03, 0.035, 0.48, 0.02, { ...bare, tint: 0xe08a30 });
    for (const [u, v] of [[-0.24, 0.05], [0.16, 0.1]] as const) beam(g, paint("rubber", DARK), [u, 0.78, 0.042], [v, 1.12, 0.042], 0.007, 0.004); flat(g, "paint", [-0.04, 0.72, 0.043], RIGHT, UP, [[-0.24, -0.09], [0.24, -0.09], [0.24, 0.09], [-0.24, 0.09]], RED); words(g, "THIS", [-0.04, 0.762, 0.046], RIGHT, 0.055, CREAM); words(g, "TALL", [-0.04, 0.682, 0.046], RIGHT, 0.055, CREAM);
  })); void mix;
}
