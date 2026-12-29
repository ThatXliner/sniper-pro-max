import * as THREE from "three";
import type { Score } from "../engine/audio";
import { draw } from "../engine/overlay";
import { turns } from "../engine/rehearse";
import { SIZE, save, type Part } from "../engine/save";
import { cardOf } from "../world/catalogue";
import type { Film } from "./director";
import type { Game } from "./game";
import type { Clip } from "./moments";
import { Replay, type View } from "./replay";
import { soundNames, type Roll, type Story } from "./tape";

/** A clip that can be put on. `from` and `to` are the part of it you want. */
export interface Showing extends Pick<Clip, "id" | "caption" | "kind" | "from" | "to"> { map: string; mine: boolean; roll: () => Promise<Roll> }
interface Prepared { story: Story; film: Film }
/** What looks best from outside. Anything else is about what you saw. */
const OUTSIDE = new Set(["", "wall jump", "multi", "air", "slide", "firework", "ramrod", "silly", "blast", "collateral"]);
const RATE = 60, /** as sharp as a clip on the page gets */ MOST = 1920;
/** Sounds that have to name who recorded them wherever they go. */
const CREDIT: [RegExp, string][] = [[/^(shot_musket|flint|frizzen|cock)$/, "Musket sounds remixed from recordings by aaronsiler and J8054 (freesound.org), CC BY 4.0"], [/^(firework_burst|shot_firework)$/, "Firework sounds remixed from \"Fireworks, Crackle, A\" by InspectorJ, CC BY 4.0, and \"Fireworks Rocket\" by Iwan Gabovitch (qubodup), CC BY 3.0 (freesound.org)"], [/^bell_temple$/, "Bell remixed from \"Sacred Bell at Byodo-In Temple 2\" by Filmscore (Imperial Pictures, freesound.org), CC BY 4.0"]];

/** Puts clips on a canvas of their own, drawn by the game itself while it has nothing else to draw. */
export class Theatre {
  readonly canvas = document.createElement("canvas"); playing = false; /** something moved on: the time, the clip, or whether it's playing */ onTick: () => void = () => {}; onEnd: () => void = () => {};
  private c = this.canvas.getContext("2d", { alpha: false })!; private replay: Replay | null = null; private still = document.createElement("canvas"); private times: number[] = []; private at = 0; private on: Showing | null = null; private open = false; private stale = true; private turn = 0; private line: Promise<unknown> = Promise.resolve(); private views = new Map<string, View>();
  private prepared: Prepared | null = null;
  constructor(private game: Game) { this.canvas.className = "screen"; this.canvas.width = 1280; this.canvas.height = 720; this.still.className = "still"; }

  get now() { return this.on; }
  get view(): View { return this.replay?.view ?? "eyes"; }
  /** Seconds in, and seconds in all, as they pass on the screen. */
  get time() { return { at: this.at / RATE, long: Math.max(0, this.times.length - 1) / RATE }; }
  /** The moment of the match that's on. */
  get moment() { return this.times[Math.min(this.times.length - 1, Math.floor(this.at))] ?? 0; }

