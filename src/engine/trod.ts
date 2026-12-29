import * as THREE from "three";
import { slanted } from "./slant";
import type { SurfaceId } from "../world/surfaces";

interface Trod {
  /** how much of all this there is, from 0 to 1 */ much: number;
  /** what feet do to its shine along the ways people walk: below 0 they polish it, above 0 they dull it */ feet: number;
  /** how far apart its own boards and stones are pushed in colour. 1 leaves the scan alone */ grain?: number;
  /** which tile of the scan a spot is on, so every one can be a little different: how its coordinates turn into rows and columns, or how many metres a tile is */ tiles?: [xx: number, xy: number, yx: number, yy: number] | number;
  /** cloth takes no scuffs and holds no shine */ soft?: boolean;
}
const FLOORS: Partial<Record<SurfaceId, Trod>> = {
  parquet: { much: 1, feet: 0.16, grain: 1.35 }, wood: { much: 0.8, feet: -0.1, grain: 1.2 }, woodLight: { much: 0.8, feet: 0.12, grain: 1.25 },
  floorTile: { much: 0.9, feet: -0.12, tiles: [3, 3, 3, -3] }, whiteTile: { much: 0.8, feet: 0.1 }, granite: { much: 0.9, feet: -0.16, tiles: [5, 0, 0, 5] }, terracotta: { much: 0.8, feet: -0.1 },
  marble: { much: 0.85, feet: -0.14, tiles: 1.5 }, slab: { much: 0.9, feet: -0.1 }, rubber: { much: 1, feet: -0.12 }, carpet: { much: 1, feet: 0, soft: true },
  concrete: { much: 1, feet: -0.2 }, enamel: { much: 0.8, feet: 0.1 },
};

