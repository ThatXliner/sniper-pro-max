import * as THREE from "three";
import type { Input } from "../engine/input";
import { newContact, type Collision } from "../engine/world";
import type { Legs } from "./config";

const G = 20, JUMP = 6.9, R = 0.34, STAND = 1.78, LOW = 1.0;
/** Slides, dives and hops can build speed up to TOP. STRAFE is how much sideways pull a turning hop may add. */
const TOP = 14.5, STRAFE = 1.4;
const WALK = 5.4, SPRINT = 8.3, CROUCH = 2.9, AIM = 3.7;
const up = new THREE.Vector3(0, 1, 0);

export type Move =
  | { at: "ground" }
  | { at: "air"; since: number; dived: boolean }
  | { at: "slide"; since: number }
  | { at: "wall"; since: number; n: THREE.Vector3; side: 1 | -1 }
  | { at: "mantle"; since: number; from: THREE.Vector3; to: THREE.Vector3; dur: number; exit: THREE.Vector3 }
  | { at: "hook"; since: number; to: THREE.Vector3; len: number };

export type MoveEvent = "jump" | "land" | "slide" | "dive" | "step" | "mantle" | "wall" | "hook" | "unhook" | "double" | "blink";

export class Player {
  pos = new THREE.Vector3();
  vel = new THREE.Vector3();
  yaw = 0; pitch = 0;
  move: Move = { at: "ground" };
  /** smoothed presentation values the camera and gun read */
  eye = 1.62; roll = 0; dip = 0; bob = 0; bobAmp = 0;
  legs: Legs = "classic";
  onEvent: (e: MoveEvent, power: number) => void = () => {};
  private c = newContact();
  private buffered = 0; private coyote = 0; private slideReady = 0; private jumps = 0; private wallLock = 0; private height = STAND; private stepAcc = 0; private dipV = 0;
  private lastWall = new THREE.Vector3();

  constructor(public world: Collision) {}

