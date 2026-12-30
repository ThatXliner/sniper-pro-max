import * as THREE from "three";
import type { Collision } from "../engine/world";
import type { Cry, Crown, LooseThing, Part, Sheet as Cloth } from "../world/kit";
import type { Fx } from "./fx";
import { dice } from "./panes";
import { hangs, SETTLES, tearsAt, Torn } from "./torn";
import { airtime, reaches, type Sheet, type Shelf } from "./shelves";

/** Where something met a loose thing. */
export interface Touch { i: number; point: THREE.Vector3; distance: number }
/** A stretch of a fall with nothing in the way: from `p` at `t` seconds, setting off at `v`. */
interface Leg { t: number; p: THREE.Vector3; v: THREE.Vector3 }
/** How one thing comes down, from start to finish. It's worked out once, when it lets go, so where it is depends only on how long ago that was. */
interface Way { /** which way it slides, and seconds until it's over the edge */ down: THREE.Vector3; slide: number; legs: Leg[]; /** when it first lands, and when it lies still */ lands: number; ends: number; /** where it ends up, or null if that's nowhere anybody can see */ rest: THREE.Vector3 | null; lie: THREE.Quaternion; axis: THREE.Vector3; spin: number; /** how much of a heap there's room for */ room: number; /** for what spills: the edge it runs over */ edge: THREE.Vector3 | null; /** for one that rolls: how far it would go and in how many seconds, how far it gets, half its depth that way, and whether it falls over there */ roll?: { would: number; secs: number; far: number; deep: number; tips: boolean }; /** for one that topples: the bit of rim it goes over, how far round it gets, in radians, and in how many seconds */ tip?: { rim: THREE.Vector3; to: number; secs: number }; /** for cloth: how it hangs by now */ torn?: Torn; /** for a book: the pages that come out of it */ sheets: Sheet[]; /** when the last of those is down too */ still: number; /** for snow: what it breaks up into */ chunks?: Chunk[] }
/** One of the uneven chunks a lump of snow breaks up into. Everything is in metres from the middle of it, `x` along the edge and `z` down the slope. */
export interface Chunk { x: number; z: number; /** its four corners, from its own middle */ corners: readonly (readonly [x: number, z: number])[]; /** seconds it holds on for, and seconds from then until it's over the edge */ wait: number; over: number; axis: THREE.Vector3; spin: number; seed: number; /** how much of it is left by the time it lands, from 0 to 1. The rest has gone to powder */ keeps: number }
/** What has happened to one thing since it was hit. */
export interface Fall { /** seconds since, and how many of those it held on for */ age: number; wait: number; point: THREE.Vector3; push: THREE.Vector3; way: Way | null; /** nothing about it changes any more */ done: boolean }

/** Seconds until a tree has shed all it will, metres a second that comes down through it, and how far above the hit it starts. */
const SHEDS = 2.4, COMES = 6.5, ABOVE = 0.9;
const G = 9.81, DOWN = new THREE.Vector3(0, -1, 0);
/** The furthest in from the front of a cabinet that a round still finds what stands there, in metres. */
const DEEP = 1.5;
/** Things in one bunch, for ruling out a lot of them at once. They're made in order, so the ones next to each other here mostly are on the map too. */
const BUNCH = 16;
/** As many as one blast or one hard landing brings down, the nearest first. */
const MOST = 24;
/** As many as a knock on what they hang on shakes off, from how far round it, and the seconds until the last of them goes. */
const SHAKEN = 34, ROUND = 3.6, RAINS = 1.6;
/** Seconds sand runs out of a hole. */
const RUNS = 2.6;
/** Seconds a mound runs out for. */
const SPILLS = 4;
/** How fast a bag sets off on its wheels, in metres a second, and the most and least it goes. */
const PACE = 3.6, GOES = [4, 6.5] as const;
/** Seconds it takes to fall over against a wall. */
const TIPS = 0.5;
/** Seconds something a metre high takes to go over, and how long it knocks about on the floor after. */
const OVER = 0.78, KNOCKS = 0.75;
/** Which ways round from the hit something that topples may go, the first with room for it. */
const ASIDE = [0, 0.4, -0.4, 0.85, -0.85, 1.4, -1.4, 2.2, -2.2, Math.PI] as const;
/** The most chunks a lump of snow breaks up into. */
export const CHUNKS = 6;
/** Seconds a chunk of snow takes to sink into the heap, and the heap to grow. */
const SINKS = 0.18, GROWS = 0.45;
/** Seconds after which anything has come to rest. */
const SETTLED = 16;
/** Lumps no further apart than this, in metres, lie up against each other. */
const TOUCH = 0.3;
/** Seconds between two sounds of a kind, or a dozen icicles would be one loud bang. */
const APART = 0.05;
/** Seconds until torn cloth has dropped as far as it goes, and flaps. */
const FLAPS = 0.6;
/** Books one round may bring down besides the one it hits, and a blast in all. */
const ROW = 4, HEAP = 14;
/** Seconds before a tree that has just burst can do it again, so that a load of shot is one burst and a long burst of fire is several. */
const AGAIN = 0.45;
/** How many of a tree's leaves are shaken off all over it, for each that flies out of the hit, and how much of a burst a blast makes of it. */
const SHOOK = 0.35, BLOWN = 0.45;
/** Leaves worked out in one frame, in all. The rest of a burst joins in over the next few, already as far out as they would have got. */
const AFRAME = 80;
/** Pages out of a book that's hit, and out of one that only comes along. */
const PAGES = 11, FEW = 3;
const V = (v: readonly number[]) => new THREE.Vector3(v[0], v[1], v[2]);

/** The loose things of a map: what meets them, how they come down and what's left. All of it is for show, and every screen works it out for itself from the rounds and blasts it already sees. */
export class LooseThings {
  /** everything that has been hit since the round began */ readonly falls = new Map<number, Fall>(); /** goes up whenever something looks different */ turn = 0; private live = new Set<number>(); /** the ball round each thing, then round each bunch */ private balls: Float32Array; private bunches: Float32Array; private riders: number[]; private mute = false; private clock = 0; /** when each sound was last made */ private said = new Map<string, number>(); /** trees that still have leaves to work out */ private making = new Map<number, Generator<void>>();
  constructor(readonly list: readonly LooseThing[], private world: Pick<Collision, "cast"> | null, private fx: Pick<Fx, "emit" | "bit"> | null = null, private noise: (cry: Cry, at: THREE.Vector3) => void = () => {}, /** where a machine has taken one of its parts, or null for where it was built */ private carried: (p: Part) => THREE.Matrix4 | null = () => null, /** the books of the map. They come after everything in `list`, by number */ readonly shelf: Shelf | null = null, /** shakes the leaves within `reach` of a spot */ private shiver: (at: THREE.Vector3, reach: number, hard: number) => void = () => {}) {
    this.riders = list.flatMap((t, i) => (t.on ? [i] : []));
    this.balls = new Float32Array(list.length * 4); this.bunches = new Float32Array(Math.ceil(list.length / BUNCH) * 4); list.forEach((t, i) => this.balls.set([...t.at, Math.hypot(...t.half)], i * 4));
    for (let b = 0; b * BUNCH < list.length; b++) { const box = new THREE.Box3(), all = list.slice(b * BUNCH, (b + 1) * BUNCH); for (const t of all) box.expandByPoint(V(t.at)); const c = box.getCenter(new THREE.Vector3()); this.bunches.set([c.x, c.y, c.z, Math.max(...all.map((t) => c.distanceTo(V(t.at)) + Math.hypot(...t.half)))], b * 4); }
  }
  get moving() { return this.live.size > 0; }
  /** Whether it's still where the map put it. */
  whole(i: number) { return !this.falls.has(i); }
  /** Thing `i`, which past the end of the list is a book. */
  thing(i: number): LooseThing | undefined { return this.list[i] ?? (this.shelf && i - this.list.length < this.shelf.count ? this.shelf.thing(i - this.list.length) : undefined); }
  /** Which of the things that swing it hangs from, if it hangs at all. A book never does. */
  hangs(i: number) { return this.thing(i)?.hangs; }
  /** Everything back where it was. */
  clear() { if (!this.falls.size) return; this.falls.clear(); this.live.clear(); this.making.clear(); this.turn++; }

