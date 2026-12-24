import * as THREE from "three";
import { FLAG, MOVES, between, type Event, type Me, type Story } from "./tape";

/** What the director needs of a map. */
export interface Walls { cast(o: THREE.Vector3, d: THREE.Vector3, far: number): { distance: number } | null }
/** One picture: where the camera is and what it's turned to. `bullet` is where the round is, while the camera rides behind it. */
export interface Shot { pos: THREE.Vector3; look: THREE.Vector3; fov: number; bullet: THREE.Vector3 | null }
interface Kill { t: number; /** where they were hit */ at: THREE.Vector3; rig: number; /** when the round left, and from where */ fired: number; from: THREE.Vector3; ridden: boolean }

const /** seconds between places the follow camera could be */ STEP = 0.2, TINY = 1 / 60, /** ways round you, and heights */ ROUND = 16, HIGH = [0.1, 0.36, 0.72], /** how far back it likes to be, how close it may be pushed, and what it keeps off walls */ BACK = 4, CLOSE = 1.3, SKIN = 0.28, /** frames you may be hidden for */ BLINK = 14, /** and that it can stand and wait for */ WAIT = 45, /** metres back along your path, or ahead on it */ TRAIL = [2.2, 3, 3.8, -2.6, -3.6];
/** What a cut costs beside moving, so there are few, and only where the camera would otherwise be stuck. */
const CUT = 16, /** and losing sight of you between two places */ LOST = 3;
/** Metres a shot has to go before the camera goes with it, and the seconds that takes on screen. */
export const RIDE = 45; const RIDING = 1.25;
const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = v(0, 1, 0), smooth = (a: number, b: number, x: number) => THREE.MathUtils.smoothstep(x, a, b), turn = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const SIDES = [v(1, 0, 0), v(-1, 0, 0), v(0, 1, 0), v(0, -1, 0), v(0, 0, 1), v(0, 0, -1)];
const way = (az: number, el: number) => v(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));

/** How far a camera can go from `o` along `d` before it, or a corner of its picture, meets a wall. */
function room(w: Walls, o: THREE.Vector3, d: THREE.Vector3, far: number) {
  const side = v().crossVectors(d, UP); if (side.lengthSq() < 1e-4) side.set(1, 0, 0); side.normalize(); const up = v().crossVectors(side, d); let out = far;
  for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]] as const) { const from = o.clone().addScaledVector(side, a * SKIN * 0.7).addScaledVector(up, b * SKIN * 0.7), off = a || b ? w.cast(o, from.clone().sub(o).normalize(), SKIN * 0.7 + 0.02) : null; if (off) continue; const h = w.cast(from, d, out + SKIN); if (h) out = Math.min(out, h.distance - SKIN); }
  return Math.max(0, out);
}
const sees = (w: Walls, a: THREE.Vector3, b: THREE.Vector3) => { const d = v().subVectors(b, a), L = d.length(); if (L < 0.05) return true; const h = w.cast(a, d.divideScalar(L), L); return !h || h.distance > L - 0.25; };
/** Rounds off a list of numbers over `wide` steps either way, never reaching past the ends. */
function round(a: number[], wide: number) { return a.map((_, i) => { let s = 0, n = 0; for (let k = -wide; k <= wide; k++) { const q = a[Math.min(a.length - 1, Math.max(0, i + k))]!, w = 1 - Math.abs(k) / (wide + 1); s += q * w; n += w; } return s / n; }); }

/** The smallest of a list within `wide` steps of each place in it. */
const least = (a: number[], wide: number) => a.map((_, i) => { let m = Infinity; for (let q = Math.max(0, i - wide); q <= Math.min(a.length - 1, i + wide); q++) m = Math.min(m, a[q]!); return m; });

/** The middle of you, a bit above the hips so the head and the feet both fit. */
const middle = (m: Me) => v(m.x, m.y + (m.flags & FLAG.alive ? Math.max(0.75, m.tall * 0.66) : 0.6), m.z);

