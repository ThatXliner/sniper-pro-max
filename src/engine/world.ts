import { at as file, stream, streaming } from "./files";
import * as THREE from "three";
import { MeshBVH } from "three-mesh-bvh";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { buildKit, stamp } from "../world/build";
import type { Batch, MapDef } from "../world/kit";
import { RAISED, SURFACE_IDS, surfaceAlbedo, surfaceOf, type Surface, type SurfaceId } from "../world/surfaces";
import { propOf, type PropId } from "../world/props";
import { Belfry } from "./bells";
import { Glazing } from "./panes";
import { fallsMaterial } from "./falls";
import { lampAirMaterial, lensMaterial } from "./lens";
import { bound } from "./bound";
import { LAYER, lit, shared } from "./lighting";
import type { Pipeline } from "./pipeline";
import { LIE, relief } from "./relief";
import { isWet, shoreOf } from "./shore";
import { damp, isRough, seaMaterial, setShore, waterMaterial } from "./water";
import { handled, worn } from "./worn";
import { findRoom, followQuality, roomy, setRoom } from "./room";
import { marks, trod } from "./trod";
import albedo from "../world/albedo.json";
import { setWeather, weathered } from "./weather";

const texLoader = new THREE.TextureLoader();
export const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const texCache = new Map<string, THREE.Texture>();
const texWait: Promise<unknown>[] = [];

export function surfaceMap(name: string, kind: "diff" | "nor" | "arm") {
  const key = `${name}_${kind}`;
  let t = texCache.get(key);
  if (!t) {
    let done!: () => void;
    texWait.push(new Promise<void>((r) => (done = r)));
    t = texLoader.load(file(`/tex/${key}.webp`), () => done(), undefined, () => done());
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    if (kind === "diff") t.colorSpace = THREE.SRGBColorSpace;
    texCache.set(key, t);
  }
  return t;
}
/** A fetch the boot screen's progress bar counts, like the files three.js loaders already report. */
const counted = async <T>(url: string, read: (r: Response) => Promise<T>) => { THREE.DefaultLoadingManager.itemStart(url); try { const r = await fetch(url); let n = 0; return await read(new Response(r.body!.pipeThrough(new TransformStream({ transform(c, to) { stream.on?.(url, (n += c.byteLength)); to.enqueue(c); } })), r)); } finally { THREE.DefaultLoadingManager.itemEnd(url); } };
export const texturesReady = () => Promise.all(texWait);

/** Sand seen from far off: the average of the scan, broken up by drifts tens of metres wide and streaks along the wind. */
const DUNE = (mean: number[]) => /* glsl */ `{
  float away = smoothstep( 9.0, 55.0, length( vViewPosition ) ), broad = spmNoise( vSpmPos * vec3( 0.045, 0.0, 0.021 ) ) * 0.6 + spmNoise( vSpmPos * vec3( 0.16, 0.0, 0.05 ) + 7.0 ) * 0.4, streak = spmNoise( vSpmPos * vec3( 1.9, 0.0, 0.22 ) );
  diffuseColor.rgb = mix( diffuseColor.rgb, diffuse * vec3( ${mean.map((v) => v.toFixed(4)).join(", ")} ) * mix( 0.92, 1.06, spmBig ), away );
  diffuseColor.rgb *= mix( vec3( 0.84, 0.79, 0.74 ), vec3( 1.1, 1.11, 1.12 ), broad ) * mix( 0.95, 1.05, streak );
}`;

