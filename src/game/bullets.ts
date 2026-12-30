import * as THREE from "three";
import type { Block, Collision, RayHit } from "../engine/world";
import { surfaceOf } from "../world/surfaces";
import type { Actor, Hit, ShotTags } from "./actor";
import { kick, type Bells, type Met } from "./bells";
import type { Fixtures } from "./fixtures";
import type { Cracks } from "./cracks";
import type { LooseThings, Touch } from "./loose";
import { meets, type Crossing, type Sheet } from "./panes";
import type { Fx } from "./fx";
import { HEADFUL, fade, through, type Flight, type Rifle } from "./config";

type Gun = Pick<Rifle, "damage" | "name" | "falloff" | "pellets" | "bead" | "throws" | "power">;
/** What one round or pellet did to somebody. */
interface Blow { zone: Hit["zone"]; point: THREE.Vector3; dir: THREE.Vector3; /** how much of the gun's damage is left at this distance, after any walls */ share: number; distance: number; tags: ShotTags }
/** Everything out of one shotgun shell. The pellets fly and stop by themselves, but all that land on somebody add up to one hit. */
interface Shell { from: Actor; gun: Gun; blows: Map<Actor, Blow[]>; /** people hit so far */ bodies: number; /** pellets that met a wall */ knocks: number; /** has made its one sound going through its own side's ice */ cracked: boolean; /** went past your ear */ near: boolean }

/** Something solid enough to see in the air, and to stay where it lands. */
export interface Thrown { at(p: THREE.Vector3, d: THREE.Vector3): void; stick(p: THREE.Vector3, d: THREE.Vector3, /** the way the wall faces, or back the way it came, and whoever it landed on */ on: { n: THREE.Vector3; who: Actor | null }): void }

interface Bullet { p: THREE.Vector3; /** direction of the current step */ d: THREE.Vector3; v: THREE.Vector3; drop: number; power: number; /** how much of that went on walls */ spent: number; from: Actor; gun: Gun; /** the shell this pellet came out of */ shell: Shell | null; hitSlack: number; travelled: number; tags: ShotTags; seen: Set<number>; /** bells it has rung */ rung: Set<number>; /** panes it has been through */ glazed: Set<number>; /** lights and switches it has hit */ lit: Set<number>; /** it went through a lit window and into no wall yet, so it's inside a house in the distance and puts out nothing more */ indoors: boolean; /** how high the water lies that it went into, or -Infinity */ wet: number; /** its own side's ice it has been through */ thawed: Set<Block>; start: THREE.Vector3; color: number; near: boolean; /** a person's rifle round: leaves a trail and goes through things */ rifle: boolean; /** one of many, so it leaves only a glint */ light: boolean; /** trails smoke behind its streak */ wake: boolean; /** who it can hurt here, when not everyone */ only: ((a: Actor) => boolean) | null; visual: THREE.Vector3; /** how far the muzzle is from the eye that aimed it */ aside: THREE.Vector3; /** drawn instead of a trail. Goes through people, unless the gun `throws` it, and stops at the first wall */ thrown: Thrown | null; /** seconds in the air */ age: number; /** it moves the cloth it goes through */ stirs: boolean; /** which way it was sent, for one that wanders */ aim: THREE.Vector3; seed: number; /** a tracker writing down where it goes */ trace: { path: THREE.Vector3[]; done(): void } | null }

