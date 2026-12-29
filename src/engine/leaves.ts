import * as THREE from "three";
import type { Batch, Crown } from "../world/kit";
import { LEAF } from "../world/parts/mesh";
import type { Fall, LooseThings } from "../game/loose";
import { flutter } from "../game/shelves";
import { Track } from "./panes";

/** As many leaves as are in the air or lie about at once. The oldest make room for new ones. */
const MOST = 1800;
/** Corners of one: stem and tip, each on the left, along the rib and on the right. */
const EACH = 6;
/** The one leaf among the sprays on the sheet, from left to right and from foot to head, and how wide it is for its length. */
const [LEFT, RIGHT, FOOT, HEAD] = ((): readonly number[] => { const x = LEAF.big % 4, y = 3 - Math.floor(LEAF.big / 4); return [(x + 0.262) / 4, (x + 0.632) / 4, (y + 0.17) / 4, (y + 0.985) / 4]; })() as [number, number, number, number], WIDE = 0.46;
/** How much brighter than the tree they came off, being out in the light. */
const LIT = 1.9;
/** One in this many comes off as a whole sprig, as the tree was drawn with, and how much bigger that is than a leaf. */
const SPRIG = 4, BIG = 1.9;
interface Shed { fall: Fall; /** where in the mesh each of its leaves is, -1 for one that had to make room */ slots: number[]; /** which of them have come to rest and are drawn for good */ down: boolean[]; done: boolean }

