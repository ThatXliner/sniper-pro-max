import * as THREE from "three";
import type { Collision } from "../engine/world";
import type { Person } from "./actor";
import type { Bot } from "./bots";
import type { Nav } from "./nav";
import { Ways, type Way } from "./ways";
import type { Defenses, ZombieKind } from "./zombies";

/** How far along a run, 0 to 1, they start piling onto each other. Before that they only go up a wall by hand, and only after somebody they can't walk to. */
export const PILING = 0.7;
/** Metres a second: up a wall by hand, up over a pile, and along the top. A body that lets go lies there for `daze` seconds. */
export const CLIMB: { hand: Partial<Record<ZombieKind, number>>; pile: number; along: number; daze: number } = { hand: { walker: 1.1, runner: 1.6, bomber: 0.95, titan: 0.9 }, pile: 2, along: 1.7, daze: 1.6 };
/** The shape of a pile: how much each layer adds, the most bodies side by side, metres between them, and how far each layer down reaches out from the wall. `tallest` is as high as they'll go, and a pile nobody joins for `wait` seconds is given up. */
const HEAP = { layer: 1, across: 3, side: 0.6, out: 0.34, tallest: 10.5, wait: 7, near: 5 };
/** Cells of the floor looked over in one step. */
const FLOOD = 6000;
/** Damage in one go that makes one lose its grip. */
const GRIP = 12;

/** Somewhere in a pile for one body, and the ones right under it that hold it up. */
interface Place { at: THREE.Vector3; under: number[]; who: Bot | null; /** they've got there, and can hold somebody up */ set: boolean; /** seconds since what was under it went */ loose: number }
/** Bodies stacked against something so that others can go over it. */
export interface Pile { way: Way; /** the defence it's against, or -1 for a wall */ ward: number; out: THREE.Vector3; places: Place[]; idle: number; told: boolean }
type State = { at: "climb"; way: Way; leg: 0 | 1 | 2; rate: number } | { at: "pile"; pile: Pile; place: Place; /** it's under where it goes up from */ under: boolean } | { at: "up"; wait: number } | { at: "fall"; v: THREE.Vector3; from: number };
/** What a climber needs of the mind of whoever is climbing. */
export interface Climber { kind: ZombieKind; breed: { scale: number }; speed: number; dazed: number; /** the floor under it, and seconds until it looks for its way */ floor: number; look: number }

const A = new THREE.Vector3(), B = new THREE.Vector3(), DOWN = new THREE.Vector3(0, -1, 0);
/** Moves `p` towards `to` by at most `most`. True once it's there. */
function go(p: THREE.Vector3, to: THREE.Vector3, most: number) { const d = p.distanceTo(to); if (d <= most) { p.copy(to); return true; } p.lerp(to, most / d); return false; }

/** The heap that reaches the lip of a way, bottom layer first. Null when it's too low to need one or higher than they go. */
export function heap(way: Way, ward: number, nav: Nav): Pile | null {
  const high = way.over - way.foot.y, layers = Math.max(3, Math.ceil((high - 1.1) / HEAP.layer)); if (high < 1.6 || high > HEAP.tallest + 1) return null;
  const out = new THREE.Vector3(way.foot.x - way.top.x, 0, way.foot.z - way.top.z).normalize(), side = B.set(-out.z, 0, out.x).clone(), places: Place[] = []; let below: number[] = [];
  for (let l = 0; l < layers; l++) {
    const n = Math.min(HEAP.across, layers - l), row: number[] = [];
    for (let k = 0; k < n; k++) {
      const s = (k - (n - 1) / 2) * HEAP.side, at = way.foot.clone().addScaledVector(out, (layers - 1 - l) * HEAP.out).addScaledVector(side, s); if (!l) at.y = nav.floor(at) ?? at.y; else at.y = way.foot.y + l * HEAP.layer;
      row.push(places.length); places.push({ at, who: null, set: false, loose: 0, under: [...below].sort((a, b) => places[a]!.at.distanceToSquared(at) - places[b]!.at.distanceToSquared(at)).slice(0, below.length > n ? 2 : 1) });
    }
    below = row;
  }
  return { way, ward, out, places, idle: 0, told: false };
}

