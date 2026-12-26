import type { Kit } from "../../kit";
import { beam, paint, solid, type Face, type V2, type V3, on, spot } from "../../parts/forms";
import { noise, skin } from "../../parts/mesh";
import { place } from "../../parts/plan";

const SNOW = paint("snow");

/** Shovelled snow between two spots: a waist-high bank to crouch behind, rounded off at both ends so nobody catches on it. */
export function bank(k: Kit, a: V2, b: V2, y = 0, high = 0.95, w = 1.5) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(4, Math.round(L / 0.45)), s = k.rand(0, 90);
  place(k, { x: a[0], y, z: a[1], yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) }, () => {
    const P = Array.from({ length: 9 }, (_, j) => Array.from({ length: n + 1 }, (_, i): V3 => { const t = i / n, end = Math.min(1, Math.min(t, 1 - t) * n * 0.42), up = Math.sqrt(end * (2 - end)), u = 1 - (j / 4), wob = 0.86 + 0.24 * noise(t * L * 1.1 + s, j * 0.7); return [u * (w / 2) * (0.35 + 0.65 * up) * (0.94 + 0.12 * noise(t * L + s, u > 0 ? 3 : 8)), -0.05 + (high + 0.05) * (0.1 + 0.9 * up) * Math.max(0, 1 - Math.abs(u) ** 3.2) * (Math.abs(u) < 0.6 ? wob * 1.02 : 1), t * L]; }));
    skin(k, "snow", P, { crease: -1 });
  });
}
/** Trodden snow over stone: flat, ragged at the edge, too thin to feel. */
export function patch(k: Kit, x: number, y: number, z: number, rx: number, rz: number, yaw = 0) {
  const n = 18, s = k.rand(0, 90), h = 0.03 + k.rand(0, 0.012); place(k, { x, y, z, yaw }, () => { const ring = (q: number, up: number) => Array.from({ length: n + 1 }, (_, i): V3 => { const a = ((i % n) / n) * Math.PI * 2, r = q * (0.72 + 0.5 * noise(Math.cos(a) * 1.7 + s, Math.sin(a) * 1.7)); return [Math.cos(a) * r * rx, up, Math.sin(a) * r * rz]; }); skin(k, "snow", [ring(1, -0.02), ring(0.88, h * 0.8), ring(0.02, h)], { solid: false, crease: 0.1 }); });
}
/** A soft heap, for corners and the feet of walls. Too low to stop anybody. */
export function drift(k: Kit, x: number, y: number, z: number, r = 1, squash = 0.3) { k.dome("snow", x, y - 0.04, z, r, squash, 0xffffff, false); }
/** Snow lying on two slopes, short of the eaves so the tiles show. The numbers are the roof's own. */
export function snowGable(k: Kit, r: { x0: number; x1: number; z0: number; z1: number; y: number; pitch: number; over: number; ridge: "x" | "z" }, thick = 0.13) {
  const X = r.ridge === "x", half = (X ? r.z1 - r.z0 : r.x1 - r.x0) / 2, mid = X ? (r.z0 + r.z1) / 2 : (r.x0 + r.x1) / 2, [a, b] = X ? [r.x0, r.x1] : [r.z0, r.z1], reach = half + r.over - 0.32, top = r.y + half * r.pitch + 0.15, n = Math.max(2, Math.round((b - a) / 1.9)), at = (c: number, u: number, h: number): V3 => (X ? [c, h, mid + u] : [mid + u, h, c]);
  // the lower edge wanders, as it does when some has slid off
  for (const e of [-1, 1]) { const lip = Array.from({ length: n + 1 }, () => reach - k.rand(0, 0.35)); for (let i = 0; i < n; i++) { const c0 = a - 0.4 + ((b - a + 0.8) * i) / n, c1 = a - 0.4 + ((b - a + 0.8) * (i + 1)) / n, u0 = e * lip[i]!, u1 = e * lip[i + 1]!, q = (c: number, u: number, up: number) => at(c, u, top - Math.abs(u) * r.pitch + up); solid(k, SNOW, [[q(c0, 0, thick), q(c1, 0, thick), q(c1, u1, thick), q(c0, u0, thick)], [q(c0, 0, 0), q(c1, 0, 0), q(c1, u1, 0), q(c0, u0, 0)], [q(c0, u0, 0), q(c1, u1, 0), q(c1, u1, thick), q(c0, u0, thick)], [q(c0, 0, 0), q(c0, u0, 0), q(c0, u0, thick), q(c0, 0, thick)], [q(c1, 0, 0), q(c1, u1, 0), q(c1, u1, thick), q(c1, 0, thick)]]); } }
}
/** The same for a roof with four slopes. Hand it what you handed `hipRoof`. */
export function snowHip(k: Kit, r: { x0: number; x1: number; z0: number; z1: number; y: number; pitch: number; over: number }, back = 0.4, thick = 0.1) {
  const o = r.over - back, [x0, x1, z0, z1] = [r.x0 - o, r.x1 + o, r.z0 - o, r.z1 + o], half = Math.min(x1 - x0, z1 - z0) / 2, lo = r.y + 0.12 + back * r.pitch + thick, top = lo + half * r.pitch, X = x1 - x0 >= z1 - z0, a: V3 = X ? [x0 + half, top, (z0 + z1) / 2] : [(x0 + x1) / 2, top, z0 + half], b: V3 = X ? [Math.max(x0 + half, x1 - half), top, (z0 + z1) / 2] : [(x0 + x1) / 2, top, Math.max(z0 + half, z1 - half)], C = (y: number): V3[] => [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], [c, d] = [C(lo) as [V3, V3, V3, V3], C(lo - thick * 1.5) as [V3, V3, V3, V3]];
  solid(k, SNOW, [...(X ? [[c[0], a, c[3]], [c[1], b, c[2]], [c[0], c[1], b, a], [c[3], c[2], b, a]] : [[c[0], a, c[1]], [c[3], b, c[2]], [c[0], c[3], b, a], [c[1], c[2], b, a]]), d, ...[0, 1, 2, 3].map((i) => [c[i]!, c[(i + 1) % 4]!, d[(i + 1) % 4]!, d[i]!])]);
}
/** Icicles under an edge at height `y`, `o` out from a wall. */
export function icicles(f: Face, a: number, b: number, y: number, o = 0.2, n = Math.round((b - a) * 1.6)) {
  for (let i = 0; i < n; i++) { const u = f.k.rand(a, b), L = f.k.rand(0.15, 0.6), p = spot(f, u, y - L, o); f.k.cyl("packIce", p[0], p[1], p[2], 0.004, 0.035, L, 5, { solid: false, caps: false, tint: 0xe8f6ff }); }
}
/** A line of snow along the top of something. */
export const cap = (f: Face, a: number, b: number, y: number, o: number, deep: number, high = 0.1) => on(f, "snow", (a + b) / 2, y, o, b - a, high, deep, { bevel: 0.04 });
/** A strip of colour pegged between two spots, in little triangles. */
export function bunting(k: Kit, a: V3, b: V3, tints: number[], sag = 0.5) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.round(L / 0.55), p = k.cable(a, b, sag, 0.009), d = [(b[0] - a[0]) / L, 0, (b[2] - a[2]) / L];
  for (let i = 1; i < n; i++) { const q = p(i / n), t: V3[] = [[q[0] - d[0]! * 0.17, q[1], q[2] - d[2]! * 0.17], [q[0] + d[0]! * 0.17, q[1], q[2] + d[2]! * 0.17], [q[0], q[1] - 0.36, q[2]]]; k.poly("cloth", t, [-d[2]!, 0, d[0]!], [[0, 0], [0.3, 0], [0.15, 0.36]], tints[i % tints.length]!, false, false); }
}
/** A sledge with something tied on it. */
export function sledge(k: Kit, x: number, y: number, z: number, yaw: number, load: "wood" | "sacks" | null = "wood") {
  const m = paint("wood", 0xb8875c); place(k, { x, y, z, yaw }, () => { for (const e of [-0.36, 0.36]) { beam(k, m, [e, 0.04, -0.9], [e, 0.04, 0.8], 0.06, 0.07); beam(k, m, [e, 0.04, 0.8], [e, 0.36, 1.15], 0.06, 0.07); for (const q of [-0.6, 0.1, 0.6]) k.box("wood", e, 0.05, q, 0.05, 0.25, 0.05, { solid: false, bevel: 0, tint: m.tint }); } for (let i = 0; i < 4; i++) k.box("woodLight", -0.3 + i * 0.2, 0.3, -0.05, 0.17, 0.04, 1.75, { solid: false, bevel: 0, tint: 0xd8b890 }); if (load === "wood") for (let i = 0; i < 7; i++) k.cyl("bark", -0.24 + (i % 4) * 0.16 + (i > 3 ? 0.08 : 0), 0.42 + (i > 3 ? 0.14 : 0), -0.75, 0.08, 0.08, 1.3, 7, { pitch: Math.PI / 2, solid: false, tint: 0xc8a888 }); if (load === "sacks") for (const q of [-0.5, 0.2]) k.sack("cloth", 0, 0.33, q, 0.8, 0.36, 0.6, 0.1, 0xc8b48c); });
}
