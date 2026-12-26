// The boot screen's bar: it weighs the files three.js (and the bake fetches) have loaded by their size while the game starts.
import { DefaultLoadingManager } from "three";
import { at as file, inBytes, stream, weight } from "../engine/files";
import { cardOf } from "../world/catalogue";
/** What has started and finished loading, each item weighed by its size so a 3 MB sky is worth more than a small texture. */
export class Tally {
  loaded = 0; total = 0; private got = new Map<string, number>();
  constructor(private weigh: (url: string) => number = weight) {}
  start(url: string) { this.total += this.weigh(url); }
  /** Bytes of a file that have arrived; never more than it weighs, since a server may send it packed and we count it unpacked. */
  part(url: string, bytes: number) { const now = Math.min(bytes, this.weigh(url)), was = this.got.get(url) ?? 0; if (now > was) { this.got.set(url, now); this.loaded += now - was; } }
  /** The rest of it, whatever was streamed. */
  end(url: string) { this.loaded += this.weigh(url) - (this.got.get(url) ?? 0); this.got.delete(url); }
}
const label = (loaded: number, total: number) => inBytes ? `${(loaded / 1e6).toFixed(1)} of ${(total / 1e6).toFixed(1)} MB` : `${loaded} of ${total} files`;
/** Progress only moves forward: the total grows as more files are found, and the bar must not step back. */
export const advance = (seen: number, loaded: number, total: number) => Math.max(seen, total > 0 ? Math.min(loaded / total, 1) : 0);
/** Share of the bar the stages before the map own; the files fill up to FILES_TO, and building the map, which downloads nothing, the rest. */
const FILES_FROM = 0.08, FILES_TO = 0.9, SPAN = FILES_TO - FILES_FROM;
/** How long building the map took here before; a guess until it has happened once. */
const BUILD_MS = 1500;

class Boot {
  private root = document.querySelector<HTMLElement>("#boot")!; private label = this.root.querySelector("span")!; private fill = this.root.querySelector<HTMLElement>("#bar u")!; private files = this.root.querySelector<HTMLElement>("#files")!;
  private seen = 0; private total = 0; private key = ""; private built = 0;
  private poster = this.root.querySelector("img")!; private kind = this.root.querySelector("em")!; private title = this.root.querySelector("b")!; private blurb = this.root.querySelector("p")!;
  private fraction(p: number) { this.seen = Math.max(this.seen, p); this.fill.style.transform = `scaleX(${this.seen})`; }

  stage(text: string, floor = 0) { this.label.textContent = text; this.fraction(floor); }
  /** The last stage is CPU work with nothing to count, and it blocks the page, so the bar's transition (run off the main thread) fills the rest over as long as it took last time. */
  build(text: string) { this.label.textContent = text; this.built = performance.now(); let ms = BUILD_MS; try { ms = Number(localStorage.getItem(`${this.key}-build`)) || BUILD_MS; } catch { /* private window */ } this.fill.style.transition = `transform ${ms}ms linear`; this.fraction(1); }
  /** Last time this map loaded it took this many bytes; until three.js has found them all again, that is the better total to count against. */
  expect(map: string, mode = "") {
    const card = cardOf(map); if (card) { this.poster.src = file(`/ui/map-${card.id}.webp`); this.title.textContent = card.name; this.blurb.textContent = card.blurb; this.kind.textContent = [mode && mode[0]!.toUpperCase() + mode.slice(1), card.size].filter(Boolean).join(" · "); }
    this.key = `sniper-pro-max-boot-bytes-${map}`; try { this.total = Number(localStorage.getItem(this.key)) || 0; } catch { /* private window */ } }
  /** Counts every item the manager starts and ends; the start matters too, because that is when its size joins the total. Returns how to stop. */
  watch(m: { itemStart(u: string): void; itemEnd(u: string): void }) {
    const t = new Tally(), { itemStart, itemEnd } = m; stream.on = (u, n) => { t.part(u, n); this.progress(t.loaded, t.total); }; m.itemStart = (u) => { itemStart.call(m, u); t.start(u); this.progress(t.loaded, t.total); }; m.itemEnd = (u) => { itemEnd.call(m, u); t.end(u); this.progress(t.loaded, t.total); };
    return () => { stream.on = undefined; m.itemStart = itemStart; m.itemEnd = itemEnd; };
  }
  progress(loaded: number, total: number) { this.total = Math.max(this.total, total); if (this.built) return; const done = advance((this.seen - FILES_FROM) / SPAN, loaded, this.total); this.fraction(FILES_FROM + SPAN * done); this.files.textContent = label(loaded, this.total); }
  /** Covers the page for a map loaded later, from the menu, counting what it fetches the way the first load does. */
  async over<T>(map: string, mode: string, load: (after: () => void) => Promise<T>) {
    this.seen = this.total = this.built = 0; this.files.textContent = ""; this.fill.style.transition = "none"; this.fraction(0); void this.fill.offsetWidth; this.fill.style.transition = "";
    this.root.classList.remove("out", "err"); this.expect(map, mode); this.stage("Setting the light", 0.08); const stop = this.watch(DefaultLoadingManager);
    try { return await load(stop); } finally { stop(); this.done(); }
  }
  fail(text: string) { this.label.textContent = text; this.root.classList.add("err"); }
  done() { this.fraction(1); try { if (this.key && this.total) localStorage.setItem(this.key, String(this.total)); if (this.key && this.built) localStorage.setItem(`${this.key}-build`, String(Math.round(performance.now() - this.built))); } catch { /* private window */ } this.root.classList.add("out"); }
}

export const boot = typeof document === "undefined" ? (null as unknown as Boot) : new Boot();
