import * as THREE from "three";
import type { Collision } from "../engine/world";
import type { Bot } from "./bots";
import type { Cue } from "./manner";
import type { Legs, Trick } from "./config";
import { leaps, linksOf, perform, type Leaps, type Link, type Way } from "./links";
import type { MapDef } from "../world/kit";
import type { Nav } from "./nav";
import { FLICK, Pad, facing, turned } from "./pad";
import { BODY_RADIUS, JUMP_BUFFER, Player, WALK, type MoveEvent } from "./player";
import { AIR_CAP } from "./core";
import { STILL } from "./recoil";
import type { MOVES } from "./tape";

/** What a body is doing, by the names a recording uses. */
export type MoveName = (typeof MOVES)[number];
/** Leaves cover in a slide, in a jump, or in a jump that comes straight back down behind it. */
export type Exit = "slide" | "hop" | "pop";
/** What a bot's head wants of its legs this tick. They decide how. */
export interface Order {
  mood: "travel" | "bolt" | "flee" | "duel" | "peek" | "hide" | "idle";
  /** the way to go, flat and one long, or nothing */ want: THREE.Vector3; /** flat out, gun down. Otherwise it walks with the gun up */ run: boolean; low: boolean;
  /** where it's going */ way?: { path: Way[]; i: number }; /** there's cover at the end of it */ home?: boolean;
  /** where it leans out to, and how it means to get there. Taken once it's used */ peek?: { at: THREE.Vector3; how?: Exit; until: number }; /** its cover */ cover?: THREE.Vector3;
  /** where the trouble is */ gaze: THREE.Vector3 | null;
}

/** Slides need this much of a run-up, a hair over what the legs ask for. */
const RUNUP = WALK * 1.22;
/** The share of a full bar each move takes, from player.ts, with a little left over. */
const SLIDE = 0.27, PUSH = 0.13, DOUBLE = 0.26;
/** Enough left to land the next jump of a chain in a slide that gains. */
const AGAIN = 0.3;
/** Cosine of the angle between where it's flying and where it's going that's close enough not to carve. */
const CARVED = Math.cos(0.15);
/** Seconds before touching down that it lets go of a carve and points its keys where it's going, or the ground would take the speed straight back off it. */
const LANDING = 0.08;
/** the fight from which a bot sways through every peek it shoots from: Sharp and up. Below it, fewer and fewer peeks, so most of a casual lobby holds still while it shoots */
export const SWAYS = 0.6;
/** Seconds the grid is all a bot trusts after a jump goes wrong, and seconds before anyone tries that jump again. */
const SHAKEN = 4, BAN = 40;
/** Seconds held off the floor it knows, or wedged in the air, before it gives up and starts again somewhere else, as you would. */
const STRANDED = 4;
const flat = (a: THREE.Vector3, b: THREE.Vector3) => Math.hypot(a.x - b.x, a.z - b.z), smooth = (rate: number, dt: number) => 1 - Math.exp(-rate * dt);

/** What the legs on one map know between them. */
export class Ground {
  readonly leaps: Leaps; legs: Legs = "classic"; /** how hard it pulls down, as a share of normal */ gravity = 1; now = 0; readonly banned = new Map<Link, number>();
  /** how often each thing happened, for `tools/legs.ts` */ readonly tally: Record<string, number> = {};
  /** @param floor below this somebody has fallen out of the world */
  constructor(readonly world: Collision, readonly nav: Nav, map: Pick<MapDef, "links">, readonly floor: number) { this.leaps = leaps(nav, linksOf(map, nav)); }
  /** places somebody has been caught on twice running, and until when everyone goes round them */ readonly bad: { x: number; y: number; z: number; until: number }[] = [];
  /** `toll` with those in it. */
  round(from: THREE.Vector3, toll?: (x: number, z: number) => number) {
    const bad = this.bad.filter((b) => b.until > this.now && Math.abs(b.y - from.y) < 2.5 && Math.hypot(b.x - from.x, b.z - from.z) < 25); return bad.length ? (x: number, z: number) => (toll ? toll(x, z) : 1) * (bad.some((b) => Math.hypot(b.x - x, b.z - z) < 0.6) ? 25 : 1) : toll;
  }
  count(what: string) { this.tally[what] = (this.tally[what] ?? 0) + 1; }
}

