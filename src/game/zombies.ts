import * as THREE from "three";
import type { Block, Collision } from "../engine/world";
import type { Actor, Hit, Person } from "./actor";
import { noTags, segSeg } from "./actor";
import { Bot, animate, collapse, type Cast, type Guise } from "./bots";
import type { Nav } from "./nav";
import { HITBOX, JOINTS, type Joint, type Rig, type Zone } from "./rig";
import type { Base, WardPlan } from "./bases";

const vec = (v: readonly number[]) => new THREE.Vector3(v[0], v[1], v[2]), mix = (a: number, b: number, k: number) => a + (b - a) * k;

// ---------------------------------------------------------------- what they are

export const ZOMBIES = ["walker", "runner", "bomber", "titan"] as const;
export type ZombieKind = (typeof ZOMBIES)[number];
/** A soft place on a body: which joint it sits on, how far out in front of it and above it, and how big it is, all for a body of ordinary size. */
export interface Spot { joint: Joint; out: number; up: number; r: number }
/** One kind of zombie. Speeds are metres a second in the first wave and once the waves are as fast as they get. */
export interface Breed {
  name: string; hp: number; speed: [number, number]; /** how many times a soldier's size */ scale: number;
  /** the share of a hit that lands anywhere but a weak spot */ hide: number; /** the only places a hit lands in full, for a kind that has them */ spots?: readonly Spot[];
  /** how much wider than a soldier's its body is to hit */ bulk?: number; /** what its hands do to somebody in reach, and how often */ swipe?: { damage: number; every: number; reach: number };
  /** what it takes off a defence it's stopped at, each second */ pound: number;
  /** what it carries: it goes off at the first defence in its way, or beside one of you once nothing is, or when it dies, `fuse` seconds later. `breach` is what a defence right beside it loses */ blast?: { radius: number; damage: number; breach: number; fuse: number };
  /** what it's called when it kills you */ weapon: string; cloth: number; glow: number;
}
/** Every kind, a row each. Add a kind here and the waves in `waveOf`, and everything else follows. */
export const BREEDS: Record<ZombieKind, Breed> = {
  walker: { name: "Walker", hp: 100, speed: [1.7, 2.9], scale: 1, hide: 1, swipe: { damage: 34, every: 1.1, reach: 1.7 }, pound: 4, weapon: "Claws", cloth: 0x55604a, glow: 0x9dff6a },
  runner: { name: "Runner", hp: 60, speed: [3.6, 5.2], scale: 0.94, hide: 1, swipe: { damage: 22, every: 0.8, reach: 1.6 }, pound: 3, weapon: "Claws", cloth: 0x6a5a48, glow: 0xffe14a },
  bomber: { name: "Bomber", hp: 100, speed: [2.5, 3.7], scale: 1.05, hide: 1, pound: 0, blast: { radius: 7, damage: 170, breach: 360, fuse: 0.7 }, weapon: "Bomber", cloth: 0x5a3c34, glow: 0xff3b1f },
  titan: { name: "Titan", hp: 1800, speed: [1.2, 1.7], scale: 1.9, hide: 0.06, bulk: 1.5, spots: [{ joint: "chest", out: 0.19, up: 0.02, r: 0.15 }, { joint: "shL", out: 0, up: 0.13, r: 0.12 }, { joint: "shR", out: 0, up: 0.13, r: 0.12 }], swipe: { damage: 70, every: 1.6, reach: 2.6 }, pound: 60, weapon: "Titan", cloth: 0x2e3230, glow: 0xff7a1a },
};
/** Seconds a blast waits after the one that set it off, so a row of bombers goes up one after another. */
const CHAIN = 0.14;
/** The share of a blast that a body with a thick hide takes. */
const BLUNT = 0.25;

// ---------------------------------------------------------------- where it happens

export { BASES, HOME, baseOf, type Base, type Fixture, type WardPlan } from "./bases";

/** How a defence shows what it has taken. */
export type Wear = "whole" | "cracked" | "failing" | "gone";
export const wearOf = (hp: number, full: number): Wear => (hp <= 0 ? "gone" : hp < full * 0.34 ? "failing" : hp < full * 0.67 ? "cracked" : "whole");
/** One defence as it stands. */
export interface Ward { plan: WardPlan; hp: number; /** what makes it solid while it stands */ block: Block; at: THREE.Vector3 }
/** The share of its health a defence gets back in the lull between waves, standing or not. */
export const MEND = 0.35;

