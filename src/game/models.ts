import { at as file, streaming } from "../engine/files";
import * as THREE from "three";
import { gltf, surfaceMap } from "../engine/world";
import { LAYER, lit, type LitKind } from "../engine/lighting";
import { clone as cloneRig } from "three/examples/jsm/utils/SkeletonUtils.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { KNIVES, RIFLES, clipFed, partsFor, partsOf, weaponOf, type Fitted, type Held, type NadeId, type Tool } from "./config";
import { FLAME, GRIP } from "./handling";
import type { HeldModel } from "./rig";
import { LEGS, SHAPES, hinge, shapesIn, showLegs, standLegs } from "./bipod";

/** Turns the clothes everybody wears underneath into a zombie's: bare head and forearms, holes and old blood, and eyes that take the material's glow. Written over the body as it was modelled, arms out and facing -z. The colour of the clothes also deals out sleeves, trousers, hair, skin and stains, so no two colours wear alike. */
const RAGS = `
        { vec3 p = vSpmObj, deal = fract( diffuse * vec3( 91.7, 57.3, 73.9 ) + diffuse.gbr * 31.1 ), q = p + deal * 5.0; float n = spmNoise( q * 13.0 ) * 0.65 + spmNoise( q * 37.0 ) * 0.35, ax = abs( p.x );
          float bare = max( smoothstep( 1.5, 1.52, p.y + n * 0.05 ) * step( ax, 0.14 ), smoothstep( 0.0, 0.02, ax + ( n - 0.5 ) * 0.16 - mix( 0.26, 0.46, deal.x ) ) );
          bare = max( bare, smoothstep( 0.69, 0.72, spmNoise( q * 9.0 + 4.0 ) * 0.7 + n * 0.3 ) );
          vec3 skin = mix( vec3( 0.2, 0.25, 0.13 ), vec3( 0.36, 0.31, 0.22 ), deal.y ) * ( 0.65 + 0.6 * n ), blood = vec3( 0.09, 0.008, 0.006 );
          float legs = 1.0 - smoothstep( 0.965, 0.98, p.y + n * 0.02 ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( dot( diffuseColor.rgb, vec3( 0.333 ) ) ) * mix( vec3( 0.3, 0.38, 0.55 ), vec3( 0.75, 0.6, 0.42 ), step( 0.5, deal.z ) ), legs ); diffuseColor.rgb *= 1.0 - 0.7 * smoothstep( 0.012, 0.006, abs( p.y - 0.985 ) ) * step( ax, 0.25 );
          diffuseColor.rgb = mix( diffuseColor.rgb * ( 0.55 + 0.6 * n ), skin, bare );
          diffuseColor.rgb = mix( diffuseColor.rgb, blood, 0.85 * smoothstep( 0.6, 0.72, spmNoise( q * vec3( 7.0, 4.0, 7.0 ) + 11.0 ) * 0.75 + n * 0.25 ) );
          float hair = step( 0.35, deal.x ) * smoothstep( 0.0, 0.012, p.y - 1.715 + max( p.z, -0.05 ) * 1.1 + ( n - 0.5 ) * 0.07 ) * step( 1.55, p.y ); diffuseColor.rgb = mix( diffuseColor.rgb, mix( vec3( 0.02, 0.016, 0.012 ), vec3( 0.16, 0.13, 0.1 ), step( 0.75, deal.y ) ) * ( 0.5 + n ), hair );
          float face = step( p.z, -0.02 ) * step( 1.53, p.y ); vec2 e = vec2( ax - 0.037, p.y - 1.685 );
          float socket = face * smoothstep( 0.036, 0.018, length( e * vec2( 0.9, 1.15 ) ) ), jaw = face * smoothstep( 0.006, -0.004, length( vec2( p.x * 0.55, p.y - 1.598 ) ) - 0.02 - 0.006 * n );
          diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.012, 0.004, 0.004 ), max( socket, jaw ) );
          totalEmissiveRadiance *= face * smoothstep( 0.013, 0.007, length( e ) ); }`;
/** A giant's hide, close enough up that it isn't a man made bigger: raw sinew between plates like split bark, embers down in the splits, and a face that's mostly mouth. */
const HIDE = `
        { vec3 p = vSpmObj; float ax = abs( p.x ), big = spmNoise( p * 7.0 + 2.0 ), mid = spmNoise( p * 23.0 ), fine = spmNoise( p * 71.0 ) * 0.6 + spmNoise( p * 190.0 ) * 0.4;
          float split = min( abs( spmNoise( p * 15.0 + 7.0 ) - 0.5 ), abs( spmNoise( p * 31.0 + 3.0 ) - 0.5 ) * 1.4 ), crack = 1.0 - smoothstep( 0.012, 0.06, split );
          float raw = smoothstep( 0.52, 0.6, big * 0.75 + mid * 0.25 ), sinew = spmNoise( vec3( p.x * 95.0, p.y * 13.0, p.z * 95.0 ) );
          vec3 bark = mix( vec3( 0.085, 0.075, 0.062 ), vec3( 0.3, 0.26, 0.2 ), fine * 0.7 + mid * 0.3 ) * ( 0.6 + 0.6 * mid ), meat = mix( vec3( 0.07, 0.014, 0.011 ), vec3( 0.32, 0.1, 0.07 ), sinew * 0.75 + fine * 0.25 );
          diffuseColor.rgb = mix( bark * ( 1.0 - 0.85 * crack ), meat, raw );
          float moss = smoothstep( 0.15, 0.7, vSpmN.y ) * smoothstep( 0.5, 0.62, spmNoise( p * 19.0 + 5.0 ) ) * ( 1.0 - raw ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.09, 0.12, 0.035 ) * ( 0.5 + fine ), moss * 0.7 );
          float front = step( p.z, -0.01 ), face = front * step( 1.54, p.y ), eyes = face * smoothstep( 0.013, 0.006, length( vec2( ax - 0.036, ( p.y - 1.69 ) * 1.6 ) ) );
          float jaw = face * smoothstep( 0.004, -0.004, abs( p.y - 1.6 + ax * ax * 5.0 ) - 0.021 ) * step( ax, 0.066 ), teeth = jaw * step( 0.3, fract( p.x * 72.0 ) ) * smoothstep( 0.004, 0.012, abs( p.y - 1.6 + ax * ax * 5.0 ) );
          diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.008 ), max( jaw, face * smoothstep( 0.03, 0.016, length( vec2( ax - 0.036, p.y - 1.69 ) ) ) ) ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.5, 0.42, 0.28 ), teeth );
          float ember = crack * ( 1.0 - raw ) * smoothstep( 0.55, 0.75, spmNoise( p * 4.0 + 13.0 ) ) * smoothstep( 1.15, 1.35, p.y ) * smoothstep( 0.3, 0.2, ax ); /* none on the arms or legs, where only what can be shot off may glow */
          totalEmissiveRadiance *= eyes + ember * 0.22; }`;
type Mats = Record<string, THREE.MeshStandardMaterial>;

