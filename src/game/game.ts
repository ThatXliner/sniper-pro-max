import * as THREE from "three";
import { Audio } from "../engine/audio";
import { Input } from "../engine/input";
import { keyName, keysFrom, TWEAKS, type Action, type Tweak } from "../engine/keys";
import { shared } from "../engine/lighting";
import { MAX_SMOKE, Pipeline, screen } from "../engine/pipeline";
import { loadWorld, texturesReady, unload, type World } from "../engine/world";
import { badge } from "../ui/badge";
import { Hud, type Marker } from "../ui/hud";
import { TIPS } from "../ui/sandbox";
import { loadMap } from "../world/build";
import { noTags, segSeg, type Actor, type Hit, type Person, type ShotTags } from "./actor";
import { Credit } from "./credit";
import { Squad, tracer, tread, type Bot, type Cast, type SquadHooks } from "./bots";
import { Bullets, fan, needed, type Thrown } from "./bullets";
import { levelFor } from "./level";
import { MOUNTED, aims, seasoned, xpRateAt, unscopes, blastOf, shotOf, DIFFICULTY, DRINK, FINAL, KNIVES, PACKS, XP_RATE, FIELD, GUNS, HEAL, NADES, PISTOL, RAMROD, TURN, blastAt, drawTime, earshot, forgiven, healed, inHand, levelOf, manual, picture, sighted, rapid, rifleOf, untimed, weaponOf, shatters, type Flight, type Held, type Knife, type Loadout, type NadeId, type Rifle, type Settings, type Throw, type Difficulty } from "./config";
import { Flintlock, stepAt } from "./flintlock";
import { Entrance, arrival } from "./entrance";
import { Freecam, flies } from "./freecam";
import { Fx } from "./fx";
import { Bells, loudness, struck, type Met } from "./bells";
import { Fixtures } from "./fixtures";
import { Cracks } from "./cracks";
import { LooseThings, type Touch } from "./loose";
import { Panes, blown } from "./panes";
import { Waders } from "./waders";
import { Stirs, onCloth } from "./stirs";
import { Bottle, SWIG, Swing, blunt, canSwing, smashAfter, swigged } from "./melee";
import { Tracker } from "./tracker";
import { aimMark, holdAt } from "./aimpoint";
import { CHARACTERS, characterOf } from "./characters";
import { ArmoryPanel } from "../ui/armory";
import { attach, carrying, kitOf, using, type Pack } from "./pack";
import { Gadgets, SIP } from "./gadgets";
import { fly } from "./lob";
import { SIDES, dressActor, heldModel, strip, loadGear, loadSoldier, type Kit } from "./models";
import { Mess } from "./mess";
import { AFTER } from "./moments";
import type { Nav } from "./nav";
import { FADE, LANDING, headed, hushed, inked, veil } from "./passage";
import { Powder } from "./powder";
import { built, compare, favourites, outfit, picked, snapAlong, takeFirst, type Outfit } from "./outfit";
import { practice, saveSettings, type Mode, type Settings as Setup } from "./config";
import type { Guns } from "./totals";
import { AIMED, aimed, bracing, kickOf, ledged, lift, Recoil, scatter, spreadOf, swayOf, swayed, trueFrom, zeroed } from "./recoil";
import { Reel } from "./reel";
import { ACTS, FLAG, MOVES } from "./tape";
import { FAR, ShootingRange } from "./range";
import { clatter, type Play } from "./clatter";
import { BEAT, HEARD, boltTime, type Act, type Cue, type Deed } from "./manner";
import { canShoot, chambered, EARLY, loads, pour, POUR, SEAT, type Start } from "./reload";
import { PRACTICE, Respawn } from "./respawn";
import { Alarm, CROWD, FRESH, PEAL, QUIET, PRESS } from "./alarm";
import { libraryMarsChance, LIBRARY_MARS, playsDramaticMusic, type MusicId } from "../engine/music";
import { BREEDS, ZOMBIES, DIRECTOR, Defenses, Horde, REVIVE, baseOf, chargeOf, ground, kindOf, spotsOf, watchFrom, turn, type HordeHooks, type ZombieKind, wearOf } from "./zombies";
import { Undead, lookOf } from "./undead";
import { Colossi, wreck, wrecked } from "./colossi";
import { Crowd } from "./crowd";
import { BLADES, cling, fist, placeOf, standOf, unpack } from "./giants";
import { Builder } from "./builder";
import type { Mark, MarkKind } from "./controller";
import { photograph, type Overhead } from "../engine/overhead";
import { hurtOf } from "./facts";
import { ROPES, Ropes, type Look, type Neck, type Run, type Sight } from "./ropes";
import { Closeup, vantage, type Subject } from "./closeup";
import { MINE, Runs, type Saved } from "./runs";
import { Growth, type Next } from "./growth";
import { Lull, settledAt, wanted } from "./settle";
import { ARMORY_AFTER, Works, newOn, skyward } from "./works";
import { Player, type MoveEvent } from "./player";
import { AS_MADE, eased, rushFor, speedOf, widen } from "./rush";
import { DIPS, DRILL, lend, Tutorial, type Cue as Told, type Lesson, type Seen } from "./tutorial";
import { FACING_LINE } from "../world/maps/yard/layout";
import { Rig } from "./rig";
import { Bite, FEEL, Punch, Thump, blowOf } from "./punch";
import { Sandbox, SLOWMO, type Spot } from "./sandbox";
import { STUDIO, studioWall } from "./studio";
import { Score, type Award } from "./score";
import { Shade, Shades } from "./shade";
import { blinds, caught, inkOf, HOP, SHOVE, thrower } from "./throws";
import { GRACE, RULES, SEATS, settled, type Down } from "../net/protocol";
import { legsOf, strike } from "../net/rules";
import { Live, type Stage } from "../net/live";
import { Search, type Found } from "../net/search";
import { Tethers } from "./tether";
import { Vent } from "./vent";
import { ViewModel, type Bench, type GunAct } from "./viewmodel";
import { HAUL, owner } from "./wall";
import { FALL, found, frame } from "./deathcam";
import { describe, tunedFor, tunerFor, type Autotune } from "../engine/autotune";
import { Killcam } from "./killcam";
import { surfaceOf } from "../world/surfaces";
import { below, type Bell, type Toll } from "../world/kit";
import type { Part } from "../ui/boot";

export type Phase = "menu" | "playing" | "paused" | "over";
export interface Result { won: boolean; you: number; them: number; score: Score; time: number; /** a zombies run: the wave it ended in and how many went down. `time` is how long it lasted */ run?: { wave: number; kills: number }; /** who you fought, in a ranked match */ foe?: string; /** what a ranked match did to your rating, as the server settled it */ rated?: Extract<Down, { t: "rated" }> }
/** How hard each grenade knocks a bell right beside it, see `kick`. */
const BELLS: Record<NadeId, number> = { frag: 0.45, impact: 0.35, stun: 0.15, smoke: 0 };
/** How loud a bell has to ring, from 0 to 1, to shake anything loose: any rifle does it, and a pellet or a brush of the hand doesn't. */
const SHAKES = 0.35;
/** How loud each is when it's hit as hard as can be, and how fast that's lost with distance. Everything else loses 1.1. */
const CARRY: Record<Toll, { gain: number; lost: number }> = { church: { gain: 1.5, lost: 0.025 }, chapel: { gain: 1.3, lost: 0.04 }, temple: { gain: 1.5, lost: 0.025 }, cracked: { gain: 1.3, lost: 0.15 }, lantern: { gain: 1.25, lost: 0.08 }, duck: { gain: 1.4, lost: 0.025 }, tram: { gain: 1.4, lost: 0.05 }, crystal: { gain: 1.4, lost: 0.08 }, chair: { gain: 0.9, lost: 0.2 } };
/** What a loud thing's gain is multiplied by, `d` metres off, so that it only loses `lost` of the way it would. The panner stops taking any off at 200 m, so nothing is given back past that. */
const carries = (d: number, lost: number) => { const far = Math.max(0, d - 5); return (5 + 1.1 * Math.min(far, 195)) / (5 + lost * far); };
/** Metres off that somebody else's hands are still heard working. */
const HANDS_HEARD = 30;
/** The harness venting: its gain with no throw, and what a full throw adds. Even the gentlest release is a bang you hear over your legs, and only 6 dB under the hardest; somebody else's is a little quieter than yours, before the distance takes its share. */
const VENT_YOURS = [0.6, 0.6] as const, VENT_THEIRS = [0.45, 0.55] as const;
/** What each place a giant can be hurt is called. */
const PLACES: Record<string, string> = { chest: "Chest", shL: "Shoulder", shR: "Shoulder", knL: "Knee", knR: "Knee", wrL: "Wrist", wrR: "Wrist", neck: "Back of the neck" };
/** Seconds a close-up waits for you to come out of your sights. */
const PATIENT = 6;
const breedOf = (b: Bot) => { const k = kindOf(b); return k && BREEDS[k]; };
/** Somebody else's empty cases fly where nobody looks. */
const NOWHERE = () => {};
/** Half-height of the view through a 1x scope. */
const GLASS = 0.5625;
/** How fast the picture moves under your hand while aiming, compared with hip fire. */
const STEADY = 0.6;
/** Asked for less motion, so Extra speed effects never push the view out and their lines hold still. */
const STILL_PLEASE = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
/** How far down you look at the controller, in radians, and seconds on a map before its picture is taken, once everything is lit. */
const BOWED = -0.78, CHARTED = 2;
/** The Sonar mark allows for drop, not for anybody walking: they could be doing anything behind that wall. */
const STILL = new THREE.Vector3();
const AHEAD = new THREE.Vector3(), TURNED = new THREE.Quaternion();

/** The person at the keyboard, as the bots and bullets see them. */
class Self implements Person {
  readonly name = "You"; notice = 0; decoy: Person["decoy"] = null; held: Held | undefined = undefined; readonly team = 0 as const; readonly human = true;
  alive = false; hp = 100; /** it never goes below this */ least = -Infinity; kills = 0; deaths = 0; heads = 0; assists = 0; readonly credit = new Credit(); hitAt = -99;
  /** what the room makes of a hit on you */ strike: (h: Hit) => number = (h) => h.damage;
  constructor(public body: Player, private onHurt: (h: Hit) => void, readonly id = MINE) {}
  get pos() { return this.body.pos; } get vel() { return this.body.vel; }
  eye(o: THREE.Vector3) { return this.body.eyePos(o); }
  head(o: THREE.Vector3) { return this.body.eyePos(o); }
  chest(o: THREE.Vector3) { return o.set(this.pos.x, this.pos.y + this.body.bodyHeight * 0.66, this.pos.z); }
  trace(a: THREE.Vector3, b: THREE.Vector3) {
    const h = this.body.bodyHeight, lo = new THREE.Vector3(this.pos.x, this.pos.y + 0.25, this.pos.z), hi = new THREE.Vector3(this.pos.x, this.pos.y + h - 0.42, this.pos.z), eye = this.eye(new THREE.Vector3());
    const [dh, th] = segSeg(a, b, eye, eye); if (dh < 0.14) return { zone: "head" as const, t: th, point: a.clone().lerp(b, th) };
    const [d, t] = segSeg(a, b, lo, hi); return d < 0.25 ? { zone: "torso" as const, t, point: a.clone().lerp(b, t) } : null;
  }
  hurt(h: Hit) { if (!this.alive) return false; const dealt = this.strike(h); this.hp = Math.max(this.least, this.hp - dealt); this.credit.hurt(this, h.from, dealt, h.weapon); this.onHurt(h); return this.hp <= 0; }
}

/** Whether it was a bang that did it, which is still ringing out as it lands. */
const blew = (by: ShotTags["by"]) => by === "blast" || by === "cooked" || by === "firework";
/** Milliseconds a map waits for the guns others carry once all its own files are in. */
const SLOW = 4000;
/** How much of a shot's own top end lands again on its first few milliseconds: the crack that puts a gun beside you and not down the street. */
const CRACK = 2;
/** Seconds between dying in a run of your own and its results. */
const LAST_LOOK = 1.6;
/** Seconds between a wave being dealt with and your friends' way in opening, if you've asked for it. */
const USHER = 3;
/** Seconds it takes to get dark before the place around you changes, and it's light again in about as long. */
const DUSK = 0.35;
export class Game {
  readonly pipe: Pipeline; readonly scene = new THREE.Scene(); readonly cam = new THREE.PerspectiveCamera(60, 1, 0.06, 1500);
  readonly audio = new Audio(); readonly input: Input; readonly hud = new Hud(); readonly reel: Reel; readonly vm = new ViewModel();
  phase: Phase = "menu"; world: World | null = null; player!: Player; self!: Self; squad!: Cast; /** the live game you're in, if you are */ live: Live | null = null; /** the sandbox, the same way */ sandbox: Sandbox | null = null; /** the tutorial, which is a sandbox with a route through it */ tutorial: Tutorial | null = null; private spots = new Map<string, Spot>(); score = new Score();
  onPhase: (p: Phase, r?: Result) => void = () => {}; /** the ranked queue you're in while you warm up, if you are */ search: Search | null = null; /** the queue found somebody, or stopped */ onSearch: () => void = () => {}; /** a match's tally is about to be thrown away */ onScore: (s: Score) => void = () => {}; /** a kill just earned XP */ onXp: () => void = () => {}; /** thrown out of a live game */ onLost: (why: string) => void = () => {};
  you = 0; them = 0; clock = 0; now = 0;
  /** the zombies of a run of your own, and what a run shows beyond the bodies. In a live run the server has the horde, and `wards` are its defences as it last said they stood */ private horde: Horde | null = null; private undead: Undead | null = null; /** draws all the small ones at once, and what goes with the big ones */ private crowd: Crowd | null = null; private colossi: Colossi | null = null; private wards: Defenses | null = null; /** what you build in a run, and your hand in it */ private builder: Builder | null = null; private zrigs: Rig[] = []; private looks = new Map<Rig, ZombieKind>();
  /** seconds until a run you died in ends, so you see what got you */ private fallen = 0; /** in a live run: you're on the floor, you've bled out, and your hand is on somebody */ private down = false; private bled = false; /** seconds until you leave your body to watch the others */ private rise = 0; private lifting = false;
  /** Whether what's being played is zombies, on your own or in a room. */
  get zombies() { return this.mode === "zombies" || (!!this.live && this.live.rules?.game === "zombies"); }
  /** How many dots tall the picture is. */
  private get high() { return this.pipe.renderer.domElement.height; }
  /** The bodies that are zombies just now. */
  private get dead() { return this.squad.bots.filter((b) => kindOf(b)); }
  /** Gives one of them its kind's colours. */
  private attire(b: Bot, kind: ZombieKind) { if (this.looks.get(b.rig) === kind) return; this.looks.set(b.rig, kind); const big = !!BREEDS[kind].giant, glow = BREEDS[kind].glow, { cloth, build } = lookOf(kind, this.zrigs.indexOf(b.rig)); this.crowd?.dress(b.rig, big ? null : { cloth, glow, build }); if (big) { dressActor(b.rig.root, cloth, glow, "actor", undefined, build); wreck(b); } else strip(b.rig.root); wrecked(b, big); }
  /** Puts away what a run of zombies stood up: its defences come out of the map. */
  private endRun() { this.asking = false; this.usher = USHER; this.alarm = new Alarm(); this.hud.threats([], 0, 0, this.player?.pos); this.unchart(); this.vm.guiding = false; this.bowed = 0; this.hud.root.classList.remove("guiding"); this.shutCounter(false); this.kit = null; this.shopped = false; this.gaze = null; this.hud.gaze(null); this.blew = this.cutDown = false; this.felled.clear(); this.ropes = this.course = null; this.dusk?.remove(); this.dusk = null; if (this.builder) { this.scene.remove(this.builder.site.group); this.builder.close(); this.builder = null; } this.horde?.close(); this.wards?.clear(); this.horde = this.wards = null; if (this.colossi) { this.scene.remove(this.colossi.group); unload(this.colossi.group); this.colossi = null; } if (this.undead) { this.scene.remove(this.undead.group); unload(this.undead.group); this.undead = null; } this.down = this.bled = this.lifting = false; this.fallen = this.rise = 0; this.hud.zombies(null); }
  /** the place a run goes to next, while it's being built, and what holds a wave back for it */ private growth: Growth; private quiet = new Lull(); /** what the way from one to the other is hidden behind, and seconds of it left before it's done */ private dusk: HTMLElement | null = null; private falling = 0;
  /** Has the next place built while there's time, and moves there once it's paid for and nobody is about. The server says when in a live run. */
  private grows(dt: number) {
    const b = this.builder, live = this.live, here = this.world!.def.id; if (!b) return; if (!live) this.quiet.step(dt, b.works, this.horde!);
    const due = live ? (live.map !== here && baseOf(live.map) ? live.map : null) : b.works.due, next = due ?? (live ? live.grows : wanted(b.works)); if (next && next !== here) this.growth.want(next);
    if (live?.grows && live.grows !== live.built && this.growth.ready(live.grows)) live.raised(live.grows);
    if (!due || !this.growth.ready(due) || !(live || this.horde!.calm)) return;
    if (!this.dusk) { this.dusk = document.createElement("div"); this.dusk.className = "dusk"; this.hud.root.prepend(this.dusk); this.falling = DUSK; } if ((this.falling -= dt) > 0) return;
    this.moveIn(this.growth.take(due)!); const cover = this.dusk; this.dusk = null; cover.classList.add("lifts"); setTimeout(() => cover.remove(), 1000);
  }
  /** The place has grown: other walls round the same people, with everything that was built. All in one frame, and nobody is left in a wall or in the air. */
  private moveIn({ made, nav }: Next) {
    const was = this.world!, w = this.world = made.world, walls = was.collision, base = baseOf(w.def.id)!, { works } = this.builder!, p = this.player; works.leave(this.self.id);
    this.gadgets.still(); this.mess.clear(); this.tethers.clear(); this.powder.clear(); this.pipe.smoke.forEach((q) => (q.w = 0)); this.back = null; this.fizz.clear(); this.lit.clear();
    // everybody holds on to the walls, so those become the new ones
    walls.become(w.collision); w.collision = walls; this.nav = nav; this.scene.remove(was.group); made.enter(); made.shade(); void made.settle(); this.fitOut(w); this.arms(); this.killcam.ready(w);
    works.resite(base); this.horde?.resite(base, nav); this.scene.remove(this.undead!.group); unload(this.undead!.group); this.undead = new Undead((this.horde?.wards ?? this.wards)!, DIRECTOR.pool); this.scene.add(this.undead.group);
    this.scene.remove(this.builder!.site.group); this.builder!.resite(); this.scene.add(this.builder!.site.group);
    const at = settledAt(walls, nav, p.pos, base.core); if (at.distanceTo(p.pos) > 0.05 || p.move.at === "hook") p.place(at, p.yaw, p.pitch);
    this.bookmark(); this.outdoors(); this.hud.runText(newOn(baseOf(was.def.id)!, base)); this.audio.play("levelup", { bus: "ui", gain: 0.7 });
  }
  /** The runs you've put down, and which of them you're playing. */
  readonly runs = new Runs(); /** -1 for one that isn't kept */ file = -1;
  /** Puts the run down as it stands, in the quiet between waves. The middle of a wave is never kept: that goes back to how things were before it. */
  private bookmark() {
    const l = this.live, own = l?.keeping && l.run?.rest ? this.runs.all[l.berth!] : null; /* in a room the server says how the run stands, but not what you carry */ if (own && this.kit) this.runs.put(l!.berth!, { ...own, kit: this.kit, at: Date.now() });
    const h = this.horde, b = this.builder; if (!h?.wave || !b || !this.between) return; this.runs.put(this.file, { site: this.world!.def.id, wave: h.wave, clock: h.clock, killed: h.killed, giants: h.keptGiants, works: b.works.kept, kit: this.kit ?? undefined, score: this.shooting, at: Date.now() });
  }
  private get shooting(): Saved["score"] { const { kills, heads, shots, hits, longest } = this.score; return { kills, heads, shots, hits, longest }; }
  /** The run of yours that a room is playing has moved on, or is over. */
  keep(live: Live, run: Saved | null) { const at = live.berth; if (at === null) return; const was = this.runs.all[at], here = this.live === live && !!this.kit; this.runs.put(at, run && { ...run, kit: here ? this.kit! : was?.kit, score: here ? this.shooting : was?.score ?? run.score }); }
  /** It's the quiet between two waves of a run of your own, when it can be put down or handed over. */
  get between() { return this.horde?.phase.at === "rest" && this.self.alive; }
  /** you want your friends in as soon as this wave is dealt with */ asking = false; private usher = USHER; /** it is, so their way in can open */ onQuiet: () => void = () => {};
  /** Opens the way in for them once the wave has been dealt with for a moment. */
  private ushers(dt: number) { if (!this.asking) return; if (!this.between) { this.usher = USHER; return; } if ((this.usher -= dt) <= 0) { this.asking = false; /* not in the middle of a frame, which still needs what this puts away */ queueMicrotask(() => this.onQuiet()); } }
  /** Takes up the run in the slot being played, if there's one on this ground. */
  private takeUp() { const r = this.runs.all[this.file]; if (!r || r.site !== this.world!.def.id) return; this.horde!.resume(r.wave, r.clock, r.killed, r.giants); this.builder!.works.restore(r.works); Object.assign(this.score, r.score); this.self.kills = r.score.kills; }
  /** What the horde does that you see or hear. A live run is told the same things by the server. */
  private runHooks(): HordeHooks {
    return {
      came: (z, kind) => { this.attire(z, kind); this.rises(z, kind); }, step: (z) => { const breed = breedOf(z); if (breed?.giant) this.colossi?.tread(z, breed); else if (z.pos.distanceTo(this.ear) < 14) this.audio.play("step", { at: z.pos, gain: 1.2, vary: 0.12 }); },
      boom: (at, _breed, by) => this.boomed(at, by), armed: (z) => this.fused(z), fell: (z, at, dir, by, weapon) => { this.bleed(z, z.chest(new THREE.Vector3()), dir, false, true); this.fell(z); if (by === this.self) { this.self.kills++; this.point(0, this.self, z, weapon, false, at.distanceTo(this.player.pos)); } },
      paid: (z, kind, by, soft, called) => this.builder?.works.earn(kind, BREEDS[kind].hp, by, soft, by.team === 1, called),
      mauled: (z) => this.clawed(z), wave: (n) => this.waved(n), lull: () => { this.won(); this.bookmark(); }, heaped: (i, at) => this.heaped(i, at),
      over: (at) => this.breached("Over the wall", at), ward: (i, w, was) => { const name = w.plan.name.toLowerCase(); if (was > 0 && w.hp <= 0) { this.audio.play("wall_break", { at: w.at, gain: 1.6 }); this.hud.runText(w.plan.wall ? `There's a hole in the ${name}` : `The ${name} is down`); } else if (was <= 0 && w.hp > 0) this.hud.runText(`The ${name} is ${w.plan.wall ? "whole again" : "up"}`); },
    };
  }
  /** what a run of your own teaches you as it goes, until you know it all */ private ropes: Ropes | null = null;
  private teach() { const s = this.settings, known = new Set(s.ropes); if (ROPES.every((q) => known.has(q.id))) return; this.ropes = new Ropes(known, (id) => { known.add(id); s.ropes = [...known]; saveSettings(s); if (this.ropes?.passed) this.audio.play("ready", { bus: "ui" }); }); }
  /** How the run stands, for what it teaches. */
  private course: Run | null = null;
  /** Whether the run you're in is teaching you, and a way to have it stop for good. */
  get teaching() { return !!this.ropes; }
  skipTeaching() { this.gaze = null; this.hud.gaze(null); this.ropes = this.course = null; this.settings.ropes = ROPES.map((q) => q.id); saveSettings(this.settings); }
  /** you've called a wave with the horn this run, and the kinds you've killed one of */ private blew = false; private felled = new Set<ZombieKind>(); /** one of them was a giant, with a blade */ private cutDown = false;
  /** seconds a close-up has waited for you to be done aiming */ private patient = 0;
  private taught(dt: number) {
    const h = this.horde, b = this.builder; if (!this.ropes || !h || !b) return; const about = new Set<Sight>(), up = this.standingUp();
    for (const z of h.bots) if (!z.alive && z.wound?.by === this.self) { this.felled.add(h.kindOf(z)); if (breedOf(z)?.giant && BLADES.has(z.wound.weapon)) this.cutDown = true; } for (const z of up) { about.add(h.kindOf(z)); if (h.climbing(z)) about.add("climber"); }
    // stopping the world in the middle of a shot would spoil it, but nobody aims for ever
    const busy = this.seated || this.gripped || this.down || this.drop > 0 || this.fly.busy || this.gadgets.going || this.player.airborne; this.patient = this.ads > 0.1 ? this.patient + dt : 0;
    const where = (k: ZombieKind) => { let best: Bot | null = null; for (const z of up) if (h.kindOf(z) === k && (!best || z.pos.distanceTo(this.player.pos) < best.pos.distanceTo(this.player.pos))) best = z; return best && best.pos.clone(); };
    this.course = { works: b.works, wave: h.wave, quiet: h.phase.at === "rest", kills: this.self.kills, seated: this.seated, hooks: this.gadgets.kind === "grapple", about, felled: this.felled, neck: this.neckNear(up), cut: this.cutDown, blown: this.blew, gun: this.outfit.guns[0].gun.name, hp: this.self.hp, mending: this.self.hp < 100 && b.works.mending(this.player.pos) > 0, shopped: this.shopped, kept: this.file >= 0, free: !busy && (this.ads <= 0.1 || this.patient > PATIENT), where };
    this.ropes.tick(dt, this.course); const look = this.ropes.now?.look; if (look && !this.gaze && !this.counter) this.behold(look);
  }
  /** The nearest giant's neck, and what's next on the way to it. */
  private neckNear(up: readonly Bot[]): Neck | null {
    const p = this.player, eye = p.eyePos(), big = up.filter((z) => breedOf(z)?.giant).sort((a, b) => a.pos.distanceToSquared(p.pos) - b.pos.distanceToSquared(p.pos))[0]; if (!big) return null; const breed = breedOf(big)!, at = placeOf(big, breed, breed.spots!.findIndex((s) => s.part === "nape"), new THREE.Vector3());
    const far = at.distanceTo(eye), behind = (at.x - eye.x) * -Math.sin(big.yaw) + (at.z - eye.z) * -Math.cos(big.yaw) > 0, roped = p.move.at === "hook" && this.gadgets.held?.on === big.id;
    return { at, step: behind ? (roped || far < 2.5 ? "cut" : "behind") : roped ? "roped" : far > 30 ? "far" : "front", grabs: !!breed.giant!.grab };
  }
  /** which damaged things have nothing between them and you. A few are looked at each frame, in turn */ private plainly = new Map<number, boolean>(); private turnOf = 0;
  /** Every zombie that's all the way out of the ground. */
  private standingUp() { const h = this.horde!; return h.bots.filter((z) => z.alive && h.risen(z)); }

