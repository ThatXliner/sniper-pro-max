/** The furniture of a house nobody lives in. Each piece stands with its back at z 0 and looks along +z, like the ones in `inside`. */
import type { Kit } from "../../kit";
import { linear, vertex } from "../../kit";
import type { V2, V3 } from "../../parts/forms";
import { blend, lathe, luck, lump, near, seen, turned, type Luck } from "../../parts/hand";
import { batch, noise, stick } from "../../parts/mesh";
import { bottle, duck, mug, posy, scrap } from "../../parts/odds";
import { place } from "../../parts/plan";
import { block, box, disc, endOn, front, line, pale, rect, ring, say, shape, slabOn, top, type Flat } from "./draw";
import { INK, PAPER } from "./ply";

const RED = 0xc83028, CHROME = 0xb8c2c6, DARK = 0x1c1e20;
/** Stands something with its back at a spot, facing `yaw`. What `make` gets draws only. */
export const stand = (k: Kit, x: number, y: number, z: number, yaw: number, solids: (k: Kit) => void, make: (g: Kit, l: Luck) => void) => place(k, { x, y, z, yaw }, () => { solids(k); seen(k, (g) => make(g, luck([0, 0, 0], 21))); });
/** A bar handle, `w` long, on a door that faces +z. 10 triangles. */
const handle = (g: Kit, x: number, y: number, z: number, w: number, upright = false, tint = CHROME) => box(g, "paint", upright ? [x - 0.008, x + 0.008, y - w / 2, y + w / 2, z + 0.016, z + 0.032] : [x - w / 2, x + w / 2, y - 0.008, y + 0.008, z + 0.016, z + 0.032], tint, "XxYyZ");
/** A cupboard door with a sunk middle. 14 triangles. */
function door(g: Kit, f: Flat, a0: number, b0: number, a1: number, b1: number, tint: number, o = 0) { slabOn(g, f, "paint", a0, b0, a1, b1, o, 0.018, tint, "lrt"); const e = 0.055; shape(g, f, "paint", [[a0 + e, b1 - e - 0.012], [a1 - e, b1 - e - 0.012], [a1 - e, b1 - e], [a0 + e, b1 - e]], o + 0.0195, blend(tint, 0x000000, 0.45)); shape(g, f, "paint", [[a0 + e, b0 + e], [a0 + e + 0.009, b0 + e], [a0 + e + 0.009, b1 - e], [a0 + e, b1 - e]], o + 0.0195, blend(tint, 0x000000, 0.3)); rect(g, f, "paint", a0 + e, b0 + e, a1 - e, b0 + e + 0.007, o + 0.0195, blend(tint, 0xffffff, 0.5)); }

// ---------------------------------------------------------------- kitchen

