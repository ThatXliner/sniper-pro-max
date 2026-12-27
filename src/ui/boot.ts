// The boot screen's bar: it weighs the files three.js (and the bake fetches) have loaded by their size while the game starts.
import { DefaultLoadingManager } from "three";
import { inBytes, stream, weight } from "../engine/files";
import { keep } from "../engine/offline";
import type { Action } from "../engine/keys";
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
/** Something to read while it loads; {action} becomes that key as you have it bound. */
export const TIPS = [
  "Tap {slide} while sprinting to slide, then {jump} to carry the speed",
  "Hold {jump} to keep hopping, and turn into {left} or {right} mid-air to build speed",
  "Sprint, jump, then {slide} in the air for a boost. Land, press {sprint} again to get up without losing it",
  "{dive} dives. Press it near the top of a jump to go higher",
  "With Flow legs, jump at a wall to run along it, and press {jump} against it in the air to hop off",
  "Hold {nade} or {smoke} to cook it before you throw",
  "{knife} pulls your knife so you run faster. {melee} is a quick cut",
  "Swap guns once the magazine is in to cancel the rest of a reload",
  "{sight} swaps between your main and backup sight, even while aiming",
  "{loadout} picks another gun for your next spawn",
];
const TIP_MS = 6500;

class Boot {
  private root = document.querySelector<HTMLElement>("#boot")!; private label = this.root.querySelector("span")!; private fill = this.root.querySelector<HTMLElement>("#bar u")!; private files = this.root.querySelector<HTMLElement>("#files")!;
  private seen = 0; private total = 0; private key = ""; private built = 0;
  private tip = this.root.querySelector<HTMLElement>("#tip")!; private tips = 0; private turn = 0;
  /** How a key reads to the player; set once their keys are known. */
  keyed: (a: Action) => string = (a) => a;
  private kind = this.root.querySelector("em")!; private title = this.root.querySelector("b")!; private blurb = this.root.querySelector("p")!;
  private fraction(p: number) { this.seen = Math.max(this.seen, p); this.fill.style.transform = `scaleX(${this.seen})`; }

  stage(text: string, floor = 0) { this.label.textContent = text; this.fraction(floor); }
  /** The last stage is CPU work with nothing to count, and it blocks the page, so the bar's transition (run off the main thread) fills the rest over as long as it took last time. */
  build(text: string) { this.label.textContent = text; this.built = performance.now(); let ms = BUILD_MS; try { ms = Number(localStorage.getItem(`${this.key}-build`)) || BUILD_MS; } catch { /* private window */ } this.fill.style.transition = `transform ${ms}ms linear`; this.fraction(1); }
  /** One tip, then the next every few seconds, fading between them; starts on a random one so a quick load doesn't always show the first. */
  private rotate() {
    clearInterval(this.turn); this.tips = Math.floor(Math.random() * TIPS.length);
    const show = () => { this.tip.innerHTML = TIPS[this.tips++ % TIPS.length]!.replace(/\{(\w+)\}/g, (_, a: Action) => `<kbd>${this.keyed(a)}</kbd>`); this.tip.classList.remove("fade"); };
    show(); this.turn = window.setInterval(() => { this.tip.classList.add("fade"); setTimeout(show, 400); }, TIP_MS);
  }
  /** Last time this map loaded it took this many bytes; until three.js has found them all again, that is the better total to count against. With a mode it is a match about to start, so the map's card shows; without one it is the game starting up, which only names the game. */
  expect(map: string, mode?: string) {
    this.rotate();
    const card = cardOf(map); if (card && mode !== undefined) { this.title.textContent = card.name; this.blurb.textContent = card.blurb; this.kind.textContent = [mode && mode[0]!.toUpperCase() + mode.slice(1), card.size].filter(Boolean).join(" · "); }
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
  /** A map has loaded, so everything it took is worth keeping for playing offline. */
  done() { keep(); this.fraction(1); clearInterval(this.turn); try { if (this.key && this.total) localStorage.setItem(this.key, String(this.total)); if (this.key && this.built) localStorage.setItem(`${this.key}-build`, String(Math.round(performance.now() - this.built))); } catch { /* private window */ } this.root.classList.add("out"); }
}

export const boot = typeof document === "undefined" ? (null as unknown as Boot) : new Boot();
