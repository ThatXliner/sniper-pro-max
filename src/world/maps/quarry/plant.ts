/** The machines of the quarry, as they're looked at. Everything here is drawn only: the plain shapes that stop people and bullets stay in `quarry.ts`. */
import { linear, vertex, type Kit } from "../../kit";
import { blend, lathe, luck, within, type Luck } from "../../parts/hand";
import { add, batch, hoop, limb, loft, rgb, sub, unit, type V2, type V3 } from "../../parts/mesh";
import { surfaceAlbedo, surfaceOf, type SurfaceId } from "../../surfaces";
import { brush, stop, timber } from "./stone";

/** A cab window: dark, since nobody has cleaned one since spring. */
const PANE = 0x18222b;
export const RUST = 0xb1492c, YELLOW = 0xe0a81e, STEEL = 0x8d969c, DARK = 0x3a4046;
const BLACK = 0x1c1e20, BARE = 0xb9c0c4, show = { solid: false, soup: false } as const;

/** Square steel between two points: four faces, and the light along its four edges. 20 triangles, or 16 where both `ends` run into something. */
export function beam(g: Kit, a: V3, b: V3, w: number, h: number, tint: number, ends = true, s: SurfaceId = "paint", bv = Math.min(0.012, w / 5, h / 5)) {
  const m = batch(g, s), c = linear(tint), d = sub(b, a), L = Math.hypot(...d), f = unit(d), e = Math.hypot(f[0], f[2]), r: V3 = e < 0.01 ? [1, 0, 0] : [f[2] / e, 0, -f[0] / e], u: V3 = [f[1] * r[2] - f[2] * r[1], f[2] * r[0] - f[0] * r[2], f[0] * r[1] - f[1] * r[0]], T = surfaceOf(s).tile;
  const X = w / 2, Y = h / 2, R = [X, -Y + bv, X, Y - bv, X - bv, Y, -X + bv, Y, -X, Y - bv, -X, -Y + bv, -X + bv, -Y, X - bv, -Y], base = m.pos.length / 3;
  const put = (x: number, y: number, t: number, nx: number, ny: number, nz: number, p: number, q: number) => vertex(m, a[0] + f[0] * t + r[0] * x + u[0] * y, a[1] + f[1] * t + r[1] * x + u[1] * y, a[2] + f[2] * t + r[2] * x + u[2] * y, nx, ny, nz, p, q, c);
  for (let t = 0; t < 2; t++) for (let i = 0; i < 8; i++) { const side = i >> 1, n = side & 1 ? u : r, sg = side < 2 ? 1 : -1; put(R[i * 2]!, R[i * 2 + 1]!, t * L, n[0] * sg, n[1] * sg, n[2] * sg, (i * 0.13) / T, (t * L) / T); }
  for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; m.idx.push(base + i, base + j, base + 8 + j, base + i, base + 8 + j, base + 8 + i); }
  if (ends) for (const [t, sg] of [[0, -1], [L, 1]] as const) { const q = m.pos.length / 3; for (let i = 0; i < 16; i += 4) put(R[i]!, R[i + 1]!, t, f[0] * sg, f[1] * sg, f[2] * sg, R[i]! / T, R[i + 1]! / T); if (sg > 0) m.idx.push(q, q + 1, q + 2, q, q + 2, q + 3); else m.idx.push(q, q + 2, q + 1, q, q + 3, q + 2); }
}
/** `bar` from the shapes, for feet, bullets and the bake what it always was, drawn as a `beam`. */
export function girder(k: Kit, a: V3, b: V3, w: number, h: number, tint: number, solid = false, ends = false) {
  const d = sub(b, a), L = Math.hypot(...d); stop(k, "enamel", (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - h / 2, (a[2] + b[2]) / 2, w, h, L, { yaw: Math.atan2(d[0], d[2]), pitch: -Math.asin(d[1] / L), tint, solid }); beam(k, a, b, w, h, tint, ends);
}
/** An upright of square steel, solid and baked like the box it was, with its foot and head out of sight. */
export function upright(k: Kit, x: number, y: number, z: number, w: number, h: number, d: number, o: { tint: number; solid?: boolean }) { stop(k, "enamel", x, y, z, w, h, d, o); beam(k, [x, y, z], [x, y + h, z], w, d, o.tint, false); }
/** `placed`, for something that's only drawn and stands level: turned where it lies, a number at a time. */
export function stand(g: Kit, p: V3, yaw: number, make: () => void) {
  const c = Math.cos(yaw), s = Math.sin(yaw), was = new Map<SurfaceId, number>(); for (const [id, b] of g.batches) was.set(id, b.pos.length);
  within(([x, y, z]) => [p[0] + c * x + s * z, p[1] + y, p[2] - s * x + c * z], make);
  for (const [id, { pos, nor }] of g.batches) for (let i = was.get(id) ?? 0; i < pos.length; i += 3) { let x = pos[i]!, z = pos[i + 2]!; pos[i] = p[0] + c * x + s * z; pos[i + 1] = pos[i + 1]! + p[1]; pos[i + 2] = p[2] - s * x + c * z; x = nor[i]!; z = nor[i + 2]!; nor[i] = c * x + s * z; nor[i + 2] = -s * x + c * z; }
}
/** Whatever is still done in one surface goes over to another, in the colour it had: a draw less for each. For surfaces that are even, or nearly. */
export function merge(k: Kit, from: SurfaceId, to: SurfaceId) {
  const a = k.batches.get(from); if (!a) return; const b = batch(k, to), n = b.pos.length / 3, p = surfaceAlbedo(from), q = surfaceAlbedo(to), f = p.map((v, i) => v / q[i]!) as V3, g = surfaceOf(from).tile / surfaceOf(to).tile;
  for (const v of a.pos) b.pos.push(v); for (const v of a.nor) b.nor.push(v); for (const v of a.uv) b.uv.push(v * g); for (let i = 0; i < a.col.length; i++) b.col.push(a.col[i]! * f[i % 3]!); for (const i of a.idx) b.idx.push(i + n); k.batches.delete(from);
}

/** A plate cut to an outline, standing along z: its top edge and its bottom edge, point for point, from `x0` to `x1`. */
function plate(g: Kit, top: V2[], bot: V2[], x0: number, x1: number, tint: number, s: SurfaceId = "paint") {
  const m = batch(g, s), c = linear(tint), n = top.length, tri = (p: V3, q: V3, r: V3, nx: V3) => { const i = m.pos.length / 3, u = sub(q, p), v = sub(r, p), k = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]] as V3; for (const w of [p, q, r]) vertex(m, ...w, ...nx, w[2] * 0.5, w[1] * 0.5, c); if (k[0] * nx[0] + k[1] * nx[1] + k[2] * nx[2] > 0) m.idx.push(i, i + 1, i + 2); else m.idx.push(i, i + 2, i + 1); }, quad = (a: V3, b: V3, d: V3, e: V3, nx: V3) => { tri(a, b, d, nx); tri(a, d, e, nx); }, P = (x: number, q: V2): V3 => [x, q[1], q[0]];
  for (let i = 0; i + 1 < n; i++) { for (const [x, sg] of [[x0, -1], [x1, 1]] as const) quad(P(x, top[i]!), P(x, top[i + 1]!), P(x, bot[i + 1]!), P(x, bot[i]!), [sg, 0, 0]); for (const [E, sg] of [[top, 1], [bot, -1]] as const) { const a = E[i]!, b = E[i + 1]!, N = unit([0, (b[0] - a[0]) * sg, -(b[1] - a[1]) * sg]); if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 1e-4) quad(P(x0, a), P(x1, a), P(x1, b), P(x0, b), N); } }
  for (const [i, sg] of [[0, -1], [n - 1, 1]] as const) { const a = top[i]!, b = bot[i]!; if (Math.hypot(a[0] - b[0], a[1] - b[1]) > 1e-4) quad(P(x0, a), P(x1, a), P(x1, b), P(x0, b), unit([0, -(a[0] - b[0]) * sg, (a[1] - b[1]) * sg])); }
}
/** One flat piece of paint, glass or rubber on the side of something, from its corners. It looks along `n`. */
function pane(g: Kit, s: SurfaceId, p: V3[], n: V3, tint: number) { const m = batch(g, s), c = linear(tint), i = m.pos.length / 3, u = sub(p[1]!, p[0]!), v = sub(p[2]!, p[0]!), t = (u[1] * v[2] - u[2] * v[1]) * n[0] + (u[2] * v[0] - u[0] * v[2]) * n[1] + (u[0] * v[1] - u[1] * v[0]) * n[2]; for (const q of p) vertex(m, ...q, ...n, (q[0] + q[2]) * 0.4, q[1] * 0.4, c); for (let j = 1; j + 1 < p.length; j++) if (t > 0) m.idx.push(i, i + j, i + j + 1); else m.idx.push(i, i + j + 1, i + j); }
/** A panel on a side that looks along ±x. */
const flank = (g: Kit, s: SurfaceId, x: number, z0: number, z1: number, y0: number, y1: number, tint: number, sg = Math.sign(x)) => pane(g, s, [[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]], [sg, 0, 0], tint);
const face = (g: Kit, s: SurfaceId, z: number, x0: number, x1: number, y0: number, y1: number, tint: number, sg: number) => pane(g, s, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], [0, 0, sg], tint);
/** Something turned on a lathe with its axle along x, looking toward `sg`. */
const wheelish = (g: Kit, s: SurfaceId, at: V3, sg: number, line: V2[], seg: number, tint: number | ((u: number, j: number) => V3)) => lathe(g, s, at, line, { seg, roll: (-Math.PI / 2) * sg, tint });
/** Bolt heads in a ring on something that looks along x. 9 triangles each. */
const bolts = (g: Kit, at: V3, sg: number, r: number, n: number, q: number, tint: number) => { for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * Math.PI * 2; wheelish(g, "paint", [at[0], at[1] + Math.sin(a) * r, at[2] + Math.cos(a) * r], sg, [[q, 0], [q * 0.85, q * 0.8], [0, q * 0.8]], 5, tint); } };
const pipe = (g: Kit, pts: V3[], r: number, seg: number, tint: number, s: SurfaceId = "paint", cap = false) => limb(g, s, pts, () => r, seg, { ...show, tint, cap, crease: -0.2 });

