import * as THREE from "three";
import type { Collision, RayHit } from "../engine/world";
import { surfaceOf } from "../world/surfaces";
import type { Actor, ShotTags } from "./actor";
import type { Fx } from "./fx";
import { fade, type Flight, type Rifle } from "./config";

interface Bullet { p: THREE.Vector3; /** direction of the current step */ d: THREE.Vector3; v: THREE.Vector3; drop: number; power: number; from: Actor; gun: Pick<Rifle, "damage" | "name" | "falloff">; hitSlack: number; travelled: number; tags: ShotTags; seen: Set<number>; start: THREE.Vector3; color: number; near: boolean; mult: number; /** a person's rifle round: leaves a trail and goes through things */ rifle: boolean; /** one of many, so it leaves only a glint */ light: boolean; /** trails smoke behind its streak */ wake: boolean; /** who it can hurt here, when not everyone */ only: ((a: Actor) => boolean) | null; visual: THREE.Vector3 }

/** The far side of what a round has just met, and what getting there costs it. Null when it's too deep for any gun. */
function punch(world: Collision, wall: RayHit, d: THREE.Vector3) { const back = world.cast(wall.point.clone().addScaledVector(d, 0.02), d, 2.5); if (!back) return null; const thick = back.distance + 0.02; return { point: back.point, thick, cost: thick / surfaceOf(wall.surface).soft }; }
/** The power a round needs to get from one point to another through whatever is between them, along the arc it would really fly. */
export function needed(world: Collision, from: THREE.Vector3, to: THREE.Vector3, r: Flight): number {
  const D = from.distanceTo(to), time = D / r.velocity, steps = r.drop ? Math.ceil(D / 8) : 1, p = from.clone(), end = new THREE.Vector3(), d = new THREE.Vector3(); let sum = 0;
  for (let i = 1; i <= steps; i++) {
    const k = i / steps; end.lerpVectors(from, to, k); end.y += (r.drop * time * time * k * (1 - k)) / 2;
    let left = d.subVectors(end, p).length(); d.divideScalar(left);
    for (let wall; left > 1e-3 && (wall = world.cast(p, d, left)); ) { const w = punch(world, wall, d); if (!w) return Infinity; sum += w.cost; p.copy(w.point).addScaledVector(d, 0.01); left -= wall.distance + w.thick + 0.01; }
    if (left > 0) p.copy(end);
  }
  return sum;
}

export interface BulletHooks {
  onHit(b: { from: Actor; tags: ShotTags; gun: { name: string } }, victim: Actor, zone: "head" | "torso" | "limb", point: THREE.Vector3, killed: boolean, distance: number): void;
  onImpact(p: THREE.Vector3, kind: string, own: boolean): void;
  onNearMiss(p: THREE.Vector3, d: THREE.Vector3): void;
  smokeOnLine(a: THREE.Vector3, b: THREE.Vector3): boolean;
}

export class Bullets {
  private live: Bullet[] = [];
  constructor(private world: Collision, private fx: Fx, private actors: () => Actor[], private ear: () => THREE.Vector3, private hooks: BulletHooks) {}
  get count() { return this.live.length; }
  clear() { this.live = []; }

  fire(o: { origin: THREE.Vector3; muzzle: THREE.Vector3; dir: THREE.Vector3; speed: number; power: number; from: Actor; gun: Pick<Rifle, "damage" | "name" | "falloff">; slack: number; tags: ShotTags; color: number; mult?: number; drop?: number; rifle?: boolean; light?: boolean; wake?: boolean; only?: (a: Actor) => boolean }) {
    const d = o.dir.clone().normalize();
    this.live.push({ p: o.origin.clone(), d, v: d.clone().multiplyScalar(o.speed), drop: o.drop ?? 0, power: o.power, from: o.from, gun: o.gun, hitSlack: o.slack, travelled: 0, tags: o.tags, seen: new Set([o.from.id]), start: o.muzzle.clone(), color: o.color, near: false, mult: o.mult ?? 1, rifle: o.rifle ?? o.from.human, light: o.light ?? false, wake: o.wake ?? false, only: o.only ?? null, visual: o.muzzle.clone() });
  }

  update(dt: number) {
    this.live = this.live.filter((b) => this.advance(b, dt));
  }

