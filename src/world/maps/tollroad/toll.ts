/** The toll plaza close up, and the blocks where the cables go to ground. All of it only looked at: the walls, posts and blocks behind it are the map's. */
import type { Kit } from "../../kit";
import { lathe, luck, near, own, pare, seen, under } from "../../parts/hand";
import type { V2, V3 } from "../../parts/forms";
import { hung } from "../../parts/hung";
import { limb, placed } from "../../parts/mesh";
import { cat, mug, write } from "../../parts/odds";
import { mark, strip } from "../../parts/wear";
import { flat } from "../../shapes";
import { shade } from "../../steelwork";
import { bit, floor, pane, stencil, ROPE } from "./steel";

const UP: V3 = [0, 1, 0], sides = (_x: number, y: number) => Math.abs(y) > 0.96;
/** A fat steel drum full of sand at the end of an island, striped, dented and scraped by everybody who was looking for change. */
export function buffer(k: Kit, x: number, y: number, z: number, away: number) {
  seen(k, (g) => {
    const l = luck([x, y, z], 31), R = 0.515, H = 1, dents = Array.from({ length: 3 }, () => [away + l(-0.09, 0.09), l(0.25, 0.8), l(0.02, 0.07)] as const), rows = [0, 0.2, 0.36, 0.66, 0.82, 1.0], N = 12;
    for (let j = 0; j < rows.length - 1; j++) { const black = j === 1 || j === 3, c = black ? 0x26251f : 0xe8c040; lathe(g, "paint", [x, y, z], [[R, rows[j]!], [R, rows[j + 1]!]], { seg: N, tint: near(l, c, 0.03), dent: (u, e) => { const h = rows[j + e]!; let d = 1; for (const [a, b, q] of dents) { const t = Math.hypot((((u - a + 1.5) % 1) - 0.5) * 5, (h - b) * 3); if (t < 1) d -= q * (1 - t); } return d; } }); }
    lathe(g, "gravel", [x, y + H - 0.05, z], [[R - 0.03, 0], [0, 0.06]], { seg: N, tint: 0xd0b890 }); lathe(g, "paint", [x, y + H, z], [[R, 0], [R - 0.035, 0], [R - 0.035, -0.05]], { seg: N, tint: 0xc8a838 });
  });
}
/** Inside a booth and round its edges. The desk is to -z, the hatches to either side and the way in at the back. `lane` is its number and `shut` says nobody's coming. */
export function booth(k: Kit, x: number, z: number, lane: number, tint: number, shut: boolean) {
  seen(k, (g) => placed(g, [x, 0, z], 0, () => {
    const l = luck([0, 0, 0], 32), cream = 0xe8e0cc, D = 1.03, desk = -1.1;
    // corner posts over the joints, a skirting and a painted band
    pare(g, () => { for (const a of [-0.9, 0.9]) for (const b of [-1.4, 1.4]) bit(g, "paint", a, 0.2, b, 0.15, 2.55, 0.15, near(l, tint, 0.05)); }, sides); for (const e of [-1, 1]) { const q = e * 0.952; for (const [y0, y1, c] of [[0.22, 0.4, 0x3a3834], [0.92, 1.12, tint]] as const) { const a: V3[] = [[q, y0, e * 1.32], [q, y0, -e * 1.32], [q, y1, -e * 1.32], [q, y1, e * 1.32]]; flat(g, "paint", a, c, false); } }
    pane2(g, -0.82, 0.82, 0.92, 1.12, -1.452, tint); pane2(g, -0.82, 0.82, 0.22, 0.4, -1.452, 0x3a3834);
    // a ledge at each hatch, a frame round it and the glass pushed back in its runner
    for (const e of [-1, 1]) { const wx = e * 0.9; bit(g, "enamel", wx + e * 0.05, 1.17, 0.2, 0.32, 0.035, 1.56, 0xd8d8d0); bit(g, "enamel", wx, 2.28, 0.2, 0.15, 0.045, 1.58, 0xc8c8c0); for (const q of [-0.55, 0.95]) bit(g, "enamel", wx, 1.2, q, 0.14, 1.1, 0.05, 0xc8c8c0); lathe(g, "enamel", [wx + e * 0.12, 1.206, 0.1], [[0.075, 0.002], [0, 0.001]], { seg: 8, tint: 0x8a8a84 }); }
    bit(g, "enamel", 0, 1.17, -1.4, 1.26, 0.035, 0.2, 0xd8d8d0); bit(g, "enamel", 0, 2.28, -1.4, 1.26, 0.045, 0.14, 0xc8c8c0);
    // the number over it, on both the ways you come
    for (const e of [-1, 1]) { lathe(g, "paint", [0, 2.55, e * 1.66], [[0.2, 0], [0.2, 0.03], [0, 0.03]], { seg: 14, pitch: (e * Math.PI) / 2, tint: 0xf0ece0 }); write(g, `${lane}`, [0, 2.55, e * 1.694], [e, 0, 0], UP, 0.24, 0x2a2622, { middle: true }); }
    // the desk: a till, coins in a tray, something hot
    const till = l.pick([-0.3, 0.3]); own(g, l, () => pare(g, () => { bit(g, "paint", till, D, desk, 0.36, 0.12, 0.34, 0x4a5a58); bit(g, "paint", till, D + 0.1, desk - 0.08, 0.32, 0.17, 0.14, 0x3f4e4c); }, under)); for (let i = 0; i < 6; i++) { const u = till - 0.1 + (i % 3) * 0.09, v = desk + 0.05 + Math.floor(i / 3) * 0.07; floor(g, "paint", u - 0.03, u + 0.03, v - 0.022, v + 0.022, D + 0.123, i === 5 ? 0xc83a2a : cream); } pane(g, "paint", till - 0.12, till + 0.12, D + 0.17, D + 0.24, desk - 0.006, 0x1e2a22); write(g, l.pick(["2-50", "0-00", "9-99"]), [till, D + 0.205, desk - 0.003], [1, 0, 0], UP, 0.045, 0x9ae07a, { middle: true });
    bit(g, "wood", -till, D, desk + 0.03, 0.32, 0.03, 0.22, 0x8a6a48); for (let i = 0; i < 3; i++) { const h = l(0.01, 0.06), q = -till - 0.1 + i * 0.1; lathe(g, "enamel", [q, D + 0.03, desk + 0.03 + l(-0.05, 0.05)], [[0.026, 0], [0.026, h], [0, h]], { seg: 5, tint: i % 2 ? 0xd8b060 : 0xd0d0c8 }); } mug(g, [0.02, D, desk + 0.12], l);
    if (!shut) { const q: V3 = [-Math.sign(till) * 0.62, D, desk - 0.05]; lathe(g, "paint", q, [[0.05, 0], [0.05, 0.2], [0.035, 0.235]], { seg: 8, tint: l.pick([0xa83a2c, 0x3f6f8a, 0x5a7a4a]) }); lathe(g, "enamel", [q[0], q[1] + 0.235, q[2]], [[0.038, 0], [0.034, 0.06], [0, 0.065]], { seg: 8, tint: 0xd0d0c8 }); }
    // somewhere to sit, and what the last one pinned up
    const sx = l(-0.25, 0.25), sz = l(-0.4, -0.1), sy = 0.22; lathe(g, "paint", [sx, sy + 0.56, sz], [[0.17, 0], [0.19, 0.06], [0, 0.085]], { seg: 8, tint: 0x8a3a30 }); lathe(g, "enamel", [sx, sy, sz], [[0.2, 0], [0.04, 0.05], [0.03, 0.56]], { seg: 6, tint: 0x5a5a58 });
    const rates = [["CAR", "2"], ["BUS", "5"], ["GOAT", "1"]]; for (const e of [-1, 1]) { const q = e * 0.845; flat(g, "cloth", (e > 0 ? [[q, 1.5, -1.24], [q, 1.5, -0.66], [q, 2.1, -0.66], [q, 2.1, -1.24]] : [[q, 1.5, -0.66], [q, 1.5, -1.24], [q, 2.1, -1.24], [q, 2.1, -0.66]]) as V3[], e > 0 ? 0xe8e0cc : l.pick([0xd8c890, 0xc8d8d0]), false); if (e < 0) ["BACK", "IN", l.pick(["AN HOUR", "SPRING", "MAY"])].forEach((a, i) => write(g, a, [q + 0.006, 1.97 - i * 0.16, -0.95], [0, 0, -1], UP, 0.075, 0x2a2622, { middle: true, l })); else rates.forEach(([a, b], i) => { write(g, a!, [q - 0.006, 1.95 - i * 0.16, -1.04], [0, 0, 1], UP, 0.08, 0x2a2622, { middle: true, l }); write(g, b!, [q - 0.006, 1.95 - i * 0.16, -0.74], [0, 0, 1], UP, 0.08, 0xa8302a, { middle: true, l }); }); }
    if (shut && l.one(2)) cat(g, [sx, sy + 0.635, sz], l(0, 6), l); if (l.one(2)) { bit(g, "paint", -0.2, 2.16 - 0.96, -1.36, 0.26, 0.15, 0.09, l.pick([0x3a3834, 0xa84a30, 0x4a6a7a]), { bevel: 0.012 }); bit(g, "enamel", -0.1, 1.35, -1.38, 0.006, 0.22, 0.006, 0xc8c8c0, { roll: -0.5 }); }
    // rain down the outside
    for (const e of ["x-", "x+"] as const) { const f = { k: g, side: e, at: e === "x+" ? 0.953 : -0.953 } as const; strip(f, "runoff", -1.32, -0.6, 1.9, 0.84, { tint: 0x40352a, slide: l(0, 9), strength: 0.6 }); strip(f, "grime", -1.32, 1.32, 0.22, 0.5, { tint: 0x40352a, slide: l(0, 9), strength: 0.8 }); }
  }));
}
const pane2 = (g: Kit, x0: number, x1: number, y0: number, y1: number, z: number, tint: number) => flat(g, "paint", [[x1, y0, z], [x0, y0, z], [x0, y1, z], [x1, y1, z]], tint, false);
/** The barrier: a cabinet, an arm in one piece that thins toward its end, a weight to balance it and a disc to say what it means. `s` is which way the arm points and `up` how far it's lifted. */
export function arm(k: Kit, p: V3, s: number, up: number) {
  seen(k, (g) => {
    const l = luck(p, 33), [x, y, z] = p; own(g, l, () => pare(g, () => { bit(g, "paint", x, y, z, 0.3, 0.06, 0.36, 0x4a4a46); bit(g, "paint", x, y + 0.06, z, 0.24, 0.86, 0.3, 0xe8c040, { bevel: 0.015 }); bit(g, "paint", x, y + 0.92, z, 0.29, 0.08, 0.35, 0xc8a030, { bevel: 0.015 }); }, under)); for (const e of [-1, 1]) for (let i = 0; i < 3; i++) { const q = z + e * 0.153, a = y + 0.16 + i * 0.17, c: V3[] = [[x - 0.12, a, q], [x + 0.12, a + 0.1, q], [x + 0.12, a + 0.18, q], [x - 0.12, a + 0.08, q]]; flat(g, "paint", e > 0 ? c : c.reverse(), 0x26251f, false); }
  });
  // hit anywhere, it bounces on its pin
  const hub: V3 = [p[0] + s * 0.02, p[1] + 0.86, p[2] + 0.2]; hung(k, hub, () => seen(k, (g) => {
    const z = p[2], L = up ? 4.35 : 3.3, a = up, n = 7, P = (t: number, v: number, o: number): V3 => [hub[0] + s * (Math.cos(a) * t - Math.sin(a) * v), hub[1] + Math.sin(a) * t + Math.cos(a) * v, hub[2] + o], h = (t: number) => 0.075 - 0.035 * (t / L);
    for (let i = 0; i < n; i++) { const t0 = i ? (L * i) / n : 0.0, t1 = (L * (i + 1)) / n, c = i % 2 ? 0xc8402f : 0xf0ece0, H0 = h(t0), H1 = h(t1), d = 0.028; for (const [v0, o0, v1, o1] of [[-1, 1, 1, 1], [1, -1, -1, -1], [1, 1, 1, -1], [-1, -1, -1, 1]] as const) { const q = [P(t0, v0 * H0, o0 * d), P(t1, v0 * H1, o0 * d), P(t1, v1 * H1, o1 * d), P(t0, v1 * H0, o1 * d)]; flat(g, "paint", s > 0 ? q : q.reverse(), c, false); } } const tip = [P(L, -h(L), 0.028), P(L, -h(L), -0.028), P(L, h(L), -0.028), P(L, h(L), 0.028)]; flat(g, "paint", s > 0 ? tip : tip.reverse(), 0xc8402f, false);
    // what balances it, and the pin it turns on
    const w = P(-0.34, 0, 0); bit(g, "enamel", w[0], w[1] - 0.13, w[2], 0.34, 0.26, 0.09, 0x4a4844, { roll: s * a }); bit(g, "enamel", P(-0.12, 0, 0)[0], P(-0.12, 0, 0)[1] - 0.04, w[2], 0.3, 0.08, 0.05, 0x6a6862, { roll: s * a }); lathe(g, "enamel", [hub[0], hub[1], z + 0.14], [[0.1, 0], [0.1, 0.11], [0.05, 0.12], [0.05, 0.16], [0, 0.16]], { seg: 8, pitch: Math.PI / 2, tint: 0x8a8880 });
    const m = P(L * 0.52, 0, 0); for (const e of [-1, 1]) { lathe(g, "paint", [m[0], m[1], m[2] + e * 0.03], [[0.25, 0.012], [0, 0.012]], { seg: 16, pitch: (e * Math.PI) / 2, tint: 0xf0ece0 }); lathe(g, "paint", [m[0], m[1], m[2] + e * 0.043], [[0.22, 0], [0, 0.001]], { seg: 16, pitch: (e * Math.PI) / 2, tint: 0xc8402f }); write(g, "STOP", [m[0], m[1], m[2] + e * 0.05], [e, 0, 0], UP, 0.13, 0xf4f0e4, { middle: true }); }
  }), { rocks: true, yoke: [0, 1], most: 0.16, weight: 0.3, beat: 9, dies: 0.14, cry: ["can_clank", 0.7, 0.7] });
}
/** Under the roof: shallow beams from side to side, the pipe the lamps are fed through, and the number of each lane. */
export function soffit(k: Kit, z: number, y: number, tint: number) {
  seen(k, (g) => { pare(g, () => { for (let x = -22; x <= 22; x += 4) bit(g, "limewash", x, y - 0.17, z, 0.2, 0.18, 7.7, 0xe0d8cc); for (const e of [-1, 1]) bit(g, "limewash", 0, y - 0.1, z + e * 3.75, 47.4, 0.1, 0.24, 0xe0d8cc); bit(g, "enamel", 0, y - 0.21, z + 1.15, 40, 0.045, 0.045, 0x8a8a84); }, (_x, ny) => ny > 0.9); for (const x of [-16.3, -8.8, 0, 8.8, 16.3]) { bit(g, "enamel", x, y - 0.12, z + 0.6, 0.045, 0.045, 1.1, 0x8a8a84); bit(g, "enamel", x, y - 0.2, z + 1.15, 0.16, 0.16, 0.12, 0x9a9a92); } for (const x of [-20, -12.6, -5, 5, 12.6, 20]) for (const e of [-1, 1]) { bit(g, "shipPaint", x, 0.22, z + e * 3.2, 0.56, 0.05, 0.56, shade(tint, 0.85)); } });
}

