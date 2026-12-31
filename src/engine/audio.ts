import { at as file } from "./files";
import * as THREE from "three";
import cues from "./cues.json";
import { NEAR, OCCLUDE_FROM, bend, ringBeside, shade, travel } from "./acoustics";
import { Places, type Emitter } from "./ambience";
import { MyMusic } from "./mymusic";
import credits from "../../tools/audio/music.json";
import { POOLS, samePool, Shuffle, type MusicId, type Pool, type Track } from "./music";
import { forget, keep, kept, level, measureBuffer, SLOTS, type Own, type Slot } from "./own";
import type { Leg } from "../game/bells";
import { CLIP_SHUT, dress, IR_NAMES, Probe, rig, rooms, SOME_WALLS, spaceOfBed, SPACES, type Cast, type IrName, type Space, type Walls } from "./space";

/** The bed sits back so the places stand out of it. */
const BED = 0.7;
const STREAMED = /^(music|amb)_/;
/** Seconds before a track ends that the next one starts coming in over it. */
const OVERLAP = 4;
type Stream = { el: HTMLAudioElement; gain: GainNode; name: string };
const groups = new Map<string, string[]>();
for (const c of cues as string[]) { if (STREAMED.test(c)) continue; const g = c.replace(/\d+$/, ""); for (const k of new Set([c, g])) groups.set(k, [...(groups.get(k) ?? []), c]); }

export interface PlayOpts { gain?: number; rate?: number; vary?: number; at?: THREE.Vector3; delay?: number; muffle?: number; bus?: "world" | "ui"; /** a new sound with the same name here fades the last one out, so fast fire stays crisp */ over?: string; /** reaches you at once: no travel time, no wall in the way. For a bullet's crack as it passes you */ instant?: boolean; /** the speed of what it comes off, for a pitch that slides as it goes by */ passing?: number; /** how loud the room rings beside it, as a share of a sound `NEAR` or further off, in place of the share its distance gives. A big gun fired at your shoulder still fills the room */ ring?: number; /** how much of its own top end to lay over its first few milliseconds, for the crack of a gun going off; 1 doubles it */ crack?: number; /** where it goes while it plays */ legs?: Leg[] }

/** One sound, with everything left to chance already settled, so it can be played again exactly. */
export interface Voice { pick: string; gain: number; rate: number; delay: number; muffle: number; ui: boolean; over?: string; at?: THREE.Vector3; /** playback rate at the start and the end, for a sound that goes by. Not kept in a saved clip. */ bend?: [number, number]; /** where it goes from `at`, for a sound that moves */ legs?: Leg[]; /** the room's share beside it, set by hand. Not kept in a saved clip. */ ring?: number; /** its crack, as `PlayOpts.crack`. Not kept in a saved clip. */ crack?: number }
interface Sound { buffer: AudioBuffer; gain: number }