/** Every breakable part of a base. Anything that hurts one, a bomber now, a strike or a turret's own health later, goes through `hurt` or `blast`. */
export class Defenses {
  readonly list: Ward[];
  /** goes up whenever one falls or stands again, so routes are found afresh */ version = 0;
  /** @param world what they stand in: a standing one is a block there. Without one they only keep count */
  constructor(plans: readonly WardPlan[], private world: Collision | null = null, private changed: (i: number, w: Ward, was: number) => void = () => {}) {
    this.list = plans.map((plan) => { const ux = Math.cos(plan.yaw), uz = -Math.sin(plan.yaw), [x, y, z] = plan.at; return { plan, hp: plan.hp, at: vec(plan.at), block: { x, y, z, ux, uz, wide: plan.wide, deep: 0.22, tall: plan.tall, surface: "wood", team: 0 } }; });
    for (const w of this.list) this.world?.blocks.push(w.block); this.world?.stir();
  }
  standing(i: number) { return this.list[i]!.hp > 0; }
  /** Puts one at this health, as whoever owns them says it is. */
  set(i: number, hp: number) {
    const w = this.list[i]; if (!w) return; const was = w.hp, next = THREE.MathUtils.clamp(hp, 0, w.plan.hp); if (next === was) return; w.hp = next;
    if (this.world && was > 0 !== next > 0) { if (next > 0) this.world.blocks.push(w.block); else this.world.blocks.splice(this.world.blocks.indexOf(w.block), 1); this.world.stir(); }
    if (was > 0 !== next > 0) this.version++; this.changed(i, w, was);
  }
  /** Takes `damage` off one. True when that brought it down. */
  hurt(i: number, damage: number) { const w = this.list[i]; if (!w || w.hp <= 0 || damage <= 0) return false; this.set(i, w.hp - damage); return w.hp <= 0; }
  /** Something went off at `at`: every defence in reach loses up to `breach`, less the farther off it is. */
  blast(at: THREE.Vector3, radius: number, breach: number) { this.list.forEach((w, i) => { const d = this.gap(i, at); if (d < radius) this.hurt(i, breach * (1 - d / radius)); }); }
  /** The lull between waves: each gets back a share of what it's made of. */
  mend(share = MEND) { this.list.forEach((w, i) => this.set(i, w.hp + w.plan.hp * share)); }
  /** Metres from `p` to the nearest part of one, flat. */
  gap(i: number, p: THREE.Vector3) { const { block: b, at } = this.list[i]!, along = THREE.MathUtils.clamp((p.x - at.x) * b.ux + (p.z - at.z) * b.uz, -b.wide, b.wide); return Math.hypot(p.x - at.x - along * b.ux, p.z - at.z - along * b.uz, Math.max(0, at.y - 1 - p.y, p.y - at.y - b.tall)); }
  /** The standing one that `p` is right up against, or -1. */
  against(p: THREE.Vector3, reach: number) { for (let i = 0; i < this.list.length; i++) if (this.standing(i) && this.gap(i, p) < reach) return i; return -1; }
  /** How much worse than open ground a step at x,z is: standing defences are in the way, so the way round through a gap is taken when there is one. */
  toll = (x: number, z: number) => { for (const w of this.list) if (w.hp > 0 && Math.hypot(x - w.at.x, z - w.at.z) < w.plan.wide + 0.6) return TOLL; return 1; };
  /** Takes them out of the world they stood in. */
  clear() { if (!this.world) return; for (const w of this.list) { const i = this.world.blocks.indexOf(w.block); if (i >= 0) this.world.blocks.splice(i, 1); } this.world.stir(); }
}
/** How many times longer a step through a standing defence counts than one on open ground. */
const TOLL = 30;

// ---------------------------------------------------------------- when they come

/** Seconds before the first wave, and after which the next one comes whether or not the last is dealt with. The wave from which nothing gets any harder, and the most zombies on the field at once. */
export const DIRECTOR = { first: 8, cap: 80, plateau: 12, pool: 28 };
export interface Wave { n: number; /** 0 in the first wave to 1 once they're as fast as they get */ pace: number; /** seconds between one coming and the next */ gap: number; /** seconds of quiet once it's dealt with */ rest: number; pack: Record<ZombieKind, number> }
/** What wave `n` is for a crew of this many, counting from 1. Past the plateau every wave is the same one. Everybody past the first brings more of them, and brings them closer together. */
export function waveOf(n: number, crew = 1): Wave {
  const pace = Math.min(1, (n - 1) / (DIRECTOR.plateau - 1));
  const more = 1 + 0.6 * (crew - 1), of = (k: number) => Math.round(k * more);
  return { n, pace, gap: mix(2.4, 0.75, pace) / more, rest: mix(12, 5, pace), pack: { walker: of(mix(5, 30, pace)), runner: n < 2 ? 0 : of(mix(1, 11, pace)), bomber: n < 3 ? 0 : of(mix(1, 6, pace)), titan: n < 5 ? 0 : of(pace < 1 ? 1 : 2) } };
}
/** Who comes in a wave, in the order they come: the kinds dealt out evenly, then shuffled a little so no two waves are alike. */
export function lineup(w: Wave, roll: () => number): ZombieKind[] {
  const out: { kind: ZombieKind; at: number }[] = [];
  for (const kind of ZOMBIES) for (let i = 0; i < w.pack[kind]; i++) out.push({ kind, at: (i + roll()) / w.pack[kind] });
  return out.sort((a, b) => a.at - b.at).map((o) => o.kind);
}
/** Where a run is: waiting for a wave, or in the middle of one. */
export type Phase = { at: "rest"; left: number } | { at: "wave"; queue: ZombieKind[]; next: number; age: number };

