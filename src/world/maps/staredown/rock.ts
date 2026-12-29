/** Rock that stands up out of cloud, and what's strung between the tops of it. */
import type { Kit, Strung } from "../../kit";
import { flat } from "../../shapes";
import type { SurfaceId } from "../../surfaces";
import type { V2, V3 } from "../../parts/forms";
import { billows, blend, instead, luck, near } from "../../parts/hand";
import { cable, hung } from "../../parts/hung";
import { batch, hash, limb, mix, noise, rgb, skin, smooth } from "../../parts/mesh";

export interface Rock { /** how far down it's drawn */ low?: number; /** what lies on top, and its colour */ top?: SurfaceId; green?: number; tint?: number; /** metres the face wanders in and out */ rough?: number; /** metres from one corner of its rim to the next */ grain?: number; /** metres it goes on up to a point, for the ones nobody stands on */ peak?: number }
/** A pillar or an island of rock with a level top, its rim along `outline`. The face is sheer for the first ten metres, so nothing sticks out under a bridge, and widens after that. */
export function rock(k: Kit, outline: V2[], y: number, o: Rock = {}) {
  const low = o.low ?? 38, rough = o.rough ?? 0.7, seed = k.rand(0, 90), area = outline.reduce((s, p, i) => { const q = outline[(i + 1) % outline.length]!; return s + p[0] * q[1] - q[0] * p[1]; }, 0), line = area < 0 ? outline : [...outline].reverse(), rim: V2[] = [];
  line.forEach((p, i) => { const q = line[(i + 1) % line.length]!, n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / (o.grain ?? 1.8))); for (let j = 0; j < n; j++) rim.push([mix(p[0], q[0], j / n), mix(p[1], q[1], j / n)]); });
  const N = rim.length, mid = rim.reduce((s, p): V2 => [s[0] + p[0] / N, s[1] + p[1] / N], [0, 0] as V2), depth = [low, low * 0.66, low * 0.45, 12, 9, 6.6, 4.6, 3, 1.6, 0.5, 0], c = rgb(o.tint ?? 0xffffff), g = rgb(o.green ?? 0xffffff);
  const P = rim.map((p, i): V3[] => {
    const a = rim[(i + N - 1) % N]!, b = rim[(i + 1) % N]!, L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, out: V2 = [-(b[1] - a[1]) / L, (b[0] - a[0]) / L];
    return depth.map((d): V3 => { const bed = Math.floor(d / 2.4 + noise(p[0] / 7 + seed, p[1] / 7) * 1.4), step = (hash(bed + Math.floor(seed), Math.floor((p[0] + p[1]) / 5)) - 0.5) * 0.9 + (noise(p[0] / 3 + seed, p[1] / 3 + bed * 2.7) - 0.5) * 1.5, q = step * rough * smooth(0.2, 2.4, d) + Math.max(0, d - 9) * 0.16 - 0.1 * smooth(1, 0, d); return [p[0] + out[0] * q, y - d, p[1] + out[1] * q]; });
  });
  // far off, a scan of one boulder repeats, and a ledge is a haze and not an edge
  const far = o.grain ? 0.38 : 0; skin(k, "greyRock", P, { closed: true, crease: far ? 0.3 : 0.86, ...(far ? { uv: (i: number, j: number): V2 => [i * o.grain! * far, -depth[j]! * far] } : {}), tint: (i, j) => { const v = 0.74 + 0.42 * noise(i / 2.6 + seed, j * 1.3) + (depth[j]! < 1 ? 0.12 : 0); return [c[0] * v, c[1] * v, c[2] * v * 0.98]; } });
  const T = rim.map((_, i): V3[] => { const p = P[i]![depth.length - 1]!; return [0, 0.12, 0.35, 0.65, 1].map((t): V3 => [mix(p[0], mid[0], t), y + (o.peak ?? 0) * (t ** 1.3 + (t % 1 ? 0.24 * (hash(i, Math.round(t * 9)) - 0.5) : 0)), mix(p[2], mid[1], t)]); });
  skin(k, o.top ?? "greyRock", T, { closed: true, crease: o.peak ? 0.86 : 0, uv: (i, j) => { const p = T[i % N]![j]!; return [p[0], p[2]]; }, tint: (i, j) => { const p = T[i % N]![j]!, v = 0.78 + 0.4 * noise(p[0] / 6 + seed, p[2] / 6); return [g[0] * v, g[1] * v, g[2] * v]; } });
}
/** The same outline with its corners knocked off. */
export const rounded = (line: V2[]): V2[] => line.flatMap((p, i): V2[] => { const q = line[(i + 1) % line.length]!; return [[mix(p[0], q[0], 0.25), mix(p[1], q[1], 0.25)], [mix(p[0], q[0], 0.75), mix(p[1], q[1], 0.75)]]; });
/** The rim of a round or, with a higher `p`, a boxy pillar. */
export const oval = (x: number, z: number, rx: number, rz: number, p = 2.6): V2[] => Array.from({ length: 16 }, (_, i): V2 => { const a = (i / 16) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), r = (Math.abs(c) ** p + Math.abs(s) ** p) ** (-1 / p); return [x + c * r * rx, z + s * r * rz]; });