  /** Holds the last picture of the game behind the page, since the canvas it was on is needed. */
  private raise() {
    if (this.open) return; const { game } = this, v = game.pipe.renderer.domElement, s = this.still; this.open = true; game.pipe.render(game.scene, game.cam, game.cam.position); s.width = v.width; s.height = v.height; s.getContext("2d")!.drawImage(v, 0, 0); v.after(s); game.show = (dt) => this.tick(dt); game.audio.stage(true);
  }
  /** Why a clip from another map can't go on right now, if it can't. */
  barred(c: Showing) { const g = this.game; return c.map === g.world?.def.id || (!g.live && g.phase !== "paused") ? "" : `That one's on ${cardOf(c.map)?.name}. Leave the match to watch it`; }
  /** Gets the clip ready on the stage. Everything waits its turn, so quick clicks can't mix two clips up. */
  private ready(c: Showing, view: View | undefined, still: () => boolean, source?: Roll | Prepared): Promise<boolean> {
    const go = async () => {
      if (!still()) return false; const g = this.game; if (!g.has(c.map)) { this.drop(); await g.load(c.map); if (!still()) return false; } const turn = turns(0); this.raise(); await turn(); if (!still()) return false; if (this.replay?.world !== g.world) { this.drop(); this.replay = await Replay.on(g.world!, g.pipe); this.replay.onSound = (v) => g.audio.again(v); this.replay.onDip = (delay, to) => g.audio.againDip(delay, to); } if (!still()) return false;
      const r = this.replay!, cached = this.on === c && this.prepared ? this.prepared : source;
      const prepared = cached && "story" in cached ? cached : undefined;
      const roll = prepared?.story.roll ?? (cached && "pieces" in cached ? cached : await c.roll());
      if (!still()) return false;
      const story = roll.shape === r.world.stamp && (prepared?.story ?? Replay.inspect(roll, r.world.stamp));
      if (!story) throw new Gone();
      await turn(); if (!still()) return false;
      if (!r.group.parent) g.scene.add(r.group);
      if (!prepared || r.story !== story || r.film !== prepared.film) await r.load(story, prepared?.film);
      if (!still()) return false;
      r.view = view ?? this.views.get(c.id) ?? (OUTSIDE.has(c.kind) || r.film.grand ? "film" : "eyes");
      const times = r.frames(c.from, c.to, RATE); await r.arrive(times[0] ?? 0, still); if (!still()) return false;
      this.times = times; this.on = c; this.prepared = { story, film: r.film };
      return true;
    }; const p = this.line.then(go); this.line = p.catch(() => {}); return p;
  }

  /** Puts a clip on. False if something else was asked for before it was ready. */
  async play(c: Showing, view?: View, prepared?: Prepared): Promise<boolean> { const mine = ++this.turn; this.playing = false; if (!(await this.ready(c, view, () => mine === this.turn, prepared))) return false; this.cue(0); this.playing = true; this.onTick(); return true; }
  /** Goes to a frame. */
  private go(n: number) { this.cue(n); this.replay!.seek(this.times[Math.floor(n)] ?? 0); }
  /** Everything about being at a frame but the replay getting there. */
  private cue(n: number) { this.game.audio.stage(false); this.game.audio.stage(true); this.at = n; this.stale = true; }
  toggle() { if (!this.on) return; if (!this.playing && this.at >= this.times.length - 1) this.go(0); this.playing = !this.playing; this.onTick(); }
  /** Goes to a share of the way through. */
  seek(k: number) { if (this.on) { this.go(k * (this.times.length - 1)); this.onTick(); } }
  /** Shows the same moment the other way. */
  look(view: View) { const r = this.replay, c = this.on; if (!r || !c || r.view === view) return; const t = this.moment; r.view = view; this.views.set(c.id, view); this.times = r.frames(c.from, c.to, RATE); this.go(Math.max(0, this.times.findIndex((q) => q >= t))); this.onTick(); }
  /** Shows only this much of it. */
  trim(from: number, to: number) { const c = this.on; if (!c) return; c.from = from; c.to = to; this.times = this.replay!.frames(from, to, RATE); this.go(0); this.onTick(); }

  private tick(dt: number) {
    const r = this.replay; if (this.saving || !r || !this.on) return; const el = this.canvas, w = Math.min(MOST, Math.round((el.clientWidth || 640) * Math.min(2, devicePixelRatio))) & ~1, h = Math.round((w * 9) / 16) & ~1; if (el.width !== w || el.height !== h) { el.width = w; el.height = h; this.stale = true; } let over = false;
    if (this.playing) { this.at += dt * RATE; const last = this.times.length - 1; if (this.at >= last) { this.at = last; this.playing = false; over = true; } const i = Math.floor(this.at), a = this.times[i]!, b = this.times[i + 1] ?? a; r.advance(a + (b - a) * (this.at - i)); this.stale = true; }
    if (!this.stale) return; this.stale = false; this.paint(); const { audio } = this.game; audio.againClear(r.clear); audio.listen(r.cam.position, r.cam.getWorldDirection(new THREE.Vector3())); this.onTick(); if (over) this.onEnd();
  }
  /** Draws the moment it's at, with the captions over it. */
  private paint() { const { game, canvas: { width: w, height: h }, c, on } = this, r = this.replay!; game.pipe.fixed = { w, h }; r.draw(w / h, game.actors); c.drawImage(game.pipe.renderer.domElement, 0, 0, w, h); draw(c, w, h, r.over(on!.mine ? "" : on!.caption, on!.to), r.t); }

