import { Kit, type Batch } from "../../kit";
import type { SurfaceId } from "../../surfaces";
import { cull } from "./cull";
import { Drawers } from "./drawers";
import { pack, type Packed } from "./packed";

/*
 * Finds what goes in hidden.ts. It takes a good while, so the game never loads this. The test runs it when it's asked to.
 */
const NOT_A_SCREEN: SurfaceId[] = ["glass", "water", "leaves", "wear", "murals", "partyink", "lens", "lampAir"];
/** Stands for everything that's drawn, to the centimetre, so a list made from it can tell when something has moved. */
export function drawing(draw: (k: Kit) => void): number { const k = new Kit(); draw(k); let h = 0; const add = (n: number) => { h = Math.imul(h ^ n, 0x01000193); }; for (const b of k.batches.values()) { add(b.idx.length); for (const p of b.pos) add(Math.round(p * 100)); } return h >>> 0; }
/** What's buried in the map that `draw` draws, by its place in each batch as it was drawn. */
export function find(draw: (k: Kit) => void): Packed {
  const k = new Kit(); draw(k); const raw = new Map([...k.batches].map(([s, b]) => [s, [...b.idx]])); cull(k, {});
  const solid = [...k.batches].filter(([s]) => !NOT_A_SCREEN.includes(s)), before = new Map(solid.map(([s, b]) => [s, [...b.idx]])), out: Packed = {}; buried(solid.map(([, b]) => b)); shut(solid.map(([, b]) => b));
  for (const [s, b] of solid) { const all = raw.get(s)!, was = before.get(s)!, gone = new Uint8Array(all.length / 3), same = (l: number[], i: number, j: number) => l[i] === all[j] && l[i + 1] === all[j + 1] && l[i + 2] === all[j + 2]; let w = 0, n = 0; for (let i = 0; i < all.length; i += 3) { if (!same(was, w, i)) continue; w += 3; if (same(b.idx, n, i)) n += 3; else gone[i / 3] = 1; } if (gone.includes(1)) out[s] = pack(gone); }
  return out;
}

/** How far off something counts as in front: anything, a wall behind a back, the floor under an underside. */
const NEAR = 0.03, STRIP = 0.09, WALL = 0.3, FOOT = 0.7;
/**
 * What's left up against something that isn't a box: a cushion's base, the back of a sofa, the underside of a plate. It isn't drawn when all of it has something else a hair in front.
 * Undersides get more room, as nobody's eye is lower than a chair. So do backs turned to a wall: to see one, an eye would have to be nearer the wall than a head can get.
 */
