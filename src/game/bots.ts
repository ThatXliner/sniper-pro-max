import * as THREE from "three";
import type { Collision } from "../engine/world";
import { below, type MapDef, type Post } from "../world/kit";
import { noTags, segSeg, type Actor, type Hit, type Person } from "./actor";
import { Credit } from "./credit";
import type { Bullets } from "./bullets";
import { choose, drillOf, scoped, type Drill } from "./arsenal";
import { allows, ruled, strike, type Rules } from "../net/rules";
import { beckon, haul } from "./wall";
import { DIFFICULTY, FINAL, HEAL, NADES, aims, earshot, blastAt, drawTime, fitted, healed, own, holdover, manual, picture, rapid, unscopes, weaponOf, RIFLES, VIEW, type BotSkill, type Held, type Legs, type NadeId, type Rifle } from "./config";
import { Fear } from "./fear";
import { Focus, Past } from "./focus";
import { AIMED, Recoil, aimed, bracing, kickOf, ledged, scatter, spreadOf, swayOf, swayed, zeroed, type Gait } from "./recoil";
import { SPRINT, WALK } from "./player";
import { Feet, Ground, SWAYS, TURN, type Exit, type MoveName, type Order } from "./footwork";
import { GRUDGE_TIME, resent, type Grudge } from "./grudge";
import { Routes } from "./routes";
import { Haunts, SPOT, type Haunt } from "./haunts";
import { aimLob, fly } from "./lob";
import type { Way } from "./links";
import { Manner, grip, type Cue, type Deed } from "./manner";
import type { Start } from "./reload";
import type { Nav } from "./nav";
import { eyed, HITBOX, Rig, type Zone } from "./rig";
import { crossing, shoulder, type Sight } from "./tactics";
import { FRIGHT, HOP as KNOCK } from "./throws";

const NAMES = [
  ["mango_supply", "Dorian", "xX_toast_Xx", "PixelPilgrim", "lowkey_gary", "Sundial", "bread.exe", "Okonkwo", "mildly_salty", "NoScopeNora"],
  ["dusty_boots", "Velcro", "camper_steve", "HotGravel", "ur_mom_4k", "Bishop", "wallbang_me", "lag_wizard", "Tangerine", "sir_misses", "peekaboo", "Crouton"],
];

type Brain =
  | { do: "travel"; path: Way[]; i: number; post: Post | null; stuck: number; /** the person whose spot this is a way round to */ after?: number; revenge?: Grudge; /** running for cover, so nothing slows it down */ bolt?: boolean; /** and in a panic, so nobody it sees stops it */ scared?: boolean; /** going to look where it last saw somebody */ hunt?: THREE.Vector3; /** and flat out, because now is the time */ rush?: boolean; /** waits until then for its smoke to open */ hold?: number; /** nothing it knows of says hurry, so it walks */ walk?: boolean; /** would put smoke down to get across somewhere it could be seen */ screen?: boolean; /** the closest it has come to the next stop on its way, which one that is, and since when */ best?: { i: number; far: number; since: number } }
  | { do: "duel"; until: number; /** which way it's dodging, and when it turns back */ side: 1 | -1; flip: number; low: boolean; /** stands still until then, between one way and the other */ still?: number }
  | { do: "hide"; post: Post; until: number }
  | { do: "peek"; post: Post; until: number; /** where to lean out to, and whether it crouches there */ at: THREE.Vector3; low: boolean; /** steps out fast */ keen?: boolean; /** how its legs mean to get it there */ how?: Exit }
  | { do: "bait"; post: Post; /** shows a shoulder here until `back` */ at: THREE.Vector3; back: number; /** then waits this long for a shot. Once one comes it's when to swing */ until: number; taken: boolean }
  | { do: "search"; yaw: number; until: number }
  | { do: "think" }
  /** put here by hand, so it stays */
  | { do: "stand" }
  | { do: "dead"; at: number };

export interface SquadHooks {
  shot(b: Bot, round: { origin: THREE.Vector3; dir: THREE.Vector3; speed: number }): void;
  /** it has something else in its hands now */ arm(b: Bot): void;
  /** it let go of a grenade, and later that went off. `damage` is what it does in the middle */ nade(b: Bot, n: number, kind: NadeId, p: THREE.Vector3, v: THREE.Vector3): void; burst(b: Bot, n: number, kind: NadeId, at: THREE.Vector3, damage: number): void;
  /** its grenade caught an enemy bot */ hit(b: Bot, v: Bot, killed: boolean, at: THREE.Vector3): void;
  cue(b: Bot, kind: Cue, at: THREE.Vector3): void;
  step(b: Bot): void;
  smoked(a: THREE.Vector3, b: THREE.Vector3): boolean;
}

/** A body that isn't a soldier: how it stands, where a round can hit it, and how it goes down. */
export interface Guise {
  pose(b: Bot, dt: number): void;
  trace(b: Bot, a: THREE.Vector3, c: THREE.Vector3, slack: number): ReturnType<Actor["trace"]>;
  fall(b: Bot, h: Hit): void;
  /** One frame of it lying dead. */ settle(b: Bot, dt: number, world: Collision): void;
}

export class Bot implements Actor {
  readonly fear = new Fear();
  /** what it is, when it isn't a soldier */ guise: Guise | null = null;
  readonly human = false; /** a person in a live game, drawn from what the server says */ real = false; /** counts lives, so news about an old one can be ignored */ life = 0; air = 0; alive = false; hp = 100; kills = 0; deaths = 0; heads = 0; assists = 0; readonly credit = new Credit();
  pos = new THREE.Vector3(0, -50, 0); vel = new THREE.Vector3(); yaw = 0; pitch = 0;
  brain: Brain = { do: "dead", at: -99 };
  target: Actor | null = null; seen = false; react = 0; burst = 0; nextShot = 0;
  /** where its eyes are off what it means to look at, and how fast its view turned last frame, in radians a second */ focus = new Focus(); spin = 0; /** since when it has had its target in view this time, and where it meant to look last frame while it did */ since = -99; private meant: { yaw: number; pitch: number } | null = null;
  /** how far up its sight is, as yours, seconds until the gun is ready to fire again and until it is out, and what firing does to it */ ads = 0; cool = 0; draw = 0; readonly kick = new Recoil();
  aim = 0; crouch = 0; prone = 0; manner = new Manner(); /** somebody else moves it, and all that's known is what they send */ readonly puppet: boolean = false; phase = Math.random(); recoil = 0; flinch = 0; /** seconds a body still hangs where it was hit before it falls */ hang = 0; strafe = 0; strafeAt = 0; /** 0 to 1, its own temper, kept for the match: at levels where bots differ, whether this is one of the sweaty ones */ nerve = Math.random(); /** how good it is and what it knows, its own: where bots differ, its nerve says which */ skill: BotSkill = DIFFICULTY.normal; /** how much quicker or slower than its level it makes up its mind to shoot, kept for the match */ pace = 0.8 + Math.random() * 0.45; /** it will fire this shot as soon as the sight is true, a quickscope, not once it is all the way in */ snap = false; /** its own strafe rhythm, seconds one way before turning back, kept for the match */ beat = 0.45 + Math.random() * 0.4; /** stands still for its next scoped shot */ steady = true; stride = 0; lastSeen = -99; nextLook = Math.random();
  /** how near it is to picking out each one it has in view, 0 to 1, and when it last looked */ spot = new Map<number, number>(); looked = 0;
  /** can't see until then */ blind = -9; /** running from a grenade */ flee: { from: THREE.Vector3; at: number; until: number } | null = null;
  gunVel = new THREE.Vector3();
  /** what it carries, with the parts on, and how it works it */ held: Held = { id: RIFLES[0]!.id, parts: {}, paint: RIFLES[0]!.paint }; gun: Rifle = RIFLES[0]!; drill: Drill = drillOf(RIFLES[0]!.id); mag = 0; /** seconds until it's loaded again */ reload = 0;
  /** who last hurt it, and from where */ wound: { by: Actor; from: THREE.Vector3; weapon: string } | null = null; /** the last wound it did something about */ felt: Bot["wound"] = null; /** an enemy came into view and it hasn't decided what to do yet */ fresh = false; /** lost sight of someone and means to go after them */ chase = false; /** rounds that came close since it last moved on */ shy = 0; /** a place worth watching for a while */ mind: { at: THREE.Vector3; until: number } | null = null; /** a spot it was shot out of */ burnt: Post | null = null; /** who it saw last */ quarry: number | undefined = undefined; /** where it last saw someone, and until when that matters */ lost: { at: THREE.Vector3; until: number } | null = null; /** it jumped at a shot, and won't again until then */ jumped = -9; /** rounds that have gone past it lately, and when the last did */ rattle = 0; rattled = -9; /** whoever it last made up its mind about, close up, whether to fight or run */ nerved: Actor | null = null; /** seconds of somebody's running feet it has had close behind it lately, and when it last heard them */ dogged = 0; doggedAt = -9; /** whoever it last heard coming after it, and made up its mind about, run or fight */ hunted: Actor | null = null; /** whoever it last saw coming at it with a blade, and made up its mind about */ steeled: Actor | null = null; /** a look round it has yet to start, or is partway through: when it starts, how long it takes, and from where to where */ flick: { at: number; dur: number; from: [number, number] | null; to: [number, number] | null } | null = null; /** smoke it saw or heard go up: whether it means to put rounds into it, and how many it has left to */ fog: { at: THREE.Vector3; until: number; fire: boolean; left: number } | null = null;
  /** holding a frag with the pin out */ cook: { to: THREE.Vector3; who?: number; from: number; until: number } | null = null; /** when it last tried a bait */ baited = -99; /** where somebody stood it. It holds that spot and comes back to it */ home: { at: THREE.Vector3; yaw: number } | null = null;
  grudge: Grudge | null = null;
  routes = new Routes();
  watch: { at: THREE.Vector3; until: number; post: Post } | null = null;
  report: (Sight & { who: Actor; relay: boolean; until: number }) | null = null;
  sighting: (Sight & { who: Actor }) | null = null;
  /** Seconds since taking damage. */ quiet = 0;
  /** legs like yours, the same at every level. A puppet has none: somebody else's move it */ feet: Feet | null = null;
  /** nobody is playing, so it stands in for a person: another bot's rounds hit it as hard as they would you */ stands = false;
  /** what this room does to a gun, and to a hit on whoever's holding it */ ruled: (g: Rifle) => Rifle = (g) => g; strike: (h: Hit) => number = (h) => h.damage; /** told of every hit it takes, for a body that keeps count of its parts */ marked: ((h: Hit) => void) | null = null;
  /** seconds since they last called up a wall of ice */ hauled = 9;
  constructor(readonly id: number, readonly name: string, readonly team: 0 | 1, readonly rig: Rig) { rig.setVisible(false); }
  /** What its body is doing, by the names in tape.ts. */
  get move(): MoveName { return this.feet ? this.feet.name : this.manner.slide > 0.5 ? "slide" : "ground"; }
  /** The move it's in the middle of, when it knows better than its manner could guess. */
  get doing() { return this.feet?.body.move ?? null; }
  /** Off the ground. */
  get aloft() { return !!this.feet?.airborne; }
  /** Puts something else in its hands. */
  wear(h: Held) { this.held = h; this.manner.broken = false; this.manner.rearm(); this.gun = this.ruled(fitted(weaponOf(h.id)!, h.parts)); this.drill = drillOf(h.id); this.mag = this.gun.mag; this.reload = 0; this.draw = drawTime(this.gun); this.ads = this.cool = 0; this.kick.reset(); }
  /** Whether its bipod is down, by the rule yours goes by, for its legs to show. The ledge in front is only looked for a few times a second. */
  braced(world: Collision, dt: number) {
    if (!this.alive || !this.gun.bipod) return false; const g = this.gait;
    return bracing(this.gun, g, this.crouch > 0.5, () => { if ((this.sill.t -= dt) <= 0) { this.sill.t = 0.25; this.sill.on = ledged(world, this.rig.j.head, this.facing.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)), this.pos.y); } return this.sill.on; });
  }
  /** when it next looks for a ledge in front, and whether there was one */ private sill = { t: 0, on: false }; private facing = new THREE.Vector3();
  /** What its body is doing, as far as its gun cares. */
  get gait(): Gait { const f = this.feet?.body; return f ? { airborne: f.airborne, sliding: f.move.at === "slide", speed: f.speed } : { airborne: this.air > 0.5, sliding: this.manner.slide > 0.5, speed: Math.hypot(this.vel.x, this.vel.z) }; }
  /** Which way it is looking, with whatever firing and the sway of its sight do to that. Its rounds leave this way. */
  view(o: THREE.Vector3, t: number) { const sw = swayed(swayOf(this.gun, this.ads * this.ads * (3 - 2 * this.ads), this.gait.speed), t + this.id * 7), deg = Math.PI / 180, yaw = this.yaw - this.kick.right * deg + sw.left, pitch = this.pitch + this.kick.up * deg + sw.up; return o.set(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)); }
  /** Turns its view toward `yaw` and `pitch`, as fast as it can turn and no faster. `follow` keeps up with somewhere that is moving, as a hand on a mouse does. */
  turnTo(yaw: number, pitch: number, k: number, most: number, dt: number, follow: boolean) {
    const m = this.meant, ff = follow && m && dt > 0 ? [turn(yaw - m.yaw), pitch - m.pitch] : [0, 0]; this.meant = follow ? { yaw, pitch } : null;
    let dy = turn(yaw - this.yaw) * k + ff[0]!, dp = (pitch - this.pitch) * k + ff[1]!; const L = Math.hypot(dy, dp); if (L > most) { dy *= most / L; dp *= most / L; }
    this.yaw += dy; this.pitch += dp; this.spin = dt > 0 ? Math.min(L, most) / dt : 0; return Math.hypot(turn(yaw - this.yaw), pitch - this.pitch);
  }
  head(o: THREE.Vector3) { return o.copy(this.rig.j.head).lerp(this.rig.j.neck, 0.45); }
  chest(o: THREE.Vector3) { return o.copy(this.rig.j.chest); }
  trace(a: THREE.Vector3, b: THREE.Vector3, slack: number) {
    if (this.guise) return this.guise.trace(this, a, b, slack);
    const j = this.rig.j;
    if (segSeg(a, b, j.pelvis, j.head)[0] > 1.3) return null;
    let best: { zone: Zone; t: number; point: THREE.Vector3 } | null = null, rank = 9;
    // a round that clips both skull and shoulder counts as the skull
    for (const [p, q, r, zone] of HITBOX) { const [d, t] = segSeg(a, b, j[p], j[q]); if (d > r + (zone === "head" ? slack : slack * 0.5)) continue; const k = zone === "head" ? 0 : zone === "torso" ? 1 : 2; if (k < rank) { rank = k; best = { zone, t, point: a.clone().lerp(b, t) }; } }
    return best && { ...best, eye: best.zone === "head" && eyed(this.rig, a, b) };
  }
  hurt(h: Hit) {
    if (!this.alive) return false;
    const full = h.from.human || this.stands, dealt = this.strike(h) * (full ? 1 : 0.34); this.marked?.(h); this.hp -= dealt; if (dealt > 0) this.quiet = 0; this.credit.hurt(this, h.from, dealt, h.weapon); this.flinch = 1; this.wound = { by: h.from, from: h.from.pos.clone(), weapon: h.weapon };
    if (this.hp > 0) { if (dealt > 0 && h.from.team !== this.team) this.fear.feel("hit"); return false; }
    this.alive = false; this.deaths++; this.hang = 0; if (this.guise) { this.guise.fall(this, h); return true; } const blunt = h.tags?.by === "blunt";
    this.rig.startRagdoll(full ? this.vel.clone().addScaledVector(h.dir, blunt ? 4.2 : h.zone === "head" ? 3.2 : 2.2).add(new THREE.Vector3(0, blunt ? 1.8 : h.zone === "head" ? 1.6 : 0.8, 0)) : this.vel, h.point, h.dir.clone().multiplyScalar(full ? (h.zone === "head" ? 13 : blunt ? 12 : 9) : 3).add(new THREE.Vector3(0, !full ? 0.8 : h.zone === "head" || blunt ? 2.6 : 1.4, 0)));
    this.gunVel.copy(this.vel).addScaledVector(h.dir, 1.5).add(new THREE.Vector3(Math.random() - 0.5, 2.4, Math.random() - 0.5));
    return true;
  }
}