/** Ground you can look across. Up close it's the scan, laid twice at different turns and sizes. */
const LAND = (mean: number[]) => /* glsl */ `{
  float away = smoothstep( 16.0, 90.0, length( vViewPosition ) ), broad = spmNoise( vSpmPos * vec3( 0.07, 0.0, 0.07 ) ) * 0.62 + spmNoise( vSpmPos * vec3( 0.021, 0.0, 0.021 ) + 5.0 ) * 0.38;
  if ( rlPick > 0.01 ) diffuseColor.rgb = mix( diffuseColor.rgb, diffuse * textureGrad( map, ${LIE.turn} * rlUv + 0.37, ${LIE.turn} * rlDx, ${LIE.turn} * rlDy ).rgb * mix( 1.0, rlDark, 0.6 ) * mix( 0.8, 1.14, spmBig ), rlPick );
  diffuseColor.rgb = mix( diffuseColor.rgb, diffuse * vec3( ${mean.map((v) => v.toFixed(4)).join(", ")} ), away * 0.7 ) * mix( vec3( 0.78, 0.8, 0.76 ), vec3( 1.16, 1.13, 1.1 ), broad );
}`;
/** Where one ground gives out over another the edge follows the grain of both. */
const LAID = (mean: number[]) => /* glsl */ `if ( vFade < 1.5 ) {
  float lum = dot( diffuseColor.rgb, vec3( 0.333 ) ) / ( dot( diffuse, vec3( 0.333 ) ) * ${((mean[0]! + mean[1]! + mean[2]!) / 3).toFixed(4)} ), f = vFade + ( spmNoise( vSpmPos * 1.7 ) - 0.5 ) * 0.5 + ( spmNoise( vSpmPos * 7.0 ) - 0.5 ) * 0.4 + ( spmNoise( vSpmPos * 31.0 ) - 0.5 ) * 0.22 + clamp( lum - 1.0, -0.5, 0.5 ) * 0.25;
  diffuseColor.a = smoothstep( 0.44, 0.56, f ) * step( 0.002, vFade ); if ( diffuseColor.a < 0.02 ) discard;
}`;

