/** The moves in tools/scenes.ts on a bare floor under plain light, from three sides at once. `bun tools/moves.ts` turns it into pictures and video. */
import * as THREE from "three";
import { GUNS, type Held } from "./game/config";
import { heldModel, loadSoldier, wear } from "./game/models";
import type { Kit } from "./game/models";
import { Rig } from "./game/rig";
import { Actor, SCENES, fell, world } from "../tools/scenes";

const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), STEP = 1 / 60;
const scene = new THREE.Scene(), view = document.querySelector<HTMLCanvasElement>("#view")!, gl = new THREE.WebGLRenderer({ canvas: view, antialias: true, preserveDrawingBuffer: true }), sun = new THREE.DirectionalLight(0xfff4e4, 2.6);
gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; scene.background = new THREE.Color(0xa9b4bd); scene.add(new THREE.HemisphereLight(0xdfe9f2, 0x8a8378, 1.5), sun, sun.target); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4, near: 1, far: 30 });
{ const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!; g.fillStyle = "#c9c5bc"; g.fillRect(0, 0, 128, 128); g.fillStyle = "#b9b4a9"; g.fillRect(0, 0, 64, 64); g.fillRect(64, 64, 64, 64); const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(200, 200); tex.colorSpace = THREE.SRGBColorSpace; const floor = new THREE.Mesh(new THREE.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tex })); floor.receiveShadow = true; scene.add(floor); }
{ const box = (x0: number, x1: number, y1: number, z0: number, z1: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1, z1 - z0), new THREE.MeshStandardMaterial({ color: 0x9c8f80, transparent: true, opacity: 0.45 })); m.position.set((x0 + x1) / 2, y1 / 2, (z0 + z1) / 2); m.receiveShadow = true; scene.add(m); }; box(5, 6, 6, -60, 20); box(-24, -16, 1.25, -14, -8); }
const plain = (o: THREE.Object3D) => o.traverse((m) => { if (m instanceof THREE.Mesh) { const was = m.material as THREE.MeshStandardMaterial; m.material = new THREE.MeshStandardMaterial({ color: ({ cloth: 0x4d5a66, vest: 0x343a35, helmet: 0x3c443d, glove: 0x1d1d1f, boot: 0x2a241f, visor: 0x35d6ff, steel: 0x8d9096 } as Record<string, number>)[was.name] ?? was.color, map: was.map ?? null, roughness: 0.75, metalness: 0.1 }); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; } });
const soldier = await loadSoldier(), old = new URLSearchParams(location.search).has("before"), /* named apart, or vite wants it to be there */ kept = "/playtest/before/rig.ts", Body = old ? ((await import(/* @vite-ignore */ kept)) as { Rig: typeof Rig }).Rig : Rig;
let rig!: Rig, who!: Actor, play!: (typeof SCENES)[string], dead = false; const mid = v();
/** Starts one over. Gives back how long it is. */
async function start(name: string, gun?: string, kit: Kit = "plain") {
  const s = (play = SCENES[name]!); dead = false; if (rig) scene.remove(rig.root, rig.gun); rig = new Body(soldier); wear(rig.root, kit); plain(rig.root); const id = gun ?? s.gun ?? "ak47", h: Held = { id, parts: {}, paint: GUNS.find((r) => r.id === id)?.paint ?? 0 }, m = await heldModel(h); plain(m.root); rig.take(m); scene.add(rig.root, rig.gun);
  who = new Actor(s, old); const a = who.me[0]!; mid.set(a.x, a.y, a.z); step(0); while (who.now < (s.from ?? 0) - 1e-6) step(STEP); return who.me.at(-1)!.t - who.now;
}
function step(dt: number) { if (dead) { who.now += dt; rig.stepRagdoll(dt, world); mid.x += (rig.j.pelvis.x - mid.x) * 0.2; mid.z += (rig.j.pelvis.z - mid.z) * 0.2; return; } const p = who.step(dt); rig.pose(p); if (play.dies && who.now >= play.dies.at) { dead = true; rig.gun.visible = false; fell(rig, play.dies, p.vel); } mid.x = p.pos.x; mid.z = p.pos.z; mid.y += (p.pos.y - mid.y) * (dt ? 1 - Math.exp(-40 * dt) : 1); }
const cams = [v(3.1, 1.05, 0), v(1.5, 1.35, -2.8), v(-1.1, 1.5, 3)].map((at) => ({ at, cam: new THREE.PerspectiveCamera(38, 1, 0.05, 200) }));
/** Draws it as it stands, from the side, ahead and behind. */
function draw(size = 480, only?: number) {
  const list = only === undefined ? cams : [cams[only]!]; if (view.width !== size * list.length || view.height !== size) { gl.setPixelRatio(1); gl.setSize(size * list.length, size); }
  sun.position.copy(mid).add(v(2.5, 9, 2)); sun.target.position.copy(mid); gl.setScissorTest(true); list.forEach(({ at, cam }, i) => { cam.position.copy(mid).add(at); cam.lookAt(mid.x, mid.y + 0.95, mid.z); gl.setViewport(i * size, 0, size, size); gl.setScissor(i * size, 0, size, size); gl.render(scene, cam); }); return view.toDataURL("image/jpeg", 0.9);
}
Object.assign(window, { scenes: Object.keys(SCENES), start, step, draw, joints: () => Object.fromEntries(Object.entries(rig.j).map(([n, p]) => [n, p.toArray()])), where: () => mid.toArray(), ready: true });
