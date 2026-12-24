import { spill } from "../game/moments";

/** The best clips from every match, kept in this browser and never sent anywhere. */
export interface Kept { id: string; caption: string; kind: string; worth: number; seconds: number; bytes: number; /** when it happened, in ms */ when: number; map: string; file: Blob }
/** How much room they get. The weakest go first. */
export const ROOM = 150_000_000;

const done = <T>(r: IDBRequest<T>) => new Promise<T>((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
let db: Promise<IDBDatabase> | undefined;
const open = () => (db ??= (() => { const r = indexedDB.open("sniper-pro-max-highlights", 1); r.onupgradeneeded = () => r.result.createObjectStore("clips", { keyPath: "id" }); return done(r).catch((e) => { db = undefined; throw e; }); })());
const store = async (mode: IDBTransactionMode) => (await open()).transaction("clips", mode).objectStore("clips");

/** Everything kept, best first. */
export async function shelf(): Promise<Kept[]> { return ((await done((await store("readonly")).getAll())) as Kept[]).sort((a, b) => b.worth - a.worth || b.when - a.when); }
export async function toss(ids: string[]) { const s = await store("readwrite"); await Promise.all(ids.map((id) => done(s.delete(id)))); }
/** Puts a clip away, and clears out whatever no longer fits, which may be the clip itself. If the browser has less room than that, the weaker half goes and it tries once more. */
export async function put(c: Kept, room = ROOM) {
  const all = [...(await shelf()).filter((k) => k.id !== c.id), c], out = spill(all, room); if (out.length) await toss(out.map((k) => k.id)); if (out.includes(c)) return;
  try { await done((await store("readwrite")).put(c)); } catch (e) { if (room !== ROOM) throw e; await put(c, all.reduce((n, k) => n + k.bytes, 0) / 2); }
}