/** How loud somebody's footfall is, 0 to 1, by how fast they go and how low: a sprint is the loudest, a walk is quiet and a crouch quietest of all. */
export const tread = (speed: number, crouch: number) => (0.25 + 0.75 * Math.min(1, speed / SPRINT) ** 1.5) * (1 - 0.5 * THREE.MathUtils.clamp(crouch, 0, 1));
/** One frame of a living body: recoil, the pose and the sound of each foot as it comes down. */
export function animate(b: Bot, dt: number, onStep: (b: Bot) => void, world?: Collision) {
  if (b.guise) { b.recoil *= Math.exp(-6 * dt); b.flinch *= Math.exp(-7 * dt); const before = b.phase; b.guise.pose(b, dt); if (b.vel.lengthSq() > 0.5 && (b.phase < before - 0.5 || (before < 0.5 && b.phase >= 0.5))) onStep(b); return; }
  b.recoil *= Math.exp(-14 * dt); b.flinch *= Math.exp(-7 * dt);
  const m = b.manner; m.step(dt, b, b.gun, b.reload > 0 ? b.reload : b.puppet ? undefined : 0); b.hauled += dt; const h = haul(b.hauled);
  b.rig.pose({ dt, pos: b.pos, yaw: b.yaw, pitch: THREE.MathUtils.clamp(b.pitch, -0.9, 0.9), vel: b.vel, crouch: b.crouch * (1 - m.slide), slide: m.slide, dive: m.dive, prone: b.feet ? +b.feet.body.prone : b.prone, tilt: m.tilt, climb: m.climb, reach: m.edge ? m.climb : h.w, rope: m.edge ? grip(m.edge, b.yaw) : h.w ? beckon(h.up, b.pos, b.yaw) : undefined, aim: b.aim, recoil: b.recoil, air: b.air, flinch: b.flinch, act: m.act, at: m.at, n: m.n, broken: m.broken, braced: !!world && b.braced(world, dt) });
  const before = b.phase; b.phase = b.rig.gait.phase; if (b.air < 0.5 && !(m.slide > 0.5 && (b.feet || b.puppet)) && Math.hypot(b.vel.x, b.vel.z) > 1.5 && (b.phase < before - 0.5 || (before < 0.5 && b.phase >= 0.5))) onStep(b);
}
/** One frame of a dead one: the body settles and the gun falls. */
export function collapse(b: Bot, dt: number, world: Collision) {
  if (b.guise) { b.guise.settle(b, dt, world); return; }
  if (b.hang > 0) { b.hang -= dt; return; }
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
  /** Smoke from `team`'s grenade went up here. */ fog(at: THREE.Vector3, team: 0 | 1): void;
  blind(b: Bot, seconds: number): void;
  /** Something heavy landed next to it. */ stagger(b: Bot, push: THREE.Vector3): void;
  dropDecoy(who: Person, p: THREE.Vector3): void;
  /** Someone fired from here, this way, and can't fire again for `cycle` seconds. Whoever is within `earshot` metres hears it. */ heard(who: Person, from: THREE.Vector3, dir: THREE.Vector3, earshot: number, cycle: number): void;
  /** Someone's hands started on something. */ did(who: Person, d: Deed, start: Start): void;
}
/** The short way round to an angle. */
const turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Seconds a frag burns after it leaves a bot's hand, and the least between two grenades from one side. */
/** How far up an unscoped sight a bot waits before it chooses to fire, unless it means to snap the shot off at AIMED. */
const READY = 0.62;
const FUSE = 3.6, NADE_GAP = 15;
/** Metres a reload carries. Seconds a frag always lies there before it goes off, however long it was cooked. */
const EARSHOT = 17, LIE = 1.3;
/** A plain bot's frag: how often it goes in the moment the pin is out, burning the whole fuse a person's does, rather than held to land late; how long a held one lies there; and how often it goes wide, by how far. */
const EARLY = 0.7, HELD = [1.4, 2.1] as const, WIDE = 0.3, WIDE_BY = [4, 8] as const;
/** Metres a sprint carries, how fast counts as one, and seconds between two chances to notice it. */
const FOOTFALL = 14, LOUD = WALK * 1.15, HARK = 0.4;
/** seconds of somebody running on its heels after which it is sure to hear them, whatever its ears */
const DOGGED = 3;
/** the share of bots with no fight that turn on somebody who has chased them a while; the rest run for cover. A sweat turns on them two times in three */
const HUNTED = 0.25;
/** Metres inside which a sprint going by is heard far likelier than further off, at any level that listens at all. */
const STOMP = 6;
/** What the default view shows on a wide screen, as half-angles across and up and down, and how much farther round the corner of an eye something moving still gets noticed. */
const ACROSS = Math.atan(Math.tan(THREE.MathUtils.degToRad(VIEW / 2)) * 16 / 9), UPDOWN = THREE.MathUtils.degToRad(VIEW / 2), CORNER = THREE.MathUtils.degToRad(20);
/** Radians round where it's looking inside which somebody stands out more the nearer the middle they are, as anybody sees what's under their crosshair sooner. */
const FOVEA = THREE.MathUtils.degToRad(15);
/** Radians off inside which it just turns onto something, rather than looking round at it. */
const FLICKED = 0.35;
/** Metres inside which somebody it hadn't seen coming can make one below the sweats panic and run. */
const UPON = 10;
/** Seconds before word from one bot reaches the rest, at the least, and how much longer it can take. */
const WORD = 0.6, WORDY = 0.6;
/** Metres the pop of a smoke grenade carries, and how far from itself a bot puts smoke down between it and somebody. */
const POP = 20, SCREEN = 4.5;
/** Metres inside which a shot it hears always makes it do something, rather than only now and then. */
const NEAR_SHOT = 15;
/** Metres inside which a shot it hears always turns it to look, though only a nearer one makes it do more. */
const HEARD = 30;
/** How often, times its wits, it bothers to look round at a shot farther off than `HEARD`. Gunfire far off is the noise of any match, and most players tune it out. */
const FAR_HEED = 0.15;
/** Seconds a round going past stays on its mind: one stray only turns it to look, a second inside this makes it do something about it. */
const RATTLE = 4;
/** Metres, on a map of ordinary size, inside which a bot can take in a teammate going down and do something about it itself, without waiting to be told. */
const SIGHTED = 15;
/** Looking right at a body or its shooter, a bot never misses it, so one seeing it out of the corner of its eye misses this many times as often as its level's share of drops in view that go past it. */
const ASIDE = 1.8;
/** The least share of the time a bot takes in what a teammate shouts. Sharper ones take in more of it. */
const HEED = 0.6;
/** Spreads tempers as evenly as they can be over however many there are. */
const GOLDEN = 0.6180339887;

/** How a bot's aim settles: to a twentieth in `settle` seconds, and never under a fifth of where it began. It opens by this much for each radian a second its view turns and each metre a second it moves, and more in the air. */
const NARROW = 3, FLOOR = 0.2, TURNED = 0.012, MOVED = 0.002, AIRBORNE = 0.01;
/** Radians a second it can follow somebody across its view and still settle half as fast, for a bot that settles in a second: a slower one follows slower, and tracking skill makes up some of it. */
const FOLLOW = 1.1;
/** Metres inside which it fires from the hip without waiting for the sight. */
const CLOSE = 8;
/** Metres inside which a scope is no use, so it fires a scoped rifle from the hip as you would. */
const HIP = 5;
/** Metres inside which somebody coming at it with a blade out is the one to deal with first. */
const RUSH = 12;
/** Nobody waits for a perfect picture: after this share of its settle time on somebody, it takes a shot twice as far off as it likes, and farther the longer it holds. */
const PATIENT = 0.5;
/** seconds before its next shot that one with no fight at all plants its feet: longer than any bolt takes, so it never steps between shots */
const PLANTED = 1.5;
/** Metres past which it grows impatient faster in step with the range, so a long shot it holds for keeps the same feel in time as a short one, and it never stands out there waiting for the perfect picture a long way off needs. */
const LONG = 25;

/** Where the people are: on one side, so the bots beside them go easy; on both; or nowhere, in a match only bots play, where each stands in for a person to the other side. */
export type Playing = "one side" | "both sides" | "nobody";

/** `who` is the one it's meant for. */
interface Throw { kind: NadeId; to: THREE.Vector3; who?: number }
interface Duo { pin: Bot; move: Bot; until: number }

/** Runs every bot, and quietly directs them so there is always somebody to shoot at. */
export class Squad implements Cast {
  bots: Bot[] = [];
  private taken = new Map<Post, Bot>(); private now = 0; /** when each one last fired, which anybody looking their way would notice */ private loud = new Map<number, number>(); /** what one bot has told the others, and when it gets to them */ private said: { t: number; go: () => void }[] = []; private made = 0; private pathBudget = 0;
  private e = new THREE.Vector3(); private h = new THREE.Vector3(); private d = new THREE.Vector3(); private u = new THREE.Vector3();
  /** for each two that might see each other, the bit of the map that last stood between them: most of the time it still does */ private hid = new Map<number, number>();
  /** the last second of everyone, so a bot only knows where somebody was a reaction time ago */ private past = new Map<Actor, Past>();
  /** how much farther apart fights are here than on a map the size of a street, for scoped rifles and for the rest */ private reach: number; private near: number;
  /** what each side knows about where people keep killing it from */ readonly haunts: [Haunts, Haunts]; /** the last half-minute, set by whoever keeps the clock */ rush = false; private rallied = [-99, -99]; private lobbed = [-99, -99]; private cans: { b: Bot; n: number; kind: NadeId; pos: THREE.Vector3; vel: THREE.Vector3; t: number; /** seconds from the pin to the bang */ fuse: number; down: boolean; to: THREE.Vector3; /** who it was meant for */ who?: number }[] = []; private thrown = 0;
  /** sounds heard by each side */ private sights = [new Map<number, Sight>(), new Map<number, Sight>()] as const; /** one of each side firing at a corner while another goes round it */ private duo: [Duo | null, Duo | null] = [null, null];
  /** what legs like yours know about this map */ private ground: Ground; /** which legs you're playing with, so theirs are never better */ legs: Legs = "classic"; /** how hard everything is pulled down, as a share of normal, and what a room does to guns and hits */ gravity = 1; private room: Rules | null = null;
  private skills: [BotSkill, BotSkill];
  constructor(private def: MapDef, private world: Collision, private nav: Nav, skill: BotSkill | [BotSkill, BotSkill], private people: () => Person[], private bullets: Bullets, private hooks: SquadHooks, private makeRig: (team: 0 | 1) => Rig, sizes: [number, number], private playing: Playing = "one side", /** levels other than `skill` that a share of them are, as in a lobby of people */ private lobby: readonly { skill: BotSkill; share: number }[] = []) {
    this.skills = Array.isArray(skill) ? skill : [skill, skill];
    this.reach = def.wide?.reach ?? 1; this.near = Math.sqrt(this.reach); this.haunts = [new Haunts(this.skills[0].camp, !this.skills[0].spite), new Haunts(this.skills[1].camp, !this.skills[1].spite)]; this.ground = new Ground(world, nav, def, below(def));
    for (let i = 0; i < sizes[1]; i++) this.add(1); for (let i = 0; i < sizes[0]; i++) this.add(0);
  }
  /** Neither side's bots go easy. */
  private get even() { return this.playing !== "one side"; }
  /** Nobody is playing, so every bot stands in for a person. */
  private get unmanned() { return this.playing === "nobody"; }
  /** Who the bots play against as they would a person: the people, or with nobody playing, every bot. */
  private rivals(): readonly Actor[] { return this.unmanned ? this.bots : this.people(); }
  private rival(a: Actor) { return a.human || this.unmanned; }
  add(team: 0 | 1) {
    const i = this.made++, used = new Set(this.bots.map((b) => b.name)), name = NAMES[team]!.find((n) => !used.has(n)) ?? `bot_${i}`, b = new Bot(100 + i, name, team, this.makeRig(team));
    b.nerve = this.nerves[team] = (this.nerves[team] + GOLDEN) % 1; b.skill = this.deal(b.nerve, team); b.brain = { do: "dead", at: this.now - 9 + (i % 5) * 0.5 }; b.feet = new Feet(b, this.ground, (kind, at) => this.hooks.cue(b, kind, at)); b.stands = this.unmanned; this.dress(b); this.bots.push(b); return b;
  }
  /** Each side's bots spread their tempers evenly, so even a few of them have their share of sweats. */
  private nerves: [number, number] = [Math.random(), Math.random()];
  /** Which skill a bot with this nerve gets: the lobby's shares first, then the squad's own. */
  private deal(nerve: number, team: 0 | 1): BotSkill { let n = nerve; for (const { skill, share } of this.lobby) { if (n < share) return own(skill, n / share); n -= share; } return own(this.skills[team], n / (1 - this.lobby.reduce((t, l) => t + l.share, 0))); }
  private dress(b: Bot) { const r = this.room; if (r) { b.ruled = (g) => ruled(g, r); b.strike = (h) => strike(r, h.zone, h.weapon, h.damage); } }
  /** Plays by a private room's rules from now on. */
  rule(r: Rules) { this.room = r; this.gravity = r.gravity / 100; this.legs = r.feet === "own" ? "classic" : r.feet; for (const b of this.bots) this.dress(b); }
  /** Stands one here, facing this way. */
  put(team: 0 | 1, at: THREE.Vector3, yaw: number) { const b = this.add(team); b.home = { at: at.clone(), yaw }; this.spawn(b); animate(b, 0, () => {}); return b; }
  /** Makes them all this good from now on. What they'd worked out about anyone is forgotten. */
  train(skill: BotSkill) {
    this.skills = [skill, skill]; this.lobby = [];
    for (const b of this.bots) {
      b.skill = this.deal(b.nerve, b.team);
      b.grudge = null;
      b.fear.reset(b.nerve, b.skill.fight);
      b.routes = new Routes(); b.watch = null;
      b.sighting = null;
      b.report = null;
      if (b.brain.do === "bait") b.brain = { do: "think" };
    }
    this.haunts[0] = new Haunts(skill.camp, !skill.spite);
    this.haunts[1] = new Haunts(skill.camp, !skill.spite);
    this.said = [];
    for (const side of this.sights) side.clear();
    this.duo = [null, null];
  }
  /** Makes them this good from their next life, so nobody changes in the middle of a fight. Who they are and what they know stays. */
  season(skill: BotSkill) { this.skills = [skill, skill]; for (const b of this.bots) this.stale.add(b); }
  private stale = new WeakSet<Bot>();
  /** How often its legs did each thing, for the reports. */
  get tally() { return this.ground.tally; }
  /** The way there, with the jumps and climbs in it if it knows them. */
  private way(b: Bot, to: THREE.Vector3, toll?: (x: number, z: number) => number): Way[] | null { return b.feet!.path(to, this.round(toll)); }
  /** `toll` with whatever stands on the map just now in it, so a way goes round a wall while there is a way round. */
  private round(toll?: (x: number, z: number) => number) { const w = this.world; return w.blocks.length ? (x: number, z: number) => (toll ? toll(x, z) : 1) * (w.walled(x, z, 0.6) ? 60 : 1) : toll; }
  /** Something went up or came down. Whoever was on their way through there thinks again. */
  private stirred = 0;
  private barred() { if (this.stirred === this.world.stirred) return; this.stirred = this.world.stirred; for (const b of this.bots) { const br = b.brain; if (!b.alive || br.do !== "travel") continue; let from = b.pos; for (let i = br.i; i < br.path.length; i++) { const to = br.path[i]!; if (!this.world.clear(this.h.copy(from).setY(from.y + 0.9), this.d.copy(to).setY(to.y + 0.9)) && this.world.bare.clear(this.h, this.d)) { b.brain = { do: "think" }; break; } from = to; } } }
  /** Gives up one seat, a dead bot's if there is one. */
  drop(team: 0 | 1) { const mine = this.bots.filter((b) => b.team === team), b = mine.find((o) => !o.alive) ?? mine.at(-1); if (!b) return null; this.release(b); this.past.delete(b); this.bots.splice(this.bots.indexOf(b), 1); for (const o of this.bots) if (o.target === b) { o.target = null; o.seen = false; } return b; }
  /** Whoever a bot's plans revolve around: the nearest rival alive, enemies first. An enemy counts from where its side last saw or heard them, and one nobody has word of comes last. Another bot on its own side never counts. */
  private focus(b: Bot): Actor | null { let best: Actor | null = null, bs = Infinity; for (const p of this.rivals()) { const foe = p.team !== b.team; if (!foe && !p.human) continue; const at = foe ? this.intel(b.team, p.id, b)?.at : p.pos, v = (at ? at.distanceTo(b.pos) : 200 * this.reach) + (foe ? 0 : 30 * this.reach) + (p.alive ? 0 : 500); if (v < bs) { bs = v; best = p; } } return best; }
  /** The freshest word a side has of where somebody is: what it last saw or heard of them, or the spot they keep killing from. */
  private intel(team: 0 | 1, id: number, b?: Bot): { at: THREE.Vector3; t: number } | null { const s = b ? this.word(b, id) : this.sights[team].get(id), h = this.haunts[team].of(id), ht = h ? this.now - h.quiet : -Infinity; return s && s.t >= ht ? s : h ? { at: h.at, t: ht } : null; }
  private word(b: Bot, id: number): Sight | undefined {
    const sound = this.sights[b.team].get(id), own = b.sighting, report = b.report;
    const heard = report?.who.id === id && report.until > this.now && report.t > (sound?.t ?? -Infinity) ? report : sound;
    return own?.who.id === id && own.who.alive && this.now - own.t < 10 && own.t >= (heard?.t ?? -Infinity) ? own : heard;
  }
  /** Says it to its side, who hear it a moment later. */
  private say(go: () => void) { this.said.push({ t: this.now + WORD + Math.random() * WORDY, go }); }
  /** The clever things a side does. Bots beside a lone player only do the grenades, or they'd win it for them. */
  private craft(b: Bot) { return b.team === 1 || this.even ? b.skill.craft : undefined; }
  private teamwork(b: Bot) { return !!this.craft(b)?.teamwork; }
  get enemies() { return this.bots.filter((b) => b.team === 1); }

