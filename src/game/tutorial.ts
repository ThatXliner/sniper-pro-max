import * as THREE from "three";
import type { Action } from "../engine/keys";
import { SHAFT, STANDS, TARGETS, type Place } from "../world/maps/yard/layout";
import type { V3 } from "../world/parts/forms";
import { PISTOL, plain, weaponOf, type Legs, type Physics, type SandboxSetup, type Settings } from "./config";
import { AIR } from "./core";
import { BODY_RADIUS, CARVE, JUMP, SLIDE, SPRINT, TURNING, WALK, type MoveEvent, type Player } from "./player";

/*
 * The tutorial: a gallery of short lessons, each one move or one gun trick, all on the yard.
 * A lesson says what to press, watches for you doing it, and moves you on. Every lesson is a row in LESSONS: its words, where it is, what it lends you, and a judge that's handed what happens and says when you've done it.
 * A run is just a list of lessons, played back to back. One card is a run of one.
 * A lesson that teaches a sequence lists it as beats: each key in turn, and checks on how you are right now that say when pressing it works. The card lights each key as its moment comes and says when a press was too early or too late.
 * Time runs at full speed and dips into slow motion only as a key's moment comes, back up the moment you press it or it's gone. The first time, a key you tap slows time all the way to a stop as its moment comes, and the world waits there, lit, until you press it.
 * Each time you get a beat right its dip is smaller, then there's none, and a lesson's second go is all at full speed.
 * A key you hold through its moment, as a strafe key is through a turn, keeps time slowed for as long as the moment lasts, and never stopped. While time is slowed the mouse turns you slower by as much, so a hand moving as it would at full speed turns you as fast in the game, and what you learn slowed works at full speed. Stopped, it doesn't turn you at all.
 * A hard move is taught in drills first: each part on its own, ticked off on the card, then the whole thing. While you're in the air a gauge by the crosshair shows the part that's hard as you do it, and standing still the card plays the move done for real with its keys lit.
 * A lesson follows the Physics setting. Where Core's rules make a move go differently, the lesson's `core` says what changes; the judges and beats read which rules you're on from the player.
 */

/** Something the game saw you do. Moves come straight from your legs, the rest from your hands. */
export type Cue =
  | { kind: "move"; e: MoveEvent; power: number }
  | { kind: "shot"; scoped: boolean }
  | { kind: "zoom" }
  | { kind: "hit"; walls: number; /** its name */ gun: string }
  | /** a reload cut short by swapping guns once the magazine was in */ { kind: "cancel" }
  | { kind: "throw"; cooked: number };
/** How you are each frame. */
export interface Seen { p: Player; held: (a: Action) => boolean; /** 0 to 1, how far into the sights you are */ ads: number; /** wanting to be in the sights: the key held, or toggled on */ aimed?: boolean; dt: number; /** how far through a reload you are, and how far the new magazine goes in at, as shares of it */ reload?: { t: number; seat: number } | null }
/** Watches one go at a drill. Either half answers true once it's done. */
export interface Judge { hear?(c: Cue, s: Seen): boolean; tick?(s: Seen): boolean; /** how far into it you are, for a lesson that wants a few in a row */ progress?(): { n: number; of: number; what: string };
  /** where you are in a lesson whose steps aren't keys pressed at a moment, shown on the card the way beats are */ steps?(): { name: string; keys: readonly Action[]; light: Light }[];
  /** the stages of a lesson taught a bit at a time, each ticked off on the card as you get to it */ stages?(): { name: string; done: boolean }[];
  /** the hard part as you do it, for the gauge by the crosshair */ meter?(): Meter | null }
/** The hard part of a move, live. `turn`: the strafe key held (-1 left, 1 right, 0 neither), how hard you're turning toward it from -1 to 1 (1 as hard as pays), whether that's carving, and the speed it's added this jump. `rise`: how fast you're still rising as a share of a jump's, and once you've dived, the moment you did and whether it was in time. */
export type Meter = { kind: "turn"; side: number; into: number; carving: boolean; gain: number; /** what to fix, over the usual words */ say?: string } | { kind: "rise"; at: number; opens: number; best: number; shuts: number; pressed: boolean; good: boolean };
/** Says why a try didn't count, in a few plain words. */
export type Fail = (why: string) => void;
/** A speed to beat, marked on the speedometer. Where passing it is the point, passing it is what the judge looks for. */
export interface Goal { say: string; at: (p: Player) => number }

/** The gallery's two shelves, basics first on each. */
export const GROUPS = ["Movement", "Guns"] as const;
export type Group = (typeof GROUPS)[number];
export interface Lesson {
  id: string; group: Group; name: string; /** what it's about, on its card */ blurb: string;
  /** needs Flow legs, lent for it */ flow?: boolean;
  /** what to do, with `k` naming the key for an action as the player has it */ say: (k: (a: Action) => string) => string;
  at: Place;
  /** a gun lent for it, by id. Without one you keep your own */ gun?: string;
  /** where targets stand for it */ targets?: V3[];
  watch: (fail: Fail) => Judge;
  /** a speed to beat, for a lesson about speed */ goal?: Goal;
  /** the sequence it teaches, a key at a time */ beats?: readonly Beat[];
  /** after the last beat it goes round again from this one */ loop?: number;
  /** the go at full speed starts back on its spot, since the first ends somewhere you'd have to get down from */ restart?: boolean;
  /** its parts, each practised and passed on its own before the whole move */ drills?: readonly Drill[];
  /** the whole move's name on the card, after its drills */ whole?: string;
  /** how to start over, said once you've come to a stop */ fresh?: string;
  /** the name of its recording of the move done for real, public/lessons/<name>.demo.webm with the keys in <name>.demo.json, played on the card while you stand still */ demo?: string;
  /** what's different under Core physics, where its rules make the move go another way */ core?: Partial<Pick<Lesson, "blurb" | "say" | "watch" | "goal" | "beats" | "loop" | "drills" | "whole" | "fresh" | "demo" | "restart">>;
}
/** The lesson as it's taught under these physics. */
export const under = (l: Lesson, physics: Physics): Lesson => (physics === "core" && l.core ? { ...l, ...l.core } : l);
/** One part of a hard move, practised on its own: what to do, the keys for it, and what counts. */
export interface Drill { name: string; say: Lesson["say"]; watch: (fail: Fail) => Judge; beats?: readonly Beat[]; loop?: number; goal?: Goal }

/** One key in a sequence. Each check reads how you are right now, the way the move itself does. */
export interface Beat {
  /** what it does, in a word or two */ name: string;
  /** its key, or either of them */ keys: readonly Action[];
  /** you're at this beat */ here: (s: Seen) => boolean;
  /** pressing it now works */ open: (s: Seen) => boolean;
  /** the best part of `open`, lit brighter */ best?: (s: Seen) => boolean;
  /** shut because it's not time yet, rather than because it's passed */ early?: (s: Seen) => boolean;
  /** the move a press just before its moment still makes, as a jump buffered before landing does */ does?: MoveEvent;
  /** a word on what to do instead, after "Too early" or "Too late" */ tips?: { early?: string; late?: string };
  /** a press out of time says nothing, for keys you hold rather than tap */ quiet?: boolean;
  /** held through its moment rather than pressed at it: pressing it never ticks it off, so it stays lit and time stays slowed until the moment's over */ hold?: boolean;
  /** its moment is coming or here, so time slows for it. A beat without one never slows anything */ soon?: (s: Seen) => boolean;
  /** pressed straight after the beat before it, too soon for time to slow in between, so time slows for it while that one is ready to press */ follows?: boolean;
}
/** How a beat's key looks on the card. */
export type Light = "done" | "wait" | "open" | "best" | "gone" | "next";
export type Miss = "early" | "late";
/** A press that came out of time, and the beat it was for. */
export interface Missed { beat: Beat; miss: Miss }

/** How a sandbox is set up for the tutorial: nothing can hurt you, nothing runs out, and the targets stand still. */
export const DRILL: SandboxSetup = { bots: 0, level: "ducks", safe: true, ammo: true, stamina: true, power: true, speed: false };
/** Running, in metres a second: anything quicker than a walk. */
const RUNNING = WALK * 1.1;
/** Faster than a plain sprint with the gun you hold, by what a quarter second of carving adds: what you keep from a slide in the air, and what carving gets you to from a sprint jump. */
const PAST_SPRINT: Goal = { say: "Beat a plain sprint", at: (p) => SPRINT * p.mobility + CARVE / 4 };
/** Faster than a fresh slide, which only a second push in a row gets you. */
const PAST_SLIDE: Goal = { say: "Beat a slide", at: (p) => SLIDE * p.mobility * 1.02 };
/** How high off the ground a super jump gets that a plain one, or a dive straight off the ground, never does. */
const SUPER = 2.2;

