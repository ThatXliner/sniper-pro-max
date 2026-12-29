import * as THREE from "three";
import { NADES } from "./config";
import { LIFE } from "./smoke";
import { FLAG, MOVES, between, last, type Body, type Event, type Me, type Story } from "./tape";

/** What the director needs of a map. */
export interface Walls { cast(o: THREE.Vector3, d: THREE.Vector3, far: number): { distance: number } | null }
/** What it needs of a clip. Without `bodies` and `falls` it only knows where they were hit. */
export type Script = Pick<Story, "me" | "events"> & Partial<Pick<Story, "bodies" | "falls" | "clouds">>;
/** One picture: where the camera is and what it's turned to. `bullet` is where the round is, while the camera goes along with it. */
export interface Shot { pos: THREE.Vector3; look: THREE.Vector3; fov: number; bullet: THREE.Vector3 | null }
interface Kill { t: number; /** where they were hit */ at: THREE.Vector3; rig: number; /** when the round left, and from where */ fired: number; from: THREE.Vector3; ridden: boolean; /** metres it went */ far: number; /** them in this life: on their feet, then going down */ up: Body[]; down: { t: number; j: THREE.Vector3[] }[]; /** when the camera starts turning to them, and when it lets them go */ on: number; off: number; /** and until when that is, once it's known what's done with them */ hold: number; /** gets the big treatment, if there's room for it */ big: boolean }
/** How far off the line of a shot the camera keeps on its way along it, or nothing to go straight. */
type Hug = THREE.Vector3 | null;
/** The camera leaves you and goes to whoever you hit. Without `way` it cuts instead. */
interface Ride { k: Kill; from: number; to: number; way: { hug: Hug; /** when it sets off and when it's there */ go: number; there: number } | null; /** when it starts back to you, if it does */ back: number; pos: THREE.Vector3; drift: THREE.Vector3 }

const /** seconds between places the follow camera could be */ STEP = 0.2, TINY = 1 / 60, /** ways round you, and heights */ ROUND = 16, HIGH = [0.1, 0.36, 0.72], /** how far back it likes to be, how close it may be pushed, and what it keeps off walls */ BACK = 4, CLOSE = 1.3, SKIN = 0.28, /** frames you may be hidden for */ BLINK = 14, /** and that it can stand and wait for */ WAIT = 45, /** metres back along your path, or ahead on it */ TRAIL = [2.2, 3, 3.8, -2.6, -3.6];
/** What a cut costs beside moving, so there are few, and only where the camera would otherwise be stuck. */
const CUT = 16, /** and losing sight of you between two places */ LOST = 3, /** or of whoever you're about to hit */ BLIND = 5;
/** No picture stays up for less than this many seconds. */
const TAKE = 1.55;
/** A shot this many metres long is worth watching from outside whatever else is in the clip. */
export const RIDE = 45;
/** Over your shoulder: metres back, to the side and up from the middle of you. */
export const SHOULDER = [[2.7, 0.8, 0.55], [2.7, -0.8, 0.55], [3.6, 1.1, 0.8], [3.6, -1.1, 0.8], [2, 0.75, 0.6], [2, -0.75, 0.6]] as const;
/** How much of the picture's height somebody about to be hit should fill, and how far the lens goes for it. */
const TALL = 0.27, TIGHT = 17, NEAR = 45;
/** Seconds after a hit until they're on the floor. */
const FALLEN = 0.75;
const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = v(0, 1, 0), { lerp, clamp, degToRad, radToDeg } = THREE.MathUtils, smooth = (a: number, b: number, x: number) => THREE.MathUtils.smoothstep(x, a, b), turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const SIDES = [v(1, 0, 0), v(-1, 0, 0), v(0, 1, 0), v(0, -1, 0), v(0, 0, 1), v(0, 0, -1)];
const way = (az: number, el: number) => v(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));

/** How far a camera can go from `o` along `d` before it, or a corner of its picture, meets a wall. */
export function room(w: Walls, o: THREE.Vector3, d: THREE.Vector3, far: number, skin = SKIN) {
  const side = v().crossVectors(d, UP); if (side.lengthSq() < 1e-4) side.set(1, 0, 0); side.normalize(); const up = v().crossVectors(side, d); let out = far;
  for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const from = o.clone().addScaledVector(side, a * skin * 0.7).addScaledVector(up, b * skin * 0.7), off = a || b ? w.cast(o, from.clone().sub(o).normalize(), skin * 0.7 + 0.02) : null; if (off) continue; const h = w.cast(from, d, out + skin); if (h) out = Math.min(out, h.distance - skin); }
  // the rays can pass either side of a post or the edge of a sign, so where it ends has to be clear all round as well
  const end = v(); while (out > 0 && !free(w, end.copy(o).addScaledVector(d, out), skin * 0.7)) out -= 0.1;
  return Math.max(0, out);
}
const sees = (w: Walls, a: THREE.Vector3, b: THREE.Vector3) => { const d = v().subVectors(b, a), L = d.length(); if (L < 0.05) return true; const h = w.cast(a, d.divideScalar(L), L); return !h || h.distance > L - 0.25; };
/** Nothing solid within reach of the lens. */
const free = (w: Walls, p: THREE.Vector3, far = SKIN + 0.05) => SIDES.every((a) => !w.cast(p, a, far));
/** How close a straight line comes to somebody standing at `feet`. */
function clearance(a: THREE.Vector3, b: THREE.Vector3, feet: { x: number; y: number; z: number }, tall: number) { const x = b.x - a.x, z = b.z - a.z, u = clamp(((feet.x - a.x) * x + (feet.z - a.z) * z) / (x * x + z * z || 1), 0, 1), y = a.y + (b.y - a.y) * u; return Math.hypot(a.x + x * u - feet.x, a.z + z * u - feet.z, Math.max(0, feet.y - y, y - feet.y - tall)); }
/** Rounds off a list of numbers over `wide` steps either way, never reaching past the ends. */
function round(a: number[], wide: number) { return a.map((_, i) => { let s = 0, n = 0; for (let k = -wide; k <= wide; k++) { const q = a[Math.min(a.length - 1, Math.max(0, i + k))]!, w = 1 - Math.abs(k) / (wide + 1); s += q * w; n += w; } return s / n; }); }
const rounds = (a: THREE.Vector3[], wide: number) => { const x = round(a.map((p) => p.x), wide), y = round(a.map((p) => p.y), wide), z = round(a.map((p) => p.z), wide); return a.map((_, i) => v(x[i], y[i], z[i])); };

