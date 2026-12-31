import { KNIVES, LEVELS, NADES, PARTS, RIFLES, SIDEARMS, STOCK, TUNE_RANGE, tuned, type Difficulty, type Rifle, type Tune } from "../game/config";
import { CHARACTERS } from "../game/characters";
import { WAIT } from "../game/respawn";
import { HOME, baseOf, openingOf } from "../game/bases";

/** Seats on one team, and whether bots fill the ones people don't. */
export interface Side { seats: number; bots: boolean }
/** Whose guns handle how: stock, each player's sandbox tuning, or the room's. */
export type Tuning = "off" | "own" | "room";
/** Whose legs everybody has. */
export type Feet = "own" | "classic" | "flow";
/** What the owner of a private room sets, and the server keeps. Zero in `goal` or `limit` is no limit. */
export interface Rules {
  /** what's played: the two sides against each other, or everybody against waves of zombies */ game: Game;
  map: string; sides: [Side, Side]; goal: number; /** seconds */ limit: number; skill: Difficulty; /** seconds dead before you may come back */ respawn: number; /** whether the dead may fly about and watch */ freecam: boolean;
  tuning: Tuning; tunes: Record<string, Partial<Tune>>; /** ids of every item nobody may carry */ banned: string[];
  /** percent of normal, for people, bots and bullets alike */ gravity: number; /** percent of each gun's own bullet speed */ speed: number; /** what it takes to put somebody down, as a number a hit of 100 is measured against */ health: number; headshots: boolean; feet: Feet;
}
export const GAMES = ["match", "zombies"] as const;
export type Game = (typeof GAMES)[number];
/** A bullet speed so high nothing has time to fall. */
export const HITSCAN = 100_000;
const LIMITS = { seats: [1, 8], goal: [1, 999], limit: [30, 7200], respawn: [0, 60], gravity: [5, 400], speed: [10, 1000], health: [1, 1000] } as const;
export const LIVE: Rules = { game: "match", map: "souk", sides: [{ seats: 8, bots: true }, { seats: 8, bots: true }], goal: 50, limit: 300, skill: "normal", respawn: WAIT, freecam: true, tuning: "off", tunes: {}, banned: [], gravity: 100, speed: 100, health: 100, headshots: false, feet: "own" };
/** What a fresh private room starts as. */
export const fresh = (map: string, skill: Difficulty = "normal"): Rules => ({ ...structuredClone(LIVE), map, skill });

/** Every item a room can ban, grouped the way the lobby lists them. */
export interface Group { id: string; name: string; items: { id: string; name: string }[] }
const named = (xs: { id: string; name: string }[], ids?: string[]) => xs.filter((x) => !ids || ids.includes(x.id)).map(({ id, name }) => ({ id, name }));
export const ARMORY: Group[] = [
  { id: "snipers", name: "Snipers", items: named(RIFLES, ["intervention", "awp", "barrett", "scout", "dragunov", "bfg50"]) },
  { id: "old", name: "Old guns", items: named(RIFLES, ["mosin", "sharps", "musket"]) },
  { id: "auto", name: "Automatics", items: named(RIFLES, ["ak47", "m16", "ppsh"]) },
  { id: "odd", name: "Odd ones", items: named(RIFLES, ["potato"]) },
  { id: "second", name: "Second guns", items: named(SIDEARMS) },
  { id: "knives", name: "Knives", items: named(KNIVES) },
  { id: "throwables", name: "Throwables", items: [...Object.values(NADES).map(({ id, name }) => ({ id, name })), { id: "drink", name: "Energy drink" }] },
  { id: "parts", name: "Attachments", items: named(PARTS) },
  { id: "tools", name: "Character tools", items: CHARACTERS.filter((c) => c.tool !== "none").map((c) => ({ id: c.tool, name: c.power })) },
];
const GUN_GROUPS = ["snipers", "old", "auto", "odd", "second"];
/** The ids in these groups. */
export const idsOf = (...groups: string[]) => ARMORY.filter((g) => groups.includes(g.id)).flatMap((g) => g.items.map((i) => i.id));
const ITEMS = new Set(idsOf(...ARMORY.map((g) => g.id)));
/** The guns that are a joke: anything that throws or fires something silly. */
const JOKES = [...RIFLES, ...SIDEARMS].filter((r) => r.throws || r.bead).map((r) => r.id);
export const PRESETS: { id: string; name: string; bans: string[] }[] = [
  { id: "all", name: "Everything", bans: [] }, { id: "serious", name: "No joke guns", bans: JOKES },
  { id: "snipers", name: "Snipers only", bans: idsOf("old", "auto", "odd", "second") }, { id: "old", name: "Old guns only", bans: idsOf("snipers", "auto", "odd", "second") }, { id: "knives", name: "Knives only", bans: idsOf(...GUN_GROUPS) },
];
/** Applies a preset to the guns and leaves the rest of the bans alone. */
export const preset = (r: Rules, id: string): string[] => { const p = PRESETS.find((q) => q.id === id), guns = idsOf(...GUN_GROUPS); return p ? [...r.banned.filter((b) => !guns.includes(b)), ...p.bans] : r.banned; };

const flag = (r: Rules, id: string) => !r.banned.includes(id);
/** Whether this one may be carried here. */
export const allows = flag;
/** The first of these this room allows. */
export const firstOf = (r: Rules, ids: string[]) => ids.find((i) => flag(r, i));
/** Every main gun that's allowed, in the game's order. */
export const mains = (r: Rules) => RIFLES.filter((g) => flag(r, g.id));
/** Whether anybody would have something to fight with: a match can't start without it. */
export const playable = (r: Rules) => [...RIFLES, ...SIDEARMS, ...KNIVES].some((w) => flag(r, w.id));
/** Whether there is any gun at all a bot could carry. */
export const armed = (r: Rules) => mains(r).length > 0;