/** Done after `secs` of `doing`, added up. */
const hold = (secs: number, doing: (s: Seen) => boolean): Judge => { let t = 0; return { tick: (s) => (doing(s) ? (t += s.dt) : t) >= secs }; };
/** Done the first time `e` happens and `also` holds then. */
const once = (e: MoveEvent, also: (s: Seen, power: number) => boolean = () => true): Judge => ({ hear: (c, s) => c.kind === "move" && c.e === e && also(s, c.power) });
const air = (p: Player) => (p.move.at === "air" ? p.move : null);

/** The dive's moment in a super jump, by how fast you're still rising. Before it the dive adds little, and once you're falling it adds nothing. Best near the top, where it adds most. */
const LIFT = { opens: 0.5, best: 0.15, shuts: -0.3 };
/** Under Core a dive in the air is a fresh jump from wherever you are, so it goes highest right at the top, and a little after the top still beats a plain jump by as much as a little before. */
const CORE_LIFT = { opens: 0.55, best: 0.15, shuts: -0.55 };
const liftOf = (p: Player) => (p.physics === "core" ? CORE_LIFT : LIFT);
const rising = (p: Player) => p.vel.y / JUMP;
const ground = ({ p }: Seen) => p.move.at === "ground";
const sliding = ({ p }: Seen) => p.move.at === "slide";
const canSlide = ({ p }: Seen) => p.could("slide");
const always = () => true;
/** Standing close enough to a wall that a jump and a tap kicks off it: as close as a kick reaches, to either side, ahead or behind. */
const byWall = ({ p }: Seen) => { O.set(p.pos.x, p.pos.y + 0.8, p.pos.z); for (let q = 0; q < 4; q++) { const a = p.yaw + (q * Math.PI) / 2, h = p.world.cast(O, AWAY.set(-Math.sin(a), 0, -Math.cos(a)), BODY_RADIUS + 0.4); if (h && Math.abs(h.normal.y) < 0.3) return true; } return false; };
const O = new THREE.Vector3(), AWAY = new THREE.Vector3();
/** Near a wall you can kick off, and not just kicked off one, so each wall is a beat of its own. */
const kickable = ({ p }: Seen) => p.could("kick") && !(p.move.at === "air" && p.move.since < 0.1);
const fast = ({ p }: Seen) => p.speed >= PAST_SPRINT.at(p);
const BEAT = {
  slide: { name: "Slide", keys: ["slide"], here: ground, open: canSlide, early: always, does: "slide", tips: { early: "Get running first." } },
  /** out of a slide still fast enough to fly faster than a run */
  hopOut: { name: "Jump", keys: ["jump"], here: sliding, open: fast, soon: fast, does: "jump", tips: { late: "Jump sooner, while the slide's still fast." } },
  /** a dive on the way up a jump that hasn't had one, from a slide when `slid` */
  dive: (slid: boolean): Beat => ({
    name: "Dive", keys: ["dive"], here: ({ p }) => { const m = air(p); return !!m && !m.dived && (!slid || !!m.slid); },
    open: ({ p }) => rising(p) <= liftOf(p).opens && rising(p) > liftOf(p).shuts, best: ({ p }) => rising(p) <= liftOf(p).best, early: ({ p }) => rising(p) > liftOf(p).opens,
    // the whole way up, since a jump is over in a blink
    soon: ({ p }) => rising(p) > liftOf(p).shuts,
    tips: { early: "Wait until the jump slows near the top.", late: "Dive before you start to fall." },
  }),
  /** a jump that only gets you started, any time on the ground */ start: { name: "Jump", keys: ["jump"], here: ground, open: always, does: "jump", quiet: true },
  kick: { name: "Kick off", keys: ["jump"], here: kickable, open: always, soon: always, does: "walljump", tips: { early: "Wait until you're nearly at the wall.", late: "Press just before you touch the wall." } },
} satisfies Record<string, Beat | ((slid: boolean) => Beat)>;

/** A super jump: a jump, then a dive while LIFT is open, and up you go. */
const lofted = (fromSlide: boolean, fail: Fail): Judge => {
  /** `rise` is how fast you were rising last frame, which is how you were when dive was pressed */
  let from: number | null = null, top = 0, slid = false, dived = false, high = false, rise = 1, at = 1, lift = LIFT;
  return {
    hear: (c, { p }) => {
      if (c.kind !== "move") return false;
      if (c.e === "jump") { from = top = p.pos.y; slid = !!air(p)?.slid; dived = high = false; }
      // under Core every dive in the air lifts you, and only when you press it decides how high
      else if (c.e === "dive") { const lift = liftOf(p); dived = true; at = rise; high = (p.physics === "core" ? (air(p)?.since ?? 0) > 0 : !!air(p)?.high) && rise <= lift.opens && rise > lift.shuts; }
      else if (c.e === "land" && from !== null) {
        const ok = high && top - from > SUPER && (slid || !fromSlide);
        // a dive out of time has been told already, as too early or too late
        if (!ok && fromSlide && !slid) fail("Jump out of a slide, not a run."); else if (!ok && !dived) fail("No dive that time.");
        from = null; return ok;
      }
      return false;
    },
    tick: ({ p }) => { top = Math.max(top, p.pos.y); rise = rising(p); lift = liftOf(p); return false; },
    // only on a jump the dive could make super: from a slide if it has to be
    meter: () => (from === null || (fromSlide && !slid) ? null : { kind: "rise", at: dived ? at : rise, ...lift, pressed: dived, good: high }),
  };
};
/** A jump out of a slide that's still fast, so you fly faster than you could run. */
const hopped = (fail: Fail): Judge => { let off: boolean | null = null, fast = false; return {
  hear: (c, { p }) => {
    if (c.kind !== "move") return false; if (c.e === "jump") { off = !!air(p)?.slid; fast = false; }
    else if (c.e === "land" && off !== null) { const was = off; off = null; if (was && fast) return true; fail(was ? "Lost your speed. Jump sooner in the slide." : "That was a jump from a run. Slide first."); }
    return false;
  },
  tick: ({ p }) => { if (off && p.move.at === "air" && p.speed >= PAST_SPRINT.at(p)) fast = true; return false; },
}; };

/** How you're turning in the air, read the way the legs read it: the strafe key held, and how fast you turn toward it, smoothed as theirs is. Fed every frame.
 *  `hard` is the turn that pays most. Under Current you're carving once you turn past TURNING; under Core you're carving while the air is really adding speed, read off the speed itself. */
