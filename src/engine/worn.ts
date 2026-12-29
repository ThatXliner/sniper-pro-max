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
        float wnFade = 0.5, wnRun = 0.0; if ( SPM_WEAR > 0.0 ) {
          wnFade = spmNoise( vSpmPos * 1.15 + 11.0 ) * 0.6 + spmNoise( vSpmPos * 4.3 + 3.0 ) * 0.4;
          wnRun = smoothstep( 0.6, 0.92, spmNoise( vec3( vSpmPos.x * 6.0, vSpmPos.y * 0.45, vSpmPos.z * 6.0 ) ) ) * wnSide;
        }
        float wnDust = SPM_WEAR * smoothstep( 0.55, 0.95, wnUp ) * smoothstep( 0.25, 0.75, wnFade ), wnGrain = 0.5, wnScuff = 0.0;
        if ( SPM_WEAR > 0.0 && wnNear > 0.0 ) {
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

/**
 * Gives an even colour back a little of its scan: faint patches of light and dark, dirt in the dips, and a sheen that breaks up where hands and shoulders have been. The colour is a share of the scan over its own average, so from across the room nothing has changed.
 * It reads the scan by the coordinates the bumps already use, and one sheet of marks laid flat on whichever way the face looks.
 */
export function handled(m: THREE.MeshStandardMaterial, scan: THREE.Texture, marks: THREE.Texture, mean: number[], much: number) {
  const base = m.onBeforeCompile, key = m.customProgramCacheKey(), grey = 0.2126 * mean[0]! + 0.7152 * mean[1]! + 0.0722 * mean[2]!;
  m.onBeforeCompile = (s, r) => {
    base.call(m, s, r); s.uniforms.uScan = { value: scan }; s.uniforms.uHands = { value: marks }; s.uniforms.uGrey = { value: grey };
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform sampler2D uScan; uniform sampler2D uHands; uniform float uGrey;")
      .replace("#include <color_fragment>", `#include <color_fragment>
        vec4 hnMark = vec4( 0.5, 0.0, 0.0, 0.5 ); float hnScan = 1.0; if ( SPM_WEAR > 0.0 ) {
          vec3 hnN = abs( spmGeoN ); hnMark = texture2D( uHands, ( hnN.y > 0.7 ? vSpmPos.xz : vec2( hnN.x > hnN.z ? vSpmPos.z : vSpmPos.x, vSpmPos.y ) ) * 0.41 );
        hnScan = dot( texture2D( uScan, vNormalMapUv ).rgb, vec3( 0.2126, 0.7152, 0.0722 ) ) / uGrey;
        }
        diffuseColor.rgb *= mix( 1.0, clamp( hnScan, 0.4, 1.6 ), ${(much * 0.5).toFixed(3)} ) * ( 1.0 + ${(much * 0.3).toFixed(3)} * ( hnMark.r - 0.5 ) ) * ( 1.0 - ${(much * 0.3).toFixed(3)} * hnMark.g );`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
        /* the dips hold dirt, and dirt has no shine. Over its own average, so it's as light as it was */ diffuseColor.rgb *= mix( 1.0, texelRoughness.r / max( textureLod( roughnessMap, vRoughnessMapUv, 12.0 ).r, 0.2 ), ${(much * 0.7).toFixed(3)} );
        roughnessFactor = clamp( roughnessFactor + ${much.toFixed(3)} * ( ( hnMark.r - 0.5 ) * 0.62 + ( 1.0 - hnScan ) * 0.25 + hnMark.g * 0.25 + ( hnMark.a - 0.5 ) * 0.2 ), 0.1, 1.0 );`);
  };
  m.customProgramCacheKey = () => `handled${much}${key}`;
}
