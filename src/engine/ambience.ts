import { at as file } from "./files";

type V3 = readonly [number, number, number];
/** A looping recording (public/audio/place_<cue>.webm) that comes from one spot, and is heard within `radius` metres of it. */
export interface Emitter { cue: string; at: V3; radius: number; gain: number }

/** How many run at once. The loudest win, so a crowd of quiet ones never costs a loud one its place. */
export const CAP = 4;
/** One that is already running keeps going until the listener is this far out, as a multiple of its radius, so walking a border doesn't flutter it. */
export const STAY = 1.15;
/** Already running ones count this much louder when the cap is being filled. */
const KEEP = 1.25;

/** What an emitter's loudness is from `d` metres away: all of `gain` at the source, nothing at its radius. */
export const reach = (e: Emitter, d: number) => d >= e.radius ? 0 : e.gain * (1 - d / e.radius) ** 2;
const dist = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** Which emitters should be running with the listener at `p`, given which were running a moment ago. */
export function wake(list: readonly Emitter[], p: V3, on: ReadonlySet<number>, cap = CAP): Set<number> {
  const near: { i: number; rank: number }[] = [];
  list.forEach((e, i) => {
    const d = dist(e.at, p), was = on.has(i);
    if (d < e.radius * (was ? STAY : 1)) near.push({ i, rank: (reach(e, d) + 1e-6 / (1 + d)) * (was ? KEEP : 1) });
  });
  return new Set(near.sort((a, b) => b.rank - a.rank).slice(0, cap).map((n) => n.i));
}

interface Live { src: AudioBufferSourceNode; gain: GainNode; pan: PannerNode; level: number }

/** Plays a map's emitters through HRTF panners into `bus`. Recordings are decoded when first needed, and only the ones in range run. */
export class Places {
  private list: readonly Emitter[] = []; private on = new Set<number>(); private live = new Map<number, Live>(); private loading = new Set<number>(); private buffers = new Map<string, Promise<AudioBuffer | null>>(); private epoch = 0;
  constructor(private c: BaseAudioContext, private bus: AudioNode) {}

  /** Swaps in a map's emitters. Whatever ran before is let go. */
  set(list: readonly Emitter[]) { this.stop(); this.list = list; }
  stop() { this.epoch++; for (const i of [...this.live.keys()]) this.release(i); this.on.clear(); this.loading.clear(); this.buffers.clear(); }

  /** Call as the listener moves. */
  hear(p: V3) {
    if (!this.list.length) return;
    this.on = wake(this.list, p, this.on);
    for (const i of [...this.live.keys()]) if (!this.on.has(i)) this.release(i);
    for (const i of this.on) {
      const e = this.list[i]!, l = this.live.get(i);
      if (!l) { if (!this.loading.has(i)) void this.start(i); continue; }
      const level = reach(e, dist(e.at, p));
      if (Math.abs(level - l.level) > 0.004) { l.level = level; l.gain.gain.setTargetAtTime(level, this.c.currentTime, 0.2); }
    }
  }

  private async start(i: number) {
    const e = this.list[i]!, epoch = this.epoch; let b = this.buffers.get(e.cue); this.loading.add(i);
    if (!b) this.buffers.set(e.cue, (b = fetch(file(`/audio/place_${e.cue}.webm`)).then((r) => r.arrayBuffer()).then((a) => this.c.decodeAudioData(a)).catch((x) => (console.warn("ambience", e.cue, x), null))));
    const buffer = await b; if (epoch === this.epoch) this.loading.delete(i);
    if (!buffer || epoch !== this.epoch || !this.on.has(i) || this.live.has(i)) return;
    const c = this.c, src = c.createBufferSource(), gain = c.createGain(), pan = c.createPanner();
    src.buffer = buffer; src.loop = true; gain.gain.value = 0;
    // the falloff is `reach`, so the panner only places the sound
    pan.panningModel = "HRTF"; pan.distanceModel = "linear"; pan.rolloffFactor = 0; pan.positionX.value = e.at[0]; pan.positionY.value = e.at[1]; pan.positionZ.value = e.at[2];
    src.connect(gain).connect(pan).connect(this.bus); src.start(0, Math.random() * buffer.duration);
    this.live.set(i, { src, gain, pan, level: -1 });
  }

  private release(i: number) {
    const l = this.live.get(i); if (!l) return; this.live.delete(i);
    const t = this.c.currentTime; l.gain.gain.cancelScheduledValues(t); l.gain.gain.setTargetAtTime(0, t, 0.15); l.src.stop(t + 1); l.src.onended = () => { l.gain.disconnect(); l.pan.disconnect(); };
  }
}
