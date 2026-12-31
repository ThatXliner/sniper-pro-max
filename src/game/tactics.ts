import * as THREE from "three";
import type { Collision } from "../engine/world";
import type { Haunt } from "./haunts";

/** Where one side last had its eyes or ears on somebody, and which way they were going. */
export interface Sight { at: THREE.Vector3; going: THREE.Vector3; t: number; seen?: boolean }
const tall = (p: THREE.Vector3, y: number) => new THREE.Vector3(p.x, p.y + y, p.z), EYE = 1.62;

/** How far out of cover to lean so somebody at `foe` sees a shoulder and no more. Null when there's no such place. */
export function shoulder(world: Collision, foe: THREE.Vector3, cover: THREE.Vector3, peek: THREE.Vector3): THREE.Vector3 | null {
  const eye = tall(foe, EYE), out = new THREE.Vector3().subVectors(peek, cover).setY(0).normalize(); if (world.clear(eye, tall(cover, 1.35))) return null;
  for (let d = 0, L = cover.distanceTo(peek); d <= L; d += 0.1) { const p = cover.clone().lerp(peek, d / L); if (world.clear(eye, tall(p, 1.35))) return null; if (world.clear(eye, tall(p, 1.35).addScaledVector(out, 0.24))) return p; } return null;
}
/** The first place on the way that somebody has been getting kills down, while there's still cover to throw from. */
export function crossing(world: Collision, from: THREE.Vector3, path: THREE.Vector3[], h: Pick<Haunt, "at" | "watch">, reach: number): THREE.Vector3 | null {
  const eye = tall(h.at, EYE); if (world.clear(eye, tall(from, 1.2))) return null; let a = from, gone = 0;
  for (const b of path) {
    const L = a.distanceTo(b), n = Math.ceil(L / 1.5);
    for (let i = 1; i <= n; i++) { const p = a.clone().lerp(b, i / n), dx = p.x - h.at.x, dz = p.z - h.at.z, d = Math.hypot(dx, dz); if (d > 8 && d < 60 * reach && (dx * h.watch.x + dz * h.watch.z) / d > 0.85 && world.clear(eye, tall(p, 1.2))) return p; if ((gone += L / n) > 20) return null; }
    a = b;
  } return null;
}