/** The smallest of a list within `wide` steps of each place in it. */
const least = (a: number[], wide: number) => a.map((_, i) => { let m = Infinity; for (let q = Math.max(0, i - wide); q <= Math.min(a.length - 1, i + wide); q++) m = Math.min(m, a[q]!); return m; });
/** From one direction to another by a share of the way, the short way round. */
const veer = (a: THREE.Vector3, b: THREE.Vector3, k: number) => { const d = a.angleTo(b); if (d < 1e-4 || k <= 0) return a.clone(); const axis = v().crossVectors(a, b); if (axis.lengthSq() < 1e-8) axis.copy(UP); return a.clone().applyAxisAngle(axis.normalize(), d * Math.min(1, k)); };

/** The middle of you, a bit above the hips so the head and the feet both fit. */
const middle = (m: Me) => v(m.x, m.y + (m.flags & FLAG.alive ? Math.max(0.75, m.tall * 0.66) : 0.6), m.z);

/** Works out the whole film of a clip before the first frame of it is shown. Knowing what's coming is what lets the camera be in the right place, stay out of the walls and seldom cut. */
export class Film {
  readonly kills: Kill[]; /** where the picture jumps, and why it did */ cuts: { t: number; why: "follow" | "jump" | "wall" | "wide" | "ride" | "back" }[] = [];
  private from: number; private to: number; private n: number; private at: Me[]; private focus: THREE.Vector3[] = []; private eye: THREE.Vector3[] = []; /** which way it looks from there */ private gazes: THREE.Vector3[] = []; private zoom: number[] = [];
  private stills: { from: number; to: number; pos: THREE.Vector3; look: THREE.Vector3; fov: number }[] = []; private rides: Ride[] = []; /** where time runs slow, and how slow */ slow: { from: number; to: number; rate: number; /** and is over at once, rather than easing off */ snap?: boolean }[] = []; /** the moments on screen, one for each frame */ private reel: number[] = [];

  /** The same, a little at a time, so that planning a long one doesn't freeze the page. */
  static async plan(story: Script, from: number, to: number, walls: Walls) { const f = new Film(story, from, to, walls, true); let t = performance.now(); for (const _ of f.work()) if (performance.now() - t > 10) { await new Promise((r) => setTimeout(r)); t = performance.now(); } return f; }
  constructor(private story: Script, from: number, to: number, private walls: Walls, later = false) {
    this.from = from; this.to = to; this.n = Math.max(2, Math.ceil((to - from) / TINY) + 1); this.at = Array.from({ length: this.n }, (_, i) => between(story.me, Math.min(to, from + i * TINY))); this.kills = this.find(story.events); this.time(); if (!later) for (const _ of this.work());
  }
  private *work() { const parts = yield* this.follow(); this.rank(); yield* this.pickRides(); yield* this.pickStill(); for (const [a, b] of parts) yield* this.gaze(a, b); this.cuts = this.cuts.filter((c) => !this.rides.some((r) => c.t > r.from + 1e-6 && c.t < r.to - 1e-6)).sort((a, b) => a.t - b.t).filter((c, i, l) => !i || c.t - l[i - 1]!.t > 1e-3); this.reel = frames(this.from, this.to, (t) => this.pace(t)); }
  private me(t: number) { return this.at[clamp(Math.round((t - this.from) / TINY), 0, this.n - 1)]!; }