// ---------------------------------------------------------------- where the cables end

/** The casting that spreads the cable into the block: ribs, a row of nuts along each foot, and the cable itself coming up into its mouth. It stands where the plain box stops people, 2.2 by 1.5 by 3.4 round `p`. */
export function saddle(k: Kit, p: V3, from: V3, tint: number) {
  seen(k, (g) => {
    const l = luck(p, 35), [x, y, z] = p, W = 1.1, H = 1.5, z0 = z - 1.7, z1 = z + 1.7, dark = shade(tint, 0.86);
    // the cable climbs out of its slot in the wall and into a steel throat
    const mouth: V3 = [x, y + 0.72, z0 + 0.1], mid: V3 = [x, y + 0.12, (from[2] + z0) / 2]; limb(g, "shipPaint", [from, [x, (from[1] + mid[1]) / 2 - 0.02, (from[2] * 2 + z0) / 3], mid, mouth], () => ROPE, 14, { solid: false, soup: false, tint: shade(tint, 1.05) });
    lathe(g, "shipPaint", [x, y + 0.5, z0 - 0.42], [[ROPE + 0.05, 0], [ROPE + 0.16, 0], [ROPE + 0.16, 0.12], [ROPE + 0.08, 0.14], [ROPE + 0.2, 0.62]], { seg: 14, pitch: Math.PI / 2 - 0.36, tint: dark });
    const line: V2[] = [[z0, 0.14], [z0 + 0.25, 1.25], [z0 + 0.7, H], [z1 - 0.9, H], [z1 - 0.1, 0.8], [z1, 0.14]]; pare(g, () => bit(g, "shipPaint", x, y, z, W * 2, 0.14, z1 - z0, dark, { bevel: 0.025 }), under);
    const q = W - 0.22; for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i]!, line[i + 1]!]; flat(g, "shipPaint", [[x + q, y + a[1], a[0]], [x - q, y + a[1], a[0]], [x - q, y + b[1], b[0]], [x + q, y + b[1], b[0]]], tint, false); }
    for (const e of [-1, 1]) { const side: V3[] = line.map(([c, h]): V3 => [x + e * q, y + h, c]); flat(g, "shipPaint", e < 0 ? [...side].reverse() : side, tint, false); for (let i = 0; i < 4; i++) { const u = z0 + 0.62 + i * 0.72, h = i === 3 ? 0.98 : 1.3, t = 0.045; for (const w of [-1, 1]) { const r: V3[] = [[x + e * q, y + 0.14, u + w * t], [x + e * (W - 0.04), y + 0.14, u + w * t], [x + e * q, y + h, u + w * t]]; flat(g, "shipPaint", w * e > 0 ? r : r.reverse(), dark, false); } const c: V3[] = [[x + e * (W - 0.04), y + 0.14, u + t], [x + e * (W - 0.04), y + 0.14, u - t], [x + e * q, y + h, u - t], [x + e * q, y + h, u + t]]; flat(g, "shipPaint", e > 0 ? c : c.reverse(), shade(tint, 1.1), false); }
      pare(g, () => { for (let i = 0; i < 5; i++) bit(g, "enamel", x + e * (W - 0.13), y + 0.14, z0 + 0.26 + i * 0.72, 0.1, 0.09, 0.1, 0x9a948a, { yaw: l(0, 1) }); }, under); }
    // the lid you grease it through, and what it was rated for by somebody who has since left
    pare(g, () => bit(g, "shipPaint", x, y + H, z - 0.1, 0.8, 0.05, 0.9, shade(tint, 1.1), { bevel: 0.015 }), under); for (const a of [-0.33, 0.33]) for (const b of [-0.38, 0.38]) bit(g, "enamel", x + a, y + H + 0.05, z - 0.1 + b, 0.06, 0.035, 0.06, 0x9a948a); floor(g, "enamel", x - 0.2, x + 0.2, z - 0.24, z + 0.04, y + H + 0.054, 0xc8b070);
  });
}
/** What weather and shuttering did to a block. The front stands at `z` and faces the bridge, `out` is its far side, and it runs back `deep`. */
export function block(k: Kit, x0: number, x1: number, high: number, z: number, deep: number, g0: number) {
  seen(k, (g) => {
    const l = luck([x0, high, z], 36), f = { k: g, side: "z-", at: z } as const, inner = g0 > 0 ? x0 : x1, s = { k: g, side: g0 > 0 ? "x-" : "x+", at: inner } as const;
    strip(f, "runoff", x0, x1, high - 2.6, 2.2, { slide: l(0, 9), tint: 0x4a4238, strength: 0.7, out: 0.006 }); strip(s, "runoff", z, z + deep, high - 3.2, 2.8, { slide: l(0, 9), tint: 0x4a4238, strength: 0.75, out: 0.006 }); strip(s, "grime", z, z + deep, 0, 1.1, { tint: 0x40352a, slide: l(0, 9), strength: 0.75, out: 0.006 }); strip(f, "grime", x0, x1, 0, 0.9, { tint: 0x40352a, slide: l(0, 9), strength: 0.7, out: 0.006 });
    mark(s, "crackA", z + 2.6, 3.4, { tint: 0x2c2520, strength: 0.7 }); mark(s, "crackC", z + 8.4, 1.8, { tint: 0x2c2520, strength: 0.6 });
    // it was poured in lifts, so there's a line round it at each, and the holes the shutter bolts left
    const e = g0 > 0 ? -1 : 1, px = inner + e * 0.004; for (const y of [2, 4]) { const a: V3[] = [[px, y - 0.012, z], [px, y - 0.012, z + deep], [px, y + 0.012, z + deep], [px, y + 0.012, z]]; flat(g, "concrete", e < 0 ? a : a.reverse(), 0x6a645a, false); }
    for (const y of [1, 3, 5]) for (let i = 0; i < 6; i++) { const u = z + 1.1 + i * 2, a: V3[] = [[px, y - 0.035, u - 0.035], [px, y - 0.035, u + 0.035], [px, y + 0.035, u + 0.035], [px, y + 0.035, u - 0.035]]; flat(g, "rubber", e < 0 ? a : a.reverse(), 0x3a3630, false); }
    stencil(g, l, g0 > 0 ? "BLOCK B" : "BLOCK A", [inner, high - 1.2, z + 6], [e, 0], 0.5, 0x5a544a);
  });
}

