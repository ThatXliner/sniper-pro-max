import { linear, vertex, type Kit } from "../../kit";
import { surfaceOf } from "../../surfaces";
import { BOOK_PARTS } from "../../marks";
import { mix, type Face, type V2, type V3 } from "../../parts/forms";
import { blend, aglow, lathe, luck, type Luck, near, seen } from "../../parts/hand";
import { bookcase, type Volume } from "../../parts/books";
import { add, batch, hash, limb, noise, rgb, skin, smooth, stick, sub, unit } from "../../parts/mesh";
import { write } from "../../parts/odds";
import { place } from "../../parts/plan";
import { railMarks } from "../../parts/used";
import { rail } from "../../parts/ways";
import { BRASS, DARK, OAK } from "./books";
import { arcTop, boardAt, boardOn, cast, flat, hoopBar, laid, lug, moulding, on3, openBook, oval, paper, pileUp, rect, shape, staves, stroke, tome, type Board } from "./joinery";
import { felt } from "./solids";

/** What stands about in the reading room, as it looks from a chair. Everything in here is only drawn. */

const TAU = Math.PI * 2, UP: V3 = [0, 1, 0];
const HIDES = [0x8c3428, 0x2f5548, 0xb8803c, 0x3c4a78, 0x6a3a50, 0x9a5a30];

/** A banker's lamp: a trough of green glass on a brass stem, with a chain. 100 triangles. `yaw` is the way its reader sits. */
export function banker(g: Kit, p: V3, yaw: number) {
  cast(g, "banker", p, yaw, (g) => {
    lathe(g, "enamel", [0, 0, 0], [[0.092, 0], [0.086, 0.014], [0.013, 0.045], [0.011, 0.35]], { seg: 8, tint: BRASS });
    const L = 0.15, row = (e: number): V3[] => Array.from({ length: 7 }, (_, i): V3 => { const a = Math.PI * (i / 6); return [e, 0.315 + Math.sin(a) * 0.085, Math.cos(a) * 0.075]; }), deep = rgb(0x1f7a4c), light = rgb(0x4cb880), glass = (_: number, j: number) => { const t = Math.sin((j / 6) * Math.PI); return [0, 1, 2].map((q) => mix(light[q]!, deep[q]!, t * 0.85)) as V3; };
    skin(g, "paint", [row(-L), row(L)], { soup: false, solid: false, tint: glass, crease: 0.2 }); for (const e of [-1, 1]) { const f = row(e * L); g.poly("paint", e < 0 ? f : f.reverse(), [e, 0, 0], f.map((q): V2 => [q[2], q[1]]), 0x2a8a58, false, false); }
    const w = L - 0.008, d = 0.066, y = 0.322; g.poly("lampWarm", [[-w, y, -d], [w, y, -d], [w, y, d], [-w, y, d]], [0, -1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], 0xffffff, false, false);
    for (const z of [-0.076, 0.076]) g.box("enamel", 0, 0.306, z, L * 2 + 0.01, 0.014, 0.008, { solid: false, bevel: 0, tint: BRASS }); lathe(g, "enamel", [0, 0.398, 0], [[0.022, 0], [0, 0.028]], { seg: 6, tint: BRASS }); upright(g, [0.09, 0, 0.03], 0, 3, 0.003, 0.22, 0.32, BRASS);
  });
}

/** Bent beech with a leather pad. `yaw` puts its back at -z. Nobody ever leaves two the same way. */
export function bentwood(g: Kit, p: V3, yaw: number) {
  const l = luck(p, 7), wood = rgb(near(l, 0xc88858, 0.16)), base = rgb(l.pick([0x8c3038, 0x7a2c30, 0x8a4a30, 0x2f5a48, 0x8c3038])), worn = l(0.9, 1.35);
  // in the mould the pad's colour is how bright it is, and then 1 where people sit
  laid(g, () => cast(g, "bentwood", p, yaw, (g) => {
    const pipe = (pts: V3[], r: number, seg = 4) => limb(g, "wood", pts, () => r, seg, { solid: false, soup: false, crease: -1 });
    lathe(g, "wood", [0, 0.42, 0], [[0.2, 0], [0.215, 0.02], [0.175, 0.04]], { seg: 12 });
    lathe(g, "paint", [0, 0.452, 0], [[0.18, 0], [0.172, 0.022], [0.09, 0.034], [0, 0.026]], { seg: 12, tint: (u, j) => [[0.6, 0.85, 1, 1.06][j]! * (0.92 + hash(Math.round(u * 12), j) * 0.16), j > 1 ? 1 : 0, 0] });
    for (const e of [-1, 1]) pipe([[e * 0.14, 0.43, 0.13], [e * 0.165, 0.2, 0.165], [e * 0.185, 0, 0.2]], 0.019, 3);
    // the back legs and the back are one stick, steamed and bent
    const back = (w: number, y0: number, y1: number, n: number): V3[] => Array.from({ length: n }, (_, i): V3 => { const a = Math.PI * (i / (n - 1)), y = y0 + Math.sin(a) ** 0.75 * (y1 - y0); return [-Math.cos(a) * w, y, -0.17 - Math.max(0, y - 0.43) * 0.16]; });
    pipe([[-0.18, 0, -0.23], [-0.172, 0.22, -0.19], ...back(0.17, 0.43, 0.93, 8), [0.172, 0.22, -0.19], [0.18, 0, -0.23]], 0.016); pipe(back(0.095, 0.45, 0.82, 6), 0.011, 3); pipe(Array.from({ length: 9 }, (_, i): V3 => [Math.cos((i / 8) * TAU) * 0.176, 0.24, Math.sin((i / 8) * TAU) * 0.176]), 0.009, 3);
  }, (s, m, i, q) => (s === "wood" ? wood[q]! : base[q]! * m[i]! * (m[i + 1] ? worn : 1))));
}

