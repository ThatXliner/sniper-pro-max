import type * as THREE from "three";

/**
 * What a hit does to anything that glows, on the graphics card. Every corner of it carries `shot`: how much of its light has gone, from 0 to 1, or a little under 0 as it flares up,
 * then how far the corner is from the hole, across and up the glass in metres, and a number of its own. Whatever can't be hit has no `shot`, which reads as nothing gone.
 */
export const SHOT = {
  vertex: "attribute vec4 shot; varying vec4 vShot;", pass: "vShot = shot;", fragment: "varying vec4 vShot;",
  /** Goes after the noise. `shotCrack` is how much of a crack runs through here, and 2 in the hole itself. */
  cracks: /* glsl */ `
float shotCrack() {
  float r = length( vShot.yz ), px = length( fwidth( vShot.yz ) ), own = floor( vShot.w ) + 1.0, a = atan( vShot.z, vShot.y ) / 6.28319 + 0.5 + min( 0.05, 0.002 / max( r, 0.001 ) ) * ( spmNoise( vec3( vShot.yz * 26.0, own ) ) - 0.5 );
  float n = a * 11.0, id = mod( floor( n ), 11.0 ), spoke = abs( fract( n ) - 0.3 - 0.4 * spmHash( vec3( id, own, 1.7 ) ) ) * r * 0.571, ends = 0.1 + 0.5 * spmHash( vec3( id, own, 4.1 ) );
  float k = r / 0.055 + spmHash( vec3( id, own, 7.3 ) ) * 0.9, ring = max( abs( fract( k ) - 0.5 ) * 0.055, ( 0.02 - r ) ), some = step( 0.45 + r, spmHash( vec3( id, floor( k ), own ) ) );
  float w = 0.0012 + px * 0.7, thin = min( 1.0, 0.0024 / max( px, 1e-5 ) ), lines = max( ( 1.0 - smoothstep( w * 0.5, w * 1.6, spoke ) ) * smoothstep( ends, ends * 0.7, r ), ( 1.0 - smoothstep( w * 0.5, w * 1.6, ring ) ) * some );
  return r < 0.011 + 0.007 * spmNoise( vec3( vShot.yz * 160.0, own ) ) ? 2.0 : lines * thin;
}
/* the light that's left, and the glass once there's none behind it */
float shotLeft() { return max( 0.0, 1.0 - vShot.x ); }
vec3 shotGlass( vec3 was ) { if ( vShot.w < 2.0 ) return was; float c = shotCrack(); return c > 1.5 ? vec3( 0.004 ) : mix( was, vec3( 0.55, 0.58, 0.6 ), c * 0.8 ); }`,
};
type Program = Parameters<THREE.Material["onBeforeCompile"]>[0];
/** Lets a shader know what has been shot. What's done with it is up to the shader. */
export function shootable(s: Program) {
  s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\n${SHOT.vertex}`).replace("#include <begin_vertex>", `#include <begin_vertex>\n${SHOT.pass}`);
  s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\n${SHOT.fragment}`).replace("#include <lights_pars_begin>", `#include <lights_pars_begin>\n${SHOT.cracks}`);
}
