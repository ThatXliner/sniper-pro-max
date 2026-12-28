import * as THREE from "three";
import type { Collision } from "../src/engine/world";
import { needed } from "../src/game/bullets";
import { GUNS, KNIVES, NADES, RAMROD, RIFLES, blastAt, fade, through, weaponOf, type Knife, type Nade, type Rifle } from "../src/game/config";
import type { Zone } from "../src/game/rig";
import { most, type V } from "../src/net/protocol";

/** What the server believes of somebody in a ranked match. The browser says where it is, what it fired and what it hit, and none of it counts until it fits what the rest of the match saw. */

/** Seconds a shot, a position or a blast stays on the books. */
const KEEP = 4;
/** Seconds a hit may arrive after the shooter's picture of the victim, which runs behind the server's. */
const LAG = 0.8;
/** Metres a shot's origin may be from where the shooter stood, a claimed hit from the victim's body, and from the round's path. */
const MUZZLE = 2.5, BODY = 1.5, ARC = 2;
/** Metres a second somebody can cover sideways, and up or down, and the metres of slack on top for a message that came late. A teleport is let through once. */
const RUN = 30, FALL = 100, SLACK = 3, LEAP = 40;
/** How many hits one shot can account for: a round that goes through somebody and out the other side hits the next. */
const HITS = 3;
/** Fastest and slowest a gun's round may be said to fly, as a share of what it flies at. */
const FASTEST = 1.3, SLOWEST = 0.7;
/** Farthest anything flies. */
const RANGE = 420;

/** A gun by the id it fires under, the ramrod too. */
const BY_ID = (id: string): Pick<Rifle, "id" | "name" | "cycle" | "velocity" | "drop" | "power" | "damage" | "falloff" | "pellets" | "bead" | "throws"> | undefined => weaponOf(id) ?? (id === RAMROD.id ? { ...RAMROD, cycle: 1 } : undefined);
const BY_NAME = new Map<string, NonNullable<ReturnType<typeof BY_ID>>>([...GUNS.map((r) => [r.name, r] as const), [RAMROD.name, { ...RAMROD, cycle: 1 }]]);
const BLADES = new Map<string, Knife>([...KNIVES, ...RIFLES.flatMap((r) => r.flint?.bayonet ?? [])].map((k) => [k.name, k]));
const BLASTS = new Map<string, Nade>(Object.values(NADES).map((n) => [n.name, n]));

export interface Shot { at: number; o: V; d: V; speed: number; drop: number; w: string; hits: number }
interface Fix { at: number; x: number; y: number; z: number; tall: number; yaw: number }
/** Somebody to judge, as far as the judging needs them. */
export interface Who { ledger: Ledger; pos: THREE.Vector3; tall: number; team: number }

/** The point `p` nearest the line from `a` to `b`, and how far off it is. */
const toSegment = (p: THREE.Vector3, a: THREE.Vector3, b: THREE.Vector3) => { const ab = b.clone().sub(a), k = Math.min(1, Math.max(0, p.clone().sub(a).dot(ab) / (ab.lengthSq() || 1))); return a.clone().addScaledVector(ab, k).distanceTo(p); };
/** Metres from `p` to the path a round takes from `o` along `d` at `speed`, pulled down at `drop` m/s², over the first `range` metres. */
export function strays(o: THREE.Vector3, d: THREE.Vector3, speed: number, drop: number, p: THREE.Vector3, range: number): number {
  const T = range / speed, n = Math.min(240, Math.max(12, Math.ceil(range / 2))), at = (t: number) => new THREE.Vector3(o.x + d.x * speed * t, o.y + d.y * speed * t - (drop * t * t) / 2, o.z + d.z * speed * t);
  let best = Infinity, a = at(0); for (let i = 1; i <= n; i++) { const b = at((T * i) / n); best = Math.min(best, toSegment(p, a, b)); a = b; } return best;
}

