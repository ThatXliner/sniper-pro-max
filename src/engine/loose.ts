import * as THREE from "three";
import type { Batch, LooseThing, PropPlacement, Sheet } from "../world/kit";
import { surfaceOf, type SurfaceId } from "../world/surfaces";
import { CHUNKS, type Fall, type LooseThings } from "../game/loose";
import type { BooksDrawn } from "./shelves";
import type { LeavesDrawn } from "./leaves";
import { hangs, SQUARES, type Torn } from "../game/torn";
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

/** As many lumps of snow as can be coming down in chunks at one time. Any more come down whole. */
const LUMPS = 48;
/** Squares along each side of a chunk, and how big the snow's pattern is on it, in metres. */
const SIDE = 4, PATTERN = 3.6;
/** One chunk of snow, before it's pulled into shape: where each corner of it is, from -1 to 1 both ways, and whether it's on the top, the bottom or, between them, the side. */
const CLOD = (() => {
  const at: { s: number; t: number; up: 1 | -1; side: boolean; /** round the outside, from 0 to 1 */ way: number }[] = [], idx: number[] = [], n = SIDE + 1, to = (i: number) => (i / SIDE) * 2 - 1;
  for (const up of [1, -1] as const) { const from = at.length; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) at.push({ s: to(i), t: to(j), up, side: false, way: 0 }); for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) { const a = from + j * n + i, b = a + 1, c = a + n, d = c + 1; idx.push(...(up > 0 ? [a, c, b, b, c, d] : [a, b, c, b, d, c])); } }
  const from = at.length, ring = Array.from({ length: SIDE * 4 + 1 }, (_, k) => { const e = Math.floor(k / SIDE) % 4, q = to(k % SIDE); return e === 0 ? [q, -1] : e === 1 ? [1, q] : e === 2 ? [-q, 1] : [-1, -q]; });
  ring.forEach(([s, t], k) => { for (const up of [1, -1] as const) at.push({ s: s!, t: t!, up, side: true, way: k / (SIDE * 4) }); if (k < SIDE * 4) { const a = from + k * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }); return { at, idx };
})();
/** The snow that's on its way down. Nothing is drawn or worked out while there isn't any. */
class Crumbling {
  private pos: THREE.BufferAttribute; private nor: THREE.BufferAttribute; private uv: THREE.BufferAttribute; private p = new THREE.Vector3(); private q = new THREE.Quaternion(); private v = new THREE.Vector3(); private n = new THREE.Vector3(); private a = new THREE.Vector3(); private u = new THREE.Vector3(); private d = new THREE.Vector3(); private lumps = 0;
  private constructor(private mesh: THREE.Mesh) { const get = (n: string) => { const a = mesh.geometry.getAttribute(n) as THREE.BufferAttribute; a.setUsage(THREE.DynamicDrawUsage); return a; }; this.pos = get("position"); this.nor = get("normal"); this.uv = get("uv"); mesh.visible = false; }
  /** For a map with snow that comes off it. */
  static of(list: readonly LooseThing[], mesh: (id: SurfaceId, b: Batch) => THREE.Mesh) {
    const n = Math.min(LUMPS, list.filter(crumbly).length) * CHUNKS, each = CLOD.at.length; if (!n) return null; const zero = (k: number) => new Array<number>(n * each * k).fill(0), idx: number[] = []; for (let c = 0; c < n; c++) for (const v of CLOD.idx) idx.push(v + c * each);
    return new Crumbling(mesh("snow", { pos: zero(3), nor: zero(3), uv: zero(2), col: new Array<number>(n * each * 3).fill(1), idx }));
  }
  get object() { return this.mesh; }
  clear() { this.lumps = 0; this.o = 0; }
  private o = 0;
  /** Draws one lump as the chunks it's in by now, if there's room. */
  add(t: LooseThing, i: number, who: LooseThings) {
    const chunks = who.chunks(i); if (!chunks || this.lumps >= LUMPS) return false; this.lumps++; const { p, q, v, n, a, u, d } = this, P = this.pos.array as Float32Array, N = this.nor.array as Float32Array, U = this.uv.array as Float32Array, high = t.half[1] * 0.62;
    for (const c of chunks) {
      const { round, size } = who.chunk(i, c, p, q), [A, B, C, D] = c.corners as [readonly [number, number], readonly [number, number], readonly [number, number], readonly [number, number]], wide = (Math.abs(A[0]) + Math.abs(B[0]) + Math.abs(C[0]) + Math.abs(D[0])) / 4, long = (Math.abs(A[1]) + Math.abs(B[1]) + Math.abs(C[1]) + Math.abs(D[1])) / 4, fat = Math.max(high, Math.min(wide, long) * 0.72), { seed } = c; if (!size) continue;
      // as it rounds off it gets thicker, and that has to go up, or it would come through the roof
      const by = Math.min(0.52, round); p.addScaledVector(u.fromArray(t.axes[1]), Math.max(0, high * (1 - by) + fat * 1.26 * by - t.half[1] + 0.04));
      a.fromArray(t.axes[0]).applyQuaternion(q); u.fromArray(t.axes[1]).applyQuaternion(q); d.fromArray(t.axes[2]).applyQuaternion(q);
      for (const { s, t: w, up, side, way } of CLOD.at) {
        const r = Math.max(Math.abs(s), Math.abs(w)), far = Math.hypot(s, w), disc = far ? r / far : 1, turn = Math.atan2(w, s), rag = r * (0.14 * Math.sin(turn * 3 + seed) + 0.11 * Math.sin(turn * 5 + seed * 2.7) - 0.07), lump = 0.26 * Math.sin(s * 3.6 + seed) * Math.cos(w * 3.3 + seed * 1.7);
        const e = (1 - s) * (1 - w) / 4, f = (1 + s) * (1 - w) / 4, g = (1 + s) * (1 + w) / 4, h = (1 - s) * (1 + w) / 4, k = (1 + rag) * size;
        const x = (A[0] * e + B[0] * f + C[0] * g + D[0] * h) * (1 - round) + s * disc * wide * 1.02 * round, z = (A[1] * e + B[1] * f + C[1] * g + D[1] * h) * (1 - round) + w * disc * long * 1.02 * round, dome = Math.sqrt(Math.max(0, 1 - r * r * 0.86)), y = up * (high * (1 - round) * (1 - 0.35 * r * r) + fat * (dome + lump) * round) * size;
        v.copy(p).addScaledVector(a, x * k).addScaledVector(u, y).addScaledVector(d, z * k).toArray(P, this.o * 3);
        const nx = (side ? s * disc : 0) * (1 - round) + ((s * disc) / wide) * fat * round, nz = (side ? w * disc : 0) * (1 - round) + ((w * disc) / long) * fat * round, ny = (side ? 0.2 * up : up) * (1 - round) + up * dome * round;
        n.set(0, 0, 0).addScaledVector(a, nx).addScaledVector(u, ny).addScaledVector(d, nz).normalize().toArray(N, this.o * 3);
        U[this.o * 2] = (side ? way * (wide + long) * 4 : x + c.x) / PATTERN + seed; U[this.o * 2 + 1] = (side ? y : z + c.z) / PATTERN; this.o++;
      }
    }
    return true;
  }
  /** Sends off what was added. */
  done() { const n = this.o; this.mesh.visible = n > 0; if (!n) return; this.mesh.geometry.setDrawRange(0, (n / CLOD.at.length) * CLOD.idx.length); for (const c of [this.pos, this.nor, this.uv]) { c.clearUpdateRanges(); c.addUpdateRange(0, n * c.itemSize); c.needsUpdate = true; } }
}
/** Whether it's snow that breaks up on its way down. */
const crumbly = (t: LooseThing) => t.kind.does === "slides" && t.kind.leaves === "heap" && t.drawn.has("snow");

