/** The parts of the great digger that you stand next to: its wheel, its tracks, its winches, and all the boxes bolted to its decks. Only drawn, over the plain solid shapes in `digger.ts`. */
import type { Kit } from "../../kit";
import type { SurfaceId } from "../../surfaces";
import type { V2, V3 } from "../../parts/forms";
import { luck, lump, near, stain, uneven, type Luck } from "../../parts/hand";
import { mix, noise, placed, rgb, skin } from "../../parts/mesh";
import { duck, write } from "../../parts/odds";
import { notice } from "../../parts/street";
import { along, bolts, cut, dim, facing, redrawn, rod, stamp } from "./gear";

const TAU = Math.PI * 2, UP: V3 = [0, 1, 0], RED = 0xc24a30, PALE = 0xe4ddce, IRON = 0x3a3d40, WORN = 0xb0a8a0;
const dress = { solid: false, soup: false } as const;
/** Rust creeping out from the corners and the damp, for `stain`. */
const worn = (l: Luck, much = 0.4) => { const s = l(0, 90); return (p: V3): V3 => { const t = Math.max(0, noise(p[0] * 0.8 + s, p[2] * 0.8 + p[1] * 1.1) - 0.5) * 2 * much; return [1 - 0.25 * t, 1 - 0.5 * t, 1 - 0.7 * t]; }; };

// ---------------------------------------------------------------- the wheel

/** Round `x, y, z`, `r` to its rim, turning about x: two rims of one piece, spokes, eight buckets with teeth, and the drive on its near side. */
export function bucketWheel(g: Kit, x: number, y: number, z: number, r: number) {
  const N = 40, w = 2.1, l = luck([x, y, z], 81), P = (a: number, q: number, u: number): V3 => [x + u, y + Math.sin(a) * q, z + Math.cos(a) * q], turn = (s: SurfaceId, line: V2[], n: number, tint: number, crease = 0.6) => skin(g, s, Array.from({ length: n }, (_, i) => line.map(([q, u]) => P((i / n) * TAU, q, u))), { ...dress, closed: true, tint, crease });
  stain(g, () => {
    for (const e of [-1, 1]) {
      const u = (e * w) / 2, a = u - 0.11, b = u + 0.11; turn("shipPaint", [[r - 0.35, b], [r + 0.35, b], [r + 0.35, a], [r - 0.35, a], [r - 0.35, b]], N, RED); turn("shipPaint", [[r * 0.53, u * 0.85 + 0.07], [r * 0.585, u * 0.85 + 0.07], [r * 0.585, u * 0.85 - 0.07], [r * 0.53, u * 0.85 - 0.07], [r * 0.53, u * 0.85 + 0.07]], 24, RED);
      for (let i = 0; i < 8; i++) { const t = (i / 8) * TAU, c = Math.cos(t), s = Math.sin(t), k = 0.17, A = (q: number, v: number, m: number): V3 => { const p = P(t, q, m); return [p[0], p[1] + c * v, p[2] - s * v]; }; for (const [v, W] of [[-k, -1], [k, 1]] as const) facing(g, "shipPaint", [A(1.1, v, u * 0.7 - 0.1), A(1.1, v, u * 0.7 + 0.1), A(r - 0.3, v * 0.7, u + 0.09), A(r - 0.3, v * 0.7, u - 0.09)], [0, c * W, -s * W], dim(RED, 0.85)); for (const m of [-1, 1]) facing(g, "shipPaint", [A(1.1, -k, u * 0.7 + m * 0.1), A(1.1, k, u * 0.7 + m * 0.1), A(r - 0.3, k * 0.7, u + m * 0.09), A(r - 0.3, -k * 0.7, u + m * 0.09)], [m, 0, 0], RED); }
    }
    // the floor of the ring, that you can stand in, with bars across it
    turn("plating", [[r - 0.12, -w / 2 + 0.1], [r - 0.12, w / 2 - 0.1]], N, 0x8a7e74); turn("plating", [[r + 0.14, w / 2 - 0.1], [r + 0.14, -w / 2 + 0.1]], N, 0x6a5e56);
    for (let i = 0; i < 8; i++) {
      const t = ((i + 0.0) / 8) * TAU, c = Math.cos(t), s = Math.sin(t), H = w * 0.475, own = l(0.9, 1.1); // `f` is forward, the way it cuts, and `o` is out from the hub
      const B = (u: number, f: number, o: number): V3 => { const q = r + 0.55 + o; return [x + u, y + s * q - c * f, z + c * q + s * f]; }, dir = (u: number, f: number, o: number): V3 => [u, s * o - c * f, c * o + s * f], shell: V2[] = [[0.1, -0.62], [-0.44, -0.5], [-0.56, 0.05], [-0.34, 0.5], [0.14, 0.68], [0.56, 0.64]], t1 = dim(0x9a8272, own), t2 = 0x4a3e36;
      for (let j = 0; j + 1 < shell.length; j++) { const [f0, o0] = shell[j]!, [f1, o1] = shell[j + 1]!, q = [B(-H, f0, o0), B(H, f0, o0), B(H, f1, o1), B(-H, f1, o1)], n = dir(0, -(o1 - o0), f1 - f0); facing(g, "plating", q, n, t1); facing(g, "plating", q, [-n[0], -n[1], -n[2]], t2); }
      for (const e of [-1, 1]) { const side = [...shell, [0.42, 0.1] as V2].map(([f, o]) => B(e * H, f, o)); facing(g, "plating", side, [e, 0, 0], t1); facing(g, "plating", side, [-e, 0, 0], t2); }
      for (const [o0, o1, n] of [[0.6, 0.6, -1], [0.74, 0.74, 1]] as const) facing(g, "plating", [B(-H - 0.04, 0.3, o0), B(H + 0.04, 0.3, o0), B(H + 0.04, 0.66, o1 - 0.02), B(-H - 0.04, 0.66, o1 - 0.02)], dir(0, 0, n), WORN); facing(g, "plating", [B(-H - 0.04, 0.66, 0.6), B(H + 0.04, 0.66, 0.6), B(H + 0.04, 0.66, 0.72), B(-H - 0.04, 0.66, 0.72)], dir(0, 1, 0), WORN); facing(g, "plating", [B(-H - 0.04, 0.3, 0.6), B(H + 0.04, 0.3, 0.6), B(H + 0.04, 0.3, 0.74), B(-H - 0.04, 0.3, 0.74)], dir(0, -1, 0), 0x7a6e66);
      for (let j = 0; j < 5; j++) { if (l.one(14)) continue; const u = mix(-H + 0.12, H - 0.12, j / 4), h = 0.09, tip = B(u, 1.02 + l(-0.04, 0.02), 0.62), q = [B(u - h, 0.58, 0.58), B(u + h, 0.58, 0.58), B(u + h, 0.58, 0.78), B(u - h, 0.58, 0.78)]; for (let m = 0; m < 4; m++) { const n = [[0, 0, -1], [1, 0, 0], [0, 0, 1], [-1, 0, 0]][m] as V3; facing(g, "zinc", [q[m]!, q[(m + 1) % 4]!, tip], dir(...n), 0xd0ccc4); } }
    }
  }, worn(l));
  // hub, with its bolts, the gearbox behind it and a guard over the coupling
  const reach = (line: V2[], tint: number, s: SurfaceId = "shipPaint", seg = 20) => along(g, s, "x", [x, y, z], line, seg, tint); reach([[0, -1.95], [1.1, -1.95], [1.28, -1.8], [1.28, -1.25], [1.12, -1.2], [1.12, 0.9], [1.28, 0.95], [1.28, 1.42], [1.1, 1.62], [0.55, 1.64], [0.5, 1.95], [0, 1.95]], PALE); bolts(g, "x", [x + 1.63, y, z], 0.82, 10, 0.075, 0x6a665e); bolts(g, "x", [x - 1.95, y, z], 0.8, 10, 0.075, 0x6a665e, -1);
  reach([[0.6, -2.75], [0.6, -1.9]], 0x5a5450, "plating", 14);
}

