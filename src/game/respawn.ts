/** Seconds from dying until you may come back, unless the room asks for another number, and in a sandbox, where nobody is keeping score. */
export const WAIT = 5, PRACTICE = 0.6;
/** Whatever you press this soon after dying was meant for the fight. */
const LATE = 0.4;
/** How far short of the wait the server lets a spawn in, so one bad moment on the line doesn't cost you a second press. */
const SLACK = 0.5;
/** Seconds after a death before the server takes a spawn, where a room asks for `wait`. */
export const soonest = (wait: number) => Math.max(0, wait - SLACK);

/** The time between two lives. First you have to wait, and then it's up to you: nothing here ever ends by itself. */
export class Respawn {
  /** you died and haven't come back */ out = false; private since = 0; private early = 0; private readonly wait: number;
  /** `wait` is the seconds a room asks of you */
  constructor(wait = WAIT) { this.wait = Math.max(LATE, wait); }
  /** `choosing` when the guns were already up, so every number key is meant for them */
  die(choosing = false) { this.out = true; this.since = 0; this.early = choosing ? 0 : LATE; }
  /** You're on your feet again, however that came about. */
  back() { this.out = false; }
  /** Whether a gun may be picked now. Not if the key came too soon to mean it. */
  get picks() { return this.since >= this.early; }
  /** Seconds since you died, and how many of the wait are left. */
  get gone() { return this.since; }
  get left() { return Math.max(0, this.wait - this.since); }
  get ready() { return this.out && this.left <= 0; }
  pass(dt: number) { this.since += dt; }
  /** One frame of being dead. True once it's time to spawn. `press` is a fresh press, and only counts if the wait was over before it. */
  step(dt: number, press: boolean) { const go = this.ready && press; this.pass(dt); return go; }
}
