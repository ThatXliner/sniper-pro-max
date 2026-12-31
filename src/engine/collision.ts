import * as THREE from "three";
import { ExtendedTriangle, MeshBVH } from "three-mesh-bvh";
import { SURFACE_IDS, type SurfaceId } from "../world/surfaces";

export interface RayHit { point: THREE.Vector3; normal: THREE.Vector3; distance: number; surface: SurfaceId; /** the thing it met, when that isn't the map */ block?: Block }
/** An upright box that isn't part of the map but is every bit as solid while it's in `Collision.blocks`. `x,y,z` is the middle of its foot, `ux,uz` the way its width runs, and the rest are half its width, half its depth and its height, which may change while it stands. */
export interface Block { x: number; y: number; z: number; ux: number; uz: number; wide: number; deep: number; tall: number; surface: SurfaceId; /** the side that sees and shoots through it as if it weren't there. Bodies and grenades still meet it */ team?: number; /** it fills a gap in a wall of the map, so whoever is in the gap when it goes in is put out in front or behind, never sideways */ snug?: boolean }
/** The leaves of the map's tree that touch `box`, in the order the tree walks them: each leaf's bounds, where its triangles start in `tris`, and each triangle with its index. */
interface Patch { box: THREE.Box3; leaves: number[]; starts: number[]; tris: ExtendedTriangle[]; ids: number[]; /** per triangle: its bounds, its plane, then an upright plane out through each edge, each plane as normal and offset. NaN for a triangle with no area */ shape: number[] }
/** Metres a patch reaches past the body it was made for, so it lasts that body a few frames. How many are kept: a couple for each body on the map. */
const SPARE = 0.75, PATCHES = 40;
/** Numbers in `Patch.shape` for each triangle. */
const SHAPE = 22;
/** Metres across a square of the grid that finds clip triangles. */
const FENCE = 4;

