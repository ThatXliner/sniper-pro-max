import * as THREE from "three";
import { manual, picture, zeroLift, type Flight, type Rifle } from "./config";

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
/** How far up a sight has to come before a shot goes where it looks. */
export const AIMED = 0.3;
/** How far up the sight has to be for a shot to go true: AIMED, or the moment it starts up with a bipod braced, since a rested rifle is already lined up. */
export const trueFrom = (braced: boolean) => (braced ? 0 : AIMED);
/** How far the gun has swung onto the line of the shot, 0 to 1, with the sight `ads` of the way up: all the way by the time a shot goes true, so the rest of the raise only brings the sight up to the eye. A braced rifle is on the line already. For looks only. */
export const lineUp = (ads: number, braced = false) => (braced ? 1 : THREE.MathUtils.smoothstep(ads, 0, trueFrom(false)));
/** Whether a shot with the sight `ads` of the way up goes where the sight looks. */
export const aimed = (ads: number, braced = false) => ads > trueFrom(braced);
/** What anybody's body is doing, as far as their gun cares. */
export interface Gait { airborne: boolean; sliding: boolean; speed: number }
/** Degrees a shot can go off from the hip, before firing adds to it: wider on the move and wider still in the air, and a fifth of that with the sight `ads` of the way up. */
export const hip = (r: Pick<Rifle, "hipSpread" | "flint">, g: Gait, ads: number) => r.hipSpread * (g.airborne ? 1.7 : g.sliding ? 0.8 : STILL + g.speed * 0.07) * (1 - ads * 0.8) + (r.flint?.wander ?? 0);
/** Degrees a shot can go off for anybody holding `r`: with the sight up (or braced, see `trueFrom`) only what firing left behind, otherwise the hip. `heat` is the bloom from firing. */
export const spreadOf = (r: Pick<Rifle, "hipSpread" | "flint">, g: Gait, ads: number, heat: number, braced = false) => (aimed(ads, braced) ? r.flint?.wander ?? 0 : hip(r, g, ads)) + heat;
/** Where a bipod's legs can go on something in front of you: this far ahead of the eye, and the top they stand on this far below it, low enough to look over and high enough not to be the floor you're stood on. */
const LEGS = [0.3, 0.45, 0.6, 0.75, 0.9], SILL = { over: 0.08, under: 1, /** above your feet, so a step or a kerb isn't one */ up: 0.4 };
/** Metres to either side of the barrel a leg can still find the end of a wall. */
const SPLAY = [0, -0.18, 0.18];
const DOWN = new THREE.Vector3(0, -1, 0);
/** Whether there's a ledge, a sill or a crate top in front of `eye` to set a bipod down on, looking along `look`, standing at height `feet`. */
export function ledged(walls: { cast(o: THREE.Vector3, d: THREE.Vector3, far: number): { distance: number } | null }, eye: THREE.Vector3, look: THREE.Vector3, feet: number) {
  const flat = new THREE.Vector3(look.x, 0, look.z); if (flat.lengthSq() < 1e-6) return false; flat.normalize();
  const clear = walls.cast(eye, flat, LEGS.at(-1)!)?.distance ?? Infinity;
  const side = new THREE.Vector3(-flat.z, 0, flat.x);
  return LEGS.some((d) => clear >= d && SPLAY.some((w) => { const top = walls.cast(eye.clone().addScaledVector(flat, d).addScaledVector(side, w), DOWN, SILL.under); return !!top && top.distance > SILL.over && eye.y - top.distance > feet + SILL.up; }));
}
/** Whether a bipod is down, for players and bots alike: on the ground and nearly still, and crouched or resting it on a ledge in front (`ledge` is only asked when it matters). */
export const bracing = (r: Pick<Rifle, "bipod">, g: Gait, low: boolean, ledge: () => boolean) => !!r.bipod && !g.airborne && !g.sliding && g.speed < 0.7 && (low || ledge());
/** How much a round kicks somebody with a bipod down, or not. Braced, the ground takes nearly all of one round's kick; a planted automatic only steadies, so a spray still has to be pulled down. */
export const kickOf = (r: Rifle, braced: boolean) => r.kick * (!braced ? 1 : r.auto ? 0.35 : 0.05);
/** Radians a raised sight drifts about, `e` of the way up, moving at `speed`. Open sights barely do and a bipod holds it still. */
export const swayOf = (r: Rifle, e: number, speed: number) => (r.scope === "none" || r.bipod ? 0 : (picture(r) ? 1 : 0.4) * e * (0.35 + Math.min(1, speed / 6) * 0.5) * 0.0021);
/** Where a sway of `k` has the sight at time `t`: up, and round to the left. */
export const swayed = (k: number, t: number) => ({ up: (Math.sin(t * 1.13) + Math.sin(t * 2.31) * 0.4) * k, left: (Math.cos(t * 0.83) + Math.sin(t * 1.71) * 0.4) * k });
/** Turns `d` somewhere within `wide` degrees of itself, anywhere in that circle alike. */
export function scatter(d: THREE.Vector3, wide: number, rand: () => number = Math.random) {
  if (wide <= 0) return d; const s = THREE.MathUtils.degToRad(wide), a = rand() * 6.28, k = Math.sqrt(rand()) * s, x = new THREE.Vector3().crossVectors(d, new THREE.Vector3(0, 1, 0)).normalize(), y = new THREE.Vector3().crossVectors(x, d);
  return d.addScaledVector(x, Math.cos(a) * k).addScaledVector(y, Math.sin(a) * k).normalize();
}
/** Tilts `d` up by as much as the barrel is tilted to be true where the sights are zeroed. `right` is the shooter's right. */
export const zeroed = (d: THREE.Vector3, right: THREE.Vector3, r: Flight) => d.addScaledVector(new THREE.Vector3().crossVectors(right, d), zeroLift(r)).normalize();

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
