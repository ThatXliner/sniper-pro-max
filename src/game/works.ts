import * as THREE from "three";
import type { Collision } from "../engine/world";
import type { Actor } from "./actor";
import { noTags } from "./actor";
import { FIRE, MACHINES, RUINS, partsOf, siteOf, type Base, type Machine, type Ruin } from "./bases";
import { PARTS, type Slot } from "./config";
import type { Stuff } from "../world/maps/drawbridge/seams";
import type { Bot } from "./bots";
import type { Defenses, Horde, ZombieKind } from "./zombies";

// ---------------------------------------------------------------- what can be built, and what it costs

export type WorkKind = "barricade" | Stuff | Machine;
/** One step of something built: what it costs to get there, how much it takes to break, and what's said about it. */
export interface Tier { name: string; price: number; hp: number; /** what it gets you, in a few words */ gain: string; /** what doing it is called, where the name alone won't do */ ask?: string; /** what sort of place the flag makes of it, in `STAGE` */ stage?: number; /** the wave that has to be behind you first */ after?: number }
export interface Work { tiers: readonly Tier[]; /** half its width and its height, in metres, for whatever goes off beside it */ size: readonly [number, number] }
/** Every kind of thing that goes up, a row each, first step to last. */
export const WORKS: Record<WorkKind, Work> = {
  barricade: { size: [0, 0], tiers: [{ name: "Timber", price: 60, hp: 800, gain: "Holds them up" }, { name: "Iron-bound", price: 180, hp: 1800, gain: "Stands up to bombers" }, { name: "Steel", price: 450, hp: 4000, gain: "Takes a real beating" }] },
  // the walls themselves, which come with the place. The price is what a hole in one costs to fill, twice over
  logs: { size: [0, 0], tiers: [{ name: "Palisade", price: 300, hp: 5500, gain: "Keeps them out" }] },
  stone: { size: [0, 0], tiers: [{ name: "Stone wall", price: 800, hp: 9000, gain: "Keeps them out" }] },
  sentry: { size: [0.5, 2.2], tiers: [{ name: "Turret", price: 400, hp: 600, gain: "Shoots by itself" }, { name: "Twin turret", price: 800, hp: 1000, gain: "Two barrels" }, { name: "Quad turret", price: 1600, hp: 1600, gain: "Four barrels" }] },
  gun: { size: [0.7, 2.4], tiers: [
    { name: "Mounted gun", price: 400, hp: 900, gain: "Climb up and fire it" },
    { name: "Heavy mounted gun", price: 1000, hp: 1700, gain: "Hits harder, runs cooler" },
    { name: "Automated heavy gun", price: 2400, hp: 1700, gain: "Covers you while the seat is empty" },
  ] },
  bucket: { size: [0.65, 2.4], tiers: [{ name: "Trench bucket", price: 650, hp: 850, gain: "Drenches and stalls zombies below the wall" }] },
  grenade: { size: [0.65, 2.4], tiers: [{ name: "Grenade turret", price: 1400, hp: 1100, gain: "Lobs grenades into groups" }] },
  bench: { size: [0.9, 1.2], tiers: [{ name: "Ammo bench", price: 150, hp: 500, gain: "Full magazine, grenades and power" }, { name: "Hot loads", price: 450, hp: 800, gain: "Your rounds hit harder for a while" }, { name: "Powder store", price: 1000, hp: 1300, gain: "Harder still, and for longer" }] },
  horn: { size: [0.6, 1.6], tiers: [{ name: "Goat horn", price: 250, hp: 500, gain: "Call the next wave early. It pays 15% more" }] },
  armory: { size: [1.1, 2], tiers: [{ name: "Armory", price: 500, after: 5, hp: 700, gain: "Buy guns and attachments, and make your guns hit harder" }, { name: "Gunsmith", price: 1200, hp: 1100, gain: "Your guns can be made to hit harder still" }, { name: "Master gunsmith", price: 2500, hp: 1600, gain: "The best your guns can get" }] },
  medbay: { size: [1.2, 2.1], tiers: [{ name: "Med bay", price: 300, hp: 500, gain: "Stand by it to heal" }, { name: "Field hospital", price: 900, hp: 900, gain: "Heals you twice as fast, from farther off" }, { name: "Infirmary", price: 2200, hp: 1400, gain: "Heals you slowly wherever you are, and fastest up close" }] },
  flag: { size: [0.4, 6], tiers: [
    { name: "Log front", price: 300, after: 3, hp: 1, stage: 1, ask: "Put up logs across the front", gain: "A wall of logs to shoot over, and a gun at the gate" },
    { name: "Palisade", price: 400, after: 5, hp: 1, stage: 1, ask: "Put logs all the way round", gain: "Logs on every side, with a gate in the west and a side door" },
    { name: "Log hall", price: 500, after: 7, hp: 1, stage: 1, ask: "Build a log hall", gain: "A hall to fall back to, and a taller lookout" },
    { name: "Stone front", price: 1800, after: 10, hp: 1, stage: 1, ask: "Build a stone front", gain: "A high stone wall across the front with gate towers, and more turret spots" },
    { name: "Full stone walls", price: 1800, after: 12, hp: 1, stage: 2, ask: "Build stone all the way round", gain: "Stone instead of logs at the sides and back, a radio, and upgrades for what you've built" },
    { name: "House", price: 1000, after: 14, hp: 1, stage: 2, ask: "Build a house", gain: "Two floors to shoot from, and a bench up on the wall" },
    { name: "Outer walls", price: 2600, after: 17, hp: 1, stage: 2, ask: "Build walls farther out", gain: "Twice the room inside and a gun on the east wall, but with a breach to board up" },
    { name: "Gatehouse", price: 2800, after: 19, hp: 1, stage: 2, ask: "Build a gatehouse", gain: "A gatehouse, towers at the corners and a gun over the breach" },
    { name: "Moat", price: 2000, after: 22, hp: 1, stage: 2, ask: "Dig a moat", gain: "Water all round, and a drawbridge over it" },
    { name: "Castle", price: 2600, after: 25, hp: 1, stage: 3, ask: "Build the keep", gain: "A keep in the middle, and a street of houses in front of it" },
    { name: "Fortified", price: 7000, after: 28, hp: 1, stage: 4, ask: "Fortify the castle", gain: "The last upgrade for everything you've built" },
    { name: "Stronghold", price: 10000, after: 32, hp: 1, stage: 5, ask: "Make it a stronghold", gain: "All you've built stands up to twice as much" },
  ] },
  tower: { size: [0.6, 1], tiers: [{ name: "Chapel tower", price: 800, hp: 1, ask: "Repair the chapel tower", gain: "An outpost with doors to bar, a turret spot and a high place to shoot from" }] },
  farm: { size: [0.6, 1], tiers: [{ name: "Farm", price: 500, hp: 1, ask: "Repair the farm", gain: "Walls to hold in front of your own, with gaps to board up and a spot for a gun" }] },
  radio: { size: [0.8, 3], tiers: [{ name: "Radio", price: 900, hp: 700, gain: "Call down orbital strikes" }, { name: "Uplink", price: 1800, hp: 1200, gain: "Bigger strikes, more often" }] },
};
/** The sorts of place the flag makes, weakest first. It goes up more than once for most of them, and what the waves bring and what can be built goes by these. */
export const STAGE = { camp: 0, palisade: 1, walls: 2, castle: 3, fortified: 4, stronghold: 5 } as const;
/** What a place is called with its flag that far up. */
export const placeName = (raised: number) => WORKS.flag.tiers[raised - 1]?.name ?? "Camp";
/** How far up the flag is in what was kept of a place, and what that makes it. */
export const flagOf = (k: Kept) => k.built.find(([id]) => id === "flag")?.[1] ?? 0, placeOf = (k: Kept) => placeName(flagOf(k));
/** What sort of place it has to be before the first step of something can go up, the second, and the third. */
export const NEEDS = [STAGE.camp, STAGE.walls, STAGE.fortified] as const;
/** The wave that has to be behind you before there can be an armory. Until then you have what you came with. */
export const ARMORY_AFTER = WORKS.armory.tiers[0]!.after!;
/** What an attachment costs at the armory, by where it goes. */
export const PART_PRICE: Record<Slot, number> = { optic: 150, muzzle: 200, under: 200, mag: 300 };
/** What a gun costs at the armory, for somebody who didn't come with it: more the better it is at thinning out a crowd or getting through a giant. */
export const GUN_PRICE: Record<string, number> = {
  musket: 200, potato: 300, sharps: 400, mosin: 400, ppsh: 500, dragunov: 600, intervention: 600, awp: 600, scout: 800, ak47: 900, m16: 900, barrett: 1200, bfg50: 1500,
  bb: 100, paintball: 100, pistol: 150, coach: 250, firework: 250, r870: 300, deagle: 400,
};
/** What making your guns hit harder costs, once for each step of the armory, and how many times harder they hit from then on. */
export const GRADES = [{ times: 1, price: 0 }, { times: 1.2, price: 600 }, { times: 1.4, price: 1500 }, { times: 1.7, price: 3500 }] as const;
/** What a med bay does at each step: health a second to anybody this near, and to anybody anywhere. */
export const MEDBAY = [{ reach: 4, rate: 6, all: 0 }, { reach: 6, rate: 12, all: 0 }, { reach: 6, rate: 20, all: 2 }] as const;
/** The same by the campfire, which is better than nothing. */
export const FIRESIDE = { reach: 3.6, rate: 0.5 };
/** What sort of place it is once the flag has gone up so many times, and what the flag brings the first time it's as far as `stage`. */
export const stageAt = (step: number): number => WORKS.flag.tiers[step - 1]?.stage ?? STAGE.camp;
export const reaching = (stage: number) => WORKS.flag.tiers.find((t) => t.stage! >= stage)!;
/** What has gone up where one place has become another: the name of whatever is new. */
export const newOn = (was: Base, is: Base) => { const ruin = is.ruins.find((r) => !was.ruins.includes(r)); return is.step === was.step && ruin ? `${WORKS[ruin].tiers[0]!.name} repaired` : WORKS.flag.tiers[is.step - 1]!.name; };
/** How much less a stronghold's works lose to whatever hits them. */
const STOUT = 0.5;
/** What's in the pot at the start of a run. */
export const POT = 100;
/** What one of each is worth dead, and the share of that on top for a kill where it's soft. A kind with no price goes by what it takes to bring down. */
const PAY: Partial<Record<ZombieKind, number>> = { walker: 12, runner: 16, bomber: 35, titan: 150 }, SOFT = 0.5;
/** The share a turret's kill pays: it does the work, not you. */
const LAZY = 0.5;
export const payFor = (kind: ZombieKind, hp: number, soft: boolean, lazy: boolean, called = false) => Math.round((PAY[kind] ?? hp / 12) * (soft ? 1 + SOFT : 1) * (lazy ? LAZY : 1) * (called ? CALLED : 1));
/** How many times over a zombie pays that a horn brought. */
export const CALLED = 1.15;
/** The share of what a step costs to make good something with nothing left of it. */
const MENDING = 0.5;
/** Below this share of its health something wants repairing before anything is added to it. */
const SHABBY = 0.6;

