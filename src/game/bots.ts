import * as THREE from "three";
import type { Collision } from "../engine/world";
import type { MapDef, Post } from "../world/kit";
import { noTags, segSeg, type Actor, type Hit } from "./actor";
import type { Bullets } from "./bullets";
import type { BotSkill } from "./config";
import type { Nav } from "./nav";
import { HITBOX, Rig, type Zone } from "./rig";

const NAMES = [
  ["mango_supply", "Dorian", "xX_toast_Xx", "PixelPilgrim", "lowkey_gary", "Sundial", "bread.exe", "Okonkwo", "mildly_salty", "NoScopeNora"],
  ["dusty_boots", "Velcro", "camper_steve", "HotGravel", "ur_mom_4k", "Bishop", "wallbang_me", "lag_wizard", "Tangerine", "sir_misses", "peekaboo", "Crouton"],
];
const GUN = { name: "Carbine", damage: { head: 1.5, torso: 1, limb: 0.8 } };
const MARK = { name: "Marksman rifle", damage: { head: 4.6, torso: 3.7, limb: 2.6 } };

type Brain =
  | { do: "travel"; path: THREE.Vector3[]; i: number; post: Post | null; stuck: number }
  | { do: "hide"; post: Post; until: number }
  | { do: "peek"; post: Post; until: number; left: number }
  | { do: "think" }
  | { do: "dead"; at: number };

export interface SquadHooks {
  shot(b: Bot, marksman: boolean): void;
  glint(b: Bot): void;
  step(b: Bot): void;
  smoked(a: THREE.Vector3, b: THREE.Vector3): boolean;
}

export class Bot implements Actor {
  readonly human = false; alive = false; hp = 100; kills = 0; deaths = 0; heads = 0;
  pos = new THREE.Vector3(0, -50, 0); vel = new THREE.Vector3(); yaw = 0; pitch = 0;
  brain: Brain = { do: "dead", at: -99 };
  target: Actor | null = null; seen = false; heat = 0; react = 0; burst = 0; nextShot = 0; charge = 0;
  aim = 0; crouch = 0; phase = Math.random(); recoil = 0; flinch = 0; strafe = 0; strafeAt = 0; stride = 0; lastSeen = -99; nextLook = Math.random();
  /** can't see until then */ blind = -9; /** running from a grenade */ flee: { from: THREE.Vector3; at: number; until: number } | null = null;
  fallen = new THREE.Vector3(); gunVel = new THREE.Vector3();
  constructor(readonly id: number, readonly name: string, readonly team: 0 | 1, readonly rig: Rig) { rig.setVisible(false); }
  head(o: THREE.Vector3) { return o.copy(this.rig.j.head).lerp(this.rig.j.neck, 0.45); }
  chest(o: THREE.Vector3) { return o.copy(this.rig.j.chest); }
  trace(a: THREE.Vector3, b: THREE.Vector3, slack: number) {
    const j = this.rig.j;
    if (segSeg(a, b, j.pelvis, j.head)[0] > 1.3) return null;
    let best: { zone: Zone; t: number; point: THREE.Vector3 } | null = null, rank = 9;
    // a round that clips both skull and shoulder counts as the skull
    for (const [p, q, r, zone] of HITBOX) { const [d, t] = segSeg(a, b, j[p], j[q]); if (d > r + (zone === "head" ? slack : slack * 0.5)) continue; const k = zone === "head" ? 0 : zone === "torso" ? 1 : 2; if (k < rank) { rank = k; best = { zone, t, point: a.clone().lerp(b, t) }; } }
    return best;
  }
  hurt(h: Hit) {
    if (!this.alive) return false;
    this.hp -= h.from.human ? h.damage : h.damage * 0.34; this.flinch = 1;
    if (this.hp > 0) return false;
    this.alive = false; this.deaths++;
    this.rig.startRagdoll(this.vel, h.point, h.dir.clone().multiplyScalar(h.from.human ? (h.zone === "head" ? 9 : 7) : 3).add(new THREE.Vector3(0, h.zone === "head" ? 1.6 : 0.8, 0)));
    this.gunVel.copy(this.vel).addScaledVector(h.dir, 1.5).add(new THREE.Vector3(Math.random() - 0.5, 2.4, Math.random() - 0.5));
    return true;
  }
}

