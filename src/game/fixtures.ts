import * as THREE from "three";
import type { Batch, Part, Work } from "../world/kit";
import type { Light } from "../world/lights";
import type { SurfaceId } from "../world/surfaces";
import { Faces, type Skin, type Touch } from "./faces";
import type { Fx } from "./fx";
import { posed, POPS } from "../engine/fittings";
import { ECHOES } from "../world/parts/machine";
import { splinters } from "./splinters";

type Drawn = { pos: ArrayLike<number>; idx: ArrayLike<number> };
/** Everything on a map that a hit switches off or on: its lights first, then its machines. */
export interface Board { lights: readonly Light[]; works: readonly Work[]; /** what the lights that stand still are drawn with, and what each that hangs is */ batches: ReadonlyMap<SurfaceId, Drawn>; hung: readonly ReadonlyMap<SurfaceId, Batch>[]; /** which of those are paper or cloth, so that the light in one is a flame, and not glass */ paper?: ReadonlySet<number> }
/** What it sounds like, how loud, and where. With `dull`, from 0 to 1, it's something so big that it's heard all over the map. */
export type Noise = (cue: "neon_buzz" | "bell_cracked" | "tube_click" | "bottle_break" | "page_burst" | "hairspray" | "hit_stone" | NonNullable<Work["cue"]> | NonNullable<Work["hum"]>, at: THREE.Vector3, gain: number, dull?: number) => void;
/** A hit on something: where, which way that side faces, and how long ago. A letter that goes because its sign was hit wasn't hit itself: `out` is nothing at all, and `age` is under 0 until its turn comes. For what goes by the blow, also how hard it was (see `kick`), and whether an earlier one had already knocked it loose. */
export interface Hit { point: THREE.Vector3; out: THREE.Vector3; age: number; hard?: number; again?: boolean }

/** Seconds a light takes to go, and what it does on the way: how much of it is gone, from which part of that time on. It flares, then comes back twice, which is as often as anything here may flash in a second. */
export const DYING = 0.75;
const GOING = [[0, -0.4], [0.07, 0.94], [0.3, 0.25], [0.44, 0.97], [0.62, 0.5], [0.74, 0.98]] as const, /** it drops a second lot of sparks as it goes for good */ LAST = 0.74 * DYING;
/** Lights that may spark and be heard at once, when a blast takes out a street of them. */
const SPARKS = 5, NOISES = 2, /** a lamp that reaches further than this from its middle goes with a flash */ FLOOD = 0.35, /** how big a spark is at least, for each metre it's away, so one up a mast is seen from the ground */ SEEN = 0.0012;
/** Metres from a light within which a knock on whatever it hangs in puts it out too: nobody has to thread a bullet up a lampshade. */
const JOLT = 0.3;
/** Seconds from a hit on a sign until the next letter goes, and from each to the one after. A long sign hurries, so that all of it has gone in `ALL`. */
const HOLDS = 0.55, NEXT = 0.3, ALL = 4;
/** Seconds between two lengths of a machine's hum, which run into each other. */
const HUM = 3;
/** What a dead escalator does when it's hit, which its recording is cut to: it strains for a second, then goes on in three fits. For each, the second it starts, how many it takes, how much of one step it has done by the end, and how many times it sticks on the way. */
export const FITS = [[1, 0.32, 0.4, 1], [1.55, 1.2, 0.86, 8], [2.9, 0.16, 1, 1]] as const;
/** Seconds after a hit on something live that it spits again. With the hit itself that's three flashes in a second, and no more. */
const SPITS = [0.36, 0.78] as const;
const P = new THREE.Vector3(), A = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), DOWN_TO = new THREE.Vector3(0, -1, 0);
/** The knock that only just gets a puck to the bell: a big rifle does it and a small pistol doesn't. The least it jumps, in metres, and how much of its speed it keeps off the bell and off the bottom. */
const RINGS = 0.18, HOP = 0.25, OFF = 0.25, KEEPS = 0.36;
/** Where a puck is, in metres from where it was built, `h.age` seconds after a blow, and when it meets the bell, how fast, and when it's first down again. Up and down a wire, so it's only a throw. */
export function flight({ by, below = 0 }: Part, h: Hit) {
  const top = by + below, from = h.again ? 0 : below, high = Math.max(from + HOP, top * Math.sqrt((h.hard ?? RINGS) / RINGS)), v = Math.sqrt(2 * G * (high - from)), rings = high >= top - 1e-6, fast = Math.sqrt(Math.max(0, v * v - 2 * G * (top - from))), up = rings ? (v - fast) / G : v / G, peak = rings ? top : high, back = rings ? fast * OFF : 0, hit = Math.sqrt(back * back + 2 * G * peak), down = up + (hit - back) / G;
  let y: number, t = h.age; if (t < up) y = from + v * t - (G * t * t) / 2; else if (t < down) { t -= up; y = peak - back * t - (G * t * t) / 2; } else { t -= down; y = 0; for (let u = hit * KEEPS; u > 0.3; u *= KEEPS) { const long = (2 * u) / G; if (t < long) { y = u * t - (G * t * t) / 2; break; } t -= long; } }
  return { y: y - below, up, down, bell: rings ? fast : null };
}
/** Metres a second a second. */
const G = 9.8;
const PAPER = [0xe8402f, 0xf4c030, 0x2f9aa4, 0xf6ecd4, 0xe86a9a];
/** From 0 to 1, a number of its own for every light. */
const uneven = (i: number) => (i * 0.618) % 1;
/** When a snow gun coughs, and then gets going: from how many seconds after it was hit, and for how long. */
const COUGHS = [[0.3, 0.14], [0.85, 0.14], [1.5, 1.3]] as const, /** puffs a second */ PUFFS = 45;
/** Clips keep how things stand as numbers, and this is a light that went long ago. */
const LONG = 99;
/** Seconds that an arch goes on letting dust down, how much of it comes from each metre and from the ends, long veils and then grains, and when its crumbs land, more or less. */
const SIFTS = 1.3, VEILS = [6, 1] as const, GRAINS = [2, 1] as const, LANDS = 0.85, /** one arch in this many is heard */ PATTERS = 5, /** metres from the eye that all of it is drawn, and where there's none left to see */ CLOSE = 6, LOST = 28;
/** How hard steam comes out of a pipe, in metres a second, and how many puffs of it. It's only thick for a hand's breadth, and thin enough to see anybody through after that. */
const JET = 7, WISPS = 90;
/** How the dust goes that jumps off something with an echo: a ring that runs out from the hit this fast, in metres a second, for this many seconds, from this many places a second. */
const RING = { speed: 12, secs: 0.65, puffs: 200 };
/** Two hits closer together than this ring as one, so a shotgun doesn't ring eight times. */
const ONCE = 0.09;
const /** how far under where it comes out water lands */ DOWN = 0.42;

