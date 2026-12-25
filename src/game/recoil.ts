import { manual, type Rifle } from "./config";

/** How far a gun walks off when it fires, shared by the match and the recoil test. Angles are in degrees: up and to the right are positive. */
export class Recoil {
  /** the part that springs back by itself */
  x = 0; y = 0; private vx = 0; private vy = 0;
  /** spread left over from firing, and how many rounds into the string you are */
  heat = 0; string = 0; /** the last round's `blow.slow`, and the highest it has thrown you */ private slow = 1; private top = 0;
  constructor(private rand: () => number = Math.random) {}
  reset() { this.x = this.y = this.vx = this.vy = this.heat = this.string = this.top = 0; this.slow = 1; }

  /** One round. Returns how far the aim itself moves, which is yours to pull back. `much` is how much of a big round's extra jump you want. */
  shot(r: Rifle, kick: number, scoped: boolean, much = 1): { up: number; right: number } {
    const f = r.auto, k = f ? 0.45 * kick : (0.55 + 0.75 * kick) * (scoped ? 0.8 : 1.15) * lift(r, much); this.slow = r.blow?.slow ?? 1; this.top = 0;
    this.vy += k; this.vx += (this.rand() - 0.5) * (f ? 0.4 * kick : 0.5 * r.kick);
    if (!f) return { up: 0, right: 0 };
    // It leans one way, then the other, the same every time.
    const n = this.string++; this.heat = Math.min(f.bloom * 8, this.heat + f.bloom);
    return { up: f.up * kick, right: (Math.sin(n * 0.5 + 0.4) * 0.8 + (this.rand() - 0.5) * 0.7) * f.side * kick };
  }
  /** A big round hangs at the top and hurries the last of the way, so it's as settled as any other by the next shot. */
  settle(dt: number) { const n = Math.ceil(dt / 0.008), each = dt / n; for (let q = 0; q < n; q++) { this.top = Math.max(this.top, this.y); const h = this.slow > 1 && this.vy < 0 && this.y > 0 ? each / (1 + (this.slow - 1) * this.y / this.top) : each; this.x += this.vx * h * 14; this.y += this.vy * h * 14; const d = Math.exp(-15 * h); this.vx = (this.vx - this.x * h * 11) * d; this.vy = (this.vy - this.y * h * 11) * d; } }
  cool(dt: number) { this.heat *= Math.exp(-4 * dt); if (this.heat < 0.004) this.heat = 0; }
  /** Where the view sits off your aim. */
  get up() { return this.y * 2.1; }
  get right() { return -this.x * 2; }
}
/** How many times further than its kick a round throws you. */
export const lift = (r: Rifle, much = 1) => 1 + ((r.blow?.up ?? 1) - 1) * much;
/** Hip spread in degrees while standing still. Moving, jumping and firing widen it. */
export const STILL = 0.55;
/** How far off a shot from the hip can go while you stand still, in degrees. */
export const loose = (r: Rifle) => r.hipSpread * STILL + (r.flint?.wander ?? 0);

export interface Hole { up: number; right: number; at: number }
/** Fires a gun at a target on paper: hold the trigger for `rounds` and never correct. */
export class Range {
  readonly recoil: Recoil; readonly holes: Hole[] = []; up = 0; right = 0; t = 0; private cool = 0; private left = 0;
  constructor(readonly gun: Rifle, readonly aimed: boolean, private rand: () => number = Math.random) { this.recoil = new Recoil(rand); }
  get rounds() { return this.holes.length; }
  /** Returns how many rounds went off in this step. */
  step(dt: number, trigger: boolean): number {
    const r = this.gun, before = this.holes.length; this.t += dt; this.cool -= dt; this.recoil.cool(dt); this.recoil.settle(dt);
    if (!trigger && this.cool < -0.12) { this.recoil.string = 0; const k = Math.exp(-7 * dt); this.up *= k; this.right *= k; }
    const burst = r.auto?.burst; if (burst && !this.left && trigger && this.cool <= 0) this.left = burst;
    const go = this.left > 0 || (trigger && (!!r.auto || manual(r) || r.action === "semi" || r.action === "single" || r.action === "break"));
    if (go && this.cool <= 0 && this.holes.length < r.mag) {
      const wide = (this.aimed ? (r.flint?.wander ?? 0) : loose(r)) + this.recoil.heat, a = this.rand() * Math.PI * 2, d = Math.sqrt(this.rand()) * wide;
      this.holes.push({ up: this.up + this.recoil.up + Math.sin(a) * d, right: this.right + this.recoil.right + Math.cos(a) * d, at: this.t });
      const m = this.recoil.shot(r, r.kick, this.aimed); this.up += m.up; this.right += m.right;
      this.cool = r.cycle + Math.max(-0.017, Math.min(0, this.cool)); if (this.left && --this.left === 0) this.cool = r.auto?.pause ?? r.cycle;
    }
    return this.holes.length - before;
  }
}
/** The same string of shots every time, for comparing one gun or part with another. */
export function pattern(gun: Rifle, aimed: boolean, rounds = gun.auto ? Math.min(gun.mag, 15) : Math.min(gun.mag, 5)): Hole[] {
  // a shell is one shot with a hole for every pellet
  if (gun.pellets) { const { count, cone } = gun.pellets; return Array.from({ length: count }, (_, i) => { const d = cone * Math.sqrt((i + 0.5) / count); return { up: Math.sin(i * 2.4) * d, right: Math.cos(i * 2.4) * d, at: 0 }; }); }
  let s = 11; const g = new Range(gun, aimed, () => (s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 6000 && g.rounds < rounds; i++) g.step(1 / 120, true);
  return g.holes;
}
