import type { Action, Input } from "../engine/input";

/** The short way round to an angle. */
export const turned = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Which way you'd face to walk along x,z. */
export const facing = (x: number, z: number) => Math.atan2(-x, -z);
/** Radians a second for each radian left to turn, for a body on the move. A flick of the wrist takes about a fifth of a second. */
export const FLICK = 14;
const EIGHTH = Math.PI / 4;

/** A keyboard with nobody at it. A bot presses the keys you have and nothing else, so the legs treat it as they treat you. */
export class Pad {
  readonly down = new Set<Action>(); private hit = new Set<Action>(); /** the way the keys last pointed, in eighths of a turn from ahead */ private was = 0;
  /** what the legs read */ get input() { return this as unknown as Input; }
  take(a: Action) { return this.hit.delete(a); }
  /** Whether it's been tapped and not yet taken. */
  tapped(a: Action) { return this.hit.has(a); }
  axis(neg: Action, pos: Action) { return (this.down.has(pos) ? 1 : 0) - (this.down.has(neg) ? 1 : 0); }
  /** Lets go of everything. */
  clear() { this.down.clear(); this.hit.clear(); }
  tap(...all: Action[]) { for (const a of all) this.hit.add(a); }
  hold(...all: Action[]) { for (const a of all) this.down.add(a); }
  /** Holds whichever keys come nearest to going that way. It keeps the ones it has until they're well off, so it doesn't flutter between two. */
  steer(x: number, z: number, yaw: number) {
    const a = turned(facing(x, z) - yaw); if (Math.abs(turned(a - this.was * EIGHTH)) > EIGHTH * 0.65) this.was = Math.round(a / EIGHTH);
    const k = ((this.was % 8) + 8) % 8; if (k <= 1 || k === 7) this.down.add("forward"); if (k >= 3 && k <= 5) this.down.add("back"); if (k >= 1 && k <= 3) this.down.add("left"); if (k >= 5) this.down.add("right");
  }
}
