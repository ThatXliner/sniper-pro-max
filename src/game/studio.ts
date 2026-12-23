import * as THREE from "three";
import { surfaceMap } from "../engine/world";

/** The wall behind the loadout screen: rough plaster with one lamp on it, dark enough at the edges to read text over. */
export function studioWall() {
  const mat = new THREE.ShaderMaterial({
    uniforms: { uMap: { value: surfaceMap("concrete", "diff") }, uAspect: { value: 1.78 } },
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }",
    fragmentShader: /* glsl */ `
      varying vec2 vUv; uniform sampler2D uMap; uniform float uAspect;
      void main() {
        vec2 p = ( vUv - 0.5 ) * vec2( 14.0, 7.0 );
        float grain = dot( texture2D( uMap, p * 0.23 ).rgb, vec3( 0.333 ) ) * 3.6;
        float lamp = exp( -dot( ( p - vec2( 0.15, 0.55 ) ) * vec2( 0.42, 0.62 ), ( p - vec2( 0.15, 0.55 ) ) * vec2( 0.42, 0.62 ) ) );
        gl_FragColor = vec4( mix( vec3( 0.012, 0.0105, 0.0095 ), vec3( 0.2, 0.155, 0.115 ), lamp ) * mix( 1.0, grain, 0.75 ), 1.0 );
      }`,
  });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(14, 7), mat); wall.frustumCulled = false; return wall;
}
