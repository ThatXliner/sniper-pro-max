import * as THREE from "three";
import type { Nav } from "./nav";

/** Cells worked out in one go. The whole map takes a few of these, so no frame has to do it all. */
const GULP = 6000;
/** Cells a body looks ahead along its way for somewhere it can walk straight to, farthest first. */
const AHEAD = [20, 12, 7, 4, 2] as const;

/** Metres up or down from one cell to the next that make it a stair and not a slope. */
const STEP = 0.3;

/** Metres the place of last resort counts as behind the others. */
const FAR = 400;

/** The way from everywhere to the nearest of a few places, worked out once and shared by everybody going there, however many they are. */
export class Flow {
  /** metres still to go from each cell, and the next cell on the way. The pair being read, and the pair being worked out */
  private far: Float32Array; private next: Int32Array; private far2: Float32Array; private next2: Int32Array; private done: Uint8Array;
  private hf = new Float32Array(4096); private hi = new Int32Array(4096); private n = 0;
  /** what the way being read leads to, and what the one being worked out will */ private to: number[] = []; private due: number[] | null = null; private key = NaN; private dueKey = NaN; private ready = false;
  /** Whether there's a way worked out to go by. */
  get set() { return this.ready; }
  constructor(private nav: Nav, private toll: (x: number, z: number, y: number) => number) { const N = nav.size; this.far = new Float32Array(N).fill(Infinity); this.next = new Int32Array(N).fill(-1); this.far2 = new Float32Array(N); this.next2 = new Int32Array(N); this.done = new Uint8Array(N); }

  /** Where everybody is going now, and a number that changes when the ways there do, as when a gate falls. */
  /** @param last where anybody goes who can't get to any of those: it counts as `FAR` metres behind them
   * @param wait the very first time is spread out too, for whoever has another way to go by until then
   * @returns whether there was anything to work out */
  aim(goals: readonly THREE.Vector3[], last: THREE.Vector3, key: number, wait = false): boolean {
    const to = [this.nav.nearest(last), ...goals.map((g) => this.nav.nearest(g))]; if (to[0]! < 0) return false;
    const same = (a: readonly number[] | null) => !!a && a.length === to.length && a.every((i, k) => i === to[k]);
    // one that's half worked out is finished first, or somebody who never stops running would never be found
    if (!this.due && !(same(this.to) && key === this.key)) this.begin(to, key);
    if (!this.due) return false; this.grow(this.ready || wait ? GULP : Infinity); return true;
  }
  private begin(to: number[], key: number) { this.due = to; this.dueKey = key; this.far2.fill(Infinity); this.next2.fill(-1); this.done.fill(0); this.n = 0; to.forEach((i, k) => { if (i < 0) return; const f = k ? 0 : FAR; if (f >= this.far2[i]!) return; this.far2[i] = f; this.push(f, i); }); }
  private push(f: number, i: number) { if (this.n === this.hf.length) { const F = new Float32Array(this.n * 2), I = new Int32Array(this.n * 2); F.set(this.hf); I.set(this.hi); this.hf = F; this.hi = I; } const { hf, hi } = this; let c = this.n++; while (c > 0) { const p = (c - 1) >> 1; if (hf[p]! <= f) break; hf[c] = hf[p]!; hi[c] = hi[p]!; c = p; } hf[c] = f; hi[c] = i; }
  private pop() { const { hf, hi } = this, r = hi[0]!, lf = hf[--this.n]!, li = hi[this.n]!, n = this.n; if (n) { let c = 0; for (;;) { let k = c * 2 + 1; if (k >= n) break; if (k + 1 < n && hf[k + 1]! < hf[k]!) k++; if (hf[k]! >= lf) break; hf[c] = hf[k]!; hi[c] = hi[k]!; c = k; } hf[c] = lf; hi[c] = li; } return r; }
  private grow(most: number) {
    const { nav, far2: far, next2: next, done } = this;
    for (let took = 0; this.n && took < most; ) {
      const i = this.pop(); if (done[i]) continue; done[i] = 1; took++; const into = nav.cost[i]! * this.toll(nav.x[i]!, nav.z[i]!, nav.y[i]!);
      for (let di = 0; di < 8; di++) { const j = nav.links[i * 8 + di]!; if (j < 0 || done[j]) continue; const f = far[i]! + nav.cell * (di < 4 ? 1 : 1.414) * into; if (f < far[j]! - 1e-4) { far[j] = f; next[j] = i; this.push(f, j); } }
    }
    if (this.n) return;
    [this.far, this.far2] = [this.far2, this.far]; [this.next, this.next2] = [this.next2, this.next]; this.to = this.due!; this.key = this.dueKey; this.due = null; this.ready = true;
  }
  /** Metres to go from a cell, with a standing defence in the way counting for more than it measures. */
  left(cell: number) { return cell < 0 ? Infinity : this.far[cell]!; }
  /** The very next cell on the way, for one that can't find its feet going straight. */
  step(cell: number, out: THREE.Vector3) { const j = this.next[cell]!; if (j === undefined || j < 0) return false; out.set(this.nav.x[j]!, this.nav.y[j]!, this.nav.z[j]!); return true; }
  /** Whether the way goes up or down steps from here, within the next few cells. */
  steep(cell: number) { for (let i = cell, n = 0; n < 3; n++) { const j = this.next[i]!; if (j === undefined || j < 0) return false; if (Math.abs(this.nav.y[j]! - this.nav.y[i]!) > STEP) return true; i = j; } return false; }
  /** Somewhere ahead on the way that can be walked straight to from `cell`, `side` metres to one side of it where there's room. False when there's nowhere farther to go. */
  ahead(cell: number, side: number, out: THREE.Vector3): boolean {
    const { nav, next } = this; let i = cell, n = 0, first = -1; const seen = SEEN; seen.fill(-1);
    for (; n < AHEAD[0]; n++) { const j = next[i]!; if (j < 0) break; i = j; if (!n) first = j; seen[n] = j; }
    if (first < 0) { if (cell >= 0) out.set(nav.x[cell]!, nav.y[cell]!, nav.z[cell]!); return false; }
    let to = first; for (const k of AHEAD) { const j = seen[Math.min(k, n) - 1]!; if (j >= 0 && nav.straight(cell, j)) { to = j; break; } }
    const x = nav.x[to]!, y = nav.y[to]!, z = nav.z[to]!, dx = x - nav.x[cell]!, dz = z - nav.z[cell]!, L = Math.hypot(dx, dz);
    // everybody keeps to a side of their own, or a crowd would walk in a line
    if (L > 1.5) for (const k of [1, 0.5]) { const c = nav.at(x - (dz / L) * side * k, y, z + (dx / L) * side * k); if (c >= 0 && this.far[c]! < Infinity && nav.straight(cell, c)) { out.set(nav.x[c]!, nav.y[c]!, nav.z[c]!); return true; } }
    out.set(x, y, z); return true;
  }
}
const SEEN = new Int32Array(AHEAD[0]);
