import * as THREE from "three";
import type { Collision } from "../engine/world";
import type { MapDef, Post } from "../world/kit";
import { noTags, segSeg, type Actor, type Hit, type Person } from "./actor";
import type { Bullets } from "./bullets";
import { choose, drillOf, scoped, type Drill } from "./arsenal";
import { NADES, fitted, rapid, weaponOf, RIFLES, type BotSkill, type Held, type NadeId, type Rifle } from "./config";
import { Haunts, type Haunt } from "./haunts";
import { aimLob, fly } from "./lob";
import type { Nav } from "./nav";
import { eyed, HITBOX, Rig, type Zone } from "./rig";
import { FRIGHT } from "./throws";

const NAMES = [
  ["mango_supply", "Dorian", "xX_toast_Xx", "PixelPilgrim", "lowkey_gary", "Sundial", "bread.exe", "Okonkwo", "mildly_salty", "NoScopeNora"],
  ["dusty_boots", "Velcro", "camper_steve", "HotGravel", "ur_mom_4k", "Bishop", "wallbang_me", "lag_wizard", "Tangerine", "sir_misses", "peekaboo", "Crouton"],
];

type Brain =
  | { do: "travel"; path: THREE.Vector3[]; i: number; post: Post | null; stuck: number; /** the person whose spot this is a way round to */ after?: number; /** running for cover, so nothing slows it down */ bolt?: boolean; /** going to look where it last saw somebody */ hunt?: THREE.Vector3 }
  | { do: "duel"; until: number; /** which way it's dodging, and when it turns back */ side: 1 | -1; flip: number; low: boolean }
  | { do: "hide"; post: Post; until: number }
  | { do: "peek"; post: Post; until: number; /** where to lean out to, and how low */ at: THREE.Vector3; low: number }
  | { do: "think" }
  | { do: "dead"; at: number };

export interface SquadHooks {
  shot(b: Bot, round: { origin: THREE.Vector3; dir: THREE.Vector3; speed: number; mult: number }): void;
  /** it has something else in its hands now */ arm(b: Bot): void;
  /** it let go of a grenade, and later that went off. `mult` is what it does in the middle */ nade(b: Bot, n: number, kind: NadeId, p: THREE.Vector3, v: THREE.Vector3): void; burst(b: Bot, n: number, kind: NadeId, at: THREE.Vector3, damage: number): void;
  glint(b: Bot): void;
  step(b: Bot): void;
  smoked(a: THREE.Vector3, b: THREE.Vector3): boolean;
}

export class Bot implements Actor {
  readonly human = false; /** a person in a live game, drawn from what the server says */ real = false; /** counts lives, so news about an old one can be ignored */ life = 0; air = 0; alive = false; hp = 100; kills = 0; deaths = 0; heads = 0;
  pos = new THREE.Vector3(0, -50, 0); vel = new THREE.Vector3(); yaw = 0; pitch = 0;
  brain: Brain = { do: "dead", at: -99 };
  target: Actor | null = null; seen = false; heat = 0; react = 0; burst = 0; nextShot = 0; charge = 0;
  aim = 0; crouch = 0; phase = Math.random(); recoil = 0; flinch = 0; strafe = 0; strafeAt = 0; stride = 0; lastSeen = -99; nextLook = Math.random();
  /** can't see until then */ blind = -9; /** running from a grenade */ flee: { from: THREE.Vector3; at: number; until: number } | null = null;
  gunVel = new THREE.Vector3();
  /** what it carries, with the parts on, and how it works it */ held: Held = { id: RIFLES[0]!.id, parts: {}, paint: RIFLES[0]!.paint }; gun: Rifle = RIFLES[0]!; drill: Drill = drillOf(RIFLES[0]!.id); mag = 0; /** seconds until it's loaded again */ reload = 0;
  /** who last hurt it, and from where */ wound: { by: Actor; from: THREE.Vector3; weapon: string } | null = null; /** the last wound it did something about */ felt: Bot["wound"] = null; /** an enemy came into view and it hasn't decided what to do yet */ fresh = false; /** lost sight of someone and means to go after them */ chase = false; /** rounds that came close since it last moved on */ shy = 0; /** a place worth watching for a while */ mind: { at: THREE.Vector3; until: number } | null = null; /** a spot it was shot out of */ burnt: Post | null = null; /** where it last saw someone, and until when that matters */ lost: { at: THREE.Vector3; until: number } | null = null;
  constructor(readonly id: number, readonly name: string, readonly team: 0 | 1, readonly rig: Rig) { rig.setVisible(false); }
  /** Puts something else in its hands. */
  wear(h: Held) { this.held = h; this.gun = fitted(weaponOf(h.id)!, h.parts); this.drill = drillOf(h.id); this.mag = this.gun.mag; this.reload = 0; }
  head(o: THREE.Vector3) { return o.copy(this.rig.j.head).lerp(this.rig.j.neck, 0.45); }
  chest(o: THREE.Vector3) { return o.copy(this.rig.j.chest); }
  trace(a: THREE.Vector3, b: THREE.Vector3, slack: number) {
    const j = this.rig.j;
    if (segSeg(a, b, j.pelvis, j.head)[0] > 1.3) return null;
    let best: { zone: Zone; t: number; point: THREE.Vector3 } | null = null, rank = 9;
    // a round that clips both skull and shoulder counts as the skull
    for (const [p, q, r, zone] of HITBOX) { const [d, t] = segSeg(a, b, j[p], j[q]); if (d > r + (zone === "head" ? slack : slack * 0.5)) continue; const k = zone === "head" ? 0 : zone === "torso" ? 1 : 2; if (k < rank) { rank = k; best = { zone, t, point: a.clone().lerp(b, t) }; } }
    return best && { ...best, eye: best.zone === "head" && eyed(this.rig, a, b) };
  }
  hurt(h: Hit) {
    if (!this.alive) return false;
    this.hp -= h.from.human ? h.damage : h.damage * 0.34; this.flinch = 1; this.wound = { by: h.from, from: h.from.pos.clone(), weapon: h.weapon };
    if (this.hp > 0) return false;
    this.alive = false; this.deaths++;
    this.rig.startRagdoll(this.vel, h.point, h.dir.clone().multiplyScalar(h.from.human ? (h.zone === "head" ? 9 : 7) : 3).add(new THREE.Vector3(0, h.zone === "head" ? 1.6 : 0.8, 0)));
    this.gunVel.copy(this.vel).addScaledVector(h.dir, 1.5).add(new THREE.Vector3(Math.random() - 0.5, 2.4, Math.random() - 0.5));
    return true;
  }
}

