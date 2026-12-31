import * as THREE from "three";
import { AHEAD, MOUNT, fit, loadGear, loadGun, loadHands, type Gear, type GunModel } from "./models";
import { drawTime, manual, picture, type Fitted, type Knife, type Style, type NadeId, type Rifle, type Slot } from "./config";
import { scriptFor, type Script, type Stop } from "./acts";
import { boltTime } from "./manner";
import { Glove, JOINTS, SHAPE, facing, hold, holdsOf, type Hold } from "./hands";
import { clamp, Glide, IN, IO, OUT, seg, Settle, Spring } from "./ease";
import type { Player } from "./player";
import { handAt, HALF, lockAt, PAPER, rodAt, stance, steadyAt } from "./drill";
import { COCKED, during, rodded, type Lock } from "./flintlock";
import { lineUp } from "./recoil";
import { lowerLegs, standLegs } from "./bipod";
import { BREAK, POD, POUR, ROCKET, SEAT, SPUD } from "./reload";
import { SWIG } from "./melee";
import { shared } from "../engine/lighting";
import { screen } from "../engine/pipeline";
import { grab } from "./passage";
import { HAUL, haul } from "./wall";
import { Murk } from "./shade";
import { Controller } from "./controller";

const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const ease = (t: number) => { t = Math.min(1, Math.max(0, t)); return t * t * (3 - 2 * t); };
/** How far a musket noses up for its front sight to stand level with its rear one, both seen from the eye. */
/** How far below the eye a Bess without sights is held, aimed. */
const BARE = 0.05;
const level = (g: GunModel) => { const { stud } = g.flint!, eye = g.at.sight; return Math.atan2(eye.y - stud.y, eye.z - stud.z); };
const NONE = [0, 0, 0, 0, 0, 0], M = new THREE.Matrix4(), Q = new THREE.Quaternion(), NOTURN = new THREE.Quaternion(), TMP = hold();
const copy = (a: Hold, b: Hold) => { a.pos.copy(b.pos); a.quat.copy(b.quat); for (let i = 0; i < JOINTS; i++) a.curl[i] = b.curl[i]!; return a; };
/** Takes a hand `w` of the way to another hold. */
const mix = (a: Hold, b: Hold, w: number) => { a.pos.lerp(b.pos, w); a.quat.slerp(b.quat, w); for (let i = 0; i < JOINTS; i++) a.curl[i]! += (b.curl[i]! - a.curl[i]!) * w; return a; };
const at = (pos: THREE.Vector3, quat: THREE.Quaternion, curl: readonly number[] = SHAPE.easy): Hold => ({ pos, quat, curl: [...curl], on: null });
const SLAM = (u: number) => u * u;
/** Round a knife's handle, up in front of you with nothing in it, and round a grenade. */
const FIST = at(v(), facing([-1, 0.1, -0.25], [-0.15, 0.2, -1]), SHAPE.fist), GUARD = facing([0.8, 0.1, -0.5], [0.35, 0.5, -0.8]), COOK = facing([0.55, 0.35, -0.75], [0.3, 0.95, 0.2]), CLAW = facing([0.35, 0.25, 0.9], [0.25, 1, -0.2]), OVER = facing([0.15, -1, -0.15], [0.25, 0.1, -1]), UNDER = facing([0.35, 0.9, 0.35], [0.25, 0.45, -0.85]), CLENCH = facing([0.75, 0.1, 0.65], [0.2, 1, -0.35]), HOOKED = [...[0, 1, 2, 3].flatMap((i) => [0.35 + i * 0.07, 0.75, 0.6, 0.12 * (1.5 - i)]), 0.05, 0.1, -0.1, 0.3, 0.45], BALL = [...[0, 1, 2, 3].flatMap((i) => [0.85 + i * 0.05, 0.85, 0.45, 0.06 * (1.5 - i)]), 0.15, -0.4, 0.1, 0.55, 0.5];
/** How each way of holding a thing sits in the hand when it's out, on top of a knife's place. */
const HELD: Record<Style, { pos: THREE.Vector3; rot: THREE.Vector3 }> = { blade: { pos: v(), rot: v() }, bat: { pos: v(-0.05, -0.04, 0.05), rot: v(0.4, 0.1, -0.35) }, hammer: { pos: v(0, 0, 0), rot: v(0.15, 0, 0) }, stick: { pos: v(-0.03, -0.05, 0.05), rot: v(0.55, 0.1, -0.4) }, bottle: { pos: v(-0.02, -0.02, 0.04), rot: v(0.2, 0.1, -0.2) } };
/** A swing that isn't a knife's: where the hand and the head of it go while it winds up (from the press until `at`) and while it comes through (to `hit`, then it follows on). */
const SWUNG: Record<Exclude<Style, "blade">, { windPos: THREE.Vector3; windRot: THREE.Vector3; cutPos: THREE.Vector3; cutRot: THREE.Vector3 }> = {
  bat: { windPos: v(0.12, 0.05, 0.1), windRot: v(0, -0.5, -0.5), cutPos: v(-0.4, -0.04, -0.2), cutRot: v(0, 1.3, 1.2) },
  hammer: { windPos: v(0.02, 0.14, 0.06), windRot: v(0.9, 0, 0), cutPos: v(-0.04, -0.1, -0.24), cutRot: v(-1.25, 0, 0) },
  bottle: { windPos: v(0.1, 0.1, 0.08), windRot: v(0.4, -0.4, -0.45), cutPos: v(-0.3, -0.08, -0.2), cutRot: v(-0.5, 1.0, 1.0) },
  stick: { windPos: v(0.14, 0.0, 0.1), windRot: v(0, -0.5, -0.4), cutPos: v(-0.42, -0.1, -0.24), cutRot: v(0, 1.4, 1.1) },
};
/** How the bottle turns in the hand: about which line (as the holder sees it), which way, and how far down its body the hand holds it before. */
const FLIP = { axis: v(0, 0, 1), way: 1, body: 0.13 };
const TMP2 = { set(from: THREE.Vector3, inv: THREE.Quaternion) { return at(v(-0.2, -0.02, -0.4).sub(from).applyQuaternion(inv), OUT_THERE.quat.clone().premultiply(inv), SHAPE.easy); } };
/** Down where your pockets are, and thrown up at the hook. */
const AWAY = at(v(-0.16, -0.4, 0.12), facing([0.5, 0.8, 0], [0.2, 0.4, -1]), SHAPE.reach), AWAY_R = at(v(0.2, -0.36, 0.1), facing([-0.5, 0.8, 0], [-0.2, 0.4, -1]), SHAPE.reach), OUT_THERE = at(v(-0.24, 0.05, -0.3), facing([0.3, -0.5, -0.8], [0.1, 1, -0.3]), SHAPE.easy);