/** Gets zombies up to places they can't walk to: hand over hand, and late in a run over each other's backs. */
export class Climbs {
  readonly ways: Ways; readonly piles: Pile[] = []; private at = new Map<Bot, State>(); private had = new WeakMap<Bot, number>(); private spots = new WeakMap<Person, { p: THREE.Vector3; t: number; to: readonly Way[]; wall: boolean; /** where they were when the way to them was asked for, until there's an answer */ want?: THREE.Vector3 }>(); private now = 0; /** when a pile was last given up, by where it stood */ private dud = new Map<string, number>(); private built = -1;
  /** @param from where they come from @param stage how far along the run is @param heaped a pile has got going at this defence, or at a wall for -1 */
  constructor(private world: Collision, private nav: Nav, private wards: Defenses, private from: readonly THREE.Vector3[], private stage: () => number, private heaped: (ward: number, at: THREE.Vector3) => void = () => {}, /** one has got to the top of something */ private over: (z: Bot) => void = () => {}) { this.ways = new Ways(world, nav); }

  /** Off the floor, so it isn't pushed about by the others. */
  busy(z: Bot) { return this.at.has(z); }
  /** Whether it's falling, or lying where it fell. */
  falling(z: Bot) { return this.at.get(z)?.at === "fall"; }
  /** Metres still to go for a climber, as if it were walking them at `speed`. */
  left(z: Bot, speed: number): number | null {
    const s = this.at.get(z); if (!s || s.at === "fall" || s.at === "up") return s ? 2 : null; if (s.at === "pile") return speed * 6;
    const { way: w, leg } = s, up = leg === 0 ? Math.max(0, w.over - z.pos.y) / s.rate : 0, along = leg < 2 ? Math.hypot(w.top.x - z.pos.x, w.top.z - z.pos.z) / CLIMB.along : 0; return (up + along) * speed;
  }
  /** the floor they can get to with the defences as they stand, and which stood when that was worked out */ private open: Uint8Array | null = null; private opened = -1; private opening: Generator<void, Uint8Array> | null = null;
  /** Some of the work of finding that floor again. Until it's done they go by how it was. */
  private outside() {
    if (!this.opening) { if (this.opened === this.wards.version) return; this.opened = this.wards.version; this.opening = this.nav.flood(this.from, (x, z, y) => this.wards.toll(x, z, y) > 1, FLOOD); }
    const r = this.opening.next(); if (r.done) { this.opening = null; this.open = r.value; this.ways.clear(); }
  }
  /** The ways up to somebody nobody can walk to, or up the wall under somebody they could, once they pile. */
  private to(p: Person) {
    const s = this.spots.get(p), at = this.ways.under(p.pos, A); if (s && !s.want && (this.now - s.t < 0.3 || (this.now - s.t < 4 && s.p.distanceToSquared(at) < 0.3))) return s;
    const spot = s?.want ?? at.clone(), wall = this.ways.walkable(spot), piling = this.stage() >= PILING, to = !wall ? this.ways.ask(spot) : piling ? (this.open && this.ways.ask(spot, 3, p.eye(new THREE.Vector3()), this.open))?.filter((w) => w.over - w.foot.y < HEAP.tallest && !this.dudded(w.foot)).slice(0, 1) ?? null : [];
    // until it's known they go by the last answer, or for the ground below
    if (!to) { const old = s ?? { p: spot, t: -Infinity, to: [], wall: true }; old.want = spot; this.spots.set(p, old); return old; }
    const next = { p: spot, t: this.now, to, wall }; this.spots.set(p, next); return next;
  }
  private key(p: THREE.Vector3) { return `${Math.round(p.x / 2)},${Math.round(p.z / 2)}`; }
  private dudded(p: THREE.Vector3) { return this.now - (this.dud.get(this.key(p)) ?? -99) < 20; }
  /** every place on the floor worth walking to for the sake of getting at somebody, and the foot of every wall worth piling against */ readonly goals: THREE.Vector3[] = []; readonly walls: THREE.Vector3[] = []; private leads: { way: Way; wall: boolean }[] = [];
  /** Whether this kind piles up yet. */
  piler(kind: ZombieKind) { return this.stage() >= PILING && kind !== "bomber" && kind !== "titan"; }
  /** Something was built or came down, so what they knew of the walls no longer holds, and nor does a pile against one that's gone. */
  private rebuilt() {
    this.built = this.world.stirred; this.ways.clear(); this.spots = new WeakMap(); this.opened = -1;
    for (let i = this.piles.length - 1; i >= 0; i--) { const { way: { foot, top }, ward } = this.piles[i]!; if (ward < 0 && this.world.clear(A.copy(foot).setY(foot.y + 1), B.copy(top).setY(foot.y + 1))) this.scrap(i); }
  }
  private look(up: readonly Person[]) {
    if (this.built !== this.world.stirred) this.rebuilt();
    this.goals.length = this.walls.length = this.leads.length = 0;
    for (const p of up) { const s = this.to(p); if (s.wall) this.goals.push(p.pos); else if (!s.to.length) this.goals.push(s.p); for (const way of s.to) { (s.wall ? this.walls : this.goals).push(way.foot); this.leads.push({ way, wall: s.wall }); } }
  }

