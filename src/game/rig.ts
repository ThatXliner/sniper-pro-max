import * as THREE from "three";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import type { Collision } from "../engine/world";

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
export interface HeldModel { root: THREE.Object3D; grip: "long" | "pistol" | "blade"; /** how far behind the middle the stock ends */ butt: number; fore: THREE.Vector3; muzzle: THREE.Vector3 }

export interface PoseInput {
  pos: THREE.Vector3; yaw: number; pitch: number;
  /** world velocity */
  vel: THREE.Vector3; phase: number; crouch: number; aim: number; recoil: number; air: number; flinch: number;
  /** 0 to 1: down on one hip with the legs out in front */ slide?: number; /** radians the whole body leans to its left, along a wall */ tilt?: number; /** 0 to 1: the left arm up a rope to `rope` */ reach?: number; rope?: THREE.Vector3;
}

const up = new THREE.Vector3(0, 1, 0);
const m1 = new THREE.Matrix4(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), t1 = V(), t2 = V(), t3 = V(), t4 = V(), t5 = V();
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

export class Rig {
  readonly root: THREE.Object3D;
  readonly j = Object.fromEntries(JOINTS.map((n) => [n, V()])) as Skeleton;
  /** follows the hands; what it holds is put there by `take` */
  readonly gun = new THREE.Group();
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
  private len: Record<string, number> = {};
  private hipsParentInv = new THREE.Matrix4();
  private rag: Ragdoll | null = null;

  constructor(src: THREE.Object3D) {
    this.root = SkeletonUtils.clone(src);
    this.root.updateMatrixWorld(true);
    this.root.traverse((o) => { if ((o as THREE.Bone).isBone) this.bones[o.name] = o as THREE.Bone; });
    for (const [n, b] of Object.entries(this.bones)) { this.restQ[n] = b.getWorldQuaternion(new THREE.Quaternion()); this.worldQ[n] = this.restQ[n]!.clone(); }
    const tip: Record<string, [number, number, number]> = { head: [0, 1.8, -0.01], footL: [-0.13, 0.03, -0.15], footR: [0.13, 0.03, -0.15] };
    for (const n of JOINTS) { const [b, end] = FROM[n]; if (end) this.rest[n].set(...tip[b]!); else this.bones[b]!.getWorldPosition(this.rest[n]); }
    for (const [b, a, c] of LIMBS) { this.restDir[b] = V().subVectors(this.rest[c], this.rest[a]).normalize(); this.len[b] = this.rest[a].distanceTo(this.rest[c]); }
    this.hipsParentInv.copy(this.bones.hips!.parent!.matrixWorld).invert();
    this.root.traverse((o) => { if (o instanceof THREE.SkinnedMesh) o.frustumCulled = false; });
  }

  /** Swaps what the hands hold. */
  take(m: HeldModel) { this.gun.clear(); this.gun.add(m.root); this.held = m; }
  setVisible(v: boolean) { this.root.visible = v; this.gun.visible = v; }
  /** Still on its way to the floor. */
  get falling() { return !!this.rag && !this.rag.still; }

