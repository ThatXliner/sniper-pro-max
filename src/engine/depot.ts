// The maps kept on this computer: which there are, fetching more, and letting go of them. The service worker (`src/sw.ts`) hands them out when there's no network.
import { at, weight } from "./files";
import { connected } from "./offline";

/** Which files each map is made of, as `tools/map-files.ts` lists them. */
export interface Book { files: readonly string[]; maps: Readonly<Record<string, readonly number[]>> }
/** What this needs from the browser, so a test can stand in for it. */
export interface Ground {
  cache: () => Promise<Pick<Cache, "keys" | "match" | "put" | "delete">>; fetch: (url: string) => Promise<Response>; store: Pick<Storage, "getItem" | "setItem">;
  /** in a match, where a download would cost you your ping */ busy: () => boolean; /** the browser has no room left */ full: () => Promise<boolean>;
}
/** The maps you've got, by id, so an update that changes one fetches it again. */
const MINE = "sniper-pro-max-maps", AT_ONCE = 4;

export class Depot {
  /** something about it changed */ onChange: () => void = () => {};
  /** maps still to come, the one on its way first */ queue: string[] = []; /** bytes of this lot that are here, and of all of it */ got = 0; due = 0;
  /** why the last download ended early */ why = ""; private have = new Set<string>(); private mine: Set<string>; private stopped = false; private going: Promise<void> | null = null;
  constructor(private book: Book, private g: Ground) { let ids: unknown; try { ids = JSON.parse(g.store.getItem(MINE) ?? "[]"); } catch { /* none, then */ } this.mine = new Set(Array.isArray(ids) ? ids.filter((id): id is string => typeof id === "string" && id in book.maps) : []); }

  private filesOf(id: string) { return this.book.maps[id]!.map((i) => this.book.files[i]!); }
  private missing(ids: readonly string[]) { return [...new Set(ids.flatMap((id) => this.filesOf(id)))].filter((f) => !this.have.has(f)); }
  private save() { try { this.g.store.setItem(MINE, JSON.stringify([...this.mine])); } catch { /* a private window */ } }
  private get ids() { return Object.keys(this.book.maps); }
  /** Whether a map is here. Its light goes in last, so with that the rest is too. */
  has(id: string) { return this.have.has(`/bake/${id}.bin`); }
  /** Bytes still to fetch for these maps, counting what they share once. */
  left(ids: readonly string[] = this.ids) { return this.missing(ids).reduce((n, f) => n + weight(f), 0); }
  /** Bytes the maps take up. */
  get size() { return this.book.files.reduce((n, f) => n + (this.have.has(f) ? weight(f) : 0), 0); }

  /** Sees what's here. A map you've played counts as yours from then on. */
  async look() {
    const c = await this.g.cache(), urls = new Set((await c.keys()).map((r) => { const u = new URL(r.url, "http://x"); return u.pathname + u.search; }));
    this.have = new Set(this.book.files.filter((f) => urls.has(at(f)))); for (const id of this.ids) if (this.has(id)) this.mine.add(id); this.save(); this.onChange();
  }
  /** Fetches these maps, after any already on their way. */
  get(ids: readonly string[]): Promise<void> {
    for (const id of ids) { this.mine.add(id); if (!this.queue.includes(id) && this.missing([id]).length) this.queue.push(id); }
    this.save(); this.why = ""; this.due = this.got + this.left(this.queue); this.onChange(); return (this.going ??= this.run().finally(() => { this.going = null; }));
  }
  /** Fetches whatever is missing from the maps you've got: what an update changed, and what a closed tab cut short. */
  async tend() { await this.look(); const ids = [...this.mine].filter((id) => this.missing([id]).length); if (ids.length) await this.get(ids); }
  /** Gives up on what hasn't arrived. */
  stop() { this.stopped = true; for (const id of this.queue) if (!this.has(id)) this.mine.delete(id); this.queue = []; this.save(); this.onChange(); }

  private async run() {
    this.stopped = false; const c = await this.g.cache();
    try {
      for (let id = this.queue[0]; id !== undefined; id = this.queue[0]) {
        const files = this.missing([id]), light = `/bake/${id}.bin`, rest = files.filter((f) => f !== light);
        await Promise.all(Array.from({ length: AT_ONCE }, async () => { for (let f = rest.shift(); f !== undefined && !this.stopped; f = rest.shift()) await this.bring(c, f); }));
        if (this.stopped) break; if (files.includes(light)) await this.bring(c, light); if (this.stopped) break; this.queue.shift(); this.onChange();
      }
    } catch {
      this.stopped = true; if (await this.g.full()) { this.stop(); this.why = "Your browser has no room for more maps."; } else { this.queue = []; this.why = "The connection dropped. The rest comes when you're back online."; }
    } finally { this.got = this.due = 0; this.onChange(); }
    // something was asked for as this lot was being stopped
    if (this.queue.length) { this.due = this.left(this.queue); await this.run(); }
  }
  private async bring(c: Awaited<ReturnType<Ground["cache"]>>, f: string) {
    while (this.g.busy() && !this.stopped) await new Promise((ok) => setTimeout(ok, 1000)); if (this.stopped) return;
    const url = at(f), r = await this.g.fetch(url); if (r.status !== 200) throw new Error(`${f}: ${r.status}`);
    // the service worker has usually put it away already
    if (await c.match(url)) await r.body?.cancel(); else await c.put(url, r); this.have.add(f); this.got += weight(f); this.onChange();
  }
  /** Lets go of these maps, and of what no map that's left is made of. */
  async drop(ids: readonly string[]) {
    for (const id of ids) this.mine.delete(id); this.queue = this.queue.filter((id) => !ids.includes(id)); this.save();
    const rest = this.ids.filter((id) => !ids.includes(id) && (this.has(id) || this.queue.includes(id))), wanted = new Set(rest.flatMap((id) => this.filesOf(id))), always = new Set(this.shared()), c = await this.g.cache();
    for (const f of new Set(ids.flatMap((id) => this.filesOf(id)))) if (!wanted.has(f) && !always.has(f) && this.have.delete(f)) await c.delete(at(f)); this.onChange();
  }
  /** What every map is drawn with, which stays: it's in use already, so it wouldn't be fetched again until the page is reloaded. */
  private shared() { const lists = this.ids.map((id) => new Set(this.filesOf(id))); return this.filesOf(this.ids[0]!).filter((f) => lists.every((l) => l.has(f))); }
}

declare const __MAPS__: Book | undefined;
let one: Depot | null = null;
/** The one there is, or null where nothing can be kept: while developing, or in a browser without the means. */
export function depot(): Depot | null {
  if (typeof __MAPS__ === "undefined" || typeof caches === "undefined" || !("serviceWorker" in navigator)) return null;
  return (one ??= new Depot(__MAPS__, { cache: () => caches.open("files"), fetch: (u) => fetch(u), store: localStorage, busy: () => !!document.pointerLockElement, full: async () => { const e = await navigator.storage?.estimate?.().catch(() => null); return !!e?.quota && (e.usage ?? 0) > e.quota * 0.95; } }));
}
/** Keeps your maps whole and up to date, once the game has had a while to itself and again whenever the network returns. */
export function tend() {
  const d = depot(); if (!d) return; const go = () => { if (connected() && !(navigator as { connection?: { saveData?: boolean } }).connection?.saveData) void d.tend().catch(() => {}); };
  void navigator.serviceWorker.ready.then(() => { setTimeout(go, 15000); addEventListener("online", () => setTimeout(go, 3000)); });
}
