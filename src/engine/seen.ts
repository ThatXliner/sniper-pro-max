import * as THREE from "three";

/** Triangles kept under one box, and boxes under one bigger one. A map is built a thing at a time, so the ones next to each other in the list mostly are on the map too. */
const RUN = 64, BUNCH = 32;
type Numbers = ArrayLike<number>;
type Three = readonly [number, number, number];
/** Boxes as six numbers each: the least x, y and z, then the most. */
interface Piece { pos: Numbers; idx: Numbers; runs: Float32Array; bunches: Float32Array; all: Float32Array; /** where a copy of a model stands, and the way back from there */ to?: THREE.Matrix4; back?: THREE.Matrix4 }
export interface Spot { p: THREE.Vector3; n: THREE.Vector3 }
export type Mark = Spot & { fits: number };

const over = (few: Float32Array, by: number) => { const n = Math.ceil(few.length / 6 / by), out = new Float32Array(n * 6); for (let i = 0; i < n; i++) { out.fill(Infinity, i * 6, i * 6 + 3); out.fill(-Infinity, i * 6 + 3, i * 6 + 6); } for (let i = 0; i < few.length; i += 6) { const o = Math.floor(i / 6 / by) * 6; for (let a = 0; a < 3; a++) { out[o + a] = Math.min(out[o + a]!, few[i + a]!); out[o + a + 3] = Math.max(out[o + a + 3]!, few[i + a + 3]!); } } return out; };
const meets = (b: Float32Array, i: number, [x, y, z]: Three, [u, v, w]: Three) => b[i]! < x + u && b[i + 3]! > x - u && b[i + 1]! < y + v && b[i + 4]! > y - v && b[i + 2]! < z + w && b[i + 5]! > z - w;
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), AT = new THREE.Vector3(), UP = new THREE.Vector3(0, 0, 1);

/**
 * What a map looks like, as opposed to what it stops. A wagon is one plain box to a bullet, bigger here and there than the wagon anybody sees, so a mark left where the bullet stopped would hang in the air.
 * Everything is where it stood when the map was built: whoever asks has to know what moves.
 */
export class Seen {
  private pieces: Piece[] = [];
  /** Adds triangles, and hands back what `copy` needs to put the same ones somewhere else. The lists are kept, not copied. */
  add(pos: Numbers, idx: Numbers, shown = true): Piece {
    const n = Math.ceil(idx.length / 3 / RUN), runs = new Float32Array(n * 6);
    for (let i = 0; i < n; i++) { let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity; for (let j = i * RUN * 3, end = Math.min(idx.length, j + RUN * 3); j < end; j++) { const v = idx[j]! * 3, x = pos[v]!, y = pos[v + 1]!, z = pos[v + 2]!; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; } runs.set([x0, y0, z0, x1, y1, z1], i * 6); }
    const bunches = over(runs, BUNCH), piece = { pos, idx, runs, bunches, all: over(bunches, bunches.length) }; if (shown && n) this.pieces.push(piece); return piece;
  }
  copy(of: Piece, to: THREE.Matrix4) { if (!of.runs.length) return; const [a, b, c, d, e, f] = of.all as unknown as [number, number, number, number, number, number], box = new THREE.Box3(new THREE.Vector3(a, b, c), new THREE.Vector3(d, e, f)).applyMatrix4(to); this.pieces.push({ ...of, all: new Float32Array([...box.min, ...box.max]), to: to.clone(), back: to.clone().invert() }); }

