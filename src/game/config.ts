import { AS_MADE, mixFrom, type SpeedMix } from "./rush";
import type { Tuned } from "../engine/autotune";
import { graphicsFrom, pinsFrom, PRESETS, type Graphics, type Pins } from "../engine/graphics";
import { WHEELS, type Wheel } from "../engine/input";
import type { Keys } from "../engine/keys";
import { EARLY, LEVER_UP, loads, SEAT, SHUT } from "./reload";
/** What a silly gun throws. It flies slowly enough to watch and is done at the first person or wall it meets. `girth` is about how thick it is, in metres. */
export type Throw = { girth: number } & (
  | { what: "potato"; /** it knocks about anyone this many metres from where it lands */ near: number }
  | { what: "paint"; /** seconds you can't see for with one in the face */ blind: number }
  /** the gun's damage is what the burst does in the middle, and there's no other */
  | { what: "firework"; /** metres it reaches */ burst: number; /** seconds they sparkle afterwards */ glow: number; /** seconds until it goes off by itself */ fuse: number });
export interface Rifle {
  id: string; name: string; model: string; /** its character, never its numbers: those are on screen already, and change. Its caliber is fine if it's famous for it */ blurb: string;
  /** a `single` holds one round and loads the next by itself, so it fires as fast as it reloads. A `break` has a barrel for each of its `mag` shells, one to a pull, and is only loaded by dropping the barrels open and putting every shell in again */
  action: "bolt" | "pump" | "lever" | "semi" | "auto" | "burst" | "single" | "break";
  /** a `single` whose breech is shut by a bolt you turn and pull, where the others have a lever or none */
  turnbolt?: true;
  /** a bolt you work without lifting your eye from the sight, so a shot doesn't knock you out of the scope */
  straight?: true;
  /** a shell full of shot: `damage` is then what one pellet does, and they fly apart inside `cone` degrees either side of your aim */
  pellets?: { count: number; cone: number };
  /** a `break` that can also let off every barrel at once, as one blast with all its shells' pellets and a kick to match, leaving it empty */
  both?: true;
  /** it fires a little ball instead of a bullet. You can watch it go, it goes through nothing and it comes back off anything hard. `eye` is the damage in one soft spot on the face, `bounces` how many knocks it takes before it only rolls */
  bead?: { eye: number; bounces: number };
  /** a smoothbore set off by a flint. The ball flies up to `wander` degrees off however well you aim, and leaves `hang` seconds after the pan flashes. The bayonet stands in for your knife */
  flint?: { wander: number; hang: number; bayonet: Knife };
  /** what it is when it's a knife or something like one */ blade?: Knife;
  /** something other than a bullet comes out */
  throws?: Throw;
  /** held out in both hands, with no stock */
  handgun?: boolean;
  /** what holding the trigger does to a rapid-fire gun. `up` and `side` are degrees it walks off per shot at full kick, `bloom` degrees of spread each shot adds */
  auto?: { up: number; side: number; bloom: number; /** shots per pull, and the wait after them */ burst?: number; pause?: number };
  /** the share of its damage a round does at each of these distances, nearest first. It slides from one to the next, and stays put before the first and after the last */
  falloff?: [metres: number, share: number][];
  /** seconds between shots */
  cycle: number;
  mag: number; reload: number; ads: number;
  zoom: [number, number];
  /** multiplier on movement speed */
  move: number;
  /** metres per second */
  velocity: number;
  /** how hard the round is pulled down, in m/s²; 0 flies flat */
  drop: number;
  /** where the round meets the crosshair, in metres, when that isn't `ZERO` */
  zero?: number;
  /** how much wall a round can chew through */
  power: number;
  /** the only parts it takes, by id, when it's that choosy */
  only?: string[];
  /** parts that have a slot on it but don't suit it, by id */
  refuses?: string[];
  kick: number;
  /** what a very big round does on top of its kick: the view jumps `up` times as far and takes up to `slow` times as long to come back down, and its blast lifts dust off the ground from as high as `dust` metres */
  blow?: { up: number; slow: number; dust: number };
  /** how much more it weighs in your hands than an ordinary rifle, 0 to 1. It swings wider and later, you tread harder and its magazine takes lifting. Only for show: speed and aim are `move` and `ads` */
  heft?: number;
  damage: { head: number; torso: number; limb: number };
  hipSpread: number;
  /** what you see when aiming: a scope picture, a red dot in a window, or bare sights */
  scope: "duplex" | "mildot" | "chevron" | "post" | "ladder" | "dot" | "none";
  sound: { shot: string; pitch: number; low: number; /** the name its own reload sounds start with, when it has some: `_out` and `_in` for the magazine, `_open` and `_close` for the bolt */ works?: string; /** how many shots are layered into one bang, for a gun that fires several barrels together */ stack?: number };
  paint: number;
  /** seconds longer enemies need to work out where you are */
  notice?: number;
  /** how far off, in metres, a shot can be heard when it's more than most guns */
  loud?: number;
  suppressed?: boolean; laser?: boolean; bipod?: boolean; /** marks where to aim for each head in view, and draws where each ball went */ tracker?: boolean; /** a musket with its sights knocked off, held low and level under the crosshair */ bare?: boolean;
  /** a second sight, canted off the side of the rail or standing on top of it, and how long that one takes to raise */
  side?: Pick<Rifle, "scope" | "zoom" | "ads">;
}
/** Guns you work by hand between shots. */
export const manual = (r: Rifle) => r.action === "bolt" || r.action === "pump" || r.action === "lever";
/** Pellets in the head that make it a headshot. Up close that many also kill. Fewer count as body hits. */
export const HEADFUL = 3;
/** Guns that need more than one hit but never stop firing. */
export const rapid = (r: Rifle) => r.action === "auto" || r.action === "burst";
/** Seconds from one shot to the next, for a gun that isn't firing bursts. */
export const gap = (r: Rifle) => (r.action === "single" ? r.cycle - EARLY + r.reload * loads(r).ready : r.cycle);
/** Shots a minute, as fast as it goes. */
export const pace = (r: Rifle) => { const n = r.auto?.burst; return n ? (60 * n) / ((n - 1) * r.cycle + r.auto!.pause!) : 60 / gap(r); };
export function fade(r: Pick<Rifle, "falloff">, metres: number) {
  const f = r.falloff; if (!f) return 1; const i = f.findIndex(([m]) => m >= metres); if (i < 1) return f.at(i)![1];
  const [a, was] = f[i - 1]!, [b, is] = f[i]!; return was + ((is - was) * (metres - a)) / (b - a);
}
/** Rounds with more punch than this shrug walls off, losing less the heavier they are. */
const HEAVY = 4;
/** The share of its damage a round from a gun of `power` has left after walls that took `spent` of it to get through. That's 3% gone for each centimetre of concrete, less for softer things and heavy rounds, and never more than half. */
export const through = (spent: number, power: number) => Math.max(0.5, 1 - 0.3 * spent * Math.min(1, HEAVY / power) ** 2);
/** What one pull does to somebody `metres` away when you aim it well: one bullet, or a whole shell. */
export function harm(r: Rifle, zone: keyof Rifle["damage"], metres: number) {
  const one = r.damage[zone] * fade(r, metres); if (!r.pellets) return one;
  // the pellets fill a circle that grows with distance. A body catches a strip of it, a head only the middle, and most of what misses the head lands below, until they spread wider than that. `caught` is how much of the circle a strip this far either side of the middle covers
  const wide = Math.tan((r.pellets.cone * Math.PI) / 180) * metres, caught = (half: number) => { const k = Math.min(1, half / wide); return (2 / Math.PI) * (Math.asin(k) + k * Math.sqrt(1 - k * k)); };
  // far out they go over the shoulders and between the legs too
  if (zone !== "head") return (one * r.pellets.count * caught(0.27)) / (1 + (wide / 1.1) ** 2);
  const share = Math.min(1, (0.16 / wide) ** 2); return r.pellets.count * fade(r, metres) * (r.damage.head * share + r.damage.torso * (1 - share) * caught(0.24) * Math.min(0.7, 0.2 / wide));
}
/** Hits it takes to put somebody down from `metres` away, all in one `zone`. */
export const toKill = (r: Rifle, zone: keyof Rifle["damage"], metres: number) => { const d = harm(r, zone, metres); return d <= 0 ? Infinity : Math.ceil(100 / d - 1e-9); };
/** Seconds from the first shot to the `n`th, fired as fast as the gun goes. A burst gun waits out its pause after every burst. */
export const volley = (r: Rifle, n: number) => { const b = r.auto?.burst; return b ? Math.floor((n - 1) / b) * ((b - 1) * r.cycle + r.auto!.pause!) + ((n - 1) % b) * r.cycle : (n - 1) * gap(r); };
/** Seconds from deciding to shoot somebody `metres` away to them being down: raise the sight, fire every shot it takes into `zone`, and let the last one land. */
export const ttk = (r: Rifle, zone: keyof Rifle["damage"], metres: number) => { const n = toKill(r, zone, metres); return n === Infinity ? Infinity : r.ads + volley(r, n) + metres / r.velocity; };
/** True when aiming fills the screen with a scope picture. */
export const picture = (r: Pick<Rifle, "scope">) => r.scope !== "none" && r.scope !== "dot";
/** Whether working the bolt after a shot takes your eye off the sight. A scoped bolt-action gun does it unless its bolt is straight-pull; on irons the cheek stays down; every other action is worked without a break in the aim. `cycling` is the bolt being worked, or about to be. */
export const unscopes = (r: Rifle, cycling: boolean) => cycling && r.action === "bolt" && !r.straight && r.scope !== "none";
/** Whether you can aim this far into a reload. A scoped single-shot takes your eye off the glass to load it: the BFG 50 until its bolt is shut, the Sharps until its lever is back up. */
export const aims = (r: Rifle, t: number, warm: boolean) => (r.turnbolt ? t >= SHUT : r.action === "single" && picture(r) ? t >= LEVER_UP : warm && t >= SEAT);