/** One frame of a living body: strides, recoil and the pose they add up to. */
export function animate(b: Bot, dt: number, onStep: (b: Bot) => void) {
  const sp = Math.hypot(b.vel.x, b.vel.z), before = b.phase; b.phase = (b.phase + dt / (0.68 - 0.2 * Math.min(1, sp / 5.5))) % 1; if (sp < 0.3) b.phase = 0;
  if (sp > 1.5 && b.air < 0.5 && (b.phase < before || (before < 0.5 && b.phase >= 0.5))) onStep(b);
  b.recoil *= Math.exp(-14 * dt); b.flinch *= Math.exp(-7 * dt);
  b.rig.pose({ pos: b.pos, yaw: b.yaw, pitch: THREE.MathUtils.clamp(b.pitch, -0.9, 0.9), vel: b.vel, phase: b.phase, crouch: b.crouch, aim: b.aim, recoil: b.recoil, air: b.air, flinch: b.flinch });
}
/** One frame of a dead one: the body settles and the gun falls. */
export function collapse(b: Bot, dt: number, world: Collision) {
  b.rig.stepRagdoll(dt, world);
  const g = b.rig.gun; b.gunVel.y -= 14 * dt; const step = b.gunVel.clone().multiplyScalar(dt), L = step.length(); if (L < 1e-5) return;
  const hit = world.cast(g.position, step.clone().divideScalar(L), L + 0.05);
  if (hit) { b.gunVel.set(0, 0, 0); g.position.copy(hit.point).addScaledVector(hit.normal, 0.03); g.rotation.z = Math.PI / 2; } else { g.position.add(step); g.rotateX(dt * 3); g.rotateZ(dt * 2); }
}

/** What the game needs from whoever else is on the map, whether they think here or on a server. */
export interface Cast {
  readonly bots: Bot[]; readonly enemies: Bot[];
  update(dt: number): void;
  /** A grenade from `team` landed here. */ scare(at: THREE.Vector3, radius: number, fuse: number, team?: 0 | 1): void;
  blind(b: Bot, seconds: number): void;
  /** Something heavy landed next to it. */ stagger(b: Bot, push: THREE.Vector3): void;
  dropDecoy(who: Person, p: THREE.Vector3): void;
  /** Someone fired from here, this way. */ heard(who: Person, from: THREE.Vector3, dir: THREE.Vector3, quiet: boolean): void;
}
/** The short way round to an angle. */
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Seconds a frag burns after it leaves a bot's hand, and the least between two grenades from one side. */
const FUSE = 3.6, NADE_GAP = 15;

/** Runs every bot, and quietly directs them so there is always somebody to shoot at. */
export class Squad implements Cast {
  bots: Bot[] = [];
  private taken = new Map<Post, Bot>(); private now = 0; /** seconds since each person last had an enemy in view */ private quiet = new Map<number, number>(); private made = 0; private pathBudget = 0;
  private e = new THREE.Vector3(); private h = new THREE.Vector3(); private d = new THREE.Vector3();
  /** how much farther apart fights are here than on a map the size of a street, for scoped rifles and for the rest */ private reach: number; private near: number;
  /** what each side knows about where people keep killing it from */ readonly haunts: [Haunts, Haunts]; private rallied = [-99, -99]; private lobbed = [-99, -99]; private cans: { b: Bot; n: number; kind: NadeId; pos: THREE.Vector3; vel: THREE.Vector3; t: number; down: boolean }[] = []; private thrown = 0;
  constructor(private def: MapDef, private world: Collision, private nav: Nav, private skill: BotSkill, /** never empty while this runs */ private people: () => Person[], private bullets: Bullets, private hooks: SquadHooks, private makeRig: (team: 0 | 1) => Rig, sizes: [number, number], /** true when people play on both sides, so neither side's bots go easy */ private even = false) {
    this.reach = def.wide?.reach ?? 1; this.near = Math.sqrt(this.reach); this.haunts = [new Haunts(skill.camp), new Haunts(skill.camp)];
    for (let i = 0; i < sizes[1]; i++) this.add(1); for (let i = 0; i < sizes[0]; i++) this.add(0);
  }
  add(team: 0 | 1) {
    const i = this.made++, used = new Set(this.bots.map((b) => b.name)), name = NAMES[team]!.find((n) => !used.has(n)) ?? `bot_${i}`, b = new Bot(100 + i, name, team, this.makeRig(team));
    b.brain = { do: "dead", at: this.now - 9 + (i % 5) * 0.5 }; this.bots.push(b); return b;
  }
  /** Gives up one seat, a dead bot's if there is one. */
  drop(team: 0 | 1) { const mine = this.bots.filter((b) => b.team === team), b = mine.find((o) => !o.alive) ?? mine.at(-1); if (!b) return null; this.release(b); this.bots.splice(this.bots.indexOf(b), 1); for (const o of this.bots) if (o.target === b) { o.target = null; o.seen = false; } return b; }
  /** The person a bot's plans revolve around: the nearest one alive, enemies first. */
  private focus(b: Bot): Person { const all = this.people(); let best = all[0]!, bs = Infinity; for (const p of all) { const v = p.pos.distanceTo(b.pos) + (p.team === b.team ? 30 * this.reach : 0) + (p.alive ? 0 : 500); if (v < bs) { bs = v; best = p; } } return best; }
  get enemies() { return this.bots.filter((b) => b.team === 1); }