  /** Gives the game its canvas back. */
  stop() { this.turn++; this.saving?.abort(); this.playing = false; this.on = this.prepared = null; if (!this.open) return; this.open = false; const { game } = this; game.show = null; game.pipe.fixed = null; game.pipe.resize(); game.audio.stage(false); this.still.remove(); this.replay?.group.removeFromParent(); if (this.replay?.world !== game.world) this.drop(); }
  private drop() { this.replay?.close(); this.replay = this.on = this.prepared = null; }

  // ---- files ----------------------------------------------------------------
  /** making a file right now */ saving: AbortController | null = null;
  /** Makes a video of some clips, one after the other. Nothing, if it was called off. */
  async save(clips: Showing[], title: string, progress: (done: number) => void): Promise<Blob | null> {
    if (this.saving) return null; const back = this.on, prepared = this.prepared, was = this.moment, mine = ++this.turn, stop = (this.saving = new AbortController()), { signal } = stop, used = new Set<string>(), { game, canvas } = this; this.playing = false;
    try {
      const parts: (() => Promise<Part>)[] = [];
      for (const c of clips) {
        signal.throwIfAborted();
        const cached = c === back ? prepared : null, roll = cached?.story.roll ?? await c.roll();
        for (const name of soundNames(roll)) used.add(name);
        parts.push(async () => {
          if (!(await this.ready(c, undefined, () => mine === this.turn && !signal.aborted, cached ?? roll))) throw new DOMException("", "AbortError");
          game.audio.stage(true);
          const r = this.replay!, { times } = this, { onSound, onDip } = r, score = this.score(r, times);
          r.seek(times[0]!);
          return { frames: times.length, sound: () => game.audio.mix(score), draw: async (i: number) => {
            r.onSound = r.onDip = () => {};
            try { r.advance(times[i]!); } finally { r.onSound = onSound; r.onDip = onDip; }
            await r.settled;
            signal.throwIfAborted();
            if (canvas.width !== SIZE.width) canvas.width = SIZE.width;
            if (canvas.height !== SIZE.height) canvas.height = SIZE.height;
            this.at = i; this.paint();
          } };
        });
      }
      return await save(canvas, parts, { title, credit: CREDIT.filter(([k]) => [...used].some((u) => k.test(u))).map(([, t]) => t).join(". "), signal, progress });
    } catch (e) { if (signal.aborted) return null; throw e; } finally {
      this.saving = null; if (mine === this.turn && back) void this.play(back, undefined, prepared ?? undefined).then((ok) => { if (ok) { this.playing = false; this.go(Math.max(0, this.times.findIndex((q) => q >= was))); this.onTick(); } }).catch((e) => console.warn("highlights", e));
    }
  }
  /** Every sound in a clip, at the time it falls on screen, placed as the camera hears it. */
  private score(r: Replay, times: number[]): Score {
    const last = times.at(-1)!, when = (t: number) => { let lo = 0, hi = times.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (times[m]! < t) lo = m + 1; else hi = m; } const a = times[lo - 1]; return (a === undefined ? 0 : lo - 1 + (t - a) / (times[lo]! - a)) / RATE; }, out: Score = { seconds: times.length / RATE, bed: `amb_${r.world.def.sound.bed}`, voices: [], dips: [], clear: [] };
    for (const e of r.story.events) { if (e.t < times[0]! || e.t > last) continue; if (e.op === "sound" || e.op === "run") out.voices.push({ t: when(e.t), v: r.voice(e) }); else if (e.op === "dip") out.dips.push({ t: when(e.t) + (e.args[0] as number), to: e.args[1] as number }); }
    for (let i = 0; i < times.length; i += 6) out.clear.push({ t: i / RATE, k: r.clearAt(times[i]!) }); return out;
  }
}
/** Made between walls that have moved since, or with things that are gone. */
export class Gone extends Error {}
