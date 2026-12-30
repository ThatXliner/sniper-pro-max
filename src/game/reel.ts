import type { Audio } from "../engine/audio";
import type { Bot } from "./bots";
import type { Settings } from "./config";
import { Clipper, judge, pick, type Clip, type Moment } from "./moments";
import type { Rig } from "./rig";
import { FORMAT, REACH, Tape, type Me, type Roll } from "./tape";

/** How many clips a reel has and how long it runs, and how much of a match is held in memory to choose from. */
const REEL = { most: 5, seconds: 45 }, HELD = { most: 8, seconds: 80 };
/** A wall jump still counts for a kill this many seconds later, but only this many after you land. */
const FLIGHT = 2.5, LANDED = 0.6;
/** The longest recording you can make yourself, and how far back the other key reaches, in seconds. */
export const LONGEST_TAKE = 120, BACK = 20;
/** Anything shorter was a slip of the finger. */
const SLIP = 1;

export interface Cut extends Clip { when: number; map: string; /** you recorded it yourself */ mine: boolean; roll: Roll }

/** Keeps the good parts of a match, and whatever you ask it to. Nothing here draws: a clip is what happened, and `replay.ts` plays it. */
export class Reel {
  readonly tape: Tape; /** the best of this match so far, in the order they happened, and then what you recorded */ clips: Cut[] = []; takes: Cut[] = []; /** something about them changed */ onChange: () => void = () => {}; /** a short line for the screen */ onSay: (text: string) => void = () => {}; /** what went wrong putting something away, if anything did */ trouble = "";
  private clipper: Clipper | null = null; private map = ""; private shape = 0; private match = 0; private made = 0; private playing = false; private picks = true; private since: number | null = null; private all: Moment[] = []; private stored = new Set<Cut>(); private writing: Promise<void> | null = null;
  private waiting: Omit<Moment, "at">[] = []; private hops = 0; private hopAt = -9; private landAt = 0;
  constructor(audio: Audio, private settings: Settings, rigs: () => readonly Rig[]) { this.tape = new Tape(rigs); audio.ear = (v) => { if (this.playing) this.tape.heard(v); }; audio.dipped = (delay, to) => { if (this.playing) this.tape.note("dip", delay, to); }; }
  private get now() { return this.tape.now; }

  /** A match is starting. The last one's clips are put away first, however quickly you went again. */
  begin(map: string, shape: number, /** look for good moments, and not only what's asked for */ picks = true) { this.leave(); this.picks = picks; const old = [...this.clips, ...this.takes]; void this.write(old); this.clips = []; this.takes = []; this.stored.clear(); this.trouble = ""; this.map = map; this.shape = shape; this.fresh(); this.match = Date.now(); this.made = 0; this.playing = true; this.onChange(); }
  /** Nothing before this can be joined to what comes after. */
  private fresh() { this.waiting = []; this.all = []; this.hops = 0; this.hopAt = -9; this.tape.begin(); this.clipper = new Clipper((c) => this.cut(c)); }
  /** Call at the start of a frame of play, before anything happens in it. */
  tick(dt: number) { this.tape.tick(dt); }
  /** Call once that frame is drawn. `growing` while a chain of kills can still go on. */
  frame(me: Omit<Me, "t">, bots: readonly Bot[], growing: boolean) {
    this.tape.frame(me); this.tape.others(bots); this.flush(); this.clipper!.tick(this.now, growing);
    if (this.since !== null && this.now - this.since >= LONGEST_TAKE) { this.stop(); this.onSay(`Recording stopped at ${LONGEST_TAKE / 60} minutes, the longest it goes. It's in Highlights`); }
  }

  // ---- what you did -------------------------------------------------------
  /** `fresh` when it wasn't the wall you'd just used. */
  hop(fresh: boolean) { if (this.landAt > this.hopAt) this.hops = 0; this.hopAt = this.now; if (fresh || !this.hops) this.waiting.push({ hops: ++this.hops }); }
  land() { this.landAt = this.now; }
  kill(kill: NonNullable<Moment["kill"]>) { const flying = this.now - this.hopAt < FLIGHT && (this.landAt < this.hopAt || this.now - this.landAt < LANDED); this.waiting.push({ hops: flying ? this.hops : 0, kill }); }
  /** Your last kill won it. */
  won() { this.flush(); this.clipper?.won(); }
  private flush() { for (const w of this.waiting) { const m = { ...w, at: this.now }; this.all.push(m); if (this.picks && (this.settings.clips || this.settings.showClips)) this.clipper!.add(m); } this.waiting = []; }

