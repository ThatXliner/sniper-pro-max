import * as THREE from "three";
import type { Batch, Work } from "../world/kit";
import type { Light } from "../world/lights";
import type { SurfaceId } from "../world/surfaces";
import { Faces, type Skin, type Touch } from "./faces";
import type { Fx } from "./fx";

type Drawn = { pos: ArrayLike<number>; idx: ArrayLike<number> };
/** Everything on a map that a hit switches off or on: its lights first, then its machines. */
export interface Board { lights: readonly Light[]; works: readonly Work[]; /** what the lights that stand still are drawn with, and what each that hangs is */ batches: ReadonlyMap<SurfaceId, Drawn>; hung: readonly ReadonlyMap<SurfaceId, Batch>[] }
/** What it sounds like, how loud, and where. */
export type Noise = (cue: "tube_click" | "bottle_break" | "can_clank" | "hairspray", at: THREE.Vector3, gain: number) => void;
/** A hit on something: where, which way that side faces, and how long ago. */
export interface Hit { point: THREE.Vector3; out: THREE.Vector3; age: number }

/** Seconds a light takes to go, and what it does on the way: how much of it is gone, from which part of that time on. It flares, then comes back twice, which is as often as anything here may flash in a second. */
export const DYING = 0.75;
const GOING = [[0, -0.4], [0.07, 0.94], [0.3, 0.25], [0.44, 0.97], [0.62, 0.5], [0.74, 0.98]] as const, /** it drops a second lot of sparks as it goes for good */ LAST = 0.74 * DYING;
/** Lights that may spark and be heard at once, when a blast takes out a street of them. */
const SPARKS = 5, NOISES = 2;
/** Metres from a light within which a knock on whatever it hangs in puts it out too: nobody has to thread a bullet up a lampshade. */
const JOLT = 0.3;
/** When something that blows coughs, and then gets going: from how many seconds after it was hit, and for how long. */
const COUGHS = [[0.3, 0.14], [0.85, 0.14], [1.5, 1.3]] as const, /** puffs a second */ PUFFS = 45;
/** Clips keep how things stand as numbers, and this is a light that went long ago. */
const LONG = 99;

/** The lights and machines of a map. Each screen works it out for itself from the rounds it sees fly. What a lamp lights up is baked and never changes: only what glows goes dark. */
export class Fixtures {
  readonly hits: (Hit | null)[]; /** goes up whenever anything looks different */ turn = 0; private live = new Set<number>(); private mute = false; private faces: Faces; private inside = new Map<number, number[]>();
  constructor(readonly board: Board, private fx: Pick<Fx, "emit"> | null = null, private noise: Noise = () => {}) {
    const { lights, works, batches, hung } = board; this.hits = [...lights, ...works].map(() => null); lights.forEach((l, i) => { if (l.on >= 0) this.inside.set(l.on, [...(this.inside.get(l.on) ?? []), i]); });
    this.faces = new Faces(board, () => {
      const skins: Skin[] = [], own = new Map<Drawn, Int32Array>();
      lights.forEach(({ on, corners }, i) => { for (const { surf, list } of corners) { if (surf === "lampAir") continue; const b = (on < 0 ? batches : hung[on]!).get(surf)!; let who = own.get(b); if (!who) own.set(b, (who = new Int32Array(b.pos.length / 3).fill(-1))); for (const v of list) who[v] = i; } });
      for (const [b, who] of own) skins.push({ pos: b.pos, idx: b.idx, who: (v) => who[v]! });
      works.forEach((w, j) => { for (const p of w.button ? w.parts.slice(0, 1) : w.parts) for (const b of p.drawn.values()) skins.push({ pos: b.pos, idx: b.idx, who: () => lights.length + j }); });
      return skins;
    }); this.faces.grow();
  }
  /** Everything lit and at rest, as it was built. */
  clear() { this.live.clear(); if (this.hits.some(Boolean)) this.turn++; this.hits.fill(null); }
  get moving() { return this.live.size > 0; }
  meet(p: THREE.Vector3, d: THREE.Vector3, reach: number, past?: ReadonlySet<number>): Touch | null { return this.hits.length ? this.faces.cast(p, d, reach, past) : null; }

