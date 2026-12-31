import * as THREE from "three";
import { RIPPLE, TAIL } from "../game/bells";
import type { MapDef } from "../world/kit";
import { lit } from "./lighting";
import type { Shore } from "./shore";

/** Which of the two a map's `water` is: a still sheet you can see into, or open sea. */
export const isRough = (def: Pick<MapDef, "water">) => def.water === "rough";

/** Swell as a sum of travelling waves: direction, length in metres, height in metres. */
const SWELL = [[0.34, 0.94, 61, 1.25], [-0.32, 0.95, 37, 0.7], [0.8, 0.6, 22, 0.36], [-0.62, 0.78, 12.5, 0.2], [0.98, 0.2, 7.3, 0.1]] as const;
const waves = SWELL.map(([x, z, len, h]) => {
  const l = Math.hypot(x, z), k = (2 * Math.PI) / len, f = (n: number) => n.toFixed(5);
  return `swell( vec2( ${f(x / l)}, ${f(z / l)} ), ${f(k)}, ${f(h)}, ${f(Math.sqrt(9.81 * k))}, p, o, n );`;
}).join("\n");

const WAVES = /* glsl */ `
const float uSea = 1.0; uniform float uTime;
/* o gathers the displacement, n the slope. Crests are pulled together so they peak like real swell */
void swell( vec2 d, float k, float h, float w, vec2 p, inout vec3 o, inout vec3 n ) {
  float a = k * dot( d, p ) - w * uTime, s = sin( a ), c = cos( a );
  o += vec3( -d.x * s * h * 0.8, c * h, -d.y * s * h * 0.8 );
  n += vec3( d.x * k * h * s, -k * h * c * 0.8, d.y * k * h * s );
}
void sea( vec2 p, out vec3 o, out vec3 n ) { o = vec3( 0.0 ); n = vec3( 0.0, 1.0, 0.0 ); ${waves} o *= uSea; n = normalize( mix( vec3( 0.0, 1.0, 0.0 ), n, uSea ) ); }`;

/** Open sea: swell, breaking crests and foam. A polygon's tint carries foam: white for none, down to no red at all for a broken wake. */
export function seaMaterial(tint: number, rough: number, ripples: THREE.Texture) {
  const m = new THREE.MeshStandardMaterial({ color: tint, roughness: rough, metalness: 0, vertexColors: true });
  lit(m, "world");
  const base = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    base.call(m, s, r);
    Object.assign(s.uniforms, { uRipple: { value: ripples } });
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>\n${WAVES}\nvarying vec2 vRest; varying float vCrest;`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        vRest = position.xz; vec3 seaO, seaN; sea( position.xz, seaO, seaN ); transformed += seaO; vCrest = seaO.y;`);
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\n${WAVES}\nvarying vec2 vRest; varying float vCrest; uniform sampler2D uRipple;
        vec2 ripple( vec2 p ) { return texture2D( uRipple, p ).xy * 2.0 - 1.0; }`)
      .replace("#include <color_fragment>", `
        float wDist = length( vViewPosition ), wFar = smoothstep( 20.0, 160.0, wDist );
        vec3 wV = normalize( spmToWorld( vViewPosition ) );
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
        normal = normalize( spmToEye( wN ) );
        vec3 wEye = normalize( vViewPosition ); normal = normalize( normal + wEye * 0.3 * smoothstep( 0.2, -0.1, dot( normal, wEye ) ) );`)
      .replace("#include <opaque_fragment>", `
        #ifdef USE_ENVMAP
          /* at sea the horizon is only weather */
          outgoingLight = mix( outgoingLight, getIBLRadiance( -geometryViewDir, -geometryViewDir, 0.3 ) * 1.6, uSea * ( 1.0 - exp( -pow( wDist / 230.0, 2.0 ) ) ) );
        #endif
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => `sea${key}`;
  return m;
}

