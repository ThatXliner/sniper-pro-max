import { at as file } from "../engine/files";
import { CATALOGUE, SIZES, cardOf, type Card, type Size } from "../world/catalogue";
import { button, h } from "./dom";

const poster = ({ id }: Card) => file(`/ui/map-${id}.webp`), title = (s: string) => s[0]!.toUpperCase() + s.slice(1);

/** The map you're about to play, beside a wall of posters of all of them. `tools/posters.ts` takes the pictures. It's made once and keeps its place, so pressing something else on the page never reloads a picture or scrolls you back. */
export class MapPicker {
  readonly root = h("fieldset", "maps", "<legend>Map</legend>") as HTMLFieldSetElement;
  /** kept until the page is closed */ private size: Size | "all" = "all"; private now = ""; private scroll = 0; private placed = false;
  private sizes = h("div", "opts"); private chosen = h("div", "chosen"); private wall = h("div", "wall"); private tiles = new Map<string, HTMLButtonElement>();
  /** Fetches a poster shortly before it scrolls into sight. The browser's own lazy loading would fetch the whole wall, because all of it is near the window. */
  private near = new IntersectionObserver((seen) => { for (const { target, isIntersecting } of seen) if (isIntersecting) { this.near.unobserve(target); const i = target.querySelector("img")!; i.src = i.dataset.src!; } }, { root: this.wall, rootMargin: "50% 0px" });
  private around = button("around", "Look around", () => this.look?.());
  /** `look` flies round the picked map. Without it there's no picture of the picked one, only the wall. */
  constructor(private pick: (id: string) => void, private look?: () => void) {
    const bar = h("div", "sift"); this.sizes.role = this.wall.role = "group"; this.sizes.ariaLabel = "Show maps of this size"; this.wall.ariaLabel = "Maps"; this.chosen.ariaLive = "polite"; bar.append(this.sizes, button("link", "Surprise me", () => this.surprise()));
    for (const size of ["all", ...SIZES] as const) { const n = size === "all" ? CATALOGUE.length : CATALOGUE.filter((m) => m.size === size).length; if (!n) continue; const b = button("", `${title(size)} <small>${n}</small>`, () => this.sift(size)); b.dataset.size = size; this.sizes.append(b); }
    for (const m of CATALOGUE) { const b = button("", `<img data-src="${poster(m)}" alt="" decoding="async" draggable="false"/><b>${m.name}</b>`, () => pick(m.id)); this.tiles.set(m.id, b); this.near.observe(b); }
    this.wall.onscroll = () => (this.scroll = this.wall.scrollTop); this.wall.onkeydown = (e) => this.key(e); this.root.append(bar, ...(look ? [this.chosen] : []), this.wall); this.root.classList.toggle("plain", !look); this.sift("all");
  }
  private get listed() { return CATALOGUE.filter((m) => this.size === "all" || m.size === this.size); }
  private sift(size: Size | "all") {
    this.size = size; for (const b of this.sizes.children as HTMLCollectionOf<HTMLElement>) { b.classList.toggle("on", b.dataset.size === size); b.ariaPressed = String(b.dataset.size === size); }
    this.wall.replaceChildren(...this.listed.map((m) => this.tiles.get(m.id)!)); this.rove(this.tiles.get(this.now)); this.reveal("instant");
  }
  private surprise() { const others = this.listed.filter((m) => m.id !== this.now && !this.tiles.get(m.id)!.classList.contains("away")); if (!others.length) return; this.pick(others[Math.floor(Math.random() * others.length)]!.id); this.reveal("smooth"); }
  /** Marks the map you've picked. */
  show(id: string) {
    if (id === this.now) return; const m = cardOf(id)!; this.now = id;
    for (const [k, b] of this.tiles) { b.classList.toggle("on", k === id); b.ariaPressed = String(k === id); }
    this.chosen.innerHTML = `<img src="${poster(m)}" alt="" draggable="false"/><div><small>${title(m.size)}</small><b>${m.name}</b><p>${m.blurb}</p></div>`; this.chosen.append(this.around); this.rove(this.tiles.get(id));
  }
  /** Greys out the maps that can't load with no network, or none when there is one. */
  away(ready: Set<string> | null) { for (const [k, b] of this.tiles) { const off = !!ready && !ready.has(k); b.classList.toggle("away", off); b.title = off ? "Not downloaded yet. Play it once online to keep it" : ""; } }
  /** Shows the maps to somebody who can't choose between them. They can still look around. */
  lock(on: boolean) { for (const b of this.root.querySelectorAll<HTMLButtonElement>(".sift button")) b.disabled = on; for (const b of this.tiles.values()) b.disabled = on; }
  /** Call once it's back on the page, since taking it off one loses its place. */
  settle() { if (this.placed) this.wall.scrollTo({ top: this.scroll, behavior: "instant" }); else { this.placed = true; this.reveal("instant"); } }
  /** Scrolls the picked map's poster into sight, if it's among the ones shown. */
  private reveal(behavior: ScrollBehavior) { const b = this.tiles.get(this.now), w = this.wall; w.scrollTo({ top: b?.isConnected ? b.offsetTop - (w.clientHeight - b.offsetHeight) / 2 : 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : behavior }); }
  /** Tab stops at one poster, and the arrow keys go between them. */
  private rove(to?: HTMLButtonElement) { const all = [...this.wall.children] as HTMLButtonElement[], stop = to && all.includes(to) ? to : all[0]; for (const b of all) b.tabIndex = b === stop ? 0 : -1; return stop; }
  private key(e: KeyboardEvent) {
    const all = [...this.wall.children] as HTMLButtonElement[], i = all.indexOf(document.activeElement as HTMLButtonElement), wide = all.filter((b) => b.offsetTop === all[0]!.offsetTop).length;
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, ArrowDown: i + wide, ArrowUp: i - wide, Home: 0, End: all.length - 1 }[e.code]; if (i < 0 || to === undefined) return; e.preventDefault(); if (all[to]) this.rove(all[to])!.focus();
  }
}