// ---------------------------------------------------------------- the tracks

/** A track lying along z: shoes with bars across them all the way round, a frame between, wheels that carry it, one with teeth to drive it. */
export function track(g: Kit, x: number, z: number) {
  const W = 1.6, L = 13, R = 1.25, S = L / 2 - R, l = luck([x, 0, z], 82), round = 4 * S + TAU * R, n = 32, at = (d: number): [V3, V3, V3] => { // where it is that far round, the way it goes, and the way out
    let q = ((d % round) + round) % round; if (q < 2 * S) return [[0, 0, -S + q], [0, 0, 1], [0, -1, 0]]; q -= 2 * S; if (q < Math.PI * R) { const a = q / R; return [[0, R - Math.cos(a) * R, S + Math.sin(a) * R], [0, Math.sin(a), Math.cos(a)], [0, -Math.cos(a), Math.sin(a)]]; } q -= Math.PI * R; if (q < 2 * S) return [[0, 2 * R, S - q], [0, 0, -1], [0, 1, 0]]; q -= 2 * S; const a = q / R; return [[0, R + Math.cos(a) * R, -S - Math.sin(a) * R], [0, -Math.sin(a), -Math.cos(a)], [0, Math.cos(a), -Math.sin(a)]];
  };
  stain(g, () => { for (let i = 0; i < n; i++) {
    const [p, d, o] = at((i / n) * round + 0.3), h = round / n / 2 - 0.035, own = 0.88 + l(0, 0.24), q = (u: number, t: number, v: number): V3 => [x + u, p[1] + d[1] * t + o[1] * v, z + p[2] + d[2] * t + o[2] * v], quad = (a: V3, b: V3, c: V3, e: V3, out: V3, tint: number) => facing(g, "plating", [a, b, c, e], out, tint), dark = dim(0x5e5650, own), bright = dim(0x968c80, own), back: V3 = [-d[0], -d[1], -d[2]], low = o[1] < -0.9;
    if (!low) quad(q(-W, -h, 0), q(W, -h, 0), q(W, h, 0), q(-W, h, 0), o, dark); quad(q(-W, -h, -0.2), q(W, -h, -0.2), q(W, h, -0.2), q(-W, h, -0.2), [0, -o[1], -o[2]], 0x3f3a36); for (const e of [-1, 1]) { quad(q(e * W, -h, 0), q(e * W, h, 0), q(e * W, h, -0.2), q(e * W, -h, -0.2), [e, 0, 0], dark); if (!low) { quad(q(-W, e * h, 0), q(W, e * h, 0), q(W, e * h, -0.2), q(-W, e * h, -0.2), e > 0 ? d : back, 0x4a443e); quad(q(-W * 0.97, e * 0.07, 0), q(W * 0.97, e * 0.07, 0), q(W * 0.97, e * 0.045, 0.1), q(-W * 0.97, e * 0.045, 0.1), e > 0 ? d : back, dark); } }
    if (!low) { quad(q(-W * 0.97, -0.045, 0.1), q(W * 0.97, -0.045, 0.1), q(W * 0.97, 0.045, 0.1), q(-W * 0.97, 0.045, 0.1), o, bright); for (const e of [-1, 1]) facing(g, "plating", [q(e * W * 0.97, -0.07, 0), q(e * W * 0.97, 0.07, 0), q(e * W * 0.97, 0.045, 0.1), q(e * W * 0.97, -0.045, 0.1)], [e, 0, 0], bright); }
  } }, worn(l, 0.5));
  // the frame and what turns in it
  cut(g, "plating", x - 1.02, x + 1.02, 1.0, 2.05, z - S + 0.3, z + S - 0.3, 0x5a4e46); cut(g, "shipPaint", x - 1.14, x + 1.14, 1.3, 2.0, z - 3.9, z + 3.9, RED, "y-");
  for (const e of [-1, 1]) { const way = (line: V2[]): V2[] => (e > 0 ? line : line.map(([q, u]): V2 => [q, -u]).reverse()), X = x + e * 1.0;
    for (let i = 0; i < 7; i++) stamp(g, `road wheel ${e}`, [X, 0.72, z - 4.2 + i * 1.4], (g) => along(g, "plating", "x", [0, 0, 0], way([[0.52, 0.05], [0.52, 0.42], [0.4, 0.42], [0.36, 0.3], [0.16, 0.3], [0.14, 0.44], [0, 0.44]]), 12, (_, j) => rgb((e > 0 ? j : 6 - j) === 1 || (e > 0 ? j : 6 - j) === 2 ? 0x9a9084 : 0x5a4c44)));
    for (const s of [-1, 1]) { along(g, "shipPaint", "x", [X, R, z + s * S], way([[0.98, 0.05], [0.98, 0.34], [0.8, 0.4], [0.34, 0.4], [0.3, 0.52], [0, 0.52]]), 16, dim(RED, 0.8)); bolts(g, "x", [X + e * 0.4, R, z + s * S], 0.56, 8, 0.06, 0x8a8078, e); }
    for (const q of [-2.6, 0, 2.6]) cut(g, "shipPaint", e > 0 ? x + 1.14 : x - 1.2, e > 0 ? x + 1.2 : x - 1.14, 1.36, 1.94, z + q - 0.07, z + q + 0.07, dim(RED, 0.8), e > 0 ? "x-" : "x+"); write(g, l.pick(["LEFT", "THE OTHER LEFT", "MIND TOES", "SLOW", "MAX 1 KM/H"]), [x + e * 1.146, 1.65, z + 1.3], [0, 0, -e], UP, 0.3, PALE, { middle: true }); }
}