/** Metres from which something can be worked on, and climbed onto. */
export const REACH = 3.2;
/** Metres farther than that the server lets somebody be: they've walked on since. */
const LOOSE = 2.5;
/** What a turret that looks after itself does at each step: damage a round, rounds a second, metres it reaches. */
export const SENTRY = [{ damage: 24, rate: 1.8, reach: 38 }, { damage: 24, rate: 2.1, reach: 42 }, { damage: 24, rate: 2.4, reach: 46 }] as const;
export const GRENADE_TURRET = { damage: 145, rate: 1 / 4.8, reach: 54, radius: 4, travel: 0.65 };
export const TRENCH_BUCKET = { radius: 3.8, rest: 11, daze: 2.6 };
/** The height its barrels are at, and a mounted gun's, and how high whoever fires one stands. */
export const HEIGHT = { sentry: 2.4, gun: 2.35 };
const SKY = new THREE.Vector3(0, 1, 0);
/** How much higher one on an arm is than that, and how far out in front. High enough to see back down into the yard over the wall it's on. */
export const ARM = { up: 0.8, out: 1.6 };
/** What a turret or a mounted gun turns about, from the spot it stands on, the way it faces being z-. */
export const hung = (kind: WorkKind, over: boolean | undefined, out: THREE.Vector3) => out.set(0, HEIGHT[kind === "gun" ? "gun" : "sentry"] + (over ? ARM.up : 0), over ? -ARM.out : 0);
/** The same out in the world. */
export const pivotOf = (p: Plot, out: THREE.Vector3) => hung(p.kind, p.over, out).applyAxisAngle(SKY, p.yaw).add(p.at);
/** What a gun does for whoever sits at it: how far it multiplies `MOUNTED`'s damage, seconds between rounds, seconds of fire that overheat it, and seconds until it's cold again. */
export interface Mount { damage: number; cycle: number; heat: number; cool: number; auto?: AutoFire }
interface AutoFire { damage: number; rate: number; reach: number }
/** At each step. A turret does more with somebody at it than it does alone, and less than a gun made for it. */
const HEAVY: Mount = { damage: 1.5, cycle: 0.065, heat: 11, cool: 2.6 };
export const MOUNT: Record<"gun" | "sentry", readonly Mount[]> = {
  gun: [{ damage: 1, cycle: 0.065, heat: 6, cool: 3 }, HEAVY, { ...HEAVY, auto: { ...SENTRY[2], damage: 32 } }],
  sentry: [
    { damage: 0.7, cycle: 0.17, heat: 7, cool: 3, auto: SENTRY[0] },
    { damage: 0.75, cycle: 0.11, heat: 8, cool: 3, auto: SENTRY[1] },
    { damage: 0.85, cycle: 0.08, heat: 9, cool: 2.8, auto: SENTRY[2] },
  ],
};
/** What a bench does at each step: how many times harder your rounds hit, for how many seconds. */
export const BENCH = [{ times: 1, secs: 0 }, { times: 2.3, secs: 40 }, { times: 3, secs: 75 }] as const;
/** Seconds before the same person can use a bench again. */
export const BENCH_REST = 20;
/** Orbital strikes: seconds until another, seconds from the call until the first lands, how many land, how far they scatter, how far each reaches and what it does. */
export const STRIKE = [{ rest: 90, shells: 6, spread: 8, radius: 8, damage: 480 }, { rest: 80, shells: 11, spread: 12, radius: 9, damage: 640 }] as const;
export const FALL = { first: 2.4, gap: 0.14 };
/** Metres from whoever calls one that it can come down. */
export const STRIKE_REACH = 220;