/** Runs every bot, and quietly directs them so there is always somebody to shoot at. */
export class Squad {
  bots: Bot[] = [];
  /** Where the player was before blinking. Bots keep shooting at it for a moment. */
  decoy: { pos: THREE.Vector3; until: number } | null = null;
  /** Seconds added before they react to the player, from what is on the player's rifle. */
  notice = 0;
  private taken = new Map<Post, Bot>(); private now = 0; private quiet = 0; private pathBudget = 0;
  private e = new THREE.Vector3(); private h = new THREE.Vector3(); private d = new THREE.Vector3();
  constructor(private def: MapDef, private world: Collision, private nav: Nav, private skill: BotSkill, private player: Actor & { eye(o: THREE.Vector3): THREE.Vector3 }, private bullets: Bullets, private hooks: SquadHooks, makeRig: (team: 0 | 1) => Rig, allies: number) {
    for (let i = 0; i < skill.enemies; i++) this.bots.push(new Bot(100 + i, NAMES[1]![i % 12]!, 1, makeRig(1)));
    for (let i = 0; i < allies; i++) this.bots.push(new Bot(200 + i, NAMES[0]![i % 10]!, 0, makeRig(0)));
    this.bots.forEach((b, i) => (b.brain = { do: "dead", at: -9 + (i % 5) * 0.5 }));
  }
  get enemies() { return this.bots.filter((b) => b.team === 1); }

  private seenByPlayer(p: THREE.Vector3, lift = 1.5) { return this.world.clear(this.player.eye(this.e), this.h.set(p.x, p.y + lift, p.z)); }

  private spawn(b: Bot) {
    const pp = this.player.pos, side = b.team === 1 ? -1 : 1, spots = this.def.spawns[b.team].map((s) => new THREE.Vector3(...s));
    for (let i = 0; i < 10; i++) { const p = this.def.posts[Math.floor(Math.random() * this.def.posts.length)]!; spots.push(new THREE.Vector3(...p.cover)); }
    let best = spots[0]!, bs = -Infinity;
    for (const s of spots) {
      const d = s.distanceTo(pp); let v = -Math.abs(d - (b.team === 1 ? 44 : 14)) * 0.05 + Math.random() * 1.2;
      if (b.team === 1 && d < 20) v -= 6; if (this.seenByPlayer(s)) v -= b.team === 1 ? 9 : 2;
      v += Math.sign((s.z - pp.z) * side) * 1.6;
      for (const o of this.bots) if (o.alive && o.team !== b.team && o.pos.distanceTo(s) < 9) v -= 3;
      if (v > bs) { bs = v; best = s; }
    }
    const n = this.nav.nearest(best); if (n < 0) return;
    b.pos.set(this.nav.x[n]!, this.nav.y[n]!, this.nav.z[n]!); b.vel.set(0, 0, 0); b.hp = 100; b.alive = true; b.heat = 0; b.target = null; b.seen = false; b.crouch = 0; b.aim = 0; b.charge = 0; b.flinch = 0; b.blind = -9; b.flee = null;
    b.yaw = b.team === 1 ? Math.PI : 0; b.pitch = 0; b.brain = { do: "think" }; b.rig.setVisible(true);
  }

  private release(b: Bot) { for (const [p, o] of this.taken) if (o === b) this.taken.delete(p); }

  private plan(b: Bot) {
    this.release(b);
    const pp = this.player.pos, side = b.team === 1 ? -1 : 1, urgent = b.team === 1 && this.quiet > 2.5;
    if (Math.random() < (b.team === 1 ? 0.22 : 0.3) && !urgent) {
      const lane = this.def.lanes[Math.floor(Math.random() * this.def.lanes.length)]!, fwd = b.team === 1 ? [...lane].reverse() : lane;
      const goal = fwd.find((p) => (p[2] - b.pos.z) * -side > 14 + Math.random() * 16) ?? fwd.at(-1)!;
      const path = this.nav.path(b.pos, this.d.set(...goal)); if (path?.length) { b.brain = { do: "travel", path, i: 0, post: null, stuck: 0 }; return; }
    }
    let best: Post | null = null, bs = -Infinity;
    for (let i = 0; i < 16; i++) {
      const p = this.def.posts[Math.floor(Math.random() * this.def.posts.length)]!; if (this.taken.has(p)) continue;
      this.d.set(...p.peek); const dp = this.d.distanceTo(pp), db = this.d.distanceTo(b.pos);
      let v = Math.random() * 1.6 - db * 0.035;
      if (b.team === 1) { v += dp < 11 ? -5 : dp > 78 ? -2 : 0.6; if (this.seenByPlayer(this.d)) v += urgent ? 6 : 2.1; v += Math.sign((this.d.z - pp.z) * side) * 1.3; if (p.marksman && this.bots.filter((o) => o.brain.do !== "dead" && "post" in o.brain && o.brain.post?.marksman).length >= 2) v -= 9; }
      else { v += -Math.abs(this.d.z - pp.z) * 0.05 + (p.team === 0 ? 1 : 0); if (dp < 4) v -= 3; }
      if (v > bs) { bs = v; best = p; }
    }
    if (!best) return;
    const path = this.nav.path(b.pos, this.d.set(...best.cover)); if (!path) return;
    this.taken.set(best, b); b.brain = { do: "travel", path, i: 0, post: best, stuck: 0 };
  }

