import type { Action } from "../engine/keys";
import { STANDS, TARGETS, type Place } from "../world/maps/yard/layout";
import type { V3 } from "../world/parts/forms";
import { weaponOf, type Legs, type SandboxSetup } from "./config";
import { WALK, type MoveEvent, type Player } from "./player";

/*
 * The tutorial: a gallery of short lessons, each one move or one gun trick, all on the yard.
 * A lesson says what to press, watches for you doing it, and moves you on. Every lesson is a row in LESSONS: its words, where it is, what it lends you, and a judge that's handed what happens and says when you've done it.
 * A run is just a list of lessons, played back to back. One card is a run of one.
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
export interface Seen { p: Player; held: (a: Action) => boolean; /** 0 to 1, how far into the sights you are */ ads: number; dt: number }
/** Watches one go at a drill. Either half answers true once it's done. */
export interface Judge { hear?(c: Cue, s: Seen): boolean; tick?(s: Seen): boolean }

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
  watch: () => Judge;
}

/** How a sandbox is set up for the tutorial: nothing can hurt you, nothing runs out, and the targets stand still. */
export const DRILL: SandboxSetup = { bots: 0, level: "ducks", safe: true, ammo: true, stamina: true, power: true, speed: false };
/** Running, in metres a second: anything quicker than a walk. */
const RUNNING = WALK * 1.1;
/** Quicker than any sprint can take you in the air, so speed past it came from carving. */
const CARVING = WALK * 1.42;
/** How high off the ground a super jump gets that a plain one, or a dive straight off the ground, never does. */
const SUPER = 2.2;

/** Done after `secs` of `doing`, added up. */
const hold = (secs: number, doing: (s: Seen) => boolean): Judge => { let t = 0; return { tick: (s) => (doing(s) ? (t += s.dt) : t) >= secs }; };
/** Done the first time `e` happens and `also` holds then. */
const once = (e: MoveEvent, also: (s: Seen, power: number) => boolean = () => true): Judge => ({ hear: (c, s) => c.kind === "move" && c.e === e && also(s, c.power) });
const air = (p: Player) => (p.move.at === "air" ? p.move : null);

/** A super jump: a jump, then a dive near its top, and up you go. */
const lofted = (fromSlide: boolean): Judge => {
  let from = 0, top = 0, slid = false, high = false;
  return {
    hear: (c, { p }) => {
      if (c.kind !== "move") return false;
      if (c.e === "jump") { from = top = p.pos.y; slid = !!air(p)?.slid; high = false; }
      else if (c.e === "dive") high = !!air(p)?.high;
      else if (c.e === "land") { const ok = high && top - from > SUPER && (slid || !fromSlide); high = false; return ok; }
      return false;
    },
    tick: ({ p }) => { top = Math.max(top, p.pos.y); return false; },
  };
};

