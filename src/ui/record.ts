import { longestWith, type Gun, type Totals } from "../game/totals";
import type { Score } from "../game/score";
import { rank } from "./badge";
import { at as file } from "../engine/files";
import { GUNS } from "../game/config";
import { progress } from "../game/level";
import { button, h } from "./dom";

type Tally = Pick<Totals, "seconds" | "kills" | "assists" | "heads" | "deaths" | "shots" | "hits" | "points" | "xp" | "triples" | "walls" | "longest" | "best" | "bestMulti" | "guns">;
const n = (v: number) => v.toLocaleString("en"), share = (a: number, of: number) => (of ? `${Math.round(Math.min(1, a / of) * 100)}%` : "–");
/** How far the longest kill was, and with what when that's known. */
export const far = (t: Pick<Totals, "longest" | "guns">) => { const gun = longestWith(t); return t.longest ? `${Math.round(t.longest)} m${gun ? ` <small>with ${gun}</small>` : ""}` : ""; };
const span = (s: number) => (s < 60 ? `${Math.floor(s)} s` : s < 3600 ? `${Math.floor(s / 60)} min` : `${Math.floor(s / 3600)} h ${Math.floor((s % 3600) / 60)} min`);
const ROWS: [string, (t: Tally) => string][] = [
  ["Kills", (t) => n(t.kills)], ["Assists", (t) => n(t.assists)], ["Headshots", (t) => (t.heads ? `${n(t.heads)} (${share(t.heads, t.kills)})` : "0")], ["Shots that hit", (t) => share(t.hits, t.shots)],
  ["Deaths", (t) => n(t.deaths)], ["Kills per death", (t) => (t.deaths ? (t.kills / t.deaths).toFixed(1) : "–")],
  ["Best streak", (t) => n(t.best)], ["Biggest multi-kill", (t) => (t.bestMulti > 1 ? `×${t.bestMulti}` : "–")], ["Triple kills or better", (t) => n(t.triples)], ["Kills through walls", (t) => n(t.walls)], ["Longest kill", (t) => far(t) || "–"],
  ["Points", (t) => n(t.points)], ["XP", (t) => n(t.xp)], ["Time played", (t) => span(t.seconds)],
];

/** Shots with it that hit, once there are any to go on: saves from before it was kept have kills but no shots. */
const aim = (g?: Gun) => (g?.shots ? `${share(g.hits, g.shots)} accuracy` : "");
/** What you've done with one weapon, by its name. */
export const tally = (all: Totals, name: string) => line(all.guns[name]);
/** Kills, headshots and accuracy with one weapon. */
export function line(g?: Gun, none = "No kills yet") { return [g?.kills ? `${n(g.kills)} ${g.kills === 1 ? "kill" : "kills"}` : none, g?.heads ? `${share(g.heads, g.kills)} headshots` : "", aim(g)].filter(Boolean).join(", "); }
/** Your numbers: all time, with this match beside them when there is one. */
export function record(all: Totals, match: Score | null, /** what to say under it, and where that leads */ foot: HTMLElement) {
  const d = h("section", "sheet record", "<h2>Your stats</h2>"); if (!all.kills && !all.shots && !all.deaths) { d.append(h("p", "", "Nothing here yet. Play a match and your numbers show up.")); return d; }
  d.append(rank(all.xp), h("table", "", `<thead><tr><th></th>${match ? "<th>This match</th>" : ""}<th>All time</th></tr></thead><tbody>${ROWS.map(([label, of]) => `<tr><th>${label}</th>${match ? `<td>${of(match)}</td>` : ""}<td>${of(all)}</td></tr>`).join("")}${all.finished ? `<tr><th>Matches won</th>${match ? "<td></td>" : ""}<td>${n(all.won)} of ${n(all.finished)}</td></tr>` : ""}</tbody>`));
  const guns = Object.entries(all.guns).filter(([, g]) => g.kills).sort((a, b) => b[1].kills - a[1].kills), top = guns[0]?.[1].kills ?? 1;
  if (guns.length) d.append(h("h3", "", "Kills by weapon"), h("div", "guns", guns.map(([name, g]) => `<div style="--k:${g.kills / top};--h:${g.heads / top}"><span>${name}</span><b>${n(g.kills)}</b><small>${[match?.guns[name] ? `${n(match.guns[name].kills)} this match` : "", g.heads ? `${share(g.heads, g.kills)} headshots` : "", aim(g)].filter(Boolean).join(", ")}</small><i></i></div>`).join("")));
  d.append(foot); return d;
}
/** The few numbers worth a look at home, lined up under the ways to play, with the rest a press away. */
export function glimpse(all: Totals, /** your ranked tier, once you have one */ tier: string, open: () => void) {
  const d = h("section", "glimpse"), lv = progress(all.xp), top = h("header", "", `<b>Your stats</b>${tier ? `<span class="tier">${tier}</span>` : ""}<span class="next"><span>Level ${lv.level}</span><i><u style="width:${lv.frac * 100}%"></u></i></span>`); top.append(button("link", "All stats", open)); d.append(top);
  if (!all.kills && !all.shots && !all.deaths) { d.append(h("p", "", "Play a match and your numbers show up here.")); return d; }
  const best = Object.entries(all.guns).filter(([, g]) => g.kills).sort((a, b) => b[1].kills - a[1].kills)[0], gun = best && GUNS.find((g) => g.name === best[0]), tile = (v: string, label: string) => `<li><b>${v}</b><span>${label}</span></li>`;
  d.append(h("ul", "", tile(n(all.kills), all.kills === 1 ? "Kill" : "Kills") + tile(all.deaths ? (all.kills / all.deaths).toFixed(1) : "–", "Kills per death") + tile(share(all.heads, all.kills), "Headshots") + tile(share(all.hits, all.shots), "Shots that hit")
    + tile(all.finished ? share(all.won, all.finished) : "–", "Matches won") + tile(n(all.best), "Best streak") + tile(all.longest ? `${Math.round(all.longest)} m` : "–", "Longest kill")
    + (best ? `<li class="fav">${gun ? `<img src="${file(`/ui/${gun.id}.webp`)}" alt="" draggable="false"/>` : `<b>${n(best[1].kills)}</b>`}<span>${best[0]}, most kills</span></li>` : tile("–", "Most kills with")))); return d;
}
