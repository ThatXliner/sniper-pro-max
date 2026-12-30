import * as THREE from "three";
import type { Block } from "../engine/world";
import { LAYER, NOISE_GLSL, lit } from "../engine/lighting";
import { seen } from "../engine/water";
import type { Fx } from "./fx";
import { WALL, grown, middle, since, stand, type Part, type Plan } from "./wall";

/** Parts it can draw for each side: a full team with two walls up each. */
const MOST = 64, WHOLE = new THREE.Color(0xa8d8f6), PALE = new THREE.Color(0xdcefff), WORN = new THREE.Color(0xf4fbff);
/** One block of ice, a metre each way and standing on the origin: rough sides and a broken top, so a row of them doesn't look poured. */
function slab() {
  const g = new THREE.BoxGeometry(1, 1, 1, 4, 5, 1).translate(0, 0.5, 0), p = g.attributes.position!, rough = (x: number, y: number, z: number) => { const s = Math.sin(x * 37.1 + y * 91.7 + z * 53.3) * 43758.5; return s - Math.floor(s) - 0.5; };
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), edge = Math.abs(x) > 0.49; p.setXYZ(i, x, y > 0.99 ? 1 - Math.abs(rough(x, 0, 0)) * 0.12 : y, z * (1 + (edge || y < 0.01 ? 0 : rough(x, y, 0) * 0.5))); }
  const flat = g.toNonIndexed(); flat.computeVertexNormals(); return flat;
}
const VEINS = /* glsl */ `{ float broad = spmNoise( vSpmPos * 1.7 ), vein = abs( spmNoise( vSpmPos * vec3( 4.2, 1.3, 4.2 ) + 3.0 ) - 0.5 ); diffuseColor.rgb *= mix( 0.7, 1.08, broad ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.97, 0.99, 1.0 ), smoothstep( 0.03, 0.0, vein ) * 0.7 ); }`;
/**
 * The shape of a part of your own side's ice, shared by both of its passes: where it is, how high up and how far from its ends, and the ragged crest and ends hacked out of it, in flat facets as chipped ice breaks.
 * `vJoin` is where a neighbour stands against each side, foot to top in metres, so a seam there is dropped and only the ends of the wall and the sides of a gap get an edge.
 * Then how much light gets through: crossing the slab it loses red first, so the longer the way through, the deeper the blue.
 */
const SHAPE = /* glsl */ `
    vec3 p = vSpmPos, n = normalize( vSpmN ), eye = cameraPosition - p; float up = vSpmObj.y * vTall, under = vTall - up, x = vSpmObj.x;
    vec2 by = x < 0.0 ? vJoin.xy : vJoin.zw; float joined = step( by.x, up + 0.01 ) * step( up - 0.01, by.y ), side = step( 0.5, abs( vSpmObjN.x ) ), top = step( 0.5, vSpmObjN.y );
    if ( side * joined > 0.5 ) discard;
    vec2 uv = top > 0.5 ? p.xz : vec2( dot( p.xz, normalize( vec2( -n.z, n.x ) ) ), p.y );
    float jag = -1.0, rag = -1.0;
    if ( top < 0.5 && under < 0.4 ) { float a = uv.x * 3.1, c = floor( a ), b = uv.x * 11.0, d = floor( b );
      jag = mix( spmHash( vec3( c, 4.0, 1.0 ) ), spmHash( vec3( c + 1.0, 4.0, 1.0 ) ), a - c ) * 0.75 + mix( spmHash( vec3( d, 9.0, 1.0 ) ), spmHash( vec3( d + 1.0, 9.0, 1.0 ) ), b - d ) * 0.25;
      if ( side < 0.5 && under < 0.26 * jag - 0.03 ) discard; }
    if ( joined < 0.5 && top < 0.5 && ( side > 0.5 || abs( x ) > 0.44 ) ) { float a = p.y * 5.0, c = floor( a ), b = p.y * 14.0, d = floor( b ), e = sign( x ) * 3.0;
      rag = mix( spmHash( vec3( c, e, 2.0 ) ), spmHash( vec3( c + 1.0, e, 2.0 ) ), a - c ) * 0.7 + mix( spmHash( vec3( d, e, 6.0 ) ), spmHash( vec3( d + 1.0, e, 6.0 ) ), b - d ) * 0.3;
      if ( side < 0.5 && 0.5 - abs( x ) < 0.05 * rag - 0.006 ) discard; }
    vec3 into = -normalize( eye ); float way = min( vDeep / max( abs( dot( into, n ) ), 0.3 ), 3.3 ); vec3 through = exp( -vec3( 0.9, 0.26, 0.1 ) * way );`;
/**
 * Your own side's ice, drawn over what's behind it once the first pass has tinted that: frost grown up from its foot, a frosted crest and top, cracks and bubbles inside, cloud in streaks, and the sky caught in its wet faces.
 * Noise is in world space so the parts run on into each other. The sheet can fill the screen, so each kind of noise is only worked out where it shows.
 */
