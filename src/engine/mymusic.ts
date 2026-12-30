/** Songs a player loads from their own computer, played in place of the built-in score. They live in this browser and are never sent anywhere. */
export interface Song { id: number; name: string }
interface Saved { name: string; blob: Blob }

const AUDIO = /\.(mp3|ogg|oga|opus|webm|m4a|aac|wav|flac)$/i;
export const isSong = (f: { name: string; type: string }) => f.type.startsWith("audio/") || AUDIO.test(f.name);

/** A shuffled round: every song plays once before any plays again, and the song that ended a round never opens the next. */
export class Shuffle {
  private deck: number[] = []; private last: number | null = null;
  constructor(private rand: () => number = Math.random) {}
  take(ids: readonly number[]): number | null {
    if (!ids.length) return null;
    this.deck = this.deck.filter((id) => ids.includes(id));
    const fresh = !this.deck.length; if (fresh) this.deck = [...ids];
    // a new round never opens with the song that closed the last one
    const open = fresh && ids.length > 1 ? this.deck.filter((id) => id !== this.last) : this.deck, id = open[Math.floor(this.rand() * open.length)]!;
    this.deck.splice(this.deck.indexOf(id), 1); this.last = id; return id;
  }
}

const done = <T>(r: IDBRequest<T>) => new Promise<T>((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
async function store(mode: IDBTransactionMode) { const r = indexedDB.open("sniper-pro-max-music", 1); r.onupgradeneeded = () => r.result.createObjectStore("songs", { autoIncrement: true }); return (await done(r)).transaction("songs", mode).objectStore("songs"); }
const ON = "sniper-pro-max-own-music";

/** The player's library and the one continuous shuffle that plays from it. */
export class MyMusic {
  songs: Song[] = []; private enabled = false; private shuffle = new Shuffle(); private now: { el: HTMLAudioElement; gain: GainNode; url: string } | null = null; private ctx: AudioContext | null = null; private bus: GainNode | null = null; private failed = 0;
  readonly loaded: Promise<void>;
  constructor() {
    try { this.enabled = localStorage.getItem(ON) === "1"; } catch { /* no storage: stays off */ }
    this.loaded = this.load().catch((e) => console.warn("own music", e));
  }
  private async load() {
    const s = await store("readonly"), keys = (await done(s.getAllKeys())) as number[], all = (await done(s.getAll())) as Saved[];
    this.songs = keys.map((id, i) => ({ id, name: all[i]!.name }));
  }
  /** Whether a music request should play the player's songs. */
  get active() { return this.enabled && this.songs.length > 0; }
  get on() { return this.enabled; }
  set on(v: boolean) { this.enabled = v; try { localStorage.setItem(ON, v ? "1" : "0"); } catch { /* ignore */ } }

  async add(files: readonly File[]) {
    const s = await store("readwrite"), made: Song[] = [];
    for (const f of files) if (isSong(f)) made.push({ id: (await done(s.add({ name: f.name, blob: f } satisfies Saved))) as number, name: f.name });
    this.songs.push(...made); return made.length;
  }
  async remove(id: number) { await done((await store("readwrite")).delete(id)); this.songs = this.songs.filter((s) => s.id !== id); if (this.playing === id) this.fade(0.6); }
  async clear() { await done((await store("readwrite")).clear()); this.songs = []; this.fade(0.6); }

  private playing: number | null = null;
  /** Starts the shuffle on this bus if it isn't playing already. A phase change that asks again leaves the song alone. */
  play(ctx: AudioContext, bus: GainNode) {
    if (this.ctx !== ctx || this.bus !== bus) { this.fade(0.2); this.ctx = ctx; this.bus = bus; }
    if (!this.now) void this.next();
  }
  /** Fades out whatever is playing. */
  stop() { this.bus = null; this.fade(0.6); }
  private fade(t: number) {
    const n = this.now; this.now = null; this.playing = null; if (!n || !this.ctx) return;
    n.el.onended = null; n.el.onerror = null; n.gain.gain.cancelScheduledValues(this.ctx.currentTime); n.gain.gain.setTargetAtTime(0, this.ctx.currentTime, t);
    setTimeout(() => { n.el.pause(); n.el.removeAttribute("src"); n.gain.disconnect(); URL.revokeObjectURL(n.url); }, t * 5000);
  }
  private async next() {
    const c = this.ctx, bus = this.bus, id = this.shuffle.take(this.songs.map((s) => s.id)); if (!c || !bus || id === null) return;
    const saved = (await done((await store("readonly")).get(id))) as Saved | undefined;
    if (this.now || this.bus !== bus) return; // stopped or restarted while the file was read
    if (!saved) { this.songs = this.songs.filter((s) => s.id !== id); return void this.next(); }
    const url = URL.createObjectURL(saved.blob), el = new Audio(url), g = c.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(1, c.currentTime, 1.2);
    c.createMediaElementSource(el).connect(g).connect(bus); this.now = { el, gain: g, url }; this.playing = id;
    el.onended = () => { this.failed = 0; this.fade(0.05); void this.next(); };
    el.onerror = () => { this.fade(0.05); if (++this.failed < this.songs.length) void this.next(); };
    void el.play().catch(() => { this.fade(0.05); });
  }
}
