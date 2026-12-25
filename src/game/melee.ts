import type { Knife } from "./config";

/**
 * One swing of a blade, club or thrust of a bayonet. The arc is open for part of it (`window`) and everything it crosses in that time is hit, once.
 * `T` is whoever can be hit.
 */
export class Swing<T> {
  /** who it has hit already */ private hit = new Set<T>();
  /** a one-target weapon that has connected is done */ private done = false;
  /** it has already marked the wall in front of it */ wall = false;
  constructor(readonly k: Knife) {}
  /** Whether the arc is open at any point between two moments, as fractions of the swing, for a frame that took it from `was` to `now`. */
  live(was: number, now: number) { return !this.done && now >= this.k.window[0] && was <= this.k.window[1]; }
  /** How many it has hit. */
  get hits() { return this.hit.size; }
  /** Of what the arc crosses this frame, nearest first, those it hasn't hit yet: all of them if it cleaves, otherwise only the nearest, and then it's done. */
  take<S extends { b: T }>(found: S[]): S[] {
    const fresh = found.filter((f) => !this.hit.has(f.b)), taken = this.k.cleave ? fresh : fresh.slice(0, 1);
    for (const f of taken) this.hit.add(f.b);
    if (taken.length && !this.k.cleave) this.done = true;
    return taken;
  }
}
/** Clubs, hammers and sticks bruise where blades cut. */
export const blunt = (k: Pick<Knife, "style">) => !!k.style && k.style !== "blade";

/**
 * When, as fractions of the reload that fits a fresh bottle, each part of it happens: the broken neck is let go, the hand goes down to a hip and
 * out of view, a fresh bottle is taken there (`swap`, which is the only time it may appear), then it comes up, is drunk, flipped and caught.
 */
export const SWIG = { toss: 0.03, reach: [0.05, 0.14], swap: 0.155, rise: [0.18, 0.36], pop: 0.34, tip: [0.36, 0.46], glugs: [0.46, 0.54, 0.62], untip: [0.63, 0.69], burp: 0.665, lower: 0.69, flip: [0.72, 0.925], catch: 0.925 } as const;
/** A bottle in somebody's hand: whole until it kills, then a jagged neck that can't hit anything until they've drunk a new one and caught it by the neck. */
export class Bottle {
  /** the neck is all that's left */ broken = false;
  /** Whether it can be swung. */ get whole() { return !this.broken; }
  /** It has just hurt someone. Returns whether it went to pieces on them, which it does when that killed them. */
  struck(killed: boolean) { if (!killed || this.broken) return false; this.broken = true; return true; }
  /** The drink has got as far as `t` of the way through, having been at `was`: whether the catch has just happened, which is when the bottle is whole again. */
  drank(was: number, t: number) { if (this.broken && was < SWIG.catch && t >= SWIG.catch) { this.broken = false; return true; } return false; }
  /** A new bottle altogether. */
  fresh() { this.broken = false; }
}
/** Whether what's in the hand can be swung: anything can, but a bottle that has gone to pieces. */
export const canSwing = (k: Pick<Knife, "breaks">, bottle: Bottle) => !k.breaks || bottle.whole;