// ---------------------------------------------------------------- how they look and take a hit

/** Where each weak spot of a body is just now. */
export function spotsOf(b: Bot, breed: Breed, out: THREE.Vector3[] = []): THREE.Vector3[] {
  const s = breed.scale, { j, fwd } = b.rig; (breed.spots ?? []).forEach((p, i) => { (out[i] ??= new THREE.Vector3()).copy(j[p.joint]).addScaledVector(fwd, p.out * s).setY(j[p.joint].y + p.up * s); }); out.length = breed.spots?.length ?? 0; return out;
}
const P = new THREE.Vector3(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), AXIS = new THREE.Vector3(), spots: THREE.Vector3[] = [];
/** seconds each body has been down */ const down = new WeakMap<Bot, number>();
/** Seconds a body lies there before it's cleared away. */
const LIE = 7;
function guiseOf(kind: ZombieKind): Guise {
  const breed = BREEDS[kind], s = breed.scale;
  return {
    // a big one is posed as a body of ordinary size in a world that much smaller, then drawn and measured that much bigger, so its feet stay where they tread
    pose(b, dt) {
      const r = b.rig, own = (k: number) => { const x = Math.sin(b.id * 12.99 + k * 78.23) * 43758.55; return x - Math.floor(x); }, lurch = Math.sin(b.phase * Math.PI * 2 + b.id) * 0.1 + (own(1) - 0.5) * 0.16; r.root.position.set(0, 0, 0); r.root.quaternion.identity(); r.root.scale.setScalar(s);
      r.pose({ dt, pos: P.copy(b.pos).divideScalar(s), yaw: b.yaw, pitch: -0.14 - 0.36 * own(2), vel: V.copy(b.vel).divideScalar(s), crouch: (kind === "runner" ? 0.22 : 0.02) + 0.2 * own(3), aim: 0, recoil: 0, air: 0, flinch: b.flinch, tilt: lurch }); r.grope(b.yaw, kind === "bomber" ? 0.55 : 0.68 + 0.27 * own(4), lurch * 1.6 + (own(5) - 0.5) * (kind === "bomber" ? 0 : 0.9), /* a titan's arms hang wide of what it has to hide */ breed.spots ? b.recoil * 1.7 - 1.15 : b.recoil, breed.spots ? 0.85 : undefined);
      b.phase = r.gait.phase; r.gun.visible = r.palm.visible = false; if (s !== 1) for (const n of JOINTS) r.j[n].multiplyScalar(s);
    },
    trace(b, a, c, slack) {
      const j = b.rig.j; if (segSeg(a, c, j.pelvis, j.head)[0] > 1.3 * s) return null;
      if (breed.spots) { spotsOf(b, breed, spots); let best: { zone: Zone; t: number; point: THREE.Vector3 } | null = null; breed.spots.forEach((p, i) => { const [d, t] = segSeg(a, c, spots[i]!, spots[i]!); if (d <= p.r * s + slack && (!best || t < best.t)) best = { zone: "head", t, point: a.clone().lerp(c, t) }; }); if (best) return best; }
      let hit: { zone: Zone; t: number; point: THREE.Vector3 } | null = null, rank = 9;
      for (const [p, q, r, zone] of HITBOX) { const [d, t] = segSeg(a, c, j[p], j[q]); if (d > r * s * (zone === "head" ? 1 : breed.bulk ?? 1) + (zone === "head" ? slack : slack * 0.5)) continue; const k = breed.spots ? 2 : zone === "head" ? 0 : zone === "torso" ? 1 : 2; if (k < rank) { rank = k; hit = { zone: breed.spots ? "limb" : zone, t, point: a.clone().lerp(c, t) }; } }
      return hit;
    },
    fall(b, h) { down.set(b, 0); b.vel.set(0, 0, 0); if (s === 1 || kind === "runner") b.rig.startRagdoll(new THREE.Vector3().addScaledVector(h.dir, h.zone === "head" ? 3 : 2).setY(h.zone === "head" ? 1.5 : 0.8), h.point, h.dir.clone().multiplyScalar(h.zone === "head" ? 12 : 8).setY(h.zone === "head" ? 2.4 : 1.3)); },
    settle(b, dt, world) {
      const t = (down.get(b) ?? 0) + dt, r = b.rig; down.set(b, t); if (!r.root.visible) return; if (t > LIE) { r.setVisible(false); return; }
      if (r.falling) { r.stepRagdoll(dt, world); return; } if (s === 1 || kind === "runner") return;
      // too big for the rag doll: it goes over on its face and sinks
      const k = Math.min(1, t / 1.2), over = k * k * 1.45; Q.setFromAxisAngle(AXIS.set(Math.cos(b.yaw), 0, -Math.sin(b.yaw)), -over); r.root.quaternion.copy(Q); r.root.position.copy(b.pos).sub(P.copy(b.pos).applyQuaternion(Q)); r.root.position.y -= Math.max(0, t - 3) * 0.5 * s;
    },
  };
}
const GUISES = Object.fromEntries(ZOMBIES.map((k) => [k, guiseOf(k)])) as Record<ZombieKind, Guise>;
/** Makes a body one of them: its shape, and what a hit does to it. */
export function turn(b: Bot, kind: ZombieKind) { const breed = BREEDS[kind]; b.guise = GUISES[kind]; b.stands = true; (b as { name: string }).name = breed.name; b.strike = (h) => h.damage * (breed.spots && h.zone !== "head" ? breed.hide : 1); kinds.set(b, kind); }
const kinds = new WeakMap<Bot, ZombieKind>();
/** Which kind a body is, if it's one of them. */
export const kindOf = (b: Bot) => kinds.get(b);