const materials = new Map<SurfaceId | `${SurfaceId}${"+" | "~"}`, THREE.Material>();
/** @param laid when some of it thins out over other ground, @param rough when it's open sea */
function surfaceMaterial(id: SurfaceId, laid = false, rough = false): THREE.Material {
  const key = rough && isWet(id) ? (`${id}~` as const) : laid ? (`${id}+` as const) : id, made = materials.get(key);
  if (made) return made; let m: THREE.MeshStandardMaterial;
  const s: Surface = surfaceOf(id), mean = albedo[s.tex] as number[];
  if (s.leaf) {
    m = new THREE.MeshStandardMaterial({ color: s.tint ?? 0xffffff, map: surfaceMap(s.tex, "diff"), alphaMap: surfaceMap(s.tex, "arm"), alphaTest: 0.4, alphaToCoverage: true, roughness: s.rough ?? 1, metalness: 0, vertexColors: true, side: THREE.DoubleSide });
    m.color.multiplyScalar(s.gain ?? 1); lit(m, "world", { cloth: true, leaf: true }); materials.set(key, m); return m;
  }
  if (s.decal) {
    m = new THREE.MeshStandardMaterial({ map: surfaceMap(s.tex, "diff"), alphaMap: surfaceMap(s.tex, "arm"), normalMap: s.decal === "relief" ? surfaceMap(s.tex, "nor") : null, roughness: s.rough ?? 1, metalness: 0, vertexColors: true, transparent: true, depthWrite: false });
    lit(m, "world", { grime: true, decal: true }); roomy(m); materials.set(key, m); return m;
  }
  if (id === "lens") { materials.set(id, (m = lensMaterial())); return m; }
  if (id === "lampAir") { const air = lampAirMaterial(); materials.set(id, air); return air; }
  if (s.bound) {
    m = new THREE.MeshStandardMaterial({ map: surfaceMap(s.tex, "diff"), normalMap: surfaceMap(s.tex, "nor"), roughnessMap: surfaceMap(s.tex, "arm"), metalnessMap: surfaceMap(s.tex, "arm"), metalness: 1, roughness: s.rough ?? 1, vertexColors: true });
    m.color.multiplyScalar(s.gain ?? 1); bound(lit(m, "world")); materials.set(key, m); return m;
  }
  if (id === "falls") { materials.set(id, (m = fallsMaterial())); return m; }
  if (isWet(id)) { const tint = s.tint ?? 0xffffff, dull = s.rough ?? 0.06, ripples = surfaceMap("water", "nor"); materials.set(key, (m = rough ? seaMaterial(tint, dull, ripples) : waterMaterial(tint, dull, id === "river" ? 0.5 : 1, ripples))); return m; }
  m = new THREE.MeshStandardMaterial({
    color: s.tint ?? 0xffffff, map: surfaceMap(s.tex, "diff"), normalMap: surfaceMap(s.tex, "nor"), roughnessMap: surfaceMap(s.tex, "arm"), metalnessMap: surfaceMap(s.tex, "arm"), aoMap: surfaceMap(s.tex, "arm"),
    metalness: 1, roughness: s.rough ?? 1, vertexColors: true, side: s.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
  });
  m.color.multiplyScalar(s.gain ?? 1);
  if (RAISED.has(s.tex)) { m.metalness = 0; m.metalnessMap = null; }
  if (id === "cloth") { m.map = null; m.metalness = 0; m.metalnessMap = null; m.normalScale.set(0.6, 0.6); }
  if (s.even) { m.map = m.metalnessMap = m.aoMap = null; m.metalness = 0; m.color.setRGB(...surfaceAlbedo(id)); m.normalScale.setScalar(s.worn ? 0.26 : 0.12); }
  if (s.emissive !== undefined) { m.map = null; m.color.set(0); m.emissive.set(s.emissive); m.emissiveIntensity = s.glow ?? 1; }
  if (laid) m.alphaToCoverage = true;
  lit(m, "world", { grime: s.grime, cloth: id === "cloth", laid, extraFragment: [s.dune ? DUNE(mean) : "", s.land ? LAND(mean) : "", laid ? LAID(mean) : ""].join("") || undefined });
  if (s.deep) relief(m, { deep: s.deep, land: s.land, slopes: s.slopes, tile: s.tile });
  if (s.weathered !== undefined) weathered(m, s.weathered); if (s.dune) damp(m);
  if (s.worn) worn(m, s.worn);
  if ((s.even && id !== "glass") || id === "cloth") handled(m, surfaceMap(s.tex, "diff"), marks(), mean, id === "cloth" ? 0.6 : 1);
  if (s.emissive === undefined) { trod(m, id, (mean[0]! + mean[1]! + mean[2]!) / 3); roomy(m, { edges: id !== "cloth" }); }
  materials.set(key, m);
  return m;
}
let shade: THREE.MeshBasicMaterial | null = null;
/** Leaves cast the shadow of a leaf and not of the card it's on. */
const leafShade = () => (shade ??= Object.assign(new THREE.MeshBasicMaterial({ alphaMap: surfaceMap("leaves", "arm"), alphaTest: 0.4, colorWrite: false, side: THREE.DoubleSide }), { allowOverride: false }));

export interface RayHit { point: THREE.Vector3; normal: THREE.Vector3; distance: number; surface: SurfaceId; /** the thing it met, when that isn't the map */ block?: Block }
/** An upright box that isn't part of the map but is every bit as solid while it's in `Collision.blocks`. `x,y,z` is the middle of its foot, `ux,uz` the way its width runs, and the rest are half its width, half its depth and its height, which may change while it stands. */
export interface Block { x: number; y: number; z: number; ux: number; uz: number; wide: number; deep: number; tall: number; surface: SurfaceId }
const AXES = [0, 1, 2] as const;

