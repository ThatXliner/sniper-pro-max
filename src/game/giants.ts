import * as THREE from "three";
import type { Collision } from "../engine/world";
import { noTags, type Actor, type Hit, type Part, type Person } from "./actor";
import type { Bot } from "./bots";
import { KNIVES, RIFLES } from "./config";
import { JOINTS, type Joint, type Rig } from "./rig";
import type { Base } from "./bases";
import type { Breed, Defenses } from "./zombies";
import type { Big } from "../net/protocol";

export type { Part };
/** What sets the ones too big for the gates apart: they walk lanes of their own, stop outside and reach over. */
export interface Giant {
  /** metres it reaches from where it stands, flat, and how high */ reach: number; high: number;
  /** what a knee and a wrist take before they give, for one that has them marked */ knee?: number; wrist?: number;
  /** its arm comes down on a spot: seconds it's held up first, how wide it lands, what it does to somebody in the middle of that and to a defence, and seconds between blows */ slam: { wind: number; radius: number; damage: number; breach: number; every: number };
  /** what it throws at somebody it can't reach */ rock: { wind: number; flight: number; radius: number; damage: number; every: number };
  /** it takes hold of somebody: seconds the hand takes to get there, how near its middle you're caught, health it squeezes out a second, and seconds between tries */ grab?: { wind: number; radius: number; squeeze: number; every: number };
  /** dead on its feet it sways this long, takes this long to come down, and crushes what's this near the middle of it */ sway: number; drop: number; wide: number;
  /** seconds it takes to climb out of the ground */ rise: number;
}
/** What one is doing with its arms. `at` is where it lands, and `side` which hand. Held, `t` runs from when it closed. */
export interface Act { kind: "slam" | "rock" | "grab" | "hold"; t: number; at: THREE.Vector3; side: 0 | 1; who: number }
/** One on its way down, or lying there. */
export interface Fall { t: number; /** which way along the ground */ x: number; z: number; /** radians from upright it comes to rest at, against a wall or flat */ rest: number; by: Actor; landed: boolean }
export interface Stand { knees: [number, number]; wrists: [number, number]; act: Act | null; cool: number; clutch: number; lane: number; leg: number; off: number; fall: Fall | null; /** goes up with every blow that lands, for whoever shows them */ blows: number; last: Act | null }

const stands = new WeakMap<Bot, Stand>();
const BREED = new WeakMap<Bot, Breed>();
export const standOf = (b: Bot) => stands.get(b);
export const fit = (g: Giant): Stand => ({ knees: [g.knee ?? Infinity, g.knee ?? Infinity], wrists: [g.wrist ?? Infinity, g.wrist ?? Infinity], act: null, cool: 2, clutch: 6, lane: 0, leg: 1, off: 0, fall: null, blows: 0, last: null });
/** A body is a fresh one of these, or not one at all. */
export function stand(b: Bot, breed: Breed) { if (breed.giant) { stands.set(b, fit(breed.giant)); BREED.set(b, breed); } else stands.delete(b); }