/** Works out the whole film of a clip before the first frame of it is shown. Knowing what's coming is what lets the camera be in the right place, stay out of the walls and seldom cut. */
export class Film {
  readonly kills: Kill[]; /** where the picture jumps, and why it did */ readonly cuts: { t: number; why: "follow" | "jump" | "wall" | "wide" | "ride" | "back" }[] = [];
  private from: number; private to: number; private n: number; private focus: THREE.Vector3[] = []; private eye: THREE.Vector3[] = []; private aim: THREE.Vector3[] = []; private zoom: number[] = [];
  private stills: { from: number; to: number; pos: THREE.Vector3; look: THREE.Vector3; fov: number }[] = []; private rides: { k: Kill; from: number; to: number; dir: THREE.Vector3; long: number; side: THREE.Vector3; stop: number }[] = []; /** where time runs slow, and how slow */ readonly slow: { from: number; to: number; rate: number }[] = [];

  /** The same, a little at a time, so that planning a long one doesn't freeze the page. */
  static async plan(story: Pick<Story, "me" | "events">, from: number, to: number, walls: Walls) { const f = new Film(story, from, to, walls, true); let t = performance.now(); for (const _ of f.follow()) if (performance.now() - t > 10) { await new Promise((r) => setTimeout(r)); t = performance.now(); } return f; }
  constructor(private story: Pick<Story, "me" | "events">, from: number, to: number, private walls: Walls, later = false) {
    this.from = from; this.to = to; this.n = Math.max(2, Math.ceil((to - from) / TINY) + 1); this.kills = this.find(story.events); this.pickRide(); this.pickStill(); if (!later) for (const _ of this.follow());
    const from0 = this.kills.filter((k) => k.t < to), end = from0.at(-1); if (!this.rides.length && from0.length > 1 && end && end.t - from0.at(-2)!.t < 6) this.slow.push({ from: end.t - 0.12, to: end.t + 0.45, rate: 0.4 });
  }
  private find(events: Event[]): Kill[] {
    const out: Kill[] = [], shots = events.filter((e) => e.op === "shot"); for (const e of events) {
      if (e.op !== "kill" || e.t < this.from || e.t > this.to) continue; const at = e.args[4] as THREE.Vector3, from = e.args[5] as THREE.Vector3;
      // the round that did it is the last one that could have got there
      const s = shots.filter((q) => q.t <= e.t && e.t - q.t < 2).at(-1), o = (s?.args[0] as THREE.Vector3 | undefined) ?? from; out.push({ t: e.t, at, rig: e.args[3] as number, fired: s ? s.t : e.t, from: o.clone(), ridden: !!s && !!s.args[4] });
    } return out;
  }
  private me(t: number) { return between(this.story.me, t); }

