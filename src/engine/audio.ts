import { at as file } from "./files";
import * as THREE from "three";
import cues from "./cues.json";
import { forget, keep, kept, level, measureBuffer, SLOTS, type Own, type Slot } from "./own";

const STREAMED = /^(music|amb)_/;
const groups = new Map<string, string[]>();
for (const c of cues as string[]) { if (STREAMED.test(c)) continue; const g = c.replace(/\d+$/, ""); for (const k of new Set([c, g])) groups.set(k, [...(groups.get(k) ?? []), c]); }

interface PlayOpts { gain?: number; rate?: number; vary?: number; at?: THREE.Vector3; delay?: number; muffle?: number; bus?: "world" | "ui"; /** a new sound with the same name here fades the last one out, so fast fire stays crisp */ over?: string }

const limiter = (c: AudioContext, at: number, ratio: number) => { const n = c.createDynamicsCompressor(); n.threshold.value = at; n.knee.value = 3; n.ratio.value = ratio; n.attack.value = 0.002; n.release.value = 0.12; return n; };
/** Runs beside the mix and passes it on in pieces, straight to the thread that wants it. */
const TAP = `registerProcessor("tape", class extends AudioWorkletProcessor {
  constructor() { super(); this.n = 0; this.pcm = new Int16Array(4096); this.port.onmessage = (e) => { this.to?.close(); this.to = e.data; this.n = 0; }; }
  process([input]) {
    if (!this.to) return true; const l = input[0], r = input[1] ?? l; if (!this.n) this.at = currentTime;
    for (let i = 0; i < 128; i++) { this.pcm[this.n++] = l ? Math.max(-1, Math.min(1, l[i])) * 32767 : 0; this.pcm[this.n++] = l ? Math.max(-1, Math.min(1, r[i])) * 32767 : 0; }
    if (this.n >= 4096) { this.to.postMessage({ at: this.at, pcm: this.pcm }, [this.pcm.buffer]); this.pcm = new Int16Array(4096); this.n = 0; } return true;
  }
});`;

/** Cues, positional voices, looping beds and streamed music. Nothing loads before the first click. */
export class Audio {
  private ctx: AudioContext | null = null; private buf = new Map<string, { buffer: AudioBuffer; gain: number }>();
  private master!: GainNode; private world!: GainNode; private ui!: GainNode; private musicBus!: GainNode; private bedBus!: GainNode; private duck!: BiquadFilterNode; private under!: GainNode; tap: MediaStreamAudioDestinationNode | null = null;
  /** the same mix again for clips, without the music and whatever your volume is */ private film: { duck: BiquadFilterNode; under: GainNode; out: AudioNode; tap?: AudioWorkletNode } | null = null; private hits!: AudioNode;
  private last = new Map<string, number>(); private voices = 0; private tails = new Map<string, GainNode>();
  private track: { el: HTMLAudioElement; gain: GainNode; name: string } | null = null; private bed: { el: HTMLAudioElement; gain: GainNode; name: string } | null = null;
  /** sounds this player picked to override the defaults */ readonly own = new Map<Slot, Own>();
  private vol = 0.8; private music = 0.45; private wanted: { music?: string; bed?: string } = {};

  constructor() { void kept().then((all) => all.forEach(([slot, o]) => this.own.set(slot, o))).catch((e) => console.warn("own sounds", e)); }

