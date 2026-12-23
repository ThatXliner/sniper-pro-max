import * as THREE from "three";
import { Audio } from "../engine/audio";
import { Input } from "../engine/input";
import { shared } from "../engine/lighting";
import { Pipeline, screen } from "../engine/pipeline";
import { loadWorld, texturesReady, type World } from "../engine/world";
import { Hud, type Marker } from "../ui/hud";
import { mapById } from "../world/build";
import { noTags, segSeg, type Actor, type Hit, type ShotTags } from "./actor";
import { Squad, type Bot } from "./bots";
import { Bullets } from "./bullets";
import { DIFFICULTY, PISTOL, RIFLES, TURN, tuned, zeroLift, type Rifle, type Settings } from "./config";
import { Fx } from "./fx";
import { Gadgets } from "./gadgets";
import { dressActor, loadSoldier } from "./models";
import { Nav } from "./nav";
import { Player } from "./player";
import { Rig } from "./rig";
import { Score } from "./score";
import { ViewModel, type GunAct } from "./viewmodel";

export type Phase = "menu" | "playing" | "paused" | "over";
export interface Result { won: boolean; you: number; them: number; score: Score; time: number }
const GOAL = 75;
/** Half-height of the view through a 1x scope. */
const GLASS = 0.5625;

/** The person at the keyboard, as the bots and bullets see them. */
class Self implements Actor {
  readonly id = 1; readonly name = "You"; readonly team = 0 as const; readonly human = true;
  alive = false; hp = 100; kills = 0; deaths = 0; heads = 0; hitAt = -99;
  constructor(public body: Player, private onHurt: (h: Hit) => void) {}
  get pos() { return this.body.pos; } get vel() { return this.body.vel; }
  eye(o: THREE.Vector3) { return this.body.eyePos(o); }
  head(o: THREE.Vector3) { return this.body.eyePos(o); }
  chest(o: THREE.Vector3) { return o.set(this.pos.x, this.pos.y + this.body.bodyHeight * 0.66, this.pos.z); }
  trace(a: THREE.Vector3, b: THREE.Vector3) {
    const h = this.body.bodyHeight, lo = new THREE.Vector3(this.pos.x, this.pos.y + 0.25, this.pos.z), hi = new THREE.Vector3(this.pos.x, this.pos.y + h - 0.42, this.pos.z), eye = this.eye(new THREE.Vector3());
    const [dh, th] = segSeg(a, b, eye, eye); if (dh < 0.14) return { zone: "head" as const, t: th, point: a.clone().lerp(b, th) };
    const [d, t] = segSeg(a, b, lo, hi); return d < 0.25 ? { zone: "torso" as const, t, point: a.clone().lerp(b, t) } : null;
  }
  hurt(h: Hit) { if (!this.alive) return false; this.hp -= h.damage; this.onHurt(h); return this.hp <= 0; }
}

export class Game {
  readonly pipe: Pipeline; readonly scene = new THREE.Scene(); readonly cam = new THREE.PerspectiveCamera(60, 1, 0.06, 420);
  readonly audio = new Audio(); readonly input: Input; readonly hud = new Hud(); readonly vm = new ViewModel();
  phase: Phase = "menu"; world: World | null = null; player!: Player; self!: Self; squad!: Squad; score = new Score();
  onPhase: (p: Phase, r?: Result) => void = () => {};
  you = 0; them = 0; clock = 0; now = 0;
  private fx!: Fx; private bullets!: Bullets; private gadgets!: Gadgets; private nav!: Nav; private rigs: Rig[] = []; private soldier: Awaited<ReturnType<typeof loadSoldier>> | null = null;
  private slot: 0 | 1 = 0; private ammo: [number, number] = [0, 0]; private act: GunAct = { kind: "idle" }; private cool = 0; private pendingBolt = 0;
  private ads = 0; private adsHeld = false; private fullAt = -9; private zoomLevel = 0; private holdBreath = 0; private recoil = new THREE.Vector2(); private recoilV = new THREE.Vector2(); private shake = 0; private fovKick = 0; private trigger = 0;
  private slow = 0; private respawnIn = 0; private killer: Actor | null = null; private nemesis: Actor | null = null; private look = { x: 0, y: 0 }; private menuT = 0; private marks = new Map<Bot, number>(); private veiled = new Map<Bot, number>(); private markTick = 0; private glints = new Map<Bot, number>(); private fallRoll = 0; private hookLoop = 0; private frames: number[] = [];

