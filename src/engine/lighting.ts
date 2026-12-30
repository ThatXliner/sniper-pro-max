import * as THREE from "three";
import { liftPeople } from "./room";
import { flourished, looks, WEAR_GLSL } from "./looks";
import { RIM, sun } from "./rays";
import { RICH, air } from "./rich";
import { GIVE, stirring } from "./stir";
import { TURN_GLSL, sky, view } from "./turn";

/** Uniforms every lit material shares. Mutate `.value`, never replace the holder. */
export const shared = {
  uGiR: { value: null as THREE.Data3DTexture | null },
  uGiG: { value: null as THREE.Data3DTexture | null },
  uGiB: { value: null as THREE.Data3DTexture | null },
  uGiMin: { value: new THREE.Vector3() },
  uGiSize: { value: new THREE.Vector3(1, 1, 1) },
  uGiDim: { value: new THREE.Vector3(1, 1, 1) },
  uOpenSky: { value: 1 },
  uShStatic: { value: null as THREE.Texture | null },
  uShDyn: { value: null as THREE.Texture | null },
  uShStaticM: { value: new THREE.Matrix4().elements },
  uShDynM: { value: new THREE.Matrix4().elements },
  uShTexel: { value: new THREE.Vector2(1 / 4096, 1 / 2048) },
  uSunDir: { value: new THREE.Vector3(0, 1, 0) },
  uTime: { value: 0 },
  uVmProj: { value: new THREE.Matrix4() },
  /** the hand the dark gathers in, as your eye sees it, and how much of your gun has gone into it. Then the colour that burns at the edges, and how far the dark has spread */
  uVmGone: { value: new THREE.Vector4() }, uVmInk: { value: new THREE.Vector4() },
  /** 1 while the gun you hold hangs on the loadout screen, under its lamp */
  uStudio: { value: 0 },
  /** how finely cracks and joints sink in up close, from 1 for the best to 0 for not at all. See relief.ts */
  uRelief: { value: 1 },
};

export const SHADOW_GLSL = /* glsl */ `
uniform highp sampler2DShadow uShStatic;
uniform highp sampler2DShadow uShDyn;
uniform vec4 uShStaticM[4];
uniform vec4 uShDynM[4];
uniform vec2 uShTexel;
vec3 spmFrom(vec4 m[4], vec3 p) { return (m[0] * p.x + m[1] * p.y + m[2] * p.z + m[3]).xyz; }
vec3 spmAlong(vec4 m[4], vec3 d) { return (m[0] * d.x + m[1] * d.y + m[2] * d.z).xyz; }
float spmTap(highp sampler2DShadow m, vec3 c) { return texture(m, c); }
/* 5x5 tent from nine bilinear taps */
float spmTent(highp sampler2DShadow m, vec3 c, float texel) {
  vec2 uv = c.xy / texel;
  vec2 base = floor(uv + 0.5);
  float s = uv.x + 0.5 - base.x, t = uv.y + 0.5 - base.y;
  base = (base - 0.5) * texel;
  vec3 uw = vec3(4.0 - 3.0 * s, 7.0, 1.0 + 3.0 * s), vw = vec3(4.0 - 3.0 * t, 7.0, 1.0 + 3.0 * t);
  vec3 u = vec3((3.0 - 2.0 * s) / uw.x - 2.0, (3.0 + s) / uw.y, s / uw.z + 2.0) * texel;
  vec3 v = vec3((3.0 - 2.0 * t) / vw.x - 2.0, (3.0 + t) / vw.y, t / vw.z + 2.0) * texel;
  float sum = 0.0;
  for (int i = 0; i < 3; i++) for (int j = 0; j < 3; j++) sum += uw[i] * vw[j] * texture(m, vec3(base + vec2(u[i], v[j]), c.z));
  return sum / 144.0;
}
bool spmInside(vec3 c) { return all(greaterThan(c, vec3(0.002))) && all(lessThan(c, vec3(0.998))); }
float spmSun(vec3 p, vec3 n) {
  float lit = 1.0;
  vec3 a = spmFrom(uShStaticM, p + n * 0.045);
  if (spmInside(a)) lit = spmTent(uShStatic, vec3(a.xy, a.z - 0.0002), uShTexel.x);
  if (lit > 0.0) {
    vec3 b = spmFrom(uShDynM, p + n * 0.03);
    if (spmInside(b)) lit = min(lit, spmTent(uShDyn, vec3(b.xy, b.z - 0.0006), uShTexel.y));
  }
  return lit;
}
float spmSunAt(vec3 a, vec3 b) {
  float lit = 1.0;
  if (spmInside(a)) lit = texture(uShStatic, a);
  if (lit > 0.0 && spmInside(b)) lit = min(lit, texture(uShDyn, b));
  return lit;
}
float spmSunHard(vec3 p) { return spmSunAt(spmFrom(uShStaticM, p), spmFrom(uShDynM, p)); }`;

