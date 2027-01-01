import * as THREE from "three";
import type { Block, Collision } from "../engine/world";
import type { Actor, Hit, Person } from "./actor";
import { noTags, segSeg } from "./actor";
import { Bot, animate, collapse, type Cast, type Guise } from "./bots";
import { Flow } from "./flow";
import { BLADES, Giants, arms, bare, dealt, leanOf, mark, placeOf, stand, standOf, topple, type Giant, type Part } from "./giants";
import type { Nav } from "./nav";
import { HITBOX, JOINTS, type Joint, type Rig } from "./rig";
import type { Base, WardPlan } from "./bases";
import { Climbs } from "./climbs";
import { STAGE } from "./works";
import { Wits } from "./wits";

const vec = (v: readonly number[]) => new THREE.Vector3(v[0], v[1], v[2]), mix = (a: number, b: number, k: number) => a + (b - a) * k;

// ---------------------------------------------------------------- what they are

export const ZOMBIES = ["walker", "runner", "bomber", "titan", "behemoth"] as const;
export type ZombieKind = (typeof ZOMBIES)[number];
/** A giant still outside when the run was put down. */
export interface KeptGiant {
  kind: "titan" | "behemoth";
  at: [number, number, number];
  yaw: number;
  hp: number;
  knees?: [number, number];
  wrists?: [number, number];
  called: boolean;
}
/** A soft place on a body: which joint it sits on, how far out in front of it and above it, and how big it is, all for a body of ordinary size. */
export interface Spot { joint: Joint; out: number; up: number; r: number; /** what it does when it gives, on a giant. Without one it wears the whole body down */ part?: Part }
/** One kind of zombie. Speeds are metres a second in the first wave and once the waves are as fast as they get. */
export interface Breed {
  name: string; hp: number; speed: [number, number]; /** how many times a soldier's size */ scale: number;
  /** the share of a hit that lands anywhere but a weak spot */ hide: number; /** the only places a hit lands in full, for a kind that has them */ spots?: readonly Spot[];
  /** how much wider than a soldier's its body is to hit */ bulk?: number; /** what its hands do to somebody in reach, and how often */ swipe?: { damage: number; every: number; reach: number };
  /** what it takes off a defence it's stopped at, each second */ pound: number;
  /** what it carries: it goes off at the first defence in its way, or beside one of you once nothing is, `fuse` seconds later, or when it's shot itself. Killing whoever carries it does nothing. How far it goes and how hard it hits are for the first wave and for `POWDER` waves in and after. `breach` is what a defence right beside it loses, and `wide` how far off one still loses some */ blast?: { radius: [number, number]; damage: [number, number]; breach: number; wide: number; fuse: number };
  /** what it carries can be shot, from the front, and that sets it off */ charge?: Spot;
  /** what it's called when it kills you */ weapon: string; cloth: number; glow: number;
  /** too big for the gates, with ways of its own, see giants.ts */ giant?: Giant;
}
/** Every kind, a row each. Add a kind here and the waves in `waveOf`, and everything else follows. */
export const BREEDS: Record<ZombieKind, Breed> = {
  walker: { name: "Walker", hp: 100, speed: [1.7, 2.9], scale: 1, hide: 1, swipe: { damage: 34, every: 1.1, reach: 1.7 }, pound: 4, weapon: "Claws", cloth: 0x55604a, glow: 0x9dff6a },
  runner: { name: "Runner", hp: 60, speed: [3.6, 5.2], scale: 0.94, hide: 1, swipe: { damage: 22, every: 0.8, reach: 1.6 }, pound: 3, weapon: "Claws", cloth: 0x6a5a48, glow: 0xffe14a },
  bomber: { name: "Bomber", hp: 100, speed: [2.5, 3.7], scale: 1.05, hide: 1, pound: 0, blast: { radius: [4.5, 3], damage: [170, 140], breach: 360, wide: 7, fuse: 0.7 }, charge: { joint: "chest", out: 0.16, up: -0.06, r: 0.16 }, weapon: "Bomber", cloth: 0x5a3c34, glow: 0xff3b1f },
  titan: {
    name: "Titan", hp: 1800, speed: [1.9, 2.5], scale: 3.4, hide: 0.06, bulk: 1.5, spots: [{ joint: "chest", out: 0.19, up: 0.02, r: 0.14 }, { joint: "shL", out: 0.03, up: 0.13, r: 0.11 }, { joint: "shR", out: 0.03, up: 0.13, r: 0.11 }, { joint: "neck", out: -0.13, up: 0.02, r: 0.12, part: "nape" }], pound: 0, weapon: "Titan", cloth: 0x2e3230, glow: 0xff7a1a,
    giant: { reach: 6, high: 7, slam: { wind: 1, radius: 2.1, damage: 70, breach: 150, every: 2 }, rock: { wind: 1.1, flight: 1.5, radius: 2.2, damage: 45, every: 5 }, sway: 0.8, drop: 0.8, wide: 1.5, rise: 2.2 },
  },
  behemoth: {
    name: "Behemoth", hp: 6500, speed: [2.1, 2.5], scale: 15, hide: 0.03, bulk: 1.5, weapon: "Behemoth", cloth: 0x4a4238, glow: 0xffa41a, pound: 0,
    spots: [{ joint: "chest", out: 0.2, up: 0.02, r: 0.11 }, { joint: "knL", out: 0.1, up: 0.02, r: 0.085, part: "kneeL" }, { joint: "knR", out: 0.1, up: 0.02, r: 0.085, part: "kneeR" }, { joint: "wrL", out: 0, up: 0, r: 0.105, part: "wristL" }, { joint: "wrR", out: 0, up: 0, r: 0.105, part: "wristR" }, { joint: "neck", out: -0.13, up: 0.03, r: 0.1, part: "nape" }],
    giant: { reach: 18, high: 24, knee: 2600, wrist: 700, slam: { wind: 1.7, radius: 3.8, damage: 90, breach: 340, every: 3.4 }, rock: { wind: 1.8, flight: 2.2, radius: 3.6, damage: 70, every: 7 }, grab: { wind: 1.7, radius: 2, squeeze: 22, every: 9 }, sway: 2, drop: 1.9, wide: 4.4, rise: 5 },
  },
};
/** The wave by which what bombers carry has worn down as far as it goes. */
const POWDER = 20;
/** The share of a bomber's reach within which it hurts one of you. That's nearer than it hurts a zombie, so shooting one a little way off is safe. */
const NEAR = 0.7;
/** What a bomber's charge does in the `n`th wave: metres it reaches, and what it takes off a body right on top of it. */
export const powder = (n: number) => { const { radius, damage } = BREEDS.bomber.blast!, k = THREE.MathUtils.clamp((n - 1) / (POWDER - 1), 0, 1), mix = ([a, b]: [number, number]) => a + (b - a) * k; return { radius: mix(radius), damage: mix(damage) }; };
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
export interface Ward { plan: WardPlan; hp: number; /** the most it can have as it's built now: nothing for one that isn't up yet */ full: number; /** it's only a thing to break, and stands in nobody's way */ slight: boolean; /** nothing they do can touch it */ safe: boolean; /** what makes it solid while it stands */ block: Block; at: THREE.Vector3 }
/** What one of them takes off a wall in a second of being up against it, which is also the most a whole crowd at one takes off it, and the share of a blast or a blow that a wall feels. It's next to nothing, and nobody makes it good but you. */
export const WEARS = { scratch: 25, shock: 0.3 };
/** Metres from the face of a wall at which one of them is at it. */
const AT_IT = 1.2;
/** Metres up a wall from which a floor is the walk along it. */
const ON_TOP = 1.5;
/** How many times its length a step through a standing wall counts for: more than any way round, though one of them caught inside when it's made good still finds the nearest way out. */
const SHUT = 1e4;
/** The share of its health a defence gets back in the lull between waves, standing or not. A wall gets nothing. */
export const MEND = 0.35;

