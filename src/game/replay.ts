import * as THREE from "three";
import type { Voice } from "../engine/audio";
import { shared } from "../engine/lighting";
import type { Look } from "../engine/overlay";
import { MAX_SMOKE, ROOM, screen, type Pipeline } from "../engine/pipeline";
import { turns } from "../engine/rehearse";
import type { World } from "../engine/world";
import type { Actor } from "./actor";
import { Bells, type Leg } from "./bells";
import { Fixtures } from "./fixtures";
import { Cracks } from "./cracks";
import { LooseThings } from "./loose";
import { Panes } from "./panes";
import type { Bot } from "./bots";
import { characterOf } from "./characters";
import { DRINK, KNIVES, sighted, weaponOf, type Held, type NadeId, type Rifle, type Tool } from "./config";
import { Film, frames } from "./director";
import type { Lock } from "./flintlock";
import { Fx } from "./fx";
import { Rope } from "./gadgets";
import { Ice, growing, shatter, type Body as Shape } from "./ice";
import { GONE as LEFT, Manner, THROW, grip } from "./manner";
import { Mess } from "./mess";
import { SIDES, dressActor, heldModel, loadGear, loadSoldier, type Kit } from "./models";
import { AFTER } from "./moments";
import type { Move, Player } from "./player";
import { Punch, type Blow } from "./punch";
import { crossings, headed, passages, reached, under, veil, FADE, type Passage, type Theirs, type Trip } from "./passage";
import { Powder } from "./powder";
import { bracedIn } from "./bipod";
import { Rig, type HeldModel } from "./rig";
import { Shade, Shades, fade } from "./shade";
import { LIFE, Smoke } from "./smoke";
import { deaths, stances, standing, throwing, type Stance } from "./stance";
import { ACTS, DOING, FLAG, FORMAT, MOVES, between, last, read, wrap, type Body, type Event, type Grip, type Me, type Roll, type Story } from "./tape";
import { Stirs, onCloth } from "./stirs";
import { ViewModel, type GunAct } from "./viewmodel";
import { HAUL, WALL, plan, stand, type Plan } from "./wall";

/** Through your eyes, or from a camera that films you. */
export type View = "eyes" | "film";
const /** what a body that isn't there any more is given before it's hidden, in seconds */ GONE = 0.12, /** the longest step it takes at once */ STRIDE = 1 / 45, /** seconds run through before a jump to somewhere else in the clip */ RUNUP = 2, BARE = { action: "semi", cycle: 1, mag: 1e9, reload: 1 } as const;
const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = THREE.MathUtils.clamp;
const heard = (a: unknown[]): Voice => { const [pick, gain, rate, delay, muffle, ui, over, placed, at, legs] = a as [string, number, number, number, number, boolean, string, boolean, THREE.Vector3, string?]; return { pick, gain, rate, delay, muffle, ui, over: over || undefined, at: placed ? at : undefined, ...(legs ? { legs: JSON.parse(legs) as Leg[] } : {}) }; };
const tripOf = (p: Parameters<typeof reached>[0], t: number): Trip => ({ s: reached(p, p.cut !== null ? Math.min(t, p.cut) : t), from: v(p.from.x, p.from.y, p.from.z), to: v(p.to.x, p.to.y, p.to.z), cut: p.cut !== null && t > p.cut ? t - p.cut : null });

