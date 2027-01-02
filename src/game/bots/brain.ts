import { shoulder } from "../tactics";
import * as THREE from "three";
import { type Post } from "../../world/kit";
import { SWAYS, type Exit, type Order } from "../footwork";
import { type Grudge } from "../grudge";
import { type Haunt } from "../haunts";
import type { Way } from "../links";
import type { Bot, Squad } from "../bots";
import { plants } from "./combat";
import { UPON, STOMP, turn, FOVEA } from "./angles";

// Temporary vectors for this synchronous step. Copy before retaining a point.
const direction = new THREE.Vector3();
const point = new THREE.Vector3();

export type Brain =
  | {
      do: "travel";
      path: Way[];
      i: number;
      post: Post | null;
      stuck: number;
      /** the person whose spot this is a way round to */ after?: number;
      revenge?: Grudge;
      /** running for cover, so nothing slows it down */ bolt?: boolean;
      /** and in a panic, so nobody it sees stops it */ scared?: boolean;
      /** going to look where it last saw somebody */ hunt?: THREE.Vector3;
      /** and flat out, because now is the time */ rush?: boolean;
      /** waits until then for its smoke to open */ hold?: number;
      /** nothing it knows of says hurry, so it walks */ walk?: boolean;
      /** would put smoke down to get across somewhere it could be seen */ screen?: boolean;
      /** the closest it has come to the next stop on its way, which one that is, and since when */ best?: {
        i: number;
        far: number;
        since: number;
      };
    }
  | {
      do: "duel";
      until: number;
      /** which way it's dodging, and when it turns back */ side: 1 | -1;
      flip: number;
      low: boolean;
      /** stands still until then, between one way and the other */ still?: number;
    }
  | { do: "hide"; post: Post; until: number }
  | {
      do: "peek";
      post: Post;
      until: number;
      /** where to lean out to, and whether it crouches there */ at: THREE.Vector3;
      low: boolean;
      /** steps out fast */ keen?: boolean;
      /** how its legs mean to get it there */ how?: Exit;
    }
  | {
      do: "bait";
      post: Post;
      /** shows a shoulder here until `back` */ at: THREE.Vector3;
      back: number;
      /** then waits this long for a shot. Once one comes it's when to swing */ until: number;
      taken: boolean;
    }
  | { do: "search"; yaw: number; until: number }
  | { do: "think" }
  /** put here by hand, so it stays */
  | { do: "stand" }
  | { do: "dead"; at: number };