// ---------------------------------------------------------------- the horde

/** What one of them is up to. */
interface Mind {
  kind: ZombieKind; breed: Breed; speed: number; /** where it's headed, and how far along the way it is */ path: THREE.Vector3[]; step: number; /** what the way was found for */ goal: THREE.Vector3; made: number;
  /** who it's after */ prey: Person | null; /** seconds until its hands come down again, and until what it carries goes off */ swing: number; fuse: number; /** seconds it stands there not knowing where it is */ dazed: number; /** when it died, on the horde's clock */ fell: number;
  /** it's dead and that has been seen to */ done: boolean; /** metres to one side of the way it keeps, so they don't walk in a line */ lane: number; /** how it gets about, by name in `MOVES` */ move: keyof typeof MOVES; stuck: number;
}
/** What the horde tells whoever shows it or passes it on. */
export interface HordeHooks {
  /** something went off there: `breed` carried it */ boom(at: THREE.Vector3, breed: Breed, by: Bot): void;
  /** one of them hit somebody. `dead` is whether that finished them */ mauled(z: Bot, who: Person, h: Hit, dead: boolean): void;
  /** one of them died of something that wasn't a round: a blast */ fell(z: Bot, at: THREE.Vector3, dir: THREE.Vector3): void;
  /** one is at a defence and about to go off */ armed(z: Bot): void;
  /** one has come, of this kind */ came(z: Bot, kind: ZombieKind): void;
  wave(n: number): void; /** the field is clear and the next wave is `rest` seconds off */ lull(rest: number): void;
  ward(i: number, w: Ward, was: number): void; step(z: Bot): void;
}
const QUIET: HordeHooks = { came() {}, boom() {}, mauled() {}, fell() {}, armed() {}, wave() {}, lull() {}, ward() {}, step() {} };

/** How one of them gets from where it is to where it's going. Walking the floor is the only way they know so far; another goes in here by name, and `Horde.gait` picks one for each zombie as it comes. */
export const MOVES = {
  walk(h: Horde, z: Bot, m: Mind, dt: number) {
    const to = m.path[m.step]; if (!to) { z.vel.set(0, 0, 0); return; }
    const dx = to.x - z.pos.x, dz = to.z - z.pos.z, L = Math.hypot(dx, dz); if (L < 0.35 && m.step < m.path.length - 1) { m.step++; return; }
    const go = Math.min(m.speed * dt, L), ux = L > 1e-4 ? dx / L : 0, uz = L > 1e-4 ? dz / L : 0; z.pos.x += ux * go; z.pos.z += uz * go;
    const y = h.nav.floor(z.pos); if (y !== null) z.pos.y += THREE.MathUtils.clamp(y - z.pos.y, -9 * dt, 6 * dt); else z.pos.y += THREE.MathUtils.clamp(to.y - z.pos.y, -4 * dt, 4 * dt);
    z.vel.set(ux * m.speed, 0, uz * m.speed); if (L > 0.05) z.yaw += Math.atan2(Math.sin(Math.atan2(-ux, -uz) - z.yaw), Math.cos(Math.atan2(-ux, -uz) - z.yaw)) * Math.min(1, 6 * dt);
  },
} satisfies Record<string, (h: Horde, z: Bot, m: Mind, dt: number) => void>;

