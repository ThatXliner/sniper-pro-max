/** Stands one sniper in the base and plays zombies without a browser, to see whether the waves can be held: bun tools/zombies.ts [minutes] [gun] [seed].
 * The first row is somebody who never misses a weak spot and never hesitates. If that one can't hold for ever, the waves in `src/game/zombies.ts` are too much. The rows after are people, who should all go down sooner or later. */
import * as THREE from "three";
import { Collision } from "../src/engine/world";
import type { Hit, Person } from "../src/game/actor";
import { noTags, segSeg } from "../src/game/actor";
import type { Bot } from "../src/game/bots";
import { HEAL, RIFLES, fade, healed, type Rifle } from "../src/game/config";
import { Credit } from "../src/game/credit";
import { Nav } from "../src/game/nav";
import type { Rig } from "../src/game/rig";
import { BREEDS, DIRECTOR, HOME, Horde, baseOf, waveOf, type Base } from "../src/game/zombies";
import { STRIKE, Works } from "../src/game/works";
import { buildKit, loadMap } from "../src/world/build";

/** How good the one holding the rifle is: the share of rounds that land on a head or a weak spot (the rest land on the body, none miss), seconds between seeing one and being able to fire at it, and seconds to bring the sight from one to the next. */
export interface Hand { /** picks the round that kills the most when there's time to: a bomber in a crowd, or two in a line */ thinks?: boolean; soft: number; react: number; swing: number; /** spends what the dead pay on the base, in the lulls */ builds?: boolean }
export const PERFECT: Hand = { thinks: true, soft: 1, react: 0, swing: 0 };
export interface Outcome { /** seconds until they died, or the whole run */ lasted: number; held: boolean; wave: number; kills: number; shots: number; /** the most alive at once */ peak: number; /** the share of the run the rifle was busy with something to shoot at */ busy: number; /** the least any defence was down to, as a share, and how many times one fell */ wards: number; fell: number; /** the nearest any of them got, in metres, and what they took off the sniper */ nearest: number; took: number; /** what they spent on the base, and how many strikes they called */ spent: number; strikes: number; /** the least time to spare when one was killed before it got where it was going, in seconds */ spare: number }

const seeded = (a: number) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** A body nobody looks at. */
const NOBODY = { setVisible() {}, startRagdoll() {}, root: { visible: false }, falling: false } as unknown as Rig;
export interface Field { base: Base; world: Collision; nav: Nav }
export async function field(map = HOME): Promise<Field> { const def = await loadMap(map), world = new Collision(buildKit(def).soup); return { base: baseOf(map)!, world, nav: new Nav(world, def) }; }