  constructor(canvas: HTMLCanvasElement, public settings: Settings) {
    this.pipe = new Pipeline(canvas); this.input = new Input(canvas);
    if (settings.quality !== "high") this.pipe.setQuality(settings.quality);
    this.scene.add(this.vm.root);
    this.input.raw = settings.rawMouse; this.input.onLock = (l) => { if (!l && this.phase === "playing") this.setPhase("paused"); };
  }
  private setPhase(p: Phase, r?: Result) { this.phase = p; this.hud.root.classList.toggle("on", p === "playing"); this.onPhase(p, r); }
  get base(): Rifle { return RIFLES.find((r) => r.id === this.settings.rifle) ?? RIFLES[0]!; }
  get rifle(): Rifle { return this.slot === 1 ? PISTOL : tuned(this.base, this.settings.tunes[this.base.id]); }
  paint(r = this.base) { return this.settings.paints[r.id] ?? r.paint; }

  async load(id: string) {
    if (this.world?.def.id === id) return;
    if (this.world) { this.scene.remove(this.world.group); for (const r of this.rigs) this.scene.remove(r.root, r.gun); this.scene.remove(this.fx.group, this.gadgets.group); this.rigs = []; }
    const [w, s] = await Promise.all([loadWorld(mapById(id), this.scene, this.pipe), this.soldier ?? loadSoldier(), this.vm.gun ? null : this.vm.init()]);
    this.world = w; this.soldier = s; this.player = new Player(w.collision); this.fx = new Fx(w.collision); this.scene.add(this.fx.group);
    this.nav = new Nav(w.collision, w.bounds.min, w.bounds.max);
    this.gadgets = new Gadgets(w.collision, this.pipe, this.fx, this.settings.tool); this.scene.add(this.gadgets.group);
    this.fx.onTink = (p) => this.audio.play("brass", { at: p, gain: 1.2, vary: 0.1 });
    for (let i = 0; i < 16; i++) { const team = i < 9 ? 1 : 0, r = new Rig(s.src, s.carbine); dressActor(r.root, team ? w.def.uniform.enemy : w.def.uniform.friend, team ? 0xff1f52 : 0x2fd0ff); dressActor(r.gun, 0x222222, 0); r.setVisible(false); this.scene.add(r.root, r.gun); this.rigs.push(r); }
    this.self = new Self(this.player, (h) => this.onHurt(h));
    await this.vm.equip(this.base, this.paint()); await texturesReady();
  }

  start() {
    const s = this.settings, w = this.world!, skill = DIFFICULTY[s.difficulty];
    this.score = new Score(); this.you = this.them = 0; this.clock = 0; this.hud.reset(); this.killer = this.nemesis = null; this.marks.clear(); this.killsSeen = 0; this.lastKillAt = -9; this.pipe.smoke.forEach((q) => (q.w = 0));
    this.scene.remove(this.gadgets.group); this.gadgets = new Gadgets(w.collision, this.pipe, this.fx, s.tool); this.scene.add(this.gadgets.group); this.gadgets.onEvent = (e, at) => this.onGadget(e, at);
    this.rigs.forEach((r) => r.setVisible(false));
    this.self = new Self(this.player, (h) => this.onHurt(h));
    this.bullets = new Bullets(w.collision, this.fx, () => [this.self, ...this.squad.bots], () => this.player.eyePos(), {
      onHit: (b, v, zone, p, killed, d) => this.onHit(b.from, b.tags, v, zone, p, killed, d),
      onImpact: (p, kind, own) => { if (own || p.distanceTo(this.player.pos) < 22) this.audio.play(`hit_${kind}`, { at: p, gain: own ? 1 : 0.6, vary: 0.12 }); },
      onNearMiss: (p) => { this.audio.play("whiz", { at: p, gain: 0.9, vary: 0.14 }); this.shake += 0.12; },
      smokeOnLine: (a, b) => this.gadgets.blocks(a, b),
    });
    let e = 0, f = 9;
    this.squad = new Squad(w.def, w.collision, this.nav, skill, this.self, this.bullets, {
      shot: (b, m) => { const d = b.pos.distanceTo(this.player.pos); this.fx.muzzle(b.rig.muzzle, b.rig.fwd, 0.55); this.audio.play(m ? "bot_mark" : d > 42 ? "far" : `bot${1 + (b.id % 3)}`, { at: b.rig.muzzle, gain: m ? 1.3 : d > 42 ? 1.6 : 0.75, muffle: Math.min(0.5, d / 130), vary: 0.05 }); if (b.team === 1) this.marks.set(b, this.now); },
      glint: (b) => { const eye = this.player.eyePos(), k = 0.6 + b.charge * 1.1; this.fx.emit({ pos: b.rig.muzzle.clone().lerp(eye, 0.02), color: 0xffe0ea, life: 0.05, size: 0.35 * k + eye.distanceTo(b.pos) * 0.007 * k, glow: 5 * k }); if (b.charge > 0.7 && b.target?.human) this.fx.trail(b.rig.muzzle, eye.clone().add(new THREE.Vector3(0, -0.12, 0)), 0xff2a55, 0.006, 0.03, false, 1.4); if (this.now - (this.glints.get(b) ?? -9) > 2) { this.glints.set(b, this.now); if (b.target?.human) this.audio.play("glint", { gain: 1.1 }); } this.marks.set(b, this.now); },
      step: (b) => { if (b.pos.distanceTo(this.player.pos) < 17) this.audio.play("step", { at: b.pos, gain: b.team === 1 ? 1.5 : 0.6, vary: 0.09 }); },
      smoked: (a, b) => this.gadgets.blocks(a, b),
    }, (team) => this.rigs[team ? e++ : f++]!, 6);
    this.player.legs = s.legs; this.player.onEvent = (ev, p) => this.onMove(ev, p);
    this.slot = 0; this.ammo = [this.rifle.mag, PISTOL.mag]; void this.vm.equip(this.base, this.paint());
    this.spawn(true); this.setPhase("playing"); this.audio.playMusic(`music_${w.def.id}`); this.audio.playBed(`amb_${w.def.id}`);
    const tool = s.tool === "grapple" ? ["<kbd>Q</kbd> grapple. <kbd>Space</kbd> lets go with a hop"] : s.tool === "blink" ? ["<kbd>Q</kbd> blink the way you're moving"] : [];
    this.hud.tip(["Tap <kbd>C</kbd> while sprinting to slide, then <kbd>Space</kbd> to carry the speed", "Turn into <kbd>A</kbd> or <kbd>D</kbd> while hopping to build speed", "Tap <kbd>C</kbd> in the air to land in a slide", "<kbd>X</kbd> dives. Jump first for extra height", ...(s.legs === "flow" ? ["Jump at a wall to run along it"] : []), ...tool, "<kbd>G</kbd> smoke. You can see their visors through it"]); setTimeout(() => this.hud.tip([]), 14000);
  }
  resume() { this.player.legs = this.settings.legs; if (this.slot === 0) void this.vm.equip(this.base, this.paint()); this.ammo[0] = Math.min(this.ammo[0], this.base.mag); this.setPhase("playing"); }
  toMenu() { this.setPhase("menu"); this.squad?.bots.forEach((b) => b.rig.setVisible(false)); this.pipe.smoke.forEach((s) => (s.w = 0)); Object.assign(screen, { scope: 0, hurt: 0, heal: 0, dead: 0, blink: 0, speed: 0 }); this.audio.clarity(1); this.audio.playMusic("music_menu"); void this.vm.equip(this.base, this.paint()); }