/** Four rings, five knobs and an oven door with a tea towel over the handle. */
function cooker(g: Kit, x: number, l: Luck) {
  const w = 0.3, white = 0xf0ece2, f = front(0.6, x); box(g, "paint", [x - w, x + w, 0.05, 0.9, 0.02, 0.6], white, "XxYZ"); rect(g, f, "paint", -w, 0.05, w, 0.1, 0.002, 0x4a4844);
  rect(g, f, "paint", -w + 0.02, 0.27, w - 0.02, 0.72, 0.003, 0xd8d4c8); rect(g, f, "paint", -w + 0.07, 0.36, w - 0.07, 0.62, 0.005, DARK); line(g, f, [-0.16, 0.4], [-0.02, 0.6], 0.02, 0.0065, 0x3a4044); handle(g, x, 0.69, 0.6, 0.46); line(g, f, [-w + 0.02, 0.255], [w - 0.02, 0.255], 0.006, 0.004, 0x6a665c); handle(g, x, 0.18, 0.6, 0.2);
  rect(g, f, "paint", -w, 0.76, w, 0.9, 0.003, 0xe0dccc); for (let i = 0; i < 5; i++) { const a = -0.22 + i * 0.11; lathe(g, "paint", [x + a, 0.83, 0.602], [[0.026, 0], [0.022, 0.022], [0, 0.022]], { seg: 8, pitch: Math.PI / 2, tint: 0x33353a }); const t = l(-1.2, 1.2); line(g, f, [a, 0.83], [a + Math.sin(t) * 0.02, 0.83 + Math.cos(t) * 0.02], 0.005, 0.0255, i === 3 ? RED : 0xf0ece0); }
  const t = top(0.9, x, 0.31); for (const [a, b, r] of [[-0.14, 0.13, 0.075], [0.14, 0.13, 0.095], [-0.14, -0.13, 0.095], [0.14, -0.13, 0.075]] as const) { disc(g, t, a, b, r + 0.012, 0.002, CHROME, 14); disc(g, t, a, b, r, 0.004, DARK, 14); ring(g, t, a, b, r * 0.42, r * 0.6, 0.0055, 0x4c4a4a, 12); }
  box(g, "paint", [x - w, x + w, 0.9, 1.06, 0.02, 0.05], white, "XxYZ"); 
  // the towel, folded over the rail
  const q = batch(g, "cloth"), base = q.pos.length / 3; for (let j = 0; j < 4; j++) for (let i = 0; i <= 5; i++) { const y = [0.7, 0.62, 0.52, 0.42][j]!, z = 0.638 + (j ? Math.sin(i * 1.9) * 0.006 * j : 0), c = linear(j === 2 ? 0xc84a38 : i % 2 ? 0xf4eedc : 0xe8e0c8); vertex(q, x + 0.03 + i * 0.034, y, z, Math.cos(i * 1.9) * 0.25, 0, 1, i * 0.03, y, c); } for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) { const a = base + j * 6 + i; q.idx.push(a, a + 6, a + 7, a, a + 7, a + 1); }
  return t;
}
/** A saucepan with its lid on crooked. */
function pan(g: Kit, at: V3, r: number, h: number, yaw: number, tint: number, lid = true) { lathe(g, "paint", at, [[r * 0.94, 0], [r, 0.01], [r, h], ...(lid ? [[r * 1.05, h + 0.004], [r * 0.6, h + 0.022], [0.016, h + 0.026], [0.02, h + 0.05], [0, h + 0.052]] : [[r * 0.93, h], [r * 0.9, 0.03], [0, 0.03]]) as V2[]], { seg: 12, tint: (_, j) => linear(lid && j > 2 ? CHROME : !lid && j > 3 ? 0x5a3018 : tint) as V3 }); const f = turned(at, yaw).put; stick(g, "paint", f([r, h * 0.8, 0]), f([r + 0.17, h * 0.95, 0]), 0.022, 0.014, DARK); }
/** Units, a sink and cupboards over them, and a cooker. 2.4 m of wall. */
export function kitchen(k: Kit, x: number, z: number, yaw: number, tint: number) {
  stand(k, x, 0, z, yaw, () => { block(k, "wood", [-1.2, 0.5, 0, 0.92, 0, 0.62]); k.prop("electric_stove", 0.86, 0, 0.32, 0); k.props.pop(); }, (g, l) => {
    const f = front(0.6), W = 0xf4ead0; box(g, "paint", [-1.2, 0.5, 0.1, 0.87, 0.02, 0.595], blend(tint, 0, 0.35), "xXZ"); box(g, "paint", [-1.18, 0.5, 0, 0.1, 0.1, 0.54], DARK, "xZ");
    for (const a of [-1.19, -0.625]) { door(g, f, a, 0.115, a + 0.555, 0.68, tint, -0.005); door(g, f, a, 0.69, a + 0.555, 0.855, tint, -0.005); handle(g, a + 0.2775, 0.775, 0.612, 0.14); handle(g, a + (a < -1 ? 0.5 : 0.055), 0.56, 0.612, 0.14, true); }
    // the last door has dropped on its hinge
    { const p = turned([0.495, 0.115, 0.6], 0, 0, 0.035).put, F: Flat = { right: [1, 0, 0], n: [0, 0, 1], P: (a, b, o = 0) => { const v = p([a, b, 0]); return [v[0], v[1], v[2] + o]; } }; door(g, F, -0.545, 0.012, 0, 0.735, tint, 0.004); disc(g, F, -0.46, 0.5, 0.016, 0.03, CHROME, 8); disc(g, F, -0.46, 0.5, 0.009, 0.034, 0xf4f8f8, 6); }
    box(g, "woodLight", [-1.22, 0.53, 0.87, 0.91, 0.02, 0.645], 0xe8c890, "xXYyZ"); rect(g, front(0.012), "whiteTile", -1.2, 0.9, 1.2, 1.49, 0, 0xf8f6ec);
    // sink: a rim, a dark bowl and a swan neck
    const T = top(0.911, -0.35, 0.33); shape(g, T, "paint", [[-0.27, -0.19], [0.27, -0.19], [0.27, 0.19], [-0.27, 0.19]], 0.003, CHROME); shape(g, T, "paint", [[-0.24, -0.16], [0.24, -0.16], [0.24, 0.16], [-0.24, 0.16]], 0.0045, 0x77848a); shape(g, T, "paint", [[-0.24, 0.05], [0.24, 0.05], [0.24, 0.16], [-0.24, 0.16]], 0.006, 0x59666c); disc(g, T, 0, -0.02, 0.028, 0.0075, 0x24282a, 8);
    lathe(g, "paint", [-0.35, 0.913, 0.1], [[0.026, 0], [0.014, 0.03], [0.012, 0.19], [0, 0.19]], { seg: 7, tint: CHROME }); stick(g, "paint", [-0.35, 1.105, 0.095], [-0.35, 1.13, 0.2], 0.02, 0.02, CHROME); stick(g, "paint", [-0.35, 1.13, 0.2], [-0.35, 1.07, 0.26], 0.02, 0.02, CHROME); for (const s of [-1, 1]) { lathe(g, "paint", [-0.35 + s * 0.085, 0.913, 0.1], [[0.018, 0], [0.012, 0.035], [0.024, 0.04], [0.02, 0.055], [0, 0.056]], { seg: 6, tint: CHROME }); disc(g, top(0.97, -0.35 + s * 0.085, 0.1), 0, 0, 0.009, 0, s > 0 ? 0x2858a0 : RED, 6); }
    // cupboards on the wall, one with its door left open on a tin collection
    box(g, "paint", [-1.2, 0.5, 1.5, 2.16, 0.01, 0.33], blend(tint, 0, 0.12), "xXYy"); box(g, "paint", [-1.23, 0.53, 2.16, 2.19, 0, 0.375], W, "xXyYZ"); const u = front(0.33); door(g, u, -1.19, 1.51, -0.64, 2.15, tint); door(g, u, -0.63, 1.51, -0.08, 2.15, tint); handle(g, -0.7, 1.64, 0.348, 0.14, true); handle(g, -0.14, 1.64, 0.348, 0.14, true);
    rect(g, u, "paint", -0.075, 1.5, 0.5, 2.16, -0.27, 0x7a6a54); rect(g, { ...front(0), P: (a, b, o = 0) => [-0.075 + o, b, a], n: [1, 0, 0], right: [0, 0, 1] }, "paint", 0.33, 1.5, 0.06, 2.16, 0, 0x8a7a60); box(g, "paint", [-0.07, 0.5, 1.8, 1.82, 0.05, 0.31], W, "yYZ"); for (let i = 0; i < 6; i++) tin(g, [0.02 + (i % 3) * 0.16 + l(-0.02, 0.02), i < 3 ? 1.5 : 1.82, 0.19], l, 0.045, l(0.1, 0.16)); { const h = turned([0.5, 0, 0.33], 1.25, 0, 0).put, F: Flat = { right: [0, 0, 1], n: [-1, 0, 0], P: (a, b, o = 0) => h([-a, b, -o]) }; void F; box(g, "paint", [0.482, 0.5, 1.51, 2.15, 0.33, 0.88], tint, "xXyYZ"); disc(g, endOn(0.482, -1, 0.8), 0, 1.64, 0.016, 0.004, CHROME, 8); say(g, endOn(0.482, -1, 0.6), "EMPTY", 0, 1.95, 0.05, 0xf4ead0); }
    // what somebody left out
    const t = cooker(g, 0.86, l); void t; pan(g, [1.0, 0.905, 0.44], 0.085, 0.12, 0.5, 0xb84a38); pan(g, [0.72, 0.905, 0.18], 0.07, 0.09, 2.4, 0x3a5a78, false); mug(g, [-0.9, 0.911, 0.4], l); mug(g, [-1.02, 0.911, 0.28], l); bottle(g, [-0.02, 0.911, 0.16], l, false, 0x6a9a50); posy(g, [0.3, 0.911, 0.22], l, 5);
    lathe(g, "paint", [-0.75, 0.911, 0.2], [[0.075, 0], [0.095, 0.03], [0.085, 0.13], [0.04, 0.17], [0.02, 0.175], [0.022, 0.2], [0, 0.205]], { seg: 11, tint: 0xd8a838 }); stick(g, "paint", [-0.67, 1.0, 0.2], [-0.6, 1.075, 0.2], 0.022, 0.022, 0xd8a838); stick(g, "paint", [-0.83, 1.05, 0.2], [-0.78, 1.17, 0.2], 0.016, 0.016, DARK); stick(g, "paint", [-0.78, 1.17, 0.2], [-0.71, 1.12, 0.2], 0.016, 0.016, DARK);
    // spoons on a rail
    box(g, "paint", [-0.05, 0.48, 1.32, 1.335, 0.03, 0.045], CHROME, "XxYyZ"); for (let i = 0; i < 4; i++) { const a = 0.03 + i * 0.125, F = front(0.05, a), long = 0.17 + (i % 3) * 0.03; line(g, F, [0, 1.325], [l(-0.01, 0.01), 1.325 - long], 0.014, 0, i % 2 ? 0x9a6a40 : 0x33353a); disc(g, F, 0, 1.31 - long, 0.032, 0.002, i % 2 ? 0x9a6a40 : 0x33353a, 8, 0.04); }
  });
}
/** A washing machine that has eaten a sock. It stands where a stove used to, and stops feet the same. */
export function washer(k: Kit, x: number, z: number, yaw: number) {
  stand(k, x, 0, z, yaw, () => { k.prop("electric_stove", 0, 0, 0, 0); k.props.pop(); }, (g, l) => {
    const f = front(0.29), w = 0.29; box(g, "paint", [-w, w, 0.04, 0.86, -0.29, 0.29], 0xf0f0ec, "XxYZ"); for (const s of [-1, 1]) box(g, "paint", [s * 0.23 - 0.03, s * 0.23 + 0.03, 0, 0.04, 0.2, 0.26], DARK, "XxZ"); rect(g, f, "paint", -w, 0.72, w, 0.86, 0.002, 0xd4dce0); rect(g, f, "paint", -w + 0.02, 0.05, w - 0.02, 0.13, 0.002, 0xdcdcd4); line(g, f, [-w, 0.716], [w, 0.716], 0.006, 0.003, 0x6a7074);
    lathe(g, "paint", [0, 0.43, 0.29], [[0.215, 0], [0.205, 0.028], [0.16, 0.034], [0.145, 0.012], [0, 0.02]], { seg: 18, pitch: Math.PI / 2, tint: (_, j) => linear(j < 2 ? 0xc4ccd0 : j === 2 ? 0x8a949a : 0x2c4450) as V3 }); shape(g, f, "paint", [[-0.13, 0.4], [-0.09, 0.32], [0.05, 0.3], [0.12, 0.37], [0.04, 0.45], [-0.06, 0.43]], 0.03, 0xd86a50); shape(g, f, "paint", [[-0.04, 0.34], [0.09, 0.32], [0.12, 0.38], [0.02, 0.42]], 0.032, 0xe8c050); line(g, f, [-0.09, 0.5], [-0.02, 0.55], 0.018, 0.033, 0xdceaf0); box(g, "paint", [0.17, 0.205, 0.39, 0.47, 0.315, 0.335], 0x9aa4a8, "XxYyZ");
    slabOn(g, f, "paint", -0.26, 0.74, -0.09, 0.84, 0, 0.012, 0xf0f0ec, "lrtb"); lathe(g, "paint", [0.06, 0.79, 0.29], [[0.042, 0], [0.036, 0.028], [0, 0.028]], { seg: 12, pitch: Math.PI / 2, tint: 0xe0e4e4 }); line(g, f, [0.06, 0.79], [0.085, 0.815], 0.007, 0.03, RED); for (let i = 0; i < 3; i++) disc(g, f, 0.15 + i * 0.045, 0.79, 0.013, 0.004, [0x3a9a5a, 0x8a9296, RED][i]!, 7);
    // the sock
    const b = batch(g, "cloth"), sock: V2[] = [[0.02, 0.3], [0.085, 0.3], [0.09, 0.14], [0.15, 0.1], [0.14, 0.06], [0.05, 0.065], [0.025, 0.12]]; void b; for (const [q, t] of [[[0, 1, 2, 6], 0x4a7a9a], [[2, 3, 4, 5, 6], 0xe8d8b0]] as [number[], number][]) shape(g, f, "cloth", [...q].reverse().map((i) => sock[i]!), 0.044, t);
    lump(g, "paint", [-0.12, 0.9, -0.05], [0.1, 0.12, 0.075], () => linear(0xe87830) as V3, { seg: 8, rows: 3 }); say(g, front(0.034, -0.12), "SUDS", 0, 0.94, 0.045, 0xf8f4e8, 0.004, l); say(g, f, "50 SPIN OR DUCK", 0, 0.66, 0.02, 0x5a6266, 0.004);
  });
}