const STEP = 1 / 40, LOOK = 0.1;
/** Seconds before the first of them gets anywhere from which there is no more waiting for a better round. */
const HURRY = 10;
/** What a builder puts up, in order, one step of everything before the next of any, and the flag whenever the next step wants it. The bench is left out, and so are the guns, which want somebody on them. */
const ORDER = ["gate", "breach-w", "breach-e", "sentry-yard", "sentry-breach", "sentry-gate", "tower", "radio", "sentry-west", "postern", "drain", "watergate", "flag"];
/** Metres a zombie's steps carry, as in `Game.runHooks`. */
const EARSHOT = 14; /** metres a second it walks along the wall */ const WALK = 4; /** metres it keeps from them if it can */ const ROOM = 7;
/** Plays `seconds` of it, or until the sniper is dead. */
export function survive({ base, world: map, nav }: Field, gun: Rifle, hand: Hand, seconds: number, seed = 1): Outcome {
  const roll = seeded(seed), world = map.apart(), pos = nav.footing(new THREE.Vector3(...base.perch), 3), eye = pos.clone().setY(pos.y + 1.62), o: Outcome = { lasted: 0, held: true, wave: 0, kills: 0, shots: 0, peak: 0, busy: 0, wards: 1, fell: 0, nearest: Infinity, took: 0, spent: 0, strikes: 0, spare: Infinity };
  /** where they look from: the middle of the perch, or leaning out over one side of it to see right down the wall */ const leans = [[0, 0], [0.9, 0], [-0.9, 0], [0.9, -0.7], [0, -0.9]].map(([x, z]) => eye.clone().add(new THREE.Vector3(x, 0, z))).filter((e) => world.clear(eye, e, -1, 0)); let stand = 0, idle = 0, heard = 0, away = 0, place = 0;
  /** where it can walk to without coming down off the wall */ const posts = [pos.clone()]; for (const i of nav.around(pos, 9, [])) { const p = new THREE.Vector3(nav.x[i], nav.y[i], nav.z[i]); if (Math.abs(p.y - pos.y) < 0.6 && posts.every((q) => q.distanceTo(p) > 1.5) && nav.straight(nav.nearest(pos), i)) posts.push(p); }
  let hp = 100, hurtAt = -99, now = 0, mag = gun.mag, cool = 0, reload = 0, aimed: Bot | null = null, swing = 0, busy = 0;
  const me = { id: 1, name: "You", team: 0, human: true, alive: true, kills: 0, deaths: 0, heads: 0, assists: 0, notice: 0, decoy: null, credit: new Credit(() => now), pos, vel: new THREE.Vector3(), eye: (v: THREE.Vector3) => v.copy(eye), head: (v: THREE.Vector3) => v.copy(eye), chest: (v: THREE.Vector3) => v.copy(pos).setY(pos.y + 1.2), trace: () => null,
    hurt: (h: Hit) => { hp -= h.damage; o.took += h.damage; hurtAt = now; if (hp > 0) return false; me.alive = false; return true; } } as unknown as Person;
  let works: Works | null = null, walk = 0;
  const horde = new Horde(base, world, nav, () => [me], () => NOBODY, { came() {}, heaped() {}, boom() {}, mauled() {}, fell() {}, armed() {}, wave() {}, lull() {}, step() {}, ward: (_i, w, was) => { if (was > 0 && w.hp <= 0) o.fell++; }, paid: (z, kind, by, soft) => works?.earn(kind, BREEDS[kind].hp, by, soft, by.team === 1) }, roll, false);
  works = new Works(base, horde.wards, horde); const site = works;
  /** Where the money goes next: the first of these that's wanted. */
  const plan = () => { const at = (id: string) => site.plots.findIndex((_, i) => horde.wards.list[i]!.plan.id === id), jobs = ORDER.map((id) => at(id)).filter((i) => i >= 0); for (const step of [1, 2, 3]) for (const i of jobs) { const j = site.job(i); if (!j || (j.what !== "repair" && site.levels[i]! >= step)) continue; const k = j.needs ? at("flag") : i; return { i: k, j: site.job(k)! }; } return null; };
  const spend = () => { const p = plan(); if (!p || p.j.price > site.money) return; const cost = p.j.price; if (site.build(p.i, site.levels[p.i]!, p.j.what, 1)) { o.spent += cost; walk = 4; } };
  const hail = () => { if (!site.radio || site.rest > 0) return; const s = STRIKE[site.radio - 1]!; let best: THREE.Vector3 | null = null, most = 5; for (const z of horde.bots) { if (!z.alive || !horde.sees(eye, z)) continue; const n = horde.bots.filter((q) => q.alive && q.pos.distanceTo(z.pos) < s.spread).length; if (n > most) { most = n; best = z.pos; } } if (best && site.call(best, me)) o.strikes++; };
  const key = (z: Bot) => z.id * 1e4 + z.life, seen = new Map<number, { since: number; at: number; clear: boolean }>(), owed = new Map<number, number>(), flying: { z: Bot; life: number; t: number; h: Hit }[] = [], aim = new THREE.Vector3();
  const sees = (z: Bot) => { const k = key(z); let s = seen.get(k); if (!s) seen.set(k, (s = { since: Infinity, at: -9, clear: false })); if (now - s.at >= LOOK) { s.at = now; s.clear = world.clear(eye, horde.soft(z, aim), -1, 0); if (s.clear && s.since === Infinity) s.since = now; if (!s.clear) s.since = Infinity; } return s.clear && now - s.since >= hand.react; };
  /** Seconds until one does harm if left alone, to you or to a defence. */
  const spot = new THREE.Vector3(), low = new THREE.Vector3(), high = new THREE.Vector3(), end = new THREE.Vector3(), ray = new THREE.Vector3();
  /** Everybody a round at `at` goes through, nearest first, until it has nothing left: as `Bullets.step` has it, half its power a body. The first is whoever it was meant for, or stands in front. */
  const line = (at: THREE.Vector3) => {
    const met: { z: Bot; t: number; zone: Hit["zone"]; point: THREE.Vector3 }[] = []; ray.subVectors(at, eye).normalize(); end.copy(eye).addScaledVector(ray, 140);
    for (const z of horde.bots) { if (!z.alive) continue; const b = BREEDS[horde.kindOf(z)], s = b.scale, side = (z.pos.x - eye.x) * ray.z - (z.pos.z - eye.z) * ray.x; if (Math.abs(side) > 0.6 * s) continue;
      horde.soft(z, spot); const [hd, ht] = segSeg(eye, end, spot, spot); if (hd < 0.13 * s) { met.push({ z, t: ht, zone: "head", point: spot.clone() }); continue; } low.copy(z.pos).setY(z.pos.y + 0.15); high.copy(z.pos).setY(z.pos.y + 1.45 * s); const [d, t] = segSeg(eye, end, low, high); if (d < 0.17 * s * (b.bulk ?? 1)) met.push({ z, t, zone: b.spots ? "limb" : "torso", point: eye.clone().addScaledVector(ray, t * 140) }); }
    met.sort((a, b) => a.t - b.t); const through = met.slice(0, Math.max(1, Math.ceil(gun.power / 0.5))); return through.filter((m, i) => !i || world.clear(eye, m.point, -1, 0));
  };
  /** How many go down with a bomber if it goes off where it stands. */
  const takes = (b: Bot) => { const { radius, damage } = BREEDS.bomber.blast!; let n = 0; for (const z of horde.bots) if (z !== b && z.alive && z.pos.distanceTo(b.pos) < radius && damage * (1 - z.pos.distanceTo(b.pos) / radius) >= z.hp) n += 1 + +(horde.kindOf(z) === "bomber") * 3; return n; };
  const harm = (z: Bot) => { let d = horde.left(z); horde.wards.list.forEach((w, i) => { if (w.hp > 0) d = Math.min(d, horde.wards.gap(i, z.pos)); }); return d / Math.max(0.1, horde.speedOf(z)); };
  for (; now < seconds && me.alive; now += STEP) {
    horde.update(STEP); site.step(STEP, [{ id: 1, pos, up: me.alive, actor: me }], roll); if (hand.builds && (walk -= STEP) <= 0 && horde.phase.at === "rest") spend(); if (hand.builds) hail(); if (hp < 100 && now - hurtAt > HEAL.after) hp = healed(hp, STEP, now - hurtAt);
    for (let i = flying.length - 1; i >= 0; i--) { const f = flying[i]!; if ((f.t -= STEP) > 0) continue; flying.splice(i, 1); if (f.z.alive && f.z.life === f.life) { const spare = harm(f.z), k = key(f.z); owed.set(k, (owed.get(k) ?? 0) - f.z.strike(f.h)); if (f.z.hurt(f.h)) { o.spare = Math.min(o.spare, spare); owed.delete(k); } } }
    let alive = 0, best: Bot | null = null, slack = Infinity, waiting = false, rich: Bot | null = null, worth = 0;
    for (const z of horde.bots) {
      if (!z.alive) continue; alive++; o.nearest = Math.min(o.nearest, z.pos.distanceTo(pos)); if (!sees(z)) continue;
      const breed = BREEDS[horde.kindOf(z)], per = gun.damage.head * fade(gun, z.pos.distanceTo(pos)), left = z.hp - (owed.get(key(z)) ?? 0); if (left <= 0) continue; waiting = true;
      const s = harm(z) - Math.ceil(left / per) * gun.cycle - (breed.blast ? 4 : breed.spots ? 8 : 0); if (s < slack) { slack = s; best = z; }
      // only worked out when there's a round to fire
      if (hand.thinks && cool <= STEP && reload <= 0 && mag) { const n = (left <= per ? 1 + (breed.blast ? takes(z) : 0) : left / per > 3 ? 0.9 : 0.5) + 0.02 / (1 + s); if (n > worth) { worth = n; rich = z; } }
    }
    o.peak = Math.max(o.peak, alive); for (const w of horde.wards.list) if (w.full) o.wards = Math.min(o.wards, w.hp / w.full);
    cool -= STEP; if (waiting && (cool > 0 || reload > 0 || !mag)) busy += STEP;
    // out of their hands while they're off putting something up
    if (walk > 0 || (away -= STEP) > 0) continue;
    // steps are heard as they are in the game, so it walks to where it can see whoever is coming up out of sight, and back once they're dealt with
    if ((heard -= STEP) <= 0 && away <= 0) {
      heard = 0.5; const close = horde.bots.filter((z) => z.alive && z.pos.distanceTo(pos) < EARSHOT); let to = 0, most = -Infinity;
      // the more of them it can see the better, and nowhere they're about to be. It doesn't move for nothing
      if (close.length) posts.forEach((p, i) => { low.copy(p).setY(p.y + 1.62); let n = i === place ? 0.5 : -p.distanceTo(pos) * 0.1; for (const z of close) { if (world.clear(low, horde.soft(z, spot), -1, 0)) n++; const d = z.pos.distanceTo(p); if (d < ROOM && Math.abs(z.pos.y - p.y) < 3) n -= ROOM - d; } if (n > most) { most = n; to = i; } });
      if (to !== place) { away = posts[to]!.distanceTo(pos) / WALK; place = to; pos.copy(posts[to]!); stand = 0; eye.copy(pos).setY(pos.y + 1.62); aimed = null; idle = 0; }
    }
    if (waiting || !alive || place) idle = 0; else if ((idle += STEP) > 1.5 && horde.bots.some((z) => z.alive && harm(z) < 3)) { idle = 0; stand = (stand + 1) % leans.length; eye.copy(leans[stand]!); }
    if (reload > 0) { if ((reload -= STEP) <= 0) mag = gun.mag; continue; }
    if (!mag || (!waiting && mag < gun.mag && cool <= 0)) { reload = gun.reload; continue; }
    if (!best || cool > 0) continue; if (rich && slack > HURRY) best = rich;
    if (best !== aimed) { aimed = best; swing = hand.swing; } if ((swing -= STEP) > 0) continue;
    const d = horde.soft(best, aim).distanceTo(eye), soft = roll() < hand.soft, zone = soft ? "head" : "torso", target = best;
    mag--; cool = gun.cycle; o.shots++; if (!soft) horde.mid(best, aim); const met = line(aim); if (!met.some((m) => m.z === target)) met.unshift({ z: target, t: d / 140, zone, point: aim.clone() });
    for (const m of met) { const far = m.point.distanceTo(eye), h: Hit = { zone: m.zone, point: m.point, dir: m.point.clone().sub(eye).normalize(), damage: gun.damage[m.zone] * fade(gun, far), from: me, weapon: gun.name, distance: far, tags: noTags() }; owed.set(key(m.z), (owed.get(key(m.z)) ?? 0) + m.z.strike(h)); flying.push({ z: m.z, life: m.z.life, t: far / gun.velocity, h }); }
  }
  o.lasted = now; o.held = me.alive; o.wave = horde.wave; o.kills = horde.killed; o.busy = busy / Math.max(1, now); return o;
}

