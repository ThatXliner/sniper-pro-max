import * as THREE from "three";
import { bracing } from "./recoil";

/** The two legs of a bipod, by name, in the first-person gun and in what other people hold. Each turns about its knuckle on the clamp. */
export const LEGS = ["bipod_legL", "bipod_legR"] as const;
/** Seconds for the legs to swing all the way down, or back up. */
const SWING = 0.3;
/** Which way a folded leg points from its knuckle: forward along the barrel, tucked in close under it. */
const TUCK = new THREE.Vector3(0.05, -0.035, -1).normalize();
const STANDING = new THREE.Quaternion(), q = new THREE.Quaternion(), d = new THREE.Vector3(), box = new THREE.Box3();

/** Works out how a leg, modelled standing, folds up along the barrel, and folds it. Kept as numbers, so it survives a clone. */
export function hinge(leg: THREE.Object3D) {
  const at = leg.position.clone(); leg.position.set(0, 0, 0); leg.quaternion.identity(); leg.updateMatrixWorld(true);
  box.setFromObject(leg).getCenter(d).normalize(); leg.position.copy(at);
  leg.userData.fold = q.setFromUnitVectors(d, d.x < 0 ? TUCK.clone().setX(-TUCK.x) : TUCK).toArray(); standLegs([leg], 0);
}
/** Sets legs `k` of the way from folded (0) to standing (1), easing in and out. */
export function standLegs(legs: readonly THREE.Object3D[], k: number) {
  const e = k * k * (3 - 2 * k);
  for (const o of legs) o.quaternion.slerpQuaternions(q.fromArray(o.userData.fold as number[]), STANDING, e);
}
/** Moves how far down the legs are, `k`, toward braced or not over `dt` seconds. */
export const lowerLegs = (k: number, braced: boolean, dt: number) => THREE.MathUtils.clamp(k + (braced ? dt : -dt) / SWING, 0, 1);
/** What someone else's gun with a bipod is drawn as: itself with its legs folded, itself with them standing, and while they swing, itself without them and the two legs on their own. Only one of those shows at a time, so a gun at rest is drawn no more times than one without legs that move. */
export const SHAPES = { up: "legs_up", down: "legs_down", moving: "legs_moving" } as const;
export type Shapes = Record<keyof typeof SHAPES, THREE.Object3D> & { legs: THREE.Object3D[] };
/** Finds the shapes in what somebody holds, if its bipod has any. */
export function shapesIn(root: THREE.Object3D): Shapes | null {
  const [up, down, moving] = [SHAPES.up, SHAPES.down, SHAPES.moving].map((n) => root.getObjectByName(n)), legs = LEGS.map((n) => root.getObjectByName(n)).filter((o) => !!o);
  return up && down && moving && legs.length ? { up, down, moving, legs } : null;
}
/** Shows the legs `k` of the way down. */
export function showLegs(s: Shapes, k: number) {
  const moving = k > 0 && k < 1; s.up.visible = k <= 0; s.down.visible = k >= 1; s.moving.visible = moving;
  for (const o of s.legs) o.visible = moving; if (moving) standLegs(s.legs, k);
}
/** Whether a body played back had its bipod down, as near as its record says: the ledge in front of it wasn't written down, so only a crouch counts. On a gun without one it shows nothing. */
export const bracedIn = (vel: THREE.Vector3, low: boolean, air: number, slide = 0) => bracing({ bipod: true }, { airborne: air > 0.5, sliding: slide > 0.5, speed: Math.hypot(vel.x, vel.z) }, low, () => false);
