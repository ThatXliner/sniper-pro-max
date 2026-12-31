import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { LAYER } from "../engine/lighting";
import { surfaceMaterial } from "../engine/world";
import { surfaceOf, type SurfaceId } from "../world/surfaces";
import type { Ward } from "./zombies";

/** How many looks there are between whole and gone. */
const LOOKS = 16;
/** The same number between 0 and 1 for the same two every time, so everybody sees the same stones go. */
const dice = (a: number, b: number) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
const C = new THREE.Color(), M = new THREE.Matrix4(), E = new THREE.Euler(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), N = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1);

/** Pieces of one weak place, in metres along the wall, up, and out from its middle. */
class Heap {
  private all = new Map<SurfaceId, THREE.BufferGeometry[]>();
  constructor(private place: THREE.Matrix4) {}
  put(id: SurfaceId, g: THREE.BufferGeometry, tint: number, [u, y, out]: [number, number, number], [a, b, c]: [number, number, number] = [0, 0, 0], /** the picture on it stays with the piece, and doesn't run on from the wall beside it */ loose = false) {
    g = g.index ? g.toNonIndexed() : g; if (loose) this.paint(g, id, tint); g.applyMatrix4(M.compose(P.set(u, y, out), Q.setFromEuler(E.set(a, b, c)), ONE).premultiply(this.place)); if (!loose) this.paint(g, id, tint);
    let list = this.all.get(id); if (!list) this.all.set(id, (list = [])); list.push(g);
  }
  /** Lays the surface on the way the map's own walls have it. */
  private paint(g: THREE.BufferGeometry, id: SurfaceId, tint: number) {
    const p = g.getAttribute("position"), n = g.getAttribute("normal"), { tile } = surfaceOf(id), uv = new Float32Array(p.count * 2), col = new Float32Array(p.count * 3); C.setHex(tint);
    for (let i = 0; i < p.count; i += 3) { N.fromBufferAttribute(n, i); const x = Math.abs(N.x), y = Math.abs(N.y), z = Math.abs(N.z), flat = y > x && y > z, side = x > z; for (let k = i; k < i + 3; k++) { uv[k * 2] = (side && !flat ? p.getZ(k) : p.getX(k)) / tile; uv[k * 2 + 1] = (flat ? p.getZ(k) : p.getY(k)) / tile; } }
    for (let i = 0; i < p.count; i++) C.toArray(col, i * 3); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  }
  get done(): Map<SurfaceId, THREE.BufferGeometry> { return new Map([...this.all].map(([id, list]) => [id, mergeGeometries(list)!])); }
}
const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d), log = (r0: number, r1: number, h: number, sides = 9) => new THREE.CylinderGeometry(r1, r0, h, sides).translate(0, h / 2, 0);

