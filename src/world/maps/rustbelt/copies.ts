/** Builds a thing once and sets down copies of it, and draws plain boxes without the sides nobody can see. Everything here is only looked at. */
import { linear, vertex, type Batch, type Kit } from "../../kit";
import { surfaceOf, type SurfaceId } from "../../surfaces";
import { batch, type V3 } from "../../parts/mesh";
import { seen } from "../../parts/hand";
import { unseen } from "../../shapes";

type Drawn = Map<SurfaceId, Batch>;
const kept = new Map<string, Drawn>();
/** Forgets what was built. A map does this before and after it's made. */
export const forget = () => kept.clear();
function once(k: Kit, key: string, make: (g: Kit) => void) {
  let d = kept.get(key); if (d) return d;
  const drawn = k.batches; kept.set(key, (d = k.batches = new Map())); try { seen(k, make); } finally { k.batches = drawn; } return d;
}
function pour(k: Kit, from: Drawn, at: V3 | null, yaw: number, tone: number) {
  const c = Math.cos(yaw), s = Math.sin(yaw), [X, Y, Z] = at ?? [0, 0, 0];
  for (const [id, a] of from) {
    const b = batch(k, id), base = b.pos.length / 3, { pos, nor, uv, col, idx } = a;
    if (at) for (let i = 0; i < pos.length; i += 3) { const x = pos[i]!, z = pos[i + 2]!, p = nor[i]!, q = nor[i + 2]!; b.pos.push(c * x + s * z + X, pos[i + 1]! + Y, c * z - s * x + Z); b.nor.push(c * p + s * q, nor[i + 1]!, c * q - s * p); b.col.push(col[i]! * tone, col[i + 1]! * tone, col[i + 2]! * tone); }
    else for (let i = 0; i < pos.length; i++) { b.pos.push(pos[i]!); b.nor.push(nor[i]!); b.col.push(col[i]!); }
    for (let i = 0; i < uv.length; i++) b.uv.push(uv[i]!); for (let i = 0; i < idx.length; i++) b.idx.push(base + idx[i]!);
  }
}
/** Draws `make` the first time and the same again for the other crew, whose half is laid out alike. `key` and `at` tell it from the rest. Writing goes in `words`, since it can't be swapped left for right. */
export function twin(k: Kit, key: string, at: V3, make: (g: Kit) => void, words?: (g: Kit) => void) { pour(k, once(k, `${key} ${at[0]} ${at[1]} ${at[2]}`, make), null, 0, 1); if (words) seen(k, words); }
/** One of many alike: `make` builds it round 0,0,0, and a copy goes to `at`, turned, and `tone` times as light. */
export function stamp(k: Kit, key: string, at: V3, yaw: number, make: (g: Kit) => void, tone = 1) { pour(k, once(k, key, make), at, yaw, tone); }
/** `twin` in place of a plain shape, which stays for feet, bullets and the bake. */
export function stand(k: Kit, key: string, at: V3, was: () => void, make: (g: Kit) => void, words?: (g: Kit) => void) { unseen(k, was); twin(k, key, at, make, words); }

/** Sides of a box, to say which to leave out: +x, -x, +y, -y, +z, -z. */
export const E = 1, W = 2, TOP = 4, FOOT = 8, S = 16, N = 32;
/** One side of a square-on box, from its middle and half its size. The scan lies the way `k.box` lays it. */
export function side(b: Batch, tile: number, ax: number, sg: number, x: number, y: number, z: number, a: number, h: number, d: number, c: Readonly<V3>) {
  const q = b.pos.length / 3, nx = ax === 0 ? sg : 0, ny = ax === 1 ? sg : 0, nz = ax === 2 ? sg : 0;
  for (let i = 0; i < 4; i++) {
    const m = i === 1 || i === 2 ? 1 : -1, n = i > 1 ? 1 : -1, u = sg > 0 ? m : n, v = sg > 0 ? n : m;
    const px = x + a * (ax === 0 ? sg : ax === 1 ? v : u), py = y + h * (ax === 1 ? sg : ax === 0 ? u : v), pz = z + d * (ax === 2 ? sg : ax === 0 ? v : u);
    vertex(b, px, py, pz, nx, ny, nz, (ax === 0 ? pz : px) / tile, (ax === 1 ? pz : py) / tile, c);
  }
  b.idx.push(q, q + 1, q + 2, q, q + 2, q + 3);
}
/** A sharp-edged box standing on y, without the sides in `hide`. Turned like `k.box`, about y and then x. */
export function block(g: Kit, s: SurfaceId, x: number, y: number, z: number, w: number, h: number, d: number, tint: number, hide = 0, yaw = 0, pitch = 0) {
  const b = batch(g, s), tile = surfaceOf(s).tile, c = linear(tint), from = b.pos.length, Y = y + h / 2;
  for (let i = 0; i < 6; i++) if (!(hide & (1 << i))) side(b, tile, i >> 1, i & 1 ? -1 : 1, x, Y, z, w / 2, h / 2, d / 2, c);
  if (!yaw && !pitch) return;
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), turn = (a: number[], i: number, X: number, Q: number, Z: number) => { const p = a[i]! - X, q = a[i + 1]! - Q, r = a[i + 2]! - Z, u = cp * q - sp * r, v = sp * q + cp * r; a[i] = cy * p + sy * v + X; a[i + 1] = u + Q; a[i + 2] = cy * v - sy * p + Z; };
  for (let i = from; i < b.pos.length; i += 3) { turn(b.pos, i, x, Y, z); turn(b.nor, i, 0, 0, 0); }
}