const num = (x: unknown): x is number => typeof x === "number" && Number.isFinite(x);
const clamp = (x: unknown, [lo, hi]: readonly [number, number], or: number) => (num(x) ? Math.min(hi, Math.max(lo, Math.round(x))) : or);
const obj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
/** What the server knows that a change has to fit: which maps there are, and how many people sit on each team. */
export interface Fit { known: (map: string) => boolean; held: [number, number] }
/** The rules with whatever sensible parts of `patch` laid over them. Everything is clamped, and nothing that isn't understood gets in. */
export function mend(r: Rules, patch: unknown, fit: Fit): Rules {
  if (!obj(patch)) return r;
  const p = patch, out: Rules = { ...r, sides: [{ ...r.sides[0] }, { ...r.sides[1] }], tunes: { ...r.tunes } };
  if (GAMES.includes(p.game as Game)) out.game = p.game as Game;
  if (typeof p.map === "string" && fit.known(p.map)) out.map = p.map;
  // zombies want a base to come at, and only some maps have one
  if (out.game === "zombies" && !baseOf(out.map)) out.map = HOME;
  if (Array.isArray(p.sides)) for (const t of [0, 1] as const) { const s = p.sides[t]; if (!obj(s)) continue; if (num(s.seats)) out.sides[t].seats = Math.max(fit.held[t], clamp(s.seats, LIMITS.seats, r.sides[t].seats)); if (typeof s.bots === "boolean") out.sides[t].bots = s.bots; }
  if (num(p.goal)) out.goal = p.goal <= 0 ? 0 : clamp(p.goal, LIMITS.goal, r.goal);
  if (num(p.limit)) out.limit = p.limit <= 0 ? 0 : clamp(p.limit, LIMITS.limit, r.limit);
  if (LEVELS.includes(p.skill as Difficulty)) out.skill = p.skill as Difficulty;
  if (num(p.respawn)) out.respawn = Math.round(Math.min(60, Math.max(0, p.respawn)) * 10) / 10;
  if (typeof p.freecam === "boolean") out.freecam = p.freecam;
  if (p.tuning === "off" || p.tuning === "own" || p.tuning === "room") out.tuning = p.tuning;
  if (obj(p.tunes)) for (const [id, t] of Object.entries(p.tunes)) { if (![...RIFLES, ...SIDEARMS].some((g) => g.id === id)) continue; if (t === null) { delete out.tunes[id]; continue; } if (!obj(t)) continue; const k: Partial<Tune> = {}; for (const { key, min, max } of TUNE_RANGE) if (num(t[key])) k[key] = Math.min(max, Math.max(min, Math.round(t[key] * 100) / 100)); if (JSON.stringify({ ...STOCK, ...k }) === JSON.stringify(STOCK)) delete out.tunes[id]; else out.tunes[id] = { ...out.tunes[id], ...k }; }
  if (Array.isArray(p.banned)) out.banned = [...new Set(p.banned.filter((b): b is string => typeof b === "string" && ITEMS.has(b)))];
  if (num(p.gravity)) out.gravity = clamp(p.gravity, LIMITS.gravity, r.gravity);
  if (num(p.speed)) out.speed = p.speed >= HITSCAN ? HITSCAN : clamp(p.speed, LIMITS.speed, r.speed);
  if (num(p.health)) out.health = clamp(p.health, LIMITS.health, r.health);
  if (typeof p.headshots === "boolean") out.headshots = p.headshots;
  if (p.feet === "own" || p.feet === "classic" || p.feet === "flow") out.feet = p.feet;
  return out;
}
/** Seats a team's bots hold when `people` sit on it: all the empty ones, if bots are on and anything can be shot. */
export const botsFor = (r: Rules, team: 0 | 1, people: number) => (r.game === "match" && r.sides[team].bots && armed(r) ? Math.max(0, r.sides[team].seats - people) : 0);

/** What a gun does in this room: tuned the way the room says (`own` is the holder's sandbox tuning), then with its bullet speed and the pull on it set. */
export function ruled(g: Rifle, r: Rules, own?: Partial<Tune>): Rifle {
  const tune = r.tuning === "room" ? r.tunes[g.id] : r.tuning === "own" ? own : undefined, t = tune ? tuned(g, tune) : g;
  return r.speed === 100 && r.gravity === 100 ? t : { ...t, velocity: t.velocity * (r.speed / 100), drop: r.speed >= HITSCAN ? 0 : t.drop * (r.gravity / 100) };
}
const GUNS = new Set([...RIFLES, ...SIDEARMS].map((g) => g.name));
/** How much of a hit lands: a headshot-only room ignores a gun's hit anywhere else, and the more health a body has the less any hit is of it. Blasts and blades are no shots. */
export const strike = (r: Pick<Rules, "headshots" | "health">, zone: string, weapon: string, damage: number) => (r.headshots && zone !== "head" && GUNS.has(weapon) ? 0 : (damage * 100) / r.health);
/** The legs everybody has, or undefined when each has their own. */
export const legsOf = (r: Rules) => (r.feet === "own" ? undefined : r.feet);
/** The map these rules start on. A run of zombies begins on what stood there first. */
export const startsOn = ({ game, map }: Pick<Rules, "game" | "map">) => (game === "zombies" ? openingOf(map) : map);