const turning = () => { let yaw: number | null = null, turn = 0, was = -1; return ({ p, held, dt }: Seen) => {
  const side = (held("right") ? 1 : 0) - (held("left") ? 1 : 0);
  if (yaw !== null && dt > 0) turn += (Math.atan2(Math.sin(p.yaw - yaw), Math.cos(p.yaw - yaw)) / dt - turn) * (1 - Math.exp(-18 * dt)); yaw = p.yaw;
  const into = -side * turn;
  if (p.physics !== "core") return { side, into, hard: HARD, carving: into > TURNING && p.speed > WALK * p.mobility };
  const gaining = was >= 0 && dt > 0 ? (p.speed - was) / dt : 0;
  // Losing speed in an oversweep shouldn't raise the gauge's recommended turn rate.
  const hard = (AIR * p.agile * BEST) / Math.max(p.speed, SPRINT * p.mobility, 1);
  was = p.speed;
  const carving = side !== 0 && into > 0 && gaining > GAINING;
  return { side, into, hard, carving, say: carving ? undefined : held("forward") ? "Let go of forward" : side && into > hard * OVER ? "Ease off" : undefined };
}; };
/** Still holding forward well after the jump, rather than letting go as you leave the ground. */
const leaned = (p: Player) => (air(p)?.since ?? 0) > 0.1;
/** How hard a turn into the key pays most: carving adds less below it. */
const HARD = 1.2;
/** Under Core: the turn that adds most, as a share of AIR over your speed, a turn this many times that which adds next to nothing, and the m/s each second of speed coming in that counts as adding it. */
const BEST = 0.7, OVER = 1.45, GAINING = 0.3;
const turnMeter = (r: ReturnType<ReturnType<typeof turning>>, gain: number): Meter => ({ kind: "turn", side: r.side, into: THREE.MathUtils.clamp(r.into / r.hard, -1, 1), carving: r.carving, gain, ...(r.say ? { say: r.say } : {}) });
/** Seconds of carving in one jump that show you've got the feel of it. */
const CARVED = 0.15;
const SIDE = { [-1]: "left", 1: "right" } as Record<number, string>;
/** Carving one way, then the other: each side in `want` carved for CARVED in a jump, in any order. */
const swept = (want: readonly (-1 | 1)[], fail: Fail): Judge => {
  /** `base` is your speed on your first frame in the air, which carving adds to */
  const read = turning(), got = new Set<number>(); let flying = false, t = 0, carved = 0, wrong = false, from = 0, base = -1, gain = 0, m: Meter | null = null;
  /** under Core: forward held, or turning so fast it adds nothing */ let ahead = false, over = false;
  return {
    hear: (c, { p }) => {
      if (c.kind !== "move") return false;
      if (c.e === "jump") { flying = true; t = gain = 0; carved = 0; wrong = ahead = over = false; from = p.speed; base = -1; }
      else if (c.e === "land" && flying) {
        flying = false; const need = want.find((w) => !got.has(w));
        if (need !== undefined && t < CARVED) fail(from <= WALK * p.mobility ? "Sprint before you jump." : ahead && t === 0 ? "Let go of forward. Hold only the strafe key." : over ? "Too fast a turn. Ease off the mouse." : wrong ? `Turn the way of the key you hold: ${SIDE[need]} key, mouse ${SIDE[need]}.` : t > 0 ? "Good. Keep sweeping until you land." : `Hold the ${SIDE[need]} key and sweep the mouse ${SIDE[need]}.`);
      }
      return false;
    },
    tick: (s) => {
      const r = read(s), { p } = s; if (!flying || p.move.at !== "air") { m = null; return false; }
      if (r.carving && want.includes(r.side as -1 | 1)) { if (carved !== r.side) t = 0; carved = r.side; t += s.dt; if (t >= CARVED) got.add(r.side); }
      else if (r.side && r.into < -TURNING) wrong = true;
      if (p.physics === "core") { if (s.held("forward") && leaned(p)) ahead = true; if (r.side && r.into > r.hard * OVER) over = true; }
      if (base < 0) base = p.speed; gain = p.speed - base; m = turnMeter(r, gain); return want.every((w) => got.has(w));
    },
    meter: () => m,
    ...(want.length > 1 ? { progress: () => ({ n: got.size, of: want.length, what: "sides" }) } : {}),
  };
};

/** A push in the air from a sprint jump, done once it's thrown you past the mark. */
const pushOnce = (fail: Fail): Judge => { let up = false, pushed = false; return {
  hear: (c) => {
    if (c.kind !== "move") return false;
    if (c.e === "jump") { up = true; pushed = false; }
    else if (c.e === "tuck") pushed = true;
    else if (c.e === "land" && up) { up = false; if (!pushed) fail("No push. Tap slide while you're in the air."); }
    return false;
  },
  tick: ({ p }) => pushed && p.move.at === "air" && p.speed >= PAST_SPRINT.at(p),
}; };
/** One push, kept: a jump pressed just before the landing hops you straight back up with the push's speed. */
const bounced = (fail: Fail): Judge => { let pushed = false, landed = false, first = true; return {
  hear: (c, { p }) => {
    if (c.kind !== "move") return false;
    if (c.e === "tuck") pushed = true;
    else if (c.e === "land") { landed = true; if (!pushed) fail("No push. Tap slide while you're in the air."); }
    else if (c.e === "jump") { const ok = landed && pushed && p.speed >= PAST_SPRINT.at(p); landed = pushed = false; return ok; }
    return false;
  },
  tick: ({ p, held }) => {
    // started mid-air from the push that passed the drill before, that push counts
    if (first) { first = false; if (air(p)?.pushed) pushed = true; }
    // a frame on the ground after landing is a landing that didn't hop
    if (landed) { landed = false; if (pushed) fail(held("jump") ? "Holding jump doesn't hop. Press it again just before you land." : "You stopped. Press jump just before you land."); pushed = false; }
    return false;
  },
}; };
/** Pushes in a row, a hop each, without slowing to a run in between. Two of them and past a slide is done. */
const chained = (fail: Fail): Judge => { let n = 0, flying = false, pushed = false, slow = 0; return {
  hear: (c) => {
    if (c.kind !== "move") return false;
    if (c.e === "tuck") { n++; pushed = true; }
    else if (c.e === "jump") { flying = true; pushed = false; }
    else if (c.e === "land") { if (flying && !pushed && n > 0) { n = 0; fail("No push that hop. Tap slide every time you're up."); } flying = false; }
    return false;
  },
  tick: ({ p, dt }) => {
    slow = p.grounded && p.speed < RUNNING ? slow + dt : 0; if (slow > 0.3 && n > 0) { n = 0; fail("You slowed to a run. Press jump just before you land so you hop."); }
    return n >= 2 && p.move.at === "air" && p.speed >= PAST_SLIDE.at(p);
  },
  progress: () => ({ n: Math.min(n, 2), of: 2, what: "pushes in a row" }),
}; };
/** The chain's beats: a jump to start, then a push every time you're up and a jump just before each landing. */
const PUSH: Beat = { name: "Push", keys: ["slide"], here: ({ p }) => { const m = air(p); return !!m && !m.pushed && !m.dived; }, open: ({ p }) => p.could("push"), soon: ({ p }) => p.could("push"), does: "tuck", tips: { late: "Sprint first, so there's speed to push." } };
/** Carving's beats: a jump from a run, then the strafe key held while you turn toward it. */
const CARVE_JUMP: Beat = { ...BEAT.start, open: ({ p }) => p.could("carve"), early: always };
/** Slowed the whole time you're up, as the turn is the whole of the jump. */
const TURN: Beat = { name: "Turn", keys: ["left", "right"], here: ({ p }) => p.move.at === "air", open: ({ p }) => p.could("carve"), soon: ({ p }) => p.could("carve"), quiet: true, hold: true };
const SPRINT_JUMP: Beat = { name: "Jump", keys: ["jump"], here: ({ p }) => p.move.at === "ground" || p.move.at === "slide", open: canSlide, early: always, does: "jump", tips: { early: "Get running first." } };

/** Seconds ahead a landing slows time, so it's slowed by the moment its key lights. */
const LANDING = 0.25;
const flying = (p: Player) => { const m = air(p); return !!m && !m.dived && m.since > 0.05; };
/** Current's chain: the jump as you touch down from a push, or out of the slide it lands you in. Before the push it's the push's moment. */
const HOP_PUSHED: Beat = {
  name: "Jump", keys: ["jump"], here: ({ p }) => p.move.at === "slide" || (flying(p) && !!air(p)?.pushed),
  open: (s) => (s.p.move.at === "slide" ? fast(s) : s.p.could("hop")), early: ({ p }) => p.move.at === "air",
  soon: (s) => (s.p.move.at === "slide" ? fast(s) : s.p.vel.y < 0 && s.p.landsWithin(LANDING)),
  tips: { early: "Wait until you're nearly down.", late: "You touched down first and lost speed." },
};
/** Under Core's carve: the jump as you land that carries the turn on into the next jump, timed as the chain's is. Only as the landing comes, so the turn is the beat until then. */
const LAND_HOP: Beat = { ...HOP_PUSHED, here: ({ p }) => p.move.at === "air" && p.vel.y < 0 && p.landsWithin(LANDING) };

/*
 * Core's slide hop is the PF chain, a steady rhythm about a second round: jump and tap slide almost together, let go of sprint in the air, and press it again as you touch down.
 * You land in a slide and come up running, faster than a sprint, run a moment and go again. Nothing is pressed just before landing.
 * Its judge looks only at what happens to you, landing into a slide and then on your feet and fast, so it holds however the legs get you there.
 */
