import * as THREE from "three";
import { gltf, surfaceMap } from "../engine/world";
import { LAYER, lit, type LitKind } from "../engine/lighting";

type Mats = Record<string, THREE.MeshStandardMaterial>;

function gearMaterial(name: string, kind: LitKind, paint: number, visor: number): THREE.MeshStandardMaterial {
  const std = (color: number, roughness: number, metalness = 0, detail?: { map: THREE.Texture; scale: number; gain: number; mix: number }) => lit(new THREE.MeshStandardMaterial({ color, roughness, metalness }), kind, { objectDetail: detail });
  const grain = (scale: number, mix: number) => ({ map: surfaceMap("concrete", "diff"), scale, gain: 4.4, mix });
  const weave = (scale: number, mix: number) => ({ map: surfaceMap("cloth", "diff"), scale, gain: 6.4, mix });
  switch (name) {
    case "paint": return std(paint, 0.52, 0.05, grain(5, 0.5));
    case "wood": return lit(new THREE.MeshStandardMaterial({ color: paint, roughness: 0.42 }), kind, { objectDetail: { map: surfaceMap("woodLight", "diff"), scale: 3.2, gain: 4.2, mix: 0.75 } });
    case "steel": return std(0x8d9096, 0.34, 0.95, grain(7, 0.45));
    case "brass": return std(0xd9a441, 0.3, 1);
    case "rubber": return std(0x101112, 0.86);
    case "glass": { const m = std(0x0a1420, 0.04, 0.2); m.emissive.set(0x0b1d33); m.emissiveIntensity = 0.5; return m; }
    case "accent": return std(0xe0662a, 0.5);
    case "cloth": return std(paint, 0.95, 0, weave(5, 0.7));
    case "sleeve": return std(0x4d5548, 0.95, 0, weave(9, 0.75));
    case "vest": return std(new THREE.Color(paint).multiplyScalar(0.55).getHex(), 0.9, 0, weave(8, 0.6));
    case "helmet": return std(new THREE.Color(paint).multiplyScalar(0.75).getHex(), 0.55, 0.05, grain(3, 0.5));
    case "glove": return std(0x24262a, 0.78, 0, weave(14, 0.5));
    case "boot": return std(0x2a221c, 0.7, 0, grain(5, 0.6));
    case "visor": { const m = std(0x101010, 0.2); m.emissive.set(visor); m.emissiveIntensity = 5; return m; }
    default: return std(0x1c1d20, 0.55, 0.1, grain(8, 0.4));
  }
}

function dress(root: THREE.Object3D, kind: LitKind, paint = 0x4a4f45, visor = 0xff2d55): Mats {
  const mats: Mats = {};
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const n = (o.material as THREE.Material).name;
    mats[n] ??= gearMaterial(n, kind, paint, visor);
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
  mats: Mats;
  /** marker positions in gun space */
  at: { muzzle: THREE.Vector3; sight: THREE.Vector3; fore: THREE.Vector3; eject: THREE.Vector3; knob: THREE.Vector3 };
}

const cache = new Map<string, Promise<THREE.Group>>();
const load = (f: string) => { let p = cache.get(f); if (!p) cache.set(f, (p = gltf.loadAsync(`/models/${f}.glb`).then((g) => g.scene as unknown as THREE.Group))); return p; };

export async function loadGun(file: string, paint: number): Promise<GunModel> {
  if (file === "service_pistol") return loadPistol();
  if (file === "bolt_action_rifle_7_62") return loadMosin();
  const root = (await load(file)).clone(true);
  const mats = dress(root, "viewmodel", paint);
  const v = (n: string) => root.getObjectByName(n)?.position.clone() ?? new THREE.Vector3();
  return { root, bolt: root.getObjectByName("bolt") ?? null, mag: root.getObjectByName("mag") ?? null, mats, at: { muzzle: v("muzzle"), sight: v("sight"), fore: v("fore"), eject: v("eject"), knob: v("knob") } };
}

/** Scanned guns come out of the library facing +X with their own textures; turn them to -Z and split the moving parts. */
async function scanned(file: string, keep: Record<string, "body" | "bolt" | "mag">, shift: THREE.Vector3, scale: number): Promise<{ root: THREE.Group; bolt: THREE.Group; mag: THREE.Group; mats: Mats }> {
  const src = (await load(file)).clone(true), root = new THREE.Group(), parts = { body: new THREE.Group(), bolt: new THREE.Group(), mag: new THREE.Group() }, mats: Mats = {};
  src.updateMatrixWorld(true);
  const turn = new THREE.Matrix4().makeRotationY(Math.PI / 2).scale(new THREE.Vector3(scale, scale, scale)).multiply(new THREE.Matrix4().makeTranslation(shift.x, shift.y, shift.z));
  src.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    let n: THREE.Object3D | null = o; while (n && !(n.name in keep)) n = n.parent;
    if (!n) return;
    const m = o.material as THREE.MeshStandardMaterial;
    mats[m.uuid] ??= lit(m.clone(), "viewmodel");
    const mesh = new THREE.Mesh(o.geometry, mats[m.uuid]);
    mesh.applyMatrix4(turn.clone().multiply(o.matrixWorld)); mesh.frustumCulled = false;
    parts[keep[n.name]!].add(mesh);
  });
  root.add(parts.body, parts.bolt, parts.mag);
  return { root, bolt: parts.bolt, mag: parts.mag, mats };
}
async function loadPistol(): Promise<GunModel> {
  const g = await scanned("service_pistol", { service_pistol_pistol_a: "body", service_pistol_trigger_a: "body", service_pistol_hammer_a: "body", service_pistol_slide_a: "bolt" }, new THREE.Vector3(-0.005, 0, 0), 1.12);
  return { ...g, at: { muzzle: new THREE.Vector3(0, 0.066, -0.2), sight: new THREE.Vector3(0, 0.094, 0.05), fore: new THREE.Vector3(-0.01, -0.03, 0.015), eject: new THREE.Vector3(0.015, 0.075, -0.05), knob: new THREE.Vector3(-0.012, 0.075, 0.03) } };
}
async function loadMosin(): Promise<GunModel> {
  const g = await scanned("bolt_action_rifle_7_62", { bolt_action_rifle_7_62: "body", bolt_action_rifle_7_62_scope: "body", bolt_action_rifle_7_62_trigger: "body", bolt_action_rifle_7_62_bolt_a: "bolt", bolt_action_rifle_7_62_bolt_b: "bolt" }, new THREE.Vector3(0.32, 0, 0), 1);
  return { ...g, at: { muzzle: new THREE.Vector3(0, 0.055, -0.93), sight: new THREE.Vector3(0, 0.085, -0.055), fore: new THREE.Vector3(0, 0.02, -0.28), eject: new THREE.Vector3(0.02, 0.05, -0.1), knob: new THREE.Vector3(0.04, 0.03, -0.05) } };
}

export async function loadHands() {
  const g = (await load("hands")).clone(true);
  dress(g, "viewmodel");
  const take = (n: string) => { const o = g.getObjectByName(n)!; o.removeFromParent(); return o; };
  const p = (n: string) => g.getObjectByName(n)!.position.clone();
  const wristR = p("wristR"), wristL = p("wristL"), sleeve = take("sleeve");
  return { right: take("handR"), left: take("handL"), sleeveR: sleeve, sleeveL: sleeve.clone(true), wristR, wristL };
}

export async function loadSoldier() {
  const src = await load("soldier"), carbine = await load("carbine");
  return { src, carbine };
}
export const dressActor = (o: THREE.Object3D, uniform: number, visor: number) => dress(o, "actor", uniform, visor);