export const LESSONS: Lesson[] = [
  { id: "sprint", group: "Movement", name: "Sprint", blurb: "Run instead of walk.", at: "field", say: (k) => `Hold ${k("forward")} and ${k("sprint")} to run.`, watch: () => hold(1.2, ({ p, held }) => held("sprint") && held("forward") && p.move.at === "ground" && p.speed > RUNNING) },
  { id: "slide", group: "Movement", name: "Slide", blurb: "Drop low and keep your speed.", at: "field", say: (k) => `Sprint, then tap ${k("slide")} to slide.`, watch: () => once("slide") },
  {
    id: "hop", group: "Movement", name: "Jump out of a slide", blurb: "Take the slide's speed into the air.", at: "field", say: (k) => `Slide, then press ${k("jump")} before it stops. You keep the slide's speed in the air.`,
    watch: () => { let off = false; return { hear: (c, { p }) => { if (c.kind !== "move") return false; if (c.e === "jump") off = !!air(p)?.slid; else if (c.e === "land" && off) return true; return false; } }; },
  },
  { id: "dive", group: "Movement", name: "Dive", blurb: "Throw yourself forward.", at: "field", say: (k) => `Sprint and press ${k("dive")} to throw yourself forward.`, watch: () => once("dive", ({ p }) => !air(p)?.high) },
  { id: "ledge", group: "Movement", name: "Climb", blurb: "Pull yourself up onto a ledge.", at: "ledge", say: (k) => `Run at the ledge, jump and keep holding ${k("jump")}. You pull yourself up.`, watch: () => once("mantle") },
  { id: "window", group: "Movement", name: "Window", blurb: "Vault through a window.", at: "window", say: (k) => `Jump at the window while holding ${k("forward")} to climb through it.`, watch: () => once("mantle", ({ p }) => p.move.at === "mantle" && !!p.move.low) },
  {
    id: "chain", group: "Movement", name: "Slide hop", blurb: "Chain pushes and keep going fast.", at: "field", say: (k) => `Sprint and jump, then tap ${k("slide")} in the air for a push. Land, tap ${k("sprint")} to get up still fast, and jump again. Get two pushes in a row.`,
    // a push is a slide in the air; slowing to a walk anywhere in between starts the count again
    watch: () => { let n = 0, slow = 0; return { hear: (c) => c.kind === "move" && c.e === "tuck" && ++n >= 2, tick: ({ p, dt }) => { slow = p.grounded && p.speed < RUNNING ? slow + dt : 0; if (slow > 0.3) n = 0; return false; } }; },
  },
  {
    id: "carve", group: "Movement", name: "Carve", blurb: "Turn in the air to build speed.", at: "field", say: (k) => `Sprint and jump. In the air, hold ${k("left")} and turn left with the mouse, or ${k("right")} and turn right. Turning into the key builds speed.`,
    // speed past a sprint that comes in the air, with a strafe key down and no push, dive or wall to explain it
    watch: () => { let gain = 0, last = 0, jolt = false; return {
      hear: (c) => { if (c.kind === "move" && c.e !== "step") jolt = true; return false; },
      tick: ({ p, held }) => { const s = p.speed, side = held("left") !== held("right"); if (!jolt && p.move.at === "air" && side && s > CARVING) gain += Math.max(0, s - Math.max(last, CARVING)); last = s; jolt = false; return gain > 1.25; },
    }; },
  },
  { id: "super", group: "Movement", name: "Super jump", blurb: "Dive at the top of a jump to go higher.", at: "field", say: (k) => `Jump, then press ${k("dive")} near the top of the jump. The later you press it, the higher you go.`, watch: () => lofted(false) },
  { id: "slidesuper", group: "Movement", name: "Slide super jump", blurb: "The big one: slide, jump, dive, fly.", at: "field", say: (k) => `Sprint, tap ${k("slide")}, and jump out of the slide with ${k("jump")}. Near the top of that jump, press ${k("dive")}. You go up and a long way forward.`, watch: () => lofted(true) },
  { id: "wallrun", group: "Movement", flow: true, name: "Wall run", blurb: "Run along a wall.", at: "alley", say: (k) => `Run at a wall at a slant, jump, and keep holding ${k("forward")} to run along it.`, watch: () => hold(0.5, ({ p }) => p.move.at === "wall") },
  { id: "walljump", group: "Movement", flow: true, name: "Off the wall", blurb: "Kick off a wall you're running on.", at: "alley", say: (k) => `Run along a wall, then press ${k("jump")} to jump off it.`, watch: () => once("walljump") },
  { id: "double", group: "Movement", flow: true, name: "Double jump", blurb: "A second jump in the air.", at: "alley", say: (k) => `Jump, then press ${k("jump")} again in the air to jump a second time.`, watch: () => once("double") },
  {
    id: "climb", group: "Movement", flow: true, name: "Wall to wall", blurb: "Climb between two walls.", at: "alley", say: (k) => `Jump off one wall, turn to face the other and press ${k("jump")} as you reach it. Keep going to climb.`,
    watch: () => { let row = 0; return { hear: (c) => { if (c.kind !== "move") return false; if (c.e === "land") row = 0; else if (c.e === "walljump" && c.power > 0) row++; return row >= 3; } }; },
  },
  {
    id: "scope", group: "Guns", name: "Scope and zoom", blurb: "Aim down the scope and zoom.", at: "range", gun: "intervention", targets: TARGETS.near, say: (k) => `Hold ${k("ads")} to look through the scope, then roll the mouse wheel to zoom in and out.`,
    watch: () => ({ hear: (c, { ads }) => c.kind === "zoom" && ads > 0.5 }),
  },
  { id: "flat", group: "Guns", name: "A flat shot", blurb: "A fast bullet goes where you aim.", at: "range", gun: "intervention", targets: [TARGETS.far], say: () => "Hit the target at the far end. The Intervention's bullet barely falls, so aim right at it.", watch: () => ({ hear: (c) => c.kind === "hit" && c.gun === weaponOf("intervention")?.name }) },
  { id: "drop", group: "Guns", name: "Bullet drop", blurb: "A slow bullet falls. Aim high.", at: "range", gun: "sharps", targets: [TARGETS.far], say: () => "Hit the target at the far end with the Sharps. Its bullet is slow and falls a long way, so aim above it.", watch: () => ({ hear: (c) => c.kind === "hit" && c.gun === weaponOf("sharps")?.name }) },
  {
    id: "bolt", group: "Guns", name: "The bolt", blurb: "Stay on the scope between shots.", at: "range", gun: "intervention", targets: TARGETS.near, say: (k) => `Shoot through the scope. Working the bolt takes your eye off it, but keep holding ${k("ads")} and you come straight back in. Fire twice without letting go.`,
    watch: () => { let n = 0; return { hear: (c) => { if (c.kind !== "shot") return false; n = c.scoped ? n + 1 : 0; return n >= 2; }, tick: ({ ads }) => { if (ads < 0.05) n = 0; return false; } }; },
  },
  { id: "cancel", group: "Guns", name: "Cut a reload short", blurb: "Swap guns to skip the end of a reload.", at: "range", gun: "intervention", targets: TARGETS.near, say: (k) => `Press ${k("reload")}, and the moment the new magazine is in, press ${k("secondary")}. Swapping guns skips the rest of the reload.`, watch: () => ({ hear: (c) => c.kind === "cancel" }) },
  { id: "wall", group: "Guns", name: "Through a wall", blurb: "Shoot someone behind thin cover.", at: "booth", gun: "intervention", targets: [TARGETS.booth], say: () => "Rounds go through thin walls. Shoot the target hiding behind the plywood.", watch: () => ({ hear: (c) => c.kind === "hit" && c.walls > 0 }) },
  { id: "cook", group: "Guns", name: "Cook a grenade", blurb: "Hold a grenade so it goes off as it lands.", at: "pit", gun: "intervention", targets: [TARGETS.pit], say: (k) => `Hold ${k("nade")} to pull the pin and keep holding through the ticks, then let go to throw. Cooked, it goes off as it lands.`, watch: () => ({ hear: (c) => c.kind === "throw" && c.cooked >= 1.2 }) },
];