  private spawn(first = false) {
    const sp = this.world!.def.spawns[0], opts = sp.map((s) => new THREE.Vector3(...s)); let best = opts[0]!, bs = -Infinity;
    if (!first) for (const p of this.world!.def.posts) if (p.team === 0) opts.push(new THREE.Vector3(...p.cover));
    for (const p of opts) { let v = Math.random() * 2; for (const e of this.squad.enemies) if (e.alive) { const d = e.pos.distanceTo(p); if (d < 24) v -= (24 - d) * 0.5; if (d < 60 && this.world!.collision.clear(new THREE.Vector3(p.x, p.y + 1.6, p.z), e.head(new THREE.Vector3()))) v -= 5; } if (this.killer) v -= Math.abs(p.distanceTo(this.killer.pos) - 38) * 0.04; if (v > bs) { bs = v; best = p; } }
    this.player.spawn(new THREE.Vector3(best.x, best.y + 0.05, best.z), this.faceFrom(best)); this.self.alive = true; this.self.hp = 100; this.ads = 0; this.adsHeld = false; this.recoil.set(0, 0); this.recoilV.set(0, 0); this.ammo = [this.rifle.mag, PISTOL.mag]; this.act = { kind: "draw", t: 0 }; this.cool = 0; this.pendingBolt = 0; this.fallRoll = 0; this.hud.deadBy(null); this.audio.clarity(1); this.audio.play("draw");
  }

  /** Come back looking at the fight: toward the three nearest living enemies. */
  private faceFrom(p: THREE.Vector3) {
    const near = this.squad.enemies.filter((e) => e.alive).sort((a, b) => a.pos.distanceToSquared(p) - b.pos.distanceToSquared(p)).slice(0, 3);
    if (!near.length) return p.z > 0 ? 0 : Math.PI;
    const c = near.reduce((s, e) => s.add(e.pos), new THREE.Vector3()).divideScalar(near.length).sub(p); return Math.atan2(-c.x, -c.z);
  }