  /** The corners of every triangle that may come within `r` of `p`, or as far as that along each axis. */
  private near(p: THREE.Vector3, r: number | Three): number[] {
    const out: number[] = [], here = [p.x, p.y, p.z] as const, reach: Three = typeof r === "number" ? [r, r, r] : r;
    for (const q of this.pieces) {
      if (!meets(q.all, 0, here, reach)) continue; let at: Three = here, far = reach; if (q.back) { AT.copy(p).applyMatrix4(q.back); at = [AT.x, AT.y, AT.z]; const e = q.back.elements, wide = (i: number) => Math.abs(e[i]!) * reach[0] + Math.abs(e[i + 4]!) * reach[1] + Math.abs(e[i + 8]!) * reach[2]; far = [wide(0), wide(1), wide(2)]; }
      for (let b = 0; b < q.bunches.length; b += 6) if (meets(q.bunches, b, at, far)) for (let i = b * BUNCH, end = Math.min(q.runs.length, i + BUNCH * 6); i < end; i += 6) if (meets(q.runs, i, at, far)) for (let t = (i / 6) * RUN * 3, last = Math.min(q.idx.length, t + RUN * 3); t < last; t += 3) {
        const u = q.idx[t]! * 3, v = q.idx[t + 1]! * 3, w = q.idx[t + 2]! * 3; let apart = false; for (let a = 0; a < 3 && !apart; a++) { const x = q.pos[u + a]!, y = q.pos[v + a]!, z = q.pos[w + a]!; apart = Math.min(x, y, z) > at[a]! + far[a]! || Math.max(x, y, z) < at[a]! - far[a]!; } if (apart) continue;
        for (const c of [u, v, w]) { A.set(q.pos[c]!, q.pos[c + 1]!, q.pos[c + 2]!); if (q.to) A.applyMatrix4(q.to); out.push(A.x, A.y, A.z); }
      }
    }
    return out;
  }
  /** The first of them on the way from `o` along `d`, no further than `far`, from either side. */
  private first(tris: number[], o: THREE.Vector3, d: THREE.Vector3, far: number): Spot | null {
    let best = far, at = -1; const ray = RAY.set(o, d); for (let i = 0; i < tris.length; i += 9) { if (!ray.intersectTriangle(A.fromArray(tris, i), B.fromArray(tris, i + 3), C.fromArray(tris, i + 6), false, AT)) continue; const L = AT.distanceTo(o); if (L <= best) { best = L; at = i; } }
    if (at < 0) return null; const n = B.fromArray(tris, at + 3).sub(A.fromArray(tris, at)).cross(C.fromArray(tris, at + 6).sub(A)).normalize(); if (n.dot(d) > 0) n.negate(); return { p: o.clone().addScaledVector(d, best), n: n.clone() };
  }
  /** What's drawn where something going along `d` was stopped at `p`: a little in front of there, or up to `deep` metres past it. */
  meet(p: THREE.Vector3, d: THREE.Vector3, deep: number): Spot | null { const o = p.clone().addScaledVector(d, -FRONT); return this.first(this.near(p.clone().addScaledVector(d, (deep - FRONT) / 2), (deep + FRONT) / 2), o, d, deep + FRONT); }
  /** Where a flat mark `size` across goes on what's drawn at `p`, and how much of that size fits before it hangs over an edge. Nothing when there's nothing to put it on. */
  land(p: THREE.Vector3, n: THREE.Vector3, size: number): Mark | null {
    const tris = this.near(p, Math.max(DEEP, size / 2) + 0.03), on = this.first(tris, p.clone().addScaledVector(n, DEEP), n.clone().negate(), DEEP * 2); if (!on) return null;
    return { ...on, fits: [1, 0.75, 0.55].find((k) => this.under(() => tris, on, size * k, 0.03)) ?? 0.38 };
  }
  /** The same for marks metres across, one for each of `at`, all within `reach` of `p`. They lie the way `n` says, over whatever small bumps are there, and shrink as far as they have to. */
  spread(p: THREE.Vector3, n: THREE.Vector3, reach: number, at: { p: THREE.Vector3; size: number }[]): (Mark | null)[] {
    // only what's about level with the floor can be under a mark, which leaves out nearly all of whatever stands on it
    const wide = (a: number) => reach * Math.sqrt(Math.max(0, 1 - a * a)) + DEEP * 2, all = this.near(p, [wide(n.x), wide(n.y), wide(n.z)]);
    // every look is straight down onto the floor, so each asks only the patch of it that it's over
    const turn = LIE.setFromUnitVectors(UP, n), u = new THREE.Vector3(1, 0, 0).applyQuaternion(turn), v = new THREE.Vector3(0, 1, 0).applyQuaternion(turn), cell = (h: number) => Math.max(0, Math.min(SIDE - 1, Math.floor(((h + reach) / (2 * reach)) * SIDE)));
    const grid: number[][] = Array.from({ length: SIDE * SIDE }, () => []), to = (d: THREE.Vector3, x: number, y: number, z: number) => (x - p.x) * d.x + (y - p.y) * d.y + (z - p.z) * d.z;
    for (let i = 0; i < all.length; i += 9) {
      let u0 = Infinity, u1 = -Infinity, v0 = Infinity, v1 = -Infinity; for (let c = i; c < i + 9; c += 3) { const a = to(u, all[c]!, all[c + 1]!, all[c + 2]!), b = to(v, all[c]!, all[c + 1]!, all[c + 2]!); u0 = Math.min(u0, a); u1 = Math.max(u1, a); v0 = Math.min(v0, b); v1 = Math.max(v1, b); }
      if (u0 > reach || u1 < -reach || v0 > reach || v1 < -reach) continue; for (let a = cell(u0), A1 = cell(u1); a <= A1; a++) for (let b = cell(v0), B1 = cell(v1); b <= B1; b++) { const g = grid[a * SIDE + b]!; for (let c = i; c < i + 9; c++) g.push(all[c]!); }
    }
    const patch = (o: THREE.Vector3) => grid[cell(to(u, o.x, o.y, o.z)) * SIDE + cell(to(v, o.x, o.y, o.z))]!;
    return at.map(({ p, size }) => { const on = this.first(patch(p), p.clone().addScaledVector(n, DEEP), n.clone().negate(), DEEP * 2); if (!on) return null; on.n.copy(n); const fits = [1, 0.75, 0.55, 0.38, 0.25, 0.15].find((k) => this.under(patch, on, size * k, DEEP)); return fits ? { ...on, fits } : null; });
  }
  /** Whether there's something under a mark `size` across all the way round, no more than `give` above or below it. */
  private under(tris: (o: THREE.Vector3) => number[], on: Spot, size: number, give: number) {
    const lie = LIE.setFromUnitVectors(UP, on.n), down = on.n.clone().negate(), o = new THREE.Vector3();
    for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; o.set(Math.cos(a), Math.sin(a), 0).multiplyScalar(size * 0.42).applyQuaternion(lie).add(on.p).addScaledVector(on.n, give); if (!this.first(tris(o), o, down, give * 2)) return false; } return true;
  }
}
/** Metres in front of where it stopped that what's drawn may stand, and how far to either side of a surface a mark still finds it. */
const FRONT = 0.15, DEEP = 0.12, /** patches along each side of the floor under a blast */ SIDE = 12, RAY = new THREE.Ray(), LIE = new THREE.Quaternion();
