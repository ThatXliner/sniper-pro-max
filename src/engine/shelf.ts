import { spill } from "../game/moments";
import { FORMAT, pack, unpack } from "../game/tape";
import type { Order } from "../game/config";
import type { Cut } from "../game/reel";
import { MAPS } from "../world/build";

/** A clip from any match, kept in this browser and never sent anywhere. */
export interface Kept extends Omit<Cut, "roll"> { /** what it was made with. Changes to the game can make a clip impossible to play */ format: number; shape: number; bytes: number; file: Uint8Array<ArrayBuffer> }
/** How much room they get. The game's own picks go first, weakest first, and what you recorded is never thrown out. */
export const ROOM = 60_000_000, NO_ROOM = "There's no room for that recording. Delete some in Highlights to make some";

const done = <T>(r: IDBRequest<T>) => new Promise<T>((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
let db: Promise<IDBDatabase> | undefined;
const open = () => (db ??= (() => { const r = indexedDB.open("sniper-pro-max-highlights", 1); r.onupgradeneeded = () => r.result.createObjectStore("clips", { keyPath: "id" }); return done(r).catch((e) => { db = undefined; throw e; }); })());
const store = async (mode: IDBTransactionMode) => (await open()).transaction("clips", mode).objectStore("clips");
const all = async () => (await done((await store("readonly")).getAll())) as Kept[];

/** Everything that still plays: yours first, newest first, then the game's picks, best first. Whatever an older version of the game wrote in a way this one can't read is cleared away, and so is anything on a map that's gone. */
export async function shelf(): Promise<Kept[]> {
  const every = await all(), old = every.filter((k) => k.format !== FORMAT || !MAPS.some((m) => m.id === k.map)); if (old.length) await toss(old.map((k) => k.id));
  return every.filter((k) => !old.includes(k)).sort((a, b) => +b.mine - +a.mine || (a.mine ? b.when - a.when : b.worth - a.worth || b.when - a.when));
}
/** The ones with every word of `find` in their name or their map's, in the order asked for. Best keeps the order they came in. */
export function sift<T extends Pick<Kept, "caption" | "map" | "when">>(clips: T[], find: string, order: Order): T[] {
  const words = find.toLowerCase().split(/\s+/).filter(Boolean), out = clips.filter((c) => { const said = `${c.caption} ${MAPS.find((m) => m.id === c.map)?.name ?? ""}`.toLowerCase(); return words.every((w) => said.includes(w)); });
  return order === "new" ? out.sort((a, b) => b.when - a.when) : order === "old" ? out.sort((a, b) => a.when - b.when) : order === "name" ? out.sort((a, b) => a.caption.localeCompare(b.caption, "en", { numeric: true, sensitivity: "base" }) || b.when - a.when) : out;
}
export async function toss(ids: string[]) { const s = await store("readwrite"); await Promise.all(ids.map((id) => done(s.delete(id)))); }
/** Puts a clip away and clears out whatever no longer fits. False when one of yours can't go in without losing another of yours. */
export async function put({ roll, ...c }: Cut, room = ROOM): Promise<boolean> { const file = await pack(roll); return shelve({ ...c, format: roll.format, shape: roll.shape, bytes: file.length, file }, room); }
async function shelve(k: Kept, room: number, again = false): Promise<boolean> {
  const rest = (await all()).filter((q) => q.id !== k.id), out = spill([...rest, k], room); if (!out) return false; if (out.length) await toss(out.filter((q) => q !== k).map((q) => q.id)); if (out.includes(k)) return true;
  // a browser can have less room than that, and only says so once it's all written. The weaker half of the game's picks goes, and it tries once more
  try { const s = await store("readwrite"), t = s.transaction; s.put(k); await new Promise<void>((ok, no) => { t.oncomplete = () => ok(); t.onabort = () => no(t.error); }); return true; } catch (e) { if ((e as Error)?.name !== "QuotaExceededError") throw e; if (again) { if (k.mine) return false; throw e; } const own = rest.filter((q) => !q.mine).reduce((n, q) => n + q.bytes, 0); return shelve(k, [...rest, k].reduce((n, q) => n + q.bytes, 0) - Math.max(1, own / 2), true); }
}
export const rollOf = (k: Kept) => unpack(k.file);