  private advance(b: Bullet, dt: number): boolean {
    // Step along the chord of the true parabola, so the drop is the same at any frame rate.
    b.d.copy(b.v); b.d.y -= (b.drop * dt) / 2; b.v.y -= b.drop * dt;
    const pace = b.d.length(); b.d.divideScalar(pace);
    let left = pace * dt, alive = true, guard = 0;
    const end = new THREE.Vector3();
    while (left > 1e-3 && alive && guard++ < 12) {
      const wall = this.world.cast(b.p, b.d, left), reach = wall ? wall.distance : left;
      end.copy(b.p).addScaledVector(b.d, reach);
      let first: { a: Actor; t: number; zone: "head" | "torso" | "limb"; point: THREE.Vector3 } | null = null;
      for (const a of this.actors()) {
        if (!a.alive || b.seen.has(a.id) || a.team === b.from.team || (b.only && !b.only(a))) continue;
        const slack = b.hitSlack * Math.min(1.6, 0.35 + (b.travelled + a.pos.distanceTo(b.p)) / 45);
        const h = a.trace(b.p, end, slack);
        if (h && (!first || h.t < first.t)) first = { a, ...h };
      }
      if (first) {
        b.seen.add(first.a.id);
        const dist = b.start.distanceTo(first.point);
        if (b.from.human && !b.tags.smoke) b.tags.smoke = this.hooks.smokeOnLine(b.start, first.point);
        const killed = first.a.hurt({ zone: first.zone, point: first.point, dir: b.d, damage: b.gun.damage[first.zone] * b.mult * fade(b.gun, dist), from: b.from, weapon: b.gun.name, distance: dist, tags: b.tags });
        this.hooks.onHit(b, first.a, first.zone, first.point, killed, dist);
        b.tags = { ...b.tags, bodies: b.tags.bodies + 1 };
        const step = reach * first.t; b.p.addScaledVector(b.d, step + 1e-3); left -= step; b.travelled += step; b.power -= 0.5;
        if (!b.from.human || b.power <= 0) alive = false;
        continue;
      }
      if (!b.from.human && !b.near) {
        const e = this.ear(), t = THREE.MathUtils.clamp(new THREE.Vector3().subVectors(e, b.p).dot(b.d), 0, reach), q = b.p.clone().addScaledVector(b.d, t);
        if (t < reach && q.distanceTo(e) < 2.4) { b.near = true; if (b.from.team === 1) this.hooks.onNearMiss(q, b.d); }
      }
      if (!wall) { b.p.copy(end); b.travelled += reach; left = 0; break; }
      const s = surfaceOf(wall.surface);
      this.fx.impact(wall.point, wall.normal, s.impact, b.rifle ? Math.min(1.7, 0.6 + b.power * 0.25) : 0.5);
      this.hooks.onImpact(wall.point, s.impact, b.from.human);
      const back = b.rifle ? punch(this.world, wall, b.d) : null;
      if (!back || back.cost > b.power) { b.p.copy(wall.point); alive = false; break; }
      b.power -= back.cost; b.tags = { ...b.tags, walls: b.tags.walls + 1 };
      this.fx.impact(back.point, b.d, s.impact, 1);
      b.p.copy(back.point).addScaledVector(b.d, 0.01); left -= reach + back.thick; b.travelled += reach + back.thick;
    }
    if (b.light && b.rifle) { const tail = b.p.clone().addScaledVector(b.d, -Math.min(b.travelled, 7)); this.fx.trail(tail, b.p, 0xffd9a0, 0.018, 0.035, false, 3); b.visual.copy(b.p); }
    else if (b.rifle) {
      this.fx.trail(b.visual, b.p, 0xfff0d0, 0.022, 0.07, false, 5); this.fx.trail(b.visual, b.p, 0xd8d4cc, 0.02, 1.5, true, 0.5); b.visual.copy(b.p);
    } else {
      const tail = b.p.clone().addScaledVector(b.d, -Math.min(b.travelled, b.light ? 2.6 : 3.4)); this.fx.trail(tail, b.p, b.color, b.light ? 0.035 : 0.05, dt * 1.6, false, 9);
      if (b.wake) { this.fx.trail(b.visual, b.p, 0xd8d4cc, 0.02, 0.9, true, 0.4); b.visual.copy(b.p); }
    }
    return alive && b.travelled < 420;
  }
}
