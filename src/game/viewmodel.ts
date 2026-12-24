import * as THREE from "three";
import { AHEAD, LEAN, MOUNT, fit, loadGear, loadGun, loadHands, type GunModel } from "./models";
import { picture, type Fitted, type Knife, type NadeId, type Rifle, type Slot } from "./config";
import type { Player } from "./player";
import { handAt, HALF, lockAt, PAPER, rodAt, stance, steadyAt } from "./drill";
import { COCKED, during, rodded, type Lock } from "./flintlock";
import { POUR, SEAT, SHELLS } from "./reload";
import { shared } from "../engine/lighting";

const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const ease = (t: number) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
const seg = (t: number, a: number, b: number) => ease((t - a) / (b - a));
/** critically-ish damped spring */
class Spring { x = v(); private d = v(); constructor(private k: number, private c: number) {} push(p: THREE.Vector3) { this.d.add(p); } step(dt: number, to: THREE.Vector3) { const n = Math.ceil(dt / 0.008), h = dt / n; for (let i = 0; i < n; i++) { this.d.addScaledVector(v().subVectors(to, this.x), this.k * h).multiplyScalar(Math.exp(-this.c * h)); this.x.addScaledVector(this.d, h); } return this.x; } }

export type GunAct = { kind: "idle" } | { kind: "bolt"; t: number } | { kind: "reload"; t: number; /** a round was still in the chamber */ warm: boolean } | { kind: "draw"; t: number } | { kind: "swing"; t: number; n: number } | { kind: "lunge"; t: number };

/** What the loadout screen can look at. */
export type Bench = Slot | "rifle" | "paint" | "recoil" | "who" | "second" | "knife" | "nade";
/** Where a showcase camera stands: turned by yaw and pitch, `dist` metres off, with the gun `x`,`y` metres from the middle of the picture. */
interface View { yaw: number; pitch: number; dist: number; x: number; y: number; at: THREE.Vector3 }