  private sees(who: Actor, p: THREE.Vector3, lift = 1.5) { return this.world.clear(who.head(this.e), this.h.set(p.x, p.y + lift, p.z)); }

  private spawn(b: Bot) {
    // it comes back near the fight only if its side knows where that is. Keeping it out of somebody's face is the game's doing, as it is for yours
    b.report = null;
    const who = this.focus(b), foe = !!who && who.team !== b.team, pp = !who ? undefined : foe ? this.intel(b.team, who.id, b)?.at : who.pos, side = b.team === 1 ? -1 : 1, spots = this.def.spawns[b.team].map((s) => new THREE.Vector3(...s));
    if (pp) for (let i = 0; i < 10; i++) { const p = this.def.posts[Math.floor(Math.random() * this.def.posts.length)]!; spots.push(new THREE.Vector3(...p.cover)); }
    let best = spots[0]!, bs = -Infinity;
    for (const s of spots) {
      let v = Math.random() * 1.2; if (pp) v += -Math.abs(s.distanceTo(pp) - (foe ? 44 * this.reach : 14 * this.near)) * (0.05 / this.reach) + Math.sign((s.z - pp.z) * side) * 1.6;
      if (who) { if (foe && who.alive && s.distanceTo(who.pos) < 20) v -= 6; if (this.sees(who, s)) v -= foe ? 9 : 2; }
      for (const o of this.bots) if (o.alive && o.team !== b.team && o.pos.distanceTo(s) < 9) v -= 3;
      for (const p of this.people()) if (p !== who && p.alive && p.team !== b.team && p.pos.distanceTo(s) < 14) v -= 5;
      if (v > bs) { bs = v; best = s; }
    }
    const n = this.nav.nearest(b.home?.at ?? best); if (n < 0) return; if (this.stale.delete(b)) b.skill = this.deal(b.nerve, b.team);
    b.pos.set(this.nav.x[n]!, this.nav.y[n]!, this.nav.z[n]!); b.vel.set(0, 0, 0); b.hp = 100; b.alive = true; b.life++; b.target = null; b.seen = false; b.crouch = 0; b.aim = 0; b.focus.reset(this.wide(b)); b.flinch = 0; b.blind = -9; b.flee = null; b.steady = Math.random() < b.skill.steady;
    b.fear.reset(b.nerve, b.skill.fight);
    b.wound = b.felt = b.mind = b.burnt = b.lost = b.fog = b.flick = b.nerved = b.steeled = b.hunted = null; b.sighting = null; b.dogged = 0; b.snap = Math.random() < b.skill.quick; b.spot.clear(); b.quarry = undefined; b.fresh = b.chase = false; b.shy = 0; b.burst = 0; b.cook = null; b.manner = new Manner();
    const was = b.held; b.wear(choose({ allow: this.room ? (id) => allows(this.room!, id) : undefined, last: b.life > 1 ? was : null })); if (b.held !== was || b.life === 1) this.hooks.arm(b);
    b.yaw = b.home?.yaw ?? (b.team === 1 ? Math.PI : 0); b.pitch = 0; b.brain = { do: "think" }; b.feet!.place(b.pos, b.yaw); b.rig.setVisible(true);
  }

  private release(b: Bot) { b.watch = null; for (const [p, o] of this.taken) if (o === b) this.taken.delete(p); }

  /** The spot this bot's side has had the most trouble from, near enough to do something about. */
  private hot(b: Bot, all = false): { h: Haunt; id: number; heat: number } | null {
    const mine = this.haunts[b.team]; let best: { h: Haunt; id: number; heat: number } | null = null;
    for (const p of all ? this.foes(b.team) : this.rivals()) { const h = mine.of(p.id), heat = mine.heat(p.id); if (p.team !== b.team && h && heat > (best?.heat ?? 0) && h.at.distanceTo(b.pos) < 80 * this.reach) best = { h, id: p.id, heat }; } return best;
  }
  private foes(team: 0 | 1): Actor[] { return [...this.people(), ...this.bots].filter((a) => a.alive && a.team !== team); }
  /** Every bot finds its own way: the same trip costs each of them a little differently, block by block, so they don't walk in line. */
  private ways(b: Bot, avoid?: Pick<Haunt, "at" | "watch">) {
    const k = b.id * 7 + b.life, hot = avoid ? null : this.hot(b), shy = avoid ?? (hot && this.wary(b, hot.heat) ? hot.h : null);
    // one that has taken in where the camper is keeps out of its sight on the way, through cover, as far round as that takes
    return (x: number, z: number) => { const s = Math.sin(Math.floor(x / 5) * 12.9 + Math.floor(z / 5) * 78.2 + k) * 43758.5; return (1 + (s - Math.floor(s)) * 0.5) * (shy && this.exposed(shy, x, z) ? 6 : 1); };
  }
  /** Whether this one, this life, acts on a spot that hot. The hotter it gets the more of them do, and the sharper they are the likelier, though never all of them. */
  private wary(b: Bot, heat: number) { const s = Math.sin(b.id * 91.7 + b.life * 13.1) * 43758.5; return s - Math.floor(s) < heat * (0.4 + 0.5 * b.skill.wits); }
  private sightlines = new WeakMap<Pick<Haunt, "at" | "watch">, { at: THREE.Vector3; seen: Map<number, boolean> }>();
  /** Whether the ground at x, z is in the view from where somebody keeps killing, out the way they've been shooting. Worked out a block at a time and kept. */
  private exposed(h: Pick<Haunt, "at" | "watch">, x: number, z: number) {
    let m = this.sightlines.get(h); if (!m || m.at.distanceTo(h.at) > 2) this.sightlines.set(h, m = { at: h.at.clone(), seen: new Map() });
    const bx = Math.floor(x / 5), bz = Math.floor(z / 5), key = bx * 4096 + bz, known = m.seen.get(key); if (known !== undefined) return known;
    const cx = bx * 5 + 2.5, cz = bz * 5 + 2.5, dx = cx - h.at.x, dz = cz - h.at.z, L = Math.hypot(dx, dz); let out = false;
    if (L > 4 && L < 110 * this.reach && (dx * h.watch.x + dz * h.watch.z) / L > 0.5) { const n = this.nav.nearest(new THREE.Vector3(cx, h.at.y, cz), 6, true, 0.2); if (n >= 0) out = this.world.clear(new THREE.Vector3(h.at.x, h.at.y + 1.6, h.at.z), new THREE.Vector3(this.nav.x[n]!, this.nav.y[n]! + 1.2, this.nav.z[n]!)); }
    m.seen.set(key, out); return out;
  }
  /** A way round to someone's spot that keeps out of the direction they've been shooting. */
  private flank(b: Bot, h: Pick<Haunt, "at" | "watch">, id: number, revenge?: Grudge) {
    // Share the cached sightlines when the team also knows the same perch.
    const shared = revenge && this.haunts[b.team].of(id), danger = shared && shared.at.distanceTo(h.at) < 3 ? shared : h;
    const own = this.ways(b, revenge ? danger : undefined);
    const path = this.way(b, h.at, revenge
      ? (x, z) => own(x, z) * (revenge.fell.some((p) => (p.x - x) ** 2 + (p.z - z) ** 2 < 49) ? 3 : 1)
      : (x, z) => own(x, z) * (this.exposed(h, x, z) ? 5 : 1));
    if (!path?.length || path.at(-1)!.distanceTo(h.at) > 6) return false;
    b.brain = { do: "travel", path, i: 0, post: null, stuck: 0, after: id, revenge, screen: !!revenge }; this.rallied[b.team] = this.now; return true;
  }

