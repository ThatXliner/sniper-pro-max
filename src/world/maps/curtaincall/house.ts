import type { Kit } from "../../kit";
import { shade } from "../../steelwork";
import { around, beam, mix, on, paint, prism, solid, unseen, type Face, type Paint, type Rect, type V2, type V3 } from "../../parts/forms";
import { skin } from "../../parts/buildings";
import { hash } from "../../parts/mesh";
import { place } from "../../parts/plan";
import { billows, ends, instead, lathe, luck, near, pare, seen, under } from "../../parts/hand";
import { hung } from "../../parts/hung";
import { loose } from "../../parts/loose";
import { bow } from "../../parts/round";
import { write } from "../../parts/odds";
import { rgb, skin as bent, smooth } from "../../parts/mesh";
import { candle, cast, doorway, drop, faded, lying, mould, panel, plush, programme, rod, sconce, tassel, topper, type Copy } from "./craft";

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
  for (const s of [-1, 1]) { const floor = (g: Kit, r: number) => deck(g, [Math.min(s * r, s * X), Math.max(s * r, s * X), 0, MID], y, [], top, under); instead(k, () => floor(k, R), (g) => floor(g, R + 0.06)); }
  const n = 16, at = (i: number, r: number): V3 => { const a = (Math.PI * i) / n; return [Math.cos(a) * r, 0, MID + Math.sin(a) * r]; }, out = (i: number): V3 => { const p = at(i, 1), q = X / Math.max(Math.abs(p[0]), Math.abs(p[2] - MID)); return [p[0] * q, 0, MID + (p[2] - MID) * q]; };
  for (let i = 0; i < n; i++) for (const [m, d, h] of [[top, 0.18, 0.18], [under, 0.3, 0.12]] as const) { const floor = (g: Kit, r: number) => block(g, m, [at(i, r), out(i), out(i + 1), at(i + 1, r)].map((p): V3 => [p[0], y - d, p[2]]), h); unseen(k, () => floor(k, R)); seen(k, (k) => floor(k, R + 0.06)); } // drawn a little short, or its straight edge sticks out of the curved front
  const line = curve(), fat = curve(-0.16), thin = curve(0.14); // the front bulges toward the stage
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b, c, d, e, f] = [line[i]!, line[i + 1]!, fat[i]!, fat[i + 1]!, thin[i]!, thin[i + 1]!], m = name === "boxes" ? CREAM : paint("paint", 0xecd2a4);
    const front = () => { block(k, m, [[a[0], y - 0.42, a[1]], [e[0], y - 0.42, e[1]], [f[0], y - 0.42, f[1]], [b[0], y - 0.42, b[1]]], 1.34); block(k, m, [[c[0], y - 0.1, c[1]], [a[0], y - 0.1, a[1]], [b[0], y - 0.1, b[1]], [d[0], y - 0.1, d[1]]], 0.7, false);
    for (const [h, w] of [[y + 0.6, 0.05], [y - 0.14, 0.06], [y - 0.44, 0.05]] as const) beam(k, gilt, [c[0], h + w, c[1]], [d[0], h + w, d[1]], 0.05, w); plush(k, () => beam(k, paint("carpet", 0xb83a42), [(a[0] + e[0]) / 2, y + 0.98, (a[1] + e[1]) / 2], [(b[0] + f[0]) / 2, y + 0.98, (b[1] + f[1]) / 2], 0.26, 0.07)); }; if (i < 3 || i > n + 2) front(); else unseen(k, front);
    const mx = (c[0] + d[0]) / 2, mz = (c[1] + d[1]) / 2, L = Math.hypot(d[0] - c[0], d[1] - c[1]), yaw = Math.atan2(d[0] - c[0], d[1] - c[1]); const panel = () => { k.box("enamel", mx, y + 0.06, mz, 0.05, 0.4, Math.min(1.1, L * 0.5), { yaw, solid: false, bevel: 0, tint: GILT }); k.box("rosePlaster", mx, y + 0.11, mz, 0.062, 0.3, Math.min(1, L * 0.45), { yaw, solid: false, bevel: 0, tint: 0xb85a58 }); }; if (i < 3 || i > n + 2) panel(); else unseen(k, panel);
    if (i % 3 === 1) { const ox = Math.cos(yaw), oz = -Math.sin(yaw), sg = ox * (0 - mx) + oz * (8 - mz) > 0 ? 1 : -1; seen(k, (g) => sconce(g, [mx + ox * sg * 0.035, y + 0.3, mz + oz * sg * 0.035], [ox * sg, oz * sg])); k.lamp([mx + ox * sg * 1.7, y + 0.8, mz + oz * sg * 1.7], 0xffdcb0, 15, 9); }
  }
  // round the back it's one true curve, gilt and plush and all, with a panel to every box
  const side = Math.PI / n, m = name === "boxes" ? CREAM : paint("paint", 0xecd2a4), sweep = (p: Paint, q0: number, q1: number, h0: number, h1: number, a: V2 = [0, Math.PI], bare: NonNullable<Parameters<typeof bow>[6]["bare"]> = ["out"]) => bow(k, p, [0, y, MID], [q0, q1], [h0, h1], a, { side, bare }), rub = (p: Paint, i: number, j: number) => shade(p.tint, 0.86 + 0.14 * hash(i, j + y));
  sweep(m, R, R + 0.14, -0.42, 0.92, [0, Math.PI], ["top"]); sweep(m, R - 0.16, R, -0.1, 0.6); for (const [h, w] of [[0.6, 0.05], [-0.14, 0.06], [-0.44, 0.05]] as const) sweep(gilt, R - 0.185, R - 0.12, h + w / 2, h + w * 1.5); plush(k, () => sweep(paint("carpet", 0xb83a42), R - 0.06, R + 0.2, 0.9, 1.015, [0, Math.PI], ["ends"]));
  // the last stretch, up against the frame of the stage
  seen(k, (g) => { for (const s of [-1, 1]) { const part = (p: Paint, q0: number, q1: number, h0: number, h1: number) => g.slab(p.surf, s * q0, s * q1, y + h0, y + h1, 0.02, 0.4, { bevel: 0, tint: p.tint }); part(m, R, R + 0.14, -0.42, 0.92); part(m, R - 0.16, R, -0.1, 0.6); for (const [h, w] of [[0.6, 0.05], [-0.14, 0.06], [-0.44, 0.05]] as const) part(gilt, R - 0.185, R - 0.135, h + w / 2, h + w * 1.5); plush(g, () => part(paint("carpet", 0xb83a42), R - 0.06, R + 0.2, 0.9, 1.015)); } });
  for (let i = 0; i < n; i++) { const c = (i + 0.5) * side, w = Math.min(1.1, side * R * 0.5) / 2 / R; sweep(paint("enamel", rub(gilt, i, 1)), R - 0.19, R - 0.15, 0.06, 0.46, [c - w, c + w]); sweep(paint("rosePlaster", rub(paint("rosePlaster", 0xb85a58), i, 2)), R - 0.197, R - 0.15, 0.11, 0.41, [c - w * 0.9, c + w * 0.9]); }
  // pillars, with a low wall between one box and the next. The walk runs behind all of them
  const spots: [number, number, number][] = [[-R, 4, 90], [R, 4, -90], [-R, 8, 90], [R, 8, -90], ...[2, 5, 11, 14].map((i): [number, number, number] => { const p = at(i, R); return [p[0], p[2], (Math.atan2(-p[0], -(p[2] - MID)) * 180) / Math.PI]; })];
  for (const [x, z, deg] of spots) place(k, { x, y, z, yaw: (deg * Math.PI) / 180 }, () => {
    const up = (name === "boxes" ? T2 : LID) - y - 0.3; instead(k, () => k.cyl("enamel", 0, name === "boxes" ? -T1 : 0, -0.34, 0.1, 0.09, up + (name === "boxes" ? T1 : 0), 10, { tint: GILT }), (g) => { for (const [h, long] of name === "boxes" ? [[-T1, T1 - 0.42], [0, up]] as const : [[0, up]] as const) lathe(g, "enamel", [0, h, -0.34], [[0.17, 0], [0.17, 0.1], [0.12, 0.17], [0.1, 0.25], [0.09, long - 0.25], [0.17, long - 0.04], [0.17, long]], { seg: 10, tint: (_, j) => rgb(j < 2 || j > 4 ? 0xc89a48 : GILT) }); });
    k.slab("paint", -0.05, 0.05, 0, 1.1, -2.1, -0.46, { tint: 0xa84048, bevel: 0 }); plush(k, () => k.slab("carpet", -0.09, 0.09, 1.1, 1.17, -2.14, -0.42, { solid: false, tint: 0xb83a42, bevel: 0 })); for (const side of ["x-", "x+"] as const) panel({ k, side, at: side === "x-" ? -0.05 : 0.05 }, -1.98, -0.58, 0.2, 0.74, 0x9a3c42, 0.025);
    if (name === "boxes") instead(k, () => { for (const e of [-1, 1]) k.drape([e * 0.1, up - 0.1, -0.3], [e * 0.95, up - 0.05, -0.26], [e * 0.3, up - 1.5, -0.3], [e * 0.08, up - 1.7, -0.3], 0.1, [RED, shade(RED, 0.85)], 4); }, (g) => plush(g, () => { const c = rgb(RED), n = 7; for (const e of [-1, 1]) for (const back of [false, true]) { const P = Array.from({ length: n + 1 }, (_, i): V3[] => { const t = i / n, w = (i % 2 ? 0.05 : -0.05), top = mix(0.08, 0.95, t); return [[e * mix(0.07, 0.3, t), mix(up - 1.72, up - 1.5, t), -0.3 + w * 0.6], [e * mix(0.08, 0.42, t), up - 1.0 + t * 0.1, -0.3 + w], [e * top, up, -0.28 + w]]; }), right = (e > 0) !== back; bent(g, "carpet", right ? P : P.reverse(), { soup: false, solid: false, crease: 0.1, tint: (i) => { const q = i % 2 === (right ? 1 : 0) ? 0.72 : 1.1; return [c[0] * q, c[1] * q, c[2] * q]; } }); } }));
  });
  // somewhere to sit
  for (const s of [-1, 1]) for (const z of [1.8, 5.3, 6.7, 9.6]) for (const e of [0, 0.75]) seat(k, s * (R + 0.95 + e * 1.1), y, z + e * 0.5, -s * Math.PI / 2 + (e ? 0.2 : -0.1)); for (const i of [3.5, 6.5, 8, 9.5, 12.5]) { const p = at(i, R + 1.1), yaw = Math.atan2(-p[0], -(p[2] - MID)); seat(k, p[0], y, p[2], yaw); const q = at(i + 0.6, R + 1.2); seat(k, q[0], y, q[2], yaw + 0.2); }
}
/** Gilt chair with an oval back and a red seat, made once for all of them. */
const chair = mould((g) => {
  for (const e of [-1, 1]) { rod(g, "enamel", [e * 0.17, 0, 0.18], [e * 0.2, 0.42, 0.19], 0.014, 0xd8a850, 3, 0.028); rod(g, "enamel", [e * 0.18, 0, -0.24], [e * 0.15, 0.42, -0.17], 0.014, 0xd8a850, 3, 0.028); rod(g, "enamel", [e * 0.12, 0.42, -0.18], [e * 0.13, 0.66, -0.215], 0.022, 0xd8a850, 3, 0.018); }
  pare(g, () => g.box("enamel", 0, 0.4, 0, 0.45, 0.055, 0.42, { bevel: 0, tint: 0xd8a850 }), under);
  plush(g, () => { lathe(g, "carpet", [0, 0.45, 0.005], [[0.25, 0], [0.24, 0.045], [0, 0.075]], { seg: 8, yaw: Math.PI / 8, tint: RED, dent: (u) => 1 + 0.1 * Math.abs(Math.sin(u * Math.PI * 4 + Math.PI / 2)) }); lathe(g, "carpet", [0, 0.77, -0.205], [[0.155, 0], [0, 0.045]], { seg: 8, pitch: Math.PI / 2 - 0.14, tint: RED, dent: (u) => 1 + 0.16 * Math.abs(Math.sin(u * Math.PI * 2)) }); });
  lathe(g, "enamel", [0, 0.77, -0.205], [[0, -0.03], [0.2, -0.012], [0.15, 0.022]], { seg: 8, pitch: Math.PI / 2 - 0.14, tint: 0xd8a850, dent: (u) => 1 + 0.16 * Math.abs(Math.sin(u * Math.PI * 2)) }); lathe(g, "enamel", [0, 0.99, -0.24], [[0.045, 0], [0, 0.05]], { seg: 5, tint: 0xd8a850 });
});
/** People pushed them back as they left, so none of them stands quite where it did. */
export function seat(k: Kit, x: number, y: number, z: number, yaw: number) { const l = luck([x, y, z], 3), a = yaw + l(-0.3, 0.3); unseen(k, () => { for (const [h, d, high] of [[0.4, 0, 0.1], [0.56, -0.19, 0.4]] as const) k.box("wood", x + Math.sin(yaw) * d, y + h, z + Math.cos(yaw) * d, 0.42, high, d ? 0.05 : 0.42, { yaw, solid: false, bevel: 0, tint: 0xc07848 }); }); cast(k, chair, [{ p: [x + l(-0.06, 0.06), y, z + l(-0.06, 0.06)], yaw: a, only: "carpet", tint: faded(l) }]); if (l.one(9)) seen(k, (g) => (l.one(3) ? topper(g, [x, y + 0.51, z]) : programme(g, x, y + 0.5, z, a + 0.6, 0xf4ead4))); }

