import * as THREE from "three";
import type { Batch, LooseThing, PropPlacement } from "../world/kit";
import { surfaceOf, type SurfaceId } from "../world/surfaces";
import type { Fall, LooseThings } from "../game/loose";
import type { BooksDrawn } from "./shelves";
import type { LeavesDrawn } from "./leaves";
import { spin, type Movers } from "./movers";

interface Skin { pos: THREE.BufferAttribute; nor: THREE.BufferAttribute; /** both as they were built */ rest: { pos: Float32Array; nor: Float32Array }; /** where each thing's corners are */ at: [from: number, to: number][]; /** how each corner is off from perfectly round once it's crumpled: its rim, its body, and the heap it leaves. Worked out the first time it's needed */ own: Float32Array }

/** Seconds in which one that comes off something swinging gets from where that had it to where it falls. */
const LEAVES = 0.4;
/** Works out how far off round a corner is, for one that's `x` and `z` from the middle of thing `i`. */
function uneven(own: Float32Array, o: number, i: number, x: number, z: number) { const way = Math.atan2(z, x); own[o] = 0.13 * Math.sin(way * 3 + i) + 0.07 * Math.sin(way * 7 + i * 2.3); own[o + 1] = 1 + 0.25 * Math.sin(x * 5 + i) * Math.cos(z * 4 + i); own[o + 2] = 2.6 + 0.8 * Math.sin(x * 4 + i) * Math.cos(z * 5); }
const casts = (t: LooseThing) => t.kind.does !== "slides" && t.kind.does !== "sheds";
/** What a snowy branch is multiplied by once its snow has gone. */
const BARE = [0.2, 0.27, 0.19] as const;

/** What a mound becomes besides itself: a trail to the edge, what falls from it, and the pile below. */
const SPARE = 3;
/** Copies of a mound for those, without their undersides. They wait inside it, shrunk to a point. */
function spares(t: LooseThing, b: Batch, all: Batch) {
  for (let c = 0; c < SPARE; c++) { const from = all.pos.length / 3; for (let i = 0; i < b.pos.length; i += 3) all.pos.push(...t.at); for (const k of ["nor", "uv", "col"] as const) for (const v of b[k]) all[k].push(v); for (let i = 0; i < b.idx.length; i += 3) if (b.nor[b.idx[i]! * 3 + 1]! > -0.5) for (let j = 0; j < 3; j++) all.idx.push(b.idx[i + j]! + from); }
}

