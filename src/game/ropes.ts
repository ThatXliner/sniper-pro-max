import * as THREE from "three";
import type { Action } from "../engine/input";
import { ARMORY_AFTER, type WorkKind, type Works } from "./works";
import type { ZombieKind } from "./zombies";

/** How a run stands, as far as a lesson needs to know. */
export interface Run { works: Works; /** the wave that's on or was last, and whether it's quiet */ wave: number; quiet: boolean; kills: number; /** you're at a gun */ seated: boolean; /** you carry a grapple */ hooks: boolean; /** what's out of the ground and on its way */ about: ReadonlySet<Sight>; /** the kinds you've killed one of */ felled: ReadonlySet<ZombieKind>; /** where the nearest giant's neck is, and how far you've got with getting there */ neck: Neck | null; /** you've killed a giant with a blade */ cut: boolean; /** you've used the horn */ blown: boolean; /** the run is kept, for you to carry on with */ kept: boolean; /** there's nothing in your hands a close-up would spoil */ free: boolean; /** the gun you came with */ gun: string; hp: number; /** your health is coming back */ mending: boolean; /** you've had a look round the armory */ shopped: boolean; /** where the nearest of a kind is */ where(kind: ZombieKind): THREE.Vector3 | null }
/** The way onto a giant's back: too far off to hook it, in front of it, on a rope to its front, past it, and close enough to cut. */
export interface Neck { at: THREE.Vector3; step: "far" | "front" | "roped" | "behind" | "cut"; /** it catches people */ grabs: boolean }
/** Something out there worth a word: a kind, or one of any kind on its way up a wall. */
export type Sight = ZombieKind | "climber";
/** What a close-up can be of. */
export type Look = Sight | "camp" | "gates" | "neck";
/** One thing a run of zombies teaches, the first time there's a use for it. */
export interface Rope {
  id: string; name: string; say(k: (a: Action) => string, r: Run): string;
  /** whether it's worth saying now */ ready(r: Run): boolean; /** whether you've got it. Without this it's about something that comes for you, and you've got it once that's gone */ done?(r: Run): boolean;
  /** the kind it's about, which goes ahead of anything else */ meets?: ZombieKind; /** so does this, though it's about none of them */ urgent?: true; /** it's shown close up, with the world stopped, until you move on. That goes ahead of everything but another */ look?: Look; /** and what there is to know about it */ lore?: string;
  /** seconds it's up for, for one there's nothing to do about */ reads?: number; /** where to go for it, or to aim */ spot?(r: Run): THREE.Vector3 | null;
}

const has = (w: Works, kind: WorkKind, level = 1) => w.plots.some((p, i) => p.kind === kind && w.levels[i]! >= level);
/** The first spot of a kind with nothing on it yet that there's money for. */
const free = (w: Works, kind: WorkKind) => w.plots.findIndex((p, i) => p.kind === kind && !w.levels[i] && !w.job(i)?.wave && (w.job(i)?.price ?? Infinity) <= w.money);
const up = (w: Works, kind: WorkKind) => w.plots.findIndex((p, i) => p.kind === kind && w.works(i));
const worn = (w: Works) => w.plots.findIndex((_, i) => { const j = w.job(i); return j?.what === "repair" && j.price <= w.money && w.wards.list[i]!.hp < w.wards.list[i]!.full * 0.6; });
/** Where to go to heal: a med bay, or the fire while there isn't one. */
const mend = (w: Works) => at(w, up(w, "medbay")) ?? w.fire;
/** Something that could be a step better than it is, for money there is. */
const better = (w: Works) => w.plots.findIndex((p, i) => p.kind !== "flag" && w.works(i) && w.job(i)?.what === "upgrade" && w.job(i)!.price <= w.money);
const flag = (w: Works) => { const i = w.plots.findIndex((p, n) => p.kind === "flag" && !w.job(n)?.wave && (w.job(n)?.price ?? Infinity) <= w.money); return i; };
const ruin = (w: Works) => Math.max(free(w, "farm"), free(w, "tower"));
const at = (w: Works, i: number) => (i < 0 ? null : w.plots[i]!.at);

/** Whether there's a giant to climb, for somebody who can and has met one already. */
const climbable = (r: Run) => r.hooks && !!r.neck && (r.wave > 9 || r.about.has("behemoth") || r.felled.has("titan"));
const ONTO: Record<Neck["step"], (k: (a: Action) => string) => string> = {
  far: () => "It's too far off for your grapple. Let it come closer, or go out and meet it.",
  front: (k) => `Aim at its head and press ${k("tool")}. The rope pulls you up to it.`,
  roped: (k) => `Look up over its shoulder and press ${k("jump")} to fly past its head.`,
  behind: (k) => `You're behind it. Turn round, aim at the glow on its neck and press ${k("tool")}.`,
  cut: (k) => `Look at the glow and press ${k("melee")} to cut it.`,
};
/** What its hands do to somebody on the way up. */
const hands = (k: (a: Action) => string, n: Neck | null) => (n?.grabs ? `Stay out of its hands! Get caught and it eats you, unless you cut yourself free with ${k("melee")}.` : "Stay clear of its hands. They hit hard.");