export const GI_GLSL = /* glsl */ `
uniform highp sampler3D uGiR;
uniform highp sampler3D uGiG;
uniform highp sampler3D uGiB;
uniform vec3 uGiMin;
uniform vec3 uGiSize;
uniform vec3 uGiDim;
/* scenery past the baked box takes the open light above the map, or it would copy whatever the nearest edge has, often the inside of a wall */
vec3 spmGiUv(vec3 p) { vec2 past = max(uGiMin.xz - p.xz, p.xz - uGiMin.xz - uGiSize.xz); p.y += max(0.0, max(past.x, past.y)) * 4.0; return ((p - uGiMin) / uGiSize * (uGiDim - 1.0) + 0.5) / uGiDim; }
/* the probes spmGi read last, for whoever wants more out of them */
vec4 spmSeenR, spmSeenG, spmSeenB;
vec3 spmGi(vec3 p, vec3 n) {
  vec3 q = spmGiUv(p);
  vec4 b = vec4(1.0, n), r = texture(uGiR, q), g = texture(uGiG, q), u = texture(uGiB, q); spmSeenR = r; spmSeenG = g; spmSeenB = u;
  // with a lamp close behind it a surface comes out below zero, a black hole in the wall. This eases it off towards a share of the light that's there
  vec3 e = vec3(dot(r, b), dot(g, b), dot(u, b)), all = max(vec3(r.x, g.x, u.x), 1e-5), x = e / all;
  return all * mix(0.12 + 0.18 * exp((x - 0.3) / 0.18), x, step(0.3, x));
}
vec3 spmGiFlat(vec3 p) {
  vec3 q = spmGiUv(p);
  return vec3(texture(uGiR, q).x, texture(uGiG, q).x, texture(uGiB, q).x);
}`;

export const NOISE_GLSL = /* glsl */ `
        float spmHash( vec3 p ) { p = fract( p * 0.3183099 + 0.1 ); p *= 17.0; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
        float spmNoise( vec3 x ) { vec3 i = floor( x ), f = fract( x ); f = f * f * ( 3.0 - 2.0 * f );
          return mix( mix( mix( spmHash( i ), spmHash( i + vec3( 1, 0, 0 ) ), f.x ), mix( spmHash( i + vec3( 0, 1, 0 ) ), spmHash( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
                      mix( mix( spmHash( i + vec3( 0, 0, 1 ) ), spmHash( i + vec3( 1, 0, 1 ) ), f.x ), mix( spmHash( i + vec3( 0, 1, 1 ) ), spmHash( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }`;
/** A body on its way into shadow or out of it. `uBand` is the part that's shadow, from its feet at 0 to the top of its head at 1, then how high its feet are and whether any of this is going on. */
export const BAND_GLSL = /* glsl */ `
        uniform vec4 uBand; uniform vec3 uBandTint; uniform float uTime;
        float spmBand( vec3 p ) { return ( p.y - uBand.z ) / 1.85 + ( spmNoise( vec3( p.x * 5.0, p.y * 2.6 - uTime * 2.2, p.z * 5.0 ) ) * 0.62 + spmNoise( vec3( p.x * 15.0, p.y * 8.0 - uTime * 3.5, p.z * 15.0 ) ) * 0.38 - 0.5 ) * 0.5; }`;