/** Out of the wall to where somebody's reading: an open book, or a few shut ones, or nothing. */
export function reading(g: Kit, p: V3, yaw: number) {
  const l = luck(p, 9), n = l(), hide = l.pick(HIDES), at = (x: number, z: number): V3 => [p[0] + Math.cos(yaw) * x + Math.sin(yaw) * z, p[1], p[2] - Math.sin(yaw) * x + Math.cos(yaw) * z];
  if (n < 0.62) { openBook(g, p, yaw + l(-0.22, 0.22), l(0.86, 1.04), hide); if (l.one(3)) tome(g, at(0.36, -0.05), yaw + l(-0.5, 0.5), 0.17, 0.24, 0.035, l.pick(HIDES), Math.floor(l(0, 56))); } else if (n < 0.86) pileUp(g, p, yaw + Math.PI / 2, Math.floor(l(2, 5)), Math.floor(l(0, 900)));
  if (l.one(2)) { const q = at(0.05, 0.02), a = yaw + l(-0.6, 0.6), c = Math.cos(a), s = Math.sin(a), P = (x: number, z: number): V3 => [q[0] + x * c + z * s, q[1] + 0.003, q[2] - x * s + z * c]; if (n >= 0.86) { paper(g, [P(-0.1, 0.14), P(0.1, 0.14), P(0.1, -0.14), P(-0.1, -0.14)], BOOK_PARTS.slipB, 0xfff4e0); stick(g, "enamel", [q[0] - 0.08, q[1] + 0.014, q[2] + 0.05], [q[0] + 0.06, q[1] + 0.014, q[2] + 0.12], 0.007, 0.007, 0x2a3a5a); } }
}

// ---------------------------------------------------------------- pictures
const FACES = [0xe8b890, 0xc08860, 0xf0c8a4, 0x8a5a40, 0xe0b088, 0xa8744c, 0x6a4430], HAIRS = [0x5a4030, 0x2a2420, 0xd8d0c4, 0xb06a38, 0x8a8078, 0x3a2a20], COATS = [0x7a3a34, 0x34486a, 0x8a6a3a, 0x3a5a48, 0x5a3a5a, 0x2f2f38, 0x9a8a6a], GROUNDS = [0x4a6a64, 0x7a6644, 0x55607a, 0x6a4440, 0x5c6a50, 0x3f4a44];
/** Somebody who gave the library money, `h` tall in a gilt frame. No two look alike and none of them look pleased. */
export function sitter(g: Kit, f: Face, u: number, y: number, h: number, who: number) {
  const b = boardOn(g, f, u, y + h / 2), W = h * 0.78, T = 0.075, w = W - T * 2, H = h - T * 2, d = (n: number) => hash(who * 3.7 + 1, n), pick = <X>(a: readonly X[], n: number) => a[Math.floor(d(n) * a.length)]!, skinTone = FACES[who % FACES.length]!, hair = pick(HAIRS, 2), coat = COATS[(who * 3 + 1) % COATS.length]!, ground = GROUNDS[(who * 5 + 2) % GROUNDS.length]!, style = who % 7, beard = (who * 5 + 1) % 6, S = H * 0.5, turn = d(9) < 0.5 ? -1 : 1;
  moulding(b, "enamel", 0, 0, w, H, T, 0.07, blend(BRASS, 0x8a6030, d(12) * 0.5)); const dim = rgb(ground, 0.35), lit = rgb(ground, 1.25); shape(b, "paint", rect(0, 0, w, H), 0.012, turn > 0 ? [dim, rgb(ground, 0.5), rgb(ground, 0.75), lit] : [rgb(ground, 0.5), dim, lit, rgb(ground, 0.75)]);
  const P = (pts: V2[]) => pts.map(([x, v]): V2 => [x * S * turn, v * S]), put = (pts: V2[], layer: number, tint: number) => { const q = P(pts); shape(b, "paint", turn > 0 ? q : q.reverse(), 0.013 + layer * 0.0016, tint); }, line = (a: V2, c: V2, w0: number, w1: number, layer: number, tint: number) => { const [p, q] = P([a, c]) as [V2, V2]; stroke(b, "paint", p, q, w0 * S, w1 * S, 0.013 + layer * 0.0016, tint); }, dark = (c: number, t = 0.35) => blend(c, 0x1a1210, t);
  const cx = 0.03, cy = 0.26, rx = 0.23 + d(3) * 0.05, ry = 0.31 + d(4) * 0.05, wide = 0.6 + d(5) * 0.1, X = Math.min(wide, (w / S) * 0.5 - 0.005);
  // long hair and hats go behind the head
  if (style === 1) put(oval(cx, cy - 0.06, rx + 0.12, ry + 0.16, 14), 1, dark(hair, 0.2)); if (style === 4) put(oval(cx - 0.02, cy + ry + 0.09, 0.15, 0.13, 10), 1, hair);
  put([[-X, -1], [X, -1], [X * 0.98, -0.62], [0.36, -0.36], [0.14, -0.24], [-0.1, -0.24], [-0.34, -0.36], [-X * 0.98, -0.62]], 2, coat); put([[-X, -1], [-0.16, -1], [-0.2, -0.42], [-0.34, -0.36], [-X * 0.98, -0.62]], 3, dark(coat, 0.3));
  put([[-0.02, -0.8], [0.17, -0.26], [0.1, -0.1], [-0.08, -0.1], [-0.15, -0.26]], 4, 0xece2cc); line([-0.13, -0.24], [-0.02, -0.86], 0.13, 0.03, 5, dark(coat, 0.15)); line([0.16, -0.24], [0, -0.86], 0.13, 0.03, 5, blend(coat, 0xffffff, 0.08));
  put([[-0.1, -0.2], [0.12, -0.2], [0.14, 0.06], [-0.1, 0.06]], 5, dark(skinTone, 0.3)); if (d(6) < 0.5) { put([[0, -0.25], [0.15, -0.17], [0.15, -0.35]], 7, pick([0x9a2f2c, 0x2a3a5a, 0x2a2422], 7)); put([[0.01, -0.25], [-0.13, -0.35], [-0.13, -0.17]], 7, pick([0x9a2f2c, 0x2a3a5a, 0x2a2422], 7)); } else line([0.01, -0.2], [-0.01, -0.62], 0.07, 0.12, 7, pick([0x7a2a34, 0x3a5a48, 0xb08a3a], 7));
  for (const e of [-1, 1]) put(oval(cx + e * (rx + 0.005), cy - 0.02, 0.04, 0.07, 8), 6, dark(skinTone, e < 0 ? 0.3 : 0.1)); put(oval(cx, cy, rx, ry, 18), 7, skinTone); put(oval(cx, cy, rx, ry, 9, Math.PI * 0.5, Math.PI * 1.5), 8, dark(skinTone, 0.16));
  // hair on top, parted, bald, bobbed or under a hat
  if (style !== 3) put([...oval(cx, cy + 0.01, rx + 0.025, ry + 0.045, 12, 0.1, Math.PI - 0.1), [cx - rx * 0.78, cy + ry * 0.42], [cx - rx * 0.1, cy + ry * (0.5 + d(8) * 0.14)], [cx + rx * 0.72, cy + ry * 0.36]] as V2[], 9, hair); else for (const e of [-1, 1]) put(oval(cx + e * rx * 0.95, cy + 0.06, 0.05, 0.12, 8), 9, hair);
  if (style === 5) { line([cx - 0.4, cy + ry * 0.62], [cx + 0.42, cy + ry * 0.7], 0.06, 0.06, 13, 0x26222a); put([[cx - 0.24, cy + ry * 0.66], [cx + 0.26, cy + ry * 0.7], [cx + 0.22, cy + ry + 0.26], [cx - 0.2, cy + ry + 0.24]], 13, 0x322c36); line([cx - 0.235, cy + ry * 0.8], [cx + 0.25, cy + ry * 0.84], 0.05, 0.05, 14, 0x8a3a34); }
  const ey = cy + 0.03, shut = d(13) < 0.12; for (const e of [-1, 1]) { const x = cx + 0.02 + e * rx * 0.44; if (shut) line([x - 0.05, ey], [x + 0.05, ey], 0.014, 0.014, 10, dark(skinTone, 0.65)); else { put(oval(x, ey, 0.052, 0.03, 8), 10, 0xf0e8dc); put(oval(x + 0.012, ey, 0.025, 0.028, 7), 11, pick([0x3a2a1c, 0x34506a, 0x3f5a3a], 11)); line([x - 0.058, ey + 0.026], [x + 0.058, ey + 0.028], 0.016, 0.012, 12, dark(skinTone, 0.6)); } line([x - e * 0.05, ey + 0.075 + (who % 3) * 0.012], [x + e * 0.07, ey + 0.085 - (who % 2) * 0.02], 0.034, 0.014, 11, dark(hair, 0.25)); }
  put([[cx + 0.015, ey + 0.01], [cx - 0.035, ey - 0.13], [cx + 0.045, ey - 0.135]], 10, dark(skinTone, 0.24)); put(oval(cx + 0.012, ey - 0.13, 0.042, 0.026, 7), 11, blend(skinTone, 0xd86a50, 0.22)); line([cx - 0.065, ey - 0.2], [cx + 0.085, ey - 0.2 + (d(14) - 0.6) * 0.04], 0.018, 0.012, 11, 0x7a3a34);
  if (beard === 0) put([[cx - rx * 0.92, cy - ry * 0.12], [cx - rx * 0.55, cy - ry * 0.45], [cx + 0.01, cy - ry * 0.36], [cx + rx * 0.6, cy - ry * 0.45], [cx + rx * 0.92, cy - ry * 0.12], [cx + rx * 0.7, cy - ry * 0.95], [cx, cy - ry * 1.32], [cx - rx * 0.7, cy - ry * 0.95]].reverse() as V2[], 10, hair); if (beard === 0 || beard === 2) { put([[cx + 0.01, ey - 0.145], [cx - 0.13, ey - 0.2], [cx - 0.16, ey - 0.165]].reverse() as V2[], 13, dark(hair, 0.1)); put([[cx + 0.01, ey - 0.145], [cx + 0.18, ey - 0.165], [cx + 0.15, ey - 0.2]].reverse() as V2[], 13, dark(hair, 0.1)); }
  if (who % 4 === 1) { for (const e of [-1, 1]) for (let i = 0; i < 8; i++) { const c = (q: number): V2 => [cx + 0.02 + e * rx * 0.44 + Math.cos((q / 8) * TAU) * 0.078, ey + Math.sin((q / 8) * TAU) * 0.066]; line(c(i), c(i + 1), 0.013, 0.013, 14, 0xc8a050); } line([cx + 0.02 - rx * 0.44 + 0.078, ey + 0.01], [cx + 0.02 + rx * 0.44 - 0.078, ey + 0.01], 0.012, 0.012, 14, 0xc8a050); }
  // the brass plate, with two screws and a line nobody reads
  const q = boardOn(g, f, u, y - 0.09); lug(q, "enamel", 0, 0, 0.34, 0.08, 0, 0.012, BRASS, 0.004); shape(q, "paint", rect(0, 0.012, 0.2, 0.012), 0.0135, 0x5a4020); shape(q, "paint", rect(0, -0.012, 0.14, 0.008), 0.0135, 0x5a4020); for (const e of [-1, 1]) shape(q, "paint", oval(e * 0.15, 0, 0.008, 0.008, 6), 0.0135, 0x4a3420);
}