/** How hard everything a gun fires is pulled down, in m/s², so only `velocity` sets how far it drops. A firework flies itself. */
const GRAVITY = 60;
/** Three heavy, three light, three rapid, a long one, the silly ones, then whatever came later, so a gun never loses its key. The loadout screen counts on it, and numbers them in this order. */
export const RIFLES: Rifle[] = [
  { id: "intervention", name: "Intervention", model: "intervention", blurb: "The one from every trickshot montage. Flat and fast, and just as good near or far.", action: "bolt", cycle: 1.13, mag: 15, reload: 2.3, ads: 0.292, zoom: [4.5, 9], move: 0.93, velocity: 1700, drop: GRAVITY, power: 6.25, kick: 1.25, damage: { head: 250, torso: 125, limb: 80 }, hipSpread: 2.6, scope: "mildot", sound: { shot: "shot_heavy", pitch: 1, low: 1 }, paint: 0x3d4145, falloff: [[100, 1], [200, 0.7]] },
  { id: "awp", name: "AWP", model: "awp", blurb: "The big green one you've died to in every other shooter. Happiest at medium range.", action: "bolt", cycle: 0.923, mag: 9, reload: 2.6, ads: 0.216, zoom: [4, 8], move: 0.96, velocity: 1200, drop: GRAVITY, power: 4, kick: 1.45, damage: { head: 250, torso: 110, limb: 65 }, hipSpread: 3, scope: "duplex", sound: { shot: "shot_heavy", pitch: 0.92, low: 1.15 }, paint: 0x474c35, falloff: [[8, 0.8], [20, 1], [45, 1], [70, 0.75]] },
  { id: "barrett", name: "Barrett M82", model: "barrett", blurb: "Hits like a truck and handles like one as well. Goes through walls, and unlike the BFG, it fires again without reloading.", action: "semi", cycle: 0.5, mag: 10, reload: 3.6, ads: 0.454, zoom: [5, 10], move: 0.82, velocity: 1850, drop: GRAVITY, power: 9, kick: 1.8, blow: { up: 1.6, slow: 3, dust: 2.2 }, heft: 1, damage: { head: 300, torso: 120, limb: 70 }, loud: 60, hipSpread: 3.2, scope: "mildot", sound: { shot: "shot_fifty", pitch: 1, low: 1.5, works: "fifty" }, paint: 0x7d6c52, falloff: [[75, 1], [150, 0.45]] },
  { id: "scout", name: "Scout", model: "scout", blurb: "The fastest there is, to run with, scope and cycle. If you're standing still, you're using it wrong.", action: "bolt", cycle: 0.52, mag: 10, reload: 1.7, ads: 0.14, zoom: [2.8, 5], move: 1.08, velocity: 1500, drop: GRAVITY, power: 1.4, kick: 0.7, damage: { head: 240, torso: 45, limb: 30 }, hipSpread: 1.2, scope: "chevron", sound: { shot: "shot_light", pitch: 1.05, low: 0.45 }, paint: 0x666c72, falloff: [[40, 1], [90, 0.75]] },
  { id: "mosin", name: "Mosin-Nagant", model: "bolt_action_rifle_7_62", blurb: "Your grandfather's rifle. Old wood, honest glass, and it hits harder than anything else this light.", action: "bolt", cycle: 0.78, mag: 7, reload: 2.0, ads: 0.205, zoom: [3.5, 3.5], move: 1.02, velocity: 520, drop: GRAVITY, power: 3, kick: 1, damage: { head: 220, torso: 105, limb: 62 }, hipSpread: 1.8, scope: "post", sound: { shot: "shot_wood", pitch: 1, low: 0.75 }, paint: 0x7a4a2a, falloff: [[10, 1], [20, 0.92], [90, 0.87]], refuses: ["sidedot", "sideacog", "notchside", "ghostside", "quickmag"] },
  { id: "dragunov", name: "Dragunov SVD", model: "dragunov", blurb: "For people who'd rather keep shooting than aim longer. A quick follow-up to the body finishes anyone at any range.", action: "semi", cycle: 0.25, mag: 15, reload: 1.9, ads: 0.194, zoom: [3, 6], move: 1, velocity: 1700, drop: GRAVITY, power: 1.6, kick: 0.62, damage: { head: 85, torso: 50, limb: 20 }, hipSpread: 1.8, scope: "chevron", sound: { shot: "shot_semi", pitch: 1.02, low: 0.55 }, paint: 0x5a3219 },
  // Three of these on purpose. Each has its own trigger rhythm and its own range; another one has to bring a third thing, not other numbers.
  { id: "ak47", name: "AK-47", model: "ak47", blurb: "Every war since the fifties has brought one along. It kicks upward hard, so pull down as you spray.", action: "auto", cycle: 0.1, mag: 30, reload: 2.2, ads: 0.184, zoom: [1.35, 1.35], move: 1, velocity: 620, drop: GRAVITY, power: 1.3, kick: 0.5, damage: { head: 125, torso: 36, limb: 26 }, hipSpread: 2.6, scope: "none", sound: { shot: "shot_ak", pitch: 1, low: 0.6 }, paint: 0x8c6032, auto: { up: 0.44, side: 0.3, bloom: 0.1 }, falloff: [[20, 1], [45, 0.7], [90, 0.45]] },
  { id: "m16", name: "M16", model: "m16", blurb: "The burst-fire rifle for steady hands. The whole burst lands where you aim, and up close one burst kills.", action: "burst", cycle: 0.08, mag: 30, reload: 2.2, ads: 0.184, zoom: [1.5, 1.5], move: 1, velocity: 620, drop: GRAVITY, power: 1.3, kick: 0.3, damage: { head: 125, torso: 36, limb: 26 }, hipSpread: 2.2, scope: "none", sound: { shot: "shot_burst", pitch: 1, low: 0.45 }, paint: 0x2f3236, auto: { up: 0.15, side: 0.12, bloom: 0.02, burst: 3, pause: 0.28 }, falloff: [[20, 1], [45, 0.7], [90, 0.45]] },
  { id: "ppsh", name: "PPSh-41", model: "ppsh", blurb: "A huge drum that sprays a whole room. Get close, because it does very little at range.", action: "auto", cycle: 0.06, mag: 71, reload: 2.9, ads: 0.162, zoom: [1.25, 1.25], move: 1.06, velocity: 480, drop: GRAVITY, power: 0.5, kick: 0.28, damage: { head: 44, torso: 26, limb: 17 }, hipSpread: 1.7, scope: "none", sound: { shot: "shot_hose", pitch: 1, low: 0.4 }, paint: 0x7a5630, auto: { up: 0.25, side: 0.55, bloom: 0.13 }, falloff: [[14, 1], [42, 0.45]] },
  // the other way round from the rest: nothing much in a doorway, the most of any body shot but the big two down a long street
  { id: "sharps", name: "Sharps 1874", model: "sharps", blurb: "One big, slow bullet that hits harder the farther it flies. Aim high, and stay out of doorways.", action: "single", cycle: 0.3, mag: 1, reload: 1.4, ads: 0.302, zoom: [3, 6], move: 0.95, velocity: 236, drop: GRAVITY, power: 3.4, kick: 1.55, damage: { head: 300, torso: 150, limb: 85 }, hipSpread: 2.8, scope: "ladder", sound: { shot: "shot_sharps", pitch: 1, low: 1.35 }, paint: 0x744525, falloff: [[15, 0.28], [60, 1]] },
  { id: "musket", name: "Brown Bess", model: "musket", blurb: "One lead ball and a great deal of smoke. It falls a long way, so aim high.", action: "single", cycle: 0.3, mag: 1, reload: 6, ads: 0.281, zoom: [1.25, 1.25], move: 0.94, velocity: 294, drop: GRAVITY, power: 1.6, kick: 1.7, damage: { head: 300, torso: 180, limb: 90 }, hipSpread: 1.6, scope: "none", sound: { shot: "shot_musket", pitch: 1, low: 1.5 }, paint: 0x945a30,
    only: ["noirons", "laser", "tracker"],
    flint: { wander: 0.5, hang: 0.12, bayonet: { id: "bayonet", name: "Bayonet", blurb: "", swing: 0.85, reach: 3.4, arc: 7, cleave: false, front: 130, back: 240, move: 1, window: [0, 0.38] } } },
  { id: "potato", name: "Potato cannon", model: "potato", blurb: "It's a potato, and it's coming in fast. Nobody wants that on their gravestone.", action: "single", throws: { what: "potato", girth: 0.06, near: 3 }, cycle: 0.3, mag: 1, reload: 3.2, ads: 0.259, zoom: [1.25, 1.25], move: 0.96, velocity: 116, drop: GRAVITY, zero: 12, power: 0, kick: 1.2, damage: { head: 200, torso: 150, limb: 110 }, hipSpread: 1.8, scope: "none", sound: { shot: "shot_potato", pitch: 1, low: 0 }, paint: 0xe4e1d6 },
  // the one for walls: nothing else may have more `power`, and three seconds between shots is what that costs
  { id: "bfg50", name: "BFG 50", model: "bfg50", blurb: "A .50 cal this big doesn't care about walls. One round per reload, so make it count.", action: "single", turnbolt: true, cycle: 0.3, mag: 1, reload: 3.3, ads: 0.432, zoom: [5, 10], move: 0.84, velocity: 1900, drop: GRAVITY, power: 14.6, kick: 2.1, damage: { head: 400, torso: 300, limb: 90 }, loud: 80, hipSpread: 3.6, scope: "mildot", sound: { shot: "shot_bfg", pitch: 1, low: 1.5, works: "fifty" }, paint: 0x4a4d52, falloff: [[75, 1], [200, 0.3]] },
];
/** What leaves a musket when you fire before you've taken the ramrod out. */
export const RAMROD = { id: "ramrod", name: "Ramrod", velocity: 155, drop: GRAVITY, power: 1, damage: { head: 300, torso: 200, limb: 150 } };
export const PISTOL: Rifle = { id: "pistol", name: "Walther P38", model: "service_pistol", blurb: "A little pistol that shoots as fast as you can click. For when plan A runs dry.", action: "semi", handgun: true, cycle: 0.13, mag: 9, reload: 1.25, ads: 0.108, zoom: [1.25, 1.25], move: 1.1, velocity: 320, drop: GRAVITY, power: 0.6, kick: 0.4, damage: { head: 130, torso: 52, limb: 34 }, falloff: [[18, 1], [45, 0.5]], hipSpread: 1.0, scope: "none", sound: { shot: "shot_pistol", pitch: 1, low: 0.3 }, paint: 0x333333 };
/** The guns for slot 2, and only there. The first is what you get if you never choose. */
export const SIDEARMS: Rifle[] = [
  PISTOL,
  { id: "deagle", name: "Desert Eagle", model: "deagle", blurb: "The hand cannon from every action movie. It kicks like a mule and shoots through cover.", action: "semi", handgun: true, cycle: 0.34, mag: 7, reload: 1.5, ads: 0.151, zoom: [1.35, 1.35], move: 1.06, velocity: 400, drop: GRAVITY, power: 4, kick: 1.7, damage: { head: 180, torso: 72, limb: 50 }, falloff: [[20, 1], [50, 0.5]], hipSpread: 1.6, scope: "none", sound: { shot: "shot_magnum", pitch: 1, low: 0.9 }, paint: 0x9a9da2 },
  { id: "r870", name: "Remington 870", model: "r870", blurb: "Made for hallways and tight corners. Deadly up close, useless far away.", action: "pump", pellets: { count: 12, cone: 2 }, cycle: 0.8, mag: 6, reload: 1.6, ads: 0.184, zoom: [1.25, 1.25], move: 1.04, velocity: 400, drop: GRAVITY, power: 0.3, kick: 1.5, damage: { head: 34, torso: 15, limb: 11 }, hipSpread: 1.4, scope: "none", sound: { shot: "shot_pump", pitch: 1, low: 1 }, paint: 0x7a4526, falloff: [[20, 1], [50, 0.35]] },
  { id: "coach", name: "Coach Gun", both: true, model: "coach", blurb: "Fire both barrels at once to end any fight in a doorway. Then you're reloading while everyone else keeps shooting.", action: "break", pellets: { count: 16, cone: 2.8 }, cycle: 0.22, mag: 2, reload: 2.4, ads: 0.216, zoom: [1.25, 1.25], move: 1.02, velocity: 400, drop: GRAVITY, power: 0.3, kick: 1.9, damage: { head: 36, torso: 17, limb: 11 }, hipSpread: 1.7, scope: "none", sound: { shot: "shot_break", pitch: 1, low: 1, works: "break" }, paint: 0x6f3d20, falloff: [[10, 1], [32, 0.3]] },
  { id: "bb", name: "BB gun", model: "bb", blurb: "You'll shoot someone's eye out. That's the plan.", action: "lever", bead: { eye: 150, bounces: 2 }, cycle: 0.3, mag: 650, reload: 6, ads: 0.13, zoom: [1.25, 1.25], move: 1.1, velocity: 294, drop: GRAVITY, zero: 8, power: 0, kick: 0.08, damage: { head: 50, torso: 15, limb: 10 }, hipSpread: 1, scope: "none", sound: { shot: "shot_bb", pitch: 1, low: 0 }, paint: 0xa3643a, suppressed: true, notice: 0.6 },
  { id: "paintball", name: "Paintball gun", model: "paintball", blurb: "Hold the trigger and aim for the face: they can't dodge what they can't see.", action: "semi", throws: { what: "paint", girth: 0.02, blind: 1 }, cycle: 0.13, mag: 40, reload: 2.2, ads: 0.14, zoom: [1.25, 1.25], move: 1.08, velocity: 168, drop: GRAVITY, zero: 15, power: 0, kick: 0.16, damage: { head: 20, torso: 20, limb: 20 }, hipSpread: 1.5, scope: "none", sound: { shot: "shot_paint", pitch: 1, low: 0 }, paint: 0x2b62c9, suppressed: true, notice: 0.4 },
  { id: "firework", name: "Firework", model: "firework", blurb: "Whoever it bursts near sparkles, even through walls. It won't kill them. That's your job.", action: "single", handgun: true, throws: { what: "firework", girth: 0.12, burst: 6.5, glow: 3, fuse: 1.4 }, cycle: 0.3, mag: 1, reload: 3.6, ads: 0.13, zoom: [1.25, 1.25], move: 1.08, velocity: 42, drop: 0, power: 0, kick: 0.7, damage: { head: 25, torso: 25, limb: 25 }, hipSpread: 1.2, scope: "none", sound: { shot: "shot_firework", pitch: 1, low: 0 }, paint: 0xa9713f },
];
/** Every gun in the game. */
export const GUNS: Rifle[] = [...SIDEARMS, ...RIFLES];
/** Seconds to bring a gun up. The slower one makes you walk, the longer it takes, and a pistol is always the quickest way out of an empty rifle. */
export const drawTime = (r: Rifle) => (r.handgun ? 0.3 : Math.min(0.6, Math.max(0.36, 0.4 + (1.08 - r.move) * 1.1)));

