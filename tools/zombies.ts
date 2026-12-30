/** Stands one sniper in the base and plays zombies without a browser, to see whether the waves can be held: bun tools/zombies.ts [minutes] [gun] [seed].
 * The first row is somebody who never misses a weak spot and never hesitates. If that one can't hold for ever, the waves in `src/game/zombies.ts` are too much. The rows after are people, who should all go down sooner or later. */
import * as THREE from "three";
import { Collision } from "../src/engine/world";
import type { Hit, Person } from "../src/game/actor";
import { noTags } from "../src/game/actor";
import type { Bot } from "../src/game/bots";
import { HEAL, RIFLES, fade, healed, type Rifle } from "../src/game/config";
import { Credit } from "../src/game/credit";
import { Nav } from "../src/game/nav";
import type { Rig } from "../src/game/rig";
import { BREEDS, DIRECTOR, HOME, Horde, baseOf, waveOf, type Base } from "../src/game/zombies";
import { buildKit, loadMap } from "../src/world/build";

/** How good the one holding the rifle is: the share of rounds that land on a head or a weak spot (the rest land on the body, none miss), seconds between seeing one and being able to fire at it, and seconds to bring the sight from one to the next. */
export interface Hand { soft: number; react: number; swing: number }
export const PERFECT: Hand = { soft: 1, react: 0, swing: 0 };
export interface Outcome { /** seconds until they died, or the whole run */ lasted: number; held: boolean; wave: number; kills: number; shots: number; /** the most alive at once */ peak: number; /** the share of the run the rifle was busy with something to shoot at */ busy: number; /** the least any defence was down to, as a share, and how many times one fell */ wards: number; fell: number; /** the nearest any of them got, in metres, and what they took off the sniper */ nearest: number; took: number; /** the least time to spare when one was killed before it got where it was going, in seconds */ spare: number }

const seeded = (a: number) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** A body nobody looks at. */
const NOBODY = { setVisible() {}, startRagdoll() {}, root: { visible: false }, falling: false } as unknown as Rig;
export interface Field { base: Base; world: Collision; nav: Nav }
export async function field(map = HOME): Promise<Field> { const def = await loadMap(map), world = new Collision(buildKit(def).soup); return { base: baseOf(map)!, world, nav: new Nav(world, def) }; }

const STEP = 1 / 40, LOOK = 0.1;
/** Plays `seconds` of it, or until the sniper is dead. */
export function survive({ base, world: map, nav }: Field, gun: Rifle, hand: Hand, seconds: number, seed = 1): Outcome {
  const roll = seeded(seed), world = map.apart(), pos = nav.footing(new THREE.Vector3(...base.perch), 3), eye = pos.clone().setY(pos.y + 1.62), o: Outcome = { lasted: 0, held: true, wave: 0, kills: 0, shots: 0, peak: 0, busy: 0, wards: 1, fell: 0, nearest: Infinity, took: 0, spare: Infinity };
  let hp = 100, hurtAt = -99, now = 0, mag = gun.mag, cool = 0, reload = 0, aimed: Bot | null = null, swing = 0, busy = 0;
  const me = { id: 1, name: "You", team: 0, human: true, alive: true, kills: 0, deaths: 0, heads: 0, assists: 0, notice: 0, decoy: null, credit: new Credit(() => now), pos, vel: new THREE.Vector3(), eye: (v: THREE.Vector3) => v.copy(eye), head: (v: THREE.Vector3) => v.copy(eye), chest: (v: THREE.Vector3) => v.copy(pos).setY(pos.y + 1.2), trace: () => null,
    hurt: (h: Hit) => { if (process.env.TRACE) console.log(now.toFixed(1), 'hurt', h.weapon, h.damage.toFixed(0), h.distance.toFixed(1), (h.from as Bot).pos.toArray().map((n) => n.toFixed(0)).join(','), 'alive', horde.bots.filter((z) => z.alive).map((z) => `${horde.kindOf(z)[0]}${z.pos.distanceTo(pos).toFixed(0)}${sees(z) ? '+' : '-'}`).join(' '), 'mag', mag, 'wards', horde.wards.list.map((w) => Math.round(w.hp)).join(',')); hp -= h.damage; o.took += h.damage; hurtAt = now; if (hp > 0) return false; me.alive = false; return true; } } as unknown as Person;
  const horde = new Horde(base, world, nav, () => [me], () => NOBODY, { came() {}, boom() {}, mauled() {}, fell() {}, armed() {}, wave() {}, lull() {}, step() {}, ward: (_i, w, was) => { if (was > 0 && w.hp <= 0) o.fell++; } }, roll, false);
  const key = (z: Bot) => z.id * 1e4 + z.life, seen = new Map<number, { since: number; at: number; clear: boolean }>(), owed = new Map<number, number>(), flying: { z: Bot; life: number; t: number; h: Hit }[] = [], aim = new THREE.Vector3();
  const sees = (z: Bot) => { const k = key(z); let s = seen.get(k); if (!s) seen.set(k, (s = { since: Infinity, at: -9, clear: false })); if (now - s.at >= LOOK) { s.at = now; s.clear = world.clear(eye, horde.soft(z, aim), -1, 0); if (s.clear && s.since === Infinity) s.since = now; if (!s.clear) s.since = Infinity; } return s.clear && now - s.since >= hand.react; };
  /** Seconds until one does harm if left alone. */
  const harm = (z: Bot) => horde.left(z) / Math.max(0.1, horde.speedOf(z));
  for (; now < seconds && me.alive; now += STEP) {
    if (process.env.TRACE === '2' && Math.round(now / STEP) % 200 === 0) console.log(now.toFixed(0), 'w' + horde.wave, 'k' + o.kills, 'mag', mag, horde.bots.filter((z) => z.alive).map((z) => `${horde.kindOf(z)[0]}${z.pos.distanceTo(pos).toFixed(0)}${sees(z) ? '+' : '-'}${Math.round(z.hp)}`).join(' '), '|', horde.wards.list.map((w) => Math.round(w.hp)).join(','));
    horde.update(STEP); if (hp < 100 && now - hurtAt > HEAL.after) hp = healed(hp, STEP, now - hurtAt);
    for (let i = flying.length - 1; i >= 0; i--) { const f = flying[i]!; if ((f.t -= STEP) > 0) continue; flying.splice(i, 1); if (f.z.alive && f.z.life === f.life) { const spare = harm(f.z), k = key(f.z); owed.set(k, (owed.get(k) ?? 0) - f.z.strike(f.h)); if (f.z.hurt(f.h)) { o.kills++; o.spare = Math.min(o.spare, spare); owed.delete(k); } } }
    let alive = 0, best: Bot | null = null, slack = Infinity, waiting = false;
    for (const z of horde.bots) {
      if (!z.alive) continue; alive++; o.nearest = Math.min(o.nearest, z.pos.distanceTo(pos)); if (!sees(z)) continue;
      const breed = BREEDS[horde.kindOf(z)], per = gun.damage.head * fade(gun, z.pos.distanceTo(pos)), left = z.hp - (owed.get(key(z)) ?? 0); if (left <= 0) continue; waiting = true;
      const s = harm(z) - Math.ceil(left / per) * gun.cycle - (breed.blast ? 4 : 0); if (s < slack) { slack = s; best = z; }
    }
    o.peak = Math.max(o.peak, alive); for (const w of horde.wards.list) o.wards = Math.min(o.wards, w.hp / w.plan.hp);
    cool -= STEP; if (waiting && (cool > 0 || reload > 0 || !mag)) busy += STEP;
    if (reload > 0) { if ((reload -= STEP) <= 0) mag = gun.mag; continue; }
    if (!mag || (!waiting && mag < gun.mag && cool <= 0)) { reload = gun.reload; continue; }
    if (!best || cool > 0) continue;
    if (best !== aimed) { aimed = best; swing = hand.swing; } if ((swing -= STEP) > 0) continue;
    const d = horde.soft(best, aim).distanceTo(eye), soft = roll() < hand.soft, zone = soft ? "head" : "torso", damage = gun.damage[zone] * fade(gun, d), h: Hit = { zone, point: aim.clone(), dir: aim.clone().sub(eye).normalize(), damage, from: me, weapon: gun.name, distance: d, tags: noTags() };
    mag--; cool = gun.cycle; o.shots++; owed.set(key(best), (owed.get(key(best)) ?? 0) + best.strike(h)); flying.push({ z: best, life: best.life, t: d / gun.velocity, h });
  }
  o.lasted = now; o.held = me.alive; o.wave = horde.wave; o.busy = busy / Math.max(1, now); return o;
}