/** Every breakable part of a base. Anything that hurts one, a bomber now, a strike or a turret's own health later, goes through `hurt` or `blast`. */
export class Defenses {
  readonly list: Ward[] = [];
  /** the share of any damage that gets through to them */ stout = 1;
  /** goes up whenever one falls or stands again, so routes are found afresh */ version = 0;
  /** @param world what they stand in: a standing one is a block there. Without one they only keep count */
  constructor(plans: readonly WardPlan[], private world: Collision | null = null, private changed: (i: number, w: Ward, was: number) => void = () => {}) { this.lay(plans); }
  /** Takes out whatever stood, and puts these up instead. */
  lay(plans: readonly WardPlan[]) {
    this.clear(); this.list.splice(0, Infinity, ...plans.map((plan) => { const ux = Math.cos(plan.yaw), uz = -Math.sin(plan.yaw), [x, y, z] = plan.at; return { plan, hp: plan.hp, full: plan.hp, slight: false, safe: false, at: vec(plan.at), block: { x, y, z, ux, uz, wide: plan.wide, deep: plan.wall?.deep ?? 0.22, tall: plan.tall, surface: plan.wall?.of === "stone" ? "castle" as const : "wood" as const, team: 0, snug: !!plan.wall } }; }));
    for (const w of this.list) this.world?.blocks.push(w.block); this.world?.stir(); this.version++;
  }
  /** One more thing to break that isn't a barricade, not up yet. */
  add(plan: WardPlan, safe = false) { const [x, y, z] = plan.at; this.list.push({ plan, hp: 0, full: 0, slight: true, safe, at: vec(plan.at), block: { x, y, z, ux: Math.cos(plan.yaw), uz: -Math.sin(plan.yaw), wide: plan.wide, deep: 0.22, tall: plan.tall, surface: "panel", team: 0 } }); }
  /** Nothing is up yet, and nothing has been lost. */
  strip() { this.clear(); for (const w of this.list) w.hp = w.full = 0; this.version++; }
  /** How much one can take from now on. Less than it has, and it loses the rest. */
  build(i: number, full: number) { const w = this.list[i]!; if (w.full === full) return; w.full = full; if (w.hp > full) this.set(i, full); }
  standing(i: number) { return this.list[i]!.hp > 0; }
  /** Puts one at this health, as whoever owns them says it is. */
  set(i: number, hp: number) {
    const w = this.list[i]; if (!w) return; const was = w.hp, next = THREE.MathUtils.clamp(hp, 0, w.full); if (next === was) return; w.hp = next;
    if (this.world && !w.slight && was > 0 !== next > 0) { if (next > 0) this.world.blocks.push(w.block); else this.world.blocks.splice(this.world.blocks.indexOf(w.block), 1); this.world.stir(); }
    if (was > 0 !== next > 0) this.version++; this.changed(i, w, was);
  }
  /** Takes `damage` off one. True when that brought it down. */
  hurt(i: number, damage: number) { const w = this.list[i]; if (!w || w.safe || w.hp <= 0 || damage <= 0) return false; this.set(i, w.hp - damage * this.stout); return w.hp <= 0; }
  /** Something went off at `at`: every defence in reach loses up to `breach`, less the farther off it is. */
  blast(at: THREE.Vector3, radius: number, breach: number) { this.list.forEach((w, i) => { const d = this.off(i, at); if (d < radius) this.hurt(i, breach * this.feels(i) * (1 - d / radius)); }); }
  /** The share of a blast or a blow that one feels. */
  feels(i: number) { return this.list[i]!.plan.wall ? WEARS.shock : 1; }
  /** Metres from `p` to whatever part of one can be worn down from there, which for a wall is all of its stretch. */
  off(i: number, p: THREE.Vector3) { const { wall } = this.list[i]!.plan; if (!wall) return this.gap(i, p); const [ax, az] = wall.from, dx = wall.to[0] - ax, dz = wall.to[1] - az, k = THREE.MathUtils.clamp(((p.x - ax) * dx + (p.z - az) * dz) / (dx * dx + dz * dz), 0, 1); return Math.max(0, Math.hypot(p.x - ax - k * dx, p.z - az - k * dz) - wall.deep); }
  /** One of them has been at `p` for so many seconds: the wall it's up against is a little the worse for it. */
  rub(p: THREE.Vector3, secs: number) { for (let i = 0; i < this.list.length; i++) if (this.list[i]!.plan.wall && this.standing(i) && this.off(i, p) < AT_IT) { const took = Math.min(this.room[i] ?? 0, WEARS.scratch * secs); if (took > 0) { this.room[i]! -= took; this.hurt(i, took); } return; } }
  /** what each wall can still lose to hands just now */ private room: number[] = [];
  /** Time goes by. */
  tick(dt: number) { this.list.forEach((w, i) => { if (w.plan.wall) this.room[i] = Math.min(WEARS.scratch, (this.room[i] ?? 0) + WEARS.scratch * dt); }); }
  /** Whether a wall that's standing fills the place at x,z with its floor at `y`. Somebody on the walk above it is on top of the wall and not in it. There's no beating a way through one, so nobody makes for it or can be pushed into it. */
  shut(x: number, z: number, y: number) { if (this.marked !== this.list.length) this.mark(); if (!this.by[patch(x, z)]) return false; for (const { plan: { wall, wide }, hp, at, block: b } of this.list) if (wall && hp > 0 && y < at.y + ON_TOP && Math.abs((x - at.x) * b.ux + (z - at.z) * b.uz) < wide + 0.3 && Math.abs((z - at.z) * b.ux - (x - at.x) * b.uz) < Math.max(1, wall.deep + 0.4)) return true; return false; }
  /** The lull between waves: each gets back a share of what it's made of. */
  mend(share = MEND) { this.list.forEach((w, i) => w.plan.wall || this.set(i, w.hp + w.full * share)); }
  /** Metres from `p` to the nearest part of one, flat. */
  gap(i: number, p: THREE.Vector3) { const { block: b, at } = this.list[i]!, along = THREE.MathUtils.clamp((p.x - at.x) * b.ux + (p.z - at.z) * b.uz, -b.wide, b.wide); return Math.hypot(p.x - at.x - along * b.ux, p.z - at.z - along * b.uz, Math.max(0, at.y - 1 - p.y, p.y - at.y - b.tall)); }
  /** The standing one that `p` is right up against, or -1. */
  against(p: THREE.Vector3, reach: number) { for (let i = 0; i < this.list.length; i++) if (this.standing(i) && !this.list[i]!.safe && !this.list[i]!.plan.wall && this.gap(i, p) < reach) return i; return -1; }
  /** The standing one nearest to `p`, which is what a bomber goes for, or null with nothing up. */
  nearest(p: THREE.Vector3): { at: THREE.Vector3; gap: number } | null { let best: { at: THREE.Vector3; gap: number } | null = null; this.list.forEach((w, i) => { if (w.hp <= 0 || w.safe || w.plan.wall) return; const gap = this.gap(i, p); if (!best || gap < best.gap) best = { at: w.at, gap }; }); return best; }
  /** How much worse than open ground a step at x,z is: standing defences are in the way, so the way round through a gap is taken when there is one. */
  toll = (x: number, z: number, y = 0) => { if (this.marked !== this.list.length) this.mark(); if (!this.by[patch(x, z)]) return 1; if (this.shut(x, z, y)) return SHUT; for (const w of this.list) if (w.hp > 0 && !w.plan.wall && (x - w.at.x) ** 2 + (z - w.at.z) ** 2 < (w.plan.wide + 0.6) ** 2) return TOLL * (1 - 0.6 * this.keen() * (1 - w.hp / w.full)); return 1; };
  /** which patches of the ground have anything on them, up or not. Nearly none do, and a way asks about every cell of the map */ private by = new Uint8Array(PATCHES * PATCHES); private marked = -1;
  private mark() { this.marked = this.list.length; for (const { at, plan } of this.list) { const r = plan.wide + 0.6; for (let x = at.x - r; ; x = Math.min(x + 1, at.x + r)) { for (let z = at.z - r; ; z = Math.min(z + 1, at.z + r)) { this.by[patch(x, z)] = 1; if (z >= at.z + r) break; } if (x >= at.x + r) break; } } }
  /** 0 to 1: how much they go for a defence that's nearly down over one that isn't */ keen = () => 0;
  /** Takes them out of the world they stood in. */
  clear() { if (!this.world) return; for (const w of this.list) { const i = this.world.blocks.indexOf(w.block); if (i >= 0) this.world.blocks.splice(i, 1); } this.world.stir(); }
}
/** Patches of the ground along a side, two metres each. */
const PATCHES = 256, patch = (x: number, z: number) => Math.min(PATCHES - 1, Math.max(0, Math.floor(x / 2) + PATCHES / 2)) * PATCHES + Math.min(PATCHES - 1, Math.max(0, Math.floor(z / 2) + PATCHES / 2));
/** How many times longer a step through a standing defence counts than one on open ground. */
const TOLL = 30;

// ---------------------------------------------------------------- when they come