  /** The best long shots get a camera that goes along with the bullet, so long as they're well apart. */
  private pickRide() {
    const good = this.kills.filter((k) => { const long = k.from.distanceTo(k.at); return k.ridden && long > RIDE && k.t - k.fired < 1.6 && sees(this.walls, k.from, k.at) && k.fired > this.from + 0.4; });
    for (const k of good.sort((a, b) => b.from.distanceTo(b.at) - a.from.distanceTo(a.at))) if (this.rides.length < 3 && this.rides.every((r) => Math.abs(r.k.t - k.t) > 4.5)) this.ride(k); this.rides.sort((a, b) => a.from - b.from);
  }
  private ride(k: Kill) {
    const dir = k.at.clone().sub(k.from), long = dir.length(), side = v().crossVectors(dir.normalize(), UP).normalize(); let best: { side: THREE.Vector3; stop: number } | null = null;
    // beside the line and a bit above it, on whichever side has the room
    for (const s of [0.32, -0.32, 0]) { const off = side.clone().multiplyScalar(s).addScaledVector(UP, 0.24), a = k.from.clone().addScaledVector(dir, 1.6).add(off), free = room(this.walls, a, dir, long); if (free > long - 9 && (!best || free > best.stop + 1.5)) best = { side: off, stop: Math.min(free, long - 5.2) + 1.6 }; }
    if (!best) return; const flight = Math.max(0.02, k.t - k.fired), after = Math.min(this.to, k.t + 1.5); this.rides.push({ k, from: k.fired, to: after, dir, long, ...best });
    this.slow.push({ from: k.fired, to: k.t, rate: Math.min(1, flight / RIDING) }, { from: k.t, to: k.t + 0.4, rate: 0.35 }); this.cuts.push({ t: k.fired, why: "ride" }); if (after < this.to - 0.1) this.cuts.push({ t: after, why: "back" });
  }
  /** For kills close together, somewhere to stand that sees you and all of them. */
  private pickStill() {
    if (this.rides.length) return; const groups: Kill[][] = []; for (const k of this.kills) { const g = groups.at(-1); if (g && k.t - g.at(-1)!.t < 2.6) g.push(k); else groups.push([k]); }
    const g = groups.filter((q) => q.length > 1).sort((a, b) => b.length - a.length)[0]; if (!g) return; while (g.at(-1)!.t - g[0]!.t > 5) g.shift(); if (g.length < 2) return;
    const from = Math.max(this.from, g[0]!.t - 0.9), to = Math.min(this.to, g.at(-1)!.t + 1.3), yous: THREE.Vector3[] = []; for (let t = from; t <= to; t += 0.2) { const m = this.me(t); if (!(m.flags & FLAG.alive)) return; yous.push(middle(m)); }
    if (yous.some((p, i) => i && p.distanceTo(yous[i - 1]!) > 4)) return; const them = g.map((k) => k.at), all = [...yous, ...them], mid = (l: THREE.Vector3[]) => l.reduce((s, p) => s.add(p), v()).divideScalar(l.length), you = mid(yous), foe = mid(them), look = you.clone().lerp(foe, 0.5), fov = 58, half = THREE.MathUtils.degToRad(fov / 2);
    /* something big right in front of the lens spoils it, even if you can all be seen */ const blocked = (p: THREE.Vector3, f: THREE.Vector3, side: THREE.Vector3, up: THREE.Vector3) => [[-0.6, -0.3], [0, -0.35], [0.6, -0.3], [-0.6, 0.15], [0.6, 0.15]].reduce((n, [x, y]) => n + (this.walls.cast(p, f.clone().addScaledVector(side, x!).addScaledVector(up, y!).normalize(), 2) ? 0.06 : 0), 0);
    let best = -1, pos: THREE.Vector3 | null = null; const f = v(), side = v(), up = v();
    for (const round of [you, foe, look]) for (const far of [3.2, 5, 7.5, 11]) for (let i = 0; i < 16; i++) for (const high of [0.5, 1.6, 3.4]) {
      const d = way((i / 16) * Math.PI * 2, 0), p = round.clone().addScaledVector(d, far).add(v(0, high, 0)); f.subVectors(look, p).normalize(); side.crossVectors(f, UP).normalize(); up.crossVectors(side, f); let worst = Infinity;
      for (const q of all) { const r = v().subVectors(q, p), z = r.dot(f); if (z < 1.8 || Math.abs(r.dot(side)) > z * Math.tan(half) * 1.45 || Math.abs(r.dot(up)) > z * Math.tan(half) * 0.8) { worst = 0; break; } worst = Math.min(worst, 1 / r.length()); }
      // nobody should be a speck, and you're the one it's about
      if (worst < 1 / 24) continue; const score = worst + 0.6 / p.distanceTo(you) - blocked(p, f, side, up); if (score <= best || !all.every((q) => sees(this.walls, p, q))) continue;
      if (SIDES.some((a) => this.walls.cast(p, a, SKIN + 0.1))) continue; best = score; pos = p;
    }
    if (!pos) return; this.stills.push({ from, to, pos, look, fov }); if (from > this.from + 0.05) this.cuts.push({ t: from, why: "wide" }); if (to < this.to - 0.1) this.cuts.push({ t: to, why: "back" });
  }

