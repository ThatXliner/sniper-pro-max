import type { Kit } from "../../kit";
import { shade } from "../../steelwork";
import { around, beam, mix, on, paint, prism, solid, unseen, type Face, type Paint, type Rect, type V2, type V3 } from "../../parts/forms";
import { skin, surround } from "../../parts/buildings";
import { hash } from "../../parts/mesh";
import { place } from "../../parts/plan";
import { seen } from "../../parts/hand";
import { bow } from "../../parts/round";

export const GILT = 0xe0b458, RED = 0xa83238, CREAM = paint("paint", 0xf4e2c4), WINE = paint("rosePlaster", 0xc06058), BOARD = paint("wood", 0xd8a87c);
/** Heights of the boxes, the gallery over them, the lighting bridge, and the two ceilings. */
export const T1 = 3.1, T2 = 6.2, BRIDGE = 9, LID = 13, FLY = 17, X = 15;
/** The horseshoe: straight arms along the sides, then half a circle round this point. */
export const MID = 12, R = 10.5;
const gilt = paint("enamel", GILT);

/** Floor with a plain underside. */
export function deck(k: Kit, r: Rect, y: number, holes: Rect[] = [], top: Paint = paint("parquet", 0xe8c8a8), under: Paint = CREAM) { for (const [a, b, c, d] of around(r, holes)) { k.slab(top.surf, a, b, y - 0.18, y, c, d, { bevel: 0, tint: top.tint }); k.slab(under.surf, a, b, y - 0.3, y - 0.18, c, d, { bevel: 0, tint: under.tint }); } }
const block = (k: Kit, m: Paint, lo: V3[], high: number, hard = true) => { const hi = lo.map((v): V3 => [v[0], v[1] + high, v[2]]); solid(k, m, [lo, hi, ...lo.map((v, i) => [v, lo[(i + 1) % lo.length]!, hi[(i + 1) % lo.length]!, hi[i]!])], hard); };
/** The front of the horseshoe as points, from the stage end on the left round to the right. Pushed `o` out from the middle. */
export function curve(o = 0, z0 = 0.4, n = 16): V2[] { const r = R + o, out: V2[] = [[-r, z0], [-r, 4], [-r, 8]]; for (let i = 0; i <= n; i++) { const a = Math.PI - (Math.PI * i) / n; out.push([Math.cos(a) * r, MID + Math.sin(a) * r]); } out.push([r, 8], [r, 4], [r, z0]); return out; }

