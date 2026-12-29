import * as THREE from "three";

/** Metres you can shift and still be in the same spot. */
export const SPOT = 9;
/** Seconds without a sign of you before they start to lose interest, and how slowly they do: a camper picking them off now and then stays a camper. */
const HOLD = 20, COOL = 25;
export interface Haunt { /** where the killing is done from */ at: THREE.Vector3; /** which way you've been looking, flat, from where your kills fell */ watch: THREE.Vector3; kills: number; /** seconds since anyone saw or heard you there */ quiet: number }

/**
 * What one side's bots know about where each enemy keeps killing them from.
 * It holds only what they could have noticed: a teammate dying, a shot heard, a glimpse. Where you really are never reaches it.
 */
export class Haunts {
  private all = new Map<number, Haunt>();
  /** kills each one has had since they last died, as the kill feed tells everybody */ private streaks = new Map<number, number>();
  /** @param patience kills from one spot before anyone acts on it */
  constructor(private patience: number) {}
  /** Someone fell at `victim` to a shot from `from`. A quiet gun gives less away. */
  killed(id: number, from: THREE.Vector3, victim: THREE.Vector3, weight = 1) {
    this.streaks.set(id, (this.streaks.get(id) ?? 0) + weight); const dir = new THREE.Vector3().subVectors(victim, from).setY(0).normalize(), h = this.all.get(id);
    if (!h || h.at.distanceTo(from) > SPOT) { this.all.set(id, { at: from.clone(), watch: dir, kills: weight, quiet: 0 }); return; }
    h.kills += weight; h.quiet = 0; h.at.lerp(from, 0.35); h.watch.lerp(dir, 0.4); if (h.watch.lengthSq() > 1e-4) h.watch.normalize(); else h.watch.copy(dir);
  }
  /** They saw or heard you here, to within `slack` metres. Anywhere else than your spot, and the spot is old news. */
  sign(id: number, at: THREE.Vector3, slack = 0) { const h = this.all.get(id); if (!h) return; if (h.at.distanceTo(at) > SPOT + slack) this.all.delete(id); else h.quiet = 0; }
  forget(id: number) { this.all.delete(id); }
  /** They died, so the streak is over. Where they were camping stays known, and cools as it would, in case they come back to it. */
  died(id: number) { this.streaks.delete(id); }
  update(dt: number) { for (const [id, h] of this.all) { h.quiet += dt; if (h.quiet > HOLD) h.kills *= Math.exp(-dt / COOL); if (h.kills < 0.4) this.all.delete(id); } }
  of(id: number) { return this.all.get(id); }
  /** 0 until they've had enough, then up to 1 as the kills from that spot go on. A long streak in the kill feed counts as much as the kills they saw come from there, while the spot is still live. */
  heat(id: number) { const h = this.all.get(id); return h ? THREE.MathUtils.clamp((Math.max(h.kills, h.quiet < HOLD ? this.streaks.get(id) ?? 0 : 0) - this.patience + 1) / 4, 0, 1) : 0; }
}