/** One bot's legs: yours, with a keyboard it presses itself. Every speed, height and breath in here comes out of `Player`, so it can't do anything you couldn't with the same gun. */
export class Feet {
  readonly body: Player; private pad = new Pad(); private act: Generator<void, unknown> | null = null; trick: Trick | null = null;
  /** it has its head down and runs that way, so the gun is down and the eyes are ahead */ heading: number | null = null;
  /** its way didn't work out, so it needs another */ lost = false; /** it fell out of the world or can't get back to a floor, so it needs to start again */ stranded = false; private o!: Order; /** when it last pressed jump */ private jumped = -9; private dt = 0; private t = 0; private next = 0; private beat = 0; private mood: Order["mood"] = "idle"; private at: unknown = null; private spent: unknown = null; private fled: unknown = null; private raced = -9; private caught = 0; private hopped = -9; private jam = 0; private high = 0; private went = -9; private crawl = -9; /** the last it stood on */ private edge = new THREE.Vector3(); /** the jump it is in the middle of */ private over: Link | null = null; private strict = -9; private mark = new THREE.Vector3(); /** the bit of floor it backs off to when it has caught on something */ private nook: { at: THREE.Vector3; until: number } | null = null; private side = 1; private turn = 0; /** the peek it decided about, and whether it sways through that one */ private swayFor: unknown = null; private sways = false; private coast = 0; private off = 0; private shaken = -9; private safe = new THREE.Vector3(); private glanced = false; private home: THREE.Vector3 | null = null;
  /** what this one likes doing, so no two get about the same */ private taste: { chain: number; slide: number; hop: number; climb: number };
  constructor(private b: Bot, private g: Ground, private tell: (kind: Cue, at: THREE.Vector3) => void) {
    this.body = new Player(g.world); this.body.onEvent = (e, power) => this.heard(e, power); this.taste = this.born();
    // it has no power to use, and yours fills faster without one
    this.body.fresh = 2;
  }
  private born() { let s = (this.b.id * 7919 + this.b.life * 104729) >>> 0; const r = () => { s = (Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x297a2d39) >>> 0; return (s % 1000) / 1000; }; r(); return { chain: 0.35 + r() * 0.6, slide: 0.45 + r() * 0.5, hop: 0.12 + r() * 0.3, climb: 0.7 + r() * 0.7 }; }
  /** Stands it here with fresh legs. */
  place(at: THREE.Vector3, yaw: number) { this.body.place(at, yaw, 0); this.body.stamina = 1; this.act = this.trick = this.heading = this.home = this.nook = this.over = null; this.taste = this.born(); this.off = this.jam = 0; this.shaken = -9; this.stranded = false; this.safe.copy(at); }
  get name(): MoveName { return this.body.move.at; }
  get airborne() { return this.body.airborne; }
  /** How much wider it shoots than somebody strafing at a duel's pace. The same sums your own gun does: speed opens it up and being in the air opens it more. */
  get wobble() { return Math.max(1, (this.body.airborne || this.body.move.at === "mantle" ? 1.7 : STILL + this.body.speed * 0.07) / (STILL + 3.9 * 0.07)); }
  /** A way there that may jump, climb and drop. */
  path(to: THREE.Vector3, toll?: (x: number, z: number) => number) {
    // one that just missed walks if there's any way to
    const { nav, leaps, banned, now, legs } = this.g, shy = now < this.shaken, { pos } = this.body, under = this.body.grounded ? null : this.g.world.cast(new THREE.Vector3(pos.x, pos.y + 0.3, pos.z), new THREE.Vector3(0, -1, 0), 9); return nav.path(under?.point ?? pos, to, this.g.round(pos, toll), this.knows("link") ? leaps : undefined, ({ cost, link }) => (shy || (banned.get(link) ?? 0) > now || (link.kind === "double" && (legs !== "flow" || this.body.stamina < DOUBLE)) ? 1e4 : cost * this.taste.climb));
  }
  /** Something heavy landed next to it. */
  knock(push: THREE.Vector3, up: number) { this.act = this.trick = this.over = null; this.body.knock(push, up); }
  /** How to leave cover for `at`, or nothing for on foot. */
  exit(at: THREE.Vector3, keen: boolean, odds: number): Exit | undefined {
    const { pos, stamina } = this.body; if (this.sheer(at.x - pos.x, at.z - pos.z, flat(at, pos) + 3)) return; const L = flat(at, pos), r = Math.random(); if (Math.random() >= odds || L < 0.5) return; const d = new THREE.Vector3().subVectors(at, pos).setY(0).normalize(), on = at.clone().addScaledVector(d, 1.5);
    if (r < (keen ? 0.62 : 0.4) && stamina > SLIDE && this.knows("across") && this.g.nav.open(at, on)) return "slide";
    if (this.g.world.cast(pos.clone().setY(pos.y + 1), UP, 2.3)) return; return r > (keen ? 0.8 : 0.62) && this.knows("pop") ? "pop" : this.knows("hop") ? "hop" : undefined;
  }