// ---------------------------------------------------------------- boxes with something in them

export type Case = "switch" | "engine" | "air";
/** A cabinet, an engine in its hood or a cooler, filling a box `w` by `h` by `d` that stands with its base's middle at 0. It looks both ways along z. 180 to 330 triangles. */
export function machineBox(g: Kit, kind: Case, w: number, h: number, d: number, tint: number, salt = 0) {
  const l = luck([0, 0, 0], 83 + salt), X = w / 2, Z = d / 2, c = near(l, tint, 0.07), dark = dim(c, 0.62), s: SurfaceId = "shipPaint", F = 0.09;
  for (const e of [-1, 1]) cut(g, "plating", -X, X, 0, F, e > 0 ? Z - 0.14 : -Z, e > 0 ? Z : -Z + 0.14, IRON, "y+ y-"); // it stands on rails
  stain(g, () => cut(g, s, -X + 0.02, X - 0.02, F, h - 0.05, -Z + 0.02, Z - 0.02, c), worn(l, 0.6));
  cut(g, s, -X, X, h - 0.06, h, -Z, Z, dark); for (const a of [-1, 1]) for (const b of [-1, 1]) cut(g, "zinc", a * (X - 0.12) - 0.03, a * (X - 0.12) + 0.03, h, h + 0.05, b * (Z - 0.12) - 0.012, b * (Z - 0.12) + 0.012, 0x8a8880, "y-");
  for (const e of [-1, 1]) {
    const z = e * (Z - 0.02), out: V3 = [0, 0, e], plate = (x0: number, x1: number, y0: number, y1: number, o: number, t: number, m: SurfaceId = s, skip = "") => cut(g, m, e > 0 ? x0 : -x1, e > 0 ? x1 : -x0, y0, y1, Math.min(z, z + e * o), Math.max(z, z + e * o), t, `${e > 0 ? "z-" : "z+"} ${skip}`), top = h - 0.12, foot = F + 0.05;
    const louvres = (x0: number, x1: number, y0: number, y1: number) => { plate(x0, x1, y0, y1, 0.006, 0x1c1d1e, "tyre", "x+ x- y+ y-"); const n = Math.max(3, Math.round((y1 - y0) / 0.1)); for (let i = 0; i < n; i++) { const y = y0 + ((i + 0.15) * (y1 - y0)) / n, q = (u: number, yy: number, o: number): V3 => [e * u, yy, z + e * o]; facing(g, s, [q(x0, y, 0.05), q(x1, y, 0.05), q(x1, y + 0.065, 0.008), q(x0, y + 0.065, 0.008)], [0, 0.6, e], dim(c, 0.85)); } };
    if (kind === "switch") {
      const n = Math.max(1, Math.round((w - 0.1) / 0.7)), W = (w - 0.12) / n; for (let i = 0; i < n; i++) { const a = -X + 0.06 + i * W + 0.015, b = a + W - 0.03; plate(a, b, foot, top, 0.022, i % 2 ? c : dim(c, 1.06), s, "y-"); const flip = i % 2, u = flip ? a + 0.07 : b - 0.07; plate(u - 0.02, u + 0.02, h * 0.48, h * 0.48 + 0.16, 0.055, 0xb8b4aa, "zinc", "y-"); for (const y of [foot + 0.08, top - 0.16]) { const v = flip ? b : a; plate(v - 0.02, v + 0.02, y, y + 0.09, 0.034, 0x55524c, "plating", "y-"); } if (!i || l.one(3)) louvres(a + 0.1, b - 0.14, foot + 0.07, foot + 0.07 + Math.min(0.32, h * 0.28)); }
      const m = -X + 0.06 + W / 2, y = h * 0.72, q = (u: number, v: number): V3 => [e * (m + u), y + v, z + e * 0.03]; facing(g, "paint", [q(-0.15, -0.11), q(0.15, -0.11), q(0, 0.16)], out, 0xf0c020); facing(g, "paint", [q(0.01, 0.09), q(-0.045, -0.015), q(0.0, -0.01)].map((p): V3 => [p[0], p[1], p[2] + e * 0.004]), out, 0x1c1a16); facing(g, "paint", [q(-0.01, -0.085), q(0.045, 0.012), q(0, 0.008)].map((p): V3 => [p[0], p[1], p[2] + e * 0.004]), out, 0x1c1a16);
      if (n > 1) for (const [i, t] of [0xd03a28, 0x3aa84a, 0xe8b030].entries()) plate(X - 0.42 + i * 0.11, X - 0.36 + i * 0.11, h * 0.76, h * 0.76 + 0.06, 0.045, t, "paint", "y-"); if (l.one(2)) notice(g, l, [e * (X - 0.35), h * 0.62, z + e * 0.05], e > 0 ? 0 : Math.PI, l.pick(["DO NOT TOUCH", "TOUCH", "IT HUMS", "OFF IS ON", "ASK BRENDA", "HOT"]), Math.min(0.62, w * 0.4));
    } else if (kind === "engine") {
      louvres(-X + 0.12, X * 0.1, foot + 0.05, top - 0.05); plate(X * 0.2, X - 0.08, foot + 0.05, top - 0.05, 0.02, dim(c, 1.05), s, "y-"); for (const y of [0.3, 0.72]) plate(X - 0.17, X - 0.12, h * y, h * y + 0.05, 0.05, 0xb8b4aa, "zinc", "y-"); const m = X * 0.55, y = h * 0.66; along(g, "paint", "z", [e * m, y, z + e * 0.02], e > 0 ? [[0.11, 0], [0.11, 0.03], [0.09, 0.035]] : [[0.09, -0.035], [0.11, -0.03], [0.11, 0]], 10, 0x2a2a2a); facing(g, "paint", Array.from({ length: 8 }, (_, i): V3 => [e * m + Math.cos((i / 8) * TAU) * 0.095, y + Math.sin((i / 8) * TAU) * 0.095, z + e * 0.05]), out, 0xf0ece0); facing(g, "paint", [[e * m - 0.012, y - 0.02, z + e * 0.054], [e * m + 0.012, y - 0.02, z + e * 0.054], [e * (m + 0.05), y + 0.06, z + e * 0.054]], out, 0xc03020); if (l.one(2)) write(g, l.pick(["LOUD", "OIL ME", "NO 2", "NO 3", "BEAR WITH ME"]), [e * m, h * 0.34, z + e * 0.024], [e, 0, 0], UP, Math.min(0.13, w * 0.05), 0x2a2420, { middle: true });
    } else { louvres(-X + 0.08, X - 0.08, foot + 0.04, h * 0.5); louvres(-X + 0.08, X - 0.08, h * 0.5 + 0.06, top - 0.02); }
    // the ends: a vent, or a bundle of cable coming out near the foot
    const x = e * (X - 0.02), end = (y0: number, y1: number, z0: number, z1: number, o: number, t: number, m: SurfaceId) => cut(g, m, Math.min(x, x + e * o), Math.max(x, x + e * o), y0, y1, z0, z1, t, e > 0 ? "x-" : "x+"); end(foot, top, -Z + 0.08, Z - 0.08, 0.012, dim(c, 0.92), s); for (let i = 0; i < 4; i++) end(h * 0.55 + i * 0.07, h * 0.55 + i * 0.07 + 0.03, -Z * 0.5, Z * 0.5, 0.03, 0x2a2b2c, "tyre"); if (e > 0) for (let i = 0; i < 2; i++) { const q = -0.12 + i * 0.13; rod(g, "tyre", [x + 0.05, h * 0.38, q], [x + 0.05, 0.02, q + 0.03], 0.024, i ? 0x2a2a2a : 0xb03a2a, 5); end(h * 0.38 - 0.03, h * 0.38 + 0.05, q - 0.04, q + 0.04, 0.09, 0x55585a, "zinc"); }
  }
  if (kind === "air") { const r = Math.min(X, Z) * 0.72, xs = w > d * 1.5 ? [-X * 0.5, X * 0.5] : [0]; for (const x of xs) { along(g, "tyre", "y", [x, h, 0], [[r, 0], [r, 0.07], [r * 0.9, 0.07], [r * 0.88, 0.01], [0, 0.008]], 14, 0x26282a); for (let i = 0; i < 4; i++) { const a = (i / 4) * TAU + 0.4 + x, cs = Math.cos(a), sn = Math.sin(a), q = (f: number, v: number, y: number): V3 => [x + cs * f - sn * v, h + y, sn * f + cs * v]; facing(g, "zinc", [q(0.05, -0.04, 0.03), q(r * 0.84, -0.1, 0.02), q(r * 0.84, 0.1, 0.05), q(0.05, 0.04, 0.05)], UP, 0xa8a8a4); } for (let i = 0; i < 3; i++) rod(g, "zinc", [x + Math.cos((i / 3) * Math.PI) * r, h + 0.075, Math.sin((i / 3) * Math.PI) * r], [x - Math.cos((i / 3) * Math.PI) * r, h + 0.075, -Math.sin((i / 3) * Math.PI) * r], 0.01, 0x8a8c8a, 3); } }
  if (kind === "engine") { along(g, "zinc", "y", [-X * 0.55, h, 0], [[0.09, 0], [0.09, 0.32], [0.12, 0.34], [0.12, 0.4], [0.05, 0.4]], 8, 0x6a5a4c); along(g, "paint", "y", [X * 0.4, h, Z * 0.3], [[0.08, 0], [0.08, 0.05], [0, 0.06]], 8, 0xc03a28); }
}

