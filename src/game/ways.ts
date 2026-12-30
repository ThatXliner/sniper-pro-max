import * as THREE from "three";
import type { Collision } from "../engine/world";
import type { Nav } from "./nav";

/** A way over something that can't be walked: straight up from `foot`, across at `over`, and down to `top`. `over` is a height, for the soles of the feet. */
export interface Way { foot: THREE.Vector3; over: number; top: THREE.Vector3; /** something's in the way and it squeezes past */ tight?: true }

/** Metres to the side hands find something to climb by, and the most a body gets across in the air once it's up. */
const SPAN = 12;
/** How far above the higher of the two ends a body may have to go to get past what's on the edge. */
const LIPS = [0.3, 1.2, 2.2, 3.4];
/** Metres two ways are apart at the bottom, so a few going up at once don't climb each other. */
const APART = 0.9;
const BESIDE = [[0.9, 0], [-0.9, 0], [0, 0.9], [0, -0.9], [0.65, 0.65], [-0.65, 0.65], [0.65, -0.65], [-0.65, -0.65]] as const;
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), DOWN = new THREE.Vector3(0, -1, 0);

/** Looks at a possible way that go into one step, so finding one never holds a frame up. */
const LOOKS = 12;
type Ask = [to: THREE.Vector3, least?: number, eye?: THREE.Vector3, open?: Uint8Array];

/** Finds the ways up to places nobody can walk to, so standing on a roof is never being out of reach. */
export class Ways {
  private memo = new Map<string, Way[]>(); private cells: number[] = []; private asked = new Map<string, Generator<void, Way[]>>();
  constructor(private world: Collision, private nav: Nav) {}
  /** What somebody at `p` is standing on or hanging over. */
  under(p: THREE.Vector3, out: THREE.Vector3) { const h = this.world.cast(A.copy(p).setY(p.y + 0.5), DOWN, 60); return out.copy(p).setY(h && p.y - h.point.y > 1.2 ? h.point.y : p.y); }
  /** Whether somebody can walk to `p`, or near enough to lay hands on whoever stands there. */
  walkable(p: THREE.Vector3) { const { nav } = this; for (const i of nav.around(p, 1.2, this.cells)) if ((nav.x[i]! - p.x) ** 2 + (nav.y[i]! - p.y) ** 2 + (nav.z[i]! - p.z) ** 2 < 1.45 ** 2) return true; return false; }
  /** Whether a body fits all the way along a way. */
  private fits(w: Way) {
    const { foot: f, top: t, over } = w; if (over - f.y > 0.4 && !this.world.clear(A.set(f.x, f.y + 0.9, f.z), B.set(f.x, over + 1.6, f.z))) return false;
    for (const lift of [0.5, 1.4]) if (!this.world.clear(A.set(f.x, over + lift, f.z), B.set(t.x, over + lift, t.z))) return false;
    return over - t.y < 0.4 || this.world.clear(A.set(t.x, over + 0.9, t.z), B.set(t.x, t.y + 0.4, t.z));
  }
  /** A way between two places, if there's one straight over, going no higher than it must. */
  over(foot: THREE.Vector3, top: THREE.Vector3): Way | null { const high = Math.max(foot.y, top.y); for (const lip of LIPS) { const w = { foot: foot.clone(), over: high + lip, top: top.clone() }; if (this.fits(w)) return w; } return null; }
  /** The best few ways to `to` from ground that can be walked to, the easiest first. Remembered for the half metre `to` is in.
   * @param least only from this far below, for somebody after a wall to climb and not a step
   * @param open only from cells with a 1 here
   * @param eye only from where somebody with their eyes here could see it coming */
  up(...ask: Ask): readonly Way[] { const key = this.key(ask), had = this.memo.get(key); if (had) return had; const g = this.find(...ask); for (;;) { const r = g.next(); if (r.done) return this.keep(key, r.value); } }
  /** The same, or null while `work` is still finding out. */
  ask(...ask: Ask): readonly Way[] | null { const key = this.key(ask), had = this.memo.get(key); if (!had && !this.asked.has(key)) this.asked.set(key, this.find(ask[0].clone(), ask[1], ask[2]?.clone(), ask[3])); return had ?? null; }
  /** One step's worth of finding out what's been asked. */
  work() { for (let n = 0; n < LOOKS; n++) { const e = this.asked.entries().next().value; if (!e) return; const r = e[1].next(); if (r.done) { this.asked.delete(e[0]); this.keep(e[0], r.value); } } }
  private key([to, least, eye]: Ask) { return `${Math.round(to.x * 2)},${Math.round(to.y * 2)},${Math.round(to.z * 2)},${least ?? -Infinity},${!!eye}`; }
  private keep(key: string, found: Way[]) { if (this.memo.size > 300) this.memo.delete(this.memo.keys().next().value!); this.memo.set(key, found); return found; }
  private *find(to: THREE.Vector3, least = -Infinity, eye?: THREE.Vector3, open?: Uint8Array): Generator<void, Way[]> {
    const { nav } = this, found: Way[] = [], tries: { i: number; cost: number }[] = [];
    // going up is slow, going along through the air looks wrong, and coming down from above costs next to nothing
    for (const i of nav.around(to, SPAN, this.cells)) { const flat = Math.hypot(nav.x[i]! - to.x, nav.z[i]! - to.z), rise = to.y - nav.y[i]!; if (rise < least || (open && !open[i])) continue; tries.push({ i, cost: (rise > 0 ? rise : -rise * 0.3) + flat * (flat > 3 ? 1.6 : 1) }); }
    tries.sort((a, b) => a.cost - b.cost); let looks = 0;
    for (const { i } of tries) { if (found.length >= 4 || looks++ > 400) break; yield; C.set(nav.x[i]!, nav.y[i]!, nav.z[i]!); if (found.some((w) => w.foot.distanceToSquared(C) < APART * APART)) continue; if (eye && !this.world.clear(eye, A.copy(C).setY(C.y + 1.4))) continue; const w = this.over(C, to); if (w) found.push(w); }
    // no way right onto the spot, so one to beside it, where hands still reach
    if (!found.length && looks) for (const [dx, dz] of BESIDE) { const t = new THREE.Vector3(to.x + dx, to.y, to.z + dz); for (const { i } of tries.slice(0, 160)) { yield; const w = this.over(C.set(nav.x[i]!, nav.y[i]!, nav.z[i]!), t); if (w) { found.push(w); break; } } if (found.length) break; }
    // hemmed in by beams or a chimney: it squeezes through from the nearest ground rather than leave anybody out of reach
    if (!found.length && tries.length && !eye) { const { i } = tries[0]!; C.set(nav.x[i]!, nav.y[i]!, nav.z[i]!); found.push({ foot: C.clone(), over: Math.max(C.y, to.y) + LIPS[0]!, top: to.clone(), tight: true }); }
    return found;
  }
  /** Forgets what it found, because something was built or knocked down. */
  clear() { this.memo.clear(); this.asked.clear(); }
}