/** Seconds from a hit at `at` until a part of a machine starts. */
export const opens = ({ spread }: Work, { pivot: [x, y, z], wait }: Part, at: THREE.Vector3) => wait + (spread ? Math.hypot(x - at.x, y - at.y, z - at.z) / spread.speed : 0);

/** The lights and machines of a map. Each screen works it out for itself from the rounds it sees fly. What a lamp lights up is baked and never changes: only what glows goes dark. */
export class Fixtures {
  readonly hits: (Hit | null)[]; /** where it's all seen from. What's far away sheds less */ eye: THREE.Vector3 | null = null; /** goes up whenever anything looks different */ turn = 0; private live = new Set<number>(); private mute = false; private faces: Faces; private inside = new Map<number, number[]>(); /** the lights of each sign */ private signs = new Map<number, number[]>(); /** what a machine lets down, by its place in the kit's `hung` */ private packed = new Map<number, { i: number; w: Work; p: Part }>(); /** the furthest behind a wall anything here feels a hit */ private deep: number;
  /** @param strikes a puck got to the top and meets that one of the kit's bells, this hard. */
  constructor(readonly board: Board, private fx: Pick<Fx, "emit" | "bit"> | null = null, private noise: Noise = () => {}, private strikes: (bell: number, hard: number) => void = () => {}) {
    const { lights, works, batches, hung } = board; this.hits = [...lights, ...works].map(() => null); lights.forEach((l, i) => { if (l.sign) this.signs.set(l.sign, [...(this.signs.get(l.sign) ?? []), i]); if (l.on >= 0) this.inside.set(l.on, [...(this.inside.get(l.on) ?? []), i]); });
    works.forEach((w, j) => { for (const p of w.parts) if (p.move === "drop") this.packed.set(p.hung!, { i: lights.length + j, w, p }); }); this.deep = Math.max(0, ...works.map((w) => w.under ?? 0));
    this.faces = new Faces(board, () => {
      const skins: Skin[] = [], own = new Map<Drawn, Int32Array>();
      lights.forEach(({ on, corners }, i) => { for (const { surf, list } of corners) { if (surf === "lampAir") continue; const b = (on < 0 ? batches : hung[on]!).get(surf)!; let who = own.get(b); if (!who) own.set(b, (who = new Int32Array(b.pos.length / 3).fill(-1))); for (const v of list) who[v] = i; } });
      for (const [b, who] of own) skins.push({ pos: b.pos, idx: b.idx, who: (v) => who[v]! });
      works.forEach((w, j) => { if (w.hull) skins.push({ ...w.hull, who: () => lights.length + j }); else if (!w.bells && w.rung === undefined) for (const p of w.button ? w.parts.slice(0, 1) : w.parts) for (const b of p.drawn.values()) skins.push({ pos: b.pos, idx: b.idx, who: () => lights.length + j }); });
      return skins;
    }); this.faces.grow();
  }
  /** Everything lit and at rest, as it was built. */
  clear() { this.live.clear(); this.rang = ONCE; if (this.hits.some(Boolean)) this.turn++; this.hits.fill(null); }
  get moving() { return this.live.size > 0; }
  meet(p: THREE.Vector3, d: THREE.Vector3, reach: number, past?: ReadonlySet<number>): Touch | null {
    if (!this.hits.length) return null; let skip = past; const { lights, works } = this.board;
    for (;;) { const t = this.faces.cast(p, d, reach + this.deep, skip); if (!t || t.distance <= reach + (works[t.who - lights.length]?.under ?? 0)) return t; skip = new Set(skip).add(t.who); }
  }
  /** Whether the `n`th thing that hangs is still packed away in its machine. */
  stowed(n: number) { const q = this.packed.get(n), h = q && this.hits[q.i]; return !!q && (!h || (h.age < q.w.secs && h.age <= opens(q.w, q.p, h.point))); }