/** A tyre with a tread, on a dished rim with its bolts. `lugs` cuts deep bars across it, the way an earthmover's are. 500 to 900 triangles. */
function tyre(g: Kit, x: number, y: number, z: number, r: number, w: number, hub: number, o: { lugs?: boolean; plain?: boolean; seg?: number } = {}) {
  const sg = Math.sign(x) || 1, N = o.seg ?? (o.lugs ? 60 : 24), tone = rgb(0x5a5753), low = rgb(0x787064), pit = rgb(0x8a7e6c, 0.8), lo = r * 0.58, lug = (u: number, j: number) => (Math.round(u * N) + (j <= 2 ? 0 : 2)) % 4 > 1;
  const line: V2[] = o.plain ? [[lo, -w / 2], [r * 0.95, -w / 2], [r, -w * 0.36], [r, w * 0.36], [r * 0.95, w / 2], [lo, w / 2]] : [[r * 0.94, -w / 2], [r, -w * 0.38], [r, -0.012], [r, 0.012], [r, w * 0.38], [r * 0.955, w * 0.5], [r * 0.8, w * 0.56], [lo * 1.04, w * 0.5], [lo, w * 0.36]];
  lathe(g, "tyre", [x, y, z], line, { seg: N, roll: (-Math.PI / 2) * sg, tint: (u, j) => (o.plain ? tone : j > 4 ? low : o.lugs && !lug(u, j) ? pit : tone), dent: (u, j) => { if (!o.lugs || o.plain) return o.plain ? 1 : j === 2 || j === 3 ? 0.985 : 1; return j > 5 || lug(u, j) ? 1 : j === 0 || j === 5 ? 0.95 : 0.915; } });
  if (o.plain) return;
  const c = rgb(hub), dim: V3 = [c[0] * 0.55, c[1] * 0.5, c[2] * 0.45], f = w * 0.36; wheelish(g, "paint", [x, y, z], sg, [[lo * 1.01, f + 0.012], [lo * 0.93, f + 0.02], [lo * 0.86, f - w * 0.22], [lo * 0.5, f - w * 0.16], [lo * 0.46, f - w * 0.02], [lo * 0.3, f + w * 0.02], [0, f + w * 0.02]], 20, (_, j) => (j === 2 ? dim : c)); bolts(g, [x + sg * (f - w * 0.185), y, z], sg, lo * 0.66, 8, r * 0.035, 0x6a6e70); wheelish(g, "paint", [x + sg * (f + w * 0.02), y, z], sg, [[lo * 0.16, 0], [lo * 0.13, 0.025], [0, 0.025]], 8, DARK);
}
/** A mudguard bent over a wheel, from angle `a0` to `a1`, counted from +z upward. */
function guard(g: Kit, x0: number, x1: number, y: number, z: number, r: number, a0: number, a1: number, tint: number) {
  const N = 11, prof: [number, number][] = [[x0, r - 0.025], [x0, r], [x1 - 0.02, r], [x1, r - 0.02], [x1, r - 0.07], [x1 - 0.025, r - 0.07], [x1 - 0.025, r - 0.025]]; loft(g, "paint", Array.from({ length: N + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / N; return prof.map(([x, q]): V3 => [x, y + Math.sin(a) * q, z + Math.cos(a) * q]); }), { ...show, tint, crease: 0.75 });
}
const body = (g: Kit, tint: number | ((i: number, j: number) => V3), at: [z: number, w: number, y0: number, y1: number, r: number][], per = 2, tuck = 0, s: SurfaceId = "paint") => loft(g, s, at.map(([z, w, y0, y1, r]) => hoop(z, w, y0, y1, r, per, tuck)), { ...show, crease: 0.7, tint });
/** Yellow and black, slanting, along a strip that looks along z. */
function hazard(g: Kit, z: number, x0: number, x1: number, y0: number, y1: number, sg: number) { const h = y1 - y0, n = Math.round((x1 - x0) / (h * 1.1)), p = (x1 - x0) / n; face(g, "paint", z, x0, x1, y0, y1, 0xe6b422, sg); for (let i = 0; i < n; i++) { const a = x0 + i * p, b = Math.min(x1, a + p * 0.5); pane(g, "paint", [[a, y0, z + sg * 0.002], [b, y0, z + sg * 0.002], [Math.min(x1, b + p * 0.45), y1, z + sg * 0.002], [Math.min(x1, a + p * 0.45), y1, z + sg * 0.002]], [0, 0, sg], BLACK); } }
/** Working light in a dark shell. Unlit. */
const spot = (g: Kit, at: V3, r: number, sg = 1, yaw = 0) => lathe(g, "paint", at, [[r * 0.5, -r * 0.9], [r, -r * 0.2], [r, r * 0.2], [r * 0.84, r * 0.22], [r * 0.8, r * 0.05], [0, r * 0.16]], { seg: 12, pitch: (Math.PI / 2) * sg, yaw, tint: (_, j) => (j > 3 ? [0.8, 0.78, 0.7] : [0.03, 0.03, 0.035]) });
const beacon = (g: Kit, at: V3) => { lathe(g, "paint", at, [[0.085, 0], [0.085, 0.04], [0.07, 0.045]], { seg: 12, tint: BLACK }); lathe(g, "paint", add(at, [0, 0.045, 0]), [[0.066, 0], [0.066, 0.09], [0.04, 0.13], [0, 0.135]], { seg: 12, tint: 0xf08a12 }); };