/** The map, and whatever else stands on it for a while: raycasts for bullets and sight, capsule sweeps for bodies. */
export class Collision {
  readonly bvh: MeshBVH;
  /** what stands on the map just now. Whoever puts one in takes it out again, and calls `stir` both times */ blocks: Block[] = []; /** goes up whenever `blocks` changes, for anyone who planned around them */ stirred = 0;
  private surf: Uint8Array;
  private clip: Uint8Array;
  private ray = new THREE.Ray();
  private tri = new THREE.Triangle();
  private seg = new THREE.Line3(); private box = new THREE.Box3(); private a = new THREE.Vector3(); private b = new THREE.Vector3();
  constructor(soup: { pos: ArrayLike<number>; surface: ArrayLike<number>; solid: number[] | Uint8Array }) {
    const keep: number[] = [];
    soup.solid.forEach((s: number, i: number) => { if (s) keep.push(i); });
    const pos = new Float32Array(keep.length * 9);
    this.surf = new Uint8Array(keep.length); this.clip = new Uint8Array(keep.length);
    keep.forEach((t, k) => { for (let i = 0; i < 9; i++) pos[k * 9 + i] = soup.pos[t * 9 + i]!; this.surf[k] = soup.surface[t]!; this.clip[k] = soup.solid[t] === 2 ? 1 : 0; });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    this.bvh = new MeshBVH(g, { indirect: true });
  }
  /** The same map with nothing standing on it, for a room that shares the map with other rooms. */
  apart(): Collision { return Object.assign(Object.create(Collision.prototype) as Collision, this, { blocks: [], stirred: 0, alone: undefined }); }
  private alone?: Collision;
  /** The map with nothing standing on it. */
  get bare(): Collision { return (this.alone ??= this.apart()); }
  /** Whether a spot is under a block, or within `pad` metres of being. With `y`, only a block somebody standing at that height would walk into. */
  walled(x: number, z: number, pad: number, y?: number) { return this.blocks.some((b) => (y === undefined || (y > b.y - 1.8 && y < b.y + b.tall)) && Math.abs((x - b.x) * b.ux + (z - b.z) * b.uz) < b.wide + pad && Math.abs((z - b.z) * b.ux - (x - b.x) * b.uz) < b.deep + pad); }
  stir() { this.stirred++; }
  /** Where a ray meets a block, as the map's own triangles would answer: the near face, or the far one from inside. */
  private meet(o: THREE.Vector3, d: THREE.Vector3, near: number, far: number): RayHit | null {
    let best: RayHit | null = null;
    for (const b of this.blocks) {
      const p = [(o.x - b.x) * b.ux + (o.z - b.z) * b.uz, o.y - b.y, (o.z - b.z) * b.ux - (o.x - b.x) * b.uz], v = [d.x * b.ux + d.z * b.uz, d.y, d.z * b.ux - d.x * b.uz], lo = [-b.wide, 0, -b.deep], hi = [b.wide, b.tall, b.deep]; let t0 = -Infinity, t1 = Infinity, a0 = 0, a1 = 0;
      for (const a of AXES) { if (Math.abs(v[a]!) < 1e-9) { if (p[a]! < lo[a]! || p[a]! > hi[a]!) { t0 = Infinity; break; } continue; } const x = (lo[a]! - p[a]!) / v[a]!, y = (hi[a]! - p[a]!) / v[a]!, i = Math.min(x, y), j = Math.max(x, y); if (i > t0) { t0 = i; a0 = a; } if (j < t1) { t1 = j; a1 = a; } }
      if (t0 > t1) continue; const out = t0 < near, t = out ? t1 : t0, a = out ? a1 : a0; if (t < near || t > (best?.distance ?? far)) continue;
      const n = [0, 0, 0]; n[a] = v[a]! > 0 ? -1 : 1; best = { point: o.clone().addScaledVector(d, t), normal: new THREE.Vector3(n[0]! * b.ux - n[2]! * b.uz, n[1]!, n[0]! * b.uz + n[2]! * b.ux), distance: t, surface: b.surface, block: b };
    }
    return best;
  }
  cast(o: THREE.Vector3, d: THREE.Vector3, far: number, near = 0, clips = false): RayHit | null {
    const map = this.map(o, d, far, near, clips); return this.blocks.length ? this.meet(o, d, near, map?.distance ?? far) ?? map : map;
  }
  private map(o: THREE.Vector3, d: THREE.Vector3, far: number, near: number, clips: boolean): RayHit | null {
    this.ray.origin.copy(o); this.ray.direction.copy(d);
    // however many clip volumes are in the way, whatever stands behind them still counts
    for (let start = near; ;) {
      const h = this.bvh.raycastFirst(this.ray, THREE.DoubleSide, start, far);
      if (!h) return null;
      const f = h.faceIndex!;
      if (this.clip[f] && !clips) { start = h.distance + 0.01; continue; }
      const n = h.face!.normal.clone(); if (n.dot(d) > 0) n.negate();
      return { point: h.point.clone(), normal: n, distance: h.distance, surface: SURFACE_IDS[this.surf[f]!]! };
    }
  }
  /** True when nothing solid lies between two points. */
  clear(a: THREE.Vector3, b: THREE.Vector3): boolean {
    this.ray.origin.copy(a); this.ray.direction.subVectors(b, a);
    const L = this.ray.direction.length(); if (L < 1e-3) return true;
    this.ray.direction.divideScalar(L); if (this.blocks.length && this.meet(a, this.ray.direction, 0, L - 0.02)) return false;
    // a clip volume hides nothing, but whatever stands behind it still does
    for (let near = 0; ;) { const h = this.bvh.raycastFirst(this.ray, THREE.DoubleSide, near, L - 0.02); if (!h) return true; if (!this.clip[h.faceIndex!]) return false; near = h.distance + 0.01; }
  }
  /** True when `p` is inside a clip volume. They're closed boxes, so straight up from inside one there are more of their faces to leave through than to come in by, however they overlap. */
  fenced(p: THREE.Vector3): boolean {
    this.ray.origin.copy(p); this.ray.direction.set(0, 1, 0); const at = this.bvh.geometry.attributes.position!, counted: { d: number; f: number }[] = []; let depth = 0;
    const corner = (f: number, i: number) => `${at.getX(f * 3 + i)},${at.getY(f * 3 + i)},${at.getZ(f * 3 + i)}`, edge = (a: number, b: number) => [0, 1, 2].filter((i) => [0, 1, 2].some((j) => corner(a, i) === corner(b, j))).length >= 2;
    for (const h of this.bvh.raycast(this.ray, THREE.DoubleSide, 0, 100)) {
      const f = h.faceIndex!; if (!this.clip[f]) continue;
      // a ray through the edge between one face's two triangles hits both
      if (counted.some((c) => Math.abs(c.d - h.distance) < 1e-4 && edge(c.f, f))) continue; counted.push({ d: h.distance, f }); depth += h.face!.normal.y > 0 ? 1 : -1;
    }
    return depth > 0;
  }
  /** True when nothing at all is inside the box, clip volumes included. */
  empty(b: THREE.Box3) { return !this.blocks.some((k) => { const r = Math.hypot(k.wide, k.deep); return b.max.y > k.y && b.min.y < k.y + k.tall && b.max.x > k.x - r && b.min.x < k.x + r && b.max.z > k.z - r && b.min.z < k.z + r; }) && !this.bvh.shapecast({ intersectsBounds: (n) => n.intersectsBox(b), intersectsTriangle: (t: THREE.Triangle) => b.intersectsTriangle(t) }); }
  /** Pushes a vertical capsule (feet at `p`) out of the world. Returns the summed contact normal info.
   * @param clips false to pass through clip volumes, as bots that walk the grid always have */
  capsule(p: THREE.Vector3, radius: number, height: number, out: Contact, clips = true): Contact {
    out.ground = false; out.wall = false; out.ceil = false; out.groundN.set(0, 0, 0); out.wallN.set(0, 0, 0);
    for (let it = 0; it < 4; it++) {
      let moved = false;
      this.seg.start.set(p.x, p.y + radius, p.z); this.seg.end.set(p.x, p.y + Math.max(radius + 0.01, height - radius), p.z);
      this.box.setFromPoints([this.seg.start, this.seg.end]).expandByScalar(radius);
      this.bvh.shapecast({
        intersectsBounds: (b) => b.intersectsBox(this.box),
        intersectsTriangle: (t: THREE.Triangle, i: number) => {
          if (!clips && this.clip[i]) return false;
          this.tri.copy(t);
          const d = (t as unknown as { closestPointToSegment(s: THREE.Line3, a: THREE.Vector3, b: THREE.Vector3): number }).closestPointToSegment(this.seg, this.a, this.b);
          if (d >= radius) return false;
          const n = this.b.sub(this.a);
          if (d < 1e-6) { this.tri.getNormal(n); } else n.divideScalar(d);
          const push = radius - d;
          this.seg.start.addScaledVector(n, push); this.seg.end.addScaledVector(n, push);
          moved = true;
          if (n.y > 0.64) { out.ground = true; out.groundN.add(n); } else if (n.y < -0.5) out.ceil = true; else { out.wall = true; out.wallN.add(n); }
          return false;
        },
      });
      for (const k of this.blocks) {
        // upright against upright, so in the block's own frame it's a point against a rectangle and one span of heights against another
        const s = this.seg.start, lx = (s.x - k.x) * k.ux + (s.z - k.z) * k.uz, lz = (s.z - k.z) * k.ux - (s.x - k.x) * k.uz, lo = s.y - k.y, hi = this.seg.end.y - k.y, n = this.a;
        n.set(lx - Math.max(-k.wide, Math.min(k.wide, lx)), lo > k.tall ? lo - k.tall : hi < 0 ? hi : 0, lz - Math.max(-k.deep, Math.min(k.deep, lz))); const d = n.length(); if (d >= radius) continue;
        let push = radius - d; if (d > 1e-6) n.divideScalar(d); else { const up = k.tall - lo, x = k.wide - Math.abs(lx), z = k.deep - Math.abs(lz), least = Math.min(up, x, z); push = least + radius; if (least === up) n.set(0, 1, 0); else if (least === x) n.set(Math.sign(lx) || 1, 0, 0); else n.set(0, 0, Math.sign(lz) || 1); }
        n.set(n.x * k.ux - n.z * k.uz, n.y, n.x * k.uz + n.z * k.ux); this.seg.start.addScaledVector(n, push); this.seg.end.addScaledVector(n, push); moved = true;
        if (n.y > 0.64) { out.ground = true; out.groundN.add(n); } else if (n.y < -0.5) out.ceil = true; else { out.wall = true; out.wallN.add(n); }
      }
      p.set(this.seg.start.x, this.seg.start.y - radius, this.seg.start.z);
      if (!moved) break;
    }
    if (out.wall) { out.wallN.y = 0; if (out.wallN.lengthSq() > 1e-6) out.wallN.normalize(); else out.wall = false; }
    if (out.ground) out.groundN.normalize();
    return out;
  }
}
export interface Contact { ground: boolean; wall: boolean; ceil: boolean; groundN: THREE.Vector3; wallN: THREE.Vector3 }
export const newContact = (): Contact => ({ ground: false, wall: false, ceil: false, groundN: new THREE.Vector3(), wallN: new THREE.Vector3() });

