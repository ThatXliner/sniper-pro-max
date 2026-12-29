import * as THREE from "three";
import type { Batch } from "../world/kit";
import { surfaceOf, type SurfaceId } from "../world/surfaces";
import { Track } from "./panes";

/**
 * Every loose piece of a map that keeps its shape while it moves, drawn together: one mesh for each surface, however many pieces there are.
 * A piece that moves has its own few corners worked out again and sent. While they're all still nothing is, and the map's own big meshes are never touched.
 */
export class Movers {
  private skins: { id: SurfaceId; mesh: THREE.Mesh; pos: Track; nor: Track; /** where each piece's corners are */ at: [from: number, to: number][] }[] = []; private away: boolean[]; private p = new THREE.Vector3(); private turn = new THREE.Matrix3();
  constructor(readonly pieces: readonly ReadonlyMap<SurfaceId, Batch>[], group: THREE.Group, mesh: (id: SurfaceId, b: Batch) => THREE.Mesh) {
    this.away = pieces.map(() => false);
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
  /** Moves piece `i` from where it was built by `m`, or puts it back there. */
  pose(i: number, m: THREE.Matrix4 | null) {
    if (!m && !this.away[i]) return; this.away[i] = !!m; const { p, turn } = this; if (m) turn.setFromMatrix4(m);
    for (const { pos, nor, at } of this.skins) {
      const [from, to] = at[i]!; if (from === to) continue;
      if (m) for (let v = from * 3; v < to * 3; v += 3) { p.fromArray(pos.rest, v).applyMatrix4(m).toArray(pos.now, v); p.fromArray(nor.rest, v).applyMatrix3(turn).toArray(nor.now, v); }
      else { pos.now.set(pos.rest.subarray(from * 3, to * 3), from * 3); nor.now.set(nor.rest.subarray(from * 3, to * 3), from * 3); }
      pos.touch(from, to); nor.touch(from, to);
    }
  }
  /** Sends what moved to the graphics card. Call it once whoever moves things is done. */
  send() { for (const s of this.skins) { s.pos.send(); s.nor.send(); } }
}