  /** One step for every pile: who is holding whom, and the ones nobody is adding to any more. */
  update(dt: number, up: readonly Person[]) {
    this.now += dt; if (this.stage() >= PILING) this.outside(); this.ways.work(); this.look(up);
    for (let i = this.piles.length - 1; i >= 0; i--) {
      const h = this.piles[i]!, { places } = h; h.idle += dt; let n = 0;
      for (const p of places) {
        const s = p.who && this.at.get(p.who); if (p.who && (!p.who.alive || s?.at !== "pile" || s.place !== p)) { p.who = null; p.set = false; } if (!p.who) { p.loose = 0; continue; } n++;
        // one goes a moment after what it stood on, so a pile comes down from the bottom up
        if (p.under.some((u) => !places[u]!.set)) { if ((p.loose += dt) > 0.12) { this.drop(p.who, A.copy(h.out).multiplyScalar(1.6)); p.who = null; p.set = false; } } else p.loose = 0;
      }
      if (!h.told && n >= 3) { h.told = true; this.heaped(h.ward, h.way.foot); }
      const over = h.ward >= 0 && !this.wards.standing(h.ward), full = places.every((p) => p.set);
      if (over || !n) { if (over || h.idle > 1) { this.scrap(i); continue; } }
      if (h.idle < HEAP.wait) continue;
      // nobody else is coming. A finished one empties from the top, over the wall; one that isn't is given up
      if (full || h.told && !places.at(-1)!.who && places.some((p) => p.set) && h.way.over - Math.max(...places.filter((p) => p.set).map((p) => p.at.y)) < 1.6 + HEAP.layer) { const p = places.findLast((p) => p.set && p.who)!; this.at.set(p.who!, { at: "climb", way: h.way, leg: 0, rate: CLIMB.pile }); p.who = null; p.set = false; h.idle = HEAP.wait - 1.2; }
      else { this.dud.set(this.key(h.way.foot), this.now); this.scrap(i); }
    }
  }
  private scrap(i: number) { const [h] = this.piles.splice(i, 1); for (const p of h!.places) if (p.who) this.at.set(p.who, { at: "fall", v: new THREE.Vector3().copy(h!.out).multiplyScalar(0.8), from: p.who.pos.y }); }
  /** Makes one let go, thrown this way. */
  drop(z: Bot, v: THREE.Vector3) { const s = this.at.get(z); if (!s || s.at === "fall") return; this.at.set(z, { at: "fall", v: v.clone(), from: z.pos.y }); }
  /** Something went off: whoever is up a wall or in a pile near it, and still alive, is thrown off. */
  blast(at: THREE.Vector3, radius: number) { for (const [z] of this.at) { if (!z.alive) continue; const d = z.pos.distanceTo(at); if (d < radius + 1.5) this.drop(z, A.subVectors(z.pos, at).setY(0).normalize().multiplyScalar(4.5 * (1 - d / (radius + 3))).setY(3.2)); } }
  forget(z: Bot) { this.at.delete(z); this.had.delete(z); }