/** seconds before its next shot that one with no fight at all plants its feet: longer than any bolt takes, so it never steps between shots */
const PLANTED = 1.5;
/** Decides, once each time, what to do about a hit it lived through or an enemy it met in the open. */
export function wake(squad: Squad, b: Bot) {
  if (squad.now < b.blind || b.flee) return;
  const w = b.wound,
    f = b.skill.fight,
    clever = Math.random() < f;
  // a hit turns anybody round, whether or not they've the fight to do more about it, unless whoever it's fighting is in front of it. Somebody it only had in mind a moment ago is forgotten for it
  if (w && w !== b.felt) {
    b.felt = w;
    if (!b.seen) {
      b.target = null;
      squad.alert(b, squad.guess(b, w.from), 3);
    }
    if (clever && (b.brain.do === "peek" || b.brain.do === "bait")) {
      b.brain = { do: "hide", post: b.brain.post, until: squad.now + 0.7 + Math.random() };
      return;
    }
    if (clever && b.brain.do !== "hide" && !(b.brain.do === "travel" && b.brain.bolt) && squad.bolt(b, w.from)) return;
  }
  if (!f || !b.fresh || !b.seen || !b.target || b.react > 0.12) return;
  b.fresh = false;
  // caught out in the open: dodge and shoot, or get behind something
  if (b.brain.do !== "travel" || b.brain.bolt) return;
  if (!clever) return;
  const far = b.target.pos.distanceTo(b.pos) > 26 * squad.near;
  if (
    (b.drill.charge > 0 ||
      b.reload > 0 ||
      b.hp < 60 ||
      (!b.brain.rush && Math.random() < (far ? /* a street's length away is no place to stand and dance */ 0.75 : 0.35))) &&
    squad.bolt(b, b.target.pos)
  )
    return;
  // only a sweat dances for somebody that far off. Anyone else carries on and shoots from where it is
  if (far && b.skill.fight < 0.9) return;
  squad.release(b);
  b.brain = {
    do: "duel",
    until: squad.now + 1.4 + Math.random() * 1.6,
    side: Math.random() < 0.5 ? 1 : -1,
    flip: squad.now + 0.3 + Math.random() * 0.5,
    low: false,
  };
}
/** Goes to see whether they're still where it lost them. Only a few at a time. */
function hunt(squad: Squad, b: Bot) {
  b.chase = false;
  const l = b.memory.lost;
  if (
    !l ||
    squad.now > l.until ||
    squad.bots.filter((o) => o !== b && o.alive && o.team === b.team && o.brain.do === "travel" && o.brain.hunt).length >=
      b.skill.push
  )
    return false;
  const c = squad.craft(b),
    ahead = c && Math.random() < c.read ? squad.headed(b) : null;
  if (ahead) l.at = ahead;
  squad.pathBudget--;
  const path = squad.way(b, l.at, squad.ways(b));
  if (!path?.length || path.at(-1)!.distanceTo(l.at) > 4) return false;
  squad.release(b);
  b.brain = { do: "travel", path, i: 0, post: null, stuck: 0, hunt: l.at.clone() };
  l.until = squad.now + 12;
  return true;
}