  update(dt: number) {
    this.now += dt; this.pathBudget = 2; this.quiet += dt;
    if (this.decoy && this.decoy.until < this.now) this.decoy = null;
    for (const b of this.bots) {
      if (!b.alive) {
        if (b.brain.do !== "dead") { this.release(b); b.brain = { do: "dead", at: this.now }; }
        const since = this.now - (b.brain as { at: number }).at;
        if (since < 6 && b.rig.root.visible) { b.rig.stepRagdoll(dt, this.world); this.dropGun(b, dt); }
        if (since > (b.team === 1 ? 2.4 : 3.2)) this.spawn(b);
        continue;
      }
      this.look(b, dt); this.act(b, dt); this.shoot(b, dt); this.animate(b, dt);
    }
  }
  /** A grenade landed here. Enemies close enough to notice run after a beat, slower ones too late. */
  scare(at: THREE.Vector3, radius: number, fuse: number) {
    for (const b of this.enemies) if (b.alive && this.now > b.blind && b.pos.distanceTo(at) < radius && this.world.clear(b.head(new THREE.Vector3()), at.clone().add(new THREE.Vector3(0, 0.25, 0)))) b.flee = { from: at.clone(), at: this.now + 0.35 + this.skill.react * (0.5 + Math.random() * 1.2), until: this.now + fuse };
  }
  blind(b: Bot, seconds: number) { b.blind = this.now + seconds; b.target = null; b.seen = false; b.heat = b.charge = 0; b.flee = null; }
  dropDecoy(p: THREE.Vector3) { this.decoy = { pos: p.clone(), until: this.now + 1.3 }; for (const b of this.bots) if (b.target?.human) b.heat *= 0.3; }

  private dropGun(b: Bot, dt: number) {
    const g = b.rig.gun; b.gunVel.y -= 14 * dt; const step = this.d.copy(b.gunVel).multiplyScalar(dt), L = step.length(); if (L < 1e-5) return;
    const hit = this.world.cast(g.position, this.e.copy(step).divideScalar(L), L + 0.05);
    if (hit) { b.gunVel.set(0, 0, 0); g.position.copy(hit.point).addScaledVector(hit.normal, 0.03); g.rotation.z = Math.PI / 2; } else { g.position.add(step); g.rotateX(dt * 3); g.rotateZ(dt * 2); }
  }

  private look(b: Bot, dt: number) {
    if (this.now < b.blind) { b.flinch = Math.max(b.flinch, 0.7); return; }
    b.nextLook -= dt;
    if (b.nextLook <= 0) {
      b.nextLook = 0.12 + Math.random() * 0.06;
      const eye = this.e.copy(b.rig.j.head), f = this.d.set(-Math.sin(b.yaw), 0, -Math.cos(b.yaw)).clone();
      let best: Actor | null = null, bs = Infinity;
      const consider = (a: Actor) => {
        if (!a.alive || a.team === b.team) return;
        const c = a.chest(new THREE.Vector3()), D = c.distanceTo(eye); if (D > 95) return;
        const dir = c.clone().sub(eye).normalize(); if (dir.dot(f) < -0.1 && b.target !== a && D > 7) return;
        const v = D * (a.human ? 0.8 : 1) - (a === b.target ? 8 : 0); if (v > bs) return;
        const hd = a.head(new THREE.Vector3());
        if (!this.world.clear(eye, hd) && !this.world.clear(eye, c)) return;
        if (this.hooks.smoked(eye, c)) return;
        bs = v; best = a;
      };
      consider(this.player); for (const o of this.bots) consider(o);
      const t = best as Actor | null;
      if (t && t !== b.target) { b.react = (this.skill.react + Math.random() * 0.35) * (b.team === 0 ? 1.3 : 1) + (t.human ? this.notice : 0); b.heat = 0; }
      b.seen = !!t; if (t) { b.target = t; b.lastSeen = this.now; } else if (this.now - b.lastSeen > 1.2) b.target = null;
    }
    if (b.team === 1 && this.quiet > 0 && this.seenByPlayer(b.pos, 1.6)) this.quiet = 0;
  }

