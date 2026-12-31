import * as THREE from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
import { setView } from "./turn";
import { GI_GLSL, NOISE_GLSL, SHADOW_GLSL, SunShadows, shared } from "./lighting";
import type { Look } from "../world/kit";
import type { Veil } from "../game/passage";
import { PRESETS, qualityOf, type Graphics, type Quality } from "./graphics";
import { bits, fire } from "./fire";
import { setSlant } from "./slant";
import { CardClock } from "./cardclock";
import { setLooks, unfit } from "./looks";
import { hang, ready, rehearse, warm, type Part } from "./rehearse";
import { RAYS, setSun, sun as sunLook, sunGlow } from "./rays";
import { setSunRich } from "./rich";
import { lookIn } from "./indoors";
import { setRoomDetail } from "./room";
import { setSeen } from "./water";

export const MAX_SMOKE = 6, /** and banks of powder smoke, in the slots after them */ MAX_POWDER = 3;
/** A smoke is solid to bots and to the eye alike: nothing shows down a line that passes this share of its radius from the middle, unless the line is shorter than NEAR metres or the cloud is under MIN_SOLID across */
export const SOLID = 0.86, NEAR = 3.5, MIN_SOLID = 1.2;
/** Each cloud knows how far it may spread before a wall: FAN ways round, then up and down, padded to ROOM numbers */
export const FAN = 32, ROOM = 36;
/** Metres below the ground of a street at which a map with no water has its mist: down in whatever is lower than that. */
const HOLLOW = -1.5;
const CLOUDS = MAX_SMOKE + MAX_POWDER;
const vert = `varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }`;
/* All these passes see through a perspective camera. The inverse projection's
   only depth-dependent component before the divide is w. */
const DEPTH = /* glsl */ `
uniform mat4 uInvProj;
float viewW( float d ) { return uInvProj[2].w * ( d * 2.0 - 1.0 ) + uInvProj[3].w; }
float viewZ( float d ) { return uInvProj[3].z / viewW( d ); }`;
const RECON = /* glsl */ `
${DEPTH}
uniform mat4 uInvView;
vec3 viewAt( vec2 uv, float d ) { return vec3( vec2( uInvProj[0].x, uInvProj[1].y ) * ( uv * 2.0 - 1.0 ) + uInvProj[3].xy, uInvProj[3].z ) / viewW( d ); }
float ign( vec2 p ) { return fract( 52.9829189 * fract( dot( p, vec2( 0.06711056, 0.00583715 ) ) ) ); }`;

/** Texels along each side of the sheet of drifting air, and metres it covers before it repeats, along and up: a small copy for the banks you walk through and a big one for the weather they belong to. */
const AIR = 256, NEAR_AIR = [58, 40] as const, FAR_AIR = [157, 110] as const;
/** Air that is thick here and thin there, made once and the same every time. It repeats without a seam, 0.5 is as much fog as the map asks for, and its smaller copies stand for whole stretches of it, so a long step sees the average and never a speck. It's flat, and leans over as you go up, which looks no different from a solid block and is far quicker to read. */
function airSheet() {
  let seed = 7; const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647, sum = new Float32Array(AIR * AIR), mix = (a: number, b: number, t: number) => a + (b - a) * t;
  for (const [cells, k] of [[4, 0.56], [8, 0.29], [16, 0.15]] as const) {
    const at = Float32Array.from({ length: cells * cells }, rand), ease = Float32Array.from({ length: AIR }, (_, i) => { const f = ((i + 0.5) * cells / AIR) % 1; return f * f * (3 - 2 * f); }), lo = Array.from({ length: AIR }, (_, i) => Math.floor((i + 0.5) * cells / AIR));
    for (let y = 0, n = 0; y < AIR; y++) for (let x = 0; x < AIR; x++, n++) { const row = (j: number) => mix(at[(j % cells) * cells + lo[x]!]!, at[(j % cells) * cells + (lo[x]! + 1) % cells]!, ease[x]!); sum[n]! += k * mix(row(lo[y]!), row(lo[y]! + 1), ease[y]!); }
  }
  const thick = sum.map((v) => { const t = Math.min(1, Math.max(0, (v - 0.36) / 0.28)); return t * t * (3 - 2 * t); }), mean = thick.reduce((a, b) => a + b) / thick.length;
  const t = new THREE.DataTexture(Uint8Array.from(thick, (v) => Math.min(255, Math.round(v / mean * 0.5 * 255))), AIR, AIR, THREE.RedFormat);
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}

const lean = (tall: number) => `vec2( ${(0.8 / tall).toFixed(5)}, ${(0.6 / tall).toFixed(5)} )`;

/** What the sky looks like just over the horizon, all the way round: what the distance fades into. Blurred, so a cloud down there doesn't leave a stripe on the hills. */
const ROUND = 64;
function horizonOf(sky: THREE.Texture, turn: THREE.Euler) {
  const { data, width: w, height: h } = sky.image as { data: Uint16Array | Float32Array; width: number; height: number }, raw = new Float32Array(ROUND * 3), read = data instanceof Uint16Array ? (n: number) => THREE.DataUtils.fromHalfFloat(data[n]!) : (n: number) => data[n]!;
  const back = new THREE.Matrix4().makeRotationFromEuler(turn).transpose(), dir = new THREE.Vector3(), up = sky.flipY ? 1 : -1;
  for (let i = 0; i < ROUND; i++) for (let j = 0; j < 4; j++) for (let e = 1; e <= 5; e++) {
    const a = ((i + (j + 0.5) / 4) / ROUND - 0.5) * 2 * Math.PI, el = e * Math.PI / 180; dir.set(Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)).applyMatrix4(back);
    const x = Math.floor((Math.atan2(dir.z, dir.x) / (2 * Math.PI) + 0.5) * w) % w, v = Math.asin(dir.y) / Math.PI + 0.5, y = Math.min(h - 1, Math.floor((up > 0 ? 1 - v : v) * h));
    for (let c = 0; c < 3; c++) raw[i * 3 + c]! += Math.min(8, read((y * w + x) * 4 + c)) / 20;
  }
  const out = new Uint16Array(ROUND * 4).fill(THREE.DataUtils.toHalfFloat(1));
  for (let i = 0; i < ROUND; i++) for (let c = 0; c < 3; c++) { let s = 0, k = 0; for (let o = -6; o <= 6; o++) { const g = Math.exp(-o * o / 9); s += g * raw[((i + o + ROUND) % ROUND) * 3 + c]!; k += g; } out[i * 4 + c] = THREE.DataUtils.toHalfFloat(s / k); }
  const t = new THREE.DataTexture(out, ROUND, 1, THREE.RGBAFormat, THREE.HalfFloatType); t.wrapS = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

/** The even part of the baked light, which is all fog wants of it, with its three colours in one texture so that a step reads one and not three. */
function flatLight(...of: THREE.Data3DTexture[]) {
  const { data, width, height, depth } = of[0]!.image as { data: Uint16Array; width: number; height: number; depth: number }, out = new Uint16Array(data.length);
  of.forEach((t, c) => { const from = t.image.data as unknown as Uint16Array; for (let i = 0; i < out.length; i += 4) out[i + c] = from[i]!; });
  const t = new THREE.Data3DTexture(out, width, height, depth); t.type = THREE.HalfFloatType; t.format = THREE.RGBAFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

/** How high the widest open water in the scene lies, or null with none. Wet floors don't count. */
function waterline(scene: THREE.Scene) {
  const wide = new Map<number, number>(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  scene.traverse((o) => {
    const g = (o as THREE.Mesh).geometry, still = g?.getAttribute("still"), at = g?.getAttribute("position"), idx = g?.index; if (!still || !at || !idx) return;
    for (let i = 0; i < idx.count; i += 3) { const n = idx.getX(i); if (still.getX(n) !== 1) continue; a.fromBufferAttribute(at, n); b.fromBufferAttribute(at, idx.getX(i + 1)).sub(a); c.fromBufferAttribute(at, idx.getX(i + 2)).sub(a); const y = Math.round(a.y * 10) / 10; wide.set(y, (wide.get(y) ?? 0) + Math.abs(b.x * c.z - b.z * c.x) / 2); }
  });
  let best: number | null = null, most = 60; for (const [y, m2] of wide) if (m2 > most) { most = m2; best = y; } return best;
}

const pass = (frag: string, uniforms: Record<string, THREE.IUniform>) =>
  new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: vert, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false, toneMapped: false }));

/** What the lens and the player's body are doing this frame. */
export interface ScreenState {
  /** 0 = no scope, 1 = eye fully behind the glass */
  scope: number;
  /** scope centre offset and eye-box shadow drift, in screen heights */
  scopeX: number; scopeY: number;
  scopeRadius: number;
  hurt: number; heal: number; flash: number; blink: number; speed: number; dead: number;
  /** Extra speed effects, 0 to 1, and where on the screen their lines point, in screen heights from the middle. The seed changes which lines are drawn */
  rush: number; rushX: number; rushY: number; rushSeed: number;
  /** how strong their colour fringe, blur and lines are, 1 as made */ rushFringe: number; rushBlur: number; rushLines: number;
  /** the dark you're stepping through, and the colour that burns at its edges */
  veil: Veil | null; tint: THREE.Color;
  /** 0 to 1, how far into a tutorial's slow motion time is: the world goes gray and dim at the edges */
  slow: number;
}
export const screen: ScreenState = { scope: 0, scopeX: 0, scopeY: 0, scopeRadius: 0.43, hurt: 0, heal: 0, flash: 0, blink: 0, speed: 0, rush: 0, rushX: 0, rushY: 0, rushSeed: 0, rushFringe: 1, rushBlur: 1, rushLines: 1, dead: 0, veil: null, tint: new THREE.Color(0x6fe3ff), slow: 0 };

