import * as THREE from "three";
import type { Audio } from "../engine/audio";
import type { Collision } from "../engine/world";
import type { Action, Input } from "../engine/input";
import type { Live } from "../net/live";
import { WorksHud } from "../ui/works";
import type { Actor } from "./actor";
import type { Bot } from "./bots";
import { MOUNTED, type Rifle } from "./config";
import type { Fx } from "./fx";
import type { Player } from "./player";
import { Spotting } from "./spotting";
import { FALL, GRENADE_TURRET, MOUNT, STRIKE, WORKS, isRuin, isWall, reaching, shellsOf, type Mount, type Works, type WorkEvent, pivotOf } from "./works";
import type { Ward } from "./zombies";
import { EYE, Worksite, perched } from "./worksite";
import { closer, faced } from "./facts";

/** Seconds the key is held to spend, and under which a press is a tap. */
const HOLD = 0.5, TAP = 0.22;
/** Metres a zombie has to be away for the key to build rather than stab. */
const ELBOWS = 3;
/** Seconds you look at something before there's more about it, seconds that stays once you look away, and metres one of them has to be off for you to have the time. */
const STARE = 0.3, LINGER = 0.25, CALM = 12;
/** How far up and down a mounted gun points. */
const TILT = [-1.4, 0.8] as const;
const A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3();

/** What the works need of the game they're played in. */
export interface Ground {
  player: Player; self: Actor; input: Input; audio: Audio; fx: Fx; world: Collision; root: HTMLElement; live: Live | null; key(a: Action): string; say(text: string): void; /** the way you're looking */ aim(): THREE.Vector3; /** you're looking down your sight */ aiming(): boolean; /** how far the map goes */ bounds(): THREE.Box3; /** how fast the mouse is set */ sens(): number;
  zombies(): readonly Bot[]; /** anybody by id, but you */ who(id: number): Bot | undefined; shoot(from: THREE.Vector3, muzzle: THREE.Vector3, dir: THREE.Vector3, gun: Rifle): void; /** everything you carry is full again */ refill(): void; /** opens the armory at a plot */ armory(i: number): void; /** you're hurt, and left alone for long enough to heal */ hurt(): boolean; jolt(k: number): void;
}
/** Your side of what gets built: the key you build, climb and load up with, the gun you sit at, the strikes you call, and what all of it looks and sounds like. In a live run the server owns the works, and this asks. */
export class Builder {
  site: Worksite; private hud: WorksHud; private held = 0; /** the key has done its work, and has to come up first */ private spent = false; private heat = 0; private over = false; private cool = 0; /** the controller you aim a strike on */ readonly spotting: Spotting; private called: { at: THREE.Vector3; wide: number; left: number } | null = null; private offer: { i: number; short: boolean } | null = null;
  /** just climbed off, before the server has said so */ private off = 0; private was = -1; private shots = new Map<number, number>(); /** seconds you've been at this gun */ private since = 0; private boosted = new Map<string, Rifle>(); private told: unknown = null; private busy = false;
  constructor(readonly works: Works, private g: Ground) { this.site = new Worksite(works, this.crumbled); this.hud = new WorksHud(g.root);
    this.spotting = new Spotting(works, { player: g.player, input: g.input, world: g.world, aim: g.aim, bounds: g.bounds, sens: g.sens, call: (at) => { if (g.live) g.live.callDown(at); else works.call(at, g.self); }, heard: (e) => g.audio.play(e === "no" ? "dry" : e === "up" ? "zoom" : "ready", { bus: "ui" }) });
  }
  /** A bit has come out of a wall: dust, and a knock you can hear from inside. */
  private crumbled = ({ at, plan }: Ward) => { const wood = plan.wall?.of === "logs"; this.g.fx.puff(at.clone().setY(at.y + 1.2), wood ? 0xc9a777 : 0xd6cdbd, 16, 1.8, 0.9); this.g.audio.play(wood ? "hit_wood" : "hit_stone", { at, gain: 2, rate: 0.7, vary: 0.1 }); };
  /** What the last place was drawn with. It's let go once the new one has been on screen: they share their shaders, and with nobody holding those they'd be built again in the middle of a run. */ private old: { site: Worksite; frames: number } | null = null;
  private letGo() { this.old?.site.drop(); this.old = null; }
  /** The place is another one, with the spots it has. */
  resite() { this.letGo(); this.old = { site: this.site, frames: 3 }; this.site = new Worksite(this.works, this.crumbled); this.was = -1; this.off = this.held = 0; this.busy = false; this.offer = this.called = null; this.eyed = this.about = -1; this.spotting.stow(); this.shots.clear(); this.told = null; }
  /** The mounted gun you're at, or -1. */
  get seat() { return this.off > 0 ? -1 : this.works.seatOf(this.g.self.id); }
  /** `r` as it hits with hot rounds in it. */
  loaded(r: Rifle, more = 1): Rifle { const k = this.works.times(this.g.self.id) * more; if (k === 1) return r; const key = `${r.id}:${r.name}:${k}`; let b = this.boosted.get(key); if (!b) this.boosted.set(key, (b = { ...r, damage: { head: r.damage.head * k, torso: r.damage.torso * k, limb: r.damage.limb * k } })); return b; }
  /** What you're firing from where you sit, by its own name. */
  get gun(): Rifle { const name = this.works.tier(this.seat)?.name ?? MOUNTED.name; let g = this.boosted.get(name); if (!g) this.boosted.set(name, (g = { ...MOUNTED, name })); return g; }
  private get gunner(): Mount { return (this.seat >= 0 && this.works.mount(this.seat)) || MOUNT.gun[0]!; }

