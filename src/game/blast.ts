import * as THREE from "three";
import { fire } from "../engine/fire";
import type { Collision, RayHit } from "../engine/world";
import { surfaceAlbedo, surfaceOf, type SurfaceId } from "../world/surfaces";

/** Chunks there's room for at once, and how many one big explosion throws on Low and on High. */
export const CHUNKS = 96, FEWEST = 10, MOST = 28;
const STEP = 1 / 60, /** what pulls loose bits down */ PULL = 13, /** seconds a chunk lies about, and how long it takes to go */ LASTS = 7, SHRINK = 0.6;
/** A chunk's own shape before it's given a size: across, up and along. */
const SHAPE = [1, 0.7, 0.8] as const;
const way = new THREE.Vector3(), at = new THREE.Vector3(), axis = new THREE.Vector3(), turn = new THREE.Quaternion(), flat = new THREE.Quaternion();

/** Moves a loose thing one step and bounces it off whatever is in the way, `pad` metres clear of it. Returns what it met. */
export function bounce(world: Collision, pos: THREE.Vector3, vel: THREE.Vector3, spin: THREE.Vector3, dt: number, pad: number): RayHit | null {
  vel.y -= PULL * dt; const L = vel.length() * dt; if (L <= 1e-4) return null;
  const h = world.cast(pos, way.copy(vel).normalize(), L + pad + 0.008); if (!h) { pos.addScaledVector(vel, dt); return null; }
  pos.copy(h.point).addScaledVector(h.normal, pad); vel.addScaledVector(h.normal, -1.42 * vel.dot(h.normal)).multiplyScalar(0.58); spin.multiplyScalar(0.5); return h;
}
export function tumble(q: THREE.Quaternion, w: THREE.Vector3, dt: number) { const s = w.length(); if (s > 0.01) q.premultiply(turn.setFromAxisAngle(axis.copy(w).divideScalar(s), s * dt)); }

/** The colour of what a surface is made of. */
export function stuffOf(id: SurfaceId, out: THREE.Color) { const [r, g, b] = surfaceAlbedo(id); return out.setRGB(Math.min(0.85, r), Math.min(0.85, g), Math.min(0.85, b)); }

interface Chunk { pos: THREE.Vector3; was: THREE.Vector3; vel: THREE.Vector3; q: THREE.Quaternion; w: THREE.Vector3; /** how it lies once it's still */ lie: THREE.Quaternion; still: boolean; size: number; life: number; /** seconds it goes on burning as it flies */ burns: number }
/**
 * Pieces of what an explosion hit. They fly, bounce and settle in steps of their own, so they end up in the same place whatever the frame rate: on everybody's screen and in a clip.
 */
export class Chunks {
  private all: Chunk[] = Array.from({ length: CHUNKS }, () => ({ pos: new THREE.Vector3(), was: new THREE.Vector3(), vel: new THREE.Vector3(), q: new THREE.Quaternion(), w: new THREE.Vector3(), lie: new THREE.Quaternion(), still: false, size: 0, life: 0, burns: 0 }));
  private next = 0; private left = 0; private stirred = 0; private live = 0;
  /** `show` is told where each one is, and `trail` where a burning one has just been. */
  constructor(private world: Collision, private show: (i: number, p: THREE.Vector3, q: THREE.Quaternion, size: number) => void, private trail: (p: THREE.Vector3, k: number) => void) {}
  get moving() { return this.live > 0; }
  /** Where they all are, for whoever wants to compare. */
  get resting() { return this.all.filter((c) => c.life > 0).map((c) => c.pos); }

