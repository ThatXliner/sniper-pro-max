import * as THREE from "three";
import type { Collision } from "../engine/world";
import type { MapDef } from "../world/kit";
import type { Leaps, Way } from "./links";

/** Metres between cells on an ordinary map, the highest ground worth walking on there, and the least room to stand up in. */
const CELL = 0.5, ROOF = 6, HEAD = 1.75;
/** The most a body steps up in half a metre. */
const RISE = 0.42;
const NONE: readonly number[] = [];
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const;

/** Walkable cells sampled straight from the collision mesh, so maps need no hand-made navmesh. */
export class Nav {
  x: number[] = []; y: number[] = []; z: number[] = [];
  private col = new Map<number, number[]>();
  /** the eight cells that can be stepped to from each, or -1, and how much worse than open floor each is to walk on */ readonly links: Int32Array; readonly cost: Float32Array;
  private g: Float32Array; private from: Int32Array; private stamp: Int32Array; /** the search that last finished with a cell */ private done: Int32Array; private run = 0; private hf = new Float64Array(1024); private hi = new Int32Array(1024); private memo?: { h: Float64Array; hAt: Int32Array; toll: Float64Array; tollAt: Int32Array };
  private nx: number; private min: THREE.Vector3; /** metres between cells */ readonly cell: number;
  constructor(private world: Collision, { bounds, wide }: Pick<MapDef, "bounds" | "wide">) {
    const CELL = this.cell = wide?.cell ?? 0.5, roof = wide?.roof ?? ROOF, min = this.min = new THREE.Vector3(...bounds.min), max = new THREE.Vector3(...bounds.max);
    this.nx = Math.ceil((max.x - min.x) / CELL) + 2;
    const nz = Math.ceil((max.z - min.z) / CELL), floor = Math.min(-1, min.y + 1), down = new THREE.Vector3(0, -1, 0), up = new THREE.Vector3(0, 1, 0), o = new THREE.Vector3(), d = new THREE.Vector3();
    const space = new THREE.Box3(), ring = Array.from({ length: 8 }, (_, i) => new THREE.Vector3(Math.cos((i * Math.PI) / 4), 0, Math.sin((i * Math.PI) / 4)));
    for (let iz = 0; iz < nz; iz++) for (let ix = 0; ix < this.nx - 2; ix++) {
      const px = min.x + (ix + 0.5) * CELL, pz = min.z + (iz + 0.5) * CELL;
      let top = max.y - 0.5;
      for (let layer = 0; layer < 24; layer++) {
        o.set(px, top, pz);
        const h = world.cast(o, down, top - floor); if (!h) break;
        top = h.point.y - 0.05;
        if (h.normal.y < 0.7 || h.point.y > roof) continue;
        o.set(px, h.point.y + 0.05, pz); if (world.cast(o, up, HEAD)) continue;
        // most of a map is open, and one look at the whole space is much quicker than sixteen rays
        let ok = true; space.min.set(px - 0.35, h.point.y + 0.44, pz - 0.35); space.max.set(px + 0.35, h.point.y + 1.21, pz + 0.35);
        if (!world.empty(space)) for (const lift of [0.45, 1.2]) { o.set(px, h.point.y + lift, pz); for (const r of ring) if (world.cast(o, d.copy(r), 0.34)) { ok = false; break; } if (!ok) break; }
        if (!ok) continue;
        const i = this.x.length; this.x.push(px); this.y.push(h.point.y); this.z.push(pz);
        const k = iz * this.nx + ix, c = this.col.get(k); if (c) c.push(i); else this.col.set(k, [i]);
      }
    }
    const n = this.x.length; this.links = new Int32Array(n * 8).fill(-1); this.cost = new Float32Array(n);
    this.col.forEach((cells, k) => { const ix = k % this.nx, iz = Math.floor(k / this.nx);
      for (const i of cells) { let open = 0; DIRS.forEach(([dx, dz], di) => { for (const j of this.col.get((iz + dz) * this.nx + ix + dx) ?? []) if (CELL > 0.5 && j < i ? /* asked already, from the other end */ this.links[j * 8 + (di < 4 ? di ^ 1 : 11 - di)] === i : this.step(i, j, RISE * Math.hypot(dx, dz))) { this.links[i * 8 + di] = j; open++; break; } }); this.cost[i] = open < 8 ? 1.7 : 1; } });
    // only keep the network that is reachable from the biggest region
    const seen = new Int32Array(n).fill(-1); let best = -1, bestN = 0, id = 0;
    for (let s = 0; s < n; s++) { if (seen[s]! >= 0) continue; const q = [s]; seen[s] = id; let c = 0; while (q.length) { const i = q.pop()!; c++; for (let di = 0; di < 8; di++) { const j = this.links[i * 8 + di]!; if (j >= 0 && seen[j]! < 0) { seen[j] = id; q.push(j); } } } if (c > bestN) { bestN = c; best = id; } id++; }
    this.region = seen; this.main = best;
    this.g = new Float32Array(n); this.from = new Int32Array(n); this.stamp = new Int32Array(n); this.done = new Int32Array(n);
  }
  /** Whether you can walk from one cell to the next. Cells far enough apart to have a ledge or a thin wall between them get a closer look. */
  private space = new THREE.Box3();
  private step(i: number, j: number, rise: number) {
    const dy = Math.abs(this.y[j]! - this.y[i]!), n = this.cell / CELL; if (dy >= rise * n) return false; if (n <= 1) return true;
    const a = new THREE.Vector3(this.x[i]!, this.y[i]!, this.z[i]!), b = new THREE.Vector3(this.x[j]!, this.y[j]!, this.z[j]!), m = a.clone().lerp(b, 0.5); m.y = Math.max(a.y, b.y) + 0.6;
    const h = this.world.cast(m, new THREE.Vector3(0, -1, 0), 2.2); if (!h || Math.abs(h.point.y - a.y) >= rise || Math.abs(h.point.y - b.y) >= rise) return false;
    this.space.setFromPoints([a, b]).expandByVector(new THREE.Vector3(0.05, 0, 0.05)); this.space.min.y += 0.44; this.space.max.y += 1.21; if (this.world.empty(this.space)) return true;
    return [0.45, 1.2].every((lift) => this.world.clear(a.clone().setY(a.y + lift), b.clone().setY(b.y + lift)));
  }
  /** Everything worked out about the floor, without the walls, to send to another thread. */
  pack() { const { world: _, ...floor } = this; return floor; }
  /** A floor another thread worked out, on this thread's copy of the walls. */
  static unpack(floor: ReturnType<Nav["pack"]>, world: Collision): Nav { const { min } = floor as unknown as Nav; return Object.assign(Object.create(Nav.prototype) as Nav, floor, { world, min: new THREE.Vector3(min.x, min.y, min.z), space: new THREE.Box3() }); }
  /** which piece of floor each cell is part of, and the biggest one, which everybody walks on */ readonly region: Int32Array; readonly main: number;
  get size() { return this.x.length; }