/** The gun as it aims through its main sight or, if it has one, the other sight. */
export const sighted = (r: Rifle, side: boolean): Rifle => (side && r.side ? { ...r, ...r.side } : r);
/** Both sights take this much longer to raise. */
const raise = (r: Rifle, k: number): Partial<Rifle> => ({ ads: r.ads * k, ...(r.side ? { side: { ...r.side, ads: r.side.ads * k } } : {}) });

export type Slot = "optic" | "muzzle" | "under" | "mag";
export interface Part { id: string; slot: Slot; name: string; note: string; /** an extra sight you swap to, canted off the side of the rail */ alt?: "side"; /** goes only on a gun whose `only` names it */ listed?: true; /** fits only a bolt-action gun, and never the turn-bolt one whose heavy kick is the reason you have to leave the scope */ bolt?: true; /** takes the stock scope off, so only a gun that has one takes it */ unscopes?: true; fit(r: Rifle): Partial<Rifle> }
export const SLOTS: { slot: Slot; label: string; bare: string; note: string }[] = [
  { slot: "optic", label: "Optic", bare: "Stock sight", note: "What it came with." }, { slot: "muzzle", label: "Muzzle", bare: "Stock", note: "Nothing on the end." },
  { slot: "under", label: "Under", bare: "Nothing", note: "No extra attachment." }, { slot: "mag", label: "Magazine", bare: "Stock", note: "The usual one." },
];
/** The places this gun takes a part. One that holds a single round has no magazine to swap, a sidearm stays as it is, and nothing you can buy fits a silly gun. Nothing made since fits a musket either, but it gets one slot for the joke, a laser or a ballistic tracker taped on, and you choose whether it keeps its sights. */
/** Its ball wanders far enough off your aim to be worth telling anyone: past a head's width at 200 m. */
export const strays = (r: Pick<Rifle, "flint">) => (r.flint?.wander ?? 0) >= 0.05;
export const slotsOf = (r: Pick<Rifle, "id" | "action" | "flint" | "throws">) => (r.throws || SIDEARMS.some((q) => q.id === r.id) ? [] : r.flint ? SLOTS.filter((s) => s.slot === "optic" || s.slot === "under") : SLOTS.filter((s) => s.slot !== "mag" || r.action !== "single"));
/** Whether this gun takes this part: it has the slot, the part is on its list if it keeps one (and a part that waits to be listed is), and it doesn't refuse it. */
export const takes = (r: Pick<Rifle, "id" | "action" | "turnbolt" | "flint" | "throws" | "only" | "refuses">, p: Part) => slotsOf(r).some((s) => s.slot === p.slot) && (r.only ? r.only.includes(p.id) : !p.listed) && !r.refuses?.includes(p.id) && !(p.bolt && (r.action !== "bolt" || r.turnbolt)) && !(p.unscopes && GUNS.find((g) => g.id === r.id)?.scope === "none");
/** The parts of a kit that this gun takes. */
export const partsFor = (r: Parameters<typeof takes>[0], f?: Fitted) => partsOf(f).filter((p) => takes(r, p));
/** Every part gives something and costs something. */
export const PARTS: Part[] = [
  // first, so they're timed against the bare gun whatever optic goes on after
  { id: "sidedot", slot: "under", alt: "side", name: "Side red dot", note: "A clear view for close range. A little heavier, and the main sight is a little slower.", fit: (r) => ({ ads: r.ads * 1.1, move: r.move * 0.99, side: { scope: "dot", zoom: [1.35, 1.35], ads: r.ads * (r.scope === "none" ? 0.95 : 0.55) } }) },
  { id: "sideacog", slot: "under", alt: "side", name: "Side ACOG", note: "2× next to your main sight. Heavier, and slower to raise.", fit: (r) => ({ ads: r.ads * 1.15, move: r.move * 0.98, side: { scope: "chevron", zoom: [2, 2], ads: r.ads * (r.scope === "none" ? 1.15 : 0.78) } }) },
  // canted iron sights: no glass, no picture, you look down the real thing. The ring is the quicker, the notch the tighter
  { id: "notchside", slot: "under", alt: "side", name: "Side notch irons", note: "Notch and post, canted to the side. A bit closer. Heavier, and the main sight is a little slower.", fit: (r) => ({ ads: r.ads * 1.04, move: r.move * 0.99, side: { scope: "none", zoom: [1.15, 1.15], ads: r.ads * (r.scope === "none" ? 0.95 : 0.46) } }) },
  { id: "ghostside", slot: "under", alt: "side", name: "Side ghost ring", note: "Ring and post, canted to the side. The quickest to raise, a wider view. Heavier, and the main sight is a little slower.", fit: (r) => ({ ads: r.ads * 1.04, move: r.move * 0.99, side: { scope: "none", zoom: [1.1, 1.1], ads: r.ads * (r.scope === "none" ? 0.85 : 0.36) } }) },
  { id: "irons", slot: "optic", unscopes: true, name: "Irons", note: "Take the scope off. A clean, open view, quick to raise, with only a little zoom.", fit: (r) => ({ scope: "none", zoom: [1.1, 1.1], ads: r.ads * 0.4 }) },
  { id: "noirons", slot: "optic", listed: true, name: "No irons", note: "Off come the sights. You hold it low and level and look along the barrel, the way it was drilled.", fit: () => ({ bare: true }) },
  { id: "reddot", slot: "optic", name: "Red dot", note: "Almost no zoom and a clear view. Quicker than a scope.", fit: (r) => ({ scope: "dot", zoom: [1.35, 1.35], ads: r.ads * (r.scope === "none" ? 0.95 : 0.5) }) },
  { id: "acog", slot: "optic", name: "ACOG", note: "2×, quick to look through.", fit: (r) => ({ scope: "chevron", zoom: [2, 2], ads: r.ads * (r.scope === "none" ? 1.1 : 0.72) }) },
  { id: "longscope", slot: "optic", name: "Long range", note: "Up to twice the zoom. Slower to raise.", fit: (r) => ({ scope: "mildot", zoom: [r.zoom[0] * 1.5, Math.max(r.zoom[1], r.zoom[0] * 1.4) * 1.9], ads: r.ads * (r.scope === "none" ? 1.6 : 1.2) }) },
  { id: "suppressor", slot: "muzzle", name: "Suppressor", note: "They can't hear you fire, and take longer to find you. No flash. Slower bullet.", fit: (r) => ({ suppressed: true, velocity: r.velocity * 0.85, notice: (r.notice ?? 0) + 0.45 }) },
  { id: "brake", slot: "muzzle", name: "Muzzle brake", note: "Half the kick. Loud, so they find you sooner.", fit: (r) => ({ kick: r.kick * 0.5, notice: (r.notice ?? 0) - 0.12 }) },
  { id: "bipod", slot: "under", name: "Bipod", note: "No scope sway. Crouch or rest it on a ledge and stay put: shots go true the moment the sight comes up, and the ground takes the kick. Heavier.", fit: (r) => ({ bipod: true, move: r.move * 0.92 }) },
  { id: "foregrip", slot: "under", name: "Foregrip", note: "Scopes in faster. Heavier, and kicks a little more.", fit: (r) => ({ ...raise(r, 0.8), kick: r.kick * 1.12, move: r.move * 0.96 }) },
  { id: "laser", slot: "under", name: "Laser", note: "Much tighter from the hip. They can see it too.", fit: (r) => ({ laser: true, hipSpread: r.hipSpread * 0.4, notice: (r.notice ?? 0) - 0.1 }) },
  { id: "tracker", slot: "under", listed: true, name: "Ballistic tracker", note: "Scoped in, marks where to aim for the head you're looking at. Heavy and lopsided: slower to raise, kicks harder.", fit: (r) => ({ tracker: true, ads: r.ads * 1.15, move: r.move * 0.97, kick: r.kick * 1.25 }) },
  { id: "extended", slot: "mag", name: "Extended", note: "More rounds. Slower reload.", fit: (r) => ({ mag: Math.ceil(r.mag * 1.5), reload: r.reload * 1.25 }) },
  { id: "straight", slot: "mag", bolt: true, name: "Straight-pull bolt", note: "Work the bolt without leaving the scope. Holds fewer rounds.", fit: (r) => ({ straight: true, mag: Math.max(3, Math.round(r.mag * 0.7)) }) },
  { id: "quickmag", slot: "mag", name: "Quick mag", note: "Much faster reload. Fewer rounds.", fit: (r) => ({ mag: Math.max(3, Math.floor(r.mag * 0.75)), reload: r.reload * 0.58 }) },
];
/** Live messages and older recordings use `side` for the extra sight. */
export type Fitted = Partial<Record<Slot, string>> & { side?: string };
const altPart = (id: string | undefined) => PARTS.find((p) => p.alt && p.id === id);
export const partsOf = (f: Fitted = {}) => {
  const side = altPart(f.under) ?? altPart(f.side);
  return PARTS.filter((p) => p.alt ? p === side : f[p.slot] === p.id);
};
/** Whether a gun is loaded from a stripper clip pushed in from above rather than a magazine: the Mosin, until it's fitted a box. It's the same on your screen and everybody else's, and the model shows it. */
export const clipFed = (r: Pick<Rifle, "id" | "model" | "action" | "turnbolt" | "flint" | "throws" | "only" | "refuses">, f?: Fitted) => r.model === "bolt_action_rifle_7_62" && !partsFor(r, f).some((p) => p.id === "extended");
export const fitted = (r: Rifle, f?: Fitted): Rifle => partsFor(r, f).reduce((q, p) => ({ ...q, ...p.fit(q) }), r);

