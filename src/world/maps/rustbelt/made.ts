/**
 * What the mill's things look like from a metre away. All of it is only drawn: the plain shapes that stop feet and bullets stay as they were, and so do the kit's dice.
 * Rounds lie just inside the flat sides they stand for, so bullet holes still show.
 */
import { linear, vertex, type Kit } from "../../kit";
import { surfaceOf, type SurfaceId } from "../../surfaces";
import { shade } from "../../steelwork";
import { block, FOOT, stamp, stand, TOP } from "./copies";
import { instead, luck, lump, seen, stain, turned, type Luck, type Turn } from "../../parts/hand";
import { add, batch, cross, frame, hash, limb, mix, noise, rgb, skin, smooth, sub, unit, type V2, type V3 } from "../../parts/mesh";
import { write } from "../../parts/odds";
import { within } from "../../parts/round";

const TAU = Math.PI * 2, UP: V3 = [0, 1, 0], DARK = 0x24282c, STEEL = 0x66727a, times = (c: V3, f: number): V3 => [c[0] * f, c[1] * f, c[2] * f];
const SHOW = { solid: false, soup: false } as const;

// ---------------------------------------------------------------- shapes
interface Spin { tint?: number | ((a: number, j: number) => V3); crease?: number; /** each face keeps one colour */ sharp?: boolean; uv?: (i: number, j: number) => V2 }
/** Turned on a lathe with its texture at its real size. `line` is the outline as [radius, height], up the outside and inward over the top. `put` stands it where it goes. */
export function spin(g: Kit, s: SurfaceId, put: Turn, line: readonly V2[], seg: number, o: Spin = {}) {
  // `put` only ever turns, moves and stretches, so its four corners say all there is to know, and the way each strip faces needs working out once
  const b = batch(g, s), tile = surfaceOf(s).tile, O = put([0, 0, 0]), X = sub(put([1, 0, 0]), O), Y = sub(put([0, 1, 0]), O), Z = sub(put([0, 0, 1]), O), CX = cross(Y, Z), CY = cross(Z, X), CZ = cross(X, Y), m = line.length, crease = o.crease ?? 0.5, plain = typeof o.tint === "function" ? null : rgb(o.tint ?? 0xffffff);
  const faces = Array.from({ length: m - 1 }, (_, j): V2 => { const r = line[j + 1]![0] - line[j]![0], h = line[j + 1]![1] - line[j]![1], l = Math.hypot(r, h); return l < 1e-7 ? [0, 0] : [h / l, -r / l]; }), meet = (j: number, k: number): V2 => { const f = faces[j]!, q = faces[k]; return q && f[0] * q[0] + f[1] * q[1] > crease ? [f[0] + q[0], f[1] + q[1]] : f; };
  const wide = 2 * Math.sin(Math.PI / seg) * Math.max(line[0]![0], line[m >> 1]![0], line[m - 1]![0]) * Math.hypot(...X), round = Array.from({ length: seg + 1 }, (_, i): V2 => { const a = (-(i % seg) / seg) * TAU; return [Math.cos(a), Math.sin(a)]; }); let long = 0;
  for (let j = 0; j < m - 1; j++) {
    const lo = line[j]!, hi = line[j + 1]!, base = b.pos.length / 3, next = long + Math.hypot(hi[0] - lo[0], hi[1] - lo[1]) * Math.hypot(...Y), ends = [[lo, meet(j, j - 1), long, j], [hi, meet(j, j + 1), next, j + 1]] as const; long = next; if (!faces[j]![0] && !faces[j]![1]) continue;
    for (let i = 0; i <= seg; i++) for (const [[r, h], [out, up], v, c] of ends) {
      const [p, q] = round[i]!, x = p * r, z = q * r, nx = p * out, nz = q * out, n0 = nx * CX[0] + up * CY[0] + nz * CZ[0], n1 = nx * CX[1] + up * CY[1] + nz * CZ[1], n2 = nx * CX[2] + up * CY[2] + nz * CZ[2], l = Math.sqrt(n0 * n0 + n1 * n1 + n2 * n2) || 1, t = o.uv?.(i, c);
      vertex(b, O[0] + x * X[0] + h * Y[0] + z * Z[0], O[1] + x * X[1] + h * Y[1] + z * Z[1], O[2] + x * X[2] + h * Y[2] + z * Z[2], n0 / l, n1 / l, n2 / l, (t ? t[0] : i * wide) / tile, (t ? t[1] : v) / tile, plain ?? (o.tint as (a: number, j: number) => V3)((i % seg) / seg, o.sharp ? j : c));
    }
    for (let i = 0; i < seg; i++) { const q = base + i * 2; if (lo[0] > 1e-6) b.idx.push(q, q + 2, q + 3); if (hi[0] > 1e-6) b.idx.push(q, q + 3, q + 1); }
  }
}
/** A flat round, looking up out of `f`. */
function disc(g: Kit, s: SurfaceId, f: { put: Turn; way: Turn }, r: number, h: number, seg: number, tint = 0xffffff) { const p = Array.from({ length: seg }, (_, i): V3 => { const a = (-i / seg) * TAU; return [Math.cos(a) * r, h, Math.sin(a) * r]; }); g.poly(s, p.map(f.put), f.way(UP), p.map((q) => [q[0], -q[2]]), tint, false, false); }
/** A flat piece through these corners, seen from the side they run counter-clockwise on. */
function sheet(g: Kit, s: SurfaceId, p: V3[], tint: number) {
  const [ax, ay, az] = p[0]!, [bx, by, bz] = p[1]!, [cx, cy, cz] = p[2]!; let ex = bx - ax, ey = by - ay, ez = bz - az, nx = ey * (cz - az) - ez * (cy - ay), ny = ez * (cx - ax) - ex * (cz - az), nz = ex * (cy - ay) - ey * (cx - ax), l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; nx /= l; ny /= l; nz /= l; l = Math.sqrt(ex * ex + ey * ey + ez * ez) || 1; ex /= l; ey /= l; ez /= l;
  const vx = ny * ez - nz * ey, vy = nz * ex - nx * ez, vz = nx * ey - ny * ex, b = batch(g, s), tile = surfaceOf(s).tile, c = linear(tint), q = b.pos.length / 3;
  for (const [x, y, z] of p) { const u = x - ax, v = y - ay, w = z - az; vertex(b, x, y, z, nx, ny, nz, (u * ex + v * ey + w * ez + ax) / tile, (u * vx + v * vy + w * vz + ay) / tile, c); }
  for (let i = 1; i < p.length - 1; i++) b.idx.push(q, q + i, q + i + 1);
}
/** Four long sides of a bar from `a` to `b` and no ends, for bars that run into something: eight triangles. `u` and `v` are the ways across it, and the ranges how far it reaches along them. */
function bar(g: Kit, s: SurfaceId, a: V3, b: V3, u: V3, v: V3, [u0, u1]: V2, [v0, v1]: V2, tint: number) { const at = (q: V3, x: number, y: number) => add(add(q, u, x), v, y), c = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]] as const, d = unit(sub(b, a)), hand = Math.sign(cross(u, v)[0] * d[0] + cross(u, v)[1] * d[1] + cross(u, v)[2] * d[2]) || 1; for (let i = 0; i < 4; i++) { const p = c[i]!, q = c[(i + 1) % 4]!, f = [at(a, ...p), at(a, ...q), at(b, ...q), at(b, ...p)]; sheet(g, s, hand > 0 ? f : f.reverse(), tint); } }
/** Rolled steel between two points: a web with a flange at each edge. `u` is the way the web runs. */
export function girder(g: Kit, a: V3, b: V3, u: V3, wide: number, deep: number, tint = STEEL) { const d = unit(sub(b, a)), v = unit(cross(d, u)), t = 0.035; bar(g, "paint", a, b, u, v, [-wide / 2 + t, wide / 2 - t], [-t / 2, t / 2], shade(tint, 0.82)); for (const e of [-1, 1]) bar(g, "paint", a, b, u, v, [Math.min(e * (wide / 2 - t), (e * wide) / 2), Math.max(e * (wide / 2 - t), (e * wide) / 2)], [-deep / 2, deep / 2], tint); }
/** The plate a post stands on, and what holds it down. */
export function base(g: Kit, at: V3, yaw: number, w: number, d: number, tint = STEEL) { stamp(g, `base ${w} ${d} ${tint}`, at, yaw, (g) => { block(g, "rust", 0, 0, 0, w, 0.03, d, 0xb09488, FOOT); for (const i of [-1, 1]) for (const j of [-1, 1]) block(g, "paint", i * (w / 2 - 0.06), 0.03, j * (d / 2 - 0.06), 0.05, 0.035, 0.05, shade(tint, 0.6), FOOT, 0.5); }); }
/** An upright of rolled steel in place of a square post. */
export function post(k: Kit, x: number, y: number, z: number, w: number, h: number, d: number, o: { yaw?: number; tint?: number; plate?: number } = {}) {
  stand(k, "post", [x, y, z], () => k.box("enamel", x, y, z, w, h, d, { yaw: o.yaw, tint: o.tint ?? 0x5f6b70, bevel: 0.02 }), (g) => { const f = turned([x, y, z], o.yaw).way, p = o.plate ?? 0; girder(g, [x, y + p, z], [x, y + h, z], f([1, 0, 0]), w - 0.01, d - 0.01, o.tint); if (o.plate !== undefined) base(g, [x, y + p, z], o.yaw ?? 0, w + 0.2, d + 0.2, o.tint); });
}
/** A bar of wood with its grain running along it. */
export function timber(g: Kit, x: number, y: number, z: number, long: number, h: number, d: number, axis: "x" | "z", tint: number) {
  const P = (a: number, b: number, c: number): V3 => (axis === "x" ? [x + a, y + b, z + c] : [x + c, y + b, z + a]), L = long / 2, D = d / 2, face = (p: V3[], uv: V2[]) => { const n = unit(cross(sub(p[1]!, p[0]!), sub(p[2]!, p[0]!))), mid = p.reduce((q, c) => add(q, c, 0.25), [0, 0, 0] as V3), out = sub(mid, [x, y + h / 2, z]), turn = n[0] * out[0] + n[1] * out[1] + n[2] * out[2] < 0; g.poly("wood", turn ? [...p].reverse() : p, turn ? times(n, -1) : n, turn ? [...uv].reverse() : uv, tint, false, false); };
  const s = hash(x, z) * 3; for (const e of [-1, 1]) { const b = e < 0 ? 0 : h; face([P(-L, b, -D), P(L, b, -D), P(L, b, D), P(-L, b, D)], [[s, 0], [s, long], [s + d, long], [s + d, 0]]); face([P(-L, 0, e * D), P(L, 0, e * D), P(L, h, e * D), P(-L, h, e * D)], [[s, 0], [s, long], [s + h, long], [s + h, 0]]); face([P(e * L, 0, -D), P(e * L, 0, D), P(e * L, h, D), P(e * L, h, -D)], [[s, 0], [s + d, 0], [s + d, h * 0.3], [s, h * 0.3]]); }
}

