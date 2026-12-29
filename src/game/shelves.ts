import * as THREE from "three";
import type { LooseThing } from "../world/kit";
import { BINDINGS, BOOK_PARTS, MARK_SHEET, SPINE } from "../world/marks";
import { LOOSE } from "../world/parts/loose";

type Numbers = ArrayLike<number>;
type V3 = [number, number, number];
/** What a map's books are drawn with. */
export interface Bound { pos: Numbers; nor: Numbers; uv: Numbers; col: Numbers; idx: Numbers }

/** Every book found, as blocks of numbers. */
export interface Shelved { of: Float32Array<ArrayBuffer>; /** where each book's corners start and end */ ends: Uint32Array<ArrayBuffer> }

/** Numbers kept for each book: the middle of its foot at the spine (3), along the shelf (3), up (3) and out (3), its width and height, its spine on the sheet from left to right and from foot to head (4), its colour (3). */
const EACH = 21;
/** Metres along one side of the cubes books are looked up by. */
const CELL = 1;
/** How far behind a wall's solid front a spine may stand and still be hit. */
const SUNK = 0.12;
/** The room over a book and beside it still counts as the book, or a round that goes into the dark there would shake nothing out. */
const OVER = 0.13, ROUND = 0.04;
/** No book is thicker than this once it's out. On the shelf two that look alike may be drawn as one. */
const THICK = 0.085;
const cell = (x: number, y: number, z: number) => (Math.floor(x / CELL) + 512) * 1048576 + (Math.floor(y / CELL) + 512) * 1024 + Math.floor(z / CELL) + 512;
/** Whether a stretch of the sheet, in pixels, is a whole spine, or the edge of the pages of a book put in backwards. */
const spine = (x: number, y: number, w: number, h: number) => { const [ex, ey, ew, eh] = BOOK_PARTS.edgeA; return w > SPINE.w * 0.9 && w < SPINE.w * 1.1 && h > SPINE.h * 0.9 && (x < BINDINGS.length * SPINE.w || (x >= ex && x < ex + ew * 2 && y > ey - 4 && y < ey + eh)); };

/** Reads every book that stands on a shelf off the picture of them. It's done where the map is built, away from the page, since a library takes a moment. */
export function booksIn({ pos, nor, uv, col, idx }: Bound): Shelved {
  const of: number[] = [], ends: number[] = []; let open = -1, last = 0;
  const P = (v: number): V3 => [pos[v * 3]!, pos[v * 3 + 1]!, pos[v * 3 + 2]!];
  /** Whether a corner is on the book begun last, or on a slip sticking out of it. */
  const inside = (v: number) => { const o = open * EACH, x = pos[v * 3]! - of[o]!, y = pos[v * 3 + 1]! - of[o + 1]!, z = pos[v * 3 + 2]! - of[o + 2]!, on = (a: number) => x * of[o + a]! + y * of[o + a + 1]! + z * of[o + a + 2]!, a = on(3), u = on(6), d = on(9); return Math.abs(a) < of[o + 12]! / 2 + 0.012 && u > -0.01 && u < of[o + 13]! + 0.08 && d < 0.02 && d > -0.4; };
  for (let i = 0; i < idx.length; ) {
    // one flat piece is a fan, all of whose triangles share a corner
    const base = Math.min(idx[i]!, idx[i + 1]!, idx[i + 2]!); let end = base; for (; i < idx.length && Math.min(idx[i]!, idx[i + 1]!, idx[i + 2]!) === base; i += 3) end = Math.max(end, idx[i]!, idx[i + 1]!, idx[i + 2]!); end++;
    if (end - base === 4 && Math.abs(nor[base * 3 + 1]!) < 0.01) {
      const U = [0, 1, 2, 3].map((j) => uv[(base + j) * 2]! * MARK_SHEET), W = [0, 1, 2, 3].map((j) => (1 - uv[(base + j) * 2 + 1]!) * MARK_SHEET), u0 = Math.min(...U), u1 = Math.max(...U), top = Math.min(...W), foot = Math.max(...W);
      if (spine(u0, top, u1 - u0, foot - top)) {
        const at = (left: boolean, low: boolean) => P(base + [0, 1, 2, 3].findIndex((j) => U[j]! < (u0 + u1) / 2 === left && W[j]! > (top + foot) / 2 === low)), a = at(true, true), b = at(false, true), c = at(true, false), up = c.map((v, k) => v - a[k]!) as V3, along = b.map((v, k) => v - a[k]!) as V3, high = Math.hypot(...up), wide = Math.hypot(...along), n: V3 = [nor[base * 3]!, nor[base * 3 + 1]!, nor[base * 3 + 2]!];
        // one lying in a pile has its title on its side, and stays where it is
        if (up[1] / high > 0.7) {
          for (const v of [up, along]) { const L = v === up ? high : wide; for (let k = 0; k < 3; k++) v[k]! /= L; }
          // so that a book has a left and a right whichever way its map is turned
          const flip = (along[1] * up[2] - along[2] * up[1]) * n[0] + (along[2] * up[0] - along[0] * up[2]) * n[1] + (along[0] * up[1] - along[1] * up[0]) * n[2] < 0;
          open = ends.length / 2; of.push(...a.map((v, k) => (v + b[k]!) / 2), ...(flip ? along.map((v) => -v) : along), ...up, ...n, wide, high, (flip ? u1 : u0) / MARK_SHEET, (flip ? u0 : u1) / MARK_SHEET, 1 - foot / MARK_SHEET, 1 - top / MARK_SHEET, col[base * 3]!, col[base * 3 + 1]!, col[base * 3 + 2]!); ends.push(base, end); last = end; continue;
        }
      }
    }
    if (open >= 0 && base === last) { let all = true; for (let v = base; v < end && all; v++) all = inside(v); if (all) ends[open * 2 + 1] = last = end; }
  }
  return { of: Float32Array.from(of), ends: Uint32Array.from(ends) };
}

