import * as THREE from "three";
import { MeshBVH } from "three-mesh-bvh";
import { SURFACE_IDS, type SurfaceId } from "../world/surfaces";

export interface RayHit { point: THREE.Vector3; normal: THREE.Vector3; distance: number; surface: SurfaceId; /** the thing it met, when that isn't the map */ block?: Block }
/** An upright box that isn't part of the map but is every bit as solid while it's in `Collision.blocks`. `x,y,z` is the middle of its foot, `ux,uz` the way its width runs, and the rest are half its width, half its depth and its height, which may change while it stands. */
export interface Block { x: number; y: number; z: number; ux: number; uz: number; wide: number; deep: number; tall: number; surface: SurfaceId }
const AXES = [0, 1, 2] as const;

/** The map, and whatever else stands on it for a while: raycasts for bullets and sight, capsule sweeps for bodies. */
export class Collision {
  readonly bvh: MeshBVH;
  /** what stands on the map just now. Whoever puts one in takes it out again, and calls `stir` both times */ blocks: Block[] = []; /** goes up whenever `blocks` changes, for anyone who planned around them */ stirred = 0;
  private surf: Uint8Array;
  private clip: Uint8Array;
  private ray = new THREE.Ray();
  private tri = new THREE.Triangle();
  private seg = new THREE.Line3(); private box = new THREE.Box3(); private a = new THREE.Vector3(); private b = new THREE.Vector3();
  constructor(soup: { pos: ArrayLike<number>; surface: ArrayLike<number>; solid: ArrayLike<number> }) {
    const keep: number[] = [];
    for (let i = 0; i < soup.solid.length; i++) if (soup.solid[i]) keep.push(i);
    const pos = new Float32Array(keep.length * 9);
    this.surf = new Uint8Array(keep.length); this.clip = new Uint8Array(keep.length);
    keep.forEach((t, k) => { for (let i = 0; i < 9; i++) pos[k * 9 + i] = soup.pos[t * 9 + i]!; this.surf[k] = soup.surface[t]!; this.clip[k] = soup.solid[t] === 2 ? 1 : 0; });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    this.bvh = new MeshBVH(g, { indirect: true });
  }
  /** The same map with nothing standing on it, for a room that shares the map with other rooms. */
  apart(): Collision { return Object.assign(Object.create(Collision.prototype) as Collision, this, { blocks: [], stirred: 0, alone: undefined }); }
  private alone?: Collision;
  /** The map with nothing standing on it. */
  get bare(): Collision { return (this.alone ??= this.apart()); }
  /** Whether a spot is under a block, or within `pad` metres of being. With `y`, only a block somebody standing at that height would walk into. */
  walled(x: number, z: number, pad: number, y?: number) { return this.blocks.some((b) => (y === undefined || (y > b.y - 1.8 && y < b.y + b.tall)) && Math.abs((x - b.x) * b.ux + (z - b.z) * b.uz) < b.wide + pad && Math.abs((z - b.z) * b.ux - (x - b.x) * b.uz) < b.deep + pad); }
  stir() { this.stirred++; }
  /** Where a ray meets a block, as the map's own triangles would answer: the near face, or the far one from inside. */
  private meet(o: THREE.Vector3, d: THREE.Vector3, near: number, far: number): RayHit | null {
    let best: RayHit | null = null;
    for (const b of this.blocks) {
      const p = [(o.x - b.x) * b.ux + (o.z - b.z) * b.uz, o.y - b.y, (o.z - b.z) * b.ux - (o.x - b.x) * b.uz], v = [d.x * b.ux + d.z * b.uz, d.y, d.z * b.ux - d.x * b.uz], lo = [-b.wide, 0, -b.deep], hi = [b.wide, b.tall, b.deep]; let t0 = -Infinity, t1 = Infinity, a0 = 0, a1 = 0;
      for (const a of AXES) { if (Math.abs(v[a]!) < 1e-9) { if (p[a]! < lo[a]! || p[a]! > hi[a]!) { t0 = Infinity; break; } continue; } const x = (lo[a]! - p[a]!) / v[a]!, y = (hi[a]! - p[a]!) / v[a]!, i = Math.min(x, y), j = Math.max(x, y); if (i > t0) { t0 = i; a0 = a; } if (j < t1) { t1 = j; a1 = a; } }
      if (t0 > t1) continue; const out = t0 < near, t = out ? t1 : t0, a = out ? a1 : a0; if (t < near || t > (best?.distance ?? far)) continue;
      const n = [0, 0, 0]; n[a] = v[a]! > 0 ? -1 : 1; best = { point: o.clone().addScaledVector(d, t), normal: new THREE.Vector3(n[0]! * b.ux - n[2]! * b.uz, n[1]!, n[0]! * b.uz + n[2]! * b.ux), distance: t, surface: b.surface, block: b };
    }
    return best;
  }
  cast(o: THREE.Vector3, d: THREE.Vector3, far: number, near = 0, clips = false): RayHit | null {
    const map = this.map(o, d, far, near, clips); return this.blocks.length ? this.meet(o, d, near, map?.distance ?? far) ?? map : map;
  }
  private map(o: THREE.Vector3, d: THREE.Vector3, far: number, near: number, clips: boolean): RayHit | null {
    this.ray.origin.copy(o); this.ray.direction.copy(d);
    // however many clip volumes are in the way, whatever stands behind them still counts
    for (let start = near; ;) {
      const h = this.bvh.raycastFirst(this.ray, THREE.DoubleSide, start, far);
      if (!h) return null;
      const f = h.faceIndex!;
      if (this.clip[f] && !clips) { start = h.distance + 0.01; continue; }
      const n = h.face!.normal.clone(); if (n.dot(d) > 0) n.negate();
      return { point: h.point.clone(), normal: n, distance: h.distance, surface: SURFACE_IDS[this.surf[f]!]! };
    }
  }
  /** True when nothing solid lies between two points. */
  clear(a: THREE.Vector3, b: THREE.Vector3): boolean {
    this.ray.origin.copy(a); this.ray.direction.subVectors(b, a);
    const L = this.ray.direction.length(); if (L < 1e-3) return true;
    this.ray.direction.divideScalar(L); if (this.blocks.length && this.meet(a, this.ray.direction, 0, L - 0.02)) return false;
    // a clip volume hides nothing, but whatever stands behind it still does
    for (let near = 0; ;) { const h = this.bvh.raycastFirst(this.ray, THREE.DoubleSide, near, L - 0.02); if (!h) return true; if (!this.clip[h.faceIndex!]) return false; near = h.distance + 0.01; }
  }
  /** What a point going straight from `a` to `b` would pass through, map edges and all, and which way it faces back at you. Null when the way is clear, and on the way out of a clip volume. Things standing on the map don't count, since one can go up right where you are. */
  crossed(a: THREE.Vector3, b: THREE.Vector3): THREE.Vector3 | null {
    const d = this.ray.direction.subVectors(b, a), far = d.length(); if (far < 1e-6) return null; d.divideScalar(far); this.ray.origin.copy(a);
    for (let near = 0; ;) { const h = this.bvh.raycastFirst(this.ray, THREE.DoubleSide, near, far); if (!h) return null; const n = h.face!.normal, out = n.dot(d) > 0; if (out && this.clip[h.faceIndex!]) { near = h.distance + 1e-4; continue; } return out ? n.clone().negate() : n.clone(); }
  }
  /** True when `p` is inside a clip volume. They're closed boxes, so straight up from inside one there are more of their faces to leave through than to come in by, however they overlap. */
  fenced(p: THREE.Vector3): boolean {
    this.ray.origin.copy(p); this.ray.direction.set(0, 1, 0); const at = this.bvh.geometry.attributes.position!, counted: { d: number; f: number }[] = []; let depth = 0;
    const corner = (f: number, i: number) => `${at.getX(f * 3 + i)},${at.getY(f * 3 + i)},${at.getZ(f * 3 + i)}`, edge = (a: number, b: number) => [0, 1, 2].filter((i) => [0, 1, 2].some((j) => corner(a, i) === corner(b, j))).length >= 2;
    for (const h of this.bvh.raycast(this.ray, THREE.DoubleSide, 0, 100)) {
      const f = h.faceIndex!; if (!this.clip[f]) continue;
      // a ray through the edge between one face's two triangles hits both
      if (counted.some((c) => Math.abs(c.d - h.distance) < 1e-4 && edge(c.f, f))) continue; counted.push({ d: h.distance, f }); depth += h.face!.normal.y > 0 ? 1 : -1;
    }
    return depth > 0;
  }
  /** True when nothing at all is inside the box, clip volumes included. */
  empty(b: THREE.Box3) { return !this.blocks.some((k) => { const r = Math.hypot(k.wide, k.deep); return b.max.y > k.y && b.min.y < k.y + k.tall && b.max.x > k.x - r && b.min.x < k.x + r && b.max.z > k.z - r && b.min.z < k.z + r; }) && !this.bvh.shapecast({ intersectsBounds: (n) => n.intersectsBox(b), intersectsTriangle: (t: THREE.Triangle) => b.intersectsTriangle(t) }); }
  /** Pushes a vertical capsule (feet at `p`) out of the world. Returns the summed contact normal info.
   * @param clips false to pass through clip volumes, as bots that walk the grid always have */
  capsule(p: THREE.Vector3, radius: number, height: number, out: Contact, clips = true): Contact {
    out.ground = false; out.wall = false; out.ceil = false; out.groundN.set(0, 0, 0); out.wallN.set(0, 0, 0);
    for (let it = 0; it < 4; it++) {
      let moved = false;
      this.seg.start.set(p.x, p.y + radius, p.z); this.seg.end.set(p.x, p.y + Math.max(radius + 0.01, height - radius), p.z);
      this.box.setFromPoints([this.seg.start, this.seg.end]).expandByScalar(radius);
      this.bvh.shapecast({
        intersectsBounds: (b) => b.intersectsBox(this.box),
        intersectsTriangle: (t: THREE.Triangle, i: number) => {
          if (!clips && this.clip[i]) return false;
          this.tri.copy(t);
          const d = (t as unknown as { closestPointToSegment(s: THREE.Line3, a: THREE.Vector3, b: THREE.Vector3): number }).closestPointToSegment(this.seg, this.a, this.b);
          if (d >= radius) return false;
          const n = this.b.sub(this.a);
          if (d < 1e-6) { this.tri.getNormal(n); } else n.divideScalar(d);
          const push = radius - d;
          this.seg.start.addScaledVector(n, push); this.seg.end.addScaledVector(n, push);
          moved = true;
          if (n.y > 0.64) { out.ground = true; out.groundN.add(n); } else if (n.y < -0.5) out.ceil = true; else { out.wall = true; out.wallN.add(n); }
          return false;
        },
      });
      for (const k of this.blocks) {
        // upright against upright, so in the block's own frame it's a point against a rectangle and one span of heights against another
        const s = this.seg.start, lx = (s.x - k.x) * k.ux + (s.z - k.z) * k.uz, lz = (s.z - k.z) * k.ux - (s.x - k.x) * k.uz, lo = s.y - k.y, hi = this.seg.end.y - k.y, n = this.a;
        n.set(lx - Math.max(-k.wide, Math.min(k.wide, lx)), lo > k.tall ? lo - k.tall : hi < 0 ? hi : 0, lz - Math.max(-k.deep, Math.min(k.deep, lz))); const d = n.length(); if (d >= radius) continue;
        let push = radius - d; if (d > 1e-6) n.divideScalar(d); else { const up = k.tall - lo, x = k.wide - Math.abs(lx), z = k.deep - Math.abs(lz), least = Math.min(up, x, z); push = least + radius; if (least === up) n.set(0, 1, 0); else if (least === x) n.set(Math.sign(lx) || 1, 0, 0); else n.set(0, 0, Math.sign(lz) || 1); }
        n.set(n.x * k.ux - n.z * k.uz, n.y, n.x * k.uz + n.z * k.ux); this.seg.start.addScaledVector(n, push); this.seg.end.addScaledVector(n, push); moved = true;
        if (n.y > 0.64) { out.ground = true; out.groundN.add(n); } else if (n.y < -0.5) out.ceil = true; else { out.wall = true; out.wallN.add(n); }
      }
      p.set(this.seg.start.x, this.seg.start.y - radius, this.seg.start.z);
      if (!moved) break;
    }
    if (out.wall) { out.wallN.y = 0; if (out.wallN.lengthSq() > 1e-6) out.wallN.normalize(); else out.wall = false; }
    if (out.ground) out.groundN.normalize();
    return out;
  }
}
export interface Contact { ground: boolean; wall: boolean; ceil: boolean; groundN: THREE.Vector3; wallN: THREE.Vector3 }
export const newContact = (): Contact => ({ ground: false, wall: false, ceil: false, groundN: new THREE.Vector3(), wallN: new THREE.Vector3() });