  /** Whether a line passes a ball: `o` is where in `balls` it is. */
  private near(balls: Float32Array, o: number, p: THREE.Vector3, d: THREE.Vector3, reach: number) { const x = balls[o]! - p.x, y = balls[o + 1]! - p.y, z = balls[o + 2]! - p.z, r = balls[o + 3]!, t = Math.min(reach, Math.max(0, x * d.x + y * d.y + z * d.z)), a = x - d.x * t, b = y - d.y * t, c = z - d.z * t; return a * a + b * b + c * c <= r * r; }
  /** Whether there's nothing there to hit, or a tree that's still in the middle of its last burst. */
  private gone(i: number) { if (this.falls.has(i)) return true; const { crown } = this.list[i]!; if (crown) for (const j of this.live) { const f = this.falls.get(j)!; if (this.list[j]?.crown === crown && f.age < f.wait + AGAIN) return true; } return false; }
  /** How far along a line thing `i` is, or -1 if it's missed or has gone. */
  private into(i: number, p: THREE.Vector3, d: THREE.Vector3, best: number, reach: number) {
    const { at, axes, half, front, crown } = this.list[i]!, x = at[0] - p.x, y = at[1] - p.y, z = at[2] - p.z; let far = Math.min(best, reach);
    // a round that stops on the front of what it stands in goes on in to where it is
    if (front) { const [a, b, c] = axes[2], s = -(d.x * a + d.y * b + d.z * c); if (s > 0.1 && Math.abs(-(x * a + y * b + z * c) - s * reach - front) < 0.06) far = Math.min(best, reach + (front * 2) / s); }
    if (!this.near(this.balls, i * 4, p, d, far) || this.gone(i)) return -1; if (crown) return this.among(crown, p, d, far); let t0 = 0, t1 = far;
    for (let k = 0; k < 3 && t0 <= t1; k++) { const a = axes[k]!, o = x * a[0] + y * a[1] + z * a[2], s = d.x * a[0] + d.y * a[1] + d.z * a[2], h = half[k]!; if (Math.abs(s) < 1e-7) { if (Math.abs(o) > h) t1 = -1; continue; } const u = (o - h) / s, w = (o + h) / s; t0 = Math.max(t0, Math.min(u, w)); t1 = Math.min(t1, Math.max(u, w)); }
    return t0 <= t1 ? t0 : -1;
  }
  /** How far along a line the first leaves are, where the round goes into them. */
  private among({ clumps, r }: Crown, p: THREE.Vector3, d: THREE.Vector3, far: number) { let best = -1; for (const [x, y, z] of clumps) { const a = x - p.x, b = y - p.y, c = z - p.z, t = a * d.x + b * d.y + c * d.z; if (t >= 0 && t <= (best < 0 ? far : best) && a * a + b * b + c * c - t * t < r * r) best = t; } return best < 0 ? best : Math.max(0, best - r * 0.7); }
  /** A spot as it would be from thing `i` if no machine had moved it, and the middle of thing `i` where it is now. */
  private from(i: number, p: THREE.Vector3) { const { on } = this.list[i]!, m = on && this.carried(on); return m ? P1.copy(p).applyMatrix4(BACK.copy(m).invert()) : p; }
  private mid(i: number) { const { at, on } = this.thing(i)!, m = on && this.carried(on), v = V(at); return m ? v.applyMatrix4(m) : v; }
  /** The first thing between `p` and `reach` metres on that's still where it was. */
  meet(p: THREE.Vector3, d: THREE.Vector3, reach: number): Touch | null {
    let who = -1, far = Infinity; const { list, bunches } = this, n = list.length;
    for (let b = 0; b * BUNCH < list.length; b++) {
      if (!this.near(bunches, b * 4, p, d, Math.min(far, reach + DEEP))) continue;
      for (let i = b * BUNCH; i < Math.min(list.length, (b + 1) * BUNCH); i++) {
        if (list[i]!.on) continue; const t = this.into(i, p, d, far, reach); if (t >= 0) { who = i; far = t; }
      }
    }
    for (const i of this.riders) { const m = this.falls.has(i) ? null : this.carried(list[i]!.on!); if (m) { BACK.copy(m).invert(); P1.copy(p).applyMatrix4(BACK); D1.copy(d).transformDirection(BACK); } const t = this.into(i, m ? P1 : p, m ? D1 : d, far, reach); if (t >= 0) { who = i; far = t; } }
    const book = this.shelf?.meet(p, d, Math.min(far, reach), (i) => this.falls.has(n + i) || this.shaken(i)); if (book && book.distance < (who < 0 ? Infinity : far)) { who = n + book.i; far = book.distance; }
    return who < 0 ? null : { i: who, point: p.clone().addScaledVector(d, far), distance: far };
  }
  /** Whether another round has only just hit the shelf right there, or one that skims along a row would clear all of it. */
  private shaken(i: number) { for (const k of this.live) { const f = this.falls.get(k)!; if (k >= this.list.length && !f.age && !f.wait && f.point.distanceTo(S4.fromArray(this.shelf!.middle(i))) < 0.6) return true; } return false; }
  /** Whether a spot is on one, there or gone, or on the open front of what it stands in, where a mark would be left hanging in the air. */
  on(at0: THREE.Vector3) { const { balls } = this; return !!this.shelf?.on(at0) || this.list.some(({ at, axes, half, drawn, prop, on, front = 0, sheet }, i) => { if (sheet) return clothed(sheet, at0); if (!drawn.size && !prop && !on) return false; const p = this.from(i, at0), x = p.x - at[0], y = p.y - at[1], z = p.z - at[2], r = balls[i * 4 + 3]! + 0.03 + front * 2; return x * x + y * y + z * z < r * r && axes.every((a, k) => Math.abs(x * a[0] + y * a[1] + z * a[2]) < half[k]! + 0.03 + front * [0.6, 1, 1][k]!); }); }

