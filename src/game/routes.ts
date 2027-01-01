import type { Vector3 } from "three";
import type { Actor } from "./actor";

type Rival = Pick<Actor, "deaths">;
type Passage = { at: Vector3; dx: number; dz: number; encounter: number; t: number; previous: number };
type Trail = { start: Vector3; last: Vector3; t: number; life: number; deaths: number; encounter: number; passages: Passage[] };
const MEMORY = 90;

/** One observer's memory. Only consecutive looks can trace a passage, but a
 * brief duck behind cover doesn't earn a second vote for the same crossing. */
export class Routes {
  private trails = new WeakMap<Rival, Trail>();

  observe(who: Rival, at: Vector3, now: number, life: number) {
    const trail = this.trails.get(who);
    if (!trail) {
      this.trails.set(who, { start: at.clone(), last: at.clone(), t: now, life, deaths: who.deaths, encounter: 0, passages: [] });
      return;
    }
    const gap = now - trail.t, newLife = life !== trail.life || who.deaths !== trail.deaths;
    if (newLife || gap >= 2) trail.encounter++;
    if (newLife || gap > 0.25 || trail.last.distanceToSquared(at) > 16) trail.start.copy(at);
    trail.last.copy(at); trail.life = life; trail.deaths = who.deaths; trail.t = now;
    const x = at.x - trail.start.x, z = at.z - trail.start.z;
    if (x * x + z * z < 16) return;
    trail.start.copy(at);
    const length = Math.hypot(x, z), dx = x / length, dz = z / length;
    const paths = trail.passages;
    for (const p of paths) {
      if (p.at.distanceToSquared(at) > 25 || p.dx * dx + p.dz * dz < 0.8) continue;
      if (p.encounter === trail.encounter) return;
      p.previous = p.t; p.t = now; p.encounter = trail.encounter;
      p.at.copy(at); p.dx = dx; p.dz = dz;
      return;
    }
    if (paths.length >= 24) paths.splice(paths.indexOf(paths.reduce((a, b) => a.t < b.t ? a : b)), 1);
    paths.push({ at: at.clone(), dx, dz, encounter: trail.encounter, t: now, previous: -Infinity });
  }

  /** Watch the far end of the most recently repeated crossing while both passes still count. */
  watch(who: Rival, now: number) {
    const trail = this.trails.get(who);
    if (!trail) return null;
    let best: Passage | null = null;
    for (const p of trail.passages) if (now - p.previous < MEMORY && (!best || p.t > best.t)) best = p;
    return best && { at: best.at.clone(), until: best.previous + MEMORY };
  }
}