/** How high the stalls are at `z`: they rise away from the pit until they meet the walk round them. */
export const PIT = 5.6, REAR = 20, LOW = -1.3, rake = (z: number) => mix(LOW, 0, Math.min(1, Math.max(0, (z - PIT) / (REAR - PIT)))), BOWL = 9.3;
export function stalls(k: Kit) {
  prism(k, paint("carpet", 0xa44c56), "x", -BOWL, BOWL, [[PIT, LOW - 0.3], [PIT, LOW], [REAR, 0], [REAR, -0.3]]);
  // the walk under the boxes, level with the stage, and the low wall round the stalls
  for (const r of around([-X, X, 0, 27], [[-BOWL, BOWL, 0, REAR]])) k.slab("floorTile", r[0], r[1], -0.4, 0, r[2], r[3], { bevel: 0, tint: 0xf4dcc4 });
  for (const s of [-1, 1]) { instead(k, () => k.slab("limewash", Math.min(s * BOWL, s * (BOWL + 0.2)), Math.max(s * BOWL, s * (BOWL + 0.2)), -3.2, 0, 0, REAR, { bevel: 0, tint: WINE.tint }), (g) => { g.slab("limewash", s * (BOWL - 0.012), s * (BOWL + 0.2), -3.2, -0.02, 0, REAR, { bevel: 0, tint: WINE.tint }); lying(g, () => g.slab("wood", s * (BOWL - 0.03), s * (BOWL + 0.01), -0.07, 0.006, 1.2, REAR, { bevel: 0, tint: 0x8a4a38 })); });
    // its face stands proud of the floor's, or the two flicker
    for (const [a, b] of [[1.2, 9.2], [11, 16.4]] as const) { k.slab("paint", Math.min(s * BOWL, s * (BOWL + 0.18)), Math.max(s * BOWL, s * (BOWL + 0.18)), 0, 0.9, a, b, { tint: 0xa84048, bevel: 0.01 }); plush(k, () => k.slab("carpet", Math.min(s * (BOWL - 0.05), s * (BOWL + 0.23)), Math.max(s * (BOWL - 0.05), s * (BOWL + 0.23)), 0.88, 0.95, a, b, { tint: 0xb83a42, bevel: 0.02 })); }
    // steps down into them at the side
    const fall = -rake(10.1), x = s * (BOWL - 0.2); prism(k, BOARD, "z", 9.4, 10.8, [[x + s * 0.2, 0], [x + s * 0.2, -fall - 0.3], [x - s * 1.4, -fall - 0.3], [x - s * 1.4, -fall + 0.01]]); }
  for (let r = 0; r < 11; r++) { if (r === 5) continue; const z = 7.7 + r * 1.12, y = rake(z); for (const s of [-1, 1]) row(k, s * 4.05, y, z, 10, "ACDEFGHIKLM"[r]!); }
  for (const s of [-1, 1]) for (const z of [9, 13, 17]) k.slab("carpet", s * 0.95 - 0.02, s * 0.95 + 0.02, rake(z), rake(z) + 0.004, z, z + 0.1, { solid: false, bevel: 0, tint: GILT });
}
/** A tip-up seat, down and up, with the arm to its left. A brass number is screwed to the back for whoever sits behind. */
const [down, folded] = [false, true].map((up) => mould((g) => {
  const back: V2[] = [[-0.245, 0.36], [0.245, 0.36], [0.255, 0.78], [0.14, 0.89], [-0.14, 0.89], [-0.255, 0.78]], big = back.map(([a, b]): V2 => [a * 1.06, b + (b > 0.5 ? 0.025 : -0.05)]);
  // no face where two pieces meet
  plush(g, () => {
    pare(g, () => prism(g, paint("carpet", RED), "z", 0.19, 0.27, back, false), (_x, y, z) => z > 0.9 || y < -0.9); if (up) pare(g, () => g.box("carpet", 0, 0.4, 0.09, 0.45, 0.42, 0.09, { bevel: 0, tint: shade(RED, 0.94) }), (_x, _y, z) => Math.abs(z) > 0.9 && z > 0);
    else { const side: V2[] = [[0.2, 0.47], [-0.17, 0.475], [-0.235, 0.44], [-0.235, 0.375]]; bent(g, "carpet", [-0.23, 0.23].map((x) => side.map(([z, y]): V3 => [x, y, z])).reverse(), { tint: RED, soup: false, solid: false, crease: 0.5 }); for (const e of [-1, 1]) g.poly("carpet", (e < 0 ? [...side, [0.2, 0.36] as V2] : [...side, [0.2, 0.36] as V2].reverse()).map(([z, y]): V3 => [e * 0.23, y, z]), [e, 0, 0], (e < 0 ? [...side, [0.2, 0.36] as V2] : [...side, [0.2, 0.36] as V2].reverse()), shade(RED, 0.9), false); }
  });
  pare(g, () => prism(g, paint("enamel", 0x7a4030), "z", 0.26, 0.29, big, false), (_x, y, z) => z < -0.9 || y < -0.9); if (up) pare(g, () => g.box("enamel", 0, 0.41, 0.035, 0.45, 0.4, 0.02, { bevel: 0, tint: 0x7a4030 }), (_x, _y, z) => z > 0.9); g.poly("enamel", [[-0.035, 0.79, 0.292], [0.035, 0.79, 0.292], [0.035, 0.835, 0.292], [-0.035, 0.835, 0.292]], [0, 0, 1], [[0, 0], [0.07, 0], [0.07, 0.05], [0, 0.05]], GILT, false);
  pare(g, () => g.box("enamel", -0.28, -0.05, 0.12, 0.035, 0.6, 0.2, { bevel: 0, tint: 0x3a2c28 }), ends); pare(g, () => plush(g, () => g.box("carpet", -0.28, 0.56, 0.04, 0.06, 0.045, 0.4, { bevel: 0, tint: shade(RED, 0.8) })), under);
}));
/** The end of a row: a carved board, gilt round the edge. */
const cheek = mould((g) => { const o: V2[] = [[-0.17, -0.12], [0.32, -0.12], [0.33, 0.5], [0.26, 0.64], [-0.12, 0.64], [-0.21, 0.54]]; prism(g, paint("enamel", GILT), "x", -0.018, 0.018, o, false); prism(g, paint("enamel", 0x7a3a34), "x", -0.026, 0.026, o.map(([a, b]): V2 => [0.06 + (a - 0.06) * 0.88, 0.26 + (b - 0.26) * 0.92]), false); });
/** A row of tip-up seats facing the stage. */
function row(k: Kit, x: number, y: number, z: number, n: number, letter: string) {
  const W = 0.56, w = n * W, l = luck([x, y, z], 5), worn = faded(l, 0.08), at: [Copy[], Copy[]] = [[], []]; k.rand(); unseen(k, () => { k.box("cloth", x, y - 0.05, z, w, 0.5, 0.42, { bevel: 0, tint: RED }); k.box("cloth", x, y + 0.4, z + 0.25, w, 0.5, 0.1, { bevel: 0, tint: RED }); });
  for (let i = 0; i < n; i++) { const sx = x - w / 2 + W * (i + 0.5), up = k.rand() < 0.4, t = faded(l, 0.14); at[up ? 1 : 0].push({ p: [sx, y, z], only: "carpet", tint: [worn[0] * t[0], worn[1] * t[1], worn[2] * t[2]] }); if (l.one(17)) seen(k, (g) => forgot(g, [sx, y + (up ? 0.9 : 0.47), z + (up ? 0.24 : 0)], up)); }
  cast(k, down!, at[0]); cast(k, folded!, at[1]); cast(k, cheek, [-1, 1].map((e) => ({ p: [x + e * (w / 2 + 0.02), y, z] }))); const e = Math.sign(-x); seen(k, (g) => write(g, letter, [x + e * (w / 2 + 0.05), y + 0.36, z + 0.06], [0, 0, -e], [0, 1, 0], 0.15, GILT, { middle: true, s: "enamel" }));
}
/** What people leave on a seat, or over the back of one that has tipped up. */
function forgot(g: Kit, p: V3, over: boolean) {
  const l = luck(p, 8), c = l.pick([0x5a7098, 0x9a7050, 0x5a8068, 0xd8c8a8, 0x6a6a78]); if (over) { plush(g, () => bent(g, "carpet", [-0.2, -0.07, 0.07, 0.2].map((u, i): V3[] => [[p[0] + u * 1.15, p[1] - 0.42 - (i % 2) * 0.05, p[2] + 0.1], [p[0] + u, p[1] - 0.02, p[2] + 0.075], [p[0] + u * 0.95, p[1] + 0.03, p[2]], [p[0] + u, p[1] - 0.02, p[2] - 0.075], [p[0] + u * 1.1, p[1] - 0.3 - (i % 3) * 0.04, p[2] - 0.09]].reverse() as V3[]).reverse(), { soup: false, solid: false, tint: near(l, c) })); return; }
  const kind = l(); if (kind < 0.35) programme(g, p[0], p[1], p[2], l(0, 6), 0xf4ead4); else if (kind < 0.6) topper(g, p); else if (kind < 0.8) { for (const e of [-1, 1]) lathe(g, "paint", [p[0] + e * 0.03, p[1] + 0.025, p[2] - 0.05], [[0.022, 0], [0.026, 0.05], [0.018, 0.1]], { seg: 6, pitch: Math.PI / 2, tint: (_, j) => rgb(j === 1 ? 0xf4ead4 : GILT) }); } else { lathe(g, "paint", p, [[0.05, 0], [0.07, 0.17]], { seg: 4, yaw: l(0, 1), tint: (u) => rgb(Math.round(u * 4) % 2 ? 0xc83a34 : 0xf4ead4) }); lathe(g, "paint", [p[0], p[1] + 0.16, p[2]], [[0.068, 0], [0.05, 0.05], [0, 0.07]], { seg: 6, tint: 0xf8ecc0, dent: (u, j) => 0.85 + 0.3 * hash(u * 9, j) }); }
}