  /** @param also other pieces of floor that count, or true for all of them
   * @param tilt how much worse a metre up or down is than a metre along
   * @param fits leaves out cells it says no to */
  nearest(p: THREE.Vector3, reach = 5, also?: Set<number> | true, tilt = 2.5, fits?: (i: number) => boolean): number {
    const CELL = this.cell, cx = Math.floor((p.x - this.min.x) / CELL), cz = Math.floor((p.z - this.min.z) / CELL); let best = -1, bd = Infinity;
    for (let r = 0; r <= reach; r++) {
      for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) { if (Math.max(Math.abs(dx), Math.abs(dz)) !== r || cx + dx < 0 || cx + dx >= this.nx) continue;
        for (const i of this.col.get((cz + dz) * this.nx + cx + dx) ?? NONE) { if (this.region[i] !== this.main && also !== true && !also?.has(this.region[i]!)) continue; const d = (this.x[i]! - p.x) ** 2 + (this.z[i]! - p.z) ** 2 + ((this.y[i]! - p.y) * tilt) ** 2; if (d < bd && (!fits || fits(i))) { bd = d; best = i; } } }
      if (best >= 0 && bd < 1.5) break;
    }
    return best;
  }

  /** @param toll how much worse than usual a step at x,z is, 1 or more, for keeping out of someone's view
   * @param leaps jumps and climbs it may use as well, for somebody who can do them. `ease` is what one costs, 1 for the time it takes */
  path(a: THREE.Vector3, b: THREE.Vector3, toll?: (x: number, z: number) => number, leaps?: Leaps, ease: (l: { cost: number; link: NonNullable<Way["via"]> }) => number = (l) => l.cost): Way[] | null {
    const s = leaps ? this.nearest(a, 5, leaps.open, 10) : this.nearest(a), t = this.nearest(b), via = new Map<number, NonNullable<Way["via"]>>(); if (s < 0 || t < 0) return null;
    // with a toll every step costs more than its length, so the guess of what's left has to grow too or the search spreads over the whole map
    const CELL = this.cell, run = ++this.run, far = toll ? 1.3 : 1, N = this.x.length;
    // up to eight cells reach each one, so its guess and its toll are worked out once a search
    const memo = (this.memo ??= { h: new Float64Array(N), hAt: new Int32Array(N), toll: new Float64Array(N), tollAt: new Int32Array(N) });
    const H = (i: number) => memo.hAt[i] === run ? memo.h[i]! : ((memo.hAt[i] = run), (memo.h[i] = far * Math.hypot(this.x[i]! - this.x[t]!, this.z[i]! - this.z[t]!, (this.y[i]! - this.y[t]!) * 1.5)));
    const T = toll ? (j: number) => memo.tollAt[j] === run ? memo.toll[j]! : ((memo.tollAt[j] = run), (memo.toll[j] = toll(this.x[j]!, this.z[j]!))) : () => 1;
    // the open list as a binary heap in two flat arrays kept between searches, so a long search makes no garbage
    let n = 0, hf = this.hf, hi = this.hi;
    const push = (f: number, i: number) => { if (n === hf.length) { const F = new Float64Array(n * 2), I = new Int32Array(n * 2); F.set(hf); I.set(hi); this.hf = hf = F; this.hi = hi = I; } let c = n++; while (c > 0) { const p = (c - 1) >> 1; if (hf[p]! <= f) break; hf[c] = hf[p]!; hi[c] = hi[p]!; c = p; } hf[c] = f; hi[c] = i; };
    const pop = () => { const r = hi[0]!, lf = hf[--n]!, li = hi[n]!; if (n) { let c = 0; for (;;) { let k = c * 2 + 1; if (k >= n) break; if (k + 1 < n && hf[k + 1]! < hf[k]!) k++; if (hf[k]! >= lf) break; hf[c] = hf[k]!; hi[c] = hi[k]!; c = k; } hf[c] = lf; hi[c] = li; } return r; };
    this.g[s] = 0; this.from[s] = -1; this.stamp[s] = run; push(H(s), s);
    let found = false, guard = 0;
    while (n && guard++ < 90000) {
      const i = pop(); if (i === t) { found = true; break; } if (this.done[i] === run) continue; this.done[i] = run;
      for (let di = 0; di < 8; di++) { const j = this.links[i * 8 + di]!; if (j < 0 || this.done[j] === run) continue; const ng = this.g[i]! + (di < 4 ? CELL : CELL * 1.414) * this.cost[j]! * T(j); if (this.stamp[j] !== run || ng < this.g[j]! - 1e-4) { this.stamp[j] = run; this.g[j] = ng; this.from[j] = i; if (leaps) via.delete(j); push(ng + H(j), j); } }
      for (const l of leaps?.from.get(i) ?? []) { const j = l.to, ng = this.g[i]! + ease(l) * T(j); if (this.done[j] !== run && (this.stamp[j] !== run || ng < this.g[j]! - 1e-4)) { this.stamp[j] = run; this.g[j] = ng; this.from[j] = i; via.set(j, l.link); push(ng + H(j), j); } }
    }
    if (!found) return null;
    const raw: number[] = []; for (let i = t; i >= 0; i = this.from[i]!) raw.push(i); raw.reverse();
    const out: Way[] = []; let k = 0;
    while (k < raw.length - 1) {
      const jump = via.get(raw[k + 1]!); if (jump) { const from: Way = jump.from.clone(); from.via = jump; out.push(from, jump.to.clone()); k++; continue; }
      let last = Math.min(raw.length - 1, k + 16); if (via.size) for (let m = k + 1; m <= last; m++) if (via.has(raw[m]!)) last = m - 1;
      let far = k + 1; for (let m = last; m > k + 1; m -= 2) if (this.straight(raw[k]!, raw[m]!)) { far = m; break; } k = far; const i = raw[k]!; out.push(new THREE.Vector3(this.x[i]!, this.y[i]!, this.z[i]!)); }
    return out;
  }
  /** Whether there's floor to walk on all the way from `a` to `b` in a straight line. */
  open(a: THREE.Vector3, b: THREE.Vector3) { const s = this.nearest(a, 1, true), t = this.nearest(b, 1, true); return s >= 0 && t >= 0 && Math.hypot(this.x[t]! - b.x, this.z[t]! - b.z) < this.cell && Math.abs(this.y[t]! - b.y) < 0.8 && this.straight(s, t); }
  /** The cell somebody at x,y,z stands on, or -1. */
  at(x: number, y: number, z: number, slack = 0.9): number { const ix = Math.floor((x - this.min.x) / this.cell); if (ix < 0 || ix >= this.nx) return -1; let best = -1, bd = slack; for (const i of this.col.get(Math.floor((z - this.min.z) / this.cell) * this.nx + ix) ?? NONE) { const d = Math.abs(this.y[i]! - y); if (d < bd) { bd = d; best = i; } } return best; }
  /** Whether there's floor in a straight line from one cell to another. */
  straight(a: number, b: number) {
    const CELL = this.cell, slack = 0.4 * Math.max(1, CELL / 0.8), dx = this.x[b]! - this.x[a]!, dz = this.z[b]! - this.z[a]!, n = Math.ceil(Math.hypot(dx, dz) / 0.22); let y = this.y[a]!;
    for (let s = 1; s <= n; s++) { const px = this.x[a]! + (dx * s) / n, pz = this.z[a]! + (dz * s) / n; const c = this.col.get(Math.floor((pz - this.min.z) / CELL) * this.nx + Math.floor((px - this.min.x) / CELL)); let hit = -1; if (c) for (const i of c) if (Math.abs(this.y[i]! - y) < slack) { hit = i; break; } if (hit < 0) return false; y = this.y[hit]!; }
    return Math.abs(y - this.y[b]!) < slack;
  }
  /** The nearest place to `p` that somebody can stand on and walk away from, or `p` itself with none in reach. Furniture gets put on spots that were picked by hand, and whoever came back in it would be stuck there. */
  footing(p: THREE.Vector3, reach = 5) { const i = this.nearest(p, reach); return i < 0 ? p : new THREE.Vector3(this.x[i]!, this.y[i]!, this.z[i]!); }
  /** Every cell of the floor everybody walks on within `far` metres of `p`, flat, whatever height it's at. */
  around(p: THREE.Vector3, far: number, out: number[] = []): number[] {
    const { cell } = this, n = Math.ceil(far / cell), cx = Math.floor((p.x - this.min.x) / cell), cz = Math.floor((p.z - this.min.z) / cell); out.length = 0;
    for (let dz = -n; dz <= n; dz++) for (let dx = -n; dx <= n; dx++) { if (cx + dx < 0 || cx + dx >= this.nx || dx * dx + dz * dz > n * n) continue; for (const i of this.col.get((cz + dz) * this.nx + cx + dx) ?? NONE) if (this.region[i] === this.main) out.push(i); }
    return out;
  }
  /** The cells that can be walked to from any of `from` without stepping on one `shut` says no to, as a 1 for each. It stops for breath every `gulp` cells, since the whole map at once would hold a frame up. */
  *flood(from: readonly THREE.Vector3[], shut: (x: number, z: number, y: number) => boolean, gulp: number): Generator<void, Uint8Array> {
    const seen = new Uint8Array(this.x.length), q: number[] = []; for (const p of from) { const i = this.nearest(p, 10); if (i >= 0 && !seen[i]) { seen[i] = 1; q.push(i); } }
    for (let n = 1; q.length; n++) { if (n % gulp === 0) yield; const i = q.pop()!; for (let di = 0; di < 8; di++) { const j = this.links[i * 8 + di]!; if (j < 0 || seen[j] || shut(this.x[j]!, this.z[j]!, this.y[j]!)) continue; seen[j] = 1; q.push(j); } } return seen;
  }
  /** Height of the ground under p. A ray can slip through a crack between two pieces of the map, so a walkable cell there counts too. */
  floor(p: THREE.Vector3): number | null {
    const h = this.world.cast(new THREE.Vector3(p.x, p.y + 0.6, p.z), new THREE.Vector3(0, -1, 0), 1.6); if (h) return h.point.y;
    const CELL = this.cell, i = this.col.get(Math.floor((p.z - this.min.z) / CELL) * this.nx + Math.floor((p.x - this.min.x) / CELL))?.find((i) => Math.abs(this.y[i]! - p.y) < 0.6); return i === undefined ? null : this.y[i]!;
  }
}
