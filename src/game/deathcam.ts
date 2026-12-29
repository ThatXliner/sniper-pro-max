import * as THREE from "three";

/** Seconds you fall before the camera finds whoever did it, and seconds it takes to get there. */
export const FALL = 0.55, FIND = 0.75;
/** How much of the screen's height the killer's body takes once it has found them. */
const FILL = 0.2, BODY = 1.8;
/** The narrowest it zooms, as half the view's tangent: about a 5° view, for a sniper across the map. */
const NARROWEST = Math.tan(THREE.MathUtils.degToRad(2.5));
/** How far below the middle of the screen the killer sits, as a share of half its height, so the name above them stays clear of them. */
const BELOW = 0.18;

/** How far the camera has gone from your fall to the killer, 0 to 1, eased. */
export function found(since: number) { const k = THREE.MathUtils.clamp((since - FALL) / FIND, 0, 1); return k * k * (3 - 2 * k); }

/** Where to look from `eye` to frame whoever is at `chest`, and half the tangent of the view that makes them `FILL` of the screen, never wider than `widest`. */
export function frame(eye: THREE.Vector3, chest: THREE.Vector3, widest: number) {
  const dx = chest.x - eye.x, dy = chest.y - eye.y, dz = chest.z - eye.z, flat = Math.hypot(dx, dz), far = Math.max(0.5, Math.hypot(flat, dy)), tan = THREE.MathUtils.clamp(BODY / (2 * FILL * far), NARROWEST, widest);
  return { yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, flat) + Math.atan(tan * BELOW), tan };
}