const up = (p: Player) => { const m = air(p); return !!m && !m.dived; };
/** The jump, from a run: to start, and again once you've come up running out of the slide and run a moment. Not timed, so time doesn't slow for it. */
const PF_JUMP: Beat = { name: "Jump", keys: ["jump"], here: ground, open: ({ p }) => p.speed > RUNNING, early: always, does: "jump", tips: { early: "Sprint first." } };
/** Slide in the air, best straight after the jump, almost with it, so time is already slowed for it while the jump is ready. */
const AIR_SLIDE: Beat = { name: "Straight after", keys: ["slide"], here: ({ p }) => up(p) && !p.sliding, open: always, best: ({ p }) => (air(p)?.since ?? 1) < 0.15, soon: always, follows: true, quiet: true };
/** Sprint pressed as you hit the ground in a slide, to come up running while it's still fast. */
const LAND_SPRINT: Beat = {
  name: "As you land", keys: ["sprint"], here: ({ p }) => (up(p) && p.sliding) || p.move.at === "slide",
  open: (s) => s.p.move.at === "slide" && fast(s), best: ({ p }) => p.move.at === "slide" && p.move.since < 0.15, early: ({ p }) => p.move.at === "air",
  soon: (s) => (s.p.move.at === "slide" ? fast(s) : s.p.vel.y < 0 && s.p.landsWithin(LANDING)),
  tips: { early: "Wait until you touch down.", late: "Press it sooner, while the slide's still fast." },
};
/**
 * Under Core: the PF chain, `want` in a row, each a jump from a slide landing you came up running out of, still past a sprint.
 * With `want` 0, coming up running once is enough.
 */
const pfChain = (want: number, fail: Fail): Judge => {
  /** `aloft`: in the air from a jump; `landed`: touched down this frame; `slid`: landed into a slide; `ran`: came up out of it on your feet; `held`: sprint not let go of in the air since the jump */
  let n = 0, aloft = false, landed = false, slid = false, ran = false, held = false, first = true;
  const reset = (why: string) => { aloft = slid = ran = false; n = 0; fail(why); };
  return {
    hear: (c, { p }) => {
      if (c.kind !== "move") return false;
      if (c.e === "land") landed = true;
      else if (c.e === "slide" && landed) slid = true;
      else if (c.e === "jump") {
        const was = { ran, slid }; landed = slid = ran = false; aloft = held = true;
        if (was.ran) { if (p.speed < PAST_SPRINT.at(p)) { n = 0; fail("Jump sooner, while you're still fast."); return false; } return want > 0 && ++n >= want; }
        if (was.slid) { n = 0; fail("Press sprint as you land, and jump once you're up and running."); }
      }
      return false;
    },
    tick: ({ p, held: down }) => {
      // started from the drill before, which you passed by coming up running
      if (first) { first = false; aloft = up(p); ran = p.move.at === "ground" && p.speed >= PAST_SPRINT.at(p); }
      if (p.move.at === "air" && !down("sprint")) held = false;
      if (landed) { landed = false; if (aloft) { aloft = false; if (!slid) reset("Tap slide in the air, so you land in a slide."); } }
      if (slid && !ran && p.move.at !== "slide" && p.move.at !== "air") {
        if (p.speed < PAST_SPRINT.at(p)) reset("Press sprint the moment you land, while the slide's still fast.");
        else { ran = true; if (want === 0) return true; }
      }
      if (slid && !ran && p.move.at === "slide" && p.speed < PAST_SPRINT.at(p)) reset(held ? "Let go of sprint in the air, then press it as you land." : "Press sprint as you land, so you come up running.");
      // a press would have jumped you, so jump still down is jump held
      if (ran && p.move.at === "ground" && p.speed < PAST_SPRINT.at(p)) reset(down("jump") ? "Holding jump never hops. Press it again." : "Jump sooner, while you're still fast.");
      return false;
    },
    ...(want > 1 ? { progress: () => ({ n, of: want, what: "jumps in a row" }) } : {}),
  };
};

/** Under Core, carving is air strafing: only a strafe key, the mouse turning that way, as fast as adds speed and no faster. From a sprint jump past the mark, over as many hops as it takes, so long as each is pressed as you land. */
const strafed = (fail: Fail): Judge => {
  const read = turning(); let on = false, from = 0, base = -1, landed = false, turned = false, away = false, over = false, ahead = false, jolted = false, first = true, m: Meter | null = null;
  const start = (p: Player) => { on = true; from = p.speed; base = -1; turned = away = over = ahead = jolted = false; };
  return {
    hear: (c, { p }) => {
      if (c.kind !== "move") return false;
      if (c.e === "land") landed = true;
      else if (c.e === "jump") {
        // a hop as you land carries a go on, and never starts one
        if (landed) { landed = false; return false; }
        start(p); if (from >= PAST_SPRINT.at(p)) fail("Too fast to start. Sprint and jump, no slide.");
      // a low landing turns the fall into speed, which isn't the turn's
      } else if (c.e === "tuck" || c.e === "dive" || c.e === "double" || c.e === "walljump") jolted = true;
      return false;
    },
    tick: (s) => {
      const r = read(s), { p } = s;
      // started in the air from the drill before, that jump is a go of its own
      if (first) { first = false; if (air(p) && p.speed < PAST_SPRINT.at(p)) start(p); }
      if (landed) { landed = false; if (on && p.move.at !== "air") { on = false; fail(jolted ? "Just turn. No slide or dive." : ahead && !turned ? "Let go of forward. Hold only the strafe key." : over && !turned ? "Too fast a turn. Ease off the mouse." : away ? "Turn into the key, not away from it." : turned ? "Not there yet. Keep turning, and hop as you land." : "Didn't turn into the key."); } }
      if (!on || p.move.at !== "air") { m = null; return false; }
      if (base < 0) base = p.speed; if (s.held("forward") && leaned(p)) ahead = true;
      if (r.carving) turned = true; else if (r.side && r.into < -TURNING) away = true; if (r.side && r.into > r.hard * OVER) over = true;
      m = turnMeter(r, p.speed - base);
      const ok = turned && !jolted && from < PAST_SPRINT.at(p) && p.speed >= PAST_SPRINT.at(p); if (ok) on = false; return ok;
    },
    meter: () => m,
  };
};

/** Wall to wall a bit at a time: off one wall to the other, back again, then up past every mark and onto a roof. Touching the ground starts the row again, but a stage once ticked stays ticked. */
const climbing = (fail: Fail): Judge => {
  let row = 0, reached = 0, high = 0, told = false, up = false;
  return {
    hear: (c, { p }) => {
      if (c.kind !== "move") return false;
      if (c.e === "land") {
        // on a roof, not back on the ground
        if (row >= 3 && p.pos.y > SHAFT.high - 0.3) { up = true; return true; }
        if (told) { /* it's said why already */ } else if (row === 1) fail("Tap again as you reach the other wall."); else if (row > 1) fail("You dropped. Tap as each wall lights.");
        row = high = 0; told = false;
      } else if (c.e === "walljump" && c.power > 0) { row++; reached = Math.max(reached, Math.min(row - 1, 2)); }
      return false;
    },
    tick: ({ p, held }) => {
      // forward held steers you down the gap instead of across it, which is the usual reason a climb stalls
      if (row > 0 && !told && p.airborne && held("forward")) { told = true; fail("Let go of the move keys."); }
      if (row > 0) high = Math.max(high, p.pos.y); return false;
    },
    progress: () => ({ n: SHAFT.marks.filter((y) => high >= y - 0.05).length, of: SHAFT.marks.length, what: "marks up" }),
    stages: () => ["Across", "And back", "On top"].map((name, i) => ({ name, done: i < reached || up })),
  };
};

