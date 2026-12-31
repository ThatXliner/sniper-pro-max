import { baseOf, HOME, sitesOf } from "./bases";
import { soundKit, type Pack } from "./pack";
import type { Kept } from "./works";

/** A run of your own, put down between two waves. */
export interface Saved {
  /** the map it stands on, and the last wave dealt with */ site: string; wave: number; clock: number; killed: number; works: Kept; /** what you were carrying */ kit?: Pack;
  /** what the end of a run shows of how you shot */ score: { kills: number; heads: number; shots: number; hits: number; longest: number }; /** when, in milliseconds */ at: number;
}
/** How many runs are kept side by side. */
export const SLOTS = 3;
const KEY = "sniper-pro-max-runs", number = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n) && n >= 0;
/** What was read, if it can still be played. */
function sound(x: unknown): Saved | null {
  const r = x as Saved | null, w = r?.works, s = r?.score; if (!r || !w || !s || !sitesOf(HOME).includes(r.site) || !baseOf(r.site)) return null;
  return [r.wave, r.clock, r.killed, r.at, w.money, s.kills, s.heads, s.shots, s.hits, s.longest].every(number) && Array.isArray(w.built) && w.built.every((b) => Array.isArray(b) && typeof b[0] === "string" && number(b[1]) && number(b[2])) ? { ...r, kit: soundKit(r.kit), works: { ...w, gear: Array.isArray(w.gear) ? w.gear.filter((g) => Array.isArray(g) && number(g[0]) && number(g[1]) && Array.isArray(g[2])) : [] } } : null;
}
/** The runs you've put down in this browser. */
export class Runs {
  constructor(private store: Pick<Storage, "getItem" | "setItem"> = localStorage) {}
  /** Read fresh every time, because another tab may have played one. */
  get all(): (Saved | null)[] { let got: unknown; try { got = JSON.parse(this.store.getItem(KEY) ?? "[]"); } catch { /* blocked, or not ours */ } return Array.from({ length: SLOTS }, (_, i) => sound(Array.isArray(got) ? got[i] : null)); }
  put(slot: number, run: Saved | null) { if (slot < 0 || slot >= SLOTS) return; const all = this.all; all[slot] = run; try { this.store.setItem(KEY, JSON.stringify(all)); } catch { /* storage is full or blocked, and the run goes on */ } }
  /** The one played last, or else the first with nothing in it. */
  get latest() { const all = this.all; let best = 0; all.forEach((r, i) => { if ((r?.at ?? 0) > (all[best]?.at ?? 0)) best = i; }); return best; }
  /** The first with nothing in it, or -1. */
  get empty() { return this.all.indexOf(null); }
}
