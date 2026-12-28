import * as THREE from "three";
import type { Block } from "../engine/world";
import { LAYER, lit } from "../engine/lighting";
import type { Fx } from "./fx";
import { WALL, grown, lift, middle, since, stand, type Part, type Plan } from "./wall";

const MOST = 48, WHOLE = new THREE.Color(0xa8d8f6), WORN = new THREE.Color(0xf4fbff);
/** One block of ice, a metre each way and standing on the origin: rough sides and a broken top, so a row of them doesn't look poured. */
function slab() {
  const g = new THREE.BoxGeometry(1, 1, 1, 4, 5, 1).translate(0, 0.5, 0), p = g.attributes.position!, rough = (x: number, y: number, z: number) => { const s = Math.sin(x * 37.1 + y * 91.7 + z * 53.3) * 43758.5; return s - Math.floor(s) - 0.5; };
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), edge = Math.abs(x) > 0.49; p.setXYZ(i, x, y > 0.99 ? 1 - Math.abs(rough(x, 0, 0)) * 0.12 : y, z * (1 + (edge || y < 0.01 ? 0 : rough(x, y, 0) * 0.5))); }
  const flat = g.toNonIndexed(); flat.computeVertexNormals(); return flat;
}
const VEINS = /* glsl */ `{ float broad = spmNoise( vSpmPos * 1.7 ), vein = abs( spmNoise( vSpmPos * vec3( 4.2, 1.3, 4.2 ) + 3.0 ) - 0.5 ); diffuseColor.rgb *= mix( 0.7, 1.08, broad ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.97, 0.99, 1.0 ), smoothstep( 0.03, 0.0, vein ) * 0.7 ); }`;

/** What Shift's walls look like. It keeps nothing: each frame it's handed the parts that stand and the plan being chosen, and draws those. */
export class Ice {
  readonly group = new THREE.Group(); private solid: THREE.InstancedMesh; private ghost: THREE.InstancedMesh; private glow = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide });
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private c = new THREE.Color();
  constructor() {
    const geo = slab(), ice = lit(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.16, metalness: 0, emissive: 0x2c6f9e, emissiveIntensity: 0.5 }), "prop", { extraFragment: VEINS });
    this.solid = new THREE.InstancedMesh(geo, ice, MOST); this.ghost = new THREE.InstancedMesh(geo, this.glow, WALL.parts); this.solid.layers.enable(LAYER.dynShadow); this.ghost.renderOrder = 4;
    for (const m of [this.solid, this.ghost]) { m.frustumCulled = false; m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); } this.solid.setColorAt(0, WHOLE); this.group.add(this.solid, this.ghost);
  }
  /** @param over how much taller than its block it's drawn @param thin how much narrower */
  private put(mesh: THREE.InstancedMesh, i: number, b: Block, over = 1, thin = 1) { mesh.setMatrixAt(i, this.m.compose(new THREE.Vector3(b.x, b.y, b.z), this.q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, Math.atan2(-b.uz, b.ux)), new THREE.Vector3(b.wide * 2 * thin, b.tall * over, b.deep * 2 * thin))); }
  /** @param walls each with how many seconds it has been up @param tint the colour of whoever is choosing */
  draw(walls: Iterable<{ t: number; parts: (Part | null)[] }>, choosing: Plan | null, tint: THREE.Color) {
    let n = 0;
    for (const { t, parts } of walls) parts.forEach((p, i) => {
      if (!p || n >= MOST) return; const up = grown(t, i), fresh = Math.exp(-Math.max(0, since(t, i)) * 4);
      // lean and bright while it's shooting up, then it fills out, overshoots and dulls to plain ice
      this.put(this.solid, n, p.block, up > 0 ? lift(t, i) / up : 1, 1 - 0.3 * (1 - up)); this.solid.setColorAt(n++, this.c.copy(WORN).lerp(WHOLE, Math.max(0, p.hp / WALL.hp)).multiplyScalar(1 + 1.6 * fresh));
    });
    this.solid.count = n; this.solid.instanceMatrix.needsUpdate = true; this.solid.instanceColor!.needsUpdate = true;
    n = 0; if (choosing) { this.glow.color.copy(tint); for (const p of stand(choosing, WALL.rise)) if (p) this.put(this.ghost, n++, p.block); } this.ghost.count = n; this.ghost.instanceMatrix.needsUpdate = true;
  }
}
/** A part of a wall bursting up out of the ground: the ground cracks open in a ring of frost and chips of it are thrown up with the ice. */
export function burstUp(fx: Fx, b: Block) {
  const foot = new THREE.Vector3(b.x, b.y + 0.1, b.z), r = () => Math.random() - 0.5; fx.puff(foot, 0xdff1ff, 14, 3.2, 0.5);
  for (let i = 0; i < 18; i++) { const a = Math.random() * 6.28, s = 3 + Math.random() * 3; fx.emit({ pos: foot.clone().add(new THREE.Vector3(r() * b.wide * 2, 0, r() * b.deep * 2)), vel: new THREE.Vector3(Math.cos(a) * s, 0.4 + Math.random(), Math.sin(a) * s), color: 0xeef8ff, life: 0.6 + Math.random() * 0.6, size: 0.25, grow: 1.8, alpha: 0.35, drag: 4 }); }
  for (let i = 0; i < 26; i++) fx.emit({ pos: foot.clone().add(new THREE.Vector3(r() * b.wide * 2, Math.random() * 0.4, r() * b.deep * 2)), vel: new THREE.Vector3(r() * 4, 6 + Math.random() * 7, r() * 4), color: i % 3 ? 0xd4ecff : 0xffffff, life: 0.6 + Math.random() * 0.6, size: 0.025 + Math.random() * 0.035, glow: 2.4, drag: 0.6, grav: 16, stretch: 0.02 });
}
/** A part going to pieces where it stood: shards when it was shot down, and only a cold mist when its time was up. */
export function shatter(fx: Fx, b: Block, shot: boolean) {
  const mid = middle(b), at = () => new THREE.Vector3((Math.random() - 0.5) * b.wide * 2, (Math.random() - 0.5) * b.tall, (Math.random() - 0.5) * b.deep * 2), turn = (v: THREE.Vector3) => v.set(v.x * b.ux - v.z * b.uz, v.y, v.x * b.uz + v.z * b.ux).add(mid);
  for (let i = 0; i < (shot ? 16 : 22); i++) fx.emit({ pos: turn(at()), vel: new THREE.Vector3((Math.random() - 0.5) * 1.6, shot ? Math.random() * 1.2 : -0.3 - Math.random() * 0.5, (Math.random() - 0.5) * 1.6), color: 0xe4f3ff, life: 0.5 + Math.random() * 0.7, size: 0.3, grow: 1.2, alpha: 0.4, drag: 3 });
  if (shot) for (let i = 0; i < 46; i++) fx.emit({ pos: turn(at()), vel: new THREE.Vector3((Math.random() - 0.5) * 7, Math.random() * 5, (Math.random() - 0.5) * 7), color: i % 3 ? 0xcfeaff : 0xffffff, life: 0.5 + Math.random() * 0.6, size: 0.03 + Math.random() * 0.04, glow: 2.2, drag: 0.8, grav: 13, stretch: 0.02 });
}