/** A winch: rope wound on a drum between two spoked cheeks, a motor and gears on one end, a brake on the other. Round `x, y, z`, 2.8 long along x. */
export function winch(g: Kit, x: number, y: number, z: number, foot: number, up: number) {
  const n = 22, line: V2[] = []; for (let i = 0; i <= n; i++) { const u = -1.3 + (2.6 * i) / n; line.push([i % 2 ? 0.86 : 0.8, u]); } along(g, "zinc", "x", [x, y, z], line, 16, (u, j) => rgb(0x9a8e80, 0.7 + 0.3 * (j % 2) + 0.1 * noise(u * 9, j)));
  for (const e of [-1, 1]) { const X = x + e * 1.36, way = (q: V2[]): V2[] => (e > 0 ? q : q.map(([a, b]): V2 => [a, -b]).reverse()); along(g, "shipPaint", "x", [X, y, z], way([[0, -0.07], [1.1, -0.07], [1.1, 0.07], [0.94, 0.07], [0.92, 0.01], [0.4, 0.01], [0.36, 0.09], [0.16, 0.12], [0.14, 0.26], [0, 0.26]]), 20, 0xd0a040); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, c = Math.cos(a), s = Math.sin(a), q = (r: number, v: number, o: number): V3 => [X + e * o, y + c * r - s * v, z + s * r + c * v]; facing(g, "shipPaint", [q(0.36, -0.07, 0.07), q(0.94, -0.05, 0.06), q(0.94, 0.05, 0.06), q(0.36, 0.07, 0.07)], [e, 0, 0], 0xb88830); } bolts(g, "x", [X + e * 0.1, y, z], 0.27, 6, 0.035, 0x5a5650, e); cut(g, "shipPaint", X + e * 0.17 - 0.09, X + e * 0.17 + 0.09, foot, y + 0.2, z - 0.24, z + 0.24, IRON, "y-"); }
  cut(g, "shipPaint", x - 1.62, x + 1.62, foot, foot + 0.12, z - 0.66, z + 0.66, 0x4a4c50, "y-"); for (const e of [-1, 1]) { rod(g, "zinc", [x + e * 0.5, y + 0.3, z + 0.83], [x + e * 0.4, up, z + 0.2], 0.035, 0x5a5650, 6); }
}
/** Straps round the great block that balances the wheel, what it weighs, and what the rain has done to it. */
export function counterweight(g: Kit, x: number, y: number, z: number, w: number, h: number, d: number) {
  const l = luck([x, y, z], 85), X = w / 2, Z = d / 2, n = 6, tone = (p: V3): V3 => { const drip = Math.max(0, noise(p[0] * 1.6 + p[2] * 1.6, 3) - 0.4) * (0.3 + ((p[1] - y) / h) * 0.9), f = 0.9 + 0.2 * noise(p[0] * 0.7, p[1] * 0.9 + p[2]); return [f * (1 - drip * 0.35), f * (1 - drip * 0.5), f * (1 - drip * 0.62)]; };
  stain(g, () => { for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const y0 = y + (h * j) / 4, y1 = y0 + h / 4; for (const e of [-1, 1]) { const a = -X + (w * i) / n, b = a + w / n; facing(g, "concrete", [[x + a, y0, z + e * Z], [x + b, y0, z + e * Z], [x + b, y1, z + e * Z], [x + a, y1, z + e * Z]], [0, 0, e], 0xc8c4bc); if (i < 4) { const s0 = -Z + (d * i) / 4, s1 = s0 + d / 4; facing(g, "concrete", [[x + e * X, y0, z + s0], [x + e * X, y0, z + s1], [x + e * X, y1, z + s1], [x + e * X, y1, z + s0]], [e, 0, 0], 0xc8c4bc); } } } }, tone); cut(g, "concrete", x - X, x + X, y, y + h, z - Z, z + Z, 0xa8a49c, "x+ x- z+ z-");
  for (const u of [-1, 1]) { const m = x + u * X * 0.62, o = 0.05; cut(g, "shipPaint", m - 0.16, m + 0.16, y - o, y, z - Z - o, z + Z + o, RED, "y+"); for (const e of [-1, 1]) { cut(g, "shipPaint", m - 0.16, m + 0.16, y, y + h, e > 0 ? z + Z : z - Z - o, e > 0 ? z + Z + o : z - Z, RED, `y+ y- ${e > 0 ? "z-" : "z+"}`); for (const v of [0.12, 0.5, 0.88]) bolts(g, "z", [m, y + h * v, z + e * (Z + o)], 0.08, 2, 0.05, 0x8a8078, e); } }
  for (const e of [-1, 1]) { cut(g, "shipPaint", e > 0 ? x + X : x - X - 0.05, e > 0 ? x + X + 0.05 : x - X, y + h * 0.42, y + h * 0.42 + 0.3, z - Z - 0.05, z + Z + 0.05, RED, e > 0 ? "x-" : "x+"); write(g, "210 T", [x + e * (X + 0.01), y + h * 0.75, z], [0, 0, -e], UP, 0.9, 0x3a3632, { middle: true }); write(g, l.pick(["DO NOT LIFT", "HEAVY"]), [x + e * (X + 0.01), y + h * 0.22, z], [0, 0, -e], UP, 0.42, 0x3a3632, { middle: true }); write(g, "210 T", [x, y + h * 0.62, z + e * (Z + 0.01)], [e, 0, 0], UP, 0.75, 0x3a3632, { middle: true }); }
}
/**
 * What's on the walls inside the house, for the half toward +x and +z: the board it's driven from, tools, a fuse box, cable along under the roof, and the crane for lifting a drum out.
 * All of it is flat to a wall or over your head. `f` is the floor and `t` the ceiling; the room is 5.9 by 7.9 from its middle.
 */