// ---------------------------------------------------------------- tins, boxes and shelves

const SOUP = [0xc83a2c, 0x2f6a4a, 0xd8982c, 0x3a5a8a, 0xb85a78, 0x6a4a8a], WORDS = ["PEAS", "SOUP", "TEA", "BEANS", "GLUE", "BBS", "WAX", "PEARS", "OATS", "RICE", "NAILS", "BULBS"];
/** A tin with a paper label. 40 triangles. */
export function tin(g: Kit, p: V3, l: Luck, r: number, h: number) { const c = linear(l.pick(SOUP)) as V3, m: V3 = [0.42, 0.45, 0.46], bandy = l.one(2); lathe(g, "paint", p, [[r, 0], [r, h * 0.14], [r, h * 0.86], [r, h], [0, h - 0.004]], { seg: 9, yaw: l(0, 6), from: 0, tint: (u, j) => (j === 1 || j === 2 ? (bandy && u > 0.3 && u < 0.62 ? [0.85, 0.8, 0.66] : c) : m) }); }
/** A cardboard carton with tape across it and something written on the front. 14 to 60 triangles. */
export function carton(g: Kit, x: number, y: number, z: number, w: number, h: number, d: number, l: Luck, words = l.pick(WORDS), tint = near(l, 0xc89a62, 0.1)) { const o = l(-0.012, 0.012); box(g, "paint", [x - w / 2, x + w / 2, y, y + h, z - d / 2 + o, z + d / 2 + o], tint, "XxYZ"); const f = front(z + d / 2 + o, x, y); rect(g, f, "paint", -0.022, h * 0.72, 0.022, h, 0.002, 0xe4cf9c); if (words) say(g, f, words, 0, h * 0.42, Math.min(h * 0.36, (w * 0.82) / (words.length * 0.71)), INK, 0.003, l); }
/** A jar of small coloured things. 36 triangles. */
export function jar(g: Kit, p: V3, l: Luck, r = 0.05, h = 0.14) { const c = linear(l.pick([0xd8b050, 0xa84a30, 0x7a9a50, 0xd8d0c0, 0x5a3a28])) as V3, lid = linear(l.pick([RED, 0xe8e0d0, 0x3a6a8a])) as V3; lathe(g, "paint", p, [[r, 0], [r, h * 0.62], [r, h * 0.8], [r * 0.9, h * 0.84], [r * 0.9, h], [0, h]], { seg: 8, tint: (u, j) => (j < 2 ? [c[0] * (0.8 + 0.4 * noise(u * 9, j)), c[1] * (0.8 + 0.4 * noise(u * 9, j)), c[2]] : j === 2 ? [0.62, 0.72, 0.72] : lid) }); }
/** Shelves between `x0` and `x1`, with what's on them. */
export function shelf(g: Kit, l: Luck, x0: number, x1: number, high: number, deep: number, tint: number, kind: "food" | "stores") {
  const t = near(l, tint, 0.06), rows = [0.1, 0.56, 1.02, 1.48].filter((y) => y < high - 0.3); for (const x of [x0, x1 - 0.028]) { box(g, "woodLight", [x, x + 0.028, 0, high, 0.01, deep], t, "XxZ"); } box(g, "woodLight", [x0, x1, high - 0.03, high, 0.01, deep], t, "yYZ"); rect(g, front(0.012), "woodLight", x0 + 0.02, 0.05, x1 - 0.02, high - 0.02, 0, blend(t, 0x6a4a30, 0.35));
  rows.forEach((y, r) => {
    box(g, "woodLight", [x0 + 0.028, x1 - 0.028, y - 0.026, y, 0.012, deep - 0.004], t, r > 2 ? "yZ" : r ? "YyZ" : "YZ"); let x = x0 + 0.06; const Z = deep * 0.55;
    while (x < x1 - 0.14) {
      const room = x1 - 0.05 - x, c = l(); if (r === 0 || c < 0.36) { const w = Math.min(room, l(0.2, 0.34)); carton(g, x + w / 2, y, Z - 0.02, w, l(0.17, 0.34), deep * 0.7, l, undefined, kind === "stores" && l.one(3) ? 0x6a7a4a : undefined); x += w + l(0.015, 0.05); }
      else if (c < 0.7) { const q = l(0.038, 0.052), n = Math.min(l.pick([2, 3, 3]), Math.floor(room / (q * 2.15))), h = l(0.1, 0.17); for (let i = 0; i < n; i++) tin(g, [x + q + i * q * 2.1, y, Z + 0.06 + l(-0.015, 0.02)], l, q, h); if (n > 2 && l.one(2)) tin(g, [x + q * 2.1, y + h, Z + 0.06], l, q, h); x += Math.max(1, n) * q * 2.1 + l(0.03, 0.08); }
      else if (c < 0.9) { for (let i = 0; i < 2 && x < x1 - 0.12; i++) { jar(g, [x + 0.055, y, Z + 0.06], l, l(0.042, 0.052), l(0.12, 0.2)); x += 0.115; } x += 0.03; }
      else { bottle(g, [x + 0.05, y, Z + 0.05], l); x += 0.16; }
    }
  });
}
export function shelves(k: Kit, x: number, z: number, yaw: number, kind: "food" | "stores", parts: V2[] = [[-0.8, 0.8]]) { stand(k, x, 0, z, yaw, () => block(k, "wood", [-0.8, 0.8, 0, 2, 0, 0.42]), (g) => parts.forEach(([a, b], i) => shelf(g, luck([a, i, b], 23), a, b, 1.98, 0.4, 0xe0b880, kind))); }