function gearMaterial(name: string, kind: LitKind, paint: number, visor: number, vest?: number): THREE.MeshStandardMaterial {
  const std = (color: number, roughness: number, metalness = 0, detail?: { map: THREE.Texture; scale: number; gain: number; mix: number }) => lit(new THREE.MeshStandardMaterial({ color, roughness, metalness }), kind, { objectDetail: detail });
  const grain = (scale: number, mix: number) => ({ map: surfaceMap("concrete", "diff"), scale, gain: 4.4, mix });
  const weave = (scale: number, mix: number) => ({ map: surfaceMap("cloth", "diff"), scale, gain: 6.4, mix });
  switch (name) {
    case "paint": return std(paint, 0.52, 0.05, grain(5, 0.5));
    case "wood": return lit(new THREE.MeshStandardMaterial({ color: paint, roughness: 0.42 }), kind, { objectDetail: { map: surfaceMap("woodLight", "diff"), scale: 3.2, gain: 4.2, mix: 0.75 } });
    case "steel": return std(0x8d9096, 0.34, 0.95, grain(7, 0.45));
    case "nickel": return std(paint, 0.3, 0.45, grain(7, 0.3));
    case "brass": return std(0xd9a441, 0.3, 1);
    case "blued": return std(0x272b34, 0.36, 0.75, grain(6, 0.35));
    case "leather": return std(0x8a5a33, 0.85, 0, grain(20, 0.5));
    case "copper": return std(0xc8743a, 0.32, 1);
    case "hull": return std(0xa3271b, 0.45);
    case "paper": return std(0xc9b58c, 0.9);
    case "rubber": return std(0x101112, 0.86);
    case "glass": { const m = std(0x0a1420, 0.04, 0.2); m.emissive.set(0x0b1d33); m.emissiveIntensity = 0.5; return m; }
    case "primer": return std(0x6a3fa0, 0.6);
    case "spud": return std(0xb98848, 0.8, 0, grain(9, 0.35));
    case "striped": return std(0xf4efe2, 0.85);
    case "bottle": { const m = std(0x1f6b34, 0.08, 0.1); m.transparent = true; m.opacity = 0.72; return m; }
    case "amber": { const m = std(0x7a3a0a, 0.06, 0.1); m.transparent = true; m.opacity = 0.8; return m; }
    case "smoky": { const m = std(0x2a2d33, 0.12); m.transparent = true; m.opacity = 0.38; m.depthWrite = false; return m; }
    case "ball_a": return std(0xff2f86, 0.3);
    case "ball_b": return std(0xffb81f, 0.3);
    case "ball_c": return std(0x23b7ff, 0.3);
    case "accent": return std(0xe0662a, 0.5);
    case "lacquer": return std(0xc23f7c, 0.28, 0.6);
    case "lighter": return std(0xd8342c, 0.35);
    case "flame": { const m = std(0xffb347, 0.5); m.emissive.set(0xff8a1f); m.emissiveIntensity = 4; m.transparent = true; m.opacity = 0.85; m.depthWrite = false; return m; }
    case "mist": { const m = std(0xf2f4f8, 0.9); m.transparent = true; m.opacity = 0.3; m.depthWrite = false; return m; }
    case "can": return std(0x0e7d78, 0.3, 0.55, grain(9, 0.2));
    case "canband": return std(0xd8ef4b, 0.36, 0.3);
    case "screen": { const m = std(0x0b2a3a, 0.2); m.emissive.set(0x35d6ff); m.emissiveIntensity = 1.4; return m; }
    case "tape": { const m = std(0xf0b52e, 0.16); m.transparent = true; m.opacity = 0.74; m.depthWrite = false; m.side = THREE.DoubleSide; return m; }
    case "lens": { const m = std(0x9fd8e6, 0.05); m.transparent = true; m.opacity = 0.1; m.depthWrite = false; return m; }
    case "cloth": return std(paint, 0.95, 0, weave(5, 0.7));
    case "rags": { const m = lit(new THREE.MeshStandardMaterial({ color: paint, roughness: 0.95 }), kind, { objectDetail: weave(5, 0.7), extraFragment: RAGS }); m.emissive.set(visor); m.emissiveIntensity = 6; return m; }
    case "bark": { const m = lit(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.86 }), kind, { extraFragment: HIDE }); m.emissive.set(visor); m.emissiveIntensity = 6; return m; }
    case "flesh": return std(0x8b9270, 0.75, 0, grain(9, 0.45));
    case "sleeve": return std(0x4d5548, 0.95, 0, weave(9, 0.75));
    case "vest": return std(vest ?? new THREE.Color(paint).multiplyScalar(0.55).getHex(), 0.9, 0, weave(8, 0.6));
    case "helmet": return std(vest ?? new THREE.Color(paint).multiplyScalar(0.75).getHex(), 0.55, 0.05, grain(3, 0.5));
    case "glove": return std(kind === "viewmodel" ? 0x67604f : 0x24262a, 0.82, 0, weave(14, 0.55));
    case "hide": return std(0x453e34, 0.7, 0, grain(20, 0.4));
    case "boot": return std(0x2a221c, 0.7, 0, grain(5, 0.6));
    case "visor": { const m = std(0x101010, 0.2); m.emissive.set(visor); m.emissiveIntensity = 5; return m; }
    default: return std(0x1c1d20, 0.55, 0.1, grain(8, 0.4));
  }
}

function dress(root: THREE.Object3D, kind: LitKind, paint = 0x4a4f45, visor = 0xff2d55, vest?: number): Mats {
  const mats: Mats = {};
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    // a body dressed before goes by what it was made of, not by what it was last given
    const was = o.material as THREE.Material, n: string = was.userData.gear ?? was.name;
    mats[n] ??= Object.assign(gearMaterial(n, kind, paint, visor, vest), { userData: { gear: n } });
    o.material = mats[n]!;
    o.frustumCulled = false;
    if (kind === "actor") o.layers.enable(LAYER.dynShadow);
  });
  return mats;
}

export interface GunModel {
  root: THREE.Group;
  bolt: THREE.Object3D | null;
  mag: THREE.Object3D | null;
  scope: THREE.Object3D | null;
  /** where the laser leaves the gun, if it has one */
  laser?: THREE.Vector3 | null;
  /** aiming point of the extra sight, if it has one, and how far it leans over to the right: `LEAN` for a side sight, 0 for one on top */
  side?: THREE.Vector3 | null; lean?: number;
  /** a bipod's legs, each turning about its knuckle: see `standLegs` */
  legs?: THREE.Object3D[] | null;
  /** the pin a break-action's barrels drop about, in gun space */
  hinge?: THREE.Vector3 | null;
  /** the parts of a gun you load one round at a time */
  breech?: Record<"lever" | "block" | "hammer" | "round", THREE.Object3D> | null;
  /** the parts of a BB gun, and the little door the BBs go in by. The tube they come in and the stream of them stay out of sight until you pour */
  toy?: Record<"lever" | "thong" | "tube" | "stream" | "port", THREE.Object3D> | null;
  /** a flintlock's cock, the frizzen it strikes, the ramrod and a paper cartridge */
  flint?: Record<"hammer" | "frizzen" | "ramrod" | "round", THREE.Object3D> & { /** where the priming goes off */ pan: THREE.Vector3; /** the top of the front sight, what you aim with */ stud: THREE.Vector3; /** the point of the bayonet */ tip: THREE.Vector3; /** the sights we add, which come off with the tracker */ irons: THREE.Object3D | null } | null;
  /** what a silly gun throws, a separate piece so it can leave, and a hopper's lid */
  stuff?: { what: "potato" | "paint" | "firework"; load: THREE.Object3D; lid: THREE.Object3D | null } | null;
  mats: Mats; kind: LitKind;
  /** marker positions in gun space */
  at: { muzzle: THREE.Vector3; sight: THREE.Vector3; fore: THREE.Vector3; eject: THREE.Vector3; knob: THREE.Vector3 };
}

