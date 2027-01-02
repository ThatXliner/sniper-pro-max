import * as THREE from "three";
import { type Actor, type Person } from "../actor";
import type { Bot, Squad } from "../bots";
import { turn, ACROSS, UPDOWN, CORNER, FOVEA, UPON } from "./angles";
import { wide } from "./combat";
import { call } from "./teamwork";

// Temporary vectors for this synchronous step. Copy before retaining a point.
const eyePoint = new THREE.Vector3();
const headPoint = new THREE.Vector3();
const chestPoint = new THREE.Vector3();

export function look(squad: Squad, b: Bot, dt: number) {
  if (squad.now < b.blind) {
    b.flinch = Math.max(b.flinch, 0.7);
    return;
  }
  b.nextLook -= dt;
  if (b.nextLook <= 0) {
    b.nextLook = 0.12 + Math.random() * 0.06;
    const took = Math.min(0.3, squad.now - b.looked);
    b.looked = squad.now;
    // it sees what you would from where it's looking, and somebody in view still has to catch its eye
    const eye = eyePoint.copy(b.rig.j.head),
      pitch = THREE.MathUtils.clamp(b.pitch, -0.9, 0.9);
    let best: Actor | null = null,
      bs = Infinity;
    const consider = (a: Actor) => {
      if (a.team === b.team) return;
      if (!a.alive) {
        b.memory.spot.delete(a.id);
        return;
      }
      const had = b.memory.spot.get(a.id) ?? 0,
        fade = () => {
          if (had) b.memory.spot.set(a.id, Math.max(0, had - took * 0.5));
        };
      const c = a.chest(chestPoint),
        D = c.distanceTo(eye);
      if (D > 95 * (b.drill.charge > 0 ? squad.reach : 1)) return fade();
      const dx = c.x - eye.x,
        dz = c.z - eye.z,
        side = Math.abs(turn(Math.atan2(-dx, -dz) - b.yaw));
      if (side > ACROSS + CORNER) return fade();
      const up = Math.abs(Math.atan2(c.y - eye.y, Math.hypot(dx, dz)) - pitch);
      if (up > UPDOWN + CORNER) return fade();
      const hd = a.head(headPoint),
        w = squad.world,
        hid = squad.hid,
        k = Math.min(a.id, b.id) * 4096 + Math.max(a.id, b.id),
        seen =
          w.clear(eye, hd, hid.get(k), b.team) ||
          (w.blocker >= 0 && hid.set(k, w.blocker), w.clear(eye, c, hid.get(k), b.team)) ||
          (w.blocker >= 0 && hid.set(k, w.blocker), false);
      if (!seen || squad.hooks.smoked(eye, c)) return fade();
      const now =
        a === b.target
          ? 1
          : Math.min(1, had + took * glance(squad, b, a, D, side, side > ACROSS || up > UPDOWN, hd, Math.hypot(side, up)));
      b.memory.spot.set(a.id, now);
      if (now < 1) return;
      const v = D * (a.human ? 0.8 : 1) - (a === b.target ? 8 : 0) - (squad.charging(b, a) ? 20 : 0);
      if (v < bs) {
        bs = v;
        best = a;
      }
    };
    for (const p of squad.people()) consider(p);
    for (const o of squad.bots) consider(o);
    let t = best as Actor | null;
    // somebody right on top of it before it has made up its mind to shoot
    if (t && (t !== b.target || b.react > 0) && t.pos.distanceTo(b.pos) < UPON) squad.panic(b, t, t.pos);
    if (t && !(b.brain.do === "travel" && b.brain.scared) && squad.charging(b, t)) squad.brace(b, t);
    // a glance this soon is as fast as anybody reacts, and coming back into view starts it again
    if (t && (t !== b.target || squad.now - b.lastSeen > 0.25)) {
      b.since = squad.now;
      b.burst = 0;
    }
    const met = t !== b.target,
      team = squad.teamwork(b);
    if (t && met) {
      b.react =
        b.skill.react * b.personality.pace +
        Math.random() * Math.min(0.35, b.skill.react * 1.3) +
        (t.human ? (t as Person).notice : 0);
      b.focus.reset(wide(b));
      b.fresh = true;
      b.chase = false;
      if (!b.flick) squad.flickTo(b, t.pos, squad.beat(b));
      // already looking down the right line with the gun up, so it's quicker
      const c = t.pos;
      if (b.skill.fight && b.aim > 0.5 && Math.abs(turn(Math.atan2(-(c.x - b.pos.x), -(c.z - b.pos.z)) - b.yaw)) < 0.35) {
        b.react *= 0.7;
        b.focus.reset(wide(b), b.skill.craft?.hold ?? 0);
      }
    }
    b.seen = !!t;
    if (t) {
      const seat = t.human ? (t as Person).decoy : null;
      const at = (seat?.pos ?? t.pos).clone(),
        rival = squad.rival(t);
      b.memory.watch = null;
      if (rival && !seat && b.skill.routes) b.memory.routes.observe(t, at, squad.now, b.life);
      b.memory.sighting = { who: t, at, going: seat ? new THREE.Vector3() : t.vel.clone().setY(0), t: squad.now, seen: true };
      if (b.memory.report?.who === t) b.memory.report = null;
      if ((rival && !seat) || (!t.human && b.skill.craft)) squad.haunts[b.team].sign(t.id, t.pos);
      b.target = t;
      b.memory.quarry = t.id;
      b.lastSeen = squad.now;
      b.memory.lost = { at, until: squad.now + 10 };
      if (met && rival && team) call(squad, b, t, at);
    } else if (squad.now - b.lastSeen > (squad.pins(b) ? 3 : 1.2)) {
      if (b.target && squad.rival(b.target) && b.target.alive && b.drill.charge === 0 && Math.random() < b.skill.fight)
        b.chase = true;
      b.target = null;
    }
  }
}
/** How fast, as a share a second, `b` picks out `a` somewhere in view. A runner, a gun going off or somebody close stands out; somebody still and low far off hardly does, and at the `edge` of its eye only movement shows at all. */
function glance(squad: Squad, b: Bot, a: Actor, D: number, side: number, edge: boolean, head: THREE.Vector3, off: number) {
  const moving = Math.min(1, Math.hypot(a.vel.x, a.vel.z) / 5),
    firing = squad.firing(a, squad.now - 1) ? 1 : 0,
    low = head.y - a.pos.y < 1.25 ? 0.5 : 1,
    near = THREE.MathUtils.clamp(20 / D, 0.12, 4);
  // somebody turning up where it was already looking for them is seen at once
  const { mind, lost } = b.memory;
  const sought =
    (mind && squad.now < mind.until && mind.at.distanceToSquared(a.pos) < 25) ||
    (lost && squad.now < lost.until && lost.at.distanceToSquared(a.pos) < 25)
      ? 5
      : 1;
  return (
    (edge ? 3 * moving + 5 * firing : (0.7 + 3 * moving + 5 * firing) * (1 + 0.8 * (1 - side / ACROSS))) *
    near *
    low *
    sought *
    (1 + 4 * b.skill.keen * Math.max(0, 1 - off / FOVEA)) *
    b.skill.eyes
  );
}