export interface World { def: MapDef; group: THREE.Group; collision: Collision; sun: THREE.Vector3; bounds: THREE.Box3; /** a number for its shape */ stamp: number; belfry: Belfry; glazing: Glazing }

const propCache = new Map<PropId, Promise<THREE.Mesh[]>>();
function propMeshes(id: PropId) {
  let p = propCache.get(id);
  if (!p) propCache.set(id, (p = gltf.loadAsync(file(`/models/${id}.glb`), streaming(file(`/models/${id}.glb`))).then((g) => {
    const def = propOf(id), out: THREE.Mesh[] = [];
    g.scene.updateMatrixWorld(true);
    const seen = new Map<THREE.Material, THREE.MeshStandardMaterial>();
    g.scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      let named: THREE.Object3D | null = o, ok = !def.nodes;
      while (named && !ok) { if (def.nodes?.includes(named.name)) ok = true; named = named.parent; }
      if (!ok) return;
      let m = seen.get(o.material);
      if (!m) {
        const src = o.material as THREE.MeshPhysicalMaterial, glass = src.transmission > 0 && src.name.endsWith("_glass");
        // glass that bends light makes three draw the whole map a second time, every frame, for the sake of a lamp
        if (src.transmission > 0) src.transmission = 0;
        m = lit(src, "prop"); roomy(m); if (glass) { m.transparent = true; m.opacity = 0.25; m.depthWrite = false; } else if (m.transparent) { m.transparent = false; m.alphaTest = 0.5; } seen.set(o.material, m);
      }
      const mesh = new THREE.Mesh(o.geometry, m); mesh.matrix.copy(o.matrixWorld); out.push(mesh);
    });
    return out;
  })));
  return p;
}