const A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3(), DOWN = new THREE.Vector3(0, -1, 0);
const sideOf = (p: Part): 0 | 1 => (p.endsWith("R") ? 1 : 0);
/** Where each soft place is, by part. The hand that's off has none. */
export function placeOf(b: Bot, breed: Breed, i: number, out: THREE.Vector3): THREE.Vector3 {
  const s = breed.scale, p = breed.spots![i]!, { j, fwd } = b.rig; return out.copy(j[p.joint]).addScaledVector(fwd, p.out * s).setY(j[p.joint].y + p.up * s);
}
/** Whether a soft place is still there to hit. */
export const bare = (b: Bot, breed: Breed, i: number) => { const part = breed.spots![i]!.part, st = stands.get(b); return !st || !part?.startsWith("wrist") || st.wrists[sideOf(part)]! > 0; };
/** Whether anybody has its limbs where they should be. A room and a simulation don't. */
const posed = (b: Bot, breed: Breed) => !!b.rig.j && b.rig.j.head.y - b.pos.y > breed.scale * 0.5;
/** Which part a hit is on: what the screen it was seen on says, as only that one knows how the limbs were. */
const partOf = (b: Bot, breed: Breed, h: Hit) => h.part ?? partAt(b, breed, h.point);
/** The same, for a screen to tell a room. */
export const partHit = (b: Bot, h: Hit): Part | undefined => { const breed = BREED.get(b); return breed && stands.has(b) && h.zone === "head" ? partAt(b, breed, h.point) : undefined; };
/** Which part a hit at `p` is on. With nobody posing it, that goes by how high up it is. */
export function partAt(b: Bot, breed: Breed, p: THREE.Vector3): Part {
  if (!posed(b, breed)) { const up = (p.y - b.pos.y) / breed.scale; return breed.giant?.knee && up < 0.75 ? ((p.x - b.pos.x) * Math.cos(b.yaw) - (p.z - b.pos.z) * Math.sin(b.yaw) > 0 ? "kneeR" : "kneeL") : "core"; }
  let best: Part = "core", bd = Infinity; breed.spots!.forEach((s, i) => { if (!bare(b, breed, i)) return; const d = placeOf(b, breed, i, A).distanceTo(p) - s.r * breed.scale; if (d < bd) { bd = d; best = s.part ?? "core"; } }); return best;
}
/** Everything that cuts, by name: that is all a room is told of a hit. */
export const BLADES = new Set([...KNIVES.map((k) => k.name), ...RIFLES.flatMap((r) => (r.flint ? [r.flint.bayonet.name] : []))]);
/** What a blade takes off a knee. One cut has a hand off. */
const HACK = 900;
/** What a blast by its feet does to its knees, for each point of what it does to the rest. */
const ROCKED = 3;
const LETHAL = 1e5;
/** Seconds somebody gets to themselves after a blow meant for them, and how near the path of one coming down (m) they're left alone. */
const SPARES = 5, BESIDE = 6;
/** How near somebody the small ones have to be for a giant to leave it to them (m): what one covers while a rock is on its way. */
const SWARMED = 22;
/** What one of them coming down on you does. */
const CRUSH = 400;
/** What a hit takes off the whole of one, once its parts have had their say. */
export function dealt(b: Bot, breed: Breed, h: Hit): number {
  const st = stands.get(b), blade = BLADES.has(h.weapon); if (!st) return h.damage;
  if (h.tags?.by === "blast") return Math.min(...st.knees) - h.damage * ROCKED <= 0 ? LETHAL : h.damage;
  if (h.zone !== "head") return h.damage * breed.hide;
  const part = partOf(b, breed, h); if (part === "nape") return blade ? LETHAL : h.damage; if (part === "core") return blade ? h.damage * 0.3 : h.damage;
  if (part.startsWith("knee")) return st.knees[sideOf(part)]! - (blade ? HACK : h.damage) <= 0 ? LETHAL : h.damage * 0.1;
  return h.damage * 0.1;
}
/** The same hit on the part it met. */
export function mark(b: Bot, breed: Breed, h: Hit) {
  const st = stands.get(b); if (!st) return; if (h.tags?.by === "blast") { st.knees[0] -= h.damage * ROCKED; st.knees[1] -= h.damage * ROCKED; return; } if (h.zone !== "head") return;
  const part = partOf(b, breed, h), i = sideOf(part), blade = BLADES.has(h.weapon);
  if (part.startsWith("knee")) st.knees[i] -= blade ? HACK : h.damage; else if (part.startsWith("wrist") && st.wrists[i]! > 0) { st.wrists[i] = Math.max(0, st.wrists[i]! - (blade ? LETHAL : h.damage)); if (!st.wrists[i]) lose(st, i); }
}
/** A hand is off: whatever it was doing, or had hold of, it lets go. */
export function lose(st: Stand, i: 0 | 1) { st.wrists[i] = 0; if (st.act?.side === i) { st.act = null; st.cool = Math.max(st.cool, 2); } }
/** Starts one falling the way the hit that killed it says: a leg or its neck gives and it goes on its face, and worn down it goes over backwards onto whatever followed it. */
export function topple(b: Bot, breed: Breed, h: Hit, world: Collision | null) {
  const st = stands.get(b); if (!st) return; const back = h.tags?.by !== "blast" && partOf(b, breed, h) === "core" ? -1 : 1, x = -Math.sin(b.yaw) * back, z = -Math.cos(b.yaw) * back; st.act = null; st.fall = { t: 0, x, z, rest: world ? resting(b.pos, x, z, breed.scale * 1.75, world) : 1.5, by: h.from, landed: false };
}
/** How far over one can go before there's something in the way: a wall it falls against holds it up. */
function resting(p: THREE.Vector3, x: number, z: number, tall: number, world: Collision) {
  let rest = 1.5; for (let d = 1.5; d < tall; d += 1) { const hit = world.cast(A.set(p.x + x * d, p.y + tall, p.z + z * d), DOWN, tall * 2), up = (hit ? hit.point.y : p.y) - p.y + 0.4; if (up > 0.8) rest = Math.min(rest, Math.max(0.25, Math.atan2(d, up))); } return rest;
}
/** How far over one is now, in radians: it sways, and then it goes, slowly and then all at once. */
export function leanOf(f: Fall, g: Giant) { if (f.t < g.sway) { const k = f.t / g.sway; return 0.05 * k + 0.05 * Math.sin(k * 9) * (1 - k * 0.5); } const k = Math.min(1, (f.t - g.sway) / g.drop); return 0.05 + (f.rest - 0.05) * k ** 2.6; }
/** Where along one that's down the middle of it lies, `k` of the way from its feet to its head. */
export const along = (b: Bot, f: Fall, tall: number, k: number, out: THREE.Vector3) => out.set(b.pos.x + f.x * Math.sin(f.rest) * tall * k, b.pos.y + Math.cos(f.rest) * tall * k, b.pos.z + f.z * Math.sin(f.rest) * tall * k);