/** After checking an empty corner, sweep either side before giving up. */
function finishHunt(squad: Squad, b: Bot, at: THREE.Vector3, rush: boolean) {
  b.memory.lost = null;
  if (b.memory.sighting && b.memory.sighting.at.distanceToSquared(at) < 1) b.memory.sighting = null;
  if (rush || !squad.craft(b)?.read) {
    b.brain = { do: "think" };
    return;
  }
  b.brain = { do: "search", yaw: Math.atan2(b.pos.x - at.x, b.pos.z - at.z), until: squad.now + 1.6 };
}
export function act(squad: Squad, b: Bot, dt: number) {
  const cautious =
    b.fear.cautious && b.skill.shoots && !(b.seen && b.target && b.target.pos.distanceToSquared(b.pos) < UPON * UPON);
  if (cautious) b.chase = false;
  if (
    b.chase &&
    !b.home &&
    !b.target &&
    b.brain.do !== "think" &&
    b.brain.do !== "bait" &&
    b.reload <= 0 &&
    squad.pathBudget > 0 &&
    !(b.brain.do === "travel" && b.brain.bolt)
  )
    hunt(squad, b);
  const br = b.brain,
    after = br.do === "travel" && br.after !== undefined ? (br.revenge ?? squad.haunts[b.team].of(br.after)) : undefined,
    want = b.movement.set(0, 0, 0);
  let go = false,
    run = false,
    low = false;
  switch (br.do) {
    case "dead":
      return;
    case "think":
      if (squad.pathBudget-- > 0) squad.plan(b);
      break;
    case "stand":
      if (b.home!.at.distanceTo(b.pos) > 1.5) b.brain = { do: "think" };
      break;
    case "search":
      if (b.seen || squad.now >= br.until) b.brain = { do: "think" };
      break;
    case "bait": {
      const g = br.taken || squad.now > br.back ? direction.set(...br.post.cover) : br.at;
      go = want.subVectors(g, b.pos).setY(0).length() > 0.12;
      if (squad.now > br.until) {
        if (br.taken) out(squad, b, br.post, true);
        else b.brain = { do: "hide", post: br.post, until: squad.now + 0.2 + Math.random() * 0.6 };
      }
      break;
    }
    case "duel": {
      const t = b.target;
      if (!t || !b.seen || b.reload > 0 || squad.now > br.until) {
        if (!t || !b.memory.lost || !squad.bolt(b, b.memory.lost.at)) b.brain = { do: "think" };
      } else {
        // the sweaty ones cut back and forth hard; the rest sway, slower and less often. Each keeps its own beat, so you can learn it and match it, and the sweatier one is the more it breaks the beat once you have
        const f = b.skill.fight,
          mix = f ** 4;
        if (squad.now > br.flip) {
          br.side = br.side === 1 ? -1 : 1;
          br.flip = squad.now + b.personality.beat * (2.5 - 1.5 * f) * (1 + mix * (Math.random() - 0.5));
          br.low = Math.random() < f * f * 0.25;
          // A low-fight bot plants between brief side steps.
          if (f < 0.35) br.still = squad.now + 0.72 * (br.flip - squad.now);
          else if (Math.random() > f) br.still = squad.now + 0.25 + Math.random() * 0.3;
        }
        const to = direction.subVectors(t.pos, b.pos).setY(0),
          L = to.length();
        to.divideScalar(L || 1);
        const step = () =>
            want
              .set(-to.z * br.side, 0, to.x * br.side)
              .addScaledVector(to, L > b.drill.range * 1.2 ? 0.5 : L < 7 ? -0.5 : 0)
              .normalize(),
          open = () => squad.nav.floor(point.copy(b.pos).addScaledVector(want, 0.8)) !== null;
        step();
        go = !(br.still && squad.now < br.still);
        low = br.low;
        if (!open()) {
          br.side = br.side === 1 ? -1 : 1;
          step();
          if (!open()) go = false;
        }
      }
      break;
    }
    case "travel": {
      if (
        br.after !== undefined &&
        (!after || (br.revenge && b.memory.grudge !== br.revenge) || swept(squad, b, after, br.after, !br.revenge))
      ) {
        b.brain = { do: "think" };
        break;
      }
      if (
        br.hunt &&
        !b.seen &&
        br.hunt.distanceTo(b.pos) < 6 &&
        squad.world.clear(b.rig.j.head, point.set(br.hunt.x, br.hunt.y + 1.2, br.hunt.z), -1, b.team) &&
        !squad.hooks.smoked(b.rig.j.head, point)
      ) {
        finishHunt(squad, b, br.hunt, !!br.rush);
        break;
      }
      const p = br.path[br.i];
      if (b.feet!.lost) {
        b.feet!.lost = false;
        b.brain = { do: "think" };
      } else if (!p) {
        b.brain = br.post ? { do: "hide", post: br.post, until: squad.now + 0.2 + Math.random() * 0.7 } : { do: "think" };
      } else {
        const L = want.subVectors(p, b.pos).setY(0).length();
        go = true;
        // the gun comes up for a fight, and for the last few metres to where it last saw somebody
        run =
          !!br.scared ||
          (!br.walk &&
            !(
              b.seen &&
              b.reload <= 0 &&
              (b.react <= 0 ||
                /* somebody right there stops it short, before it has decided anything */ b.target!.pos.distanceTo(b.pos) < STOMP)
            ) &&
            !(br.hunt && !br.rush && br.hunt.distanceTo(b.pos) < 12) &&
            !(br.revenge && br.revenge.at.distanceTo(b.pos) < 15));
        if (br.hold && squad.now < br.hold) {
          go = false;
          low = true;
        }
        // a sitting duck stops where it is when it sees you
        const duck = !b.skill.shoots && b.seen && !!b.target && squad.rival(b.target);
        if (duck) go = false;
        br.stuck = !duck && !(br.hold && squad.now < br.hold) && b.vel.lengthSq() < 0.3 ? br.stuck + dt : 0; // one that slid down a bank keeps running at it and sliding back, never still and never any closer
        if (!br.best || br.best.i !== br.i || duck || !go || L < br.best.far - 0.3)
          br.best = { i: br.i, far: L, since: squad.now };
        if (br.stuck > 1.1 || squad.now - br.best.since > 3) b.brain = { do: "think" };
      }
      break;
    }
    case "hide":
      go =
        want
          .subVectors(direction.set(...br.post.cover), b.pos)
          .setY(0)
          .length() > 0.25;
      low = !!br.post.crouch;
      if (squad.now > br.until + (cautious ? 0.85 : 0) && b.reload <= 0 && !b.cook && !tease(squad, b, br.post))
        out(squad, b, br.post);
      break;
    case "peek":
      if (want.subVectors(br.at, b.pos).setY(0).length() > 0.22) go = true;
      else low = br.low;
      if (cautious && !br.keen && squad.now > br.until - 0.4 * b.skill.peek)
        b.brain = { do: "hide", post: br.post, until: squad.now + 0.5 };
      else if (b.reload > 0) b.brain = { do: "hide", post: br.post, until: squad.now + b.reload };
      else if (squad.now > br.until)
        b.brain =
          Math.random() < (b.skill.roam ?? (!b.skill.fight ? 0.3 : squad.now - b.lastSeen > 4 ? 0.55 : 0.25))
            ? { do: "think" }
            : {
                do: "hide",
                post: br.post,
                until: squad.now + (0.5 + Math.random() * 1.0) / Math.sqrt(Math.min(1, b.skill.peek)),
              };
      break;
    default:
      br satisfies never;
  }
  if (b.cook) go = low = false;
  // most scoped shots below Sweaty are taken standing still: it moves while the bolt goes back, then plants its feet for the next one. The calmer it is the sooner it plants, so one with no fight just stands and shoots. Running for cover it doesn't shoot those at all
  if (
    plants(b) &&
    b.seen &&
    b.react <= 0.15 &&
    b.reload <= 0 &&
    b.nextShot < 0.3 + PLANTED * Math.max(0, 1 - b.skill.fight / SWAYS) &&
    !(br.do === "travel" && br.bolt)
  )
    go = false;
  if (squad.now < b.blind) low = true;
  else if (b.flee) {
    if (squad.now > b.flee.until) {
      b.flee = null;
      b.brain = { do: "think" };
    } else if (squad.now > b.flee.at) {
      want.subVectors(b.pos, b.flee.from);
      go = true;
      low = false;
    }
  }
  if (go) want.setY(0).normalize();
  else want.set(0, 0, 0);
  // one standing in another steps out of it
  for (const o of squad.bots)
    if (o !== b && o.alive) {
      const dx = b.pos.x - o.pos.x,
        dz = b.pos.z - o.pos.z,
        d2 = dx * dx + dz * dz;
      if (d2 < 0.7 && d2 > 1e-4 && Math.abs(b.pos.y - o.pos.y) < 1) {
        const k = (0.7 - d2) * 1.6;
        want.x += dx * k;
        want.z += dz * k;
        go = true;
      }
    }
  tread(squad, b, want, go, run, low, dt);
}
/** Tells its legs what the head wants: which way, whether flat out, whether low. How fast that is and what it looks like is up to them, the same as yours. */
function tread(squad: Squad, b: Bot, want: THREE.Vector3, go: boolean, run: boolean, low: boolean, dt: number) {
  const br = b.brain,
    f = b.feet!,
    fled = !!b.flee && squad.now > b.flee.at,
    mood: Order["mood"] = fled
      ? "flee"
      : br.do === "travel"
        ? br.bolt
          ? "bolt"
          : "travel"
        : br.do === "duel" || br.do === "peek" || br.do === "hide"
          ? br.do
          : "idle";
  want.y = 0;
  if (go && want.lengthSq() > 1e-4) want.normalize();
  else want.set(0, 0, 0);
  const trouble = b.target
      ? b.seen
        ? b.target.pos
        : b.memory.lost?.at
      : b.memory.mind && squad.now < b.memory.mind.until
        ? b.memory.mind.at
        : b.memory.lost && squad.now < b.memory.lost.until
          ? b.memory.lost.at
          : null,
    post = "post" in br ? br.post : null;
  f.step(dt, {
    mood,
    want,
    run: squad.now > b.blind && (mood === "flee" || mood === "bolt" || (mood === "travel" && go && run)),
    low,
    gaze: trouble ?? null,
    home: !!post,
    cover: post ? point.set(...post.cover).clone() : undefined,
    way: br.do === "travel" && !fled && go ? br : undefined,
    peek: br.do === "peek" ? br : undefined,
  });
  // out of the world, or stuck where no key gets it out: it starts again, as you would
  if (f.stranded) squad.spawn(b);
}