const cache = new Map<string, Promise<THREE.Group>>();
const load = (f: string) => { let p = cache.get(f), u = file(`/models/${f}.glb`); if (!p) cache.set(f, (p = gltf.loadAsync(u, streaming(u)).then((g) => g.scene as unknown as THREE.Group))), /* one that failed is worth another go */ p.catch(() => cache.delete(f)); return p; };

/** The Bess has no sights, so it gets a small blade on the bayonet lug and a low notch plate on the breech; the gun noses up until the two tops line up. Moves `stud` and `sight` to the tops. */
const SIGHTS = { front: { up: 0.011, base: 0.062, wide: 0.0025, deep: 0.007 }, rear: { z: 0.02, top: 0.09, notch: 0.086, plate: 0.081, base: 0.06, wide: 0.019, ear: 0.004, stem: 0.005, deep: 0.008 } };
function sights(root: THREE.Object3D, mats: Mats, stud: THREE.Vector3, sight: THREE.Vector3) {
  const irons = new THREE.Group(); irons.name = "irons"; root.add(irons);
  const bit = (w: number, top: number, base: number, d: number, x: number, z: number) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, top - base, d), mats.black); o.position.set(x, (top + base) / 2, z); o.frustumCulled = false; irons.add(o); };
  const f = SIGHTS.front, r = SIGHTS.rear; stud.y += f.up; bit(f.wide, stud.y, f.base, f.deep, stud.x, stud.z);
  bit(r.stem, r.plate, r.base, r.deep, 0, r.z); bit(r.wide, r.notch, r.plate, r.deep, 0, r.z); for (const x of [-1, 1]) bit(r.ear, r.top, r.notch, r.deep, x * (r.wide - r.ear) / 2, r.z);
  sight.set(0, r.top, r.z);
}

/** Guns whose `mag` is the one shell in your hand while you load. Their forend is part of what moves, and your other hand takes hold of it there. */
export const SHELL_GUNS = new Set(["r870", "coach"]);

export async function loadGun(file: string, paint: number, kind: LitKind = "viewmodel"): Promise<GunModel> {
  if (file === "service_pistol") return loadPistol(kind);
  if (file === "bolt_action_rifle_7_62") return loadMosin(kind);
  const root = (await load(file)).clone(true);
  const mats = dress(root, kind, paint);
  const v = (n: string) => root.getObjectByName(n)?.position.clone() ?? new THREE.Vector3();
  const [lever, block, hammer, round, frizzen, ramrod] = ["lever", "block", "hammer", "round", "frizzen", "ramrod"].map((n) => root.getObjectByName(n)); if (round) round.visible = false;
  const stud = v("stud"), sight = v("sight"); if (frizzen && ramrod) sights(root, mats, stud, sight);
  // a bolt gun's loose round is handled the way a magazine is: carried in, and out of sight the rest of the time
  const bolt = root.getObjectByName("bolt") ?? null, loose = bolt && round ? round : null; if (loose) loose.userData.shy = true;
  if (SHELL_GUNS.has(file)) { const shell = root.getObjectByName("mag")!; shell.userData.shy = true; shell.visible = false; }
  const [thong, tube, stream, port] = ["thong", "tube", "stream", "port"].map((n) => root.getObjectByName(n)), toy = lever && thong && tube && stream && port ? { lever, thong, tube, stream, port } : null; if (toy) toy.tube.visible = toy.stream.visible = false;
  const [spud, pod, rocket, lid] = ["spud", "pod", "rocket", "lid"].map((n) => root.getObjectByName(n)); if (pod) pod.visible = false;
  return { root, stuff: spud ? { what: "potato", load: spud, lid: null } : rocket ? { what: "firework", load: rocket, lid: null } : pod && lid ? { what: "paint", load: pod, lid } : null, breech: lever && block && hammer && round ? { lever, block, hammer, round } : null, flint: frizzen && ramrod && hammer && round ? { hammer, frizzen, ramrod, round, pan: v("pan"), stud, tip: v("tip"), irons: root.getObjectByName("irons") ?? null } : null, toy, bolt, mag: root.getObjectByName("mag") ?? loose, scope: root.getObjectByName("scope") ?? null, hinge: root.getObjectByName("hinge") ? v("hinge") : null, mats, kind, at: { muzzle: v("muzzle"), sight, fore: v("fore"), eject: v("eject"), knob: v("knob") } };
}

/** Scanned guns come out of the library facing +X with their own textures; turn them to -Z and split the moving parts. */
async function scanned(file: string, keep: Record<string, "body" | "bolt" | "mag" | "scope">, shift: THREE.Vector3, scale: number, kind: LitKind): Promise<{ root: THREE.Group; bolt: THREE.Group; mag: THREE.Group; scope: THREE.Group; mats: Mats; kind: LitKind }> {
  const src = (await load(file)).clone(true), root = new THREE.Group(), parts = { body: new THREE.Group(), bolt: new THREE.Group(), mag: new THREE.Group(), scope: new THREE.Group() }, mats: Mats = {};
  src.updateMatrixWorld(true);
  const turn = new THREE.Matrix4().makeRotationY(Math.PI / 2).scale(new THREE.Vector3(scale, scale, scale)).multiply(new THREE.Matrix4().makeTranslation(shift.x, shift.y, shift.z));
  src.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    let n: THREE.Object3D | null = o; while (n && !(n.name in keep)) n = n.parent;
    if (!n) return;
    const m = o.material as THREE.MeshStandardMaterial;
    mats[m.uuid] ??= lit(m.clone(), kind);
    const mesh = new THREE.Mesh(o.geometry, mats[m.uuid]);
    mesh.applyMatrix4(turn.clone().multiply(o.matrixWorld)); mesh.frustumCulled = false;
    parts[keep[n.name]!].add(mesh);
  });
  root.add(parts.body, parts.bolt, parts.mag, parts.scope);
  return { root, bolt: parts.bolt, mag: parts.mag, scope: parts.scope, mats, kind };
}
async function loadPistol(kind: LitKind): Promise<GunModel> {
  const g = await scanned("service_pistol", { service_pistol_pistol_a: "body", service_pistol_trigger_a: "body", service_pistol_hammer_a: "body", service_pistol_slide_a: "bolt" }, new THREE.Vector3(-0.005, 0, 0), 1.12, kind);
  // the scan has no magazine, so it gets one that lives inside the grip and only shows while it's being changed
  const steel = lit(new THREE.MeshStandardMaterial({ color: 0x3a3b3f, roughness: 0.45, metalness: 0.7 }), kind); for (const [size, y, z] of [[[0.013, 0.09, 0.024], -0.008, 0], [[0.0165, 0.006, 0.033], -0.055, 0.001], [[0.008, 0.012, 0.018], 0.041, -0.003]] as const) { const m = new THREE.Mesh(new THREE.BoxGeometry(...size), steel); m.position.set(0, y, z); m.frustumCulled = false; g.mag.add(m); } g.mag.position.set(0, 0, 0.022); g.mag.rotation.x = 0; g.mag.userData.shy = true; g.mag.visible = false;
  return { ...g, at: { muzzle: new THREE.Vector3(0, 0.066, -0.2), sight: new THREE.Vector3(0, 0.094, 0.05), fore: new THREE.Vector3(-0.01, -0.03, 0.015), eject: new THREE.Vector3(0.015, 0.075, -0.05), knob: new THREE.Vector3(-0.012, 0.075, 0.03) } };
}
async function loadMosin(kind: LitKind): Promise<GunModel> {
  const g = await scanned("bolt_action_rifle_7_62", { bolt_action_rifle_7_62: "body", bolt_action_rifle_7_62_scope: "scope", bolt_action_rifle_7_62_trigger: "body", bolt_action_rifle_7_62_bolt_a: "bolt", bolt_action_rifle_7_62_bolt_b: "bolt" }, new THREE.Vector3(0.32, 0, 0), 1, kind);
  return { ...g, at: { muzzle: new THREE.Vector3(0, 0.055, -0.93), sight: new THREE.Vector3(0, 0.085, -0.055), fore: new THREE.Vector3(0, 0.02, -0.28), eject: new THREE.Vector3(0.02, 0.05, -0.1), knob: new THREE.Vector3(0.04, 0.03, -0.05) } };
}

