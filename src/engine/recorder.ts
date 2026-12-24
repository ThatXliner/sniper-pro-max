import font from "@fontsource-variable/archivo/files/archivo-latin-standard-normal.woff2?url";
import type { Audio } from "./audio";
import { FILM, type Format } from "./formats";
import type { Look } from "./overlay";
import type { Ask, Tell } from "./tape.worker";

/** Milliseconds the page may spend on each frame it hands over, on average, before that's too much. */
const COSTLY = 2.5;
/** Puts pictures on the sound's clock, so the two can't drift apart however long you play. */
export class Clock {
  private off: number | null = null;
  /** @param now the page's time in seconds. @param heard how much sound has been made, or null when there is none. `broke` means time jumped, as it does when a tab was hidden. */
  at(now: number, heard: number | null) {
    const off = heard === null ? 0 : heard - now, broke = this.off !== null && Math.abs(off - this.off) > 0.12;
    // the sound's clock moves in little steps, so ease toward it instead of copying them into the picture
    this.off = this.off === null || broke ? off : this.off + (off - this.off) * 0.03; return { at: now + this.off, broke };
  }
}

/** Films the game's canvas. Everything slow happens in the worker: drawing over the picture, encoding, cutting and writing files. */
export class Recorder {
  /** called with a clip's length once it's safely cut, or null if it couldn't be */ onCut: (id: string, cut: { seconds: number; bytes: number } | null) => void = () => {}; onBroke: (why: string) => void = () => {};
  /** frames the encoder had no time for, and the bytes it's all holding */ dropped = 0; bytes = 0; filmed = 0; private cost = 0; private next = 0;
  private worker = new Worker(new URL("./tape.worker.ts", import.meta.url), { type: "module" }); private jobs = new Map<number, (file: Blob | null) => void>(); private job = 0;
  constructor(readonly format: Format) {
    this.worker.onmessage = ({ data: m }: MessageEvent<Tell>) => { if (m.t === "cut") this.onCut(m.id, m); else if (m.t === "lost") this.onCut(m.id, null); else if (m.t === "wrote") { this.jobs.get(m.job)?.(m.file); this.jobs.delete(m.job); } else if (m.t === "state") { this.dropped = m.dropped; this.bytes = m.bytes; } else this.onBroke(m.why); };
    this.worker.onerror = (e) => this.onBroke(e.message);
  }
  private ask(m: Ask, move: Transferable[] = []) { this.worker.postMessage(m, move); }
  warm() { this.ask({ t: "warm", format: this.format }); }
  async begin(audio: Audio) { const { port1, port2 } = new MessageChannel(), rate = await audio.tape(port1); this.dropped = this.filmed = this.cost = this.next = 0; this.ask({ t: "begin", format: this.format, rate, font: new URL(font, location.href).href, ear: port2 }, [port2]); }
  /** Whether it's time for another frame. */
  due(at: number) { if (at < this.next - 0.004) return false; this.next = Math.max(this.next + 1 / FILM.rate, at - 0.5 / FILM.rate); return true; }
  /** Takes the canvas as it is now. Call it right after drawing, or there's nothing there to take. */
  film(canvas: HTMLCanvasElement, at: number, look: Look, since: number) {
    const t = performance.now(), frame = new VideoFrame(canvas, { timestamp: Math.round(at * 1e6), alpha: "discard" }); this.ask({ t: "frame", frame, at, look, since }, [frame]);
    this.filmed++; /* one hitch says nothing, so it only counts for so much */ this.cost += (Math.min(50, performance.now() - t) - this.cost) * 0.05;
  }
  get costly() { return this.cost > (this.filmed > 60 ? COSTLY : COSTLY * 4); }
  /** milliseconds of the page's time each frame takes */ get price() { return this.cost; }
  cut(id: string, from: number, to: number) { this.ask({ t: "cut", id, from, to }); }
  keep(ids: string[]) { this.ask({ t: "keep", ids }); }
  /** Finishes what's been asked for and forgets the rest, because what comes next won't follow on. */
  pause() { this.next = 0; this.ask({ t: "pause" }); }
  end() { this.next = 0; this.bytes = 0; this.ask({ t: "end" }); }
  write(ids: string[]) { return new Promise<Blob | null>((done) => { this.jobs.set(++this.job, done); this.ask({ t: "write", job: this.job, ids }); }); }
}