// ---------------------------------------------------------------- hot iron
/** Molten iron with a skin on it. The more it has cooled, the more is skin. */
export function melt(g: Kit, l: Luck, [x, y, z]: V3, r: number, cold = 0.5) {
  disc(g, "lampAmber", turned([x, y, z]), r, 0, 20); const at = (a: number, q: number): V3 => [x + Math.cos(a) * q * r, y + 0.012, z + Math.sin(a) * q * r], crust = (p: V3[], tint: number) => g.poly("rubble", p, UP, p.map((c): V2 => [c[0], -c[2]]), tint, false, false), tone = () => l.pick([0x40302c, 0x503830, 0x342826, 0x5a3c30]);
  // frozen to the edge all the way round, here a hand wide and there reaching far in, with a few cracks through it
  const n = 26, o = l(0, 90), inner = (i: number) => 1 - (0.1 + (0.18 + cold * 0.75) * noise(Math.cos((i / n) * TAU) * 2.2 + o, Math.sin((i / n) * TAU) * 2.2 + o) + 0.08 * hash(i % n, o)); let shell = tone();
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU, b = ((i + 1) / n) * TAU, crack = l.one(5) ? 0.012 : 0; if (crack) shell = tone(); crust([at(b, 1), at(a + crack, 1), at(a + crack, inner(i)), at(b, inner(i + 1))], shell); }
  for (let i = 0, n = Math.round(3 + cold * 8); i < n; i++) { const a = i * 2.4 + l(0, 0.8), q = l(0.05, 0.62), c = at(a, q), e = r * l(0.07, 0.2), t = l(0, 6), m = l.pick([5, 6]); crust(Array.from({ length: m }, (_, j): V3 => { const b = t - (j / m) * TAU, o = e * l(0.7, 1.2); return [c[0] + Math.cos(b) * o * 1.4, c[1] + 0.002 + i * 0.0004, c[2] + Math.sin(b) * o]; }), tone()); }
}
/** Iron running in a channel through the sand from `a` to `b`, `w` wide. `open` leaves gaps in a bank where another channel joins: which side, and from where to where along it. */
export function runner(g: Kit, a: V2, b: V2, w: number, open: readonly (readonly [side: -1 | 1, from: number, to: number])[] = []) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), d: V2 = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], P = (t: number, o: number, y: number): V3 => [a[0] + d[0] * t - d[1] * o, y, a[1] + d[1] * t + d[0] * o], l = luck([a[0], 0, a[1]], 3), sand = rgb(0x7a6658), n = Math.ceil(L / 0.6);
  sheet(g, "lampAmber", [P(0, w / 2 + 0.04, 0.03), P(L, w / 2 + 0.04, 0.03), P(L, -w / 2 - 0.04, 0.03), P(0, -w / 2 - 0.04, 0.03)], 0xffffff);
  for (const e of [-1, 1] as const) { const ts = Array.from({ length: n + 1 }, (_, i) => (i / n) * L), tall = ts.map(() => l(0.08, 0.15)), wide = ts.map(() => l(-0.04, 0.05)), gone = (t: number) => open.some(([s, p, q]) => s === e && t > p && t < q); skin(g, "soil", ts.map((t, i) => { const c = [P(t, e * (w / 2 + wide[i]! * 0.5), 0.02), P(t, e * (w / 2 + 0.07), tall[i]! * 0.9), P(t, e * (w / 2 + 0.2 + wide[i]!), tall[i]!), P(t, e * (w / 2 + 0.42 + wide[i]! * 2), 0.004)]; return c; }), { ...SHOW, flip: e > 0, crease: 0.2, tint: (i, j) => times(sand, [0.35, 0.7, 1, 0.8][j]! * (0.85 + 0.3 * hash(i, j))), skip: (i) => gone((ts[i]! + ts[i + 1]!) / 2) }); }
  for (let t = 0.2; t < L - 0.2; ) { const e = l.pick([-1, 1]), h = l.one(5) ? l(0.22, 0.34) : l(0.06, 0.18), o = e * w * l(0.18, 0.55), q = w * l(0.08, 0.24), m = 7, a = l(0, 6); t += h; sheet(g, "rubble", Array.from({ length: m }, (_, i) => { const b = a - (i / m) * TAU, f = l(0.7, 1.15); return P(t + Math.cos(b) * h * f, o + Math.sin(b) * q * f, 0.042); }), l.pick([0x4a342c, 0x5a3c30, 0x3a2c28])); t += h + l(0, 0.3); }
}
/** Where it comes out: a collar of clay, the hole, and the stream. `s` is which way it faces along z. */
export function taphole(g: Kit, s: number, z: number) {
  const f = turned([0, 0.8, s * z], 0, (s * Math.PI) / 2), l = luck([0, 1, s * z]); spin(g, "soil", f.put, [[0.72, -0.02], [0.66, 0.1], [0.42, 0.17], [0.24, 0.26], [0.17, 0.22], [0.15, 0.06]], 16, { crease: 0, tint: (_a, j) => times(rgb(0xa08470), [0.55, 0.9, 1, 0.6, 0.3, 0.6][j]! * l(0.85, 1.1)) }); disc(g, "lampAmber", f, 0.16, 0.07, 12);
  limb(g, "lampAmber", [[0, 0.76, s * (z + 0.08)], [0, 0.72, s * (z + 0.32)], [0, 0.5, s * (z + 0.5)], [0, 0.02, s * (z + 0.62)]], (t) => 0.1 - t * 0.03, 7, { ...SHOW, crease: -1 });
}
/** A pig of iron the way it leaves the sand: narrower on top. Ten triangles. */
export function ingot(g: Kit, x: number, y: number, z: number, w: number, h: number, d: number, tint: number) { const q = Math.min(w, d) * 0.14, lo = [[-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]] as const, A = lo.map(([a, b]): V3 => [x + a, y, z + b]), B = lo.map(([a, b]): V3 => [x + a - Math.sign(a) * q, y + h, z + b - Math.sign(b) * q]); sheet(g, "rust", B, tint); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; sheet(g, "rust", [A[i]!, A[j]!, B[j]!, B[i]!], shade(tint, 0.85)); } }