// ---------------------------------------------------------------- a base as it's being built

/** A spot where something can go up. Its place in the list is its ward's in `Defenses` too. */
export interface Plot { kind: WorkKind; name: string; at: THREE.Vector3; yaw: number; over?: boolean }
/** What the key would do at a plot just now. */
export type Job = { what: "build" | "upgrade" | "repair"; tier: Tier; price: number; /** it has to be this sort of place first */ needs?: number; /** this wave has to be behind you first */ wave?: number };
/** How a base stands, as the server sends it. */
export interface WorksNow { /** the map it stands on, whose spots these are */ site: string; money: number; levels: number[]; /** plot, then who's on it */ seats: [number, number][]; /** seconds until another strike, or 0 */ rest: number; /** plot, then what it's shooting at */ aims: [number, number][]; /** who, then seconds their rounds stay hot, and at which step of a bench */ hot: [number, number, number][]; /** who, then how hard their guns have been made to hit, and the guns and attachments they've bought */ gear: [number, number, string[]][] }
/** What stands and what's in the pot, to be put back another day: each thing by its spot, how far up it is and the share of its health it has. */
export interface Kept { money: number; built: [id: string, level: number, share: number][]; gear?: WorksNow["gear"] }
export type DefenseEffect = "drench" | "lob" | "impact";
export type WorkEvent = { e: "built" | "upgraded" | "repaired" | "bench" | "horn"; i: number; by: number } | { e: "strike"; at: THREE.Vector3; by: number } | { e: "shell"; at: THREE.Vector3; by: number } | { e: "defense"; kind: DefenseEffect; i: number; at: THREE.Vector3; by: number };
/** Somebody who can build, sit and call. */
export interface Hand { id: number; pos: THREE.Vector3; up: boolean; actor: Actor }

