import * as THREE from "three";
import type { Sheet } from "../world/kit";

/** Squares the cloth is worked out in, along the edge it hangs from and down it, as many as `k.drape` draws it with. */
export const SQUARES = 8;
const ROW = SQUARES + 1, KNOTS = ROW * ROW, STEP = 1 / 120, G = 9.81;
/** Seconds until the first of the edge gives way, and from there until only the last corner holds. */
const GIVES = 0.02, RIPS = 0.42;
/** Seconds until it hangs still, how fast it loses its swing, for each second, and from when on it loses the rest of it. */
export const SETTLES = 7;
const SLOWS = 0.45, CALMS = 4.2, STILL = 6;
/** How often each thread of the weave is pulled back to its length in one step. More is stiffer. */
const PULLS = 5;
/** How far it goes back toward the wall behind it, in metres, how much of its slide along the wall that costs for each step, and how hard it settles back against the wall, in m/s². */
const BACK = 0.02, RUBS = 0.012, LEANS = 0.3;

/** Which knots a thread runs between, and how firmly it keeps its length: the weave, across it, and over two squares so that it doesn't crumple to a point. Woven cloth hardly minds being pulled askew, which is what lets it gather in folds under one corner instead of hanging there like a board. */
const ENDS: readonly [from: Uint8Array, to: Uint8Array, firm: Float64Array] = (() => {
  const all: [number, number, number][] = [], at = (i: number, j: number) => j * ROW + i, tie = (i: number, j: number, u: number, v: number, firm: number) => { if (i + u >= 0 && i + u < ROW && j + v < ROW) all.push([at(i, j), at(i + u, j + v), firm]); };
  for (let j = 0; j < ROW; j++) for (let i = 0; i < ROW; i++) { tie(i, j, 1, 0, 1); tie(i, j, 0, 1, 1); }
  for (let j = 0; j < ROW; j++) for (let i = 0; i < ROW; i++) { tie(i, j, 1, 1, 0.025); tie(i, j, -1, 1, 0.025); tie(i, j, 2, 0, 0.1); tie(i, j, 0, 2, 0.1); }
  return [Uint8Array.from(all, (t) => t[0]), Uint8Array.from(all, (t) => t[1]), Float64Array.from(all, (t) => t[2])];
})();
/** How many of those are the weave itself, which come first. The rest are so soft that once a step does. */
const WEAVE = 2 * SQUARES * ROW;
/** 1 for a knot that's still held up, for the step being worked out. */
const HELD = new Uint8Array(KNOTS);

/** Where a spot on the cloth is while all of it still hangs: `u` from the first corner of the edge that's held to the second, and `v` down from there. */
export function hangs({ corners: [a, b, c, d] }: Sheet, u: number, v: number, out: THREE.Vector3) { const at = (k: 0 | 1 | 2) => (a[k] + (b[k] - a[k]) * u) * (1 - v) + (d[k] + (c[k] - d[k]) * u) * v; return out.set(at(0), at(1), at(2)); }
/** Which end of its edge a hit tears loose: the nearer one, or the only one that may. */
export function tearsAt({ corners: [a, b], only }: Sheet, point: THREE.Vector3): 0 | 1 { return only ?? (point.distanceToSquared(P.fromArray(a)) <= point.distanceToSquared(Q.fromArray(b)) ? 0 : 1); }

/**
 * Cloth that has torn loose at one corner of the edge it hung from. The edge rips from there along to the other corner, which holds, and the cloth drops, swings under it and hangs still, `SETTLES` seconds later.
 * It goes in steps of its own from the moment it was hit, so it comes out the same on every screen and in every clip, however fast they run. Nothing is worked out once it hangs still.
 */
