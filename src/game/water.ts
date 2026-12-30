import * as THREE from "three";
import type { SurfaceId } from "../world/surfaces";
import { WET } from "../engine/shore";

/** Metres to a square of the grid. */
const CELL = 4, /** what covers more squares than this is open sea, of which there are only ever a few pieces, so they're looked at one by one */ WIDE = 600;
type Drawn = { pos: ArrayLike<number>; nor: ArrayLike<number>; idx: ArrayLike<number> };

/** Where a map's water lies, for whatever falls into it. It stops nobody and nothing, so what's solid knows nothing of it. */
export class Water {
  private tris: number[] = []; private cells = new Map<number, number[]>(); private wide: number[] = [];
  /** @param rough open sea, whose waves go up and down past where this says it lies */
  constructor(batches: ReadonlyMap<SurfaceId, Drawn>, readonly rough = false) {
    for (const id of [...WET, "sea"] as const) { const b = batches.get(id); if (b) for (let i = 0; i < b.idx.length; i += 3) {
      const [p, q, r] = [b.idx[i]! * 3, b.idx[i + 1]! * 3, b.idx[i + 2]! * 3], y = b.pos[p + 1]!; if (b.nor[p + 1]! < 0.9 || Math.abs(b.pos[q + 1]! - y) > 0.01 || Math.abs(b.pos[r + 1]! - y) > 0.01) continue;
      const xs = [b.pos[p]!, b.pos[q]!, b.pos[r]!], zs = [b.pos[p + 2]!, b.pos[q + 2]!, b.pos[r + 2]!], n = this.tris.push(xs[0]!, zs[0]!, xs[1]!, zs[1]!, xs[2]!, zs[2]!, y) - 7, at = (v: number) => Math.floor(v / CELL);
      const [u0, u1, v0, v1] = [at(Math.min(...xs)), at(Math.max(...xs)), at(Math.min(...zs)), at(Math.max(...zs))]; if ((u1 - u0 + 1) * (v1 - v0 + 1) > WIDE) { this.wide.push(n); continue; }
      for (let u = u0; u <= u1; u++) for (let v = v0; v <= v1; v++) { const key = u * 65536 + v, all = this.cells.get(key); if (all) all.push(n); else this.cells.set(key, [n]); }
    } }
  }
  /** How high the topmost water between two heights lies at a spot, or null where there's none. */
  level(x: number, z: number, low: number, high: number): number | null {
    let best: number | null = null; const t = this.tris;
    for (const some of [this.cells.get(Math.floor(x / CELL) * 65536 + Math.floor(z / CELL)), this.wide]) for (const n of some ?? []) {
      const y = t[n + 6]!; if (y < low || y > high || (best !== null && y <= best)) continue;
      const ax = t[n]! - x, az = t[n + 1]! - z, bx = t[n + 2]! - x, bz = t[n + 3]! - z, cx = t[n + 4]! - x, cz = t[n + 5]! - z, u = ax * bz - az * bx, v = bx * cz - bz * cx, w = cx * az - cz * ax;
      if ((u >= 0 && v >= 0 && w >= 0) || (u <= 0 && v <= 0 && w <= 0)) best = y;
    }
    return best;
  }
  /** Where something on its way down from `a` to `b` goes in. */
  enters(a: THREE.Vector3, b: THREE.Vector3): THREE.Vector3 | null {
    if (!this.tris.length || b.y >= a.y) return null;
    // each height it could meet, where it would meet it
    for (const y of this.heights) { if (y >= a.y || y < b.y) continue; const t = (a.y - y) / (a.y - b.y), x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t; if (this.level(x, z, y - 1e-4, y + 1e-4) !== null) return new THREE.Vector3(x, y, z); }
    return null;
  }
  /** every height there's water at, the highest first */ private get heights() { return (this.all ??= [...new Set(this.tris.filter((_, i) => i % 7 === 6))].sort((a, b) => b - a)); } private all: number[] | null = null;
}
