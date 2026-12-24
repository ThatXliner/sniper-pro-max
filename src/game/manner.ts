import type { Vector3 } from "three";
import type { Rifle } from "./config";

/** What hands can be busy with. */
export type Act = "idle" | "bolt" | "reload" | "draw" | "swing" | "lunge" | "cook" | "throw";
/** Seconds a throw takes, and how far into it the thing leaves the hand. */
export const THROW = 0.55, GONE = 0.42;
/** Guns that have to be worked by hand after every shot. */
export const manual = (g?: Pick<Rifle, "action">) => g?.action === "bolt" || g?.action === "pump" || g?.action === "lever";

/** What a body is up to that nobody says outright, worked out from what everybody gets told anyway: it's low at a run, so it's sliding; it fired, so there's a bolt to work; that was its last round, so it's reloading. */
export class Manner {
  slide = 0; act: Act = "idle"; at = 0; private was = 0; private since = 9; private shots = 0; private left = 0; private toss = 9; private pin = 0;
  /** It pulled a pin and holds on to what's left. */ pulls() { this.pin = 3; }
  /** Something left its hand, or is about to in `early` seconds. */ throws(early = 0) { this.toss = THROW * GONE - early; this.pin = 0; }
  /** @param told seconds of a reload still to go, when somebody knows */
  step(dt: number, b: { vel: Vector3; crouch: number; air: number; recoil: number }, g: Pick<Rifle, "action" | "cycle" | "mag" | "reload">, told?: number) {
    const fast = Math.hypot(b.vel.x, b.vel.z); this.slide += (+(b.crouch > 0.5 && fast > 4.8 && b.air < 0.5) - this.slide) * (1 - Math.exp(-13 * dt));
    this.toss += dt; this.pin -= dt; this.since += dt; this.left = Math.max(0, this.left - dt); if (b.recoil > this.was + 0.25) { this.since = 0; if (++this.shots >= g.mag) { this.shots = 0; this.left = g.reload; } } this.was = b.recoil;
    const load = told ?? this.left, turn = Math.min(g.cycle, 1.1), work = (this.since - 0.1) / (turn - 0.1);
    if (this.toss < THROW) { this.act = "throw"; this.at = Math.max(0, this.toss / THROW); } else if (this.pin > 0) { this.act = "cook"; this.at = 0; } else if (load > 0) { this.act = "reload"; this.at = Math.min(1, Math.max(0, 1 - load / g.reload)); } else if (manual(g) && work >= 0 && work < 1) { this.act = "bolt"; this.at = work; } else { this.act = "idle"; this.at = 0; }
  }
}