/** Wheel loader with forks on. It looks along +z from the middle of its wheels. About 7000 triangles. */
export function drawLoader(g: Kit, p: V3, yaw: number) {
  stand(g, p, yaw, () => {
    const l = luck([0, 0, 0], 31), Y = 0xe2a51c, c = rgb(Y), dusty = (i: number, j: number): V3 => { const low = i % 12 > 5 ? 0.78 : 1; return [c[0] * low, c[1] * low * (low < 1 ? 1.02 : 1), c[2] * low * (low < 1 ? 1.3 : 1) + (j % 2) * 0.002]; };
    for (const e of [-1, 1]) for (const d of [-1.55, 1.45]) { tyre(g, e * 1.08, 0.82, d, 0.82, 0.58, Y, { lugs: true }); guard(g, ...(e > 0 ? [0.72, 1.4] : [-1.4, -0.72]) as V2, 0.82, d, 0.95, d < 0 ? 0.55 : 0.75, d < 0 ? 2.75 : 2.5, Y); }
    // engine cover, with its louvres, latches and grille
    body(g, dusty, [[-3.3, 0.62, 0.95, 1.78, 0.12], [-3.12, 0.73, 0.82, 1.97, 0.14], [-2.2, 0.75, 0.78, 2.05, 0.13], [-1.02, 0.75, 0.78, 2.08, 0.12]]); body(g, DARK, [[-3.42, 0.86, 0.58, 1.02, 0.1], [-3.3, 0.96, 0.52, 1.06, 0.1], [-2.92, 0.96, 0.52, 1.0, 0.08]]); hazard(g, -3.424, -0.74, 0.74, 0.7, 0.9, -1);
    face(g, "paint", -3.306, -0.48, 0.48, 1.1, 1.66, BLACK, -1); for (let i = 0; i < 7; i++) beam(g, [-0.48, 1.14 + i * 0.08, -3.312], [0.48, 1.14 + i * 0.08, -3.312], 0.05, 0.018, 0x4a5054, false); for (const e of [-1, 1]) { face(g, "paint", -3.312, e * 0.55 - 0.05, e * 0.55 + 0.05, 1.42, 1.62, 0xa02018, -1); face(g, "paint", -3.312, e * 0.55 - 0.05, e * 0.55 + 0.05, 1.34, 1.41, 0xd8841c, -1);
      for (let i = 0; i < 5; i++) flank(g, "paint", e * 0.757, -2.85 + i * 0.16, -2.75 + i * 0.16, 1.45, 1.8, BLACK); flank(g, "tyre", e * 0.757, -1.9, -1.885, 0.95, 1.95, BLACK); flank(g, "tyre", e * 0.757, -2.95, -1.9, 1.94, 1.95, BLACK); g.box("paint", e * 0.765, 1.58, -1.98, 0.025, 0.05, 0.1, { solid: false, bevel: 0, tint: BLACK }); brush(g, "paint", l, "14", [e * 0.761, 1.32, e > 0 ? -1.2 : -1.72], [0, 0, e > 0 ? -1 : 1], [0, 1, 0], [e, 0, 0], 0.34, BLACK, 0.05); }
    // exhaust, air cleaner, filler cap
    lathe(g, "paint", [0.42, 2.02, -2.35], [[0.09, 0], [0.09, 0.03], [0.06, 0.035], [0.075, 0.12], [0.075, 0.5], [0.045, 0.54], [0.045, 0.78]], { seg: 12, tint: (_, j) => (j > 4 ? rgb(0x7a4a34) : rgb(0x4a4a4a)) }); pipe(g, [[0.42, 2.78, -2.35], [0.42, 2.86, -2.37], [0.42, 2.91, -2.44]], 0.047, 10, 0x6a4030); lathe(g, "paint", [-0.4, 2.03, -2.2], [[0.05, 0], [0.05, 0.22], [0.14, 0.24], [0.15, 0.34], [0.08, 0.42], [0, 0.43]], { seg: 12, tint: DARK }); lathe(g, "paint", [0.1, 2.05, -1.5], [[0.07, 0], [0.07, 0.05], [0, 0.055]], { seg: 10, tint: BLACK });
    // cab
    body(g, dusty, [[-1.04, 0.7, 1.2, 1.92, 0.06], [0.3, 0.72, 1.15, 1.9, 0.08], [0.46, 0.66, 1.3, 1.82, 0.08]]); body(g, PANE, [[-0.98, 0.64, 1.85, 2.86, 0.03], [0.22, 0.66, 1.85, 2.86, 0.03]], 1, 0.03); pane(g, "paint", [[-0.63, 1.86, 0.4], [0.63, 1.86, 0.4], [0.62, 2.84, 0.23], [-0.62, 2.84, 0.23]], [0, 0.17, 0.985], PANE);
    for (const e of [-1, 1]) { pane(g, "paint", [[e * 0.655, 1.86, 0.2], [e * 0.655, 1.86, 0.4], [e * 0.65, 2.84, 0.23], [e * 0.65, 2.84, 0.2]], [e, 0, 0], PANE); beam(g, [e * 0.67, 1.86, 0.38], [e * 0.655, 2.87, 0.21], 0.07, 0.07, DARK, false); beam(g, [e * 0.66, 1.86, -0.97], [e * 0.645, 2.87, -0.97], 0.08, 0.08, DARK, false); beam(g, [e * 0.668, 1.86, -0.3], [e * 0.655, 2.87, -0.3], 0.05, 0.045, DARK, false); beam(g, [e * 0.672, 1.9, -1], [e * 0.68, 1.9, 0.4], 0.03, 0.06, DARK, false); g.box("paint", e * 0.7, 2.02, -0.36, 0.035, 0.035, 0.15, { solid: false, bevel: 0.008, tint: BARE });
      // steps up to the door, and something to hold
      for (let i = 0; i < 3; i++) { beam(g, [e * 0.78, 0.52 + i * 0.3, -0.48], [e * 0.78, 0.52 + i * 0.3, -0.02], 0.16, 0.03, DARK); } for (const z of [-0.5, 0]) beam(g, [e * 0.72, 0.45, z], [e * 0.72, 1.3, z], 0.03, 0.05, DARK); pipe(g, [[e * 0.74, 1.35, 0.16], [e * 0.83, 1.4, 0.16], [e * 0.83, 2.3, 0.14], [e * 0.72, 2.36, 0.14]], 0.016, 6, BLACK);
      pipe(g, [[e * 0.68, 2.62, 0.24], [e * 0.98, 2.62, 0.4], [e * 0.98, 2.2, 0.42]], 0.013, 5, BLACK); g.box("paint", e * 0.98, 2.2, 0.42, 0.17, 0.32, 0.05, { solid: false, bevel: 0.015, tint: BLACK }); face(g, "paint", 0.392, e * 0.98 - 0.07, e * 0.98 + 0.07, 2.22, 2.5, PANE, -1); spot(g, [e * 0.5, 2.78, 0.52], 0.075); beam(g, [e * 0.5, 2.8, 0.36], [e * 0.5, 2.8, 0.48], 0.03, 0.03, BLACK, false); }
    beam(g, [-0.2, 1.93, 0.41], [0.12, 2.5, 0.31], 0.014, 0.02, BLACK); body(g, Y, [[-1.22, 0.7, 2.86, 2.95, 0.04], [-1.12, 0.78, 2.85, 3.01, 0.06], [0.38, 0.78, 2.85, 3.0, 0.06], [0.5, 0.7, 2.86, 2.94, 0.04]]); beacon(g, [0.5, 3.0, -0.7]);
    // front frame, the joint it bends at, and the axle
    body(g, dusty, [[-0.25, 0.4, 0.62, 1.35, 0.06], [0.7, 0.5, 0.62, 1.7, 0.08], [1.1, 0.5, 0.62, 1.55, 0.08], [1.9, 0.46, 0.7, 1.05, 0.08]]); for (const y of [0.6, 1.36]) lathe(g, "paint", [0, y, -0.42], [[0.17, 0], [0.17, 0.09], [0.08, 0.12], [0, 0.12]], { seg: 12, tint: DARK }); for (const d of [-1.55, 1.45]) wheelish(g, "paint", [-0.8, 0.82, d], 1, [[0.13, 0], [0.13, 0.45], [0.26, 0.6], [0.26, 1.0], [0.13, 1.15], [0.13, 1.6]], 12, DARK);
    // arms, pins and rams
    for (const e of [-1, 1]) {
      const x = e * 0.6, T: V2[] = [[0.42, 1.72], [0.62, 1.9], [1.4, 1.72], [2.2, 1.42], [2.7, 1.12], [3.02, 0.62]], B: V2[] = [[0.42, 1.6], [0.66, 1.52], [1.4, 1.3], [2.12, 1.06], [2.5, 0.84], [2.86, 0.4]]; plate(g, T, B, x - 0.055, x + 0.055, Y); for (const [zz, y, r] of [[0.62, 1.7, 0.1], [1.75, 1.36, 0.08], [2.9, 0.54, 0.09]] as const) for (const s of [-1, 1]) wheelish(g, "paint", [x + s * 0.055, y, zz], s, [[r, 0], [r, 0.025], [r * 0.5, 0.035], [0, 0.035]], 10, DARK);
      pipe(g, [[e * 0.42, 0.95, 0.85], [e * 0.46, 1.16, 1.35]], 0.07, 10, Y, "paint", true); pipe(g, [[e * 0.46, 1.16, 1.35], [e * 0.52, 1.34, 1.75]], 0.038, 8, 0xe4e8ea); pipe(g, [[e * 0.36, 1.5, 0.72], [e * 0.42, 1.62, 1.3], [e * 0.46, 1.2, 2.3], [e * 0.34, 0.9, 2.86]], 0.016, 5, BLACK, "tyre");
    }
    plate(g, [[1.35, 1.78], [1.62, 1.86], [1.85, 1.74]], [[1.32, 1.05], [1.6, 1.0], [1.8, 1.08]], -0.07, 0.07, Y); beam(g, [-0.6, 1.38, 1.62], [0.6, 1.38, 1.62], 0.16, 0.16, Y, false); pipe(g, [[0, 1.42, 0.8], [0, 1.62, 1.3]], 0.075, 10, Y, "paint", true); pipe(g, [[0, 1.62, 1.3], [0, 1.74, 1.55]], 0.04, 8, 0xe4e8ea); beam(g, [0, 1.12, 1.6], [0, 0.95, 2.95], 0.08, 0.1, DARK);
    // carriage and forks
    for (const y of [0.38, 1.26]) beam(g, [-0.95, y, 3.02], [0.95, y, 3.02], 0.1, 0.13, DARK); for (const x of [-0.92, -0.5, 0, 0.5, 0.92]) beam(g, [x, 0.4, 3.02], [x, 1.3, 3.02], 0.07, 0.07, DARK, false); for (const x of [-0.71, -0.25, 0.25, 0.71]) beam(g, [x, 0.4, 3.02], [x, 1.3, 3.02], 0.025, 0.025, DARK, false); beam(g, [-0.92, 0.82, 3.02], [0.92, 0.82, 3.02], 0.05, 0.05, DARK, false);
    for (const e of [-1, 1]) { plate(g, [[3.06, 1.36], [3.12, 1.36], [3.125, 0.42], [3.2, 0.37], [4.5, 0.32]], [[3.06, 1.3], [3.06, 1.2], [3.06, 0.34], [3.1, 0.28], [4.5, 0.29]], e * 0.45 - 0.075, e * 0.45 + 0.075, 0x565c60); }
  });
}