  /** Whether one has let go, and its fall if so. A hit, a flash or a blast is enough. True while it's busy falling. */
  slips(z: Bot, m: Climber, dt: number): boolean {
    const s = this.at.get(z), was = this.had.get(z) ?? z.hp; this.had.set(z, z.hp); if (!s || s.at === "up") return false;
    if (s.at !== "fall") { if (m.dazed > 0 || was - z.hp > GRIP) { const w = s.at === "climb" ? s.way : s.at === "pile" ? s.pile.way : null; this.drop(z, w ? A.set(w.foot.x - w.top.x, 0, w.foot.z - w.top.z).normalize().multiplyScalar(1.4) : A.set(0, 0, 0)); return this.slips(z, m, 0); } return false; }
    z.aim = 0; z.crouch = 1; s.v.y -= 15 * dt; const flat = Math.hypot(s.v.x, s.v.z) * dt;
    if (flat > 1e-4 && this.world.cast(A.copy(z.pos).setY(z.pos.y + 0.7), B.set(s.v.x, 0, s.v.z).normalize(), flat + 0.3)) s.v.x = s.v.z = 0;
    const h = this.world.cast(A.copy(z.pos).setY(z.pos.y + 0.6), DOWN, 0.6 + Math.max(0.05, -s.v.y * dt)); z.pos.x += s.v.x * dt; z.pos.z += s.v.z * dt; z.vel.set(s.v.x, 0, s.v.z);
    if (!h || s.v.y > 0) { z.pos.y += s.v.y * dt; if (z.pos.y > s.from - 40) return true; }
    if (h) z.pos.y = h.point.y; if (s.from - z.pos.y > 1.2) m.dazed = Math.max(m.dazed, CLIMB.daze); z.crouch = 0; this.ground(z, m); return this.at.has(z);
  }
  /** Back on its feet somewhere: on with walking, if anybody walks there. */
  private ground(z: Bot, m: Climber) { z.aim = z.crouch = 0; if (this.ways.walkable(z.pos)) { this.at.delete(z); const y = this.nav.floor(z.pos); if (y !== null) z.pos.y = y; m.floor = z.pos.y; m.look = 0; } else this.at.set(z, { at: "up", wait: 0 }); }