  // ---- who you hit --------------------------------------------------------
  private find(events: Event[]): Kill[] {
    const out: Kill[] = [], shots = events.filter((e) => e.op === "shot"), { bodies, falls } = this.story; for (const e of events) {
      if (e.op !== "kill" || e.t < this.from || e.t > this.to) continue; const at = e.args[4] as THREE.Vector3, from = e.args[5] as THREE.Vector3, rig = e.args[3] as number;
      // the round that did it is the last one that could have got there, and a knife or a grenade had none
      const s = shots.filter((q) => { const gone = e.t - q.t, far = (q.args[0] as THREE.Vector3).distanceTo(at); return gone >= 0 && gone < 0.12 + (2.5 * far) / Math.max(1, q.args[2] as number) && gone > (0.3 * far) / Math.max(1, q.args[2] as number) - 0.04; }).at(-1), o = ((s?.args[0] as THREE.Vector3 | undefined) ?? from).clone();
      const rows = bodies?.get(rig) ?? [], n = last(rows, e.t + 0.002), life = rows[n]?.life, fall = falls?.get(rig) ?? []; let a = last(fall, e.t - 0.03) + 1; const down: Kill["down"] = []; for (; fall[a] && fall[a]!.t - (down.at(-1)?.t ?? e.t) < 0.3; a++) down.push(fall[a]!);
      out.push({ t: e.t, at, rig, fired: s ? s.t : e.t, from: o, ridden: !!s && !!s.args[4], far: o.distanceTo(at), up: rows.filter((b) => b.life === life && b.state && b.t <= e.t && b.t > e.t - 5), down, on: 0, off: 0, hold: 0, big: false });
    } return out;
  }
  /** Their head, chest, hips and feet at a moment. */
  private them(k: Kill, t: number): THREE.Vector3[] {
    if (k.down.length && t >= k.down[0]!.t) { const n = Math.max(0, last(k.down, t)), a = k.down[n]!, b = k.down[n + 1] ?? a, u = b === a ? 0 : (t - a.t) / (b.t - a.t); return [3, 1, 0, 12, 16].map((i) => a.j[i]!.clone().lerp(b.j[i]!, u)); }
    const n = last(k.up, t), a = k.up[Math.max(0, n)]; if (!a) { const y = k.at.y - 1.25; return [1.62, 1.3, 0.95, 0.08].map((h) => v(k.at.x, y + h, k.at.z)); }
    const b = k.up[n + 1] ?? a, u = b === a ? 0 : clamp((t - a.t) / (b.t - a.t), 0, 1), c = lerp(a.crouch, b.crouch, u) * 0.5; return [1.62 - c, 1.3 - c, 0.95 - c, 0.08].map((h) => v(lerp(a.x, b.x, u), lerp(a.y, b.y, u) + h, lerp(a.z, b.z, u)));
  }
  /** The middle of them, kept steady while they go down. */
  private mid(k: Kill, t: number) { const sum = v(); let n = 0; for (const d of [-0.12, -0.06, 0, 0.06, 0.12]) { const [head, chest, hips, foot] = this.them(k, t + d) as [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3]; sum.add(head).addScaledVector(chest, 1.5).add(hips).addScaledVector(foot, 0.5); n += 4; } return sum.divideScalar(n); }
  /** Whether there's smoke between two places, or round both of them. */
  private fog(a: THREE.Vector3, b: THREE.Vector3, t: number) { const R = NADES.smoke.radius * 0.86; return (this.story.clouds ?? []).some((c) => { if (t - c.at < 0.3 || t - c.at > LIFE - 1.5) return false; const y = c.p.y + (c.up ? 0 : 1.6), d = v(b.x - a.x, (b.y - a.y) * 1.25, b.z - a.z), q = v(c.p.x - a.x, (y - a.y) * 1.25, c.p.z - a.z), u = clamp(q.dot(d) / (d.lengthSq() || 1), 0, 1); return q.addScaledVector(d, -u).length() < R; }); }
  /** How much of them can be seen from somewhere, from 0 to 1, with you in the way or not. */
  private view(p: THREE.Vector3, k: Kill, t: number) { const [head, chest, hips] = this.them(k, t) as [THREE.Vector3, THREE.Vector3, THREE.Vector3], m = this.me(t), up = !!(m.flags & FLAG.alive), open = (q: THREE.Vector3) => (!up || clearance(p, q, m, m.tall) > 0.34) && sees(this.walls, p, q); return (0.4 * +open(head) + 0.4 * +open(chest) + 0.2 * +open(hips)) * (p.distanceTo(chest) > 3.5 && this.fog(p, chest, t) ? 0.25 : 1); }
  /** Everybody else on their feet near somewhere. */
  private others(t: number, at: THREE.Vector3, far: number, but: number) { const out: Body[] = []; for (const [rig, rows] of this.story.bodies ?? []) { const b = rows[Math.max(0, last(rows, t))]!; if (rig !== but && b.state && Math.abs(b.t - t) < 0.3 && Math.hypot(b.x - at.x, b.z - at.z) < far) out.push(b); } return out; }
  /** Something big right in front of the lens spoils a picture, even when everybody can be seen past it. */
  private clutter(p: THREE.Vector3, at: THREE.Vector3) { const f = at.clone().sub(p).normalize(), side = v().crossVectors(f, UP).normalize(), up = v().crossVectors(side, f); let n = 0; for (const [x, y] of [[-0.28, -0.12], [0.28, -0.12], [-0.12, 0.08], [0.12, 0.08], [-0.45, 0.1], [0.45, 0.1], [0, -0.22]] as const) if (this.walls.cast(p, f.clone().addScaledVector(side, x).addScaledVector(up, y).normalize(), 1.7)) n += 0.35; return n; }
  /** When the camera turns to each of them, and when it lets them go for the next. */
  private time() { const K = this.kills; K.forEach((k, i) => { const next = K[i + 1], was = K[i - 1]; k.on = Math.max(k.fired - 1, was ? Math.min(was.t + 0.35, k.fired - 0.25) : -Infinity); k.off = Math.max(k.t + 0.65, next && next.fired < k.t + 1.6 ? next.fired - 0.1 : 0); k.hold = k.off; }); }
  /** How well somebody can be seen from beside you as they're hit and go down, from 0 to 1. */
  private plain(k: Kill) { const all = [k.fired - 0.02, k.t, k.t + 0.25, k.t + 0.45, k.t + 0.6].filter((t) => t < this.to); return all.reduce((n, t) => n + this.view(this.base(t).pos, k, t), 0) / all.length; }
  /** Chooses which kills get the big treatment: the last of several quick ones, the longest, the one it ends on, and those you'd otherwise miss. Everything else is seen from over your shoulder. */
  private rank() {
    const K = this.kills, quick = (i: number) => { let n = 0; for (; i > 0 && K[i]!.t - K[i - 1]!.t < 2.6; i--) n++; return n; }, worth = K.map((k, i) => 15 * quick(i) + Math.min(80, k.far) + (i === K.length - 1 ? 60 : 0) - (k.far < 4.5 ? 40 : 0) + 45 * (1 - this.plain(k))), most = 1 + Math.floor((this.to - this.from) / 7), chosen: Kill[] = [];
    for (const i of K.map((_, q) => q).sort((a, b) => worth[b]! - worth[a]!)) { const k = K[i]!, next = K[i + 1]; if (chosen.length >= most) break; if ((next && next.fired - k.t < 1.5) || k.fired < this.from + 0.3 || chosen.some((q) => Math.abs(q.t - k.t) < 3.5)) continue; k.big = true; chosen.push(k); }
  }
  /** Whoever you're about to get, or just got, and how much that matters right now. */
  private busy(t: number) { let best: { k: Kill; w: number } | null = null; for (const k of this.kills) { const w = smooth(k.on - 0.3, k.fired - 0.3, t) * (1 - smooth(k.off, k.off + 0.4, t)); if (w > 0.01 && (!best || w >= best.w)) best = { k, w }; } return best; }

