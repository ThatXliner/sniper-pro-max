import * as THREE from "three";
import { loadGun, loadHands, type GunModel } from "./models";
import type { Rifle } from "./config";
import type { Player } from "./player";
import { shared } from "../engine/lighting";

const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const ease = (t: number) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const seg = (t: number, a: number, b: number) => ease((t - a) / (b - a));
/** critically-ish damped spring */
class Spring { x = v(); private d = v(); constructor(private k: number, private c: number) {} push(p: THREE.Vector3) { this.d.add(p); } step(dt: number, to: THREE.Vector3) { const n = Math.ceil(dt / 0.008), h = dt / n; for (let i = 0; i < n; i++) { this.d.addScaledVector(v().subVectors(to, this.x), this.k * h).multiplyScalar(Math.exp(-this.c * h)); this.x.addScaledVector(this.d, h); } return this.x; } }

export type GunAct = { kind: "idle" } | { kind: "bolt"; t: number } | { kind: "reload"; t: number } | { kind: "draw"; t: number };

/** First-person gun and hands: every motion is layered onto one transform, then the hands follow what they hold. */
export class ViewModel {
  readonly root = new THREE.Group();
  readonly cam = new THREE.PerspectiveCamera(58, 1, 0.01, 10);
  gun: GunModel | null = null;
  private holder = new THREE.Group(); private hands: Awaited<ReturnType<typeof loadHands>> | null = null;
  private pos = new Spring(240, 22); private rot = new Spring(210, 17); private lag = new Spring(120, 13);
  private models = new Map<string, Promise<GunModel>>(); private sprint = 0; private slide = 0; private shown = "";
  readonly muzzle = v(); readonly eject = v(); readonly offHand = v();
  constructor() { this.root.add(this.holder); }
  async init() { this.hands = await loadHands(); this.holder.add(this.hands.right, this.hands.left, this.hands.sleeveR, this.hands.sleeveL); }
  async equip(r: Rifle, paint: number) {
    const key = r.model; this.shown = key; let p = this.models.get(key); if (!p) this.models.set(key, (p = loadGun(r.model, paint)));
    const g = await p; if (this.shown !== key) return;
    if (this.gun) this.holder.remove(this.gun.root); this.gun = g; (g.mats.wood ?? g.mats.paint)?.color.set(paint); this.holder.add(g.root);
  }
  kick(k: number, ads: number) { this.pos.push(v((Math.random() - 0.5) * 0.4 * k, 0.35 * k, 3.6 * k * (1 - ads * 0.4))); this.rot.push(v(9 * k * (1 - ads * 0.5), (Math.random() - 0.5) * 3 * k, (Math.random() - 0.5) * 7 * k)); }
  jolt(y: number) { this.pos.push(v(0, y, 0)); }

  /** Title screen: the rifle floats in front of the lens and turns slowly. */
  showcase(cam: THREE.PerspectiveCamera, t: number) {
    const g = this.gun, h = this.hands; if (!g || !h) return;
    for (const o of [h.left, h.right, h.sleeveL, h.sleeveR]) o.visible = false;
    this.root.visible = true; this.root.position.copy(cam.position); this.root.quaternion.copy(cam.quaternion);
    this.cam.aspect = cam.aspect; this.cam.fov = 30; this.cam.updateProjectionMatrix(); shared.uVmProj.value.copy(this.cam.projectionMatrix);
    if (g.bolt) { g.bolt.rotation.z = 0; g.bolt.position.set(0, 0, 0); }
    const a = -1.18 + Math.sin(t * 0.35) * 0.16, mid = (g.at.muzzle.z + 0.36) / 2;
    this.holder.rotation.set(0.1, a, 0, "XYZ"); this.holder.position.set(0.53 * Math.min(1, cam.aspect / 1.78), 0.03 + Math.sin(t * 0.9) * 0.004, -2.5).add(v(0, -0.03, -mid).applyEuler(this.holder.rotation));
  }

