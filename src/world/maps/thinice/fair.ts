import type { Kit } from "../../kit";
import { paint, prism, type V2, type V3 } from "../../parts/forms";
import { blend, aglow, lathe, type Luck, luck, lump, near, pare, seen, under, uneven } from "../../parts/hand";
import { clamp, limb, mix, noise, placed, rgb, skin } from "../../parts/mesh";
import { fringe, sheet } from "./snow";
import { slat } from "./lean";

/*
 * What stands on the ice, seen from close to. All of it is only drawn: feet, bullets and the bake still get what was there before.
 */
const TAU = Math.PI * 2, bare = { solid: false, bevel: 0 } as const, show = { solid: false, soup: false } as const;
/** A flat polygon facing up or, with `side`, that way, with the scan laid on by the compass. */
const flat = (g: Kit, s: Parameters<Kit["poly"]>[0], pts: V3[], n: V3, tint: number) => g.poly(s, pts, n, pts.map((p): V2 => (Math.abs(n[1]) > 0.7 ? [p[0], p[2]] : Math.abs(n[0]) > 0.7 ? [p[2], p[1]] : [p[0], p[1]])), tint, false, false);

/** Where somebody went through: how far out the ice broke, all the way round. */
const HOLE = Array.from({ length: 13 }, (_, i): V2 => { const a = (i / 13) * TAU, r = 0.86 + 0.2 * noise(i * 0.9, 4) + (i % 3 ? 0 : 0.08); return [Math.cos(a) * r, Math.sin(a) * r]; });
/** The ice from bank to bank, with a hole in it at each of `holes`. */
export function ice(g: Kit, X: number, Z: number, y: number, holes: readonly V2[], tint: number) {
  const up: V3 = [0, 1, 0], quad = (x0: number, x1: number, z0: number, z1: number) => { if (x1 - x0 > 0.001 && z1 - z0 > 0.001) flat(g, "packIce", [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], up, tint); }, R = 1.4, sorted = [...holes].sort((a, b) => a[1] - b[1]); let z = -Z;
  for (const [hx, hz] of sorted) {
    quad(-X, X, z, hz - R); quad(-X, hx - R, hz - R, hz + R); quad(hx + R, X, hz - R, hz + R); z = hz + R; const turn = hz < 0 ? -1 : 1;
    // from the square round it in to the broken edge
    const rim = HOLE.map(([u, v]): V2 => [hx + u * turn, hz + v * turn]), edge = rim.map(([u, v]): V2 => { const a = u - hx, b = v - hz, m = Math.max(Math.abs(a), Math.abs(b)); return [hx + (a / m) * R, hz + (b / m) * R]; });
    for (let i = 0; i < rim.length; i++) { const j = (i + 1) % rim.length, [a, b, c, d] = [rim[i]!, rim[j]!, edge[j]!, edge[i]!], pts: V3[] = [[a[0], y, a[1]], [b[0], y, b[1]]], C = [hx, hz], corner = Math.abs(Math.abs(c[0] - C[0]!) - Math.abs(d[0] - C[0]!)) > 0.001 && Math.abs(Math.abs(c[1] - C[1]!) - Math.abs(d[1] - C[1]!)) > 0.001; pts.push([c[0], y, c[1]]); if (corner) pts.push([hx + Math.sign(c[0] + d[0] - 2 * hx) * R, y, hz + Math.sign(c[1] + d[1] - 2 * hz) * R]); pts.push([d[0], y, d[1]]); flat(g, "packIce", pts, up, tint); }
    // how thick it is, and the water under it
    for (let i = 0; i < rim.length; i++) { const a = rim[i]!, b = rim[(i + 1) % rim.length]!, L = Math.hypot(b[0] - a[0], b[1] - a[1]); g.poly("packIce", [[a[0], y - 0.1, a[1]], [b[0], y - 0.1, b[1]], [b[0], y, b[1]], [a[0], y, a[1]]], [-(b[1] - a[1]) / L, 0, (b[0] - a[0]) / L], [[0, 0], [L, 0], [L, 0.1], [0, 0.1]], 0xbfe6f4, false, false); }
    { const round = [...rim].reverse(); flat(g, "water", [[hx, hz] as V2, ...round, round[0]!].map(([u, v]): V3 => [u, y - 0.075, v]), up, 0x3c6878); }
  }
  quad(-X, X, z, Z);
}
/** What lies round the hole: pieces tipped up on the edge, some afloat, and slush that froze again. */
export function shards(g: Kit, x: number, y: number, z: number) {
  const l = luck([x, y, z], 66), hx = x, hz = z;
  const piece = (cx: number, cz: number, r: number, lean: number, low: number) => { const n = l.pick([4, 5, 5]), a0 = l(0, TAU), away = Math.atan2(cz - hz, cx - hx), ring = Array.from({ length: n }, (_, i): V2 => { const a = a0 + ((i + l(-0.28, 0.28)) / n) * TAU, q = r * l(0.7, 1.15); return [Math.cos(a) * q, Math.sin(a) * q]; }), at = ([u, v]: V2, up: number): V3 => { const d = u * Math.cos(away) + v * Math.sin(away); return [cx + u - up * lean * Math.cos(away), low + up + (d + r) * lean, cz + v - up * lean * Math.sin(away)]; }, top = [...ring].reverse().map((p) => at(p, 0.075)), N = Math.hypot(lean, 1); flat(g, "packIce", top, [(-lean * Math.cos(away)) / N, 1 / N, (-lean * Math.sin(away)) / N], near(l, 0xeefaff, 0.05)); for (let i = 0; i < n; i++) { const p = ring[i]!, q = ring[(i + 1) % n]!, L = Math.hypot(q[0] - p[0], q[1] - p[1]); g.poly("packIce", [at(q, 0), at(p, 0), at(p, 0.075), at(q, 0.075)], [(q[1] - p[1]) / L, 0, -(q[0] - p[0]) / L], [[0, 0], [L, 0], [L, 0.1], [0, 0.1]], 0xa8dcf0, false, false); } };
  for (let i = 0; i < 8; i++) { const a = i * 0.79 + l(-0.2, 0.2); piece(x + Math.cos(a) * 1.16, z + Math.sin(a) * 1.16, l(0.16, 0.34), l(0.06, 0.42), y - 0.012); } for (let i = 0; i < 3; i++) { const a = i * 2.2 + 0.7; piece(x + Math.cos(a) * 0.45, z + Math.sin(a) * 0.42, l(0.12, 0.2), 0.03, y - 0.1); }
  const s = l(0, 90), P = Array.from({ length: 15 }, (_, i) => { const a = ((i % 14) / 14) * TAU, w = 0.8 + 0.4 * noise(Math.cos(a) * 2 + s, Math.sin(a) * 2); return [1.06, 1.24, 1.75].map((r, j): V3 => [x + Math.cos(a) * (j ? r * w + 0.12 : r), y + [0.004, 0.018, 0.005][j]!, z + Math.sin(a) * (j ? r * w + 0.12 : r)]); }); sheet(g, P.map((r) => r.slice(0, 2))); fringe(g, P.map((r) => r[1]!), P.map((r) => r[2]!), s);
}
/** A line cut by a blade: thin, bowed, and running out to nothing. */
export function cut(g: Kit, y: number, at: (t: number) => V2, n: number, wide: number, ok: (x: number, z: number) => boolean) {
  const P = Array.from({ length: n + 1 }, (_, i) => at(i / n)); for (let i = 0; i < n; i++) { const a = P[i]!, b = P[i + 1]!; if (!ok(...a) || !ok(...b)) continue; const p = P[Math.max(0, i - 1)]!, q = P[Math.min(n, i + 2)]!, side = (u: V2, v: V2, w: number): V2 => { const L = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1; return [((v[1] - u[1]) / L) * w, (-(v[0] - u[0]) / L) * w]; }, w = (t: number) => (wide / 2) * Math.min(1, Math.sin(Math.PI * clamp(t, 0.02, 0.98)) * 1.8), s = side(p, b, w(i / n)), e = side(a, q, w((i + 1) / n)); const pts: V3[] = [[a[0] - s[0], y, a[1] - s[1]], [b[0] - e[0], y, b[1] - e[1]], [b[0] + e[0], y, b[1] + e[1]], [a[0] + s[0], y, a[1] + s[1]]]; const up = (pts[1]![2] - pts[0]![2]) * (pts[2]![0] - pts[0]![0]) - (pts[1]![0] - pts[0]![0]) * (pts[2]![2] - pts[0]![2]) > 0; flat(g, "snow", up ? pts : pts.reverse(), [0, 1, 0], 0xffffff); }
}
/** Someone going along on skates: long strokes out to one side and then the other. */
export function strides(g: Kit, l: Luck, y: number, from: V2, dir: number, n: number, ok: (x: number, z: number) => boolean) {
  let [x, z] = from; for (let i = 0; i < n; i++) { const e = i % 2 ? 1 : -1, L = l(1.5, 2.3), a = dir + e * 0.13, bow = e * L * 0.09, x0 = x, z0 = z, c = Math.cos(a), s = Math.sin(a); cut(g, y, (t) => { const o = bow * (t * t) * 1.4, d = t * L; return [x0 + c * d - s * o, z0 + s * d + c * o]; }, 4, 0.026, ok); x += Math.cos(dir) * L * 0.86; z += Math.sin(dir) * L * 0.86; dir += l(-0.1, 0.1); }
}

