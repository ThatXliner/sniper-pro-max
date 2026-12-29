import * as THREE from "three";
import type { Batch, Bell, Hung, PropPlacement, Wire } from "../world/kit";
import type { SurfaceId } from "../world/surfaces";
import { borne, loosely, rolls, squashed, TRAILS, whipped, type Bells, type Lean } from "../game/bells";
import { LAYER } from "./lighting";
import type { Movers } from "./movers";
import { ripple } from "./water";

const UP = new THREE.Vector3(0, 1, 0);
/** Everything a map's bells are drawn with. A still one is part of the map like any other wall, sun shadow and all, and costs nothing. Whatever else hangs comes after the bells in `list`, and is drawn by the `movers` in the same order. */
export class Belfry {
  private hung: { bell: Bell; body: THREE.Mesh[]; clapper: THREE.Mesh[]; props: { all: THREE.InstancedMesh; i: number; rest: THREE.Matrix4 }[]; moved: boolean }[]; private at = new THREE.Matrix4(); private turn = new THREE.Matrix4(); private q = new THREE.Quaternion(); private spin = new THREE.Quaternion(); private axis = new THREE.Vector3(); private inner = new THREE.Vector3(); private size = new THREE.Vector3(); private far = new THREE.Vector3(); private back = new THREE.Matrix4(); /** the spots of each wire that something is drawn from, and how far off each is just now */ private wires: { wire: Wire; at: number[]; off: THREE.Vector3[]; moved: boolean }[]; /** where in those each piece that's on a wire begins and ends */ private ends: ([w: number, from: number, to: number] | null)[]; private hem = new THREE.Matrix4(); private awake = false; /** counts frames, four at a time */ private beat = 0;
  /** @param recast draws the sun shadows of whatever stands still again */
  constructor(readonly list: readonly (Bell | Hung)[], private movers: Movers, group: THREE.Group, mesh: (id: SurfaceId, b: Batch) => THREE.Mesh, private recast: () => void) {
    ripple([]); const make = (m: Map<SurfaceId, Batch>) => [...m].map(([id, b]) => { const o = mesh(id, b); group.add(o); return o; });
    this.wires = []; const spot = (w: Belfry["wires"][number], at: number) => { const i = w.at.indexOf(at); if (i >= 0) return i; w.off.push(new THREE.Vector3()); return w.at.push(at) - 1; };
    this.ends = list.map((b) => { const s = "sway" in b && b.strung; if (!s) return null; let w = this.wires.findIndex((o) => o.wire === s.wire); if (w < 0) w = this.wires.push({ wire: s.wire, at: [], off: [], moved: false }) - 1; return [w, spot(this.wires[w]!, s.from), spot(this.wires[w]!, s.to)]; });
    this.hung = list.filter((b): b is Bell => !("sway" in b)).map((bell) => ({ bell, body: make(bell.drawn.body), clapper: make(bell.drawn.clapper), props: [], moved: false }));
  }
  /** Where what isn't a bell begins in `list`. */
  get first() { return this.hung.length; }
  /** Takes charge of the ones among a model's copies that hang and swing. A small one's shadow stays where it was, it isn't worth redrawing everybody's for. One that stops bullets is big enough to shade itself wrongly with its old one, so it takes its shadow along. */
  hold(list: readonly PropPlacement[], all: THREE.InstancedMesh) { for (const h of this.hung) { const i = h.bell.prop ? list.indexOf(h.bell.prop) : -1; if (i < 0) continue; const rest = new THREE.Matrix4(); all.getMatrixAt(i, rest); h.props.push({ all, i, rest }); } }
  /** Puts them where they hang now. A match and a clip of it each have their own bells, and whoever is about to draw shows theirs. */
  show(bells: Bells) { const { state: all, moving } = bells;
    if (!moving && !this.awake) return; this.awake = moving; this.beat = (this.beat + 1) & 3; let changed = false; ripple(bells.rings());
    this.hung.forEach((h, i) => {
      const s = all[i]!; if (!s.moving && !h.moved) return;
      if (s.moving !== h.moved) { h.moved = s.moving; changed ||= !h.props.length || h.bell.solid; if (h.bell.solid) for (const { all } of h.props) { const off = this.hung.some((o) => o.moved && o.bell.solid && o.props.some((p) => p.all === all)); all.layers[off ? "disable" : "enable"](LAYER.staticShadow); all.layers[off ? "enable" : "disable"](LAYER.dynShadow); } for (const m of [...h.body, ...h.clapper]) { m.layers.toggle(LAYER.staticShadow); m.layers.toggle(LAYER.dynShadow); } }
      const { bell } = h, down = bell.pivot[1] > bell.at[1] ? 1 : -1, body = this.pose(bell.pivot, bell.pivot, s.x * down, s.z * down, s.turn, squashed(bell, s)); for (const m of h.body) m.matrixWorld.copy(m.matrix.copy(body)); for (const { all, i, rest } of h.props) { all.setMatrixAt(i, this.turn.multiplyMatrices(body, rest)); all.instanceMatrix.needsUpdate = true; }
      if (bell.clapper) { const p = bell.clapper.pivot, tongue = this.pose(p, this.inner.set(...p).applyMatrix4(h.body[0]!.matrix).toArray(), s.cx, s.cz, s.turn); for (const m of h.clapper) m.matrixWorld.copy(m.matrix.copy(tongue)); }
    });
    for (const w of this.wires) w.moved = bells.give(w.wire, w.at, w.off);
    for (let i = this.hung.length, n = 0; i < this.list.length; i++, n++) {
      const s = all[i]!, { pivot, at, sway, strung, wheel, slung } = this.list[i] as Hung, ends = this.ends[i], wire = ends && this.wires[ends[0]]!, one = wire?.moved ? wire.off[ends![1]]! : null, up = !!one && one.lengthSq() > 1e-9;
      /* the load itself has as many, and never goes half a millimetre in a frame, so every fourth does */ if (slung) { const load = all[bells.leads(i)]!; if (load.moving && !slung.part && slung.held[0]![1] < 1 && this.movers.at(n) && (n & 3) !== this.beat) continue; this.movers.pose(n, !load.moving ? null : slung.part ? this.pull(this.list[i] as Hung, load) : this.bear(this.list[i] as Hung, load)); continue; }
      if (strung && strung.to > strung.from) { const other = one && wire!.off[ends![2]]!; this.movers.pose(n, other && (up || other.lengthSq() > 1e-9) ? this.dip(pivot, strung.way, one, other) : null); continue; } if (!s.moving && !up) { this.movers.pose(n, null); continue; }
      /* a boat has thousands of corners and rolls slowly, so every other frame does */ if (sway.afloat && this.movers.at(n) && (n & 1) === (this.beat & 1)) continue; if (wheel) { this.movers.pose(n, this.round(pivot, wheel.axis, s.turn)); continue; }
      const k = loosely(s), down = pivot[1] > at[1] ? k : -k, to = up ? this.inner.set(pivot[0], pivot[1] + up * k, pivot[2]).toArray() : pivot; if (sway.cloth) { this.hem.copy(this.pose(pivot, to, s.x - s.vx * TRAILS, s.z - s.vz * TRAILS, 0)); this.movers.pose(n, this.pose(pivot, to, s.x, s.z, 0), this.hem); continue; } this.movers.pose(n, sway.nailed ? this.give(pivot[1], s.x, s.z) : this.pose(pivot, to, s.x * down, s.z * down, s.turn * k));
    }
    this.movers.send(); if (changed) this.recast();
  }
  /** Moves a stretch of wire that starts at `p` and goes `way`: one end by `a`, the other by `b`. */
  private dip(p: readonly number[], way: readonly number[], a: THREE.Vector3, b: THREE.Vector3) {
    const [x, y, z] = way as [number, number, number], far = x * x + y * y + z * z, from = (x * p[0]! + y * p[1]! + z * p[2]!) / far, u = (b.x - a.x) / far, v = (b.y - a.y) / far, w = (b.z - a.z) / far;
    return this.at.set(1 + x * u, y * u, z * u, a.x - (b.x - a.x) * from, x * v, 1 + y * v, z * v, a.y - (b.y - a.y) * from, x * w, y * w, 1 + z * w, a.z - (b.z - a.z) * from, 0, 0, 0, 1);
  }
  /** Moves a load on a crane or the beam it hangs from, which rolls a little about its length. */
  private bear(b: Hung, s: Lean) { const { held: [h], deep } = b.slung!, [at, share] = h!, { x, y, z } = borne(b, [[b.pivot[0], b.pivot[1] - deep, b.pivot[2]], share], deep, s, this.inner), [ux, uz] = b.yoke!; return this.at.makeTranslation(b.pivot[0] + x, at[1] + y, b.pivot[2] + z).multiply(this.turn.makeRotationAxis(this.axis.set(ux, 0, uz), share < 1 ? 0 : rolls(b, s))).multiply(this.turn.makeRotationY(s.turn * share)).multiply(this.back.makeTranslation(-b.pivot[0], -at[1], -b.pivot[2])); }
  /** Moves a stretch of rope: each end of it goes its share of the way with what the rope is tied to there. */
  private pull({ slung, pivot, yoke }: Hung, s: Lean) {
    const { held: [h, l], part, deep } = slung!, [from, to] = part!, a = borne({ pivot, yoke }, h!, deep, s, this.inner), b = borne({ pivot, yoke }, l!, deep, s, this.axis), [p, q] = [h![0], l![0]], put = (t: number, v: THREE.Vector3) => { whipped(slung!, t, s, v); return v.set(v.x + a.x + (b.x - a.x) * t, v.y + a.y + (b.y - a.y) * t, v.z + a.z + (b.z - a.z) * t); }, e = put(from, this.size), d = put(to, this.far).sub(e);
    const x = q[0] - p[0], y = q[1] - p[1], z = q[2] - p[2], k = 1 / ((x * x + y * y + z * z) * (to - from)), u = x * k, v = y * k, w = z * k, o = -(p[0] * u + p[1] * v + p[2] * w) - from / (to - from);
    return this.at.set(1 + d.x * u, d.x * v, d.x * w, e.x + d.x * o, d.y * u, 1 + d.y * v, d.y * w, e.y + d.y * o, d.z * u, d.z * v, 1 + d.z * w, e.z + d.z * o, 0, 0, 0, 1);
  }
  /** Turns a wheel on its axle. */
  private round(p: readonly number[], axis: readonly number[], turn: number) { return this.at.makeTranslation(p[0]!, p[1]!, p[2]!).multiply(this.turn.makeRotationAxis(this.axis.set(axis[0]!, axis[1]!, axis[2]!), turn)).multiply(this.back.makeTranslation(-p[0]!, -p[1]!, -p[2]!)); }
  /** Pushes a flat over by `x,z` for each metre up from `foot`, where it's nailed down. Turned instead, it would lift off the ground along one side. */
  private give(foot: number, x: number, z: number) { return this.at.set(1, x, 0, -x * foot, 0, 1, 0, 0, 0, z, 1, -z * foot, 0, 0, 0, 1); }
  /** Turns something about `pivot`, so what hangs under it goes the way of `x,z`, and carries the pivot to `to`. What's squashed gets lower, and wider to make up for it. */
  private pose(pivot: readonly number[], to: readonly number[], x: number, z: number, turn: number, squash = 0) {
    const lean = Math.hypot(x, z); this.q.setFromAxisAngle(lean > 1e-9 ? this.axis.set(-z / lean, 0, x / lean) : this.axis.set(1, 0, 0), lean).multiply(this.spin.setFromAxisAngle(UP, turn));
    const m = this.at.makeRotationFromQuaternion(this.q); if (squash) m.scale(this.size.set(1 + squash / 2, 1 - squash, 1 + squash / 2)); const e = m.elements, [a, b, c] = pivot as [number, number, number]; return m.setPosition(to[0]! - e[0]! * a - e[4]! * b - e[8]! * c, to[1]! - e[1]! * a - e[5]! * b - e[9]! * c, to[2]! - e[2]! * a - e[6]! * b - e[10]! * c);
  }
}
