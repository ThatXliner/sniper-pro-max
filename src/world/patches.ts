import type { Ruin } from "../game/bases";
import type { Needs } from "./needs";

/** The baked light round one repaired ruin: a box of probes on the same grid as the map's, starting `at` that many in, and what the ruin is built of. */
export interface Patch { at: number[]; dim: number[]; needs?: Needs }
/** How far the light of each reaches, in metres: the ruin and the ground just round it. */
export const REACH: Record<Ruin, { min: readonly number[]; max: readonly number[] }> = { tower: { min: [15, -2, -66], max: [51, 24, -40] }, farm: { min: [-32, -2, -57], max: [-1, 11, -33] } };
/** The file it's kept in. */
export const patchOf = (r: Ruin) => `ruin-${r}`;
/** Walks the rows of a patch: where each starts in the map's light and in its own, in numbers, and how many there are in it. Light is kept a colour at a time, four numbers a probe. */
function rows(whole: readonly number[], { at, dim }: Patch, each: (from: number, to: number, long: number) => void) {
  const [X, Y, Z] = whole as [number, number, number], [x, y, z] = at as [number, number, number], [w, h, d] = dim as [number, number, number];
  for (let c = 0; c < 3; c++) for (let k = 0; k < d; k++) for (let j = 0; j < h; j++) each(((c * Z + z + k) * Y + y + j) * X * 4 + x * 4, ((c * d + k) * h + j) * w * 4, w * 4);
}
/** Puts a patch over a map's light. */
export const lay = (whole: Uint16Array, dim: readonly number[], piece: Uint16Array, patch: Patch) => rows(dim, patch, (a, b, n) => whole.set(piece.subarray(b, b + n), a));
/** Takes the piece round a ruin out of a map's light. */
export function cut(whole: Uint16Array, dim: readonly number[], min: readonly number[], step: number, r: Ruin): { piece: Uint16Array; at: number[]; dim: number[] } {
  const at = REACH[r].min.map((v, i) => Math.max(0, Math.floor((v - min[i]!) / step))), size = REACH[r].max.map((v, i) => Math.min(dim[i]! - 1, Math.ceil((v - min[i]!) / step)) - at[i]! + 1), piece = new Uint16Array(size[0]! * size[1]! * size[2]! * 12);
  rows(dim, { at, dim: size }, (a, b, n) => piece.set(whole.subarray(a, a + n), b)); return { piece, at, dim: size };
}
