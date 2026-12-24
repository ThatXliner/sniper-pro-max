import * as THREE from "three";
import type { Collision } from "../engine/world";

/** Seconds the smoke of one black powder shot hangs about, and how far from the muzzle it stops. */
export const HANG = 4.6;
const OUT = 2.2, WIDE = 2.4;
interface Bank { from: THREE.Vector3; dir: THREE.Vector3; reach: number; t: number }

/** The white wall a musket leaves in front of it. It's drawn by the same shader as a smoke grenade and is nothing more than a picture: bots see through it and it earns no awards. */
export class Powder {
  private banks: (Bank | null)[]; private next = 0;
  constructor(private world: Collision, private slots: THREE.Vector4[], /** how solid each is, from 1 to 0 */ private thick: Float32Array, private first: number) { this.banks = slots.map(() => null); this.clear(); }
  clear() { this.banks.fill(null); this.slots.forEach((s, i) => { s.w = 0; this.thick[this.first + i] = 1; }); }
  puff(from: THREE.Vector3, dir: THREE.Vector3) { const wall = this.world.cast(from, dir, OUT + 0.6); this.banks[this.next] = { from: from.clone(), dir: dir.clone(), reach: Math.max(0.2, Math.min(OUT, (wall?.distance ?? 9) - 0.6)), t: 0 }; this.next = (this.next + 1) % this.slots.length; }
  update(dt: number) {
    this.banks.forEach((b, i) => {
      if (!b) return; b.t += dt; const s = this.slots[i]!; if (b.t >= HANG) { this.banks[i] = null; s.w = 0; return; }
      // out of the barrel in a rush, then it only drifts
      const rush = 1 - Math.exp(-7 * b.t), slow = b.t / HANG; s.set(b.from.x + b.dir.x * b.reach * rush + slow * 0.5, b.from.y + b.dir.y * b.reach * rush + slow * 0.45, b.from.z + b.dir.z * b.reach * rush, 0.25 + (WIDE - 0.25) * rush + slow * 0.5);
      // thin for a moment, long enough to see a ramrod go
      this.thick[this.first + i] = 0.35 + 0.65 * THREE.MathUtils.smoothstep(b.t, 0.05, 0.24) - THREE.MathUtils.smoothstep(b.t, HANG * 0.4, HANG);
    });
  }
  /** Whether you'd lose sight of `b` from `a`. Only the marks on your own screen ask. */
  hides(a: THREE.Vector3, b: THREE.Vector3) { const line = new THREE.Line3(a, b), p = new THREE.Vector3(); return this.banks.some((k, i) => { const s = this.slots[i]!; return !!k && this.thick[this.first + i]! > 0.35 && line.closestPointToPoint(p.set(s.x, s.y, s.z), true, new THREE.Vector3()).distanceTo(p) < s.w * 0.8; }); }
}
