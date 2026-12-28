import * as THREE from "three";
import { LEVEL } from "../world/surfaces";

/** The second lie of the scan on ground you can look across: where it shows, from 0 to 1, and how it's turned. `LAND` in world.ts paints with the same two. */
export const LIE = {
  pick: "smoothstep( 0.4, 0.6, spmNoise( vSpmPos * 0.21 + 3.0 ) * 0.6 + spmNoise( vSpmPos * 0.83 ) * 0.4 )",
  turn: (v: string) => `( vec2( 0.788 * ${v}.x - 0.616 * ${v}.y, 0.616 * ${v}.x + 0.788 * ${v}.y ) * 0.57 )`,
};
/** Metres off where cracks start to sink in, and where they're fully there. A scope never sees them come and go, as it's far past both. */
const FAR = 14, NEAR = 7;

/** Steps written out one after another. A loop in here cost a whole millisecond a frame on an M1, even on ground too far off to run it, and this a quarter of one. */
const times = (n: number, step: (i: number) => string) => Array.from({ length: n }, (_, i) => step(i)).join("\n    ");

let grain: THREE.DataTexture | null = null;
/** Four smooth noises side by side, CELLS bumps to a repeat. Cheaper to look up than to work out, and a cliff wants a dozen. */
const CELLS = 32;
function noises() {
  if (grain) return grain; const N = 256, at = Array.from({ length: CELLS * CELLS * 4 }, (_, i) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }), px = new Uint8Array(N * N * 4), ease = (t: number) => t * t * (3 - 2 * t);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = (x / N) * CELLS, v = (y / N) * CELLS, i = Math.floor(u), j = Math.floor(v), f = ease(u - i), g = ease(v - j), get = (a: number, b: number, c: number) => at[((b % CELLS) * CELLS + (a % CELLS)) * 4 + c]!;
    for (let c = 0; c < 4; c++) px[(y * N + x) * 4 + c] = 255 * ((get(i, j, c) * (1 - f) + get(i + 1, j, c) * f) * (1 - g) + (get(i, j + 1, c) * (1 - f) + get(i + 1, j + 1, c) * f) * g);
  }
  grain = new THREE.DataTexture(px, N, N); grain.wrapS = grain.wrapT = THREE.RepeatWrapping; grain.minFilter = grain.magFilter = THREE.LinearFilter; grain.needsUpdate = true; return grain;
}

/**
 * Hills take their scan from straight above, which would smear down a cliff. Where it's steep, and the scan does lie that way, it comes from the side instead, whichever of the two faces it best.
 * One more look at the scan either hides the seam between two sides or, away from seams, lays it again at five times the size, so no patch is seen to repeat up a cliff. Then beds of rock, stains and long cracks.
 */
const BLUFF = /* glsl */ `
  { vec3 n = abs( normalize( vSpmN ) ), px = dFdx( vSpmPos ), py = dFdy( vSpmPos ); vec2 off = abs( vMapUv * uTile - vSpmPos.xz );
    rlSteep = smoothstep( 0.86, 0.68, n.y ); rlBare = smoothstep( 0.66, 0.4, n.y ); rlAcross = n.x > n.z ? vSpmPos.z : vSpmPos.x;
    if ( n.y < 0.88 && max( off.x, off.y ) < 0.03 ) {
      rlHung = true; vec4 g = rlNoise( vec2( vSpmPos.x + vSpmPos.z * 0.7, vSpmPos.y ) * 0.3 ); float j = g.r - 0.5; /* at a cliff's edge the shading leans back further than the rock does */ vec3 face = cross( px, py ), w = vec3( n.x, min( n.y, abs( face.y ) / max( length( face ), 1e-9 ) + 0.12 ) * 0.85, n.z ) + vec3( j, 0.0, -j ) * 0.2;
      int a = w.y > max( w.x, w.z ) ? 1 : w.x > w.z ? 0 : 2, b = a == 1 ? ( w.x > w.z ? 0 : 2 ) : w.y > min( w.x, w.z ) ? 1 : 2 - a;
      float apart = w[ a ] - w[ b ], away = smoothstep( 12.0, 60.0, length( vViewPosition ) ), pick = smoothstep( 0.35, 0.65, g.g );
      rlUv = rlSide( a, vSpmPos ); rlDx = rlSide( a, px ); rlDy = rlSide( a, py ); rlFlat = smoothstep( 0.24, 0.0, apart );
      if ( apart < 0.24 ) { rlTo = rlSide( b, vSpmPos ); rlToLod = rlSharp( rlSide( b, px ), rlSide( b, py ) ); rlMore = 0.5 * rlFlat; }
      else { rlTo = vec2( 0.955 * rlUv.x - 0.296 * rlUv.y, 0.296 * rlUv.x + 0.955 * rlUv.y ) * 0.21 + 0.61; rlToLod = rlSharp( rlDx, rlDy ) - 2.25; rlMore = smoothstep( 0.24, 0.4, apart ) * rlSteep * mix( 0.45 * pick, 0.4 + 0.5 * pick, away ); }
    } }`;