/** Moves a ball's velocity `v` on by `dt` seconds of drop, and sets `d` to the way the chord of that step points. Returns its speed along the chord. */
export function glide(v: THREE.Vector3, d: THREE.Vector3, drop: number, dt: number) { d.copy(v); d.y -= (drop * dt) / 2; v.y -= drop * dt; const pace = d.length(); d.divideScalar(pace || 1); return pace; }
/** The far side of what a round has just met, and what getting there costs it. Null when it's too deep for any gun. */
function punch(world: Collision, wall: RayHit, d: THREE.Vector3) { const back = world.cast(wall.point.clone().addScaledVector(d, 0.02), d, 2.5); if (!back) return null; const thick = back.distance + 0.02; return { point: back.point, thick, cost: thick / surfaceOf(wall.surface).soft }; }
/** The power a round needs to get from one point to another through whatever is between them, along the arc it would really fly. */
export function needed(world: Collision, from: THREE.Vector3, to: THREE.Vector3, r: Flight, /** whose side's ice it goes through */ team?: number): number {
  const D = from.distanceTo(to), time = D / r.velocity, steps = r.drop ? Math.ceil(D / 8) : 1, p = from.clone(), end = new THREE.Vector3(), d = new THREE.Vector3(); let sum = 0;
  for (let i = 1; i <= steps; i++) {
    const k = i / steps; end.lerpVectors(from, to, k); end.y += (r.drop * time * time * k * (1 - k)) / 2;
    let left = d.subVectors(end, p).length(); d.divideScalar(left);
    for (let wall; left > 1e-3 && (wall = world.cast(p, d, left, 0, false, team)); ) { const w = punch(world, wall, d); if (!w) return Infinity; sum += w.cost; p.copy(w.point).addScaledVector(d, 0.01); left -= wall.distance + w.thick + 0.01; }
    if (left > 0) p.copy(end);
  }
  return sum;
}

