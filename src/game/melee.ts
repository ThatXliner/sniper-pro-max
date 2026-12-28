import type { Play } from "./clatter";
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
 * When, as fractions of the reload that fits a fresh bottle, each part of it happens: the wrist cocks the broken neck back over the shoulder (`wind`), the arm
 * whips out and lets it fly (`toss`), the hand goes down to a hip and out of view, a fresh bottle is taken there (`swap`, which is the only time it may appear),
 * then it comes up, is drunk, flipped and caught.
 */
export const SWIG = { wind: [0, 0.08], toss: 0.105, reach: [0.15, 0.232], swap: 0.245, rise: [0.268, 0.429], pop: 0.411, tip: [0.429, 0.518], glugs: [0.518, 0.589, 0.661], untip: [0.67, 0.723], burp: 0.701, lower: 0.723, flip: [0.75, 0.933], catch: 0.933 } as const;
/** How often the burp after a swig is a really long one, which may still be going after the bottle is caught. */
export const LONG_BURP = 0.2;
/** The sound of the burp after a swig, given a roll from 0 to 1: one of the short ones, or now and then one of the long ones. */
export const burpAfter = (roll = Math.random()) => (roll < LONG_BURP ? "bottle_burp_long" : "bottle_burp");
/** How long after the neck leaves the hand it smashes somewhere off to the side, in seconds: sooner when there's a wall close by. */
/** The sounds of a swig from share `was` to share `t` of it, yours or somebody else's. The bottle landing back in the hand is for whoever holds it to say. */
export function swigged(was: number, t: number, play: Play) {
  const at = (k: number) => was < k && t >= k; if (at(SWIG.reach[0])) play("bottle_reach", { vary: 0.05 }); if (at(SWIG.pop)) play("bottle_pop", { vary: 0.03 });
  for (const g of SWIG.glugs) if (at(g)) play("bottle_glug", { vary: 0.05 }); if (at(SWIG.burp)) play(burpAfter(), { gain: 1.2, vary: 0.04 });
}
export const smashAfter = (metres: number) => Math.min(0.45, 0.25 + 0.03 * metres);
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