  private onMove(e: string, p: number) {
    const a = this.audio;
    if (e === "step") a.play("step", { gain: 0.4 + 0.5 * p, vary: 0.08 }); else if (e === "land") { a.play("land", { gain: 0.35 + p }); this.vm.jolt(-0.5 - p); this.shake += p * 0.3; if (p > 0.4) this.fx.puff(this.player.pos, 0xd9c4a5, 8, 1.6, 0.2); }
    else if (e === "slide") { a.play("slide", { gain: 1.1 * p + 0.3 }); this.fx.puff(this.player.pos, 0xd9c4a5, 10, 1.8, 0.3); } else if (e === "double") a.play("dive", { rate: 1.25 }); else if (e === "wall") a.play("land", { gain: 0.5 }); else if (e === "blink" || e === "hook" || e === "unhook") { /* gadget sounds cover these */ } else a.play(e);
  }
  private onGadget(e: string, at: THREE.Vector3) {
    const a = this.audio; if (e === "throw") a.play("throw"); else if (e === "pop") a.play("smoke_pop", { at }); else if (e === "shoot") a.play("hook_shoot"); else if (e === "bite") { a.play("hook_bite", { at, gain: 1.4 }); this.shake += 0.25; } else if (e === "blink") { a.play("blink"); screen.blink = 1; } else a.play("dry", { gain: 0.6 });
  }
  private onHurt(h: Hit) {
    this.self.hitAt = this.now; screen.hurt = Math.min(1, screen.hurt + 0.12 + h.damage / 110); this.shake += 0.5; this.audio.play("hurt", { gain: 0.8 + h.damage / 60 });
    const d = Math.atan2(h.from.pos.x - this.player.pos.x, -(h.from.pos.z - this.player.pos.z)); this.hud.hurtFrom(d + this.player.yaw);
    if (this.self.hp <= 0) {
      this.self.alive = false; this.self.deaths++; h.from.kills++; this.score.died(); this.killer = this.nemesis = h.from; this.respawnIn = 1.7; this.player.releaseHook(false); this.audio.play("die"); this.audio.clarity(0.25); this.input.release("fire");
      this.hud.deadBy(`<b>${h.from.name}</b><span>${h.weapon}, ${Math.round(h.distance)} m</span>`); this.point(1, h.from, this.self, h.weapon, h.zone === "head");
    }
  }
  private point(team: 0 | 1, k: Actor, v: Actor, gun: string, head: boolean) {
    this.hud.kill({ name: k.name, team: k.team, you: k.human }, { name: v.name, team: v.team, you: v.human }, gun, head);
    if (team === 0) this.you++; else this.them++;
    if (this.settings.mode === "skirmish" && this.phase === "playing" && (this.you >= GOAL || this.them >= GOAL)) this.finish();
  }
  private finish() { const won = this.you >= this.them; this.audio.play(won ? "win" : "lose"); this.audio.playMusic("music_menu"); this.setPhase("over", { won, you: this.you, them: this.them, score: this.score, time: this.clock }); this.squad.bots.forEach((b) => b.rig.setVisible(false)); this.audio.clarity(1); document.exitPointerLock?.(); }