/** The front of a card drawer: a card in a brass frame, a knob, and now and then one that somebody hasn't pushed home. */
export function drawer(b: Board, w: number, h: number, l: Luck) {
  const out = l.one(16) ? l(0.05, 0.16) : 0, z = 0.016 + out, tint = near(l, 0xf0c090, 0.13); lug(b, "wood", 0, 0, w, h, out ? 0 : 0.0, z, tint, out ? 0 : 0.005); const card = (["cardA", "cardB", "cardC", "cardD"] as const)[Math.floor(l(0, 4))]!, cw = 0.115, ch = 0.058, y = h * 0.16;
  shape(b, "enamel", rect(0, y, cw + 0.018, ch + 0.018), z + 0.0015, BRASS); if (!l.one(23)) paper(b.g, [on3(b, -cw / 2, y - ch / 2, z + 0.003), on3(b, cw / 2, y - ch / 2, z + 0.003), on3(b, cw / 2, y + ch / 2, z + 0.003), on3(b, -cw / 2, y + ch / 2, z + 0.003)], BOOK_PARTS[card], near(l, 0xf4e8d0, 0.1)); else shape(b, "paint", rect(0, y, cw, ch), z + 0.003, 0x4a3020);
  const k = -h * 0.26, r = 0.017, q = batch(b.g, "enamel"), brass = linear(BRASS), T = 0.02 / surfaceOf("enamel").tile;
  for (let i = 0; i < 5; i++) { const base = q.pos.length / 3, a = ((i + 0.5) / 5) * TAU, c = Math.cos(a), t = Math.sin(a); for (let j = 0; j < 4; j++) { const e = ((i + (j === 1 || j === 2 ? 1 : 0)) % 5) / 5 * TAU, w = j < 2 ? r * 0.55 : r, p = on3(b, Math.cos(e) * w, k + Math.sin(e) * w, j < 2 ? z : z + 0.02); vertex(q, p[0], p[1], p[2], b.r[0] * c + b.u[0] * t, b.r[1] * c + b.u[1] * t, b.r[2] * c + b.u[2] * t, j === 1 || j === 2 ? T : 0, j < 2 ? 0 : T, brass); } q.idx.push(base, base + 1, base + 2, base, base + 2, base + 3); } shape(b, "enamel", oval(0, k, r, r, 5), z + 0.02, 0xe8c070);
  if (out > 0) { const t = h / 2 - 0.03; for (let i = 0; i < 4; i++) { const q = 0.02 + (out / 4) * i; paper(b.g, [on3(b, -w * 0.4, t - 0.01, q), on3(b, w * 0.4, t - 0.01, q), on3(b, w * 0.4, t + 0.03 + (i % 2) * 0.012, q + 0.006), on3(b, -w * 0.4, t + 0.03 + (i % 2) * 0.012, q + 0.006)], BOOK_PARTS[i % 2 ? "slipB" : "slipA"], 0xf4ead4); } }
}

