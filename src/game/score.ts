import { noTags, type ShotTags } from "./actor";
import type { Zone } from "./rig";
import { noGun, type Guns } from "./totals";

export interface Award { text: string; points: number; big?: boolean }
export interface KillInfo { zone: Zone; distance: number; tags: ShotTags; revenge: boolean; saved: boolean; /** what did it, by name */ weapon: string }

const MULTI = ["", "", "Double kill", "Triple kill", "Multi kill", "Mega kill", "Ultra kill", "Ultra kill", "Monster kill", "Monster kill", "Go outside"];
const RUNS: Record<number, string> = { 5: "On a roll", 10: "Unbothered", 15: "Untouchable", 20: "Local legend", 30: "They're filing a report" };
/** What it's called when one of these gets a body shot. */
export const DONE: Record<string, string> = { "Potato cannon": "Mashed", "Paintball gun": "Painted" };
export const MULTI_WINDOW = 4.5;
/** What an assist pays, a fraction of what a plain kill does. */
const ASSIST_POINTS = 40;
/** What this many quick kills are called. */
export const chainName = (n: number) => MULTI[Math.min(n, MULTI.length - 1)]!;

/** The player's running tally: turns kills into named awards. */
export class Score {
  points = 0; /** the points that count toward your level */ xp = 0; kills = 0; /** kills somebody else finished, that you did the damage for */ assists = 0; deaths = 0; heads = 0; shots = 0; hits = 0; best = 0; run = 0; longest = 0; bestMulti = 0; seconds = 0; /** times a chain got to three */ triples = 0; walls = 0; readonly guns: Guns = {};
  constructor(/** played in a sandbox, so none of it is ever kept */ readonly practice = false) {}
  private chain = 0; private lastKill = -99; private held = 0;
  /** `weapon` is the gun's name, as its kills are kept under. */
  shot(weapon: string) { this.shots++; this.gun(weapon).shots++; }
  /** One per shot, however many people it went through. Knives, grenades and ramrods aren't shots. */
  hit(t: ShotTags, weapon: string) { if (!t.by && !t.bodies) { this.hits++; this.gun(weapon).hits++; } }
  private gun(name: string) { return (this.guns[name] ??= noGun()); }
  died() { this.deaths++; this.run = 0; this.chain = 0; }
  /** Time that doesn't count against the chain. With a limit, that's all you get until your next kill. */
  hold(dt: number, most = Infinity) { const n = Math.min(dt, most - this.held); if (n <= 0) return; this.lastKill += n; if (most < Infinity) this.held += n; }
  /** How much of the time to add to the chain is left, from 1 to 0. */
  left(now: number) { return this.chain ? Math.max(0, 1 - (now - this.lastKill) / MULTI_WINDOW) : 0; }
  kill(k: KillInfo, now: number, /** how many times its points this kill adds to your level */ rate = 1): { awards: Award[]; chain: number; multi: { level: number; name: string } | null; run: string | null } {
    this.chain = now - this.lastKill < MULTI_WINDOW ? this.chain + 1 : 1; this.lastKill = now; this.held = 0;
    this.kills++; this.run++; this.best = Math.max(this.best, this.run); this.longest = Math.max(this.longest, k.distance); this.bestMulti = Math.max(this.bestMulti, this.chain);
    const g = this.gun(k.weapon); g.kills++; g.metres += k.distance; g.measured++; g.longest = Math.max(g.longest, k.distance); if (k.zone === "head") g.heads++; if (this.chain === 3) this.triples++; if (k.tags.walls > 0) this.walls++;
    const a: Award[] = [], t = k.tags, add = (text: string, points: number, big = false) => a.push({ text, points, big });
    if (k.zone === "head") { this.heads++; if (t.eye) add("Shot your eye out", 250, true); else add("Headshot", 150, true); } else if (t.by === "backstab") add("Backstab", 175, true); else if (t.by === "knife") add("Knifed", 150, true); else if (t.by === "blunt") add("Clubbed", 150, true); else if (t.by === "bayonet") add("Bayoneted", 150, true); else if (t.by === "blast" || t.by === "cooked") add("Blown up", 100); else if (t.by === "firework") add("Went out with a bang", 150, true); else add(DONE[k.weapon] ?? "Kill", 100);
    if (t.by === "ramrod") add("Fired the ramrod", 200, true);
    if (t.by === "cooked") add("Well cooked", 50);
    if (t.bodies > 0) add(t.bodies > 1 ? `Collateral ×${t.bodies + 1}` : "Collateral", 150);
    if (t.by) { /* no scope to speak of */ } else if (!t.scoped) add("No scope", 100); else if (t.sinceScoped < 0.28) add("Quickscope", 50);
    if (t.walls > 0) add("Through the wall", 75);
    if (t.bounces) add("Ricochet", 100);
    if (t.smoke) add("Through smoke", 75);
    if (t.airborne) add("Mid-air", 75); else if (t.sliding) add("Sliding", 50);
    if (k.distance > 45) add(`${Math.round(k.distance)} m`, Math.round(k.distance));
    if (k.saved) add("Saved a teammate", 50);
    if (k.revenge) add("Payback", 50);
    const name = chainName(this.chain), chain = name ? this.chain * 50 : 0, got = a.reduce((s, x) => s + x.points, 0) + chain; this.points += got; this.xp += Math.round(got * rate);
    return { awards: a, chain, multi: name ? { level: this.chain, name } : null, run: RUNS[this.run] ?? null };
  }
  /** You hurt someone and somebody else finished them. Worth a little, and nothing to the run or the chain. */
  assist(rate = 1): Award { this.assists++; this.points += ASSIST_POINTS; this.xp += Math.round(ASSIST_POINTS * rate); return { text: "Assist", points: ASSIST_POINTS }; }
  /** You did most of the damage and somebody else finished them, so it's a kill for you as well, under its own name. */
  helpedKill(weapon: string, distance: number, now: number, rate = 1) {
    const r = this.kill({ zone: "torso", distance, tags: noTags(), revenge: false, saved: false, weapon }, now, rate); r.awards[0] = { ...r.awards[0]!, text: "Assist count as kill" }; return r;
  }
  /** Kills in the chain you're on. */
  get chained() { return this.chain; }
  get accuracy() { return this.shots ? Math.min(1, this.hits / this.shots) : 0; }
}
