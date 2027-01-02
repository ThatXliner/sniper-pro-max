import * as THREE from "three";
import { type Actor } from "../actor";
import type { Bot, Squad } from "../bots";

/** A local call, then one retelling. Both describe the original moment. */
export function call(squad: Squad, b: Bot, who: Actor, at: THREE.Vector3) {
  const t = squad.now,
    life = b.life;
  const send = (speaker: Bot, place: THREE.Vector3, relay: boolean) => {
    const angle = Math.random() * Math.PI * 2,
      error = relay ? 4 : 1;
    const guess = place.clone();
    guess.x += Math.cos(angle) * error;
    guess.z += Math.sin(angle) * error;
    const report = { who, at: guess, going: new THREE.Vector3(), t, relay, until: t + (relay ? 4 : 6) };
    for (const o of squad.bots) {
      if (
        o === speaker ||
        o === b ||
        o.team !== b.team ||
        !o.alive ||
        !squad.teamwork(o) ||
        o.pos.distanceToSquared(speaker.pos) >= 900
      )
        continue;
      if (
        o.target ||
        o.lastSeen >= t ||
        (o.memory.report && o.memory.report.t >= t) ||
        (squad.sights[o.team].get(who.id)?.t ?? -Infinity) > t
      )
        continue;
      o.memory.report = report;
      o.memory.lost = { at: guess, until: report.until };
      if (!relay)
        squad.say(() => {
          if (
            o.alive &&
            o.memory.report === report &&
            squad.teamwork(o) &&
            who.alive &&
            squad.bots.includes(o) &&
            squad.rivals().includes(who)
          )
            send(o, guess, true);
        });
    }
    return report;
  };
  squad.say(() => {
    if (
      !b.alive ||
      b.life !== life ||
      !squad.bots.includes(b) ||
      !squad.teamwork(b) ||
      !who.alive ||
      !squad.rivals().includes(who)
    )
      return;
    const report = send(b, at, false);
    if (b.seen && b.target === who && b.memory.lost) squad.pair(b, report);
  });
}