/** Old flatbed lorry, cab forward, looking along +z. The bed is empty: its load is put on afterwards. About 5500 triangles. */
export function drawTruck(g: Kit, p: V3, yaw: number) {
  stand(g, p, yaw, () => {
    const l = luck([0, 0, 0], 32), C = 0x3f8088, c = rgb(C), IVORY = 0xe6e0cc, paint = (i: number, j: number): V3 => (i % 12 > 5 ? [c[0] * 0.75, c[1] * 0.68, c[2] * 0.62] : [c[0], c[1], c[2] + (j % 2) * 0.001]);
    for (const e of [-1, 1]) { tyre(g, e * 1.02, 0.52, 2.7, 0.52, 0.32, 0xc8c0ac); for (const d of [-2.7, -1.6]) { tyre(g, e * 1.06, 0.52, d, 0.52, 0.27, 0xc8c0ac); tyre(g, e * 0.74, 0.52, d, 0.52, 0.27, DARK, { plain: true, seg: 18 }); guard(g, ...(e > 0 ? [0.6, 1.23] : [-1.23, -0.6]) as V2, 0.52, d, 0.58, 0.35, 2.8, BLACK); } guard(g, ...(e > 0 ? [0.8, 1.21] : [-1.21, -0.8]) as V2, 0.52, 2.7, 0.62, 0.05, 3.1, blend(C, 0, 0.35));
      beam(g, [e * 0.45, 0.75, -3.95], [e * 0.45, 0.75, 3.3], 0.09, 0.24, 0x4a3a34); for (const [z, y0, y1] of [[-3.3, 0.2, 0.8]] as const) g.box("tyre", e * 0.98, y0, z, 0.52, y1 - y0, 0.02, { solid: false, bevel: 0, tint: 0x4a4a4a }); }
    // fuel tank one side, battery box and spare the other
    lathe(g, "paint", [0.92, 0.62, 0.05], [[0, 0], [0.2, 0.01], [0.24, 0.05], [0.24, 0.85], [0.2, 0.89], [0, 0.9]], { seg: 14, pitch: Math.PI / 2, tint: BARE }); for (const z of [0.25, 0.75]) lathe(g, "paint", [0.92, 0.62, z], [[0.246, -0.02], [0.246, 0.02]], { seg: 14, pitch: Math.PI / 2, tint: DARK }); lathe(g, "paint", [1.03, 0.82, 0.8], [[0.05, 0], [0.05, 0.05], [0, 0.055]], { seg: 8, roll: -0.5, tint: BLACK }); g.box("paint", -0.92, 0.45, 0.35, 0.4, 0.36, 0.55, { solid: false, tint: DARK }); g.box("paint", -1.125, 0.6, 0.35, 0.02, 0.06, 0.12, { solid: false, bevel: 0, tint: BARE });
    // cab: a rounded nose, a split screen, and a stripe round its middle
    body(g, paint, [[1.72, 1.06, 0.72, 1.62, 0.1], [1.84, 1.15, 0.66, 1.72, 0.12], [3.3, 1.15, 0.66, 1.72, 0.14], [3.58, 1.08, 0.68, 1.68, 0.2], [3.69, 0.94, 0.76, 1.56, 0.16]], 3); body(g, PANE, [[1.8, 1.02, 1.6, 2.44, 0.06], [3.02, 1.02, 1.6, 2.44, 0.06]], 1, 0.02); pane(g, "paint", [[-0.98, 1.66, 3.5], [0.98, 1.66, 3.5], [0.93, 2.42, 3.24], [-0.93, 2.42, 3.24]], [0, 0.32, 0.947], PANE);
    for (const e of [-1, 1]) {
      pane(g, "paint", [[e * 1.03, 1.66, 2.9], [e * 1.03, 1.66, 3.48], [e * 1.0, 2.42, 3.22], [e * 1.0, 2.42, 2.9]], [e, 0, 0], PANE); beam(g, [e * 1.0, 1.64, 3.5], [e * 0.95, 2.46, 3.22], 0.09, 0.08, C, false); beam(g, [e * 1.04, 1.64, 2.98], [e * 1.0, 2.46, 2.98], 0.05, 0.05, C, false); beam(g, [e * 1.02, 1.64, 1.86], [e * 0.99, 2.46, 1.86], 0.08, 0.3, C, false); beam(g, [e * 1.02, 1.64, 2.1], [e * 0.99, 2.46, 2.1], 0.05, 0.06, C, false);
      flank(g, "paint", e * 1.154, 1.84, 3.3, 1.32, 1.42, IVORY); for (const z of [2.05, 3.02]) flank(g, "tyre", e * 1.156, z - 0.007, z + 0.007, 0.84, 1.66, BLACK); flank(g, "tyre", e * 1.156, 2.05, 3.02, 0.84, 0.853, BLACK); g.box("paint", e * 1.17, 1.48, 2.18, 0.03, 0.035, 0.16, { solid: false, bevel: 0.008, tint: BARE }); beam(g, [e * 1.02, 0.42, 2.02], [e * 1.02, 0.42, 1.78], 0.3, 0.03, DARK);
      pipe(g, [[e * 1.1, 1.62, 3.4], [e * 1.3, 1.7, 3.5], [e * 1.3, 2.25, 3.46], [e * 1.0, 2.35, 3.26]], 0.013, 5, BLACK); g.box("paint", e * 1.3, 1.8, 3.47, 0.2, 0.36, 0.045, { solid: false, bevel: 0.015, tint: BLACK }); face(g, "paint", 3.445, e * 1.3 - 0.08, e * 1.3 + 0.08, 1.83, 2.13, PANE, -1);
      lathe(g, "paint", [e * 0.72, 1.06, 3.62], [[0.17, 0], [0.17, 0.09], [0.145, 0.11], [0.13, 0.085], [0.07, 0.1], [0, 0.105]], { seg: 16, pitch: Math.PI / 2, tint: (_, j) => (j > 2 ? [0.72, 0.7, 0.6] : [0.42, 0.43, 0.44]) }); lathe(g, "paint", [e * 0.93, 1.3, 3.52], [[0.05, 0], [0.045, 0.1], [0, 0.11]], { seg: 8, pitch: Math.PI / 2, tint: 0xe07a18 }); beam(g, [e * 0.5, 1.7, 3.515], [e * 0.12, 1.98, 3.42], 0.014, 0.016, BLACK);
      g.box("paint", e * 0.95, 0.86, -3.94, 0.34, 0.12, 0.05, { solid: false, bevel: 0.01, tint: 0x8a1a14 }); face(g, "paint", -3.968, e * 0.86 - 0.05, e * 0.86 + 0.05, 0.875, 0.965, 0xe07a18, -1);
    }
    beam(g, [0, 1.64, 3.51], [0, 2.44, 3.24], 0.04, 0.04, C, false); body(g, C, [[1.7, 0.94, 2.42, 2.5, 0.03], [1.8, 1.04, 2.4, 2.56, 0.07], [3.2, 1.04, 2.4, 2.56, 0.07], [3.42, 0.96, 2.4, 2.47, 0.03]]);
    // mouth: bars in a surround, a badge, the plate it goes by
    body(g, IVORY, [[3.66, 0.52, 0.8, 1.32, 0.06], [3.72, 0.5, 0.82, 1.3, 0.06]], 2); face(g, "paint", 3.724, -0.44, 0.44, 0.87, 1.25, BLACK, 1); for (let i = 0; i < 5; i++) beam(g, [-0.45, 0.9 + i * 0.08, 3.735], [0.45, 0.9 + i * 0.08, 3.735], 0.02, 0.026, BARE); lathe(g, "paint", [0, 1.42, 3.66], [[0.075, 0], [0.075, 0.03], [0, 0.035]], { seg: 12, pitch: Math.PI / 2, tint: 0xb83024 });
    body(g, IVORY, [[3.7, 1.18, 0.42, 0.66, 0.05], [3.82, 1.14, 0.44, 0.64, 0.05]], 2); face(g, "paint", 3.826, -0.28, 0.28, 0.47, 0.61, 0xf0eee6, 1); brush(g, "paint", l, "7X-409", [-0.24, 0.492, 3.829], [1, 0, 0], [0, 1, 0], [0, 0, 1], 0.095, BLACK, 0.013); for (const e of [-1, 1]) g.box("tyre", e * 0.8, 0.44, 3.83, 0.09, 0.22, 0.03, { solid: false, bevel: 0.01, tint: 0x4a4a4a });
    // the bed: cross members, planks, stake pockets, and a headboard to stop the load coming in for a chat
    for (let i = 0; i < 6; i++) beam(g, [-1.2, 0.95, -3.7 + i * 1.02], [1.2, 0.95, -3.7 + i * 1.02], 0.08, 0.1, 0x4a3a34, false); for (const e of [-1, 1]) { beam(g, [e * 1.22, 1.06, -3.92], [e * 1.22, 1.06, 1.5], 0.06, 0.2, C); for (let i = 0; i < 6; i++) { g.box("paint", e * 1.265, 0.98, -3.6 + i, 0.05, 0.16, 0.12, { solid: false, bevel: 0.01, tint: DARK }); if (i % 2) lathe(g, "paint", [e * 1.27, 0.94, -3.1 + i], [[0.03, -0.05], [0.045, 0], [0.03, 0.05]], { seg: 7, pitch: Math.PI / 2, tint: BARE }); } } beam(g, [-1.25, 1.06, -3.93], [1.25, 1.06, -3.93], 0.06, 0.2, C);
    const n = 8, w = 2.38 / n; for (let i = 0; i < n; i++) timber(g, l, [-1.19 + w * (i + 0.5), 1.1, -3.9], [-1.19 + w * (i + 0.5), 1.1, 1.47], w - 0.012, 0.075 + l(0, 0.006), l.pick([0xffffff, 0xe0d0bc, 0xc8b8a8, 0xf0e4d4]));
    for (const x of [-1.1, -0.37, 0.37, 1.1]) beam(g, [x, 1.1, 1.58], [x, 2.24, 1.58], 0.06, 0.07, C); for (const y of [1.32, 1.72, 2.2]) beam(g, [-1.13, y, 1.58], [1.13, y, 1.58], 0.05, 0.09, C); face(g, "paint", 1.552, -1.08, 1.08, 1.2, 1.72, blend(C, 0, 0.3), -1); face(g, "paint", 1.6, -1.08, 1.08, 1.2, 1.72, blend(C, 0, 0.3), 1);
    // straps, a chain box, the exhaust
    pipe(g, [[0.62, 0.5, 1.1], [0.62, 0.5, -0.9], [0.8, 0.46, -1.0]], 0.045, 8, 0x5a4030); lathe(g, "paint", [0.62, 0.5, -0.5], [[0.05, 0], [0.1, 0.05], [0.1, 0.65], [0.05, 0.7]], { seg: 10, pitch: Math.PI / 2, tint: 0x6a5044 });
  });
}

