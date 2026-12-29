import type * as THREE from "three";
import { shootable } from "./shot";

/** Bound books: gilt, labels and paper keep their own colour while leather and cloth take the one they're given, dust lies on top, and less light reaches whatever is further into the shelf. Past 1, what a corner is given is light of its own. */
export function bound(m: THREE.MeshStandardMaterial, dusty = true) {
  const base = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    base.call(m, s, r);
    shootable(s); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float fade; varying float vShade;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvShade = fade;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vShade;")
      .replace("#include <color_fragment>", `
        diffuseColor.rgb *= mix( vec3( 1.0 ), vColor.rgb, texture2D( roughnessMap, vRoughnessMapUv ).r );
        ${dusty ? "float bkDust = smoothstep( 0.6, 0.95, spmGeoN.y ) * smoothstep( 0.35, 0.8, spmNoise( vSpmPos * 9.0 ) );" : ""}
        diffuseColor.rgb = ${dusty ? "mix( diffuseColor.rgb, vec3( 0.30, 0.27, 0.225 ), 0.45 * bkDust )" : "diffuseColor.rgb"} * min( vShade, 1.0 );
        float bkLeft = shotLeft(); if ( vShot.w >= 2.0 ) diffuseColor.rgb = shotGlass( diffuseColor.rgb * mix( 0.13, 1.0, min( bkLeft, 1.0 ) ) );`)
      .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += diffuseColor.rgb * max( vShade - 1.0, 0.0 ) * bkLeft;")
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix( 1.0, roughnessFactor, min( vShade, 1.0 ) );")
      // nor does the room shine in there
      .replace("#include <lights_fragment_end>", "radiance *= min( vShade * vShade, 1.0 );\n#include <lights_fragment_end>");
  };
  m.customProgramCacheKey = () => `bound${dusty ? "" : "Clean"}${key}`;
  return m;
}
