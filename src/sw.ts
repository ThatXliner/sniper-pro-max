// The service worker: what lets the game start and play against bots with no network.
// The shell (the page, its scripts, the map posters, the icons, every sound but the music past the menu's first track) is fetched whole when a build installs. Everything else in public/ is kept as it is first fetched, so whatever a visit loaded can load again offline.
// Nothing outside those (the accounts API, live and ranked sockets, stats, other sites) is ever touched.

/** Filled in by the build (`vite.config.ts`): the shell's addresses, and a name that changes with them. */
const SHELL = JSON.parse("__SHELL__") as string[], VERSION = "__VERSION__";
/** Built files only smarter matching asks for: kept as they're first fetched, across builds, and dropped once a build no longer has them. */
const LAZY = new Set(JSON.parse("__LAZY__") as string[]);
/** A short hash of every file in public/, the same one `src/engine/files.ts` puts in each address. */
declare const __FILES__: Record<string, string>;
const HASHES = __FILES__;

/** Just the parts of the worker's world this uses, since its types can't share a program with the page's. */
interface Waits extends Event { waitUntil(p: Promise<unknown>): void }
interface Fetching extends Waits { request: Request; respondWith(r: Response | Promise<Response>): void }
interface Told extends Waits { data: unknown; source: { postMessage(m: unknown): void } | null }
interface Worker { skipWaiting(): Promise<void>; clients: { claim(): Promise<void> }; addEventListener(type: "install" | "activate", f: (e: Waits) => void): void; addEventListener(type: "fetch", f: (e: Fetching) => void): void; addEventListener(type: "message", f: (e: Told) => void): void }
const sw = self as unknown as Worker;

const SHELLS = "shell-", PAGE = `${SHELLS}${VERSION}`, FILES = "files", ASIDE = "lazy";
/** transformers.js keeps the sound model and its runtime here itself. */
const MODELS = "transformers-cache";
/** The files from public/ that are kept as they're fetched. */
const KEPT = /^\/(audio|bake|models|tex|ui|icons)\//;
/** How long the page waits on the network before starting from what it has. */
const PATIENCE = 4000;

/** The one address a public file is kept under, so a new build's file replaces the old one's. The version the page asks for wins over this worker's own: a page from a newer build than its worker (the minutes after a deploy) must never be handed the old file. Null for anything not kept. */
function keyOf(url: URL) {
  if (url.origin !== location.origin || !KEPT.test(url.pathname)) return null;
  const v = url.searchParams.get("v") ?? HASHES[url.pathname]; return v ? `${url.pathname}?v=${v}` : null;
}

sw.addEventListener("install", (e) => e.waitUntil((async () => {
  const c = await caches.open(PAGE);
  // straight from the server, so a stale copy from the browser's own cache never becomes the shell
  await c.addAll(SHELL.map((u) => new Request(u, { cache: "reload" })));
  await sw.skipWaiting();
})()));

sw.addEventListener("activate", (e) => e.waitUntil((async () => {
  // this build's shell and the one before it, which a tab still open on it can load its last few scripts from
  const shells = (await caches.keys()).filter((k) => k.startsWith(SHELLS) && k !== PAGE);
  await Promise.all([...shells.slice(0, -1).map((k) => caches.delete(k)), ...(await caches.keys()).filter((k) => !k.startsWith(SHELLS) && ![FILES, ASIDE, MODELS].includes(k)).map((k) => caches.delete(k))]);
  const aside = await caches.open(ASIDE);
  await Promise.all((await aside.keys()).map((r) => (LAZY.has(new URL(r.url).pathname) ? null : aside.delete(r))));
  // files this build no longer has, or has changed
  const files = await caches.open(FILES);
  await Promise.all((await files.keys()).map((r) => { const u = new URL(r.url); return u.search === `?v=${HASHES[u.pathname]}` ? null : files.delete(r); }));
  await sw.clients.claim();
})()));

