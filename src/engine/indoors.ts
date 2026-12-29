import * as THREE from "three";
import type { Raised } from "./raise";
import { hexLinear, surfaceOf, type SurfaceId } from "../world/surfaces";
import type { V3 } from "../world/parts/forms";
import { luck } from "../world/parts/hand";
import { LAYER, lit } from "./lighting";
import { shootable } from "./shot";
import type { Collision } from "./world";

/** The glass a room can be behind, in the order the shader counts them: nobody home, a lamp on, and a dim one. */
const GLASS = ["pane", "winWarm", "winDim"] as const;
/** How big glass has to be, in metres. Smaller is a screen or a clock, and taller runs past a floor. Wider than WIDE is a row of rooms. */
const LEAST = 0.55, TALLEST = 4, WIDE = 3.4, /** how far behind the glass its wall may be */ WALL = 0.35, /** how light a room looks by day from out in the street. A wall in the sun is five times that */ DIM = 0.055;

/** Glass with a make-believe room behind it. `room` has its width and height, or one bay's when it's wide, and which of GLASS it is plus a fraction of its own. */
export interface Indoors { pos: number[]; nor: number[]; col: number[]; uv: number[]; room: number[]; idx: number[]; /** which corner of which glass each of its own was */ from: { surf: SurfaceId; v: number }[] }

/**
 * Takes the window panes out of a map that's about to be drawn and hands them back for `furnish`. Feet, bullets and the bake never hear of it.
 * Only glass that's upright, out of doors, and has a solid wall right behind all of it, so nobody can ever stand, look or shoot where the room seems to be.
 */