/** The pot itself, standing at 0 with its middle at `put`'s, as wide as the plain one inside it. */
export function pot(k: Kit, at: V3, yaw: number, o: { full?: boolean; stand?: boolean }) {
  const l = luck(at), f = turned(at, yaw), no = l.pick(["2", "4", "7", "9"]); stamp(k, `pot ${!!o.full} ${o.stand}`, at, yaw, (g) => potted(g, o), l(0.92, 1.1));
  if (o.stand !== false) seen(k, (g) => { for (const e of [-1, 1]) write(g, no, f.put([e * 1.2, 0.3, 0]), f.way([0, 0, -e]), UP, 0.4, 0xd8cdb8, { middle: true, l }); });
}
function potted(g: Kit, o: { full?: boolean; stand?: boolean }) {
  const at: V3 = [0, 0, 0], yaw = 0, l = luck([3, 0, 1]);
  const f = turned(at, yaw), R = (h: number) => within(1.05 + 0.175 * h, 20), rim: V2[] = [], tone: number[] = [], line = (r: number, h: number, t: number) => { rim.push([r, h]); tone.push(t); }, iron = rgb(0xc8a090), hoop = 0.42; line(0, 0.01, 0.4); line(R(0) - 0.05, 0.01, 0.55); line(R(0.06), 0.06, 0.8); for (const h of [0.5, 1.3]) { line(R(h), h, hoop); line(R(h) + 0.06, h + 0.005, hoop); line(R(h) + 0.06, h + 0.135, hoop); line(R(h + 0.14), h + 0.14, h > 1 ? 0.95 : 0.88); } line(R(1.98), 1.98, 0.5); line(1.47, 2, 0.5); line(1.47, 2.11, 0.62); line(1.27, 2.11, 0.34); line(1.2, 1.86, 0.3);
  const s = l(0, 9); spin(g, "rust", f.put, rim, 24, { sharp: true, tint: (a, j) => times(iron, tone[j]! * (0.82 + 0.3 * noise(a * 9 + s, j))) });
  if (o.full) melt(g, l, add(at, [0, 1.98, 0]), 1.25, 0.5); else { spin(g, "rubble", f.put, [[1.24, 1.98], [0.8, 1.86], [0, 1.8]], 14, { tint: 0x4a3c38, uv: (i, j) => { const r = [1.24, 0.8, 0][j]!, a = (-i / 14) * TAU; return [Math.cos(a) * r, Math.sin(a) * r]; } }); }
  // the lip it pours from, the ears it hangs by, and a number so nobody fills the wrong one
  const box = (s2: SurfaceId, p: V3, w: number, h: number, d: number, tint: number, pitch = 0) => block(g, s2, ...f.put(p), w, h, d, tint, 0, yaw, pitch); for (const e of [-1, 1]) box("rust", [e * 0.2, 2.04, 1.52], 0.06, 0.16, 0.42, 0x6a5048, -0.25); box("rust", [0, 2.0, 1.52], 0.4, 0.05, 0.42, 0x7a5c50, -0.25);
  for (const e of [-1, 1]) { spin(g, "paint", turned(f.put([e * 1.18, 1.15, 0]), yaw, 0, (-e * Math.PI) / 2).put, [[0.3, 0], [0.3, 0.07], [0.165, 0.08], [0.16, 0.44], [0.21, 0.45], [0.21, 0.56], [0, 0.565]], 12, { tint: DARK }); }
  if (o.stand === false) return;
  // two channel frames with a saddle for the ears
  for (const e of [-1, 1]) { const y = -0.45, t = 0x59646a; box("paint", [e * 1.185, y, 0], 0.025, 1.38, 1.88, t); for (const q of [-1, 1]) { box("paint", [e * 1.0, y, q * 0.925], 0.38, 1.38, 0.035, t); box("paint", [e * 1.21, y + 0.05, q * 0.42], 0.05, 1.28, 0.03, shade(t, 0.8)); box("paint", [e * 1.24, y + 1.36, q * 0.235], 0.24, 0.28, 0.1, shade(t, 0.75)); } box("rust", [e * 1.0, y, 0], 0.46, 0.035, 1.98, 0x8a7068); box("paint", [e * 1.24, y + 1.3, 0], 0.24, 0.17, 0.6, shade(t, 0.7)); }
}

