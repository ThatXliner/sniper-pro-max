import * as THREE from "three";
import type { Collision } from "../engine/world";
import type { Input } from "../engine/input";
import { TURN } from "./config";
import { STRIKE_REACH, type Works } from "./works";

/** Metres from the middle of the controller's picture to its sides, and to its top and bottom. */
export const SHOWN = { wide: 46, high: 32 } as const;
/** The share of that the reticle can be off the middle before the picture goes along with it. */
const ROAM = 0.62;
/** Metres the reticle goes for every radian the same push of the mouse would have turned you. */
const SWEEP = 42;
/** Seconds after it comes up before the trigger counts, so a shot meant for the gun calls nothing. */
const READY = 0.18;
/** Seconds it stays in your hands once a strike is called, to see that it was. */
const SENT = 0.45;
/** Metres over a map to look straight down from, and how far. */
const ABOVE = 60, DEEP = 260;
/** Metres less than a strike's reach the reticle goes, since a wall or a pit under it is farther from you than the flat distance. */
const SPARE = 10;
/** Metres in front of you it starts at the least: behind a wall, it's the ground past it you mean. */
const AHEAD = 45;

/** What aiming a strike needs of the game. */
export interface Sky { player: { pos: THREE.Vector3; yaw: number; eyePos(o?: THREE.Vector3): THREE.Vector3 }; input: Input; world: Collision; /** the way you're looking */ aim(): THREE.Vector3; /** how far the map goes */ bounds(): THREE.Box3; /** how fast the mouse is set */ sens(): number; call(at: THREE.Vector3): void; heard(what: "up" | "sent" | "no"): void }
/** A place on the picture: metres to the right of its middle, and metres up from it. */
export interface OnPicture { right: number; up: number }
const DOWN = new THREE.Vector3(0, -1, 0);

/** Aiming a strike on the controller: it's up for as long as the key is held, the mouse moves the reticle over a picture of the ground from above, and the trigger calls the strike there. The way you faced as it came up is up on the picture, for as long as you hold it. */
export class Spotting {
  /** it's in your hands */ up = false; /** seconds it has been */ held = 0; /** seconds more it stays there with a strike called, or 0 */ sent = 0; /** where the reticle is, and the middle of the picture */ readonly at = new THREE.Vector2(); readonly mid = new THREE.Vector2(); /** how far the mouse went this frame */ readonly moved = new THREE.Vector2(); /** the way that's up on the picture, counted like a player's */ yaw = 0;
  /** put away with the key still down, which has to come up first */ private spent = false;
  constructor(private works: Works, private g: Sky) {}
  /** One frame, before anything else reads the keys. While it's up the mouse and everything your hands do is its own. @param able whether you're up and free to use your hands */
  step(dt: number, able: boolean) {
    const { input: i } = this.g, down = i.down.has("strike"), fresh = i.take("strike"), ready = able && this.works.radio > 0 && this.works.rest <= 0; if (!down) this.spent = false;
    if (this.sent > 0) { if ((this.sent -= dt) <= 0 || !able) this.stow(); } else if (!ready || !down || this.spent) { if (this.up) this.stow(); else if (fresh && able && !ready) this.g.heard("no"); } else if (!this.up) this.raise();
    if (!this.up) return; this.held += dt; const cancel = i.has("ads"), fire = i.has("fire") && this.held > READY; this.moved.set(this.sent ? 0 : i.dx, this.sent ? 0 : i.dy); this.slide(this.moved.x, this.moved.y);
    i.dx = i.dy = i.wheel = 0; for (const a of ["fire", "ads", "tool", "nade", "smoke", "reload", "melee", "primary", "secondary", "knife", "sight", "barrels"] as const) { i.take(a); i.release(a); }
    if (this.sent) return; if (cancel) this.stow(); else if (fire) { const spot = this.ground(); if (spot) { this.sent = SENT; this.g.call(spot); this.g.heard("sent"); } else this.g.heard("no"); }
  }
  /** Puts it away. The key has to be let go of before it comes up again. */
  stow() { this.up = false; this.sent = this.held = 0; this.spent = true; }
  /** It starts on whatever you were looking at out there. */
  private raise() {
    const { player: p, world, aim } = this.g; this.up = true; this.held = 0; this.yaw = p.yaw; const seen = world.cast(p.eyePos(), aim(), STRIKE_REACH)?.point, far = Math.max(AHEAD, seen ? Math.hypot(seen.x - p.pos.x, seen.z - p.pos.z) : 0);
    this.at.set(p.pos.x - Math.sin(p.yaw) * far, p.pos.z - Math.cos(p.yaw) * far); this.keep(); this.mid.copy(this.at); this.g.heard("up");
  }
  private slide(dx: number, dy: number) {
    const k = SWEEP * TURN * this.g.sens(), c = Math.cos(this.yaw), s = Math.sin(this.yaw), r = dx * k, f = -dy * k; this.at.x += c * r - s * f; this.at.y += -s * r - c * f; this.keep();
    const o = this.shown(this.at.x, this.at.y), over = (v: number, most: number) => v - THREE.MathUtils.clamp(v, -most * ROAM, most * ROAM), a = over(o.right, SHOWN.wide), b = over(o.up, SHOWN.high); this.mid.x += c * a - s * b; this.mid.y += -s * a - c * b;
  }
  /** Keeps the reticle on the map, and as near you as a strike can be called. */
  private keep() { const { min, max } = this.g.bounds(), { at } = this, p = this.g.player.pos; at.set(THREE.MathUtils.clamp(at.x, min.x, max.x), THREE.MathUtils.clamp(at.y, min.z, max.z)); const x = at.x - p.x, z = at.y - p.z, far = Math.hypot(x, z), most = STRIKE_REACH - SPARE; if (far > most) at.set(p.x + (x / far) * most, p.z + (z / far) * most); }
  /** Where a place is on the picture. */
  shown(x: number, z: number): OnPicture { const c = Math.cos(this.yaw), s = Math.sin(this.yaw), dx = x - this.mid.x, dz = z - this.mid.y; return { right: c * dx - s * dz, up: -s * dx - c * dz }; }
  /** What's under the reticle, seen from above, or null where the map has nothing. */
  private ground() { const from = this.g.bounds().max.y + ABOVE; return this.g.world.cast(new THREE.Vector3(this.at.x, from, this.at.y), DOWN, DEEP)?.point.clone() ?? null; }
}
