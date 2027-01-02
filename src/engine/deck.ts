// The music player: one song at a time from whatever deals them, with play, pause, next and previous.
//   silent   --music is asked for--> loading, or paused if you'd paused it
//   loading  --the song starts--> playing     --it won't load--> loading the next     --none will--> silent
//   playing  --the song ends, or you press next or previous, or you go to another place--> loading
//   loading, playing --you press pause--> paused --you press play--> loading
// Once you pause, nothing plays until you press play: a new place, next and previous all stay paused.

/** One song the deck can play: who wrote it, and who plays it when that's someone else. `open` gives the address to stream it from; `shut` lets go of that. */
export interface Tune { key: string; title: string; by?: string; played?: string; open(): string | Promise<string | null>; shut?(src: string): void }
/** Where songs come from. Two dealers with the same `id` are the same music, so asking for it again carries on with the song that's on. */
export interface Dealer { id: string; next(): Tune | null; size(): number; miss?(t: Tune): void }

export type Playback = { kind: "silent" } | { kind: "loading" | "playing" | "paused"; tune: Tune };

/** Seconds before a song ends that the next one starts coming in over it. */
const OVERLAP = 4;
/** Past this many seconds into a song, previous starts it again rather than going back one. */
const RESTART = 3;
/** How many songs back previous can go. */
const KEEP = 20;
/** Seconds a song takes to fade when you move off it. */
const QUICK = 0.3;

interface Spin { tune: Tune; el: HTMLAudioElement; gain: GainNode; src: string | null }

export class Deck {
  private now: Playback = { kind: "silent" }; private spin: Spin | null = null; private dealer: Dealer | null = null;
  /** you pressed pause, and haven't pressed play since */ private held = false;
  /** the songs heard before this one, latest last */ private back: Tune[] = [];
  /** songs in a row that wouldn't load */ private failed = 0;
  /** hears every change of state */ onChange: (() => void) | null = null;
  constructor(private ctx: AudioContext, private bus: GainNode) {}

  get state(): Playback { return this.now; }

  /** Plays from this dealer from now on. The same music asked for again carries on. */
  serve(d: Dealer, fade = 1.2) {
    if (this.dealer?.id === d.id) { if (this.now.kind === "silent") this.deal(fade, 0.6); return; }
    this.dealer = d; this.back = []; this.failed = 0; this.deal(fade, 0.6, false);
  }
  /** Nothing to play any more. */
  stop() { this.dealer = null; this.back = []; this.drop(0.6); this.set({ kind: "silent" }); }

  toggle() { if (this.held) this.play(); else this.pause(); }
  pause() {
    this.held = true; const n = this.now, s = this.spin; if (n.kind !== "loading" && n.kind !== "playing") return;
    if (s) { this.fadeTo(s, 0, 0.06); setTimeout(() => { if (this.spin === s && this.held) s.el.pause(); }, 350); }
    this.set({ kind: "paused", tune: n.tune });
  }
  play() {
    this.held = false; const n = this.now, s = this.spin; if (n.kind !== "paused") return;
    this.set({ kind: "loading", tune: n.tune }); if (!s) { this.start(n.tune, QUICK, QUICK, false); return; }
    if (s.src) { this.fadeTo(s, 1, 0.2); void s.el.play().catch(() => {}); } // a song still opening plays when it's open
  }
  /** How far into the song it is and how long the song is, in seconds, once that's known. */
  get time(): { at: number; length: number } | null { const s = this.spin; return s?.src && Number.isFinite(s.el.duration) ? { at: s.el.currentTime, length: s.el.duration } : null; }
  /** Jumps to `at` seconds into the song, short of where the next one would come in. */
  seek(at: number) { const s = this.spin, t = this.time; if (s && t) s.el.currentTime = Math.max(0, Math.min(at, t.length - OVERLAP - 1)); }
  /** The next song, now. */
  next() { if (this.now.kind !== "silent") this.deal(QUICK, QUICK); }
  /** Back to the start of this song, or to the one before it if this one has only just begun. */
  previous() {
    const n = this.now, s = this.spin; if (n.kind === "silent") return;
    if (s?.src && (s.el.currentTime >= RESTART || !this.back.length)) { s.el.currentTime = 0; return; }
    const t = this.back.pop(); if (t) this.start(t, QUICK, QUICK, false);
  }

  private set(p: Playback) { this.now = p; this.onChange?.(); }
  private deal(fade: number, out: number, remember = true) {
    const t = this.dealer?.next() ?? null; if (!t) { this.drop(out); this.set({ kind: "silent" }); return; }
    this.start(t, fade, out, remember);
  }
  /** Plays `t`, coming in over `fade` while the song before goes out over `out`, or holds it ready if you've paused. */
  private start(t: Tune, fade: number, out: number, remember: boolean) {
    if (remember && this.spin) { this.back.push(this.spin.tune); if (this.back.length > KEEP) this.back.shift(); }
    this.drop(out);
    const g = this.ctx.createGain(), el = new Audio(), s: Spin = { tune: t, el, gain: g, src: null }, live = () => this.spin === s;
    g.gain.value = 0; g.connect(this.bus); this.ctx.createMediaElementSource(el).connect(g); this.spin = s;
    this.set(this.held ? { kind: "paused", tune: t } : { kind: "loading", tune: t });
    const ended = () => { if (live() && !this.held) this.deal(1, 1.2); };
    const fail = () => {
      if (!live()) return; this.dealer?.miss?.(t);
      if (++this.failed >= (this.dealer?.size() ?? 1)) { this.drop(0.05); this.set({ kind: "silent" }); } else this.deal(fade, 0.05);
    };
    el.addEventListener("playing", () => { if (!live() || this.held) return; this.failed = 0; if (this.now.kind === "loading") this.set({ kind: "playing", tune: t }); });
    el.addEventListener("timeupdate", () => { if (el.duration - el.currentTime < OVERLAP) ended(); });
    el.addEventListener("ended", ended);
    el.addEventListener("error", () => { if (s.src) fail(); });
    void Promise.resolve(t.open()).then((src) => {
      if (!live()) { if (src) t.shut?.(src); return; }
      if (!src) { fail(); return; }
      s.src = src; el.src = src; if (this.held) return; this.fadeTo(s, 1, fade); void el.play().catch(() => {});
    }, fail);
  }
  private fadeTo(s: Spin, to: number, t: number) { const now = this.ctx.currentTime; s.gain.gain.cancelScheduledValues(now); s.gain.gain.setTargetAtTime(to, now, t); }
  /** Fades out the song that's on and lets go of it. */
  private drop(fade: number) {
    const s = this.spin; if (!s) return; this.spin = null; this.fadeTo(s, 0, fade);
    setTimeout(() => { s.el.pause(); s.el.removeAttribute("src"); s.gain.disconnect(); if (s.src) s.tune.shut?.(s.src); }, fade * 5000);
  }
}