  /** One step for one that isn't simply walking. False leaves it to.
   * @param ward the standing defence it's up against, or -1 */
  step(z: Bot, m: Climber, prey: Person | null, ward: number, dt: number): boolean {
    const s = this.at.get(z), rate = CLIMB.hand[m.kind]; if (!rate) return false;
    if (s) { if (s.at === "climb") this.climb(z, m, s, dt); else if (s.at === "pile") this.stack(z, m, s, dt); else if (s.at === "up") this.roam(z, s, rate, prey, dt); return true; }
    if (!prey) return false; const piling = this.piler(m.kind);
    if (ward >= 0) { if (!piling || this.wards.list[ward]!.slight) return false; const h = this.piles.find((p) => p.ward === ward) ?? this.against(ward, z.pos); return !!h && this.join(z, h); }
    for (const { way: w, wall } of this.leads) {
      const d = Math.hypot(w.foot.x - z.pos.x, w.foot.z - z.pos.z); if (Math.abs(w.foot.y - z.pos.y) > 1.6) continue;
      if (piling && d < HEAP.near && !w.tight && !this.dudded(w.foot)) { let h = this.piles.find((p) => p.way.foot.distanceToSquared(w.foot) < 4); if (!h) { const made = heap(w, -1, this.nav); if (made) this.piles.push((h = made)); } if (h && this.join(z, h)) return true; if (h && d < 1.6) { z.vel.set(0, 0, 0); return true; } }
      if (!wall && d < 0.9) { this.at.set(z, { at: "climb", way: w, leg: 0, rate }); return true; }
    }
    return false;
  }
  /** The pile against a defence, from the side `from` is on, if there's room to go over the top of it. */
  private against(i: number, from: THREE.Vector3): Pile | null {
    const { plan, at } = this.wards.list[i]!, nx = Math.sin(plan.yaw), nz = Math.cos(plan.yaw), s = Math.sign((from.x - at.x) * nx + (from.z - at.z) * nz) || 1, spot = (d: number) => { const p = new THREE.Vector3(at.x + nx * d, at.y, at.z + nz * d), y = this.nav.floor(A.copy(p).setY(at.y + 0.4)); return y === null ? null : p.setY(y); };
    const foot = spot(0.75 * s), top = spot(-0.9 * s); if (!foot || !top || this.dudded(foot) || this.piles.some((h) => h.way.foot.distanceTo(foot) < 3)) return null; const way = this.ways.over(foot, top), h = way && heap(way, i, this.nav); if (h) this.piles.push(h); return h;
  }
  /** Gives one a place in a pile, or sends it over the top of a finished one. False when it has to wait its turn. */
  private join(z: Bot, h: Pile): boolean {
    const { places } = h, p = places.find((p) => !p.who && p.under.every((u) => places[u]!.set)); if (p) { p.who = z; p.set = false; h.idle = 0; this.at.set(z, { at: "pile", pile: h, place: p, under: false }); return true; }
    if (!places.every((p) => p.set)) return false; if ([...this.at.values()].some((s) => s.at === "climb" && s.way === h.way && s.leg === 0)) return false;
    h.idle = 0; this.at.set(z, { at: "climb", way: h.way, leg: 0, rate: CLIMB.pile }); return true;
  }
  private face(z: Bot, x: number, z2: number, dt: number) { const by = Math.atan2(-x, -z2) - z.yaw; z.yaw += Math.atan2(Math.sin(by), Math.cos(by)) * Math.min(1, 8 * dt); }
  private stack(z: Bot, m: Climber, s: Extract<State, { at: "pile" }>, dt: number) {
    const { pile: h, place: p } = s; this.face(z, -h.out.x, -h.out.z, dt); z.aim = 1;
    if (p.set) { z.vel.set(0, 0, 0); z.crouch = 0.55; if (h.ward >= 0) this.wards.hurt(h.ward, 2 * dt); return; }
    // round to the front of it on the floor, then up over the others
    const low = p.at.y - h.way.foot.y < 0.5; if (!s.under) { const to = low ? A.copy(p.at) : A.copy(p.at).addScaledVector(h.out, 0.9).setY(z.pos.y), was = B.copy(z.pos); to.y = this.nav.floor(z.pos) ?? z.pos.y; s.under = go(z.pos, to, m.speed * dt); z.vel.subVectors(z.pos, was).divideScalar(Math.max(dt, 1e-3)); if (!s.under) return; if (low) { z.pos.copy(p.at); p.set = true; } return; }
    z.vel.set(0, CLIMB.pile, 0); z.crouch = 0.3; if (go(z.pos, p.at, CLIMB.pile * dt)) p.set = true;
  }
  /** How far in from the foot of a way a body at height `y` can keep, as a share of the way across: right up against whatever is in front of it. */
  private hug(w: Way, y: number, off: number) {
    B.set(w.top.x - w.foot.x, 0, w.top.z - w.foot.z); const L = B.length(); if (L < 0.4 || w.tight) return 0; B.divideScalar(L); let free = L;
    for (const up of [0.3, 1.1, 2.1]) { if (y + up > w.over + 0.4) break; const h = this.world.cast(A.set(w.foot.x, y + up, w.foot.z), B, L); if (h) free = Math.min(free, h.point.distanceTo(A) - off); }
    return Math.max(0, free) / L;
  }
  /** Goes on with a climb that's nearly over while it has somebody in reach, so it stands on the edge and doesn't hang in the air. */
  settle(z: Bot, m: Climber, dt: number) { const s = this.at.get(z); if (s?.at === "climb" && s.leg) this.climb(z, m, s, dt, true); }
  private climb(z: Bot, m: Climber, s: Extract<State, { at: "climb" }>, dt: number, near = false) {
    const { way: w } = s, dx = w.top.x - z.pos.x, dz = w.top.z - z.pos.z, L = Math.hypot(dx, dz); if (L > 0.1) this.face(z, dx, dz, dt);
    if (s.leg === 0) { z.aim = 1; z.crouch = 0.25; z.vel.set(0, s.rate, 0); const inn = this.hug(w, z.pos.y, 0.4 * m.breed.scale), fx = w.foot.x + (w.top.x - w.foot.x) * inn, fz = w.foot.z + (w.top.z - w.foot.z) * inn, k = Math.min(1, 7 * dt); z.pos.x += (fx - z.pos.x) * k; z.pos.z += (fz - z.pos.z) * k; if ((z.pos.y += s.rate * dt) >= w.over) { z.pos.y = w.over; s.leg = 1; } return; }
    if (s.leg === 1) {
      z.aim = 0; z.crouch = 0.2; const most = near ? 0 : CLIMB.along * dt; z.vel.set((dx / (L || 1)) * CLIMB.along, 0, (dz / (L || 1)) * CLIMB.along); if (near) z.vel.set(0, 0, 0); else if (L > most) { z.pos.x += (dx / L) * most; z.pos.z += (dz / L) * most; } else { z.pos.x = w.top.x; z.pos.z = w.top.z; s.leg = 2; s.rate = 0; this.over(z); }
      const f = this.world.cast(A.copy(z.pos).setY(w.over + 0.5), DOWN, 0.5 + Math.max(0.6, w.over - w.top.y + 0.2)), y = f && f.point.y >= w.top.y - 0.3 ? f.point.y : w.over; z.pos.y += THREE.MathUtils.clamp(y - z.pos.y, -5 * dt, 5 * dt); return;
    }
    s.rate += 15 * dt; z.pos.y = Math.max(w.top.y, z.pos.y - s.rate * dt); z.vel.set(0, 0, 0); if (z.pos.y <= w.top.y) { z.pos.y = w.top.y; this.ground(z, m); }
  }
  /** On a roof or some such, with no floor anybody walks on: straight over to whoever it's after, or back down once they've gone. */
  private roam(z: Bot, s: Extract<State, { at: "up" }>, rate: number, prey: Person | null, dt: number) {
    z.vel.set(0, 0, 0); if ((s.wait -= dt) > 0) return; s.wait = 0.4; const to = prey && this.to(prey); let way: Way | null = null;
    if (to && !to.wall) { if (to.p.distanceToSquared(z.pos) < 0.8) return; way = this.ways.over(z.pos, to.p); }
    if (!way) { const back = this.ways.ask(z.pos)?.[0]; if (back) way = { foot: z.pos.clone(), over: back.over, top: back.foot.clone() }; }
    if (way) this.at.set(z, { at: "climb", way, leg: 0, rate });
  }
}