export function engineRoom(g: Kit, f: number, t: number) {
  const l = luck([5.9, f, 0], 86), X = 5.9, Z = 7.9, wall = (z0: number, z1: number, y0: number, y1: number, o: number, tint: number, s: SurfaceId = "shipPaint", skip = "") => cut(g, s, X - o, X, f + y0, f + y1, z0, z1, tint, `x+ ${skip}`), west: V3 = [-1, 0, 0], disc = (z: number, y: number, r: number, o: number, tint: number, s: SurfaceId = "paint", n = 10) => facing(g, s, Array.from({ length: n }, (_, i): V3 => [X - o, f + y + Math.sin((i / n) * TAU) * r, z + Math.cos((i / n) * TAU) * r]), west, tint);
  // the board: a sloping desk with levers, dials over it, lamps along the top
  wall(-2.7, -0.3, 0, 0.82, 0.32, 0x6a7f84, "shipPaint", "y-"); facing(g, "plating", [[X - 0.34, f + 0.82, -2.72], [X - 0.34, f + 0.82, -0.28], [X - 0.12, f + 1.02, -0.28], [X - 0.12, f + 1.02, -2.72]], [-0.6, 1, 0], 0x8a8c8c); wall(-2.7, -0.3, 0.82, 1.98, 0.12, 0x7a9094); wall(-2.76, -0.24, 1.98, 2.06, 0.16, 0x4a5a5e); for (const z of [-1.9, -1.1]) wall(z - 0.01, z + 0.01, 0.06, 0.78, 0.325, 0x3a4648, "paint", "y+ y-");
  for (let i = 0; i < 4; i++) { const z = -2.42 + i * 0.32, a = l(-0.9, 0.9); disc(z, 1.68, 0.125, 0.125, 0x2a2a2a); disc(z, 1.68, 0.105, 0.13, 0xf0ece0); facing(g, "paint", [[X - 0.135, f + 1.68 - Math.cos(a) * 0.03, z + Math.sin(a) * 0.03 - 0.012], [X - 0.135, f + 1.68 - Math.cos(a) * 0.03, z + Math.sin(a) * 0.03 + 0.012], [X - 0.135, f + 1.68 + Math.cos(a) * 0.09, z - Math.sin(a) * 0.09]], west, 0xc03020); }
  wall(-1.02, -0.42, 1.36, 1.84, 0.135, 0x1c2a24, "glass"); for (let i = 0; i < 9; i++) { const lit = l.one(3); wall(-2.52 + i * 0.13, -2.46 + i * 0.13, 1.33, 1.39, 0.14, lit ? l.pick([0xff5a3a, 0x5ae070, 0xffc040]) : 0x5a4038, "paint", "y-"); }
  for (let i = 0; i < 5; i++) { const z = -2.45 + i * 0.24, a = l(-0.09, 0.09); rod(g, "zinc", [X - 0.24, f + 0.9, z], [X - 0.27 + a, f + 1.1, z], 0.012, 0xc8c8c4, 4); along(g, "paint", "y", [X - 0.27 + a, f + 1.09, z], [[0.028, 0], [0.032, 0.04], [0, 0.065]], 6, i === 2 ? 0xc03020 : 0x202020); } rod(g, "zinc", [X - 0.2, f + 0.95, -0.72], [X - 0.32, f + 1.06, -0.72], 0.025, 0x3a3a3a, 5); along(g, "tyre", "x", [X - 0.36, f + 1.1, -0.72], [[0.14, 0], [0.16, 0.025], [0.14, 0.05], [0.11, 0.025], [0.14, 0]], 12, 0x2a2a2a);
  notice(g, l, [X - 0.16, f + 2.2, -1.5], -Math.PI / 2, l.pick(["LEFT IS RIGHT", "GO GENTLY", "DO NOT WAKE DORIS"]), 1.1);
  // tools on a board, with the shape of the one that's missing
  wall(0.35, 1.95, 1.1, 2.1, 0.03, 0x9a7a58, "paint"); const gone = Math.floor(l(0, 6)); for (let i = 0; i < 6; i++) { const z = 0.52 + i * 0.25, h = l(0.3, 0.62), o = i === gone ? 0.033 : 0.055, c = i === gone ? 0x6a5038 : l.pick([0xb8bcbc, 0xa04a3a, 0xc8ccc8]), top = 2.0; wall(z - 0.025, z + 0.025, top - h, top - 0.08, o, c, "paint"); wall(z - 0.06, z + 0.06, top - 0.12, top - 0.02, o, c, "paint"); if (i % 2) wall(z - 0.07, z + 0.07, top - h - 0.05, top - h + 0.05, o, c, "paint"); }
  // a fuse box and a fire bottle beside the door, and a clock that stopped
  const board = (x0: number, x1: number, y0: number, y1: number, o: number, tint: number, s: SurfaceId = "shipPaint", skip = "") => cut(g, s, x0, x1, f + y0, f + y1, Z - o, Z, tint, `z+ ${skip}`); board(2.2, 3.3, 0.7, 2.2, 0.22, 0x8a9a8c); board(2.25, 2.74, 0.75, 2.15, 0.24, 0x96a698, "shipPaint", "y-"); board(2.76, 3.25, 0.75, 2.15, 0.24, 0x96a698, "shipPaint", "y-"); for (const x of [2.68, 2.82]) board(x - 0.015, x + 0.015, 1.35, 1.52, 0.27, 0xb8b8b4, "zinc"); for (const x of [2.5, 3.0]) { rod(g, "zinc", [x, f + 2.2, Z - 0.1], [x, t, Z - 0.1], 0.035, 0x8a8c88, 6); }
  facing(g, "paint", [[2.36, f + 1.72, Z - 0.243], [2.64, f + 1.72, Z - 0.243], [2.5, f + 1.98, Z - 0.243]], [0, 0, -1], 0xf0c020); along(g, "paint", "y", [-1.85, f + 0.55, Z - 0.13], [[0.085, 0], [0.09, 0.03], [0.09, 0.42], [0.03, 0.5], [0.03, 0.56], [0, 0.57]], 9, 0xc02a20); rod(g, "tyre", [-1.85, f + 1.05, Z - 0.13], [-1.72, f + 0.7, Z - 0.12], 0.015, 0x222222, 4); board(-2.02, -1.68, 1.35, 1.7, 0.015, 0xc02a20, "paint");
  // trays of cable up under the roof, and yellow lines on the floor round the winch
  cut(g, "zinc", X - 0.5, X - 0.12, t - 0.32, t - 0.28, -Z, Z, 0x8a8c88); for (const o of [0.2, 0.28, 0.36]) rod(g, "tyre", [X - o, t - 0.25, -Z], [X - o, t - 0.25, Z], 0.03, o === 0.28 ? 0x7a3a2a : 0x2a2a2a, 4); for (const z of [-6, -2, 2, 6]) { cut(g, "zinc", X - 0.52, X - 0.1, t - 0.36, t - 0.32, z - 0.03, z + 0.03, 0x6a6c68); rod(g, "zinc", [X - 0.5, t - 0.3, z], [X - 0.5, t, z], 0.012, 0x6a6c68, 4); }
  const line = (x0: number, x1: number, z0: number, z1: number) => cut(g, "paint", x0, x1, f + 0.004, f + 0.012, z0, z1, 0xd8b030, "y- x+ x- z+ z-"); line(1.6, 5.7, -3.4, -3.28); line(1.6, 5.7, -0.72, -0.6); line(1.6, 1.72, -3.28, -0.72);
}
/** A beam along under the roof with a hook to run on it. */
export function hoist(g: Kit, t: number, long: number, at: number) {
  for (const [w, a, b] of [[0.17, 0, 0.05], [0.03, 0.05, 0.3], [0.17, 0.3, 0.35]] as const) cut(g, "shipPaint", -w, w, t - b, t - a, -long, long, 0xd0a040, "y+ z+ z-"); cut(g, "shipPaint", -0.26, 0.26, t - 0.72, t - 0.36, at - 0.3, at + 0.3, 0x3f6a8a); for (const e of [-1, 1]) { cut(g, "plating", e * 0.2 - 0.02, e * 0.2 + 0.02, t - 0.4, t - 0.2, at - 0.2, at + 0.2, IRON); along(g, "zinc", "x", [e * 0.1 - 0.04, t - 0.24, at], [[0.07, 0], [0.07, 0.08]], 8, 0x9a9c98); rod(g, "zinc", [e * 0.05, t - 0.72, at], [e * 0.05, t - 1.12, at], 0.012, 0x6a6c68, 4); }
  cut(g, "shipPaint", -0.1, 0.1, t - 1.3, t - 1.12, at - 0.07, at + 0.07, 0xd0a040); const hook = Array.from({ length: 7 }, (_, i): V3 => { const a = 1.6 - i * 0.72; return [Math.cos(a) * 0.09, t - 1.42 + Math.sin(a) * 0.1, at]; }); for (let i = 0; i < 6; i++) rod(g, "zinc", hook[i]!, hook[i + 1]!, 0.024, 0xa8aaa6, 5);
}