/** How a hand works the thing: a knife cuts across and thrusts, a bat sweeps level, a hammer comes down from above, a stick sweeps low and long. */
export type Style = "blade" | "bat" | "hammer" | "stick" | "bottle";
export interface Knife {
  id: string; name: string; blurb: string; /** seconds per swing */ swing: number; reach: number; /** half-angle of the cut, in degrees */ arc: number; /** cuts everyone in the arc instead of the first */ cleave: boolean;
  /** damage to a body in front, to a body from behind, and to a head when that isn't the same as the body */ front: number; back: number; head?: number; move: number;
  /** The part of the swing it hurts in, as fractions of `swing`: from the press until it starts back. The swing on screen is timed from it. Whoever the arc crosses while it's open is hit, once per swing. */
  window: [open: number, close: number];
  /** how it's swung; a knife when left out */ style?: Style;
  /** metres a second it shoves whoever it hits back */ push?: number;
  /** it goes to pieces when it kills, and is a handful of jagged neck until a fresh one has been drunk and flipped round. `reload` is how long that takes, in seconds */ breaks?: boolean; reload?: number;
  /** what it sounds like when it isn't a knife: the cue of a swing, and of a hit. Blunt things don't cut. */ sound?: { swing: string; hit: string };
}
export const KNIVES: Knife[] = [
  { id: "kabar", name: "KA-BAR", blurb: "Plain, dependable, and all the knife most people need. A quick stab, so put it on them.", swing: 0.46, reach: 1.9, arc: 16, cleave: false, front: 120, back: 240, move: 1.2, window: [0, 0.38] },
  { id: "karambit", name: "Karambit", blurb: "Curled like a tiger's claw. A scratch from the front, backstab galore from behind.", swing: 0.26, reach: 2.0, arc: 14, cleave: false, front: 60, back: 240, move: 1.3, window: [0, 0.49] },
  { id: "kukri", name: "Kukri", blurb: "Made for hacking through jungle. Heavy to carry, and one cut goes through everyone in front of you.", swing: 0.66, reach: 2.5, arc: 40, cleave: true, front: 140, back: 260, move: 1.14, window: [0, 0.45] },
  { id: "machete", name: "Machete", blurb: "Outreaches every blade, but only where you point it.", swing: 0.6, reach: 2.75, arc: 12, cleave: false, front: 130, back: 250, move: 1.16, window: [0, 0.64], sound: { swing: "machete_swing", hit: "knife_hit" } },
  { id: "bat", name: "Baseball bat", blurb: "Slow, heavy, and the whole room hears about it.", swing: 0.8, reach: 3.05, arc: 56, cleave: true, front: 100, back: 200, head: 150, move: 1.1, window: [0, 0.53], style: "bat", sound: { swing: "bat_swing", hit: "bat_hit" } },
  { id: "hammer", name: "Hammer", blurb: "Short, quick, and every head looks like a nail.", swing: 0.36, reach: 1.9, arc: 13, cleave: false, front: 55, back: 120, head: 120, move: 1.25, window: [0, 0.45], style: "hammer", sound: { swing: "hammer_swing", hit: "hammer_hit" } },
  { id: "hockey_stick", name: "Hockey stick", blurb: "Still smells like the rink. Long, wide, and it checks whoever it catches into the boards.", swing: 0.6, reach: 3.2, arc: 46, cleave: true, front: 70, back: 160, move: 1.12, window: [0, 0.53], style: "stick", push: 5, sound: { swing: "stick_swing", hit: "stick_hit" } },
  { id: "bottle", name: "Glass bottle", blurb: "Breaks on the first face it meets, so drink another and go again.", swing: 0.44, reach: 1.75, arc: 20, cleave: false, front: 105, back: 200, move: 1.26, window: [0, 0.47], style: "bottle", breaks: true, reload: 2.8, sound: { swing: "hammer_swing", hit: "bat_hit" } },
];
/** Whether a weapon, going by the name it has in the feed, goes to pieces on a kill. */
export const shatters = (name: string) => KNIVES.some((k) => k.breaks && k.name === name);
/** A knife in the shape the rest of the game expects from whatever you're holding. */
export const inHand = (k: Knife): Rifle => ({ ...PISTOL, handgun: false, id: k.id, name: k.name, model: k.id, blade: k, cycle: k.swing, mag: 1, ...(k.reload ? { reload: k.reload } : {}), move: k.move, kick: 0, hipSpread: 0 });
/** What somebody has in their hands, as everyone else sees it: a rifle, a sidearm or a knife. */
export interface Held { id: string; parts: Fitted; paint: number }
/** A gun with `both`, as it is when every barrel goes at once. It is another gun to everyone watching, so it has an id of its own. */
const together = (r: Rifle): Rifle => ({ ...r, id: `${r.id}+`, both: undefined, pellets: { count: r.pellets!.count * r.mag, cone: r.pellets!.cone }, kick: r.kick * r.mag, sound: { ...r.sound, stack: r.mag } });
const BLASTS = new Map([...RIFLES, ...SIDEARMS].filter((r) => r.both).map((r) => [r.id, together(r)]));
/** What a gun does with every barrel at once, or nothing if it only has the one way to fire. */
export const blastOf = (r: Rifle) => BLASTS.get(r.id);
/** What one pull of the trigger lets off: the gun as it fires, and how many shells it uses. Both barrels need both shells, or it's one barrel as usual. */
export function shotOf(r: Rifle, both: boolean, loaded: number): { gun: Rifle; spent: number } {
  const all = both && loaded >= r.mag ? blastOf(r) : undefined; return all ? { gun: all, spent: r.mag } : { gun: r, spent: 1 };
}
/** The gun on a mount, fired by whoever has climbed up to it. Nobody carries one, so no list of guns has it. Every round goes through a few of them. */
export const MOUNTED: Rifle = { id: "mounted", name: "Mounted gun", model: "ak47", blurb: "", action: "auto", cycle: 0.065, mag: 1, reload: 1, ads: 0.2, zoom: [1.25, 1.25], move: 1, velocity: 900, drop: GRAVITY, power: 2.2, kick: 0.3, damage: { head: 130, torso: 62, limb: 40 }, hipSpread: 0, scope: "none", sound: { shot: "shot_ak", pitch: 0.8, low: 1.1 }, paint: 0x3a3d40, auto: { up: 0, side: 0, bloom: 0 }, falloff: [[60, 1], [140, 0.6]], loud: 60 };
const HANDS = new Map([MOUNTED, ...RIFLES, ...SIDEARMS, ...BLASTS.values(), ...KNIVES.map(inHand)].map((r) => [r.id, r]));
/** How far away enemies hear this gun fire, in metres. Nobody hears a suppressed one. */
export const earshot = (r: Pick<Rifle, "loud"> | undefined, quiet: boolean | undefined) => (quiet ? 0 : (r?.loud ?? 40));
export const weaponOf = (id: string) => HANDS.get(id);