/** How each rifle takes parts: where its rail and handguard are, and how big a part looks right on it. In gun space, like `at`. */
export const MOUNT: Record<string, { rail: [y: number, z: number]; under: [y: number, z: number]; bore?: number; /** how far above the rail the irons' line of sight runs, where the receiver stands taller than the usual 12 mm */ irons?: number }> = {
  intervention: { rail: [0.0915, -0.04], under: [0.027, -0.47], bore: 1.02 }, awp: { rail: [0.0765, -0.04], under: [-0.002, -0.35], bore: 1.02 }, scout: { rail: [0.0665, -0.02], under: [0.009, -0.3], bore: 0.82 },
  bolt_action_rifle_7_62: { rail: [0.07, -0.02], under: [0.026, -0.45], bore: 0.8 }, dragunov: { rail: [0.078, -0.06], under: [0.011, -0.36], bore: 0.82, irons: 0.02 }, barrett: { rail: [0.1005, -0.02], under: [0.026, -0.44], bore: 1.2 },
  ak47: { rail: [0.0865, -0.02], under: [0.018, -0.29], bore: 0.8 }, m16: { rail: [0.0765, -0.01], under: [0.0265, -0.3], bore: 0.8 }, ppsh: { rail: [0.0715, -0.02], under: [0.0325, -0.27], bore: 0.95 }, sharps: { rail: [0.0685, -0.15], under: [0.0205, -0.31], bore: 1 }, bfg50: { rail: [0.104, -0.1], under: [0.0238, -0.4], bore: 1.2 },
  /* no rail: the one thing it takes goes on the belly of the forestock, taped */ musket: { rail: [0.082, -0.24], under: [0.0205, -0.46] },
};
/** How far a side sight leans to the right, so how far the gun rolls to bring it level. */
export const LEAN = Math.PI / 4;
/** Side sights sit this far in front of the middle of the rail, where a scope is only as thick as its tube. */
export const AHEAD = 0.085;
const DYE: Record<string, number> = { kabar: 0x6e3f22, kukri: 0x4a2716, machete: 0x2e2218, bat: 0xc89a5b, hammer: 0x8a5a2b, hockey_stick: 0xb48a52, frag: 0x4c5a2e, smoke: 0x5d6b52 };
export type Gear = { take(n: string): THREE.Object3D; nade(k: NadeId | "drink"): THREE.Object3D; mark(n: string): THREE.Vector3 };
/** A tall can of nobody's brand, 12 cm high and standing on its base: teal, with a pale band round the middle and an aluminium lid. */
function can(): THREE.Object3D {
  const g = new THREE.Group(), part = (name: string, geo: THREE.BufferGeometry) => { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial()); m.material.name = name; g.add(m); return m; }, lathe = (pts: [r: number, y: number][]) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 32);
  part("can", lathe([[0, 0.002], [0.0235, 0.002], [0.027, 0.006], [0.0328, 0.014], [0.0332, 0.112], [0.0295, 0.117], [0.0262, 0.1185]]));
  part("canband", lathe([[0.0334, 0.04], [0.0334, 0.078]]));
  part("steel", lathe([[0.0262, 0.1185], [0.0268, 0.1203], [0.0242, 0.1203], [0.0238, 0.1187], [0, 0.1187]]));
  part("steel", new THREE.BoxGeometry(0.017, 0.0009, 0.011).translate(0, 0.1211, 0.004)); part("steel", new THREE.TorusGeometry(0.0045, 0.0012, 5, 12).rotateX(Math.PI / 2).translate(0, 0.1211, 0.0105));
  g.name = "drink"; return g;
}
const gears = new Map<LitKind, Promise<Gear>>();
/** Knives, grenades and rifle parts, handed out as fresh copies. */
export function loadGear(kind: LitKind = "viewmodel"): Promise<Gear> {
  let g = gears.get(kind); if (g) return g;
  g = load("gear").then((src) => {
    const all = src.clone(true); for (const o of [...all.children]) dress(o, kind, DYE[o.name] ?? 0x4a4f45);
    const take = (n: string) => { const o = all.getObjectByName(n)!.clone(true); o.position.set(0, 0, 0); return o; };
    const drink = can(); dress(drink, kind, 0);
    return { take, nade: (k) => (k === "drink" ? drink.clone(true) : take(k)), mark: (n: string) => all.getObjectByName(n)!.position.clone() };
  });
  gears.set(kind, g); g.catch(() => gears.delete(kind)); return g;
}
/** Irons, built like a Mosin's: a tapered post inside a round hood near the muzzle, and a blade over the receiver with a rounded U cut in it whose shoulders slope away, so almost nothing stands above the line of sight. The aim runs over the post tip, through the notch, with the hood ringing the post. */
/** How far back the gun's top reaches along its middle, from `low` up: the end of the receiver nearest the eye. */
function tail(g: GunModel, low: number, skip: THREE.Object3D[]) {
  g.root.updateMatrixWorld(true); const back = new THREE.Matrix4().copy(g.root.matrixWorld).invert(), p = new THREE.Vector3(); let z = -Infinity;
  g.root.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || o === g.scope || skip.includes(o)) return; for (let a: THREE.Object3D | null = o; a && a !== g.root; a = a.parent) if (a === g.scope) return;
    const at = o.geometry.getAttribute("position"), to = new THREE.Matrix4().multiplyMatrices(back, o.matrixWorld);
    for (let i = 0; i < at.count; i++) { p.fromBufferAttribute(at, i).applyMatrix4(to); if (p.y >= low && Math.abs(p.x) < 0.015 && p.z > z) z = p.z; }
  });
  return z;
}
function irons(g: GunModel, like: THREE.Object3D, m: { rail: [y: number, z: number]; irons?: number }, muzzleZ: number, on: THREE.Object3D[]) {
  let paint: THREE.Material | undefined; like.traverse((o) => { if (o instanceof THREE.Mesh) paint ??= o.material as THREE.Material; });
  const y = m.rail[0] + (m.irons ?? 0.012), rear = tail(g, m.rail[0] - 0.012, on) - 0.006, front = muzzleZ + 0.1;
  // the eye is on the post, so the rear sight is a soft shape you see through, as it is to a real eye focused past it
  const ghost = lit((paint as THREE.MeshStandardMaterial).clone(), g.kind); ghost.transparent = true; ghost.opacity = 0.6;
  const add = (geo: THREE.BufferGeometry, x: number, top: number, z: number, mat = paint) => { const o = new THREE.Mesh(geo, mat); o.frustumCulled = false; o.position.set(x, top, z); g.root.add(o); on.push(o); };
  const box = (w: number, h: number, d: number, x: number, top: number, z: number, mat = paint) => add(new THREE.BoxGeometry(w, h, d).translate(0, -h / 2, 0), x, top, z, mat);
  /** a flat outline in x and y, its top at the line of sight, given thickness along the barrel */
  const plate = (shape: THREE.Shape, d: number, z: number, mat = paint) => add(new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false, curveSegments: 10 }).translate(0, 0, -d / 2), 0, y, z, mat);
  const outline = (pts: [number, number][]) => { const s = new THREE.Shape(); s.moveTo(...pts[0]!); for (const q of pts.slice(1)) s.lineTo(...q); return s; };
  // front: a post that narrows to a flat tip, on a stalk down to a band round the barrel, inside a ring of hood
  plate(outline([[-0.0026, -0.013], [0.0026, -0.013], [0.0015, 0], [-0.0015, 0]]), 0.004, front); box(0.004, y - 0.013 - 0.04, 0.004, 0, y - 0.013, front);
  add(new THREE.TorusGeometry(0.0088, 0.0011, 8, 28), 0, y - 0.003, front); box(0.012, 0.005, 0.012, 0, y - 0.0115, front);
  // rear: a narrow blade with a round-bottomed U, its shoulders falling away to either side, on a block in front of it, down into the receiver
  const blade = outline([[-0.009, -0.01], [0.009, -0.01], [0.009, -0.006], [0.0046, 0], [0.0028, 0], [0.0028, -0.0022]]); blade.absarc(0, -0.0022, 0.0028, 0, Math.PI, true); for (const [qx, qy] of [[-0.0028, 0], [-0.0046, 0], [-0.009, -0.006]] as const) blade.lineTo(qx, qy);
  plate(blade, 0.003, rear, ghost); box(0.008, 0.012, 0.01, 0, y - 0.01, rear - 0.0065, ghost);
  // the eye sits well back from the notch, as far as it would be from a real rear sight out on the barrel, so it frames the post instead of filling the screen
  g.at.sight.set(0, y, rear + 0.26);
}
/** Gives every mesh under `parts` the first material made for the same thing among them, so a part built in pieces is drawn as one once flattened. */
function share(parts: THREE.Object3D[]) { const by = new Map<string, THREE.Material>(); for (const o of parts) o.traverse((m) => { if (!(m instanceof THREE.Mesh)) return; const mat = m.material as THREE.Material, key = mat.userData.gear as string | undefined, had = key === undefined ? undefined : by.get(key); if (had) m.material = had; else if (key !== undefined) by.set(key, mat); }); }
/** Bolts the chosen parts onto a rifle and moves its aiming point and muzzle to match. */
export async function fit(g: GunModel, model: string, parts: Fitted) {
  const gear = await loadGear(g.kind), m = MOUNT[model], base = (g.root.userData.stock ??= { muzzle: g.at.muzzle.clone(), sight: g.at.sight.clone(), fore: g.at.fore.clone() }) as Pick<GunModel["at"], "muzzle" | "sight" | "fore">;
  for (const o of (g.root.userData.parts ?? []) as THREE.Object3D[]) o.removeFromParent();
  g.at.muzzle.copy(base.muzzle); g.at.sight.copy(base.sight); g.at.fore.copy(base.fore); g.laser = g.side = null; g.legs = null; g.lean = 0; if (g.mag) g.mag.scale.setScalar(1);
  const on: THREE.Object3D[] = (g.root.userData.parts = []), put = (n: string, x: number, y: number, z: number, k = 1) => { const o = gear.take(n); o.position.set(x, y, z); o.scale.setScalar(k); g.root.add(o); on.push(o); return o; };
  const gun = RIFLES.find((r) => r.model === model), chosen = m ? (gun ? partsFor(gun, parts) : partsOf(parts)) : [], has = (id: string) => chosen.some((p) => p.id === id);
  const bare = !chosen.some((p) => p.slot === "optic"), post = g.root.getObjectByName("front"); if (g.scope) g.scope.visible = bare; if (post) post.visible = bare || has("irons"); if (g.flint?.irons) g.flint.irons.visible = !has("noirons"); if (!m) return;
  for (const p of chosen) {
    if (p.id === "irons") irons(g, gear.take("suppressor"), m, base.muzzle.z, on);
    else if (p.slot === "optic" && p.id !== "noirons") { const [y, z] = m.rail, at = z - (p.id === "longscope" ? 0.07 : 0); put(p.id, 0, y, at); if (p.id === "reddot") put("reddot_glass", 0, y, at); g.at.sight.copy(gear.mark(`${p.id}_sight`)).add(new THREE.Vector3(0, y, at + (p.id === "reddot" ? 0.09 : 0))); }
    if (p.alt === "side") { const at = new THREE.Vector3(0, m.rail[0], m.rail[1] - AHEAD), on = (n: string) => (put(n, at.x, at.y, at.z).rotation.z = -LEAN); on(p.id); if (p.id === "sidedot") on("sidedot_glass"); g.lean = LEAN; g.side = gear.mark(`${p.id}_sight`).applyAxisAngle(new THREE.Vector3(0, 0, 1), -LEAN).add(at); if (p.id === "sidedot") g.side.z += 0.09; }
    if (p.slot === "muzzle") { const back = p.id === "suppressor" ? 0.012 : 0.03; put(p.id, base.muzzle.x, base.muzzle.y, base.muzzle.z + back, m.bore); g.at.muzzle.z += back - (p.id === "suppressor" ? 0.2 : 0.078) * (m.bore ?? 1); }
    if (p.slot === "under" && !p.alt) { const node = model === "musket" && p.id === "laser" ? "musket_laser" : p.id; const it = put(node, 0, m.under[0], m.under[1]); if (p.id === "bipod") g.legs = LEGS.map((n) => { const o = gear.take(n); o.position.copy(gear.mark(n)).add(new THREE.Vector3(0, ...m.under)); hinge(o); g.root.add(o); on.push(o); return o; }), share([it, ...g.legs]); if (p.id === "laser") g.laser = gear.mark(`${node}_eye`).add(new THREE.Vector3(0, ...m.under)); }
  }
  if (model === "bolt_action_rifle_7_62") { /* a box if you fitted one, or else five on a strip that only shows on its way in */ if (g.mag) { const box = !clipFed(gun!, parts), o = gear.take(box ? "mosin_mag" : "mosin_clip"); if (box) o.position.set(0, 0.002, -0.115); else { o.position.set(0, 0.034, -0.03); o.rotation.x = -Math.PI / 2; } g.mag.add(o); on.push(o); g.mag.visible = box; g.mag.userData.shy = !box; } return; }
  if (model === "ppsh") { if (g.mag) { const k = has("extended") ? 1.2 : has("quickmag") ? 0.8 : 1; g.mag.scale.set(k, k, 1); } return; }
  if (g.mag && has("extended")) g.mag.scale.y = 1.45; if (g.mag && has("quickmag")) g.mag.scale.y = 0.8;
}

