import * as THREE from "three";
import { shared } from "./lighting";
import { looks, sunHue, sunPull } from "./looks";

/*
 * Sunbeams, the glow round the sun, and the light on edges with the sun behind them.
 * A sniper has to see through all of it, and light laid over somebody makes them fainter: beams made that way cost a third of the contrast looking into the sun. So a beam turns up whatever is behind it, people and wall alike, which leaves them just as far apart. Most of it goes when you put your eye to a scope.
 */
export const sun = { uHue: { value: new THREE.Vector3(1, 1, 1) }, uPull: { value: 1 } };
export const setSun = (color: readonly number[]) => { sunHue(color, sun.uHue.value); sun.uPull.value = sunPull(color); };

/** For the march through the fog in pipeline.ts, which already asks at every step whether the sun gets there. `uBeams` is `uRays` less what a scope takes out of it. */
export const RAYS = {
  head: "uniform float uBeams; uniform float uPull;",
  start: "vec2 beam = vec2( 0.0 );",
  /** how much of the way is in the sun, counting what's near for more */
  step: "\n#ifdef BEAMS\n beam += vec2( sunny * dust, 1.0 ) * exp( -t / 14.0 ) * dt;\n#endif\n",
  /** last of all, on the light and on what comes through it alike. `K` is what smoke lets by, and there are no beams through smoke. A line that runs mostly through shade shows a beam best: rooms, arches, under trees */
  end: `
#ifdef BEAMS
          { float share = min( beam.x / max( beam.y, 1e-4 ), 1.0 ), up = max( mu, 0.0 ), shaft = smoothstep( 0.0, 0.45, share ) * ( 1.0 - 0.75 * smoothstep( 0.45, 1.0, share ) );
          float rays = 1.0 + uBeams * uPull * smoothstep( 0.9, 1.0, K ) * shaft * ( 0.22 + 1.15 * up * up ); L *= rays; T *= rays; }
#endif
`,
};

/** The sky brightens and turns gold toward the sun, clouds and all. Drawn at the far end of the depth range, so it's only ever behind things, where it helps them stand out. */
export function sunGlow() {
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthFunc: THREE.LessEqualDepth, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, uniforms: { ...sun, uSunDir: shared.uSunDir, uRays: looks.uRays },
    vertexShader: "varying vec3 vDir; void main() { vec4 v = inverse( projectionMatrix ) * vec4( position.xy, 1.0, 1.0 ); vDir = ( vec4( v.xyz / v.w, 0.0 ) * viewMatrix ).xyz; gl_Position = vec4( position.xy, 1.0, 1.0 ); }",
    fragmentShader: "varying vec3 vDir; uniform vec3 uSunDir; uniform vec3 uHue; uniform float uPull; uniform float uRays; void main() { float off = 1.0 - dot( normalize( vDir ), uSunDir ); float k = uPull * uRays; gl_FragColor = vec4( mix( vec3( 1.0 ), uHue * 1.5 + 0.03, 0.9 * k * exp( -off * 5.0 ) ) * ( 1.0 + 0.5 * k * exp( -off * 90.0 ) ), 1.0 ); }",
  }));
  m.frustumCulled = false; m.renderOrder = -20; return m;
}

/** what says whether the sun gets there: thin things have it come through from behind */
const by = (thin: boolean) => (thin ? "spmThru" : "spmLit");
/** For `lit`: light that skims past an edge toward you, and shines through leaves and cloth. Never on a person, who should look the same with it on or off. */
export const RIM = {
  head: "uniform float uRays; uniform float uPull; uniform vec3 uHue;",
  /** after the sun's own light and shadow are known */
  light: (thin: boolean) => `
#ifdef SPM_RAYS
if ( ${by(thin)} > 0.0 ) { float into = max( - dot( geometryViewDir, directLight.direction ), 0.0 ); into *= into; float edge = 1.0 - max( dot( geometryNormal, geometryViewDir ), 0.0 ); edge *= edge; edge *= edge * ( 1.0 - 0.8 * smoothstep( 0.8, 0.97, spmGeoN.y ) );
     reflectedLight.directDiffuse += directionalLight.color * uHue * ( diffuseColor.rgb * 0.8 + 0.03 ) * uRays * uPull * into * ${thin ? "( edge * 0.3 + 0.35 * max( 0.0, - dot( geometryNormal, directLight.direction ) + 0.3 ) )" : "edge * 0.5"} * ${by(thin)}; }
#endif
`,
};