export function indoors(k: Pick<Raised, "batches">, world: Collision, { min, max }: { min: V3; max: V3 }): Indoors {
  const out: Indoors = { pos: [], nor: [], col: [], uv: [], room: [], idx: [], from: [] }, v = () => new THREE.Vector3(), P = [v(), v(), v(), v()], n = v(), side = v(), mid = v(), from = v(), way = v(), up = new THREE.Vector3(0, 1, 0);
  const sky = [[0, 0.6], [0, 1.5], [0.7, 0.8], [-0.7, 0.8], [1.6, 1], [-1.6, 1]] as const;
  const walled = (p: THREE.Vector3) => { way.copy(n).negate(); for (let near = 0; ;) { const hit = world.cast(p, way, WALL, near); if (!hit) return false; if (!(GLASS as readonly string[]).includes(hit.surface)) return true; near = hit.distance + 0.001; } };
  GLASS.forEach((id, kind) => {
    const b = k.batches.get(id); if (!b) return; const keep: number[] = [];
    for (let i = 0; i < b.idx.length; i += 3) {
      const a = b.idx[i]!, quad = b.idx[i + 1] === a + 1 && b.idx[i + 2] === a + 2 && b.idx[i + 3] === a && b.idx[i + 4] === a + 2 && b.idx[i + 5] === a + 3; if (!quad) { keep.push(a, b.idx[i + 1]!, b.idx[i + 2]!); continue; }
      i += 3; n.fromArray(b.nor, a * 3);
      P.forEach((p, j) => p.fromArray(b.pos, (a + j) * 3)); side.crossVectors(up, n).normalize(); mid.copy(P[0]!).add(P[2]!).multiplyScalar(0.5);
      const along = P.map((p) => p.dot(side)), lo = Math.min(...along), foot = Math.min(...P.map((p) => p.y)), w = Math.max(...along) - lo, h = Math.max(...P.map((p) => p.y)) - foot;
      // four corners of an upright rectangle, and no other shape
      const square = P.every((p, j) => (Math.abs(along[j]! - lo) < 0.002 || Math.abs(along[j]! - lo - w) < 0.002) && (Math.abs(p.y - foot) < 0.002 || Math.abs(p.y - foot - h) < 0.002));
      const beyond = mid.x < min[0] || mid.x > max[0] || mid.z < min[2] || mid.z > max[2];
      const fits = Math.abs(n.y) < 0.01 && square && Math.min(w, h) >= LEAST && h <= TALLEST, open = () => { from.copy(mid).addScaledVector(n, 0.05); if (world.cast(from, n, 0.5)) return false; let clear = 0; return sky.some(([s, y]) => !world.cast(from, way.copy(n).addScaledVector(side, s).addScaledVector(up, y).normalize(), 200) && ++clear === 2); };
      const backed = () => [[0, 0], [0.45, 0.45], [-0.45, 0.45], [0.45, -0.45], [-0.45, -0.45]].every(([s, y]) => walled(from.copy(mid).addScaledVector(n, 0.02).addScaledVector(side, s! * w).addScaledVector(up, y! * h)));
      if (!fits || (!beyond && !(backed() && open()))) { keep.push(a, a + 1, a + 2, a, a + 2, a + 3); continue; }
      const bay = w / Math.max(1, Math.round(w / (w > WIDE ? 3 : w))), code = kind + luck([mid.x, mid.y, mid.z], 41)() * 0.999, base = out.pos.length / 3;
      P.forEach((p, j) => { out.pos.push(p.x, p.y, p.z); out.nor.push(n.x, n.y, n.z); out.col.push(b.col[(a + j) * 3]!, b.col[(a + j) * 3 + 1]!, b.col[(a + j) * 3 + 2]!); out.uv.push(along[j]! - lo, p.y - foot); out.room.push(bay, h, code); out.from.push({ surf: id, v: a + j }); });
      out.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    b.idx = keep;
  });
  return out;
}

const vec = (c: readonly number[], by = 1) => `vec3( ${c.map((x) => (x * by).toFixed(4)).join(", ")} )`, glow = (id: "winWarm" | "winDim") => vec(hexLinear(surfaceOf(id).emissive!), surfaceOf(id).glow!);

/** The room, worked out from where the line of sight through this dot meets its walls. What's in it lies low, wide or flat on a wall: nothing in there stands up like a person or has a head. */
const ROOM = /* glsl */ `
  vec3 inGlow = vec3( 0.0 ), inSide = vec3( vSpmN.z, 0.0, -vSpmN.x ); float inOwn = fract( vRoom.z );
  float inPx = length( fwidth( vPane ) );
  if ( vRoom.x > 0.0 ) { vec2 p = vPane; float kind = floor( vRoom.z ), w = vRoom.x, h = vRoom.y, bay = floor( clamp( p.x / w, 0.0, 400.0 ) - 0.0001 ), px = inPx, blur = smoothstep( 0.03, 0.12, px ), room = 1.0;
    p.x -= bay * w; inOwn = fract( inOwn + bay * 0.618 ); vec3 hue = vec3( 1.0 );
    if ( blur < 1.0 ) {
      vec3 to = vSpmPos - cameraPosition; vec2 d = vec2( dot( to, inSide ), to.y ) / max( - dot( to, vSpmN ), 0.03 * length( to ) ); d += vec2( lessThan( abs( d ), vec2( 1e-4 ) ) ) * 2e-4;
      vec4 dice = fract( inOwn * vec4( 7.13, 31.7, 113.3, 419.9 ) ); float deep = 2.2 + 1.8 * dice.y, soft = px * 1.5 + 0.004;
      vec2 lo = vec2( -0.25 - 0.8 * dice.x, -0.85 ), hi = vec2( w + 0.25 + 0.8 * dice.z, h + 0.3 ), wall = ( mix( lo, hi, step( 0.0, d ) ) - p ) / d; float t = min( deep, min( wall.x, wall.y ) ); vec2 q = p + d * t;
      vec3 paper = dice.w < 0.3 ? vec3( 1.12, 1.0, 0.82 ) : dice.w < 0.55 ? vec3( 0.86, 1.04, 0.9 ) : dice.w < 0.8 ? vec3( 0.84, 0.98, 1.14 ) : vec3( 1.16, 0.9, 0.84 );
      if ( t == deep ) {
        hue = paper * mix( 0.68, 1.0, smoothstep( 0.1 - soft, 0.1 + soft, q.y ) );
        if ( dice.x < 0.45 ) { /* a wall of books */
          vec2 g = vec2( q.x / 0.11, ( q.y - lo.y ) / 0.36 ), c = floor( g ); float b = fract( sin( dot( c, vec2( 12.99, 78.23 ) ) + inOwn * 40.0 ) * 437.58 ), fine = smoothstep( 0.09, 0.03, px );
          vec3 spine = mix( vec3( 0.62 ), mix( vec3( 0.85, 0.5, 0.36 ), vec3( 0.42, 0.6, 0.68 ), b ) * ( 0.65 + 0.6 * fract( b * 7.0 ) ), fine ); hue = mix( hue, mix( vec3( 0.95, 0.72, 0.5 ), spine, smoothstep( 0.1, 0.16, fract( g.y ) ) ), smoothstep( soft, -soft, abs( q.x - w * dice.y ) - 0.75 ) * step( q.y, h * 0.82 ) );
        } else { /* a picture, wider than it's high */
          vec2 e = abs( q - vec2( w * ( 0.25 + 0.5 * dice.y ), h * 0.62 ) ) - vec2( 0.42, 0.26 ); float in_ = max( e.x, e.y ); hue = mix( hue, vec3( 0.5, 0.36, 0.24 ), smoothstep( soft, -soft, in_ ) ); hue = mix( hue, mix( vec3( 0.55, 0.72, 0.7 ), vec3( 1.25, 1.05, 0.75 ), smoothstep( -0.1, 0.12, q.y - h * 0.62 + 0.1 * sin( q.x * 6.0 ) ) ), smoothstep( soft, -soft, in_ + 0.05 ) );
        }
      } else if ( t == wall.x ) hue = paper * 0.74 * mix( 0.68, 1.0, smoothstep( 0.1 - soft, 0.1 + soft, q.y ) );
      else if ( d.y < 0.0 ) { hue = vec3( 0.8, 0.56, 0.36 ) * ( 0.86 + 0.14 * step( 0.5, fract( q.x * 2.6 ) ) ); vec2 rug = abs( vec2( q.x - w * 0.5, t - deep * 0.5 ) ) - vec2( 0.8, 0.55 ); hue = mix( hue, dice.z < 0.5 ? vec3( 0.95, 0.42, 0.34 ) : vec3( 0.4, 0.66, 0.74 ), smoothstep( soft, -soft, max( rug.x, rug.y ) ) ); }
      else hue = vec3( 1.1, 1.06, 0.98 );
      /* a sofa or a long table, no higher than the sill */
      float at = deep * 0.7; vec2 s = p + d * at; if ( t > at ) hue = mix( hue, mix( vec3( 0.42, 0.62, 0.56 ), vec3( 0.86, 0.5, 0.34 ), dice.x ), smoothstep( soft, -soft, max( abs( s.x - w * dice.z ) - 0.95, s.y + 0.08 ) ) );
      /* daylight comes in with you and gives out toward the back. A lamp on the ceiling lights it from the middle */
      room = kind < 0.5 ? mix( 1.55, 0.55, min( t / deep, 1.0 ) ) : 1.35 - 0.3 * length( vec2( q.x - w * 0.5, ( q.y - hi.y ) * 0.8 ) );
      if ( kind > 0.5 ) { vec2 l = abs( p + d * deep * 0.5 - vec2( w * 0.5, h + 0.02 ) ); room += 1.6 * smoothstep( 0.12, 0.05, l.y ) * smoothstep( 0.34, 0.24, l.x ); }
      /* somebody has drawn a curtain part of the way, or let the blind down */
      vec2 c = p + d * 0.09; float cloth = 0.0, fold = 1.0;
      if ( dice.z < 0.3 ) { cloth = smoothstep( -soft, soft, abs( c.x - w * 0.5 ) - w * ( 0.24 + 0.18 * dice.x ) ); fold = 0.88 + 0.16 * sin( c.x * 46.0 + sin( c.y * 1.7 ) ) * ( 1.0 - blur ); }
      else if ( dice.z < 0.48 ) { cloth = smoothstep( -soft, soft, c.y - h * ( 0.35 + 0.45 * dice.x ) ); fold = 0.9 + 0.14 * sin( c.y * 95.0 ) * smoothstep( 0.02, 0.008, px ); }
      hue = mix( hue, mix( vec3( 1.2, 1.08, 0.9 ), paper, 0.4 ), cloth ); room = mix( room, ( kind < 0.5 ? 2.1 : 0.9 ) * fold, cloth );
    }
    /* what a lamp lights is so bright the picture flattens it, so there the differences are drawn stronger */
    vec3 seen = max( hue * room, 0.12 ); if ( kind > 0.5 ) seen *= seen; seen = mix( seen, vec3( kind < 0.5 ? 0.8 : 0.7 ), blur );
    if ( kind < 0.5 ) diffuseColor.rgb *= seen; else { diffuseColor.rgb *= 0.2; inGlow = seen * ( kind < 1.5 ? ${glow("winWarm")} : ${glow("winDim")} ); }
  }`;

/** Lets anything that glows be a window with a room behind it, where its vertices say how big one is. Lamps, signs and rooms share the one shader, since each more is a wait before a match. */
export function glowing(m: THREE.MeshStandardMaterial) {
  const base = m.onBeforeCompile, key = m.customProgramCacheKey();
  m.onBeforeCompile = (s, r) => {
    base.call(m, s, r);
    shootable(s); s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 room; varying vec2 vPane; flat varying vec3 vRoom;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvPane = uv; vRoom = room;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vPane; flat varying vec3 vRoom;").replace("#include <color_fragment>", `#include <color_fragment>${ROOM}\nif ( vShot.w >= 2.0 ) diffuseColor.rgb = shotGlass( diffuseColor.rgb + 0.05 * clamp( vShot.x, 0.0, 1.0 ) );`)
      // no two panes sit quite straight in their frames, so each has its own bit of sky in it
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nif ( vRoom.x > 0.0 ) normal = normalize( normal + spmToEye( inSide * ( inOwn - 0.5 ) * 0.05 + vec3( 0.0, ( fract( inOwn * 17.0 ) - 0.5 ) * 0.05, 0.0 ) ) );")
      .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance = ( totalEmissiveRadiance + inGlow ) * shotLeft();")
      // with the glass out there's a dark room, and hardly any of the evening sky that whole glass shows. The cracks stay light
      .replace("#include <opaque_fragment>", "if ( vRoom.x > 0.0 && vShot.w >= 2.0 ) outgoingLight *= mix( 1.0, shotCrack() > 0.3 ? 0.8 : 0.3, clamp( vShot.x, 0.0, 1.0 ) );\n#include <opaque_fragment>");
  };
  m.customProgramCacheKey = () => `glow${key}`;
}
let made: THREE.MeshStandardMaterial | null = null;
/** Glass that differs from a `lamp` only in its numbers, so it's drawn with the lamp's own shader. */
function material(lamp: THREE.MeshStandardMaterial) {
  if (made) return made; const m = made = new THREE.MeshStandardMaterial().copy(lamp); m.color.setScalar(DIM); m.emissive.set(0); m.roughness = 0.07; m.normalScale.set(0, 0);
  glowing(lit(m, "world")); return m;
}
let on = true, change = () => {};
/** Shows the rooms or the plain glass, from the graphics settings, which can change while a map is up. Plain glass costs just what it did before there were rooms. */
export const lookIn = (yes: boolean) => { on = yes; change(); };
/** Puts rooms behind a map's windows, once it has been put together and before it's first drawn. Each surface's mesh goes by the surface's name, and `lamp` is what anything glowing is made of. */
export function furnish(k: Pick<Raised, "batches">, world: Collision, bounds: { min: V3; max: V3 }, group: THREE.Group, lamp: THREE.MeshStandardMaterial): { geo: THREE.BufferGeometry; from: Indoors["from"] } | null {
  change = () => {}; const r = indoors(k, world, bounds); if (!r.idx.length) return null;
  const g = new THREE.BufferGeometry(); for (const [name, from, size] of [["position", r.pos, 3], ["normal", r.nor, 3], ["color", r.col, 3], ["uv", r.uv, 2], ["room", r.room, 3]] as const) g.setAttribute(name, new THREE.Float32BufferAttribute(from, size)); g.setIndex(r.idx);
  const m = new THREE.Mesh(g, material(lamp)); m.layers.enable(LAYER.staticShadow); m.matrixAutoUpdate = m.frustumCulled = false; group.add(m);
  const panes = GLASS.flatMap((id) => { const was = group.getObjectByName(id); return was instanceof THREE.Mesh ? [{ shape: was.geometry as THREE.BufferGeometry, all: was.geometry.index as THREE.BufferAttribute, rest: new THREE.Uint32BufferAttribute(k.batches.get(id)!.idx, 1) }] : []; });
  change = () => { m.visible = on; for (const p of panes) p.shape.setIndex(on ? p.rest : p.all); }; change(); return { geo: g, from: r.from };
}