export class Pipeline {
  readonly renderer: THREE.WebGLRenderer;
  shadows!: SunShadows;
  readonly smoke = Array.from({ length: CLOUDS }, () => new THREE.Vector4(0, -100, 0, 0)); /** how solid each cloud is, from 1 to 0 */ readonly thick = new Float32Array(CLOUDS).fill(1); /** where walls stop each cloud, ROOM numbers apiece */ readonly room = new Float32Array(CLOUDS * ROOM).fill(99);
  private hdr!: THREE.WebGLRenderTarget; /** The picture before that one, for the water to mirror. Only without edge smoothing: WebGL draws nothing that looks at the texture it is drawn into, and smoothed edges are drawn somewhere else first. */ private before: THREE.WebGLRenderTarget | null = null;
  private aoA!: THREE.WebGLRenderTarget; private aoB!: THREE.WebGLRenderTarget;
  private vol!: THREE.WebGLRenderTarget; private volB!: THREE.WebGLRenderTarget; private fogMarch: THREE.WebGLRenderTarget | null = null;
  private mips: THREE.WebGLRenderTarget[] = [];
  private ups: THREE.WebGLRenderTarget[] = [];
  private ao; private aoBlur; private volume; private volBlur; private fogLift; private down; private up; private final;
  private size = new THREE.Vector2();
  quality!: Quality;

  constructor(canvas: HTMLCanvasElement, graphics: Graphics = PRESETS.high) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", stencil: false, depth: false }); this.clock = new CardClock(this.renderer.getContext() as WebGL2RenderingContext);
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    this.renderer.autoClear = true;
    this.renderer.info.autoReset = false;
    // `ready` looks for errors itself, once asking doesn't mean waiting
    this.renderer.debug.checkShaderErrors = false;

    const rec = { uDepth: { value: null as THREE.Texture | null }, uInvProj: { value: new THREE.Matrix4() }, uInvView: { value: new THREE.Matrix4() }, uFrame: { value: 0 } };
    this.ao = pass(/* glsl */ `
      varying vec2 vUv; uniform highp sampler2D uDepth; uniform mat4 uProj; uniform vec2 uRes; ${RECON}
      void main() {
        float d = texture2D( uDepth, vUv ).x;
        if ( d > 0.99999 || d < 0.1 ) { gl_FragColor = vec4( 1.0, d, 0.0, 1.0 ); return; }
        vec3 p = viewAt( vUv, d );
        vec2 e = 1.0 / uRes;
        vec3 l = viewAt( vUv - vec2( e.x, 0 ), texture2D( uDepth, vUv - vec2( e.x, 0 ) ).x ), r = viewAt( vUv + vec2( e.x, 0 ), texture2D( uDepth, vUv + vec2( e.x, 0 ) ).x );
        vec3 b = viewAt( vUv - vec2( 0, e.y ), texture2D( uDepth, vUv - vec2( 0, e.y ) ).x ), t = viewAt( vUv + vec2( 0, e.y ), texture2D( uDepth, vUv + vec2( 0, e.y ) ).x );
        vec3 dx = abs( l.z - p.z ) < abs( r.z - p.z ) ? p - l : r - p, dy = abs( b.z - p.z ) < abs( t.z - p.z ) ? p - b : t - p;
        vec3 n = normalize( cross( dx, dy ) );
        float R = 0.75, occ = 0.0, rot = ign( gl_FragCoord.xy ) * 6.2831853;
        float px = min( R * uProj[1][1] * 0.5 / -p.z, 0.22 );
        const int N = 14;
        for ( int i = 0; i < N; i++ ) {
          float f = ( float( i ) + 0.5 ) / float( N ), a = f * 6.2831853 * 3.0 + rot;
          vec2 q = vUv + vec2( cos( a ) * uRes.y / uRes.x, sin( a ) ) * f * px;
          float sd = texture2D( uDepth, q ).x;
          if ( sd < 0.1 ) continue;
          vec3 v = viewAt( q, sd ) - p;
          float vv = dot( v, v ), vn = dot( v, n ) - 0.012 * -p.z * 0.08 - 0.008;
          occ += max( 0.0, vn / ( sqrt( vv ) + 0.02 ) ) * smoothstep( R * R, 0.0, vv );
        }
        gl_FragColor = vec4( clamp( 1.0 - occ * 2.1 / float( N ), 0.0, 1.0 ), d, 0.0, 1.0 );
      }`, { ...rec, uProj: { value: new THREE.Matrix4() }, uRes: { value: new THREE.Vector2() } });
    this.aoBlur = pass(/* glsl */ `
      varying vec2 vUv; uniform sampler2D uTex; uniform vec2 uDir; ${DEPTH}
      void main() {
        vec2 c = texture2D( uTex, vUv ).xy; float z = viewZ( c.y ), s = 0.0, w = 0.0;
        for ( int i = -3; i <= 3; i++ ) { vec2 t = texture2D( uTex, vUv + uDir * float( i ) ).xy; float k = exp( -float( i * i ) * 0.14 ) * step( abs( viewZ( t.y ) - z ), 0.12 + 0.02 * -z ); s += t.x * k; w += k; }
        gl_FragColor = vec4( s / max( w, 1e-4 ), c.y, 0.0, 1.0 );
      }`, { uTex: { value: null }, uDir: { value: new THREE.Vector2() }, uInvProj: rec.uInvProj });