/** Meeting each of them for the first time. */
const sights = (rows: readonly [Sight, string, string, () => string][]): Rope[] => rows.map(([look, name, lore, say]) => ({ id: `see-${look}`, look, name, lore, say, ready: (r) => r.about.has(look) }));

/** Everything there is to learn, soonest first. */
export const ROPES: readonly Rope[] = [
  { id: "see-camp", look: "camp", name: "Your camp", ready: (r) => r.works.stage === 0, lore: "Every other camp on this road has gone quiet. This one still has its fire lit.", say: () => "Keep them out of it for as long as you can. When they get you, the run is over." },
  { id: "see-gates", look: "gates", name: "Where they come from", ready: () => true, lore: "They were buried out here a long time ago, and buried deep. They got back up.", say: () => "Every wave climbs out of this ground and walks to you. The farther out you drop them, the less gets broken." },
  ...sights([
    ["titan", "Titan", "It took a whole graveyard to make one of these.", () => "Shots bounce off its hide. Hit what glows: its chest, its shoulders and the back of its neck."],
    ["behemoth", "Behemoth", "Taller than any wall you'll ever build. You feel it in the ground before you see it.", () => "Shoot out its glowing knees and it falls on its own crowd. When a hand comes for you, move."],
    ["bomber", "Bomber", "Packed with powder and pointed at the nearest wall. It has no idea what it's carrying.", () => "Shoot the red charge on its chest and it blows up, taking the zombies right beside it along. Shoot its head and it just drops, for more money. Either way, get it before it's at your wall."],
    ["runner", "Runner", "Nothing left on it but bone and hurry.", () => "It gets to you long before the rest do. Shoot runners first."],
    ["climber", "They climb", "Put up a wall and they'll use each other for a ladder.", () => "Shoot one on its way up and it falls. Kill the ones at the bottom and the whole pile comes down."],
    ["walker", "Walker", "Slow, and in no hurry. It never tires and it never turns back.", () => "Aim for the head. It drops them fastest and pays the most."],
  ]),
  { id: "see-neck", look: "neck", name: "Its neck", ready: climbable, lore: "It can knock down a wall, and it can't reach its own back.", say: (k, r) => `One cut here kills it. Grapple onto its head with ${k("tool")}, fly over it, hook the neck from behind and cut with ${k("melee")}. ${hands(k, r.neck)}` },
  { id: "titan", meets: "titan", name: "Bring down the titan", ready: (r) => r.about.has("titan"), done: (r) => r.felled.has("titan"), say: () => "Shots bounce off its hide. Hit the parts that glow: its chest, its shoulders and the back of its neck." },
  { id: "behemoth", meets: "behemoth", name: "Bring down the behemoth", ready: (r) => r.about.has("behemoth"), done: (r) => r.felled.has("behemoth"), say: () => "Shoot its glowing knees and it falls on the crowd. When a hand comes for you, move." },
  { id: "bomber", meets: "bomber", name: "Stop a bomber", ready: (r) => r.about.has("bomber"), done: (r) => r.felled.has("bomber"), spot: (r) => r.where("bomber"), say: () => "Shoot its red charge to blow up whatever is beside it. Its head pays more." },
  { id: "heal", urgent: true, name: "You don't heal by yourself", ready: (r) => r.hp < (r.quiet ? 70 : 30) && !!mend(r.works), done: (r) => r.mending, spot: (r) => mend(r.works), say: (_k, r) => (up(r.works, "medbay") >= 0 ? "Stand by the med bay until you're patched up." : "Stand by the campfire and it comes back, very slowly. A med bay heals you much faster.") },
  { id: "neck", urgent: true, name: "Cut its neck", ready: climbable, done: (r) => r.cut, spot: (r) => (r.neck && r.neck.step !== "cut" ? r.neck.at.clone().setY(r.neck.at.y - 1.9) : null), say: (k, r) => { const step = r.neck?.step ?? "far"; return `${ONTO[step](k)}${step === "cut" ? "" : ` ${hands(k, r.neck)}`}`; } },
  { id: "set", name: "You're stuck with this set", ready: (r) => r.works.cleared < ARMORY_AFTER, reads: 9, say: (_k, r) => `The ${r.gun} and everything else you brought is all you get for now. Clear wave ${ARMORY_AFTER} and you can build an armory, which is the only place to change it.` },
  { id: "board", name: "Board up a gap", ready: (r) => free(r.works, "barricade") >= 0, done: (r) => has(r.works, "barricade"), spot: (r) => at(r.works, free(r.works, "barricade")), say: (k) => `They walk in through the gaps in the fence. Go to one and hold ${k("melee")} to board it up.` },
  { id: "shoot", name: "Shoot for money", ready: (r) => r.about.size > 0, done: (r) => r.kills >= 3, say: () => "Every kill pays, and a headshot pays more. The bar at the top fills up as the wave dies. Once it's full you get some quiet to build in." },
  { id: "bench", name: "Build an ammo bench", ready: (r) => r.quiet && free(r.works, "bench") >= 0, done: (r) => has(r.works, "bench"), spot: (r) => at(r.works, free(r.works, "bench")), say: (k) => `Hold ${k("melee")} at the marker to build it. After that, a tap there fills your magazine and grenades.` },
  { id: "turret", name: "Build a turret", ready: (r) => free(r.works, "sentry") >= 0, done: (r) => has(r.works, "sentry"), spot: (r) => at(r.works, free(r.works, "sentry")), say: (k) => `It shoots by itself while you do something else. Hold ${k("melee")} at the marker to build it.` },
  { id: "take", name: "Take over the turret", ready: (r) => !r.quiet && up(r.works, "sentry") >= 0, done: (r) => r.seated, spot: (r) => at(r.works, up(r.works, "sentry")), say: (k) => `You can fire it yourself. Tap ${k("melee")} at the turret to climb on, and again to climb off.` },
  { id: "repair", name: "Patch it up", ready: (r) => r.quiet && worn(r.works) >= 0, done: () => false, spot: (r) => at(r.works, worn(r.works)), say: (k) => `Something you built is close to breaking. Hold ${k("melee")} there to repair it before the next wave.` },
  { id: "saved", name: "Your run is saved", ready: (r) => r.kept && r.quiet && r.wave > 0, reads: 9, say: () => "It's kept after every wave. Leave whenever you like, and pick Continue under Your runs to carry on." },
  { id: "medbay", name: "Build a med bay", ready: (r) => r.quiet && r.hp < 100 && free(r.works, "medbay") >= 0, done: (r) => has(r.works, "medbay"), spot: (r) => at(r.works, free(r.works, "medbay")), say: (k) => `You're hurt, and the fire takes for ever. Hold ${k("melee")} at the marker to build a med bay, then stand by it.` },
  { id: "armory", name: "Build the armory", ready: (r) => r.quiet && free(r.works, "armory") >= 0, done: (r) => has(r.works, "armory"), spot: (r) => at(r.works, free(r.works, "armory")), say: (k) => `You've lasted long enough to have one. Hold ${k("melee")} at the marker to build it, and you're no longer stuck with what you brought.` },
  { id: "shop", name: "Change what you carry", ready: (r) => r.quiet && up(r.works, "armory") >= 0, done: (r) => r.shopped, spot: (r) => at(r.works, up(r.works, "armory")), say: (k) => `Tap ${k("melee")} at the armory to buy guns and attachments and make your guns hit harder.` },
  { id: "gun", name: "Build a mounted gun", ready: (r) => r.quiet && free(r.works, "gun") >= 0, done: (r) => has(r.works, "gun"), spot: (r) => at(r.works, free(r.works, "gun")), say: (k) => `This one needs you on it. Hold ${k("melee")} at the marker to build it, then tap ${k("melee")} to climb on.` },
  { id: "horn", name: "Buy the goat horn", ready: (r) => r.quiet && r.wave > 0 && has(r.works, "sentry") && free(r.works, "horn") >= 0, done: (r) => has(r.works, "horn"), spot: (r) => at(r.works, free(r.works, "horn")), say: (k) => `It calls the next wave early, for when you'd rather not wait. Hold ${k("melee")} at the marker to put it up.` },
  { id: "blow", name: "Call the next wave", ready: (r) => r.quiet && up(r.works, "horn") >= 0, done: (r) => r.blown, spot: (r) => at(r.works, up(r.works, "horn")), say: (k) => `Tap ${k("melee")} at the horn when you're ready. Everything it brings pays 15% more, and you can call a few at once.` },
  { id: "upgrade", name: "Make something stronger", ready: (r) => r.quiet && r.wave > 1 && better(r.works) >= 0, done: (r) => r.works.plots.some((p, i) => p.kind !== "flag" && r.works.levels[i]! > 1), spot: (r) => at(r.works, better(r.works)), say: (k) => `What you've built can be built up. Hold ${k("melee")} there to improve it.` },
  { id: "flag", name: "Raise the flag", ready: (r) => r.works.raised === 0 && flag(r.works) >= 0, done: (r) => r.works.raised > 0, spot: (r) => at(r.works, flag(r.works)), say: (k) => `You can afford a wall of logs. Hold ${k("melee")} at the flag, and the camp grows as soon as it's quiet. What you've built comes with you.` },
  { id: "ruin", name: "Repair a ruin", ready: (r) => r.quiet && r.works.raised > 0 && ruin(r.works) >= 0, done: (r) => has(r.works, "tower") || has(r.works, "farm"), spot: (r) => at(r.works, ruin(r.works)), say: (k) => `There's a broken farm and a chapel tower out in the field. Walk out while it's quiet and hold ${k("melee")} at one to make it part of your fortress.` },
  { id: "radio", name: "Put up a radio", ready: (r) => r.quiet && free(r.works, "radio") >= 0, done: (r) => has(r.works, "radio"), spot: (r) => at(r.works, free(r.works, "radio")), say: (k) => `With a radio you can call strikes down on the crowd. Hold ${k("melee")} at the marker to build it.` },
  { id: "strike", name: "Call an orbital strike", ready: (r) => !r.quiet && r.works.radio > 0 && r.works.rest <= 0, done: (r) => r.works.radio > 0 && r.works.rest > 0, say: (k) => `Hold ${k("strike")} to look down at the controller. Move the ring onto the crowd and press ${k("fire")}. They keep coming while you do.` },
];
/** Seconds a lesson has to itself. After that it makes way for another there's a use for, and stays until there is one. */
const STAYS = 25;
/** Seconds "Done" shows. */
const CHEER = 2;
/** Seconds until another try at a close-up there was nowhere to take from. */
const AGAIN = 2;
/** Seconds between one and the next. */
const GAP = 1.5;

