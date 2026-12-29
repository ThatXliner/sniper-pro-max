import * as THREE from "three";
import type { Batch } from "../world/kit";
import { BOOK_PARTS, MARK_SHEET, type BookPart } from "../world/marks";
import type { Fall, LooseThings } from "../game/loose";
import { flutter, type Shelf } from "../game/shelves";
import { Track } from "./panes";

/** As many books and pages as lie about at once. The oldest make room for new ones, and by then they're a long way back. */
const BOOKS = 110, PAGES = 420;
/** Corners of a book: six sides, and the two that its neighbours turn to the gap it leaves. */
const BOOK = 32, /** three rows of two, on both sides of the paper */ PAGE = 12;
/** Half a page, across and along. */
const WIDE = 0.075, LONG = 0.105;
/** The sides of a book: which way each faces, then its corners, all as -1 or 1 across the spine, up it and out of the shelf. */
const SIDES = [
  [[0, 0, 1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], [[0, 0, -1], [1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]], [[1, 0, 0], [1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]],
  [[-1, 0, 0], [-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]], [[0, 1, 0], [-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]], [[0, -1, 0], [-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]],
] as const;
const cell = (id: BookPart) => { const [x, y, w, h] = BOOK_PARTS[id]; return [(x + 1) / MARK_SHEET, (x + w - 1) / MARK_SHEET, 1 - (y + h - 1) / MARK_SHEET, 1 - (y + 1) / MARK_SHEET] as const; };
const COVER = cell("cover"), MARBLED = cell("marbled"), EDGE = cell("edgeA"), TOPS = [cell("topA"), cell("topB"), cell("topC"), cell("topD")] as const, LEAVES = [cell("slipA"), cell("slipA"), cell("slipB")] as const;
interface Taken { fall: Fall | null; slot: number; done: boolean; /** its corners in the map, as they were */ was: Float32Array; pages: number[] }

/** Books that have come off their shelves, and the pages out of them. While they all stand where they were built none of this is drawn, and the shelves are the plain wall they always were. */
export class BooksDrawn {
  private mesh: THREE.Mesh; private pos: Track; private nor: Track; private uv: Track; private col: Track; private fade: Track; private taken = new Map<number, Taken>(); private slots = new Array<number>(BOOKS).fill(-1); private next = 0; /** which book each page is out of */ private owners = new Array<number>(PAGES).fill(-1); private leaf = 0; private who: LooseThings | null = null; private turn = -1;
  /** @param shelves the picture of every book on the map, in one mesh */
  constructor(readonly shelf: Shelf, private shelves: THREE.BufferAttribute, group: THREE.Group, mesh: (b: Batch) => THREE.Mesh) {
    const n = BOOKS * BOOK + PAGES * PAGE, idx: number[] = []; for (let v = 0; v < BOOKS * BOOK; v += 4) idx.push(v, v + 1, v + 2, v, v + 2, v + 3);
    for (let v = BOOKS * BOOK; v < n; v += PAGE) for (const r of [0, 2]) { const [a, b, c, d] = [v + r, v + r + 2, v + r + 3, v + r + 1], u = PAGE / 2; idx.push(a, c, b, a, d, c, a + u, b + u, c + u, a + u, c + u, d + u); }
    const zero = (k: number) => new Array<number>(n * k).fill(0); this.mesh = mesh({ pos: zero(3), nor: zero(3), uv: zero(2), col: zero(3), fade: zero(1), idx }); this.mesh.visible = false; group.add(this.mesh);
    const track = (id: string) => new Track(this.mesh.geometry.getAttribute(id) as THREE.BufferAttribute); this.pos = track("position"); this.nor = track("normal"); this.uv = track("uv"); this.col = track("color"); this.fade = track("fade");
  }
  /** Draws them as they are now. A match and a clip of it each have their own, and whoever is about to draw shows theirs. */
  show(who: LooseThings) {
    if (who === this.who && who.turn === this.turn) return; const first = who.list.length; this.turn = who.turn;
    // a clip and the match may have the same book off, but not the same way
    if (who !== this.who) { this.who = who; for (const i of [...this.taken.keys()]) this.back(i); }
    for (const [i, t] of [...this.taken]) if (who.falls.get(first + i) !== t.fall) this.back(i);
    for (const [k, f] of who.falls) {
      const i = k - first; if (i < 0 || f.age < f.wait || !f.way) continue; const t = this.taken.get(i) ?? this.take(i, f); if (t.done || t.slot < 0 && !t.pages.length) continue; t.done = f.done;
      if (t.slot >= 0) this.book(i, t.slot, who, k); this.pages(i, t, f);
    }
    this.mesh.visible = this.taken.size > 0; for (const a of [this.pos, this.nor, this.uv, this.col, this.fade]) a.send();
  }
  private put(a: Track, v: number, ...x: number[]) { a.now.set(x, v * a.attr.itemSize); }
  private touch(from: number, n: number, looks = false) { for (const a of looks ? [this.pos, this.nor, this.uv, this.col, this.fade] : [this.pos, this.nor]) a.touch(from, from + n); }
  private hide(from: number, n: number) { this.pos.now.fill(0, from * 3, (from + n) * 3); this.pos.touch(from, from + n); }
  /** Sends a stretch of the map's own books. */
  private sent(from: number, to: number) { this.shelves.addUpdateRange(from * 3, (to - from) * 3); this.shelves.needsUpdate = true; }

  /** Takes a book out of the picture of its shelf, and has one of ours ready to fly. */
  private take(i: number, fall: Fall) {
    const [from, to] = this.shelf.corners(i), all = this.shelves.array as Float32Array, t: Taken = { fall, slot: this.next, done: false, was: all.slice(from * 3, to * 3), pages: [] }; for (let v = from * 3 + 3; v < to * 3; v++) all[v] = all[v - 3]!; this.sent(from, to);
    const old = this.slots[t.slot]!; if (old >= 0) this.taken.get(old)!.slot = -1; this.slots[t.slot] = i; this.next = (this.next + 1) % BOOKS; this.taken.set(i, t); this.dress(i, t.slot); for (const j of [i, i - 1, i + 1]) this.cheeks(j);
    const v0 = BOOKS * BOOK; for (let n = 0; n < fall.way!.sheets.length; n++) {
      const p = this.leaf, was = this.owners[p]!; this.leaf = (this.leaf + 1) % PAGES; if (was >= 0) { const o = this.taken.get(was)!; o.pages = o.pages.map((q) => (q === p ? -1 : q)); } this.owners[p] = i; t.pages.push(p); const v = v0 + p * PAGE, [u0, u1, w0, w1] = LEAVES[(i + n) % 3]!, age = 0.88 + ((i * 7 + n * 3) % 10) * 0.014;
      for (let c = 0; c < PAGE; c++) { const row = (c % 6) >> 1; this.put(this.uv, v + c, u0 + ((u1 - u0) * row) / 2, c % 2 ? w1 : w0); this.put(this.col, v + c, age, age * 0.93, age * 0.78); this.put(this.fade, v + c, 1); } this.hide(v, PAGE); this.touch(v, PAGE, true);
    }
    return t;
  }
  private back(i: number) {
    const t = this.taken.get(i)!, [from, to] = this.shelf.corners(i); (this.shelves.array as Float32Array).set(t.was, from * 3); this.sent(from, to); this.taken.delete(i); if (t.slot >= 0) { this.slots[t.slot] = -1; this.hide(t.slot * BOOK, BOOK); } for (const p of t.pages) if (p >= 0) { this.owners[p] = -1; this.hide(BOOKS * BOOK + p * PAGE, PAGE); }
    for (const j of [i - 1, i + 1]) this.cheeks(j);
  }
  /** Its own spine and colour, boards, and the edges of its pages. */
  private dress(i: number, slot: number) {
    const v = slot * BOOK, { spine, col } = this.shelf.look(i), board = i % 3 ? COVER : MARBLED, looks = [spine, EDGE, board, board, TOPS[i % 4]!, EDGE];
    looks.forEach(([u0, u1, w0, w1], f) => { const pale = f === 1 || f === 5; for (let c = 0; c < 4; c++) { this.put(this.uv, v + f * 4 + c, c === 1 || c === 2 ? u1 : u0, c > 1 ? w1 : w0); this.put(this.col, v + f * 4 + c, ...(pale ? [1, 0.93, 0.8] : col)); this.put(this.fade, v + f * 4 + c, 1); } });
  }
  /** The sides of the books left standing at either end of a gap, which nobody could see before. */
  private cheeks(i: number) {
    const t = this.taken.get(i); if (!t || t.slot < 0) return; const { shelf } = this, me = shelf.thing(i);
    for (const [n, j] of [i - 1, i + 1].entries()) {
      const v = t.slot * BOOK + 24 + n * 4; if (!shelf.beside(i, j) || this.taken.has(j)) { this.hide(v, 4); continue; } const { at, axes, half } = shelf.thing(j), { col, wide } = shelf.look(j), e = axes[0].reduce((s, a, k) => s + a * (me.at[k]! - at[k]!), 0) > 0 ? 1 : -1, side = SIDES[e > 0 ? 2 : 3], board = j % 3 ? COVER : MARBLED;
      // a hair inside the book, so whatever side it did have comes first
      for (let c = 0; c < 4; c++) { const [x, y, z] = side[c + 1] as readonly [number, number, number], p = [0, 1, 2].map((k) => at[k]! + axes[0][k]! * x * (wide / 2 - 0.001) + axes[1][k]! * y * (half[1] - 0.03) + axes[2][k]! * z * (half[2] - 0.03)); this.put(this.pos, v + c, ...p); this.put(this.nor, v + c, ...axes[0].map((a) => a * e)); this.put(this.uv, v + c, z > 0 ? board[0] : (board[0] + board[1]) / 2, y > 0 ? board[3] : board[2]); this.put(this.col, v + c, ...col); this.put(this.fade, v + c, z > 0 ? 0.72 : 0.1); }
    }
    this.touch(t.slot * BOOK, BOOK, true);
  }
  private p = new THREE.Vector3(); private q = new THREE.Quaternion(); private v = new THREE.Vector3(); private n = new THREE.Vector3();
  private book(i: number, slot: number, who: LooseThings, k: number) {
    const { p, q, v, n } = this, { axes: [a, u, o], half } = this.shelf.thing(i), from = slot * BOOK, P = this.pos.now, N = this.nor.now; if (!who.pose(k, p, q).size) return this.hide(from, 24);
    SIDES.forEach(([way, ...pts], f) => { n.set(a[0] * way[0] + u[0] * way[1] + o[0] * way[2], a[1] * way[0] + u[1] * way[1] + o[1] * way[2], a[2] * way[0] + u[2] * way[1] + o[2] * way[2]).applyQuaternion(q); pts.forEach((c, j) => { const x = c[0] * (half[0] - 0.03), y = c[1] * (half[1] - 0.03), z = c[2] * (half[2] - 0.03), at = (from + f * 4 + j) * 3; v.set(a[0] * x + u[0] * y + o[0] * z, a[1] * x + u[1] * y + o[1] * z, a[2] * x + u[2] * y + o[2] * z).applyQuaternion(q).add(p).toArray(P, at); n.toArray(N, at); }); }); this.touch(from, 24);
  }
  private pages(_: number, t: Taken, f: Fall) {
    const { p, q, v, n } = this, P = this.pos.now, N = this.nor.now; t.pages.forEach((slot, m) => {
      const s = f.way!.sheets[m]!, age = f.age - f.wait; if (slot < 0) return; const from = BOOKS * BOOK + slot * PAGE, curl = flutter(s, age, p, q); if (curl === null) return;
      for (let c = 0; c < 6; c++) { const x = (c >> 1) - 1, z = c % 2 ? 1 : -1; v.set(x * WIDE, curl * x * x, z * LONG).applyQuaternion(q).add(p).toArray(P, (from + c) * 3); n.set(-2 * curl * x / WIDE, 1, 0).normalize().applyQuaternion(q).toArray(N, (from + c) * 3); for (let k = 0; k < 3; k++) { P[(from + c + 6) * 3 + k] = P[(from + c) * 3 + k]!; N[(from + c + 6) * 3 + k] = -N[(from + c) * 3 + k]!; } } this.touch(from, PAGE);
    });
  }
}