const V = new THREE.Vector3(), W = new THREE.Vector3();
/** Find the nearest visible zombie, ordering candidates only when the nearest is behind cover. */
function nearestVisible(h: Horde, from: THREE.Vector3, reach: number, last: Bot | null): Bot | null {
  const limit = reach * reach;
  let nearest: Bot | null = null, best = limit;
  for (const z of h.bots) {
    if (!z.alive) continue;
    const d = z.pos.distanceToSquared(from);
    if (d < best) { nearest = z; best = d; }
  }
  if (!nearest || h.sees(from, nearest)) return nearest;
  const lastDistance = last?.alive ? last.pos.distanceToSquared(from) : Infinity;
  const visible = last && last !== nearest && lastDistance < limit && h.sees(from, last) ? last : null;
  const near = h.bots.filter((z) => {
    if (z === nearest || !z.alive) return false;
    const d = z.pos.distanceToSquared(from);
    return visible ? d <= lastDistance : d < limit;
  })
    .sort((a, b) => a.pos.distanceToSquared(from) - b.pos.distanceToSquared(from));
  return near.find((z) => z === visible || h.sees(from, z)) ?? null;
}

/** Every plot of a base: its barricades, then everything else. */
const plotsOf = (base: Base): Plot[] => [...base.wards.map((w): Plot => ({ kind: w.wall?.of ?? "barricade", name: w.name, at: new THREE.Vector3(...w.at), yaw: w.yaw })), ...base.fixtures.map((f): Plot => ({ kind: f.kind, name: f.name, at: new THREE.Vector3(...f.at), yaw: f.yaw, over: f.over }))];
/** Where shells of a strike called on `at` come down. The place throws the dice, so every screen agrees. */
export function shellsOf(at: THREE.Vector3, level: number): THREE.Vector3[] {
  const s = STRIKE[level - 1]!, seed = Math.abs(Math.round(at.x * 100) * 73 + Math.round(at.z * 100) * 179) % 997;
  return Array.from({ length: s.shells }, (_, i) => { const a = i * 2.4 + seed, r = i ? s.spread * Math.sqrt(i / s.shells) : 0; return new THREE.Vector3(at.x + Math.cos(a) * r, at.y, at.z + Math.sin(a) * r); });
}