  /** Places the camera could be at one moment, as steps away from you: 48 around you, pulled in where there's a wall, and a few on the very path you take. You fitted through every door and window on it, so a camera does too. */
  private places(focus: THREE.Vector3[], gone: number[], i: number) {
    const F = focus[i]!, out: THREE.Vector3[] = []; for (let az = 0; az < ROUND; az++) for (const h of HIGH) { const d = way((az / ROUND) * Math.PI * 2, h); out.push(d.multiplyScalar(room(this.walls, F, d, BACK))); }
    for (const far of TRAIL) { const want = gone[i]! - far; let q = i; while (q > 0 && q < gone.length - 1 && (far > 0 ? gone[q]! > want : gone[q]! < want)) q -= Math.sign(far); if (far > 0 ? gone[q]! > want + 0.3 : gone[q]! < want - 0.3) continue; for (const up of [0.05, 0.45]) { const o = focus[q]!.clone().sub(F); o.y += up; const long = o.length(); if (long > CLOSE && long < BACK + 0.5 && room(this.walls, F, o.clone().divideScalar(long), long) >= long - 0.02) out.push(o); } }
    return out;
  }
  /** The camera that follows you. Every fifth of a second there are some places it could be, and this finds the run of them that shows you best with the least turning. */
  private *follow() {
    const { from, n, walls } = this, at = Array.from({ length: n }, (_, i) => this.me(Math.min(this.to, from + i * TINY))), raw = at.map(middle), jumps = [0]; for (let i = 1; i < n; i++) if (raw[i]!.distanceTo(raw[i - 1]!) > 2.5) { jumps.push(i); this.cuts.push({ t: from + i * TINY, why: "jump" }); }
    jumps.push(n);
    for (let j = 0; j + 1 < jumps.length; j++) {
      const a = jumps[j]!, b = jumps[j + 1]!, here = raw.slice(a, b), xs = round(here.map((p) => p.x), 7), ys = round(here.map((p) => p.y), 9), zs = round(here.map((p) => p.z), 7), focus = here.map((p, i) => { const s = v(xs[i], ys[i], zs[i]); return sees(walls, p, s) ? s : p; }), gone = [0]; for (let i = 1; i < focus.length; i++) gone.push(gone[i - 1]! + focus[i]!.distanceTo(focus[i - 1]!));
      const every = Math.round(STEP / TINY), count = Math.max(1, Math.ceil(here.length / every)), head = this.heading(at.slice(a, b)), steps: { o: THREE.Vector3; sum: number; back: number; cut: boolean }[][] = [];
      for (let s = 0; s < count; s++) {
        yield; const i = Math.min(here.length - 1, s * every), m = at[a + i]!, flat = MOVES[m.move] === "slide" || MOVES[m.move] === "wall", foe = this.busy(from + (a + i) * TINY), F = focus[i]!, was = steps[s - 1], cheap = was ? was.reduce((k, q, x) => (q.sum < was[k]!.sum ? x : k), 0) : 0;
        steps.push(this.places(focus, gone, i).map((o) => {
          const long = o.length(), az = Math.atan2(o.x, o.z), el = Math.asin(o.y / (long || 1)), off = Math.abs(turn(az - head[i]!)); let c = 9 * (1 - Math.min(1, long / BACK)) ** 2 + (long < CLOSE ? 30 : 0);
          // behind you and off to one side reads best; from in front you can't see where they're going
          c += off < 0.25 ? 0.35 : off < 1.15 ? 0 : off < 1.9 ? 0.5 : 2.2; c += flat ? 1.6 * Math.max(0, el - 0.15) : 0.9 * Math.abs(el - 0.36);
          if (foe) { const out = Math.abs(turn(az - Math.atan2(F.x - foe.at.x, F.z - foe.at.z))); c += foe.w * (out > 0.95 ? 5 : out < 0.2 ? 0.8 : 0); }
          if (!was) return { o, sum: c, back: 0, cut: false }; let low = was[cheap]!.sum + CUT, back = cheap, cut = true; const ways: [number, number][] = []; for (let k = 0; k < was.length; k++) { const d = was[k]!.o.distanceToSquared(o); if (d < 11 && was[k]!.sum + 0.17 * d < low) ways.push([was[k]!.sum + 0.17 * d, k]); }
          // the cheapest that doesn't lose you behind something on the way there
          for (const [q, k] of ways.sort((x, y) => x[0] - y[0]).slice(0, 5)) { if (q >= low) break; const lost = [0.25, 0.5, 0.75].filter((f) => { const G = focus[Math.max(0, i - Math.round(every * (1 - f)))]!; return !sees(walls, G, was[k]!.o.clone().lerp(o, f).add(G)); }).length, sum = q + lost * LOST; if (sum < low) { low = sum; back = k; cut = false; } } return { o, sum: c + low, back, cut };
        }));
      }
      let k = steps.at(-1)!.reduce((x, q, y, l) => (q.sum < l[x]!.sum ? y : x), 0); const path = new Array<THREE.Vector3>(count), breaks = [0]; for (let s = count - 1; s >= 0; s--) { const q = steps[s]![k]!; path[s] = q.o; if (s && q.cut) breaks.push(s); k = q.back; } breaks.sort((x, y) => x - y); breaks.push(count);
      for (let c = 0; c + 1 < breaks.length; c++) {
        const s0 = breaks[c]!, s1 = breaks[c + 1]!, i0 = s0 * every, i1 = c + 2 === breaks.length ? here.length : s1 * every, off: THREE.Vector3[] = []; if (c) this.cuts.push({ t: from + (a + i0) * TINY, why: "follow" });
        // round you rather than straight across, or a camera swinging past would go through you
        for (let i = i0; i < i1; i++) { const x = Math.min(s1 - s0 - 1, i / every - s0), p = path[s0 + Math.floor(x)]!, q = path[Math.min(s1 - 1, s0 + Math.floor(x) + 1)]!, f = x - Math.floor(x), o = p.clone().lerp(q, f); off.push(o.setLength(THREE.MathUtils.lerp(p.length(), q.length(), f) || 0.01)); }
        // eased as widely as the walls allow. Wherever that would cut a corner, it eases over a shorter stretch, and what still doesn't fit is pulled in
        const ease = (wide: number) => { const x = round(off.map((o) => o.x), wide), y = round(off.map((o) => o.y), wide), z = round(off.map((o) => o.z), wide), far = round(off.map((o) => o.length()), wide); return off.map((_, i) => v(x[i], y[i], z[i]).setLength(far[i]!)); }, fit = (o: THREE.Vector3, i: number) => { const L = o.length(); return Math.min(1, room(walls, focus[i0 + i]!, o.clone().divideScalar(L), L) / L); };
        let eased = ease(18), fits = eased.map(fit); for (const wide of [9, 4, 1]) { if (fits.every((q) => q > 0.93)) break; const tight = ease(wide), bend = round(least(fits, 8).map((q) => +(q <= 0.93)), 8); eased = eased.map((o, i) => (bend[i] ? o.lerp(tight[i]!, bend[i]!) : o)); fits = eased.map((o, i) => (bend[i] ? fit(o, i) : fits[i]!)); }
        // somebody running behind a post is out of sight for an instant, and that's fine, so long as the camera isn't in the post
        const spot = (i: number) => focus[i0 + i]!.clone().add(eased[i]!); for (let i = 0; i < fits.length; i++) { if (fits[i]! > 0.93) continue; let e = i; while (e < fits.length && fits[e]! <= 0.93) e++; if (i && e < fits.length && e - i <= BLINK) { let clear = true; for (let q = i; q <= e && clear; q++) { const p = spot(q - 1), d = spot(q).sub(p), L = d.length(); clear = !(L > 1e-4 && walls.cast(p, d.divideScalar(L), L + 0.05)) && SIDES.every((k) => !walls.cast(spot(q), k, SKIN * 0.6)); } if (clear) { fits.fill(1, i, e); i = e; continue; } }
          // the wall is in the way, so it waits on this side of it and is then on the other
          if (i && e < fits.length && e - i <= WAIT && eased.slice(i, e).some((o, q) => o.length() * fits[i + q]! < CLOSE + 0.2)) { const A = spot(i - 1), B = spot(e), here = (P: THREE.Vector3, q: number) => +(P.distanceTo(focus[i0 + q]!) > CLOSE && sees(walls, P, focus[i0 + q]!)); let seen = 0, best = -1, at = i; for (let q = i; q < e; q++) seen += here(B, q); for (let q = i; q <= e; q++) { if (seen > best) { best = seen; at = q; } if (q < e) seen += here(A, q) - here(B, q); } if (e - i - best <= 6) { for (let q = i; q < e; q++) { eased[q] = (q < at ? A : B).clone().sub(focus[i0 + q]!); fits[q] = 1; } if (A.distanceTo(B) > 1.2) this.cuts.push({ t: from + (a + i0 + at) * TINY, why: "wall" }); } } i = e; }
        const keep = round(least(fits, 6), 6);
        for (let i = i0; i < i1; i++) { const F = focus[i]!, q = i - i0; this.focus[a + i] = F; this.eye[a + i] = F.clone().addScaledVector(eased[q]!, Math.max(0.08, keep[q]!)); }
        // look a little ahead of you, and toward whoever is about to go down
        const aims: THREE.Vector3[] = []; for (let i = i0; i < i1; i++) { const m = at[a + i]!, F = focus[i]!, E = this.eye[a + i]!, foe = this.busy(from + (a + i) * TINY), to = F.clone().add(v(m.vx, 0, m.vz).multiplyScalar(0.09)); if (foe) { const to2 = foe.at.clone().sub(E).normalize(), me2 = F.clone().sub(E).normalize(), apart = me2.angleTo(to2); if (apart < 1) to.copy(E).addScaledVector(me2.lerp(to2, 0.42 * foe.w).normalize(), E.distanceTo(F)); } aims.push(to); }
        const ax = round(aims.map((p) => p.x), 10), ay = round(aims.map((p) => p.y), 10), az3 = round(aims.map((p) => p.z), 10); for (let i = i0; i < i1; i++) this.aim[a + i] = v(ax[i - i0], ay[i - i0], az3[i - i0]);
      }
    }
    const pace = at.map((m) => Math.hypot(m.vx, m.vz)); this.zoom = round(pace.map((s) => 60 + 10 * smooth(7, 15, s)), 20); this.cuts.sort((x, y) => x.t - y.t);
  }
  /** Which side of you is behind, going by where you're headed, or by where you look when you're standing about. */
  private heading(at: Me[]) { const sx = at.map((m) => { const s = Math.hypot(m.vx, m.vz), k = smooth(1, 3, s); return [-(m.vx / (s || 1)) * k + Math.sin(m.turn) * (1 - k), -(m.vz / (s || 1)) * k + Math.cos(m.turn) * (1 - k)] as const; }), x = round(sx.map((p) => p[0]), 24), z = round(sx.map((p) => p[1]), 24); return x.map((q, i) => Math.atan2(q, z[i]!)); }
  /** Whoever you're about to get, or just got, and how much that matters right now. */
  private busy(t: number) { let best: { at: THREE.Vector3; w: number } | null = null; for (const k of this.kills) { const w = smooth(k.fired - 1, k.fired - 0.3, t) * (1 - smooth(k.t + 0.5, k.t + 1, t)); if (w > (best?.w ?? 0.01)) best = { at: k.at, w }; } return best; }

