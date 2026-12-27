import type * as THREE from "three";
import { IN, IO, LINE, OUT, seg } from "./ease";
import { last, type Body, type Me, type Story } from "./tape";

/** Seconds from going until you've moved, how long the last of it hangs about after that, and how quickly it lets go when something stops it half way. */
export const FADE = 0.5, LINGER = 1.3, CUT = 0.22, END = FADE + LINGER;
/** How long the fade was drawn to last. A shorter one plays the same picture faster up to the moment you step out, and the same after. */
export const LOOK = 0.66, look = (s: number) => (s < FADE ? (s * LOOK) / FADE : s - FADE + LOOK);
/** When you're pulled through, and hear it. */
export const PULL = (0.4 * FADE) / LOOK;
const SOFT = (u: number) => u * u * (3 - 2 * u);

/** One trip through the dark. `s` runs from 0 as you go, past FADE where you step out, to END. Everything there is to see is worked out from it, so a trip looks the same in a match, in a clip and from across the street. */
export interface Trip { s: number; from: THREE.Vector3; to: THREE.Vector3; /** seconds since something stopped it, if something did */ cut: number | null }
export const strength = (t: Trip) => (t.cut === null ? 1 : Math.max(0, 1 - t.cut / CUT));
export const over = (t: Trip) => t.s >= END || strength(t) <= 0;

/** What the lens shows of it. The first four go from 0 to 1. */
export interface Veil { /** colour and light leaving the world */ drain: number; /** smoke closing over it */ close: number; /** the run through the dark */ rush: number; /** the dark coming open again */ tear: number; /** how far the smoke has flowed: in toward the middle, then out past you */ flow: number; /** where you're headed, from the middle of the picture, in screen heights */ x: number; y: number; k: number }
export function veil(t: Trip, x: number, y: number): Veil | null {
  const s = look(t.s), on = 1 - seg(s, LOOK - 0.03, LOOK + 0.05); if (s > LOOK + 0.62) return null;
  return { drain: seg(s, 0, 0.3, SOFT) * (1 - seg(s, LOOK, LOOK + 0.34)), close: seg(s, 0.13, 0.52, LINE), rush: seg(s, 0.34, LOOK, OUT) * (1 - seg(s, LOOK, LOOK + 0.16)), tear: seg(s, LOOK, LOOK + 0.5, OUT), flow: 1.5 * Math.min(s, 0.42) - 10 * Math.max(0, Math.min(s, LOOK) - 0.42) - 1.6 * seg(s, LOOK, LOOK + 0.6, OUT), x: x * on, y: y * on, k: strength(t) };
}
/** Where something your eye sees at `p` falls on the picture, in screen heights from the middle. Whatever's behind you is off the nearer edge. */
export function headed(p: THREE.Vector3, fov: number) { const deep = Math.max(0.35, -p.z), tan = 2 * Math.tan((fov * Math.PI) / 360) * deep, x = p.x / tan, y = p.y / tan, far = Math.max(1, Math.hypot(x, y) / 0.42); return { x: x / far, y: y / far }; }
/** What the tape is told, so that a clip can find the trip again: rising all the way there, then falling. */
export const inked = (t: Trip) => (t.cut !== null ? 0 : t.s < FADE ? 0.05 + 0.8 * (t.s / FADE) : 0.85 * Math.exp(-7.5 * (t.s - FADE)));
/** How far down the world's sound goes with the light. */
export const hushed = (v: Veil | null) => (v ? 1 - 0.82 * v.close * (1 - v.tear) * v.k : 1);
/** What your free hand and the gun do: the hand comes up, shuts, and takes the gun with it. */
export function grab(raw: number) {
  const s = look(raw), back = 1 - seg(s, LOOK + 0.1, LOOK + 0.36); return { up: seg(s, 0, 0.14, OUT) * back, shut: seg(s, 0.15, 0.27, IN) * (1 - seg(s, LOOK, LOOK + 0.12)), ink: seg(s, 0.03, 0.28) * (1 - seg(s, LOOK + 0.08, LOOK + 0.34)), gone: seg(s, 0.1, 0.4, LINE) * (1 - seg(s, LOOK + 0.02, LOOK + 0.26, SOFT)) };
}
/** Which part of a body is shadow, from `lo` to `hi`: 0 is its feet and 1 the top of its head. It's taken from the feet up, and given back the same way. */
export const taken = (raw: number, s = look(raw)) => (s < LOOK ? { lo: -9, hi: -0.3 + 1.7 * seg(s, 0.02, LOOK - 0.08, LINE) } : { lo: -0.3 + 1.7 * seg(s, LOOK + 0.02, LOOK + 0.42, LINE), hi: 9 });
/** How far the figure where you're going has come up out of the ground, and how far the one you left behind has come apart. */
export const risen = (raw: number, s = look(raw)) => seg(s, 0.1, LOOK, IO), apart = (raw: number, s = look(raw)) => seg(s, LOOK + 0.12, LOOK + 1.1, LINE);
/** The weight you land with: a push on the knees, as fast as it comes. */
export const LANDING = -8.5;

