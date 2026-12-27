import * as THREE from "three";
import type { Collision } from "../engine/world";
import type { Good, Pane } from "../world/kit";
import type { Fx } from "./fx";

/** As much of a pane as it takes to tell what goes through it. */
export type Sheet = Pick<Pane, "at" | "right" | "up" | "out" | "half">;
/** Where something met a pane, whole or broken. */
export interface Crossing { i: number; point: THREE.Vector3; distance: number }
/** What it sounds like, how loud, and where. */
export type Noise = (cue: "pane_break" | "bottle_break" | "can_clank" | "can_drop" | "can_crack" | "tube_click", at: THREE.Vector3, gain: number) => void;

/** One piece of a broken pane. Where it is depends only on how long ago the glass went, so it can be put at any moment without playing up to it. */
export interface Shard {
  /** its corners, from its own middle, along the pane and up it */ pts: THREE.Vector2[]; from: THREE.Vector3; /** it's still in the frame */ tooth: boolean;
  /** seconds until the crack gets to it and it lets go */ wait: number; v: THREE.Vector3; axis: THREE.Vector3; spin: number;
  /** when it hits the ground and where, then the same for the hop after that */ t1: number; p1: THREE.Vector3; hop: THREE.Vector3; t2: number; p2: THREE.Vector3; lie: THREE.Quaternion; /** how much of it is left once it has landed */ left: number; /** it goes in, or off the edge of the map, and is gone by `t1` */ lost: boolean;
}
type Doing = "still" | "rock" | "fly" | "down" | "gone" | "wait";
const DOING: Doing[] = ["still", "rock", "fly", "down", "gone", "wait"];
/** What one thing behind the glass is doing. */
export interface Loose {
  at: Doing; /** its middle, and how it's turned from how it stood */ c: THREE.Vector3; q: THREE.Quaternion; v: THREE.Vector3; w: THREE.Vector3;
  /** rocking: how far it leans, how fast, and which way, 0 being out toward you and a right angle to your right */ lean: number; rate: number; way: number;
  /** seconds of spray left in it */ spray: number; /** how much a hit has flattened it, 1 being not at all */ dent: number; /** seconds until it drops, or since it began to fly */ t: number;
}
interface Hit { p: THREE.Vector3; push: THREE.Vector3; age: number }
export interface Case { broken: Hit | null; shards: Shard[]; hits: number; /** how much its light has taken */ heat: number; /** seconds of flicker left */ flick: number; dead: boolean; /** how bright it is, from 0 to 1 */ level: number; goods: Loose[]; /** goes up whenever it looks different */ turn: number }

const STEP = 1 / 120, G = 9.81;
/** Things that may be moving at once, and spraying. */
const MOST = 24, SPRAYS = 4;
/** Things one hit may knock off the shelf, besides the one it hits. */
const SPILL = 2;
/** Seconds until every piece of glass lies still. */
export const SETTLED = 4;
/** What the light in there takes before it goes, counted in good solid hits, and seconds it spends going. */
const TUBE = 5, DYING = 0.9;
/** What rocks a can: how fast it comes back up, how far it leans before it goes over, and how much of its speed is left after each knock. */
const SNAP = 70, TIP = { tin: 0.5, glass: 0.3 }, KEPT = 0.68;

const V = (v: readonly number[]) => new THREE.Vector3(v[0], v[1], v[2]), UP = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0);
/** Dice for one hit, the same on every screen and every time a clip is played. */
export function dice(i: number, n: number, p: THREE.Vector3) {
  const c = (v: number) => Math.round(Math.fround(v) * 200); let s = (Math.imul(i + 1, 2654435761) ^ Math.imul(n + 7, 40503) ^ Math.imul(c(p.x), 73856093) ^ Math.imul(c(p.y), 19349663) ^ Math.imul(c(p.z), 83492791)) >>> 0;
  return (a = 0, b = 1) => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), s | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return a + ((b - a) * ((t ^ (t >>> 14)) >>> 0)) / 4294967296; };
}
type Dice = ReturnType<typeof dice>;

