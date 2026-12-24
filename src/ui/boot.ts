// The boot screen's bar: it counts the files three.js (and the bake fetches) have loaded while the game starts.
/** Progress only moves forward: the total grows as three.js finds more files, and the bar must not step back. */
export const advance = (seen: number, loaded: number, total: number) => Math.max(seen, total > 0 ? Math.min(loaded / total, 1) : 0);
/** Share of the bar the stages before the map own; the files fill the rest. */
const FILES_FROM = 0.08;

class Boot {
  private root = document.querySelector<HTMLElement>("#boot")!; private label = this.root.querySelector("span")!; private fill = this.root.querySelector<HTMLElement>("#bar u")!; private files = this.root.querySelector<HTMLElement>("#files")!;
  private seen = 0; private total = 0; private key = "";
  private fraction(p: number) { this.seen = Math.max(this.seen, p); this.fill.style.transform = `scaleX(${this.seen})`; }

  stage(text: string, floor = 0) { this.label.textContent = text; this.fraction(floor); }
  /** Last time this map loaded it took this many files; until three.js has found them all again, that is the better total to count against. */
  expect(map: string) { this.key = `sniper-pro-max-boot-${map}`; try { this.total = Number(localStorage.getItem(this.key)) || 0; } catch { /* private window */ } }
  progress(loaded: number, total: number) { this.total = Math.max(this.total, total); const done = advance((this.seen - FILES_FROM) / (1 - FILES_FROM), loaded, this.total); this.fraction(FILES_FROM + (1 - FILES_FROM) * done); this.files.textContent = `${loaded} of ${this.total} files`; }
  fail(text: string) { this.label.textContent = text; this.root.classList.add("err"); }
  done() { this.fraction(1); try { if (this.key && this.total) localStorage.setItem(this.key, String(this.total)); } catch { /* private window */ } this.root.classList.add("out"); }
}

export const boot = typeof document === "undefined" ? (null as unknown as Boot) : new Boot();
