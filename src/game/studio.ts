import * as THREE from "three";
import { surfaceMap } from "../engine/world";
import type { Look } from "../world/kit";

/** No fog and no grading, so a gun looks the same whichever map is loaded behind it. */
export const STUDIO: Look = { exposure: 0.8, fogDensity: 0, fogHeight: 1, fogTint: [1, 1, 1], shafts: 0, lift: [0, 0.004, 0.01], gain: [1.02, 1, 0.97], saturation: 1.04, bloom: 0.06 };

/** The wall behind the loadout screen: rough plaster with one lamp on it, dark enough at the edges to read text over. */
export function studioWall() {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uMap: { value: surfaceMap("concrete", "diff") }, /** where the light falls, in metres from the middle */ uLamp: { value: new THREE.Vector2(0.15, 0.55) } },
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }",
    fragmentShader: /* glsl */ `
      varying vec2 vUv; uniform sampler2D uMap; uniform vec2 uLamp;
      void main() {
        vec2 p = ( vUv - 0.5 ) * vec2( 14.0, 7.0 );
        float grain = dot( texture2D( uMap, p * 0.23 ).rgb, vec3( 0.333 ) ) * 3.6;
        vec2 off = ( p - uLamp ) * vec2( 0.42, 0.62 ); float lamp = exp( -dot( off, off ) );
        gl_FragColor = vec4( mix( vec3( 0.012, 0.0105, 0.0095 ), vec3( 0.2, 0.155, 0.115 ), lamp ) * mix( 1.0, grain, 0.75 ), 1.0 );
      }`,
  });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(14, 7), mat); wall.frustumCulled = false; return wall;
}