const CLEAR = /* glsl */ `
  float iceFrost, iceGlint = 0.0; vec4 iceBend = vec4( 0.0 ); { ${SHAPE}
    float crest = jag < 0.0 ? 0.0 : smoothstep( 0.09 + 0.28 * jag, 0.0, under ), foot = 0.0, edge = rag < 0.0 ? 0.0 : max( side, smoothstep( 0.035 + 0.02 * rag, 0.0, 0.5 - abs( x ) ) ), frost = 0.6, lines = 0.0, far = smoothstep( 4.0, 24.0, length( eye ) );
    if ( up < 1.05 ) foot = pow( smoothstep( 0.25 + 0.8 * spmNoise( vec3( uv.x * 1.2, 0.0, 5.0 ) ), 0.0, up ), 1.5 );
    iceFrost = max( max( foot, crest * 0.85 ), max( edge * 0.7, top ) );
    vec3 q = mat3( 0.8, 0.36, -0.48, -0.6, 0.48, -0.64, 0.0, 0.8, 0.6 ) * p;
    if ( iceFrost > 0.01 && far < 0.99 ) frost = smoothstep( 0.38, 0.75, spmNoise( q * 11.0 ) * 0.5 + spmNoise( q * 29.0 + 3.1 ) * 0.3 + spmNoise( q * 71.0 + 7.7 ) * 0.2 );
    if ( top < 0.5 && up < 1.3 && far < 0.99 ) { float some = smoothstep( 0.5, 0.68, spmNoise( q * 2.6 + 1.3 ) );
      if ( some > 0.0 ) { vec2 c = uv * vec2( 4.0, 5.5 ), cell = floor( c ), f = c - cell; float d1 = 8.0, d2 = 8.0;
        for ( int j = -1; j <= 1; j++ ) for ( int i = -1; i <= 1; i++ ) { vec2 g = vec2( i, j ), o = vec2( spmHash( vec3( cell + g, 1.7 ) ), spmHash( vec3( cell + g, 5.3 ) ) ); float d = length( g + o - f ); if ( d < d1 ) { d2 = d1; d1 = d; } else if ( d < d2 ) d2 = d; }
        lines = smoothstep( 0.05, 0.0, d2 - d1 ) * some * 0.16 * smoothstep( 1.3, 0.3, up ) * ( 1.0 - far ); } }
    /* far off the grain is finer than a dot, so it's drawn as what it averages to, and the sheet as a little thicker so it's still there */
    float rim = pow( 1.0 - abs( dot( normalize( eye ), n ) ), 4.0 ), fine = mix( frost, 0.6, far );
    /* metres to the rim: the open ends, the sides of a gap, the foot and the crest. A line drawn there is kept a couple of dots wide, so from afar the wall still has an outline */
    float dot1 = length( fwidth( p ) ), toEnd = joined > 0.5 || top > 0.5 ? 9.0 : side > 0.5 ? 0.0 : ( 0.5 - abs( x ) ) * vWide, toRim = min( toEnd, min( up, under ) ), away = smoothstep( 4.0, 14.0, length( eye ) );
    float line = smoothstep( max( 0.035, 3.0 * dot1 ), 0.0, toRim ) * away;
    /* the face was melted and froze again, so it's lumpy: what's seen through the rim wobbles, and the sky shines off it in runs */
    float lump = sin( dot( p, vec3( 3.1, 4.7, 2.3 ) ) ) + 0.6 * sin( dot( p, vec3( -7.3, 5.9, 6.1 ) ) ) + 0.35 * sin( dot( p, vec3( 11.0, -13.0, 9.0 ) ) );
    /* the middle is where you aim, so nothing in it is moved. The rim is a lens: a band along it shows what lies past the edge, mirrored, blown up at the very edge and squeezed further in, through as much ice as the rest.
       That's last frame's picture, which has this ice in it, so the band only ever looks past the rim, and not even there where it finds ice: the ice leaves its mark in that picture's alpha. Drawn from its own picture, the ice would feed on itself */
    float band = clamp( 12.0 * dot1, 0.55, 0.75 ), lens = 0.0;
    if ( toRim < band && top + side < 0.5 ) { float s = toRim / band, eEnd = pow( max( 1.0 - toEnd / band, 0.0 ), 2.0 ), eFoot = pow( max( 1.0 - up / band, 0.0 ), 2.0 ), eTop = pow( max( 1.0 - under / band, 0.0 ), 2.0 );
      vec3 past = sign( x ) * vAlong * eEnd + vec3( 0.0, eTop - eFoot, 0.0 ); lens = 1.0 - smoothstep( 0.72, 1.0, s );
      if ( dot( past, past ) > 1e-4 ) { past = normalize( past ); vec3 aside = normalize( cross( past, n ) ) * band * 0.07 * lump * s;
        /* red and blue barely part, a dot or so at the sharpest edges: ice doesn't throw rainbows */
        vec3 k = clamp( s + vec3( -1.0, 0.0, 1.0 ) * ( 0.3 + 0.4 * s ) * dot1 / band, 0.0, 1.0 ), reach = band * ( k + ( 0.02 + 0.3 * k + k * k ) * ( 1.0 + 0.18 * lump ) );
        vec4 r = uSeenFrom * vec4( p + aside + past * reach.x, 1.0 ), g = uSeenFrom * vec4( p + aside + past * reach.y, 1.0 ), b = uSeenFrom * vec4( p + aside + past * reach.z, 1.0 );
        if ( r.w > 0.0 && b.w > 0.0 ) { vec2 ur = r.xy / r.w * 0.5 + 0.5, ug = g.xy / g.w * 0.5 + 0.5, ub = b.xy / b.w * 0.5 + 0.5, edge = min( min( ur, ub ), 1.0 - max( ur, ub ) );
          vec4 sr = textureLod( uSeen, ur, 0.0 ), sg = textureLod( uSeen, ug, 0.0 ), sb = textureLod( uSeen, ub, 0.0 );
          iceBend = vec4( min( vec3( sr.r, sg.g, sb.b ), vec3( 2.5 ) ) * through * mix( 1.15, 0.92, s ), 0.92 * lens * smoothstep( 0.0, 0.02, min( edge.x, edge.y ) ) * smoothstep( 0.6, 0.95, min( sg.a, min( sr.a, sb.a ) ) ) ); } }
      /* a wet line along the very edge, bright on some chips of it and dull on others */
      iceGlint = smoothstep( max( 0.03, 1.4 * dot1 ), 0.0, toRim ) * ( 0.6 + 0.4 * max( eTop, eEnd ) ) * ( 0.35 + 1.3 * spmHash( vec3( floor( ( uv.x + p.y ) * 14.0 ), 3.0, 5.0 ) ) ); }
    /* inside: cloud in streaks, and a few fracture sheets and streams of bubbles. Each is found where the line of sight reaches its depth, so it sits inside the slab and slides as you move.
       Kept sparse, gone where you look at the face too slant to see into it, and all of it only ever shows what's behind fainter, never somewhere else */
    float cloud = 0.0, inner = 0.0;
    if ( top + side < 0.5 ) { float deeper = max( dot( into, -n ), 0.25 ); vec2 at = vec2( uv.x, p.y ), slope = vec2( dot( into, vAlong ), into.y ) / deeper, mid = at + slope * 0.5 * vDeep;
      float gate = spmNoise( vec3( mid.x * 0.9, mid.y * 0.22, 7.0 ) ); cloud = smoothstep( 0.5, 0.85, gate );
      if ( far < 0.99 ) {
        /* fracture sheets: a broken net of straight cracks, as ice splits, catching the light along their faces */
        for ( int i = 0; i < 2; i++ ) { float f = float( i ); vec2 c = ( at + slope * vDeep * ( 0.3 + 0.4 * f ) ) * 1.4; float some = smoothstep( 0.6, 0.72, f > 0.5 ? 1.0 - gate : gate * 1.25 - 0.25 );
          if ( some > 0.0 ) { vec2 cell = floor( c ), w = c - cell, id1 = cell, id2 = cell; float d1 = 8.0, d2 = 8.0;
            for ( int j = -1; j <= 1; j++ ) for ( int k = -1; k <= 1; k++ ) { vec2 g = vec2( k, j ), o = vec2( spmHash( vec3( cell + g, 2.1 + f ) ), spmHash( vec3( cell + g, 6.7 + f ) ) ); float d = length( g + o - w );
              if ( d < d1 ) { d2 = d1; id2 = id1; d1 = d; id1 = cell + g; } else if ( d < d2 ) { d2 = d; id2 = cell + g; } }
            /* only some of the net is split, each crack as bright as it happens to face the light */
            float which = spmHash( vec3( id1 + id2, 31.0 + f ) );
            inner += some * step( 0.6, which ) * ( 0.5 + 1.2 * ( which - 0.6 ) ) * ( smoothstep( max( 0.02, 2.0 * dot1 ), 0.0, d2 - d1 ) + 0.12 * smoothstep( 0.15, 0.0, d2 - d1 ) ); } }
        /* bubbles, half a centimetre or so across, trailing up in streams */
        float stream = smoothstep( 0.7, 0.8, spmNoise( vec3( mid.x * 1.1, mid.y * 0.35, 11.0 ) ) );
        if ( stream > 0.0 ) { vec2 bc = mid * vec2( 20.0, 8.0 ), cell = floor( bc ), o = vec2( spmHash( vec3( cell, 13.0 ) ), spmHash( vec3( cell, 17.0 ) ) ) * 0.6 + 0.2;
          float r = 0.003 + 0.005 * spmHash( vec3( cell, 19.0 ) ), d = length( ( bc - cell - o ) / vec2( 20.0, 8.0 ) );
          inner += stream * step( 0.7, spmHash( vec3( cell, 23.0 ) ) ) * smoothstep( r + dot1, r - dot1 * 0.5, d ) * ( 1.0 - smoothstep( 0.5 * r, 0.0, d ) * 0.5 ) * 0.6; }
        inner = min( inner, 1.0 ) * ( 1.0 - far ) * smoothstep( 0.3, 0.55, dot( into, -n ) ); } }
    float milk = ( 0.05 + 0.3 * cloud + 0.08 * smoothstep( 2.0 * band, band, toRim ) ) * ( 1.0 - 0.3 * lens ) * ( 1.0 - top );
    diffuseColor.rgb = mix( mix( mix( vec3( 0.74, 0.92, 1.0 ), vec3( 0.95, 0.98, 1.0 ), iceFrost ), vec3( 0.5, 0.75, 1.0 ), line ), vec3( 0.92, 1.0, 1.0 ), inner );
    diffuseColor.a = mix( clamp( milk + 0.1 * far + iceFrost * ( 0.16 + 0.55 * fine ) * ( 1.0 + 0.5 * away ) + line * 0.7 + lines + rim * 0.1 + inner * 0.55, 0.0, 1.0 ), 0.45 + 0.3 * fine, top ); }`;
