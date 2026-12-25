import * as THREE from "three";
import type { Collision } from "../engine/world";
import { FAN, MIN_SOLID, NEAR, ROOM, SOLID } from "../engine/pipeline";
import { NADES } from "./config";

export const LIFE = 16;
const SQUASH = 0.8, /** metres the walls are looked for, past where any cloud reaches */ LOOK = NADES.smoke.radius * 1.3, OPEN = 99;
interface Cloud { at: THREE.Vector3; t: number; slot: number }

/** How far a cloud may spread from its middle before a wall stops it: `FAN` ways round, then up, then down. */
export function measure(world: Collision, at: THREE.Vector3, out = new Float32Array(ROOM)) {
  const d = new THREE.Vector3();
  for (let i = 0; i < FAN; i++) { const a = (i / FAN) * Math.PI * 2; out[i] = world.cast(at, d.set(Math.cos(a), 0, Math.sin(a)), LOOK)?.distance ?? OPEN; }
  out[FAN] = world.cast(at, d.set(0, 1, 0), LOOK)?.distance ?? OPEN; out[FAN + 1] = world.cast(at, d.set(0, -1, 0), LOOK)?.distance ?? OPEN;
  return out;
}

/** How much of a cloud is left at `d` from its middle once the walls round it have had their say, from 1 to 0. The volume shader asks the same. */
export function inside(room: ArrayLike<number>, d: THREE.Vector3) {
  const f = (((Math.atan2(d.z, d.x) / (Math.PI * 2)) % 1) + 1) % 1 * FAN, j = Math.floor(f) % FAN, x = room[j]!, y = room[(j + 1) % FAN]!, lo = Math.min(x, y);
  // through a doorway one ray goes on and the next stops, so between them believe the wall
  const r = THREE.MathUtils.lerp(THREE.MathUtils.lerp(x, y, f - Math.floor(f)), lo, THREE.MathUtils.smoothstep(Math.max(x, y) / Math.max(lo, 0.05), 1.3, 2)), h = d.y > 0 ? room[FAN]! : room[FAN + 1]!;
  return THREE.MathUtils.clamp((r + 0.05 - Math.hypot(d.x, d.z)) / 0.4, 0, 1) * THREE.MathUtils.clamp((h + 0.05 - Math.abs(d.y)) / 0.4, 0, 1);
}

/** Smoke clouds as balls in a fixed set of slots, which the renderer draws and the bots can't see through. Walls cut them off: none spills into the next room. */
export class Smoke {
  clouds: Cloud[] = []; private slot = 0; /** the walls round each cloud, by where it is, and how the map stood when they were measured */ private rooms = new Map<string, { stirred: number; room: Float32Array }>();
  constructor(private world: Collision, readonly slots: THREE.Vector4[], /** `ROOM` numbers for each slot, which `inside` reads */ readonly room = new Float32Array(slots.length * ROOM)) { slots.forEach((s) => (s.w = 0)); room.fill(OPEN); }
  /** Opens a cloud where a can burst. `age` lets someone who joins late see one that's already up. Returns its middle. */
  add(at: THREE.Vector3, age = 0) {
    const c = at.clone(), lift = at.clone().add(new THREE.Vector3(0, 0.1, 0));
    // up off the ground it burst on, but not into a ceiling
    if (!age && this.world.cast(lift, new THREE.Vector3(0, -1, 0), 2.4)) c.y += Math.max(0, Math.min(1.9, (this.world.cast(lift, new THREE.Vector3(0, 1, 0), 2.4)?.distance ?? 9) - 0.4));
    this.clouds.push({ at: c, t: age, slot: this.slot }); this.slot = (this.slot + 1) % this.slots.length; return c;
  }
  update(dt: number) {
    const used = new Set<string>();
    this.clouds = this.clouds.filter((c) => {
      c.t += dt; const g = 1 - Math.exp(-c.t * 3.2), out = THREE.MathUtils.smoothstep(c.t, LIFE - 3, LIFE), rise = c.t * 0.03; this.slots[c.slot]!.set(c.at.x, c.at.y + rise, c.at.z, NADES.smoke.radius * g * (1 - out));
      if (c.t >= LIFE) { this.slots[c.slot]!.w = 0; this.room.fill(OPEN, c.slot * ROOM, (c.slot + 1) * ROOM); return false; }
      const key = `${c.at.x},${c.at.y},${c.at.z}`; used.add(key); let m = this.rooms.get(key);
      if (m?.stirred !== this.world.stirred) this.rooms.set(key, (m = { stirred: this.world.stirred, room: measure(this.world, c.at) }));
      // measured from where it burst, and it has drifted up since
      const o = c.slot * ROOM; this.room.set(m.room, o); this.room[o + FAN] = m.room[FAN]! - rise; this.room[o + FAN + 1] = m.room[FAN + 1]! + rise; return true;
    });
    for (const k of this.rooms.keys()) if (!used.has(k)) this.rooms.delete(k);
  }
  /** True when a cloud sits on the line between two points. */
  blocks(a: THREE.Vector3, b: THREE.Vector3) {
    if (a.distanceTo(b) < NEAR) return false;
    return this.clouds.some((c) => {
      const s = this.slots[c.slot]!; if (s.w < MIN_SOLID) return false;
      // squash space so the cloud is a ball, then ask how close the line comes to its middle, and whether that's on this side of the walls
      const f = new THREE.Vector3(1, 1 / SQUASH, 1), q = new THREE.Vector3(s.x, s.y, s.z).multiply(f), a2 = a.clone().multiply(f), v = b.clone().multiply(f).sub(a2), t = THREE.MathUtils.clamp(q.clone().sub(a2).dot(v) / v.lengthSq(), 0, 1), near = a2.addScaledVector(v, t);
      return near.distanceTo(q) < s.w * SOLID && inside(this.room.subarray(c.slot * ROOM), near.sub(q).multiply(new THREE.Vector3(1, SQUASH, 1))) > 0.5;
    });
  }
}