  /** Something hits light or machine `i`. `out` is which way that side of it faces. A light that's out stays out, and a machine that's running runs on. Says whether it hides what's behind it, as a window does. */
  strike(i: number, point: THREE.Vector3, out: THREE.Vector3): boolean {
    const { lights, works } = this.board, pane = lights[i]?.pane ?? false; if (i >= this.hits.length) return pane; const work = works[i - lights.length]; if (work?.echo) { this.resound(i, point, out); return pane; } if (this.out(i)) return pane; this.hits[i] = { point: point.clone(), out: out.clone(), age: 0 }; this.live.add(i); this.turn++;
    if (work) { if (work.cue) this.say(work.cue, point, 0.9); if (work.sparks) this.spark(point, out, 26, true); if (work.cue === "hit_wood" && this.fx && !this.mute) splinters(this.fx, point, out, 1); return pane; }
    this.fail(i, point); const now = this.fresh; if (this.board.paper?.has(lights[i]!.on)) { if (now <= SPARKS) this.snuff(lights[i]!); if (now <= NOISES) this.say("page_burst", point, 0.7); return pane; } if (now <= SPARKS) { this.spark(point, out, pane ? 4 : 14, !pane && lights[i]!.r > FLOOD); if (pane) this.shards(point, out); } if (now <= NOISES) { this.say("tube_click", point, 1); this.say("bottle_break", point, pane ? 0.9 : 0.45); } return pane;
  }
  /** Something with an echo is hit. It rings every time, but one that hasn't been played back yet is played back first, or fast fire would never hear any. Whatever `hears` it starts over with it. */
  private resound(i: number, point: THREE.Vector3, out: THREE.Vector3) {
    if (this.rang >= ONCE) { this.rang = 0; this.say("bell_cracked", point, 1, 0); } const h = this.hits[i]; if (h && h.age < ECHOES[0].after) return; const { lights, works } = this.board;
    this.hits[i] = { point: point.clone(), out: out.clone(), age: 0 }; this.live.add(i); works.forEach((w, j) => { if (!w.hears) return; this.hits[lights.length + j] = { point: point.clone(), out: new THREE.Vector3(), age: 0 }; this.live.add(lights.length + j); }); this.turn++;
  }
  /** What came back between two moments after the hit: the same sound from the middle of it, and the dust it shakes up again. */
  private playBack(i: number, { echo }: Work, { point, out }: Hit, was: number, now: number) {
    const down = out.y < 0; this.shake(i, point, down, was, now, 1); for (const { after, loud, dull } of ECHOES) { if (was < after && now >= after) this.say("bell_cracked", P.fromArray(echo!), loud, dull); this.shake(i, point, down, was - after, now - after, loud); }
  }
  /** A ring of dust that runs out over `i` from where it was hit, wherever there's any of it to lie on. Hit from below, it comes `down` on whoever did it. */
  private shake(i: number, from: THREE.Vector3, down: boolean, was: number, now: number, hard: number) {
    if (this.mute || !this.fx || now <= 0 || was >= RING.secs) return; const only = { has: (who: number) => who !== i }, r = () => Math.random() - 0.5, n = RING.puffs * hard;
    for (let k = Math.ceil(Math.max(0, was) * n); k < Math.min(now, RING.secs) * n; k++) {
      const t = k / n, a = k * 2.39996, far = 0.5 + t * RING.speed * (0.5 + 0.5 * hard), on = this.faces.cast(P.set(from.x + Math.cos(a) * far, from.y + far * 0.6 + 0.3, from.z + Math.sin(a) * far), DOWN_TO, far * 1.2 + 0.6, only); if (!on) continue; const left = (1 - t / RING.secs) * hard;
      if (down) on.point.y -= 0.12; this.fx.emit({ pos: on.point, vel: new THREE.Vector3(Math.cos(a) * 1.6 + r() * 0.4, down ? -0.4 : 0.7 + 1.3 * left, Math.sin(a) * 1.6 + r() * 0.4), color: k % 3 ? 0x8a6a4a : 0x5c4430, life: 0.45 + Math.random() * 0.35, size: 0.12, grow: 0.9, alpha: 0.1 + 0.2 * left, drag: 2.5, grav: 3.5 });
    }
  }
  /** Whether `i` has been hit, or its turn has come. */
  private out(i: number) { const h = this.hits[i]; return !!h && h.age >= 0; }
  /** The rest of a sign after light `i`: its neighbours first and outward from there, never quite in time. A long tube beside the letters goes once those next to it have. */
  private fail(i: number, point: THREE.Vector3) {
    const { lights } = this.board, all = this.signs.get(lights[i]!.sign!) ?? []; if (all.some((n) => n !== i && this.hits[n])) return; const [x, y, z] = lights[i]!.at, far = (n: number) => { const { at, r } = lights[n]!; return Math.hypot(at[0] - x, at[1] - y, at[2] - z) + r; };
    const rest = all.filter((n) => n !== i).sort((a, b) => far(a) - far(b) || a - b), next = Math.min(NEXT, ALL / rest.length); if (rest.length) this.say("neon_buzz", point, 0.8);
    rest.forEach((n, j) => { this.hits[n] = { point: new THREE.Vector3(...lights[n]!.at), out: new THREE.Vector3(), age: -(HOLDS + next * (j + 0.8 * uneven(n))) }; this.live.add(n); });
  }
  /** A round or a blade meets light or machine `i`, this hard. Gives back what `strike` does. */
  knock(i: number, point: THREE.Vector3, out: THREE.Vector3, hard: number): boolean { if (!this.puck(i)) return this.strike(i, point, out); this.slam(i, point, out, hard); return false; }
  /** The part of machine `i` that's shot up by the blow, if it has one. */
  private puck(i: number) { return this.board.works[i - this.board.lights.length]?.parts.find((p) => p.move === "leap"); }
  /** Hits the pad under a puck. While that's in the air there's nothing on the pad to send up, but the pellets of one shell all push together. */
  slam(i: number, point: THREE.Vector3, out: THREE.Vector3, hard: number) {
    const puck = this.puck(i), was = this.hits[i]; if (!puck) return; if (was?.hard && was.age < 0.02) { was.hard += hard; return; } if (was && was.age < flight(puck, was).down) return; this.hits[i] = { point: point.clone(), out: out.clone(), age: 0, hard, again: !!was }; this.live.add(i); this.turn++; const { cue } = this.board.works[i - this.board.lights.length]!; if (cue) this.say(cue, point, 0.6 + Math.min(0.6, hard * 2));
  }
  /** What a puck does between two moments: it rings the bell, and lands. */
  private leap(p: Part, h: Hit, was: number) {
    const { up, down, bell } = flight(p, h); if (bell !== null && was < up && h.age >= up) { if (p.rings !== undefined && !this.mute) this.strikes(p.rings, 0.16 + bell * 0.03); this.win(P.set(...p.puck!).setY(p.puck![1] + p.by)); }
    // it glows on its way up, or nobody across the fair would see it go
    if (was < up && !this.mute && this.fx) for (let i = 0; i < 3; i++) { const age = h.age - (i / 3) * (h.age - was); if (age < up) this.fx.emit({ pos: new THREE.Vector3(...p.puck!).setY(p.puck![1] + flight(p, { ...h, age }).y - 0.03), color: i ? 0xffa040 : 0xffe0a0, life: 0.14 + 0.12 * Math.random(), size: 0.06, alpha: 0.9, glow: 5 }); }
    if (was < down && h.age >= down) this.say("hit_wood", P.set(...p.pivot), 0.5);
  }
  /** Where a part of a machine has got to, or null while it's where it was built. */
  where(p: Part) { this.parts ??= new Map(this.board.works.flatMap((w, j) => w.parts.map((q) => [q, j] as const))); const j = this.parts.get(p), h = j === undefined ? null : this.hits[this.board.lights.length + j]; return h ? posed(this.board.works[j!]!, p, h) : null; }
  private parts: Map<Part, number> | null = null; /** seconds since something with an echo last rang */ private rang = ONCE;
  /** A knock on the `n`th thing that hangs. Whatever light it has right there goes with it, and a machine that waits for it starts. */
  jolt(n: number, point: THREE.Vector3, out: THREE.Vector3) { for (const i of this.inside.get(n) ?? []) { const { at, r } = this.board.lights[i]!; if (Math.hypot(at[0] - point.x, at[1] - point.y, at[2] - point.z) < r + JOLT) this.strike(i, point, out); } const { lights, works } = this.board; works.forEach((w, j) => { if (w.bells?.includes(n)) this.strike(lights.length + j, point, out); }); }
  /** Bell `n` rings. Whatever waits for it starts there and runs outward, and this is how far it gets, in metres. */
  toll(n: number, at: THREE.Vector3) { const { lights, works } = this.board; let far = 0; works.forEach((w, j) => { if (w.rung !== n || this.hits[lights.length + j]) return; this.strike(lights.length + j, at, UP); for (const { pivot: [x, y, z] } of w.parts) far = Math.max(far, Math.hypot(x - at.x, y - at.y, z - at.z)); }); return far; }
  /** A blast puts out the lights near it that it can get to, nearest first. */
  blast(at: THREE.Vector3, reach: number, sees: (p: THREE.Vector3) => boolean) {
    const near = this.board.lights.flatMap((l, i) => { const mid = new THREE.Vector3(...l.at), far = mid.distanceTo(at); return !this.out(i) && far - l.r < reach ? [{ i, mid, far }] : []; }).sort((a, b) => a.far - b.far);
    this.board.works.forEach((w, j) => { const i = this.board.lights.length + j; const puck = this.puck(i); if (puck) { P.set(...puck.pivot); const far = P.distanceTo(at); if (far < reach && sees(P.clone())) this.slam(i, P.clone(), new THREE.Vector3(0, 1, 0), 0.45 * (1 - far / reach)); return; } if (!w.spread || w.rung !== undefined || this.hits[i]) return; let best = reach, p: THREE.Vector3 | null = null; for (const { pivot } of w.parts) { const q = new THREE.Vector3(...pivot), far = q.distanceTo(at); if (far < best) { best = far; p = q; } } if (!p) return; const out = at.clone().sub(p).normalize(); if (sees(p.clone().addScaledVector(out, 0.15))) this.strike(i, p, out); });
    for (const { i, mid, far } of near) { const out = at.clone().sub(mid).divideScalar(far || 1), face = mid.clone().addScaledVector(out, Math.min(far, this.board.lights[i]!.r * 0.5 + 0.15)); if (sees(face)) this.strike(i, mid, out); }
  }
  /** What opens by itself along a machine that was hit clicks as it does, and years of dust come out. */
  private open(w: Work, h: Hit, was: number) {
    let heard = 0; for (const [i, p] of w.parts.entries()) { const at = opens(w, p, h.point); if (p.move === "shed") { if (h.age > at && was < at + SIFTS) this.sift(p, was - at, h.age - at, w.spread!.dust, i % PATTERS === 0); continue; } if (p.move !== "turn" || at < was || at >= h.age) continue; P.set(...p.pivot); if (heard++ < NOISES) this.say("tube_click", P, 0.5); this.dust(P, w.spread!.dust); }
  }
  /** What an arch let go of between two moments. The dust is thin enough to see anybody through, so that nobody can hide in it. */
  private sift({ pivot, axis, by }: Part, was: number, now: number, color: number, patters: boolean) {
    if (this.mute || !this.fx) return; const near = this.eye ? THREE.MathUtils.clamp((LOST - this.eye.distanceTo(P.set(...pivot))) / (LOST - CLOSE), 0, 1) : 1, r = () => Math.random() - 0.5, long = by * 2, spot = () => P.set(...axis).multiplyScalar(r() * long).add(A.set(pivot[0] + r() * 0.6, pivot[1], pivot[2] + r() * 0.6)).clone();
    // most of it at once, and then it trickles
    const due = ([each, ends]: readonly [number, number]) => { const n = (each * long + ends) * near, upTo = (t: number) => Math.floor(n * (1 - (1 - THREE.MathUtils.clamp(t / SIFTS, 0, 1)) ** 2.2)); return upTo(now) - upTo(was); };
    // the low sun catches it as it falls, and light only adds to what's behind it
    for (let i = due(VEILS); i-- > 0; ) this.fx.emit({ pos: spot(), vel: new THREE.Vector3(r() * 0.15, -1.1 - Math.random() * 1.3, r() * 0.15), color, life: 1 + Math.random() * 0.9, size: 0.16 + Math.random() * 0.3, grow: 0.3, glow: 0.36, drag: 0.9, grav: 1, stretch: 0.55 });
    for (let i = due(GRAINS); i-- > 0; ) this.fx.emit({ pos: spot(), vel: new THREE.Vector3(r() * 0.4, -0.4 - Math.random() * 1.2, r() * 0.4), color, life: 0.6 + Math.random() * 0.35, size: 0.02 + Math.random() * 0.018, glow: 1.5, drag: 0.3, grav: 5, stretch: 0.05 });
    if (was <= 0) for (let i = Math.round((long + 1) * near * 0.7); i-- > 0; ) { const s = 0.035 + Math.random() ** 2 * 0.09; this.fx.bit(2, spot(), new THREE.Vector3(r() * 0.8, -Math.random() * 0.8, r() * 0.8), new THREE.Vector3(s, s * 0.7, s * 0.85), 3.5, 0, color); }
    if (patters && was < LANDS && now >= LANDS) this.say("hit_stone", P.set(...pivot).setY(pivot[1] - 3), 0.22);
  }
  private dust(at: THREE.Vector3, color: number) { if (this.mute || !this.fx) return; const r = () => Math.random() - 0.5; for (let i = 0; i < 5; i++) this.fx.emit({ pos: new THREE.Vector3(r() * 0.2, -0.05, r() * 0.3).add(at), vel: new THREE.Vector3(r() * 0.5, -0.3 - Math.random() * 0.4, r() * 0.9), color, life: 0.9 + Math.random() * 0.9, size: 0.07, grow: 0.3, alpha: 0.42, drag: 1.6, grav: 0.5 }); }
  /** Lights that were hit this very moment. */
  private get fresh() { let n = 0; for (const i of this.live) if (i < this.board.lights.length && this.out(i) && this.hits[i]!.age < 0.05) n++; return n; }
  /** Lights that are on their way out. */
  private get going() { let n = 0; for (const i of this.live) if (this.out(i)) n++; return n; }

