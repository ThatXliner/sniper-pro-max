import * as THREE from "three";
import { KIND, MOST, OVER, TALL, stirring } from "../engine/stir";
import type { Collision } from "../engine/world";
import { WALK } from "./player";

/** Something that went from `a` to `b`, moving what hangs or grows beside it. `at` and `bt` are when, on this clock. */
interface Stir { kind: number; who: number; a: THREE.Vector3; at: number; b: THREE.Vector3; bt: number; /** how strong it was at either end, 0 to 1 */ sa: number; sb: number; reach: number; live: boolean }

/** Seconds until nothing can be seen of one: cloth rings down slower than plants stand up. */
const LIFE = 1.9, /** how far off it still shows, and where that starts to fade, in metres */ FAR = 60, NEAR = 45;
const REACH = 1.7, ROUND = 1, /** a body's push runs this many seconds ahead of it */ AHEAD = 0.1, /** the longest one piece of a path gets, in seconds and in metres */ PIECE = 0.8, LONG = 5, /** and a new piece has its full say once it's this long, so that a sharp turn swings things round instead of snapping them */ GROWN = 0.8;
/** Slower than this moves nothing, and a run moves the most. Crouching and creeping stay under it, so nothing gives away somebody who's being careful. */
const QUIET = WALK * 0.62, RUN = WALK * 1.15;
/** Slower than the first of these, in metres a second down, isn't a landing, and the second is as hard as one gets. How far round it a tent roof dips, in metres. */
const DROP = [-2.5, 7] as const, SAG = 1.5;
/** Whether somebody standing at `p` has cloth under them, such as the roof of a tent. */
export const onCloth = (world: Pick<Collision, "cast">, p: THREE.Vector3) => world.cast(p.clone().setY(p.y + 0.4), new THREE.Vector3(0, -1, 0), 0.8)?.surface === "cloth";
/** How strongly somebody going this fast over the ground moves what they pass. */
export const wake = (speed: number) => THREE.MathUtils.smoothstep(speed, QUIET, RUN);

/** What's moving the cloth and the plants of a map: people running by, rounds and blasts. Every screen works it out from what it already sees, a clip has its own, and the picture of it is `engine/stir.ts`. It's never more than a picture: nobody's way, round or sight changes. */
export class Stirs {
  private all: Stir[] = Array.from({ length: 48 }, () => ({ kind: 0, who: 0, a: new THREE.Vector3(), at: 0, b: new THREE.Vector3(), bt: 0, sa: 0, sb: 0, reach: 0, live: false }));
  private now = 0; private order = this.all.map((s) => ({ s, d: 0 })); private runs = new Map<number, Stir>(); /** how fast each of them was going up or down a frame ago */ private falls = new Map<number, number>(); private ends = new THREE.Vector3();
  /** @param soft whether there's cloth right under a spot, to land on */
  constructor(private soft: (p: THREE.Vector3) => boolean = () => false) {}
  /** how many there are just now */
  get count() { return this.all.reduce((n, s) => n + +s.live, 0); }
  clear() { for (const s of this.all) s.live = false; this.runs.clear(); this.falls.clear(); }
  update(dt: number) { this.now += dt; for (const s of this.all) if (s.live && this.now - s.bt > LIFE) { s.live = false; if (this.runs.get(s.who) === s) this.runs.delete(s.who); } }

