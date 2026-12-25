import * as THREE from "three";
import { surfaceMap } from "../engine/world";

/** How far off the target stands, in metres. */
export const FAR = 10;
/** Where a body's outline runs, standing with its feet at 0. */
function body() {
  const s = new THREE.Shape(), box = (x: number, w: number, a: number, b: number, r: number) => { s.moveTo(x - w + r, a); s.lineTo(x + w - r, a); s.quadraticCurveTo(x + w, a, x + w, a + r); s.lineTo(x + w, b - r); s.quadraticCurveTo(x + w, b, x + w - r, b); s.lineTo(x - w + r, b); s.quadraticCurveTo(x - w, b, x - w, b - r); s.lineTo(x - w, a + r); s.quadraticCurveTo(x - w, a, x - w + r, a); };
  const head = new THREE.Shape().absarc(0, 1.66, 0.125, 0, Math.PI * 2, false); box(0, 0.25, 0.82, 1.48, 0.09); const legs = [-1, 1].map((k) => { const l = new THREE.Shape(); l.moveTo(k * 0.03, 0); l.lineTo(k * 0.21, 0); l.lineTo(k * 0.21, 0.78); l.lineTo(k * 0.03, 0.78); return l; });
  return [s, head, ...legs];
}

/** A lit room with a target at the far end. The match's own aiming and firing drive it; this only shows where the rounds land. */
export class ShootingRange {
  readonly group = new THREE.Group(); readonly holes: THREE.Vector2[] = [];
  /** pulls of the trigger. A shell makes a hole for every pellet */ fired = 0;
  /** The magazine is spent. Its holes stay up to look at until the next round. */
  done = false;
  private marks = new THREE.Group(); private ring = new THREE.CircleGeometry(1, 24); private dot = new THREE.CircleGeometry(0.58, 20);
  private old = new THREE.MeshBasicMaterial({ color: 0xf6eee0 }); private fresh = new THREE.MeshBasicMaterial({ color: 0xffb52e }); private dark = new THREE.MeshBasicMaterial({ color: 0x0b0806 });
  constructor() {
    const room = new THREE.ShaderMaterial({
      side: THREE.BackSide, uniforms: { uMap: { value: surfaceMap("concrete", "diff") } },
      vertexShader: "varying vec3 vP; varying vec3 vN; void main() { vP = position + vec3( 0.0, 3.0, -3.5 ); vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }",
      fragmentShader: /* glsl */ `
        varying vec3 vP; varying vec3 vN; uniform sampler2D uMap;
        void main() {
          vec3 a = abs( vN ); vec2 uv = a.z > 0.5 ? vP.xy : a.y > 0.5 ? vP.xz : vP.zy;
          float grain = dot( texture2D( uMap, uv * 0.27 ).rgb, vec3( 0.333 ) ) * 3.6;
          vec3 d = vP - vec3( 0.0, 1.5, -${FAR.toFixed(1)} ); float lamp = exp( -dot( d * vec3( 0.2, 0.3, 0.17 ), d * vec3( 0.2, 0.3, 0.17 ) ) );
          vec3 c = mix( vec3( 0.03, 0.026, 0.023 ), vec3( 0.36, 0.29, 0.22 ), lamp ) * mix( 1.0, grain, 0.75 );
          // lines across the floor every two metres
          if ( a.y > 0.5 && vP.y < 1.0 && abs( vP.x ) < 1.6 ) c += vec3( 0.1, 0.075, 0.045 ) * ( 1.0 - smoothstep( 0.012, 0.03, abs( mod( vP.z + 1.0, 2.0 ) - 1.0 ) ) );
          gl_FragColor = vec4( c, 1.0 );
        }`,
    });
    const walls = new THREE.Mesh(new THREE.BoxGeometry(16, 6, 13), room); walls.position.set(0, 3, -3.5); const plate = new THREE.Mesh(new THREE.ShapeGeometry(body(), 24), new THREE.MeshBasicMaterial({ color: 0x2a2420 })); plate.position.z = 0.02 - FAR;
    this.marks.position.z = 0.03 - FAR; this.group.add(walls, plate, this.marks); this.group.traverse((o) => (o.frustumCulled = false));
  }
  /** One shot leaves `eye` along `dirs`: a bullet, or every pellet in a shell. All in the room's own space. */
  hit(eye: THREE.Vector3, dirs: THREE.Vector3[]) { if (this.done) this.clear(); if (dirs[0]!.z > -0.2) return; this.fired++; for (const m of this.marks.children) (m.children[0] as THREE.Mesh).material = this.old; for (const d of dirs) this.mark(eye, d); }
  private mark(eye: THREE.Vector3, dir: THREE.Vector3) {
    const t = (-FAR - eye.z) / dir.z, at = new THREE.Vector2(eye.x + dir.x * t, eye.y + dir.y * t); this.holes.push(at);
    const m = new THREE.Group(), rim = new THREE.Mesh(this.ring, this.fresh), hole = new THREE.Mesh(this.dot, this.dark); hole.position.z = 0.002; m.add(rim, hole); m.position.set(at.x, at.y, this.holes.length * 0.0004); this.marks.add(m);
  }
  clear() { this.done = false; this.fired = 0; this.holes.length = 0; this.marks.clear(); }
  /** Marks keep a readable size on screen, however far you're zoomed. `tall` is the height of the view in metres at the target. */
  size(tall: number) { const r = Math.max(0.006, tall * 0.0062); for (const m of this.marks.children) m.scale.set(r, r, 1); }
  /** How far apart the holes are, in metres. */
  get spread() { const x = this.holes.map((h) => h.x), y = this.holes.map((h) => h.y); return { high: Math.max(...y) - Math.min(...y), wide: Math.max(...x) - Math.min(...x) }; }
}
