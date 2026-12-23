import * as THREE from "three";
import type { Collision } from "../engine/world";

const HEFT = 16;
/** Moves a thrown thing one short step, bouncing off whatever it meets, by the same rules as the grenades in gadgets.ts. Returns what it hit. */
function step(world: Collision, pos: THREE.Vector3, vel: THREE.Vector3, dt: number) {
  vel.y -= HEFT * dt; const L = vel.length() * dt; if (L < 1e-5) return null;
  const h = world.cast(pos, vel.clone().normalize(), L + 0.04); if (!h) { pos.addScaledVector(vel, dt); return null; }
  const into = -vel.dot(h.normal); pos.copy(h.point).addScaledVector(h.normal, 0.05); vel.addScaledVector(h.normal, 1.35 * into).multiplyScalar(0.55); if (h.normal.y > 0.6 && vel.lengthSq() < 0.5) vel.set(0, 0, 0); return h;
}
/** The same thing for one frame. Returns the first floor it touched. */
export function fly(world: Collision, pos: THREE.Vector3, vel: THREE.Vector3, dt: number) {
  const n = Math.max(1, Math.ceil(dt * 90)); let floor: THREE.Vector3 | null = null;
  for (let i = 0; i < n; i++) { const h = step(world, pos, vel, dt / n); if (h && h.normal.y > 0.6) floor ??= pos.clone(); } return floor;
}
/** How to throw from `a` so it comes down on `b`, or null when a wall or roof is in the way. */
export function aimLob(world: Collision, a: THREE.Vector3, b: THREE.Vector3): THREE.Vector3 | null {
  const flat = Math.hypot(b.x - a.x, b.z - a.z);
  for (const t of [0.7 + flat * 0.03, 1.1 + flat * 0.035, 1.5 + flat * 0.04]) {
    const v = new THREE.Vector3((b.x - a.x) / t, (b.y - a.y) / t + (HEFT * t) / 2, (b.z - a.z) / t); if (v.length() > 27) continue;
    let from = a.clone(), open = true;
    for (let i = 1; i <= 10 && open; i++) { const s = (t * i * 0.97) / 10, to = new THREE.Vector3(a.x + v.x * s, a.y + v.y * s - (HEFT * s * s) / 2, a.z + v.z * s); open = world.clear(from, to); from = to; }
    if (open) return v;
  }
  return null;
}