const still = {
  uShore: { value: null as THREE.Texture | null }, uShoreMin: { value: new THREE.Vector2() }, uShoreSize: { value: new THREE.Vector2(1, 1) }, uTide: { value: -1e4 },
  uSeen: { value: null as THREE.Texture | null }, uSeenDepth: { value: null as THREE.Texture | null }, uSeenFrom: { value: new THREE.Matrix4() }, uSeenLens: { value: new THREE.Vector2() }, /** steps a reflection may take. 0 has only the sky in it */ uSteps: { value: 0 },
  /** sets of rings on their way over it: where each began, how far out it has got and how strong it is */ uRings: { value: new Float32Array(RIPPLE.most * 4) }, uRinging: { value: 0 },
};
const TIDE = /* glsl */ `float tideNow() { return sin( uTime * 0.62 ) * 0.02 + sin( uTime * 0.27 + 1.3 ) * 0.014; }`;

/** What was on the screen a moment ago and where it was seen from, for anything else that bends what is behind it. */
export const seen = { uSeen: still.uSeen, uSeenFrom: still.uSeenFrom };
/** Hands the water its map: what lies under it and where it ends. */
/** @param group the map it's the shore of, whose water is the only one that rings from now on */
export function setShore(shore: Shore | null, group: THREE.Group) {
  waters = waters.filter(([flat]) => flat.parent === group);
  still.uShore.value?.dispose(); still.uShore.value = shore?.map ?? null; still.uTide.value = shore?.tide ?? -1e4;
  if (shore) { still.uShoreMin.value.copy(shore.min); still.uShoreSize.value.copy(shore.size); }
}
/** What was on the screen a moment ago, for the water to mirror. It costs nothing to keep, since it's the last frame before the next is drawn over it. */
export function setSeen(cam: THREE.PerspectiveCamera, frame: THREE.WebGLRenderTarget, steps: number) {
  still.uSeen.value = frame.texture; still.uSeenDepth.value = frame.depthTexture; still.uSteps.value = steps;
  still.uSeenFrom.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); still.uSeenLens.value.set(cam.projectionMatrix.elements[10]!, cam.projectionMatrix.elements[14]!);
}

/** What water with rings on it has in its shader that flat water hasn't: what they do to it, and how they show. */
const RUNG = /* glsl */ `
        uniform vec4 uRings[ ${RIPPLE.most} ]; uniform int uRinging;
        /* the rings from a bell: which way they tilt the water, and how high they lift it, from -1 to 1 */
        vec3 rung( vec2 p, float px ) {
          vec3 all = vec3( 0.0 );
          for ( int i = 0; i < uRinging; i++ ) { vec4 g = uRings[ i ]; vec2 o = p - g.xy; float r = length( o ), s = g.z - r; if ( s < 0.0 || s > ${TAIL.toFixed(1)} ) continue; float e = g.w * smoothstep( 0.0, 0.7, s ) * exp( s * -0.2 ) * smoothstep( ${TAIL.toFixed(1)}, ${(TAIL * 0.7).toFixed(1)}, s ); float h = sin( s * 3.6 ); /* a crest is narrower than the trough between two */ all += vec3( o / max( r, 0.01 ) * cos( s * 3.6 ), h > 0.0 ? h * h * h : h ) * e; }
          return all * ( 1.0 - smoothstep( 0.4, 1.1, px ) );
        }`;
const SHOWN = /* glsl */ `
        /* a ring shows from the roofs too, where water hardly mirrors anything: its crest catches the sky and its trough lies in its own shade */
        { float up = max( wRung.z, 0.0 ), down = min( 0.6, max( - wRung.z, 0.0 ) * 0.9 ); up = min( 0.85, up * mix( smoothstep( 0.3, 0.62, wLace ) * 0.9, 1.0, wFine * 0.7 ) ); outgoingLight = mix( outgoingLight * ( 1.0 - down ), max( white, over * 0.8 ), up ); diffuseColor.a = mix( mix( diffuseColor.a, 1.0, down ), 1.0, up ); }`;