  private sees(who: Person, p: THREE.Vector3, lift = 1.5) { return this.world.clear(who.eye(this.e), this.h.set(p.x, p.y + lift, p.z)); }

  private spawn(b: Bot) {
    const who = this.focus(b), foe = who.team !== b.team, pp = who.pos, side = b.team === 1 ? -1 : 1, spots = this.def.spawns[b.team].map((s) => new THREE.Vector3(...s));
    for (let i = 0; i < 10; i++) { const p = this.def.posts[Math.floor(Math.random() * this.def.posts.length)]!; spots.push(new THREE.Vector3(...p.cover)); }
    let best = spots[0]!, bs = -Infinity;
    for (const s of spots) {
      const d = s.distanceTo(pp); let v = -Math.abs(d - (foe ? 44 * this.reach : 14 * this.near)) * (0.05 / this.reach) + Math.random() * 1.2;
      if (foe && d < 20) v -= 6; if (this.sees(who, s)) v -= foe ? 9 : 2;
      v += Math.sign((s.z - pp.z) * side) * 1.6;
      for (const o of this.bots) if (o.alive && o.team !== b.team && o.pos.distanceTo(s) < 9) v -= 3;
      for (const p of this.people()) if (p !== who && p.alive && p.team !== b.team && p.pos.distanceTo(s) < 14) v -= 5;
      if (v > bs) { bs = v; best = s; }
    }
    const n = this.nav.nearest(best); if (n < 0) return;
    b.pos.set(this.nav.x[n]!, this.nav.y[n]!, this.nav.z[n]!); b.vel.set(0, 0, 0); b.hp = 100; b.alive = true; b.life++; b.heat = 0; b.target = null; b.seen = false; b.crouch = 0; b.aim = 0; b.charge = 0; b.flinch = 0; b.blind = -9; b.flee = null;
    b.wound = b.felt = b.mind = b.burnt = b.lost = null; b.fresh = b.chase = false; b.shy = 0; b.burst = 0;
    const was = b.held; b.wear(choose({ snipers: this.bots.filter((o) => o !== b && o.alive && o.team === b.team && scoped(o.held)).length, most: this.def.wide?.snipers, last: b.life > 1 ? was : null, push: !!this.hot(b) && Math.random() < 0.5 })); if (b.held !== was || b.life === 1) this.hooks.arm(b);
    b.yaw = b.team === 1 ? Math.PI : 0; b.pitch = 0; b.brain = { do: "think" }; b.rig.setVisible(true);
  }

  private release(b: Bot) { for (const [p, o] of this.taken) if (o === b) this.taken.delete(p); }

  /** The spot this bot's side has had the most trouble from, near enough to do something about. */
  private hot(b: Bot): { h: Haunt; id: number; heat: number } | null {
    const mine = this.haunts[b.team]; let best: { h: Haunt; id: number; heat: number } | null = null;
    for (const p of this.people()) { const h = mine.of(p.id), heat = mine.heat(p.id); if (p.team !== b.team && h && heat > (best?.heat ?? 0) && h.at.distanceTo(b.pos) < 80 * this.reach) best = { h, id: p.id, heat }; } return best;
  }
  /** Every bot finds its own way: the same trip costs each of them a little differently, block by block, so they don't walk in line. */
  private ways(b: Bot) { const k = b.id * 7 + b.life; return (x: number, z: number) => { const s = Math.sin(Math.floor(x / 5) * 12.9 + Math.floor(z / 5) * 78.2 + k) * 43758.5; return 1 + (s - Math.floor(s)) * 0.5; }; }
  /** A way round to someone's spot that keeps out of the direction they've been shooting. */
  private flank(b: Bot, { h, id }: { h: Haunt; id: number }) {
    const own = this.ways(b), path = this.nav.path(b.pos, h.at, (x, z) => { const dx = x - h.at.x, dz = z - h.at.z, L = Math.hypot(dx, dz); return own(x, z) * (L > 4 && L < 55 && (dx * h.watch.x + dz * h.watch.z) / L > 0.78 ? 5 : 1); });
    if (!path?.length || path.at(-1)!.distanceTo(h.at) > 6) return false;
    b.brain = { do: "travel", path, i: 0, post: null, stuck: 0, after: id }; this.rallied[b.team] = this.now; return true;
  }