export type NadeId = "frag" | "impact" | "stun" | "smoke";
/** Anything you can carry a few of that comes back on a timer. */
export interface Pack<I extends string = string> { id: I; name: string; note: string; carry: number; refill: number }
export interface Nade extends Pack<NadeId> { /** seconds from pulling the pin */ fuse: number; /** goes off when it touches something */ touch: boolean; /** metres it reaches, and what it does at the centre */ radius: number; damage: number }
export const NADES: Record<NadeId, Nade> = {
  frag: { id: "frag", name: "Frag", note: "Four-second fuse. They run from it, so hold G to cook it.", fuse: 4, touch: false, radius: 9, damage: 190, carry: 2, refill: 14 },
  impact: { id: "impact", name: "Impact", note: "Goes off when it touches anything. Smaller blast.", fuse: 6, touch: true, radius: 5.5, damage: 165, carry: 2, refill: 14 },
  stun: { id: "stun", name: "Stun", note: "Blinds anyone facing it for three seconds. You too.", fuse: 2, touch: false, radius: 15, damage: 0, carry: 2, refill: 10 },
  smoke: { id: "smoke", name: "Smoke", note: "", fuse: 2.6, touch: true, radius: 6.2, damage: 0, carry: 2, refill: 14 },
};
/** seconds after one leaves your hand before you can pull another pin, so a double press doesn't put two in the same spot */
export const NADE_GAP = 0.8;
/** A can that does nothing to anyone: you drink it and move a little better for a while. Every multiplier is 1 for stock. */
export interface Drink extends Pack<"drink"> { /** seconds with both hands on the can */ sip: number; /** seconds the buzz lasts once it's down */ lasts: number; /** seconds to build up to it, and to wear off */ ease: number; /** how much faster you run */ speed: number; /** how much quicker you pick up speed, bend in the air and steer a slide */ agile: number; /** how much wider the picture opens */ view: number }
export const DRINK: Drink = { id: "drink", name: "Energy drink", note: "Cracks open with a hiss. A few swallows and you're quicker on your feet.", sip: 1.9, lasts: 12, ease: 1.2, speed: 1.1, agile: 1.3, view: 1.14, carry: 2, refill: 25 };
/** What the grenade slot can hold: something to throw, or a can to drink. */
export type NadeSlot = Exclude<NadeId, "smoke"> | "drink";
/** Everything with a pocket, thrown or drunk. */
export const PACKS: Record<NadeId | "drink", Pack> = { ...NADES, drink: DRINK };
/** Full damage in the middle, nothing at the edge. */
export const blastAt = (n: Nade, d: number) => n.damage * Math.max(0, 1 - d / n.radius);

/** The workshop: every slider is a multiplier, 1 is stock. */
export interface Tune { cycle: number; ads: number; move: number; kick: number; zoom: number; drop: number }
export const STOCK: Tune = { cycle: 1, ads: 1, move: 1, kick: 1, zoom: 1, drop: 1 };
export const TUNE_RANGE: { key: keyof Tune; label: string; min: number; max: number }[] = [
  { key: "cycle", label: "Fire rate", min: 0.6, max: 2.5 },
  { key: "ads", label: "Scope-in speed", min: 0.6, max: 2.5 },
  { key: "move", label: "Mobility", min: 0.8, max: 1.4 },
  { key: "zoom", label: "Zoom", min: 0.6, max: 1.6 },
  { key: "drop", label: "Bullet drop", min: 0, max: 2 },
  { key: "kick", label: "Recoil", min: 0, max: 2 },
];
export const PAINTS = [0x5d6b52, 0x3f6f73, 0x77716a, 0x8b6a3f, 0x2b2d31, 0xd8d2c4, 0xa33b32, 0xd98a2b, 0x4a5a94, 0xc77fa0];

