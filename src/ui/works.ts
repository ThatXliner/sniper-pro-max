import type { Closer } from "../game/facts";

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** What the works show on screen. */
export interface WorksShown {
  money: number; /** what the key does here, and what it costs */ offer: { act: string; gain: string; price: number | null; short: boolean; /** how far a held key has got */ held: number; tap: string | null } | null;
  /** seconds until another strike, or null with no radio up */ strike: { rest: number; key: string; /** what calls it down, with the controller up */ fire: string | null } | null; /** seconds your rounds stay hot */ hot: number; /** health a second you're getting back */ mending: number;
  /** you're on a gun: how hot it is, and whether it's had enough */ gun: { heat: number; over: boolean; /** how to get off it, for as long as that's worth saying */ key: string | null } | null; key: string;
}
/** Money, what's in reach to build, the strike and the gun you're sitting at. */
export class WorksHud {
  private el = document.createElement("div"); private was = ""; private last = -1; private purse = document.createElement("b"); private rest = document.createElement("div"); private offer = document.createElement("div"); private gun = document.createElement("div"); private card = document.createElement("aside"); private parts = new Map<HTMLElement, string>();
  constructor(private root: HTMLElement) { this.el.className = "works"; this.rest.className = "calls"; this.offer.className = "offer"; this.gun.className = "heat"; this.card.className = "closer"; this.el.append(this.purse, this.rest, this.offer, this.gun, this.card); root.append(this.el); }
  private put(e: HTMLElement, html: string) { if (this.parts.get(e) !== html) { this.parts.set(e, html); e.innerHTML = html; } }
  /** More about what you're looking at. The card keeps its words while it fades. */
  closer(c: Closer | null) {
    this.card.classList.toggle("on", !!c); if (!c) return; const { next } = c, fresh = next?.name === c.name;
    this.put(this.card, `<b>${esc(c.name)}</b>${c.state ? `<em>${c.state}</em>` : ""}<p>${esc(c.about)}</p>${c.facts.length ? `<dl>${c.facts.map((f) => `<dt>${f.name}</dt><dd>${f.now ?? ""}${f.now && f.next ? "<s>→</s>" : ""}${f.next ? `<ins>${f.next}</ins>` : ""}</dd>`).join("")}</dl>` : ""}${next ? `<footer><b>${fresh ? "Build it" : esc(next.name)}<i>$${next.price.toLocaleString("en-US")}</i></b>${fresh ? "" : `<p>${esc(next.gain)}</p>`}${next.first ? `<small>${esc(next.first)}</small>` : ""}</footer>` : ""}`);
  }
  show(s: WorksShown) {
    if (s.money !== this.last) { if (this.last >= 0) { this.purse.classList.remove("up", "down"); void this.purse.offsetWidth; this.purse.classList.add(s.money > this.last ? "up" : "down"); } this.last = s.money; this.put(this.purse, `$${s.money.toLocaleString("en-US")}`); }
    this.put(this.rest, `${s.strike ? `<p class="${s.strike.rest > 0 ? "" : "ready"}">${s.strike.fire ? `<kbd>${s.strike.fire}</kbd>Call it down` : `<kbd>${s.strike.key}</kbd>${s.strike.rest > 0 ? `Orbital strike in ${Math.ceil(s.strike.rest)}` : "Orbital strike ready"}`}</p>` : ""}${s.hot > 0 ? `<p class="hot">Hot loads ${Math.ceil(s.hot)}</p>` : ""}${s.mending ? `<p class="mending">${s.mending < 1 ? "Healing very slowly by the fire" : "Healing"}</p>` : ""}`);
    const o = s.offer; this.put(this.offer, o ? `${o.tap ? `<p class="tap">Tap <kbd>${s.key}</kbd> ${o.tap}</p>` : ""}${o.act ? `<p class="${o.short ? "short" : "hold"}">${o.short ? "" : `Hold <kbd>${s.key}</kbd> `}${esc(o.act)}${o.price === null ? "" : ` <b>$${o.price}</b>`}</p><small>${esc(o.gain)}</small>` : ""}` : ""); this.offer.style.setProperty("--k", o ? o.held.toFixed(2) : "0"); this.offer.classList.toggle("held", !!o && o.held > 0);
    const g = s.gun; this.put(this.gun, g ? `<i></i><p>${g.over ? "Cooling down" : g.key ? `<kbd>${g.key}</kbd> to climb off` : ""}</p>` : ""); if (g) this.gun.style.setProperty("--k", g.heat.toFixed(2)); const c = `${g ? "on" : ""} ${g?.over ? "over" : ""}`; if (c !== this.was) { this.was = c; this.gun.className = `heat ${c}`; this.root.classList.toggle("manned", !!g); }
  }
  drop() { this.el.remove(); this.root.classList.remove("manned"); }
}