  private plan(b: Bot) {
    this.release(b);
    if (b.home) { const path = b.home.at.distanceTo(b.pos) < 1 ? null : this.way(b, b.home.at, this.ways(b)); b.brain = path?.length ? { do: "travel", path, i: 0, post: null, stuck: 0 } : { do: "stand" }; return; }
    const g = b.grudge, ready = this.now - this.rallied[b.team]! > b.skill.rally, hot = this.hot(b), mates = this.bots.filter((o) => o !== b && o.alive && o.team === b.team);
    const flankers = ready && (g?.goes || hot) ? mates.filter((o) => o.brain.do === "travel" && o.brain.after !== undefined).length : 0;
    if (ready && g?.goes && !b.seen && this.free(b) && flankers < b.skill.push && g.at.distanceTo(b.pos) < 80 * this.reach) {
      g.goes = false;
      this.flank(b, g, g.killer.id, g);
      return;
    }
    // it plans on what its side knows. Nobody has word of the enemy, and it plays the map: down a lane, or a spot that holds its half
    const who = this.focus(b), foe = !!who && who.team !== b.team, known = !who ? null : foe ? this.intel(b.team, who.id, b) : { at: who.pos, t: this.now }, pp = known?.at, side = b.team === 1 ? -1 : 1, urgent = foe && !!who?.alive && !!known && this.now - known.t > 2.5, fresh = foe && !!known && this.now - known.t < 5, walk = !urgent && Math.random() >= (fresh ? b.skill.hurry + (1 - b.skill.hurry) * 0.3 : b.skill.hurry), screen = Math.random() < b.skill.smokes, sniper = b.drill.charge > 0;
    // one at a time, a few seconds apart: a camper gets a steady trickle, never the whole side at once. Whatever it carries, a scope included
    if (hot && ready && flankers < Math.ceil(hot.heat * b.skill.push) && this.flank(b, hot.h, hot.id)) return;
    const watching = hot ? mates.filter((o) => "post" in o.brain && o.brain.post && o.mind?.at === hot.h.at).length < 1 + Math.round(hot.heat * b.skill.push) : false;
    if (Math.random() < (!pp ? 0.5 : foe ? 0.22 : 0.3) && !urgent && !watching) {
      const lane = this.def.lanes[Math.floor(Math.random() * this.def.lanes.length)]!, fwd = b.team === 1 ? [...lane].reverse() : lane;
      const goal = fwd.find((p) => (p[2] - b.pos.z) * -side > (14 + Math.random() * 16) * this.near) ?? fwd.at(-1)!;
      const path = this.way(b, this.d.set(...goal), this.ways(b)); if (path?.length) { b.brain = { do: "travel", path, i: 0, post: null, stuck: 0, walk, screen }; return; }
    }
    const route = b.skill.routes && foe && who && !fresh && !watching && !b.target && !(b.lost && this.now < b.lost.until) && !(b.mind && this.now < b.mind.until) ? b.routes.watch(who, this.now) : null;
    let best: Post | null = null, bs = -Infinity, over = false, coversRoute = false; const eye = hot && new THREE.Vector3(hot.h.at.x, hot.h.at.y + 1.5, hot.h.at.z);
    for (let i = 0; i < 16; i++) {
      const p = this.def.posts[Math.floor(Math.random() * this.def.posts.length)]!; if (this.taken.has(p) || p === b.burnt) continue;
      this.d.set(...p.peek); const db = this.d.distanceTo(b.pos);
      let v = Math.random() * 1.6 - db * (0.035 / this.near) + (p.marksman ? (sniper ? 1.5 : -2.5) : 0);
      if (!pp) v -= Math.abs(this.d.z - side * 12 * this.near) * (0.05 / this.reach);
      else if (foe) { const dp = this.d.distanceTo(pp); v += dp < 11 ? -5 : dp > 78 * this.reach ? -2 : 0.6 - Math.abs(dp - b.drill.range * (sniper ? this.reach : this.near)) * (0.02 / this.near); if (this.world.clear(this.e.set(pp.x, pp.y + 1.6, pp.z), this.h.set(this.d.x, this.d.y + 1.5, this.d.z))) v += urgent ? 6 : 2.1; v += Math.sign((this.d.z - pp.z) * side) * 1.3; }
      else { v += -Math.abs(this.d.z - pp.z) * (0.05 / this.reach) + (p.team === b.team ? 1 : 0); if (this.d.distanceTo(pp) < 4) v -= 3; }
      const view = watching && eye!.distanceTo(this.d) > 11 && this.world.clear(eye!, this.h.set(this.d.x, this.d.y + 1.5, this.d.z)); if (view) v += 5;
      const distance = route ? this.d.distanceTo(route.at) : 0;
      const covers = !!route && distance > 11 && distance < 78 * this.reach && this.world.clear(this.e.copy(route.at).setY(route.at.y + 1.2), this.h.set(this.d.x, this.d.y + 1.5, this.d.z));
      if (covers) v += 3;
      if (v > bs) { bs = v; best = p; over = view; coversRoute = covers; }
    }
    if (!best) return;
    const path = this.way(b, this.d.set(...best.cover), this.ways(b)); if (!path) return;
    if (route && coversRoute) b.watch = { ...route, post: best };
    this.taken.set(best, b); b.shy = 0; b.brain = { do: "travel", path, i: 0, post: best, stuck: 0, walk, screen }; if (over && !(b.lost && this.now < b.lost.until)) b.mind = { at: hot!.h.at, until: this.now + 25 };
  }

