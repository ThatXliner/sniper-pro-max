const pressure = { death: 0.38, hit: 0.32, miss: 0.14 };

/** A scare lasts through a lull in the firing. It takes more to lose nerve than to stay wary. */
export class Fear {
  /** Close rounds at this post, and recent rounds regardless of position. */
  shy = 0;
  rattle = 0;
  private rattled = -9;
  dogged = 0;
  private doggedAt = -9;

  nearMiss(now: number) {
    this.rattle = (now - this.rattled < 4 ? this.rattle : 0) + 1;
    this.rattled = now;
  }

  /** Three seconds of continued footsteps make a listener certain. */
  listen(now: number, chance: number, interval: number) {
    this.dogged = now - this.doggedAt > interval * 2.5 ? interval : Math.min(3, this.dogged + interval);
    this.doggedAt = now;
    return chance + (1 - chance) * this.dogged / 3;
  }

  level = 0;
  cautious = false;
  private delay = 0;
  private threshold = 0.7;

  reset(nerve: number, fight: number) {
    this.level = this.delay = 0;
    this.cautious = false;
    this.threshold = 0.52 + 0.18 * nerve + 0.2 * fight;
  }

  feel(event: keyof typeof pressure) {
    this.level = Math.min(1, this.level + pressure[event]);
    this.delay = 2;
    if (this.level >= this.threshold) this.cautious = true;
  }

  update(dt: number, exposed: boolean) {
    if (!this.level) return;
    if (exposed) { this.delay = 2; return; }
    const safe = Math.max(0, dt - this.delay);
    this.delay = Math.max(0, this.delay - dt);
    this.level = Math.max(0, this.level - safe * 0.12);
    if (this.level < this.threshold * 0.5) this.cautious = false;
  }
}