  /** Something hits thing `i`. `push` is which way, as long as the knock is hard (see `kick`). It may bring some of its neighbours along. */
  strike(i: number, point: THREE.Vector3, push: THREE.Vector3) {
    const t = this.thing(i); if (!t || this.falls.has(i)) return; if (t.kind.runs) return this.sweep(i, point, push, 0); this.shed(i, point, push, 0); if (i >= this.list.length) return this.topple(point, push); const { shy } = t.kind; if (!shy) return;
    // the further off the next one is, the longer it holds on, and the likelier it stays
    const roll = dice(i, 3, point), at = V(t.at); this.list.forEach((o, j) => { if (o.kind.off?.[0] !== t.kind.off?.[0]) return; const far = this.gap(j, at) - Math.max(t.half[0], t.half[2]); if (far > shy || this.falls.has(j)) return; if (roll() < 0.75 - (0.5 * Math.max(0, far)) / shy) this.shed(j, V(o.at), push.clone().multiplyScalar(0.2), roll(0.08, 0.3) + Math.max(0, far) * 0.25); });
  }
  /** Lets go of one thing and all of its sort that lies up against it, and up against that, the further from the hit the later. A gap stops it. */
  private sweep(i: number, point: THREE.Vector3, push: THREE.Vector3, wait: number) {
    const { kind } = this.list[i]!, soft = push.clone().multiplyScalar(0.2), roll = dice(i, 7, point), all = [i], rest = new Set(this.list.flatMap((o, j) => (o.kind === kind && j !== i && !this.falls.has(j) ? [j] : [])));
    for (const j of all) { const { at, half } = this.list[j]!, mid = V(at), reach = Math.max(half[0], half[2]) + TOUCH; for (const n of rest) if (this.gap(n, mid) < reach) { rest.delete(n); all.push(n); } }
    this.shed(i, point, push, wait); for (const j of all.slice(1)) { const at = V(this.list[j]!.at); this.shed(j, at, soft, wait + at.distanceTo(point) / kind.runs! + roll(0, 0.12)); }
  }
  /** The books round one that's hit come out after it, more of them for a bigger gun. */
  private topple(point: THREE.Vector3, push: THREE.Vector3) { const roll = dice(0, 4, point), hard = push.length(); let left = Math.min(ROW, 1 + Math.floor(hard * 9 + roll())); for (const { i, far } of this.shelf!.near(point, 0.26 + Math.min(0.2, hard * 0.4))) { const k = this.list.length + i; if (left <= 0) return; if (this.falls.has(k) || roll() < 0.35) continue; left--; this.shed(k, V(this.shelf!.middle(i)), push.clone().multiplyScalar(0.3), 0.04 + far * roll(0.3, 1.1)); } }
  /** Lets go of one thing by itself, `wait` seconds from now. */
  shed(i: number, point: THREE.Vector3, push: THREE.Vector3, wait: number) { if (!this.thing(i) || this.falls.has(i)) return; this.falls.set(i, { age: 0, wait, point: point.clone(), push: push.clone(), way: null, done: false }); this.live.add(i); this.turn++;
    // whatever stood on it has nothing to stand on, unless it's stuck to a wall as well
    const t = this.thing(i)!; if (t.kind.does === "drops" && t.kind.flies) this.list.forEach((o, j) => { const up = o.at[1] - o.half[1] - t.at[1] - t.half[1]; if (o.kind !== t.kind || this.falls.has(j) || up > 0.03 || up < -0.09 || Math.abs(o.at[0] - t.at[0]) > o.half[0] + t.half[0] || Math.abs(o.at[2] - t.at[2]) > o.half[2] + t.half[2]) return; this.shed(j, V(o.at), push.clone().multiplyScalar(0.3), wait + 0.07); });
    if (t.kind.stands) { const top = t.at[1] + t.half[1]; this.list.forEach((o, j) => { if (o.kind.stands && Math.abs(o.at[1] - o.half[1] - top + 0.06) < 0.03 && Math.hypot(o.at[0] - t.at[0], o.at[2] - t.at[2]) < Math.min(t.half[0], t.half[2])) this.shed(j, V(o.at), push.clone().multiplyScalar(0.6), wait + 0.05); }); }
    // on its way down a roof it takes along whatever lies there
    if (t.kind.does !== "slides" || t.axes[2][1] > -0.1) return; const [a, n, d] = t.axes; this.list.forEach((o, j) => { if (o.kind.does !== "slides" || this.falls.has(j)) return; const x = o.at[0] - t.at[0], y = o.at[1] - t.at[1], z = o.at[2] - t.at[2], on = x * d[0] + y * d[1] + z * d[2]; if (on > 0.1 && on < t.far && Math.abs(x * a[0] + y * a[1] + z * a[2]) < t.half[0] && Math.abs(x * n[0] + y * n[1] + z * n[2]) < 0.2) this.shed(j, new THREE.Vector3(...o.at), push.clone().multiplyScalar(0.3), wait + 0.05 + on * 0.06); });
  }
  /** What they hang on is knocked at a point, and some of those near it are shaken off: a few at once, and the rest as it swings. */
  shake(on: number, at: THREE.Vector3, push: THREE.Vector3) {
    let left = SHAKEN; const roll = dice(on, 8, at); for (const { i, far } of this.close(at, ROUND)) { if (left <= 0) break; if (this.list[i]!.hangs !== on || roll() > 0.7) continue; left--; this.shed(i, V(this.list[i]!.at), push.clone().multiplyScalar(0.3), far * 0.08 + roll() ** 2 * RAINS); }
  }
  /** From a point to the nearest bit of a thing, more or less. */
  private gap(i: number, to: THREE.Vector3) { const p = this.from(i, to), { at, axes, half } = this.list[i]!, x = p.x - at[0], y = p.y - at[1], z = p.z - at[2]; let s = 0; for (let k = 0; k < 3; k++) { const a = axes[k]!; s += Math.max(0, Math.abs(x * a[0] + y * a[1] + z * a[2]) - half[k]!) ** 2; } return Math.sqrt(s); }
  /** Whatever is still up within `reach` of a point, nearest first. */
  private close(to: THREE.Vector3, reach: number) { const all: { i: number; far: number }[] = []; for (let i = 0; i < this.list.length; i++) { const at = this.from(i, to), o = i * 4, b = this.balls, r = reach + b[o + 3]!; if ((b[o]! - at.x) ** 2 + (b[o + 1]! - at.y) ** 2 + (b[o + 2]! - at.z) ** 2 > r * r || this.falls.has(i)) continue; const far = this.gap(i, to); if (far < reach) all.push({ i, far }); } return all.sort((a, b) => a.far - b.far || a.i - b.i); }
  /** A blast brings down what it can get to. `sees` says whether anything stands between it and a point. */
  blast(at: THREE.Vector3, hard: number, reach: number, sees: (p: THREE.Vector3) => boolean) {
    if (!hard) return; let left = MOST; for (const { i, far } of this.close(at, reach)) { if (left <= 0) break; if (this.gone(i)) continue; const { crown, kind, at: at0, half } = this.list[i]!, mid = crown ? V(crown.clumps.reduce((a, b) => (at.distanceToSquared(S1.fromArray(b)) < at.distanceToSquared(S2.fromArray(a)) ? b : a))) : kind.does === "trickles" ? V(at0.map((v, j) => THREE.MathUtils.clamp(at.getComponent(j), v - half[j]!, v + half[j]!))) : this.mid(i), way = mid.clone().sub(at), off = way.length(); way.normalize(); if (!sees(mid.clone().addScaledVector(way, -Math.min(off * 0.9, (crown?.r ?? this.balls[i * 4 + 3]!) + 0.1 + (this.list[i]!.front ?? 0))))) continue; left--; const push = way.multiplyScalar(hard * (1 - far / reach)), wait = far * 0.03 + dice(i, 5, at)(0, 0.12); if (this.list[i]!.kind.runs) this.sweep(i, mid, push, wait); else this.shed(i, mid, push, wait); }
    left = HEAP; for (const { i, far } of this.shelf?.near(at, reach * 0.7) ?? []) { const k = this.list.length + i, roll = dice(k, 5, at); if (left <= 0) break; if (this.falls.has(k) || roll() < 0.6) continue; const mid = V(this.shelf!.middle(i)); if (!sees(mid.clone().addScaledVector(V(this.shelf!.thing(i).axes[2]), 0.16))) continue; left--; this.shed(k, mid, mid.clone().sub(at).setLength(hard * (1 - far / reach)), 0.02 + far * 0.03 + roll(0, 0.15)); }
  }
  /** Somebody lands hard. What's shy and close by may let go. */
  thud(at: THREE.Vector3, reach = 2.4) { let left = MOST / 3; for (const { i, far } of this.close(at, reach)) { const { kind, at: mid } = this.list[i]!; if (!kind.shy || left <= 0) continue; const roll = dice(i, 6, at); if (roll() > 0.85 - 0.6 * (far / reach)) continue; left--; this.shed(i, V(mid), DOWN.clone().multiplyScalar(0.05), roll(0.05, 0.4)); } }

