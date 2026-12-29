import * as THREE from "three";
import type { Ice } from "../world/kit";
import type { Fx } from "./fx";
import { dice } from "./panes";

/** Where something hit the ice, and how far the cracks have run from there. */
export interface Crack { p: THREE.Vector3; sheet: Ice; /** metres they had run when it was last hit, and metres they'll run to */ from: number; to: number; /** seconds since then */ age: number }

/** Metres that cracks ever run, and as many hits as leave any: the oldest heals over after that. */
export const FARTHEST = 2.6, MANY = 120;
/** A second hit this near an old one, in metres, drives its cracks on instead of starting more. */
const CLOSE = 0.5;
/** Seconds until they've stopped. */
const STOPS = 2.5;
/** Seconds between two sounds of the ice going, or a shotgun would be one loud bang. */
const APART = 0.07;
const WHITE = [0xffffff, 0xeaf6ff, 0xd2eaf6];

/** The thin ice of a map: what cracks it and how far. It's only a picture, and the ice holds as well as ever. Every screen works it out for itself from the rounds and blasts it already sees. */
export class Cracks {
  readonly all: Crack[] = []; /** goes up whenever something looks different */ turn = 0; private running = false; private mute = false; private clock = 0; private said = -9;
  constructor(readonly sheets: readonly Ice[], private fx: Pick<Fx, "emit" | "bit"> | null = null, private noise: (at: THREE.Vector3, loud: number) => void = () => {}) {}

  /** The sheet a spot is on, holes and all. */
  on(p: THREE.Vector3, near = 0.03) { return this.sheets.find(({ x, z, y }) => Math.abs(p.y - y) < near && p.x > x[0] && p.x < x[1] && p.z > z[0] && p.z < z[1]) ?? null; }
  /** Something hits the ice, `hard` as a round knocks a bell (see `kick`). */
  strike(p: THREE.Vector3, hard: number) {
    const sheet = this.on(p); if (!sheet) return; if (sheet.holes?.some(([x, z, r]) => Math.hypot(p.x - x, p.z - z) < r)) { this.splash(p, hard); return; }
    let c = this.all.find((o) => o.sheet === sheet && o.p.distanceTo(p) < CLOSE);
    // a crack that meets another one stops there
    let room = FARTHEST; for (const o of this.all) if (o !== c) room = Math.min(room, Math.max(0.45, o.p.distanceTo(c?.p ?? p) * 0.85)); const reach = Math.min(room, 0.35 + 2.2 * Math.sqrt(hard));
    if (c) { c.from = front(c); c.to = Math.max(c.to, Math.min(room, Math.max(c.to, reach) + reach * 0.2)); c.age = 0; } else { this.all.push((c = { p: p.clone(), sheet, from: 0, to: reach, age: 0 })); if (this.all.length > MANY) this.all.shift(); }
    this.running = true; this.turn++; if (this.mute) return; this.spray(p, hard); if (this.clock - this.said > APART) { this.said = this.clock; this.noise(p, Math.min(1, 0.35 + hard)); }
  }
  /** A blast on the ice, or just over it, cracks what's under it. */
  blast(at: THREE.Vector3, hard: number) { if (!hard) return; for (const { y } of this.sheets) { const p = at.clone().setY(y); if (at.y > y - 0.1 && at.y < y + 1.5 && this.on(p)) this.strike(p, hard * 3); } }
  /** How much the ice under somebody's feet gives, from 0 to 1: a little anywhere, and more where it's cracked. Nothing off the ice. */
  gives(p: THREE.Vector3) { const sheet = this.on(p, 0.12); if (!sheet) return 0; let most = 0.2; for (const c of this.all) if (c.sheet === sheet) most = Math.max(most, 1 - Math.hypot(p.x - c.p.x, p.z - c.p.z) / (c.to + 0.6)); return most; }

  update(dt: number) { this.clock += dt; if (!this.running) return; this.turn++; this.running = false; for (const c of this.all) if (c.age < STOPS) { c.age += dt; this.running ||= c.age < STOPS; } }
  clear() { if (!this.all.length) return; this.all.length = 0; this.running = false; this.turn++; }

  /** A little of it flies up: white dust close to the ice, and chips that skitter off. */
  private spray(p: THREE.Vector3, hard: number) {
    const roll = dice(0, 21, p), n = Math.min(1, 0.3 + hard * 1.4);
    for (let i = 0; i < 7 * n; i++) this.fx?.emit({ pos: p, vel: S1.set(roll(-1, 1), roll(0.5, 2), roll(-1, 1)), color: WHITE[i % 3]!, life: roll(0.3, 0.7), size: 0.06, grow: 0.45, alpha: 0.4, drag: 4, grav: 1.5 });
    for (let i = 0; i < 9 * n; i++) { const s = roll(0.016, 0.055), a = roll(0, Math.PI * 2), v = roll(0.8, 3); this.fx?.bit(2, S2.copy(p).setY(p.y + 0.02), S1.set(Math.cos(a) * v, roll(0.8, 2.6), Math.sin(a) * v), S3.set(s, s * 0.35, s * roll(0.5, 1)), roll(1.6, 2.8), 0, WHITE[1 + (i % 2)]!); }
  }
  /** There's only water in a hole. */
  private splash(p: THREE.Vector3, hard: number) { if (this.mute) return; const roll = dice(0, 22, p); for (let i = 0; i < 14 + 40 * Math.min(1, hard); i++) this.fx?.emit({ pos: p, vel: S1.set(roll(-0.9, 0.9), roll(1.4, 4.6), roll(-0.9, 0.9)), color: 0xd4e8f0, life: roll(0.4, 0.8), size: roll(0.016, 0.045), alpha: 0.8, drag: 0.6, grav: 9, stretch: 0.02 }); }

  /** Every crack as a row of numbers, for a clip that starts here. */
  save(): number[][] { return this.all.map(({ p, from, to, age }) => [p.x, p.y, p.z, from, to, Math.min(age, STOPS)]); }
  load(rows: readonly number[][]) { this.clear(); for (const [x, y, z, from, to, age] of rows as [number, number, number, number, number, number][]) { const p = new THREE.Vector3(x, y, z), sheet = this.on(p); if (sheet) this.all.push({ p, sheet, from, to, age }); } this.running = this.all.length > 0; this.turn++; }
  /** Does something with nothing heard and nothing thrown about. */
  quietly(f: () => void) { this.mute = true; try { f(); } finally { this.mute = false; } }
}
/** Metres its cracks have run by now: most of the way at once, and then they creep. */
export const front = ({ from, to, age }: Pick<Crack, "from" | "to" | "age">) => (age >= STOPS ? to : from + (to - from) * (1 - 0.65 * Math.exp(-age * 22) - 0.35 * Math.exp(-age * 2.4)));
const S1 = new THREE.Vector3(), S2 = new THREE.Vector3(), S3 = new THREE.Vector3();