  // ---- staying with you ---------------------------------------------------
  /** Places the camera could be at one moment, as steps away from you: 48 around you, pulled in where there's a wall, a few on the very path you take, and over your shoulder when there's somebody to shoot. You fitted through every door and window on that path, so a camera does too. */
  private places(focus: THREE.Vector3[], gone: number[], i: number, foe: THREE.Vector3 | null) {
    const F = focus[i]!, out: { o: THREE.Vector3; behind: boolean }[] = []; for (let az = 0; az < ROUND; az++) for (const h of HIGH) { const d = way((az / ROUND) * Math.PI * 2, h); out.push({ o: d.multiplyScalar(room(this.walls, F, d, BACK)), behind: false }); }
    for (const far of TRAIL) { const want = gone[i]! - far; let q = i; while (q > 0 && q < gone.length - 1 && (far > 0 ? gone[q]! > want : gone[q]! < want)) q -= Math.sign(far); if (far > 0 ? gone[q]! > want + 0.3 : gone[q]! < want - 0.3) continue; for (const up of [0.05, 0.45]) { const o = focus[q]!.clone().sub(F); o.y += up; const long = o.length(); if (long > CLOSE && long < BACK + 0.5 && room(this.walls, F, o.clone().divideScalar(long), long) >= long - 0.02) out.push({ o, behind: false }); } }
    if (foe) { const d = foe.clone().sub(F), side = v(-d.z, 0, d.x).normalize(); d.normalize(); d.y = clamp(d.y, -0.5, 0.35); d.normalize(); for (const [back, over, up] of SHOULDER) { const o = side.clone().multiplyScalar(over).addScaledVector(d, -back).addScaledVector(UP, up), long = o.length(); if (room(this.walls, F, o.clone().divideScalar(long), long) >= long - 0.02) out.push({ o, behind: true }); } }
    return out;
  }
  /** The camera that follows you. Every fifth of a second there are some places it could be, and this finds the run of them that shows you best with the least turning, and whoever you hit when you hit them. */
  private *follow() {
    const parts: [number, number][] = [], { from, n, walls, at } = this, raw = at.map(middle), jumps = [0]; for (let i = 1; i < n; i++) if (raw[i]!.distanceTo(raw[i - 1]!) > 2.5) { jumps.push(i); this.cuts.push({ t: from + i * TINY, why: "jump" }); }
    jumps.push(n);
    for (let j = 0; j + 1 < jumps.length; j++) {
      const a = jumps[j]!, b = jumps[j + 1]!, here = raw.slice(a, b), xs = round(here.map((p) => p.x), 7), ys = round(here.map((p) => p.y), 9), zs = round(here.map((p) => p.z), 7), focus = here.map((p, i) => { const s = v(xs[i], ys[i], zs[i]); return sees(walls, p, s) ? s : p; }), gone = [0]; for (let i = 1; i < focus.length; i++) gone.push(gone[i - 1]! + focus[i]!.distanceTo(focus[i - 1]!));
      const every = Math.round(STEP / TINY), count = Math.max(1, Math.ceil(here.length / every)), hush = Math.ceil(TAKE / STEP), head = this.heading(at.slice(a, b)), steps: { o: THREE.Vector3; sum: number; back: number; cut: boolean; age: number }[][] = [];
      for (let s = 0; s < count; s++) {
        yield; const i = Math.min(here.length - 1, s * every), t = from + (a + i) * TINY, m = at[a + i]!, flat = MOVES[m.move] === "slide" || MOVES[m.move] === "wall", foe = this.busy(t), F = focus[i]!, was = steps[s - 1], others = this.others(t, F, 8, foe?.k.rig ?? -1), T = foe && this.mid(foe.k, Math.min(t, foe.k.t)), D = T ? T.distanceTo(F) : 0, tense = foe && t > foe.k.fired - 0.35 && t < foe.k.t + 0.65;
        // a cut only from somewhere that's been up long enough, and only to somewhere that will be
        let cheap = -1; if (was && s > 0 && s <= count - hush) was.forEach((q, x) => { if (q.age >= hush && (cheap < 0 || q.sum < was[cheap]!.sum)) cheap = x; });
        steps.push(this.places(focus, gone, i, T).map(({ o, behind }) => {
          const long = o.length(), az = Math.atan2(o.x, o.z), el = Math.asin(o.y / (long || 1)), off = Math.abs(turn(az - head[i]!)), w = foe?.w ?? 0; let c = (behind ? 0 : 9 * (1 - Math.min(1, long / BACK)) ** 2) + (long < CLOSE ? 30 : 0);
          // behind you and off to one side reads best; from in front you can't see where they're going
          c += (1 - w) * (off < 0.25 ? 0.35 : off < 1.15 ? 0 : off < 1.9 ? 0.5 : 2.2); c += flat ? 1.6 * Math.max(0, el - 0.15) : 0.9 * Math.abs(el - 0.36); if (behind) c += 1.2 * (1 - w); const p = o.clone().add(F); if (others.some((b) => clearance(p, F, b, 1.8) < 0.4)) c += 1.5; if (this.fog(p, F, t)) c += 1.5;
          // up close it's the two of you from the side; any farther and it's down the line of the shot
          if (foe && T) { const out = Math.abs(turn(az - Math.atan2(F.x - T.x, F.z - T.z))); c += w * (D < 4 ? 1.5 * Math.max(0, 0.5 - out) + (out > 2 ? 2 : 0) : (out < 0.15 ? 0.6 : 0) + 3.2 * Math.max(0, out - 0.35)); if (tense) { if (others.some((b) => clearance(p, p.clone().lerp(T, Math.min(1, 6 / D)), b, 1.8) < 0.35)) c += 3; c += BLIND * (1 - this.view(p, foe.k, t)) + this.clutter(p, T); } }
          if (!was) return { o, sum: c, back: 0, cut: false, age: 0 }; let low = cheap < 0 ? Infinity : was[cheap]!.sum + CUT, back = Math.max(0, cheap), cut = true; const ways: [number, number][] = []; for (let k = 0; k < was.length; k++) { const d = was[k]!.o.distanceToSquared(o); if ((d < 11 || cheap < 0) && was[k]!.sum + 0.17 * d < low) ways.push([was[k]!.sum + 0.17 * d + (d < 11 ? 0 : CUT), k]); }
          // the cheapest that doesn't lose you behind something on the way there
          for (const [q, k] of ways.sort((x, y) => x[0] - y[0]).slice(0, 5)) { if (q >= low) break; const lost = [0.25, 0.5, 0.75].filter((f) => { const G = focus[Math.max(0, i - Math.round(every * (1 - f)))]!; return !sees(walls, G, was[k]!.o.clone().lerp(o, f).add(G)); }).length, sum = q + lost * LOST; if (sum < low) { low = sum; back = k; cut = false; } } return { o, sum: c + low, back, cut, age: cut ? 1 : was[back]!.age + 1 };
        }));
      }
      let k = steps.at(-1)!.reduce((x, q, y, l) => (q.sum < l[x]!.sum ? y : x), 0); const path = new Array<THREE.Vector3>(count), breaks = [0]; for (let s = count - 1; s >= 0; s--) { const q = steps[s]![k]!; path[s] = q.o; if (s && q.cut) breaks.push(s); k = q.back; } breaks.sort((x, y) => x - y); breaks.push(count);
      for (let c = 0; c + 1 < breaks.length; c++) {
        yield; const s0 = breaks[c]!, s1 = breaks[c + 1]!, i0 = s0 * every, i1 = c + 2 === breaks.length ? here.length : s1 * every, off: THREE.Vector3[] = []; if (c) this.cuts.push({ t: from + (a + i0) * TINY, why: "follow" });
        // round you rather than straight across, or a camera swinging past would go through you
        for (let i = i0; i < i1; i++) { const x = Math.min(s1 - s0 - 1, i / every - s0), p = path[s0 + Math.floor(x)]!, q = path[Math.min(s1 - 1, s0 + Math.floor(x) + 1)]!, f = x - Math.floor(x), o = p.clone().lerp(q, f); off.push(o.setLength(lerp(p.length(), q.length(), f) || 0.01)); }
        // eased as widely as the walls allow. Wherever that would cut a corner, it eases over a shorter stretch, and what still doesn't fit is pulled in
        const ease = (wide: number) => { const o = rounds(off, wide), far = round(off.map((q) => q.length()), wide); return o.map((q, i) => q.setLength(far[i]!)); }, fit = (o: THREE.Vector3, i: number) => { const L = o.length(); return Math.min(1, room(walls, focus[i0 + i]!, o.clone().divideScalar(L), L) / L); };
        let eased = ease(18), fits: number[] = []; for (const [i, o] of eased.entries()) { if (i % 300 === 0) yield; fits.push(fit(o, i)); } for (const wide of [9, 4, 1]) { if (fits.every((q) => q > 0.93)) break; const tight = ease(wide), bend = round(least(fits, 8).map((q) => +(q <= 0.93)), 8); eased = eased.map((o, i) => (bend[i] ? o.lerp(tight[i]!, bend[i]!) : o)); fits = eased.map((o, i) => (bend[i] ? fit(o, i) : fits[i]!)); yield; }
        // somebody running behind a post is out of sight for an instant, and that's fine, so long as the camera isn't in the post
        const spot = (i: number) => focus[i0 + i]!.clone().add(eased[i]!); for (let i = 0; i < fits.length; i++) { if (fits[i]! > 0.93) continue; let e = i; while (e < fits.length && fits[e]! <= 0.93) e++; if (i && e < fits.length && e - i <= BLINK) { let clear = true; for (let q = i; q <= e && clear; q++) { const p = spot(q - 1), d = spot(q).sub(p), L = d.length(); clear = !(L > 1e-4 && walls.cast(p, d.divideScalar(L), L + 0.05)) && SIDES.every((k) => !walls.cast(spot(q), k, SKIN * 0.6)); } if (clear) { fits.fill(1, i, e); i = e; continue; } }
          // the wall is in the way, so it waits on this side of it and is then on the other
          if (i && e < fits.length && e - i <= WAIT && eased.slice(i, e).some((o, q) => o.length() * fits[i + q]! < CLOSE + 0.2)) { const A = spot(i - 1), B = spot(e), here = (P: THREE.Vector3, q: number) => +(P.distanceTo(focus[i0 + q]!) > CLOSE && sees(walls, P, focus[i0 + q]!)); let seen = 0, best = -1, at = i; for (let q = i; q < e; q++) seen += here(B, q); for (let q = i; q <= e; q++) { if (seen > best) { best = seen; at = q; } if (q < e) seen += here(A, q) - here(B, q); } if (e - i - best <= 6 && this.uncut(from + (a + i0 + at) * TINY)) { for (let q = i; q < e; q++) { eased[q] = (q < at ? A : B).clone().sub(focus[i0 + q]!); fits[q] = 1; } if (A.distanceTo(B) > 1.2) this.cuts.push({ t: from + (a + i0 + at) * TINY, why: "wall" }); } } i = e; }
        const keep = round(least(fits, 6), 6);
        for (let i = i0; i < i1; i++) { const F = focus[i]!, q = i - i0, E = F.clone().addScaledVector(eased[q]!, Math.max(0.08, keep[q]!)), near = 1 - smooth(0.45, 1, Math.hypot(E.x - F.x, E.z - F.z)); /* pushed all the way in, it goes over your head rather than into it */ if (near > 0 && E.y < F.y + 1) E.y += room(walls, E, UP, F.y + 1 - E.y) * near; this.focus[a + i] = F; this.eye[a + i] = E; }
        parts.push([a + i0, a + i1]);
      }
    }
    this.cuts.sort((x, y) => x.t - y.t); return parts;
  }
  /** Which way it looks between two frames, and through what lens: a little ahead of you, and then at whoever is about to go down. */
  private *gaze(i0: number, i1: number) {
    const { from, at } = this, time = (i: number) => from + i * TINY, near = this.kills.filter((k) => k.on < time(i1) + 1 && k.off > time(i0) - 1), ways: THREE.Vector3[] = [], lens: number[] = [];
    for (let i = i0; i < i1; i++) {
      if ((i - i0) % 600 === 0) yield; const m = at[i]!, E = this.eye[i]!, t = time(i), F = this.focus[i]!, d = F.clone().add(v(m.vx, 0, m.vz).multiplyScalar(0.09)).sub(E); let dir = d.lengthSq() > 1e-6 ? d.normalize() : v(0, 0, 1), fov = 60 + 10 * smooth(7, 15, Math.hypot(m.vx, m.vz));
      for (const k of near) { const w = smooth(k.on, k.fired - 0.12, t) * (1 - smooth(k.hold, k.hold + 0.6, t)); if (w <= 0) continue; const to = this.mid(k, t).sub(E), far = to.length(); dir = veer(dir, to.divideScalar(far || 1), w); fov = lerp(fov, clamp(radToDeg(2 * Math.atan(1.75 / (2 * TALL * far))), TIGHT, NEAR), w); }
      // through a long lens your shoulder would be out of the picture, so it aims between the two of you as far as keeps them both in it
      const b = this.busy(t); if (b && m.flags & FLAG.alive && t < b.k.t + 0.3) { const you = F.clone().setY(F.y + 0.45).sub(E), yaw = turn(Math.atan2(you.x, you.z) - Math.atan2(dir.x, dir.z)), dip = Math.atan2(you.y, Math.hypot(you.x, you.z)) - Math.asin(dir.y), w = b.w * (1 - smooth(0.55, 0.85, Math.abs(yaw))) * (1 - smooth(b.k.t, b.k.t + 0.3, t)), /* and opens up for you, but they mustn't become a speck unless it's about to go to them */ most = this.rides.some((r) => r.k === b.k) ? 36 : clamp(radToDeg(1.75 / (0.17 * b.k.far)), fov, 36); fov = lerp(fov, Math.max(fov, Math.min(most, radToDeg(Math.max((Math.abs(yaw) + 0.06) / 1.33, (Math.abs(dip) + 0.02) / 0.77)))), w); const half = degToRad(fov / 2), by = (a: number, edge: number, h: number) => Math.sign(a) * clamp(Math.abs(a) + edge - h * 0.95, 0, h * 0.6) * w; dir = way(Math.atan2(dir.x, dir.z) + by(yaw, 0.06, half * 1.72), Math.asin(dir.y) + by(dip, 0.02, half)); }
      ways.push(dir); lens.push(fov);
    }
    // a quick swing is eased over a longer stretch, and the lens opens up to keep whoever is falling in the picture meanwhile
    const yaws = ways.map((d) => Math.atan2(d.x, d.z)), tilts = ways.map((d) => Math.asin(clamp(d.y, -1, 1))); for (let i = 1; i < yaws.length; i++) yaws[i] = yaws[i - 1]! + turn(yaws[i]! - yaws[i - 1]!);
    const eased = (a: number[]) => { const calm = round(a, 8), slow = round(a, 26); return calm.map((q, i) => lerp(q, slow[i]!, hot[i]!)); }, calm = round(yaws, 8), hot = round(least(calm.map((q, i) => -Math.abs(q - (calm[i - 1] ?? q)) * 60), 14).map((q) => smooth(1.4, 3.6, -q)), 14), yaw = eased(yaws), tilt = eased(tilts), dirs = yaw.map((q, i) => way(q, tilt[i]!));
    yield; const need = dirs.map((d, q) => { const t = time(i0 + q), E = this.eye[i0 + q]!; let most = 0; for (const k of near) { if (t < k.fired - 0.2 || t > k.t + 0.65) continue; const side = v().crossVectors(d, UP).normalize(), up = v().crossVectors(side, d); for (const p of this.them(k, t)) { const r = p.sub(E), z = r.dot(d); if (z > 0.5) most = Math.max(most, Math.min(1.2, 1.18 * Math.max(Math.abs(r.dot(up)) / z, Math.abs(r.dot(side)) / z / 1.7))); } } return most ? radToDeg(2 * Math.atan(most)) : 0; }), wide = round(least(need.map((q) => -q), 10).map((q) => -q), 10), fov = round(lens, 14);
    yield; dirs.forEach((d, q) => { const i = i0 + q; this.gazes[i] = d; this.zoom[i] = Math.min(74, Math.max(fov[q]!, wide[q]!)); });
  }
  /** Which side of you is behind, going by where you're headed, or by where you look when you're standing about. */
  private heading(at: Me[]) { const sx = at.map((m) => { const s = Math.hypot(m.vx, m.vz), k = smooth(1, 3, s); return [-(m.vx / (s || 1)) * k + Math.sin(m.turn) * (1 - k), -(m.vz / (s || 1)) * k + Math.cos(m.turn) * (1 - k)] as const; }), x = round(sx.map((p) => p[0]), 24), z = round(sx.map((p) => p[1]), 24); return x.map((q, i) => Math.atan2(q, z[i]!)); }