/**
 * Every book that stands on a shelf. At rest they cost nothing: only a round, a blade or a blast ever asks.
 * No map has to say which of its books come off. All that `books` in parts/books.ts drew upright do.
 */
export class Shelf {
  readonly count: number; private of: Float32Array; private ends: Uint32Array; private cells = new Map<number, number[]>(); private made = new Map<number, LooseThing>();
  constructor({ of, ends }: Shelved) {
    this.count = ends.length / 2; this.of = of; this.ends = ends;
    for (let i = 0; i < this.count; i++) { const [x, y, z] = this.middle(i), key = cell(x, y, z), all = this.cells.get(key); if (all) all.push(i); else this.cells.set(key, [i]); }
  }
  private n(i: number, k: number) { return this.of[i * EACH + k]!; }
  private three(i: number, k: number): V3 { return [this.n(i, k), this.n(i, k + 1), this.n(i, k + 2)]; }
  /** The middle of a book's spine. */
  middle(i: number): V3 { const h = this.n(i, 13) / 2; return [this.n(i, 0) + this.n(i, 6) * h, this.n(i, 1) + this.n(i, 7) * h, this.n(i, 2) + this.n(i, 8) * h]; }
  /** Which corners of the map's own books it's drawn with. */
  corners(i: number) { return [this.ends[i * 2]!, this.ends[i * 2 + 1]!] as const; }
  /** How wide its spine is, its place on the sheet (left, right, foot and head), and its colour. */
  look(i: number) { return { wide: this.n(i, 12), spine: [this.n(i, 14), this.n(i, 15), this.n(i, 16), this.n(i, 17)] as const, col: this.three(i, 18) }; }
  /** Whether two books stand against each other on one shelf. */
  beside(i: number, j: number) {
    if (Math.min(i, j) < 0 || Math.max(i, j) >= this.count) return false; const d = [0, 1, 2].map((k) => this.n(j, k) - this.n(i, k)), on = (k: number) => Math.abs(d[0]! * this.n(i, k) + d[1]! * this.n(i, k + 1) + d[2]! * this.n(i, k + 2)); return this.n(i, 9) * this.n(j, 9) + this.n(i, 11) * this.n(j, 11) > 0.99 && Math.abs(d[1]!) < 0.05 && on(9) < 0.09 && on(3) < (this.n(i, 12) + this.n(j, 12)) / 2 + 0.05;
  }
  /** A book as something that comes off. It's only made once it's wanted. */
  thing(i: number): LooseThing {
    const was = this.made.get(i); if (was) return was; const [x, y, z] = this.middle(i), out = this.three(i, 9), W = Math.min(THICK, this.n(i, 12)), H = this.n(i, 13), D = Math.max(0.12, H * 0.72), t: LooseThing = { kind: LOOSE.book, at: [x - (out[0] * D) / 2, y - (out[1] * D) / 2, z - (out[2] * D) / 2], axes: [this.three(i, 3), this.three(i, 6), out], half: [W / 2 + 0.03, H / 2 + 0.03, D / 2 + 0.03], far: D / 2 + 0.14, drawn: new Map() }; this.made.set(i, t); return t;
  }
  /** Everything in the cubes round a point. */
  private round(p: { x: number; y: number; z: number }, r: number, seen: Set<number>, f: (i: number) => void) { for (let x = Math.floor((p.x - r) / CELL); x <= Math.floor((p.x + r) / CELL); x++) for (let y = Math.floor((p.y - r) / CELL); y <= Math.floor((p.y + r) / CELL); y++) for (let z = Math.floor((p.z - r) / CELL); z <= Math.floor((p.z + r) / CELL); z++) { const key = cell(x * CELL, y * CELL, z * CELL); if (seen.has(key)) continue; seen.add(key); this.cells.get(key)?.forEach(f); } }
  /** The books whose spines are within `r` of a point, nearest first. */
  near(p: THREE.Vector3, r: number) { const all: { i: number; far: number }[] = []; this.round(p, r, new Set(), (i) => { const [x, y, z] = this.middle(i), far = Math.hypot(x - p.x, y - p.y, z - p.z); if (far < r) all.push({ i, far }); }); return all.sort((a, b) => a.far - b.far || a.i - b.i); }
  /** The first spine between `p` and `reach` metres on that `gone` doesn't rule out. */
  meet(p: THREE.Vector3, d: THREE.Vector3, reach: number, gone: (i: number) => boolean) {
    let who = -1, far = 0, best = Infinity; if (!this.count) return null; const seen = new Set<number>(), at = new THREE.Vector3(), { of } = this;
    for (let t = 0; ; t += CELL / 2) {
      const s = Math.min(t, reach + SUNK); this.round(at.copy(p).addScaledVector(d, s), CELL * 0.3, seen, (i) => {
        const o = i * EACH, into = -(d.x * of[o + 9]! + d.y * of[o + 10]! + d.z * of[o + 11]!); if (into < 0.05) return; const x = p.x - of[o]!, y = p.y - of[o + 1]!, z = p.z - of[o + 2]!, f = (x * of[o + 9]! + y * of[o + 10]! + z * of[o + 11]!) / into; if (f < 0 || f >= Math.min(best, reach + SUNK)) return;
        const u = x + d.x * f, v = y + d.y * f, w = z + d.z * f, up = u * of[o + 6]! + v * of[o + 7]! + w * of[o + 8]!, over = Math.max(0, up - of[o + 13]!), past = Math.max(0, Math.abs(u * of[o + 3]! + v * of[o + 4]! + w * of[o + 5]!) - of[o + 12]! / 2); if (up < 0 || over > OVER || past > ROUND || gone(i)) return;
        // one it goes right into comes before one it only goes by
        const score = f + over + past; if (score >= best) return; who = i; far = f; best = score;
      }); if (s < t || t >= best) break;
    }
    return who < 0 ? null : { i: who, distance: far };
  }
  /** Whether a spot is on a book, standing or gone, where a mark would be left hanging in the air. */
  on(p: THREE.Vector3) { let yes = false; this.round(p, 0.2, new Set(), (i) => { if (yes) return; const x = p.x - this.n(i, 0), y = p.y - this.n(i, 1), z = p.z - this.n(i, 2), on = (k: number) => x * this.n(i, k) + y * this.n(i, k + 1) + z * this.n(i, k + 2), u = on(6), d = on(9); yes = u > -0.01 && u < this.n(i, 13) + OVER && d < 0.1 && d > -0.3 && Math.abs(on(3)) < this.n(i, 12) / 2 + ROUND; }); return yes; }
}

