import * as THREE from "three";
import { lit, shared } from "./lighting";
import { shootable } from "./shot";

/** 1 for people who ask their computer for less movement: nothing flickers and the moths stay away. */
const uCalm = { value: 0 };
let asked = false;
/** Whether they do. */
export const calm = () => uCalm.value > 0;
function listen() {
  if (asked || typeof matchMedia === "undefined") return; asked = true;
  const q = matchMedia("(prefers-reduced-motion: reduce)"), set = () => { uCalm.value = q.matches ? 1 : 0; }; set(); q.addEventListener("change", set);
}

/** A lamp on its way out. It hums, and every so often it stutters. Never more than about two dips a second, and only what you see of the lamp: the light on the ground is baked. */
const BUZZ = /* glsl */ `
float lampBuzz( float seed ) {
  if ( seed < 0.86 || uCalm > 0.5 ) return 1.0;
  float t = uTime + seed * 311.0, fit = smoothstep( 0.62, 0.7, spmNoise( vec3( t * 0.4, seed * 57.0, 1.0 ) ) ), dip = smoothstep( 0.42, 0.56, spmNoise( vec3( t * 4.0, seed * 91.0, 5.0 ) ) );
  return mix( 0.93 + 0.07 * spmNoise( vec3( t * 5.0, 3.0, seed ) ), mix( 0.02, 1.0, dip ), fit );
}`;

/**
 * The cover of a lamp and whatever is behind it, which moves against the cover as you walk by. `src/world/parts/lamps.ts` draws it.
 * Its corners carry numbers in place of a texture and a colour. `uv` is metres from the middle of the cover, with the long way and the way up along v.
 * `color` is half its width, half its length, and what it is: a whole number, below, and a fraction that's different for every lamp.
 * 0 and 1 are a street light, off and on. 2 and 3 are the pane of a lantern, off and on. 4 and 5 are a cover over tubes, warm and cool. 6 is a round glass with a bulb in it, and its width is its radius.
 */
