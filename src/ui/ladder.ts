import type { Difficulty } from "../game/config";
import type { Account } from "../net/account";
import { PLACED, START, TIERS, progress, tier } from "../net/glicko";
import { ANYONE, reach } from "../net/queue";
import type { Search } from "../net/search";
import { cardOf } from "../world/catalogue";
import { button, h } from "./dom";

/** Your tier's name, "Unranked" until you have one. */
export const tierName = (a: Account) => { const me = a.rating; return a.user && me && me.rd <= PLACED ? tier(me.r, me.rd) : "Unranked"; };
/** Your ranked tier as a gold hexagon with its name in it. A level is a purple square with a number, so the two never look alike. */
export const hex = (a: Account, cls = "") => `<span class="hex ${cls}" aria-hidden="true">${tierName(a)}</span>`;
/** Every tier, highest first, with yours marked. */
export function tiers(a: Account) {
  const me = a.rating, at = a.user && me && me.rd <= PLACED ? TIERS.findLastIndex(([, from]) => me.r >= from) : -1, list = h("ol", "tiers");
  for (let i = TIERS.length - 1; i >= 0; i--) { const [name, from] = TIERS[i]!; list.append(h("li", i === at ? "me" : "", `<b>${name}</b><span>${i === TIERS.length - 1 ? `${from}+` : from}</span>`)); }
  return list;
}
/** The bot level that plays about like a ranked player at rating `r`, or null while nobody has measured it. */
export const levelForRating = (_r: number): Difficulty | null => null;

/** Your place on the ranked ladder as a card. Signed out, it says what ranked needs. */
export function ladder(a: Account, signIn: () => void) {
  const d = h("div", "ladder", "<span>Your rank</span>"), me = a.rating;
  if (!a.user) { d.append(h("b", "", "Ranked needs an account"), h("small", "", "Your rating is kept on it, wherever you play."), button("link", "Sign in", signIn)); return d; }
  const placing = !me || me.rd > PLACED, up = me && !placing ? progress(me.r) : null;
  d.append(h("b", "", me && !placing ? `${tier(me.r, me.rd)} <small>${Math.round(me.r)}</small>` : "Not ranked yet"), bar(placing ? (START.rd - (me?.rd ?? START.rd)) / (START.rd - PLACED) : up?.frac ?? 1),
    h("small", "", `${placing ? "A few more matches to get a rank" : up ? `${Math.ceil(up.to.at - me!.r)} to ${up.to.name}` : "The top"}${me ? ` · ${me.wins} won, ${me.losses} lost` : ""}`));
  return d;
}
const bar = (frac: number) => { const i = h("i", "", "<u></u>"); i.querySelector<HTMLElement>("u")!.style.width = `${Math.round(Math.min(1, Math.max(0, frac)) * 100)}%`; return i; };

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
/** The card at the top of the screen while the queue looks, and then for a moment when it has found somebody. */
export class SearchCard {
  readonly root = h("div", "seek"); private on: Search | null = null; private timer: ReturnType<typeof setInterval> | undefined;
  constructor() { this.root.hidden = true; document.body.append(this.root); }
  show(s: Search | null) { clearInterval(this.timer); this.on = s; this.root.hidden = !s; if (!s) return; this.paint(); this.timer = setInterval(() => this.paint(), 250); }
  private paint() {
    const s = this.on!, r = this.root;
    if (s.found) { const f = s.found, map = cardOf(f.map)?.name ?? f.map; r.className = "seek found"; r.innerHTML = `<div class="t"><b>Found</b><span>${map}</span></div><p><strong></strong> <em>${tier(f.foe.r, f.foe.rd)}</em></p>`; r.querySelector("strong")!.textContent = f.foe.name; return; }
    if (s.why) { r.className = "seek"; r.innerHTML = `<div class="t"><b>No match</b></div><small></small>`; r.querySelector("small")!.textContent = s.why; return; }
    const w = s.waited, k = reach(w), any = k === Infinity, lo = Math.round(s.r - k), hi = Math.round(s.r + k), at = (n: number) => `${Math.max(0, Math.min(100, 50 + ((n - s.r) / (reach(ANYONE - 1) * 1.1)) * 50))}%`;
    // the bar always covers the widest range there is before anyone will do, so it visibly grows
    r.className = "seek"; r.innerHTML = `<div class="t"><b>Finding a match</b><span>${clock(w)}</span></div><div class="band"><i style="left:${any ? 0 : at(lo)};right:${any ? 0 : `calc(100% - ${at(hi)})`}"></i><u></u><em style="left:${any ? "6%" : at(lo)}">${any ? "Anyone" : lo}</em><em class="me" style="left:50%">${Math.round(s.r)}</em><em style="left:${any ? "94%" : at(hi)}">${any ? "Anyone" : hi}</em></div><small>Warm up on this bot meanwhile. It doesn't count.</small>`;
  }
}