/** Runs every zombie, the waves they come in and the defences they wear down, the same on a server, in a match of your own and in a tool with nothing to look at. */
export class Horde implements Cast {
  readonly bots: Bot[] = []; readonly wards: Defenses;
  /** the wave that's on, or the last one that was */ wave = 0; phase: Phase = { at: "rest", left: DIRECTOR.first }; /** seconds anybody has been standing */ clock = 0;
  /** how many have died, and the most there have been at once */ killed = 0; most = 0;
  private minds = new Map<Bot, Mind>(); private routes = new Map<string, THREE.Vector3[] | null>(); private routed = -1; private now = 0; private blasts: { at: THREE.Vector3; breed: Breed; by: Bot; t: number }[] = [];
  /** which way of getting about the next zombie is given. Whoever teaches them another sets this, from how far along the run is */ gait: (kind: ZombieKind, h: Horde) => keyof typeof MOVES = () => "walk";
  /** @param draws somebody is looking, so bodies are posed and lie where they fall */
  constructor(readonly base: Base, private world: Collision, readonly nav: Nav, private people: () => readonly Person[], makeRig: () => Rig, private hooks: HordeHooks = QUIET, private roll: () => number = Math.random, private draws = true) {
    this.wards = new Defenses(base.wards, world, (i, w, was) => this.hooks.ward(i, w, was));
    for (let i = 0; i < DIRECTOR.pool; i++) { const b = new Bot(200 + i, BREEDS.walker.name, 1, makeRig()); turn(b, "walker"); this.bots.push(b); }
  }
  get enemies() { return this.bots; }
  /** How far along the run is, 0 to 1: what the waves are paced by, and what a table of behaviour can go by. */
  get stage() { return waveOf(Math.max(1, this.wave)).pace; }
  /** Everybody still on their feet. */
  private standing() { return this.people().filter((p) => p.alive && !p.down); }
  kindOf(b: Bot) { return this.minds.get(b)?.kind ?? "walker"; }
  /** Metres one still has to go to whatever it's after, for anybody working out which to deal with first. */
  left(b: Bot) { const m = this.minds.get(b); if (!m) return Infinity; let d = 0, at = b.pos; for (let i = m.step; i < m.path.length; i++) { d += Math.hypot(m.path[i]!.x - at.x, m.path[i]!.z - at.z); at = m.path[i]!; } return d; }
  speedOf(b: Bot) { return this.minds.get(b)?.speed ?? 0; }