  // ---- going to them --------------------------------------------------------
  /** Seconds on screen from one moment to another. */
  lasts(a: number, b: number) { let n = 0; for (let t = a; t < b && n < 2400; t += this.pace(t) / 240) n++; return n / 240; }
  /** Whether the picture can jump at a moment and leave no scrap of a shot on either side. Whatever jumps there are after `since` won't be seen. */
  private uncut(t: number, since = t) { return [this.from, this.to, ...this.cuts.map((c) => c.t)].every((c) => Math.abs(c - t) < 1e-6 || (c > since - 1e-6 && c < t) || Math.abs(c - t) >= TAKE); }
  /** The best kills get a camera that goes to them, and so does any that can't be seen from where you are. */
  private *pickRides() {
    for (const k of [...this.kills.filter((q) => q.big), ...this.kills.filter((q) => !q.big && this.plain(q) < 0.7)]) { if (this.rides.some((r) => Math.abs(r.k.t - k.t) < 2)) continue; yield* this.ride(k); }
    this.rides.sort((a, b) => a.from - b.from);
    // the last of several quick ones is slowed even when it's seen from beside you
    this.kills.forEach((k, i) => { const was = this.kills[i - 1]; if ((k.big || (was && k.t - was.t < 2.6 && !(this.kills[i + 1] && this.kills[i + 1]!.t - k.t < 2.6))) && !this.rides.some((r) => r.k === k)) this.slow.push({ from: k.t + 0.1, to: k.t + 0.36, rate: 0.42 }); });
  }
  private *ride(k: Kill) {
    if (k.far < 4.5) return; // you're both in the picture already
    const flight = k.t - k.fired, flies = flight > 0.011 && k.far > 8, long = flies ? Math.max(flight, clamp(0.35 + k.far / 70, 0.55, 1.15)) : 0, next = this.kills[this.kills.indexOf(k) + 1], shot = k.at.clone().sub(k.from).normalize();
    const slow = [...(flies ? [{ from: k.fired - 0.003, to: k.t, rate: Math.min(1, flight / long), snap: true }] : []), /* the hit itself is quick, or its flash hides them */ { from: k.t + 0.1, to: k.t + 0.36, rate: 0.36 }], sets = k.fired, there = flies ? k.t - flight * 0.12 : k.t + 0.25;
    const last = Math.min(this.to, k.t + 2.4), stays = this.to - k.t < 2.1 && !next, spots: { p: THREE.Vector3; cost: number }[] = [], C = this.mid(k, k.t), az0 = Math.atan2(-shot.x, -shot.z);
    for (const az of [0.3, -0.3, 0.55, -0.55, 0.9, -0.9, 1.4, -1.4, 2, -2, 2.7, -2.7]) for (const far of [3.4, 4.3, 2.7, 5.4]) for (const high of [0.15, 0.6, 1.3, -0.35]) spots.push({ p: C.clone().add(way(az0 + az, 0).multiplyScalar(far)).add(v(0, high, 0)), cost: Math.abs(az) * 1.1 + Math.abs(far - 3.5) * 0.35 + Math.abs(high - 0.35) * 0.5 });
    spots.sort((a, b) => a.cost - b.cost); const near = [...(this.story.bodies ?? [])].flatMap(([rig, rows]) => (rig === k.rig ? [] : rows.filter((b) => b.t > k.fired - 0.2 && b.t < k.t + (stays ? 2.2 : 1.7) && b.state && Math.hypot(b.x - C.x, b.z - C.z) < 7))), crowded = (p: THREE.Vector3, q: THREE.Vector3, by: number) => near.some((b) => clearance(p, q, b, 1.8) < by), hidden = (p: THREE.Vector3, t: number) => { const c = this.them(k, t)[1]!; return near.some((b) => Math.abs(b.t - t) < 0.06 && clearance(p, c, b, 1.8) < 0.3); };
    const start = this.base(sets), jumps = (a: number, b: number) => this.cuts.some((c) => c.t > a - 1e-6 && c.t < b + 1e-6); let cut: THREE.Vector3 | null = null, best: { p: THREE.Vector3; hug: Hug } | null = null, tried = 0, seen = 0, short = Infinity;
    const falls = [-0.2, 0, 0.15, 0.3, 0.45, 0.6, 0.8, 1, ...(stays ? [1.3] : [])].map((d) => k.t + d).filter((t) => t <= this.to); let found = Infinity;
    for (const { p, cost } of spots) {
      if (cost >= found) break;
      if (++tried % 6 === 0) yield; if (seen > 24) break; const m0 = this.me(k.t), m1 = this.me(k.t + FALLEN); if (m0.flags & FLAG.alive && (clearance(p, p, m0, m0.tall) < 0.9 || clearance(p, p, m1, m1.tall) < 0.7)) continue;
      if (!free(this.walls, p) || crowded(p, p, 0.7) || falls.slice(1, 4).some((t) => this.view(p, k, t) < 0.6)) continue; const lost = falls.reduce((n, t) => n + (hidden(p, t) ? 1 : 1 - this.view(p, k, t)), 0), total = cost + lost * 1.2 + this.clutter(p, C) + (crowded(p, C.clone().lerp(p, 0.25), 0.35) ? 3 : 0) + (crowded(p, p, 1.7) ? 3 : 0); if (lost > falls.length * 0.45) continue; seen++; if (total < short) { short = total; cut = p; }
      // going there shouldn't mean going round them
      const round = v().subVectors(start.pos, C).setY(0).angleTo(v().subVectors(p, C).setY(0)), trip = total + 0.7 * round; if (trip >= found || round > 1.5 || jumps(sets, there)) continue; const hug = this.lane(start.pos, p, k, sets); if (hug !== undefined) { best = { p, hug }; found = trip; }
    }
    // one that's in plain sight anyway isn't worth a cut
    if (!best && (!cut || (k.far < 30 && this.plain(k) > 0.75))) return; const was = this.slow;
    this.slow = [...was, ...slow]; const lead = !flies ? (k.from.distanceTo(k.at) > 4 && k.fired === k.t && !k.ridden ? k.t - 0.4 : k.t) : k.fired + flight * 0.42, may = this.uncut(lead) || (lead - this.from >= TAKE && this.cuts.every((c) => c.t < lead ? lead - c.t >= TAKE : true));
    // flying to a bad view is worse than cutting to a good one
    if (best && cut && may && found > short + 3.5) best = null; const p = best?.p ?? cut!, from = best ? sets : lead, drift = v().subVectors(p, C).setY(0).normalize().multiplyScalar(0.22).setY(0.1);
    const out = (): Pick<Ride, "to" | "back"> | null => {
      if (stays) return { to: this.to + 1, back: Infinity }; const back = k.t + FALLEN + 0.05, home = back + clamp(k.far / 32, 0.5, 0.9);
      if (k.far < 34 && home < this.to - 0.15 && (!next || home < next.fired - 0.2) && !jumps(back, home) && this.returns(p, k, back, home, best?.hug ?? null)) return { to: home, back };
      const ends = [k.t + FALLEN + 0.2, k.t + 1.25, k.t + 1.7, last, ...this.cuts.map((c) => c.t).filter((c) => c > k.t + FALLEN && c < last + 1)], murky = (t: number) => +this.fog(this.base(t).pos, middle(this.me(t)), t); for (const t of ends.sort((a, b) => murky(a) - murky(b))) if (t < this.to && (!next || t < next.fired - 0.45) && this.uncut(t, from) && (best || this.lasts(from, t) >= TAKE)) return { to: t, back: Infinity }; return null;
    }, end = !best && !may ? null : out(); if (!end) { this.slow = was; return; }
    k.hold = end.back < Infinity ? end.to - 0.1 : Math.min(k.off, end.to - 0.75); this.rides.push({ k, from, ...end, way: best && { hug: best.hug, go: sets, there }, pos: p, drift }); if (!best) this.cuts.push({ t: from, why: "ride" }); if (end.back === Infinity && end.to < this.to) this.cuts.push({ t: end.to, why: "back" });
  }
  /** A clear way from beside you to beside them: straight there, or closer to the line the round took, which had to be open. Nothing if there isn't one. */
  private lane(a: THREE.Vector3, b: THREE.Vector3, k: Kill, t: number): Hug | undefined {
    const side = v().crossVectors(v().subVectors(k.at, k.from), UP).normalize(); for (const hug of [null, ...[[0, 0.2], [0.3, 0.1], [-0.3, 0.1], [0, 0]].map(([x, y]) => side.clone().multiplyScalar(x!).setY(y!))]) if (this.passes((u) => along(k, a, b, hug, u), k, this.me(t))) return hug; return undefined;
  }
  /** Whether the camera fits all the way, and keeps clear of you both. Flying right past whoever it's looking at would whip it round. */
  private passes(at: (u: number) => THREE.Vector3, k: Kill, m: Me) { const N = 12, them = this.mid(k, k.t); let was = at(0); for (let i = 1; i <= N; i++) { const p = at(i / N), d = p.clone().sub(was), L = d.length(); if (L > 1e-3 && (room(this.walls, was, d.divideScalar(L), L, 0.16) < L - 0.02 || (m.flags & FLAG.alive && clearance(was, p, m, m.tall) < 0.5) || clearance(was, p, { x: them.x, y: them.y - 1, z: them.z }, 2) < 1.6)) return false; was = p; } return true; }
  private returns(p: THREE.Vector3, k: Kill, a: number, b: number, hug: Hug) { const at = (u: number) => along(k, this.base(lerp(a, b, u)).pos, p, hug, 1 - u); return this.passes(at, k, this.me((a + b) / 2)) && this.passes(at, k, this.me(b)); }