  private act(b: Bot, dt: number) {
    const br = b.brain, want = new THREE.Vector3(); let speed = 0, crouch = 0;
    if (br.do === "think") { if (this.pathBudget-- > 0) this.plan(b); }
    else if (br.do === "travel") {
      const p = br.path[br.i];
      if (!p) { b.brain = br.post ? { do: "hide", post: br.post, until: this.now + 0.2 + Math.random() * 0.7 } : { do: "think" }; }
      else {
        want.subVectors(p, b.pos).setY(0); const L = want.length();
        if (L < 0.35) br.i++; else { want.divideScalar(L); speed = b.seen && b.react <= 0 ? 3.1 : 5.3; }
        br.stuck = b.vel.lengthSq() < 0.3 ? br.stuck + dt : 0; if (br.stuck > 1.1) b.brain = { do: "think" };
      }
    } else if (br.do === "hide") {
      const g = this.d.set(...br.post.cover); want.subVectors(g, b.pos).setY(0); const L = want.length(); if (L > 0.25) { want.divideScalar(L); speed = 3.4; }
      crouch = br.post.crouch ? 0.6 : 0;
      if (this.now > br.until) b.brain = { do: "peek", post: br.post, until: this.now + (1.5 + Math.random() * 1.5) * this.skill.peek, left: 1 + Math.floor(Math.random() * 3) };
    } else if (br.do === "peek") {
      const g = this.d.set(...br.post.peek); want.subVectors(g, b.pos).setY(0); const L = want.length();
      if (L > 0.22) { want.divideScalar(L); speed = 2.9; } else if (br.post.crouch) crouch = 0.75;
      if (this.now > br.until) b.brain = Math.random() < 0.3 ? { do: "think" } : { do: "hide", post: br.post, until: this.now + (0.5 + Math.random() * 1.0) / Math.sqrt(this.skill.peek) };
    }
    const blind = this.now < b.blind;
    if (blind) { speed *= 0.25; crouch = 0.5; } else if (b.flee) { if (this.now > b.flee.until) { b.flee = null; b.brain = { do: "think" }; } else if (this.now > b.flee.at) { want.subVectors(b.pos, b.flee.from).setY(0).normalize(); speed = 5.8; crouch = 0; } }
    for (const o of this.bots) if (o !== b && o.alive) { const dx = b.pos.x - o.pos.x, dz = b.pos.z - o.pos.z, d2 = dx * dx + dz * dz; if (d2 < 0.7 && d2 > 1e-4 && Math.abs(b.pos.y - o.pos.y) < 1) { const k = (0.7 - d2) * 1.6; want.x += dx * k; want.z += dz * k; speed = Math.max(speed, 1.2); } }
    const e = 1 - Math.exp(-9 * dt); b.vel.x += (want.x * speed - b.vel.x) * e; b.vel.z += (want.z * speed - b.vel.z) * e;
    const next = this.d.set(b.pos.x + b.vel.x * dt, b.pos.y, b.pos.z + b.vel.z * dt), y = this.nav.floor(next);
    if (y !== null) { b.pos.set(next.x, b.pos.y + (y - b.pos.y) * Math.min(1, 16 * dt), next.z); } else if (b.flee) { const s = b.pos.x * 7 + b.id; b.vel.set(Math.cos(s) * 3, 0, Math.sin(s) * 3); } else b.brain = { do: "think" };
    b.crouch += (crouch - b.crouch) * (1 - Math.exp(-8 * dt));
  }