export const LESSONS: Lesson[] = [
  { id: "sprint", group: "Movement", name: "Sprint", blurb: "Run instead of walk.", at: "field", say: (k) => `Hold ${k("forward")} and ${k("sprint")} to run.`, watch: () => hold(1.2, ({ p, held }) => held("sprint") && held("forward") && p.move.at === "ground" && p.speed > RUNNING) },
  { id: "slide", group: "Movement", name: "Slide", blurb: "Drop low and keep your speed.", at: "field", say: (k) => `Sprint, then tap ${k("slide")} to slide.`, watch: () => once("slide") },
  {
    id: "hop", group: "Movement", name: "Jump out of a slide", blurb: "Take the slide's speed into the air.", at: "field", say: (k) => `Slide, then press ${k("jump")} before it stops. You keep the slide's speed in the air.`, beats: [BEAT.slide, BEAT.hopOut],
    goal: PAST_SPRINT, fresh: "Sprint to start again.", watch: hopped,
  },
  { id: "dive", group: "Movement", name: "Dive", blurb: "Drop flat to the ground.", at: "field", say: (k) => `Sprint and press ${k("dive")} to drop flat. You stop almost at once. ${k("jump")} or ${k("sprint")} gets you up again.`,
    // a dive off the floor lays you flat and stops you, and one in the air is the super jump: only one from a sprint on the floor counts here
    watch: () => once("dive", ({ p }) => p.prone && p.grounded && p.speed > RUNNING) },
  { id: "ledge", group: "Movement", name: "Climb", blurb: "Pull yourself up onto a ledge.", at: "ledge", say: (k) => `Run at the ledge, jump and keep holding ${k("jump")}. You pull yourself up.`, watch: () => once("mantle") },
  { id: "window", group: "Movement", name: "Window", blurb: "Vault through a window.", at: "window", say: (k) => `Jump at the window while holding ${k("forward")} to climb through it.`, watch: () => once("mantle", ({ p }) => p.move.at === "mantle" && !!p.move.low) },
  {
    id: "chain", group: "Movement", name: "Slide hop", blurb: "Chain pushes and keep going fast.", at: "field", demo: "chain", fresh: "Sprint, then jump.",
    drills: [
      { name: "Push", say: (k) => `Sprint and jump. While you're in the air, tap ${k("slide")}. That's a push: it throws you forward faster.`, beats: [SPRINT_JUMP, PUSH], goal: PAST_SPRINT, watch: pushOnce },
      { name: "Bounce", say: (k) => `Now push in the air with ${k("slide")} and press ${k("jump")} just before you land. You hop straight back up, still fast. Holding it doesn't hop.`, beats: [SPRINT_JUMP, PUSH, HOP_PUSHED], goal: PAST_SPRINT, watch: bounced },
    ],
    whole: "Chain",
    say: (k) => `Tap ${k("slide")} once every time you're in the air and press ${k("jump")} just before each landing. Each push adds speed. Get two pushes in a row.`, loop: 1,
    beats: [SPRINT_JUMP, PUSH, HOP_PUSHED], goal: PAST_SLIDE, watch: chained,
    // no push in the air and no hop from holding jump: the PF chain, a slide landing you come up running out of, faster than a sprint
    core: {
      blurb: "Land in a slide, come up running faster, and jump again.", fresh: "Sprint, then jump.", demo: "chain.core",
      // the chain covers ground, so the go at full speed starts back on the spot rather than at the far wall
      restart: true,
      drills: [
        { name: "Come up running", say: (k) => `Sprint, press ${k("jump")} and tap ${k("slide")} straight after, almost together. Let go of ${k("sprint")} in the air and press it as you touch down: you land in a slide and come up running, faster.`, beats: [PF_JUMP, AIR_SLIDE, LAND_SPRINT], goal: PAST_SPRINT, watch: (fail) => pfChain(0, fail) },
      ],
      say: (k) => `Sprint, then press ${k("jump")} and ${k("slide")} almost together. Let go of ${k("sprint")} and press it as you touch down. Run a moment, then go again, in a steady rhythm. Holding ${k("jump")} never hops.`,
      beats: [PF_JUMP, AIR_SLIDE, LAND_SPRINT], loop: 0, goal: PAST_SPRINT, watch: (fail) => pfChain(3, fail),
    },
  },
  {
    id: "carve", group: "Movement", name: "Carve", blurb: "Turn in the air to build speed.", at: "field", demo: "carve", fresh: "Sprint, then jump.",
    drills: [
      { name: "Left", say: (k) => `Sprint and jump. In the air, hold ${k("left")} and sweep the mouse left, smoothly, until you land. The gauge under the crosshair goes green while it's working.`, beats: [CARVE_JUMP, { ...TURN, keys: ["left"] }], watch: (fail) => swept([-1], fail) },
      { name: "Both ways", say: (k) => `Now the other way too: ${k("right")} with the mouse right, and ${k("left")} with the mouse left. One jump each.`, beats: [CARVE_JUMP, TURN], watch: (fail) => swept([-1, 1], fail) },
    ],
    whole: "Past the mark",
    say: (k) => `Sprint and jump. In the air, hold ${k("left")} and turn left with the mouse, or ${k("right")} and turn right. Keep the gauge green right from the jump to pass the mark.`, goal: PAST_SPRINT,
    beats: [CARVE_JUMP, TURN],
    // from a sprint jump, under the mark, to past it in the air, turning into a strafe key with no push, dive or wall to explain it
    watch: (fail) => { const read = turning(); let last = 0, from = 0, base = -1, flying = false, turned = false, away = false, jolted = false, m: Meter | null = null; return {
      hear: (c, { p }) => {
        if (c.kind !== "move") return false;
        if (c.e === "jump") { flying = true; from = p.speed; base = -1; turned = away = jolted = false; if (from >= PAST_SPRINT.at(p)) fail("Too fast to start. Sprint and jump, no slide."); }
        else if (c.e === "tuck" || c.e === "dive" || c.e === "double" || c.e === "walljump") jolted = true;
        else if (c.e === "land" && flying) { flying = false; if (from < PAST_SPRINT.at(p)) fail(jolted ? "Just turn. No push or dive." : turned ? "Not fast enough. Turn harder, right from the jump." : away ? "Turn into the key, not away from it." : "Didn't turn into the key."); }
        return false;
      },
      tick: (s) => {
        const r = read(s), { p } = s;
        if (!flying || p.move.at !== "air") { last = p.speed; m = null; return false; }
        if (base < 0) base = p.speed; if (r.carving) turned = true; else if (r.side && r.into < -TURNING) away = true; m = turnMeter(r, p.speed - base);
        const goal = PAST_SPRINT.at(p), ok = turned && !jolted && from < goal && last < goal && p.speed >= goal; last = p.speed; if (ok) flying = false; return ok;
      },
      meter: () => m,
    }; },
    // air strafing: forward held cancels it, and turning too fast adds nothing, so the gauge reads the speed you're really gaining
    core: {
      blurb: "Strafe and turn in the air to build speed.", demo: "carve.core",
      drills: [
        { name: "Left", say: (k) => `Sprint and jump. In the air let go of ${k("forward")}, hold ${k("left")} and sweep the mouse left, smoothly. The gauge under the crosshair goes green while it adds speed. If it says ease off, turn slower.`, beats: [CARVE_JUMP, { ...TURN, keys: ["left"] }], watch: (fail) => swept([-1], fail) },
        { name: "Both ways", say: (k) => `Now the other way too: ${k("right")} with the mouse right, and ${k("left")} with the mouse left. One jump each, no ${k("forward")}.`, beats: [CARVE_JUMP, TURN], watch: (fail) => swept([-1, 1], fail) },
      ],
      say: (k) => `Sprint and jump, hold only ${k("left")} or ${k("right")} and turn that way to keep the gauge green. If it says ease off, turn slower. Press ${k("jump")} just before you land to keep going past the mark.`,
      beats: [CARVE_JUMP, TURN, LAND_HOP], loop: 1, watch: strafed,
    },
  },
  { id: "super", group: "Movement", name: "Super jump", blurb: "Dive at the top of a jump to go higher.", at: "field", demo: "super", say: (k) => `Jump, then press ${k("dive")} near the top, while the marker by the crosshair is in the gold. The later you press it, the higher you go. You land flat, and ${k("sprint")} gets you up.`, watch: (fail) => lofted(false, fail), beats: [BEAT.start, BEAT.dive(false)],
    core: { demo: "super.core", say: (k) => `Sprint, jump, and press ${k("dive")} at the very top, while the marker by the crosshair is in the gold. It throws you up again from there. You land flat, and ${k("sprint")} gets you up.` } },
  {
    id: "slidesuper", group: "Movement", name: "Slide super jump", blurb: "The big one: slide, jump, dive, fly.", at: "field", demo: "slidesuper", fresh: "Sprint to start again.",
    drills: [
      { name: "Jump from a slide", say: (k) => `Sprint, tap ${k("slide")}, then jump with ${k("jump")} while the slide is still fast.`, beats: [BEAT.slide, BEAT.hopOut], goal: PAST_SPRINT, watch: hopped },
      { name: "Dive at the top", say: (k) => `Now a plain jump with ${k("jump")}, and press ${k("dive")} near the top, while the marker by the crosshair is in the gold.`, beats: [BEAT.start, BEAT.dive(false)], watch: (fail) => lofted(false, fail) },
    ],
    whole: "Together",
    say: (k) => `Sprint, tap ${k("slide")}, and jump out of the slide with ${k("jump")}. Near the top of that jump, press ${k("dive")}. You go up and a long way forward, and land flat. ${k("sprint")} gets you up.`, watch: (fail) => lofted(true, fail), goal: PAST_SPRINT, beats: [BEAT.slide, BEAT.hopOut, BEAT.dive(true)],
    core: { demo: "slidesuper.core" },
  },
  { id: "wallrun", group: "Movement", flow: true, name: "Wall run", blurb: "Run along a wall.", at: "alley", say: (k) => `Run at a wall at a slant, jump, and keep holding ${k("forward")} to run along it.`, watch: () => hold(0.5, ({ p }) => p.move.at === "wall"),
    core: { say: (k) => `Run at a wall at a slant, jump, and keep holding ${k("forward")} to run along it. ${k("slide")} drops you off it into a slide.` } },
  { id: "walljump", group: "Movement", flow: true, name: "Off the wall", blurb: "Kick off a wall you're running on.", at: "alley", say: (k) => `Run along a wall, then press ${k("jump")} to jump off it.`, watch: () => once("walljump"), beats: [BEAT.start, BEAT.kick] },
  { id: "double", group: "Movement", flow: true, name: "Double jump", blurb: "A second jump in the air.", at: "alley", say: (k) => `Jump, then press ${k("jump")} again in the air to jump a second time.`, watch: () => once("double"), beats: [BEAT.start, { name: "Again", keys: ["jump"], here: ({ p }) => p.move.at === "air", open: ({ p }) => p.could("double"), soon: ({ p }) => p.could("double"), does: "double" }] },
  {
    // no turning: a kick finds a wall beside or behind you, and with no keys held nothing steers you back to the wall you left
    id: "climb", group: "Movement", flow: true, name: "Wall to wall", blurb: "Bounce between two walls to climb.", at: "shaft", demo: "climb",
    say: (k) => `Look along the gap, not at a wall, and let go of the move keys. Jump, then tap ${k("jump")} each time it lights, just before you touch a wall. No need to turn. Climb onto a roof.`,
    beats: [{ ...BEAT.start, open: byWall, early: always, quiet: false, tips: { early: "Step right up to a wall first." } }, BEAT.kick], loop: 1, restart: true, watch: (fail) => climbing(fail),
    // under Core you leave a wall toward where you look: looking across sends you to the far wall, and off it, since you look into it, straight back
    core: { demo: "climb.core", say: (k) => `Look across the gap at the far wall and let go of the move keys. Jump, then tap ${k("jump")} each time it lights, just before you touch a wall. You leave toward where you look. Climb onto a roof.` },
  },
  {
    id: "scope", group: "Guns", name: "Scope and zoom", blurb: "Aim down the scope and zoom.", at: "range", gun: "intervention", targets: TARGETS.near, say: (k) => `Hold ${k("ads")} to look through the scope. While you're in it, roll the mouse wheel to zoom in or out.`,
    watch: () => ({ hear: (c, { ads }) => c.kind === "zoom" && ads > 0.5 }),
  },
  { id: "flat", group: "Guns", name: "A flat shot", blurb: "A fast bullet goes where you aim.", at: "range", gun: "intervention", targets: [TARGETS.far], say: (k) => `Hold ${k("ads")} to scope in, put the crosshair right on the far target and press ${k("fire")}. The Intervention's bullet is fast and barely falls.`, watch: () => ({ hear: (c) => c.kind === "hit" && c.gun === weaponOf("intervention")?.name }) },
  { id: "drop", group: "Guns", name: "Bullet drop", blurb: "A slow bullet falls. Aim high.", at: "range", gun: "sharps", targets: [TARGETS.far], say: (k) => `The Sharps' bullet is slow and falls a long way, so scope in with ${k("ads")} and aim above the far target. It reloads after every shot. See where you miss, and aim higher.`, watch: () => ({ hear: (c) => c.kind === "hit" && c.gun === weaponOf("sharps")?.name }) },
  {
    id: "bolt", group: "Guns", name: "The bolt", blurb: "Stay on the scope between shots.", at: "range", gun: "intervention", targets: TARGETS.near, say: (k) => `After each shot a bolt-action rifle takes you out of the scope while you work the bolt. Keep ${k("ads")} held and you go straight back in. Shoot, wait to come back in, shoot again.`,
    // a shot through the scope, back in the scope without letting go, and another
    watch: (fail) => { let stage: 0 | 1 | 2 = 0, out = false; return {
      hear: (c) => {
        if (c.kind !== "shot") return false;
        if (!c.scoped) { if (stage > 0) fail("That one was from the hip. Wait until you're back in the scope."); stage = 0; return false; }
        if (stage === 2) return true; stage = 1; out = false; return false;
      },
      tick: ({ ads, aimed }) => {
        if (stage > 0 && aimed === false) { stage = 0; fail("You let go. Keep holding it."); }
        if (stage === 1) { if (ads < 0.5) out = true; else if (out && ads > 0.9) stage = 2; }
        return false;
      },
      steps: () => [
        { name: "Shot one", keys: ["fire"], light: stage === 0 ? "open" : "done" },
        { name: "Back in the scope", keys: ["ads"], light: stage === 1 ? "wait" : stage === 2 ? "done" : "next" },
        { name: "Shot two", keys: ["fire"], light: stage === 2 ? "open" : "next" },
      ],
    }; },
  },
  { id: "cancel", group: "Guns", name: "Cut a reload short", blurb: "Swap guns to skip the end of a reload.", at: "range", gun: "intervention", targets: TARGETS.near, say: (k) => `Press ${k("reload")}. When the new magazine clicks in, ${k("secondary")} lights up below: press it then. Swapping guns skips the rest of the reload.`, watch: () => ({ hear: (c) => c.kind === "cancel" }),
    beats: [
      { name: "Reload", keys: ["reload"], here: ({ reload }) => !reload, open: always, quiet: true },
      { name: "Swap", keys: ["secondary"], here: ({ reload }) => !!reload, open: ({ reload: r }) => !!r && r.t >= r.seat, soon: ({ reload: r }) => !!r && r.t >= r.seat - 0.12, early: ({ reload: r }) => !!r && r.t < r.seat, tips: { early: "Wait for the new magazine to go in.", late: "Swap the moment it's in." } },
    ],
  },
  { id: "wall", group: "Guns", name: "Through a wall", blurb: "Shoot someone behind thin cover.", at: "booth", gun: "intervention", targets: [TARGETS.booth], say: () => "A target is hiding right behind the middle of the plywood wall ahead. You can't see it, but rounds go through thin walls, so shoot through the plywood.", watch: () => ({ hear: (c) => c.kind === "hit" && c.walls > 0 }) },
  {
    id: "cook", group: "Guns", name: "Cook a grenade", blurb: "Hold a grenade so it goes off as it lands.", at: "pit", gun: "intervention", targets: [TARGETS.pit], say: (k) => `Hold ${k("nade")} to pull the pin. Keep holding until you hear the first tick, then let go to throw it into the pit. Cooked, it goes off as it lands.`,
    // the first tick comes a second after the pin, the way the game plays it
    watch: (fail) => ({ hear: (c) => { if (c.kind !== "throw") return false; if (c.cooked >= 1) return true; fail("Thrown too soon. Hold it until the first tick."); return false; } }),
  },
];

