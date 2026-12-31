import { setSkyTurn } from "./turn";
import { slanted } from "./slant";
import { at as file, stream, streaming } from "./files";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import { raise, type Drawn } from "./raise";
import type { Hollow, MapDef } from "../world/kit";
import { RAISED, SURFACES, surfaceAlbedo, surfaceOf, type Surface, type SurfaceId } from "../world/surfaces";
import type { Needs } from "../world/needs";
import { partsOf } from "../game/bases";
import { lay, patchOf, type Patch } from "../world/patches";
import { PROPS, propOf, type PropId } from "../world/props";
import { Belfry } from "./bells";
import { Fittings } from "./fittings";
import { Movers } from "./movers";
import { Collision } from "./collision";
import { CracksDrawn } from "./cracks";
import { LeavesDrawn } from "./leaves";
import { LooseDrawn } from "./loose";
import { BooksDrawn } from "./shelves";
import { Shelf } from "../game/shelves";
import { Glazing } from "./panes";
import { fallsMaterial } from "./falls";
import { lampAirMaterial, lensMaterial } from "./lens";
import { bound } from "./bound";
import { furnish, glowing } from "./indoors";
import { LAYER, everywhere, lit, shared } from "./lighting";
import type { Pipeline } from "./pipeline";
import { layFloor } from "../game/floor";
import type { Nav } from "../game/nav";
import type { Part } from "../ui/boot";
import { ready, rehearse, turns } from "./rehearse";
import { LIE, relief } from "./relief";
import { isWet, shoreOf } from "./shore";
import { Water } from "../game/water";
import { Seen } from "./seen";
import { loadSky } from "./sky";
import { setSkyHue } from "./rich";
import { damp, isRough, rings, seaMaterial, setShore, waterMaterial } from "./water";
import { handled, worn } from "./worn";
import { findRoom, roomOf, roomy, setRoom } from "./room";
import { marks, trod } from "./trod";
import albedo from "../world/albedo.json";
import { setWeather, weathered } from "./weather";

export { Collision, newContact, type Block, type Contact, type Nearby, type RayHit } from "./collision";

const images = new THREE.ImageLoader();
export const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const texCache = new Map<string, THREE.Texture>();
const texWait: Promise<unknown>[] = [];
/** Pictures that didn't arrive. The next map asks for them again, or they'd stay black until the page is reloaded. */
const lost = new Set<string>();
function fill(key: string, t: THREE.Texture) {
  lost.delete(key); texWait.push(new Promise<void>((done) => images.load(file(`/tex/${key}.webp`), (i) => { t.image = i; t.needsUpdate = true; done(); }, undefined, () => { lost.add(key); done(); })));
}