  private plan(b: Bot) {
    this.release(b);
    const who = this.focus(b), foe = who.team !== b.team, pp = who.pos, side = b.team === 1 ? -1 : 1, urgent = foe && who.alive && (this.quiet.get(who.id) ?? 0) > 2.5, sniper = b.drill.charge > 0, hot = this.hot(b), mates = this.bots.filter((o) => o !== b && o.alive && o.team === b.team);
    // one at a time, a few seconds apart: a camper gets a steady trickle, never the whole side at once
    if (hot && !sniper && this.now - this.rallied[b.team]! > this.skill.rally && mates.filter((o) => o.brain.do === "travel" && o.brain.after !== undefined).length < Math.ceil(hot.heat * this.skill.push) && this.flank(b, hot)) return;
    const watching = hot ? mates.filter((o) => "post" in o.brain && o.brain.post && o.mind?.at === hot.h.at).length < 1 + Math.round(hot.heat * 1.5) : false;
    if (Math.random() < (foe ? 0.22 : 0.3) && !urgent && !watching) {
      const lane = this.def.lanes[Math.floor(Math.random() * this.def.lanes.length)]!, fwd = b.team === 1 ? [...lane].reverse() : lane;
      const goal = fwd.find((p) => (p[2] - b.pos.z) * -side > (14 + Math.random() * 16) * this.near) ?? fwd.at(-1)!;
      const path = this.nav.path(b.pos, this.d.set(...goal), this.ways(b)); if (path?.length) { b.brain = { do: "travel", path, i: 0, post: null, stuck: 0 }; return; }
    }
    let best: Post | null = null, bs = -Infinity, over = false; const eye = hot && new THREE.Vector3(hot.h.at.x, hot.h.at.y + 1.5, hot.h.at.z);
    for (let i = 0; i < 16; i++) {
      const p = this.def.posts[Math.floor(Math.random() * this.def.posts.length)]!; if (this.taken.has(p) || p === b.burnt) continue;
      this.d.set(...p.peek); const dp = this.d.distanceTo(pp), db = this.d.distanceTo(b.pos);
      let v = Math.random() * 1.6 - db * (0.035 / this.near) + (p.marksman ? (sniper ? 1.5 : -2.5) : 0);
      if (foe) { v += dp < 11 ? -5 : dp > 78 * this.reach ? -2 : 0.6 - Math.abs(dp - b.drill.range * (sniper ? this.reach : this.near)) * (0.02 / this.near); if (this.sees(who, this.d)) v += urgent ? 6 : 2.1; v += Math.sign((this.d.z - pp.z) * side) * 1.3; }
      else { v += -Math.abs(this.d.z - pp.z) * (0.05 / this.reach) + (p.team === b.team ? 1 : 0); if (dp < 4) v -= 3; }
      const view = watching && eye!.distanceTo(this.d) > 11 && this.world.clear(eye!, this.h.set(this.d.x, this.d.y + 1.5, this.d.z)); if (view) v += 5;
      if (v > bs) { bs = v; best = p; over = view; }
    }
    if (!best) return;
    const path = this.nav.path(b.pos, this.d.set(...best.cover), this.ways(b)); if (!path) return;
    this.taken.set(best, b); b.shy = 0; b.brain = { do: "travel", path, i: 0, post: best, stuck: 0 }; if (over) b.mind = { at: hot!.h.at, until: this.now + 25 };
  }