export const FLAGS: readonly number[] = [0x3f7fb0, 0xf4efe4, 0xc8443a, 0x4a8a5a, 0xe8b83c];
/** One stretch of rope, three-sided. */
export const strand = (k: Kit, a: V3, b: V3, r: number) => limb(k, "rubber", [a, b], () => r * 1.15, 3, { solid: false, soup: false, crease: -0.5 });
/**
 * A line of plain little flags, blown to one side. Bullets don't stop for them, but one through a flag or the rope sends a ripple down the whole line: each flag streams out and snaps as it gets there.
 * `tied` is where on another line its far end is, and then the ripple runs on from one to the other. What comes back says where on this one a spot is.
 */
export function bunting(k: Kit, a: V3, b: V3, sag: number, tints: readonly number[] = FLAGS, size = 1, tied?: Strung) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(3, Math.round(L / (0.62 * size))),  d: V2 = [(b[0] - a[0]) / L, (b[2] - a[2]) / L], m = Math.max(4, Math.round(L / 2)), flatly = Math.hypot(d[0], d[1]); let at!: ReturnType<Kit["cable"]>, on!: ReturnType<typeof cable>;
  instead(k, () => { at = k.cable(a, b, sag, 0.01); }, (g) => { const pts = Array.from({ length: m + 1 }, (_, i) => at((tied ? m - i : i) / m)); on = cable(g, pts, (_, i) => i === 0 || i === m, (p, q) => strand(g, p, q, 0.01), { tied, far: 80, dip: 0.5, cry: ["rustle", 0.8], feel: (p, q) => strand(g, p, q, 0.05) }); });
  for (let i = 1; i < n; i++) { const p = at(i / n), w = 0.21 * size, h = 0.5 * size, blow = k.rand(0.06, 0.3) * size, x = d[1] * blow, z = -d[0] * blow; /* bare rope where it's tied, or a flag goes through whatever it's tied to */ if (i === 1 || i === n - 1) continue; hung(k, p, () => billows(k, () => { const l = luck(p, 37), tint = near(l, tints[i % tints.length]!, 0.1), Q = (u: number, t: number, o = 0): V3 => [p[0] + d[0] * w * u + x * t * t - d[1] * o, p[1] - 0.02 - h * t * (1 - 0.06 * t), p[2] + d[1] * w * u + z * t * t + d[0] * o], tail = l(0.9, 1.04); flat(k, "cloth", [Q(-1, 0), Q(-1, 0.5), Q(1, 0.5), Q(1, 0)], tint, false); flat(k, "cloth", [Q(-1, 0.5), Q(-1, l.one(5) ? 0.78 : 1), Q(1, tail), Q(1, 0.5)], near(l, tint, 0.06), false); /* a block of print, which nobody has ever stood still long enough to read */ for (const o of [-0.006, 0.006]) flat(k, "cloth", o > 0 ? [Q(-0.55, 0.14, o), Q(-0.55, 0.46, o), Q(0.55, 0.46, o), Q(0.55, 0.14, o)] : [Q(0.55, 0.14, o), Q(0.55, 0.46, o), Q(-0.55, 0.46, o), Q(-0.55, 0.14, o)], blend(tint, 0x2a2420, 0.42), false); }), { cloth: true, soft: true, strung: on(p), yoke: [d[0] / flatly, d[1] / flatly], most: 1.25, weight: 0.12, beat: 9, dies: 0.06, cry: ["rustle", 0.9] }); }
  return on;
}
/** The top of the weather, a long way down. */
export function clouds(k: Kit, y: number, far = 640) { const b = batch(k, "snow"), from = b.uv.length, e = 20, n = Math.round((far * 2) / e); k.field("snow", { x0: -far, z0: -far, step: e, nx: n, nz: n }, (x, z) => y + 9 * (noise(x / 46, z / 46) - 0.5) + 6 * (noise(x / 19 + 7, z / 19) - 0.5), (_x, _z, _y, nor) => { const v = 0.9 + 0.12 * nor[1]; return [v, v, v * 1.02]; }, { solid: false }); /* the scan is of snow you could step in. Stretched to the size of weather it has no footprints */ for (let i = from; i < b.uv.length; i++) b.uv[i] = b.uv[i]! * 0.03; }
