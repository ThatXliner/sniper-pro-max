import * as THREE from "three";
import type { Input } from "../engine/input";
import { newContact, type Block, type Collision, type Nearby, type RayHit } from "../engine/world";
import type { Legs, Physics } from "./config";
import { ACCEL, AIR, AIR_CAP, AIR_TOP, LAND_TOP, PRONE_GRIP, SLIDE_RUB, SLIDE_SKID, SLIDE_START, SLIDE_TURN, accelerate, carryLanding, drag, rub, steer } from "./core";

/** Speeds and heights are written in Roblox studs so they can be checked against Phantom Forces. An R6 character is 5 studs tall, which is 1.78 m here. `bun tools/hop.ts` prints how the chain plays out. */
const STUD = 1.78 / 5;
/** A place to go, and the line that led there. */
export interface Route { to: THREE.Vector3; path: THREE.Vector3[] }
const LEDGE = 1.2, G = 196.2 * STUD;
/** How fast a jump leaves the ground, in metres a second. */
export const JUMP = Math.sqrt(2 * G * 4 * STUD);
const RISE = JUMP / G, R = 0.34, STAND = 1.78, LOW = 1.0, ASIDE = [0, 0.1, -0.1, 0.2, -0.2, 0.3, -0.3, 0.4, -0.4, 0.5, -0.5];
/** Metres a second at a walk, before the gun's weight. */
export const WALK = 14.5 * STUD;
/** how far the body reaches out from its middle */
export const BODY_RADIUS = R;
/** A plain sprint, before the gun's weight. */
export const SPRINT = WALK * 1.4;
const AIM = WALK * 0.7, CROUCH = WALK * 0.55;
/** Lying flat under Core: how tall you are, and how fast you get down to it in metres a second. */
export const PRONE = 0.8;
const DROP = 9;
/** A slide needs this much of a run-up, starts at SLIDE and lets you go at walking pace. TOP is the most a chain can reach. */
const RUNUP = WALK * 1.2, TOP = 44 * STUD;
export const SLIDE = 34 * STUD;
/** The chain: sprint, jump, slide in the air for a push, land, sprint to get up. Getting up keeps the speed, which runs out at this rate, so the next jump can start from it. */
const BLEED = 2.5;
/** What a push in the air adds when you're already near slide speed, so each link of a chain is faster than the last. */
const PUSH = 5 * STUD;
/** The most you're moved aside, in metres, to get past the end of something. Enough when your middle is a hand's width wide of the gap. */
const SLIP = 0.55;
/** Hitting something rubs speed off along it: this many m/s for each m/s you came into it with. */
const BUMP = 0.5;
/** The tallest kerb, step or lip of trim you walk up without a jump. */
const RISER = 0.45, /** how far short of a step's face your middle is when your foot rests on its edge */ EDGE = 0.2;
/** Gravity on the way up in a super jump. */
const HANG = 0.6;
/** Gravity, as a share, while you float on a throw: off a rope or up an updraft, until you land or tap jump to drop. */
const FLOAT = 0.35;
/** Carving: turn into the strafe key in the air, at least this fast (rad/s), and speed builds by CARVE m/s each second. */
export const CARVE = 1.5, TURNING = 0.35;
/** Stamina, as shares of a full bar. Walking, sprinting and hopping are free; slides, air pushes, dives and double jumps each take a bite, and so does every wall kick under Core. */
const SLIDE_COST = 0.26, PUSH_COST = 0.12, DIVE_COST = 0.3, DOUBLE_COST = 0.25, KICK_COST = 0.18, REFILL = 0.32, REST = 0.55;
/** Stamina to brace a low landing that doesn't need a full slide boost. */
const LAND_COST = 0.16;
/** Jumping off a wall: how fast it sends you away at least, and under Current, how much of each jump is left when you use the same wall again. */
const SHOVE = 7.475, TIRED = 0.7;
/** How long a jump pressed early waits for something to jump off (s), before agility. */
export const JUMP_BUFFER = 0.13;
/** Under Core, the least a jump off a wall leaves at, out from the wall's face, however close along it you look (radians). */
const OFF_WALL = Math.PI / 4;
/** Pressing sprint again just after hopping out of a slide. */
const KICK = 2.5 * STUD;
/** An updraft clears eight metres, and a glide falls this fast. */
/** Metres a step covers. The view dips once in each. */
const STEP = 2.15;
/** How far above the hook the top of a wall can be, and still be climbed when you get there, and how far from the wall you can be when you look for it. */
const HOOK_TOP = 5, HOOKED = 3.5;
/** The hop off the end of a rope: up, on top of what you had. Let go with rope still to reel and the pull you gave up throws you where you're looking instead, SLING m/s for each metre of it, up to FLING, and lifts you by up to LOFT more on top of the hop. Never faster than LAUNCH. */
const POP = 8.5, LOFT = 10, SLING = 0.8, FLING = 22, LAUNCH = 34;
const LIFT = Math.sqrt(2 * G * 0.35 * 8), GLIDE = -2.4;
const up = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0);

/** How a mantle goes. `out` is how far it backs off first, along `ox, oz`, to get round a lip overhead, and `over` how much higher than the top it goes, to clear a rail there. */
interface Climb { from: THREE.Vector3; to: THREE.Vector3; dur: number; ox: number; oz: number; out: number; over: number }
/** Seconds spent on each metre of backing off. */
const BACKING = 0.12;
/** Where a mantle has got you, `t` of the way through it: out from under anything, up, then over. */
const climb = ({ from, to, dur, ox, oz, out, over }: Climb, t: number, at: THREE.Vector3) => {
  const first = (out * BACKING) / dur; if (t < first) { const s = (t / first) * out; return at.set(from.x + ox * s, from.y, from.z + oz * s); }
  t = (t - first) / (1 - first); const y = Math.min(1, t * 1.45), xz = Math.max(0, (t - 0.32) / 0.68), hop = over && over * Math.min(1, t / 0.32, (1 - t) / 0.3);
  return at.set(THREE.MathUtils.lerp(from.x + ox * out, to.x, xz), THREE.MathUtils.lerp(from.y, to.y, 1 - (1 - y) ** 2) + hop, THREE.MathUtils.lerp(from.z + oz * out, to.z, xz));
};
/** The ways a mantle can go, as how far out and how far over. Straight up is nearly always clear, and the rest get you past a cornice, a gutter or a rail. */
const WAYS = [[0, 0], [0.3, 0], [0.6, 0], [1, 0], [0, 0.6], [0.35, 0.6], [0, 1]] as const;
/** How far up you a point is that's inside you however low you are, and how many straight bits a mantle's curve is checked in. */
const MIDDLE = 0.5, BITS = 10;
/** Seconds between looks at whether you've ended up inside something solid. */
const LOOK = 0.1;

export type Move =
  | { at: "ground" }
  | { at: "air"; since: number; dived: boolean; /** a dive off a jump, which hangs on the way up */ high?: boolean; /** already sliding, and had the push for it */ pushed?: boolean; /** sprint was pressed since, so land running */ up?: boolean; /** jumped out of a slide, so a sprint tap adds a kick */ slid?: boolean; /** flung by the hook, so gravity goes easy until landing */ flung?: boolean }
  | { at: "slide"; since: number }
  | { at: "wall"; since: number; n: THREE.Vector3; side: 1 | -1 }
  | ({ at: "mantle"; since: number; exit: THREE.Vector3; /** tucked up small, to go through a window */ low?: boolean } & Climb)
  | { at: "hook"; since: number; to: THREE.Vector3; len: number };

export type MoveEvent = "jump" | "land" | "slide" | "tuck" | "dive" | "step" | "mantle" | "wall" | /** off a wall: 1, or 0 when it's the one you just used */ "walljump" | "hook" | /** you let go of the rope: how hard it threw you, 0 to 1 */ "unhook" | "double" | "blink" | /** you started holding a glide, on a fall of your own */ "glide" | /** a tap of jump let go of the glide an updraft gave you */ "drop";