  /** Something hits light or machine `i`. `out` is which way that side of it faces. A light that's out stays out, and a machine that's running runs on. */
  strike(i: number, point: THREE.Vector3, out: THREE.Vector3) {
    if (i >= this.hits.length || this.hits[i]) return; const { lights, works } = this.board, work = works[i - lights.length]; this.hits[i] = { point: point.clone(), out: out.clone(), age: 0 }; this.live.add(i); this.turn++;
    if (work) { if (work.cue) this.say(work.cue, point, 0.9); return; }
    const now = this.fresh; if (now <= SPARKS) this.spark(point, out, 14); if (now <= NOISES) { this.say("tube_click", point, 1); this.say("bottle_break", point, 0.45); }
  }
  /** A knock on the `n`th thing that hangs. Whatever light it has right there goes with it. */
  jolt(n: number, point: THREE.Vector3, out: THREE.Vector3) { for (const i of this.inside.get(n) ?? []) { const { at, r } = this.board.lights[i]!; if (Math.hypot(at[0] - point.x, at[1] - point.y, at[2] - point.z) < r + JOLT) this.strike(i, point, out); } }
  /** A blast puts out the lights near it that it can get to, nearest first. */
  blast(at: THREE.Vector3, reach: number, sees: (p: THREE.Vector3) => boolean) {
    const near = this.board.lights.flatMap((l, i) => { const mid = new THREE.Vector3(...l.at), far = mid.distanceTo(at); return !this.hits[i] && far - l.r < reach ? [{ i, mid, far }] : []; }).sort((a, b) => a.far - b.far);
    for (const { i, mid, far } of near) { const out = at.clone().sub(mid).divideScalar(far || 1), face = mid.clone().addScaledVector(out, Math.min(far, this.board.lights[i]!.r * 0.5 + 0.15)); if (sees(face)) this.strike(i, mid, out); }
  }
  /** Lights that were hit this very moment. */
  private get fresh() { let n = 0; for (const i of this.live) if (i < this.board.lights.length && this.hits[i]!.age < 0.05) n++; return n; }

  /** How much of light `i` is gone, from 0 to 1, or a little less than 0 while it flares. No two take quite as long. */
  gone(i: number) { const h = this.hits[i]; if (!h) return 0; const t = h.age / (DYING * (0.85 + ((i * 0.618) % 1) * 0.3)); return t >= 1 ? 1 : GOING.findLast(([from]) => t >= from)![1]; }
  update(dt: number) {
    if (!this.live.size) return; const { lights, works } = this.board; this.turn++;
    for (const i of this.live) {
      const h = this.hits[i]!, was = h.age, work = works[i - lights.length]; h.age += dt; if (!work) { if (was < LAST && h.age >= LAST && this.live.size <= SPARKS) this.spark(h.point, h.out, 6); if (h.age > DYING * 1.2) this.live.delete(i); continue; }
      if (work.blows) this.cough(work.blows, was, h.age); if (h.age >= work.secs) { this.live.delete(i); if (!work.once) this.hits[i] = null; }
    }
  }
  private say(cue: Parameters<Noise>[0], at: THREE.Vector3, gain: number) { if (!this.mute) this.noise(cue, at.clone(), gain); }
  private cough({ at, way, hex }: NonNullable<Work["blows"]>, was: number, now: number) {
    if (this.mute) return; const from = new THREE.Vector3(...at), dir = new THREE.Vector3(...way), r = () => Math.random() - 0.5;
    for (const [t, secs] of COUGHS) { if (was < t && now >= t) this.say("hairspray", from, 0.8); const n = Math.floor(Math.min(now - t, secs) * PUFFS) - Math.floor(Math.max(0, was - t) * PUFFS); for (let i = 0; i < (secs < 0.2 ? 2 : 1) * n; i++) this.fx?.emit({ pos: from, vel: new THREE.Vector3(r(), r(), r()).multiplyScalar(2).addScaledVector(dir, 7 + Math.random() * 5), color: hex, life: 0.6 + Math.random() * 0.5, size: 0.14, grow: 0.8, alpha: 0.35, drag: 2.6, grav: 1.1 }); }
  }
  private spark(at: THREE.Vector3, out: THREE.Vector3, n: number) {
    if (this.mute || !this.fx) return; const r = () => Math.random() - 0.5, pos = at.clone().addScaledVector(out, 0.02);
    for (let i = 0; i < n; i++) this.fx.emit({ pos, vel: new THREE.Vector3(r() * 2.4, r() * 1.6, r() * 2.4).addScaledVector(out, 0.5 + Math.random() * 1.6), color: i % 3 ? 0xffb45a : 0xfff0d0, life: 0.35 + Math.random() * 0.5, size: 0.007, glow: 9, drag: 0.8, grav: 9, stretch: 0.014 });
  }

  /** Whatever isn't as it was built, as rows of numbers, for a clip that starts here. */
  save(): number[][] { return this.hits.flatMap((h, i) => (h ? [[i, Math.min(LONG, h.age), ...h.point.toArray(), ...h.out.toArray()]] : [])); }
  load(rows: readonly number[][]) { this.clear(); for (const [i, age, x, y, z, u, v, w] of rows) { if (i! >= this.hits.length) continue; this.hits[i!] = { age: age!, point: new THREE.Vector3(x, y, z), out: new THREE.Vector3(u, v, w) }; this.live.add(i!); this.turn++; } }
  /** Does something with nothing heard and no sparks. */
  quietly(f: () => void) { this.mute = true; try { f(); } finally { this.mute = false; } }
}
