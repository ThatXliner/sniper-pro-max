/** Takes away the faces in Crossing Guard that nobody can get to see, which pays for the small things people do. The bake and everybody's feet keep them. */
import type { Kit } from "../../kit";
import { surfaceOf } from "../../surfaces";

export interface Thin { min: readonly number[]; max: readonly number[]; /** which way the sun is, which still needs the faces it lands on */ sun: readonly number[]; /** houses: x from and to, z from and to, and how thick their walls are. What's flat against a wall has its back to it */ houses: readonly (readonly [number, number, number, number, number])[]; /** the highest floor at or under this spot. Null where nothing goes */ floor: (x: number, y: number, z: number) => number | null }
/** Lower than anybody's eyes get, sliding included. */
const EYES = 0.4;

/** Boxes get square edges where a rounded one would never show: across the wall round the map, and on bars so thin the rounding is about a centimetre. Feet and the bake always had square ones. */
export function square(k: Kit, x0: number, x1: number, z1: number) {
  const box = k.box.bind(k); k.box = (s, x, y, z, w, h, d, o = {}) => box(s, x, y, z, w, h, d, Math.min(o.bevel ?? 0.025, w / 4, h / 4, d / 4) < (s === "enamel" || Math.min(w, h, d) * 6 < Math.max(w, h, d) ? 0.013 : 0.0105) || Math.abs(z) > z1 || x < x0 || x > x1 ? { ...o, bevel: 0 } : o);
}
export function thin(k: Kit, o: Thin) {
  for (const [id, b] of k.batches) {
    const s = surfaceOf(id); if (s.leaf || s.doubleSide || s.decal) continue;
    const kept: number[] = [], P = b.pos;
    for (let i = 0; i < b.idx.length; i += 3) {
      const [a, c, d] = [b.idx[i]! * 3, b.idx[i + 1]! * 3, b.idx[i + 2]! * 3], ux = P[c]! - P[a]!, uy = P[c + 1]! - P[a + 1]!, uz = P[c + 2]! - P[a + 2]!, wx = P[d]! - P[a]!, wy = P[d + 1]! - P[a + 1]!, wz = P[d + 2]! - P[a + 2]!;
      const n = [uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx], L = Math.hypot(n[0]!, n[1]!, n[2]!); if (L < 1e-9) continue;
      let front = 0; for (let e = 0; e < 3; e++) front += Math.max(n[e]! * (o.min[e]! - P[a + e]!), n[e]! * (o.max[e]! - P[a + e]!));
      // its back is to the whole map, and the sun has something else to land on
      if (front <= 0 && n[0]! * o.sun[0]! + n[1]! * o.sun[1]! + n[2]! * o.sun[2]! <= 0.02 * L) continue;
      // the edges of window bars and frames across the wall round the map
      if ((id === "enamel" ? Math.abs(n[2]!) < 0.5 * L : id === "limewash" && Math.abs(n[0]!) > 0.95 * L && L < 0.2) && Math.abs(P[a + 2]!) > o.max[2]! - 0.6) continue;
      // it lies on the ground, or on a floor, looking down
      if (n[1]! < -0.8 * L) { const x = (P[a]! + P[c]! + P[d]!) / 3, y = Math.max(P[a + 1]!, P[c + 1]!, P[d + 1]!), z = (P[a + 2]! + P[c + 2]! + P[d + 2]!) / 3, f = o.floor(x, y, z); if (f !== null && y < f + EYES) continue; }
      if (against(o.houses, P[a]!, Math.abs(P[a + 2]!), n[0]! / L, (n[2]! / L) * Math.sign(P[a + 2]!))) continue;
      kept.push(b.idx[i]!, b.idx[i + 1]!, b.idx[i + 2]!);
    }
    b.idx = kept;
  }
}

/** Whether a face at x,z looks straight into the wall it's fixed to, from the street or from the room. */
function against(houses: Thin["houses"], x: number, z: number, nx: number, nz: number) {
  if (Math.abs(nx) < 0.95 && Math.abs(nz) < 0.95) return false;
  for (const [x0, x1, z0, z1, T] of houses) { if (x < x0 - 0.1 || x > x1 + 0.1 || z < z0 - 0.1 || z > z1 + 0.1) continue; for (const [deep, look] of [[x - x0, -nx], [x1 - x, nx], [z - z0, -nz], [z1 - z, nz]] as const) if ((look < -0.95 && deep > -0.012 && deep < 0.05) || (look > 0.95 && deep > T - 0.02 && deep < T + 0.045)) return true; }
  return false;
}

/** Garden walls that run down the hill, their top bricks without the sides that lie on the wall or face the next brick's foot. */
export function coping(k: Kit, make: () => void) {
  const b = k.batches.get("oldBrick"), from = b?.idx.length ?? 0; make(); const c = k.batches.get("oldBrick"); if (!c) return; const idx = c.idx.splice(from), P = c.pos;
  for (let i = 0; i < idx.length; i += 3) { const [p, q, r] = [idx[i]! * 3, idx[i + 1]! * 3, idx[i + 2]! * 3], u = [0, 1, 2].map((e) => P[q + e]! - P[p + e]!), v = [0, 1, 2].map((e) => P[r + e]! - P[p + e]!), n = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!], L = Math.hypot(n[0]!, n[1]!, n[2]!) || 1; if (n[1]! < -0.85 * L || (n[1]! < -0.3 * L && Math.abs(n[2]!) > 0.5 * L)) continue; c.idx.push(idx[i]!, idx[i + 1]!, idx[i + 2]!); }
}

/** Sandbags without what the next bag covers: their undersides, and the ends that are pushed into each other. */
export function packed(k: Kit, line: readonly (readonly [number, number])[], make: () => void) {
  const b = k.batches.get("cloth"), from = b?.idx.length ?? 0; make(); const c = k.batches.get("cloth"); if (!c) return;
  const last = [line[0]!, line[line.length - 1]!], runs = line.slice(1).map((q, i) => { const p = line[i]!, L = Math.hypot(q[0] - p[0], q[1] - p[1]); return { p, d: [(q[0] - p[0]) / L, (q[1] - p[1]) / L] as const, L }; }), idx = c.idx.splice(from);
  for (let i = 0; i < idx.length; i += 3) {
    const t = [idx[i]! * 3, idx[i + 1]! * 3, idx[i + 2]! * 3], N = [0, 1, 2].map((e) => t.reduce((s, q) => s + c.nor[q + e]!, 0) / 3), x = c.pos[t[0]!]!, z = c.pos[t[0]! + 2]!, near = runs.reduce((m, r) => { const s = Math.min(r.L, Math.max(0, (x - r.p[0]) * r.d[0] + (z - r.p[1]) * r.d[1])), far = Math.hypot(x - r.p[0] - r.d[0] * s, z - r.p[1] - r.d[1] * s); return far < m.far ? { far, r } : m; }, { far: Infinity, r: runs[0]! }).r;
    if (N[1]! < -0.62 || (Math.abs(N[0]! * near.d[0] + N[2]! * near.d[1]) > 0.94 && last.every(([u, v]) => Math.hypot(x - u, z - v) > 0.5))) continue;
    c.idx.push(idx[i]!, idx[i + 1]!, idx[i + 2]!);
  }
}
