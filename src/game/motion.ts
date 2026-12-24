import * as THREE from "three";

/** How a move spends its time. `IN` gathers speed and stops dead, the way something slammed does; `OUT` starts fast and eases off; `IO` does both; `PAST` goes a little too far and comes back. */
export type Ease = (u: number) => number;
export const LINE: Ease = (u) => u, IN: Ease = (u) => u * u * u, OUT: Ease = (u) => 1 - (1 - u) ** 3, IO: Ease = (u) => u * u * u * (u * (u * 6 - 15) + 10), PAST: Ease = (u) => 1 + 2.4 * (u - 1) ** 3 + 1.4 * (u - 1) ** 2;
export const clamp = THREE.MathUtils.clamp;
/** 0 before `a`, 1 after `b`. */
export const seg = (t: number, a: number, b: number, ease: Ease = IO) => ease(clamp((t - a) / (b - a), 0, 1));
/** When, the numbers wanted by then, and how to get there from the one before. */
export type Key = readonly [at: number, to: readonly number[], ease?: Ease];
/** A few numbers moving together through a list of moments. */
export type Track = (t: number) => number[];
export const track = (...keys: Key[]): Track => (t) => {
  let i = keys.findIndex((k) => t < k[0]); if (i < 0) i = keys.length; if (!i) return [...keys[0]![1]]; if (i === keys.length) return [...keys[i - 1]![1]];
  const [a, from] = keys[i - 1]!, [b, to, ease = IO] = keys[i]!, u = ease((t - a) / (b - a)); return from.map((v, n) => v + (to[n]! - v) * u);
};

/** Critically damped or a little under, stepped finely enough not to care about the frame rate. */
export class Spring {
  readonly x = new THREE.Vector3(); private d = new THREE.Vector3(); constructor(private k: number, private c: number) {}
  push(x: number, y: number, z: number) { this.d.x += x; this.d.y += y; this.d.z += z; }
  rest() { this.x.set(0, 0, 0); this.d.set(0, 0, 0); }
  step(dt: number, x = 0, y = 0, z = 0) { const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n, fade = Math.exp(-this.c * h), { x: at, d, k } = this; for (let i = 0; i < n; i++) { d.x = (d.x + (x - at.x) * k * h) * fade; d.y = (d.y + (y - at.y) * k * h) * fade; d.z = (d.z + (z - at.z) * k * h) * fade; at.addScaledVector(d, h); } return at; }
}
/** One number that goes where it's told without a corner anywhere on the way, `w` times a second or so. */
export class Glide { v = 0; private d = 0; constructor(private w: number) {} step(dt: number, to: number) { const { w } = this, e = Math.exp(-w * dt), x = this.v - to, j = (this.d + w * x) * dt; this.d = (this.d - w * j) * e; return (this.v = to + (x + j) * e); } set(v: number) { this.v = v; this.d = 0; } }

/** Hides the join when one motion takes over from another. At a `cut` it notes how far the new one is from what was on screen and how fast that was going, and lets the difference die away. */
export class Settle {
  readonly out: Float64Array; private off: Float64Array; private d: Float64Array; private prev: Float64Array; private was = 0; private fresh = true;
  /** `quats` says where four numbers in a row are a turn */
  constructor(n: number, private w: number, private quats: number[] = []) { this.out = new Float64Array(n); this.off = new Float64Array(n); this.d = new Float64Array(n); this.prev = new Float64Array(n); }
  /** The next one starts clean, from wherever it says. */
  reset() { this.fresh = true; }
  step(dt: number, to: ArrayLike<number>, cut: boolean): Float64Array {
    const { out, off, d, prev, w } = this, n = out.length, h = Math.max(dt, 1e-4), e = Math.exp(-w * dt);
    if (this.fresh) { this.fresh = false; this.was = 0; for (let i = 0; i < n; i++) { out[i] = prev[i] = to[i]!; off[i] = d[i] = 0; } return out; }
    if (cut) for (let i = 0; i < n; i++) { off[i] = out[i]! - to[i]!; d[i] = this.was ? clamp((out[i]! - prev[i]!) / this.was, -8, 8) * 0.5 : 0; }
    // a turn and its opposite numbers are the same turn, and the near one is the way to go
    if (cut) for (const q of this.quats) { let dot = 0; for (let i = q; i < q + 4; i++) dot += out[i]! * to[i]!; if (dot < 0) for (let i = q; i < q + 4; i++) off[i] = -out[i]! - to[i]!; }
    for (let i = 0; i < n; i++) { const j = (d[i]! + w * off[i]!) * dt; d[i] = (d[i]! - w * j) * e; off[i] = (off[i]! + j) * e; prev[i] = out[i]!; out[i] = to[i]! + off[i]!; }
    for (const q of this.quats) { const l = Math.hypot(out[q]!, out[q + 1]!, out[q + 2]!, out[q + 3]!) || 1; for (let i = q; i < q + 4; i++) out[i] = out[i]! / l; }
    this.was = h; return out;
  }
}