  update(dt: number) { this.clock += dt; if (!this.live.size) return; this.turn++; for (const i of this.live) this.step(i, this.falls.get(i)!, dt); if (this.making.size) { const each = Math.ceil(AFRAME / this.making.size); for (const i of this.making.keys()) this.make(i, each); } }
  /** Works out up to `most` more leaves of a tree. */
  private make(i: number, most: number) { const all = this.making.get(i)!, w = this.falls.get(i)!.way!; while (most-- > 0) if (all.next().done) { this.making.delete(i); w.still = done(w); return; } }
  private step(i: number, f: Fall, dt: number) {
    const was = f.age; f.age += dt; if (f.age < f.wait) return; const { kind } = this.thing(i)!, first = !f.way; f.way ??= this.route(i, f); const w = f.way, t = f.age - f.wait, before = first ? 0 : was - f.wait, quiet = this.mute, /** a whole roof of it trails less from each lump */ puffs = kind.runs ? 8 : 20;
    if (first && !quiet) this.leave(i, f);
    if (kind.does === "spills") { if (!quiet && w.edge && Math.floor(t * 40) > Math.floor(before * 40)) this.run(i, w, t); } else if (kind.does === "trickles") { if (!quiet && kind.dust && Math.floor(t * 40) > Math.floor(before * 40)) this.pour(i, f, t); } else if (kind.does === "slides" && t < w.slide && !quiet && kind.dust && Math.floor(t * puffs) > Math.floor(before * puffs)) this.dust(this.spot(i, t, S5), 1, kind.dust.hex, 0.5, 0.5);
    if (kind.does === "sheds" && !quiet && t < w.lands && Math.floor(t * 30) > Math.floor(before * 30)) this.cascade(i, t);
    // what will be a heap comes apart as it goes over the edge, and trails after itself
    if (kind.leaves === "heap" && t >= w.slide && t < w.lands && !quiet) { if (before <= w.slide) this.crumbs(i, this.spot(i, t), 0.9); if (kind.dust && Math.floor(t * 1.5 * puffs) > Math.floor(before * 1.5 * puffs)) { this.dust(this.spot(i, t, S5), 1, kind.dust.hex, 0.6, 0.6); /* and some off one of its chunks, wherever that is */ if (w.chunks) { this.chunk(i, w.chunks[Math.floor(Math.random() * w.chunks.length)]!, S6, Q1); this.dust(S6, 2, kind.dust.hex, 0.4, 0.8); } } }
    if (kind.glints && t < w.lands && !quiet && Math.floor(t * 40) > Math.floor(before * 40)) this.glint(this.spot(i, t, S5), t, kind.glints[(i + Math.floor(t * 40)) % kind.glints.length]!);
    if (w.torn) { w.torn.to(t); if (!quiet && before < FLAPS && t >= FLAPS) this.say(kind.land, f.point); }
    if (kind.does !== "tears" && kind.does !== "bursts" && kind.does !== "trickles" && kind.does !== "spills" && (!w.roll || w.legs.length || w.roll.tips) && before < w.lands && t >= w.lands && w.rest && !quiet) this.arrive(i, w);
    if (t < w.still) return; this.live.delete(i); if (kind.does === "trickles") this.falls.delete(i); else f.done = true;
  }

