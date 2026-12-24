import type { Audio } from "../engine/audio";
import { format, type Format } from "../engine/formats";
import type { Look } from "../engine/overlay";
import type { Clock, Recorder } from "../engine/recorder";
import type { Kept } from "../engine/shelf";
import { Clipper, pick, type Clip, type Moment } from "./moments";
import type { Settings } from "./config";

/** How many clips a reel has and how long it runs, and how much of a match is held in memory to choose from. */
const REEL = { most: 5, seconds: 45 }, HELD = { most: 8, seconds: 60 };
/** A wall jump still counts for a kill this many seconds later, but only this many after you land. */
const FLIGHT = 2.5, LANDED = 0.6;
/** Milliseconds it may take to lift one picture off the canvas. Some browsers fetch it back from the graphics card and need fifty, which no match could hide. */
const LIFT = 4;

/** Notices when filming is more than this machine has room for. Slow frames only count once they've gone on for a while: 4 seconds if it's bad, 8 if it's only a little. */
export class Strain {
  private t = 0; private n = 0; private lost = 0; private warm = 0; private poor = false;
  /** @param fair the frame rate it manages when it isn't filming */ constructor(private fair = 60) {}
  /** Call every frame. True means stop. `dropped` counts frames the encoder never got to. */
  slow(dt: number, dropped: number) {
    // everything stutters while a match is still loading its shaders, and one long hitch is somebody else's fault
    if ((this.warm += Math.min(dt, 0.1)) < 4 || dt > 0.25) { this.lost = dropped; return false; } this.t += dt; this.n++; if (this.t < 4) return false;
    const fps = this.n / this.t, missed = (dropped - this.lost) / this.t; this.t = this.n = 0; this.lost = dropped; const was = this.poor; this.poor = fps < this.fair * 0.9; return fps < this.fair * 0.75 || (was && this.poor) || missed > 8;
  }
}

export interface Cut extends Clip { seconds: number; bytes: number; when: number; map: string; /** a playable file, once it's written */ file: Blob | null }

/** Films a match, keeps the good parts and hands them over at the end. Without a browser that can do it, nothing here does anything. */
export class Reel {
  /** the best of this match so far, in the order they happened */ clips: Cut[] = []; /** something about them changed */ onChange: () => void = () => {};
  /** what this browser films with. Undefined until it has answered, then null if it can't */ kind: Format | null | undefined; /** why it stopped for this match, if it did */ gave: string | null = null; /** this browser is too slow at it to try again until the page is reloaded */ dear = false;
  private rec: Recorder | null = null; private clock: Clock | null = null; private clipper: Clipper | null = null; private strain = new Strain(); /** the best second of frames so far without filming, up to the 60 the game aims for */ private fair = 0; private lull = { from: 0, n: 0 }; private map = ""; private match = 0; /** how it stands: filming, seeing out the last clip before a break or the end, or waiting for play */ private at: "off" | "play" | "closing" | "rest" = "off"; private last = false; private idle = true; private asked = new Map<string, Clip>();
  private now = 0; private waiting: Omit<Moment, "at">[] = []; private hops = 0; private hopAt = -9; private landAt = 0; private mark: Look["hit"] = null; private kills: Look["kills"] = []; private title: Look["caption"] = null; private writing: Promise<void> | null = null;
  private trial: { kind: Format; took: number[] } | null = null;
  constructor(private audio: Audio, private settings: Settings) {}
  async probe() { const k = await format().catch(() => null); if (k) this.trial = { kind: k, took: [] }; else this.known(null); }
  /** Tries a few pictures of the menu, so a browser that's slow at it is found out before you play. */
  private taste(canvas: HTMLCanvasElement) {
    const { kind, took } = this.trial!, was = performance.now(); try { new VideoFrame(canvas, { timestamp: 0, alpha: "discard" }).close(); } catch { this.known(null); return; }
    took.push(performance.now() - was); if (took.length === 15) this.known(took.sort((a, b) => a - b)[7]! < LIFT ? kind : null);
  }
  private known(kind: Format | null) { this.trial = null; this.kind = kind; this.onChange(); if (kind && this.settings.clips) setTimeout(() => void this.recorder().then((r) => { if (!this.on) r.warm(); }).catch(() => {}), 1500); }
  private async recorder() { const { Recorder } = await import("../engine/recorder"); return (this.rec ??= new Recorder(this.kind!)); }
  private get on() { return this.at !== "off"; }
  /** Whether it wants to see the next frame. */
  get filming() { return this.at === "play" || this.at === "closing" || !!this.trial; }
  /** What filming costs, for `tools/reel.ts`. */
  get cost() { return { at: this.at, bytes: this.rec?.bytes ?? 0, dropped: this.rec?.dropped ?? 0, filmed: this.rec?.filmed ?? 0, price: this.rec?.price ?? 0, gave: this.gave }; }

