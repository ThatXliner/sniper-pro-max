/** How long after the kill feedback the level-up waits, in ms. The ding is about 0.2 s after the hit, so this puts the splash 0.8 s after it: the hit marker, ding and XP get their moment first. */
export const GAP = 600;

/** Holds a level-up back until the kill feedback has played out, and never lets it land on a ding. `ready` is the earliest time (on `now`'s clock) it may show, which moves back when another kill lands. */
export class Hold {
  // a browser throws if its timers are called as methods of anything but the window, so the defaults wrap them
  private level = 0; private since = 0; private timer: ReturnType<typeof setTimeout> | undefined;
  constructor(private ready: () => number, private show: (level: number) => void, private now = () => performance.now(), private later: (f: () => void, ms: number) => ReturnType<typeof setTimeout> = (f, ms) => setTimeout(f, ms), private stop: (t: ReturnType<typeof setTimeout>) => void = (t) => clearTimeout(t)) {}
  /** A new level was reached. Reaching two before the first shows only shows the higher. */
  push(level: number) { if (!this.level) this.since = this.now(); this.level = Math.max(this.level, level); this.arm(); }
  /** Drops what is waiting, for a level that wasn't earned. */
  cancel() { this.stop(this.timer!); this.level = 0; }
  private due() { return Math.max(this.since + GAP, this.ready()); }
  private arm() {
    this.stop(this.timer!); this.timer = this.later(() => { if (this.now() < this.due()) return this.arm(); const n = this.level; this.level = 0; this.show(n); }, Math.max(0, this.due() - this.now()));
  }
}