/** The face of a clock, `r` across from its middle. `at` is the time in hours. `part` draws only that, for a clock whose hands can move. */
export function dial(b: Board, r: number, at: number, part?: "face" | "hour" | "minute") {
  const hand = (a: number, long: number, w: number, z: number) => { const s = Math.sin(a), c = Math.cos(a), at = (q: number): V2 => [s * q * r, c * q * r]; stroke(b, "enamel", at(-0.16), at(long * 0.7), w * 0.7, w, z, 0x20242c); stroke(b, "enamel", at(long * 0.7), at(long), w * 2, w * 0.2, z, 0x20242c); };
  if (!part || part === "hour") hand((at / 12) * TAU, 0.56, r * 0.05, 0.016); if (!part || part === "minute") { hand((at % 1) * TAU, 0.86, r * 0.036, 0.021); shape(b, "enamel", oval(0, 0, r * 0.06, r * 0.06, 10), 0.025, BRASS); } if (part && part !== "face") return;
  shape(b, "paint", oval(0, 0, r, r, 40), 0.004, 0xf2e8d0); shape(b, "paint", oval(0, 0, r * 0.62, r * 0.62, 32), 0.011, 0xe8dabc);
  const N = 40, rows: V2[] = [[1.12, 0], [1.1, 0.05], [1.02, 0.055], [0.97, 0.008]]; for (let q = 0; q < 3; q++) for (let i = 0; i < N; i++) { const [p, s] = [rows[q]!, rows[q + 1]!], P = (n: number, [m, z]: V2) => on3(b, Math.cos((n / N) * TAU) * r * m, Math.sin((n / N) * TAU) * r * m, z), way = [1, 0, -1][q]!, flat = q === 1 ? 1 : 0.2, n = (t: number): V3 => { const a = (t / N) * TAU, v = [0, 1, 2].map((j) => (b.r[j]! * Math.cos(a) + b.u[j]! * Math.sin(a)) * way + b.n[j]! * flat) as V3, L = Math.hypot(...v); return [v[0] / L, v[1] / L, v[2] / L]; }; b.g.poly("enamel", [P(i, p), P(i + 1, p), P(i + 1, s), P(i, s)], [n(i), n(i + 1), n(i + 1), n(i)], [[i / 9, 0], [(i + 1) / 9, 0], [(i + 1) / 9, 0.05], [i / 9, 0.05]], BRASS, false, false); }
  for (let i = 0; i < 60; i++) { const a = (i / 60) * TAU, five = i % 5 === 0; if (!five) { if (i % 5 === 2 || i % 5 === 3 || i % 5 === 1 || i % 5 === 4) stroke(b, "paint", [Math.sin(a) * r * 0.9, Math.cos(a) * r * 0.9], [Math.sin(a) * r * 0.93, Math.cos(a) * r * 0.93], 0.004, 0.004, 0.007, 0x4a4038); continue; } stroke(b, "paint", [Math.sin(a) * r * 0.86, Math.cos(a) * r * 0.86], [Math.sin(a) * r * 0.94, Math.cos(a) * r * 0.94], 0.012, 0.016, 0.007, 0x2a2420); }
  const ROMAN = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"]; ROMAN.forEach((t, i) => { const a = (i / 12) * TAU, s = r * 0.17; write(b.g, t, on3(b, Math.sin(a) * r * 0.73, Math.cos(a) * r * 0.73, 0.015), b.r, UP, t.length > 2 ? s * 0.8 : s, 0x2a2420, { middle: true, thick: r * 0.028 }); });
}