/** A fire on the ice in a ring of stones: split logs leaning together, charred where it has got at them, tongues of flame and a pot over it. */
export function fire(g: Kit, p: V3) {
  const l = luck(p, 67), [x, y, z] = p;
  for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU + l(-0.06, 0.06), r = l(0.5, 0.56), k = l(0.78, 1.2); lump(g, "greyRock", [x + Math.cos(a) * r, y - 0.01, z + Math.sin(a) * r], [0.105 * k, 0.12 * k, 0.15 * k], (u, j) => { const f = l(0.92, 1.05) * (j ? 1 : 0.55) * (Math.abs(u - 0.5) < 0.3 ? 1 : 0.8); return rgb(0xb8b0a4, f); }, { seg: 7, rows: 2, yaw: -a + l(-0.4, 0.4), dent: uneven(l, 0.14) }); }
  // ash, and wet ice where it has melted
  g.cyl("rubber", x, y - 0.045, z, 0.44, 0.4, 0.05, 11, { ...bare, tint: 0x6a625c });
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + l(-0.2, 0.2), c = Math.cos(a), s = Math.sin(a), A: V3 = [x + c * 0.4, y + 0.02, z + s * 0.4], B: V3 = [x - c * 0.05 - s * 0.05, y + l(0.22, 0.3), z - s * 0.05 + c * 0.05], hex = rgb(0xa88868); limb(g, "bark", [A, [mix(A[0], B[0], 0.45), mix(A[1], B[1], 0.45), mix(A[2], B[2], 0.45)], B], (t) => 0.052 - 0.014 * t, 6, { ...show, cap: true, tint: (_i, j) => hex.map((v) => v * [1, 0.35, 0.1][Math.min(2, j)]!) as V3 }); }
  for (let i = 0; i < 6; i++) { const a = i * 2.4 + 0.3, r = i ? 0.12 : 0, h = (i ? l(0.34, 0.52) : 0.72), w = i ? 0.075 : 0.125, lean = l(-0.12, 0.12); aglow(g, () => lathe(g, i % 3 ? "lampAmber" : "lampWarm", [x + Math.cos(a) * r, y + 0.03, z + Math.sin(a) * r], [[w * 0.5, 0], [w, h * 0.25], [w * 0.62, h * 0.6], [0, h]], { seg: 6, yaw: a, pitch: lean, roll: l(-0.12, 0.12), dent: (u, j) => 1 + 0.25 * Math.sin(u * TAU * 2 + j) })); }
  // embers under the logs
  for (let i = 0; i < 5; i++) { const a = i * 1.3 + 0.5, r = l(0.18, 0.34); lump(g, "lampAmber", [x + Math.cos(a) * r, y + 0.006, z + Math.sin(a) * r], [0.03, 0.02, 0.04], 0xffffff, { seg: 5, rows: 1, yaw: a }); }
}

