import { Ear, measure, prompts } from "./ear";
import { EAR_ID } from "./earmodel";
import { fits, type Heard, type Mood, type Prompts, type VibeId } from "./vibe";

/** Songs a player loads from their own computer, played in place of the built-in score. They live in this browser and are never sent anywhere. */
export interface Song extends Heard { name: string }
/** A song as it's kept, with what's been worked out about it. `heard` names the model that made `sound`. `deaf` marks a file that couldn't be measured, so it isn't tried on every visit. */
interface Saved { name: string; blob: Blob; intensity?: number; mood?: Mood; sound?: Float32Array; heard?: string; deaf?: boolean }

const AUDIO = /\.(mp3|ogg|oga|opus|webm|m4a|aac|wav|flac)$/i;
export const isSong = (f: { name: string; type: string }) => f.type.startsWith("audio/") || AUDIO.test(f.name);

/** How likely the worst-fitting song is, next to one that fits perfectly: 0.2 to 1.2. */
const FLOOR = 0.2;
/** A song that has sat out this many times the library's size plays next, whatever it fits. */
const DUE = 3;
/** A weighted shuffle: songs that fit the map come up more often, every song still plays, and none plays twice in a row. */
export class Lean {
  private since = new Map<number, number>(); private last: number | null = null;
  constructor(private rand: () => number = Math.random) {}
  /** The next song from `ids`, given how well each fits, 0 to 1. */
  take(ids: readonly number[], fit: (id: number) => number = () => 1): number | null {
    if (!ids.length) return null;
    for (const id of this.since.keys()) if (!ids.includes(id)) this.since.delete(id);
    const open = ids.length > 1 ? ids.filter((id) => id !== this.last) : ids, wait = (id: number) => this.since.get(id) ?? 0;
    const due = open.filter((id) => wait(id) >= DUE * ids.length).sort((a, b) => wait(b) - wait(a));
    let id = due[0];
    if (id === undefined) {
      const w = open.map((i) => FLOOR + Math.min(1, Math.max(0, fit(i)))), total = w.reduce((a, b) => a + b, 0); let r = this.rand() * total, k = 0;
      while (k < open.length - 1 && (r -= w[k]!) >= 0) k++;
      id = open[k]!;
    }
    for (const i of ids) this.since.set(i, wait(i) + 1);
    this.since.set(id, 0); this.last = id; return id;
  }
}