    this.volume = pass(/* glsl */ `
      precision highp sampler3D; precision highp sampler2DShadow;
      varying vec2 vUv; uniform highp sampler2D uDepth; uniform vec3 uCam; uniform vec3 uSunCol; uniform vec3 uSunDir; uniform vec3 uFogTint; uniform float uDensity; uniform float uHeight; uniform float uShafts; uniform float uHaze; uniform float uTime; uniform highp sampler3D uGiAll; uniform sampler2D uAir; uniform mat3 uAirA; uniform mat3 uAirB; uniform float uDrift; uniform float uBeyond; uniform float uEven; uniform vec3 uMist; uniform sampler2D uRim; uniform float uRimK; uniform float uOpenSky; uniform vec4 uSmoke[ ${CLOUDS} ]; uniform int uSmokeEnd; uniform float uThick[ ${CLOUDS} ]; uniform vec4 uRoom[ ${(CLOUDS * ROOM) / 4} ]; uniform vec3 uFlashPos; uniform vec3 uFlashCol; ${RAYS.head} ${RECON} ${SHADOW_GLSL} ${GI_GLSL}
      float h31( vec3 p ) { p = fract( p * 0.3183099 + 0.1 ); p *= 17.0; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
      float vn( vec3 x ) { vec3 i = floor( x ), f = fract( x ); f = f * f * ( 3.0 - 2.0 * f );
        return mix( mix( mix( h31( i ), h31( i + vec3( 1, 0, 0 ) ), f.x ), mix( h31( i + vec3( 0, 1, 0 ) ), h31( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
                    mix( mix( h31( i + vec3( 0, 0, 1 ) ), h31( i + vec3( 1, 0, 1 ) ), f.x ), mix( h31( i + vec3( 0, 1, 1 ) ), h31( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }
      vec3 flatGi( vec3 p ) { return texture( uGiAll, spmGiUv( p ) ).rgb; }
      float lum( vec3 c ) { return dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ); }
      /* How thick the air is at p next to what the map asks for, 1 on average, seen over a step of so many metres: the big drifts, and the banks in them */
      float drifts( vec3 p, float over ) { return 2.0 * textureLod( uAir, ( uAirB * vec3( p.xz, 1.0 ) ).xy + p.y * ${lean(FAR_AIR[1])}, log2( over * ${(AIR / FAR_AIR[0]).toFixed(3)} ) ).x; }
      float banks( vec3 p, float over ) { return 2.0 * textureLod( uAir, ( uAirA * vec3( p.xz, 1.0 ) ).xy + p.y * ${lean(NEAR_AIR[1])}, log2( over * ${(AIR / NEAR_AIR[0]).toFixed(3)} ) ).x; }
      float wall( int k, int j ) { return uRoom[ k * ${ROOM / 4} + j / 4 ][ j % 4 ]; }
      /* how much of cloud k is left at d from its middle once the walls round it have had their say. Smoke.inside asks the same */
      float room( int k, vec3 d ) {
        float f = fract( atan( d.z, d.x ) / 6.2831853 ) * ${FAN}.0; int j = int( f ) % ${FAN}; float x = wall( k, j ), y = wall( k, ( j + 1 ) % ${FAN} ), lo = min( x, y );
        float r = mix( mix( x, y, fract( f ) ), lo, smoothstep( 1.3, 2.0, max( x, y ) / max( lo, 0.05 ) ) ), h = d.y > 0.0 ? wall( k, ${FAN} ) : wall( k, ${FAN + 1} );
        return clamp( ( r + 0.05 - length( d.xz ) ) / 0.4, 0.0, 1.0 ) * clamp( ( h + 0.05 - abs( d.y ) ) / 0.4, 0.0, 1.0 );
      }
      float smokeAt( vec3 p ) {
        float s = 0.0;
        for ( int i = 0; i < uSmokeEnd; i++ ) {
          if ( uSmoke[ i ].w <= 0.0 ) continue;
          vec3 q = ( p - uSmoke[ i ].xyz ) / vec3( 1.0, 0.8, 1.0 ); float r = length( q ) / uSmoke[ i ].w;
          if ( r > 1.12 ) continue; float w = room( i, p - uSmoke[ i ].xyz ); if ( w <= 0.0 ) continue; if ( r < 0.7 && uThick[ i ] >= 1.0 ) { s = max( s, w ); continue; }
          float n = vn( p * 1.1 + vec3( 0, -uTime * 0.18, uTime * 0.07 ) ) * 0.6 + vn( p * 2.7 - vec3( uTime * 0.1, uTime * 0.25, 0 ) ) * 0.28 + vn( p * 6.1 ) * 0.12;
          /* a thin one goes ragged before it's gone */ s = max( s, w * uThick[ i ] * uThick[ i ] * smoothstep( 1.0, 0.84, r + ( n - 0.5 ) * 0.34 + ( 1.0 - uThick[ i ] ) * n ) );
        }
        return s;
      }
      void main() {
        float d = min( texture2D( uDepth, vUv ).x, 0.999995 );
        vec3 wp = ( uInvView * vec4( viewAt( vUv, d ), 1.0 ) ).xyz;
        if ( d < 0.1 ) wp = uCam;
        vec3 dir = wp - uCam; float len = length( dir ); dir /= max( len, 1e-4 );
        float far = min( len, 78.0 ), T = 1.0; vec3 L = vec3( 0.0 );
        float mu = dot( dir, uSunDir ), g = 0.62;
        float hg = ( 1.0 - g * g ) / pow( 1.0 + g * g - 2.0 * g * mu, 1.5 ) * 0.0796 + 0.035;
        float jit = ign( gl_FragCoord.xy );
        /* smoke gets its own march through each cloud so it stays crisp. It goes first, because haze behind a cloud must not shine through it */
        float K = 1.0, front = 1e5; vec3 M = vec3( 0.0 ); bool solid = false;
        for ( int k = 0; k < uSmokeEnd; k++ ) {
          if ( uSmoke[ k ].w <= 0.0 ) continue;
          vec3 oc = uCam - uSmoke[ k ].xyz;
          /* from outside, a grenade's cloud hides whoever is in or behind it outright, glowing visors too */
          if ( k < ${MAX_SMOKE} && uThick[ k ] >= 1.0 && uSmoke[ k ].w >= ${MIN_SOLID.toFixed(2)} && len > ${NEAR.toFixed(2)} ) { vec3 sq = oc / vec3( 1.0, 0.8, 1.0 ), v = dir * len / vec3( 1.0, 0.8, 1.0 ); float r = uSmoke[ k ].w * ${SOLID.toFixed(3)}; vec3 m = sq + v * clamp( -dot( sq, v ) / dot( v, v ), 0.0, 1.0 ); solid = solid || ( dot( sq, sq ) > r * r && length( m ) < r && room( k, m * vec3( 1.0, 0.8, 1.0 ) ) > 0.5 ); }
          if ( K < 0.02 ) continue; float R = uSmoke[ k ].w * 1.12, b = dot( oc, dir ), c = dot( oc, oc ) - R * R, h = b * b - c;
          if ( h <= 0.0 ) continue; h = sqrt( h );
          /* standing in it, you can make out what's within a few metres; from outside it's a wall */
          float in_ = ( 1.0 - smoothstep( 0.85, 1.15, length( oc / vec3( 1.0, 0.8, 1.0 ) ) / uSmoke[ k ].w ) ) * step( 0.5, room( k, oc ) );
          float t0 = max( -b - h, 0.0 ), t1 = min( min( -b + h, len ), t0 + mix( 40.0, 8.0, in_ ) );
          if ( t1 <= t0 ) continue;
          /* the wall of a cloud is all you can see of it, so spend the steps there */
          for ( int i = 0; i < 18 && K > 0.004; i++ ) {
            float u = ( float( i ) + jit ) / 18.0, dt = ( t1 - t0 ) * 2.0 * u / 18.0; vec3 p = uCam + dir * ( t0 + ( t1 - t0 ) * u * u );
            float s = smokeAt( p ); if ( s < 0.01 ) continue;
            float self = smokeAt( p + uSunDir * 0.55 );
            float drift = vn( p * 0.9 + vec3( uTime * 0.16, -uTime * 0.1, uTime * 0.12 ) ) * 0.65 + vn( p * 2.3 - vec3( uTime * 0.2, 0, uTime * 0.13 ) ) * 0.35;
            float den = s * 5.5 * mix( 1.0, smoothstep( 1.4, 6.0, t0 + ( t1 - t0 ) * u * u ) * mix( 0.45, 1.6, drift ), in_ );
            vec3 S = ( uSunCol * 0.17 * spmSunHard( p + uSunDir * 0.1 ) * exp( -self * 1.7 ) + flatGi( p ) * 0.36 ) * vec3( 0.93, 0.95, 1.0 ) * mix( 0.72, 1.24, drift );
            /* burnt powder is thinner and a good deal whiter */ if ( k >= ${MAX_SMOKE} ) { S *= 1.5; den *= 0.6; }
            vec3 fv = uFlashPos - p; S += uFlashCol / ( 1.0 + dot( fv, fv ) ) * 0.05;
            float e = exp( -den * dt );
            M += K * S * ( 1.0 - e ); K *= e; front = min( front, t0 );
          }
        }
        /* what light got through, it fills with the smoke's own colour */ if ( solid ) { M += K * M / max( 1.0 - K, 1e-4 ); K = 0.0; }
        float near = 1.0;
        /* the sky just over the horizon this way: what everything far off sinks into, and the colour of the air on the way there */
        vec3 rim = texture2D( uRim, vec2( atan( dir.z, dir.x ) / 6.2831853 + 0.5, 0.5 ) ).rgb * uRimK; vec3 rimHue = rim / max( lum( rim ), 1e-4 );
        /* Drifts only ever move the fog about. Along any line there's never more of it, up to any point, than if it lay even, so nobody is harder to see behind a bank than they'd be without banks. Only open water may have more in front of it, and less of that from above, where a line goes through little of it. Nor does the air clear much behind a bank, since it's the pale fog at somebody's back that a dark figure shows up against. The light in it is worked out for even fog, then turned down by as much as there's less of it */
        float even = 0.0, laid = 0.0, over = 0.0, peak = 0.0, big = 1.0, small = 1.0, wet = uMist.z * smoothstep( 0.1, 0.04, abs( wp.y - uMist.x ) ) * mix( 1.0, 0.3, smoothstep( 0.08, 0.3, -dir.y ) ); vec3 lit = vec3( 0.0 ); ${RAYS.start}
        /* Both sun cameras are orthographic, so transform the ray once instead
           of projecting its world position again at every step. */
        vec3 fromStatic = spmFrom( uShStaticM, uCam ), dirStatic = spmAlong( uShStaticM, dir );
        vec3 fromDyn = spmFrom( uShDynM, uCam ), dirDyn = spmAlong( uShDynM, dir );
        for ( int i = 0; i < STEPS; i++ ) {
          float a = ( float( i ) + jit ) / float( STEPS ), t = far * a * a, dt = far * 2.0 * a / float( STEPS );
          vec3 p = uCam + dir * t, gi = flatGi( p ); float fog = uDensity * exp( -max( p.y, 0.0 ) / uHeight ) * dt, was = fog * uEven;
          float low = exp( -max( p.y - uMist.x, 0.0 ) / 1.2 ), open = clamp( lum( gi ) / uOpenSky * 1.4 - 0.15, 0.0, 1.0 ); /* each is far wider than a step, so they take turns and sit every other one out */ if ( i % 4 == 0 ) big = drifts( p, dt * 4.0 ); else if ( i % 4 == 2 ) small = banks( p, dt * 4.0 ); float air = big * 0.6 + small * 0.4;
          /* weather stays outdoors. In a room it's dust, which shows where the sun comes in */
          float dust = mix( 1.0, clamp( air, 0.35, 1.2 ), 0.6 * ( 1.0 - open ) );
          float sunny = spmSunAt( fromStatic + dirStatic * t, fromDyn + dirDyn * t ); ${RAYS.step}
          /* light bounces about in thick mist, so it's paler than thin fog */
          vec3 amb = gi * 0.28 * uFogTint * ( 1.0 + 0.8 * low * wet ); amb = mix( amb, rimHue * lum( amb ), 0.7 * open * smoothstep( 8.0, 70.0, t ) );
          lit += exp( -even ) * was * ( uSunCol * hg * uShafts * sunny * dust * uFogTint + amb ) * ( t < front ? 1.0 : K ); even += was;
          laid = min( laid + fog * mix( 1.0, air * 1.4, uDrift * mix( 0.2, 1.0, open ) ) * ( 1.0 + uMist.y * low * air ), even ); laid = max( laid, peak * 0.95 * even ); peak = max( peak, laid / max( even, 1e-6 ) );
          over = min( over + wet * fog * uMist.y * low * smoothstep( 0.7, 1.4, air ), even * 1.5 );
          if ( t < front ) near = exp( -laid - over );
        }
        T = exp( -laid - over ); L = lit * ( even > 1e-4 ? ( 1.0 - T ) / ( 1.0 - exp( -even ) ) : 1.0 );
        /* The rest of the way. Nobody gets past the edge of the baked box, so out there the banks can be as thick as they like: a line to anyone never leaves the box */
        vec2 way = max( abs( dir.xz ), vec2( 1e-4 ) ) * sign( dir.xz + 1e-6 ), out2 = ( uGiMin.xz + step( 0.0, way ) * uGiSize.xz - uCam.xz ) / way;
        float gone = min( d < 0.99999 ? len : 1e4, 1100.0 ), edge = max( min( out2.x, out2.y ), 0.0 ), tau = 0.0;
        if ( gone > edge && uBeyond > 0.0 && min( uCam.y + dir.y * edge, uCam.y + dir.y * gone ) < uHeight * 6.0 ) {
          float span = min( gone - edge, 420.0 );
          for ( int i = 0; i < 4; i++ ) { float a = ( float( i ) + jit ) * 0.25, dt = span * a * 0.5; vec3 p = uCam + dir * ( edge + span * a * a ); tau += uBeyond * smoothstep( 0.0, 70.0, span * a * a ) * drifts( p, dt ) * exp( -max( p.y, 0.0 ) / uHeight ) * dt; }
        }
        float hazed = len > far ? ( gone - far ) * uHaze * exp( -max( dir.y, 0.0 ) * 22.0 ) * ( d < 0.99999 ? min( 1.0, mix( 1.0, drifts( uCam + dir * ( 0.5 * ( far + min( len, 400.0 ) ) ), 24.0 ), uDrift ) ) : 1.0 ) : 0.0;
        if ( hazed + tau > 0.0 ) {
          vec3 was = ( uSunCol * hg * 0.5 + flatGi( uCam + vec3( 0.0, 12.0, 0.0 ) ) * 0.3 ) * uFogTint, to = rim + uSunCol * max( hg - 0.06, 0.0 ) * 0.25;
          /* a bright sky lays no more light over anybody within range than the haze did before it took the sky's colour */
          float f = ( 1.0 - exp( -hazed ) ) * mix( min( 1.0, lum( was ) / max( lum( to ), 1e-4 ) ), 1.0, smoothstep( 380.0, 850.0, gone ) );
          f = 1.0 - ( 1.0 - f ) * exp( -tau ); L += T * K * to * f; T *= 1.0 - f;
        }
        ${RAYS.end} L += M * near; T *= K;
        gl_FragColor = vec4( L, T );
      }`, {
      ...rec, ...shared, ...sunLook, uBeams: { value: 0 }, uCam: { value: new THREE.Vector3() }, uSunCol: { value: new THREE.Vector3() }, uFogTint: { value: new THREE.Vector3(1, 1, 1) }, uDensity: { value: 0.01 }, uHeight: { value: 8 }, uShafts: { value: 1 }, uHaze: { value: 0 }, uAir: { value: airSheet() }, uGiAll: { value: null }, uAirA: { value: new THREE.Matrix3() }, uAirB: { value: new THREE.Matrix3() }, uDrift: { value: 0 }, uBeyond: { value: 0 }, uEven: { value: 1 }, /** height it lies at, how much more of it there is down there, and whether that's water */ uMist: { value: new THREE.Vector3(HOLLOW, 0, 0) }, uRim: { value: null }, uRimK: { value: 1 }, uSmoke: { value: this.smoke }, uThick: { value: this.thick }, uRoom: { value: this.room },
      uFlashPos: { value: new THREE.Vector3() }, uFlashCol: { value: new THREE.Vector3() }, uSmokeEnd: { value: 0 },
    });
    this.volBlur = pass(/* glsl */ `
      varying vec2 vUv; uniform sampler2D uTex; uniform highp sampler2D uDepth; uniform vec2 uDir; ${DEPTH}
      void main() {
        float z = -viewZ( texture2D( uDepth, vUv ).x ), w = 0.0; vec4 s = vec4( 0.0 );
        for ( int i = -3; i <= 3; i++ ) { vec2 q = vUv + uDir * float( i ); float zi = -viewZ( texture2D( uDepth, q ).x ); float k = exp( -float( i * i ) * 0.12 ) / ( 0.05 + abs( zi - z ) / ( z * 0.06 + 0.1 ) ); s += texture2D( uTex, q ) * k; w += k; }
        gl_FragColor = s / w;
      }`, { uTex: { value: null }, uDepth: rec.uDepth, uDir: { value: new THREE.Vector2() }, uInvProj: rec.uInvProj });
    this.fogLift = pass(/* glsl */ `
      varying vec2 vUv; uniform sampler2D uTex; uniform highp sampler2D uDepth; uniform float uStride; ${DEPTH}
      void main() {
        float z = -viewZ( texture2D( uDepth, vUv ).x ), w = 0.0; vec4 s = vec4( 0.0 );
        /* Lift the air to the blur grid, reading depth at the same centres as the march. */
        vec2 size = vec2( textureSize( uTex, 0 ) ), xy = vUv * size - 0.5, base = floor( xy ), f = fract( xy ), texel = 1.0 / size;
        float range = z * 0.06 + 0.1;
        for ( int x = -1; x <= 2; x++ ) {
          float dx = ( float( x ) - f.x ) * uStride, wx = exp( -dx * dx * 0.12 );
          for ( int y = 0; y <= 1; y++ ) {
            vec2 q = ( clamp( base + vec2( x, y ), vec2( 0.0 ), size - 1.0 ) + 0.5 ) * texel;
            float zi = -viewZ( texture2D( uDepth, q ).x );
            float k = wx * ( 1.0 - abs( float( y ) - f.y ) ) / ( 0.05 + abs( zi - z ) / range );
            s += texture2D( uTex, q ) * k; w += k;
          }
        }
        gl_FragColor = s / w;
      }`, { uTex: { value: null }, uDepth: rec.uDepth, uStride: { value: 1 }, uInvProj: rec.uInvProj });