/** One tier: floor, a gilded front you can duck behind, a box between every pair of pillars, and a lamp to each. */
export function tier(k: Kit, y: number, name: "boxes" | "gallery") {
  const top = paint("carpet", 0xb0525a), under = CREAM;
  for (const s of [-1, 1]) deck(k, [Math.min(s * R, s * X), Math.max(s * R, s * X), 0, MID], y, [], top, under);
  const n = 16, at = (i: number, r: number): V3 => { const a = (Math.PI * i) / n; return [Math.cos(a) * r, 0, MID + Math.sin(a) * r]; }, out = (i: number): V3 => { const p = at(i, 1), q = X / Math.max(Math.abs(p[0]), Math.abs(p[2] - MID)); return [p[0] * q, 0, MID + (p[2] - MID) * q]; };
  for (let i = 0; i < n; i++) for (const [m, d, h] of [[top, 0.18, 0.18], [under, 0.3, 0.12]] as const) { const floor = (g: Kit, r: number) => block(g, m, [at(i, r), out(i), out(i + 1), at(i + 1, r)].map((p): V3 => [p[0], y - d, p[2]]), h); unseen(k, () => floor(k, R)); seen(k, (k) => floor(k, R + 0.06)); } // drawn a little short, or its straight edge sticks out of the curved front
  const line = curve(), fat = curve(-0.16), thin = curve(0.14); // the front bulges toward the stage
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b, c, d, e, f] = [line[i]!, line[i + 1]!, fat[i]!, fat[i + 1]!, thin[i]!, thin[i + 1]!], m = name === "boxes" ? CREAM : paint("paint", 0xecd2a4);
    const front = () => { block(k, m, [[a[0], y - 0.42, a[1]], [e[0], y - 0.42, e[1]], [f[0], y - 0.42, f[1]], [b[0], y - 0.42, b[1]]], 1.34); block(k, m, [[c[0], y - 0.1, c[1]], [a[0], y - 0.1, a[1]], [b[0], y - 0.1, b[1]], [d[0], y - 0.1, d[1]]], 0.7, false);
    for (const [h, w] of [[y + 0.6, 0.05], [y - 0.14, 0.06], [y - 0.44, 0.05]] as const) beam(k, gilt, [c[0], h + w, c[1]], [d[0], h + w, d[1]], 0.05, w); beam(k, paint("carpet", 0xb83a42), [(a[0] + e[0]) / 2, y + 0.98, (a[1] + e[1]) / 2], [(b[0] + f[0]) / 2, y + 0.98, (b[1] + f[1]) / 2], 0.26, 0.07); }; if (i < 3 || i > n + 2) front(); else unseen(k, front);
    const mx = (c[0] + d[0]) / 2, mz = (c[1] + d[1]) / 2, L = Math.hypot(d[0] - c[0], d[1] - c[1]), yaw = Math.atan2(d[0] - c[0], d[1] - c[1]); const panel = () => { k.box("enamel", mx, y + 0.06, mz, 0.05, 0.4, Math.min(1.1, L * 0.5), { yaw, solid: false, bevel: 0.01, tint: GILT }); k.box("rosePlaster", mx, y + 0.11, mz, 0.062, 0.3, Math.min(1, L * 0.45), { yaw, solid: false, bevel: 0, tint: 0xb85a58 }); }; if (i < 3 || i > n + 2) panel(); else unseen(k, panel);
    if (i % 3 === 1) { const ox = Math.cos(yaw), oz = -Math.sin(yaw), sg = ox * (0 - mx) + oz * (8 - mz) > 0 ? 1 : -1, px = mx + ox * sg * 0.24, pz = mz + oz * sg * 0.24; k.cyl("enamel", px, y + 0.12, pz, 0.03, 0.03, 0.3, 6, { solid: false, tint: GILT }); for (const e2 of [-0.13, 0.13]) { k.cyl("limewash", px - oz * e2 * 1, y + 0.42, pz + ox * e2, 0.02, 0.02, 0.1, 6, { solid: false }); k.cyl("lampWarm", px - oz * e2, y + 0.52, pz + ox * e2, 0.045, 0.012, 0.13, 7, { solid: false }); } k.lamp([mx + ox * sg * 1.7, y + 0.8, mz + oz * sg * 1.7], 0xffdcb0, 15, 9); }
  }
  // round the back it's one true curve, gilt and plush and all, with a panel to every box
  const side = Math.PI / n, m = name === "boxes" ? CREAM : paint("paint", 0xecd2a4), sweep = (p: Paint, q0: number, q1: number, h0: number, h1: number, a: V2 = [0, Math.PI]) => bow(k, p, [0, y, MID], [q0, q1], [h0, h1], a, { side }), rub = (p: Paint, i: number, j: number) => shade(p.tint, 0.86 + 0.14 * hash(i, j + y));
  sweep(m, R, R + 0.14, -0.42, 0.92); sweep(m, R - 0.16, R, -0.1, 0.6); for (const [h, w] of [[0.6, 0.05], [-0.14, 0.06], [-0.44, 0.05]] as const) sweep(gilt, R - 0.185, R - 0.12, h + w / 2, h + w * 1.5); sweep(paint("carpet", 0xb83a42), R - 0.06, R + 0.2, 0.945, 1.015);
  for (let i = 0; i < n; i++) { const c = (i + 0.5) * side, w = Math.min(1.1, side * R * 0.5) / 2 / R; sweep(paint("enamel", rub(gilt, i, 1)), R - 0.19, R - 0.15, 0.06, 0.46, [c - w, c + w]); sweep(paint("rosePlaster", rub(paint("rosePlaster", 0xb85a58), i, 2)), R - 0.197, R - 0.15, 0.11, 0.41, [c - w * 0.9, c + w * 0.9]); }
  // pillars, with a low wall between one box and the next. The walk runs behind all of them
  const spots: [number, number, number][] = [[-R, 4, 90], [R, 4, -90], [-R, 8, 90], [R, 8, -90], ...[2, 5, 11, 14].map((i): [number, number, number] => { const p = at(i, R); return [p[0], p[2], (Math.atan2(-p[0], -(p[2] - MID)) * 180) / Math.PI]; })];
  for (const [x, z, deg] of spots) place(k, { x, y, z, yaw: (deg * Math.PI) / 180 }, () => {
    const up = (name === "boxes" ? T2 : LID) - y - 0.3; k.cyl("enamel", 0, name === "boxes" ? -T1 : 0, -0.34, 0.1, 0.09, up + (name === "boxes" ? T1 : 0), 10, { tint: GILT }); for (const h of name === "boxes" ? [-T1, -0.75, 0, up - 0.24] : [0, up - 0.24]) k.cyl("enamel", 0, h, -0.34, 0.17, 0.14, 0.2, 10, { solid: false, tint: shade(GILT, 0.85) });
    k.slab("paint", -0.05, 0.05, 0, 1.1, -2.1, -0.46, { tint: 0xa84048, bevel: 0.01 }); k.slab("carpet", -0.09, 0.09, 1.1, 1.17, -2.14, -0.42, { solid: false, tint: 0xb83a42, bevel: 0.02 });
    if (name === "boxes") for (const e of [-1, 1]) k.drape([e * 0.1, up - 0.1, -0.3], [e * 0.95, up - 0.05, -0.26], [e * 0.3, up - 1.5, -0.3], [e * 0.08, up - 1.7, -0.3], 0.1, [RED, shade(RED, 0.85)], 4);
  });
  // somewhere to sit
  for (const s of [-1, 1]) for (const z of [1.8, 5.3, 6.7, 9.6]) for (const e of [0, 0.75]) seat(k, s * (R + 0.95 + e * 1.1), y, z + e * 0.5, -s * Math.PI / 2 + (e ? 0.2 : -0.1)); for (const i of [3.5, 6.5, 8, 9.5, 12.5]) { const p = at(i, R + 1.1), yaw = Math.atan2(-p[0], -(p[2] - MID)); seat(k, p[0], y, p[2], yaw); const q = at(i + 0.6, R + 1.2); seat(k, q[0], y, q[2], yaw + 0.2); }
}
/** Gilt chair with a red seat. */
export function seat(k: Kit, x: number, y: number, z: number, yaw: number) { place(k, { x, y, z, yaw }, () => { const b = (px: number, py: number, pz: number, w: number, h: number, d: number, t = 0xd0a050) => k.box("wood", px, py, pz, w, h, d, { solid: false, bevel: 0, tint: t }); b(0, 0.4, 0, 0.44, 0.05, 0.44); k.box("carpet", 0, 0.45, 0, 0.4, 0.05, 0.4, { solid: false, bevel: 0.015, tint: RED }); for (const e of [-1, 1]) { b(e * 0.19, 0, 0.18, 0.04, 0.4, 0.04); b(e * 0.19, 0, -0.19, 0.04, 0.96, 0.04); } k.box("carpet", 0, 0.56, -0.19, 0.32, 0.34, 0.035, { solid: false, bevel: 0.01, tint: RED }); b(0, 0.92, -0.19, 0.42, 0.05, 0.05); }); }