  /** Reads the keys, before anything else does. @param able whether you're up and free to use your hands */
  hands(dt: number, able: boolean) {
    const { input: i, player: p, self } = this.g, { works } = this; this.off = Math.max(0, this.off - dt); this.offer = null; const seat = this.seat, down = i.down.has("melee"); if (!down) this.spent = false;
    this.spotting.step(dt, able); if (seat >= 0 && !able) { this.leave(); return; } if (this.spotting.up) { this.held = 0; this.busy = false; return; }
    if (seat >= 0) {
      if (i.take("melee") || i.take("jump")) { this.leave(); this.spent = true; return; }
      for (const a of ["ads", "tool", "nade", "smoke", "reload", "slide", "dive", "primary", "secondary", "knife", "sight", "barrels"] as const) { i.take(a); i.release(a); } p.pitch = THREE.MathUtils.clamp(p.pitch, ...TILT); return;
    }
    const n = able && !this.crowded() ? works.near(p.pos) : -1; if (n < 0) { this.held = 0; this.busy = false; return; }
    const job = works.job(n), use = this.use(n), short = !!job && job.price > works.money; if (!job && !use) { this.held = 0; return; } this.offer = { i: n, short };
    // the key is for this and not the knife from here until it comes up
    if (i.take("melee")) this.busy = true;
    if (this.busy && down && !this.spent) { this.held += dt; if (job && this.held >= HOLD) { this.spent = true; this.held = 0; if (short || job.needs || job.wave) this.g.audio.play("dry", { bus: "ui" }); else if (this.g.live) this.g.live.build(n, works.levels[n]!, job.what); else works.build(n, works.levels[n]!, job.what, self.id); } }
    else if (!down) { if (this.busy && this.held > 0 && this.held < TAP && use) { if (works.plots[n]!.kind === "armory") this.g.armory(n); else if (works.mount(n)) { if (this.g.live) this.g.live.sit(n, true); else works.sit(n, self.id); } else if (this.g.live) this.g.live.bench(n); else if (works.plots[n]!.kind === "horn") works.blow(n, self.id); else works.bench(n, self.id); } this.held = 0; this.busy = false; }
  }
  /** what you're looking at, for how long, and what there's more about on screen just now */ private eyed = -1; private stared = 0; private away = 0; private about = -1;
  /** Works out what you're having a good look at. */
  private gazing(dt: number) {
    const { g, works } = this, p = g.player, able = g.self.alive && this.seat < 0 && !this.spotting.up && !g.aiming() && !g.zombies().some((z) => z.alive && z.pos.distanceTo(p.pos) < CALM), i = able ? faced(works, g.world, p.eyePos(), g.aim()) : -1;
    this.stared = i === this.eyed ? this.stared + dt : 0; this.eyed = i; if (!able) this.about = -1; else if (i >= 0 && this.stared >= STARE) { this.about = i; this.away = 0; } else if (i !== this.about && (this.away += dt) > LINGER) this.about = -1;
  }
  /** What a tap does here, if anything. */
  private use(n: number): string | null { const { kind } = this.works.plots[n]!; if (!this.works.works(n)) return null; const mount = this.works.mount(n); return mount ? (this.works.seats.has(n) ? null : mount.auto ? "to take it over" : "to climb on") : kind === "bench" ? (this.works.levels[n]! > 1 ? "for full ammo and rounds that hit harder" : "to fill your ammo and grenades") : kind === "armory" ? "to change what you carry" : kind === "horn" && this.works.callable ? "to call the next wave, which pays 15% more" : null; }
  /** Whether one of them is close enough that the key had better be a knife. */
  private crowded() { return this.g.zombies().some((z) => z.alive && z.pos.distanceTo(this.g.player.pos) < ELBOWS); }
  private leave() { if (this.g.live) { this.g.live.sit(0, false); this.off = 0.6; } this.works.leave(this.g.self.id); this.step(); }
  /** You're standing on the floor beside it again. */
  private step() { if (this.was < 0) return; const q = this.works.plots[this.was]!, { player: p } = this.g; this.was = -1; p.place(A.copy(q.at).add(B.set(Math.sin(p.yaw), 0, Math.cos(p.yaw)).multiplyScalar(0.9)).setY(q.at.y + 0.05).clone(), p.yaw, p.pitch); this.g.audio.play("land", { gain: 0.6 }); }

