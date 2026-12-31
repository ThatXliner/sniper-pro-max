import * as THREE from "three";
import { setView } from "./turn";

/** A picture of a map from straight above, with north up, and the piece of ground it's of: its west and south edges, and how far it goes east and north. */
export interface Overhead { target: THREE.WebGLRenderTarget; west: number; south: number; wide: number; deep: number }
/** Dots of picture to a metre, and metres past the edge of the map it goes. */
const DOTS = 8, PAST = 8;
/** A layer nothing else is on, so only what's asked for is in the picture. */
const ALONE = 5;

/** Takes the picture, once. It costs about as much as one more frame, and what comes back only has to be looked up from then on. @param ground what's in it, out of everything in the scene @param samples as many as the game's own picture has: the card sets itself up afresh for every surface that's drawn onto another sort of target */
export function photograph(r: THREE.WebGLRenderer, scene: THREE.Scene, ground: THREE.Object3D, { min, max }: THREE.Box3, samples: number): Overhead {
  const west = min.x - PAST, south = max.z + PAST, wide = max.x - min.x + PAST * 2, deep = max.z - min.z + PAST * 2, top = max.y + 60, cam = new THREE.OrthographicCamera(-wide / 2, wide / 2, deep / 2, -deep / 2, 0, top - min.y + 20);
  cam.up.set(0, 0, -1); cam.position.set(west + wide / 2, top, south - deep / 2); cam.lookAt(cam.position.x, 0, cam.position.z); cam.layers.set(ALONE);
  const w = Math.round(wide * DOTS), h = Math.round(deep * DOTS), target = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); target.depthTexture = new THREE.DepthTexture(w, h, THREE.UnsignedIntType);
  // the lamps have to be in it as well: with another number of them every shader would be built again
  const shown: THREE.Object3D[] = [], show = (o: THREE.Object3D) => { if (o.layers.isEnabled(0) && !o.layers.isEnabled(ALONE)) { o.layers.enable(ALONE); shown.push(o); } }; scene.traverse((o) => { if (o instanceof THREE.Light) show(o); }); ground.traverse(show);
  const was = r.getRenderTarget(), sky = scene.background; scene.background = null; setView(cam); r.setRenderTarget(target); r.clear();
  try { r.render(scene, cam); } finally { scene.background = sky; r.setRenderTarget(was); for (const o of shown) o.layers.disable(ALONE); } return { target, west, south, wide, deep };
}