/** What a giant needs of the horde it walks with. */
export interface Ground {
  /** where they are now, which grows */ base(): Base; wards: Defenses; world: Collision; roll(): number; bots: readonly Bot[]; people(): readonly Person[];
  /** shoves one aside */ shove(z: Bot, x: number, y: number): void; /** kills one under something */ crush(z: Bot, at: THREE.Vector3, by: Actor, weapon: string): void;
  mauled(z: Bot, who: Person, h: Hit, dead: boolean): void;
}
const flat = (a: THREE.Vector3, b: THREE.Vector3) => Math.hypot(a.x - b.x, a.z - b.z);
/** Runs the big ones, wherever the horde is run. */
export class Giants {
  constructor(private g: Ground) {}
  /** Joins one that's put down somewhere to the nearest lane, on its way in. */
  join(b: Bot, breed: Breed, at: THREE.Vector3) { const st = stands.get(b)!; let bd = Infinity; this.g.base().lanes.forEach((_, n) => { const way = this.way({ ...st, lane: n }, breed); way.forEach(([x, , z], i) => { const from = way[i - 1]; if (!from) return; const dx = x - from[0], dz = z - from[2], k = THREE.MathUtils.clamp(((at.x - from[0]) * dx + (at.z - from[2]) * dz) / (dx * dx + dz * dz), 0, 1), d = Math.hypot(from[0] + dx * k - at.x, from[2] + dz * k - at.z); if (d < bd) { bd = d; st.lane = n; st.leg = i; } }); }); return at; }
  /** Picks a lane for one and gives back where it comes up. The smaller sort walks beside the middle of it. */
  place(b: Bot, breed: Breed): THREE.Vector3 {
    const st = stands.get(b)!, { lanes } = this.g.base(), roll = this.g.roll; st.lane = Math.floor(roll() * lanes.length); st.leg = 1; st.off = (roll() - 0.5) * Math.max(0, 11 - breed.scale) * 0.6; return new THREE.Vector3(...lanes[st.lane]![0]!);
  }
  /** The walls have changed: one that had got where it was going goes on to where that is now. */
  turn(b: Bot, breed: Breed) { const st = stands.get(b)!; st.leg = Math.min(st.leg, this.way(st, breed).length - 1); }
  /** Metres to where it stops. */
  left(b: Bot, breed: Breed) { const st = stands.get(b)!, way = this.way(st, breed); let d = 0, at = b.pos; for (let i = st.leg; i < way.length; i++) { const p = B.set(...way[i]!); d += Math.hypot(p.x - at.x, p.z - at.z); at = A.copy(p); } return d; }
  /** The whole lane for a colossal one. A smaller one goes on up to the foot of the wall. */
  private way(st: Stand, breed: Breed) { const { lanes, close } = this.g.base(); return breed.giant!.knee ? lanes[st.lane]! : [...lanes[st.lane]!, close[st.lane]!]; }
  /** The floor under a foot that steps over what's only knee high to it. */
  private floor(x: number, y: number, z: number, breed: Breed) { const h = this.g.world.cast(A.set(x, y + breed.scale * 0.35, z), DOWN, breed.scale); return h ? h.point.y : y; }