  update(dt: number, cam: THREE.PerspectiveCamera, p: Player, r: Rifle, ads: number, act: GunAct, look: { x: number; y: number }, sprinting: boolean, hidden: boolean) {
    const g = this.gun, h = this.hands; if (!g || !h) return;
    for (const o of [h.left, h.right, h.sleeveL, h.sleeveR]) o.visible = true;
    this.root.position.copy(cam.position); this.root.quaternion.copy(cam.quaternion); this.root.visible = !hidden;
    this.cam.aspect = cam.aspect; this.cam.fov = THREE.MathUtils.lerp(58, r.scope === "none" ? 44 : 50, ads); this.cam.updateProjectionMatrix(); shared.uVmProj.value.copy(this.cam.projectionMatrix);
    const k = 1 - Math.exp(-10 * dt); this.sprint += ((sprinting && act.kind === "idle" ? 1 : 0) - this.sprint) * k; this.slide += ((p.move.at === "slide" ? 1 : 0) - this.slide) * k;
    const s = this.sprint * (1 - ads), b = p.bob * 2.35, amp = p.bobAmp * (1 - ads * 0.86), pistol = r.id === "pistol";
    const hip = pistol ? v(0.12, -0.15, -0.4) : v(0.15, -0.205, -0.4), aim = v(-g.at.sight.x, -g.at.sight.y, -g.at.sight.z - (pistol ? 0.3 : 0.075));
    const target = hip.lerp(aim, ease(ads));
    target.add(v(Math.cos(b * 0.5) * 0.011 * amp * (1 + s), -Math.abs(Math.sin(b * 0.5)) * 0.012 * amp * (1 + s * 0.8), 0)).add(v(0.02 * s, -0.045 * s, 0.05 * s)).add(v(-0.035, -0.012, 0.02).multiplyScalar(this.slide * (1 - ads)));
    target.y += p.dip * 0.05 - THREE.MathUtils.clamp(p.vel.y, -18, 14) * 0.00175 * (p.airborne ? 1 : 0) * (1 - ads * 0.7);
    const breath = Math.sin(shared.uTime.value * 1.5) * 0.0016 * (1 - ads); target.y += breath;
    const rot = v(0.035 * (1 - ads) - 0.42 * s + this.slide * 0.06 * (1 - ads), 0.06 * (1 - ads) + 0.56 * s, 0.3 * s + this.slide * 0.42 * (1 - ads) + Math.cos(b * 0.5) * 0.018 * amp);
    let reload = 0;
    if (act.kind === "reload") { reload = seg(act.t, 0, 0.12) * (1 - seg(act.t, 0.86, 1)); target.add(v(-0.03, 0.02 - 0.03 * Math.sin(act.t * 9) * reload, 0.03).multiplyScalar(reload)); rot.add(v(0.22, 0.24, -0.36).multiplyScalar(reload)); }
    if (act.kind === "bolt") { const w = seg(act.t, 0, 0.2) * (1 - seg(act.t, 0.75, 1)); rot.add(v(0.05, 0.1, 0.2).multiplyScalar(w)); target.add(v(-0.035, 0.05, 0.018 * Math.sin(act.t * Math.PI * 2)).multiplyScalar(w)); }
    if (act.kind === "draw") { const w = 1 - seg(act.t, 0, 1); target.y -= 0.26 * w; rot.x -= 0.9 * w; rot.z += 0.4 * w; }
    const lag = this.lag.step(dt, v(THREE.MathUtils.clamp(-look.y * 0.0022, -0.07, 0.07), THREE.MathUtils.clamp(-look.x * 0.0022, -0.09, 0.09), 0).multiplyScalar(1 - ads * 0.8));
    const kp = this.pos.step(dt, v()), kr = this.rot.step(dt, v());
    this.holder.position.copy(target).add(kp).add(v(lag.y * 0.28, -lag.x * 0.2, 0));
    this.holder.rotation.set(rot.x + kr.x * 0.1 + lag.x, rot.y + kr.y * 0.1 + lag.y, rot.z + kr.z * 0.1 - lag.y * 0.7, "YXZ");

    // moving parts, then hands that follow them
    const barrel = g.at.muzzle.y; let lift = 0, pull = 0, onBolt = 0, magDown = 0, leftOnMag = 0;
    const cyc = (t: number) => { onBolt = seg(t, 0.02, 0.18) * (1 - seg(t, 0.84, 1)); lift = seg(t, 0.17, 0.3) * (1 - seg(t, 0.68, 0.8)); pull = seg(t, 0.28, 0.46) * (1 - seg(t, 0.5, 0.68)); };
    if (r.action === "bolt") { if (act.kind === "bolt") cyc(act.t); if (act.kind === "reload") cyc((act.t - 0.66) / 0.3); } else { pull = act.kind === "bolt" ? Math.sin(Math.min(1, act.t * 2.4) * Math.PI) * 0.7 : act.kind === "reload" ? seg(act.t, 0.72, 0.78) * (1 - seg(act.t, 0.8, 0.83)) : 0; }
    if (act.kind === "reload") { leftOnMag = seg(act.t, 0.08, 0.2) * (1 - seg(act.t, 0.6, 0.7)); magDown = seg(act.t, 0.2, 0.33) * (1 - seg(act.t, 0.4, 0.56)); }
    const travel = pistol ? 0.024 : r.action === "bolt" ? 0.085 : 0.05, ang = r.action === "bolt" ? lift * 1.05 : 0;
    if (g.bolt) { g.bolt.rotation.z = ang; g.bolt.position.set(Math.sin(ang) * barrel, barrel - Math.cos(ang) * barrel, pull * travel); }
    if (g.mag) { const base = (g.mag.userData.base ??= g.mag.position.clone()) as THREE.Vector3; g.mag.position.copy(base).add(v(-0.05 * magDown, -0.22 * magDown, 0.05 * magDown)); g.mag.rotation.x = magDown * 0.5; }
    const knob = g.at.knob.clone(); knob.y -= barrel; knob.applyAxisAngle(v(0, 0, 1), ang); knob.y += barrel; knob.z += pull * travel;
    const grip = pistol ? v(-0.004, -0.012, 0.024) : v(-0.008, -0.03, 0.066);
    h.right.position.copy(grip).lerp(knob.clone().add(v(-0.02, -0.012, 0.052)), r.action === "bolt" ? onBolt : 0); h.right.rotation.set(-0.35 * onBolt, 0.25 * onBolt, -0.5 * onBolt);
    const magHold = g.mag ? g.mag.position.clone().add(v(0, -0.055, 0)) : g.at.fore.clone();
    h.left.position.copy(g.at.fore).lerp(magHold, leftOnMag); h.left.rotation.set(0.25 * leftOnMag, 0, 0.35 * leftOnMag + (pistol ? 0.5 : 0));
    const hook = p.move.at === "hook" ? 1 : 0; if (hook) { h.left.position.lerp(v(-0.24, 0.05, -0.3), 0.8); h.left.rotation.set(1, 0.2, 0.3); }
    const inv = this.holder.quaternion.clone().invert(), arm = (sleeve: THREE.Object3D, hand: THREE.Object3D, wrist: THREE.Vector3, elbow: THREE.Vector3) => { sleeve.position.copy(wrist).applyEuler(hand.rotation as THREE.Euler).add(hand.position); const e = elbow.clone().sub(this.holder.position).applyQuaternion(inv).sub(sleeve.position).normalize(); sleeve.quaternion.setFromUnitVectors(v(0, 0, 1), e); };
    arm(h.sleeveR, h.right, h.wristR, v(0.27, -0.36, 0.16)); arm(h.sleeveL, h.left, h.wristL, v(-0.2, -0.42, 0.02));
    this.root.updateMatrixWorld(true);
    // the gun has its own lens; push its marker points through both so effects line up with the picture
    const out = (o: THREE.Vector3, to: THREE.Vector3, depth: number) => { to.copy(o).applyMatrix4(this.holder.matrix); const s2 = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) / Math.tan(THREE.MathUtils.degToRad(this.cam.fov / 2)); to.set(to.x * s2 * depth, to.y * s2 * depth, to.z * depth).applyMatrix4(cam.matrixWorld); };
    this.holder.updateMatrix(); out(g.at.muzzle, this.muzzle, 1); out(g.at.eject, this.eject, 1); out(h.left.position, this.offHand, 1);
  }
}
