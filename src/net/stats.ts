import type { Phase } from "../game/game";
import type { Score } from "../game/score";
import { levelOf, online, type Settings } from "../game/config";

type Umami = { track(name: string, data: Record<string, string | number>): void };
/** Does nothing on a dev server, or when a blocker keeps the counter out. */
const tell = (name: string, data: Record<string, string | number>, leaving: boolean) => {
  try {
    const u = (globalThis as { umami?: Umami }).umami, tag = document.querySelector<HTMLScriptElement>("script[data-website-id]"); if (!u || !tag || tag.dataset.domains !== location.hostname) return;
    if (!leaving) { u.track(name, data); return; }
    // Umami's own request asks the server's permission first, and a closing page doesn't live to hear the answer. A plain text beacon needs none.
    const payload = { website: tag.dataset.websiteId, hostname: location.hostname, screen: `${screen.width}x${screen.height}`, language: navigator.language, title: document.title, url: location.origin + location.pathname, referrer: "", name, data };
    navigator.sendBeacon(new URL("/api/send", tag.src), JSON.stringify({ type: "event", payload }));
  } catch { /* never worth a broken game */ }
};

/** Counts matches as the phase changes. Never sends a name or an invite code. */
export class Stats {
  private from: number | null = null; private what: Record<string, string> = {};
  constructor(private s: Settings, private score: () => Score, private send = tell, private now = () => performance.now()) {}
  phase(p: Phase) {
    if (p === "playing" && this.from === null) { const s = this.s, live = online(s.mode); this.from = this.now(); this.what = { map: s.map, mode: live ? `${s.mode === "duel" ? "1v1" : "live"} ${s.room}` : s.mode, bots: live && s.room === "open" ? "normal" : levelOf(s), gun: s.loadouts[s.pick]!.rifle, character: s.tool }; this.send("Match started", this.what, false); }
    else if (p === "menu" || p === "over") this.end();
  }
  /** @param leaving the page is going away, so there's no time for a reply */
  end(leaving = false) { if (this.from === null) return; const c = this.score(); this.send("Match ended", { ...this.what, seconds: Math.round((this.now() - this.from) / 1000), kills: c.kills, assists: c.assists, deaths: c.deaths, streak: c.best }, leaving); this.from = null; }
}