  update(dt: number) {
    this.now += dt; const up = this.standing();
    // with nobody on their feet, before the first of you is in or while the only one has paused, they all wait
    if (!up.length) { for (const z of this.bots) z.vel.set(0, 0, 0); if (this.draws) this.show(dt); return; }
    this.clock += dt; this.direct(dt);
    let alive = 0; for (const z of this.bots) { const m = this.minds.get(z); if (!m) continue; if (z.alive) { alive++; this.think(z, m, up, dt); } else if (!m.done) this.died(z, m); }
    this.most = Math.max(this.most, alive); this.apart();
    for (let i = this.blasts.length - 1; i >= 0; i--) { const b = this.blasts[i]!; if ((b.t -= dt) <= 0) { this.blasts.splice(i, 1); this.blast(b.at, b.breed.blast!.radius, b.breed.blast!.damage, b.by, b.breed.blast!.breach, b.breed); } }
    if (this.draws) this.show(dt);
  }
  private show(dt: number) { for (const z of this.bots) { if (z.alive) animate(z, dt, this.hooks.step); else if (z.rig.root.visible) collapse(z, dt, this.world); } }
  /** Brings the waves on. */
  /** the wave that's on, for as many of you as there were when it began */ private on = waveOf(1);
  private next() { this.on = waveOf(++this.wave, Math.max(1, this.people().length)); this.phase = { at: "wave", queue: lineup(this.on, this.roll), next: 0, age: 0 }; this.hooks.wave(this.wave); }
  private direct(dt: number) {
    const p = this.phase, alive = this.bots.reduce((n, z) => n + +z.alive, 0);
    if (p.at === "rest") { if ((p.left -= dt) > 0) return; this.next(); return; }
    p.age += dt; p.next -= dt;
    if (p.queue.length && p.next <= 0 && alive < DIRECTOR.pool) { this.raise(p.queue.shift()!); p.next = this.on.gap; }
    if (p.queue.length) return;
    if (!alive) { const rest = this.on.rest; this.phase = { at: "rest", left: rest }; this.wards.mend(); this.hooks.lull(rest); }
    else if (p.age > DIRECTOR.cap) { this.next(); }
  }
  /** Stands one of a kind up, out at one of the places they come from or at `where`. Null when every body is in use. */
  raise(kind: ZombieKind, where?: THREE.Vector3) {
    // whoever has been dead longest gets up again, so bodies lie where they fell for as long as they can
    let z: Bot | null = null, since = Infinity; for (const b of this.bots) { const m = this.minds.get(b); if (b.alive || (m && !m.done)) continue; const t = m?.fell ?? -1; if (t < since) { since = t; z = b; } } if (!z) return null;
    const breed = BREEDS[kind], g = this.base.gates[Math.floor(this.roll() * this.base.gates.length)]!, at = where?.clone() ?? this.nav.footing(new THREE.Vector3(g[0] + (this.roll() - 0.5) * 5, g[1], g[2] + (this.roll() - 0.5) * 5), 8), w = waveOf(this.wave);
    turn(z, kind); z.life++; z.alive = true; z.hp = breed.hp; z.pos.copy(at); z.vel.set(0, 0, 0); z.yaw = Math.atan2(-(this.base.core[0] - at.x), -(this.base.core[2] - at.z)); z.flinch = z.recoil = 0; z.credit.settle(z, z); z.wound = null;
    this.minds.set(z, { kind, breed, speed: mix(breed.speed[0], breed.speed[1], w.pace) * (0.92 + 0.16 * this.roll()), path: [], step: 0, goal: new THREE.Vector3(Infinity, 0, 0), made: -1, prey: null, swing: 0, fuse: -1, dazed: 0, fell: 0, done: false, lane: (this.roll() - 0.5) * 1.4, move: this.gait(kind, this), stuck: 0 });
    this.hooks.came(z, kind); if (this.draws) { z.rig.setVisible(true); animate(z, Infinity, () => {}); } return z;
  }
  /** The way from `a` to `b` with the defences as they stand. Many of them ask for the same one. */
  private route(a: THREE.Vector3, b: THREE.Vector3) {
    if (this.routed !== this.wards.version) { this.routes.clear(); this.routed = this.wards.version; }
    const q = (n: number) => Math.round(n / 2), key = `${q(a.x)},${q(a.y)},${q(a.z)}>${q(b.x)},${q(b.y)},${q(b.z)}`; let r = this.routes.get(key);
    if (r === undefined) { r = this.nav.path(a, b, this.wards.toll); this.routes.set(key, r); if (this.routes.size > 600) this.routes.delete(this.routes.keys().next().value!); }
    return r;
  }
  private head(z: Bot, m: Mind, to: THREE.Vector3) {
    if (m.made === this.wards.version && m.goal.distanceToSquared(to) < 9 && m.step < m.path.length) return;
    const r = this.route(z.pos, to) ?? this.route(z.pos, vec(this.base.core)); m.goal.copy(to); m.made = this.wards.version; m.step = 0;
    // each keeps a little to one side of the way, except at the end of it
    m.path = (r ?? [to]).map((p, i, all) => { if (i === all.length - 1) return p.clone(); const n = all[i + 1]!, dx = n.x - p.x, dz = n.z - p.z, L = Math.hypot(dx, dz) || 1, q = new THREE.Vector3(p.x - (dz / L) * m.lane, p.y, p.z + (dx / L) * m.lane); return this.nav.open(p, q) ? q : p.clone(); });
  }
  private think(z: Bot, m: Mind, up: readonly Person[], dt: number) {
    const b = m.breed, w = this.wards; m.swing -= dt;
    if (m.dazed > 0 && m.fuse < 0) { m.dazed -= dt; z.vel.set(0, 0, 0); return; }
    if (m.fuse >= 0) { z.vel.set(0, 0, 0); if ((m.fuse -= dt) <= 0) this.slay(z, z.pos, new THREE.Vector3(0, 1, 0)); return; }
    // they all go for the nearest of you. What a bomber carries is for the first defence in its way, and for you only once nothing is
    let prey: Person | null = null, pd = Infinity; for (const p of up) { const d = p.pos.distanceToSquared(z.pos); if (d < pd) { pd = d; prey = p; } } m.prey = prey;
    const goal = prey ? prey.pos : P.set(...this.base.core), at = w.against(z.pos, 1.15), barred = at >= 0 && this.blocked(z, m, at);
    if (b.blast && (barred || (!!prey && pd < 2.2 ** 2))) { m.fuse = b.blast.fuse; this.hooks.armed(z); return; }
    if (prey && b.swipe && pd < b.swipe.reach ** 2 && Math.abs(prey.pos.y - z.pos.y) < 2.2 * b.scale) {
      z.vel.set(0, 0, 0); z.yaw = Math.atan2(-(prey.pos.x - z.pos.x), -(prey.pos.z - z.pos.z));
      if (m.swing <= 0) { m.swing = b.swipe.every; z.recoil = 1; const dir = new THREE.Vector3().subVectors(prey.pos, z.pos).setY(0).normalize(), h: Hit = { zone: "torso", point: prey.chest(new THREE.Vector3()), dir, damage: b.swipe.damage, from: z, weapon: b.weapon, distance: Math.sqrt(pd), tags: noTags() }; this.hooks.mauled(z, prey, h, prey.hurt(h)); }
      return;
    }
    // a defence in the way is beaten on until it gives
    if (barred) { z.vel.set(0, 0, 0); if (m.swing <= 0) { m.swing = 0.9; z.recoil = 1; } w.hurt(at, b.pound * dt); return; }
    this.head(z, m, goal); const was = P.copy(z.pos); MOVES[m.move](this, z, m, dt);
    // somewhere it can't get out of: it starts again from where it came in
    if (z.pos.distanceToSquared(was) < (m.speed * dt * 0.2) ** 2) { if ((m.stuck += dt) > 6) { m.stuck = 0; m.made = -1; if (m.path.length <= 1) z.pos.copy(this.nav.footing(vec(this.base.gates[0]!), 8)); } } else m.stuck = 0;
  }
  /** Whether the defence it's up against is between it and where it's going. */
  private blocked(z: Bot, m: Mind, i: number) { const to = m.path[m.step] ?? m.goal, { block: b, at } = this.wards.list[i]!, side = (p: THREE.Vector3) => (p.z - at.z) * b.ux - (p.x - at.x) * b.uz; return side(z.pos) * side(to) <= 0 || this.wards.gap(i, to) < 1.2 || this.wards.gap(i, z.pos) < 0.5; }
  /** Keeps them from standing in one another. */
  private apart() {
    const zs = this.bots; for (let i = 0; i < zs.length; i++) { const a = zs[i]!; if (!a.alive) continue; for (let k = i + 1; k < zs.length; k++) { const b = zs[k]!; if (!b.alive) continue; const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, d2 = dx * dx + dz * dz, r = 0.42 * (BREEDS[this.kindOf(a)].scale + BREEDS[this.kindOf(b)].scale); if (d2 >= r * r || d2 < 1e-6 || Math.abs(a.pos.y - b.pos.y) > 2) continue; const d = Math.sqrt(d2), push = (r - d) * 0.5 / d; P.set(a.pos.x - dx * push, a.pos.y, a.pos.z - dz * push); V.set(b.pos.x + dx * push, b.pos.y, b.pos.z + dz * push); if (this.nav.open(a.pos, P)) { a.pos.x = P.x; a.pos.z = P.z; } if (this.nav.open(b.pos, V)) { b.pos.x = V.x; b.pos.z = V.z; } } }
  }
  /** One has died, however it happened: what it carried goes off where it fell. */
  private died(z: Bot, m: Mind) { m.done = true; m.fell = this.now; this.killed++; if (m.breed.blast) { this.blasts.push({ at: z.pos.clone().setY(z.pos.y + 1), breed: m.breed, by: z, t: CHAIN }); } }
  private slay(z: Bot, at: THREE.Vector3, dir: THREE.Vector3, by: Actor = z) { if (!z.alive) return; z.hurt({ zone: "torso", point: at.clone(), dir, damage: 1e5, from: by, weapon: BREEDS.bomber.weapon, distance: 0, tags: { ...noTags(), by: "blast" } }); this.hooks.fell(z, at, dir); }
  /** Something goes off at `at`: zombies, defences and anybody standing near take it, less the farther off they are. A bomber's own, and whatever else may be called down on them later. `by` gets the kills.
   * @param breach what a defence right beside it loses; a blast from your own side leaves them alone @param breed what carried it, for whoever shows it */
  blast(at: THREE.Vector3, radius: number, damage: number, by: Actor, breach = 0, breed: Breed = BREEDS.bomber) {
    if (by instanceof Bot) this.hooks.boom(at, breed, by);
    for (const z of this.bots) { if (!z.alive) continue; const tough = !!BREEDS[this.kindOf(z)].spots, c = this.mid(z, new THREE.Vector3()), d = Math.min(c.distanceTo(at), z.pos.distanceTo(at)), hit = damage * (1 - d / radius); if (hit < 1 || !this.world.clear(at, c, -1, 0)) continue; const dir = c.clone().sub(at).normalize(); dir.y += 0.5;
      // a blast gets under a thick hide better than a round does, though nothing like a hit where it's soft
      if (z.hurt({ zone: tough ? "head" : "torso", point: c, dir, damage: tough ? hit * BLUNT : hit, from: by, weapon: breed.weapon, distance: d, tags: { ...noTags(), by: "blast" } })) this.hooks.fell(z, at, dir); }
    if (breach) this.wards.blast(at, radius, breach);
    if (by.team === 1) for (const p of this.people()) { if (!p.alive || p.down) continue; const c = p.chest(new THREE.Vector3()), d = Math.min(c.distanceTo(at), p.pos.distanceTo(at)), hit = damage * (1 - d / radius); if (hit < 1 || !(this.world.clear(at, c, -1, 0) || this.world.clear(at, p.head(new THREE.Vector3()), -1, 0))) continue; const h: Hit = { zone: "torso", point: c, dir: c.clone().sub(at).normalize(), damage: hit, from: by, weapon: breed.weapon, distance: d, tags: { ...noTags(), by: "blast" } }; this.hooks.mauled(by as Bot, p, h, p.hurt(h)); }
  }
  /** The middle of one, whether or not anybody has posed it. */
  mid(z: Bot, out: THREE.Vector3) { return this.draws ? z.chest(out) : out.copy(z.pos).setY(z.pos.y + 1.25 * BREEDS[this.kindOf(z)].scale); }
  /** Where to shoot one: a weak spot if it has them, or its head. */
  soft(z: Bot, out: THREE.Vector3) { const b = BREEDS[this.kindOf(z)]; if (this.draws) return b.spots ? out.copy(spotsOf(z, b, spots)[0]!) : z.head(out); return out.copy(z.pos).setY(z.pos.y + (b.spots ? 1.3 : 1.6) * b.scale); }
  /** Takes every defence out of the world. */
  close() { this.wards.clear(); }
  /** A flash in its face, or paint in its eyes: it stands there for a while. A titan shakes it off sooner. */
  blind(z: Bot, secs: number) { const m = this.minds.get(z); if (m) m.dazed = Math.max(m.dazed, m.breed.spots ? secs * 0.35 : secs); }
  scare() {} fog() {} stagger() {} dropDecoy() {} heard() {} did() {}
}