export class Torn {
  /** where each knot is, row by row from the edge that was held */ readonly knots = new Float32Array(KNOTS * 3); /** seconds it has been worked out for */ age = 0;
  private was = new Float32Array(KNOTS * 3); private long = new Float64Array(ENDS[0].length); private steps = 0;
  /** @param loose the corner of the edge that comes off: 0 for the first one, 1 for the second */
  constructor(private sheet: Sheet, readonly loose: 0 | 1, point: THREE.Vector3, push: THREE.Vector3) {
    const { knots, was, long } = this, { corners, out } = sheet, wide = P.fromArray(corners[0]).distanceTo(Q.fromArray(corners[1])), /* clips keep a hit to the millimetre, and this has to come out alike from both */ even = (v: number) => Math.round(v * 50) / 50, hit = new THREE.Vector3(even(point.x), even(point.y), even(point.z)), hard = new THREE.Vector3(even(push.x), even(push.y), even(push.z)).multiplyScalar(9).clampLength(0, 4);
    for (let j = 0; j < ROW; j++) for (let i = 0; i < ROW; i++) {
      const o = (j * ROW + i) * 3, p = hangs(sheet, i / SQUARES, j / SQUARES, P), near = Math.exp(-((p.distanceTo(hit) / (wide * 0.45)) ** 2)), v = Q.copy(hard).multiplyScalar(near);
      // what was pulled tight springs away from the wall as it lets go, and never quite evenly
      if (out) v.addScaledVector(R.fromArray(out), near * 1.6 + 0.25 * Math.sin(i * 1.9 + j * 0.8));
      p.toArray(knots, o); p.addScaledVector(v, -STEP).toArray(was, o);
    }
    long.forEach((_, n) => { const a = ENDS[0][n]!, b = ENDS[1][n]!; long[n] = Math.hypot(knots[a * 3]! - knots[b * 3]!, knots[a * 3 + 1]! - knots[b * 3 + 1]!, knots[a * 3 + 2]! - knots[b * 3 + 2]!); });
  }
  /** Works it out up to `secs` after the hit. */
  to(secs: number) { this.age = secs; for (const n = Math.floor(Math.min(secs, SETTLES) / STEP); this.steps < n; this.steps++) this.step(this.steps * STEP); }
  /** How many knots of the edge still hold, counting from the corner that never lets go. */
  private held(t: number) { return Math.max(1, Math.ceil(SQUARES * (1 - (t - GIVES) / RIPS))); }
  private step(t: number) {
    const { knots, was, long, loose, sheet: { corners: [a], out } } = this, held = this.held(t), calm = THREE.MathUtils.smoothstep(t, CALMS, SETTLES), keeps = Math.exp(-(SLOWS + STILL * calm) * STEP), fall = G * STEP * STEP, lean = LEANS * STEP * STEP, [from, to, firm] = ENDS, X = out?.[0] ?? 0, Y = out?.[1] ?? 0, Z = out?.[2] ?? 0, wall = a[0] * X + a[1] * Y + a[2] * Z - BACK;
    for (let n = 0, o = 0; n < KNOTS; n++, o += 3) { HELD[n] = +(n < ROW && (loose ? n : SQUARES - n) < held); if (HELD[n]) continue; const x = knots[o]!, y = knots[o + 1]!, z = knots[o + 2]!; knots[o] = x + (x - was[o]!) * keeps - X * lean; knots[o + 1] = y + (y - was[o + 1]!) * keeps - fall - Y * lean; knots[o + 2] = z + (z - was[o + 2]!) * keeps - Z * lean; was[o] = x; was[o + 1] = y; was[o + 2] = z; }
    for (let k = 0; k < PULLS; k++) {
      for (let n = 0, all = k ? WEAVE : long.length; n < all; n++) {
        const i = from[n]!, j = to[n]!, l = HELD[i] ? 0 : HELD[j] ? 1 : 0.5, r = HELD[j] ? 0 : 1 - l; if (!l && !r) continue; const p = i * 3, q = j * 3, x = knots[q]! - knots[p]!, y = knots[q + 1]! - knots[p + 1]!, z = knots[q + 2]! - knots[p + 2]!, d = Math.sqrt(x * x + y * y + z * z), pull = d ? (1 - long[n]! / d) * firm[n]! : 0, near = pull * l, far = pull * r;
        knots[p]! += x * near; knots[p + 1]! += y * near; knots[p + 2]! += z * near; knots[q]! -= x * far; knots[q + 1]! -= y * far; knots[q + 2]! -= z * far;
      }
      if (out) for (let o = 0; o < KNOTS * 3; o += 3) { const x = knots[o]!, y = knots[o + 1]!, z = knots[o + 2]!, into = x * X + y * Y + z * Z - wall; if (into >= 0) continue; knots[o] = x - into * X; knots[o + 1] = y - into * Y; knots[o + 2] = z - into * Z; was[o]! += (knots[o]! - was[o]!) * RUBS; was[o + 1]! += (knots[o + 1]! - was[o + 1]!) * RUBS; was[o + 2]! += (knots[o + 2]! - was[o + 2]!) * RUBS; }
    }
  }
}
const P = new THREE.Vector3(), Q = new THREE.Vector3(), R = new THREE.Vector3();
