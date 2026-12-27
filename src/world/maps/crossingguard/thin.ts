/** Takes away the faces in Crossing Guard that nobody can get to see, which pays for the small things people do. The bake and everybody's feet keep them. */
import type { Kit } from "../../kit";
import type { SurfaceId } from "../../surfaces";

export interface Thin { min: readonly number[]; max: readonly number[]; /** which way the sun is, which still needs the faces it lands on */ sun: readonly number[]; /** houses: x from and to, z from and to, and how thick their walls are. What's flat against a wall has its back to it */ houses: readonly (readonly [number, number, number, number, number])[]; /** the highest floor at or under this spot. Null where nothing goes */ floor: (x: number, y: number, z: number) => number | null }
/** Lower than anybody's eyes get, sliding included. */
const EYES = 0.4;
/** What enough of faces the wrong way to be worth going over. Everything else on the map is twice the triangles for a quarter of the gain. */
const WORTH: readonly SurfaceId[] = ["enamel", "wood", "limewash", "woodLight", "pane", "parquet", "tyre", "roof"];

/** Boxes get square edges where a rounded one would never show: across the wall round the map, and on bars so thin the rounding is a centimetre and a half. Feet and the bake always had square ones. */
export function square(k: Kit, x0: number, x1: number, z1: number) {
  const box = k.box.bind(k); k.box = (s, x, y, z, w, h, d, o = {}) => box(s, x, y, z, w, h, d, o.bevel !== 0 && (Math.min(o.bevel ?? 0.025, w / 4, h / 4, d / 4) < (s === "enamel" || Math.min(w, h, d) * 6 < Math.max(w, h, d) ? 0.0165 : 0.0105) || Math.abs(z) > z1 || x < x0 || x > x1) ? { ...o, bevel: 0 } : o);
}
export function thin(k: Kit, o: Thin) {
  const [ax, ay, az] = o.min as [number, number, number], [bx, by, bz] = o.max as [number, number, number], [sx, sy, sz] = o.sun as [number, number, number];
  for (const id of WORTH) {
    const b = k.batches.get(id); if (!b) continue;
    const P = b.pos, I = b.idx; let w = 0;
    for (let i = 0; i < I.length; i += 3) {
      const a = I[i]! * 3, c = I[i + 1]! * 3, d = I[i + 2]! * 3, x = P[a]!, y = P[a + 1]!, z = P[a + 2]!, ux = P[c]! - x, uy = P[c + 1]! - y, uz = P[c + 2]! - z, wx = P[d]! - x, wy = P[d + 1]! - y, wz = P[d + 2]! - z;
      const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, L = Math.sqrt(nx * nx + ny * ny + nz * nz); if (L < 1e-9) continue;
      // its back is to the whole map, and the sun has something else to land on
      if (nx * ((nx > 0 ? bx : ax) - x) + ny * ((ny > 0 ? by : ay) - y) + nz * ((nz > 0 ? bz : az) - z) <= 0 && nx * sx + ny * sy + nz * sz <= 0.02 * L) continue;
      // the edges of window bars and frames across the wall round the map
      if ((id === "enamel" ? Math.abs(nz) < 0.5 * L : id === "limewash" && Math.abs(nx) > 0.95 * L && L < 0.2) && Math.abs(z) > bz - 0.6) continue;
      // it lies on the ground, or on a floor, looking down
      if (ny < -0.8 * L) { const top = Math.max(y, P[c + 1]!, P[d + 1]!), f = o.floor((x + P[c]! + P[d]!) / 3, top, (z + P[c + 2]! + P[d + 2]!) / 3); if (f !== null && top < f + EYES) continue; }
      if ((Math.abs(nx) >= 0.95 * L || Math.abs(nz) >= 0.95 * L) && against(o.houses, x, Math.abs(z), nx / L, (nz / L) * Math.sign(z))) continue;
      I[w] = I[i]!; I[w + 1] = I[i + 1]!; I[w + 2] = I[i + 2]!; w += 3;
    }
    I.length = w;
  }
}

