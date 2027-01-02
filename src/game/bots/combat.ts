import * as THREE from "three";
import { noTags, type Person } from "../actor";
import { scoped } from "../arsenal";
import { aims, earshot, holdover, manual, picture, rapid, unscopes } from "../config";
import { AIMED, aimed, bracing, kickOf, ledged, scatter, spreadOf, zeroed } from "../recoil";
import { TURN } from "../footwork";

import type { Bot, Squad } from "../bots";
import { turn } from "./angles";

// Temporary vectors for this synchronous step. Copy before retaining a point.
const direction = new THREE.Vector3();
const point = new THREE.Vector3();
const velocity = new THREE.Vector3();

/** How far up an unscoped sight a bot waits before it chooses to fire, unless it means to snap the shot off at AIMED. */
const READY = 0.62;
/** How a bot's aim settles: to a twentieth in `settle` seconds, and never under a fifth of where it began. It opens by this much for each radian a second its view turns and each metre a second it moves, and more in the air. */
const NARROW = 3,
  FLOOR = 0.2,
  TURNED = 0.012,
  MOVED = 0.002,
  AIRBORNE = 0.01;
/** Radians a second it can follow somebody across its view and still settle half as fast, for a bot that settles in a second: a slower one follows slower, and tracking skill makes up some of it. */
const FOLLOW = 1.1;
/** Metres inside which it fires from the hip without waiting for the sight. */
const CLOSE = 8;
/** Metres inside which a scope is no use, so it fires a scoped rifle from the hip as you would. */
const HIP = 5;
/** Nobody waits for a perfect picture: after this share of its settle time on somebody, it takes a shot twice as far off as it likes, and farther the longer it holds. */
const PATIENT = 0.5;
/** Metres past which it grows impatient faster in step with the range, so a long shot it holds for keeps the same feel in time as a short one, and it never stands out there waiting for the perfect picture a long way off needs. */
const LONG = 25;
/** How well it follows somebody crossing its view, the same on either side. */
function track(b: Bot) {
  return b.skill.craft?.track ?? 0;
}
/** How much of the lead a round's flight needs it gives a moving target. */
function lead(b: Bot) {
  return 0.6 + 0.4 * track(b);
}
/** Radians its aim is off by when it first has somebody in view. */
export function wide(b: Bot) {
  return THREE.MathUtils.degToRad(b.skill.aim);
}
/** How far into its sight the bot waits before the shot: a full scope-in, or just true for a quickscope. */
function sighted(b: Bot, gun: Bot["gun"]) {
  return b.snap ? AIMED : picture(gun) ? 1 : READY;
}
export function plants(b: Bot) {
  return b.steady && scoped(b.held);
}
export function shoot(squad: Squad, b: Bot, dt: number) {
  const t = b.target,
    sk = b.skill,
    speedSq = b.vel.x * b.vel.x + b.vel.z * b.vel.z,
    up = b.aim;
  let ty: number,
    tp = 0,
    far = 0,
    on = false,
    fog: Bot["fog"] = null;
  b.react -= dt;
  b.nextShot -= dt;
  b.cool -= dt;
  b.draw -= dt;
  b.kick.cool(dt);
  b.kick.settle(dt);
  const { gun, drill } = b,
    marks = drill.charge > 0,
    pins = squad.pins(b),
    busy = !!b.cook || (!!b.feet && b.feet.heading !== null) || b.brain.do === "bait";
  if (b.reload > 0) {
    b.reload -= dt;
    if (b.reload <= 0) b.mag = gun.mag;
  } else if (b.mag <= 0 || (!t && b.mag < gun.mag * 0.4 && squad.now - b.lastSeen > 2)) {
    b.reload = gun.reload;
    b.burst = 0;
    if (squad.unmanned) squad.reloading(b);
  }
  if (t && (b.seen || squad.now - b.lastSeen < (pins ? 2.5 : 0.8))) {
    const decoy = b.seen && t.human ? (t as Person).decoy : null,
      eye = b.rig.j.head,
      going = velocity.set(0, 0, 0);
    const c = decoy
      ? point.copy(decoy.pos).setY(decoy.pos.y + 1.2)
      : b.seen
        ? /* where they were a reaction ago, and which way they were going, but never from before it caught sight of them: it can't aim at what it didn't see */ (squad.past
            .get(t)
            ?.when(Math.max(squad.now - sk.lag, b.since), point, going) ?? t.chest(point))
        : b.memory.lost
          ? /* out of sight: the corner they went behind, not where they are now */ point
              .copy(b.memory.lost.at)
              .setY(b.memory.lost.at.y + 1.2)
          : null;
    // it follows somebody moving steadily as you would, and only a change of direction catches it out. With nothing it saw to go on it holds its view
    if (!c) {
      ty = b.yaw;
      tp = b.pitch;
    } else {
      far = c.distanceTo(eye);
      if (!decoy && b.seen) c.addScaledVector(going, sk.lag + (far / gun.velocity) * lead(b));
      const v = direction.subVectors(c, eye);
      ty = Math.atan2(-v.x, -v.z);
      tp = Math.atan2(v.y, Math.hypot(v.x, v.z)) + holdover(gun, far);
      on = true;
    }
    b.aim += ((b.reload > 0 ? 0.3 : 1) - b.aim) * (1 - Math.exp(-10 * dt));
  } else {
    const br = b.brain,
      goal = br.do === "travel" ? br.revenge?.at : undefined,
      closing = goal && goal.distanceTo(b.pos) < 17 ? goal : null;
    const m = b.memory.mind && squad.now < b.memory.mind.until ? b.memory.mind.at : null,
      last =
        m ??
        closing ??
        (b.memory.lost && squad.now < b.memory.lost.until ? b.memory.lost.at : null) ??
        squad.hot(b)?.h.at ??
        (b.memory.watch &&
        squad.now < b.memory.watch.until &&
        (br.do === "peek" || br.do === "hide") &&
        br.post === b.memory.watch.post
          ? b.memory.watch.at
          : null);
    const wary =
      last &&
      (last === closing ||
        (sk.fight && (br.do === "peek" || br.do === "hide" || (br.do === "travel" && br.hunt && last.distanceTo(b.pos) < 14))));
    b.focus.shake(1);
    ty = wary
      ? Math.atan2(-(last.x - b.pos.x), -(last.z - b.pos.z))
      : m && (speedSq < 3.5 * 3.5 || b.memory.mind!.until - squad.now < 3)
        ? Math.atan2(-(m.x - b.pos.x), -(m.z - b.pos.z))
        : speedSq > 0.8 * 0.8
          ? Math.atan2(-b.vel.x, -b.vel.z) +
            (b.brain.do === "travel" && b.brain.walk
              ? /* a stroll is for looking about */ Math.sin(squad.now * 0.9 + b.id) * 0.6
              : 0)
          : // it never knows where you really are: it watches the last place it has word of, or sweeps the far end of the map
            last
            ? Math.atan2(-(last.x - b.pos.x), -(last.z - b.pos.z))
            : (b.home?.yaw ?? (b.team === 1 ? Math.PI : 0)) + Math.sin(squad.now * 0.6 + b.id) * 0.8;
    if (br.do === "search" && !m) {
      const side = b.id % 2 === 0 ? 1 : -1;
      ty = br.yaw + side * (br.until - squad.now > 0.8 ? 0.95 : -0.95);
    }
    if (wary && last) {
      const eye = b.rig.j.head;
      tp = Math.atan2(last.y + 1.2 - eye.y, Math.hypot(last.x - eye.x, last.z - eye.z));
    }
    b.aim +=
      ((b.reload > 0 ? 0 : br.do === "peek" || m || wary ? 0.85 : br.do === "search" ? 0.5 : 0) - b.aim) *
      (1 - Math.exp(-6 * dt));
    // a fresh cloud it means to shoot into gets its sight and its rounds, which go as wide as its aim does
    if (b.fog && squad.now < b.fog.until && b.fog.fire && b.fog.left > 0 && b.reload <= 0) {
      fog = b.fog;
      const v = direction
        .copy(fog.at)
        .setY(fog.at.y + 1.2)
        .sub(b.rig.j.head);
      far = v.length();
      ty = Math.atan2(-v.x, -v.z);
      tp = Math.atan2(v.y, Math.hypot(v.x, v.z));
      on = true;
      b.aim = Math.max(b.aim, 0.9);
    }
  }
  // you can't sprint with your eyes and your gun somewhere else, and neither can they
  if (b.feet && b.feet.heading !== null) {
    ty = b.feet.heading;
    tp = 0;
    b.aim = up * Math.exp(-14 * dt);
    on = false;
    b.flick = null;
  }
  // it looks round as people do: a moment taking in that something's there, then a swing quick to start that eases in, lands a little past and is pulled back
  let flicking = false;
  const fl = b.flick;
  if (fl && squad.now < fl.at) {
    ty = b.yaw;
    tp = b.pitch;
    on = false;
  } else if (fl) {
    if (!fl.from || !fl.to) {
      const dy = turn(ty - b.yaw),
        dp = tp - b.pitch,
        A = Math.hypot(dy, dp);
      fl.from = [b.yaw, b.pitch];
      fl.to = [b.yaw + dy * (1 + sk.rough), b.pitch + dp * (1 + sk.rough)];
      fl.dur = Math.max(sk.flick * Math.sqrt(A / (Math.PI / 2)), A / sk.turn);
      fl.at = squad.now;
    }
    /* a flick toward where it already looks takes no time, and a quick one's time is nothing but that */ const k =
        fl.dur > 0 ? Math.min(1, (squad.now - fl.at) / fl.dur) : 1,
      e = 1 - (1 - k) ** 3;
    ty = fl.from[0] + (fl.to[0] - fl.from[0]) * e;
    tp = fl.from[1] + (fl.to[1] - fl.from[1]) * e;
    on = false;
    flicking = true;
    if (k >= 1) {
      b.flick = null;
      b.focus.shake(1);
    }
  }
  // its eyes go where it means to look, off by however much its aim has yet to settle
  if (on) {
    ty += b.focus.x;
    tp += b.focus.y;
  }
  const behind = b.turnTo(
      ty,
      tp,
      flicking ? 1 : 1 - Math.exp(-(b.feet ? TURN : 9) * dt),
      flicking ? Infinity : sk.turn * dt,
      dt,
      on,
    );
  let least = 0;
  if (on) {
    const gait = b.gait, tracking = track(b);
    least = wide(b) * FLOOR + b.spin * TURNED * (1 - 0.6 * tracking) + gait.speed * MOVED + (gait.airborne ? AIRBORNE : 0);
    b.focus.step(dt, NARROW / sk.settle / (1 + ((b.spin * sk.settle) / (FOLLOW * (1 + 2 * tracking))) ** 2), least);
  }
  // its sight comes up and goes down as yours does, and a bolt to work takes it off the glass
  const hip = on && picture(gun) && far < HIP,
    want =
      (on || (b.brain.do === "peek" && b.aim > 0.5)) &&
      !hip &&
      !busy &&
      b.draw <= 0 &&
      (b.reload <= 0 || aims(gun, 1 - b.reload / gun.reload, true)) &&
      !unscopes(gun, manual(gun) && b.cool > 0);
  b.ads = THREE.MathUtils.clamp(b.ads + (want ? dt / gun.ads : -dt / (gun.ads * 0.7)), 0, 1);
  if (fog) {
    if (
      b.nextShot <= 0 &&
      b.ads >= sighted(b, gun) &&
      behind < 0.05 &&
      b.draw <= 0 &&
      b.cool <= 0 &&
      b.mag > 0 &&
      !busy &&
      sk.shoots &&
      !(plants(b) && speedSq > 1)
    ) {
      fog.left--;
      fire(squad, b);
      b.snap = Math.random() < sk.quick;
      b.nextShot = 0.5 + Math.random() * 0.9;
    }
    return;
  }
  if (!on || !t) return;
  if (
    b.react > 0 ||
    squad.now - b.since < sk.lag ||
    !(b.seen || (!marks && b.skill.fight > 0.5 && squad.now - b.lastSeen < (pins ? 2.5 : 0.5))) ||
    b.reload > 0 ||
    b.draw > 0 ||
    b.cool > 0 ||
    b.mag <= 0 ||
    busy ||
    !sk.shoots ||
    (plants(b) && speedSq > 1 && !hip)
  )
    return;
  const pulls = () => {
      b.burst = b.burst > 0 ? b.burst - 1 : drill.pull[0] + Math.floor(Math.random() * (drill.pull[1] - drill.pull[0] + 1)) - 1;
      fire(squad, b);
      b.steady = Math.random() < sk.steady;
    },
    rest = () => drill.rest[0] + Math.random() * (drill.rest[1] - drill.rest[0]);
  // the rest of a burst goes with the trigger held; a fresh pull waits for the sight to be up and the aim to settle, as far as the level wants or as far as it will go
  if (
    b.burst > 0 ||
    (b.nextShot <= 0 &&
      (b.ads >= sighted(b, gun) || far < (picture(gun) ? HIP : CLOSE)) &&
      ((b.focus.wide + behind) * far <=
        sk.sure * (1 + (sk.keen * Math.max(1, far / LONG) * (squad.now - b.since)) / (sk.settle * PATIENT)) ||
        (b.focus.wide < least * 1.15 && behind < b.focus.wide)))
  ) {
    pulls();
    b.snap = Math.random() < sk.quick;
    if (b.burst <= 0) b.nextShot = rest();
  }
}
export function fire(squad: Squad, b: Bot) {
  const g = b.gun,
    o = b.rig.j.head.clone(),
    gait = b.gait,
    d = b.view(new THREE.Vector3(), squad.now),
    deg = Math.PI / 180;
  // the gun's own round, as if a person had fired it from where its eyes are, along its view
  const braced = bracing(g, gait, b.crouch > 0.5, () => ledged(squad.world, o, d, b.pos.y));
  zeroed(scatter(d, spreadOf(g, gait, b.ads, b.kick.heat, braced)), velocity.set(Math.cos(b.yaw), 0, -Math.sin(b.yaw)), g);
  squad.bullets.fire({
    origin: o,
    muzzle: b.rig.breech,
    dir: d,
    speed: g.velocity,
    drop: g.drop,
    power: g.power,
    from: b,
    gun: g,
    slack: 0,
    tags: noTags(),
    ...tracer(b),
  });
  const m = b.kick.shot(g, kickOf(g, braced), aimed(b.ads, braced));
  b.pitch = Math.min(1.54, b.pitch + m.up * deg);
  b.yaw -= m.right * deg;
  b.cool = g.cycle + (g.auto ? THREE.MathUtils.clamp(b.cool, -0.017, 0) : 0);
  b.recoil = 1;
  b.mag--;
  squad.hooks.shot(b, { origin: o, dir: d, speed: g.velocity });
  if (squad.unmanned) squad.heard(b, o, d, earshot(g, g.suppressed), g.cycle);
}
/** How a bot's round is drawn: coloured by side, so you can tell whose it is. It flies as fast as yours would. */
export const tracer = (b: Bot) => ({ color: b.team === 1 ? 0xff5a3c : 0x59c8ff, wake: !rapid(b.gun), light: rapid(b.gun) });
