/** The bridge's own ironwork, where the shared parts don't fit it: rails, cable bands, sockets, joints in the road. Apart from `without` and `parapet` it's all only looked at. */
import type { Kit } from "../../kit";
import { ends, lathe, luck, own, pare, seen, sizes, squeeze, under, type Luck } from "../../parts/hand";
import { barrier, beam, paint, prism, type V2, type V3 } from "../../parts/forms";
import { placed } from "../../parts/mesh";
import { write } from "../../parts/odds";
import { flat } from "../../shapes";
import { shade } from "../../steelwork";
import type { SurfaceId } from "../../surfaces";

type Zone = readonly [x0: number, x1: number, y0: number, y1: number, z0: number, z1: number];
/** Builds, then takes away every triangle that lies whole inside one of `gaps`, for feet and bullets as well as eyes. For a rail across the way onto the next deck. */
export function without(k: Kit, gaps: readonly Zone[], make: () => void) {
  const was = sizes(k), { pos, surface, albedo, solid } = k.soup, n0 = solid.length; make();
  const inside = (p: readonly number[], q: readonly number[]) => gaps.some(([a, b, c, d, e, f]) => q.every((i) => p[i]! > a && p[i]! < b && p[i + 1]! > c && p[i + 1]! < d && p[i + 2]! > e && p[i + 2]! < f));
  for (const [s, b] of k.batches) {
    const [v0, i0] = was.get(s) ?? [0, 0], { idx } = b; let w = i0;
    for (let i = i0; i < idx.length; i += 3) { if (inside(b.pos, [idx[i]! * 3, idx[i + 1]! * 3, idx[i + 2]! * 3])) continue; for (let j = 0; j < 3; j++) idx[w++] = idx[i + j]!; }
    if (w < idx.length) { idx.length = w; squeeze(b, v0, i0); }
  }
  let w = n0; for (let i = n0; i < solid.length; i++) { if (inside(pos, [i * 9, i * 9 + 3, i * 9 + 6])) continue; if (w !== i) { for (let j = 0; j < 9; j++) pos[w * 9 + j] = pos[i * 9 + j]!; for (let j = 0; j < 3; j++) albedo[w * 3 + j] = albedo[i * 3 + j]!; surface[w] = surface[i]!; solid[w] = solid[i]!; } w++; }
  pos.length = w * 9; albedo.length = w * 3; surface.length = solid.length = w;
}

/** Builds, then stops drawing the triangles of one surface that `hidden` picks out by their corners and which way they face. Feet, bullets and the bake keep them. */
export function thin(k: Kit, s: SurfaceId, make: () => void, hidden: (p: V3, n: V3, q: V3, r: V3) => boolean) {
  const [v0, i0] = sizes(k).get(s) ?? [0, 0]; make(); const b = k.batches.get(s); if (!b) return; const { pos, nor, idx } = b, at = (i: number): V3 => { const q = idx[i]! * 3; return [pos[q]!, pos[q + 1]!, pos[q + 2]!]; }; let w = i0;
  for (let i = i0; i < idx.length; i += 3) { const q = idx[i]! * 3; if (hidden(at(i), [nor[q]!, nor[q + 1]!, nor[q + 2]!], at(i + 1), at(i + 2))) continue; for (let j = 0; j < 3; j++) idx[w++] = idx[i + j]!; }
  idx.length = w; squeeze(b, v0, i0);
}
/** Everywhere anybody can look from, and a few metres more. */
const ROOM = [[-52, 52], [-16, 50], [-175, 175]] as const;
/** For `thin`: it shows its back to all of `ROOM`, like the far side of a hill. */
export function turned(p: V3, n: V3, q: V3, r: V3) {
  const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]] as const, v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]] as const, m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], f = m[0]! * n[0] + m[1]! * n[1] + m[2]! * n[2] < 0 ? -1 : 1;
  return m.reduce((sum, a, i) => sum + Math.max(f * a * (ROOM[i]![0] - p[i]!), f * a * (ROOM[i]![1] - p[i]!)), 0) <= 0;
}
/** For `thin`, on shutters: the ends of the slats, which butt against the frame, and on the ground floor the edges that are over your head or face the ground below your eyes. */
export function slat(p: V3, n: V3, q: V3, r: V3) {
  const [a, b, c] = [0, 1, 2].map((i) => Math.max(p[i]!, q[i]!, r[i]!) - Math.min(p[i]!, q[i]!, r[i]!)) as V3, wide = Math.max(a, c), deep = Math.min(a, c); return Math.abs(n[1]) < 0.1 ? deep < 0.001 && wide < 0.0205 && b < 0.065 : deep < 0.0205 && wide > 0.2 && (n[1] > 0.9 ? p[1] > 1.9 && p[1] < 3 : n[1] < -0.9 && p[1] < 1.3);
}