  /** Works out how a thing comes down, with a few looks at what's under it. */
  private route(i: number, f: Fall): Way { const way = this.course(i, f); if (i >= this.list.length) way.sheets = this.pages(i, f); const crown = this.list[i]?.crown; if (crown) { const all = this.leaves(i, f, crown, way.sheets); if (this.mute) while (!all.next().done); else { this.making.set(i, all); way.still = Infinity; return way; } } way.still = done(way); return way; }
  private course(i: number, f: Fall): Way {
    const t = this.thing(i)!, { kind } = t, roll = dice(i, 11, f.point), at = V(t.at), thin = t.half.indexOf(Math.min(...t.half)), way: Way = { down: V(t.axes[2]), slide: 0, legs: [], lands: 0, ends: 0, rest: null, lie: new THREE.Quaternion(), axis: V(t.axes[0]), spin: 0, room: 1, edge: null, sheets: [], still: 0 };
    if (kind.does === "bursts" || kind.does === "scatters") { way.ends = AGAIN; return way; } if (kind.does === "trickles") { way.ends = RUNS; return way; }
    if (t.sheet) { way.torn = new Torn(t.sheet, tearsAt(t.sheet, f.point), f.point, f.push); way.ends = SETTLES; return way; }
    if (kind.does === "spills") { this.brink(t, f, way); way.ends = SPILLS; return way; }
    if (kind.does === "rolls" && this.wheel(i, f, way, roll)) return way;
    if (kind.does === "topples" && this.tip(t, f, way, roll)) return way;
    if (kind.does === "sheds") { way.rest = at.clone().setY(at.y - t.half[1]); way.lands = Math.min(SHEDS, (this.sill(i) - way.rest.y) / COMES); way.ends = SHEDS; return way; }
    const slope = way.down, v = new THREE.Vector3(); if (t.either && slope.dot(f.push) < 0) slope.negate(); const flies = kind.flies ?? 0, a = kind.does !== "slides" || t.far <= 0 ? 0 : flies ? (flies * roll(0.6, 1.3)) ** 2 / (2 * t.far) : G * Math.max(0.2, -slope.y * 0.6);
    if (a) { way.slide = Math.sqrt((2 * t.far) / a); v.copy(slope).multiplyScalar(a * way.slide); if (kind.runs) v.multiplyScalar(roll(0.65, 1.15)); at.addScaledVector(slope, t.far); way.spin = flies ? roll(1, 4.5) : roll(0.5, 1.6); if (flies) v.addScaledVector(way.axis, roll(-0.5, 0.5)); } else { const pops = kind.pops ?? 0, most = 1.6 + pops * 0.4; v.copy(f.push).multiplyScalar(2.2 + pops); v.y *= 0.4; if (v.length() > most) v.setLength(most); if (pops) v.y += pops * roll(0.85, 1.1); if (kind.flies) { v.copy(f.push).setY(0).normalize().multiplyScalar(kind.flies * Math.min(1, 0.6 + f.push.length())); v.y = kind.flies * 0.8; /* off a shelf there's only one way to go */ const back = this.world?.cast(at, S4.copy(v).setY(0).normalize(), t.half[0] + t.half[2] + 0.2); if (back && Math.abs(back.normal.y) < 0.5) { const into = v.x * back.normal.x + v.z * back.normal.z; if (into) v.addScaledVector(S4.copy(back.normal).setY(0).normalize(), Math.abs(into) * 2); } } way.axis.set(roll(-1, 1), 0.15, roll(-1, 1)).normalize(); way.spin = roll(0.6, 2.4) * (roll() < 0.5 ? -1 : 1); }
    if (way.roll) { const { would, secs, far } = way.roll; at.addScaledVector(way.down, far); v.copy(way.down).multiplyScalar(((2 * would) / secs) * (1 - way.slide / secs)); }
    if (kind.does === "slides" && kind.leaves === "heap" && a) way.chunks = this.shatter(i, f, way);
    let now = way.slide, hops = 0; const p = at.clone(), go = () => { way.legs.push({ t: now, p: p.clone(), v: v.clone() }); };
    for (go(); way.legs.length < 7; go()) {
      const hit = this.fly(p, v); if (!hit) { way.ends = way.lands || now + 4; if (!way.lands) way.lands = way.ends; return way; }
      now += hit.t; v.y -= G * hit.t; p.copy(hit.point).addScaledVector(hit.normal, 0.02); const into = -v.dot(hit.normal);
      if (hit.normal.y < 0.45) { v.addScaledVector(hit.normal, into * 1.15); continue; }
      way.lands ||= now; if (kind.leaves === "whole" && hops++ < 2 && into > 1.2) { v.addScaledVector(hit.normal, into * 1.3); v.x = v.x * 0.55 + roll(-0.4, 0.4); v.z = v.z * 0.55 + roll(-0.4, 0.4); continue; }
      way.ends = now + (way.chunks ? GROWS + way.chunks.reduce((s, c) => Math.max(s, c.wait + c.over - way.slide), 0) : kind.leaves === "heap" ? 0.25 : 0.01); way.rest = hit.point.clone();
      // it lies on its flattest side
      const turn = new THREE.Quaternion().setFromAxisAngle(way.axis, way.spin * (now - way.slide)), rests = kind.stands ? 1 : thin, flat = V(t.axes[rests]!).applyQuaternion(turn); if (flat.y < 0 && kind.leaves !== "heap" && !kind.stands) flat.negate(); way.lie.setFromUnitVectors(flat, hit.normal).multiply(turn);
      if (kind.leaves === "whole") way.rest.addScaledVector(hit.normal, t.half[rests]! - 0.03);
      if (kind.leaves === "heap") { const wide = Math.max(t.half[0], t.half[2]) * 0.7; for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const under = this.world?.cast(p.clone().add(new THREE.Vector3(x * wide, 0.3, z * wide)), DOWN, 0.8); if (!under || Math.abs(under.point.y - hit.point.y) > 0.12 + Math.hypot(hit.normal.x, hit.normal.z) * wide) { way.room = 0.5; break; } } }
      return way;
    }
    way.legs.pop(); way.lands ||= now; way.ends = now; return way;
  }
  /** Cracks a lump of snow into chunks, no two the same. The ones nearest the edge let go first. */
  private shatter(i: number, f: Fall, way: Way): Chunk[] {
    const t = this.list[i]!, roll = dice(i, 17, f.point), [w, , d] = t.half, [n, m] = w > d * 1.8 ? [CHUNKS - 1, 1] : d > w * 1.8 ? [1, CHUNKS - 1] : w > d ? [3, CHUNKS / 3] : [CHUNKS / 3, 3], down = way.down.dot(V(t.axes[2])) < 0 ? -1 : 1, all: Chunk[] = [];
    const knots = Array.from({ length: (n + 1) * (m + 1) }, (_, k) => { const p = k % (n + 1), q = Math.floor(k / (n + 1)), x = p && p < n ? roll(-0.42, 0.42) : 0, z = q && q < m ? roll(-0.42, 0.42) : 0; return [w * ((2 * (p + x)) / n - 1), d * ((2 * (q + z)) / m - 1)] as const; });
    for (let q = 0; q < m; q++) for (let p = 0; p < n; p++) {
      const k = q * (n + 1) + p, four = [knots[k]!, knots[k + 1]!, knots[k + n + 2]!, knots[k + n + 1]!], x = four.reduce((s, c) => s + c[0], 0) / 4, z = four.reduce((s, c) => s + c[1], 0) / 4, a = roll(0, 6.28);
      all.push({ x, z, corners: four.map((c) => [c[0] - x, c[1] - z] as const), wait: roll(0, 0.12) + ((d - z * down) / (2 * d)) * 0.16, over: way.slide * Math.sqrt(Math.max(0.05, 1 - (z * down) / t.far)), axis: new THREE.Vector3(Math.cos(a), roll(-0.3, 0.3), Math.sin(a)).normalize(), spin: roll(1.5, 5) * (roll() < 0.5 ? -1 : 1), seed: roll(0, 50), keeps: roll(0.4, 0.95) });
    }
    return all;
  }
  /** What a lump of snow has broken up into since it let go, if it does that and hasn't come to rest yet. */
  chunks(i: number) { const f = this.falls.get(i), w = f?.way; return f && w?.chunks && f.age >= f.wait && f.age - f.wait < w.ends ? w.chunks : null; }
  /** Puts `p` and `q` where one of those is by now. Says how far it has rounded off and how much of it there is still to see, both from 0 to 1. */
  chunk(i: number, c: Chunk, p: THREE.Vector3, q: THREE.Quaternion): { round: number; size: number } {
    const t = this.list[i]!, f = this.falls.get(i)!, w = f.way!, [a, , d] = t.axes, age = f.age - f.wait, on = age - c.wait; q.identity();
    if (on < c.over) { const s = Math.max(0, on); p.fromArray(t.at).addScaledVector(S4.fromArray(a), c.x).addScaledVector(S4.fromArray(d), c.z).addScaledVector(w.down, t.far * (s / w.slide) ** 2); return { round: Math.min(0.18, age * 1.6) + 0.34 * (s / c.over), size: 1 }; }
    // over the edge it goes the way the lump would have, tumbling, and spreads out to its own place in the heap
    const late = on - c.over, now = w.slide + late, down = Math.min(1, late / Math.max(0.01, w.lands - w.slide)); this.spot(i, Math.min(now, w.lands), p); q.setFromAxisAngle(c.axis, c.spin * Math.min(late, w.lands - w.slide));
    p.addScaledVector(S4.fromArray(a), c.x * (1 - down)); S4.set(0, 0, 0).addScaledVector(S5.fromArray(a), c.x).addScaledVector(S5.fromArray(d), c.z).multiplyScalar(0.75 * w.room); if (w.rest) S4.applyQuaternion(w.lie); p.addScaledVector(S4, down);
    return { round: Math.min(0.9, 0.52 + late * 1.4), size: (1 - (1 - c.keeps) * Math.min(1, late * 2.5)) * (now < w.lands ? 1 : w.rest ? Math.max(0, 1 - (now - w.lands) / SINKS) : 0) };
  }
  /** How much of the heap those leave has built up, from 0 to 1. */
  heaped(i: number) { const f = this.falls.get(i)!, w = f.way!; return w.rest ? 1 - (1 - Math.min(1, Math.max(0, f.age - f.wait - w.lands) / (w.ends - w.lands || 1))) ** 2 : 0; }
  /** The loose pages of a book. The one that's hit bursts, and they come out where the round went in. */
  private pages(i: number, f: Fall): Sheet[] {
    const t = this.thing(i)!, out = V(t.axes[2]), along = V(t.axes[0]), roll = dice(i, 13, f.point), hit = !f.wait, from = (hit ? f.point.clone() : V(this.shelf!.middle(i - this.list.length))).addScaledVector(out, 0.16), all: Sheet[] = []; if (!this.world) return all;
    for (let n = hit ? PAGES : FEW; n > 0; n--) {
      const a = roll(0, 6.28), s: Sheet = { wait: hit ? roll(0, 0.06) : roll(0.05, 0.3), from: from.clone().addScaledVector(along, roll(-0.05, 0.05)).setY(from.y + roll(-0.06, 0.06)), v: out.clone().multiplyScalar(roll(0.8, hit ? 5.5 : 2.2)).addScaledVector(along, roll(-1.9, 1.9)).setY(roll(0.2, hit ? 4.2 : 1.5)), lands: 0, floor: 0, yaw: roll(0, 6.28), axis: new THREE.Vector3(Math.cos(a), 0.2, Math.sin(a)).normalize(), tumble: roll(5, 13) * (roll() < 0.5 ? -1 : 1), side: new THREE.Vector3(Math.cos(a * 3), 0, Math.sin(a * 3)), wide: roll(0.05, 0.16), beat: roll(3.2, 5), phase: roll(0, 6.28) };
      // it stops short of whatever is in the way, and lies on whatever is under it there
      const flat = reaches(s).setY(s.from.y).sub(s.from), far = flat.length(), wall = this.world.cast(s.from, flat.divideScalar(far || 1), far + 0.2); if (wall) { const k = Math.max(0, wall.distance - 0.2) / far; s.v.x *= k; s.v.z *= k; }
      const under = this.world.cast(reaches(s).setY(s.from.y), DOWN, 14); if (!under || under.normal.y < 0.7) continue; s.floor = under.point.y + 0.02 + n * 0.0008; s.lands = airtime(s); all.push(s);
    }
    return all;
  }
  /** The leaves that come out of a tree: most of them where the round went in, thrown out of the crown and some along with the round, and the rest from all over as it shivers. */
  private *leaves(i: number, f: Fall, { clumps, r, many, leaf }: Crown, all: Sheet[]): Generator<void> {
    const roll = dice(i, 13, f.point), hard = Math.min(1, 0.45 + f.push.length() * 2), out = Math.round(many * hard * (f.wait ? BLOWN : 1)), dir = f.push.clone().normalize(), free = f.point.clone().sub(V(this.list[i]!.at)).normalize(), p = new THREE.Vector3(); if (!this.world) return;
    for (let n = 0; n < out * (1 + SHOOK); n++, yield) {
      const a = roll(0, 6.28), up = roll(-1, 1), flat = Math.sqrt(1 - up * up), hit = n < out, c = hit ? null : clumps[Math.floor(roll(0, clumps.length))]!, fast = hit ? 6 + 26 * roll() ** 1.3 * hard : 0.8, along = hit ? (n % 3 ? 0 : roll(0.3, 0.9) * fast) : 0, clear = hit && n % 3 ? roll(0.1, 0.8) * fast : 0, s: Sheet = {
        wait: c ? 0.1 + p.fromArray(c).distanceTo(f.point) * 0.06 + roll(0, 1.3) : roll(0, 0.05), from: (c ? new THREE.Vector3(...c) : f.point.clone()).add(p.set(roll(-1, 1), roll(-1, 1), roll(-1, 1)).multiplyScalar(r * (hit ? 0.45 : 0.8))), v: new THREE.Vector3(Math.cos(a) * flat * fast, (up + 0.3) * fast * 0.7, Math.sin(a) * flat * fast).addScaledVector(dir, along).addScaledVector(free, clear),
        lands: 0, floor: 0, yaw: roll(0, 6.28), axis: new THREE.Vector3(Math.cos(a * 5), 0.25, Math.sin(a * 5)).normalize(), tumble: roll(6, 16) * (roll() < 0.5 ? -1 : 1), side: new THREE.Vector3(Math.cos(a * 3), 0, Math.sin(a * 3)), wide: roll(0.12, 0.4), beat: roll(2.2, 4.2), phase: roll(0, 6.28), leaf: { drag: 5, sink: roll(1.5, 3.1) } };
      const under = this.world.cast(reaches(s).setY(s.from.y), DOWN, 40); if (!under || under.normal.y < 0.6) continue; s.floor = under.point.y + 0.015 + leaf * 0.05 + (n % 9) * 0.002; s.lands = airtime(s); all.push(s);
    }
  }
  /** Finds the edge a mound runs over, on the side it was hit from or as near to that as there is one, and what's under it. */
  private brink(t: LooseThing, f: Fall, way: Way) {
    if (!this.world) return; const foot = t.at[1] - t.half[1], back = f.push.x || f.push.z ? Math.atan2(-f.push.z, -f.push.x) : 0, p = new THREE.Vector3(), near = Math.max(t.half[0], t.half[2]);
    for (let n = 0; n < 12; n++) {
      const a = back + (n % 2 ? 1 : -1) * Math.ceil(n / 2) * (Math.PI / 6), x = Math.cos(a), z = Math.sin(a); let last = 0;
      for (let far = near; far < near + 0.8; far += 0.04) {
        const hit = this.world.cast(p.set(t.at[0] + x * far, foot + 0.05, t.at[2] + z * far), DOWN, 4); if (hit && foot - hit.point.y < 0.25) { last = hit.point.y; continue; }
        if (!hit || !last || hit.normal.y < 0.7) break; way.down.set(x, 0, z); way.edge = new THREE.Vector3(p.x, last, p.z);
        // a hand's breadth further out, so the pile isn't half inside what it ran down
        const under = this.world.cast(p.clone().addScaledVector(way.down, 0.16), DOWN, 4); way.rest = (under ?? hit).point.clone(); return;
      }
    }
  }
  /** How far a mound has run out: how much of it has gone, how fast it still runs, how far down the first of it has got and how much is on the pile, all from 0 to 1, and where it goes. */
  spill(i: number) { const f = this.falls.get(i), w = f?.way; if (!f || !w || f.age < f.wait || this.thing(i)!.kind.does !== "spills") return null; const t = f.age - f.wait, left = (s: number) => 1 - Math.min(1, Math.max(0, s) / SPILLS), drop = w.edge ? Math.max(0.05, w.edge.y - w.rest!.y) : 1, late = Math.sqrt((2 * drop) / G); return { gone: 1 - 0.7 * left(t) ** 2, flow: w.edge ? left(t) : 0, down: Math.min(1, (t / late) ** 2), piled: 1 - left((t - late) * (SPILLS / (SPILLS - late))) ** 2, way: w.down, edge: w.edge, rest: w.rest }; }
  /** Finds the way something that stands goes over: away from the hit, unless there's a wall or a drop there. If it can't go flat anywhere it ends up leaning. False if it stands on an edge with nothing to lie on or lean on, and has yet to fall. */
  private tip(t: LooseThing, f: Fall, way: Way, roll: (a?: number, b?: number) => number) {
    const foot = V(t.at).setY(t.at[1] - t.half[1] + 0.03), high = (t.half[1] - 0.03) * 2, r = t.foot!, from = f.push.x || f.push.z ? Math.atan2(f.push.z, f.push.x) : roll(0, 6.28), dir = new THREE.Vector3(), up = new THREE.Vector3(), rim = new THREE.Vector3(); let best = -1, to = 0;
    for (const a of ASIDE) {
      dir.set(Math.cos(from + a), 0, Math.sin(from + a)); rim.copy(foot).addScaledVector(dir, r);
      // the first of it to touch the floor holds up the rest
      let far = Math.PI / 2; if (!t.prop) { far = 1.8; for (const { pos } of t.drawn.values()) for (let i = 0; i < pos.length; i += 3) { const y = pos[i + 1]! - foot.y; if (y > high * 0.25) far = Math.min(far, Math.atan2(y, (pos[i]! - rim.x) * dir.x + (pos[i + 2]! - rim.z) * dir.z)); } }
      for (let q = 0.1; q < Math.min(far, 1.5); q += 0.07) { up.copy(dir).multiplyScalar(Math.sin(q)).setY(Math.cos(q)); const mid = S4.copy(rim).addScaledVector(dir, -r * Math.cos(q)).setY(rim.y + r * Math.sin(q)).addScaledVector(up, high * 0.2); if (this.world?.cast(mid, up, high * 0.82)) { far = Math.max(0.05, q - 0.12); break; } }
      const under = this.world?.cast(S4.copy(rim).addScaledVector(dir, high * 0.6).setY(rim.y + 0.3), DOWN, 0.5), flat = !this.world || (!!under && Math.abs(under.point.y - rim.y) < 0.1), good = far > 1.3 ? (flat ? 3 : 0.5) : far; if (good > best) { best = good; to = far; way.down.copy(dir); way.tip = { rim: rim.clone(), to, secs: 0 }; } if (good === 3) break;
    }
    if (best === 0.5) { delete way.tip; way.down.fromArray(t.axes[2]); return false; }
    way.axis.set(way.down.z, 0, -way.down.x); way.lands = way.tip!.secs = OVER * Math.sqrt(high) * Math.sqrt(to / 1.6) * (1 - 0.35 * Math.min(1, f.push.length() * 2)); way.ends = way.lands + KNOCKS; way.lie.setFromAxisAngle(way.axis, to); way.rest = V(t.at).sub(way.tip!.rim).applyQuaternion(way.lie).add(way.tip!.rim); return true;
  }
  /** Sends a bag off on its wheels. True if that's all that becomes of it, and false if it runs out of floor and has yet to fall. */
  private wheel(i: number, f: Fall, way: Way, roll: (a?: number, b?: number) => number) {
    const { at, axes, half } = this.list[i]!, dir = way.down.copy(f.push).setY(0); if (dir.lengthSq() < 1e-6) dir.set(roll(-1, 1), 0, roll(-1, 1)); dir.normalize(); const deep = axes.reduce((s, a, k) => s + Math.abs(a[0] * dir.x + a[2] * dir.z) * half[k]!, 0), would = roll(...GOES), secs = (2 * would) / PACE, foot = V(at); foot.y -= axes.reduce((s, a, k) => s + Math.abs(a[1]) * half[k]!, 0) - 0.03;
    let far = would, tips = false; for (const up of [0.12, 0.5]) { const h = this.world?.cast(S4.copy(foot).setY(foot.y + up), dir, would + deep); if (h && h.distance - deep < far) { far = Math.max(0, h.distance - deep); tips = true; } }
    const step = 0.2; let edge = Infinity; for (let s = 0; s <= far; s += step) { const h = this.world?.cast(S4.copy(foot).addScaledVector(dir, s).setY(foot.y + 0.3), DOWN, 0.5); if (!h || Math.abs(h.point.y - foot.y) > 0.12) { edge = s; break; } }
    const falls = edge <= far; if (falls) { far = edge; tips = false; } way.roll = { would, secs, far, deep, tips }; way.slide = secs * (1 - Math.sqrt(Math.max(0, 1 - far / would))); way.axis.set(dir.z, 0, -dir.x); way.spin = falls ? 2.4 : roll(-0.7, 0.7); if (falls) return false;
    way.lands = way.slide; way.ends = way.slide + (tips ? TIPS : 0.01); way.rest = foot.clone().addScaledVector(dir, far); return true;
  }
  /** Follows a throw until something is in the way. */
  private fly(p: THREE.Vector3, v: THREE.Vector3) {
    const S = 0.09, a = p.clone(), b = new THREE.Vector3(), d = new THREE.Vector3(); if (!this.world) return null;
    for (let n = 1; n * S < 4; n++) { const t = n * S; b.copy(p).addScaledVector(v, t); b.y -= (G * t * t) / 2; const L = d.subVectors(b, a).length(), h = this.world.cast(a, d.divideScalar(L || 1), L); if (h) { const normal = h.normal.clone(); if (normal.dot(d) > 0) normal.negate(); return { t: t - S + (S * h.distance) / (L || 1), point: h.point.clone(), normal }; } a.copy(b); }
    return null;
  }
  /** Where the middle of a thing is `t` seconds after it let go. */
  private spot(i: number, t: number, out = new THREE.Vector3()) {
    const w = this.falls.get(i)!.way!, thing = this.thing(i)!; if (w.roll && (t < w.slide || !w.legs.length)) return out.fromArray(thing.at).addScaledVector(w.down, Math.min(w.roll.far, w.roll.would * (1 - (1 - Math.min(1, t / w.roll.secs)) ** 2))); if (t < w.slide) return out.fromArray(thing.at).addScaledVector(w.down, thing.far * (t / w.slide) ** 2);
    if (!w.legs.length) return out.fromArray(thing.at); let leg = w.legs[0]!; for (const l of w.legs) if (l.t <= t) leg = l; const u = t - leg.t; out.copy(leg.p).addScaledVector(leg.v, u); out.y -= (G * u * u) / 2; return out;
  }
  /** Puts `p` and `q` where thing `i` is now and how it's turned from how it was built. Says what there is to see of it: how big it is, how far it has crumpled into a lump in the air and how far it has slumped into a heap, both from 0 to 1. */
  pose(i: number, p: THREE.Vector3, q: THREE.Quaternion): { size: number; lump: number; heap: number } {
    const t = this.thing(i)!, f = this.falls.get(i), w = f?.way, { kind, at } = t; q.identity(); if (!f || !w || f.age < f.wait || kind.does === "trickles" || kind.does === "spills" || kind.does === "tears") { p.fromArray(t.at); return ASIS; } if (kind.does === "bursts") return GONE;
    if (w.tip) {
      // slow off its foot and quick at the end, and it knocks on the floor till it's still
      const t = f.age - f.wait, { rim, to, secs } = w.tip, u = Math.min(1, t / secs), s = t - secs, on = 0.14 * u + 0.86 * ((Math.cosh(3 * u) - 1) / (Math.cosh(3) - 1)), a = s >= KNOCKS ? to : s > 0 ? to - 0.1 * Math.abs(Math.sin(s * 13)) * Math.exp(-4.5 * s) * (1 - s / KNOCKS) : to * on;
      q.setFromAxisAngle(w.axis, a); p.fromArray(at).sub(rim).applyQuaternion(q).add(rim); return ASIS;
    }
    if (w.roll && !w.legs.length) {
      // it wobbles as it goes and turns a little, and against a wall it goes over backwards
      const t = f.age - f.wait, { would, secs, deep, tips } = w.roll, u = Math.min(1, Math.min(t, w.slide) / secs); this.spot(i, t, p); q.setFromAxisAngle(UP, w.spin * u).premultiply(Q1.setFromAxisAngle(w.down, Math.sin(Math.min(t, w.slide) * 11) * 0.06 * (1 - u) * Math.min(1, would)));
      if (tips && t > w.slide) { const k = Math.min(1, (t - w.slide) / TIPS), a = -(Math.PI / 2) * k * k, high = p.y - w.rest!.y; Q1.setFromAxisAngle(w.axis, a); S4.copy(w.down).multiplyScalar(deep - 0.03).setY(high).applyQuaternion(Q1); p.copy(w.rest!).addScaledVector(w.down, 0.03 - deep).add(S4); q.premultiply(Q1); }
      return ASIS;
    }
    const age = f.age - f.wait, lump = kind.leaves === "heap" ? Math.min(1, Math.max(0, Math.min(age, w.lands) - w.slide) * 2.4) : 0; if (age >= (kind.leaves === "whole" ? w.ends : w.lands)) { if (!w.rest || !kind.leaves) return GONE; p.copy(w.rest); q.copy(w.lie); return kind.leaves === "whole" ? ASIS : { size: w.room, lump, heap: Math.min(1, (age - w.lands) / 0.22) }; }
    this.spot(i, age, p); if (age > w.slide) q.setFromAxisAngle(w.axis, w.spin * (age - w.slide)); if (kind.leaves === "whole" && age > w.lands) q.slerp(w.lie, (age - w.lands) / (w.ends - w.lands)); return lump ? { size: 1, lump, heap: 0 } : ASIS;
  }

  /** How high up a tree has lost its snow: a little above where it was hit, and never less than half of it. */
  private sill(i: number) { const { at } = this.list[i]!; return Math.max(at[1], this.falls.get(i)!.point.y + ABOVE); }
  /** For a tree that sheds: the height its snow is gone from, and how far below that it has got to by now. */
  shedding(i: number): { from: number; down: number } { const f = this.falls.get(i)!; return { from: this.sill(i), down: Math.max(0, f.age - f.wait) * COMES }; }

  // ---- what flies off it ----------------------------------------------------
  private say(cry: Cry | undefined, at: THREE.Vector3) { if (!cry || this.clock - (this.said.get(cry[0]) ?? -9) < APART) return; this.said.set(cry[0], this.clock); this.noise(cry, at.clone()); }
  private dust(at: THREE.Vector3, n: number, color: number, spread: number, size: number) { const r = () => Math.random() - 0.5; for (let k = 0; k < n; k++) this.fx?.emit({ pos: S1.set(r(), r() * 0.3, r()).multiplyScalar(spread).add(at), vel: S2.set(r() * 3.4, 0.2 + Math.random() * 1.1, r() * 3.4).multiplyScalar(spread), color, life: 0.6 + Math.random() * 0.9, size: 0.1 + 0.12 * size, grow: 0.9 * size, alpha: 0.4, drag: 3, grav: 0.8 }); }
  /** One flash of light off cut glass that has been falling for `t` seconds. */
  private glint(at: THREE.Vector3, t: number, color: number) { this.fx?.emit({ pos: at, vel: S2.set(Math.random() - 0.5, -Math.min(6, G * t * 0.6), Math.random() - 0.5), color, life: 0.1 + Math.random() * 0.25, size: 0.018 + Math.random() ** 4 * 0.05, glow: 11, drag: 1, grav: 5, stretch: 0.045 }); }
  private crumbs(i: number, at: THREE.Vector3, fling: number, push?: THREE.Vector3) {
    const { kind, half } = this.thing(i)!, r = () => (Math.random() - 0.5) * 2, big = Math.min(0.35, Math.max(...half) * 0.6);
    for (const bits of kind.bits ?? []) for (let k = 0; k < bits.n; k++) { const v = S2.set(r() * fling, 0.5 + Math.random() * fling, r() * fling); if (push) v.addScaledVector(push, 4); const s = bits.size * (0.5 + Math.random()); if (bits.cloth) v.multiplyScalar(1.3).y += 1.2; this.fx?.bit(bits.glass ? 4 : 2, S1.set(r(), Math.abs(r()) * 0.5, r()).multiplyScalar(big).add(at), v, S3.set(s, bits.cloth ? 0.014 : s * (0.35 + Math.random() * 0.5), s * (0.6 + Math.random() * 0.5)), (bits.cloth ? 9 : 2.5) + Math.random(), 0, bits.hex); }
  }
  /** It lets go. */
  private leave(i: number, f: Fall) { const { kind, crown } = this.thing(i)!, mid = crown ? f.point : this.mid(i); this.say(kind.off, mid); if (crown) { const reach = Math.min(5, this.balls[i * 4 + 3]!); this.shiver(f.point, reach, reach * 0.1); this.dust(f.point, kind.dust!.n, kind.dust!.hex, 1, 1.1); return; } if (kind.does === "bursts") { this.crumbs(i, mid, 1.8, f.push); if (kind.dust) this.dust(mid, kind.dust.n, kind.dust.hex, 0.5, 0.6); } else if (kind.glints) this.crumbs(i, mid, 0.7); else if (kind.does === "tears") { this.crumbs(i, f.point, 0.8); this.dust(f.point, kind.dust!.n, kind.dust!.hex, 0.35, 0.5); } else if (kind.does === "spills") this.spray(f, kind.dust!); else if (kind.does === "trickles") this.crumbs(i, f.point, 0.7); else if (kind.dust) this.dust(f.point, Math.ceil(kind.dust.n / 4), kind.dust.hex, 0.4, 0.6); }
  /** It lands. */
  private arrive(i: number, w: Way) { const { kind } = this.thing(i)!, at = w.legs.find((l) => l.t >= w.lands)?.p ?? w.rest!; this.say(kind.land, at); this.crumbs(i, at, 1.5); if (kind.dust) this.dust(S4.copy(at).setY(at.y + 0.08), kind.dust.n, kind.dust.hex, 0.75, 1); }
  /** A round goes through a mound: a cloud of it out of both sides, and grains flung up and away. */
  private spray(f: Fall, { n, hex }: { n: number; hex: number }) {
    const r = () => Math.random() - 0.5, d = S4.copy(f.push).normalize(); for (let k = 0; k < n; k++) this.fx?.emit({ pos: S1.set(r() * 0.16, r() * 0.1, r() * 0.16).add(f.point), vel: S2.set(r() * 2.2, 0.3 + Math.random() * 1.7, r() * 2.2).addScaledVector(d, k % 3 ? Math.random() * 3.2 : -Math.random() * 1.6), color: hex, life: 0.4 + Math.random() * 0.65, size: 0.1, grow: 0.8, alpha: 0.6, drag: 4, grav: 0.7 });
    for (let k = 0; k < n * 3; k++) this.fx?.emit({ pos: S1.copy(f.point), vel: S2.set(r() * 2, 0.6 + Math.random() * 2.2, r() * 2).addScaledVector(d, r() * 3 + 0.6), color: hex, life: 0.35 + Math.random() * 0.45, size: 0.01 + Math.random() * 0.012, alpha: 1, drag: 0.8, grav: 9 });
  }
  /** Grains rolling to the edge and over it, and a little dust where they land. */
  private run(i: number, w: Way, t: number) {
    const { hex } = this.thing(i)!.kind.dust!, r = () => Math.random() - 0.5, flow = 1 - t / SPILLS, e = w.edge!; if (flow <= 0) return;
    for (let k = 0; k < 7 * flow; k++) this.fx?.emit({ pos: S1.set(e.x + r() * 0.09, e.y + 0.01, e.z + r() * 0.09), vel: S2.copy(w.down).multiplyScalar(0.12 + Math.random() * 0.25).add(S3.set(r() * 0.14, 0, r() * 0.14)), color: hex, life: Math.sqrt((2 * Math.max(0.05, e.y - w.rest!.y)) / 9), size: 0.008 + Math.random() * 0.011, alpha: 1, drag: 0.1, grav: 9 });
    if (Math.random() < flow * 0.35) this.fx?.emit({ pos: S1.copy(w.rest!).setY(w.rest!.y + 0.08), vel: S2.set(r() * 0.7, 0.15, r() * 0.7), color: hex, life: 0.8, size: 0.05, grow: 0.25, alpha: 0.25, drag: 3 });
  }
  private cascade(i: number, t: number) { const { kind, at, half } = this.list[i]!, y = this.sill(i) - t * COMES, foot = at[1] - half[1], out = half[0] * 1.5 * Math.min(1, Math.max(0.15, 1.1 - (y - foot) / (half[1] * 2))), a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * out; S5.set(at[0] + Math.cos(a) * r, y, at[2] + Math.sin(a) * r); this.dust(S5, 2, kind.dust!.hex, 1, 1.4); if (Math.random() < 0.5) { const s = 0.05 + Math.random() * 0.09; this.fx?.bit(2, S5, S2.set(0, -1, 0), S3.set(s, s * 0.6, s), 2.5, 0, kind.dust!.hex); } }
  private pour(i: number, f: Fall, t: number) { const { dust, bits } = this.thing(i)!.kind, r = () => Math.random() - 0.5, out = S2.copy(f.push).setY(0).normalize().multiplyScalar(-0.35); for (let k = 0; k < dust!.n * (1 - t / RUNS); k++) this.fx?.emit({ pos: S1.copy(f.point).addScaledVector(out, 0.1), vel: S3.set(out.x + r() * 0.25, r() * 0.2, out.z + r() * 0.25), color: dust!.hex, life: 0.7 + Math.random() * 0.3, size: 0.022, grow: 0.03, alpha: 0.9, drag: 0.2, grav: 9 });
    // out of a wall it comes with a haze of its own
    if (bits && Math.random() < 0.6 * (1 - t / RUNS)) this.fx?.emit({ pos: S1.copy(f.point).addScaledVector(out, 0.35), vel: S3.set(out.x * 0.8 + r() * 0.4, -0.7 - Math.random(), out.z * 0.8 + r() * 0.4), color: dust!.hex, life: 0.8 + Math.random() * 0.7, size: 0.06, grow: 0.5, alpha: 0.42, drag: 0.8, grav: 1.6 }); }

  /** Everything that has come off, as rows of numbers, for a clip that starts here. */
  save(): number[][] { return [...this.falls].map(([i, f]) => [i, ...[Math.min(f.age, f.wait + SETTLED), f.wait, ...f.point.toArray(), ...f.push.toArray()].map((v) => Math.round(v * 1e3) / 1e3)]); }
  load(rows: readonly number[][]) { this.clear(); this.quietly(() => { for (const [i, age, wait, a, b, c, x, y, z] of rows as [number, ...number[]][]) { this.shed(i, new THREE.Vector3(a, b, c), new THREE.Vector3(x, y, z), wait!); const f = this.falls.get(i); if (f) this.step(i, f, age!); } }); }
  /** Does something with nothing heard and nothing thrown about. */
  quietly(f: () => void) { this.mute = true; try { f(); } finally { this.mute = false; } }
}
/** Whether a spot is on cloth that can tear, where a mark would be left behind in the air. The wall it hangs on isn't. */
function clothed(sheet: Cloth, p: THREE.Vector3) { const a = hangs(sheet, 0, 0, S1), u = hangs(sheet, 1, 0, S2).sub(a), v = hangs(sheet, 0, 1, S3).sub(a), n = S4.crossVectors(u, v).normalize(), d = S5.subVectors(p, a), s = d.dot(u) / u.lengthSq(), t = d.dot(v) / v.lengthSq(); return Math.abs(d.dot(n)) < 0.06 && s > 0 && s < 1 && t > 0 && t < 1; }
/** When the last of what came out of it is down. */
const done = ({ sheets, ends }: Way) => sheets.reduce((t, s) => Math.max(t, s.wait + s.lands), ends);
const UP = new THREE.Vector3(0, 1, 0), Q1 = new THREE.Quaternion(), BACK = new THREE.Matrix4(), P1 = new THREE.Vector3(), D1 = new THREE.Vector3(), S1 = new THREE.Vector3(), S2 = new THREE.Vector3(), S3 = new THREE.Vector3(), S4 = new THREE.Vector3(), S6 = new THREE.Vector3(), S5 = new THREE.Vector3(), ASIS = { size: 1, lump: 0, heap: 0 }, GONE = { size: 0, lump: 0, heap: 0 };