/** A fire with a chimney over it, drawn with the wall behind at z 0. `top` is where the ceiling is. */
export function hearth(g: Kit, top: number) {
  const b = boardAt(g, [0, 0, 0], 0), stone = 0xe8dcc8, B = 0.42, W = 1.7;
  // the breast, with the panel the picture hangs on
  lug(b, "paint", 0, (1.2 + top) / 2, W, top - 1.2, 0, B - 0.06, 0xf4e6cc); moulding(boardAt(g, [0, 0, B - 0.06], 0), "paint", 0, 2.62, W - 0.36, top - 1.62, 0.05, 0.03, 0xf8ecd4); lug(b, "paint", 0, top - 0.09, W + 0.2, 0.18, 0, B + 0.08, 0xf0dfc0, 0.03);
  // marble round it: two legs on blocks, a lintel with a keystone, a shelf in two steps
  for (const e of [-1, 1]) { lug(b, "marble", e * 0.68, 0.56, 0.32, 1.12, 0, 0.5, stone, 0.006); lug(b, "marble", e * 0.68, 0.09, 0.36, 0.18, 0, 0.53, stone, 0.012); const p = boardAt(g, [0, 0, 0.5], 0); lug(p, "marble", e * 0.68, 0.58, 0.2, 0.68, -0.01, 0.018, 0xfff4e4, 0.012); lug(p, "marble", e * 0.68, 1.0, 0.2, 0.1, -0.01, 0.03, 0xfff4e4, 0.01); }
  lug(b, "marble", 0, 1.0, 1.04, 0.24, 0, 0.485, stone); lug(b, "marble", 0, 1.0, 0.2, 0.26, 0.4, 0.52, 0xfff4e4, 0.02); g.box("marble", 0, 1.115, 0.27, 1.84, 0.04, 0.56, { solid: false, tint: stone, bevel: 0.012 }); g.box("marble", 0, 1.15, 0.28, 1.94, 0.055, 0.62, { solid: false, tint: 0xfff4e4, bevel: 0.018 });
  // brick inside, black where it matters
  const soot = (p: V3): V3 => { const f = Math.max(0.05, 0.42 - Math.max(0, 1 - Math.abs(p[0]) * 2.2) * 0.3 - p[1] * 0.12); return [f, f * 0.9, f * 0.82]; }, wall = (pts: V3[], n: V3, uv: V2[]) => { g.poly("oldBrick", pts, n, uv, 0xffffff, false, false); const c = g.batches.get("oldBrick")!.col, at = c.length - 12; pts.forEach((p, i) => soot(p).forEach((v, j) => (c[at + i * 3 + j] = v))); };
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const x = (q: number) => mix(-0.34, 0.34, q / 4), y = (q: number) => (q / 3) * 0.9; wall([[x(i), y(j), 0.05], [x(i + 1), y(j), 0.05], [x(i + 1), y(j + 1), 0.05], [x(i), y(j + 1), 0.05]], [0, 0, 1], [[x(i), y(j)], [x(i + 1), y(j)], [x(i + 1), y(j + 1)], [x(i), y(j + 1)]]); }
  for (const e of [-1, 1]) { const q: V3[] = [[e * 0.52, 0, 0.485], [e * 0.34, 0, 0.05], [e * 0.34, 0.9, 0.05], [e * 0.52, 0.9, 0.485]], uv: V2[] = [[0, 0], [0.47, 0], [0.47, 0.9], [0, 0.9]]; if (e < 0) { q.push(q.shift()!); uv.push(uv.shift()!); } wall(e < 0 ? q : q.reverse(), [-e * 0.92, 0, 0.39], e < 0 ? uv : uv.reverse()); }
  g.poly("rubber", [[-0.52, 0.89, 0.05], [0.52, 0.89, 0.05], [0.52, 0.89, 0.485], [-0.52, 0.89, 0.485]], [0, -1, 0], [[0, 0], [1, 0], [1, 1], [0, 1]], 0x101010, false, false); g.box("granite", 0, 0, 0.62, 1.94, 0.045, 0.78, { solid: false, tint: 0xa89888, bevel: 0.012 });
  // a grate, three logs burnt through the middle, and what they've come to
  for (const e of [-1, 1]) { lathe(g, "enamel", [e * 0.33, 0.045, 0.42], [[0.03, 0], [0.018, 0.05], [0.014, 0.28], [0.034, 0.32], [0.022, 0.36], [0, 0.375]], { seg: 7, tint: 0x5a5048 }); stick(g, "enamel", [e * 0.33, 0.13, 0.42], [e * 0.33, 0.13, 0.1], 0.022, 0.022, 0x2a2826); } for (let i = 0; i < 6; i++) stick(g, "enamel", [-0.25 + i * 0.1, 0.12, 0.42], [-0.25 + i * 0.1, 0.12, 0.1], 0.014, 0.014, 0x2a2826); for (const y of [0.13, 0.22]) stick(g, "enamel", [-0.33, y, 0.42], [0.33, y, 0.42], 0.016, 0.016, 0x2a2826);
  const LOGS: [V3, V3, number][] = [[[-0.3, 0.18, 0.2], [0.29, 0.19, 0.27], 0.055], [[-0.26, 0.19, 0.34], [0.31, 0.18, 0.3], 0.048], [[-0.2, 0.28, 0.3], [0.24, 0.29, 0.22], 0.045]]; LOGS.forEach(([a, c, r], i) => limb(g, "bark", Array.from({ length: 6 }, (_, q): V3 => { const t = q / 5; return [mix(a[0], c[0], t), mix(a[1], c[1], t) + (hash(i, q) - 0.5) * 0.02, mix(a[2], c[2], t)]; }), (t) => r * (0.86 + hash(i + 9, Math.round(t * 5)) * 0.25), 7, { solid: false, soup: false, cap: true, tint: (_u, q) => { const t = Math.abs(q / 5 - 0.5) * 2, f = 0.08 + t * t * 0.5; return [f, f * 0.8, f * 0.66]; } }));
  aglow(g, () => { for (let i = 0; i < 13; i++) { const h = (q: number) => hash(i + 3, q), r = 0.022 + h(1) * 0.03; g.box(h(2) < 0.55 ? "lampAmber" : "rubber", mix(-0.24, 0.24, h(3)), 0.046 + h(4) * 0.02 + (i % 3) * 0.028, mix(0.14, 0.38, h(5)), r * 1.6, r, r * 1.4, { yaw: h(6) * 3, roll: h(7) - 0.5, solid: false, bevel: 0, tint: 0x3a3430 }); } });
  for (const [x, z, s, lean] of [[-0.14, 0.24, 0.8, 0.03], [0.02, 0.27, 1.15, -0.03], [0.15, 0.22, 0.75, 0.02], [-0.04, 0.17, 0.9, 0.05], [0.09, 0.31, 0.5, -0.04]] as const) { const P: V2[] = [[-0.045, 0], [-0.062, 0.07], [-0.03, 0.17], [lean, 0.3], [0.028, 0.16], [0.06, 0.07], [0.042, 0]]; for (const [cx, sx] of [[1, 0.35], [0.35, -1]] as const) for (const way of [1, -1]) { const q = P.map(([a, y]): V3 => [x + a * s * cx, 0.2 + y * s, z + a * s * sx]), L = Math.hypot(cx, sx); aglow(g, () => flat(g, "lampAmber", q, [(-sx / L) * way, 0, (cx / L) * way], P, 0xffffff)); } }
  // a fender to keep the rug out of it, and the irons
  for (const [a, c] of [[[-0.86, 0.96], [0.86, 0.96]], [[-0.86, 0.5], [-0.86, 0.96]], [[0.86, 0.5], [0.86, 0.96]]] as [V2, V2][]) { stick(g, "enamel", [a[0], 0.19, a[1]], [c[0], 0.19, c[1]], 0.028, 0.02, BRASS); stick(g, "enamel", [a[0], 0.075, a[1]], [c[0], 0.075, c[1]], 0.02, 0.03, BRASS); const n = Math.round(Math.hypot(a[0] - c[0], a[1] - c[1]) / 0.115); for (let i = 1; i < n; i++) stick(g, "enamel", [mix(a[0], c[0], i / n), 0.07, mix(a[1], c[1], i / n)], [mix(a[0], c[0], i / n) + 0.0001, 0.18, mix(a[1], c[1], i / n)], 0.01, 0.01, BRASS); } for (const e of [-0.86, 0.86]) lathe(g, "enamel", [e, 0.045, 0.96], [[0.03, 0], [0.018, 0.03], [0.018, 0.15], [0.034, 0.18], [0, 0.215]], { seg: 8, tint: BRASS });
  lathe(g, "enamel", [1.08, 0, 0.34], [[0.1, 0], [0.09, 0.02], [0.012, 0.035], [0.01, 0.6], [0.026, 0.63], [0, 0.66]], { seg: 8, tint: BRASS }); for (const [x, z, end] of [[1.03, 0.36, 0], [1.13, 0.36, 1], [1.08, 0.29, 2]] as const) { stick(g, "enamel", [x, 0.08, z], [x + 0.002, 0.58, z], 0.011, 0.011, 0x3a3634); lathe(g, "enamel", [x, 0.56, z], [[0.008, 0], [0.017, 0.03], [0, 0.06]], { seg: 6, tint: BRASS }); if (end === 1) g.box("enamel", x, 0.05, z, 0.09, 0.11, 0.012, { solid: false, bevel: 0, tint: 0x3a3634 }); if (end === 2) lathe(g, "cloth", [x, 0.05, z], [[0.03, 0], [0.026, 0.12], [0, 0.14]], { seg: 7, tint: 0x6a5238 }); }
  // on the shelf: a clock that's stopped, candlesticks, and letters nobody has answered
  g.box("wood", 0.12, 1.205, 0.47, 0.26, 0.05, 0.16, { solid: false, tint: DARK, bevel: 0.01 }); g.box("wood", 0.12, 1.255, 0.47, 0.2, 0.2, 0.13, { solid: false, tint: OAK, bevel: 0.012 }); const top3: V2[] = oval(0.12, 1.455, 0.1, 0.07, 8, 0, Math.PI); for (const [z, n] of [[0.535, 1], [0.405, -1]] as const) { const q = top3.map(([x, y]): V3 => [x, y, z]); g.poly("paint", n > 0 ? q : q.reverse(), [0, 0, n], q.map((v): V2 => [v[0], v[1]]), 0x7a4c2c, false, false); } skin(g, "paint", top3.map(([x, y]) => [[x, y, 0.535], [x, y, 0.405]] as V3[]), { solid: false, soup: false, tint: 0x7a4c2c, crease: 0 }); dial(boardAt(g, [0.12, 1.39, 0.536], 0), 0.075, 4.2);
  for (const x of [0.62, 0.78]) { lathe(g, "enamel", [x, 1.205, 0.48], [[0.06, 0], [0.05, 0.014], [0.014, 0.03], [0.012, 0.16], [0.028, 0.18], [0.028, 0.19]], { seg: 8, tint: BRASS }); lathe(g, "paint", [x, 1.39, 0.48], [[0.013, 0], [0.013, x > 0.7 ? 0.06 : 0.13], [0, x > 0.7 ? 0.065 : 0.137]], { seg: 6, tint: 0xf0e8d0 }); }
}

