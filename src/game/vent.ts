import * as THREE from "three";
import type { Fx } from "./fx";

/** Below this share of a full throw there's no gas worth showing. */
const NONE = 0.06;
/** Particles in the puff off the harness, and drifting past the edges of your view, for a full throw. */
const PUFF = 30, EDGE = 20;
/** Seconds the jet keeps venting behind you for a full throw, metres between the puffs of its stream, seconds between the pieces of vapour trail it leaves, and how long a piece hangs in the air. */
const JET = 0.45, SPACE = 0.24, EVERY = 0.03, HANG = 1;
/** The harness, above your feet. */
const HIPS = 0.95;
const GAS = 0xf1f3f3, THIN = 0xe2e4e4;

const S1 = new THREE.Vector3(), S2 = new THREE.Vector3(), S3 = new THREE.Vector3(), S4 = new THREE.Vector3();
/** One set of particle settings, refilled for each particle: `emit` copies what it's given. */
const O = { pos: S1, vel: S2, color: GAS, life: 1, size: 0.12, grow: 1, alpha: 0.35, drag: 4, grav: -0.3 };
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const jitter = (v: THREE.Vector3, s: number) => v.set(rand(-s, s), rand(-s, s), rand(-s, s));

/** The harness letting its gas go when you let go of the rope early: a puff off the hips, a jet that trails you for a moment, all as big as the throw. Everything goes through `Fx`, so a clip shows it too. */
export class Vent {
  /** seconds of jet left */ private left = 0; private k = 0; private gap = 0; /** metres to go before the next puff */ private owed = 0; private from = new THREE.Vector3(); private tail = new THREE.Vector3();
  constructor(private fx: Fx) {}

  /** `k` is how hard letting go threw you, 0 to 1; `feet` and `vel` are where you are and how you're moving now. With `eyes`, it's you looking: some of the gas goes by at the edges of your view. False when the throw was too small to vent anything. */
  burst(k: number, feet: THREE.Vector3, vel: THREE.Vector3, eyes?: THREE.Camera) {
    if (k < NONE) return false; const hips = S3.copy(feet).setY(feet.y + HIPS), back = S4.copy(vel).negate(); if (back.lengthSq() < 1e-4) back.set(0, -1, 0); back.normalize();
    // a cone of it out the back of the harness and a ring of it round your waist, both carried along with you at first, so it streams off you rather than being left in a lump
    const n = Math.round(PUFF * k), cone = Math.round(n * 0.6);
    for (let i = 0; i < n; i++) {
      if (i < cone) { S1.copy(hips).addScaledVector(back, rand(0.05, 0.3)).add(jitter(S2, 0.1)); jitter(S2, 1.2).addScaledVector(back, rand(3, 8) * (0.4 + 0.6 * k)); }
      else { const a = Math.random() * Math.PI * 2; S2.set(Math.cos(a), 0, Math.sin(a)).projectOnPlane(back).normalize(); S1.copy(hips).addScaledVector(S2, 0.25); S2.multiplyScalar(rand(2, 4.5) * (0.5 + 0.5 * k)).addScaledVector(back, 1); }
      S2.addScaledVector(vel, rand(0.5, 0.9)).y += 0.3; this.put(i % 3 ? GAS : THIN, rand(0.5, 0.85), rand(0.14, 0.2), 0.5 + 0.8 * k, rand(0.45, 0.6), 3.5, -0.25);
    }
    // past your shoulders and away behind you, from chest height so nobody else sees it round your head: it starts just inside the edges of your view and rides along nearly as fast as you, so it slides out of view rather than vanishing
    if (eyes) for (let i = 0, m = Math.round(EDGE * k); i < m; i++) {
      // never nearer the middle than 28 degrees off it, so the crosshair stays clear
      const side = i % 2 ? 1 : -1, ahead = rand(0.6, 1.3); S1.set(side * ahead * rand(0.55, 0.95), rand(-0.7, -0.3), -ahead).applyMatrix4(eyes.matrixWorld);
      S2.set(side * rand(0.6, 1.4), rand(-0.4, 0.1), 1).normalize().transformDirection(eyes.matrixWorld).multiplyScalar(rand(1.5, 3)).addScaledVector(vel, rand(0.95, 1));
      this.put(i % 3 ? GAS : THIN, rand(0.4, 0.6), rand(0.14, 0.24), 0.8, rand(0.55, 0.75), 0.3, 0);
    }
    this.k = k; this.left = JET * k; this.gap = this.owed = 0; this.from.copy(hips); this.tail.copy(hips); return true;
  }

  /** Keeps the jet going behind you while it lasts: one unbroken stream of gas back along the way you went, however far a frame takes you. */
  update(dt: number, feet: THREE.Vector3) {
    if (this.left <= 0) return; this.left -= dt; const hips = S3.copy(feet).setY(feet.y + HIPS), d = hips.distanceTo(this.from);
    // nobody flies this far in a frame: you were put somewhere else
    if (d > 3) { this.left = 0; return; }
    const fade = Math.max(0, this.left / (JET * this.k)), back = S4.subVectors(this.from, hips).divideScalar(d || 1);
    for (; this.owed < d; this.owed += SPACE) {
      S1.copy(this.from).addScaledVector(back, -this.owed).add(jitter(S2, 0.06)); jitter(S2, 0.45).addScaledVector(back, rand(1, 3)).y += 0.2;
      this.put(this.owed % 2 < 1 ? GAS : THIN, rand(0.8, 1.1), rand(0.09, 0.13), 0.25 + 0.35 * this.k, (0.2 + 0.3 * fade) * (0.5 + 0.5 * this.k), 2.5, -0.2);
    }
    this.owed -= d; this.from.copy(hips);
    this.gap -= dt; if (this.gap > 0) return; this.gap = EVERY; this.fx.trail(this.tail, hips, THIN, 0.12 + 0.18 * this.k, HANG, true, (0.25 + 0.25 * fade) * this.k); this.tail.copy(hips);
  }

  private put(color: number, life: number, size: number, grow: number, alpha: number, drag: number, grav: number) { O.color = color; O.life = life; O.size = size; O.grow = grow; O.alpha = alpha; O.drag = drag; O.grav = grav; this.fx.emit(O); }
}