  /** One frame. */
  step(dt: number, o: Order) {
    const { b, body, pad, g } = this; this.o = o; this.dt = dt; this.t += dt; pad.clear(); this.heading = null; body.legs = g.legs; body.gravity = g.gravity;
    if (o.mood !== this.mood) { this.mood = o.mood; this.next = Math.min(this.next, this.t + 0.1); this.beat = this.t + 0.15 + Math.random() * 0.4; }
    for (let k = 0; k < 2; k++) { if (!this.act && !(this.act = this.pick())) { this.plain(); break; } if (!this.act.next().done) break; this.act = this.trick = null; pad.clear(); }
    this.brake(); if (pad.down.has("sprint")) this.raced = this.t;
    if (pad.tapped("jump")) this.jumped = this.t; this.aimKick();
    const was = body.pos.clone(); body.yaw = b.yaw; body.update(dt, pad.input, b.ads, b.gun.move);
    if (body.grounded) this.edge.copy(body.pos); this.mind(dt); b.pos.copy(body.pos); if (body.move.at === "mantle") b.vel.subVectors(body.pos, was).divideScalar(dt || 1); else b.vel.copy(body.vel);
    b.air += (+(body.airborne || body.move.at === "mantle") - b.air) * smooth(14, dt); b.crouch = THREE.MathUtils.clamp((1.78 - body.bodyHeight) / 0.78, 0, 1);
  }
  /** A kick off a wall leaves toward where you look, so with a jump pressed that's about to kick, it looks the way it means to go: where its trick is headed, else the next stop on its way, else where it was sent, else on as it's going. */
  private aimKick() {
    const { b, body, o } = this; if (body.legs !== "flow" || this.t - this.jumped > JUMP_BUFFER * body.agile || !(body.airborne || body.move.at === "wall") || !body.could("kick")) return;
    const next = o.way?.path[o.way.i], [x, z] = next ? [next.x - body.pos.x, next.z - body.pos.z] : o.want.lengthSq() > 0 ? [o.want.x, o.want.z] : [body.vel.x, body.vel.z];
    const yaw = this.heading ?? (Math.hypot(x, z) > 0.1 ? facing(x, z) : null); if (yaw !== null) b.yaw = yaw;
  }
  /** Keeps it on the map. Somewhere without a floor it knows, it heads for the nearest that has one. Out of the world, or held where its keys can't get it out, it starts again. */
  private mind(dt: number) {
    const { body, g } = this, { pos } = body; if (pos.y < g.floor) { g.count("fell"); /* the edge it went over will be there next time too */ if (!this.over && !g.bad.some((b) => b.until === Infinity && this.edge.distanceTo(PROBE.set(b.x, b.y, b.z)) < 0.5)) g.bad.push({ x: this.edge.x, y: this.edge.y, z: this.edge.z, until: Infinity }); this.strand(); return; }
    // falling and not getting any lower: it's jammed between two slopes
    if (!body.grounded) { this.jam = body.vel.y < -5 && Math.abs(this.high - pos.y) < 0.01 ? this.jam + dt : 0; this.high = pos.y; /* one that hops all the way back is hardly ever on the floor, so the time it has runs in the air too */ if (this.home) this.off += dt; if (this.jam > STRANDED || this.off > STRANDED) { g.count("stranded"); this.strand(); } return; } const n = g.nav.nearest(pos, 1, g.leaps.open), near = n >= 0 && Math.hypot(g.nav.x[n]! - pos.x, g.nav.z[n]! - pos.z) < 1.15 && Math.abs(g.nav.y[n]! - pos.y) < 0.7;
    if (near) { this.off = 0; this.home = null; this.safe.set(g.nav.x[n]!, g.nav.y[n]!, g.nav.z[n]!); return; }
    if (this.act) return; this.off += dt; if (this.off > 0.4 && !this.home) { const m = this.way(); this.home = m < 0 ? this.safe.clone() : new THREE.Vector3(g.nav.x[m]!, g.nav.y[m]!, g.nav.z[m]!); g.count("strayed"); }
    if (this.off > STRANDED) { g.count("stranded"); this.strand(); }
  }
  /** The nearest floor it knows that it can walk straight out over, knees to head, since the nearest of all can be on the far side of a wall it climbed. It can't be any higher than a step, and it has to have room for a body all the way down onto it, since the nearest of all can be right over its head or right under whatever it's standing on. */
  private way() {
    const { nav, world, leaps } = this.g, { pos } = this.body, a = new THREE.Vector3(), b = new THREE.Vector3(), drop = new THREE.Box3();
    const over = (i: number) => [0.3, 0.9, 1.4].every((h) => world.clear(a.set(pos.x, pos.y + h, pos.z), b.set(nav.x[i]!, pos.y + h, nav.z[i]!)));
    const down = (i: number) => { const x = nav.x[i]!, y = nav.y[i]!, z = nav.z[i]!; return y < pos.y + 0.45 && world.empty(drop.set(a.set(x - BODY_RADIUS, y + 0.45, z - BODY_RADIUS), b.set(x + BODY_RADIUS, Math.max(pos.y, y + 0.45) + 0.3, z + BODY_RADIUS))); };
    return nav.nearest(pos, 8, leaps.open, 2.5, (i) => over(i) && down(i));
  }
  /** A drop there with nothing at the bottom it could walk on. The side of a canyon is rock all the way down and still no place to land. */
  private void(x: number, z: number) {
    const { y } = this.body.pos, { nav, world, floor, leaps } = this.g, far = y + 0.5 - floor; let deep: THREE.Vector3 | null = null;
    // a ray on its own can slip through a crack between two pieces of floor. Short rays first, since floor close below is what nearly every look finds and a ray down to the bottom of the world costs far more
    for (const [dx, dz] of NEARBY) if (world.cast(PROBE.set(x + dx, y + 0.5, z + dz), DOWN, Math.min(far, 2))) return false;
    for (let i = NEARBY.length - 1; i >= 0 && !deep && far > 2; i--) deep = world.cast(PROBE.set(x + NEARBY[i]![0], y + 0.5, z + NEARBY[i]![1]), DOWN, far)?.point ?? null;
    if (!deep) return true; const n = nav.nearest(deep, 2, leaps.open); return n < 0 || Math.abs(nav.y[n]! - deep.y) > 1.5;
  }
  /** Going on that way for `far` metres would take it over a drop it can't come back from. */
  private sheer(x: number, z: number, far: number) { const { pos } = this.body, L = Math.hypot(x, z); if (L < 0.01) return false; for (let d = 1; d <= far; d++) if (this.void(pos.x + (x / L) * d, pos.z + (z / L) * d)) return true; return false; }
  /** Too fast for the edge in front of it, so it gets up and turns back to the floor it knows. A jump on its way is meant to go over. */
  private brake() {
    const { body, pad } = this, { pos, vel, speed } = body; if (!body.grounded || this.trick === "link" || speed < 1) return;
    // every other frame is soon enough, since it looks further ahead than a frame takes it, and a look down costs more than the rest of its thinking
    if ((this.glanced = !this.glanced)) return; const on = 0.3 + speed * 0.14; if (!this.void(pos.x + (vel.x / speed) * on, pos.z + (vel.z / speed) * on)) return;
    this.g.count("braked"); this.strict = this.t + 2.5; this.act = this.trick = this.heading = null; pad.clear(); if (body.move.at === "slide") pad.tap("sprint"); const x = this.safe.x - pos.x, z = this.safe.z - pos.z; if (Math.hypot(x, z) > 0.2 && x * vel.x + z * vel.z <= 0) this.walk(x, z); else this.walk(-vel.x, -vel.z);
  }
  /** It is done for here, and starts again somewhere else. Whatever jump it was in the middle of is never tried again. */
  private strand() { const l = this.over; this.over = null; if (l) this.g.banned.set(l, Infinity); this.act = this.trick = this.home = null; this.stranded = true; }
  private heard(e: MoveEvent, power: number) {
    const kind = e === "slide" ? (power > 0.4 ? "slide" : null) : e === "tuck" || e === "dive" || e === "double" ? "dive" : e === "jump" || e === "mantle" ? e : e === "land" ? (power > 0.2 ? "land" : null) : e === "wall" ? "land" : null; if (kind) this.tell(kind, this.body.pos);
  }