/** Which way a firework is going, `age` seconds after somebody lit it. Everyone who saw it leave works out the same path. */
export function wobble(aim: THREE.Vector3, seed: number, age: number) {
  const x = new THREE.Vector3().crossVectors(aim, Math.abs(aim.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize(), y = new THREE.Vector3().crossVectors(x, aim), k = 0.17 * Math.min(1, age * 2.5);
  return aim.clone().addScaledVector(x, k * (Math.sin(age * 9.5 + seed) + 0.35 * Math.sin(seed * 3))).addScaledVector(y, k * (0.8 * Math.cos(age * 7.7 + seed * 1.7) + 0.25 * Math.cos(seed * 5))).normalize();
}

/** What a ball keeps of its speed along a wall and away from it, and the slowest it still bounces, in m/s. */
const SLIDE = 0.75, SPRING = 0.5, SPENT = 6;
/** Metres past where a round was stopped that what it seems to have hit may be. */
const PAST = 0.8;
/** The gun power from which a round kicks dust, sparks and chips out of stone: the Intervention, Barrett and BFG. Everything else leaves a clean hole. */
const HEAVY = 6;

/** Where a shell's pellets go. They fill the circle evenly, so a good shot never slips through a gap in the middle, but it's turned a new way each time. */
export function fan(dir: THREE.Vector3, { count, cone }: NonNullable<Rifle["pellets"]>) {
  const x = new THREE.Vector3().crossVectors(dir, Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0)).normalize(), y = new THREE.Vector3().crossVectors(x, dir), wide = Math.tan(THREE.MathUtils.degToRad(cone)), turn = Math.random() * Math.PI * 2;
  return Array.from({ length: count }, (_, i) => { const a = turn + i * 2.4 + (Math.random() - 0.5) * 0.5, r = wide * Math.sqrt((i + Math.random()) / count); return dir.clone().addScaledVector(x, Math.cos(a) * r).addScaledVector(y, Math.sin(a) * r).normalize(); });
}

export interface BulletHooks {
  onHit(b: { from: Actor; tags: ShotTags; gun: Gun }, victim: Actor, zone: "head" | "torso" | "limb", point: THREE.Vector3, killed: boolean, distance: number): void;
  /** @param hard how hard it hit, as `kick` has it. Left out for what only taps */ onImpact(p: THREE.Vector3, kind: string, own: boolean, hard?: number): void;
  onNearMiss(p: THREE.Vector3, d: THREE.Vector3, speed: number): void;
  smokeOnLine(a: THREE.Vector3, b: THREE.Vector3): boolean;
  /** a round met something that isn't the map, with this much left in it at that distance */ onBlock?(b: Block, damage: number, from: Actor): void;
  /** a round has flown this far this frame. A shell's pellets go as one */ onFly?(from: THREE.Vector3, to: THREE.Vector3): void;
  /** the bells it can ring, and what to do when one is hit, `hard` as `kick` has it */ bells?: { list: Bells; onBell(m: Met, dir: THREE.Vector3, hard: number): void };
  /** the panes it can go through, whole or broken, and what to do when it does */ panes?: { list: readonly Sheet[]; onPane(c: Crossing, dir: THREE.Vector3, hard: number, from: Actor): void };
  /** the lights it can put out and the switches it can press */ fixtures?: Pick<Fixtures, "meet" | "knock">;
  /** the thin ice it cracks */ cracks?: Pick<Cracks, "on" | "strike">;
  /** what it can knock off on its way, which has to be gone once `onLoose` has been told */ loose?: { list: LooseThings; onLoose(t: Touch, dir: THREE.Vector3, hard: number): void };
}

export class Bullets {
  private live: Bullet[] = []; private shells: Shell[] = [];
  constructor(private world: Collision, private fx: Fx, private actors: () => Actor[], private ear: () => THREE.Vector3, private hooks: BulletHooks) {}
  get count() { return this.live.length; }
  clear() { this.live = []; this.shells = []; }
  /** Word has come of where something somebody threw really landed, so it stops being in the air here. */
  landed(from: Actor, p: THREE.Vector3) { const near = this.live.filter((b) => b.gun.throws && b.from === from).sort((a, b) => a.p.distanceToSquared(p) - b.p.distanceToSquared(p))[0]; if (near) this.live.splice(this.live.indexOf(near), 1); }

  fire(o: { origin: THREE.Vector3; muzzle: THREE.Vector3; dir: THREE.Vector3; speed: number; power: number; from: Actor; gun: Gun; slack: number; tags: ShotTags; color: number; drop?: number; rifle?: boolean; light?: boolean; wake?: boolean; thrown?: Thrown; only?: (a: Actor) => boolean; trace?: { path: THREE.Vector3[]; done(): void } }) {
    // rounded the way it goes over the wire, or two screens would send a firework two ways
    const aim = o.dir.clone().normalize(), mils = (n: number) => Math.round(n * 1000), seed = (Math.abs(mils(o.dir.x) * 7919 + mils(o.dir.y) * 6101 + mils(o.dir.z) * 4447) % 6283) / 1000, shell: Shell | null = o.gun.pellets ? { from: o.from, gun: o.gun, blows: new Map(), bodies: 0, knocks: 0, cracked: false, near: false } : null; if (shell) this.shells.push(shell);
    for (const [i, d] of (o.gun.pellets ? fan(aim, o.gun.pellets) : [aim]).entries()) this.live.push({ stirs: !i && !o.thrown, p: o.origin.clone(), d, v: d.clone().multiplyScalar(o.speed), drop: o.drop ?? 0, power: o.power, spent: 0, from: o.from, gun: o.gun, shell, hitSlack: o.slack, travelled: 0, tags: o.tags, seen: new Set([o.from.id]), rung: new Set(), glazed: new Set(), lit: new Set(), indoors: false, wet: -Infinity, thawed: new Set(), start: o.muzzle.clone(), color: o.color, near: false, rifle: o.rifle ?? o.from.human, light: o.light ?? false, wake: o.wake ?? false, only: o.only ?? null, visual: o.muzzle.clone(), aside: o.muzzle.clone().sub(o.origin), thrown: o.thrown ?? null, age: 0, aim: d.clone(), seed, trace: o.trace ?? null });
  }

  update(dt: number) {
    this.live = this.live.filter((b) => this.advance(b, dt));
    this.shells = this.shells.filter((s) => this.add(s));
  }
  private land(from: Actor, gun: Gun, a: Actor, b: Blow, damage = gun.damage[b.zone] * b.share) { const { share: _, ...rest } = b, killed = a.hurt({ ...rest, damage, from, weapon: gun.name }); this.hooks.onHit({ from, tags: b.tags, gun }, a, b.zone, b.point, killed, b.distance); }
  /** Adds up a shell's pellets on each person, once the last that could still reach them has gone by. False when the shell is spent. */
  private add(s: Shell): boolean {
    const flying = this.live.filter((b) => b.shell === s);
    for (const [a, blows] of s.blows) {
      if (flying.some((b) => b.travelled < blows[0]!.distance + 1)) continue; s.blows.delete(a); if (!a.alive) continue;
      // one or two strays in the head count as body hits, so luck never makes a kill out of a shot at the chest
      if (blows.filter((b) => b.zone === "head").length < HEADFUL) for (const b of blows) if (b.zone === "head") b.zone = "torso";
      const main = blows.find((b) => b.zone === "head") ?? blows.find((b) => b.zone === "torso") ?? blows[0]!;
      this.land(s.from, s.gun, a, { ...main, tags: { ...main.tags, bodies: s.bodies++ } }, blows.reduce((n, b) => n + s.gun.damage[b.zone] * b.share, 0));
    }
    return flying.length > 0 || s.blows.size > 0;
  }

  /** Sends a ball back off what it met, slower, and says what share of its speed is left. Nothing when it's done: sand and cloth swallow it. */
  private bounce(b: Bullet, wall: RayHit, bounces: number): number {
    const kind = surfaceOf(wall.surface).impact, soft = kind === "sand" || kind === "cloth", n = wall.normal, was = b.v.length(), into = b.v.dot(n), done = b.tags.bounces ?? 0;
    this.fx.peck(wall.point, n, kind); this.hooks.onImpact(wall.point, soft ? "bb_soft" : "bb", b.from.human); b.p.copy(wall.point).addScaledVector(n, 0.004); if (soft) return 0;
    b.v.addScaledVector(n, -into).multiplyScalar(SLIDE).addScaledVector(n, Math.abs(into) * SPRING); const pace = b.v.length();
    if (done >= bounces || pace < SPENT) { this.fx.roll(b.p, b.v); return 0; }
    b.d.copy(b.v).divideScalar(pace); b.tags = { ...b.tags, bounces: done + 1 }; return pace / was;
  }

  /** What a round has left in it by the time it gets to `at`. */
  private bite(b: Bullet, at: THREE.Vector3) { return b.gun.damage.torso * fade(b.gun, b.start.distanceTo(at)) * through(b.spent, b.gun.power); }
  /** A round goes through its own side's ice as if it were open air, but the ice still takes what it would have stopped, so firing from behind it wears it down and gives you away. */
  private thaw(b: Bullet, far: number) {
    if (!this.world.blocks.length) return;
    for (const h of this.world.windows(b.p, b.d, far, b.from.team)) {
      if (b.thawed.has(h.block!)) continue; b.thawed.add(h.block!); this.hooks.onBlock?.(h.block!, this.bite(b, h.point), b.from);
      if (h.surface !== "ice") continue;
      this.fx.impact(h.point, h.normal, "ice", b.shell ? 0.3 : 0.6, false); if (!b.shell || !b.shell.cracked) { if (b.shell) b.shell.cracked = true; this.hooks.onImpact(h.point, "ice", b.from.human); }
    }
  }
  /** where the round being moved along was before this frame */ private left = new THREE.Vector3();
  private advance(b: Bullet, dt: number): boolean {
    // not out of the very muzzle, or the grass would point at whoever is lying in it
    const from = b.stirs ? this.left.copy(b.p).addScaledVector(b.d, Math.max(0, 3 - b.travelled)) : null, on = this.step(b, dt); if (from && b.travelled > 3) this.hooks.onFly?.(from, b.p); if (b.trace) { b.trace.path.push(b.p.clone()); if (!on) b.trace.done(); } return on;
  }
  private step(b: Bullet, dt: number): boolean {
    const t = b.gun.throws, late = t?.what === "firework" && b.age + dt >= t.fuse; if (late) dt = t.fuse - b.age;
    if (t?.what === "firework") { const speed = b.v.length(); b.v.copy(wobble(b.aim, b.seed, b.age + dt / 2)).multiplyScalar(speed); } b.age += dt;
    // Step along the chord of the true parabola, so the drop is the same at any frame rate.
    const pace = glide(b.v, b.d, b.drop, dt);
    let left = pace * dt, alive = true, guard = 0;
    const end = new THREE.Vector3();
    while (left > 1e-3 && alive && guard++ < 12) {
      const wall = this.world.cast(b.p, b.d, left, 0, false, b.from.team), reach = wall ? wall.distance : left;
      end.copy(b.p).addScaledVector(b.d, reach);
      let first: { a: Actor; t: number; zone: "head" | "torso" | "limb"; point: THREE.Vector3; eye?: boolean } | null = null;
      for (const a of this.actors()) {
        if (!a.alive || b.seen.has(a.id) || a.team === b.from.team || (b.only && !b.only(a))) continue;
        const slack = b.hitSlack * Math.min(1.6, 0.35 + (b.travelled + a.pos.distanceTo(b.p)) / 45);
        const h = a.trace(b.p, end, slack);
        if (h && (!first || h.t < first.t)) first = { a, ...h };
      }
      if (first) {
        b.seen.add(first.a.id);
        const dist = b.start.distanceTo(first.point);
        if (b.from.human && !b.tags.smoke) b.tags.smoke = this.hooks.smokeOnLine(b.start, first.point);
        const blow: Blow = { zone: first.zone, point: first.point, dir: b.d.clone(), share: fade(b.gun, dist) * through(b.spent, b.gun.power), distance: dist, tags: b.tags };
        if (t) { if (t.what !== "firework") this.land(b.from, b.gun, first.a, blow); b.p.copy(first.point); b.thrown?.stick(first.point, b.d, { n: b.d.clone().negate(), who: first.a }); return false; }
        if (b.shell) b.shell.blows.set(first.a, [...(b.shell.blows.get(first.a) ?? []), blow]); else if (b.gun.bead && first.eye) this.land(b.from, b.gun, first.a, { ...blow, tags: { ...b.tags, eye: true } }, b.gun.bead.eye * blow.share); else this.land(b.from, b.gun, first.a, blow);
        b.tags = { ...b.tags, bodies: b.tags.bodies + 1 };
        const step = reach * first.t; this.thaw(b, step); b.p.addScaledVector(b.d, step + 1e-3); left -= step; b.travelled += step; b.power -= 0.5;
        if (!b.thrown && b.power <= 0) alive = false;
        continue;
      }
      if (!b.from.human && !b.near && !b.shell?.near) {
        const e = this.ear(), t = THREE.MathUtils.clamp(new THREE.Vector3().subVectors(e, b.p).dot(b.d), 0, reach), q = b.p.clone().addScaledVector(b.d, t);
        if (t < reach && q.distanceTo(e) < 2.4) { b.near = true; if (b.shell) b.shell.near = true; if (b.from.team === 1) this.hooks.onNearMiss(q, b.d, b.v.length()); }
      }
      const wet = this.fx.water?.enters(b.p, end); if (wet) { b.wet = wet.y; this.fx.splash(wet, b.shell ? 0.25 : b.gun.bead ? 0.12 : b.thrown ? 0.6 : b.rifle ? Math.min(1.8, 0.7 + b.power * 0.25) : 0.6, 0.15); if (!b.shell || b.shell.knocks++ < 3) this.hooks.onImpact(wet, "water", b.from.human); }
      if (this.hooks.bells) for (let met; (met = this.hooks.bells.list.meet(b.p, b.d, reach + 0.02, b.rung)); ) {
        b.rung.add(met.i); this.hooks.bells.onBell(met, b.d, kick(b.gun, fade(b.gun, b.start.distanceTo(met.point)) * through(b.spent, b.gun.power)));
        // most small ones only look solid, so nothing below will mark it
        if (!met.bell.solid && !(b.shell && b.shell.knocks++ > 3)) { const what = met.bell.squash || ("soft" in met.bell && met.bell.soft) ? "cloth" : "metal"; this.fx.impact(met.point, met.normal, what, 0.5, false); this.hooks.onImpact(met.point, what, b.from.human); }
      }
      if (this.hooks.panes?.list.length) for (let met; (met = meets(this.hooks.panes.list, b.p, b.d, reach + 0.02, b.glazed)); ) { b.glazed.add(met.i); this.hooks.panes.onPane(met, b.d, kick(b.gun, fade(b.gun, b.start.distanceTo(met.point)) * through(b.spent, b.gun.power)), b.from); }
      if (this.hooks.fixtures) for (let met; !b.indoors && (met = this.hooks.fixtures.meet(b.p, b.d, reach + 0.03, b.lit)); ) { b.lit.add(met.who); b.indoors = this.hooks.fixtures.knock(met.who, met.point, met.normal, kick(b.gun, fade(b.gun, b.start.distanceTo(met.point)) * through(b.spent, b.gun.power))); }
      if (this.hooks.loose) for (let met; (met = this.hooks.loose.list.meet(b.p, b.d, reach + 0.02)); ) this.hooks.loose.onLoose(met, b.d, kick(b.gun, fade(b.gun, b.start.distanceTo(met.point)) * through(b.spent, b.gun.power)));
      this.thaw(b, reach);
      if (!wall) { b.p.copy(end); b.travelled += reach; left = 0; break; }
      if (wall.block) this.hooks.onBlock?.(wall.block, this.bite(b, wall.point), b.from);
      if (b.gun.bead) { const kept = this.bounce(b, wall, b.gun.bead.bounces); left = (left - reach) * kept; b.travelled += reach; alive = kept > 0; continue; }
      if (t) { b.thrown?.stick(wall.point, b.d, { n: wall.normal, who: null }); return false; }
      const s = surfaceOf(wall.surface), thin = !!this.hooks.cracks?.on(wall.point), what = thin ? "ice" : s.impact, hard = kick(b.gun, fade(b.gun, b.start.distanceTo(wall.point)) * through(b.spent, b.gun.power)); if (thin) this.hooks.cracks!.strike(wall.point, hard);
      const sunk = b.wet - wall.point.y > 0.15, debris = b.gun.power >= HEAVY && s.impact === "stone" && !sunk;
      // the marks go on what's drawn there, which may stand further in than what stopped it
      const on = this.fx.seen?.meet(wall.point, b.d, PAST) ?? { p: wall.point, n: wall.normal };
      this.fx.impact(on.p, on.n, what, b.shell ? 0.3 : b.rifle ? Math.min(1.7, 0.6 + b.power * 0.25) : 0.5, debris);
      // a mark for every pellet, but three knocks are as many as an ear picks out
      if (!sunk && (!b.shell || b.shell.knocks++ < 3)) this.hooks.onImpact(wall.point, what, b.from.human, hard);
      b.thrown?.stick(on.p, b.d, { n: on.n, who: null }); const back = !b.thrown ? punch(this.world, wall, b.d) : null;
      if (!back || back.cost > b.power) { b.p.copy(wall.point); alive = false; break; }
      b.power -= back.cost; b.indoors = false; b.spent += back.cost; b.tags = { ...b.tags, walls: b.tags.walls + 1 };
      const out = this.fx.seen?.meet(back.point, b.d.clone().negate(), Math.min(PAST, back.thick)) ?? { p: back.point, n: b.d }; this.fx.impact(out.p, out.n, s.impact, b.shell ? 0.3 : 1, debris);
      b.p.copy(back.point).addScaledVector(b.d, 0.01); left -= reach + back.thick; b.travelled += reach + back.thick;
    }
    if (late) { b.thrown?.stick(b.p, b.d, { n: new THREE.Vector3(0, 1, 0), who: null }); return false; }
    if (b.gun.bead) { const at = b.p.clone().addScaledVector(b.aside, Math.max(0, 1 - b.travelled / 8)); this.fx.bead(b.visual, at, this.ear().distanceTo(at), dt); b.visual.copy(at); }
    else // it leaves from the barrel, and is on your line of sight a few metres out
    if (b.thrown) { if (alive) b.thrown.at(b.p.clone().lerp(b.visual, Math.max(0, 1 - b.travelled / 7)), b.d); b.visual.addScaledVector(b.d, pace * dt); }
    else if (b.light && b.rifle) { const tail = b.p.clone().addScaledVector(b.d, -Math.min(b.travelled, 7)); this.fx.trail(tail, b.p, 0xffd9a0, 0.018, 0.035, false, 3); b.visual.copy(b.p); }
    else if (b.rifle) {
      this.fx.trail(b.visual, b.p, 0xfff0d0, 0.022, 0.07, false, 5); this.fx.trail(b.visual, b.p, 0xd8d4cc, 0.02, 1.5, true, 0.5); b.visual.copy(b.p);
    } else {
      const tail = b.p.clone().addScaledVector(b.d, -Math.min(b.travelled, b.light ? 2.6 : 3.4)); this.fx.trail(tail, b.p, b.color, b.light ? 0.035 : 0.05, dt * 1.6, false, 9);
      if (b.wake) { this.fx.trail(b.visual, b.p, 0xd8d4cc, 0.02, 0.9, true, 0.4); b.visual.copy(b.p); }
    }
    return alive && b.travelled < 420;
  }
}