  private onHit(from: Actor, tags: ShotTags, v: Actor, zone: Hit["zone"], p: THREE.Vector3, killed: boolean, dist: number) {
    if (v.human) return;
    const bot = v as Bot, dir = new THREE.Vector3().subVectors(p, from.pos).setY(0).normalize();
    if (zone === "head" && killed) this.fx.headshot(p, dir, bot.team === 1 ? 0xff1f52 : 0x2fd0ff); else this.fx.body(p, dir);
    if (killed) { this.audio.play("bodyfall", { at: v.pos, gain: 1, delay: 0.45, vary: 0.1 }); if (!from.human) { from.kills++; this.point(from.team, from, v, "Carbine", zone === "head"); } }
    if (!from.human) return;
    this.score.hit(); this.hud.hitmark(zone === "head", killed);
    const hear = Math.min(0.16, dist / 700);
    if (zone === "head") this.audio.play("head", { gain: 1, delay: hear, bus: "ui", vary: 0.03 }); else { this.audio.play("body", { gain: 1, delay: hear, bus: "ui", vary: 0.06 }); }
    if (!killed) { this.audio.play("tick", { bus: "ui", delay: hear }); return; }
    this.self.kills++; if (zone === "head") this.self.heads++;
    const saved = !!bot.target && !bot.target.human && this.now - bot.lastSeen < 1;
    const r = this.score.kill({ zone, distance: dist, tags, revenge: this.nemesis === v, saved }, this.now); if (this.nemesis === v) this.nemesis = null;
    const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24], step = scale[Math.min(scale.length - 1, this.score.chainAt(this.now) - 1)]!;
    if (zone === "head") { this.audio.play("ding", { bus: "ui", delay: hear + 0.02, rate: 2 ** (step / 12), vary: 0 }); this.slow = 0.055; } else this.audio.play("kill", { bus: "ui", delay: hear + 0.02, rate: 2 ** (step / 24), vary: 0 });
    this.hud.awards(r.awards); if (r.multi) { this.hud.multikill(r.multi.level, r.multi.name); this.audio.play(`multi${Math.min(6, r.multi.level)}`, { bus: "ui", delay: hear + 0.09, vary: 0, gain: 0.85 }); } if (r.run) this.hud.runText(`${this.score.run} in a row. ${r.run}.`);
    this.point(0, this.self, v, this.rifle.name, zone === "head");
  }

  // ---- shooting ----------------------------------------------------------
  private fire() {
    const r = this.rifle, p = this.player, o = p.eyePos(), d = this.aimDir(), scoped = this.ads > 0.62;
    if (!scoped) { const s = THREE.MathUtils.degToRad(this.spread()), a = Math.random() * 6.28, k = Math.sqrt(Math.random()) * s, x = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, 1, 0)).normalize(), y = new THREE.Vector3().crossVectors(x, d); d.addScaledVector(x, Math.cos(a) * k).addScaledVector(y, Math.sin(a) * k).normalize(); }
    const lift = new THREE.Vector3().crossVectors(new THREE.Vector3(1, 0, 0).applyQuaternion(this.cam.quaternion), d); d.addScaledVector(lift, zeroLift(r)).normalize();
    const tags: ShotTags = { ...noTags(), scoped: scoped || r.scope === "none", sinceScoped: r.scope === "none" ? 9 : this.now - this.fullAt, airborne: p.airborne, sliding: p.move.at === "slide" };
    const mz = scoped && r.scope !== "none" ? o.clone().addScaledVector(d, 0.9).add(new THREE.Vector3(0, -0.09, 0)) : this.vm.muzzle.clone();
    this.bullets.fire({ origin: o, muzzle: mz, dir: d, speed: r.velocity, drop: r.drop, power: r.power, from: this.self, gun: r, slack: DIFFICULTY[this.settings.difficulty].assist, tags, color: 0xffffff });
    this.score.shot(); this.ammo[this.slot]--; this.cool = r.cycle; this.vm.kick(r.kick * (r.id === "pistol" ? 0.55 : 1), this.ads); this.recoilV.x += (0.55 + 0.75 * r.kick) * (scoped ? 0.8 : 1.15); this.recoilV.y += (Math.random() - 0.5) * 0.5 * r.kick; this.shake += 0.32 * r.kick; this.fovKick = 1.9 * r.kick; screen.flash = 0.5;
    this.fx.muzzle(mz, d, scoped && r.scope !== "none" ? 0.16 : r.id === "pistol" ? 0.6 : 0.75 + r.kick * 0.35); this.audio.play(r.sound.shot, { rate: r.sound.pitch, vary: 0.018 });
    if (r.action === "bolt" && this.ammo[0] > 0) this.pendingBolt = 0.1; else if (r.action === "semi") { this.act = { kind: "bolt", t: 0 }; this.eject(); }
    for (const b of this.squad.enemies) if (b.alive && !b.target && b.pos.distanceTo(p.pos) < 40) b.nextLook = 0;
  }
  private eject() { const v = new THREE.Vector3(1.5 + Math.random(), 1.7 + Math.random() * 0.8, 0.5).applyQuaternion(this.cam.quaternion).add(this.player.vel), big = this.slot ? 0 : this.rifle.kick; this.fx.bit(0, this.vm.eject, v, new THREE.Vector3(0.011 + big * 0.003, 0.03 + big * 0.022, 0.011 + big * 0.003), 5); }
  spread() { const p = this.player; return this.rifle.hipSpread * (p.airborne ? 1.7 : p.move.at === "slide" ? 0.8 : 0.55 + p.speed * 0.07) * (1 - this.ads * 0.8); }
  private aimDir() { return new THREE.Vector3(0, 0, -1).applyQuaternion(this.cam.quaternion); }

  private guns(dt: number) {
    const i = this.input, r = this.rifle, live = this.self.alive; this.cool -= dt; this.trigger -= dt; if (i.take("fire")) this.trigger = 0.16;
    const want = i.take("primary") ? 0 : i.take("secondary") ? 1 : i.wheel && this.ads < 0.2 ? ((1 - this.slot) as 0 | 1) : this.slot;
    if (live && want !== this.slot) { this.slot = want; this.act = { kind: "draw", t: 0 }; this.pendingBolt = 0; this.cool = 0; this.ads = 0; void this.vm.equip(want ? PISTOL : this.base, want ? PISTOL.paint : this.paint()); this.audio.play("draw"); return; }
    if (this.ads > 0.5 && i.wheel && r.zoom[0] !== r.zoom[1]) { const z = i.wheel < 0 ? 1 : 0; if (z !== this.zoomLevel) { this.zoomLevel = z; this.audio.play("zoom"); } }
    if (this.pendingBolt > 0) { this.pendingBolt -= dt; if (this.pendingBolt <= 0) this.act = { kind: "bolt", t: 0 }; }
    const a = this.act;
    if (a.kind !== "idle") {
      const dur = a.kind === "draw" ? 0.3 : a.kind === "reload" ? r.reload : r.action === "bolt" ? Math.max(0.16, r.cycle - 0.1) : 0.16, was = a.t; a.t += dt / dur; const at = (k: number) => was < k && a.t >= k;
      if (a.kind === "bolt" && r.action === "bolt") { if (at(0.2)) this.audio.play("bolt_open", { rate: Math.max(0.9, Math.min(1.35, 0.95 / dur * 0.95)) }); if (at(0.42)) this.eject(); if (at(0.56)) this.audio.play("bolt_close", { rate: Math.max(0.9, Math.min(1.35, 0.95 / dur * 0.95)) }); }
      if (a.kind === "reload") { if (at(0.16)) this.audio.play("mag_out"); if (at(0.46)) this.audio.play("mag_in"); if (r.action === "bolt" ? at(0.7) : at(0.72)) this.audio.play("bolt_open", { gain: 0.8 }); if (at(0.84)) { this.audio.play("bolt_close", { gain: 0.9 }); this.ammo[this.slot] = r.mag; } }
      if (a.t >= 1) this.act = { kind: "idle" };
    }
    if (!live) return;
    const empty = this.ammo[this.slot]! <= 0;
    if ((i.take("reload") || (empty && this.cool < 0.05)) && this.act.kind !== "reload" && this.act.kind !== "draw" && this.ammo[this.slot]! < r.mag) { this.act = { kind: "reload", t: 0 }; this.pendingBolt = 0; }
    const busy = this.act.kind === "draw" || (this.act.kind === "reload" && this.act.t < 0.84), pull = r.action === "semi" && r.id !== "pistol" ? this.trigger > 0 || i.down.has("fire") : this.trigger > 0;
    if (pull && !busy && this.cool <= 0 && !empty) { this.trigger = 0; if (this.act.kind === "reload") this.act = { kind: "idle" }; this.fire(); } else if (this.trigger > 0 && empty) { this.trigger = 0; this.audio.play("dry"); }
  }

  // ---- frame -------------------------------------------------------------
  frame(raw: number) {
    if (!this.world) return;
    const real = Math.min(0.05, raw); this.now += real; shared.uTime.value += real;
    if (raw > 0 && raw < 0.5) { this.frames.push(raw); if (this.frames.length > 240) this.frames.shift(); }
    this.cam.aspect = innerWidth / innerHeight;
    if (this.phase === "menu" || this.phase === "over") this.menuFrame(real); else if (this.phase === "playing") this.playFrame(real); 
    this.pipe.setFlash(this.fx.flash.position, this.fx.flash.intensity); this.pipe.render(this.scene, this.cam, this.cam.position); this.input.endFrame();
  }
  get fps() { return this.frames.length / this.frames.reduce((a, b) => a + b, 0.0001); }

  private menuFrame(dt: number) {
    this.menuT += dt; const c = this.world!.def.menu, k = Math.sin(this.menuT * 0.11);
    this.cam.fov = 46; this.cam.updateProjectionMatrix(); this.cam.position.set(c.pos[0] + k * 0.5, c.pos[1] + Math.sin(this.menuT * 0.17) * 0.06, c.pos[2]); this.cam.lookAt(c.look[0] + k * 0.8, c.look[1], c.look[2]); this.cam.updateMatrixWorld();
    this.vm.showcase(this.cam, this.menuT); this.fx.update(dt); Object.assign(screen, { scope: 0, hurt: 0, dead: 0, speed: 0, blink: 0, flash: 0 }); this.audio.listen(this.cam.position, new THREE.Vector3(0, 0, -1));
  }

  private playFrame(dt: number) {
    const { input: i, player: p, settings: s } = this, live = this.self.alive, r = this.rifle; this.clock += dt;
    this.slow -= dt; const wdt = this.slow > 0 ? dt * 0.22 : dt;
    // aim
    if (s.toggleAds) { if (i.take("ads")) this.adsHeld = !this.adsHeld; } else this.adsHeld = i.down.has("ads");
    const wantAds = live && this.adsHeld && this.act.kind !== "draw" && !(this.act.kind === "reload"), was = this.ads;
    this.ads = THREE.MathUtils.clamp(this.ads + (wantAds ? dt / r.ads : -dt / (r.ads * 0.7)), 0, 1); if (was < 0.62 && this.ads >= 0.62) this.fullAt = this.now; if (was === 0 && this.ads > 0) this.audio.play("scope_in"); if (was === 1 && this.ads < 1) this.audio.play("scope_out");
    const hold = this.ads > 0.9 && i.down.has("sprint"); this.holdBreath += ((hold ? 1 : 0) - this.holdBreath) * (1 - Math.exp(-7 * dt));
    const e = this.ads * this.ads * (3 - 2 * this.ads), rad = THREE.MathUtils.degToRad;
    // Scopes magnify from a fixed view, so a wide hip view doesn't shrink what you see through the glass.
    const hip = Math.tan(rad(s.view) / 2), glass = GLASS / ((this.zoomLevel ? r.zoom[1] : r.zoom[0]) * (1 + 0.12 * this.holdBreath)), speedK = THREE.MathUtils.clamp((p.vel.length() - 7.8) / 9, 0, 1);
    const tan = Math.pow(hip, 1 - e) * Math.pow(glass, e) * (1 + speedK * 0.08 * (1 - e) + this.fovKick * 0.008);
    this.cam.fov = THREE.MathUtils.radToDeg(2 * Math.atan(tan)); this.fovKick *= Math.exp(-9 * dt);
    // A hand movement slides the picture the same distance at every step of zooming in.
    const sens = TURN * s.sens * Math.pow((glass / Math.tan(rad(80) / 2)) * s.scopeSens, e); this.look.x = i.dx; this.look.y = i.dy;
    if (live) { p.yaw -= i.dx * sens; p.pitch = THREE.MathUtils.clamp(p.pitch - i.dy * sens * (s.invertY ? -1 : 1), -1.54, 1.54); }
    if (live) {
      if (i.take("tool")) { const from = this.gadgets.useTool(p); if (from) this.squad.dropDecoy(from); } if (i.take("smoke")) this.gadgets.throwSmoke(p);
      p.update(dt, i, this.ads, r.move);
      if (p.pos.y < -12) this.spawn();
      if (this.now - this.self.hitAt > 2.6 && this.self.hp < 100) { this.self.hp = Math.min(100, this.self.hp + 48 * dt); screen.heal = Math.min(1, screen.heal + dt * 5); if (this.self.hp >= 100) this.audio.play("ready", { bus: "ui" }); }
    } else {
      p.update(dt, null, 0, 1); this.fallRoll += (0.9 - this.fallRoll) * (1 - Math.exp(-5 * dt)); this.respawnIn -= dt; if (this.killer) { const d = new THREE.Vector3().subVectors(this.killer.chest(new THREE.Vector3()), p.pos), y = Math.atan2(-d.x, -d.z); p.yaw += Math.atan2(Math.sin(y - p.yaw), Math.cos(y - p.yaw)) * (1 - Math.exp(-4 * dt)); }
      if (this.respawnIn <= 0 || (this.respawnIn < 1.1 && (i.take("jump") || i.take("fire")))) { this.slot === 1 && void this.vm.equip(this.base, this.paint()); this.slot = 0; this.spawn(); }
    }
    this.camera(dt, e, r); this.guns(dt); this.camera(0, e, r);
    this.gadgets.update(dt, p, this.vm.offHand); this.squad.update(wdt); this.bullets.update(wdt); this.fx.update(wdt);
    this.vm.update(dt, this.cam, p, r, this.ads, this.act, this.look, live && i.down.has("sprint") && p.grounded && p.speed > 5.6 && p.move.at !== "slide" && this.trigger <= 0 && this.cool <= 0, !live || (r.scope !== "none" && screen.scope > 0.55));
    const k = (a: number) => Math.exp(-a * dt); screen.hurt = Math.max(screen.hurt * k(1.7), live ? Math.max(0, 0.45 - this.self.hp / 110) : 0.16); screen.heal *= k(3); screen.flash *= k(26); screen.blink *= k(7.5); screen.dead += ((live ? 0 : 1) - screen.dead) * (1 - k(6)); screen.speed = speedK * (1 - e);
    if (live) this.audio.clarity(0.45 + 0.55 * Math.min(1, this.self.hp / 45)); this.audio.listen(this.cam.position, this.aimDir());
    if (p.move.at === "hook") { this.hookLoop -= dt; if (this.hookLoop <= 0) { this.hookLoop = 0.09; this.audio.play("zoom", { gain: 0.5, rate: 0.8 + p.vel.length() / 30 }); } }
    this.drawHud(e, r);
  }

  private camera(dt: number, e: number, r: Rifle) {
    const p = this.player, s = this.settings, t = shared.uTime.value;
    if (dt > 0) {
      const n = Math.ceil(dt / 0.008), h = dt / n; for (let q = 0; q < n; q++) { this.recoil.addScaledVector(this.recoilV, h * 14); this.recoilV.addScaledVector(this.recoil, -h * 11).multiplyScalar(Math.exp(-15 * h)); }
      this.shake = Math.min(1.4, this.shake * Math.exp(-7.5 * dt)); 
    }
    const sway = r.scope === "none" ? 0 : e * (1 - 0.92 * this.holdBreath) * (0.35 + Math.min(1, p.speed / 6) * 0.5) * 0.0021, sk = this.shake * this.shake * 0.02 * s.shake * (1 - e * 0.55), deg = Math.PI / 180;
    const bobY = Math.sin(p.bob * 2.35) * 0.02 * p.bobAmp * (1 - e * 0.85), pitch = p.pitch + this.recoil.x * deg * 2.1 + (Math.sin(t * 1.13) + Math.sin(t * 2.31) * 0.4) * sway + (Math.random() - 0.5) * sk, yaw = p.yaw + this.recoil.y * deg * 2 + (Math.cos(t * 0.83) + Math.sin(t * 1.71) * 0.4) * sway + (Math.random() - 0.5) * sk;
    this.cam.position.copy(p.eyePos()); this.cam.position.y += bobY + p.dip * 0.22 - this.fallRoll * 1.1; this.cam.rotation.set(pitch, yaw, p.roll * (1 - e * 0.6) + this.fallRoll, "YXZ"); this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld();
    screen.scope = r.scope === "none" ? 0 : THREE.MathUtils.smoothstep(this.ads, 0.6, 0.94);
    const lag = 0.00042; screen.scopeX += (THREE.MathUtils.clamp(-this.look.x * lag, -0.03, 0.03) - screen.scopeX) * (1 - Math.exp(-13 * dt)); screen.scopeY += (THREE.MathUtils.clamp(this.look.y * lag, -0.03, 0.03) - this.recoil.x * 0.012 - screen.scopeY) * (1 - Math.exp(-13 * dt));
  }

  private drawHud(e: number, r: Rifle) {
    const p = this.player, eye = p.eyePos(), markers: Marker[] = []; let target: string | null = null; const d = this.aimDir(), far = eye.clone().addScaledVector(d, 110);
    if (this.markTick-- <= 0) { this.markTick = 4; const t = new THREE.Vector3(); for (const b of this.squad.enemies) if (b.alive && this.world!.collision.clear(eye, b.head(t))) { t.sub(eye); const L = t.length(); if (t.dot(d) / L <= 0.55) continue; if (this.gadgets.blocks(eye, b.head(t))) this.veiled.set(b, this.now); else this.marks.set(b, Math.max(this.marks.get(b) ?? 0, this.now - 0.5)); } }
    for (const [b, at] of this.marks) { const age = this.now - at; if (!b.alive || age > 1.4) { this.marks.delete(b); continue; } const h = b.head(new THREE.Vector3()); if (this.settings.markers) { h.y += 0.36 + eye.distanceTo(h) * 0.006 / (1 + e * 3); markers.push({ pos: h, alpha: Math.min(1, (1.4 - age) * 2) }); } if (segSeg(eye, far, b.rig.j.pelvis, b.rig.j.head)[0] < 0.7 && age < 0.7) target = b.name; }
    for (const [b, at] of this.veiled) { if (!b.alive || this.now - at > 0.12) this.veiled.delete(b); else markers.push({ pos: b.head(new THREE.Vector3()), alpha: 0.85, veil: 0.17 / eye.distanceTo(b.pos) / Math.tan(THREE.MathUtils.degToRad(this.cam.fov / 2)) }); }
    const tools = [{ key: "G", name: "Smoke", n: this.gadgets.smokes.n, max: this.gadgets.smokes.max, fill: this.gadgets.smokes.fill }]; if (this.settings.tool !== "none") tools.unshift({ key: "Q", name: this.settings.tool === "grapple" ? "Grapple" : "Blink", n: this.gadgets.tool.n, max: this.gadgets.tool.max, fill: this.gadgets.tool.fill });
    const left = Math.floor(this.clock), clock = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
    this.hud.update({ rifle: r, ads: this.ads, spread: this.spread(), ammo: this.ammo[this.slot]!, mag: r.mag, reloading: this.act.kind === "reload" ? this.act.t : -1, hp: this.self.hp, you: this.you, them: this.them, goal: this.settings.mode === "endless" ? Math.max(this.you, this.them, 1) : GOAL, clock, tools, markers, target, cam: this.cam, canHook: this.ads < 0.2 && this.gadgets.canHook(p), dot: this.settings.dot, chain: this.score.chainAt(this.now) ? Math.max(0, 1 - (this.now - this.lastKillAt) / 4.5) : 0 });
    this.hud.scoreboard(this.input.down.has("scores"), this.input.down.has("scores") ? this.table() : "");
    if (this.score.kills !== this.killsSeen) { this.killsSeen = this.score.kills; this.lastKillAt = this.now; }
  }
  private killsSeen = 0; private lastKillAt = -9;
  table() {
    const col = (t: 0 | 1) => [...(t === 0 ? [this.self as Actor] : []), ...this.squad.bots.filter((b) => b.team === t)].sort((a, b) => b.kills - a.kills).map((a) => `<tr class="${a.human ? "you" : ""}"><td>${a.name}</td><td>${a.kills}</td><td>${a.deaths}</td></tr>`).join("");
    return `<table class="t0"><tr><th>Your side</th><th>K</th><th>D</th></tr>${col(0)}</table><table class="t1"><tr><th>Their side</th><th>K</th><th>D</th></tr>${col(1)}</table>`;
  }
}