// ---------------------------------------------------------------- between the pit and the crusher

/** The raft in the sump, for a box 5 by 0.7 by 3.4 with its underside at 0: two floats, a deck of plates, and the pump. The pipe leaves at -1.8, 1.25. */
export function pumpRaft(g: Kit) {
  const l = luck([0, 0, 0], 87), s: SurfaceId = "shipPaint", c = 0xe0a634, T = 0.7;
  stain(g, () => {
    for (const e of [-1, 1]) along(g, s, "x", [-2.5, 0.27, e * 1.3], [[0, 0], [0.2, 0.02], [0.36, 0.28], [0.36, 4.72], [0.2, 4.98], [0, 5]], 10, (_, j) => rgb(j === 2 || j === 3 ? c : dim(c, 0.8))); for (const x of [-2.1, -0.7, 0.7, 2.1]) cut(g, s, x - 0.08, x + 0.08, 0.46, 0.63, -1.7, 1.7, dim(c, 0.6), "y+");
    for (let i = 0; i < 5; i++) cut(g, "plating", -2.45 + i * 0.98, -1.49 + i * 0.98, 0.62, T, -1.7, 1.7, near(l, 0xa89c8c, 0.1)); for (const e of [-1, 1]) { cut(g, s, -2.5, 2.5, 0.58, T + 0.05, e * 1.7 - 0.04, e * 1.7 + 0.04, c); }
  }, worn(l, 0.7));
  for (const e of [-1, 1]) for (const x of [-1.6, 1.7]) { for (const q of [-0.09, 0.09]) along(g, "paint", "y", [x + q, T, e * 1.5], [[0.045, 0], [0.045, 0.16], [0, 0.17]], 7, IRON); rod(g, "paint", [x - 0.2, T + 0.12, e * 1.5], [x + 0.2, T + 0.12, e * 1.5], 0.025, IRON, 5); along(g, "tyre", "z", [x + 0.7, 0.42, e * (e > 0 ? 1.74 : 1.9)], [[0.14, 0], [0.26, 0.02], [0.26, 0.14], [0.14, 0.16]], 10, 0x4a4846); }
  // the motor in its hood, and the pump it drives
  placed(g, [-0.6, T, 0], 0, () => machineBox(g, "engine", 1.8, 1.2, 1.4, 0x4a7a86, 3));
  along(g, "paint", "y", [1.1, T, 0], [[0.5, 0], [0.5, 0.06], [0.36, 0.08], [0.46, 0.3], [0.46, 0.5], [0.3, 0.62], [0.24, 0.64], [0.24, 0.92], [0.14, 1.02], [0.14, 1.1], [0, 1.1]], 12, (_, j) => rgb(j > 5 ? 0xc03a28 : j < 2 ? 0x4a4c4c : 0x5f8a94)); bolts(g, "y", [1.1, T + 0.06, 0], 0.43, 6, 0.03, 0x8a8a84); rod(g, "paint", [0.25, T + 0.42, 0], [0.7, T + 0.42, 0], 0.06, 0x8a8a84, 7);
  // it drinks through a ribbed hose over the side
  const hose: V3[] = [[1.5, T + 0.36, 0.1], [1.85, T + 0.42, 0.5], [2.0, T + 0.4, 1.1], [2.02, T + 0.2, 1.75], [2.0, 0.1, 2.05], [2.0, -0.5, 2.1]]; for (let i = 0; i < 5; i++) { rod(g, "tyre", hose[i]!, hose[i + 1]!, 0.12, i % 2 ? 0x3a3c3e : 0x4a4c4e, 8); } along(g, "paint", "x", [1.44, T + 0.36, 0.09], [[0, 0], [0.18, 0], [0.18, 0.07], [0, 0.07]], 9, 0x8a8a84);
  // a ring on a post, a word of warning, and somebody's duck
  cut(g, "paint", -2.24, -2.16, T, T + 1.1, 1.3, 1.38, 0xf0ece0, "y-"); lathe2(g, [-2.2, T + 0.82, 1.42]); notice(g, l, [-2.2, T + 0.4, 1.41], 0, "NO DIVING", 0.6, 0xe8b030); duck(g, [3.1, 0.36, 0.9], 2.2, 2.6);
}
/** A life ring, hung up: orange and white by quarters. */
const lathe2 = (g: Kit, p: V3) => along(g, "paint", "z", p, [[0.14, 0], [0.16, 0.06], [0.26, 0.06], [0.28, 0]], 12, (u) => rgb(Math.floor(u * 8 + 0.01) % 2 ? 0xf0ece0 : 0xe8602c));