/** The money, what's been built with it and what that does. It runs beside a `Horde` on whichever side owns the run, and only keeps `now` up to date anywhere else. */
export class Works {
  money = POT; readonly plots: Plot[]; readonly levels: number[]; readonly seats = new Map<number, number>(); /** what each turret is shooting at, by plot */ readonly aims = new Map<number, number>(); /** whose rounds are hot, for how much longer and from which step */ readonly hot = new Map<number, { left: number; level: number }>(); rest = 0;
  /** seconds until each may use a bench again */ private benched = new Map<number, number>(); private falling: { at: THREE.Vector3; t: number; by: Actor; grenade?: number }[] = []; private guns = new Map<number, { from: THREE.Vector3; z: Bot | null; look: number; cool: number }>();
  /** what each has bought at the armory */ readonly gear = new Map<number, { grade: number; bought: Set<string> }>(); /** waves dealt with, where the run is owned somewhere else */ past = 0;
  /** who a turret's kills are down to */ private crew: Actor; private flag = -1; private ruined: [ruin: Ruin, plot: number][] = [];
  private weapons: number[] = []; private radios: number[] = [];
  constructor(private base: Base, readonly wards: Defenses, private horde: Horde | null = null, private tell: (e: WorkEvent) => void = () => {}, /** makes good the ground a strike is called on */ private roof: (p: THREE.Vector3) => THREE.Vector3 = (p) => p) {
    this.plots = []; this.levels = []; this.lay(base);
    this.crew = { id: 190, name: "Turret", team: 0, human: false, alive: true, life: 0, kills: 0, deaths: 0, heads: 0, assists: 0, pos: new THREE.Vector3(), vel: new THREE.Vector3(), hurt: () => false, trace: () => null, head: (o: THREE.Vector3) => o.set(0, -99, 0), chest: (o: THREE.Vector3) => o.set(0, -99, 0) } as unknown as Actor;
  }
  /** Marks out every spot of a base, with nothing on any of them but its flag and the ruins that have been repaired, as far up as they are when you get there. */
  private lay(base: Base) {
    const { wards } = this; this.base = base; this.plots.splice(0, Infinity, ...plotsOf(base)); this.levels.splice(0, Infinity, ...this.plots.map((p) => (p.kind === "flag" ? base.step : isWall(p.kind) || (isRuin(p.kind) && base.ruins.includes(p.kind)) ? 1 : 0)));
    wards.strip(); for (const f of base.fixtures) { const [wide, tall] = WORKS[f.kind].size; wards.add({ id: f.id, name: f.name, at: f.at, yaw: f.yaw, wide, tall, hp: WORKS[f.kind].tiers[0]!.hp }, f.kind === "flag" || isRuin(f.kind)); } this.flag = this.plots.findIndex((p) => p.kind === "flag"); this.ruined = this.plots.flatMap(({ kind }, i): [Ruin, number][] => (isRuin(kind) ? [[kind, i]] : []));
    this.weapons = []; this.radios = [];
    this.plots.forEach(({ kind }, i) => {
      if (kind === "gun" || kind === "sentry" || kind === "bucket" || kind === "grenade") this.weapons.push(i);
      else if (kind === "radio") this.radios.push(i);
      if (this.levels[i]) { const { hp } = this.tier(i)!; wards.build(i, hp); wards.set(i, hp); }
    });
  }
  /** The map this stands on, and the one that takes its place as soon as it's quiet, if the flag has gone up for one or a ruin has been paid for. */
  get site() { return this.base.map; }
  get due(): string | null { const to = siteOf(this.rising ? this.base.next! : partsOf(this.base.map).map, this.repaired); return to === this.site ? null : to; }
  /** Whether the flag has gone up for the next place and it isn't there yet. */
  private get rising() { return !!this.base.next && this.raised > this.base.step; }
  private get repaired() { return this.ruined.flatMap(([r, i]) => (this.levels[i] ? [r] : [])); }
  /** Whether a ruin stands repaired already. */
  has(r: Ruin) { return this.base.ruins.includes(r); }
  /** Whether it's as much of a place as it will ever be, and only gets stronger from here. */
  get grown() { return !this.base.next; }
  /** What the flag costs to put up the next step of the way, if that takes another map. */
  get coming(): { map: string; price: number } | null { const { next, step } = this.base; return next ? { map: siteOf(next, this.repaired), price: this.rising ? 0 : WORKS.flag.tiers[step]!.price } : null; }
  /** Everything moves to what this place has become. What has a spot there too is as good as it was, and as worn. What hasn't is paid back in full.
   * @param wards laid out for `base` already */
  resite(base: Base) {
    const { wards } = this, had = this.plots.map((p, i) => { const w = wards.list[i]!; return { id: w.plan.id, kind: p.kind, level: this.levels[i]!, share: w.full ? w.hp / w.full : 0 }; }); wards.lay(base.wards); this.lay(base);
    for (const h of had) { if (!h.level) continue; const i = wards.list.findIndex((w) => w.plan.id === h.id); if (i >= 0) { this.levels[i] = h.level; wards.build(i, this.tier(i)!.hp); wards.set(i, wards.list[i]!.full * h.share); } else if (!isWall(h.kind)) for (const t of WORKS[h.kind].tiers.slice(0, h.level)) this.money += t.price; }
    this.seats.clear(); this.aims.clear(); this.guns.clear(); this.falling.length = 0;
  }
  /** Everything as it stands, and the same put back on a place nothing has been done to. */
  get kept(): Kept { return { money: this.money, built: this.plots.flatMap((_, i): Kept["built"] => { const w = this.wards.list[i]!; return this.levels[i] ? [[w.plan.id, this.levels[i]!, w.full ? w.hp / w.full : 0]] : []; }), gear: this.geared }; }
  private get geared(): WorksNow["gear"] { return [...this.gear].map(([id, g]) => [id, g.grade, [...g.bought]]); }
  private regear(all: WorksNow["gear"]) { this.gear.clear(); for (const [id, grade, bought] of all) this.gear.set(id, { grade, bought: new Set(bought) }); }
  restore(k: Kept) {
    this.money = k.money; this.regear(k.gear ?? []); for (const [id, level, share] of k.built) { const i = this.wards.list.findIndex((w) => w.plan.id === id); if (i < 0) continue; this.levels[i] = Math.max(this.levels[i]!, Math.min(level, WORKS[this.plots[i]!.kind].tiers.length)); this.wards.build(i, this.tier(i)?.hp ?? 0); this.wards.set(i, this.wards.list[i]!.full * share); } this.flown();
  }
  /** The flag is somewhere else, and what goes by it is told. */
  private flown() { this.wards.stout = this.stage >= STAGE.stronghold ? STOUT : 1; if (this.horde) this.horde.flag = this.stage; }
  tier(i: number): Tier | undefined { return WORKS[this.plots[i]!.kind].tiers[this.levels[i]! - 1]; }
  /** How many times the flag has gone up, 0 for the camp it starts as, and what sort of place that makes it. */
  get raised() { return this.levels[this.flag] ?? 0; }
  get stage() { return stageAt(this.raised); }
  /** What seat a plot has, or nothing if there's nowhere on it to sit. */
  mount(i: number): Mount | undefined { const { kind } = this.plots[i]!; return kind === "gun" || kind === "sentry" ? MOUNT[kind][this.levels[i]! - 1] : undefined; }
  /** Whether it's up and in one piece enough to use. */
  works(i: number) { return this.levels[i]! > 0 && this.wards.standing(i); }
  /** Waves dealt with so far. */
  get cleared() { return this.horde ? this.horde.wave - this.horde.waves : this.past; }
  /** What money can do for this plot now, or null when it's as good as it gets. */
  job(i: number): Job | null {
    const w = this.wards.list[i]!, l = this.levels[i]!, { tiers } = WORKS[this.plots[i]!.kind], here = tiers[l - 1], next = tiers[l], early = next?.after && this.cleared < next.after ? { wave: next.after } : {}, share = here ? w.hp / w.full : 1;
    const mend = (): Job => ({ what: "repair", tier: here!, price: Math.max(5, Math.round((here!.price * MENDING * (1 - share)) / 5) * 5) });
    if (!here) return { what: "build", tier: next!, price: next!.price, ...early }; if (share < SHABBY) return mend(); if (i === this.flag) return next && !this.rising ? { what: "upgrade", tier: next, price: next.price, ...early } : null;
    const needs = NEEDS[l] ?? 0; if (next && needs <= this.stage) return { what: "upgrade", tier: next, price: next.price }; if (share < 0.99) return mend(); return next ? { what: "upgrade", tier: next, price: next.price, needs } : null;
  }
  /** Spends it. `level` is what whoever asked saw there, so asking twice never pays twice. */
  build(i: number, level: number, what: Job["what"], by: number): boolean {
    const plot = this.plots[i]; if (!plot || this.levels[i] !== level) return false; const j = this.job(i); if (!j || j.needs || j.wave || j.what !== what || j.price > this.money) return false;
    this.money -= j.price; if (what !== "repair") this.levels[i]!++; if (i === this.flag) this.flown(); this.wards.build(i, j.tier.hp); this.wards.set(i, j.tier.hp); this.tell({ e: what === "build" ? "built" : what === "upgrade" ? "upgraded" : "repaired", i, by }); return true;
  }
  /** The plot nearest to somebody that's in reach, or -1. A ruin that's been repaired has nothing more to give, and a wall that's whole asks for nothing. */
  near(p: THREE.Vector3, spare = 0) { let best = -1, bd = REACH + spare; this.plots.forEach((q, i) => { if (Math.abs(q.at.y - p.y) > 2.2 || (isRuin(q.kind) && this.levels[i]) || (isWall(q.kind) && !this.job(i))) return; const d = Math.min(Math.hypot(q.at.x - p.x, q.at.z - p.z), this.wards.gap(i, p)); if (d < bd) { bd = d; best = i; } }); return best; }
  /** Whether somebody at `p` could have a hand on plot `i`. */
  reaches(i: number, p: THREE.Vector3) { const q = this.plots[i]; return !!q && Math.abs(q.at.y - p.y) < 4 && Math.min(q.at.distanceTo(p), this.wards.gap(i, p)) < REACH + LOOSE; }
  seatOf(id: number) { for (const [i, who] of this.seats) if (who === id) return i; return -1; }
  /** Takes a seat and gives its controls to the player. One of you at a time. */
  sit(i: number, id: number) {
    if (!this.plots[i] || !this.mount(i) || !this.works(i) || this.seats.has(i) || this.seatOf(id) >= 0) return false;
    this.seats.set(i, id);
    this.aims.delete(i);
    this.guns.delete(i);
    return true;
  }
  leave(id: number) { const i = this.seatOf(id); if (i >= 0) this.seats.delete(i); }
  /** Uses a bench. Whoever shows it fills their pockets. */
  bench(i: number, id: number) { if (this.plots[i]?.kind !== "bench" || !this.works(i) || (this.benched.get(id) ?? 0) > 0) return false; const level = this.levels[i]!, { secs } = BENCH[level - 1]!; this.benched.set(id, BENCH_REST); if (secs) this.hot.set(id, { left: secs, level }); this.tell({ e: "bench", i, by: id }); return true; }
  /** Whether blowing a horn would bring anything: not while the place is about to change, nor with as many waves about as there can be. */
  get callable() { return !this.due && (!this.horde || this.horde.callable); }
  /** Blows a horn: the next wave comes now, on top of whatever is still about. */
  blow(i: number, id: number) { if (this.plots[i]?.kind !== "horn" || !this.works(i) || !this.callable || !this.horde?.call()) return false; this.tell({ e: "horn", i, by: id }); return true; }
  /** How many times harder somebody's rounds hit just now. */
  times(id: number) { const h = this.hot.get(id); return (h ? BENCH[h.level - 1]!.times : 1) * GRADES[this.gear.get(id)?.grade ?? 0]!.times; }
  /** What something at an armory costs somebody, or null when it isn't for sale to them. @param item a gun's or an attachment's id, or "grade" for guns that hit harder */
  priceOf(i: number, id: number, item: string): number | null {
    if (this.plots[i]?.kind !== "armory" || !this.works(i)) return null; const had = this.gear.get(id), grade = (had?.grade ?? 0) + 1;
    if (item === "grade") return grade <= this.levels[i]! ? GRADES[grade]?.price ?? null : null; if (had?.bought.has(item)) return null; const p = PARTS.find((q) => q.id === item); return p ? PART_PRICE[p.slot] : Object.hasOwn(GUN_PRICE, item) ? GUN_PRICE[item]! : null;
  }
  /** Buys it, for good. */
  buy(i: number, id: number, item: string) {
    const price = this.priceOf(i, id, item); if (price === null || price > this.money) return false; this.money -= price; let g = this.gear.get(id); if (!g) this.gear.set(id, (g = { grade: 0, bought: new Set() })); if (item === "grade") g.grade++; else g.bought.add(item); return true;
  }
  /** Where the campfire is, if this place has one. */
  get fire(): THREE.Vector3 | null { const f = this.base.fire === undefined ? FIRE : this.base.fire; return f && new THREE.Vector3(...f); }
  /** Health a second for somebody standing at `p`. Nobody heals by themselves in a run. */
  mending(p: THREE.Vector3) {
    const f = this.fire; let best = f && f.distanceTo(p) < FIRESIDE.reach ? FIRESIDE.rate : 0;
    this.plots.forEach((q, i) => { if (q.kind !== "medbay" || !this.works(i)) return; const m = MEDBAY[this.levels[i]! - 1]!; best = Math.max(best, q.at.distanceTo(p) < m.reach ? m.rate : m.all); }); return best;
  }
  /** The best radio that's up: 0 with none. */
  get radio() { let best = 0; for (const i of this.radios) if (this.works(i)) best = Math.max(best, this.levels[i]!); return best; }
  /** Calls a strike down on `at`, if there's a radio, it's time for another, and that's not too far off. */
  call(at: THREE.Vector3, by: Actor) {
    const level = this.radio; if (!level || this.rest > 0 || at.distanceTo(by.pos) > STRIKE_REACH) return false; this.rest = STRIKE[level - 1]!.rest; const spot = this.roof(at.clone());
    shellsOf(spot, level).forEach((p, k) => this.falling.push({ at: this.roof(p), t: FALL.first + k * FALL.gap, by })); this.tell({ e: "strike", at: spot, by: by.id }); return true;
  }
  /** One of them is dead. */
  earn(kind: ZombieKind, hp: number, by: Actor, soft: boolean, self: boolean, called = false) { if (!self) this.money += payFor(kind, hp, soft, by === this.crew, called); }