// ---------------------------------------------------------------- small pieces

/** A box that's only looked at, square-edged unless told. */
export const bit = (g: Kit, s: SurfaceId, x: number, y: number, z: number, w: number, h: number, d: number, tint: number, o: Parameters<Kit["box"]>[7] = {}) => g.box(s, x, y, z, w, h, d, { bevel: 0, solid: false, tint, ...o });
/** A flat patch facing +z, two triangles. */
export const pane = (g: Kit, s: SurfaceId, x0: number, x1: number, y0: number, y1: number, z: number, tint: number) => flat(g, s, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], tint, false);
/** A flat patch facing up. */
export const floor = (g: Kit, s: SurfaceId, x0: number, x1: number, z0: number, z1: number, y: number, tint: number) => flat(g, s, [[x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]], tint, false);
/** Rivet heads in a row from `a` to `b`, standing `n` out from the plate. Four triangles each. */
export function rivets(g: Kit, a: V3, b: V3, n: V3, tint: number, step = 0.3, r = 0.028) {
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), u: V3 = [d[0] / L, d[1] / L, d[2] / L], v: V3 = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]], c = Math.max(1, Math.round(L / step));
  for (let i = 0; i <= c; i++) { const P = (p: number, q: number, o: number): V3 => [0, 1, 2].map((j) => a[j]! + (d[j]! * i) / c + u[j]! * p * r + v[j]! * q * r + n[j]! * o) as V3, top = P(0, 0, r * 0.7), ring = [P(-1, -1, 0), P(1, -1, 0), P(1, 1, 0), P(-1, 1, 0)]; for (let j = 0; j < 4; j++) flat(g, "shipPaint", [ring[j]!, ring[(j + 1) % 4]!, top], tint, false); }
}
/** A puddle, a splash or a patch with an uneven edge. `n` triangles. */
export function blot(g: Kit, l: Luck, s: SurfaceId, x: number, y: number, z: number, r: number, tint: number, n = 11, by = 0.35, long = 1) {
  const turn = l(0, 6), p0 = l(0, 6), p1 = l(0, 6), p2 = l(0, 6), ring = Array.from({ length: n }, (_, i): V3 => { const a = -(i / n) * Math.PI * 2, q = r * (1 + by * (Math.sin(a * 2 + p0) * 0.5 + Math.sin(a * 3 + p1) * 0.45 + Math.sin(a * 5 + p2) * 0.3)) * l(0.97, 1.03), u = Math.cos(a) * q * long, v = Math.sin(a) * q; return [x + u * Math.cos(turn) - v * Math.sin(turn), y, z + u * Math.sin(turn) + v * Math.cos(turn)]; });
  for (let i = 0; i < n; i++) flat(g, s, [[x, y, z], ring[i]!, ring[(i + 1) % n]!], tint, false);
}

// ---------------------------------------------------------------- the parapet

