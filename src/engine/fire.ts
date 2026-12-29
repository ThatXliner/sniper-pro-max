import * as THREE from "three";

/** Boxes along each side of the block of noise that fire and smoke are shaped with. It repeats without a seam. */
const SIDE = 32;
function noise() {
  let s = 11; const out = new Uint8Array(SIDE ** 3 * 2); for (let i = 0; i < out.length; i++) out[i] = (s = (s * 48271) % 2147483647) & 255;
  const t = new THREE.Data3DTexture(out, SIDE, SIDE, SIDE); t.format = THREE.RGFormat; t.type = THREE.UnsignedByteType; t.wrapS = t.wrapT = t.wrapR = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
/** `uBlast` is how finely explosions are drawn, from 0 to 1. It changes how a cloud's edge and folds look, never how much of it there is, so nobody sees past one any sooner on Low. */
export const fire = { uPuff: { value: noise() }, uBlast: { value: 1 } };
/** The share of sparks, chips and slivers that fly off things, from the graphics settings. Never dust or smoke, which can hide somebody, nor what flies out of a gun, which shows where they are, nor what tells you that you hit. */
export const bits = { share: 1, /** out of `n`, and always one to show that something was hit */ of: (n: number) => (bits.share < 1 ? Math.ceil(n * bits.share) : n) };

/** The part of a particle's shader that draws a ball of fire turning to smoke. `heat` is in thousands of kelvin. */
export const FIRE_GLSL = /* glsl */ `
uniform highp sampler3D uPuff; uniform float uBlast; uniform float uOpenSky;
/* What something that hot gives off (Wien's law, white at 6500 K), with most of the difference in brightness squeezed out so that dull red still shows */
/* Less of it under a dark sky, where the picture is let in brighter and all of it would be white */
vec3 spmGlow( float heat ) { return mix( 4.5, 13.0, smoothstep( 0.25, 1.2, uOpenSky ) ) * exp( vec3( 4.7, 7.6, 13.0 ) * ( 0.1538 - 1.0 / max( heat, 0.3 ) ) ); }
/* p is on the disc, turn is how far the ball has rolled over, worn is 0 when it's new and 1 when it's gone. Lit is the light there is and tint the colour of its smoke */
vec4 spmFire( vec2 p, mat3 turn, float seed, float heat, float worn, float alpha, float bare, vec3 lit ) {
  float r = length( p ); if ( r >= 1.0 ) return vec4( 0.0 );
  vec3 ball = vec3( p, sqrt( 1.0 - r * r ) ), q = turn * ball * 0.062 + seed * vec3( 1.7, 2.3, 3.1 );
  /* bent by more of the same noise, it folds over itself. A crease is where the noise crosses its middle, so what's between bulges like a cauliflower */
  vec2 bend = texture( uPuff, q * 0.8 + worn * 0.03 ).rg - 0.5; vec2 n = texture( uPuff, q + vec3( bend, bend.x ) * 0.07 ).rg;
  float bulge = min( 1.0, abs( n.x - 0.5 ) * 4.2 ), lump = n.y; if ( uBlast > 0.25 ) { float fine = abs( texture( uPuff, q * 2.6 + vec3( bend.y, bend ) * 0.12 ).r - 0.5 ) * 3.4; bulge = mix( bulge, min( 1.0, fine ), 0.36 ); lump = mix( lump, fine, 0.25 ); }
  float body = smoothstep( 0.0, 0.34, 1.0 - r + ( lump - 0.5 ) * 0.5 + ( bulge - 0.4 ) * 0.22 - worn * 0.3 ) * smoothstep( 1.0, 0.86, r );
  float hot = heat * ( 0.62 + 0.42 * ball.z + 0.5 * ( bulge - 0.35 ) );
  /* soot is lit from above and dark in its creases */
  vec3 soot = lit * mix( 0.034, 0.12, worn ) * ( 0.55 + 0.75 * bulge ) * ( 0.85 + 0.45 * p.y ), glow = spmGlow( hot ) * smoothstep( 0.75, 1.3, hot );
  float a = body * alpha; return vec4( ( soot * a + glow * body * max( a, bare ) ), a );
}`;