  /** One step, for whoever owns the run. @param hands everybody in it */
  step(dt: number, hands: readonly Hand[], roll: () => number = Math.random) {
    this.rest = Math.max(0, this.rest - dt);
    for (const [id, t] of this.benched) if (t <= dt) this.benched.delete(id); else this.benched.set(id, t - dt);
    for (const [id, h] of this.hot) if ((h.left -= dt) <= 0) this.hot.delete(id);
    for (const [i, id] of this.seats) { const h = hands.find((x) => x.id === id); if (!h?.up || !this.works(i) || h.pos.distanceTo(this.plots[i]!.at) > REACH + LOOSE) this.seats.delete(i); }
    for (let k = this.falling.length - 1; k >= 0; k--) {
      const f = this.falling[k]!;
      if ((f.t -= dt) > 0) continue;
      this.falling.splice(k, 1);
      if (f.grenade !== undefined) {
        this.tell({ e: "defense", kind: "impact", i: f.grenade, at: f.at, by: f.by.id });
        this.horde?.blast(f.at, GRENADE_TURRET.radius, GRENADE_TURRET.damage, f.by, 0, undefined, "Turret");
      } else {
        const s = STRIKE[(this.radio || 1) - 1]!;
        this.tell({ e: "shell", at: f.at, by: f.by.id });
        this.horde?.blast(V.copy(f.at).setY(f.at.y + 1.2).clone(), s.radius, s.damage, f.by, 0, undefined, "Orbital strike");
      }
    }
    if (this.horde) for (const i of this.weapons) {
      const p = this.plots[i]!;
      const level = this.levels[i]!;
      if (!level) continue;
      if (p.kind === "bucket" || p.kind === "grenade") this.watch(i, p.kind === "grenade" ? GRENADE_TURRET : null, dt, roll);
      else if (p.kind === "sentry" || p.kind === "gun") {
        const auto = MOUNT[p.kind][level - 1]?.auto;
        if (auto) this.watch(i, auto, dt, roll);
      }
    }
  }
  /** Runs a defense until it needs to refill, or looks for the next zombie it can reach. */
  private watch(i: number, s: AutoFire | null, dt: number, roll: () => number) {
    if (!this.works(i) || this.seats.has(i)) { this.aims.delete(i); this.guns.delete(i); return; }
    const h = this.horde!;
    let g = this.guns.get(i);
    if (!g) this.guns.set(i, (g = { from: pivotOf(this.plots[i]!, new THREE.Vector3()), z: null, look: 0, cool: 0 }));
    const { from } = g;
    g.cool = Math.max(g.cool - dt, -dt);
    if (!s) {
      if (g.cool > 0) return;
      const at = h.drench(from, TRENCH_BUCKET.radius, TRENCH_BUCKET.daze);
      g.cool += at ? TRENCH_BUCKET.rest : 0.4;
      if (at) this.tell({ e: "defense", kind: "drench", i, at, by: this.crew.id });
      return;
    }
    const grenade = s === GRENADE_TURRET;
    g.look -= dt;
    if (grenade && g.cool > 0.3) return;
    if (g.look <= 0 || (g.z && !g.z.alive)) {
      g.look = 0.3 + roll() * 0.1;
      g.z = nearestVisible(h, from, s.reach, g.z);
      if (g.z) this.aims.set(i, g.z.id); else this.aims.delete(i);
    }
    const z = g.z;
    if (!z?.alive || g.cool > 0) return;
    if (grenade) {
      if (z.pos.distanceToSquared(from) >= s.reach ** 2 || !h.sees(from, z)) return;
      g.cool += 1 / s.rate;
      const at = z.pos.clone().setY(z.pos.y + 0.55);
      this.falling.push({ at, t: GRENADE_TURRET.travel, by: this.crew, grenade: i });
      this.tell({ e: "defense", kind: "lob", i, at, by: this.crew.id });
      return;
    }
    g.cool += 1 / s.rate;
    const soft = h.mark(from, z, W), at = W.clone(), dir = at.clone().sub(from).normalize();
    if (z.hurt({ zone: soft ? "head" : "torso", part: soft ? "core" : undefined, point: at, dir, damage: s.damage, from: this.crew, weapon: "Turret", distance: at.distanceTo(from), tags: noTags() })) h.dropped(z, at, dir, this.crew, "Turret");
  }

