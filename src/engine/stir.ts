import * as THREE from "three";
import { FLOATS } from "../world/kit";

/** How many stirs the picture can show at once. */
export const MOST = 16;
/** What `lit` cloth and leaves read. Three rows to a stir: where it began and seconds since, where it has got to and seconds since, then how wide it reaches, how strong it was at either end, and what it was. `Stirs` in the game fills them in. */
export const stirring = {
  uStir: { value: new Float32Array(MOST * 12) }, uStirs: { value: 0 },
  /** the box they all lie in, so everything out of reach of all of them can skip the lot */
  uStirLo: { value: new THREE.Vector3() }, uStirHi: { value: new THREE.Vector3() },
};
/** What something was that went by. */
export const KIND = { person: 0, round: 1, blast: 2, /** somebody came down on it. Only cloth that's stretched tight feels that, and it feels nothing else */ landing: 3 } as const;
/** How high up a person moves the air, in metres from their feet. */
export const TALL = 1.7, /** and how much further up than that they reach an awning or a sail they run under */ OVER = 1.2;

/** Metres of stem on each of the leaf sheet's sixteen cards, in the order `LEAF` has them. Boughs count for less, being wood. */
const STEMS = [0.35, 0.35, 0.3, 0.5, 0.5, 0.45, 1.2, 0.6, 0.6, 0.6, 0.42, 0.6, 1.6, 0.25, 0.5, 0.9];

/* Everything below is written a number at a time, without a sum done on a whole vector, so that the tests can run the very same words as the card does. */