export class Player {
  pos = new THREE.Vector3();
  vel = new THREE.Vector3();
  yaw = 0; pitch = 0;
  move: Move = { at: "ground" };
  /** smoothed presentation values the camera and gun read */
  /** where you are in your stride, in radians */ get gait() { return (this.bob / STEP) * Math.PI * 2; }
  eye = 1.62; roll = 0; dip = 0; bob = 0; bobAmp = 0;
  legs: Legs = "classic"; /** how hard the world pulls you down, as a share of normal */ gravity = 1;
  /** 0 to 1. `tireless` keeps it full. `paced` swaps the bar for a wait: a move empties it and it fills again over as long as the bar would take to pay for that move, so stamina off can never outlast stamina on. */
  stamina = 1; tireless = false; paced = false; private wait = 1;
  /** holding jump on the way down slows the fall */
  glider = false; /** an updraft glides you down by itself until you tap jump or touch something */ floating = false; /** jump went down to let go of a glide and hasn't come up yet, so holding it on doesn't glide */ private letGo = false; private gliding = false;
  /** how fast stamina comes back, as a multiple */
  fresh = 1;
  /** how many times as far stamina goes */
  stout = 1;
  /** a multiple on how fast you go, on top of what the gun in your hands allows */
  haste = 1;
  /** a multiple on how quickly you pick up speed, bend it in the air and steer a slide */
  agile = 1;
  onEvent: (e: MoveEvent, power: number) => void = () => {};
  private c = newContact(); private spare = newContact(); private from = new THREE.Vector3(); /** your speed across the ground as a step began, before your legs added to it */ private carried = new THREE.Vector3(); private barA = new THREE.Vector3(); private barB = new THREE.Vector3(); /** where you last found no way past, and which way you were heading */ private shut = { at: new THREE.Vector3(1e9, 0, 0), d: new THREE.Vector3() };
  private mob = 1; private crouched = false; private lastYaw = 0; private turn = 0; private carved = 0; private pace = 0; private slideNext = false; private buffered = 0; private coyote = 0; private slideReady = 0; private jumps = 0; private wallLock = 0; private height = STAND; private squeezed = false; private flat = false; private stepAcc = 0; private dipV = 0;
  private lastWall = new THREE.Vector3(); /** where the wall you last kicked off stood: how far along its normal, and the block if it is one, so a second wall that faces the same way isn't taken for it */ private lastPlane = 0; private lastBlock: Block | undefined; private rest = 0; private kicks = 0; /** seconds left of being thrown off a wall, when holding a key toward it can't pull you back */ private flung = 0; /** how fast you last ran into something, and how long ago */ private ram = { into: 0, ago: 9 };

  /** the last place you stood that you'd got to with nothing in between */ private sound = new THREE.Vector3(); /** where you were at the last look, in the air or not */ private came = new THREE.Vector3(); private look = 0;

  constructor(public world: Collision, /** the rules underneath either legs: Core (core.ts), or the old Current */ public physics: Physics = "core") {}