/** Where the chandelier hangs, and how wide the walk round it is. */
export const GEM = { y: 7.95, z: 11.6, r: 3.1 };
/** Three tons of glass on a chain. The hoop is a floor. */
export function chandelier(k: Kit) {
  const { y, z, r } = GEM, N = 24; place(k, { y, z }, () => {
    const P = (i: number, q: number, h: number): V3 => { const a = (i / N) * Math.PI * 2; return [Math.cos(a) * q, h, Math.sin(a) * q]; };
    for (let i = 0; i < N; i++) {
      block(k, paint("tread", 0xf4d8a0), [P(i, 0.45, -0.08), P(i, r, -0.08), P(i + 1, r, -0.08), P(i + 1, 0.45, -0.08)], 0.08); beam(k, gilt, P(i, r + 0.03, 0.06), P(i + 1, r + 0.03, 0.06), 0.09, 0.4); beam(k, gilt, P(i, r * 0.6, -0.17), P(i + 1, r * 0.6, -0.17), 0.06, 0.16);
      seen(k, (g) => {
        if (i % 2) { candle(g, P(i, r + 0.2, 0.06), 1.5); rod(g, "enamel", P(i, r, -0.16), P(i, r + 0.2, -0.02), 0.016, GILT); } else loose(g, "crystal", (g) => drop(g, P(i, r + 0.09, -0.14), 0.04, 0.24, 0xffffff, i));
        if (i % 3 === 0) { rod(g, "enamel", P(i, r - 0.05, 0), P(i, 0.4, 2.9), 0.022, GILT); for (let n = 1; n < 6; n++) loose(g, "crystal", (g) => drop(g, P(i, mix(r - 0.05, 0.4, n / 6), (n / 6) * 2.9 - 0.02), 0.035, 0.16, n % 2 ? 0xffffff : 0xfff0d0, n)); }
      });
    }
    // strings of cut glass under it, gathered to a point. The hoop is a floor and never moves, so these do the swaying for it, and the glass on them comes off
    const line = (i: number) => [P(i, r, -0.3), P(i, r * 0.72, -0.98), P(i, r * 0.36, -1.52), P(i, 0.06, -2.2)].slice(0, i % 2 ? 3 : 4), strings = Array.from({ length: N }, (_, i) => line(i));
    seen(k, (g) => {
      const on = hung(g, [0, LID - y, 0], () => { for (const s of strings) for (let n = 0; n + 1 < s.length; n++) rod(g, "enamel", s[n]!, s[n + 1]!, 0.006, 0xd8c890, 3); lathe(g, "enamel", [0, -2.5, 0], [[0, 0], [0.11, 0.07], [0.15, 0.18], [0.1, 0.29], [0, 0.34]], { seg: 9 }); }, { toll: "crystal", weight: 9, most: 0.026, dies: 0.16, twist: 1.6, mount: { at: [0, -0.35, 0], outline: [[r + 0.08, 0], [r + 0.08, 0.6], [0.42, 0.6], [0.42, 1.4], [0.14, 1.6], [0.14, 3]] } });
      strings.forEach((s, i) => { for (let n = 0; n + 1 < s.length; n++) { const a = s[n]!, b = s[n + 1]!, beads = n === 2 ? 2 : 3; for (let q = 0; q < beads; q++) { const t = (q + 0.6) / beads, big = q % 2 ? 0.026 : 0.036; loose(g, "crystal", (g) => drop(g, [mix(a[0], b[0], t), mix(a[1], b[1], t) + big, mix(a[2], b[2], t)], big, big * 3, [0xffffff, 0xfff0d0, 0xe4f0ff][(i + q + n) % 3]!, i + q), { hangs: on }); } } });
    });
    // the stem they all hang from, turned like a table leg, with a crown on top
    instead(k, () => { k.cyl("enamel", 0, -0.2, 0, 0.42, 0.42, 1.3, 18, { tint: GILT }); k.cyl("enamel", 0, 1.26, 0, 0.14, 0.1, 1.7, 12, { tint: GILT }); }, (g) => { lathe(g, "enamel", [0, 0, 0], [[0.2, -0.34], [0.42, -0.2], [0.42, 0.75], [0.36, 0.86], [0.42, 1], [0.26, 1.16], [0.13, 1.3], [0.12, 2.3], [0.2, 2.5], [0.12, 2.75], [0.45, 2.86], [0.42, 3], [0.05, 3.04]], { seg: 14, tint: (_, j) => rgb(j === 3 || j === 8 ? 0xb8863c : GILT) }); });
    k.cyl("rubber", 0, 3, 0, 0.05, 0.05, LID - y - 3, 8, { solid: false, tint: 0x888888 });
    // two hampers of spare candles: the only cover up here
    for (const a of [4, 16]) { const p = P(a, 1.9, 0); k.box("woodLight", p[0], 0, p[2], 0.95, 0.85, 0.6, { yaw: Math.PI / 2 - (a / N) * Math.PI * 2, tint: 0xd0a070 }); k.box("wood", p[0], 0.85, p[2], 1.02, 0.06, 0.66, { yaw: Math.PI / 2 - (a / N) * Math.PI * 2, tint: 0xd49c74 }); }
    for (let i = 0; i < 4; i++) { const p = P(i * 6 + 3, 2.6, 1.6); k.lamp(p, 0xffe4c0, 60, 20); const q = P(i * 6, 2.2, -2.6); k.lamp(q, 0xffe4c0, 40, 16); }
  });
}