/** One glove: the skin and every bone in it. */
export interface HandRig { root: THREE.Object3D }
export async function loadHands() {
  const g = cloneRig(await load("hands")); dress(g, "viewmodel");
  const take = (n: string) => { const o = g.getObjectByName(n)!; o.removeFromParent(); return o; }, sleeve = take("sleeve");
  return { right: { root: take("rigR") } as HandRig, left: { root: take("rigL") } as HandRig, sleeveR: sleeve, sleeveL: sleeve.clone(true) };
}

/** What a body can have on: a character's own clothes and gear, the vest and helmet of a bot, or the rags of a zombie. */
export type Kit = Tool | "plain"; /** The bodies under a zombie's rags. */
export const BUILDS = ["dead", "gaunt", "stout", "titan"] as const; type Build = (typeof BUILDS)[number]; type Outfit = Kit | Build;
const built = (kit: Outfit): kit is Build => (BUILDS as readonly string[]).includes(kit);
type Cut = [THREE.Material, THREE.BufferGeometry];
let wardrobe: { bones: string[]; inverses: THREE.Matrix4[]; radius: number; /** Without one, three goes through every corner of the clothes the first time a body is drawn in them, in the middle of a match. It's only for the order things are drawn in, so all bodies share it. */ around: THREE.Sphere; /** by kit, with what everybody wears under "body" */ parts: Map<string, Cut[]>; suits: Map<string, Cut[]> } | undefined, bare: Promise<THREE.Group> | undefined;
const worn = new WeakMap<THREE.Object3D, { skeleton: THREE.Skeleton; inView?: THREE.SkinnedMesh["intersectsFrustum"]; kit?: Outfit; meshes: THREE.SkinnedMesh[] }>(), UNMOVED = new THREE.Matrix4();