  private add(kind: number, who: number, reach: number, a: THREE.Vector3, sa: number, b: THREE.Vector3, sb: number) {
    let s = this.all[0]!; for (const o of this.all) { if (!o.live) { s = o; break; } if (o.bt < s.bt) s = o; } if (s.live && this.runs.get(s.who) === s) this.runs.delete(s.who);
    s.kind = kind; s.who = who; s.reach = reach; s.a.copy(a); s.b.copy(b); s.sa = sa; s.sb = sb; s.at = s.bt = this.now; s.live = true; return s;
  }
  /** Where somebody is this frame and how they're moving. */
  follow(who: number, pos: THREE.Vector3, vel: THREE.Vector3, alive = true) {
    const fell = this.falls.get(who) ?? 0; this.falls.set(who, alive ? vel.y : 0); if (alive && fell < DROP[0] && vel.y > fell * 0.3 && this.soft(pos)) { const hard = THREE.MathUtils.smoothstep(-fell, 0, DROP[1]); this.add(KIND.landing, -9, SAG, pos, hard, pos, hard); }
    const w = alive ? wake(Math.hypot(vel.x, vel.z)) : 0, was = this.runs.get(who); if (!w) { if (was) this.runs.delete(who); return; }
    const to = this.ends.copy(pos).addScaledVector(vel, AHEAD); if (was) {
      const { a, b } = was, px = b.x - a.x, pz = b.z - a.z, long = Math.hypot(px, pz), gone = Math.hypot(to.x - b.x, to.y - b.y, to.z - b.z), on = px * vel.x + pz * vel.z > 0.96 * long * Math.hypot(vel.x, vel.z);
      if (gone < 3 && on && long < LONG && this.now - was.at < PIECE && Math.abs(w - was.sb) < 0.3) { b.copy(to); was.bt = this.now; if (long < 1.2) was.sb = w; else was.sb = Math.max(was.sb, w); return; }
      // a turn starts a new piece where the last one stopped. Somebody who's suddenly somewhere else never ran the way between
      if (gone < 3) { const { sb, bt } = was, s = this.add(KIND.person, who, REACH, b, sb, to, w); s.at = bt; this.runs.set(who, s); return; }
    }
    this.runs.set(who, this.add(KIND.person, who, REACH, pos, w * 0.5, to, w));
  }
  /** A round has flown on from `from` to `to`. One flight is one stir, however many frames it took. */
  round(from: THREE.Vector3, to: THREE.Vector3) {
    for (const s of this.all) if (s.live && s.kind === KIND.round && s.b.distanceToSquared(from) < 1e-3) { const px = s.b.x - s.a.x, py = s.b.y - s.a.y, pz = s.b.z - s.a.z, qx = to.x - from.x, qy = to.y - from.y, qz = to.z - from.z; if (px * qx + py * qy + pz * qz > 0.9998 * Math.hypot(px, py, pz) * Math.hypot(qx, qy, qz)) { s.b.copy(to); s.bt = this.now; return; } }
    this.add(KIND.round, -9, ROUND, from, 0.8, to, 0.8);
  }
  /** Something went off, and moves the air for `radius` metres round it. */
  blast(at: THREE.Vector3, radius: number, hard: number) { if (hard) this.add(KIND.blast, -9, radius, at, hard, at, hard); }

  /** Hands the nearest ones to the picture, as seen from `eye`. A match and a clip of it each have their own, and whoever is about to draw shows theirs. */
  show(eye: THREE.Vector3) {
    const { uStir, uStirs, uStirLo: { value: lo }, uStirHi: { value: hi } } = stirring, out = uStir.value; let n = 0;
    for (const o of this.order) { const s = o.s; if (!s.live) { o.d = Infinity; continue; } const d = away(eye, s.a, s.b); o.d = d > FAR ? Infinity : d + (s.kind === KIND.round ? 8 : 0); }
    this.order.sort(nearer); lo.setScalar(Infinity); hi.setScalar(-Infinity);
    for (const { s, d } of this.order) {
      if (n === MOST || d === Infinity) break; const fade = (1 - THREE.MathUtils.smoothstep(away(eye, s.a, s.b), NEAR, FAR)) * (s.kind === KIND.person ? Math.min(1, s.a.distanceTo(s.b) / GROWN) : 1), i = n++ * 12, r = s.reach;
      out[i] = s.a.x; out[i + 1] = s.a.y; out[i + 2] = s.a.z; out[i + 3] = this.now - s.at; out[i + 4] = s.b.x; out[i + 5] = s.b.y; out[i + 6] = s.b.z; out[i + 7] = this.now - s.bt; out[i + 8] = r; out[i + 9] = s.sa * fade; out[i + 10] = s.sb * fade; out[i + 11] = s.kind;
      lo.set(Math.min(lo.x, s.a.x - r, s.b.x - r), Math.min(lo.y, s.a.y - r, s.b.y - r), Math.min(lo.z, s.a.z - r, s.b.z - r)); hi.set(Math.max(hi.x, s.a.x + r, s.b.x + r), Math.max(hi.y, s.a.y + r + TALL + OVER, s.b.y + r + TALL + OVER), Math.max(hi.z, s.a.z + r, s.b.z + r));
    }
    uStirs.value = n;
  }
}
const nearer = (a: { d: number }, b: { d: number }) => (a.d === b.d ? 0 : a.d - b.d);
/** How far a point is from a line between two others. */
const away = (p: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3) => { const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, t = THREE.MathUtils.clamp(((p.x - a.x) * x + (p.y - a.y) * y + (p.z - a.z) * z) / Math.max(1e-6, x * x + y * y + z * z), 0, 1); return Math.hypot(a.x + x * t - p.x, a.y + y * t - p.y, a.z + z * t - p.z); };
