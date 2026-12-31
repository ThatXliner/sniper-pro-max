import * as THREE from "three";
import type { Bot } from "./bots";
import type { Defenses, Ward } from "./zombies";

/** A way to look for a zombie you can't see: the one it points at, and whether that one is already inside. */
export interface Threat { pos: THREE.Vector3; inside: boolean; far: number }
/** Metres past a gap within which one counts as having just come through it. A step is far shorter, so none slips by. */
const PAST: [number, number] = [0.3, 2.4];
/** The most arrows at once, and how far apart they point, in radians: a crowd coming one way is one arrow. */
const MOST = 6, APART = 0.55;
/** Seconds between two looks round. */
const EVERY = 0.12;
/** Seconds a gap stays marked after the last one came through it. */
export const FRESH = 6;

/** What a breach sounds like: somebody hammering the camp's bell, and the crowd pushing in, heard from where they got in. No roar, since that means a titan. */
export const PEAL = { cue: "bell_chapel", strokes: 6, apart: 0.27, gain: 0.34 } as const;
export const CROWD = [{ cue: "dead_moan", gain: 4.5, delay: 0.1, rate: 1.12 }, { cue: "dead_grunt", gain: 3.5, delay: 0.45, rate: 1 }, { cue: "dead_moan", gain: 4, delay: 0.75, rate: 0.95 }, { cue: "dead_grunt", gain: 3.5, delay: 1.15, rate: 0.9 }] as const;
/** Seconds before the bell is rung again, for two gaps that go together, and between two grunts from a gap they keep coming through. */
export const QUIET = 5, PRESS = 1.1;

const turned = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** How far round from where you look something is, clockwise in radians: 0 is dead ahead. */
export const bearing = (yaw: number, from: THREE.Vector3, to: THREE.Vector3) => turned(yaw - Math.atan2(from.x - to.x, from.z - to.z));

/** Knows who has got in, through which gap, and which way to look for them. It only watches where everybody is, so it works the same in a run of your own and in one the server has. */
export class Alarm {
  /** whoever is inside, and which of their lives that was in */ private inside = new Map<Bot, number>(); private wait = 0;
  /** the ways in that somebody has come through this wave */ private known = new Set<Ward>();
  /** seconds since the last one came through each */ readonly open = new Map<Ward, number>();
  threats: Threat[] = [];
  /** A new wave: every gap is news again. */
  reset() { this.known.clear(); }
  isIn(z: Bot) { return this.inside.get(z) === z.life; }
  /** @param giant whether one is too big for a gap @param through somebody is through a gap nobody had come through yet */
  update(dt: number, zombies: readonly Bot[], wards: Defenses, core: readonly number[], you: THREE.Vector3, giant: (z: Bot) => boolean, through: (w: Ward) => void) {
    for (const [w, age] of this.open) if (age + dt > FRESH || w.hp > 0) this.open.delete(w); else this.open.set(w, age + dt);
    if ((this.wait -= dt) > 0) return; this.wait = EVERY; const ways = wards.list.filter((w) => !w.slight && !w.plan.afield && w.hp <= 0), up = zombies.filter((z) => z.alive);
    for (const z of this.inside.keys()) if (!z.alive || !this.isIn(z)) this.inside.delete(z);
    for (const z of up) { if (giant(z)) continue; for (const w of ways) if (past(w, core, z.pos)) { this.inside.set(z, z.life); this.open.set(w, 0); if (!this.known.has(w)) { this.known.add(w); through(w); } } }
    const near = up.map((z): Threat => ({ pos: z.pos, inside: this.isIn(z), far: Math.hypot(z.pos.x - you.x, z.pos.z - you.z) })).sort((a, b) => +b.inside - +a.inside || a.far - b.far), out: Threat[] = [];
    for (const t of near) { if (out.length === MOST) break; const a = bearing(0, you, t.pos); if (out.every((o) => Math.abs(turned(a - bearing(0, you, o.pos))) > APART)) out.push(t); } this.threats = out;
  }
}
/** Whether somebody at `p` has just stepped in through `w`: between its posts, and on the side the middle of the place is on. */
function past({ at, block: b }: Ward, core: readonly number[], p: THREE.Vector3) {
  if (Math.abs(p.y - at.y) > 2) return false; const x = p.x - at.x, z = p.z - at.z; if (Math.abs(x * b.ux + z * b.uz) > b.wide) return false;
  const inward = Math.sign((core[2]! - at.z) * b.ux - (core[0]! - at.x) * b.uz), deep = (z * b.ux - x * b.uz) * inward; return deep > PAST[0] && deep < PAST[1];
}