  // what the keys do
  private walk(x: number, z: number) { if (this.body.prone) this.pad.tap("sprint"); this.pad.steer(x, z, this.b.yaw); }
  /** Head down that way. The gun comes up again when this stops being called. */
  private run(x: number, z: number, look = facing(x, z)) { this.heading = look; if (this.body.ducked) this.pad.tap("sprint"); this.pad.steer(x, z, this.b.yaw); this.pad.hold("sprint"); }
  /** On along its way, ticking off the corners as it passes them. With the gun `up` it goes there without looking where. */
  private along(up = false) {
    const { o, body } = this, { pos, speed } = body, w = o.way; if (!w) { if (o.want.lengthSq()) this[up ? "walk" : "run"](o.want.x, o.want.z); return; }
    for (let p = w.path[w.i]; p; p = w.path[++w.i]) {
      const L = flat(p, pos), was = w.path[w.i - 1], past = was && L < 1.6 && (p.x - pos.x) * (p.x - was.x) + (p.z - pos.z) * (p.z - was.z) < 0;
      // it came down off whatever its way went along the top of, or is up on it
      if (body.grounded && (p.y - pos.y > 1 ? L < (p.y - pos.y) * 1.3 : pos.y - p.y > 1 && L < 0.4)) { this.lost = true; return; }
      // it only cuts a corner it can see round
      if (p.via || Math.abs(p.y - pos.y) > 1.6 || !(L < (this.t < this.strict ? 0.16 : 0.3) || (this.t > this.strict && (L < THREE.MathUtils.clamp(speed * 0.07, 0.35, 0.9) || past) && (!w.path[w.i + 1] || this.g.nav.open(pos, w.path[w.i + 1]!))))) {
        if (flat(pos, this.mark) > 0.35 || this.t - this.went > 0.1) { this.mark.copy(pos); this.caught = 0; } this.caught += this.dt; this.went = this.t;
        // something at head height is for going under
        if (this.caught > 0.15 && this.t > this.crawl && body.grounded && this.beam(p.x - pos.x, p.z - pos.z)) { this.crawl = this.t + 1.1; this.mark.copy(pos); this.caught = 0; } if (this.t < this.crawl) { this.duck(p.x - pos.x, p.z - pos.z); if (this.caught > 0.6) this.snag(); return; }
        // something knee high in the way is for hopping over, and so is anything it's come to a stop against
        if (body.grounded && body.move.at === "ground" && this.t > this.hopped && (this.caught > 0.22 || (o.run && this.kerb(p.x - pos.x, p.z - pos.z)))) { this.hopped = this.t + 0.4; this.pad.tap("jump"); } if (this.t < this.hopped - 0.2) this.pad.hold("jump");
        if (this.caught > 0.6) { this.snag(); return; }
        // flying fast past a corner, a key pointing back would only brake it in the air, so it lets it fly and turns on the ground
        if (body.airborne && speed > RUNUP && (p.x - pos.x) * body.vel.x + (p.z - pos.z) * body.vel.z < 0) return;
        if (!up && (o.run || this.trick)) this.run(p.x - pos.x, p.z - pos.z); else this.walk(p.x - pos.x, p.z - pos.z); return; }
    }
  }
  /** Cutting a corner has left it wedged. It steps back onto open floor and takes the next few corners properly. Caught twice, it backs off further. */
  private snag() {
    const { g, body } = this, { pos } = body, again = this.t < this.strict, yaw = this.heading ?? this.b.yaw; this.g.count("caught"); this.caught = 0; if (again) g.bad.push({ x: pos.x - Math.sin(yaw) * 0.6, y: pos.y, z: pos.z - Math.cos(yaw) * 0.6, until: g.now + 90 }); const from = again ? pos.clone().addScaledVector(new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw)), 1) : pos;
    const n = g.nav.nearest(from, 2, g.leaps.open); this.strict = this.t + 2.5; if (n < 0 || Math.abs(g.nav.y[n]! - pos.y) > 1.4) { this.lost = true; return; } this.nook = { at: new THREE.Vector3(g.nav.x[n]!, g.nav.y[n]!, g.nav.z[n]!), until: this.t + 0.7 };
  }
  /** Metres until it has to turn, how sharply, how far it goes on after that, and how far there is altogether. */
  private ahead() {
    const w = this.o.way, out = { straight: 0, bend: 0, after: 0, total: 0, corner: null as Way | null }; if (!w) return out; let from = this.body.pos, dx = 0, dz = 0;
    for (let i = w.i; i < w.path.length; i++) {
      const p = w.path[i]!, L = flat(p, from); if (L < 0.05 && !p.via) continue; const x = (p.x - from.x) / (L || 1), z = (p.z - from.z) / (L || 1);
      if (!out.corner && out.total > 0 && x * dx + z * dz < 0.9) { out.corner = w.path[i - 1]!; out.bend = Math.acos(THREE.MathUtils.clamp(x * dx + z * dz, -1, 1)); } if (out.total === 0) { dx = x; dz = z; }
      if (out.corner) out.after += L; else out.straight += L; out.total += L; if (p.via) { out.corner ??= p; break; } if (out.total > 40) break; from = p;
    } return out;
  }
  private room(x: number, z: number, far: number) { const { pos } = this.body; return this.g.nav.open(pos, new THREE.Vector3(pos.x + x * far, pos.y, pos.z + z * far)); }
  /** Something ahead that's too high to step on and low enough to hop. */
  private kerb(x: number, z: number) {
    const { pos, speed } = this.body, L = Math.hypot(x, z) || 1, d = new THREE.Vector3(x / L, 0, z / L), at = (h: number) => this.g.world.cast(new THREE.Vector3(pos.x, pos.y + h, pos.z), d, Math.min(L, 0.36 + speed * 0.09), 0, true); const low = at(0.24); return !!low && low.normal.y < 0.3 && !at(1.1);
  }
  /** Something ahead that's only in the way of its head. */
  private beam(x: number, z: number) { const { pos } = this.body, L = Math.hypot(x, z) || 1, d = new THREE.Vector3(x / L, 0, z / L), at = (h: number) => this.g.world.cast(new THREE.Vector3(pos.x, pos.y + h, pos.z), d, 0.8, 0, true); return !!(at(1.3) ?? at(1.5) ?? at(1.7)) && !at(0.5) && !at(0.9); }
  /** Crouch is slide at a run, so one that never learnt to slide only ducks once it's slow enough. */
  private duck(x: number, z: number) { if (!this.body.ducked && this.body.move.at === "ground" && (this.knows("slide") || (!this.quick() && this.t - this.raced > 0.3))) this.pad.tap("slide"); this.walk(x, z); }
  private quick() { return this.body.speed > RUNUP * this.b.gun.move; }

  /** Nothing clever: goes where it's told, or stands. */
  private plain() {
    const { o, pad, body, b } = this, { want } = o;
    if (this.home) { const { pos } = body; this.run(this.home.x - pos.x, this.home.z - pos.z); if (this.off % 0.7 < this.dt) pad.tap("jump"); return; }
    if (this.nook) { const { at, until } = this.nook, { pos } = body; if (flat(at, pos) > 0.12 && this.t < until) { this.walk(at.x - pos.x, at.z - pos.z); return; } this.nook = null; this.lost = true; }
    // a moment to think of somewhere else to go isn't worth stopping for
    if (b.brain.do !== "think") this.coast = 0; else if ((this.coast += this.dt) < 0.2 && this.t - this.raced < 0.25 && body.speed > 4) { const s = body.speed, x = body.vel.x / s, z = body.vel.z / s; if (this.room(x, z, 1.5)) { this.run(x, z); return; } }
    if (body.move.at === "slide" && !o.run) { pad.tap(o.low ? "slide" : "sprint"); return; }
    if (o.way && want.lengthSq()) this.along(); else if (want.lengthSq()) { if (o.run) this.run(want.x, want.z); else if (body.airborne || o.mood === "peek" || o.mood === "hide" || this.room(want.x, want.z, 0.8)) this.walk(want.x, want.z); }
    else if (o.mood === "peek" && o.peek && o.gaze && !o.low && b.seen && b.drill.charge === 0 && this.knows("strafe") && this.sway(o.peek)) this.jiggle(o.peek.at, o.gaze);
    if (!o.run && body.move.at === "ground" && o.low !== body.ducked && body.speed < 5.4 && this.t - this.raced > 0.3) pad.tap("slide");
  }

  /** Whether it sways through this peek, decided once when it steps out: anybody with `SWAYS` fight or more always does, a calm one hardly ever. */
  private sway(peek: object) { if (this.swayFor !== peek) { this.swayFor = peek; this.sways = Math.random() < (this.b.skill.fight / SWAYS) ** 3; } return this.sways; }
  /** Side to side on its spot while it shoots. Someone steadying a scope stands still for it, and so does anyone with nobody to shoot at. */
  private jiggle(at: THREE.Vector3, gaze: THREE.Vector3) {
    const { pos } = this.body; let [x, z] = this.toward(gaze); [x, z] = [-z * this.side, x * this.side];
    if (this.t > this.turn || ((pos.x - at.x) * x + (pos.z - at.z) * z > 0.7) || !this.room(x, z, 0.7)) { if (this.t < this.turn - 0.6) return; this.side = -this.side; this.turn = this.t + 0.22 + Math.random() * 0.4; return; } this.walk(x, z);
  }

  /** What to do next, if anything's worth doing. */
  private pick(): Generator<void, unknown> | null {
    const { o, body, t, taste } = this, begun = this.at !== this.b.brain; this.at = this.b.brain; if (!body.grounded || this.home || this.nook) return null; const { stamina } = body, w = o.way, r = Math.random();
    if (o.mood === "flee") return begun || this.spent !== this.b.flee ? ((this.spent = this.b.flee), this.room(o.want.x, o.want.z, 4) && r < 0.8 ? this.start("slide", this.away(o.want.x, o.want.z)) : null) : null;
    if (o.mood === "peek" && o.peek?.how) { const { how, at } = o.peek; o.peek.how = undefined; return how === "slide" ? this.start("across", this.across(at)) : how === "pop" ? this.start("pop", this.pop(at)) : this.start("hop", this.hop(at.x - body.pos.x, at.z - body.pos.z)); }
    if (o.mood === "hide") { if (!begun || !o.cover || !o.gaze) return null; const L = flat(o.cover, body.pos); return L > 1.3 && stamina > SLIDE && r < 0.6 ? this.start("across", this.across(o.cover, o.low)) : null; }
    if (o.mood === "duel") return this.dodge();
    if (!w) return null;
    // a jump or a climb on its way is the only way on, so it goes at a walk too
    const p = w.path[w.i]; if (p?.via && flat(p, body.pos) < 0.5 && Math.abs(p.y - body.pos.y) < 0.6) return this.start("link", this.link(p.via));
    if (!o.run) return null;
    if (!this.quick()) return null; const a = this.ahead();
    // slides into the cover it's running for
    if (o.home && this.spent !== w && a.total > 3 && a.total < 7 && a.straight > a.total * 0.75 && stamina > SLIDE) { this.spent = w; return r < (o.mood === "bolt" ? 0.95 : taste.slide) ? this.start("slide", this.slide(true)) : null; }
    // and round a corner, before anyone holding it is ready
    if (a.corner && !a.corner.via && a.bend > 0.6 && a.straight > 1.3 && a.straight < 3.2 && a.after > 3 && this.spent !== a.corner && stamina > SLIDE) { this.spent = a.corner; return r < taste.slide * 0.8 ? this.start("round", this.slide()) : null; }
    if (o.mood === "bolt" && this.fled !== w && a.straight > 3.5 && stamina > SLIDE) { this.fled = w; return this.start("slide", this.slide()); }
    if (t < this.next || a.straight < 7.5) return null; this.next = t + 0.5 + Math.random() * 1.3;
    if (o.mood === "bolt" && stamina > SLIDE) return this.start("slide", this.slide());
    if (stamina > AGAIN && r < taste.chain && this.knows("chain")) return this.start("chain", this.chain(1 + Math.floor(Math.random() * 4)));
    // slide-hopping down a straight is for the ones that chain. Below that a run is a run
    if (stamina > SLIDE + PUSH && r < taste.chain + 0.2 && this.knows("chain")) return this.start("slide", this.slide(false, true));
    return null;
  }
  private knows(trick: Trick) { return this.b.skill.moves.includes(trick); }
  /** Nothing, if it never learnt that one. */
  private start(trick: Trick, act: Generator<void, unknown>) { if (!this.knows(trick) || (CARRIES.includes(trick) && this.sheer(this.body.vel.x, this.body.vel.z, 7))) return null; this.trick = trick; this.g.count(trick); return act; }
  private toward(p: THREE.Vector3): [number, number] { const { pos } = this.body, L = flat(p, pos) || 1; return [(p.x - pos.x) / L, (p.z - pos.z) / L]; }

  /** Over, up, down or across something. */
  private *link(l: Link) {
    this.over = l; const w = this.o.way!, i = w.i, go = perform(l, this.body, this.pad, (yaw) => (this.heading = yaw), () => this.dt);
    for (;;) { const r = go.next(); if (r.done) { this.over = null; this.g.count(r.value ? l.kind : `missed ${l.kind}`); if (r.value) { if (w.i === i) w.i = i + 1; } else { this.g.banned.set(l, this.g.now + BAN); this.shaken = this.g.now + SHAKEN; this.lost = true; } return; } yield; }
  }
  /** Sprint, jump, slide in the air for the push, land and get up running, again. As long as there's ground for it. */
  private *chain(n: number) {
    const { pad, body } = this;
    for (let k = 0; k < n; k++) {
      this.along(); pad.tap("jump"); yield; const t0 = this.t, tuck = 0.07 + Math.random() * 0.09, wall = this.g.legs === "flow" && this.knows("wall") ? this.beside() : 0; let tucked = false, rode = 0;
      while (!body.grounded && this.t - t0 < 2.5) {
        const since = this.t - t0; this.along(); if (!wall) this.carve(); if (body.move.at === "wall") { this.trick = "wall"; if ((rode += this.dt) > 0.45 || this.ahead().straight < 5) { pad.tap("jump"); rode = -9; } } else if (wall) { this.pad.down.delete(wall > 0 ? "left" : "right"); pad.hold(wall > 0 ? "right" : "left"); }
        if (!tucked && !wall && since > tuck && body.stamina > PUSH && this.quick()) { tucked = true; pad.tap("slide"); }
        yield;
      }
      // it lands in a slide that turned the fall into speed, and gets up off it at once, since the ground coasts and a slide rubs
      if (!this.o.run) return; if (body.move.at === "slide") { yield* this.ride(this.o.home && this.ahead().total < 7 ? 9 : 0.05 + Math.random() * 0.08, !!this.o.home); if (!this.o.run) return; }
      // another jump has to come down before the next corner, or it would have to brake on the ground for one it flew past
      const next = this.o.way?.path[this.o.way.i]; if (!next || body.stamina < AGAIN || this.ahead().straight < Math.max(6.5, body.speed * 0.75) || ((next.x - body.pos.x) * body.vel.x + (next.z - body.pos.z) * body.vel.z) < 0.8 * flat(next, body.pos) * body.speed) return; for (const until = this.t + 0.03 + Math.random() * 0.1; this.t < until; ) { this.along(); yield; }
    }
  }
  /** In the air with its way bending ahead to somewhere it can see: the strafe key on the side it bends to, without forward, and eyes kept a hair behind where it's going as that comes round. The air adds speed along the key while it's nearly square to the way it's going, so the turn adds speed instead of costing it. */
  private carve() {
    const { body, o, pad } = this, p = o.way?.path[o.way.i], s = body.speed; if (!p || p.via || s < WALK || body.landsWithin(LANDING)) return;
    const vx = body.vel.x / s, vz = body.vel.z / s, [dx, dz] = this.toward(p), dot = vx * dx + vz * dz; if (dot > CARVED || dot < 0 || !this.g.nav.open(body.pos, p)) return;
    const side = Math.sign(vx * dz - vz * dx), lag = Math.asin(Math.min(1, (AIR_CAP * 0.8 * body.mobility) / s)) * side;
    // until its eyes have come round there, the key would push back against where it's going, so it holds none and the air keeps its speed
    this.heading = facing(vx * Math.cos(lag) + vz * Math.sin(lag), vz * Math.cos(lag) - vx * Math.sin(lag)); pad.down.clear(); if (Math.abs(turned(this.heading - body.yaw)) < lag * side) pad.hold(side > 0 ? "right" : "left");
  }
  /** Stays down for so long, steering, and gets up before it would run into something or past where it's going. */
  private *ride(secs: number, home = false) {
    const { body, pad } = this; for (const until = this.t + secs; body.move.at === "slide"; ) { const a = this.ahead(), stop = a.total < Math.max(0.5, body.speed * 0.06); if (!this.o.run && !stop) return; /* somebody's looking, and a slide leaves both hands for the gun */ this.along(this.b.seen && this.b.reload <= 0); if (this.t > until || stop || (a.straight < 0.9 && a.bend > 1)) { pad.tap(stop && home && this.o.low ? "slide" : "sprint"); yield; return; } yield; }
  }
  private *slide(home = false, hop = false) {
    this.along(); this.pad.tap("slide"); yield; yield* this.ride(home ? 9 : hop ? 0.2 + Math.random() * 0.25 : 0.45 + Math.random() * 0.5, home); if (!hop || !this.o.run || this.ahead().straight < 6) return;
    this.along(); this.pad.tap("jump"); yield; for (const t0 = this.t; !this.body.grounded; ) { this.along(); if (this.t - t0 > 0.12 && this.t - t0 < 0.12 + this.dt * 1.5) this.pad.tap("sprint"); yield; }
  }
  /** Away from something about to go off: up to a run, down into a slide, and up again running while it's still quick. */
  private *away(x: number, z: number) {
    const { body, pad } = this; for (const t = this.t + 0.3; this.t < t && !this.quick(); ) { this.run(x, z); yield; } if (!this.quick() || body.stamina < SLIDE) return; this.run(x, z); pad.tap("slide"); yield;
    for (const t = this.t + 0.5; body.move.at === "slide"; ) { if (this.t > t || !this.room(x, z, 1.5)) { this.run(x, z); yield; return; } pad.steer(x, z, this.b.yaw); yield; }
  }
  /** Sideways in the open with the gun up: a couple of quick steps with its shoulder to them, then down on one hip and shooting. */
  private *across(to: THREE.Vector3, low = false) {
    const { body, pad, o } = this, from = body.pos.clone(), L = flat(to, from), [x, z] = this.toward(to), yaw = facing(x, z), side = o.gaze ? turned(facing(o.gaze.x - from.x, o.gaze.z - from.z) - yaw) : 0, look = yaw + (Math.abs(side) > 0.4 ? Math.sign(side) * (Math.PI / 4) : 0), mood = o.mood, on = () => (body.pos.x - from.x) * x + (body.pos.z - from.z) * z;
    for (const t = this.t + 0.4; this.t < t && !this.quick(); ) { if (on() > L - 0.3 || this.o.mood !== mood) return; this.run(x, z, look); yield; } if (!this.quick()) return;
    pad.steer(x, z, this.b.yaw); pad.tap("slide"); yield; while (body.move.at === "slide") { if (on() > L - body.speed * 0.05 || this.o.mood === "bolt") { pad.tap(low || this.o.low ? "slide" : "sprint"); yield; return; } yield; }
  }
  /** One jump that way with the gun up. Flow legs sometimes jump again in the air and come down somewhere else. */
  private *hop(x: number, z: number) {
    const { body, pad } = this, L = Math.hypot(x, z) || 1, twice = this.g.legs === "flow" && Math.random() < 0.4 ? 0.17 + Math.random() * 0.12 : 9; let s = 1; this.walk(x / L, z / L); pad.tap("jump"); yield;
    for (const t0 = this.t; !body.grounded; ) { this.walk((x / L) * s, (z / L) * s); if (s > 0 && this.t - t0 > twice) { s = this.room(-x / L, -z / L, 3) ? -1 : 1; pad.clear(); this.walk((x / L) * s, (z / L) * s); pad.tap("jump"); if (s > 0) s = 0.99; } if (this.t - t0 > 2) return; yield; }
  }
  /** Jumps out for a look and steers back behind its cover on the way down, unless there's somebody worth staying for. A dive would only lay it flat out there. */
  private *pop(at: THREE.Vector3) {
    const { body, pad } = this, [x, z] = this.toward(at), home = this.o.cover!; for (const t = this.t + 0.12; this.t < t; ) { this.walk(x, z); yield; } pad.tap("jump"); this.walk(x, z); yield;
    for (const t0 = this.t; !body.grounded && this.t - t0 < 0.24; ) { if (flat(body.pos, at) > 0.4) this.walk(x, z); yield; } if (body.grounded) return;
    // somebody's there and it likes its chances, so it stays out
    if (this.b.seen && this.b.hp > 50 && Math.random() < 0.55) { while (!body.grounded) yield; return; }
    if (this.o.peek) this.o.peek.until = -1;
    while (!body.grounded) { if (flat(body.pos, home) > 0.3) this.walk(...this.toward(home)); yield; }
  }
  /** In a duel it's never still for long and never does one thing twice running. */
  private dodge() {
    const { o, t, body, taste } = this, { want } = o; if (t < this.beat || !want.lengthSq()) return null; this.beat = t + 0.45 + Math.random() * 0.9; const r = Math.random(), last = this.spent;
    if (r < taste.hop && last !== "hop" && this.room(want.x, want.z, 2)) { this.spent = "hop"; return this.start("hop", this.hop(want.x, want.z)); }
    if (r < taste.hop + taste.slide * 0.45 && last !== "across" && body.stamina > SLIDE && this.room(want.x, want.z, 4.5)) { this.spent = "across"; return this.start("across", this.across(body.pos.clone().addScaledVector(want, 4 + Math.random() * 2))); }
    this.spent = "step"; return null;
  }
  /** Which side there's a wall to run along, 1 for the right, or 0. */
  private beside() {
    const { pos, yaw } = this.body, x = Math.cos(yaw), z = -Math.sin(yaw), o = new THREE.Vector3(), d = new THREE.Vector3(); if (this.ahead().straight < 7) return 0;
    for (const s of [1, -1]) if ([0.5, 3.5].every((on) => { const h = this.g.world.cast(o.set(pos.x - Math.sin(yaw) * on, pos.y + 1.6, pos.z - Math.cos(yaw) * on), d.set(x * s, 0, z * s), 1.5); return h && Math.abs(h.normal.y) < 0.25; })) return s; return 0;
  }
}
const UP = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0), PROBE = new THREE.Vector3();
/** Where to look for floor: right there, and a hand to each side. */
const NEARBY = [[0, 0], [0.1, 0], [-0.1, 0], [0, 0.1], [0, -0.1]] as const;
/** Moves that go on a long way after they start, whatever it wants by then. */
const CARRIES: readonly Trick[] = ["slide", "chain"];
/** How fast a body turns when it has these legs. */
export const TURN = FLICK;