    this.down = pass(/* glsl */ `
      varying vec2 vUv; uniform sampler2D uTex; uniform vec2 uTexel; uniform float uFirst;
      vec3 s( vec2 o ) { vec3 c = min( texture2D( uTex, vUv + o * uTexel ).rgb, vec3( 60.0 ) ); return uFirst > 0.5 ? c / ( 1.0 + max( c.r, max( c.g, c.b ) ) * 0.12 ) : c; }
      void main() {
        vec3 a = s( vec2( -2, 2 ) ), b = s( vec2( 0, 2 ) ), c = s( vec2( 2, 2 ) ), d = s( vec2( -2, 0 ) ), e = s( vec2( 0 ) ), f = s( vec2( 2, 0 ) ), g = s( vec2( -2, -2 ) ), h = s( vec2( 0, -2 ) ), i = s( vec2( 2, -2 ) );
        vec3 j = s( vec2( -1, 1 ) ), k = s( vec2( 1, 1 ) ), l = s( vec2( -1, -1 ) ), m = s( vec2( 1, -1 ) );
        gl_FragColor = vec4( e * 0.125 + ( a + c + g + i ) * 0.03125 + ( b + d + f + h ) * 0.0625 + ( j + k + l + m ) * 0.125, 1.0 );
      }`, { uTex: { value: null }, uTexel: { value: new THREE.Vector2() }, uFirst: { value: 0 } });
    this.up = pass(/* glsl */ `
      varying vec2 vUv; uniform sampler2D uTex; uniform sampler2D uAdd; uniform vec2 uTexel;
      void main() {
        vec3 s = vec3( 0.0 );
        for ( int x = -1; x <= 1; x++ ) for ( int y = -1; y <= 1; y++ ) s += texture2D( uTex, vUv + vec2( x, y ) * uTexel ).rgb * ( x == 0 ? 2.0 : 1.0 ) * ( y == 0 ? 2.0 : 1.0 );
        gl_FragColor = vec4( mix( texture2D( uAdd, vUv ).rgb, s / 16.0, 0.62 ), 1.0 );
      }`, { uTex: { value: null }, uAdd: { value: null }, uTexel: { value: new THREE.Vector2() } });

