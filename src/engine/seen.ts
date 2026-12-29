import * as THREE from "three";

/** Triangles kept under one box, and boxes under one bigger one. A map is built a thing at a time, so the ones next to each other in the list mostly are on the map too. */
const RUN = 64, BUNCH = 32;
type Numbers = ArrayLike<number>;
/** Boxes as six numbers each: the least x, y and z, then the most. */
interface Piece { pos: Numbers; idx: Numbers; runs: Float32Array; bunches: Float32Array; all: Float32Array; /** where a copy of a model stands, and the way back from there */ to?: THREE.Matrix4; back?: THREE.Matrix4 }
export interface Spot { p: THREE.Vector3; n: THREE.Vector3 }

const over = (few: Float32Array, by: number) => { const n = Math.ceil(few.length / 6 / by), out = new Float32Array(n * 6); for (let i = 0; i < n; i++) { out.fill(Infinity, i * 6, i * 6 + 3); out.fill(-Infinity, i * 6 + 3, i * 6 + 6); } for (let i = 0; i < few.length; i += 6) { const o = Math.floor(i / 6 / by) * 6; for (let a = 0; a < 3; a++) { out[o + a] = Math.min(out[o + a]!, few[i + a]!); out[o + a + 3] = Math.max(out[o + a + 3]!, few[i + a + 3]!); } } return out; };
const meets = (b: Float32Array, i: number, [x, y, z]: readonly [number, number, number], r: number) => b[i]! < x + r && b[i + 3]! > x - r && b[i + 1]! < y + r && b[i + 4]! > y - r && b[i + 2]! < z + r && b[i + 5]! > z - r;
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

  /** The corners of every triangle that may come within `r` of `p`. */
  private near(p: THREE.Vector3, r: number): number[] {
    const out: number[] = [], here = [p.x, p.y, p.z] as const;
    for (const q of this.pieces) {
      if (!meets(q.all, 0, here, r)) continue; let at = here, far = r; if (q.back) { AT.copy(p).applyMatrix4(q.back); at = [AT.x, AT.y, AT.z]; far = r * q.back.getMaxScaleOnAxis(); }
      for (let b = 0; b < q.bunches.length; b += 6) if (meets(q.bunches, b, at, far)) for (let i = b * BUNCH, end = Math.min(q.runs.length, i + BUNCH * 6); i < end; i += 6) if (meets(q.runs, i, at, far)) for (let t = (i / 6) * RUN * 3, last = Math.min(q.idx.length, t + RUN * 3); t < last; t += 3) {
        const u = q.idx[t]! * 3, v = q.idx[t + 1]! * 3, w = q.idx[t + 2]! * 3; let apart = false; for (let a = 0; a < 3 && !apart; a++) { const x = q.pos[u + a]!, y = q.pos[v + a]!, z = q.pos[w + a]!; apart = Math.min(x, y, z) > at[a]! + far || Math.max(x, y, z) < at[a]! - far; } if (apart) continue;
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
  land(p: THREE.Vector3, n: THREE.Vector3, size: number): (Spot & { fits: number }) | null {
    const tris = this.near(p, Math.max(DEEP, size / 2) + 0.03), back = n.clone().negate(), on = this.first(tris, p.clone().addScaledVector(n, DEEP), back, DEEP * 2); if (!on) return null;
    const lie = LIE.setFromUnitVectors(UP, on.n), under = on.n.clone().negate(), o = new THREE.Vector3();
    const flat = (k: number) => { for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4; o.set(Math.cos(a), Math.sin(a), 0).multiplyScalar(size * k * 0.42).applyQuaternion(lie).add(on.p).addScaledVector(on.n, 0.03); if (!this.first(tris, o, under, 0.06)) return false; } return true; };
    return { ...on, fits: [1, 0.75, 0.55].find(flat) ?? 0.38 };
  }
}
/** Metres in front of where it stopped that what's drawn may stand, and how far to either side of a surface a mark still finds it. */
const FRONT = 0.15, DEEP = 0.12, RAY = new THREE.Ray(), LIE = new THREE.Quaternion();