export function surfaceMap(name: string, kind: "diff" | "nor" | "arm") {
  const key = `${name}_${kind}`;
  let t = texCache.get(key);
  if (!t) {
    t = new THREE.Texture(); fill(key, t);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; slanted(t, 8);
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
  if ( rlPick > 0.01 ) diffuseColor.rgb = mix( diffuseColor.rgb, diffuse * textureGrad( map, ${LIE.turn("rlUv")} + 0.37, ${LIE.turn("rlDx")}, ${LIE.turn("rlDy")} ).rgb * mix( 1.0, rlDark, 0.6 ) * mix( 0.8, 1.14, spmBig ), rlPick );
  diffuseColor.rgb = mix( diffuseColor.rgb, diffuse * vec3( ${mean.map((v) => v.toFixed(4)).join(", ")} ), away * 0.7 ) * mix( vec3( 0.78, 0.8, 0.76 ), vec3( 1.16, 1.13, 1.1 ), broad );
}`;
/** Where one ground gives out over another the edge follows the grain of both. */
const LAID = (mean: number[]) => /* glsl */ `if ( vFade < 1.5 ) {
  float lum = dot( diffuseColor.rgb, vec3( 0.333 ) ) / ( dot( diffuse, vec3( 0.333 ) ) * ${((mean[0]! + mean[1]! + mean[2]!) / 3).toFixed(4)} ), f = vFade + ( spmNoise( vSpmPos * 1.7 ) - 0.5 ) * 0.5 + ( spmNoise( vSpmPos * 7.0 ) - 0.5 ) * 0.4 + ( spmNoise( vSpmPos * 31.0 ) - 0.5 ) * 0.22 + clamp( lum - 1.0, -0.5, 0.5 ) * 0.25;
  diffuseColor.a = smoothstep( 0.44, 0.56, f ) * step( 0.002, vFade ); if ( diffuseColor.a < 0.02 ) discard;
}`;

const materials = new Map<SurfaceId | `${SurfaceId}${"+" | "~" | "o"}`, THREE.Material>();
/** @param laid when some of it thins out over other ground, @param rough when it's open sea, @param rung when it's water with rings on it */
export function surfaceMaterial(id: SurfaceId, laid = false, rough = false, rung = false): THREE.Material {
  const key = rung ? (`${id}o` as const) : rough && isWet(id) ? (`${id}~` as const) : laid ? (`${id}+` as const) : id, made = materials.get(key);
  if (made) return made; let m: THREE.MeshStandardMaterial;
  const s: Surface = surfaceOf(id), mean = albedo[s.tex] as number[];
  if (s.leaf) {
    m = new THREE.MeshStandardMaterial({ color: s.tint ?? 0xffffff, map: surfaceMap(s.tex, "diff"), alphaMap: surfaceMap(s.tex, "arm"), alphaTest: 0.4, alphaToCoverage: true, roughness: s.rough ?? 1, metalness: 0, vertexColors: true, side: THREE.DoubleSide });
    m.color.multiplyScalar(s.gain ?? 1); lit(m, "world", { cloth: true, leaf: true, gives: "plant" }); materials.set(key, m); return m;
  }
  if (s.decal) {
    m = new THREE.MeshStandardMaterial({ map: surfaceMap(s.tex, "diff"), alphaMap: surfaceMap(s.tex, "arm"), normalMap: s.decal === "relief" ? surfaceMap(s.tex, "nor") : null, roughness: s.rough ?? 1, metalness: 0, vertexColors: true, transparent: true, depthWrite: false });
    lit(m, "world", { grime: true, decal: true }); roomy(m); materials.set(key, m); return m;
  }
  if (id === "lens") { materials.set(id, (m = lensMaterial())); return m; }
  if (id === "lampAir") { const air = lampAirMaterial(); materials.set(id, air); return air; }
  if (s.bound) {
    m = new THREE.MeshStandardMaterial({ map: surfaceMap(s.tex, "diff"), normalMap: surfaceMap(s.tex, "nor"), roughnessMap: surfaceMap(s.tex, "arm"), metalnessMap: surfaceMap(s.tex, "arm"), metalness: 1, roughness: s.rough ?? 1, vertexColors: true });
    m.color.multiplyScalar(s.gain ?? 1); bound(lit(m, "world"), !s.clean); materials.set(key, m); return m;
  }
  if (id === "falls") { materials.set(id, (m = fallsMaterial())); return m; }
  if (isWet(id)) { const tint = s.tint ?? 0xffffff, dull = s.rough ?? 0.06, ripples = surfaceMap("water", "nor"); materials.set(key, (m = rough ? seaMaterial(tint, dull, ripples) : waterMaterial(tint, dull, id === "river" ? 0.5 : 1, ripples, rung))); return m; }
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
  lit(m, "world", { grime: s.grime, cloth: id === "cloth", gives: id === "cloth" ? "cloth" : undefined, laid, extraFragment: [s.dune ? DUNE(mean) : "", s.land ? LAND(mean) : "", laid ? LAID(mean) : ""].join("") || undefined });
  if (s.deep) relief(m, { deep: s.deep, land: s.land, slopes: s.slopes, tile: s.tile });
  if (s.weathered !== undefined) weathered(m, s.weathered); if (s.dune) damp(m);
  if (s.worn) worn(m, s.worn);
  if ((s.even && id !== "glass") || id === "cloth") handled(m, surfaceMap(s.tex, "diff"), marks(), mean, id === "cloth" ? 0.6 : 1);
  if (s.emissive !== undefined) glowing(m); else { trod(m, id, (mean[0]! + mean[1]! + mean[2]!) / 3); roomy(m, { edges: id !== "cloth" }); }
  materials.set(key, m);
  return m;
}
let shade: THREE.MeshBasicMaterial | null = null;
/** Leaves cast the shadow of a leaf and not of the card it's on. */
const leafShade = () => (shade ??= Object.assign(new THREE.MeshBasicMaterial({ alphaMap: surfaceMap("leaves", "arm"), alphaTest: 0.4, colorWrite: false, side: THREE.DoubleSide }), { allowOverride: false }));

export interface World { def: MapDef; group: THREE.Group; collision: Collision; /** where its water lies */ water: Water; /** where feet can go on it. Big maps take seconds, and only a match needs it */ nav: Promise<Nav>; sun: THREE.Vector3; bounds: THREE.Box3; /** a number for its shape */ stamp: number; belfry: Belfry; glazing: Glazing; fittings: Fittings; looseDrawn: LooseDrawn; cracksDrawn: CracksDrawn; /** what it looks like, for marks */ seen: Seen; /** the steel boxes that boom */ hollows: readonly Hollow[] }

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
  }))), p.catch(() => propCache.delete(id));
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
let shown: { group: THREE.Group; /** the file the sky is from */ file: string; sky: THREE.DataTexture; light: THREE.WebGLRenderTarget } | null = null;
const texturesOf = (m: THREE.Mesh) => Object.values(m.material as THREE.Material).filter((v) => v instanceof THREE.Texture);
/** Takes the map before this one off the graphics card, except for what this one is built of too. */
async function swap(next: NonNullable<typeof shown>) {
  const was = shown; shown = next; if (!was) return;
  const meshes: THREE.Mesh[] = []; next.group.traverse((o) => { if (o instanceof THREE.Mesh) meshes.push(o); }); const textures = new Set(meshes.flatMap(texturesOf));
  unload(was.group, new Set(meshes.map((m) => m.geometry))); if (was.light !== next.light) { was.sky.dispose(); was.light.dispose(); }
  for (const t of [...texCache.values(), ...(await Promise.all(propCache.values())).flat().flatMap(texturesOf)]) if (!textures.has(t)) t.dispose();
}

/** What a map needs that doesn't have to wait for its walls: its sky, its baked light, and the pictures and models kept in its list. */
function lightOf(def: MapDef) {
  const sky = shown?.file === def.sky.hdr ? Promise.resolve(shown.sky) : loadSky(file(`/tex/${def.sky.hdr}.bin`)), { map, ruins } = partsOf(def.id);
  // a repaired ruin is lit by a piece of its own, the same one wherever the rest of the light is from
  const [bake, ...patches] = [map, ...ruins.map(patchOf)].map((id) => ({ meta: counted(file(`/bake/${id}.json`), (r) => r.json()), buf: counted(file(`/bake/${id}.bin`), (r) => r.blob().then((b) => new Response(b.stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer())) }));
  const baked = Promise.all([bake!.meta, bake!.buf, ...patches.map(async (p) => ({ meta: (await p.meta) as Patch, buf: await p.buf }))] as const).then(([meta, buf, ...on]) => { for (const p of on) lay(new Uint16Array(buf), meta.dim, new Uint16Array(p.buf), p.meta); return [meta, buf] as const; });
  // making what a surface is painted with asks for its pictures. Water and lamps are made in more ways than one, and have next to none
  for (const { meta } of [bake!, ...patches]) meta.then(({ needs }: { needs?: Needs }) => { for (const id of needs?.surfaces ?? []) if (id in SURFACES && !isWet(id)) surfaceMaterial(id); for (const id of needs?.props ?? []) if (id in PROPS) propMeshes(id).catch(() => {}); }).catch(() => {});
  sky.catch(() => {}); baked.catch(() => {}); return { id: def.id, sky, baked };
}
let ahead: ReturnType<typeof lightOf> | null = null;
/** Starts downloading them for a map that'll be wanted in a moment. */
export const fetchLight = (def: MapDef) => { ahead = lightOf(def); };

/** A map with everything about it worked out that takes a while. */
export interface Made { world: World; /** what else has to be on the card before it can be shown without a wait */ textures: THREE.Texture[]; /** Puts it in the scene, under its own sky and in its own light */ enter(): void; /** Draws the shadows that never move, once it's in the scene */ shade(): void; /** Lets go of the map before this one, which has to be out of the scene */ settle(): Promise<void> }
/** Loads a map and shows it. */
export async function loadWorld(def: MapDef, scene: THREE.Scene, pipe: Pipeline, stage: (text: string, part?: Part) => void = () => {}): Promise<World> {
  const made = await makeWorld(def, scene, pipe, stage); made.enter(); await ready(pipe.renderer, rehearse(pipe.renderer, made.shade)); made.shade(); await made.settle(); return made.world;
}
/** Surfaces laid thick in a few places and nowhere else, like the stones of a ruin: `PATCH` metres of it at a time, once there's this many corners, so none is drawn that you aren't looking at. */
const PILED: ReadonlySet<SurfaceId> = new Set(["greyRock"]), PATCH = 14, MANY = 60_000;
/** The same corners as `g`, in pieces that each know where they are. */
function patches(g: THREE.BufferGeometry): THREE.BufferGeometry[] {
  const pos = g.getAttribute("position").array, idx = g.getIndex()!.array, by = new Map<string, number[]>();
  for (let i = 0; i < idx.length; i += 3) { const a = idx[i]! * 3, key = `${Math.floor(pos[a]! / PATCH)},${Math.floor(pos[a + 2]! / PATCH)}`; let list = by.get(key); if (!list) by.set(key, (list = [])); list.push(idx[i]!, idx[i + 1]!, idx[i + 2]!); }
  return [...by.values()].map((list) => { const q = new THREE.BufferGeometry(), box = new THREE.Box3(), p = new THREE.Vector3(); for (const [name, at] of Object.entries(g.attributes)) q.setAttribute(name, at); q.setIndex(new THREE.BufferAttribute(new Uint32Array(list), 1)); for (const v of list) box.expandByPoint(p.fromArray(pos, v * 3)); q.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); return q; });
}

/** Gets a map ready behind the one that's on the screen, and changes nothing about that one. `turn` is waited for between pieces of the work. */
export async function makeWorld(def: MapDef, scene: THREE.Scene, pipe: Pipeline, stage: (text: string, part?: Part) => void = () => {}, turn = turns()): Promise<Made> {
  const { sky: skyFile, baked } = ahead?.id === def.id ? ahead : lightOf(def); ahead = null; for (const k of [...lost]) fill(k, texCache.get(k)!);
  const kit = await raise(def); await turn(); const group = new THREE.Group(), room = findRoom(kit.soup, def.bounds); await turn(); const floor = layFloor(kit.soup, def); await turn(); const rough = isRough(def), shore = kit.shore && shoreOf(kit.shore);
  const shape = (b: Drawn) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(b.pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(b.nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(b.uv, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(b.col, 3));
    if (b.fade) { const fade = new Float32Array(b.pos.length / 3).fill(2); fade.set(b.fade); g.setAttribute("fade", new THREE.BufferAttribute(fade, 1)); }
    if (b.free) { const free = new Float32Array(b.pos.length / 3); free.set(b.free); g.setAttribute("free", new THREE.BufferAttribute(free, 1)); }
    let most = 0; for (let i = 0; i < b.idx.length; i++) most = Math.max(most, b.idx[i]!); g.setIndex(new THREE.BufferAttribute(new (most < 65535 ? Uint16Array : Uint32Array)(b.idx), 1)); return g;
  };
  // leaves, water and what hangs in the air hold no marks
  const seen = new Seen(), look = (id: SurfaceId, pos: ArrayLike<number>, idx: ArrayLike<number>) => { const { leaf, airy } = surfaceOf(id); if (!leaf && !airy && !isWet(id)) seen.add(pos, idx); };
  for (const [id, b] of kit.batches) {
    await turn(); const g = shape(b); await turn(); look(id, g.getAttribute("position").array, g.getIndex()!.array);
    const m = new THREE.Mesh(g, surfaceMaterial(id, !!b.fade, rough)), { leaf, decal, airy } = surfaceOf(id), still = shore?.still[id];
    if (leaf) { const cast = new THREE.Mesh(g, leafShade()); cast.layers.set(LAYER.staticShadow); cast.matrixAutoUpdate = false; cast.frustumCulled = false; group.add(cast); } else if (still) /* the sun gets to the bottom, and everything else you can see through goes over it */ { g.setAttribute("still", new THREE.BufferAttribute(still, 3)); m.renderOrder = -3; } else if (decal) /* pictures first, dirt over them, and both under anything else you can see through */ m.renderOrder = id === "murals" || id === "partyink" ? -2 : -1; else if (!airy) m.layers.enable(LAYER.staticShadow); m.matrixAutoUpdate = false; m.frustumCulled = false;
    if (PILED.has(id) && b.idx.length > MANY) { /* whole for the shadows, which are only drawn once */ m.layers.set(LAYER.staticShadow); for (const q of patches(g)) { const part = new THREE.Mesh(q, m.material); part.matrixAutoUpdate = false; group.add(part); } }
    m.name = id; group.add(m); if (still && kit.bells.some((b) => b.ripples)) group.add(rings(m, surfaceMaterial(id, false, false, true)));
  }
  await turn(); const bounds = new THREE.Box3(new THREE.Vector3(...def.bounds.min), new THREE.Vector3(...def.bounds.max));
  const movers = new Movers([...kit.hung.map((h) => h.drawn.body), ...kit.works.flatMap((w) => w.parts.map((p) => p.drawn))], group, (id, b) => { const m = new THREE.Mesh(shape(b), surfaceMaterial(id, !!b.fade && !surfaceOf(id).bound)), { decal, airy } = surfaceOf(id); if (decal) m.renderOrder = -1; else if (!airy) m.layers.enable(LAYER.staticShadow); m.matrixAutoUpdate = m.frustumCulled = false; return m; });
  await turn(); const belfry = new Belfry([...kit.bells, ...kit.hung], movers, group, (id, b) => { const m = new THREE.Mesh(shape(b), surfaceMaterial(id)); m.layers.enable(LAYER.staticShadow); m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; m.frustumCulled = false; return m; }, () => pipe.shadows.renderStatic(scene, bounds));
  const glazing = new Glazing(kit.panes, group, (id, b) => { const m = new THREE.Mesh(shape(b), surfaceMaterial(id, true)); if (surfaceOf(id).decal) m.renderOrder = -1; m.matrixAutoUpdate = m.frustumCulled = false; return m; });
  const books = kit.shelved ? new BooksDrawn(new Shelf(kit.shelved), (group.getObjectByName("books") as THREE.Mesh).geometry.getAttribute("position") as THREE.BufferAttribute, group, (b) => { const m = new THREE.Mesh(shape(b), surfaceMaterial("books", true, rough)); m.matrixAutoUpdate = m.frustumCulled = false; return m; }) : null;
  await turn(); const looseDrawn = new LooseDrawn(kit.looseThings, group, (id, b, casts) => { const m = new THREE.Mesh(shape(b), surfaceMaterial(id)), { leaf, airy } = surfaceOf(id); if (leaf) { const cast = new THREE.Mesh(m.geometry, leafShade()); cast.layers.set(LAYER.staticShadow); cast.matrixAutoUpdate = cast.frustumCulled = false; group.add(cast); } else if (casts && !airy) m.layers.enable(LAYER.staticShadow); m.matrixAutoUpdate = m.frustumCulled = false; return m; }, () => pipe.shadows.renderStatic(scene, bounds), movers, (id) => (group.getObjectByName(id) as THREE.Mesh | undefined)?.geometry ?? null, books, kit.looseThings.some((t) => t.crown) ? new LeavesDrawn(group, (b) => { const m = new THREE.Mesh(shape(b), surfaceMaterial("leaves", false, rough)); m.matrixAutoUpdate = m.frustumCulled = false; return m; }) : null);
  for (const drawn of [...[...kit.bells, ...kit.hung].flatMap((h) => [h.drawn.body, h.drawn.clapper]), ...kit.works.flatMap((w) => w.parts.map((p) => p.drawn)), ...kit.panes.flatMap((p) => [p.drawn.glass, p.drawn.behind]), ...kit.looseThings.map((t) => t.drawn)]) { await turn(); for (const [id, b] of drawn) look(id, b.pos, b.idx); }
  const byProp = Map.groupBy(kit.props, (p) => p.id);
  await Promise.all([...byProp].map(async ([id, list]) => {
    for (const src of await propMeshes(id)) {
      await turn();
      const im = new THREE.InstancedMesh(src.geometry, src.material, list.length), at = src.geometry.getAttribute("position"), pos = Float32Array.from({ length: at.count * 3 }, (_, i) => at.getComponent(Math.floor(i / 3), i % 3)), model = seen.add(pos, src.geometry.getIndex()?.array ?? Array.from({ length: at.count }, (_, i) => i), false), m = new THREE.Matrix4(), q = new THREE.Quaternion();
      list.forEach((p, i) => im.setMatrixAt(i, m.compose(new THREE.Vector3(...p.pos), q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.yaw), new THREE.Vector3().setScalar(p.scale)).multiply(src.matrix)));
      list.forEach((_, i) => { im.getMatrixAt(i, m); seen.copy(model, m); });
      im.layers.enable(LAYER.staticShadow); im.matrixAutoUpdate = false; im.computeBoundingSphere(); belfry.hold(list, im); looseDrawn.hold(list, im);
      group.add(im);
    }
  }));

  const [meta, buf] = await baked;
  const dim = meta.dim as [number, number, number], n = dim[0] * dim[1] * dim[2], data = new Uint16Array(buf);
  const gi = [0, 1, 2].map((c) => { const t = new THREE.Data3DTexture(data.subarray(c * n * 4, (c + 1) * n * 4), ...dim); t.type = THREE.HalfFloatType; t.format = THREE.RGBAFormat; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; return t; });
  const openSky = meta.openSky as number[], sun = new THREE.Vector3(...(meta.sun as [number, number, number]));

  const hdr = await skyFile; let light = shown?.sky === hdr ? shown.light : null;
  if (!light) { stage("Lighting the sky"); hdr.mapping = THREE.EquirectangularReflectionMapping; const pm = new THREE.PMREMGenerator(pipe.renderer); await ready(pipe.renderer, rehearse(pipe.renderer, () => pm.fromEquirectangular(hdr).dispose())); light = pm.fromEquirectangular(hdr); pm.dispose(); }
  const under = { group, file: def.sky.hdr, sky: hdr, light };
  const lamp = new THREE.DirectionalLight(new THREE.Color(...def.sky.sunColor), 1); lamp.layers = everywhere(); lamp.position.copy(sun);
  stage("Waiting on textures"); await texturesReady(); stage("Building the map", "map");
  const collision = await floor.walls; await turn(); const lit = new Set(kit.lights.flatMap((l) => l.corners.map((c) => c.surf))), /* before the windows are taken out of it */ drawn = new Map([...kit.batches].flatMap(([id, { pos, idx }]) => (lit.has(id) ? [[id, { pos, idx }] as const] : []))), rooms = furnish(kit, collision, def.bounds, group, surfaceMaterial("winWarm") as THREE.MeshStandardMaterial), behind = Map.groupBy(rooms?.from.map((f, i) => ({ ...f, i })) ?? [], (f) => f.surf), homes = new Map([...behind].map(([id, all]) => [id, new Map(all.map((f) => [f.v, f.i]))]));
  const fittings = new Fittings({ lights: kit.lights, works: kit.works, batches: drawn, hung: kit.hung.map((h) => h.drawn.body), paper: new Set(kit.hung.flatMap((h, i) => (h.soft ? [i] : []))) }, movers, kit.hung.length, (on, id, list) => {
    if (on >= 0) { const { geo, first, rest } = movers.shape(on, id); return [{ geo, rest, list: list.map((v) => v + first) }]; } const room = homes.get(id), inside = room ? list.flatMap((v) => room.get(v) ?? []) : [], { pos } = kit.batches.get(id)!;
    return [{ geo: (group.getObjectByName(id) as THREE.Mesh).geometry, rest: pos, list }, ...(inside.length ? [{ geo: rooms!.geo, rest: rooms!.geo.getAttribute("position").array, list: inside }] : [])];
  });
  await turn(); const near = roomOf(await room); await turn();
  const enter = () => {
    setShore(shore, group); (["uGiR", "uGiG", "uGiB"] as const).forEach((u, c) => { shared[u].value?.dispose(); shared[u].value = gi[c]!; });
    shared.uGiMin.value.set(...(meta.min as [number, number, number])); shared.uGiDim.value.set(...dim);
    shared.uGiSize.value.set((dim[0] - 1) * meta.step, (dim[1] - 1) * meta.step, (dim[2] - 1) * meta.step);
    shared.uOpenSky.value = (0.2126 * openSky[0]! + 0.7152 * openSky[1]! + 0.0722 * openSky[2]!) * 0.5; setSkyHue(openSky); shared.uSunDir.value.copy(sun);
    // the pipeline keeps a cube of its own of a sky it has seen
    if (shown?.sky !== hdr) scene.background = hdr;
    scene.environment = under.light.texture; scene.backgroundIntensity = def.sky.skyScale * 1.6; scene.environmentIntensity = def.sky.skyScale;
    scene.backgroundRotation.y = scene.environmentRotation.y = meta.skyTurn as number; setSkyTurn(scene.environmentRotation);
    group.add(lamp); scene.add(group); pipe.setLook(def.look, def.sky.sunColor); setRoom(near);
  };
  const world: World = { def, group, collision, nav: floor.nav, sun, bounds, stamp: kit.stamp, belfry, glazing, fittings, looseDrawn, cracksDrawn: new CracksDrawn(def.ice ?? [], group), seen, hollows: kit.hollows, water: new Water(kit.batches, rough) };
  return { world, textures: [...gi, near.index, near.bricks, ...(shore ? [shore.map] : [])], enter, shade: () => pipe.shadows.renderStatic(scene, bounds), settle: () => { setWeather(def, group, scene, pipe.renderer, surfaceMaterial); return swap(under); } };
}