  /** something is being shown close up, with the world stopped */ private gaze: { shot: Closeup; pins: { at: THREE.Vector3; say: string }[] } | null = null;
  /** What there is to look at: the place, where they come from, or the nearest few of a kind. */
  private subjects(look: Look): { s: Subject; z?: Bot }[] {
    const b = baseOf(this.world!.def.id)!, v = (a: readonly number[]) => new THREE.Vector3(...(a as [number, number, number])), mid = b.gates.reduce((m, g) => m.add(v(g)), new THREE.Vector3()).divideScalar(b.gates.length), core = v(b.core), out = Math.atan2(-(mid.x - core.x), -(mid.z - core.z));
    if (look === "camp") return [{ s: { at: core.setY(core.y + 5), tall: 34, yaw: out, down: 0.5 } }]; if (look === "gates") return [{ s: /* from behind them, so you see the way they walk too */ { at: mid.lerp(core, 0.12).setY(mid.y + 3), tall: 34, yaw: out, down: 0.42 } }];
    if (look === "neck") return this.standingUp().filter((z) => breedOf(z)?.giant).sort((a, c) => a.pos.distanceTo(this.player.pos) - c.pos.distanceTo(this.player.pos)).map((z) => ({ z, s: { at: z.rig.j.neck.clone(), tall: 1.3 * breedOf(z)!.scale, yaw: z.yaw + Math.PI, down: 0.12 } }));
    const h = this.horde!; return this.standingUp().filter((z) => (look === "climber" ? h.climbing(z) : h.kindOf(z) === look && !h.climbs.busy(z))).sort((a, c) => a.pos.distanceTo(this.player.pos) - c.pos.distanceTo(this.player.pos)).slice(0, 6).map((z) => {
      const breed = BREEDS[h.kindOf(z)], k = breed.scale, big = !!breed.giant; return { z, s: { at: big ? z.rig.j.pelvis.clone().setY(z.rig.j.pelvis.y + 0.15 * k) : look === "climber" ? z.rig.j.chest.clone() : z.rig.j.chest.clone().setY(z.rig.j.chest.y + 0.08), tall: big ? 2.3 * k : look === "climber" ? 4 : 1.35 * k, yaw: look === "climber" ? z.yaw + 2 : z.yaw, down: big ? -0.12 : look === "climber" ? 0.15 : 0.04 } };
    });
  }
  /** Stops the world and takes the camera up to something for the first time. */
  private behold(look: Look) {
    const hit = this.world!.collision, up = this.standingUp();
    for (const { s, z } of this.subjects(look)) {
      const shot = vantage(s, (from, to) => hit.clear(from, to) && /* a pile is what there is to see, so nobody in one is in the way */ (look === "climber" || !z || !up.some((o) => o !== z && segSeg(from, to, o.rig.j.pelvis, o.rig.j.head)[0] < 0.55 * BREEDS[this.horde!.kindOf(o)].scale))); if (!shot) continue;
      const pins = z && look !== "climber" ? this.pinsOn(z, shot.eye) : []; if (look === "neck" && !pins.length) continue;
      this.gaze = { shot: new Closeup(this.cam, shot, STILL_PLEASE.matches), pins }; this.audio.play("zoom", { bus: "ui", gain: 0.6, rate: 0.7 }); return;
    }
    this.ropes!.later();
  }
  /** What to shoot on one of them, as far as it can be seen from `eye`. */
  private pinsOn(z: Bot, eye: THREE.Vector3) {
    const breed = BREEDS[this.horde!.kindOf(z)], off = new THREE.Vector3().subVectors(eye, z.pos), front = -Math.sin(z.yaw) * off.x - Math.cos(z.yaw) * off.z > 0;
    if (breed.charge) return [...(front ? [{ at: chargeOf(z, breed, new THREE.Vector3()), say: "Blows up" }] : []), { at: z.head(new THREE.Vector3()), say: "Pays more" }];
    if (!breed.spots) return [{ at: z.head(new THREE.Vector3()), say: "Headshot" }];
    const at = spotsOf(z, breed), said = new Set<string>(); return breed.spots.flatMap((p, i) => { const say = PLACES[p.joint]!; if (p.part === "nape" ? front : !front || said.has(say)) return []; said.add(say); return [{ at: at[i]!.clone(), say }]; });
  }
  /** A frame of a close-up. Nothing in the world moves but the camera. */
  private gazeFrame(secs: number) {
    const g = this.gaze!, i = this.input, on = i.take("jump"), shot = i.take("fire"); if (on || shot) g.shot.leave(); const done = g.shot.tick(secs, this.cam);
    this.vm.root.visible = false; Object.assign(screen, { scope: 0, speed: 0, rush: 0 }); this.audio.clarity(0.35); this.audio.listen(this.cam.position, this.cam.getWorldDirection(new THREE.Vector3()));
    this.undead?.update(0, this.dead, kindOf); this.colossi?.update(0, this.dead, breedOf); this.crowd?.update(this.cam, this.player.pos, this.high);
    const q = this.ropes?.now, k = (a: Action) => `<kbd>${this.key(a)}</kbd>`; this.hud.gaze(q && this.course ? { name: q.name, lore: q.lore ?? "", say: q.say(k, this.course), on: `${k("jump")} to carry on`, there: g.shot.there, pins: g.shot.there ? g.pins : [], cam: this.cam } : null);
    if (done) { this.gaze = null; this.hud.gaze(null); this.ropes?.looked(); }
  }
  /** What you carry in a run of zombies, which only changes at an armory. */
  private kit: Pack | null = null;
  /** The armory you've got open, and what you've just paid for there and want put on. */
  private counter: { i: number; panel: ArmoryPanel; want: string | null } | null = null; private shopped = false;
  /** Goes up to the armory's counter. On your own the world waits while you choose; with others it doesn't. */
  private openArmory(i: number) {
    const works = this.builder?.works; if (!works || !this.kit || this.counter) return; const buy = (item: string) => { if (this.live) this.live.buy(i, item); else if (!works.buy(i, this.self.id, item)) return; if (item !== "grade" && this.counter) this.counter.want = item; this.audio.play("ui_click", { bus: "ui" }); if (!this.live) this.bookmark(); };
    const carry = (k: Pack) => { this.kit = k; this.audio.play("ui_click", { bus: "ui" }); this.refit(); this.bookmark(); };
    this.shopped = true; this.hud.root.classList.add("shopping"); this.counter = { i, want: null, panel: new ArmoryPanel(this.hud.root.parentElement!, {
      see: () => { const g = works.gear.get(this.self.id); return { kit: this.kit!, money: works.money, bought: g?.bought ?? new Set(), grade: g?.grade ?? 0, level: works.levels[i]! }; },
      carry: (k) => { if (this.kit && Object.entries(k).some(([a, v]) => this.kit![a as keyof Pack] !== v)) carry({ ...this.kit, ...k }); }, fit: (id) => { if (this.kit) carry(attach(this.kit, id)); }, buy, close: () => this.shutCounter(),
    }, keysFrom(this.settings.keys).melee) }; document.exitPointerLock(); this.runMusic();
  }
  /** Leaves the counter. @param back takes the mouse again, to play on */
  private shutCounter(back = true) { const c = this.counter; if (!c) return; this.counter = null; c.panel.drop(); this.hud.root.classList.remove("shopping"); if (back) { void this.input.lock(); this.runMusic(); } }
  /** A run's music: the armory's at its counter, and the darker pool once the waves come as fast as they get. */
  private runMusic() { if (!this.builder) return; const wave = this.horde?.wave ?? this.live?.run?.wave ?? 0, id: MusicId = this.counter ? "armory" : wave >= DIRECTOR.quick ? "zombiesLate" : "zombies"; if (this.audio.musicOn !== id) this.audio.playMusic(id); }
  private playedMars = false;
  /** The shuffle asks here when it needs a new track, using the score at that moment. */
  private readonly libraryBonus = () => {
    if (this.playedMars || Math.random() >= libraryMarsChance(this.you, this.them, this.rules, this.clock)) return;
    this.playedMars = true;
    return LIBRARY_MARS;
  };
  private matchMusic() {
    const map = this.world!.def;
    const level = this.live ? this.live.rules?.skill : this.warm ? undefined : this.level;
    const { goal, limit } = this.rules;
    const bonus = map.id === "readingroom" && !this.timeless && (goal > 0 || limit > 0) ? this.libraryBonus : undefined;
    this.audio.playMusic(map.sound.music, playsDramaticMusic(map.id, level), bonus);
  }
  /** Keeps the counter up to date, and closes it if you can't be at it any more. */
  private tendCounter() {
    const c = this.counter, works = this.builder?.works; if (!c) return; if (!works || !this.kit || !this.self.alive || this.down || this.phase !== "playing" || !works.levels[c.i] || works.plots[c.i]!.at.distanceTo(this.player.pos) > 6) { this.shutCounter(this.phase === "playing"); return; }
    if (c.want && works.gear.get(this.self.id)?.bought.has(c.want)) { const now = using(this.kit, c.want); c.want = null; if (now !== this.kit) { this.kit = now; this.refit(); this.bookmark(); } } c.panel.update();
  }
  /** Your part in what gets built in a run. */
  private building(works: Works): Builder {
    const b = new Builder(works, {
      player: this.player, self: this.self, input: this.input, audio: this.audio, fx: this.fx, world: this.world!.collision, root: this.hud.root, live: this.live, key: (a) => this.key(a), say: (t) => this.hud.runText(t), aim: () => this.aimDir(), aiming: () => this.ads > 0.1, bounds: () => this.world!.bounds, sens: () => this.settings.sens, zombies: () => this.dead, who: (id) => this.squad.bots.find((q) => q.id === id), jolt: (k) => (this.shake += k),
      refill: () => { this.fill(); this.gadgets.refill(); }, armory: (i) => this.openArmory(i), hurt: () => this.self.hp < 100 && !this.down && this.now - this.self.hitAt > HEAL.after,
      shoot: (o, mz, d, r) => {
        this.shotAt = this.now; this.bullets.fire({ origin: o, muzzle: mz, dir: d, speed: r.velocity, drop: r.drop, power: r.power, from: this.self, gun: r, slack: 0, tags: { ...noTags(), scoped: true }, color: 0xffc877, light: true }); this.live?.shot(o, d, r, 1); this.score.shot(r.name);
        this.shake += 0.09; this.fovKick = Math.max(this.fovKick, 0.35); screen.flash = Math.max(screen.flash, 0.05); this.fx.muzzle(mz, d, 0.5); this.audio.play(r.sound.shot, { rate: r.sound.pitch, vary: 0.02, ring: this.roomOf(r), crack: CRACK, over: "you" }); this.squad.heard(this.self, o, d, r.loud ?? 60, r.cycle);
      },
    }); this.scene.add(b.site.group); return b;
  }
  private boomed(at: THREE.Vector3, by: Bot | undefined) { by?.rig.setVisible(false); this.onBlast("frag", at, 0, "foe"); }
  private fused(z: Bot) { this.undead?.arm(z); if (z.pos.distanceTo(this.ear) < 40) this.audio.play("pin", { at: z.pos, gain: 2.2 }); }
  /** A titan is heard coming, from anywhere. */
  private rises(z: Bot, kind: ZombieKind) { if (BREEDS[kind].giant) this.audio.play("dead_roar", { at: z.pos, gain: kind === "behemoth" ? 9 : 5, vary: 0.05 }); else if (z.pos.distanceTo(this.ear) < 80) this.fx.puff(z.pos, 0x7a6248, 5, 1.2, 0.8); }
  private clawed(z: Bot) { z.recoil = 1; this.audio.play("dead_grunt", { at: z.pos, gain: 1.6, rate: kindOf(z) === "titan" ? 0.8 : 1, vary: 0.08 }); }
  /** seconds until the next moan */ private moanIn = 3;
  /** One of the nearest moans every so often, the closer they are the more often. */
  private moan(dt: number) {
    if ((this.moanIn -= dt) > 0) return; let best: Bot | null = null, bd = 45; for (const z of this.dead) { if (!z.alive) continue; const d = z.pos.distanceTo(this.ear) * (0.6 + 0.8 * Math.random()); if (d < bd) { bd = d; best = z; } }
    this.moanIn = 1 + bd / 14 + Math.random() * 1.5; if (best) this.audio.play("dead_moan", { at: best.pos, gain: 1.8, rate: kindOf(best) === "titan" ? 0.8 : 1, vary: 0.1 });
  }
  /** They've started piling up: you're told where, and hear them at it. */
  private heaped(ward: number, at: THREE.Vector3) { const w = this.horde?.wards.list[ward] ?? this.wards?.list[ward]; this.hud.runText(w ? `They're climbing over the ${w.plan.name.toLowerCase()}` : "They're climbing the wall"); this.audio.play("dead_moan", { at, gain: 3, rate: 1.15 }); }
  /** A wave is dealt with. */
  private won() { const n = this.horde?.wave ?? this.live?.run?.wave ?? 0; this.hud.cleared(n, this.asking ? ". Opening the way in for your friends" : n === ARMORY_AFTER && !this.armed ? ". You can build an armory now" : ""); this.audio.play("levelup", { bus: "ui", gain: 0.8 }); }
  /** when the bell was last rung for a breach, and when a gap was last heard */ private pealed = -99; private shoved = 0;
  /** They're in: you're told how, the bell goes, and you hear them where they got in. */
  private breached(how: string, at: THREE.Vector3) {
    this.hud.breached(how); if (this.now - this.pealed > QUIET) { this.pealed = this.now; for (let i = 0; i < PEAL.strokes; i++) this.audio.play(PEAL.cue, { bus: "ui", gain: PEAL.gain * (i % 2 ? 0.8 : 1), delay: i * PEAL.apart, vary: 0.004 }); }
    for (const { cue, ...how } of CROWD) this.audio.play(cue, { at, ...how, vary: 0.06 }); this.shoved = this.now + 2;
  }
  private alarm = new Alarm();
  /** Who has got in, and which way to look for the ones you can't see. */
  private lookout(dt: number) {
    const wards = this.horde?.wards ?? this.wards, base = baseOf(this.world!.def.id); if (!wards || !base) return;
    this.alarm.update(dt, this.dead, wards, base.core, this.player.pos, (z) => !!breedOf(z)?.giant, (w) => this.breached(`Through the ${w.plan.name.toLowerCase()}${w.full ? "" : ". Nothing is blocking it"}`, w.at));
    if (this.now > this.shoved) for (const [w, age] of this.alarm.open) if (age < 0.15) { this.shoved = this.now + PRESS; this.audio.play("dead_grunt", { at: w.at, gain: 2.6, vary: 0.12 }); break; }
  }
  private waved(n: number) { this.alarm.reset(); this.shoved = 0; this.pealed = -99; this.hud.runText(`Wave ${n}`); this.audio.play("finale", { bus: "ui" }); }
  private fx!: Fx; private vent!: Vent; private tethers!: Tethers; private punch!: Punch; private thump = new Thump(); private bite = new Bite(); /** when you last fired */ private shotAt = -9; private mess!: Mess; private powder!: Powder; private bullets!: Bullets; private tracker = new Tracker(); private gadgets!: Gadgets; private nav!: Nav; private rigs: Rig[] = []; private shade: Shade | null = null; private shades!: Shades; private soldier: Awaited<ReturnType<typeof loadSoldier>> | null = null;
  private slot: 0 | 1 | 2 = 0; private ammo: [number, number, number] = [0, 0, 1]; /** what to go back to after a quick cut */ private back: 0 | 1 | null = null; /** what the knife key goes back to */ private lastGun: 0 | 1 = 0; private cuts = 0; private cookKey: "nade" | "smoke" = "nade"; private deaf = 0; private act: GunAct = { kind: "idle" }; private cool = 0; private pendingBolt = 0; /** the insides of a musket, for each slot that might hold one */ private locks = [0, 1, 2].map(() => new Flintlock());
  /** how much Extra speed effects are on just now, eased */ private haste = 0; /** until when they're shown off, while you set them */ private showing = 0;
  /** Shows the Speed effects at their fullest for a moment, wherever you are in the menus. */
  showSpeed() { this.showing = performance.now() + 1200; }
  private get shown() { return this.settings.speedFx && performance.now() < this.showing; }
  /** the picture a paused game had before they were shown off on it */ private unshown: { fov: number; speed: number; rush: number } | null = null;
  /** Speed effects at their fullest, over a camera that sees `fov` without them. */
  private flaunt(dt: number, fov: number) {
    this.cam.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(fov / 2)) * (1 + widen(1, STILL_PLEASE.matches ? 0 : 1, 0, this.mix.view)))); this.cam.updateProjectionMatrix(); this.lines(dt, 1); screen.speed = this.mix.blur;
  }
  /** A paused game keeps its last picture, so it's put back once they've been shown. */
  private pausedFrame(dt: number) {
    if (this.shown) { this.unshown ??= { fov: this.cam.fov, speed: screen.speed, rush: screen.rush }; this.flaunt(dt, this.unshown.fov); }
    else if (this.unshown) { const { fov, speed, rush } = this.unshown; this.cam.fov = fov; this.cam.updateProjectionMatrix(); Object.assign(screen, { speed, rush }); this.unshown = null; }
  }
  private get mix() { return this.settings.speedFx ? this.settings.speedMix : AS_MADE; }
  private ads = 0; private adsHeld = false; private fullAt = -9; /** by slot: which end of its zoom each gun was left on */ private zooms = [0, 0, 0]; /** by slot: the side sight is the one you want */ private sides = [false, false, false]; /** by slot: both barrels at once, on the guns that have two */ private volleys = [false, false, false]; /** 0 with the main sight in line, 1 with the side one */ private cant = 0; private recoil = new Recoil(); /** 1 at the top of the drop into a match, 0 once you're down */ private drop = 0; private shake = 0; private fovKick = 0; private trigger = 0; /** shots left in the burst under way */ private burst = 0;
  /** When the last kill's ding or kill sound plays, on `performance.now()`'s clock. A level-up waits for it. */ felt = 0; private steps = 0; private guided = false; private thawed = ""; private wait = new Respawn(); private killer: Actor | null = null; private nemesis: Actor | null = null; private look = { x: 0, y: 0 }; private menuT = 0; private marks = new Map<Bot, number>(); private markTick = 0; /** plays your death again as whoever killed you saw it */ private killcam!: Killcam; /** when on the tape you went down, until the killcam has been asked for */ private diedAt: number | null = null; private fallRoll = 0; /** how far the camera has gone from your fall to whoever killed you, 0 to 1 */ private onKiller = 0; /** how far it has zoomed in on them, which it only does while nothing is in the way */ private closeIn = 0; private hookLoop = 0; private frames: number[] = [];

  constructor(canvas: HTMLCanvasElement, public settings: Settings) {
    this.outfit = outfit(settings); this.pipe = new Pipeline(canvas, settings.graphics); this.growth = new Growth(this.scene, this.cam, this.pipe, () => (this.live ? this.live.map !== this.world?.def.id || !!this.live.run?.rest : !this.horde || this.horde.calm)); this.killcam = new Killcam(this.pipe, this.scene); this.input = new Input(canvas, keysFrom(settings.keys)); this.reel = new Reel(this.audio, settings, () => this.rigs); this.reel.onSay = (t) => this.hud.runText(t);
    this.scene.add(this.vm.root); this.retune();
    this.input.raw = !settings.systemMouse; this.input.wheelMode = settings.wheel; this.input.onLock = (l) => { if (!l) this.endTour(); if (!l && this.counter) return; if (!l && this.phase === "playing") { this.setPhase("paused"); this.live?.leaveField(); if (this.live) this.self.alive = false; } };
  }
  /** Whether anybody you can shoot here counts toward your level. Real people always do. */
  /** What a kill or assist on this one is worth toward your level, times its points. Real players always count once. */
  /** The tutorial lessons to play back to back when you next start, picked in the menu. While they're set the game is the tutorial, whatever mode you'd picked before. */
  run: readonly Lesson[] | null = null;
  /** The mode being played: yours, or the tutorial while a run is on. */
  get mode(): Mode { return this.run ? "tutorial" : this.settings.mode; }
  /** How good the bots are in it. */
  private get level() { return levelOf({ ...this.settings, mode: this.mode }); }
  /** The level the bots in this match were trained to. */
  private trained: Difficulty = "normal";
  /** Bots that learn the level you picked on the pause menu, so they play at the level the XP pays for. */
  train() {
    const level = this.level;
    if (!(this.squad instanceof Squad) || this.warm || level === this.trained) return;
    this.trained = level;
    if (!this.sandbox) this.squad.train(seasoned(DIFFICULTY[level], levelFor(this.xp())));
    this.matchMusic();
  }
  private xpRate(real: boolean) { return real ? 1 : xpRateAt(this.level, levelFor(this.xp())); }
  /** The awards, then the chain's bonus and the level's, so the XP shown adds up to what the bar gains. */
  private xpLines(awards: Award[], chain: number, earned: number, rate: number): Award[] {
    const lines = chain ? [...awards, { text: "Chain bonus", points: chain }] : [...awards], extra = earned - lines.reduce((n, a) => n + a.points, 0);
    return extra > 0 ? [...lines, { text: `${DIFFICULTY[this.level].name} ×${+rate.toFixed(2)}`, points: extra }] : lines;
  }
  private setPhase(p: Phase, r?: Result) { if (p === "menu" || p === "over") this.killcam.stop(); if (p === "menu" || p === "over") this.land(); if (p === "menu") this.reel.leave(); else if (p !== "playing" && !this.coda) this.reel.rest(p === "over" || !!this.live); this.phase = p; /* what you had in a run stays in it */ if (p === "over") { this.shutCounter(false); this.kit = null; } if (p === "menu" && this.pipe.computer !== this.computer) this.retune(); if (p !== "playing") { this.offer(false); /* a key you were holding is let go of by the pause, which isn't asking for a wall */ if (this.gadgets?.mark?.to === "wall") this.gadgets.mark = null; } this.hud.root.classList.toggle("on", p === "playing"); this.onPhase(p, r); }
  /** What you carry in this life. Everything about play reads this, and `loadout`, `base` and `primary` are for the menus, which show what's saved. */
  private outfit: Outfit;
  /** What you'd come back with if you spawned now. */
  get next() { return compare(this.outfit, outfit(this.kitted, this.live?.rules)); }
  /** Your settings, or, where the tutorial lends you a gun, them with that gun picked: as it comes, with a pistol and a frag. */
  private get kitted(): Setup { return lend(this.own, this.tutorial?.gun ?? null); }
  /** Your settings, with what you took into the run in them if you're in one. */
  private get own(): Settings { return this.kit ? carrying(this.settings, this.kit) : this.settings; }
  /** You're in a run, with a set you can only change at an armory. */
  get fixed() { return !!this.kit; }
  get pack() { return this.kit; }
  /** An armory is up in the run you're in. */
  get armed() { const w = this.builder?.works; return !!w && w.plots.some((q, i) => q.kind === "armory" && w.levels[i]! > 0); }
  get loadout(): Loadout { return picked(this.own); }
  /** The gun in your second slot. */
  get second() { return this.own.second; }
  get base(): Rifle { return rifleOf(this.loadout); }
  private get knife() { return this.outfit.knife; }
  /** The bottle in your hand if that's what you carry: whole until it kills. */
  private bottle = new Bottle();
  /** Whether there's something in the gun to fire, or in the hand to swing. */
  private get chambered() { return this.slot === 2 ? this.bottle.whole : this.ammo[this.slot]! > 0; }
  get primary(): Rifle { return this.built(this.loadout); }
  built(l: Loadout) { return built(this.own, l); }
  /** What's in your hands, looking through whichever sight is up. */
  get rifle(): Rifle { return sighted(this.gun, this.cant > 0.5); }
  private get gun(): Rifle { return this.slot === 2 ? inHand(this.knife) : this.outfit.guns[this.slot].gun; }
  /** Puts the model of the current weapon in your hands, painted and with its parts on. Between matches that's whatever is saved. */
  hold() { if (!this.kept && this.phase !== "playing" && this.phase !== "paused") this.outfit = outfit(this.kitted, this.live?.rules); const o = this.outfit; this.bottle.fresh(); this.vm.wear(characterOf(o.tool).cloth); this.reel.tape.wear(o.tool); this.burst = 0; /* a burst belongs to the gun that started it */ if (this.slot === 2) { this.vm.wield(this.knife); this.reel.tape.carry({ knife: this.knife.id }); } else { const c = o.guns[this.slot]; void this.vm.equip(c.gun, c.paint, c.parts); this.reel.tape.carry(c); } this.self.held = this.held; this.live?.hold(this.held); this.live?.wear(o.tool); const shade = this.shade; if (shade) void heldModel(this.held).then((m) => shade.take(m)); }
  /** Brings up another slot, looking through whichever sight that gun was left on. */
  private bring(slot: 0 | 1 | 2) { this.slot = slot; this.ads = this.pendingBolt = this.recoil.string = 0; this.cant = this.sides[slot] && this.gun.side ? 1 : 0; this.hold(); if (this.kept) this.range!.clear(); }
  /** What's in your hands, as the others see it. */
  private get held(): Held { if (this.slot === 2) return { id: this.knife.id, parts: {}, paint: 0 }; const c = this.outfit.guns[this.slot]; return { id: c.gun.id, parts: c.parts, paint: c.paint }; }
  private get primed(): Held { return { id: this.base.id, parts: this.loadout.parts, paint: this.paint() }; }
  paint(r = this.base) { return this.settings.paints[r.id] ?? r.paint; }

  private cast: { rig: Rig; tool: Settings["tool"]; lit: "actor" | "studio"; armed: string; since: number; came: number } | null = null; private castYaw = 0; private meeting: Settings["tool"] = "none";
  private grand: Entrance | null = null; /** set by people who asked their computer for less movement */ private calm = matchMedia("(prefers-reduced-motion: reduce)"); private get entrance() { if (!this.grand) { this.grand = new Entrance(this.fx); this.scene.add(this.grand.group); } return this.grand; }
  /** Has a character under the light on their own screen. `again` has them turn up once more if they're already there. */
  meet(tool: Settings["tool"], again = false) { this.meeting = tool; if (again && this.cast?.tool === tool && this.menuT - this.cast.came > 1.2) this.cast.came = this.menuT; if (this.bench !== "who") { this.study("who"); this.castYaw = 0; } }
  /** Puts a character in front of the lens with your gun: in the map's own light on the front page, under the lamp on their own. */
  private stand(tool: Settings["tool"], lit: "actor" | "studio") {
    if (!this.soldier) return; const home = lit === "actor"; if (this.cast && (this.cast.tool !== tool || this.cast.lit !== lit)) this.dismiss();
    if (!this.cast) { const who = characterOf(tool), rig = new Rig(this.soldier); dressActor(rig.root, who.cloth, who.visor, lit, who.vest, tool); this.scene.add(rig.root, rig.gun); this.cast = { rig, tool, lit, armed: "", since: -9, came: this.menuT }; if (!home) this.shades.group.visible = this.fx.group.visible = this.entrance.group.visible = true; }
    const c = this.cast, held = this.primed, key = JSON.stringify(held); if (c.armed !== key) { c.since = c.armed ? this.menuT : -9; c.armed = key; void heldModel(held, lit).then((m) => { if (c.armed === key) c.rig.take(m); }); }
    const { cam, menuT: t } = this, f = this.aimDir(), up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion), side = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion), pos = cam.position.clone();
    // on the front page the frame cuts them off at the thigh, so nobody sees there's no floor
    if (home) { const d = 1.95, half = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * d; pos.addScaledVector(f, d).addScaledVector(side, 0.27 * half * cam.aspect).addScaledVector(up, 0.54 * half); pos.y -= 1.7; } else pos.addScaledVector(f, 3.05).add(new THREE.Vector3(0, -1.08, 0));
    const raise = 1 - Math.exp(-6 * (t - c.since)), turn = home ? 0.16 + Math.sin(t * 0.23) * 0.05 : 0.35 + this.castYaw;
    const s = home || this.calm.matches ? 9 : t - c.came, a = arrival(tool, s), mark = pos.clone(); pos.addScaledVector(side, a.across).y += a.up;
    c.rig.pose({ pos, yaw: Math.atan2(-f.x, -f.z) + Math.PI + turn + a.turn, pitch: (home ? -0.32 : -0.5) - 0.3 * (1 - raise) + Math.sin(t * 0.9) * 0.02, vel: new THREE.Vector3(), dt: Infinity, aim: 0.55 * raise, recoil: 0, air: 0, flinch: 0, ...a.pose, crouch: 0.05 + Math.sin(t * 1.5) * 0.012 + (a.pose.crouch ?? 0), ...(a.pose.reach ? { rope: this.entrance.hook(mark) } : {}) });
    if (home) return; if (tool !== "blink") { c.rig.setVisible(a.shown); this.entrance.show(tool, s, c.rig, mark, side, f.clone().setY(0).normalize().negate()); }
    // Skip turns up on their own screen the way they turn up anywhere
    else this.shades.show(c.rig, { s: FADE - 0.12 + t - c.came, from: pos.clone().setY(-500), to: pos, cut: null }, pos.y);
  }
  private dismiss() { if (!this.cast) return; this.shades.show(this.cast.rig, null); this.grand?.off(); this.scene.remove(this.cast.rig.root, this.cast.rig.gun); this.cast = null; }
  turnCast(by: number) { this.castYaw += by; }

  /** What the loadout screen is looking at, or null when it's closed. */
  bench: Bench | null = null; onBench: () => void = () => {}; private wall: THREE.Mesh | null = null; private hidden: THREE.Object3D[] = []; /** the lamps in what's hidden, where they belong and how strong they were */ private lamps: [lamp: THREE.Light, home: THREE.Object3D, strength: number][] = [];
  /** Clears the set and puts one loadout under the light. Closing it brings the map back. */
  study(at: Bench | null, l = this.loadout) { this.audio.leave(at !== null);
    if (at !== "recoil") this.kept?.(); if (at !== "who" || !this.bench) this.dismiss();
    if (at && !this.bench) { this.wall ??= studioWall(); this.hidden = this.scene.children.filter((o) => o.visible && o !== this.vm.root && !(o instanceof THREE.Light)); this.hidden.forEach((o) => (o.visible = false)); /* with another number of lamps every shader would have to be built again, so they stay, turned off */ for (const o of this.hidden) o.traverse((l) => { if (l instanceof THREE.Light) this.lamps.push([l, l.parent!, l.intensity]); }); for (const [l] of this.lamps) { l.intensity = 0; this.scene.add(l); } this.scene.add(this.wall); }
    if (!at && this.bench) { this.hidden.forEach((o) => (o.visible = true)); this.hidden = []; this.wall!.removeFromParent(); for (const [l, home, strength] of this.lamps) { l.intensity = strength; home.add(l); } this.lamps = []; }
    if (this.wall) this.wall.visible = at !== "recoil"; const lamp = !!at && at !== "recoil", { look, sky } = this.world!.def; shared.uStudio.value = +lamp; this.pipe.setLook(lamp ? STUDIO : look, sky.sunColor); this.bench = at; void this.vm.prop(at === "knife" ? l.knife : at === "nade" ? l.nade : null); const r = rifleOf(l);
    if (at) void this.vm.equip(r, this.paint(r), l.parts); else this.hold(); if (at === "recoil") this.enterRange(l.rifle === this.settings.second ? 1 : 0);
  }

  /** Told what the game is busy with once it has stopped waiting on downloads, so the boot screen can say so. */
  onStage: (text: string, part?: Part, share?: number) => void = () => {};
  /** what a match can show and the menu can't, still being got ready */ private owed: Promise<void> | null = null; private halt = () => {};
  /** Whether a map is in with everything a match on it can show, so nothing has to be built while you play. */
  has(id: string) { return this.world?.def.id === id && !this.owed; }
  /** `after` runs once the map's own files are in, and before the guns for everyone else start downloading, which nothing waits for. With `menu` it's done as soon as the menu can be shown, and the rest comes in behind it: loading the same map again waits for that. */
  load(id: string, after = () => {}, menu = false) { const p = this.queue.then(() => this.change(id, after, menu)); this.queue = p.catch(() => {}); return p; }
  /** One map comes in at a time. Another one asked for meanwhile waits, or the two would end up mixed. */ private queue: Promise<void> = Promise.resolve();
  private async change(id: string, after: () => void, menu: boolean) {
    if (this.world?.def.id === id) { await this.owed; return; }
    this.halt(); await this.owed; await this.pipe.hold(() => this.bringIn(id, after, menu));
  }
  private async bringIn(id: string, after: () => void, menu: boolean) {
    this.growth.drop();     const def = await loadMap(id); this.kept?.(); this.wrap(); this.land();
    if (this.world) { this.scene.remove(this.world.group); this.endRun(); for (const r of [...this.rigs, ...this.zrigs]) { this.scene.remove(r.root, r.gun, r.palm); unload(r.root); } if (this.crowd) { this.scene.remove(this.crowd.group); unload(this.crowd.group); this.crowd = null; } this.zrigs = []; this.looks.clear(); for (const { group } of [this.fx, this.mess, this.gadgets, this.shades]) { this.scene.remove(group); unload(group); } this.scene.remove(this.tracker.group); this.rigs = []; }
    /* your gun and the gear its parts come from are only fitted once the world is in, but they download now, beside it (their loaders cache the result) */ void this.vm.ready(this.base, this.paint()); void loadGear();
    const [w, s] = await Promise.all([loadWorld(def, this.scene, this.pipe, this.onStage), this.soldier ?? loadSoldier(), (this.vm.gun ? Promise.resolve() : this.vm.init()).then(() => this.vm.equip(this.base, this.paint(), this.loadout.parts))]);
    this.world = w; this.tuner?.fresh(); this.audio.sees = (a, b) => w.collision.clear(a, b); this.soldier = s; this.player = new Player(w.collision); this.fx = new Fx(w.collision); this.vent = new Vent(this.fx); this.tethers = new Tethers(this.fx); this.punch = new Punch(this.fx); if (this.grand) { this.grand.group.removeFromParent(); unload(this.grand.group); this.grand = null; } this.mess = new Mess(w.collision, this.fx); this.scene.add(this.fx.group, this.mess.group, this.tethers.group, this.tracker.group); this.tracker.clear(); this.powder = new Powder(w.collision, this.pipe.smoke.slice(MAX_SMOKE), this.pipe.thick, MAX_SMOKE);
    this.shade ??= new Shade(s, characterOf("blink").visor); this.shades = new Shades(s, characterOf("blink").visor, w.collision); this.gadgets = new Gadgets(w.collision, this.pipe, this.fx, this.settings.tool, this.shade); this.scene.add(this.gadgets.group, this.shades.group);
    this.fitOut(w);
    this.fx.onTink = (p) => this.audio.play("brass", { at: p, gain: 1.2, vary: 0.1 });
    for (let i = 0; i < 16; i++) { const r = new Rig(s); this.rigs.push(r); this.suit(r, "plain"); r.setVisible(false); this.scene.add(r.root, r.gun, r.palm); }
    this.self = new Self(this.player, (h) => this.onHurt(h));
    await texturesReady(); after();
    /* ten megabytes the menu can do without, so they don't share the line with the map */ const guns = this.stock();
    let on = true; const still = () => on; this.halt = () => { on = false; };
    if (!menu) return this.others(w, s, guns, still);
    /* the menu has people in it */ const r = this.rigs[0]!; r.setVisible(true); await this.prepare(null, still); r.setVisible(false); const owed = this.others(w, s, guns, still).catch((e) => console.error(e)).finally(() => { if (this.owed === owed) this.owed = null; }); this.owed = owed;
    void owed.then(() => this.screens(s, () => on && this.phase === "menu" && !this.show)).catch((e) => console.error(e));
  }
  /** Everything on a map that rings, breaks, swings, floats or melts. */
  private fitOut(w: World) {
    this.fx.seen = w.seen; this.fx.water = w.water; this.waders = new Waders(w.water, (who, at, hard, fell) => this.wade(who, at, hard, fell));
    this.tolled = []; this.bells = new Bells(w.belfry.list, (b, i, loud) => { this.peal(b, i, loud); if (loud > SHAKES) this.tolled.push(i); }, ([cue, gain, rate = 1], at, run) => { /* what runs along a wire can come to you from a long way off */ if (run || at.distanceTo(this.ear) < 45) this.audio.play(cue, { at, gain, rate, vary: run ? 0.02 : 0.08, ...run }); }); this.panes = new Panes(w.glazing.list, w.collision, this.fx, (cue, at, gain) => { if (cue === "pane_break" || at.distanceTo(this.ear) < 30) this.audio.play(cue, { at, gain: cue === "pane_break" ? 1.6 * gain : gain, vary: 0.05 }); }); this.loose = new LooseThings(w.looseDrawn.list, w.collision, this.fx, ([cue, gain, rate = 1], at) => { if (at.distanceTo(this.ear) < 45) this.audio.play(cue, { at, gain, rate, vary: 0.12 }); }, (p) => this.fixtures.where(p), w.looseDrawn.books?.shelf, (at, reach, hard) => this.stirs.blast(at, reach, hard)); this.fx.loose = (p) => this.bells.on(p) || this.panes.on(p) || this.loose.on(p);
    this.fixtures = new Fixtures(w.fittings.board, this.fx, (cue, at, gain, dull) => { const d = at.distanceTo(this.ear); if (dull !== undefined) this.audio.play(cue, { at, gain: gain * carries(d, 0.06), vary: 0, muffle: Math.min(0.9, dull + d / 600) }); else if (d < 40) this.audio.play(cue, { at, gain, vary: 0.06 }); }, (i, hard) => this.bells.dong(i, hard)); this.fixtures.eye = this.cam.position; this.bells.stowed = (i) => this.fixtures.stowed(this.hangs(i));
    this.cracks = new Cracks(w.cracksDrawn.sheets, this.fx, (at, loud) => { if (at.distanceTo(this.ear) < 45) this.audio.play("ice_crack", { at, gain: 1.3 * loud, vary: 0.1 }); });
  }
  /** Builds what only the loadout and character screens show, behind the menu. A match doesn't wait for it, and it stops when one starts, or a highlight. */
  private async screens(s: Awaited<ReturnType<typeof loadSoldier>>, still: () => boolean) {
    const gun = await heldModel(this.primed, "studio"); if (!still()) return; void this.entrance; const crowd = CHARACTERS.map((c) => { const r = new Rig(s); dressActor(r.root, c.cloth, c.visor, "studio", c.vest, c.tool); return r.root; });
    const parts = await this.pipe.build(this.scene, this.cam, [gun.root, ...crowd, ...(this.wall ? [] : [(this.wall = studioWall())])], undefined, still); if (still()) await this.pipe.hang(parts, undefined, still); crowd.forEach((o) => unload(o));
  }
  /** Gets the shaders and the pictures for the scene and `more` onto the card, or only for what the menu shows. */
  private async prepare(more: THREE.Object3D[] | null, still: () => boolean) {
    const paint = (k: number) => this.onStage(`Hanging the paintwork, ${Math.floor(k * 100)}%`, "paint", k);
    const parts = await this.pipe.build(this.scene, this.cam, more, (k) => this.onStage(`Getting the light right, ${Math.floor(k * 100)}%`, "light", k), still);
    await this.pipe.hang(parts, (k) => paint(k / 2), still); await this.pipe.warm(this.scene, this.cam, more, (k) => paint(0.5 + k / 2), still);
  }
  /** Gets ready everything a match can show that isn't there yet. */
  private async others(w: World, s: Awaited<ReturnType<typeof loadSoldier>>, guns: Promise<THREE.Object3D[]>, still: () => boolean) {
    this.onStage("Handing out the guns", "map", 1); this.nav = await w.nav;
    // what a fight throws and carries isn't in the scene yet, but nothing should have to be built or sent to the card in the middle of one. On a slow line it goes on without everybody's guns
    const gear = await Promise.all((["viewmodel", "prop", "actor"] as const).map((k) => loadGear(k))), arms = await Promise.race([guns, new Promise<null>((r) => setTimeout(r, SLOW, null))]);
    const more = [...gear.flatMap((g) => [...KNIVES.map((k) => g.take(k.id)), ...(Object.keys(PACKS) as (keyof typeof PACKS)[]).map((k) => g.nade(k))]), ...(arms ?? [])]; for (const c of this.outfit.guns) if (c.gun.model !== this.base.model) more.push((await this.vm.ready(c.gun, c.paint, c.parts)).root);
    const crowd = CHARACTERS.map((c) => { const r = new Rig(s); dressActor(r.root, c.cloth, c.visor, "actor", c.vest, c.tool); return r.root; }); more.push(...crowd); this.shade!.take(await heldModel(this.held));
    if (still()) await this.prepare(more, still);
    crowd.forEach((o) => unload(o)); if (!arms && still()) void guns.then((g) => { if (this.world === w) void this.pipe.build(this.scene, this.cam, g).then((p) => this.pipe.hang(p)); });
  }
  /** Every gun as somebody else carries it. */
  private async stock() { return (await Promise.all(GUNS.map((r) => heldModel({ id: r.id, parts: {}, paint: r.paint })))).map((m) => m.root); }
  /** Dresses one of the bodies on the field: in its side's colours, and in the shape of whoever it is. */
  private suit(r: Rig, kit: Kit) { const { cloth, glow } = SIDES[this.rigs.indexOf(r) < 9 ? 1 : 0]; dressActor(r.root, cloth, glow, "actor", undefined, kit); this.reel.tape.suit(r, kit); }
  /** Puts what a body carries into its hands, once the model is here. */
  private async arm(b: Bot) { const h = b.held, m = await heldModel(h); if (b.held === h && this.squad.bots.includes(b)) { b.rig.take(m); this.reel.tape.arm(b.rig, h); } }
  private bells!: Bells; private panes!: Panes; private stirs = new Stirs((p) => onCloth(this.world!.collision, p)); private fixtures!: Fixtures; private loose!: LooseThings; private cracks!: Cracks; /** when the ice last creaked under you */ private creaked = -9;
  /** Something goes through a pane. In a live game the glass goes when whoever did it says so, bots by way of the server, so it's whole or broken for everybody. The cans behind it are only for show, and each screen shakes its own. */
  /** Everybody moves the cloth and the plants they run past. */
  private stir(dt: number) { this.stirs.update(dt); const { self, stirs, waders } = this; stirs.follow(self.id, self.pos, self.vel, self.alive); for (const b of this.squad.bots) { stirs.follow(b.id, b.pos, b.vel, b.alive); waders.follow(b.id, b.pos, b.vel, b.alive); } waders.follow(self.id, self.pos, self.vel, self.alive); }
  private waders!: Waders;
  /** Somebody splashed. It carries as far as their steps do. */
  private wade(who: number, at: THREE.Vector3, hard: number, fell: boolean) { const own = who === this.self.id, far = at.distanceTo(this.ear); /* you'd run past your own before you saw it, so it's thrown up a step ahead */ if (own && !fell) { const { x, z } = this.self.vel, k = 1 / Math.max(1, Math.hypot(x, z)), to = at.clone().add(new THREE.Vector3(x * k, 0, z * k)); if (this.world!.water.level(to.x, to.z, at.y - 0.01, at.y + 0.01) !== null) at = to; } if (far < 60) this.fx.splash(at, hard, 0.85); if (own || far < (fell ? 25 : 17)) this.audio.play(fell ? "plunge" : "wade", { at: own ? undefined : at, gain: fell ? Math.min(1, 0.3 + 0.6 * hard) : 0.35 + 1.2 * hard, vary: 0.08 }); }
  private glass(i: number, point: THREE.Vector3, push: THREE.Vector3, mine: boolean) { const live = this.live, b = this.panes.state[i]!.broken; /* the round that broke it, a moment after the news of it */ if (live && !mine && b && b.age < 0.5 && b.p.distanceTo(point) < 0.05) return; if (!live || b) this.panes.strike(i, point, push); else if (mine) this.panes.strike(i, ...live.pane(i, point, push)); }
  /** A bell rings. It has to be heard from one end of the map to the other, so it loses hardly anything on the way, but it does get duller. */
  private peal(b: Bell, i: number, loud: number) {
    const eye = this.cam.position, at = this.bells.face(i, eye), d = at.distanceTo(eye);
    this.audio.play(`bell_${b.toll}`, { at, gain: CARRY[b.toll].gain * loud * carries(d, CARRY[b.toll].lost * (/* a toy duck is only heard in the next room */ b.squash ? b.pitch ** 4 : 1)), rate: b.pitch, vary: 0, muffle: Math.min(0.4, d / 600 + 0.25 * (1 - loud)), over: `bell${i}` });
  }
  /** Bells that rang hard enough to shake a wall since the last frame. They're seen to on their own, so that a clip hears of it too. */
  private tolled: number[] = [];
  private shaken() { for (const i of this.tolled) { const [x, y, z] = this.bells.list[i]!.at, at = new THREE.Vector3(x, y, z), far = this.fixtures.toll(i, at); if (far) this.stirs.blast(at, far * 1.3, 0.75); } this.tolled.length = 0; }
  /** Which of the things that hang one in the bells' list is, counting from the first of them. */
  private hangs(i: number) { return i - this.world!.belfry.first; }
  /** Something knocks a bell, or whatever else hangs. The light in it goes out, and what hangs on it is shaken off. */
  private rap(m: Met, push: THREE.Vector3) { const n = this.hangs(m.i); this.bells.strike(m.i, m.point, push); this.fixtures.jolt(n, m.point, m.normal); this.loose.shake(n, m.point, push); }
  /** Something knocks off what's loose. If that hung on something, it swings. */
  private pluck(t: Touch, push: THREE.Vector3) { const on = this.loose.hangs(t.i); this.loose.strike(t.i, t.point, push); if (on !== undefined) this.bells.strike(on + this.world!.belfry.first, t.point, push); }
  /** A round into a big steel box booms, or thuds if it's full. Feet on one sound as they do anywhere. */
  private boom(p: THREE.Vector3, hard: number, own: boolean) { if (!own && p.distanceTo(this.ear) > 45) return; const { hollows } = this.world!, i = struck(hollows, p); if (i >= 0) this.audio.play(hollows[i]!.full ? "box_full" : "box_empty", { at: p, gain: (own ? 1 : 0.8) * (0.25 + 0.75 * loudness(hard)), vary: 0.06, over: `box${i}` }); }
  /** Your hook bites something. If that's a bell, it gets a tug. */
  private snag(at: THREE.Vector3) { const d = at.clone().sub(this.player.eyePos()).normalize(), m = this.bells.meet(at.clone().addScaledVector(d, -0.4), d, 0.8); if (m) this.bells.strike(m.i, m.point, d.multiplyScalar(0.1)); }
  /** Thin ice creaks as you go over it, more where it's cracked, and always when you come down hard. Nobody else hears it, or it'd say where you are. */
  private creak(hard: boolean) { const gives = this.cracks.gives(this.player.pos); if (!gives || (!hard && (this.now - this.creaked < 1.4 || Math.random() > gives * 0.6))) return; this.creaked = this.now; this.audio.play("ice_creak", { gain: hard ? 1 : 0.35 + 0.5 * gives, vary: 0.1 }); }
  /** You come down on something rubber. Nobody else hears it, or it'd say where you are. */
  private bounce(p: number) { const at = this.player.pos, down = new THREE.Vector3(0, -1, 0), m = this.bells.meet(at.clone().setY(at.y + 0.3), down, 0.7); if (m?.bell.squash) this.bells.strike(m.i, m.point, new THREE.Vector3(this.player.vel.x + 0.01, 0, this.player.vel.z).setLength(0.03 + 0.05 * p)); }
  /** Anyone else's shot, as you see and hear it. */
  /** The barrels of a gun fired together land a hair apart and one lower, so it sounds like more than a louder shot. */
  /** How loud the room rings beside your own shot. A rifle at your shoulder is mostly the shot itself, but the deep heavy guns fill the room. */
  private roomOf = (r: Rifle) => (r.suppressed ? undefined : 0.2 + 0.8 * THREE.MathUtils.clamp((r.sound.low - 1) / 0.5, 0, 1));
  private stack(r: Rifle, o: { at?: THREE.Vector3; muffle?: number; ring?: number }) { for (let i = 1; i < (r.sound.stack ?? 1); i++) this.audio.play(r.sound.shot, { ...o, rate: r.sound.pitch * (1 - 0.1 * i), gain: 1.2, delay: 0.012 * i, vary: 0.03 }); }
  private report(b: Bot, dir: THREE.Vector3, r: Rifle, quiet: boolean) {
    const mz = this.builder?.muzzle(b.id) ?? b.rig.muzzle, d = b.pos.distanceTo(this.ear), fast = rapid(r); if (r.throws) this.whoosh(r.throws.what, b, mz, dir); else if (!r.bead) this.fx.muzzle(mz, dir, quiet ? 0.15 : fast ? 0.5 : 0.9); if (r.flint) this.powder.puff(mz, dir); if (r.blow && !quiet && d < 60) this.fx.billow(mz, dir, r.blow.dust);
    // bots fire far more than people do, so they sit further back in the mix
    this.audio.play(r.bead || r.throws ? r.sound.shot : quiet ? "shot_quiet" : d > 60 ? "far" : r.sound.shot, { at: mz, crack: r.bead || r.throws || quiet || d > 60 ? 0 : CRACK, gain: (quiet ? 1.2 : 1.5) * (b.real ? 1 : fast ? 0.4 : 0.6), rate: r.sound.pitch, muffle: Math.min(0.5, d / 130), vary: 0.03, ...(fast ? { over: `gun${b.id}` } : {}) }); if (!quiet && !r.bead && !r.throws && d <= 60) this.stack(r, { at: mz, muffle: Math.min(0.5, d / 130) }); if (b.team === 1 && !quiet) this.marks.set(b, this.now);
  }

  /** All the points you've ever banked, for the number beside your name. Cosmetic */ xp: () => number = () => 0;
  /** What you've done with each gun, by name, this match included, so the guns you use most come first in the row */ uses: () => Guns = () => ({});
  /** Takes a seat in the live game the settings ask for, or keeps the one you have. */
  /** `room` is a public room's number, to play with whoever is in it. Without one, Live goes to the fullest. */
  async join(room = "") { const s = this.settings; if (room && this.live && this.live.room !== room) { this.live.close(); this.live = null; } this.live ??= await Live.join({ kind: "live", map: s.map, room: s.mode === "private" ? s.code : "open", at: room, name: s.name, bots: s.difficulty, lv: String(levelFor(this.xp())) }, this.wanted); }
  /** Whether the settings ask for a private room: the one kind with a lobby. */
  get lobbied() { return this.mode === "private"; }
  /** Warms up against a bot while the queue looks for a ranked match. */
  seek() { this.search?.close(); this.search = new Search(() => this.onSearch()); }
  /** Leaves the warm-up for the match the queue found, on the map it chose. Does not start it. */
  async match(f: Found) {
    this.search?.close(); this.toMenu(); const s = this.settings; await this.load(f.map);
    this.live = await Live.join({ kind: "ranked", map: f.map, room: f.room, at: "", name: s.name, bots: "normal", lv: String(levelFor(this.xp())) }, `ranked ${f.room}`, true);
  }
  /** The live game the settings ask for, or nothing for a match of your own. */
  private get wanted() { const s = this.settings; return s.mode === "live" ? "live open" : s.mode === "private" ? `live private ${s.code}` : ""; }
  /** Gives up a seat in any other game than the one you're about to play. */
  leaveOther() { if (this.live && this.live.game !== this.wanted) { this.live.close(); this.live = null; } }

  start() {
    this.playedMars = false;
    this.kept?.(); this.wrap(); this.land(); const live = this.live, s = this.settings, w = this.world!, skill = this.warm ? DIFFICULTY.normal : seasoned(DIFFICULTY[this.level], levelFor(this.xp())); this.trained = this.level; this.killcam.ready(w); this.diedAt = null; this.endRun(); const zed = this.zombies ? baseOf(w.def.id) : undefined, saved = live ? (live.keeping ? this.runs.all[live.berth!] : null) : this.runs.all[this.file]; if (zed) this.kit = ((live || saved?.site === w.def.id) && saved?.kit) || kitOf(s); /* bots that stand still for you aren't highlights, and no tape has room for a horde */ this.reel.begin(w.def.id, w.stamp, !practice(this.mode) && !zed); this.shutBox();
    this.score = new Score(practice(this.mode) || this.warm || !!zed); if (live && saved) Object.assign(this.score, saved.score); this.you = this.them = 0; this.clock = 0; this.hud.reset(); this.killer = this.nemesis = null; this.marks.clear(); this.pinged = -9; this.fizz.clear(); this.lit.clear(); this.mess.clear(); this.tethers.clear(); this.punch.clear(); this.thump.still(); this.bite.still(); this.powder.clear(); this.bells.clear(); this.panes.clear(); this.stirs.clear(); this.waders.clear(); this.fixtures.clear(); this.loose.clear(); this.cracks.clear(); this.pipe.smoke.forEach((q) => (q.w = 0));
    this.scene.remove(this.gadgets.group); unload(this.gadgets.group); this.gadgets.still(); this.shades.off(); Object.assign(screen, { blink: 0, veil: null }); this.gadgets = new Gadgets(w.collision, this.pipe, this.fx, this.kitted.tool, this.shade); this.scene.add(this.gadgets.group); this.gadgets.onEvent = (e, at) => this.onGadget(e, at); this.gadgets.onBlast = (k, at, cooked) => this.onBlast(k, at, cooked); this.gadgets.onStep = (from) => this.squad.dropDecoy(this.self, from); this.back = null; this.deaf = 0;
    // a wall's parts all melt on the same frame, and that is one sound
    this.gadgets.onBroke = (key, i, at, shot) => { if (shot) { this.audio.play("wall_break", { at, gain: 1.5 }); this.reel.tape.note("crack", key, i); } else if (key !== this.thawed) { this.thawed = key; this.audio.play("wall_melt", { at, gain: 0.8 }); } };
    this.gadgets.bodies = () => [this.self, ...this.squad.bots];
    if (live) { this.gadgets.id = live.id; this.gadgets.side = (key) => live.sideOf(owner(key)); this.gadgets.onThrow = (n, k, p, v) => live.nade(n, k, p, v); this.gadgets.onBurst = (n, k, at, c) => live.burst(n, k, at, c); this.gadgets.onWall = (n, at, yaw) => live.wall(n, at, yaw); } else this.gadgets.onBurst = (_n, k, at) => { if (k === "smoke") this.squad.fog(at, this.self.team); };
    this.rigs.forEach((r) => r.setVisible(false));
    this.self = new Self(this.player, (h) => this.onHurt(h), live?.id); const room = live?.rules; if (room) this.self.strike = (h) => strike(room, h.zone, h.weapon, h.damage); this.wait = new Respawn(this.atEase ? PRACTICE : room?.respawn);
    this.arms();
    const hooks: SquadHooks = {
      shot: (b) => this.report(b, b.rig.fwd, b.gun, !!b.gun.suppressed), arm: (b) => void this.arm(b),
      nade: (b, n, kind, p, v) => this.lobbed(`${b.id}:${n}`, b, kind, p, v), burst: (b, n, kind, at, damage) => this.landed(`${b.id}:${n}`, b, kind, at, damage),
      hit: (b, v, killed, at) => this.onHit(b, noTags(), v, "torso", at, killed, b.pos.distanceTo(v.pos), NADES.frag.name), cue: (b, kind, at) => this.onCue(kind, at, b.team === 1),
      // a person's feet are as loud as they move: a sprint carries, a crouch hardly does
      step: (b) => { const breed = breedOf(b); if (breed?.giant) this.colossi?.tread(b, breed); else if (b.pos.distanceTo(this.ear) < 17) this.audio.play("step", { at: b.pos, gain: (b.team === 1 ? 1.5 : 0.6) * (b.real ? tread(Math.hypot(b.vel.x, b.vel.z), Math.max(b.crouch, b.prone)) : 1), vary: 0.09 }); },
      smoked: (a, b) => this.gadgets.blocks(a, b),
    }, spare = [this.rigs.slice(9), this.rigs.slice(0, 9)] as const;
    if (zed && !this.zrigs.length) for (let i = 0; i < DIRECTOR.pool; i++) { const r = new Rig(this.soldier!); r.setVisible(false); this.scene.add(r.root, r.gun, r.palm); this.zrigs.push(r); }
    if (zed && !this.crowd) { this.crowd = new Crowd(this.zrigs); this.scene.add(this.crowd.group); /* before the first of them turns up, giants as well, or that would stop the game while it's built */ const last = this.zrigs.at(-1)!; for (const k of ZOMBIES) if (BREEDS[k].giant) this.attire({ rig: last } as Bot, k); void this.pipe.build(this.scene, this.cam, [last.root]).then((parts) => this.pipe.hang(parts)); }
    // in a run of zombies the other side's bodies are theirs, and there are a good many more of them
    const horde = zed ? [...this.zrigs] : null, rig = (team: 0 | 1) => (horde && team === 1 ? horde : spare[team].length ? spare[team] : spare[1]).shift()!, free = (team: 0 | 1, r: Rig) => { (this.zrigs.includes(r) ? horde ?? [] : spare[team]).push(r); };
    for (const r of this.zrigs) r.setVisible(false);
    if (zed) { this.undead = new Undead(live ? (this.wards = new Defenses(zed.wards, w.collision, (i, x, was) => this.runHooks().ward(i, x, was))) : (this.horde = new Horde(zed, w.collision, this.nav, () => [this.self], () => rig(1), this.runHooks())).wards, DIRECTOR.pool); this.colossi = new Colossi({ fx: this.fx, world: w.collision, play: (cue, o) => this.audio.play(cue, o), shake: (at, k, far) => { const d = at.distanceTo(this.ear); if (d < far) this.shake += k * (1 - d / far) ** 2; } }); this.scene.add(this.undead.group, this.colossi.group);
      this.gadgets.grips = (o, d, far) => { const end = o.clone().addScaledVector(d, far); let best: { point: THREE.Vector3; t: number; on: number; carry(out: THREE.Vector3): void } | null = null; for (const b of this.squad.bots) { const breed = b.alive ? breedOf(b) : undefined; if (!breed?.giant) continue; const h = b.trace(o, end, 0.2); if (h && (!best || h.t < best.t)) { /* it bites the skin, or you'd be reeled in under it */ h.point.addScaledVector(d, -Math.min(h.deep ?? 0, h.t * far)); best = { point: h.point, t: h.t, on: b.id, carry: cling(b, breed, h.point) }; } } return best; }; }
    if (zed) this.builder = this.building(new Works(zed, (this.horde?.wards ?? this.wards)!, this.horde, (e) => { this.builder?.event(e); if (e.e === "built" || e.e === "upgraded" || e.e === "repaired") this.bookmark(); if (e.e === "horn") this.blew = true; }, skyward(w.collision))); if (this.horde) { this.takeUp(); this.teach(); }
    if (live) { this.squad = live; live.enter(this.stage(hooks, rig, free), this.self); }
    else if (this.horde) this.squad = this.horde;
    else {
      const people = [this.self], box = this.mode === "sandbox" ? s.sandbox : this.mode === "tutorial" ? { ...DRILL } : null, squad = this.squad = new Squad(w.def, w.collision, this.nav, skill, () => people, this.bullets, hooks, rig, box ? [0, box.bots] : this.warm ? [0, 1] : [SEATS - 1, SEATS]);
      if (box) { this.sandbox = new Sandbox(box, w.collision, this.nav, squad, this.spots, w.def.id, (b) => { b.rig.setVisible(false); spare[1].push(b.rig); }); this.scene.add(this.sandbox.group); this.hud.root.classList.add("sandbox"); if (this.mode === "tutorial") this.guide(); }
    }
    this.fitLegs(); this.player.onEvent = (ev, p) => this.onMove(ev, p);
    this.spawn(true); const as = zed && live?.as; if (as) { this.self.hp = as.hp; if (as.out) { this.bled = true; this.self.alive = false; this.rise = 1.6; this.hud.deadBy("<b>You're out of this run</b><span>You can play the next one</span>"); } } this.setPhase("playing"); if (zed) this.runMusic(); else this.matchMusic(); this.outdoors();
    const { tool } = this.kitted, who = characterOf(tool), k = (a: Action) => `<kbd>${this.key(a)}</kbd>`;
    this.hud.tip(this.search || this.tutorial || this.ropes || this.bled ? [] : this.sandbox ? TIPS : [...this.told(), ...(this.primary.side ? [`${k("sight")} swaps between your main and backup sight, even while aiming`] : []), ...(unscopes(this.primary, true) ? [`Working the bolt knocks you out of the scope. Hold ${k("ads")} to come back in, or fit a straight-pull bolt in the loadout`] : []), `Tap ${k("slide")} while sprinting to slide, then ${k("jump")} to carry the speed`, `Turn into ${k("left")} or ${k("right")} while hopping to build speed`, `Sprint, jump, then ${k("slide")} in the air for a boost. Land, press ${k("sprint")} again to get up without losing it, then jump and repeat`, `${k("dive")} drops you flat. Press it near the top of a jump to go higher`, ...(blastOf(this.primary) ? [`${k("barrels")} fires both barrels of the ${this.primary.name} at once. It kicks like a mule and leaves you reloading`] : []), ...(this.primary.flint ? [`${k("melee")} is the bayonet while you hold the ${this.primary.name}`] : []), ...(s.legs === "flow" ? ["Jump at a wall to run along it", `Press ${k("jump")} against a wall in the air to hop off it. Go wall to wall to climb`] : []), ...(tool === "none" ? [] : [`${k("tool")} ${who.power.toLowerCase()}. ${who.does}`]), ...(zed ? [] : [`${k("loadout")} picks another gun for your next spawn`]), this.loadout.nade === "drink" ? `${k("nade")} drinks your energy drink, ${k("smoke")} throws smoke` : `${k("nade")} ${PACKS[this.loadout.nade].name.toLowerCase()}, ${k("smoke")} smoke. Hold either to cook it`, `${k("knife")} pulls your knife to run faster, and again puts it away. ${k("melee")} is a quick cut, or hold it to keep the knife out`, `Swap guns once the magazine is in to cancel the rest of a reload`]); setTimeout(() => this.hud.tip([]), 14000); this.facing();
  }
  /** Every round from now on flies through the map as it is, and rings and breaks what's on it. */
  private arms() {
    this.reel.tape.watch({ fx: this.fx, mess: this.mess, powder: this.powder, gadgets: this.gadgets, vm: this.vm, punch: this.punch, bells: this.bells, panes: this.panes, stirs: this.stirs, fixtures: this.fixtures, loose: this.loose, cracks: this.cracks });
    const w = this.world!, { live } = this; this.bullets = new Bullets(w.collision, this.fx, () => [this.self, ...this.squad.bots], () => this.lens, {
      onHit: (b, v, zone, p, killed, d) => { if (b.from === this.self) this.hear({ kind: "hit", walls: b.tags.walls, gun: b.gun.name }); this.onHit(b.from, b.tags, v, zone, p, killed, d, b.gun.name); const dark = blinds(b.gun.throws, zone === "head"); if (dark && !killed && !v.human) this.squad.blind(v as Bot, dark); },
      onImpact: (p, kind, own, hard) => { if (own || p.distanceTo(this.ear) < 22) this.audio.play(`hit_${kind}`, { at: p, gain: own ? 1 : 0.6, vary: 0.12 }); if (hard) this.boom(p, hard, own); },
      onNearMiss: (p, _d, speed) => { this.audio.play("whiz", { at: p, gain: 0.9, vary: 0.14, instant: true, passing: speed }); this.shake += 0.12; },
      smokeOnLine: (a, b) => this.gadgets.blocks(a, b),
      // in a live game each wall is worn down by whoever's rounds they are: yours here, a bot's on the server
      onBlock: (b, damage, from) => { if (live && from !== this.self) return; const c = this.gadgets.walls.hurt(b, damage); if (c) live?.chip(c); },
      onFly: (from, to) => this.stirs.round(from, to),
      // everybody's rounds land here as they did on the screen that fired them, so every screen rings the same bells without being told
      bells: { list: this.bells, onBell: (m, dir, hard) => this.rap(m, dir.clone().multiplyScalar(hard)) },
      fixtures: this.fixtures, cracks: this.cracks,
      loose: { list: this.loose, onLoose: (t, dir, hard) => this.pluck(t, dir.clone().multiplyScalar(hard)) },
      panes: { list: this.panes.list, onPane: (c, dir, hard, from) => this.glass(c.i, c.point, dir.clone().multiplyScalar(hard), from === this.self) },
    });
  }
  /** In your first public match ever, what comes after it. Once. */
  private told() { const s = this.settings; if (!this.live?.room || s.loopTold) return []; s.loopTold = true; saveSettings(s); return [`<b>The match ends at ${this.goal}.</b> Then you get the results and pick the next map.`]; }
  /** The map's own sounds, heard from wherever you are in it. */
  private outdoors() { const { def, collision } = this.world!; this.audio.playBed(`amb_${def.sound.bed}`); this.audio.ambience(def.ambience ?? []); this.audio.setSpace(def.sound.space, (o, d, far) => collision.cast(o, d, far)); }
  private indoors() { this.audio.playBed(null); this.audio.ambience([]); this.audio.outside(); }

  // ---- flying about ------------------------------------------------------
  private fly = new Freecam(); /** flying round the map from the menu */ private touring = false; /** the menu can come back */ onLand: () => void = () => {};
  /** Where you hear and see from, which isn't where you stand while you fly. */
  private get ear() { return this.fly.busy ? this.cam.position : this.player.pos; }
  private get lens() { return this.fly.busy ? this.cam.position.clone() : this.player.eyePos(); }
  private get mayFly() { return flies(this.mode, this.self.alive, this.live?.rules?.freecam); }
  /** The key: off you go, or back to where you were. */
  private takeOff() {
    if (this.fly.on) { this.fly.end(this.player.eyePos()); if (!this.self.alive) this.offer(true); return; }
    if (!this.mayFly || (this.self.alive && this.gadgets.busy)) return;
    this.fly.begin(this.cam, this.world!.bounds, this.settings.view); this.ads = 0; this.adsHeld = false; this.player.releaseHook(false); this.offer(false);
  }
  /** One frame of flying, laid over the view that's on the camera. */
  private flyFrame(dt: number) {
    const { input: i, settings: s } = this, turn = TURN * s.sens; this.fly.step(dt, { ahead: i.axis("back", "forward"), side: i.axis("left", "right"), fast: i.down.has("sprint"), yaw: -i.dx * turn, pitch: -i.dy * turn * (s.invertY ? -1 : 1) }); this.fly.over(this.cam); if (!this.fly.busy) this.marks.clear();
  }
  /** Leaves the menu's camera for a flight round the map, until the mouse is let go. */
  tour() { this.wrap(); this.fly.begin(this.cam, this.world!.bounds, this.settings.view); this.touring = true; this.outdoors(); }
  /** Back to the menu, gliding. */
  endTour() { if (!this.touring) return; this.touring = false; this.fly.end(new THREE.Vector3(...this.world!.def.menu.pos)); this.indoors(); if (this.input.locked) document.exitPointerLock(); this.onLand(); }
  /** No more flying, at once, because the view is about to be somewhere else. Whoever you saw from up there isn't marked any more. */
  private land() { if (this.fly.busy) this.marks.clear(); this.fly.drop(); this.hud.fly(false); if (this.touring) { this.touring = false; this.indoors(); this.onLand(); } }

  /** What a live game does to this screen. */
  private stage(hooks: SquadHooks, rig: Stage["rig"], free: Stage["free"]): Stage {
    const v = (a: [number, number, number]) => new THREE.Vector3(...a);
    return {
      world: this.world!.collision, hooks, rig, free, dress: (b, tool) => this.suit(b.rig, tool ?? "plain"),
      round: (b, m) => {
        const o = v(m.o), dir = v(m.d), rod = m.w === RAMROD.id, r = (rod ? GUNS.find((q) => q.flint) : weaponOf(m.w)) ?? PISTOL;
        if (!b.real) { this.bullets.fire({ origin: o, muzzle: o, dir, speed: m.speed, drop: m.drop ?? 0, power: b.gun.power, from: b, gun: b.gun, slack: 0, tags: noTags(), ...tracer(b), only: (a) => a === this.self }); this.report(b, dir, r, !!m.quiet); return; }
        // whoever fired it says what it hit; here it's only something to see and hear
        this.bullets.fire({ origin: o, muzzle: this.builder?.muzzle(b.id) ?? b.rig.muzzle, dir, speed: m.speed, drop: m.drop ?? 0, power: r.power, from: b, gun: r, slack: 0, tags: noTags(), color: 0xffffff, rifle: true, light: rapid(r) || !!r.pellets, only: () => false, ...(rod ? { thrown: this.rod() } : r.throws ? { thrown: this.toss(b, r) } : {}) });
        this.report(b, dir, r, !!m.quiet);
      },
      breed: (b, kind) => { turn(b, kind); ground(b, this.world!.collision); this.attire(b, kind); this.rises(b, kind); },
      work: (e) => this.builder?.event(e),
      zed: (e) => {
        if (e.t === "boom") this.boomed(e.at, e.by); else if (e.t === "armed") this.fused(e.b); else if (e.t === "wave") this.waved(e.n); else if (e.t === "heap") this.heaped(e.w, e.at); else if (e.t === "breached") this.breached("They're over the wall", e.at); else if (e.t === "lull") this.won();
        else if (e.t === "down") { if (e.you) { this.down = true; this.hud.runText(""); this.player.lay(true); this.lifting = false; this.self.hp = 0; this.gadgets.rest(); this.player.releaseHook(false); this.input.release("fire"); this.audio.play("die"); } else this.hud.runText(`${e.name} is down`); }
        else if (e.t === "up") { if (e.you) { this.down = false; this.player.lay(false); this.self.hp = REVIVE.hp; this.self.hitAt = this.now; this.audio.play("ready", { bus: "ui" }); } else this.hud.runText(`${e.name} is back up`); }
        else if (e.you) { this.down = false; this.bled = true; this.player.lay(false); this.rise = 2.4; this.self.alive = false; this.self.deaths++; this.hud.deadBy("<b>You bled out</b><span>Nobody reached you in time</span>"); this.audio.clarity(0.25); } else this.hud.runText(`${e.name} bled out`);
      },
      hurt: (from, m) => { if (!this.self.alive) return; this.self.hp = m.hp; if (kindOf(from)) this.clawed(from); this.onHurt({ zone: m.head ? "head" : "torso", point: this.player.eyePos(), dir: new THREE.Vector3(), damage: m.damage, from, weapon: m.gun, distance: from.pos.distanceTo(this.player.pos), tags: noTags() }, true); },
      helped: (v, gun, kill, damage) => this.cheer(v, gun, kill, damage),
      struck: (v, at, dir, head, killed) => { this.bleed(v, at, dir.setY(0).normalize(), head, killed); if (killed && this.coda <= 0) this.fell(v); },
      did: (b, d) => this.theirDeed(b, d), hands: (b, act, was, at) => this.theirHands(b, act, was, at),
      // their hook is heard where they stand and where it bites, and the gas where they are
      hook: (b, to, on) => { const who = on ? this.squad.bots.find((x) => x.id === on) : undefined, breed = who && breedOf(who); this.tethers.hook(b, to, who && breed?.giant ? cling(who, breed, to) : null); const a = this.audio; if (b.pos.distanceTo(this.ear) < 40) a.play("hook_shoot", { at: b.pos, gain: 0.9 }); if (to.distanceTo(this.ear) < 40) a.play("hook_bite", { at: to, gain: 1.1 }); },
      unhook: (b, k) => { if (this.tethers.unhook(b, k) && b.pos.distanceTo(this.ear) < 40) this.audio.play("hook_vent", { at: b.pos, gain: VENT_THEIRS[0] + VENT_THEIRS[1] * k, vary: 0 }); },
      left: (b) => this.tethers.free(b), drift: (dt) => this.tethers.update(dt),
      kill: (k, x, gun, head, at, dir, far) => { /* a turret of yours never stops, and its kills would be all the feed ever said */ if (gun === "Turret") return; if (!k.you && shatters(gun)) this.shatter(at, dir); if (this.phase === "playing" || this.phase === "paused") this.mine = !!k.you; if (this.phase === "playing" || this.phase === "paused") this.hud.kill({ ...k, name: k.you ? "You" : k.name }, { ...x, name: x.you ? "You" : x.name }, gun, head, far); },
      nade: (key, m, b) => this.lobbed(key, b, m.kind, v(m.p), v(m.v)),
      // a stun from your own side leaves you alone
      burst: (key, m, foe, b) => { if (b && m.damage !== undefined) { this.landed(key, b, m.kind, v(m.p), m.damage); return; } this.fizz.delete(key); this.gadgets.foreignBurst(key, m.kind, v(m.p)); if (m.kind !== "smoke") this.onBlast(m.kind, v(m.p), m.cooked, foe ? "foe" : "friend"); },
      splat: (by, m) => {
        const r = weaponOf(m.w); if (!r?.throws) return; const who = (id: number): Actor | null => (id === this.self.id ? this.self : this.squad.bots.find((b) => b.id === id) ?? null);
        if (by) { this.bullets.landed(by, v(m.p)); this.splat(r, by, v(m.p), v(m.n), who(m.on)); } if (r.throws.what === "firework") this.light(m.lit.flatMap((id) => who(id) ?? []), by ?? this.self, r.throws.glow);
      },
      smoke: (at, age) => this.gadgets.cloud(at, age), wall: (key, at, yaw, age, gone) => { const by = age ? null : this.squad.bots.find((b) => b.id === owner(key)); if (by) by.hauled = 0; this.gadgets.wall(at, yaw, key, age, gone); }, chip: (c) => { this.gadgets.walls.chip(c); }, pane: (i, p, push, old) => { if (old) this.panes.fell(i, p, push); else if (this.panes.whole(i)) this.panes.strike(i, p, push); },
      // heard from where they stand, which is also how a clip knows who went
      trip: (b, t, now) => { this.shades.show(b.rig, t, b.pos.y); if (now === "gone") this.audio.play("veil", { at: b.pos.clone(), gain: 1.1 }); else if (now === "here") this.audio.play("arrive", { at: b.pos.clone(), gain: 0.5 }); },
      away: () => { if (this.phase === "playing" && this.self.alive) this.spawn(); },
      over: () => { if (this.phase === "playing" || this.phase === "paused") { this.standing(); this.finish(); } },
      lobby: () => { this.toMenu(true); },
      round0: () => { this.panes.clear(); this.stirs.clear(); this.waders.clear(); this.fixtures.clear(); this.loose.clear(); this.cracks.clear(); this.onScore(this.score); this.score = new Score(); this.pinged = -9; if (this.phase === "playing") setTimeout(() => this.facing()); },
      ping: () => { this.pinged = this.now; const foe = this.squad.enemies.find((e) => e.alive); if (this.phase === "playing" && foe) this.hud.runText(`All quiet. ${foe.name} is ${this.where(foe.pos)}, and sees you too.`); },
      link: (up) => this.hud.runText(up ? "Back in the match." : "Lost the connection. Trying to get back in."),
      back: () => {
        const l = this.live!, was = this.phase; if (was !== "playing" && was !== "paused") return;
        if (l.lobby) { this.toMenu(true); return; } if (l.poll) { this.finish(); return; }
        if (!this.has(l.map)) { l.close(); this.live = null; this.toMenu(); document.exitPointerLock?.(); this.onLost("The match moved to another map. Play online to join it."); return; }
        this.onScore(this.score); this.start(); this.hud.runText("You're back in.");
        if (was === "paused") { this.setPhase("paused"); l.leaveField(); this.self.alive = false; }
      },
      lost: (why) => { this.live = null; if (this.phase !== "menu") this.toMenu(); document.exitPointerLock?.(); this.onLost(why); },
    };
  }
  /** Something a bot does that would feel unfair if you couldn't see or hear it coming. */
  private onCue(kind: Cue, at: THREE.Vector3, foe: boolean) {
    const a = this.audio, sound = HEARD[kind]; if (kind === "pin") a.play(sound, { at, gain: 2 });
    else if (kind === "pulse") { a.play(sound, { at, gain: 1.6 }); this.ring(at); }
    else { if (at.distanceTo(this.ear) < 24) a.play(sound, { at, gain: (foe ? 1.2 : 0.6) * (kind === "wall" ? 0.5 : 1) }); if (kind === "slide") this.fx.puff(at, 0xd9c4a5, 10, 1.8, 0.3); }
  }
  /** A Sonar pulse going out flat from somebody's waist. */
  private ring(at: THREE.Vector3) { for (let i = 0; i < 90; i++) { const y = i / 90 * Math.PI * 2, d = new THREE.Vector3(Math.cos(y), 0, Math.sin(y)); this.fx.emit({ pos: at.clone().addScaledVector(d, 1).setY(at.y + 0.5), vel: d.multiplyScalar(63), color: 0xb8ff6a, life: 0.65, size: 0.09, glow: 3, drag: 0.4 }); } }
  /** when a quiet ranked match last showed you both to each other */ private pinged = -9;
  /** Says who you're up against in a ranked match. */
  private facing() { const foe = this.squad.enemies[0]; if (this.mode === "ranked" && this.live && foe) this.hud.runText(`You against ${foe.name}. First to ${this.goal}.`); }
  /** Which way to turn, and how far off it is. */
  private where(at: THREE.Vector3) { const p = this.player, x = at.x - p.pos.x, z = at.z - p.pos.z, a = Math.atan2(-x, -z) - p.yaw, turn = Math.atan2(Math.sin(a), Math.cos(a)), side = Math.abs(turn) < 0.8 ? "ahead" : Math.abs(turn) > 2.35 ? "behind you" : turn > 0 ? "on your left" : "on your right"; return `${Math.round(Math.hypot(x, z))} m ${side}`; }
  private get rules() { const r = this.live?.rules; return r ?? (this.mode === "ranked" ? RULES.ranked : RULES.live); }
  /** Warming up on a bot while the queue looks: no score, no clock to beat. */
  private get warm() { return this.mode === "ranked" && !this.live; }
  private get timeless() { return untimed(this.mode) || this.warm; }
  private get goal() { return this.rules.goal; }
  /** Ends a match against bots once somebody has won it. The server ends live ones. */
  /** The last half-minute of a timed match, overtime included, when everyone gets their powers back sooner and runs further. */
  private get rush() { return !this.timeless && this.rules.limit > 0 && this.rules.limit - this.clock <= FINAL.seconds; }
  private settle() { if (this.mode !== "skirmish" || this.phase !== "playing" || !settled(this.rules, this.you, this.them, this.clock)) return false; this.finish(); return true; }
  /** Reads the score off the server, with your side first. */
  /** How the live match is going without you, for the screen you're on while you're off the field. */
  get going() { const l = this.live; return l ? { you: l.score[l.side], them: l.score[l.side ? 0 : 1], left: Math.max(0, Math.ceil(this.rules.limit - l.clock)) } : null; }
  private standing() { const l = this.live; if (!l) return; this.you = l.score[l.side]; this.them = l.score[l.side ? 0 : 1]; this.clock = l.clock; }
  /** Back into the match. `fresh` gives up the life you paused in for a new one, with whatever you've picked, and counts as a death. Without it a live game puts you at a spawn, because pausing took you off the field. If you were dead when you paused you still are, and come back when you like. */
  resume(fresh = false) { this.kept?.(); /* a run is one life */ if (this.zombies) fresh = false; if (this.down) this.self.alive = true; else if (this.bled) { /* out of this run */ } else if (!this.wait.out) { if (fresh) this.giveUp(); else if (this.live) this.spawn(); else if (this.sandbox) this.refit(); } this.fitLegs(); this.hold(); this.reel.carryOn(!!this.live); this.setPhase("playing"); if (!this.self.alive && !this.fly.on) this.offer(true); }
  /** You're in the middle of a life, even if pausing took you off a live field. */
  get living() { return !this.wait.out; }
  /** Below this you've fallen out of the map: 12 m down, or further on a map dug deeper than that, like the bottom of a mine. */
  private get under() { return this.world ? below(this.world.def) : -12; }
  private giveUp() { this.live?.respawn(); this.self.hp = 0; this.self.credit.settle(this.self, this.self); this.die(this.self, "Respawn", false, 0, "<b>Respawning</b>"); }
  /** Your legs and how hard the world pulls on you: yours, unless a private room says otherwise. */
  private fitLegs() { const r = this.live?.rules, legs = this.tutorial?.legs ?? (r && legsOf(r)) ?? this.settings.legs; this.player.legs = legs; this.player.gravity = (r?.gravity ?? 100) / 100; if (this.squad instanceof Squad) this.squad.legs = legs; }
  /** The sandbox is over, and takes its marker and its switches with it. */
  private shutBox() { this.sandbox?.group.removeFromParent(); this.sandbox = null; this.tutorial = null; this.hud.coach(null); this.hud.root.classList.remove("sandbox"); }
  /** Starts the run the menu picked at its first lesson. */
  private guide() {
    const t = this.tutorial = new Tutorial(this.run!); t.onGo = (_, move) => this.lesson(move);
    t.onTry = () => this.audio.play("ready", { bus: "ui" });
    t.onPass = (l, last) => { this.audio.play(last ? "levelup" : "ready", { bus: "ui" }); const s = this.settings; if (!s.lessons.includes(l.id)) { s.lessons = [...s.lessons, l.id]; saveSettings(s); } };
    // the last one done, back to the gallery to pick more
    t.onEnd = () => document.exitPointerLock?.();
  }
  /** Gets the tutorial's lesson ready: its spot, its targets, your legs and gun for it, and you on the spot when `move`. */
  private lesson(move: boolean) {
    const t = this.tutorial!, b = this.sandbox!, { at, yaw } = t.stand; b.mark(new THREE.Vector3(...at), yaw); b.crowd(0); for (const p of t.lesson.targets ?? []) b.stand(new THREE.Vector3(...p), FACING_LINE);
    this.fitLegs(); this.refit(); if (move) { this.gadgets.rest(); b.back(this.player); this.shake = this.drop = 0; }
  }
  /** How you are this frame, for the tutorial to judge. */
  private seen(dt: number): Seen { const a = this.act; return { p: this.player, held: (k) => this.input.down.has(k), ads: this.ads, aimed: this.adsHeld, dt, reload: a.kind === "reload" ? { t: a.t, seat: loads(this.rifle).seat } : null }; }
  /** How fast time runs while you play, but for the tutorial: slowed only by the sandbox's switch. */
  private get played() { return this.phase === "playing" && this.sandbox?.slow ? SLOWMO : 1; }
  /** How fast time runs while you play: slowed by the sandbox's switch, and for a moment as a lesson's key lights, down to a stop. */
  private get pace() { return this.phase === "playing" ? this.gaze || (this.counter && !this.live) ? 0 : this.played * (this.tutorial?.time ?? 1) : 1; }
  /** This frame's seconds of real time, however fast time's running, as the tutorial's slow motion stops it. */
  private secs = 0;
  private hear(c: Told) { this.tutorial?.hear(c, this.seen(0)); }
  /** What the card at the top of the screen says about the lesson. */
  private get coaching() {
    const t = this.tutorial, q = this.ropes?.now?.look ? null : this.ropes?.now, run = q ? this.course : null; if (q && run && this.self.alive) return { head: "Tutorial <u><kbd>Esc</kbd> to skip</u>", name: q.name, say: q.say((a) => `<kbd>${this.key(a)}</kbd>`, run), state: this.ropes!.passed ? ("done" as const) : ("doing" as const) };
    if (!t) return null; const l = t.lesson, k = (a: Action) => `<kbd>${this.key(a)}</kbd>`, of = t.run.length > 1 ? `${l.group} · ${t.at + 1} of ${t.run.length}` : l.group;
    if (t.over) return { head: "Tutorial", name: t.run.length > 1 ? "That's the lot" : "Done", say: "Press <kbd>Esc</kbd> to pick more lessons.", state: "over" as const };
    const beats = t.beats(this.seen(0))?.map((b) => ({ ...b, keys: b.keys.map((a) => this.key(a)) })) ?? null;
    const go = t.goes, count = t.progress, more = [go ? (go.n === 1 ? "Go 1 of 2" : "Full speed · go 2 of 2") : "", count ? `${count.n} of ${count.of} ${count.what}` : ""].filter(Boolean);
    return { head: [of, ...more].join(" · "), name: l.name, say: `${l.flow ? "Your legs are on Flow for this one. " : ""}${t.say(k)}`, state: t.passed ? ("done" as const) : ("doing" as const), beats, stages: t.stages, note: t.note, slow: t.stopped ? { say: `Press ${this.key(t.stopped.keys[0]!)}`, stopped: true } : t.time < 0.85 ? { say: "Slow motion", stopped: false } : null };
  }
  /** `keep` leaves you in the private room you're in, in its lobby. */
  toMenu(keep = false) { this.coda = 0; this.bookmark(); this.endRun(); this.run = null; this.search?.close(); this.search = null; if (keep) this.live?.leaveStage(); else { this.live?.close(); this.live = null; } this.shutBox(); this.setPhase("menu"); this.slot = 0; this.vm.pin(null); this.squad?.bots.forEach((b) => b.rig.setVisible(false)); this.powder?.clear(); this.pipe.smoke.forEach((s) => (s.w = 0)); Object.assign(screen, { scope: 0, hurt: 0, heal: 0, dead: 0, blink: 0, speed: 0, rush: 0, veil: null, slow: 0 }); this.gadgets?.still(); this.shades?.off(); this.audio.clarity(1); this.indoors(); this.audio.playMusic("menu"); this.hold(); }

  /** The row of guns is up, so number keys pick one for your next spawn. `row` is the loadouts in it, set when it comes up so nothing moves while you choose. */
  private picking = false; private shutAt = Infinity; private row: number[] = [];
  private offer(on: boolean) {
    if (this.kit) on = false;
    const s = this.settings, uses = on ? this.uses() : {}; this.picking = on; this.shutAt = Infinity; if (on) this.row = favourites(s.loadouts, (l) => uses[rifleOf(l).name]?.kills ?? 0, s.pick);
    this.input.onGun = on ? (key) => { const i = this.row[key]; if (i !== undefined) { this.choose(i); this.aimed = key; } } : null; this.travel = 0; this.aimed = Math.max(0, this.row.indexOf(s.pick));
  }
  /** Sideways mouse not yet worth a card. */
  private travel = 0;
  /** The card the mouse is on while you're dead. A click takes it; Space comes back with what you'd already picked. */
  private aimed = 0;
  /** Moving the mouse sideways while dead moves the selector along the row, a card at a time. */
  private slide(dx: number) {
    if (!this.wait.picks) return;
    const [to, left] = snapAlong(this.aimed, this.row.length, this.travel + dx); this.travel = left; if (to !== this.aimed) { this.aimed = to; this.audio.play("ui_hover", { bus: "ui", gain: 0.45, over: "snap" }); }
  }
  /** The selector, while you're dead and it's yours to move. */
  private get aiming() { return !this.self.alive && this.picking && !this.fly.on; }
  private choose(i: number) {
    if (!this.settings.loadouts[i] || (!this.self.alive && !this.wait.picks)) return;
    // it goes away by itself once you've picked, so the number keys are soon back to swapping weapons
    takeFirst(this.settings, i); this.audio.play("ui_click", { bus: "ui" }); if (this.sandbox) this.refit(); if (this.self.alive) this.shutAt = this.now + 1.6;
  }
  private get offerText() {
    const k = (a: Action) => `<kbd>${this.key(a)}</kbd>`, { changed, name } = this.next, b = `<b>${name}</b>`, also = keysFrom(this.settings.keys).loadout.length > 0;
    if (this.self.alive && this.sandbox) return `Number keys swap your gun${also ? `. ${k("loadout")} closes this` : ""}`;
    if (this.self.alive) return changed ? `${b} when you next spawn` : `Number keys pick a gun for your next spawn${also ? `. ${k("loadout")} closes this` : ""}`;
    const aimed = this.row[this.aimed], there = aimed !== undefined && aimed !== this.settings.pick && this.settings.loadouts[aimed];
    if (this.aiming && there) return `Click for <b>${rifleOf(there).name}</b>, ${k(this.comeback)} keeps ${b}`;
    return `Coming back with ${b}. Move the mouse or press a number to change it, <kbd>Esc</kbd> for your loadout`;
  }
  /** No wait between lives where nothing is at stake: the sandbox, and offline bots too easy to count toward your level. */
  private get atEase() { return practice(this.mode) || (!this.live && !this.warm && XP_RATE[this.level] === 0); }
  /** What brings you back: jump or fire, named by whichever has a key. */
  private get comeback(): Action { return keysFrom(this.settings.keys).jump.length ? "jump" : "fire"; }
  /** What it says while you're dead: how long is left, then what to press. In the air it says how to fly. */
  private get outText() {
    const w = this.wait, k = (a: Action) => `<kbd>${this.key(a)}</kbd>`, how = this.fly.on ? `<i>${k("forward")}${k("left")}${k("back")}${k("right")}to fly, ${k("sprint")}for faster, ${k("fly")}to stop</i>` : this.mayFly ? `<i>${k("fly")}to look around</i>` : "";
    if (!w.out || this.self.alive) return this.fly.on || this.bled ? how : null; if (!w.ready) return this.atEase ? how : `Back in <b>${Math.ceil(w.left)}</b>${how}`;
    const left = Math.max(0, Math.ceil(GRACE - w.gone)); return `${k(this.comeback)}to come back${how}${this.live && this.mode === "ranked" ? `<small>Stay out ${left} more ${left === 1 ? "second" : "seconds"} and you lose the match</small>` : ""}`;
  }

  /** Hands you what you've picked, loaded, with nothing left over from what you were doing. */
  private dress() {
    const had = this.outfit.guns.map((c) => c.gun.id), zooms = this.zooms; this.outfit = outfit(this.kitted, this.live?.rules); this.zooms = [...this.outfit.guns.map((c) => zooms[had.indexOf(c.gun.id)] ?? 0), 0]; this.gadgets.become(this.outfit.tool); this.gadgets.rest(); this.slot = this.outfit.bare[0] ? (this.outfit.bare[1] ? 2 : 1) : 0; this.lastGun = this.slot === 2 ? 0 : this.slot; this.hold(); { const c = this.outfit.guns[1]; void this.vm.ready(c.gun, c.paint, c.parts); }
    this.ads = 0; this.adsHeld = false; this.recoil.reset(); this.fill(); this.locks = this.locks.map(() => new Flintlock()); this.back = null; this.sides = [false, false, false]; this.volleys = [false, false, false]; this.cant = 0; this.act = { kind: "draw", t: 0 }; this.cool = 0; this.pendingBolt = 0; this.burst = 0; this.trigger = 0;
  }
  /** Changes you on the spot, still moving, without a life in between. */
  private refit() { if (!this.self.alive || !this.next.changed) return; this.player.releaseHook(false); this.dress(); this.audio.play("draw"); }
  /** Back to the marker, from anywhere, dead or not. */
  private toSpot() { if (!this.self.alive) { this.spawn(); return; } this.gadgets.rest(); this.sandbox!.back(this.player); this.self.hp = 100; this.shake = this.drop = 0; }
  /** What the sandbox tools on the paused screen do, and any key you've given them. Says why when it can't. */
  tweak(t: Tweak): string {
    const b = this.sandbox, p = this.player; let say = "", no = ""; if (!b) return no;
    if (this.tutorial && t !== "slow") { if (t === "return") this.tutorial.again(); return no; } if (t === "return") this.toSpot(); else if (t === "spot") { if (b.save(p)) say = "Marker moved here"; else no = "No floor under you"; }
    else if (t === "bot") { const how = b.put(p); if (how !== "stood") no = how === "full" ? `That's all ${FIELD}` : how === "taken" ? "Somebody's already there" : "Nobody can stand there"; } else if (t === "clear") { if (b.count) b.crowd(0); }
    else { b.slow = !b.slow; say = b.slow ? "Slow motion" : "Full speed"; }
    this.audio.play("ui_click", { bus: "ui" }); if (say || no) this.hud.runText(say || no); return no;
  }
  private tinker() {
    const b = this.sandbox; this.self.least = b?.least ?? -Infinity; if (!b) return;
    for (const t of TWEAKS) if (this.input.take(t)) this.tweak(t); if (b.set.power) this.gadgets.refill();
  }
  private endless(r: Rifle) { return !this.kept && !!this.sandbox?.endless(r); }

  private spawn(first = false) {
    this.land();
    this.bottle.fresh();
    this.offer(false); this.dress();
    const side = this.live?.side ?? 0, zed = this.zombies ? baseOf(this.world!.def.id) : undefined, sp = zed ? zed.spawns : this.world!.def.spawns[side], opts = sp.map((s) => new THREE.Vector3(...s)); let best = opts[0]!, bs = -Infinity;
    if (!first && !zed) for (const p of this.world!.def.posts) if (p.team === side) opts.push(new THREE.Vector3(...p.cover));
    for (const p of opts) { let v = Math.random() * 2; for (const e of this.squad.enemies) if (e.alive) { const d = e.pos.distanceTo(p); if (d < 24) v -= (24 - d) * 0.5; if (d < 60 && this.world!.collision.clear(new THREE.Vector3(p.x, p.y + 1.6, p.z), e.head(new THREE.Vector3()))) v -= 5; } if (this.killer) v -= Math.abs(p.distanceTo(this.killer.pos) - 38) * 0.04; if (v > bs) { bs = v; best = p; } }
    best = this.nav.footing(best);
    this.killcam.stop(); this.diedAt = null; this.player.spawn(new THREE.Vector3(best.x, best.y + 0.05, best.z), this.faceFrom(best)); if (this.tutorial) this.lesson(true); else this.sandbox?.enter(this.player); this.self.alive = true; if (!zed || first) this.self.hp = 100; this.drop = first ? 1 : 0; this.fallRoll = this.closeIn = 0; this.wait.back(); this.hud.deadBy(null); this.audio.clarity(1); this.audio.play("draw"); this.live?.spawn(this.player.pos);
  }

  private fill() { const [a, b] = this.outfit.guns; this.ammo = [a.gun.mag, b.gun.mag, 1]; }
  /** Come back looking at the fight: toward the three nearest living enemies. */
  private faceFrom(p: THREE.Vector3) {
    const near = this.squad.enemies.filter((e) => e.alive).sort((a, b) => a.pos.distanceToSquared(p) - b.pos.distanceToSquared(p)).slice(0, 3);
    if (!near.length) return p.z > 0 ? 0 : Math.PI;
    const c = near.reduce((s, e) => s.add(e.pos), new THREE.Vector3()).divideScalar(near.length).sub(p); return Math.atan2(-c.x, -c.z);
  }

  /** What to press for an action, as printed on the key. */
  key(a: Action) { return keyName(keysFrom(this.settings.keys)[a][0]); }
  /** How much the gun in your hands weighs you down, or 0 with it put away. */
  private get heft() { return this.slot === 2 ? 0 : (this.rifle.heft ?? 0); }
  private onMove(e: string, p: number) {
    const a = this.audio; this.hear({ kind: "move", e: e as MoveEvent, power: p }); this.live?.cue(e as MoveEvent);
    if (e === "step" || e === "land") this.creak(e === "land" && p > 0.4);
    if (e === "land") { this.reel.land(); if (p > 0.4) { this.loose.thud(this.player.pos); this.bells.thud(this.player.pos); } this.bounce(p); } if (e === "step") { const heft = this.heft; a.play("step", { gain: (0.4 + 0.5 * p) * (1 + 0.4 * heft), vary: 0.08 }); if (p > 0.8 || heft) a.play("rustle", { gain: 0.8 + 0.5 * heft, vary: 0.12 }); } else if (e === "land") { a.play("land", { gain: 0.35 + p }); /* the canvas booms, for nobody but you */ if (onCloth(this.world!.collision, this.player.pos)) a.play("hit_cloth", { gain: 0.5 + 0.6 * p, rate: 0.62 }); this.vm.jolt(-0.5 - p); this.shake += p * 0.3; if (p > 0.4) this.fx.puff(this.player.pos, 0xd9c4a5, 8, 1.6, 0.2); }
    else if (e === "slide") { a.play("slide", { gain: 1.1 * p + 0.3 }); this.fx.puff(this.player.pos, 0xd9c4a5, 10, 1.8, 0.3); } else if (e === "tuck") { a.play("dive", { rate: 1.12 }); this.fovKick = Math.max(this.fovKick, 5); } else if (e === "double") a.play("dive", { rate: 1.25 }); else if (e === "wall") a.play("land", { gain: 0.5 }); else if (e === "walljump") this.reel.hop(p > 0); else if (e === "unhook") { this.vented(p); this.live?.unhook(p); } else if (e === "hook") { if (this.player.move.at === "hook") this.live?.hook(this.player.move.to, this.gadgets.held?.on ?? 0); } else if (e === "blink") { /* gadget sounds cover this */ } else a.play(e);
  }
  /** Let go of the rope with `k` of a full throw left in it: the harness vents, as loud and as big as the throw, and the view punches out with it as far as the shake setting allows. */
  private vented(k: number) { if (!this.vent.burst(k, this.player.pos, this.player.vel, this.cam)) return; this.audio.play("hook_vent", { gain: VENT_YOURS[0] + VENT_YOURS[1] * k, vary: 0 }); this.fovKick = Math.max(this.fovKick, 7 * k * Math.min(1, this.settings.shake)); this.shake += 0.22 * k; }
  private onGadget(e: string, at: THREE.Vector3) {
    const a = this.audio; if (e === "throw" || e === "pin") a.play(e); else if (e === "crack") { a.play("can_crack", { gain: 0.9 }); this.fx.puff(this.vm.offHand, 0xf2f6f8, 8, 0.6, 0.35); } else if (e === "gulp") a.play("can_gulp", { gain: 0.8 }); else if (e === "splash") a.play("hit_water", { at, gain: 0.8, vary: 0.1 }); else if (e === "bounce") a.play("nade_bounce", { at, vary: 0.1 }); else if (e === "land") this.squad.scare(at, 8, NADES.frag.fuse); else if (e === "pop") a.play("smoke_pop", { at }); else if (e === "shoot") a.play("hook_shoot"); else if (e === "bite") { a.play("hook_bite", { at, gain: 1.4 }); this.shake += 0.25; this.snag(at); } else if (e === "mark") { a.play("ui_click", { rate: 0.7, gain: 0.7 }); if (this.steps++ < 3) { this.guided = true; this.hud.tip(this.gadgets.kind === "wall" ? [`Let go of ${this.key("tool")} to raise it there`, `${this.key("fire")} to shoot instead`] : [`${this.key("fire")} to go there`, `${this.key("ads")} to back out`]); } } else if (e === "fade") { a.play("veil", { bus: "ui" }); this.live?.fade(); } else if (e === "through") a.play("through", { bus: "ui" }); else if (e === "blink") { a.play("arrive", { bus: "ui" }); this.player.buckle(LANDING); this.fovKick = Math.max(this.fovKick, 9); this.shake += 0.22; } else if (e === "wall") { a.play("wall_rise", { at, gain: 1.6 }); this.shake += 0.3 * Math.max(0, 1 - at.distanceTo(this.player.pos) / 16); } else if (e === "pulse") { a.play("power_pulse"); this.ring(this.player.pos); this.live?.cue(e); } else a.play("dry", { gain: 0.6 });
  }
  /** `told` when it was the server that said so. */
  private onHurt(h: Hit, told = false) {
    if (this.live && !told) this.live.ouch(h, this.self.hp <= 0);
    const dark = blinds(thrower(h.weapon)?.throws, h.zone === "head"); if (dark) this.hud.paint(inkOf(h.from.id), dark);
    this.self.hitAt = this.now; screen.hurt = Math.min(1, screen.hurt + 0.12 + h.damage / 110); this.shake += 0.5; this.audio.play("hurt", { gain: 0.8 + h.damage / 60 });
    const d = Math.atan2(h.from.pos.x - this.player.pos.x, -(h.from.pos.z - this.player.pos.z)); this.hud.hurtFrom(d + this.player.yaw);
    // in a live run of zombies nobody dies of a hit: the server says they're down
    if (this.self.hp <= 0 && !(this.live && this.zombies)) this.die(h.from, h.weapon, h.zone === "head", h.distance, h.from === this.self ? `<b>That was yours</b><span>${h.weapon}</span>` : `<b>${h.from.name}${this.badge(h.from)}</b><span>${h.weapon}, ${Math.round(h.distance)} m</span>`);
  }
  /** Ends this life. `say` is what it says while you wait for the next. */
  private die(by: Actor, weapon: string, head: boolean, distance: number, say: string) {
    this.gadgets.toss(this.player, true); this.gadgets.rest();
    const own = by === this.self; this.self.alive = false; this.self.deaths++; if (!own) by.kills++; this.score.died(); if (!own && !this.live) this.helped(this.self, by); this.killer = own ? null : by; this.diedAt = own ? null : this.reel.tape.now; if (!own) this.nemesis = by; this.wait.die(this.picking); this.offer(!this.fly.on); this.player.releaseHook(false); this.audio.play("die"); this.audio.clarity(0.25); this.input.release("fire");
    this.hud.deadBy(say); this.point(1, by, this.self, weapon, head, distance);
    if (this.horde) { this.fallen = LAST_LOOK; /* a run is one life */ this.runs.put(this.file, null); }
  }
  /** Pays whoever hurt `v` before `killer` finished them: an assist, or a kill of their own when they did most of it. The feed and the match score stay the killer's. */
  private helped(v: Actor, killer: Actor) {
    const { kills, assists } = v.credit.settle(v, killer);
    for (const [list, kill] of [[kills, true], [assists, false]] as const) for (const { who, weapon, damage } of list) { if (kill) who.kills++; else who.assists++; if (who.human) this.cheer(v as Bot, weapon, kill, damage); }
  }
  /** Your own share of somebody else's kill: a kill's toast and XP when you did most of it, else an assist worth the `damage` you did. */
  private cheer(v: Bot, weapon: string, kill: boolean, damage: number) {
    const had = this.score.xp, rate = this.xpRate(v.real), r = kill ? this.score.helpedKill(weapon, this.player.pos.distanceTo(v.pos), this.now, rate) : null, awards = r ? r.awards : [this.score.assist(damage, rate)];
    const earned = this.score.practice ? 0 : this.score.xp - had;
    if (earned) { this.hud.awards(this.xpLines(awards, r?.chain ?? 0, earned, rate), " XP"); this.onXp(); } else this.hud.awards(this.score.practice ? awards.map((a) => ({ ...a, points: 0 })) : awards);
    if (r?.multi) this.hud.multikill(r.multi.level, r.multi.name);
  }
  private point(team: 0 | 1, k: Actor, v: Actor, gun: string, head: boolean, far: number | null) {
    if (this.live) return; // the server keeps score, and its feed arrives a moment later
    this.hud.kill({ name: k.name, team: k.team, you: k.human }, { name: v.name, team: v.team, you: v.human }, gun, head, k === v ? null : far);
    this.mine = k.human; if (team === 0) this.you++; else this.them++;
    this.settle();
  }
  /** the last kill of the match was yours */ private mine = false; /** seconds of the match still playing out behind the results */ private coda = 0;
  private finish() {
    this.gadgets.still(); screen.veil = null; this.vm.trip = -1; const won = this.live?.rated?.won ?? this.you >= this.them; if (won && this.mine) this.reel.won(); this.audio.play(won ? "win" : "lose"); this.audio.playMusic("menu"); this.audio.clarity(1); this.coda = this.reel.rolling && !this.fly.busy ? AFTER + 0.2 : 0; if (!this.coda) this.clearField();
    const ran = this.horde ? { wave: this.horde.wave, clock: this.horde.clock, kills: this.horde.killed } : this.live?.ended ? { ...this.live.ended, kills: this.you } : null;
    this.setPhase("over", { won: ran ? false : won, you: this.you, them: this.them, score: this.score, time: ran ? ran.clock : this.clock, ...(ran ? { run: { wave: ran.wave, kills: ran.kills } } : {}), ...(this.mode === "ranked" ? { foe: this.squad.enemies[0]?.name, rated: this.live?.rated ?? undefined } : {}) }); document.exitPointerLock?.();
  }
  private clearField() { this.slot = 0; this.hold(); this.vm.pin(null); this.squad.bots.forEach((b) => b.rig.setVisible(false)); }
  private wrap() { if (this.coda <= 0) return; this.coda = 0; this.reel.rest(true); this.clearField(); }
  /** The last kill falls and the smoke clears behind the results, so the clip of it has an ending. Nobody can hurt you any more. */
  private codaFrame(dt: number) {
    this.coda -= dt; this.self.alive = false; const r = this.rifle, p = this.player, scoped = picture(r) && screen.scope > 0.55; this.camera(dt, this.ads * this.ads * (3 - 2 * this.ads), r); this.powder.update(dt); if (this.zombies) watchFrom(this.cam, this.high); this.squad.update(dt); this.bullets.update(dt); this.bells.update(dt); if (this.tolled.length) this.shaken(); this.panes.update(dt); this.stir(dt); this.fixtures.update(dt); this.loose.update(dt); this.cracks.update(dt); this.mess.update(dt); this.punch.update(dt); this.fx.update(dt);
    this.vm.update(dt, this.cam, p, r, this.ads, this.drawn, { x: 0, y: 0 }, false, scoped, this.cant); screen.flash *= Math.exp(-26 * dt); screen.hurt *= Math.exp(-1.7 * dt); this.audio.listen(this.cam.position, this.aimDir()); if (this.coda <= 0) { this.coda = 1; this.wrap(); }
  }

  private onHit(from: Actor, tags: ShotTags, v: Actor, zone: Hit["zone"], p: THREE.Vector3, killed: boolean, dist: number, weapon: string, /** where the hit was going, if that isn't away from whoever dealt it */ way?: THREE.Vector3) {
    if (v.human) return;
    const bot = v as Bot, dir = new THREE.Vector3().subVectors(p, from.pos).setY(0).normalize();
    this.bleed(bot, p, dir, zone === "head", killed);
    if (from.human) this.feel(bot, tags, zone, p, way ?? dir, killed, dist, weapon);
    if (this.coda > 0) return; // the match is over, so a late one only looks good
    if (killed) { this.fell(bot); if (!from.human) { from.kills++; if (!this.live) this.helped(v, from); this.point(from.team, from, v, weapon, zone === "head", dist); } }
    if (!from.human) return;
    this.score.hit(tags, weapon); this.hud.hitmark(zone === "head", killed); this.reel.tape.note("hit", zone === "head", killed);
    // A kill waits for the gun's own crack to pass, so its click and crunch land in the clear. A round that took a while has done the waiting on its way.
    const head = zone === "head", hear = Math.max(0, (head || killed ? 0.1 : 0.03) - (blew(tags.by) ? 0 : this.now - this.shotAt));
    if (!killed) { /* a giant takes a good many where it's soft, so each is a small, dull one of the sound a headshot makes */ if (head && this.builder) this.audio.play("ding", { bus: "ui", delay: hear, gain: 0.4, muffle: 0.45, vary: 0.03, over: "soft" }); else this.audio.hit("mark", hear, head ? 1.5 : 1); return; }
    this.gadgets.reward(); this.self.kills++; if (zone === "head") this.self.heads++; if (!this.live) this.helped(v, this.self);
    const saved = !!bot.target && !bot.target.human && this.now - bot.lastSeen < 1;
    const info = { zone, distance: dist, tags, revenge: this.nemesis === v, saved, weapon }, had = this.score.xp, rate = this.xpRate(bot.real), r = this.score.kill(info, this.now, rate); this.reel.kill({ ...info, tags: { ...tags }, chain: this.score.chained, run: this.score.run }); this.reel.tape.note("kill", weapon, v.name, zone === "head", this.rigs.indexOf(bot.rig), p, from.pos.clone().setY(from.pos.y + 1.5), this.score.chained); if (this.nemesis === v) this.nemesis = null;
    this.audio.dip(hear, head ? 0.35 : 0.45); this.audio.hit(head ? "ding" : "kill", hear); this.felt = performance.now() + hear * 1000;
    const earned = this.score.practice ? 0 : this.score.xp - had;
    if (earned) { this.hud.awards(this.xpLines(r.awards, r.chain, earned, rate), " XP"); this.onXp(); } else this.hud.awards(this.score.practice ? r.awards.map((a) => ({ ...a, points: 0 })) : r.awards); if (r.multi) this.hud.multikill(r.multi.level, r.multi.name); if (r.run) this.hud.runText(`${this.score.run} in a row. ${r.run}.`); else if (r.multi && this.score.run > Math.max(4, r.multi.level)) this.hud.runText(`${this.score.run} in a row`);
    this.point(0, this.self, v, weapon === MOUNTED.name && this.builder && this.seated ? this.builder.gun.name : weapon, zone === "head", dist);
  }

  /** Blood where somebody was hit, `dir` flat along the blow, and a spray off the head for a kill there. */
  private bleed(b: Bot, p: THREE.Vector3, dir: THREE.Vector3, head: boolean, killed: boolean) { if (head && killed) this.fx.headshot(p, dir, SIDES[b.team].glow); else this.fx.body(p, dir); }
  /** A body hitting the ground, a moment after it was killed. */
  private fell(b: Bot) { this.audio.play("bodyfall", { at: b.pos, gain: 1, delay: 0.45, vary: 0.1 }); }
  /** What a hit of yours looks and feels like. Nothing in here changes how the match goes. */
  private feel(b: Bot, { by }: ShotTags, zone: Hit["zone"], p: THREE.Vector3, way: THREE.Vector3, killed: boolean, dist: number, weapon: string) {
    const close = by === "knife" || by === "backstab" || by === "bayonet" || by === "blunt", blast = blew(by), gun = GUNS.find((g) => g.name === weapon), silly = !!gun?.throws || !!gun?.bead, blow = blowOf(zone === "head", killed, close), feel = FEEL[blow];
    this.punch.land(b, p, way, blow, SIDES[b.team].glow, dist, !silly && !blast); if (blast) return;
    this.thump.hit(feel.thump); this.vm.bump(feel.thump); if (close) this.bite.land(feel.thump * 0.08); else if (feel.whack && !silly) this.audio.play(feel.whack[0], { bus: "ui", gain: feel.whack[1], vary: 0.05, over: "whack" });
  }
  /** What your hands are seen doing: a swing hangs a moment where it bites, though it's really over no later. */
  private get drawn(): GunAct { const a = this.act; return a.kind === "swing" || a.kind === "lunge" ? { ...a, t: this.bite.at(a.t) } : a; }

  // ---- up close ----------------------------------------------------------
  /** The swing or thrust under way, which remembers who it has already hit. */
  private swung: Swing<Bot> | null = null;
  /** One look along the arc of a swing: a fan of short rays, nearest body first. Called every frame the arc is open, so whoever walks into it is hit, but only once. */
  private cut(s: Swing<Bot>, now: number) {
    const k = s.k, o = this.player.eyePos(), f = this.aimDir(), found: { b: Bot; point: THREE.Vector3; d: number; zone: Hit["zone"] }[] = [];
    const across = new THREE.Vector3(0, 1, 0), down = new THREE.Vector3(1, 0, 0).applyQuaternion(this.cam.quaternion), rays: THREE.Vector3[] = [];
    for (const y of [0, -1, 1, -0.5, 0.5]) for (const x of [0, -0.22, 0.12]) rays.push(f.clone().applyAxisAngle(down, x).applyAxisAngle(across, THREE.MathUtils.degToRad(y * k.arc)));
    for (const b of this.squad.enemies) { if (!b.alive || b.pos.distanceTo(o) > k.reach + 2 * (breedOf(b)?.scale ?? 1)) continue; for (const r of rays) { const h = b.trace(o, o.clone().addScaledVector(r, k.reach), 0.1); if (h && this.world!.collision.clear(o, h.point)) { found.push({ b, point: h.point, d: h.point.distanceTo(o), zone: h.zone }); break; } } }
    found.sort((a, b) => a.d - b.d);
    for (const { b, point, d, zone } of s.take(found)) {
      const behind = -Math.sin(b.yaw) * (b.pos.x - o.x) - Math.cos(b.yaw) * (b.pos.z - o.z) > 0.35 * Math.hypot(b.pos.x - o.x, b.pos.z - o.z), tags: ShotTags = { ...noTags(), by: behind ? "backstab" : k !== this.knife ? "bayonet" : blunt(k) ? "blunt" : "knife", airborne: this.player.airborne, sliding: this.player.move.at === "slide" };
      const killed = b.hurt({ zone, point, dir: f, damage: behind ? k.back : zone === "head" ? k.head ?? k.front : k.front, from: this.self, weapon: k.name, distance: d, tags }); this.audio.play(k.sound?.hit ?? "knife_hit", { gain: 1.1, vary: 0.06 }); this.onHit(this.self, tags, b, "torso", point, killed, d, k.name);
      this.afterCut(k, b, killed, f);
    }
    // the wall it finds is marked once, a little way in, and not at all if it hit someone
    if (!s.hits && !s.wall && now >= 0.3) { s.wall = true; const w = this.world!.collision.cast(o, f, k.reach * 0.85); const bell = this.bells.meet(o, f, k.reach * 0.85); if (bell) this.rap(bell, f.clone().multiplyScalar(blunt(k) ? 0.14 : 0.05)); const lit = this.fixtures.meet(o, f, Math.min(k.reach * 0.85, (w?.distance ?? 99) + 0.03)); if (lit) this.fixtures.knock(lit.who, lit.point, lit.normal, blunt(k) ? 0.2 : 0.04); const off = this.loose.meet(o, f, Math.min(k.reach * 0.85, (w?.distance ?? 9) + 0.02)); if (off) this.pluck(off, f.clone().multiplyScalar(0.1)); const pane = this.panes.meet(o, f, k.reach * 0.85); if (pane && (!w || w.distance > pane.distance - 0.02)) this.glass(pane.i, pane.point, f.clone().multiplyScalar(blunt(k) ? 0.18 : 0.08), true); if (w) { const thin = !!this.cracks.on(w.point), kind = thin ? "ice" : surfaceOf(w.surface).impact; if (thin) this.cracks.strike(w.point, blunt(k) ? 0.14 : 0.05); this.fx.impact(w.point, w.normal, kind, 0.4); this.audio.play(`hit_${kind}`, { at: w.point, gain: 0.8, vary: 0.12 }); this.shake += 0.15; } }
  }
  /** What a weapon does to somebody it has just hit, besides the damage. The place for a weapon's own trick. */
  private afterCut(k: Knife, b: Bot, killed: boolean, dir: THREE.Vector3) {
    if (k.push && !killed) this.squad.stagger(b, new THREE.Vector3(dir.x, 0, dir.z).normalize().multiplyScalar(k.push));
    if (k.breaks && this.bottle.struck(killed)) { const at = b.chest(new THREE.Vector3()); this.shatter(at, dir); }
  }
  /** A bottle going to pieces on somebody, here or on somebody else's screen. */
  private shatter(at: THREE.Vector3, dir: THREE.Vector3) { this.fx.shatter(at, dir); this.audio.play("bottle_break", { at, gain: 1.2, vary: 0.04 }); }
  /** Puts the arc to work for the frame that has taken the swing from `was` to `now`, if it's open. */
  private chop(was: number, now: number) { const s = this.swung; if (s && this.self.alive && s.live(was, now)) this.cut(s, now); }
  /** `whose` it was decides who it hurts: other people's grenades do their damage from their own screens. */
  private onBlast(kind: NadeId, at: THREE.Vector3, cooked: number, whose: "mine" | "friend" | "foe" = "mine") {
    const n = NADES[kind], from = at.clone().add(new THREE.Vector3(0, 0.3, 0)), world = this.world!.collision, eye = this.player.eyePos(), d = at.distanceTo(eye), seen = world.clear(from, eye);
    if (!this.kept) for (const it of [this.bells, this.loose]) it.blast(at, BELLS[kind], n.radius * 1.4, (p) => world.clear(from, p));
    if (!this.kept) this.cracks.blast(at, BELLS[kind]);
    if (!this.kept && kind !== "stun") this.fixtures.blast(at, n.radius * 0.6, (p) => world.clear(from, p));
    if (!this.kept) for (const b of blown(this.panes.list, at, BELLS[kind], n.radius * 1.4, (p) => world.clear(from, p))) this.glass(b.i, b.point, b.push, whose === "mine");
    if (!this.kept) this.stirs.blast(at, n.radius * 1.2, BELLS[kind] ? 1 : 0);
    if (kind === "stun") {
      this.audio.play("stun", { at, gain: 1.5 }); this.fx.stun(from);
      for (const b of this.squad.enemies) { const h = b.head(new THREE.Vector3()), D = h.distanceTo(from); if (b.alive && D < n.radius && world.clear(from, h)) this.squad.blind(b, 3.6 - 1.6 * (D / n.radius)); }
      if (seen && whose !== "friend" && d < n.radius && this.self.alive) { const facing = THREE.MathUtils.smoothstep(this.aimDir().dot(from.clone().sub(eye).normalize()), -0.25, 0.75), k = (1 - (d / n.radius) * 0.6) * (0.2 + 0.8 * facing); this.hud.blind(k); if (k > 0.4) { this.deaf = k; this.audio.play("ringing", { bus: "ui", vary: 0 }); } }
      return;
    }
    const k = kind === "frag" ? 1 : 0.7; this.fx.explode(at, k); if (!this.kept) this.panes.fling(at, k); this.audio.play(at.distanceTo(this.lens) > 45 ? "blast_far" : "blast", { at, gain: kind === "frag" ? 2 : 1.6, rate: kind === "frag" ? 1 : 1.15, vary: 0.05 }); this.shake += 1.5 * Math.max(0, 1 - d / 26);
    if (!this.live || whose === "mine") for (const c of this.gadgets.walls.blast(at, (m) => blastAt(n, m))) this.live?.chip(c);
    if (d < 7 && this.self.alive) { this.deaf = Math.max(this.deaf, 1 - d / 9); this.audio.play("ringing", { bus: "ui", gain: 1 - d / 8, vary: 0 }); }
    if (whose !== "mine") return;
    const tags: ShotTags = { ...noTags(), by: cooked > 1 ? "cooked" : "blast" };
    for (const b of this.squad.enemies) {
      if (!b.alive) continue; const c = b.chest(new THREE.Vector3()), D = Math.min(c.distanceTo(at), b.pos.distanceTo(at)), damage = blastAt(n, D); if (damage < 1 || !(world.clear(from, c) || world.clear(from, b.head(new THREE.Vector3())))) continue;
      const dir = c.clone().sub(at).normalize(); dir.y += 0.5; const killed = b.hurt({ zone: "torso", point: c, dir, damage, from: this.self, weapon: n.name, distance: d, tags }); this.onHit(this.self, tags, b, "torso", c, killed, c.distanceTo(eye), n.name, dir);
    }
    const own = blastAt(n, d) * 0.75; if (own > 1 && seen && this.self.alive) this.self.hurt({ zone: "torso", point: eye, dir: eye.clone().sub(at).normalize(), damage: own, from: this.self, weapon: n.name, distance: d, tags });
  }
  /** Bots' frags lying about, which blink so you can see one in time to leave. */
  private fizz = new Map<string, { pos: THREE.Vector3; vel: THREE.Vector3; t: number }>();
  /** A person's pin was heard when they pulled it. A bot may throw without, so its is heard now. */
  private lobbed(key: string, b: Bot | undefined, kind: NadeId, p: THREE.Vector3, v: THREE.Vector3) { this.gadgets.foreign(key, kind, p.clone(), v.clone()); if (!b) return; if (!b.real) this.audio.play("pin", { at: p, gain: 2 }); if (b.team === 1 && NADES[kind].damage) this.fizz.set(key, { pos: p.clone(), vel: v.clone(), t: 0 }); }
  /** A bot's grenade went off. Only you can say what it did to you. */
  private landed(key: string, b: Bot, kind: NadeId, at: THREE.Vector3, damage: number) {
    this.fizz.delete(key); this.gadgets.foreignBurst(key, kind, at); if (kind === "smoke") return; this.onBlast(kind, at, 0, b.team ? "foe" : "friend");
    const eye = this.player.eyePos(), chest = this.self.chest(new THREE.Vector3()), n = NADES[kind], d = Math.min(at.distanceTo(chest), at.distanceTo(this.player.pos)), hit = damage * Math.max(0, 1 - d / n.radius), from = at.clone().add(new THREE.Vector3(0, 0.3, 0));
    if (b.team === 1 && hit > 1 && this.self.alive && (this.world!.collision.clear(from, eye) || this.world!.collision.clear(from, chest))) this.self.hurt({ zone: "torso", point: eye, dir: eye.clone().sub(at).normalize(), damage: hit, from: b, weapon: n.name, distance: d, tags: noTags() });
  }
  /** Which giant has hold of you, if one does. */
  private get captor(): Bot | null { if (this.zombies && this.self.alive) for (const b of this.squad.bots) { const a = b.alive ? standOf(b)?.act : null; if (a?.kind === "hold" && a.who === this.self.id) return b; } return null; }
  private gripped = 0;
  /** In a giant's fist you go where it goes, until a blade takes the hand off. */
  private squeezed(dt: number) {
    const b = this.captor, breed = b && breedOf(b); if (!b || !breed) { this.gripped = 0; return; } const p = this.player; if (!this.gripped) { p.releaseHook(false); this.hud.runText(`Caught! ${this.key("melee")} cuts you free`); this.shake += 0.8; } this.gripped += dt;
    fist(b, standOf(b)!.act!.side, breed, p.pos); p.pos.y -= 1; p.vel.set(0, 0, 0); this.shake = Math.max(this.shake, 0.12);
  }
  /** What you hang off has died: you're thrown clear before it goes over. */
  private dropped() { const m = this.player.move, on = this.gadgets.held?.on; if (m.at === "hook" && m.hung !== undefined && !this.squad.bots.some((b) => b.id === on && b.alive)) this.player.releaseHook(true, true); }
  /** A cut from inside the fist can't miss the wrist. */
  private cutFree() { const b = this.captor, breed = b && breedOf(b); if (!b || !breed) return; const wrist = b.rig.j[standOf(b)!.act!.side ? "wrR" : "wrL"].clone(), k = this.knife; b.hurt({ zone: "head", point: wrist, dir: this.aimDir(), damage: k.front, from: this.self, weapon: k.name, distance: 1, tags: { ...noTags(), by: "knife" } }); this.audio.play(k.sound?.hit ?? "knife_hit", { gain: 1.4 }); }
  private startCut() { const k = this.knife; if (!canSwing(k, this.bottle)) return; this.cutFree(); this.act = { kind: "swing", t: 0, n: this.cuts++ }; this.did("swing"); this.swung = new Swing(k); this.cool = k.swing; this.trigger = 0; this.audio.play(k.sound?.swing ?? "knife_swing", { vary: 0.08, rate: k.sound ? 1 : 0.5 / k.swing > 1.5 ? 1.2 : 1 }); }
  /** Bringing up a fresh bottle to drink and flip round. */
  private startDrink() { this.act = { kind: "reload", t: 0, warm: false }; this.trigger = 0; this.cool = 0; this.did("swig"); }
  /** Tells everyone else what your hands just started on. */
  /** How the reload you're in began, and what everybody else is told of it. */ private began: Start = { had: 0, from: 0, full: null };
  private did(d: Deed) { if (!this.kept) this.squad.did(this.self, d, d === "reload" ? this.began : { had: this.ammo[this.slot]!, from: 0, full: null }); }
  /** The broken neck flung away: a swish as it leaves the hand, and a moment later it smashes on whatever it hits off to your right, or the ground past it. */
  private litter() {
    const p = this.player, eye = p.eyePos(), way = new THREE.Vector3(Math.cos(p.yaw) * 0.8 - Math.sin(p.yaw) * 0.6, -0.15, -Math.sin(p.yaw) * 0.8 - Math.cos(p.yaw) * 0.6).normalize(), hit = this.world!.collision.cast(eye, way, 8);
    const spot = hit ? hit.point.clone().addScaledVector(way, -0.1) : eye.clone().addScaledVector(way, 7).setY(p.pos.y + 0.05);
    this.audio.play("hammer_swing", { gain: 0.35, vary: 0.06 }); this.shake += 0.15;
    this.audio.play("bottle_break", { at: spot, delay: smashAfter(spot.distanceTo(eye)), gain: 0.65, muffle: 0.3, vary: 0.06 });
  }
  /** The drink and the flip, which the bottle is whole again at the end of. */
  private drinking(a: Extract<GunAct, { kind: "reload" }>, dt: number) {
    const was = a.t, at = (k: number) => was < k && a.t >= k; a.t += dt / this.gun.reload;
    if (at(SWIG.toss) && !this.bottle.whole) this.litter();
    swigged(was, a.t, this.clank);
    if (this.bottle.drank(was, a.t)) this.audio.play("bottle_catch", { vary: 0.03 });
    if (a.t >= 1) this.act = { kind: "idle" };
  }
  /** A blade is on its way, and nothing else happens until it's done. */
  private get cutting() { return this.act.kind === "swing" || this.act.kind === "lunge"; }
  /** Pulling pins, counting down and letting go. */
  private grenades(live: boolean) {
    const g = this.gadgets, i = this.input;
    for (const [key, kind] of [["nade", this.outfit.nade], ["smoke", this.outfit.smoke ? "smoke" : null]] as const) if (i.take(key) && kind && live && !g.busy && !this.cutting && (kind === "drink" ? g.drink(this.player) : g.pull(kind, this.player))) { this.did(kind); this.cookKey = key; if (this.act.kind === "reload") this.act = { kind: "idle" }; this.pendingBolt = 0; }
    if (g.cooking && live) { const t = g.cooking.t; if (!i.down.has(this.cookKey) && t > 0.17) { this.hear({ kind: "throw", cooked: t }); g.toss(this.player); } else if (NADES[g.cooking.kind].damage && Math.floor(t) !== Math.floor(this.cookedTo) && t >= 1) this.audio.play("tick", { bus: "ui", rate: 0.8 + t * 0.12, vary: 0 }); this.cookedTo = t; }
    const held = g.cooking?.kind ?? (g.sipping === null ? null : "drink"); this.vm.pin(held); this.vm.sip = g.sipping === null ? -1 : g.sipping / DRINK.sip; this.vm.calls = g.mark?.to === "wall" ? 0 : g.hauled < HAUL ? g.hauled : null; this.reel.tape.pin(held);
  }
  private cookedTo = 0;
  /** Puts in everybody else's left hand whatever they have hold of. */
  private palms() {
    for (const b of this.squad.bots) { const w = b.alive ? b.manner.palm : null, hand = b.rig.palm; if (hand.userData.w === w) continue; hand.userData.w = w; hand.clear(); if (w) void loadGear("actor").then((g) => { if (hand.userData.w === w) hand.add(g.nade(w)); }); }
  }

  // ---- shooting ----------------------------------------------------------
  /** Which way a round leaves: somewhere within `wide` degrees of your aim, and tilted up to be true at the range the sights are set for. */
  private leaves(wide: number, r: Flight & Pick<Rifle, "pellets">) {
    const d = scatter(this.aimDir(), wide);
    if (this.kept) this.range!.hit(this.player.eyePos().sub(this.player.pos), r.pellets ? fan(d, r.pellets) : [d]);
    return zeroed(d, new THREE.Vector3(1, 0, 0).applyQuaternion(this.cam.quaternion), r);
  }
  private fire() {
    this.shotAt = this.now;
    const base = this.rifle, { gun: r, spent } = shotOf(base, this.volleys[this.slot]!, this.ammo[this.slot]!), p = this.player, o = p.eyePos(), braced = this.braced(r), scoped = aimed(this.ads, braced), fast = r.auto, d = this.leaves(scoped ? this.recoil.heat + (r.flint?.wander ?? 0) : this.spread(), r);
    this.hear({ kind: "shot", scoped });
    const tags: ShotTags = { ...noTags(), scoped: scoped || r.scope === "none" || !!fast, sinceScoped: r.scope === "none" || fast ? 9 : this.now - this.fullAt, airborne: p.airborne, sliding: p.move.at === "slide" };
    const tube = scoped && picture(r), mz = tube ? o.clone().addScaledVector(d, 0.9).add(new THREE.Vector3(0, -0.09, 0)) : this.vm.muzzle.clone();
    if (!this.kept) { this.bullets.fire({ origin: o, muzzle: mz, dir: d, speed: r.velocity, drop: r.drop, power: r.power, from: this.self, gun: this.builder?.loaded(r) ?? r, /* a near miss counts for a shot you lined up, not for a spray that climbed past an ear or a stray pellet */ slack: r.throws ? r.throws.girth : fast || r.pellets || r.bead ? 0 : forgiven(this.mode, this.level), tags, color: 0xffffff, light: !!fast || !!r.pellets, ...(r.throws ? { thrown: this.toss(this.self, r) } : r.tracker ? { trace: this.tracker.follow(mz, d) } : {}) }); this.reel.tape.note("shot", mz, d, r.velocity, r.drop, !r.pellets && !r.throws && !r.bead); this.live?.shot(o, d, r, this.endless(base) ? this.ammo[this.slot]! : this.ammo[this.slot]! - spent); /* a firework isn't meant to hit anybody, so it can't miss */ if (r.throws?.what !== "firework") this.score.shot(r.name); if (this.score.shots < 2) this.hud.tip([]); /* the tips cover the fight */ }
    const kick = kickOf(r, braced), /* how much a big round throws you about is up to the shake setting */ much = Math.min(1, this.settings.shake), up = lift(r, much), move = this.recoil.shot(r, kick, scoped, much); if (!this.endless(base)) this.ammo[this.slot]! -= spent;
    // carry the part of a frame that was left over, or the rate would depend on the frame rate
    this.cool = r.cycle + (fast ? THREE.MathUtils.clamp(this.cool, -0.017, 0) : 0);
    if (fast) {
      if (this.burst > 0 && --this.burst === 0) this.cool = fast.pause ?? r.cycle;
      // some of the climb comes back by itself; the rest is yours to pull down
      const deg = Math.PI / 180; p.pitch = Math.min(1.54, p.pitch + move.up * deg); p.yaw -= move.right * deg;
      this.vm.kick(kick * 0.6, this.ads); this.shake += 0.16 * kick; this.fovKick = Math.max(this.fovKick, kick); screen.flash = Math.max(screen.flash, r.suppressed ? 0.02 : 0.08);
    } else { this.vm.kick(kick * (r.handgun ? 0.55 : 1), this.ads); this.shake += 0.32 * kick * up; this.fovKick = 1.9 * kick * up; screen.flash = r.bead || r.throws ? 0 : r.suppressed ? 0.08 : 0.5; }
    if (r.throws) this.whoosh(r.throws.what, this.self, mz, d); else if (!r.bead) this.fx.muzzle(mz, d, (tube ? 0.16 : r.handgun ? 0.44 + r.kick * 0.4 : fast ? 0.45 : 0.75 + r.kick * 0.35) * (r.suppressed ? 0.18 : 1)); if (r.suppressed && !r.bead && !r.throws) this.audio.play("shot_quiet", { gain: 2, rate: r.sound.pitch * (1.12 - r.sound.low * 0.12), vary: 0.03, ...(fast ? { over: "you" } : {}) }); else { const ring = this.roomOf(r); this.audio.play(r.sound.shot, { rate: r.sound.pitch, vary: 0.018, ring, crack: r.bead || r.throws ? 0 : CRACK, ...(fast ? { over: "you" } : {}) }); this.stack(r, { ring }); }
    if (r.blow && !r.suppressed) this.fx.billow(mz, d, r.blow.dust);
    if (manual(r)) { if (this.ammo[this.slot]! > 0) this.pendingBolt = BEAT; } else if (r.action !== "single" && r.action !== "break") { this.act = { kind: "bolt", t: 0 }; if (!r.throws) this.eject(); }
    if (r.flint) this.smoulder(mz, d);
    if (!this.kept) this.squad.heard(this.self, o, d, earshot(r, r.suppressed), r.cycle);
  }
  /** The flint comes down and the pan flashes. The shot itself follows, along whatever you're aiming at by then. */
  private strike() { this.trigger = 0; this.cool = this.rifle.flint!.hang; this.act = { kind: "idle" }; this.fx.pan(this.vm.pan); this.audio.play("flint", { vary: 0.03 }); }
  /** What black powder leaves behind it. On the range it would only hide the target. */
  private smoulder(at: THREE.Vector3, d: THREE.Vector3) { if (!this.kept) this.powder.puff(at, d); }
  /** You were still ramming. */
  private launch() {
    this.shotAt = this.now;
    const r = this.rifle, p = this.player, o = p.eyePos(), d = this.leaves(this.spread(), RAMROD), mz = this.vm.muzzle.clone(); this.vm.kick(r.kick * 0.8, 0); this.shake += 0.5; this.fovKick = 2.4; screen.flash = 0.35; this.cool = r.cycle;
    this.fx.muzzle(mz, d, 1); this.audio.play(r.sound.shot, { rate: 1.12, vary: 0.018 }); this.audio.play("rod_fly", { vary: 0.05 }); this.smoulder(mz, d); if (this.kept) return;
    this.bullets.fire({ origin: o, muzzle: mz, dir: d, speed: RAMROD.velocity, drop: RAMROD.drop, power: RAMROD.power, from: this.self, gun: RAMROD, slack: forgiven(this.mode, this.level), tags: { ...noTags(), by: "ramrod", airborne: p.airborne, sliding: p.move.at === "slide" }, color: 0, thrown: this.rod() });
    this.live?.shot(o, d, RAMROD, this.ammo[this.slot]!); this.squad.heard(this.self, o, d, earshot(r, false), r.cycle);
  }
  // ---- silly guns ---------------------------------------------------------
  /** Everyone a firework has caught, and whether it was one of yours, so you see them through walls. */
  private lit = new Map<Actor, { until: number; ours: boolean; ink: number }>();
  private whoosh(what: Throw["what"], from: Actor, at: THREE.Vector3, d: THREE.Vector3) { this.mess.cough(what, at, d); if (what === "firework") this.audio.play("whistle", { ...(from === this.self ? {} : { at: at.clone().addScaledVector(d, 12) }), delay: 0.05, vary: 0.05, over: `rocket${from.id}` }); }
  /** What a silly gun throws. Yours does its work where it lands. Anyone else's is only something to watch, until word comes of where it landed on their screen. */
  private toss(from: Actor, r: Rifle): Thrown {
    return { at: this.mess.fly(r.throws!.what, inkOf(from.id)), stick: (p, _, { n, who }) => { if (from !== this.self) return; this.live?.splat(r.id, p, n, who?.id ?? 0); this.splat(r, from, p, n, who); } };
  }
  private splat(r: Rifle, from: Actor, p: THREE.Vector3, n: THREE.Vector3, on: Actor | null) {
    const t = r.throws!, ink = inkOf(from.id), mine = from === this.self, near = caught(t, p, n, [...this.squad.bots.filter((b) => b.team !== from.team), ...(from.team || (mine && t.what === "potato") ? [this.self] : [])], this.world!.collision);
    if (t.what === "paint") { this.mess.splat(p, n, ink, on); this.audio.play("paint_hit", { at: p, gain: 1.5, vary: 0.1 }); return; }
    if (t.what === "potato") {
      this.mess.mash(p, n, on); this.audio.play("potato_hit", { at: p, gain: 2, vary: 0.06 });
      for (const { who, near: k, push } of near) if (who === this.self) { this.player.knock(push.multiplyScalar(SHOVE * k), HOP); this.shake += 1.3 * k; } else { this.squad.stagger(who as Bot, push.multiplyScalar(SHOVE * k)); (who as Bot).flinch = 1; }
      return;
    }
    this.mess.burst(p, n, ink); this.audio.play("firework_burst", { at: p, gain: 2.2, vary: 0.05, over: `rocket${from.id}` }); this.shake += 0.5 * Math.max(0, 1 - p.distanceTo(this.player.pos) / 12); if (!mine) return;
    const eye = this.player.eyePos(); near.forEach(({ who, near: k, push }, bodies) => { const c = who.chest(new THREE.Vector3()), tags: ShotTags = { ...noTags(), by: "firework", bodies }, distance = c.distanceTo(eye), killed = who.hurt({ zone: "torso", point: c, dir: push, damage: r.damage.torso * k, from, weapon: r.name, distance, tags }); this.onHit(from, tags, who, "torso", c, killed, distance, r.name, push); });
    if (!this.live) this.light(near.map((c) => c.who), from, t.glow); // in a live game the server says who
  }
  private light(all: Actor[], from: Actor, glow: number) { for (const who of all) { if (!who.alive) continue; this.lit.set(who, { until: this.now + glow, ours: from.team === 0, ink: inkOf(from.id) }); if (who === this.self) this.hud.runText("You're sparkling. They can see you through walls"); } }
  /** A ramrod that rings where it lands. */
  private rod(): Thrown { const rod = this.fx.rod(); return { at: rod.at, stick: (p, d, on) => { rod.stick(p, d, on); this.audio.play("rod_land", { at: p, gain: 1.6, vary: 0.04 }); } }; }
  /** Bipod down: still and on the ground, and crouched or resting it on a ledge in front of you. */
  private braced(r: Rifle = this.rifle) { const p = this.player; return p.move.at === "ground" && bracing(r, this.gait(), p.bodyHeight < 1.3, () => this.sill()); }
  /** Whether there's a ledge in front to rest a bipod on. The gun, its legs, the sight and the shot all ask in the same frame, so it's looked for once a frame. */
  private sill() { if (this.silled.at !== this.now) this.silled = { at: this.now, on: ledged(this.world!.collision, this.player.eyePos(), this.aimDir(), this.player.pos.y) }; return this.silled.on; }
  private silled = { at: -1, on: false };
  private gait() { const p = this.player; return { airborne: p.airborne, sliding: p.move.at === "slide", speed: p.speed }; }
  /** Somebody else's hands, heard from where they stand: a cut or a thrust as it starts, and a pin as it's pulled. */
  private theirDeed(b: Bot, d: Deed) {
    if (b.pos.distanceTo(this.ear) > HANDS_HEARD) return; if (d in NADES) { this.onCue("pin", b.pos, b.team === 1); return; }
    const g = b.gun, k = d === "lunge" ? g.flint?.bayonet : d === "swing" ? g.blade : undefined; if (!k) return;
    this.audio.play(d === "lunge" ? "knife_swing" : k.sound?.swing ?? "knife_swing", { at: b.pos.clone(), gain: b.team === 1 ? 1.2 : 0.7, vary: 0.08, rate: d === "lunge" ? 0.8 : k.sound ? 1 : 0.5 / k.swing > 1.5 ? 1.2 : 1 });
  }
  /** Whose hands `theirs` is heard from. */
  private working: Bot | null = null;
  private theirs: Play = (cue, o) => { const b = this.working!; this.audio.play(cue, { ...o, at: b.pos.clone(), gain: (o?.gain ?? 1) * (b.team === 1 ? 1.2 : 0.7) }); };
  /** Somebody else's reload, bolt or drink, from share `was` to share `t` of it, heard as yours would be. */
  private theirHands(b: Bot, act: Act, was: number, t: number) {
    if (b.pos.distanceTo(this.ear) > HANDS_HEARD) return; this.working = b; const g = b.gun;
    if (act === "sip") { for (const [k, e] of SIP) if (was < k && t >= k) this.theirs(e === "crack" ? "can_crack" : "can_gulp", { gain: e === "crack" ? 0.9 : 0.8 }); }
    else if (act === "reload" && g.blade) { swigged(was, t, this.theirs); if (was < SWIG.catch && t >= SWIG.catch) this.theirs("bottle_catch", { vary: 0.03 }); }
    else if (act === "reload" || act === "bolt") { clatter(g, b.held.parts, act, was, t, b.manner.start, this.theirs, NOWHERE); }
  }
  /** Your own gun's working, heard as it goes. */
  private clank: Play = (cue, o) => this.audio.play(cue, o); private ejector = () => this.eject();
  private eject() { const fast = !!this.rifle.auto, v = new THREE.Vector3((fast ? 3.2 : 1.5) + Math.random(), 1.7 + Math.random() * 0.8, fast ? -0.6 : 0.5).applyQuaternion(this.cam.quaternion).add(this.player.vel), big = this.rifle.id === PISTOL.id ? 0 : this.rifle.kick * (this.rifle.handgun ? 0.2 : 1); this.fx.bit(this.rifle.pellets ? 3 : 0, this.vm.eject, v, this.rifle.pellets ? new THREE.Vector3(0.022, 0.065, 0.022) : new THREE.Vector3(0.011 + big * 0.003, 0.03 + big * 0.022, 0.011 + big * 0.003).multiplyScalar(fast ? 0.5 : 1), 5); }
  spread(braced = this.braced()) { return spreadOf(this.rifle, this.gait(), this.ads, this.recoil.heat, braced); }
  /** What the HUD shows of how the gun sits: braced or not, and how far a shot can go off. */
  private sight() { const braced = this.braced(); return { braced, trueFrom: trueFrom(braced), spread: this.spread(braced) }; }
  private aimDir() { return new THREE.Vector3(0, 0, -1).applyQuaternion(this.cam.quaternion); }

  private guns(dt: number) {
    const i = this.input, r = this.rifle, live = this.self.alive && !this.fly.busy && !this.seated && !this.guiding; /* at a gun, the trigger is that gun's */ this.cool -= dt; this.trigger -= dt; this.recoil.cool(dt); if (!i.down.has("fire") && this.cool < -0.12) this.recoil.string = 0; const fresh = i.take("fire") && !this.fly.busy; if (fresh) this.trigger = 0.16;
    const lock = this.locks[this.slot]!; if (!live) lock.douse();
    if (lock.lit) { i.keep("melee", "primary", "secondary", "knife"); this.trigger = 0; const out = lock.burn(dt); if (out === "ball") this.fire(); else if (out) this.launch(); return; }
    const cooking = this.gadgets.busy, stab = i.take("melee"), ask = i.take("primary") ? 0 : i.take("secondary") ? 1 : i.take("knife") ? (this.slot === 2 && this.back === null ? this.lastGun : 2) : i.wheel && this.ads < 0.2 ? (this.slot === 0 ? 1 : 0) : this.slot, want = this.outfit.bare[ask] ? this.slot : ask;
    if (live && stab && r.flint && !cooking && !this.cutting) { this.act = { kind: "lunge", t: 0 }; this.did("lunge"); this.swung = new Swing(r.flint.bayonet); this.cool = r.flint.bayonet.swing; this.trigger = this.ads = 0; this.audio.play("knife_swing", { vary: 0.06, rate: 0.8 }); }
    else if (live && stab && !this.outfit.bare[2] && !cooking && !this.cutting && this.cool <= (this.slot === 2 ? 0 : 9) && (this.slot === 2 || canSwing(this.knife, this.bottle))) { if (this.slot !== 2) { this.back = this.slot; this.bring(2); } this.startCut(); }
    if (live && want !== this.slot && !(this.back !== null && want === 2) && !this.cutting) { if (this.act.kind === "reload" && this.slot !== 2 && this.act.t >= loads(r).seat && this.act.t < 1) this.hear({ kind: "cancel" }); if (this.slot !== 2) this.lastGun = this.slot; this.back = null; this.act = { kind: "draw", t: 0 }; this.cool = 0; this.bring(want); this.audio.play(want === 2 ? "knife_draw" : "draw"); return; }
    if (this.ads > 0.5 && i.wheel && r.zoom[0] !== r.zoom[1]) { const z = i.wheel < 0 ? 1 : 0; if (z !== this.zooms[this.slot]) { this.zooms[this.slot] = z; this.audio.play("zoom"); this.hear({ kind: "zoom" }); } }
    if (this.pendingBolt > 0) { this.pendingBolt -= dt; if (this.pendingBolt <= 0) this.act = { kind: "bolt", t: 0 }; }
    const a = this.act;
    if (this.slot === 2 && a.kind === "reload") this.drinking(a, dt);
    else if (a.kind !== "idle") {
      const dur = a.kind === "draw" ? (this.slot === 2 ? 0.3 : drawTime(r)) : a.kind === "swing" ? this.knife.swing : a.kind === "lunge" ? r.flint!.bayonet.swing : a.kind === "reload" ? r.reload : boltTime(r), was = a.t; a.t += dt / dur; const at = (k: number) => was < k && a.t >= k;
      // they run in a few at a time, and you can shoot with whatever is in there; once it's full the pouring is done
      const to = a.t; if (a.kind === "reload" && r.action === "lever") { const p = pour(r.mag, this.ammo[this.slot]!, was, to); if (p.more) { this.ammo[this.slot] = Math.min(r.mag, this.ammo[this.slot]! + p.more); a.warm = true; } if (p.end !== null) { this.began.full = p.end; a.t = Math.max(a.t, POUR[1]); } }
      if (a.kind === "bolt" || a.kind === "reload") clatter(r, this.held.parts, a.kind, was, to, this.began, this.clank, this.ejector);
      if (a.kind === "reload" && r.flint) { if (at(loads(r).seat)) this.ammo[this.slot] = r.mag; lock.drill(a.t); }
      else if (a.kind === "reload" && r.action !== "lever" && at(SEAT)) this.ammo[this.slot] = r.mag;
      if (a.kind === "swing" || a.kind === "lunge") this.chop(was, a.t);
      if (a.t >= 1) {
        this.act = { kind: "idle" };
        // still holding the key when a quick cut or a bayonet thrust is over: the knife stays out
        const quick = a.kind === "lunge" || (a.kind === "swing" && this.back !== null);
        if (quick && i.down.has("melee")) {
          this.lastGun = this.back ?? this.lastGun; this.back = null; this.cool = 0;
          if (this.slot !== 2) { this.lastGun = this.slot; this.act = { kind: "draw", t: 0 }; this.bring(2); this.audio.play("knife_draw"); }
        } else if (quick && this.back !== null) { const to = this.back; this.back = null; this.cool = 0; this.act = { kind: "draw", t: 0.25 }; this.bring(to); }
      }
    }
    if (!live) { this.burst = 0; return; }
    if (this.slot === 2) {
      // a broken bottle is drunk down and replaced as soon as the swing that broke it is over; a whole one is swung
      i.take("reload"); const free = this.back === null && this.act.kind === "idle" && !cooking;
      if (free && !canSwing(this.knife, this.bottle)) this.startDrink();
      else if (free && canSwing(this.knife, this.bottle) && (this.trigger > 0 || i.down.has("fire")) && this.cool <= 0) { this.startCut(); this.chop(0, 0); }
      return;
    }
    const empty = this.ammo[this.slot]! <= 0;
    if ((i.take("reload") || (empty && this.cool < EARLY)) && !cooking && !this.cutting && this.act.kind !== "reload" && this.act.kind !== "draw" && (this.ammo[this.slot]! < r.mag || this.endless(r))) { this.began = { had: this.ammo[this.slot]!, from: r.flint ? lock.from : 0, full: null }; /* a break-action lies open the whole time, and can't be fired */ this.act = { kind: "reload", t: this.began.from, warm: chambered(r, this.began.had) }; this.pendingBolt = 0; this.trigger = 0; this.did("reload"); }
    // A reload stops for a fresh pull of the trigger. Fire held from before doesn't count, or you could never reload mid-spray.
    const load = this.act.kind === "reload" ? this.act : null, { ready } = loads(r);
    if (r.flint && load && load.t < ready && !cooking && lock.pull(load.t, fresh, r.flint.hang)) { this.strike(); return; }
    const busy = cooking || this.cutting || this.act.kind === "draw" || (!!load && !canShoot(load.t, load.warm, ready)), held = this.trigger > 0 || (!(load && load.t < ready) && i.down.has("fire") && !manual(r) && r.action !== "single" && r.action !== "break" && !r.handgun);
    if (busy || empty) this.burst = 0; else if (r.auto?.burst && !this.burst && held && this.cool <= 0) this.burst = r.auto.burst;
    const pull = held || this.burst > 0;
    if (pull && !busy && this.cool <= 0 && !empty) { this.trigger = 0; if (this.act.kind === "reload") this.act = { kind: "idle" }; if (r.flint) { lock.pull(null, true, r.flint.hang); this.strike(); } else this.fire(); } else if (this.trigger > 0 && empty && /* it's always loading its next one */ r.action !== "single") { this.trigger = 0; this.audio.play("dry"); }
  }

  // ---- graphics ----------------------------------------------------------
  /** works out the best picture this computer keeps up with, round anything you've picked yourself. Null when Auto is off */ private tuner: Autotune | null = null; private computer = ""; private turning = false; private timed = 0; /** what it changed, to tell you once you're back on your feet */ private changed = "";
  /** What Auto knows about this computer so far, and whether any of it is saved. */
  get tuned() { return this.tuner && { ...this.tuner.found, saved: !!tunedFor(this.settings, this.computer) }; }
  /** Picks up what the settings say about graphics: your own levels, or Auto from wherever it had got to on this computer. */
  retune() {
    const s = this.settings; this.computer = this.pipe.computer; this.changed = "";
    this.tuner = tunerFor(s, this.computer, (sharp) => this.pipe.dots(sharp), () => saveSettings(s)); void this.pipe.setGraphics(s.graphics);
  }
  /** Auto starts over on this computer, from High and whatever you picked. */
  forget() { delete this.settings.tuned[this.computer]; this.retune(); }
  private tune(raw: number) {
    const t = this.tuner, card = this.pipe.clock.read(); if (!t) return; if (card !== null) t.card(card);
    const still = this.pipe.held || !!this.show || !!this.bench, playing = !still && this.phase === "playing" && this.self.alive && !this.fly.busy && this.pace === 1 && !document.hidden && document.hasFocus();
    if (playing && this.changed) { this.hud.tuned(this.changed); this.changed = ""; }
    t.frame(raw, playing); if (playing && t.curious && ++this.timed % 12 === 0) this.pipe.clock.ask();
    const next = t.next; if (!next || this.turning) return;
    // the picture stands still for a moment, so it waits until you're dead or not playing. More to draw waits until the match is over
    const calm = () => t === this.tuner && !this.pipe.held && !this.show && !this.bench && (this.phase === "menu" || (this.phase === "over" && !this.coda) || (!next.up && (this.phase === "paused" || (this.phase === "playing" && !this.self.alive && !this.watching && !this.fly.busy))));
    if (!calm()) return; this.turning = true;
    void this.pipe.setGraphics(next.graphics, calm).then((done) => {
      if (!done || t !== this.tuner) return; t.made(); this.settings.graphics = next.graphics;
      this.changed = next.gaveUp ? "Lower graphics didn't make it any smoother, so they're back up." : `Graphics are now ${describe(next.graphics)}, ${next.up ? "since there was room for more" : "to run smoother"}. Change it in Settings.`;
    }).finally(() => { this.turning = false; });
  }

  // ---- frame -------------------------------------------------------------
  frame(raw: number) {
    if (!this.world) return;
    this.hud.fps(raw, this.settings.fps); this.tune(raw);
    this.secs = Math.min(0.05, raw); const real = this.secs * this.pace; this.now += real; if (this.phase === "playing" || this.coda > 0) this.reel.tick(real); shared.uTime.value += real;
    // running dry shouldn't cost you a streak, but only once a kill, or you could reload forever to keep it. Topping up is your own choice
    if (this.phase === "paused" && this.live) this.wait.pass(real);
    if (this.phase === "paused" && !this.live) this.score.hold(real); else if (this.act.kind === "reload" && !this.act.warm) this.score.hold(real, this.rifle.reload);
    if (raw > 0 && raw < 0.5) { this.frames.push(raw); if (this.frames.length > 240) this.frames.shift(); }
    this.cam.aspect = innerWidth / innerHeight;
    if (this.bench) this.wrap(); if (this.show) { if (this.live && this.phase === "paused") this.squad.update(real); this.show(real); this.input.endFrame(); return; }
    if (this.phase === "over" && this.coda > 0) this.codaFrame(real); else if (this.phase === "menu" || this.phase === "over" || (this.bench && this.phase === "paused")) this.menuFrame(real); else if (this.dismiss(), this.phase === "playing") { this.unshown = null; this.tendCounter(); if (this.gaze) this.gazeFrame(this.secs); else this.playFrame(real); } else { if (this.live) this.squad.update(real); this.pausedFrame(real); }
    if (this.phase === "playing" || this.coda > 0) this.jot(); this.world!.belfry.show(this.bells); this.world!.glazing.show(this.panes); this.stirs.show(this.cam.position); this.world!.fittings.show(this.fixtures, this.loose); this.world!.looseDrawn.show(this.loose); this.world!.cracksDrawn.show(this.cracks); this.pipe.setFlash(this.fx.flash.position, this.fx.flash.intensity); if (this.watching) this.killcam.draw(this.cam.aspect, this.actors); else this.pipe.render(this.scene, this.cam, this.cam.position); this.hud.root.toggleAttribute("data-killcam", this.watching); this.input.endFrame();
  }
  private overKill(markers: Marker[]) { const you = this.watching && this.killcam.you; return you ? { markers: [{ pos: you.pos, alpha: 1, self: true }], markCam: you.cam } : { markers: this.watching ? [] : markers }; }
  /** The kill is playing again, in place of the match. */
  private get watching() { return this.killcam.on && this.phase === "playing" && !this.self.alive && !this.fly.busy; }
  /** The match is still playing out behind the results. */
  get winding() { return this.coda > 0; }
  /** Everything of the match's that a clip would have in its way. */
  get actors(): THREE.Object3D[] { return [...(this.sandbox ? [this.sandbox.group] : []), this.vm.root, this.fx.group, this.mess.group, this.tethers.group, this.gadgets.group, this.shades.group, ...this.rigs.flatMap((r) => [r.root, r.gun, r.palm]), ...(this.cast ? [this.cast.rig.root, this.cast.rig.gun] : [])]; }
  /** Draws something else in place of the game, such as a clip, for as long as it's set. */
  show: ((dt: number) => void) | null = null;
  /** Writes down what this frame was made of, so it can be played again. */
  private jot() {
    const { player: p, cam, drawn: a, reel, vm } = this, m = p.move, r = this.rifle, alive = this.self.alive, hook = this.gadgets.end, spot = this.gadgets.goal, lock = vm.lock, { x: pitch, y: yaw, z: roll } = cam.rotation;
    for (const c of this.gadgets.cans) reel.tape.note("can", c.n, c.kind, c.mesh.position, c.mesh.rotation.x, c.mesh.rotation.z);
    reel.frame({
      cx: cam.position.x, cy: cam.position.y, cz: cam.position.z, pitch, yaw, roll, fov: cam.fov, x: p.pos.x, y: p.pos.y, z: p.pos.z, vx: p.vel.x, vy: p.vel.y, vz: p.vel.z, turn: p.yaw, tilt: p.pitch, tall: p.bodyHeight, gait: p.gait, amp: p.bobAmp, dip: p.dip, move: MOVES.indexOf(m.at),
      ads: this.ads, cant: this.cant, act: ACTS.indexOf(a.kind), at: a.kind === "idle" ? 0 : a.t, n: a.kind === "swing" ? a.n : 0, lookX: this.look.x, lookY: this.look.y,
      flags: (alive || this.coda > 0 ? FLAG.alive : 0) | (vm.root.visible && !vm.guiding ? 0 : FLAG.hidden) | (this.sprinting ? FLAG.sprint : 0) | (vm.loaded ? FLAG.loaded : 0) | (lock.lit ? FLAG.lit : 0) | (a.kind === "reload" && a.warm ? FLAG.warm : 0) | (alive && r.scope === "dot" && this.ads > 0.8 ? FLAG.red : 0) | (this.settings.dot ? FLAG.dot : 0),
      done: lock.done, rod: ["home", "barrel", "gone"].indexOf(lock.rod), scope: alive || this.coda > 0 ? screen.scope : 0, scopeX: screen.scopeX, scopeY: screen.scopeY, hurt: screen.hurt, heal: screen.heal, flash: screen.flash, blink: screen.blink, speed: screen.speed, dead: screen.dead, clear: this.audio.clear,
      gap: Math.min(46, 5 + this.spread() * (720 / cam.fov) * 0.55), cross: alive && !this.fly.busy ? 1 : 0, hx: hook?.x ?? 0, hy: hook?.y ?? 0, hz: hook?.z ?? 0, sx: spot?.x ?? 0, sy: spot?.y ?? 0, sz: spot?.z ?? 0, sk: spot ? (this.gadgets.mark?.to === "wall" ? 3 : 1) : 0,
    }, this.squad.bots, this.score.left(this.now) > 0); this.hud.taking(reel.taking);
  }
  get fps() { return this.frames.length / this.frames.reduce((a, b) => a + b, 0.0001); }

  private menuFrame(dt: number) {
    if (this.kept) { this.rangeFrame(dt); return; }
    this.menuT += dt; const c = this.world!.def.menu, k = Math.sin(this.menuT * 0.11);
    this.cam.fov = 46; this.cam.updateProjectionMatrix(); this.cam.position.set(c.pos[0] + k * 0.5, c.pos[1] + Math.sin(this.menuT * 0.17) * 0.06, c.pos[2]); this.cam.lookAt(c.look[0] + k * 0.8, c.look[1], c.look[2]); this.cam.updateMatrixWorld();
    if (this.bench) { this.cam.position.set(...c.pos); this.cam.lookAt(c.look[0], this.bench === "who" ? c.pos[1] : c.look[1], c.look[2]); this.cam.updateMatrixWorld(); this.wall!.quaternion.copy(this.cam.quaternion); this.wall!.position.set(0, 0, -5).applyMatrix4(this.cam.matrixWorld); const u = (this.wall!.material as THREE.ShaderMaterial).uniforms, at = this.vm.frame, high = Math.tan(THREE.MathUtils.degToRad(this.cam.fov / 2)) * 5; if (this.bench === "who") u.uLamp!.value.set(0.15, 0.55); else u.uLamp!.value.set(at.x * high * this.cam.aspect, at.y * high); }
    if (!this.bench) { this.stand(this.settings.tool, "actor"); this.cast?.rig.setVisible(!this.touring); } else if (this.bench === "who") this.stand(this.meeting, "studio");
    this.vm.showcase(this.cam, this.menuT, dt, this.bench); if (this.bench) this.onBench(); else if (this.fly.busy) { if (this.input.take("fly")) this.endTour(); this.flyFrame(dt); } this.fx.update(dt); Object.assign(screen, { scope: 0, hurt: 0, dead: 0, speed: 0, rush: 0, blink: 0, flash: 0, veil: null }); if (this.shown && !this.bench && !this.touring) this.flaunt(dt, 46); this.audio.listen(this.cam.position, this.touring ? this.aimDir() : new THREE.Vector3(0, 0, -1));
  }

  private sprinting = false; private range: ShootingRange | null = null; private kept: (() => void) | null = null;
  /** Rounds on the target, for the screen around it. */
  get shots() { return this.range && this.kept ? { fired: this.range.fired, mag: this.rifle.mag, ...this.range.spread } : null; }
  /** Hands you one of your two guns in front of a target. Whatever you were doing in a match waits until you leave. */
  private enterRange(slot: 0 | 1) {
    if (!this.kept) {
      const w = this.world!, was = { player: this.player, self: this.self, slot: this.slot, ammo: this.ammo, locks: this.locks, back: this.back, lastGun: this.lastGun, zooms: this.zooms, sides: this.sides, cant: this.cant, fallRoll: this.fallRoll, outfit: this.outfit };
      this.kept = () => { Object.assign(this, was, { act: { kind: "idle" }, ads: 0, adsHeld: false, cool: 0, pendingBolt: 0, burst: 0, trigger: 0, shake: 0, fovKick: 0 }); this.recoil.reset(); this.range!.group.removeFromParent(); this.range!.clear(); this.fx.group.visible = false; this.hud.root.classList.remove("range"); this.kept = null; if (this.input.locked) document.exitPointerLock(); };
      const stand = new Player(w.collision), [x, y, z] = w.def.menu.pos; stand.spawn(new THREE.Vector3(x, y - 1.62, z), 0); stand.move = { at: "ground" }; this.player = stand; this.self = new Self(stand, () => {}); this.self.alive = true; this.fallRoll = 0; this.drop = 0;
      this.range ??= new ShootingRange(); this.range.group.position.copy(stand.pos); this.scene.add(this.range.group); this.fx.group.visible = true; this.hud.root.classList.add("range");
    }
    this.outfit = outfit(this.settings); this.range!.clear(); this.recoil.reset(); this.slot = slot; this.back = null; this.fill(); this.locks = this.locks.map(() => new Flintlock()); this.act = { kind: "draw", t: 0 }; this.ads = this.cool = this.pendingBolt = this.burst = this.trigger = this.cant = 0; this.adsHeld = false; this.zooms = [0, 0, 0]; this.sides = [false, false, false];
  }
  private rangeFrame(dt: number) {
    const { input: i, player: p } = this, r = this.rifle; for (const a of ["melee", "knife", "tool", "nade", "smoke"] as const) i.take(a);
    if (!i.locked) { const k = Math.exp(-6 * dt); p.yaw *= k; p.pitch *= k; }
    const { e } = this.aim(dt, true, r); this.camera(dt, e, r); if (!this.seated) this.guns(dt); this.camera(0, e, r); if (this.act.kind === "reload") this.range!.done = true;
    this.vm.loaded = this.chambered; this.vm.trip = -1; this.range!.size(Math.tan(THREE.MathUtils.degToRad(this.cam.fov / 2)) * 2 * FAR); this.fx.update(dt);
    this.vm.lock = this.locks[this.slot]!.seen(this.ammo[this.slot]! > 0); this.vm.update(dt, this.cam, p, r, this.ads, this.act, this.look, false, picture(r) && screen.scope > 0.55, this.cant); Object.assign(screen, { hurt: 0, heal: 0, dead: 0, speed: 0, rush: 0, blink: 0, veil: null }); screen.flash *= Math.exp(-26 * dt); this.audio.listen(this.cam.position, this.aimDir());
    this.hud.update({ rifle: r, reach: 1, ads: this.ads, ...this.sight(), ammo: this.ammo[this.slot]!, faster: 0, mag: r.mag, stamina: 1, cook: 0, ...this.loading(r), through: null, swap: this.swap, hp: 100, most: 100, you: 0, them: 0, goal: 1, clock: "", hurry: false, tools: [], buzz: null, markers: [], target: null, cam: this.cam, canHook: false, dot: this.settings.dot, chain: 0 }); this.onBench();
  }

  /** Raises and lowers the gun, sets the zoom and turns your head. */
  private aim(dt: number, live: boolean, r: Rifle) {
    const { input: i, player: p, settings: s } = this, gun = this.gun;
    if (i.take("barrels") && live && blastOf(gun)) { const on = (this.volleys[this.slot] = !this.volleys[this.slot]); this.audio.play("scope_in", { rate: on ? 0.8 : 1.1 }); }
    if (i.take("sight") && live && gun.side) { const on = (this.sides[this.slot] = !this.sides[this.slot]); this.audio.play("scope_in", { rate: on ? 1.25 : 1.1 }); }
    // bringing a sight across takes about as long as raising it, so a light one is no way round a heavy one
    const to = this.sides[this.slot] && gun.side ? 1 : 0, was2 = this.cant, step = dt / Math.max(0.14, 0.8 * sighted(gun, !!to).ads); this.cant += THREE.MathUtils.clamp(to - this.cant, -step, step); if (was2 > 0.5 !== this.cant > 0.5) this.fullAt = this.now;
    if (s.toggleAds) { if (i.take("ads")) this.adsHeld = !this.adsHeld; } else this.adsHeld = i.down.has("ads");
    // a single-shot is worked with your eye at the scope, or you'd never see where the last one came down
    const wantAds = live && !this.guiding && this.adsHeld && this.slot !== 2 && !this.gadgets.busy && !this.cutting && this.act.kind !== "draw" && !(this.act.kind === "reload" && !aims(r, this.act.t, this.act.warm) && !(this.act.warm && r.action !== "single") /* with a round still in, aiming drops the reload, mag in or not */) && !unscopes(r, this.pendingBolt > 0 || this.act.kind === "bolt"), was = this.ads;
    if (wantAds && r.action !== "single" && this.act.kind === "reload") this.act = { kind: "idle" };
    this.ads = THREE.MathUtils.clamp(this.ads + (wantAds ? dt / r.ads : -dt / (r.ads * 0.7)), 0, 1); if (was < AIMED && this.ads >= AIMED) this.fullAt = this.now; if (was === 0 && this.ads > 0) this.audio.play("scope_in"); if (was === 1 && this.ads < 1) this.audio.play("scope_out");
    const e = this.ads * this.ads * (3 - 2 * this.ads), rad = THREE.MathUtils.degToRad;
    // Scopes magnify from a fixed view, so a wide hip view doesn't shrink what you see through the glass.
    const hip = Math.tan(rad(s.view) / 2) * this.gadgets.wide, zoom = (q: Rifle) => q.zoom[this.zooms[this.slot] ? 1 : 0], across = THREE.MathUtils.smoothstep(this.cant, 0, 1), glass = GLASS / (zoom(gun) ** (1 - across) * zoom(sighted(gun, true)) ** across), speed = p.vel.length(), speedK = speedOf(speed);
    // Extra speed effects: more of the same, and less of the view pushing out for anyone who asked the camera to keep still
    this.haste = eased(this.haste, s.speedFx && live ? rushFor(Math.hypot(p.vel.x, p.vel.z), p.sliding) : 0, dt); const calm = STILL_PLEASE.matches ? 0 : 1;
    const tan = Math.pow(hip, 1 - e) * Math.pow(glass, e) * (1 + widen(speedK, this.haste * calm, e, this.mix.view) + this.fovKick * 0.008 + this.thump.wide(s.shake));
    this.cam.fov = THREE.MathUtils.radToDeg(2 * Math.atan(tan)); this.fovKick *= Math.exp(-9 * dt);
    // Aiming scales with zoom, so every scope feels alike, then slows by STEADY for finer control. In the tutorial's slow motion it slows with time, so your hand turns you as fast in game time as it would at full speed.
    const sens = TURN * s.sens * Math.pow((glass / Math.tan(rad(80) / 2)) * STEADY * s.scopeSens, e) * (this.tutorial?.look ?? 1); this.look.x = i.dx; this.look.y = i.dy;
    if (live) { p.yaw -= i.dx * sens; p.pitch = THREE.MathUtils.clamp(p.pitch - i.dy * sens * (s.invertY ? -1 : 1), -1.54, 1.54); }
    return { e, speedK };
  }

  /** While you pick a spot to step to, the trigger means go and the scope button means never mind. A wall goes up when you let go of its key, unless you shoot first. */
  private choosing() {
    const m = this.gadgets.mark, i = this.input; if (this.guided && (!m || this.gadgets.going)) { this.guided = false; this.hud.tip([]); } if (!m) return;
    // on the way there your hands are busy, so whatever you press waits for you at the other end
    if (m.to === "step" && m.going) { i.keep("jump", "slide", "dive", "reload", "melee", "nade", "smoke"); if (m.t > FADE - 0.3) i.keep("fire", "tool"); else { i.take("fire"); i.take("tool"); } return; }
    // switching windows lets go of every key too, and that isn't asking for a wall
    if (m.to === "wall") { if (i.has("fire") || !document.hasFocus()) this.gadgets.mark = null; else if (!i.down.has("tool")) this.gadgets.go(this.player); return; }
    if (i.take("fire")) { i.down.delete("fire"); this.gadgets.go(this.player); } if (i.take("ads")) { i.down.delete("ads"); this.gadgets.mark = null; }
  }
  /** Puts the trip you're on over the lens, with where you're headed in the middle of it. The tape only ever hears how dark it is, and works the rest out from that. */
  private dim() {
    const t = this.gadgets.trip; screen.veil = null; if (!t) return;
    const to = t.to.clone().setY(t.to.y + 1.4).applyMatrix4(this.cam.matrixWorldInverse), at = headed(to, this.cam.fov); screen.tint.setHex(characterOf("blink").visor); screen.veil = veil(t, at.x, at.y); screen.blink = inked(t);
  }
  private playFrame(dt: number) {
    if (this.input.take("fly")) this.takeOff();
    // while you fly your body stays where it is, and nothing you press reaches it
    const { input: i, player: p } = this, alive = this.self.alive, flying = this.fly.busy, live = alive && !flying && !this.down, { tool } = this.outfit; let r = this.rifle; this.clock += dt; if (this.settle()) return; this.score.seconds += dt; const rush = this.rush; p.stout = rush ? FINAL.stamina : 1; this.gadgets.quick = rush ? FINAL.refill : 1; if (this.squad instanceof Squad) { this.squad.rush = rush; }
    this.thump.update(dt); this.bite.update(dt, this.act.kind === "lunge" ? r.flint!.bayonet.swing : this.knife.swing);
    if (i.take("record")) this.reel.record(); if (i.take("keep")) this.reel.keep();
    if (i.take("loadout")) { if (this.kit) this.hud.runText(this.armed ? "Change your gear at the armory" : `Armory after wave ${ARMORY_AFTER}`); else this.offer(!this.picking); } if (live && this.now > this.shutAt) this.offer(false);
    if (live) this.choosing(); this.tinker();
    if (live && this.tutorial) for (const a of this.tutorial.keys) if (i.has(a)) this.tutorial.press(a, this.seen(0));
    this.builder?.hands(dt, live && /* held, the key only cuts you free */ !this.gripped && !this.lifting && !this.reach() && !this.gadgets.busy && this.act.kind !== "swing" && !this.locks[this.slot]!.lit); this.pointStrike(dt);
    const { e, speedK } = this.aim(dt, live, r);
    if (alive) {
      if (live && i.take("tool")) this.gadgets.useTool(p); p.tireless = !!this.sandbox?.set.stamina; p.fresh = tool === "none" ? 2 : 1;
      if (this.live && this.zombies) this.helpUp(live && !this.gripped); if (this.down || this.lifting) { i.release("fire"); i.take("melee"); }
      p.update(dt, flying || this.gadgets.going || this.down || this.seated ? null : i, this.ads, r.move); this.squeezed(dt); this.dropped(); this.builder?.ride(dt); this.runMusic(); if (live) this.taught(dt); this.tutorial?.tick(this.seen(dt), this.secs * this.played);
      if (p.pos.y < this.under) { if (this.sandbox) this.toSpot(); else this.spawn(); } this.sandbox?.track(p);
      if (!this.down && this.now - this.self.hitAt > HEAL.after && this.self.hp < 100 && this.builder) { /* nobody heals by themselves in a run */ const rate = this.builder.works.mending(p.pos); this.self.hp = Math.min(100, this.self.hp + rate * dt); if (rate > 1) { screen.heal = Math.min(1, screen.heal + dt * 5); if (this.self.hp >= 100) this.audio.play("ready", { bus: "ui" }); } }
      else if (!this.down && this.now - this.self.hitAt > HEAL.after && this.self.hp < 100) { this.self.hp = healed(this.self.hp, dt, this.now - this.self.hitAt); screen.heal = Math.min(1, screen.heal + dt * 5); if (this.self.hp >= 100) this.audio.play("ready", { bus: "ui" }); }
    } else {
      p.update(dt, null, 0, 1); this.onKiller = this.killer ? found(this.wait.gone) : 0; this.killcam.tick(dt);
      // once you've fallen there's a little after the shot on the tape too, and the kill plays again through their eyes
      if (this.diedAt !== null && this.wait.gone >= FALL) { const k = this.killer, rig = k && !k.human ? this.rigs.indexOf((k as Bot).rig) : -1, rad = THREE.MathUtils.degToRad; if (rig >= 0) void this.killcam.play(this.reel.tape, this.world!.def.id, { rig, at: this.diedAt, wide: Math.tan(rad(this.settings.view) / 2), glass: GLASS }).catch((e) => console.warn("killcam", e)); this.diedAt = null; } this.fallRoll += (0.9 * (1 - this.onKiller) - this.fallRoll) * (1 - Math.exp(-5 * dt));
      // you fall, then the camera gets up and zooms in on whoever did it, wherever they are, with them marked through anything in the way
      if (this.killer) { const widest = Math.tan(THREE.MathUtils.degToRad(this.cam.fov / 2)), eye = p.eyePos(), chest = this.killer.chest(new THREE.Vector3()), v = frame(eye, chest, widest), turn = 1 - Math.exp(-(4 + 14 * this.onKiller) * dt); p.yaw += Math.atan2(Math.sin(v.yaw - p.yaw), Math.cos(v.yaw - p.yaw)) * turn; p.pitch += (THREE.MathUtils.clamp(v.pitch, -1.54, 1.54) - p.pitch) * turn * this.onKiller; if (!this.fly.busy) { this.closeIn += ((this.world!.collision.clear(eye, chest) ? this.onKiller : 0) - this.closeIn) * (1 - Math.exp(-3 * dt)); this.cam.fov = THREE.MathUtils.radToDeg(2 * Math.atan(widest ** (1 - this.closeIn) * v.tan ** this.closeIn)); this.cam.updateProjectionMatrix(); } }
      if (this.rise > 0 && (this.rise -= dt) <= 0 && this.mayFly) { this.hud.deadBy(null); this.cam.position.y += 2.5; if (!this.fly.on) this.takeOff(); }
      const jump = i.take("jump"), fire = i.take("fire"); if (this.picking && !this.fly.on) { this.slide(i.dx); const aimed = this.row[this.aimed]; if (fire && aimed !== undefined) this.choose(aimed); } /* a click in the air is somebody looking at something */ if (!this.bled && this.wait.step(dt, jump || (fire && !(flying && this.comeback === "jump")))) this.spawn(); else if (i.dx || i.dy || i.down.size) this.live?.here();
    }
    // whatever you just spawned with, not what you had when the frame began
    r = this.rifle; const { lit } = this.locks[this.slot]!; if (lit) i.keep("nade", "smoke"); this.grenades(live && !lit && !this.seated && !this.guiding); this.self.notice = r.notice ?? 0;
    this.camera(dt, e, r); this.guns(dt); this.camera(0, e, r); if (this.fly.busy) this.flyFrame(this.secs); this.hud.fly(this.fly.busy);
    this.field(dt);
    this.vm.braced = live && this.braced();
    this.vm.loaded = this.chambered; this.vm.lock = this.locks[this.slot]!.seen(this.ammo[this.slot]! > 0); { const t = this.gadgets.trip; this.vm.trip = t && t.cut === null ? t.s : -1; } this.vm.legs(this.slot !== 2 && this.braced(), dt); this.sprinting = live && i.down.has("sprint") && p.speed > 5.6 && !p.sliding && this.trigger <= 0 && this.cool <= 0; this.vm.update(dt, this.cam, p, r, this.ads, this.drawn, this.look, this.sprinting, !live || (this.seated && !this.guiding) || this.drop > 0.12 || (picture(r) && screen.scope > 0.55), this.cant);
    if (live && r.laser && this.ads < 0.9) { const h = this.world!.collision.cast(p.eyePos(), this.aimDir(), 90); if (h) this.fx.laser(h.point.clone().addScaledVector(h.normal, 0.02), 0.02 + h.distance * 0.0028); }
    const k = (a: number) => Math.exp(-a * dt); screen.hurt = Math.max(screen.hurt * k(1.7), live ? Math.max(0, 0.45 - this.self.hp / 110) : flying ? 0 : 0.16); screen.heal *= k(3); screen.flash *= k(26); screen.blink *= k(7.5); screen.dead += ((alive || flying ? 0 : 1 - 0.5 * this.onKiller) - screen.dead) * (1 - k(6)); screen.speed = flying ? 0 : speedK * (1 - e) * this.mix.blur; /* eased with time itself, so it comes and goes with the dip */ screen.slow = this.tutorial ? THREE.MathUtils.clamp((1 - this.tutorial.time) / (1 - DIPS[1]), 0, 1) : 0; this.lines(dt, flying ? 0 : this.haste * (1 - e));
    this.dim(); this.deaf = Math.max(0, this.deaf - dt * 0.4); if (live) this.audio.clarity(hushed(screen.veil) * (0.45 + 0.55 * Math.min(1, this.self.hp / 45)) * (1 - 0.75 * Math.min(1, this.deaf * 1.4))); else this.audio.clarity(flying ? 1 : 0.25); this.audio.listen(this.cam.position, this.aimDir());
    this.vent.update(dt, p.pos);
    if (p.move.at === "hook" && p.move.hung === undefined) { this.hookLoop -= dt; if (this.hookLoop <= 0) { this.hookLoop = 0.09; this.audio.play("zoom", { gain: 0.5, rate: 0.8 + p.vel.length() / 30 }); } }
    if (this.live) { this.standing(); if (this.self.alive) this.live.me({ pos: p.pos, vel: p.vel, yaw: p.yaw, pitch: this.headed(p.pitch), tall: p.bodyHeight, aim: this.slot === 2 ? 0 : this.ads, air: p.airborne, notice: this.self.notice }); }
    this.drawHud(e, r);
  }

  /** One frame of everything on the map that moves by itself. */
  private field(dt: number) {
    this.gadgets.update(dt, this.player, this.vm.offHand); this.powder.update(dt); if (this.zombies) watchFrom(this.cam, this.high); this.squad.update(dt); this.palms();
    if (this.fallen > 0 && (this.fallen -= dt) <= 0) { this.finish(); return; }
    this.ushers(dt); this.grows(dt); this.lookout(dt); if (this.wards && this.live?.run?.works.site === this.builder?.works.site) this.live!.run!.wards.forEach((hp, n) => this.wards!.set(n, hp)); if (this.live?.run) for (const b of this.dead) { const a = standOf(b)?.act; if (a) a.t += dt; const said = b.alive && standOf(b) ? this.live.run.big.find((x) => x[0] === b.id) : undefined; if (said) unpack(b, said); } if (this.undead) { const dead = this.dead; this.undead.update(dt, dead, kindOf); this.colossi?.update(dt, dead, breedOf); this.crowd?.update(this.cam, this.player.pos, this.high); this.moan(dt); } this.builder?.update(dt);
    for (const [key, f] of this.fizz) { f.t += dt; fly(this.world!.collision, f.pos, f.vel, dt); if (f.t > 6) this.fizz.delete(key); else if (f.t % 0.24 < 0.12) this.fx.emit({ pos: f.pos.clone().add(new THREE.Vector3(0, 0.08, 0)), color: 0xff2a3c, life: 0.05, size: 0.16 + f.pos.distanceTo(this.ear) * 0.012, glow: 6 }); }
    this.bullets.update(dt); this.bells.stir(this.self, this.audio.sees!, true); for (const b of this.squad.bots) this.bells.stir(b, this.audio.sees!); this.bells.tread(this.self, this.squad.bots); this.bells.update(dt); if (this.tolled.length) this.shaken(); this.panes.update(dt); this.stir(dt); this.fixtures.update(dt); this.loose.update(dt); this.cracks.update(dt); for (const [who, s] of this.lit) if (!who.alive || this.now > s.until) this.lit.delete(who); else if (!who.human) this.mess.glitter(who as Bot, s.ink, dt); this.mess.update(dt); this.punch.update(dt); this.fx.update(dt); this.tracker.update(dt, this.cam.position);
  }

  /** How far along a reload is. A musket's says which step it's on, since that's what a pull of the trigger depends on. */
  private loading(r: Rifle) { const a = this.act; return a.kind === "reload" ? { reloading: a.t, seated: a.t >= loads(r).seat || r.action === "lever", step: r.flint ? stepAt(a.t).say : "" } : { reloading: -1, seated: false, step: "" }; }
  /** What the sight key would do now, for the corner of the screen. */
  private get swap() { return blastOf(this.gun) ? `<kbd>${this.key("barrels")}</kbd> ${this.volleys[this.slot] ? "Both barrels" : "One barrel"}` : this.gun.side ? `<kbd>${this.key("sight")}</kbd> ${this.sides[this.slot] ? "Main" : "Backup"} sight` : ""; }

  /** Points the action lines at the spot on the screen you're heading for, eased so a turn swings them round rather than jerking them. Going sideways or back, they close in on the middle. */
  private lines(dt: number, k: number) {
    const v = AHEAD.copy(this.player.vel).applyQuaternion(TURNED.copy(this.cam.quaternion).invert()), s = v.length(), front = s > 0.5 ? THREE.MathUtils.smoothstep(-v.z / s, 0.2, 0.75) : 0, tan = 2 * Math.tan(THREE.MathUtils.degToRad(this.cam.fov / 2)) * Math.max(-v.z, 1e-3), x = v.x / tan, y = v.y / tan, far = Math.max(1, Math.hypot(x, y) / 0.3), ease = 1 - Math.exp(-7 * dt);
    screen.rush = k; screen.rushFringe = this.mix.fringe; screen.rushBlur = this.mix.blur; screen.rushLines = this.mix.lines; screen.rushX += ((x / far) * front - screen.rushX) * ease; screen.rushY += ((y / far) * front - screen.rushY) * ease; screen.rushSeed = STILL_PLEASE.matches ? 0 : Math.floor(shared.uTime.value * 12) % 997;
  }

  private camera(dt: number, e: number, r: Rifle) {
    const p = this.player, s = this.settings, t = shared.uTime.value;
    if (dt > 0) {
      this.recoil.settle(dt); this.drop = Math.max(0, this.drop - dt / 0.85);
      this.shake = Math.min(1.4, this.shake * Math.exp(-7.5 * dt)); 
    }
    const sway = swayed(swayOf(r, e, p.speed), t), sk = this.shake * this.shake * 0.02 * s.shake * (1 - e * 0.55), deg = Math.PI / 180;
    const bobY = Math.sin(p.gait) * 0.02 * (1 + 0.5 * this.heft) * p.bobAmp * (1 - e * 0.85), pitch = this.headed(p.pitch) + this.recoil.up * deg + sway.up + (Math.random() - 0.5) * sk, yaw = p.yaw - this.recoil.right * deg + sway.left + (Math.random() - 0.5) * sk;
    this.cam.position.copy(p.eyePos()); this.cam.position.y += bobY + p.dip * 0.22 - this.fallRoll * 1.1; this.cam.rotation.set(pitch, yaw, p.roll * (1 - e * 0.6) + this.fallRoll + this.thump.roll(s.shake), "YXZ"); this.cam.updateProjectionMatrix();
    if (this.drop > 0) { const d = this.drop * this.drop * (3 - 2 * this.drop); this.cam.position.addScaledVector(new THREE.Vector3(Math.sin(p.yaw), 0, Math.cos(p.yaw)), d * 9).setY(this.cam.position.y + d * 24); this.cam.rotation.x -= d * 1.05; }
    this.cam.updateMatrixWorld();
    // one picture is gone before the other sight arrives
    screen.scope = !picture(r) ? 0 : THREE.MathUtils.smoothstep(this.ads, 0.6, 0.94) * THREE.MathUtils.smoothstep(Math.abs(this.cant - 0.5), 0.2, 0.5);
    const lag = 0.00042; screen.scopeX += (THREE.MathUtils.clamp(-this.look.x * lag, -0.03, 0.03) - screen.scopeX) * (1 - Math.exp(-13 * dt)); screen.scopeY += (THREE.MathUtils.clamp(this.look.y * lag, -0.03, 0.03) - this.recoil.up * 0.0057 - screen.scopeY) * (1 - Math.exp(-13 * dt));
  }

  private drawHud(e: number, r: Rifle) {
    const p = this.player, eye = this.lens, markers: Marker[] = []; let target: string | null = null; const d = this.aimDir(), far = eye.clone().addScaledVector(d, 110 * (this.world!.def.wide?.reach ?? 1));
    if (this.markTick-- <= 0) { this.markTick = 4; const t = new THREE.Vector3(); for (const b of this.squad.enemies) if (b.alive && this.world!.collision.clear(eye, b.head(t), -1, this.self.team)) { t.sub(eye); const L = t.length(); if (t.dot(d) / L <= 0.55 || this.powder.hides(eye, b.head(new THREE.Vector3()))) continue; if (!this.gadgets.blocks(eye, b.head(t))) this.marks.set(b, Math.max(this.marks.get(b) ?? 0, this.now - 0.5)); } }
    /* a horde with a mark over every head is nothing but marks */ const few = this.zombies ? new Set([...this.marks.keys()].sort((a, b) => a.pos.distanceToSquared(p.pos) - b.pos.distanceToSquared(p.pos)).slice(0, 5)) : null;
    for (const [b, at] of this.marks) { const age = this.now - at; if (!b.alive || age > 1.4) { this.marks.delete(b); continue; } const h = b.head(new THREE.Vector3()); if (this.settings.markers && !this.live && (!few || few.has(b))) { /* live players would rather hide */ h.y += 0.36 + eye.distanceTo(h) * 0.006 / (1 + e * 3); markers.push({ pos: h, alpha: Math.min(1, (1.4 - age) * 2) }); } if (segSeg(eye, far, b.rig.j.pelvis, b.rig.j.head)[0] < 0.7 && age < 0.7) target = b.name; }
    const pocket = (key: string, k: NadeId | "drink") => { const q = this.gadgets.pockets[k]; return { key, name: PACKS[k].name, n: q.n, max: q.max, fill: q.fill }; }, tools: { key: string; name: string; n: number; max: number; fill: number; run?: number }[] = [...(this.outfit.nade ? [pocket(this.key("nade"), this.outfit.nade)] : []), ...(this.outfit.smoke ? [pocket(this.key("smoke"), "smoke")] : [])], cook = this.gadgets.cooking, who = characterOf(this.gadgets.kind), g = this.gadgets; if (g.kind !== "none") tools.unshift({ key: this.key("tool"), name: who.power, n: g.tool.n + +(g.running > 0), max: g.tool.max, fill: g.tool.fill, run: g.running / (who.lasts ?? 1) });
    const sonar = g.kind === "pulse" && g.running > 0 ? (this.slot === 2 ? this.outfit.guns[this.back ?? this.lastGun].gun : r) : null, tan = Math.tan(THREE.MathUtils.degToRad(this.cam.fov / 2));
    if (sonar) for (const b of this.squad.enemies) if (b.alive) { const head = b.head(new THREE.Vector3()), need = needed(this.world!.collision, eye, head, sonar), out = need > sonar.power, alpha = Math.min(1, g.running * 2), size = 1 / eye.distanceTo(head) / tan; markers.push({ pos: b.chest(new THREE.Vector3()), alpha, body: 0.86 * size, out }, { pos: (out ? null : holdAt(this.cam, eye, head, STILL, sonar)) ?? head, alpha, skull: 0.135 * size, need, out }); }
    const seen = 2.5 - (this.now - this.pinged); if (seen > 0 && !sonar) for (const b of this.squad.enemies) if (b.alive) markers.push({ pos: b.chest(new THREE.Vector3()), alpha: Math.min(1, seen * 2), body: 0.86 / eye.distanceTo(b.pos) / tan });
    const k = this.killer; if (!this.watching && !this.self.alive && k && this.onKiller > 0 && !this.fly.busy) markers.push({ pos: k.chest(new THREE.Vector3()), alpha: this.onKiller, body: 0.86 / eye.distanceTo(k.pos) / tan, killer: true });
    const go = this.ropes?.now && !this.ropes.passed && !this.seated && this.self.alive ? this.ropes.now.spot?.(this.course!) : null; if (go && eye.distanceTo(go) > 2.5) markers.push({ pos: go.clone().setY(go.y + 1.9), alpha: 1 - e, here: `${Math.round(eye.distanceTo(go))} m` });
    if (this.builder && !this.watching && !this.gaze) { this.turnOf++; for (const { i, at, left, plain } of hurtOf(this.builder.works, eye)) { if (!this.plainly.has(i) || (this.turnOf + i) % 8 === 0) this.plainly.set(i, this.world!.collision.clear(eye, at, -1, 0)); markers.push({ pos: at, alpha: plain * (1 - 0.6 * e) * (this.plainly.get(i) ? 1 : 0.5), left, far: eye.distanceTo(at) }); } }
    for (const [w, age] of this.alarm.open) markers.push({ pos: w.at.clone().setY(w.at.y + w.plan.tall + 0.5), alpha: Math.min(1, FRESH - age) * (1 - 0.6 * e), here: w.plan.name, hole: true });
    this.hud.threats(this.watching || this.gaze || !this.self.alive ? [] : this.alarm.threats, this.player.yaw, Math.atan(tan * this.cam.aspect), p.pos, e);
    if (!sonar) for (const [who, { until, ours }] of this.lit) if (ours && who.team === 1) markers.push({ pos: who.chest(new THREE.Vector3()), alpha: Math.min(1, (until - this.now) * 2), body: 0.86 / eye.distanceTo(who.pos) / tan, spark: true });
    const limit = this.timeless ? Infinity : this.rules.limit || Infinity, left = limit - this.clock, shown = Math.max(0, limit < Infinity ? Math.ceil(left) : Math.floor(this.clock)), over = left <= 0, clock = over ? "Next kill wins" : `${Math.floor(shown / 60)}:${String(shown % 60).padStart(2, "0")}`;
    if (left <= FINAL.seconds && this.leftWas > FINAL.seconds && !over) { this.hud.final(FINAL.seconds); this.audio.play("finale", { bus: "ui" }); } this.leftWas = left;
    this.hud.aim(r.tracker && this.slot !== 2 && this.ads > AIMED && this.act.kind !== "reload" && this.act.kind !== "draw" ? [aimMark(this.world!.collision, this.cam, eye, this.squad.enemies, this.self.team, r, 150 * (this.world!.def.wide?.reach ?? 1), (a, b) => this.powder.hides(a, b) || this.gadgets.blocks(a, b))].filter((m) => !!m) : [], this.cam);
    this.hud.update({ rifle: this.seated ? this.builder!.gun : r, reach: this.world!.def.wide?.reach ?? 1, ads: this.ads, ...this.sight(), ammo: this.seated || this.slot === 2 ? null : this.ammo[this.slot]!, faster: (!this.seated && this.slot === 2 && this.back === null ? r.move / this.outfit.guns[this.lastGun].gun.move : 1) - 1, mag: r.mag, stamina: p.stamina, cook: cook ? cook.t / NADES[cook.kind].fuse : 0, ...this.loading(r), through: sonar && sonar.power, swap: this.swap, hp: this.self.hp, most: this.live?.rules?.health ?? 100, you: this.you, them: this.them, goal: this.timeless ? Math.max(this.you, this.them, 1) : this.goal, clock, hurry: left <= FINAL.seconds, tools, buzz: g.buzz > 0 ? { left: g.buzz, share: g.buzz / DRINK.lasts } : null, /* nothing marked on the match goes over the kill playing again, only you */ ...this.overKill(markers), target: this.watching ? null : target, cam: this.cam, canHook: this.ads < 0.2 && this.gadgets.canHook(p), dot: this.settings.dot, chain: this.score.left(this.now) });
    this.hud.zombies(this.runShown()); if (this.down) screen.hurt = Math.max(screen.hurt, 0.75);
    this.hud.out(this.horde || this.rise > 0 ? null : this.outText, !this.self.alive); this.hud.guns(this.picking && !this.horde ? this.offerText : null, this.settings.loadouts, this.settings.pick, this.row, this.aiming ? this.aimed : -1);
    // every movement lesson shows your speed, and one about speed marks what to beat
    const lesson = this.tutorial?.over ? null : this.tutorial?.lesson, goal = this.tutorial?.goal;
    this.hud.pace(this.sandbox && (this.sandbox.set.speed || lesson?.group === "Movement") ? { now: p.speed, best: this.sandbox.best, last: this.sandbox.last, goal: goal ? { at: goal.at(p), say: goal.say } : null } : null);
    this.hud.coach(this.coaching); this.hud.gauge(this.tutorial?.meter ?? null); this.hud.demo(lesson?.demo && this.tutorial!.idle ? { id: lesson.demo, key: (a) => this.key(a) } : null); const board = !this.sandbox && this.input.down.has("scores"); this.hud.scoreboard(board, board ? this.table() : "");
  }
  /** seconds left when last looked */ private leftWas = 0;
  /** A run of zombies as the HUD shows it, or null for any other match. */
  private runShown(): Parameters<Hud["zombies"]>[0] {
    const h = this.horde, run = this.live?.run, wards = (h?.wards ?? this.wards)?.list.filter((w) => !w.slight && w.full > 0 && /* a wall is only worth a look once there's something to do about it */ !(w.plan.wall && wearOf(w.hp, w.full) === "whole")).map((w) => ({ name: w.plan.name, k: w.hp / w.full })); if (!wards || (!h && !run)) return null;
    const name = (id: number) => this.live?.roster.find((x) => x.id === id)?.name ?? "", downs = (run?.down ?? []).map(([id, left, lift]) => ({ name: name(id), left, lift, you: id === this.self.id })), near = this.reach();
    return { wave: h ? h.wave : run!.wave, clock: h ? h.clock : run!.clock, rest: h ? (h.phase.at === "rest" ? h.phase.left : 0) : run!.rest, bars: h ? h.bars : run!.bars, wards, downs, lift: near && !this.gripped && !this.down && this.self.alive ? (this.lifting ? `Helping ${name(near.id)} up` : `Hold <kbd>${this.key("melee")}</kbd> to help ${name(near.id)} up`) : null };
  }
  /** Whether you're aiming a strike, with the controller in your hands. */
  private get guiding() { return !!this.builder?.spotting.up; }
  /** how far down at it you're looking, from 0 to 1 */ private bowed = 0; /** the ground as its screen shows it, and seconds until there's one of where you are now */ private chart: { of: World; view: Overhead } | null = null; private chartIn = CHARTED;
  /** The way your head is tipped, for somebody who'd be looking `pitch` up without the controller. */
  private headed(pitch: number) { const k = this.bowed; return pitch + (BOWED - pitch) * k * k * (3 - 2 * k); }
  /** Swaps your gun for the controller and back, and keeps up what it shows. */
  private pointStrike(dt: number) {
    const b = this.builder, on = this.guiding, was = this.vm.guiding; if (on !== was) { this.act = on || !this.self.alive ? { kind: "idle" } : { kind: "draw", t: 0 }; this.pendingBolt = this.burst = this.trigger = this.cool = 0; if (!on && this.self.alive) this.audio.play(this.slot === 2 ? "knife_draw" : "draw"); this.vm.guiding = on; this.hud.root.classList.toggle("guiding", on); }
    this.bowed = THREE.MathUtils.clamp(this.bowed + (on ? dt : -dt) / 0.24, 0, 1); if (!b?.works.radio) return;
    // its picture is taken in a quiet moment once there's a radio, so nobody waits for it
    if (this.chart?.of !== this.world && ((this.chartIn -= dt) <= 0 || on)) { this.unchart(); const { group, bounds } = this.world!; this.chart = { of: this.world!, view: photograph(this.pipe.renderer, this.scene, group, bounds, this.pipe.samples) }; this.vm.controller.chart = this.chart.view; }
    if (!on) return; const s = b.spotting, p = this.player.pos, at = (o: THREE.Vector3, kind: MarkKind): Mark => ({ ...s.shown(o.x, o.z), kind });
    this.vm.controller.show({ mid: s.mid, yaw: s.yaw, reticle: s.shown(s.at.x, s.at.y), spread: b.wide, hurts: b.hurts, called: s.sent > 0, marks: [...this.dead.filter((z) => z.alive).map((z) => { const k = kindOf(z); return at(z.pos, k && BREEDS[k].giant ? "giant" : "zombie"); }), ...this.squad.bots.filter((o) => o.alive && o.team === 0).map((o) => at(o.pos, "friend")), at(p, "you")] }, dt, s.moved);
  }
  private unchart() { this.chart?.view.target.depthTexture?.dispose(); this.chart?.view.target.dispose(); this.chart = null; this.chartIn = CHARTED; this.vm.controller.chart = null; }
  /** Whether you're sitting at a mounted gun. */
  private get seated() { return !!this.builder && this.builder.seat >= 0; }
  /** Whoever is down within arm's reach of you, in a live run. */
  private reach(): Bot | null { const run = this.live?.run; if (!run) return null; let best: Bot | null = null, bd = REVIVE.reach; for (const [id] of run.down) { const b = this.squad.bots.find((o) => o.id === id); if (!b) continue; const d = b.pos.distanceTo(this.player.pos); if (d < bd) { bd = d; best = b; } } return best; }
  /** Your hand goes on somebody who is down while you hold the key beside them, and comes off when you let go, walk away or are hit. */
  private helpUp(able: boolean) { const on = able && this.input.down.has("melee") && !!this.reach() && this.now - this.self.hitAt > 0.4; if (on !== this.lifting) { this.lifting = on; this.live!.lift(on); } }
  /** Their level beside a name, for people only. */
  private badge(a: Actor) { const n = a.human ? levelFor(this.xp()) : this.live?.levelOf(a.id) ?? 0; return n ? badge(n) : ""; }
  table() {
    const col = (t: 0 | 1) => [...(t === 0 ? [this.self as Actor] : []), ...this.squad.bots.filter((b) => b.team === t)].sort((a, b) => b.kills - a.kills).map((a) => `<tr class="${a.human ? "you" : (a as Bot).real ? "real" : ""}"><td>${a.name}${this.badge(a)}</td><td>${a.kills}</td><td>${a.assists}</td><td>${a.deaths}</td></tr>`).join("");
    return `<table class="t0"><tr><th>Your side</th><th>K</th><th>A</th><th>D</th></tr>${col(0)}</table><table class="t1"><tr><th>Their side</th><th>K</th><th>A</th><th>D</th></tr>${col(1)}</table>`;
  }
}