/** Your settings with a lesson's gun lent: it as it comes, with a pistol and a frag. With none lent, your own. */
export const lend = (s: Settings, gun: string | null): Settings => { const i = gun ? s.loadouts.findIndex((l) => l.rifle === gun) : -1; return i < 0 ? s : { ...s, pick: i, second: PISTOL.id, loadouts: s.loadouts.map((l, j) => (j === i ? plain(gun!) : l)) }; };
/** The lessons with these ids, in gallery order, whatever order they were picked in. */
export const runOf = (ids: Iterable<string>) => { const want = new Set(ids); return LESSONS.filter((l) => want.has(l.id)); };
/** Seconds to enjoy having done one before the next begins. */
export const CHEER = 1.4;
/**
 * How fast time runs as a beat's moment comes, by how many times you've got that beat right: stopped the first time, slowed the next two, less each time, then not at all.
 * A key you hold through its moment starts a step in, as time stopped would stop the turn it's held for.
 */
export const DIPS = [0, 0.4, 0.7] as const;
/** How quickly time eases down into a dip and back up out of it, per second of real time: down quick enough to be there by the moment, up quicker, so it reads as a cue and not a slow lesson. */
const INTO = 10, OUT = 14;
/** How quickly time eases on down to a stop once a tapped key's moment is here, per second of real time: slow enough that the world visibly crawls to a halt, quick enough that it halts well inside the moment. Below REST it's stopped. */
const STOP = 9, REST = 0.015;
/** How quickly time eases down for a beat that follows straight on from the one before, whose moment is a blink after that press: quick enough to be most of the way down by then. */
const SNAP = 30;
/** Near enough full speed for the last go to count as at full speed. */
const FULL = 0.92;
/** Seconds of game time a missed beat stays missed, so a press just after counts as late, and a press waits to see whether its beat comes, as a jump buffered before landing does. Seconds a note stays up. */
const LATE = 0.5, GRACE = 0.15, NOTE = 1.8, NICE = 0.8;
/** Pressing a key the moment a lesson teaches comes. */
const hit = (b: Beat, a: Action) => b.keys.includes(a);

