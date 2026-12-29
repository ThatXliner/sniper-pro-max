import * as THREE from "three";
import { MeshBVH } from "three-mesh-bvh";

/** Some triangles, and whose each corner is: a number, or -1 for nobody's. */
export interface Skin { pos: ArrayLike<number>; idx: ArrayLike<number>; who: (corner: number) => number }
/** Where a line met something, and what. */
export interface Touch { who: number; point: THREE.Vector3; normal: THREE.Vector3; distance: number }

/** One for each list of things, since a match and every clip of it go through the same ones. */
const made = new WeakMap<object, { bvh: MeshBVH; who: Int32Array } | "none">();

/** Meets things just where they're drawn, for what's only looked at and so isn't in the map's own tree. The tree is grown the first time anybody asks. */
export class Faces {
  private ray = new THREE.Ray(); private spot = { point: new THREE.Vector3(), distance: 0, faceIndex: 0 };
  /** @param of what the tree is kept under */
  constructor(private of: object, private skins: () => Iterable<Skin>) {}
  /** Grows it now, so the first shot doesn't have to. */
  grow() { void this.tree; }
  private get tree() {
    let t = made.get(this.of); if (t) return t === "none" ? null : t; const pos: number[] = [], who: number[] = [];
    for (const s of this.skins()) for (let i = 0; i < s.idx.length; i += 3) { const w = s.who(s.idx[i]!); if (w < 0) continue; who.push(w); for (let j = 0; j < 3; j++) { const v = s.idx[i + j]! * 3; pos.push(s.pos[v]!, s.pos[v + 1]!, s.pos[v + 2]!); } }
    if (who.length) { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); t = { bvh: new MeshBVH(g, { indirect: true }), who: Int32Array.from(who) }; } else t = "none";
    made.set(this.of, t); return t === "none" ? null : t;
  }
  /** The first one between `p` and `reach` metres on, from either side, other than the ones in `past`. */
  cast(p: THREE.Vector3, d: THREE.Vector3, reach: number, past?: { has(who: number): boolean }): Touch | null {
    const t = this.tree; if (!t) return null; this.ray.origin.copy(p); this.ray.direction.copy(d);
    for (let near = 0; near < reach; ) {
      const h = t.bvh.raycastFirst(this.ray, THREE.DoubleSide, near, reach); if (!h) return null; const who = t.who[h.faceIndex!]!; if (past?.has(who)) { near = h.distance + 1e-3; continue; }
      const normal = h.face!.normal.clone(); if (normal.dot(d) > 0) normal.negate(); return { who, point: h.point.clone(), normal, distance: h.distance };
    }
    return null;
  }
  /** Whose is nearest to a spot, if any is within `pad` metres of it, or -1. */
  near(p: THREE.Vector3, pad: number) { const t = this.tree; return t?.bvh.closestPointToPoint(p, this.spot, 0, pad) ? t.who[this.spot.faceIndex]! : -1; }
}
