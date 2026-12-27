import type { Score } from "./score";
import { none, plus, readTotals, since, type Totals } from "./totals";

const KEY = "sniper-pro-max-career";
const of = (s: Score): Totals => ({ ...none(), seconds: s.seconds, kills: s.kills, assists: s.assists, heads: s.heads, deaths: s.deaths, shots: s.shots, hits: s.hits, points: s.points, xp: s.xp, triples: s.triples, walls: s.walls, longest: s.longest, best: s.best, bestMulti: s.bestMulti, guns: structuredClone(s.guns) });

/** Everything you've done in this browser. */
export class Career {
  /** how much of each match is already in the totals */ private counted = new WeakMap<Score, Totals>(); /** something was added */ onBank: () => void = () => {};
  constructor(private store: Pick<Storage, "getItem" | "setItem"> = localStorage) {}
  /** Read fresh every time, because another tab may have added to it. */
  get totals(): Totals { try { return readTotals(JSON.parse(this.store.getItem(KEY) ?? "{}")); } catch { return none(); } }
  /** XP this match has earned that isn't in the totals yet. */
  pending(s: Score) { return this.unbanked(s).xp; }
  /** What this match has added that isn't in the totals yet. */
  unbanked(s: Score) { return s.practice ? none() : since(of(s), this.counted.get(s) ?? none()); }
  /** Adds whatever is new in this match, unless it was only practice. Safe to call as often as you like. */
  bank(s: Score, won?: boolean) {
    if (s.practice) return;
    const now = of(s), gain = since(now, this.counted.get(s) ?? none()); if (won !== undefined) { gain.finished = 1; gain.won = +won; }
    this.counted.set(s, now); try { this.store.setItem(KEY, JSON.stringify(plus(this.totals, gain))); } catch { /* storage is full or blocked, and the game matters more */ } this.onBank();
  }
}