// ---------------------------------------------------------------- desk, bed, wardrobe, hearth

/** A laptop somebody left on. 40 triangles. */
export function laptop(g: Kit, at: V3, yaw: number, l: Luck, screen: "duck" | "words") { const p = turned(at, yaw).put, flat = (y: number): Flat => { const t = top(y); return { right: turned(at, yaw).way(t.right), n: t.n, P: (a, b, o = 0) => p(t.P(a, b, o)) }; }; const s = flat(0); slabOn(g, s, "paint", -0.17, -0.12, 0.17, 0.11, 0, 0.018, 0x5a6066, "lrb"); rect(g, s, "paint", -0.15, -0.02, 0.15, 0.09, 0.0195, 0x25282c); for (let i = 0; i < 3; i++) line(g, s, [-0.145, 0.008 + i * 0.027], [0.145, 0.008 + i * 0.027], 0.003, 0.021, 0x6a7076); rect(g, s, "paint", -0.045, -0.1, 0.045, -0.04, 0.0195, 0x474c52);
  const lean = 0.22, q = turned([0, 0.012, -0.11], 0, -lean).put, F: Flat = { right: turned(at, yaw).way([1, 0, 0]), n: turned(at, yaw).way([0, Math.sin(lean), Math.cos(lean)]), P: (a, b, o = 0) => p(q([a, b, o])) }, B: Flat = { right: turned(at, yaw).way([-1, 0, 0]), n: [-F.n[0], -F.n[1], -F.n[2]], P: (a, b, o = 0) => p(q([-a, b, -o])) }; rect(g, F, "paint", -0.17, 0, 0.17, 0.225, 0, 0x33373c); rect(g, F, "paint", -0.155, 0.018, 0.155, 0.21, 0.002, screen === "duck" ? 0x4aa0c8 : 0xe8ecec); rect(g, B, "paint", -0.17, 0, 0.17, 0.225, 0.008, 0x6a7076); disc(g, B, 0, 0.12, 0.022, 0.0095, 0xf0c030, 8);
  if (screen === "duck") { disc(g, F, -0.02, 0.085, 0.045, 0.004, 0xf4c42c, 10, 0.03); disc(g, F, 0.018, 0.13, 0.026, 0.005, 0xf4c42c, 9); shape(g, F, "paint", [[0.04, 0.138], [0.04, 0.12], [0.066, 0.127]], 0.006, 0xe8702c); } else for (let i = 0; i < 5; i++) line(g, F, [-0.135, 0.185 - i * 0.032], [l(-0.02, 0.13), 0.185 - i * 0.032], 0.01, 0.004, i ? 0x8a9298 : RED); }
