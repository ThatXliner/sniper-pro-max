/**
 * Core physics: one small set of rules for the ground, a slide and the air, so the moves come out of how they meet instead of a rule each.
 * - Friction only on contact: the ground rubs speed off hard, a slide a little, the air not at all.
 * - Accelerating only adds speed along the way you're holding until you're going that fast that way. In the air that's a small amount, so a strafe key held while you turn bends your path and adds to it.
 * - Your own legs, the air and slopes never take you past `top`. Moves (a slide's start, a dive, a jump off a wall, a double jump, a rope) can.
 * It's a trial against the current rules: Player uses it when `physics` is "core". `bun tools/core.ts` measures it.
 */
import type * as THREE from "three";

/** How hard the ground slows you, per second, and the speed under which it stops you as fast as from this. */
export const RUB = 7, STOP = 2.5;
/** How fast you get up to speed on the ground, as multiples of that speed per second. */
export const ACCEL = 12;
/** What a slide loses each second on the flat, in m/s. */
export const SLIDE_RUB = 6;
/** In the air or a slide: push toward the held direction at AIR m/s² while going slower than AIR_CAP that way. */
export const AIR = 26, AIR_CAP = 0.9;

/** Slows a horizontal velocity by friction `rub`, never past zero. */
export function rub(vel: THREE.Vector3, rate: number, dt: number) {
  const s = Math.hypot(vel.x, vel.z); if (s < 1e-4) return;
  const k = Math.max(0, s - Math.max(s, STOP) * rate * dt) / s; vel.x *= k; vel.z *= k;
}
/** Takes speed off in a straight line, `drop` m/s each second. */
export function drag(vel: THREE.Vector3, drop: number, dt: number) {
  const s = Math.hypot(vel.x, vel.z); if (s < 1e-4) return;
  const k = Math.max(0, s - drop * dt) / s; vel.x *= k; vel.z *= k;
}
/** Adds up to `accel * dt` along `wish` (a unit vector or zero), but only while speed along it is under `cap`. Never takes speed over `top` that wasn't already there. */
export function accelerate(vel: THREE.Vector3, wish: THREE.Vector3, cap: number, accel: number, top: number, dt: number) {
  if (wish.lengthSq() === 0) return;
  const was = Math.hypot(vel.x, vel.z), add = cap - (vel.x * wish.x + vel.z * wish.z); if (add <= 0) return;
  const a = Math.min(add, accel * dt); vel.x += wish.x * a; vel.z += wish.z * a;
  const s = Math.hypot(vel.x, vel.z), most = Math.max(was, top); if (s > most) { vel.x *= most / s; vel.z *= most / s; }
}