/** Seconds before the first wave. The wave from which they come no quicker, and the later one from which there are no more of them either and nothing gets any harder. The most zombies on the field at once, giants aside, and the bodies there are for them all, dead ones lying about included. The most giants standing at once: past that the rest of a wave's stay in the ground. */
export const DIRECTOR = { first: 40, quick: 18, plateau: 30, crowd: 300, pool: 330, giants: 4 };
/** Seconds of quiet once a wave is dealt with: long enough to walk the walls, spend what it paid and get back to your spot. */
export const LULL = 45;
/** The most waves there can be at once, for somebody who keeps blowing the horn, and seconds before it can be blown again. */
export const STACK = 5, BREATH = 2;
/** Seconds into a wave from which a giant that's still about no longer holds up the quiet. */
const LINGERS = 150;
/** This few of the small ones left, so many seconds in, stop at nothing: whatever is in their way goes down so many times quicker, so that nobody waits on one that's scratching at a door no one can see. */
const STRAYS = 12, PATIENCE = 110, FRENZY = 25;
/** Seconds of quiet there are at least once the place has grown, to look round it. */
const SETTLE = 15;
export interface Wave { n: number; /** 0 in the first wave to 1 once they're as fast as they get */ pace: number; /** how many come out of the ground together, and seconds from one lot to the next */ surge: number; gap: number; /** seconds of quiet once it's dealt with, and seconds after which the next comes whether or not it is */ rest: number; cap: number; pack: Record<ZombieKind, number> }
/** How many of each come in a first wave, in one from `quick`, and in one from `plateau`, for somebody alone: a crowd by then, with enough in it that goes off for one good round to count for a lot. */
export const SWELL: Record<"walker" | "runner" | "bomber" | "surge" | "gap" | "cap", [number, number, number]> = { walker: [6, 104, 520], runner: [1, 28, 100], bomber: [0, 15, 60], surge: [6, 55, 130], gap: [14, 11, 10], cap: [150, 240, 480] };
/** How far they go against each place on the way: how near they get to what they are in a wave from `quick`, and from there on to one from `plateau`. As far as a perfect shot who has built nothing else there still holds. */
export const HOLDS: [pace: number, late: number][] = [[0.7, 0], [0.45, 0], [1, 0], [1, 0.2], [1, 0.6], [1, 1]];
/** The most giants standing at once before there's a castle to hold them off from. */
const FEW = 2;
/** What wave `n` is for a crew of this many, counting from 1. Past the plateau every wave is the same one. Everybody past the first brings more of them, and brings them closer together. */
export function waveOf(n: number, crew = 1, stage: number = STAGE.stronghold): Wave {
  const { quick, plateau } = DIRECTOR, [most, swarm] = HOLDS[stage]!, pace = Math.min(most, (n - 1) / (quick - 1)), late = THREE.MathUtils.clamp((n - quick) / (plateau - quick), 0, swarm), more = 1 + 0.6 * (crew - 1), of = (k: number) => Math.round(k * more), at = (k: keyof typeof SWELL) => { const [a, b, c] = SWELL[k]; return pace < 1 ? mix(a, b, pace) : mix(b, c, late); };
  const titan = n < 8 ? 0 : pace < 1 ? 1 : 2, behemoth = (pace === 1 && n >= plateau) || (n >= 14 && n % 3 === 2) ? 1 : 0;
  return { n, pace, surge: of(at("surge")), gap: at("gap") / (1 + 0.15 * (crew - 1)), rest: LULL, cap: at("cap"), pack: { walker: of(at("walker")), runner: n < 3 ? 0 : of(at("runner")), bomber: n < 4 ? 0 : of(at("bomber")), titan: of(titan), behemoth } };
}
/** Who comes in a wave, in the order they come: the kinds dealt out evenly, then shuffled a little so no two waves are alike. */
export function lineup(w: Wave, roll: () => number): ZombieKind[] {
  const out: { kind: ZombieKind; at: number }[] = [];
  for (const kind of ZOMBIES) for (let i = 0; i < w.pack[kind]; i++) out.push({ kind, at: (i + roll()) / w.pack[kind] });
  return out.sort((a, b) => a.at - b.at).map((o) => o.kind);
}
/** Something on its way along a wave's bar: how many of the wave come up before it, and whether it's a lot of them together, a titan or a behemoth. */
export type Head = [at: number, size: 0 | 1 | 2];
const sizeOf = (kind: ZombieKind) => (kind === "titan" ? 1 : kind === "behemoth" ? 2 : 0);
/** One wave as its bar shows it: its number, how many there are to kill, how many of them have come up, and how many are dealt with. A head never moves. One that turns out not to come is taken off. */
export interface WaveBar { n: number; of: number; up: number; dead: number; heads: Head[] }
/** What the horde keeps of a wave until its bar is gone: how many are still in the ground and how many are about, whether a horn brought it, and seconds since the last of it fell. */
interface Lot { n: number; of: number; due: number; alive: number; called: boolean; heads: Head[]; done: number }
/** One still in the ground: what it is, which wave it's of, and its own head on the bar if it's a big one. */
export interface Buried { kind: ZombieKind; lot: Lot; head?: Head }
/** Seconds a wave's bar stays, full, once the last of it is dead. */
export const LEAVES = 1.2;
/** Where a run is: waiting for a wave, or in the middle of one. */
export type Phase = { at: "rest"; left: number } | { at: "wave"; queue: Buried[]; next: number; age: number };

// ---------------------------------------------------------------- how they look and take a hit