  /** Returns its place, for its colour. */
  add(p: THREE.Vector3, v: THREE.Vector3, size: number, burns: number, roll: (a?: number, b?: number) => number) {
    const i = this.next, c = this.all[i]!; this.next = (i + 1) % CHUNKS; c.pos.copy(p); c.was.copy(p); c.vel.copy(v); c.size = size; c.life = LASTS - roll(0, 2); c.burns = burns; c.still = false;
    c.w.set(roll(-13, 13), roll(-13, 13), roll(-13, 13)); c.q.set(roll(-1, 1), roll(-1, 1), roll(-1, 1), roll(-1, 1)).normalize(); this.live = Math.max(this.live, 1); return i;
  }
  /** A blast throws whatever is lying about. */
  push(p: THREE.Vector3, reach: number, hard: number) { for (const c of this.all) if (c.life > 0 && shove(p, reach, hard, c.pos, c.vel, c.w)) c.still = false; }
  clear() { for (const [i, c] of this.all.entries()) if (c.life > 0) { c.life = 0; this.show(i, c.pos, c.q, 0); } this.live = 0; }
  /** Says whether any moved. */
  update(dt: number) {
    if (!this.live) { this.left = 0; return false; } if (dt > 1) { this.clear(); return true; }
    // something they may be lying on has come or gone
    if (this.stirred !== this.world.stirred) { this.stirred = this.world.stirred; for (const c of this.all) c.still = false; }
    this.live = 0; let steps = 0; for (this.left += dt; this.left >= STEP; this.left -= STEP) steps++; const share = this.left / STEP;
    for (let i = 0; i < CHUNKS; i++) {
      const c = this.all[i]!; if (c.life <= 0) continue; for (let n = 0; n < steps && c.life > 0; n++) this.step(c);
      if (c.life > 0) this.live++; this.show(i, at.lerpVectors(c.was, c.pos, share), c.q, c.size * Math.min(1, Math.max(0, c.life) / SHRINK));
    }
    return true;
  }
  private step(c: Chunk) {
    c.life -= STEP; c.was.copy(c.pos); if (c.still) { c.q.slerp(c.lie, 0.3); return; }
    if (c.burns > 0) { c.burns -= STEP; /* close enough together to run into one another */ const n = Math.min(3, Math.ceil((c.vel.length() * STEP) / (c.size * 0.7))); for (let i = 0; i < n; i++) this.trail(at.copy(c.pos).addScaledVector(c.vel, (-i * STEP) / n), c.size); }
    const h = bounce(this.world, c.pos, c.vel, c.w, STEP, c.size * 0.36); tumble(c.q, c.w, STEP); if (!h) return;
    if (h.normal.y > 0.6 && c.vel.lengthSq() < 0.5) this.settle(c, h);
    // it rolls the way it goes
    else c.w.addScaledVector(axis.crossVectors(h.normal, c.vel), 2.2);
  }
  /** Down onto its nearest face. */
  private settle(c: Chunk, h: RayHit) {
    let best = 0, most = 0; for (let i = 0; i < 3; i++) { const d = axis.set(+(i === 0), +(i === 1), +(i === 2)).applyQuaternion(c.q).dot(h.normal); if (Math.abs(d) > Math.abs(most)) { most = d; best = i; } }
    axis.set(+(best === 0), +(best === 1), +(best === 2)).multiplyScalar(Math.sign(most) || 1).applyQuaternion(c.q); c.lie.copy(flat.setFromUnitVectors(axis, h.normal)).multiply(c.q);
    c.pos.copy(h.point).addScaledVector(h.normal, SHAPE[best]! * c.size * 0.47); c.vel.set(0, 0, 0); c.w.set(0, 0, 0); c.still = true;
  }
}
/** What a blast at `p` does to something loose: away and up, more the nearer it is. False when it's too far to notice. */
export function shove(p: THREE.Vector3, reach: number, hard: number, pos: THREE.Vector3, vel: THREE.Vector3, spin: THREE.Vector3) {
  const d = pos.distanceTo(p); if (d > reach) return false; const k = hard * (1 - d / reach); way.subVectors(pos, p).setY(0); if (way.lengthSq() < 1e-4) way.set(1, 0, 0);
  vel.addScaledVector(way.normalize(), k); vel.y += k * 0.7; spin.set(way.z * k * 2, k, -way.x * k * 2); return true;
}

/** A lump of rock, or whatever it's a piece of: a box with its corners knocked about. */
export function lump() {
  const g = new THREE.BoxGeometry(...SHAPE).toNonIndexed(), p = g.getAttribute("position"); g.deleteAttribute("uv");
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), n = +(x > 0) + 2 * +(y > 0) + 4 * +(z > 0), k = (a: number) => 0.78 + 0.22 * (((n * 37 + a * 53) % 11) / 10); p.setXYZ(i, x * k(1), y * k(2), z * k(3)); }
  g.computeVertexNormals(); return g;
}

/** Which way the solid things round a blast lie, and what each is made of. */
const LOOK = [[0, -1, 0], [1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0]].map((v) => new THREE.Vector3(...v));
const v = new THREE.Vector3(), from = new THREE.Vector3(), paint = new THREE.Color();
export function chunksOff(near: readonly RayHit[], k: number, chunks: Chunks, dye: (i: number, c: THREE.Color) => void, roll: (a?: number, b?: number) => number) {
  if (!near.length) return; const n = Math.round(THREE.MathUtils.lerp(FEWEST, MOST, fire.uBlast.value) * k), burning = Math.round(7 * fire.uBlast.value * k);
  for (let i = 0; i < n; i++) {
    const h = near[Math.min(near.length - 1, Math.floor(roll() ** 1.6 * near.length))]!, cloth = surfaceOf(h.surface).impact === "cloth", size = roll(0.05, 0.1) + (i % 5 ? 0 : roll(0.05, 0.1));
    from.copy(h.point).addScaledVector(h.normal, 0.12); v.set(roll(-1, 1), roll(-1, 1), roll(-1, 1)).multiplyScalar(5.5).addScaledVector(h.normal, roll(3, 7.5)); v.y += roll(1, 4);
    stuffOf(h.surface, paint).multiplyScalar(roll(0.6, 1.1)); dye(chunks.add(from, v.multiplyScalar(0.6 + 0.4 * k), size * (cloth ? 0.5 : 1) * (0.5 + 0.5 * k), roll(0.35, 0.8) * +(i < burning), roll), paint);
  }
}
/** What's solid within `reach` of a blast, nearest first. */
export function around(world: Collision, p: THREE.Vector3, reach: number, out: RayHit[]) { out.length = 0; for (const d of LOOK) { const h = world.cast(p, d, reach); if (h) out.push(h); } out.sort((a, b) => a.distance - b.distance); return out; }