// ---------------------------------------------------------------- steel to sell
/** A coil of plate lying on its side, from `a` along +x for `long`, held with straps and kept from rolling with wedges. `sides` is how many the plain one has. */
export function coil(k: Kit, a: V3, r: number, long: number, sides: number, was: () => void) {
  stand(k, "coil", a, was, (g) => {
    const f = turned(a, 0, 0, -Math.PI / 2), l = luck(a), R = within(r, sides), eye = R * 0.33, lay = l(0, 9), c = rgb(l.pick([0x9aa2a8, 0x8e979c, 0xa39c94])), seg = 30, old = rgb(0x8a5236), tone = (u: number, j: number): V3 => { const w = smooth(0.52, 0.8, noise(u * 7 + lay, j * 1.7 + lay)) * (j === 0 || j === 3 ? 0.8 : 0.45), q = 0.86 + 0.2 * noise(u * 4 + lay, 5); return [0, 1, 2].map((i) => mix(c[i]! * q, old[i]!, w)) as V3; };
    spin(g, "paint", f.put, [[R, 0], [R, long * 0.12], [R, long * 0.86], [R, long]], seg, { tint: tone });
    // the edges of all those turns, one inside another
    for (const e of [0, 1]) { const h = e * long, ring: V2[] = [[R, h], [R * 0.72, h - (e * 2 - 1) * l(0.004, 0.02)], [eye, h]], v = [0, 1.1, 2.9]; spin(g, "zinc", f.put, e ? ring : [...ring].reverse(), seg, { crease: 0.9, tint: (u, j) => { const q = e ? j : 2 - j, t = 0.5 + 0.34 * noise(u * 5 + lay, q + e * 3) - (q === 2 ? 0.14 : 0); return [t * 0.98, t * 0.93, t * 0.88]; }, uv: (i, j) => [v[e ? j : 2 - j]!, (i / seg) * 3.2] }); const deep = h - (e * 2 - 1) * 0.42; spin(g, "paint", f.put, e ? [[eye, h], [eye, deep]] : [[eye, deep], [eye, h]], 14, { tint: (_u, j) => times(c, j === (e ? 0 : 1) ? 0.4 : 0.06) }); disc(g, "rubber", e ? turned(f.put([0, deep, 0]), 0, 0, -Math.PI / 2) : turned(f.put([0, deep, 0]), 0, 0, Math.PI / 2), eye, 0, 14, 0x101010); }
    for (const t of [0.24, 0.7]) spin(g, "paint", f.put, [[R + 0.006, long * t], [R + 0.006, long * t + 0.05]], seg, { tint: 0x2c3034 }); g.box("paint", ...f.put([R + 0.01, long * 0.24 + 0.025, 0]), 0.07, 0.03, 0.1, { bevel: 0, tint: 0x3c4246 });
    for (const x of [0.2, 0.78]) for (const e of [-1, 1]) { const y = a[1] - r, X = a[0] + long * x, z0 = a[2] + e * 0.3, z1 = a[2] + e * 0.68, W = 0.11, A = (q: number, z: number, h: number): V3 => [X + q * W, y + h, z]; const top = [A(-1, z0, 0.03), A(1, z0, 0.03), A(1, z1, 0.24), A(-1, z1, 0.24)], back = [A(-1, z1, 0), A(1, z1, 0), A(1, z1, 0.24), A(-1, z1, 0.24)]; sheet(g, "wood", e > 0 ? top.reverse() : top, 0x9a7a58); sheet(g, "wood", e > 0 ? back : back.reverse(), 0x8a6a4c); for (const q of [-1, 1]) { const t = [A(q, z0, 0), A(q, z1, 0), A(q, z1, 0.24)]; sheet(g, "wood", q * e > 0 ? t.reverse() : t, 0x7a5c42); } }
  });
}
/** A pipe lying along z that you can look into. */
export function pipe(k: Kit, x: number, y: number, z0: number, z1: number, r: number, sides: number, was: () => void) {
  const t = luck([x, y, z0])(0.82, 1.15); instead(k, was, (g) => stamp(g, `pipe ${r} ${z1 - z0}`, [x, y, z0], 0, (g) => {
    const f = turned([0, 0, 0], 0, Math.PI / 2), L = z1 - z0, R = within(r, sides), q = R - 0.045, l = luck([x, y, z0]), c = rgb(l.pick([0xd0b0a0, 0xc09c8c, 0xd8b498])), s = l(0, 9); spin(g, "rust", f.put, [[R, 0], [R, L / 2], [R, L]], 18, { tint: (u, j) => times(c, 0.75 + 0.45 * noise(u * 5 + s, j * 2)) });
    for (const e of [0, 1]) { const h = e * L, i = h + (e ? -0.7 : 0.7), end = (o: V2[]) => (e ? o : o.reverse()); spin(g, "paint", f.put, end([[R, h], [q, h]]), 18, { tint: 0x9a7e6e }); spin(g, "rust", f.put, end([[q, h], [q, h + (e ? -0.2 : 0.2)], [q, i]]), 18, { tint: (_u, j) => times(c, [0.4, 0.18, 0.03][e ? j : 2 - j]!) }); disc(g, "rubber", turned(f.put([0, i, 0]), 0, e ? Math.PI / 2 : -Math.PI / 2), q, 0, 12, 0x0c0c0c); }
  }, t));
}
/** Wheels off a wagon, stood in two rows against each other where the plain block is: `n` of them from `x0`, each facing z. */
export function wheels(g: Kit, x0: number, x1: number, z: number, n: number) {
  const l = luck([x0, 0, z]); for (let i = 0; i < n; i++) { const e = i % 2 ? 1 : -1, r = l(0.44, 0.47), x = mix(x0 + r, x1 - r, i / (n - 1)), f = turned([x, r, z + e * 0.13], 0, (e * Math.PI) / 2 - e * 0.06, 0), t = l(0.8, 1.1), rust = rgb(0xb08a78), dull = rgb(0x8a8a88); spin(g, "rust", f.put, [[0, -0.13], [0.09, -0.13], [0.13, -0.09], [r - 0.11, -0.06], [r - 0.09, -0.08], [r, -0.08], [r, -0.05], [r - 0.04, -0.045], [r - 0.045, 0.06], [r - 0.11, 0.06], [r - 0.13, 0.015], [0.17, 0], [0.13, 0.09], [0.085, 0.09]], 18, { crease: 0.6, sharp: true, tint: (_a, j) => times(j === 5 || j === 7 ? dull : rust, t * (j === 11 || j === 10 || j === 3 ? 0.55 : 0.9)) }); spin(g, "paint", f.put, [[0.085, 0.06], [0.08, 0.2], [0, 0.2]], 10, { tint: 0x6a6460 }); }
}