/** Each piece of water a bell can ring over, as it's drawn while it's flat and while there are rings on it. */
let waters: [flat: THREE.Mesh, rung: THREE.Mesh][] = [];
/** A second drawing of some water, for while there are rings on it. It's hidden until then, so flat water costs what it did, and it's built with everything else before a match. */
export function rings(flat: THREE.Mesh, material: THREE.Material) { const m = new THREE.Mesh(flat.geometry, material); m.name = `${flat.name} with rings`; m.renderOrder = flat.renderOrder; m.matrixAutoUpdate = m.frustumCulled = m.visible = false; waters.push([flat, m]); return m; }
/** Shows these rings on the water, and no others. */
export function ripple(all: readonly { x: number; z: number; out: number; strong: number }[]) {
  still.uRinging.value = all.length; all.forEach(({ x, z, out, strong }, i) => still.uRings.value.set([x, z, out, strong], i * 4)); for (const [flat, rung] of waters) { rung.visible = all.length > 0; flat.visible = !rung.visible; }
}

/**
 * Still water: clear at the edge and darker the deeper it gets, with the sky and whatever stands round it on top.
 * The surface tint is the colour of the shallows and a polygon's tint multiplies it. The less green that has, the murkier the water.
 * `clear` is about how far down you can see, in metres.
 */