  /** The picture at a moment. */
  shot(t: number): Shot {
    const r = this.rides.find((q) => t >= q.from && t < q.to); if (r) { const k = Math.min(1, (t - r.k.fired) / Math.max(0.02, r.k.t - r.k.fired)), gone = k * r.long, back = Math.min(r.stop, Math.max(1.6, gone - 1.5)), pos = r.k.from.clone().addScaledVector(r.dir, back).add(r.side); return { pos, look: r.k.at.clone().addScaledVector(UP, t > r.k.t ? -0.3 * smooth(r.k.t, r.k.t + 0.6, t) : 0), fov: 46, bullet: k < 1 ? r.k.from.clone().addScaledVector(r.dir, Math.max(2.4, gone)) : null }; }
    const s = this.stills.find((q) => t >= q.from && t < q.to); if (s) return { pos: s.pos.clone(), look: s.look.clone(), fov: s.fov, bullet: null };
    const x = THREE.MathUtils.clamp((t - this.from) / TINY, 0, this.n - 1), i = Math.floor(x), j = Math.min(this.n - 1, i + 1), cut = this.eye[i]!.distanceTo(this.eye[j]!) > 1.2, f = cut ? 0 : x - i; return { pos: this.eye[i]!.clone().lerp(this.eye[j]!, f), look: this.aim[i]!.clone().lerp(this.aim[j]!, f), fov: this.zoom[i]!, bullet: null };
  }
  /** How fast time runs at a moment. */
  pace(t: number) { let out = 1; for (const s of this.slow) if (t >= s.from && t < s.to) out = Math.min(out, s.rate); else if (t >= s.to && t < s.to + 0.25) out = Math.min(out, s.rate + (1 - s.rate) * ((t - s.to) / 0.25)); return out; }
  /** There's something here only an outside camera can show. */
  get grand() { return this.rides.length > 0 || this.stills.length > 0; }
}

/** The frames of a clip, as moments of the match: evenly spaced, except where time runs slow. */
export function frames(from: number, to: number, pace: (t: number) => number, rate = 60) { const out: number[] = []; for (let t = from; t < to && out.length < 36000; t += pace(t) / rate) out.push(t); return out; }