export type LitKind = "world" | "prop" | "actor" | "viewmodel" | "studio";
interface LitOpts { grime?: boolean; cloth?: boolean; /** lit the way its normals say from both sides, and stirring in the wind */ leaf?: boolean; /** gives way to people, rounds and blasts, see stir.ts */ gives?: "cloth" | "plant"; /** ground with a ragged edge, see `Batch.fade` */ laid?: boolean; /** paint and dirt over a wall that's already drawn */ decal?: boolean; objectDetail?: { map: THREE.Texture; scale: number; gain: number; mix: number }; extraFragment?: string; uniforms?: Record<string, THREE.IUniform> }

const mirror = THREE.ShaderChunk.envmap_physical_pars_fragment.replace("uniform mat3 envMapRotation;", "").replace(/envMapRotation \* (\w+)/g, "spmSkyward( $1 )");
const begin = THREE.ShaderChunk.lights_fragment_begin.replace(
  "getDirectionalLightInfo( directionalLight, directLight );",
  `getDirectionalLightInfo( directionalLight, directLight );
   /* facing away from the sun it counts for nothing, so don't ask */ float spmLit = dot( geometryNormal, directLight.direction ) > 0.0 ? spmSun( vSpmPos, spmGeoN ) : 0.0;
   directLight.color *= spmLit;
   #if defined( SPM_THIN ) || defined( SPM_RIM )
     ${RICH.sun}
   #endif
   #ifdef SPM_RIM
     ${RIM.light(false)}
   #endif
   #ifdef SPM_CLOTH
     float spmThru = spmSun( vSpmPos + directLight.direction * 0.12, vec3( 0.0 ) );
     reflectedLight.directDiffuse += diffuseColor.rgb * directionalLight.color * 0.2 * max( 0.0, -dot( geometryNormal, directLight.direction ) ) * spmThru;
     #ifdef SPM_THIN
       ${RIM.light(true)}
     #endif
   #endif`,
);