/** The first pane between `p` and `reach` metres on, from either side, other than the ones in `past`. */
export function meets(list: readonly Sheet[], p: THREE.Vector3, d: THREE.Vector3, reach: number, past?: ReadonlySet<number>): Crossing | null {
  let best: Crossing | null = null;
  for (let i = 0; i < list.length; i++) {
    const { at, right, up, out, half } = list[i]!, speed = d.x * out[0] + d.y * out[1] + d.z * out[2]; if (Math.abs(speed) < 1e-6 || past?.has(i)) continue;
    const ox = at[0] - p.x, oy = at[1] - p.y, oz = at[2] - p.z, t = (ox * out[0] + oy * out[1] + oz * out[2]) / speed; if (t < 0 || t > (best?.distance ?? reach)) continue;
    const x = d.x * t - ox, y = d.y * t - oy, z = d.z * t - oz; if (Math.abs(x * right[0] + y * right[1] + z * right[2]) > half[0] || Math.abs(x * up[0] + y * up[1] + z * up[2]) > half[1]) continue;
    best = { i, point: p.clone().addScaledVector(d, t), distance: t };
  }
  return best;
}
/** The spot on a pane nearest to a point. */
export function nearest({ at, right, up, half }: Sheet, p: THREE.Vector3) {
  const c = V(at), r = V(right), u = V(up), o = p.clone().sub(c); return c.addScaledVector(r, THREE.MathUtils.clamp(o.dot(r), -half[0], half[0])).addScaledVector(u, THREE.MathUtils.clamp(o.dot(u), -half[1], half[1]));
}
/** The panes a blast gets to: where on each it's felt, and which way and how hard it pushes. */
export function* blown(list: readonly Sheet[], at: THREE.Vector3, hard: number, reach: number, sees: (p: THREE.Vector3) => boolean) {
  for (let i = 0; i < list.length; i++) {
    const s = list[i]!, point = nearest(s, at), push = point.clone().sub(at), far = push.length(), k = hard * (1 - far / reach); if (k < 0.04 || push.dot(V(s.out)) > 0 || !sees(point.clone().addScaledVector(V(s.out), 0.06))) continue;
    yield { i, point, push: push.divideScalar(far || 1).multiplyScalar(k) };
  }
}

