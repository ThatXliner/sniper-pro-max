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
/** Your own side's ice: as good as open air, but for its edges, its veins and the sky caught in it side on. */
const CLEAR = /* glsl */ `{ float vein = smoothstep( 0.03, 0.0, abs( spmNoise( vSpmPos * vec3( 4.2, 1.3, 4.2 ) + 3.0 ) - 0.5 ) ), edge = max( smoothstep( 0.465, 0.5, abs( vSpmObj.x ) ), max( smoothstep( 0.03, 0.0, vSpmObj.y ), smoothstep( 0.9, 0.97, vSpmObj.y ) ) ), rim = pow( 1.0 - abs( dot( normalize( cameraPosition - vSpmPos ), vSpmN ) ), 3.0 );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.97, 0.99, 1.0 ), max( vein, edge ) * 0.8 ); diffuseColor.a = clamp( 0.06 + edge * 0.55 + vein * 0.28 + rim * 0.3, 0.0, 1.0 ); }`;
/** Metres in front of a part's middle that a shape behind it is drawn: past the roughest bulge of its face. */
const FACE = WALL.deep * 1.25 + 0.01;
/** How far behind the ice somebody still shows through it, in metres, and how dark they show right up against it. It's blended in linear light, where half dark reads as barely there, so it stays dark well back from the face. */
const SHOWS = 4, DARK = 0.95;
/** Somebody behind frosted ice: a body and a head, both as soft as the ice is thick between you. Each quad is one part's face, so a shape stops where the part does. */
const shapeMaterial = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  vertexShader: /* glsl */ `attribute vec4 aBody; attribute vec4 aSoft; varying vec2 vAt; varying vec4 vBody; varying vec4 vSoft;
    void main() { vAt = position.xy * aSoft.zw; vBody = aBody; vSoft = aSoft; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4( position, 1.0 ); }`,
  fragmentShader: /* glsl */ `varying vec2 vAt; varying vec4 vBody; varying vec4 vSoft;
    void main() { vec2 p = vAt - vBody.xy; float r = vBody.z, h = max( 0.0, vBody.w - r ), body = length( vec2( p.x, p.y - clamp( p.y, -h, h * 0.7 ) ) ) - r, head = length( vec2( p.x, p.y - vBody.w * 0.86 ) ) - r * 0.5;
      float a = vSoft.y * ( 1.0 - smoothstep( -0.6 * min( r, vSoft.x ), vSoft.x, min( body, head ) ) ); if ( a < 0.004 ) discard; gl_FragColor = vec4( 0.05, 0.08, 0.12, a ); }`,
});
/** Anybody who might be standing behind a wall. */
export type Body = { pos: THREE.Vector3; alive: boolean; head(out: THREE.Vector3): THREE.Vector3 };
/** Whose eyes the walls are seen through: their side, which sees through its own walls, where they look from and who else is about. */
export interface Viewer { team: number; eye: THREE.Vector3; bodies: Iterable<Body> }

