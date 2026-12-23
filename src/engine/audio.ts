import { at as file } from "./files";
import * as THREE from "three";
import cues from "./cues.json";
import { forget, keep, kept, level, measureBuffer, SLOTS, type Own, type Slot } from "./own";

const STREAMED = /^(music|amb)_/;
const groups = new Map<string, string[]>();
for (const c of cues as string[]) { if (STREAMED.test(c)) continue; const g = c.replace(/\d+$/, ""); for (const k of new Set([c, g])) groups.set(k, [...(groups.get(k) ?? []), c]); }

interface PlayOpts { gain?: number; rate?: number; vary?: number; at?: THREE.Vector3; delay?: number; muffle?: number; bus?: "world" | "ui"; /** a new sound with the same name here fades the last one out, so fast fire stays crisp */ over?: string }

/** Cues, positional voices, looping beds and streamed music. Nothing loads before the first click. */
export class Audio {
  private ctx: AudioContext | null = null; private buf = new Map<string, { buffer: AudioBuffer; gain: number }>();
  private master!: GainNode; private world!: GainNode; private ui!: GainNode; private musicBus!: GainNode; private bedBus!: GainNode; private duck!: BiquadFilterNode; private under!: GainNode; tap: MediaStreamAudioDestinationNode | null = null;
  private last = new Map<string, number>(); private voices = 0; private tails = new Map<string, GainNode>();
  private track: { el: HTMLAudioElement; gain: GainNode; name: string } | null = null; private bed: { el: HTMLAudioElement; gain: GainNode; name: string } | null = null;
  /** sounds this player picked to override the defaults */ readonly own = new Map<Slot, Own>();
  private vol = 0.8; private music = 0.45; private wanted: { music?: string; bed?: string } = {};

  constructor() { void kept().then((all) => all.forEach(([slot, o]) => this.own.set(slot, o))).catch((e) => console.warn("own sounds", e)); }

  async start() {
    if (this.ctx) { void this.ctx.resume(); return; }
    const c = (this.ctx = new AudioContext({ latencyHint: "interactive" })), g = (v: number) => { const n = c.createGain(); n.gain.value = v; return n; };
    const limiter = (at: number, ratio: number) => { const n = c.createDynamicsCompressor(); n.threshold.value = at; n.knee.value = 3; n.ratio.value = ratio; n.attack.value = 0.002; n.release.value = 0.12; return n; };
    // Your hits get their own limiter. Sharing one with the gun meant every shot pushed down the sound of what it hit.
    const limit = limiter(-5, 14), hits = limiter(-4, 14), last = limiter(-3, 20);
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
  setVolume(v: number, m: number) { this.vol = v; this.music = m; if (!this.ctx) return; this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.03); this.musicBus.gain.setTargetAtTime(m, this.ctx.currentTime, 0.03); }
  /** 1 = clear, 0 = head under water. Used when hurt or dead. */
  clarity(k: number) { if (this.ctx) this.duck.frequency.setTargetAtTime(260 * Math.pow(20000 / 260, k), this.ctx.currentTime, 0.06); }

  /** Pulls the world down for a moment, so what comes next stands clear of the gunshot. */
  dip(delay: number, to: number) { const c = this.ctx; if (!c) return; const g = this.under.gain, t = c.currentTime + delay; g.cancelScheduledValues(t); g.setTargetAtTime(to, t, 0.012); g.setTargetAtTime(1, t + 0.16, 0.14); }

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