/** The first pass over your own side's ice: it only darkens what's behind by how much of each colour gets through it, which no amount of white drawn over could do. */
const tintMaterial = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.ZeroFactor,
  vertexShader: /* glsl */ `attribute vec4 aJoin; varying vec4 vJoin; varying float vTall; varying float vDeep; varying vec3 vSpmPos; varying vec3 vSpmN; varying vec3 vSpmObj; varying vec3 vSpmObjN;
    void main() { vJoin = aJoin; vTall = length( instanceMatrix[ 1 ].xyz ); vDeep = length( instanceMatrix[ 2 ].xyz ); vSpmObj = position; vSpmObjN = normal;
      vec4 w = modelMatrix * instanceMatrix * vec4( position, 1.0 ); vSpmPos = w.xyz; vSpmN = normalize( mat3( modelMatrix ) * mat3( instanceMatrix ) * normal ); gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: /* glsl */ `varying vec4 vJoin; varying float vTall; varying float vDeep; varying vec3 vSpmPos; varying vec3 vSpmN; varying vec3 vSpmObj; varying vec3 vSpmObjN; ${NOISE_GLSL}
    void main() { ${SHAPE} gl_FragColor = vec4( through, 1.0 ); }`,
});
/** Blends like any premultiplied sheet, but zeroes the picture's alpha wherever it's drawn, so whatever reads that picture next frame can tell the ice from what's behind it. */
const MARKS = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.ZeroFactor } as const;
/** Lets a material read `vJoin` and `vTall`, roughens it where it's frosted, and lets what shines off it show however clear it is. */
function sheet(m: THREE.MeshStandardMaterial) {
  const base = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    base.call(m, s, r); Object.assign(s.uniforms, seen);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec4 aJoin; varying vec4 vJoin; varying float vTall; varying float vWide; varying float vDeep; varying vec3 vAlong;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvJoin = aJoin; vTall = length( instanceMatrix[ 1 ].xyz ); vDeep = length( instanceMatrix[ 2 ].xyz ); vWide = length( instanceMatrix[ 0 ].xyz ); vAlong = normalize( mat3( modelMatrix ) * instanceMatrix[ 0 ].xyz );");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec4 vJoin; varying float vTall; varying float vWide; varying float vDeep; varying vec3 vAlong; uniform highp sampler2D uSeen; uniform mat4 uSeenFrom;")
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix( roughnessFactor, 0.55, iceFrost );")
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nnormal = normalize( normal + vec3( sin( dot( vSpmPos, vec3( 1.7, 0.9, 1.3 ) ) ) + sin( dot( vSpmPos, vec3( -0.6, 2.3, 0.8 ) ) ) + 0.5 * sin( dot( vSpmPos, vec3( 6.3, -4.1, 5.2 ) ) ), sin( dot( vSpmPos, vec3( 1.1, -1.4, -1.9 ) ) ) + sin( dot( vSpmPos, vec3( 2.6, 0.5, -0.7 ) ) ) + 0.5 * sin( dot( vSpmPos, vec3( -5.4, 7.1, 3.3 ) ) ), 0.0 ) * 0.07 );")
      .replace("#include <opaque_fragment>", "outgoingLight = ( reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance ) * diffuseColor.a + reflectedLight.directSpecular + reflectedLight.indirectSpecular * 2.5 + min( iceBend.rgb, vec3( 6.0 ) ) * ( 1.0 - diffuseColor.a ) * iceBend.a + iceGlint * 2.0 * ( reflectedLight.indirectDiffuse + reflectedLight.directDiffuse + 0.2 ); diffuseColor.a += ( 1.0 - diffuseColor.a ) * iceBend.a;\n#include <opaque_fragment>")
      .replace("#include <premultiplied_alpha_fragment>", "");
  };
  m.customProgramCacheKey = () => `sheet${key}`;
  return m;
}
/** Metres in front of a part's middle that a shape behind it is drawn: past the roughest bulge of its face. */
const FACE = WALL.deep * 1.25 + 0.01;
/** How far behind the ice somebody still shows through it, in metres, and how dark they show right up against it. It's blended in linear light, where half dark reads as barely there, so it stays dark well back from the face. */
const SHOWS = 4, DARK = 0.95;
/** Somebody behind frosted ice: a body and a head, both as soft as the ice is thick between you. Each quad is one part's face, so a shape stops where the part does. */
const shapeMaterial = () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false,
  vertexShader: /* glsl */ `attribute vec4 aBody; attribute vec4 aSoft; varying vec2 vAt; varying vec4 vBody; varying vec4 vSoft;
    void main() { vAt = position.xy * aSoft.zw; vBody = aBody; vSoft = aSoft; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4( position, 1.0 ); }`,
  fragmentShader: /* glsl */ `varying vec2 vAt; varying vec4 vBody; varying vec4 vSoft;
    void main() { vec2 p = vAt - vBody.xy; float r = vBody.z, h = max( 0.0, vBody.w - r ), body = length( vec2( p.x, p.y - clamp( p.y, -h, h * 0.7 ) ) ) - r, head = length( vec2( p.x, p.y - vBody.w * 0.86 ) ) - r * 0.5;
      float a = vSoft.y * ( 1.0 - smoothstep( -0.6 * min( r, vSoft.x ), vSoft.x, min( body, head ) ) ); if ( a < 0.004 ) discard; gl_FragColor = vec4( 0.05, 0.08, 0.12, a ); }`,
});
/** Anybody who might be standing behind a wall. */
export type Body = { pos: THREE.Vector3; alive: boolean; head(out: THREE.Vector3): THREE.Vector3 };
/** Whose eyes the walls are seen through: their side, which sees through its own walls, where they look from and who else is about. */
export interface Viewer { team: number; eye: THREE.Vector3; bodies: Iterable<Body> }

/** One crystal, a metre tall and one across: six sides that taper, and a point off to one side. */
function crystal() {
  const g = new THREE.CylinderGeometry(0.36, 0.5, 0.72, 6, 1, true).translate(0, 0.36, 0), tip = new THREE.CylinderGeometry(0, 0.36, 0.28, 6, 1, true).translate(0, 0.86, 0), p = tip.attributes.position!; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.99) p.setX(i, 0.16);
  const both = [g, tip].map((o) => o.toNonIndexed()), flat = new THREE.BufferGeometry(); for (const n of ["position", "normal"] as const) flat.setAttribute(n, new THREE.Float32BufferAttribute(both.flatMap((o) => [...o.attributes[n]!.array]), 3)); flat.computeVertexNormals(); return flat;
}
const chance = (a: number, b: number, c: number) => { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5; return s - Math.floor(s); };
/** The crystals a part is drawn up on come in three waves, each taller than the last: how many, seconds until they start and the share of its height they reach. The ice fills in behind them. */
const WAVES = [[4, 0, 0.5], [4, 0.1, 0.86], [3, 0.24, 1.12]] as const, CROWD = 11, /** seconds a crystal takes to come up */ STAB = 0.17, /** seconds until the last of them has sunk into the wall */ SUNK = WALL.rise + 0.25;
/** Frost on the ground: seconds it stays, how deep a strip it's drawn on, and how far past the ends of the wall it goes, in metres. */
const RIME = { life: 2.6, deep: 3, past: 1 };
/** Frost running out over the ground from under the middle of the wall. `vColor` carries how far along the wall the strip's middle is, seconds since the wall was called up, and how wide the strip is. */
const CREEP = /* glsl */ `{ float along = vColor.r + vSpmObj.x * vColor.b, across = vSpmObj.z * ${RIME.deep.toFixed(1)}, t = vColor.g, out1 = 1.0 - pow( 1.0 - clamp( t / 0.45, 0.0, 1.0 ), 2.0 );
  float d = length( vec2( max( abs( along ) - 3.7 * out1, 0.0 ), across ) ), reach = 0.35 + 0.75 * out1 + 0.12 * clamp( t, 0.0, 1.0 );
  /* it grows in feathers: a net of ridges, finer ones off the coarse ones */
  float big = 1.0 - 2.0 * abs( spmNoise( vSpmPos * 2.6 ) - 0.5 ), fine = 1.0 - 2.0 * abs( spmNoise( vSpmPos * 9.0 + 4.0 ) - 0.5 ), grain = spmNoise( vSpmPos * 40.0 );
  float lies = reach - d + ( big - 0.75 ) * 0.7 + ( fine - 0.7 ) * 0.28, rim = smoothstep( 0.22, 0.02, lies );
  diffuseColor.rgb = mix( vec3( 0.72, 0.87, 0.98 ), vec3( 0.95, 0.985, 1.0 ), max( rim, fine * grain ) );
  diffuseColor.a = smoothstep( 0.0, 0.07, lies ) * ( 0.3 + 0.35 * fine * fine + 0.2 * grain + 0.3 * rim ) * ( 1.0 - smoothstep( 1.2, ${RIME.life.toFixed(1)}, t ) ); if ( diffuseColor.a < 0.004 ) discard; }`;
function rimeMaterial() {
  const m = lit(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), "prop"), base = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => { base.call(m, s, r); s.fragmentShader = s.fragmentShader.replace("#include <color_fragment>", CREEP); }; m.customProgramCacheKey = () => `rime${key}`; return m;
}

/** What Wall's ice looks like. It keeps nothing: each frame it's handed the parts that stand and the plan being chosen, and draws those. */
export class Ice {
  readonly group = new THREE.Group(); private solid: THREE.InstancedMesh; private clear: THREE.InstancedMesh; private shapes: THREE.InstancedMesh; private ghost: THREE.InstancedMesh; private spires: THREE.InstancedMesh; private rime: THREE.InstancedMesh; private glow = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide });
  private body = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4); private soft = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4); private join = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4);
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private c = new THREE.Color(); private a = new THREE.Vector3(); private b = new THREE.Vector3(); private x = new THREE.Vector3(); private z = new THREE.Vector3(); private e = new THREE.Euler(); private turn = new THREE.Quaternion();
  constructor() {
    const geo = slab(), ice = lit(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.16, metalness: 0, emissive: 0x2c6f9e, emissiveIntensity: 0.5 }), "prop", { extraFragment: VEINS });
    const glass = sheet(lit(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.03, metalness: 0, emissive: 0x2c6f9e, emissiveIntensity: 0.25, transparent: true, premultipliedAlpha: true, depthWrite: false, ...MARKS }), "prop", { extraFragment: CLEAR }));
    const quad = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0); quad.setAttribute("aBody", this.body); quad.setAttribute("aSoft", this.soft);
    const pane = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0); pane.setAttribute("aJoin", this.join);
    // tinted first, then drawn over: two passes of the same box, in that order
    pane.clearGroups(); pane.addGroup(0, Infinity, 0); pane.addGroup(0, Infinity, 1);
    this.solid = new THREE.InstancedMesh(geo, ice, MOST); this.clear = new THREE.InstancedMesh(pane, [tintMaterial(), glass], MOST); this.shapes = new THREE.InstancedMesh(quad, shapeMaterial(), MOST); this.ghost = new THREE.InstancedMesh(geo, this.glow, WALL.parts); this.solid.layers.enable(LAYER.dynShadow); this.ghost.renderOrder = 4;
    this.spires = new THREE.InstancedMesh(crystal(), ice, MOST * CROWD); this.rime = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), rimeMaterial(), MOST); this.spires.layers.enable(LAYER.dynShadow); this.rime.renderOrder = -1;
    for (const m of [this.solid, this.clear, this.shapes, this.ghost, this.spires, this.rime]) { m.frustumCulled = false; m.count = 0; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); } for (const m of [this.solid, this.clear, this.spires, this.rime]) m.setColorAt(0, WHOLE); this.group.add(this.rime, this.solid, this.clear, this.spires, this.shapes, this.ghost);
  }
  private put(mesh: THREE.InstancedMesh, i: number, b: Block) { mesh.setMatrixAt(i, this.m.compose(new THREE.Vector3(b.x, b.y, b.z), this.q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, Math.atan2(-b.uz, b.ux)), new THREE.Vector3(b.wide * 2, b.tall, b.deep * 2))); }
  /** The crystals part `i` comes up on, `s` seconds after it started. Each stabs up past the top of the ice, which then closes over it. Returns how many there are now. */
  private grow(b: Block, i: number, s: number, full: number, roof: number, n: number) {
    const yaw = Math.atan2(-b.uz, b.ux), size = b.wide / WALL.wide; let k = 0;
    for (const [count, start, reach] of WAVES) for (let c = 0; c < count; c++, k++) {
      const r = (q: number) => chance(k + 1, i + 1, q), at = s - start - r(1) * 0.07; if (at <= 0) continue; const top = Math.min(roof, full * reach * (0.86 + 0.2 * r(2))), u = Math.min(1, at / STAB) - 1, up = top * (1 + 1.9 * u ** 3 + 0.9 * u ** 2);
      // once the ice is up to its point it's part of the wall
      const gone = Math.max(THREE.MathUtils.smoothstep(b.tall, top * 0.88, top * 1.06), THREE.MathUtils.smoothstep(s, WALL.rise - 0.16, SUNK)); if (gone >= 1) continue;
      const x = (((c + 0.2 + 0.6 * r(3)) / count) * 2 - 1) * b.wide, z = (r(4) - 0.5) * b.deep * 0.9, wide = (0.34 + 0.24 * r(5)) * size * (1 - gone) * Math.min(1, 0.4 + at / STAB);
      this.q.setFromEuler(this.e.set((r(6) - 0.5) * 0.3 + z * 0.35, yaw, (0.5 - r(7)) * 0.34, "YXZ")).multiply(this.turn.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, r(8) * 6.28));
      this.spires.setMatrixAt(n, this.m.compose(this.a.set(b.x + b.ux * x - b.uz * z, b.y - 0.04, b.z + b.uz * x + b.ux * z), this.q, this.b.set(wide, up * (1 - 0.25 * gone), wide))); this.spires.setColorAt(n++, this.c.copy(WHOLE).lerp(PALE, r(9) * 0.6).multiplyScalar(0.9 + 1.3 * Math.exp(-at * 7)));
    } return n;
  }
  /** Puts the shapes of whoever stands behind part `b` on the face of it `eye` sees. Returns how many shapes there are now. */
  private behind(b: Block, eye: THREE.Vector3, bodies: Iterable<Body>, n: number) {
    const z = this.z.set(-b.uz, 0, b.ux), out = (eye.x - b.x) * z.x + (eye.z - b.z) * z.z; if (Math.abs(out) <= FACE) return n; if (out < 0) z.negate(); const x = this.x.set(z.z, 0, -z.x), away = Math.abs(out);
    for (const who of bodies) {
      if (n >= MOST || !who.alive) continue; const feet = who.pos, top = who.head(this.a), back = -((feet.x - b.x) * z.x + (feet.z - b.z) * z.z), deep = back - b.deep; if (deep <= 0 || deep > SHOWS) continue;
      // where the lines from the eye to their feet and to their head go through the face
      const k = (away - FACE) / (away + back), at = (p: THREE.Vector3, o: THREE.Vector3) => o.copy(eye).lerp(p, k), f = at(feet, this.b), across = (f.x - b.x) * x.x + (f.z - b.z) * x.z, low = f.y - b.y, high = at(top, this.b).y + 0.12 * k - b.y;
      const blur = 0.06 + 0.18 * deep, wide = 0.27 * k, half = (high - low) / 2;
      if (Math.abs(across) - wide - blur > b.wide || high + blur < 0 || low - blur > b.tall) continue;
      this.body.setXYZW(n, across, low + half, wide, half); this.soft.setXYZW(n, blur, DARK * (1 - deep / SHOWS) ** 0.7, b.wide * 2, b.tall);
      this.q.setFromRotationMatrix(this.m.makeBasis(x, THREE.Object3D.DEFAULT_UP, z)); this.shapes.setMatrixAt(n++, this.m.compose(this.a.set(b.x, b.y, b.z).addScaledVector(z, FACE), this.q, this.b.set(b.wide * 2, b.tall, 1)));
    }
    return n;
  }
  /** @param ground whether there's any under it for frost to run over @param walls each with how many seconds it has been up, and whose side it is @param tint the colour of whoever is choosing @param seen whose eyes it's all seen through. Without, every wall is frosted to them */
  draw(walls: Iterable<{ t: number; parts: (Part | null)[]; team?: number }>, choosing: Plan | null, tint: THREE.Color, seen?: Viewer, ground = true) {
    let n = 0, m = 0, k = 0, stabs = 0, strips = 0;
    for (const { t, parts, team } of walls) {
      const own = !!seen && team !== undefined && team === seen.team;
      parts.forEach((p, i) => {
        const mesh = own ? this.clear : this.solid, j = own ? m : n; if (!p || j >= MOST) return; const s = since(t, i, parts.length), up = grown(t, i, parts.length), fresh = Math.exp(-Math.max(0, s) * 4), full = p.block.tall / Math.max(up, 0.01);
        if (s <= 0) return; // its turn hasn't come
        if (s < SUNK) stabs = this.grow(p.block, i, s, full, full < WALL.tall * (p.block.wide / WALL.wide) - 0.01 ? full : Infinity, stabs);
        if (ground && t < RIME.life && strips < MOST) {
          const b = p.block, end = i === 0 ? -1 : i === parts.length - 1 ? 1 : 0, wide = b.wide * 2 + (end ? RIME.past : 0), off = (end * RIME.past) / 2; this.rime.setColorAt(strips, this.c.setRGB((i - (parts.length - 1) / 2) * b.wide * 2 + off, t, wide));
          this.rime.setMatrixAt(strips++, this.m.compose(this.a.set(b.x + b.ux * off, b.y + 0.012, b.z + b.uz * off), this.q.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, Math.atan2(-b.uz, b.ux)), this.b.set(wide, 1, RIME.deep)));
        }
        // bright while it's coming up, then it dulls to plain ice
        this.put(mesh, j, p.block); mesh.setColorAt(j, this.c.copy(WORN).lerp(own ? PALE : WHOLE, Math.max(0, p.hp / WALL.hp)).multiplyScalar(1 + 1.6 * fresh));
        if (own) { const b = p.block, by = (q: Part | null | undefined) => (q ? [q.block.y - b.y, q.block.y + q.block.tall - b.y] as const : [9, -9] as const); this.join.setXYZW(m++, ...by(parts[i - 1]), ...by(parts[i + 1])); } else n++;
        if (!own && seen && up >= 1) k = this.behind(p.block, seen.eye, seen.bodies, k);
      });
    }
    for (const [mesh, count] of [[this.solid, n], [this.clear, m], [this.spires, stabs], [this.rime, strips]] as const) { mesh.count = count; mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor!.needsUpdate = true; } this.join.needsUpdate = true;
    this.shapes.count = k; this.shapes.instanceMatrix.needsUpdate = this.body.needsUpdate = this.soft.needsUpdate = true;
    n = 0; if (choosing) { this.glow.color.copy(tint); for (const p of stand(choosing, WALL.rise)) if (p) this.put(this.ghost, n++, p.block); } this.ghost.count = n; this.ghost.instanceMatrix.needsUpdate = true;
  }
}
/** What comes off a wall between `was` and `now` seconds into going up: cold rolling out along the ground, glints drawn up out of it to where the ice is going, and chips thrown off the top as each wave of crystals breaks through. */
export function growing(fx: Fx, parts: readonly (Part | null)[], was: number, now: number) {
  if (was >= WALL.rise + 0.1) return; const r = () => Math.random() - 0.5;
  parts.forEach((p, i) => {
    if (!p) return; const b = p.block, a = since(was, i, parts.length), s = since(now, i, parts.length); if (s <= 0) return; const up = grown(now, i, parts.length), size = b.wide / WALL.wide, some = (each: number) => Math.floor((s - Math.max(a, 0)) * each + Math.random());
    const at = (y: number, out = 1) => { const x = r() * 2 * b.wide, z = r() * 2 * b.deep * out; return new THREE.Vector3(b.x + b.ux * x - b.uz * z, b.y + y, b.z + b.uz * x + b.ux * z); }, side = (v: number) => { const k = (Math.random() < 0.5 ? -1 : 1) * v; return new THREE.Vector3(-b.uz * k, 0, b.ux * k); };
    if (s < 0.45) for (let n = some(26); n > 0; n--) fx.emit({ pos: at(0.12), vel: side((1.6 + Math.random() * 2.2) * size).setY(0.25), color: 0xeaf5ff, life: 0.7 + Math.random() * 0.6, size: 0.24 * size, grow: 1.3 * size, alpha: 0.26, drag: 3.2 });
    for (let n = up < 0.95 ? some(60) : 0; n > 0; n--) fx.emit({ pos: at(Math.random() * 0.2, 1.9), vel: new THREE.Vector3(r() * 0.5, (3 + Math.random() * 3.5) * size, r() * 0.5), color: n % 2 ? 0xbfe6ff : 0xffffff, life: 0.35 + Math.random() * 0.35, size: 0.014 + Math.random() * 0.016, glow: 2.6, drag: 1.4, stretch: 0.035 });
    for (const [, start] of WAVES) if (a <= start && s > start) for (let n = 0; n < 9; n++) fx.emit({ pos: at(b.tall + 0.1), vel: side(Math.random() * 2).add(new THREE.Vector3(r() * 2.4, 2 + Math.random() * 3.2, r() * 2.4)), color: n % 3 ? 0xd4ecff : 0xffffff, life: 0.5 + Math.random() * 0.5, size: 0.022 + Math.random() * 0.03, glow: 2.2, drag: 0.6, grav: 14, stretch: 0.02 });
    // the last of it: cold falling off the finished top
    if (a < WALL.rise - 0.15 && s >= WALL.rise - 0.15) for (let n = 0; n < 7; n++) fx.emit({ pos: at(b.tall), vel: side(0.5 + Math.random() * 0.5).setY(-0.4), color: 0xeef8ff, life: 0.8 + Math.random() * 0.6, size: 0.22 * size, grow: 0.7 * size, alpha: 0.24, drag: 1.5, grav: 1.2 });
  });
}
/** A part going to pieces where it stood: shards when it was shot down, and only a cold mist when its time was up. */
export function shatter(fx: Fx, b: Block, shot: boolean) {
  const mid = middle(b), at = () => new THREE.Vector3((Math.random() - 0.5) * b.wide * 2, (Math.random() - 0.5) * b.tall, (Math.random() - 0.5) * b.deep * 2), turn = (v: THREE.Vector3) => v.set(v.x * b.ux - v.z * b.uz, v.y, v.x * b.uz + v.z * b.ux).add(mid);
  for (let i = 0; i < (shot ? 16 : 22); i++) fx.emit({ pos: turn(at()), vel: new THREE.Vector3((Math.random() - 0.5) * 1.6, shot ? Math.random() * 1.2 : -0.3 - Math.random() * 0.5, (Math.random() - 0.5) * 1.6), color: 0xe4f3ff, life: 0.5 + Math.random() * 0.7, size: 0.3, grow: 1.2, alpha: 0.4, drag: 3 });
  if (shot) for (let i = 0; i < 46; i++) fx.emit({ pos: turn(at()), vel: new THREE.Vector3((Math.random() - 0.5) * 7, Math.random() * 5, (Math.random() - 0.5) * 7), color: i % 3 ? 0xcfeaff : 0xffffff, life: 0.5 + Math.random() * 0.6, size: 0.03 + Math.random() * 0.04, glow: 2.2, drag: 0.8, grav: 13, stretch: 0.02 });
}