export class Ledger {
  shots: Shot[] = []; bursts: { at: number; kind: Nade["id"]; p: V }[] = []; private trail: Fix[] = []; private due = new Map<string, number>(); private last: { at: number; p: V } | null = null; private leaps = -Infinity;
  /** Where they stood just now, and how tall. Null before the first word. */
  get fix() { return this.trail.at(-1) ?? null; }
  /** Back to nothing known, as after a spawn. */
  clear(now: number, p: V, tall: number) { this.trail = [{ at: now, x: p[0], y: p[1], z: p[2], tall, yaw: 0 }]; this.last = { at: now, p }; this.leaps = -Infinity; }
  /** They said they're teleporting, so one long step is allowed. */
  leap(now: number) { this.leaps = now; }
  /** Whether they could have got to `p`, and if so notes it. */
  move(now: number, p: V, tall: number, yaw = 0): boolean {
    const l = this.last, dt = Math.max(0.05, l ? now - l.at : 0);
    if (l) { const side = Math.hypot(p[0] - l.p[0], p[2] - l.p[2]), up = Math.abs(p[1] - l.p[1]), free = now - this.leaps < KEEP ? LEAP : 0; if (side > RUN * dt + SLACK + free || up > FALL * dt + SLACK + free) return false; }
    this.last = { at: now, p }; this.trail.push({ at: now, x: p[0], y: p[1], z: p[2], tall, yaw }); while (this.trail.length > 1 && now - this.trail[0]!.at > KEEP) this.trail.shift(); return true;
  }
  /** Whether a gun could have fired just now. Each gun has its own pace, with a little room for messages that come bunched, and no gun's pace is anybody's but the gun's. */
  fire(now: number, w: string, cycle: number, room = 0.25): boolean {
    const checks: [string, number, number][] = [[w, cycle * 0.85, room], ["*", 0.03, 0.15]];
    if (checks.some(([k, , r]) => (this.due.get(k) ?? -Infinity) - now > r)) return false;
    for (const [k, gap] of checks) this.due.set(k, Math.max(this.due.get(k) ?? -Infinity, now) + gap); return true;
  }
  /** The body that stood in the last stretch before `now`: from their feet to the top of their head, one for each message heard. */
  bodies(now: number, back = LAG, fwd = 0.1): [THREE.Vector3, THREE.Vector3][] {
    const body = (f: Fix): [THREE.Vector3, THREE.Vector3] => f.tall < 0.9 ? [new THREE.Vector3(f.x + Math.sin(f.yaw) * 0.8, f.y + 0.4, f.z + Math.cos(f.yaw) * 0.8), new THREE.Vector3(f.x - Math.sin(f.yaw) * 0.8, f.y + 0.4, f.z - Math.cos(f.yaw) * 0.8)] : [new THREE.Vector3(f.x, f.y, f.z), new THREE.Vector3(f.x, f.y + f.tall, f.z)];
    const out = this.trail.filter((f) => f.at >= now - back && f.at <= now + fwd).map(body);
    return out.length ? out : this.trail.slice(-1).map(body);
  }
  /** How near `p` comes to anywhere somebody was in that stretch. */
  near(now: number, p: THREE.Vector3, back = LAG, fwd = 0.1) { return Math.min(Infinity, ...this.bodies(now, back, fwd).map(([a, b]) => toSegment(p, a, b))); }
  /** Forgets what is too old to count for anything. */
  tidy(now: number) { this.shots = this.shots.filter((s) => now - s.at < KEEP); this.bursts = this.bursts.filter((b) => now - b.at < KEEP); }
}

export interface Claim { gun: string; zone: Zone; p: V; damage: number }
/** What was found: how much it does, or why it's dropped. */
export type Verdict = { damage: number } | { no: string };