  /** How much of light `i` is gone, from 0 to 1, or a little less than 0 while it flares. No two take quite as long. What's left of a sign that has been hit shakes until its turn, a little and not too fast. */
  gone(i: number) { const h = this.hits[i]; if (!h) return 0; if (h.age < 0) return Math.floor(i - h.age * 5) % 2 ? 0.12 : 0.34; const t = h.age / (DYING * (0.85 + uneven(i) * 0.3)); return t >= 1 ? 1 : GOING.findLast(([from]) => t >= from)![1]; }
  update(dt: number) {
    if (!this.live.size) return; const { lights, works } = this.board; this.turn++; this.rang += dt;
    for (const i of this.live) {
      const h = this.hits[i]!, was = h.age, work = works[i - lights.length]; h.age += dt; if (!work) { if (was < 0 && h.age >= 0) { this.say("tube_click", h.point, 0.6); this.spark(h.point, h.out, 3); } if (was < LAST && h.age >= LAST && this.going <= SPARKS && !this.board.paper?.has(lights[i]!.on)) this.spark(h.point, h.out, 6); if (h.age > DYING * 1.2) this.live.delete(i); continue; }
      if (work.hum && h.age < work.secs - HUM / 2 && Math.ceil(h.age / HUM) > Math.ceil(was / HUM)) this.say(work.hum, h.point, 0.9);
      if (work.echo) this.playBack(i, work, h, was, h.age); if (work.sparks && h.out.lengthSq()) for (const at of SPITS) if (was < at && h.age >= at) this.spark(h.point, h.out, 9, true);
      if (work.steam) this.hiss(h, Math.min(was, work.secs), Math.min(h.age, work.secs), work.secs);
      if (work.parts[0]?.move === "fall" && was < work.secs - POPS && h.age >= work.secs - POPS) this.say("slate_clap", h.point, 0.35);
      if (work.spills) this.spill(work.spills, Math.min(was, work.secs), Math.min(h.age, work.secs), work.secs);
      const puck = this.puck(i); if (puck) this.leap(puck, h, was);
      if (work.spread) this.open(work, h, was); if (h.age >= work.secs) { this.live.delete(i); if (!work.once && !puck) this.hits[i] = null; }
    }
  }
  /** What came out of a machine between two moments of its run. Water starts hard and gives out, and splashes where it comes down. Coins come in fits, and a snow gun coughs before it gets going. */
  private spill({ what, at, way }: NonNullable<Work["spills"]>, from: number, to: number, secs: number) {
    if (this.mute || !this.fx) return; if (what === "snow") return this.cough(at, way, from, to); if (what === "grit") return this.grit(at, way, from, to); const wet = what === "water", rate = wet ? 150 : 12, r = () => Math.random() - 0.5, pos = new THREE.Vector3(), vel = new THREE.Vector3();
    for (let i = Math.ceil(from * rate); i < to * rate; i++) {
      const t = i / rate / secs; pos.fromArray(at); vel.fromArray(way);
      if (!wet) { if (t < 0.85 && i % 9 < 6) this.fx.bit(0, pos, vel.multiplyScalar(0.7 + Math.random() * 1.1).add(new THREE.Vector3(r() * 0.8, 1 + Math.random() * 1.6, r() * 0.8)), new THREE.Vector3(0.042, 0.006, 0.042), 7 + Math.random() * 3); continue; }
      vel.multiplyScalar(Math.min(1, t * 20) * Math.min(1, (1 - t) * 3) ** 0.5); const falls = (vel.y + Math.sqrt(vel.y ** 2 + 2 * G * DOWN)) / G;
      if (i % 4 === 0 && t * secs > falls) this.fx.emit({ pos: pos.addScaledVector(vel, falls).add(new THREE.Vector3(r() * 0.7, -vel.y * falls - DOWN, r() * 0.7)), vel: new THREE.Vector3(r() * 2, 0.7 + Math.random(), r() * 2), color: 0xe8f4fa, life: 0.3 + Math.random() * 0.25, size: 0.07, grow: 0.7, alpha: 0.4, drag: 1, grav: G });
      else this.fx.emit({ pos, vel: vel.multiplyScalar(0.93 + Math.random() * 0.12).add(new THREE.Vector3(r(), r(), r()).multiplyScalar(0.35)), color: i % 3 ? 0xd8ecf6 : 0xffffff, life: falls, size: 0.05, grow: 0.09, alpha: 0.85, drag: 0, grav: G, stretch: 0.045 });
    }
  }
  /** Somebody rang it: paper streamers and scraps come out from round the bell and flutter down. */
  private win(at: THREE.Vector3) {
    if (this.mute || !this.fx) return; const r = () => Math.random() - 0.5; for (let i = 0; i < 46; i++) { const a = Math.random() * Math.PI * 2, s = 0.7 + Math.random() * 1.9; this.fx.bit(2, at.clone().add(new THREE.Vector3(r() * 0.3, r() * 0.2, r() * 0.3)), new THREE.Vector3(Math.cos(a) * s, 1.2 + Math.random() * 3, Math.sin(a) * s), new THREE.Vector3(0.06 + Math.random() * 0.06, 0.004, 0.03 + Math.random() * 0.02), 6 + Math.random() * 3, 0, PAPER[i % PAPER.length]!); }
  }
  /** Steam out of a hole: hard and thin where it leaves, then slower, wider and gone. It gives out as the pressure does. */
  private hiss({ point, out }: Hit, from: number, to: number, secs: number) {
    if (this.mute || !this.fx) return; const r = () => Math.random() - 0.5;
    for (let i = Math.ceil(from * WISPS); i < to * WISPS; i++) {
      const left = 1 - i / WISPS / secs, jet = i % 2 === 0, pos = point.clone().addScaledVector(out, 0.03), vel = new THREE.Vector3(r(), r() + 0.5, r()).multiplyScalar(jet ? 0.5 : 1.1).addScaledVector(out, JET * (0.25 + 0.75 * left) * (0.8 + Math.random() * 0.4));
      if (jet) this.fx.emit({ pos, vel, color: 0xffffff, life: 0.09 + Math.random() * 0.06, size: 0.02, grow: 0.3, alpha: 0.9 * left, drag: 1, grav: 0, stretch: 0.02 }); else this.fx.emit({ pos, vel, color: 0xf4f6f8, life: 0.25 + Math.random() * 0.45, size: 0.05, grow: 0.6, alpha: 0.1 + 0.4 * left, drag: 4.5, grav: -0.9 });
    }
  }
  private say(cue: Parameters<Noise>[0], at: THREE.Vector3, gain: number, dull?: number) { if (!this.mute) this.noise(cue, at.clone(), gain, dull); }
  private cough(at: readonly number[], way: readonly number[], was: number, now: number) {
    const from = new THREE.Vector3(...at), dir = new THREE.Vector3(...way), r = () => Math.random() - 0.5;
    for (const [t, secs] of COUGHS) { if (was < t && now >= t) this.say("hairspray", from, 0.8); const n = Math.floor(Math.min(now - t, secs) * PUFFS) - Math.floor(Math.max(0, was - t) * PUFFS); for (let i = 0; i < (secs < 0.2 ? 2 : 1) * n; i++) this.fx?.emit({ pos: from, vel: new THREE.Vector3(r(), r(), r()).multiplyScalar(2).addScaledVector(dir, 7 + Math.random() * 5), color: 0xf4f8ff, life: 0.6 + Math.random() * 0.5, size: 0.14, grow: 0.8, alpha: 0.35, drag: 2.6, grav: 1.1 }); }
  }
  /** Years of dirt come out of the joints with every fit, all the way up, and a little at the first groan. It's low and thin, and hides nobody. */
  private grit(at: readonly number[], way: readonly number[], was: number, now: number) {
    const from = new THREE.Vector3(...at), run = new THREE.Vector3(...way), side = new THREE.Vector3(-way[2]!, 0, way[0]!).normalize(), r = () => Math.random() - 0.5;
    for (const [t, n] of [[0.1, 14], ...FITS.map(([s]) => [s, 48])] as const) if (was < t && now >= t) for (let i = 0; i < n; i++) {
      const pos = from.clone().addScaledVector(run, Math.random()).addScaledVector(side, r() * 1.2), fine = i % 3 > 0;
      this.fx!.emit(fine ? { pos, vel: new THREE.Vector3(r() * 0.5, 0.25 + Math.random() * 0.45, r() * 0.5), color: 0xb8a890, life: 0.8 + Math.random() * 0.9, size: 0.12, grow: 0.5, alpha: 0.1, drag: 2.2, grav: 0.7 } : { pos, vel: new THREE.Vector3(r() * 1.2, 0.9 + Math.random() * 0.9, r() * 1.2), color: i % 2 ? 0x7a4a2a : 0x4a3a30, life: 0.45 + Math.random() * 0.3, size: 0.012, alpha: 1, drag: 0.5, grav: 9 });
    }
  }
  private spark(at: THREE.Vector3, out: THREE.Vector3, n: number, live = false) {
    if (this.mute || !this.fx) return; const r = () => Math.random() - 0.5, pos = at.clone().addScaledVector(out, 0.02), far = this.eye?.distanceTo(pos) ?? 0; if (live) this.fx.emit({ pos, color: 0xc8e0ff, life: 0.12, size: 0.25 + 0.012 * n, glow: 16 });
    for (let i = 0; i < n; i++) this.fx.emit({ pos, vel: new THREE.Vector3(r() * 2.4, r() * 1.6, r() * 2.4).addScaledVector(out, 0.5 + Math.random() * 1.6), color: live ? (i % 3 ? 0xa8d0ff : 0xffffff) : i % 3 ? 0xffb45a : 0xfff0d0, life: (0.35 + Math.random() * 0.5) * (live ? 1.5 : 1), size: Math.max(live ? 0.022 : 0.007, far * SEEN), glow: 9, drag: 0.8, grav: 9, stretch: 0.014 });
  }
  /** What's left of a flame: a wisp of smoke out of the top. */
  private snuff({ at: [x, y, z], r }: Light) {
    if (this.mute || !this.fx) return; const n = () => Math.random() - 0.5;
    for (let i = 0; i < 9; i++) this.fx.emit({ pos: new THREE.Vector3(x + n() * 0.08, y + r * 0.5 + i * 0.035, z + n() * 0.08), vel: new THREE.Vector3(n() * 0.22, 0.35 + Math.random() * 0.4, n() * 0.22), color: 0xb8b0b4, life: 0.9 + Math.random() * 1.1, size: 0.05, grow: 0.24, alpha: 0.3, drag: 0.9, grav: -0.12 });
  }

