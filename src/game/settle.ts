import * as THREE from "three";
import type { Collision } from "../engine/collision";
import type { Nav } from "./nav";
import type { Works } from "./works";
import type { Horde } from "./zombies";

/** The share of what the next flag costs that's in the pot when the place it brings starts being built, behind everybody's back. */
export const AHEAD = 0.4;
/** Seconds of quiet the next wave never cuts into while a place that has been paid for is on its way, and the most it waits altogether. */
const KEEP = 4, PATIENCE = 40;
/** What the pot says should be got ready now, if anything. */
export const wanted = ({ coming: c, money }: Works) => (c && money >= c.price * AHEAD ? c.map : null);
/** Holds the next wave back while the place is about to change, for whoever owns the run. */
export class Lull {
  private held = 0;
  step(dt: number, works: Works, { phase }: Horde) { if (!works.due) this.held = 0; else if (phase.at === "rest" && phase.left < KEEP && this.held < PATIENCE) { this.held += dt; phase.left = KEEP; } }
}

/** How wide somebody is, with a little to spare, and what they step up without noticing. */
const GIRTH = 0.34, STEP = 0.45;
const A = new THREE.Vector3(), DOWN = new THREE.Vector3(0, -1, 0), ROOM = new THREE.Box3();
/** How far in from where they were somebody is looked for a place, in metres: walls move, and it's the inside of them people want to be on. */
const INWARD = 5;
/** Where somebody at `p` stands now the walls are others: right there if there's a floor under them and room for them, or else on open floor close by, on the side of `core`. */
export function settledAt(world: Collision, nav: Nav, p: THREE.Vector3, core: readonly [number, number, number]): THREE.Vector3 {
  const floor = world.cast(A.copy(p).setY(p.y + 0.9), DOWN, 2, 0, true);
  if (floor && floor.normal.y > 0.7) { const y = floor.point.y; ROOM.min.set(p.x - GIRTH, y + STEP, p.z - GIRTH); ROOM.max.set(p.x + GIRTH, y + 1.85, p.z + GIRTH); if (world.empty(ROOM) && !world.buried(A.copy(p).setY(y + 1))) return p.clone().setY(y + 0.02); }
  const inward = A.set(core[0] - p.x, 0, core[2] - p.z), from = p.clone().addScaledVector(inward, Math.min(1, INWARD / Math.max(1, inward.length())));
  for (const reach of [16, 60, 200]) { const i = nav.nearest(from, reach, undefined, 1, (k) => nav.cost[k] === 1 && !world.walled(nav.x[k]!, nav.z[k]!, GIRTH, nav.y[k]!)); if (i >= 0) return new THREE.Vector3(nav.x[i]!, nav.y[i]! + 0.02, nav.z[i]!); }
  return p.clone();
}