/** Whether a face at x,z looks straight into the wall it's fixed to, from the street or from the room. */
function against(houses: Thin["houses"], x: number, z: number, nx: number, nz: number) {
  const into = (deep: number, look: number, T: number) => (look < -0.95 && deep > -0.012 && deep < 0.05) || (look > 0.95 && deep > T - 0.02 && deep < T + 0.045);
  for (const h of houses) { const x0 = h[0], x1 = h[1], z0 = h[2], z1 = h[3], T = h[4]; if (x < x0 - 0.1 || x > x1 + 0.1 || z < z0 - 0.1 || z > z1 + 0.1) continue; if (into(x - x0, -nx, T) || into(x1 - x, nx, T) || into(z - z0, -nz, T) || into(z1 - z, nz, T)) return true; }
  return false;
}

/** Garden walls that run down the hill, their top bricks without the sides that lie on the wall or face the next brick's foot. */
export function coping(k: Kit, make: () => void) {
  const from = k.batches.get("oldBrick")?.idx.length ?? 0; make(); const c = k.batches.get("oldBrick"); if (!c) return; const { idx: I, pos: P } = c; let w = from;
  for (let i = from; i < I.length; i += 3) {
    const p = I[i]! * 3, q = I[i + 1]! * 3, r = I[i + 2]! * 3, ux = P[q]! - P[p]!, uy = P[q + 1]! - P[p + 1]!, uz = P[q + 2]! - P[p + 2]!, vx = P[r]! - P[p]!, vy = P[r + 1]! - P[p + 1]!, vz = P[r + 2]! - P[p + 2]!, nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, L = Math.hypot(nx, ny, nz) || 1;
    if (ny < -0.85 * L || (ny < -0.3 * L && Math.abs(nz) > 0.5 * L)) continue;
    I[w] = I[i]!; I[w + 1] = I[i + 1]!; I[w + 2] = I[i + 2]!; w += 3;
  }
  I.length = w;
}

/** Sandbags without what the next bag covers: their undersides, and the ends that are pushed into each other. */
export function packed(k: Kit, line: readonly (readonly [number, number])[], make: () => void) {
  const from = k.batches.get("cloth")?.idx.length ?? 0; make(); const c = k.batches.get("cloth"); if (!c) return;
  const { idx: I, pos: P, nor: N } = c, [ax, az] = line[0]!, [bx, bz] = line[line.length - 1]!, runs = line.slice(1).map((q, i) => { const p = line[i]!, L = Math.hypot(q[0] - p[0], q[1] - p[1]); return { x: p[0], z: p[1], dx: (q[0] - p[0]) / L, dz: (q[1] - p[1]) / L, L }; }); let w = from;
  for (let i = from; i < I.length; i += 3) {
    const a = I[i]! * 3, b = I[i + 1]! * 3, d = I[i + 2]! * 3; if ((N[a + 1]! + N[b + 1]! + N[d + 1]!) / 3 < -0.62) continue;
    const x = P[a]!, z = P[a + 2]!, nx = (N[a]! + N[b]! + N[d]!) / 3, nz = (N[a + 2]! + N[b + 2]! + N[d + 2]!) / 3;
    if (nx * nx + nz * nz > 0.88 && (x - ax) ** 2 + (z - az) ** 2 > 0.25 && (x - bx) ** 2 + (z - bz) ** 2 > 0.25) {
      let far = Infinity, along = 0; for (const r of runs) { const s = Math.min(r.L, Math.max(0, (x - r.x) * r.dx + (z - r.z) * r.dz)), u = x - r.x - r.dx * s, v = z - r.z - r.dz * s, q = u * u + v * v; if (q < far) { far = q; along = Math.abs(nx * r.dx + nz * r.dz); } }
      if (along > 0.94) continue;
    }
    I[w] = I[i]!; I[w + 1] = I[i + 1]!; I[w + 2] = I[i + 2]!; w += 3;
  }
  I.length = w;
}
