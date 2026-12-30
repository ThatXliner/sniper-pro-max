// The page's side of playing with no network. The service worker (`src/sw.ts`) does the keeping; this starts it, tells it what was loaded before it was looking, and asks what's been kept.
import { at } from "./files";

const on = () => import.meta.env.PROD && typeof navigator !== "undefined" && "serviceWorker" in navigator;

/** Makes room to note every file the first visit loads, which is how the worker hears of them. A map loads hundreds. */
export const remember = () => { if (on()) performance.setResourceTimingBufferSize(5000); };
/** Starts the service worker, in a built game only. It downloads its own kit right away, so call this once the game has what it needs. */
export function install() {
  if (!on()) return;
  navigator.serviceWorker.register("/sw.js").catch((e) => console.warn("No offline play:", e));
}

/** Names every file the page has loaded to the worker, which keeps the ones it doesn't have. Before the worker first takes over a page, nothing it loads goes through it, so this is what makes the first visit count. */
export function keep() {
  if (!on()) return;
  void navigator.serviceWorker.ready.then((r) => r.active?.postMessage({ keep: performance.getEntriesByType("resource").map((e) => e.name) }));
}

let reached = true;
/** Notes whether the server could be reached. The browser alone calls Wi-Fi with no internet behind it online. */
export const heard = (ok: boolean) => { reached = ok; };
/** Whether there's a network to reach the server on. */
export const connected = () => typeof navigator === "undefined" || (navigator.onLine && reached);

/** The maps that can load with no network: the ones whose bake, the one big file every map has, is kept. */
export async function kept(ids: readonly string[]): Promise<Set<string>> {
  if (!("caches" in globalThis)) return new Set();
  const has = await Promise.all(ids.map((id) => caches.match(at(`/bake/${id}.bin`)).then(Boolean, () => false)));
  return new Set(ids.filter((_, i) => has[i]));
}
