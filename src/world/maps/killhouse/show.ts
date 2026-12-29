/** The things people come to look at: the duck, the false front on the street, and what hangs on the walls of the shed. */
import type { Kit, Opening } from "../../kit";
import { linear, vertex } from "../../kit";
import type { Dir, V2, V3 } from "../../parts/forms";
import { prism, paint } from "../../parts/forms";
import { blend, lathe, luck, near, seen } from "../../parts/hand";
import { batch, noise, stick } from "../../parts/mesh";
import { hung } from "../../parts/hung";
import { loose } from "../../parts/loose";
import { cup, duck as toy, posy, priceCard } from "../../parts/odds";
import { block, box, disc, front, jacket, hole, line, pale, rect, ring, say, shape, slabOn, top, wall, type Flat } from "./draw";
import { frame, INK, note, PAPER, sheet, STUD, view } from "./ply";

const RED = 0xc83028, YELLOW = 0xf4c22a, WHITE = 0xf4f0e6, DARK = 0x1c1e20, CHROME = 0xb8c2c6;
const EDGE = pale(linear(0xd8b078));
/** A smooth line round through the corners given, `n` points for each. */
const swell = (p: readonly V2[], n: number): V2[] => p.flatMap((b, i) => { const a = p[(i + p.length - 1) % p.length]!, c = p[(i + 1) % p.length]!, d = p[(i + 2) % p.length]!; return Array.from({ length: n }, (_, j): V2 => { const t = j / n, f = (q: 0 | 1) => 0.5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t * t * t); return [f(0), f(1)]; }); });
/** A shape sawn out of thick ply: a painted face each side, a bare edge all round, and the layers showing where it was cut. */
function sawn(g: Kit, Y: number, pts: V2[], w: number, tint: number, trim = 0.045) {
  const N = pts.length, mid: V2 = [pts.reduce((s, p) => s + p[0], 0) / N, pts.reduce((s, p) => s + p[1], 0) / N], out = pts.map((_, i): V2 => { const a = pts[(i + N - 1) % N]!, b = pts[(i + 1) % N]!, x = b[1] - a[1], y = a[0] - b[0], L = Math.hypot(x, y) || 1; return [x / L, y / L]; }), c = linear(tint) as V3;
  for (const s of [1, -1]) {
    const b = batch(g, "paint"), i0 = b.pos.length / 3; vertex(b, mid[0], Y + mid[1], s * w, 0, 0, s, 0, 0, c); pts.forEach((p, i) => { const x = p[0] - out[i]![0] * trim, y = p[1] - out[i]![1] * trim, q = 0.82 + 0.18 * Math.min(1, y * 1.2 + 0.3) - 0.05 * noise(x * 3, y * 3); vertex(b, x, Y + y, s * w, 0, 0, s, x, y, [c[0] * q, c[1] * q, c[2] * q]); });
    for (let i = 0; i < N; i++) { const p = i0 + 1 + i, q = i0 + 1 + ((i + 1) % N); if (s > 0) b.idx.push(i0, p, q); else b.idx.push(i0, q, p); }
    const e = batch(g, "woodLight"), j0 = e.pos.length / 3, bare = pale(linear(0xf0d4a0)); pts.forEach((p, i) => { for (const t of [0, trim]) { const x = p[0] - out[i]![0] * t, y = p[1] - out[i]![1] * t; vertex(e, x, Y + y, s * w, 0, 0, s, 0.1 + x * 0.12, 0.69 + t * 0.4, bare); } }); for (let i = 0; i < N; i++) { const p = j0 + i * 2, q = j0 + ((i + 1) % N) * 2; if (s > 0) e.idx.push(p, q, q + 1, p, q + 1, p + 1); else e.idx.push(p, q + 1, q, p, p + 1, q + 1); }
  }
  const e = batch(g, "woodLight"), L = 5; let run = 0; for (let i = 0; i < N; i++) { const p = pts[i]!, q = pts[(i + 1) % N]!, a = out[i]!, d = out[(i + 1) % N]!, len = Math.hypot(q[0] - p[0], q[1] - p[1]), base = e.pos.length / 3; if (p[1] < 0.02 && q[1] < 0.02) { run += len; continue; } for (const [v, n, u] of [[p, a, run], [q, d, run + len]] as [V2, V2, number][]) for (const z of [w, -w]) vertex(e, v[0], Y + v[1], z, n[0], n[1], 0, (z * L * 0.05) % 1 + 0.2, 0.66 + (u % 1) * 0.02, EDGE); e.idx.push(base, base + 1, base + 3, base, base + 3, base + 2); run += len; }
}
/** Four metres of painted plywood with a target on its side. Its solid shape is the plain one it always had. */
export function duck(k: Kit, tower: number) {
  const Y = tower + 0.28, body: V2[] = [[-2, 0.9], [-1.5, 0.3], [-0.7, 0], [0.9, 0], [1.6, 0.35], [1.95, 1], [1.8, 1.6], [1.3, 1.95], [-1.4, 1.95], [-1.9, 1.6]], tail: V2[] = [[-1.5, 0.9], [-1.4, 1.9], [-2.5, 2.35], [-2.35, 1.6]], neck: V2[] = [[0.5, 1.5], [1.7, 1.3], [1.75, 2.6], [0.75, 2.6]], ringed = (n: number, a = 0.78, b = 0.72): V2[] => Array.from({ length: n }, (_, i) => [1.25 + Math.cos((i / n) * 6.2832) * a, 2.95 + Math.sin((i / n) * 6.2832) * b]), beak: V2[] = [[1.85, 3.12], [1.9, 2.62], [2.6, 2.7], [2.65, 2.88]];
  const was = k.batches; k.batches = new Map(); for (const [p, w] of [[body, 0.42], [tail, 0.3], [neck, 0.3], [ringed(16), 0.36], [beak, 0.2]] as [V2[], number][]) prism(k, paint("woodLight", 0xfce0a0), "z", -w, w, p.map(([x, y]) => [x, Y + y])); k.slab("wood", -1.4, 1.3, tower, Y + 0.02, -0.4, 0.4, { tint: STUD }); k.batches = was;
  hung(k, [0, Y, 0], () => seen(k, (g) => {
    const belly: V2[] = [[-1.95, 1.05], [-1.55, 0.36], [-0.75, 0.0], [0.0, 0.0], [0.9, 0.0], [1.6, 0.35], [1.95, 1], [1.8, 1.6], [1.2, 1.93], [0.1, 1.86], [-1.2, 1.95], [-1.85, 1.6]];
    sawn(g, Y, swell(belly, 3), 0.421, YELLOW); sawn(g, Y, swell([[-1.45, 0.95], [-1.2, 1.5], [-1.5, 1.95], [-2.1, 2.12], [-2.52, 2.36], [-2.42, 1.75], [-2.0, 1.2]], 3), 0.301, 0xeab424); sawn(g, Y, swell([[0.45, 1.55], [1.72, 1.3], [1.72, 2.0], [1.75, 2.6], [0.72, 2.6], [0.72, 2.0]], 2), 0.301, 0xeab424); sawn(g, Y, ringed(26), 0.361, YELLOW); sawn(g, Y, swell([[1.86, 2.62], [2.3, 2.63], [2.66, 2.74], [2.62, 2.92], [2.25, 3.0], [1.86, 3.14]], 2), 0.201, 0xe8641c, 0.03);
    for (const s of ["z+", "z-"] as const) {
      const n = s === "z+" ? 1 : -1, W = (w: number): Flat => { const f = wall(s, n * w, 0, Y); return { ...f, flip: n < 0, P: (a, b, o = 0) => f.P(n * a, b, o) }; }, B = W(0.422), H = W(0.362), M = W(0.202), l = luck([0, Y, n], 71);
      // a wing, on a second sheet, with the thing everybody aims at on it
      const wing = swell([[-1.45, 1.52], [-1.2, 0.85], [-0.55, 0.36], [0.2, 0.36], [0.62, 0.8], [0.56, 1.4], [0.15, 1.66], [-0.6, 1.6]], 3), off = 0.03; { const b = batch(g, "paint"), i0 = b.pos.length / 3, c = linear(0xf8d048); [[-0.4, 1] as V2, ...wing].forEach((p) => { const q = B.P(p[0], p[1], off); vertex(b, q[0], q[1], q[2], 0, 0, n, p[0], p[1], c); }); for (let i = 0; i < wing.length; i++) { const p = i0 + 1 + i, q = i0 + 1 + ((i + 1) % wing.length); if (n > 0) b.idx.push(i0, p, q); else b.idx.push(i0, q, p); } const e = batch(g, "woodLight"), c2 = pale(linear(0xb88a50)); wing.forEach((p, i) => { const q = wing[(i + 1) % wing.length]!, L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, j = e.pos.length / 3; for (const [v, o] of [[p, 0], [q, 0], [q, off], [p, off]] as [V2, number][]) { const w = B.P(v[0], v[1], o); vertex(e, w[0], w[1], w[2], (q[1] - p[1]) / L, -(q[0] - p[0]) / L, 0, 0.2 + v[0] * 0.1, 0.66 + o, c2); } if (n > 0) e.idx.push(j, j + 1, j + 2, j, j + 2, j + 3); else e.idx.push(j, j + 2, j + 1, j, j + 3, j + 2); }); }
      const r = [0.52, 0.4, 0.28, 0.16, 0.07]; for (let i = 0; i < 4; i++) ring(g, B, -0.2, 1, r[i + 1]!, r[i]!, off + 0.003, i % 2 ? WHITE : RED, 28); disc(g, B, -0.2, 1, 0.07, off + 0.003, WHITE, 12);
      for (const [a, b] of [[[-1.12, 1.02], [-0.78, 0.72]], [[-1.3, 1.24], [-0.86, 1.02]], [[-1.36, 1.44], [-0.88, 1.32]]] as [V2, V2][]) line(g, B, a, b, 0.035, off + 0.003, 0xd8941c);
      ring(g, H, 1.45, 3.1, 0.13, 0.16, 0.003, 0xc88a18, 20); disc(g, H, 1.45, 3.1, 0.13, 0.003, WHITE, 16); disc(g, H, 1.475, 3.1, 0.085, 0.006, DARK, 14); disc(g, H, 1.505, 3.135, 0.027, 0.009, WHITE, 8); line(g, H, [1.3, 3.32], [1.55, 3.36], 0.035, 0.004, 0xb87814); shape(g, H, "paint", [[1.02, 2.72], [1.18, 2.66], [1.26, 2.76], [1.12, 2.84]], 0.004, 0xf0a040);
      line(g, M, [1.9, 2.84], [2.3, 2.79], 0.022, 0.003, 0x7a2c10); line(g, M, [2.3, 2.79], [2.58, 2.83], 0.022, 0.003, 0x7a2c10); disc(g, M, 2.12, 2.96, 0.016, 0.004, 0x7a2c10, 6);
      for (const [a, b] of [[-1.7, 1.1], [-1.2, 0.3], [-0.3, 0.12], [0.8, 0.12], [1.55, 0.5], [1.78, 1.1], [1.6, 1.66], [0.9, 1.82], [-0.4, 1.78], [-1.5, 1.8]] as V2[]) disc(g, B, a, b, 0.022, 0.003, 0x8a7a50, 7);
      // how good everybody's aim is
      for (let i = 0; i < 9; i++) { const a = l(0, 6.28), q = l(0.05, 0.5); hole(g, B, -0.2 + Math.cos(a) * q, 1 + Math.sin(a) * q, off + 0.006, l, 0.02); } for (let i = 0; i < 6; i++) hole(g, B, l(0.8, 1.6), l(0.4, 1.4), 0.004, l, 0.02); for (let i = 0; i < 4; i++) hole(g, H, l(0.85, 1.25), l(2.75, 3.4), 0.004, l, 0.02); note(g, W(0.422), 1.22, 0.86, 0.3, 0.2, l, ["SORRY", "DUCK"]);
      for (const x of [-1, 0.9]) { stick(g, "woodLight", [x, tower + 0.9, n * 0.44], [x, tower + 0.06, n * 1.06], 0.07, 0.07, STUD); box(g, "woodLight", [x - 0.05, x + 0.05, tower, tower + 0.06, Math.min(n * 0.42, n * 1.2), Math.max(n * 0.42, n * 1.2)], STUD, "XxYyZz"); lathe(g, "cloth", [x, tower + 0.05, n * 1.05], [[0.17, 0], [0.19, 0.06], [0.1, 0.13], [0, 0.14]], { seg: 9, tint: 0xc8b48c }); }
    }
  }), { toll: "duck", pitch: 1.35, solid: true, yoke: [0, 1], rocks: true, weight: 1.6, most: 0.055, beat: 6 });
  seen(k, (g) => {
    box(g, "woodLight", [-1.4, 1.3, tower, Y + 0.02, -0.4, 0.4], STUD, "XxYZz"); for (const s of ["z+", "z-"] as const) say(g, wall(s, s === "z+" ? 0.4 : -0.4, 0, tower + 0.15), "DO NOT FEED", 0, 0, 0.13, INK, 0.003);
  });
}