export function lensMaterial() {
  listen();
  const m = new THREE.MeshStandardMaterial({ roughness: 0.14, metalness: 0, vertexColors: true });
  lit(m, "world", { cloth: true, uniforms: { uCalm } });
  const base = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    base.call(m, s, r);
    shootable(s); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vLens;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvLens = uv;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <lights_pars_begin>", `#include <lights_pars_begin>\n${BUZZ}`)
      .replace("#include <common>", "#include <common>\nvarying vec2 vLens; uniform float uTime; uniform float uCalm;")
      .replace("#include <color_fragment>", `
        vec2 lq = vLens, lh = vColor.rg; float lKind = floor( vColor.b ), lSeed = fract( vColor.b );
        bool lStreet = lKind < 1.5, lPane = lKind > 1.5 && lKind < 3.5, lTubes = lKind > 3.5 && lKind < 5.5, lRound = lKind > 5.5, lOn = lKind != 0.0 && lKind != 2.0;
        /* which way the cover runs, as the eye sees it */
        vec3 lN = normalize( vNormal ), lPx = dFdx( - vViewPosition ), lPy = dFdy( - vViewPosition ), lA = cross( lPy, lN ), lB = cross( lN, lPx ); vec2 lUx = dFdx( lq ), lUy = dFdy( lq );
        vec3 lT = normalize( lA * lUx.x + lB * lUy.x + 1e-9 ), lW = normalize( lA * lUx.y + lB * lUy.y + 1e-9 ), lV = normalize( vViewPosition ), lSee = vec3( dot( lV, lT ), dot( lV, lW ), max( dot( lV, lN ), 0.05 ) );
        float lDot = max( length( lUx ), length( lUy ) ), lNear = smoothstep( 0.004, 0.0012, lDot );
        /* moulded ribs across a street light, little pyramids over tubes, and old window glass that was never flat */
        vec2 lBump = vec2( 0.0 );
        if ( lStreet ) lBump.y = cos( lq.y * 370.0 ) * 0.55 * smoothstep( 0.009, 0.003, lDot );
        else if ( lTubes ) lBump = cos( vec2( lq.x + lq.y, lq.x - lq.y ) * 420.0 ) * 0.34 * lNear;
        else lBump = ( vec2( spmNoise( vSpmPos * 21.0 ), spmNoise( vSpmPos * 21.0 + 9.0 ) ) - 0.5 ) * 0.3;
        vec3 lIn = refract( - lSee, normalize( vec3( - lBump, 1.0 ) ), 0.68 );
        float lDeep = lStreet ? 0.085 : lPane ? 0.12 : 0.03; vec2 lHit = lq + lIn.xy / max( - lIn.z, 0.3 ) * lDeep;
        vec3 lHue = lKind == 5.0 ? vec3( 0.62, 0.79, 1.0 ) : vec3( 1.0, 0.456, 0.141 ), lBack = vec3( 0.0 ), lGlow = vec3( 0.0 );
        float lCore = 0.0, lSoft = 0.0;
        if ( lStreet ) {
          vec2 e = abs( lHit ) / ( lh * 0.94 ); float bowl = 1.0 - smoothstep( 0.72, 1.12, max( e.x, e.y ) );
          if ( lSeed < 0.42 ) {
            /* rows of diodes on a white board */
            vec2 g = lHit / 0.042, c = fract( g ) - 0.5; float w = 0.06 + lDot / 0.042, dot1 = 1.0 - smoothstep( 0.2 - w * 0.5, 0.2 + w, length( c ) ), ring = smoothstep( 0.44, 0.3, length( c ) );
            lCore = mix( 0.16, dot1, smoothstep( 0.03, 0.012, lDot ) ) * bowl; lSoft = ( 0.35 + 0.65 * ring ) * bowl; lHue = vec3( 1.0, 0.62, 0.3 );
            lBack = mix( vec3( 0.07, 0.075, 0.08 ), mix( vec3( 0.5, 0.52, 0.52 ) * mix( 0.7, 1.0, ring ), vec3( 0.72, 0.5, 0.1 ), dot1 ), bowl );
          } else {
            /* a fat glass bulb lying in a hammered tin dish */
            float d = length( vec2( lHit.x, max( abs( lHit.y - 0.03 ) - 0.085, 0.0 ) ) ), dent = spmNoise( vec3( lHit * 46.0, lSeed * 40.0 ) );
            lCore = smoothstep( 0.034, 0.02, d ); lSoft = exp( - d * d * 170.0 ) * bowl;
            lBack = mix( vec3( 0.06, 0.06, 0.062 ), vec3( 0.5, 0.5, 0.48 ) * mix( 0.45, 1.15, dent ), bowl );
            lBack = mix( lBack, vec3( 0.74, 0.76, 0.74 ), lCore * 0.8 ) * ( 1.0 - 0.6 * smoothstep( 0.008, 0.0, abs( d - 0.036 ) ) );
            lBack = mix( lBack, vec3( 0.16, 0.12, 0.08 ), smoothstep( 0.008, 0.004, length( vec2( lHit.x, max( abs( lHit.y - 0.03 ) - 0.06, 0.0 ) ) ) ) * 0.7 );
          }
          lBack = lBack * 0.8 + 0.05;
        } else if ( lPane ) {
          vec2 far = lq + lIn.xy / max( - lIn.z, 0.3 ) * 0.24; float d = length( vec2( lHit.x, max( abs( lHit.y + 0.035 ) - 0.045, 0.0 ) ) ), post = smoothstep( 0.012, 0.007, abs( abs( far.x ) - 0.085 ) ), stem = smoothstep( 0.014, 0.01, abs( lHit.x ) ) * step( lHit.y, - 0.07 );
          lCore = smoothstep( 0.036, 0.022, d ); lSoft = exp( - d * d * 60.0 );
          lBack = mix( vec3( 0.13, 0.145, 0.15 ), vec3( 0.3, 0.32, 0.31 ), smoothstep( - lh.y, lh.y, lHit.y ) ); lBack = mix( lBack, vec3( 0.03 ), max( post, stem ) * 0.8 );
          lBack = mix( lBack, vec3( 0.62, 0.61, 0.56 ), lCore ) * ( 1.0 - 0.5 * smoothstep( 0.007, 0.0, abs( d - 0.036 ) ) );
        } else if ( lTubes ) {
          float two = step( 0.055, lh.x ), d = abs( abs( lHit.x ) - lh.x * 0.42 * two ), end = lh.y - abs( lHit.y );
          lCore = smoothstep( 0.02, 0.01, d ) * smoothstep( 0.03, 0.06, end ); lSoft = exp( - d * d * 900.0 ) * smoothstep( 0.0, 0.12 + lSeed * 0.12, end ); lBack = vec3( 0.55 );
        } else {
          /* round: how near the line of sight passes to the middle, and how high */
          float a = max( dot( lSee.xz, lSee.xz ), 0.05 ), x = lh.x * lSee.x / sqrt( a ), y = lq.y - lSee.y * lh.x * lSee.z / a, wire = abs( x - 0.012 * sin( y * 520.0 ) );
          lCore = smoothstep( 0.006 + lDot, 0.002, wire ) * smoothstep( 0.03, 0.022, abs( y ) ); lSoft = exp( - ( x * x + y * y ) * 420.0 ); lBack = vec3( 0.2, 0.19, 0.17 );
        }
        /* dirt gathers round the rim and at the low end, with last summer's flies in it */
        vec2 lEdge = abs( lq ) / lh; float lLow = smoothstep( 0.2, 0.95, - lq.y / lh.y ) * ( lTubes ? 0.25 : 1.0 ), lFilm = spmNoise( vSpmPos * 34.0 ) * 0.6 + spmNoise( vSpmPos * 9.0 ) * 0.4;
        float lDirt = lRound ? 0.12 * lFilm : clamp( 0.1 + ( 0.1 + 0.25 * lSeed ) * lFilm + 0.4 * smoothstep( 0.72, 1.0, max( lEdge.x, lEdge.y ) ) * ( 0.4 + lFilm ) + 0.5 * lLow * smoothstep( 0.35, 0.7, lFilm ), 0.0, 0.85 ), lFly = 0.0;
        if ( ! lRound && lNear > 0.0 ) {
          vec2 g = lq / 0.021, id = floor( g ); vec3 at = vec3( id, floor( lSeed * 512.0 ) ); float pick = spmHash( at + 0.37 );
          if ( pick < 0.02 + 0.42 * lLow ) {
            float a = spmHash( at + 4.7 ) * 6.283; vec2 c = fract( g ) - 0.5 - ( vec2( spmHash( at + 1.3 ), spmHash( at + 2.9 ) ) - 0.5 ) * 0.45; c = spmSpin( vec2( cos( a ), sin( a ) ), c );
            float body = smoothstep( 1.0, 0.7, length( c / vec2( 0.09, 0.21 ) ) ), wing = smoothstep( 1.0, 0.8, length( ( vec2( abs( c.x ) - 0.12, c.y + 0.06 ) ) / vec2( 0.1, 0.17 ) ) ) * 0.4; lFly = max( body, wing ) * lNear;
          }
        }
        float lGraze = pow( 1.0 - lSee.z, 3.0 ), lOld = fract( lSeed * 7.3 );
        vec3 lTint = lStreet ? mix( vec3( 0.93, 0.97, 0.96 ), vec3( 0.96, 0.86, 0.6 ), lOld * lOld ) : vec3( 0.95, 0.98, 0.96 );
        diffuseColor.rgb = mix( lBack * lTint + lGraze * 0.1, vec3( 0.2, 0.165, 0.12 ), lDirt ) * ( 1.0 - 0.9 * lFly );
        if ( lOn ) {
          vec3 hot = mix( lHue, vec3( 1.0, 0.93, 0.82 ), 0.55 );
          lGlow = lStreet || lPane ? lHue * ( 1.7 + 7.0 * lSoft + 3.5 * lGraze ) + hot * 26.0 * lCore : lTubes ? lHue * ( 2.6 + 5.0 * lSoft + 2.0 * lGraze ) + hot * 5.0 * lCore : lHue * ( 1.6 + 8.0 * lSoft + 3.0 * lGraze ) + hot * 30.0 * lCore;
          lGlow *= lTint * ( 1.0 + 0.45 * ( lBump.x + lBump.y ) ) * ( 1.0 - 0.6 * lDirt ) * ( 1.0 - 0.88 * lFly ) * lampBuzz( lSeed ) * shotLeft();
        }
        diffuseColor.rgb = shotGlass( diffuseColor.rgb );`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = clamp( roughness + 0.55 * lDirt + 0.6 * lFly, 0.05, 1.0 );")
      .replace("#include <normal_fragment_maps>", "normal = normalize( normal - ( lT * lBump.x + lW * lBump.y ) * 0.45 );")
      .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += lGlow;");
  };
  m.customProgramCacheKey = () => `lens${key}`;
  return m;
}

