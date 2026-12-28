import { vertex, type Batch, type Kit } from "../../kit";
import type { V3 } from "../../parts/forms";
import { sizes, squeeze } from "../../parts/hand";
import { batch, rgb } from "../../parts/mesh";
import { surfaceOf, type SurfaceId } from "../../surfaces";

/*
 * What's done to the whole map once it's drawn. None of it adds a triangle, and feet, bullets and the bake never hear of it.
 */
/** Everywhere eyes can be, with some to spare. */
const EYES: readonly [V3, V3] = [[-22.6, -2.1, -33.4], [22.6, 14, 33.4]];
/** Floors with nothing under them to look up from: x, z, x, z and how high. Whatever stands on one never shows its underside. */
export type Ground = readonly [x0: number, x1: number, z0: number, z1: number, y: number];

/**
 * Takes away the faces that no eye can be in front of: the backs of the houses round the edge, the tops of their upper sills, and whatever a thing stands on.
 * Letters on signs are limewash, and the test that reads them back finds them by their place in the list, so that one is only ever cut at the end of the list, with `from` what there was before.
 */
export function unseeable(k: Kit, floors: readonly Ground[], from?: ReturnType<typeof sizes>) {
  const [lo, hi] = EYES;
  for (const [s, b] of k.batches) {
    if (s === "lampAir" || s === "leaves" || s === "cloth" || s === "pane" || (!from && s === "limewash")) continue; const { pos, idx } = b, before = idx.length, [v0, i0] = from ? from.get(s) ?? [0, 0] : [0, 0]; if (from && s !== "limewash") continue; let w = i0;
    for (let i = i0; i < before; i += 3) {
      const a = idx[i]! * 3, c = idx[i + 1]! * 3, d = idx[i + 2]! * 3, x = pos[a]!, y = pos[a + 1]!, z = pos[a + 2]!, ux = pos[c]! - x, uy = pos[c + 1]! - y, uz = pos[c + 2]! - z, vx = pos[d]! - x, vy = pos[d + 1]! - y, vz = pos[d + 2]! - z, nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      if (nx * ((nx > 0 ? hi[0] : lo[0]) - x) + ny * ((ny > 0 ? hi[1] : lo[1]) - y) + nz * ((nz > 0 ? hi[2] : lo[2]) - z) <= 0) continue;
      if (ny < 0 && -ny > 12 * (Math.abs(nx) + Math.abs(nz)) && floors.some((f) => y > f[4] - 0.12 && y < f[4] + 0.05 && x > f[0] && x < f[1] && z > f[2] && z < f[3])) continue;
      idx[w++] = idx[i]!; idx[w++] = idx[i + 1]!; idx[w++] = idx[i + 2]!;
    }
    if (w < before) { idx.length = w; if (from) squeeze(b, v0, i0); else close(b); }
  }
}
/** Closes the gaps where corners went, and keeps the edge of the snow in step. */
function close(b: Batch) {
  const { pos, nor, col, uv, idx, fade } = b, n = pos.length / 3, to = new Int32Array(n); for (let i = 0; i < idx.length; i++) to[idx[i]!] = 1; let w = 0;
  for (let v = 0; v < n; v++) if (to[v]) { if (w !== v) { for (let j = 0; j < 3; j++) { pos[w * 3 + j] = pos[v * 3 + j]!; nor[w * 3 + j] = nor[v * 3 + j]!; col[w * 3 + j] = col[v * 3 + j]!; } uv[w * 2] = uv[v * 2]!; uv[w * 2 + 1] = uv[v * 2 + 1]!; if (fade && v < fade.length) fade[w] = fade[v]!; else if (fade && w < fade.length) fade[w] = 2; } to[v] = w++; }
  pos.length = nor.length = col.length = w * 3; uv.length = w * 2; if (fade && fade.length > w) fade.length = w; for (let i = 0; i < idx.length; i++) idx[i] = to[idx[i]!]!;
}
/** Draws something and leaves out what the map's own work stands in front of: the faces with every corner where `is` says. */
export function without(k: Kit, id: SurfaceId, is: (x: number, y: number, z: number) => boolean, make: () => void) {
  const was = sizes(k); make(); const b = k.batches.get(id); if (!b) return; const [v0, i0] = was.get(id) ?? [0, 0], { pos, idx } = b, at = (i: number) => { const q = idx[i]! * 3; return is(pos[q]!, pos[q + 1]!, pos[q + 2]!); }; let w = i0;
  for (let i = i0; i < idx.length; i += 3) { if (at(i) && at(i + 1) && at(i + 2)) continue; for (let j = 0; j < 3; j++) idx[w++] = idx[i + j]!; } idx.length = w; squeeze(b, v0, i0);
}
/** Boards are cut along the grain. The parts lay the scan on by the compass, so a rail that runs east shows a stack of plank ends: this turns it round on every long narrow face, and puts the gap between two planks where it won't show. */
export function grain(k: Kit) {
  // the dark boards lie along v on their sheet and the pale ones along u
  for (const [id, way] of [["wood", 1], ["woodLight", 0]] as const) {
    const b = k.batches.get(id); if (!b) continue; const { pos, uv, idx } = b, PLANK = 1 / 9, len = (p: number, q: number) => Math.hypot(pos[p * 3]! - pos[q * 3]!, pos[p * 3 + 1]! - pos[q * 3 + 1]!, pos[p * 3 + 2]! - pos[q * 3 + 2]!);
    for (let i = 0; i + 5 < idx.length; i += 3) {
      const v = idx[i]!; if (idx[i + 1] !== v + 1 || idx[i + 2] !== v + 2 || idx[i + 3] !== v || idx[i + 4] !== v + 2 || idx[i + 5] !== v + 3) continue; i += 3;
      const s = len(v, v + 1), t = len(v + 1, v + 2), long = Math.max(s, t), thin = Math.min(s, t); if (thin > 0.4 || long < thin * 1.4) continue;
      const p = v + (s > t ? 0 : 1), q = p + 1, on = Math.abs(uv[p * 2 + way]! - uv[q * 2 + way]!), off = Math.abs(uv[p * 2 + 1 - way]! - uv[q * 2 + 1 - way]!); if (off > on) for (let j = v; j < v + 4; j++) { const u = uv[j * 2]!; uv[j * 2] = uv[j * 2 + 1]!; uv[j * 2 + 1] = u; }
      if (thin > 0.19 || !way) continue; let mid = 0; for (let j = v; j < v + 4; j++) mid += uv[j * 2]! / 4; const by = (Math.floor(mid / PLANK) + 0.5) * PLANK + 0.004 - mid; for (let j = v; j < v + 4; j++) uv[j * 2] = uv[j * 2]! + by;
    }
  }
}
/** Faces that got the wrong stuff on them because a part has only one paint for the whole of a thing. `is` picks them out by their middle and the way they face. */
export interface Swap { from: SurfaceId; to: SurfaceId; tint: number; is: (x: number, y: number, z: number, nx: number, ny: number, nz: number) => boolean }
export function recover(k: Kit, swaps: readonly Swap[]) {
  for (const { from, to, tint, is } of swaps) {
    const b = k.batches.get(from); if (!b) continue; const { pos, nor, idx } = b, tile = surfaceOf(to).tile, c = rgb(tint), o = batch(k, to); let w = 0;
    for (let i = 0; i < idx.length; i += 3) {
      const a = idx[i]! * 3, p = idx[i + 1]! * 3, q = idx[i + 2]! * 3, nx = nor[a]!, ny = nor[a + 1]!, nz = nor[a + 2]!;
      if (!is((pos[a]! + pos[p]! + pos[q]!) / 3, (pos[a + 1]! + pos[p + 1]! + pos[q + 1]!) / 3, (pos[a + 2]! + pos[p + 2]! + pos[q + 2]!) / 3, nx, ny, nz)) { idx[w++] = idx[i]!; idx[w++] = idx[i + 1]!; idx[w++] = idx[i + 2]!; continue; }
      const X = Math.abs(nx) > 0.7, Y = Math.abs(ny) > 0.7; for (const v of [a, p, q]) { o.idx.push(o.pos.length / 3); vertex(o, pos[v]!, pos[v + 1]!, pos[v + 2]!, nor[v]!, nor[v + 1]!, nor[v + 2]!, (X ? pos[v + 2]! : pos[v]!) / tile, (Y ? pos[v + 2]! : pos[v + 1]!) / tile, c); }
    }
    idx.length = w;
  }
}