/** How high the stalls are at `z`: they rise away from the pit until they meet the walk round them. */
export const PIT = 5.6, REAR = 20, LOW = -1.3, rake = (z: number) => mix(LOW, 0, Math.min(1, Math.max(0, (z - PIT) / (REAR - PIT)))), BOWL = 9.3;
export function stalls(k: Kit) {
  prism(k, paint("carpet", 0xa44c56), "x", -BOWL, BOWL, [[PIT, LOW - 0.3], [PIT, LOW], [REAR, 0], [REAR, -0.3]]);
  // the walk under the boxes, level with the stage, and the low wall round the stalls
  for (const r of around([-X, X, 0, 27], [[-BOWL, BOWL, 0, REAR]])) k.slab("floorTile", r[0], r[1], -0.4, 0, r[2], r[3], { bevel: 0, tint: 0xf4dcc4 });
  for (const s of [-1, 1]) { k.slab("limewash", Math.min(s * BOWL, s * (BOWL + 0.2)), Math.max(s * BOWL, s * (BOWL + 0.2)), -3.2, 0, 0, REAR, { bevel: 0, tint: WINE.tint }); for (const [a, b] of [[1.2, 9.2], [11, 16.4]] as const) { k.slab("paint", Math.min(s * BOWL, s * (BOWL + 0.18)), Math.max(s * BOWL, s * (BOWL + 0.18)), 0, 0.9, a, b, { tint: 0xa84048, bevel: 0.01 }); k.slab("carpet", Math.min(s * (BOWL - 0.05), s * (BOWL + 0.23)), Math.max(s * (BOWL - 0.05), s * (BOWL + 0.23)), 0.88, 0.95, a, b, { tint: 0xb83a42, bevel: 0.02 }); }
    // steps down into them at the side
    const fall = -rake(10.1), x = s * (BOWL - 0.2); prism(k, BOARD, "z", 9.4, 10.8, [[x + s * 0.2, 0], [x + s * 0.2, -fall - 0.3], [x - s * 1.4, -fall - 0.3], [x - s * 1.4, -fall + 0.01]]); }
  for (let r = 0; r < 11; r++) { if (r === 5) continue; const z = 7.7 + r * 1.12, y = rake(z); for (const s of [-1, 1]) row(k, s * 4.05, y, z, 10); }
  for (const s of [-1, 1]) for (const z of [9, 13, 17]) k.slab("carpet", s * 0.95 - 0.02, s * 0.95 + 0.02, rake(z), rake(z) + 0.004, z, z + 0.1, { solid: false, bevel: 0, tint: GILT });
}
/** A row of tip-up seats facing the stage. */
function row(k: Kit, x: number, y: number, z: number, n: number) {
  const W = 0.56, w = n * W, t = shade(RED, k.rand(0.92, 1.06)); unseen(k, () => { k.box("cloth", x, y - 0.05, z, w, 0.5, 0.42, { bevel: 0 }); k.box("cloth", x, y + 0.4, z + 0.25, w, 0.5, 0.1, { bevel: 0 }); });
  for (let i = 0; i < n; i++) { const sx = x - w / 2 + W * (i + 0.5), up = k.rand() < 0.4; if (up) k.box("carpet", sx, y + 0.42, z + 0.1, W - 0.1, 0.42, 0.1, { solid: false, bevel: 0, tint: t }); else k.box("carpet", sx, y + 0.36, z, W - 0.1, 0.12, 0.44, { solid: false, bevel: 0, tint: t }); k.box("carpet", sx, y + 0.4, z + 0.24, W - 0.05, 0.5, 0.1, { solid: false, bevel: 0.03, tint: t }); }
  for (let i = 0; i <= n; i++) { k.box("wood", x - w / 2 + W * i, y - 0.05, z + 0.08, 0.05, 0.66, 0.42, { solid: false, bevel: 0, tint: 0xa07054 }); } for (const e of [-1, 1]) { k.box("enamel", x + e * (w / 2 + 0.035), y + 0.02, z + 0.08, 0.02, 0.5, 0.3, { solid: false, bevel: 0, tint: GILT }); }
}