/** Drops a break-action's barrels `open` radians about their pin: the muzzle end goes down, the breech end comes up. */
const swing = (o: THREE.Object3D, pin: THREE.Vector3, open: number) => { o.rotation.set(-open, 0, 0); o.position.copy(pin).sub(pin.clone().applyEuler(o.rotation)); };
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
  private holder = new THREE.Group(); /** grenades, cans and knives, there from `init` on */ private gear: Gear | null = null; private hands: { R: Glove; L: Glove; sleeveR: THREE.Object3D; sleeveL: THREE.Object3D } | null = null; private holds = { grip: hold(), fore: hold() } as ReturnType<typeof holdsOf>;
  private pos = new Spring(240, 22); private rot = new Spring(210, 17); private lag = new Spring(120, 13); private jerk = v();
  private models = new Map<string, Promise<GunModel>>(); private shown = ""; /** where the gun ends behind your hand, and how much height it wants on the loadout screen */ private rear = 0.36; private tall = 0.46;
  private blade: THREE.Object3D | null = null; /** when the weapon in hand comes forward and when it goes back */ private cut: Knife["window"] = [0, 1]; /** a bottle's broken neck, shown instead of it */ private stub: THREE.Object3D | null = null; /** how far through the drink and flip, or -1 */ private drink = -1; /** the neck, on its own */ private flung: { vel: THREE.Vector3; spin: THREE.Vector3 } | null = null; private style: Style = "blade"; private pinned: { kind: NadeId | "drink"; mesh: THREE.Object3D } | null = null; /** how far through a can you are, from 0 to 1, or less than 0 with none */ sip = -1; private raise = 0; private tossed = 9; /** your free hand and a wall of ice: 0 while you choose where, then seconds since you called it up. Null with neither */ calls: number | null = null; private calling = 0; /** how far through a trip in the dark you are, in seconds, or less than 0 */ trip = -1; private murk = new Murk(); private took = grab(9); private lastVel = v(); private beam = new THREE.Mesh(new THREE.CylinderGeometry(0.0009, 0.0009, 1, 6).rotateX(Math.PI / 2).translate(0, 0, -0.5), new THREE.MeshBasicMaterial({ color: 0xff2a3a, transparent: true, opacity: 0.35, depthWrite: false }));
  readonly muzzle = v(); /** where a flintlock's priming goes off */ readonly pan = v(); readonly eject = v(); readonly offHand = v(); readonly laser = v();
  /** what a strike is aimed on, whether it's in your hands instead of the gun, and how far up it is */ readonly controller = new Controller(); guiding = false; private brought = 0;
  constructor() { this.root.add(this.holder, this.murk.mesh); this.holder.add(this.controller.root); this.beam.frustumCulled = false; }
  async init() { const [h, g] = await Promise.all([loadHands(), loadGear()]); this.gear = g; this.hands = { R: new Glove(h.right, 1), L: new Glove(h.left, -1), sleeveR: h.sleeveR, sleeveL: h.sleeveL }; this.holder.add(this.hands.R.root, this.hands.L.root, h.sleeveR, h.sleeveL); this.controller.fit(this.hands.R, this.hands.L); }
  /** Your character's jacket, as far as you can see it. */
  wear(cloth: number) { this.hands?.sleeveR.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; m?.color?.set(cloth).multiplyScalar(0.7); }); }
  /** Swap to a knife. The gun stays loaded underneath. */
  wield(k: Knife) {
    this.shown = k.id; this.style = k.style ?? "blade"; this.cut = k.window; const g = this.gear; if (!g || !this.hands) return;
    this.blade?.removeFromParent(); this.blade = g.take(k.id); const low = k.id === "karambit"; this.blade.position.set(0, -0.024, -0.034); this.blade.rotation.set(0, 0, low ? -Math.PI / 2 : Math.PI / 2); this.hands.R.root.add(this.blade); this.stub?.removeFromParent(); this.flung = null; this.stub = k.breaks ? g.take(`${k.id}_broken`) : null; if (this.stub) { this.stub.position.copy(this.blade.position); this.stub.rotation.copy(this.blade.rotation); this.hands.R.root.add(this.stub); } if (this.gun) this.gun.root.visible = false;
  }
  /** What's in the left hand with its pin out, or null. It's there at once, so a replay jumping through a drink or a cook has it in hand the whole way. */
  pin(kind: NadeId | "drink" | null) {
    if ((this.pinned?.kind ?? null) === kind) return; if (!kind) { const drunk = this.pinned?.kind === "drink"; this.pinned?.mesh.removeFromParent(); this.pinned = null; this.tossed = drunk ? 9 : 0; return; }
    const g = this.gear; if (!g || !this.hands) return; this.pinned?.mesh.removeFromParent(); const mesh = g.nade(kind); mesh.position.set(0.004, -0.032, -0.024); mesh.rotation.set(0, 0, -Math.PI / 2); if (kind === "drink") { mesh.position.set(0.004, -0.06, -0.01); mesh.rotation.set(-Math.PI / 2, 0, 0); } this.hands.L.root.add(mesh); this.pinned = { kind, mesh };
  }
  /** Fetches a gun you may want soon, so it's there the moment you reach for it. Say what's fitted to it, and how you hold it is worked out now too, and not in the middle of a fight. */
  ready(r: Rifle, paint: number, parts?: Fitted) {
    let p = this.models.get(r.model); if (!p) this.models.set(r.model, (p = loadGun(r.model, paint))), p.catch(() => this.models.delete(r.model));
    if (parts) void p.then(async (g) => { if (this.shown === r.model || !this.hands) return; await fit(g, r.model, parts); if (this.shown !== r.model) this.settleIn(g, r.model, parts); }); return p;
  }
  async equip(r: Rifle, paint: number, parts: Fitted = {}) {
    const key = r.model; this.shown = key; const g = await this.ready(r, paint); if (this.shown !== key) return;
    if (this.gun) this.holder.remove(this.gun.root); await fit(g, key, parts); if (this.shown !== key) return;
    this.blade?.removeFromParent(); this.blade = null; this.stub?.removeFromParent(); this.stub = null; this.gun = g; this.holds = this.settleIn(g, key, parts); [this.rear, this.tall] = r.handgun ? [0.07, 0.24] : [0.36, 0.46]; g.root.visible = true; (g.mats.wood ?? g.mats.nickel ?? g.mats.paint)?.color.set(paint); this.holder.add(g.root); if (g.laser) { this.beam.position.copy(g.laser); g.root.add(this.beam); } else this.beam.removeFromParent();
  }
  /** Puts every part back where it belongs, then works out how the hands go round this gun with these parts on it. Once for each way it's built. */
  private settleIn(g: GunModel, model: string, parts: Fitted) {
    if (g.bolt) { g.bolt.rotation.set(0, 0, 0); g.bolt.position.set(0, 0, 0); } if (g.mag) { g.mag.position.copy((g.mag.userData.base ??= g.mag.position.clone()) as THREE.Vector3); g.mag.rotation.set(0, 0, 0); g.mag.visible = true; } if (g.breech) this.breech(g, 0, 0); if (g.flint) this.works(g.flint, 1, 0, rodAt(0)); if (g.stuff) this.rest(g.stuff, true); if (g.toy) g.toy.lever.rotation.x = 0;
    const key = JSON.stringify(parts), had = (g.root.userData.holds ??= new Map()) as Map<string, typeof this.holds>; let h = had.get(key); if (!h) { for (const o of g.root.children) { o.updateMatrix(); o.userData.still = o.matrix.clone().invert(); } h = holdsOf(g, model, parts, this.hands!.R, this.hands!.L); had.set(key, h); } if (g.mag?.userData.shy) g.mag.visible = false; return h;
  }
  kick(k: number, ads: number) { this.cocked = 0; this.squeeze = 1; const loose = 1 - ads; this.tilt.push(5 * k * loose, 0, 2.2 * k * loose); this.pos.push((Math.random() - 0.5) * 0.4 * k, 0.35 * k, 3.6 * k * (1 - ads * 0.4)); this.rot.push(9 * k * (1 - ads * 0.5), (Math.random() - 0.5) * 3 * k, (Math.random() - 0.5) * 7 * k); }
  /** What your hands feel of a hit that landed. */
  bump(k: number) { this.pos.push(0, 0.12 * k, 1.5 * k); this.rot.push(2.4 * k, 0, 0); }
  jolt(y: number) { this.pos.push(0, y, 0); this.tilt.push(y * 4.5, 0, y * 1.5); }

  private held: THREE.Object3D | null = null; private heldId: string | null = null; private view: View | null = null; private lastBench: Bench | null = null;
  /** Turned and zoomed by hand on the loadout screen. */
  readonly spin = { x: 0, y: 0, zoom: 1 };
  /** Shows a knife or grenade on its own in place of the rifle. */
  async prop(id: string | null) {
    this.heldId = id; const g = id ? await loadGear() : null; if (this.heldId !== id) return;
    this.held?.removeFromParent(); this.held = null; if (!id || !g) return;
    const o = id === "drink" ? g.nade(id) : g.take(id), box = new THREE.Box3().setFromObject(o); o.position.sub(box.getCenter(v())); this.held = new THREE.Group().add(o); this.held.userData.size = box.getSize(v()).length(); this.holder.add(this.held);
  }
  /** Middle of each place a part goes, in gun space. */
  spots(): Record<Slot, THREE.Vector3> | null {
    const g = this.gun, m = MOUNT[this.shown]; if (!g || !m) return null;
    const mag = g.mag?.userData.base ?? g.mag?.position, well = this.shown === "bolt_action_rifle_7_62" ? v(0, -0.02, -0.1) : v(0, -0.05, 0).add(mag ?? v());
    return { optic: v(0, m.rail[0] + 0.045, m.rail[1]), muzzle: g.at.muzzle.clone().add(v(0, 0, 0.06)), under: g.side ? (g.lean ? v(0.055, m.rail[0] + 0.055, m.rail[1] - AHEAD - 0.02) : v(0, m.rail[0] + 0.07, m.rail[1] - 0.08)) : v(0, m.under[0] + 0.004, m.under[1]), mag: well };
  }
  /** Where a point on the gun lands on the screen, 0 to 1 from the top left. */
  onScreen(p: THREE.Vector3) { const q = p.clone().applyMatrix4(this.holder.matrix).applyMatrix4(this.cam.projectionMatrix); return { x: q.x * 0.5 + 0.5, y: 0.5 - q.y * 0.5 }; }
  /** The part of the screen the loadout page leaves for the gun: its middle, from -1 to 1 each way, and its share of the width and height. */
  readonly frame = { x: 0, y: 0, w: 1, h: 1 };
  private look(at: Bench, aspect: number): View {
    const g = this.gun!, end = (g.flint?.tip ?? g.at.muzzle).z, mid = (end + this.rear) / 2, long = this.rear - end, half = Math.tan(THREE.MathUtils.degToRad(15)), f = at === "recoil" ? { x: 0, y: 0, w: 1, h: 1 } : this.frame;
    // far enough back for something this wide and tall to fit
    const fit = (w: number, h: number) => Math.max(w / (2 * half * aspect * f.w), h / (2 * half * f.h)), view = (yaw: number, pitch: number, dist: number, at = v(), drop = 0): View => ({ yaw, pitch, dist, x: f.x * half * aspect * dist, y: f.y * half * dist + drop, at });
    if (at === "knife") return view(1.4, 0.12, fit(0.42, 0.24)); if (at === "nade") { const k = this.heldId === "drink" ? 1.9 : 1; return view(0.5, 0.25, fit(0.2 * k, 0.17 * k)); }
    if (at === "recoil") return view(-1.5, 0.06, Math.max(3, long * 2.7), v(0, 0.03, mid), -0.52);
    if (at === "rifle" || at === "paint" || at === "who" || at === "second") return view(-1.42, 0.12, fit(long * 1.06, this.tall), v(0, 0, mid));
    const p = this.spots()?.[at] ?? v(), [yaw, pitch, wide] = { optic: [-0.95, 0.24, 0.62], muzzle: [-1.95, 0.12, 0.5], under: g.side ? [-0.85, 0.3, 0.5] : [-1.2, -0.12, 0.62], mag: [-1.15, 0.02, 0.6] }[at] as [number, number, number];
    return view(yaw, pitch, fit(wide, 0.3), p);
  }
  /** The loadout screen: the gun hangs in front of the lens, and the view glides to whatever is being changed. */
  showcase(cam: THREE.PerspectiveCamera, t: number, dt: number, bench: Bench | null) {
    const g = this.gun, h = this.hands; if (!g || !h) return;
    this.drop(); this.murk.mesh.visible = false; shared.uVmGone.value.w = shared.uVmInk.value.w = 0; for (const o of [h.L.root, h.R.root, h.sleeveL, h.sleeveR]) o.visible = false; this.beam.scale.z = 0.001;
    this.root.visible = !!bench && bench !== "who"; if (!bench || bench === "who") { this.view = null; return; } this.root.position.copy(cam.position); this.root.quaternion.copy(cam.quaternion);
    this.cam.aspect = cam.aspect; this.cam.fov = 30; this.cam.near = 0.05; this.cam.updateProjectionMatrix(); shared.uVmProj.value.copy(this.cam.projectionMatrix);
    if (g.bolt) { g.bolt.rotation.z = 0; g.bolt.position.set(0, 0, 0); } if (g.breech) this.breech(g, 0, 0); if (g.flint) this.works(g.flint, 1, 0, rodAt(0));
    if (g.mag?.userData.base) { g.mag.position.copy(g.mag.userData.base as THREE.Vector3); g.mag.rotation.set(0, 0, 0); g.mag.visible = !g.mag.userData.shy; } g.root.visible = !this.held; if (g.stuff) this.rest(g.stuff, true);
    const to = this.look(bench, cam.aspect), prop = (b: Bench | null) => b === "knife" || b === "nade", cut = !this.view || prop(bench) !== prop(this.lastBench) || (prop(bench) && bench !== this.lastBench);
    if (bench !== this.lastBench) { Object.assign(this.spin, { x: 0, y: 0, zoom: 1 }); this.lastBench = bench; }
    const w = (this.view ??= to), k = cut ? 1 : 1 - Math.exp(-7 * dt); for (const n of ["yaw", "pitch", "dist", "x", "y"] as const) w[n] += (to[n] - w[n]) * k; w.at.lerp(to.at, k);
    const sway = 0.06; this.holder.rotation.set(THREE.MathUtils.clamp(w.pitch + this.spin.y, -1.3, 1.3), w.yaw + Math.sin(t * 0.35) * sway + this.spin.x, 0, "XYZ");
    this.holder.position.set(w.x, w.y + Math.sin(t * 0.9) * 0.004 * (w.dist / 2.5), -w.dist * this.spin.zoom).sub(w.at.clone().applyEuler(this.holder.rotation));
    // it still kicks when you try the recoil out
    const kp = this.pos.step(dt), kr = this.rot.step(dt); this.nudge.rest(); this.tilt.rest(); this.holder.position.add(v(kp.z, kp.y, 0)); this.holder.rotation.z += kr.x * 0.16; this.holder.updateMatrix();
  }

  /** 1 with the hammer back, 0 once it has fallen */ private cocked = 1;
  private lens = 50; private act: GunAct = { kind: "idle" }; /** what the job in hand looks like */ private script: Script | null = null;
  private body = new Settle(6, 19); private works2 = new Settle(8, 26); private hand = { R: new Settle(28, 21, [3]), L: new Settle(28, 21, [3]) }; private want = { R: hold(), L: hold() };
  private run = new Glide(9); private stride = new Glide(9); private low = new Glide(12); private fall = new Glide(15); private wall = new Glide(10); private climb = new Glide(12); private dive = new Glide(8); private nudge = new Spring(260, 20); private tilt = new Spring(230, 15); private squeeze = 0; private was = { move: "ground", hidden: true };
  /** The gun you just put away, falling out of sight while the next one comes up. */
  private gone: { root: THREE.Object3D; box: THREE.Group; t: number } | null = null;
  private drop() { const g = this.gone; if (!g) return; this.gone = null; g.box.removeFromParent(); if (g.root.parent === g.box) g.root.removeFromParent(); if (g.root === this.controller.root) g.root.visible = false; if ((this.gun?.root === g.root || g.root === this.controller.root) && !g.root.parent) this.holder.add(g.root); }
  private away(dt: number, cut: boolean, root = this.gun?.root) {
    if (cut && root && root.parent === this.holder && root.visible && !this.was.hidden) { this.drop(); const box = new THREE.Group(); box.position.copy(this.holder.position); box.quaternion.copy(this.holder.quaternion); this.root.add(box); box.add(root); this.gone = { root, box, t: 0 }; }
    const o = this.gone; if (!o) return; if (o.root.parent !== o.box) { this.drop(); return; } o.t += dt; const u = o.t / 0.13; o.box.position.y -= dt * (0.9 + 4.6 * u); o.box.position.x += dt * 0.3; o.box.rotation.x -= dt * 3.4; o.box.rotation.z += dt * 1.6; if (u >= 1) this.drop();
  }
  /** Swings the bipod's legs, if the gun has one, down while it's braced and back up along the barrel when it isn't. */
  legs(on: boolean, dt: number) { const legs = this.gun?.legs; if (!legs) return; this.legsDown = lowerLegs(this.legsDown, on, dt); standLegs(legs, this.legsDown); }
  private legsDown = 0;
  /** It's loaded from a strip of rounds pushed in from above. */
  get clip() { return this.shown === "bolt_action_rifle_7_62" && !!this.gun?.mag?.userData.shy; }
  /** How long this job takes, as near as the hands need to know: it sets where in it each sound is heard. */
  private lasts(r: Rifle, kind: GunAct["kind"]) { return kind === "reload" ? r.reload : kind === "draw" ? drawTime(r) : kind === "bolt" ? boltTime(r) : 1; }
  /** A bipod is down, so the gun rests on the line of the shot from the start of the raise. */
  braced = false; private rested = 0;
  update(dt: number, cam: THREE.PerspectiveCamera, p: Player, r: Rifle, ads: number, act: GunAct, look: { x: number; y: number }, sprinting: boolean, hidden: boolean, /** 0 on the main sight, 1 on the side one */ cant = 0) {
    const g = this.gun, h = this.hands; if (!g || !h) return;
    this.root.position.copy(cam.position); this.root.quaternion.copy(cam.quaternion); this.root.visible = !hidden;
    this.cam.aspect = cam.aspect; this.lens += ((picture(r) ? 50 : 44) - this.lens) * (1 - Math.exp(-14 * dt)); this.cam.fov = THREE.MathUtils.lerp(58, this.lens, ads); this.cam.near = 0.01; this.cam.updateProjectionMatrix(); shared.uVmProj.value.copy(this.cam.projectionMatrix);
    const last = this.act, fresh = act.kind !== last.kind || ("t" in act && "t" in last && act.t < last.t - 1e-6), from = fresh || !("t" in last) ? -1 : last.t; this.act = { ...act }; if (fresh) this.script = act.kind === "idle" ? null : scriptFor(r, act.kind, this.lasts(r, act.kind), this.clip);
    if (this.guiding || this.brought > 0) { const first = this.brought === 0; if (this.guiding) { this.away(dt, first); this.stir(dt, cam, p, 0, sprinting, hidden); this.guide(dt, p, g, first); this.finish(dt, cam, p, first, g); this.was = { move: p.move.at, hidden }; return; } this.lower(g); }
    this.away(dt, (fresh && act.kind === "draw") || (!!this.blade && g.root.visible)); this.stir(dt, cam, p, ads, sprinting && act.kind === "idle", hidden);
    this.raise += ((this.pinned ? 1 : 0) - this.raise) * (1 - Math.exp(-13 * dt)); this.tossed += dt; this.took = grab(this.trip < 0 ? 9 : this.trip); this.calling += ((this.calls === null ? 0 : 1 - ads) - this.calling) * (1 - Math.exp(-15 * dt)); const lift = Math.max(this.raise, this.took.up, this.calling);
    if (this.blade) { this.knife(dt, p, act, look); this.finish(dt, cam, p, fresh); this.was = { move: p.move.at, hidden }; return; }
    // it swings onto the line of the shot by the time a shot goes true, and the rest of the raise brings the sight up to the eye
    this.rested += ((this.braced ? 1 : 0) - this.rested) * (1 - Math.exp(-12 * dt)); const astray = 1 - Math.max(lineUp(ads), this.rested);
    const e = ease(ads), free = 1 - e, pistol = !!r.handgun, over = g.side ? ease(cant) : 0, lean = (g.lean ?? 0) * over, eye = g.at.sight.clone().lerp(g.side ?? g.at.sight, over).applyAxisAngle(v(0, 0, 1), lean), bare = !!(g.flint && r.bare);
    // without its irons the Bess is held level and low, its top line just under the crosshair
    if (g.flint?.irons) g.flint.irons.visible = !bare; if (bare) eye.y += BARE; else if (g.flint) eye.applyAxisAngle(v(1, 0, 0), level(g));
    const target = (pistol ? v(0.12, -0.15, -0.4) : v(0.15, -0.205, -0.4)).lerp(v(-eye.x, -eye.y, -eye.z - (pistol ? 0.3 : g.flint ? 0.24 : 0.075)), e), rot = v(0.035 * astray, 0.06 * astray, lean * THREE.MathUtils.lerp(0.2, 1, e));
    target.add(v(0.004, -0.014, 0.012).multiplyScalar(Math.sin(over * Math.PI) * ads)).add(v(0.05, -0.05, 0.05).multiplyScalar(lift)); rot.add(v(-0.12, 0.1, -0.35).multiplyScalar(lift));
    const heft = r.heft ?? 0, slack = dt / (1 + 0.45 * heft); this.carry(p, ads, pistol, target, rot, heft);
    // what the job in hand adds. Aiming, the gun hardly moves for it
    const t = "t" in act ? act.t : 0, s = this.script, calm = act.kind === "bolt" ? 1 - ads * 0.72 : 1, still = act.kind === "draw" && fresh; if (still) { this.body.reset(); this.works2.reset(); this.hand.R.reset(); this.hand.L.reset(); }
    // on irons the cheek stays down through the bolt: the gun dips and rolls just enough for the hand to work it under the sights
    if (act.kind === "bolt" && r.scope === "none" && r.action === "bolt" && !r.straight) { const d = ads * seg(t, 0, 0.2, IO) * (1 - seg(t, 0.72, 1, IO)); target.add(v(0.025, -0.085, 0.035).multiplyScalar(d)); rot.add(v(-0.08, 0.06, 0.4).multiplyScalar(d)); }
    const off = this.body.step(dt, s ? s.gun(t).map((n) => n * calm) : NONE, fresh && !still); target.add(v(off[0], off[1], off[2])); rot.add(v(off[3], off[4], off[5]));
    if (s) for (const [k, push, twist] of s.beats) if (from < k && t >= k && (from >= 0 || k > 0.02)) { this.nudge.push(push[0] * calm, push[1] * calm, push[2] * calm); this.tilt.push(twist[0] * calm, twist[1] * calm, twist[2] * calm); }
    if (g.flint) this.brace(dt, g, act, e, this.run.v * free, target, rot, bare, r.flint!.bayonet.window);
    const lag = this.lag.step(slack, THREE.MathUtils.clamp(-look.y * 0.0022, -0.07, 0.07) * (1 - ads * 0.8), THREE.MathUtils.clamp(-look.x * 0.0022, -0.09, 0.09) * (1 - ads * 0.8)), kp = this.pos.step(slack), kr = this.rot.step(slack), np = this.nudge.step(slack), nr = this.tilt.step(slack);
    this.holder.position.copy(target).add(kp).add(np).add(v(lag.y * 0.28, -lag.x * 0.2, 0)); this.holder.rotation.set(rot.x + (kr.x + nr.x) * 0.1 + lag.x, rot.y + (kr.y + nr.y) * 0.1 + lag.y, rot.z + (kr.z + nr.z) * 0.1 - lag.y * 0.7, "YXZ");

    // moving parts first, then the hands that hold them
    const quick = act.kind === "bolt" && !manual(r) ? Math.sin(Math.min(1, act.t * 2.4) * Math.PI) * 0.7 : 0, [up, back] = s?.bolt?.(t) ?? [0, quick], m = s?.mag?.(t) ?? NONE, parts = this.works2.step(dt, [up!, back!, ...m], fresh && !still);
    const barrel = g.at.muzzle.y, turns = r.action === "bolt" || r.turnbolt, travel = pistol ? 0.014 + 0.012 * r.kick : r.turnbolt ? 0.128 : turns ? 0.085 : 0.05, ang = turns ? parts[0]! * 1.05 : 0;
    if (g.bolt && g.hinge) swing(g.bolt, g.hinge, parts[0]! * BREAK.angle);
    else if (g.bolt) { g.bolt.rotation.z = ang; g.bolt.position.set(Math.sin(ang) * barrel, barrel - Math.cos(ang) * barrel, Math.max(0, parts[1]!) * travel); }
    if (g.mag) { const base = (g.mag.userData.base ??= g.mag.position.clone()) as THREE.Vector3; g.mag.position.set(base.x + parts[2]!, base.y + parts[3]!, base.z + parts[4]!); g.mag.rotation.set(parts[5]!, parts[6]!, parts[7]!); if (g.mag.userData.shy) g.mag.visible = !!s?.shows?.some(([a, b]) => t > a && t < b); }
    const { R, L } = this.want; this.reach(R, s?.right, t); this.reach(L, s?.left, t);
    if (p.move.at === "hook") mix(L, OUT_THERE, 0.8);
    if (g.stuff) this.stuff(g.stuff, act); if (g.breech) this.load(g, act); if (g.flint) this.drill(dt, g, act);
    if (g.toy) this.play(dt, g, act, cam, p);
    if (g.laser) this.beam.scale.z = 30 * (1 - ads * 0.9);
    // the finger comes off the trigger to run, and back on it to shoot
    const off2 = this.run.v; this.squeeze *= Math.exp(-16 * dt); if (!s || act.kind === "bolt" || act.kind === "draw") { R.curl[0]! += 0.16 * this.squeeze - 0.2 * off2; R.curl[1]! += 0.42 * this.squeeze - 0.36 * off2; R.curl[2]! += 0.2 * this.squeeze - 0.15 * off2; }
    this.finish(dt, cam, p, fresh && !still, g); this.was = { move: p.move.at, hidden };
  }

  /** The controller in both hands, up in front of you from below, with a thumb on the button. */
  private guide(dt: number, p: Player, g: GunModel, first: boolean) {
    const { controller: c } = this, { R, L } = this.want; if (c.root.parent !== this.holder) this.drop(); this.brought = Math.min(1, this.brought + dt / 0.3); const low = 1 - OUT(this.brought), T = shared.uTime.value, w = this.stride.v, a = p.gait; if (first) { this.nudge.rest(); this.tilt.rest(); }
    c.root.visible = true; g.root.visible = this.gone?.root === g.root; if (this.blade) this.blade.visible = false; if (this.stub) this.stub.visible = false; this.beam.scale.z = 0.001; const kp = this.nudge.step(dt), kr = this.tilt.step(dt);
    this.holder.position.set(Math.cos(a * 0.5) * 0.004 * w, -0.03 - 0.34 * low + Math.sin(a - 0.35) * 0.004 * w + p.dip * 0.04 - this.fall.v * 0.0016 + Math.sin(T * 1.4) * 0.0012, -0.335 + 0.05 * low).add(kp); this.holder.rotation.set(-0.1 - 0.8 * low + kr.x * 0.1 + Math.sin(T * 1.4 - 0.7) * 0.002, 0, Math.cos(a * 0.5 - 0.6) * 0.006 * w + kr.z * 0.1, "YXZ");
    if (c.holds) { copy(R, c.holds.R); copy(L, c.holds.L); R.curl[19]! += 0.14 * c.pressed; R.curl[20]! += 0.16 * c.pressed; }
  }
  /** It drops out of your hands and they go back to what they had. */
  private lower(g: GunModel) { this.away(0, true, this.controller.root); this.brought = 0; if (this.gone?.root !== this.controller.root) this.controller.root.visible = false; g.root.visible = !this.blade; if (this.blade) this.blade.visible = true; }

  /** Every way of moving, each on a glide of its own so none of them starts or stops with a jerk. */
  private stir(dt: number, cam: THREE.PerspectiveCamera, p: Player, ads: number, sprinting: boolean, hidden: boolean) {
    const at = p.move.at, inv = cam.quaternion.clone().invert(), speed = Math.hypot(p.vel.x, p.vel.z);
    this.run.step(dt, sprinting ? 1 : 0); this.stride.step(dt, p.bobAmp); this.low.step(dt, at === "slide" ? 1 : 0); this.climb.step(dt, at === "mantle" ? 1 : 0); this.wall.step(dt, at === "wall" ? THREE.MathUtils.clamp(cam.rotation.z * 9, -1, 1) : 0); this.fall.step(dt, p.airborne ? THREE.MathUtils.clamp(p.vel.y, -13, 14) : 0); this.dive.step(dt, at === "air" && speed > 9.5 ? Math.min(1, (speed - 9.5) / 3) : 0);
    // the gun has weight: speeding up, stopping and dodging all leave it a moment behind
    const dv = v().subVectors(p.vel, this.lastVel); this.lastVel.copy(p.vel); this.jerk.copy(dv); dv.applyQuaternion(inv); const loose = 1 - ads * 0.85, hop = 1 - ads, drop = Math.min(0, this.fall.v) * hop; if (dv.lengthSq() < 400) this.pos.push(clamp(-dv.x * 0.1, -0.5, 0.5) * loose, 0, clamp(-dv.z * 0.07, -0.4, 0.4) * loose);
    // the arms give as you land, more the further you fell
    if (!hidden && this.was.move === "air" && at !== "air") { this.nudge.push(0.02 * drop, 0.12 * drop, -0.03 * drop); this.tilt.push(0.9 * drop, 0, -0.5 * drop); }
    if (!hidden && this.was.move !== at) { if (at === "slide") { this.nudge.push(-0.25 * loose, -0.55 * loose, 0.4 * loose); this.tilt.push(-4 * loose, 0, 8 * loose); } else if (at === "air" && p.vel.y > 2) { this.nudge.push(0, -0.75 * hop, 0.15 * hop); this.tilt.push(-6 * hop, 0, 1.5 * hop); } else if (at === "wall") this.tilt.push(3 * loose, 0, -6 * loose * Math.sign(cam.rotation.z)); }
  }
  /** Where your legs put the gun. A stride is two steps: the gun swings across once and drops twice, just after each foot lands, and its lean follows the swing a little late, as anything with weight does. */
  private carry(p: Player, ads: number, pistol: boolean, at: THREE.Vector3, rot: THREE.Vector3, /** a heavy gun swings wider, unless you're aiming it */ heft: number) {
    const free = 1 - ease(ads), s = this.run.v * free, big = 1 + 0.6 * heft * free, w = this.stride.v * (1 - ads * 0.86) * big, g = p.gait, a = g * 0.5, T = shared.uTime.value, sin = Math.sin, cos = Math.cos;
    // a sine with a little of its octave falls quicker than it rises and has no corner anywhere
    const down = (lag: number) => sin(g - lag) + 0.14 * sin(2 * (g - lag) - 0.7), W = w * (1 - 0.35 * s), S = w * s;
    at.x += cos(a) * 0.0085 * W + cos(a) * 0.024 * S; at.y += down(0.35) * 0.0048 * W + down(0.35) * 0.0108 * S - 0.004 * W; at.z += sin(g - 0.9) * 0.0022 * W + sin(g - 1.1) * 0.009 * S;
    rot.x += down(0.95) * 0.006 * W + down(1.05) * 0.026 * S; rot.y += cos(a - 0.45) * -0.007 * W + cos(a - 0.5) * 0.05 * S; rot.z += cos(a - 0.6) * 0.013 * W + cos(a - 0.65) * 0.062 * S;
    if (pistol) { at.add(v(-0.03 * s, -0.045 * s, 0.05 * s)); rot.add(v(0.5 * s, 0.32 * s, 0.1 * s)); } else { /* carried across you with the muzzle up to the left. A short one is held higher, or you'd hardly see it */ const short = clamp((this.gun!.at.muzzle.z + 0.72) * 0.2, 0, 0.045); at.add(v(-0.06 * s, (short - 0.088) * s, -0.04 * s)); rot.add(v(0.2 * s, 1.05 * s, 0.1 * s)); }
    const low = this.low.v * free, fly = this.dive.v * free, wall = this.wall.v * free, climb = this.climb.v * free, y = this.fall.v * (1 - ads * 0.8);
    at.add(v(-0.045 * low, -0.004 * low, 0.028 * low)); rot.add(v(0.05 * low, 0.05 * low, 0.44 * low)); at.add(v(0.012 * fly, -0.02 * fly, -0.03 * fly)); rot.add(v(0.09 * fly, 0.05 * fly, -0.16 * fly)); at.add(v(-0.03 * wall, 0.012 * Math.abs(wall), 0.03 * Math.abs(wall))); rot.add(v(0.13 * Math.abs(wall), 0, -0.2 * wall)); at.add(v(0.03 * climb, -0.07 * climb, 0.05 * climb)); rot.add(v(-0.22 * climb, 0.25 * climb, 0.3 * climb));
    at.y += p.dip * 0.05 - y * 0.0026; rot.x += (y * 0.0055 + p.dip * 0.12) * free;
    // breathing, which never quite repeats
    const air = free * big; at.y += (sin(T * 1.5) * 0.0019 + sin(T * 0.67 + 1) * 0.0009) * air; at.x += sin(T * 0.83) * 0.0011 * air; rot.x += sin(T * 1.5 - 0.7) * 0.0034 * air; rot.z += sin(T * 0.71) * 0.0042 * air; rot.y += sin(T * 0.53 + 2) * 0.003 * air;
  }
  /** A hold as it is this instant, on whatever part it's on. */
  private find(name: Stop["hold"], out: Hold, right = false): Hold {
    if (name === "away") return copy(out, right ? AWAY_R : AWAY); const k = this.holds[name] ?? this.holds.fore; copy(out, k); if (k.on) { const rest = k.on.userData.still as THREE.Matrix4 | undefined; if (rest) { k.on.updateMatrix(); M.copy(rest).premultiply(k.on.matrix); Q.setFromRotationMatrix(M); if (k.knuckle) { const { at, share } = k.knuckle; Q.slerp(NOTURN, 1 - share); out.pos.sub(at).applyQuaternion(Q).add(at.clone().applyMatrix4(M)); } else out.pos.applyMatrix4(M); out.quat.premultiply(Q); } } return out;
  }
  /** Where a hand is on its way from one stop to the next. It opens as it lets go and closes as it arrives. */
  private reach(out: Hold, stops: Stop[] | undefined, t: number) {
    const rest = out === this.want.R ? "grip" : "fore"; if (!stops) { this.find(rest, out); return; }
    const n = stops.findIndex((s) => t < s.till), i = n < 0 ? stops.length - 1 : n, b = stops[i]!, a = stops[i - 1], put = (s: Stop, o: Hold) => { this.find(s.hold, o, rest === "grip"); if (s.off) o.pos.add(v(...s.off)); return o; };
    put(b, out); if (!a || t >= b.at) return; const was = put(a, TMP), u = clamp((t - a.till) / Math.max(1e-6, b.at - a.till), 0, 1), k = IO(u), wide = Math.sin(Math.PI * u) ** 2, shut = seg(u, 0.45, 1, IO), open = seg(u, 0, 0.4, IO), P = out.pos.clone(), q = out.quat.clone(), c = [...out.curl];
    out.pos.copy(was.pos).lerp(P, k); if (b.arc) out.pos.add(v(...b.arc).multiplyScalar(wide)); out.quat.copy(was.quat).slerp(q, IO(Math.min(1, u * 1.12))); for (let j = 0; j < JOINTS; j++) { const o = SHAPE.reach[j]!, from = was.curl[j]! + (o - was.curl[j]!) * open; out.curl[j] = from + (c[j]! - from) * shut; }
  }

  /** Puts the lever `open` from 0 to 1, which takes the block down with it, and the hammer where it was left. */
  private breech(g: GunModel, open: number, cocked: number) {
    const { lever, block, hammer, round } = g.breech!, rest = (block.userData.rest ??= block.position.clone()) as THREE.Vector3; lever.rotation.x = open * 1.15; block.position.copy(rest).add(v(0, -0.034 * ease(open), 0)); hammer.rotation.x = cocked * 0.62; round.visible = false;
  }
  /** A hand pinching something at a point on the gun. */
  private pinch(hand: "R" | "L", p: THREE.Vector3, quat: THREE.Quaternion): Hold { const tip = (this.tips[hand] ??= this.hands![hand].pinch(SHAPE.pinch)); return at(tip.clone().applyQuaternion(quat).negate().add(p), quat, SHAPE.pinch); }
  private tips: Partial<Record<"R" | "L", THREE.Vector3>> = {};
  /** Loading a single-shot: the right hand throws the lever while the left brings a cartridge up and thumbs it in, then the lever comes home and the hammer goes back. */
  private load(g: GunModel, act: GunAct) {
    if (act.kind !== "reload") { if (act.kind === "draw") this.cocked = 1; this.breech(g, 0, this.cocked); return; }
    const t = act.t, open = seg(t, 0.08, 0.2, OUT) * (1 - seg(t, 0.54, 0.68, SLAM)), cock = seg(t, 0.72, 0.79), { round, lever } = g.breech!; this.breech(g, open, (this.cocked = cock)); lever.updateMatrix(); void lever;
    const { R, L } = this.want, thumb = seg(t, 0.66, 0.725) * (1 - seg(t, 0.8, 0.88)); R.pos.add(v(0.008, 0.04, -0.004 + 0.016 * cock).multiplyScalar(thumb)); R.curl[16]! -= 0.35 * thumb * (1 - cock); for (let f = 1; f < 4; f++) { R.curl[f * 4]! -= 0.25 * open; }
    const chamber = g.root.getObjectByName("breech")!.position, away = seg(t, 0.04, 0.14) * (1 - seg(t, 0.2, 0.33, OUT)), hold = seg(t, 0.08, 0.2) * (1 - seg(t, 0.5, 0.64)), push = seg(t, 0.37, SEAT + 0.02, SLAM);
    const back = chamber.clone().add(v(-0.004, 0.012, 0.085).multiplyScalar(1 - push)).add(v(-0.1, -0.24, 0.1).multiplyScalar(away)); round.visible = t > 0.16 && t < 0.6 && open > 0.1; round.position.copy(back); round.rotation.set(-0.16 * (1 - push), 0, 0);
    mix(L, this.pinch("L", back.clone().add(v(-0.004, 0.004, 0.012)), facing([0.75, -0.45, -0.35], [0.35, 0.1, -1])), hold);
  }

  /** There's something in it to fire. */
  loaded = true;
  private rest({ what, load, lid }: NonNullable<GunModel["stuff"]>, there: boolean) { const at = (load.userData.rest ??= load.position.clone()) as THREE.Vector3; load.position.copy(at); load.rotation.set(0, 0, 0); load.visible = there && what !== "paint"; if (lid) lid.rotation.x = 0; return at; }
  /** Loading a silly gun. The left hand brings a potato up to the muzzle and shoves it down, then sprays the back end. Or it empties a pod of paintballs into the hopper. Or it drops another firework in the bottle and lights it. */
  private stuff(g: NonNullable<GunModel["stuff"]>, act: GunAct) {
    const home = this.rest(g, this.loaded), { what, load, lid } = g, { L } = this.want; if (act.kind !== "reload") return; const t = act.t, { take, up } = what === "firework" ? ROCKET : SPUD, away = 1 - seg(t, up[0], up[1], OUT), held = () => this.find("load", TMP);
    if (what === "potato") {
      const { push, go, spray } = SPUD, shove = seg(t, push[0], push[1], SLAM); load.visible = t > 0.08; load.position.copy(home).add(v(-0.16, -0.05, 0.32).multiplyScalar(away)).add(v(0, 0, -0.11).multiplyScalar(1 - shove)); load.rotation.set(0.5 * away, 1.2 * away, 0);
      mix(L, held(), seg(t, take[0], take[1]) * (1 - seg(t, go[0], go[1])));
      // then round to the back with the hairspray
      const back = seg(t, spray[0], spray[1]) * (1 - seg(t, spray[2], spray[3])); mix(L, at(v(-0.09, 0.075 + Math.sin(t * 90) * 0.003, 0.25), facing([0.7, 0, -0.7], [0.1, 0.95, 0.1]), SHAPE.fist), back); return;
    }
    if (what === "firework") {
      const { push, go, light } = ROCKET, shove = seg(t, push[0], push[1], SLAM); load.visible = t > 0.08; load.position.copy(home).add(v(-0.12, -0.24, 0.16).multiplyScalar(away)).add(v(0, 0, -0.17).multiplyScalar(1 - shove)); load.rotation.x = 0.7 * away;
      mix(L, held(), seg(t, take[0], take[1]) * (1 - seg(t, go[0], go[1]))); mix(L, this.pinch("L", home.clone().add(v(...ROCKET.fuse)), facing([0.8, 0.5, 0], [0.4, 0.2, -1])), seg(t, light[0], light[1]) * (1 - seg(t, light[2], light[3]))); return;
    }
    const { pour: p } = POD, pour = seg(t, p[0], p[1], OUT) * (1 - seg(t, p[2], p[3])); lid!.rotation.x = -POD.open * seg(t, POD.lid[0], POD.lid[1], OUT) * (1 - seg(t, POD.lid[2], POD.lid[3], SLAM)); load.visible = t > 0.1 && t < 0.62; load.position.copy(home).add(v(-0.16, -0.2, 0.05).multiplyScalar(1 - pour)).add(v(0, Math.sin(t * 70) * 0.004 * pour, 0)); load.rotation.set(0, 0, 0.9 * (1 - pour));
    mix(L, held(), seg(t, POD.take[0], POD.take[1]) * (1 - seg(t, POD.go[0], POD.go[1])));
  }

  private swing = new Spring(90, 2.2); private tube = { w: 0 };
  /** Working a BB gun. The right hand throws the lever, the thong swings from its ring, and an empty one is topped up out of a cardboard tube held over the little door. */
  private play(dt: number, g: GunModel, act: GunAct, cam: THREE.Camera, p: Player) {
    const { lever, thong, tube, stream, port } = g.toy!, open = act.kind === "bolt" ? seg(act.t, 0.02, 0.34, OUT) * (1 - seg(act.t, 0.5, 0.84, SLAM)) : 0, inv = this.holder.quaternion.clone().premultiply(this.root.quaternion).invert(), down = v(0, -1, 0).applyQuaternion(inv), dv = this.jerk.clone().applyQuaternion(cam.quaternion.clone().invert()); void p;
    lever.rotation.x = open * 0.95; if (dv.lengthSq() < 400) this.swing.push(-dv.x * 0.6, 0, -dv.z * 0.6); this.swing.push(0, 0, open * dt * 30); thong.quaternion.setFromUnitVectors(v(0, -1, 0), down.clone().add(this.swing.step(dt).clone().clampLength(0, 0.9)).normalize());
    const T = this.tube; T.w = act.kind === "reload" ? seg(act.t, 0.03, POUR[0]) * (1 - seg(act.t, POUR[1], 0.97)) : T.w * Math.exp(-15 * dt); const held = T.w; tube.visible = held > 0.05; stream.visible = act.kind === "reload" && act.t > POUR[0] && act.t < POUR[1]; if (!tube.visible) return;
    // the spout sits a little above the door, and the tube slopes up and away from it
    const mouth = port.position.clone().addScaledVector(down, -0.05), slope = v(0.72, -0.5, -0.48).applyQuaternion(inv.multiply(this.root.quaternion)).normalize(), spout = 0.053, away = v(-0.16, -0.26, 0.12).multiplyScalar(1 - held), wag = Math.sin(shared.uTime.value * 23) * 0.0016 * held;
    tube.quaternion.setFromUnitVectors(v(0, 0, -1), slope); tube.position.copy(mouth).addScaledVector(slope, -spout + wag).add(away);
    stream.position.copy(mouth).addScaledVector(down, (shared.uTime.value * 0.7) % 0.004); stream.quaternion.setFromUnitVectors(v(0, -1, 0), down); mix(this.want.L, this.find("load", TMP), held);
  }

  /** What a flintlock has to show for itself, from the game. */
  lock: Lock = { done: 1, lit: false, rod: "home" };
  private stand = { w: new Glide(19), at: stance(0) }; private lockwork = [1, 0]; private wrist = { w: new Glide(25), at: handAt(0), left: 0 };
  /** Follows the drill's stances, always gliding, so it can be picked up or dropped at any step. The bayonet goes in along the way you're looking. */
  private brace(dt: number, g: GunModel, act: GunAct, aimed: number, s: number, target: THREE.Vector3, rot: THREE.Vector3, bare: boolean, [open, close]: Knife["window"]) {
    // aiming, the muzzle comes up until the front sight stands level with the rear one. From the hip it swings in, or all that length would be hidden behind itself
    rot.x += aimed * (bare ? 0 : level(g)); rot.add(v(0.05, 0.14, 0).multiplyScalar((1 - aimed) * (1 - s))); target.add(v(0.02, 0, 0).multiplyScalar(1 - aimed));
    const S = this.stand, on = act.kind === "reload" && act.t < COCKED, k = 1 - Math.exp(-13 * dt); if (on) { const to = stance(act.t); if (S.w.v < 0.02) S.at = to; else S.at = S.at.map((v, i) => v + (to[i]! - v) * k); } S.w.step(dt, +on);
    const [x, y, z, a, b, c] = S.at as [number, number, number, number, number, number]; target.lerp(v(x, y, z), S.w.v); rot.lerp(v(a, b, c), S.w.v);
    if (act.kind === "lunge") { const back = Math.min(1, open / 0.17) * seg(act.t, 0, open + 0.02) * (1 - seg(act.t, open + 0.02, open + 0.16)), out = seg(act.t, open, open + 0.16) * (1 - seg(act.t, close, 0.95)); target.add(v(0, 0.02, 0.12).multiplyScalar(back)).add(v(-0.1, 0.06, -0.3).multiplyScalar(out)); rot.add(v(0.02, 0.05, 0.1).multiplyScalar(back)).add(v(-0.03, 0.02, -0.12).multiplyScalar(out)); }
  }
  private works({ hammer, frizzen, ramrod }: NonNullable<GunModel["flint"]>, cock: number, open: number, [along, lift, side, turn]: number[]) {
    hammer.rotation.x = -(1 - cock) * 0.84; frizzen.rotation.x = -open * 1.22; ramrod.rotation.y = turn!; ramrod.position.set(side! - Math.sin(turn!) * HALF, 0.05 + lift!, -along! - Math.cos(turn!) * HALF);
  }
  /** The right hand does everything, and the left slides up the barrel to hold it still. */
  private drill(dt: number, g: GunModel, act: GunAct) {
    const f = g.flint!, { done, lit, rod } = this.lock, on = act.kind === "reload" && act.t < COCKED, t = on ? act.t : done, A = this.lockwork, W = this.wrist, { R, L } = this.want;
    const to = lit ? [0, 1] : lockAt(t), k = 1 - Math.exp(-(lit ? 90 : 30) * dt); A[0]! += (to[0]! - A[0]!) * k; A[1]! += (to[1]! - A[1]!) * k;
    this.works(f, A[0]!, A[1]!, rodAt(rod === "barrel" || (!on && rodded(t)) ? 0.7 : on ? t : 0)); f.ramrod.visible = rod !== "gone" || t >= during("pour")[1];
    // a new one comes up from below
    if (on && rod === "gone" && t < 0.499) { const u = seg(t, 0.42, 0.499); f.ramrod.position.add(v(0.3, 0, 0.9).multiplyScalar(1 - u)); }
    const q = 1 - Math.exp(-24 * dt); W.w.step(dt, +on); if (on) { const a = handAt(t); if (W.w.v < 0.3) W.at = a; else W.at = W.at.map((v, i) => v + (a[i]! - v) * q); W.left += (steadyAt(t)[0]! - W.left) * q; } else W.left *= 1 - q;
    // the drill is written for a hand that lies on the gun the way the right one does at rest
    const [x, y, z, a, b, c] = W.at as [number, number, number, number, number, number], turn = new THREE.Quaternion().setFromEuler(new THREE.Euler(a, b, c)), G = this.holds.grip, busy = seg(t, 0.01, 0.05) * (1 - seg(t, 0.93, 0.955)), /* a whole fist round the ramrod */ rodding = seg(t, 0.38, 0.42) * (1 - seg(t, 0.8, 0.85)) * 0.92;
    const work = at(v(-0.008, -0.03, 0.066).negate().add(G.pos).applyQuaternion(turn).add(v(x, y, z)), turn.clone().multiply(G.quat), G.curl); for (let i = 0; i < JOINTS; i++) work.curl[i]! += (SHAPE.pinch[i]! + (SHAPE.fist[i]! - SHAPE.pinch[i]!) * rodding - work.curl[i]!) * busy; mix(R, work, W.w.v); L.pos.lerp(this.holds.fore.pos.clone().add(v(0, 0.02, -0.86)).sub(v(0, g.at.fore.y, g.at.fore.z)), W.left);
    f.round.visible = on && t > PAPER[0] && t < PAPER[1]; if (f.round.visible) { const tip = (this.tips.R ??= this.hands!.R.pinch(SHAPE.pinch)); f.round.position.copy(tip).applyQuaternion(R.quat).add(R.pos); f.round.quaternion.copy(R.quat); }
  }

  /** A fist round the handle, and three cuts that follow on from each other. */
  private knife(dt: number, p: Player, act: GunAct, look: { x: number; y: number }) {
    const back = this.shown === "karambit", pos = v(0.16, -0.17, -0.4).add(HELD[this.style].pos), rot = back ? v(0.12, 0.3, -0.55) : v(-0.05, 0.28, 0.3).add(HELD[this.style].rot), g = p.gait, a = g * 0.5, w = this.stride.v, s = this.run.v * w, low = this.low.v, T = shared.uTime.value;
    pos.add(v(Math.cos(a) * (0.013 + 0.022 * s) * w - 0.02 * s, (Math.sin(g - 0.35) + 0.2 * Math.sin(2 * g - 1.4)) * (0.008 + 0.011 * s) * w - 0.03 * s, 0.05 * s + Math.sin(a - 0.4) * 0.05 * s)); rot.x += 0.25 * s + Math.sin(a - 0.5) * 0.16 * s; rot.z += Math.cos(a - 0.6) * (0.07 + 0.08 * s) * w + 0.3 * low; rot.y += Math.cos(a - 0.4) * 0.05 * w;
    pos.y += p.dip * 0.05 - this.fall.v * 0.0026 + Math.sin(T * 1.5) * 0.002 - 0.02 * low; rot.x += this.fall.v * 0.004 + Math.sin(T * 1.5 - 0.7) * 0.006;
    if (act.kind === "draw") { const k = 1 - seg(act.t, 0, 0.8, OUT); pos.y -= 0.26 * k; pos.x += 0.05 * k; rot.x -= 1.3 * k; rot.z -= 0.5 * k; }
    const drank = this.drink; this.drink = this.style === "bottle" && act.kind === "reload" ? act.t : -1;
    if (this.drink >= 0) {
      // the wrist cocks the neck back by the shoulder and the arm whips it out to the right, the whole view rolling after it; the hand goes down to the hip, out of view, and rummages;
      // it comes up with a fresh bottle by its body, tips it back to the mouth, and brings it down to be flipped
      const t = this.drink, { wind: wd, toss: go, reach, rise, tip: tp, untip: ut } = SWIG, wind = seg(t, wd[0], wd[1], OUT) * (1 - seg(t, wd[1], go, IN)), whip = seg(t, wd[1] + 0.005, go + 0.01, IN) * (1 - seg(t, go + 0.02, reach[1], IO));
      pos.add(v(0.08, 0.15, 0.12).multiplyScalar(wind)).add(v(0.2, 0.06, -0.18).multiplyScalar(whip)); rot.add(v(0.95, -0.3, -0.45).multiplyScalar(wind)).add(v(-0.75, -0.55, -0.8).multiplyScalar(whip));
      if (drank < go && t >= go && !this.loaded) { this.nudge.push(1.6, 0.6, -1.4); this.tilt.push(-6, 0, -30); }
      const down = seg(t, reach[0], reach[1], IO) * (1 - seg(t, rise[0], rise[1], OUT)), lift = seg(t, rise[0], rise[1], OUT) * (1 - seg(t, SWIG.catch - 0.02, 0.99, IN)), tip = seg(t, tp[0], tp[1], IO) * (1 - seg(t, ut[0], ut[1], IO)), rummage = Math.sin(t * 150) * seg(t, reach[1], reach[1] + 0.01) * (1 - seg(t, rise[0] - 0.01, rise[0])), toss = Math.sin(Math.PI * seg(t, SWIG.flip[0], SWIG.flip[1], IO)), kick = seg(t, SWIG.catch - 0.02, SWIG.catch + 0.03, OUT) * (1 - seg(t, SWIG.catch + 0.03, 1));
      pos.y += -0.62 * down + 0.1 * lift + 0.04 * toss - 0.03 * kick + 0.012 * rummage; pos.x += 0.14 * down - 0.1 * lift; pos.z += 0.08 * down + 0.02 * lift; rot.x += 0.45 * lift + 1.0 * tip + 0.12 * kick - 0.5 * down; rot.z += -0.3 * lift * (1 - tip);
    }
    if (act.kind === "swing" && this.style !== "blade") {
      const S = SWUNG[this.style], [open, close] = this.cut, wind = Math.min(1, open / 0.17) * seg(act.t, 0, open + 0.02, OUT) * (1 - seg(act.t, open + 0.02, close - 0.12, IN)), cut = seg(act.t, open, close - 0.08, IN) * (1 - seg(act.t, close, 1));
      pos.add(S.windPos.clone().multiplyScalar(wind)).add(S.cutPos.clone().multiplyScalar(cut)); rot.add(S.windRot.clone().multiplyScalar(wind)).add(S.cutRot.clone().multiplyScalar(cut));
    } else if (act.kind === "swing") {
      const [open, close] = this.cut, wind = Math.min(1, open / 0.17) * seg(act.t, 0, open + 0.01, OUT) * (1 - seg(act.t, open + 0.01, open + 0.19, IN)), cut = seg(act.t, open, open + 0.23, IN) * (1 - seg(act.t, close, 1)), side = act.n % 2 ? -1 : 1;
      if (act.n % 3 === 2) { pos.add(v(0.02, -0.01, 0.1).multiplyScalar(wind)).add(v(-0.13, 0.06, -0.22).multiplyScalar(cut)); rot.add(v(back ? 0.3 : -0.3, 0.12, back ? 0.5 : -0.25).multiplyScalar(cut)); }
      else { pos.add(v(0.1 * side, 0.07, 0.04).multiplyScalar(wind)).add(v(side > 0 ? -0.26 : 0.03, side > 0 ? 0.0 : 0.07, -0.12).multiplyScalar(cut)); rot.add(v(0.12, -0.35 * side, -0.7 * side).multiplyScalar(wind)).add(v(-0.1, 0.4 * side, 1.25 * side).multiplyScalar(cut)); }
    }
    const lag = this.lag.step(dt, clamp(-look.y * 0.0022, -0.07, 0.07), clamp(-look.x * 0.0022, -0.09, 0.09)), kp = this.pos.step(dt), kr = this.rot.step(dt), np = this.nudge.step(dt), nr = this.tilt.step(dt);
    this.holder.position.copy(pos).add(kp).add(np).add(v(lag.y * 0.4, -lag.x * 0.3, 0)); this.holder.rotation.set(rot.x + (kr.x + nr.x) * 0.1 + lag.x, rot.y + lag.y, rot.z + nr.z * 0.1 - lag.y, "YXZ");
    const { R, L } = this.want; copy(R, FIST); if (this.drink >= 0) { const open = Math.max(seg(this.drink, SWIG.flip[0] - 0.02, SWIG.flip[0] + 0.05) * (1 - seg(this.drink, SWIG.catch - 0.06, SWIG.catch)), seg(this.drink, SWIG.toss - 0.004, SWIG.toss + 0.008) * (1 - seg(this.drink, SWIG.reach[0], SWIG.reach[1]))); for (let i = 0; i < JOINTS; i++) R.curl[i] = FIST.curl[i]! + (SHAPE.open[i]! - FIST.curl[i]!) * 0.7 * open; }
    const inv = this.holder.quaternion.clone().invert(); L.pos.set(-0.19, -0.205 - 0.05 * s - (act.kind === "swing" ? 0.13 * Math.sin(Math.PI * clamp(act.t, 0, 1)) : 0), -0.4).add(v(-Math.cos(a) * 0.02 * s, Math.sin(g) * 0.008 * w, -Math.sin(a - 0.4) * 0.06 * s)).sub(this.holder.position).applyQuaternion(inv); L.quat.copy(GUARD).premultiply(inv); for (let i = 0; i < JOINTS; i++) L.curl[i] = SHAPE.easy[i]! * 1.5;
  }

  /** The bottle, or what's left of it: swapped for its neck when it's broken, and while it's being drunk and flipped, turned end over end about the hand and caught by the neck. */
  private seatBottle(hand: THREE.Quaternion, dt: number) {
    const bottle = this.blade, stub = this.stub; if (!bottle || !stub || !this.hands) return;
    const t = this.drink, thrown = !this.loaded && t >= SWIG.toss && t < SWIG.swap;
    // the neck leaves the hand flying, tumbles up and away to the right and drops out of view; the fresh bottle is only shown once the hand is down out of view
    if (thrown) { if (!this.flung) { stub.updateWorldMatrix(true, false); this.root.attach(stub); this.flung = { vel: v(3.1, 2.5, -2.3), spin: v(21, 7, -26) }; } const f = this.flung; f.vel.y -= 9.8 * dt; stub.position.addScaledVector(f.vel, dt); stub.rotateX(f.spin.x * dt); stub.rotateY(f.spin.y * dt); stub.rotateZ(f.spin.z * dt); }
    else if (this.flung) { this.flung = null; this.hands.R.root.add(stub); stub.position.copy(bottle.position); stub.rotation.set(0, 0, Math.PI / 2); }
    const whole = this.loaded || t >= SWIG.swap; bottle.visible = whole; stub.visible = !whole && (t < 0 || thrown);
    if (t < 0) { bottle.position.set(0, -0.024, -0.034); bottle.rotation.set(0, 0, Math.PI / 2); return; }
    // held by its body until the flip, by its neck after: where on the bottle the hand is
    const body = 1 - seg(t, SWIG.catch - 0.08, SWIG.catch - 0.01), u = seg(t, SWIG.flip[0], SWIG.flip[1] - 0.02, IO), spin = (Math.PI + 3 * Math.PI * u) * FLIP.way;
    const q = new THREE.Quaternion().setFromAxisAngle(FLIP.axis.clone().applyQuaternion(hand.clone().invert()), spin).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)).multiply(new THREE.Quaternion().setFromAxisAngle(v(0, 0, 1), 0)));
    const grip = v(0, FLIP.body * body, 0).applyQuaternion(q); bottle.quaternion.copy(q); bottle.position.set(0, -0.024, -0.034).sub(grip);
  }

  /** Grenade arm, sleeves and the points effects are drawn from. */
  private finish(dt: number, cam: THREE.PerspectiveCamera, p: Player, cut: boolean, g?: GunModel) {
    const h = this.hands!, inv = this.holder.quaternion.clone().invert(), sm = this.hand, near = (a: Hold, s: Settle) => { const o = s.out; if (a.quat.x * o[3]! + a.quat.y * o[4]! + a.quat.z * o[5]! + a.quat.w * o[6]! < 0) a.quat.set(-a.quat.x, -a.quat.y, -a.quat.z, -a.quat.w); }, { R, L } = this.want, up = Math.max(ease(this.raise), 1 - seg(this.tossed, 0.16, 0.42)), out = seg(this.tossed, 0, 0.08, OUT) * (1 - seg(this.tossed, 0.08, 0.36));
    if (up > 0.001) { const thrown = this.pinned ? 0 : out; TMP.pos.set(-0.17 + 0.07 * thrown, -0.13 + 0.09 * thrown, -0.36 - 0.24 * thrown).sub(this.holder.position).applyQuaternion(inv); TMP.quat.setFromEuler(new THREE.Euler(-1.1 * thrown, 0.2 * thrown, 0)).multiply(COOK).premultiply(inv); for (let i = 0; i < JOINTS; i++) TMP.curl[i] = this.pinned ? BALL[i]! : SHAPE.open[i]!; mix(L, TMP, up); }
    if (this.calling > 0.001) {
      // held out flat over the ground while you choose, then it dips, turns over and draws the ice up, straining at the weight of it
      const { roll, up } = haul(this.calls ?? HAUL), T = shared.uTime.value, strain = roll * (1 - seg(up, 0.9, 1)) * 0.0035; TMP.pos.set(-0.2 + 0.03 * up + Math.sin(T * 67) * strain, -0.19 + 0.13 * up + Math.sin(T * 53 + 1) * strain, -0.43 + 0.07 * up).sub(this.holder.position).applyQuaternion(inv);
      TMP.quat.copy(OVER).slerp(UNDER, roll).premultiply(inv); for (let i = 0; i < JOINTS; i++) TMP.curl[i] = SHAPE.open[i]! + (HOOKED[i]! - SHAPE.open[i]!) * roll * 0.85; mix(L, TMP, this.calling);
    }
    if (this.sip >= 0 && this.pinned?.kind === "drink") {
      // up in front of you, a jolt as it cracks, then tipped back to your mouth until it's empty, and down again
      const s = this.sip, bring = seg(s, 0, 0.22), crack = Math.sin(Math.PI * seg(s, 0.22, 0.34)), back = seg(s, 0.34, 0.52) * (1 - seg(s, 0.86, 1));
      TMP.pos.set(-0.13 + 0.13 * back, -0.12 + 0.07 * back + 0.02 * crack, -0.33 + 0.04 * back).sub(this.holder.position).applyQuaternion(inv);
      TMP.quat.setFromEuler(new THREE.Euler(1.6 * back - 0.12 * crack, 0, 0.1 * crack)).multiply(COOK).premultiply(inv); for (let i = 0; i < JOINTS; i++) TMP.curl[i] = BALL[i]!; mix(L, TMP, bring);
    }
    const { up: comes, shut, ink, gone } = this.took; if (comes > 0.001) {
      // up open in front of you, then shut on it and drawn in
      const shake = shut * (1 - shut) * 4 + 0.35 * shut, T = shared.uTime.value; TMP.pos.set(-0.1 + 0.03 * shut + Math.sin(T * 61) * 0.0012 * shake, -0.075 - 0.035 * shut + Math.sin(T * 47 + 1) * 0.0012 * shake, -0.34 + 0.05 * shut).sub(this.holder.position).applyQuaternion(inv);
      TMP.quat.copy(CLAW).slerp(CLENCH, shut).premultiply(inv); for (let i = 0; i < JOINTS; i++) TMP.curl[i] = HOOKED[i]! + (SHAPE.fist[i]! - HOOKED[i]!) * shut; mix(L, TMP, comes);
    }
    if (!g && p.move.at === "hook") mix(L, TMP2.set(this.holder.position, inv), 1);
    const set = (a: Hold, s: Settle, glove: Glove, sleeve: THREE.Object3D, side: 1 | -1) => {
      near(a, s); const o = s.step(dt, [a.pos.x, a.pos.y, a.pos.z, a.quat.x, a.quat.y, a.quat.z, a.quat.w, ...a.curl], cut), { root } = glove; root.position.set(o[0]!, o[1]!, o[2]!); root.quaternion.set(o[3]!, o[4]!, o[5]!, o[6]!); glove.bend(o.subarray(7)); root.visible = sleeve.visible = true;
      // shoulder, then elbow, then wrist: the elbow hangs down and out, and goes the other way from the gun as you run
      const s1 = this.run.v * this.stride.v, sway = Math.sin(p.gait * 0.5 - 0.3) * 0.05 * s1 * side, wrist = glove.wrist.clone().applyQuaternion(root.quaternion).add(root.position), w = wrist.clone().applyQuaternion(this.holder.quaternion).add(this.holder.position), shoulder = v(0.21 * side, -0.27, 0.16 + sway), reach = shoulder.clone().sub(w), far = reach.length(), d = Math.min(far, 0.57), bend = Math.sqrt(Math.max(0, 0.285 ** 2 - (d / 2) ** 2)), pole = v(0.5 * side, -1, 0.1); reach.normalize(); pole.addScaledVector(reach, -pole.dot(reach)).normalize();
      const way = reach.multiplyScalar(d / 2).addScaledVector(pole, bend).normalize().applyQuaternion(inv).applyQuaternion(root.quaternion.clone().invert()), lies = glove.aim(way).applyQuaternion(root.quaternion);
      sleeve.position.copy(wrist).addScaledVector(lies, 0.045); /* reaching up a long barrel shows where the sleeve would end */ sleeve.scale.z = Math.max(1, (far * 1.15 + 0.12) / 0.36); sleeve.quaternion.setFromUnitVectors(v(0, 0, 1), lies);
    };
    set(R, sm.R, h.R, h.sleeveR, 1); set(L, sm.L, h.L, h.sleeveL, -1);
    if (this.style === "bottle" && !this.guiding) this.seatBottle(h.R.root.quaternion, dt);
    { this.holder.updateMatrix(); const hand = TMP.pos.set(0, 0.01, -0.03).applyQuaternion(h.L.root.quaternion).add(h.L.root.position).applyMatrix4(this.holder.matrix); this.murk.put(this.trip, hand, screen.tint); shared.uVmGone.value.set(hand.x, hand.y, hand.z, gone); shared.uVmInk.value.set(screen.tint.r, screen.tint.g, screen.tint.b, ink); }
    this.root.updateMatrixWorld(true);
    // the gun has its own lens; push its marker points through both so effects line up with the picture
    const mark = (o: THREE.Vector3, to: THREE.Vector3, depth: number) => { to.copy(o).applyMatrix4(this.holder.matrix); const s2 = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) / Math.tan(THREE.MathUtils.degToRad(this.cam.fov / 2)); to.set(to.x * s2 * depth, to.y * s2 * depth, to.z * depth).applyMatrix4(cam.matrixWorld); };
    this.holder.updateMatrix(); if (g) { mark(g.at.muzzle, this.muzzle, 1); mark(g.at.eject, this.eject, 1); if (g.flint) mark(g.flint.pan, this.pan, 1); if (g.laser) mark(g.laser, this.laser, 1); } mark(h.L.root.position, this.offHand, 1);
  }
}
