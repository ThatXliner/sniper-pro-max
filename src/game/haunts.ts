import * as THREE from "three";

/** Metres you can shift and still be in the same spot. */
export const SPOT = 9;
/** Seconds without a sign of you before they start to lose interest, and how slowly they do: a camper picking them off now and then stays a camper. */
const HOLD = 20, COOL = 25;
/** How much one shot heard from a spot counts for, as a share of a kill from it, from a gun that takes a second or more to fire again. A quicker gun's shots count for less each, so a burst is about as much as one round. */
const SHOT = 0.25, BOLT = 1;
/** The most guesses at a spot it keeps averaging, so each one heard from there narrows it, and it can still follow you a few metres. */
const FIXES = 10;
export interface Haunt { /** where the killing is done from */ at: THREE.Vector3; /** which way you've been looking, flat, from where your kills fell */ watch: THREE.Vector3; kills: number; /** shots heard from there, a quick gun's counting for less each */ shots: number; /** how many guesses at where it is have gone into `at` */ fixes: number; /** seconds since anyone saw or heard you there */ quiet: number }

/**
 * What one side's bots know about where each enemy keeps killing them from.
 * It holds only what they could have noticed: a teammate dying, a shot heard, a glimpse. Where you really are never reaches it.
 */
export class Haunts {
  private all = new Map<number, Haunt>();
  /** kills each one has had since they last died, as the kill feed tells everybody */ private streaks = new Map<number, number>();
  /** @param patience kills from one spot before anyone acts on it */
  constructor(private patience: number, private byStreak = true) {}
  /** Someone fell at `victim` to a shot from `from`. A quiet gun gives less away. */
  killed(id: number, from: THREE.Vector3, victim: THREE.Vector3, weight = 1) {
    if (this.byStreak) this.streaks.set(id, (this.streaks.get(id) ?? 0) + weight);
    const dir = new THREE.Vector3().subVectors(victim, from).setY(0).normalize(), h = this.all.get(id);
    if (!h || h.at.distanceTo(from) > SPOT) { this.all.set(id, { at: from.clone(), watch: dir, kills: weight, shots: 0, fixes: 1, quiet: 0 }); return; }
    h.kills += weight; h.quiet = 0; h.fixes = Math.min(FIXES, h.fixes + 1); h.at.lerp(from, 0.35); turn(h.watch, dir, 0.4);
  }
  /** A shot from them was heard from about `at`, to within `slack` metres, going `dir`, from a gun that fires again in `cycle` seconds. Each one more from the same spot makes them surer it's there, and narrows where: they put each guess with the last few, as anybody can tell where a gun keeps going off from. Anywhere else, and a new spot starts. */
  heard(id: number, at: THREE.Vector3, dir: THREE.Vector3, slack: number, cycle = BOLT) {
    const h = this.all.get(id), going = new THREE.Vector3(dir.x, 0, dir.z).normalize(), shot = Math.min(1, cycle / BOLT);
    if (!h || h.at.distanceTo(at) > SPOT + slack) { const n: Haunt = { at: at.clone(), watch: going, kills: 0, shots: shot, fixes: 1, quiet: 0 }; this.all.set(id, n); return n; }
    h.shots += shot; h.quiet = 0; h.fixes = Math.min(FIXES, h.fixes + 1); h.at.lerp(at, 1 / h.fixes); turn(h.watch, going, 0.2); return h;
  }
  /** They saw or heard you here, to within `slack` metres. Anywhere else than your spot, and the spot is old news. */
  sign(id: number, at: THREE.Vector3, slack = 0) { const h = this.all.get(id); if (!h) return; if (h.at.distanceTo(at) > SPOT + slack) this.all.delete(id); else h.quiet = 0; }
  forget(id: number) { this.all.delete(id); }
  /** They died, so the streak is over. Where they were camping stays known, and cools as it would, in case they come back to it. */
  died(id: number) { this.streaks.delete(id); }
  update(dt: number) { for (const [id, h] of this.all) { h.quiet += dt; if (h.quiet <= HOLD) continue; const k = Math.exp(-dt / COOL); h.kills *= k; h.shots *= k; if (sure(h) < 0.4) this.all.delete(id); } }
  of(id: number) { return this.all.get(id); }
  /** 0 until they've had enough, then up to 1 as the kills and the shots heard from that spot go on. A long streak in the kill feed counts as much as the kills they saw come from there, while the spot is still live. */
  heat(id: number) { const h = this.all.get(id); return h ? THREE.MathUtils.clamp((Math.max(sure(h), h.quiet < HOLD ? this.streaks.get(id) ?? 0 : 0) - this.patience + 1) / 4, 0, 1) : 0; }
}
/** How sure they are of a spot, in kills from it: every shot heard from there adds to it. */
const sure = (h: Haunt) => h.kills + h.shots * SHOT;
/** Swings which way a spot looks `k` of the way to `to`. */
const turn = (watch: THREE.Vector3, to: THREE.Vector3, k: number) => { watch.lerp(to, k); if (watch.lengthSq() > 1e-4) watch.normalize(); else watch.copy(to); };