/** Takes shapes off the graphics card, whatever `keep` says is still wanted aside. Three puts one back if it's drawn again, so a shape something else shares only costs the time to send it. */
export function unload(o: THREE.Object3D, keep?: Set<THREE.BufferGeometry>) {
  o.traverse((q) => {
    // everybody's clothes are shared, and only the bones are their own
    if (q instanceof THREE.SkinnedMesh) { q.skeleton.dispose(); return; }
    if (q instanceof THREE.InstancedMesh) q.dispose(); if (q instanceof THREE.Mesh && !keep?.has(q.geometry)) q.geometry.dispose();
  });
}
/** The map on the graphics card, and the light its sky gives. */
let shown: { group: THREE.Group; sky: THREE.Texture; light: THREE.WebGLRenderTarget } | null = null;
const texturesOf = (m: THREE.Mesh) => Object.values(m.material as THREE.Material).filter((v) => v instanceof THREE.Texture);
/** Takes the map before this one off the graphics card, except for what this one is built of too. */
async function swap(next: NonNullable<typeof shown>) {
  const was = shown; shown = next; if (!was) return;
  const meshes: THREE.Mesh[] = []; next.group.traverse((o) => { if (o instanceof THREE.Mesh) meshes.push(o); }); const textures = new Set(meshes.flatMap(texturesOf));
  unload(was.group, new Set(meshes.map((m) => m.geometry))); was.sky.dispose(); was.light.dispose();
  for (const t of [...texCache.values(), ...(await Promise.all(propCache.values())).flat().flatMap(texturesOf)]) if (!textures.has(t)) t.dispose();
}

