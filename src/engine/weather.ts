import * as THREE from "three";
import { Kit, type MapDef } from "../world/kit";
import { GI_GLSL, LAYER, shared } from "./lighting";
import type { SurfaceId } from "../world/surfaces";

/** What rain and wet surfaces share. `uCover` is the map seen from straight above, so both know what has a roof over it. */
const wet = { uRain: { value: 0 }, uSnow: { value: 0 }, uWind: { value: new THREE.Vector2() }, uCover: { value: null as THREE.Texture | null }, uCoverMin: { value: new THREE.Vector3() }, uCoverSize: { value: new THREE.Vector3(1, 1, 1) } };

const COVER = /* glsl */ `
uniform highp sampler2D uCover; uniform vec3 uCoverMin; uniform vec3 uCoverSize;
/* height of the first thing rain meets here */
float coverAt( vec2 p ) { vec2 q = ( p - uCoverMin.xz ) / uCoverSize.xz; return uCoverMin.y + ( 1.0 - textureLod( uCover, vec2( q.x, 1.0 - q.y ), 0.0 ).x ) * uCoverSize.y; }`;

/** Lets rust, rain and puddles onto a surface. Dry under a roof, and dry everywhere on maps without rain. */
export function weathered(m: THREE.MeshStandardMaterial, rust: number) {
  const base = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    base.call(m, s, r);
    Object.assign(s.uniforms, wet);
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>
        uniform float uRain; uniform float uTime; float spmHash( vec3 p ); const mat3 WT_ASKEW = mat3( 0.6, 0.64, -0.48, -0.8, 0.48, -0.36, 0.0, 0.6, 0.8 ); ${COVER}
        vec2 dropRing( vec2 p, float t ) {
          vec2 c = floor( p ), f = fract( p ) - 0.5; float h = spmHash( vec3( c, floor( t + spmHash( vec3( c, 3.0 ) ) ) ) ), a = fract( t + spmHash( vec3( c, 3.0 ) ) );
          f -= ( vec2( h, fract( h * 17.3 ) ) - 0.5 ) * 0.5; float r = length( f ), w = r - a * 0.42;
          return f / max( r, 1e-3 ) * sin( clamp( w * 34.0, -3.14, 3.14 ) ) * ( 1.0 - a ) * step( a * 0.42, 0.46 );
        }`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        float wtUp = spmGeoN.y, wtSide = 1.0 - abs( wtUp );
        /* On an upright face the runs are all that counts, so the round blotches wait until there's rust to colour. */
        bool wtSheer = wtSide > 0.98; float wtB = 0.5, wtRun = 0.0, wtRust = 0.0; if ( SPM_WEAR > 0.0 ) {
        wtB = wtSheer ? 0.0 : spmNoise( vSpmPos * 5.3 ); wtRun = wtSide > 0.0 ? spmNoise( vec3( vSpmPos.x * 5.1, vSpmPos.y * 0.55, vSpmPos.z * 5.1 ) ) : 0.0;
        wtRust = spmNoise( vSpmPos * 0.7 ) * 0.4 + ( wtSheer ? wtRun : mix( wtB, wtRun, wtSide ) ) * 0.32 + ${rust.toFixed(3)};
        /* The two finest noises can only add 0.17 and 0.11, so where that can't reach any rust they aren't asked. They lie askew to the world, or the edge of the rust would follow their squares up and across. */
        if ( wtRust > 0.35 ) {
          if ( wtSheer ) wtB = spmNoise( vSpmPos * 5.3 );
          wtRust += spmNoise( WT_ASKEW * ( vSpmPos * vec3( 17.0, mix( 17.0, 4.0, wtSide ), 17.0 ) ) ) * 0.17; if ( wtRust > 0.52 ) wtRust += spmNoise( WT_ASKEW * vSpmPos * 47.0 + wtB * 3.0 ) * 0.11;
        }
        wtRust = smoothstep( 0.64, 0.715, wtRust );
        }
        /* orange where it's young, along the edge */ diffuseColor.rgb = mix( diffuseColor.rgb, mix( vec3( 0.13, 0.048, 0.018 ), vec3( 0.062, 0.028, 0.015 ), wtRust ) * ( 0.45 + wtB * 1.1 ), wtRust * 0.88 );
        float wtOut = 0.0, wtPool = 0.0;
        if ( uRain > 0.0 ) {
          vec2 wtAt = vSpmPos.xz + spmGeoN.xz * 0.3; if ( SPM_WEAR > 0.0 ) wtAt += ( vec2( wtB, spmNoise( vSpmPos * 4.1 + 9.0 ) ) - 0.5 ) * 0.34 * step( 0.7, wtUp );
          wtOut = uRain * smoothstep( -0.32, -0.1, vSpmPos.y - coverAt( wtAt ) ) * step( -0.5, wtUp );
          if ( SPM_WEAR > 0.0 ) wtPool = wtOut * smoothstep( 0.92, 0.99, wtUp ) * smoothstep( 0.5, 0.6, spmNoise( vec3( vSpmPos.xz * 0.42, 4.0 ) ) * 0.68 + spmNoise( vec3( vSpmPos.xz * 1.9, 1.0 ) ) * 0.32 );
          diffuseColor.rgb *= mix( 1.0, 0.7, wtOut ) * mix( 1.0, 0.62, wtPool );
        }`)
      .replace("#include <metalnessmap_fragment>", `#include <metalnessmap_fragment>
        roughnessFactor = mix( roughnessFactor, 0.95, wtRust * 0.8 );
        roughnessFactor = mix( roughnessFactor, roughnessFactor * 0.42 + 0.06, wtOut );
        roughnessFactor = mix( roughnessFactor, 0.045, wtPool );
        metalnessFactor *= ( 1.0 - wtRust ) * ( 1.0 - wtPool );`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        float wtNear = smoothstep( 24.0, 7.0, length( vViewPosition ) );
        if ( SPM_WEAR > 0.0 && wtOut * wtNear * wtUp > 0.05 ) {
          vec2 wtR = ( dropRing( vSpmPos.xz * 3.7, uTime * 1.7 ) + dropRing( vSpmPos.xz * 5.9 + 7.3, uTime * 2.1 ) ) * wtNear * ( 0.05 + 0.13 * wtPool );
          normal = normalize( mix( normal, normalize( spmToEye( spmGeoN ) ), wtPool * 0.94 ) + spmToEye( vec3( wtR.x, 0.0, wtR.y ) ) );
        }`)
      .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
        {
          /* baked lamps only reach the diffuse term. The probes know which way most light comes from, so wet steel can glint with it */
          vec4 gr = spmSeenR, gg = spmSeenG, gb = spmSeenB;
          vec3 gd = gr.yzw * 0.3 + gg.yzw * 0.55 + gb.yzw * 0.15; float gl = length( gd ); gd /= max( gl, 1e-4 );
          vec3 gv = normalize( spmToWorld( geometryViewDir ) ), gh = normalize( gd + gv );
          float ga = max( material.roughness, 0.24 ); ga *= ga; float nh = max( dot( spmWN, gh ), 0.0 ), dd = nh * nh * ( ga * ga - 1.0 ) + 1.0;
          float lobe = min( ga * ga / ( 3.14159 * dd * dd ), 6.0 ) * 0.25 * ( 0.04 + 0.96 * pow( 1.0 - max( dot( gh, gv ), 0.0 ), 5.0 ) );
          reflectedLight.directSpecular += vec3( length( gr.yzw ), length( gg.yzw ), length( gb.yzw ) ) * lobe * ( 0.4 + 1.6 * wtOut ) * max( dot( spmWN, gd ), 0.0 ) * 2.0;
        }`);
  };
  m.customProgramCacheKey = () => `weathered${rust}${key}`;
  return m;
}