/** Rail to run a carriage on: a head, a web and a foot. 14 triangles whatever its length. */
export function rail(g: Kit, a: V3, b: V3, tint = 0x8d9296, high = 0.06) { const u: V3 = [0, 1, 0]; beam(g, add(a, u, high * 0.12), add(b, u, high * 0.12), high * 1.3, high * 0.24, 0x7a5a48, false, "paint", 0.003); beam(g, add(a, u, high * 0.62), add(b, u, high * 0.62), high * 0.68, high * 0.76, tint, false, "paint", 0.008); }
/** A little flanged wheel on an axle along x. */
const flanged = (g: Kit, at: V3, sg: number, r: number, tint = STEEL) => wheelish(g, "paint", at, sg, [[r * 1.18, -0.035], [r * 1.18, -0.015], [r, -0.01], [r, 0.045], [r * 0.78, 0.045], [r * 0.7, 0.015], [r * 0.34, 0.015], [r * 0.3, 0.06], [0, 0.06]], 18, (_, j) => (j === 2 || j === 3 ? [0.6, 0.62, 0.64] : rgb(tint)));

/** The flat car that runs blocks in to the saw. It runs along z. */
export function drawCar(g: Kit, l: Luck, x: number, y: number, z: number) {
  for (const e of [-1, 1]) { for (const d of [-0.9, 0.9]) { flanged(g, [x + e * 0.6, y + 0.25, z + d], e, 0.17); g.box("paint", x + e * 0.72, y + 0.17, z + d, 0.1, 0.18, 0.24, { solid: false, bevel: 0.02, tint: DARK }); lathe(g, "paint", [x + e * 0.775, y + 0.255, z + d], [[0.06, 0], [0.05, 0.02], [0, 0.022]], { seg: 8, roll: (-Math.PI / 2) * e, tint: BARE }); } beam(g, [x + e * 0.72, y + 0.42, z - 1.45], [x + e * 0.72, y + 0.42, z + 1.45], 0.1, 0.14, YELLOW); beam(g, [x - 0.92, y + 0.42, z + e * 1.4], [x + 0.92, y + 0.42, z + e * 1.4], 0.1, 0.14, YELLOW); g.box("paint", x, y + 0.36, z + e * 1.48, 0.2, 0.12, 0.08, { solid: false, bevel: 0.02, tint: DARK }); lathe(g, "paint", [x, y + 0.42, z + e * 1.52], [[0.05, 0], [0.05, 0.08], [0.09, 0.09], [0.09, 0.12], [0, 0.13]], { seg: 10, pitch: (Math.PI / 2) * e, tint: STEEL }); }
  for (const d of [-0.9, 0.9]) pipe(g, [[x - 0.7, y + 0.25, z + d], [x + 0.7, y + 0.25, z + d]], 0.035, 8, 0x5a5450); const n = 9; for (let i = 0; i < n; i++) { const q = -1.42 + ((i + 0.5) * 2.84) / n; timber(g, l, [x - 0.96 + l(-0.02, 0.02), y + 0.485, z + q], [x + 0.96 + l(-0.02, 0.02), y + 0.485, z + q], 2.84 / n - 0.014, 0.07, l.pick([0xffffff, 0xe0d0bc, 0xc8b8a8, 0xb8a898])); }
}