  update(dt: number) {
    this.now += dt; this.pathBudget = 2; this.barred(); const g = this.ground; g.now = this.now; g.legs = this.legs; g.gravity = this.gravity;
    // A delivery can queue a relay. Only visit messages present at the start of this tick.
    for (let i = 0, end = this.said.length; i < end;) {
      const message = this.said[i]!;
      if (message.t > this.now) { i++; continue; }
      this.said.splice(i, 1);
      end--;
      message.go();
    }
    for (const p of this.people()) if (p.decoy && p.decoy.until < this.now) p.decoy = null;
    const actors = [...this.people(), ...this.bots];
    for (const h of this.haunts) h.update(dt); this.keep(actors); this.hark(); this.nades(dt);
    for (const a of actors) if (a.alive) { let p = this.past.get(a); if (!p) this.past.set(a, (p = new Past())); p.note(this.now, a.chest(this.h), a.vel); }
    for (const b of this.bots) {
      b.feet!.body.stout = this.rush ? FINAL.stamina : 1;
      if (!b.alive) {
        if (b.brain.do !== "dead") { this.release(b); this.mourn(b); b.brain = { do: "dead", at: this.now }; }
        const since = this.now - (b.brain as { at: number }).at;
        if (since < 6 && b.rig.root.visible) collapse(b, dt, this.world);
        if (since > (b.team === 1 || this.even ? 2.4 : 3.2)) this.spawn(b);
        continue;
      }
      if (b.skill.shoots && !b.home && b.hp < 100 && (b.quiet += dt) > HEAL.after) b.hp = healed(b.hp, dt, b.quiet);
      this.look(b, dt); b.fear.update(dt, b.seen); this.wake(b); this.act(b, dt); this.shoot(b, dt); animate(b, dt, this.hooks.step, this.world);
    }
  }
  /** Forgets whoever died, and lets a pair split up once it's over. */
  private keep(actors: Actor[]) {
    for (const a of actors) if (!a.alive) for (const t of [0, 1] as const) { this.sights[t].delete(a.id); this.haunts[t].died(a.id); }
    for (const b of this.bots) {
      if (b.report && (b.report.until <= this.now || !b.report.who.alive || !actors.includes(b.report.who))) {
        if (b.lost?.at === b.report.at) b.lost = null;
        b.report = null;
      }
      if (b.sighting && !b.sighting.who.alive) b.sighting = null;
      const g = b.grudge;
      if (!g) continue;
      const sight = this.word(b, g.killer.id);
      if (!g.killer.alive || !actors.includes(g.killer) || this.now - g.t >= GRUDGE_TIME || (sight?.seen && sight.t > g.t && sight.at.distanceTo(g.at) > SPOT)) b.grudge = null;
    }
    this.duo.forEach((d, i) => { if (d && (this.now > d.until || !d.pin.alive || !d.move.alive || !(d.move.seen || (d.move.brain.do === "travel" && d.move.brain.rush)))) this.duo[i] = null; });
  }
  /** Somebody sprinting close by is loud, and the longer they keep at it the surer it is to hear them. Whoever notices turns to about where it came from, unless they are coming after it: then it most often runs for cover first, and the more fight it has the likelier it turns to fight instead. */
  private harked = 0;
  private hark() {
    if (this.now < this.harked) return; this.harked = this.now + HARK;
    for (const p of this.rivals()) {
      const team = p.team ? 0 : 1; if ((team === 0 && !this.even) || !p.alive || Math.hypot(p.vel.x, p.vel.z) < LOUD) continue;
      for (const b of this.bots) {
        const D = b.pos.distanceTo(p.pos); if (!b.alive || b.team !== team || b.target || this.now < b.blind || D > FOOTFALL || !b.skill.listen) continue;
        b.dogged = this.now - b.doggedAt > HARK * 2.5 ? HARK : Math.min(DOGGED, b.dogged + HARK); b.doggedAt = this.now; const l = b.skill.listen + (1 - b.skill.listen) * b.dogged / DOGGED;
        if (Math.random() >= (D < STOMP ? Math.max(l, 0.3 + b.skill.listen) : l)) continue;
        if (D < UPON) this.panic(b, p, this.guess(b, p.pos));
        if (b.hunted !== p && (p.vel.x * (b.pos.x - p.pos.x) + p.vel.z * (b.pos.z - p.pos.z)) / (D || 1) > LOUD / 2 && (b.hunted = p) && Math.random() >= HUNTED + (1 - HUNTED) * b.skill.fight * 0.6 && this.free(b) && b.brain.do !== "hide" && !(b.brain.do === "travel" && b.brain.bolt) && this.bolt(b, p.pos)) { b.lost = { at: this.guess(b, p.pos), until: this.now + 5 }; continue; }
        const at = this.guess(b, p.pos); this.sights[team].set(p.id, { at, going: new THREE.Vector3(), t: this.now }); b.quarry = p.id; b.lost = { at, until: this.now + 5 }; this.alert(b, at, 1.5, this.beat(b));
      }
    }
  }
  /** Where somebody it lost has got to by now, if they kept going the way they were. Only from what it saw or heard. */
  private headed(b: Bot): THREE.Vector3 | null {
    const s = b.quarry === undefined ? undefined : this.word(b, b.quarry); if (!s || s.going.length() < 2 || this.now - s.t > 4) return null;
    const n = this.nav.nearest(s.at.clone().addScaledVector(s.going, Math.min(this.now - s.t + 1, 2.2)), 3); if (n < 0) return null; const at = new THREE.Vector3(this.nav.x[n]!, this.nav.y[n]!, this.nav.z[n]!); return Math.abs(at.y - s.at.y) < 4 ? at : null;
  }
  /** A bot went down. Its side learns where from, and whoever is nearest looks that way. */
  private mourn(b: Bot) {
    const s = b.wound; if (!s || s.by.team === b.team) return;
    const grenade = Object.values(NADES).some((n) => n.name === s.weapon);
    if (grenade) { this.witnesses(b, null); return; }
    if (!b.home && b.skill.spite && (b.team === 1 || this.even) && this.rival(s.by)) {
      const spite = b.skill.spite * (0.8 + 0.2 * b.skill.fight);
      b.grudge = resent(b.grudge, s.by, s.from, b.pos, this.now, spite, Math.random());
    }
    if (this.rival(s.by)) this.haunts[b.team].killed(s.by.id, s.from, b.pos, s.by.human && (s.by as Person).notice > 0.3 ? 0.6 : 1); else if (this.craft(b)) this.haunts[b.team].killed(s.by.id, s.from, b.pos);
    this.witnesses(b, s.from);
    // it saw where that came from as it went down, as you would, and says so
    if (this.teamwork(b)) this.say(() => { this.bots.filter((o) => o.alive && o.team === b.team && this.teamwork(o) && !o.target && o.pos.distanceTo(b.pos) < 30).forEach((o) => { if (Math.random() < HEED + (1 - HEED) * o.skill.wits) this.alert(o, s.from, 3); });
      if (this.rival(s.by) && s.by.alive) this.trade(b, s.from); });
  }
  /** Looks at that place for a while, slowing to a walk if it was running, since nobody looks round at a run. Something it only `glances` at doesn't slow it: running, it carries on. */
  private alert(b: Bot, at: THREE.Vector3, secs: number, beat = 0, glances = false) { b.mind = { at, until: this.now + secs }; b.nextLook = 0; this.flickTo(b, at, beat); const br = b.brain; if (br.do === "travel" && !br.bolt && !glances) br.walk = true; }
  /** It looks round at `at`, after `beat` seconds of taking in that something's there, unless it's looking that way already. A look round it is already waiting to start keeps its time, so a sound that keeps coming can't put it off for ever. */
  private flickTo(b: Bot, at: THREE.Vector3, beat: number) { if (b.flick && !b.flick.from) return; if (Math.abs(turn(Math.atan2(-(at.x - b.pos.x), -(at.z - b.pos.z)) - b.yaw)) >= FLICKED) b.flick = { at: this.now + beat, dur: 0, from: null, to: null }; }
  /** Somebody right on top of it, seen or heard: anybody with a round in the gun turns on them. Caught with nothing to fire, once each time it meets them, one with less fight may run for it instead; a sweat never does. */
  private panic(b: Bot, who: Actor, from: THREE.Vector3) {
    if (b.nerved === who) return; b.nerved = who; const f = b.skill.fight; if (f >= 1 || (b.reload <= 0 && b.mag > 0) || Math.random() >= (1 - f) * 0.35 + 0.05) return;
    if (this.free(b) && b.brain.do !== "hide" && !(b.brain.do === "travel" && b.brain.bolt) && (this.bolt(b, from) || this.scram(b, from))) { b.fresh = false; b.flick = null; if (b.brain.do === "travel") b.brain.scared = true; }
  }
  /** Whether `a` has fired since then: a person as anybody near heard it, a bot by the kick of its gun. */
  private firing(a: Actor, since: number) { return a.human ? (this.loud.get(a.id) ?? -99) >= since : (a as Bot).recoil > 0.05; }
  /** `a` is on its way at `b` with a knife or the like out, and not far off. */
  private charging(b: Bot, a: Actor) { const h = (a as Actor & { held?: Held }).held, D = a.pos.distanceTo(b.pos); return a.team !== b.team && D < RUSH && !!h && !!weaponOf(h.id)?.blade && (a.vel.x * (b.pos.x - a.pos.x) + a.vel.z * (b.pos.z - a.pos.z)) / D > 3; }
  /** Somebody coming at it with a blade: the steadier and sharper it is, the likelier it gives ground as it shoots, the way you'd back off from a knife. */
  private brace(b: Bot, a: Actor) {
    if (b.steeled === a) return; b.steeled = a; if (!this.free(b) || b.brain.do === "hide" || Math.random() >= b.skill.fight * 0.6 + b.skill.wits * 0.3) return;
    if (this.scram(b, a.pos) && b.brain.do === "travel") { b.brain.bolt = false; b.brain.walk = true; b.fresh = false; }
  }
  /** The pause before it does anything about a surprise, a "wait, what?" as long as a good part of its look round: a sweat hardly has one. Somebody it was facing all along gets none. */
  private beat(b: Bot) { return b.skill.flick * (0.6 + 0.4 * Math.random()); }
  /** The two nearest squadmates go straight for the one who did it, before they've reset. */
  private trade(b: Bot, from: THREE.Vector3) {
    let left = 2; const free = this.bots.filter((o) => o.team === b.team && !o.target && this.teamwork(o) && this.free(o) && o.pos.distanceTo(b.pos) < 26 * this.near).sort((p, q) => p.pos.distanceToSquared(b.pos) - q.pos.distanceToSquared(b.pos)).slice(0, 4);
    for (const o of free) {
      if (!left) return;
      o.lost = { at: from.clone(), until: this.now + 6 }; o.mind = { at: from, until: this.now + 3 }; o.nextLook = 0;
      if (this.swing(o, from) || this.push(o, from)) left--;
    }
  }
  /** Steps straight out if its cover looks at that place. */
  private swing(b: Bot, at: THREE.Vector3) {
    const br = b.brain; if ((br.do !== "hide" && br.do !== "bait" && br.do !== "peek") || !this.world.clear(at.clone().setY(at.y + 1.5), this.h.set(...br.post.peek).setY(br.post.peek[1] + 1.5))) return false;
    this.out(b, br.post, true); return true;
  }
  heard(who: Actor, from: THREE.Vector3, dir: THREE.Vector3, earshot: number, cycle: number) {
    this.loud.set(who.id, this.now); let near: Bot | null = null, nd = Infinity;
    for (const b of this.bots) {
      if (!b.alive || b.team === who.team) continue; const c = b.chest(this.h).sub(from), D = c.length(), along = c.dot(dir), off = along > 2 ? c.addScaledVector(dir, -along).length() : Infinity, br = b.brain;
      if (D < earshot) { if (D < nd) { nd = D; near = b; } if (!b.target) { b.nextLook = 0; if (D < NEAR_SHOT) this.startle(b, from); else if (D < HEARD && b.skill.shoots) this.alert(b, this.guess(b, from), 2.5, this.beat(b), true); else if (Math.random() < b.skill.wits * FAR_HEED) b.mind = { at: this.guess(b, from), until: this.now + 2 }; } }
      if (off >= 1.1 && (along <= 2 || !b.skill.craft)) continue;
      if (off < 1.1) {
        if (this.world.clear(from, this.u.copy(from).addScaledVector(dir, along), -1, who.team)) b.fear.feel("miss");
        this.spook(b, from); b.rattle = (this.now - b.rattled < RATTLE ? b.rattle : 0) + 1; b.rattled = this.now; if (!b.target) { if (off < 0.5 || b.rattle >= 2) this.startle(b, from); else if (b.skill.shoots) this.alert(b, this.guess(b, from), 2.5, this.beat(b), true); }
      }
      if (!b.skill.craft) continue;
      // it fell for the shoulder, and has a bolt to work before the next one
      if (br.do === "bait" && !br.taken && off < 2.6 && cycle > 0.4) { br.taken = true; br.until = this.now + b.skill.lag; }
    }
    if (!near) return; const team = who.team ? 0 : 1, at = this.floored(this.guess(near, from).setY(from.y - 1.5));
    // a shot heard from about where they've been killing from is them still there, not them moved on: a far ear can't tell a few metres, but every shot more from there narrows it
    const h = this.haunts[team].heard(who.id, at, dir, this.blur(near, from) + 2, cycle); this.sights[team].set(who.id, { at: h.at.clone(), going: new THREE.Vector3(), t: this.now });
    // a bolt to work is the best moment there is to step out
    if (cycle > 0.4) this.storm(team, at, 3, (o) => o.pos.distanceTo(from) < earshot ? o.skill.craft?.punish ?? 0 : 0, false);
  }
  private witnesses(b: Bot, from: THREE.Vector3 | null) {
    for (const o of this.bots) {
      if (!o.alive || o.team !== b.team || this.now < o.blind || !this.sawDrop(o, b, from)) continue;
      o.fear.feel("death");
      if (from && !o.target) this.startle(o, from);
    }
  }
  /** Whether `o` takes in `b` going down: only with the body in view and nothing between them, and even then one looking elsewhere, busier the more it's reloading, can miss it. Looking right at the body or the shooter, it never does. */
  private sawDrop(o: Bot, b: Bot, from: THREE.Vector3 | null) {
    const eye = o.head(new THREE.Vector3()), body = b.chest(new THREE.Vector3()), off = (p: THREE.Vector3) => Math.abs(turn(Math.atan2(-(p.x - eye.x), -(p.z - eye.z)) - o.yaw));
    if (eye.distanceTo(body) > SIGHTED * this.near || off(body) > ACROSS + CORNER || !this.world.clear(eye, body, -1, o.team) || this.hooks.smoked(eye, body)) return false;
    if (off(body) < FOVEA || (from && off(from) < FOVEA)) return true;
    return Math.random() >= Math.min(1, o.skill.heedless * ASIDE * (o.reload > 0 ? 2 : 1));
  }
  private startle(b: Bot, from: THREE.Vector3) {
    if (this.now < b.blind || b.flee || this.now < b.jumped) return; b.jumped = this.now + 1.5; const at = this.floored(this.guess(b, from));
    this.said.push({ t: this.now + this.beat(b), go: () => {
      if (!b.alive || b.target) return; const f = b.skill.fight, r = Math.random(), br = b.brain; this.alert(b, at, 3); b.lost = { at, until: this.now + 6 };
      if (!b.fear.cautious && r < f * 0.5 && !b.home && b.drill.charge === 0 && !(br.do === "travel" && br.bolt)) { b.chase = true; return; }
      if (f > 0 && r < f * 0.5 + 0.35 && this.free(b) && br.do !== "hide" && !(br.do === "travel" && br.bolt) && this.bolt(b, from)) return;
      if (br.do === "peek") b.brain = { do: "hide", post: br.post, until: this.now + 0.8 + Math.random() * 0.8 };
    } });
  }
  /** A reload is all they listen for. */
  did(who: Person, d: Deed) { if (d === "reload") this.reloading(who); }
  /** One rushes an empty gun, or two come together if they play as a team. */
  reloading(who: Actor) {
    const near = this.bots.filter((b) => b.alive && b.team !== who.team && b.pos.distanceTo(who.pos) < EARSHOT).sort((p, q) => p.pos.distanceTo(who.pos) - q.pos.distanceTo(who.pos)); if (!near.some((b) => b.skill.craft?.punish)) return;
    this.sights[who.team ? 0 : 1].set(who.id, { at: this.floored(this.guess(near[0]!, who.pos)), going: new THREE.Vector3(), t: this.now });
    let sent = 0;
    for (const b of near.filter((b) => !b.seen && b.hp > 35 && this.free(b)).slice(0, 2)) {
      const team = this.teamwork(b);
      if ((sent && !team) || Math.random() >= (b.skill.craft?.punish ?? 0)) continue;
      const at = this.floored(this.guess(b, who.pos));
      b.lost = { at, until: this.now + 6 };
      if (this.push(b, at) && (!team || ++sent === 2)) break;
    }
  }
  /** Where a sound from `at` seems to come from to `b`: rougher the farther off it is, and rougher again through a wall. Only where, never which way they're going. */
  private guess(b: Bot, at: THREE.Vector3) {
    const r = this.blur(b, at), a = Math.random() * 6.28, k = Math.sqrt(Math.random()) * r;
    return new THREE.Vector3(at.x + Math.cos(a) * k, at.y, at.z + Math.sin(a) * k);
  }
  /** How far out a bot's ear can be about a sound from `at`. */
  private blur(b: Bot, at: THREE.Vector3) { const ear = b.head(new THREE.Vector3()), D = ear.distanceTo(at), walled = !this.world.clear(ear, new THREE.Vector3(at.x, Math.max(at.y, ear.y - 0.5), at.z)); return D * (walled ? 0.12 : 0.05) + (walled ? 1.2 : 0.2); }
  /** The floor nearest a guess, so there's a way to it. */
  private floored(p: THREE.Vector3) { return this.nav.footing(p, 2); }
  /** Able to drop what it's doing. */
  private free(b: Bot) { return b.alive && !b.home && b.reload <= 0 && !b.cook && !b.flee && this.now > b.blind; }
  /** Runs at where someone was seen or heard. `keep` makes some ground cost more, for going round. */
  private push(b: Bot, at: THREE.Vector3, keep: (x: number, z: number) => number = this.ways(b)) {
    const path = this.way(b, at, keep); this.pathBudget--; if (!path?.length || path.at(-1)!.distanceTo(at) > 4 || path.reduce((L, p, i) => L + p.distanceTo(path[i - 1] ?? b.pos), 0) > 45 * this.near) return false;
    this.release(b); b.shy = 0; b.brain = { do: "travel", path, i: 0, post: null, stuck: 0, hunt: at.clone(), rush: true }; return true;
  }
  /** One takes the opening it hears. Squadmates can take it together or answer a callout. */
  private storm(team: 0 | 1, at: THREE.Vector3, most: number, odds: (o: Bot) => number, teamOnly = true) {
    let sent = 0;
    for (const o of this.bots.filter((o) => o.team === team && !o.seen && o.hp > 35 && this.free(o) && o.brain.do !== "bait" && o.pos.distanceTo(at) < 45 * this.near).sort((p, q) => p.pos.distanceTo(at) - q.pos.distanceTo(at))) {
      const teamplay = this.teamwork(o);
      if ((!teamplay && (teamOnly || sent)) || Math.random() >= odds(o) || !this.swing(o, at)) continue;
      o.lost = { at: at.clone(), until: this.now + 5 }; o.mind = { at, until: this.now + 3 }; o.nextLook = 0;
      if (!teamplay || ++sent === most) break;
    }
  }
  /** Two against one: `b` has them in view and holds them there. Anyone in cover that looks at them swings at once, so there are two guns to answer, and the nearest free one goes round the side they aren't looking. */
  private pair(b: Bot, report: NonNullable<Bot["report"]>) {
    this.storm(b.team, report.at, 2, (o) => o.report === report ? 1 : 0);
    if (this.duo[b.team] || b.reload > 0 || b.mag <= 0) return; const at = report.at, D = at.distanceTo(b.pos), dx = (b.pos.x - at.x) / D, dz = (b.pos.z - at.z) / D;
    const o = this.bots.filter((o) => o.report === report && o.team === b.team && this.teamwork(o) && !o.target && this.free(o) && !(o.brain.do === "travel" && (o.brain.rush || o.brain.bolt)) && o.pos.distanceTo(at) > 8 && o.pos.distanceTo(at) < 42 * this.near).sort((p, q) => p.pos.distanceTo(at) - q.pos.distanceTo(at))[0]; if (!o) return;
    const own = this.ways(o); if (!this.push(o, at, (x, z) => { const ex = x - at.x, ez = z - at.z, L = Math.hypot(ex, ez); return own(x, z) * (L > 3 && (ex * dx + ez * dz) / L > 0.7 ? 5 : 1); })) return;
    o.lost = { at: at.clone(), until: this.now + 9 }; this.duo[b.team] = { pin: b, move: o, until: this.now + 8 }; if (b.brain.do === "peek") b.brain.until = Math.max(b.brain.until, this.now + 3);
  }
  /** A round came close: the quick ones duck, and nobody stays where they've been found twice. */
  private spook(b: Bot, from: THREE.Vector3) {
    const br = b.brain; b.shy++; if (br.do !== "peek" && br.do !== "hide") return;
    if (br.do === "peek" && Math.random() < b.skill.wits * 0.6) b.brain = { do: "hide", post: br.post, until: this.now + 0.6 + Math.random() * 0.8 };
    if (b.shy >= 2 && Math.random() < b.skill.wits) { b.burnt = br.post; b.brain = { do: "think" }; this.cloak(b, from); }
  }
  /** Pinned or getting out, now and then it puts smoke between itself and whoever it's getting away from. */
  private cloak(b: Bot, from: THREE.Vector3) {
    if (Math.random() >= b.skill.smokes || this.now - this.lobbed[b.team]! < this.gap(b)) return;
    const to = this.d.subVectors(from, b.pos).setY(0); if (to.lengthSq() < 1) return; to.normalize().multiplyScalar(SCREEN).add(b.pos);
    if (!this.hooks.smoked(from.clone().setY(from.y + 1.5), b.head(this.h))) this.lob(b, { kind: "smoke", to: to.clone() });
  }
  /** Least seconds between two grenades from its side, as this one sees it. */
  private gap(b: Bot) { return (b.skill.craft?.gap ?? NADE_GAP) / (this.rush ? FINAL.refill : 1); }
  /** On its way somewhere, it's about to cross ground that somebody its side saw lately can see, so smoke goes down first. */
  private dash(b: Bot) {
    const br = b.brain; if (br.do !== "travel" || !br.screen || br.bolt || br.hold) return false;
    const hot = br.revenge ?? this.hot(b)?.h;
    const clues = [...this.sights[b.team].values()];
    if (b.sighting?.who.alive) clues.push(b.sighting);
    if (b.report) clues.push(b.report);
    const seen = clues.filter((s) => this.now - s.t <= 8).map((s) => ({ at: s.at, watch: null as THREE.Vector3 | null }));
    for (const s of hot ? [...seen, hot] : seen) {
      const watch = s.watch ?? new THREE.Vector3().subVectors(b.pos, s.at).setY(0).normalize(), p = crossing(this.world, b.pos, br.path.slice(br.i), { at: s.at, watch }, this.reach); if (!p) continue;
      if (this.hooks.smoked(s.at.clone().setY(s.at.y + 1.5), p.clone().setY(p.y + 1.2))) continue;
      for (const near of [4, 6, 9]) { const to = p.clone().lerp(s.at, Math.min(0.5, near / p.distanceTo(s.at))), D = to.distanceTo(b.pos); if (D > 4 && D < 28 && this.lob(b, { kind: "smoke", to })) { br.hold = this.now + 2.5; br.screen = false; return true; } }
    } return false;
  }
  /** Smoke from the other side that it sees go up in front of it, or hears pop close by, says somebody may be in it or behind it. It watches it and tells the others, and the sharper ones put rounds into it. Its own side's smoke it knows about. */
  fog(at: THREE.Vector3, team: 0 | 1) {
    const mid = at.clone().setY(at.y + 1);
    for (const b of this.bots) {
      if (!b.alive || b.team === team || this.now < b.blind) continue; const eye = b.head(this.e), D = eye.distanceTo(mid), dx = mid.x - eye.x, dz = mid.z - eye.z;
      const seen = D < 95 * this.reach && Math.abs(turn(Math.atan2(-dx, -dz) - b.yaw)) < ACROSS && Math.abs(Math.atan2(mid.y - eye.y, Math.hypot(dx, dz)) - b.pitch) < UPDOWN && this.world.clear(eye, mid);
      if (!seen && D > POP) continue; const where = seen ? at.clone() : this.floored(this.guess(b, at));
      this.alert(b, where, 3 + 4 * b.skill.wits); if (b.target) continue;
      if (Math.random() < b.skill.wits) b.lost = { at: where, until: this.now + 8 };
      if (seen && b.skill.shoots) b.fog = { at: where, until: this.now + 6, fire: Math.random() < (b.skill.wits - 0.7) * 2, left: 3 + Math.floor(Math.random() * 4) };
      if (b.drill.charge === 0 && Math.random() < b.skill.fight * 0.3) b.chase = true;
      if (seen && this.teamwork(b) && Math.random() < b.skill.wits) this.say(() => { for (const o of this.bots) if (o !== b && o.alive && o.team === b.team && this.teamwork(o) && !o.target && o.pos.distanceTo(b.pos) < 30 && Math.random() < HEED + (1 - HEED) * o.skill.wits) this.alert(o, where, 4); });
    }
  }
  private nades(dt: number) {
    for (const team of [0, 1] as const) {
      const b = this.bots[Math.floor(Math.random() * this.bots.length)]; if (!b?.alive || b.team !== team || b.target || b.reload > 0 || this.now < b.blind || this.now - this.lobbed[team]! < this.gap(b)) continue;
      if (!b.skill.craft) { if (this.dash(b)) continue; const t = this.eject(b); if (t) this.lob(b, t); continue; }
      if (b.flee || b.cook || b.brain.do === "bait") continue;
      // smoke before stepping into a street, then whoever has dug in, then whoever just ducked
      if (this.cross(b) || this.dash(b)) continue; const t = this.eject(b); if (t && this.sole(team, t) && this.ready(b, t)) continue; const f = this.flush(b); if (f) this.ready(b, f);
    }
    for (const b of this.bots) if (b.cook && !b.alive) b.cook = null; else if (b.cook && this.now >= b.cook.until) { const c = b.cook; b.cook = null; this.lob(b, { kind: "frag", ...c }, this.now - c.from); }
    this.cans = this.cans.filter((c) => {
      c.t += dt; const floor = fly(this.world, c.pos, c.vel, dt); if (floor && !c.down) { c.down = true; if (c.kind === "frag" && c.b.skill.craft) c.t = Math.min(c.t, FUSE - LIE); if (c.kind === "frag") this.scare(floor, 8, c.fuse - c.t, c.b.team); }
      if (c.kind === "smoke" ? !c.down && c.t < 5 : c.t < c.fuse) return true; this.hooks.burst(c.b, c.n, c.kind, c.pos, NADES[c.kind].damage); if (c.kind === "smoke") this.fog(c.pos, c.b.team);
      if (c.kind === "frag" && c.b.skill.craft) this.blast(c.b, c.pos); else if (c.b.brain.do === "travel" && c.b.brain.hold) c.b.brain.hold = this.now + 0.5; return false;
    });
  }
  /** Now and then something lands on a spot that's been giving trouble: smoke across the view first, a frag to move them on once it's bad. */
  private eject(b: Bot): Throw | null {
    const hot = this.hot(b, !!b.skill.craft); if (!hot || hot.heat < 0.5) return null; const { at, watch } = hot.h, L = b.pos.distanceTo(at); if (L < 9 || L > 34) return null;
    const kind: NadeId = b.skill.frags && hot.heat > 0.7 && Math.random() < 0.6 ? "frag" : "smoke", a = Math.random() * 6.28, to = kind === "smoke" ? at.clone().addScaledVector(watch, 6.5) : at.clone().add(new THREE.Vector3(Math.cos(a), 0, Math.sin(a)).multiplyScalar(1.5 + Math.random() * 2)); return { kind, to, who: hot.id };
  }
  /** Somebody was in view a moment ago and got behind something: a frag where they went. */
  private flush(b: Bot): Throw | null {
    // people before bots
    for (const { id } of this.foes(b.team)) {
      const s = this.word(b, id); if (!s?.seen) continue; const age = this.now - s.t, L = s.at.distanceTo(b.pos); if (age < 0.6 || age > 5 || L < 9 || L > 32) continue;
      const t: Throw = { kind: "frag", who: id, to: s.at.clone().addScaledVector(s.going, 0.3).add(new THREE.Vector3(Math.random() - 0.5, 0, Math.random() - 0.5).multiplyScalar(1.6)) };
      if (this.sole(b.team, t) && !this.bots.some((o) => o.alive && o.team === b.team && o.pos.distanceTo(t.to) < 7)) return t;
    } return null;
  }
  /** One frag at a time: never two in the air for the same person, or for two standing together. */
  private sole(team: 0 | 1, t: Throw) { const near = (o: { who?: number; to: THREE.Vector3 }) => o.who === t.who || o.to.distanceTo(t.to) < 2 * NADES.frag.radius; return t.kind !== "frag" || (!this.cans.some((c) => c.kind === "frag" && c.b.team === team && near(c)) && !this.bots.some((o) => o.cook && o.team === team && near(o.cook))); }
  /** The way ahead crosses a street somebody has been getting kills down, so smoke goes first and it follows. */
  private cross(b: Bot) {
    const br = b.brain; if (br.do !== "travel" || br.bolt || br.hold) return false;
    for (const a of this.foes(b.team)) {
      const h = this.haunts[b.team].of(a.id), p = h && h.kills > 1.5 ? crossing(this.world, b.pos, br.path.slice(br.i), h, this.reach) : null; if (!p) continue;
      if (this.hooks.smoked(h!.at.clone().setY(h!.at.y + 1.5), p.clone().setY(p.y + 1.2))) continue;
      // anywhere along the line between them will do, as long as it can be reached from here
      for (const near of [5, 3, 8, 12]) { const to = p.clone().lerp(h!.at, Math.min(0.6, near / p.distanceTo(h!.at))), D = to.distanceTo(b.pos); if (D > 5 && D < 30 && this.lob(b, { kind: "smoke", to })) { br.hold = this.now + 3; return true; } }
    } return false;
  }
  /** Holds a frag for a bit first, if that still leaves time to run from it once it lands. */
  private ready(b: Bot, t: Throw) {
    const v = aimLob(this.world, this.hand(b), t.to), c = b.skill.craft!; if (!v) return false; const cook = t.kind === "frag" ? Math.min(c.cook, FUSE - LIE - Math.hypot(t.to.x - b.pos.x, t.to.z - b.pos.z) / Math.hypot(v.x, v.z)) : 0;
    if (cook < 0.25) return this.lob(b, t); this.lobbed[b.team] = this.now; b.cook = { to: t.to, who: t.who, from: this.now, until: this.now + cook }; b.manner.pulls(t.kind); this.hooks.cue(b, "pin", b.pos); return true;
  }
  private hand(b: Bot) { return b.head(new THREE.Vector3()).add(new THREE.Vector3(0, 0.25, 0)); }
  private lob(b: Bot, { kind, to, who }: Throw, cooked = 0) {
    const pos = this.hand(b), plain = kind === "frag" && !b.skill.craft, wide = plain && Math.random() < WIDE ? this.astray(to) : null;
    const scattered = wide && aimLob(this.world, pos, wide), vel = scattered || aimLob(this.world, pos, to); if (!vel) return false;
    // a plain bot mostly lets go the moment the pin is out, and now and then holds it, by feel, to land with little left
    let fuse = FUSE; if (plain) { const lands = scattered ? wide! : to; fuse = NADES.frag.fuse; if (Math.random() >= EARLY) cooked = Math.max(0, fuse - Math.hypot(lands.x - pos.x, lands.z - pos.z) / Math.hypot(vel.x, vel.z) - THREE.MathUtils.randFloat(...HELD)); }
    const n = 1e6 + this.thrown++; this.lobbed[b.team] = this.now; b.nextShot = Math.max(b.nextShot, 0.9); b.manner.throws(); this.hooks.nade(b, n, kind, pos, vel); this.cans.push({ b, n, kind, pos, vel: vel.clone(), t: cooked, fuse, down: false, to, who }); return true;
  }
  /** Somewhere a fumbled throw lands instead: near enough to hear, too far to kill. */
  private astray(to: THREE.Vector3) { const a = Math.random() * 6.28, r = THREE.MathUtils.randFloat(...WIDE_BY); return to.clone().add(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r)); }
  /** What a frag does to the bots on the other side. People find out for themselves. */
  private blast(by: Bot, at: THREE.Vector3) {
    const from = at.clone().setY(at.y + 0.3);
    for (const o of this.bots) { if (!o.alive || o.team === by.team) continue; const c = o.chest(new THREE.Vector3()), damage = blastAt(NADES.frag, Math.min(c.distanceTo(at), o.pos.distanceTo(at))); if (damage < 1 || !this.world.clear(from, c)) continue; const dir = c.clone().sub(at).normalize(); dir.y += 0.5; this.hooks.hit(by, o, o.hurt({ zone: "torso", point: c, dir, damage, from: by, weapon: NADES.frag.name, distance: by.pos.distanceTo(o.pos), tags: noTags() }), c); }
  }
  /** Enemies of `team` close enough to notice run after a beat, slower ones too late. */
  scare(at: THREE.Vector3, radius: number, fuse: number, team: 0 | 1 = 0) {
    for (const b of this.bots) if (b.team !== team && b.alive && this.now > b.blind && b.pos.distanceTo(at) < radius && this.world.clear(b.head(new THREE.Vector3()), at.clone().add(new THREE.Vector3(0, 0.25, 0)))) b.flee = { from: at.clone(), at: this.now + 0.35 + b.skill.react * (0.5 + Math.random() * 1.2), until: this.now + fuse };
  }
  stagger(b: Bot, push: THREE.Vector3) { b.feet!.knock(push, KNOCK); b.flinch = 1; b.focus.shake(1); b.burst = 0; b.react = Math.max(b.react, FRIGHT); }
  blind(b: Bot, seconds: number) { b.blind = Math.max(b.blind, this.now + seconds); b.target = null; b.seen = false; b.focus.shake(1); b.flee = null; }
  dropDecoy(who: Person, p: THREE.Vector3) { who.decoy = { pos: p.clone(), until: this.now + 1.3 }; for (const b of this.bots) if (b.target === who) b.focus.shake(0.7); }

  private chestPoint = new THREE.Vector3();
  private headPoint = new THREE.Vector3();
  private look(b: Bot, dt: number) {
    if (this.now < b.blind) { b.flinch = Math.max(b.flinch, 0.7); return; }
    b.nextLook -= dt;
    if (b.nextLook <= 0) {
      b.nextLook = 0.12 + Math.random() * 0.06; const took = Math.min(0.3, this.now - b.looked); b.looked = this.now;
      // it sees what you would from where it's looking, and somebody in view still has to catch its eye
      const eye = this.e.copy(b.rig.j.head), pitch = THREE.MathUtils.clamp(b.pitch, -0.9, 0.9);
      let best: Actor | null = null, bs = Infinity;
      const consider = (a: Actor) => {
        if (a.team === b.team) return; if (!a.alive) { b.spot.delete(a.id); return; } const had = b.spot.get(a.id) ?? 0, fade = () => { if (had) b.spot.set(a.id, Math.max(0, had - took * 0.5)); };
        const c = a.chest(this.chestPoint), D = c.distanceTo(eye); if (D > 95 * (b.drill.charge > 0 ? this.reach : 1)) return fade();
        const dx = c.x - eye.x, dz = c.z - eye.z, side = Math.abs(turn(Math.atan2(-dx, -dz) - b.yaw)), up = Math.abs(Math.atan2(c.y - eye.y, Math.hypot(dx, dz)) - pitch);
        if (side > ACROSS + CORNER || up > UPDOWN + CORNER) return fade();
        const hd = a.head(this.headPoint), w = this.world, hid = this.hid, k = Math.min(a.id, b.id) * 4096 + Math.max(a.id, b.id), seen = w.clear(eye, hd, hid.get(k), b.team) || (w.blocker >= 0 && hid.set(k, w.blocker), w.clear(eye, c, hid.get(k), b.team)) || (w.blocker >= 0 && hid.set(k, w.blocker), false);
        if (!seen || this.hooks.smoked(eye, c)) return fade();
        const now = a === b.target ? 1 : Math.min(1, had + took * this.glance(b, a, D, side, side > ACROSS || up > UPDOWN, hd, Math.hypot(side, up))); b.spot.set(a.id, now); if (now < 1) return;
        const v = D * (a.human ? 0.8 : 1) - (a === b.target ? 8 : 0) - (this.charging(b, a) ? 20 : 0); if (v < bs) { bs = v; best = a; }
      };
      for (const p of this.people()) consider(p); for (const o of this.bots) consider(o);
      let t = best as Actor | null;
      // somebody right on top of it before it has made up its mind to shoot
      if (t && (t !== b.target || b.react > 0) && t.pos.distanceTo(b.pos) < UPON) this.panic(b, t, t.pos);
      if (t && !(b.brain.do === "travel" && b.brain.scared) && this.charging(b, t)) this.brace(b, t);
      // a glance this soon is as fast as anybody reacts, and coming back into view starts it again
      if (t && (t !== b.target || this.now - b.lastSeen > 0.25)) { b.since = this.now; b.burst = 0; }
      const met = t !== b.target, team = this.teamwork(b);
      if (t && met) { b.react = b.skill.react * b.pace + Math.random() * Math.min(0.35, b.skill.react * 1.3) + (t.human ? (t as Person).notice : 0); b.focus.reset(this.wide(b)); b.fresh = true; b.chase = false;
        if (!b.flick) this.flickTo(b, t.pos, this.beat(b));
        // already looking down the right line with the gun up, so it's quicker
        const c = t.pos; if (b.skill.fight && b.aim > 0.5 && Math.abs(turn(Math.atan2(-(c.x - b.pos.x), -(c.z - b.pos.z)) - b.yaw)) < 0.35) { b.react *= 0.7; b.focus.reset(this.wide(b), b.skill.craft?.hold ?? 0); }
      }
      b.seen = !!t;
      if (t) {
        const seat = t.human ? (t as Person).decoy : null;
        const at = (seat?.pos ?? t.pos).clone(), rival = this.rival(t);
        b.watch = null;
        if (rival && !seat && b.skill.routes) b.routes.observe(t, at, this.now, b.life);
        b.sighting = { who: t, at, going: seat ? new THREE.Vector3() : t.vel.clone().setY(0), t: this.now, seen: true };
        if (b.report?.who === t) b.report = null;
        if ((rival && !seat) || (!t.human && b.skill.craft)) this.haunts[b.team].sign(t.id, t.pos);
        b.target = t; b.quarry = t.id; b.lastSeen = this.now; b.lost = { at, until: this.now + 10 };
        if (met && rival && team) this.call(b, t, at);
      } else if (this.now - b.lastSeen > (this.pins(b) ? 3 : 1.2)) {
        if (b.target && this.rival(b.target) && b.target.alive && b.drill.charge === 0 && Math.random() < b.skill.fight) b.chase = true;
        b.target = null;
      }
    }
  }
  /** How fast, as a share a second, `b` picks out `a` somewhere in view. A runner, a gun going off or somebody close stands out; somebody still and low far off hardly does, and at the `edge` of its eye only movement shows at all. */
  private glance(b: Bot, a: Actor, D: number, side: number, edge: boolean, head: THREE.Vector3, off: number) {
    const moving = Math.min(1, Math.hypot(a.vel.x, a.vel.z) / 5), firing = this.firing(a, this.now - 1) ? 1 : 0, low = head.y - a.pos.y < 1.25 ? 0.5 : 1, near = THREE.MathUtils.clamp(20 / D, 0.12, 4);
    // somebody turning up where it was already looking for them is seen at once
    const sought = [b.mind && this.now < b.mind.until ? b.mind.at : null, b.lost && this.now < b.lost.until ? b.lost.at : null].some((p) => p && p.distanceTo(a.pos) < 5) ? 5 : 1;
    return (edge ? 3 * moving + 5 * firing : (0.7 + 3 * moving + 5 * firing) * (1 + 0.8 * (1 - side / ACROSS))) * near * low * sought * (1 + 4 * b.skill.keen * Math.max(0, 1 - off / FOVEA)) * b.skill.eyes;
  }

  /** How well it follows somebody crossing its view, the same on either side. */
  private track(b: Bot) { return b.skill.craft?.track ?? 0; }
  /** How much of the lead a round's flight needs it gives a moving target. */
  private lead(b: Bot) { return 0.6 + 0.4 * this.track(b); }
  /** Radians its aim is off by when it first has somebody in view. */
  private wide(b: Bot) { return THREE.MathUtils.degToRad(b.skill.aim); }
  private pins(b: Bot) { return this.duo[b.team]?.pin === b; }
  /** A local call, then one retelling. Both describe the original moment. */
  private call(b: Bot, who: Actor, at: THREE.Vector3) {
    const t = this.now, life = b.life;
    const send = (speaker: Bot, place: THREE.Vector3, relay: boolean) => {
      const angle = Math.random() * Math.PI * 2, error = relay ? 4 : 1;
      const guess = place.clone();
      guess.x += Math.cos(angle) * error;
      guess.z += Math.sin(angle) * error;
      const report = { who, at: guess, going: new THREE.Vector3(), t, relay, until: t + (relay ? 4 : 6) };
      for (const o of this.bots) {
        if (o === speaker || o === b || o.team !== b.team || !o.alive || !this.teamwork(o) || o.pos.distanceToSquared(speaker.pos) >= 900) continue;
        if (o.target || o.lastSeen >= t || o.report && o.report.t >= t || (this.sights[o.team].get(who.id)?.t ?? -Infinity) > t) continue;
        o.report = report;
        o.lost = { at: guess, until: report.until };
        if (!relay) this.say(() => {
          if (o.alive && o.report === report && this.teamwork(o) && who.alive && this.bots.includes(o) && this.rivals().includes(who)) send(o, guess, true);
        });
      }
      return report;
    };
    this.say(() => {
      if (!b.alive || b.life !== life || !this.bots.includes(b) || !this.teamwork(b) || !who.alive || !this.rivals().includes(who)) return;
      const report = send(b, at, false);
      if (b.seen && b.target === who && b.lost) this.pair(b, report);
    });
  }
  /** Decides, once each time, what to do about a hit it lived through or an enemy it met in the open. */
  private wake(b: Bot) {
    if (this.now < b.blind || b.flee) return; const w = b.wound, f = b.skill.fight, clever = Math.random() < f;
    // a hit turns anybody round, whether or not they've the fight to do more about it, unless whoever it's fighting is in front of it. Somebody it only had in mind a moment ago is forgotten for it
    if (w && w !== b.felt) {
      b.felt = w; if (!b.seen) { b.target = null; this.alert(b, this.guess(b, w.from), 3); }
      if (clever && (b.brain.do === "peek" || b.brain.do === "bait")) { b.brain = { do: "hide", post: b.brain.post, until: this.now + 0.7 + Math.random() }; return; }
      if (clever && b.brain.do !== "hide" && !(b.brain.do === "travel" && b.brain.bolt) && this.bolt(b, w.from)) return;
    }
    if (!f || !b.fresh || !b.seen || !b.target || b.react > 0.12) return; b.fresh = false;
    // caught out in the open: dodge and shoot, or get behind something
    if (b.brain.do !== "travel" || b.brain.bolt) return;
    if (!clever) return;
    const far = b.target.pos.distanceTo(b.pos) > 26 * this.near;
    if ((b.drill.charge > 0 || b.reload > 0 || b.hp < 60 || (!b.brain.rush && Math.random() < (far ? /* a street's length away is no place to stand and dance */ 0.75 : 0.35))) && this.bolt(b, b.target.pos)) return;
    // only a sweat dances for somebody that far off. Anyone else carries on and shoots from where it is
    if (far && b.skill.fight < 0.9) return;
    this.release(b); b.brain = { do: "duel", until: this.now + 1.4 + Math.random() * 1.6, side: Math.random() < 0.5 ? 1 : -1, flip: this.now + 0.3 + Math.random() * 0.5, low: false };
  }
  /** Stands still to take its next shot with what it's holding. */
  /** How far into its sight the bot waits before the shot: a full scope-in, or just true for a quickscope. */
  private sighted(b: Bot, gun: Bot["gun"]) { return b.snap ? AIMED : picture(gun) ? 1 : READY; }
  private plants(b: Bot) { return b.steady && scoped(b.held); }
  /** Runs for the nearest cover that hides it from there. */
  private bolt(b: Bot, from: THREE.Vector3) {
    if (this.pathBudget <= 0) return false; const eye = from.clone().setY(from.y + 1.6), at = (p: Post) => this.d.set(...p.cover).distanceTo(b.pos);
    const near = this.def.posts.filter((p) => !this.taken.has(p) && p !== b.burnt && at(p) < 16 * this.near).sort((p, q) => at(p) - at(q)).slice(0, 10), post = near.find((p) => !this.world.clear(eye, this.h.set(p.cover[0], p.cover[1] + 1.2, p.cover[2]))); if (!post) return false;
    this.pathBudget--; const path = this.way(b, this.d.set(...post.cover)); if (!path?.length || path.length > 45) return false;
    this.release(b); this.taken.set(post, b); b.shy = 0; b.brain = { do: "travel", path, i: 0, post, stuck: 0, bolt: true }; this.cloak(b, from); return true;
  }
  /** With no cover near, it just gets away from there, down whichever way leads off from it. */
  private scram(b: Bot, from: THREE.Vector3) {
    const away = Math.atan2(b.pos.z - from.z, b.pos.x - from.x);
    for (const veer of [0, 0.6, -0.6, 1.2, -1.2]) {
      if (this.pathBudget <= 0) return false; const to = this.floored(this.d.set(b.pos.x + Math.cos(away + veer) * 14, b.pos.y, b.pos.z + Math.sin(away + veer) * 14).clone()); if (to.distanceTo(b.pos) < 8 || to.distanceTo(from) < b.pos.distanceTo(from) + 5) continue;
      this.pathBudget--; const path = this.way(b, to); if (!path?.length || path.length > 45) continue;
      this.release(b); b.shy = 0; b.brain = { do: "travel", path, i: 0, post: null, stuck: 0, bolt: true }; return true;
    } return false;
  }
  /** Goes to see whether they're still where it lost them. Only a few at a time. */
  private hunt(b: Bot) {
    b.chase = false; const l = b.lost; if (!l || this.now > l.until || this.bots.filter((o) => o !== b && o.alive && o.team === b.team && o.brain.do === "travel" && o.brain.hunt).length >= b.skill.push) return false;
    const c = this.craft(b), ahead = c && Math.random() < c.read ? this.headed(b) : null; if (ahead) l.at = ahead;
    this.pathBudget--; const path = this.way(b, l.at, this.ways(b)); if (!path?.length || path.at(-1)!.distanceTo(l.at) > 4) return false;
    this.release(b); b.brain = { do: "travel", path, i: 0, post: null, stuck: 0, hunt: l.at.clone() }; l.until = this.now + 12; return true;
  }

  /** After checking an empty corner, sweep either side before giving up. */
  private finishHunt(b: Bot, at: THREE.Vector3, rush: boolean) {
    b.lost = null;
    if (b.sighting && b.sighting.at.distanceToSquared(at) < 1) b.sighting = null;
    if (rush || !this.craft(b)?.read) {
      b.brain = { do: "think" };
      return;
    }
    b.brain = { do: "search", yaw: Math.atan2(b.pos.x - at.x, b.pos.z - at.z), until: this.now + 1.6 };
  }

  /** Steps out of cover. `keen` means now, and all the way. */
  private out(b: Bot, post: Post, keen = false) {
    // sometimes a quick look, sometimes a long one, not always as far out or as tall
    const br = b.brain = { do: "peek" as const, post, until: this.now + (Math.random() < b.skill.wits * 0.3 ? 0.9 : 1.5 + Math.random() * 1.5) * b.skill.peek + b.drill.charge * 0.6, at: new THREE.Vector3(...post.cover).lerp(this.d.set(...post.peek), 0.8 + Math.random() * 0.2), low: !!post.crouch || Math.random() < b.skill.wits * 0.25, keen };
    // A marksman watching a known perch sticks with the angle until there is a reason to duck.
    if (b.skill.spite && b.drill.charge > 0 && b.mind && b.mind.until - this.now > 5 && this.hot(b)?.h.at === b.mind.at) br.until = Math.max(br.until, this.now + 4);
    if (keen) { br.at.set(...post.peek); br.until = Math.max(br.until, this.now + 1.6); } const how = b.feet!.exit(br.at, keen, keen ? 0.85 : b.skill.craft?.leap ?? 0); b.brain = { ...br, how }; if (how) b.brain.low = false;
  }
  /** Shows a shoulder to somebody who was watching a moment ago. Not twice in a row, or nobody would fall for it. */
  private tease(b: Bot, post: Post) {
    const c = b.skill.craft; if (!c || this.now - b.baited < 7 || Math.random() >= c.bait) return false; const foe = this.rivals().filter((p) => p.alive && p.team !== b.team).map((p) => this.word(b, p.id)).find((s) => s && this.now - s.t < 7); if (!foe) return false;
    const at = shoulder(this.world, foe.at, new THREE.Vector3(...post.cover), new THREE.Vector3(...post.peek)); if (!at) return false; b.baited = this.now; b.brain = { do: "bait", post, at, back: this.now + 0.4 + at.distanceTo(b.pos) / 3.6, until: this.now + 1.7, taken: false }; b.mind = { at: foe.at, until: this.now + 4 }; return true;
  }
  private act(b: Bot, dt: number) {
    const cautious = b.fear.cautious && b.skill.shoots && !(b.seen && b.target && b.target.pos.distanceToSquared(b.pos) < UPON * UPON);
    if (cautious) b.chase = false;
    if (b.chase && !b.home && !b.target && b.brain.do !== "think" && b.brain.do !== "bait" && b.reload <= 0 && this.pathBudget > 0 && !(b.brain.do === "travel" && b.brain.bolt)) this.hunt(b);
    const br = b.brain, after = br.do === "travel" && br.after !== undefined ? br.revenge ?? this.haunts[b.team].of(br.after) : undefined, want = new THREE.Vector3(); let go = false, run = false, low = false;
    if (br.do === "bait") {
      const g = br.taken || this.now > br.back ? this.d.set(...br.post.cover) : br.at; go = want.subVectors(g, b.pos).setY(0).length() > 0.12;
      if (this.now > br.until) { if (br.taken) this.out(b, br.post, true); else b.brain = { do: "hide", post: br.post, until: this.now + 0.2 + Math.random() * 0.6 }; }
    }
    else if (br.do === "think") { if (this.pathBudget-- > 0) this.plan(b); }
    else if (br.do === "stand") { if (b.home!.at.distanceTo(b.pos) > 1.5) b.brain = { do: "think" }; }
    else if (br.do === "travel" && br.after !== undefined && (!after || (br.revenge && b.grudge !== br.revenge) || this.swept(b, after, br.after, !br.revenge))) b.brain = { do: "think" };
    else if (br.do === "search") {
      if (b.seen || this.now >= br.until) b.brain = { do: "think" };
    }
    else if (br.do === "travel" && br.hunt && !b.seen && br.hunt.distanceTo(b.pos) < 6 &&
      this.world.clear(b.rig.j.head, this.h.set(br.hunt.x, br.hunt.y + 1.2, br.hunt.z), -1, b.team) &&
      !this.hooks.smoked(b.rig.j.head, this.h)) this.finishHunt(b, br.hunt, !!br.rush);
    else if (br.do === "duel") {
      const t = b.target; if (!t || !b.seen || b.reload > 0 || this.now > br.until) { if (!t || !b.lost || !this.bolt(b, b.lost.at)) b.brain = { do: "think" }; }
      else {
        // the sweaty ones cut back and forth hard; the rest sway, slower and less often. Each keeps its own beat, so you can learn it and match it, and the sweatier one is the more it breaks the beat once you have
        const f = b.skill.fight, mix = f ** 4; if (this.now > br.flip) { br.side = br.side === 1 ? -1 : 1; br.flip = this.now + b.beat * (2.5 - 1.5 * f) * (1 + mix * (Math.random() - 0.5)); br.low = Math.random() < f * f * 0.25; if (Math.random() > f) br.still = this.now + 0.25 + Math.random() * 0.3; }
        const to = this.d.subVectors(t.pos, b.pos).setY(0), L = to.length(); to.divideScalar(L || 1); const step = () => want.set(-to.z * br.side, 0, to.x * br.side).addScaledVector(to, L > b.drill.range * 1.2 ? 0.5 : L < 7 ? -0.5 : 0).normalize(), open = () => this.nav.floor(this.h.copy(b.pos).addScaledVector(want, 0.8)) !== null;
        step(); go = !(br.still && this.now < br.still); low = br.low; if (!open()) { br.side = br.side === 1 ? -1 : 1; step(); if (!open()) go = false; }
      }
    } else if (br.do === "travel") {
      const p = br.path[br.i];
      if (b.feet!.lost) { b.feet!.lost = false; b.brain = { do: "think" }; } else if (!p) { b.brain = br.post ? { do: "hide", post: br.post, until: this.now + 0.2 + Math.random() * 0.7 } : { do: "think" }; }
      else {
        const L = want.subVectors(p, b.pos).setY(0).length(); go = true;
        // the gun comes up for a fight, and for the last few metres to where it last saw somebody
        run = !!br.scared || !br.walk && !(b.seen && b.reload <= 0 && (b.react <= 0 || /* somebody right there stops it short, before it has decided anything */ b.target!.pos.distanceTo(b.pos) < STOMP)) && !(br.hunt && !br.rush && br.hunt.distanceTo(b.pos) < 12) && !(br.revenge && br.revenge.at.distanceTo(b.pos) < 15);
        if (br.hold && this.now < br.hold) { go = false; low = true; }
        // a sitting duck stops where it is when it sees you
        const duck = !b.skill.shoots && b.seen && !!b.target && this.rival(b.target); if (duck) go = false;
        br.stuck = !duck && !(br.hold && this.now < br.hold) && b.vel.lengthSq() < 0.3 ? br.stuck + dt : 0; // one that slid down a bank keeps running at it and sliding back, never still and never any closer
        if (!br.best || br.best.i !== br.i || duck || !go || L < br.best.far - 0.3) br.best = { i: br.i, far: L, since: this.now };
        if (br.stuck > 1.1 || this.now - br.best.since > 3) b.brain = { do: "think" };
      }
    } else if (br.do === "hide") {
      go = want.subVectors(this.d.set(...br.post.cover), b.pos).setY(0).length() > 0.25; low = !!br.post.crouch;
      if (this.now > br.until + (cautious ? 0.85 : 0) && b.reload <= 0 && !b.cook && !this.tease(b, br.post)) this.out(b, br.post);
    } else if (br.do === "peek") {
      if (want.subVectors(br.at, b.pos).setY(0).length() > 0.22) go = true; else low = br.low;
      if (cautious && !br.keen && this.now > br.until - 0.4 * b.skill.peek) b.brain = { do: "hide", post: br.post, until: this.now + 0.5 };
      else if (b.reload > 0) b.brain = { do: "hide", post: br.post, until: this.now + b.reload }; else if (this.now > br.until) b.brain = Math.random() < (b.skill.roam ?? (!b.skill.fight ? 0.3 : this.now - b.lastSeen > 4 ? 0.55 : 0.25)) ? { do: "think" } : { do: "hide", post: br.post, until: this.now + (0.5 + Math.random() * 1.0) / Math.sqrt(Math.min(1, b.skill.peek)) };
    }
    if (b.cook) go = low = false;
    // most scoped shots below Sweaty are taken standing still: it moves while the bolt goes back, then plants its feet for the next one. The calmer it is the sooner it plants, so one with no fight just stands and shoots. Running for cover it doesn't shoot those at all
    if (this.plants(b) && b.seen && b.react <= 0.15 && b.reload <= 0 && b.nextShot < 0.3 + PLANTED * Math.max(0, 1 - b.skill.fight / SWAYS) && !(br.do === "travel" && br.bolt)) go = false;
    if (this.now < b.blind) low = true; else if (b.flee) { if (this.now > b.flee.until) { b.flee = null; b.brain = { do: "think" }; } else if (this.now > b.flee.at) { want.subVectors(b.pos, b.flee.from); go = true; low = false; } }
    if (go) want.setY(0).normalize(); else want.set(0, 0, 0);
    // one standing in another steps out of it
    for (const o of this.bots) if (o !== b && o.alive) { const dx = b.pos.x - o.pos.x, dz = b.pos.z - o.pos.z, d2 = dx * dx + dz * dz; if (d2 < 0.7 && d2 > 1e-4 && Math.abs(b.pos.y - o.pos.y) < 1) { const k = (0.7 - d2) * 1.6; want.x += dx * k; want.z += dz * k; go = true; } }
    this.tread(b, want, go, run, low, dt);
  }

  /** Tells its legs what the head wants: which way, whether flat out, whether low. How fast that is and what it looks like is up to them, the same as yours. */
  private tread(b: Bot, want: THREE.Vector3, go: boolean, run: boolean, low: boolean, dt: number) {
    const br = b.brain, f = b.feet!, fled = !!b.flee && this.now > b.flee.at, mood: Order["mood"] = fled ? "flee" : br.do === "travel" ? (br.bolt ? "bolt" : "travel") : br.do === "duel" || br.do === "peek" || br.do === "hide" ? br.do : "idle"; want.y = 0; if (go && want.lengthSq() > 1e-4) want.normalize(); else want.set(0, 0, 0);
    const trouble = b.target ? (b.seen ? b.target.pos : b.lost?.at) : b.mind && this.now < b.mind.until ? b.mind.at : b.lost && this.now < b.lost.until ? b.lost.at : null, post = "post" in br ? br.post : null;
    f.step(dt, { mood, want, run: this.now > b.blind && (mood === "flee" || mood === "bolt" || (mood === "travel" && go && run)), low, gaze: trouble ?? null, home: !!post, cover: post ? this.h.set(...post.cover).clone() : undefined, way: br.do === "travel" && !fled && go ? br : undefined, peek: br.do === "peek" ? br : undefined });
    // out of the world, or stuck where no key gets it out: it starts again, as you would
    if (f.stranded) this.spawn(b);
  }

  /** Close enough to see the spot for itself. If nobody's there, word gets round. */
  private swept(b: Bot, h: Pick<Haunt, "at">, id: number, share: boolean) {
    if (b.seen || h.at.distanceTo(b.pos) > 7) return false;
    const eye = b.rig.j.head, at = this.h.set(h.at.x, h.at.y + 1.2, h.at.z);
    if (!share && Math.abs(turn(Math.atan2(eye.x - at.x, eye.z - at.z) - b.yaw)) > FOVEA) return false;
    if (!this.world.clear(eye, at, -1, b.team) || this.hooks.smoked(eye, at)) return false;
    if (share) this.haunts[b.team].forget(id);
    return true;
  }

  private shoot(b: Bot, dt: number) {
    const t = b.target, sk = b.skill, sp = Math.hypot(b.vel.x, b.vel.z), up = b.aim; let ty: number, tp = 0, far = 0, on = false, fog: Bot["fog"] = null; b.react -= dt; b.nextShot -= dt; b.cool -= dt; b.draw -= dt; b.kick.cool(dt); b.kick.settle(dt);
    const { gun, drill } = b, marks = drill.charge > 0, pins = this.pins(b), busy = !!b.cook || (!!b.feet && b.feet.heading !== null) || b.brain.do === "bait";
    if (b.reload > 0) { b.reload -= dt; if (b.reload <= 0) b.mag = gun.mag; } else if (b.mag <= 0 || (!t && b.mag < gun.mag * 0.4 && this.now - b.lastSeen > 2)) { b.reload = gun.reload; b.burst = 0; if (this.unmanned) this.reloading(b); }
    if (t && (b.seen || this.now - b.lastSeen < (pins ? 2.5 : 0.8))) {
      const decoy = b.seen && t.human ? (t as Person).decoy : null, eye = b.rig.j.head, going = this.u.set(0, 0, 0);
      const c = decoy ? this.h.copy(decoy.pos).setY(decoy.pos.y + 1.2) : b.seen ? /* where they were a reaction ago, and which way they were going, but never from before it caught sight of them: it can't aim at what it didn't see */ this.past.get(t)?.when(Math.max(this.now - sk.lag, b.since),this.h, going) ?? t.chest(this.h) : b.lost ? /* out of sight: the corner they went behind, not where they are now */ this.h.copy(b.lost.at).setY(b.lost.at.y + 1.2) : null;
      // it follows somebody moving steadily as you would, and only a change of direction catches it out. With nothing it saw to go on it holds its view
      if (!c) { ty = b.yaw; tp = b.pitch; } else {
        far = c.distanceTo(eye); if (!decoy && b.seen) c.addScaledVector(going, sk.lag + (far / gun.velocity) * this.lead(b));
        const v = this.d.subVectors(c, eye); ty = Math.atan2(-v.x, -v.z); tp = Math.atan2(v.y, Math.hypot(v.x, v.z)) + holdover(gun, far); on = true;
      }
      b.aim += ((b.reload > 0 ? 0.3 : 1) - b.aim) * (1 - Math.exp(-10 * dt));
    } else {
      const br = b.brain, goal = br.do === "travel" ? br.revenge?.at : undefined, closing = goal && goal.distanceTo(b.pos) < 17 ? goal : null;
      const m = b.mind && this.now < b.mind.until ? b.mind.at : null, last = m ?? closing ?? (b.lost && this.now < b.lost.until ? b.lost.at : null) ?? this.hot(b)?.h.at ?? (b.watch && this.now < b.watch.until && (br.do === "peek" || br.do === "hide") && br.post === b.watch.post ? b.watch.at : null);
      const wary = last && (last === closing || sk.fight && (br.do === "peek" || br.do === "hide" || (br.do === "travel" && br.hunt && last.distanceTo(b.pos) < 14)));
      b.focus.shake(1); ty = wary ? Math.atan2(-(last.x - b.pos.x), -(last.z - b.pos.z)) : m && (sp < 3.5 || b.mind!.until - this.now < 3) ? Math.atan2(-(m.x - b.pos.x), -(m.z - b.pos.z)) : sp > 0.8 ? Math.atan2(-b.vel.x, -b.vel.z) + (b.brain.do === "travel" && b.brain.walk ? /* a stroll is for looking about */ Math.sin(this.now * 0.9 + b.id) * 0.6 : 0)
        // it never knows where you really are: it watches the last place it has word of, or sweeps the far end of the map
        : last ? Math.atan2(-(last.x - b.pos.x), -(last.z - b.pos.z)) : (b.home?.yaw ?? (b.team === 1 ? Math.PI : 0)) + Math.sin(this.now * 0.6 + b.id) * 0.8;
      if (br.do === "search" && !m) {
        const side = b.id % 2 === 0 ? 1 : -1;
        ty = br.yaw + side * (br.until - this.now > 0.8 ? 0.95 : -0.95);
      }
      if (wary && last) {
        const eye = b.rig.j.head;
        tp = Math.atan2(last.y + 1.2 - eye.y, Math.hypot(last.x - eye.x, last.z - eye.z));
      }
      b.aim += ((b.reload > 0 ? 0 : br.do === "peek" || m || wary ? 0.85 : br.do === "search" ? 0.5 : 0) - b.aim) * (1 - Math.exp(-6 * dt));
      // a fresh cloud it means to shoot into gets its sight and its rounds, which go as wide as its aim does
      if (b.fog && this.now < b.fog.until && b.fog.fire && b.fog.left > 0 && b.reload <= 0) { fog = b.fog; const v = this.d.copy(fog.at).setY(fog.at.y + 1.2).sub(b.rig.j.head); far = v.length(); ty = Math.atan2(-v.x, -v.z); tp = Math.atan2(v.y, Math.hypot(v.x, v.z)); on = true; b.aim = Math.max(b.aim, 0.9); }
    }
    // you can't sprint with your eyes and your gun somewhere else, and neither can they
    if (b.feet && b.feet.heading !== null) { ty = b.feet.heading; tp = 0; b.aim = up * Math.exp(-14 * dt); on = false; b.flick = null; }
    // it looks round as people do: a moment taking in that something's there, then a swing quick to start that eases in, lands a little past and is pulled back
    let flicking = false; const fl = b.flick;
    if (fl && this.now < fl.at) { ty = b.yaw; tp = b.pitch; on = false; } else if (fl) {
      if (!fl.from || !fl.to) { const dy = turn(ty - b.yaw), dp = tp - b.pitch, A = Math.hypot(dy, dp); fl.from = [b.yaw, b.pitch]; fl.to = [b.yaw + dy * (1 + sk.rough), b.pitch + dp * (1 + sk.rough)]; fl.dur = Math.max(sk.flick * Math.sqrt(A / (Math.PI / 2)), A / sk.turn); fl.at = this.now; }
      /* a flick toward where it already looks takes no time, and a quick one's time is nothing but that */ const k = fl.dur > 0 ? Math.min(1, (this.now - fl.at) / fl.dur) : 1, e = 1 - (1 - k) ** 3; ty = fl.from[0] + (fl.to[0] - fl.from[0]) * e; tp = fl.from[1] + (fl.to[1] - fl.from[1]) * e; on = false; flicking = true;
      if (k >= 1) { b.flick = null; b.focus.shake(1); }
    }
    // its eyes go where it means to look, off by however much its aim has yet to settle
    if (on) { ty += b.focus.x; tp += b.focus.y; }
    const behind = b.turnTo(ty, tp, flicking ? 1 : 1 - Math.exp(-(b.feet ? TURN : 9) * dt), flicking ? Infinity : sk.turn * dt, dt, on), gait = b.gait;
    const least = this.wide(b) * FLOOR + b.spin * TURNED * (1 - 0.6 * this.track(b)) + gait.speed * MOVED + (gait.airborne ? AIRBORNE : 0); if (on) b.focus.step(dt, NARROW / sk.settle / (1 + (b.spin * sk.settle / (FOLLOW * (1 + 2 * this.track(b)))) ** 2), least);
    // its sight comes up and goes down as yours does, and a bolt to work takes it off the glass
    const hip = on && picture(gun) && far < HIP, want = (on || (b.brain.do === "peek" && b.aim > 0.5)) && !hip && !busy && b.draw <= 0 && (b.reload <= 0 || aims(gun, 1 - b.reload / gun.reload, true)) && !unscopes(gun, manual(gun) && b.cool > 0);
    b.ads = THREE.MathUtils.clamp(b.ads + (want ? dt / gun.ads : -dt / (gun.ads * 0.7)), 0, 1);
    if (fog) { if (b.nextShot <= 0 && b.ads >= this.sighted(b, gun) && behind < 0.05 && b.draw <= 0 && b.cool <= 0 && b.mag > 0 && !busy && sk.shoots && !(this.plants(b) && sp > 1)) { fog.left--; this.fire(b); b.snap = Math.random() < sk.quick; b.nextShot = 0.5 + Math.random() * 0.9; } return; }
    if (!on || !t) return;
    if (b.react > 0 || this.now - b.since < sk.lag || !(b.seen || (!marks && b.skill.fight > 0.5 && this.now - b.lastSeen < (pins ? 2.5 : 0.5))) || b.reload > 0 || b.draw > 0 || b.cool > 0 || b.mag <= 0 || busy || !sk.shoots || (this.plants(b) && sp > 1 && !hip)) return;
    const pulls = () => { b.burst = b.burst > 0 ? b.burst - 1 : drill.pull[0] + Math.floor(Math.random() * (drill.pull[1] - drill.pull[0] + 1)) - 1; this.fire(b); b.steady = Math.random() < sk.steady; }, rest = () => drill.rest[0] + Math.random() * (drill.rest[1] - drill.rest[0]);
    // the rest of a burst goes with the trigger held; a fresh pull waits for the sight to be up and the aim to settle, as far as the level wants or as far as it will go
    if (b.burst > 0 || (b.nextShot <= 0 && (b.ads >= this.sighted(b, gun) || far < (picture(gun) ? HIP : CLOSE)) && ((b.focus.wide + behind) * far <= sk.sure * (1 + sk.keen * Math.max(1, far / LONG) * (this.now - b.since) / (sk.settle * PATIENT)) || (b.focus.wide < least * 1.15 && behind < b.focus.wide)))) { pulls(); b.snap = Math.random() < sk.quick; if (b.burst <= 0) b.nextShot = rest(); }
  }
  private fire(b: Bot) {
    const g = b.gun, o = b.rig.j.head.clone(), gait = b.gait, d = b.view(new THREE.Vector3(), this.now), deg = Math.PI / 180;
    // the gun's own round, as if a person had fired it from where its eyes are, along its view
    const braced = bracing(g, gait, b.crouch > 0.5, () => ledged(this.world, o, d, b.pos.y));
    zeroed(scatter(d, spreadOf(g, gait, b.ads, b.kick.heat, braced)), this.u.set(Math.cos(b.yaw), 0, -Math.sin(b.yaw)), g);
    this.bullets.fire({ origin: o, muzzle: b.rig.breech, dir: d, speed: g.velocity, drop: g.drop, power: g.power, from: b, gun: g, slack: 0, tags: noTags(), ...tracer(b) });
    const m = b.kick.shot(g, kickOf(g, braced), aimed(b.ads, braced)); b.pitch = Math.min(1.54, b.pitch + m.up * deg); b.yaw -= m.right * deg;
    b.cool = g.cycle + (g.auto ? THREE.MathUtils.clamp(b.cool, -0.017, 0) : 0); b.recoil = 1; b.mag--; this.hooks.shot(b, { origin: o, dir: d, speed: g.velocity }); if (this.unmanned) this.heard(b, o, d, earshot(g, g.suppressed), g.cycle);
  }
}
/** How a bot's round is drawn: coloured by side, so you can tell whose it is. It flies as fast as yours would. */
export const tracer = (b: Bot) => ({ color: b.team === 1 ? 0xff5a3c : 0x59c8ff, wake: !rapid(b.gun), light: rapid(b.gun) });
