/** Sounds a player picks from their own computer. They live in this browser and are never sent anywhere. */
export const SLOTS = [{ slot: "mark", label: "Hit marker" }, { slot: "kill", label: "Kill" }, { slot: "ding", label: "Headshot kill" }] as const;
export type Slot = (typeof SLOTS)[number]["slot"];
export interface Own { name: string; buffer: AudioBuffer; /** loudest 50 ms */ loud: number; peak: number }
interface Saved { name: string; bytes: ArrayBuffer }

/** Which sound a file is for, going by its name. */
export const slotFor = (name: string): Slot | null => (/head/i.test(name) ? "ding" : /kill/i.test(name) ? "kill" : /hit|mark/i.test(name) ? "mark" : null);

/** Anything longer would pile up over a streak. */
const LONGEST = 5;
/** How loud each slot plays, as the RMS of its loudest 50 ms. A headshot stands well clear of a body kill. */
const LOUD: Record<Slot, number> = { mark: 0.141, kill: 0.18, ding: 0.3 };
export const level = (o: Pick<Own, "loud" | "peak">, slot: Slot) => Math.min(LOUD[slot] / Math.max(o.loud, 1e-4), 1 / Math.max(o.peak, 1e-4));

export function measure(channels: Float32Array[], rate: number) {
  const n = channels[0]!.length, w = Math.min(n, Math.round(0.05 * rate)), power = (i: number) => channels.reduce((a, c) => a + c[i]! ** 2, 0) / channels.length; let sum = 0, most = 0, peak = 0;
  for (let i = 0; i < n; i++) { sum += power(i) - (i >= w ? power(i - w) : 0); most = Math.max(most, sum); for (const c of channels) peak = Math.max(peak, Math.abs(c[i]!)); }
  return { loud: Math.sqrt(most / Math.round(0.05 * rate)), peak };
}

export function measureBuffer(buffer: AudioBuffer) {
  return measure(Array.from({ length: buffer.numberOfChannels }, (_, i) => buffer.getChannelData(i)), buffer.sampleRate);
}

const done = <T>(r: IDBRequest<T>) => new Promise<T>((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
async function store(mode: IDBTransactionMode) { const r = indexedDB.open("sniper-pro-max", 1); r.onupgradeneeded = () => r.result.createObjectStore("sounds"); return (await done(r)).transaction("sounds", mode).objectStore("sounds"); }
async function read({ name, bytes }: Saved): Promise<Own> {
  // decoding empties the bytes it's given, and these still have to be saved
  const buffer = await new OfflineAudioContext(1, 1, 48000).decodeAudioData(bytes.slice(0)).catch(() => { throw new Error("That file isn't a sound this browser can play."); });
  if (buffer.duration > LONGEST) throw new Error(`Pick a sound under ${LONGEST} seconds.`);
  return { name, buffer, ...measureBuffer(buffer) };
}
export async function keep(slot: Slot, f: File) { const s = { name: f.name, bytes: await f.arrayBuffer() }, o = await read(s); await done((await store("readwrite")).put(s, slot)); return o; }
export async function forget(slot: Slot) { await done((await store("readwrite")).delete(slot)); }
export async function kept() { const all: [Slot, Own][] = []; for (const { slot } of SLOTS) { const s = await done((await store("readonly")).get(slot)) as Saved | undefined; if (s) all.push([slot, await read(s)]); } return all; }
