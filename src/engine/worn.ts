import type * as THREE from "three";

/**
 * Years of use on smooth painted things, which have no scan of their own: sun-faded patches, dust on top, dribbles down the sides, scuffs, and a shine that isn't the same all over.
 * It's all noise in world space, so no two things wear alike and nothing repeats. `much` runs from 0 for new to 1.
 */
export function worn(m: THREE.MeshStandardMaterial, much: number) {
  const base = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    base.call(m, s, r);
    s.fragmentShader = s.fragmentShader
      .replace("#include <color_fragment>", `#include <color_fragment>
        float wnUp = spmGeoN.y, wnSide = 1.0 - abs( wnUp ), wnNear = smoothstep( 32.0, 9.0, length( vViewPosition ) );
        float wnFade = spmNoise( vSpmPos * 1.15 + 11.0 ) * 0.6 + spmNoise( vSpmPos * 4.3 + 3.0 ) * 0.4;
        float wnRun = smoothstep( 0.6, 0.92, spmNoise( vec3( vSpmPos.x * 6.0, vSpmPos.y * 0.45, vSpmPos.z * 6.0 ) ) ) * wnSide;
        float wnDust = smoothstep( 0.55, 0.95, wnUp ) * smoothstep( 0.25, 0.75, wnFade ), wnGrain = 0.5, wnScuff = 0.0;
        if ( wnNear > 0.0 ) {
          wnGrain = mix( 0.5, spmNoise( vSpmPos * 58.0 ), wnNear );
          wnScuff = smoothstep( 0.58, 0.8, spmNoise( vSpmPos * vec3( 3.1, 11.0, 3.1 ) + 5.0 ) * 0.68 + wnGrain * 0.32 ) * wnNear * smoothstep( 0.35, 0.6, wnFade );
        }
        vec3 wnWas = diffuseColor.rgb; float wnGrey = dot( wnWas, vec3( 0.2126, 0.7152, 0.0722 ) );
        diffuseColor.rgb = mix( wnWas, vec3( wnGrey ) * 1.12 + 0.012, 0.3 * smoothstep( 0.45, 0.8, wnFade ) ) * mix( 0.8, 1.1, wnFade );
        diffuseColor.rgb *= 1.0 - 0.3 * wnRun - 0.26 * wnScuff;
        diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.29, 0.26, 0.215 ), 0.26 * wnDust );
        diffuseColor.rgb = mix( wnWas, diffuseColor.rgb, ${much.toFixed(3)} );`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
        roughnessFactor = clamp( roughnessFactor + ${much.toFixed(3)} * ( ( wnFade - 0.45 ) * 0.42 + ( wnGrain - 0.5 ) * 0.16 + wnDust * 0.3 + wnRun * 0.18 + wnScuff * 0.3 ), 0.08, 1.0 );`);
  };
  m.customProgramCacheKey = () => `worn${much}${key}`;
}