/** The frame saw's flywheel: a heavy rim, a sunk web with ribs, and the rod it pushes the blades with. Round `at`, looking toward -x. */
export function drawFlywheel(g: Kit, at: V3) {
  const W = rgb(RUST), D: V3 = [W[0] * 0.55, W[1] * 0.5, W[2] * 0.5]; wheelish(g, "paint", at, -1, [[0.4, -0.085], [1.0, -0.05], [1.05, -0.085], [1.22, -0.085], [1.25, -0.06], [1.25, 0.06], [1.22, 0.085], [1.07, 0.085], [1.02, 0.03], [0.3, 0.03], [0.26, 0.1], [0.12, 0.12]], 40, (_, j) => (j === 8 || j === 9 || j === 1 ? D : W));
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + 0.2, q = (r: number): V3 => [at[0] - 0.05, at[1] + Math.sin(a) * r, at[2] + Math.cos(a) * r]; beam(g, q(0.22), q(1.05), 0.07, 0.1, RUST, false); }
  wheelish(g, "paint", [at[0] - 0.1, at[1], at[2]], -1, [[0.13, -0.3], [0.13, 0.05], [0.09, 0.07], [0.05, 0.075], [0, 0.075]], 12, DARK); bolts(g, [at[0] - 0.1, at[1], at[2]], -1, 0.19, 6, 0.02, BARE);
  const pin: V3 = [at[0] - 0.17, at[1] + 0.72, at[2]], far: V3 = [at[0] + 0.86, at[1] - 0.3, at[2] - 2.35]; wheelish(g, "paint", [pin[0] + 0.1, pin[1], pin[2]], -1, [[0.13, 0], [0.13, 0.06], [0.16, 0.065], [0.16, 0.16], [0.07, 0.165], [0.07, 0.2], [0, 0.2]], 14, (_, j) => (j > 3 ? rgb(DARK) : rgb(BARE))); beam(g, pin, far, 0.05, 0.13, BARE); beam(g, add(pin, [-0.028, 0, -0.1]), add(far, [-0.02, 0.02, 0.15]), 0.02, 0.05, 0x7f878b);
}

