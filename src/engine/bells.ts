import * as THREE from "three";
import type { Batch, Bell, PropPlacement } from "../world/kit";
import type { SurfaceId } from "../world/surfaces";
import type { Swing } from "../game/bells";
import { LAYER } from "./lighting";

const UP = new THREE.Vector3(0, 1, 0);
/** Everything a map's bells are drawn with. A still one is part of the map like any other wall, sun shadow and all, and costs nothing. */
export class Belfry {
  private hung: { bell: Bell; body: THREE.Mesh[]; clapper: THREE.Mesh[]; props: { all: THREE.InstancedMesh; i: number; rest: THREE.Matrix4 }[]; moved: boolean }[]; private at = new THREE.Matrix4(); private turn = new THREE.Matrix4(); private q = new THREE.Quaternion(); private spin = new THREE.Quaternion(); private axis = new THREE.Vector3(); private inner = new THREE.Vector3(); private back = new THREE.Matrix4();
  /** @param recast draws the sun shadows of whatever stands still again */
  constructor(readonly list: readonly Bell[], group: THREE.Group, mesh: (id: SurfaceId, b: Batch) => THREE.Mesh, private recast: () => void) {
    const make = (m: Map<SurfaceId, Batch>) => [...m].map(([id, b]) => { const o = mesh(id, b); group.add(o); return o; });
    this.hung = list.map((bell) => ({ bell, body: make(bell.drawn.body), clapper: make(bell.drawn.clapper), props: [], moved: false }));
  }
  /** Takes charge of the ones among a model's copies that hang and swing. Their shadows stay where they were, they're too small to redraw everybody's for. */
  hold(list: readonly PropPlacement[], all: THREE.InstancedMesh) { for (const h of this.hung) { const i = h.bell.prop ? list.indexOf(h.bell.prop) : -1; if (i < 0) continue; const rest = new THREE.Matrix4(); all.getMatrixAt(i, rest); h.props.push({ all, i, rest }); } }
  /** Puts them where they hang now. A match and a clip of it each have their own bells, and whoever is about to draw shows theirs. */
  show(all: readonly Swing[]) {
    let changed = false;
    this.hung.forEach((h, i) => {
      const s = all[i]!; if (!s.moving && !h.moved) return;
      if (s.moving !== h.moved) { h.moved = s.moving; changed ||= !h.props.length; for (const m of [...h.body, ...h.clapper]) { m.layers.toggle(LAYER.staticShadow); m.layers.toggle(LAYER.dynShadow); } }
      const { bell } = h, down = bell.pivot[1] > bell.at[1] ? 1 : -1, body = this.pose(bell.pivot, bell.pivot, s.x * down, s.z * down, s.turn); for (const m of h.body) m.matrixWorld.copy(m.matrix.copy(body)); for (const { all, i, rest } of h.props) { all.setMatrixAt(i, this.turn.multiplyMatrices(body, rest)); all.instanceMatrix.needsUpdate = true; }
      if (bell.clapper) { const p = bell.clapper.pivot, tongue = this.pose(p, this.inner.set(...p).applyMatrix4(h.body[0]!.matrix).toArray(), s.cx, s.cz, s.turn); for (const m of h.clapper) m.matrixWorld.copy(m.matrix.copy(tongue)); }
    });
    if (changed) this.recast();
  }
  /** Turns something about `pivot`, so what hangs under it goes the way of `x,z`, and carries the pivot to `to`. */
  private pose(pivot: readonly number[], to: readonly number[], x: number, z: number, turn: number) {
    const lean = Math.hypot(x, z); this.q.setFromAxisAngle(lean > 1e-9 ? this.axis.set(-z / lean, 0, x / lean) : this.axis.set(1, 0, 0), lean).multiply(this.spin.setFromAxisAngle(UP, turn));
    return this.at.makeTranslation(to[0]!, to[1]!, to[2]!).multiply(this.turn.makeRotationFromQuaternion(this.q)).multiply(this.back.makeTranslation(-pivot[0]!, -pivot[1]!, -pivot[2]!));
  }
}