/** Six metres of floor that's been lived on: in red where it's gone patchy, in green scuffs and scratches, in blue what's been spilled, in alpha the grain of the dirt. It joins up with itself on every side. */
const N = 1024, METRES = 6;
let sheet: THREE.DataTexture | null = null;
export function marks() {
  if (sheet) return sheet;
  let seed = 11; const rand = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + ((seed - 1) / 2147483646) * (b - a); }, out = new Uint8Array(N * N * 4), scuffs = new Float32Array(N * N), stains = new Float32Array(N * N);
  const noise = (cells: number) => { const g = Float32Array.from({ length: cells * cells }, () => rand()); return (x: number, y: number) => { const u = (x / N) * cells, v = (y / N) * cells, i = Math.floor(u), j = Math.floor(v), s = (u - i) ** 2 * (3 - 2 * (u - i)), t = (v - j) ** 2 * (3 - 2 * (v - j)), at = (a: number, b: number) => g[((b + cells) % cells) * cells + ((a + cells) % cells)]!; return (at(i, j) * (1 - s) + at(i + 1, j) * s) * (1 - t) + (at(i, j + 1) * (1 - s) + at(i + 1, j + 1) * s) * t; }; };
  const dab = (a: Float32Array, x: number, y: number, r: number, k: number) => { const R = Math.ceil(r + 1); for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const v = k * Math.min(1, Math.max(0, r + 0.7 - Math.hypot(i, j))); if (v <= 0) continue; const q = ((Math.floor(y) + j + N) % N) * N + ((Math.floor(x) + i + N) % N); if (v > a[q]!) a[q] = v; } };
  // heels skid, chairs are dragged, and grit under a sole leaves a hair of a line
  const stroke = (long: number, wide: number, bend: number, k: number) => { let x = rand(0, N), y = rand(0, N), a = rand(0, 6.283); const turn = rand(-bend, bend), n = Math.round(long); for (let i = 0; i < n; i++) { const t = i / n; dab(scuffs, (x + N) % N, (y + N) % N, wide * Math.sin(Math.PI * Math.min(1, t * 1.6 + 0.12)) ** 0.5, k * (1 - t) ** 0.6 * rand(0.55, 1)); x += Math.cos(a); y += Math.sin(a); a += turn; } };
  for (let i = 0; i < 70; i++) stroke(rand(8, 70), rand(0.6, 2.1), 0.05, rand(0.2, 0.75)); for (let i = 0; i < 260; i++) stroke(rand(30, 200), rand(0.3, 0.9), 0.008, rand(0.35, 0.8)); for (let i = 0; i < 14; i++) stroke(rand(90, 260), rand(1, 2), 0.006, rand(0.4, 0.7));
  // drops, splashes and what was under a glass
  for (let i = 0; i < 120; i++) dab(stains, rand(0, N), rand(0, N), rand(1, 4), rand(0.5, 1));
  for (let i = 0; i < 14; i++) { const x = rand(0, N), y = rand(0, N), r = rand(9, 46), k = rand(0.15, 0.5), a = rand(0, 6), b = rand(0, 6); for (let j = Math.floor(-r * 1.5); j <= r * 1.5; j++) for (let c = Math.floor(-r * 1.5); c <= r * 1.5; c++) { const t = Math.atan2(j, c), e = r * (1 + 0.24 * Math.sin(2 * t + a) + 0.06 * Math.sin(3 * t + b)), d = Math.hypot(c, j) / e; if (d > 1) continue; const q = ((Math.floor(y) + j + N) % N) * N + ((Math.floor(x) + c + N) % N); stains[q] = Math.max(stains[q]!, k * (0.5 + 0.5 * d ** 6) * Math.min(1, (1 - d) * r * 0.5)); } }
  for (let i = 0; i < 7; i++) { const x = rand(0, N), y = rand(0, N), r = rand(6, 8); for (let j = -10; j <= 10; j++) for (let c = -10; c <= 10; c++) { const v = Math.max(0, 1 - Math.abs(Math.hypot(c, j) - r) / 1.1) * (0.5 + 0.35 * Math.sin(Math.atan2(j, c) + i)); const q = ((Math.floor(y) + j + N) % N) * N + ((Math.floor(x) + c + N) % N); stains[q] = Math.max(stains[q]!, v); } }
  const [a, b, c, d, e] = [noise(5), noise(11), noise(29), noise(96), noise(300)] as const;
  for (let y = 0, q = 0; y < N; y++) for (let x = 0; x < N; x++, q++) { const fine = d(x, y) * 0.5 + e(x, y) * 0.5; out[q * 4] = 255 * (a(x, y) * 0.45 + b(x, y) * 0.35 + c(x, y) * 0.2); out[q * 4 + 1] = 255 * Math.min(1, scuffs[q]!); out[q * 4 + 2] = 255 * Math.min(1, stains[q]!); out[q * 4 + 3] = 255 * fine; }
  sheet = new THREE.DataTexture(out, N, N, THREE.RGBAFormat); sheet.wrapS = sheet.wrapT = THREE.RepeatWrapping; sheet.magFilter = THREE.LinearFilter; sheet.minFilter = THREE.LinearMipmapLinearFilter; sheet.generateMipmaps = true; slanted(sheet, 4); sheet.needsUpdate = true;
  return sheet;
}