  think(b: Bot, breed: Breed, speed: number, dt: number) {
    const g = breed.giant!, st = stands.get(b)!, near = this.g.people(); st.cool -= dt; st.clutch -= dt; this.trample(b, breed);
    if (st.act) { b.vel.set(0, 0, 0); this.work(b, breed, st, st.act, near, dt); return; }
    const end = this.move(b, breed, st, speed, dt); if (st.cool > 0) return; const free = near.filter((p) => !this.beset(p));
    // somebody in reach first, then what's in the way, and somebody far off only once it has nowhere left to go
    let who: Person | null = null, bd = g.reach; for (const p of free) { const d = flat(p.pos, b.pos); if (d < bd && Math.abs(p.pos.y - b.pos.y) < g.high && this.reaches(b, breed, p)) { bd = d; who = p; } }
    if (who) { if (g.grab && st.wrists[0] > 0 && st.clutch <= 0) { this.aim(st, g, "grab", who, 0); return; } const hand = st.wrists[1] > 0 ? 1 : 0; if (st.wrists[hand]! > 0) { this.aim(st, g, "slam", who, hand); return; } }
    if (!end) return; const hand = st.wrists[1] > 0 ? 1 : 0;
    let at = -1, wd = g.reach; this.g.wards.list.forEach((w, i) => { const d = this.g.wards.standing(i) && !w.plan.wall ? flat(w.at, b.pos) : Infinity; if (d < wd) { wd = d; at = i; } }); if (at >= 0) { this.begin(st, "slam", this.g.wards.list[at]!.at, hand, 0); return; }
    if (!st.wrists[hand]) return; let far: Person | null = null; bd = 90; for (const p of free) { const d = flat(p.pos, b.pos); if (d < bd && this.open(p.pos) && this.spies(b, breed, p) && !this.swarmed(p)) { bd = d; far = p; } } if (far) this.aim(st, g, "rock", far, hand);
  }
  private now = 0; tick(dt: number) { this.now += dt; }
  /** when each person may next have something aimed at them */ private spared = new Map<number, number>();
  /** Whether somebody is still getting out of the way of the last blow meant for them, or has only just. They take turns, however many of them there are: a blow is there to be dodged, and two at once from different sides, or one straight after another, can't be. */
  private beset(p: Person) { if ((this.spared.get(p.id) ?? 0) > this.now) return true; for (const z of this.g.bots) { const f = z.alive ? null : stands.get(z)?.fall; if (f && !f.landed && this.under(z, BREED.get(z)!, f, p.pos, BESIDE)) return true; } return false; }
  /** Starts a blow meant for somebody. */
  private aim(st: Stand, g: Giant, kind: "slam" | "rock" | "grab", p: Person, side: 0 | 1) { const w = kind === "slam" ? g.slam : kind === "rock" ? g.rock : g.grab!; this.spared.set(p.id, this.now + w.wind + ("flight" in w ? w.flight : 0) + SPARES); this.begin(st, kind, p.pos, side, kind === "grab" ? p.id : 0); }
  private begin(st: Stand, kind: Act["kind"], at: THREE.Vector3, side: 0 | 1, who: number) { st.act = { kind, t: 0, at: at.clone(), side, who }; }
  /** Nothing over their head, so something can come down on them. */
  private open(p: THREE.Vector3) { return this.g.world.clear(A.copy(p).setY(p.y + 1.7), B.copy(p).setY(p.y + 24), -1, 0); }
  /** Whether it can see somebody over whatever is between them, so anybody it throws at can see it too. */
  private spies(b: Bot, breed: Breed, p: Person) { return this.g.world.clear(A.copy(b.pos).setY(b.pos.y + breed.scale * 1.6), p.head(B), -1, 0); }
  /** The small ones have got to somebody: no rocks into the middle of that. */
  private swarmed(p: Person) { for (const z of this.g.bots) if (z.alive && !stands.has(z) && z.pos.distanceToSquared(p.pos) < SWARMED ** 2) return true; return false; }
  private reaches(b: Bot, breed: Breed, p: Person) { return this.open(p.pos) || this.g.world.clear(A.copy(b.pos).setY(b.pos.y + breed.scale * 0.8), p.chest(B), -1, 0); }
  private move(b: Bot, breed: Breed, st: Stand, speed: number, dt: number) {
    const way = this.way(st, breed); let to = way[st.leg]; if (!to) { b.vel.set(0, 0, 0); return true; }
    const last = st.leg === way.length - 1, prev = way[st.leg - 1]!, dx0 = to[0] - prev[0], dz0 = to[2] - prev[2], L0 = Math.hypot(dx0, dz0) || 1, off = last ? 0 : st.off, dx = to[0] - (dz0 / L0) * off - b.pos.x, dz = to[2] + (dx0 / L0) * off - b.pos.z, L = Math.hypot(dx, dz);
    if (L < 0.4) { st.leg++; return st.leg >= way.length; }
    const go = Math.min(L, speed * dt), ux = dx / L, uz = dz / L; if (this.crowded(b, breed, ux, uz)) { b.vel.set(0, 0, 0); return true; } b.pos.x += ux * go; b.pos.z += uz * go; b.pos.y += THREE.MathUtils.clamp(this.floor(b.pos.x, b.pos.y, b.pos.z, breed) - b.pos.y, -2.5 * dt, 2.5 * dt); b.vel.set(ux * speed, 0, uz * speed); this.face(b, ux, uz, 0.9 * dt); return false;
  }
  /** Another of them is standing where this one is about to: it waits behind. */
  private crowded(b: Bot, breed: Breed, ux: number, uz: number) { for (const z of this.g.bots) { if (z === b || !z.alive || !stands.has(z)) continue; const dx = z.pos.x - b.pos.x, dz = z.pos.z - b.pos.z, d = Math.hypot(dx, dz), room = 0.32 * (breed.scale + BREED.get(z)!.scale); if (d < room && (d < 0.01 ? z.id < b.id : dx * ux + dz * uz > 0.3 * d)) return true; } return false; }
  private face(b: Bot, x: number, z: number, most: number) { const by = Math.atan2(-x, -z) - b.yaw, a = Math.atan2(Math.sin(by), Math.cos(by)); b.yaw += THREE.MathUtils.clamp(a, -most, most); }
  /** Everybody at its feet is pushed out from under them, and round it for as long as they're walking into it, half of them each way. One that finds no way through on its side tries the other. */
  private trample(b: Bot, breed: Breed) { const r = 0.27 * breed.scale; for (const z of this.g.bots) { if (z === b || !z.alive) continue; const dx = z.pos.x - b.pos.x, dz = z.pos.z - b.pos.z, d = Math.hypot(dx, dz); if (d < r && d > 1e-3 && !stands.has(z)) { const out = Math.min(0.15, r - d) / d, round = z.vel.x * dx + z.vel.z * dz > 0 ? 0 : (0.06 / d) * ((z.id + Math.floor(this.now / 8)) % 2 ? 1 : -1); this.g.shove(z, dx * out + dz * round, dz * out - dx * round); } } }
  private hit(b: Bot, breed: Breed, p: Person, damage: number) { const dir = new THREE.Vector3().subVectors(p.pos, b.pos).setY(0).normalize(), h: Hit = { zone: "torso", point: p.chest(new THREE.Vector3()), dir, damage, from: b, weapon: breed.weapon, distance: flat(p.pos, b.pos), tags: noTags() }; this.g.mauled(b, p, h, p.hurt(h)); }
  private work(b: Bot, breed: Breed, st: Stand, a: Act, near: readonly Person[], dt: number) {
    const g = breed.giant!; a.t += dt; D.subVectors(a.at, b.pos); if (a.kind !== "hold") this.face(b, D.x, D.z, 1.6 * dt);
    const done = (cool: number) => { st.last = a; st.blows++; st.act = null; st.cool = cool; };
    if (a.kind === "hold") {
      const p = near.find((q) => q.id === a.who); if (!p || !g.grab) { st.act = null; st.cool = 3; st.clutch = g.grab?.every ?? 9; return; }
      if (Math.floor(a.t * 4) !== Math.floor((a.t - dt) * 4)) this.hit(b, breed, p, g.grab.squeeze / 4); return;
    }
    if (a.kind === "grab") {
      // the hand follows for the first half of its way and is committed after that, so a step aside late is what beats it
      const w = g.grab!, p = near.find((q) => q.id === a.who); if (p && a.t < w.wind * 0.55) a.at.lerp(p.pos, 1 - Math.exp(-5 * dt)); if (a.t < w.wind) return;
      st.clutch = w.every; if (p && p.pos.distanceTo(a.at) < w.radius && flat(p.pos, b.pos) < g.reach + 2) { st.last = a; st.blows++; st.act = { kind: "hold", t: 0, at: a.at, side: a.side, who: a.who }; } else done(1.6); return;
    }
    const w = a.kind === "slam" ? g.slam : g.rock; if (a.t < w.wind + ("flight" in w ? w.flight : 0)) return;
    for (const p of near) { const d = p.pos.distanceTo(a.at); if (d < w.radius) this.hit(b, breed, p, w.damage * (1 - 0.6 * (d / w.radius))); }
    if (a.kind === "slam") this.g.wards.list.forEach((_, i) => { if (this.g.wards.off(i, a.at) < w.radius) this.g.wards.hurt(i, g.slam.breach * this.g.wards.feels(i)); }); done(w.every);
  }
  /** Everything on its way down, for anybody working out where not to stand: `hits` says whether somewhere is under it, `left` how many seconds there are to be gone, and `harm` what it does to somebody who isn't. */
  perils(): { left: number; harm: number; hits(p: THREE.Vector3): boolean }[] {
    const out: { left: number; harm: number; hits(p: THREE.Vector3): boolean }[] = []; for (const b of this.g.bots) { const st = stands.get(b), g = BREED.get(b)?.giant; if (!st || !g) continue; const a = st.act, f = st.fall, breed = BREED.get(b)!;
      if (b.alive && a && a.kind !== "hold") { const w = a.kind === "slam" ? g.slam : a.kind === "rock" ? g.rock : g.grab!, t = w.wind + ("flight" in w ? w.flight : 0) - a.t; out.push({ left: t, harm: "damage" in w ? w.damage : 100, hits: (p) => p.distanceTo(a.at) < w.radius + 0.3 }); }
      if (!b.alive && f && !f.landed) out.push({ left: g.sway + g.drop - f.t, harm: CRUSH, hits: (p) => this.under(b, breed, f, p, 0.4) }); } return out;
  }
  /** Whether somewhere is under one once it's down, or within `more` metres of that. */
  private under(b: Bot, breed: Breed, f: Fall, p: THREE.Vector3, more = 0) { const tall = breed.scale * 1.75, run = Math.sin(f.rest) * tall, d = (p.x - b.pos.x) * f.x + (p.z - b.pos.z) * f.z, off = Math.abs((p.x - b.pos.x) * f.z - (p.z - b.pos.z) * f.x); if (d < -1 - more || d > run + 1 + more || off > breed.giant!.wide + more) return false; const y = b.pos.y + Math.cos(f.rest) * tall * (d / Math.max(0.1, run)); return p.y < y + 1.2; }
  /** One step of one that's dead and on its way down. What's under it when it lands is crushed, whoever's side it's on. */
  fall(b: Bot, breed: Breed, dt: number) {
    const f = stands.get(b)?.fall, g = breed.giant!; if (!f) return; f.t += dt; if (f.landed || f.t < g.sway + g.drop) return; f.landed = true; const tall = breed.scale * 1.75, under = (p: THREE.Vector3) => this.under(b, breed, f, p);
    for (const z of this.g.bots) if (z !== b && z.alive && !stands.has(z) && under(z.pos)) this.g.crush(z, along(b, f, tall, 0.5, new THREE.Vector3()).setY(z.pos.y + 3), f.by, breed.weapon);
    for (const p of this.g.people()) if (under(p.pos)) this.hit(b, breed, p, CRUSH);
    this.g.wards.list.forEach((w, i) => { if (under(w.at)) this.g.wards.hurt(i, g.slam.breach * 1.5 * this.g.wards.feels(i)); });
  }
}