/** Where the chandelier hangs, and how wide the walk round it is. */
export const GEM = { y: 7.95, z: 11.6, r: 3.1 };
/** Three tons of glass on a chain. The hoop is a floor. */
export function chandelier(k: Kit) {
  const { y, z, r } = GEM, N = 24; place(k, { y, z }, () => {
    const P = (i: number, q: number, h: number): V3 => { const a = (i / N) * Math.PI * 2; return [Math.cos(a) * q, h, Math.sin(a) * q]; };
    for (let i = 0; i < N; i++) {
      block(k, paint("tread", 0xf4d8a0), [P(i, 0.45, -0.08), P(i, r, -0.08), P(i + 1, r, -0.08), P(i + 1, 0.45, -0.08)], 0.08); beam(k, gilt, P(i, r + 0.03, 0.06), P(i + 1, r + 0.03, 0.06), 0.09, 0.4); beam(k, gilt, P(i, r * 0.6, -0.08), P(i + 1, r * 0.6, -0.08), 0.06, 0.16);
      if (i % 2) { k.cyl("limewash", ...P(i, r + 0.2, 0.06), 0.035, 0.035, 0.2, 7, { solid: false }); k.cyl("lampWarm", ...P(i, r + 0.2, 0.26), 0.06, 0.015, 0.18, 8, { solid: false }); beam(k, gilt, P(i, r, -0.1), P(i, r + 0.22, 0.05), 0.04); }
      // strings of glass under it, gathered to a point
      for (const [q0, h0, q1, h1] of [[r, -0.34, r * 0.72, -1.0], [r * 0.72, -1.0, r * 0.36, -1.5], [r * 0.36, -1.5, 0.05, -2.3]] as const) for (let n = 0; n < 4; n++) { const a = P(i + (n % 2) * 0.5, mix(q0, q1, n / 4), mix(h0, h1, n / 4) - Math.sin((n / 4) * Math.PI) * 0.12); k.box("marble", a[0], a[1] - 0.09, a[2], 0.07, 0.13, 0.07, { yaw: i + 0.6, roll: 0.785, solid: false, bevel: 0, tint: n % 2 ? 0xffffff : 0xf8e8c8 }); }
      if (i % 3 === 0) { beam(k, gilt, P(i, r - 0.05, 0), P(i, 0.4, 2.9), 0.045); for (let n = 1; n < 7; n++) { const q = mix(r - 0.05, 0.4, n / 7), h = (n / 7) * 2.9; k.box("marble", ...([P(i, q, h - 0.14)][0]!), 0.06, 0.12, 0.06, { yaw: n, solid: false, bevel: 0 }); } }
    }
    k.cyl("enamel", 0, -0.2, 0, 0.42, 0.42, 1.3, 18, { tint: GILT }); k.cyl("enamel", 0, 1.1, 0, 0.55, 0.3, 0.16, 18, { solid: false, tint: shade(GILT, 0.85) }); k.cyl("enamel", 0, 1.26, 0, 0.14, 0.1, 1.7, 12, { tint: GILT }); k.cyl("enamel", 0, 2.85, 0, 0.45, 0.45, 0.14, 18, { solid: false, tint: GILT }); k.cyl("rubber", 0, 3, 0, 0.05, 0.05, LID - y - 3, 8, { solid: false, tint: 0x888888 });
    // two hampers of spare candles: the only cover up here
    for (const a of [4, 16]) { const p = P(a, 1.9, 0); k.box("woodLight", p[0], 0, p[2], 0.95, 0.85, 0.6, { yaw: Math.PI / 2 - (a / N) * Math.PI * 2, tint: 0xd0a070 }); k.box("wood", p[0], 0.85, p[2], 1.02, 0.06, 0.66, { yaw: Math.PI / 2 - (a / N) * Math.PI * 2, tint: 0xd49c74 }); }
    for (let i = 0; i < 4; i++) { const p = P(i * 6 + 3, 2.6, 1.6); k.lamp(p, 0xffe4c0, 60, 20); const q = P(i * 6, 2.2, -2.6); k.lamp(q, 0xffe4c0, 40, 16); }
  });
}