  /** For kills close together that can't all be seen from beside you, somewhere to stand that sees you and all of them. */
  private *pickStill() {
    const groups: Kill[][] = []; for (const k of this.kills) { const g = groups.at(-1); if (g && k.t - g.at(-1)!.t < 2.6) g.push(k); else groups.push([k]); }
    const shown = (k: Kill) => this.rides.some((r) => r.k === k) || [k.fired - 0.05, k.t, k.t + 0.5].every((t) => t > this.to || this.view(this.base(t).pos, k, t) > 0.35);
    for (const g of groups) {
      if (g.length < 2 || g.filter((k) => !shown(k)).length * 2 < g.length || g.some((k) => this.rides.some((r) => r.k === k))) continue; yield; const from = Math.max(this.from, g[0]!.fired - 0.9), to = Math.min(this.to, g.at(-1)!.t + 1.3); if (to - from > 7) continue; const yous: THREE.Vector3[] = []; for (let t = from; t <= to; t += 0.2) { const m = this.me(t); if (!(m.flags & FLAG.alive)) break; yous.push(middle(m)); }
      if (yous.length < (to - from) / 0.2 - 1 || yous.some((p, i) => i && p.distanceTo(yous[i - 1]!) > 4)) continue; const spare = (t: number) => t <= this.from + 0.05 || t >= this.to - 0.05 || (this.uncut(t) && !this.cuts.some((c) => c.t > from && c.t < to)); if (!spare(from) || !spare(to)) continue;
      const them = g.map((k) => this.mid(k, k.t)), all = [...yous, ...them], mid = (l: THREE.Vector3[]) => l.reduce((s, p) => s.add(p), v()).divideScalar(l.length), you = mid(yous), foe = mid(them), look = you.clone().lerp(foe, 0.6), fov = 52, half = degToRad(fov / 2), f = v(), side = v(), up = v(); let best = -1, pos: THREE.Vector3 | null = null;
      for (const round of [foe, look, you]) for (const far of [3.2, 5, 7.5, 11]) for (let i = 0; i < 16; i++) { if (i % 8 === 0) yield; for (const high of [0.5, 1.6, 3.4]) {
        const p = round.clone().addScaledVector(way((i / 16) * Math.PI * 2, 0), far).add(v(0, high, 0)); f.subVectors(look, p).normalize(); side.crossVectors(f, UP).normalize(); up.crossVectors(side, f); let worst = Infinity;
        for (const q of all) { const r = v().subVectors(q, p), z = r.dot(f); if (z < 1.8 || Math.abs(r.dot(side)) > z * Math.tan(half) * 1.6 || Math.abs(r.dot(up)) > z * Math.tan(half) * 0.8) { worst = 0; break; } worst = Math.min(worst, 1 / r.length()); }
        // nobody should be a speck, and they're the ones to watch
        if (worst < 1 / 16) continue; const score = worst + 0.6 / p.distanceTo(foe); if (score <= best || !free(this.walls, p, SKIN + 0.1) || !yous.every((q) => sees(this.walls, p, q)) || !g.every((k) => this.view(p, k, k.t) > 0.5 && this.view(p, k, Math.min(this.to, k.t + 0.5)) > 0.3)) continue; best = score; pos = p;
      } }
      if (!pos) continue; this.stills.push({ from, to, pos, look, fov }); if (from > this.from + 0.05) this.cuts.push({ t: from, why: "wide" }); if (to < this.to - 0.05) this.cuts.push({ t: to, why: "back" });
    }
  }