/** Health starts coming back `after` seconds past the last hit. It comes slowly at first and speeds up over `ramp` seconds, to `peak` health a second. */
/** The last half-minute of a timed match: powers and grenades come back `refill` times as fast, and stamina goes `stamina` times as far. */
export const FINAL = { seconds: 30, refill: 2, stamina: 2 } as const;
export const HEAL = { after: 5, ramp: 4, peak: 12.5 };
/** Health healed in the first `t` seconds of healing: the rate follows a smoothstep up to the peak, so the climb is an S. */
const healedBy = (t: number) => { const x = Math.min(Math.max(t, 0) / HEAL.ramp, 1); return HEAL.peak * (HEAL.ramp * (x ** 3 - x ** 4 / 2) + Math.max(0, t - HEAL.ramp)); };
/** Health after another `dt` seconds, `quiet` seconds since the last hit (counting this step). */
export const healed = (hp: number, dt: number, quiet: number) => Math.min(100, hp + healedBy(quiet - HEAL.after) - healedBy(quiet - dt - HEAL.after));
/** A character's power. Characters are in characters.ts. */
export type Tool = "grapple" | "blink" | "wall" | "pulse" | "none";
const TOOLS: readonly Tool[] = ["grapple", "blink", "wall", "pulse", "none"];
/** What a power was called before, so whoever picked it still has its character. */
const RETOOLED: Record<string, Tool> = { shift: "wall" };
/** A power by whatever name it was saved or filmed under. */
export const toolOf = (name: unknown): Tool | null => { const t = RETOOLED[name as string] ?? name; return TOOLS.includes(t as Tool) ? (t as Tool) : null; };
export type Legs = "classic" | "flow";
export type Difficulty = "ducks" | "braindead" | "chill" | "normal" | "sharp" | "sweaty" | "promax";
/** Something a bot does with its legs on purpose. */
export type Trick = "link" | "chain" | "slide" | "round" | "hop" | "pop" | "across" | "wall" | /** side to side on its spot while it shoots */ "strafe";
/** What anybody picks up in their first few matches: climb and drop, and slide into cover. */
const BASICS: readonly Trick[] = ["link", "slide", "strafe"], EVERYTHING: readonly Trick[] = [...BASICS, "round", "hop", "across", "chain", "pop", "wall"];
/** What good players do besides shooting straight. A level without it does none of this. */
export interface Craft {
  /** least seconds between two grenades from one side, and the longest one holds a frag with the pin out */ gap: number; cook: number;
  /** 0 to 1, how often one shows a shoulder to draw your shot, then swings out while you work the bolt */ bait: number; /** comes at you when it hears you reload, or steps out when it hears you fire something with a bolt to work */ punish: number; /** goes straight for whoever dropped the one beside it */ trade: number; /** leaves cover in a slide or a jump */ leap: number;
  /** one keeps you pinned while another goes round */ pairs: boolean;
  /** goes to where you were headed when it lost you, not where you were */ read: number;
  /** how far its aim has settled already when you step out where it was watching */ hold: number; /** 0 to 1, how well it follows somebody crossing its view: its aim opens less for the turning, and it leads them more */ track: number;
}
export interface BotSkill {
  /** 0 to 1, how often in each 0.4 s it notices somebody sprinting within 14 m. Walking gets past it */ listen: number;
  /** 0 to 1, how often it runs somewhere nothing it knows of calls for running. The rest of the time it walks and looks about. Fresh word of somebody makes it likelier */ hurry: number;
  /** 0 to 1, how often it puts smoke down of its own accord: to cross ground somebody could see, or between itself and whoever has it pinned */ smokes: number;
  /** seconds it takes to decide to shoot somebody new */ react: number;
  /** degrees its aim is off by at first, and seconds holding still that narrows it to about a quarter. Moving and turning open it again */ aim: number; settle: number;
  /** metres off it could be, at the most, where its target stands, before it fires: close up it shoots sooner than far off */ sure: number; /** seconds behind it is: it aims at where you were that long ago, and can't fire until it has seen you that long */ lag: number; /** radians a second its view turns at the most */ turn: number;
  /** 0 to 1, how readily it picks out somebody straight ahead and commits to a shot at them the longer it has them there, rather than waiting on a perfect picture. At 0 the middle of its view is no sharper than the rest and it never settles for less */ keen: number;
  /** 0 to 1, the share of teammates it sees drop that go past it, busy looking elsewhere. Mid-reload it misses more */ heedless: number;
  /** 0 to 1, the share of its scoped shots it takes the moment the sight is true, a quickscope, rather than once it is all the way in */ quick: number;
  /** seconds a quarter turn takes when something makes it look round: quick to start, easing in at the end. A smaller turn takes less, and none goes faster than `turn` */ flick: number; /** share of a flick it swings past where it meant to look, before it pulls back onto it */ rough: number;
  /** false and they never fire: sitting ducks */ shoots: boolean; assist: number; peek: number;
  /** kills from one spot before they come for you there */ camp: number; /** most that come at once, and the seconds between one setting off and the next */ push: number; rally: number;
  /** Chance of going looking for whoever killed it. Dying to the same camper again makes it likelier. */ spite?: number;
  /** false and they only throw smoke */ frags: boolean; /** 0 to 1, how often they do the clever thing: duck, move on, look where a shot came from */ wits: number;
  /** 0 to 1, how often one caught out dodges, takes cover or comes after you, and how hard it dances when it does. At 0 it walks its route whatever happens */ fight: number;
  /** bots here aren't all alike: a `sweaty` share keep the full `fight` and know every move, a `calm` share never fight at all, and the rest draw their fight from `low` to `high` */ mixed?: { low: number; high: number; sweaty: number; calm: number };
  /** 0 to 1, how often it moves on to somewhere else when a peek ends, rather than ducking back and peeking the same spot again. Left out, it moves on now and then, more once you've gone quiet */ roam?: number;
  /** what it does on legs like yours: footwork.ts. With none it walks, sprints and crouches, and hops only to get over something it has caught on */ moves: readonly Trick[];
  /** 0 to 1, the share of its scoped shots it stands still for, moving only between them. The rest it takes on the run. Anything without a scope fires on the run at every level */ steady: number;
  /** how quickly it picks out somebody in view who isn't drawing the eye, 1 for an ordinary player. What it can see doesn't change, only how soon it notices */ eyes: number;
  craft?: Craft;
  /** what it has become by the time you reach `GROWN`, for the numbers that change. Below that it's partway there */ grown?: Grown;
}
type Grown = { steady?: number; eyes?: number; listen?: number; react?: number; aim?: number; settle?: number; sure?: number; lag?: number; turn?: number; flick?: number; rough?: number; peek?: number; wits?: number; mixed?: Partial<NonNullable<BotSkill["mixed"]>>; craft?: Partial<Craft> };
/** Who each level plays like, for the menu's card about the bots. */
export const CAST: Record<Difficulty, string> = {
  ducks: "Target practice. They stand there and never fire.",
  braindead: "Lost tourists. They stroll about, aim badly and never dodge. You can walk right up to one.",
  chill: "Someone who just bought the game. They peek, hold spots and fire back, but they stop to shoot and never dodge. They're here to make you feel cracked.",
  normal: "A casual lobby. Most walk around and hold angles, some won't even dodge, and there's always one sweat bunny hopping about.",
  sharp: "Regulars, each out for themselves. Every one of them dodges and aims well, the sweats among them dodge hard and know the advanced moves, and they'll come for you the moment you reload.",
  sweaty: "A try-hard squad. Everyone moves with everything, and they play as a team: they bait your shot, trade their friends and flank while you're pinned.",
  promax: "The five-stack with a group chat. Sweaty, turned all the way up. They hear every sprint and never stand still.",
};
/** Easiest first, the way the menu shows them. */
export const DIFFICULTY: Record<Difficulty, BotSkill & { name: string; blurb: string }> = {
  ducks: { name: "Sitting ducks", eyes: 0.4, hurry: 0, smokes: 0, listen: 0, react: 9, aim: 8, settle: 9, sure: 3, lag: 0.6, turn: 3, keen: 0, heedless: 0.5, quick: 0, flick: 1, rough: 0.3, shoots: false, assist: 0.075, peek: 20, camp: 999, push: 0, rally: 99, frags: false, wits: 0, fight: 0, moves: [], steady: 1, blurb: "They stand there. Nobody shoots back." },
  braindead: { name: "Braindead", eyes: 0.5, hurry: 0.2, smokes: 0, listen: 0, react: 1.8, aim: 16, settle: 3.6, sure: 4, lag: 0.35, turn: 3, keen: 0, heedless: 0.45, quick: 0, flick: 0.9, rough: 0.3, shoots: true, assist: 0.075, peek: 1.5, camp: 6, push: 1, rally: 9, frags: false, wits: 0.3, fight: 0, moves: [], steady: 1, blurb: "They stroll about and mostly miss." },
  chill: { name: "Chill", eyes: 0.85, hurry: 0.3, smokes: 0, listen: 0.15, react: 1.2, aim: 13, settle: 3.2, sure: 3.2, lag: 0.3, turn: 4, keen: 0.6, heedless: 0.35, quick: 0, flick: 0.7, rough: 0.22, shoots: true, assist: 0.04, peek: 2.4, roam: 0.15, camp: 4, push: 2, rally: 6, frags: true, wits: 0.6, fight: 0, moves: [], steady: 1, blurb: "They shoot back, but they won't dodge." },
  normal: { name: "Normal", eyes: 0.9, hurry: 0.3, smokes: 0.1, listen: 0.05, react: 0.4, aim: 8.3, settle: 2.9, sure: 2.2, lag: 0.25, turn: 6, keen: 1, heedless: 0.2, quick: 0, flick: 0.5, rough: 0.16, shoots: true, assist: 0, peek: 1.5, camp: 2, push: 3, rally: 5, spite: 0.45, frags: true, wits: 0.7, fight: 0.95, mixed: { low: 0.35, high: 0.55, sweaty: 0.1, calm: 0.25 }, moves: BASICS, steady: 0.95, grown: { eyes: 1.05, listen: 0.1, steady: 0.75, react: 0.35, aim: 7.5, settle: 2.6, sure: 1.8, lag: 0.22, turn: 7, flick: 0.42, rough: 0.13, wits: 0.8, mixed: { low: 0.5, high: 0.7, sweaty: 0.2, calm: 0.15 } }, blurb: "A casual lobby, with the odd sweat." },
  sharp: { name: "Sharp", eyes: 1.25, hurry: 0.65, smokes: 0.12, listen: 0.12, react: 0.3, aim: 6.4, settle: 2.1, sure: 1.3, lag: 0.18, turn: 9, keen: 1, heedless: 0.1, quick: 0.2, flick: 0.34, rough: 0.1, shoots: true, assist: 0, peek: 0.9, camp: 2, push: 3, rally: 4, spite: 0.65, frags: true, wits: 0.85, fight: 0.97, mixed: { low: 0.55, high: 0.85, sweaty: 0.3, calm: 0 }, moves: BASICS, steady: 0.65, craft: { gap: 15, cook: 0, bait: 0, punish: 0.35, trade: 0, leap: 0.1, pairs: false, read: 0, hold: 0, track: 0 }, grown: { eyes: 1.45, listen: 0.2, steady: 0.45, react: 0.24, aim: 5.8, settle: 1.75, sure: 1.1, lag: 0.13, turn: 11, flick: 0.25, rough: 0.08, wits: 0.92, mixed: { low: 0.65, high: 0.9, sweaty: 0.5 }, craft: { gap: 13, punish: 0.5, leap: 0.15 } }, blurb: "Stand still or reload loudly and you're done." },
  sweaty: { name: "Sweaty", eyes: 1.7, hurry: 1, smokes: 0.15, listen: 0.5, react: 0.18, aim: 5.5, settle: 1.5, sure: 0.9, lag: 0.08, turn: 14, keen: 1, heedless: 0.04, quick: 0.7, flick: 0.14, rough: 0.04, shoots: true, assist: 0, peek: 0.65, camp: 2, push: 4, rally: 2, spite: 0.72, frags: true, wits: 1, fight: 1, moves: EVERYTHING, steady: 0.3, craft: { gap: 9, cook: 0, bait: 0.5, punish: 0.85, trade: 0.95, leap: 0.3, pairs: true, read: 0.5, hold: 0.4, track: 0.25 }, blurb: "You're cooked." },
  promax: { name: "Sweaty Pro Max", eyes: 2.2, hurry: 1, smokes: 0.2, listen: 1, react: 0.18, aim: 5.5, settle: 1.5, sure: 0.9, lag: 0.08, turn: 14, keen: 1, heedless: 0.03, quick: 0.9, flick: 0.12, rough: 0.03, shoots: true, assist: 0, peek: 0.65, camp: 2, push: 4, rally: 2, spite: 0.8, frags: true, wits: 1, fight: 1, moves: EVERYTHING, steady: 0, craft: { gap: 6, cook: 1.3, bait: 0.6, punish: 0.95, trade: 1, leap: 0.4, pairs: true, read: 0.9, hold: 0.75, track: 0.6 }, blurb: "No showers. One group chat. They can hear you sprint." },
};
export const LEVELS = Object.keys(DIFFICULTY) as Difficulty[];
/** The sweats in an open live game, about one in five, as in any lobby. The rest are the room's own level. */
export const LOBBY: readonly { level: Difficulty; share: number }[] = [{ level: "sweaty", share: 0.2 }];
/** The player level where Normal and Sharp reach full strength, about sixty matches in: before it they go easier on you. Normal at its best is still short of Sharp at its least. */
export const GROWN = 30;
/** How far from where they start to `GROWN`, 0 to 1, bots are for somebody at `level`. */
export const grownBy = (level: number) => Math.min(1, Math.max(0, (level - 1) / (GROWN - 1)));
/** The one level that stands for a room of people. Nobody counts for more than `GROWN`, so one veteran doesn't make it hard for a room of beginners. */
export const typicalLevel = (levels: readonly number[]) => (levels.length ? 1 + ((GROWN - 1) * levels.reduce((n, l) => n + grownBy(l), 0)) / levels.length : 1);
/** Bots of this skill against somebody at `level`: they keep up with you until `GROWN`. */
export function seasoned(s: BotSkill, level: number): BotSkill {
  const t = grownBy(level); if (!s.grown || !t) return s;
  const mix = <T extends object>(a: T, b: Partial<T>): T => { const out = { ...a } as Record<string, unknown>; for (const [k, v] of Object.entries(b)) { const was = out[k]; out[k] = typeof v === "number" && typeof was === "number" ? was + (v - was) * t : v && typeof v === "object" && was && typeof was === "object" ? mix(was, v) : was; } return out as T; };
  const { grown, ...rest } = s; return mix(rest as BotSkill, grown as Partial<BotSkill>);
}
/** How much fight one bot has, from its own `nerve`, 0 to 1, which it keeps for the match. */
export const fightOf = (s: BotSkill, nerve: number) => { const m = s.mixed; if (!m || nerve < m.sweaty) return s.fight; const n = nerve - m.sweaty; return n < m.calm ? 0 : m.low + (m.high - m.low) * (n - m.calm) / (1 - m.sweaty - m.calm); };
/** How often the sweats among a mixed level quickscope. */
const SWEAT_QUICK = 0.6;
/** How much likelier than the rest of its level the calm ones are to miss a teammate going down, and how much less the sweats. */
const CALM_HEEDLESS = 1.4, SWEAT_HEEDLESS = 0.3;
/** One bot's own skill, from its `nerve`: at a level where bots differ, whether it's one of the sweaty ones, one of the calm ones, or in between. */
export function own(s: BotSkill, nerve: number): BotSkill {
  const m = s.mixed; if (!m) return s; const sweat = nerve < m.sweaty, fight = fightOf(s, nerve);
  return { ...s, mixed: undefined, fight, moves: sweat ? EVERYTHING : s.moves, quick: sweat ? Math.max(s.quick, SWEAT_QUICK) : s.quick, heedless: s.heedless * (sweat ? SWEAT_HEEDLESS : fight === 0 ? CALM_HEEDLESS : 1) };
}
/** How many times its points a kill on bots this good adds to your level. Easier ones are for warming up and add nothing. */
export const XP_RATE: Record<Difficulty, number> = { ducks: 0, braindead: 0, chill: 0, normal: 1, sharp: 1.25, sweaty: 1.75, promax: 2 };
/** What a level whose bots grow with you pays once they're grown. Each stays short of the next level up at its least, as the bots do. */
const XP_GROWN: Partial<Record<Difficulty, number>> = { normal: 1.15, sharp: 1.5 };
/** What kills on these bots pay against somebody at `level`, rising with the bots. */
export const xpRateAt = (d: Difficulty, level: number) => { const g = XP_GROWN[d], r = XP_RATE[d]; return g === undefined ? r : r + (g - r) * grownBy(level); };
/** In the order the menu shows them. */
export const MODES = ["skirmish", "endless", "sandbox", "live", "private", "ranked", "zombies"] as const;
/** Those, or the tutorial, which is only ever played as a run of lessons picked from its gallery and so is never the one you've picked. */
export type Mode = (typeof MODES)[number] | "tutorial";
/** No clock and nobody wins. You stop when you've had enough. */
export const untimed = (m: Mode) => m === "endless" || m === "zombies" || m === "sandbox" || m === "tutorial";
/** Nothing counts and nothing can go wrong: your own sandbox, or the tutorial, which is a sandbox with lessons in it. */
export const practice = (m: Mode) => m === "sandbox" || m === "tutorial";
/** Played on the server, with other people. */
export const online = (m: Mode): m is "live" | "private" | "ranked" => m === "live" || m === "private" || m === "ranked";
/** How far a lined-up shot may miss by and still count, in metres at about 30 m. Never any against other people, whatever level their bots are. */
export const forgiven = (m: Mode, d: Difficulty) => (online(m) ? 0 : DIFFICULTY[d].assist);

