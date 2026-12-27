/** Leaves out what nobody gets to see, so that there's something over for what they do. What stops feet and bullets, and what the light is baked from, stays as it was. */
import type { Kit } from "../../kit";
import type { SurfaceId } from "../../surfaces";
import type { V3 } from "../../parts/forms";
import { squeeze } from "../../parts/hand";

/** Builds, then goes through the triangles that `make` drew on `s`: `drop` gets how many came before it, the way it faces and the height of its first corner. */
function without(k: Kit, s: SurfaceId, make: () => void, drop: (i: number, ny: number, y: number, nx: number, nz: number) => boolean) {
  const was = k.batches.get(s), v0 = (was?.pos.length ?? 0) / 3, i0 = was?.idx.length ?? 0; make(); const b = k.batches.get(s); if (!b || b.idx.length === i0) return;
  const { idx, nor, pos } = b; let n = i0; for (let i = i0; i < idx.length; i += 3) { const q = idx[i]! * 3; if (drop((i - i0) / 3, nor[q + 1]!, pos[q + 1]!, nor[q]!, nor[q + 2]!)) continue; for (let j = 0; j < 3; j++) idx[n++] = idx[i + j]!; } idx.length = n; squeeze(b, v0, i0);
}
/** A tree from below: its boughs have no tops, since the leaves lie on them, and one spray of leaves in `n` is left out. */
export const canopy = (k: Kit, p: V3, n: number, make: () => void) => without(k, "bark", () => without(k, "leaves", make, (i) => (i >> 1) % n === n - 1), (_, ny, y) => ny > 0.2 && y > p[1] + 5);
/** A plant with fronds of eight triangles each, less one frond in `n`. */
export const fronds = (k: Kit, n: number, make: () => void) => without(k, "leaves", make, (i) => (i >> 3) % n === n - 1);
/** A palm whose coconuts have no tops: those are up against the fronds. */
export const coconuts = (k: Kit, make: () => void) => without(k, "wood", make, (_, ny) => ny > 0.9);
/** A stair of `s` that climbs toward `x`, `z`: the backs of its steps are against the next one, and their undersides are in the string that carries them. */
export const flight = (k: Kit, s: SurfaceId, x: number, z: number, make: () => void) => without(k, s, make, (_, ny, _y, nx, nz) => nx * x + nz * z > 0.96 || ny < -0.96);

const SMALL = new Set<SurfaceId>(["paint", "rubber", "zinc", "cloth", "lens", "lampAmber", "mossRock"]);
/**
 * Goes over the whole map once it stands, and takes out the triangles that can't be seen from anywhere inside `half`: those that face away from all of it, those under the ground,
 * undersides that lie on a floor, and corners cut so fine that they're a dot. `floors` are boxes [x from, x to, |z| from, |z| to, height], and what's inside one of the `slabs` is under paving. The ground is nowhere higher than `peak`.
 */
export function trim(k: Kit, ground: (x: number, z: number) => number, peak: number, half: readonly [number, number], [low, high]: readonly [number, number], floors: readonly (readonly [number, number, number, number, number])[], slabs: readonly (readonly [number, number, number, number, number])[]) {
  for (const [s, b] of k.batches) {
    if (s === "leaves") continue; const { pos: p, idx } = b, land = !!b.fade || s === "grass", fine = !SMALL.has(s); let n = idx.length;
    // the last triangle fills each gap, so the rest stay at the place in the list where they were drawn
    for (let i = 0; i < n; ) {
      const a = idx[i]! * 3, c = idx[i + 1]! * 3, d = idx[i + 2]! * 3, ax = p[a]!, ay = p[a + 1]!, az = p[a + 2]!, ux = p[c]! - ax, uy = p[c + 1]! - ay, uz = p[c + 2]! - az, vx = p[d]! - ax, vy = p[d + 1]! - ay, vz = p[d + 2]! - az, nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      let gone = Math.abs(nx) * half[0] + Math.max(ny * low, ny * high) + Math.abs(nz) * half[1] <= nx * ax + ny * ay + nz * az;
      if (!gone && land) gone = slabs.some(([x0, x1, z0, z1, y]) => [a, c, d].every((q) => p[q]! >= x0 && p[q]! <= x1 && Math.abs(p[q + 2]!) >= z0 && Math.abs(p[q + 2]!) <= z1 && p[q + 1]! < y));
      if (!gone && !land) {
        if (fine) gone = ux * ux + uy * uy + uz * uz < 0.0013 && vx * vx + vy * vy + vz * vz < 0.0013;
        if (!gone && ny < 0 && ny * ny > 0.92 * (nx * nx + ny * ny + nz * nz)) { const z = Math.abs(az), up = ay < peak ? ay - ground(ax, az) : 1; gone = (up < 0.12 && up > -0.5) || floors.some(([x0, x1, z0, z1, y]) => ax > x0 && ax < x1 && z > z0 && z < z1 && ay > y - 0.02 && ay < y + 0.12); }
        if (!gone && ay < peak && ay < ground(ax, az) - 0.03) gone = p[c + 1]! < ground(p[c]!, p[c + 2]!) - 0.03 && p[d + 1]! < ground(p[d]!, p[d + 2]!) - 0.03;
      }
      if (!gone) { i += 3; continue; } n -= 3; idx[i] = idx[n]!; idx[i + 1] = idx[n + 1]!; idx[i + 2] = idx[n + 2]!;
    }
    if (n === idx.length) continue; idx.length = n; if (!b.fade) squeeze(b, 0, 0);
  }
}