const limiter = (c: BaseAudioContext, at: number, ratio: number) => { const n = c.createDynamicsCompressor(); n.threshold.value = at; n.knee.value = 3; n.ratio.value = ratio; n.attack.value = 0.002; n.release.value = 0.12; return n; };
const gain = (c: BaseAudioContext, v: number) => { const n = c.createGain(); n.gain.value = v; return n; };
/** The desk everything goes through, the same for playing live and for a saved clip. */
function desk(c: BaseAudioContext) {
  // Your hits get their own limiter. Sharing one with the gun meant every shot pushed down the sound of what it hit.
  // `world` rings the room at full strength, for the places in a map. A single sound goes to `dry` and feeds the room itself, by how near it is.
  const out = limiter(c, -3, 20), under = gain(c, 1), world = gain(c, 1), dry = gain(c, 1), ui = gain(c, 1), bed = gain(c, 1), duck = c.createBiquadFilter(), room = rig(c); duck.type = "lowpass"; duck.frequency.value = 20000;
  world.connect(dry); world.connect(room.send); dry.connect(duck); room.out.connect(duck); bed.connect(duck); duck.connect(under).connect(limiter(c, -5, 14)).connect(out); ui.connect(limiter(c, -4, 14)).connect(out); return { world, dry, ui, bed, duck, under, out, room, tails: new Map<string, GainNode>() };
}
type Desk = ReturnType<typeof desk>;
const murk = (k: number) => 260 * Math.pow(20000 / 260, k);
const dip = ({ under: { gain: g } }: Desk, t: number, to: number) => { g.setTargetAtTime(to, t, 0.012); g.setTargetAtTime(1, t + 0.16, 0.14); };
/** Puts one sound through the desk, `now` being when it was asked for and `ear` where the listener is. */
function speak(c: BaseAudioContext, d: Desk, { buffer, gain: loud }: Sound, v: Voice, now: number, ear: THREE.Vector3) {
  const s = c.createBufferSource(), g = gain(c, v.gain * loud); s.buffer = buffer; s.playbackRate.value = v.rate; if (v.bend) { const t = now + v.delay, end = t + buffer.duration / v.rate; s.playbackRate.setValueAtTime(v.rate * v.bend[0], t); s.playbackRate.linearRampToValueAtTime(v.rate * v.bend[1], end); } let head: AudioNode = s;
  if (v.muffle) { const f = c.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 9000 * Math.pow(0.07, v.muffle); head.connect(f); head = f; }
  if (v.over) { d.tails.get(v.over)?.gain.setTargetAtTime(0, now + v.delay, 0.03); d.tails.set(v.over, g); }
  head.connect(g); let tail: AudioNode = g;
  if (v.crack) { const t = now + v.delay, lo = c.createBiquadFilter(), lo2 = c.createBiquadFilter(), env = gain(c, 0); lo.type = lo2.type = "highpass"; lo.frequency.value = lo2.frequency.value = 2400; env.gain.setValueAtTime(v.crack, t); env.gain.setTargetAtTime(0, t + 0.006, 0.014); head.connect(lo).connect(lo2).connect(env).connect(g); }
  if (v.at) { const p = c.createPanner(); p.panningModel = "HRTF"; p.distanceModel = "inverse"; p.refDistance = NEAR; p.rolloffFactor = 1.1; p.maxDistance = 200; p.positionX.value = v.at.x; p.positionY.value = v.at.y; p.positionZ.value = v.at.z; if (v.legs) for (const [n, axis] of [p.positionX, p.positionY, p.positionZ].entries()) { axis.setValueAtTime(v.legs[0]![n + 1]!, now + v.delay); for (const leg of v.legs) if (leg[0]) axis.linearRampToValueAtTime(leg[n + 1]!, now + v.delay + leg[0]); } g.connect(p); tail = p; }
  if (v.ui) tail.connect(d.ui); else { tail.connect(d.dry); tail.connect(gain(c, v.ring ?? ringBeside(v.at ? v.at.distanceTo(ear) : 0))).connect(d.room.send); }
  s.start(now + v.delay); return { s, tail };
}

const ir = (n: IrName) => fetch(file(`/audio/${n}.webm`)).then((r) => r.arrayBuffer());

/** What a saved clip sounds like: sounds, moments the world drops away, and how clearly you heard it, all in seconds from the start. Places are where they were from the camera. */
export interface Score { seconds: number; bed: string; voices: { t: number; v: Voice }[]; dips: { t: number; to: number }[]; clear: { t: number; k: number }[] }

/** Cues, positional voices, looping beds and streamed music. Nothing loads before the first click. */
export class Audio {
  private ctx: AudioContext | null = null; private buf = new Map<string, Sound>(); private master!: GainNode; private musicBus!: GainNode; private desk!: Desk; tap: MediaStreamAudioDestinationNode | null = null;
  private last = new Map<string, number>(); private voices = 0; /** hears every sound the game asks for */ ear: ((v: Voice) => void) | null = null; dipped: ((delay: number, to: number) => void) | null = null; /** how clearly you hear, from 0 to 1 */ clear = 1; /** the game makes no sound of its own while a clip is on */ hush = false;
  private track: Stream | null = null; private bed: Stream | null = null; /** the pool the music is dealt from, and its tracks that wouldn't load */ private list: { pool: Pool; deal: Shuffle; dead: Set<string> } | null = null;
  /** sounds this player picked to override the defaults */ readonly own = new Map<Slot, Own>();
  private vol = 0.8; private music = 0.45; private wanted: { music?: MusicId; bed?: string | null; places?: readonly Emitter[] } = {}; private places: Places | null = null;
  private space: Space = SPACES.souk; private shut = 0; private walls: Walls = SOME_WALLS; private irs = new Map<IrName, AudioBuffer>(); private asked: Promise<Map<IrName, AudioBuffer>> | null = null; private cast: Cast | null = null; private probe = new Probe();

  constructor() { void kept().then((all) => all.forEach(([slot, o]) => this.own.set(slot, o))).catch((e) => console.warn("own sounds", e)); }