/** Moves a corner of cloth or of a plant out of the way of whatever is about. Nothing here moves shadows, light or anybody's way: only the picture. */
const HEAD = /* glsl */ `
attribute float free; uniform vec4 uStir[ ${MOST * 3} ]; uniform int uStirs; uniform vec3 uStirLo; uniform vec3 uStirHi;
/* the push at a place: which way, as long as it's strong. Where several meet, the strongest has nearly all the say, so one path in two pieces pushes no harder than in one */
vec3 spmStir( float px, float py, float pz, float lag, float over, bool plant ) {
  float sx = 0.0, sy = 0.0, sz = 0.0, all = 0.0;
  if ( uStirs == 0 || px < uStirLo.x || py < uStirLo.y || pz < uStirLo.z || px > uStirHi.x || py > uStirHi.y || pz > uStirHi.z ) return vec3( sx, sy, sz );
  for ( int i = 0; i < uStirs; i ++ ) {
    vec4 a = uStir[ i * 3 ], b = uStir[ i * 3 + 1 ], c = uStir[ i * 3 + 2 ]; if ( c.w > 2.5 ) continue;
    /* the nearest it came, how far off that was and how long ago */
    float lx = b.x - a.x, ly = b.y - a.y, lz = b.z - a.z, ll = lx * lx + ly * ly + lz * lz, t = clamp( ( ( px - a.x ) * lx + ( py - a.y ) * ly + ( pz - a.z ) * lz ) / max( ll, 0.0001 ), 0.0, 1.0 );
    float ox = px - a.x - lx * t, oy = py - a.y - ly * t, oz = pz - a.z - lz * t; if ( c.w < 0.5 ) oy -= clamp( oy, 0.0, ${TALL} + over );
    float d = sqrt( ox * ox + oy * oy + oz * oz ), w = mix( c.y, c.z, t ) * ( 1.0 - smoothstep( c.x * 0.1, c.x, d ) ), age = mix( a.w, b.w, t ), f, s, go = 0.0, out1 = 0.0; if ( w < 0.002 ) continue;
    if ( c.w < 0.5 ) { go = 0.6; out1 = plant ? 0.5 : 0.75; s = max( 0.0, age - ( plant ? 0.45 : 0.08 ) ); f = plant ? exp( -3.8 * s ) * cos( 4.2 * s ) : exp( -2.3 * s ) * cos( 5.2 * s - lag * min( 1.0, s * 3.0 ) ); ly = 0.0; oy = plant ? 0.0 : d + 0.3; }
    else if ( c.w < 1.5 ) { go = plant ? 0.45 : 0.8; f = exp( -4.5 * age ) * sin( 15.0 * age ) * 1.6; }
    else { out1 = 1.2; s = max( 0.0, age - d * 0.03 ); f = exp( -2.6 * s ) * sin( 7.0 * s ) * 1.7; }
    go /= max( sqrt( ll ), 0.001 ); out1 /= d + 0.3; w *= exp( -1.1 * age ); s = w * w; f *= w * s; all += s;
    sx += ( lx * go + ox * out1 ) * f; sy += ( ly * go + oy * out1 ) * f; sz += ( lz * go + oz * out1 ) * f;
  }
  all = max( all, 0.000001 ); return vec3( sx / all, sy / all, sz / all );
}`;
/** Metres a tent roof dips where somebody lands on it hard. Their feet stay on what was built, so it's no more than a hand's breadth. */
const DIP = 0.12;
/** Each place in its own slow time, stronger as a gust comes over. `free` is how many metres of cloth there are between a corner and what holds it. What lies flat goes up and down, and lifts when somebody runs under it. What hangs goes to and fro. Less than nothing free is a tent roof: no wind gets into it, but it dips under somebody's feet, a hand's breadth at most, and springs back. From -FLOATS down it floats: it's still until somebody runs by, and is pushed aside over the water, at most as many metres as it's under that. */
const CLOTH = /* glsl */ `
  vec3 spmMoved = vec3( 0.0, 0.0, 0.0 );
  if ( free > 0.0 ) {
    float gust = 0.019 + 0.015 * sin( uTime * 0.37 + position.x * 0.05 + position.z * 0.07 ), lies = abs( objectNormal.y ), far = free / ( 1.0 + 0.3 * free );
    float ax = gust * sin( uTime * 1.25 + position.x * 0.45 + position.z * 0.3 - free * 0.9 ), az = gust * sin( uTime * 1.05 + position.z * 0.5 + position.x * 0.25 - free * 0.8 + 1.7 );
    vec3 push = spmStir( position.x, position.y, position.z, free * 0.7, lies * ${OVER}, false );
    float hang = 1.0 - 0.7 * lies, x = ( ax + push.x * 0.5 ) * hang, z = ( az + push.z * 0.5 ) * hang, y = push.y * ( 0.1 + 0.6 * lies ) + ( ( ax + az ) * 0.6 + ( push.x + push.z ) * 0.15 ) * lies - free * ( x * x + z * z ) * 0.4 * ( 1.0 - lies );
    spmMoved = vec3( x * far, y * far, z * far ); objectNormal = normalize( vec3( objectNormal.x, objectNormal.y + objectNormal.x * x + objectNormal.z * z, objectNormal.z ) );
  } else if ( free <= -${FLOATS}.0 ) { float far = -free - ${FLOATS}.0; vec3 push = spmStir( position.x, position.y, position.z, 0.0, 0.0, true ); spmMoved = vec3( push.x * far, 0.0, push.z * far ); }
  else if ( free < 0.0 && uStirs > 0 ) {
    float dip = 0.0, tx = 0.0, tz = 0.0, up = objectNormal.y < 0.0 ? -1.0 : 1.0;
    for ( int i = 0; i < uStirs; i ++ ) {
      vec4 a = uStir[ i * 3 ], c = uStir[ i * 3 + 2 ]; if ( c.w < 2.5 ) continue;
      float ox = position.x - a.x, oz = position.z - a.z, d = sqrt( ox * ox + oz * oz ), t = min( 1.0, d / c.x ); if ( t >= 1.0 || abs( position.y - a.y ) > 1.0 ) continue;
      float s = c.y * min( 1.0, -free * 1.2 ) * ${DIP} * min( 1.0, a.w * 14.0 ) * exp( -3.6 * a.w ) * cos( 8.0 * a.w ), slope = s * 6.0 * t * ( 1.0 - t ) / c.x / max( d, 0.001 );
      dip += s * ( 1.0 - t * t * ( 3.0 - 2.0 * t ) ); tx += ox * slope; tz += oz * slope;
    }
    spmMoved = vec3( 0.0, -dip, 0.0 ); objectNormal = normalize( vec3( objectNormal.x - tx * up, objectNormal.y, objectNormal.z - tz * up ) );
  }`;
/** A plant needs no `free` when its card stands on the ground: the picture says how far up its stem a corner is. One built of several cards says how high each corner is, so that they bend as one. */
const PLANT = /* glsl */ `
  vec3 spmMoved = vec3( 0.0, 0.0, 0.0 );
  if ( uStirs > 0 ) {
    float stems[ 16 ] = float[ 16 ]( ${STEMS.map((s) => s.toFixed(2)).join(", ")} );
    int col = int( uv.x * 4.0 ), row = int( uv.y * 4.0 ); float up = fract( uv.y * 4.0 ), high = free > 0.0 ? free : up * stems[ col + 4 * ( 3 - row ) ], top = max( 0.0, free - 1.25 ), far = free > 0.0 ? 0.6 * top * top : 0.9 * high * up / ( 1.0 + 0.4 * high );
    vec3 push = spmStir( position.x, position.y, position.z, 0.0, 0.0, true ); spmMoved = vec3( push.x * far, push.y * far * 0.2, push.z * far );
  }`;

/** What `lit` puts into a material that gives way: declarations, then what goes right after the normal is known. It leaves `spmMoved`, how far this corner has gone from where it hangs at rest. */
export const GIVE = { head: HEAD, cloth: CLOTH, plant: PLANT } as const;