// ---------------------------------------------------------------- the ore yard
/** Tipped ore: gullies, a rounded top, and a foot that peters out. It keeps under the plain cone, and `was` is that cone and its stones. */
export function mound(k: Kit, s: SurfaceId, x: number, z: number, r: number, h: number, tint: number, was: () => void) {
  stand(k, "mound", [x, 0, z], was, (g) => {
    const l = luck([x, 0, z]), o = l(0, 90), M = 24, rings = [0, 0.13, 0.27, 0.43, 0.6, 0.78, 0.95, 1.16], c = rgb(tint), high = (t: number) => (t < 0.12 ? h - 0.12 : t < 0.42 ? mix(h - 0.12, h * 0.62 - 0.11, (t - 0.12) / 0.3) : mix(h * 0.62 - 0.1, -0.1, (t - 0.42) / 0.58));
    const P = Array.from({ length: M }, (_, i) => { const a = (-i / M) * TAU, u = Math.cos(a), v = Math.sin(a), lobe = 0.9 + 0.2 * noise(u * 1.9 + o, v * 1.9 + o); return rings.map((t, j): V3 => { const q = t * r * (j > 5 ? lobe : 1), n = noise(u * t * 5 + o, v * t * 5 + o + j * 0.4), gully = noise(i * 0.55 + o, t * 1.2) * smooth(0.1, 0.5, t); return [x + u * q, j === 7 ? -0.02 : Math.max(high(t) - 0.02 - (0.1 * n + 0.13 * gully) * h * 0.55, j === 6 ? 0.05 + 0.1 * n : 0), z + v * q]; }).reverse(); });
    skin(g, s, P, { ...SHOW, closed: true, crease: -0.2, uv: (i, j) => { const p = P[i % M]![j]!; return [p[0], p[2] + p[1] * 0.5]; }, tint: (i, j) => { const p = P[i]![j]!; return times(c, 0.74 + 0.34 * noise(p[0] * 1.3 + o, p[2] * 1.3) + (0.18 * p[1]) / h - (j === 0 ? 0.12 : 0)); } });
    for (let i = 0; i < 15; i++) { const a = l(0, TAU), q = r * l(0.9, 1.25), e = l(0.05, 0.12) + (l.one(6) ? 0.1 : 0), t = l(0.7, 1.15); lump(g, s, [x + Math.cos(a) * q, 0, z + Math.sin(a) * q], [e * l(1, 1.6), e, e * l(0.9, 1.3)], (u, j) => times(c, t * (0.75 + 0.35 * hash(u * 5, j + i))), { seg: 5, rows: 2, yaw: l(0, 6), dent: (u, j) => 0.75 + 0.45 * hash(u * 9 + i, j) }); }
  });
}
/** Ground that has had something on it: the same earth, darker toward the middle, so there's no edge to see. A few stones lie across it. `y` is how high it lies, and `s` and `round` are the ground it's on. */
export function spill(g: Kit, s: SurfaceId, x: number, y: number, z: number, r: number, round: number, i: number) {
  const o = hash(x, z) * 90, n = 14, b = batch(g, s), tile = surfaceOf(s).tile, base = b.pos.length / 3, c = rgb(round), deep = 0.5 + 0.2 * hash(i, 5), warm = 0.08 * hash(i, 6), at = (p: number, q: number, f: number) => vertex(b, p, y, q, 0, 1, 0, p / tile, q / tile, [c[0] * f * (1 + (1 - f) * warm * 2), c[1] * f, c[2] * f * (1 - (1 - f) * warm * 4)]);
  at(x, z, deep); for (let j = 0; j < n; j++) { const a = (-j / n) * TAU, u = Math.cos(a), v = Math.sin(a), q = r * (0.55 + 0.45 * noise(u * 1.6 + o, v * 1.6 + o)); at(x + u * q, z + v * q, 1); at(x + u * q * 0.5, z + v * q * 0.5, deep + 0.22 * hash(j, o)); }
  for (let j = 0; j < n; j++) { const p = base + 1 + j * 2, q = base + 1 + ((j + 1) % n) * 2; b.idx.push(p, q, q + 1, p, q + 1, p + 1, p + 1, q + 1, base); }
  for (let j = 0; j < 3; j++) { const a = hash(j, o) * TAU, q = r * (0.35 + 0.4 * hash(j, o + 1)), e = 0.03 + 0.05 * hash(j, o + 2); stamp(g, `stone ${j}`, [x + Math.cos(a) * q, y - 0.01, z + Math.sin(a) * q], a * 3, (g) => pebble(g, j), 0.75 + 0.4 * e * 10); }
}
/** A broken stone about a hand long, with flat faces. Thirteen triangles. */
function pebble(g: Kit, i: number) { const N = 5, e = [0.04, 0.06, 0.085][i % 3]!, ring = (r: number, h: number, t: number) => Array.from({ length: N }, (_, j): V3 => { const a = (-j / N) * TAU - t, q = e * r * (0.75 + 0.5 * hash(j + t * 9, i)); return [Math.cos(a) * q * 1.4, h * e * (h ? 0.8 + 0.5 * hash(j, i + 7) : 1), Math.sin(a) * q]; }), A = ring(1, 0, 0), B = ring(0.6, 0.72, 0.4); for (let j = 0; j < N; j++) { const m = (j + 1) % N; sheet(g, "concrete", [A[j]!, A[m]!, B[m]!, B[j]!], shade(0xa89c90, 0.75 + 0.35 * hash(j, i))); } sheet(g, "concrete", B, 0xb8aca0); }
/** A square of newer tar with the seam poured round it. */
export function mended(g: Kit, x: number, z: number, w: number, d: number, tint: number) { const y = 0.016, q = (a: number, b: number, c: number, e: number, h: number, t: number) => sheet(g, "tarmac", [[x + a, h, z + e], [x + b, h, z + e], [x + b, h, z + c], [x + a, h, z + c]], t); q(-w, w, -d, d, y, tint); for (const e of [-1, 1]) { q(e * w - 0.05, e * w + 0.05, -d - 0.05, d + 0.05, y + 0.003, 0x3c3836); q(-w, w, e * d - 0.05, e * d + 0.05, y + 0.003, 0x3c3836); } }