/** Looks down on everything static and keeps the depth. */
function cover(def: MapDef, scene: THREE.Scene, r: THREE.WebGLRenderer) {
  const [x0, y0, z0] = def.bounds.min, [x1, y1, z1] = def.bounds.max, pad = 6, top = y1 + 30, low = y0 - 8;
  const cam = new THREE.OrthographicCamera((x0 - x1) / 2 - pad, (x1 - x0) / 2 + pad, (z1 - z0) / 2 + pad, (z0 - z1) / 2 - pad, 0, top - low);
  cam.up.set(0, 0, -1); cam.position.set((x0 + x1) / 2, top, (z0 + z1) / 2); cam.lookAt(cam.position.x, low, cam.position.z); cam.updateMatrixWorld(); cam.layers.set(LAYER.staticShadow);
  const rt = new THREE.WebGLRenderTarget(1024, 2048, { generateMipmaps: false }); rt.depthTexture = new THREE.DepthTexture(1024, 2048, THREE.UnsignedIntType);
  const bg = scene.background, env = scene.environment, was = r.getRenderTarget(), depth = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
  scene.background = null; scene.environment = null; scene.overrideMaterial = depth; r.setRenderTarget(rt); r.clear(true, true, false); r.render(scene, cam); r.setRenderTarget(was);
  scene.overrideMaterial = null; scene.background = bg; scene.environment = env; depth.dispose();
  wet.uCover.value = rt.depthTexture; wet.uCoverMin.value.set(x0 - pad, low, z0 - pad); wet.uCoverSize.value.set(x1 - x0 + pad * 2, top - low, z1 - z0 + pad * 2);
  return rt;
}

