import * as THREE from "three";
import type { Batch, LooseThing, PropPlacement } from "../world/kit";
import type { SurfaceId } from "../world/surfaces";
import type { Fall, LooseThings } from "../game/loose";

interface Skin { pos: THREE.BufferAttribute; nor: THREE.BufferAttribute; /** both as they were built */ rest: { pos: Float32Array; nor: Float32Array }; /** where each thing's corners are */ at: [from: number, to: number][] }

const casts = (t: LooseThing) => t.kind.does !== "slides" && t.kind.does !== "sheds";
/** What a snowy branch is multiplied by once its snow has gone. */
const BARE = [0.2, 0.27, 0.19] as const;

/** Every loose thing on a map: one mesh for each surface they're made of, however many there are. While they stay put it's a wall like any other, and nothing is worked out or sent. */
export class LooseDrawn {
  private skins: Skin[] = []; private held = new Map<number, { all: THREE.InstancedMesh; j: number; rest: THREE.Matrix4 }[]>(); private who: LooseThings | null = null; private turn = -1; /** the sun shadows still have something in them that has moved */ private stale = false; /** what isn't where it was built, and the fall it was last drawn for once that was over */ private moved = new Map<number, Fall | null>();
  constructor(readonly list: readonly LooseThing[], group: THREE.Group, /** `casts` says whether it's in everybody's sun shadow */ mesh: (id: SurfaceId, b: Batch, casts: boolean) => THREE.Mesh, /** draws the sun shadows of whatever stands still again */ private recast: () => void, /** what the map's own leaves are drawn with */ private leaves: () => THREE.BufferGeometry | null = () => null) {
    for (const id of new Set(list.flatMap((t) => [...t.drawn.keys()]))) {
      const all: Batch = { pos: [], nor: [], uv: [], col: [], idx: [] }, at: Skin["at"] = [];
      for (const t of list) { const b = t.drawn.get(id), from = all.pos.length / 3; if (b) { for (const k of ["pos", "nor", "uv", "col"] as const) for (const v of b[k]) all[k].push(v); for (const v of b.idx) all.idx.push(v + from); } at.push([from, all.pos.length / 3]); }
      // what lies on a roof is in the roof's own shadow, and cast there it would leave one behind on the bare tiles
      const o = mesh(id, all, list.some((t) => casts(t) && t.drawn.has(id))), get = (n: string) => { const a = o.geometry.getAttribute(n) as THREE.BufferAttribute; a.setUsage(THREE.DynamicDrawUsage); return a; }, pos = get("position"), nor = get("normal"); this.skins.push({ pos, nor, at, rest: { pos: (pos.array as Float32Array).slice(), nor: (nor.array as Float32Array).slice() } }); group.add(o);
    }
  }
  /** Takes charge of the ones among a model's copies that can come off. */
  hold(list: readonly PropPlacement[], all: THREE.InstancedMesh) { this.list.forEach((t, i) => { const j = t.prop ? list.indexOf(t.prop) : -1; if (j < 0) return; const rest = new THREE.Matrix4(); all.getMatrixAt(j, rest); this.held.set(i, [...(this.held.get(i) ?? []), { all, j, rest }]); }); }
  /** Draws them as they are now. A match and a clip of it each have their own, and whoever is about to draw shows theirs. */
  show(who: LooseThings) {
    if (who === this.who && who.turn === this.turn) return; if (who !== this.who) for (const i of this.moved.keys()) this.moved.set(i, null); this.who = who; this.turn = who.turn;
    for (const i of this.moved.keys()) if (who.whole(i)) { this.put(i, null); this.moved.delete(i); }
    for (const [i, f] of who.falls) { if (f.age < f.wait || this.list[i]!.kind.does === "trickles" || (f.done && this.moved.get(i) === f)) continue; this.put(i, who); this.moved.set(i, f.done ? f : null); }
    // once for the lot, when they've all come to rest
    if (this.stale && !who.moving) { this.stale = false; this.recast(); }
  }
  private p = new THREE.Vector3(); private q = new THREE.Quaternion(); private v = new THREE.Vector3(); private n = new THREE.Vector3(); private m = new THREE.Matrix4(); private back = new THREE.Matrix4(); private s = new THREE.Vector3();
  /** The colours of the trees that have shed, as they were built. */
  private snowy = new Map<number, Float32Array>();
  /** A tree's branches go green from the top down, as far as its snow has come. */
  private strip(i: number, who: LooseThings | null) {
    const [from, to] = this.list[i]!.leaves!, geo = this.leaves(); if (!geo) return; const col = geo.getAttribute("color") as THREE.BufferAttribute, pos = geo.getAttribute("position"), C = col.array as Float32Array; let was = this.snowy.get(i); if (!was) this.snowy.set(i, (was = C.slice(from * 3, to * 3)));
    if (!who) { C.set(was, from * 3); this.snowy.delete(i); } else { const s = who.shedding(i); for (let v = from; v < to; v++) { const under = s.from - pos.getY(v), k = Math.min(1, Math.max(0, under / 1.1)) * Math.min(1, Math.max(0, (s.down - under) / 1.6 + 0.3)); for (let c = 0; c < 3; c++) C[v * 3 + c] = was[(v - from) * 3 + c]! * (1 + (BARE[c]! - 1) * k); } }
    col.addUpdateRange(from * 3, (to - from) * 3); col.needsUpdate = true;
  }
  private put(i: number, who: LooseThings | null) {
    const t = this.list[i]!; if (t.leaves) return this.strip(i, who); this.stale ||= casts(t); const { p, q, v, n } = this, { size, lump, heap } = who?.pose(i, p, q) ?? { size: 1, lump: 0, heap: 0 }, [ax, ay, az] = t.at, thin = t.half.indexOf(Math.min(...t.half)), up = t.axes[thin]!, [one, two] = [(thin + 1) % 3, (thin + 2) % 3], a = t.axes[one]!, b = t.axes[two]!, ha = t.half[one]!, hb = t.half[two]!, high = t.half[thin]!;
    for (const { pos, nor, rest, at } of this.skins) {
      const [from, to] = at[i]!; if (from === to) continue; const P = pos.array as Float32Array, N = nor.array as Float32Array;
      if (!who) { P.set(rest.pos.subarray(from * 3, to * 3), from * 3); N.set(rest.nor.subarray(from * 3, to * 3), from * 3); } else for (let o = from * 3; o < to * 3; o += 3) {
        if (!size) { P[o] = ax; P[o + 1] = ay; P[o + 2] = az; continue; }
        v.set(rest.pos[o]! - ax, rest.pos[o + 1]! - ay, rest.pos[o + 2]! - az); n.fromArray(rest.nor, o);
        if (lump || heap) {
          // in the air it draws together into a lump. On the ground it slumps: high in the middle, down to nothing all round, and never quite round
          const x = (v.x * a[0]! + v.y * a[1]! + v.z * a[2]!) / ha, z = (v.x * b[0]! + v.y * b[1]! + v.z * b[2]!) / hb, up0 = v.x * up[0] + v.y * up[1] + v.z * up[2], far = Math.hypot(x, z), r = Math.min(1, Math.max(Math.abs(x), Math.abs(z))), /** takes a square's corners in to a circle */ disc = far ? r / far : 1, top = up0 > 0, way = Math.atan2(z, x), rag = 0.13 * Math.sin(way * 3 + i) + 0.07 * Math.sin(way * 7 + i * 2.3), hub = 1 - r * r;
          const round = disc * (0.66 + rag), fat = Math.min(ha, hb) * (top ? 0.62 : 0.3) * hub * (1 + 0.25 * Math.sin(x * 5 + i) * Math.cos(z * 4 + i)), kx = 1 + (round - 1) * lump, tall = up0 + ((top ? fat : -fat) - up0 * 0.5) * lump;
          const lift = top ? hub * high * (2.6 + 0.8 * Math.sin(x * 4 + i) * Math.cos(z * 5)) * size : 0, k = kx + (disc * (0.95 + rag) * size - kx) * heap, h = heap ? lift * heap + (tall + high) * (1 - heap) : tall, sx = x * ha * k, sz = z * hb * k, m = Math.max(lump, heap), e = (top ? 0.6 : 1.2) * m;
          v.set(a[0]! * sx + b[0]! * sz + up[0] * h, a[1]! * sx + b[1]! * sz + up[1] * h, a[2]! * sx + b[2]! * sz + up[2] * h); n.multiplyScalar(1 - m); const g = (top ? 1 : heap ? 1 : -1) * m; n.set(n.x + up[0] * g + (a[0]! * x + b[0]! * z) * e, n.y + up[1] * g + (a[1]! * x + b[1]! * z) * e, n.z + up[2] * g + (a[2]! * x + b[2]! * z) * e).normalize();
        }
        v.applyQuaternion(q).add(p).toArray(P, o); n.applyQuaternion(q).toArray(N, o);
      }
      for (const c of [pos, nor]) { c.addUpdateRange(from * 3, (to - from) * 3); c.needsUpdate = true; }
    }
    for (const { all, j, rest } of this.held.get(i) ?? []) { all.setMatrixAt(j, who ? this.m.compose(p, q, this.s.setScalar(size)).multiply(this.back.makeTranslation(-ax, -ay, -az)).multiply(rest) : rest); all.instanceMatrix.needsUpdate = true; }
  }
}