  update(dt: number) {
    this.now += dt; this.pathBudget = 2;
    for (const p of this.people()) { this.quiet.set(p.id, (this.quiet.get(p.id) ?? 0) + dt); if (p.decoy && p.decoy.until < this.now) p.decoy = null; if (!p.alive) for (const h of this.haunts) h.forget(p.id); }
    for (const h of this.haunts) h.update(dt); this.nades(dt);
    for (const b of this.bots) {
      if (!b.alive) {
        if (b.brain.do !== "dead") { this.release(b); this.mourn(b); b.brain = { do: "dead", at: this.now }; }
        const since = this.now - (b.brain as { at: number }).at;
        if (since < 6 && b.rig.root.visible) collapse(b, dt, this.world);
        if (since > (b.team === 1 || this.even ? 2.4 : 3.2)) this.spawn(b);
        continue;
      }
      this.look(b, dt); this.wake(b); this.act(b, dt); this.shoot(b, dt); animate(b, dt, this.hooks.step);
    }
  }
  /** A bot went down. Its side learns where from, and whoever is nearest looks that way. */
  private mourn(b: Bot) {
    const s = b.wound; if (!s || Object.values(NADES).some((n) => n.name === s.weapon)) return;
    if (s.by.human) this.haunts[b.team].killed(s.by.id, s.from, b.pos, (s.by as Person).notice > 0.3 ? 0.6 : 1);
    this.bots.filter((o) => o.alive && o.team === b.team && !o.target && o.pos.distanceTo(b.pos) < 30).sort((p, q) => p.pos.distanceToSquared(b.pos) - q.pos.distanceToSquared(b.pos)).slice(0, 1 + Math.round(this.skill.wits * 1.5)).forEach((o) => { if (Math.random() < this.skill.wits) { o.mind = { at: s.from, until: this.now + 3 }; o.nextLook = 0; } });
  }
  heard(who: Person, from: THREE.Vector3, dir: THREE.Vector3, quiet: boolean) {
    let near = false;
    for (const b of this.bots) {
      if (!b.alive || b.team === who.team) continue; const c = b.chest(this.h).sub(from), D = c.length();
      if (!quiet && D < 40) { near = true; if (!b.target) { b.nextLook = 0; if (Math.random() < this.skill.wits * 0.5) b.mind = { at: from.clone(), until: this.now + 2 }; } }
      const along = c.dot(dir); if (along > 2 && c.addScaledVector(dir, -along).length() < 1.1) this.spook(b);
    }
    if (near) this.haunts[who.team ? 0 : 1].sign(who.id, who.pos);
  }
  /** A round came close: the quick ones duck, and nobody stays where they've been found twice. */
  private spook(b: Bot) {
    const br = b.brain; b.shy++; if (br.do !== "peek" && br.do !== "hide") return;
    if (br.do === "peek" && Math.random() < this.skill.wits * 0.6) b.brain = { do: "hide", post: br.post, until: this.now + 0.6 + Math.random() * 0.8 };
    if (b.shy >= 2 && Math.random() < this.skill.wits) { b.burnt = br.post; b.brain = { do: "think" }; }
  }
  /** Now and then something lands on a spot that's been giving trouble: smoke across the view first, a frag to move them on once it's bad. */
  private nades(dt: number) {
    for (const team of [0, 1] as const) {
      if (this.now - this.lobbed[team]! < NADE_GAP) continue; const b = this.bots[Math.floor(Math.random() * this.bots.length)]; if (!b?.alive || b.team !== team || b.target || b.reload > 0 || this.now < b.blind) continue;
      const hot = this.hot(b); if (!hot || hot.heat < 0.5) continue; const { at, watch } = hot.h, L = b.pos.distanceTo(at); if (L < 9 || L > 34) continue;
      const kind: NadeId = this.skill.frag && hot.heat > 0.7 && Math.random() < 0.6 ? "frag" : "smoke", a = Math.random() * 6.28, to = kind === "smoke" ? at.clone().addScaledVector(watch, 6.5) : at.clone().add(new THREE.Vector3(Math.cos(a), 0, Math.sin(a)).multiplyScalar(1.5 + Math.random() * 2));
      const pos = b.head(new THREE.Vector3()).add(new THREE.Vector3(0, 0.25, 0)), vel = aimLob(this.world, pos, to); if (!vel) continue;
      const n = 1e6 + this.thrown++; this.lobbed[team] = this.now; b.nextShot = Math.max(b.nextShot, 0.9); this.hooks.nade(b, n, kind, pos, vel); this.cans.push({ b, n, kind, pos, vel: vel.clone(), t: 0, down: false });
    }
    this.cans = this.cans.filter((c) => {
      c.t += dt; const floor = fly(this.world, c.pos, c.vel, dt); if (floor && !c.down) { c.down = true; if (c.kind === "frag") this.scare(floor, 8, FUSE - c.t, c.b.team); }
      if (c.kind === "smoke" ? !c.down && c.t < 5 : c.t < FUSE) return true; this.hooks.burst(c.b, c.n, c.kind, c.pos, c.kind === "frag" ? this.skill.frag : 0); return false;
    });
  }
  /** Enemies of `team` close enough to notice run after a beat, slower ones too late. */
  scare(at: THREE.Vector3, radius: number, fuse: number, team: 0 | 1 = 0) {
    for (const b of this.bots) if (b.team !== team && b.alive && this.now > b.blind && b.pos.distanceTo(at) < radius && this.world.clear(b.head(new THREE.Vector3()), at.clone().add(new THREE.Vector3(0, 0.25, 0)))) b.flee = { from: at.clone(), at: this.now + 0.35 + this.skill.react * (0.5 + Math.random() * 1.2), until: this.now + fuse };
  }
  stagger(b: Bot, push: THREE.Vector3) { b.vel.add(push); b.flinch = 1; b.heat = b.charge = b.burst = 0; b.react = Math.max(b.react, FRIGHT); }
  blind(b: Bot, seconds: number) { b.blind = Math.max(b.blind, this.now + seconds); b.target = null; b.seen = false; b.heat = b.charge = 0; b.flee = null; }
  dropDecoy(who: Person, p: THREE.Vector3) { who.decoy = { pos: p.clone(), until: this.now + 1.3 }; for (const b of this.bots) if (b.target === who) b.heat *= 0.3; }

  private look(b: Bot, dt: number) {
    if (this.now < b.blind) { b.flinch = Math.max(b.flinch, 0.7); return; }
    b.nextLook -= dt;
    if (b.nextLook <= 0) {
      b.nextLook = 0.12 + Math.random() * 0.06;
      const eye = this.e.copy(b.rig.j.head), f = this.d.set(-Math.sin(b.yaw), 0, -Math.cos(b.yaw)).clone();
      let best: Actor | null = null, bs = Infinity;
      const consider = (a: Actor) => {
        if (!a.alive || a.team === b.team) return;
        const c = a.chest(new THREE.Vector3()), D = c.distanceTo(eye); if (D > 95 * (b.drill.charge > 0 ? this.reach : 1)) return;
        const dir = c.clone().sub(eye).normalize(); if (dir.dot(f) < -0.1 && b.target !== a && D > 7) return;
        const v = D * (a.human ? 0.8 : 1) - (a === b.target ? 8 : 0); if (v > bs) return;
        const hd = a.head(new THREE.Vector3());
        if (!this.world.clear(eye, hd) && !this.world.clear(eye, c)) return;
        if (this.hooks.smoked(eye, c)) return;
        bs = v; best = a;
      };
      for (const p of this.people()) consider(p); for (const o of this.bots) consider(o);
      const t = best as Actor | null;
      if (t && t !== b.target) { b.react = (this.skill.react + Math.random() * Math.min(0.35, this.skill.react * 1.3)) * (b.team === 0 && !this.even ? 1.3 : 1) + (t.human ? (t as Person).notice : 0); b.heat = 0; b.fresh = true; b.chase = false;
        // already looking down the right line with the gun up, so it's quicker
        const c = t.pos; if (this.skill.fight && b.aim > 0.5 && Math.abs(turn(Math.atan2(-(c.x - b.pos.x), -(c.z - b.pos.z)) - b.yaw)) < 0.35) b.react *= 0.7;
        if (t.human && Math.random() < this.skill.fight) this.call(b, t);
      }
      b.seen = !!t; if (t) { b.target = t; b.lastSeen = this.now; b.lost = { at: (t.human && (t as Person).decoy?.pos || t.pos).clone(), until: this.now + 10 }; if (t.human && !(t as Person).decoy) this.haunts[b.team].sign(t.id, t.pos); } else if (this.now - b.lastSeen > 1.2) { if (b.target?.human && b.target.alive && b.drill.charge === 0 && Math.random() < this.skill.fight) b.chase = true; b.target = null; }
    }
    for (const p of this.people()) if (p.team !== b.team && this.quiet.get(p.id)! > 0 && this.sees(p, b.pos, 1.6)) this.quiet.set(p.id, 0);
  }