// ---------------------------------------------------------------- how they hold themselves

const smooth = THREE.MathUtils.smoothstep, H = new THREE.Vector3(), R1 = new THREE.Vector3();
/** How far through its blow one is, for its arms: 0 hanging, 1 right up, then down past 0 to -1 where it lands. */
export function swing(a: Act, g: Giant): number { const w = a.kind === "slam" ? g.slam.wind : g.rock.wind; return a.t < w - 0.22 ? smooth(a.t, 0, w * 0.6) : a.t < w ? THREE.MathUtils.lerp(1, -1, (a.t - w + 0.22) / 0.22) : -1; }
/** Puts the arms of one where what it's doing has them, after it has been posed at a soldier's size in a world as much smaller as it is bigger. */
export function arms(b: Bot, breed: Breed, r: Rig) {
  const s = breed.scale, st = stands.get(b), a = st?.act, g = breed.giant!, sway = Math.sin(b.phase * Math.PI * 2) * 0.16, recent = !a && st?.last && st.last.kind !== "grab" && st.cool > (st.last.kind === "slam" ? g.slam : g.rock).every - 0.7;
  for (const i of [0, 1] as const) {
    const side = i ? 1 : -1, busy = a && (a.side === i || a.kind === "slam" || a.kind === "rock"); let k = 0.93, up = -1.5 + side * sway, out = 0.42, ahead = 0.5 + side * sway;
    if (busy && a.kind !== "grab" && a.kind !== "hold") { const w = swing(a, g); up = w > 0 ? THREE.MathUtils.lerp(-1.2, 2.6, w) : THREE.MathUtils.lerp(0.4, -1.1, -w); ahead = w > 0 ? 0.6 : 1.5; out = 0.22; k = 0.96; } else if (recent) { up = -1.1; ahead = 1.4; out = 0.2; k = 0.96; }
    if (a && a.side === i && (a.kind === "grab" || a.kind === "hold")) { H.copy(a.at).divideScalar(s); H.y += 1 / s; if (a.kind === "grab") { const go = smooth(a.t, 0.15, g.grab!.wind); r.reach(i, b.yaw, H, go); } else { R1.set(-Math.sin(b.yaw) * 0.42 - Math.cos(b.yaw) * 0.12, 0, -Math.cos(b.yaw) * 0.42 + Math.sin(b.yaw) * 0.12).add(r.j.chest); R1.y += 0.12; r.reach(i, b.yaw, R1, smooth(a.t, 0, 0.8), H); } }
    else r.swing(i, b.yaw, out, up, ahead, k);
  }
  r.arrange();
}