const idle = () => new Promise<void>((ok) => (typeof requestIdleCallback === "function" ? requestIdleCallback(() => ok(), { timeout: 2000 }) : setTimeout(ok, 50)));
const done = <T>(r: IDBRequest<T>) => new Promise<T>((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
async function store(mode: IDBTransactionMode) { const r = indexedDB.open("sniper-pro-max-music", 1); r.onupgradeneeded = () => r.result.createObjectStore("songs", { autoIncrement: true }); return (await done(r)).transaction("songs", mode).objectStore("songs"); }
const ON = "sniper-pro-max-own-music", SMART = "sniper-pro-max-own-music-smart";
const flag = (k: string) => { try { return localStorage.getItem(k) === "1"; } catch { return false; } }, setFlag = (k: string, v: boolean) => { try { localStorage.setItem(k, v ? "1" : "0"); } catch { /* ignore */ } };

/** The player's library and the one continuous shuffle that plays from it, leaning toward songs that fit the map. */
export class MyMusic {
  songs: Song[] = []; private enabled = flag(ON); private smarter = flag(SMART); private shuffle = new Lean(); private now: { el: HTMLAudioElement; gain: GainNode; url: string } | null = null; private ctx: AudioContext | null = null; private bus: GainNode | null = null; private failed = 0;
  /** the map whose music is asked for; the next song leans toward it */ private vibe: VibeId = "menu";
  private deaf = new Set<number>(); private ear: Ear | null = null; private words: Prompts | null = null; private earFailed = false; private studying = false;
  /** what the listening is up to, for the menu; `onStatus` hears every change */ status = ""; onStatus: ((s: string) => void) | null = null; /** hears each song as it's measured */ onMeasured: ((s: Song) => void) | null = null;
  readonly loaded: Promise<void>;
  constructor() { this.loaded = this.load().then(() => { setTimeout(() => void this.study(), 4000); }).catch((e) => console.warn("own music", e)); }
  private async load() {
    const s = await store("readonly"), keys = (await done(s.getAllKeys())) as number[], all = (await done(s.getAll())) as Saved[];
    this.songs = keys.map((id, i) => { const r = all[i]!; if (r.deaf) this.deaf.add(id); return { id, name: r.name, intensity: r.intensity, mood: r.mood, sound: r.heard === EAR_ID ? r.sound : undefined }; });
  }
  /** Whether a music request should play the player's songs. */
  get active() { return this.enabled && this.songs.length > 0; }
  get on() { return this.enabled; }
  set on(v: boolean) { this.enabled = v; setFlag(ON, v); void this.study(); }
  /** Matching by how songs sound, with the sound model, as well as by how intense they are. */
  get smart() { return this.smarter; }
  set smart(v: boolean) { this.smarter = v; setFlag(SMART, v); this.earFailed = false; if (!v) { this.ear?.close(); this.ear = null; this.words = null; this.tell(""); } void this.study(); }
  /** The player's own word on a song, or null to go by what the game heard. */
  async tag(id: number, mood: Mood | null) { const s = this.songs.find((x) => x.id === id); if (!s) return; s.mood = mood ?? undefined; await this.keep(id, { mood: mood ?? undefined }); }

  private tell(s: string) { this.status = s; this.onStatus?.(s); }
  private async keep(id: number, patch: Partial<Saved>) { const s = await store("readwrite"), r = (await done(s.get(id))) as Saved | undefined; if (r) await done(s.put({ ...r, ...patch }, id)); }
  /** Measures every song that hasn't been, one at a time, and with smarter matching on hears them with the sound model too. Only while your music is on and you're in the menu, so a match never hitches. */
  private async study() {
    if (this.studying) return; this.studying = true;
    try {
      const go = () => this.active && this.vibe === "menu";
      for (let s: Song | undefined; go() && (s = this.songs.find((x) => x.intensity === undefined && !this.deaf.has(x.id))); await idle()) {
        const r = (await done((await store("readonly")).get(s.id))) as Saved | undefined; if (!r) { this.deaf.add(s.id); continue; }
        try { s.intensity = await measure(r.blob); await this.keep(s.id, { intensity: s.intensity }); this.onMeasured?.(s); } catch (e) { console.warn("couldn't measure", s.name, e); this.deaf.add(s.id); await this.keep(s.id, { deaf: true }); }
      }
      if (!go() || !this.smarter || this.earFailed) return;
      this.words ??= await prompts();
      const todo = () => this.songs.filter((x) => !x.sound && !this.deaf.has(x.id)), total = todo().length; let n = 0;
      for (let s: Song | undefined; go() && this.smarter && (s = todo()[0]); await idle()) {
        this.ear ??= await Ear.open((share) => this.tell(`Downloading the sound model… ${Math.round(share * 100)}%`));
        this.tell(`Listening to your songs… ${++n} of ${total}`);
        const r = (await done((await store("readonly")).get(s.id))) as Saved | undefined; if (!r) continue;
        try { s.sound = await this.ear.hear(s.id, r.blob); await this.keep(s.id, { sound: s.sound, heard: EAR_ID }); } catch (e) { console.warn("couldn't hear", s.name, e); this.deaf.add(s.id); }
      }
      if (this.smarter && this.ear) { this.tell("Songs are matched by how they sound."); void navigator.serviceWorker?.ready.then((r) => r.active?.postMessage({ aside: true })); }
    } catch (e) {
      console.warn("sound model", e); this.ear?.close(); this.ear = null; this.earFailed = true;
      this.tell("Couldn't load the sound model, so songs are matched by how calm or intense they are. Turn it off and on to try again.");
    } finally { this.studying = false; }
  }

  async add(files: readonly File[]) {
    const s = await store("readwrite"), made: Song[] = [];
    for (const f of files) if (isSong(f)) made.push({ id: (await done(s.add({ name: f.name, blob: f } satisfies Saved))) as number, name: f.name });
    this.songs.push(...made); void this.study(); return made.length;
  }
  async remove(id: number) { await done((await store("readwrite")).delete(id)); this.songs = this.songs.filter((s) => s.id !== id); if (this.playing === id) this.fade(0.6); }
  async clear() { await done((await store("readwrite")).clear()); this.songs = []; this.fade(0.6); }

  private playing: number | null = null;
  /** Starts the shuffle on this bus if it isn't playing already. A phase change that asks again leaves the song alone. */
  play(ctx: AudioContext, bus: GainNode, vibe: VibeId) {
    this.vibe = vibe; if (vibe === "menu") void this.study();
    if (this.ctx !== ctx || this.bus !== bus) { this.fade(0.2); this.ctx = ctx; this.bus = bus; }
    if (!this.now) void this.next();
  }
  /** The name of the song playing, without its file ending. */
  get current() { const s = this.playing === null ? null : this.songs.find((x) => x.id === this.playing); return s ? s.name.replace(AUDIO, "") : null; }
  /** Fades out this song and starts the next. */
  skip() { if (!this.now) return; this.fade(0.4); void this.next(); }
  /** Fades out whatever is playing. */
  stop() { this.bus = null; this.fade(0.6); }
  private fade(t: number) {
    const n = this.now; this.now = null; this.playing = null; if (!n || !this.ctx) return;
    n.el.onended = null; n.el.onerror = null; n.gain.gain.cancelScheduledValues(this.ctx.currentTime); n.gain.gain.setTargetAtTime(0, this.ctx.currentTime, t);
    setTimeout(() => { n.el.pause(); n.el.removeAttribute("src"); n.gain.disconnect(); URL.revokeObjectURL(n.url); }, t * 5000);
  }
  private async next() {
    const c = this.ctx, bus = this.bus, fit = fits(this.songs, this.vibe, this.smarter ? this.words : null), id = this.shuffle.take(this.songs.map((s) => s.id), (i) => fit.get(i) ?? 0.5); if (!c || !bus || id === null) return;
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