  // ---- the picture ----------------------------------------------------------
  /** From beside you, whatever else is going on. */
  private base(t: number) { const x = clamp((t - this.from) / TINY, 0, this.n - 1), i = Math.floor(x), j = Math.min(this.n - 1, i + 1), cut = this.eye[i]!.distanceTo(this.eye[j]!) > 1.2, f = cut ? 0 : x - i; return { pos: this.eye[i]!.clone().lerp(this.eye[j]!, f), dir: veer(this.gazes[i] ?? UP, this.gazes[j] ?? UP, f), fov: lerp(this.zoom[i] ?? 60, this.zoom[j] ?? 60, f) }; }
  /** Seconds in, as they pass on the screen. */
  private clock(t: number) { let lo = 0, hi = this.reel.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (this.reel[m]! < t) lo = m + 1; else hi = m; } const a = this.reel[lo - 1]; return (a === undefined ? 0 : lo - 1 + (t - a) / (this.reel[lo]! - a || 1)) / 60; }
  /** The picture at a moment. */
  shot(t: number): Shot {
    const r = this.rides.find((q) => t >= q.from && t < q.to); if (r) {
      const { k, way: w } = r, part = (a: number, b: number) => clamp((this.clock(t) - this.clock(a)) / Math.max(0.01, this.clock(b) - this.clock(a)), 0, 1), glide = (x: number) => x * x * x * (x * (6 * x - 15) + 10), gone = t >= r.back ? 1 - part(r.back, r.to) : w ? part(w.go, w.there) : 1, u = glide(gone), C = this.mid(k, t), spot = r.pos.clone().addScaledVector(r.drift, Math.min(2, this.clock(t) - this.clock(k.t)));
      const q = part(k.fired, k.t), bullet = k.ridden && t < k.t && k.t - k.fired > 0.011 ? k.from.clone().lerp(k.at, Math.max(q, 1.2 / k.far)) : null; if (u >= 1) return { pos: spot, look: C, fov: NEAR, bullet };
      const b = this.base(t), pos = along(k, b.pos, spot, w?.hug ?? null, u), dir = veer(b.dir, C.clone().sub(pos).normalize(), smooth(0, 0.9, gone)); return { pos, look: pos.clone().addScaledVector(dir, 5), fov: lerp(b.fov, NEAR, u), bullet };
    }
    const s = this.stills.find((q) => t >= q.from && t < q.to); if (s) return { pos: s.pos.clone(), look: s.look.clone(), fov: s.fov, bullet: null }; const b = this.base(t); return { pos: b.pos, look: b.dir.multiplyScalar(5).add(b.pos), fov: b.fov, bullet: null };
  }
  /** How fast time runs at a moment. */
  pace(t: number) { let out = 1; for (const s of this.slow) if (t >= s.from && t < s.to) out = Math.min(out, s.rate); else if (!s.snap && t >= s.to && t < s.to + 0.25) out = Math.min(out, s.rate + (1 - s.rate) * ((t - s.to) / 0.25)); return out; }
  /** There's something here only an outside camera can show. */
  get grand() { return this.stills.length > 0 || this.rides.some((r) => r.k.ridden && r.k.far > RIDE); }
}
/** From one place to another along the way a round went, keeping `hug` off it in between. */
function along(k: Kill, a: THREE.Vector3, b: THREE.Vector3, hug: Hug, u: number) {
  if (!hug) return a.clone().lerp(b, u); const dir = k.at.clone().sub(k.from).normalize(), A = a.clone().sub(k.from), B = b.clone().sub(k.from), sa = A.dot(dir), sb = B.dot(dir), on = smooth(0.12, 0.42, u), off = smooth(0.5, 1, u);
  return k.from.clone().addScaledVector(dir, lerp(sa, sb, u)).addScaledVector(A.addScaledVector(dir, -sa), 1 - on).addScaledVector(hug, on * (1 - off)).addScaledVector(B.addScaledVector(dir, -sb), off);
}

/** The frames of a clip, as moments of the match: evenly spaced, except where time runs slow. A round is often there within one frame, so each step is taken in small ones, or it could step right over a shot that's meant to be slow. */
export function frames(from: number, to: number, pace: (t: number) => number, rate = 60) { const out: number[] = []; for (let t = from; t < to - 1e-6 && out.length < 36000; ) { out.push(t); for (let i = 0; i < 8; i++) t += pace(t) / rate / 8; } return out; }