// ---------------------------------------------------------------- having hold of one

const LEAN = new THREE.Quaternion(), AXLE = new THREE.Vector3(), OUT = new THREE.Vector3();
/** Tips a place on one over with it as it falls. */
export function leant(b: Bot, breed: Breed, p: THREE.Vector3) { const f = stands.get(b)?.fall; if (!f || !breed.giant) return p; return p.sub(b.pos).applyQuaternion(LEAN.setFromAxisAngle(AXLE.set(f.z, 0, -f.x), leanOf(f, breed.giant))).add(b.pos); }
/** Holds on to one at `at`: gives back where that place on it has got to whenever it's asked, as the nearest of its joints carries it along. */
export function cling(b: Bot, breed: Breed, at: THREE.Vector3): (out: THREE.Vector3) => void {
  let joint: Joint = "chest", bd = Infinity; for (const n of JOINTS) { const d = b.rig.j[n].distanceTo(at); if (d < bd) { bd = d; joint = n; } } const off = at.clone().sub(b.rig.j[joint]).applyAxisAngle(UP, -b.yaw);
  return (out) => { leant(b, breed, out.copy(OUT.copy(off).applyAxisAngle(UP, b.yaw)).add(b.rig.j[joint])); };
}
const UP = new THREE.Vector3(0, 1, 0);
/** Where in its fist somebody it's holding is: head and shoulders out of the top, so they see the wrist to cut and the face behind it. */
export function fist(b: Bot, side: 0 | 1, breed: Breed, out: THREE.Vector3) { const j = b.rig.j, w = side ? j.wrR : j.wrL, e = side ? j.elR : j.elL; out.copy(w).sub(e).setLength(0.13 * breed.scale).add(w); out.y += 0.075 * breed.scale; return out; }