  /** A match is starting. The last one's clips are put away first, however quickly you went again, and then they go. */
  begin(map: string) {
    this.leave(); const match = this.match; this.gave = null; this.strain = new Strain(this.fair || 60); this.fresh(); this.idle = false;
    void (async () => {
      for (let i = 0; i < 40 && this.asked.size; i++) await new Promise((r) => setTimeout(r, 50)); await this.write(); if (match !== this.match) return; this.clips = []; this.asked.clear(); this.map = map; if (!this.settings.clips || !this.kind || this.dear) return;
      const { Clock } = await import("../engine/recorder"), rec = await this.recorder(); if (match !== this.match) return;
      rec.onBroke = (why) => this.quit(why); rec.onCut = (id, cut) => this.made(id, cut); await rec.begin(this.audio); if (match !== this.match) return;
      this.clock = new Clock(); this.clipper = new Clipper((c) => { this.asked.set(c.id, c); rec.cut(c.id, c.from, c.to); }, crypto.randomUUID()); this.at = this.idle ? "rest" : "play";
    })().catch((e) => this.quit(String(e)));
  }
  private fresh() { this.waiting = []; this.kills = []; this.mark = this.title = null; this.hops = 0; this.hopAt = -9; }
  /** Stops for the rest of this match without a word. What's already cut stays. */
  private quit(why: string) { if (this.gave) return; this.gave = why; this.drop(); console.info("highlights off for this match:", why); }
  private drop() { if (this.on) { this.clipper!.stop(this.now); this.rec!.end(); this.audio.untape(); } this.at = "off"; this.clipper = null; }

  // ---- what you did -------------------------------------------------------
  /** `fresh` when it wasn't the wall you'd just used. */
  hop(fresh: boolean) { if (!this.on) return; if (this.landAt > this.hopAt) this.hops = 0; this.hopAt = this.now; if (fresh || !this.hops) this.waiting.push({ hops: ++this.hops }); }
  land() { this.landAt = this.now; }
  kill(kill: NonNullable<Moment["kill"]>, whom: string) {
    if (!this.on) return; const flying = this.now - this.hopAt < FLIGHT && (this.landAt < this.hopAt || this.now - this.landAt < LANDED); this.waiting.push({ hops: flying ? this.hops : 0, kill });
    this.kills.push({ at: this.now, who: this.settings.name.trim() || "You", gun: kill.weapon, whom, head: kill.zone === "head" }); if (this.kills.length > 5) this.kills.shift();
  }
  hit(head: boolean, kill: boolean) { this.mark = { at: this.now, head, kill }; }
  /** Your last kill won it. */
  won() { this.flush(); this.clipper?.won(); }
  private flush() { for (const m of this.waiting) this.clipper?.add({ ...m, at: this.now }); this.waiting = []; }