/** A trolley for books on their way home: two rows either side, a tray of them on top, castors and a rail to push it by. The body is already there. */
export function trolley(g: Kit) {
  const l = luck([0, 0, 0], 12); for (const e of [-1, 1]) { const x = e * 0.565; g.box("wood", x, 0.12, 0, 0.032, 0.99, 0.74, { solid: false, tint: OAK, bevel: 0 }); g.box("wood", x, 1.11, 0, 0.036, 0.09, 0.56, { solid: false, tint: OAK, bevel: 0 }); for (const z of [-0.2, 0.2]) stick(g, "enamel", [e * 0.58, 0.95, z], [e * 0.65, 0.95, z], 0.02, 0.02, BRASS); hoopRail(g, [e * 0.652, 0.94, -0.26], [e * 0.652, 0.94, 0.26]); }
  g.box("wood", 0, 1.045, 0, 1.1, 0.025, 0.7, { solid: false, tint: OAK, bevel: 0 }); for (const z of [-0.345, 0.345]) g.box("wood", 0, 1.07, z, 1.1, 0.05, 0.02, { solid: false, tint: DARK, bevel: 0 }); g.box("wood", 0, 0.085, 0, 1.14, 0.05, 0.7, { solid: false, tint: DARK, bevel: 0 });
  for (const x of [-0.46, 0.46]) for (const z of [-0.27, 0.27]) { const turn = l(0, 3); g.cyl("rubber", x - Math.sin(turn) * 0.016, 0.045, z - Math.cos(turn) * 0.016, 0.045, 0.045, 0.032, 9, { yaw: turn, pitch: Math.PI / 2, solid: false, tint: 0x55504c }); g.box("enamel", x, 0.045, z, 0.052, 0.05, 0.03, { yaw: turn + Math.PI / 2, solid: false, bevel: 0, tint: 0x8a8680 }); }
  const n = Math.floor(l(1, 4)); for (let i = 0; i < n; i++) pileUp(g, [-0.36 + i * 0.34 + l(-0.05, 0.05), 1.07, l(-0.1, 0.1)], l(-0.4, 0.4), Math.floor(l(1, 5)), Math.floor(l(0, 999)));
}
const hoopRail = (g: Kit, a: V3, b: V3) => limb(g, "enamel", [a, b], () => 0.016, 6, { solid: false, soup: false, cap: true, crease: 0.2, tint: BRASS });