/** The wire saw: a motor on a carriage that backs away from the rock as the wire eats into it. Its own shape in its own frame, rails along z. */
export function drawWireSaw(g: Kit, p: V3, yaw: number) {
  stand(g, p, yaw, () => {
    const l = luck([0, 0, 0], 33); for (const e of [-0.45, 0.45]) rail(g, [e, 0.05, -2.3], [e, 0.05, 2.3], 0x9aa3a8, 0.09); for (let i = 0; i < 6; i++) timber(g, l, [-0.72 + l(-0.05, 0.05), 0, -2.05 + i * 0.82], [0.72 + l(-0.05, 0.05), 0, -2.05 + i * 0.82], 0.17, 0.055, l.pick([0xffffff, 0xd8c8b4, 0xb8a898]));
    for (const e of [-1, 1]) { for (const d of [-0.1, 0.9]) flanged(g, [e * 0.45, 0.24, d], e, 0.1); beam(g, [e * 0.45, 0.36, -0.36], [e * 0.45, 0.36, 1.16], 0.12, 0.14, DARK); } for (const d of [-0.32, 1.12]) beam(g, [-0.5, 0.36, d], [0.5, 0.36, d], 0.1, 0.12, DARK);
    // casing, motor with its fins, belt cover
    body(g, YELLOW, [[-0.34, 0.5, 0.42, 0.84, 0.1], [-0.26, 0.54, 0.4, 0.9, 0.1], [0.4, 0.54, 0.4, 0.9, 0.1], [0.55, 0.5, 0.42, 0.72, 0.1], [1.12, 0.48, 0.42, 0.68, 0.08]], 2); const M: V2[] = [[0.09, -0.02], [0.2, 0], [0.22, 0.05]]; for (let i = 0; i < 7; i++) M.push([0.24, 0.07 + i * 0.07], [0.24, 0.095 + i * 0.07], [0.205, 0.1 + i * 0.07], [0.205, 0.135 + i * 0.07]); M.push([0.22, 0.58], [0.2, 0.64], [0, 0.65]); lathe(g, "paint", [-0.36, 0.9, 0.82], M, { seg: 14, roll: -Math.PI / 2, tint: 0x4c7a6a }); g.box("paint", -0.05, 1.1, 0.82, 0.2, 0.12, 0.18, { solid: false, bevel: 0.015, tint: 0x3e6458 }); for (const x of [-0.25, 0.2]) beam(g, [x, 0.69, 0.68], [x, 0.69, 0.96], 0.08, 0.05, DARK);
    // driving wheel, with the wire round it, and half a guard over the top
    const o: V3 = [0.63, 0.95, -0.1], R = rgb(RUST), D: V3 = [R[0] * 0.55, R[1] * 0.5, R[2] * 0.5]; wheelish(g, "paint", o, 1, [[0.1, -0.06], [0.44, -0.05], [0.52, -0.05], [0.525, -0.03], [0.49, 0], [0.525, 0.03], [0.52, 0.05], [0.45, 0.05], [0.43, 0.02], [0.18, 0.02], [0.16, 0.08], [0.06, 0.085], [0, 0.085]], 32, (_, j) => (j === 4 ? [0.05, 0.05, 0.05] : j === 8 || j === 9 ? D : j > 10 ? rgb(BARE) : R)); for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2, q = (r: number): V3 => [o[0] + 0.03, o[1] + Math.sin(a) * r, o[2] + Math.cos(a) * r]; beam(g, q(0.15), q(0.46), 0.05, 0.06, RUST, false); } bolts(g, [o[0] + 0.08, o[1], o[2]], 1, 0.11, 6, 0.014, DARK);
    guard(g, 0.55, 0.75, o[1], o[2], 0.6, -0.5, 1.75, YELLOW); wheelish(g, "paint", [0.4, 0.95, -0.1], 1, [[0.07, 0], [0.07, 0.2]], 10, DARK);
    // the box with the buttons, on a post, and the lead to it
    beam(g, [-0.38, 0.6, 1.05], [-0.38, 1.18, 1.05], 0.05, 0.05, DARK, false); g.box("paint", -0.38, 1.12, 1.05, 0.3, 0.36, 0.14, { solid: false, bevel: 0.02, tint: 0xc9ced0 }); for (const [x, y, c, r] of [[-0.46, 1.38, 0x2f8a3a, 0.028], [-0.3, 1.38, 0xb8281c, 0.028], [-0.38, 1.25, 0xc02018, 0.05]] as const) lathe(g, "paint", [x, y, 1.12], [[r, 0], [r, 0.02], [r * 0.6, 0.035], [0, 0.036]], { seg: 8, pitch: Math.PI / 2, tint: c }); face(g, "paint", 1.122, -0.5, -0.26, 1.155, 1.19, 0xf0c020, 1); pipe(g, [[-0.38, 1.14, 1.0], [-0.42, 0.9, 0.96], [-0.3, 0.8, 0.86], [-0.05, 1.0, 0.86]], 0.014, 5, BLACK, "tyre");
    brush(g, "paint", l, "X8", [-0.545, 0.56, -0.1], [0, 0, 1], [0, 1, 0], [-1, 0, 0], 0.22, BLACK, 0.03); pipe(g, [[-0.2, 0.62, 1.1], [-0.25, 0.3, 1.3], [-0.6, 0.03, 1.5], [-1.1, 0.02, 1.2], [-1.5, 0.02, 1.9], [-1.2, 0.02, 2.6]], 0.02, 5, 0x3a6a9a, "tyre");
  });
}

