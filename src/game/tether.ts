import * as THREE from "three";
import type { Bot } from "./bots";
import type { Fx } from "./fx";
import { Rope } from "./gadgets";
import { Vent } from "./vent";

/** Seconds a rope can run before it's let go whether or not anybody said so: a hook never holds longer, so a lost message can't leave one hanging. */
const LONGEST = 3.5, HUNG = 7;
interface Line { /** moves its far end, when that's in somebody */ carry: ((out: THREE.Vector3) => void) | null; b: Bot; rope: Rope; vent: Vent; to: THREE.Vector3; on: boolean; age: number }

/** What somebody else's grapple looks like: the rope from their hand to what it bit, and the gas when they let go early. One of each per body, made when it's first needed and kept, so a frame costs nothing new. */
export class Tethers {
  readonly group = new THREE.Group();
  /** a match has sixteen bodies at most, so a list beats a map and walks without allocating */ private lines: Line[] = [];
  constructor(private fx: Fx) {}

  private line(b: Bot) { for (const l of this.lines) if (l.b === b) return l; return null; }
  /** Whether `b` is on a rope. */
  has(b: Bot) { return !!this.line(b)?.on; }
  /** `b`'s hook bit something at `to`. Hooking again somewhere else moves the rope. */
  hook(b: Bot, to: THREE.Vector3, carry: Line["carry"] = null) {
    let l = this.line(b); if (!l) { l = { carry, b, rope: new Rope(), vent: new Vent(this.fx), to: new THREE.Vector3(), on: false, age: 0 }; this.group.add(l.rope.group); this.lines.push(l); }
    l.carry = carry; l.to.copy(to); l.on = true; l.age = 0; l.rope.put(b.rig.j.wrL, l.to);
  }
  /** `b` let go with `k` of a full throw left. True when that was enough to vent. */
  unhook(b: Bot, k: number) {
    const l = this.line(b); if (!l) return false; const was = l.on; this.stop(l); return was && b.alive && l.vent.burst(k, b.pos, b.vel);
  }
  /** Draws every rope from where its hand is now, and keeps the gas going. */
  update(dt: number) {
    for (const l of this.lines) {
      if (l.on) { l.age += dt; if (!l.b.alive || l.age > (l.carry ? HUNG : LONGEST)) this.stop(l); else { l.carry?.(l.to); l.rope.put(l.b.rig.j.wrL, l.to); } }
      l.vent.update(dt, l.b.pos);
    }
  }
  /** Takes everybody off their ropes, with no gas. */
  clear() { for (const l of this.lines) this.stop(l); }
  /** Forgets a body for good, once it's off the field. */
  free(b: Bot) { const i = this.lines.findIndex((l) => l.b === b); if (i < 0) return; const [l] = this.lines.splice(i, 1); this.stop(l!); this.group.remove(l!.rope.group); }
  private stop(l: Line) { l.on = false; l.rope.put(l.to, null); }
}
