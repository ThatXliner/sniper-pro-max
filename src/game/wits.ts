/** How far along a run, 0 to 1, zombies start to learn, and when they've learnt all they will. */
export const WITS = { from: 0.35, to: 0.8 };
/** Metres across a patch they remember and patches along a side of what they can, seconds for half of it to be forgotten, seconds between changes of mind, and the most a place where they keep dying counts against going there. */
const PATCH = 4, ACROSS = 128, HALF = 25, EVERY = 15, WORST = 4;

/** What the horde has learnt about the way in: only where its own have fallen, never where anybody is. They take another way round once enough of them have died on one, and spread out as they come. */
export class Wits {
  private fell = new Float32Array(ACROSS * ACROSS); private any = false; private wait = EVERY; /** goes up when they'd choose differently, so ways are found afresh */ version = 0;
  /** 0 while they only know how to walk, 1 at their cleverest */ keen = 0;
  /** @param stage how far along the run is */
  constructor(private stage: () => number) {}
  private key(x: number, z: number) { const e = ACROSS - 1, i = Math.floor(x / PATCH) + ACROSS / 2, k = Math.floor(z / PATCH) + ACROSS / 2; return Math.min(e, Math.max(0, i)) * ACROSS + Math.min(e, Math.max(0, k)); }
  /** One of them died here. */
  mark(x: number, z: number) { this.fell[this.key(x, z)]!++; this.any = true; }
  update(dt: number) {
    const t = Math.min(1, Math.max(0, (this.stage() - WITS.from) / (WITS.to - WITS.from))); this.keen = t * t * (3 - 2 * t);
    if ((this.wait -= dt) > 0 || !this.any) return; this.wait = EVERY; const { fell } = this, keep = 0.5 ** (EVERY / HALF); this.any = false;
    for (let i = 0; i < fell.length; i++) if (fell[i]) { fell[i] = fell[i]! * keep < 0.2 ? 0 : fell[i]! * keep; this.any = true; }
    if (this.keen > 0) this.version++;
  }
  /** How much worse than it is a step at x,z looks to them. */
  toll(x: number, z: number) { return this.keen && this.any ? 1 + this.keen * Math.min(WORST, 0.6 * this.fell[this.key(x, z)]!) : 1; }
  /** How much wider than at first they spread out to either side of the way. */
  get spread() { return 1 + 3.5 * this.keen; }
}