/** The rail along the footpath, `flat` metres along z from `z` with the water on the side `s`. Its bars show an edge and not a face to the path, and nobody ever sees their backs. */
export function parapet(k: Kit, s: number, x: number, y: number, z: number, long: number, tint: number, high = 1.15) {
  barrier(k, () => prism(k, paint("enamel", tint), "x", x - 0.03, x + 0.03, [[z, y], [z + long, y], [z + long, y + high], [z, y + high]]));
  seen(k, (g) => {
    const l = luck([x, y, z], 3), m = paint("enamel", tint), bars = Math.round(long / 0.36), out = (nx: number) => nx * s > 0.9;
    own(g, l, () => pare(g, () => { beam(g, m, [x, y + high, z], [x, y + high, z + long], 0.085, 0.05); beam(g, paint("enamel", shade(tint, 0.92)), [x, y + 0.13, z], [x, y + 0.13, z + long], 0.05, 0.05); }, (nx, ny, nz) => Math.abs(nz) > 0.9), 0.06);
    pare(g, () => { for (const t of [1 / 3, 2 / 3]) bit(g, "enamel", x, y - 0.05, z + long * t, 0.06, high, 0.05, tint); }, (nx, ny) => out(nx) || Math.abs(ny) > 0.9);
    for (let i = 1; i < bars; i++) { const u = z + (long * i) / bars; if (Math.abs(((i / bars) * 3) % 1) < 0.01) continue; const e = 0.021, lean = l.one(40) ? l.pick([-0.05, 0.05]) : 0, a = y + 0.12, b = y + high - 0.04, tip: V2 = [x - s * e, u]; const c = l.one(30) ? shade(tint, 0.7) : tint;
      for (const w of [-1, 1]) { const A: V3 = [x + s * e * 0.4, a, u + w * e], B: V3 = [tip[0], a, tip[1]], P = (p: V3): V3 => [p[0] + (p[1] === a ? lean * 0.4 : 0), b, p[2] + lean]; flat(g, "enamel", w * s > 0 ? [B, A, P(A), P(B)] : [A, B, P(B), P(A)], c, false); } }
    // bolted to the cover plate, and now and then somebody has left a padlock with a name on it
    if (l.one(3)) { const n = Math.floor(l(1, 5)); for (let i = 0; i < n; i++) { const u = z + (long * Math.floor(l(2, bars / 3 - 1))) / bars + 0.004, h = l(0.5, 1) * high; bit(g, "enamel", x - s * 0.035, y + h - 0.09, u, 0.024, 0.055, 0.05, l.pick([0xc8a048, 0xb8bcc0, 0xc8503c, 0x4a7ab0]), {}); bit(g, "enamel", x - s * 0.035, y + h - 0.045, u, 0.01, 0.05, 0.034, 0x9a9ea0); } }
  });
}

// ---------------------------------------------------------------- the cable