export async function loadWorld(def: MapDef, scene: THREE.Scene, pipe: Pipeline, stage: (text: string, last?: boolean) => void = () => {}): Promise<World> {
  const kit = buildKit(def), group = new THREE.Group(), room = findRoom(kit.soup, def.bounds), rough = isRough(def), shore = rough ? null : shoreOf(kit, def.bounds); setShore(shore);
  const shape = (b: Batch) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(b.pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(b.nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(b.uv, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(b.col, 3));
    if (b.fade) { const fade = new Float32Array(b.pos.length / 3).fill(2); fade.set(b.fade); g.setAttribute("fade", new THREE.BufferAttribute(fade, 1)); }
    g.setIndex(b.idx); return g;
  };
  for (const [id, b] of kit.batches) {
    const g = shape(b);
    const m = new THREE.Mesh(g, surfaceMaterial(id, !!b.fade, rough)), { leaf, decal, airy } = surfaceOf(id), still = shore?.still[id];
    if (leaf) { const cast = new THREE.Mesh(g, leafShade()); cast.layers.set(LAYER.staticShadow); cast.matrixAutoUpdate = false; cast.frustumCulled = false; group.add(cast); } else if (still) /* the sun gets to the bottom, and everything else you can see through goes over it */ { g.setAttribute("still", new THREE.BufferAttribute(still, 3)); m.renderOrder = -3; } else if (decal) /* pictures first, dirt over them, and both under anything else you can see through */ m.renderOrder = id === "murals" ? -2 : -1; else if (!airy) m.layers.enable(LAYER.staticShadow); m.matrixAutoUpdate = false; m.frustumCulled = false;
    group.add(m);
  }
  const bounds = new THREE.Box3(new THREE.Vector3(...def.bounds.min), new THREE.Vector3(...def.bounds.max));
  const belfry = new Belfry(kit.bells, group, (id, b) => { const m = new THREE.Mesh(shape(b), surfaceMaterial(id)); m.layers.enable(LAYER.staticShadow); m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; m.frustumCulled = false; return m; }, () => pipe.shadows.renderStatic(scene, bounds));
  const glazing = new Glazing(kit.panes, group, (id, b) => { const m = new THREE.Mesh(shape(b), surfaceMaterial(id, true)); if (surfaceOf(id).decal) m.renderOrder = -1; m.matrixAutoUpdate = m.frustumCulled = false; return m; });
  /* the sky is the biggest file and needs nothing from the bake, so it downloads alongside it and not after */ const skyFile = new HDRLoader().loadAsync(file(`/tex/${def.sky.hdr}.hdr`), streaming(file(`/tex/${def.sky.hdr}.hdr`))); skyFile.catch(() => {});
  const byProp = Map.groupBy(kit.props, (p) => p.id);
  const baked = Promise.all([counted(file(`/bake/${def.id}.json`), (r) => r.json()), counted(file(`/bake/${def.id}.bin`), (r) => r.blob().then((b) => new Response(b.stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()))]);
  await Promise.all([...byProp].map(async ([id, list]) => {
    for (const src of await propMeshes(id)) {
      const im = new THREE.InstancedMesh(src.geometry, src.material, list.length), m = new THREE.Matrix4(), q = new THREE.Quaternion();
      list.forEach((p, i) => im.setMatrixAt(i, m.compose(new THREE.Vector3(...p.pos), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.yaw), new THREE.Vector3().setScalar(p.scale)).multiply(src.matrix)));
      im.layers.enable(LAYER.staticShadow); im.matrixAutoUpdate = false; im.computeBoundingSphere(); belfry.hold(list, im);
      group.add(im);
    }
  }));

  const [meta, buf] = await baked;
  const dim = meta.dim as [number, number, number], n = dim[0] * dim[1] * dim[2], data = new Uint16Array(buf);
  (["uGiR", "uGiG", "uGiB"] as const).forEach((u, c) => {
    const t = new THREE.Data3DTexture(data.slice(c * n * 4, (c + 1) * n * 4), ...dim);
    t.type = THREE.HalfFloatType; t.format = THREE.RGBAFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true;
    shared[u].value?.dispose(); shared[u].value = t;
  });
  shared.uGiMin.value.set(...(meta.min as [number, number, number])); shared.uGiDim.value.set(...dim);
  shared.uGiSize.value.set((dim[0] - 1) * meta.step, (dim[1] - 1) * meta.step, (dim[2] - 1) * meta.step);
  const sky = meta.openSky as number[];
  shared.uOpenSky.value = (0.2126 * sky[0]! + 0.7152 * sky[1]! + 0.0722 * sky[2]!) * 0.5;
  const sun = new THREE.Vector3(...(meta.sun as [number, number, number]));
  shared.uSunDir.value.copy(sun);

  const hdr = await skyFile; stage("Lighting the sky");
  hdr.mapping = THREE.EquirectangularReflectionMapping;
  const pm = new THREE.PMREMGenerator(pipe.renderer);
  const light = pm.fromEquirectangular(hdr); scene.environment = light.texture; pm.dispose();
  scene.background = hdr;
  scene.backgroundIntensity = def.sky.skyScale * 1.6; scene.environmentIntensity = def.sky.skyScale;
  scene.backgroundRotation.y = scene.environmentRotation.y = meta.skyTurn as number;

  const lamp = new THREE.DirectionalLight(new THREE.Color(...def.sky.sunColor), 1);
  lamp.position.copy(sun); group.add(lamp);
  scene.add(group);
  stage("Waiting on textures"); await texturesReady(); stage("Building the map", true);
  pipe.setLook(def.look, def.sky.sunColor);
  pipe.shadows.renderStatic(scene, bounds);
  setRoom(await room); followQuality(() => pipe.quality); setWeather(def, group, scene, pipe.renderer, surfaceMaterial);
  await swap({ group, sky: hdr, light });
  return { def, group, collision: new Collision(kit.soup), sun, bounds, stamp: stamp(kit), belfry, glazing };
}
