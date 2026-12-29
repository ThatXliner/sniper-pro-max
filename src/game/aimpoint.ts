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

/** How far off the crosshair, in degrees, a head can be and still get the marker. */
export const CONE = 5;

/** Where in the world, on the line from your eye, the crosshair goes to hit the head of the enemy you're looking at: the one nearest the crosshair, within `CONE`, in range and in plain sight: `hidden` says what smoke hides from you. */
export function aimMark(world: Collision, cam: THREE.PerspectiveCamera, eye: THREE.Vector3, foes: readonly Actor[], team: number, r: Flight, reach: number, hidden: (a: THREE.Vector3, b: THREE.Vector3) => boolean = () => false): THREE.Vector3 | null {
  const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion), head = new THREE.Vector3(), to = new THREE.Vector3(), cos = Math.cos(THREE.MathUtils.degToRad(CONE));
  let best: Actor | null = null, near = cos, L = 0;
  for (const b of foes) {
    if (!b.alive || b.team === team) continue;
    b.head(head); to.subVectors(head, eye); const d = to.length(), off = to.dot(fwd) / d;
    if (d > reach || off < near || !world.clear(eye, head, -1, team) || hidden(eye, head)) continue;
    best = b; near = off; L = d;
  }
  if (!best) return null;
  return holdAt(cam, eye, best.head(head), best.vel, r, L);
}

/** Where in the world, on the line from your eye, to put the crosshair so a round from `r` falls onto `head` at `vel`, `L` metres out. Null when it can't reach. */
export function holdAt(cam: THREE.Camera, eye: THREE.Vector3, head: THREE.Vector3, vel: THREE.Vector3, r: Flight, L = eye.distanceTo(head)): THREE.Vector3 | null {
  const sol = aimFor(eye, head, vel, r); return sol && cam.position.clone().addScaledVector(sol.dir, L);
}
