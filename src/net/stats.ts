import type { Phase } from "../game/game";
import type { Score } from "../game/score";
import type { Settings } from "../game/config";

type Umami = { track(name: string, data: Record<string, string | number>): void };
/** Does nothing on a dev server, or when a blocker keeps the counter out. */
const tell = (name: string, data: Record<string, string | number>) => { try { (globalThis as { umami?: Umami }).umami?.track(name, data); } catch { /* never worth a broken game */ } };

/** Counts matches as the phase changes. Never sends a name or an invite code. */
export class Stats {
  private from: number | null = null; private what: Record<string, string> = {};
  constructor(private s: Settings, private score: () => Score, private send = tell, private now = () => performance.now()) {}
  phase(p: Phase) {
    if (p === "playing" && this.from === null) { const s = this.s, live = s.mode === "live"; this.from = this.now(); this.what = { map: s.map, mode: live ? `live ${s.room}` : s.mode, bots: live && s.room === "open" ? "normal" : s.difficulty, gun: s.loadouts[s.pick]!.rifle, character: s.tool }; this.send("Match started", this.what); }
    else if (p === "menu" || p === "over") this.end();
  }
  end() { if (this.from === null) return; const c = this.score(); this.send("Match ended", { ...this.what, seconds: Math.round((this.now() - this.from) / 1000), kills: c.kills, deaths: c.deaths, streak: c.best }); this.from = null; }
}