/** Close enough to see the spot for itself. If nobody's there, word gets round. */
function swept(squad: Squad, b: Bot, h: Pick<Haunt, "at">, id: number, share: boolean) {
  if (b.seen || h.at.distanceTo(b.pos) > 7) return false;
  const eye = b.rig.j.head,
    at = point.set(h.at.x, h.at.y + 1.2, h.at.z);
  if (!share && Math.abs(turn(Math.atan2(eye.x - at.x, eye.z - at.z) - b.yaw)) > FOVEA) return false;
  if (!squad.world.clear(eye, at, -1, b.team) || squad.hooks.smoked(eye, at)) return false;
  if (share) squad.haunts[b.team].forget(id);
  return true;
}

/** Steps out of cover. `keen` means now, and all the way. */
export function out(squad: Squad, b: Bot, post: Post, keen = false) {
  // sometimes a quick look, sometimes a long one, not always as far out or as tall
  const br = (b.brain = {
    do: "peek" as const,
    post,
    until:
      squad.now + (Math.random() < b.skill.wits * 0.3 ? 0.9 : 1.5 + Math.random() * 1.5) * b.skill.peek + b.drill.charge * 0.6,
    at: new THREE.Vector3(...post.cover).lerp(direction.set(...post.peek), 0.8 + Math.random() * 0.2),
    low: !!post.crouch || Math.random() < b.skill.wits * 0.25,
    keen,
  });
  // A marksman watching a known perch sticks with the angle until there is a reason to duck.
  if (
    b.skill.spite &&
    b.drill.charge > 0 &&
    b.memory.mind &&
    b.memory.mind.until - squad.now > 5 &&
    squad.hot(b)?.h.at === b.memory.mind.at
  )
    br.until = Math.max(br.until, squad.now + 4);
  if (keen) {
    br.at.set(...post.peek);
    br.until = Math.max(br.until, squad.now + 1.6);
  }
  const how = b.feet!.exit(br.at, keen, keen ? 0.85 : (b.skill.craft?.leap ?? 0));
  b.brain = { ...br, how };
  if (how) b.brain.low = false;
}
/** Shows a shoulder to somebody who was watching a moment ago. Not twice in a row, or nobody would fall for it. */
function tease(squad: Squad, b: Bot, post: Post) {
  const c = b.skill.craft;
  if (!c || squad.now - b.baited < 7 || Math.random() >= c.bait) return false;
  const foe = squad
    .rivals()
    .filter((p) => p.alive && p.team !== b.team)
    .map((p) => squad.word(b, p.id))
    .find((s) => s && squad.now - s.t < 7);
  if (!foe) return false;
  const at = shoulder(squad.world, foe.at, new THREE.Vector3(...post.cover), new THREE.Vector3(...post.peek));
  if (!at) return false;
  b.baited = squad.now;
  b.brain = { do: "bait", post, at, back: squad.now + 0.4 + at.distanceTo(b.pos) / 3.6, until: squad.now + 1.7, taken: false };
  b.memory.mind = { at: foe.at, until: squad.now + 4 };
  return true;
}
