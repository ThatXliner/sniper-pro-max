import type { Kit } from "../../kit";
import { building, mass, type Building, type Built } from "../../parts/buildings";
import { sizes } from "../../parts/hand";

/** How thick a wall is with its plaster on, outside to inside. */
const T = 0.44, STOREY = 3.6;
/** The back of the lip along a step, which is let into the step: `n` is how far the face looks up the stairs. */
const lip = (pos: number[], a: number, b: number, c: number, n: number) => n > 0.5 && Math.max(pos[a + 1]!, pos[b + 1]!, pos[c + 1]!) - Math.min(pos[a + 1]!, pos[b + 1]!, pos[c + 1]!) < 0.052;
/** Steps going up toward -x, without the backs of their lips. */
export function steps<R>(k: Kit, make: () => R): R { const was = sizes(k), out = make(); for (const [s, q] of k.batches) { if (s !== "limewash" && s !== "enamel") continue; const i0 = was.get(s)?.[1] ?? 0, { idx, pos, nor } = q, bars = s === "enamel"; let w = i0; for (let i = i0; i < idx.length; i += 3) { const a = idx[i]! * 3, b = idx[i + 1]! * 3, c = idx[i + 2]! * 3; if (bars ? Math.abs(nor[a + 1]!) > 0.96 && Math.max(Math.abs(pos[a]! - pos[c]!), Math.abs(pos[a]! - pos[b]!), Math.abs(pos[a + 2]! - pos[c + 2]!), Math.abs(pos[a + 2]! - pos[b + 2]!)) < 0.034 : lip(pos, a, b, c, -nor[a]!)) continue; idx[w++] = idx[i]!; idx[w++] = idx[i + 1]!; idx[w++] = idx[i + 2]!; } idx.length = w; } return out; }
/**
 * Builds a house, then takes away what's inside its walls: the backs of frames, shutters and shelves that are fixed to them, the feet of whatever stands on a floor, and the buried edges of the shutters' slats. Nobody can get where these could be seen from. Feet, bullets and the bake keep them.
 */
function bare<R>(k: Kit, b: Building, make: () => R): R {
  const was = sizes(k), out = make(), { x0, x1, z0, z1, y = 0 } = b, st = b.stairs?.[0], way = st ? (st.toward === "+" ? 1 : -1) : 0, along = st?.side[0] === "x" ? 2 : 0;
  for (const [s, q] of k.batches) {
    if (s !== "limewash" && s !== "enamel" && s !== "wood" && s !== "floorTile" && s !== "rosePlaster") continue; const i0 = was.get(s)?.[1] ?? 0, { idx, pos, nor } = q, enamel = s === "enamel", tread = way !== 0 && s === "floorTile"; let w = i0;
    for (let i = i0; i < idx.length; i += 3) {
      const a = idx[i]! * 3, e = idx[i + 1]! * 3, c = idx[i + 2]! * 3, nx = nor[a]!, ny = nor[a + 1]!, nz = nor[a + 2]!; let gone = false, side0 = 0;
      if (ny < -0.96) { const h = pos[a + 1]! - y, floor = Math.round(h / STOREY) * STOREY; gone = Math.abs(h - floor) < 0.012 && Math.abs(pos[e + 1]! - y - floor) < 0.012 && Math.abs(pos[c + 1]! - y - floor) < 0.012; }
      if (tread) gone ||= lip(pos, a, e, c, (along ? nz : nx) * way);
      // the ends of a bar are in the rails above and below it
      if (!gone && enamel && Math.abs(ny) > 0.96) gone = Math.max(Math.abs(pos[a]! - pos[c]!), Math.abs(pos[a]! - pos[e]!), Math.abs(pos[a + 2]! - pos[c + 2]!), Math.abs(pos[a + 2]! - pos[e + 2]!)) < 0.034;
      if (!enamel && Math.abs(nx) < 0.6 && Math.abs(nz) < 0.6) side0 = 4; else if (!enamel && Math.abs(nx) < 0.6) side0 = 2;
      for (let side = side0; !gone && side < 4; side++) {
        const j = side < 2 ? 0 : 2, sg = side % 2 ? -1 : 1, at = side === 0 ? x1 : side === 1 ? x0 : side === 2 ? z1 : z0, d0 = (pos[a + j]! - at) * sg; if (d0 > 0.09 || d0 < -T - 0.06) continue;
        const d1 = (pos[e + j]! - at) * sg, d2 = (pos[c + j]! - at) * sg, lo = Math.min(d0, d1, d2), hi = Math.max(d0, d1, d2), n = (j ? nz : nx) * sg;
        gone = (n < -0.6 && lo > -0.12 && hi < 0.031) || (n > 0.6 && lo > -T - 0.045 && hi < -T + 0.1) || (enamel && lo > 0.043 && hi > 0.0485 && hi < 0.0655 && n < 0.96 && Math.abs(ny) < 0.96);
      }
      if (!gone) { idx[w++] = idx[i]!; idx[w++] = idx[i + 1]!; idx[w++] = idx[i + 2]!; }
    }
    idx.length = w;
  }
  return out;
}
export const house = (k: Kit, b: Building): Built => bare(k, b, () => building(k, b)), block = (k: Kit, b: Parameters<typeof mass>[1]) => bare(k, b as Building, () => mass(k, b));
