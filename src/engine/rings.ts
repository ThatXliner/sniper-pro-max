import * as THREE from "three";
import { shared, GI_GLSL } from "./lighting";

const MOST = 40, /** metres a second they spread at */ PACE = 1.15;
/** Rings on still water where something went in. They lie on top of the water that's there, so it costs nothing until then and one draw while there are any. */
export class Rings {
  readonly mesh: THREE.Mesh; private geo = new THREE.InstancedBufferGeometry(); private at = new Float32Array(MOST * 4); private how = new Float32Array(MOST * 3); private life = new Float32Array(MOST); private next = 0; private ats: THREE.InstancedBufferAttribute; private hows: THREE.InstancedBufferAttribute;
  constructor() {
    const quad = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2); this.geo.index = quad.index; this.geo.setAttribute("position", quad.attributes.position!);
    this.ats = new THREE.InstancedBufferAttribute(this.at, 4).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute; this.hows = new THREE.InstancedBufferAttribute(this.how, 3).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute; this.geo.setAttribute("iAt", this.ats); this.geo.setAttribute("iHow", this.hows); this.geo.instanceCount = 0;
    this.mesh = new THREE.Mesh(this.geo, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...shared },
      vertexShader: `attribute vec4 iAt; attribute vec3 iHow; varying vec2 vQ; varying vec3 vL; varying vec3 vHow; varying vec2 vEye; varying float vSeed; ${GI_GLSL}
        void main() { float r = 0.15 + ${PACE.toFixed(2)} * iHow.x; if ( iHow.x >= iHow.y ) { gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 ); return; }
          vHow = iHow; vQ = position.xz * r; vSeed = iAt.w; vec3 p = iAt.xyz + vec3( vQ.x, 0.0, vQ.y ); vEye = normalize( cameraPosition.xz - iAt.xz + 1e-4 ); vL = spmGiFlat( iAt.xyz + vec3( 0.0, 0.3, 0.0 ) );
          /* a little nearer than the water, which rises and falls by a finger's breadth */
          vec4 mv = viewMatrix * vec4( p, 1.0 ); mv.xyz *= 1.0 - min( 0.3, 0.05 / max( 0.1, length( mv.xyz ) ) ); gl_Position = projectionMatrix * mv; }`,
      fragmentShader: `varying vec2 vQ; varying vec3 vL; varying vec3 vHow; varying vec2 vEye; varying float vSeed;
        float h( vec2 p ) { return fract( sin( dot( p, vec2( 12.98, 78.23 ) ) ) * 43758.54 ); } float n( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h( i ), h( i + vec2( 1, 0 ) ), f.x ), mix( h( i + vec2( 0, 1 ) ), h( i + vec2( 1, 1 ) ), f.x ), f.y ); }
        void main() {
          float r = length( vQ ), age = vHow.x, t = age / vHow.y, big = vHow.z, w = 0.13 + 0.09 * min( big, 2.0 ), front = ${PACE.toFixed(2)} * age, px = fwidth( r ), wide = ( 0.09 + 0.17 * big ) * ( 0.55 + 0.9 * min( 1.0, age * 2.5 ) );
          /* ahead of the first ring, and behind the last once the foam has gone, there's nothing to work out */
          bool foamy = r < wide * 1.4 && t < 0.8; if ( ! foamy && ( r > front + 0.03 || front - r > w * 8.0 ) ) discard;
          float s = front - r + ( n( vQ * 3.0 + vSeed * 40.0 ) - 0.5 ) * 0.05;
          /* four or so crests behind the front, the first the highest, lower the further they've come */
          float e = smoothstep( 0.0, w * 0.5, s ) * exp( - s / ( w * 1.9 ) ) * min( 1.0, 0.35 / ( 0.2 + front ) + 0.12 ) * ( 1.0 - t ) * ( 0.6 + 0.6 * min( big, 1.5 ) );
          e *= 1.0 - smoothstep( 0.25, 0.7, px / w );
          /* the side leaning away from you takes the sky, the side towards you lets you see down */
          float a = s / w * 6.2832, side = dot( vQ / max( r, 0.01 ), vEye ), lean = cos( a ) * side, up = max( 0.0, - lean ) * 0.9 + max( 0.0, sin( a ) ) * 0.45, down = max( 0.0, lean ) * 0.8 + max( 0.0, - sin( a ) ) * 0.3;
          /* and white water in the middle, that breaks up as it spreads */
          float froth = 0.0; if ( foamy ) { float lace = n( vQ * 34.0 + vSeed * 9.0 ) * 0.5 + n( vQ * 15.0 - vSeed * 5.0 ) * 0.5, gap = abs( lace - 0.5 ) * 2.0; froth = ( 1.0 - smoothstep( wide * 0.3, wide, r + ( n( vQ * 13.0 + vSeed * 20.0 ) - 0.5 ) * wide * 0.8 ) ) * ( 1.0 - smoothstep( 0.55 - 0.75 * t, 0.85 - 0.75 * t, gap ) ) * ( 1.0 - smoothstep( 0.35, 0.8, t ) ); }
          vec3 sky = vL * 0.5; float light = clamp( up * e, 0.0, 0.8 ), dark = clamp( down * e, 0.0, 0.6 ), foam = froth * 0.7;
          vec4 c = vec4( sky * light, light + dark * ( 1.0 - light ) ); c = mix( c, vec4( sky, 1.0 ), foam ); gl_FragColor = c;
        }`,
    })); this.mesh.frustumCulled = false; this.mesh.renderOrder = 4;
  }
  /** Something went in at `p`. `big` is 1 for a rifle's round. */
  add(p: THREE.Vector3, big: number) {
    const i = this.next; this.next = (i + 1) % MOST; this.at.set([p.x, p.y, p.z, Math.random()], i * 4); this.life[i] = 1.1 + 0.6 * Math.min(2, big); this.how.set([0, this.life[i]!, big], i * 3); this.ats.needsUpdate = this.hows.needsUpdate = true; this.geo.instanceCount = MOST;
  }
  update(dt: number) {
    if (!this.geo.instanceCount) return; let any = false; for (let i = 0; i < MOST; i++) { if (this.how[i * 3]! >= this.life[i]!) continue; this.how[i * 3]! += dt; any = true; }
    this.hows.needsUpdate = true; if (!any) this.geo.instanceCount = 0;
  }
}