// ---------------------------------------------------------------- going down, and getting up again

/** Seconds somebody lies bleeding before they're gone for good, seconds a hand up takes, metres it reaches, and the health they stand up with. */
export const REVIVE = { bleed: 30, lift: 3, reach: 2.6, hp: 40 };
/** Somebody on the floor: the share of their time left, the share of a hand up done, and whose hand it is. */
export interface Fallen { left: number; lift: number; by: number | null }
/** Who is down in a run with more than one of you, and who has a hand on whom. It only keeps count: whoever owns the run says who fell and who is holding the key. */
export class Downs {
  readonly list = new Map<number, Fallen>(); /** bled out, and out of this run */ readonly gone = new Set<number>();
  /** who is holding the key that helps somebody up */ private hands = new Set<number>();
  fall(id: number) { if (!this.gone.has(id)) this.list.set(id, { left: 1, lift: 0, by: null }); this.hands.delete(id); }
  /** Somebody pressed the key, or let it go. */
  hold(id: number, on: boolean) { if (on) this.hands.add(id); else this.hands.delete(id); }
  /** Somebody was hit or fired, which takes their hand off whoever they were helping. */
  jolt(id: number) { this.hands.delete(id); }
  /** Who `id` could help up from where they stand: the nearest of the fallen in reach, or null. */
  near(id: number, people: readonly { id: number; pos: THREE.Vector3 }[]) { const me = people.find((p) => p.id === id); let best: number | null = null, bd = REVIVE.reach; if (me) for (const p of people) { if (!this.list.has(p.id)) continue; const d = p.pos.distanceTo(me.pos); if (d < bd) { bd = d; best = p.id; } } return best; }
  /** One step. Gives back who got up and who bled out in it. @param people everybody in the run, with whether they're on their feet */
  step(dt: number, people: readonly { id: number; pos: THREE.Vector3; up: boolean }[]) {
    const out = { up: [] as number[], gone: [] as number[] };
    for (const [id, f] of this.list) {
      const who = people.find((p) => p.id === id); if (!who) { this.list.delete(id); continue; }
      let by: number | null = null, bd = REVIVE.reach; for (const p of people) if (p.up && this.hands.has(p.id)) { const d = p.pos.distanceTo(who.pos); if (d < bd) { bd = d; by = p.id; } }
      // a hand that comes off starts again from nothing, and the time they have left only runs while nobody is at it
      if (by === null) { f.lift = 0; f.by = null; f.left -= dt / REVIVE.bleed; if (f.left <= 0) { this.list.delete(id); this.gone.add(id); out.gone.push(id); } }
      else { f.lift = f.by === by ? f.lift + dt / REVIVE.lift : dt / REVIVE.lift; f.by = by; if (f.lift >= 1) { this.list.delete(id); this.hands.delete(by); out.up.push(id); } }
    }
    return out;
  }
  clear() { this.list.clear(); this.gone.clear(); this.hands.clear(); }
}