/** The gilded frame round the stage with its curtains drawn back. `w` is half the opening. */
export const OPEN = 6.8, TALL = 8.5;
export function proscenium(k: Kit) {
  const f: Face = { k, side: "z+", at: 0.02 }; skin(k, paint("paint", 0xecd6b0), "x", -0.4, -X, X, 0, FLY, 0.8, [{ at: 0, w: OPEN * 2, lo: 0, hi: TALL }, ...[-13, 13].flatMap((at) => [{ at, w: 2, lo: 0, hi: 2.5 }, { at, w: 2, lo: T2, hi: T2 + 2.5 }])]);
  for (const x of [-13, 13]) for (const [side, at] of [["z+", 0], ["z-", -0.8]] as const) for (const y of [0, T2]) surround({ k, side, at }, x, y, 1.96, 2.48, { m: paint("wood", 0xc89068) });
  for (const s of [-1, 1]) { on(f, "enamel", s * (OPEN + 0.3), 0, 0.05, 0.6, TALL + 0.3, 0.3, { tint: GILT, bevel: 0.05 }); on(f, "limewash", s * (OPEN + 0.85), 0, 0.02, 0.5, TALL + 0.6, 0.2, { tint: 0xfff0d0, bevel: 0.04 }); on(f, "enamel", s * (OPEN + 1.2), 0, 0.03, 0.18, TALL + 0.8, 0.24, { tint: GILT, bevel: 0.04 }); for (let y = 0.6; y < TALL; y += 0.8) on(f, "enamel", s * (OPEN + 0.85), y, 0.13, 0.24, 0.24, 0.06, { tint: GILT, bevel: 0.03 }); }
  on(f, "enamel", 0, TALL, 0.05, OPEN * 2 + 1.2, 0.5, 0.32, { tint: GILT, bevel: 0.05 }); on(f, "limewash", 0, TALL + 0.5, 0.02, OPEN * 2 + 2.6, 0.55, 0.2, { tint: 0xfff0d0, bevel: 0.04 }); on(f, "enamel", 0, TALL + 1.05, 0.05, OPEN * 2 + 2.9, 0.18, 0.36, { tint: GILT, bevel: 0.04 });
  // a shield over the middle
  k.cyl("enamel", 0, TALL + 0.7, 0.05, 1.05, 1.05, 0.16, 24, { pitch: Math.PI / 2, solid: false, tint: GILT }); k.cyl("paint", 0, TALL + 0.7, 0.18, 0.85, 0.85, 0.08, 24, { pitch: Math.PI / 2, solid: false, tint: 0x2f4a78 }); for (const [r, y] of [[0.45, 0], [0.3, 0.1]] as const) k.cyl(r > 0.4 ? "enamel" : "paint", r > 0.4 ? 0 : 0.16, TALL + 0.7 + y, 0.25 + (r < 0.4 ? 0.02 : 0), r, r, 0.03, 20, { pitch: Math.PI / 2, solid: false, tint: r > 0.4 ? 0xf0d890 : 0x2f4a78 });
  // curtains: heavy pleats at the sides, a swagged border over the top
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) { const x = s * (OPEN - 0.1 - i * 0.2), hem = 0.02, t = i % 2 ? RED : shade(RED, 0.72); k.cyl("carpet", x, hem, -0.95 - (i % 2) * 0.1, 0.16, 0.13, TALL - 0.2, 8, { solid: false, tint: t, caps: false }); if (i % 2) k.cyl("enamel", x, 0.05, -0.95, 0.17, 0.17, 0.14, 8, { solid: false, caps: false, tint: GILT }); }
  for (const s of [-1, 1]) unseen(k, () => k.slab("cloth", Math.min(s * OPEN, s * (OPEN - 1.75)), Math.max(s * OPEN, s * (OPEN - 1.75)), 0, TALL, -1.1, -0.85, { bevel: 0 }));
  for (let i = 0; i < 5; i++) { const w = (OPEN * 2) / 5, a = -OPEN + w * i; k.drape([a, TALL + 0.1, -0.86], [a + w, TALL + 0.1, -0.86], [a + w, TALL - 0.9, -0.8], [a, TALL - 0.9, -0.8], 0.8, [RED, shade(RED, 0.8)], 8); k.drape([a, TALL - 0.86, -0.79], [a + w, TALL - 0.86, -0.79], [a + w, TALL - 1.02, -0.78], [a, TALL - 1.02, -0.78], 0.8, [GILT], 1); }
}
