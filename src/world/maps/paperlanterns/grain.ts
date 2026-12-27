/**
 * Goes over the whole map once it's drawn and lays the scans down the way a joiner or a tailor would have. A box takes its scan straight through space, so every level rail comes out as a row of short boards, and every cloth has a trouser seam down it each 70 cm.
 * Only what's looked at changes: where a corner lies on the scan, never the corner itself.
 */
import type { Batch, Kit } from "../../kit";
import { sizes, squeeze } from "../../parts/hand";
import { surfaceOf, type SurfaceId } from "../../surfaces";

/** Where one plank ends and the next begins on each scan. On `wood` they stand side by side and on `woodLight` they lie on top of each other. */
const WOOD = [0.055, 0.165, 0.28, 0.39, 0.5, 0.613, 0.727, 0.838, 0.95], LIGHT = [0, 0.102, 0.203, 0.305, 0.426, 0.529, 0.631, 0.75, 0.865, 1];
/** Wider than this it's meant to be several boards. */
const BOARD = 0.36;

function planks(b: Batch, tile: number, seams: readonly number[], across: 0 | 1) {
  const { pos, uv, idx } = b, along = 1 - across, n = idx.length, wide = (i: number, j: number) => { const p = i * 3, q = j * 3, x = pos[p]! - pos[q]!, y = pos[p + 1]! - pos[q + 1]!, z = pos[p + 2]! - pos[q + 2]!; return Math.sqrt(x * x + y * y + z * z); };
  const roll = (v: number) => { const s = Math.sin(pos[v * 3]! * 12.99 + pos[v * 3 + 1]! * 78.23 + pos[v * 3 + 2]! * 37.72) * 43758.55; return s - Math.floor(s); };
  let lo = 0, room = 0; const plank = (h: number) => { const i = Math.floor(h * (seams.length - 1)); lo = seams[i]! + 0.008; room = seams[i + 1]! - 0.008 - lo; };
  for (let i = 0; i < n;) {
    const a = idx[i]!, c = idx[i + 2]!;
    // a flat board, four corners round
    if (idx[i + 1] === a + 1 && c === a + 2 && idx[i + 3] === a && idx[i + 4] === c && idx[i + 5] === a + 3 && !(idx[i + 6] === a && idx[i + 7] === a + 3)) {
      i += 6; const w = wide(a, a + 1), h = wide(a + 1, a + 2), turn = w > h, short = turn ? h : w, long = turn ? w : h; if (short > BOARD || long < short * 2.2) continue;
      const r = roll(a); plank(r); const u = Math.min(room, short / tile), u0 = lo + (room - u) * ((r * 31) % 1), v0 = (r * 97) % 1, v1 = v0 + long / tile;
      for (let e = 0; e < 4; e++) { const q = (a + e) * 2, side = turn ? e > 1 : e === 1 || e === 2, far = turn ? e === 1 || e === 2 : e > 1; uv[q + across] = side ? u0 + u : u0; uv[q + along] = far ? v1 : v0; }
    }
    // a round post: the same plank there and back, so it has no joints
    else if (idx[i + 1] === a + 1 && c === a + 3 && idx[i + 3] === a && idx[i + 4] === c && idx[i + 5] === a + 2) {
      let e = a, last = i + 6; while (last < n && idx[last] === e + 2 && idx[last + 1] === e + 3 && idx[last + 2] === e + 5) { e += 2; last += 6; }
      const sides = (e - a) / 2 + 1, w = Math.max(wide(a, a + 2), wide(a + 1, a + 3)), h = wide(a, a + 1); i = last; if (h < w * sides * 0.7) continue;
      const r = roll(a); plank(r); let at = 0; for (let q = a; q <= e + 3; q += 2) { const t = (at / tile / room) % 2, u = lo + (t > 1 ? 2 - t : t) * room; for (let s = 0; s < 2; s++) { uv[(q + s) * 2 + across] = u; uv[(q + s) * 2 + along] = r + (s * h) / tile; } at += w; }
    }
    else i += 3;
  }
}
/** Cloth, there and back over the part of the scan between two seams. */
function weave(b: Batch) { const lo = 0.455, W = 0.45, { uv } = b; for (let i = 0; i < uv.length; i += 2) { const u = Math.abs(uv[i]!) % (W * 2); uv[i] = lo + (u > W ? W * 2 - u : u); } }
type Ends = readonly number[];
/** Drops what faces away from everywhere a player can be, from triangle end `from` on: undersides on the ground, backs of the houses all round. Nothing that casts a shadow into the map goes, since those face it. Anything narrower than `thin` goes too. */
function away(b: Batch, lo: Ends, hi: Ends, from = 0, thin = 0) {
  const { pos, idx } = b; let w = from;
  for (let i = from; i < idx.length; i += 3) {
    const a = idx[i]!, c = idx[i + 1]!, d = idx[i + 2]!, x = pos[a * 3]!, y = pos[a * 3 + 1]!, z = pos[a * 3 + 2]!, ux = pos[c * 3]! - x, uy = pos[c * 3 + 1]! - y, uz = pos[c * 3 + 2]! - z, vx = pos[d * 3]! - x, vy = pos[d * 3 + 1]! - y, vz = pos[d * 3 + 2]! - z;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    if (nx * ((nx > 0 ? hi : lo)[0]! - x) + ny * ((ny > 0 ? hi : lo)[1]! - y) + nz * ((nz > 0 ? hi : lo)[2]! - z) <= 1e-9) continue;
    if (thin && Math.min(ux * ux + uy * uy + uz * uz, vx * vx + vy * vy + vz * vz, (ux - vx) ** 2 + (uy - vy) ** 2 + (uz - vz) ** 2) < thin * thin) continue;
    idx[w++] = a; idx[w++] = c; idx[w++] = d;
  }
  idx.length = w;
}
const room = (b: { min: Ends; max: Ends }) => [[b.min[0]! - 0.5, 0.05, b.min[2]! - 0.5], b.max.map((v) => v + 0.5)] as const;
/** Builds something that's only ever seen from inside `bounds`, and keeps just the side it shows. The thickness of a window pane goes as well. */
export function faraway(k: Kit, bounds: { min: Ends; max: Ends }, make: () => void) {
  const was = sizes(k), [lo, hi] = room(bounds); make(); for (const [s, b] of k.batches) { const [v0, i0] = was.get(s) ?? [0, 0]; if (b.idx.length === i0) continue; away(b, lo, hi, i0, 0.1); squeeze(b, v0, i0); }
}
/** From here on, edges cut back by a centimetre or so stay square: the lip of a step, a window bar. You'd need your nose on one to tell, and there are hundreds, at four times the triangles each. */
export function square(k: Kit) { const box = k.box; k.box = (s, x, y, z, w, h, d, o) => box.call(k, s, x, y, z, w, h, d, o?.bevel && o.bevel <= 0.0125 ? { ...o, bevel: 0 } : o); }
/** Sets out a stall without the undersides of what's on it: fruit in a crate only shows its top half. */
export function laid(k: Kit, make: () => void) {
  const was = sizes(k); make();
  for (const s of ["paint", "clay"] as const) { const b = k.batches.get(s), [v0, i0] = was.get(s) ?? [0, 0]; if (!b || b.idx.length === i0) continue; const { idx, nor } = b; let w = i0; for (let i = i0; i < idx.length; i += 3) { const a = idx[i]!, c = idx[i + 1]!, d = idx[i + 2]!; if (nor[a * 3 + 1]! + nor[c * 3 + 1]! + nor[d * 3 + 1]! < -0.45) continue; idx[w++] = a; idx[w++] = c; idx[w++] = d; } idx.length = w; squeeze(b, v0, i0); }
}
export function finish(k: Kit, bounds: { min: readonly number[]; max: readonly number[] }) {
  const of = (s: SurfaceId, f: (b: Batch, tile: number) => void) => { const b = k.batches.get(s); if (b) f(b, surfaceOf(s).tile); };
  of("wood", (b, t) => planks(b, t, WOOD, 0)); of("woodLight", (b, t) => planks(b, t, LIGHT, 1)); of("cloth", weave);
  const [lo, hi] = room(bounds); for (const s of ["wood", "winWarm", "rubber", "slate", "blocks", "oldBrick", "castle", "woodLight"] as const) of(s, (b) => away(b, lo, hi));
}