if (import.meta.main) {
  const [minutes = "60", id = "scout", seed = "1"] = process.argv.slice(2), gun = RIFLES.find((r) => r.id === id)!, f = await field(), secs = +minutes * 60, w = waveOf(DIRECTOR.plateau), n = Object.values(w.pack).reduce((a, b) => a + b, 0);
  const shots = Object.entries(w.pack).reduce((a, [k, c]) => a + c * Math.ceil(BREEDS[k as keyof typeof BREEDS].hp / gun.damage.head), 0), rate = gun.mag / (gun.mag * gun.cycle + gun.reload);
  console.log(`${gun.name}: a round every ${gun.cycle} s, ${gun.mag} to a magazine, ${gun.reload} s to reload, so ${rate.toFixed(2)} rounds a second at best`);
  console.log(`From wave ${DIRECTOR.plateau} on, each wave is ${n} zombies, one every ${w.gap.toFixed(2)} s, and takes ${shots} perfect rounds: ${(shots / rate).toFixed(0)} s of firing for ${(n * w.gap).toFixed(0)} s of zombies, ${Math.round((100 * shots) / rate / (n * w.gap))}% of what the rifle can do\n`);
  const rows: [string, Hand][] = [["Perfect", PERFECT], ["Quick, 9 in 10 on the spot", { soft: 0.9, react: 0.25, swing: 0.2 }], ["Good, 3 in 4", { soft: 0.75, react: 0.35, swing: 0.3 }], ["Ordinary, 6 in 10", { soft: 0.6, react: 0.5, swing: 0.45 }], ["Body shots only", { soft: 0, react: 0.3, swing: 0.3 }]];
  const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  console.log(`${"who".padEnd(28)} ${"lasted".padStart(7)} wave kills shots  peak busy  wards fell nearest took spare`);
  let ok = true;
  for (const [name, hand] of rows) { const o = survive(f, gun, hand, secs, +seed); if (hand === PERFECT && (!o.held || o.took > 0)) ok = false;
    console.log(`${name.padEnd(28)} ${(o.held ? `${mmss(o.lasted)}+` : mmss(o.lasted)).padStart(7)} ${String(o.wave).padStart(4)} ${String(o.kills).padStart(5)} ${String(o.shots).padStart(5)} ${String(o.peak).padStart(5)} ${`${Math.round(o.busy * 100)}%`.padStart(4)} ${`${Math.round(o.wards * 100)}%`.padStart(6)} ${String(o.fell).padStart(4)} ${`${o.nearest.toFixed(0)} m`.padStart(7)} ${String(Math.round(o.took)).padStart(4)} ${`${o.spare.toFixed(1)} s`.padStart(6)}`); }
  console.log(ok ? "\nA perfect shot holds." : "\nA perfect shot does NOT hold: the waves are too much."); process.exit(ok ? 0 : 1);
}