  pose(p: PoseInput) {
    this.rag = null;
    const { j, rest } = this, sp = Math.hypot(p.vel.x, p.vel.z);
    const Y = q2.setFromAxisAngle(up, p.yaw).clone(), inv = Y.clone().invert();
    const low = p.slide ?? 0, lv = t1.set(p.vel.x, 0, p.vel.z).applyQuaternion(inv).clone(), dir = sp > 0.2 ? lv.clone().divideScalar(sp) : V();
    const run = Math.min(1, sp / 5.5), T = 0.68 - 0.2 * run, stride = sp * T * 0.5;
    const cyc = p.phase * Math.PI * 2;
    const drop = p.crouch * 0.4 + run * 0.045 + Math.abs(Math.sin(cyc)) * 0.035 * run - p.air * 0.02, down = drop + ((rest.pelvis.y - 0.3) - drop) * low;
    const lean = (-dir.z * run * 0.16 * (1 - p.aim * 0.4) + p.crouch * 0.24) * (1 - low) + dir.z * 0.55 * low, sway = Math.sin(cyc) * 0.022 * run;
    const world = (o: THREE.Vector3) => o.applyQuaternion(Y).add(p.pos);
    const L = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

    const pel = L(sway - dir.x * 0.03, rest.pelvis.y - down, p.crouch * 0.1);
    const spineLen = rest.chest.y - rest.pelvis.y, side = dir.x * run * 0.09;
    const ch = pel.clone().add(L(side * 0.5, Math.cos(lean) * spineLen, -Math.sin(lean) * spineLen));
    const nk = ch.clone().add(L(side * 0.4 - p.flinch * 0.05, 0.25 * Math.cos(lean * 1.3), -0.25 * Math.sin(lean * 1.3) + p.flinch * 0.1));
    const look = L(0, Math.sin(p.pitch), -Math.cos(p.pitch));
    const hd = nk.clone().add(L(p.aim * 0.03, 0.275, -0.035 - Math.sin(-p.pitch) * 0.05));
    // blade the chest toward the gun when aiming
    const twist = -0.42 * p.aim + Math.sin(cyc) * 0.12 * run * (1 - p.aim);
    const cq = new THREE.Quaternion().setFromAxisAngle(up, twist);
    const at = (r: THREE.Vector3) => L(r.x, 0, r.z).applyQuaternion(cq);
    const shY = rest.shL.y - rest.chest.y;
    const spine = nk.clone().sub(ch).normalize();
    const shL = ch.clone().addScaledVector(spine, shY).add(at(rest.shL)), shR = ch.clone().addScaledVector(spine, shY).add(at(rest.shR));

    const legs = [["L", -1, 0], ["R", 1, 0.5]] as const;
    for (const [s, sx, off] of legs) {
      const hip = j[`hip${s}`].set(pel.x + sx * 0.1, pel.y - 0.02, pel.z), f = (p.phase + off) % 1;
      const foot = j[`an${s}`];
      if (sp > 0.2) {
        const st = f < 0.5, u = st ? f * 2 : (f - 0.5) * 2;
        const k = st ? 0.5 - u : -0.5 + (u * u * (3 - 2 * u));
        const lift = st ? 0 : Math.sin(u * Math.PI) * (0.1 + 0.26 * run);
        foot.set(sx * (0.1 - 0.03 * run) + dir.x * k * stride * 2 * 0.5, 0.1 + lift, dir.z * k * stride * 2 * 0.5 + p.crouch * 0.05);
      } else foot.set(sx * 0.15, 0.1, sx * -0.14 - p.crouch * 0.12 * sx);
      if (p.air > 0) foot.lerp(L(sx * 0.13, 0.32 + (s === "L" ? 0.16 : 0), s === "L" ? -0.16 : 0.24), p.air);
      // one leg out ahead and the other tucked under it
      if (low) foot.lerp(L(pel.x + sx * 0.1 + dir.x * (s === "R" ? 0.86 : 0.42), s === "R" ? 0.13 : 0.1, pel.z + dir.z * (s === "R" ? 0.86 : 0.42)), low);
      ik(hip, foot, this.len[`thigh${s}`]!, this.len[`shin${s}`]!, L(sx * 0.18, low, -1), j[`kn${s}`]);
      const toe = Math.max(0, foot.y - 0.1) * 1.1;
      j[`to${s}`].set(foot.x + sx * 0.02, foot.y - 0.07 - toe * 0.25, foot.z - 0.17);
    }

    // a gun is shouldered when aiming and at a low ready when running; a pistol is held out in both hands, a knife low in one
    const { grip, butt, fore, muzzle } = this.held, aimDir = L(0.0, Math.sin(p.pitch), -Math.cos(p.pitch)), bob = Math.sin(cyc * 2) * 0.05;
    const gd = grip === "blade" ? L(0, 0.72, -0.7) : (grip === "pistol" ? L(-0.2, -0.75 + bob, -0.75) : L(-0.5, -0.42 + bob, -0.75)).normalize().lerp(aimDir, p.aim).normalize(), gunPos = shR.clone();
    if (grip === "long") gunPos.add(L(-0.05, -0.03, 0.02)).addScaledVector(gd, butt - p.recoil * 0.05).add(L(-0.02 * p.aim, -0.02 - 0.12 * (1 - p.aim), 0));
    else if (grip === "pistol") gunPos.add(L(-0.13, 0.03 - 0.2 * (1 - p.aim), 0)).addScaledVector(gd, 0.44 - p.recoil * 0.05);
    else gunPos.add(L(-0.02, -0.33 + bob * 0.5, -0.3 - Math.sin(cyc) * 0.12 * run));
    const gq = grip === "blade" ? new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.7, 0.25, 0.1)) : basis(L(0, 1, 0).addScaledVector(gd, -gd.y).normalize(), gd, new THREE.Quaternion());
    const on = (x: number, y: number, z: number) => L(x, y, z).applyQuaternion(gq).add(gunPos), reach = (this.len.upperArmL! + this.len.foreArmL!) * 0.97;
    if (grip === "long") {
      j.wrR.copy(on(0.03, -0.055, 0.13));
      // the support hand goes to the handguard, or cups a drum, or gets as far along the gun as the arm lets it
      const drum = fore.y < -0.1, x = drum ? -0.01 : -0.035, y = fore.y + (drum ? 0.015 : -0.025); let z = fore.z + (drum ? 0.02 : 0.07); j.wrL.copy(on(x, y, z)); for (let i = 0; i < 8 && j.wrL.distanceTo(shL) > reach; i++) j.wrL.copy(on(x, y, (z += 0.03)));
    } else if (grip === "pistol") { j.wrR.copy(on(0.015, -0.045, 0.08)); j.wrL.copy(on(-0.045, -0.06, 0.07)); }
    else { j.wrR.copy(gunPos).add(L(0.02, -0.02, 0.07)); j.wrL.copy(shL).add(L(-0.04, -0.4 - bob * 0.5, -0.2 + Math.sin(cyc) * 0.14 * run)); }
    if (p.reach && p.rope) j.wrL.lerp(p.rope.clone().sub(p.pos).applyQuaternion(inv).sub(shL).setLength(reach).add(shL), p.reach);
    ik(shR, j.wrR, this.len.upperArmR!, this.len.foreArmR!, L(0.65, -1, 0.35), j.elR); ik(shL, j.wrL, this.len.upperArmL!, this.len.foreArmL!, L(-0.5, -1, 0.1), j.elL);
    j.pelvis.copy(pel); j.chest.copy(ch); j.neck.copy(nk); j.head.copy(hd); j.shL.copy(shL); j.shR.copy(shR);
    if (p.tilt) Y.multiply(new THREE.Quaternion().setFromAxisAngle(L(0, 0, 1), p.tilt));
    for (const n of JOINTS) world(j[n]);
    this.fwd.copy(look).applyQuaternion(Y);
    const hipF = V().set(0, 0, -1).applyQuaternion(Y), chF = V().set(0, 0, -1).applyQuaternion(cq).applyQuaternion(Y);
    this.apply(hipF, chF, this.fwd);
    this.gun.position.copy(world(gunPos)); this.gun.quaternion.copy(Y).multiply(gq);
    this.muzzle.copy(muzzle).applyQuaternion(this.gun.quaternion).add(this.gun.position); this.breech.set(0, 0.04, -0.5).applyQuaternion(this.gun.quaternion).add(this.gun.position);
  }

  /** Turns joint positions into bone rotations. */
  private apply(hipF: THREE.Vector3, chF: THREE.Vector3, headF: THREE.Vector3) {
    const { j, rest, restQ, worldQ, bones } = this;
    const restF = t2.set(0, 0, -1).clone(), core = (bone: string, a: THREE.Vector3, b: THREE.Vector3, ra: THREE.Vector3, rb: THREE.Vector3, f: THREE.Vector3) => {
      const to = basis(V().subVectors(b, a), f, new THREE.Quaternion()), from = basis(V().subVectors(rb, ra), restF, new THREE.Quaternion());
      worldQ[bone]!.copy(to.multiply(from.invert())).multiply(restQ[bone]!);
    };
    core("hips", j.pelvis, j.chest, rest.pelvis, rest.chest, hipF);
    core("chest", j.chest, j.neck, rest.chest, rest.neck, chF);
    worldQ.spine!.copy(worldQ.hips!).multiply(q1.copy(restQ.hips!).invert()).slerp(worldQ.chest!.clone().multiply(q1.copy(restQ.chest!).invert()), 0.5).multiply(restQ.spine!);
    core("head", j.neck, j.head, rest.neck, rest.head, headF);
    for (const [b, a, c, par] of LIMBS) {
      const delta = q1.copy(worldQ[par]!).multiply(q2.copy(restQ[par]!).invert()).clone();
      const from = this.restDir[b]!.clone().applyQuaternion(delta), to = V().subVectors(j[c], j[a]).normalize();
      worldQ[b]!.setFromUnitVectors(from, to).multiply(delta).multiply(restQ[b]!);
    }
    for (const s of ["L", "R"]) worldQ[`hand${s}`]!.copy(worldQ[`foreArm${s}`]!).multiply(q1.copy(restQ[`foreArm${s}`]!).invert()).multiply(restQ[`hand${s}`]!);
    bones.hips!.position.copy(j.pelvis).applyMatrix4(this.hipsParentInv);
    for (const n of BONE_ORDER) {
      const b = bones[n]!, p = b.parent as THREE.Object3D, pq = worldQ[p.name] ?? p.getWorldQuaternion(new THREE.Quaternion());
      b.quaternion.copy(q1.copy(pq).invert().multiply(worldQ[n]!));
    }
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
    this.apply(hipF, chF, chF);
  }
}
const BONE_ORDER = ["hips", "spine", "chest", "head", "upperArmL", "foreArmL", "handL", "upperArmR", "foreArmR", "handR", "thighL", "shinL", "footL", "thighR", "shinR", "footR"];

