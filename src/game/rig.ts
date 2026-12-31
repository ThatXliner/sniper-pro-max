import * as THREE from "three";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import type { Collision } from "../engine/world";
import type { Rifle } from "./config";
import { lowerLegs, shapesIn, showLegs, type Shapes } from "./bipod";
import { Gait, type Foot } from "./gait";
import { lineUp } from "./recoil";
import { SWIG } from "./melee";
import { BELLY, job, work, type Hand, type Job, type Load, type Prop } from "./handling";
import type { Act } from "./manner";
import { ARM, CHEST, HIP, LEG, PEL } from "./motion";

const V = () => new THREE.Vector3();
export const JOINTS = ["pelvis", "chest", "neck", "head", "shL", "elL", "wrL", "shR", "elR", "wrR", "hipL", "knL", "anL", "toL", "hipR", "knR", "anR", "toR"] as const;
export type Joint = (typeof JOINTS)[number];
export type Skeleton = Record<Joint, THREE.Vector3>;

/** joint -> bone it comes from (head end), or the tip of the last bone */
const FROM: Record<Joint, [string, boolean]> = {
  pelvis: ["hips", false], chest: ["chest", false], neck: ["head", false], head: ["head", true],
  shL: ["upperArmL", false], elL: ["foreArmL", false], wrL: ["handL", false], shR: ["upperArmR", false], elR: ["foreArmR", false], wrR: ["handR", false],
  hipL: ["thighL", false], knL: ["shinL", false], anL: ["footL", false], toL: ["footL", true], hipR: ["thighR", false], knR: ["shinR", false], anR: ["footR", false], toR: ["footR", true],
};
const LIMBS: [bone: string, a: Joint, b: Joint, parent: string][] = [
  ["upperArmL", "shL", "elL", "chest"], ["foreArmL", "elL", "wrL", "upperArmL"], ["upperArmR", "shR", "elR", "chest"], ["foreArmR", "elR", "wrR", "upperArmR"],
  ["thighL", "hipL", "knL", "hips"], ["shinL", "knL", "anL", "thighL"], ["footL", "anL", "toL", "shinL"], ["thighR", "hipR", "knR", "hips"], ["shinR", "knR", "anR", "thighR"], ["footR", "anR", "toR", "shinR"],
];
/** what a bullet can hit: two joints, a radius and the body zone */
export type Zone = "head" | "torso" | "limb";
export const HITBOX: [Joint, Joint, number, Zone][] = [
  ["neck", "head", 0.135, "head"], ["pelvis", "chest", 0.17, "torso"], ["chest", "neck", 0.17, "torso"], ["shL", "shR", 0.1, "torso"],
  ["shL", "elL", 0.07, "limb"], ["elL", "wrL", 0.06, "limb"], ["shR", "elR", 0.07, "limb"], ["elR", "wrR", 0.06, "limb"],
  ["hipL", "knL", 0.095, "limb"], ["knL", "anL", 0.075, "limb"], ["hipR", "knR", 0.095, "limb"], ["knR", "anR", 0.075, "limb"],
];

/** The soft spot: `up` metres above the neck and `out` in front of it, half `wide` across and half `high` tall. It only counts from in front. */
export const EYES = { up: 0.135, out: 0.13, wide: 0.045, high: 0.02, front: 0.6 };
/** Whether the line from `a` to `b` goes in at the eyes. */
export function eyed({ j, fwd }: Pick<Rig, "j" | "fwd">, a: THREE.Vector3, b: THREE.Vector3): boolean {
  const tall = V().subVectors(j.head, j.neck).normalize(), out = fwd.clone().addScaledVector(tall, -fwd.dot(tall)).normalize(), at = j.neck.clone().addScaledVector(tall, EYES.up).addScaledVector(out, EYES.out), d = V().subVectors(b, a).normalize(), into = -d.dot(out);
  if (into < EYES.front) return false;
  const off = a.clone().sub(at); off.addScaledVector(d, off.dot(out) / into); return Math.hypot(off.dot(V().crossVectors(tall, out)) / EYES.wide, off.dot(tall) / EYES.high) < 1;
}

/** A gun, pistol or knife as other people see it, in the space the first-person models use: muzzle toward -z, grip just behind the middle. */
export interface HeldModel { root: THREE.Object3D; grip: "long" | "pistol" | "blade"; /** how far behind the middle the stock ends */ butt: number; fore: THREE.Vector3; muzzle: THREE.Vector3; /** where what it fires goes in, if that isn't the muzzle */ feed?: THREE.Vector3; /** how it's worked and loaded */ gun?: Rifle }

export interface PoseInput {
  /** seconds since the last one. With Infinity it's put straight into the pose, however it stood before */ dt: number; pos: THREE.Vector3; yaw: number; pitch: number;
  /** world velocity */
  vel: THREE.Vector3; crouch: number; aim: number; recoil: number; air: number; flinch: number;
  /** 0 to 1: down on one hip with the legs out in front */ slide?: number; /** 0 to 1: flat out through the air */ dive?: number; /** 0 to 1: lying flat on the floor */ prone?: number; /** radians the whole body leans to its left, along a wall */ tilt?: number; /** 0 to 1: tipped forward over a ledge, on that hand */ climb?: number; /** where it was in its stride, 0 to 1, when that was written down */ phase?: number; /** 0 to 1: the left arm up to `rope`, a hook's end or a ledge */ reach?: number; rope?: THREE.Vector3;
  /** a bipod on the gun is down, so its legs swing down to stand */ braced?: boolean;
  /** what the hands are doing, how far through it they are and, for a slash, which one it is */ act?: Act; at?: number; n?: number; /** a bottle in the hand is down to its jagged neck */ broken?: boolean;
}

const up = new THREE.Vector3(0, 1, 0);
const m1 = new THREE.Matrix4(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), t1 = V(), t2 = V(), t3 = V(), t4 = V(), t5 = V();
/** Kept between calls, so that a pose leaves nothing behind to clear up. */
const Y = new THREE.Quaternion(), hipQ = new THREE.Quaternion(), backQ = new THREE.Quaternion(), chestQ = new THREE.Quaternion(), headQ = new THREE.Quaternion(), aimQ = new THREE.Quaternion(), restQ1 = new THREE.Quaternion(), look = V(), face = V(), dir = V(), to = V(), at = V(), a1 = V(), a2 = V(), a3 = V(), footUp = V(), ahead = V(), base = V(), push = V();
const smooth = (a: number, b: number, x: number) => THREE.MathUtils.smoothstep(x, a, b), { sin, cos, max, min } = Math;
/** A turn, given as an axis as long as its angle. */
const spin = (x: number, y: number, z: number, out: THREE.Quaternion) => { const L = Math.hypot(x, y, z); return L < 1e-6 ? out.identity() : out.setFromAxisAngle(t1.set(x / L, y / L, z / L), L); };
const basis = (d: THREE.Vector3, fwd: THREE.Vector3, out: THREE.Quaternion) => {
  const y = t3.copy(d).normalize(), x = t4.crossVectors(fwd, y).normalize(), z = t5.crossVectors(x, y).normalize();
  return out.setFromRotationMatrix(m1.makeBasis(x, y, z));
};