/** Blocks two deep, the outer ones first to go, and what fell out of the wall lying at the foot of it. */
function stones(h: Heap, seed: number, { wide, tall }: { wide: number; tall: number }, deep: number, left: number) {
  const rows = 5, high = tall / rows, tint = (k: number) => [0xe6dccc, 0xf4ead8, 0xd8cdbc][Math.floor(dice(seed, k) * 3)]!;
  for (let r = 0; r < rows; r++) {
    const cuts = [-wide, ...(r % 2 ? [-0.62, 0, 0.62] : [-0.34, 0.34]).map((c, i) => (c * wide) / 0.92 + (dice(seed + r, i) - 0.5) * 0.2), wide];
    for (const out of [1, -1]) {
      for (let c = 0; c + 1 < cuts.length; c++) { const id = r * 8 + c, a = cuts[c]!, b = cuts[c + 1]!, /* from the top down, more or less */ k = 0.55 * dice(seed + 3, id) + (0.45 * r) / (rows - 1), goes = out > 0 ? 0.3 + 0.66 * k : 0.04 + 0.5 * k; if (left > goes) h.put("castle", box(b - a - 0.02, high - 0.02, deep), tint(id), [(a + b) / 2, (r + 0.5) * high, (out * deep) / 2]); }
      // the ends of the courses beside it, still in the wall
      for (const s of [-1, 1]) { const w = 0.05 + 0.24 * dice(seed + 9 + s, r * 2 + out); h.put("castle", box(w, high - 0.05, deep - 0.05), tint(r + 40), [s * (wide - w / 2), (r + 0.5) * high, (out * deep) / 2]); }
    }
  }
  for (let i = 0; i < 26; i++) { const k = dice(seed, i + 60); if (left > 0.96 - (i / 26) * 0.95) continue; const s = 0.16 + 0.3 * dice(seed, i + 90), inside = i % 5 === 4, u = (dice(seed, i + 120) - 0.5) * 2 * (wide + 0.5), out = inside ? -deep - 0.2 - k * 0.9 : deep + 0.15 + k * k * 1.7; h.put("castle", box(s * 1.35, s * 0.8, s), tint(i + 7), [u, s * 0.3, out], [dice(seed, i + 150) * 0.8 - 0.4, k * 6, dice(seed, i + 180) * 0.8 - 0.4], true); }
  if (left <= 0) for (let i = 0; i < 9; i++) { const s = 0.2 + 0.22 * dice(seed, i + 210); h.put("castle", box(s * 1.4, s * 0.7, s), tint(i), [(dice(seed, i + 240) - 0.5) * 2 * (wide - 0.2), s * 0.22, (dice(seed, i + 270) - 0.5) * 2 * deep], [0.2, i * 1.3, 0.15], true); }
}
/** Logs that snap one after another and leave their stumps, with what broke off lying in front. */
function logs(h: Heap, seed: number, { wide }: { wide: number }, left: number) {
  const n = Math.round((wide * 2) / 0.36) + 1, reach = wide + 0.1, order = Array.from({ length: n }, (_, i) => i).sort((a, b) => dice(seed, a) - dice(seed, b)), bark = (k: number) => C.setHex(0xb89470).multiplyScalar(0.78 + 0.3 * dice(seed + 5, k)).getHex(), FRESH = 0xf0d8ae;
  order.forEach((i, turn) => {
    const u = ((i + 0.5) / n) * 2 * reach - reach, goes = 0.92 - (turn / n) * 0.9, high = 3.05 + 0.25 * (dice(seed, i + 20) - 0.4);
    if (left > goes) { const worn = left < goes + 0.22 && left < 0.95, lean = worn ? (dice(seed, i + 40) - 0.5) * 0.12 : 0; h.put("woodLight", log(0.19, 0.17, high + 0.3), bark(i), [u, -0.3, 0], [worn ? -0.05 : 0, 0, lean]); h.put("woodLight", log(0.17, 0.02, 0.32), 0xe0c49c, [u - lean * high, high, worn ? -0.05 * high : 0]); /* hacked at on the outside */ if (worn) for (const y of [0.9, 1.35]) h.put("woodLight", box(0.2, 0.22, 0.1), FRESH, [u, y + 0.3 * dice(seed, i + 50), 0.14], [0.5, 0, 0.2]); return; }
    const stump = 0.28 + 0.75 * dice(seed, i + 60); h.put("woodLight", log(0.19, 0.18, stump + 0.3), bark(i), [u, -0.3, 0]); for (let k = 0; k < 4; k++) { const a = k * 1.6 + i; h.put("woodLight", log(0.08, 0.005, 0.18 + 0.22 * dice(seed + i, k), 5), FRESH, [u + Math.cos(a) * 0.09, stump - 0.02, Math.sin(a) * 0.09], [Math.sin(a) * 0.15, 0, -Math.cos(a) * 0.15]); }
    const long = 0.9 + 1.3 * dice(seed, i + 80), a = (dice(seed, i + 100) - 0.5) * 1.5; h.put("woodLight", new THREE.CylinderGeometry(0.17, 0.18, long, 9).rotateZ(Math.PI / 2), bark(i), [u * 0.9, 0.16, 0.75 + (turn % 3) * 0.42], [0, a, 0], true);
  });
  for (const [y, goes] of [[2.3, 0.5], [0.7, 0.24]] as const) { const on = left > goes; if (on) h.put("woodLight", box(wide * 2, 0.16, 0.1), 0xc49c78, [0, y, -0.22]); else for (const s of [-1, 1]) h.put("woodLight", box(0.35, 0.16, 0.1), 0xc49c78, [s * (wide - 0.12), y - 0.03, -0.22], [0, 0, -s * -0.2]); }
}

/** What fills each weak place in the walls, as worn as it is. */
export class WeakPlaces {
  readonly group = new THREE.Group(); private shown = new Map<Ward, { look: number; meshes: THREE.Mesh[] }>();
  /** @param core the middle of the place, which the walls have their backs to @param crumbled a bit has come out of one */
  constructor(private walls: readonly Ward[], private core: THREE.Vector3, private crumbled: (w: Ward) => void) { this.update(); }
  update() {
    this.walls.forEach((w, i) => {
      const look = w.full ? Math.ceil((w.hp / w.full) * LOOKS) : LOOKS, was = this.shown.get(w); if (was?.look === look) return; if (was && look < was.look) this.crumbled(w);
      was?.meshes.forEach((m) => { m.geometry.dispose(); this.group.remove(m); }); const { at, plan, block: b } = w, out = Math.sign((at.x - this.core.x) * -b.uz + (at.z - this.core.z) * b.ux) || 1;
      // along the wall, up, and out through it
      const h = new Heap(new THREE.Matrix4().makeBasis(P.set(b.ux * out, 0, b.uz * out).clone(), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-b.uz * out, 0, b.ux * out)).setPosition(at)), left = look / LOOKS;
      if (plan.wall!.of === "stone") stones(h, i + 1, plan, plan.wall!.deep, left); else logs(h, i + 1, plan, left);
      this.shown.set(w, { look, meshes: [...h.done].map(([id, g]) => { const m = new THREE.Mesh(g, surfaceMaterial(id)); m.castShadow = true; m.layers.enable(LAYER.dynShadow); m.matrixAutoUpdate = false; this.group.add(m); return m; }) });
    });
  }
  drop() { for (const { meshes } of this.shown.values()) for (const m of meshes) m.geometry.dispose(); }
}