/** How bright a body goes when it's hit. Well past white, so it glows a little in full sun too. */
const WHITE = "3.4";
/** Makes a standard material use the baked probes, the sun shadow maps and, for the gun, its own projection. */
export function lit<T extends THREE.MeshStandardMaterial>(mat: T, kind: LitKind, o: LitOpts = {}): T {
  const body = kind === "actor" || kind === "studio"; if (body) bands.set(mat, { kind, o, uBand: { value: new THREE.Vector4(0, 0, 0, 0) }, uBandTint: { value: new THREE.Color() }, uFlare: { value: new THREE.Vector2() } });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared, view, sky, looks, sun, air, o.gives ? stirring : {}, o.uniforms ?? {}); if (body) { const { uBand, uBandTint, uFlare } = bands.get(mat)!; Object.assign(s.uniforms, { uBand, uBandTint, uFlare }); }
    if (o.objectDetail) { const { map, scale, gain, mix } = o.objectDetail; s.uniforms.uDetail = { value: map }; /* numbers in the text would make each paint a shader of its own */ s.uniforms.uDetailBy = { value: new THREE.Vector3(scale, gain, mix) }; }
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>
        varying vec3 vSpmPos; varying vec3 vSpmN; varying vec3 vSpmObj; varying vec3 vSpmObjN;
        ${o.laid || o.decal ? "attribute float fade; varying float vFade;" : ""}${o.leaf || o.gives ? "uniform float uTime;" : ""}${o.gives ? GIVE.head : ""}
        ${body ? "uniform vec2 uFlare;" : ""}${kind === "viewmodel" ? "uniform mat4 uVmProj; uniform vec4 uVmGone;" : ""}`)
      .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>${o.gives ? GIVE[o.gives] : ""}`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>${o.gives ? "\n        transformed += spmMoved;" : ""}${o.leaf ? `
        transformed += vec3( sin( uTime * 1.1 + position.x * 0.31 + position.z * 0.23 ) * 0.035 + sin( uTime * 3.3 + position.x * 1.9 + position.y * 1.3 ) * 0.012, sin( uTime * 2.3 + position.z * 1.7 + position.x ) * 0.012, sin( uTime * 0.9 + position.z * 0.37 ) * 0.03 );` : ""}`)
      .replace("#include <project_vertex>", `${body ? "if ( uFlare.y > 0.0 ) transformed += normalize( objectNormal ) * uFlare.y;" : ""}
        #include <project_vertex>
        vec4 spmW = vec4( transformed${o.gives ? /* its light and its shadow are those of where it hangs at rest, since that's where it is on the shadow map */ " - spmMoved" : ""}, 1.0 );
        vec3 spmN = objectNormal;
        vSpmObj = position; vSpmObjN = normal;
        #ifdef USE_INSTANCING
          spmW = instanceMatrix * spmW; spmN = mat3( instanceMatrix ) * spmN;
        #endif
        vSpmPos = ( modelMatrix * spmW ).xyz;
        vSpmN = normalize( mat3( modelMatrix ) * spmN );
        ${o.laid ? /* it lies in the very plane of what's under it */ "vFade = fade; if ( fade < 1.5 ) gl_Position.z -= 0.0004 * min( 1.0, 4.0 / gl_Position.w ) * gl_Position.w;" : ""}
        ${o.decal ? /* a hair nearer than the wall behind it, and more with distance, as depth gets coarser: 4 cm at 100 m, so never in front of anybody standing at the wall */ "vFade = fade; { float d = max( - mvPosition.z, 0.3 ); gl_Position.z += projectionMatrix[ 3 ][ 2 ] * ( 0.001 + 0.0004 * d ) / d; }" : ""}
        ${kind === "viewmodel" ? /* in front of everything: the first tenth of the depth range, where the world would have to be within 7 cm of your eye. Any thinner a slice and a label fights the bottle it's on */ "if ( uVmGone.w > 0.0 ) { vec3 toHand = uVmGone.xyz - mvPosition.xyz; mvPosition.xyz += toHand * uVmGone.w * uVmGone.w * 0.55 * smoothstep( 0.06, 0.5, length( toHand ) ); } gl_Position = uVmProj * mvPosition; gl_Position.z = gl_Position.z * 0.09 - 0.905 * gl_Position.w;" : ""}`);
    if (o.leaf) s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_begin>", THREE.ShaderChunk.normal_fragment_begin.replace("gl_FrontFacing", "true"));
    // up close the edge of a leaf is sharp. Far off, where one dot of the mask is many leaves, it says how many of them the light gets past
    if (o.leaf) s.fragmentShader = s.fragmentShader.replace("#include <alphamap_fragment>", `
        { float a = texture2D( alphaMap, vAlphaMapUv ).g, w = fwidth( a ), far = clamp( log2( max( length( dFdx( vAlphaMapUv ) ), length( dFdy( vAlphaMapUv ) ) ) * 2048.0 ) * 0.4, 0.0, 1.0 );
          float near = clamp( ( a - 0.42 ) / max( w, 0.02 ) + 0.5, 0.0, 1.0 ), dots = spmHash( floor( vSpmPos * 23.0 ) ) - 0.5;
          diffuseColor.a = mix( near, smoothstep( 0.18, 0.82, a + dots * 0.35 ), far ); if ( diffuseColor.a < 0.1 ) discard; }`).replace("#include <alphatest_fragment>", "");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>
        ${o.laid || o.decal ? "varying float vFade;" : ""}
        varying vec3 vSpmPos; varying vec3 vSpmN; varying vec3 vSpmObj; varying vec3 vSpmObjN;
        uniform float uOpenSky; uniform float uStudio; ${RIM.head} ${kind === "world" || kind === "prop" ? RICH.head : ""}
        ${o.objectDetail ? "uniform sampler2D uDetail; uniform vec3 uDetailBy;" : ""}
        ${TURN_GLSL}
        ${SHADOW_GLSL}
        ${GI_GLSL}
        ${WEAR_GLSL}${NOISE_GLSL}${body ? `${BAND_GLSL} uniform vec2 uFlare;` : ""}
        ${kind === "viewmodel" ? "uniform vec4 uVmGone; uniform vec4 uVmInk;" : ""}`)
      .replace("#include <map_fragment>", `#include <map_fragment>
        vec3 spmGeoN = normalize( vSpmN )${o.leaf ? "" : " * ( gl_FrontFacing ? 1.0 : -1.0 )"};
        ${kind === "world" && !o.cloth ? `
        float spmBig = 0.5; if ( SPM_WEAR > 0.0 ) spmBig = spmNoise( vSpmPos * 0.37 ) * 0.65 + spmNoise( vSpmPos * 1.3 ) * 0.35;
        diffuseColor.rgb *= mix( 0.8, 1.14, spmBig );` : ""}
        ${o.grime ? `
        float spmUp = 1.0 - abs( spmGeoN.y );
        if ( SPM_WEAR > 0.0 && spmUp > 0.0 ) {
          /* The noise only raises this height, so it cannot add dirt above the cutoff. */
          if ( vSpmPos.y - 0.25 < 1.1 ) {
            float spmLow = smoothstep( 1.1, 0.0, vSpmPos.y + spmNoise( vSpmPos * 2.1 ) * 0.7 - 0.25 ) * spmUp;
            diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 0.6, 0.54, 0.47 ), spmLow * 0.75 );
          }
          float spmDrip = smoothstep( 0.62, 0.9, spmNoise( vec3( vSpmPos.x * 3.1, vSpmPos.y * 0.25, vSpmPos.z * 3.1 ) ) ) * spmUp;
          diffuseColor.rgb *= 1.0 - 0.22 * spmDrip;
        }` : ""}
        ${o.objectDetail ? `
        vec3 spmW3 = pow( abs( normalize( vSpmObjN ) ), vec3( 4.0 ) ); spmW3 /= spmW3.x + spmW3.y + spmW3.z;
        vec3 spmD = texture2D( uDetail, vSpmObj.zy * uDetailBy.x ).rgb * spmW3.x + texture2D( uDetail, vSpmObj.xz * uDetailBy.x ).rgb * spmW3.y + texture2D( uDetail, vSpmObj.xy * uDetailBy.x ).rgb * spmW3.z;
        float spmDl = dot( spmD, vec3( 0.333 ) );
        diffuseColor.rgb *= mix( 1.0, spmDl * uDetailBy.y, uDetailBy.z );` : ""}
        ${o.decal ? "diffuseColor.a *= vFade;" : ""}${o.extraFragment ?? ""}`)
      .replace("#include <lights_fragment_begin>", begin)
      .replace("#include <envmap_physical_pars_fragment>", mirror).replace("#include <colorspace_fragment>", "")
      .replace("#include <lights_fragment_maps>", `#include <lights_fragment_maps>
        vec3 spmWN = normalize( spmToWorld( normal ) );
        irradiance = spmGi( vSpmPos + spmGeoN * 0.42, spmWN ); ${kind === "world" || kind === "prop" ? RICH.shade : ""}
        #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
          vec3 spmLocal = vec3( spmSeenR.x, spmSeenG.x, spmSeenB.x );
          float spmOpen = dot( spmLocal, vec3( 0.2126, 0.7152, 0.0722 ) ) / uOpenSky;
          radiance = mix( spmLocal * 0.55, radiance, clamp( spmOpen * 1.4 - 0.15, 0.0, 1.0 ) );${o.leaf ? /* its normals aren't the card's own, and seen edge on they'd shine like glass */ `
          radiance *= 0.1; reflectedLight.directSpecular *= 0.25;` : ""}
        #endif`);
    // Under the loadout lamp the map's own light would be wrong, so a key, a fill and two rims move with the camera.
    if (kind === "studio" || kind === "viewmodel") s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", `
        { vec3 v = normalize( vViewPosition ), k = normalize( vec3( -0.55, 0.75, 0.65 ) );
          float key = max( 0.0, dot( normal, k ) * 0.8 + 0.2 ), fill = max( 0.0, dot( normal, normalize( vec3( 0.8, 0.1, 0.6 ) ) ) ), edge = pow( 1.0 - max( 0.0, dot( normal, v ) ), 3.0 );
          float shine = pow( max( 0.0, dot( normal, normalize( k + v ) ) ), mix( 70.0, 8.0, roughnessFactor ) ) * mix( 0.6, 0.05, roughnessFactor );
          vec3 lamp = diffuseColor.rgb * ( vec3( 1.9, 1.7, 1.45 ) * key + vec3( 0.2, 0.3, 0.42 ) * fill + 0.1 ) + vec3( 1.6, 1.4, 1.1 ) * shine
            + edge * ( vec3( 0.5, 0.36, 0.2 ) * max( 0.0, normal.x ) + vec3( 0.18, 0.28, 0.4 ) * max( 0.0, -normal.x ) + 0.05 ) + totalEmissiveRadiance;
          outgoingLight = ${kind === "studio" ? "lamp" : "mix( outgoingLight, lamp, uStudio )"}; }
        #include <opaque_fragment>`);
    // Shadow takes a body from the feet up, and your gun from its far ends in toward the hand.
    if (body) s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", `
        if ( uBand.w > 0.0 ) { float b = spmBand( vSpmPos ), e = min( abs( b - uBand.x ), abs( b - uBand.y ) ); if ( b > uBand.x && b < uBand.y ) discard;
          outgoingLight = outgoingLight * smoothstep( 0.02, 0.16, e ) + uBandTint * ( smoothstep( 0.035, 0.0, e ) * 2.4 + smoothstep( 0.14, 0.0, e ) * 0.12 ); }
        if ( uFlare.x > 0.0 ) outgoingLight = mix( outgoingLight, vec3( ${WHITE} ), uFlare.x );
        #include <opaque_fragment>`);
    if (kind === "viewmodel") s.fragmentShader = s.fragmentShader.replace("#include <opaque_fragment>", `
        if ( uVmInk.w > 0.0 ) { vec3 p = -vViewPosition; float d = distance( p, uVmGone.xyz ), n = spmNoise( vSpmObj * 26.0 + uVmGone.w * 2.0 ) * 0.62 + spmNoise( vSpmObj * 70.0 ) * 0.38, far = mix( 0.78, -0.2, uVmGone.w ) - d + ( n - 0.5 ) * 0.34; if ( uVmGone.w > 0.0 && far < 0.0 ) discard;
          float soak = smoothstep( 0.0, 0.1, uVmInk.w * 1.05 - d + ( n - 0.5 ) * 0.26 ), vein = soak * ( 1.0 - soak ) * 4.0, burn = uVmGone.w > 0.0 ? smoothstep( 0.03, 0.0, far ) : 0.0, rim = pow( 1.0 - max( 0.0, dot( normal, normalize( vViewPosition ) ) ), 3.0 );
          outgoingLight = mix( outgoingLight, vec3( 0.004, 0.006, 0.011 ) + uVmInk.rgb * rim * 0.16, soak ) + uVmInk.rgb * ( vein * 0.3 * smoothstep( 0.35, 0.7, n ) + burn * 0.9 ); }
        #include <opaque_fragment>`);
    if (o.cloth) s.fragmentShader = "#define SPM_CLOTH\n" + s.fragmentShader; if (kind === "world" || kind === "prop") s.fragmentShader = `#define ${o.cloth ? "SPM_THIN" : "SPM_RIM"}\n${s.fragmentShader}`;
  };
  mat.customProgramCacheKey = () => JSON.stringify([kind, !!o.grime, !!o.cloth, !!o.leaf, !!o.laid, !!o.objectDetail, o.extraFragment ?? "", ...(o.decal ? ["decal"] : []), ...(o.gives ? [o.gives] : [])]);
  if (kind === "world" || kind === "prop") flourished(mat); if (kind === "actor") liftPeople(mat);
  return mat;
}