  /** how fast the gun in your hands lets you go, as a share of bare-handed, at the last update */ get mobility() { return this.mob; }
  get grounded() { return this.move.at === "ground" || this.move.at === "slide"; }
  get speed() { return Math.hypot(this.vel.x, this.vel.z); }
  /** Lying flat: dived, and not up again yet. */
  get prone() { return this.flat; }
  get bodyHeight() { return this.height; }
  /** down low because they asked to: crouching, or lying flat */ get ducked() { return this.crouched || this.flat; }
  get airborne() { return this.move.at === "air" || this.move.at === "wall" || this.move.at === "hook"; }
  /** down low and moving, on the floor or in the air */
  get sliding() { return this.move.at === "slide" || (this.move.at === "air" && this.slideNext); }
  dir(out = new THREE.Vector3()) { return out.set(-Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch)); }
  eyePos(out = new THREE.Vector3()) { return out.set(this.pos.x, this.pos.y + this.eye, this.pos.z); }

  spawn(p: THREE.Vector3, yaw: number) { this.pos.copy(p); this.sound.copy(p); this.came.copy(p); this.look = 0; this.vel.set(0, 0, 0); this.yaw = yaw; this.pitch = 0; this.move = { at: "air", since: 0, dived: true }; this.height = STAND; this.eye = 1.62; this.crouched = this.slideNext = this.flat = false; this.pace = 0; this.lastYaw = yaw; this.turn = 0; this.stamina = 1; this.floating = this.letGo = this.gliding = false; }
  /** Stands you here at once, at rest, with nothing left over from before. The same jump from the same spot always starts the same way. */
  place(at: THREE.Vector3, yaw: number, pitch: number) {
    this.spawn(at, yaw); this.pitch = pitch; this.move = { at: "ground" }; this.c = newContact(); this.jumps = 1; this.squeezed = false;
    this.buffered = this.coyote = this.slideReady = this.carved = this.wallLock = this.flung = this.rest = this.kicks = this.roll = this.dip = this.dipV = this.bob = this.bobAmp = this.stepAcc = 0; this.lastWall.set(0, 0, 0); this.lastBlock = undefined; this.ram = { into: 0, ago: 9 }; this.shut.at.set(1e9, 0, 0);
    // under something low you come back ducked, or you'd be shoved out of the floor
    if (this.world.cast(new THREE.Vector3(at.x, at.y + LOW - 0.1, at.z), up, STAND - LOW + 0.1)) { this.height = LOW; this.eye = LOW - 0.16; }
  }
  private affords(n: number) { return this.tireless || this.stamina >= (this.paced ? 1 : n / this.stout); }
  private spend(n: number) { if (!this.affords(n)) return false; if (this.tireless) return true; n /= this.stout; if (this.paced) { this.stamina = 0; this.wait = REST + n / REFILL; return true; } this.stamina -= n; this.rest = REST; return true; }

  update(dt: number, inp: Input | null, aiming: number, mobility: number) {
    mobility *= this.haste; this.mob = mobility;
    const steps = Math.max(1, Math.ceil(dt * 120)), h = dt / steps;
    const fwd = inp ? inp.axis("back", "forward") : 0, side = inp ? inp.axis("left", "right") : 0;
    const wish = new THREE.Vector3(side * Math.cos(this.yaw) - fwd * Math.sin(this.yaw), 0, -side * Math.sin(this.yaw) - fwd * Math.cos(this.yaw));
    if (wish.lengthSq() > 0) wish.normalize();
    const sprint = !!inp?.down.has("sprint") && fwd > 0 && aiming < 0.3;
    if (inp?.take("jump")) { if (this.floating && this.move.at === "air") { this.floating = false; this.letGo = true; this.move.flung = false; this.onEvent("drop", 1); } else if (this.flat && this.grounded) this.flat = false; else this.buffered = JUMP_BUFFER * this.agile; }
    if (!inp?.down.has("jump")) this.letGo = false;
    if (inp?.take("sprint")) {
      this.crouched = false; const m = this.move;
      if (m.at === "slide") this.move = { at: "ground" };
      // you only get up off the floor: once you've dived you stay flat until you land
      if (this.grounded) this.flat = false;
      if (!this.core && m.at === "air" && this.slideNext) m.up = true;
      if (!this.core && m.at === "air" && m.slid && m.since < 0.45) { m.slid = false; const s = this.speed, to = Math.max(s, Math.min(TOP * mobility, s + KICK)); if (s > 0.1) { this.vel.x *= to / s; this.vel.z *= to / s; } }
    }
    if (this.tireless) this.stamina = 1; else if (this.paced) this.stamina = Math.min(1, this.stamina + dt / this.wait); else if ((this.rest -= dt) <= 0) this.stamina = Math.min(1, this.stamina + REFILL * this.fresh * dt);
    if (inp?.take("slide")) this.lowTap(wish, mobility);
    if (inp?.take("dive")) this.dive(wish, mobility);
    const spun = Math.atan2(Math.sin(this.yaw - this.lastYaw), Math.cos(this.yaw - this.lastYaw)); this.lastYaw = this.yaw;
    if (dt > 0) this.turn += (spun / dt - this.turn) * (1 - Math.exp(-18 * dt));
    for (let i = 0; i < steps; i++) this.step(h, wish, fwd, side, sprint, aiming, mobility, spun / steps, !!inp?.down.has("jump"));
    this.dig(dt); this.present(dt, side, aiming);
  }

  private lowTap(wish: THREE.Vector3, mob: number) {
    if (this.core && (this.move.at === "air" || this.move.at === "wall")) { this.offWall(); this.coreTuck(wish, mob); }
    else if (this.move.at === "air") {
      // a dive lands you flat, so a slide asked for after it doesn't change where you come down
      if (this.slideNext || this.move.dived) return; this.slideNext = true; const { vel, move } = this, s = this.speed; if (s <= RUNUP * mob || !this.spend(PUSH_COST)) return;
      const to = Math.max(s, Math.min(TOP * mob, Math.max(SLIDE * mob, s + PUSH))), held = vel.x * wish.x + vel.z * wish.z > 0; move.pushed = true; this.onEvent("tuck", 1);
      vel.x = (held ? wish.x : vel.x / s) * to; vel.z = (held ? wish.z : vel.z / s) * to;
    }
    else if (this.move.at === "slide") { this.move = { at: "ground" }; this.crouched = true; }
    else if (this.move.at === "ground" && this.flat) { this.flat = false; this.crouched = true; }
    else if (this.move.at === "ground") { if (Math.max(this.pace, this.speed) > RUNUP * mob) this.startSlide(wish, mob); else this.crouched = !this.crouched; }
  }
  /** From a sprint or a slide on the floor a dive lays you flat, and lying flat stops you. On the way up from a jump it adds height and throws you the way you're holding instead, which is the super jump, and you land flat. */
  private dive(wish: THREE.Vector3, mob: number) {
    if (this.core) return this.coreDive(wish);
    const m = this.move;
    if (m.at === "ground" || m.at === "slide") {
      if (this.flat || (m.at === "ground" && Math.max(this.pace, this.speed) <= RUNUP * mob)) return;
      this.lieDown(); this.move = { at: "ground" }; this.onEvent("dive", 1); return;
    }
    if (m.at !== "air" || wish.lengthSq() === 0 || m.dived || !this.spend(DIVE_COST)) return;
    const s = Math.min(TOP * mob, Math.max(this.speed, SPRINT * 1.5 * mob));
    this.vel.x = wish.x * s; this.vel.z = wish.z * s;
    // The closer to the top of the jump you press it, the higher you end up, to about twice a plain jump. A plain one tops out at RISE seconds.
    const t = m.since / RISE, peak = 1.35 + 0.7 * Math.min(1, t / 0.85), sofar = 1 - (1 - Math.min(1, t)) ** 2;
    if (t < 1.3) this.vel.y = JUMP * Math.sqrt((peak - sofar) * HANG);
    this.crouched = this.slideNext = false; this.move = { at: "air", since: m.since, dived: true, high: true }; this.onEvent("dive", 1);
  }
  /** Goes the way you're holding, so letting go of sprint first lets you slide sideways or backwards. */
  private startSlide(wish: THREE.Vector3, mob: number, pushed = false) {
    if (this.core) return this.coreSlide(wish, mob);
    const s = this.speed, fresh = !pushed && this.slideReady <= 0 && this.spend(SLIDE_COST), to = fresh ? Math.max(s, SLIDE * mob) : s;
    const d = wish.lengthSq() > 0 ? wish : new THREE.Vector3(this.vel.x, 0, this.vel.z).normalize();
    this.vel.x = d.x * to; this.vel.z = d.z * to; this.limit(TOP * mob); this.crouched = this.slideNext = false;
    if (fresh) this.slideReady = 0.85; this.move = { at: "slide", since: 0 }; this.onEvent("slide", fresh || pushed ? 1 : 0.5);
  }
  /** How far down toward `floor` a body walking off an edge can go this step. Dropped straight to the floor, the edge it was hanging over would be inside it, and getting pushed back out would throw it sideways. */
  private stepDown(floor: number) {
    const { pos } = this, at = new THREE.Vector3(), fits = (y: number) => { at.set(pos.x, y, pos.z); this.world.capsule(at, R, this.height, this.spare); return Math.hypot(at.x - pos.x, at.z - pos.z) < 1e-3; };
    if (fits(floor)) return floor; let lo = floor, hi = pos.y; for (let i = 0; i < 6; i++) { const mid = (lo + hi) / 2; if (fits(mid)) hi = mid; else lo = mid; } return hi;
  }
  private limit(top: number) { const s = this.speed; if (s > top) { this.vel.x *= top / s; this.vel.z *= top / s; } }
  private jump(vy = JUMP) { this.vel.y = vy; this.crouched = this.flat = false; this.buffered = 0; this.coyote = 0; this.move = { at: "air", since: 0, dived: false, slid: this.move.at === "slide" }; this.onEvent("jump", 1); }

  private step(dt: number, wish: THREE.Vector3, fwd: number, side: number, sprint: boolean, aiming: number, mob: number, spun: number, holdJump: boolean) {
    if (this.move.at !== "air") this.floating = this.gliding = false;
    const { vel, pos, c } = this, m = this.move;
    this.carried.set(vel.x, 0, vel.z);
    if (!this.core) this.slideReady -= dt;
    this.buffered -= dt; this.coyote -= dt; this.carved -= dt; this.wallLock -= dt; this.flung -= dt; this.ram.ago += dt;
    if (m.at !== "ground") (m as { since: number }).since += dt;

    if (m.at === "mantle") {
      this.flat = false;
      if (m.low) this.height = Math.max(LOW, this.height - 9 * dt);
      const t = Math.min(1, m.since / m.dur); climb(m, t, pos);
      if (t >= 1) { vel.copy(m.exit); this.move = { at: "ground" }; }
      return;
    }

    if (this.core && (m.at === "ground" || m.at === "slide" || m.at === "air")) { if (this.coreMove(dt, m, wish, fwd, sprint, aiming, mob, holdJump)) return; }
    else if (m.at === "ground" && this.flat) {
      // flat on the floor you don't go anywhere, and the floor holds you hard
      rub(vel, wish, 0, dt, PRONE_GRIP); this.pace = this.speed; this.hug(dt);
      if (this.buffered > 0 && !(fwd > 0 && this.tryMantle(wish, 1.45))) this.jump();
      if (this.move.at === "mantle") return;
    } else if (m.at === "ground") {
      const low = this.crouched || this.squeezed, top = (low ? CROUCH : sprint ? SPRINT : THREE.MathUtils.lerp(WALK, AIM, aiming)) * mob;
      // Pace builds up and dies away; direction answers at once.
      this.pace += (top - this.pace) * (1 - Math.exp(-(this.pace > top ? 7 : 11 * this.agile) * dt));
      const s = this.speed, ahead = s > 0.1 ? (vel.x * wish.x + vel.z * wish.z) / s : 0, over = s > this.pace + 0.6 && ahead > 0, to = over ? s : this.pace, e = 1 - Math.exp(-20 * this.agile * dt);
      vel.x += (wish.x * to - vel.x) * e; vel.z += (wish.z * to - vel.z) * e;
      // Speed from a slide steers like a run and fades slowly. The harder you turn, the more of it goes.
      if (over) { const n = this.speed, k = (this.pace + (s - this.pace) * Math.exp(-THREE.MathUtils.lerp(20, BLEED, ahead) * dt)) / n; vel.x *= k; vel.z *= k; }
      this.hug(dt);
      if (this.buffered > 0 && !(fwd > 0 && this.tryMantle(wish, 1.45))) this.jump();
      if (this.move.at === "mantle") return;
    } else if (m.at === "slide") {
      const s = this.speed, slope = c.ground ? c.groundN.x * vel.x + c.groundN.z * vel.z : 0;
      const ns = Math.max(0, s - (m.since < 0.2 ? 1 : 8) * dt + (slope > 0 ? 14 * slope / Math.max(s, 1) * dt : 0));
      if (s > 0.01) {
        // Holding sprint steers the slide. Letting go locks it straight so you can look around.
        if (sprint) { const a = Math.atan2(vel.x * wish.z - vel.z * wish.x, vel.x * wish.x + vel.z * wish.z), r = THREE.MathUtils.clamp(a, -4 * this.agile * dt, 4 * this.agile * dt), x = vel.x; vel.x = x * Math.cos(r) - vel.z * Math.sin(r); vel.z = x * Math.sin(r) + vel.z * Math.cos(r); }
        vel.x *= ns / s; vel.z *= ns / s;
      }
      this.hug(dt); this.pace = Math.min(ns, SPRINT * mob);
      if (this.buffered > 0) { if (!(fwd > 0 && this.tryMantle(wish, 1.45))) this.jump(); else return; }
      // With sprint held you come up running, never slower than a run.
      else if (ns < (sprint ? SPRINT : WALK) * mob) this.move = { at: "ground" };
    } else if (m.at === "air") {
      // You keep the speed you left the ground with and can bend it hard toward where you're holding.
      const into = -side * this.turn;
      if (into > TURNING && fwd >= 0 && this.speed > WALK * mob) {
        this.carved = 0.35;
        const s = this.speed, to = s < TOP * mob ? Math.min(TOP * mob, s + CARVE * Math.min(1, into / 1.2) * dt) : s, k = to / s, x = vel.x, co = Math.cos(spun), si = Math.sin(spun);
        vel.x = (x * co + vel.z * si) * k; vel.z = (vel.z * co - x * si) * k;
      } else if (wish.lengthSq() > 0) {
        // Mid-carve or at speed, a strafe key alone only nudges, so swapping sides doesn't throw you sideways or slow you down.
        const s = this.speed, glide = fwd === 0 && (this.carved > 0 || Math.abs(this.turn) > TURNING || s > SPRINT * mob * 1.1), grip = glide || this.flung > 0 ? 8 : 42 * this.agile, ahead = vel.x * wish.x + vel.z * wish.z, to = Math.max(s - 0.3 * dt, (sprint ? SPRINT : WALK) * mob), dx = wish.x * to - vel.x, dz = wish.z * to - vel.z, d = Math.hypot(dx, dz), k = Math.min(1, (grip * dt) / Math.max(d, 1e-4));
        vel.x += dx * k; vel.z += dz * k;
        // Bending your path never costs speed. Pushing back against it does.
        const n = this.speed, keep = Math.min(s, Math.max(to, glide ? s : 0)); if (ahead > -0.3 * s && n > 0.1 && n < keep) { vel.x *= keep / n; vel.z *= keep / n; }
      }
      vel.y -= G * this.gravity * (m.flung ? FLOAT : m.high && vel.y > 0 ? HANG : 1) * dt;
      this.glide(dt, m, holdJump);
      if (this.buffered > 0 && this.coyote > 0) this.jump();
      else if (this.buffered > 0 && this.tryMantle(wish)) return;
      else if (this.buffered > 0 && this.legs === "flow" && m.since > 0.08 && this.kick(wish, mob)) { /* off the wall, or about to be */ }
      else if (this.buffered > 0 && this.legs === "flow" && this.jumps > 0 && m.since > 0.08 && this.spend(DOUBLE_COST)) { this.jumps--; this.jump(JUMP * 0.95); vel.addScaledVector(wish, 1.6); this.onEvent("double", 1); }
      if (holdJump && fwd > 0 && vel.y < 7 && this.move.at === "air" && this.tryMantle(wish)) return;
    } else if (m.at === "wall") {
      vel.y += ((m.since < 0.25 ? 0.8 : -1.2) - vel.y) * (1 - Math.exp(-7 * dt)) - (m.since > 1.1 ? 9 * dt : 0);
      const along = new THREE.Vector3(vel.x, 0, vel.z).addScaledVector(m.n, -(vel.x * m.n.x + vel.z * m.n.z)); const want = this.core ? along.length() : Math.max(along.length(), 9.2 * mob);
      if (along.lengthSq() > 0.01) along.setLength(want);
      vel.x = along.x - m.n.x * 1.5; vel.z = along.z - m.n.z * 1.5;
      if (this.buffered > 0) {
        this.lastWall.copy(m.n); vel.x += m.n.x * 7.5; vel.z += m.n.z * 7.5; if (this.core) this.aimOff(m.n); this.wallLock = 0.22; this.jumps = 1; this.jump(JUMP * 1.05); this.onEvent("walljump", 1);
      } else if (m.since > 1.6 || fwd <= 0) { this.wallLock = 0.35; this.move = { at: "air", since: 0.3, dived: false }; }
    } else {
      const to = new THREE.Vector3().subVectors(m.to, this.eyePos()), L = to.length(); to.divideScalar(L);
      vel.addScaledVector(to, 46 * dt); vel.addScaledVector(wish, 12 * dt); vel.y -= 7 * dt;
      const inward = vel.dot(to); if (inward < 0) vel.addScaledVector(to, -inward * Math.min(1, 6 * dt));
      vel.multiplyScalar(1 - 0.55 * dt); if (vel.length() > 21) vel.setLength(21);
      m.len = L;
      if (this.buffered > 0 || L < 2.1 || m.since > 2.6) { this.releaseHook(this.buffered > 0 || L < 2.1); if (this.move.at === "mantle") return; }
      // hooked on top of the wall you're dragged against, so the lip is between you and the hook: grab it and climb over, rather than hang there till the rope gives up
      else if (this.hookTop(m.to, true)) { this.jumps = 1; this.onEvent("unhook", 0); return; }
    }

    // you go down to how tall your stance is, and come up as far as there's room
    const wantLow = this.flat || this.crouched || this.sliding || (this.move.at === "air" && (this.move as { dived: boolean }).dived && this.height < STAND), tall = this.flat ? PRONE : wantLow ? LOW : STAND;
    this.squeezed = false; if (this.height > tall) this.height = Math.max(tall, this.height - (this.flat ? DROP : 6) * dt);
    else if (this.height < tall) {
      const nh = Math.min(tall, this.height + 5 * dt), o = new THREE.Vector3(pos.x, pos.y + this.height - 0.1, pos.z);
      if (!this.world.cast(o, up, nh - this.height + 0.12)) this.height = nh; else this.squeezed = true;
    }

    const from = this.from.copy(pos); pos.addScaledVector(vel, dt); const run = vel.x * wish.x + vel.z * wish.z;
    const wasGround = this.grounded, vy = vel.y;
    this.world.capsule(pos, R, this.height, c);
    const pushed = c.wall || c.ceil;
    if (c.wall && wasGround && this.stepUp(from, wish)) { c.wall = false; c.ground = true; c.groundN.set(0, 1, 0); }
    if (c.ceil && vel.y > 0) vel.y = 0;
    if (c.wall) { const into = vel.x * c.wallN.x + vel.z * c.wallN.z; if (into < -2) this.ram = { into: -into, ago: 0 }; if (into < 0) { vel.x -= c.wallN.x * into; vel.z -= c.wallN.z * into; } const stuck = run > 0.05 && aiming < 0.5 && !this.crouched && (this.grounded || this.move.at === "air") && vel.x * wish.x + vel.z * wish.z < run * 0.6; this.scrape(c.wallN); if (stuck) this.slip(wish, Math.max(this.speed, WALK * mob)); }
    const rising = !this.grounded && vel.y > 1.5;
    if (!c.ground && wasGround && this.grounded && !rising) {
      // the front of your foot as well as your middle, so a step you're halfway onto doesn't drop you back off it
      const s = this.speed, ahead = s > 0.3 ? (R * 0.8) / s : 0, hit = [this.world.cast(new THREE.Vector3(pos.x, pos.y + 0.3, pos.z), DOWN, 0.72), ahead ? this.world.cast(new THREE.Vector3(pos.x + vel.x * ahead, pos.y + 0.3, pos.z + vel.z * ahead), DOWN, 0.72) : null].reduce((a, b) => (b && b.normal.y > 0.64 && (!a || b.point.y > a.point.y) ? b : a));
      if (hit && hit.normal.y > 0.64) { pos.y = this.stepDown(hit.point.y); c.ground = true; c.groundN.copy(hit.normal); }
    }
    if (c.ground && !rising) {
      // a low hook drags you along the ground, and touching it doesn't let go of the rope: it reels you on to the wall and up
      if (!this.grounded && this.move.at !== "hook") {
        const { high, pushed, up } = this.move as Extract<Move, { at: "air" }>, lies = !this.core && !!high;
        // flat out, there's no hopping out of it: a jump pressed in the air is lost
        if (this.flat || lies) this.buffered = 0;
        const hop = this.buffered > 0;
        this.dipV -= Math.min(3.2, -vy * 0.11) * (hop ? 0.4 : 1); this.jumps = 1; this.kicks = 0; this.lastWall.set(0, 0, 0); this.lastBlock = undefined;
        this.onEvent("land", Math.min(1, -vy / 24)); this.pace = Math.min(this.speed, SPRINT * mob);
        if (lies) { this.lieDown(); this.move = { at: "ground" }; }
        else if (this.slideNext && this.speed > WALK * mob) {
          if (this.core) this.coreSlide(wish, mob, Math.max(0, -vy));
          else { this.startSlide(wish, mob, pushed); if (up) this.move = { at: "ground" }; }
        } else this.move = { at: "ground" };
        this.slideNext = false;
        if (hop) this.jump();
      }
      vel.y = Math.max(vel.y, -2);
    } else if (this.grounded) { this.coyote = wasGround ? 0.1 * this.agile : 0; vel.y = Math.min(vel.y, 1); this.move = { at: "air", since: 0.05, dived: false }; }
    // being pushed out of a thin surface goes to whichever side your middle is on, so your middle may never get to the far one
    if (pushed) { const n = this.barred(from, pos, this.height, this.height); if (n) { pos.copy(from); const into = vel.dot(n); if (into < 0) vel.addScaledVector(n, -into); this.scrape(n); } }

    if (this.legs === "flow" && this.move.at === "air" && this.wallLock <= 0 && fwd > 0 && vel.y < 11 && !this.flat) this.tryWall(side);
    if (this.move.at === "wall") {
      const w = this.move, hit = this.world.cast(new THREE.Vector3(pos.x, pos.y + 1, pos.z), w.n.clone().negate(), R + 0.45);
      if (!hit || c.ground) { this.wallLock = 0.15; this.move = c.ground ? { at: "ground" } : { at: "air", since: 0.3, dived: false }; } else w.n.copy(hit.normal).setY(0).normalize();
    }
    if (this.grounded || this.move.at === "wall") {
      const s = this.speed;
      if (this.move.at !== "slide") this.bob += s * dt;
      // a foot lands when the view is at its lowest, so what you hear is what you see
      if (Math.floor(this.bob / STEP - 0.75) > this.stepAcc) { this.stepAcc = Math.floor(this.bob / STEP - 0.75); this.onEvent("step", Math.min(1, s / 8)); }
    }
  }

  /** A glider's fall: held jump, or an updraft's, slows you to GLIDE. */
  private glide(dt: number, m: Extract<Move, { at: "air" }>, holdJump: boolean) {
    const held = holdJump && !this.letGo, glide = this.glider && (this.floating || held) && this.vel.y < GLIDE && m.since > 0.2;
    if (glide) this.vel.y += (GLIDE - this.vel.y) * (1 - Math.exp(-14 * dt)); if (glide && held && !this.floating && !this.gliding) this.onEvent("glide", 1); this.gliding = glide;
  }

  // Core physics (core.ts). If it wins, what's above that it replaces goes, and so does `physics`.
  private get core() { return this.physics === "core"; }
  /** The ground, a slide and the air under Core physics. True when a climb has begun and the step is over. */
  private coreMove(dt: number, m: Extract<Move, { at: "ground" | "slide" | "air" }>, wish: THREE.Vector3, fwd: number, sprint: boolean, aiming: number, mob: number, holdJump: boolean): boolean {
    const { vel, c } = this, top = AIR_TOP * mob, climbs = () => fwd > 0 && this.tryMantle(wish, 1.45);
    if (m.at === "ground") {
      // each stance has a pace and a grip: flat on the floor you don't go anywhere, and the floor holds you hard
      const run = (this.flat ? 0 : this.crouched || this.squeezed ? CROUCH : sprint ? SPRINT : THREE.MathUtils.lerp(WALK, AIM, aiming)) * mob;
      rub(vel, wish, this.flat ? 0 : SPRINT * mob, dt, this.flat ? PRONE_GRIP : 1);
      accelerate(vel, wish, run, ACCEL * this.agile * run, run, dt); this.pace = this.speed; this.hug(dt);
      if (this.buffered > 0 && !climbs()) this.jump();
      return this.move.at === "mantle";
    }
    if (m.at === "slide") {
      // A slope can build slide speed. Surplus speed coasts down under slide friction.
      drag(vel, SLIDE_RUB, dt);
      const slideTop = SLIDE * mob;
      if (c.ground) {
        const coasting = this.speed, g = G * this.gravity * c.groundN.y * dt;
        vel.x += c.groundN.x * g;
        vel.z += c.groundN.z * g;
        this.limit(Math.max(coasting, slideTop));
      }
      steer(vel, wish, SLIDE_TURN * this.agile, SLIDE_SKID, dt); this.hug(dt); this.pace = Math.min(this.speed, SPRINT * mob);
      if (this.buffered > 0) { if (climbs()) return true; this.jump(); }
      else if (this.speed < (sprint ? SPRINT : WALK) * mob) this.move = { at: "ground" };
      return false;
    }
    accelerate(vel, wish, AIR_CAP * mob, AIR * this.agile, top, dt);
    vel.y -= G * this.gravity * (m.flung ? FLOAT : 1) * dt; this.glide(dt, m, holdJump);
    if (this.buffered > 0 && this.coyote > 0) this.jump();
    else if (this.buffered > 0 && this.tryMantle(wish)) return true;
    else if (this.buffered > 0 && this.legs === "flow" && m.since > 0.08 && this.kick(wish, mob)) { /* off the wall, or about to be */ }
    // a press that lands within the buffer is the next hop, not a double jump
    else if (this.buffered > 0 && this.legs === "flow" && this.jumps > 0 && m.since > 0.08 && !this.landsWithin(this.buffered) && this.spend(DOUBLE_COST)) { this.jumps--; this.jump(Math.max(vel.y, JUMP * 0.95)); vel.addScaledVector(wish, 1.6); this.onEvent("double", 1); }
    return holdJump && fwd > 0 && vel.y < 7 && this.move.at === "air" && this.tryMantle(wish);
  }
  /** Whether falling as you are reaches the floor within `t` seconds. Public so the tutorial can see a landing coming. */
  landsWithin(t: number) {
    const { pos, vel } = this; if (vel.y >= 0) return false;
    return !!this.world.cast(new THREE.Vector3(pos.x, pos.y + 0.1, pos.z), DOWN, 0.1 - vel.y * t + 0.5 * G * this.gravity * t * t);
  }
  /** A slide in the air starts like one on the floor, from a run-up, and you land in it. It keeps the way you're going: the landing is where it turns toward your keys. */
  private coreTuck(wish: THREE.Vector3, mob: number) {
    if (this.slideNext || this.flat) return;
    if (Math.max(this.pace, this.speed) > RUNUP * mob) this.slideSpeed(null, mob, 0);
    this.slideNext = true;
    this.onEvent("tuck", 1);
  }

  /** A slide goes the way your keys point, or the way you're going with none held, and redirects part of a landing's fall. */
  private coreSlide(wish: THREE.Vector3, mob: number, fall = 0) {
    const boosted = this.slideSpeed(wish, mob, fall);
    this.crouched = this.slideNext = false;
    this.move = { at: "slide", since: 0 };
    this.onEvent("slide", boosted ? 1 : 0.5);
  }
  /**
   * A slide starts you at slide speed if you're slower, and a landing in one turns part of the fall into speed. Each is paid for in stamina. True when it sped you up.
   * It heads along `wish` when that holds a direction, counting only the speed you already carry that way, so a slide out of a run can go sideways but a fast one swung round starts over at slide speed.
   * Against a wall it goes along the wall rather than into it. With no direction, or `wish` null, it keeps the way you're going. With no speed-up it leaves your path alone.
   */
  private slideSpeed(wish: THREE.Vector3 | null, mob: number, fall: number) {
    const { vel, c } = this, start = SLIDE_START * mob, d = new THREE.Vector3();
    if (wish && wish.lengthSq() > 0) {
      d.copy(wish); const into = c.wall ? d.x * c.wallN.x + d.z * c.wallN.z : 0;
      if (into < 0) { d.x -= c.wallN.x * into; d.z -= c.wallN.z * into; }
    }
    // keys straight into a wall, or none, keep the way you're going
    if (d.lengthSq() < 0.01) d.set(vel.x, 0, vel.z);
    if (d.lengthSq() < 0.25) return false;
    d.normalize();
    const along = Math.max(0, vel.x * d.x + vel.z * d.z), carried = carryLanding(along, fall, LAND_TOP * mob);
    let to = along;
    // a hair under slide speed counts as there, so rounding never charges a fresh slide for a landing
    if (along < start - 1e-6 && this.spend(SLIDE_COST)) to = Math.max(start, carried);
    else if (carried > along && this.spend(LAND_COST)) to = carried;
    if (to <= along) return false;
    vel.x = d.x * to;
    vel.z = d.z * to;
    return true;
  }

  /** A dive lays you flat. On the floor that's all it does, and lying flat stops you. In the air it also throws you up again, from wherever you are, turns your speed the way you're holding, and you land flat. */
  private coreDive(wish: THREE.Vector3) {
    if (this.flat) return;
    if (this.move.at === "ground" || this.move.at === "slide") { this.lieDown(); this.move = { at: "ground" }; this.onEvent("dive", 1); return; }
    this.offWall(); const m = this.move;
    if (m.at !== "air" || wish.lengthSq() === 0) return;
    if (m.dived || !this.spend(DIVE_COST)) return this.coreTuck(wish, this.mob);
    const s = this.speed; this.vel.x = wish.x * s; this.vel.z = wish.z * s;
    this.vel.y = Math.max(this.vel.y, JUMP * 0.95);
    this.lieDown(); this.move = { at: "air", since: m.since, dived: true }; this.onEvent("dive", 1);
  }
  /** Under Core a tuck or a dive on a wall run lets go of the wall first, going on the way you were along it, and then does what it does in the air. */
  private offWall() {
    const m = this.move; if (m.at !== "wall") return;
    const { vel } = this, into = vel.x * m.n.x + vel.z * m.n.z; if (into < 0) { vel.x -= m.n.x * into; vel.z -= m.n.z * into; }
    this.wallLock = 0.35; this.move = { at: "air", since: 0.3, dived: false };
  }
  private lieDown() { this.flat = true; this.crouched = this.slideNext = false; }

  /** On the ground and into something no taller than RISER with room on top: your feet roll up over its edge, as they would up a ramp, keeping your pace. */
  private stepUp(from: THREE.Vector3, wish: THREE.Vector3): boolean {
    const { pos, vel, spare: t } = this, s = Math.hypot(vel.x, vel.z), d = s > 0.3 ? new THREE.Vector3(vel.x / s, 0, vel.z / s) : wish.clone().setY(0), p = new THREE.Vector3();
    if (d.lengthSq() < 0.25) return false; d.normalize();
    // the face you hit, low down, and how far off it is
    const face = this.world.cast(p.set(from.x, from.y + 0.06, from.z), d, R + 0.3); if (!face) return false;
    const n = face.normal.clone().setY(0); if (n.lengthSq() < 0.01) return false; n.normalize(); const into = -d.dot(n); if (into < 0.2) return false;
    const reach = face.distance + 0.04, top = this.world.cast(p.set(from.x + d.x * reach, from.y + RISER + 0.02, from.z + d.z * reach), DOWN, RISER + 0.02);
    if (!top || top.normal.y < 0.75 || top.point.y - from.y < 0.04) return false;
    // a low wall or the foot of a railing with a drop behind it keeps you in, as it always did
    for (const on of [0.35, 0.8]) if (!this.world.cast(p.set(face.point.x + d.x * on, top.point.y + 0.3, face.point.z + d.z * on), DOWN, 1.3)) return false;
    // rest the foot on the edge, EDGE short of the face, so it reads as ground and carries you on up
    const gap = (from.x - face.point.x) * n.x + (from.z - face.point.z) * n.z, go = (gap - EDGE) / into, moved = Math.hypot(pos.x - from.x, pos.z - from.z);
    if (go > moved + 0.15) return false;
    p.set(from.x + d.x * Math.max(0, go), top.point.y + Math.sqrt(R * R - EDGE * EDGE) + 0.004 - R, from.z + d.z * Math.max(0, go)); const px = p.x, pz = p.z, py = p.y; this.world.capsule(p, R, this.height, t);
    if (t.ceil || Math.hypot(p.x - px, p.z - pz) > 0.03 || p.y < py - 0.01) return false;
    this.eye -= p.y - from.y; pos.copy(p); vel.y = Math.max(vel.y, 0); return true;
  }

  /** Hitting something costs speed along it in proportion to how hard you hit it, so a head-on hit stops you and a graze keeps most of your speed. How hard is the speed you brought into it, not what your legs add while you lean on it. */
  private scrape(n: THREE.Vector3) {
    const { carried } = this, hit = -(carried.x * n.x + carried.z * n.z); if (hit <= 0) return;
    carried.x += n.x * hit; carried.z += n.z * hit; drag(this.vel, BUMP * hit, 1);
  }
  /** You ran into the end of a rail, a post or the edge of a door, and there's room beside it. Goes round it at the speed the hit left you, or a walk if that was less, by whichever side is nearer and doesn't drop you off anything. */
  private slip(d: THREE.Vector3, run: number) {
    const p = new THREE.Vector3(), { pos, spare: t, shut } = this; if (shut.at.distanceToSquared(pos) < 0.0004 && shut.d.dot(d) > 0.999) return;
    for (let a = 0.06; a <= SLIP; a += 0.06) for (const g of [1, -1]) {
      const x = -d.z * g, z = d.x * g; let ok = true;
      // a wide wall is ruled out by a ray, which is far cheaper than trying your whole body
      if (this.world.cast(p.set(pos.x + x * a, pos.y + 0.9, pos.z + z * a), d, R + 0.4)) continue;
      for (const on of [0.15, 0, 0.3, 0.45]) { p.set(pos.x + x * a + d.x * on, pos.y + 0.03, pos.z + z * a + d.z * on); const px = p.x, pz = p.z; this.world.capsule(p, R, this.height, t); if (Math.hypot(p.x - px, p.z - pz) > 0.02) { ok = false; break; } }
      if (!ok || (this.grounded && !this.world.cast(p.setY(p.y + 0.4), DOWN, 1.1))) continue;
      this.vel.x = (x * 0.95 + d.x * 0.3) * run; this.vel.z = (z * 0.95 + d.z * 0.3) * run; return;
    }
    shut.at.copy(pos); shut.d.copy(d);
  }

  /** Keeps ground velocity parallel to the slope so ramps neither slow you down nor launch you. */
  private hug(dt: number) {
    const { vel, c } = this;
    vel.y = c.ground ? -(c.groundN.x * vel.x + c.groundN.z * vel.z) / c.groundN.y - 0.6 : Math.min(vel.y, 0) - G * this.gravity * dt;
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

  /** The wall a jump in the air kicks off: where it is and which way it faces, "soon" when you'll reach one within `ahead` seconds, or null. */
  private wallFor(wish: THREE.Vector3, ahead: number): { n: THREE.Vector3; hit: RayHit } | "soon" | null {
    const { vel, pos } = this, s = this.speed, right = new THREE.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw)), heading = new THREE.Vector3(vel.x, 0, vel.z), o = new THREE.Vector3(pos.x, pos.y + 0.8, pos.z); let found: { n: THREE.Vector3; hit: RayHit } | null = null, best = R + 0.4;
    for (const d of [heading, wish, right, right.clone().negate(), new THREE.Vector3(-right.z, 0, right.x), new THREE.Vector3(right.z, 0, -right.x)]) { if (d.lengthSq() < 0.01) continue; const h = this.world.cast(o, d.clone().normalize(), best); if (h && Math.abs(h.normal.y) < 0.3) { found = { n: h.normal.setY(0).normalize(), hit: h }; best = h.distance; } }
    if (found) return found; const soon = s > 3 && this.world.cast(o, heading.normalize(), best + s * ahead); return soon && Math.abs(soon.normal.y) < 0.3 ? "soon" : null;
  }
  /** Whether that wall is the one you last kicked off. Current takes any wall facing the same way for it. Core wants the same block, or the same plane on the map, so a second wall that faces the same way is a new one. */
  private sameWall({ n, hit }: { n: THREE.Vector3; hit: RayHit }) { return n.dot(this.lastWall) > 0.9 && (!this.core || (hit.block === this.lastBlock && Math.abs(n.dot(hit.point) - this.lastPlane) < 0.5)); }
  /** Jumps off a wall beside, ahead or behind. The faster you hit it the faster you leave, and the speed you had along it stays. True when there was one, or is about to be, so the press isn't spent on a double jump just short of it.
   *  Under Core a kick off a different wall from your last is free, so two walls never run you out, and one off the same wall again costs stamina; one you can't pay for is no kick, so the press goes to a double jump. Current lets you kick only off a fresh wall at full height, and each repeat off the same one jumps less. */
  private kick(wish: THREE.Vector3, mob: number): boolean {
    const w = this.wallFor(wish, this.buffered); if (!w) return false; if (w === "soon") return true;
    const { n, hit } = w, same = this.sameWall(w), fresh = !same || this.core;
    if (this.core && same && !this.spend(KICK_COST)) return false;
    const { vel } = this, s = this.speed, into = -(vel.x * n.x + vel.z * n.z), away = Math.max(SHOVE, -into, 0.9 * Math.max(into, this.ram.ago < 0.2 ? this.ram.into : 0));
    vel.addScaledVector(n, into + away); if (this.core) this.aimOff(n); this.limit(Math.max(s, TOP * mob)); this.kicks = fresh ? 0 : this.kicks + 1; if (fresh) this.jumps = 1;
    this.lastWall.copy(n); this.lastPlane = n.dot(hit.point); this.lastBlock = hit.block; this.slideNext = false; this.wallLock = 0.22; this.flung = 0.25; this.jump(JUMP * 1.05 * TIRED ** this.kicks); this.onEvent("wall", 1); this.onEvent("walljump", +!same); return true;
  }
  /** Under Core you leave a wall toward where you look, at the speed the jump gave: a look into the wall is mirrored off it, and one along it still takes you OFF_WALL out. */
  private aimOff(n: THREE.Vector3) {
    const { vel } = this, h = Math.hypot(vel.x, vel.z), lx = -Math.sin(this.yaw), lz = -Math.cos(this.yaw), d = lx * n.x + lz * n.z, tx = lx - d * n.x, tz = lz - d * n.z, t = Math.hypot(tx, tz);
    const out = Math.max(Math.abs(d), Math.sin(OFF_WALL)), k = t > 1e-6 ? Math.sqrt(1 - out * out) / t : 0;
    vel.x = (n.x * out + tx * k) * h; vel.z = (n.z * out + tz * k) * h;
  }
  /** Whether pressing that move's key right now does it, by the same checks the move makes, so the tutorial can light the key. It changes nothing. A jump pressed a moment early still counts, as the jump buffer lets it, less a frame, since the buffer has begun to run down by the time it's first checked.
   *  `hop` is a jump that keeps all your speed: off the floor or a slide at once, or in the air pressed late enough that the buffer carries it to the landing. */
  could(m: "slide" | "push" | "carve" | "double" | "kick" | "hop"): boolean {
    const mv = this.move, mob = this.mob, buffer = JUMP_BUFFER * this.agile - 1 / 60;
    if (m === "slide") return mv.at === "ground" && !this.flat && Math.max(this.pace, this.speed) > RUNUP * mob;
    if (m === "carve") return this.speed > WALK * mob;
    // the buffer runs down a step at a time from the press, and is checked as each step lands, so it reaches a landing up to a step short of all of it
    if (m === "hop") return ((mv.at === "ground" || mv.at === "slide") && !this.flat) || (mv.at === "air" && this.vel.y < 0 && this.landsWithin(JUMP_BUFFER * this.agile - 1 / 120));
    if (mv.at === "wall") return (m === "kick" && this.legs === "flow") || (m === "push" && this.core && !this.slideNext && !this.flat);
    if (mv.at !== "air") return false;
    if (m === "push") return !this.slideNext && !this.flat && (this.core || (!mv.dived && this.speed > RUNUP * mob));
    if (this.legs !== "flow" || mv.since + buffer <= 0.08) return false;
    if (m === "kick") { const w = this.wallFor(new THREE.Vector3(), buffer); return w === "soon" || (!!w && !(this.core && this.sameWall(w) && !this.affords(KICK_COST))); }
    return this.jumps > 0 && !this.floating && !(this.core && this.landsWithin(buffer));
  }

  private tryMantle(wish: THREE.Vector3, highest = 2.25): boolean {
    if (wish.lengthSq() === 0) return false;
    const { pos } = this, look = new THREE.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)); if (look.dot(wish) < 0.3) return false;
    let wall = null; for (const h of [0.5, 1.0, 1.5]) { wall = this.world.cast(new THREE.Vector3(pos.x, pos.y + h, pos.z), look, R + 0.5 + Math.max(0, this.speed - WALK) * 0.1); if (wall) break; }
    if (!wall || Math.abs(wall.normal.y) > 0.4) return false;
    const over = new THREE.Vector3(wall.point.x, pos.y + 2.35, wall.point.z).addScaledVector(look, 0.32);
    if (this.world.cast(new THREE.Vector3(pos.x, over.y, pos.z), look, Math.max(1.6, Math.hypot(over.x - pos.x, over.z - pos.z) + R), 0, true)) return this.climbOut(wall, look, highest);
    const top = this.world.cast(over, DOWN, 2.35);
    if (!top || top.normal.y < 0.75) return this.climbOut(wall, look, highest);
    const rise = top.point.y - pos.y; if (rise < 0.35 || rise > highest) return false;
    // no room to stand up there: go right through if you can, or stay tucked if you at least fit
    const head = this.world.cast(new THREE.Vector3(top.point.x, top.point.y + 0.05, top.point.z), up, STAND), low = !!head; if (head && (this.climbOut(wall, look, highest) || head.distance < LOW)) return this.move.at === "mantle";
    return this.vault(top.point, look, rise, THREE.MathUtils.clamp(this.speed, WALK, SLIDE), low);
  }

  /** Walls are hollow, and thick ones have room for you. Whatever got you in there, you're put back where you last stood. Somewhere open you walked into can look the same, but then there's nothing between here and there. */
  private dig(dt: number) {
    if ((this.look -= dt) > 0 || this.move.at === "mantle") return; this.look = LOOK; const { pos, sound, barA: p, barB: q } = this;
    const inside = this.world.buried(p.set(pos.x, pos.y + MIDDLE, pos.z)) && this.world.buried(p.setY(pos.y + this.height - R));
    if (!inside || !this.world.crossed(q.copy(this.came).setY(this.came.y + MIDDLE), p.setY(pos.y + MIDDLE))) { this.came.copy(pos); if (this.grounded) sound.copy(pos); return; }
    pos.copy(sound); this.came.copy(sound); this.vel.set(0, 0, 0); this.move = { at: "air", since: 0.3, dived: false };
  }
  /** The surface your middle or your head would go through between two places, given how tall you are at each. */
  private barred(a: THREE.Vector3, b: THREE.Vector3, tallA: number, tallB: number): THREE.Vector3 | null {
    const p = this.barA, q = this.barB; return this.world.crossed(p.set(a.x, a.y + MIDDLE, a.z), q.set(b.x, b.y + MIDDLE, b.z)) ?? this.world.crossed(p.setY(a.y + tallA - R), q.setY(b.y + tallB - R));
  }
  /** The first way up to `to` that goes through nothing, or null. Nothing would stop you once you'd set off. `crosses` says, as `barred` would ask the map, whether there's something between two points. */
  private wayUp(to: THREE.Vector3, dur: number, look: THREE.Vector3, low: boolean, crosses = (p: THREE.Vector3, q: THREE.Vector3) => !!this.world.crossed(p, q)): Climb | null {
    const a = new THREE.Vector3(), b = new THREE.Vector3(), p = new THREE.Vector3(), q = new THREE.Vector3();
    const barred = (tallA: number, tallB: number) => crosses(p.set(a.x, a.y + MIDDLE, a.z), q.set(b.x, b.y + MIDDLE, b.z)) || crosses(p.setY(a.y + tallA - R), q.setY(b.y + tallB - R));
    for (const [out, over] of WAYS) {
      const c: Climb = { from: this.pos.clone(), to, dur: dur + out * BACKING, ox: -look.x, oz: -look.z, out, over }, tall = (t: number) => (low ? Math.max(LOW, this.height - 9 * t * c.dur) : this.height); let ok = true; a.copy(this.pos);
      for (let i = 1; ok && i <= BITS; i++) { climb(c, i / BITS, b); ok = !barred(tall((i - 1) / BITS), tall(i / BITS)); a.copy(b); }
      if (ok) return c;
    } return null;
  }
  /** Up onto `top` and out along `look` at `speed`. It ends where you fit, with nothing in the way there, and never somewhere the map keeps everyone out of. */
  private vault(top: THREE.Vector3, look: THREE.Vector3, rise: number, speed: number, low: boolean): boolean {
    const to = top.clone(); to.y += 0.01; this.world.capsule(to, R, low ? LOW : this.height, this.spare);
    if (this.world.fenced(new THREE.Vector3(to.x, to.y + 1, to.z))) return false; const way = this.wayUp(to, 0.17 + rise * 0.09, look, low); if (!way) return false;
    this.move = { at: "mantle", since: 0, ...way, exit: look.clone().multiplyScalar(speed), low }; this.buffered = 0; this.onEvent("mantle", rise / 2); return true;
  }

  /** Reeled in against a wall with its top within reach of the hook: over the edge, still moving. `onTop` asks only whether the hook is up on that top, as when its lip keeps you from reaching it. */
  private hookTop(at: THREE.Vector3, onTop = false): boolean {
    const { pos } = this, look = new THREE.Vector3(at.x - pos.x, 0, at.z - pos.z); if (look.lengthSq() < 1e-4) return false; look.normalize();
    const wall = this.world.cast(new THREE.Vector3(pos.x, Math.min(at.y - 0.05, pos.y + this.height - 0.2), pos.z), look, HOOKED); if (!wall || Math.abs(wall.normal.y) > 0.4) return false;
    const over = new THREE.Vector3(wall.point.x, at.y + HOOK_TOP + 0.3, wall.point.z).addScaledVector(look, 0.4), top = this.world.cast(over, DOWN, at.y + HOOK_TOP + 0.3 - pos.y - 0.3);
    if (!top || top.normal.y < 0.75 || top.point.y - pos.y < 0.35 || top.point.y - at.y > HOOK_TOP || (onTop && top.point.y < at.y - 0.5) || this.world.cast(new THREE.Vector3(top.point.x, top.point.y + 0.05, top.point.z), up, STAND)) return false;
    return this.vault(top.point, look, top.point.y - pos.y, Math.max(SPRINT, Math.min(this.speed, SLIDE)), false);
  }

  /** There's wall overhead, so there's no getting on top. But a window with room for you crouched will do: over the sill and out the other side, from up to half a metre off its middle. */
  private climbOut(wall: RayHit, look: THREE.Vector3, highest: number): boolean {
    const { pos, spare: t } = this, d = wall.normal.clone().setY(0).normalize().negate(); if (look.dot(d) < 0.7) return false;
    const p = new THREE.Vector3(), face = (wall.point.x - pos.x) * d.x + (wall.point.z - pos.z) * d.z, at = (side: number, on: number, y: number) => p.set(pos.x - d.z * side + d.x * on, y, pos.z + d.x * side + d.z * on);
    // every ray below stays within half a metre either side, from you to just past the wall, and from your feet to the top of the search
    const box = new THREE.Box3(); for (const [side, on] of [[-0.5, 0], [0.5, 0], [-0.5, face + 0.9], [0.5, face + 0.9]] as const) box.expandByPoint(at(side, on, pos.y)); box.max.y = pos.y + highest + 0.5; box.expandByScalar(0.05);
    const { meets, first } = this.world.nearby(box), clear = (side: number, h: number) => !meets(at(side, 0, pos.y + h), d, face + 0.9);
    // and every way up, which can back off a metre first and go up to a metre over the top, standing tall; asked about only once there's a way to try
    let climbs: Nearby | undefined; const climbing = () => { const b = new THREE.Box3(); for (const [side, on] of [[-0.5, -1], [0.5, -1], [-0.5, face + 0.9], [0.5, face + 0.9]] as const) b.expandByPoint(at(side, on, pos.y)); b.max.y = pos.y + highest + 1 + this.height; return b.expandByScalar(0.05); };
    // a higher look often finds the same sill as a lower one, so what was already learned about a spot isn't asked again
    const fitted = new Map<string, boolean>(), failed = new Set<string>();
    const fits = (side: number, on: number, y: number) => { const key = `${side},${on},${y}`, was = fitted.get(key); if (was !== undefined) return was; at(side, on, y); const { x, z } = p; this.world.capsule(p, R, LOW, t); const ok = Math.hypot(p.x - x, p.z - z) < 0.02 && !t.ceil; fitted.set(key, ok); return ok; };
    // anything you'd fit through is wide and tall enough for one of these to find, so a plain wall costs little
    for (let h = 0.6; h < highest + 0.5; h += 0.4) if ([0, 0.5, -0.5].some((side) => clear(side, h))) for (const side of ASIDE) {
      if (!clear(side, h)) continue;
      const sill = first(at(side, face + 0.05, pos.y + h), DOWN, h), y = sill ? sill.point.y + 0.02 : 0; if (!sill || sill.normal.y < 0.75 || y - pos.y < 0.35 || y - pos.y > highest) continue;
      let deep = 0.05; while (deep < 0.8 && meets(at(side, face + deep, pos.y + h), DOWN, pos.y + h - y + 0.1)) deep += 0.05;
      // room for all of you from here to clear of the wall
      const spot = `${side},${y},${deep}`; if (deep >= 0.8 || failed.has(spot) || ![0, face, face + deep, face + deep + R + 0.05].every((on) => fits(side, on, y))) continue;
      const rise = y - pos.y, way = this.wayUp(at(side, face + deep, y).clone(), 0.19 + rise * 0.09, d, true, (a, b) => (climbs ??= this.world.nearby(climbing())).crosses(a, b)); if (!way) { failed.add(spot); continue; }
      this.move = { at: "mantle", since: 0, ...way, exit: d.multiplyScalar(THREE.MathUtils.clamp(this.speed, WALK, SLIDE)), low: true }; this.buffered = 0; this.onEvent("mantle", rise / 2); return true;
    } return false;
  }

  /** Straight up, keeping your speed. Gravity goes easy until you land, and a glider glides the way down by itself. */
  lift() { this.vel.y = LIFT; this.crouched = this.slideNext = this.flat = false; this.coyote = this.buffered = 0; this.jumps = 1; this.move = { at: "air", since: 0, dived: false, flung: true }; this.floating = this.glider; }
  /** Something heavy landed next to you. It takes you off your feet, or the floor would stop you at once. */
  knock(push: THREE.Vector3, up: number) { this.vel.add(push); if (!this.grounded) return; this.vel.y = up; this.move = { at: "air", since: 0.05, dived: false }; }
  hook(to: THREE.Vector3) { this.flat = false; this.move = { at: "hook", since: 0, to, len: 0 }; this.vel.y = Math.max(this.vel.y, 3); this.onEvent("hook", 1); }
  /** How much of the release boost you keep, at `x` of the way to LAUNCH: all of it. tools/grapple-sweep.ts tried tapering it by speed, and every taper only left more releases short of the roof: an overshoot you can steer back out of in the air, and a shortfall you can't. Swappable so the sweep can try others. */
  static kept = (_x: number) => 1;
  /** Whether the throw is held back to land on the floor you're looking at. Swappable so tools/grapple-sweep.ts can compare. */
  static aiming = true;
  /** Whether you float off this release (see FLOAT). Not when even no throw would float you past the floor you're looking at: then you drop on it at full weight. */
  private floats = true;
  /** The share `k` of the throw that brings your arc down on the floor or roof you're looking at, not past it. All of it with no floor in view, so a throw at the sky is whole; and it only ever holds back the throw, never what you already had. */
  private aimed(k: number): number {
    this.floats = true; if (!Player.aiming) return k;
    const eye = this.eyePos(), look = this.dir(), hit = this.world.cast(eye, look, 150); if (!hit) return k; const spot = hit.point.clone();
    // looking at a wall from below its top, you mean the top: two metres in from the edge, if it's in reach
    if (hit.normal.y < 0.6) { if (Math.abs(hit.normal.y) > 0.4) return k; const flat = new THREE.Vector3(look.x, 0, look.z).normalize(), over = hit.point.clone().addScaledVector(flat, 2); over.y += HOOK_TOP + 1; const top = this.world.cast(over, DOWN, HOOK_TOP + 1.2); if (!top || top.normal.y < 0.6 || top.point.y < hit.point.y + 0.3) return k; spot.copy(top.point); }
    const dx = spot.x - this.pos.x, dz = spot.z - this.pos.z, far = Math.hypot(dx, dz), v = new THREE.Vector3();
    // how far past the spot an arc with `j` of the throw comes down, floating as a throw does; one that never comes down to it falls short
    let g = G * this.gravity * FLOAT; const past = (j: number) => { v.copy(this.vel); v.y = Math.max(v.y, 0) + POP + LOFT * j; v.addScaledVector(look, FLING * j); if (v.length() > LAUNCH) v.setLength(LAUNCH); const disc = v.y * v.y + 2 * g * (this.pos.y - spot.y); return disc < 0 ? -1 : ((v.x * dx + v.z * dz) / (far || 1)) * ((v.y + Math.sqrt(disc)) / g) - far; };
    if (past(k) <= 0) return k; if (past(0) >= 0) { this.floats = false; g = G * this.gravity; return past(0) >= 0 ? 0 : this.trim(past, k); }
    return this.trim(past, k);
  }
  /** The most of `k` whose arc comes down short of the spot or on it. */
  private trim(past: (j: number) => number, k: number) {
    let lo = 0, hi = k; for (let n = 0; n < 12; n++) { const mid = (lo + hi) / 2; if (past(mid) > 0) hi = mid; else lo = mid; } return lo;
  }
  releaseHook(boost: boolean) { if (this.move.at !== "hook") return; this.jumps = 1; const share = boost ? Math.min(1, SLING * Math.max(0, this.move.len - 2.1) / FLING) : 0; if (boost && this.hookTop(this.move.to)) { this.onEvent("unhook", 0); return; } if (boost) { const k = this.aimed(share * Player.kept(Math.min(1, this.vel.length() / LAUNCH))); this.vel.y = Math.max(this.vel.y, 0) + POP + LOFT * k; this.vel.addScaledVector(this.dir(), FLING * k); if (this.vel.length() > LAUNCH) this.vel.setLength(LAUNCH); } this.buffered = 0; this.move = { at: "air", since: 0.2, dived: false, flung: this.floats }; this.floats = true; this.onEvent("unhook", share); }

  /** Finds where you'd stand if you went where you're looking, or null when there's no room. The top of a wall means on top of it, the rest of a wall means its foot, and open air means whatever is below. The path is the drop from where you're looking to there. */
  point(range: number): Route | null {
    const eye = this.eyePos(), look = this.dir(), down = new THREE.Vector3(0, -1, 0), t = newContact(), hit = this.world.cast(eye, look, range, 0, true), far = hit ? hit.distance - 0.05 : range;
    // the first thing below, unless the edge of the map comes first
    const floor = (from: THREE.Vector3, deep: number) => { const any = this.world.cast(from, down, deep, 0, true), real = this.world.cast(from, down, deep); return real && any && real.distance - any.distance < 0.02 && real.normal.y > 0.7 ? real.point : null; };
    // rough stone is a thin skin, so being nudged off a wall mustn't come out on its far side
    const aside = (p: THREE.Vector3, q: THREE.Vector3) => { const go = q.clone().sub(p).setY(0), far = go.length(); if (far < 0.001) return true; go.divideScalar(far); return [0.35, 0.9, 1.5].every((y) => !this.world.cast(p.clone().setY(p.y + y), go, far, 0, true)); };
    const fits = (p: THREE.Vector3 | null) => { if (!p || this.world.cast(p.clone().setY(p.y + 0.002), up, STAND, 0, true)) return null; const q = p.clone().setY(p.y + 0.03); this.world.capsule(q, R, STAND, t); if (t.ceil || Math.hypot(q.x - p.x, q.z - p.z) > R + 0.1 || Math.abs(q.y - p.y) > 0.35) return null; const at = q.clone(); this.world.capsule(q, R, STAND, t); return !t.wall && !t.ceil && q.distanceTo(at) < 0.03 && aside(p, at) ? at : null; };
    if (hit && hit.normal.y > 0.7) { const to = fits(floor(hit.point.clone().setY(hit.point.y + 0.3), 0.6)); if (to) return { to, path: [] }; }
    if (hit && Math.abs(hit.normal.y) < 0.4) {
      const off = hit.point.clone().addScaledVector(hit.normal, 0.1), over = off.clone().setY(off.y + LEDGE), into = hit.normal.clone().setY(0).normalize().negate();
      if (!this.world.cast(off, up, LEDGE, 0, true) && !this.world.cast(over, into, R + 0.7, 0, true)) { const to = fits(floor(over.addScaledVector(into, R + 0.25), LEDGE + 0.1)); if (to) return { to, path: [] }; }
    }
    for (let d = far; d > 1.2; d -= 0.4) { const at = eye.clone().addScaledVector(look, d), to = fits(floor(at, range)); if (!to) continue; const path: THREE.Vector3[] = []; for (let y = at.y; y > to.y + 1.5; y -= 0.5) path.push(new THREE.Vector3(to.x, y, to.z)); return { to, path }; }
    return null;
  }
  /** Gives at the knees, as though you'd dropped into place. Only the picture feels it. */
  buckle(push: number) { this.dipV += push; }
  /** Leaves here and arrives there still doing what you were doing: a slide comes out a slide, a hop comes down as one, and your speed goes the way you went. Returns the spot left behind. */
  stepTo(to: THREE.Vector3): THREE.Vector3 {
    const from = this.pos.clone(), s = this.speed, way = new THREE.Vector3(to.x - from.x, 0, to.z - from.z), m = this.move;
    if (way.lengthSq() > 0.25 && s > 0.01) { way.normalize(); this.vel.x = way.x * s; this.vel.z = way.z * s; }
    this.pos.copy(to); this.vel.y = 0;
    // A slide starts over at its usual rub, so it never gets the easy first moment of a fresh one for nothing. Off a wall, a rope or a ledge you come out falling.
    if (m.at === "slide") this.move = { at: "slide", since: 0.2 };
    else if (m.at !== "ground" && m.at !== "air") this.move = { at: "air", since: 0.3, dived: false };
    this.onEvent("blink", 1); return from;
  }
  private present(dt: number, side: number, aiming: number) {
    const k = (r: number) => 1 - Math.exp(-r * dt);
    const slide = this.sliding || (this.move.at === "air" && this.move.dived && this.height < STAND - 0.2);
    this.eye += ((this.height - 0.16) - this.eye) * k(16);
    const wallRoll = this.move.at === "wall" ? this.move.side * 0.19 : 0;
    this.roll += ((slide ? 0.05 : 0) + wallRoll - side * 0.012 * (1 - aiming) - this.roll) * k(9);
    this.dipV += (-this.dip * 190 - this.dipV * 19) * dt; this.dip += this.dipV * dt;
    this.bobAmp += ((this.move.at === "ground" ? Math.min(1, this.speed / 8) : 0) - this.bobAmp) * k(9);
  }
}
