import type { Action } from "../engine/keys";
import { STANDS, TARGETS, type Place } from "../world/maps/yard/layout";
import type { V3 } from "../world/parts/forms";
import { PISTOL, plain, weaponOf, type Legs, type SandboxSetup, type Settings } from "./config";
import { CARVE, JUMP, SLIDE, SPRINT, TURNING, WALK, type MoveEvent, type Player } from "./player";

/*
 * The tutorial: a gallery of short lessons, each one move or one gun trick, all on the yard.
 * A lesson says what to press, watches for you doing it, and moves you on. Every lesson is a row in LESSONS: its words, where it is, what it lends you, and a judge that's handed what happens and says when you've done it.
 * A run is just a list of lessons, played back to back. One card is a run of one.
 * A lesson that teaches a sequence lists it as beats: each key in turn, and checks on how you are right now that say when pressing it works. The card lights each key as its moment comes, says when a press was too early or too late, and time runs slow until you've done it once.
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
  /** where you are in a lesson whose steps aren't keys pressed at a moment, shown on the card the way beats are */ steps?(): { name: string; keys: readonly Action[]; light: Light }[] }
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
}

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
const rising = (p: Player) => p.vel.y / JUMP;
const ground = ({ p }: Seen) => p.move.at === "ground";
const sliding = ({ p }: Seen) => p.move.at === "slide";
const canSlide = ({ p }: Seen) => p.could("slide");
const always = () => true;
const BEAT = {
  slide: { name: "Slide", keys: ["slide"], here: ground, open: canSlide, early: always, does: "slide", tips: { early: "Get running first." } },
  /** out of a slide still fast enough to fly faster than a run */
  hopOut: { name: "Jump", keys: ["jump"], here: sliding, open: ({ p }) => p.speed >= PAST_SPRINT.at(p), does: "jump", tips: { late: "Jump sooner, while the slide's still fast." } },
  /** a dive on the way up a jump that hasn't had one, from a slide when `slid` */
  dive: (slid: boolean): Beat => ({
    name: "Dive", keys: ["dive"], here: ({ p }) => { const m = air(p); return !!m && !m.dived && (!slid || !!m.slid); },
    open: ({ p }) => rising(p) <= LIFT.opens && rising(p) > LIFT.shuts, best: ({ p }) => rising(p) <= LIFT.best, early: ({ p }) => rising(p) > LIFT.opens,
    tips: { early: "Wait until the jump slows near the top.", late: "Dive before you start to fall." },
  }),
  /** a jump that only gets you started, any time on the ground */ start: { name: "Jump", keys: ["jump"], here: ground, open: always, does: "jump", quiet: true },
  kick: { name: "Kick off", keys: ["jump"], here: ({ p }: Seen) => p.could("kick"), open: always, does: "walljump", tips: { early: "Wait until you reach the wall.", late: "Kick off while you're on the wall." } },
} satisfies Record<string, Beat | ((slid: boolean) => Beat)>;

/** A super jump: a jump, then a dive while LIFT is open, and up you go. */
const lofted = (fromSlide: boolean, fail: Fail): Judge => {
  /** `rise` is how fast you were rising last frame, which is how you were when dive was pressed */
  let from: number | null = null, top = 0, slid = false, dived = false, high = false, rise = 1;
  return {
    hear: (c, { p }) => {
      if (c.kind !== "move") return false;
      if (c.e === "jump") { from = top = p.pos.y; slid = !!air(p)?.slid; dived = high = false; }
      else if (c.e === "dive") { dived = true; high = !!air(p)?.high && rise <= LIFT.opens && rise > LIFT.shuts; }
      else if (c.e === "land" && from !== null) {
        const ok = high && top - from > SUPER && (slid || !fromSlide);
        // a dive out of time has been told already, as too early or too late
        if (!ok && fromSlide && !slid) fail("Jump out of a slide, not a run."); else if (!ok && !dived) fail("No dive that time.");
        from = null; return ok;
      }
      return false;
    },
    tick: ({ p }) => { top = Math.max(top, p.pos.y); rise = rising(p); return false; },
  };
};

