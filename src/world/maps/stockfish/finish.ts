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
/** Drops the triangles from `i0` on that `gone` picks, and the corners only they used. */
function thin(b: Batch, v0: number, i0: number, gone: (a: number, b: number, c: number) => boolean) {
  const n = b.pos.length / 3, idx = b.idx.splice(i0), move = new Int32Array(n - v0).fill(-1); let w = v0;
  for (let i = 0; i < idx.length; i += 3) if (!gone(idx[i]!, idx[i + 1]!, idx[i + 2]!)) for (let j = 0; j < 3; j++) { move[idx[i + j]! - v0] = 1; b.idx.push(idx[i + j]!); }
  for (let v = v0; v < n; v++) { if (move[v - v0]! < 0) continue; for (const [list, size] of [[b.pos, 3], [b.nor, 3], [b.col, 3], [b.uv, 2]] as const) for (let j = 0; j < size; j++) list[w * size + j] = list[v * size + j]!; move[v - v0] = w++; }
  b.pos.length = b.nor.length = b.col.length = w * 3; b.uv.length = w * 2; for (let i = i0; i < b.idx.length; i++) b.idx[i] = move[b.idx[i]! - v0]!;
}
/** Draws, then goes over the picture: grain along the wood, and nothing kept that is buried well under the ground at `y` or is the underside of something that stands on it. Feet, bullets and the bake have what they had. */
export function finish(k: Kit, y: (x: number, z: number) => number, make: () => void) {
  const was = new Map([...k.batches].map(([s, b]) => [s, [b.pos.length / 3, b.idx.length] as const])); make();
  for (const [s, b] of k.batches) {
    if (s === "paint" || s === "limewash") continue; // words are painted in these, and the test that reads them goes by where in the list they were put
    const [v0, i0] = was.get(s) ?? [0, 0], way = GRAIN[s]; if (way !== undefined) grain(b, i0, way); if ((b.fade?.length ?? 0) > v0) continue; // how worn a decal is gets kept corner by corner, so those lists can't be cut
    const over = (v: number) => b.pos[v * 3 + 1]! - y(b.pos[v * 3]!, b.pos[v * 3 + 2]!), leaf = s === "leaves"; thin(b, v0, i0, (a, c, d) => { const low = !leaf && b.nor[a * 3 + 1]! < -0.9 ? 0.07 : -0.08; return over(a) < low && over(c) < low && over(d) < low; });
  }
}