/** The panes of a map and what stands behind them. All of it is for show: what stops a bullet or a foot stays as it was. Each screen works out the cans for itself from the rounds it sees fly. */
export class Panes {
  readonly state: Case[]; private live = new Set<number>(); private left = 0; private clanked = 0; /** only catching up, so nothing is heard and nothing sprays */ private mute = false; private frames: THREE.Quaternion[];
  constructor(readonly list: readonly Pane[], private world: Pick<Collision, "cast"> | null, private fx: Pick<Fx, "emit" | "bit"> | null = null, private noise: Noise = () => {}) {
    this.state = list.map(() => ({ broken: null, shards: [], hits: 0, heat: 0, flick: 0, dead: false, level: 1, goods: [], turn: 0 })); this.frames = list.map((p) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(p.right), V(p.up), V(p.out)))); this.state.forEach((_, i) => this.fresh(i));
  }
  private fresh(i: number) { const s = this.state[i]!; Object.assign(s, { broken: null, shards: [], hits: 0, heat: 0, flick: 0, dead: false, level: 1, turn: s.turn + 1, goods: this.list[i]!.goods.map((g): Loose => ({ at: g.spare ? "wait" : "still", c: V(g.at), q: new THREE.Quaternion(), v: new THREE.Vector3(), w: new THREE.Vector3(), lean: 0, rate: 0, way: 0, spray: 0, dent: 1, t: 0 })) }); }
  /** Everything whole and back on its shelf. */
  clear() { this.live.clear(); this.left = 0; this.state.forEach((s, i) => { if (s.hits || s.broken) this.fresh(i); }); }
  get moving() { return this.live.size > 0; }
  /** Things on the move, for the cap. */
  get busy() { let n = 0; for (const i of this.live) for (const g of this.state[i]!.goods) if (g.at === "rock" || g.at === "fly") n++; return n; }
  whole(i: number) { return !!this.state[i] && !this.state[i]!.broken; }
  meet(p: THREE.Vector3, d: THREE.Vector3, reach: number, past?: ReadonlySet<number>) { return meets(this.list, p, d, reach, past); }
  /** Whether a spot is on one, where a mark would be left hanging in the air. */
  on(p: THREE.Vector3) { return this.list.some((s) => nearest(s, p).distanceToSquared(p) < 0.0036); }
  /** Whichever way a piece of glass was turned while it was whole. */
  frame(i: number) { return this.frames[i]!; }

  /** Something gets to pane `i` at a point. `push` is which way, as long as the knock is hard (see `kick`). The first one takes the glass, and every one shakes what's behind. */
  strike(i: number, point: THREE.Vector3, push: THREE.Vector3) {
    const pane = this.list[i], s = this.state[i]; if (!pane || !s) return; const roll = dice(i, s.hits++, point), force = push.length(), hard = THREE.MathUtils.clamp(force / 0.2, 0.12, 1.5); this.live.add(i); s.turn++;
    if (!s.broken) { s.broken = { p: point.clone(), push: push.clone(), age: 0 }; s.shards = this.shatter(i, s.broken); this.say("pane_break", point, 0.75 + 0.35 * Math.min(1, hard)); if (!this.mute) this.glitter(point, V(pane.out)); }
    this.shake(pane, s, point, push, hard, roll);
    // a jolt can shake one loose inside, and it comes out where you'd pay for it
    const spare = s.goods.find((g) => g.at === "wait" && !g.t); if (spare && s.hits > 1 && roll() < 0.3 * hard) spare.t = roll(0.35, 0.6);
    if (pane.lit && !s.dead) { s.heat += Math.min(1, hard) * roll(0.7, 1.3); s.dead = s.heat >= TUBE; s.flick = s.dead ? DYING : Math.max(s.flick, roll(0.25, 0.6)); this.say("tube_click", V(pane.at), 1); }
  }
  /** A blast knocks every pane it can get to. */
  blast(at: THREE.Vector3, hard: number, reach: number, sees: (p: THREE.Vector3) => boolean, one: (i: number, point: THREE.Vector3, push: THREE.Vector3) => void = (i, point, push) => this.strike(i, point, push)) { for (const b of blown(this.list, at, hard, reach, sees)) one(b.i, b.point, b.push); }

  /** A blast throws the cans that are out: on the ground, in the air or rocking behind glass that went some time ago. A pane this very blast broke doesn't count, since not everybody hears of the two in the same order. `k` is 1 for a frag. */
  fling(at: THREE.Vector3, k: number) {
    const from = new THREE.Vector3(Math.round(at.x * 100) / 100, Math.round(at.y * 100) / 100 + 0.25, Math.round(at.z * 100) / 100), way = new THREE.Vector3(), far = 6 * k; let room = MOST - this.busy;
    this.state.forEach((s, i) => {
      if (!s.broken || s.broken.age < 0.5) return; const pane = this.list[i]!; if (from.distanceTo(V(pane.at)) > far + 12) return; let roll: Dice | null = null;
      s.goods.forEach((g, j) => {
        if (g.at !== "down" && g.at !== "fly" && g.at !== "rock") return; const d = way.subVectors(g.c, from).length(); if (d > far || (g.at === "down" && room-- <= 0)) return; way.divideScalar(d || 1); if (this.world?.cast(from, way, d - 0.12)) return; roll ??= dice(i, 7, from);
        const good = pane.goods[j]!, hard = (2 + 8 * (1 - d / far)) * Math.sqrt(k); if (good.glass && hard > 6) { this.smash(g, good, g.c.clone()); s.turn++; return; }
        if (g.at === "rock") way.copy(V(pane.out)); way.setY(0).normalize(); g.at = "fly"; g.t = 0; g.v.copy(way).multiplyScalar(hard * roll(0.7, 1.1)); g.v.y = hard * roll(0.35, 0.7); g.w.set(way.z, 0, -way.x).multiplyScalar(roll(8, 22)); this.live.add(i); s.turn++; this.clank("can_clank", g.c, 0.7);
      });
    });
  }

  private shake(pane: Pane, s: Case, point: THREE.Vector3, push: THREE.Vector3, hard: number, roll: Dice) {
    const out = V(pane.out), right = V(pane.right), up = V(pane.up), d = push.clone().normalize(), into = -d.dot(out); let room = MOST - this.busy, spill = SPILL, struck: Loose | null = null;
    const rows = s.goods.flatMap((g, j) => {
      if (g.at !== "still" && g.at !== "rock") return []; const good = pane.goods[j]!, deep = out.dot(V(pane.at).sub(g.c)), at = into > 0.05 ? point.clone().addScaledVector(d, deep / into) : point, o = g.c.clone().sub(at);
      return [{ g, good, x: Math.abs(o.dot(right)), y: Math.abs(o.dot(up)), far: 0 }];
    });
    for (const r of rows) r.far = Math.hypot(Math.max(0, r.x - r.good.r), Math.max(0, r.y - r.good.high / 2)); rows.sort((a, b) => a.far - b.far);
    for (const { g, good, far } of rows) {
      if (g.at === "still" && room <= 0) break;
      if (far < 0.008 && !struck) { struck = g; room--; this.burst(g, good, d, out, right, roll); continue; }
      let kick = (6.5 * hard * roll(0.55, 1.35)) / (1 + (far / 0.16) ** 2); if (kick < 0.7 || good.slumped) continue; if (kick > 3.4 && spill-- <= 0) kick = 3.4; if (g.at === "still") { room--; g.lean = 0; g.rate = 0; }
      g.at = "rock"; g.rate = Math.max(g.rate, kick); g.way = roll() < 0.6 ? roll(-0.7, 0.7) : roll(-Math.PI, Math.PI);
    }
  }
  /** The one that was hit. Tin goes flat on one side and spits out what's in it, and glass is just gone. */
  private burst(g: Loose, good: Good, d: THREE.Vector3, out: THREE.Vector3, right: THREE.Vector3, roll: Dice) {
    if (good.glass) { this.smash(g, good, g.c); return; }
    g.at = "fly"; g.t = 0; g.dent = roll(0.5, 0.68); g.v.copy(out).multiplyScalar(roll(1, 2.1)).addScaledVector(right, roll(-0.7, 0.7)).addScaledVector(UP, roll(0.2, 0.9)); g.w.copy(right).multiplyScalar(roll(3, 11)).addScaledVector(d, roll(-5, 5));
    if (this.state.reduce((n, s) => n + s.goods.filter((o) => o.spray > 0).length, 0) < SPRAYS) { g.spray = roll(0.9, 1.7); this.say("can_crack", g.c, 1.1); } this.say("can_drop", g.c, 0.9);
  }
  private smash(g: Loose, good: Good, at: THREE.Vector3) {
    g.at = "gone"; g.v.set(0, 0, 0); this.say("bottle_break", at, 0.6); if (this.mute || !this.fx) return; const r = () => Math.random() - 0.5;
    for (let i = 0; i < 9; i++) this.fx.bit(4, at, new THREE.Vector3(r() * 2.6, 0.6 + Math.random() * 1.4, r() * 2.6), new THREE.Vector3(0.012 + Math.random() * 0.02, 0.006, 0.01 + Math.random() * 0.014), 2);
    for (let i = 0; i < 14; i++) this.fx.emit({ pos: at, vel: new THREE.Vector3(r() * 2.4, 0.4 + Math.random() * 1.6, r() * 2.4), color: good.ink, life: 0.25 + Math.random() * 0.4, size: 0.02, grow: 0.16, alpha: 0.7, drag: 1.5, grav: 9 });
  }
  private glitter(p: THREE.Vector3, out: THREE.Vector3) { const r = () => Math.random() - 0.5; for (let i = 0; i < 16; i++) this.fx?.emit({ pos: p, vel: new THREE.Vector3(r() * 3, r() * 3, r() * 3).addScaledVector(out, 0.6 + Math.random() * 1.8), color: 0xe8f4ff, life: 0.18 + Math.random() * 0.3, size: 0.008, glow: 4, drag: 2, grav: 8, stretch: 0.012 }); }
  private say(cue: Parameters<Noise>[0], at: THREE.Vector3, gain: number) { if (!this.mute) this.noise(cue, at.clone(), gain); }
  /** A knock too soon after the last one isn't worth hearing. */
  private clank(cue: "can_clank" | "can_drop", at: THREE.Vector3, loud: number) { if (loud < 0.12 || this.clanked > 0) return; this.clanked = 0.055; this.say(cue, at, Math.min(1, loud)); }

  /** Cracks a pane from where it was hit: spokes out to the frame and rings across them. Most of the outer ring falls and leaves its teeth, and every piece splits once more on the ground. */
  private shatter(i: number, { p, push }: Hit): Shard[] {
    const pane = this.list[i]!, roll = dice(i, 99, p), [w, h] = pane.half, at = V(pane.at), right = V(pane.right), up = V(pane.up), out = V(pane.out), o = p.clone().sub(at), cx = THREE.MathUtils.clamp(o.dot(right), -w * 0.96, w * 0.96), cy = THREE.MathUtils.clamp(o.dot(up), -h * 0.96, h * 0.96), hard = THREE.MathUtils.clamp(push.length() / 0.2, 0.3, 1.5), all: Shard[] = [];
    const corners = [[w, h], [-w, h], [-w, -h], [w, -h]].map(([x, y]) => Math.atan2(y! - cy, x! - cx)), spokes = [...corners]; for (let n = 0; n < 11; n++) { const a = -Math.PI + ((n + roll(0.15, 0.85)) / 11) * Math.PI * 2; if (corners.every((c) => Math.abs(Math.atan2(Math.sin(a - c), Math.cos(a - c))) > 0.12)) spokes.push(a); } spokes.sort((a, b) => a - b);
    const edge = (a: number) => { const c = Math.cos(a), s = Math.sin(a); return Math.min(c > 1e-9 ? (w - cx) / c : c < -1e-9 ? (-w - cx) / c : Infinity, s > 1e-9 ? (h - cy) / s : s < -1e-9 ? (-h - cy) / s : Infinity); };
    const rings = spokes.map((a) => { const R = edge(a); return [0, roll(0.09, 0.15), roll(0.3, 0.42), roll(0.62, 0.8), 1].map((f) => new THREE.Vector2(cx + Math.cos(a) * R * f, cy + Math.sin(a) * R * f)); });
    const world = (q: THREE.Vector2) => at.clone().addScaledVector(right, q.x).addScaledVector(up, q.y), ahead = this.world?.cast(at.clone().addScaledVector(out, 0.08), out, 4)?.distance ?? 4;
    /** the ground under a spot in front of the glass */ const under = (q: THREE.Vector3) => this.world?.cast(q, DOWN, 14)?.point.y ?? null, floor = under(at.clone().addScaledVector(out, 0.3));
    const cut = (tri: THREE.Vector2[], tooth: boolean, own: { wait: number; v: THREE.Vector3; axis: THREE.Vector3; spin: number; lost: boolean } | null) => {
      const mid = tri.reduce((a, q) => a.add(q), new THREE.Vector2()).divideScalar(3), from = world(mid), pts = tri.map((q) => q.clone().sub(mid)), none = new THREE.Vector3(); if (!own) { all.push({ pts, from, tooth, wait: 0, v: none, axis: UP, spin: 0, t1: 0, p1: from, hop: none, t2: 0, p2: from, lie: new THREE.Quaternion(), left: 1, lost: false }); return; }
      const { v } = own, fall = (y: number) => { const drop = from.y - y; return drop > 0 ? (v.y + Math.sqrt(v.y * v.y + 2 * G * drop)) / G : 0.05; }, spot = (t: number) => from.clone().addScaledVector(v, t).add(new THREE.Vector3(0, (-G * t * t) / 2, 0));
      let lost = own.lost || floor === null, t1 = lost ? 0.3 : fall(floor!), p1 = spot(t1); if (!lost) { const y = under(p1.clone().setY(from.y)); if (y === null || y > from.y - 0.05) lost = true; else { t1 = fall(y); p1 = spot(t1).setY(y + roll(0.003, 0.008)); } }
      const down = v.y - G * t1, hop = new THREE.Vector3(v.x * 0.35 + roll(-0.7, 0.7), Math.abs(down) * roll(0.08, 0.24), v.z * 0.35 + roll(-0.7, 0.7)), long = (2 * hop.y) / G, p2 = p1.clone().addScaledVector(hop, long).setY(p1.y);
      if (!lost && this.world?.cast(p1.clone().setY(p1.y + 0.03), p2.clone().sub(p1).normalize(), p1.distanceTo(p2) + 0.03)) { hop.x = hop.z = 0; p2.copy(p1); }
      all.push({ pts, from, tooth, ...own, t1, p1, hop, t2: t1 + long, p2, lie: new THREE.Quaternion().setFromAxisAngle(UP, roll(0, 6.28)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2 + roll(-0.05, 0.05))), left: roll(0.35, 0.85), lost });
    };
    for (let n = 0; n < spokes.length; n++) {
      const a = rings[n]!, b = rings[(n + 1) % spokes.length]!; for (let r = 0; r < 4; r++) {
        let quad = [a[r]!, a[r + 1]!, b[r + 1]!, b[r]!]; if (r === 3) { const tip = a[3]!.clone().lerp(b[3]!, roll(0.2, 0.8)).lerp(a[4]!.clone().lerp(b[4]!, roll(0.25, 0.75)), roll(0.02, 0.7)); cut([a[4]!, b[4]!, tip], true, null); quad = [a[3]!, a[4]!, tip, b[3]!]; }
        const mid = quad.reduce((m, q) => m.add(q), new THREE.Vector2()).divideScalar(4), off = new THREE.Vector2(mid.x - cx, mid.y - cy), far = off.length(), near = Math.exp(-far / 0.2), inward = r < 2 && roll() < 0.3; off.normalize();
        const z = inward ? -roll(1.5, 3.5) : (roll(0.25, 0.9) + near * roll(0.5, 2.2) * hard), v = out.clone().multiplyScalar(z).addScaledVector(right, off.x * (0.25 + near * 1.8 * hard) + roll(-0.2, 0.2)).addScaledVector(up, off.y * (0.1 + near * 1.6 * hard) + roll(-0.15, 0.35));
        const long = Math.sqrt((2 * Math.max(0.2, at.y - (floor ?? at.y - 1))) / G); if (z * long > ahead - 0.1) v.addScaledVector(out, (ahead - 0.1) / long - z);
        const own = { wait: far * 0.1 + (1 - near) * roll(0, 0.16), v, axis: right.clone().multiplyScalar(roll(0.4, 1)).addScaledVector(up, roll(-0.6, 0.6)).addScaledVector(out, roll(-0.4, 0.4)).normalize(), spin: roll(1.5, 9) * (roll() < 0.5 ? -1 : 1), lost: inward };
        cut([quad[0]!, quad[1]!, quad[2]!], false, own); if (r) cut([quad[0]!, quad[2]!, quad[3]!], false, own);
      }
    }
    // and crumbs, thrown the furthest
    for (let n = 0; n < 36; n++) {
      const a = roll(0, 6.28), r = roll(0.01, 0.12), q = new THREE.Vector2(THREE.MathUtils.clamp(cx + Math.cos(a) * r, -w, w), THREE.MathUtils.clamp(cy + Math.sin(a) * r, -h, h)), z = roll(0.6, 3.4) * Math.sqrt(hard), long = Math.sqrt((2 * Math.max(0.2, at.y - (floor ?? at.y - 1))) / G);
      cut([0, 2.1, 4.2].map((b) => new THREE.Vector2(q.x + Math.cos(a + b) * roll(0.005, 0.016), q.y + Math.sin(a + b) * roll(0.005, 0.016))), false, { wait: r * 0.1, v: out.clone().multiplyScalar(Math.min(z, (ahead - 0.1) / long)).addScaledVector(right, Math.cos(a) * roll(0.2, 1.6)).addScaledVector(up, Math.sin(a) * roll(0.2, 1.6)), axis: right, spin: roll(5, 20), lost: false });
    }
    return all;
  }

  update(dt: number) {
    if (!this.live.size) { this.left = 0; return; }
    for (this.left += dt; this.left >= STEP; this.left -= STEP) { this.clanked -= STEP; for (const i of this.live) this.step(i); }
  }
  private step(i: number) {
    const pane = this.list[i]!, s = this.state[i]!; let busy = false; s.turn++;
    if (s.broken) { s.broken.age += STEP; busy = s.broken.age < SETTLED; }
    // on, or off, a couple of dozen times a second, and never the same twice
    if (s.flick > 0) { s.flick -= STEP; const n = Math.floor(s.flick * 26), on = (Math.imul(n + s.hits * 31 + i, 2654435761) >>> 28) % 5 > 1; s.level = s.flick <= 0 ? +!s.dead : on ? 1 : 0.12; busy = true; }
    s.goods.forEach((g, j) => { if (g.at === "wait" ? g.t > 0 : g.at === "rock" || g.at === "fly") { busy = true; this.shift(pane, pane.goods[j]!, g, s); } });
    if (!busy) this.live.delete(i);
  }
  private shift(pane: Pane, good: Good, g: Loose, s: Case) {
    const out = V(pane.out), right = V(pane.right);
    if (g.at === "wait") { if ((g.t -= STEP) <= 0) { g.at = "fly"; g.t = 0; g.v.copy(out).multiplyScalar(1.5).addScaledVector(UP, 0.5); g.w.copy(right).multiplyScalar(8); this.clank("can_drop", g.c, 0.9); } return; }
    if (g.at === "rock") {
      const tip = good.glass ? TIP.glass : TIP.tin, front = Math.cos(g.way), most = front > 0.35 && s.broken ? Infinity : front > 0.35 ? 0.22 : 0.15; g.rate -= SNAP * Math.sin(tip - g.lean) * STEP; g.lean += g.rate * STEP;
      if (g.lean > most) { g.lean = most; this.clank("can_clank", g.c, g.rate / 5); g.rate *= -0.5; }
      if (g.lean <= 0) { g.lean = 0; this.clank("can_clank", g.c, -g.rate / 6); g.rate *= -KEPT; g.way += Math.PI + 0.7 * Math.sin(g.way * 5 + good.at[0] * 9); if (g.rate < 0.45) { g.at = "still"; g.rate = 0; } }
      // it pivots on the edge it leans over
      const dir = out.clone().multiplyScalar(Math.cos(g.way)).addScaledVector(right, Math.sin(g.way)), axis = new THREE.Vector3().crossVectors(UP, dir); g.q.setFromAxisAngle(axis, g.lean); const foot = V(good.at).addScaledVector(UP, -good.high / 2).addScaledVector(dir, good.r); g.c.copy(V(good.at)).sub(foot).applyQuaternion(g.q).add(foot);
      if (g.lean > tip + 0.3) { g.at = "fly"; g.t = 0; g.v.copy(dir).multiplyScalar(0.35).addScaledVector(out, 0.75); g.w.copy(axis).multiplyScalar(7); }
      return;
    }
    g.t += STEP; const clear = g.c.clone().sub(V(pane.at)).dot(out) > good.r * 0.8, axis = V(good.up).applyQuaternion(g.q); g.v.y -= G * (clear ? 1 : 0.3) * STEP;
    if (g.spray > 0) {
      g.spray -= STEP; g.v.addScaledVector(axis, -2.6 * STEP); if (!this.mute && this.fx) { const r = () => Math.random() - 0.5; this.fx.emit({ pos: g.c.clone().addScaledVector(axis, good.high * 0.45), vel: axis.clone().multiplyScalar(2.2 + Math.random() * 1.6).add(new THREE.Vector3(r(), r() + 0.5, r())), color: Math.random() < 0.45 ? 0xf6f2ea : good.ink, life: 0.22 + Math.random() * 0.3, size: 0.012, grow: 0.16, alpha: 0.75, drag: 1.6, grav: 8 }); }
    }
    const stand = good.r * Math.sqrt(Math.max(0, 1 - axis.y * axis.y)) + (good.high / 2) * Math.abs(axis.y), pace = g.v.length();
    if (clear && this.world) {
      const floor = this.world.cast(g.c, DOWN, stand + Math.max(0, -g.v.y) * STEP + 0.004), way = g.v.clone().setY(0), flat = way.length(), wall = flat > 0.02 ? this.world.cast(g.c, way.divideScalar(flat), good.r + flat * STEP) : null;
      if (wall) { const n = wall.normal, vn = g.v.dot(n); if (vn < 0) { this.clank("can_drop", g.c, -vn / 3); g.v.addScaledVector(n, -1.35 * vn); } }
      if (floor && g.v.y <= 0.02) {
        const fast = -g.v.y; if (good.glass && fast > 2) { this.smash(g, good, floor.point); return; }
        g.c.y = floor.point.y + stand; if (fast > 0.5) { this.clank("can_drop", g.c, fast / 3.5); g.v.y = fast * 0.3; g.v.x *= 0.75; g.v.z *= 0.75; } else g.v.y = 0;
        // a can rolls across itself and drags along itself, and falls onto its side
        const along = axis.clone().setY(0); if (along.lengthSq() < 1e-6) along.copy(right); along.normalize(); const drag = g.v.dot(along); g.v.addScaledVector(along, -drag * (1 - Math.exp(-9 * STEP))); const k = Math.exp(-(g.dent < 1 ? 2.6 : 1.4) * STEP); g.v.x *= k; g.v.z *= k;
        g.w.crossVectors(UP, g.v).divideScalar(good.r); const lay = Math.asin(THREE.MathUtils.clamp(axis.y, -1, 1)), turn = Math.sign(lay) * Math.min(Math.abs(lay), 9 * STEP); if (Math.abs(lay) > 1e-4) g.q.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3().crossVectors(axis, UP).normalize(), -turn));
        if ((pace < 0.05 && Math.abs(lay) < 0.03 && g.spray <= 0) || g.t > 7) { g.at = "down"; g.v.set(0, 0, 0); g.spray = 0; return; }
      }
    }
    g.c.addScaledVector(g.v, STEP); const w = g.w.length(); if (w > 0.01) g.q.premultiply(new THREE.Quaternion().setFromAxisAngle(g.w.clone().divideScalar(w), w * STEP)); if (g.c.y < pane.at[1] - 15) g.at = "gone";
  }

  /** Everything that isn't as it was at the start, as rows of numbers, for a clip that starts here. */
  save(): number[][] {
    const n = (v: number) => Math.round(v * 1e4) / 1e4, xyz = (v: THREE.Vector3) => [n(v.x), n(v.y), n(v.z)];
    return this.state.flatMap((s, i) => (s.hits ? [[0, i, s.hits, n(s.heat), n(s.flick), +s.dead, ...(s.broken ? [n(s.broken.age), ...s.broken.p.toArray(), ...s.broken.push.toArray()] : [])], ...s.goods.flatMap((g, j) => (g.at === "still" || (g.at === "wait" && !g.t) ? [] : [[1, i, j, DOING.indexOf(g.at), ...xyz(g.c), ...g.q.toArray().map(n), ...xyz(g.v), ...xyz(g.w), n(g.lean), n(g.rate), n(g.way), n(g.spray), n(g.dent), n(g.t)]]))] : []));
  }
  load(rows: readonly number[][]) {
    this.clear();
    for (const [kind, i, ...r] of rows) {
      const s = this.state[i!]; if (!s) continue; this.live.add(i!); s.turn++;
      if (!kind) { const [hits, heat, flick, dead, age, ...at] = r; Object.assign(s, { hits, heat, flick, dead: !!dead, level: dead && !(flick! > 0) ? 0 : 1 }); if (age !== undefined) this.fell(i!, new THREE.Vector3(...at.slice(0, 3)), new THREE.Vector3(...at.slice(3)), age); continue; }
      const [j, at, a, b, c, qx, qy, qz, qw, vx, vy, vz, wx, wy, wz, lean, rate, way, spray, dent, t] = r as [number, ...number[]], g = s.goods[j]; if (!g) continue; g.at = DOING[at!] ?? "gone"; g.c.set(a!, b!, c!); g.q.set(qx!, qy!, qz!, qw!); g.v.set(vx!, vy!, vz!); g.w.set(wx!, wy!, wz!); Object.assign(g, { lean, rate, way, spray, dent, t });
    }
  }
  /** A pane that went some time ago, for whoever wasn't there. Its cans are still on their shelves. */
  fell(i: number, p: THREE.Vector3, push: THREE.Vector3, age = SETTLED) { const s = this.state[i]; if (!s || s.broken) return; s.hits ||= 1; s.broken = { p, push, age }; s.shards = this.shatter(i, s.broken); s.turn++; this.live.add(i); }
  /** Does something with nothing heard and nothing sprayed. */
  quietly(f: () => void) { this.mute = true; try { f(); } finally { this.mute = false; } }
}

