/** Seconds from dying to coming back, and how many of them jump or fire can skip. */
const WAIT = 1.7, SKIP = 1.1;
/** The number keys swap weapons too, so one pressed this soon after dying was meant for the fight. */
const LATE = 0.4;

/** The wait between two lives. Left alone it ends by itself. Choosing a gun holds it until you say go. */
export class Respawn {
  /** waiting for jump or fire, however long that takes */ held = false; private left = 0; private early = 0; private go = false;
  /** `wait` is the seconds a room asks of you */
  constructor(private wait = WAIT) {}
  /** `choosing` when the guns were already up, so every number key is meant for them */
  die(choosing = false) { this.left = this.wait; this.early = choosing ? 0 : LATE; this.held = this.go = false; }
  /** A gun was picked. False if the key came too soon to mean it. */
  pick() { if (this.wait - this.left < this.early) return false; this.held = true; this.go = false; return true; }
  /** Asks for time to choose, or gives it back. */
  toggle() { this.held = !this.held; this.go = false; }
  /** True once it's time to spawn. `press` is jump or fire. After a pick one press is enough, even an early one. */
  step(dt: number, press: boolean) { this.left -= dt; if (press && this.held) this.go = true; return press || this.go ? this.left < Math.min(SKIP, this.wait) : !this.held && this.left <= 0; }
}