/** The lessons with these ids, in gallery order, whatever order they were picked in. */
export const runOf = (ids: Iterable<string>) => { const want = new Set(ids); return LESSONS.filter((l) => want.has(l.id)); };
/** Seconds to enjoy having done one before the next begins. */
export const CHEER = 1.4;

/** One run: its lessons back to back, from the first to the end of the last, or to leaving. */
export class Tutorial {
  at = 0; /** the last lesson is behind you, done or skipped */ over = false;
  /** a lesson is starting. `move` when you should be put on its spot: the first, one somewhere else, or one started over */ onGo: (l: Lesson, move: boolean) => void = () => {};
  /** one was done. `last` when it was the run's last */ onPass: (l: Lesson, last: boolean) => void = () => {};
  /** the run is over */ onEnd: () => void = () => {};
  private judge: Judge; private cheer = 0;
  constructor(readonly run: readonly Lesson[]) { if (!run.length) throw new Error("a run needs a lesson"); this.judge = this.lesson.watch(); }
  get lesson() { return this.run[this.at]!; }
  /** just done, and about to move on */ get passed() { return this.cheer > 0; }
  get legs(): Legs | null { return this.lesson.flow ? "flow" : null; }
  get gun() { return this.lesson.gun ?? null; }
  get stand() { return STANDS[this.lesson.at]; }
  /** Starts the run's lesson `i` from the top. You're put on its spot unless it's where you already are and `move` is false. */
  go(i: number, move = true) {
    const was = this.lesson.at; this.at = Math.max(0, Math.min(this.run.length - 1, i)); this.judge = this.lesson.watch(); this.cheer = 0; this.over = false;
    this.onGo(this.lesson, move || this.lesson.at !== was);
  }
  /** The same lesson again, from its spot. */
  again() { this.go(this.at); }
  /** On to the next. Past the last, the run's over. */
  skip() { if (this.at + 1 < this.run.length) this.go(this.at + 1); else this.end(); }
  hear(c: Cue, s: Seen) { if (this.busy && this.judge.hear?.(c, s)) this.pass(); }
  tick(s: Seen) {
    if (this.cheer > 0) { this.cheer -= s.dt; if (this.cheer <= 0) { if (this.at + 1 < this.run.length) this.go(this.at + 1, false); else this.end(); } return; }
    if (this.busy && this.judge.tick?.(s)) this.pass();
  }
  private get busy() { return !this.over && this.cheer <= 0; }
  private end() { this.over = true; this.cheer = 0; this.onEnd(); }
  private pass() { this.onPass(this.lesson, this.at === this.run.length - 1); this.cheer = CHEER; }
}