const BEDS = (land: boolean) => /* glsl */ `
  if ( rlMore > 0.003 ) diffuseColor.rgb = mix( diffuseColor.rgb, diffuse * textureLod( map, rlTo, rlToLod ).rgb, rlMore );
  if ( rlSteep * uSlopes > 0.01 ) {${land ? `
    /* nothing green holds on to a cliff */ diffuseColor.rgb = mix( diffuseColor.rgb, dot( diffuseColor.rgb, vec3( 0.3, 0.5, 0.2 ) ) * vec3( 1.42, 1.16, 0.86 ), rlBare * min( 1.0, uSlopes * 3.0 ) * 0.85 );` : ""}
    float k = rlSteep * uSlopes; vec4 broad = rlNoise( vec2( rlAcross, vSpmPos.y ) * 0.06 ); float y = vSpmPos.y + broad.r * 6.0;
    vec4 fine = rlNoise( vec2( rlAcross * 0.05, y * 1.5 ) ); float bed = rlNoise( vec2( rlAcross * 0.02, y * 0.36 ) ).r * 0.6 + fine.g * 0.4, run = smoothstep( 0.52, 0.85, rlNoise( vec2( rlAcross * 0.5, vSpmPos.y * 0.04 ) ).b );
    /* a long crack here and there, six metres apart at the closest, wandering and open only part of the way */
    float across = rlAcross / 6.0 + ( broad.g - 0.5 ) * 1.6 + ( fine.b - 0.5 ) * 0.14, nth = floor( across );
    float split = smoothstep( 0.24, 0.03, abs( across - nth - mix( 0.25, 0.75, fract( nth * 0.618 ) ) ) * 6.0 ) * smoothstep( 0.5, 0.66, broad.a + fract( nth * 0.381 + 0.1 ) * 0.8 - 0.5 ) * ( 1.0 - rlFlat );
    diffuseColor.rgb *= mix( vec3( 1.0 ), mix( vec3( 0.64, 0.63, 0.64 ), vec3( 1.28, 1.23, 1.15 ), smoothstep( 0.25, 0.75, bed ) ) * mix( vec3( 0.88, 0.94, 1.0 ), vec3( 1.1, 1.03, 0.94 ), broad.r ), k ) * ( 1.0 - k * ( 0.26 * run + 0.55 * split ) );
  }`;

