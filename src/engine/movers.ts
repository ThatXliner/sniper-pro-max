import * as THREE from "three";
import type { Batch } from "../world/kit";
import { surfaceOf, type SurfaceId } from "../world/surfaces";
import { Track } from "./panes";

/** Written out, since it's thousands of corners a frame when a lot is swinging. `far` is 1 for places and 0 for directions. */
export function spin(rest: Float32Array, now: Float32Array, from: number, to: number, e: readonly number[], far: number) {
  const a = e[0]!, b = e[1]!, c = e[2]!, d = e[4]!, f = e[5]!, g = e[6]!, h = e[8]!, i = e[9]!, j = e[10]!, tx = e[12]! * far, ty = e[13]! * far, tz = e[14]! * far;
  for (let v = from; v < to; v += 3) { const x = rest[v]!, y = rest[v + 1]!, z = rest[v + 2]!; now[v] = a * x + d * y + h * z + tx; now[v + 1] = b * x + f * y + i * z + ty; now[v + 2] = c * x + g * y + j * z + tz; }
}
/**
 * Every loose piece of a map that keeps its shape while it moves, drawn together: one mesh for each surface, however many pieces there are.
 * A piece that moves has its own few corners worked out again and sent. While they're all still nothing is, and the map's own big meshes are never touched.
 */
export class Movers {
  private skins: { id: SurfaceId; mesh: THREE.Mesh; pos: Track; nor: Track; /** where each piece's corners are */ at: [from: number, to: number][] }[] = []; private own = new Map<number, THREE.Matrix4>(); private lifts = new Map<number, THREE.Matrix4>(); private both = new THREE.Matrix4();
  constructor(readonly pieces: readonly ReadonlyMap<SurfaceId, Batch>[], group: THREE.Group, mesh: (id: SurfaceId, b: Batch) => THREE.Mesh) {
    for (const id of new Set(pieces.flatMap((p) => [...p.keys()]))) {
      const all: Batch = { pos: [], nor: [], uv: [], col: [], idx: [] }, at: [number, number][] = [], fades = pieces.some((p) => p.get(id)?.fade), whole = surfaceOf(id).bound ? 1 : 2; if (fades) all.fade = [];
      for (const p of pieces) {
        const b = p.get(id), from = all.pos.length / 3; if (b) { for (const k of ["pos", "nor", "uv", "col"] as const) for (const v of b[k]) all[k].push(v); for (const v of b.idx) all.idx.push(v + from); if (all.fade) for (let i = 0; i < b.pos.length / 3; i++) all.fade.push(b.fade?.[i] ?? whole); }
        at.push([from, all.pos.length / 3]);
      }
      const o = mesh(id, all), track = (n: string) => new Track(o.geometry.getAttribute(n) as THREE.BufferAttribute); group.add(o); this.skins.push({ id, mesh: o, pos: track("position"), nor: track("normal"), at });
    }
  }
  /** What piece `i` is drawn with in one surface, and which of its corners is the piece's first. */
  shape(i: number, id: SurfaceId) { const s = this.skins.find((q) => q.id === id)!; return { geo: s.mesh.geometry, first: s.at[i]![0], rest: s.pos.rest }; }
  /** What moves piece `i` from where it was built to where it is, or null while it hasn't moved. */
  at(i: number) { return this.own.get(i) ?? null; }
  /** Moves piece `i` from where it was built by `m`, or puts it back there. */
  pose(i: number, m: THREE.Matrix4 | null) { this.keep(this.own, i, m); }
  /** Moves all of piece `i`, however it's posed, for something that's let down while it swings. */
  lift(i: number, m: THREE.Matrix4 | null) { this.keep(this.lifts, i, m); }
  private keep(all: Map<number, THREE.Matrix4>, i: number, to: THREE.Matrix4 | null) {
    const was = all.get(i); if (to ? was?.equals(to) : !was) return; if (!to) all.delete(i); else if (was) was.copy(to); else all.set(i, to.clone());
    const own = this.own.get(i), lift = this.lifts.get(i), m = own && lift ? this.both.multiplyMatrices(lift, own) : (own ?? lift);
    for (const { pos, nor, at } of this.skins) {
      const [from, to] = at[i]!; if (from === to) continue;
      if (m) { spin(pos.rest, pos.now, from * 3, to * 3, m.elements, 1); spin(nor.rest, nor.now, from * 3, to * 3, m.elements, 0); }
      else { pos.now.set(pos.rest.subarray(from * 3, to * 3), from * 3); nor.now.set(nor.rest.subarray(from * 3, to * 3), from * 3); }
      pos.touch(from, to); nor.touch(from, to);
    }
  }
  /** Sends what moved to the graphics card. Call it once whoever moves things is done. */
  send() { for (const s of this.skins) { s.pos.send(); s.nor.send(); } }
}
