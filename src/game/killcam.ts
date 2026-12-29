import * as THREE from "three";
import type { Pipeline } from "../engine/pipeline";
import type { World } from "../engine/world";
import { Film } from "./director";
import { Replay } from "./replay";
import { FORMAT, between, type Tape } from "./tape";

/** Seconds of the kill it shows, from this long before you went down to this long after. */
export const BEFORE = 3, AFTER = 0.5;

/** What `play` needs to know about the death: who did it, as a body on the tape, and when on the tape you went down. */
export interface Death { rig: number; at: number; /** half the tangents of a plain view and of a scope with no zoom, so their view is as wide as yours */ wide: number; glass: number }

/** Plays the last few seconds before you died again, as whoever killed you saw them, while you wait to come back. */
export class Killcam {
  /** it's showing, in place of the match */ on = false;
  private replay: Replay | null = null; private making: Promise<Replay | null> = Promise.resolve(null); private world: World | null = null; private t = 0; private end = 0; private turn = 0; private made = 0;
  constructor(private pipe: Pipeline, private scene: THREE.Scene) {}

  /** Makes its bodies for this map now, so nobody has to wait for them once they've died. */
  ready(world: World) {
    this.stop(); if (this.world === world) return; this.replay?.close(); this.replay = null; this.world = world; const mine = ++this.made;
    this.making = Replay.on(world, this.pipe).then((r) => { if (mine !== this.made) { r.close(); return null; } return (this.replay = r); }, (e) => { console.warn("killcam", e); return null; });
  }
  /** Puts the kill on. Nothing happens if it can't be shown, or something else was asked for before it was ready. */
  async play(tape: Tape, map: string, d: Death) {
    const mine = ++this.turn, still = () => mine === this.turn, r = await this.making; if (!r || !still()) return;
    const at = tape.cut(d.at - BEFORE, d.at + AFTER), story = at && Replay.inspect({ map, shape: r.world.stamp, format: FORMAT, who: "", ...at }, r.world.stamp); if (!story?.bodies.get(d.rig)?.length) return;
    await r.load(story, new Film(story, story.roll.from, story.roll.to, r.world.collision, true)); if (!still()) return;
    r.view = "film"; r.rider = { rig: d.rig, wide: d.wide, glass: d.glass }; await r.arrive(story.roll.from, still); if (!still()) return;
    if (r.group.parent !== this.scene) this.scene.add(r.group); this.t = story.roll.from; this.end = story.roll.to; this.on = true;
  }
  /** Plays on by `dt` seconds, and stops at the end. */
  tick(dt: number) { if (!this.on) return; this.t = Math.min(this.end, this.t + dt); this.replay!.advance(this.t); if (this.t >= this.end) this.stop(); }
  /** Draws it on the game's own canvas, with everything of the match's hidden meanwhile. */
  draw(aspect: number, hide: readonly THREE.Object3D[]) { this.replay!.draw(aspect, hide); }
  /** Where you are in it, just over your head, and the camera it's seen through, so you can be marked on it. */
  get you() { const r = this.replay; if (!this.on || !r) return null; const m = between(r.story.me, this.t); return { pos: new THREE.Vector3(m.x, m.y + 2.15, m.z), cam: r.cam }; }
  stop() { this.turn++; this.on = false; }
}