/** Every point of the clothes is a blend of positions pulled around by rigid bones. Each bone can move at most twice its reach from the hips, in the bind pose and in the new pose. */
function suitRadius(meshes: readonly THREE.SkinnedMesh[], { bones, boneInverses }: THREE.Skeleton): number {
  const hips = bones.find((b) => b.name === "hips")!, at = new THREE.Vector3().setFromMatrixPosition(boneInverses[bones.indexOf(hips)]!.clone().invert());
  let reach = 0, rest = 0;
  for (const bone of bones) {
    let length = 0;
    for (let o: THREE.Object3D | null = bone; o && o !== hips; o = o.parent) length += o.position.length();
    reach = Math.max(reach, length);
  }
  for (const { geometry } of meshes) {
    if (!geometry.boundingSphere) geometry.computeBoundingSphere();
    const sphere = geometry.boundingSphere!;
    rest = Math.max(rest, sphere.center.distanceTo(at) + sphere.radius);
  }
  return rest + 2 * reach + 0.05; // the biggest hit swells the clothes by 0.045 m
}
/** The bones of a body with nothing on them yet. `dressActor` gives it something to wear. */
export function loadSoldier(): Promise<THREE.Group> {
  return (bare ??= load("cast").then((scene) => {
    const parts = new Map<string, Cut[]>(), all: THREE.SkinnedMesh[] = []; scene.traverse((o) => { if (o instanceof THREE.SkinnedMesh) all.push(o); });
    // a kit of one material is a mesh by that name, and of several a group of them
    for (const m of all) { const top = m.parent!.children.some((c) => (c as THREE.Bone).isBone) ? m : m.parent!; parts.set(top.name, [...(parts.get(top.name) ?? []), [m.material as THREE.Material, m.geometry]]); top.removeFromParent(); }
    const { skeleton } = all[0]!; const radius = suitRadius(all, skeleton); wardrobe = { bones: skeleton.bones.map((b) => b.name), inverses: skeleton.boneInverses, radius, around: new THREE.Sphere(new THREE.Vector3(0, 1, 0), radius), parts, suits: new Map() }; return scene;
  }).catch((e) => { bare = undefined; throw e; }));
}
/** Metres a build's skin sits out from the body everybody has, at a place on it as it was modelled. */
const GROWTH: Record<Exclude<Build, "dead">, (x: number, y: number, z: number) => number> = (() => {
  const near = (v: number, at: number, wide: number) => Math.exp(-(((v - at) / wide) ** 2)), trunk = (x: number) => near(x, 0, 0.2);
  return {
    gaunt: (x, y) => (y > 1.52 ? -0.008 : -0.014 - 0.016 * trunk(x) * near(y, 1.12, 0.1)),
    stout: (x, y, z) => (y > 1.52 ? 0.006 : 0.012 + trunk(x) * near(y, 1.12, 0.16) * (z < 0 ? 0.085 : 0.035)),
    // shoulders and back like an ox, forearms like clubs, and a head too small for it
    titan: (x, y, z) => { const ax = Math.abs(x); if (y > 1.56 && ax < 0.14) return 0.004; return (y < 0.3 ? 0.03 : 0.045) + 0.05 * near(y, 1.36, 0.18) * near(ax, 0.1, 0.2) + (z > 0 ? 0.11 * trunk(x) * near(y, 1.42, 0.12) : 0) + 0.035 * near(ax, 0.42, 0.12) + 0.03 * near(y, 0.75, 0.18); },
  };
})();
/** The pieces of a body grown to a build. Corners that share a place move together, so no seam opens. */
function grown(pieces: THREE.BufferGeometry[], build: Build): THREE.BufferGeometry[] {
  if (build === "dead") return pieces; const by = GROWTH[build], ways = new Map<string, THREE.Vector3>(), v = new THREE.Vector3(), key = (p: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, i: number) => `${Math.round(p.getX(i) * 2000)},${Math.round(p.getY(i) * 2000)},${Math.round(p.getZ(i) * 2000)}`;
  for (const g of pieces) { const p = g.getAttribute("position"), n = g.getAttribute("normal"); for (let i = 0; i < p.count; i++) { const k = key(p, i), w = ways.get(k); v.fromBufferAttribute(n, i); if (w) w.add(v); else ways.set(k, v.clone()); } }
  for (const w of ways.values()) w.normalize();
  return pieces.map((g) => {
    const out = new THREE.BufferGeometry(), p = g.getAttribute("position"), at = new Float32Array(p.count * 3); for (const [name, a] of Object.entries(g.attributes)) out.setAttribute(name, a); out.setIndex(g.index);
    for (let i = 0; i < p.count; i++) v.fromBufferAttribute(p, i).addScaledVector(ways.get(key(p, i))!, by(p.getX(i), p.getY(i), p.getZ(i))).toArray(at, i * 3); out.setAttribute("position", new THREE.BufferAttribute(at, 3)); return out;
  });
}
/** A kit over the body: one piece for each material. A kit nobody made is the plain one. */
function suit(kit: Outfit): Cut[] {
  const w = wardrobe!, name = built(kit) || w.parts.has(kit) ? kit : "plain"; let s = w.suits.get(name); if (s) return s;
  if (built(kit)) { const body = w.parts.get("body")!, shapes = grown(body.map(([, g]) => g), kit); w.suits.set(kit, (s = body.map(([mat], i): Cut => { const as = kit === "titan" ? "bark" : { cloth: "rags", glove: "flesh" }[mat.name]; if (!as) return [mat, shapes[i]!]; const m = mat.clone(); m.name = as; return [m, shapes[i]!]; }))); return s; }
  const by = new Map<string, [THREE.Material, THREE.BufferGeometry[]]>(); for (const [mat, g] of [...w.parts.get("body")!, ...w.parts.get(name)!]) { const had = by.get(mat.name); if (had) had[1].push(g); else by.set(mat.name, [mat, [g]]); }
  w.suits.set(name, (s = [...by.values()].map(([mat, list]): Cut => [mat, list.length > 1 ? mergeGeometries(list) : list[0]!]))); return s;
}
/** What a build wears, for something that draws many bodies at once: a material of its own for each piece, unpainted, and the pieces. */
export const piecesOf = (build: Build): Cut[] => suit(build).map(([mat, g]) => [gearMaterial(mat.name, "actor", 0xffffff, 0xffffff), g]);
/** One hand of a giant by itself, as it was modelled, about its own wrist. */
export function handOf(side: "L" | "R"): THREE.BufferGeometry {
  const w = wardrobe!, bone = w.bones.indexOf(`hand${side}`), at = new THREE.Vector3().setFromMatrixPosition(w.inverses[bone]!.clone().invert()), pos: number[] = [], nor: number[] = [];
  for (const [, g] of suit("titan")) { const p = g.getAttribute("position"), n = g.getAttribute("normal"), si = g.getAttribute("skinIndex"), sw = g.getAttribute("skinWeight"), ix = g.index, on = (i: number) => { let k = 0; for (let c = 0; c < 4; c++) if (si.getComponent(i, c) === bone) k += sw.getComponent(i, c); return k > 0.4; };
    for (let t = 0; t < (ix ? ix.count : p.count); t += 3) { const v = [0, 1, 2].map((c) => (ix ? ix.getX(t + c) : t + c)); if (!v.some(on)) continue; for (const i of v) { pos.push(p.getX(i) - at.x, p.getY(i) - at.y, p.getZ(i) - at.z); nor.push(n.getX(i), n.getY(i), n.getZ(i)); } } }
  const out = new THREE.BufferGeometry(); out.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); out.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); return out;
}
/** The bones clothes hang on, in the order the clothes count them, and what undoes each one's place on the body as it was modelled. */
export const bonesOf = (root: THREE.Object3D) => wardrobe!.bones.map((n) => root.getObjectByName(n)!), undo = () => wardrobe!.inverses;
/** Takes everything off a body. */
export function strip(root: THREE.Object3D) { const on = worn.get(root); if (!on) return; for (const m of on.meshes) m.removeFromParent(); on.meshes = []; on.kit = undefined; }
/** Hangs something on one of a body's bones, made where it belongs on the body as it was modelled: standing, arms out, facing -z. */
export function hang(root: THREE.Object3D, bone: string, o: THREE.Object3D) { const w = wardrobe; if (!w) return; o.matrixAutoUpdate = false; o.matrix.copy(w.inverses[w.bones.indexOf(bone)]!); root.getObjectByName(bone)!.add(o); }
/** Changes what a body has on. Every piece hangs on the same set of bones, so they're worked out once a frame and not once a piece. A body that didn't come from `loadSoldier` keeps what it came in. */
export function wear(root: THREE.Object3D, kit: Outfit) {
  if (!wardrobe) return; let on = worn.get(root); if (!on) worn.set(root, (on = { skeleton: new THREE.Skeleton(wardrobe!.bones.map((n) => root.getObjectByName(n) as THREE.Bone), wardrobe!.inverses), meshes: [] })); if (on.kit === kit) return;
  for (const m of on.meshes) m.removeFromParent(); on.kit = kit; on.meshes = suit(kit).map(([mat, g]) => { const m = new THREE.SkinnedMesh(g, mat); m.bind(on.skeleton, UNMOVED); m.boundingSphere = wardrobe!.around; root.add(m); return m; });
}
/** Everything visible under `root` as one mesh per material, with the lights and shadows of a thing in the world. */
function flatten(root: THREE.Object3D): THREE.Group {
  const by = new Map<THREE.Material, THREE.BufferGeometry[]>(), out = new THREE.Group(); root.updateMatrixWorld(true);
  root.traverseVisible((o) => {
    if (!(o instanceof THREE.Mesh)) return; const src = o.geometry as THREE.BufferGeometry, g = new THREE.BufferGeometry(), mat = o.material as THREE.MeshStandardMaterial;
    // the files pack their numbers small; spelled out as floats, pieces from different files can be joined
    for (const name of ["position", "normal", ...(mat.map ? ["uv"] : [])]) { const a = src.getAttribute(name), k = a.itemSize, f = new Float32Array(a.count * k); for (let i = 0; i < a.count; i++) for (let c = 0; c < k; c++) f[i * k + c] = a.getComponent(i, c); g.setAttribute(name, new THREE.BufferAttribute(f, k)); }
    g.setIndex(src.index ? Array.from(src.index.array) : Array.from({ length: g.getAttribute("position").count }, (_, i) => i)); g.applyMatrix4(o.matrixWorld); by.set(mat, [...(by.get(mat) ?? []), g]);
  });
  for (const [mat, list] of by) { const m = new THREE.Mesh(mergeGeometries(list), mat); m.layers.enable(LAYER.dynShadow); out.add(m); }
  return out;
}
const rack = new Map<string, Promise<HeldModel>>();
/** What someone else is holding, with its parts and paint. Copies share their geometry. */
export async function heldModel(h: Held, kind: LitKind = "actor"): Promise<HeldModel> {
  const r = weaponOf(h.id)!, key = JSON.stringify([kind, h.id, partsOf(h.parts).map((p) => p.id), h.paint]); let m = rack.get(key);
  if (!m) rack.set(key, (m = (async (): Promise<HeldModel> => {
    if (KNIVES.some((k) => k.id === h.id)) {
      // one that breaks carries its broken neck too, for the rig to swap in
      const gear = await loadGear(kind), whole = flatten(gear.take(r.id)), root = r.blade?.breaks ? new THREE.Group().add(Object.assign(whole, { name: "whole" }), Object.assign(flatten(gear.take(`${r.id}_broken`)), { name: "neck", visible: false })) : whole;
      return { root, grip: "blade", butt: 0, fore: new THREE.Vector3(), muzzle: new THREE.Vector3(0, 0.2, 0), gun: r };
    }
    const g = await loadGun(r.model, h.paint, kind); await fit(g, r.model, h.parts); const load = loading(g, kind), root = g.legs ? bipod(g, g.legs) : flatten(g.root); if (load) root.add(...load.parts);
    return { root, grip: r.handgun ? "pistol" : "long", butt: new THREE.Box3().setFromObject(root).max.z, fore: g.at.fore, muzzle: g.at.muzzle, feed: load?.feed, gun: r };
  })())), m.catch(() => rack.delete(key));
  const { root, ...rest } = await m; return { ...rest, root: root.clone(true) };
}
/** A gun with a bipod as other people see it, in the shapes `showLegs` picks between, with its legs folded. */
function bipod(g: GunModel, legs: THREE.Object3D[]): THREE.Group {
  const shape = (name: string) => Object.assign(flatten(g.root), { name }), down = (standLegs(legs, 1), shape(SHAPES.down)), up = (standLegs(legs, 0), shape(SHAPES.up));
  const apart = legs.map((o) => { o.quaternion.identity(); const p = piece(o, o.position, o.name); p.userData.fold = o.userData.fold; return p; }), moving = shape(SHAPES.moving), root = new THREE.Group().add(up, down, moving, ...apart);
  showLegs(shapesIn(root)!, 0); return root;
}
/** `o` as one mesh per material, turning about `about` in the gun's own space, and named. */
function piece(o: THREE.Object3D, about: THREE.Vector3, name: string): THREE.Group {
  o.visible = true; const g = flatten(o); o.visible = false; for (const m of g.children) (m as THREE.Mesh).geometry.translate(-about.x, -about.y, -about.z); g.position.copy(about); g.name = name; return g;
}
/** A silly gun's reload as somebody else sees it: what it fires, a piece of its own so it can be out of the gun, a hopper's lid that opens, and what the left fist brings, each held where `GRIP` says and hidden until it's wanted.
 * Hides all of them on `g`, and says where they go in. */