/** Where you are in a lesson's sequence: which beat you're at, which you've pressed, and what a press out of time missed. */
export class Cadence {
  /** the beat you were last at */ at = 0; /** beats pressed in time so far, quiet ones aside */ hits = 0;
  private now = -1; private pressed: boolean[]; private since: number[]; private waiting: { beat: number; miss: Miss; left: number } | null = null;
  /** `right` is how many times each beat's been pressed in time, by name, shared with the drills before it so a key you've got right in one doesn't slow time in the next */
  constructor(readonly beats: readonly Beat[], readonly loop?: number, private right = new Map<string, number>()) { this.pressed = beats.map(() => false); this.since = beats.map(() => Infinity); }
  private find(s: Seen) { for (let i = this.beats.length - 1; i >= 0; i--) if (this.beats[i]!.here(s)) return i; return -1; }
  private after(i: number) { return i + 1 < this.beats.length ? i + 1 : (this.loop ?? -1); }
  /** A key went down. Says what it missed, if that's already plain. */
  press(a: Action, s: Seen): Missed | null {
    const i = this.find(s), b = this.beats[i];
    if (b && !this.pressed[i] && hit(b, a)) { if (b.open(s)) { if (!b.hold) { this.hit(i); this.since[i] = Infinity; } return null; } return b.quiet ? null : { beat: b, miss: b.early?.(s) ? "early" : "late" }; }
    // a beat you just missed, or the next one before you've got to it, unless its moment comes in time
    const late = this.beats.findIndex((c, j) => j !== i && !this.pressed[j] && this.since[j] < LATE && hit(c, a)), next = this.after(i >= 0 ? i : this.at), go = late >= 0 ? late : next >= 0 && hit(this.beats[next]!, a) ? next : -1;
    if (go >= 0 && !this.beats[go]!.quiet) this.waiting = { beat: go, miss: late >= 0 ? "late" : "early", left: GRACE };
    return null;
  }
  /** A move happened. A press waiting on it was in time after all. */
  heard(e: MoveEvent) { const w = this.waiting; if (w && this.beats[w.beat]!.does === e) { this.hit(w.beat); this.waiting = null; } }
  /** Only a beat that slows time counts toward its dips getting smaller, so a plain jump to start doesn't use up the slow motion of a jump with a moment, of the same name, later on. */
  private hit(i: number) { const b = this.beats[i]!; this.pressed[i] = true; if (b.soon) this.right.set(b.name, (this.right.get(b.name) ?? 0) + 1); if (!b.quiet) this.hits++; }
  /**
   * How fast time should run now: slowed while the beat you're at has its moment coming and you've yet to press it, by less each time you've got it right. `snap` when it's for a beat that follows straight on, so time should get there quickly.
   * The first time, a key you tap stops time: slowed as its moment nears, then stopped once it's here, at its best if it has one, which it is until you press it, as nothing moves while time's stopped. `stop` is that beat.
   */
  dip(s: Seen): { to: number; snap: boolean; stop: Beat | null } {
    const i = this.find(s), b = this.beats[i]; if (!b || this.pressed[i]) return { to: 1, snap: false, stop: null };
    // a beat that follows straight on is slowed for already, while the one before it is ready, so time is down by the moment it comes
    const next = this.beats[this.after(i)], c = b.soon?.(s) ? b : next?.follows && b.open(s) ? next : null;
    if (!c) return { to: 1, snap: false, stop: null };
    const to = DIPS[(this.right.get(c.name) ?? 0) + (c.hold ? 1 : 0)] ?? 1, here = c === b && b.open(s) && (b.best?.(s) ?? true);
    return { to: to > 0 || here ? to : DIPS[1], snap: !!c.follows, stop: to === 0 && here ? b : null };
  }
  /** Each frame. Says what a waiting press missed once it's clear it did. */
  tick(s: Seen): Missed | null {
    const i = this.find(s);
    if (i !== this.now && i >= 0) this.pressed[i] = false;
    // back to an earlier beat, it's a new go at the ones after it
    if (i >= 0 && i < this.at) for (let j = i + 1; j < this.beats.length; j++) this.pressed[j] = false;
    this.beats.forEach((_, j) => { this.since[j] = j === i ? 0 : this.since[j]! + s.dt; });
    if (i >= 0) this.at = i; this.now = i;
    const w = this.waiting; if (!w) return null;
    if (w.beat === i && this.beats[i]!.open(s)) { this.hit(i); this.waiting = null; return null; }
    if ((w.left -= s.dt) > 0) return null; this.waiting = null; return { beat: this.beats[w.beat]!, miss: w.miss };
  }
  /** How each beat's key looks, given how you are. */
  lights(s: Seen): Light[] {
    const i = this.find(s);
    return this.beats.map((b, j) => {
      if (j < this.at || this.pressed[j]) return "done"; if (j > this.at) return "next"; if (j !== i) return this.since[j] === Infinity ? "wait" : "gone";
      return b.open(s) ? (b.best?.(s) ?? true ? "best" : "open") : b.early?.(s) ?? true ? "wait" : "gone";
    });
  }
}

/** A short word on the card: what a press missed, or how you're getting on. */
export interface Note { say: string; miss: boolean }

/** Seconds stood still before the card says how to start over and shows the move done for real. */
const STILL = 0.8;

