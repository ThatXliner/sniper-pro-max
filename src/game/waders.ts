import * as THREE from "three";
import { wake } from "./stirs";
import type { Water } from "./water";

/** How far up somebody the water may come and they're still wading, and how far under their feet a wet floor may lie. */
const WAIST = 1.2, SOLE = 0.03;
/** Metres between two splashes of somebody running, and how fast you have to come down, in metres a second, to make a big one. */
const PACE = 0.85, FALL = 2.5;

/** Everybody who's in the water. Whoever is quiet enough to leave the grass alone leaves the water alone too, so nothing gives away somebody who's being careful. */
export class Waders {
  private was = new Map<number, { x: number; z: number; far: number; wet: boolean }>();
  /** @param splash somebody went in or took a step, `hard` from 0 to about 1.5, `wide` when they fell in */
  constructor(private water: Water, private splash: (who: number, at: THREE.Vector3, hard: number, fell: boolean) => void) {}
  clear() { this.was.clear(); }
  follow(who: number, pos: THREE.Vector3, vel: THREE.Vector3, alive = true) {
    const y = alive ? this.water.level(pos.x, pos.z, pos.y - SOLE, pos.y + WAIST) : null, was = this.was.get(who);
    if (y === null) { if (was) { was.wet = false; was.far = PACE; was.x = pos.x; was.z = pos.z; } else this.was.set(who, { x: pos.x, z: pos.z, far: PACE, wet: false }); return; }
    const deep = Math.min(1, Math.max(0, y - pos.y) / 0.7), at = new THREE.Vector3(pos.x, y, pos.z); if (!was) { this.was.set(who, { x: pos.x, z: pos.z, far: 0, wet: true }); return; }
    const gone = Math.hypot(pos.x - was.x, pos.z - was.z), fresh = !was.wet; was.x = pos.x; was.z = pos.z; was.wet = true;
    // a new life, or a blink
    if (gone > 3) { was.far = 0; return; }
    if (fresh && vel.y < -FALL) { was.far = 0; this.splash(who, at, (0.4 + 0.8 * deep) * Math.min(1.3, -vel.y / 7), true); return; }
    was.far += gone; const w = wake(Math.hypot(vel.x, vel.z)); if (was.far < PACE) return; was.far = 0; if (w > 0.05) this.splash(who, at, (0.14 + 0.3 * deep) * (0.4 + 0.6 * w), false);
  }
}