/** The gilded frame round the stage with its curtains drawn back. `w` is half the opening. */
export const OPEN = 6.8, TALL = 8.5;
export function proscenium(k: Kit) {
  const f: Face = { k, side: "z+", at: 0.02 }; skin(k, paint("paint", 0xecd6b0), "x", -0.4, -X, X, 0, FLY, 0.8, [{ at: 0, w: OPEN * 2, lo: 0, hi: TALL }, ...[-13, 13].flatMap((at) => [{ at, w: 2, lo: 0, hi: 2.5 }, { at, w: 2, lo: T2, hi: T2 + 2.5 }])]);
  for (const x of [-13, 13]) for (const y of [0, T2]) doorway(k, "x", -0.8, 0, x, y, 1.96, 2.48, paint("wood", 0xc89068));
  for (const s of [-1, 1]) { on(f, "enamel", s * (OPEN + 0.3), 0, 0.05, 0.6, TALL + 0.3, 0.3, { tint: GILT, bevel: 0.05 }); on(f, "limewash", s * (OPEN + 0.85), 0, 0.02, 0.5, TALL + 0.6, 0.2, { tint: 0xfff0d0, bevel: 0.04 }); on(f, "enamel", s * (OPEN + 1.2), 0, 0.03, 0.18, TALL + 0.8, 0.24, { tint: GILT, bevel: 0.04 });
    // a plinth and a scrolled head to each pilaster, a strip of red let into it, and flowers up the strip
    seen(k, (g) => { const h: Face = { ...f, k: g }, x = s * (OPEN + 0.85); on(h, "limewash", x, 0, 0.06, 0.6, 0.5, 0.24, { tint: 0xf4dcb4 }); on(h, "enamel", x, 0.5, 0.06, 0.62, 0.07, 0.27, { tint: GILT }); on(h, "enamel", x, 0.72, 0.125, 0.32, TALL - 0.92, 0.012, { tint: GILT }); on(h, "rosePlaster", x, 0.75, 0.13, 0.25, TALL - 0.98, 0.014, { tint: 0x9a3c42 }); for (let i = 0; i < 9; i++) flower(g, [x, 1.2 + i * 0.87, 0.155], i % 2 ? 0.1 : 0.13); for (const e of [-1, 1]) lathe(g, "enamel", [x + e * 0.24, TALL + 0.24, 0.02], [[0.17, 0], [0.17, 0.2], [0.1, 0.22], [0.08, 0.18], [0, 0.2]], { seg: 10, pitch: Math.PI / 2, tint: GILT }); on(h, "enamel", x, TALL + 0.36, 0.07, 0.66, 0.1, 0.28, { tint: GILT }); }); }
  seen(k, (g) => { for (let i = 0; i < 34; i++) g.box("limewash", (i - 16.5) * 0.46, TALL + 0.93, 0.17, 0.2, 0.12, 0.1, { bevel: 0, tint: 0xf4dcb4 }); for (let i = 0; i < 15; i++) if (Math.abs(i - 7) > 1) flower(g, [(i - 7) * 0.95, TALL + 0.25, 0.225], 0.12); });
  on(f, "enamel", 0, TALL, 0.05, OPEN * 2 + 1.2, 0.5, 0.32, { tint: GILT, bevel: 0.05 }); on(f, "limewash", 0, TALL + 0.5, 0.02, OPEN * 2 + 2.6, 0.55, 0.2, { tint: 0xfff0d0, bevel: 0.04 }); on(f, "enamel", 0, TALL + 1.05, 0.05, OPEN * 2 + 2.9, 0.18, 0.36, { tint: GILT, bevel: 0.04 });
  // a shield over the middle
  k.cyl("enamel", 0, TALL + 0.7, 0.05, 1.05, 1.05, 0.16, 24, { pitch: Math.PI / 2, solid: false, tint: GILT }); k.cyl("paint", 0, TALL + 0.7, 0.18, 0.85, 0.85, 0.08, 24, { pitch: Math.PI / 2, solid: false, tint: 0x2f4a78 }); for (const [r, y] of [[0.45, 0], [0.3, 0.1]] as const) k.cyl(r > 0.4 ? "enamel" : "paint", r > 0.4 ? 0 : 0.16, TALL + 0.7 + y, 0.25 + (r < 0.4 ? 0.02 : 0), r, r, 0.03, 20, { pitch: Math.PI / 2, solid: false, tint: r > 0.4 ? 0xf0d890 : 0x2f4a78 });
  // curtains: heavy pleats at the sides with gold at the hem, a swagged border over the top. The deck behind sees the back of them
  // The velvet is held at both edges and stirs in between
  const velvet = (g: Kit, P: V3[][], tint: (i: number, j: number) => V3, free: (p: V3) => number) => billows(g, () => bent(g, "cloth", P, { soup: false, solid: false, crease: 0.2, tint }), free), held = (x: number, a: number, b: number, by: number) => smooth(0, by, x - a) * smooth(0, by, b - x), red = rgb(shade(RED, 0.62)), gold = rgb(shade(GILT, 0.85));
  seen(k, (g) => {
    for (const s of [-1, 1]) {
      const n = 32, a = s < 0 ? -OPEN - 0.3 : OPEN - 1.78, b = s < 0 ? -OPEN + 1.78 : OPEN + 0.3, pleat = (i: number) => Math.sin(i * 1.571 + Math.sin(i * 0.7) * 0.5), hang = (rows: readonly number[], z: (h: number) => number, deep: number, free: (p: V3) => number) => velvet(g, Array.from({ length: n + 1 }, (_, i) => rows.map((h): V3 => [mix(a, b, i / n), h, z(h) + pleat(i) * deep * mix(1, 0.64, h / TALL)])), (i, j) => { const w = 0.72 + 0.4 * pleat(i), c = rows[j]! < 0.2 ? gold : red; return [c[0] * w, c[1] * w, c[2] * w]; }, free);
      hang([0.02, 0.2, 0.22, 0.9, 1.7, 2.6, 3.6, 5, 6.6, TALL - 0.1], (h) => -0.8 - 0.15 * smooth(4.5, 7, h), 0.11, ([x, y]) => 0.85 * held(x, a, b, 0.7) * smooth(0, 1.8, TALL - 0.1 - y) * mix(0.3, 1, smooth(0, 0.9, y)));
      // the lining, which never stirs. Whatever blows the velvet about, nobody behind it shows
      hang([0.02, 0.2, 0.22, TALL - 0.1], () => -1.06, 0.04, () => 0);
    }
    for (let i = 0; i < 5; i++) { const w = (OPEN * 2) / 5, a = -OPEN + w * i, n = 10, m = 5, P = Array.from({ length: n + 1 }, (_, u) => { const t = u / n, sag = 4 * t * (1 - t); return Array.from({ length: m + 1 }, (_, v): V3 => { const d = 1 - v / m; return [a + w * t, TALL + 0.1 - d * (0.72 + 0.62 * sag), -0.8 + 0.07 * Math.sin(d * 13 + 1) * (0.3 + 0.7 * sag) + 0.05 * sag]; }); });
      const free = ([x, y]: V3) => 0.5 * held(x, a, a + w, w / 2) * Math.max(0, TALL + 0.1 - y); velvet(g, P, (_, j) => { const q = 0.85 + 0.25 * Math.sin((1 - j / m) * 13 + 1); return [red[0] * q, red[1] * q, red[2] * q]; }, free); velvet(g, P.map((c, u) => { const e = c[0]!; return [[e[0], e[1] - 0.15 - (u % 2) * 0.03, e[2] + 0.01], [e[0], e[1] + 0.03, e[2] + 0.014]] as V3[]; }), (i, j) => { const q = j ? 1 : 0.55 + 0.3 * (i % 2); return [gold[0] * q, gold[1] * q, gold[2] * q]; }, free); }
    for (let i = 1; i < 5; i++) { const x = -OPEN + ((OPEN * 2) / 5) * i; tassel(g, [x, TALL - 0.42, -0.72], 1.5); lathe(g, "enamel", [x, TALL - 0.45, -0.72], [[0, 0], [0.07, 0.05], [0.05, 0.12], [0, 0.16]], { seg: 7, tint: GILT }); }
  });
  for (const s of [-1, 1]) unseen(k, () => k.slab("cloth", Math.min(s * OPEN, s * (OPEN - 1.75)), Math.max(s * OPEN, s * (OPEN - 1.75)), 0, TALL, -1.1, -0.85, { bevel: 0 }));
}
/** A gilt flower, or near enough from the stalls. 40 triangles. */
const flower = (g: Kit, p: V3, r: number) => lathe(g, "enamel", p, [[r, 0], [r * 0.62, r * 0.3], [r * 0.3, r * 0.12], [0, r * 0.4]], { seg: 8, pitch: Math.PI / 2, tint: GILT, dent: (u, j) => (j ? 1 : Math.round(u * 8) % 2 ? 0.72 : 1.1) });