  // ---- filming ------------------------------------------------------------
  /** Call at the start of a frame, so whatever happens in it is stamped with the time it's drawn at. */
  tick() {
    if (!this.on) { const l = this.lull, t = performance.now() / 1000 - l.from; if (t < 1) l.n++; else { if (t < 1.5) this.fair = Math.min(60, Math.max(this.fair, l.n / t)); this.lull = { from: performance.now() / 1000, n: 1 }; } return; }
    const { at, broke } = this.clock!.at(performance.now() / 1000, this.audio.time); if (broke) { this.clipper!.stop(this.now); this.rec!.pause(); this.fresh(); this.landAt = at; } this.now = at;
  }
  /** Call right after the frame is drawn. `seen` is false when it shows something other than the match, and `growing` while a chain of kills can still go on. */
  film(canvas: HTMLCanvasElement, dt: number, seen: boolean, growing: boolean, look: Pick<Look, "gap" | "cross" | "dot" | "scope" | "x" | "y" | "sight" | "red">) {
    if (this.trial) { this.taste(canvas); return; } if (!this.on || this.at === "rest") return; if (!this.settings.clips) { this.quit("turned off"); return; } const { rec, clipper: c, now } = this; if (!seen) { this.settle(); return; } this.flush();
    if (this.at === "closing") { if (c!.finish(now)) { this.rest(); return; } }
    else { c!.tick(now, growing); if (this.strain.slow(dt, rec!.dropped) || rec!.costly) { this.dear = rec!.costly; this.quit("this machine is busy enough"); return; } }
    const text = c!.caption(now), t = this.title; if (text && (text !== t?.text || t.gone)) this.title = { text, at: now }; else if (!text && t && !t.gone) this.title = { ...t, gone: now }; if (!rec!.due(now)) return;
    this.kills = this.kills.filter((k) => now - k.at < 4); try { rec!.film(canvas, now, { ...look, hit: this.mark, kills: this.kills, caption: this.title }, c!.since ?? now - 5); } catch (e) { this.quit(String(e)); }
  }
  /** Whether a clip worth keeping still has some seconds to go. */
  get rolling() { if (!this.on) return false; this.flush(); return this.clipper!.caption(this.now) !== ""; }
  /** Whether there's a reel, or about to be. */
  get coming() { return this.clips.length > 0 || this.asked.size > 0 || this.rolling; }
  /** No more play for now, or in this match at all if `last`. A clip that's under way gets its last second, and then the best are made ready to watch. */
  finish(last: boolean) { this.idle = true; this.last = last; if (this.on) { if (this.rolling) this.at = "closing"; else this.settle(); } void this.write(); }
  /** Cuts whatever there is, as it is. */
  private settle() { this.clipper!.stop(this.now); this.rest(); }
  private rest() { if (this.last) this.drop(); else { this.at = "rest"; this.rec!.pause(); } void this.write(); }
  /** Play goes on after a break. Nothing before the break can be joined to what comes after. */
  carryOn() { this.idle = false; if (!this.on) return; if (this.at === "closing") { this.clipper!.stop(this.now); this.rec!.pause(); } this.fresh(); this.at = "play"; }
  /** Off to the menu: whatever there is will have to do. */
  leave() { this.match++; this.idle = true; this.flush(); this.drop(); void this.write(); }

  // ---- afterwards ---------------------------------------------------------
  private made(id: string, cut: { seconds: number; bytes: number } | null) {
    const c = this.asked.get(id); this.asked.delete(id); if (!c || !cut) { this.onChange(); return; } this.clips = pick([...this.clips, { ...c, ...cut, when: Date.now(), map: this.map, file: null }], HELD.most, HELD.seconds); this.rec!.keep([...this.clips.map((k) => k.id), ...this.asked.keys()]);
    void this.write(); this.onChange();
  }
  /** The few worth showing. */
  get best() { return pick(this.clips, REEL.most, REEL.seconds); }
  /** Writes the best clips out as files and puts them away, unless there's a match being filmed to slow down. */
  private write() { if (this.rec) return (this.writing ??= (async () => { for (let c; (c = this.best.find((k) => !k.file)) && (this.idle || !this.on); ) { const file = await this.rec!.write([c.id]); if (!file) { this.clips = this.clips.filter((k) => k !== c); this.onChange(); continue; } c.file = file; this.onChange(); await this.keep(c, file).catch((e) => console.warn("highlights", e)); } })().finally(() => { this.writing = null; })); }
  private async keep(c: Cut, file: Blob) { const { id, caption, kind, worth, seconds, when, map } = c, k: Kept = { id, caption, kind, worth, seconds, when, map, bytes: file.size, file }; await (await import("../engine/shelf")).put(k); }
  /** The whole reel as one file. */
  whole() { return this.rec?.write(this.best.map((c) => c.id)) ?? Promise.resolve(null); }
}