if (import.meta.main) {
  const [minutes = "60", id = "scout", seed = "1"] = process.argv.slice(2), gun = RIFLES.find((r) => r.id === id)!, f = await field(), secs = +minutes * 60, w = waveOf(DIRECTOR.plateau), n = Object.values(w.pack).reduce((a, b) => a + b, 0);
  const shots = Object.entries(w.pack).reduce((a, [k, c]) => a + c * Math.ceil(BREEDS[k as keyof typeof BREEDS].hp / gun.damage.head), 0), rate = gun.mag / (gun.mag * gun.cycle + gun.reload);
  console.log(`${gun.name}: a round every ${gun.cycle} s, ${gun.mag} to a magazine, ${gun.reload} s to reload, so ${rate.toFixed(2)} rounds a second at best`);
  console.log(`From wave ${DIRECTOR.plateau} on, each wave is ${n} zombies, ${w.surge} at a time and ${w.gap.toFixed(0)} s apart, and takes ${shots} perfect rounds one by one. That's ${(shots / rate).toFixed(0)} s of firing, and the next wave waits for this one to be dead, or ${DIRECTOR.cap} s at most: ${Math.round((100 * shots) / rate / DIRECTOR.cap)}% of what the rifle can do in that time.\n`);
  const rows: [string, Hand][] = [["Perfect", PERFECT], ["Quick, 9 in 10 on the spot", { soft: 0.9, react: 0.25, swing: 0.2 }], ["Good, 3 in 4", { soft: 0.75, react: 0.35, swing: 0.3 }], ["Ordinary, 6 in 10", { soft: 0.6, react: 0.5, swing: 0.45 }], ["Body shots only", { soft: 0, react: 0.3, swing: 0.3 }], ["Good, and builds", { soft: 0.75, react: 0.35, swing: 0.3, builds: true }], ["Ordinary, and builds", { soft: 0.6, react: 0.5, swing: 0.45, builds: true }], ["Body shots, and builds", { soft: 0, react: 0.3, swing: 0.3, builds: true }]];
  const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  console.log(`${"who".padEnd(28)} ${"lasted".padStart(7)} wave kills shots  peak busy  wards fell nearest took spare spent strikes`);
  let ok = true;
  for (const [name, hand] of rows) { const o = survive(f, gun, hand, secs, +seed); if (hand === PERFECT && (!o.held || o.took > 0)) ok = false;
    console.log(`${name.padEnd(28)} ${(o.held ? `${mmss(o.lasted)}+` : mmss(o.lasted)).padStart(7)} ${String(o.wave).padStart(4)} ${String(o.kills).padStart(5)} ${String(o.shots).padStart(5)} ${String(o.peak).padStart(5)} ${`${Math.round(o.busy * 100)}%`.padStart(4)} ${`${Math.round(o.wards * 100)}%`.padStart(6)} ${String(o.fell).padStart(4)} ${`${o.nearest.toFixed(0)} m`.padStart(7)} ${String(Math.round(o.took)).padStart(4)} ${`${o.spare.toFixed(1)} s`.padStart(6)} ${String(o.spent).padStart(5)} ${String(o.strikes).padStart(4)}`); }
  console.log(ok ? "\nA perfect shot holds." : "\nA perfect shot does NOT hold: the waves are too much."); process.exit(ok ? 0 : 1);
}