  /** Glass out of a window, falling down the front of the house. */
  private shards(at: THREE.Vector3, out: THREE.Vector3) {
    if (this.mute || !this.fx) return; const r = () => Math.random() - 0.5;
    for (let i = 0; i < 26; i++) { const long = 0.025 + Math.random() ** 2 * 0.1; this.fx.bit(4, new THREE.Vector3(r(), r(), r()).multiplyScalar(0.25).addScaledVector(out, 0.08).add(at), new THREE.Vector3(r() * 2.4, r() * 2, r() * 2.4).addScaledVector(out, 0.5 + Math.random() * 1.5), new THREE.Vector3(long, 0.006, long * (0.4 + Math.random() * 0.4)), 2.5 + Math.random(), 0, 0xe4f2f4); }
  }

  /** Whatever isn't as it was built, as rows of numbers, for a clip that starts here. */
  save(): number[][] { return this.hits.flatMap((h, i) => (h ? [[i, Math.min(LONG, h.age), ...h.point.toArray(), ...h.out.toArray(), ...(h.hard === undefined ? [] : [h.hard, +!!h.again])]] : [])); }
  load(rows: readonly number[][]) { this.clear(); for (const [i, age, x, y, z, u, v, w, hard, again] of rows) { if (i! >= this.hits.length) continue; this.hits[i!] = { age: age!, point: new THREE.Vector3(x, y, z), out: new THREE.Vector3(u, v, w), ...(hard === undefined ? {} : { hard, again: !!again }) }; this.live.add(i!); this.turn++; } }
  /** Does something with nothing heard and no sparks. */
  quietly(f: () => void) { this.mute = true; try { f(); } finally { this.mute = false; } }
}
