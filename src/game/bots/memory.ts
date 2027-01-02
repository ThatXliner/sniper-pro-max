import type { Actor } from "../actor";
import type { Post } from "../../world/kit";
import type { Sight } from "../tactics";
import { SPOT } from "../haunts";
import { GRUDGE_TIME, type Grudge } from "../grudge";
import { Routes } from "../routes";
import type { Vector3 } from "three";
type Clue = { at: Vector3; until: number };

export class BotMemory {
  mind: Clue | null = null;
  lost: Clue | null = null;
  quarry: number | undefined;
  spot = new Map<number, number>();
  grudge: Grudge | null = null;
  routes = new Routes();
  watch: { at: Vector3; until: number; post: Post } | null = null;
  report: (Sight & { who: Actor; relay: boolean; until: number }) | null = null;
  sighting: (Sight & { who: Actor }) | null = null;

  respawn() {
    this.mind = this.lost = this.sighting = this.report = null;
    this.quarry = undefined;
    this.spot.clear();
  }
  expire(now: number, actors: readonly Actor[], sounds: ReadonlyMap<number, Sight>) {
    const { report, grudge } = this;
    if (report && (report.until <= now || !report.who.alive || !actors.includes(report.who))) {
      if (this.lost?.at === report.at) this.lost = null;
      this.report = null;
    }
    if (this.sighting && !this.sighting.who.alive) this.sighting = null;
    if (!grudge) return;
    const { killer, t, at } = grudge;
    const sight = this.word(killer.id, now, sounds.get(killer.id));
    const moved = sight?.seen && sight.t > t && sight.at.distanceTo(at) > SPOT;
    if (!killer.alive || !actors.includes(killer) || now - t >= GRUDGE_TIME || moved) this.grudge = null;
  }

  word(id: number, now: number, sound?: Sight): Sight | undefined {
    const { sighting, report } = this;
    const heard = report?.who.id === id && report.until > now && report.t > (sound?.t ?? -Infinity) ? report : sound;
    return sighting?.who.id === id && sighting.who.alive && now - sighting.t < 10 && sighting.t >= (heard?.t ?? -Infinity)
      ? sighting
      : heard;
  }
}
