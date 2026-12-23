import * as THREE from "three";
import type { MapDef } from "../world/kit";
import { lit } from "./lighting";

/** 0 is a sheltered pool, 1 is open sea. One material serves both, so every map can share the `water` surface. */
const uSea = { value: 0 };
export const setWater = (def: MapDef) => { uSea.value = def.water === "rough" ? 1 : 0; };

/** Swell as a sum of travelling waves: direction, length in metres, height in metres. */
const SWELL = [[0.34, 0.94, 61, 1.25], [-0.32, 0.95, 37, 0.7], [0.8, 0.6, 22, 0.36], [-0.62, 0.78, 12.5, 0.2], [0.98, 0.2, 7.3, 0.1]] as const;
const waves = SWELL.map(([x, z, len, h]) => {
  const l = Math.hypot(x, z), k = (2 * Math.PI) / len, f = (n: number) => n.toFixed(5);
  return `swell( vec2( ${f(x / l)}, ${f(z / l)} ), ${f(k)}, ${f(h)}, ${f(Math.sqrt(9.81 * k))}, p, o, n );`;
}).join("\n");

const WAVES = /* glsl */ `
uniform float uSea; uniform float uTime;
/* o gathers the displacement, n the slope. Crests are pulled together so they peak like real swell */
void swell( vec2 d, float k, float h, float w, vec2 p, inout vec3 o, inout vec3 n ) {
  float a = k * dot( d, p ) - w * uTime, s = sin( a ), c = cos( a );
  o += vec3( -d.x * s * h * 0.8, c * h, -d.y * s * h * 0.8 );
  n += vec3( d.x * k * h * s, -k * h * c * 0.8, d.y * k * h * s );
}
void sea( vec2 p, out vec3 o, out vec3 n ) { o = vec3( 0.0 ); n = vec3( 0.0, 1.0, 0.0 ); ${waves} o *= uSea; n = normalize( mix( vec3( 0.0, 1.0, 0.0 ), n, uSea ) ); }`;

/**
 * Water: small ripples everywhere, swell and foam at sea. The surface tint is the colour of the shallows.
 * A water polygon's tint carries foam: white for none, down to no red at all for a broken wake.
 */
export function waterMaterial(tint: number, rough: number, ripples: THREE.Texture) {
  const m = new THREE.MeshStandardMaterial({ color: tint, roughness: rough, metalness: 0, vertexColors: true });
  lit(m, "world");
  const base = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    base.call(m, s, r);
    Object.assign(s.uniforms, { uSea, uRipple: { value: ripples } });
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>\n${WAVES}\nvarying vec2 vRest; varying float vCrest;`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        vRest = position.xz; vec3 seaO, seaN; sea( position.xz, seaO, seaN ); transformed += seaO; vCrest = seaO.y;`);
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\n${WAVES}\nvarying vec2 vRest; varying float vCrest; uniform sampler2D uRipple;
        vec2 ripple( vec2 p ) { return texture2D( uRipple, p ).xy * 2.0 - 1.0; }`)
      .replace("#include <color_fragment>", `
        float wDist = length( vViewPosition ), wFar = smoothstep( 20.0, 160.0, wDist );
        vec3 wV = normalize( ( vec4( vViewPosition, 0.0 ) * viewMatrix ).xyz );
        vec2 wDrift = vec2( 0.31, 0.95 ) * uTime;
        vec2 wR = ripple( vRest * 0.11 + wDrift * 0.012 ) + ripple( vRest.yx * 0.19 - wDrift * 0.017 );
        wR += ( ripple( vRest * 0.53 + wDrift.yx * 0.045 ) + ripple( vRest.yx * 0.71 - wDrift * 0.05 ) ) * ( 1.0 - wFar ) * 0.7;
        vec3 wO, wN; sea( vRest, wO, wN );
        float wChop = mix( 0.14, 0.62, uSea ) * mix( 1.0, 0.45, wFar );
        wN = normalize( wN + vec3( wR.x, 0.0, wR.y ) * wChop );
        /* looking straight down you see into it, so it goes dark; thin crests let light through */
        float wDown = clamp( dot( wN, wV ), 0.0, 1.0 );
        vec3 wDeep = mix( diffuseColor.rgb * vec3( 0.2, 0.3, 0.34 ), vec3( 0.011, 0.03, 0.028 ), uSea ), wThin = mix( diffuseColor.rgb, vec3( 0.05, 0.15, 0.12 ), uSea );
        diffuseColor.rgb = mix( wThin, wDeep, mix( smoothstep( 0.1, 0.85, wDown ), 1.0 - 0.8 * smoothstep( 0.5, 2.4, wO.y + wR.y * 0.5 ), uSea ) );
        /* foam: whatever the map asked for, plus breaking crests at sea */
        float wLace = spmNoise( vec3( vRest * 0.9 + wR * 0.7, uTime * 0.21 ) ) * 0.55 + spmNoise( vec3( vRest * 3.7 - wR, uTime * 0.4 ) ) * 0.45;
        float wAsk = 1.0 - vColor.r, wBreak = uSea * smoothstep( 1.0, 2.1, wO.y + ( spmNoise( vec3( vRest * 0.13, uTime * 0.1 ) ) - 0.5 ) * 2.0 );
        float wFoam = clamp( smoothstep( 0.62, 0.25, wLace ) * wAsk * 1.25 + smoothstep( 0.55, 0.3, wLace ) * wBreak * 0.75, 0.0, 1.0 );
        diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.62, 0.67, 0.68 ), wFoam );`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
        /* far ripples are smaller than a pixel, so they become roughness */
        roughnessFactor = mix( roughnessFactor + 0.16 * wFar * wChop, 0.85, wFoam );`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        normal = normalize( ( viewMatrix * vec4( wN, 0.0 ) ).xyz );
        vec3 wEye = normalize( vViewPosition ); normal = normalize( normal + wEye * 0.3 * smoothstep( 0.2, -0.1, dot( normal, wEye ) ) );`)
      .replace("#include <opaque_fragment>", `
        #ifdef USE_ENVMAP
          /* at sea the horizon is only weather */
          outgoingLight = mix( outgoingLight, getIBLRadiance( -geometryViewDir, -geometryViewDir, 0.3 ) * 1.6, uSea * ( 1.0 - exp( -pow( wDist / 230.0, 2.0 ) ) ) );
        #endif
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `water${key}`;
  return m;
}
