/** Tidies up what the shared parts have drawn: ground that shows through floors, faces nobody can see, and paint that reads as the wrong thing. Only the picture changes. */
import type { Batch, Kit } from "../../kit";
import type { V2, V3 } from "../../parts/mesh";
import { batch, cross, unit } from "../../parts/mesh";
import { sizes, squeeze } from "../../parts/hand";
import { surfaceOf, type SurfaceId } from "../../surfaces";

const box = (h: readonly V2[]) => [Math.min(...h.map((p) => p[0])), Math.max(...h.map((p) => p[0])), Math.min(...h.map((p) => p[1])), Math.max(...h.map((p) => p[1]))] as const;
/** Part of the way from corner `a` to corner `b`, as a corner of its own. */
function between(b: Batch, a: number, c: number, t: number): number {
  const mid = (xs: number[], n: number) => { for (let j = 0; j < n; j++) xs.push(xs[a * n + j]! + (xs[c * n + j]! - xs[a * n + j]!) * t); };
  mid(b.pos, 3); mid(b.nor, 3); mid(b.uv, 2); mid(b.col, 3); if (b.fade) mid(b.fade, 1); return b.pos.length / 3 - 1;
}
/** Cuts these outlines, none of them hollow, out of the ground that's been drawn so far. Whoever walks there still has ground under the floor. */
export function cutOut(k: Kit, holes: readonly (readonly V2[])[]) {
  const all = holes.map((h) => ({ h, b: box(h), way: Math.sign(h.reduce((s, p, i) => { const q = h[(i + 1) % h.length]!; return s + p[0] * q[1] - q[0] * p[1]; }, 0)) }));
  for (const b of k.batches.values()) {
    const { pos, idx } = b, n = idx.length; let w = 0; const more: number[] = [];
    for (let i = 0; i < n; i += 3) {
      const A = idx[i]!, B = idx[i + 1]!, C = idx[i + 2]!, xa = pos[A * 3]!, xb = pos[B * 3]!, xc = pos[C * 3]!, za = pos[A * 3 + 2]!, zb = pos[B * 3 + 2]!, zc = pos[C * 3 + 2]!; const lx = Math.min(xa, xb, xc), hx = Math.max(xa, xb, xc), lz = Math.min(za, zb, zc), hz = Math.max(za, zb, zc); let left: number[][] | null = null;
      for (const { h, b: [x0, x1, z0, z1], way } of all) {
        if (hx <= x0 || lx >= x1 || hz <= z0 || lz >= z1) continue; const next: number[][] = [];
        for (const piece of left ?? [[A, B, C]]) { let rest = piece;
          for (let e = 0; e < h.length && rest.length > 2; e++) { const p = h[e]!, q = h[(e + 1) % h.length]!, L = Math.hypot(q[0] - p[0], q[1] - p[1]), far = rest.map((v) => (-way * ((q[0] - p[0]) * (pos[v * 3 + 2]! - p[1]) - (q[1] - p[1]) * (pos[v * 3]! - p[0]))) / L), out: number[] = [], within: number[] = [];
            rest.forEach((v, j) => { const m = (j + 1) % rest.length, d = far[j]!, g = far[m]!; if (d > -1e-5) out.push(v); if (d < 1e-5) within.push(v); if ((d > 1e-5 && g < -1e-5) || (d < -1e-5 && g > 1e-5)) { const c = between(b, v, rest[m]!, d / (d - g)); out.push(c); within.push(c); } });
            if (far.some((d) => d > 1e-5) && out.length > 2) next.push(out); rest = far.some((d) => d < -1e-5) ? within : []; } }
        left = next;
      }
      if (!left) { idx[w++] = A; idx[w++] = B; idx[w++] = C; } else for (const p of left) for (let j = 1; j + 1 < p.length; j++) more.push(p[0]!, p[j]!, p[j + 1]!);
    }
    idx.length = w; for (const v of more) idx.push(v);
  }
}
/** Takes the ground out of these squares altogether, whose edges must lie on its grid. */
export function dig(k: Kit, holes: readonly (readonly [number, number, number, number])[]) {
  const within = (x: number, z: number) => holes.some(([a, b, c, d]) => x > a && x < b && z > c && z < d), s = k.soup, { pos, albedo } = s; let w = 0;
  for (let t = 0; t < s.solid.length; t++) {
    const i = t * 9; if (within((pos[i]! + pos[i + 3]! + pos[i + 6]!) / 3, (pos[i + 2]! + pos[i + 5]! + pos[i + 8]!) / 3)) continue;
    if (w !== t) { for (let j = 0; j < 9; j++) pos[w * 9 + j] = pos[i + j]!; for (let j = 0; j < 3; j++) albedo[w * 3 + j] = albedo[t * 3 + j]!; s.surface[w] = s.surface[t]!; s.solid[w] = s.solid[t]!; } w++;
  }
  pos.length = w * 9; albedo.length = w * 3; s.surface.length = s.solid.length = w;
}