/** The most bots a sandbox holds, as many as there are bodies for on their side. */
export const FIELD = 9;
/** How a sandbox is set up. It has its own bots, so a lazy afternoon in here leaves your matches as hard as they were. */
export interface SandboxSetup { bots: number; level: Difficulty; /** you can't die */ safe: boolean; ammo: boolean; stamina: boolean; /** no wait for your power or grenades */ power: boolean; /** your speed on screen */ speed: boolean }
/** How good the bots are in the mode you've picked. */
export const levelOf = (s: Pick<Settings, "mode" | "difficulty" | "sandbox">) => (s.mode === "sandbox" ? s.sandbox.level : s.mode === "tutorial" ? "ducks" : s.difficulty);

/** A gun and everything you carry with it. There is exactly one for each gun. */
export interface Loadout { rifle: string; parts: Fitted; knife: string; nade: NadeSlot }
export const plain = (rifle: string): Loadout => ({ rifle, parts: {}, knife: "kabar", nade: "frag" });
export const rifleOf = (l: Loadout) => GUNS.find((r) => r.id === l.rifle) ?? RIFLES[0]!;

/** How Highlights lists them: the shelf's own order, by date either way, or by name. */
export const ORDERS = ["best", "new", "old", "name"] as const; export type Order = (typeof ORDERS)[number];
/** Your answers to the two questions before The basics, which skip lessons you'd know from other games. See game/basics. */
export const SHOOTER = ["never", "bit", "lots"] as const; export type Shooter = (typeof SHOOTER)[number];
export const MOVES = ["no", "yes"] as const; export type Moves = (typeof MOVES)[number];
export interface Answers { /** played a shooter on PC */ shooter: Shooter; /** played games with wall running and sliding */ moves: Moves }
const answersFrom = (v: unknown): Answers | null => { const a = v as Partial<Answers> | null; return a && typeof a === "object" && SHOOTER.includes(a.shooter!) && MOVES.includes(a.moves!) ? { shooter: a.shooter!, moves: a.moves! } : null; };
export interface Settings {
  /** one for each of `RIFLES`, in the same order */ loadouts: Loadout[]; /** index of the one in slot 1 */ pick: number; /** id of the sidearm in slot 2, whichever rifle is in slot 1 */ second: string; tunes: Record<string, Tune>; paints: Record<string, number>; /** ids of the tutorial lessons you've done */ lessons: string[]; /** ids of what your own runs of zombies have taught you, see game/ropes */ ropes: string[]; /** you've opened the Tutorial page, so its tab stops flashing */ toured: boolean; /** you've been told, in your first public match, what comes after it */ loopTold: boolean; /** what you said to the questions before The basics, null till you answer them */ basics: Answers | null;
  tool: Tool; legs: Legs; difficulty: Difficulty; mode: Mode; sandbox: SandboxSetup; /** the map the sandbox was last played on, where the next one starts */ sandboxMap: string; map: string; /** what other people call you */ name: string; /** the code of the private game you play in */ code: string;
  sens: number; scopeSens: number; /** vertical degrees, the way Roblox counts them */ view: number; /** use the OS pointer speed and acceleration instead of raw mouse counts; off by default since Chrome adds false jumps to adjusted input */ systemMouse: boolean; /** whether a roll of the wheel or each click of it is one swap or zoom step */ wheel: Wheel; volume: number; music: number; /** how much of the picture is drawn, a level for each control */ graphics: Graphics; /** the game picks the levels itself, by how smoothly it runs. Off once you pick a preset */ auto: boolean; /** the levels you picked with that on, which it leaves alone */ pins: Pins; /** what it found out, by graphics card and screen */ tuned: Record<string, Tuned>;
  /** only the actions this player changed */ keys: Partial<Keys>;
  toggleAds: boolean; invertY: boolean; markers: boolean; dot: boolean; /** a frame-rate readout in the corner */ fps: boolean; shake: number; /** stronger colour fringe, a wider view and action lines when you're fast */ speedFx: boolean; /** how strong each of those is */ speedMix: SpeedMix; /** play your best moments back after a match */ showClips: boolean; /** put them away in Highlights, so they outlast it */ clips: boolean; /** how Highlights lists them */ order: Order;
}
/** The view everybody starts with, in vertical degrees. Bots see as much as this shows */
export const VIEW = 80;
const DEFAULTS: Settings = {
  loadouts: [], pick: 0, second: PISTOL.id, tunes: {}, paints: {}, lessons: [], ropes: [], toured: false, loopTold: false, basics: null, tool: "grapple", legs: "flow", difficulty: "normal", mode: "skirmish", sandbox: { bots: 0, level: "ducks", safe: true, ammo: true, stamina: true, power: true, speed: true }, sandboxMap: "showhome", map: "souk", name: "", code: "",
  sens: 1, scopeSens: 1, view: VIEW, systemMouse: false, wheel: "kinetic", volume: 0.8, music: 0.45, graphics: PRESETS.high, auto: true, pins: {}, tuned: {}, keys: {}, toggleAds: false, invertY: false, markers: true, dot: true, fps: false, shake: 1, speedFx: false, speedMix: { ...AS_MADE }, showClips: true, clips: true, order: "best",
};
/** Radians turned per mouse count at sensitivity 1. */
export const TURN = 0.0022;
/** Slowest and fastest mouse sensitivity. The fastest turns you right round in 95 counts. */
export const SENS = { min: 0.02, max: 30 };
const KEY = "sniper-pro-max";
/** What the rifles were called before they were modelled on real ones, so saved picks and tuning carry over. */
const RENAMED: Record<string, string> = { longhaul: "intervention", skipjack: "scout", redwood: "mosin", metronome: "dragunov", doorstop: "barrett" };
const fuss = (l: Loadout) => Object.keys(l.parts).length + +(l.knife !== "kabar") + +(l.nade !== "frag");
/** Fills in what's missing and brings old names up to date. */
function tidy(raw: Partial<Settings> & { rifle?: string; known?: unknown; physics?: unknown; stamina?: unknown }): Settings {
  // before loadouts there was one saved rifle; it becomes the pick. There was once a choice of movement rules too, and a switch to turn the stamina bar off; both are gone now
  const { rifle, known: _, physics: __, stamina: ___, ...saved } = raw, s: Settings = { ...structuredClone(DEFAULTS), ...saved }, now = (id: string) => RENAMED[id] ?? id;
  s.tool = toolOf(s.tool) ?? DEFAULTS.tool; if (!LEVELS.includes(s.difficulty)) s.difficulty = DEFAULTS.difficulty; if (!(MODES as readonly string[]).includes(s.mode)) s.mode = DEFAULTS.mode; s.lessons = Array.isArray(s.lessons) ? [...new Set(s.lessons.filter((l) => typeof l === "string"))] : []; s.ropes = Array.isArray(s.ropes) ? [...new Set(s.ropes.filter((l) => typeof l === "string"))] : []; s.basics = answersFrom(s.basics); if (!ORDERS.includes(s.order)) s.order = DEFAULTS.order; if (!WHEELS.includes(s.wheel)) s.wheel = DEFAULTS.wheel; s.graphics = graphicsFrom(saved.graphics); s.pins = pinsFrom(saved.pins); s.speedMix = mixFrom(saved.speedMix);
  const box: SandboxSetup = { ...DEFAULTS.sandbox, ...saved.sandbox }; s.sandbox = { ...box, bots: Math.min(FIELD, Math.max(0, Math.floor(box.bots) || 0)), level: LEVELS.includes(box.level) ? box.level : DEFAULTS.sandbox.level };
  // a loadout's gun could once be swapped, leaving two of one gun and none of another; the one in use wins, then the one with the most done to it
  const held = s.loadouts[s.pick], rank = (l: Loadout) => (l === held ? 99 : fuss(l));
  s.pick = Math.max(0, RIFLES.findIndex((r) => r.id === (held?.rifle ?? now(rifle ?? "")))); s.loadouts = RIFLES.map((r) => s.loadouts.filter((l) => l.rifle === r.id).sort((a, b) => rank(b) - rank(a))[0] ?? plain(r.id));
  s.loadouts = s.loadouts.map((l) => {
    if (l.parts?.side === undefined) return l;
    const { side, ...parts } = l.parts;
    if (!PARTS.some((p) => p.slot === "under" && p.id === parts.under) && altPart(side)) parts.under = side;
    return { ...l, parts };
  });
  // a part that's gone from the game, or doesn't go on the gun it was saved for, is dropped
  for (const l of s.loadouts) for (const slot of Object.keys(l.parts) as Slot[]) { const p = PARTS.find((q) => q.slot === slot && q.id === l.parts[slot]); if (!p || !takes(rifleOf(l), p)) delete l.parts[slot]; }
  if (!SIDEARMS.some((r) => r.id === s.second)) s.second = PISTOL.id;
  return { ...s, tunes: Object.fromEntries(Object.entries(s.tunes).map(([id, t]) => [now(id), t])) };
}
export function loadSettings(): Settings {
  try { return tidy(JSON.parse(localStorage.getItem(KEY) ?? "{}")); } catch { return { ...structuredClone(DEFAULTS), loadouts: RIFLES.map((r) => plain(r.id)) }; }
}
/** Things to do whenever settings are saved. */
export const onSettings = new Set<() => void>();
export const saveSettings = (s: Settings) => { localStorage.setItem(KEY, JSON.stringify(s)); for (const f of onSettings) f(); };