  /** Once you've moved: keeps you at the gun you're on, and fires it. */
  ride(dt: number) {
    const seat = this.seat, { player: p, input: i, audio } = this.g; const g = this.gunner; if (seat !== this.was) { if (seat < 0) this.step(); else { audio.play("mag_in", { gain: 0.8 }); p.yaw = this.works.plots[seat]!.yaw; p.pitch = -0.12; this.heat = 0; this.over = false; this.cool = 0.25; this.since = 0; } this.was = seat; }
    if (seat < 0) return; this.since += dt; const q = this.works.plots[seat]!, pivot = pivotOf(q, A), { up, back } = perched(p.pitch);
    p.place(B.set(pivot.x + Math.sin(p.yaw) * back, pivot.y + up - EYE, pivot.z + Math.cos(p.yaw) * back).clone(), p.yaw, p.pitch);
    const fire = i.down.has("fire") && !this.over; this.cool -= dt; if (!fire) { this.cool = Math.max(0, this.cool); this.heat = Math.max(0, this.heat - dt / g.cool); if (this.over && this.heat <= 0.25) { this.over = false; audio.play("ready", { bus: "ui" }); } return; }
    while (this.cool <= 0) { this.cool += g.cycle; const d = p.dir(D), eye = p.eyePos(); this.g.shoot(eye, pivot.clone().addScaledVector(d, 1.5), d.clone(), this.loaded(MOUNTED, g.damage)); }
    if ((this.heat += dt / g.heat) >= 1) { this.heat = 1; this.over = true; audio.play("steam_hiss", { gain: 0.9 }); this.g.fx.puff(this.site.muzzle(seat, A, B, 1).clone(), 0xe6e2da, 14, 1.2, 1.4); }
  }
  /** Where the rounds of somebody else at a gun come out, or null when they aren't at one. */
  muzzle(id: number): THREE.Vector3 | null { const i = this.works.seatOf(id); return i < 0 ? null : this.site.muzzle(i, new THREE.Vector3(), B, 1.4); }
  /** Everything that moves by itself. */
  update(dt: number) {
    const { works, g } = this, run = g.live?.run; if (run && run !== this.told) { this.told = run; works.past = run.rest > 0 ? run.wave : run.wave - 1; works.adopt(run.works, run.wards); } else if (!g.live) works.step(dt, [{ id: g.self.id, pos: g.player.pos, up: g.self.alive, actor: g.self }]);
    if (this.called && (this.called.left -= dt) <= 0) this.called = null; this.site.mark(this.called?.at ?? null, this.called?.wide);
    if (this.old && --this.old.frames < 0) this.letGo();
    this.site.update(dt, g.player.pos, (i) => { const id = works.aims.get(i), z = id === undefined ? undefined : g.who(id); if (z?.alive) return z.chest(A).clone(); const at = works.seats.get(i); if (at === undefined) return null; if (at === g.self.id) return this.off > 0 ? null : g.player; const b = g.who(at); return b ? { yaw: b.yaw, pitch: b.pitch } : null; });
    // the owner of the run decides what a turret hits; this is only the sight and sound of it
    for (const [i, id] of works.aims) {
      const z = g.who(id), s = works.mount(i)?.auto;
      if (!z?.alive || !s || !works.works(i)) continue;
      let t = (this.shots.get(i) ?? 0) - dt;
      if (t <= 0) {
        t = Math.max(t, -0.05) + 1 / s.rate;
        const heavy = works.plots[i]!.kind === "gun", from = this.site.muzzle(i, A, D, heavy ? 1.65 : 1.05), to = z.chest(new THREE.Vector3()), near = from.distanceTo(g.player.eyePos(B));
        g.fx.trail(from.clone(), to, 0xffc877, 0.02, 0.06, false, 5);
        if (near < 60) g.fx.muzzle(from.clone(), D.clone(), heavy ? 0.8 : 0.55);
        g.audio.play(heavy ? MOUNTED.sound.shot : "shot_burst", { at: from.clone(), gain: 0.45, rate: heavy ? MOUNTED.sound.pitch : 1, over: `turret${i}`, vary: 0.05 });
      }
      this.shots.set(i, t);
    }
    this.gazing(dt); this.draw();
  }
  /** Metres from the middle of a strike to where the farthest of it lands. */
  get wide() { return STRIKE[Math.max(1, this.works.radio) - 1]!.spread; }
  /** And from there to the last of what it hurts. */
  get hurts() { return STRIKE[Math.max(1, this.works.radio) - 1]!.radius; }
  /** Something was built, used or called, by anybody. */
  event(e: WorkEvent) {
    const { audio, fx, self } = this.g, mine = e.by === self.id;
    if (e.e === "strike") { const level = Math.max(1, this.works.radio), last = FALL.first + shellsOf(e.at, level).length * FALL.gap; this.called = { at: e.at.clone(), wide: this.wide, left: last }; audio.play("whistle", { bus: "ui", gain: 0.8 }); this.g.say(mine ? "Strike on its way" : `${this.g.who(e.by)?.name ?? "A friend"} called a strike`); return; }
    if (e.e === "shell") { fx.trail(A.copy(e.at).setY(e.at.y + 130).clone(), e.at.clone(), 0xa8dcff, 0.55, 0.3, false, 9); fx.explode(e.at.clone(), 1.7); const d = e.at.distanceTo(this.g.player.pos); audio.play(d > 45 ? "blast_far" : "blast", { at: e.at, gain: 2.4, rate: 0.82, vary: 0.08 }); this.g.jolt(1.1 * Math.max(0, 1 - d / 70)); return; }
    const p = this.works.plots[e.i]; if (!p) return;
    if (e.e === "defense") {
      if (e.kind === "impact") {
        fx.explode(e.at, 0.7);
        audio.play(e.at.distanceTo(this.g.player.pos) > 45 ? "blast_far" : "blast", { at: e.at, gain: 1.25 });
      } else if (e.kind === "lob") {
        const from = this.site.muzzle(e.i, new THREE.Vector3(), D, 0.85);
        fx.muzzle(from, D, 0.4);
        const life = GRENADE_TURRET.travel, vel = A.subVectors(e.at, from).multiplyScalar(1 / life);
        vel.y += 10 * life;
        fx.emit({ pos: from, vel, life, color: 0xff9f4a, size: 0.13, drag: 0, grav: 20, glow: 3, stretch: 0.012 });
        audio.play("shot_burst", { at: from, rate: 0.65, gain: 0.75 });
      } else {
        this.site.swing(e.i);
        const from = pivotOf(p, new THREE.Vector3());
        for (let j = 0; j < 16; j++) {
          const vel = A.subVectors(e.at, from).multiplyScalar(0.65).add(B.randomDirection().multiplyScalar(1.8));
          fx.emit({ pos: from, vel, life: 0.8 + Math.random() * 0.25, color: j % 2 ? 0xd5f4ff : 0x8dcce2, size: 0.07, drag: 0.1, grav: 14, stretch: 0.025 });
        }
        fx.splash(e.at, 2.5, 1);
        audio.play("hit_water", { at: e.at, gain: 1.6, rate: 0.8 });
      }
      return;
    }
    if (e.e === "horn") { audio.play("goat_horn", { at: p.at, gain: 5, vary: 0.02 }); this.site.swing(e.i); this.g.say(mine ? "The next wave is coming" : `${this.g.who(e.by)?.name ?? "A friend"} called the next wave`); return; } if (e.e === "bench") { audio.play("mag_in", { at: p.at, gain: 1.1 }); if (mine) { this.g.refill(); audio.play("ready", { bus: "ui" }); } return; }
    if (mine) audio.play("coin_spill", { bus: "ui", gain: 0.45 }); for (const k of [0, 0.16, 0.3]) audio.play("hammer_hit", { at: p.at, gain: 1.3, delay: k, vary: 0.1 }); audio.play(p.kind === "barricade" || p.kind === "bench" || p.kind === "armory" || p.kind === "medbay" || p.kind === "horn" || p.kind === "flag" || isRuin(p.kind) || p.kind === "logs" ? "hit_wood" : p.kind === "stone" ? "hit_stone" : "hit_metal", { at: p.at, gain: 1.2, delay: 0.36 });
    if (p.kind === "flag") { /* the server says so before it says how things stand */ const name = WORKS.flag.tiers[this.works.raised - (this.g.live ? 0 : 1)]?.name ?? ""; this.g.say(this.works.grown ? name : `${name} on the way`); audio.play("levelup", { bus: "ui", gain: 0.7 }); }
    if (isRuin(p.kind)) { this.g.say(`${WORKS[p.kind].tiers[0]!.name} on the way`); audio.play("levelup", { bus: "ui", gain: 0.7 }); }
    fx.puff(p.at.clone().setY(p.at.y + 0.3), 0xc9b99a, 22, 2.4, 0.8);
  }
  private draw() {
    /* one thing asked of you at a time */ const { works, g } = this, o = this.spotting.up || this.called ? null : this.offer, job = o ? works.job(o.i) : null, seat = this.seat, radio = works.radio, hot = works.hot.get(g.self.id), verb = { build: "Build", upgrade: "Upgrade to", repair: "Repair" } as const, called = o && (works.plots[o.i]!.kind === "barricade" || isWall(works.plots[o.i]!.kind)) ? works.plots[o.i]!.name.toLowerCase() : "";
    this.hud.closer(this.about < 0 ? null : closer(works, this.about));
    this.hud.show({ money: works.money, key: g.key("melee"), hot: hot?.left ?? 0, mending: g.hurt() ? works.mending(g.player.pos) : 0, strike: radio ? { rest: works.rest, key: g.key("strike"), fire: this.spotting.up && !this.spotting.sent ? g.key("fire") : null } : null, gun: seat >= 0 ? { heat: this.heat, over: this.over, key: this.since < 4 ? g.key("melee") : null } : null,
      offer: o ? { tap: this.use(o.i), act: job ? (job.wave ? `${job.tier.name}, once you've cleared wave ${job.wave}` : job.needs ? `${job.tier.name}, after ${reaching(job.needs).name.toLowerCase()}` : job.tier.ask && !o.short ? job.tier.ask : o.short ? `${job.what === "repair" ? "Repair" : job.tier.name}, not enough money` : job.what === "repair" ? `Repair the ${called || job.tier.name.toLowerCase()}` : job.what === "build" && called ? `Board up the ${called}` : `${verb[job.what]} ${job.tier.name.toLowerCase()}`) : "", gain: job && job.what !== "repair" ? job.tier.gain : "", price: job && !job.needs && !job.wave ? job.price : null, short: o.short || !!job?.needs || !!job?.wave, held: /* a tap isn't the start of anything */ job && !o.short ? THREE.MathUtils.clamp((this.held - TAP) / (HOLD - TAP), 0, 1) : 0 } : null });
  }
  close() { this.hud.drop(); this.letGo(); this.site.drop(); }
}