/** Where each weak spot of a body is just now. */
export function spotsOf(b: Bot, breed: Breed, out: THREE.Vector3[] = []): THREE.Vector3[] { breed.spots?.forEach((_, i) => { placeOf(b, breed, i, (out[i] ??= new THREE.Vector3())); }); out.length = breed.spots?.length ?? 0; return out; }
/** Where what it carries is. */
export function chargeOf(b: Bot, breed: Breed, out: THREE.Vector3) { const q = breed.charge!, { j, fwd } = b.rig, s = breed.scale; return out.copy(j[q.joint]).addScaledVector(fwd, q.out * s).setY(j[q.joint].y + q.up * s); }
type Met = NonNullable<ReturnType<Bot["trace"]>>;
/** Whether something going from `a` to `c` comes at it from the front, with its whole neck in the way of the back of it. */
const faced = (b: Bot, a: THREE.Vector3, c: THREE.Vector3) => { const x = c.x - a.x, y = c.y - a.y, z = c.z - a.z; return -x * Math.sin(b.yaw) - z * Math.cos(b.yaw) < -0.35 * Math.hypot(x, y, z); };
const Q3 = new THREE.Vector3(), P = new THREE.Vector3(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), AXIS = new THREE.Vector3(), spots: THREE.Vector3[] = [];
/** where whoever is looking stands, what they can see, and how many dots tall something a metre high is a metre away. Nothing with nobody looking */ const view = { at: new THREE.Vector3(), of: new THREE.Frustum(), per: 0 }, BALL = new THREE.Sphere(new THREE.Vector3(), 1.5), VP = new THREE.Matrix4();
export function watchFrom(cam: THREE.PerspectiveCamera, high: number) { view.at.copy(cam.position); view.of.setFromProjectionMatrix(VP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); view.per = high / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))); }
/** How many dots tall a body of ordinary size is with its hips at `p`, however it's being looked at, or 0 out of view. */
export function sizeAt(p: THREE.Vector3) { BALL.center.copy(p); return view.of.intersectsSphere(BALL) ? (1.8 * view.per) / Math.max(0.5, view.at.distanceTo(p)) : 0; }
const lazy = new WeakMap<Bot, { t: number; n: number; at: THREE.Vector3 }>();
/** seconds each body has been down */ const down = new WeakMap<Bot, number>();
/** Seconds a body lies there before it's cleared away. */
const LIE = 7;
function guiseOf(kind: ZombieKind): Guise {
  const breed = BREEDS[kind], s = breed.scale;
  return {
    // a big one is posed as a body of ordinary size in a world that much smaller, then drawn and measured that much bigger, so its feet stay where they tread
    pose(b, dt) {
      // one of a crowd that's small on screen only moves its limbs every second or third frame, one that's out of view fewer still, and both are carried along in between
      if (!breed.giant && dt < 1) { const l = lazy.get(b) ?? { t: 0, n: b.id, at: b.pos.clone() }; lazy.set(b, l); l.t += dt; const tall = sizeAt(P.copy(b.pos).setY(b.pos.y + 0.9)), every = tall > 190 ? 1 : tall > 75 ? 2 : tall > 45 ? 3 : tall ? 4 : 6; if (++l.n % every && l.at.distanceToSquared(b.pos) < 1) { b.rig.carry(b.pos.x - l.at.x, b.pos.y - l.at.y, b.pos.z - l.at.z); l.at.copy(b.pos); return; } l.at.copy(b.pos); dt = l.t; l.t = 0; }
      const r = b.rig, own = (k: number) => { const x = Math.sin(b.id * 12.99 + k * 78.23) * 43758.55; return x - Math.floor(x); }, lurch = Math.sin(b.phase * Math.PI * 2 + b.id) * 0.1 + (own(1) - 0.5) * 0.16; r.root.position.set(0, 0, 0); r.root.quaternion.identity(); r.root.scale.setScalar(s);
      r.pose({ dt, pos: P.copy(b.pos).divideScalar(s), yaw: b.yaw, pitch: breed.giant ? -0.5 : -0.14 - 0.36 * own(2) + 0.7 * b.aim, vel: V.copy(b.vel).divideScalar(s), crouch: Math.min(1, (kind === "runner" ? 0.22 : 0.02) + (breed.giant ? 0.16 : 0.2 * own(3)) + b.crouch * 0.8), aim: 0, recoil: 0, air: 0, flinch: b.flinch, tilt: breed.giant ? 0 : lurch }); if (breed.giant) arms(b, breed, r); else r.grope(b.yaw, kind === "bomber" ? 0.55 : 0.68 + 0.27 * own(4), lurch * 1.6 + (own(5) - 0.5) * (kind === "bomber" ? 0 : 0.9), b.recoil + /* hands over its head on the way up, one then the other */ b.aim * (0.75 + 0.3 * Math.sin(b.pos.y * 5 + b.id)));
      b.phase = r.gait.phase; r.gun.visible = r.palm.visible = false; if (s !== 1) for (const n of JOINTS) r.j[n].multiplyScalar(s);
    },
    trace(b, a, c, slack) {
      const j = b.rig.j; if (segSeg(a, c, j.pelvis, j.head)[0] > 1.3 * s) return null;
      if (breed.spots) { spotsOf(b, breed, spots); let best: Met | null = null; breed.spots.forEach((p, i) => { if (!bare(b, breed, i) || (p.part === "nape" && faced(b, a, c))) return; const [d, t] = segSeg(a, c, spots[i]!, spots[i]!), R = p.r * s + slack; if (d <= R && (!best || t < best.t)) best = { zone: "head", t, point: a.clone().lerp(c, t), deep: Math.sqrt(R * R - d * d) }; }); if (best) return best; }
      if (breed.charge && faced(b, a, c)) { const q = breed.charge, at = chargeOf(b, breed, Q3), [d, t] = segSeg(a, c, at, at), R = q.r * s + slack * 0.5; if (d <= R) return { zone: "head", t, point: a.clone().lerp(c, t), deep: Math.sqrt(R * R - d * d) }; }
      let hit: Met | null = null, rank = 9;
      for (const [p, q, r, zone] of HITBOX) { const [d, t] = segSeg(a, c, j[p], j[q]); const R = r * s * (zone === "head" ? 1 : breed.bulk ?? 1) + (zone === "head" ? slack : slack * 0.5); if (d > R) continue; const k = breed.spots ? 2 : zone === "head" ? 0 : zone === "torso" ? 1 : 2; if (k < rank || (breed.giant && hit && t < hit.t)) { rank = k; hit = { zone: breed.spots ? "limb" : zone, t, point: a.clone().lerp(c, t), deep: Math.sqrt(R * R - d * d) }; } }
      return hit;
    },
    fall(b, h) { down.set(b, 0); b.vel.set(0, 0, 0); if (breed.giant) topple(b, breed, h, grounds.get(b) ?? null); else b.rig.startRagdoll(new THREE.Vector3().addScaledVector(h.dir, h.zone === "head" ? 3 : 2).setY(h.zone === "head" ? 1.5 : 0.8), h.point, h.dir.clone().multiplyScalar(h.zone === "head" ? 12 : 8).setY(h.zone === "head" ? 2.4 : 1.3)); },
    settle(b, dt, world) {
      const t = (down.get(b) ?? 0) + dt, r = b.rig, f = breed.giant && standOf(b)?.fall; down.set(b, t); if (!r.root.visible) return; if (t > LIE + (breed.giant ? 6 : 0)) { r.setVisible(false); return; }
      if (!f || !breed.giant) { if (r.falling) r.stepRagdoll(dt, world); return; }
      // too big for the rag doll: it goes over all of a piece about its feet, and then sinks. Whoever runs the horde moves it on, and a screen that's only told of it does so here
      if (b.puppet) f.t += dt; const over = leanOf(f, breed.giant); Q.setFromAxisAngle(AXIS.set(f.z, 0, -f.x), over); r.root.quaternion.copy(Q); r.root.position.copy(b.pos).sub(P.copy(b.pos).applyQuaternion(Q)); r.root.position.y -= Math.max(0, t - LIE) * 0.16 * s;
    },
  };
}
const GUISES = Object.fromEntries(ZOMBIES.map((k) => [k, guiseOf(k)])) as Record<ZombieKind, Guise>;
/** what one falls against, for a body that can */ const grounds = new WeakMap<Bot, Collision>();
/** Tells a body what map it stands in, so a big one that falls can lean on it. */
export const ground = (b: Bot, world: Collision) => { grounds.set(b, world); };
/** Whether a hit is on what a bomber carries: a round that met it, or a blast that finishes whoever has it. A blade never sets it off. */
export function onCharge(b: Bot, h: Hit) {
  const breed = BREEDS[kinds.get(b) ?? "walker"]; if (!breed.charge || h.part === "charge") return !!breed.charge; const by = h.tags?.by; if (by === "blast" || by === "cooked" || by === "firework") return h.damage >= b.hp;
  /* on a server a body has no bones to measure from, and whoever fired said what they met */ return h.zone === "head" && !BLADES.has(h.weapon) && !!b.rig.j && chargeOf(b, breed, C1).distanceTo(h.point) < b.head(C2).distanceTo(h.point);
}
const C1 = new THREE.Vector3(), C2 = new THREE.Vector3(); /** whose charge has been set off */ const lit = new WeakSet<Bot>();
/** Makes a body one of them: its shape, and what a hit does to it. */
export function turn(b: Bot, kind: ZombieKind) { const breed = BREEDS[kind]; b.guise = GUISES[kind]; b.stands = true; (b as { name: string }).name = breed.name; stand(b, breed); lit.delete(b); b.strike = (h) => { const bomb = onCharge(b, h); if (bomb) lit.add(b); softly.set(b, !bomb && h.zone === "head" && h.tags?.by !== "blast"); return breed.giant ? dealt(b, breed, h) : bomb ? Math.max(h.damage, b.hp) : h.damage; }; b.marked = breed.giant ? (h) => mark(b, breed, h) : null; kinds.set(b, kind); }
const kinds = new WeakMap<Bot, ZombieKind>(); /** whether the last hit each took was where it's soft */ const softly = new WeakMap<Bot, boolean>();
/** Which kind a body is, if it's one of them. */
export const kindOf = (b: Bot) => kinds.get(b);

// ---------------------------------------------------------------- the horde

/** What one of them is up to. */
interface Mind {
  kind: ZombieKind; /** the wave it's of, if it came with one */ lot: Lot | null; breed: Breed; speed: number; /** what it walks straight at for now, seconds until it looks for the next, and which defences stood when it did */ to: THREE.Vector3; look: number; made: number; /** metres of the way still to go, and the floor under it */ far: number; floor: number; /** seconds until it's out of the ground, out of how many */ rise: number; risen: number; /** how fast the lot it came with goes while they're all still far off */ march: number;
  /** who it's after */ prey: Person | null; /** seconds until its hands come down again, and until what it carries goes off */ swing: number; fuse: number; /** seconds it stands there not knowing where it is */ dazed: number; /** when it died, on the horde's clock */ fell: number;
  /** it's dead and that has been seen to */ done: boolean; /** metres to one side of the way it keeps, so they don't walk in a line */ lane: number; /** how it gets about, by name in `MOVES` */ move: keyof typeof MOVES; stuck: number; lost: number; /** where it was when it last got anywhere, seconds since, and seconds it still goes one cell at a time for it */ last: THREE.Vector3; idle: number; careful: number; /** it's on a stair */ steps: boolean;
}
/** What the horde tells whoever shows it or passes it on. */
export interface HordeHooks {
  /** something went off there: `breed` carried it */ boom(at: THREE.Vector3, breed: Breed, by: Bot): void;
  /** one of them hit somebody. `dead` is whether that finished them */ mauled(z: Bot, who: Person, h: Hit, dead: boolean): void;
  /** one of them died of something that wasn't a round: a blast, or a turret. `by` is whoever is to thank, or itself */ fell(z: Bot, at: THREE.Vector3, dir: THREE.Vector3, by: Actor, weapon: string): void;
  /** one is dead, however it happened, by whoever's hand. `soft` when the hit that did it was to the head or a weak spot */ paid?(z: Bot, kind: ZombieKind, by: Actor, soft: boolean, called: boolean): void;
  /** one is at a defence and about to go off */ armed(z: Bot): void;
  /** one has come, of this kind */ came(z: Bot, kind: ZombieKind): void;
  /** enough of them are on each other's backs to call it a pile: at this defence, or at a wall for -1 */ heaped(ward: number, at: THREE.Vector3): void;
  /** the first of a wave has got over the wall */ over?(at: THREE.Vector3): void;
  wave(n: number): void; /** the field is clear and the next wave is `rest` seconds off */ lull(rest: number): void;
  ward(i: number, w: Ward, was: number): void; step(z: Bot): void;
}
const QUIET: HordeHooks = { came() {}, heaped() {}, boom() {}, mauled() {}, fell() {}, armed() {}, wave() {}, lull() {}, ward() {}, step() {} };

