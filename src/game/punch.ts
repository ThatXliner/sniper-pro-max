import * as THREE from "three";
import { flare } from "../engine/lighting";
import type { Actor } from "./actor";
import type { Bot } from "./bots";
import type { Fx } from "./fx";

/** How a hit of yours landed. `cut` is a blade or a blow somebody lived through, `smash` one they didn't. */
export type Blow = "body" | "head" | "kill" | "pop" | "cut" | "smash";
export interface Feel {
  /** how white the body goes, from 0 to 1, and the seconds it stays so before it fades over FADE */ white: number; flash: number; /** metres it swells while it's white */ swell: number;
  /** how far it's thrown over, from 0 to 1, if it lives */ lean: number; /** seconds it hangs there, if it doesn't, and what flies off it with it */ hold: number;
  /** what flies off: streaks the way the hit went, and a crown of them round it */ streaks: number; crown: number; /** how hard your own view and gun take it, from 0 to 1 */ thump: number;
  /** the whack, for a round. A blade already makes its own */ whack?: readonly [cue: string, gain: number];
}
/** From the least to the most. A headshot kill is the one to live for, and everything else stays well under it. */
export const FEEL: Record<Blow, Feel> = {
  body: { white: 0.7, flash: 0.034, swell: 0.008, lean: 0.6, hold: 0, streaks: 7, crown: 0, thump: 0.16, whack: ["hammer_hit", 0.3] },
  cut: { white: 0.8, flash: 0.034, swell: 0.008, lean: 0.8, hold: 0, streaks: 7, crown: 0, thump: 0.4 },
  head: { white: 0.9, flash: 0.05, swell: 0.012, lean: 1, hold: 0, streaks: 12, crown: 0, thump: 0.3, whack: ["bat_hit", 0.3] },
  kill: { white: 1, flash: 0.05, swell: 0.02, lean: 0, hold: 0.05, streaks: 14, crown: 8, thump: 0.5, whack: ["hammer_hit", 0.5] },
  smash: { white: 1, flash: 0.05, swell: 0.025, lean: 0, hold: 0.066, streaks: 16, crown: 10, thump: 0.75 },
  pop: { white: 1, flash: 0.066, swell: 0.045, lean: 0, hold: 0.083, streaks: 26, crown: 20, thump: 1, whack: ["bat_hit", 0.55] },
};
export const blowOf = (head: boolean, killed: boolean, close = false): Blow => (close ? (killed ? "smash" : "cut") : killed ? (head ? "pop" : "kill") : head ? "head" : "body");

const FADE = 0.04, /** seconds before the same body can go white again, or an automatic would make it strobe */ AGAIN = 0.4, /** how long a lean is held, and how quickly it's given back */ STUCK = 0.05, BACK = 9;
interface Struck { feel: Feel; /** since it was hit */ t: number; /** since it last went white, and how it did */ lit: number; glow: Feel; way: THREE.Vector3; life: number }

/** What a hit of yours does to whoever it lands on: they go white, get thrown over and, if that was the end of them, hang there a moment before they fly. Only a picture: it never moves where anybody stands, and nothing in the match asks it anything. */
export class Punch {
  private struck = new Map<Bot, Struck>();
  constructor(private fx: Fx) {}
  /** `way` is where the hit was going, and `far` how many metres it came. A gun that throws its own mess leaves out the sparks. */
  land(on: Actor, p: THREE.Vector3, way: THREE.Vector3, blow: Blow, hex: number, far: number, sparks: boolean) {
    const b = on as Bot | null; if (!b || b.human) return; const feel = FEEL[blow]; let s = this.struck.get(b);
    if (!s) this.struck.set(b, (s = { feel, t: 0, lit: Infinity, glow: feel, way: new THREE.Vector3(), life: b.life })); if (s.life !== b.life) { s.life = b.life; s.lit = Infinity; }
    s.feel = feel; s.t = 0; s.way.copy(way).setY(0).normalize(); if (s.lit > AGAIN || feel.hold) { s.lit = 0; s.glow = feel; }
    if (feel.hold) b.hang = feel.hold; if (sparks) this.fx.strike(p, way, hex, feel, 1 + Math.min(1.4, far * 0.014));
    this.show(b, s);
  }
  private show(b: Bot, s: Struck) {
    const k = s.lit < s.glow.flash ? 1 : Math.max(0, 1 - (s.lit - s.glow.flash) / FADE); flare(b.rig.root, k * k * s.glow.white, s.glow.swell * k);
    b.rig.shove.copy(s.way).multiplyScalar(s.feel.lean * (s.t < STUCK ? 1 : Math.exp(-BACK * (s.t - STUCK)))); return k;
  }
  update(dt: number) { for (const [b, s] of this.struck) { s.t += dt; s.lit += dt; if (b.life !== s.life || (!this.show(b, s) && b.rig.shove.lengthSq() < 1e-5)) this.rid(b); } }
  private rid(b: Bot) { flare(b.rig.root, 0, 0); b.rig.shove.set(0, 0, 0); this.struck.delete(b); }
  clear() { for (const b of this.struck.keys()) this.rid(b); }
}

/** The same hit in your own hands. It rolls the view about the very point you're aiming at and lets it back a little, so it can't push your aim off. All of it goes with the camera shake setting. */
export class Thump {
  private k = 0; private t = 9; private side = 1;
  /** A smaller one doesn't cut a bigger one short. */
  hit(k: number) { if (k < this.k * Math.exp(-12 * this.t)) return; this.k = k; this.t = 0; this.side = -this.side; }
  update(dt: number) { this.t += dt; if (this.t > 0.6) this.k = 0; }
  still() { this.k = 0; }
  /** radians */ roll(shake: number) { return this.k && 0.02 * this.k * shake * this.side * Math.cos(this.t * 62) * Math.exp(-13 * this.t); }
  /** how much wider you see, as a share */ wide(shake: number) { return this.k && 0.035 * this.k * shake * (this.t < 0.034 ? 1 : Math.exp(-15 * (this.t - 0.034))); }
}

/** Holds a blade where it bit for a moment and then lets it catch up. The swing itself never waits. */
export class Bite {
  private left = 0; private late = 0;
  land(hold: number) { this.left = Math.max(this.left, hold); }
  /** `swing` is how many seconds all of it takes. */
  update(dt: number, swing: number) { if (this.left > 0) { this.left -= dt; this.late += dt / swing; } else this.late *= Math.exp(-16 * dt); }
  still() { this.left = this.late = 0; }
  /** How far through it looks to be. */
  at(t: number) { return Math.max(0, t - this.late); }
}