function buried(solid: Batch[]) {
  // corner, edge, edge and how far away it still hides things. The plane it's in is kept apart, small enough to run through quickly: that's all most of them are asked for. Big ones and small ones are filed apart too, as small ones only count close to
  const total = solid.reduce((n, b) => n + b.idx.length / 3, 0), W = 10, tri = new Float32Array(total * W), plane = new Float32Array(total * 4), large = new Drawers(0.4, 18), small = new Drawers(0.2, 18); let id = 0;
  for (const { pos, idx } of solid) for (let i = 0; i < idx.length; i += 3, id++) {
    const o = id * W, e = id * 4, a = idx[i]! * 3, b = idx[i + 1]! * 3, c = idx[i + 2]! * 3, x = pos[a]!, y = pos[a + 1]!, z = pos[a + 2]!, ux = pos[b]! - x, uy = pos[b + 1]! - y, uz = pos[b + 2]! - z, vx = pos[c]! - x, vy = pos[c + 1]! - y, vz = pos[c + 2]! - z, nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, L = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    const far = big(ux, uy, uz) && big(vx, vy, vz) ? WALL : big(ux + vx, uy + vy, uz + vz) ? STRIP : NEAR, room = far === NEAR ? 0.032 : 0.002;
    tri[o] = x; tri[o + 1] = y; tri[o + 2] = z; tri[o + 3] = ux; tri[o + 4] = uy; tri[o + 5] = uz; tri[o + 6] = vx; tri[o + 7] = vy; tri[o + 8] = vz; tri[o + 9] = far; plane[e] = nx / L; plane[e + 1] = ny / L; plane[e + 2] = nz / L; plane[e + 3] = (nx * x + ny * y + nz * z) / L;
    (far === NEAR ? small : large).file(id, Math.min(x, x + ux, x + vx) - room, Math.min(y, y + uy, y + vy) - room, Math.min(z, z + uz, z + vz) - room, Math.max(x, x + ux, x + vx) + room, Math.max(y, y + uy, y + vy) + room, Math.max(z, z + uz, z + vz) + room, far === NEAR ? Infinity : 200);
  }
  const larges = large.shut(), smalls = small.shut(); let last = 0;
  const hides = (n: number, x: number, y: number, z: number, dx: number, dy: number, dz: number) => {
    const e = n * 4, a = plane[e]!, b = plane[e + 1]!, c = plane[e + 2]!, t = (plane[e + 3]! - a * x - b * y - c * z) / (a * dx + b * dy + c * dz); if (!(t > 2e-4 && t < FOOT)) return false;
    const o = n * W; if (t >= tri[o + 9]! && dy >= -0.9) return false;
    const ux = tri[o + 3]!, uy = tri[o + 4]!, uz = tri[o + 5]!, vx = tri[o + 6]!, vy = tri[o + 7]!, vz = tri[o + 8]!, hx = dy * vz - dz * vy, hy = dz * vx - dx * vz, hz = dx * vy - dy * vx, det = ux * hx + uy * hy + uz * hz; if (det < 1e-9 && det > -1e-9) return false;
    const sx = x - tri[o]!, sy = y - tri[o + 1]!, sz = z - tri[o + 2]!, u = (sx * hx + sy * hy + sz * hz) / det; if (u < 0 || u > 1) return false; const v = (dx * (sy * uz - sz * uy) + dy * (sz * ux - sx * uz) + dz * (sx * uy - sy * ux)) / det; return v >= 0 && u + v <= 1;
  };
  const look = (g: Drawers, { start, list }: { start: Int32Array; list: Int32Array }, x: number, y: number, z: number, dx: number, dy: number, dz: number, far: number, steps: number, reach: number) => {
    for (let step = 0, was = -1; step <= steps; step++) {
      const q = steps ? (far * step) / steps : 0, h = g.drawer(x + dx * q, y + dy * q, z + dz * q); if (h === was) continue; was = h;
      for (let i = start[h]!, end = start[h + 1]!; i < end; i++) { const n = list[i]!, e = n * 4, a = plane[e]!, b = plane[e + 1]!, c = plane[e + 2]!, off = plane[e + 3]! - a * x - b * y - c * z; if (off < reach && off > -reach && hides(n, x, y, z, dx, dy, dz)) { last = n; return true; } }
    } return false;
  };
  // what hid the last spot most likely hides the next
  const blocked = (x: number, y: number, z: number, dx: number, dy: number, dz: number, under: boolean) => hides(last, x, y, z, dx, dy, dz) || look(large, larges, x, y, z, dx, dy, dz, under ? FOOT : WALL, under ? 2 : 1, under ? FOOT : WALL) || look(small, smalls, x, y, z, dx, dy, dz, FOOT, under ? 4 : 0, under ? FOOT : NEAR);
  for (const { pos, nor, idx } of solid) {
    let to = 0; for (let i = 0; i < idx.length; i += 3) {
      const a = idx[i]! * 3, u = idx[i + 1]! * 3, v = idx[i + 2]! * 3, ax = pos[a]!, ay = pos[a + 1]!, az = pos[a + 2]!, bx = pos[u]!, by = pos[u + 1]!, bz = pos[u + 2]!, cx = pos[v]!, cy = pos[v + 1]!, cz = pos[v + 2]!, nx = nor[a]!, ny = nor[a + 1]!, nz = nor[a + 2]!, under = ny < -0.9; let gone = !(under && Math.min(ay, by, cy) < 0.6);
      if (gone) { const at = spots(Math.sqrt(Math.max((ax - bx) ** 2 + (ay - by) ** 2 + (az - bz) ** 2, (bx - cx) ** 2 + (by - cy) ** 2 + (bz - cz) ** 2, (cx - ax) ** 2 + (cy - ay) ** 2 + (cz - az) ** 2))); for (let j = 0; j < at.length && gone; j += 3) { const p = at[j]!, q = at[j + 1]!, r = at[j + 2]!; gone = blocked(ax * p + bx * q + cx * r, ay * p + by * q + cy * r, az * p + bz * q + cz * r, nx, ny, nz, under); } }
      if (gone) continue; const j = idx[i + 1]!, l = idx[i + 2]!; idx[to++] = a / 3; idx[to++] = j; idx[to++] = l;
    } idx.length = to;
  }
}
/** An eye is never closer to what it looks at than this, all ways round, nor lower than `LOW` over the floor. */
const ROOM = 1.2, LOW = 0.5;
/** Every way to look, straight up first, as that's mostly how a thing is seen. */
const WAYS = Array.from({ length: 512 }, (_, i): readonly [number, number, number] => { const y = 1 - (i + 0.5) / 256, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r + 1e-5, y + 1e-5, Math.sin(a) * r + 1e-5]; });
/** What's shut in: the inside of a frame, the springs of a seat, the works under a van. It isn't drawn when there's something in the way before `ROOM` whichever way you look from it, or only the floor to look at. */
function shut(solid: Batch[]) {
  const C = 0.5, tri = new Float32Array(solid.reduce((n, b) => n + b.idx.length * 3, 0)), grid = new Drawers(C, 20); let id = 0;
  for (const { pos, idx } of solid) for (let i = 0; i < idx.length; i += 3, id++) {
    const o = id * 9; for (let c = 0; c < 3; c++) for (let a = 0; a < 3; a++) tri[o + c * 3 + a] = pos[idx[i + c]! * 3 + a]! - (c ? tri[o + a]! : 0); const [x, y, z, ux, uy, uz, vx, vy, vz] = tri.subarray(o, o + 9) as unknown as [number, number, number, number, number, number, number, number, number];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, reach = (C / 2) * (Math.abs(nx) + Math.abs(ny) + Math.abs(nz)) + 1e-3 * Math.hypot(nx, ny, nz), lo = (p: number, u: number, v: number) => Math.floor((p + Math.min(0, u, v)) / C), hi = (p: number, u: number, v: number) => Math.floor((p + Math.max(0, u, v)) / C);
    for (let a = lo(x, ux, vx); a <= hi(x, ux, vx); a++) for (let b = lo(y, uy, vy); b <= hi(y, uy, vy); b++) for (let c = lo(z, uz, vz); c <= hi(z, uz, vz); c++) { const p = (a + 0.5) * C, q = (b + 0.5) * C, r = (c + 0.5) * C; if (Math.abs((p - x) * nx + (q - y) * ny + (r - z) * nz) <= reach) grid.file(id, p, q, r, p, q, r); }
  }
  const { start, list } = grid.shut();
  /** How far it is to the first thing that way, up to `far`. With `any` it stops at whatever it finds. */
  const first = (p: number, d: number) => ((Math.floor(p / C) + (d > 0 ? 1 : 0)) * C - p) / d;
  const reach = (x: number, y: number, z: number, dx: number, dy: number, dz: number, far: number, any: boolean) => {
    let X = first(x, dx), Y = first(y, dy), Z = first(z, dz), best = far;
    for (let t = 0; t < best; ) {
      const near = Math.min(X, Y, Z), m = (t + near) / 2, h = grid.drawer(x + dx * m, y + dy * m, z + dz * m);
      for (let i = start[h]!, end = start[h + 1]!; i < end; i++) {
        const o = list[i]! * 9, ux = tri[o + 3]!, uy = tri[o + 4]!, uz = tri[o + 5]!, vx = tri[o + 6]!, vy = tri[o + 7]!, vz = tri[o + 8]!, hx = dy * vz - dz * vy, hy = dz * vx - dx * vz, hz = dx * vy - dy * vx, det = ux * hx + uy * hy + uz * hz; if (det < 1e-10 && det > -1e-10) continue;
        const sx = x - tri[o]!, sy = y - tri[o + 1]!, sz = z - tri[o + 2]!, u = (sx * hx + sy * hy + sz * hz) / det; if (u < 0 || u > 1) continue; const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, v = (dx * qx + dy * qy + dz * qz) / det; if (v < 0 || u + v > 1) continue;
        const w = (vx * qx + vy * qy + vz * qz) / det; if (w > 2e-4 && w < best) { if (any) return w; best = w; }
      }
      t = near; if (X === near) X += Math.abs(C / dx); else if (Y === near) Y += Math.abs(C / dy); else Z += Math.abs(C / dz);
    } return best;
  };
  const seen = (x: number, y: number, z: number, nx: number, ny: number, nz: number) => {
    if (ny > -0.01 && reach(x, y, z, nx + 1e-5, ny + 1e-5, nz + 1e-5, ROOM, true) === ROOM) return true; for (const [a, b, c] of WAYS) { if (a * nx + b * ny + c * nz < 0.03 || reach(x, y, z, a, b, c, ROOM, true) < ROOM) continue; if (b >= 0) return true; const far = reach(x, y, z, a, b, c, 10, false); if (far === 10 || -b * far > LOW) return true; } return false;
  };
  for (const { pos, nor, idx } of solid) {
    let to = 0; for (let i = 0; i < idx.length; i += 3) {
      const a = idx[i]!, b = idx[i + 1]!, c = idx[i + 2]!, side = (p: number, q: number) => Math.hypot(pos[p * 3]! - pos[q * 3]!, pos[p * 3 + 1]! - pos[q * 3 + 1]!, pos[p * 3 + 2]! - pos[q * 3 + 2]!), long = Math.max(side(a, b), side(b, c), side(c, a)); let gone = long < 1.5; // a face any longer sticks out somewhere
      if (gone) { const at = spots(long), nx = nor[a * 3]!, ny = nor[a * 3 + 1]!, nz = nor[a * 3 + 2]!, p = (j: number, e: number) => pos[a * 3 + e]! * at[j]! + pos[b * 3 + e]! * at[j + 1]! + pos[c * 3 + e]! * at[j + 2]!; for (let j = 0; j < at.length && gone; j += 3) gone = !seen(p(j, 0) + nx * 1e-3, p(j, 1) + ny * 1e-3, p(j, 2) + nz * 1e-3, nx, ny, nz); }
      if (!gone) { idx[to++] = a; idx[to++] = b; idx[to++] = c; }
    } idx.length = to;
  }
}
const big = (x: number, y: number, z: number) => x * x + y * y + z * z > 1.4;
/** Where to look on a triangle this long: all along its edges, where a frame shows round its picture, then every hand's breadth, so four panels on a screen don't hide the screen. */
const grids: Float64Array[] = [];
const spots = (long: number) => {
  const n = Math.min(40, Math.max(1, Math.ceil(long / 0.11))), e = Math.max(0.015, 0.03 / n); if (grids[n]) return grids[n]; const at: number[] = [];
  for (let i = 0; i <= n; i++) { const t = e + (1 - 3 * e) * (i / n), q = 1 - e - t; at.push(t, q, e, e, t, q, q, e, t); }
  for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) { const p = (i + 0.36) / (n + 0.08), q = (j + 0.32) / (n + 0.08); at.push(p, q, 1 - p - q); } return (grids[n] = new Float64Array(at));
};