/** First-person gun and hands: every motion is layered onto one transform, then the hands follow what they hold. */
export class ViewModel {
  readonly root = new THREE.Group();
  readonly cam = new THREE.PerspectiveCamera(58, 1, 0.01, 10);
  gun: GunModel | null = null;
  private holder = new THREE.Group(); private hands: Awaited<ReturnType<typeof loadHands>> | null = null;
  private pos = new Spring(240, 22); private rot = new Spring(210, 17); private lag = new Spring(120, 13);
  private models = new Map<string, Promise<GunModel>>(); private sprint = 0; private slide = 0; private shown = ""; /** where the gun ends behind your hand, and how much height it wants on the loadout screen */ private rear = 0.36; private tall = 0.46;
  private blade: THREE.Object3D | null = null; private pinned: { kind: NadeId; mesh: THREE.Object3D } | null = null; private raise = 0; private tossed = 9; private lastVel = v(); private beam = new THREE.Mesh(new THREE.CylinderGeometry(0.0009, 0.0009, 1, 6).rotateX(Math.PI / 2).translate(0, 0, -0.5), new THREE.MeshBasicMaterial({ color: 0xff2a3a, transparent: true, opacity: 0.35, depthWrite: false }));
  readonly muzzle = v(); /** where a flintlock's priming goes off */ readonly pan = v(); readonly eject = v(); readonly offHand = v(); readonly laser = v();
  constructor() { this.root.add(this.holder); this.beam.frustumCulled = false; }
  async init() { this.hands = await loadHands(); this.holder.add(this.hands.right, this.hands.left, this.hands.sleeveR, this.hands.sleeveL); }
  /** Your character's jacket, as far as you can see it. */
  wear(cloth: number) { this.hands?.sleeveR.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; m?.color?.set(cloth).multiplyScalar(0.7); }); }
  /** Swap to a knife. The gun stays loaded underneath. */
  async wield(k: Knife) {
    this.shown = k.id; const g = await loadGear(); if (this.shown !== k.id || !this.hands) return;
    this.blade?.removeFromParent(); this.blade = g.take(k.id); const low = k.id === "karambit"; this.blade.position.set(0.003, low ? -0.01 : -0.018, -0.013); this.blade.rotation.x = low ? 0.95 : -0.7; this.hands.right.add(this.blade); if (this.gun) this.gun.root.visible = false;
  }
  /** What's in the left hand with its pin out, or null. */
  async pin(kind: NadeId | null) {
    if ((this.pinned?.kind ?? null) === kind) return; if (!kind) { this.pinned?.mesh.removeFromParent(); this.pinned = null; this.tossed = 0; return; }
    const g = await loadGear(); if (!this.hands) return; this.pinned?.mesh.removeFromParent(); const mesh = g.nade(kind); mesh.position.set(0.004, kind === "smoke" || kind === "stun" ? 0.008 : -0.008, -0.01); this.hands.left.add(mesh); this.pinned = { kind, mesh };
  }
  /** Fetches a gun you may want soon, so it's there the moment you reach for it. */
  ready(r: Rifle, paint: number) { let p = this.models.get(r.model); if (!p) this.models.set(r.model, (p = loadGun(r.model, paint))); return p; }
  async equip(r: Rifle, paint: number, parts: Fitted = {}) {
    const key = r.model; this.shown = key; const g = await this.ready(r, paint); if (this.shown !== key) return;
    if (this.gun) this.holder.remove(this.gun.root); await fit(g, key, parts); if (this.shown !== key) return;
    this.blade?.removeFromParent(); this.blade = null; this.gun = g; [this.rear, this.tall] = r.handgun ? [0.07, 0.24] : [0.36, 0.46]; g.root.visible = true; (g.mats.wood ?? g.mats.nickel ?? g.mats.paint)?.color.set(paint); this.holder.add(g.root); if (g.laser) { this.beam.position.copy(g.laser); g.root.add(this.beam); } else this.beam.removeFromParent();
  }
  kick(k: number, ads: number) { this.cocked = 0; this.pos.push(v((Math.random() - 0.5) * 0.4 * k, 0.35 * k, 3.6 * k * (1 - ads * 0.4))); this.rot.push(v(9 * k * (1 - ads * 0.5), (Math.random() - 0.5) * 3 * k, (Math.random() - 0.5) * 7 * k)); }
  jolt(y: number) { this.pos.push(v(0, y, 0)); }

  private held: THREE.Object3D | null = null; private heldId: string | null = null; private view: View | null = null; private lastBench: Bench | null = null;
  /** Turned and zoomed by hand on the loadout screen. */
  readonly spin = { x: 0, y: 0, zoom: 1 };
  /** Shows a knife or grenade on its own in place of the rifle. */
  async prop(id: string | null) {
    this.heldId = id; const g = id ? await loadGear() : null; if (this.heldId !== id) return;
    this.held?.removeFromParent(); this.held = null; if (!id || !g) return;
    const o = g.take(id), box = new THREE.Box3().setFromObject(o); o.position.sub(box.getCenter(v())); this.held = new THREE.Group().add(o); this.held.userData.size = box.getSize(v()).length(); this.holder.add(this.held);
  }
  /** Middle of each place a part goes, in gun space. */
  spots(): Record<Slot, THREE.Vector3> | null {
    const g = this.gun, m = MOUNT[this.shown]; if (!g || !m) return null;
    const mag = g.mag?.userData.base ?? g.mag?.position, well = this.shown === "bolt_action_rifle_7_62" ? v(0, -0.02, -0.1) : v(0, -0.05, 0).add(mag ?? v());
    return { optic: v(0, m.rail[0] + 0.045, m.rail[1]), side: v(0.055, m.rail[0] + 0.055, m.rail[1] - AHEAD - 0.02), muzzle: g.at.muzzle.clone().add(v(0, 0, 0.06)), under: v(0, m.under[0] + 0.004, m.under[1]), mag: well };
  }
  /** Where a point on the gun lands on the screen, 0 to 1 from the top left. */
  onScreen(p: THREE.Vector3) { const q = p.clone().applyMatrix4(this.holder.matrix).applyMatrix4(this.cam.projectionMatrix); return { x: q.x * 0.5 + 0.5, y: 0.5 - q.y * 0.5 }; }
  /** The part of the screen the loadout page leaves for the gun: its middle, from -1 to 1 each way, and its share of the width and height. */
  readonly frame = { x: 0, y: 0, w: 1, h: 1 };
  private look(at: Bench, aspect: number): View {
    const g = this.gun!, end = (g.flint?.tip ?? g.at.muzzle).z, mid = (end + this.rear) / 2, long = this.rear - end, half = Math.tan(THREE.MathUtils.degToRad(15)), f = at === "recoil" ? { x: 0, y: 0, w: 1, h: 1 } : this.frame;
    // far enough back for something this wide and tall to fit
    const fit = (w: number, h: number) => Math.max(w / (2 * half * aspect * f.w), h / (2 * half * f.h)), view = (yaw: number, pitch: number, dist: number, at = v(), drop = 0): View => ({ yaw, pitch, dist, x: f.x * half * aspect * dist, y: f.y * half * dist + drop, at });
    if (at === "knife") return view(1.4, 0.12, fit(0.42, 0.24)); if (at === "nade") return view(0.5, 0.25, fit(0.2, 0.17));
    if (at === "recoil") return view(-1.5, 0.06, Math.max(3, long * 2.7), v(0, 0.03, mid), -0.52);
    if (at === "rifle" || at === "paint" || at === "who" || at === "second") return view(-1.42, 0.12, fit(long * 1.06, this.tall), v(0, 0, mid));
    const p = this.spots()?.[at] ?? v(), [yaw, pitch, wide] = { optic: [-0.95, 0.24, 0.62], side: [-0.85, 0.3, 0.5], muzzle: [-1.95, 0.12, 0.5], under: [-1.2, -0.12, 0.62], mag: [-1.15, 0.02, 0.6] }[at] as [number, number, number];
    return view(yaw, pitch, fit(wide, 0.3), p);
  }
  /** The loadout screen: the gun hangs in front of the lens, and the view glides to whatever is being changed. */
  showcase(cam: THREE.PerspectiveCamera, t: number, dt: number, bench: Bench | null) {
    const g = this.gun, h = this.hands; if (!g || !h) return;
    for (const o of [h.left, h.right, h.sleeveL, h.sleeveR]) o.visible = false; this.beam.scale.z = 0.001;
    this.root.visible = !!bench && bench !== "who"; if (!bench || bench === "who") { this.view = null; return; } this.root.position.copy(cam.position); this.root.quaternion.copy(cam.quaternion);
    this.cam.aspect = cam.aspect; this.cam.fov = 30; this.cam.near = 0.05; this.cam.updateProjectionMatrix(); shared.uVmProj.value.copy(this.cam.projectionMatrix);
    if (g.bolt) { g.bolt.rotation.z = 0; g.bolt.position.set(0, 0, 0); } if (g.breech) this.breech(g, 0, 0); if (g.flint) this.works(g.flint, 1, 0, rodAt(0));
    if (g.mag?.userData.base) { g.mag.position.copy(g.mag.userData.base as THREE.Vector3); g.mag.rotation.x = 0; } g.root.visible = !this.held; if (g.stuff) this.rest(g.stuff, true);
    const to = this.look(bench, cam.aspect), prop = (b: Bench | null) => b === "knife" || b === "nade", cut = !this.view || prop(bench) !== prop(this.lastBench) || (prop(bench) && bench !== this.lastBench);
    if (bench !== this.lastBench) { Object.assign(this.spin, { x: 0, y: 0, zoom: 1 }); this.lastBench = bench; }
    const w = (this.view ??= to), k = cut ? 1 : 1 - Math.exp(-7 * dt); for (const n of ["yaw", "pitch", "dist", "x", "y"] as const) w[n] += (to[n] - w[n]) * k; w.at.lerp(to.at, k);
    const sway = 0.06; this.holder.rotation.set(THREE.MathUtils.clamp(w.pitch + this.spin.y, -1.3, 1.3), w.yaw + Math.sin(t * 0.35) * sway + this.spin.x, 0, "XYZ");
    this.holder.position.set(w.x, w.y + Math.sin(t * 0.9) * 0.004 * (w.dist / 2.5), -w.dist * this.spin.zoom).sub(w.at.clone().applyEuler(this.holder.rotation));
    // it still kicks when you try the recoil out
    const kp = this.pos.step(dt, v()), kr = this.rot.step(dt, v()); this.holder.position.add(v(kp.z, kp.y, 0)); this.holder.rotation.z += kr.x * 0.16; this.holder.updateMatrix();
  }

  /** 1 with the hammer back, 0 once it has fallen */ private cocked = 1;
  private lens = 50; private tuck = { pose: 0, mag: 0, hand: 0, t: 0 };
  update(dt: number, cam: THREE.PerspectiveCamera, p: Player, r: Rifle, ads: number, act: GunAct, look: { x: number; y: number }, sprinting: boolean, hidden: boolean, /** 0 on the main sight, 1 on the side one */ cant = 0) {
    const g = this.gun, h = this.hands; if (!g || !h) return;
    for (const o of [h.left, h.right, h.sleeveL, h.sleeveR]) o.visible = true;
    this.root.position.copy(cam.position); this.root.quaternion.copy(cam.quaternion); this.root.visible = !hidden;
    this.cam.aspect = cam.aspect; this.lens += ((picture(r) ? 50 : 44) - this.lens) * (1 - Math.exp(-14 * dt)); this.cam.fov = THREE.MathUtils.lerp(58, this.lens, ads); this.cam.near = 0.01; this.cam.updateProjectionMatrix(); shared.uVmProj.value.copy(this.cam.projectionMatrix);
    const k = 1 - Math.exp(-10 * dt); this.sprint += ((sprinting && act.kind === "idle" ? 1 : 0) - this.sprint) * k; this.slide += ((p.move.at === "slide" ? 1 : 0) - this.slide) * k;
    const s = this.sprint * (1 - ads), b = p.gait, amp = p.bobAmp * (1 - ads * 0.86), pistol = !!r.handgun, pump = r.action === "pump", toy = r.action === "lever";
    // the gun has weight: speeding up, stopping and dodging all leave it a moment behind
    const dv = v().subVectors(p.vel, this.lastVel); this.lastVel.copy(p.vel); dv.applyQuaternion(cam.quaternion.clone().invert()); if (dv.lengthSq() < 400) this.pos.push(v(THREE.MathUtils.clamp(-dv.x * 0.1, -0.5, 0.5), 0, THREE.MathUtils.clamp(-dv.z * 0.07, -0.4, 0.4)).multiplyScalar(1 - ads * 0.85));
    this.raise += ((this.pinned ? 1 : 0) - this.raise) * (1 - Math.exp(-13 * dt)); this.tossed += dt;
    if (this.blade) { this.knife(dt, p, act, look, s, b, amp); this.finish(cam, h, p); return; }
    const hip = pistol ? v(0.12, -0.15, -0.4) : v(0.15, -0.205, -0.4), over = g.side ? ease(cant) : 0, eye = g.at.sight.clone().lerp(g.side ?? g.at.sight, over).applyAxisAngle(v(0, 0, 1), LEAN * over), aim = v(-eye.x, -eye.y, -eye.z - (pistol ? 0.3 : 0.075));
    const target = hip.lerp(aim, ease(ads));
    target.add(v(Math.cos(b * 0.5) * 0.011 * amp * (1 + s), -Math.abs(Math.sin(b * 0.5)) * 0.012 * amp * (1 + s * 0.8), 0)).add(v(0.015 * s, -0.075 * s, 0.045 * s)).add(v(-0.035, -0.012, 0.02).multiplyScalar(this.slide * (1 - ads)));
    target.y += p.dip * 0.05 - THREE.MathUtils.clamp(p.vel.y, -18, 14) * 0.00175 * (p.airborne ? 1 : 0) * (1 - ads * 0.7);
    target.add(v(0.05, -0.05, 0.05).multiplyScalar(this.raise)).add(v(0.004, -0.014, 0.012).multiplyScalar(Math.sin(over * Math.PI) * ads));
    const breath = Math.sin(shared.uTime.value * 1.5) * 0.0016 * (1 - ads); target.y += breath;
    const rot = v(0.035 * (1 - ads) - 0.42 * s + this.slide * 0.06 * (1 - ads), 0.06 * (1 - ads) + 0.56 * s, 0.3 * s + this.slide * 0.42 * (1 - ads) + Math.cos(b * 0.5) * 0.018 * amp);
    rot.add(v(-0.12, 0.1, -0.35).multiplyScalar(this.raise)); rot.z += LEAN * over * THREE.MathUtils.lerp(0.2, 1, ease(ads));
    // a reload cut short lets go of the pose over a few frames instead of snapping out of it
    const left = act.kind === "draw" ? 0 : Math.exp(-15 * dt), T = this.tuck; T.pose *= left; T.mag *= left; T.hand *= left; let reload = T.pose;
    if (act.kind === "reload" && !g.flint) reload = T.pose = seg(act.t, 0, 0.12) * (1 - seg(act.t, 0.86, 1));
    if (reload > 0.001 && toy) { target.add(v(-0.05, -0.1, -0.02).multiplyScalar(reload)); rot.add(v(0.62, 0.5, -0.3).multiplyScalar(reload)); }
    else if (reload > 0.001) { const at = act.kind === "reload" ? (T.t = act.t) : T.t; target.add(v(-0.03, (pump ? 0.075 : 0.02) - 0.03 * Math.sin(at * 9) * reload, pump ? -0.05 : 0.03).multiplyScalar(reload)); rot.add(v(0.22, 0.24, pump ? -0.75 : -0.36).multiplyScalar(reload)); }
    if (g.flint) this.brace(dt, g, act, ease(ads), s, target, rot);
    if (g.stuff?.what === "potato") { this.upright = act.kind === "reload" ? seg(act.t, 0.02, 0.17) * (1 - seg(act.t, 0.5, 0.64)) : this.upright * left; target.lerp(v(0.04, -0.99, -0.24), this.upright); rot.lerp(v(1.16, 0.1, 0.1), this.upright); }
    if (act.kind === "bolt" && r.action === "bolt") { const w = seg(act.t, 0, 0.2) * (1 - seg(act.t, 0.75, 1)); rot.add(v(0.05, 0.1, 0.2).multiplyScalar(w)); target.add(v(-0.035, 0.05, 0.018 * Math.sin(act.t * Math.PI * 2)).multiplyScalar(w)); }
    if (act.kind === "bolt" && pump) { const w = seg(act.t, 0.05, 0.35) * (1 - seg(act.t, 0.6, 0.95)); rot.add(v(0.07, 0.05, 0.12).multiplyScalar(w)); target.add(v(-0.01, -0.012, 0.03 * Math.sin(act.t * Math.PI * 2)).multiplyScalar(w)); }
    if (act.kind === "bolt" && toy) { const w = seg(act.t, 0, 0.3) * (1 - seg(act.t, 0.55, 1)); rot.add(v(0.08, 0.05, -0.22).multiplyScalar(w * (1 - ads * 0.75))); target.add(v(-0.01, 0.045, 0.01).multiplyScalar(w * (1 - ads * 0.75))); }
    if (act.kind === "draw") { const w = 1 - seg(act.t, 0, 1); target.y -= 0.26 * w; rot.x -= 0.9 * w; rot.z += 0.4 * w; }
    const lag = this.lag.step(dt, v(THREE.MathUtils.clamp(-look.y * 0.0022, -0.07, 0.07), THREE.MathUtils.clamp(-look.x * 0.0022, -0.09, 0.09), 0).multiplyScalar(1 - ads * 0.8));
    const kp = this.pos.step(dt, v()), kr = this.rot.step(dt, v());
    this.holder.position.copy(target).add(kp).add(v(lag.y * 0.28, -lag.x * 0.2, 0));
    this.holder.rotation.set(rot.x + kr.x * 0.1 + lag.x, rot.y + kr.y * 0.1 + lag.y, rot.z + kr.z * 0.1 - lag.y * 0.7, "YXZ");

    // moving parts, then hands that follow them
    const barrel = g.at.muzzle.y; let feed: THREE.Vector3 | null = null, lift = 0, pull = 0, onBolt = 0, magDown = 0, leftOnMag = 0;
    const cyc = (t: number) => { onBolt = seg(t, 0.02, 0.18) * (1 - seg(t, 0.84, 1)); lift = seg(t, 0.17, 0.3) * (1 - seg(t, 0.68, 0.8)); pull = seg(t, 0.28, 0.46) * (1 - seg(t, 0.5, 0.68)); };
    if (r.action === "bolt") { if (act.kind === "bolt") cyc(act.t); if (act.kind === "reload") cyc((act.t - 0.66) / 0.3); }
    else if (pump) pull = act.kind === "bolt" ? seg(act.t, 0.12, 0.4) * (1 - seg(act.t, 0.5, 0.8)) : act.kind === "reload" ? seg(act.t, 0.62, 0.71) * (1 - seg(act.t, 0.76, 0.85)) : 0;
    else { pull = act.kind === "bolt" ? Math.sin(Math.min(1, act.t * 2.4) * Math.PI) * 0.7 : act.kind === "reload" ? seg(act.t, 0.72, 0.78) * (1 - seg(act.t, 0.8, 0.83)) : 0; }
    if (act.kind !== "reload") { leftOnMag = T.hand; magDown = T.mag; } else { T.hand = leftOnMag = seg(act.t, 0.08, 0.2) * (1 - seg(act.t, 0.6, 0.7)); T.mag = magDown = seg(act.t, 0.2, 0.33) * (1 - seg(act.t, 0.4, 0.56)); }
    const travel = pistol ? 0.014 + 0.012 * r.kick : r.action === "bolt" ? 0.085 : 0.05, ang = r.action === "bolt" ? lift * 1.05 : 0;
    if (g.bolt) { g.bolt.rotation.z = ang; g.bolt.position.set(Math.sin(ang) * barrel, barrel - Math.cos(ang) * barrel, pull * travel); }
    if (g.mag) { const base = (g.mag.userData.base ??= g.mag.position.clone()) as THREE.Vector3; g.mag.position.copy(base).add(v(-0.05 * magDown, -0.22 * magDown, 0.05 * magDown)); g.mag.rotation.x = magDown * 0.5; }
    if (pump && g.mag) {
      // each shell comes up from below in the left hand; the one in the model waits out of sight inside the receiver
      const n = SHELLS.findIndex((s) => act.kind === "reload" && act.t < s), from = n > 0 ? SHELLS[n - 1]! : 0.02, u = n < 0 || act.kind !== "reload" ? 0 : THREE.MathUtils.clamp((act.t - from) / (SHELLS[n]! - from), 0, 1), low = Math.sin(u * Math.PI);
      feed = v(-0.035 * low, -0.085 * low, 0.02 * low); g.mag.position.copy(g.mag.userData.base as THREE.Vector3); g.mag.rotation.x = 0; if (u > 0.5) { g.mag.position.add(feed); g.mag.rotation.x = 0.5 * low; } feed.add(g.mag.userData.base as THREE.Vector3).add(v(0, -0.03, 0.01));
    }
    const knob = g.at.knob.clone(); knob.y -= barrel; knob.applyAxisAngle(v(0, 0, 1), ang); knob.y += barrel; knob.z += pull * travel;
    const grip = pistol ? v(-0.004, -0.012, 0.024) : v(-0.008, -0.03, 0.066);
    h.right.position.copy(grip).lerp(knob.clone().add(v(-0.02, -0.012, 0.052)), r.action === "bolt" ? onBolt : 0); h.right.rotation.set(-0.35 * onBolt, 0.25 * onBolt, -0.5 * onBolt);
    const magHold = feed ? feed : g.mag ? g.mag.position.clone().add(v(0, -0.055, 0)) : g.at.fore.clone(), fore = g.at.fore.clone(); if (pump) fore.z += pull * travel;
    h.left.position.copy(fore).lerp(magHold, leftOnMag); h.left.rotation.set(0.25 * leftOnMag, 0, 0.35 * leftOnMag + (pistol ? 0.5 : 0));
    const hook = p.move.at === "hook" ? 1 : 0; if (hook) { h.left.position.lerp(v(-0.24, 0.05, -0.3), 0.8); h.left.rotation.set(1, 0.2, 0.3); }
    if (g.stuff) this.stuff(g.stuff, h, act); if (g.breech) this.load(g, h, act); if (g.flint) this.drill(dt, g, h, act);
    if (g.toy) this.play(dt, g, h, act, reload, dv);
    if (g.laser) this.beam.scale.z = 30 * (1 - ads * 0.9);
    this.finish(cam, h, p, g);
  }

  /** Puts the lever `open` from 0 to 1, which takes the block down with it, and the hammer where it was left. */
  private breech(g: GunModel, open: number, cocked: number) {
    const { lever, block, hammer, round } = g.breech!, rest = (block.userData.rest ??= block.position.clone()) as THREE.Vector3; lever.rotation.x = open * 1.15; block.position.copy(rest).add(v(0, -0.034 * ease(open), 0)); hammer.rotation.x = cocked * 0.62; round.visible = false;
  }
  /** Loading a single-shot: the right hand throws the lever while the left brings a cartridge up and thumbs it in, then the lever comes home and the hammer goes back. */
  private load(g: GunModel, h: NonNullable<ViewModel["hands"]>, act: GunAct) {
    if (act.kind !== "reload") { if (act.kind === "draw") this.cocked = 1; this.breech(g, 0, this.cocked); return; }
    const t = act.t, open = seg(t, 0.08, 0.2) * (1 - seg(t, 0.54, 0.68)), cock = seg(t, 0.7, 0.79), { round, lever } = g.breech!; this.breech(g, open, (this.cocked = cock));
    // the lever's tail, where the fingers sit, and how far it has swung from the grip
    const tail = v(0, -0.035, 0.05), swing = tail.clone().sub(lever.position).applyAxisAngle(v(1, 0, 0), lever.rotation.x).add(lever.position).sub(tail), thumb = seg(t, 0.66, 0.72) * (1 - seg(t, 0.79, 0.87));
    h.right.position.add(swing).add(v(0.012, 0.045, -0.012).multiplyScalar(thumb)); h.right.rotation.x += 0.5 * open - 0.25 * thumb;
    const chamber = g.root.getObjectByName("breech")!.position, away = seg(t, 0.04, 0.16) * (1 - seg(t, 0.2, 0.34)), at = seg(t, 0.08, 0.2) * (1 - seg(t, 0.5, 0.64)), push = seg(t, 0.36, SEAT);
    const back = chamber.clone().add(v(-0.004, 0.012, 0.085).multiplyScalar(1 - push)).add(v(-0.1, -0.24, 0.1).multiplyScalar(away)); round.visible = t > 0.16 && open > 0.3; round.position.copy(back); round.rotation.set(-0.16 * (1 - push), 0, 0);
    h.left.position.lerp(back.add(v(-0.03, 0.0, 0.03)), at); h.left.rotation.set(0.5 * at, 0.2 * at, -0.7 * at);
  }

  /** There's something in it to fire. */
  loaded = true; private upright = 0;
  private rest({ what, load, lid }: NonNullable<GunModel["stuff"]>, there: boolean) { const at = (load.userData.rest ??= load.position.clone()) as THREE.Vector3; load.position.copy(at); load.rotation.set(0, 0, 0); load.visible = there && what !== "paint"; if (lid) lid.rotation.x = 0; return at; }
  /** Loading a silly gun. The left hand brings a potato up to the muzzle and shoves it down, then sprays the back end. Or it empties a pod of paintballs into the hopper. Or it drops another firework in the bottle and lights it. */
  private stuff(g: NonNullable<GunModel["stuff"]>, h: NonNullable<ViewModel["hands"]>, act: GunAct) {
    const at = this.rest(g, this.loaded), { what, load, lid } = g; if (act.kind !== "reload") return; const t = act.t, away = 1 - seg(t, 0.1, 0.27), hold = seg(t, 0.03, 0.16);
    if (what === "potato") {
      const push = seg(t, 0.29, 0.44); load.visible = t > 0.08; load.position.copy(at).add(v(-0.16, -0.05, 0.32).multiplyScalar(away)).add(v(0, 0, -0.11).multiplyScalar(1 - push)); load.rotation.set(0.5 * away, 1.2 * away, 0);
      h.left.position.lerp(load.position.clone().add(v(-0.012, -0.012, -0.06)), hold * (1 - seg(t, 0.47, 0.58))); h.left.rotation.set(1.1 * hold * (1 - seg(t, 0.47, 0.58)), 0, 0);
      // then round to the back with the hairspray
      const back = seg(t, 0.56, 0.64) * (1 - seg(t, 0.76, 0.86)); h.left.position.lerp(v(-0.075, 0.07 + Math.sin(t * 90) * 0.004, 0.2), back); h.left.rotation.z += 0.7 * back; return;
    }
    if (what === "firework") {
      const push = seg(t, 0.29, 0.44); load.visible = t > 0.08; load.position.copy(at).add(v(-0.12, -0.24, 0.16).multiplyScalar(away)).add(v(0, 0, -0.17).multiplyScalar(1 - push)); load.rotation.x = 0.7 * away;
      h.left.position.lerp(load.position.clone().add(v(-0.02, -0.016, 0.05)), hold * (1 - seg(t, 0.47, 0.58))); const light = seg(t, 0.58, 0.66) * (1 - seg(t, 0.74, 0.84)); h.left.position.lerp(at.clone().add(v(-0.03, -0.045, 0.09)), light); h.left.rotation.x += 0.4 * light; return;
    }
    const pour = seg(t, 0.17, 0.25) * (1 - seg(t, 0.5, 0.6)); lid!.rotation.x = -1.9 * seg(t, 0.07, 0.15) * (1 - seg(t, 0.6, 0.68)); load.visible = t > 0.1 && t < 0.62; load.position.copy(at).add(v(-0.16, -0.2, 0.05).multiplyScalar(1 - pour)).add(v(0, Math.sin(t * 70) * 0.004 * pour, 0)); load.rotation.set(0, 0, 0.9 * (1 - pour));
    h.left.position.lerp(load.position.clone().add(v(-0.045, 0.02, 0)), hold * (1 - seg(t, 0.6, 0.7))); h.left.rotation.z += 0.5 * pour;
  }

  private swing = new Spring(90, 2.2);
  /** Working a BB gun. The right hand throws the lever, the thong swings from its ring, and an empty one is topped up out of a cardboard tube held over the little door. */
  private play(dt: number, g: GunModel, h: NonNullable<ViewModel["hands"]>, act: GunAct, pose: number, dv: THREE.Vector3) {
    const { lever, thong, tube, stream, port } = g.toy!, open = act.kind === "bolt" ? seg(act.t, 0.02, 0.36) * (1 - seg(act.t, 0.48, 0.86)) : 0, inv = this.holder.quaternion.clone().premultiply(this.root.quaternion).invert(), down = v(0, -1, 0).applyQuaternion(inv);
    lever.rotation.x = open * 0.95; const tail = v(0, -0.045, 0.075); h.right.position.add(tail.clone().sub(lever.position).applyAxisAngle(v(1, 0, 0), lever.rotation.x).add(lever.position).sub(tail)); h.right.rotation.x += 0.6 * open;
    if (dv.lengthSq() < 400) this.swing.push(v(-dv.x * 0.6, 0, -dv.z * 0.6)); this.swing.push(v(0, 0, open * dt * 30)); thong.quaternion.setFromUnitVectors(v(0, -1, 0), down.clone().add(this.swing.step(dt, v()).clone().clampLength(0, 0.9)).normalize());
    const held = act.kind === "reload" ? seg(act.t, 0.03, POUR[0]) * (1 - seg(act.t, POUR[1], 0.97)) : pose; tube.visible = held > 0.05; stream.visible = act.kind === "reload" && act.t > POUR[0] && act.t < POUR[1]; if (!tube.visible) return;
    // the spout sits a little above the door, and the tube slopes up and away from it
    const mouth = port.position.clone().addScaledVector(down, -0.05), slope = v(0.72, -0.5, -0.48).applyQuaternion(inv.multiply(this.root.quaternion)).normalize(), spout = 0.053, away = v(-0.16, -0.26, 0.12).multiplyScalar(1 - held), wag = Math.sin(shared.uTime.value * 23) * 0.0016 * held;
    tube.quaternion.setFromUnitVectors(v(0, 0, -1), slope); tube.position.copy(mouth).addScaledVector(slope, -spout + wag).add(away);
    stream.position.copy(mouth).addScaledVector(down, (shared.uTime.value * 0.7) % 0.004); stream.quaternion.setFromUnitVectors(v(0, -1, 0), down);
    h.left.position.lerp(tube.position.clone().add(v(0, -0.008, 0.05).applyQuaternion(tube.quaternion)), held); h.left.quaternion.slerp(tube.quaternion, held);
  }

  /** What a flintlock has to show for itself, from the game. */
  lock: Lock = { done: 1, lit: false, rod: "home" };
  private stand = { w: 0, at: stance(0) }; private lockwork = [1, 0]; private wrist = { w: 0, at: handAt(0), left: 0 };
  /** Follows the drill's stances, always gliding, so it can be picked up or dropped at any step. The bayonet goes in along the way you're looking. */
  private brace(dt: number, g: GunModel, act: GunAct, aimed: number, s: number, target: THREE.Vector3, rot: THREE.Vector3) {
    // aiming, the muzzle comes up until the stud stands on the breech. From the hip it swings in, or all that length would be hidden behind itself
    const { stud } = g.flint!, eye = g.at.sight; rot.x += aimed * Math.atan((eye.y - stud.y) / -stud.z); rot.add(v(0.05, 0.14, 0).multiplyScalar((1 - aimed) * (1 - s))); target.add(v(0.02, 0, 0).multiplyScalar(1 - aimed));
    const S = this.stand, on = act.kind === "reload" && act.t < COCKED, k = 1 - Math.exp(-13 * dt); if (on) { const to = stance(act.t); if (S.w < 0.02) S.at = to; else S.at = S.at.map((v, i) => v + (to[i]! - v) * k); } S.w += (+on - S.w) * (1 - Math.exp(-(on ? 11 : 9) * dt));
    const [x, y, z, a, b, c] = S.at as [number, number, number, number, number, number]; target.lerp(v(x, y, z), S.w); rot.lerp(v(a, b, c), S.w);
    if (act.kind === "lunge") { const back = seg(act.t, 0, 0.2) * (1 - seg(act.t, 0.2, 0.34)), out = seg(act.t, 0.18, 0.34) * (1 - seg(act.t, 0.46, 0.95)); target.add(v(0, 0.02, 0.12).multiplyScalar(back)).add(v(-0.1, 0.06, -0.3).multiplyScalar(out)); rot.add(v(0.02, 0.05, 0.1).multiplyScalar(back)).add(v(-0.03, 0.02, -0.12).multiplyScalar(out)); }
  }
  private works({ hammer, frizzen, ramrod }: NonNullable<GunModel["flint"]>, cock: number, open: number, [along, lift, side, turn]: number[]) {
    hammer.rotation.x = -(1 - cock) * 0.84; frizzen.rotation.x = -open * 1.22; ramrod.rotation.y = turn!; ramrod.position.set(side! - Math.sin(turn!) * HALF, 0.05 + lift!, -along! - Math.cos(turn!) * HALF);
  }
  /** The right hand does everything, and the left slides up the barrel to hold it still. */
  private drill(dt: number, g: GunModel, h: NonNullable<ViewModel["hands"]>, act: GunAct) {
    const f = g.flint!, { done, lit, rod } = this.lock, on = act.kind === "reload" && act.t < COCKED, t = on ? act.t : done, L = this.lockwork, W = this.wrist;
    const to = lit ? [0, 1] : lockAt(t), k = 1 - Math.exp(-(lit ? 90 : 30) * dt); L[0]! += (to[0]! - L[0]!) * k; L[1]! += (to[1]! - L[1]!) * k;
    this.works(f, L[0]!, L[1]!, rodAt(rod === "barrel" || (!on && rodded(t)) ? 0.7 : on ? t : 0)); f.ramrod.visible = rod !== "gone" || t >= during("pour")[1];
    // a new one comes up from below
    if (on && rod === "gone" && t < 0.499) { const u = seg(t, 0.42, 0.499); f.ramrod.position.add(v(0.3, 0, 0.9).multiplyScalar(1 - u)); }
    const q = 1 - Math.exp(-24 * dt); W.w += (+on - W.w) * (1 - Math.exp(-(on ? 24 : 12) * dt)); if (on) { const a = handAt(t); if (W.w < 0.3) W.at = a; else W.at = W.at.map((v, i) => v + (a[i]! - v) * q); W.left += (steadyAt(t)[0]! - W.left) * q; } else W.left *= 1 - q;
    const [x, y, z, a, b, c] = W.at as [number, number, number, number, number, number]; h.right.position.lerp(v(x, y, z), W.w); h.right.rotation.set(a * W.w, b * W.w, c * W.w); h.left.position.lerp(v(0, 0.02, -0.86), W.left);
    f.round.visible = on && t > PAPER[0] && t < PAPER[1]; if (f.round.visible) { f.round.position.set(0.0, 0.03, -0.03).applyQuaternion(h.right.quaternion).add(h.right.position); f.round.quaternion.copy(h.right.quaternion); }
  }

  /** A fist round the handle, and three cuts that follow on from each other. */
  private knife(dt: number, p: Player, act: GunAct, look: { x: number; y: number }, s: number, b: number, amp: number) {
    const h = this.hands!, back = this.shown === "karambit", pos = v(0.16, -0.17, -0.4), rot = back ? v(0.12, 0.3, -0.55) : v(-0.05, 0.28, 0.3);
    pos.add(v(Math.cos(b * 0.5) * 0.02 * amp, -Math.abs(Math.sin(b * 0.5)) * 0.022 * amp, 0)).add(v(-0.02, -0.03, 0.05).multiplyScalar(s)); rot.x += 0.25 * s; rot.z += Math.cos(b * 0.5) * 0.12 * amp;
    pos.y += p.dip * 0.05 - THREE.MathUtils.clamp(p.vel.y, -18, 14) * 0.00175 * (p.airborne ? 1 : 0) + Math.sin(shared.uTime.value * 1.5) * 0.002;
    if (act.kind === "draw") { const w = 1 - seg(act.t, 0, 1); pos.y -= 0.24 * w; rot.x -= 1.1 * w; }
    if (act.kind === "swing") {
      const wind = seg(act.t, 0, 0.2) * (1 - seg(act.t, 0.2, 0.42)), cut = seg(act.t, 0.18, 0.42) * (1 - seg(act.t, 0.5, 1)), side = act.n % 2 ? -1 : 1;
      if (act.n % 3 === 2) { pos.add(v(0.02, -0.01, 0.1).multiplyScalar(wind)).add(v(-0.13, 0.06, -0.22).multiplyScalar(cut)); rot.add(v(back ? 0.3 : -0.3, 0.12, back ? 0.5 : -0.25).multiplyScalar(cut)); }
      else { pos.add(v(0.1 * side, 0.07, 0.04).multiplyScalar(wind)).add(v(side > 0 ? -0.26 : 0.03, side > 0 ? 0.0 : 0.07, -0.12).multiplyScalar(cut)); rot.add(v(0.12, -0.35 * side, -0.7 * side).multiplyScalar(wind)).add(v(-0.1, 0.4 * side, 1.25 * side).multiplyScalar(cut)); }
    }
    const lag = this.lag.step(dt, v(THREE.MathUtils.clamp(-look.y * 0.0022, -0.07, 0.07), THREE.MathUtils.clamp(-look.x * 0.0022, -0.09, 0.09), 0)), kp = this.pos.step(dt, v()), kr = this.rot.step(dt, v());
    this.holder.position.copy(pos).add(kp).add(v(lag.y * 0.4, -lag.x * 0.3, 0)); this.holder.rotation.set(rot.x + kr.x * 0.1 + lag.x, rot.y + lag.y, rot.z - lag.y, "YXZ");
    h.right.position.set(0, 0, 0); h.right.rotation.set(0, 0, 0); h.left.position.set(-0.4, -0.5, 0.2); h.left.rotation.set(0, 0, 0);
  }

  /** Grenade arm, sleeves and the points effects are drawn from. */
  private finish(cam: THREE.PerspectiveCamera, h: NonNullable<ViewModel["hands"]>, p: Player, g?: GunModel) {
    const inv = this.holder.quaternion.clone().invert();
    const throwing = seg(this.tossed, 0, 0.09) * (1 - seg(this.tossed, 0.12, 0.34)), up = Math.max(ease(this.raise), throwing);
    if (up > 0.01) {
      const at = v(-0.17, -0.12, -0.36).add(v(0.05, 0.09, -0.24).multiplyScalar(throwing)).sub(this.holder.position).applyQuaternion(inv), turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.55 - throwing * 1.3, -0.35, -0.55)).premultiply(inv);
      h.left.position.lerp(at, up); h.left.quaternion.slerp(turn, up);
    }
    h.left.visible = h.sleeveL.visible = !!g || up > 0.02 || p.move.at === "hook"; if (!g && p.move.at === "hook") h.left.position.copy(v(-0.2, -0.02, -0.4).sub(this.holder.position).applyQuaternion(inv));
    const arm = (sleeve: THREE.Object3D, hand: THREE.Object3D, wrist: THREE.Vector3, elbow: THREE.Vector3) => { sleeve.position.copy(wrist).applyQuaternion(hand.quaternion).add(hand.position); const e = elbow.clone().sub(this.holder.position).applyQuaternion(inv).sub(sleeve.position); /* reaching up a long barrel shows where the sleeve would end */ sleeve.scale.z = g?.flint || g?.stuff ? Math.max(1, e.length() / 0.36) : 1; sleeve.quaternion.setFromUnitVectors(v(0, 0, 1), e.normalize()); };
    arm(h.sleeveR, h.right, h.wristR, g ? v(0.27, -0.36, 0.16) : v(0.34, -0.42, 0.12)); arm(h.sleeveL, h.left, h.wristL, v(-0.2, -0.42, 0.02));
    this.root.updateMatrixWorld(true);
    // the gun has its own lens; push its marker points through both so effects line up with the picture
    const out = (o: THREE.Vector3, to: THREE.Vector3, depth: number) => { to.copy(o).applyMatrix4(this.holder.matrix); const s2 = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) / Math.tan(THREE.MathUtils.degToRad(this.cam.fov / 2)); to.set(to.x * s2 * depth, to.y * s2 * depth, to.z * depth).applyMatrix4(cam.matrixWorld); };
    this.holder.updateMatrix(); if (g) { out(g.at.muzzle, this.muzzle, 1); out(g.at.eject, this.eject, 1); if (g.flint) out(g.flint.pan, this.pan, 1); if (g.laser) out(g.laser, this.laser, 1); } out(h.left.position, this.offHand, 1);
  }
}