// ---------------------------------------------------------------- the street

/** A shop with no shop behind it: boards, trim and an awning to the front, bare ply and props to the back. Two storeys, so the window upstairs leaves the door below it alone. */
export function falseFront(k: Kit, z: number, roof: number, tint: number, team: number) {
  const x0 = -20, x1 = -14.6, mid = 3.3, high = 5.6, down: Opening[] = [{ at: -18.2, w: 1.45, h: 2.2 }, { at: -16, w: 1.5, h: 1.05, sill: 0.95 }], up: Opening[] = [{ at: -17.6, w: 1.5, h: 1.1, sill: roof + 0.95 - mid }];
  sheet(k, "x", z, x0, x1, 0, mid, down, { half: 0.06, floor: true }); sheet(k, "x", z, x0, x1, mid, high, up, { half: 0.06 }); block(k, "paint", [-20.05, -14.55, high, high + 0.12, z - 0.15, z + 0.15], team);
  seen(k, (g) => {
    const f: Flat = { ...wall("z-", z - 0.036, 0), P: (a, b, o = 0) => [-a, b, z - 0.036 - o] }, l = luck([x0, 0, z], 81), T = linear(tint) as V3, b = batch(g, "paint"), gaps = [...down.map((h) => ({ l: h.at - h.w / 2, r: h.at + h.w / 2, lo: h.sill ?? 0, hi: (h.sill ?? 0) + h.h })), ...up.map((h) => ({ l: h.at - h.w / 2, r: h.at + h.w / 2, lo: mid + h.sill!, hi: mid + h.sill! + h.h }))], S = 0.175;
    // lapped boards: each leans out at the bottom and throws a line of shade
    for (let i = 0; i * S < high - 0.02; i++) { const y = i * S, t = Math.min(high, y + S), m = (y + t) / 2, runs: V2[] = []; let from = x0; for (const h of gaps.filter((h) => h.lo < m && h.hi > m).sort((p, q) => p.l - q.l)) { runs.push([from, h.l]); from = h.r; } runs.push([from, x1]); const c = l(0.88, 1.06) * (y < 0.3 ? 0.72 : 1); for (const [p, q] of runs) { if (q - p < 0.02) continue; const o = b.pos.length / 3, d = y > 4 ? 1 : 0.96; for (const [x, v, w, e] of [[q, y, 0.026, 0.94], [p, y, 0.026, 0.94], [p, t, 0.004, 1.04], [q, t, 0.004, 1.04]] as const) vertex(b, x, v, z - 0.036 - w, 0, 0.12, -0.99, x, v, [T[0] * c * e * d, T[1] * c * e * d, T[2] * c * e * d]); b.idx.push(o, o + 1, o + 2, o, o + 2, o + 3); rect(g, f, "paint", -q, y - 0.004, -p, y + 0.007, 0.0275, blend(tint, 0x20242c, 0.55)); } }
    for (const [a, c] of [[14.6, 14.75], [19.85, 20]] as V2[]) slabOn(g, f, "paint", a, 0, c, high, 0, 0.04, WHITE, "lr"); slabOn(g, f, "paint", 14.6, 3.16, 20, 3.3, 0, 0.055, WHITE, "tb");
    // cornice, with brackets under it
    box(g, "paint", [-20.05, -14.55, high, high + 0.12, z - 0.15, z + 0.15], team, "XxYyZz"); box(g, "paint", [-20.1, -14.5, high + 0.12, high + 0.17, z - 0.21, z + 0.18], WHITE, "XxYyZz"); for (let i = 0; i < 10; i++) box(g, "paint", [-19.85 + i * 0.555 - 0.035, -19.85 + i * 0.555 + 0.035, high - 0.14, high, z - 0.14, z - 0.05], WHITE, "XxyZz".replace("Z", ""));
    for (const h of gaps) { const w = 0.13, L = -h.r, R = -h.l; for (const [a, c] of [[L - w, L], [R, R + w]] as V2[]) slabOn(g, f, "paint", a, h.lo, c, h.hi, 0, 0.055, WHITE, "lr"); slabOn(g, f, "paint", L - w - 0.05, h.hi, R + w + 0.05, h.hi + 0.15, 0, 0.075, WHITE, "lrtb"); if (h.lo) slabOn(g, f, "paint", L - w - 0.06, h.lo - 0.09, R + w + 0.06, h.lo, 0, 0.13, WHITE, "lrtb"); for (const x of [h.l, h.r]) box(g, "woodLight", [Math.min(x, x), x, h.lo, h.hi, z - 0.05, z + 0.05], STUD, x === h.l ? "X" : "x"); box(g, "woodLight", [h.l, h.r, h.hi, h.hi, z - 0.05, z + 0.05], STUD, "y"); if (h.lo) box(g, "woodLight", [h.l, h.r, h.lo, h.lo, z - 0.09, z + 0.05], WHITE, "Y"); }
    // shutters upstairs, and geraniums; the other window up there is only paint
    for (const s of [-1, 1]) { const a = 17.6 + s * 1.12; slabOn(g, f, "paint", a - 0.2, 3.72, a + 0.2, 4.88, 0.024, 0.035, team, "lrtb"); for (let i = 0; i < 7; i++) rect(g, f, "paint", a - 0.15, 3.82 + i * 0.145, a + 0.15, 3.86 + i * 0.145, 0.0605, blend(team, 0, 0.45)); }
    box(g, "paint", [-18.3, -16.9, 3.46, 3.66, z - 0.36, z - 0.17], blend(team, 0xffffff, 0.15), "XxyZz"); box(g, "paint", [-18.27, -16.93, 3.62, 3.63, z - 0.34, z - 0.18], 0x4a3424, "Y"); for (let i = 0; i < 6; i++) posy(g, [-18.12 + i * 0.21, 3.56, z - 0.26], luck([i, 3, z]), 4);
    { const p: Flat = { ...f, P: (a, b2, o = 0) => f.P(15.5 + a, 4.3 + b2, 0.026 + o) }; view(g, p, 1, 1.05, l, "sea", WHITE); }
    // the shop's door, folded back out of the way. It has been mended
    { const a = 18.99, D = blend(team, 0, 0.12); slabOn(g, f, "paint", a, 0.04, a + 0.82, 2.16, 0.026, 0.045, D, "lrtb"); for (const [c, d] of [[0.2, 0.95], [1.12, 1.95]] as V2[]) { rect(g, f, "paint", a + 0.13, c, a + 0.69, d, 0.072, blend(D, 0, 0.35)); rect(g, f, "paint", a + 0.15, c + 0.015, a + 0.69, d, 0.0735, blend(D, 0xffffff, 0.1)); } for (let i = 0; i < 9; i++) slabOn(g, f, "paint", a - 0.05, 0.16 + i * 0.22, a + 0.07, 0.23 + i * 0.22, 0.066, 0.008, i % 4 === 2 ? 0xc89a40 : CHROME, "tb"); disc(g, f, a + 0.75, 1.05, 0.034, 0.1, 0xc89a40, 10); shape(g, f, "woodLight", [[a + 0.3, 1.28], [a + 0.62, 1.22], [a + 0.66, 1.5], [a + 0.34, 1.56]], 0.076, 0xf0d0a0); say(g, f, "PULL", a + 0.42, 0.98, 0.07, WHITE, 0.0745, l); }
    // awning: striped canvas on a frame, with a scalloped edge
    const Y0 = 2.72, Y1 = 2.4, O0 = 0.05, O1 = 0.86, n = 9, w = 5.36 / n, C = batch(g, "cloth"); for (let i = 0; i < n; i++) { const a = -19.98 + i * w, c = a + w, hue = linear(i % 2 ? WHITE : team) as V3, dim: V3 = [hue[0] * 0.55, hue[1] * 0.55, hue[2] * 0.55], sag = 0.03; for (const [s, col] of [[1, hue], [-1, dim]] as [number, V3][]) { const o = C.pos.length / 3; for (const [t, y] of [[0, 0], [0.5, -sag], [1, 0]] as V2[]) for (const x of [a, c]) vertex(C, x, Y0 + (Y1 - Y0) * t + y - (s < 0 ? 0.006 : 0), z - O0 - (O1 - O0) * t, 0, 0.93 * s, -0.37 * s, x, t, col); for (const r of [0, 2]) if (s > 0) C.idx.push(o + r, o + r + 1, o + r + 3, o + r, o + r + 3, o + r + 2); else C.idx.push(o + r, o + r + 3, o + r + 1, o + r, o + r + 2, o + r + 3); const v = C.pos.length / 3; for (let j = 0; j <= 4; j++) { const u = j / 4, x = a + u * w; vertex(C, x, Y1 + 0.004, z - O1, 0, 0, -s, x, 0, col); vertex(C, x, Y1 - 0.09 - 0.08 * Math.sin(u * Math.PI), z - O1 - 0.004 * s, 0, 0, -s, x, 0.2, [col[0] * 0.9, col[1] * 0.9, col[2] * 0.9]); } for (let j = 0; j < 4; j++) { const q = v + j * 2; if (s > 0) C.idx.push(q, q + 3, q + 1, q, q + 2, q + 3); else C.idx.push(q, q + 1, q + 3, q, q + 3, q + 2); } } }
    for (const x of [-19.9, -17.1, -14.72]) { stick(g, "paint", [x, 2.44, z - 0.06], [x, 2.36, z - 0.84], 0.025, 0.025, DARK); stick(g, "paint", [x, 1.98, z - 0.08], [x, 2.36, z - 0.7], 0.02, 0.02, DARK); }
    // the truth of it: studs and a note, round the back
    for (const u of [-19.95, -19.05, -17.35, -16.85, -15.15, -14.66]) { box(g, "woodLight", [u - 0.03, u + 0.03, 0, roof - 0.02, z + 0.036, z + 0.13], near(l, STUD, 0.08), "XxZ"); if (u !== -17.35 && u !== -16.85) box(g, "woodLight", [u - 0.03, u + 0.03, roof, high, z + 0.036, z + 0.13], near(l, STUD, 0.08), "XxZ"); } for (const y of [roof + 0.01, 5.2]) box(g, "woodLight", [x0, x1, y, y + 0.06, z + 0.036, z + 0.12], STUD, "YyZ"); say(g, wall("z+", z + 0.036, -15.7, 2.35), "THIS SIDE IN", 0, 0, 0.1, INK, 0.003, l); say(g, wall("z+", z + 0.036, -15.9, 4.5), "SMILE", 0, 0, 0.16, team, 0.003, l);
  });
}