  async start() {
    if (this.ctx) { void this.ctx.resume(); return; }
    const c = (this.ctx = new AudioContext({ latencyHint: "interactive" })), g = (v: number) => { const n = c.createGain(); n.gain.value = v; return n; };
    // Your hits get their own limiter. Sharing one with the gun meant every shot pushed down the sound of what it hit.
    const limit = limiter(c, -5, 14), hits = (this.hits = limiter(c, -4, 14)), last = limiter(c, -3, 20);
    this.master = g(this.vol); this.under = g(1); this.world = g(1); this.ui = g(1); this.musicBus = g(this.music); this.bedBus = g(1); this.duck = c.createBiquadFilter(); this.duck.type = "lowpass"; this.duck.frequency.value = 20000;
    this.world.connect(this.duck); this.bedBus.connect(this.duck); this.musicBus.connect(this.duck); this.duck.connect(this.under).connect(limit).connect(last); this.ui.connect(hits).connect(last); last.connect(this.master).connect(c.destination);
    document.addEventListener("visibilitychange", () => void (document.hidden ? c.suspend() : c.resume()));
    if (this.wanted.music) this.playMusic(this.wanted.music); if (this.wanted.bed) this.playBed(this.wanted.bed);
    await Promise.all((cues as string[]).filter((n) => !STREAMED.test(n)).map(async (n) => {
      const hit = SLOTS.find(({ slot }) => slot === n);
      try {
        const response = await fetch(file(`/audio/${n}.${hit ? "wav" : "webm"}`));
        const buffer = await c.decodeAudioData(await response.arrayBuffer());
        this.buf.set(n, { buffer, gain: hit ? level(measureBuffer(buffer), hit.slot) : 1 });
      } catch (e) { console.warn("cue failed", n, e); }
    }));
  }
  get ready() { return this.buf.size > 0; }
  record() { if (!this.ctx) return null; this.tap = this.ctx.createMediaStreamDestination(); this.master.connect(this.tap); return this.tap.stream; }
  /** Sends what the game sounds like to `ear` as it's made, each piece stamped with the context's time. Gives the sample rate. */
  async tape(ear: MessagePort) {
    const c = this.ctx; if (!c) return 48000;
    if (!this.film) { const duck = c.createBiquadFilter(), under = c.createGain(), out = limiter(c, -3, 20); duck.type = "lowpass"; duck.frequency.value = 20000; duck.connect(under).connect(limiter(c, -5, 14)).connect(out); this.film = { duck, under, out }; }
    const f = this.film; if (!f.tap) { const at = URL.createObjectURL(new Blob([TAP], { type: "text/javascript" })); try { await c.audioWorklet.addModule(at); } finally { URL.revokeObjectURL(at); } f.tap ??= new AudioWorkletNode(c, "tape", { numberOfOutputs: 0, channelCount: 2, channelCountMode: "explicit" }); f.out.connect(f.tap); }
    f.tap.port.postMessage(ear, [ear]); this.world.connect(f.duck); this.bedBus.connect(f.duck); this.hits.connect(f.out); return c.sampleRate;
  }
  untape() { const f = this.film; if (!f?.tap) return; f.tap.port.postMessage(null); for (const n of [this.world, this.bedBus]) try { n.disconnect(f.duck); } catch { /* it wasn't on */ } try { this.hits.disconnect(f.out); } catch { /* it wasn't on */ } }
  /** Seconds of sound made so far, or null while there's none. */
  get time() { return this.ctx?.state === "running" ? this.ctx.currentTime : null; }
  setVolume(v: number, m: number) { this.vol = v; this.music = m; if (!this.ctx) return; this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.03); this.musicBus.gain.setTargetAtTime(m, this.ctx.currentTime, 0.03); }
  /** 1 = clear, 0 = head under water. Used when hurt or dead. */
  clarity(k: number) { if (this.ctx) for (const d of [this.duck, this.film?.duck]) d?.frequency.setTargetAtTime(260 * Math.pow(20000 / 260, k), this.ctx.currentTime, 0.06); }

  /** Pulls the world down for a moment, so what comes next stands clear of the gunshot. */
  dip(delay: number, to: number) { const c = this.ctx; if (!c) return; const t = c.currentTime + delay; for (const g of [this.under.gain, this.film?.under.gain]) { g?.cancelScheduledValues(t); g?.setTargetAtTime(to, t, 0.012); g?.setTargetAtTime(1, t + 0.16, 0.14); } }

  async adopt(slot: Slot, f: File) { this.own.set(slot, await keep(slot, f)); }
  async disown(slot: Slot) { await forget(slot); this.own.delete(slot); }
  /** Use a single cue for each hit. Nonlethal head hits raise the marker's pitch. */
  hit(slot: Slot, delay = 0, rate = 1) { this.play(slot, { bus: "ui", delay, rate, vary: 0 }); }

  play(cue: string, o: PlayOpts = {}) {
    const c = this.ctx, list = groups.get(cue); if (!c || !list || c.state !== "running" || this.voices > 56) return;
    let pick = list[Math.floor(Math.random() * list.length)]!; if (list.length > 1 && this.last.get(cue) === list.indexOf(pick)) pick = list[(list.indexOf(pick) + 1) % list.length]!; this.last.set(cue, list.indexOf(pick));
    const mine = this.own.get(cue as Slot), sound = mine ? { buffer: mine.buffer, gain: level(mine, cue as Slot) } : this.buf.get(pick); if (!sound) return;
    const s = c.createBufferSource(); s.buffer = sound.buffer; const v = o.vary ?? 0.04; s.playbackRate.value = (o.rate ?? 1) * (1 + (Math.random() - 0.5) * 2 * v);
    const g = c.createGain(); g.gain.value = (o.gain ?? 1) * sound.gain; let head: AudioNode = s;
    if (o.muffle) { const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 9000 * Math.pow(0.07, o.muffle); head.connect(f); head = f; }
    if (o.over) { this.tails.get(o.over)?.gain.setTargetAtTime(0, c.currentTime, 0.03); this.tails.set(o.over, g); }
    head.connect(g); let tail: AudioNode = g;
    if (o.at) { const p = c.createPanner(); p.panningModel = "HRTF"; p.distanceModel = "inverse"; p.refDistance = 5; p.rolloffFactor = 1.1; p.maxDistance = 200; p.positionX.value = o.at.x; p.positionY.value = o.at.y; p.positionZ.value = o.at.z; g.connect(p); tail = p; }
    tail.connect(o.bus === "ui" ? this.ui : this.world); s.start(c.currentTime + (o.delay ?? 0)); this.voices++; s.onended = () => { this.voices--; tail.disconnect(); };
  }
  listen(p: THREE.Vector3, f: THREE.Vector3) {
    const l = this.ctx?.listener; if (!l) return;
    if (l.positionX) { l.positionX.value = p.x; l.positionY.value = p.y; l.positionZ.value = p.z; l.forwardX.value = f.x; l.forwardY.value = f.y; l.forwardZ.value = f.z; l.upY.value = 1; l.upZ.value = 0; }
    else { l.setPosition(p.x, p.y, p.z); l.setOrientation(f.x, f.y, f.z, 0, 1, 0); }
  }
  private stream(name: string, bus: GainNode, fade: number) { const c = this.ctx!, el = new window.Audio(file(`/audio/${name}.webm`)); el.loop = true; const gain = c.createGain(); gain.gain.value = 0; gain.gain.setTargetAtTime(1, c.currentTime, fade); c.createMediaElementSource(el).connect(gain).connect(bus); void el.play().catch(() => {}); return { el, gain, name }; }
  private drop(t: { el: HTMLAudioElement; gain: GainNode } | null, fade: number) { if (!t || !this.ctx) return; t.gain.gain.cancelScheduledValues(this.ctx.currentTime); t.gain.gain.setTargetAtTime(0, this.ctx.currentTime, fade); setTimeout(() => { t.el.pause(); t.el.removeAttribute("src"); t.gain.disconnect(); }, fade * 5000); }
  playMusic(name: string) { this.wanted.music = name; if (!this.ctx || this.track?.name === name) return; this.drop(this.track, 0.6); this.track = this.stream(name, this.musicBus, 1.2); }
  playBed(name: string) { this.wanted.bed = name; if (!this.ctx || this.bed?.name === name) return; this.drop(this.bed, 0.6); this.bed = this.stream(name, this.bedBus, 0.8); }
}