/** The bin under the transfer tower, for a box 3.2 by 2.2 by 3.2 at 2.2 up on a cone: ribbed plates, a ladder, and the door the gravel leaves by. */
export function bin(g: Kit, tint: number, name: string) {
  const l = luck([0, 0, 0], 88), s: SurfaceId = "shipPaint", c = near(l, tint, 0.05), dark = dim(tint, 0.62), A = 1.52, y0 = 2.2, y1 = 4.4;
  stain(g, () => {
    cut(g, s, -A, A, y0, y1, -A, A, c); for (const y of [y0, 3.25, y1 - 0.12]) for (const e of [-1, 1]) { cut(g, s, -1.6, 1.6, y, y + 0.12, e > 0 ? A : -1.6, e > 0 ? 1.6 : -A, dark, e > 0 ? "z-" : "z+"); cut(g, s, e > 0 ? A : -1.6, e > 0 ? 1.6 : -A, y, y + 0.12, -A, A, dark, e > 0 ? "x- z+ z-" : "x+ z+ z-"); }
    for (const u of [-1.55, -0.52, 0.52, 1.55]) for (const e of [-1, 1]) { cut(g, s, u - 0.04, u + 0.04, y0 + 0.12, y1 - 0.12, e > 0 ? A : -1.58, e > 0 ? 1.58 : -A, c, `y+ y- ${e > 0 ? "z-" : "z+"}`); if (Math.abs(u) < 1) cut(g, s, e > 0 ? A : -1.58, e > 0 ? 1.58 : -A, y0 + 0.12, y1 - 0.12, u - 0.04, u + 0.04, c, `y+ y- ${e > 0 ? "x-" : "x+"}`); }
    along(g, s, "y", [0, 0, 0], [[0.82, 0], [0.92, 0.02], [0.92, 0.1], [0.82, 0.12], [1.18, 2.02], [1.3, 2.04], [1.3, 2.12], [1.2, 2.2]], 16, (_, j) => rgb(j === 3 || j === 4 ? c : dark));
  }, (p) => { const t = Math.max(0, noise(p[0] * 1.6 + p[2] * 1.6, p[1] * 0.5 + 4) - 0.45) * 1.7 + Math.max(0, 0.7 - p[1]) * 0.6; return [1 - 0.22 * t, 1 - 0.42 * t, 1 - 0.58 * t]; });
  bolts(g, "y", [0, 0.1, 0], 0.88, 10, 0.03, 0x8a8680);
  for (const e of [-1, 1]) { write(g, name, [0, 2.79, e * 1.526], [e, 0, 0], UP, 0.44, 0xf0ece0, { middle: true, l }); }
  // the way out, on the pit side, with what has already come through it
  const q = (u: number, y: number, o: number): V3 => [u, y, -o]; cut(g, "plating", -0.42, 0.42, 0.45, 1.15, -1.22, -0.8, 0x7a6e62, "z+"); facing(g, "tyre", [q(-0.34, 0.5, 1.225), q(0.34, 0.5, 1.225), q(0.34, 1.05, 1.225), q(-0.34, 1.05, 1.225)], [0, 0, -1], 0x1c1a18); cut(g, "paint", -0.38, 0.38, 0.78, 1.3, -1.27, -1.23, 0xe0a634); for (const e of [-1, 1]) cut(g, "paint", e * 0.42 - 0.03, e * 0.42 + 0.03, 0.4, 1.5, -1.29, -1.2, IRON); rod(g, "paint", [0, 1.3, -1.25], [0, 1.62, -1.22], 0.03, 0x8a8a84, 5);
  skin(g, "rubble", Array.from({ length: 12 }, (_, i) => { const a = (-i / 12) * TAU, m = 0.85 + 0.35 * noise(i * 0.9, 3); return [[1, 0], [0.62, 0.16], [0.26, 0.34], [0, 0.4]].map(([r, y]): V3 => [Math.cos(a) * r! * 0.85 * m, y! - 0.02, -1.42 + Math.sin(a) * r! * 0.6 * m]); }), { ...dress, closed: true, crease: 0.3, tint: 0xe0ccb0 });
  // a ladder nobody should trust
  for (const e of [-1, 1]) rod(g, "paint", [1.7, 0.02, e * 0.2 - 0.95], [1.7, 4.4, e * 0.2 - 0.95], 0.028, IRON, 5); for (let i = 0; i < 14; i++) rod(g, "paint", [1.7, 0.3 + i * 0.3, -1.15], [1.7, 0.3 + i * 0.3, -0.75], 0.016, 0x6a6c6a, 4);
}