export function waterMaterial(tint: number, rough: number, clear: number, ripples: THREE.Texture, /** for while there are rings on it */ rung = false) {
  // what comes out is light already: what shines off it, plus what it adds to the bottom you see through it
  const m = new THREE.MeshStandardMaterial({ color: tint, roughness: rough, metalness: 0, vertexColors: true, transparent: true, premultipliedAlpha: true });
  lit(m, "world");
  const base = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    base.call(m, s, r);
    Object.assign(s.uniforms, still, { uRipple: { value: ripples }, uClear: { value: clear } });
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>\nuniform float uTime; ${TIDE} attribute vec3 still; varying vec3 vStill;`)
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvStill = still; transformed.y += tideNow() * still.y;");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>
        uniform float uTime; ${TIDE} varying vec3 vStill; uniform sampler2D uRipple; uniform float uClear;
        uniform highp sampler2D uShore; uniform vec2 uShoreMin; uniform vec2 uShoreSize;
        uniform highp sampler2D uSeen; uniform highp sampler2D uSeenDepth; uniform mat4 uSeenFrom; uniform vec2 uSeenLens; uniform int uSteps;
        vec2 ripple( vec2 p, float soft ) { return texture2D( uRipple, p, soft ).xy * 2.0 - 1.0; }${rung ? RUNG : ""}
        float seenAway( float d ) { return uSeenLens.y / ( d * 2.0 - 1.0 + uSeenLens.x ); }
        /* what stands in the way of a reflection, and how sure we are of it: a walk across the last picture, in strides that grow */
        vec4 mirrored( vec3 p, vec3 way ) {
          vec4 a = uSeenFrom * vec4( p, 1.0 ), b = uSeenFrom * vec4( way, 0.0 ); float t = 0.0, was = 0.0, stride = 0.12 + a.w * 0.012; vec2 lost = vec2( -1.0 );
          for ( int i = 0; i < uSteps; i++ ) {
            was = t; t += stride; stride *= 1.42; vec4 q = a + b * t; if ( q.w < 0.05 ) break; vec2 uv = q.xy / q.w * 0.5 + 0.5; if ( uv.x < 0.0 || uv.x > 1.0 || uv.y > 1.0 || uv.y < 0.0 ) break;
            float d = textureLod( uSeenDepth, uv, 0.0 ).x, far = seenAway( d ); if ( d < 0.1 ) continue; if ( q.w < far ) { lost.x = -1.0; continue; } vec2 here = uv;
            float lo = was, hi = t; for ( int j = 0; j < 5; j++ ) { float mid = ( lo + hi ) * 0.5; q = a + b * mid; uv = q.xy / q.w * 0.5 + 0.5; d = textureLod( uSeenDepth, uv, 0.0 ).x; far = seenAway( d ); if ( q.w < far ) lo = mid; else hi = mid; }
            if ( d < 0.1 || abs( q.w - far ) > 0.4 + far * 0.02 ) { lost = here; continue; }
            vec2 rim = smoothstep( vec2( 0.0 ), vec2( 0.09 ), min( uv, 1.0 - uv ) ); return vec4( min( textureLod( uSeen, uv, 0.0 ).rgb, vec3( 6.0 ) ), rim.x * rim.y );
          }
          /* it went in behind something and never came out, so what it would have met is most likely more of the same */
          if ( lost.x >= 0.0 ) return vec4( min( textureLod( uSeen, lost, 0.0 ).rgb, vec3( 6.0 ) ), smoothstep( 0.0, 0.09, min( lost.x, 1.0 - lost.x ) ) );
          return vec4( 0.0 );
        }`)
      .replace("#include <color_fragment>", `
        vec3 wV = normalize( spmToWorld( vViewPosition ) ); vec2 wP = vSpmPos.xz;
        float wAway = length( vViewPosition ), wPx = max( length( dFdx( wP ) ), length( dFdy( wP ) ) );
        float wTide = tideNow() * vStill.y, wOpen = smoothstep( 0.55, 0.9, vStill.z ), wFilm = step( 1.5, vStill.x );
        /* metres deep, and metres to the edge. Anything the map doesn't cover is a basin of its own */
        vec2 wAt = texture2D( uShore, ( wP - uShoreMin ) / uShoreSize ).xy; if ( vStill.x < 0.5 ) wAt = vec2( 0.55, 2.0 );
        float wDeep = max( 0.0, wAt.x + wTide ), wEdge = max( 0.0, wAt.y );
        /* a puddle can be thinner than the map can measure, and it is still wet */ if ( wFilm > 0.5 ) wDeep = max( wDeep, 0.03 * smoothstep( 0.0, 0.1, wEdge ) );
        /* wind: long gusts leave some of it ruffled and some of it like glass */
        float wGust = spmNoise( vec3( wP * vec2( 0.035, 0.09 ) + uTime * vec2( 0.05, 0.09 ), uTime * 0.04 ) ) * 0.65 + spmNoise( vec3( wP * 0.21 - uTime * 0.11, 3.0 ) ) * 0.35;
        float wWind = vStill.z * mix( 0.45, 1.35, smoothstep( 0.3, 0.72, wGust ) ) * mix( 1.0, 0.35, wFilm ) * smoothstep( 0.0, 0.25, wDeep + 0.05 );
        vec2 wDrift = vec2( 0.31, 0.95 ) * uTime; vec3 wAmp = vec3( 0.13, 0.2, 0.22 ) * wWind, wLost = smoothstep( vec3( 0.25, 0.06, 0.02 ), vec3( 4.0, 0.9, 0.32 ), vec3( wPx ) );
        vec2 wR = ( ripple( wP * 0.083 + wDrift * 0.012, 0.0 ) + ripple( wP.yx * 0.119 - wDrift * 0.014, 0.0 ) ) * wAmp.x * ( 1.0 - wLost.x ), wSmall = vec2( 0.0 );
        if ( wLost.y < 1.0 ) wR += ( ripple( wP * 0.37 + wDrift.yx * 0.031, 1.7 ) + ripple( wP.yx * 0.53 - wDrift * 0.037, 1.7 ) ) * wAmp.y * ( 1.0 - wLost.y );
        if ( wLost.z < 1.0 ) { wSmall = ripple( wP * 1.13 + wDrift * 0.11, 0.0 ) + ripple( wP.yx * 1.71 - wDrift.yx * 0.13, 0.0 ); }${rung ? "\n        vec3 wRung = rung( wP, wPx ); wR += wRung.xy * 0.42;" : ""}
        /* the smallest ripples only break up the sky. In the mirror of a wall they'd be specks */
        vec3 wCalm = normalize( vec3( wR.x, 1.0, wR.y ) ); wR += wSmall * wAmp.z * ( 1.0 - wLost.z );
        vec3 wN = normalize( vec3( wR.x, 1.0, wR.y ) );
        /* the ripples too small to draw still scatter the light, so they turn into roughness */
        float wBlur = 0.18 * dot( wAmp * wAmp, wLost * ( 2.0 - wLost ) );
        /* how much is left of the light that goes down to the bottom and back */
        float wDown = clamp( wV.y, 0.0, 1.0 ), wPath = wDeep / sqrt( 1.0 - ( 1.0 - wDown * wDown ) * 0.56 ), wSee = uClear * mix( 0.12, 1.0, vColor.g );
        /* a hand's depth already has some colour to it, and yet the bottom shows for a good way after that */
        float wThrough = 0.5 * exp( -wPath / ( 0.32 * wSee ) ) + 0.5 * exp( -wPath / ( 1.7 * wSee ) );
        vec3 wShallow = diffuseColor.rgb * vColor.rgb * mix( 0.3, 0.88, vColor.g ), wAbyss = wShallow * vec3( 0.12, 0.3, 0.46 );
        diffuseColor.rgb = mix( wShallow, wAbyss, 1.0 - exp( -wDeep * 0.55 ) ) * mix( 0.8, 1.14, smoothstep( 0.32, 0.7, wGust ) );
        /* a line of foam that comes and goes where the water meets anything, and white threads where it runs down something */
        float wFine = smoothstep( 0.04, 0.2, wPx ), wLace = spmNoise( vec3( wP * 1.7 + wR, uTime * 0.23 ) ) * 0.36 + mix( 0.32, spmNoise( vec3( wP * 6.1 - wR * 2.0, uTime * 0.37 ) ) * 0.36 + spmNoise( vec3( wP * 17.0, uTime * 0.6 ) ) * 0.28, 1.0 - wFine );
        float wLap = 0.5 + 0.5 * sin( uTime * 0.62 + spmNoise( vec3( wP * 0.23, 1.0 ) ) * 9.0 ), wIn = wEdge + ( wLace - 0.5 ) * 0.5;
        float wLine = smoothstep( 0.16 + wPx * 0.7, 0.0, wIn ) * 0.75 + smoothstep( 0.24 + wPx, 0.02, abs( wIn - 0.35 - wLap * 0.55 ) ) * smoothstep( 0.45, 0.62, wLace ) * ( 0.85 - wLap * 0.6 );
        float wFoam = clamp( wLine * wOpen * mix( 0.16, 1.0, vStill.y ) * ( 1.0 - wFilm ) * min( 1.0, 0.35 / wPx ), 0.0, 1.0 );
        bool wFalls = vSpmN.y > 0.02 && vSpmN.y < 0.985; if ( wFalls ) wFoam = 0.28 + 0.7 * smoothstep( 0.36, 0.66, spmNoise( vec3( vSpmPos.x * 7.0, vSpmPos.y * 0.9 + uTime * 2.6, vSpmPos.z * 7.0 ) ) * 0.6 + spmNoise( vec3( vSpmPos.x * 17.0, vSpmPos.y * 2.3 + uTime * 4.2, vSpmPos.z * 17.0 ) ) * 0.4 );`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
        roughnessFactor = pow( pow( roughnessFactor, 4.0 ) + 2.0 * wBlur, 0.25 );`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        normal = normalize( spmToEye( wN ) );
        /* a ripple that faces away from you is hidden behind the one before it */
        vec3 wEye = normalize( vViewPosition ); normal = normalize( normal + wEye * max( 0.0, 0.04 - dot( normal, wEye ) ) );`)
      /* the light over the water, and not the dark the bake found under it */
      .replace("vSpmPos + spmGeoN * 0.42", "vSpmPos + ( spmGeoN.y < 0.9 ? spmGeoN * 0.42 : vec3( 0.0, 1.3, 0.0 ) )").replace("vSpmPos + spmGeoN * 0.5", "vSpmPos + ( spmGeoN.y < 0.9 ? spmGeoN * 0.5 : vec3( 0.0, 1.6, 0.0 ) )")
      .replace("#include <opaque_fragment>", `{
        /* far off you only see the sides of ripples that lean your way */ float lean = sqrt( 2.0 * wBlur ), face = min( 1.0, clamp( dot( normal, wEye ), 0.0, 1.0 ) + lean ), shine = 0.02 + 0.98 * pow( 1.0 - face, 5.0 ); shine *= smoothstep( 0.0, 0.03, wDeep );
        vec3 way = reflect( -wV, normalize( spmToWorld( normal ) ) ); way.y = abs( way.y ) + lean; way = normalize( way );
        /* the sky, or the light off the walls where there's no sky to be had */
        vec3 up = normalize( spmToEye( way ) ), sky = getIBLRadiance( up, up, roughnessFactor ), walls = spmGi( vSpmPos + vec3( 0.0, 1.0, 0.0 ) + way * 2.5, way ) * 0.32, over = mix( walls, sky, clamp( spmOpen * 1.4 - 0.15, 0.0, 1.0 ) );
        if ( uSteps > 0 && shine > 0.03 ) { vec3 off = reflect( -wV, wCalm ); /* never down into the water itself */ off.y = max( abs( off.y ), 0.02 ); vec4 hit = mirrored( vSpmPos, off ); over = mix( over, hit.rgb, hit.a ); }
        vec3 body = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse, glint = min( reflectedLight.directSpecular * smoothstep( 0.0, 0.05, wDeep ), vec3( 24.0 ) );
        float lets = wThrough * ( 1.0 - mix( 0.1, 0.4, wFilm ) * smoothstep( 0.0, 0.03, wDeep ) );
        vec3 paper = 1.0 / max( diffuseColor.rgb, vec3( 1e-3 ) );
        /* the net of light that ripples throw on a bottom you can see */
        if ( uSteps > 0 && wPx < 0.16 && wThrough > 0.06 && wDeep > 0.02 ) {
          vec2 q = wP - wV.xz * ( wDeep / max( wDown, 0.3 ) ) * 0.7 + wR * 0.35; float net = 1.0 - abs( spmNoise( vec3( q * 1.9, uTime * 0.55 ) ) - spmNoise( vec3( q.yx * 2.3 + 9.0, uTime * 0.47 ) ) ) * 3.6;
          body += reflectedLight.directDiffuse * paper * vec3( 0.1, 0.16, 0.14 ) * ( pow( max( net, 0.0 ), 3.0 ) - 0.2 ) * lets * smoothstep( 0.02, 0.3, wDeep ) * smoothstep( 0.16, 0.05, wPx ) / max( 1.0 - wThrough, 0.05 ) * vStill.z * uClear;
        }
        outgoingLight = max( vec3( 0.0 ), body * ( 1.0 - wThrough ) * ( 1.0 - shine ) ) + over * shine + glint;
        diffuseColor.a = 1.0 - lets * ( 1.0 - shine );
        vec3 white = ( reflectedLight.directDiffuse + reflectedLight.indirectDiffuse ) * paper * 0.62; /* broken water catches the sky even with its back to a rock */ if ( wFalls ) white = max( white, getIBLRadiance( up, up, 1.0 ) * 0.5 );
        outgoingLight = mix( outgoingLight, white, wFoam * 0.85 ); diffuseColor.a = mix( diffuseColor.a, 1.0, wFoam * 0.85 );${rung ? SHOWN : ""}
        }
        #include <opaque_fragment>`)
      .replace("#include <premultiplied_alpha_fragment>", "");
  };
  m.customProgramCacheKey = () => `water${rung ? "rung" : ""}${key}`;
  return m;
}

