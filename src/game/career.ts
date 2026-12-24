import type { Score } from "./score";

const KEY = "sniper-pro-max-career";
/** What adds up from match to match, and what only the best of counts. */
const SUM = ["seconds", "kills", "heads", "deaths", "shots", "hits", "points", "triples", "walls"] as const, BEST = ["longest", "best", "bestMulti"] as const;
type Guns = Record<string, { kills: number; heads: number }>;
export type Totals = Record<(typeof SUM)[number] | (typeof BEST)[number], number> & { guns: Guns; /** matches played to the end */ finished: number; won: number };
const empty = (): Totals => ({ seconds: 0, kills: 0, heads: 0, deaths: 0, shots: 0, hits: 0, points: 0, triples: 0, walls: 0, longest: 0, best: 0, bestMulti: 0, guns: {}, finished: 0, won: 0 });
const add = (to: Guns, from: Guns, less: Guns = {}) => { for (const [name, g] of Object.entries(from)) { const t = (to[name] ??= { kills: 0, heads: 0 }), was = less[name]; t.kills += g.kills - (was?.kills ?? 0); t.heads += g.heads - (was?.heads ?? 0); } };

/** Everything you've done in this browser. */
export class Career {
  /** how much of each match is already in the totals */ private counted = new WeakMap<Score, Totals>();
  constructor(private store: Pick<Storage, "getItem" | "setItem"> = localStorage) {}
  /** Read fresh every time, because another tab may have added to it. */
  get totals(): Totals { try { return { ...empty(), ...JSON.parse(this.store.getItem(KEY) ?? "{}") as Partial<Totals> }; } catch { return empty(); } }
  /** Adds whatever is new in this match. Safe to call as often as you like. */
  bank(s: Score, won?: boolean) {
    const t = this.totals, was = this.counted.get(s) ?? empty(), now = { ...empty(), guns: {} as Guns };
    for (const k of SUM) { now[k] = s[k]; t[k] += s[k] - was[k]; } for (const k of BEST) t[k] = Math.max(t[k], s[k]); add(t.guns, s.guns, was.guns); add(now.guns, s.guns);
    if (won !== undefined) { t.finished++; if (won) t.won++; }
    this.counted.set(s, now); try { this.store.setItem(KEY, JSON.stringify(t)); } catch { /* storage is full or blocked, and the game matters more */ }
  }
}