    this.final = pass(/* glsl */ `
      varying vec2 vUv;
      uniform sampler2D uScene; uniform sampler2D uAo; uniform sampler2D uVol; uniform sampler2D uBloom; uniform sampler2D uSoft;
      uniform float uExposure; uniform float uBloomK; uniform float uSat; uniform vec3 uLift; uniform vec3 uGain; uniform float uAspect; uniform float uTime; uniform float uAoK;
      uniform float uScope; uniform vec2 uScopeAt; uniform float uScopeR; uniform float uHurt; uniform float uHeal; uniform float uFlash; uniform float uBlink; uniform float uSpeed; uniform vec4 uRush; uniform vec3 uRushMix; uniform float uDead; uniform vec4 uVeil; uniform vec4 uVeilAt; uniform vec3 uTint; uniform float uSlow; ${NOISE_GLSL}
      /* What a prism makes of white light: red at 0, then orange, yellow, green, cyan, blue, and violet at 1. PRISM of them add up to white */
      const int PRISM = 8;
      float band( int i ) { return ( float( i ) + 0.5 ) / float( PRISM ); }
      vec3 hue( float t ) { float w = 1.0 - abs( 2.0 * clamp( ( t - 0.1667 ) * 1.5, 0.0, 1.0 ) - 1.0 ), lo = step( t, 0.5 ); return ( vec3( lo, 1.0, 1.0 - lo ) * vec3( 1.0 - w, w, 1.0 - w ) + vec3( 0.42, 0.0, 0.0 ) * smoothstep( 0.8, 1.0, t ) ) / vec3( 3.015, 2.625, 2.687 ); }
      /* a soft edge from a to b, with its colours pulled apart */
      vec3 fray( float a, float b, float x, float wide ) { vec3 s = vec3( 0.0 ); for ( int i = 0; i < PRISM; i++ ) { float t = band( i ); s += hue( t ) * smoothstep( a, b, x + ( 1.0 - 2.0 * t ) * wide ); } return s; }
      /* The dark you step through: sheets of torn smoke that close over the picture from the side your hand is on, run past you while you travel, and tear open on wherever you've come out. Done last of all, in the colours you see, so it's as deep on a bright map as on a dark one */
      vec3 shroud( vec3 col, vec2 p, vec3 split ) {
        float drain = uVeil.x, close = uVeil.y, rush = uVeil.z, tear = uVeil.w, flow = uVeilAt.z, l = dot( col, vec3( 0.2126, 0.7152, 0.0722 ) );
        col = mix( col, l * split * vec3( 0.6, 0.72, 0.9 ), drain * 0.92 ) * ( 1.0 - 0.42 * drain );
        vec2 q = p - uVeilAt.xy; float r = length( q ), L = log( r + 0.05 ); vec2 d0 = q / max( r, 1e-4 ), side = normalize( p + 1e-4 );
        float sw = L * 0.95 + flow * 0.5, c = cos( sw ), s = sin( sw ); vec2 d = mat2( c, -s, s, c ) * d0;
        float big = spmNoise( vec3( d * 1.7, L * 1.5 + flow * 1.6 ) ), mid = spmNoise( vec3( d * 4.3 + 7.0, L * 3.2 + flow * 2.6 + 3.0 ) ), fine = spmNoise( vec3( d * 11.0, L * 7.0 + flow * 4.4 ) );
        float a = big * 0.55 + mid * 0.33 + fine * 0.12, b = big * 0.3 + mid * 0.42 + fine * 0.28;
        float reach = mix( 1.42, -0.8, close ) + dot( side, vec2( 0.74, 0.67 ) ) * 0.42 * ( 1.0 - close );
        float back = r + ( a - 0.5 ) * 1.5 - reach, front = r + ( b - 0.5 ) * 1.9 - reach - 0.2, veil_ = smoothstep( -0.2, 0.22, back ) * 0.88 * smoothstep( 0.0, 0.08, close ), wall = smoothstep( -0.03, 0.09, front ) * smoothstep( 0.0, 0.08, close );
        vec3 hot = mix( uTint, vec3( 1.0 ), 0.45 );
        /* a rip that starts tall and thin in the middle and is pulled wide */
        vec3 hole = vec3( 0.0 ), lip = vec3( 0.0 );
        if ( tear > 0.0 ) { float claw = spmNoise( vec3( d0 * 3.4, 4.0 + flow * 0.3 ) ) * 0.62 + spmNoise( vec3( d0 * 9.5, 9.0 ) ) * 0.38, m = length( p * vec2( mix( 2.1, 0.85, tear ), 1.0 ) ) * ( 0.62 + 1.05 * claw ) + ( b - 0.5 ) * 0.3 * tear, g = tear * 1.75 - m, wide = 0.12 * ( 1.0 - tear ); hole = fray( 0.0, 0.06, g, wide ); lip = ( fray( -0.08, 0.008, g, wide ) - fray( 0.032, 0.12, g, wide ) ) * ( 1.0 - tear ) * smoothstep( 0.25, 0.6, mid + 0.12 ); if ( min( hole.r, hole.b ) >= 0.999 || veil_ + wall <= 0.0 ) return col + hot * lip * 0.55; }
        vec3 ink = vec3( 0.008, 0.011, 0.020 ), smoke = ink + vec3( 0.07, 0.092, 0.15 ) * pow( a, 2.0 ) * smoothstep( 0.0, 0.5, r ) * ( 1.0 - 0.6 * rush );
        /* on the way there's one light, where you're going, and black rags of smoke streaming past in front of it */
        if ( rush > 0.0 ) {
          float tw = L * 0.42 - flow * 0.05, tc = cos( tw ), ts = sin( tw ); vec2 e = mat2( tc, -ts, ts, tc ) * d0;
          float slow = spmNoise( vec3( e * 1.9, L * 1.25 + flow * 0.95 ) ) * 0.62 + spmNoise( vec3( e * 5.5 + 2.0, L * 2.1 + flow * 1.6 ) ) * 0.38, fast = spmNoise( vec3( e * 3.3 + 9.0, L * 1.5 + flow * 1.9 ) ) * 0.55 + spmNoise( vec3( e * 12.0, L * 2.6 + flow * 2.9 ) ) * 0.45, thread = pow( spmNoise( vec3( e * 27.0, L * 1.5 + flow * 2.0 + 5.0 ) ), 8.0 );
          vec3 cold = mix( vec3( 0.2, 0.27, 0.42 ), uTint, 0.3 ), light = cold * ( exp( -r * mix( 7.0, 2.6, rush ) ) * ( 0.25 + 0.75 * rush ) + 0.16 * rush );
          /* a lens throws each colour a little further sideways than the last, so every streak is red down one side and violet down the other, and white light where they still lie on top of each other */
          vec2 cross_ = normalize( vec2( -d0.y, d0.x ) + d0 * 0.5 ) * 0.05 / max( fwidth( p.y ), 1e-5 );
          float end = smoothstep( 0.2, 0.0, r ), pull = smoothstep( 0.03, 0.35, r ), slip = clamp( dot( vec2( dFdx( fast ), dFdy( fast ) ), cross_ ), -0.16, 0.16 ) * pull, slide = clamp( dot( vec2( dFdx( slow ), dFdy( slow ) ), cross_ ), -0.16, 0.16 ) * pull, trail = clamp( dot( vec2( dFdx( thread ), dFdy( thread ) ), cross_ * 0.4 ), -0.5, 0.5 ) * pull;
          vec3 rays = vec3( 0.0 ), wire = vec3( 0.0 ); for ( int i = 0; i < PRISM; i++ ) { float t = band( i ), o = 1.0 - 2.0 * t; vec3 w = hue( t ); rays += w * mix( smoothstep( 0.62, 0.36, slow + slide * o ), 1.0, end ) * mix( 0.12, 1.0, mix( smoothstep( 0.60, 0.44, fast + slip * o ), 1.0, end ) ); wire += w * max( 0.0, thread + trail * o ); }
          /* the light is cold, and cold light has no red to throw, so what's been split off is lit whiter than the rest */
          float level = dot( rays, vec3( 0.3333 ) ); smoke += ( light * level + ( rays - level ) * dot( light, vec3( 0.4 ) ) * 2.1 ) * mix( 0.55 + 0.75 * fine, 1.0, end ) + rush * hot * wire * smoothstep( 0.1, 0.9, r ) * 0.7; smoke = max( smoke, vec3( 0.0 ) );
        }
        col = mix( col, mix( col * 0.2, smoke, 0.72 ), veil_ * ( 1.0 - hole ) ); col = mix( col, smoke, wall * ( 1.0 - hole ) );
        /* it burns where it's eating into the picture, here and there and never all the way round */
        float burn = smoothstep( 0.5, 0.85, spmNoise( vec3( d * 2.6, L * 2.0 + flow * 2.2 + 11.0 ) ) ) * smoothstep( 0.0, 0.15, close ); vec3 edge = vec3( 0.0 ); for ( int i = 0; i < PRISM; i++ ) { float t = band( i ), lick = front + ( 1.0 - 2.0 * t ) * 0.05; edge += hue( t ) * ( exp( -abs( lick - 0.02 ) * 13.0 ) * 0.3 + exp( -abs( lick ) * 60.0 ) * 0.3 * fine ) * burn; }
        return col + hot * ( edge * ( 1.0 - hole ) + lip * 0.55 );
      }
      vec3 world( vec2 uv ) {
        vec3 c = texture2D( uScene, uv ).rgb; float ao = mix( 1.0, texture2D( uAo, uv ).x, uAoK );
        float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
        c *= mix( ao, 1.0, smoothstep( 1.2, 5.0, l ) );
        vec4 v = texture2D( uVol, uv );
        return c * v.a + v.rgb;
      }
      /* AgX (Troy Sobotka), minimal fit by Benjamin Wrensch, punchy look */
      vec3 agx( vec3 v ) {
        const mat3 m = mat3( 0.842479062253094, 0.0423282422610123, 0.0423756549057051, 0.0784335999999992, 0.878468636469772, 0.0784336, 0.0792237451477643, 0.0791661274605434, 0.879142973793104 );
        v = clamp( ( log2( max( m * v, 1e-10 ) ) + 12.47393 ) / 16.5, 0.0, 1.0 );
        vec3 x2 = v * v, x4 = x2 * x2;
        v = 15.5 * x4 * x2 - 40.14 * x4 * v + 31.96 * x4 - 6.868 * x2 * v + 0.4298 * x2 + 0.1191 * v - 0.00232;
        float l = dot( v, vec3( 0.2126, 0.7152, 0.0722 ) );
        v = l + 1.2 * ( pow( max( v, 0.0 ), vec3( 1.3 ) ) * 1.05 - l );
        const mat3 o = mat3( 1.19687900512017, -0.0528968517574562, -0.0529716355144438, -0.0980208811401368, 1.15190312990417, -0.0980434501171241, -0.0990297440797205, -0.0989611768448433, 1.15107367264116 );
        return max( o * v, 0.0 );
      }
      float hash( vec2 p ) { return fract( sin( dot( p, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ); }
      /* Action lines, as a comic draws speed: thin streaks from the frame in toward where you're heading, more and longer the faster you go, each one fat at the edge and drawn to a point */
      float streaks( vec2 p ) {
        const float N = 160.0; vec2 q = p - uRush.yz; float r = length( q ), a = atan( q.y, q.x ) / 6.28318 * N, id = floor( a ), f = fract( a ) - 0.5;
        float h = hash( vec2( id, uRush.w ) ), h2 = hash( vec2( id + 41.0, uRush.w + 0.5 ) ), h3 = hash( vec2( id + 83.0, uRush.w + 0.25 ) );
        float start = mix( 0.95, 0.5, pow( uRush.x, 0.7 ) * ( 0.4 + 0.6 * h2 ) ), grow = smoothstep( start, start + 0.45, r ), wide = mix( 0.7, 2.4, h3 * h3 ) * grow * ( 0.6 + 0.6 * uRush.x ) / fwidth( p.y ) / 720.0;
        float d = abs( f - ( h2 - 0.5 ) * 0.5 ) * 6.28318 * r / N / fwidth( p.y );
        return step( 1.0 - 0.5 * uRush.x, h ) * clamp( wide - d + 0.5, 0.0, 1.0 ) * smoothstep( start, start + 0.08, r );
      }
      void main() {
        vec2 uv = vUv, c = uv - 0.5; float r2 = dot( c, c );
        vec2 warp = c * ( uBlink * -0.32 * r2 * 2.0 );
        uv += warp; vec2 heart = uVeilAt.xy / vec2( uAspect, 1.0 );
        /* the world is drawn in toward where you're going, and springs back round you when you're there */
        if ( uVeilAt.w > 0.0 ) uv += ( heart - c ) * uVeilAt.w * ( uVeil.y * ( 1.0 - uVeil.w ) * 0.34 * smoothstep( 0.0, 0.5, length( c - heart ) ) );
        vec3 col;
        /* how far red and blue part: only when something happens to you, so a far head is as sharp at the edge of the screen as in the middle */
        float ca = uBlink * 0.02 + uHurt * 0.004;
        /* Extra speed effects pull the colours further apart, and the blur toward where you're heading */
        ca += uRush.x * uRushMix.x * 0.01 * smoothstep( 0.01, 0.22, r2 );
        if ( uBlink > 0.01 || uSpeed > 0.01 || uRush.x * uRushMix.y > 0.01 ) {
          col = vec3( 0.0 ); vec2 zoom = c * ( uBlink * 0.16 + uSpeed * 0.018 ) + ( c - uRush.yz / vec2( uAspect, 1.0 ) ) * uRush.x * uRushMix.y * 0.03;
          for ( int i = 0; i < 8; i++ ) { float f = ( float( i ) + hash( vUv + uTime ) ) / 8.0; col += world( uv - zoom * f * smoothstep( 0.02, 0.3, r2 ) ); }
          col /= 8.0;
        } else col = world( uv );
        if ( ca > 0.0 ) { col.r = mix( col.r, world( uv + c * ca ).r, 0.8 ); col.b = mix( col.b, world( uv - c * ca ).b, 0.8 ); }
        /* the light smears into a rainbow as you go, and comes back together once you're there. The split keeps that in what's left when the colour has drained away. There's nothing to see of it while the dark is shut */
        vec3 split = vec3( 1.0 );
        if ( uVeilAt.w > 0.0 && ( uVeil.y < 1.0 || uVeil.w > 0.0 ) ) {
          const vec3 W = vec3( 0.2126, 0.7152, 0.0722 ); vec3 all = vec3( 0.0 ), grey = vec3( 0.0 ); vec2 far = c * uVeilAt.w * uVeil.y * ( 1.0 - uVeil.w ) * 0.15; float jig = ( hash( vUv + uTime ) - 0.5 ) / float( PRISM );
          for ( int i = 0; i < PRISM; i++ ) { float t = band( i ); vec3 w = hue( t ), s = world( uv + far * ( 1.0 - 2.0 * ( t + jig ) ) ); all += w * s; grey += w * dot( s, W ); }
          col = all; split = sqrt( clamp( grey / max( dot( grey, W ), 1e-3 ), 0.1, 5.0 ) );
        }
        vec3 bloom = texture2D( uBloom, uv ).rgb;
        /* glow and blur are made from the scene without smoke or fog, so lay those over them again */
        vec4 veil = texture2D( uVol, uv );
        col = mix( col, bloom, uBloomK * veil.a );

        col = mix( col, col * vec3( 0.12, 0.14, 0.24 ), min( 1.0, uBlink * 1.1 ) * smoothstep( -0.05, 0.3, r2 ) );
        float scopeMask = 1.0;
        if ( uScope > 0.001 ) {
          vec2 q = ( vUv - 0.5 ) * vec2( uAspect, 1.0 ) - uScopeAt; float r = length( q );
          float inside = 1.0 - smoothstep( uScopeR - 0.002, uScopeR + 0.002, r );
          vec3 soft = ( texture2D( uSoft, uv ).rgb * veil.a + veil.rgb ) * 0.34;
          vec2 eye = q + uScopeAt * 2.6; float shade = 1.0 - smoothstep( uScopeR * 0.80, uScopeR * 1.0, length( eye ) );
          float rim = smoothstep( uScopeR + 0.05, uScopeR + 0.046, r ) * ( 1.0 - inside );
          float glint = pow( max( 0.0, dot( normalize( q + 1e-5 ), normalize( vec2( -0.6, 0.8 ) ) ) ), 6.0 );
          vec3 body = vec3( 0.006 ) + vec3( 0.05, 0.055, 0.06 ) * glint * smoothstep( uScopeR + 0.05, uScopeR + 0.02, r );
          vec3 lens = col * mix( 0.05, 1.0, shade ) * 1.04 + vec3( 0.01, 0.02, 0.035 ) * smoothstep( uScopeR * 0.7, uScopeR, r );
          col = mix( col, mix( mix( soft, body, rim ), lens, inside ), uScope );
          scopeMask = 1.0 - uScope;
        }
        col *= uExposure * ( 1.0 + uFlash * 0.6 );
        col *= 1.0 - r2 * 0.42 * scopeMask;
        col = agx( col );
        col = col * uGain + uLift * ( 1.0 - col );
        float l = dot( col, vec3( 0.2126, 0.7152, 0.0722 ) );
        col = mix( vec3( l ), col, uSat * ( 1.0 - uDead * 0.85 ) * ( 1.0 - uSlow * 0.88 ) );
        /* the lines are white on the dark and ink on the sky */
        if ( uRush.x > 0.01 && uRushMix.z > 0.01 ) col = mix( col, mix( vec3( 1.0 ), vec3( 0.04, 0.05, 0.07 ), smoothstep( 0.4, 0.62, l ) ), streaks( ( vUv - 0.5 ) * vec2( uAspect, 1.0 ) ) * min( 1.0, 0.65 * uRushMix.z ) * scopeMask );
        float edge = smoothstep( 0.12, 0.62, length( c * vec2( 1.0, 0.92 ) ) );
        col = mix( col, col * vec3( 0.95, 0.3, 0.26 ) + vec3( 0.1, 0.0, 0.0 ) * l, edge * uHurt * 0.85 );
        col += vec3( 0.1, 0.28, 0.2 ) * edge * uHeal * 0.35;
        col *= 1.0 - edge * uSlow * 0.45;
        if ( uVeilAt.w > 0.0 ) col = mix( col, shroud( col, ( vUv - 0.5 ) * vec2( uAspect, 1.0 ), split ), uVeilAt.w );
        col += ( hash( vUv * 913.0 + fract( uTime ) ) - 0.5 ) * 0.022;
        gl_FragColor = vec4( pow( max( col, 0.0 ), vec3( 1.0 ) ), 1.0 );
      }`, {
      uScene: { value: null }, uAo: { value: null }, uVol: { value: null }, uBloom: { value: null }, uSoft: { value: null }, uExposure: { value: 1 }, uBloomK: { value: 0.06 }, uSat: { value: 1 }, uLift: { value: new THREE.Vector3() }, uGain: { value: new THREE.Vector3(1, 1, 1) }, uAspect: { value: 1 }, uTime: shared.uTime, uAoK: { value: 1 },
      uScope: { value: 0 }, uScopeAt: { value: new THREE.Vector2() }, uScopeR: { value: 0.43 }, uHurt: { value: 0 }, uHeal: { value: 0 }, uFlash: { value: 0 }, uBlink: { value: 0 }, uSpeed: { value: 0 }, uRush: { value: new THREE.Vector4() }, uRushMix: { value: new THREE.Vector3(1, 1, 1) }, uDead: { value: 0 }, uVeil: { value: new THREE.Vector4() }, uVeilAt: { value: new THREE.Vector4() }, uTint: { value: new THREE.Color() }, uSlow: { value: 0 },
    });
    this.setGraphics(graphics);
  }

  /** the last picture asked for, and how many times the settings have changed */ private last: [THREE.Scene, THREE.PerspectiveCamera] | null = null; private asked = 0;
  /** Only rebuilds what changed. It takes effect on the next frame, unless it needs other shaders: the game goes on with the ones it has until those are built. If `may` says no by then nothing changes, and it can be asked again without the wait. Says whether it was done. */
  async setGraphics(g: Graphics, may = () => true): Promise<boolean> {
    const n = ++this.asked, q = qualityOf(g); if (!this.last) { this.apply(q); return true; }
    const v = this.volume.material as THREE.ShaderMaterial, march = this.march(q), other = unfit(q.rays, q.rich, q.wear); if (march.STEPS !== v.defines.STEPS || "BEAMS" in march !== "BEAMS" in v.defines) other.set(v, march);
    const [scene, cam] = this.last; if (!other.size) { const { smoothing } = this.quality; this.apply(q); /* the card sets itself up afresh for these */ if (smoothing !== q.smoothing) void this.warm(scene, cam, []); return true; }
    const parts = rehearse(this.renderer, this.offstage(scene, cam), [scene]).filter((p) => other.has(p.material));
    await ready(this.renderer, parts.map((p) => ({ ...p, material: Object.create(p.material, { defines: { value: other.get(p.material) } }) as THREE.Material })));
    if (n !== this.asked || !may()) return false; this.apply(q); void this.warm(scene, cam, []); return true;
  }
  /** What the shader for the air is built with. Beams stay in it once they've been on. */
  private march(q: Quality): Record<string, string | number> { return { STEPS: q.fog, ...(q.rays > 0 || "BEAMS" in (this.volume.material as THREE.ShaderMaterial).defines ? { BEAMS: "" } : {}) }; }
  private apply(q: Quality) {
    const was = this.quality as Quality | undefined; this.quality = q; shared.uRelief.value = q.cracks; bits.share = q.bits; setSlant(this.renderer, q.floors); fire.uBlast.value = q.blasts; setRoomDetail(q.rooms); lookIn(q.rooms > 0); setLooks(q.rays, q.rich, q.wear); this.glow.visible = q.rays > 0; setSunRich(this.sunlight, q.rich);
    if (was?.shadows !== q.shadows) this.shadows = new SunShadows(this.renderer, q.shadows, this.shadows);
    const v = this.volume.material as THREE.ShaderMaterial, march = this.march(q);
    if (was?.fog !== q.fog || "BEAMS" in march !== "BEAMS" in v.defines) { v.defines = march; v.needsUpdate = true; }
    if (was?.sharpness !== q.sharpness || was.smoothing !== q.smoothing) this.resize(true);
  }

  private sunlight: readonly number[] = [1, 1, 1];
  setLook(l: Look, sun: readonly number[]) {
    this.sunlight = sun; setSun(sun); setSunRich(sun, this.quality.rich);
    const v = this.volume.material as THREE.ShaderMaterial, f = this.final.material as THREE.ShaderMaterial;
    v.uniforms.uDensity!.value = l.fogDensity; v.uniforms.uHeight!.value = l.fogHeight; v.uniforms.uShafts!.value = l.shafts; v.uniforms.uHaze!.value = l.haze ?? 0;
    v.uniforms.uFogTint!.value.set(...l.fogTint); v.uniforms.uSunCol!.value.set(...(sun as [number, number, number]));
    const gusts = l.gusts ?? 0, [wx, wz] = l.wind ?? (gusts ? [-6.8, -1.6] : [0.7, 0.35]); this.wind.set(wx, wz); v.uniforms.uDrift!.value = Math.max(l.drift ?? 0.7, gusts); /* sand blows in streaks, with less of it about in all */ v.uniforms.uEven!.value = 1 - 0.55 * gusts; v.uniforms.uMist!.value.y = l.mist ?? 6; v.uniforms.uBeyond!.value = l.fogDensity * (l.beyond ?? 1);
    f.uniforms.uExposure!.value = l.exposure; f.uniforms.uBloomK!.value = l.bloom; f.uniforms.uSat!.value = l.saturation;
    f.uniforms.uLift!.value.set(...l.lift); f.uniforms.uGain!.value.set(...l.gain);
  }
  /** which way the fog goes, in metres a second */ private wind = new THREE.Vector2(); private sky: unknown = null; private glow = sunGlow();
  /** Everything the air takes from a map that has just come in, and how far the wind has carried it by now. */
  private stir(scene: THREE.Scene) {
    const u = (this.volume.material as THREE.ShaderMaterial).uniforms, bg = scene.background;
    if (bg !== this.sky) {
      this.sky = bg; scene.add(this.glow); u.uRim!.value?.dispose(); u.uRim!.value = bg instanceof THREE.DataTexture ? horizonOf(bg, scene.backgroundRotation) : null;
      const { uGiR: { value: r }, uGiG: { value: g }, uGiB: { value: b } } = shared; u.uGiAll!.value?.dispose(); u.uGiAll!.value = r && g && b ? flatLight(r, g, b) : null;
      const y = waterline(scene); u.uMist!.value.x = y ?? HOLLOW; u.uMist!.value.z = y === null ? 0 : 1;
    }
    u.uRimK!.value = scene.backgroundIntensity;
    // banks lie longer the harder it blows, and the big drifts go slower than the banks in them, so the shape of it keeps changing
    const t = shared.uTime.value, blow = this.wind.length(), way = this.wind.angle(), c = Math.cos(way), n = Math.sin(way), long = 1 + Math.min(1, blow / 7);
    for (const [m, wide, pace] of [[u.uAirA!.value, NEAR_AIR[0], 1], [u.uAirB!.value, FAR_AIR[0], 0.6]] as const) m.set(c / (wide * long), n / (wide * long), -((blow * pace * t) / (wide * long)) % 1, -n / wide, c / wide, 0, 0, 0, 1);
  }
  setFlash(p: THREE.Vector3, k: number) {
    const v = this.volume.material as THREE.ShaderMaterial;
    v.uniforms.uFlashPos!.value.copy(p); v.uniforms.uFlashCol!.value.set(1, 0.7, 0.4).multiplyScalar(k);
  }

  /** Dots drawn for each of the page's own. About 1440p worth of them is plenty. */
  private dpr(w: number, h: number, sharpness: number) { return Math.min(Math.min(devicePixelRatio, 2) * sharpness, Math.sqrt(3.7e6 / (w * h))); }
  /** How many dots a sharpness draws in this window, as a share of what Full does. */
  dots(sharpness: number) { return (this.dpr(innerWidth, innerHeight, sharpness) / this.dpr(innerWidth, innerHeight, 1)) ** 2; }
  /** This graphics card and screen, by name. */
  get computer() { const gl = this.renderer.getContext(), more = gl.getExtension("WEBGL_debug_renderer_info"); return `${gl.getParameter(more ? more.UNMASKED_RENDERER_WEBGL : gl.RENDERER)}, ${globalThis.screen.width} by ${globalThis.screen.height}`; }
  /** draws at exactly this size, whatever the window is */ fixed: { w: number; h: number } | null = null;
  /** how big the canvas is on the page, as it was last told. Asking the page itself every frame makes it lay everything out on the spot */ private box: { w: number; h: number } | null = null;
  private measured() { const el = this.renderer.domElement; if (!this.box) { const box = (this.box = { w: el.clientWidth, h: el.clientHeight }); new ResizeObserver(() => { box.w = el.clientWidth; box.h = el.clientHeight; }).observe(el); } return this.box; }
  resize(force = false) {
    const { w: cw, h: ch } = this.measured(), w = cw || innerWidth, h = ch || innerHeight;
    const dpr = this.dpr(w, h, this.quality.sharpness);
    const W = this.fixed?.w ?? Math.max(2, Math.round(w * dpr)), H = this.fixed?.h ?? Math.max(2, Math.round(h * dpr));
    if (!force && this.size.x === W && this.size.y === H) return;
    this.size.set(W, H);
    this.renderer.setSize(W, H, false);
    for (const t of [this.hdr, this.before, this.aoA, this.aoB, this.vol, this.volB, this.fogMarch, ...this.mips, ...this.ups]) t?.dispose();
    const mk = (a: number, b: number, type: THREE.TextureDataType = THREE.HalfFloatType) => new THREE.WebGLRenderTarget(Math.max(1, a | 0), Math.max(1, b | 0), { type, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
    const { smoothing: samples } = this.quality, picture = () => { const t = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples, depthBuffer: true }); t.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedIntType); return t; };
    this.hdr = picture(); this.before = samples ? null : picture();
    this.aoA = mk(W / 2, H / 2); this.aoB = mk(W / 2, H / 2); this.vol = mk(W / 2, H / 2); this.volB = mk(W / 2, H / 2);
    // Only upsample when enough march pixels go away to pay for it.
    const airScale = Math.max(0.25, Math.sqrt((640 * 360) / (W * H)));
    this.fogMarch = airScale <= 3 / 8 ? mk(W * airScale, H * airScale) : null;
    const lift = (this.fogLift.material as THREE.ShaderMaterial).uniforms;
    lift.uTex!.value = this.fogMarch?.texture ?? null;
    if (this.fogMarch) lift.uStride!.value = this.vol.width / this.fogMarch.width;
    for (const t of [this.aoA, this.aoB]) t.texture.minFilter = t.texture.magFilter = THREE.LinearFilter;
    this.mips = []; this.ups = [];
    for (let i = 1; i <= 6; i++) { this.mips.push(mk(W >> i, H >> i)); if (i < 6) this.ups.push(mk(W >> i, H >> i)); }
  }

  private run(q: FullScreenQuad, target: THREE.WebGLRenderTarget | null) { this.renderer.setRenderTarget(target); q.render(this.renderer); }

  private holds = 0; /** the picture is standing still */ get held() { return this.holds > 0; }
  /** times the card, for whoever asks it to */ readonly clock: CardClock;
  /** How often each dot of the picture is looked at, to smooth its edges. */
  get samples() { return this.quality.smoothing; }
  /** Nothing new is drawn until this is over, or the page would wait for whatever isn't ready yet. */
  async hold<T>(until: () => Promise<T>) { this.holds++; try { return await until(); } finally { this.holds--; } }
  /** Somewhere to draw what nobody should see. While it's in use every pass takes part, also those the settings leave out. */ private aside: THREE.WebGLRenderTarget | null = null; private spare = new THREE.WebGLRenderTarget(16, 16, { depthBuffer: false });
  private offstage(scene: THREE.Scene, cam: THREE.PerspectiveCamera, more: THREE.Object3D[] = []) {
    const late = new THREE.Group(); if (more.length) late.add(...more); return () => { scene.add(late); this.aside = this.spare; try { this.draw(scene, cam, cam.position); } finally { this.aside = null; scene.remove(late); } };
  }
  /** Builds the shader of everything the scene can show, whatever is on the screen now, while the page carries on. `more` is what only turns up later. Without it, it's only what isn't hidden, by the settings as they are, which is all the menu shows. */
  async build(scene: THREE.Scene, cam: THREE.PerspectiveCamera, more: THREE.Object3D[] | null, tell?: (share: number) => void, still?: () => boolean) {
    const first = scene.background !== this.sky; this.stir(scene); const parts = rehearse(this.renderer, this.pass(scene, cam, more), [scene, ...(more ?? [])], !!more);
    // three made the sky's cube from a picture nobody drew, and has to forget it
    if (first && scene.background instanceof THREE.Texture) scene.background.dispose();
    await ready(this.renderer, parts, tell, still); return parts;
  }
  /** Sends the card the pictures for what `build` gave back. The game can go on meanwhile. */
  hang(parts: Part[], tell?: (share: number) => void, still?: () => boolean) { return hang(this.renderer, parts, tell, still); }
  /** Sends the card everything `build` built shaders for, a little at a time. The picture stands still meanwhile, but the page doesn't. */
  warm(scene: THREE.Scene, cam: THREE.PerspectiveCamera, more: THREE.Object3D[] | null, tell?: (share: number) => void, still?: () => boolean) { return this.hold(() => warm(this.renderer, this.pass(scene, cam, more), scene, more ?? [], tell, still, !!more)); }
  private pass(scene: THREE.Scene, cam: THREE.PerspectiveCamera, more: THREE.Object3D[] | null) { return more ? this.offstage(scene, cam, more) : () => this.draw(scene, cam, cam.position); }
  render(scene: THREE.Scene, cam: THREE.PerspectiveCamera, focus: THREE.Vector3) { if (this.holds) return; this.last = [scene, cam]; const timed = this.clock.start(); this.draw(scene, cam, focus); if (timed) this.clock.stop(); }
  private draw(scene: THREE.Scene, cam: THREE.PerspectiveCamera, focus: THREE.Vector3) {
    const r = this.renderer, U = (q: FullScreenQuad) => (q.material as THREE.ShaderMaterial).uniforms;
    r.info.reset();
    this.resize();
    const { x: W, y: H } = this.size;
    this.shadows.renderDynamic(scene, focus);
    if (this.before) [this.hdr, this.before] = [this.before, this.hdr];
    r.setRenderTarget(this.hdr); setView(cam);
    // The shadow pass already updated the same scene graph for this frame.
    const auto = scene.matrixWorldAutoUpdate;
    scene.matrixWorldAutoUpdate = false;
    try { r.render(scene, cam); } finally { scene.matrixWorldAutoUpdate = auto; }
    setSeen(cam, this.hdr, this.quality.reflections);

    const inv = U(this.ao).uInvProj!.value as THREE.Matrix4;
    inv.copy(cam.projectionMatrixInverse);
    (U(this.ao).uInvView!.value as THREE.Matrix4).copy(cam.matrixWorld);
    U(this.ao).uDepth!.value = this.hdr.depthTexture;
    (U(this.ao).uProj!.value as THREE.Matrix4).copy(cam.projectionMatrix);
    U(this.ao).uRes!.value.set(this.aoA.width, this.aoA.height);
    if (this.quality.corners || this.aside) {
      this.run(this.ao, this.aoA);
      U(this.aoBlur).uTex!.value = this.aoA.texture; U(this.aoBlur).uDir!.value.set(1 / this.aoA.width, 0); this.run(this.aoBlur, this.aoB);
      U(this.aoBlur).uTex!.value = this.aoB.texture; U(this.aoBlur).uDir!.value.set(0, 1 / this.aoA.height); this.run(this.aoBlur, this.aoA);
    }
    this.stir(scene); U(this.volume).uBeams!.value = this.quality.rays * (1 - 0.7 * screen.scope); U(this.volume).uCam!.value.setFromMatrixPosition(cam.matrixWorld);
    const smokeEnd = this.smoke.findLastIndex((cloud) => cloud.w > 0) + 1;
    U(this.volume).uSmokeEnd!.value = smokeEnd;
    const march = smokeEnd ? this.vol : this.fogMarch ?? this.vol, blur = U(this.volBlur);
    this.run(this.volume, march);
    if (march === this.vol) {
      blur.uTex!.value = this.vol.texture; blur.uDir!.value.set(1 / this.vol.width, 0);
      this.run(this.volBlur, this.volB);
    } else this.run(this.fogLift, this.volB);
    blur.uTex!.value = this.volB.texture; blur.uDir!.value.set(0, 1 / this.vol.height);
    this.run(this.volBlur, this.vol);

    let src: THREE.Texture = this.hdr.texture, sw = W, sh = H;
    this.mips.forEach((m, i) => {
      U(this.down).uTex!.value = src; U(this.down).uTexel!.value.set(1 / sw, 1 / sh); U(this.down).uFirst!.value = i === 0 ? 1 : 0;
      this.run(this.down, m); src = m.texture; sw = m.width; sh = m.height;
    });
    for (let i = this.ups.length - 1; i >= 0; i--) {
      U(this.up).uTex!.value = src; U(this.up).uAdd!.value = this.mips[i]!.texture; U(this.up).uTexel!.value.set(1 / sw, 1 / sh);
      this.run(this.up, this.ups[i]!); src = this.ups[i]!.texture; sw = this.ups[i]!.width; sh = this.ups[i]!.height;
    }
    const f = U(this.final);
    f.uScene!.value = this.hdr.texture; f.uAo!.value = this.aoA.texture; f.uAoK!.value = this.quality.corners; f.uVol!.value = this.vol.texture; f.uBloom!.value = this.ups[0]!.texture; f.uSoft!.value = this.ups[2]!.texture;
    f.uAspect!.value = W / H; f.uScope!.value = screen.scope; f.uScopeAt!.value.set(screen.scopeX, screen.scopeY); f.uScopeR!.value = screen.scopeRadius;
    f.uHurt!.value = screen.hurt; f.uHeal!.value = screen.heal; f.uFlash!.value = screen.flash; /* the tape hears how dark it is as this too */ f.uBlink!.value = screen.veil ? 0 : screen.blink; f.uSpeed!.value = screen.speed; f.uRush!.value.set(screen.rush, screen.rushX, screen.rushY, screen.rushSeed); f.uRushMix!.value.set(screen.rushFringe, screen.rushBlur, screen.rushLines); f.uDead!.value = screen.dead; f.uSlow!.value = screen.slow;
    const v = screen.veil; if (v) { f.uVeil!.value.set(v.drain, v.close, v.rush, v.tear); f.uVeilAt!.value.set(v.x, v.y, v.flow, v.k); f.uTint!.value.copy(screen.tint).convertLinearToSRGB(); } else f.uVeilAt!.value.w = 0;
    this.run(this.final, this.aside);
  }
}