/** One run: its lessons back to back, from the first to the end of the last, or to leaving. */
export class Tutorial {
  at = 0; /** the last lesson is behind you, done or skipped */ over = false;
  /** how fast time runs: full speed, but for a dip as each beat's moment comes on the first go, down to a stop for a key you tap */ time = 1;
  /** how far a mouse count turns you, as a share of usual: slowed with time, so the same hand turns you as fast in game time slowed as at full speed, and not at all while time's stopped */ get look() { return this.time; }
  /** the beat time's stopped for, waiting on its key */ get stopped(): Beat | null { return this.time === 0 ? this.stop : null; }
  /** which of the lesson's drills you're on. Past the last is the whole move */ drill = 0;
  /** a lesson is starting. `move` when you should be put on its spot: the first, one somewhere else, or one started over */ onGo: (l: Lesson, move: boolean) => void = () => {};
  /** one was done. `last` when it was the run's last */ onPass: (l: Lesson, last: boolean) => void = () => {};
  /** a drill was done, or a sequence lesson done slowed down that now wants it once at full speed */ onTry: () => void = () => {};
  /** the run is over */ onEnd: () => void = () => {};
  private judge: Judge; private cheer = 0; private cadence: Cadence | null = null; private tries = 0; /** the slowed go's judge, done with and kept until time's back up */ private slowJudge: Judge | null = null; private told: { note: Note; left: number } | null = null; private hits = 0; /** seconds left on the first go's spot before the second starts back on the lesson's */ private rest = 0; private stop: Beat | null = null;
  /** seconds you've stood still, and whether you've got going at all this part, as how to start over is no news before you have */ private still = 0; private moved = false; /** beats got right this lesson, by name */ private right = new Map<string, number>();
  /** what a judge says when a try doesn't count, shown unless the lesson's between goes */
  private fail: Fail = (why) => { if (why && this.busy && this.judge !== this.slowJudge) this.tell(why, true); };
  /** the lessons, as they're taught under `physics` */ readonly run: readonly Lesson[];
  constructor(run: readonly Lesson[], /** the rules your legs follow for the whole run */ readonly physics: Physics = "core") { if (!run.length) throw new Error("a run needs a lesson"); this.run = run.map((l) => under(l, physics)); this.judge = this.part.watch(this.fail); this.ready(); }
  get lesson() { return this.run[this.at]!; }
  /** the drill you're on, or the whole move once they're done */
  get part(): Drill { const l = this.lesson, d = l.drills?.[this.drill]; return d ?? { name: l.whole ?? l.name, say: l.say, watch: l.watch, beats: l.beats, loop: l.loop, goal: l.goal }; }
  private get drilling() { return this.drill < (this.lesson.drills?.length ?? 0); }
  /** just done, and about to move on */ get passed() { return this.cheer > 0; }
  get legs(): Legs | null { return this.lesson.flow ? "flow" : null; }
  get gun() { return this.lesson.gun ?? null; }
  get stand() { return STANDS[this.lesson.at]; }
  /** what to do now, with `k` naming a key */ say(k: (a: Action) => string) { return this.part.say(k); }
  /** the speed to beat now: the drill's, or the whole move's */ get goal() { return this.over ? null : (this.part.goal ?? null); }
  /** A movement lesson that teaches a sequence: done once with time slowing for each beat, then once at full speed. */
  get slowed() { return this.lesson.group === "Movement" && !!this.lesson.beats; }
  /** the keys this lesson listens for */ get keys(): Action[] { return [...new Set(this.part.beats?.flatMap((b) => b.keys) ?? [])]; }
  /** stood still long enough to want showing how it goes */ get idle() { return !this.over && !this.passed && this.still >= STILL; }
  get note() { const f = this.lesson.fresh; return f && this.moved && this.idle && (!this.told || this.told.note.miss) ? { say: f, miss: false } : (this.told?.note ?? null); }
  /** how far into a lesson that wants a few in a row you are */ get progress() { return this.passed || this.judge === this.slowJudge ? null : (this.judge.progress?.() ?? null); }
  /** the stages of a lesson taught a bit at a time, and which are done: its drills, the whole move and, for one taught slowed, the go at full speed. Between goes, the last go's, all ticked */
  get stages() {
    if (this.over) return null; const own = this.judge.stages?.(); if (own) return own; const d = this.lesson.drills; if (!d) return null;
    const names = [...d.map((x) => x.name), this.lesson.whole ?? this.lesson.name, ...(this.slowed ? ["Full speed"] : [])], at = this.drill + this.tries + (this.passed ? 1 : 0);
    return names.map((name, i) => ({ name, done: i < at }));
  }
  /** which go this is, for a lesson done once slowed down and once at full speed */ get goes() { return this.slowed && !this.over && !this.drilling ? { n: Math.min(this.tries + 1, 2), of: 2 } : null; }
  /** the gauge by the crosshair, while there's something live to show */ get meter() { return this.busy && this.judge !== this.slowJudge ? (this.judge.meter?.() ?? null) : null; }
  /** Each beat's name, keys and how it looks now, while there's a sequence to show. */
  beats(s: Seen) { if (this.over || this.passed) return null; const c = this.cadence; if (!c) return this.judge.steps?.() ?? null; const l = c.lights(s); return c.beats.map((b, i) => ({ name: b.name, keys: b.keys, light: l[i]! })); }
  /** Starts the run's lesson `i` from the top. You're put on its spot unless it's where you already are and `move` is false. */
  go(i: number, move = true) {
    const was = this.lesson.at; this.at = Math.max(0, Math.min(this.run.length - 1, i)); this.drill = 0; this.right = new Map(); this.moved = false; this.judge = this.part.watch(this.fail); this.cheer = 0; this.over = false; this.ready();
    this.onGo(this.lesson, move || this.lesson.at !== was);
  }
  /** The same lesson again, from its spot. */
  again() { this.go(this.at); }
  /** On to the next. Past the last, the run's over. */
  skip() { if (this.at + 1 < this.run.length) this.go(this.at + 1); else this.end(); }
  /** A key went down, before it does anything. */
  press(a: Action, s: Seen) { if (!this.busy || !this.cadence) return; const m = this.cadence.press(a, s); if (m) this.miss(m); this.nice(); }
  hear(c: Cue, s: Seen) { if (c.kind === "move") { this.cadence?.heard(c.e); this.nice(); } if (this.busy && this.judge !== this.slowJudge && this.judge.hear?.(c, s)) this.won(); }
  /** Each frame, `s.dt` being game time and `real` the seconds that really went by, as game time stands still while time's stopped. */
  tick(s: Seen, real: number) {
    // a press waiting on its beat is settled first, so time doesn't dip for a moment that's just been pressed
    const missed = this.busy ? (this.cadence?.tick(s) ?? null) : null;
    const d = this.busy && this.tries === 0 ? this.cadence?.dip(s) : undefined, to = d?.to ?? 1; this.stop = d?.stop ?? null;
    // on down to a stop as gently as the dip came, unless it follows straight on and has no time to spare
    this.time += (to - this.time) * (1 - Math.exp(-(to < this.time ? (d?.snap ? SNAP : d?.stop ? STOP : INTO) : OUT) * real)); if (to === 0 && this.time < REST) this.time = 0;
    if (this.told && (this.told.left -= real) <= 0) this.told = null;
    this.still = s.p.grounded && s.p.speed < 0.6 ? this.still + real : 0; if (s.p.speed > RUNNING) this.moved = true;
    if (this.cheer > 0) { this.cheer -= s.dt; if (this.cheer <= 0) { if (this.at + 1 < this.run.length) this.go(this.at + 1, false); else this.end(); } return; }
    if (!this.busy) return;
    if (missed) this.miss(missed); this.nice();
    // the go at full speed starts once time is nearly back to it, and back on the spot after a moment where you got to if the lesson says so
    if (this.tries === 1 && this.judge === this.slowJudge) { if (this.time < FULL || (this.rest -= s.dt) > 0) return; if (this.lesson.restart) this.onGo(this.lesson, true); this.judge = this.part.watch(this.fail); }
    if (this.judge.tick?.(s)) this.won();
  }
  private get busy() { return !this.over && this.cheer <= 0; }
  private ready() { const p = this.part; this.cadence = p.beats ? new Cadence(p.beats, p.loop, this.right) : null; this.tries = this.hits = 0; this.time = 1; this.stop = null; this.slowJudge = null; this.told = null; }
  private tell(say: string, miss: boolean, left = NOTE) { this.told = { note: { say, miss }, left }; }
  /** A beat pressed in time gets a quick word, unless something says more. */
  private nice() { const c = this.cadence; if (!c || c.hits === this.hits) return; this.hits = c.hits; if (!this.told || this.told.left < NOTE - 0.3) this.tell(this.hits % 2 ? "Nice." : "Got it.", false, NICE); }
  private miss({ beat, miss }: Missed) { this.tell(`${miss === "early" ? "Too early." : "Too late."} ${beat.tips?.[miss] ?? ""}`.trim(), true); }
  private won() {
    // a drill done goes straight on to the next part, where you are, with time as it was
    if (this.drilling) { this.drill++; const time = this.time; this.judge = this.part.watch(this.fail); this.ready(); this.time = time; this.tell(`Got it. Next: ${this.part.name.toLowerCase()}.`, false); this.onTry(); return; }
    if (this.slowed && this.tries++ === 0) { this.slowJudge = this.judge; this.rest = this.lesson.restart ? CHEER : 0; this.tell("That's it. Now once more at full speed.", false); this.onTry(); } else this.pass();
  }
  private end() { this.over = true; this.cheer = 0; this.onEnd(); }
  private pass() { this.told = null; this.onPass(this.lesson, this.at === this.run.length - 1); this.cheer = CHEER; }
}