  /** Tells whoever is near and free where it's looking. */
  private call(b: Bot, t: Actor) { for (const o of this.bots) if (o !== b && o.alive && o.team === b.team && !o.target && o.pos.distanceTo(b.pos) < 30) o.lost = { at: ((t as Person).decoy?.pos ?? t.pos).clone(), until: this.now + 6 }; }
  /** Decides, once each time, what to do about a hit it lived through or an enemy it met in the open. */
  private wake(b: Bot) {
    if (!this.skill.fight || this.now < b.blind || b.flee) return; const w = b.wound, clever = Math.random() < this.skill.fight;
    if (w && w !== b.felt) {
      b.felt = w; if (!b.target) { b.mind = { at: w.from, until: this.now + 2.5 }; b.nextLook = 0; }
      if (clever && b.brain.do === "peek") { b.brain = { do: "hide", post: b.brain.post, until: this.now + 0.7 + Math.random() }; return; }
      if (clever && b.brain.do !== "hide" && !(b.brain.do === "travel" && b.brain.bolt) && this.bolt(b, w.from)) return;
    }
    if (!b.fresh || !b.seen || !b.target || b.react > 0.12) return; b.fresh = false;
    // caught out in the open: dodge and shoot, or get behind something
    if (b.brain.do !== "travel" || b.brain.bolt || !clever) return;
    if ((b.drill.charge > 0 || b.reload > 0 || b.hp < 60 || Math.random() < 0.35) && this.bolt(b, b.target.pos)) return;
    this.release(b); b.brain = { do: "duel", until: this.now + 1.4 + Math.random() * 1.6, side: Math.random() < 0.5 ? 1 : -1, flip: this.now + 0.3 + Math.random() * 0.5, low: false };
  }
  /** Runs for the nearest cover that hides it from there. */
  private bolt(b: Bot, from: THREE.Vector3) {
    if (this.pathBudget <= 0) return false; const eye = from.clone().setY(from.y + 1.6), at = (p: Post) => this.d.set(...p.cover).distanceTo(b.pos);
    const near = this.def.posts.filter((p) => !this.taken.has(p) && p !== b.burnt && at(p) < 16 * this.near).sort((p, q) => at(p) - at(q)).slice(0, 10), post = near.find((p) => !this.world.clear(eye, this.h.set(p.cover[0], p.cover[1] + 1.2, p.cover[2]))); if (!post) return false;
    this.pathBudget--; const path = this.nav.path(b.pos, this.d.set(...post.cover)); if (!path?.length || path.length > 45) return false;
    this.release(b); this.taken.set(post, b); b.shy = 0; b.brain = { do: "travel", path, i: 0, post, stuck: 0, bolt: true }; return true;
  }
  /** Goes to see whether they're still where it lost them. Only a few at a time. */
  private hunt(b: Bot) {
    b.chase = false; const l = b.lost; if (!l || this.now > l.until || this.bots.filter((o) => o !== b && o.alive && o.team === b.team && o.brain.do === "travel" && o.brain.hunt).length >= this.skill.push) return false;
    this.pathBudget--; const path = this.nav.path(b.pos, l.at, this.ways(b)); if (!path?.length || path.at(-1)!.distanceTo(l.at) > 4) return false;
    this.release(b); b.brain = { do: "travel", path, i: 0, post: null, stuck: 0, hunt: l.at.clone() }; l.until = this.now + 12; return true;
  }