/** Two-bone IK. Writes the middle joint and clamps the end into reach. */
export function ik(a: THREE.Vector3, end: THREE.Vector3, l1: number, l2: number, pole: THREE.Vector3, mid: THREE.Vector3) {
  const d = t1.subVectors(end, a); let L = d.length();
  const max = (l1 + l2) * 0.998;
  if (L > max) { end.copy(a).addScaledVector(d, max / L); L = max; }
  if (L < 0.05) L = 0.05;
  d.normalize();
  const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L), h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  const p = t2.copy(pole).addScaledVector(d, -pole.dot(d)).normalize();
  mid.copy(a).addScaledVector(d, x).addScaledVector(p, h);
}

/** Pulls `end` in as a limb of length `l` gets close to straight, so that it never snaps out to full length. */
function ease(a: THREE.Vector3, end: THREE.Vector3, l: number, soft: number) { const L = end.distanceTo(a), slack = soft * l, knee = l * 0.998 - slack; if (L > knee) end.sub(a).multiplyScalar((knee + slack * (1 - Math.exp((knee - L) / slack))) / L).add(a); }

export class Rig {
  readonly root: THREE.Object3D;
  readonly j = Object.fromEntries(JOINTS.map((n) => [n, V()])) as Skeleton;
  /** follows the hands; what it holds is put there by `take` */
  readonly gun = new THREE.Group();
  /** follows the left hand: whatever it has hold of on its own, like a grenade or a can, is put in here by whoever knows */
  readonly palm = new THREE.Group();
  /** what's in the hands. Its shape is all the pose needs, so a server can do without one */
  private held: Omit<HeldModel, "root"> = { grip: "long", butt: 0.36, fore: new THREE.Vector3(0, 0, -0.27), muzzle: new THREE.Vector3(0, 0.05, -0.6) };
  readonly muzzle = V();
  /** where rounds start: short of a long barrel's end, so none begins on the far side of a wall */
  readonly breech = V();
  readonly fwd = V();
  private bones: Record<string, THREE.Bone> = {};
  private restQ: Record<string, THREE.Quaternion> = {};
  private restDir: Record<string, THREE.Vector3> = {};
  private rest = Object.fromEntries(JOINTS.map((n) => [n, V()])) as Skeleton;
  private worldQ: Record<string, THREE.Quaternion> = {};
  private len: Record<string, number> = {}; /** what turns a leg bone's own rest into one that runs straight */ private fix: Record<string, THREE.Quaternion> = {};
  private hipsParentInv = new THREE.Matrix4();
  private rag: Ragdoll | null = null;
  /** which way it has just been knocked, up to 1 long. The feet stay where they are and the rest leans */ readonly shove = V();

  constructor(src: THREE.Object3D) {
    this.root = SkeletonUtils.clone(src);
    this.root.updateMatrixWorld(true);
    this.root.traverse((o) => { if ((o as THREE.Bone).isBone) { this.bones[o.name] = o as THREE.Bone; /* nobody asks a bone for its angles, and working them out was a quarter of a pose */ (o.quaternion as THREE.Quaternion & { _onChange(f: () => void): void })._onChange(() => {}); } });
    for (const [n, b] of Object.entries(this.bones)) { this.restQ[n] = b.getWorldQuaternion(new THREE.Quaternion()); this.worldQ[n] = this.restQ[n]!.clone(); }
    const tip: Record<string, [number, number, number]> = { head: [0, 1.8, -0.01], footL: [-0.13, 0.03, -0.15], footR: [0.13, 0.03, -0.15] };
    for (const n of JOINTS) { const [b, end] = FROM[n]; if (end) this.rest[n].set(...tip[b]!); else this.bones[b]!.getWorldPosition(this.rest[n]); }
    for (const [b, a, c] of LIMBS) { this.restDir[b] = V().subVectors(this.rest[c], this.rest[a]).normalize(); this.len[b] = this.rest[a].distanceTo(this.rest[c]); }
    for (const [b, , , par] of LIMBS) if (par !== "chest" && !b.includes("Arm")) this.fix[b] = basis(this.restDir[b]!, b.startsWith("foot") ? up : AHEAD, new THREE.Quaternion()).invert().multiply(this.restQ[b]!);
    this.hipsParentInv.copy(this.bones.hips!.parent!.matrixWorld).invert();
    this.root.traverse((o) => { if (o instanceof THREE.SkinnedMesh) o.frustumCulled = false; });
  }
  /** Goes up whenever its bones turn, and how far it has been moved along as it stood, all told: what draws it needn't work out a body again that has only moved. */
  poses = 0; readonly drift = V();
  /** Moves the whole of it along as it stands, which costs next to nothing beside another pose. For a body of ordinary size. */
  carry(x: number, y: number, z: number) { this.drift.x += x; this.drift.y += y; this.drift.z += z; for (const n of JOINTS) { const p = this.j[n]; p.x += x; p.y += y; p.z += z; } const h = this.bones.hips!; h.position.copy(this.j.pelvis).divide(this.root.scale).applyMatrix4(this.hipsParentInv); }

  /** Swaps what the hands hold. */
  get holding(): HeldModel | null { const root = this.gun.children[0]; return root ? { ...this.held, root } : null; }
  take(m: HeldModel) { this.gun.clear(); this.gun.add(m.root); this.held = m; const whole = m.root.getObjectByName("whole"), neck = m.root.getObjectByName("neck"); this.glass = whole && neck ? { whole, neck } : null; this.kit = Object.fromEntries(KIT.map((n) => [n, m.root.getObjectByName(n)]).filter(([, o]) => o)); this.bipod = shapesIn(m.root); if (this.bipod) showLegs(this.bipod, this.down); }
  /** a bipod, if the gun has one, and how far down its legs are */ private bipod: Shapes | null = null; private down = 0;
  /** what a silly gun's reload shows, by name, if it has any */ private kit: Partial<Record<(typeof KIT)[number], THREE.Object3D>> = {};
  /** a bottle, whole and broken */ private glass: { whole: THREE.Object3D; neck: THREE.Object3D } | null = null; /** its neck in the air, thrown away */ private flung: { o: THREE.Object3D; vel: THREE.Vector3; spin: THREE.Vector3; t: number } | null = null; private swig = -1;
  /** Stands exactly as another one does. */
  mimic(r: Rig) { this.poses++; for (const n of BONE_ORDER) this.bones[n]!.quaternion.copy(r.bones[n]!.quaternion); this.bones.hips!.position.copy(r.bones.hips!.position); this.gun.position.copy(r.gun.position); this.gun.quaternion.copy(r.gun.quaternion); }
  setVisible(v: boolean) { this.root.visible = v; this.gun.visible = v; this.palm.visible = v; }
  /** Still on its way to the floor. */
  get falling() { return !!this.rag && !this.rag.still; }