const bands = new WeakMap<THREE.Material, { kind: LitKind; o: LitOpts; uBand: { value: THREE.Vector4 }; uBandTint: { value: THREE.Color }; /** how white, and how many metres fatter */ uFlare: { value: THREE.Vector2 } }>(), mine = new WeakMap<THREE.Mesh, THREE.Material>();
/** Makes a material for bodies draw a whole crowd of them in one go: `seat` says whose bones each copy hangs on, in a texture that has everybody's, and its colours and its flash come with it too. */
export function crowded<T extends THREE.Material>(m: T, bones: number, paint: { cloth: boolean; glow: boolean }): T {
  const base = m.onBeforeCompile, key = m.customProgramCacheKey(), body = bands.has(m);
  m.onBeforeCompile = (s, r) => {
    base.call(m, s, r); if (!s.vertexShader.includes("#include <skinning_pars_vertex>")) throw new Error("no bones to draw a crowd with");
    s.vertexShader = `attribute float seat; ${body ? "attribute vec2 crowdFlare; varying vec2 vFlare;" : ""} ${paint.cloth ? "attribute vec3 crowdCloth; varying vec3 vCloth;" : ""} ${paint.glow ? "attribute vec3 crowdGlow; varying vec3 vGlow;" : ""}\n${s.vertexShader}`.replace("uniform vec2 uFlare;", "#define uFlare crowdFlare").replace("#include <skinning_pars_vertex>", THREE.ShaderChunk.skinning_pars_vertex.replace("int( i ) * 4", `int( i + seat * ${bones}.0 ) * 4`))
      .replace("#include <begin_vertex>", `#include <begin_vertex>\n ${body ? "vFlare = crowdFlare;" : ""} ${paint.cloth ? "vCloth = crowdCloth;" : ""} ${paint.glow ? "vGlow = crowdGlow;" : ""}`);
    if (body) s.fragmentShader = s.fragmentShader.replace("uniform vec2 uFlare;", "varying vec2 vFlare;\n#define uFlare vFlare"); if (paint.cloth) s.fragmentShader = s.fragmentShader.replace("uniform vec3 diffuse;", "varying vec3 vCloth;\n#define diffuse vCloth"); if (paint.glow) s.fragmentShader = s.fragmentShader.replace("uniform vec3 emissive;", "varying vec3 vGlow;\n#define emissive vGlow");
  };
  m.customProgramCacheKey = () => `crowd${bones}${+paint.cloth}${+paint.glow}${key}`; return m;
}
/** Turns a whole body white for a hit, and a little fatter, so it reads from a long way off. What's in its hands is painted like everybody else's and stays as it is. */
export function flare(root: THREE.Object3D, white: number, swell: number) { const f = root.userData.flare as THREE.Vector2 | undefined; if (f) f.set(white, swell); for (const o of root.children) { const b = bands.get((o as THREE.Mesh).material as THREE.Material); if (b) b.uFlare.value.set(white, swell); } }
/** Turns part of a body into shadow, from `lo` to `hi`, or gives all of it back. Two people can carry the same gun in the same paint, so whoever is fading gets a material of their own first. */
export function band(root: THREE.Object3D, at: { lo: number; hi: number; feet: number; tint: THREE.Color } | null) {
  root.traverse((o) => {
    const m = o as THREE.Mesh; if (!m.isMesh) return; let b = bands.get(m.material as THREE.Material); if (!b) return;
    if (at && !(m as THREE.SkinnedMesh).isSkinnedMesh && mine.get(m) !== m.material) { const own = lit((m.material as THREE.MeshStandardMaterial).clone(), b.kind, b.o); mine.set(m, own); m.material = own; b = bands.get(own)!; }
    if (at) { b.uBand.value.set(at.lo, at.hi, at.feet, 1); b.uBandTint.value.copy(at.tint); } else b.uBand.value.w = 0;
  });
}