/** Makes an indoor floor look walked on: paths worn along the open middle, dirt gathered where nobody treads, scuffs, spills, and a shine that isn't the same all over. Goes on before `roomy`, which knows where the walls are. */
export function trod(m: THREE.MeshStandardMaterial, id: SurfaceId, mean: number) {
  const f = FLOORS[id]; if (!f) return; const base = m.onBeforeCompile, key = m.customProgramCacheKey(), n = (v: number) => v.toFixed(3);
  m.onBeforeCompile = (s, r) => {
    base.call(m, s, r); s.uniforms.uMarks = { value: marks() }; s.uniforms.uTrod = { value: new THREE.Vector4(f.much, f.feet, (f.grain ?? 1) - 1, mean) }; if (Array.isArray(f.tiles)) s.uniforms.uTiles = { value: new THREE.Vector4(...f.tiles) };
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", `#include <common>\nuniform sampler2D uMarks; /* how much of it, what feet do to the shine, its grain, and how light the scan is */ uniform vec4 uTrod;${Array.isArray(f.tiles) ? " uniform vec4 uTiles;" : ""}`)
      .replace("#include <color_fragment>", `#include <color_fragment>
        vec2 tdX = dFdx( vSpmPos.xz ) * ${n(1 / METRES)}, tdY = dFdy( vSpmPos.xz ) * ${n(1 / METRES)}; float tdRough = 0.0; vec2 tdTilt = vec2( 0.0 ); float tdOn = SPM_WEAR * uTrod.x * rmIn * smoothstep( 0.7, 0.9, spmGeoN.y );
        if ( tdOn > 0.0 ) {
          vec2 q = vSpmPos.xz * ${n(1 / METRES)}; vec4 near_ = textureGrad( uMarks, q, tdX, tdY ), wide = textureLod( uMarks, spmSpin( vec2( 0.231, 0.139 ), q ) + 0.31, max( 0.0, log2( max( length( tdX ), length( tdY ) ) * 276.0 ) - 1.0 ) );
          float edge = 1.0 - clamp( rmHere.x / 0.34, 0.0, 1.0 ), path = smoothstep( 0.44, 0.6, wide.r * 0.75 + near_.r * 0.25 ) * ( 1.0 - edge ), dirt = clamp( edge * edge * ( 0.55 + near_.a ) + ( smoothstep( 0.52, 0.3, wide.r ) * near_.r ) * 0.8, 0.0, 1.0 );
          vec3 c = diffuseColor.rgb; float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
          ${f.grain ? `{ c *= pow( clamp( dot( sampledDiffuseColor.rgb, vec3( 0.333 ) ) / uTrod.w, 0.25, 2.5 ), uTrod.z ); }` : ""}
          ${f.tiles ? `{ vec2 cell = floor( ${Array.isArray(f.tiles) ? "vec2( dot( vMapUv, uTiles.xy ), dot( vMapUv, uTiles.zw ) )" : `vSpmPos.xz / ${n(f.tiles)}`} ); float h = spmHash( vec3( cell * 0.37 + 3.1, floor( vSpmPos.y ) ) ), g = fract( h * 57.3 ); c *= 0.9 + 0.18 * h; tdRough += ( g - 0.5 ) * 0.16; tdTilt = ( vec2( g, fract( h * 191.7 ) ) - 0.5 ) * 0.022; }` : ""}
          c *= mix( mix( 0.72, 0.36, smoothstep( 0.03, 0.14, l ) ), 1.45, smoothstep( 0.2, 0.8, wide.r * 0.5 + near_.r * 0.5 ) );
          c = mix( c, ${f.soft ? "c * vec3( 0.7, 0.68, 0.66 )" : "mix( vec3( l ), c, 0.78 ) * 1.1 + 0.006"}, path * ${f.soft ? "0.55" : "0.8"} );
          c = mix( c, c * vec3( 0.5, 0.44, 0.38 ), dirt * ${f.soft ? "0.55" : "0.75"} );
          ${f.soft ? "" : `c = mix( c, l > 0.09 ? c * 0.14 : c * 1.8 + 0.035, min( near_.g * ( 0.6 + 0.8 * path ), 0.9 ) );`}
          c = mix( c, c * vec3( 0.3, 0.23, 0.17 ), min( near_.b * ( 0.5 + 0.9 * near_.a ), 0.9 ) );
          diffuseColor.rgb = mix( diffuseColor.rgb, c, tdOn );
          tdRough = tdOn * ( tdRough + ( near_.r - 0.5 ) * 0.55 + ( wide.r - 0.5 ) * 0.4 + ( near_.a - 0.5 ) * 0.14 + path * uTrod.y + dirt * 0.3 + near_.g * 0.22 - near_.b * 0.14 );
        }`)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
        roughnessFactor = clamp( roughnessFactor + tdRough, 0.12, 1.0 );`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        ${f.tiles ? "if ( tdOn > 0.0 ) normal = normalize( normal + spmToEye( vec3( tdTilt.x, 0.0, tdTilt.y ) ) * tdOn );" : ""}`);
  };
  m.customProgramCacheKey = () => `trod${!!f.grain}${Array.isArray(f.tiles) ? "uv" : f.tiles ?? ""}${!!f.soft}${key}`;
}
