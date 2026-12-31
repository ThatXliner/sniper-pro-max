import * as THREE from "three";
import { ACROSS, CELL, LOW, REACH, SIDE, STEP, stack, survey, type Layers, type Room, type Solids } from "./nearness";
import type { Share } from "./nearness.worker";
import type { V3 } from "../world/parts/forms";

const blank = (n: number, f: THREE.PixelFormat) => { const t = new THREE.Data3DTexture(new Uint8Array(n), 1, 1, 1); t.format = f; t.needsUpdate = true; return t; };
const room = {
  uRmIndex: { value: blank(4, THREE.RGBAFormat) }, uRmBricks: { value: blank(2, THREE.RGFormat) }, uRmMin: { value: new THREE.Vector3() }, uRmAtlas: { value: new THREE.Vector3(1, 1, 1) },
  /** 1 adds the wider rings of dark, the shadows lamps throw and what shows in a polished floor. 0 has the dark close in, which comes free with knowing what's under a roof */
  uRmLevel: { value: 1 },
};
/** 0 or 1, from the graphics settings, which can change while a map is up. */
export const setRoomDetail = (level: number) => { room.uRmLevel.value = level; };
/** At most this many threads work it out, and never more than half of what the computer has, since the map is being put together too. */
const THREADS = 4;
/** Works it out on other threads, or here when there are none to be had. */
export async function findRoom({ pos, surface, solid }: Solids, { min, max }: { min: V3; max: V3 }): Promise<Room> {
  const bounds = { min, max }, of = Math.max(1, Math.min(THREADS, (navigator.hardwareConcurrency || 2) >> 1));
  const layers = await Promise.all(Array.from({ length: of }, (_, nth) => new Promise<Layers | null>((done) => {
    let w: Worker; try { w = new Worker(new URL("./nearness.worker.ts", import.meta.url), { type: "module" }); } catch { done(null); return; }
    const soup = { pos: Float64Array.from(pos), surface: Uint8Array.from(surface), solid: Uint8Array.from(solid) }, share: Share = { soup, bounds, nth, of };
    w.onmessage = (e: MessageEvent<Layers>) => { w.terminate(); done(e.data); }; w.onerror = () => { w.terminate(); done(null); }; w.postMessage(share, [soup.pos.buffer, soup.surface.buffer, soup.solid.buffer]);
  })));
  return stack(layers.map((l, nth) => l ?? survey({ pos, surface, solid }, bounds, nth, of)));
}
/** Gets it ready for the card. What comes back is for `setRoom`. */
export function roomOf(r: Room) {
  const row = ACROSS * SIDE, deep = r.bricks.length / (row * row * 2);
  const index = new THREE.Data3DTexture(r.index, ...r.size), bricks = new THREE.Data3DTexture(r.bricks, row, row, deep); bricks.format = THREE.RGFormat; bricks.minFilter = bricks.magFilter = THREE.LinearFilter;
  for (const t of [index, bricks]) { t.unpackAlignment = 1; t.needsUpdate = true; }
  return { index, bricks, min: r.min, atlas: [row, row, deep] as const };
}
export function setRoom({ index, bricks, min, atlas }: ReturnType<typeof roomOf>) {
  room.uRmIndex.value.dispose(); room.uRmBricks.value.dispose(); room.uRmIndex.value = index; room.uRmBricks.value = bricks; room.uRmMin.value.set(...min); room.uRmAtlas.value.set(...atlas);
}

const ROOM_GLSL = /* glsl */ `
uniform highp sampler3D uRmIndex; uniform highp sampler3D uRmBricks; uniform vec3 uRmMin; uniform vec3 uRmAtlas; uniform int uRmLevel;
/* metres to the nearest thing, and how far indoors */
vec2 rmAt( vec3 p ) {
  vec3 q = ( p - uRmMin ) * ${(1 / CELL).toFixed(1)}; ivec3 b = ivec3( floor( q / ${STEP}.0 ) ), n = textureSize( uRmIndex, 0 );
  if ( any( lessThan( b, ivec3( 0 ) ) ) || any( greaterThanEqual( b, n ) ) ) return vec2( ${REACH}, 0.0 );
  vec4 at = texelFetch( uRmIndex, b, 0 ); if ( at.a < 0.9 ) return vec2( ${REACH}, step( 0.3, at.a ) );
  vec2 v = texture( uRmBricks, ( floor( at.xyz * 255.0 + 0.5 ) * ${SIDE}.0 + q - vec3( b ) * ${STEP}.0 + 0.5 ) / uRmAtlas ).rg;
  return vec2( v.x * ${(REACH + LOW).toFixed(2)} - ${LOW}, v.y );
}`;

