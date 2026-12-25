import * as THREE from "three";
import { zeroLift, type Flight } from "./config";
import type { Actor } from "./actor";
import type { Collision } from "../engine/world";
import { glide } from "./bullets";

/** The step the flight is walked in, in seconds. */
const LOOK = 1 / 60, ROUNDS = 4;

/** How high a ball sent at `angle` above level from `eye` is when it has gone `run` metres across, and how long that took. It flies the arc a real one does, and ignores walls. */
function across(eye: THREE.Vector3, angle: number, run: number, r: Flight) {
  const v = new THREE.Vector3(Math.cos(angle), Math.sin(angle), 0).multiplyScalar(r.velocity), d = new THREE.Vector3(); let x = 0, y = eye.y, t = 0;
  for (let i = 0; i < 4000; i++) {
    const reach = glide(v, d, r.drop, LOOK) * LOOK, dx = d.x * reach;
    if (x + dx >= run) { const k = dx > 0 ? (run - x) / dx : 0; return { y: y + d.y * reach * k, t: t + LOOK * k }; }
    x += dx; y += d.y * reach; t += LOOK;
  }
  return null;
}

/** How far above level a ball must leave `eye` to pass through `at`, and its flight time. Null if it never gets there. */
function elevation(eye: THREE.Vector3, at: THREE.Vector3, r: Flight) {
  const run = Math.hypot(at.x - eye.x, at.z - eye.z); if (run < 0.5) return null;
  let angle = Math.atan2(at.y - eye.y, run);
  for (let i = 0; i < 8; i++) { const hit = across(eye, angle, run, r); if (!hit) return null; const miss = at.y - hit.y; if (Math.abs(miss) < 2e-3) return { angle, t: hit.t }; angle += miss / run; }
  const hit = across(eye, angle, run, r); return hit && { angle, t: hit.t };
}

/**
 * The way to point your sights so a ball sent as a real shot is (zero lift and all, wander aside) goes through `head`, which is moving at `vel`: a few rounds of aiming where the head will be once the ball gets there.
 * Null when it can't reach.
 */
export function aimFor(eye: THREE.Vector3, head: THREE.Vector3, vel: THREE.Vector3, r: Flight): { dir: THREE.Vector3; at: THREE.Vector3; time: number } | null {
  const at = head.clone(); let hit = elevation(eye, at, r);
  for (let i = 0; i < ROUNDS && hit; i++) { at.set(head.x + vel.x * hit.t, head.y, head.z + vel.z * hit.t); hit = elevation(eye, at, r); }
  if (!hit) return null;
  const run = Math.hypot(at.x - eye.x, at.z - eye.z), up = hit.angle - Math.atan(zeroLift(r));
  return { dir: new THREE.Vector3((at.x - eye.x) / run * Math.cos(up), Math.sin(up), (at.z - eye.z) / run * Math.cos(up)), at, time: hit.t };
}

/** Where in the world, on the line from your eye, the crosshair goes to hit each enemy's head: for the ones in front of you, on screen, in range and in plain sight. */
export function aimMarks(world: Collision, cam: THREE.PerspectiveCamera, eye: THREE.Vector3, foes: readonly Actor[], team: number, r: Flight, reach: number): THREE.Vector3[] {
  const out: THREE.Vector3[] = [], fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), head = new THREE.Vector3(), to = new THREE.Vector3(), wide = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * Math.max(1, cam.aspect) * 1.1;
  for (const b of foes) {
    if (!b.alive || b.team === team) continue;
    b.head(head); to.subVectors(head, eye); const L = to.length(), front = to.dot(fwd);
    // in front, inside the width of the picture, in range, and not behind anything
    if (L > reach || front < 1 || Math.sqrt(Math.max(0, L * L - front * front)) > front * wide || !world.clear(eye, head)) continue;
    const sol = aimFor(eye, head, b.vel, r); if (sol) out.push(cam.position.clone().addScaledVector(sol.dir, L));
  }
  return out;
}