/** Sand by the water is dark and shiny where the last wave left it, and dries out as it climbs. */
export function damp(m: THREE.MeshStandardMaterial) {
  const base = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    base.call(m, s, r); Object.assign(s.uniforms, { uTide: still.uTide });
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nuniform float uTide; uniform float uTime; ${TIDE}`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        float dpUp = vSpmPos.y - uTide, dpSoak = 0.0, dpShine = 0.0;
        if ( dpUp < 0.7 ) {
          float ragged = ( spmNoise( vSpmPos * vec3( 0.35, 0.0, 0.35 ) ) - 0.5 ) * 0.22 + ( spmNoise( vSpmPos * vec3( 1.9, 0.0, 1.9 ) ) - 0.5 ) * 0.07;
          dpSoak = smoothstep( 0.42, 0.06, dpUp + ragged ); dpShine = smoothstep( 0.13, 0.02, dpUp - tideNow() * 0.6 + ragged * 0.3 ) * step( 0.0, dpUp + 0.05 );
          diffuseColor.rgb *= mix( vec3( 1.0 ), mix( vec3( 0.78, 0.76, 0.72 ), vec3( 0.44, 0.39, 0.34 ), smoothstep( -0.22, 0.0, dpUp ) ), dpSoak ) * mix( 1.0, 0.82, dpShine );
        }`)
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix( min( roughnessFactor, 1.0 ), 0.4, dpShine );");
  };
  m.customProgramCacheKey = () => `damp${key}`; return m;
}