/** A desk with drawers down one side. What stands on it is up to `dress`. */
export function desk(k: Kit, x: number, y: number, z: number, yaw: number, screen: "duck" | "words", dress?: (g: Kit, l: Luck) => void) {
  stand(k, x, y, z, yaw, () => { block(k, "wood", [-0.75, 0.75, 0.66, 0.78, 0, 0.72]); block(k, "wood", [0.29, 0.71, 0, 0.7, 0.06, 0.66]); k.prop("plastic_monobloc_chair_01", -0.2, 0, 1.0, Math.PI + 0.3); }, (g, l) => {
    const t = near(l, 0xe4bc84, 0.05), leg = 0x4a5a62; box(g, "woodLight", [-0.75, 0.75, 0.735, 0.78, 0, 0.72], t, "XxYyZ"); rect(g, front(0.72), "paint", -0.75, 0.735, 0.75, 0.742, 0.001, 0x9a7044); box(g, "paint", [0.29, 0.71, 0.03, 0.735, 0.05, 0.66], leg, "XxZ"); for (const [a, b] of [[0.05, 0.3], [0.31, 0.51], [0.52, 0.72]] as V2[]) { slabOn(g, front(0.66), "paint", 0.305, a, 0.695, b, 0, 0.014, blend(leg, 0xffffff, 0.12), "lrtb"); handle(g, 0.5, b - 0.06, 0.672, 0.12); }
    for (const q of [0.05, 0.67]) box(g, "paint", [-0.72, -0.68, 0, 0.735, q - 0.02, q + 0.02], leg, "XxZz"); box(g, "paint", [-0.71, -0.69, 0.12, 0.15, 0.07, 0.65], leg, "XxYy"); box(g, "paint", [-0.68, 0.29, 0.52, 0.72, 0.08, 0.095], leg, "zZy");
    laptop(g, [-0.02, 0.78, 0.34], 0.12, l, screen); const T = top(0.78, -0.45, 0.42, 0.2); rect(g, T, "paint", -0.1, -0.14, 0.11, 0.15, 0.002, PAPER); for (let i = 0; i < 6; i++) line(g, T, [-0.08, 0.11 - i * 0.035], [l(0, 0.09), 0.11 - i * 0.035], 0.006, 0.0035, 0x6a6a72); ring(g, T, 0.05, -0.08, 0.034, 0.041, 0.0045, 0x9a6a3c, 14); mug(g, [-0.58, 0.78, 0.22], l);
    // a lamp on an elbow
    const J: V3[] = [[0.56, 0.8, 0.18], [0.63, 1.06, 0.12], [0.44, 1.24, 0.24]]; lathe(g, "paint", [0.56, 0.78, 0.18], [[0.075, 0], [0.07, 0.018], [0, 0.024]], { seg: 12, tint: RED }); stick(g, "paint", J[0]!, J[1]!, 0.014, 0.014, CHROME); stick(g, "paint", J[1]!, J[2]!, 0.014, 0.014, CHROME); lathe(g, "paint", [0.4, 1.13, 0.27], [[0, 0.045], [0.085, 0], [0.075, 0.045], [0.035, 0.1], [0.022, 0.125], [0, 0.128]], { seg: 11, roll: -0.35, tint: (_, j) => linear(j === 0 ? 0xf8ecc0 : RED) as V3 }); dress?.(g, l);
  });
}
/** Something soft lying down: puffed up in the middle and pinched at the corners. */
export function pillow(g: Kit, at: V3, w: number, h: number, d: number, yaw: number, tint: number, l: Luck, s: "cloth" = "cloth") {
  const N = 6, M = 5, b = batch(g, s), base = b.pos.length / 3, f = turned(at, yaw, l(-0.05, 0.08), l(-0.06, 0.06)), c = linear(tint), k = l(0, 50), H = (u: number, v: number) => Math.sqrt(Math.max(0, (1 - u ** 4) * (1 - v ** 4))) * h * (0.86 + 0.28 * noise(u * 2 + k, v * 2)), P = (u: number, v: number): V3 => { const q = 1 - 0.09 * (1 - Math.abs(u) ** 3) * (Math.abs(v) > 0.9 ? 1 : 0), r = 1 - 0.07 * (1 - Math.abs(v) ** 3) * (Math.abs(u) > 0.9 ? 1 : 0); return [(u * w * r) / 2, H(u, v), (v * d * q) / 2]; };
  for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const u = -1 + (2 * i) / N, v = -1 + (2 * j) / M, p = f.put(P(u, v)), e = 0.12, dx = H(Math.max(-1, u - e), v) - H(Math.min(1, u + e), v), dz = H(u, Math.max(-1, v - e)) - H(u, Math.min(1, v + e)), L = Math.hypot(dx, e * w, dz), n = f.way([dx / L, (e * w) / L, dz / L]), t = 0.72 + 0.28 * Math.min(1, H(u, v) / h); vertex(b, p[0], p[1], p[2], n[0], n[1], n[2], u * 0.2, v * 0.2, [c[0] * t, c[1] * t, c[2] * t]); }
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const q = base + j * (N + 1) + i, r = q + N + 1; b.idx.push(q, r, r + 1, q, r + 1, q + 1); }
}
/** Cloth thrown over a box `w` wide from `z0` to `z1`: flat on top, down both sides and the foot, with a wavy hem. */
export function drape(g: Kit, w: number, y: number, z0: number, z1: number, drop: number, tint: number, fold: number, l: Luck) {
  const across = [-1.02, -1.03, -0.94, -0.5, 0, 0.5, 0.94, 1.03, 1.02], down = [0, 0.09, 0.3, 0.55, 0.8, 0.97, 1, 1], N = across.length - 1, M = down.length - 1, b = batch(g, "cloth"), base = b.pos.length / 3, c = linear(tint), c2 = linear(fold), k = l(0, 60), pts: V3[] = [];
  for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const edge = i === 0 || i === N, foot = j === M, t = down[j]!, hem = (0.8 + 0.3 * noise(i * 1.7 + k, j * 1.3)) * drop, side = i < 2 || i > N - 2, wave = Math.sin((edge ? j * 2.3 : i * 1.9) + k) * 0.016; let Y = y + (side || j >= M - 1 ? -0.035 : 0.028 * noise(across[i]! * 3 + k, t * 5)), X = (across[i]! * w) / 2, Z = z0 + (z1 - z0) * t; if (edge) { Y = y - hem; X += Math.sign(across[i]!) * (0.012 + wave); } if (foot) { Y = y - hem; Z += 0.022 + wave; } pts.push([X, Y, Z]); }
  const at = (i: number, j: number) => pts[Math.max(0, Math.min(M, j)) * (N + 1) + Math.max(0, Math.min(N, i))]!;
  for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) { const p = at(i, j), a = at(i - 1, j), d = at(i + 1, j), e = at(i, j - 1), f = at(i, j + 1), u = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], v = [f[0] - e[0], f[1] - e[1], f[2] - e[2]], n = [v[1]! * u[2]! - v[2]! * u[1]!, v[2]! * u[0]! - v[0]! * u[2]!, v[0]! * u[1]! - v[1]! * u[0]!], L = Math.hypot(n[0]!, n[1]!, n[2]!) || 1, q = j < 2 ? c2 : c, m = i === 0 || i === N || j === M ? 0.78 : 1; vertex(b, p[0], p[1], p[2], n[0]! / L, n[1]! / L, n[2]! / L, p[0] / 1.2, (p[2] + p[1]) / 1.2, [q[0] * m, q[1] * m, q[2] * m]); }
  for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const q = base + j * (N + 1) + i, r = q + N + 1; b.idx.push(q, r, r + 1, q, r + 1, q + 1); }
}
export function bed(k: Kit, x: number, z: number, yaw: number, tint: number) {
  stand(k, x, 0, z, yaw, () => block(k, "cloth", [-0.73, 0.73, 0, 0.6, 0.01, 2.09]), (g, l) => {
    const wood = 0xe0b478, F = front(0.09), back: V2[] = [[-0.76, 0], [0.76, 0], [0.76, 0.86], [0.6, 1.0], [0.3, 1.1], [0, 1.13], [-0.3, 1.1], [-0.6, 1.0], [-0.76, 0.86]]; shape(g, F, "woodLight", back, 0, wood); shape(g, front(0.045), "woodLight", [...back].reverse().map(([a, b]): V2 => [a, b]), 0, wood); const v = batch(g, "woodLight"), c = pale(linear(0xc8985c)); for (let i = 1; i < back.length - 1; i++) { const p = back[i]!, q = back[i + 1]!, L = Math.hypot(q[0] - p[0], q[1] - p[1]), e = v.pos.length / 3; for (const [a, o] of [[p, 0.09], [p, 0.045], [q, 0.045], [q, 0.09]] as [V2, number][]) vertex(v, a[0], a[1], o, (q[1] - p[1]) / L, -(q[0] - p[0]) / L, 0, 0.1 + a[0] * 0.3, 0.66 + o, c); v.idx.push(e, e + 1, e + 2, e, e + 2, e + 3); }
    // a heart sawn out of it, by somebody with a jigsaw and an afternoon
    for (const s of [-1, 1]) disc(g, F, s * 0.045, 0.98, 0.05, 0.002, DARK, 8); shape(g, F, "paint", [[-0.089, 0.96], [0, 0.86], [0.089, 0.96], [0, 1.0]], 0.0025, DARK);
    for (const s of [-1, 1]) box(g, "woodLight", [s * 0.72 - 0.02, s * 0.72 + 0.02, 0.17, 0.33, 0.09, 2.08], wood, "XxY"); box(g, "woodLight", [-0.74, 0.74, 0.17, 0.44, 2.06, 2.1], wood, "XxYZ"); for (const s of [-1, 1]) box(g, "woodLight", [s * 0.69 - 0.035, s * 0.69 + 0.035, 0, 0.17, 2.02, 2.09], wood, "XxZz");
    box(g, "cloth", [-0.69, 0.69, 0.3, 0.52, 0.09, 2.05], 0xe8e4d8, "XxYZ"); drape(g, 1.42, 0.555, 0.72, 2.07, 0.25, tint, 0xf4eee0, l); for (const s of [-1, 1]) pillow(g, [s * 0.34, 0.5, 0.36], 0.6, 0.15, 0.4, s * 0.06, 0xf8f4ea, l);
    // tucked in: the duck gets the good side
    duck(g, [-0.32, 0.615, 0.36], 0.3, 1.5);
  });
}
export function wardrobe(k: Kit, x: number, z: number, yaw: number, tint: number) {
  stand(k, x, 0, z, yaw, () => block(k, "wood", [-0.6, 0.6, 0, 2.05, 0, 0.58]), (g) => {
    box(g, "paint", [-0.58, 0.58, 0.09, 1.96, 0.02, 0.54], tint, "XxZ"); box(g, "paint", [-0.6, 0.6, 0, 0.1, 0, 0.565], blend(tint, 0, 0.25), "XxYZ"); box(g, "paint", [-0.64, 0.64, 1.96, 2.05, 0, 0.6], blend(tint, 0xffffff, 0.3), "XxYyZ"); const f = front(0.54); for (const a of [-0.57, 0.007]) { door(g, f, a, 0.12, a + 0.563, 0.82, tint, 0.001); door(g, f, a, 0.835, a + 0.563, 1.94, tint, 0.001); } rect(g, f, "paint", -0.004, 0.12, 0.005, 1.94, 0.021, DARK);
    for (const s of [-1, 1]) lathe(g, "paint", [s * 0.05, 1.02, 0.558], [[0.009, 0], [0.009, 0.02], [0.02, 0.028], [0.014, 0.042], [0, 0.044]], { seg: 7, pitch: Math.PI / 2, tint: 0xd8b050 });
    // a looking glass, a sleeve that got shut in the door, a hat box on top
    rect(g, f, "paint", 0.09, 0.93, 0.49, 1.86, 0.021, 0xd8b878); rect(g, f, "paint", 0.11, 0.95, 0.47, 1.84, 0.0225, 0x9ab4bc); shape(g, f, "paint", [[0.15, 1.1], [0.2, 1.1], [0.42, 1.78], [0.33, 1.78]], 0.024, 0xc4d8dc); shape(g, f, "cloth", [[-0.02, 0.5], [0.03, 0.46], [0.07, 0.63], [0.004, 0.72], [-0.02, 0.7]], 0.026, 0xd86a4a); lathe(g, "paint", [-0.26, 2.05, 0.3], [[0.17, 0], [0.17, 0.13], [0.182, 0.13], [0.182, 0.18], [0, 0.185]], { seg: 14, tint: (_, j) => linear(j > 1 ? 0x3a5a78 : 0xe8dcc0) as V3 }); carton(g, 0.28, 2.05, 0.3, 0.42, 0.2, 0.34, luck([x, 2, z], 4), "HATS");
  });
}
/** Bricks, and a fire cut out of ply. */
export function hearth(k: Kit, x: number, z: number, yaw: number) {
  stand(k, x, 0, z, yaw, () => { block(k, "oldBrick", [-0.85, 0.85, 0, 1.25, 0, 0.5]); k.lamp([0, 0.75, 1.2], 0xff9040, 9, 6); }, (g, l) => {
    for (const s of [-1, 1]) box(g, "oldBrick", s > 0 ? [0.45, 0.85, 0, 1.12, 0, 0.5] : [-0.85, -0.45, 0, 1.12, 0, 0.5], 0xffffff, "XxZ"); box(g, "oldBrick", [-0.45, 0.45, 0.8, 1.12, 0, 0.5], 0xffffff, "yZ"); rect(g, front(0.04), "oldBrick", -0.45, 0, 0.45, 0.8, 0, 0x3a3230); box(g, "paint", [-0.5, 0.5, 0.79, 0.83, 0.48, 0.515], 0x33353a, "XxYyZ");
    box(g, "woodLight", [-0.94, 0.94, 1.12, 1.18, -0.01, 0.6], 0xe8c48c, "XxYyZ"); box(g, "woodLight", [-0.88, 0.88, 1.06, 1.12, 0.5, 0.55], 0xd8ac70, "XxyZ"); box(g, "whiteTile", [-0.85, 0.85, 0, 0.035, 0.5, 0.88], 0x8a5a4a, "XxYZ");
    const flame = (o: number, tint: number, s: number, dx: number) => { const F = front(o, dx, 0.14), P = (a: number, b: number): V2 => [a * s, b * s]; for (const q of [[P(-0.3, 0), P(0.3, 0), P(0.27, 0.14), P(-0.28, 0.14)], [P(-0.28, 0.14), P(-0.1, 0.14), P(-0.2, 0.36)], [P(-0.12, 0.14), P(0.11, 0.14), P(0.09, 0.3), P(-0.02, 0.52), P(-0.07, 0.3)], [P(0.09, 0.14), P(0.27, 0.14), P(0.22, 0.4)]]) shape(g, F, "paint", q, 0, tint); }; flame(0.2, 0xd8381c, 1.18, 0.02); flame(0.27, 0xf08020, 0.95, -0.03); flame(0.33, 0xf8c838, 0.6, 0.03);
    for (const [a, r, y] of [[0.3, 0.052, 0.09], [0.38, 0.045, 0.09], [0.345, 0.05, 0.165]] as V3[]) { const X = -0.27 + l(-0.03, 0.03); lathe(g, "wood", [X, y, a], [[0, 0], [r, 0], [r, 0.54], [0, 0.54]], { seg: 8, yaw: Math.PI / 2 + l(-0.08, 0.08), pitch: Math.PI / 2, tint: (_, j) => linear(j === 0 || j === 3 ? 0xf0d0a0 : 0xa07850) as V3 }); } for (const s of [-1, 1]) box(g, "paint", [s * 0.2 - 0.012, s * 0.2 + 0.012, 0, 0.045, 0.12, 0.46], DARK, "XxYZ");
    say(g, front(0.503, 0, 0), "WET PAINT", 0, 0.94, 0.07, 0xf4ead0, 0.004, l);
    // a clock that's right twice a day, a jug of flowers, a trophy
    lathe(g, "paint", [0, 1.18, 0.26], [[0.12, 0], [0.12, 0.03], [0, 0.03]], { seg: 4, yaw: Math.PI / 4, tint: 0x8a5c38 }); lathe(g, "paint", [0, 1.31, 0.23], [[0.115, 0], [0.115, 0.05], [0.098, 0.056], [0.095, 0.05], [0, 0.05]], { seg: 16, pitch: Math.PI / 2, tint: (_, j) => linear(j > 2 ? PAPER : 0xb8863c) as V3 }); const C = front(0.283, 0, 1.31); for (let i = 0; i < 12; i += 3) { const a = (i / 12) * 6.283; line(g, C, [Math.sin(a) * 0.07, Math.cos(a) * 0.07], [Math.sin(a) * 0.088, Math.cos(a) * 0.088], 0.007, 0, INK); } line(g, C, [0, 0], [0.045, 0.02], 0.009, 0.001, INK); line(g, C, [0, 0], [-0.01, 0.072], 0.006, 0.0015, INK); posy(g, [-0.6, 1.18, 0.3], l, 6); posy(g, [0.62, 1.18, 0.28], l, 4);
    lathe(g, "paint", [0.36, 1.18, 0.28], [[0.05, 0], [0.05, 0.03], [0.012, 0.045], [0.014, 0.09], [0.055, 0.13], [0.065, 0.2], [0.055, 0.2], [0, 0.15]], { seg: 9, tint: 0xe0b040 });
  });
}
/** A tin dustbin with a lid that nearly fits. */
export function dustbin(k: Kit, x: number, y: number, z: number, yaw: number) { stand(k, x, y, z, yaw, () => {}, (g) => { const c = linear(0xa8b2b4), R = 0.25; lathe(g, "paint", [0, 0, 0], [[R * 0.84, 0], [R * 0.86, 0.02], [R * 0.97, 0.56], [R, 0.58], [R, 0.6], [R * 0.93, 0.6]], { seg: 20, tint: (u, j) => { const q = (Math.round(u * 20) % 2 ? 1.05 : 0.38) * (j < 2 ? 0.6 : 1); return j < 3 ? [c[0] * q, c[1] * q, c[2] * q] : [c[0], c[1], c[2]]; } }); lathe(g, "paint", [0.02, 0.6, 0.01], [[R * 1.07, -0.012], [R * 1.07, 0.025], [R * 0.9, 0.045], [R * 0.4, 0.085], [0, 0.09]], { seg: 20, pitch: 0.09, tint: (u, j) => { const q = (j > 1 && Math.round(u * 20) % 4 === 0 ? 0.75 : 1) * 0.95; return [c[0] * q, c[1] * q, c[2] * q]; } }); box(g, "paint", [-0.05, 0.05, 0.705, 0.72, -0.01, 0.01], 0x7a8486, "XxYyZz"); for (const s of [-1, 1]) { box(g, "paint", [s * 0.05 - 0.008, s * 0.05 + 0.008, 0.68, 0.72, -0.01, 0.01], 0x7a8486, "XxZz"); const e = endOn(s * 0.243, s as 1 | -1, 0, 0.46); ring(g, e, 0, 0, 0.04, 0.055, 0.012, 0x7a8486, 10); } say(g, front(0.238), "NOT ART", 0, 0.32, 0.06, 0x3a3632, 0.006); }); }
export { scrap };