/** What Shift's walls look like. It keeps nothing: each frame it's handed the parts that stand and the plan being chosen, and draws those. */
export class Ice {
  readonly group = new THREE.Group(); private solid: THREE.InstancedMesh; private clear: THREE.InstancedMesh; private shapes: THREE.InstancedMesh; private ghost: THREE.InstancedMesh; private glow = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide });
  private body = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4); private soft = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4);
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private c = new THREE.Color(); private a = new THREE.Vector3(); private b = new THREE.Vector3(); private x = new THREE.Vector3(); private z = new THREE.Vector3();
  constructor() {
    const geo = slab(), ice = lit(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.16, metalness: 0, emissive: 0x2c6f9e, emissiveIntensity: 0.5 }), "prop", { extraFragment: VEINS });
    const glass = lit(new THREE.MeshStandardMaterial({ color: 0xd6efff, roughness: 0.05, metalness: 0, emissive: 0x2c6f9e, emissiveIntensity: 0.2, transparent: true, depthWrite: false }), "prop", { extraFragment: CLEAR });
    const quad = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0); quad.setAttribute("aBody", this.body); quad.setAttribute("aSoft", this.soft);
    this.solid = new THREE.InstancedMesh(geo, ice, MOST); this.clear = new THREE.InstancedMesh(geo, glass, MOST); this.shapes = new THREE.InstancedMesh(quad, shapeMaterial(), MOST); this.ghost = new THREE.InstancedMesh(geo, this.glow, WALL.parts); this.solid.layers.enable(LAYER.dynShadow); this.ghost.renderOrder = 4;
    for (const m of [this.solid, this.clear, this.shapes, this.ghost]) { m.frustumCulled = false; m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); } for (const m of [this.solid, this.clear]) m.setColorAt(0, WHOLE); this.group.add(this.solid, this.clear, this.shapes, this.ghost);
  }
  /** @param over how much taller than its block it's drawn @param thin how much narrower */
  private put(mesh: THREE.InstancedMesh, i: number, b: Block, over = 1, thin = 1) { mesh.setMatrixAt(i, this.m.compose(new THREE.Vector3(b.x, b.y, b.z), this.q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, Math.atan2(-b.uz, b.ux)), new THREE.Vector3(b.wide * 2 * thin, b.tall * over, b.deep * 2 * thin))); }
  /** Puts the shapes of whoever stands behind part `b` on the face of it `eye` sees. Returns how many shapes there are now. */
  private behind(b: Block, eye: THREE.Vector3, bodies: Iterable<Body>, n: number) {
    const z = this.z.set(-b.uz, 0, b.ux), out = (eye.x - b.x) * z.x + (eye.z - b.z) * z.z; if (Math.abs(out) <= FACE) return n; if (out < 0) z.negate(); const x = this.x.set(z.z, 0, -z.x), away = Math.abs(out);
    for (const who of bodies) {
      if (n >= MOST || !who.alive) continue; const feet = who.pos, top = who.head(this.a), back = -((feet.x - b.x) * z.x + (feet.z - b.z) * z.z), deep = back - b.deep; if (deep <= 0 || deep > SHOWS) continue;
      // where the lines from the eye to their feet and to their head go through the face
      const k = (away - FACE) / (away + back), at = (p: THREE.Vector3, o: THREE.Vector3) => o.copy(eye).lerp(p, k), f = at(feet, this.b), across = (f.x - b.x) * x.x + (f.z - b.z) * x.z, low = f.y - b.y, high = at(top, this.b).y + 0.12 * k - b.y;
      const blur = 0.06 + 0.18 * deep, wide = 0.27 * k, half = (high - low) / 2;
      if (Math.abs(across) - wide - blur > b.wide || high + blur < 0 || low - blur > b.tall) continue;
      this.body.setXYZW(n, across, low + half, wide, half); this.soft.setXYZW(n, blur, DARK * (1 - deep / SHOWS) ** 0.7, b.wide * 2, b.tall);
      this.q.setFromRotationMatrix(this.m.makeBasis(x, THREE.Object3D.DEFAULT_UP, z)); this.shapes.setMatrixAt(n++, this.m.compose(this.a.set(b.x, b.y, b.z).addScaledVector(z, FACE), this.q, this.b.set(b.wide * 2, b.tall, 1)));
    }
    return n;
  }
  /** @param walls each with how many seconds it has been up, and whose side it is @param tint the colour of whoever is choosing @param seen whose eyes it's all seen through. Without, every wall is frosted to them */
  draw(walls: Iterable<{ t: number; parts: (Part | null)[]; team?: number }>, choosing: Plan | null, tint: THREE.Color, seen?: Viewer) {
    let n = 0, m = 0, k = 0;
    for (const { t, parts, team } of walls) {
      const own = !!seen && team !== undefined && team === seen.team;
      parts.forEach((p, i) => {
        const mesh = own ? this.clear : this.solid, j = own ? m : n; if (!p || j >= MOST) return; const up = grown(t, i), fresh = Math.exp(-Math.max(0, since(t, i)) * 4);
        // lean and bright while it's shooting up, then it fills out, overshoots and dulls to plain ice
        this.put(mesh, j, p.block, up > 0 ? lift(t, i) / up : 1, 1 - 0.3 * (1 - up)); mesh.setColorAt(j, this.c.copy(WORN).lerp(WHOLE, Math.max(0, p.hp / WALL.hp)).multiplyScalar(1 + 1.6 * fresh)); if (own) m++; else n++;
        if (!own && seen && up >= 1) k = this.behind(p.block, seen.eye, seen.bodies, k);
      });
    }
    for (const [mesh, count] of [[this.solid, n], [this.clear, m]] as const) { mesh.count = count; mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor!.needsUpdate = true; }
    this.shapes.count = k; this.shapes.instanceMatrix.needsUpdate = this.body.needsUpdate = this.soft.needsUpdate = true;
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