const S = new THREE.Vector3(), Q = new THREE.Quaternion();
/** Where a shard is `age` seconds after the glass went, and how big, which is nothing once it's gone. `frame` is how it was turned while the pane was whole. */
export function pose(s: Shard, age: number, frame: THREE.Quaternion, p: THREE.Vector3, q: THREE.Quaternion): number {
  const t = age - s.wait; if (s.tooth || t <= 0) { p.copy(s.from); q.copy(frame); return 1; }
  if (t < s.t1) { p.copy(s.from).addScaledVector(s.v, t); p.y -= (G * t * t) / 2; q.setFromAxisAngle(s.axis, s.spin * t).multiply(frame); return s.lost ? Math.max(0, 1 - t / 0.3) : 1; }
  if (s.lost) { p.copy(s.from); q.copy(frame); return 0; }
  // it cracks again as it lands, and what's left turns flat over the last hop
  const u = t - s.t1, long = s.t2 - s.t1, k = long > 0.01 ? Math.min(1, u / long) : 1; if (k >= 1) { p.copy(s.p2); q.copy(s.lie); return s.left; }
  p.copy(s.p1).addScaledVector(S.copy(s.hop), u); p.y -= (G * u * u) / 2; q.setFromAxisAngle(s.axis, s.spin * s.t1).multiply(frame).slerp(Q.copy(s.lie), k); return 1 - (1 - s.left) * Math.min(1, k * 3);
}