// ---------------------------------------------------------------- things with doors
export interface Box { w: number; h: number; d: number; yaw?: number; tint: number; /** a chest with a lid, ribs and a hasp; otherwise it has doors */ kind?: "chest" | "doors" }
/** A steel cabinet or chest where the plain block is, with its long sides worked on. */
export function cabinet(k: Kit, at: V3, o: Box) { stamp(k, `cabinet ${o.w} ${o.h} ${o.d} ${o.tint} ${o.kind}`, at, o.yaw ?? 0, (g) => cased(g, [0, 0, 0], { ...o, yaw: 0 }), luck(at)(0.9, 1.08)); }
function cased(g: Kit, at: V3, o: Box) {
  const l = luck(at), yaw = o.yaw ?? 0, swap = o.w > o.d, f = turned(at, yaw + (swap ? Math.PI / 2 : 0)), W = (swap ? o.d : o.w) - 0.03, L = (swap ? o.w : o.d) - 0.03, H = o.h, turn = yaw + (swap ? Math.PI / 2 : 0), s = l(0, 50);
  const box = (m: SurfaceId, x: number, y: number, z: number, w: number, h: number, d: number, tint: number) => block(g, m, ...f.put([x, y, z]), w, h, d, tint, FOOT, turn), plate = (e: number, z0: number, z1: number, y0: number, y1: number, out: number, tint: number, m: SurfaceId = "paint") => { const x = e * (W / 2 + out), p: V3[] = [[x, y0, e > 0 ? z1 : z0], [x, y0, e > 0 ? z0 : z1], [x, y1, e > 0 ? z0 : z1], [x, y1, e > 0 ? z1 : z0]]; sheet(g, m, p.map(f.put), tint); };
  stain(g, () => {
    box("rubber", 0, 0, 0, W - 0.08, 0.09, L - 0.08, 0x606060); box("paint", 0, 0.08, 0, W, H - 0.13, L, o.tint); box("paint", 0, H - 0.06, 0, W + 0.05, 0.055, L + 0.05, shade(o.tint, 0.86));
    for (const e of [-1, 1]) {
      if (o.kind === "chest") { for (const q of [-0.42, 0, 0.42]) box("paint", e * (W / 2 + 0.012), 0.1, q * L, 0.03, H - 0.18, 0.05, shade(o.tint, 0.8)); box("rust", e * (W / 2 + 0.02), H - 0.24, 0.12 * L, 0.03, 0.2, 0.07, 0x8a7a70); box("rubber", e * (W / 2 + 0.045), H - 0.27, 0.12 * L, 0.03, 0.06, 0.055, 0xb0a070); continue; }
      const n = L > 1 ? 2 : 1, wide = (L - 0.1) / n; for (let i = 0; i < n; i++) { const z = -L / 2 + 0.05 + wide * (i + 0.5), q = wide / 2 - 0.012, y0 = 0.14, y1 = H - 0.13, hand = n === 2 ? (i ? -1 : 1) : 1; plate(e, z - q - 0.012, z + q + 0.012, y0 - 0.012, y1 + 0.012, 0.004, shade(o.tint, 0.32)); plate(e, z - q, z + q, y0, y1, 0.012, shade(o.tint, l(0.96, 1.1))); for (let j = 0; j < 4; j++) plate(e, z - q * 0.55, z + q * 0.55, y1 - 0.1 - j * 0.045, y1 - 0.08 - j * 0.045, 0.016, 0x16181a); box("paint", e * (W / 2 + 0.03), (y0 + y1) / 2 - 0.07, z + hand * q * 0.78, 0.045, 0.15, 0.03, 0x2c2e30); for (const y of [y0 + 0.08, y1 - 0.14]) box("paint", e * (W / 2 + 0.014), y, z - hand * q * 0.97, 0.022, 0.09, 0.03, shade(o.tint, 0.6)); }
      const z = -L / 2 + 0.05 + wide * (n - 0.5), m = H * 0.45, r = 0.075, x = e * (W / 2 + 0.018), tri = [[-r, 0], [r, 0], [0, r * 1.75]].map(([a, b]): V3 => f.put([x, m + b!, z - e * a!])); sheet(g, "paint", tri, 0xe0b030); plate(e, z - 0.008, z + 0.008, m + 0.035, m + 0.09, 0.021, 0x1c1a18);
    }
    // the ends: a vent and a maker's plate, or a handle to lift it by
    for (const e of [-1, 1]) { const z = e * (L / 2 + 0.008); if (o.kind === "chest") { box("paint", 0, H * 0.52, z + e * 0.02, 0.26, 0.05, 0.05, 0x2c2e30); continue; } box("paint", 0, 0.13, z, W - 0.08, H - 0.25, 0.012, shade(o.tint, 1.06)); for (let j = 0; j < 4; j++) box("paint", 0, H - 0.3 - j * 0.05, z + e * 0.006, W * 0.5, 0.022, 0.006, 0x16181a); box("paint", 0, H * 0.4, z + e * 0.006, W * 0.3, 0.07, 0.006, 0xc0b494); }
  }, (p) => { const y = (p[1] - at[1]) / H, t = Math.max(0, noise(p[0] * 2.1 + s, p[2] * 2.1 + y * 3) - 0.5) * (1.3 - y); return [1 - 0.25 * t, 1 - 0.7 * t, 1 - 0.95 * t]; });
}

