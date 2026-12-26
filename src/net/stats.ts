import type { Phase } from "../game/game";
import type { Score } from "../game/score";
import { levelOf, online, partsOf, type Settings } from "../game/config";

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

/** Counts matches as the phase changes, with enough about each one to add up totals across everyone later. Never sends a name or an invite code. */
export class Stats {
  private from: number | null = null; private what: Record<string, string | number> = {};
  constructor(private s: Settings, private score: () => Score, /** the player's level right now */ private level: () => number, private send = tell, private now = () => performance.now()) {}
  phase(p: Phase, /** how a finished match went; missing when it was left */ won?: boolean) {
    if (p === "playing" && this.from === null) {
      const s = this.s, live = online(s.mode), l = s.loadouts[s.pick]!; this.from = this.now();
      this.what = { map: s.map, mode: live ? (s.mode === "ranked" ? "ranked" : `live ${s.mode === "private" ? "friends" : "open"}`) : s.mode, bots: live && s.mode !== "private" ? "normal" : levelOf(s), gun: l.rifle, character: s.tool, legs: s.legs, second: s.second, knife: l.knife, nade: l.nade, parts: partsOf(l.parts).map((x) => x.id).join(" ") || "none" };
      this.send("Match started", { ...this.what, level: this.level() }, false);
    } else if (p === "menu" || p === "over") this.end(false, won);
  }
  /** @param leaving the page is going away, so there's no time for a reply */
  end(leaving = false, won?: boolean) {
    if (this.from === null) return; const c = this.score();
    this.send("Match ended", { ...this.what, seconds: Math.round((this.now() - this.from) / 1000), result: won === undefined ? "left" : won ? "won" : "lost", level: this.level(), kills: c.kills, assists: c.assists, deaths: c.deaths, streak: c.best, heads: c.heads, shots: c.shots, hits: c.hits, points: c.points, xp: Math.round(c.xp), longest: Math.round(c.longest), multi: c.bestMulti, triples: c.triples, walls: c.walls }, leaving);
    // one per weapon, so kills and accuracy add up by gun however many a match used
    for (const [gun, g] of Object.entries(c.guns)) if (g.shots || g.kills) this.send("Weapon used", { gun, mode: this.what.mode!, bots: this.what.bots!, kills: g.kills, heads: g.heads, shots: g.shots, hits: g.hits }, leaving);
    this.from = null;
  }
}