/** Plays a clip with the game's own bodies, guns, smoke and sparks, all of them its own, so a match can go on around it. It only ever draws: nobody can be hurt in here and nothing is counted. */
export class Replay {
  readonly group = new THREE.Group(); readonly cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.06, 1500); view: View = "eyes"; /** somebody to see it all as, in place of the film's own camera: their body, half the tangent of their plain view, and of the view through a scope with no zoom */ rider: { rig: number; wide: number; glass: number } | null = null; /** how far the rider's eyes are taken over, which only happens while they can see you */ private eyed = 0;
  /** makes a sound, at a moment of the match */ onSound: (v: Voice) => void = () => {}; onDip: (delay: number, to: number) => void = () => {};
  film!: Film; story!: Story; t = 0; private roll!: Roll; private guns = new Map<string, HeldModel>(); private rigs: Rig[] = []; private inHand: string[] = []; /** what each body has on */ private clad: Kit[] = []; private self: Rig; /** one of you for everybody you were */ private selves = new Map<string, Rig>(); private selfHeld = ""; private stances: Stance[] = []; /** when you threw something, which only the thing thrown remembers */ private tosses: number[] = []; private manners: { life: number; t: number; it: Manner }[] = []; private deaths: Me[] = []; private fell = -1;
  private fx: Fx; private punch: Punch; private bells: Bells; private panes: Panes; private stirs: Stirs; private fixtures: Fixtures; private loose: LooseThings; private cracks: Cracks; private mess: Mess; private slots = Array.from({ length: 9 }, () => new THREE.Vector4(0, -100, 0, 0)); private thick = new Float32Array(9).fill(1); private room = new Float32Array(MAX_SMOKE * ROOM); private powder: Powder; private smoke: Smoke; private vm = new ViewModel(); private rope = new Rope(); private ice = new Ice(); /** where each wall in the clip stands */ private plans = new Map<Story["walls"][number], Plan | null>(); /** the wall you're choosing a place for */ private choosing: Plan | null = null; private shade: Shade; private shades: Shades; private trips: Passage[] = []; private theirs: Theirs[] = []; private figured: Passage | null = null; private shaped = ""; private cans = new Map<number, { mesh: THREE.Group; kind: NadeId; at: { t: number; p: THREE.Vector3; x: number; z: number }[] }>();
  private next = 0; private flying = new Map<number, ReturnType<Fx["rod"]>["at"] | ReturnType<Mess["fly"]>>(); private rods = new Map<number, ReturnType<Fx["rod"]>>(); private grip = ""; private pinned = ""; private palmed = ""; private palmOn: Rig | null = null; private worn = ""; private round: THREE.Mesh; private busy: Promise<unknown> = Promise.resolve(); private who: { rig: Rig; life: number; human: false }[] = [];

  /** Sixteen bodies take a while to make, so the page gets on between them. */
  static async on(world: World, pipe: Pipeline) { const soldier = await loadSoldier(), turn = turns(0); await turn(); const r = new Replay(world, pipe, soldier); await turn(); for (let i = 0; i < 16; i++) { r.join(i); if (i % 4 === 3) await turn(); } await r.vm.init(); return r; }
  private join(i: number) { const r = new Rig(this.soldier); this.rigs.push(r); this.suit(i, r); r.setVisible(false); this.group.add(r.root, r.gun); this.who.push({ rig: r, life: 0, human: false }); }
  private constructor(readonly world: World, private pipe: Pipeline, private soldier: THREE.Object3D) {
    const w = world.collision; this.fx = new Fx(w); this.fx.seen = world.seen; this.fx.water = world.water; this.punch = new Punch(this.fx); this.stirs = new Stirs((p) => onCloth(w, p)); this.bells = new Bells(world.belfry.list); this.panes = new Panes(world.glazing.list, w, this.fx); this.fixtures = new Fixtures(world.fittings.board, this.fx, undefined, (i, hard) => this.bells.dong(i, hard)); this.fixtures.eye = this.cam.position; this.loose = new LooseThings(world.looseDrawn.list, w, this.fx, undefined, (p) => this.fixtures.where(p), world.looseDrawn.books?.shelf, (at, reach, hard) => this.stirs.blast(at, reach, hard)); this.cracks = new Cracks(world.cracksDrawn.sheets, this.fx); this.fx.loose = (p) => this.bells.on(p) || this.panes.on(p) || this.loose.on(p); this.mess = new Mess(w, this.fx); this.powder = new Powder(w, this.slots.slice(MAX_SMOKE), this.thick, MAX_SMOKE); this.smoke = new Smoke(w, this.slots.slice(0, MAX_SMOKE), this.room); this.group.visible = false;
    this.self = new Rig(soldier);
    this.shade = new Shade(soldier, characterOf("blink").visor); this.shade.world = w; this.shades = new Shades(soldier, characterOf("blink").visor, w);
    // a real one is far too small to see, and this is what the camera rides behind
    this.round = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.05, 4, 10).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffc67a).multiplyScalar(2.4) })); this.round.visible = false;
    this.group.add(this.fx.group, this.mess.group, this.rope.group, this.ice.group, this.shade.group, this.shades.group, this.vm.root, this.round);
  }
  get length() { return this.roll.to - this.roll.from; }
  /** Every gun it's asked for still exists, and it was made between these very walls. */
  static inspect(r: Roll, shape: number): Story | null {
    if (r.format !== FORMAT || r.shape !== shape) return null;
    const s = read(r);
    return Replay.known(s) ? s : null;
  }
  private static known(s: Story) { return s.me.length > 2 && [...s.arms.values()].flat().every((a) => !!weaponOf((JSON.parse(a.w) as Held).id)) && s.holds.every((h) => { if (!h.w) return true; const g = JSON.parse(h.w) as Grip; return "knife" in g ? KNIVES.some((k) => k.id === g.knife) : !!weaponOf(g.gun.id); }) && s.wears.length > 0; }

  /** Gets everything a clip needs, so nothing turns up late once it's playing. It's nowhere yet until it's told to `arrive`. */
  async load(s: Story, film?: Film) {
    const { roll } = s;
    const turn = turns(); this.roll = roll; this.story = s; this.eyed = 0; this.film = film ?? await Film.plan(s, roll.from, roll.to, this.world.collision); await turn(); this.stances = stances(s.me, s.events.filter((e) => e.op === "shot")); this.deaths = deaths(s.me); await turn(); this.trips = passages(s); this.theirs = crossings(s); await turn();
    this.plans = new Map(s.walls.map((w) => [w, plan(this.world.collision.bare, w.p, w.yaw)])); this.shades.off(); this.figured = null; this.shaped = "";
    for (const c of this.cans.values()) this.group.remove(c.mesh); this.cans.clear(); for (const e of s.events) if (e.op === "can") { const [n, kind, p, x, z] = e.args as [number, NadeId, THREE.Vector3, number, number]; let c = this.cans.get(n); if (!c) { const mesh = new THREE.Group(); mesh.visible = false; this.group.add(mesh); this.cans.set(n, (c = { mesh, kind, at: [] })); } c.at.push({ t: e.t, p, x, z }); }
    this.tosses = [...this.cans.values()].flatMap(({ at: [a] }) => (a && this.near(a.t, a.p) === -1 ? [a.t] : []));
    for (const r of this.selves.values()) r.setVisible(false); for (const { w } of s.wears) if (!this.selves.has(w)) { const who = characterOf(w as Tool), r = new Rig(this.soldier); dressActor(r.root, who.cloth, who.visor, "actor", who.vest, who.tool); r.setVisible(false); this.group.add(r.root, r.gun, r.palm); this.selves.set(w, r); } this.worn = "";
    this.guns.clear(); this.inHand = []; this.selfHeld = this.grip = this.pinned = this.palmed = ""; const want: Promise<unknown>[] = [...this.cans.values()].map((c) => loadGear("prop").then((g) => c.mesh.add(g.nade(c.kind)))); const get = (key: string, h: Held) => { want.push(heldModel(h).then((m) => this.guns.set(key, m))); };
    for (const [rig, all] of s.arms) for (const { w } of all) get(`${rig} ${w}`, JSON.parse(w) as Held); for (const { w } of s.holds) if (w) { const g = JSON.parse(w) as Grip; get(`me ${w}`, "knife" in g ? { id: g.knife, parts: {}, paint: 0 } : { id: g.gun.id, parts: g.parts, paint: g.paint }); if (!("knife" in g)) want.push(this.vm.ready(g.gun, g.paint)); }
    await Promise.all(want); await turn(); const gun = s.holds.map((h) => h.w && (JSON.parse(h.w) as Grip)).find((g) => g && "gun" in g); if (gun && "gun" in gun) await this.vm.equip(gun.gun, gun.paint, gun.parts);
  }
  /** Whoever stood where something was thrown from. */
  private near(t: number, p: THREE.Vector3) {
    const { me, bodies } = this.story, at = (m?: { x: number; y: number; z: number; t: number }) => (m && Math.abs(m.t - t) < 0.2 ? Math.hypot(m.x - p.x, m.y + 1.4 - p.y, m.z - p.z) : 9); let best = 2, who: number | undefined; const look = (d: number, i: number) => { if (d < best) { best = d; who = i; } };
    look(at(me[last(me, t)]), -1); for (const [i, rows] of bodies) { const b = rows[last(rows, t)]; if (b?.state) look(at(b), i); } return who;
  }
  /** Seconds between frames, all the way through: the moments of the match a view shows, one for each frame. */
  frames(from: number, to: number, rate = 60) { return frames(from, to, (t) => (this.view === "film" ? this.film.pace(t) : 1), rate); }

  // ---- time ---------------------------------------------------------------
  /** Goes to a moment, however far away, running through the seconds before it without a sound. */
  seek(t: number) { for (const _ of this.runup(t)); }
  /** The same a little at a time, so the page can get on meanwhile, and done once your hands hold what they should. It gives up once `still` says no. */
  async arrive(t: number, still: () => boolean) { const turn = turns(); await turn(); for (const _ of this.runup(t)) { await this.busy; await turn(); if (!still()) return; } await this.busy; }
  private *runup(t: number) {
    const from = Math.max(this.story.me[0]!.t, t - RUNUP); this.fx.update(99); this.stirs.clear(); this.punch.clear(); this.mess.clear(); this.powder.clear(); this.rods.clear(); this.flying.clear(); this.fell = -1; this.t = from; this.peal(from); this.glaze(from); this.wire(from); this.next = last(this.story.events, from - 1e-6) + 1;
    const { onSound, onDip } = this; this.onSound = this.onDip = () => {}; try { for (const _ of this.steps(t)) yield; } finally { this.onSound = onSound; this.onDip = onDip; }
  }
  /** Puts the bells as they were at a moment. They swing for longer than anything else lasts, so it starts from the beginning. */
  private peal(to: number) { const { roll, events } = this.story, { bells } = this, first = roll.pieces[0]!; let t = first.from; bells.load(first.start.bells ?? []); for (const e of events) { if (e.t > to - 1e-6) break; if (!e.op.startsWith("bells.")) continue; bells.update(e.t - t); t = e.t; this.happen(e.op, e.args); } bells.update(to - t); }
  /** Puts the glass, what stood behind it, and whatever comes off when it's hit, as they were at a moment. */
  private glaze(to: number) { const { roll, events } = this.story, first = roll.pieces[0]!; for (const [name, it] of [["panes", this.panes], ["loose", this.loose], ["cracks", this.cracks]] as const) { let t = first.from; it.quietly(() => { it.load(first.start[name] ?? []); for (const e of events) { if (e.t > to - 1e-6) break; if (!e.op.startsWith(`${name}.`)) continue; it.update(e.t - t); t = e.t; this.happen(e.op, e.args); } it.update(to - t); }); } }
  /** Puts the lights and machines as they were at a moment. */
  private wire(to: number) { const { roll, events } = this.story, { fixtures } = this, first = roll.pieces[0]!; let t = first.from; fixtures.quietly(() => { fixtures.load(first.start.fixtures ?? []); for (const e of events) { if (e.t > to - 1e-6) break; if (!e.op.startsWith("fixtures.")) continue; fixtures.update(e.t - t); t = e.t; this.happen(e.op, e.args); } fixtures.update(to - t); }); }
  /** Plays on to a moment a little later. */
  advance(to: number) { for (const _ of this.steps(to)); }
  private *steps(to: number) {
    const { events } = this.story; while (this.t < to - 1e-9) {
      const dt = Math.min(STRIDE, to - this.t); this.t += dt; this.bodies(dt); this.you(dt); for (let e; (e = events[this.next]) && e.t <= this.t + 1e-6; this.next++) this.happen(e.op, e.args);
      for (const w of this.story.walls) { const age = this.t - w.at; if (age > 0 && age - dt < WALL.rise + 0.1) growing(this.fx, this.parts(w, age), age - dt, age); }
      this.powder.update(dt); this.mess.update(dt); this.punch.update(dt); this.fx.update(dt); this.bells.update(dt); this.panes.update(dt); this.stirs.update(dt); this.fixtures.update(dt); this.loose.update(dt); this.cracks.update(dt); yield;
    }
    this.bodies(0); this.haze();
  }
  /** Settles once whatever your hands are reaching for is in them. */
  get settled() { return this.busy; }

  /** From outside, whatever left your own gun has to leave the one you can see. */
  private mine(p: THREE.Vector3) { if (this.view !== "film") return p; const m = between(this.story.me, this.t); return p.distanceToSquared(v(m.cx, m.cy, m.cz)) < 2.2 ? this.self.muzzle : p; }
  /** A sound that comes a while after what made it, like a body landing, waits for the slow motion too. */
  private late(v: Voice, t: number) { if (v.delay && !v.ui && this.view === "film" && !this.rider) v.delay = this.film.lasts(t, t + v.delay); return v; }
  private happen(op: string, a: unknown[]) {
    const [who, what] = op.split(".") as [string, string], film = this.view === "film"; switch (op) {
      case "sound": case "run": this.onSound(this.late(heard(a), this.t)); return;
      case "dip": this.onDip(a[0] as number, a[1] as number); return; case "can": case "shot": case "hit": case "kill": case "gadgets.wall": return;
      case "gadgets.cloud": if (!a[1]) this.fx.puff(this.rise(a[0] as THREE.Vector3), 0xe8e8ea, 24, 5, 1); return;
      case "stirs.round": this.stirs.round(...(a as [THREE.Vector3, THREE.Vector3])); return; case "stirs.blast": this.stirs.blast(...(a as [THREE.Vector3, number, number])); return;
      case "bells.strike": this.bells.strike(...(a as [number, THREE.Vector3, THREE.Vector3])); return;
      case "bells.brush": this.bells.brush(...(a as [number, THREE.Vector3])); return;
      case "bells.board": this.bells.board(...(a as [number, THREE.Vector3, boolean])); return;
      case "fixtures.strike": this.fixtures.strike(...(a as [number, THREE.Vector3, THREE.Vector3])); return; case "fixtures.slam": this.fixtures.slam(...(a as [number, THREE.Vector3, THREE.Vector3, number])); return; case "fixtures.clear": this.fixtures.clear(); return;
      case "loose.strike": this.loose.strike(...(a as [number, THREE.Vector3, THREE.Vector3])); return; case "loose.shed": this.loose.shed(...(a as [number, THREE.Vector3, THREE.Vector3, number])); return; case "loose.clear": this.loose.clear(); return;
      case "cracks.strike": this.cracks.strike(...(a as [THREE.Vector3, number])); return; case "cracks.clear": this.cracks.clear(); return;
      case "panes.strike": this.panes.strike(...(a as [number, THREE.Vector3, THREE.Vector3])); return; case "panes.clear": this.panes.clear(); return; case "panes.fling": this.panes.fling(a[0] as THREE.Vector3, a[1] as number); return; case "panes.fell": this.panes.fell(...(a as [number, THREE.Vector3, THREE.Vector3, number])); return;
      case "crack": { const q = this.parts(this.wallOf(a[0] as string), WALL.rise, 0)[a[1] as number]; if (q) shatter(this.fx, q.block, true); return; }
      case "vm.kick": this.vm.kick(a[0] as number, a[1] as number); return; case "vm.jolt": this.vm.jolt(a[0] as number); return; case "vm.bump": this.vm.bump(a[0] as number); return;
      case "punch.land": { const b = this.body(a[0] as number); if (b) this.punch.land(b, a[1] as THREE.Vector3, a[2] as THREE.Vector3, a[3] as Blow, a[4] as number, a[5] as number, a[6] as boolean); return; }
      case "rod.at": case "rod.stick": { const [id, p, d] = a as [number, THREE.Vector3, THREE.Vector3]; let r = this.rods.get(id); if (!r) this.rods.set(id, (r = this.fx.rod())); if (what === "at") r.at(p, d); else r.stick(p, d, null!); return; }
      case "fly.at": { const [id, kind, ink, p, d] = a as [number, Parameters<Mess["fly"]>[0], number, THREE.Vector3, THREE.Vector3]; let f = this.flying.get(id); if (!f) this.flying.set(id, (f = this.mess.fly(kind, ink))); f(p, d); return; }
      case "fx.muzzle": case "fx.pan": case "fx.trail": case "powder.puff": a = [this.mine(a[0] as THREE.Vector3), ...a.slice(1)]; break;
      case "mess.cough": a = [a[0], this.mine(a[1] as THREE.Vector3), a[2]]; break;
      case "fx.bit": if (film && this.mine(a[1] as THREE.Vector3) !== a[1]) a = [a[0], this.self.gun.position, ...a.slice(2)]; break;
      // the dot a laser throws, and anything else drawn for your eyes only
      case "fx.laser": if (film) return; break;
      case "mess.glitter": { const b = this.body(a[0] as number); if (!b) return; a = [b, a[1], a[2]]; break; }
      case "mess.splat": a = [a[0], a[1], a[2], this.body(a[3] as number)]; break; case "mess.mash": a = [a[0], a[1], this.body(a[2] as number)]; break;
    }
    const it = who === "fx" ? this.fx : who === "mess" ? this.mess : this.powder; (it as unknown as Record<string, (...x: unknown[]) => void>)[what]!(...a);
  }
  private body(i: number) { return (i >= 0 ? this.who[i] : i === -1 ? { human: true } : null) as unknown as (Bot & Actor) | null; }

  // ---- people ---------------------------------------------------------------
  /** Everybody else on their feet at `t`, for the ice to show behind it. */
  private standing: Shape[] = [];
  private shapes = new Map<number, Shape & { rig: Rig }>();
  private shapeOf(i: number, r: Rig) {
    let s = this.shapes.get(i); if (!s) { const made: Shape & { rig: Rig } = { pos: new THREE.Vector3(), alive: true, rig: r, head: (o: THREE.Vector3) => o.copy(made.rig.j.head).lerp(made.rig.j.neck, 0.45) }; this.shapes.set(i, (s = made)); }
    s.rig = r; return s;
  }
  private bodies(dt: number) {
    const { t, story } = this; this.standing.length = 0; for (let i = 0; i < this.rigs.length; i++) {
      const r = this.rigs[i]!, rows = story.bodies.get(i) ?? [], n = last(rows, t), a = rows[n], b = rows[n + 1]; if (!a || (t - a.t > GONE && (!b || b.t - a.t > 0.25))) { r.setVisible(false); continue; } r.setVisible(true); this.who[i]!.life = a.life; this.give(i, r);
      if (!a.state) { const f = story.falls.get(i) ?? [], k = last(f, t), p = f[k], q = f[k + 1]; if (!p) { r.setVisible(false); continue; } const u = q && q.t - p.t < 0.1 ? (t - p.t) / (q.t - p.t) : 0; r.lay(u ? p.j.map((x, j) => x.clone().lerp(q!.j[j]!, u)) : p.j); r.gun.position.copy(p.gun); r.gun.quaternion.copy(p.turn); if (u) { r.gun.position.lerp(q!.gun, u); r.gun.quaternion.slerp(q!.turn, u); } continue; }
      const u = b && b.life === a.life && b.t - a.t < 0.25 && Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) < 2.5 ? clamp((t - a.t) / (b.t - a.t), 0, 1) : 0, mix = (k: keyof Body) => (u ? a[k] + (b![k] - a[k]) * u : a[k]), turned = u ? a.yaw + wrap(b!.yaw - a.yaw) * u : a.yaw, stride = u && b!.phase < a.phase && a.phase - b!.phase > 0.5 ? (a.phase + (b!.phase + 1 - a.phase) * u) % 1 : mix("phase");
      let w = this.manners[i]; if (!w || w.life !== a.life || t < w.t) this.manners[i] = w = { life: a.life, t, it: new Manner() }; const m = w.it, vel = v(mix("vx"), mix("vy"), mix("vz")), crouch = mix("crouch"), air = mix("air"), recoil = mix("recoil"), gun = this.guns.get(`${i} ${this.inHand[i]}`)?.gun; w.t = t;
      m.step(dt, { vel, crouch, air, recoil }, gun ?? BARE);
      const pos = v(mix("x"), mix("y"), mix("z")), shape = this.shapeOf(i, r); shape.pos.copy(pos); this.standing.push(shape); this.stirs.follow(i, pos, vel);
      r.pose({ dt, pos, yaw: turned, pitch: clamp(mix("pitch"), -0.9, 0.9), vel, phase: stride, crouch: crouch * (1 - m.slide), slide: m.slide, dive: mix("dive"), prone: mix("prone"), tilt: mix("tilt"), climb: mix("climb"), reach: mix("climb"), rope: a.edge ? grip(v(mix("edgeX"), mix("edgeY"), mix("edgeZ")), turned) : undefined, aim: mix("aim"), recoil, air, flinch: mix("flinch"), braced: bracedIn(vel, crouch * (1 - m.slide) > 0.5, air, m.slide), act: DOING[a.act], at: u && b!.act === a.act && b!.at >= a.at ? mix("at") : a.at });
    }
    for (const [i, r] of this.rigs.entries()) { const p = under(this.theirs.filter((q) => q.rig === i), t), at = p && r.root.visible ? tripOf(p, t) : null; /* through your own eyes you couldn't see where they were headed */ if (at && at.s < FADE && this.view === "eyes") at.to.y = -500; this.shades.show(r, at, story.bodies.get(i)?.[Math.max(0, last(story.bodies.get(i)!, t))]?.y); }
  }
  /** Dresses a body as whoever it was at this moment, in its side's colours. */
  private suit(i: number, r: Rig) { const all = this.story?.suits.get(i), kit = all ? all[Math.max(0, last(all, this.t))]!.w : "plain"; if (this.clad[i] === kit) return; this.clad[i] = kit; const { cloth, glow } = SIDES[i < 9 ? 1 : 0]; dressActor(r.root, cloth, glow, "actor", undefined, kit); }
  private give(i: number, r: Rig) { this.suit(i, r); const all = this.story.arms.get(i); if (!all) return; const w = all[Math.max(0, last(all, this.t))]!.w; if (this.inHand[i] === w) return; const m = this.guns.get(`${i} ${w}`); if (!m) return; this.inHand[i] = w; r.take(m); }
  private grasp() { const { holds } = this.story, h = holds[Math.max(0, last(holds, this.t))]!.w || holds.find((q) => q.w)?.w; if (!h) return null; if (this.held?.key !== h) this.held = { key: h, grip: JSON.parse(h) as Grip }; return this.held; } private held: { key: string; grip: Grip } | null = null;

  /** You: a body to look at, or a pair of hands. */
  private you(dt: number) {
    const m = between(this.story.me, this.t), i = Math.max(0, last(this.story.me, this.t)), film = this.view === "film", h = this.grasp(), alive = !!(m.flags & FLAG.alive), worn = this.story.wears[Math.max(0, last(this.story.wears, this.t))]!.w; this.stirs.follow(-1, v(m.x, m.y, m.z), v(m.vx, m.vy, m.vz), alive); if (worn !== this.worn) { this.worn = worn; this.self.setVisible(false); this.self = this.selves.get(worn)!; this.selfHeld = ""; this.fell = -1; this.vm.wear(characterOf(worn as Tool).cloth); } this.self.setVisible(film);
    if (h && h.key !== this.selfHeld) { const g = this.guns.get(`me ${h.key}`); if (g) { this.selfHeld = h.key; this.self.take(g); } }
    if (film && alive) { this.fell = -1; this.standAs(dt, m, this.stances[i]!, this.stances[i + 1] ?? this.stances[i]!, this.story.me[i]!.t, this.story.me[i + 1]?.t); }
    else if (film) {
      // nobody ever drew you falling, so it's worked out here, the same way every time
      const d = (this.deaths[last(this.deaths, this.t)] ?? this.story.me[0]!).t; if (this.fell !== d) { const n = Math.max(0, last(this.story.me, d) - 1), was = this.story.me[n]!; this.standAs(Infinity, was, this.stances[n]!, this.stances[n]!, 0, 0); this.self.startRagdoll(v(was.vx, was.vy, was.vz), v(was.x, was.y + 1.3, was.z), v(Math.sin(was.turn), 0.2, Math.cos(was.turn)).multiplyScalar(4)); this.fell = d; for (let t = d; t < this.t - dt; t += 1 / 60) this.self.stepRagdoll(1 / 60, this.world.collision); } this.self.stepRagdoll(dt, this.world.collision);
    }
    const end = m.hx || m.hy || m.hz ? v(m.hx, m.hy, m.hz) : null; this.choosing = !film && m.sk === 3 ? plan(this.world.collision.bare, v(m.sx, m.sy, m.sz), m.yaw) : null; this.dark(m, h && this.guns.get(`me ${h.key}`), h?.key ?? "");
    if (h && h.key !== this.grip) { this.grip = h.key; const g = h.grip; if ("knife" in g) this.vm.wield(KNIVES.find((k) => k.id === g.knife)!); else this.busy = this.vm.equip(g.gun, g.paint, g.parts); }
    const { w: pin, sip } = this.pin(); if (pin !== this.pinned) { this.pinned = pin; this.vm.pin((pin || null) as NadeId | "drink" | null); } this.vm.sip = sip; this.vm.calls = this.calls(m); this.palm(pin);
    if (!film && h) { this.look(m); this.vm.loaded = !!(m.flags & FLAG.loaded); this.vm.lock = { done: m.done, lit: !!(m.flags & FLAG.lit), rod: (["home", "barrel", "gone"] as Lock["rod"][])[m.rod]! }; const r = this.sight(h.grip, m); if (r) this.vm.update(dt, this.cam, this.legs(m), r, m.ads, this.act(m), { x: m.lookX, y: m.lookY }, !!(m.flags & FLAG.sprint), !!(m.flags & FLAG.hidden), m.cant); } else this.vm.root.visible = false;
    this.rope.put(film ? this.self.j.wrL : this.vm.offHand, end);
  }
  /** What your free hand is doing about a wall: the one that went up the moment you stopped choosing was yours. */
  private calls(m: Me): number | null { if (m.sk === 3) return 0; const w = this.story.walls.findLast((o) => o.at <= this.t && this.t - o.at < HAUL); return w && this.story.me.some((o) => o.sk === 3 && Math.abs(o.t - w.at) < 0.12) ? this.t - w.at : null; }
  /** The trip you're on at a moment, as it stood then. */
  private trip(t: number) { const p = under(this.trips, t); return p && tripOf(p, t); }
  private dark(m: Me, held: HeldModel | null | undefined, key: string) {
    const film = this.view === "film", p = under(this.trips, this.t), t = this.trip(this.t), { shade } = this; if (held && key !== this.shaped) { this.shaped = key; shade.take(held); }
    if (p && p !== this.figured) for (const [i, me] of [p.from, p.to].entries()) { const n = Math.max(0, last(this.story.me, me.t)), s = this.stances[n]!; shade.stand(i as 0 | 1, { ...standing(Infinity, i ? { ...me, turn: p.from.turn, tilt: p.from.tilt } : me, s, s, 0), vel: v() }); } this.figured = p;
    this.vm.trip = t && t.cut === null ? t.s : -1; const away = t ? Math.hypot(t.to.x - m.x, t.to.y - m.y, t.to.z - m.z) : 0; if (!t || !film) fade(this.self, null, shade.tint); if (!t) shade.off(); else if (film) shade.round(this.self, t, away, m.y); else shade.trip(t, true, away, m.y);
    if (!film && m.sk === 1 && !(t && t.s < FADE)) { const at = v(m.sx, m.sy, m.sz); shade.mark(at, Math.hypot(at.x - m.x, at.y - m.y, at.z - m.z)); }
  }
  /** The lens as you go through the dark, with the place you're headed for in the middle of it. */
  private lens(m: Me) { const t = this.trip(this.t); if (!t) return null; const at = headed(t.to.clone().setY(t.to.y + 1.4).applyMatrix4(this.cam.matrixWorldInverse), m.fov); return veil(t, at.x, at.y); }
  private standAs(dt: number, m: Me, a: Stance, b: Stance, t0: number, t1?: number) {
    const u = t1 && t1 > t0 ? clamp((this.t - t0) / (t1 - t0), 0, 1) : 0, toss = this.tosses.find((o) => Math.abs(o - this.t) < THROW), { w: pin, sip } = this.pin();
    this.self.pose(standing(dt, m, a, b, u, (toss !== undefined ? throwing(this.t - toss, LEFT) : undefined) ?? (sip >= 0 ? { act: "sip", at: sip } : pin ? { act: "cook", at: 0 } : undefined)));
  }
  /** What your left hand had hold of, and how far through the can you were when it was one, or -1. */
  private pin() { const { pins } = this.story, p = pins[Math.max(0, last(pins, this.t))]!; return { w: p.w, sip: p.w === "drink" ? clamp((this.t - p.t) / DRINK.sip, 0, 1) : -1 }; }
  /** Puts what your left hand holds in the hand you can see from outside. */
  private palm(w: string) { if (w === this.palmed && this.palmOn === this.self) return; this.palmed = w; this.palmOn = this.self; const me = this.self; for (const r of this.selves.values()) r.grasp(null); if (w) this.busy = Promise.all([this.busy, loadGear("prop").then((g) => { if (this.palmed === w) me.grasp(g.nade(w as NadeId | "drink")); })]); }
  private act(m: Me): GunAct { const kind = ACTS[m.act]!; return kind === "idle" ? { kind } : kind === "reload" ? { kind, t: m.at, warm: !!(m.flags & FLAG.warm) } : kind === "swing" ? { kind, t: m.at, n: m.n } : { kind, t: m.at }; }
  /** As much of you as your hands need to know. */
  private legs(m: Me) { const at = MOVES[m.move]!; return { move: { at } as Move, gait: m.gait, bobAmp: m.amp, dip: m.dip, vel: v(m.vx, m.vy, m.vz), airborne: at === "air" || at === "wall" || at === "hook" } as Player; }
  private sight(g: Grip, m: Me): Rifle | null { return "knife" in g ? weaponOf(g.knife) ?? null : sighted(g.gun, m.cant > 0.5); }
  private look(m: Me) { const c = this.cam; c.position.set(m.cx, m.cy, m.cz); c.rotation.set(m.pitch, m.yaw, m.roll, "YXZ"); c.fov = m.fov; c.updateProjectionMatrix(); c.updateMatrixWorld(); }

  // ---- the picture ------------------------------------------------------------
  private rise(p: THREE.Vector3) { return p.clone().setY(p.y + (this.world.collision.cast(p.clone().add(v(0, 0.1, 0)), v(0, -1, 0), 2.4) ? 1.9 : 0)); }
  private wallOf(key: string) { return this.story.walls.findLast((w) => w.key === key && w.at <= this.t + 1e-3); }
  /** A wall's parts `age` seconds after it went up, less the ones broken by now. */
  private parts(w: Story["walls"][number] | undefined, age: number, gone = w ? w.cracks.reduce((n, c) => (c.t <= this.t ? n | (1 << c.i) : n), w.gone) : 0) { const p = w && this.plans.get(w); return p ? stand(p, age, gone) : []; }
  private seenBehind() {
    const m = between(this.story.me, this.t); if (this.view !== "film" || !(m.flags & FLAG.alive)) return this.standing;
    const me = this.shapeOf(-1, this.self); me.pos.set(m.x, m.y, m.z); return [...this.standing, me];
  }
  private frost() { this.ice.draw(this.story.walls.flatMap((w) => (w.at <= this.t && this.t - w.at < WALL.life ? [{ t: this.t - w.at, parts: this.parts(w, this.t - w.at), team: w.ours ? 0 : 1 }] : [])), this.choosing, new THREE.Color(characterOf("wall").visor).multiplyScalar(1.7), { team: 0, eye: this.cam.position, bodies: this.seenBehind() }); }
  private haze() { const up = this.story.clouds.filter((c) => c.at <= this.t && this.t - c.at < LIFE); for (let i = 0; i < MAX_SMOKE; i++) this.slots[i]!.w = 0; this.smoke.clouds = up.slice(-MAX_SMOKE).map((c, slot) => ({ at: c.up ? c.p : this.rise(c.p), t: this.t - c.at, slot })); this.smoke.update(0); }
  /** Puts the camera where it belongs at a moment. */
  private place(t: number) { if (this.rider && this.ride(t, this.rider)) return null; const s = this.view === "film" ? this.film.shot(t) : null, c = this.cam; if (!s) { this.look(between(this.story.me, t)); return s; } c.position.copy(s.pos); c.up.set(0, 1, 0); c.lookAt(s.look); c.fov = s.fov; c.updateProjectionMatrix(); c.updateMatrixWorld(); return s; }
  /** Over the shoulder of somebody else, looking where they looked, and through their scope while it's up. False if they weren't there. */
  private ride(t: number, { rig, wide, glass }: NonNullable<Replay["rider"]>) {
    const rows = this.story.bodies.get(rig) ?? [], n = last(rows, t), a = rows[n], b = rows[n + 1], r = this.rigs[rig]!; if (!a) return false;
    const u = b && b.life === a.life && b.t > a.t ? clamp((t - a.t) / (b.t - a.t), 0, 1) : 0, mix = (k: keyof Body) => (u ? a[k] + (b![k] - a[k]) * u : a[k]), yaw = u ? a.yaw + wrap(b!.yaw - a.yaw) * u : a.yaw, pitch = clamp(mix("pitch"), -1.54, 1.54), aim = clamp(mix("aim"), 0, 1);
    const held = this.inHand[rig], gun = held ? weaponOf((JSON.parse(held) as Held).id) : undefined, zoom = gun && "zoom" in gun ? gun.zoom[0] : 1;
    const ahead = v(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)), eye = r.root.visible && a.state ? r.j.head.clone() : v(a.x, a.y + 1.6, a.z), me = between(this.story.me, t);
    // a scope on a wall shows nothing, so it only looks through theirs while you're in sight
    this.eyed += ((this.world.collision.clear(eye, v(me.x, me.y + 1.4, me.z)) ? aim : 0) - this.eyed) * 0.2; const e = this.eyed * this.eyed * (3 - 2 * this.eyed), back = 1 - e;
    // behind their head while they look about, in it once their sight is up, and never through a wall
    const want = v(Math.cos(yaw), 0, -Math.sin(yaw)).multiplyScalar(0.55 * back).addScaledVector(ahead, -1.6 * back).add(v(0, 0.4 * back, 0)), L = want.length(), hit = L > 0.01 ? this.world.collision.cast(eye, want.clone().divideScalar(L), L + 0.15) : null, c = this.cam;
    c.position.copy(eye).addScaledVector(want, hit ? Math.max(0, hit.distance - 0.15) / L : 1); c.up.set(0, 1, 0); c.rotation.set(pitch, yaw, 0, "YXZ"); c.fov = THREE.MathUtils.radToDeg(2 * Math.atan(wide ** (1 - e) * (glass / zoom) ** e)); c.updateProjectionMatrix(); c.updateMatrixWorld();
    if (e > 0.5) r.setVisible(false); return true;
  }
  /** Puts the camera and the lens where they belong for this moment, and draws. Whatever the game had on the lens is put back after. */
  draw(aspect: number, hide: readonly THREE.Object3D[]) {
    const { t, cam, pipe } = this, m = between(this.story.me, t), film = this.view === "film"; cam.aspect = aspect; const shot = this.place(t); this.frost();
    for (const c of this.cans.values()) { const n = last(c.at, t), a = c.at[n], b = c.at[n + 1]; c.mesh.visible = !!a && (!!b || t - a.t < 0.05); if (!a) continue; const u = b ? (t - a.t) / (b.t - a.t) : 0; c.mesh.position.copy(a.p); if (b) c.mesh.position.lerp(b.p, u); c.mesh.rotation.set(a.x + (b ? (b.x - a.x) * u : 0), 0, a.z + (b ? (b.z - a.z) * u : 0)); }
    this.round.visible = !!shot?.bullet; if (shot?.bullet) { this.round.position.copy(shot.bullet); this.round.lookAt(shot.look); }
    const lens = { ...screen }, smoke = pipe.smoke.map((s) => s.clone()), thick = pipe.thick.slice(), room = pipe.room.slice(), time = shared.uTime.value, seen = hide.filter((o) => o.visible);
    Object.assign(screen, film ? { scope: 0, scopeX: 0, scopeY: 0, hurt: 0, heal: 0, flash: 0, blink: 0, speed: 0, rush: 0, dead: 0, veil: null } : { scope: m.scope, scopeX: m.scopeX, scopeY: m.scopeY, hurt: m.hurt, heal: m.heal, flash: m.flash, blink: m.blink, speed: m.speed, rush: 0, dead: m.dead, veil: this.lens(m), tint: this.shade.tint }); pipe.smoke.forEach((s, i) => s.copy(this.slots[i]!)); pipe.thick.set(this.thick); pipe.room.fill(99).set(this.room); /* from outside, a smoke you stand in would white out the whole picture, so it's thin while you or the camera are in it */ if (film) for (let i = 0; i < MAX_SMOKE; i++) { const q = this.slots[i]!; if (q.w > 0) pipe.thick[i] = THREE.MathUtils.lerp(0.2, 1, THREE.MathUtils.smoothstep(Math.min(...[cam.position, m].map((p) => Math.hypot(p.x - q.x, (p.y - q.y) / 0.8, p.z - q.z))) / q.w, 0.9, 1.5)); } shared.uTime.value = t; for (const o of seen) o.visible = false; this.group.visible = true;
    this.world.belfry.show(this.bells); this.world.glazing.show(this.panes); this.stirs.show(cam.position); this.world.fittings.show(this.fixtures, this.loose); this.world.looseDrawn.show(this.loose); this.world.cracksDrawn.show(this.cracks); pipe.setFlash(this.fx.flash.position, this.fx.flash.intensity); pipe.render(this.group.parent as THREE.Scene, cam, cam.position);
    this.group.visible = false; for (const o of seen) o.visible = true; Object.assign(screen, lens); pipe.smoke.forEach((s, i) => s.copy(smoke[i]!)); pipe.thick.set(thick); pipe.room.set(room); shared.uTime.value = time;
  }
  /** How clearly you heard the world. From outside it's always clear. */
  get clear() { return this.clearAt(this.t); }
  clearAt(t: number) { return this.view === "film" ? 1 : between(this.story.me, t).clear; }
  /** A sound as the camera hears it, with its place measured from there. */
  voice(e: Event): Voice { const v = this.late(heard(e.args), e.t); if (v.at) { this.place(e.t); v.at = v.at.clone().applyMatrix4(this.cam.matrixWorldInverse); v.legs = v.legs?.map(([t, ...p]) => [t, ...new THREE.Vector3(...p).applyMatrix4(this.cam.matrixWorldInverse).toArray()]); } return v; }
  /** What goes over the picture. `caption` is shown from the moment it was earned, a little before `to`. */
  over(caption: string, to: number): Look {
    const { t, story, roll } = this, m = between(story.me, t), film = this.view === "film", h = this.grasp(), r = h && this.sight(h.grip, m); let hit: Look["hit"] = null; const kills: Look["kills"] = []; for (const e of story.events) { if (e.t > t) break; if (e.op === "hit") hit = { at: e.t, head: !!e.args[0], kill: !!e.args[1] }; else if (e.op === "kill" && t - e.t < 4) kills.push({ at: e.t, who: roll.who, gun: e.args[0] as string, whom: e.args[1] as string, head: !!e.args[2] }); }
    /* a hair before the hit is a long time once a camera flies along with the round */ const at = Math.max(roll.from, to - AFTER - (film ? 0 : 0.02)); return { gap: m.gap, cross: film ? 0 : m.cross, dot: !!(m.flags & FLAG.dot), ads: m.ads, scope: film ? 0 : m.scope, x: m.scopeX, y: m.scopeY, sight: r?.scope ?? "none", red: !film && !!(m.flags & FLAG.red), hit: film ? null : hit, kills, caption: caption && t >= at ? { text: caption, at } : null };
  }
  /** Gives back what it took from the graphics card, apart from what the game shares with it. */
  close() { this.group.removeFromParent(); this.group.traverse((o) => (o as THREE.SkinnedMesh).isSkinnedMesh && (o as THREE.SkinnedMesh).skeleton.dispose()); this.fx.group.traverse((o) => (o as THREE.InstancedMesh).isInstancedMesh && (o as THREE.InstancedMesh).dispose()); this.mess.group.traverse((o) => (o as THREE.InstancedMesh).isInstancedMesh && (o as THREE.InstancedMesh).dispose()); }
}