export const ROPE = 0.46;
/** The clamp a pair of hangers is slung from: two halves of a casting bolted together round the cable. The middle of the cable is at `p`, and `up` is how steeply it climbs toward +z. The walkway hides the top of it, so it isn't there, and nor are its bolts where it's too high up to see them. */
export function band(g: Kit, p: V3, up: number, tint: number) {
  const near = p[1] < 9;
  placed(g, p, 0, () => {
    const R = ROPE + 0.055, H = 0.3, N = near ? 7 : 5, a0 = Math.PI * 0.9, a1 = Math.PI * 2.1, at = (i: number, r: number, z: number): V3 => { const a = a0 + ((a1 - a0) * i) / N; return [Math.cos(a) * r, Math.sin(a) * r, z]; };
    for (let i = 0; i < N; i++) { const n = [i, i + 1].map((j): V3 => at(j, 1, 0)); g.poly("shipPaint", [at(i, R, H), at(i, R, -H), at(i + 1, R, -H), at(i + 1, R, H)], [n[0]!, n[0]!, n[1]!, n[1]!], [[0, H], [0, -H], [0.2, -H], [0.2, H]], tint, false, false); for (const e of [-1, 1]) { const q = [at(i, ROPE - 0.02, e * H), at(i, R, e * H), at(i + 1, R, e * H), at(i + 1, ROPE - 0.02, e * H)]; flat(g, "shipPaint", e > 0 ? q : q.reverse(), shade(tint, 1.12), false); } }
    for (const e of [-1, 1]) { bit(g, "shipPaint", e * (R + 0.055), 0.02, 0, 0.15, 0.11, H * 2, tint); if (near) pare(g, () => { for (const z of [-0.17, 0.17]) bit(g, "enamel", e * (R + 0.075), -0.03, z, 0.05, 0.21, 0.05, 0xb8b4ac, { yaw: 0.4 }); }, ends); }
    // the lugs the ropes are pinned to
    for (const e of [-0.22, 0.22]) { bit(g, "shipPaint", e, -R - 0.13, -(R + 0.05) * Math.tan(up), 0.035, 0.22, 0.2, shade(tint, 0.9), { pitch: up }); if (near) bit(g, "enamel", e, -R - 0.12, -(R + 0.1) * Math.tan(up), 0.13, 0.05, 0.05, 0xc8c4bc, { pitch: up }); }
  }, { pitch: -up });
}
/** Where a pair of hangers comes down to the footpath: two cast cones on a plate, with a nut at each corner. */
export function sockets(g: Kit, l: Luck, x: number, y: number, z: number, tint: number) {
  own(g, l, () => {
    pare(g, () => { bit(g, "shipPaint", x, y, z, 0.86, 0.05, 0.46, tint); for (const a of [-0.37, 0.37]) for (const b of [-0.17, 0.17]) bit(g, "enamel", x + a, y + 0.05, z + b, 0.055, 0.05, 0.055, 0x9a948c, { yaw: 0.3 }); bit(g, "shipPaint", x, y + 0.05, z, 0.62, 0.1, 0.07, shade(tint, 0.9)); }, under);
    for (const e of [-0.22, 0.22]) { lathe(g, "shipPaint", [x + e, y + 0.05, z], [[0.115, 0], [0.1, 0.11], [0.05, 0.44], [0.03, 0.5]], { seg: 6, tint: shade(tint, 1.08) }); pare(g, () => bit(g, "enamel", x + e, y + 0.19, z, 0.06, 0.06, 0.26, 0xb8b4ac), under); }
  }, 0.1);
}
/** A finger joint across the road from `x0` to `x1`: two combs of steel that slide between each other as the bridge grows and shrinks. */
export function fingers(g: Kit, x0: number, x1: number, z: number, y: number) {
  const n = Math.round((x1 - x0) / 0.42), w = (x1 - x0) / n, W = 0.24; floor(g, "rubber", x0, x1, z - W, z + W, y, 0x121110);
  for (const e of [-1, 1]) { floor(g, "plating", x0, x1, Math.min(z + e * W, z + e * 0.12), Math.max(z + e * W, z + e * 0.12), y + 0.008, 0x9a9c98); for (let i = 0; i < n; i++) { const u = x0 + (i + (e > 0 ? 0.25 : 0.75)) * w, a = w * 0.21, b = w * 0.15, q: V3[] = [[u - a, y + 0.008, z + e * 0.12], [u + a, y + 0.008, z + e * 0.12], [u + b, y + 0.008, z - e * 0.08], [u - b, y + 0.008, z - e * 0.08]]; flat(g, "plating", e > 0 ? q : q.reverse(), i % 5 ? 0x9a9c98 : 0x86827a, false); } }
}
/** A grating by the kerb that the rain goes down, with what the rain brought. */
export function gully(g: Kit, l: Luck, x: number, z: number) {
  floor(g, "rubber", x - 0.2, x + 0.2, z - 0.28, z + 0.28, 0.009, 0x161514); pare(g, () => { for (const e of [-1, 1]) { bit(g, "plating", x + e * 0.2, 0, z, 0.05, 0.022, 0.6, 0x8a8680); bit(g, "plating", x, 0, z + e * 0.28, 0.4, 0.022, 0.05, 0x8a8680); } }, under); for (let i = 0; i < 6; i++) floor(g, "plating", x - 0.18, x + 0.18, z - 0.2175 + i * 0.08, z - 0.1825 + i * 0.08, 0.018, 0x7a766e);
  for (let i = 0; i < 5; i++) { const a = l(0, 6), u = x + l(-0.3, 0.3), v = z + l(-0.5, 0.5); flat(g, "cloth", [[u, 0.026, v], [u + Math.cos(a) * 0.09, 0.03, v - Math.sin(a) * 0.09], [u + Math.cos(a + 0.8) * 0.07, 0.027, v - Math.sin(a + 0.8) * 0.07]], l.pick([0x8a6a30, 0x6a5a34, 0xa8843c]), false); }
}
/** A number somebody stencilled, `high` metres. `n` is the way the wall faces. */
export const stencil = (g: Kit, l: Luck, text: string, at: V3, n: V2, high: number, tint: number) => write(g, text, [at[0] + n[0] * 0.006, at[1], at[2] + n[1] * 0.006], [n[1], 0, -n[0]], [0, 1, 0], high, tint, { middle: true, l, s: "paint" });