/** Metres from where they're going at which a lot that came together breaks into its own paces. Until then the quick ones keep to the crowd, and so does whatever they carry. */
const CHARGE = 20;
/** Metres one keeps from another for each of their sizes, and the most that comes to for any two. */
const GIRTH = 0.42, WIDEST = GIRTH * 4;
/** Metres from something built at which a bomber leaves its way to go off beside it. */
const SWERVE = 14;
/** How far a lot of them spreads as it comes up, for the root of how many there are: near enough shoulder to shoulder that one bomber going off in the middle clears a good part of it. */
const TIGHT = 0.75;
/** Seconds one takes to climb out of the ground. */
const RISE = 1.3;
/** Metres one has to get from where it was within so many seconds, or it's only going back and forth. */
const STRIDE = 1.5, DITHER = 3;
/** Seconds with no way to anywhere before one is put back where it came in. */
const LOST = 8;
/** How much of its pace one keeps on a stair: the dead are no good at them. */
const CLUMSY = 0.55;
/** One of them is asked every so many steps whether it's at a wall. */
const RUBS = 8;
/** Seconds between one's looks at the way ahead. */
const LOOK = 0.25;
/** How many of a crowd come up in one step. */
const AT_ONCE = 5;

/** How one of them gets from where it is to where it's going. Walking the floor is the only way they know so far; another goes in here by name, and `Horde.gait` picks one for each zombie as it comes. */
export const MOVES = {
  walk(h: Horde, z: Bot, m: Mind, dt: number) {
    const dx = m.to.x - z.pos.x, dz = m.to.z - z.pos.z, L = Math.hypot(dx, dz), pace = (m.far > CHARGE ? m.march : m.speed) * (m.steps ? CLUMSY : 1); if (L < 0.35) m.look = 0; if (L < 0.05) { z.vel.set(0, 0, 0); return; }
    const go = Math.min(pace * dt, L), ux = dx / L, uz = dz / L; z.pos.x += ux * go; z.pos.z += uz * go;
    z.pos.y += THREE.MathUtils.clamp(h.under(z, m) - z.pos.y, -9 * dt, 6 * dt);
    z.vel.set(ux * pace, 0, uz * pace); const by = Math.atan2(-ux, -uz) - z.yaw; z.yaw += Math.atan2(Math.sin(by), Math.cos(by)) * Math.min(1, 6 * dt);
  },
} satisfies Record<string, (h: Horde, z: Bot, m: Mind, dt: number) => void>;

/** Runs every zombie, the waves they come in and the defences they wear down, the same on a server, in a match of your own and in a tool with nothing to look at. */
export class Horde implements Cast {
  readonly bots: Bot[] = []; readonly wards: Defenses;
  /** the wave that's on, or the last one that was */ wave = 0; phase: Phase = { at: "rest", left: DIRECTOR.first }; /** seconds anybody has been standing */ clock = 0;
  /** how many have died, and the most there have been at once */ killed = 0; most = 0;
  climbs: Climbs; wits = new Wits(() => this.stage);
  /** the last wave that got over the wall */ private gotIn = 0;
  private minds = new Map<Bot, Mind>(); private flow: Flow; /** the way to the foot of any wall worth piling against, for those who go for one */ private walls: Flow; private readonly core = new THREE.Vector3(); private frame = 0; private row: Bot[] = []; private giants: Giants; private now = 0; private blasts: { at: THREE.Vector3; breed: Breed; by: Bot; t: number }[] = [];
  /** which way of getting about the next zombie is given. Whoever teaches them another sets this, from how far along the run is */ gait: (kind: ZombieKind, h: Horde) => keyof typeof MOVES = () => "walk";
  /** @param draws somebody is looking, so bodies are posed and lie where they fall */
  constructor(public base: Base, private world: Collision, public nav: Nav, private people: () => readonly Person[], makeRig: () => Rig, private hooks: HordeHooks = QUIET, private roll: () => number = Math.random, private draws = true) {
    this.wards = new Defenses(base.wards, world, (i, w, was) => this.hooks.ward(i, w, was)); this.wards.keen = () => this.wits.keen; const routes = this.chart(); this.flow = routes.flow; this.walls = routes.walls; this.climbs = routes.climbs;
    this.giants = new Giants({ base: () => this.base, wards: this.wards, world, roll: () => this.roll(), bots: this.bots, people: () => this.standing(), shove: (z, x, y) => { const m = this.minds.get(z); if (m) this.nudge(z, m, x, y); }, crush: (z, at, by, weapon) => this.slay(z, at, new THREE.Vector3(0, -1, 0), by, weapon), mauled: (z, p, h, dead) => this.hooks.mauled(z, p, h, dead) });
    for (let i = 0; i < DIRECTOR.pool; i++) { const b = new Bot(200 + i, BREEDS.walker.name, 1, makeRig()); turn(b, "walker"); ground(b, world); this.bots.push(b); }
  }
  get enemies() { return this.bots; }
  /** The ways round the place as it stands. */
  private chart() {
    const { nav, wards, base } = this, toll = (x: number, z: number, y: number) => wards.toll(x, z, y) * this.wits.toll(x, z); this.core.set(...base.core);
    return { flow: new Flow(nav, toll), walls: new Flow(nav, toll), climbs: new Climbs(this.world, nav, wards, base.gates.map(vec), () => this.stage, (i, at) => this.hooks.heaped(i, at), (z) => { if (this.base.stage && this.gotIn !== this.wave) { this.gotIn = this.wave; this.hooks.over?.(z.pos.clone()); } }) };
  }
  /** Whether the place can change under everybody's feet: the wave is dealt with and nothing is still going off. */
  get calm() { return this.phase.at === "rest" && !this.blasts.length && !this.coming.length && this.bots.every((z) => !z.alive || (!!standOf(z) && standOf(z)!.act?.kind !== "hold")); }
  /** The place has become `base`, and its walls are in the world and its defences laid out already. Whoever lay dead is gone, and nobody comes for a moment yet. */
  resite(base: Base, nav: Nav) {
    this.base = base; this.nav = nav; /* the ways in are others now */ this.wits = new Wits(() => this.stage); Object.assign(this, this.chart()); this.row.length = 0; /* a giant outside stays, and finds where the walls are now */ for (const z of this.bots) { const m = this.minds.get(z); if (m?.breed.giant) this.giants.turn(z, m.breed); else { this.minds.delete(z); z.rig.setVisible(false); } } if (this.phase.at === "rest") this.phase.left = Math.max(this.phase.left, SETTLE);
  }
  /** how far up the flag is, as whoever keeps the works says */ flag = 0;
  /** How far the place has come. Past the castle it only gets stronger, and the hordes grow with it. */
  get place() { return this.base.next ? this.base.stage : Math.max(this.base.stage, this.flag); }
  /** How far along the run is, 0 to 1: what the waves are paced by, and what a table of behaviour can go by. */
  get stage() { return waveOf(Math.max(1, this.wave), 1, this.place).pace; }
  /** What the big ones have in hand that could come down on somebody: where, how near is too near, and seconds until it does. */
  perils() { return this.giants.perils(); }
  /** Everybody still on their feet. */
  private standing() { return this.people().filter((p) => p.alive && !p.down); }
  kindOf(b: Bot) { return this.minds.get(b)?.kind ?? "walker"; }
  /** Metres one still has to go to whatever it's after, for anybody working out which to deal with first. */
  left(b: Bot) { const m = this.minds.get(b); return m ? this.climbs.left(b, m.speed) ?? m.far : Infinity; }
  /** What the place `soft` gives has left before one goes down. */
  needs(b: Bot) { const st = standOf(b); return st ? Math.min(b.hp, Math.max(1, st.knees[0])) : b.hp; }
  speedOf(b: Bot) { return this.minds.get(b)?.speed ?? 0; }