  readonly gait = new Gait(); private posed = false; private was = V(); private sag = 0; private gunAt = V(); private gunQ = new THREE.Quaternion(); /** the way the right hand runs into its fist, as the body sees it */ private grip = new THREE.Vector3(0, 0, -1); private busy = job(); private bend = [new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 0, -1)] as const;
  pose(p: PoseInput) {
    const fresh = p.dt === Infinity || !!this.rag || !this.posed || this.was.distanceToSquared(p.pos) > 6, dt = fresh ? 0 : p.dt, { j, rest, gait } = this, r = gait.row; this.rag = null; this.posed = true; this.was.copy(p.pos); gait.update(p, dt, fresh); if (this.bipod) { const was = this.down; this.down = fresh ? +!!p.braced : lowerLegs(was, !!p.braced, dt); if (this.down !== was || fresh) showLegs(this.bipod, this.down); }
    const { aim } = p, knock = push.copy(this.shove), hard = min(1, knock.length()), flinch = p.flinch * (1 - hard), { air, slide, tilt, crouch } = gait.in, /* flat out, in the air or on the floor */ dive = max(gait.in.dive, gait.in.prone), sp = gait.go.length(), free = max(dive, min(1, slide + air * 0.8)), on = 1 - max(dive, min(1, slide + air)), k = (rate: number) => (fresh ? 1 : 1 - Math.exp(-rate * dt)); Y.setFromAxisAngle(up, p.yaw); knock.applyQuaternion(q1.copy(Y).invert());

    // ---- hips, back and head: the recorded motion, leaning into whatever the speed is doing
    const give = on * (1 - 0.6 * aim), lean = clamp(gait.drag.y, -4, 4) * 0.055 * give - 0.24 * crouch * (1 - slide), bank = -clamp(gait.drag.x, -4, 4) * 0.05 * give, busy = work(this.busy, p.act ?? "idle", p.at ?? 0, p.n ?? 0, this.held.grip === "long", this.held.muzzle, this.held.butt, this.held.gun, this.held.feed), calm = 1 - 0.7 * aim, over = p.climb ?? 0, breath = sin(gait.breath * 1.7) * 0.014 * (1 - gait.moving) * on;
    const still = 1 - gait.moving, strike = busy.drive * on; spin(r[PEL]! + lean * 0.45 - 0.3 * over, r[PEL + 1]! + busy.hips * on * (1 - 0.5 * gait.moving), r[PEL + 2]! * (1 - 0.4 * aim) + bank * 0.5 + tilt * 0.7, hipQ);
    spin(r[CHEST]! * (1 - 0.35 * aim * on) + lean - 0.45 * over + breath + (flinch * 0.16 + p.recoil * 0.05) * on + knock.z * TIP, r[CHEST + 1]! * calm + busy.twist - 0.42 * aim * (1 - dive) + flinch * 0.12, r[CHEST + 2]! * calm + bank + tilt * 0.9 - knock.x * TIP, chestQ); backQ.slerpQuaternions(hipQ, chestQ, 0.5);
    j.pelvis.set(r[HIP]! * (1 - 0.5 * aim), rest.pelvis.y + r[HIP + 1]! + gait.dip - 0.4 * crouch * (1 - slide) - 0.06 * Math.abs(strike), r[HIP + 2]! + 0.1 * crouch * (1 - slide) - 0.13 * strike * still);
    j.chest.set(0, rest.chest.y - rest.pelvis.y, 0).applyQuaternion(backQ).add(j.pelvis); j.neck.set(0, 0.25, 0).applyQuaternion(chestQ).add(j.chest);
    // a head stays where eyes can use it, and the hips move about under it
    const nod = lean * 1.3, run = min(1, sp / 5.5), steady = 1 - free, sx = (0.3 + 0.55 * aim) * steady, sy = (0.35 + 0.55 * aim) * steady, hx = -j.neck.x * sx, hy = (rest.pelvis.y - 0.4 * crouch - 0.055 * run + gait.dip * 0.6 + 0.56 * cos(nod) - j.neck.y) * sy, hz = (0.1 * crouch + 0.56 * sin(nod) - 0.09 * run * (1 - 0.4 * aim) * Math.sign(-gait.go.y || 1) - j.neck.z) * sx * 0.7;
    for (const n of ["pelvis", "chest", "neck"] as const) { j[n].x += hx; j[n].y += hy; j[n].z += hz; } if (hard) { j.pelvis.addScaledVector(knock, 0.02); j.chest.addScaledVector(knock, 0.035); j.neck.addScaledVector(knock, 0.05); }
    headQ.identity().slerp(chestQ, 0.12 * steady + 0.5 * free); j.head.set(0.03 * aim, 0.275 * cos(busy.tip), -0.035 + sin(p.pitch) * 0.05 + 0.275 * sin(busy.tip)).applyQuaternion(headQ).add(j.neck); look.set(0, sin(p.pitch), -cos(p.pitch)); face.set(0, sin(p.pitch + busy.tip), -cos(p.pitch + busy.tip)).applyQuaternion(Y);
    for (const s of ["shL", "shR"] as const) j[s].subVectors(rest[s], rest.chest).applyQuaternion(chestQ).add(j.chest); for (const s of ["hipL", "hipR"] as const) j[s].subVectors(rest[s], rest.pelvis).applyQuaternion(hipQ).add(j.pelvis);

    // ---- legs, from the hips to wherever the feet are. If one can't get there the hips come down to it
    const LL = this.len.thighL! + this.len.shinL!; let need = 0; gait.feet.forEach((f, i) => {
      const s = i ? "R" : "L", h = at.copy(j[`hip${s}`]).applyQuaternion(Y).add(p.pos), a = j[`an${s}`], short = () => { this.sole(f, a, j[`to${s}`]); return h.y - a.y - Math.sqrt(max(0.05, (LL * 0.978) ** 2 - (h.x - a.x) ** 2 - (h.z - a.z) ** 2)); };
      const own = f.pitch + /* the back heel comes up as the weight goes off it */ (i ? 0.75 * max(0, strike) * still : 0), late = f.down && gait.moving > 0.5 && (f.at.x - h.x) * p.vel.x + (f.at.z - h.z) * p.vel.z < 0 ? Math.asin(clamp(short() / BALL, 0, 0.95)) : 0; f.peel += (late - f.peel) * k(late > f.peel ? 40 : 14); f.pitch = own + f.peel; const n = short(); if (f.down) need = max(need, n);
    });
    this.sag += (need - this.sag) * k(need > this.sag ? 30 : 12); base.copy(p.pos); base.y -= DROP * (1 - Math.exp(-max(0, this.sag) / DROP)); const world = (o: THREE.Vector3) => o.applyQuaternion(Y).add(base);

    this.hold(p, fresh ? 0 : dt, fresh, sp);
    for (const n of UPPER) world(j[n]); world(this.gun.position.copy(this.gunAt)); this.gun.quaternion.copy(Y).multiply(this.gunQ);
    this.muzzle.copy(this.held.muzzle).applyQuaternion(this.gun.quaternion).add(this.gun.position); this.breech.set(0, 0.04, -0.5).applyQuaternion(this.gun.quaternion).add(this.gun.position); this.fwd.copy(look).applyQuaternion(Y);
    for (const q of [hipQ, chestQ, backQ, headQ]) q.premultiply(Y);
    this.worldQ.hips!.copy(hipQ).multiply(this.restQ.hips!); this.worldQ.spine!.copy(backQ).multiply(this.restQ.spine!); this.worldQ.chest!.copy(chestQ).multiply(this.restQ.chest!); this.core("head", j.neck, j.head, rest.neck, rest.head, face);
    for (const i of [0, 1] as const) {
      const s = i ? "R" : "L", o = LEG[i], foot = j[`an${s}`], was = a1.copy(foot); { /* a foot going past its own hip goes under it, or the knee would have to turn inside out */ const h = j[`hip${s}`], low = h.y + 0.4 - 0.76 * Math.exp(-((foot.x - h.x) ** 2 + (foot.z - h.z) ** 2) / 0.25); foot.y = min(foot.y, max(low, base.y + HIGH)); } const pole = dir.set(r[o + 3]!, r[o + 4]!, r[o + 5]!).applyQuaternion(Y); this.hinge(this.bend[i], pole, j[`hip${s}`], foot, fresh ? 9 : 15 * dt); ease(j[`hip${s}`], foot, LL, 0.03); ik(j[`hip${s}`], foot, this.len[`thigh${s}`]!, this.len[`shin${s}`]!, pole, j[`kn${s}`]); j[`to${s}`].add(foot).sub(was);
      this.sole(gait.feet[i]!, a2, a3); this.bone(`thigh${s}`, j[`hip${s}`], j[`kn${s}`], pole); this.bone(`shin${s}`, j[`kn${s}`], foot, pole); this.bone(`foot${s}`, foot, j[`to${s}`], footUp);
    }
    this.arms(); this.hands(busy); this.put(); this.bottle(p, busy, dt, fresh); this.stuff(busy.load, p.at ?? 0);
  }
  /** Both arms out in front with nothing in them, `k` of their length, the left one `skew` higher than the right, both thrown up and over by `swing`. For after `pose`, which has them on a gun. */
  grope(yaw: number, k: number, skew: number, swing = 0, wide = 0.06) {
    const { j, len } = this; Y.setFromAxisAngle(up, yaw);
    for (const s of ["L", "R"] as const) { const sh = j[`sh${s}`], side = Math.sign(this.rest[`sh${s}`].x), lift = s === "L" ? skew : -skew, L = (len[`upperArm${s}`]! + len[`foreArm${s}`]!) * k; j[`wr${s}`].set(side * wide, lift - 0.1 + swing * 1.3, -1).normalize().multiplyScalar(L).applyQuaternion(Y).add(sh); ik(sh, j[`wr${s}`], len[`upperArm${s}`]!, len[`foreArm${s}`]!, a1.set(side * 0.5, -1, 0.2).applyQuaternion(Y), j[`el${s}`]); }
    this.arms(); this.put();
  }
  /** One arm the way `out` to its own side, `up` and `ahead` say, `k` of its length. For after `pose`, with `arrange` once both are where they go. */
  swing(i: 0 | 1, yaw: number, out: number, height: number, ahead: number, k: number) {
    const { j, len } = this, s = i ? "R" : "L", sh = j[`sh${s}`], side = Math.sign(this.rest[`sh${s}`].x), a = len[`upperArm${s}`]!, f = len[`foreArm${s}`]!; Y.setFromAxisAngle(up, yaw);
    j[`wr${s}`].set(side * out, height, -ahead).normalize().multiplyScalar((a + f) * k).applyQuaternion(Y).add(sh); ik(sh, j[`wr${s}`], a, f, a1.set(side, -0.4, 0.3).applyQuaternion(Y), j[`el${s}`]);
  }
  /** One arm on its way from `from`, or from hanging, to a place in the world, `go` of the way there or as near as it gets. */
  reach(i: 0 | 1, yaw: number, to: THREE.Vector3, go: number, from?: THREE.Vector3) {
    const { j, len } = this, s = i ? "R" : "L", sh = j[`sh${s}`], side = Math.sign(this.rest[`sh${s}`].x), a = len[`upperArm${s}`]!, f = len[`foreArm${s}`]!; Y.setFromAxisAngle(up, yaw);
    a2.copy(to); if (from) a1.copy(from); else a1.set(side * 0.5, -0.1, -0.35).applyQuaternion(Y).add(sh); j[`wr${s}`].lerpVectors(a1, a2, go).sub(sh).clampLength(0.1, (a + f) * 0.995).add(sh); ik(sh, j[`wr${s}`], a, f, a3.set(side, -0.3, 0.3).applyQuaternion(Y), j[`el${s}`]);
  }
  /** Lays the arms and the bones along the joints as they are now. */
  arrange() { this.arms(); this.put(); }
  /** Closes the right fist round a blade's handle, and puts `palm` in the middle of the left one, tipped back as far as the job says. */
  private hands(busy: Job) {
    const { j, worldQ } = this, R = worldQ.handR!; if (this.held.grip === "blade") R.premultiply(q1.identity().slerp(q2.setFromUnitVectors(a1.set(0, 1, 0).applyQuaternion(R), a2.copy(this.grip).applyQuaternion(Y)), 1 - busy.right.off));
    this.palm.position.copy(j.wrL).addScaledVector(a1.set(0, 1, 0).applyQuaternion(worldQ.handL!), FIST); this.palm.quaternion.copy(Y).multiply(q1.setFromAxisAngle(a1.set(1, 0, 0), busy.sup));
  }
  /** What a silly gun has in it, and what the left fist has hold of for it, where the fist is. What pours runs on as `t` goes. */
  private stuff({ prop, lean, flow, lid, fed }: Load, t: number) {
    const k = this.kit; if (k.load) k.load.visible = fed; if (k.lid) k.lid.rotation.x = -lid;
    for (const n of PROPS) { const o = k[n]; if (!o || !(o.visible = n === prop)) continue; o.position.copy(this.palm.position).sub(this.gun.position).applyQuaternion(q1.copy(this.gun.quaternion).invert()); o.rotation.set(0, 0, lean); const f = o.getObjectByName("flow"); if (f) f.visible = flow; }
    for (const o of [k.balls, k.bbs]) if (o && (o.visible = flow)) o.position.copy(o.userData.at as THREE.Vector3).addScaledVector(o.userData.step as THREE.Vector3, -((t * 60) % 1));
  }
  /** Puts something in the left hand, held round its middle. */
  grasp(o: THREE.Object3D | null) { this.palm.clear(); if (o) { o.position.sub(new THREE.Box3().setFromObject(o).getCenter(V())); this.palm.add(o); } }
  /** A bottle shows its neck once it's broken, until that's been flung away and a fresh one taken; the neck flies on by itself till it hits the ground. */
  private bottle(p: PoseInput, busy: Job, dt: number, fresh: boolean) {
    const g = this.glass, f = this.flung, t = p.act === "reload" ? (p.at ?? 0) : -1, was = this.swig; this.swig = t;
    if (f && (fresh || (f.t += dt) > 2 || f.o.position.y < p.pos.y + 0.03)) { f.o.removeFromParent(); this.flung = null; } else if (f) { f.vel.y -= 9.8 * dt; f.o.position.addScaledVector(f.vel, dt); f.o.rotateX(f.spin.x * dt); f.o.rotateZ(f.spin.z * dt); }
    if (!g) return; const broken = t < 0 ? !!p.broken : t < SWIG.swap; g.neck.visible = broken && t < SWIG.toss; g.whole.visible = !broken; g.whole.position.y = -BELLY * busy.body;
    if (!fresh && was >= 0 && was < SWIG.toss && t >= SWIG.toss && this.gun.parent) { this.flung?.o.removeFromParent(); const o = g.neck.clone(); o.visible = true; o.position.copy(this.gun.position); o.quaternion.copy(this.gun.quaternion); this.gun.parent.add(o); this.flung = { o, vel: a1.set(3, 2.6, -1.4).applyQuaternion(Y).add(p.vel).clone(), spin: new THREE.Vector3(19, 0, -24), t: 0 }; }
  }
  /** Turns a knee round to where it should point no quicker than a leg can roll, whichever way the pose comes at it. `was` is kept as the body sees it. */
  private hinge(was: THREE.Vector3, pole: THREE.Vector3, hip: THREE.Vector3, foot: THREE.Vector3, most: number) {
    const leg = a2.subVectors(foot, hip).normalize(), want = pole.addScaledVector(leg, -pole.dot(leg)), old = a3.copy(was).applyQuaternion(Y); old.addScaledVector(leg, -old.dot(leg));
    if (want.lengthSq() < 1e-4) want.copy(old); want.normalize(); if (old.lengthSq() > 1e-4) { old.normalize(); const by = Math.atan2(leg.dot(t1.crossVectors(old, want)), old.dot(want)); if (Math.abs(by) > most) want.copy(old).applyAxisAngle(leg, Math.sign(by) * most); }
    was.copy(want).applyQuaternion(q2.copy(Y).invert());
  }
  /** The ankle and the toes of a foot, from where it belongs on the ground and how it's tipped. It rolls over the ball going up and over the heel coming down. */
  private sole(f: Foot, ankle: THREE.Vector3, toe: THREE.Vector3) {
    const s = sin(f.pitch), c = cos(f.pitch), x = -sin(f.yaw), z = -cos(f.yaw); ahead.set(x * c, -s, z * c); footUp.set(x * s, c, z * s); const pivot = (BALL + HEEL) * smooth(-0.12, 0.12, f.pitch) - HEEL;
    if (f.bank) footUp.applyAxisAngle(ahead, f.bank); ankle.set(f.at.x + x * pivot, f.at.y, f.at.z + z * pivot).addScaledVector(ahead, -pivot).addScaledVector(footUp, HIGH); toe.copy(ankle).addScaledVector(ahead, 0.17).addScaledVector(footUp, -0.07);
  }

  /** Where the gun is, and the hands on it: at the shoulder to aim, low when there's nobody about, across the chest at a run. A pistol or a knife leaves the arms free to swing. */
  private hold(p: PoseInput, dt: number, fresh: boolean, sp: number) {
    const { j, len, busy, held: { grip, butt, fore } } = this, aim = p.aim * (1 - busy.move), { air, slide, prone } = this.gait.in, dive = max(this.gait.in.dive, prone), r = this.gait.row, rush = max(smooth(3, 5.4, sp), min(1, air + slide + prone)) * (1 - aim), arm = (len.upperArmL! + len.foreArmL!) * 0.985, { shL, shR, wrL, wrR } = j;
    const aimed = to.set(0, sin(p.pitch), -cos(p.pitch)); if (p.recoil) aimed.y += p.recoil * 0.035;
    if (grip === "blade") dir.set(0, 0.72, -0.7); else { dir.set(grip === "pistol" ? -0.2 : -0.5, grip === "pistol" ? -0.75 : -0.42, -0.75).normalize(); if (rush) { a1.set(-0.62, 0.52, -0.6).lerp(a2.set(-0.3, 0.3, -0.9), slide).lerp(a2.set(-0.12, 1, -0.2), dive).normalize().applyQuaternion(chestQ); if (grip === "pistol") a1.set(-0.12, -0.25, -0.96).applyQuaternion(chestQ); dir.lerp(a1, rush).normalize(); } /* on the line of the shot by the time it goes true, then up to the eye */ dir.lerp(aimed, lineUp(aim, p.braced)).normalize(); } if (busy.move && grip !== "blade") dir.lerp(a1.copy(busy.dir).applyQuaternion(chestQ), busy.move).normalize();
    if (grip === "long") { at.copy(shR); a1.set(-0.05 - 0.02 * aim, -0.05 - 0.12 * (1 - aim), 0.02).addScaledVector(dir, butt - p.recoil * 0.05); if (rush) a1.lerp(a2.set(-0.09, -0.25, -0.23 + (r[ARM[1] + 2]! - r[ARM[0] + 2]!) * 0.13).lerp(a3.set(-0.02, -0.26, -0.26), slide).lerp(a3.set(-0.1, 0.22, -0.28), dive).applyQuaternion(chestQ), rush); at.add(a1); }
    else if (grip === "pistol") at.copy(shR).add(a1.set(-0.13, 0.03 - 0.2 * (1 - aim), 0)).addScaledVector(dir, 0.44 - p.recoil * 0.05); else at.copy(shR).add(a1.set(-0.02, -0.33, -0.3));
    if (busy.move) { at.lerp(a1.copy(busy.at).applyQuaternion(chestQ).add(shR), busy.move); /* a gun stood on its butt stands on the ground */ if (dir.y > 0.8) at.y = max(at.y, butt + 0.03); }
    if (grip === "blade") { aimQ.setFromEuler(BLADE); if (busy.move) aimQ.slerp(basis(a1.copy(busy.up), a2.copy(busy.dir).applyQuaternion(chestQ), restQ1).premultiply(q2.setFromAxisAngle(a3.set(0, 0, -1), busy.roll)), busy.move); } else basis(a1.set(0, 1, dir.y > 0.8 ? 1 : 0).addScaledVector(dir, -a1.dot(dir)).normalize(), dir, aimQ);
    if (busy.roll && grip !== "blade") aimQ.multiply(q2.setFromAxisAngle(a3.set(0, 0, -1), busy.roll));
    // free arms swing the way they were recorded
    const loose = grip === "long" ? 0 : grip === "blade" ? max(this.gait.moving, rush) * (1 - aim) * (1 - busy.move) : rush * (1 - busy.move), swing = (i: 0 | 1, out: THREE.Vector3) => out.set(r[ARM[i]]!, r[ARM[i] + 1]!, r[ARM[i] + 2]!).applyQuaternion(chestQ).add(i ? shR : shL);
    if (loose) { swing(1, a1); if (grip === "blade") a1.addScaledVector(a2.subVectors(a1, shR).normalize(), FIST); else a1.sub(a2.copy(PISTOL).applyQuaternion(aimQ)); at.lerp(a1, loose); }
    // it's heavy, so it follows the body a moment late. Not when it's aimed
    const hasty = p.act === "swing" || p.act === "lunge" || (p.act === "reload" && !!this.glass) ? 3 : 1, late = 1 - aim * aim, q = fresh ? 1 : 1 - Math.exp(-dt * 24 * hasty); this.gunAt.lerp(at, max(q, 1 - late)); this.gunQ.slerp(aimQ, max(fresh ? 1 : 1 - Math.exp(-dt * 17 * hasty), 1 - late));
    const spot = (x: number, y: number, z: number, out: THREE.Vector3) => out.set(x, y, z).applyQuaternion(this.gunQ).add(this.gunAt);
    // a hand can't let go of what it holds, so past the end of the arm the gun comes back with it
    const held = (wr: THREE.Vector3, by = wr) => { const L = a1.subVectors(by, shR).length(); if (L > arm) { a1.multiplyScalar(arm / L - 1); wr.add(a1); this.gunAt.add(a1); } }, R = busy.right;
    if (grip === "long") {
      // held by wherever the right hand has hold of it, when that's somewhere else on it
      spot(0.03, -0.055, 0.13, wrR); held(wrR, R.off ? spot(R.gun.x, R.gun.y, R.gun.z, a2).lerp(wrR, 1 - R.off * (1 - R.away)) : wrR); const drum = fore.y < -0.1, x = drum ? -0.01 : -0.035, y = fore.y + (drum ? 0.015 : -0.025), z = fore.z + (drum ? 0.02 : 0.07);
      // the support hand goes to the handguard, or cups a drum, or gets as far along the gun as the arm lets it
      const off = spot(x, y, z, wrL).sub(shL), way = a1.set(0, 0, 1).applyQuaternion(this.gunQ), near = -off.dot(way), back = near - Math.sqrt(max(0, near * near - off.lengthSq() + arm * arm)); wrL.add(shL).addScaledVector(way, clamp((back + Math.hypot(back, 0.02)) / 2, 0, 0.32));
    } else {
      if (grip === "pistol") wrR.copy(PISTOL).applyQuaternion(this.gunQ).add(this.gunAt);
      else {
        // a fist goes round a handle from whichever side the arm comes at it, so the wrist is short of it on the way from the shoulder. The way the blade was put breaks a tie
        const length = a1.set(0, 1, 0).applyQuaternion(this.gunQ), g = this.grip.subVectors(this.gunAt, shR); g.addScaledVector(length, -g.dot(length)).add(a2.set(0, 0, -0.05).applyQuaternion(this.gunQ)).normalize(); wrR.copy(this.gunAt).addScaledVector(g, -FIST);
      }
      held(wrR); if (grip === "pistol") spot(-0.045, -0.06, 0.07, wrL); else wrL.copy(shL).add(a1.set(-0.04, -0.4, -0.2)); if (loose) wrL.lerp(swing(0, a1), loose);
    }
    const put = (h: Hand, wr: THREE.Vector3, sh: THREE.Vector3) => { if (h.off) wr.lerp(spot(h.gun.x, h.gun.y, h.gun.z, a1).lerp(a2.copy(h.body).applyQuaternion(chestQ).add(sh), h.away), h.off); }; put(busy.right, wrR, shR); put(busy.left, wrL, shL);
    const brace = slide * (1 - aim) * (1 - busy.left.off); if (brace) wrL.lerp(a1.set(-0.44, 0.09, 0.42), brace);
    if (p.reach && p.rope) wrL.lerp(a1.copy(p.rope).sub(p.pos).applyQuaternion(q2.copy(Y).invert()).sub(shL).clampLength(0, arm).add(shL), p.reach);
    const pole = (i: 0 | 1, x: number, y: number, z: number, w: number) => dir.set(x, y, z).lerp(a1.set(r[ARM[i] + 3]!, r[ARM[i] + 4]!, r[ARM[i] + 5]!).applyQuaternion(chestQ), w);
    const left = () => ik(shL, wrL, len.upperArmL!, len.foreArmL!, pole(0, -0.5 - brace, -1 + brace, 0.1 + brace * 0.6, loose), j.elL); ik(shR, wrR, len.upperArmR!, len.foreArmR!, pole(1, 0.65, -1, 0.35, loose), j.elR); left();
    // something held in the fist is put where it's wanted by the fist's middle, a hand on from the wrist
    if (busy.load.prop && busy.left.off) { wrL.addScaledVector(a1.subVectors(wrL, j.elL).normalize(), -FIST * busy.left.off); left(); }
  }

  /** Turns a part of the back so it runs from `a` to `b` and faces `f`. */
  private core(bone: string, a: THREE.Vector3, b: THREE.Vector3, ra: THREE.Vector3, rb: THREE.Vector3, f: THREE.Vector3) { basis(a1.subVectors(b, a), f, this.worldQ[bone]!).multiply(basis(a1.subVectors(rb, ra), AHEAD, restQ1).invert()).multiply(this.restQ[bone]!); }
  /** Turns a leg bone to run from `a` to `b` with its front to `f`. */
  private bone(b: string, a: THREE.Vector3, c: THREE.Vector3, f: THREE.Vector3) { basis(a1.subVectors(c, a), f, this.worldQ[b]!).multiply(this.fix[b]!); }
  /** A limb turned the least it can be from where its parent left it. */
  private limb([b, a, c, par]: (typeof LIMBS)[number]) { const { j, restQ, worldQ } = this, delta = q1.copy(worldQ[par]!).multiply(q2.copy(restQ[par]!).invert()); a1.copy(this.restDir[b]!).applyQuaternion(delta); worldQ[b]!.setFromUnitVectors(a1, a2.subVectors(j[c], j[a]).normalize()).multiply(delta).multiply(restQ[b]!); }
  private arms() { for (let i = 0; i < 4; i++) this.limb(LIMBS[i]!); for (const [h, f] of HANDS) this.worldQ[h]!.copy(this.worldQ[f]!).multiply(q1.copy(this.restQ[f]!).invert()).multiply(this.restQ[h]!); }
  /** Hands the bones over to be drawn. */
  private put() {
    this.poses++; const { bones, worldQ } = this; bones.hips!.position.copy(this.j.pelvis).applyMatrix4(this.hipsParentInv);
    for (const n of BONE_ORDER) { const b = bones[n]!, p = b.parent as THREE.Object3D; b.quaternion.copy(q1.copy(worldQ[p.name] ?? p.getWorldQuaternion(q2)).invert().multiply(worldQ[n]!)); }
  }

  startRagdoll(vel: THREE.Vector3, hit: THREE.Vector3, impulse: THREE.Vector3) { this.rag = new Ragdoll(this.j, vel, hit, impulse); }

  stepRagdoll(dt: number, world: Collision) {
    if (!this.rag) return;
    this.rag.step(dt, world); this.drape();
  }
  /** Lies the way its joints say. */
  lay(joints: readonly THREE.Vector3[]) { this.rag = null; JOINTS.forEach((n, i) => this.j[n].copy(joints[i]!)); this.drape(); }
  private drape() {
    const { j } = this, r = t1.subVectors(j.shR, j.shL), hr = t2.subVectors(j.hipR, j.hipL);
    const spine = V().subVectors(j.neck, j.pelvis).normalize();
    const chF = V().crossVectors(spine, r).normalize(), hipF = V().crossVectors(spine, hr).normalize();
    if (chF.lengthSq() < 0.1) chF.set(0, 0, -1); if (hipF.lengthSq() < 0.1) hipF.copy(chF);
    const { rest, worldQ, restQ } = this;
    this.core("hips", j.pelvis, j.chest, rest.pelvis, rest.chest, hipF); this.core("chest", j.chest, j.neck, rest.chest, rest.neck, chF); this.core("head", j.neck, j.head, rest.neck, rest.head, chF);
    worldQ.spine!.copy(worldQ.hips!).multiply(q1.copy(restQ.hips!).invert()).slerp(q2.copy(worldQ.chest!).multiply(restQ1.copy(restQ.chest!).invert()), 0.5).multiply(restQ.spine!);
    for (let i = 4; i < LIMBS.length; i++) this.limb(LIMBS[i]!); this.arms(); this.put();
  }
}
const PROPS: readonly Prop[] = ["potato", "spray", "pod", "rocket", "lighter", "tube"], KIT = [...PROPS, "load", "lid", "balls", "bbs"] as const;
const UPPER = ["pelvis", "chest", "neck", "head", "shL", "elL", "wrL", "shR", "elR", "wrR", "hipL", "hipR"] as const, HANDS = [["handL", "foreArmL"], ["handR", "foreArmR"]] as const, AHEAD = new THREE.Vector3(0, 0, -1), clamp = THREE.MathUtils.clamp;
/** Radians a back goes over at the hardest knock. */
const TIP = 0.3;
/** The most a long reach pulls the body down, so that a head stays where it's being aimed at. */
const DROP = 0.05;
/** Metres from the ankle: down to the ground, on to the ball of the foot and back to the heel. */
const HIGH = 0.1, BALL = 0.13, HEEL = 0.065;
/** Where the right wrist is on a pistol, and how a knife is held. */
const PISTOL = new THREE.Vector3(0.015, -0.045, 0.08), BLADE = new THREE.Euler(-0.7, 0.25, 0.1);
/** Metres from a wrist to the middle of its fist, along the hand. */
const FIST = 0.05;
const BONE_ORDER = ["hips", "spine", "chest", "head", "upperArmL", "foreArmL", "handL", "upperArmR", "foreArmR", "handR", "thighL", "shinL", "footL", "thighR", "shinR", "footR"];

