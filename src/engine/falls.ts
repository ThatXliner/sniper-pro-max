import * as THREE from "three";
import { lit } from "./lighting";

/**
 * Falling water: a sheet you can see through that breaks into white strands on its way down, with torn edges and a soft foot. `src/world/parts/falls.ts` draws it.
 * Its corners carry numbers in place of a texture and a colour. `uv` is metres across and seconds since the water left, so a pattern that slides along the seconds speeds up and stretches as it drops.
 * `color` is how wide the sheet is, how far down it this is from 0 to 1, and what it is: 0 to 1 for a sheet, from a trickle to a torrent, 2 for spray hanging over the foot, 3 for foam lying round it.
 */
export function fallsMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.35, metalness: 0, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  lit(m, "world", { cloth: true });
  const base = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    base.call(m, s, r);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vFlow;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvFlow = uv;");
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
