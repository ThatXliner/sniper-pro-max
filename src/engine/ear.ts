/** Listening to the player's songs in the browser: a light measure of every song, and the sound model for those who turn it on. Nothing here sends a song anywhere. */
import { listen, intensity, type Prompts } from "./vibe";

import { EAR_MODEL, type FromEar, type ToEar } from "./earmodel";

/** Songs past this many bytes aren't decoded whole; they stay unmeasured. */
const HUGE = 250e6;
async function mono(blob: Blob, rate: number) {
  if (blob.size > HUGE) throw new Error("too big to listen to");
  const b = await new OfflineAudioContext(1, 1, rate).decodeAudioData(await blob.arrayBuffer()), out = new Float32Array(b.length);
  for (let c = 0; c < b.numberOfChannels; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) out[i]! += d[i]! / b.numberOfChannels; }
  return out;
}
const breathe = () => new Promise((ok) => setTimeout(ok, 0));

/** How intense a song is, 0 to 1, from up to 90 s of its middle at 12 kHz. */
export async function measure(blob: Blob) {
  const rate = 12000, x = await mono(blob, rate); await breathe();
  const keep = 90 * rate, from = Math.max(0, Math.floor((x.length - keep) / 2));
  return intensity(listen(x.subarray(from, from + keep), rate));
}

/** Three 10 s clips from the middle of a song, at the model's 48 kHz. Long files are decoded at half that and doubled back up, to keep the memory down. */
async function clips(blob: Blob) {
  const rate = blob.size < 20e6 ? 48000 : 24000, x = await mono(blob, rate), len = 10 * rate;
  const up = (c: Float32Array) => { if (rate === 48000) return c; const u = new Float32Array(c.length * 2); for (let i = 0; i < c.length; i++) { u[2 * i] = c[i]!; u[2 * i + 1] = (c[i]! + (c[i + 1] ?? c[i]!)) / 2; } return u; };
  if (x.length <= len) return [up(x)];
  return [0.35, 0.5, 0.65].map((at) => { const from = Math.max(0, Math.min(x.length - len, Math.floor(x.length * at - len / 2))); return up(x.slice(from, from + len)); });
}

/** The words for every map, as the model reads them. A chunk of its own, fetched only with smarter matching on. */
export async function prompts(): Promise<Prompts> {
  const { default: p } = await import("./prompts.json"); if (p.model !== EAR_MODEL) throw new Error("prompts are for another model");
  return Object.fromEntries(Object.entries(p.prompts).map(([k, v]) => [k, Float32Array.from(v)]));
}

/** The sound model, running in its own worker. */
export class Ear {
  private worker = new Worker(new URL("./ear.worker.ts", import.meta.url), { type: "module" });
  private waiting = new Map<number, { ok: (v: Float32Array) => void; no: (e: Error) => void }>();
  private constructor() {}
  /** Downloads the model, or loads it from what's kept, telling `progress` how far along it is. */
  static open(progress: (share: number) => void) {
    const ear = new Ear();
    return new Promise<Ear>((ok, no) => {
      ear.worker.onerror = (e) => { no(new Error(e.message)); ear.close(); };
      ear.worker.onmessage = ({ data: m }: MessageEvent<FromEar>) => {
        if (m.kind === "progress") progress(m.share);
        else if (m.kind === "ready") { ear.worker.onmessage = ({ data }: MessageEvent<FromEar>) => ear.told(data); ok(ear); }
        else if (m.kind === "failed") { no(new Error(m.why)); ear.close(); }
      };
      ear.worker.postMessage({ kind: "load" } satisfies ToEar);
    });
  }
  private told(m: FromEar) {
    if (m.kind !== "heard" && m.kind !== "failed") return; const w = m.id === undefined ? undefined : this.waiting.get(m.id); if (!w) return; this.waiting.delete(m.id!);
    if (m.kind === "heard") w.ok(m.sound); else w.no(new Error(m.why));
  }
  /** What the model makes of a song, unit length. */
  async hear(id: number, blob: Blob) {
    const c = await clips(blob);
    return new Promise<Float32Array>((ok, no) => { this.waiting.set(id, { ok, no }); this.worker.postMessage({ kind: "hear", id, clips: c } satisfies ToEar, c.map((x) => x.buffer)); });
  }
  close() { this.worker.terminate(); for (const w of this.waiting.values()) w.no(new Error("closed")); this.waiting.clear(); }
}