const HEAD = (land: boolean, slopes: boolean) => /* glsl */ `
  uniform float uRelief; uniform float uDeep;
  /* which size of the picture suits a dot this big */
  float rlSharp( vec2 x, vec2 y ) { return 0.25 * log2( max( dot( x, x ) * dot( y, y ), 1e-24 ) ) + 10.0; }${slopes ? `
  uniform sampler2D uNoises; vec4 rlNoise( vec2 p ) { return textureLod( uNoises, p / ${CELLS}.0, 0.0 ); }
  uniform float uTile; uniform float uSlopes; float rlSteep = 0.0, rlMore = 0.0, rlFlat = 0.0, rlBare = 0.0, rlAcross = 0.0; bool rlHung = false; vec2 rlTo; float rlToLod = 0.0;
  vec2 rlSide( int a, vec3 p ) { return ( a == 0 ? p.zy : a == 1 ? p.xz : p.xy ) / uTile; }` : ""}
  vec2 rlUv, rlDx, rlDy; vec3 rlU, rlV; float rlOn = 0.0, rlLod = 0.0, rlHigh = 0.0, rlDark = 1.0, rlPick = 0.0; bool rlMoved = false;
  /* saying how the scan runs across the screen costs several times what leaving it to the card does, so only where it was moved */
  vec4 rlLook( sampler2D m, vec2 uv ) { if ( rlMoved ) return textureGrad( m, rlUv, rlDx, rlDy ); return texture2D( m, uv ); }
  float rlAt( vec2 p ) { return textureLod( roughnessMap, ${land ? `rlPick > 0.5 ? ${LIE.turn("p")} + 0.37 : p, rlPick > 0.5 ? rlLod - 0.8 : rlLod` : "p, rlLod"} ).b; }
  /* how far the scan slides under you for each metre you go along w */
  vec2 rlAlong( vec3 w ) { return vec2( dot( rlU, w ), dot( rlV, w ) ); }
  /* how much of the sun gets down to here past the edges round it */
  float rlSun( vec3 sun, vec3 n ) {
    float up = dot( n, sun ); if ( uRelief < 0.9 || rlOn <= 0.0 || up <= 0.02 ) return 1.0;
    vec2 go = rlAlong( sun ) / max( up, 0.22 ) * uDeep * rlOn; float over = 0.0;
    ${times(4, (i) => { const d = (i + 1) ** 2 * 0.028; return `over = max( over, ( rlAt( rlUv + go * ${d.toFixed(3)} ) - rlHigh - ${d.toFixed(3)} ) / ${(0.05 + d * 0.35).toFixed(4)} );`; })}
    return 1.0 - 0.85 * rlOn * smoothstep( 0.0, 1.0, over );
  }
`;

/** Leaves and grass have no straight edge to break if a step skips it, so fewer do. */
const MARCH = (land: boolean, slopes: boolean, steps = land && slopes ? 9 : 16) => /* glsl */ `
  rlUv = vMapUv; rlDx = dFdx( vMapUv ); rlDy = dFdy( vMapUv );${land ? ` rlPick = ${LIE.pick};` : ""}${slopes ? BLUFF : ""}${land && slopes ? " if ( rlHung ) rlPick *= 1.0 - rlSteep;" : ""}
  { vec3 dx = dFdx( - vViewPosition ), dy = dFdy( - vViewPosition ); float off = length( vViewPosition ); rlOn = uRelief > 0.0 ? smoothstep( ${FAR.toFixed(1)}, ${NEAR.toFixed(1)}, off ) : 0.0; rlMoved = rlOn > 0.0${slopes ? " || rlHung" : ""};
    if ( rlMoved ) {
      vec3 n = normalize( vNormal ) * ( gl_FrontFacing ? 1.0 : -1.0 ), a = cross( dy, n ), b = cross( n, dx ); float area = dot( dx, a );
      area = abs( area ) < 1e-12 ? 1e-12 : area; rlU = ( a * rlDx.x + b * rlDy.x ) / area; rlV = ( a * rlDx.y + b * rlDy.y ) / area;
      if ( rlOn > 0.0 ) {
        vec3 v = vViewPosition / off; rlLod = rlSharp( rlDx, rlDy );
        /* a line of sight this shallow would slide a long way, so past here it slides no further */
        float up = max( dot( n, v ), 0.0 ); vec2 go = rlAlong( v ) / max( up, 0.24 ) * uDeep * rlOn;
        float each = 1.0 / ceil( mix( ${steps}.0, 6.0, up ) * uRelief ), at = 1.0, h = rlAt( rlUv + go * ${(1 - LEVEL).toFixed(2)} ), was = h - 1.0;
        ${times(steps, () => `if ( h < at ) { was = h - at; at -= each; h = rlAt( rlUv + go * ( at - ${LEVEL.toFixed(2)} ) ); }`)}
        float past = h - at; at += each * past / max( past - was, 1e-4 );
        rlUv += go * ( at - ${LEVEL.toFixed(2)} ); rlHigh = rlAt( rlUv ); float mine = rlLod; rlLod = max( mine + 3.0, 4.5 );
        rlDark = 1.0 - rlOn * clamp( ( rlAt( rlUv ) - rlHigh ) * 2.2 - 0.12, 0.0, 0.62 ) * smoothstep( 0.0, 0.022, uDeep ); rlLod = mine;
      } } }
`;
const C = THREE.ShaderChunk, look = (chunk: string, map: string, uv: string) => chunk.replace(`texture2D( ${map}, ${uv} )`, `rlLook( ${map}, ${uv} )`);