/** One wall of the hopper at the belt's foot, for a box 0.3 by 1.5 by 3.8: a plate with ribs down its back, and a lip that has been hit by a truck. `out` is the side the ribs are on. */
export function hopperWall(g: Kit, out: number, tint: number) {
  const l = luck([out, 0, 0], 89), s: SurfaceId = "shipPaint", x = (a: number) => a * out, box = (a: number, b: number, y0: number, y1: number, z0: number, z1: number, t: number, m: SurfaceId = s, skip = "") => cut(g, m, Math.min(x(a), x(b)), Math.max(x(a), x(b)), y0, y1, z0, z1, t, skip), In = out > 0 ? "x-" : "x+";
  stain(g, () => { box(-0.15, -0.04, 0, 1.4, -1.9, 1.9, 0xa89a8a, "plating", "y-"); box(-0.03, 0.0, 0, 1.4, -1.9, 1.9, tint, s, `y- ${In}`); for (const z of [-1.82, -0.92, 0, 0.92, 1.82]) box(0, 0.15, 0, 1.38, z - 0.05, z + 0.05, tint, s, `y- ${In}`); box(0, 0.12, 0.55, 0.65, -1.8, 1.8, tint, s, In); }, (p) => { const t = Math.max(0, noise(p[2] * 1.5 + 2, p[1] * 1.2) - 0.42) * 1.6; return [1 - 0.25 * t, 1 - 0.45 * t, 1 - 0.6 * t]; });
  skin(g, s, Array.from({ length: 9 }, (_, i) => { const z = 1.93 - (i / 8) * 3.86, d = -0.07 * Math.max(0, 1 - Math.abs(z - 0.7) * 2.2) + (noise(i, 5) - 0.5) * 0.02, line: V2[] = [[0.17, 1.33], [0.17, 1.5], [-0.17, 1.5], [-0.17, 1.33]]; return (out > 0 ? line : line.map(([a, y]): V2 => [-a, y]).reverse()).map(([a, y]): V3 => [a, y + d, z]); }), { ...dress, crease: 0.6, tint: (i) => rgb(i % 2 ? 0xe0a634 : 0x2a2a28), sharp: true });
  for (const e of [-1, 1]) facing(g, s, [[-0.17, 1.33, e * 1.93], [0.17, 1.33, e * 1.93], [0.17, 1.5, e * 1.93], [-0.17, 1.5, e * 1.93]], [0, 0, e], e > 0 ? 0x2a2a28 : 0xe0a634); box(-0.17, 0.17, 1.32, 1.34, -1.93, 1.93, 0x2a2a28, s, "x+ x- z+ z- y+");
  if (out > 0) notice(g, l, [0.17, 1.02, 0.45], Math.PI / 2, "MIND THE GAP", 0.72); else notice(g, l, [-0.17, 1.02, -0.45], -Math.PI / 2, "FEED ME", 0.6, 0xe8b030);
}

/** Builds the belt, and puts round rollers and broken stones where it has discs and bricks. */
export function rolling(k: Kit, climb: number, make: () => void) {
  const { box, cyl, poly } = k;
  // `rubber` is laid with the scan of a tiled floor, and a belt has no tiles
  k.poly = function (this: Kit, s, pts, n, uv, tint = 0xffffff, solid, soup) { if (s !== "rubber") return poly.call(this, s, pts, n, uv, tint, solid, soup); redrawn(this, () => poly.call(this, s, pts, n, uv, tint, solid, soup), (g) => g.poly("tyre", pts, n, uv, 0x9a9694)); };
  k.box = function (this: Kit, s, x, y, z, w, h, d, o = {}) { if (s !== "rubble") return box.call(this, s, x, y, z, w, h, d, o); redrawn(this, () => box.call(this, s, x, y, z, w, h, d, o), (g) => { const l = luck([x, y, z], 85); lump(g, s, [x, y + h * 0.08, z], [w * 0.6, h * 0.85, d * 0.6], near(l, o.tint ?? 0xffffff, 0.16), { seg: 6, rows: 2, pitch: -Math.atan(climb), dent: uneven(l, 0.22) }); }); };
  k.cyl = function (this: Kit, s, x, y, z, r0, r1, h, seg, o) { if (r0 !== 0.06) return cyl.call(this, s, x, y, z, r0, r1, h, seg, o); redrawn(this, () => cyl.call(this, s, x, y, z, r0, r1, h, seg, o), (g) => { const e = Math.sign(x); along(g, "paint", "x", [x, y + 0.02, z], e > 0 ? [[0.07, 0], [0.07, 0.06], [0, 0.06]] : [[0, -0.02], [0.07, -0.02], [0.07, 0.06]], 7, 0x8a8a86); }); };
  try { make(); } finally { k.box = box; k.cyl = cyl; k.poly = poly; }
}