/** A dim room is lit a little more than its probes say, so the people in it are too, or they'd be harder to see than what they stand in front of. No shade falls on them. */
export function liftPeople(m: THREE.MeshStandardMaterial) {
  const base = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    base.call(m, s, r); Object.assign(s.uniforms, room);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\n${ROOM_GLSL}`)
      .replace("#include <lights_fragment_end>", `{ float rmDim = smoothstep( 1.2, 0.3, dot( vec3( spmSeenR.x, spmSeenG.x, spmSeenB.x ), vec3( 0.2126, 0.7152, 0.0722 ) ) / uOpenSky );
        irradiance *= mix( 1.0, 1.15 + 1.1 * rmDim, smoothstep( 0.3, 0.9, rmAt( vSpmPos ).y ) ); }
        #include <lights_fragment_end>`);
  };
  m.customProgramCacheKey = () => `lift${key}`;
}

/** Lets a room's furniture darken what it stands on, and stops the sky from shining in through its roof. */
export function roomy(m: THREE.MeshStandardMaterial, o: { edges?: boolean } = {}) {
  const base = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    base.call(m, s, r); Object.assign(s.uniforms, room);
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\n${ROOM_GLSL}`)
      .replace("#include <color_fragment>", `vec2 rmHere = rmAt( vSpmPos + spmGeoN * 0.34 ); float rmIn = smoothstep( 0.3, 0.9, rmHere.y );
        #include <color_fragment>
        ${o.edges ? `{
          /* corners get knocked: wherever the surface turns sharply it's paler, here and there */
          float px = length( fwidth( vSpmPos ) ), turn = length( fwidth( vSpmN ) ) / max( px, 1e-5 ), worn_ = smoothstep( 14.0, 34.0, turn ) * smoothstep( 0.02, 0.004, px ) * rmIn;
          if ( worn_ > 0.0 ) { float n = spmNoise( vSpmPos * 9.0 ) * 0.6 + spmNoise( vSpmPos * 37.0 ) * 0.4, l = dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) ); diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * 1.25 + vec3( 0.05, 0.043, 0.034 ), worn_ * smoothstep( 0.4, 0.62, n ) * 0.8 ); }
        }` : ""}`)
      .replace("#include <lights_fragment_end>", `
        if ( rmIn > 0.0 ) {
          float low = clamp( rmHere.x / 0.34, 0.0, 1.0 ), rmDark = mix( 0.52, 1.0, low ), rmWide = 1.0, rmPx = min( length( dFdx( vSpmPos ) ), length( dFdy( vSpmPos ) ) ), rmFine = uRmLevel > 0 ? smoothstep( 0.05, 0.035, rmPx ) : 0.0, rmShine = mix( 0.2, 0.32, smoothstep( 0.5, 0.9, spmGeoN.y ) );
          if ( rmFine > 0.0 ) {
            rmWide = clamp( rmAt( vSpmPos + spmGeoN * 0.7 ).x / 0.7, 0.0, 1.0 );
            /* three rings round whatever stands here: a hand's width, a step and a stride */
            rmDark *= mix( 1.0, mix( 0.68, 1.0, rmWide ) * ( low < 0.98 ? mix( 0.5, 1.0, clamp( rmAt( vSpmPos + spmGeoN * 0.13 ).x / 0.13, 0.0, 1.0 ) ) : 1.0 ), rmFine );
          }
          vec4 rmR = spmSeenR, rmG = spmSeenG, rmB = spmSeenB;
          vec3 rmL = rmR.yzw * 0.3 + rmG.yzw * 0.55 + rmB.yzw * 0.15; float rmK = length( rmL ); rmL /= max( rmK, 1e-4 ); vec3 rmLocal = vec3( rmR.x, rmG.x, rmB.x );
          /* the sky that used to shine in here kept dim rooms light enough to see across, so a dim one gets that back in its own colour */
          float rmDim = smoothstep( 1.2, 0.3, dot( rmLocal, vec3( 0.2126, 0.7152, 0.0722 ) ) / uOpenSky );
          float rmOne = clamp( rmK / max( dot( rmLocal, vec3( 0.3, 0.55, 0.15 ) ), 1e-4 ), 0.0, 1.0 );
          float rmFacing = dot( spmGeoN, rmL );
          if ( rmFine > 0.0 && rmFacing > 0.05 && rmWide < 0.98 ) {
            /* the probes know which way most of the light comes from. Whatever stands that way throws a shadow */
            float t = 0.16, open = 1.0; for ( int i = 0; i < 3; i++ ) { float d = rmAt( vSpmPos + spmGeoN * 0.05 + rmL * t ).x; open = min( open, d / ( t * 0.55 ) ); t += clamp( d, 0.2, 0.5 ); }
            rmDark *= mix( 1.0, 0.45 + 0.55 * smoothstep( 0.0, 1.0, open ), rmOne * smoothstep( 0.05, 0.35, rmFacing ) * smoothstep( 0.98, 0.8, rmWide ) * rmFine );
          }
          rmDark = mix( max( rmDark, 0.3 ), 1.0, 0.3 * rmDim ); irradiance *= mix( 1.0, rmDark * ( 1.15 + 1.1 * rmDim ), rmIn );
          #if defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
            vec3 rmV = normalize( spmToWorld( geometryViewDir ) ), rmSee = rmLocal * rmShine * ( 1.0 + 2.0 * rmDim ) * rmDark;
            if ( rmFine > 0.0 && material.roughness < 0.7 && spmGeoN.y > 0.7 ) {
              /* what's over there, as blurred as the probes are */
              vec3 to = reflect( -rmV, spmWN ); float t = 0.5; t += 2.4 * max( rmAt( vSpmPos + spmGeoN * 0.04 + to * t ).x, 0.0 );
              vec3 q = spmGiUv( vSpmPos + spmGeoN * 0.3 + to * max( t - 0.25, 0.1 ) ); vec4 b = vec4( 1.0, to * 1.5 ), l = vec4( texture( uGiR, q ).x, texture( uGiG, q ).x, texture( uGiB, q ).x, 1.0 );
              vec3 dir = max( vec3( dot( rmR, b ), dot( rmG, b ), dot( rmB, b ) ) / max( rmLocal, vec3( 1e-4 ) ), vec3( 0.25 ) );
              rmSee = mix( l.rgb * rmShine * dir, rmSee, max( smoothstep( 0.4, 0.7, material.roughness ), 1.0 - rmFine ) );
            }
            radiance = mix( radiance, rmSee, rmIn );
            vec3 rmH = normalize( rmL + rmV ); float a2 = max( material.roughness, 0.42 ); a2 *= a2; a2 *= a2; float nh = max( dot( spmWN, rmH ), 0.0 ), dd = nh * nh * ( a2 - 1.0 ) + 1.0;
            reflectedLight.directSpecular += rmIn * rmOne * mix( 0.15, 0.7, smoothstep( 0.5, 0.9, spmGeoN.y ) ) * vec3( length( rmR.yzw ), length( rmG.yzw ), length( rmB.yzw ) ) * min( a2 / ( 3.14159 * dd * dd ), 6.0 ) * 0.25 * ( 0.04 + 0.96 * pow( 1.0 - max( dot( rmH, rmV ), 0.0 ), 5.0 ) ) * max( dot( spmWN, rmL ), 0.0 ) * rmDark;
          #endif
        }
        #include <lights_fragment_end>`);
  };
  m.customProgramCacheKey = () => `room${o.edges ? 1 : 0}${key}`;
}