  /** the player's own songs, which take the place of the built-in score while they're on */ readonly mine = new MyMusic();
  /** Applies a change to the player's music at once, whatever the score was playing. */
  remix() { if (this.wanted.music) this.playMusic(this.wanted.music); }
  /** What's playing now, and who made it when the game knows; null before the first click or while nothing plays. */
  get song(): { title: string; by?: string } | null {
    if (!this.ctx) return null; if (this.mine.active) { const n = this.mine.current; return n === null ? null : { title: n }; }
    const c = this.track && (credits as Record<string, { title: string; author: string }>)[this.track.name]; return c ? { title: c.title, by: c.author } : null;
  }
  /** Moves on to the next song now. */
  skip() { if (!this.ctx) return; if (this.mine.active) { this.mine.skip(); return; } if (!this.list || !this.track) return; this.drop(this.track, 0.4); this.track = null; this.deal(0.4); }

  private loaded: Promise<void> | null = null;
  start() { void this.ctx?.resume(); return (this.loaded ??= this.open()); }
  private async open() {
    const c = (this.ctx = new AudioContext({ latencyHint: "interactive" })), d = (this.desk = desk(c)); this.master = gain(c, this.vol); this.musicBus = gain(c, this.music); this.musicBus.connect(d.duck); d.out.connect(this.master).connect(c.destination);
    document.addEventListener("visibilitychange", () => void (document.hidden ? c.suspend() : c.resume()));
    if (this.wanted.music) this.playMusic(this.wanted.music); if (this.wanted.bed) this.playBed(this.wanted.bed); if (this.wanted.places) this.ambience(this.wanted.places); void this.furnish();
    await Promise.all((cues as string[]).filter((n) => !STREAMED.test(n)).map(async (n) => {
      const hit = SLOTS.find(({ slot }) => slot === n);
      try {
        const response = await fetch(file(`/audio/${n}.${hit ? "wav" : "webm"}`));
        const buffer = await c.decodeAudioData(await response.arrayBuffer());
        this.buf.set(n, { buffer, gain: hit ? level(measureBuffer(buffer), hit.slot) : 1 });
      } catch (e) { console.warn("cue failed", n, e); }
    }));
  }
  /** How the world rings, and what to ask about the roof and walls around you to know how much. */
  setSpace(space: Space, cast: Cast | null) { this.space = space; this.cast = cast; this.shut = 0; this.probe = new Probe(); void this.furnish(); }
  /** Back to the open, with nothing to ask. */
  outside() { this.cast = null; this.enclose(0); }
  /** Every room is loaded once, and asked for again on the next map if one didn't come. */
  private async furnish() { const c = this.ctx, space = this.space; if (!c) return; const irs = await (this.asked ??= rooms(c, ir)); if (irs.size < IR_NAMES.length) this.asked = null; this.irs = irs; if (this.space === space) dress(this.desk.room, space, this.shut, irs, c.currentTime, 0.001, this.walls); }
  /** 0 in the open to 1 closed in, by walls like `walls`, moving there over a third of a second. */
  enclose(k: number, walls = this.walls) { this.shut = k; this.walls = walls; if (this.ctx && this.irs.size) dress(this.desk.room, this.space, k, this.irs, this.ctx.currentTime, 0.35, walls); }
  get ready() { return this.buf.size > 0; }
  record() { if (!this.ctx) return null; this.tap = this.ctx.createMediaStreamDestination(); this.master.connect(this.tap); return this.tap.stream; }
  setVolume(v: number, m: number) { this.vol = v; this.music = m; if (!this.ctx) return; this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.03); if (!this.hush) this.musicBus.gain.setTargetAtTime(m, this.ctx.currentTime, 0.03); }
  /** 1 = clear, 0 = head under water. Used when hurt or dead. */
  clarity(k: number) { if (this.hush) return; this.muddy(k); }
  private muddy(k: number) { this.clear = k; if (this.ctx) this.desk.duck.frequency.setTargetAtTime(murk(k), this.ctx.currentTime, 0.06); }

  /** Pulls the world down for a moment, so what comes next stands clear of the gunshot. */
  dip(delay: number, to: number) { this.dipped?.(delay, to); if (!this.hush) this.sink(delay, to); }
  private sink(delay: number, to: number) { const c = this.ctx; if (!c) return; this.desk.under.gain.cancelScheduledValues(c.currentTime + delay); dip(this.desk, c.currentTime + delay, to); }

  async adopt(slot: Slot, f: File) { this.own.set(slot, await keep(slot, f)); }
  async disown(slot: Slot) { await forget(slot); this.own.delete(slot); }
  /** Use a single cue for each hit. Nonlethal head hits raise the marker's pitch. */
  hit(slot: Slot, delay = 0, rate = 1) { this.play(slot, { bus: "ui", delay, rate, vary: 0 }); }

  play(cue: string, o: PlayOpts = {}) {
    const list = groups.get(cue); if (!list || this.hush) return;
    let pick = list[Math.floor(Math.random() * list.length)]!; if (list.length > 1 && this.last.get(cue) === list.indexOf(pick)) pick = list[(list.indexOf(pick) + 1) % list.length]!; this.last.set(cue, list.indexOf(pick));
    let delay = o.delay ?? 0, { muffle, gain } = { muffle: o.muffle ?? 0, gain: o.gain ?? 1 };
    if (o.at && o.bus !== "ui" && !o.instant) { const d = o.at.distanceTo(this.eye); delay += travel(d); if (d > OCCLUDE_FROM && this.sees && !this.sees(this.eye, this.near.lerpVectors(o.at, this.eye, 0.3 / d))) ({ muffle, gain } = shade(muffle, gain, true)); }
    const v: Voice = { pick, gain, rate: (o.rate ?? 1) * (1 + (Math.random() - 0.5) * 2 * (o.vary ?? 0.04)), delay, muffle, ui: o.bus === "ui", over: o.over, at: o.at, ...(o.legs ? { legs: o.legs } : {}), ...(o.passing ? { bend: bend(o.passing) } : {}), ...(o.ring !== undefined ? { ring: o.ring } : {}), ...(o.crack ? { crack: o.crack } : {}) }; this.ear?.(v); this.say(v);
  }
  private sound(pick: string): Sound | undefined { const mine = this.own.get(pick as Slot); return mine ? { buffer: mine.buffer, gain: level(mine, pick as Slot) } : this.buf.get(pick); }
  private say(v: Voice) { const c = this.ctx, sound = this.sound(v.pick); if (!c || !sound || c.state !== "running" || this.voices > 56) return; const { s, tail } = speak(c, this.desk, sound, v, c.currentTime, this.eye); this.voices++; s.onended = () => { this.voices--; tail.disconnect(); }; return s; }

  // ---- clips ---------------------------------------------------------------
  private playing = new Set<AudioBufferSourceNode>();
  /** A clip has the speakers to itself, apart from the wind and so on. The music goes quiet and comes back. */
  stage(on: boolean) { if (on === this.hush) return; this.hush = on; for (const s of this.playing) s.stop(); this.playing.clear(); this.muddy(1); if (this.ctx) this.musicBus.gain.setTargetAtTime(on ? 0 : this.music, this.ctx.currentTime, on ? 0.15 : 0.6); }
  again(v: Voice) { const s = this.say(v); if (s) { this.playing.add(s); s.addEventListener("ended", () => this.playing.delete(s)); } }
  againDip(delay: number, to: number) { this.sink(delay, to); }
  againClear(k: number) { if (Math.abs(k - this.clear) > 0.01) this.muddy(k); }
  /** The whole sound of a clip at once, without the music, which has to be credited wherever it goes. */
  async mix(o: Score): Promise<AudioBuffer> {
    await this.start(); const rate = 48000, c = new OfflineAudioContext(2, Math.ceil(o.seconds * rate), rate), d = desk(c); d.out.connect(c.destination); const space = spaceOfBed(o.bed); dress(d.room, space, CLIP_SHUT, await rooms(c, ir), 0, 0.001); const bed = await fetch(file(`/audio/${o.bed}.webm`)).then((r) => r.arrayBuffer()).then((b) => c.decodeAudioData(b)).catch(() => null);
    if (bed) { const s = c.createBufferSource(); s.buffer = bed; s.loop = true; s.connect(d.bed); s.start(0, Math.min(8, bed.duration / 2)); }
    o.clear.forEach(({ t, k }, i) => { if (i) d.duck.frequency.setTargetAtTime(murk(k), t, 0.06); else d.duck.frequency.value = murk(k); }); for (const { t, to } of o.dips) dip(d, t, to); /* a clip places its sounds from the camera */ const camera = new THREE.Vector3(); for (const { t, v } of o.voices) { const s = this.sound(v.pick); if (s) speak(c, d, s, v, t, camera); } return c.startRendering();
  }
  /** whether the first point can see the second, to tell what a wall stands in front of. Set once a map is up. */ sees: ((from: THREE.Vector3, to: THREE.Vector3) => boolean) | null = null; private eye = new THREE.Vector3(); /** short of the source, so the ground under a footstep or the wall a round hit doesn't count as in the way */ private near = new THREE.Vector3();
  listen(p: THREE.Vector3, f: THREE.Vector3) {
    this.eye.copy(p);
    const l = this.ctx?.listener; if (!l) return;
    this.places?.hear([p.x, p.y, p.z]);
    if (this.cast) { const room = this.probe.tick(this.ctx!.currentTime, p, this.cast); if (room) this.enclose(room.k, room); }
    if (l.positionX) { l.positionX.value = p.x; l.positionY.value = p.y; l.positionZ.value = p.z; l.forwardX.value = f.x; l.forwardY.value = f.y; l.forwardZ.value = f.z; l.upY.value = 1; l.upZ.value = 0; }
    else { l.setPosition(p.x, p.y, p.z); l.setOrientation(f.x, f.y, f.z, 0, 1, 0); }
  }
  private stream({ name, url }: Track, bus: GainNode, fade: number, level = 1, loop = true): Stream { const c = this.ctx!, el = new window.Audio(file(url)); el.loop = loop; const g = gain(c, 0); g.gain.setTargetAtTime(level, c.currentTime, fade); c.createMediaElementSource(el).connect(g).connect(bus); void el.play().catch(() => {}); return { el, gain: g, name }; }
  private drop(t: Stream | null, fade: number) { if (!t || !this.ctx) return; t.gain.gain.cancelScheduledValues(this.ctx.currentTime); t.gain.gain.setTargetAtTime(0, this.ctx.currentTime, fade); setTimeout(() => { t.el.pause(); t.el.removeAttribute("src"); t.gain.disconnect(); }, fade * 5000); }
  /** Plays the music for a place or the menu: the player's own songs when they're on, or else a shuffle through the place's pool (`POOLS` in `./music`), each track crossfading into the next as it ends. Asking for what's already on carries on with it. */
  playMusic(id: MusicId) {
    this.wanted.music = id; if (!this.ctx) return;
    if (this.mine.active) { this.list = null; this.drop(this.track, 0.6); this.track = null; this.mine.play(this.ctx, this.musicBus, id); return; }
    this.mine.stop(); const pool = POOLS[id]; if (this.list && samePool(this.list.pool, pool)) return;
    this.list = { pool, deal: new Shuffle(pool.length), dead: new Set() }; this.drop(this.track, 0.6); this.track = null; this.deal(1.2);
  }
  /** Starts the next track in the pool, coming in over `fade`. One that won't load (offline, and never kept) is passed over from then on. */
  private deal(fade: number) {
    const list = this.list; if (!list || !this.ctx || list.dead.size >= list.pool.length) return;
    let t: Track; do t = list.pool[list.deal.next()]!; while (list.dead.has(t.name));
    const s = this.stream(t, this.musicBus, fade, 1, false), on = () => this.list === list && this.track === s;
    const next = () => { if (!on()) return; this.drop(s, 1.2); this.track = null; this.deal(1); };
    s.el.addEventListener("timeupdate", () => { if (s.el.duration - s.el.currentTime < OVERLAP) next(); });
    s.el.addEventListener("ended", next);
    s.el.addEventListener("error", () => { if (!on()) return; list.dead.add(t.name); this.drop(s, 0.05); this.track = null; this.deal(fade); });
    this.track = s;
  }
  playBed(name: string | null) { this.wanted.bed = name; if (this.away) name = null; if (!this.ctx || (this.bed?.name ?? null) === name) return; this.drop(this.bed, 0.6); this.bed = name === null ? null : this.stream({ name, url: `/audio/${name}.webm` }, this.desk.bed, 0.8, BED); }
  /** The places in this map that sound from where they are; an empty list, or none, is the flat bed alone. */
  ambience(list: readonly Emitter[]) { this.wanted.places = list; if (this.ctx) (this.places ??= new Places(this.ctx, this.desk.world)).set(this.away ? [] : list); }
  private away = false;
  /** Leaves the map's own sounds behind while you're somewhere else, like the loadout, and brings them back after. */
  leave(on: boolean) { if (on === this.away) return; this.away = on; this.playBed(this.wanted.bed ?? null); this.ambience(this.wanted.places ?? []); }
}
