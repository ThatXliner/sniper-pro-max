import type { Kit } from "../../kit";
import { mix, paint, solid, type V3 } from "../../parts/forms";
import { luck, seen } from "../../parts/hand";
import { hash, noise } from "../../parts/mesh";
import { mug, write } from "../../parts/odds";
import { bow, hoop, runs } from "../../parts/round";
import { block, disc, inner, ribbon, sheet, spotAt } from "./shape";

const TAU = Math.PI * 2, RED = [0xe0, 0x6a, 0x34] as const;
const worn = (f: number) => RED.reduce((c, v, i) => c | (Math.min(255, Math.round(v * f)) << (16 - i * 8)), 0);

/** What you see of the cab's wall and posts: a drum of pressed steel with a rail on top, round where the solid one has `n` flat sides. */
export function drum(k: Kit, cx: number, y: number, n: number) {
  const side = TAU / n, at = (a: number, r: number, h: number): V3 => [cx + Math.cos(a) * r, y + h, Math.sin(a) * r];
  for (const arc of runs(n, (i) => i !== n / 2, -side / 2)) {
    const tint = (a: number, h: number) => worn(mix(0.62, 1, Math.min(1, h * 2.4)) * (0.9 + 0.2 * noise(a * 5, h * 3)) * (Math.abs(h - 0.6) < 0.045 ? 0.55 : 1));
    bow(k, paint("paint"), [cx, y, 0], [4.18, 4.38], [0.07, 0.89], arc, { side, tint, step: 0.21, bare: ["top", "under"] });
    bow(k, paint("paint", 0x34393e), [cx, y, 0], [4.15, 4.42], [0, 0.07], arc, { side, bare: ["under"] }); bow(k, paint("paint", 0x9aa4a4), [cx, y, 0], [4.12, 4.46], [0.89, 0.95], arc, { side });
    // the sheets it's pressed from, and a rail to hang on to when the wind gets up
    seen(k, (g) => { const m = Math.round((arc[1] - arc[0]) / (side / 2)); for (let i = 1; i < m; i++) { const a = arc[0] + ((arc[1] - arc[0]) * i) / m; for (const [r, f] of [[4.272, 1], [4.178, -1]] as const) { const s = spotAt(g, at(a, r, 0), Math.PI / 2 - a + (f < 0 ? Math.PI : 0)); block(s, "paint", 0, 0.07, 0, 0.05, 0.82, 0.012, 0xa84c24, { bare: "btu", low: 0.6 }); } } });
    hoop(k, "enamel", cx, y + 0.72, 0, 4.09, 0.018, 0xc8ccc8, arc[0] + 0.03, arc[1] - 0.03);
  }
  seen(k, (g) => {
    for (let i = 0; i < n; i++) {
      const a = (i + 0.5) * side, t = 0.055, p = (r: number, h: number, e: number): V3 => { const q = at(a, r, h); return [q[0] - Math.sin(a) * e, q[1], q[2] + Math.cos(a) * e]; }, ring = (h: number, r: number, d: number) => [p(r - d, h, -t), p(r + d, h, -t), p(r + d, h, t), p(r - d, h, t)];
      const lo = ring(0.02, 4.4, 0.06), hi = ring(2.7, 4.8, 0.06); solid(g, paint("enamel", 0x3a444c), lo.map((_, j) => [lo[j]!, lo[(j + 1) % 4]!, hi[(j + 1) % 4]!, hi[j]!]), false);
      const foot = spotAt(g, at(a, 4.42, 0), Math.PI / 2 - a); block(foot, "enamel", 0, 0, 0, 0.24, 0.025, 0.26, 0x4a545c, { bare: "u" }); for (const e of [-0.085, 0.085]) block(foot, "rust", e, 0.025, 0.09, 0.035, 0.025, 0.035, 0xb09080, { bare: "u" }); block(foot, "enamel", 0, 0.8, -0.03, 0.17, 0.09, 0.2, 0x4a545c);
    }
  });
}
/** Where they wait for aeroplanes: three scopes with nothing good on them, a rack of paper strips and a telephone for bad news. Fills the plain box of a desk at `x`, `z`, 3 m by 0.9. */
export function console(k: Kit, x: number, y: number, z: number) {
  seen(k, (g) => {
    const s = spotAt(g, [x, y, z], -Math.PI / 2), l = luck([x, y, z], 5), GREY = 0x8fa09c, INK = 0x24302e; block(s, "rubber", 0, 0, -0.02, 2.9, 0.09, 0.82, 0x3a3a3a, { bare: "ub" }); block(s, "paint", 0, 0.09, -0.03, 2.96, 0.77, 0.84, GREY, { bare: "tu", low: 0.6 });
    for (let i = 0; i < 4; i++) { const u = -1.11 + i * 0.74; block(s, "paint", u, 0.15, 0.395, 0.68, 0.64, 0.015, i === 2 ? 0x9aa8a0 : 0xa8b6b0, { bare: "bu", low: 0.7 }); for (let j = 0; j < 4; j++) block(s, "rubber", u, 0.24 + j * 0.045, 0.404, 0.42, 0.018, 0.004, 0x2a2a2a, { bare: "bu" }); block(s, "zinc", u + 0.24, 0.62, 0.415, 0.03, 0.1, 0.02, 0xd8dcdc, { bare: "b" }); }
    block(s, "wood", 0, 0.86, 0, 3.02, 0.042, 0.92, 0xc89a68, { bare: "b" });
    // the sloping part with everything on it
    const lo = 0.902, hi = 1.27, a = -0.2, b = -0.37, end = -0.45, W = 1.48; sheet(s, "paint", [[-W, lo, a], [W, lo, a], [W, hi, b], [-W, hi, b]], 0x76878a); sheet(s, "paint", [[-W, hi, b], [W, hi, b], [W, hi, end], [-W, hi, end]], 0x9aaaa8); sheet(s, "paint", [[W, lo, end], [-W, lo, end], [-W, hi, end], [W, hi, end]], 0x66777a);
    for (const e of [-1, 1]) sheet(s, "paint", e > 0 ? [[W, lo, a], [W, lo, end], [W, hi, end], [W, hi, b]] : [[-W, lo, end], [-W, lo, a], [-W, hi, b], [-W, hi, end]], 0x66777a);
    const tilt = Math.atan2(b - a, hi - lo), f = inner(s, [0, lo, a], 0, tilt), H = Math.hypot(hi - lo, b - a), mid = H / 2;
    for (const [i, u] of [-1.26, -0.84, 0.96].entries()) {
      block(f, "enamel", u, mid - 0.18, 0.012, 0.36, 0.36, 0.024, INK, { bare: "bu" }); disc(f, "paint", [u, mid, 0.026], 0.15, 0x12382a, 16); for (const r of [0.146, 0.098, 0.05]) for (let j = 0; j < 14; j++) { const p = (v: number, q: number): V3 => [u + Math.cos(v) * q, mid + Math.sin(v) * q, 0.028], v0 = (j / 14) * TAU, v1 = ((j + 1) / 14) * TAU; sheet(f, "paint", [p(v0, r - 0.004), p(v0, r), p(v1, r), p(v1, r - 0.004)], 0x3fae74); }
      const sweep = 0.6 + i * 1.7, P = (v: number, q: number): V3 => [u + Math.cos(v) * q, mid + Math.sin(v) * q, 0.03]; sheet(f, "paint", [P(0, 0), P(sweep - 0.5, 0.144), P(sweep - 0.25, 0.144)], [0x12382a, 0x12382a, 0x1f6a48]); sheet(f, "paint", [P(0, 0), P(sweep - 0.25, 0.144), P(sweep, 0.144)], [0x12382a, 0x1f6a48, 0x7af0a8]);
      for (let j = 0; j < (i === 2 ? 1 : 5); j++) { const v = i === 2 ? 0.8 : l(0, TAU), q = l(0.03, 0.12), c = P(v, q); sheet(f, "paint", [[c[0] - 0.005, c[1] - 0.005, 0.031], [c[0] + 0.005, c[1] - 0.005, 0.031], [c[0] + 0.005, c[1] + 0.005, 0.031], [c[0] - 0.005, c[1] + 0.005, 0.031]], 0xb8ffd0); }
    }
    // strips for every flight, most of them pushed along to later, and later again
    block(f, "enamel", -0.2, 0.03, 0.006, 0.78, H - 0.06, 0.012, 0x3a4448, { bare: "bu" }); for (let c = 0; c < 4; c++) for (let r = 0; r < 9; r++) if (r < 3 + c * 2 - (c === 3 ? 1 : 0) || l.one(9)) { const u = -0.485 + c * 0.19, v = 0.045 + r * 0.038; block(f, "paint", u, v, 0.016, 0.17, 0.028, 0.008, l.pick([0xf0ecdc, 0xf0ecdc, 0xf0ecdc, 0xe8b850, 0x8ab8d0]), { bare: "bu" }); sheet(f, "paint", [[u - 0.075, v + 0.01, 0.0215], [u - 0.02 + l(0, 0.05), v + 0.01, 0.0215], [u + 0.02, v + 0.018, 0.0215], [u - 0.075, v + 0.018, 0.0215]], 0x35383c); }
    // lights, switches, and one that has had its cap pulled off
    for (let i = 0; i < 22; i++) block(f, "paint", 1.24 + (i % 2) * 0.05, 0.045 + Math.floor(i / 2) * 0.029, 0.01, 0.034, 0.022, 0.02, l.pick([0xd8d8cc, 0xd8d8cc, 0xe05a3a, 0xf0c040, 0x58b070]), { bare: "bu" });
    write(g, "DO NOT", f.put([0.96, H - 0.012, 0.004]), f.way([1, 0, 0]), f.way([0, 1, 0]), 0.024, 0xf0ecdc, { middle: true });
    // the telephone, a lamp on a neck, a microphone, and somebody's coffee
    block(s, "paint", -0.72, 0.902, 0.12, 0.2, 0.06, 0.2, 0xb82a22, { bare: "u" }); block(s, "paint", -0.72, 0.975, 0.12, 0.24, 0.035, 0.05, 0xc83a2e); for (const e of [-0.1, 0.1]) block(s, "paint", -0.72 + e, 0.95, 0.12, 0.05, 0.035, 0.06, 0xb82a22, { bare: "t" }); disc(inner(s, [-0.72, 0.963, 0.17], 0, -Math.PI / 2), "paint", [0, 0, 0], 0.035, 0xe8e4d8, 8);
    const neck: V3[] = [[0.05, 0.9, 0.05], [0.05, 1.05, 0.06], [0.05, 1.16, 0.12], [0.05, 1.18, 0.2]]; ribbon(s, "paint", neck, [1, 0, 0], 0.014, 0x202428); block(s, "paint", 0.05, 1.155, 0.23, 0.035, 0.045, 0.07, 0x202428); block(s, "paint", 0.05, 0.902, 0.05, 0.09, 0.025, 0.09, 0x202428, { bare: "u" });
    mug(g, s.put([-0.32, 0.902, 0.24]), l); mug(g, s.put([1.24, 0.902, 0.18]), l); for (let i = 0; i < 4; i++) { const u = 1.02 + hash(i, 3) * 0.1, v = 0.1 + hash(i, 7) * 0.12, q = inner(s, [u, 0.903 + i * 0.002, v], hash(i, 5) - 0.5); sheet(q, "paint", [[-0.105, 0, 0.15], [0.105, 0, 0.15], [0.105, 0, -0.15], [-0.105, 0, -0.15]], [0xf4f0e4, 0xe8e2d0, 0xf4f0e4, 0xece8dc]); }
  });
}
