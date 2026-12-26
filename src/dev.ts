import { Glove, holdsOf } from "./game/hands";
import * as THREE from "three";
import { Pipeline } from "./engine/pipeline";
import { loadWorld, texturesReady } from "./engine/world";
import { shared } from "./engine/lighting";
import { KNIVES, RIFLES, SIDEARMS, type Held } from "./game/config";
import { loadGun, loadHands, loadSoldier, dressActor, heldModel } from "./game/models";
import { Rig } from "./game/rig";
import { loadMap } from "./world/build";
const pipe = new Pipeline(document.querySelector("#view")!);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(70, innerWidth / innerHeight, 0.05, 400);
const q = new URLSearchParams(location.search);
const w = await loadWorld(await loadMap(q.get("map") ?? "souk"), scene, pipe);
const show = new THREE.Group(); scene.add(show);
const s = await loadSoldier();
const rigs: Rig[] = [];
for (let i = 0; i < 6; i++) { const r = new Rig(s); dressActor(r.root, i % 2 ? w.def.uniform.friend : w.def.uniform.enemy, i % 2 ? 0x35d6ff : 0xff2350); scene.add(r.root, r.gun); rigs.push(r); }
const poses: [number, number, number, number, number][] = [[0, 0, 0, 1, 0], [5.5, 0, 0.2, 0, 0], [5.5, 0, 0.7, 1, 0], [0, 0, 0, 1, 1], [0, 3, 0.35, 1, 0], [3, 0, 0.1, 1, 0]];
const pose = (r: Rig, i: number) => { const [f, sd, ph, aim, cr] = poses[i]!; r.pose({ pos: new THREE.Vector3(-3 + i * 1.2, 0.02, 30), yaw: Math.PI + 0.5 * (i % 3 - 1), pitch: 0, vel: new THREE.Vector3(sd, 0, f).applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.5 * (i % 3 - 1)), dt: Infinity, phase: ph, crouch: cr, aim, recoil: 0, air: 0, flinch: 0 }); };
rigs.forEach(pose);
const plain = (id: string): Held => ({ id, parts: {}, paint: [...RIFLES, ...SIDEARMS].find((r) => r.id === id)?.paint ?? 0 }), all = [...RIFLES, ...SIDEARMS, ...KNIVES].map((r) => r.id);
await Promise.all(rigs.map(async (r, i) => r.take(await heldModel(plain(all[i]!)))));
Object.assign(window, {
  rigs, w, THREE, all,
  /** One weapon in everybody's hands, in every pose */
  async arm(id: string, parts: Held["parts"] = {}, paint?: number) { const h = plain(id); await Promise.all(rigs.map(async (r) => r.take(await heldModel({ ...h, parts, paint: paint ?? h.paint })))); rigs.forEach((r, i) => pose(r, i)); await texturesReady(); },
  rag(n: number) { rigs.forEach((r) => r.startRagdoll(new THREE.Vector3(0, 0, 3), r.j.head.clone(), new THREE.Vector3(1, 2, -9))); for (let i = 0; i < n; i++) rigs.forEach((r) => r.stepRagdoll(1 / 60, w.collision)); rigs.forEach((r) => (r.gun.visible = false)); },
  async gun(name: string, x = 0.3, y = 1.4, z = 28.5, ry = 1.2, hands = false) {
    show.clear(); const g = await loadGun(name, 0x5d6b52); show.add(g.root); g.root.position.set(x, y, z); g.root.rotation.y = ry;
    if (hands) { const h = await loadHands(), R = new Glove(h.right, 1), L = new Glove(h.left, -1), at = holdsOf(g, name, {}, R, L); for (const [q, o] of [[R, at.grip], [L, at.fore]] as const) { g.root.add(q.root); q.root.position.copy(o.pos); q.root.quaternion.copy(o.quat); q.bend(o.curl); } }
    await texturesReady();
  },
  look(x: number, y: number, z: number, tx: number, ty: number, tz: number, fov = 75) { cam.fov = fov; cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); cam.position.set(x, y, z); cam.lookAt(tx, ty, tz); cam.updateMatrixWorld(); shared.uVmProj.value.copy(cam.projectionMatrix); pipe.render(scene, cam, cam.position); }, ready: true });