/** Every loose thing on a map: one mesh for each surface they're made of, however many there are. While they stay put it's a wall like any other, and nothing is worked out or sent. */
export class LooseDrawn {
  private crumbling: Crumbling | null; private skins: Skin[] = []; private held = new Map<number, { all: THREE.InstancedMesh; j: number; rest: THREE.Matrix4 }[]>(); private who: LooseThings | null = null; private turn = -1; /** the sun shadows still have something in them that has moved */ private stale = false; /** what isn't where it was built, and the fall it was last drawn for once that was over */ private moved = new Map<number, Fall | null>(); /** what swings along with each thing that hangs */ private riders = new Map<number, number[]>(); private rocked = new Set<number>();
  constructor(readonly list: readonly LooseThing[], group: THREE.Group, /** `casts` says whether it's in everybody's sun shadow */ mesh: (id: SurfaceId, b: Batch, casts: boolean) => THREE.Mesh, /** draws the sun shadows of whatever stands still again */ private recast: () => void, /** what the things some of them hang on are drawn by */ private movers: Pick<Movers, "at"> = { at: () => null }, /** what the map's own leaves and its own cloth are drawn with */ private own: (id: "leaves" | "cloth") => THREE.BufferGeometry | null = () => null, /** the books, which are drawn on their own */ readonly books: BooksDrawn | null = null, /** and the leaves that come out of its trees */ private fallen: LeavesDrawn | null = null) {
    this.crumbling = Crumbling.of(list, (id, b) => mesh(id, b, false)); if (this.crumbling) group.add(this.crumbling.object);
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
    this.crumbling?.clear();
    for (const [i, f] of who.falls) { if (i >= this.list.length || f.age < f.wait || this.list[i]!.kind.does === "trickles" || this.list[i]!.kind.does === "scatters" || (f.done && this.moved.get(i) === f)) continue; this.put(i, who); this.moved.set(i, f.done ? f : null); }
    this.crumbling?.done();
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
    const [from, to] = this.list[i]!.leaves!, geo = this.own("leaves"); if (!geo) return; const col = geo.getAttribute("color") as THREE.BufferAttribute, pos = geo.getAttribute("position"), C = col.array as Float32Array; let was = this.snowy.get(i); if (!was) this.snowy.set(i, (was = C.slice(from * 3, to * 3)));
    if (!who) { C.set(was, from * 3); this.snowy.delete(i); } else { const s = who.shedding(i); for (let v = from; v < to; v++) { const under = s.from - pos.getY(v), k = Math.min(1, Math.max(0, under / 1.1)) * Math.min(1, Math.max(0, (s.down - under) / 1.6 + 0.3)); for (let c = 0; c < 3; c++) C[v * 3 + c] = was[(v - from) * 3 + c]! * (1 + (BARE[c]! - 1) * k); } }
    col.addUpdateRange(from * 3, (to - from) * 3); col.needsUpdate = true;
  }
  /** The cloths that have torn, as they were built, and where on its cloth each corner of them is. */
  private cloths = new Map<number, Weave>();
  /** Moves what's drawn of a cloth along with its knots, or puts it back. Whatever was drawn on it goes with it. */
  private tear(i: number, sheet: Sheet, torn: Torn | null) {
    const geo = this.own("cloth"); if (!geo) return; const { from, to } = sheet, pos = geo.getAttribute("position") as THREE.BufferAttribute, nor = geo.getAttribute("normal") as THREE.BufferAttribute, free = geo.getAttribute("free") as THREE.BufferAttribute; let w = this.cloths.get(i); if (!w) this.cloths.set(i, (w = new Weave(sheet, pos.array, nor.array, free.array)));
    if (torn) w.lay(torn, pos.array as Float32Array, nor.array as Float32Array, free.array as Float32Array); else { pos.array.set(w.pos, from * 3); nor.array.set(w.nor, from * 3); free.array.set(w.free, from); }
    for (const c of [pos, nor, free]) { c.addUpdateRange(from * c.itemSize, (to - from) * c.itemSize); c.needsUpdate = true; }
  }
  private put(i: number, who: LooseThings | null) {
    const t = this.list[i]!; if (t.leaves) return this.strip(i, who); this.stale ||= casts(t) && !t.on; if (t.sheet) return this.tear(i, t.sheet, who?.falls.get(i)?.way?.torn ?? null); const spill = who?.spill(i); if (spill) return this.pour(i, spill); const { p, q, v, n } = this, whole = who?.pose(i, p, q) ?? { size: 1, lump: 0, heap: 0 }, /** while its chunks come down, all there is of it is the heap they make */ { size, lump, heap } = who && crumbly(t) && this.crumbling?.add(t, i, who) ? { size: whole.heap ? whole.size * who.heaped(i) : 0, lump: 1, heap: 1 } : whole, [ax, ay, az] = t.at, thin = t.half.indexOf(Math.min(...t.half)), up = t.axes[thin]!, [one, two] = [(thin + 1) % 3, (thin + 2) % 3], a = t.axes[one]!, b = t.axes[two]!, ha = t.half[one]!, hb = t.half[two]!, high = t.half[thin]!, /** what comes down all along a roof lies as one low bank, not a row of heaps */ [wide, low] = t.kind.runs ? [1.7, 0.55] : [1, 1], [wa, wb] = one === 0 ? [wide, 1] : [1, wide];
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

const ROW = SQUARES + 1, /** a step along the cloth and one down it, at every knot */ ALONG = new Float32Array(ROW * ROW * 3), DOWN = new Float32Array(ROW * ROW * 3), /** the three ways everything on the cloth is measured in at one spot: along it, across that, and out of it */ U = new THREE.Vector3(), V = new THREE.Vector3(), N = new THREE.Vector3(), AT = new THREE.Vector3(), S = new THREE.Vector3();
/** What's drawn of a cloth that can tear, as it hung, and where each corner of that is from the nearest spot on it. */
class Weave {
  readonly pos: Float32Array; readonly nor: Float32Array; readonly free: Float32Array; private spots: Float32Array; private much: number;
  constructor(private sheet: Sheet, pos: ArrayLike<number>, nor: ArrayLike<number>, free: ArrayLike<number>) {
    const { from, to } = sheet, n = to - from, take = (a: ArrayLike<number>, each: number) => Float32Array.from({ length: n * each }, (_, i) => a[from * each + i]!); this.pos = take(pos, 3); this.nor = take(nor, 3); this.free = take(free, 1); this.spots = new Float32Array(n * 8);
    const rest = new Float32Array(ROW * ROW * 3); for (let k = 0; k < ROW * ROW; k++) hangs(sheet, (k % ROW) / SQUARES, Math.floor(k / ROW) / SQUARES, S).toArray(rest, k * 3); slopes(rest);
    const u0 = new THREE.Vector3(), v0 = new THREE.Vector3(), p = new THREE.Vector3(), nor0 = new THREE.Vector3(); let deep = 0, most = 0;
    for (let k = 0; k < n; k++) {
      // the nearest spot on a cloth that may be a little askew: a few steps toward it
      let u = 0.5, v = 0.5; p.fromArray(this.pos, k * 3); for (let s = 0; s < 6; s++) { hangs(sheet, u, v, AT); u0.copy(hangs(sheet, 1, v, S)).sub(hangs(sheet, 0, v, U)); v0.copy(hangs(sheet, u, 1, S)).sub(hangs(sheet, u, 0, U)); S.subVectors(p, AT); const a = u0.dot(u0), b = u0.dot(v0), c = v0.dot(v0), e = S.dot(u0), f = S.dot(v0), d = a * c - b * b || 1; u += (e * c - f * b) / d; v += (f * a - e * b) / d; }
      u = THREE.MathUtils.clamp(u, 0, 1); v = THREE.MathUtils.clamp(v, 0, 1); spot(rest, u, v); p.sub(AT); nor0.fromArray(this.nor, k * 3); this.spots.set([u, v, p.dot(U), p.dot(V), p.dot(N), nor0.dot(U), nor0.dot(V), nor0.dot(N)], k * 8);
      deep = Math.max(deep, v * hangs(sheet, u, 0, S).distanceTo(hangs(sheet, u, 1, AT))); most = Math.max(most, this.free[k]!);
    }
    this.much = most / (deep || 1);
  }
  /** Lays it over the knots. The wind takes it by how far it is from the corner that still holds. */
  lay({ knots, age, loose }: Torn, pos: Float32Array, nor: Float32Array, free: Float32Array) {
    const { spots, sheet, much } = this, { from } = sheet, late = Math.min(1, age); slopes(knots);
    for (let k = 0, q = 0; q < spots.length; k++, q += 8) {
      const u = spots[q]!, v = spots[q + 1]!, o = (from + k) * 3; spot(knots, u, v);
      for (let c = 0; c < 3; c++) { const x = U.getComponent(c), y = V.getComponent(c), z = N.getComponent(c); pos[o + c] = AT.getComponent(c) + x * spots[q + 2]! + y * spots[q + 3]! + z * spots[q + 4]!; nor[o + c] = x * spots[q + 5]! + y * spots[q + 6]! + z * spots[q + 7]!; }
      const held = hangs(sheet, u, v, AT).distanceTo(S.fromArray(sheet.corners[loose ? 0 : 1])) * much, was = this.free[k]!; free[from + k] = was + (held - was) * late;
    }
  }
}
/** Works out which way the cloth runs at each of its knots. */
function slopes(knots: Float32Array) {
  for (let j = 0; j < ROW; j++) for (let i = 0; i < ROW; i++) { const o = (j * ROW + i) * 3, l = (j * ROW + Math.max(0, i - 1)) * 3, r = (j * ROW + Math.min(SQUARES, i + 1)) * 3, a = (Math.max(0, j - 1) * ROW + i) * 3, b = (Math.min(SQUARES, j + 1) * ROW + i) * 3; for (let c = 0; c < 3; c++) { ALONG[o + c] = knots[r + c]! - knots[l + c]!; DOWN[o + c] = knots[b + c]! - knots[a + c]!; } }
}
/** Puts `AT`, `U`, `V` and `N` at a spot on the cloth. */
function spot(knots: Float32Array, u: number, v: number) {
  const i = Math.min(SQUARES - 1, Math.floor(u * SQUARES)), j = Math.min(SQUARES - 1, Math.floor(v * SQUARES)), s = u * SQUARES - i, t = v * SQUARES - j, o = (j * ROW + i) * 3, p = o + 3, q = o + ROW * 3, r = q + 3, a = (1 - s) * (1 - t), b = s * (1 - t), c = (1 - s) * t, d = s * t;
  const mid = (from: Float32Array, out: THREE.Vector3) => out.set(from[o]! * a + from[p]! * b + from[q]! * c + from[r]! * d, from[o + 1]! * a + from[p + 1]! * b + from[q + 1]! * c + from[r + 1]! * d, from[o + 2]! * a + from[p + 2]! * b + from[q + 2]! * c + from[r + 2]! * d);
  mid(knots, AT); mid(ALONG, U).normalize(); mid(DOWN, V); N.crossVectors(U, V).normalize(); V.crossVectors(N, U);
}
