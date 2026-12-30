import * as THREE from "three";
import { lit } from "./lighting";

/**
 * Falling water: a sheet you can see through that breaks into white strands on its way down, with torn edges and a soft foot. `src/world/parts/falls.ts` draws it.
 * Its corners carry numbers in place of a texture and a colour. `uv` is metres across and seconds since the water left, so a pattern that slides along the seconds speeds up and stretches as it drops.
 * `color` is how wide the sheet is, how far down it this is from 0 to 1, and what it is: 0 to 1 for a sheet, from a trickle to a torrent, 2 for spray hanging over the foot, 3 for foam lying round it, 4 for a thin stream and 5 for the rings it makes. Round a stream, `uv` goes once round and then in seconds, and its first colour is how thick it is.
 */
export function fallsMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  lit(m, "world", { cloth: true });
  const base = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    base.call(m, s, r);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vFlow; uniform float uTime;").replace("#include <begin_vertex>", `#include <begin_vertex>
vFlow = uv;
/* a thin stream swells and pinches on its way down, more the further it has come */ if ( color.b > 3.5 && color.b < 4.5 ) { float run = uv.y - uTime; transformed += objectNormal * color.r * color.g * ( sin( run * 61.0 ) * 0.22 + sin( run * 97.0 + uv.x * 6.283 ) * 0.2 ); }`);
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec2 vFlow; uniform float uTime;")
      .replace("#include <color_fragment>", `
        float fWide = vColor.r, fDown = vColor.g, fKind = vColor.b, fWhite = 1.0;
        if ( fKind < 1.5 ) {
          float run = vFlow.y - uTime, u = vFlow.x, fine = smoothstep( 0.09, 0.02, fwidth( u ) );
          float clump = spmNoise( vec3( u * 1.5, run * 4.2, vFlow.y * 0.6 ) ); u += ( clump - 0.5 ) * 0.3 * fDown; float strand = spmNoise( vec3( u * 5.5 + clump * 1.6, run * 5.0, 4.0 ) );
          float thread = mix( 0.5, spmNoise( vec3( u * 17.0 + strand * 3.0, run * 9.0, 9.0 ) ), fine ), drop = mix( 0.5, spmNoise( vec3( u * 30.0, run * 34.0, 2.0 ) ), fine );
          float body = clump * 0.4 + strand * 0.36 + thread * 0.24, torn = smoothstep( 0.0, 0.55, fDown ), gap = mix( 0.62, 0.3, fKind );
          float sheet = mix( 0.2, 0.42, fKind ) + 0.5 * smoothstep( 0.5, 0.78, body ), strands = smoothstep( gap - 0.13, gap + 0.2, body + ( drop - 0.5 ) * 0.42 * torn ) * 0.92;
          float side = min( u, fWide - u ) - ( clump * 0.55 + strand * 0.3 ) * mix( 0.12, 0.5, torn ) * min( 1.0, fWide * 0.5 );
          diffuseColor.a = mix( sheet, strands, torn ) * smoothstep( 0.0, 0.16, side ) * ( 1.0 - 0.75 * smoothstep( 0.86, 1.0, fDown ) );
          fWhite = clamp( smoothstep( 0.36, 0.72, body ) * mix( 0.6, 1.0, torn ) + torn * 0.35, 0.0, 1.0 );
        } else if ( fKind < 2.5 ) {
          vec2 q = vFlow; float puff = spmNoise( vec3( vSpmPos.x * 0.9 + vSpmPos.z * 0.9, vSpmPos.y * 1.1 - uTime * 0.7, uTime * 0.35 ) ) * 0.6 + spmNoise( vec3( vSpmPos.xz * 2.4, vSpmPos.y * 2.4 - uTime * 1.3 ).xzy ) * 0.4;
          float edge = smoothstep( 0.0, 0.3, q.x ) * smoothstep( 1.0, 0.7, q.x ) * smoothstep( 0.0, 0.12, q.y ) * smoothstep( 1.0, 0.15, q.y );
          /* a card seen edge on would be a line */
          diffuseColor.a = edge * smoothstep( 0.2, 0.66, puff ) * 0.72 * smoothstep( 0.12, 0.5, abs( dot( normalize( vNormal ), normalize( vViewPosition ) ) ) ) * smoothstep( 0.4, 2.0, length( vViewPosition ) );
        } else if ( fKind > 4.5 ) {
          /* rings running out from where it lands, never quite whole, and a little froth in the middle */
          float away = length( vFlow ), far = away * fWide, bent = spmNoise( vec3( normalize( vFlow + 1e-4 ) * 1.6, uTime * 0.7 ) ), wave = sin( far * 62.0 - uTime * 11.0 + bent * 3.0 );
          float seen = smoothstep( 1.0, 0.1, away ) * smoothstep( 0.35, 0.65, spmNoise( vec3( vFlow * 2.6, uTime * 0.8 ) ) * 0.7 + 0.25 ) * smoothstep( 0.05, 0.008, fwidth( far ) );
          float froth = smoothstep( 0.4, 0.62, spmNoise( vec3( vSpmPos.xz * 55.0, uTime * 4.0 ) ) ) * smoothstep( fDown * 3.2, fDown * 0.8, far );
          fWhite = max( step( 0.0, wave ), froth ); diffuseColor.a = max( ( wave > 0.0 ? wave * wave * wave * 0.27 : wave * wave * 0.14 ) * seen, froth * 0.75 );
        } else if ( fKind > 3.5 ) {
          /* clear in the middle and bright at its edges, as anything round and see-through is, with streaks that run down it */
          if ( ! gl_FrontFacing ) discard;
          float run = vFlow.y - uTime, a = vFlow.x * 6.283, rim = 1.0 - abs( dot( normalize( vNormal ), normalize( vViewPosition ) ) ), far = smoothstep( 0.004, 0.02, fwidth( vFlow.x ) * fWide );
          float streak = spmNoise( vec3( cos( a ) * 2.2, run * 9.0, sin( a ) * 2.2 ) ), bead = spmNoise( vec3( cos( a ) * 1.1, run * 38.0, sin( a ) * 1.1 + 7.0 ) );
          fWhite = clamp( smoothstep( 0.55, 0.95, rim ) * 0.7 + smoothstep( 0.54, 0.74, streak ) * 0.8 + fDown * bead * 0.5, 0.0, 1.0 );
          diffuseColor.a = ( 0.2 + 0.6 * fWhite ) * mix( 1.0, smoothstep( 0.2, 0.5, bead ), fDown * 0.75 ); diffuseColor.a = mix( diffuseColor.a, 0.42, far );
        } else {
          float away = length( vFlow ), lace = spmNoise( vec3( vSpmPos.xz * 1.6, away * 3.0 - uTime * 1.5 ) ) * 0.55 + spmNoise( vec3( vSpmPos.xz * 5.5, uTime * 1.1 ) ) * 0.45;
          diffuseColor.a = smoothstep( 0.12 + away * 0.5, 0.36 + away * 0.55, lace ) * smoothstep( 1.0, 0.55, away ) * 0.85;
        }
        if ( diffuseColor.a < 0.01 ) discard;
        diffuseColor.rgb = mix( vec3( 0.2, 0.32, 0.33 ), vec3( 0.8, 0.85, 0.86 ), fWhite );`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix( 0.18, 0.9, fWhite );");
  };
  m.customProgramCacheKey = () => `falls${key}`;
  return m;
}