  update(dt: number) {
    this.now += dt; const up = this.standing();
    // with nobody on their feet, before the first of you is in or while the only one has paused, they all wait
    if (!up.length) { for (const z of this.bots) z.vel.set(0, 0, 0); if (this.draws) this.show(dt); return; }
    this.clock += dt; this.frame++; this.wits.update(dt); this.wards.tick(dt); this.climbs.update(dt, up); const key = this.wards.version + this.wits.version; this.route(key); const lull = this.direct(dt);
    this.giants.tick(dt); let alive = 0; for (const z of this.bots) { const m = this.minds.get(z); if (!m) continue; if (z.alive) { alive++; this.think(z, m, up, dt); } else { if (!m.done) this.died(z, m); if (m.breed.giant) this.giants.fall(z, m.breed, dt); } }
    this.most = Math.max(this.most, alive); this.apart();
    // one a step, the one that's waited longest: a lot of them caught together go off one after another
    for (const b of this.blasts) b.t -= dt; const b = this.blasts[0]; if (b && b.t <= 0) { this.blasts.shift(); const p = powder(this.wave); this.blast(b.at, p.radius, p.damage, b.by, b.breed.blast!.breach, b.breed); }
    if (this.draws) this.show(dt);
    if (lull !== undefined) this.hooks.lull(lull);
  }
  /** Works on one of the two ways a step: the walls' every fifth, and whenever the other has nothing left to do. */
  private route(key: number) { const main = () => this.flow.aim(this.climbs.goals, this.core, key), walls = () => this.climbs.walls.length > 0 && this.walls.aim(this.climbs.walls, this.core, key, true); if (this.frame % 5) main() || walls(); else walls() || main(); }
  private show(dt: number) { for (const z of this.bots) { if (z.alive) animate(z, dt, this.hooks.step); else if (z.rig.root.visible) collapse(z, dt, this.world); } }
  /** Goes on from the quiet after a wave of a run that was put down. */
  resume(wave: number, clock: number, killed: number, giants: readonly KeptGiant[] = []) {
    this.wave = wave; this.clock = clock; this.killed = killed; this.phase = { at: "rest", left: LULL };
    for (const saved of giants) {
      const z = this.raise(saved.kind, vec(saved.at));
      if (!z) continue;
      z.hp = saved.hp; z.yaw = saved.yaw;
      const st = standOf(z)!;
      if (saved.knees) st.knees = [...saved.knees];
      if (saved.wrists) st.wrists = [...saved.wrists];
      if (saved.called) this.called.add(z);
    }
  }
  get keptGiants(): KeptGiant[] {
    return this.bots.flatMap((z) => {
      const m = z.alive ? this.minds.get(z) : undefined;
      if (m?.kind !== "titan" && m?.kind !== "behemoth") return [];
      const st = standOf(z)!;
      return [{ kind: m.kind, at: [z.pos.x, m.rise > 0 ? m.floor : z.pos.y, z.pos.z], yaw: z.yaw, hp: z.hp,
        ...(m.breed.giant?.knee && { knees: [...st.knees] }), ...(m.breed.giant?.wrist && { wrists: [...st.wrists] }), called: this.called.has(z) }];
    });
  }
  /** the zombies a horn brought, how many waves are on at once, and seconds until another can be called */ private called = new Set<Bot>(); waves = 0; private breath = 0;
  /** Whether another wave can be called on top of what's about. */
  get callable() { return this.waves < STACK && this.breath <= 0; }
  /** Waves finished, including ones that finished while another was still running. */
  get cleared() { return this.wave - this.waves; }
  /** Whether a horn brought this one, for as long as it's up. */
  summoned(z: Bot) { return this.called.has(z); }
  /** Brings the next wave on now, whatever is still about from the ones before. */
  call(): boolean {
    if (!this.callable) return false; this.breath = BREATH; const p = this.phase; if (p.at === "rest") { this.next(true); return true; }
    p.queue.push(...this.muster(true)); p.next = Math.min(p.next, 1); p.age = 0; this.waves++; this.hooks.wave(this.wave); return true;
  }
  /** the wave that's on, for as many of you as there were when it began */ private on = waveOf(1);
  /** the waves there are bars for, oldest first */ private lots: Lot[] = [];
  /** How each wave that's on is going, oldest first. One that's dealt with is still there for a moment, full. */
  get bars(): WaveBar[] { this.count(); return this.lots.map(({ n, of, due, alive, heads }) => ({ n, of, up: of - due, dead: of - due - alive, heads })); }
  private count() { for (const l of this.lots) l.alive = 0; for (const z of this.bots) if (z.alive) { const l = this.minds.get(z)?.lot; if (l) l.alive++; } }
  /** Lines up the next wave. Whoever is about from a wave that has no bar any more goes on this one's, at the front, already up. */
  private muster(called: boolean): Buried[] {
    const w = (this.on = waveOf(++this.wave, Math.max(1, this.people().length), this.place)); this.frantic = false; const kinds = lineup(w, this.roll), { lots } = this;
    this.count();
    const lot: Lot = { n: w.n, of: kinds.length, due: kinds.length, alive: 0, called, heads: [], done: 0 };
    for (const z of this.bots) { const m = this.minds.get(z); if (!m || !z.alive || (m.lot && lots.includes(m.lot))) continue; m.lot = lot; if (sizeOf(m.kind)) lot.heads.push([lot.of - lot.due, sizeOf(m.kind)]); lot.of++; }
    const from = lot.of - lot.due; lots.push(lot);
    return kinds.map((kind, i) => { if (i % w.surge === 0) lot.heads.push([from + i, 0]); if (!sizeOf(kind)) return { kind, lot }; const head: Head = [from + i, sizeOf(kind)]; lot.heads.push(head); return { kind, lot, head }; });
  }
  /** Brings a wave on after the quiet, or once the last one has had long enough. */
  private next(called = false) { this.phase = { at: "wave", queue: this.muster(called), next: 0, age: 0 }; this.waves++; this.hooks.wave(this.wave); }
  /** only the last few of a wave are left, and they've been about too long */ private frantic = false;
  private direct(dt: number) {
    for (const up of this.coming.splice(0, AT_ONCE)) up();
    if (this.lots.length) {
      this.count(); this.waves = 0;
      for (const l of this.lots) {
        if (l.due || l.alive) this.waves++;
        else l.done += dt;
      }
      if (this.lots.some((l) => l.done > LEAVES)) this.lots = this.lots.filter((l) => l.done <= LEAVES);
    }
    this.breath = Math.max(0, this.breath - dt); const p = this.phase; let alive = this.coming.length, big = 0; for (const z of this.bots) if (z.alive) { if (standOf(z)) big++; else alive++; }
    if (p.at === "rest") { if ((p.left -= dt) > 0) return; this.next(); return; }
    p.age += dt; p.next -= dt;
    // a lot at a time, all out of the same ground, and none until there's room for most of one
    if (p.queue.length && p.next <= 0 && DIRECTOR.crowd - alive >= Math.min(p.queue.length, this.on.surge) * 0.6) { this.surge(p.queue.splice(0, Math.min(this.on.surge, DIRECTOR.crowd - alive))); p.next = this.on.gap; }
    /* the last lot is still on its way up, and nobody has counted them yet */ if (p.queue.length || this.coming.length) return; this.frantic = alive <= STRAYS && p.age > PATIENCE;
    // a giant that's still about after all that time doesn't cost you the quiet
    if (!alive && (!big || p.age > LINGERS)) { const rest = this.on.rest; this.phase = { at: "rest", left: rest }; this.waves = 0; /* it isn't of a wave that's over */ for (const m of this.minds.values()) m.lot = null; this.wards.mend(); return rest; }
    else if (p.age > this.on.cap && this.waves < STACK) { this.next(); }
  }
  /** the rest of a crowd that's on its way up, a few a step */ private coming: (() => void)[] = [];
  /** Brings up a lot of them together, in a crowd at one of the places they come from. */
  private surge(lots: readonly Buried[]) {
    const kinds = lots.map((b) => b.kind), gates = this.base.gates, [x, y, z] = gates[Math.floor(this.roll() * gates.length)]!, wide = 1 + Math.sqrt(kinds.length) * TIGHT, slow = Math.min(...kinds.map((k) => BREEDS[k]).filter((b) => !b.spots).map((b) => mix(...b.speed, this.on.pace)));
    for (const { kind, lot, head } of lots) { const bring = (z: Bot | null) => { if (z) { this.minds.get(z)!.lot = lot; if (lot.called) this.called.add(z); } else if (head) lot.heads = lot.heads.filter((h) => h !== head); return z; }; this.coming.push(() => { lot.due--; if (BREEDS[kind].giant) { if (this.bots.reduce((n, b) => n + +(b.alive && !!standOf(b)), 0) < (this.base.stage < STAGE.castle ? FEW : DIRECTOR.giants)) bring(this.raise(kind)); else bring(null); return; } const a = this.roll() * Math.PI * 2, d = wide * Math.sqrt(this.roll()), b = bring(this.raise(kind, this.nav.footing(P.set(x + Math.cos(a) * d * 1.5, y, z + Math.sin(a) * d), 8))); if (!b) return; const m = this.minds.get(b)!; m.rise = RISE * (1 + this.roll()); if (Number.isFinite(slow)) m.march = Math.min(m.speed, slow * (0.96 + 0.14 * this.roll())); }); }
  }
  /** Stands one of a kind up, out at one of the places they come from or at `where`. Null when every body is in use. */
  raise(kind: ZombieKind, where?: THREE.Vector3) {
    // whoever has been dead longest gets up again, so bodies lie where they fell for as long as they can
    let z: Bot | null = null, since = Infinity; for (const b of this.bots) { const m = this.minds.get(b); if (b.alive || (m && (!m.done || (m.breed.giant && this.now < m.fell)))) continue; const t = m?.fell ?? -1; if (t < since) { since = t; z = b; } } if (!z) return null;
    this.called.delete(z); turn(z, kind); const breed = BREEDS[kind], g = this.base.gates[Math.floor(this.roll() * this.base.gates.length)]!, at = (where && breed.giant ? this.giants.join(z, breed, where.clone()) : where?.clone()) ?? (breed.giant ? this.giants.place(z, breed) : null) ?? this.nav.footing(new THREE.Vector3(g[0] + (this.roll() - 0.5) * 5, g[1], g[2] + (this.roll() - 0.5) * 5), 8), w = waveOf(this.wave, 1, this.place);
    z.life++; z.alive = true; z.hp = breed.hp; z.pos.copy(at); z.vel.set(0, 0, 0); z.yaw = Math.atan2(-(this.base.core[0] - at.x), -(this.base.core[2] - at.z)); z.flinch = z.recoil = z.aim = z.crouch = 0; this.climbs.forget(z); z.credit.settle(z, z); z.wound = null;
    const speed = mix(breed.speed[0], breed.speed[1], w.pace) * (0.92 + 0.16 * this.roll()); this.minds.set(z, { kind, lot: null, breed, speed, to: at.clone(), look: 0, made: -1, far: this.flow.left(this.nav.at(at.x, at.y, at.z)), floor: at.y, rise: where ? 0 : breed.giant?.rise ?? RISE, risen: breed.giant?.rise ?? RISE, march: speed, prey: null, swing: 0, fuse: -1, dazed: 0, fell: 0, done: false, lane: (this.roll() - 0.5) * 1.4 * this.wits.spread, move: this.gait(kind, this), stuck: 0, lost: 0, last: at.clone(), idle: 0, careful: 0, steps: false });
    if (!this.row.includes(z)) this.row.push(z); this.hooks.came(z, kind); if (this.draws) { z.rig.setVisible(true); animate(z, Infinity, () => {}); } return z;
  }
  /** Which way one goes: straight for somebody, or for one in three of them, a wall to pile up. */
  private way(z: Bot, m: Mind) { return z.id % 3 === 0 && this.climbs.piler(m.kind) && this.climbs.walls.length && this.walls.set ? this.walls : this.flow; }
  /** Finds the next place on the way for one to walk straight at. */
  private aim(z: Bot, m: Mind) {
    // something fell or was put up: they all look again soon, but not all in the same step. The same goes for a crowd that came up together
    const first = m.made < 0, turn = (z.id * 0.618) % 1; if (m.made !== this.wards.version) { m.made = this.wards.version; if (!first) m.look = Math.min(m.look, LOOK * turn); }
    if (m.look > 0) return; m.look = first ? LOOK * (0.5 + turn) : LOOK; let c = this.nav.at(z.pos.x, m.floor, z.pos.z); if (c < 0) c = this.nav.nearest(z.pos); if (c < 0) return;
    const flow = this.way(z, m); m.far = flow.left(c); m.steps = flow.steep(c); if (m.steps) m.careful = Math.max(m.careful, LOOK * 1.5); if (!(m.careful > 0 ? flow.step(c, m.to) : flow.ahead(c, m.lane, m.to)) && m.prey && this.nav.straight(c, this.nav.nearest(m.prey.pos))) m.to.copy(m.prey.pos);
    // what a bomber carries is for whatever has been built, so it turns aside for anything near its way
    if (m.breed.blast) { const w = this.wards.nearest(z.pos), k = w && w.gap < SWERVE ? this.nav.nearest(w.at) : -1; if (k >= 0 && this.nav.straight(c, k)) m.to.copy(w!.at); }
  }
  /** How high the floor is under one. Asking the map itself costs a ray, so each asks every few steps and goes by its last answer in between. */
  under(z: Bot, m: Mind) { /* a ray can find the ground under a stair and not the stair, so one feeling its way goes by the map */ if (m.careful > 0) return (m.floor = m.to.y); if ((this.frame + z.id) % 4 === 0) { const c = this.nav.at(z.pos.x, m.floor, z.pos.z); m.floor = this.nav.floor(P.set(z.pos.x, m.floor, z.pos.z)) ?? (c >= 0 ? this.nav.y[c]! : m.floor); } return m.floor; }
  private think(z: Bot, m: Mind, up: readonly Person[], dt: number) {
    const b = m.breed, w = this.wards; m.swing -= dt; m.look -= dt;
    if (m.rise > 0) { m.rise -= dt; z.vel.set(0, 0, 0); z.pos.y = m.floor - 1.95 * b.scale * THREE.MathUtils.smoothstep(m.rise, 0, m.risen); return; }
    if (this.climbs.slips(z, m, dt)) return; if ((this.frame + z.id) % RUBS === 0) w.rub(z.pos, dt * RUBS);
    if (m.dazed > 0 && m.fuse < 0) { m.dazed -= dt; z.vel.set(0, 0, 0); return; }
    if (b.giant) { m.far = this.giants.left(z, b); this.giants.think(z, b, m.speed, dt); return; }
    if (m.fuse >= 0) { z.vel.set(0, 0, 0); if ((m.fuse -= dt) <= 0) this.slay(z, z.pos, new THREE.Vector3(0, 1, 0)); return; }
    // they all go for the nearest of you. What a bomber carries is for the first defence in its way, and for you only once nothing is
    let prey: Person | null = null, pd = Infinity; for (const p of up) { const d = p.pos.distanceToSquared(z.pos); if (d < pd) { pd = d; prey = p; } } m.prey = prey; const busy = this.climbs.busy(z); if (!busy) this.aim(z, m);
    const mark = b.blast ? w.nearest(z.pos) : null, at = busy ? -1 : w.against(z.pos, 1.15), barred = at >= 0 && this.blocked(z, m, at);
    if (b.blast && (barred || (!!mark && mark.gap < 1.6) || (!!prey && pd < 2.2 ** 2))) { m.fuse = b.blast.fuse; this.hooks.armed(z); return; }
    if (prey && b.swipe && pd < b.swipe.reach ** 2 && Math.abs(prey.pos.y - z.pos.y) < 2.2 * b.scale) {
      z.vel.set(0, 0, 0); if (busy) this.climbs.settle(z, m, dt); z.yaw = Math.atan2(-(prey.pos.x - z.pos.x), -(prey.pos.z - z.pos.z));
      if (m.swing <= 0) { m.swing = b.swipe.every; z.recoil = 1; const dir = new THREE.Vector3().subVectors(prey.pos, z.pos).setY(0).normalize(), h: Hit = { zone: "torso", point: prey.chest(new THREE.Vector3()), dir, damage: b.swipe.damage, from: z, weapon: b.weapon, distance: Math.sqrt(pd), tags: noTags() }; this.hooks.mauled(z, prey, h, prey.hurt(h)); }
      return;
    }
    if (this.climbs.step(z, m, prey, barred ? at : -1, dt)) return;
    // a defence in the way is beaten on until it gives
    if (barred) { z.vel.set(0, 0, 0); if (m.swing <= 0) { m.swing = 0.9; z.recoil = 1; } w.hurt(at, b.pound * (this.frantic ? FRENZY : 1) * dt); return; }
    const wx = z.pos.x, wz = z.pos.z; MOVES[m.move](this, z, m, dt);
    // going back and forth over the same spot, as at the foot of a stair: it feels its way past
    m.careful -= dt; if (z.pos.distanceToSquared(m.last) > STRIDE * STRIDE) { m.last.copy(z.pos); m.idle = 0; } else if ((m.idle += dt) > DITHER) { m.idle = 0; m.careful = DITHER; m.look = 0; }
    // somewhere it can't get out of: it starts again from where it came in. A few in there together keep pushing one another about, so standing still is no sign of it
    if (m.far < 500) m.lost = 0; else if ((m.lost += dt) > LOST) { m.lost = 0; m.look = 0; z.pos.copy(this.nav.footing(vec(this.base.gates[0]!), 8)); m.floor = z.pos.y; }
    if (Math.hypot(z.pos.x - wx, z.pos.z - wz) < m.march * dt * 0.2) { if ((m.stuck += dt) > 6) m.stuck = m.look = 0; } else m.stuck = 0;
  }
  /** Whether the defence it's up against is between it and where it's going. */
  private blocked(z: Bot, m: Mind, i: number) { const to = m.to, { block: b, at } = this.wards.list[i]!, side = (p: THREE.Vector3) => (p.z - at.z) * b.ux - (p.x - at.x) * b.uz; return side(z.pos) * side(to) <= 0 || this.wards.gap(i, to) < 1.2 || this.wards.gap(i, z.pos) < 0.5; }
  /** Keeps them from standing in one another. */
  private apart() {
    // in order from west to east, each only has to look as far east as the widest pair could touch. The order hardly changes from one step to the next, so putting it right costs next to nothing
    const zs = this.row; let n = 0; for (const z of zs) if (z.alive && !standOf(z)) zs[n++] = z; zs.length = n; for (let i = 1; i < n; i++) { const z = zs[i]!; let k = i - 1; for (; k >= 0 && zs[k]!.pos.x > z.pos.x; k--) zs[k + 1] = zs[k]!; zs[k + 1] = z; }
    for (let i = 0; i < n; i++) { const a = zs[i]!; if (this.climbs.busy(a)) continue; const ma = this.minds.get(a)!; for (let k = i + 1; k < n; k++) { const b = zs[k]!, dx = b.pos.x - a.pos.x; if (dx > WIDEST) break; if (this.climbs.busy(b)) continue; const dz = b.pos.z - a.pos.z; if (dz > WIDEST || dz < -WIDEST) continue; const mb = this.minds.get(b)!, d2 = dx * dx + dz * dz, r = GIRTH * (ma.breed.scale + mb.breed.scale); if (d2 >= r * r || d2 < 1e-6 || Math.abs(ma.floor - mb.floor) > 2) continue; const d = Math.sqrt(d2), push = (r - d) / d, /* where only one fits, three pushing each other equally hard would stand there for ever, so there one goes first */ mine = ma.careful > 0 || mb.careful > 0 ? (a.id < b.id ? 0.1 : 0.9) : 0.5; this.nudge(a, ma, -dx * push * mine, -dz * push * mine); this.nudge(b, mb, dx * push * (1 - mine), dz * push * (1 - mine)); } }
  }
  private nudge(z: Bot, m: Mind, x: number, z2: number) { if (this.wards.shut(z.pos.x + x, z.pos.z + z2, m.floor) && !this.wards.shut(z.pos.x, z.pos.z, m.floor)) return; if (this.nav.at(z.pos.x + x, m.floor, z.pos.z + z2, 0.6) >= 0) { z.pos.x += x; z.pos.z += z2; } }
  /** One has died, however it happened. What it carried only goes off if that was hit. */
  private died(z: Bot, m: Mind) { m.done = true; m.fell = this.now + (m.breed.giant ? 6 : 0); this.killed++; this.climbs.forget(z); /* only the ways in are learnt. Close by they just come, or they would all end up at your back */ if (!m.prey || m.prey.pos.distanceTo(z.pos) > CHARGE) this.wits.mark(z.pos.x, z.pos.z); /* one caught in a bomber's blast is down to whoever set the bomber off */ let by = z.wound?.by ?? z; if (by !== z && by instanceof Bot && by.team === 1) by = by.wound?.by ?? by; this.hooks.paid?.(z, m.kind, by, softly.get(z) ?? false, this.called.has(z)); if (m.breed.blast && lit.has(z)) { this.blasts.push({ at: z.pos.clone().setY(z.pos.y + 1), breed: m.breed, by: z, t: CHAIN }); } }
  private slay(z: Bot, at: THREE.Vector3, dir: THREE.Vector3, by: Actor = z, weapon = BREEDS.bomber.weapon) { if (!z.alive) return; z.hurt({ zone: "torso", point: at.clone(), dir, damage: 1e5, from: by, weapon, distance: 0, tags: { ...noTags(), by: "blast" } }); this.hooks.fell(z, at, dir, by, weapon); }
  /** Something goes off at `at`: zombies, defences and anybody standing near take it, less the farther off they are. A bomber's own, and whatever else may be called down on them later. `by` gets the kills.
   * @param breach what a defence right beside it loses; a blast from your own side leaves them alone @param breed what carried it, for whoever shows it */
  blast(at: THREE.Vector3, radius: number, damage: number, by: Actor, breach = 0, breed: Breed = BREEDS.bomber, weapon = breed.weapon) {
    if (by instanceof Bot) this.hooks.boom(at, breed, by);
    const center = new THREE.Vector3(), limit = radius * radius;
    for (const z of this.bots) {
      if (!z.alive) continue;
      const c = this.mid(z, center), d2 = Math.min(c.distanceToSquared(at), z.pos.distanceToSquared(at));
      if (d2 >= limit) continue;
      const d = Math.sqrt(d2), hit = damage * (1 - d / radius);
      if (hit < 1 || !this.world.clear(at, c, -1, 0)) continue;
      const tough = !!BREEDS[this.kindOf(z)].spots, dir = c.clone().sub(at).normalize(); dir.y += 0.5;
      // a blast gets under a thick hide better than a round does, though nothing like a hit where it's soft
      if (z.hurt({ zone: tough ? "head" : "torso", point: c.clone(), dir, damage: tough ? hit * BLUNT : hit, from: by, weapon, distance: d, tags: { ...noTags(), by: "blast" } })) this.hooks.fell(z, at, dir, by, weapon);
    }
    this.climbs.blast(at, radius); if (breach) this.wards.blast(at, breed.blast!.wide, breach);
    const near = radius * NEAR; if (by.team === 1) for (const p of this.people()) { if (!p.alive || p.down) continue; const c = p.chest(new THREE.Vector3()), d = Math.min(c.distanceTo(at), p.pos.distanceTo(at)), hit = damage * (1 - (d / near) ** 2); if (d > near || hit < 1 || !(this.world.clear(at, c, -1, 0) || this.world.clear(at, p.head(new THREE.Vector3()), -1, 0))) continue; const h: Hit = { zone: "torso", point: c, dir: c.clone().sub(at).normalize(), damage: hit, from: by, weapon: breed.weapon, distance: d, tags: { ...noTags(), by: "blast" } }; this.hooks.mauled(by as Bot, p, h, p.hurt(h)); }
  }
  /** It's well up something, on its own hands or on the others'. */ climbing(z: Bot) { const m = this.minds.get(z); return !!m && this.climbs.busy(z) && z.pos.y - m.floor > 0.9; }
  /** It's all the way out of the ground. */ risen(z: Bot) { return (this.minds.get(z)?.rise ?? 0) <= 0; }
  /** The middle of one, whether or not anybody has posed it. */
  mid(z: Bot, out: THREE.Vector3) { return this.draws ? z.chest(out) : out.copy(z.pos).setY(z.pos.y + 1.25 * BREEDS[this.kindOf(z)].scale); }
  /** Whether there's nothing but air between `from` and the middle of one. */
  /** Where somebody at `from` who knows them would aim. That's the glow on a giant if it's in sight, and the middle of the body on anything else: a bomber's charge is left for you. @returns whether it's a soft place */
  mark(from: THREE.Vector3, z: Bot, out: THREE.Vector3) { if (BREEDS[this.kindOf(z)].spots && (from.x - z.pos.x) * -Math.sin(z.yaw) + (from.z - z.pos.z) * -Math.cos(z.yaw) > 0 && this.world.clear(from, this.soft(z, out), -1, 0)) return true; this.mid(z, out); return false; }
  sees(from: THREE.Vector3, z: Bot) { return this.world.clear(from, this.mid(z, Q3), -1, 0); }
  /** One has just been killed by something that isn't a round anybody fired. */
  dropped(z: Bot, at: THREE.Vector3, dir: THREE.Vector3, by: Actor, weapon: string) { this.hooks.fell(z, at, dir, by, weapon); }
  /** Where to shoot one: a weak spot if it has them, or its head. */
  soft(z: Bot, out: THREE.Vector3) { const b = BREEDS[this.kindOf(z)]; if (this.draws) return b.spots ? out.copy(spotsOf(z, b, spots)[0]!) : z.head(out); return out.copy(z.pos).setY(z.pos.y + (b.giant?.knee ? 0.5 : b.spots ? 1.3 : 1.6) * b.scale); }
  /** Takes every defence out of the world. */
  close() { this.wards.clear(); }
  /** A flash in its face, or paint in its eyes: it stands there for a while. A titan shakes it off sooner. */
  blind(z: Bot, secs: number) { const m = this.minds.get(z); if (m) m.dazed = Math.max(m.dazed, m.breed.spots ? secs * 0.35 : secs); }
  /** Stalls the small zombies directly below a bucket, where the water can reach them. */
  drench(from: THREE.Vector3, radius: number, secs: number) {
    const reach = radius * radius;
    let closest: Bot | null = null, nearest = reach;
    for (const z of this.bots) {
      if (!z.alive || z.pos.y > from.y - 1.8) continue;
      const x = z.pos.x - from.x, dz = z.pos.z - from.z, d = x * x + dz * dz;
      if (d >= reach) continue;
      const m = this.minds.get(z);
      if (!m || m.breed.giant || m.fuse >= 0 || !this.sees(from, z)) continue;
      m.dazed = Math.max(m.dazed, secs);
      if (d < nearest) { closest = z; nearest = d; }
    }
    return closest ? closest.pos.clone().setY(closest.pos.y + 0.12) : null;
  }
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
