import type { Kit } from "../../kit";
import type { SurfaceId } from "../../surfaces";
import { Drawers } from "./drawers";
import { HIDES } from "./hidden";
import { BURIED, HIDDEN, marks } from "./layers";
import { unpack, type Packed } from "./packed";
import { UNLIT } from "./unlit";

const SEE_THROUGH: SurfaceId[] = ["glass", "water"], SLACK = 0.0015;
/** Where an eye can be, with room to spare. */
const EYES = [95, 40, 132] as const;
/**
 * Takes out what nobody can ever see: the bottom of a cup on a shelf, the back of a cupboard against a wall, everything a panel covers.
 * This runs while the player waits, so it's plain numbers in typed arrays. What only a slow look finds was found beforehand, and is `known`.
 */
export function cull(k: Kit, known: Packed = HIDES) {
  const now = covered(k);
  // a list made for something else would leave holes, so one wrong count and none of it is used: then they're drawn, and nobody can tell
  const fits = Object.entries(known).every(([s, [drawn]]) => k.batches.get(s as SurfaceId)?.idx.length === drawn * 3);
  // what was drawn is left as it was, for whoever's still holding on to it
  k.batches = new Map([...k.batches].map(([s, b]) => {
    const { pos, nor, idx } = b, mark = marks(b), keep: number[] = []; if (fits) unpack(known[s], mark, BURIED);
    for (let i = 0; i < idx.length; i += 3) { const u = idx[i]!, v = idx[i + 1]!, w = idx[i + 2]!, n = u * 3; if (mark[i / 3]! & (HIDDEN | BURIED) || crumb(pos, nor, n, v * 3, w * 3, s === "party" ? 1e-6 : 8e-5) || now(pos, n, v * 3, w * 3, nor[n]!, nor[n + 1]!, nor[n + 2]!)) continue; keep.push(u, v, w); }
    return [s, { ...b, idx: keep }] as const;
  }));
  // and out of the light, unless somebody can bump into it. Which ones is settled: the light is baked, and it must be the same map whatever is drawn on it since
  const { pos, surface, albedo, solid } = k.soup, out = new Uint8Array(solid.length); if (UNLIT[0] === out.length) unpack(UNLIT, out, 1); let to = 0;
  for (let t = 0; t < solid.length; t++) {
    if (out[t]) continue; if (to < t) { for (let i = 0; i < 9; i++) pos[to * 9 + i] = pos[t * 9 + i]!; for (let i = 0; i < 3; i++) albedo[to * 3 + i] = albedo[t * 3 + i]!; surface[to] = surface[t]!; solid[to] = solid[t]!; } to++;
  }
  pos.length = to * 9; albedo.length = to * 3; surface.length = to; solid.length = to;
}