  private act(b: Bot, dt: number) {
    if (b.chase && !b.target && b.brain.do !== "think" && b.reload <= 0 && this.pathBudget > 0 && !(b.brain.do === "travel" && b.brain.bolt)) this.hunt(b);
    const br = b.brain, after = br.do === "travel" && br.after !== undefined ? this.haunts[b.team].of(br.after) : undefined, want = new THREE.Vector3(); let speed = 0, crouch = 0;
    if (br.do === "think") { if (this.pathBudget-- > 0) this.plan(b); }
    else if (br.do === "travel" && br.after !== undefined && (!after || this.swept(b, after, br.after))) b.brain = { do: "think" };
    else if (br.do === "travel" && br.hunt && !b.seen && br.hunt.distanceTo(b.pos) < 6 && this.world.clear(b.rig.j.head, this.h.set(br.hunt.x, br.hunt.y + 1.2, br.hunt.z))) { b.lost = null; b.brain = { do: "think" }; }
    else if (br.do === "duel") {
      const t = b.target; if (!t || !b.seen || b.reload > 0 || this.now > br.until) { if (!t || !this.bolt(b, t.pos)) b.brain = { do: "think" }; }
      else {
        if (this.now > br.flip) { br.side = br.side === 1 ? -1 : 1; br.flip = this.now + 0.35 + Math.random() * 0.6; br.low = Math.random() < this.skill.fight * 0.25; }
        const to = this.d.subVectors(t.pos, b.pos).setY(0), L = to.length(); to.divideScalar(L || 1); const step = () => want.set(-to.z * br.side, 0, to.x * br.side).addScaledVector(to, L > b.drill.range * 1.2 ? 0.5 : L < 7 ? -0.5 : 0).normalize(), open = () => this.nav.floor(this.h.copy(b.pos).addScaledVector(want, 0.8)) !== null;
        step(); speed = br.low ? 1.8 : 3.9; crouch = br.low ? 0.7 : 0; if (!open()) { br.side = br.side === 1 ? -1 : 1; step(); if (!open()) speed = 0; }
      }
    } else if (br.do === "travel") {
      const p = br.path[br.i];
      if (!p) { b.brain = br.post ? { do: "hide", post: br.post, until: this.now + 0.2 + Math.random() * 0.7 } : { do: "think" }; }
      else {
        want.subVectors(p, b.pos).setY(0); const L = want.length();
        if (L < 0.35) br.i++; else { want.divideScalar(L); speed = br.bolt ? 5.9 : br.hunt && br.hunt.distanceTo(b.pos) < 12 ? 3.4 : b.seen && b.react <= 0 && b.reload <= 0 ? (after && b.target!.pos.distanceTo(b.pos) < 6 ? 1.2 : 3.1) : 5.3; }
        // a sitting duck stops where it is when it sees you
        const duck = !this.skill.damage && b.seen && !!b.target?.human; if (duck) speed = 0;
        br.stuck = !duck && b.vel.lengthSq() < 0.3 ? br.stuck + dt : 0; if (br.stuck > 1.1) b.brain = { do: "think" };
      }
    } else if (br.do === "hide") {
      const g = this.d.set(...br.post.cover); want.subVectors(g, b.pos).setY(0); const L = want.length(); if (L > 0.25) { want.divideScalar(L); speed = 3.4; }
      crouch = br.post.crouch ? 0.6 : 0;
      // sometimes a quick look, sometimes a long one, not always as far out or as tall
      if (this.now > br.until && b.reload <= 0) b.brain = { do: "peek", post: br.post, until: this.now + (Math.random() < this.skill.wits * 0.3 ? 0.9 : 1.5 + Math.random() * 1.5) * this.skill.peek + b.drill.charge * 0.6, at: new THREE.Vector3(...br.post.cover).lerp(this.d.set(...br.post.peek), 0.8 + Math.random() * 0.2), low: br.post.crouch ? 0.75 : Math.random() < this.skill.wits * 0.25 ? 0.7 : 0 };
    } else if (br.do === "peek") {
      want.subVectors(br.at, b.pos).setY(0); const L = want.length();
      if (L > 0.22) { want.divideScalar(L); speed = 2.9; } else crouch = br.low;
      if (b.reload > 0) b.brain = { do: "hide", post: br.post, until: this.now + b.reload }; else if (this.now > br.until) b.brain = Math.random() < (!this.skill.fight ? 0.3 : this.now - b.lastSeen > 4 ? 0.55 : 0.25) ? { do: "think" } : { do: "hide", post: br.post, until: this.now + (0.5 + Math.random() * 1.0) / Math.sqrt(this.skill.peek) };
    }
    const blind = this.now < b.blind;
    if (blind) { speed *= 0.25; crouch = 0.5; } else if (b.flee) { if (this.now > b.flee.until) { b.flee = null; b.brain = { do: "think" }; } else if (this.now > b.flee.at) { want.subVectors(b.pos, b.flee.from).setY(0).normalize(); speed = 5.8; crouch = 0; } }
    for (const o of this.bots) if (o !== b && o.alive) { const dx = b.pos.x - o.pos.x, dz = b.pos.z - o.pos.z, d2 = dx * dx + dz * dz; if (d2 < 0.7 && d2 > 1e-4 && Math.abs(b.pos.y - o.pos.y) < 1) { const k = (0.7 - d2) * 1.6; want.x += dx * k; want.z += dz * k; speed = Math.max(speed, 1.2); } }
    const e = 1 - Math.exp(-9 * dt); b.vel.x += (want.x * speed - b.vel.x) * e; b.vel.z += (want.z * speed - b.vel.z) * e;
    const next = this.d.set(b.pos.x + b.vel.x * dt, b.pos.y, b.pos.z + b.vel.z * dt), y = this.nav.floor(next);
    if (y !== null) { b.pos.set(next.x, b.pos.y + (y - b.pos.y) * Math.min(1, 16 * dt), next.z); } else if (b.flee) { const s = b.pos.x * 7 + b.id; b.vel.set(Math.cos(s) * 3, 0, Math.sin(s) * 3); }
    // cut a corner over nothing: back onto the walkable cell beside it, or every new plan would step off the same edge
    else { const n = this.nav.nearest(b.pos); if (n >= 0) b.pos.set(this.nav.x[n]!, this.nav.y[n]!, this.nav.z[n]!); b.vel.set(0, 0, 0); b.brain = { do: "think" }; }
    b.crouch += (crouch - b.crouch) * (1 - Math.exp(-8 * dt));
  }

  /** Close enough to see the spot for itself. If nobody's there, word gets round. */
  private swept(b: Bot, h: Haunt, id: number) { if (b.seen || h.at.distanceTo(b.pos) > 7 || !this.world.clear(b.rig.j.head, this.h.set(h.at.x, h.at.y + 1.2, h.at.z))) return false; this.haunts[b.team].forget(id); return true; }