/** Whether a hit somebody claims could have happened, and what it does. Nothing here trusts the shooter's own number except to cap what a pellet or a ricochet can add up to. */
export function judge(world: Collision, now: number, by: Who, victim: Who, m: Claim): Verdict {
  const blade = BLADES.get(m.gun), blast = BLASTS.get(m.gun), gun = BY_NAME.get(m.gun), p = new THREE.Vector3(...m.p);
  if (blade) {
    // as near as the arm can reach, and no faster than it swings. The knife's own pace is checked when it comes up
    if (!by.ledger.fire(now, blade.id, blade.swing, 0.4)) return { no: "too quick" };
    if (victim.ledger.near(now, by.pos.clone().setY(by.pos.y + 1)) > blade.reach + 3.5) return { no: "out of reach" };
    return { damage: Math.min(m.damage, most(m.gun, m.zone, by.pos.distanceTo(victim.pos))) };
  }
  if (blast) {
    // a burst of theirs that went off lately, near enough to somebody who was in the open to it
    const b = by.ledger.bursts.find((x) => NADES[x.kind] === blast && now - x.at < 1.5); if (!b || !blast.damage) return { no: "no blast" };
    const at = new THREE.Vector3(...b.p), D = victim.ledger.bodies(now).reduce((best, [a, top]) => Math.min(best, at.distanceTo(a), at.distanceTo(top), at.distanceTo(a.clone().lerp(top, 0.66))), Infinity);
    const seen = victim.ledger.bodies(now).some(([a, top]) => world.clear(at, a.clone().lerp(top, 0.66)) || world.clear(at, top));
    if (D > blast.radius || !seen) return { no: D > blast.radius ? "out of the blast" : "behind cover" }; return { damage: Math.min(m.damage, blastAt(blast, D)) };
  }
  if (!gun) return { no: "no such gun" };
  // a shot of theirs, of that gun, that is on its way or has just got there
  if (victim.ledger.near(now, p) > BODY) return { no: "not where they were" };
  for (const s of by.ledger.shots) {
    if (s.hits >= HITS || BY_ID(s.w)?.name !== m.gun) continue;
    const o = new THREE.Vector3(...s.o), d = new THREE.Vector3(...s.d), range = o.distanceTo(p), fly = range / s.speed;
    if (range > RANGE || now - s.at < fly - LAG || now - s.at > fly + LAG + 1) continue;
    // from where they stood when they fired
    if (by.ledger.near(s.at, o, 0.5, 0.2) > MUZZLE) continue;
    // along the way the round goes: an arc, except for a ball that bounces
    if (!gun.bead && strays(o, d, s.speed, s.drop, p, range + 2) > ARC + range * 0.01) continue;
    // through nothing, or only what the gun can chew through
    let share = 1; if (!world.clear(o, p, -1, by.team)) { const spent = needed(world, o, p, { velocity: s.speed, drop: s.drop }, by.team); if (spent > gun.power * 1.25) continue; share = through(spent, gun.power); }
    s.hits++;
    const metres = range, claimed = m.damage, cap = most(m.gun, m.zone, by.pos.distanceTo(victim.pos)) * share;
    // a gun that sends pellets or bounces its ball can only be capped. Everything else does what its gun does
    const own = gun.pellets || gun.bead ? Math.min(claimed, cap) : gun.damage[m.zone] * fade(gun, metres) * share;
    return { damage: Math.max(0, own) };
  }
  return { no: "no such shot" };
}

/** Takes a shot into the books if its gun could have fired it, with the speed and drop kept to what the gun does. */
export function record(by: Who, now: number, m: { o: V; d: V; speed: number; w: string; drop: number }): boolean {
  const g = BY_ID(m.w); if (!g || !by.ledger.fire(now, g.id, g.cycle)) return false;
  if (by.ledger.fix && by.ledger.near(now, new THREE.Vector3(...m.o), 0.5, 0.2) > MUZZLE) return false;
  by.ledger.shots.push({ at: now, o: m.o, d: m.d, speed: Math.min(g.velocity * FASTEST, Math.max(g.velocity * SLOWEST, m.speed)), drop: Math.min(g.drop * FASTEST, Math.max(0, m.drop)), w: m.w, hits: 0 }); by.ledger.tidy(now); return true;
}