/** One loose page. Like everything that falls, where it is depends only on how long ago it came out. */
export interface Sheet { wait: number; from: THREE.Vector3; v: THREE.Vector3; /** seconds in the air, and where it ends up */ lands: number; floor: number; yaw: number; axis: THREE.Vector3; tumble: number; /** which way it rocks, how far and how fast */ side: THREE.Vector3; wide: number; beat: number; phase: number; /** for a leaf, which rocks further than paper: how soon the air stops it and how fast it sinks */ leaf?: { drag: number; sink: number } }
/** How soon the air stops a page, in 1/s, and how fast it sinks once it has, in m/s. */
const DRAG = 2.6, SINK = 0.95;
const drift = ({ leaf }: Pick<Sheet, "leaf">, t: number) => { const drag = leaf?.drag ?? DRAG; return (1 - Math.exp(-drag * t)) / drag; };
const height = (s: Sheet, t: number) => { const e = drift(s, t); return s.from.y + s.v.y * e - (s.leaf?.sink ?? SINK) * (t - e); };
/** Seconds until a page thrown like this is down on `floor`. */
export function airtime(s: Sheet) { let a = 0, b = 16; for (let n = 0; n < 24; n++) { const m = (a + b) / 2; if (height(s, m) > s.floor || (s.v.y > 0 && m < 0.25)) a = m; else b = m; } return b; }
/** Where a page would come to a stop if there were no floor. */
export const reaches = (s: Pick<Sheet, "from" | "v" | "leaf">) => s.from.clone().addScaledVector(s.v, 1 / (s.leaf?.drag ?? DRAG));
const Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), ROCKS = new THREE.Vector3();
/** Puts `p` and `q` where a page is `t` seconds after it came loose, lying flat for a page that hasn't moved. Says how much it curls, or null if it isn't out yet. */
export function flutter(s: Sheet, t: number, p: THREE.Vector3, q: THREE.Quaternion): number | null {
  t -= s.wait; if (t < 0) return null; const u = Math.min(t, s.lands), left = Math.min(1, (s.lands - u) * 2.5), sway = Math.min(1, u) * left, swing = s.beat * u + s.phase, e = drift(s, u);
  p.set(s.from.x + s.v.x * e, Math.max(s.floor, height(s, u)), s.from.z + s.v.z * e).addScaledVector(s.side, Math.sin(swing) * s.wide * sway); q.setFromAxisAngle(UP, s.yaw); if (left <= 0) return 0.012;
  q.premultiply(Q.setFromAxisAngle(s.axis, s.tumble * Math.exp(-1.5 * u) * left)).premultiply(Q.setFromAxisAngle(ROCKS.set(-s.side.z, 0, s.side.x), Math.cos(swing) * (s.leaf ? 1.05 : 0.65) * sway)); return 0.012 + 0.03 * left * Math.sin(swing * 1.3 + 1);
}