export const cabWords = (g: Kit, [x, y, z]: V3, d: number) => write(g, "NO 1", [x, y + 0.5, z + d / 2], [1, 0, 0], UP, 0.24, 0x3a2420, { middle: true });
/** Where the crane's driver sits: windows all round, a roof, and a door at the back. */
export function cab(g: Kit, [x, y, z]: V3, w: number, h: number, d: number) {
  const W = w - 0.02, D = d - 0.02, paint = 0xb8a878, dark = 0x3a3c3c, b = (m: SurfaceId, X: number, Y: number, Z: number, a: number, c: number, e: number, tint: number) => block(g, m, x + X, y + Y, z + Z, a, c, e, tint); b("paint", 0, 0, 0, W + 0.02, 0.09, D + 0.02, dark); b("paint", 0, 0.09, 0, W, 0.68, D, paint); b("pane", 0, 0.76, 0, W - 0.07, h - 0.95, D - 0.07, 0xffffff); b("paint", 0, h - 0.2, 0, W + 0.14, 0.05, D + 0.14, shade(paint, 0.7)); b("paint", 0, h - 0.16, 0, W - 0.02, 0.15, D - 0.02, paint);
  for (const e of [-1, 1]) for (const f of [-1, 1]) b("paint", e * (W / 2 - 0.035), 0.76, f * (D / 2 - 0.035), 0.07, h - 0.95, 0.07, paint); for (const f of [-1, 1]) { for (const X of [-0.27, 0.27]) b("paint", X, 0.76, f * (D / 2 - 0.02), 0.035, h - 0.95, 0.04, shade(paint, 0.85)); b("paint", 0, 0.76, f * (D / 2 + 0.005), W + 0.02, 0.04, 0.05, shade(paint, 0.7)); }
  for (let i = 0; i < 9; i++) { const a = -W / 2 + (i * W) / 9, e = D / 2 + 0.006, s = W / 9; for (const f of [-1, 1]) { const p: V3[] = [[a, 0.12, 0], [a + s * 0.5, 0.12, 0], [a + s, 0.3, 0], [a + s * 0.5, 0.3, 0]].map(([p0, p1]): V3 => [x + p0! * f, y + p1!, z + f * e]); if (i < 9) sheet(g, "paint", p, 0x24221e); } }
  for (const e of [-1, 1]) { b("paint", e * (W / 2 + 0.006), 0.14, 0.05, 0.012, h - 0.42, 0.02, shade(paint, 0.45)); b("paint", e * (W / 2 + 0.03), 0.62, -0.02, 0.05, 0.16, 0.03, dark); } b("lampWarm", 0.5, h - 0.24, 0, 0.16, 0.03, 0.3, 0xffffff); for (const e of [-1, 1]) b("paint", e * (W / 2 - 0.2), h - 0.02, -D / 2 + 0.1, 0.12, 0.42, 0.16, dark);
}
/** What winds the rope: gearbox, motor and a grooved drum in a steel frame. */
export function hoist(g: Kit, [x, y, z]: V3, w: number, h: number, d: number) {
  const red = 0x9a5440, b = (m: SurfaceId, X: number, Y: number, Z: number, a: number, c: number, e: number, tint: number) => block(g, m, x + X, y + Y, z + Z, a, c, e, tint); for (const e of [-1, 1]) { b("paint", 0, 0, e * (d / 2 - 0.06), w - 0.02, 0.22, 0.12, 0x54453c); b("paint", e * (w / 2 - 0.05), 0.2, 0, 0.09, h - 0.32, d - 0.1, red); for (const q of [-0.3, 0, 0.3]) b("paint", e * (w / 2 - 0.004), 0.22, q, 0.03, h - 0.4, 0.05, shade(red, 0.72)); } b("paint", 0, 0.2, 0, w - 0.1, 0.34, d - 0.16, shade(red, 0.7));
  const f = turned([x - w / 2 + 0.1, y + h * 0.6, z], 0, 0, -Math.PI / 2), L = w - 0.2, groove: V2[] = [[0.47, 0], [0.47, 0.05], [0.36, 0.06]]; for (let i = 0; i < 9; i++) groove.push([0.39, 0.1 + i * 0.09], [0.355, 0.145 + i * 0.09]); groove.push([0.47, 0.93], [0.47, 0.98], [0.2, 0.985]); spin(g, "paint", f.put, groove, 22, { crease: 0.7, sharp: true, tint: (_a, j) => rgb(j < 2 || j > 20 ? red : j % 2 ? 0x8a8478 : 0x5a564e) });
  spin(g, "paint", f.put, [[0.3, 0.98], [0.33, 1.02], [0.33, 1.12], [0.29, 1.13], [0.29, 1.17], [0.33, 1.18], [0.33, 1.28], [0.29, 1.29], [0.29, 1.33], [0.33, 1.34], [0.33, L - 0.02], [0.05, L]], 14, { sharp: true, tint: (_a, j) => rgb(j % 4 === 3 ? 0x3a4a4c : 0x5a7072) }); b("paint", w / 2 - 0.3, h * 0.6 + 0.3, 0, 0.24, 0.12, 0.2, 0x3a4244);
  for (const e of [-1, 1]) { b("rubber", -0.2, 0.24, e * (d / 2 - 0.075), 0.5, 0.18, 0.006, 0x404040); }
}
export const hoistWords = (g: Kit, [x, y, z]: V3, d: number) => { for (const e of [-1, 1]) write(g, "12 T", [x + 0.42 * e, y + 0.36, z + e * (d / 2 - 0.074)], [e, 0, 0], UP, 0.17, 0xf0e6d0, { middle: true }); };
/** Blades in a frame, for the vent along a roof: from `a` to `b` along z, facing `s` along x. */
export function louvres(g: Kit, x: number, y: number, h: number, a: number, b: number, s: number, tint: number) {
  const seen = (x0: number, y0: number, x1: number, y1: number, t: number, m: SurfaceId = "paint") => { const p: V3[] = [[x + s * x0, y + y0, a], [x + s * x0, y + y0, b], [x + s * x1, y + y1, b], [x + s * x1, y + y1, a]]; sheet(g, m, s > 0 ? p.reverse() : p, t); }; seen(0.002, 0, 0.002, h, 0x1c1c1c, "rubber"); const n = 4; for (let i = 0; i < n; i++) seen(0.12, (i * h) / n, 0.01, ((i + 0.8) * h) / n, tint);
  const L = b - a, m = Math.round(L / 2.2); for (let i = 0; i <= m; i++) block(g, "paint", x + s * 0.06, y - 0.04, a + (L * i) / m, 0.13, h + 0.08, 0.06, shade(tint, 0.7), (s > 0 ? 2 : 1) | TOP | FOOT); for (const q of [-0.05, h]) block(g, "paint", x + s * 0.065, y + q, (a + b) / 2, 0.14, 0.05, L + 0.06, shade(tint, 0.8), s > 0 ? 2 : 1);
}
/** Handwheel on a stem, facing `up` from `at`. */
export function handwheel(g: Kit, at: V3, up: V3, r: number, tint: number) { const d = unit(up), [e, f] = frame(d), c = add(at, d, r * 0.9), P = (a: number, q: number): V3 => add(add(c, e, Math.cos(a) * q), f, Math.sin(a) * q); limb(g, "paint", Array.from({ length: 13 }, (_, i) => P((i / 12) * TAU, r)), () => r * 0.09, 4, { ...SHOW, crease: -1, tint }); for (let i = 0; i < 3; i++) limb(g, "paint", [P((i / 3) * Math.PI, r), P((i / 3) * Math.PI + Math.PI, r)], () => r * 0.06, 3, { ...SHOW, tint }); limb(g, "paint", [at, add(c, d, 0.03)], () => r * 0.12, 5, { ...SHOW, tint: 0x5a5a58, cap: true }); }
/** A fat pipe bent into a whole ring, with a flange at every joint. */
export function ringPipe(g: Kit, x: number, y: number, z: number, r: number, thick: number, joints: number, tint: number) {
  const n = 40, m = 9, c = rgb(tint), P = (t: number, q: number, w: number): V3 => { const R = r + Math.cos(q) * w; return [x + Math.cos(t) * R, y + Math.sin(q) * w, z + Math.sin(t) * R]; };
  skin(g, "rust", Array.from({ length: n }, (_, i) => Array.from({ length: m + 1 }, (_, j) => P((-i / n) * TAU, (j / m) * TAU - Math.PI, thick))), { ...SHOW, closed: true, crease: -1, tint: (i, j) => times(c, 0.74 + 0.3 * noise(i * 0.7, j * 0.8) + (j > 2 && j < 7 ? -0.12 + 0.05 * j : 0)) });
  for (let i = 0; i < joints; i++) { const t = (i / joints) * TAU, w = 0.055 / r; for (let j = 0; j < 12; j++) { const a = (j / 12) * TAU, b = ((j + 1) / 12) * TAU, o = thick + 0.07; sheet(g, "paint", [P(t + w, a, o), P(t + w, b, o), P(t - w, b, o), P(t - w, a, o)], 0x5c4c46); for (const e of [-1, 1]) { const f = [P(t + e * w, a, thick - 0.02), P(t + e * w, b, thick - 0.02), P(t + e * w, b, o), P(t + e * w, a, o)]; sheet(g, "paint", e > 0 ? f : f.reverse(), 0x4c3e3a); } } }
}
/** One of the pipes that let the blast in: down from the ring, round an elbow, and into the brick. `a` is where it stands. */
export function tuyere(k: Kit, turn: number) { stamp(k, "tuyere", [0, 0, 0], -turn, (g) => blowpipe(g, 0), 0.92 + 0.16 * hash(turn, 4)); }
function blowpipe(g: Kit, a: number) {
  const c = Math.cos(a), s = Math.sin(a), at = (r: number, y: number): V3 => [c * r, y, s * r], d: V3 = [c * 0.95, 0.3, s * 0.95], tint = rgb(0x6a5a54); const line = [[6.25, 4.25], [6.0, 3.6], [5.9, 3.38], [5.74, 3.19], [5.52, 3.05], [5.24, 2.92], [4.5, 2.62]] as const, side: V3 = [-s, 0, c];
  // bent in one plane, so the same way round all along it and no twist
  skin(g, "rust", line.map(([r, y], i) => { const [p, q] = [line[Math.max(0, i - 1)]!, line[Math.min(line.length - 1, i + 1)]!], t = unit([c * (q[0] - p[0]), q[1] - p[1], s * (q[0] - p[0])]), up = cross(t, side); return Array.from({ length: 10 }, (_, j) => { const b = (j / 9) * TAU, w = 0.2 - i * 0.004; return add(add(at(r, y), side, Math.cos(b) * w), up, Math.sin(b) * w); }); }), { ...SHOW, crease: -1, flip: true, tint: (i, j) => times(tint, 1.2 + 0.3 * hash(i, j % 9)) });
  for (const [p, n, r] of [[at(6.05, 3.78), [c * 0.4, 0.92, s * 0.4], 0.27], [at(4.72, 2.7), d, 0.34]] as [V3, V3, number][]) { const f = facing(p, n); spin(g, "paint", f.put, [[0, -0.04], [r, -0.04], [r, 0.04], [0, 0.04]], 12, { tint: DARK }); }
  const f = facing(at(5.95, 3.19), d); spin(g, "paint", f.put, [[0.13, -0.16], [0.12, 0.13], [0.1, 0.14], [0.055, 0.14], [0.05, 0.1]], 9, { tint: 0x3a3634 }); disc(g, "lampAmber", f, 0.052, 0.115, 8);
}
/** For `spin`: stands it up along `n` from `p`. */
export function facing(p: V3, n: V3): { put: Turn; way: Turn } { const d = unit(n), [e, f] = frame(d), way: Turn = ([x, y, z]) => add(add(times(f, x), d, y), e, z); return { way, put: (q) => add(way(q), p) }; }
export { disc, sheet };
/** A steam turbine and the generator it turns, end to end along x on one slab. Somebody gave it a name. `top` is where its pipe goes through the ceiling. */
export function turbine(k: Kit, x: number, z: number, top: number) {
  stand(k, "turbine", [x, 0, z], () => { k.box("concrete", x, 0, z, 4.6, 0.35, 1.5, { tint: 0xb0a8a0, bevel: 0.03 }); k.box("shipPaint", x, 0.35, z, 4.2, 1.3, 1.24, { tint: 0x4f6a6a, bevel: 0.1 }); k.cyl("rust", x - 1.3, 1.6, z, 0.17, 0.17, top - 1.6, 10, { tint: 0xc8a898 }); }, (g) => {
    const y = 1.0, along = facing([x, y, z], [1, 0, 0]).put, b = (s: SurfaceId, X: number, Y: number, Z: number, w: number, h: number, d: number, tint: number) => block(g, s, x + X, Y, z + Z, w, h, d, tint, FOOT), green = 0x567470, iron = 0x3a3e42;
    g.box("concrete", x, 0, z, 4.6, 0.35, 1.5, { tint: 0xb0a8a0, bevel: 0.03 });
    spin(g, "shipPaint", along, [[0, -2.12], [0.2, -2.12], [0.22, -1.9], [0.4, -1.86], [0.42, -1.64], [0.48, -1.6], [0.6, -1.02], [0.69, -1.0], [0.69, -0.86], [0.6, -0.84], [0.58, -0.34], [0.32, -0.24], [0.2, -0.22]], 20, { tint: green });
    spin(g, "zinc", along, [[0.1, -0.26], [0.1, -0.1], [0.22, -0.1], [0.22, 0.02], [0.1, 0.02], [0.1, 0.2]], 12, { tint: 0xb8bcc0 });
    const ribs: V2[] = [0.42, 0.72, 1.02, 1.32, 1.62].flatMap((q): V2[] => [[0.58, q - 0.05], [0.64, q - 0.045], [0.64, q + 0.045], [0.58, q + 0.05]]);
    spin(g, "shipPaint", along, [[0.12, 0.12], [0.4, 0.14], [0.6, 0.26], ...ribs, [0.6, 1.78], [0.4, 1.9], [0.24, 1.91], [0.24, 2.18], [0.2, 2.22], [0, 2.22]], 20, { tint: 0x8a4a38 });
    // the two halves of the casing are bolted together, and all of it stands on feet
    b("shipPaint", -1.02, y - 0.04, 0, 1.36, 0.08, 1.36, shade(green, 0.8)); for (let i = 0; i < 6; i++) b("paint", -1.6 + i * 0.23, y + 0.04, -0.645, 0.05, 0.05, 0.05, iron);
    for (const [X, w, h] of [[-1.7, 0.2, 0.3], [-0.55, 0.24, 0.24], [0.42, 0.2, 0.16], [1.62, 0.2, 0.16]] as const) b("shipPaint", X, 0.35, 0, w, h, 1.1, shade(X < 0 ? green : 0x8a4a38, 0.65));
    // a guard over the shaft, the oil pump, and the steam coming down
    b("paint", -0.04, y - 0.3, -0.3, 0.3, 0.56, 0.03, 0xd8a030); b("paint", -0.04, y + 0.26, -0.02, 0.3, 0.03, 0.59, 0xd8a030);
    b("paint", -0.05, 0.35, -0.5, 0.34, 0.26, 0.3, iron); limb(g, "zinc", [[x - 0.1, 0.6, z - 0.5], [x - 0.3, 0.78, z - 0.58], [x - 0.8, 0.82, z - 0.66], [x - 1.5, 0.82, z - 0.6]], () => 0.022, 6, { ...SHOW, tint: 0xc08a58 });
    spin(g, "rust", turned([x - 1.3, 0, z]).put, [[0.27, 1.5], [0.27, 1.62], [0.17, 1.63], [0.17, 2.1], [0.25, 2.11], [0.25, 2.2], [0.17, 2.21], [0.17, top]], 14, { tint: 0xc8a898 }); handwheel(g, [x - 1.3, 2.4, z - 0.15], [0, 0, -1], 0.2, 0xb03a2c); b("zinc", -1.3, 2.385, -0.24, 0.03, 0.03, 0.2, 0xa8acb0);
    // three dials nobody has believed for years
    b("paint", -0.95, y + 0.62, -0.42, 0.72, 0.26, 0.05, iron); for (let i = 0; i < 3; i++) { const f = facing([x - 1.17 + i * 0.22, y + 0.75, z - 0.445], [0, 0, -1]), a = [0.6, 2.2, -0.9][i]!; disc(g, "limewash", f, 0.085, 0.004, 14, 0xf0ead8); sheet(g, "paint", [[-0.008, 0.008, 0], [0.008, 0.008, 0], [0, 0.008, -0.07]].map(([p, q, r]) => f.put([p! * Math.cos(a) - r! * Math.sin(a), q!, p! * Math.sin(a) + r! * Math.cos(a)])), i === 1 ? 0xb03a2c : 0x1a1818); }
    b("limewash", 1.02, y - 0.12, -0.645, 0.62, 0.24, 0.03, 0xe8e0cc);
  }, (g) => write(g, "DORIS", [x + 1.02, 1.0, z - 0.664], [-1, 0, 0], UP, 0.13, 0x2a2624, { middle: true }));
}
/** What rides on a belt: broken rock in place of `make`'s boxes, each where its box was. */
export function rocks(k: Kit, make: () => void) {
  const { box } = k; k.box = (s, x, y, z, w, h, d, o) => {
    if (s !== "rubble" || o?.solid !== false) return box.call(k, s, x, y, z, w, h, d, o);
    instead(k, () => box.call(k, s, x, y, z, w, h, d, o), (g) => {
      // flat broken faces, so the stone's texture never bunches up at the top
      const N = 6, f = turned([x, y, z], o.yaw ?? 0).put, ring = (j: number, r: number, t: number) => Array.from({ length: N }, (_, i): V3 => { const a = (-i / N) * TAU - j * 0.35, q = r * (0.78 + 0.44 * hash(i * 3.1 + x * 9, j + z * 5)); return f([Math.cos(a) * q * w * 0.62, t * h * (j === 1 ? 0.8 + 0.4 * hash(i + z * 7, x) : 1), Math.sin(a) * q * d * 0.62]); }), R = [ring(0, 1, 0), ring(1, 1.08, 0.7), ring(2, 0.55, 1.35)], tint = o.tint ?? 0xffffff;
      for (let j = 0; j < 2; j++) for (let i = 0; i < N; i++) { const e = (i + 1) % N, [a, b, c, q] = [R[j]![i]!, R[j]![e]!, R[j + 1]![e]!, R[j + 1]![i]!], t = shade(tint, 0.8 + 0.3 * hash(i + x * 3, j + z)); sheet(g, s, [a, b, q], t); sheet(g, s, [b, c, q], t); }
      sheet(g, s, R[2]!, shade(tint, 1.1));
    });
  }; try { make(); } finally { k.box = box; }
}
