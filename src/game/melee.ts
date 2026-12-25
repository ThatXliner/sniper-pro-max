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