/** Builds, then takes away whichever of its triangles on `s` the test picks out, given their corners and the way they face. */
export function strip<T>(k: Kit, only: SurfaceId, make: () => T, gone: (a: V3, b: V3, c: V3, n: V3) => boolean): T {
  const was = sizes(k).get(only) ?? [0, 0], out = make(), b = k.batches.get(only); if (!b || b.fade) return out; const { idx, pos, nor } = b, at = (v: number): V3 => [pos[v * 3]!, pos[v * 3 + 1]!, pos[v * 3 + 2]!]; let w = was[1];
  for (let i = was[1]; i < idx.length; i += 3) { const q = idx[i]! * 3; if (gone(at(idx[i]!), at(idx[i + 1]!), at(idx[i + 2]!), [nor[q]!, nor[q + 1]!, nor[q + 2]!])) continue; for (let j = 0; j < 3; j++) idx[w++] = idx[i + j]!; }
  idx.length = w; squeeze(b, was[0], was[1]); return out;
}
/** `strip` on every surface but ground, by the middle of each triangle. */
export function pick<T>(k: Kit, make: () => T, gone: (p: V3, n: V3, /** which way it really faces: a chamfer goes by the normal of the side it's on */ face: () => V3) => boolean): T {
  const was = sizes(k), out = make(), p: V3 = [0, 0, 0], n: V3 = [0, 0, 0];
  for (const [s, b] of k.batches) { const [v0, i0] = was.get(s) ?? [0, 0], { idx, pos, nor } = b; if (b.fade || idx.length === i0) continue; let w = i0;
    let u = 0, v = 0, q = 0; const face = () => unit(cross([pos[v]! - pos[u]!, pos[v + 1]! - pos[u + 1]!, pos[v + 2]! - pos[u + 2]!], [pos[q]! - pos[u]!, pos[q + 1]! - pos[u + 1]!, pos[q + 2]! - pos[u + 2]!]));
    for (let i = i0; i < idx.length; i += 3) { u = idx[i]! * 3; v = idx[i + 1]! * 3; q = idx[i + 2]! * 3; for (let j = 0; j < 3; j++) { p[j] = (pos[u + j]! + pos[v + j]! + pos[q + j]!) / 3; n[j] = nor[u + j]!; } if (gone(p, n, face)) continue; for (let j = 0; j < 3; j++) idx[w++] = idx[i + j]!; }
    if (w < idx.length) { idx.length = w; squeeze(b, v0, i0); } }
  return out;
}
/** Builds a wall in pieces along a straight line, without what only the pieces see of each other, or their undersides. */
export function wallAlong(k: Kit, line: readonly V2[], make: () => void, /** its stones stand far enough apart to see their chamfers */ apart = false) {
  const a = line[0]!, b = line[line.length - 1]!, L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L] as const;
  pick(k, make, (p, n, face) => { if (n[1] < -0.3) return true; if (Math.abs(n[0] * d[0] + n[2] * d[1]) < 0.93) return false; const f = apart ? face() : n; if (f[1] > -0.3 && Math.abs(f[0] * d[0] + f[2] * d[1]) < 0.93) return false; const t = (p[0] - a[0]) * d[0] + (p[2] - a[1]) * d[1]; return t > 0.12 && t < L - 0.12; });
}
/** Builds a house with dressed stones at its corners, without the side of each stone that lies on the next and is turned from the eye. */
export const quoined = <T>(k: Kit, [x0, x1, z0, z1]: readonly [number, number, number, number], y: number, top: number, make: () => T): T => pick(k, make, (p, n) => Math.min(Math.abs(p[0] - x0), Math.abs(p[0] - x1)) < 0.54 && Math.min(Math.abs(p[2] - z0), Math.abs(p[2] - z1)) < 0.54 && p[1] < top && (p[0] < x0 || p[0] > x1 || p[2] < z0 || p[2] > z1) && (p[1] > y + 1.8 ? n[1] > 0.3 : n[1] < -0.3));
/** Builds a stair climbing along `dx,dz`, without the backs of its nosings, which are let into the steps. */
export const climbing = <T>(k: Kit, dx: number, dz: number, make: () => T): T => pick(k, make, (_p, n) => n[1] > -0.3 && n[0] * dx + n[2] * dz > 0.6);
/** The ends of shutter slats and window bars, which run into the frame round them: thickness, then height. */
const ENDS = [[0.02, 0.06], [0.03, 0.05], [0.05, 0.06], [0.06, 0.07], [0.07, 0.08]] as const;
/** Builds a house without the ends of its slats and glazing bars, which nobody can see into the frames for, and without the side of each slat that's turned from the eye: over your head it's the top of it. `y` is the ground. */
export const joined = <T>(k: Kit, y: number, make: () => T): T => strip(k, "enamel", make, (a, b, c, n) => {
  const p = (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2, q = (b[0] - c[0]) ** 2 + (b[1] - c[1]) ** 2 + (b[2] - c[2]) ** 2, r = (a[0] - c[0]) ** 2 + (a[1] - c[1]) ** 2 + (a[2] - c[2]) ** 2, long = Math.max(p, q, r); if (Math.abs(n[1]) > 0.95 && Math.abs(Math.min(p, q, r) - 0.0004) < 0.00005) return a[1] > y + 1.7 === n[1] > 0; if (long > 0.0114) return false;
  const lo = Math.sqrt(Math.min(p, q, r)), hi = Math.sqrt(p + q + r - long - Math.min(p, q, r)); return ENDS.some(([s, t]) => Math.abs(lo - s) < 0.002 && Math.abs(hi - t) < 0.002);
});
/** Everything drawn on one surface goes over to another, at the size the other is scanned at. */
export function repaint(k: Kit, from: SurfaceId, to: SurfaceId) {
  const a = k.batches.get(from); if (!a) return; const b = batch(k, to), base = b.pos.length / 3, f = surfaceOf(from).tile / surfaceOf(to).tile;
  for (const v of a.pos) b.pos.push(v); for (const v of a.nor) b.nor.push(v); for (const v of a.col) b.col.push(v); for (const v of a.uv) b.uv.push(v * f); for (const v of a.idx) b.idx.push(v + base); if (b.fade) for (let i = 0; i < a.pos.length / 3; i++) b.fade.push(2); k.batches.delete(from);
}
/** Those faces on one surface that the test picks go over to another, in the colour given. */
export function regrain(k: Kit, from: SurfaceId, to: SurfaceId, tint: V3, which: (p: V3, n: V3) => boolean) {
  const a = k.batches.get(from); if (!a) return; const b = batch(k, to), f = surfaceOf(from).tile / surfaceOf(to).tile, { idx, pos, nor, uv } = a, p: V3 = [0, 0, 0], n: V3 = [0, 0, 0]; let w = 0;
  for (let i = 0; i < idx.length; i += 3) {
    const x = idx[i]!, y = idx[i + 1]!, z = idx[i + 2]!; for (let j = 0; j < 3; j++) { p[j] = (pos[x * 3 + j]! + pos[y * 3 + j]! + pos[z * 3 + j]!) / 3; n[j] = nor[x * 3 + j]!; } if (!which(p, n)) { idx[w++] = x; idx[w++] = y; idx[w++] = z; continue; }
    for (const v of [x, y, z]) { b.idx.push(b.pos.length / 3); for (let j = 0; j < 3; j++) { b.pos.push(pos[v * 3 + j]!); b.nor.push(nor[v * 3 + j]!); b.col.push(tint[j]!); } b.uv.push(uv[v * 2]! * f, uv[v * 2 + 1]! * f); if (b.fade) b.fade.push(2); }
  } idx.length = w;
}
/** Where two faces of the parts lie in one plane and would flicker, the one on `s` through each of these points goes 4 mm into what it belongs to. */
export function settle(k: Kit, spots: readonly (readonly [SurfaceId, readonly V3[]])[]) {
  // one look at each surface for whatever is near any of its points, then the points in their order
  const near = new Map<SurfaceId, number[]>(); for (const [s] of spots) { const b = k.batches.get(s); if (!b || near.has(s)) continue; const { pos, idx } = b, all = spots.filter((o) => o[0] === s).flatMap((o) => o[1]).sort((c, d) => c[0] - d[0]), N = all.length, xs = all.map((p) => p[0]), ys = all.map((p) => p[1]), zs = all.map((p) => p[2]), found: number[] = [];
    for (let i = 0; i < idx.length; i += 3) { const u = idx[i]! * 3, v = idx[i + 1]! * 3, w = idx[i + 2]! * 3, a = pos[u]!, c = pos[v]!, d = pos[w]!, x0 = (a < c ? (a < d ? a : d) : c < d ? c : d) - 0.02, x1 = (a > c ? (a > d ? a : d) : c > d ? c : d) + 0.02;
      for (let e = 0; e < N; e++) { const x = xs[e]!; if (x < x0) continue; if (x > x1) break; const y = ys[e]!, z = zs[e]!, y0 = pos[u + 1]! - y, y1 = pos[v + 1]! - y, y2 = pos[w + 1]! - y, z0 = pos[u + 2]! - z, z1 = pos[v + 2]! - z, z2 = pos[w + 2]! - z; if ((y0 > 0.02 && y1 > 0.02 && y2 > 0.02) || (y0 < -0.02 && y1 < -0.02 && y2 < -0.02) || (z0 > 0.02 && z1 > 0.02 && z2 > 0.02) || (z0 < -0.02 && z1 < -0.02 && z2 < -0.02)) continue; found.push(i); break; } }
    near.set(s, found); }
  for (const [s, at] of spots) { const b = k.batches.get(s); if (!b) continue; const { pos, idx } = b, left = new Set(at);
    for (const i of near.get(s)!) { const u = idx[i]! * 3, v = idx[i + 1]! * 3, w = idx[i + 2]! * 3, ux = pos[u]!, uy = pos[u + 1]!, uz = pos[u + 2]!, n = unit(cross([pos[v]! - ux, pos[v + 1]! - uy, pos[v + 2]! - uz], [pos[w]! - ux, pos[w + 1]! - uy, pos[w + 2]! - uz])), X = Math.abs(n[0]) > 0.7 ? 1 : 0, Y = Math.abs(n[1]) > 0.7 ? 2 : X ? 2 : 1;
      for (const p of left) { if (Math.abs((p[0] - ux) * n[0] + (p[1] - uy) * n[1] + (p[2] - uz) * n[2]) > 0.0009) continue; const side = (c: number, d: number) => (pos[d + X]! - pos[c + X]!) * (p[Y]! - pos[c + Y]!) - (pos[d + Y]! - pos[c + Y]!) * (p[X]! - pos[c + X]!), A = side(u, v), B = side(v, w), C = side(w, u);
        if (Math.min(A, B, C) < -1e-6 && Math.max(A, B, C) > 1e-6) continue; left.delete(p);
        // and the other half of its square with it
        const all = new Set([u, v, w]); for (let j = Math.max(0, i - 3); j < Math.min(idx.length, i + 6); j += 3) { const o = [idx[j]! * 3, idx[j + 1]! * 3, idx[j + 2]! * 3]; if (o.filter((c) => all.has(c)).length > 1) for (const c of o) all.add(c); } for (const c of all) for (let j = 0; j < 3; j++) pos[c + j]! -= n[j]! * 0.004; break; } }
  }
}
/** For `pare`: the underside of loose stones and copings, and the edge that rounds it off. */
export const below = (_x: number, y: number) => y < -0.3;
/** The specks that close the corners of a chamfer a centimetre and a half wide: smaller than a pixel from two paces, and eight to a stone. */
export function specks(k: Kit, on: readonly SurfaceId[]) {
  for (const s of on) { const b = k.batches.get(s); if (!b || b.fade) continue; const { idx, pos } = b, d = (u: number, v: number) => (pos[u]! - pos[v]!) ** 2 + (pos[u + 1]! - pos[v + 1]!) ** 2 + (pos[u + 2]! - pos[v + 2]!) ** 2, most = 0.0215 ** 2; let w = 0;
    for (let i = 0; i < idx.length; i += 3) { const x = idx[i]! * 3, y = idx[i + 1]! * 3, z = idx[i + 2]! * 3; if (d(x, y) < most && d(y, z) < most && d(x, z) < most) continue; idx[w++] = idx[i]!; idx[w++] = idx[i + 1]!; idx[w++] = idx[i + 2]!; } idx.length = w; }
}
/** Faces that lie on top of another within a millimetre and would flicker from across the map: a point on each, for `settle`. `tools/flicker.ts` finds them. */
export const TWICE: Parameters<typeof settle>[1] = [
  ["blocks", [[-25.675, 4.627, -13.219], [-21.944, 4.528, -9.925], [-21.524, 5.036, -9.925], [-20.474, 5.043, -9.925], [-20.071, 4.531, -9.925], [-16.325, 4.625, -22.198], [-16.325, 4.627, -20.619], [-16.325, 5.038, -21.832], [-16.325, 5.061, -20.958], [-14.883, 10.8, -12.34], [-14.532, 5.55, -10.576], [-14.532, 9.75, -10.576], [-12.626, 4.5, -9.555], [-12.626, 8.7, -9.555], [-12.455, 3.45, -12.891], [-11.555, 7.65, -12.174]]],
  ["cloth", [[-11.532, 3.257, -56.381], [-11.513, 3.257, -56.314], [-1.088, 1.866, -24.252], [-1.058, 1.866, -24.329], [-0.954, 1.862, -24.328]]],
  ["enamel", [[-29.36, 6.525, -56.24], [-29.32, 6.525, -56.24], [-1.31, 10.183, 46.97], [1.31, 10.183, 46.97], [2.94, 6.425, -68.18], [2.94, 6.425, -68.14], [18.75, 3.95, -55.925], [20.844, 4.241, -55.953], [20.864, 4.326, -55.935], [20.979, 3.93, -55.925]]],
  ["greyRock", [[-28.623, 3.416, -22.001], [-28.36, 3.422, -11.996], [-13.455, 3.421, -22.969], [-13.316, 3.42, -22.983], [-13.085, 3.42, -18.388]]],
  ["limewash", [[-13.68, 8.362, 50.512], [-5.488, 8.362, 59.68], [-1.843, 3.9, -46.55], [-1.843, 3.9, -43.85], [-1.678, 4.273, -46.55], [-1.678, 4.273, -43.85], [-0.619, 8.365, 48.32], [0.823, 9.26, 47.932], [1.713, 4.292, -46.55], [1.713, 4.292, -43.85], [1.849, 3.905, -46.55], [1.849, 3.905, -43.85]]],
  ["ochre", [[-13.68, 14.744, 53.002], [-12.873, 14.9, 53.009], [-12.38, 14.744, 53.002], [22.3, 6.963, -59.29], [22.793, 7.7, -59.293], [23.5, 6.963, -59.29]]],
  ["paint", [[-4.497, 7.802, 56.197], [1.995, 7.934, 59.627], [5.497, 7.804, 53.387], [5.704, 8.367, 55.596]]],
  ["parquet", [[-13.037, 12.541, 53.972]]],
  ["sandstone", [[-14.226, 3.92, 15.685], [-14.091, 3.92, 15.633], [25.775, 3.92, 15.685], [25.909, 3.92, 15.633]]],
  ["wood", [[-39.805, 6.825, 46.06], [-39.715, 6.825, 46.06], [-4.666, 8.2, 57.721], [-4.666, 11.6, 51.121], [-4.534, 8.2, 50.279], [-4.532, 7.201, 49.725], [-4.532, 7.201, 51.075], [-4.532, 7.201, 56.925], [-4.532, 7.201, 58.275], [-4.532, 10.601, 50.325], [-4.532, 10.601, 51.675], [-4.066, 4.6, -62.279], [-3.933, 3.361, -61.725], [-3.933, 3.601, -63.075], [-1.877, 7.034, 48.44], [5.534, 11.6, 54.721], [5.668, 7.201, 50.725], [5.668, 7.201, 52.075], [5.668, 10.601, 53.925], [5.668, 10.601, 55.275], [16.027, 3.785, -56.52], [24.09, 0.397, -4.366], [24.09, 0.397, -3.452], [25.91, 0.397, -3.452]]],
  ["blocks", [[-25.675, 4.625, -14.798]]],
  ["cloth", [[-1.059, 1.862, -24.33]]],
  ["enamel", [[20.969, 4.134, -55.935]]],
  ["limewash", [[-1.678, 4.273, -46.546], [-1.678, 4.273, -43.854], [1.849, 3.905, -46.546], [1.849, 3.905, -43.854]]],
  ["wood", [[-4.668, 7.088, 49.725], [-4.668, 7.088, 51.075], [-4.668, 7.088, 56.925], [-4.668, 7.088, 58.275], [-4.668, 10.488, 50.325], [-4.068, 3.486, -63.075], [-4.068, 3.486, -61.725], [5.532, 10.488, 53.925], [24.094, 0.373, -2.637], [24.094, 0.397, -3.148], [25.906, 0.397, -3.148], [25.906, 0.397, -2.541]]],
  ["enamel", [[20.969, 3.814, -55.935]]],
  ["enamel", [[20.864, 3.686, -55.935]]],
];