/** The leaves that have come out of trees. While none have, none of this is drawn. */
export class LeavesDrawn {
  private mesh: THREE.Mesh; private pos: Track; private nor: Track; private uv: Track; private col: Track; private shed = new Map<number, Shed>(); /** whose each leaf is, and which of theirs */ private owner = new Int32Array(MOST).fill(-1); private which = new Int32Array(MOST); private next = 0; private who: LooseThings | null = null; private turn = -1;
  constructor(group: THREE.Group, mesh: (b: Batch) => THREE.Mesh) {
    const n = MOST * EACH, zero = (k: number) => new Array<number>(n * k).fill(0), idx: number[] = [];
    for (let v = 0; v < n; v += EACH) { idx.push(v, v + 1, v + 4, v, v + 4, v + 3, v + 1, v + 2, v + 5, v + 1, v + 5, v + 4); }
    // a leaf that's come off doesn't bend from its stem as a plant does, which is what a little freedom says
    this.mesh = mesh({ pos: zero(3), nor: zero(3), uv: zero(2), col: zero(3), idx, free: new Array<number>(n).fill(0.01) }); this.mesh.visible = false; group.add(this.mesh);
    const track = (id: string) => new Track(this.mesh.geometry.getAttribute(id) as THREE.BufferAttribute); this.pos = track("position"); this.nor = track("normal"); this.uv = track("uv"); this.col = track("color");
  }
  /** Draws them as they are now. A match and a clip of it each have their own, and whoever is about to draw shows theirs. */
  show(who: LooseThings) {
    if (who === this.who && who.turn === this.turn) return; this.turn = who.turn; if (who !== this.who) { this.who = who; for (const i of [...this.shed.keys()]) this.back(i); }
    for (const [i, s] of this.shed) if (who.falls.get(i) !== s.fall) this.back(i);
    for (const [i, f] of who.falls) { const crown = who.list[i]?.crown; if (!crown || f.age < f.wait || !f.way) continue; let s = this.shed.get(i); if (!s) this.shed.set(i, (s = { fall: f, slots: [], down: [], done: false })); if (s.done) continue; this.take(i, s, crown); s.done = f.done; this.draw(s, crown); }
    this.mesh.visible = this.shed.size > 0; for (const a of [this.pos, this.nor, this.uv, this.col]) a.send();
  }
  /** Finds room for the leaves that have joined in since the last time. */
  private take(i: number, s: Shed, { tint, spray: [col, row] }: Crown) {
    for (let m = s.slots.length; m < s.fall.way!.sheets.length; m++) {
      const p = this.next, was = this.owner[p]!; this.next = (p + 1) % MOST; if (was >= 0) this.shed.get(was)!.slots[this.which[p]!] = -1; this.owner[p] = i; this.which[p] = m; s.slots[m] = p; s.down[m] = false; this.hide(p);
      const sprig = m % SPRIG === 0, [l, r, lo, hi] = sprig ? [(col + 0.02) / 4, (col + 0.98) / 4, (row + 0.02) / 4, (row + 0.98) / 4] : [LEFT, RIGHT, FOOT, HEAD], f = (sprig ? 1.15 : LIT) * (0.7 + ((m * 7) % 10) * 0.07), old = m % 11 === 3 ? 1.7 : 1; for (let c = 0; c < EACH; c++) { const o = (p * EACH + c) * 3, C = this.col.now, U = this.uv.now; U[(p * EACH + c) * 2] = l + ((r - l) * (c % 3)) / 2; U[(p * EACH + c) * 2 + 1] = c < 3 ? lo : hi; C[o] = tint[0] * f * old; C[o + 1] = tint[1] * f; C[o + 2] = tint[2] * f / old; } for (const a of [this.uv, this.col]) a.touch(p * EACH, (p + 1) * EACH);
    }
  }
  private back(i: number) { for (const p of this.shed.get(i)!.slots) if (p >= 0) { this.owner[p] = -1; this.hide(p); } this.shed.delete(i); }
  private hide(p: number) { this.pos.now.fill(0, p * EACH * 3, (p + 1) * EACH * 3); this.pos.touch(p * EACH, (p + 1) * EACH); }
  private p = new THREE.Vector3(); private q = new THREE.Quaternion();
  private draw({ fall, slots, down }: Shed, { leaf }: Crown) {
    const { p, q } = this, P = this.pos.now, N = this.nor.now, sheets = fall.way!.sheets, t = fall.age - fall.wait; let low = MOST, high = -1;
    for (let m = 0; m < slots.length; m++) {
      const slot = slots[m]!, s = sheets[m]!; if (slot < 0 || down[m] || flutter(s, t, p, q) === null) continue; if (t >= s.wait + s.lands) down[m] = true; if (slot < low) low = slot; if (slot > high) high = slot;
      // there can be well over a thousand in the air, so which way each lies is worked out once for all its corners: across it, out of its face and along its rib
      const { x, y, z, w } = q, sprig = m % SPRIG === 0, long = leaf * (0.65 + ((m * 5) % 9) * 0.09) * (sprig ? BIG : 1), a = long * (sprig ? 0.5 : WIDE / 2), b = long * 0.07, ax = (1 - 2 * (y * y + z * z)) * a, ay = 2 * (x * y + w * z) * a, az = 2 * (x * z - w * y) * a, ux = 2 * (x * y - w * z), uy = 1 - 2 * (x * x + z * z), uz = 2 * (y * z + w * x), cx = (x * z + w * y) * long, cy = (y * z - w * x) * long, cz = (0.5 - x * x - y * y) * long;
      const up = uy < 0 ? -1 : 1, nx = ux * up, ny = uy * up + 0.45, nz = uz * up, L = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz);
      for (let c = 0, o = slot * EACH * 3; c < EACH; c++, o += 3) { const side = (c % 3) - 1, end = c < 3 ? -1 : 1, curl = side ? b : 0; P[o] = p.x + ax * side + ux * curl + cx * end; P[o + 1] = p.y + ay * side + uy * curl + cy * end; P[o + 2] = p.z + az * side + uz * curl + cz * end; N[o] = nx * L; N[o + 1] = ny * L; N[o + 2] = nz * L; }
    }
    if (high >= 0) for (const a of [this.pos, this.nor]) a.touch(low * EACH, (high + 1) * EACH);
  }
}