/** Every loose thing on a map: one mesh for each surface they're made of, however many there are. While they stay put it's a wall like any other, and nothing is worked out or sent. */
export class LooseDrawn {
  private skins: Skin[] = []; private held = new Map<number, { all: THREE.InstancedMesh; j: number; rest: THREE.Matrix4 }[]>(); private who: LooseThings | null = null; private turn = -1; /** the sun shadows still have something in them that has moved */ private stale = false; /** what isn't where it was built, and the fall it was last drawn for once that was over */ private moved = new Map<number, Fall | null>(); /** what swings along with each thing that hangs */ private riders = new Map<number, number[]>(); private rocked = new Set<number>();
  constructor(readonly list: readonly LooseThing[], group: THREE.Group, /** `casts` says whether it's in everybody's sun shadow */ mesh: (id: SurfaceId, b: Batch, casts: boolean) => THREE.Mesh, /** draws the sun shadows of whatever stands still again */ private recast: () => void, /** what the things some of them hang on are drawn by */ private movers: Pick<Movers, "at"> = { at: () => null }, /** what the map's own leaves are drawn with */ private leaves: () => THREE.BufferGeometry | null = () => null, /** the books, which are drawn on their own */ readonly books: BooksDrawn | null = null, /** and the leaves that come out of its trees */ private fallen: LeavesDrawn | null = null) {
    list.forEach(({ hangs }, i) => { if (hangs === undefined) return; const all = this.riders.get(hangs); if (all) all.push(i); else this.riders.set(hangs, [i]); });
    for (const id of new Set(list.flatMap((t) => [...t.drawn.keys()]))) {
      const lit = list.some((t) => t.drawn.get(id)?.fade), all: Batch = { pos: [], nor: [], uv: [], col: [], idx: [], ...(lit && { fade: [] }) }, at: Skin["at"] = [];
      for (const t of list) { const b = t.drawn.get(id), from = all.pos.length / 3; if (b) { for (const k of ["pos", "nor", "uv", "col"] as const) for (const v of b[k]) all[k].push(v); for (const v of b.idx) all.idx.push(v + from); if (t.kind.does === "spills") spares(t, b, all); if (lit) for (let i = from, n = all.pos.length / 3; i < n; i++) all.fade!.push(b.fade?.[(i - from) % (b.pos.length / 3)] ?? (surfaceOf(id).bound ? 1 : 2)); } at.push([from, all.pos.length / 3]); }
      // what lies on a roof is in the roof's own shadow, and cast there it would leave one behind on the bare tiles
      const o = mesh(id, all, list.some((t) => casts(t) && t.drawn.has(id))), get = (n: string) => { const a = o.geometry.getAttribute(n) as THREE.BufferAttribute; a.setUsage(THREE.DynamicDrawUsage); return a; }, pos = get("position"), nor = get("normal"); this.skins.push({ pos, nor, at, own: new Float32Array(pos.array.length), rest: { pos: (pos.array as Float32Array).slice(), nor: (nor.array as Float32Array).slice() } }); group.add(o);
    }
  }
  /** Takes charge of the ones among a model's copies that can come off. */
  hold(list: readonly PropPlacement[], all: THREE.InstancedMesh) { this.list.forEach((t, i) => { const j = t.prop ? list.indexOf(t.prop) : -1; if (j < 0) return; const rest = new THREE.Matrix4(); all.getMatrixAt(j, rest); this.held.set(i, [...(this.held.get(i) ?? []), { all, j, rest }]); }); }
  /** Draws them as they are now. A match and a clip of it each have their own, and whoever is about to draw shows theirs. What they hang on has to be where it is by now. */
  show(who: LooseThings) { this.books?.show(who); this.fallen?.show(who); this.fall(who); this.ride(who); }
  /** Takes along whatever still hangs on something that's swinging. */
  private ride(who: LooseThings) {
    for (const [on, all] of this.riders) {
      const m = this.movers.at(on); if (m) this.rocked.add(on); else if (!this.rocked.delete(on)) continue;
      for (const { pos, nor, rest, at } of this.skins) {
        let lo = Infinity, hi = -1; for (const i of all) { const [from, to] = at[i]!, f = who.falls.get(i); if (from === to || (f && f.age >= f.wait)) continue; lo = Math.min(lo, from); hi = Math.max(hi, to); for (const [c, r, far] of [[pos, rest.pos, 1], [nor, rest.nor, 0]] as const) if (m) spin(r, c.array as Float32Array, from * 3, to * 3, m.elements, far); else (c.array as Float32Array).set(r.subarray(from * 3, to * 3), from * 3); }
        if (hi > lo) for (const c of [pos, nor]) { c.addUpdateRange(lo * 3, (hi - lo) * 3); c.needsUpdate = true; }
      }
    }
  }
  private fall(who: LooseThings) {
    if (who === this.who && who.turn === this.turn) return; if (who !== this.who) for (const i of this.moved.keys()) this.moved.set(i, null); this.who = who; this.turn = who.turn;
    for (const i of this.moved.keys()) if (who.whole(i)) { this.put(i, null); this.moved.delete(i); }
    for (const [i, f] of who.falls) { if (i >= this.list.length || f.age < f.wait || this.list[i]!.kind.does === "trickles" || this.list[i]!.kind.does === "scatters" || (f.done && this.moved.get(i) === f)) continue; this.put(i, who); this.moved.set(i, f.done ? f : null); }
    // once for the lot, when they've all come to rest
    if (this.stale && !who.moving) { this.stale = false; this.recast(); }
  }
  private p = new THREE.Vector3(); private q = new THREE.Quaternion(); private v = new THREE.Vector3(); private n = new THREE.Vector3(); private m = new THREE.Matrix4(); private back = new THREE.Matrix4(); private s = new THREE.Vector3();
  /** A mound that's running out. All its parts are the one shape, pulled about. */
  private pour(i: number, s: NonNullable<ReturnType<LooseThings["spill"]>>) {
    const t = this.list[i]!, { n } = this, { gone, flow, down, piled, way: { x: wx, z: wz }, edge, rest: foot } = s, [ax, ay, az] = t.at, wide = Math.max(t.half[0], t.half[2]), high = t.half[1] * 2, low = ay - t.half[1], grown = Math.cbrt(piled), trail = Math.sqrt(gone), run = edge ? Math.hypot(edge.x - ax, edge.z - az) : 0;
    for (const { pos, nor, rest, at } of this.skins) {
      const [from, to] = at[i]!, each = (to - from) / (1 + SPARE); if (!each) continue; const P = pos.array as Float32Array, N = nor.array as Float32Array;
      for (let part = 0; part <= (edge ? SPARE : 0); part++) for (let v = 0; v < each; v++) {
        const r = (from + v) * 3, o = (from + part * each + v) * 3, x = (rest.pos[r]! - ax) / wide, y = (rest.pos[r + 1]! - low) / high, z = (rest.pos[r + 2]! - az) / wide, a = x * wx + z * wz, b = z * wx - x * wz, far = Math.hypot(x, z); n.fromArray(rest.nor, r); let along: number, side: number, up: number, tall: number;
        // it sinks most on the side it runs out of
        if (!part) { const k = 1 - gone * (0.5 + 0.35 * a); along = a * wide - y * gone * 0.07; side = b * wide; up = low + y * high * k; tall = high * k; }
        else if (part === 1) { const long = run - wide * 0.55; along = run - long / 2 + a * long * 0.54; side = b * (0.05 + 0.08 * trail) * (1 + 0.25 * Math.sin(a * 6 + i) - a * 0.3); up = edge!.y + y * (0.02 + 0.05 * (1 - a)) * trail; tall = 0.07; }
        else if (part === 2) { const thick = (0.006 + 0.009 * (1 - y)) * Math.sqrt(flow) * (far ? 1 / far : 0); along = run + 0.03 + 0.13 * Math.sqrt((1 - Math.min(1, y)) * down) + a * thick; side = b * thick; up = edge!.y - (1 - y) * down * (edge!.y - foot!.y); tall = 9; }
        else { const q = Math.atan2(b, a), k = grown * wide * (1.15 + 0.1 * Math.sin(q * 3 + i) + 0.05 * Math.sin(q * 7 + i * 2)); along = run + 0.16 + a * k; side = b * k; up = piled ? foot!.y - 0.01 + y * high * 0.75 * grown : edge!.y; tall = high * 0.75; }
        P[o] = ax + along * wx - side * wz; P[o + 1] = up; P[o + 2] = az + along * wz + side * wx; n.y *= high / tall; n.normalize().toArray(N, o);
      }
      for (const c of [pos, nor]) { c.addUpdateRange(from * 3, (to - from) * 3); c.needsUpdate = true; }
    }
  }
  /** The colours of the trees that have shed, as they were built. */
  private snowy = new Map<number, Float32Array>();
  /** A tree's branches go green from the top down, as far as its snow has come. */
  private strip(i: number, who: LooseThings | null) {
    const [from, to] = this.list[i]!.leaves!, geo = this.leaves(); if (!geo) return; const col = geo.getAttribute("color") as THREE.BufferAttribute, pos = geo.getAttribute("position"), C = col.array as Float32Array; let was = this.snowy.get(i); if (!was) this.snowy.set(i, (was = C.slice(from * 3, to * 3)));
    if (!who) { C.set(was, from * 3); this.snowy.delete(i); } else { const s = who.shedding(i); for (let v = from; v < to; v++) { const under = s.from - pos.getY(v), k = Math.min(1, Math.max(0, under / 1.1)) * Math.min(1, Math.max(0, (s.down - under) / 1.6 + 0.3)); for (let c = 0; c < 3; c++) C[v * 3 + c] = was[(v - from) * 3 + c]! * (1 + (BARE[c]! - 1) * k); } }
    col.addUpdateRange(from * 3, (to - from) * 3); col.needsUpdate = true;
  }
  private put(i: number, who: LooseThings | null) {
    const t = this.list[i]!; if (t.leaves) return this.strip(i, who); this.stale ||= casts(t) && !t.on; const spill = who?.spill(i); if (spill) return this.pour(i, spill); const { p, q, v, n } = this, { size, lump, heap } = who?.pose(i, p, q) ?? { size: 1, lump: 0, heap: 0 }, [ax, ay, az] = t.at, thin = t.half.indexOf(Math.min(...t.half)), up = t.axes[thin]!, [one, two] = [(thin + 1) % 3, (thin + 2) % 3], a = t.axes[one]!, b = t.axes[two]!, ha = t.half[one]!, hb = t.half[two]!, high = t.half[thin]!, /** what comes down all along a roof lies as one low bank, not a row of heaps */ [wide, low] = t.kind.runs ? [1.7, 0.55] : [1, 1], [wa, wb] = one === 0 ? [wide, 1] : [1, wide];
    const f = who?.falls.get(i), left = f ? 1 - (f.age - f.wait) / LEAVES : 0, m = left > 0 && t.hangs !== undefined ? this.movers.at(t.hangs) : null; if (m) p.addScaledVector(v.fromArray(t.at).applyMatrix4(m).sub(n.fromArray(t.at)), left);
    for (const { pos, nor, rest, at, own } of this.skins) {
      const [from, to] = at[i]!; if (from === to) continue; const P = pos.array as Float32Array, N = nor.array as Float32Array;
      if (!who) { P.set(rest.pos.subarray(from * 3, to * 3), from * 3); N.set(rest.nor.subarray(from * 3, to * 3), from * 3); }
      // still in one piece and on its way down the roof
      else if (size === 1 && !lump && !heap && q.w === 1) { const dx = p.x - ax, dy = p.y - ay, dz = p.z - az, R = rest.pos; for (let o = from * 3; o < to * 3; o += 3) { P[o] = R[o]! + dx; P[o + 1] = R[o + 1]! + dy; P[o + 2] = R[o + 2]! + dz; } N.set(rest.nor.subarray(from * 3, to * 3), from * 3); }
      else for (let o = from * 3; o < to * 3; o += 3) {
        if (!size) { P[o] = ax; P[o + 1] = ay; P[o + 2] = az; continue; }
        v.set(rest.pos[o]! - ax, rest.pos[o + 1]! - ay, rest.pos[o + 2]! - az); n.fromArray(rest.nor, o);
        if (lump || heap) {
          if (!own[o + 1]) uneven(own, o, i, (v.x * a[0]! + v.y * a[1]! + v.z * a[2]!) / ha, (v.x * b[0]! + v.y * b[1]! + v.z * b[2]!) / hb);
          // in the air it draws together into a lump. On the ground it slumps: high in the middle, down to nothing all round, and never quite round
          const x = (v.x * a[0]! + v.y * a[1]! + v.z * a[2]!) / ha, z = (v.x * b[0]! + v.y * b[1]! + v.z * b[2]!) / hb, up0 = v.x * up[0] + v.y * up[1] + v.z * up[2], far = Math.sqrt(x * x + z * z), r = Math.min(1, Math.max(Math.abs(x), Math.abs(z))), /** takes a square's corners in to a circle */ disc = far ? r / far : 1, top = up0 > 0, rag = own[o]!, hub = 1 - r * r;
          const round = disc * (0.66 + rag), fat = Math.min(ha, hb) * (top ? 0.62 : 0.3) * hub * own[o + 1]!, kx = 1 + (round - 1) * lump, tall = up0 + ((top ? fat : -fat) - up0 * 0.5) * lump;
          const lift = top ? hub * high * own[o + 2]! * size * low : 0, k = kx + (disc * (0.95 + rag) * size - kx) * heap, h = heap ? lift * heap + (tall + high) * (1 - heap) : tall, sx = x * ha * k * (1 + (wa - 1) * heap), sz = z * hb * k * (1 + (wb - 1) * heap), m = Math.max(lump, heap), e = (top ? 0.6 : 1.2) * m;
          v.set(a[0]! * sx + b[0]! * sz + up[0] * h, a[1]! * sx + b[1]! * sz + up[1] * h, a[2]! * sx + b[2]! * sz + up[2] * h); n.multiplyScalar(1 - m); const g = (top ? 1 : heap ? 1 : -1) * m; n.set(n.x + up[0] * g + (a[0]! * x + b[0]! * z) * e, n.y + up[1] * g + (a[1]! * x + b[1]! * z) * e, n.z + up[2] * g + (a[2]! * x + b[2]! * z) * e).normalize();
        }
        v.applyQuaternion(q).add(p).toArray(P, o); n.applyQuaternion(q).toArray(N, o);
      }
      for (const c of [pos, nor]) { c.addUpdateRange(from * 3, (to - from) * 3); c.needsUpdate = true; }
    }
    for (const { all, j, rest } of this.held.get(i) ?? []) { all.setMatrixAt(j, who ? this.m.compose(p, q, this.s.setScalar(size)).multiply(this.back.makeTranslation(-ax, -ay, -az)).multiply(rest) : rest); all.instanceMatrix.needsUpdate = true; }
  }
}