// ---------------------------------------------------------------- odds for the walls

/** Who hit what, on a blackboard nobody rubs out. */
export function scores(g: Kit, side: Dir, at: number, u: number, team: number, home: boolean) {
  const f = wall(side, at, u, 1.55), l = luck([at, 1.55, u], 91); rect(g, f, "paint", -1.3, -0.75, 1.3, 0.75, 0.01, 0x2c3a36); frame(g, f, 2.6, 1.5, 0.08, 0.035, 0xb88a54); say(g, f, home ? "WHO HIT THE DUCK" : "DUCKS HIT SO FAR", 0, 0.56, 0.13, PAPER, 0.013, l); line(g, f, [-1.15, 0.42], [1.15, 0.44], 0.012, 0.013, 0xd8d4c4);
  (home ? ["PIP", "ROZ", "GUS", "THE DUCK"] : ["VAL", "IVO", "UNA", "THE DUCK"]).forEach((name, i) => { const y = 0.26 - i * 0.24; say(g, f, name, -0.72, y, 0.1, i === 3 ? 0xf4c838 : PAPER, 0.013, l); const n = [4, 7, 2, 13][i]!; for (let j = 0; j < n; j++) { const a = -0.1 + Math.floor(j / 5) * 0.4 + (j % 5) * 0.06; if (j % 5 === 4) line(g, f, [a - 0.29, y - 0.05], [a - 0.02, y + 0.05], 0.011, 0.014, PAPER); else line(g, f, [a, y - 0.06], [a + l(-0.01, 0.01), y + 0.06], 0.011, 0.013, PAPER); } });
  slabOn(g, f, "paint", -0.5, -0.88, 0.5, -0.85, 0, 0.08, 0xb88a54, "lrtb"); for (let i = 0; i < 3; i++) slabOn(g, f, "paint", -0.3 + i * 0.22, -0.85, -0.2 + i * 0.22, -0.835, 0.04, 0.02, [PAPER, 0xf4c838, team][i]!, "lrt");
}
/** A row of pegs with what people hang on them. */
export function pegs(g: Kit, side: Dir, at: number, u: number, n: number, team: number) {
  const f = wall(side, at, u, 1.7), l = luck([at, 1.7, u], 95), W = n * 0.3; slabOn(g, f, "woodLight", -W / 2, -0.05, W / 2, 0.05, 0, 0.022, 0xecc88e, "lrtb");
  for (let i = 0; i < n; i++) { const a = -W / 2 + 0.15 + i * 0.3, kind = l(); slabOn(g, f, "paint", a - 0.012, -0.02, a + 0.012, 0.004, 0.022, 0.06, DARK, "lrtb"); if (kind < 0.42) { const c = l.pick([team, 0x4a6a5a, 0xd8a83a, 0x5a5a68]), h = l(0.62, 0.8); jacket(g, f, a, 0, h, c); } else if (kind < 0.62) { shape(g, f, "cloth", [[a - 0.13, -0.1], [a - 0.15, -0.16], [a + 0.15, -0.16], [a + 0.13, -0.1], [a + 0.08, 0.02], [a - 0.08, 0.02]], 0.07, team); rect(g, f, "cloth", a - 0.17, -0.19, a + 0.17, -0.155, 0.075, blend(team, 0, 0.3)); } else if (kind < 0.8) { ring(g, f, a, -0.1, 0.085, 0.1, 0.06, DARK, 14); for (const s of [-1, 1]) disc(g, f, a + s * 0.085, -0.16, 0.042, 0.075, 0xe8b020, 9, 0.052); } }
}
/** Where you'd buy a duck to take home, if the till weren't painted on. */
export function giftStall(k: Kit, x0: number, x1: number, high: number, deep: number) {
  block(k, "woodLight", [x0, x1, 0, high, -deep / 2, deep / 2], 0xf0d8b0);
  seen(k, (g) => {
    const z = deep / 2, l = luck([x0, 0, 7], 99); box(g, "woodLight", [x0 + 0.05, x1 - 0.05, 0.06, high - 0.05, -z + 0.05, z - 0.05], 0xf0d0a0, "XxZz"); box(g, "paint", [x0 + 0.08, x1 - 0.08, 0, 0.06, -z + 0.09, z - 0.09], DARK, "XxZz"); box(g, "woodLight", [x0 - 0.03, x1 + 0.03, high - 0.05, high, -z - 0.03, z + 0.03], 0xf8dcb0, "XxYyZz");
    for (const s of ["z+", "z-"] as const) { const f = wall(s, s === "z+" ? z - 0.05 : 0.05 - z, (x0 + x1) / 2), W = x1 - x0 - 0.1; for (let i = 0; i < 10; i++) if (i % 2) rect(g, f, "paint", -W / 2 + (i * W) / 10, 0.06, -W / 2 + ((i + 1) * W) / 10, high - 0.05, 0.002, s === "z+" ? 0xe8782c : 0x3478b4); slabOn(g, f, "paint", -0.72, 0.42, 0.72, 0.74, 0.002, 0.02, YELLOW, "lrtb"); say(g, f, s === "z+" ? "DUCKS 5 EACH" : "NO REFUNDS", 0, 0.58, 0.13, INK, 0.024, l); }
    const tints = [0xf2c422, 0xf2c422, 0xe87830, 0x4a90c0, 0xf2c422, 0xf0ece0, 0xf2c422]; for (let i = 0; i < 7; i++) { const yaw = l(-0.5, 0.5) + (i > 3 ? 0 : Math.PI), big = l(1.3, 1.9); loose(g, "duck", (q) => toy(q, [x0 + 0.75 + (i % 4) * 0.21 + (i > 3 ? 0.1 : 0), high, i > 3 ? 0.12 : -0.14], yaw, big, tints[i])); } priceCard(g, [x0 + 0.42, high, 0.2], 0.2, l, 0.12); cup(g, [x1 - 0.2, high, -0.2], l);
    // a till, cut out and painted
    const T = x1 - 0.45, F = front(0.1, T, high); box(g, "paint", [T - 0.17, T + 0.17, high, high + 0.12, -0.16, 0.14], 0x6a8a90, "XxYZz"); box(g, "paint", [T - 0.15, T + 0.15, high + 0.12, high + 0.32, -0.12, 0.02], 0x7a9aa0, "XxYZz"); for (let i = 0; i < 9; i++) disc(g, top(high + 0.121, T, 0.085), -0.1 + (i % 5) * 0.05, i > 4 ? 0.025 : -0.02, 0.016, 0, i === 8 ? RED : PAPER, 6); say(g, { ...F, P: (a, b, o = 0) => [T + a, high + b, 0.02 + o] }, "0-00", 0, 0.23, 0.07, 0x2a3a3a, 0.003);
  });
}