export const LESSONS: Lesson[] = [
  { id: "sprint", group: "Movement", name: "Sprint", blurb: "Run instead of walk.", at: "field", say: (k) => `Hold ${k("forward")} and ${k("sprint")} to run.`, watch: () => hold(1.2, ({ p, held }) => held("sprint") && held("forward") && p.move.at === "ground" && p.speed > RUNNING) },
  { id: "slide", group: "Movement", name: "Slide", blurb: "Drop low and keep your speed.", at: "field", say: (k) => `Sprint, then tap ${k("slide")} to slide.`, watch: () => once("slide") },
  {
    id: "hop", group: "Movement", name: "Jump out of a slide", blurb: "Take the slide's speed into the air.", at: "field", say: (k) => `Slide, then press ${k("jump")} before it stops. You keep the slide's speed in the air.`, beats: [BEAT.slide, BEAT.hopOut],
    goal: PAST_SPRINT,
    // a jump out of a slide that's still fast, so you fly faster than you could run
    watch: (fail) => { let off: boolean | null = null, fast = false; return {
      hear: (c, { p }) => {
        if (c.kind !== "move") return false; if (c.e === "jump") { off = !!air(p)?.slid; fast = false; }
        else if (c.e === "land" && off !== null) { const was = off; off = null; if (was && fast) return true; fail(was ? "Lost your speed. Jump sooner in the slide." : "That was a jump from a run. Slide first."); }
        return false;
      },
      tick: ({ p }) => { if (off && p.move.at === "air" && p.speed >= PAST_SPRINT.at(p)) fast = true; return false; },
    }; },
  },
  { id: "dive", group: "Movement", name: "Dive", blurb: "Throw yourself forward.", at: "field", say: (k) => `Sprint and press ${k("dive")} to throw yourself forward.`, watch: () => once("dive", ({ p }) => !air(p)?.high) },
  { id: "ledge", group: "Movement", name: "Climb", blurb: "Pull yourself up onto a ledge.", at: "ledge", say: (k) => `Run at the ledge, jump and keep holding ${k("jump")}. You pull yourself up.`, watch: () => once("mantle") },
  { id: "window", group: "Movement", name: "Window", blurb: "Vault through a window.", at: "window", say: (k) => `Jump at the window while holding ${k("forward")} to climb through it.`, watch: () => once("mantle", ({ p }) => p.move.at === "mantle" && !!p.move.low) },
  {
    id: "chain", group: "Movement", name: "Slide hop", blurb: "Chain pushes and keep going fast.", at: "field", say: (k) => `Sprint and jump, then tap ${k("slide")} in the air for a push. Land, tap ${k("sprint")} to get up still fast, and jump again. Get two pushes in a row.`, loop: 0,
    beats: [
      { name: "Jump", keys: ["jump"], here: ground, open: canSlide, early: always, does: "jump", tips: { early: "Get running first." } },
      { name: "Push", keys: ["slide"], here: ({ p }) => { const m = air(p); return !!m && !m.pushed && !m.dived; }, open: ({ p }) => p.could("push"), does: "tuck", tips: { late: "Keep your speed up and push sooner." } },
      // sprint in the air after a push lands you running, and on the ground it gets you up
      { name: "Get up", keys: ["sprint"], here: ({ p }) => p.move.at === "slide" || !!air(p)?.pushed, open: always, tips: { late: "Tap it as you land." } },
    ],
    goal: PAST_SLIDE,
    // a push is a slide in the air; slowing to a walk anywhere in between starts the count again. Two in a row and past a slide's speed is done
    watch: (fail) => { let n = 0, slow = 0; return {
      hear: (c) => { if (c.kind === "move" && c.e === "tuck") n++; return false; },
      tick: ({ p, dt }) => { slow = p.grounded && p.speed < RUNNING ? slow + dt : 0; if (slow > 0.3 && n > 0) { n = 0; fail("Lost your speed. Keep the chain going."); } return n >= 2 && p.move.at === "air" && p.speed >= PAST_SLIDE.at(p); },
      progress: () => ({ n: Math.min(n, 2), of: 2, what: "pushes in a row" }),
    }; },
  },
  {
    id: "carve", group: "Movement", name: "Carve", blurb: "Turn in the air to build speed.", at: "field", say: (k) => `Sprint and jump. In the air, hold ${k("left")} and turn left with the mouse, or ${k("right")} and turn right. Turn into the key to pass the mark.`, goal: PAST_SPRINT,
    beats: [{ ...BEAT.start, open: ({ p }) => p.could("carve"), early: always }, { name: "Turn", keys: ["left", "right"], here: ({ p }) => p.move.at === "air", open: ({ p }) => p.could("carve"), quiet: true }],
    // from a sprint jump, under the mark, to past it in the air, turning into a strafe key with no push, dive or wall to explain it
    watch: (fail) => { let yaw: number | null = null, last = 0, from = 0, flying = false, turned = false, away = false, jolted = false; return {
      hear: (c, { p }) => {
        if (c.kind !== "move") return false;
        if (c.e === "jump") { flying = true; from = p.speed; turned = away = jolted = false; if (from >= PAST_SPRINT.at(p)) fail("Too fast to start. Sprint and jump, no slide."); }
        else if (c.e === "tuck" || c.e === "dive" || c.e === "double" || c.e === "walljump") jolted = true;
        else if (c.e === "land" && flying) { flying = false; if (from < PAST_SPRINT.at(p)) fail(jolted ? "Just turn. No push or dive." : turned ? "Not fast enough. Turn harder, right from the jump." : away ? "Turn into the key, not away from it." : "Didn't turn into the key."); }
        return false;
      },
      tick: ({ p, held, dt }) => {
        const side = (held("right") ? 1 : 0) - (held("left") ? 1 : 0), spun = yaw === null || dt <= 0 ? 0 : Math.atan2(Math.sin(p.yaw - yaw), Math.cos(p.yaw - yaw)) / dt; yaw = p.yaw;
        if (!flying || p.move.at !== "air") { last = p.speed; return false; }
        const into = -side * spun; if (into > TURNING) turned = true; else if (side && into < -TURNING) away = true;
        const goal = PAST_SPRINT.at(p), ok = turned && !jolted && from < goal && last < goal && p.speed >= goal; last = p.speed; if (ok) flying = false; return ok;
      },
    }; },
  },
  { id: "super", group: "Movement", name: "Super jump", blurb: "Dive at the top of a jump to go higher.", at: "field", say: (k) => `Jump, then press ${k("dive")} near the top of the jump. The later you press it, the higher you go.`, watch: (fail) => lofted(false, fail), beats: [BEAT.start, BEAT.dive(false)] },
  { id: "slidesuper", group: "Movement", name: "Slide super jump", blurb: "The big one: slide, jump, dive, fly.", at: "field", say: (k) => `Sprint, tap ${k("slide")}, and jump out of the slide with ${k("jump")}. Near the top of that jump, press ${k("dive")}. You go up and a long way forward.`, watch: (fail) => lofted(true, fail), goal: PAST_SPRINT, beats: [BEAT.slide, BEAT.hopOut, BEAT.dive(true)] },
  { id: "wallrun", group: "Movement", flow: true, name: "Wall run", blurb: "Run along a wall.", at: "alley", say: (k) => `Run at a wall at a slant, jump, and keep holding ${k("forward")} to run along it.`, watch: () => hold(0.5, ({ p }) => p.move.at === "wall") },
  { id: "walljump", group: "Movement", flow: true, name: "Off the wall", blurb: "Kick off a wall you're running on.", at: "alley", say: (k) => `Run along a wall, then press ${k("jump")} to jump off it.`, watch: () => once("walljump"), beats: [BEAT.start, BEAT.kick] },
  { id: "double", group: "Movement", flow: true, name: "Double jump", blurb: "A second jump in the air.", at: "alley", say: (k) => `Jump, then press ${k("jump")} again in the air to jump a second time.`, watch: () => once("double"), beats: [BEAT.start, { name: "Again", keys: ["jump"], here: ({ p }) => p.move.at === "air", open: ({ p }) => p.could("double"), does: "double" }] },
  {
    id: "climb", group: "Movement", flow: true, name: "Wall to wall", blurb: "Climb between two walls.", at: "alley", say: (k) => `Jump off one wall, turn to face the other and press ${k("jump")} as you reach it. Keep going to climb.`, beats: [BEAT.start, BEAT.kick], loop: 1,
    watch: (fail) => { let row = 0; return {
      hear: (c) => { if (c.kind !== "move") return false; if (c.e === "land") { if (row > 0) fail("You touched the ground. Go wall to wall."); row = 0; } else if (c.e === "walljump" && c.power > 0) row++; return row >= 3; },
      progress: () => ({ n: row, of: 3, what: "walls in a row" }),
    }; },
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
      { name: "Swap", keys: ["secondary"], here: ({ reload }) => !!reload, open: ({ reload: r }) => !!r && r.t >= r.seat, early: ({ reload: r }) => !!r && r.t < r.seat, tips: { early: "Wait for the new magazine to go in.", late: "Swap the moment it's in." } },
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
/** How fast time runs while you learn a sequence, and how quickly it eases there and back, per second. */
export const SLOW = 0.5, EASE = 3;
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
  constructor(readonly beats: readonly Beat[], readonly loop?: number) { this.pressed = beats.map(() => false); this.since = beats.map(() => Infinity); }
  private find(s: Seen) { for (let i = this.beats.length - 1; i >= 0; i--) if (this.beats[i]!.here(s)) return i; return -1; }
  private after(i: number) { return i + 1 < this.beats.length ? i + 1 : (this.loop ?? -1); }
  /** A key went down. Says what it missed, if that's already plain. */
  press(a: Action, s: Seen): Missed | null {
    const i = this.find(s), b = this.beats[i];
    if (b && !this.pressed[i] && hit(b, a)) { if (b.open(s)) { this.hit(i); this.since[i] = Infinity; return null; } return b.quiet ? null : { beat: b, miss: b.early?.(s) ? "early" : "late" }; }
    // a beat you just missed, or the next one before you've got to it, unless its moment comes in time
    const late = this.beats.findIndex((c, j) => j !== i && !this.pressed[j] && this.since[j] < LATE && hit(c, a)), next = this.after(i >= 0 ? i : this.at), go = late >= 0 ? late : next >= 0 && hit(this.beats[next]!, a) ? next : -1;
    if (go >= 0 && !this.beats[go]!.quiet) this.waiting = { beat: go, miss: late >= 0 ? "late" : "early", left: GRACE };
    return null;
  }
  /** A move happened. A press waiting on it was in time after all. */
  heard(e: MoveEvent) { const w = this.waiting; if (w && this.beats[w.beat]!.does === e) { this.hit(w.beat); this.waiting = null; } }
  private hit(i: number) { this.pressed[i] = true; if (!this.beats[i]!.quiet) this.hits++; }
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

/** One run: its lessons back to back, from the first to the end of the last, or to leaving. */
export class Tutorial {
  at = 0; /** the last lesson is behind you, done or skipped */ over = false;
  /** how fast time runs, eased toward SLOW while you learn a sequence and back to full speed once you have */ time = 1;
  /** a lesson is starting. `move` when you should be put on its spot: the first, one somewhere else, or one started over */ onGo: (l: Lesson, move: boolean) => void = () => {};
  /** one was done. `last` when it was the run's last */ onPass: (l: Lesson, last: boolean) => void = () => {};
  /** a sequence lesson was done slowed down, and now wants it once at full speed */ onTry: () => void = () => {};
  /** the run is over */ onEnd: () => void = () => {};
  private judge: Judge; private cheer = 0; private cadence: Cadence | null = null; private tries = 0; /** the slowed go's judge, done with and kept until time's back up */ private slowJudge: Judge | null = null; private told: { note: Note; left: number } | null = null; private hits = 0;
  /** what a judge says when a try doesn't count, shown unless the lesson's between goes */
  private fail: Fail = (why) => { if (why && this.busy && this.judge !== this.slowJudge) this.say(why, true); };
  constructor(readonly run: readonly Lesson[]) { if (!run.length) throw new Error("a run needs a lesson"); this.judge = this.lesson.watch(this.fail); this.ready(); }
  get lesson() { return this.run[this.at]!; }
  /** just done, and about to move on */ get passed() { return this.cheer > 0; }
  get legs(): Legs | null { return this.lesson.flow ? "flow" : null; }
  get gun() { return this.lesson.gun ?? null; }
  get stand() { return STANDS[this.lesson.at]; }
  /** A movement lesson that teaches a sequence: done once slowed down, then once at full speed. */
  get slowed() { return this.lesson.group === "Movement" && !!this.lesson.beats; }
  /** how fast time should run now */ get pace() { return this.slowed && this.tries === 0 && !this.over && !this.passed ? SLOW : 1; }
  /** the keys this lesson listens for */ get keys(): Action[] { return [...new Set(this.lesson.beats?.flatMap((b) => b.keys) ?? [])]; }
  get note() { return this.told?.note ?? null; }
  /** how far into a lesson that wants a few in a row you are */ get progress() { return this.passed || this.judge === this.slowJudge ? null : (this.judge.progress?.() ?? null); }
  /** which go this is, for a lesson done once slowed down and once at full speed */ get goes() { return this.slowed && !this.over ? { n: Math.min(this.tries + 1, 2), of: 2 } : null; }
  /** Each beat's name, keys and how it looks now, while there's a sequence to show. */
  beats(s: Seen) { if (this.over || this.passed) return null; const c = this.cadence; if (!c) return this.judge.steps?.() ?? null; const l = c.lights(s); return c.beats.map((b, i) => ({ name: b.name, keys: b.keys, light: l[i]! })); }
  /** Starts the run's lesson `i` from the top. You're put on its spot unless it's where you already are and `move` is false. */
  go(i: number, move = true) {
    const was = this.lesson.at; this.at = Math.max(0, Math.min(this.run.length - 1, i)); this.judge = this.lesson.watch(this.fail); this.cheer = 0; this.over = false; this.ready();
    this.onGo(this.lesson, move || this.lesson.at !== was);
  }
  /** The same lesson again, from its spot. */
  again() { this.go(this.at); }
  /** On to the next. Past the last, the run's over. */
  skip() { if (this.at + 1 < this.run.length) this.go(this.at + 1); else this.end(); }
  /** A key went down, before it does anything. */
  press(a: Action, s: Seen) { if (!this.busy || !this.cadence) return; const m = this.cadence.press(a, s); if (m) this.miss(m); this.nice(); }
  hear(c: Cue, s: Seen) { if (c.kind === "move") { this.cadence?.heard(c.e); this.nice(); } if (this.busy && this.judge !== this.slowJudge && this.judge.hear?.(c, s)) this.won(); }
  tick(s: Seen) {
    const real = s.dt / this.time; this.time += (this.pace - this.time) * (1 - Math.exp(-EASE * real));
    if (this.told && (this.told.left -= real) <= 0) this.told = null;
    if (this.cheer > 0) { this.cheer -= s.dt; if (this.cheer <= 0) { if (this.at + 1 < this.run.length) this.go(this.at + 1, false); else this.end(); } return; }
    if (!this.busy) return;
    const m = this.cadence?.tick(s); if (m) this.miss(m); this.nice();
    // the go at full speed starts once time is nearly back to it
    if (this.tries === 1 && this.judge === this.slowJudge) { if (this.time < FULL) return; this.judge = this.lesson.watch(this.fail); }
    if (this.judge.tick?.(s)) this.won();
  }
  private get busy() { return !this.over && this.cheer <= 0; }
  private ready() { const l = this.lesson; this.cadence = l.beats ? new Cadence(l.beats, l.loop) : null; this.tries = this.hits = 0; this.slowJudge = null; this.told = null; }
  private say(say: string, miss: boolean, left = NOTE) { this.told = { note: { say, miss }, left }; }
  /** A beat pressed in time gets a quick word, unless something says more. */
  private nice() { const c = this.cadence; if (!c || c.hits === this.hits) return; this.hits = c.hits; if (!this.told || this.told.left < NOTE - 0.3) this.say(this.hits % 2 ? "Nice." : "Got it.", false, NICE); }
  private miss({ beat, miss }: Missed) { this.say(`${miss === "early" ? "Too early." : "Too late."} ${beat.tips?.[miss] ?? ""}`.trim(), true); }
  private won() { if (this.slowed && this.tries++ === 0) { this.slowJudge = this.judge; this.say("That's it. Now once more at full speed.", false); this.onTry(); } else this.pass(); }
  private end() { this.over = true; this.cheer = 0; this.onEnd(); }
  private pass() { this.told = null; this.onPass(this.lesson, this.at === this.run.length - 1); this.cheer = CHEER; }
}