/** The settings that belong to you and not to the computer, so an account carries them. Picture quality and volume stay behind. */
const YOURS = ["loadouts", "pick", "second", "tunes", "paints", "lessons", "ropes", "toured", "basics", "tool", "legs", "difficulty", "name", "sens", "scopeSens", "view", "keys", "toggleAds", "invertY", "markers", "dot", "shake", "speedFx", "speedMix"] as const;
export type Prefs = Pick<Settings, (typeof YOURS)[number]>;
export const prefsOf = (s: Settings): Prefs => structuredClone(Object.fromEntries(YOURS.map((k) => [k, s[k]]))) as Prefs;
export const stockPrefs = () => prefsOf(tidy({}));
/** A setup somebody's browser sent, keeping what is the right kind of thing. */
export function readPrefs(raw: unknown): Prefs {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>, kind = (v: unknown) => (Array.isArray(v) ? "array" : v === null ? "null" : typeof v);
  try { return prefsOf(tidy(Object.fromEntries(YOURS.filter((k) => kind(o[k]) === kind(DEFAULTS[k]) || (DEFAULTS[k] === null && kind(o[k]) === "object")).map((k) => [k, o[k]])))); } catch { return stockPrefs(); }
}
/** What sets two setups apart, in a player's words. Which guns were last out and how good the bots are don't count. */
export function apart(a: Prefs, b: Prefs): string[] {
  const parts: [string, (keyof Prefs)[]][] = [["loadouts", ["loadouts", "tunes", "paints"]], ["character", ["tool", "legs"]], ["keys", ["keys"]], ["sensitivity", ["sens", "scopeSens"]], ["name", ["name"]], ["other settings", ["view", "toggleAds", "invertY", "markers", "dot", "shake", "speedFx", "speedMix"]]];
  return parts.filter(([, ks]) => ks.some((k) => JSON.stringify(a[k]) !== JSON.stringify(b[k]))).map(([what]) => what);
}
export function tuned(r: Rifle, tune: Partial<Tune> = {}): Rifle {
  const t = { ...STOCK, ...tune };
  return { ...r, ...(r.auto?.pause ? { auto: { ...r.auto, pause: r.auto.pause / t.cycle } } : {}), cycle: r.cycle / t.cycle, ...(r.action === "single" ? { reload: r.reload / t.cycle } : {}), ...raise(r, 1 / t.ads), move: r.move * t.move, kick: r.kick * t.kick, drop: r.drop * t.drop, zoom: [r.zoom[0] * t.zoom, r.zoom[1] * t.zoom] };
}

/** Most guns are zeroed here: closer than this, just aim at them. */
export const ZERO = 25;
export type Flight = Pick<Rifle, "drop" | "velocity" | "zero">;
/** Angle the barrel is tilted up so the round crosses the crosshair where it's zeroed. */
export const zeroLift = (r: Flight) => (r.drop * (r.zero ?? ZERO)) / (2 * r.velocity ** 2);
/** Angle below the crosshair where the round lands at `d` metres. */
export const holdover = (r: Flight, d: number) => (r.drop * (d - (r.zero ?? ZERO))) / (2 * r.velocity ** 2);
