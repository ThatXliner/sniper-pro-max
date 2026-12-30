import * as THREE from "three";
import type { Block, Collision } from "../engine/world";
import { OUT, seg } from "./ease";

/** Wall's ice: metres away it can go up, how many parts stand side by side, half the width and half the depth of one, how tall it gets, seconds until all of it stands and seconds it stands, and the damage one part takes before it breaks. */
export const WALL = { reach: 10, parts: 4, wide: 1, deep: 0.5, tall: 3, rise: 0.8, life: 10, hp: 400 };
/** Seconds the end parts start after the middle ones. */
const LAG = 0.12;
/** Seconds since part `i` started up. The middle ones go first and the ends after. */
export const since = (t: number, i: number, parts: number = WALL.parts) => t - LAG * Math.max(0, Math.abs(i - (parts - 1) / 2) - 0.5);
/** How far up part `i` stands, from 0 to 1. It's drawn up out of the ground, quick at first so it's cover soon. The crystals you can see over the top of it are only for show. */
export const grown = (t: number, i: number, parts?: number) => 1 - (1 - THREE.MathUtils.clamp(since(t, i, parts) / (WALL.rise - LAG), 0, 1)) ** 1.6;
/** Seconds the free hand spends drawing a wall up. */
export const HAUL = 0.72;
/** That hand `s` seconds after letting go of the key: how much of the arm is at it, how far the palm has rolled from down to up, and how far up it has drawn the ice. It dips first, as if to get hold of it. */
export const haul = (s: number) => ({ w: s < HAUL + 0.25 ? seg(s, -0.01, 0.07) * (1 - seg(s, HAUL - 0.08, HAUL + 0.25)) : 0, roll: seg(s, 0.02, 0.2), up: seg(s, 0.08, HAUL - 0.14, OUT) - 0.14 * Math.sin(Math.PI * seg(s, 0, 0.16)) });
/** Where that hand is, for somebody else watching them stand at `pos`. */
export const beckon = (up: number, pos: THREE.Vector3, yaw: number) => new THREE.Vector3(-0.3, 0.85 + 0.95 * up, -0.5).applyAxisAngle(UP, yaw).add(pos);
/** How far under where you're looking the ground may be. */
export const FALL = 12;
/** Where a wall goes: the middle of its foot, the way whoever raised it was facing, and for each part where it stands and how tall it can get there, or null where there's nothing to stand on. */
export interface Plan { at: THREE.Vector3; yaw: number; parts: ({ foot: THREE.Vector3; tall: number } | null)[] }
/** One part of a wall, standing. */
export interface Part { block: Block; hp: number }
export interface Wall { key: string; plan: Plan; /** seconds since it went up */ t: number; parts: (Part | null)[]; /** the side of whoever raised it, who see and shoot through it. Unknown, it's ice to everyone */ team?: number }
/** Who raised the wall called `key`. */
export const owner = (key: string) => Number(key.slice(0, key.indexOf(":")));
/** What somebody did to one part. */
export interface Chip { key: string; i: number; damage: number }

const DOWN = new THREE.Vector3(0, -1, 0), UP = new THREE.Vector3(0, 1, 0), /** how far above the middle a part may start, and below it */ STEP = 1.3, DROP = 2.2;
const r2 = (n: number) => Math.round(n * 100) / 100;

/** The ground you're looking at, to the centimetre so every screen plans the same wall from it. Looking at a wall means its foot, and at the sky means whatever is below the end of your reach. */
export function spot(world: Collision, eye: THREE.Vector3, dir: THREE.Vector3): THREE.Vector3 | null {
  const hit = world.cast(eye, dir, WALL.reach), flat = !!hit && hit.normal.y > 0.7 && !hit.block, from = hit ? hit.point.clone().addScaledVector(hit.normal, flat ? 0.05 : WALL.deep + 0.1) : eye.clone().addScaledVector(dir, WALL.reach);
  const floor = world.bare.cast(from, DOWN, FALL); return floor && floor.normal.y > 0.7 ? new THREE.Vector3(r2(floor.point.x), r2(floor.point.y), r2(floor.point.z)) : null;
}
/** Lays a wall out across the way you're facing. Each part finds its own ground, so it goes up and down steps, stops short of a ceiling, and leaves a gap over a drop or behind a corner. `map` is the map with nothing standing on it. Null when no part of it has anywhere to stand. */
export function plan(map: Collision, at: THREE.Vector3, yaw: number): Plan | null {
  const ux = Math.cos(yaw), uz = -Math.sin(yaw), mid = new THREE.Vector3(at.x, at.y + STEP, at.z);
  const parts = Array.from({ length: WALL.parts }, (_, i) => {
    const off = (i - (WALL.parts - 1) / 2) * WALL.wide * 2, top = new THREE.Vector3(at.x + ux * off, mid.y, at.z + uz * off); if (!map.clear(mid, top)) return null;
    const g = map.cast(top, DOWN, STEP + DROP); if (!g || g.normal.y < 0.7) return null;
    const roof = map.cast(g.point.clone().setY(g.point.y + 0.05), UP, WALL.tall), tall = roof ? roof.distance + 0.05 : WALL.tall; return tall < 1 ? null : { foot: g.point, tall };
  });
  return parts.some((p) => p) ? { at: at.clone(), yaw, parts } : null;
}
/** A plan's parts as they are `t` seconds after going up. `gone` has a bit set for each one that's broken. */
export function stand(p: Plan, t: number, gone = 0): (Part | null)[] {
  const ux = Math.cos(p.yaw), uz = -Math.sin(p.yaw);
  return p.parts.map((q, i) => (!q || (gone >> i) & 1 ? null : { block: { x: q.foot.x, y: q.foot.y, z: q.foot.z, ux, uz, wide: WALL.wide, deep: WALL.deep, tall: Math.max(0.02, q.tall * grown(t, i)), surface: "ice" }, hp: WALL.hp }));
}
export const middle = (b: Block) => new THREE.Vector3(b.x, b.y + b.tall / 2, b.z);