/** A clinker-built rowing boat, bow at +z: lapped strakes outside and in, a stem, a transom, thwarts and ribs. `over` for one turned up to keep the snow out: then you see her bottom, and her keel. */
export function rowboat(g: Kit, p: V3, yaw: number, tint: number, over = false) {
  placed(g, p, yaw, () => {
    const l = luck([0, 0, 0], 68), N = 9, M = 5, Z = Array.from({ length: N + 1 }, (_, i) => mix(-1.7, 1.78, i / N)), half = (z: number) => (z < -0.3 ? mix(0.5, 0.69, Math.sin(((z + 1.7) / 1.4) * (Math.PI / 2))) : 0.69 * Math.sqrt(Math.max(0, 1 - ((z + 0.3) / 2.1) ** 2.4)) + 0.012), rim = (z: number) => 0.41 + 0.06 * Math.max(0, z / 1.8) ** 2 * 3, keel = (z: number) => -0.2 + (z > 1 ? ((z - 1) / 0.78) ** 2 * 0.3 : 0) + (z < -1.2 ? (-1.2 - z) * 0.1 : 0);
    // from the keel round to the rim, a step out at the top of every strake
    const at = (z: number, v: number, off = 0): V3 => { const a = v * (Math.PI / 2), w = half(z) - off; return [Math.max(0.004, w * Math.sin(a) ** 0.72), mix(keel(z) + off, rim(z), 1 - Math.cos(a) ** 1.35), z]; };
    for (const e of [-1, 1]) for (let j = 0; j < M; j++) {
      const lo = Z.map((z): V3 => { const q = at(z, j / M, 0); return [e * (q[0] + (z < 1.6 ? 0.013 : 0.002)), q[1] - 0.006, z]; }), hi = Z.map((z): V3 => { const q = at(z, (j + 1) / M, 0); return [e * q[0], q[1], z]; }), hex = near(l, tint, 0.07), grid = lo.map((q, i) => [q, hi[i]!]), uv = (i: number, k: number): V2 => [Z[i]! + j * 0.9 + (e > 0 ? 0 : 1.3), k * 0.15 + j * 0.16];
      skin(g, "woodLight", grid, { ...show, crease: 0.2, flip: e > 0, tint: hex, uv }); if (!over) skin(g, "woodLight", Z.map((z) => [at(z, j / M, 0.02), at(z, (j + 1) / M, 0.02)].map(([a, b, c]): V3 => [e * a, b, c])), { ...show, crease: 0.2, flip: e < 0, tint: near(l, 0xc8a47c, 0.06), uv });
    }
    const ring = Array.from({ length: 5 }, (_, j) => at(-1.7, j / 4)), back = [...ring.map(([a, b]): V3 => [-a, b, -1.7]).reverse(), ...ring.slice(1).map(([a, b]): V3 => [a, b, -1.7])]; flat(g, "woodLight", back.reverse(), [0, 0, -1], tint); if (!over) flat(g, "woodLight", back.reverse().map(([a, b, c]): V3 => [a * 0.96, b, c + 0.03]), [0, 0, 1], 0xc8a47c);
    limb(g, "wood", [[0, keel(-1.72) - 0.03, -1.72], [0, -0.235, -1], [0, -0.235, 0.9], [0, keel(1.4) - 0.03, 1.42], [0, keel(1.74), 1.79], [0, rim(1.78) + 0.07, 1.86]], () => 0.032, 4, { ...show, cap: true, tint: 0x9a7450 });
    for (const e of [-1, 1]) limb(g, "wood", Z.map((z): V3 => [e * (half(z) + 0.004), rim(z) + 0.004, z]), () => 0.026, 5, { ...show, cap: true, tint: 0xe0c8a0 });
    if (over) return;
    for (const z of [-1.15, -0.1, 0.85]) { const w = half(z) * 2 - 0.06; slat(g, "wood", 0, 0.2, z, w, 0.035, 0.24, { tint: 0xd8b890 }, (nx) => Math.abs(nx) > 0.9); } pare(g, () => { for (const q of [-0.18, 0, 0.18]) g.box("wood", q, -0.125, -0.2, 0.16, 0.022, 2.2, { ...bare, tint: near(l, 0xb09070, 0.08) }); }, under);
    for (const e of [-1, 1]) { const A: V3 = [e * 0.22, 0.262, 1.1], B: V3 = [e * 0.3, 0.27, -1.0]; limb(g, "wood", [A, B], () => 0.022, 6, { ...show, cap: true, tint: 0xd8c098 }); g.box("wood", B[0], 0.26, B[2] - 0.28, 0.13, 0.02, 0.6, { ...bare, yaw: 0, tint: 0xe8d8b0 }); }
  }, over ? { roll: Math.PI } : {});
  // the snow that has settled along her bottom
  if (over) placed(g, p, yaw, () => {
    const w = (z: number) => 0.3 + 0.22 * noise(z * 1.6 + p[0], 3), on = (z: number, u: number, up: number): V3 => { const H = 0.69 * Math.min(1, 0.8 + 0.25 * Math.sin(((z + 1.7) / 2.6) * Math.PI)), x = u * w(z), v = Math.asin(Math.min(1, (Math.abs(x) / H) ** (1 / 0.72))); return [x, mix(0.2, -0.41, 1 - Math.cos(v) ** 1.35) + up, z]; }, Z = Array.from({ length: 9 }, (_, i) => -1.35 + i * 0.28);
    sheet(g, Z.map((z) => [-0.85, -0.55, -0.25, 0.25, 0.55, 0.85].map((u) => on(z, u, Math.abs(u) > 0.8 ? 0.015 : 0.055)))); for (const e of [-1, 1]) fringe(g, Z.map((z) => on(z, e * 0.85, 0.015)), Z.map((z) => on(z, e * 1.35, 0.02)), e); for (const i of [0, 8]) { const U = [-0.85, 0, 0.85]; fringe(g, U.map((u) => on(Z[i]!, u, u ? 0.015 : 0.055)), U.map((u) => on(Z[i]! + (i ? 0.22 : -0.22), u, 0.03)), i); }
  });
}
/** What the canal boat in the ice never had: a stern, doors to her cabin, curtains, and somebody at home. */
export function lived(g: Kit, p: V3, L: number, tint: number, trim: number) {
  placed(g, p, 0, () => {
    const l = luck([0, 1, 0], 69), z0 = -L + 1.7, z1 = L - 3, T = 1.75, X = 0.91, lean = 0.1, face = (y: number) => X - (lean * (y - 0.2)) / (T - 0.2);
    // round the stern, from side to side
    const N = 12, rib = (z: number, b: number, h: number, d: number) => Array.from({ length: N + 1 }, (_, i): V3 => { const a = (i / N) * Math.PI, c = Math.cos(a); return [Math.sign(c) * Math.abs(c) ** 0.55 * b, h - (h + d) * Math.sin(a) ** 0.75, z]; }), R = [rib(-L - 0.5, 0.06, 0.67, -0.62), rib(-L - 0.46, 0.34, 0.66, -0.3), rib(-L - 0.3, 0.6, 0.64, 0.1), rib(-L, 0.752, 0.62, 0.352)]; skin(g, "shipPaint", Array.from({ length: N + 1 }, (_, i) => R.map((r) => r[i]!)), { ...show, flip: true, crease: 0.4, sharp: true, tint: (i) => rgb(i < 1 || i > N - 1 ? 0xa83a30 : 0x2a2c2e) });
    flat(g, "wood", [...R.map((r): V3 => [r[N]![0], 0.655, r[N]![2]]), ...[...R].reverse().map((r): V3 => [r[0]![0], 0.655, r[0]![2]])], [0, 1, 0], 0xa88a68);
    // two leaves of a door at each end of the cabin, with castles nobody has ever seen painted on them
    for (const [z, e] of [[z0, -1], [z1, 1]] as const) { const o = z + e * 0.012, box = (x: number, y: number, w: number, h: number, hex: number, t = 0.02, s: "paint" | "wood" | "zinc" = "paint") => g.box(s, x, y, o + (e * t) / 2, w, h, t, { ...bare, tint: hex }); box(0, 0.24, 0.98, 1.34, trim, 0.012); for (const q of [-1, 1]) { box(q * 0.235, 0.28, 0.44, 1.26, q > 0 ? 0x9a3a32 : 0x963630, 0.03); box(q * 0.235, 0.36, 0.32, 0.46, 0xe8dcc0, 0.036); box(q * 0.235, 0.94, 0.32, 0.5, 0xe8dcc0, 0.036); box(q * 0.235, 0.36, 0.32, 0.18, 0x4a7a5a, 0.04); box(q * 0.235, 0.94, 0.32, 0.2, 0x4a7a5a, 0.04); box(q * 0.235, 0.54, 0.09, 0.16, 0xb85a40, 0.041); box(q * 0.235 + 0.03, 1.14, 0.1, 0.17, 0xd8a040, 0.041); box(q * 0.44, 0.42, 0.03, 0.12, 0xc8a040, 0.045, "zinc"); box(q * 0.44, 1.26, 0.03, 0.12, 0xc8a040, 0.045, "zinc"); } box(0.05, 0.84, 0.02, 0.1, 0xd8b050, 0.06, "zinc"); }
    // lit windows with a curtain to each side
    const n = 4, d = (z1 - z0) / n; for (const e of [-1, 1]) for (let i = 0; i < n; i++) { const m = z0 + (i + 0.5) * d, q = (a: number, b: number, y0: number, y1: number, s: "winWarm" | "cloth" | "paint", hex: number, up: number) => { const f = (y: number) => e * (face(y) + 0.012 + up); const pts: V3[] = [[f(y0), y0, a], [f(y0), y0, b], [f(y1), y1, b], [f(y1), y1, a]]; flat(g, s, e > 0 ? pts.reverse() : pts, [e, 0, 0], hex); }; q(m - 0.37, m + 0.37, 1.05, 1.45, "winWarm", 0xc8a080, 0.013); const c = near(l, i % 2 ? 0xd8a090 : 0xe8dcc0, 0.06); for (const w of [-1, 1]) for (let j = 0; j < 3; j++) { const a = m + w * (0.37 - j * 0.055), b = m + w * (0.37 - (j + 1) * 0.055 - (j === 2 ? l(0, 0.05) : 0)); q(Math.min(a, b), Math.max(a, b), 1.05, 1.45, "cloth", j === 1 ? blend(c, 0, 0.2) : c, 0.015); } q(m - 0.012, m + 0.012, 1.05, 1.45, "paint", 0xf0e8d0, 0.017); q(m - 0.37, m + 0.37, 1.3, 1.32, "paint", 0xf0e8d0, 0.018); }
  });
}
/** A stone kerb up the open side of a stair, for its rail to stand in. `a` is the foot and `b` the top. */
export const kerb = (k: Kit, x: number, a: V2, b: V2, tint: number, wide = 0.16) => seen(k, (g) => prism(g, paint("blocks", tint), "x", x - wide / 2, x + wide / 2, [[a[0], a[1] - 0.02], [b[0], b[1] - 0.3], [b[0], b[1] + 0.235], [a[0], a[1] + 0.235]], false));
