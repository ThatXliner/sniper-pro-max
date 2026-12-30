import { Vector3 } from "three";
import { DRINK, NADES, type NadeId, type Rifle } from "./config";
import type { Move } from "./player";
import { paced, POUR, pour, spent, type Start } from "./reload";

/** What hands can be busy with. */
export type Act = "idle" | "bolt" | "reload" | "draw" | "swing" | "lunge" | "cook" | "throw" | "sip";
/** Seconds a throw takes, and how far into it the thing leaves the hand. */
export const THROW = 0.55, GONE = 0.42;
/** What someone's hands have started on, as everyone else is told: a reload, a swig from a fresh bottle, a cut, a bayonet thrust, or a grenade or can taken in the left hand. */
export type Deed = "reload" | "swig" | "swing" | "lunge" | NadeId | "drink";
export const DEEDS: readonly Deed[] = ["reload", "swig", "swing", "lunge", ...(Object.keys(NADES) as NadeId[]), "drink"];
/** Things somebody does that you have to see or hear coming: pulls a pin, leaves cover in a slide or a jump, runs along a wall or kicks off it, sends out a Sonar pulse. */
export type Cue = "pin" | "slide" | "jump" | "land" | "dive" | "mantle" | "wall" | "pulse";
/** The cues a person's own screen tells the room about. A pin goes out with the grenade it belongs to. */
export const OWN = ["slide", "jump", "land", "dive", "mantle", "wall", "pulse"] as const satisfies readonly Cue[];
export type Own = (typeof OWN)[number];
/** The recording each cue plays where it happened. A wall sounds like a light landing. */
export const HEARD: Record<Cue, string> = { pin: "pin", slide: "slide", jump: "jump", land: "land", dive: "dive", mantle: "mantle", wall: "land", pulse: "power_pulse" };
/** Guns that have to be worked by hand after every shot. */
export const manual = (g?: Pick<Rifle, "action">) => g?.action === "bolt" || g?.action === "pump" || g?.action === "lever";
/** A semi-auto .50 still throws its heavy bolt back and slams it home after every shot, and you hear it though nobody works it. */
export const clacks = (g?: { action: Rifle["action"]; sound?: Pick<Rifle["sound"], "works"> }) => g?.action === "semi" && g.sound?.works === "fifty";
/** Seconds after a shot before a hand-worked gun's bolt, pump or lever starts to move. */
export const BEAT = 0.1;
/** Seconds the working after a shot takes: a hand-worked gun takes most of its cycle, anything else is a flick. */
export const boltTime = (g: Pick<Rifle, "action" | "cycle">) => (manual(g) ? Math.max(0.16, g.cycle - BEAT) : Math.min(0.16, g.cycle * 0.95));