  private shoot(b: Bot, dt: number) {
    const t = b.target, sp = Math.hypot(b.vel.x, b.vel.z); let ty: number, tp = 0; b.react -= dt; b.nextShot -= dt;
    const { gun, drill } = b, marks = drill.charge > 0;
    if (b.reload > 0) { b.reload -= dt; if (b.reload <= 0) b.mag = gun.mag; } else if (b.mag <= 0 || (!t && b.mag < gun.mag * 0.4 && this.now - b.lastSeen > 2)) { b.reload = gun.reload; b.burst = 0; b.charge = 0; }
    if (t && (b.seen || this.now - b.lastSeen < 0.8)) {
      const decoy = t.human ? (t as Person).decoy : null, c = decoy ? this.h.copy(decoy.pos).setY(decoy.pos.y + 1.2) : b.seen || !b.lost ? t.chest(this.h) : /* out of sight: the corner they went behind, not where they are now */ this.h.copy(b.lost.at).setY(b.lost.at.y + 1.2), from = b.rig.j.chest;
      const speed = marks ? 260 : this.skill.bullet * Math.sqrt(gun.velocity / 620), lead = (c.distanceTo(from) / speed) * 0.6; if (!decoy && b.seen) c.addScaledVector(t.vel, lead);
      const v = this.d.subVectors(c, from); ty = Math.atan2(-v.x, -v.z); tp = Math.atan2(v.y, Math.hypot(v.x, v.z));
      // it finds its aim fast on somebody standing, slower on a runner, and never on somebody hopping flat out
      const run = Math.hypot(t.vel.x, t.vel.z); b.heat = THREE.MathUtils.clamp(b.heat + ((this.skill.fight ? 0.85 - 0.95 * Math.min(1, run / 10) : /* the easy ones only ever find somebody standing */ 0.75 - Math.min(1, run / 7.5)) / this.skill.settle) * dt, 0, 1);
      b.aim += ((b.reload > 0 ? 0.3 : 1) - b.aim) * (1 - Math.exp(-10 * dt));
      const off = Math.abs(Math.atan2(Math.sin(ty - b.yaw), Math.cos(ty - b.yaw)));
      if (b.react <= 0 && (b.seen || (!marks && this.skill.fight > 0.5 && this.now - b.lastSeen < 0.5)) && off < 0.16 && b.reload <= 0 && this.skill.damage > 0) {
        const pulls = () => { b.burst = b.burst > 0 ? b.burst - 1 : drill.pull[0] + Math.floor(Math.random() * (drill.pull[1] - drill.pull[0] + 1)) - 1; this.fire(b, speed); }, rest = () => drill.rest[0] + Math.random() * (drill.rest[1] - drill.rest[0]);
        // the glint gives you time to move; steadying a scope on the run takes longer
        if (marks) { b.charge += dt * (sp > 2.5 ? 0.5 : 1); if (b.charge > 0) this.hooks.glint(b); if (b.charge > drill.charge && b.nextShot <= 0) { pulls(); b.charge = b.burst > 0 ? drill.charge - 0.5 : -rest(); } }
        else if (b.nextShot <= 0) { const late = Math.max(b.nextShot, -0.02); pulls(); b.nextShot = b.burst > 0 ? gun.cycle + late : rest(); }
      }
    } else {
      const m = b.mind && this.now < b.mind.until ? b.mind.at : null, last = m ?? (b.lost && this.now < b.lost.until ? b.lost.at : null) ?? this.hot(b)?.h.at;
      const wary = this.skill.fight && last && (b.brain.do === "peek" || b.brain.do === "hide" || (b.brain.do === "travel" && b.brain.hunt && last.distanceTo(b.pos) < 14));
      b.charge = 0; b.heat = 0; ty = wary ? Math.atan2(-(last.x - b.pos.x), -(last.z - b.pos.z)) : m && (sp < 3.5 || b.mind!.until - this.now < 3) ? Math.atan2(-(m.x - b.pos.x), -(m.z - b.pos.z)) : sp > 0.8 ? Math.atan2(-b.vel.x, -b.vel.z)
        // it never knows where you really are: it watches the last place it has word of, or sweeps the far end of the map
        : last ? Math.atan2(-(last.x - b.pos.x), -(last.z - b.pos.z)) : (b.team === 1 ? Math.PI : 0) + Math.sin(this.now * 0.6 + b.id) * 0.8;
      b.aim += ((b.reload > 0 ? 0 : b.brain.do === "peek" || m || wary ? 0.85 : 0) - b.aim) * (1 - Math.exp(-6 * dt));
    }
    const dy = Math.atan2(Math.sin(ty - b.yaw), Math.cos(ty - b.yaw)); b.yaw += dy * (1 - Math.exp(-9 * dt)); b.pitch += (tp - b.pitch) * (1 - Math.exp(-9 * dt));
  }
  private fire(b: Bot, speed: number) {
    const marks = b.drill.charge > 0, spread = THREE.MathUtils.degToRad(this.skill.aim * (marks ? 0.32 / this.near : 1 - 0.78 * b.heat) * (b.team === 0 && !this.even ? 1.1 : 1) + 0.12), a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * spread, o = b.rig.breech;
    const aimAt = b.target!, decoy = aimAt.human ? (aimAt as Person).decoy : null, mult = b.team === 1 || this.even ? this.skill.damage : 13, c = decoy ? decoy.pos.clone().setY(decoy.pos.y + 1.2) : !b.seen && b.lost ? b.lost.at.clone().setY(b.lost.at.y + 1.2) : aimAt.chest(new THREE.Vector3()).addScaledVector(aimAt.vel, (aimAt.pos.distanceTo(b.pos) / speed) * 0.6);
    const d = c.sub(o).normalize(), x = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, 1, 0)).normalize(), y = new THREE.Vector3().crossVectors(x, d);
    d.addScaledVector(x, Math.cos(a) * r).addScaledVector(y, Math.sin(a) * r).normalize();
    this.bullets.fire({ origin: o, muzzle: o, dir: d, speed, power: 0.4, from: b, gun: b.drill.round, slack: 0, tags: noTags(), ...tracer(b), mult });
    b.recoil = 1; b.mag--; this.hooks.shot(b, { origin: o, dir: d, speed, mult });
  }
}
/** What a bot's round looks like in flight. Slower than yours, and coloured, so you can see it coming. */
export const tracer = (b: Bot) => ({ color: b.team === 1 ? 0xff5a3c : 0x59c8ff, wake: !rapid(b.gun), light: rapid(b.gun) });