const DROPS = 5200, SPLASHES = 1100;
/** Thousands of quads whose places the GPU works out from the clock, so they cost a draw call each lot and no upload. */
function swarm() {
  const quad = new THREE.PlaneGeometry(1, 1), group = new THREE.Group();
  return { group, add: (n: number, vertexShader: string, fragmentShader: string) => {
    const g = new THREE.InstancedBufferGeometry(), seed = new Float32Array(n * 4); for (let i = 0; i < seed.length; i++) seed[i] = Math.random();
    g.index = quad.index; g.setAttribute("position", quad.attributes.position!); g.setAttribute("seed", new THREE.InstancedBufferAttribute(seed, 4)); g.instanceCount = n;
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...shared, ...wet }, vertexShader, fragmentShader }));
    m.frustumCulled = false; m.renderOrder = 4; group.add(m);
  } };
}
const FALLING = `attribute vec4 seed; uniform float uTime; uniform float uRain; uniform vec2 uWind; varying vec2 vQ; varying vec4 vC; precision highp sampler3D; ${COVER} ${GI_GLSL}
    const vec4 GONE = vec4( 2.0, 2.0, 2.0, 1.0 );`;
/** Streaks that wrap around the camera and splashes where they land. */
function rain() {
  const { group, add } = swarm(), head = FALLING;
  add(DROPS, `${head}
    void main() {
      vQ = position.xy * 2.0; float far = step( 0.62, seed.w ); vec3 box = mix( vec3( 15.0, 11.0, 15.0 ), vec3( 52.0, 22.0, 52.0 ), far );
      vec3 fall = vec3( uWind.x, -12.5 - seed.w * 3.0, uWind.y );
      vec3 p = cameraPosition + mod( seed.xyz * box + fall * uTime - cameraPosition, box ) - box * 0.5;
      float d = distance( p, cameraPosition ), edge = smoothstep( box.x * 0.5, box.x * 0.32, d );
      if ( p.y < coverAt( p.xz ) || fract( seed.w * 91.7 ) > uRain ) { gl_Position = GONE; return; }
      vec3 along = normalize( fall ), side = normalize( cross( along, cameraPosition - p ) );
      float zoom = max( 1.0, projectionMatrix[1][1] / 1.7 );
      p += along * position.y * mix( 0.42, 0.95, far ) + side * position.x * max( 0.004, d * 0.0024 / zoom );
      vec3 light = spmGiFlat( p ) * 0.8; vC = vec4( light, mix( 0.2, 0.15, far ) * edge * smoothstep( 0.5, 2.2, d ) / sqrt( zoom ) );
      gl_Position = projectionMatrix * viewMatrix * vec4( p, 1.0 );
    }`, `varying vec2 vQ; varying vec4 vC; void main() { float a = ( 1.0 - vQ.x * vQ.x ) * ( 1.0 - vQ.y * vQ.y ) * vC.a; gl_FragColor = vec4( vC.rgb * a, a * 0.3 ); }`);
  add(SPLASHES, `${head}
    varying float vT; float hs( vec2 p ) { return fract( sin( dot( p, vec2( 12.98, 78.23 ) ) ) * 43758.54 ); }
    void main() {
      vQ = position.xy * 2.0; float t = uTime * ( 3.2 + seed.w ) + seed.z, k = floor( t ), a = fract( t ); const float B = 22.0;
      vec2 r = vec2( hs( vec2( seed.x, k * 0.013 ) ), hs( vec2( k * 0.017, seed.y ) ) ) * B, q = cameraPosition.xz + mod( r - cameraPosition.xz, B ) - B * 0.5;
      float y = coverAt( q ), d = distance( vec3( q.x, y, q.y ), cameraPosition );
      if ( y > cameraPosition.y || y < uCoverMin.y + 5.6 || seed.w > uRain ) { gl_Position = GONE; return; }
      vec3 p = vec3( q.x, y, q.y ), right = normalize( cross( vec3( 0, 1, 0 ), cameraPosition - p ) ); float size = 0.05 + 0.05 * seed.x;
      p += right * position.x * size + vec3( 0, 1, 0 ) * ( position.y + 0.5 ) * size;
      vT = a; vC = vec4( spmGiFlat( p + vec3( 0, 0.4, 0 ) ), ( 1.0 - a ) * 0.4 * smoothstep( B * 0.5, B * 0.25, d ) ); gl_Position = projectionMatrix * viewMatrix * vec4( p, 1.0 );
    }`, `varying vec2 vQ; varying vec4 vC; varying float vT; float drop( vec2 d ) { return smoothstep( 0.2, 0.06, length( vQ - vec2( d.x * vT, 3.4 * d.y * vT * ( 1.0 - vT ) - 0.85 ) ) ); }
    void main() { float a = max( max( drop( vec2( -0.8, 1.0 ) ), drop( vec2( 0.75, 0.8 ) ) ), max( drop( vec2( 0.12, 1.7 ) ), drop( vec2( -0.35, 1.4 ) ) ) ) * vC.a; gl_FragColor = vec4( vC.rgb * a, a * 0.4 ); }`);
  return group;
}

