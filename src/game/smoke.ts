import * as THREE from "three";
import type { Collision } from "../engine/world";
import { MIN_SOLID, NEAR, SOLID } from "../engine/pipeline";
import { NADES } from "./config";

export const LIFE = 16;
const SQUASH = 0.8;
interface Cloud { at: THREE.Vector3; t: number; slot: number }

/** Smoke clouds as balls in a fixed set of slots, which the renderer draws and the bots can't see through. */
export class Smoke {
  clouds: Cloud[] = []; private slot = 0;
  constructor(private world: Collision, readonly slots: THREE.Vector4[]) { slots.forEach((s) => (s.w = 0)); }
  /** Opens a cloud where a can burst. `age` lets someone who joins late see one that's already up. Returns its middle. */
  add(at: THREE.Vector3, age = 0) {
    const c = at.clone(); if (!age) c.y += this.world.cast(at.clone().add(new THREE.Vector3(0, 0.1, 0)), new THREE.Vector3(0, -1, 0), 2.4) ? 1.9 : 0;
    this.clouds.push({ at: c, t: age, slot: this.slot }); this.slot = (this.slot + 1) % this.slots.length; return c;
  }
  update(dt: number) {
    this.clouds = this.clouds.filter((c) => { c.t += dt; const g = 1 - Math.exp(-c.t * 3.2), out = THREE.MathUtils.smoothstep(c.t, LIFE - 3, LIFE); this.slots[c.slot]!.set(c.at.x, c.at.y + c.t * 0.03, c.at.z, NADES.smoke.radius * g * (1 - out)); if (c.t < LIFE) return true; this.slots[c.slot]!.w = 0; return false; });
  }
  /** True when a cloud sits on the line between two points. */
  blocks(a: THREE.Vector3, b: THREE.Vector3) {
    if (a.distanceTo(b) < NEAR) return false;
    return this.clouds.some((c) => {
      const s = this.slots[c.slot]!; if (s.w < MIN_SOLID) return false;
      // squash space so the cloud is a ball, then ask how close the line comes to its middle
      const f = new THREE.Vector3(1, 1 / SQUASH, 1), q = new THREE.Vector3(s.x, s.y, s.z).multiply(f), a2 = a.clone().multiply(f), v = b.clone().multiply(f).sub(a2), t = THREE.MathUtils.clamp(q.clone().sub(a2).dot(v) / v.lengthSq(), 0, 1);
      return a2.addScaledVector(v, t).distanceTo(q) < s.w * SOLID;
    });
  }
}
