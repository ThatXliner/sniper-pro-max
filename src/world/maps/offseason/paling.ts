/** The tall board fence round the park. */
import { type Kit, vertex } from "../../kit";
import { luck, seen } from "../../parts/hand";
import { batch, hash, lerp, placed, rgb, type V2, type V3 } from "../../parts/mesh";
import { fenceMarks } from "../../parts/street";
import { bar, unseen } from "../../shapes";

/** Where the boards in the picture of the wood lie, from one side of it to the other. */
const BOARDS = [42, 118, 196, 276, 352, 432, 510, 589, 666].map((x) => x / 700), WIDE = 0.2, HIGH = 3, TINT = 0xb8ac98, WORN = 0.4, TILE = 1.6, BASE = rgb(TINT);

/** Boards from corner to corner of `line`, which goes round the park with the park on its right. Its back is never drawn, nor the edges of boards that lean shut against each other: nobody gets out there. Each board is one of the nine in the picture, with its own stretch of the grain. */
export function paling(k: Kit, land: { y: (x: number, z: number) => number }, line: readonly V2[]) {
  const b = batch(k, "wood"), up = (p: V3, y: number): V3 => [p[0], p[1] + y, p[2]];
  const tone = (i: number, f = 1): V3 => { const c = BASE, q = (0.86 + hash(i, 5) * 0.2) * f, g = q ** 2.2; return [c[0] * g, c[1] * g, c[2] * g]; };
  let n = 0;
  for (let e = 0; e + 1 < line.length; e++) {
    const [A, B] = [line[e]!, line[e + 1]!], long = Math.hypot(B[0] - A[0], B[1] - A[1]), bays = Math.round(long / 2.4), yaw = Math.atan2(B[0] - A[0], B[1] - A[1]), sin = Math.sin(yaw), cos = Math.cos(yaw), at = (t: number): V3 => { const x = A[0] + (B[0] - A[0]) * t, z = A[1] + (B[1] - A[1]) * t; return [x, land.y(x, z), z]; };
    /** A flat side: four corners as [along, out, up] from `o`, the way it points as [along, out, up], and where each corner lies in the picture. */
    const side = (o: V3, q: readonly V3[], w: V3, uv: readonly V2[], low: V3, high: V3) => { const v = b.pos.length / 3; for (let i = 0; i < 4; i++) { const [d, r, y] = q[i]!; vertex(b, o[0] + sin * d + cos * r, o[1] + y, o[2] + cos * d - sin * r, sin * w[0] + cos * w[1], w[2], cos * w[0] - sin * w[1], uv[i]![0], uv[i]![1], i < 2 ? low : high); } b.idx.push(v, v + 1, v + 2, v, v + 2, v + 3); };
    const post = (p: V3) => {
      const turn = k.rand(-0.1, 0.1) * WORN, lean = Math.sin(k.rand(-0.1, 0.1) * WORN) * (HIGH + 0.2), c = tone(p[0] * 7), r = 0.06, f = 0.045, u = BOARDS[Math.floor(hash(n, 3) * 8)]! + 0.012, v = hash(n, 7), top = HIGH / TILE + v, P = ([d, o]: V2, y: number): V3 => [d + o * turn + (y > 0 ? lean : 0), o - d * turn, y];
      const wall = (s: V2, t: V2, w: V3, a: number, z: number) => side(p, [P(s, -0.2), P(t, -0.2), P(t, HIGH), P(s, HIGH)], w, [[u + a, v], [u + z, v], [u + z, top], [u + a, top]], c, c);
      wall([-f, -r], [f, -r], [0, -1, 0], 0.01, 0.066); wall([f, -r], [r, -f], [0.7, -0.7, 0], 0.066, 0.076); wall([-r, -f], [-f, -r], [-0.7, -0.7, 0], 0, 0.01); wall([r, -f], [r, 0.025], [1, 0, 0], 0.02, 0.07); wall([-r, 0.025], [-r, -f], [-1, 0, 0], 0.02, 0.07);
      side(p, [P([-r, -r], HIGH), P([r, -r], HIGH), P([r, r], HIGH), P([-r, r], HIGH)], [0, 0, 1], [[u, v], [u + 0.07, v], [u + 0.07, v + 0.07], [u, v + 0.07]], c, c);
    };
    for (let j = 0; j < bays; j++) {
      const a = at(j / bays), z = at((j + 1) / bays), L = Math.hypot(z[0] - a[0], z[2] - a[2]), m = Math.round(L / WIDE), pale = tone(TINT % 97); n++; post(a); if (e + 2 === line.length && j + 1 === bays) post(z);
      for (const y of [HIGH * 0.25, HIGH * 0.75]) {
        const u = BOARDS[Math.floor(hash(n, y) * 8)]! + 0.02, v = hash(y, n), w = v + L / TILE, h = 0.045, rise = z[1] - a[1], q = (o: number, s: number, t: number): V3[] => [[0, o, s], [L, o, s + rise], [L, t === s ? 0.025 : o, t + rise], [0, t === s ? 0.025 : o, t]], g: V2[] = [[u, v], [u, w], [u + 0.056, w], [u + 0.056, v]];
        side(up(a, y), q(-0.048, -h, h), [0, -1, 0], g, pale, pale); if (y < 1.6) side(up(a, y), q(-0.048, h, h), [0, 0, 1], g, pale, pale);
        else side(up(a, y), [[0, 0.025, -h], [L, 0.025, -h + rise], [L, -0.048, -h + rise], [0, -0.048, -h]], [0, 0, -1], g, pale, pale);
      }
      /** The two sides of board `i` at its foot and its top, along the bay; none where it has gone. */
      const lie = (i: number): [number, number, number, number, number] | null => { if (i < 0 || i >= m || hash(n * 5, i) < WORN * 0.06) return null; const c = ((i + 0.5) / m) * L, h = HIGH - 0.05 + (hash(i, n) - 0.5) * 0.06, t = (hash(n, i * 3) - 0.5) * 0.08 * WORN * h; return [c - WIDE / 2, c + WIDE / 2, c + t - WIDE / 2, c + t + WIDE / 2, h + 0.05]; };
      let was = lie(-1), here = lie(0);
      for (let i = 0; i < m; i++) {
        const next = lie(i + 1); if (here) {
          const [l0, r0, l1, r1, h] = here, s = hash(n * 13, i), odd = s * 26 < 1 ? 0.82 : 0.95 + s * 0.1, c = tone(n * 40 + i, odd), foot: V3 = [c[0] * 0.72, c[1] * 0.78, c[2] * 0.68], w = Math.floor(hash(i, n * 7) * 8), u0 = BOARDS[w]! + 0.006, u1 = BOARDS[w + 1]! - 0.006, v = hash(i * 7, n), t = v + h / TILE, o = 0.0205 + (i % 2) * 0.004, back = o + 0.025, y = a[1] + ((z[1] - a[1]) * (i + 0.5)) / m, p: V3 = [a[0], y, a[2]];
          side(p, [[l0, o, 0.05], [r0, o, 0.05], [r1, o, h], [l1, o, h]], [0, -1, 0], [[u0, v], [u1, v], [u1, t], [u0, t]], foot, c);
          if (!next || next[2] - r1 > 0.012) side(p, [[r0, o, 0.05], [r0, back, 0.05], [r1, back, h], [r1, o, h]], [1, 0, 0], [[u0, v], [u0 + 0.016, v], [u0 + 0.016, t], [u0, t]], foot, c);
          if (!was || l1 - was[3] > 0.012) side(p, [[l0, back, 0.05], [l0, o, 0.05], [l1, o, h], [l1, back, h]], [-1, 0, 0], [[u0, v], [u0 + 0.016, v], [u0 + 0.016, t], [u0, t]], foot, c);
        } was = here; here = next;
      }
      unseen(k, () => bar(k, "siding", up(a, HIGH / 2), up(z, HIGH / 2), 0.1, HIGH, 0xffffff, true)); placed(k, lerp(a, z, 0.5), yaw, () => seen(k, (g) => fenceMarks(g, luck([0, 0, 0], 31), "board", HIGH, L, 0.05)));
    }
  }
}
