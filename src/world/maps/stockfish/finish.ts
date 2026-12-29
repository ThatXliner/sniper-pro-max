import type { Batch, Kit } from "../../kit";
import type { SurfaceId } from "../../surfaces";

/** Which way the grain runs in the picture of each wood: 0 across it, 1 up it. */
const GRAIN: Partial<Record<SurfaceId, 0 | 1>> = { wood: 1, bark: 1, woodLight: 0 };
/** Anything wider than this is a wall or a floor of many boards, and those are the right way round already. */
const PLANK = 0.42;

/** Turns the picture on every post, rail and plank so the grain runs along it. A box wears its picture upright whichever way it's lying, which made beams look like stacks of offcuts. */
function grain(b: Batch, i0: number, along: 0 | 1) {
  const { idx, pos, uv } = b, far = (a: number, c: number) => Math.hypot(pos[a * 3]! - pos[c * 3]!, pos[a * 3 + 1]! - pos[c * 3 + 1]!, pos[a * 3 + 2]! - pos[c * 3 + 2]!);
  for (let i = i0; i + 5 < idx.length; i += 3) {
    const v = idx[i]!; if (idx[i + 1] !== v + 1 || idx[i + 2] !== v + 2 || idx[i + 3] !== v || idx[i + 4] !== v + 2 || idx[i + 5] !== v + 3) continue;
    const one = far(v, v + 1), two = far(v + 1, v + 2), end = one > two ? v : v + 2; i += 3; if (Math.min(one, two) > PLANK || Math.max(one, two) < Math.min(one, two) * 1.3) continue;
    const du = Math.abs(uv[end * 2]! - uv[(v + 1) * 2]!), dv = Math.abs(uv[end * 2 + 1]! - uv[(v + 1) * 2 + 1]!); if (along ? dv >= du : du >= dv) continue;
    for (let q = v; q < v + 4; q++) [uv[q * 2], uv[q * 2 + 1]] = [uv[q * 2 + 1]!, uv[q * 2]!];
  }
}
/** Drops the triangles from `i0` on whose corners are all marked in `low`, with the underside of anything marked 1 and everything marked 2, and the corners only they used. */
function thin(b: Batch, v0: number, i0: number, low: Uint8Array) {
  const { pos, nor, uv, col, idx, free } = b, n = pos.length / 3, end = idx.length, gone = (i: number) => { const a = low[idx[i]! - v0]!, c = low[idx[i + 1]! - v0]!, d = low[idx[i + 2]! - v0]!; return a > 0 && c > 0 && d > 0 && ((a > 1 && c > 1 && d > 1) || nor[idx[i]! * 3 + 1]! < -0.9); };
  let i = i0; while (i < end && !gone(i)) i += 3; // most lists start with a long stretch of things that stay
  const move = new Int32Array(n - v0).fill(-1); for (let q = i0; q < i; q++) move[idx[q]! - v0] = 1;
  let to = i; for (; i < end; i += 3) if (!gone(i)) for (let j = 0; j < 3; j++) { const v = idx[i + j]!; move[v - v0] = 1; idx[to++] = v; } idx.length = to;
  let w = v0; for (let v = v0; v < n; v++) {
    if (move[v - v0]! < 0) continue; move[v - v0] = w;
    if (w !== v) { const p = w * 3, q = v * 3; pos[p] = pos[q]!; pos[p + 1] = pos[q + 1]!; pos[p + 2] = pos[q + 2]!; nor[p] = nor[q]!; nor[p + 1] = nor[q + 1]!; nor[p + 2] = nor[q + 2]!; col[p] = col[q]!; col[p + 1] = col[q + 1]!; col[p + 2] = col[q + 2]!; uv[w * 2] = uv[v * 2]!; uv[w * 2 + 1] = uv[v * 2 + 1]!; if (free) free[w] = free[v] ?? 0; } w++;
  }
  if (w === n) return; pos.length = nor.length = col.length = w * 3; uv.length = w * 2; if (free) free.length = Math.min(free.length, w); for (let q = i0; q < to; q++) idx[q] = move[idx[q]! - v0]!;
}
/** Draws, then goes over the picture: grain along the wood, and nothing kept that is buried well under the ground at `y` or is the underside of something that stands on it. Feet, bullets and the bake have what they had. `roof` is a height the ground stays under near there, and quick to ask for: nearly everything is above it, and working out the ground itself is slow. */
export function finish(k: Kit, y: (x: number, z: number) => number, roof: (x: number, z: number) => number, make: () => void) {
  const was = new Map([...k.batches].map(([s, b]) => [s, [b.pos.length / 3, b.idx.length] as const])); make();
  for (const [s, b] of k.batches) {
    if (s === "paint" || s === "limewash") continue; // words are painted in these, and the test that reads them goes by where in the list they were put
    const [v0, i0] = was.get(s) ?? [0, 0], way = GRAIN[s]; if (way !== undefined) grain(b, i0, way); if ((b.fade?.length ?? 0) > v0) continue; // how worn a decal is gets kept corner by corner, so those lists can't be cut
    const { pos } = b, n = pos.length / 3, low = new Uint8Array(n - v0), near = s === "leaves" ? -0.08 : 0.07;
    for (let v = v0; v < n; v++) { const x = pos[v * 3]!, h = pos[v * 3 + 1]!, z = pos[v * 3 + 2]!; if (h - roof(x, z) >= 0.08) continue; const over = h - y(x, z); if (over < near) low[v - v0] = over < -0.08 ? 2 : 1; }
    thin(b, v0, i0, low);
  }
}