/**
 * What hangs in the air round a lit lamp after dark: a soft glow, and moths. By day neither is drawn.
 * Every corner of a card sits on the same spot, and `uv` says which corner it is. `color` is how big it is, 0 for a glow and 1 for a moth, and the lamp's own fraction plus a whole number for each moth.
 */
export function lampAirMaterial() {
  listen();
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true, uniforms: { uTime: shared.uTime, uOpenSky: shared.uOpenSky, uCalm },
    vertexShader: /* glsl */ `attribute vec4 shot; varying vec2 vQ; varying vec3 vC; uniform float uTime; uniform float uOpenSky; uniform float uCalm;
      void main() {
        vQ = uv; float dark = 1.0 - smoothstep( 0.45, 0.8, uOpenSky ), moth = color.g; vec3 p = position; float n = floor( color.b ), seed = fract( color.b );
        if ( dark <= 0.0 || moth * uCalm > 0.5 || shot.x >= 1.0 ) { gl_Position = vec4( 0.0, 0.0, 2.0, 1.0 ); return; }
        if ( moth > 0.5 ) {
          float a = seed * 40.0 + n * 2.4, t = uTime * ( 1.3 + 0.35 * sin( n * 5.1 ) ) * ( mod( n, 2.0 ) * 2.0 - 1.0 ), r = 0.2 + 0.13 * sin( t * 0.7 + a ) + 0.05 * sin( t * 5.3 + n );
          p += vec3( cos( t + a ) * r, - 0.1 + 0.16 * sin( t * 1.6 + a * 2.0 ) + 0.03 * sin( t * 9.0 ), sin( t + a ) * r );
        }
        vec4 v = modelViewMatrix * vec4( p, 1.0 ); float d = - v.z;
        float size = color.r * ( moth > 0.5 ? smoothstep( 26.0, 14.0, d ) : 1.0 ); vec2 q = uv * size; if ( moth > 0.5 ) q.x *= 0.35 + 0.65 * abs( sin( uTime * 23.0 + n * 9.0 ) );
        /* the glow stands a little nearer than the lamp, or the lamp would cut it in half */
        if ( moth < 0.5 ) v.xyz *= 1.0 - min( 0.3, d * 0.4 ) / max( d, 0.1 );
        v.xy += q; vC = vec3( dark * ( moth > 0.5 ? 1.0 : smoothstep( 0.7, 2.5, d ) ) * ( 1.0 - max( shot.x, 0.0 ) ), moth, seed ); gl_Position = projectionMatrix * v;
      }`,
    fragmentShader: /* glsl */ `varying vec2 vQ; varying vec3 vC; uniform float uTime; uniform float uCalm;
      float spmHash( vec3 p ) { p = fract( p * 0.3183099 + 0.1 ); p *= 17.0; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
      float spmNoise( vec3 x ) { vec3 i = floor( x ), f = fract( x ); f = f * f * ( 3.0 - 2.0 * f );
        return mix( mix( mix( spmHash( i ), spmHash( i + vec3( 1, 0, 0 ) ), f.x ), mix( spmHash( i + vec3( 0, 1, 0 ) ), spmHash( i + vec3( 1, 1, 0 ) ), f.x ), f.y ), mix( mix( spmHash( i + vec3( 0, 0, 1 ) ), spmHash( i + vec3( 1, 0, 1 ) ), f.x ), mix( spmHash( i + vec3( 0, 1, 1 ) ), spmHash( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }
      ${BUZZ}
      void main() {
        float r = length( vQ ), a; if ( vC.y > 0.5 ) a = smoothstep( 1.0, 0.55, length( vec2( abs( vQ.x ) - 0.45, vQ.y * 1.25 ) ) * 1.6 ) * 1.6;
        else { float s = max( 0.0, 1.0 - r ); a = ( s * s * s * 0.5 + s * 0.02 ) * lampBuzz( vC.z ); }
        gl_FragColor = vec4( vec3( 1.0, 0.56, 0.24 ) * a * vC.x, 1.0 );
      }`,
  });
}
