import * as THREE from "three";

/** What a close-up is of: the middle of it, how tall a picture it needs in metres, and the way it faces. */
export interface Subject { at: THREE.Vector3; tall: number; yaw: number; /** how far the camera looks down on it, in radians. Below 0 it looks up */ down: number }
/** Where the camera goes for one. */
export interface Vantage { eye: THREE.Vector3; look: THREE.Quaternion }
/** Up and down degrees of a close-up's picture: long enough that a face isn't pulled about. */
export const CLOSE_FOV = 36;
/** Seconds the camera takes to get there and back. */
const THERE = 0.9, BACK = 0.5;
/** Seconds after it's there before a key moves you on, so one you were pressing anyway doesn't. */
const HOLDS = 0.35;
/** The ways round it that are tried, in radians from straight in front, soonest first. */
const ROUND = [0.35, -0.35, 0.7, -0.7, 0.05, 1.1, -1.1, 1.6, -1.6, 2.2, -2.2, 3.1];

/** Somewhere to look at it from, with it left of the middle so there's room for words beside it. Null when something's in the way whichever way round. @param clear nothing between these two */
export function vantage(s: Subject, clear: (from: THREE.Vector3, to: THREE.Vector3) => boolean): Vantage | null {
  const far = s.tall / 2 / Math.tan(THREE.MathUtils.degToRad(CLOSE_FOV / 2));
  for (const a of ROUND) {
    const yaw = s.yaw + a, back = new THREE.Vector3(-Math.sin(yaw) * Math.cos(s.down), Math.sin(s.down), -Math.cos(yaw) * Math.cos(s.down)), eye = s.at.clone().addScaledVector(back, far), side = new THREE.Vector3(-back.z, 0, back.x).normalize().multiplyScalar(-s.tall * 0.4);
    const look = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(eye, s.at, new THREE.Vector3(0, 1, 0))); eye.add(side); if (clear(s.at, eye)) return { eye, look };
  }
  return null;
}

const ease = (k: number) => k * k * (3 - 2 * k);
/** The world stopped, and the camera gone from your eyes to something and back. */
export class Closeup {
  private t = 0; private left = -1; private from = new THREE.Vector3(); private facing = new THREE.Quaternion(); private fov: number;
  /** @param calm goes there in a cut, for somebody who'd rather nothing swooped */
  constructor(cam: THREE.PerspectiveCamera, readonly to: Vantage, private calm = false) { this.from.copy(cam.position); this.facing.copy(cam.quaternion); this.fov = cam.fov; }
  /** It's there, and not on its way back. */
  get there() { return this.left < 0 && (this.calm || this.t >= THERE); }
  /** You've had enough. Nothing until it has got there. */
  leave() { if (this.left < 0 && this.t >= THERE + HOLDS) this.left = 0; }
  /** Moves the camera. True once it's back in your eyes. */
  tick(dt: number, cam: THREE.PerspectiveCamera) {
    this.t += dt; if (this.left >= 0) this.left += dt; const k = this.calm ? +(this.left < 0) : ease(this.left < 0 ? Math.min(1, this.t / THERE) : Math.max(0, 1 - this.left / BACK));
    cam.position.lerpVectors(this.from, this.to.eye, k); cam.quaternion.slerpQuaternions(this.facing, this.to.look, k); cam.fov = THREE.MathUtils.lerp(this.fov, CLOSE_FOV, k); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    return this.left >= (this.calm ? 0 : BACK);
  }
}