/** A trip as a clip remembers it: when you went, when you stepped out, and from where to where. */
type Spot = Record<"x" | "y" | "z", number>;
export interface Passage<P extends Spot = Me> { t0: number; t1: number; from: P; to: P; /** when something stopped it */ cut: number | null }
/** Finds the trips in a clip. The tape never says there was one, but the dark only ever thickens while you're on your way. */
export function passages({ me, wears }: Pick<Story, "me" | "wears">): Passage[] {
  const out: Passage[] = [], skip = (t: number) => wears[Math.max(0, last(wears, t))]?.w === "blink", going = (i: number) => me[i]!.sk === 1 && !!me[i - 1] && me[i]!.blink > me[i - 1]!.blink + 1e-6;
  for (let i = 1; i < me.length; i++) {
    if (!going(i) || !skip(me[i]!.t)) continue; const a = i; while (me[i + 1] && going(i + 1)) i++;
    const was = me[i]!, to = me[i + 1], t0 = me[a - 1]!.t; if (!to) { out.push({ t0, t1: t0 + FADE, from: me[a]!, to: { ...was, x: was.sx, y: was.sy, z: was.sz }, cut: null }); break; }
    const there = Math.hypot(to.x - was.sx, to.y - was.sy, to.z - was.sz) < 1; out.push(there ? { t0, t1: to.t, from: was, to, cut: null } : { t0, t1: t0 + FADE, from: was, to: { ...was, x: was.sx, y: was.sy, z: was.sz }, cut: to.t });
  }
  return out;
}
/** Where a trip has got to at a moment of the match. One made when the fade was shorter plays its first half quicker. */
export const reached = (p: Passage<Spot>, t: number) => (t < p.t1 ? ((t - p.t0) / (p.t1 - p.t0)) * FADE : FADE + t - p.t1);
/** The trip that's on at a moment, if one is. */
export function under<P extends Passage<Spot>>(all: readonly P[], t: number): P | null { for (let i = all.length - 1; i >= 0; i--) { const p = all[i]!; if (t < p.t0) continue; return reached(p, t) < END && (p.cut === null || t - p.cut < CUT) ? p : null; } return null; }

/** How far somebody has to turn up from where they were, in metres, before it can't have been on foot. */
const LEAP = 1.5, /** seconds they're given to turn up at all */ LATE = 0.5;
/** Somebody else's trip. Nobody's screen is told where they're headed, so theirs waits in the dark until they turn up. */
export class Crossing {
  readonly trip: Trip; private late = 0;
  constructor(at: THREE.Vector3, /** seconds their picture runs behind */ behind = 0) { this.trip = { s: -behind, from: at.clone(), to: at.clone().setY(-500), cut: null }; }
  get here() { return this.trip.s >= FADE; }
  /** Takes where they are now, or null once they're dead or gone. */
  step(at: THREE.Vector3 | null, dt: number) {
    const t = this.trip; if (t.cut !== null) t.cut += dt; else if (!at) t.cut = 0; else if (this.here) t.s += dt; else if (t.from.distanceTo(at) > LEAP) { t.to.copy(at); t.s = FADE; }
    else { t.from.copy(at); t.s = Math.min(t.s + dt, FADE - 0.001); if (t.s > FADE - 0.002 && (this.late += dt) > LATE) t.cut = 0; } return this;
  }
}
export type Theirs = Passage<Body> & { /** whose body it is */ rig: number };
/** Everybody else's trips in a clip. You heard each one start, where they stood, and the bodies say where it went. */
export function crossings({ events, bodies }: Pick<Story, "events" | "bodies">): Theirs[] {
  return events.flatMap((e): Theirs[] => {
    if (e.op !== "sound" || e.args[0] !== "veil" || !e.args[7]) return []; const at = e.args[8] as Spot, near = [...bodies].flatMap(([rig, rows]) => { const n = last(rows, e.t), b = rows[n]; return b?.state && e.t - b.t < 0.3 ? [{ rig, rows, n, far: Math.hypot(b.x - at.x, b.y - at.y, b.z - at.z) }] : []; }).sort((a, b) => a.far - b.far)[0];
    if (!near || near.far > LEAP) return []; const { rig, rows } = near; let i = near.n; for (;; i++) { const a = rows[i]!, b = rows[i + 1]; if (!b || b.t > e.t + FADE + LATE || b.life !== a.life || !b.state) return [{ rig, t0: e.t, t1: e.t + FADE, from: a, to: { ...a, y: -500 }, cut: Math.min(a.t, e.t + FADE - 0.001) }]; if (Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) > LEAP) return [{ rig, t0: e.t, t1: b.t, from: a, to: b, cut: null }]; }
  });
}