/** Glass over something nobody may touch: brass corners and rims, and the glint of the panes. `w` by `h` by `d`, on `y`. */
export function glazed(g: Kit, y: number, w: number, h: number, d: number) {
  for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) upright(g, [x, 0, z], Math.PI / 4, 4, 0.0105, y, y + h, BRASS); for (const q of [y, y + h - 0.012]) { for (const z of [-d / 2, d / 2]) g.box("enamel", 0, q, z, w, 0.014, 0.016, { solid: false, bevel: 0, tint: BRASS }); for (const x of [-w / 2, w / 2]) g.box("enamel", x, q, 0, 0.016, 0.014, d, { solid: false, bevel: 0, tint: BRASS }); }
}

/** A case for the room behind, full of what gets sent for: the bookcase everybody has, wider. */
export function store(g: Kit) {
  const l = luck([0, 0, 0], 14), rows = Array.from({ length: 4 }, (): Volume[] => { const out: Volume[] = []; let u = -0.58, set = 0; while (u < 0.5) { const n = Math.floor(l(2, 7)), w = l(0.035, 0.07), high = l(0.24, 0.38), hide = l.pick(HIDES); set++; for (let i = 0; i < n && u + w < 0.58; i++, u += w) out.push({ u, w: w - 0.002, high: high * l(0.95, 1.04), hide, set, gilt: l.one(3) }); if (l.one(3)) u += l(0.05, 0.18); } return out; });
  place(g, { x: 0 }, () => bookcase(g, rows)); for (const x of [-0.72, 0.72]) g.box("wood", x, 0, 0.2, 0.16, 2.06, 0.36, { solid: false, tint: 0xb08058, bevel: 0.008 }); pileUp(g, [0.3, 2.1, 0.2], 1.5, 3, Math.floor(l(0, 500)));
}

/** A dish of light let into a ceiling, with a brass rim. */
export const dish = (g: Kit, x: number, y: number, z: number) => { lathe(g, "enamel", [x, y - 0.05, z], [[0.2, 0], [0.24, 0.012], [0.25, 0.05]], { seg: 18, tint: BRASS }); lathe(g, "lampWarm", [x, y - 0.12, z], [[0, 0], [0.12, 0.018], [0.2, 0.075]], { seg: 18 }); };

/** Hoop of candles gone electric, as wide as two people. */
export function candles(g: Kit, x: number, y: number, z: number, top: number) {
  hoopBar(g, "enamel", (t) => [x + Math.cos(t) * 1.1, y, z + Math.sin(t) * 1.1], (t) => [Math.cos(t), 0, Math.sin(t)], () => UP, 0.05, 0.09, 36, BRASS); hoopBar(g, "enamel", (t) => [x + Math.cos(t) * 0.42, y - 0.1, z + Math.sin(t) * 0.42], (t) => [Math.cos(t), 0, Math.sin(t)], () => UP, 0.03, 0.05, 18, BRASS);
  for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, c = Math.cos(a), s = Math.sin(a), p: V3 = [x + c * 1.1, y + 0.045, z + s * 1.1]; if (i % 2) { lathe(g, "enamel", p, [[0.014, 0], [0.055, 0.03], [0.02, 0.034]], { seg: 7, tint: BRASS }); lathe(g, "limewash", [p[0], p[1] + 0.03, p[2]], [[0.022, 0], [0.022, 0.15], [0, 0.155]], { seg: 6 }); aglow(g, () => lathe(g, "lampWarm", [p[0], p[1] + 0.185, p[2]], [[0.012, 0], [0.028, 0.035], [0.018, 0.08], [0, 0.125]], { seg: 6 })); } if (i % 4 === 0) { stick(g, "enamel", [p[0], y + 0.03, p[2]], [x, y + 1.5, z], 0.022, 0.022, BRASS); stick(g, "enamel", [p[0], y, p[2]], [x + c * 0.42, y - 0.1, z + s * 0.42], 0.024, 0.03, BRASS); } }
  lathe(g, "enamel", [x, y + 1.42, z], [[0, -0.06], [0.06, 0], [0.09, 0.05], [0.03, 0.1], [0.022, 0.16]], { seg: 8, tint: BRASS }); stick(g, "enamel", [x, y + 1.5, z], [x + 0.001, top, z], 0.026, 0.026, BRASS);
}

// ---------------------------------------------------------------- round the drum