/** The page itself: the newest from the network, or the last one kept when the network is gone or too slow. */
async function page(req: Request) {
  const net = fetch(req).then(async (r) => { if (r.ok) await (await caches.open(PAGE)).put("/", r.clone()); return r; });
  const r = await Promise.race([net.catch(() => null), new Promise<null>((ok) => setTimeout(ok, PATIENCE, null))]);
  return r ?? (await caches.match("/")) ?? net;
}

/** A built script or style: named for what's in it, so a kept copy is always right. */
async function built(req: Request) {
  const hit = await caches.match(req); if (hit) return hit;
  const r = await fetch(req); if (r.ok) await (await caches.open(PAGE)).put(req, r.clone()); return r;
}

/** A built file only smarter matching asks for, from what's kept or from the network and then kept. */
async function aside(req: Request) {
  const c = await caches.open(ASIDE), hit = await c.match(req); if (hit) return hit;
  const r = await fetch(req); if (r.ok) await c.put(req, r.clone()); return r;
}

/** Fetches a public file whole and keeps it. */
async function fetchKeep(key: string) {
  const r = await fetch(key); if (r.status === 200) await (await caches.open(FILES)).put(key, r.clone()); return r;
}

/** A public file from what's kept, or from the network and then kept. Music streams in byte ranges, which come out of the whole kept file. */
async function file(req: Request, key: string, wait: (p: Promise<unknown>) => void) {
  const hit = await caches.match(key), range = req.headers.get("range");
  if (!range) return hit ?? fetchKeep(key);
  if (!hit) { wait(fetchKeep(key).catch(() => {})); return fetch(req); }
  const body = await hit.blob(), m = /^bytes=(\d*)-(\d*)$/.exec(range);
  if (!m || (!m[1] && !m[2])) return hit;
  const start = m[1] ? +m[1] : Math.max(0, body.size - +m[2]!), end = m[1] && m[2] ? Math.min(+m[2], body.size - 1) : body.size - 1;
  if (start > end) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${body.size}` } });
  return new Response(body.slice(start, end + 1), { status: 206, headers: { "Content-Type": hit.headers.get("Content-Type") ?? "", "Content-Range": `bytes ${start}-${end}/${body.size}`, "Content-Length": String(end - start + 1), "Accept-Ranges": "bytes" } });
}

sw.addEventListener("fetch", (e) => {
  const req = e.request; if (req.method !== "GET") return;
  const url = new URL(req.url); if (url.origin !== location.origin) return;
  if (req.mode === "navigate" && url.pathname === "/") return e.respondWith(page(req));
  if (LAZY.has(url.pathname)) return e.respondWith(aside(req));
  if (url.pathname.startsWith("/assets/")) return e.respondWith(built(req));
  if (url.pathname === "/manifest.webmanifest") return e.respondWith(caches.match(url.pathname).then((r) => r ?? fetch(req)));
  const key = keyOf(url); if (key) e.respondWith(file(req, key, (p) => e.waitUntil(p)));
  // anything else (the API, the sockets, stats) goes to the network as if this weren't here
});

/** The page names what it loaded before this worker was looking after it, so the first visit is kept too. */
sw.addEventListener("message", (e) => {
  // smarter matching came up: keep all it needs, in case some of it was fetched before this worker was looking
  if ((e.data as { aside?: unknown } | null)?.aside) return e.waitUntil(Promise.all([...LAZY].map((p) => aside(new Request(p)).catch(() => {}))));
  const list = (e.data as { keep?: unknown } | null)?.keep; if (!Array.isArray(list)) return;
  e.waitUntil((async () => {
    const keys = [...new Set((list as unknown[]).flatMap((u) => { try { const k = keyOf(new URL(String(u), location.origin)); return k ? [k] : []; } catch { return []; } }))] as string[];
    for (const k of keys) if (!(await caches.match(k))) await fetchKeep(k).catch(() => {});
    e.source?.postMessage({ kept: keys.length });
  })());
});