type Against = (from: number[], a: number, b: number, c: number, nx: number, ny: number, nz: number) => boolean;
/** Says whether a triangle lies against, or inside, one upright box in the picture, or within a finger's width of one. Rooms are made of boxes standing on boxes, so that's a third of them. */
function covered(k: Kit): Against {
  const l: number[] = [], r = [0, 0, 0, 0, 0, 0];
  for (const [s, b] of k.batches) {
    if (SEE_THROUGH.includes(s)) continue; const { pos, nor, idx } = b, mark = marks(b);
    for (let i = 0; i + 36 <= idx.length; i += 3) {
      if (mark[i / 3]! & HIDDEN) continue; const v = idx[i]!; if (idx[i + 5] !== v + 3 || idx[i + 30] !== v + 20 || idx[i + 35] !== v + 23) continue;
      let whole = true; for (let q = 1; q < 5 && whole; q++) whole = idx[i + q * 6] === v + q * 4 && idx[i + q * 6 + 5] === v + q * 4 + 3; if (!whole) continue;
      for (let a = 0; a < 3 && whole; a++) { let lo = Infinity, hi = -Infinity; for (let p = v * 3 + a, e = p + 72; p < e; p += 3) { const q = pos[p]!; if (q < lo) lo = q; if (q > hi) hi = q; } r[a * 2] = lo; r[a * 2 + 1] = hi; if (hi - lo < 0.02) whole = false; for (let p = v * 3 + a, e = p + 72; p < e && whole; p += 3) { const q = pos[p]!; if (q - lo > 1e-3 && hi - q > 1e-3) whole = false; } } if (!whole) continue;
      // six faces that look six ways, or it's three walls that happened to be drawn in a row
      let looks = 0; for (let q = 0; q < 6; q++) { const n = (v + q * 4) * 3; for (let a = 0; a < 3; a++) if (Math.abs(nor[n + a]!) > 0.99) looks |= 1 << (a * 2 + (nor[n + a]! > 0 ? 1 : 0)); } if (looks !== 63) continue;
      l.push(...r); i += 33;
    }
  }
  const flat = new Float64Array(l), grid = new Drawers(2, 16); for (let o = 0; o < flat.length; o += 6) grid.file(o, flat[o]!, flat[o + 2]!, flat[o + 4]!, flat[o + 1]!, flat[o + 3]!, flat[o + 5]!); const { start, list } = grid.shut();
  const by = (from: number[], a: number, b: number, c: number, dx: number, dy: number, dz: number) => {
    const ax = from[a]! + dx, ay = from[a + 1]! + dy, az = from[a + 2]! + dz, bx = from[b]! + dx, by = from[b + 1]! + dy, bz = from[b + 2]! + dz, cx = from[c]! + dx, cy = from[c + 1]! + dy, cz = from[c + 2]! + dz, h = grid.drawer((ax + bx + cx) / 3, (ay + by + cy) / 3, (az + bz + cz) / 3), end = start[h + 1]!; let i = start[h]!; if (i === end) return false;
    const x0 = Math.min(ax, bx, cx) + SLACK, x1 = Math.max(ax, bx, cx) - SLACK, y0 = Math.min(ay, by, cy) + SLACK, y1 = Math.max(ay, by, cy) - SLACK, z0 = Math.min(az, bz, cz) + SLACK, z1 = Math.max(az, bz, cz) - SLACK;
    for (; i < end; i++) { const o = list[i]!; if (x0 >= flat[o]! && x1 <= flat[o + 1]! && y0 >= flat[o + 2]! && y1 <= flat[o + 3]! && z0 >= flat[o + 4]! && z1 <= flat[o + 5]!) return true; } return false;
  };
  return (from, a, b, c, nx, ny, nz) => by(from, a, b, c, nx * 0.006, ny * 0.006, nz * 0.006) || by(from, a, b, c, nx * 0.035, ny * 0.035, nz * 0.035);
}

/** What's too small to miss or faces away from everywhere: the edge of a rug, a speck, the far side of the skyline. */
function crumb(pos: number[], nor: number[], a: number, u: number, v: number, least: number) {
  const x = pos[a]!, y = pos[a + 1]!, z = pos[a + 2]!, ux = pos[u]! - x, uy = pos[u + 1]! - y, uz = pos[u + 2]! - z, vx = pos[v]! - x, vy = pos[v + 1]! - y, vz = pos[v + 2]! - z, nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, twice = Math.sqrt(nx * nx + ny * ny + nz * nz); if (twice < least) return true;
  if (nx * (Math.sign(nx) * EYES[0] - x) + ny * ((ny > 0 ? EYES[1] : 0) - y) + nz * (Math.sign(nz) * EYES[2] - z) <= 0) return true;
  const flat = (q: number) => nor[q]! * nx + nor[q + 1]! * ny + nor[q + 2]! * nz > twice * 0.9995;
  return Math.abs(ny) < twice * 0.05 && Math.max(0, uy, vy) - Math.min(0, uy, vy) < 0.0125 && flat(a) && flat(u) && flat(v);
}
