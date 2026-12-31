import * as THREE from "three";

/** Tongues of flame, and sparks going up from them. */
const TONGUES = 6, SPARKS = 16;
/** How wide and high the box round a tongue is, in metres. The flame fills about half of it. */
const WIDE = 1.15, HIGH = 1.7;

/** A log fire that burns: flames that lick up, split and go out, and a spark now and then. Every piece turns to face you, and it all moves in the shader, so a frame costs one number. */
export class Campfire {
  readonly mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial>;
  constructor(at: THREE.Vector3) {
    const g = new THREE.InstancedBufferGeometry(), quad = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), put = new Float32Array((TONGUES + SPARKS) * 4); g.index = quad.index; g.setAttribute("position", quad.attributes.position!);
    // the biggest in the middle and the rest round it. A spark has nothing but its number, below nought
    for (let i = 0; i < TONGUES; i++) { const a = i * 2.4, r = i ? 0.13 + 0.05 * (i % 2) : 0; put.set([Math.cos(a) * r, Math.sin(a) * r, i ? 0.62 + 0.09 * (i % 3) : 1, i + 1], i * 4); } for (let i = 0; i < SPARKS; i++) put.set([0, 0, 0, -1 - i], (TONGUES + i) * 4);
    g.setAttribute("iPut", new THREE.InstancedBufferAttribute(put, 4)); g.instanceCount = TONGUES + SPARKS;
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { uTime: { value: 0 }, uAt: { value: at.clone() } }, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: /* glsl */ `attribute vec4 iPut; uniform float uTime; uniform vec3 uAt; varying vec2 vQ; varying float vSeed; varying float vHot;
        float h( float n ) { return fract( sin( n * 91.7 ) * 43758.54 ); }
        void main() { vSeed = iPut.w; vHot = 1.0; vec3 p = uAt; vec2 size;
          if ( iPut.w > 0.0 ) { vQ = vec2( position.x * 2.0, position.y ); p += vec3( iPut.x, 0.06, iPut.y ); size = vec2( ${WIDE.toFixed(2)}, ${HIGH.toFixed(2)} ) * iPut.z * vec2( 1.0, 0.92 + 0.1 * sin( uTime * 5.3 + iPut.w * 2.1 ) ); }
          else { /* it goes up fast, drifts, and is gone before it's far */ float n = -iPut.w, life = 1.1 + h( n ) * 1.3, age = uTime / life + h( n + 7.0 ), turn = floor( age ), k = fract( age ), a = 6.28 * h( n + turn * 3.1 ); vQ = vec2( position.x, position.y - 0.5 ) * 2.0; vHot = ( 1.0 - k ) * step( 0.45, h( n * 1.7 + turn ) );
            p += vec3( cos( a ) * ( 0.1 + 0.3 * k ) + 0.09 * sin( uTime * 3.0 + n ), 0.4 + 1.9 * k * ( 1.3 - 0.3 * k ), sin( a ) * ( 0.1 + 0.3 * k ) + 0.09 * cos( uTime * 2.6 + n ) ); size = vec2( 0.028 ); }
          vec3 to = cameraPosition - p; vec3 side = normalize( vec3( to.z, 0.0, -to.x ) + 1e-5 ), up = iPut.w > 0.0 ? vec3( 0.0, 1.0, 0.0 ) : normalize( cross( to, side ) );
          p += side * position.x * size.x + up * ( iPut.w > 0.0 ? position.y : position.y - 0.5 ) * size.y; gl_Position = projectionMatrix * viewMatrix * vec4( p, 1.0 ); }`,
      fragmentShader: /* glsl */ `uniform float uTime; varying vec2 vQ; varying float vSeed; varying float vHot;
        float h( vec2 p ) { return fract( sin( dot( p, vec2( 12.98, 78.23 ) ) ) * 43758.54 ); } float n( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( h( i ), h( i + vec2( 1, 0 ) ), f.x ), mix( h( i + vec2( 0, 1 ) ), h( i + vec2( 1, 1 ) ), f.x ), f.y ); }
        void main() {
          if ( vSeed < 0.0 ) { float a = smoothstep( 1.0, 0.0, length( vQ ) ) * vHot; gl_FragColor = vec4( vec3( 6.0, 1.9, 0.3 ) * a, 0.0 ); return; }
          float y = vQ.y, t = uTime * 1.9; vec2 s = vec2( vSeed * 7.3, vSeed * 3.1 );
          /* the air drags it about, more the higher it gets */
          float drag = ( n( vec2( vQ.x * 1.2, y * 2.2 - t * 1.1 ) + s ) - 0.5 ) * 1.5 * y + ( n( vec2( vQ.x * 3.4, y * 5.5 - t * 2.3 ) + s ) - 0.5 ) * 0.5 * smoothstep( 0.05, 0.6, y );
          float x = vQ.x + drag, wide = 0.5 * pow( max( 1.0 - y, 0.0 ), 0.85 ) * ( 0.55 + 0.45 * smoothstep( 0.0, 0.2, y ) );
          float body = 1.0 - abs( x ) / max( wide, 0.02 ), lick = n( vec2( x * 4.6, y * 4.2 - t * 2.4 ) + s ) * 0.62 + n( vec2( x * 9.5, y * 8.5 - t * 3.6 ) - s ) * 0.38;
          /* how much is burning: holes open in it on the way up */
          float f = body * ( 1.25 - 0.35 * y ) - ( 1.0 - lick ) * ( 0.25 + 1.15 * y ); f = clamp( f, 0.0, 1.0 ) * smoothstep( 0.0, 0.07, y );
          float a = smoothstep( 0.02, 0.24, f ); if ( a <= 0.003 ) discard;
          vec3 c = mix( vec3( 0.95, 0.1, 0.008 ), vec3( 2.1, 0.52, 0.045 ), smoothstep( 0.04, 0.3, f ) ); c = mix( c, vec3( 3.1, 1.45, 0.3 ), smoothstep( 0.28, 0.7, f ) );
          gl_FragColor = vec4( c * a * 0.72, a * 0.5 ); }`,
    }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 4; this.mesh.matrixAutoUpdate = false;
  }
  update(t: number) { this.mesh.material.uniforms.uTime!.value = t; }
  drop() { this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
}
