import * as THREE from "three";
import { online, type Mode } from "./config";

/** Metres of open air over the top of a map, and how near its lowest point you may go. */
const ABOVE = 12, BELOW = 0.3;
/** How quickly it gets up to speed and comes to rest, as a rate per second. */
const EASE = 5;
/** Seconds to level out and widen the view after setting off, and the least and most it takes to glide back. */
const SETTLE = 0.7, HOME = { least: 0.4, most: 1.3 };
const smooth = (k: number) => { const x = Math.min(1, Math.max(0, k)); return x * x * (3 - 2 * x); };

/** Who may fly in a match. Against bots, whenever you like. With people only while you're dead, if the host allows it, and never in a ranked match. */
export const flies = (mode: Mode, alive: boolean, allowed = true) => mode !== "ranked" && (!online(mode) || (!alive && allowed));

/** What the hands ask of it: -1 to 1 forward and to the right, and how far the mouse turned it, in radians. */
export interface Stick { ahead: number; side: number; fast: boolean; yaw: number; pitch: number }

/** A camera with nobody holding it. It goes through walls and stays inside the map. Whoever owns the real view puts it on `cam` first, and `over` lays this one on top, so setting off starts from that view and leaving glides back to it. */
export class Freecam {
  on = false; readonly pos = new THREE.Vector3(); readonly vel = new THREE.Vector3(); yaw = 0; pitch = 0;
  private roll = 0; private t = 0; private fov = 60; private view = 60; /** seconds of the way back left, out of */ private left = 0; private back = 1; private box = new THREE.Box3(); private pace = 8;
  /** On its way out counts too: the view isn't yours again until it's home. */
  get busy() { return this.on || this.left > 0; }
  /** Sets off from wherever `cam` is. `view` is the field of view to fly with. */
  begin(cam: THREE.PerspectiveCamera, bounds: THREE.Box3, view: number) {
    const e = new THREE.Euler().setFromQuaternion(cam.quaternion, "YXZ"); this.on = true; this.left = this.t = 0; this.pos.copy(cam.position); this.vel.set(0, 0, 0); this.pitch = e.x; this.yaw = e.y; this.roll = e.z; this.fov = cam.fov; this.view = view;
    this.box.copy(bounds); this.box.min.y += BELOW; this.box.max.y += ABOVE; this.box.expandByPoint(this.pos);
    // a big map would take all day at a small one's pace
    this.pace = THREE.MathUtils.clamp(Math.hypot(bounds.max.x - bounds.min.x, bounds.max.z - bounds.min.z) / 12, 7, 14);
  }
  /** Glides back to the real view, `home`, which takes longer from far away. */
  end(home: THREE.Vector3) { if (!this.on) return; this.on = false; this.left = this.back = THREE.MathUtils.clamp(this.pos.distanceTo(home) / 60, HOME.least, HOME.most); }
  /** Over at once, for when the view cuts anyway. */
  drop() { this.on = false; this.left = 0; }
  step(dt: number, s: Stick) {
    this.t += dt; if (!this.on) { this.left = Math.max(0, this.left - dt); s = { ahead: 0, side: 0, fast: false, yaw: 0, pitch: 0 }; }
    this.yaw += s.yaw; this.pitch = THREE.MathUtils.clamp(this.pitch + s.pitch, -1.54, 1.54);
    const c = Math.cos(this.pitch), to = new THREE.Vector3(-Math.sin(this.yaw) * c, Math.sin(this.pitch), -Math.cos(this.yaw) * c).multiplyScalar(s.ahead).add(new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw)).multiplyScalar(s.side)); if (to.lengthSq() > 1) to.normalize(); to.multiplyScalar(this.pace * (s.fast ? 3 : 1));
    // worked out exactly, so it flies the same at any frame rate
    const k = Math.exp(-EASE * dt), lag = this.vel.clone().sub(to); this.pos.addScaledVector(to, dt).addScaledVector(lag, (1 - k) / EASE); this.vel.copy(to).addScaledVector(lag, k);
    for (const a of ["x", "y", "z"] as const) { const q = THREE.MathUtils.clamp(this.pos[a], this.box.min[a], this.box.max[a]); if (q !== this.pos[a]) { this.pos[a] = q; this.vel[a] = 0; } }
  }
  /** Puts `cam`, which has the real view on it, where this one is. */
  over(cam: THREE.PerspectiveCamera) {
    if (!this.busy) return; const set = smooth(this.t / SETTLE), away = this.on ? 1 : smooth(this.left / this.back), mine = new THREE.Quaternion().setFromEuler(new THREE.Euler(this.pitch, this.yaw, this.roll * (1 - set), "YXZ"));
    cam.position.lerp(this.pos, away); cam.quaternion.slerp(mine, away); cam.fov += (this.fov + (this.view - this.fov) * set - cam.fov) * away; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }
}