function loading(g: GunModel, kind: LitKind): { parts: THREE.Object3D[]; feed: THREE.Vector3 } | null {
  const { stuff, toy } = g; if (!stuff && !toy) return null; g.root.updateMatrixWorld(true);
  const held = (o: THREE.Object3D, feed: THREE.Vector3, name: keyof typeof GRIP) => { const p = piece(o, feed.clone().add(GRIP[name]), name); p.position.set(0, 0, 0); p.visible = false; return p; };
  if (toy) {
    const feed = toy.port.position.clone(), d = GRIP.tube.clone().normalize().negate(), tube = toy.tube; tube.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), d); tube.position.copy(feed).addScaledVector(d, -SPOUT); g.root.updateMatrixWorld(true);
    return { feed, parts: [held(tube, feed, "tube"), stream(5, 0.0024, ["copper"], kind, feed, d.clone().multiplyScalar(-0.007), "bbs")] };
  }
  const { what, load, lid } = stuff!, feed = load.position.clone(), parts: THREE.Object3D[] = [];
  if (what === "paint") { parts.push(held(load, feed, "pod"), piece(lid!, lid!.position.clone(), "lid"), stream(4, 0.0085, ["ball_a", "ball_b", "ball_c"], kind, feed, new THREE.Vector3(0, 0.017, 0), "balls")); return { feed, parts }; }
  parts.push(held(load, feed, what === "potato" ? "potato" : "rocket"), piece(load, feed, "load"));
  parts.push(what === "potato" ? spray(kind) : lighter(kind)); return { feed, parts };
}
/** Metres from the middle of the BB gun's cardboard tube, as modelled, to its spout. */
const SPOUT = 0.053;
/** `n` balls `r` across, laid from `at` one `step` after another, for what pours. It moves on by `step` and back again as it runs. */
function stream(n: number, r: number, mats: string[], kind: LitKind, at: THREE.Vector3, step: THREE.Vector3, name: string): THREE.Group {
  const g = new THREE.Group(); for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), new THREE.MeshStandardMaterial()); m.material.name = mats[i % mats.length]!; m.position.copy(step).multiplyScalar(i); g.add(m); }
  dress(g, kind); g.position.copy(at); g.name = name; g.visible = false; g.userData = { at: at.clone(), step: step.clone() }; return g;
}
/** A can of hairspray held round its middle, upright to the gun, its nozzle to the right and a mist off it. */
function spray(kind: LitKind): THREE.Group {
  const g = new THREE.Group(), part = (name: string, geo: THREE.BufferGeometry) => { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial()); m.material.name = name; g.add(m); return m; }, lathe = (pts: [r: number, y: number][]) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 24);
  part("lacquer", lathe([[0, -0.085], [0.024, -0.085], [0.026, -0.08], [0.026, 0.06], [0.02, 0.07], [0, 0.072]])); part("striped", lathe([[0.019, 0.066], [0.02, 0.09], [0.012, 0.1], [0, 0.1]])); part("black", new THREE.BoxGeometry(0.012, 0.01, 0.01).translate(0.012, 0.094, 0));
  const mist = part("mist", new THREE.ConeGeometry(0.035, 0.14, 12, 1, true).rotateZ(Math.PI / 2 + 0.35).translate(0.084, 0.07, 0)); mist.name = "flow"; mist.visible = false; dress(g, kind); g.name = "spray"; g.visible = false; return g;
}
/** A lighter held in the fist, its flame `FLAME` above the fist's middle. */
function lighter(kind: LitKind): THREE.Group {
  const g = new THREE.Group(), part = (name: string, geo: THREE.BufferGeometry) => { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial()); m.material.name = name; g.add(m); return m; };
  part("lighter", new THREE.BoxGeometry(0.025, 0.08, 0.013).translate(0, 0.02, 0)); part("steel", new THREE.BoxGeometry(0.025, 0.014, 0.013).translate(0, 0.066, 0));
  const flame = part("flame", new THREE.ConeGeometry(0.007, 0.03, 8).translate(0, FLAME + 0.006, 0)); flame.name = "flow"; flame.visible = false; dress(g, kind); g.name = "lighter"; g.visible = false; return g;
}
/** What each side wears, yours first: blue for you and red for them, on every map. `glow` is their visors, and the sparks a hit on one throws. */
export const SIDES = [{ cloth: 0x1f5fe0, glow: 0x3f9bff }, { cloth: 0xe0241c, glow: 0xff2a2a }] as const;
/** Puts a kit on a body in these colours. In a match the colours are the side's, and the kit says who it is. */
export const dressActor = (o: THREE.Object3D, uniform: number, visor: number, kind: LitKind = "actor", vest?: number, kit: Outfit = "plain") => {
  wear(o, kit); const mats = dress(o, kind, uniform, visor, vest);
  const wornKit = worn.get(o);
  if (kind === "actor" && wornKit && wardrobe) {
    if (!wornKit.inView) {
      const hips = wornKit.skeleton.getBoneByName("hips")!, bounds = new THREE.Sphere(), radius = wardrobe.radius;
      wornKit.inView = (view) => {
        bounds.center.setFromMatrixPosition(hips.matrixWorld);
        bounds.radius = radius * hips.matrixWorld.getMaxScaleOnAxis();
        return view.intersectsSphere(bounds);
      };
    }
    for (const m of wornKit.meshes) { m.intersectsFrustum = wornKit.inView; m.frustumCulled = true; }
  }
  return mats;
};