/** Teaches a run of your own as it goes: one thing at a time, when there's a use for it, and never the same thing once you've got it. */
export class Ropes {
  now: Rope | null = null; /** you've just done it */ passed = false; private t = 0; private wait = GAP; private shown = new Set<string>(); /** seconds until another try at one there was nowhere to look from */ private put = new Map<string, number>(); private turn = "";
  /** @param known ids of those you've got already @param learnt you've got another */
  constructor(private known: ReadonlySet<string>, private learnt: (id: string) => void) {}
  tick(dt: number, r: Run) {
    const turn = `${r.wave}${r.quiet}`; if (turn !== this.turn) { this.turn = turn; this.shown.clear(); if (this.now) this.shown.add(this.now.id); }
    for (const [id, t] of this.put) if (t <= dt) this.put.delete(id); else this.put.set(id, t - dt);
    this.t += dt; const c = this.now; if (c?.look) return;
    if (c) {
      if (c.reads) { if (this.t > c.reads) { this.learnt(c.id); this.drop(); } else { const n = this.next(r); if (n?.look || n?.urgent) this.show(n); } return; }
      if (this.passed) { if (this.t > CHEER) this.drop(); return; }
      if (c.done ? c.done(r) || (c.id === "repair" && r.quiet && worn(r.works) < 0) : !c.ready(r)) { this.pass(c); return; }
      if (c.done && !c.ready(r)) { this.drop(); return; }
      if (this.t > STAYS) { /* you've had time to read about it, and know it when you see it */ if (c.meets) { this.learnt(c.id); this.drop(); return; } const n = this.next(r); if (n) this.show(n); return; }
      const met = this.next(r); if (met?.look || ((met?.meets || met?.urgent) && !c.meets && !c.urgent)) this.show(met); return;
    }
    for (const q of ROPES) if (!this.known.has(q.id) && q.done?.(r)) this.learnt(q.id);
    if ((this.wait -= dt) > 0) return; const n = this.next(r); if (n) this.show(n);
  }
  private next(r: Run) { return ROPES.find((q) => !this.known.has(q.id) && !this.shown.has(q.id) && !this.put.has(q.id) && (!q.look || r.free) && q.ready(r)) ?? null; }
  /** You've had your look at it, and it's behind you for good. */
  looked() { const c = this.now; if (!c?.look) return; this.learnt(c.id); this.drop(); }
  /** There's nowhere to look at it from just now, so it's for a little later. */
  later() { const c = this.now; if (!c?.look) return; this.now = null; this.shown.delete(c.id); this.put.set(c.id, AGAIN); }
  private show(q: Rope) { /* what it cuts short comes back after it */ if (q.urgent && this.now) this.shown.delete(this.now.id); this.now = q; this.t = 0; this.passed = false; this.shown.add(q.id); }
  private pass(q: Rope) { this.passed = true; this.t = 0; this.learnt(q.id); }
  private drop() { this.now = null; this.passed = false; this.wait = GAP; }
}