/** Pulls two joints from how far apart they were toward how far they end up. */
interface Muscle { a: number; b: number; from: number; to: number }
/** Seconds a dying body still holds itself, by where it was hit. Shot in the head there's nobody left to. */
const TONE: Record<Zone, number> = { head: 0.06, torso: 0.55, limb: 0.5 };
/** Seconds it takes to double up, how hard muscles pull (a second), and the longest step the body is worked out in. */
const FOLD = 0.22, PULL = 16, STEP = 1 / 60;
/** Point-mass ragdoll. The points are the rig's own joints, so there is nothing to translate between living and dead. For its first moments it isn't limp: it doubles up round a hit in the body, and a leg that's hit gives way under it. */
class Ragdoll {
  private prev: THREE.Vector3[]; private p: THREE.Vector3[];
  private links: [number, number, number, number][] = []; private muscles: Muscle[] = [];
  private asleep = 0; private t = 0; private tone: number; /** how long the step before was, since where a point was only says how fast it goes along with that */ private last = STEP;
  get still() { return this.asleep > 0.6; }
  constructor(j: Skeleton, vel: THREE.Vector3, hit: THREE.Vector3, impulse: THREE.Vector3) {
    this.p = JOINTS.map((n) => j[n]);
    this.prev = this.p.map((q) => {
      const w = Math.exp(-((q.distanceTo(hit) / 0.42) ** 2));
      return q.clone().addScaledVector(vel, -STEP).addScaledVector(impulse, (-w - 0.12) * STEP);
    });
    const I = (n: Joint) => JOINTS.indexOf(n), link = (a: Joint, b: Joint, lo = 1, hi = 1) => { const d = j[a].distanceTo(j[b]); this.links.push([I(a), I(b), d * lo, d * hi]); };
    const rigid: [Joint, Joint][] = [["pelvis", "chest"], ["chest", "neck"], ["neck", "head"], ["neck", "shL"], ["neck", "shR"], ["shL", "shR"], ["chest", "shL"], ["chest", "shR"], ["shL", "elL"], ["elL", "wrL"], ["shR", "elR"], ["elR", "wrR"], ["pelvis", "hipL"], ["pelvis", "hipR"], ["hipL", "hipR"], ["chest", "hipL"], ["chest", "hipR"], ["hipL", "knL"], ["knL", "anL"], ["hipR", "knR"], ["knR", "anR"], ["anL", "toL"], ["anR", "toR"]];
    for (const [a, b] of rigid) link(a, b);
    link("pelvis", "neck", 0.86, 1.03); link("chest", "head", 0.85, 1.05); link("shL", "head", 0.8, 1.25); link("shR", "head", 0.8, 1.25);
    this.links.push([I("hipL"), I("anL"), 0.42, 0.86], [I("hipR"), I("anR"), 0.42, 0.86], [I("shL"), I("wrL"), 0.2, 0.52], [I("shR"), I("wrR"), 0.2, 0.52], [I("knL"), I("knR"), 0.13, 1.1], [I("toL"), I("knL"), 0.42, 0.56], [I("toR"), I("knR"), 0.42, 0.56], [I("wrL"), I("pelvis"), 0.18, 1.2], [I("wrR"), I("pelvis"), 0.18, 1.2]);
    const [a, b, , zone] = HITBOX.reduce((best, h) => (off(j, h, hit) < off(j, best, hit) ? h : best)), pull = (x: Joint, y: Joint, share: number) => { const from = j[x].distanceTo(j[y]); this.muscles.push({ a: I(x), b: I(y), from, to: from * share }); }; this.tone = TONE[zone];
    if (zone === "torso") { for (const s of ["L", "R"] as const) { pull(`kn${s}`, "chest", 0.62); pull(`hip${s}`, `an${s}`, 0.8); pull(`wr${s}`, "chest", 0.7); } pull("head", "pelvis", 0.86); }
    else if (zone === "limb") for (const s of ["L", "R"] as const) { const its = a.endsWith(s) || b.endsWith(s); pull(`hip${s}`, `an${s}`, its && a !== `sh${s}` && a !== `el${s}` ? 0.55 : 0.97); pull(`wr${s}`, "chest", its && (a === `sh${s}` || a === `el${s}`) ? 0.55 : 1); }
  }
  /** However many frames go by, it falls the same. */
  step(dt: number, world: Collision) { const n = Math.ceil(Math.min(dt, 0.1) / STEP - 1e-6); for (let i = 0; i < n && !this.still; i++) this.move(Math.min(dt, 0.1) / n, world); }
  private move(h: number, world: Collision) {
    const d = V(), n = V(), keep = (h / this.last) * 0.988 ** (h / STEP); this.last = h; this.t += h;
    let motion = 0;
    this.p.forEach((q, i) => {
      const o = this.prev[i]!;
      d.subVectors(q, o).multiplyScalar(keep); motion += d.lengthSq() / (h * h); d.y -= 16 * h * h;
      if (d.length() > 36 * h) d.setLength(36 * h);
      o.copy(q);
      const L = d.length();
      if (L > 1e-5) {
        const r = 0.07, hit = world.cast(q, n.copy(d).divideScalar(L), L + r);
        if (hit) {
          // straight out of the surface and no further along it, or a body at rest would drag itself about
          q.add(d); q.addScaledVector(hit.normal, Math.max(0, r - n.subVectors(q, hit.point).dot(hit.normal)));
          const slide = d.addScaledVector(hit.normal, -d.dot(hit.normal)).multiplyScalar(0.55 ** (h / STEP));
          o.copy(q).sub(slide);
        } else q.add(d);
      }
    });
    const left = 1 - this.t / this.tone; if (left > 0) { const k = 1 - Math.exp(-PULL * Math.min(1, left * 2) * h), u = smooth(0, FOLD, this.t); for (const { a, b, from, to } of this.muscles) this.draw(a, b, from + (to - from) * u, k, d); }
    for (let it = 0; it < 7; it++) for (const [a, b, lo, hi] of this.links) { const L = this.p[a]!.distanceTo(this.p[b]!), want = Math.min(hi, Math.max(lo, L)); if (want !== L) this.draw(a, b, want, 1, d); }
    // what lies on the ground rubs along it, or a body would creep about for ever
    const rub = 1 - 0.8 ** (h / STEP); this.p.forEach((q, i) => { const hit = world.cast(n.set(q.x, q.y + 0.4, q.z), d.set(0, -1, 0), 0.4 + 0.055); if (hit && hit.normal.y > 0.5) { q.y = hit.point.y + 0.055; const o = this.prev[i]!; /* being lifted out of the floor is no push off it */ o.y = Math.max(o.y, q.y); o.x += (q.x - o.x) * rub; o.z += (q.z - o.z) * rub; } });
    this.asleep = motion < 0.8 ? this.asleep + h : 0;
  }
  /** Moves two points `k` of the way to `want` metres apart, each as much as the other. */
  private draw(a: number, b: number, want: number, k: number, d: THREE.Vector3) { const A = this.p[a]!, B = this.p[b]!, L = d.subVectors(B, A).length() || 1e-4; d.multiplyScalar(((L - want) / L) * 0.5 * k); A.add(d); B.sub(d); }
}
/** How far outside one part of a body a point is. */
const off = (j: Skeleton, [a, b, r]: (typeof HITBOX)[number], at: THREE.Vector3) => new THREE.Line3(j[a], j[b]).closestPointToPoint(at, true, V()).distanceTo(at) - r;
