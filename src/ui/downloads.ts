import type { Depot } from "../engine/depot";
import { at as file } from "../engine/files";
import { connected } from "../engine/offline";
import { CATALOGUE, YARD } from "../world/catalogue";
import { button, h } from "./dom";

const mb = (n: number) => (n < 1e5 ? "under 0.1 MB" : `${n < 1e7 ? (n / 1e6).toFixed(1) : Math.round(n / 1e6)} MB`), MAPS = CATALOGUE.map((m) => m.id), /** with where the tutorial happens */ ALL = [...MAPS, YARD.id];
/** The maps on this computer: how much room they take, and getting more or letting them go. It's made once, and only changes what it says. */
export class Downloads {
  readonly root = h("section", "sheet downloads", "<h2>Downloads</h2><p>Downloaded maps work with no connection. Any map you play is downloaded too.</p>");
  private sum = h("p", "sum"); private bar = h("div", "getting", "<span></span><i><u></u></i>"); private note = h("p", "trouble"); private all: HTMLButtonElement; private none: HTMLButtonElement; private sure = false;
  private tiles = new Map<string, { root: HTMLElement; says: HTMLElement; act: HTMLButtonElement }>();
  constructor(private d: Depot, private click: () => void) {
    this.all = button("solid", "", () => { this.click(); void navigator.storage?.persist?.().catch(() => {}); void d.get(ALL); }); this.none = button("link", "", () => { this.click(); if (!this.sure) { this.sure = true; this.paint(); return; } this.sure = false; this.let(ALL); });
    this.none.onblur = () => { this.sure = false; this.paint(); }; this.bar.append(button("link", "Stop", () => { this.click(); d.stop(); }));
    const top = h("div", "top"), acts = h("div", "acts"), wall = h("div", "atlas"); acts.append(this.all, this.none); top.append(this.sum, acts);
    for (const m of CATALOGUE) {
      const root = h("div", "atlas-map", `<img src="${file(`/ui/map-${m.id}.webp`)}" alt="" loading="lazy" decoding="async" draggable="false"/><b>${m.name}</b>`), says = h("span"), act = button("link", "", () => { this.click(); if (d.has(m.id)) this.let([m.id]); else void d.get([m.id]); });
      root.append(says, act); wall.append(root); this.tiles.set(m.id, { root, says, act });
    }
    this.root.append(top, this.bar, this.note, wall); d.onChange = () => this.paint();
  }
  /** Call as the page opens. */
  open() { this.sure = false; this.d.why = ""; this.paint(); void this.d.look(); }
  /** The browser still lists what this page fetched, and the next map to load would put it all back. */
  private let(ids: readonly string[]) { performance.clearResourceTimings(); void this.d.drop(ids); }
  private paint() {
    const { d } = this, here = MAPS.filter((id) => d.has(id)).length, left = d.left(ALL), on = connected(), n = d.queue.length;
    this.sum.innerHTML = `<b>${here} of ${MAPS.length} maps</b><span>${mb(d.size)}</span>`;
    this.all.textContent = `Download all, ${mb(left)}`; this.all.hidden = !left || n > 1; this.all.disabled = !on; this.none.textContent = this.sure ? "Press again to remove them all" : "Remove all"; this.none.hidden = !here || !!n;
    this.bar.hidden = !n; if (n) { this.bar.querySelector("span")!.textContent = `${mb(d.got)} of ${mb(d.due)}`; this.bar.querySelector("u")!.style.width = `${d.due ? Math.min(100, (d.got / d.due) * 100) : 0}%`; }
    this.note.className = d.why ? "trouble" : "off"; this.note.textContent = d.why || (on || !left ? "" : "You're offline. You can download more when you're back online."); this.note.hidden = !this.note.textContent;
    for (const [id, t] of this.tiles) {
      const has = d.has(id), at = has ? -1 : d.queue.indexOf(id); t.root.classList.toggle("away", !has); t.says.textContent = has ? "Downloaded" : at === 0 ? "Downloading" : at > 0 ? "Waiting" : mb(d.left([id]));
      t.act.textContent = has ? "Remove" : "Download"; t.act.hidden = at >= 0; t.act.disabled = !has && !on; t.act.ariaLabel = `${t.act.textContent} ${t.root.querySelector("b")!.textContent}`;
    }
  }
}