  get now(): WorksNow { const c = (n: number) => Math.round(n * 10) / 10; return { site: this.site, money: this.money, levels: [...this.levels], seats: [...this.seats], rest: c(this.rest), aims: [...this.aims], hot: [...this.hot].map(([id, h]) => [id, c(h.left), h.level]), gear: this.geared }; }
  /** Takes on how things stand where the run is owned. */
  adopt(n: WorksNow, hp: readonly number[]) {
    if (n.site !== this.site) return; this.money = n.money; this.rest = n.rest; n.levels.forEach((l, i) => { this.levels[i] = l; this.wards.build(i, this.tier(i)?.hp ?? 0); }); hp.forEach((v, i) => this.wards.set(i, v));
    for (const [m, list] of [[this.seats, n.seats], [this.aims, n.aims]] as const) { m.clear(); for (const [i, id] of list) m.set(i, id); } this.hot.clear(); this.regear(n.gear); for (const [id, left, level] of n.hot) this.hot.set(id, { left, level });
  }
}
/** Finds what somebody looking straight down on a spot would see first, for a strike to land on. */
export const skyward = (world: Collision) => (p: THREE.Vector3) => world.cast(new THREE.Vector3(p.x, p.y + 50, p.z), new THREE.Vector3(0, -1, 0), 90)?.point.clone() ?? p;
/** Which kinds are the walls of the place. */
export const isWall = (k: WorkKind): k is Stuff => k === "logs" || k === "stone";
/** Which kinds are more than a barricade. */
export const isMachine = (k: WorkKind): k is Machine => (MACHINES as readonly string[]).includes(k);
export const isRuin = (k: WorkKind): k is Ruin => (RUINS as readonly string[]).includes(k);