/** An upright of a brass rail: `n` sided, `r` from its middle to its corners, turned by `yaw`. Two triangles a side. */
function upright(g: Kit, p: V3, yaw: number, n: 3 | 4, r: number, lo: number, hi: number, tint: number) {
  const b = batch(g, "enamel"), tile = surfaceOf("enamel").tile, c = linear(tint), w = r * 1.5, y0 = p[1] + lo, y1 = p[1] + hi;
  for (let i = 0; i < n; i++) {
    const a = -yaw - ((i + 1) / n) * TAU, h = Math.PI / n, nx = Math.cos(a), nz = Math.sin(a), ux = p[0] + Math.cos(a + h) * r, uz = p[2] + Math.sin(a + h) * r, vx = p[0] + Math.cos(a - h) * r, vz = p[2] + Math.sin(a - h) * r, s0 = (i * w) / tile, s1 = ((i + 1) * w) / tile, base = b.pos.length / 3;
    vertex(b, ux, y0, uz, nx, 0, nz, s0, lo / tile, c); vertex(b, vx, y0, vz, nx, 0, nz, s1, lo / tile, c); vertex(b, vx, y1, vz, nx, 0, nz, s1, hi / tile, c); vertex(b, ux, y1, uz, nx, 0, nz, s0, hi / tile, c); b.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
}
/** The posts and bars of `long` metres of rail. `at` gives the floor at a share of the way, `yaw` which way the rail runs there. */
function uprights(g: Kit, long: number, at: (t: number) => V3, yaw: (t: number) => number) {
  const posts = Math.max(1, Math.round(long / 1.4)), bars = Math.max(1, Math.round(long / 0.2)), tint = (t: number, f: number) => near(luck(at(t), 3), BRASS, f);
  for (let i = 0; i <= posts; i++) upright(g, at(i / posts), yaw(i / posts) + Math.PI / 4, 4, 0.028, -0.05, 0.96, tint(i / posts, 0.1));
  for (let i = 1; i < bars; i++) { const t = i / bars, off = Math.abs(t * posts - Math.round(t * posts)) * (long / posts); if (off > 0.06) upright(g, at(t), yaw(t), 3, 0.0135, 0.08, 0.96, tint(t, 0.07)); }
}
const rubbed = (t: number, seed: number): V3 => rgb(BRASS, 0.84 + 0.3 * smooth(0.3, 0.8, noise(t * 0.6 + 7, seed)));
/** Brass rail from `a` to `b`, level: posts, bars and a rail worn bright on top. What stops people is the kit's own. */
export function straightRail(k: Kit, a: V3, b: V3) {
  felt(k, (k) => rail(k, a, b, "bars", BRASS));
  seen(k, (g) => {
    const d = unit(sub(b, a)), long = Math.hypot(...sub(b, a)), P = (t: number, up = 0): V3 => { const p = add(a, d, t * long); return [p[0], p[1] + up, p[2]]; }, side: V3 = [-d[2], 0, d[0]], n = Math.max(1, Math.round(long / 1.4));
    for (const [h, w, t] of [[0.9775, 0.05, 0.045], [0.085, 0.03, 0.03]] as const) hoopBar(g, "enamel", (q) => P(q, h), () => side, () => UP, w, t, n, (q) => rubbed(q * long, a[0] + a[2]), 0, 1);
    uprights(g, long, P, () => Math.atan2(d[0], d[2])); railMarks(g, luck(P(0.5), 40), P, "bars", 1);
  });
}
/** The same bent to a curve. Angles in radians. */
export function bentRail(g: Kit, r: number, y: number, a0: number, a1: number) {
  const long = (a1 - a0) * r, P = (a: number, up: number): V3 => [Math.cos(a) * r, y + up, Math.sin(a) * r], n = Math.max(2, Math.round(long / 0.95)), side = (t: number): V3 => [Math.cos(t), 0, Math.sin(t)];
  for (const [h, w, t] of [[0.9775, 0.05, 0.045], [0.085, 0.03, 0.03]] as const) hoopBar(g, "enamel", (q) => P(q, h), side, () => UP, w, t, n, (q) => rubbed(q * r, r), a0, a1);
  uprights(g, long, (t) => P(mix(a0, a1, t), 0), (t) => -mix(a0, a1, t));
  for (let i = 0; i < Math.floor(long / 3); i++) { const m = mix(a0, a1, (i + 0.5) / Math.floor(long / 3)); railMarks(g, luck(P(m, 0), 40), (t, up) => P(m + ((t - 0.5) * 1.3) / r, up), "bars", 1); }
}
/** Panelled parapet on a curve, `r` its middle: boards, a raised panel to every metre, a foot and a broad rail. Angles in radians. */
export function bentWall(g: Kit, r: number, y: number, a0: number, a1: number) {
  const n = Math.max(1, Math.round(((a1 - a0) * r) / 0.85)), inner = Math.cos(5.625 * (Math.PI / 180)), R = (q: number, out: number) => (out > 0 ? q * inner - 0.003 : q + 0.003);
  for (const out of [1, -1] as const) {
    const o = (d: number) => R(r + out * d, out), at = o(0.1); staves(g, at, out, y + 0.13, y + 0.93, a0, a1, OAK, { wide: 0.34 }); staves(g, o(0.13), out, y, y + 0.14, a0, a1, DARK, { along: true }); staves(g, o(0.16), out, y + 0.92, y + 0.99, a0, a1, DARK, { along: true });
    const [i0, i1] = out > 0 ? [o(0.09), o(0.13)] : [o(0.13), o(0.09)]; arcTop(g, "wood", i0, i1, y + 0.14, a0, a1, DARK); const [u0, u1] = out > 0 ? [o(0.09), o(0.16)] : [o(0.16), o(0.09)]; arcTop(g, "wood", u0, u1, y + 0.92, a0, a1, DARK, -1);
    for (let i = 0; i < n; i++) { const p = mix(a0, a1, i / n) + 0.09 / r, q = mix(a0, a1, (i + 1) / n) - 0.09 / r, f = at + out * 0.016; staves(g, f, out, y + 0.24, y + 0.82, p, q, 0xf4cc9c, { wide: 0.36, seed: i * 7 });
      for (const [h, up] of [[0.82, 1], [0.24, -1]] as const) arcTop(g, "wood", Math.min(at, f), Math.max(at, f), y + h, p, q, up > 0 ? 0xf4cc9c : 0x9a7a58, up); for (const [a, e] of [[p, -1], [q, 1]] as const) { const c = Math.cos(a), s = Math.sin(a), l: V3[] = [[c * at, y + 0.24, s * at], [c * f, y + 0.24, s * f], [c * f, y + 0.82, s * f], [c * at, y + 0.82, s * at]]; const N: V3 = [-s * e, 0, c * e]; laid(g, () => flat(g, "wood", l, N, [[0.3, 0], [0.316, 0], [0.316, 0.58], [0.3, 0.58]], 0xd8ac80)); } }
  }
  arcTop(g, "wood", R(r - 0.16, -1), R(r + 0.16, 1), y + 0.99, a0, a1, DARK);
  for (const [a, e] of [[a0, -1], [a1, 1]] as const) { const c = Math.cos(a), s = Math.sin(a); for (const [q, h0, h1, t] of [[0.1, 0, 0.92, OAK], [0.16, 0.92, 0.99, DARK], [0.13, 0, 0.14, DARK]] as const) { const m = a + (e * (q === 0.1 ? 0 : 0.003)) / r, C = Math.cos(m), S = Math.sin(m), l: V3[] = [[C * (r - q), y + h0, S * (r - q)], [C * (r + q), y + h0, S * (r + q)], [C * (r + q), y + h1, S * (r + q)], [C * (r - q), y + h1, S * (r - q)]]; flat(g, "wood", l, [-s * e, 0, c * e], l.map((p): V2 => [p[0] + p[2], p[1]]), t); } }
}
