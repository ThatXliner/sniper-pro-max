import * as THREE from "three";
import type { Fx } from "./fx";
import type { Tool } from "./config";
import { characterOf } from "./characters";
import { Rope } from "./gadgets";
import { Ice, burstUp, shatter } from "./ice";
import type { PoseInput, Rig } from "./rig";
import { WALL, type Part } from "./wall";

/** How somebody stands `s` seconds into turning up: metres across the picture and up from their mark, radians turned from how they'll end up, and whatever else their body is doing. */
export interface Arrival { across: number; up: number; turn: number; shown: boolean; pose: Partial<PoseInput> }
/** Seconds: when Reel lets go of the rope, when the ice in front of Shift is up and when it breaks, how far apart Sonar's rings are, and when Gust touches down. */
const LET_GO = 0.62, FROZEN = 0.3, BREAK = 0.48, RING = 0.2, DOWN = 0.95;
/** How long a rope Reel swings in on, in metres. */
const LINE = 3.4;
const out = (k: number) => 1 - (1 - Math.min(1, Math.max(0, k))) ** 3, /** 1 at `at`, gone in about half a second */ dip = (s: number, at: number) => (s < at ? 0 : Math.exp(-6 * (s - at)));

/** The way each character turns up on their own screen: by their own power. Skip's is a real teleport, and drawn by what draws those. */
export function arrival(tool: Tool, s: number): Arrival {
  const a: Arrival = { across: 0, up: 0, turn: 0, shown: true, pose: {} };
  if (tool === "grapple") { const w = -0.85 * Math.cos(s * 4.2) * Math.exp(-2.2 * s); a.across = LINE * Math.sin(w); a.up = LINE * (1 - Math.cos(w)) + 0.12 * (1 - out((s - LET_GO) / 0.18)); a.pose = { tilt: w * 0.5, air: s < LET_GO ? 1 : 0, crouch: 0.45 * dip(s, LET_GO + 0.1), ...(s < LET_GO ? { reach: 1 } : {}) }; }
  else if (tool === "wall") { a.shown = s >= BREAK; a.pose = { crouch: 0.5 * dip(s, BREAK) }; }
  else if (tool === "pulse") a.pose = { crouch: 0.35 * dip(s, 0) };
  else if (tool === "updraft") { a.up = s < 0.35 ? -2.6 + 3.2 * out(s / 0.35) : 0.6 * (1 - out((s - 0.35) / (DOWN - 0.35)) ** 2); a.pose = { air: s < DOWN - 0.1 ? 1 : 0, crouch: 0.35 * dip(s, DOWN - 0.1) }; }
  else if (tool === "none") a.turn = Math.PI * (1 - out(s / 0.7));
  return a;
}

/** What goes on around whoever is turning up: the rope, the ice, the rings and the wind. */
export class Entrance {
  readonly group = new THREE.Group(); private rope = new Rope(); private ice = new Ice(); private was = 0;
  constructor(private fx: Fx) { this.group.add(this.rope.group, this.ice.group); }
  off() { this.was = 0; this.rope.put(new THREE.Vector3(), null); this.ice.draw([], null, new THREE.Color()); }
  /** @param side the way across the picture @param to the way to the lens, level */
  show(tool: Tool, s: number, rig: Rig, mark: THREE.Vector3, side: THREE.Vector3, to: THREE.Vector3) {
    if (s < this.was) this.off(); const { fx, was } = this, at = (t: number) => was <= t && s > t, tint = characterOf(tool).visor; this.was = s;
    if (tool === "grapple") {
      const hook = this.hook(mark); this.rope.put(rig.root.getObjectByName("handL")!.getWorldPosition(new THREE.Vector3()), s < LET_GO ? hook : null);
      if (at(LET_GO + 0.1)) fx.puff(mark, 0xd9c4a5, 12, 1.8, 0.2);
    } else if (tool === "wall") {
      const parts: Part[] = s < BREAK ? [-1, 0, 1].map((i) => ({ hp: WALL.hp, block: this.piece(mark, side, to, i, Math.max(0.02, 2.2 * out(s / FROZEN))) })) : [];
      this.ice.draw([{ t: s, parts }], null, new THREE.Color()); if (at(0)) for (const i of [-1, 0, 1]) burstUp(fx, this.piece(mark, side, to, i)); if (at(BREAK)) for (const i of [-1, 0, 1]) shatter(fx, this.piece(mark, side, to, i), true);
    } else if (tool === "pulse") {
      const mid = mark.clone().setY(mark.y + 1.25).addScaledVector(to, -0.45); for (let r = 0; r < 3; r++) if (at(r * RING)) for (let i = 0; i < 110; i++) { const y = (i / 110) * Math.PI * 2, d = side.clone().multiplyScalar(Math.cos(y)).setY(Math.sin(y)); fx.emit({ pos: mid.clone().addScaledVector(d, 0.2), vel: d.multiplyScalar(3.4), color: tint, life: 0.75, size: 0.05, glow: 2.4, drag: 0.5 }); }
    } else if (tool === "updraft") {
      if (s < 0.6) for (let i = 0; i < 4; i++) { const y = Math.random() * Math.PI * 2, r = 0.3 + Math.random() * 0.5; fx.emit({ pos: mark.clone().addScaledVector(side, Math.cos(y) * r).addScaledVector(to, Math.sin(y) * r).setY(mark.y - 0.2 + Math.random() * 0.6), vel: new THREE.Vector3(0, 5 + Math.random() * 4, 0), color: tint, life: 0.35 + Math.random() * 0.25, size: 0.016, glow: 1.6, drag: 0.6, stretch: 0.07 }); }
      if (at(DOWN - 0.1)) fx.puff(mark, 0xe9e4d6, 18, 2.6, 0.3);
    }
  }
  /** Where Reel's rope is made fast, above the picture. */
  hook(mark: THREE.Vector3) { return mark.clone().setY(mark.y + LINE + 1); }
  private piece(mark: THREE.Vector3, side: THREE.Vector3, to: THREE.Vector3, i: number, tall = 2.2) { return { x: mark.x + side.x * i * 0.8 + to.x * 0.6, y: mark.y - 0.1, z: mark.z + side.z * i * 0.8 + to.z * 0.6, ux: side.x, uz: side.z, wide: 0.4, deep: 0.12, tall, surface: "ice" as const }; }
}