/** What runs along under the crane: two cheeks on wheels, a grooved drum between them with the rope on, a motor and a gearbox. `y` is the crane's deck. */
export function drawHoist(g: Kit, x: number, y: number, rail: number) {
  for (const e of [-1, 1]) { for (const d of [-0.62, 0.62]) wheelishZ(g, [x + d, y - 0.66, e * (rail - 0.02)], e, 0.12); plate2(g, x, y, e * 0.62); beam(g, [x - 0.8, y - 0.66, e * (rail - 0.16)], [x + 0.8, y - 0.66, e * (rail - 0.16)], 0.06, 0.18, YELLOW); }
  for (const d of [-0.5, 0.5]) beam(g, [x + d, y - 0.7, -rail + 0.1], [x + d, y - 0.7, rail - 0.1], 0.12, 0.14, DARK);
  // the drum, wound with rope
  const N = 9, line: V2[] = [[0.31, -0.5], [0.31, -0.46], [0.24, -0.455]]; for (let i = 0; i < N; i++) line.push([0.262, -0.43 + i * 0.1], [0.236, -0.38 + i * 0.1]); line.push([0.31, 0.47], [0.31, 0.5]); lathe(g, "paint", [x, y - 1.06, 0], line, { seg: 18, pitch: Math.PI / 2, tint: (_, j) => (j < 3 || j > line.length - 3 ? rgb(DARK) : j % 2 ? [0.24, 0.24, 0.25] : [0.1, 0.1, 0.105]) });
  lathe(g, "paint", [x - 0.38, y - 1.0, 0.64], [[0.2, 0], [0.2, 0.04], [0.17, 0.05], [0.17, 0.36], [0.19, 0.37], [0.12, 0.43], [0, 0.44]], { seg: 14, pitch: Math.PI / 2, tint: 0x4c7a6a }); g.box("paint", x, y - 1.3, -0.74, 0.62, 0.5, 0.2, { solid: false, bevel: 0.05, tint: 0x4c7a6a }); for (const [a, b] of [[-0.24, -1.24], [0.24, -1.24], [-0.24, -0.88], [0.24, -0.88]] as const) lathe(g, "paint", [x + a, y + b, -0.84], [[0.022, 0], [0.018, 0.018], [0, 0.018]], { seg: 5, pitch: -Math.PI / 2, tint: BARE });
}
const wheelishZ = (g: Kit, at: V3, sg: number, r: number) => lathe(g, "paint", at, [[r * 1.2, -0.05], [r * 1.2, -0.03], [r, -0.025], [r, 0.05], [r * 0.4, 0.05], [r * 0.35, 0.08], [0, 0.08]], { seg: 14, pitch: (Math.PI / 2) * sg, tint: (_, j) => (j === 2 || j === 3 ? [0.55, 0.57, 0.58] : rgb(DARK)) });
/** One cheek of the hoist: a plate with its corners off, facing along z. */
function plate2(g: Kit, x: number, y: number, z: number) { const P: V2[] = [[-0.75, -0.72], [-0.75, -1.05], [-0.45, -1.36], [0.45, -1.36], [0.75, -1.05], [0.75, -0.72]]; for (const s of [-1, 1]) pane(g, "paint", P.map(([a, b]): V3 => [x + a, y + b, z + s * 0.025]), [0, 0, s], YELLOW); P.forEach(([a, b], i) => { const [c, d] = P[(i + 1) % P.length]!, n = unit([-(d - b), c - a, 0]); pane(g, "paint", [[x + a, y + b, z - 0.025], [x + a, y + b, z + 0.025], [x + c, y + d, z + 0.025], [x + c, y + d, z - 0.025]], [-n[0], -n[1], 0], YELLOW); }); }

/** The block on the end of the crane's ropes, with a sheave in it and a hook under it. `at` is the middle of the sheave. */
export function drawHook(g: Kit, at: V3, s = 1) {
  const q = (x: number, y: number, z: number): V3 => [at[0] + x * s, at[1] + y * s, at[2] + z * s]; lathe(g, "paint", q(0, 0, 0), ([[0.05, -0.045], [0.2, -0.045], [0.21, -0.03], [0.17, 0], [0.21, 0.03], [0.2, 0.045], [0.05, 0.045]] as V2[]).map(([a, b]): V2 => [a * s, b * s]), { seg: 18, pitch: Math.PI / 2, tint: DARK });
  for (const e of [-1, 1]) { const P = Array.from({ length: 12 }, (_, i): V2 => { const a = (i / 12) * Math.PI * 2; return [Math.cos(a) * 0.27, Math.sin(a) * (Math.sin(a) < 0 ? 0.32 : 0.24)]; }); pane(g, "paint", P.map(([a, b]) => q(a, b, e * 0.085)), [0, 0, e], YELLOW); pane(g, "paint", P.map(([a, b]) => q(a, b, e * 0.055)), [0, 0, -e], YELLOW); P.forEach(([a, b], i) => { const [c, d] = P[(i + 1) % 12]!; pane(g, "paint", [q(a, b, e * 0.055), q(a, b, e * 0.085), q(c, d, e * 0.085), q(c, d, e * 0.055)], unit([a + c, b + d, 0]), YELLOW); }); lathe(g, "paint", q(0, 0, e * 0.085), [[0.06 * s, 0], [0.06 * s, 0.03 * s], [0, 0.035 * s]], { seg: 8, pitch: (Math.PI / 2) * e, tint: DARK }); pane(g, "paint", [q(-0.22, -0.1, e * 0.087), q(-0.13, -0.1, e * 0.087), q(0.05, 0.17, e * 0.087), q(-0.05, 0.17, e * 0.087)], [0, 0, e], BLACK); pane(g, "paint", [q(-0.02, -0.16, e * 0.087), q(0.07, -0.16, e * 0.087), q(0.22, 0.08, e * 0.087), q(0.13, 0.12, e * 0.087)], [0, 0, e], BLACK); }
  lathe(g, "paint", q(0, -0.42, 0), [[0.05 * s, 0], [0.075 * s, 0.05 * s], [0.075 * s, 0.12 * s]], { seg: 10, tint: DARK }); const H = [[0, -0.38], [0, -0.5], [0.09, -0.58], [0.13, -0.7], [0.06, -0.82], [-0.06, -0.83], [-0.13, -0.75], [-0.13, -0.68]].map(([a, b]) => q(a!, b!, 0)); limb(g, "paint", H, (t) => s * (0.035 + 0.03 * Math.sin(Math.PI * Math.min(1, t * 1.15))) * (t > 0.95 ? 0.4 : 1), 8, { ...show, tint: STEEL, cap: true, crease: -0.2 }); beam(g, q(-0.005, -0.52, 0), q(-0.13, -0.66, 0), 0.02 * s, 0.03 * s, BARE);
}
/** A bolted foot for a leg that stands on concrete: a plate, four studs. */
export function foot(g: Kit, at: V3, w: number, tint: number) { g.box("paint", at[0], at[1], at[2], w, 0.025, w, { solid: false, bevel: 0.004, tint }); for (const a of [-1, 1]) for (const b of [-1, 1]) lathe(g, "paint", [at[0] + a * w * 0.38, at[1] + 0.025, at[2] + b * w * 0.38], [[0.026, 0], [0.026, 0.022], [0.012, 0.024], [0.012, 0.05], [0, 0.05]], { seg: 6, tint: BARE }); }
export { bolts, face as plaque, flank, pane, pipe, plate, wheelish };