  get grounded() { return this.move.at === "ground" || this.move.at === "slide"; }
  get speed() { return Math.hypot(this.vel.x, this.vel.z); }
  get bodyHeight() { return this.height; }
  get airborne() { return this.move.at === "air" || this.move.at === "wall" || this.move.at === "hook"; }
  dir(out = new THREE.Vector3()) { return out.set(-Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch)); }
  eyePos(out = new THREE.Vector3()) { return out.set(this.pos.x, this.pos.y + this.eye, this.pos.z); }

  spawn(p: THREE.Vector3, yaw: number) { this.pos.copy(p); this.vel.set(0, 0, 0); this.yaw = yaw; this.pitch = 0; this.move = { at: "air", since: 0, dived: true }; this.height = STAND; this.eye = 1.62; }

  update(dt: number, inp: Input | null, aiming: number, mobility: number) {
    const steps = Math.max(1, Math.ceil(dt * 120)), h = dt / steps;
    const fwd = inp ? inp.axis("back", "forward") : 0, side = inp ? inp.axis("left", "right") : 0;
    const wish = new THREE.Vector3(side * Math.cos(this.yaw) - fwd * Math.sin(this.yaw), 0, -side * Math.sin(this.yaw) - fwd * Math.cos(this.yaw));
    if (wish.lengthSq() > 0) wish.normalize();
    const low = !!inp?.down.has("slide"), sprint = !!inp?.down.has("sprint") && fwd > 0 && aiming < 0.3;
    if (inp?.take("jump")) this.buffered = 0.13;
    const tapLow = !!inp?.take("slide");
    if (tapLow) this.lowTap(wish, sprint, mobility);
    for (let i = 0; i < steps; i++) this.step(h, wish, fwd, side, sprint, low, aiming, mobility, !!inp?.down.has("jump"));
    this.present(dt, side, aiming);
  }

  private lowTap(wish: THREE.Vector3, sprint: boolean, mob: number) {
    if (this.move.at === "ground" && this.speed > 4.6) this.startSlide(mob);
    else if (this.move.at === "air" && !this.move.dived && (sprint || this.speed > 5) && wish.lengthSq() > 0) {
      // the old "super jump": dive early in the jump and it carries you
      const early = this.move.since < 0.28;
      const s = this.speed; this.vel.addScaledVector(wish, 3.6 * mob); this.limit(Math.max(s, TOP * mob));
      this.vel.y = Math.max(this.vel.y, 0) + (early ? 2.7 : 1.2);
      this.move.dived = true; this.onEvent("dive", 1);
    }
  }
  private startSlide(mob: number) {
    const s = this.speed, fresh = this.slideReady <= 0;
    const to = fresh ? Math.max(s, Math.min(TOP * mob, Math.max(s + 2.6, 11.4 * mob))) : s;
    this.vel.x *= to / s; this.vel.z *= to / s;
    this.slideReady = 0.85; this.move = { at: "slide", since: 0 }; this.onEvent("slide", fresh ? 1 : 0.5);
  }
  private limit(top: number) { const s = this.speed; if (s > top) { this.vel.x *= top / s; this.vel.z *= top / s; } }
  private jump(vy = JUMP) { this.vel.y = vy; this.buffered = 0; this.coyote = 0; this.move = { at: "air", since: 0, dived: false }; this.onEvent("jump", 1); }

  private step(dt: number, wish: THREE.Vector3, fwd: number, side: number, sprint: boolean, low: boolean, aiming: number, mob: number, holdJump: boolean) {
    const { vel, pos, c } = this, m = this.move;
    this.buffered -= dt; this.coyote -= dt; this.slideReady -= dt; this.wallLock -= dt;
    if (m.at !== "ground") (m as { since: number }).since += dt;

    if (m.at === "mantle") {
      const t = Math.min(1, m.since / m.dur), y = Math.min(1, t * 1.45), xz = Math.max(0, (t - 0.32) / 0.68);
      pos.set(THREE.MathUtils.lerp(m.from.x, m.to.x, xz), THREE.MathUtils.lerp(m.from.y, m.to.y, 1 - (1 - y) ** 2), THREE.MathUtils.lerp(m.from.z, m.to.z, xz));
      if (t >= 1) { vel.copy(m.exit); this.move = { at: "ground" }; }
      return;
    }

    if (m.at === "ground") {
      const crouched = low || this.height < STAND - 0.3;
      const top = (crouched ? CROUCH : sprint ? SPRINT : THREE.MathUtils.lerp(WALK, AIM, aiming)) * mob;
      const over = this.speed > top + 0.5 && wish.lengthSq() > 0, k = over ? 4.5 : wish.lengthSq() ? 13 : 11, e = 1 - Math.exp(-k * dt);
      vel.x += (wish.x * top - vel.x) * e; vel.z += (wish.z * top - vel.z) * e;
      this.hug(dt);
      if (this.buffered > 0) this.jump();
    } else if (m.at === "slide") {
      const s = this.speed, drag = m.since < 0.22 ? 0.6 : 6.4;
      const slope = c.ground ? c.groundN.x * vel.x + c.groundN.z * vel.z : 0;
      const ns = Math.max(0, s - drag * dt + (slope > 0 ? 14 * slope / Math.max(s, 1) * dt : 0));
      if (s > 0.01) {
        vel.x *= ns / s; vel.z *= ns / s;
        const steer = 2.1 * dt; vel.x += wish.x * steer; vel.z += wish.z * steer;
      }
      this.hug(dt);
      if (this.buffered > 0) this.jump(JUMP * 1.02);
      else if (ns < 4 || (!low && m.since > 0.25)) this.move = { at: "ground" };
    } else if (m.at === "air") {
      const s = this.speed, along = vel.x * wish.x + vel.z * wish.z, pull = Math.min(24 * dt, STRAFE - along);
      // Pushing across your path while turning into it adds speed; pushing along it only steers.
      const gain = pull > 0 && along >= 0 && s < TOP * mob ? Math.min(TOP * mob, Math.sqrt(s * s + 2 * along * pull + pull * pull)) : s;
      const strafing = fwd === 0 && s > 7.2 * mob;
      vel.addScaledVector(wish, strafing ? Math.max(0, pull) : 24 * dt); this.limit(Math.max(gain, 7.2 * mob));
      const n = this.speed; if (strafing && n > 0.1 && n < s) { vel.x *= s / n; vel.z *= s / n; } // over-turning never costs speed
      vel.y -= G * (vel.y > 0 && !holdJump && !m.dived ? 1.35 : 1) * dt;
      if (this.buffered > 0 && this.coyote > 0) this.jump();
      else if (this.buffered > 0 && this.tryMantle(wish)) return;
      else if (this.buffered > 0 && this.legs === "flow" && this.jumps > 0 && m.since > 0.08) { this.jumps--; this.jump(JUMP * 0.95); vel.addScaledVector(wish, 1.6); this.onEvent("double", 1); }
      if (holdJump && fwd > 0 && vel.y < 3.5 && this.move.at === "air" && this.tryMantle(wish)) return;
    } else if (m.at === "wall") {
      vel.y += ((m.since < 0.25 ? 0.8 : -1.2) - vel.y) * (1 - Math.exp(-7 * dt)) - (m.since > 1.1 ? 9 * dt : 0);
      const along = new THREE.Vector3(vel.x, 0, vel.z).addScaledVector(m.n, -(vel.x * m.n.x + vel.z * m.n.z)); const want = Math.max(along.length(), 9.2 * mob);
      if (along.lengthSq() > 0.01) along.setLength(want);
      vel.x = along.x - m.n.x * 1.5; vel.z = along.z - m.n.z * 1.5;
      if (this.buffered > 0) {
        this.lastWall.copy(m.n); vel.x += m.n.x * 7.5; vel.z += m.n.z * 7.5; this.wallLock = 0.22; this.jumps = 1; this.jump(JUMP * 1.05);
      } else if (m.since > 1.6 || fwd <= 0) { this.wallLock = 0.35; this.move = { at: "air", since: 0.3, dived: false }; }
    } else {
      const to = new THREE.Vector3().subVectors(m.to, this.eyePos()), L = to.length(); to.divideScalar(L);
      vel.addScaledVector(to, 46 * dt); vel.addScaledVector(wish, 12 * dt); vel.y -= G * 0.35 * dt;
      const inward = vel.dot(to); if (inward < 0) vel.addScaledVector(to, -inward * Math.min(1, 6 * dt));
      vel.multiplyScalar(1 - 0.55 * dt); if (vel.length() > 21) vel.setLength(21);
      m.len = L;
      if (this.buffered > 0 || L < 2.1 || m.since > 2.6) { this.releaseHook(this.buffered > 0 || L < 2.1); }
    }

    const wantLow = low || this.move.at === "slide" || (this.move.at === "air" && (this.move as { dived: boolean }).dived && this.height < STAND);
    if (wantLow) this.height = Math.max(LOW, this.height - 6 * dt);
    else if (this.height < STAND) {
      const nh = Math.min(STAND, this.height + 5 * dt), o = new THREE.Vector3(pos.x, pos.y + this.height - 0.1, pos.z);
      if (!this.world.cast(o, up, nh - this.height + 0.12)) this.height = nh;
    }

    pos.addScaledVector(vel, dt);
    const wasGround = this.grounded, vy = vel.y;
    this.world.capsule(pos, R, this.height, c);
    if (c.ceil && vel.y > 0) vel.y = 0;
    if (c.wall) { const into = vel.x * c.wallN.x + vel.z * c.wallN.z; if (into < 0) { vel.x -= c.wallN.x * into; vel.z -= c.wallN.z * into; } }
    const rising = !this.grounded && vel.y > 1.5;
    if (!c.ground && wasGround && this.grounded && !rising) {
      const hit = this.world.cast(new THREE.Vector3(pos.x, pos.y + 0.3, pos.z), new THREE.Vector3(0, -1, 0), 0.72);
      if (hit && hit.normal.y > 0.64) { pos.y = hit.point.y; c.ground = true; c.groundN.copy(hit.normal); }
    }
    if (c.ground && !rising) {
      if (!this.grounded) {
        const dived = this.move.at === "air" && this.move.dived;
        const hop = this.buffered > 0 || (holdJump && this.speed > 4);
        this.dipV -= Math.min(3.2, -vy * 0.24) * (hop ? 0.4 : 1); this.jumps = 1; this.lastWall.set(0, 0, 0);
        this.onEvent("land", Math.min(1, -vy / 12));
        if ((low || dived) && this.speed > 5) this.startSlide(mob); else this.move = { at: "ground" };
        if (hop) { const s = this.speed, top = TOP * mob; if (s > top) this.limit(top + (s - top) * 0.85); this.jump(); }
      }
      vel.y = Math.max(vel.y, -2);
    } else if (this.grounded) { this.coyote = wasGround ? 0.1 : 0; vel.y = Math.min(vel.y, 1); this.move = { at: "air", since: 0.05, dived: false }; }

    if (this.legs === "flow" && this.move.at === "air" && this.wallLock <= 0 && fwd > 0 && vel.y < 5.5) this.tryWall(side);
    if (this.move.at === "wall") {
      const w = this.move, hit = this.world.cast(new THREE.Vector3(pos.x, pos.y + 1, pos.z), w.n.clone().negate(), R + 0.45);
      if (!hit || c.ground) { this.wallLock = 0.15; this.move = c.ground ? { at: "ground" } : { at: "air", since: 0.3, dived: false }; } else w.n.copy(hit.normal).setY(0).normalize();
    }
    if (this.grounded || this.move.at === "wall") {
      const s = this.speed;
      if (this.move.at !== "slide") { this.stepAcc += s * dt; this.bob += s * dt; }
      if (this.stepAcc > (sprint ? 2.5 : 2.0)) { this.stepAcc = 0; this.onEvent("step", Math.min(1, s / 8)); }
    }
  }

  /** Keeps ground velocity parallel to the slope so ramps neither slow you down nor launch you. */
  private hug(dt: number) {
    const { vel, c } = this;
    vel.y = c.ground ? -(c.groundN.x * vel.x + c.groundN.z * vel.z) / c.groundN.y - 0.6 : Math.min(vel.y, 0) - G * dt;
  }

  private tryWall(side: number) {
    if (this.speed < 5) return;
    const right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw)), o = new THREE.Vector3(this.pos.x, this.pos.y + 1.0, this.pos.z);
    for (const s of (side ? [side] : [1, -1]) as (1 | -1)[]) {
      const hit = this.world.cast(o, right.clone().multiplyScalar(s), R + 0.42);
      if (!hit || Math.abs(hit.normal.y) > 0.25 || hit.normal.dot(this.lastWall) > 0.9) continue;
      const floor = this.world.cast(o, new THREE.Vector3(0, -1, 0), 1.7);
      if (floor) continue;
      this.move = { at: "wall", since: 0, n: hit.normal.clone().setY(0).normalize(), side: s }; this.onEvent("wall", 1); return;
    }
  }

  private tryMantle(wish: THREE.Vector3): boolean {
    if (wish.lengthSq() === 0) return false;
    const { pos } = this, look = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); if (look.dot(wish) < 0.3) return false;
    let wall = null; for (const h of [0.5, 1.0, 1.5]) { wall = this.world.cast(new THREE.Vector3(pos.x, pos.y + h, pos.z), look, R + 0.5); if (wall) break; }
    if (!wall || Math.abs(wall.normal.y) > 0.4) return false;
    const over = new THREE.Vector3(wall.point.x, pos.y + 2.35, wall.point.z).addScaledVector(look, 0.32);
    if (this.world.cast(new THREE.Vector3(pos.x, over.y, pos.z), look, 1.6, 0, true)) return false;
    const top = this.world.cast(over, new THREE.Vector3(0, -1, 0), 2.35);
    if (!top || top.normal.y < 0.75) return false;
    const rise = top.point.y - pos.y; if (rise < 0.35 || rise > 2.25) return false;
    if (this.world.cast(new THREE.Vector3(top.point.x, top.point.y + 0.05, top.point.z), up, LOW)) return false;
    const to = top.point.clone(); to.y += 0.01;
    const exit = look.multiplyScalar(Math.max(4.6, Math.min(8, this.speed)));
    this.move = { at: "mantle", since: 0, from: pos.clone(), to, dur: 0.17 + rise * 0.09, exit }; this.buffered = 0; this.onEvent("mantle", rise / 2); return true;
  }

  hook(to: THREE.Vector3) { this.move = { at: "hook", since: 0, to, len: 0 }; this.vel.y = Math.max(this.vel.y, 3); this.onEvent("hook", 1); }
  releaseHook(boost: boolean) { if (this.move.at !== "hook") return; if (boost) this.vel.y = Math.max(this.vel.y, 0) + 5; this.buffered = 0; this.jumps = 1; this.move = { at: "air", since: 0.2, dived: false }; this.onEvent("unhook", 1); }

  /** Shifts the body up to `range` metres along the ground plane, stopping at walls. */
  blink(range: number): THREE.Vector3 {
    const from = this.pos.clone(), d = new THREE.Vector3(this.vel.x, 0, this.vel.z); if (d.lengthSq() < 1) d.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); d.normalize();
    const n = 40, probe = this.pos.clone(), t = newContact(); probe.y += 0.15;
    for (let i = 0; i < n; i++) {
      const next = probe.clone().addScaledVector(d, range / n); this.world.capsule(next, R, LOW, t);
      if (t.wall && next.distanceTo(probe) < (range / n) * 0.4) break;
      probe.copy(next); this.pos.copy(probe);
    }
    const s = Math.max(this.speed, 7); this.vel.set(d.x * s, Math.max(this.vel.y, 1), d.z * s);
    if (this.move.at === "hook" || this.move.at === "mantle" || this.move.at === "wall") this.move = { at: "air", since: 0.2, dived: false };
    this.onEvent("blink", 1); return from;
  }

  private present(dt: number, side: number, aiming: number) {
    const k = (r: number) => 1 - Math.exp(-r * dt);
    const slide = this.move.at === "slide" || (this.move.at === "air" && this.move.dived && this.height < STAND - 0.2);
    this.eye += ((this.height - 0.16) - this.eye) * k(16);
    const wallRoll = this.move.at === "wall" ? this.move.side * 0.19 : 0;
    this.roll += ((slide ? 0.05 : 0) + wallRoll - side * 0.012 * (1 - aiming) - this.roll) * k(9);
    this.dipV += (-this.dip * 190 - this.dipV * 19) * dt; this.dip += this.dipV * dt;
    this.bobAmp += ((this.move.at === "ground" ? Math.min(1, this.speed / 8) : 0) - this.bobAmp) * k(9);
  }
}