/** Eight ways round, a little off square so none runs along a wall. */
const ROUND = Array.from({ length: 8 }, (_, i) => new THREE.Vector3(Math.cos((i * Math.PI) / 4 + 0.1), 0, Math.sin((i * Math.PI) / 4 + 0.1)));
/** The map, and whatever else stands on it for a while: raycasts for bullets and sight, capsule sweeps for bodies. */
export class Collision {
  bvh: MeshBVH;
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
  /** The walls and the tree made for them, to send to another thread. */
  pack() { const { surf, clip, bvh } = this; return { surf, clip, pos: bvh.geometry.attributes.position!.array as Float32Array, tree: MeshBVH.serialize(bvh, { cloneBuffers: false }) }; }
  /** Walls another thread made the tree for, which is most of the work. */
  static unpack({ surf, clip, pos, tree }: ReturnType<Collision["pack"]>): Collision { const c = new Collision({ pos: [], surface: [], solid: [] }), g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); return Object.assign(c, { surf, clip, bvh: MeshBVH.deserialize(tree, g, { setIndex: false }) }); }
  /** Becomes another map where it stands, for everyone who holds on to it. What stood on it goes. */
  become({ bvh, surf, clip }: Collision) { Object.assign(this, { bvh, surf, clip, clipIndex: undefined, alone: undefined, patches: [], ready: [], shapes: [], blocks: [] }); this.stir(); }
  /** The same map with nothing standing on it, for a room that shares the map with other rooms. */
  apart(): Collision { return Object.assign(Object.create(Collision.prototype) as Collision, this, { blocks: [], stirred: 0, alone: undefined, patches: [] }); }
  private alone?: Collision;
  /** The map with nothing standing on it. */
  get bare(): Collision { return (this.alone ??= this.apart()); }
  /** Whether a spot is under a block, or within `pad` metres of being. With `y`, only a block somebody standing at that height would walk into. */
  walled(x: number, z: number, pad: number, y?: number) { return this.blocks.some((b) => (y === undefined || (y > b.y - 1.8 && y < b.y + b.tall)) && Math.abs((x - b.x) * b.ux + (z - b.z) * b.uz) < b.wide + pad && Math.abs((z - b.z) * b.ux - (x - b.x) * b.uz) < b.deep + pad); }
  stir() { this.stirred++; }
  /** The nearest block a ray meets, leaving out the ones `team` sees through. */
  private meet(o: THREE.Vector3, d: THREE.Vector3, near: number, far: number, team?: number): RayHit | null {
    let best: RayHit | null = null;
    for (const b of this.blocks) { if (team !== undefined && b.team === team) continue; const t = into(b, o, d, near, this.n); if (t <= (best?.distance ?? far)) best = { point: o.clone().addScaledVector(d, t), normal: this.n.clone(), distance: t, surface: b.surface, block: b }; }
    return best;
  }
  /** The blocks `team` sees through within `far` of `o` along `d`, each where the ray goes in. */
  windows(o: THREE.Vector3, d: THREE.Vector3, far: number, team: number): RayHit[] {
    const out: RayHit[] = []; for (const b of this.blocks) { if (b.team !== team) continue; const t = into(b, o, d, 0, this.n); if (t <= far) out.push({ point: o.clone().addScaledVector(d, t), normal: this.n.clone(), distance: t, surface: b.surface, block: b }); } return out;
  }
  private n = new THREE.Vector3();
  /** @param team the side whose own blocks it goes through */
  cast(o: THREE.Vector3, d: THREE.Vector3, far: number, near = 0, clips = false, team?: number): RayHit | null {
    const map = this.map(o, d, far, near, clips); return this.blocks.length ? this.meet(o, d, near, map?.distance ?? far, team) ?? map : map;
  }
  /** For a lot of short rays inside `box`, clip volumes included: the map's triangles there are gathered once, so each ray tests those few instead of walking the whole tree. `meets` answers as `cast(o, d, far, 0, true)` would whether there's anything, `first` where the nearest thing is and which way it faces, and `crosses` whether `crossed` would find something, all measured as the tree measures. A ray that leaves the box is asked of the whole map. */
  nearby(box: THREE.Box3): Nearby {
    const pos = this.bvh.geometry.attributes.position!, tris: THREE.Vector3[] = [], ids: number[] = [], t = new THREE.Box3(), end = new THREE.Vector3(), ray = new THREE.Ray(), at = new THREE.Vector3(), n = new THREE.Vector3();
    this.bvh.shapecast({
      intersectsBounds: (b) => b.intersectsBox(box),
      intersectsTriangle: (_t: THREE.Triangle, i: number) => { const a = new THREE.Vector3().fromBufferAttribute(pos, i * 3), b = new THREE.Vector3().fromBufferAttribute(pos, i * 3 + 1), c = new THREE.Vector3().fromBufferAttribute(pos, i * 3 + 2); if (t.makeEmpty().expandByPoint(a).expandByPoint(b).expandByPoint(c).intersectsBox(box)) { tris.push(a, b, c); ids.push(i); } return false; },
    });
    const inside = (o: THREE.Vector3, d: THREE.Vector3, far: number) => box.containsPoint(o) && box.containsPoint(end.copy(o).addScaledVector(d, far));
    return {
      meets: (o, d, far) => {
        if (!inside(o, d, far)) return !!this.cast(o, d, far, 0, true);
        ray.origin.copy(o); ray.direction.copy(d);
        for (let k = 0; k < tris.length; k += 3) if (ray.intersectTriangle(tris[k]!, tris[k + 1]!, tris[k + 2]!, false, at)) { const s = ray.origin.distanceTo(at); if (s >= 0 && s <= far) return true; }
        for (const b of this.blocks) if (into(b, o, d, 0, n) <= far) return true;
        return false;
      },
      first: (o, d, far) => {
        if (!inside(o, d, far)) return this.cast(o, d, far, 0, true);
        ray.origin.copy(o); ray.direction.copy(d); let best = Infinity, hit = -1, tie = false;
        for (let k = 0; k < tris.length; k += 3) if (ray.intersectTriangle(tris[k]!, tris[k + 1]!, tris[k + 2]!, false, at)) { const s = ray.origin.distanceTo(at); if (s >= 0 && s <= far && s <= best) { tie = s === best; best = s; hit = k; } }
        // two faces met at the very same distance: only the tree knows which of them it would give
        if (tie) return this.cast(o, d, far, 0, true);
        let out: Pick<RayHit, "point" | "normal"> | null = null;
        if (hit >= 0) { ray.intersectTriangle(tris[hit]!, tris[hit + 1]!, tris[hit + 2]!, false, at); const m = THREE.Triangle.getNormal(tris[hit]!, tris[hit + 1]!, tris[hit + 2]!, new THREE.Vector3()); if (m.dot(d) > 0) m.negate(); out = { point: at.clone(), normal: m }; }
        for (const b of this.blocks) { const s = into(b, o, d, 0, n); if (s <= (out ? best : far)) { best = s; out = { point: o.clone().addScaledVector(d, s), normal: n.clone() }; } }
        return out;
      },
      crosses: (a, b) => {
        if (!box.containsPoint(a) || !box.containsPoint(b)) return !!this.crossed(a, b);
        const d = ray.direction.subVectors(b, a), far = d.length(); if (far < 1e-6) return false; d.divideScalar(far); ray.origin.copy(a);
        for (let near = 0; ;) {
          let best = Infinity, hit = -1, tie = false;
          for (let k = 0; k < tris.length; k += 3) if (ray.intersectTriangle(tris[k]!, tris[k + 1]!, tris[k + 2]!, false, at)) { const s = ray.origin.distanceTo(at); if (s >= near && s <= far && s <= best) { tie = s === best; best = s; hit = k; } }
          if (hit < 0) return false; if (tie) return !!this.crossed(a, b);
          if (this.clip[ids[hit / 3]!] && THREE.Triangle.getNormal(tris[hit]!, tris[hit + 1]!, tris[hit + 2]!, n).dot(d) > 0) { near = best + 1e-4; continue; }
          return true;
        }
      },
    };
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
  /** True when nothing solid lies between two points. `was` is a triangle of the map that blocked this line of sight before: when it still does, that settles it without searching the map. After a false, `blocker` is the triangle that did it, or -1. `team` sees through its own blocks. */
  clear(a: THREE.Vector3, b: THREE.Vector3, was = -1, team?: number): boolean {
    this.blocker = -1; this.ray.origin.copy(a); this.ray.direction.subVectors(b, a);
    const L = this.ray.direction.length(); if (L < 1e-3) return true;
    this.ray.direction.divideScalar(L); if (this.blocks.length && this.meet(a, this.ray.direction, 0, L - 0.02, team)) return false;
    if (was >= 0 && this.still(was, L - 0.02)) { this.blocker = was; return false; }
    // a clip volume hides nothing, but whatever stands behind it still does
    for (let near = 0; ;) { const h = this.bvh.raycastFirst(this.ray, THREE.DoubleSide, near, L - 0.02); if (!h) return true; if (!this.clip[h.faceIndex!]) { this.blocker = h.faceIndex!; return false; } near = h.distance + 0.01; }
  }
  blocker = -1;
  /** Whether the ray meets solid triangle `i` before `far`, measured as the tree measures it. The search in `clear` steps a centimetre past each clip face it meets, so with a clip face just in front of `i` this says no and lets the search decide. */
  private still(i: number, far: number) {
    if (this.clip[i]) return false; const pos = this.bvh.geometry.attributes.position!, { a, b, c } = this.tri;
    a.fromBufferAttribute(pos, i * 3); b.fromBufferAttribute(pos, i * 3 + 1); c.fromBufferAttribute(pos, i * 3 + 2);
    if (!this.ray.intersectTriangle(a, b, c, false, this.a)) return false; const d = this.ray.origin.distanceTo(this.a); if (d < 0 || d > far) return false;
    // the bit of the ray where a clip face would matter, as a box
    const o = this.ray.origin, v = this.ray.direction, n = Math.max(0, d - 0.02), f = d + 0.001, e = 1e-3, x0 = Math.min(o.x + v.x * n, o.x + v.x * f) - e, x1 = Math.max(o.x + v.x * n, o.x + v.x * f) + e, y0 = Math.min(o.y + v.y * n, o.y + v.y * f) - e, y1 = Math.max(o.y + v.y * n, o.y + v.y * f) + e, z0 = Math.min(o.z + v.z * n, o.z + v.z * f) - e, z1 = Math.max(o.z + v.z * n, o.z + v.z * f) + e;
    const { cells, bounds } = this.clipGrid();
    for (let gx = Math.floor(x0 / FENCE); gx <= Math.floor(x1 / FENCE); gx++) for (let gz = Math.floor(z0 / FENCE); gz <= Math.floor(z1 / FENCE); gz++) for (const t of cells.get(gx * 65536 + gz) ?? []) { const k = t * 6; if (bounds[k]! <= x1 && bounds[k + 3]! >= x0 && bounds[k + 1]! <= y1 && bounds[k + 4]! >= y0 && bounds[k + 2]! <= z1 && bounds[k + 5]! >= z0) return false; }
    return true;
  }
  /** The bounds of each clip triangle, and which of them reach into each square of the map. */
  private clipIndex?: { cells: Map<number, number[]>; bounds: Float64Array };
  private clipGrid() {
    if (this.clipIndex) return this.clipIndex; const pos = this.bvh.geometry.attributes.position!, cells = new Map<number, number[]>(), bounds = new Float64Array(this.clip.length * 6), p = new THREE.Vector3();
    for (let i = 0; i < this.clip.length; i++) {
      if (!this.clip[i]) continue; const k = i * 6; bounds.fill(Infinity, k, k + 3); bounds.fill(-Infinity, k + 3, k + 6);
      for (let j = 0; j < 3; j++) { p.fromBufferAttribute(pos, i * 3 + j); bounds[k] = Math.min(bounds[k]!, p.x); bounds[k + 1] = Math.min(bounds[k + 1]!, p.y); bounds[k + 2] = Math.min(bounds[k + 2]!, p.z); bounds[k + 3] = Math.max(bounds[k + 3]!, p.x); bounds[k + 4] = Math.max(bounds[k + 4]!, p.y); bounds[k + 5] = Math.max(bounds[k + 5]!, p.z); }
      for (let gx = Math.floor(bounds[k]! / FENCE); gx <= Math.floor(bounds[k + 3]! / FENCE); gx++) for (let gz = Math.floor(bounds[k + 2]! / FENCE); gz <= Math.floor(bounds[k + 5]! / FENCE); gz++) { const c = gx * 65536 + gz; let l = cells.get(c); if (!l) cells.set(c, (l = [])); l.push(i); }
    }
    return (this.clipIndex = { cells, bounds });
  }
  /** What a point going straight from `a` to `b` would pass through, map edges and all, and which way it faces back at you. Null when the way is clear, and on the way out of a clip volume. Things standing on the map don't count, since one can go up right where you are. */
  crossed(a: THREE.Vector3, b: THREE.Vector3): THREE.Vector3 | null {
    const d = this.ray.direction.subVectors(b, a), far = d.length(); if (far < 1e-6) return null; d.divideScalar(far); this.ray.origin.copy(a);
    for (let near = 0; ;) { const h = this.bvh.raycastFirst(this.ray, THREE.DoubleSide, near, far); if (!h) return null; const n = h.face!.normal, out = n.dot(d) > 0; if (out && this.clip[h.faceIndex!]) { near = h.distance + 1e-4; continue; } return out ? n.clone().negate() : n.clone(); }
  }
  /** True when nearly every way you look from `p` along the level you see the back of a surface: you're inside something solid. Two that butt together show each other's ends, so a couple of fronts are let off. Out in the open the first three looks settle it. */
  buried(p: THREE.Vector3): boolean {
    let fronts = 0; this.ray.origin.copy(p);
    for (const d of ROUND) { this.ray.direction.copy(d); for (let near = 0; ;) { const h = this.bvh.raycastFirst(this.ray, THREE.DoubleSide, near, 60); if (h && this.clip[h.faceIndex!]) { near = h.distance + 0.01; continue; } if ((!h || h.face!.normal.dot(d) < 0.02) && ++fronts > 2) return false; break; } }
    return true;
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
    out.ground = false; out.wall = false; out.ceil = false; out.groundN.set(0, 0, 0); out.wallN.set(0, 0, 0); out.slip.set(0, 0, 0);
    for (let it = 0; it < 4; it++) {
      this.moved = false;
      this.seg.start.set(p.x, p.y + radius, p.z); this.seg.end.set(p.x, p.y + Math.max(radius + 0.01, height - radius), p.z);
      this.box.set(this.a.set(p.x, Math.min(this.seg.start.y, this.seg.end.y), p.z), this.b.set(p.x, Math.max(this.seg.start.y, this.seg.end.y), p.z)).expandByScalar(radius);
      const patch = this.patch(this.box);
      // the triangles the tree would hand over for this box, in its order, so a body ends up exactly where walking the tree would put it
      if (patch) { const { leaves, starts, tris, ids, shape: f } = patch, { start: s, end: e } = this.seg, bx = this.box, r = radius + 1e-4;
        for (let l = 0, n = starts.length; l < n; l++) {
          const k = l * 6; if (leaves[k]! > bx.max.x || leaves[k + 3]! < bx.min.x || leaves[k + 1]! > bx.max.y || leaves[k + 4]! < bx.min.y || leaves[k + 2]! > bx.max.z || leaves[k + 5]! < bx.min.z) continue;
          for (let j = starts[l]!, end = starts[l + 1] ?? tris.length; j < end; j++) {
            // skip only triangles that can't be within the radius: too far off along an axis, wholly to one side of their plane, or out past an edge
            const q = j * SHAPE; if (f[q]! > Math.max(s.x, e.x) + r || f[q + 3]! < Math.min(s.x, e.x) - r || f[q + 1]! > Math.max(s.y, e.y) + r || f[q + 4]! < Math.min(s.y, e.y) - r || f[q + 2]! > Math.max(s.z, e.z) + r || f[q + 5]! < Math.min(s.z, e.z) - r) continue;
            const w = q + 6, sx = s.x, sy = s.y, sz = s.z, ex = e.x, ey = e.y, ez = e.z, ps = f[w]! * sx + f[w + 1]! * sy + f[w + 2]! * sz - f[w + 3]!, pe = f[w]! * ex + f[w + 1]! * ey + f[w + 2]! * ez - f[w + 3]!;
            if ((ps >= r && pe >= r) || (ps <= -r && pe <= -r)) continue; let off = false;
            for (let k = w + 4; k < q + SHAPE; k += 4) if (f[k]! * sx + f[k + 1]! * sy + f[k + 2]! * sz - f[k + 3]! >= r && f[k]! * ex + f[k + 1]! * ey + f[k + 2]! * ez - f[k + 3]! >= r) { off = true; break; }
            if (!off) this.touch(tris[j]!, ids[j]!, radius, clips, out);
          }
        }
      } else this.bvh.shapecast({ intersectsBounds: (b) => b.intersectsBox(this.box), intersectsTriangle: (t: THREE.Triangle, i: number) => this.touch(t as ExtendedTriangle, i, radius, clips, out) });
      let moved = this.moved;
      for (const k of this.blocks) {
        // upright against upright, so in the block's own frame it's a point against a rectangle and one span of heights against another
        const s = this.seg.start, lx = (s.x - k.x) * k.ux + (s.z - k.z) * k.uz, lz = (s.z - k.z) * k.ux - (s.x - k.x) * k.uz, lo = s.y - k.y, hi = this.seg.end.y - k.y, n = this.a;
        n.set(lx - Math.max(-k.wide, Math.min(k.wide, lx)), lo > k.tall ? lo - k.tall : hi < 0 ? hi : 0, lz - Math.max(-k.deep, Math.min(k.deep, lz))); const d = n.length(); if (d >= radius) continue;
        let push = radius - d; if (d > 1e-6) n.divideScalar(d); else { const up = k.tall - lo, x = k.snug ? Infinity : k.wide - Math.abs(lx), z = k.deep - Math.abs(lz), least = Math.min(up, x, z); push = least + radius; if (least === up) n.set(0, 1, 0); else if (least === x) n.set(Math.sign(lx) || 1, 0, 0); else n.set(0, 0, Math.sign(lz) || 1); }
        n.set(n.x * k.ux - n.z * k.uz, n.y, n.x * k.uz + n.z * k.ux); this.seg.start.addScaledVector(n, push); this.seg.end.addScaledVector(n, push); moved = true;
        if (n.y > 0.64) { out.ground = true; out.groundN.add(n); out.slip.x += n.x * push; out.slip.z += n.z * push; } else if (n.y < -0.5) out.ceil = true; else { out.wall = true; out.wallN.add(n); }
      }
      p.set(this.seg.start.x, this.seg.start.y - radius, this.seg.start.z);
      if (!moved) break;
    }
    if (out.wall) { out.wallN.y = 0; if (out.wallN.lengthSq() > 1e-6) out.wallN.normalize(); else out.wall = false; }
    if (out.ground) out.groundN.normalize();
    return out;
  }
  private moved = false;
  /** Pushes the capsule's segment out of a triangle within its radius. */
  private touch(t: ExtendedTriangle, i: number, radius: number, clips: boolean, out: Contact) {
    if (!clips && this.clip[i]) return false;
    this.tri.copy(t);
    const d = t.closestPointToSegment(this.seg, this.a, this.b);
    if (d >= radius) return false;
    const n = this.b.sub(this.a);
    if (d < 1e-6) { this.tri.getNormal(n); } else n.divideScalar(d);
    const push = radius - d;
    this.seg.start.addScaledVector(n, push); this.seg.end.addScaledVector(n, push);
    this.moved = true;
    if (n.y > 0.64) { out.ground = true; out.groundN.add(n); out.slip.x += n.x * push; out.slip.z += n.z * push; } else if (n.y < -0.5) out.ceil = true; else { out.wall = true; out.wallN.add(n); }
    return false;
  }
  /** Every body is pushed out of the map three times a frame, nearly where it was last time, so it walks the tree once for a bigger box and reuses that for a few frames. Null for a box too big to keep. */
  private patches: Patch[] = []; private ready: ExtendedTriangle[] = []; private shapes: number[][] = [];
  private patch(box: THREE.Box3): Patch | null {
    const ps = this.patches;
    for (let i = 0; i < ps.length; i++) { const p = ps[i]!; if (p.box.containsBox(box)) { if (i > 0) { ps.splice(i, 1); ps.unshift(p); } return p; } }
    if (box.max.y - box.min.y > 3 || box.max.x - box.min.x > 2) return null;
    const big = box.clone().expandByScalar(SPARE), p: Patch = { box: big, leaves: [], starts: [], tris: [], ids: [], shape: [] }, all = new THREE.Box3(new THREE.Vector3(-Infinity, -Infinity, -Infinity), new THREE.Vector3(Infinity, Infinity, Infinity)), pos = this.bvh.geometry.attributes.position!;
    let leaf: THREE.Box3 | null = null;
    this.bvh.shapecast({
      intersectsBounds: (b, isLeaf) => { const hit = b.intersectsBox(big); if (hit && isLeaf) leaf = b.clone(); return hit; },
      // a tree that is one leaf goes straight to its triangles without asking about bounds
      intersectsRange: () => { const b = leaf ?? all; leaf = null; p.leaves.push(b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z); p.starts.push(p.tris.length); return false; },
      intersectsTriangle: (_t: THREE.Triangle, i: number) => {
        let e = this.ready[i], f = this.shapes[i];
        if (!e || !f) {
          e = this.ready[i] = new ExtendedTriangle(); e.a.fromBufferAttribute(pos, i * 3); e.b.fromBufferAttribute(pos, i * 3 + 1); e.c.fromBufferAttribute(pos, i * 3 + 2); e.needsUpdate = true;
          f = this.shapes[i] = [Math.min(e.a.x, e.b.x, e.c.x), Math.min(e.a.y, e.b.y, e.c.y), Math.min(e.a.z, e.b.z, e.c.z), Math.max(e.a.x, e.b.x, e.c.x), Math.max(e.a.y, e.b.y, e.c.y), Math.max(e.a.z, e.b.z, e.c.z)];
          const n = this.b.subVectors(e.c, e.b).cross(this.a.subVectors(e.a, e.b)), L = n.length(); if (L > 1e-12) n.divideScalar(L); else n.set(NaN, NaN, NaN); f.push(n.x, n.y, n.z, n.dot(e.a));
          for (const [u, v] of [[e.a, e.b], [e.b, e.c], [e.c, e.a]] as const) { const m = this.a.subVectors(v, u).cross(n).normalize(); f.push(m.x, m.y, m.z, m.dot(u)); }
        }
        p.tris.push(e); p.ids.push(i); for (let k = 0; k < SHAPE; k++) p.shape.push(f[k]!); return false;
      },
    });
    ps.unshift(p); if (ps.length > PATCHES) ps.pop(); return p;
  }
}
const INTO = { p: new Float64Array(3), v: new Float64Array(3), lo: new Float64Array(3), hi: new Float64Array(3), m: new Float64Array(3) };
/** How far along a ray it meets block `b`, as the map's own triangles would answer: the near face, or the far one from inside. Sets `n` to the way that face looks. NaN when it misses, or meets it only before `near`. */
function into(b: Block, o: THREE.Vector3, d: THREE.Vector3, near: number, n: THREE.Vector3): number {
  // every ray asks this of every block, so it makes nothing new
  const { p, v, lo, hi, m } = INTO; p[0] = (o.x - b.x) * b.ux + (o.z - b.z) * b.uz; p[1] = o.y - b.y; p[2] = (o.z - b.z) * b.ux - (o.x - b.x) * b.uz; v[0] = d.x * b.ux + d.z * b.uz; v[1] = d.y; v[2] = d.z * b.ux - d.x * b.uz; lo[0] = -b.wide; lo[2] = -b.deep; hi[0] = b.wide; hi[1] = b.tall; hi[2] = b.deep; let t0 = -Infinity, t1 = Infinity, a0 = 0, a1 = 0;
  for (let a = 0; a < 3; a++) { if (Math.abs(v[a]!) < 1e-9) { if (p[a]! < lo[a]! || p[a]! > hi[a]!) return NaN; continue; } const x = (lo[a]! - p[a]!) / v[a]!, y = (hi[a]! - p[a]!) / v[a]!, i = Math.min(x, y), j = Math.max(x, y); if (i > t0) { t0 = i; a0 = a; } if (j < t1) { t1 = j; a1 = a; } }
  if (t0 > t1) return NaN; const out = t0 < near, t = out ? t1 : t0, a = out ? a1 : a0; if (t < near) return NaN;
  m[0] = m[1] = m[2] = 0; m[a] = v[a]! > 0 ? -1 : 1; n.set(m[0]! * b.ux - m[2]! * b.uz, m[1]!, m[0]! * b.uz + m[2]! * b.ux); return t;
}
/** Rays asked of one small part of the map. See `Collision.nearby`. */
export interface Nearby {
  meets(o: THREE.Vector3, d: THREE.Vector3, far: number): boolean;
  first(o: THREE.Vector3, d: THREE.Vector3, far: number): Pick<RayHit, "point" | "normal"> | null;
  /** Whether `crossed(a, b)` would find something. */
  crosses(a: THREE.Vector3, b: THREE.Vector3): boolean;
}
export interface Contact { ground: boolean; wall: boolean; ceil: boolean; groundN: THREE.Vector3; wallN: THREE.Vector3; /** how far the floor alone pushed the body across, along its slant: x and z */ slip: THREE.Vector3 }
export const newContact = (): Contact => ({ ground: false, wall: false, ceil: false, groundN: new THREE.Vector3(), wallN: new THREE.Vector3(), slip: new THREE.Vector3() });