const FLAKES = 9000;
/** Flakes that wander as they come down, in a near box thick enough to feel and a far one that fills the air. They stay off the middle of the view up close, where you aim. */
function snow() {
  const { group, add } = swarm();
  add(FLAKES, `${FALLING} uniform float uSnow;
    void main() {
      vQ = position.xy * 2.0; float far = step( 0.45, seed.w ), slow = 0.7 + 0.6 * fract( seed.w * 37.1 ); vec3 box = mix( vec3( 14.0, 10.0, 14.0 ), vec3( 62.0, 26.0, 62.0 ), far );
      vec3 p = seed.xyz * box + vec3( uWind.x * 0.5, -1.5 * slow, uWind.y * 0.5 ) * uTime + vec3( sin( uTime * 0.9 * slow + seed.x * 40.0 ), 0.0, cos( uTime * 0.7 * slow + seed.z * 40.0 ) ) * 0.28;
      p = cameraPosition + mod( p - cameraPosition, box ) - box * 0.5; float d = distance( p, cameraPosition ), edge = smoothstep( box.x * 0.5, box.x * 0.34, d );
      if ( p.y < coverAt( p.xz ) || fract( seed.w * 91.7 ) > uSnow ) { gl_Position = GONE; return; }
      float zoom = max( 1.0, projectionMatrix[1][1] / 1.7 ), size = max( 0.012 + 0.016 * seed.x, d * 0.0022 / zoom );
      vC = vec4( spmGiFlat( p ) * 0.75, 0.8 * edge * smoothstep( 0.8, 2.6, d ) / zoom );
      vec4 v = viewMatrix * vec4( p, 1.0 ); v.xy += position.xy * size * 2.0; gl_Position = projectionMatrix * v;
    }`, `varying vec2 vQ; varying vec4 vC; void main() { float a = smoothstep( 1.0, 0.25, length( vQ ) ) * vC.a; gl_FragColor = vec4( vC.rgb * a, a * 0.9 ); }`);
  return group;
}

/** Hung things sway about their pivot: long ones slowly, short ones quickly. */
function hang(def: MapDef, material: (id: SurfaceId) => THREE.Material) {
  const group = new THREE.Group(), at = new THREE.Matrix4(), turn = new THREE.Matrix4(), e = new THREE.Euler();
  (def.hanging ?? []).forEach((h, i) => {
    const kit = new Kit(); h.build(kit); const rate = Math.sqrt(9.81 / h.length) * 0.8;
    for (const [id, b] of kit.batches) {
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(b.pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(b.nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(b.uv, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(b.col, 3)); g.setIndex(b.idx);
      const m = new THREE.Mesh(g, material(id)); m.frustumCulled = false; m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false; m.layers.enable(LAYER.dynShadow);
      m.onBeforeRender = () => { const t = shared.uTime.value; e.set(Math.sin(t * rate + i * 2.1) * h.swing, Math.sin(t * rate * 0.37 + i) * h.swing * 2, Math.sin(t * rate * 0.83 + i * 4.7) * h.swing * 0.8); m.matrixWorld.copy(at.makeTranslation(...h.pivot).multiply(turn.makeRotationFromEuler(e))); };
      m.matrixWorld.makeTranslation(...h.pivot); group.add(m);
    }
  });
  return group;
}

let last: THREE.WebGLRenderTarget | null = null;
/** Call once the map is in the scene. Turns the weather off again for maps that have none. */
export function setWeather(def: MapDef, group: THREE.Group, scene: THREE.Scene, r: THREE.WebGLRenderer, material: (id: SurfaceId) => THREE.Material) {
  last?.dispose(); last = null; wet.uCover.value = null; wet.uRain.value = def.weather?.rain ?? 0;
  if (def.weather) { wet.uWind.value.set(...def.weather.wind); last = cover(def, scene, r); if (def.weather.rain) group.add(rain()); if ((wet.uSnow.value = def.weather.snow ?? 0)) group.add(snow()); }
  if (def.hanging) group.add(hang(def, material));
}