  private shoot(b: Bot, dt: number) {
    const t = b.target, sp = Math.hypot(b.vel.x, b.vel.z); let ty: number, tp = 0; b.react -= dt; b.nextShot -= dt;
    const marks = b.brain.do === "peek" && !!b.brain.post.marksman;
    if (t && (b.seen || this.now - b.lastSeen < 0.8)) {
      const human = t.human && this.decoy, c = human ? this.h.copy(this.decoy!.pos).setY(this.decoy!.pos.y + 1.2) : t.chest(this.h), from = b.rig.j.chest;
      const speed = marks ? 260 : this.skill.bullet, lead = (c.distanceTo(from) / speed) * 0.6; if (!human) c.addScaledVector(t.vel, lead);
      const v = this.d.subVectors(c, from); ty = Math.atan2(-v.x, -v.z); tp = Math.atan2(v.y, Math.hypot(v.x, v.z));
      const still = 1 - Math.min(1, Math.hypot(t.vel.x, t.vel.z) / 7.5); b.heat = THREE.MathUtils.clamp(b.heat + ((still - 0.25) / this.skill.settle) * dt, 0, 1);
      b.aim += (1 - b.aim) * (1 - Math.exp(-10 * dt));
      const off = Math.abs(Math.atan2(Math.sin(ty - b.yaw), Math.cos(ty - b.yaw)));
      if (b.react <= 0 && b.seen && off < 0.16) {
        if (marks) { b.charge += dt; this.hooks.glint(b); if (b.charge > 1.25) { b.charge = -0.6; this.fire(b, true, 260); } }
        else if (b.nextShot <= 0) { if (b.burst <= 0) b.burst = 2 + Math.floor(Math.random() * 3); this.fire(b, false, speed); b.burst--; b.nextShot = b.burst > 0 ? 0.115 : 0.55 + Math.random() * 0.75; }
      }
    } else {
      b.charge = 0; b.heat = 0; ty = sp > 0.8 ? Math.atan2(-b.vel.x, -b.vel.z) : Math.atan2(-(this.player.pos.x - b.pos.x) * (b.team === 1 ? 1 : -0.2), b.team === 1 ? -(this.player.pos.z - b.pos.z) : 1);
      b.aim += ((b.brain.do === "peek" ? 0.85 : 0) - b.aim) * (1 - Math.exp(-6 * dt));
    }
    const dy = Math.atan2(Math.sin(ty - b.yaw), Math.cos(ty - b.yaw)); b.yaw += dy * (1 - Math.exp(-9 * dt)); b.pitch += (tp - b.pitch) * (1 - Math.exp(-9 * dt));
  }
  private fire(b: Bot, marks: boolean, speed: number) {
    const spread = THREE.MathUtils.degToRad(this.skill.aim * (marks ? 0.32 : 1 - 0.78 * b.heat) * (b.team === 0 ? 1.1 : 1) + 0.12), a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * spread;
    const aimAt = b.target!, c = this.decoy && aimAt.human ? this.decoy.pos.clone().setY(this.decoy.pos.y + 1.2) : aimAt.chest(new THREE.Vector3()).addScaledVector(aimAt.vel, (aimAt.pos.distanceTo(b.pos) / speed) * 0.6);
    const d = c.sub(b.rig.muzzle).normalize(), x = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, 1, 0)).normalize(), y = new THREE.Vector3().crossVectors(x, d);
    d.addScaledVector(x, Math.cos(a) * r).addScaledVector(y, Math.sin(a) * r).normalize();
    this.bullets.fire({ origin: b.rig.muzzle, muzzle: b.rig.muzzle, dir: d, speed, power: 0.4, from: b, gun: marks ? MARK : GUN, slack: 0, tags: noTags(), color: b.team === 1 ? 0xff5a3c : 0x59c8ff, mult: b.team === 1 ? this.skill.damage : 13 });
    b.recoil = 1; this.hooks.shot(b, marks);
  }
  private animate(b: Bot, dt: number) {
    const sp = Math.hypot(b.vel.x, b.vel.z), before = b.phase; b.phase = (b.phase + dt / (0.68 - 0.2 * Math.min(1, sp / 5.5))) % 1; if (sp < 0.3) b.phase = 0;
    if (sp > 1.5 && (b.phase < before || (before < 0.5 && b.phase >= 0.5))) this.hooks.step(b);
    b.recoil *= Math.exp(-14 * dt); b.flinch *= Math.exp(-7 * dt);
    b.rig.pose({ pos: b.pos, yaw: b.yaw, pitch: THREE.MathUtils.clamp(b.pitch, -0.9, 0.9), vel: b.vel, phase: b.phase, crouch: b.crouch, aim: b.aim, recoil: b.recoil, air: 0, flinch: b.flinch });
  }
}