/** Two orthographic sun maps: the whole level once, then a small one for things that move. */
export class SunShadows {
  private cam = new THREE.OrthographicCamera();
  private dynCam = new THREE.OrthographicCamera();
  private staticRT: THREE.WebGLRenderTarget;
  private dynRT: THREE.WebGLRenderTarget;
  private depth = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
  private level: [THREE.Scene, THREE.Box3] | null = null;
  /** @param old the maps these take over from, which are thrown away. The level is drawn again at once, since until it is WebGL turns down everything that asks for its shadow */
  constructor(private r: THREE.WebGLRenderer, staticSize: number, old?: SunShadows, private dynSize = 2048) {
    this.staticRT = this.target(staticSize);
    this.dynRT = this.target(dynSize);
    shared.uShStatic.value = this.staticRT.depthTexture;
    shared.uShDyn.value = this.dynRT.depthTexture;
    shared.uShTexel.value.set(1 / staticSize, 1 / dynSize);
    if (old) { if (old.level) this.renderStatic(...old.level); for (const rt of [old.staticRT, old.dynRT]) { rt.depthTexture?.dispose(); rt.dispose(); } }
  }
  private target(n: number) {
    const rt = new THREE.WebGLRenderTarget(n, n, { depthBuffer: true, generateMipmaps: false });
    const d = new THREE.DepthTexture(n, n, THREE.UnsignedIntType);
    d.compareFunction = THREE.LessEqualCompare;
    d.minFilter = d.magFilter = THREE.LinearFilter;
    rt.depthTexture = d;
    return rt;
  }
  private aim(cam: THREE.OrthographicCamera, center: THREE.Vector3, half: number, depth: number, size: number, out: number[]) {
    const dir = shared.uSunDir.value;
    cam.left = cam.bottom = -half; cam.right = cam.top = half; cam.near = 0; cam.far = depth * 2;
    cam.up.set(0, 1, 0);
    cam.position.copy(center).addScaledVector(dir, depth);
    cam.lookAt(center);
    cam.updateMatrixWorld();
    // snap to texels so moving shadows do not shimmer
    const texel = (half * 2) / size, inv = cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    const o = new THREE.Vector3().applyMatrix4(inv);
    const dx = o.x - Math.round(o.x / texel) * texel, dy = o.y - Math.round(o.y / texel) * texel;
    cam.position.add(new THREE.Vector3(dx, dy, 0).transformDirection(cam.matrixWorld).multiplyScalar(Math.hypot(dx, dy)));
    cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse).toArray(out);
  }
  private draw(scene: THREE.Scene, cam: THREE.Camera, rt: THREE.WebGLRenderTarget, layer: number) {
    const bg = scene.background, env = scene.environment, prev = this.r.getRenderTarget();
    scene.background = null; scene.environment = null; scene.overrideMaterial = this.depth;
    cam.layers.set(layer);
    this.r.setRenderTarget(rt);
    this.r.clear(true, true, false);
    this.r.render(scene, cam);
    this.r.setRenderTarget(prev);
    scene.overrideMaterial = null; scene.background = bg; scene.environment = env;
  }
  renderStatic(scene: THREE.Scene, bounds: THREE.Box3) {
    this.level = [scene, bounds];
    const c = bounds.getCenter(new THREE.Vector3()), half = bounds.getSize(new THREE.Vector3()).length() / 2 * 0.86;
    this.aim(this.cam, c, half, Math.max(120, half * 1.3), this.staticRT.width, shared.uShStaticM.value);
    this.draw(scene, this.cam, this.staticRT, LAYER.staticShadow);
  }
  renderDynamic(scene: THREE.Scene, focus: THREE.Vector3) {
    this.aim(this.dynCam, focus, 34, 60, this.dynSize, shared.uShDynM.value);
    this.draw(scene, this.dynCam, this.dynRT, LAYER.dynShadow);
  }
}

export const LAYER = { main: 0, staticShadow: 1, dynShadow: 2 } as const;
/** For a light: every layer. If the shadow passes couldn't see one, three would count the lights again between them and the picture, and look up the shader of everything on the map twice over, every frame. */
export const everywhere = () => { const l = new THREE.Layers(); l.enableAll(); return l; };