/**
 * Gives a scan real depth close by: each dot walks down its line of sight until it meets the heights in the blue of the `arm` picture, and takes its colour, bumps and shine from there. What's sunk is darker, and edges keep the sun off what's beside them.
 * Only the picture moves. The triangles, and so feet, bullets and marks, stay where they are, on the scan's usual face.
 * @param deep metres from its highest bump to its deepest crack
 * @param land the scan lies twice, see `LIE`
 * @param slopes how far cliffs of it break into beds and cracks, for ground that hills are made of. Then it needs `tile` too, metres to one repeat
 */
export function relief(m: THREE.MeshStandardMaterial, { deep, land = false, slopes, tile }: { deep: number; land?: boolean; slopes?: number; tile: number }) {
  const base = m.onBeforeCompile, key = m.customProgramCacheKey(), hills = slopes !== undefined;
  m.onBeforeCompile = (s, r) => {
    base.call(m, s, r); Object.assign(s.uniforms, { uDeep: { value: deep }, ...(hills ? { uTile: { value: tile }, uSlopes: { value: slopes }, uNoises: { value: noises() } } : {}) });
    const lie = `if ( rlPick > 0.01 ) { vec3 o = textureGrad( normalMap, ${LIE.turn("rlUv")} + 0.37, ${LIE.turn("rlDx")}, ${LIE.turn("rlDy")} ).xyz * 2.0 - 1.0; o.xy = vec2( 0.788 * o.x + 0.616 * o.y, 0.788 * o.y - 0.616 * o.x ) * 0.57; mapN = mix( mapN, normalize( o ), rlPick ); }`;
    s.fragmentShader = s.fragmentShader
      .replace("#include <clipping_planes_pars_fragment>", `#include <clipping_planes_pars_fragment>${HEAD(land, hills)}`)
      .replace("#include <map_fragment>", `${MARCH(land, hills)}${look(C.map_fragment, "map", "vMapUv")}${hills ? BEDS(land) : ""}
        diffuseColor.rgb *= mix( 1.0, rlDark, 0.6 );
`)
      .replace("#include <roughnessmap_fragment>", look(C.roughnessmap_fragment, "roughnessMap", "vRoughnessMapUv"))
      .replace("#include <normal_fragment_maps>", `${hills ? "if ( rlHung ) { float k = inversesqrt( max( dot( rlU, rlU ), dot( rlV, rlV ) ) ); tbn[ 0 ] = rlU * k; tbn[ 1 ] = rlV * k; }\n" : ""}${look(C.normal_fragment_maps, "normalMap", "vNormalMapUv").replace("mapN.xy *= normalScale;", `${land ? lie : ""}${hills ? " mapN.xy *= 1.0 - rlFlat;" : ""} mapN.xy *= normalScale;`)}`)
      // the same dot of the same picture the shine came from
      .replace("#include <aomap_fragment>", C.aomap_fragment.replace("texture2D( aoMap, vAoMapUv ).r", "texelRoughness.r").replace("* aoMapIntensity + 1.0;", "* aoMapIntensity + 1.0; ambientOcclusion *= rlDark;"))
      .replace("directLight.color *= spmLit;", "if ( spmLit > 0.0 ) spmLit *= rlSun( directLight.direction, nonPerturbedNormal ); directLight.color *= spmLit;");
  };
  m.customProgramCacheKey = () => `relief${land}${hills}${key}`;
}