// ---------------------------------------------------------------- what a room tells of them

const KINDS = ["slam", "rock", "grab", "hold"] as const, r2 = (n: number) => Math.round(n * 100) / 100, left = (n: number) => (Number.isFinite(n) ? Math.round(n) : -1), had = (n: number) => (n < 0 ? Infinity : n);
export function pack(id: number, { knees, wrists, act: a }: Stand): Big { return [id, left(Math.max(0, knees[0])), left(Math.max(0, knees[1])), left(wrists[0]), left(wrists[1]), a ? KINDS.indexOf(a.kind) + 1 : 0, r2(a?.t ?? 0), a?.side ?? 0, a?.who ?? 0, r2(a?.at.x ?? 0), r2(a?.at.y ?? 0), r2(a?.at.z ?? 0)]; }
/** Puts one as a room says it is. A blow that's no longer under way has landed. */
export function unpack(b: Bot, [, kl, kr, wl, wr, kind, t, side, who, x, y, z]: Big) {
  const st = stands.get(b); if (!st || st.fall) return; st.knees = [had(kl), had(kr)]; st.wrists = [had(wl), had(wr)]; const k = KINDS[kind - 1], a = st.act; if (a && a.kind === k && t >= a.t - 0.3) { a.at.set(x, y, z); if (Math.abs(a.t - t) > 0.15) a.t = t; return; }
  if (a) { st.last = a; if (a.kind !== "hold" && st.wrists[a.side] > 0) st.blows++; } st.act = k ? { kind: k, t, at: new THREE.Vector3(x, y, z), side: side ? 1 : 0, who } : null; st.cool = 9;
}
