import * as THREE from "three";
import type { Action } from "../engine/input";
import type { WorkKind, Works } from "./works";
import type { ZombieKind } from "./zombies";

/** How a run stands, as far as a lesson needs to know. */
export interface Run { works: Works; /** the wave that's on or was last, and whether it's quiet */ wave: number; quiet: boolean; kills: number; /** you're at a gun */ seated: boolean; /** you carry a grapple */ hooks: boolean; /** what's on its feet out there */ about: ReadonlySet<ZombieKind> }
/** One thing a run of zombies teaches, the first time there's a use for it. */
export interface Rope {
  id: string; name: string; say(k: (a: Action) => string, r: Run): string;
  /** whether it's worth saying now */ ready(r: Run): boolean; /** whether you've got it. Without this it's about something that comes for you, and you've got it once that's gone */ done?(r: Run): boolean;
  /** the kind it's about, which goes ahead of anything else */ meets?: ZombieKind; /** where to go for it */ spot?(r: Run): THREE.Vector3 | null;
}

const has = (w: Works, kind: WorkKind, level = 1) => w.plots.some((p, i) => p.kind === kind && w.levels[i]! >= level);
/** The first spot of a kind with nothing on it yet that there's money for. */
const free = (w: Works, kind: WorkKind) => w.plots.findIndex((p, i) => p.kind === kind && !w.levels[i] && (w.job(i)?.price ?? Infinity) <= w.money);
const up = (w: Works, kind: WorkKind) => w.plots.findIndex((p, i) => p.kind === kind && w.works(i));
const worn = (w: Works) => w.plots.findIndex((_, i) => { const j = w.job(i); return j?.what === "repair" && j.price <= w.money && w.wards.list[i]!.hp < w.wards.list[i]!.full * 0.6; });
const flag = (w: Works) => { const i = w.plots.findIndex((p, n) => p.kind === "flag" && (w.job(n)?.price ?? Infinity) <= w.money); return i; };
const at = (w: Works, i: number) => (i < 0 ? null : w.plots[i]!.at);

/** Everything there is to learn, soonest first. */
export const ROPES: readonly Rope[] = [
  { id: "titan", meets: "titan", name: "A titan", ready: (r) => r.about.has("titan"), say: () => "Shots bounce off its hide. Hit the parts that glow: its chest, its shoulders and the back of its neck." },
  { id: "behemoth", meets: "behemoth", name: "A behemoth", ready: (r) => r.about.has("behemoth"), say: (k, r) => `Shoot its glowing knees and it falls on the crowd.${r.hooks ? ` Or grapple up with ${k("tool")} and cut the back of its neck with ${k("melee")}.` : ""} When a hand comes for you, move.` },
  { id: "bomber", meets: "bomber", name: "A bomber", ready: (r) => r.about.has("bomber"), say: () => "The ones glowing red blow up when they die. Shoot them in the thick of the crowd, before they get to your walls." },
  { id: "board", name: "Board up a gap", ready: (r) => free(r.works, "barricade") >= 0, done: (r) => has(r.works, "barricade"), spot: (r) => at(r.works, free(r.works, "barricade")), say: (k) => `They walk in through the gaps in the fence. Go to one and hold ${k("melee")} to board it up.` },
  { id: "shoot", name: "Shoot for money", ready: (r) => r.about.size > 0, done: (r) => r.kills >= 3, say: () => "Every kill pays, and a headshot pays more. Money builds everything here." },
  { id: "bench", name: "Build an ammo bench", ready: (r) => r.quiet && free(r.works, "bench") >= 0, done: (r) => has(r.works, "bench"), spot: (r) => at(r.works, free(r.works, "bench")), say: (k) => `Hold ${k("melee")} at the marker to build it. After that, a tap there fills your magazine and grenades.` },
  { id: "turret", name: "Build a turret", ready: (r) => free(r.works, "sentry") >= 0, done: (r) => has(r.works, "sentry"), spot: (r) => at(r.works, free(r.works, "sentry")), say: (k) => `It shoots by itself while you do something else. Hold ${k("melee")} at the marker to build it.` },
  { id: "take", name: "Take over the turret", ready: (r) => !r.quiet && up(r.works, "sentry") >= 0, done: (r) => r.seated, spot: (r) => at(r.works, up(r.works, "sentry")), say: (k) => `You can fire it yourself. Tap ${k("melee")} at the turret to climb on, and again to climb off.` },
  { id: "repair", name: "Patch it up", ready: (r) => r.quiet && worn(r.works) >= 0, done: () => false, spot: (r) => at(r.works, worn(r.works)), say: (k) => `Something you built is close to breaking. Hold ${k("melee")} there to repair it before the next wave.` },
  { id: "flag", name: "Raise the flag", ready: (r) => r.works.stage === 0 && flag(r.works) >= 0, done: (r) => r.works.stage > 0, spot: (r) => at(r.works, flag(r.works)), say: (k) => `You can afford a proper wall. Hold ${k("melee")} at the flag, and the camp grows as soon as it's quiet. What you've built comes with you.` },
  { id: "strike", name: "Call an orbital strike", ready: (r) => !r.quiet && r.works.radio > 0 && r.works.rest <= 0, done: (r) => r.works.radio > 0 && r.works.rest > 0, say: (k) => `Hold ${k("strike")}, look at the crowd and let go. Stand well back.` },
];
/** Seconds a lesson has to itself. After that it makes way for another there's a use for, and stays until there is one. */
const STAYS = 25;
/** Seconds "Done" shows. */
const CHEER = 2;
/** Seconds between one and the next. */
const GAP = 1.5;

/** Teaches a run of your own as it goes: one thing at a time, when there's a use for it, and never the same thing once you've got it. */
export class Ropes {
  now: Rope | null = null; /** you've just done it */ passed = false; private t = 0; private wait = GAP; private shown = new Set<string>(); private turn = "";
  /** @param known ids of those you've got already @param learnt you've got another */
  constructor(private known: ReadonlySet<string>, private learnt: (id: string) => void) {}
  tick(dt: number, r: Run) {
    const turn = `${r.wave}${r.quiet}`; if (turn !== this.turn) { this.turn = turn; this.shown.clear(); if (this.now) this.shown.add(this.now.id); }
    this.t += dt; const c = this.now;
    if (c) {
      if (this.passed) { if (this.t > CHEER) this.drop(); return; }
      if (c.done ? c.done(r) || (c.id === "repair" && r.quiet && worn(r.works) < 0) : !c.ready(r)) { this.pass(c); return; }
      if (c.done && !c.ready(r)) { this.drop(); return; }
      if (this.t > STAYS) { /* you've had time to read about it, and know it when you see it */ if (c.meets) { this.learnt(c.id); this.drop(); return; } const n = this.next(r); if (n) this.show(n); return; }
      const met = c.meets ? null : this.next(r); if (met?.meets) this.show(met); return;
    }
    for (const q of ROPES) if (!this.known.has(q.id) && q.done?.(r)) this.learnt(q.id);
    if ((this.wait -= dt) > 0) return; const n = this.next(r); if (n) this.show(n);
  }
  private next(r: Run) { return ROPES.find((q) => !this.known.has(q.id) && !this.shown.has(q.id) && q.ready(r)) ?? null; }
  private show(q: Rope) { this.now = q; this.t = 0; this.passed = false; this.shown.add(q.id); }
  private pass(q: Rope) { this.passed = true; this.t = 0; this.learnt(q.id); }
  private drop() { this.now = null; this.passed = false; this.wait = GAP; }
}
