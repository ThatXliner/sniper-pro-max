/** A musket's drill, and the share of the reload at which each step ends. The last leaves a moment to bring it back to the shoulder. */
export const DRILL = [
  { step: "bite", say: "Bite the cartridge", end: 0.14 }, { step: "prime", say: "Prime the pan", end: 0.27 }, { step: "pour", say: "Pour the powder", end: 0.42 },
  { step: "ram", say: "Ram the ball home", end: 0.71 }, { step: "return", say: "Put the ramrod back", end: 0.86 }, { step: "cock", say: "Cock", end: 0.96 },
] as const;
export type Step = (typeof DRILL)[number]["step"];
/** When a step starts and ends. */
export const during = (step: Step): [start: number, end: number] => { const i = DRILL.findIndex((d) => d.step === step); return [DRILL[i - 1]?.end ?? 0, DRILL[i]!.end]; };
export const stepAt = (t: number) => DRILL.find((d) => t < d.end) ?? DRILL[DRILL.length - 1]!;
/** It has nothing to show for all that until it's cocked. */
export const COCKED = during("cock")[1];
/** While the ramrod is down the barrel. */
export const RODDED: [from: number, to: number] = [0.5, 0.77];
export const rodded = (t: number) => t >= RODDED[0] && t < RODDED[1];

/** `gone` lasts until the next drill has put a new one back. */
export interface Lock { done: number; lit: boolean; rod: "home" | "barrel" | "gone" }

/** One musket's insides: how much of the drill is done, and a shot that has been set off but hasn't left yet. */
export class Flintlock {
  /** Where the drill picks up: the start of the step it was last on. */
  from = 0; private fuse: { t: number; out: "ball" | "ramrod" } | null = null;
  /** The ramrod has been shot away. The next drill fetches a new one. */
  private bare = false;
  /** The pan has flashed and the shot is on its way. */
  get lit() { return !!this.fuse; }
  /** What there is to see of it: how much of the drill has been done, whether it has just been set off, and where the ramrod is. */
  seen(loaded: boolean): Lock { return { done: loaded ? 1 : this.from, lit: this.lit, rod: this.fuse?.out === "ramrod" ? "barrel" : this.bare ? "gone" : "home" }; }
  /** Notes how far a reload has got. */
  drill(t: number) { if (t >= during("return")[1]) this.bare = false; this.from = t < COCKED ? during(stepAt(t).step)[0] : 0; }
  /** The trigger, `t` of the way through the drill, or null when it isn't being loaded. Says what will come out `hang` seconds later.
   *  Only a `fresh` pull made while the ramrod is in there sends the ramrod: losing it to one you were holding, or made too soon, would be no fun. */
  pull(t: number | null, fresh: boolean, hang: number) { const out = this.fuse ? null : t === null || t >= COCKED ? "ball" : fresh && rodded(t) ? "ramrod" : null; if (out) this.fuse = { t: hang, out }; return out; }
  /** Time passing. Says what has just left the barrel, which is then empty with the whole drill to do. */
  burn(dt: number) { const f = this.fuse; if (!f || (f.t -= dt) > 0) return null; this.fuse = null; this.from = 0; if (f.out === "ramrod") this.bare = true; return f.out; }
  douse() { this.fuse = null; }
}