/** Point-mass ragdoll. The points are the rig's own joints, so there is nothing to translate between living and dead. */
class Ragdoll {
  private prev: THREE.Vector3[]; private p: THREE.Vector3[];
  private links: [number, number, number, number][] = [];
  private asleep = 0;
  get still() { return this.asleep > 0.6; }
  constructor(j: Skeleton, vel: THREE.Vector3, hit: THREE.Vector3, impulse: THREE.Vector3) {
    this.p = JOINTS.map((n) => j[n]);
    this.prev = this.p.map((q) => {
      const w = Math.exp(-((q.distanceTo(hit) / 0.42) ** 2));
      return q.clone().addScaledVector(vel, -1 / 60).addScaledVector(impulse, (-w - 0.12) / 60);
    });
    const I = (n: Joint) => JOINTS.indexOf(n), link = (a: Joint, b: Joint, lo = 1, hi = 1) => { const d = j[a].distanceTo(j[b]); this.links.push([I(a), I(b), d * lo, d * hi]); };
    const rigid: [Joint, Joint][] = [["pelvis", "chest"], ["chest", "neck"], ["neck", "head"], ["neck", "shL"], ["neck", "shR"], ["shL", "shR"], ["chest", "shL"], ["chest", "shR"], ["shL", "elL"], ["elL", "wrL"], ["shR", "elR"], ["elR", "wrR"], ["pelvis", "hipL"], ["pelvis", "hipR"], ["hipL", "hipR"], ["chest", "hipL"], ["chest", "hipR"], ["hipL", "knL"], ["knL", "anL"], ["hipR", "knR"], ["knR", "anR"], ["anL", "toL"], ["anR", "toR"]];
    for (const [a, b] of rigid) link(a, b);
    link("pelvis", "neck", 0.86, 1.03); link("chest", "head", 0.85, 1.05); link("shL", "head", 0.8, 1.25); link("shR", "head", 0.8, 1.25);
    this.links.push([I("hipL"), I("anL"), 0.42, 0.86], [I("hipR"), I("anR"), 0.42, 0.86], [I("shL"), I("wrL"), 0.2, 0.52], [I("shR"), I("wrR"), 0.2, 0.52], [I("knL"), I("knR"), 0.13, 1.1], [I("toL"), I("knL"), 0.42, 0.56], [I("toR"), I("knR"), 0.42, 0.56], [I("wrL"), I("pelvis"), 0.18, 1.2], [I("wrR"), I("pelvis"), 0.18, 1.2]);
  }
  step(dt: number, world: Collision) {
    if (this.still) return;
    const h = Math.min(dt, 1 / 40), d = V(), n = V();
    let motion = 0;
    this.p.forEach((q, i) => {
      const o = this.prev[i]!;
      d.subVectors(q, o).multiplyScalar(0.988); d.y -= 16 * h * h;
      motion += d.lengthSq();
      if (d.length() > 0.6) d.setLength(0.6);
      o.copy(q);
      const L = d.length();
      if (L > 1e-5) {
        const r = 0.07, hit = world.cast(q, n.copy(d).divideScalar(L), L + r);
        if (hit) {
          q.copy(hit.point).addScaledVector(hit.normal, r);
          const slide = d.addScaledVector(hit.normal, -d.dot(hit.normal)).multiplyScalar(0.55);
          o.copy(q).sub(slide);
        } else q.add(d);
      }
    });
    for (let it = 0; it < 7; it++) for (const [a, b, lo, hi] of this.links) {
      const A = this.p[a]!, B = this.p[b]!, e = d.subVectors(B, A), L = e.length() || 1e-4, want = Math.min(hi, Math.max(lo, L));
      if (want === L) continue;
      e.multiplyScalar(((L - want) / L) * 0.5); A.add(e); B.sub(e);
    }
    this.p.forEach((q) => { const hit = world.cast(n.set(q.x, q.y + 0.4, q.z), d.set(0, -1, 0), 0.4 + 0.055); if (hit && hit.normal.y > 0.5) q.y = hit.point.y + 0.055; });
    this.asleep = motion < 0.00022 ? this.asleep + dt : 0;
  }
}