/** Every wall standing, and the blocks that make them solid. It only keeps count: what a wall looks and sounds like is up to whoever is told. */
export class Walls {
  list: Wall[] = [];
  /** @param broke a part has just gone, shot down or melted when its time was up @param side the side of the one who raised the wall called `key`, as this screen numbers them */
  constructor(private world: Collision, private broke: (w: Wall, i: number, was: Block, why: "shot" | "time") => void = () => {}, private side: (key: string) => number | undefined = () => undefined) {}
  /** Puts one up. `age` and `gone` are for one that was already standing when you came in. Null when it has nowhere to stand. */
  raise(key: string, at: THREE.Vector3, yaw: number, age = 0, gone = 0): Wall | null {
    const p = plan(this.world.bare, at, yaw); if (!p || age >= WALL.life) return null;
    const team = this.side(key), w: Wall = { key, plan: p, t: age, parts: stand(p, age, gone), team }; this.list.push(w); for (const q of w.parts) if (q) { q.block.team = team; this.world.blocks.push(q.block); } this.world.stir(); return w;
  }
  private drop(w: Wall, i: number, why: "shot" | "time") { const q = w.parts[i]; if (!q) return; w.parts[i] = null; this.world.blocks.splice(this.world.blocks.indexOf(q.block), 1); this.world.stir(); this.broke(w, i, q.block, why); }
  /** Takes whole points off one part. False when there's no such part to hit. */
  chip({ key, i, damage }: Chip): boolean { const w = this.list.find((o) => o.key === key), q = w?.parts[i]; if (!w || !q) return false; q.hp -= damage; if (q.hp <= 0) this.drop(w, i, "shot"); return true; }
  /** Something hit this block. Says which part of which wall it was and what it took, for telling others. */
  hurt(b: Block, damage: number): Chip | null { for (const w of this.list) { const i = w.parts.findIndex((q) => q?.block === b); if (i < 0) continue; const c = { key: w.key, i, damage: Math.round(damage) }; return c.damage > 0 && this.chip(c) ? c : null; } return null; }
  /** Something went off at `at`. `damage` is what it does at a distance. */
  blast(at: THREE.Vector3, damage: (metres: number) => number): Chip[] {
    const out: Chip[] = []; for (const w of [...this.list]) w.parts.forEach((q, i) => { if (!q) return; const b = q.block, c = { key: w.key, i, damage: Math.round(damage(Math.hypot(at.x - b.x, at.y - THREE.MathUtils.clamp(at.y, b.y, b.y + b.tall), at.z - b.z))) }; if (c.damage > 0 && this.chip(c)) out.push(c); }); return out;
  }
  /** A bit for each part of a wall that's broken. */
  gone(w: Wall) { return w.parts.reduce((n, q, i) => (q || !w.plan.parts[i] ? n : n | (1 << i)), 0); }
  update(dt: number) {
    this.list = this.list.filter((w) => {
      w.t += dt; if (w.t >= WALL.life) w.parts.forEach((_, i) => this.drop(w, i, "time")); else if (w.t - dt < WALL.rise) w.parts.forEach((q, i) => { if (q) q.block.tall = Math.max(0.02, w.plan.parts[i]!.tall * grown(w.t, i)); });
      // it starts too low to be in anyone's way, so whoever is headed over it has to look again once it isn't
      if (w.t >= WALL.rise / 2 && w.t - dt < WALL.rise / 2) this.world.stir(); return w.parts.some((q) => q);
    });
  }
  clear() { for (const w of this.list) for (const q of w.parts) if (q) this.world.blocks.splice(this.world.blocks.indexOf(q.block), 1); this.list = []; this.world.stir(); }
}
