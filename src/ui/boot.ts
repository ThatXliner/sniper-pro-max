// The boot screen's bar: it weighs the files three.js (and the bake fetches) have loaded by their size while the game starts.
import { inBytes, weight } from "../engine/files";
/** Progress only moves forward: the total grows as more files are found, and the bar must not step back. */
/** What has started and finished loading, each item weighed by its size so a 3 MB sky is worth more than a small texture. */
export class Tally { loaded = 0; total = 0; constructor(private weigh: (url: string) => number = weight) {} start(url: string) { this.total += this.weigh(url); } end(url: string) { this.loaded += this.weigh(url); } }
const label = (loaded: number, total: number) => inBytes ? `${(loaded / 1e6).toFixed(1)} of ${(total / 1e6).toFixed(1)} MB` : `${loaded} of ${total} files`;
export const advance = (seen: number, loaded: number, total: number) => Math.max(seen, total > 0 ? Math.min(loaded / total, 1) : 0);
/** Share of the bar the stages before the map own; the files fill the rest. */
const FILES_FROM = 0.08;

class Boot {
  private root = document.querySelector<HTMLElement>("#boot")!; private label = this.root.querySelector("span")!; private fill = this.root.querySelector<HTMLElement>("#bar u")!; private files = this.root.querySelector<HTMLElement>("#files")!;
  private seen = 0; private total = 0; private key = "";
  private fraction(p: number) { this.seen = Math.max(this.seen, p); this.fill.style.transform = `scaleX(${this.seen})`; }

  stage(text: string, floor = 0) { this.label.textContent = text; this.fraction(floor); }
  /** Last time this map loaded it took this many bytes; until three.js has found them all again, that is the better total to count against. */
  expect(map: string) { this.key = `sniper-pro-max-boot-bytes-${map}`; try { this.total = Number(localStorage.getItem(this.key)) || 0; } catch { /* private window */ } }
  /** Counts every item the manager starts and ends; the start matters too, because that is when its size joins the total. Returns how to stop. */
  watch(m: { itemStart(u: string): void; itemEnd(u: string): void }) {
    const t = new Tally(), { itemStart, itemEnd } = m; m.itemStart = (u) => { itemStart.call(m, u); t.start(u); this.progress(t.loaded, t.total); }; m.itemEnd = (u) => { itemEnd.call(m, u); t.end(u); this.progress(t.loaded, t.total); };
    return () => { m.itemStart = itemStart; m.itemEnd = itemEnd; };
  }
  progress(loaded: number, total: number) { this.total = Math.max(this.total, total); const done = advance((this.seen - FILES_FROM) / (1 - FILES_FROM), loaded, this.total); this.fraction(FILES_FROM + (1 - FILES_FROM) * done); this.files.textContent = label(loaded, this.total); }
  fail(text: string) { this.label.textContent = text; this.root.classList.add("err"); }
  done() { this.fraction(1); try { if (this.key && this.total) localStorage.setItem(this.key, String(this.total)); } catch { /* private window */ } this.root.classList.add("out"); }
}

export const boot = typeof document === "undefined" ? (null as unknown as Boot) : new Boot();