/** What a body is up to that nobody says outright, worked out from what everybody gets told anyway: it's low at a run, so it's sliding; it fired, so there's a bolt to work; that was its last round, so it's reloading. What its hands start on that can't be guessed, a cut or a drink, it's told (`did`), and a bottle breaks when the feed says it killed somebody. */
export class Manner {
  slide = 0; /** flat out through the air */ dive = 0; /** a hand on a ledge */ climb = 0; /** where that ledge is */ edge: Vector3 | null = null; /** radians it leans to its left, along a wall */ tilt = 0; act: Act = "idle"; at = 0; private was = 0; private since = 9; private shots = 0; private left = 0; /** how the reload it's in began */ start: Start = { had: 0, from: 0, full: null }; private ammo = 0; private prev = 0; /** its last round has gone, so a hand-worked gun has no bolt to work */ private dry = false; private toss = 9; private pin = 0;
  /** which cut it's on */ n = 0; /** a bottle in its hand is down to the neck */ broken = false; private pinned: NadeId = "frag"; private sip = 9; private cut = 9; private blow: "swing" | "lunge" = "swing"; private cutFor = 0;
  /** @param told it says when it reloads, so its shots needn't be counted */ constructor(readonly told = false) {}
  /** It pulled a pin and holds on to what's left. Somebody who says so holds on till they say it's thrown. */ pulls(kind: NadeId = "frag") { this.pin = this.told ? 30 : 3; this.pinned = kind; }
  /** A grenade went off in its hand. */
  burst() { this.pin = 0; }
  /** A different gun cancels the old reload and its shot count. */
  rearm() { this.left = 0; this.shots = 0; }
  /** A reload begins, from the share `s.from` of it and with `s.had` rounds still in the gun. */
  private begin(g: Pick<Rifle, "reload" | "action" | "flint" | "blade">, s: Start) { this.start = { ...s, full: null }; this.left = g.reload * (1 - spent(g, s.from)); this.ammo = s.had; this.prev = s.from; this.dry = false; }
  /** It fired, and says how many rounds that left. */
  fired(left: number) { this.dry = left <= 0; this.ammo = left; }
  /** The share of what it's doing that it picks up from. */
  get from() { return this.act === "reload" ? this.start.from : 0; }
  /** Something left its hand, or is about to in `early` seconds. */ throws(early = 0) { this.toss = THROW * GONE - early; this.pin = 0; }
  /** What its left hand has hold of, if anything. */ get palm(): NadeId | "drink" | null { return this.sip < DRINK.sip ? "drink" : this.pin > 0 ? this.pinned : null; }
  /** It started on something, with `g` in its hands. */
  did(d: Deed, g: Pick<Rifle, "reload" | "action" | "blade" | "flint">, s: Start = { had: 0, from: 0, full: null }) {
    if (d === "reload" || d === "swig") { this.begin(g, d === "swig" ? { ...s, from: 0 } : s); this.broken = false; } else if (d === "drink") this.sip = 0;
    else if (d === "swing" || d === "lunge") { this.blow = d; this.cut = 0; this.n++; this.cutFor = (d === "lunge" ? g.flint?.bayonet : g.blade)?.swing ?? 0; } else this.pulls(d);
  }
  /** BBs run in as it goes, and once the gun is full the reload skips what's left of the pouring, as yours does. */
  private fill(g: Pick<Rifle, "action" | "mag" | "reload">) {
    if (g.action === "lever" && this.start.full === null) { const p = pour(g.mag, this.ammo, this.prev, this.at); this.ammo = Math.min(g.mag, this.ammo + p.more); if (p.end !== null) { this.start.full = this.at = p.end; this.left = Math.min(this.left, g.reload * (1 - POUR[1])); } }
    this.prev = this.at;
  }
  /** @param told seconds of a reload still to go, when somebody knows. `b.doing` is the move its legs are in, when it has legs that say */
  step(dt: number, b: { vel: Vector3; crouch: number; air: number; recoil: number; doing?: Move | null }, g: Pick<Rifle, "action" | "cycle" | "mag" | "reload"> & { sound?: Pick<Rifle["sound"], "works"> }, told?: number) {
    const fast = Math.hypot(b.vel.x, b.vel.z), d = b.doing, k = (rate: number) => 1 - Math.exp(-rate * dt); this.slide += (+(d ? d.at === "slide" : b.crouch > 0.5 && fast > 4.8 && b.air < 0.5) - this.slide) * k(13);
    this.dive += (+(d?.at === "air" && d.dived) - this.dive) * k(11); this.climb += (+(d?.at === "mantle") - this.climb) * k(18); this.tilt += ((d?.at === "wall" ? d.side * 0.38 : 0) - this.tilt) * k(9); if (d?.at === "mantle") this.edge = d.to; else if (this.climb < 0.02) this.edge = null;
    this.toss += dt; this.pin -= dt; this.since += dt; this.sip += dt; this.cut += dt; this.left = Math.max(0, this.left - dt); if (b.recoil > this.was + 0.25) { this.since = 0; if (!this.told && ++this.shots >= g.mag) { this.shots = 0; this.begin(g, { had: 0, from: 0, full: null }); } } this.was = b.recoil;
    const load = told ?? this.left, turn = Math.min(g.cycle, 1.1), by = manual(g), work = by ? (this.since - BEAT) / (turn - BEAT) : this.since / boltTime(g);
    if (this.toss < THROW) { this.act = "throw"; this.at = Math.max(0, this.toss / THROW); } else if (this.sip < DRINK.sip) { this.act = "sip"; this.at = this.sip / DRINK.sip; } else if (this.cut < this.cutFor) { this.act = this.blow; this.at = this.cut / this.cutFor; } else if (this.pin > 0) { this.act = "cook"; this.at = 0; } else if (load > 0) { this.act = "reload"; this.at = Math.min(1, Math.max(0, paced(g, 1 - load / g.reload))); if (told === undefined) this.fill(g); } else if (((by && !this.dry) || clacks(g)) && work >= 0 && work < 1) { this.act = "bolt"; this.at = work; } else { this.act = "idle"; this.at = 0; }
  }
}

/** Where the left hand goes on a ledge it's getting over. */
export const grip = (edge: Vector3, yaw: number) => new Vector3(-0.24, 0.04, 0.05).applyAxisAngle(UP, yaw).add(edge);
const UP = new Vector3(0, 1, 0);