  // ---- recording by hand --------------------------------------------------
  /** Seconds you've been recording, or null when you aren't. */
  get taking() { return this.since === null ? null : this.now - this.since; }
  /** The record key: once to start, again to stop. */
  record() { if (!this.playing) return; if (this.since === null) { this.since = this.tape.hold = this.now; return; } this.stop(); this.onSay("Recording kept. It's in Highlights"); }
  /** The other key: keeps what you just did. */
  keep() { if (!this.playing) return; const long = Math.min(BACK, this.now - this.tape.since); if (long < SLIP) return; this.take(this.now - long, this.now); this.onSay(`Kept the last ${Math.round(long)} seconds. They're in Highlights`); }
  private stop() { const from = this.since; this.since = this.tape.hold = null; if (from !== null && this.now - from >= SLIP) this.take(from, this.now); }
  private take(from: number, to: number) { const did = this.all.filter((m) => m.at >= from && m.at <= to), { caption, kind } = judge(did), c = this.roll({ id: "", from, to, worth: 0, kind, caption: caption || "On the move" }, true); if (c) { this.takes.push(c); this.onChange(); } }

  // ---- cutting ------------------------------------------------------------
  private roll(c: Clip, mine: boolean): Cut | null { const at = this.tape.cut(c.from, c.to); if (!at) return null; return { ...c, from: at.from, id: `${this.match.toString(36)}-${++this.made}`, mine, when: Date.now(), map: this.map, roll: { map: this.map, shape: this.shape, format: FORMAT, who: this.settings.name.trim() || "You", ...at } }; }
  private cut(c: Clip) { const k = this.roll(c, false); if (!k) return; this.clips = pick([...this.clips, k], HELD.most, HELD.seconds); this.onChange(); }
  /** Whether a clip worth keeping still has some seconds to go. */
  get rolling() { this.flush(); return !!this.clipper?.caption(this.now); }
  /** Play has stopped, for a moment or for good. `lost` when it can't be picked up where it was, as in a live match, which goes on without you. */
  rest(lost: boolean) { if (!this.playing) { /* you paused, and now you've left from there */ if (lost && this.since !== null) { this.stop(); void this.write(); this.onChange(); } return; } this.flush(); this.clipper!.stop(this.now); if (lost) this.stop(); this.playing = false; this.tape.stop(); void this.write(); this.onChange(); }
  carryOn(lost: boolean) { if (lost) this.fresh(); else this.tape.resume(); this.playing = true; }
  leave() { this.rest(true); }

  // ---- afterwards ---------------------------------------------------------
  /** The few worth showing, with your own after them. */
  get best() { return [...pick(this.clips, REEL.most, REEL.seconds), ...this.takes]; }
  /** Once everything there is has been put away. */
  get written() { return this.writing ?? Promise.resolve(); }
  /** Puts clips away: yours always, and the game's picks if you want those kept. Only between matches or on a break, since it takes a few milliseconds nobody should notice. */
  private write(all: readonly Cut[] = this.best) {
    return (this.writing = (this.writing ?? Promise.resolve()).then(async () => {
      for (const c of all) { if (this.stored.has(c) || !(c.mine || this.settings.clips)) continue; this.stored.add(c); const { put, NO_ROOM } = await import("../engine/shelf"); try { if (!(await put(c))) { this.trouble = NO_ROOM; this.onChange(); } } catch (e) { console.warn("highlights", e); if (c.mine) { this.trouble = "This browser won't keep files, so your recording goes when you leave this page"; this.onChange(); } } }
    }));
  }
  /** What recording holds in memory, for `tools/reel.ts`. */
  get cost() { return { buffer: this.tape.bytes, reach: REACH, clips: this.clips.length + this.takes.length }; }
}
