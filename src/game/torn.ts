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
/** How often each thread is pulled back to its length in one step. More is stiffer. */
const PULLS = 5;
/** How far it goes back toward the wall behind it, in metres, how much of its slide along the wall that costs for each step, and how hard it settles back against the wall, in m/s². */
const BACK = 0.02, RUBS = 0.012, LEANS = 0.3;

/** Which knots a thread runs between, and how firmly it keeps its length: the weave, across it, and over two squares so that it doesn't crumple to a point. Woven cloth hardly minds being pulled askew, which is what lets it gather in folds under one corner instead of hanging there like a board. */
const THREADS: readonly (readonly [a: number, b: number, firm: number])[] = (() => {
  const all: [number, number, number][] = [], at = (i: number, j: number) => j * ROW + i, tie = (i: number, j: number, u: number, v: number, firm: number) => { if (i + u >= 0 && i + u < ROW && j + v < ROW) all.push([at(i, j), at(i + u, j + v), firm]); };
  for (let j = 0; j < ROW; j++) for (let i = 0; i < ROW; i++) { tie(i, j, 1, 0, 1); tie(i, j, 0, 1, 1); tie(i, j, 1, 1, 0.005); tie(i, j, -1, 1, 0.005); tie(i, j, 2, 0, 0.02); tie(i, j, 0, 2, 0.02); }
  return all;
})();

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
  private was = new Float32Array(KNOTS * 3); private long = new Float32Array(THREADS.length); private steps = 0;
  /** @param loose the corner of the edge that comes off: 0 for the first one, 1 for the second */
  constructor(private sheet: Sheet, readonly loose: 0 | 1, point: THREE.Vector3, push: THREE.Vector3) {
    const { knots, was, long } = this, { corners, out } = sheet, wide = P.fromArray(corners[0]).distanceTo(Q.fromArray(corners[1])), /* clips keep a hit to the millimetre, and this has to come out alike from both */ even = (v: number) => Math.round(v * 50) / 50, hit = new THREE.Vector3(even(point.x), even(point.y), even(point.z)), hard = new THREE.Vector3(even(push.x), even(push.y), even(push.z)).multiplyScalar(9).clampLength(0, 4);
    for (let j = 0; j < ROW; j++) for (let i = 0; i < ROW; i++) {
      const o = (j * ROW + i) * 3, p = hangs(sheet, i / SQUARES, j / SQUARES, P), near = Math.exp(-((p.distanceTo(hit) / (wide * 0.45)) ** 2)), v = Q.copy(hard).multiplyScalar(near);
      // what was pulled tight springs away from the wall as it lets go, and never quite evenly
      if (out) v.addScaledVector(R.fromArray(out), near * 1.6 + 0.25 * Math.sin(i * 1.9 + j * 0.8));
      p.toArray(knots, o); p.addScaledVector(v, -STEP).toArray(was, o);
    }
    THREADS.forEach(([a, b], n) => { long[n] = Math.hypot(knots[a * 3]! - knots[b * 3]!, knots[a * 3 + 1]! - knots[b * 3 + 1]!, knots[a * 3 + 2]! - knots[b * 3 + 2]!); });
  }
  /** Works it out up to `secs` after the hit. */
  to(secs: number) { this.age = secs; for (const n = Math.floor(Math.min(secs, SETTLES) / STEP); this.steps < n; this.steps++) this.step(this.steps * STEP); }
  /** How many knots of the edge still hold, counting from the corner that never lets go. */
  private held(t: number) { return Math.max(1, Math.ceil(SQUARES * (1 - (t - GIVES) / RIPS))); }
  private step(t: number) {
    const { knots, was, long, loose, sheet: { corners: [a], out } } = this, held = this.held(t), calm = THREE.MathUtils.smoothstep(t, CALMS, SETTLES), keeps = Math.exp(-(SLOWS + STILL * calm) * STEP), fall = G * STEP * STEP, lean = LEANS * STEP * STEP, fixed = (n: number) => n < ROW && (loose ? n : SQUARES - n) < held;
    for (let n = 0; n < KNOTS; n++) { if (fixed(n)) continue; for (let c = 0, o = n * 3; c < 3; c++, o++) { const x = knots[o]!; knots[o] = x + (x - was[o]!) * keeps - (c === 1 ? fall : 0) - (out ? out[c]! * lean : 0); was[o] = x; } }
    for (let k = 0; k < PULLS; k++) {
      for (let n = 0; n < THREADS.length; n++) {
        const [i, j, firm] = THREADS[n]!, p = i * 3, q = j * 3, x = knots[q]! - knots[p]!, y = knots[q + 1]! - knots[p + 1]!, z = knots[q + 2]! - knots[p + 2]!, d = Math.sqrt(x * x + y * y + z * z), pull = d ? ((d - long[n]!) / d) * firm : 0, fi = fixed(i), fj = fixed(j); if (fi && fj) continue;
        const l = fi ? 0 : fj ? pull : pull / 2, r = fj ? 0 : fi ? pull : pull / 2; knots[p] = knots[p]! + x * l; knots[p + 1] = knots[p + 1]! + y * l; knots[p + 2] = knots[p + 2]! + z * l; knots[q] = knots[q]! - x * r; knots[q + 1] = knots[q + 1]! - y * r; knots[q + 2] = knots[q + 2]! - z * r;
      }
      if (out) for (let o = 0; o < KNOTS * 3; o += 3) { const into = (knots[o]! - a[0]) * out[0] + (knots[o + 1]! - a[1]) * out[1] + (knots[o + 2]! - a[2]) * out[2] + BACK; if (into < 0) for (let c = 0; c < 3; c++) { knots[o + c] = knots[o + c]! - into * out[c]!; was[o + c] = was[o + c]! + (knots[o + c]! - was[o + c]!) * RUBS; } }
    }
  }
}
const P = new THREE.Vector3(), Q = new THREE.Vector3(), R = new THREE.Vector3();
