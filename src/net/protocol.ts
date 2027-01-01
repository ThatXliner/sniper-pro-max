import type { WorksNow } from "../game/works";
import type { WaveBar } from "../game/zombies";
import { KNIVES, LEVELS, NADES, PAINTS, RAMROD, RIFLES, SIDEARMS, fade, partsFor, weaponOf, type Difficulty, type Fitted, type Held, type NadeId, type Tool } from "../game/config";
import { CHARACTERS } from "../game/characters";
import { DEEDS, OWN, type Cue, type Deed, type Own } from "../game/manner";
import { PARTS, type Part } from "../game/actor";
import type { Zone } from "../game/rig";
import type { Totals } from "../game/totals";
import type { Standing } from "./glicko";
import type { Chip } from "../game/wall";
import type { Rules } from "./rules";
import { readRun, type Saved } from "../game/runs";
import type { DefenseEffect } from "../game/works";
import { isThumb, type Poll, type Thumb } from "./poll";

/** Seats on each side, the score that wins, and how many seconds there are to get it. Bots keep whatever people don't fill, except in a ranked match, which only has the two of you. */
export const RULES = { live: { seats: 8, goal: 50, limit: 300 }, ranked: { seats: 1, goal: 7, limit: 180 } }, SEATS = RULES.live.seats, GOAL = RULES.live.goal;
export type Kind = keyof typeof RULES;
/** Somebody got there, or time ran out with one side ahead. A tie at the end goes on until the next kill. */
export const settled = (r: { goal: number; limit: number }, a: number, b: number, clock: number) => (r.goal > 0 && Math.max(a, b) >= r.goal) || (r.limit > 0 && clock >= r.limit && a !== b);
/** In a ranked match, seconds without a shot before both of you see each other, and how long until it happens again. */
export const QUIET = 20, AGAIN = 10;
/** Steps the server takes each second, and how many of them go by between pictures sent out. */
export const TICKS = 40, EVERY = 2;
/** Seconds the score stays up before the next round, where the map stays the same. A public room votes on the next map instead, see `BETWEEN`. */
export const BREAK = 10;
/** Seconds off the field, paused or on the results screen, before a seat is given up. */
export const IDLE = 240;
/** Seconds somebody in a ranked match has to get back on the field, after a death or after dropping out, before it counts as a loss. */
export const GRACE = 20;
export type Team = 0 | 1;
export type V = [number, number, number];
/** One body in a picture of the match. */
export type Body = [id: number, life: number, alive: 0 | 1, hp: number, x: number, y: number, z: number, yaw: number, pitch: number, vx: number, vy: number, vz: number, crouch: number, aim: number, air: 0 | 1, target: number, prone: number, /** which kind of zombie, counted through `ZOMBIES` from 1. Nothing for anybody else */ kind?: number];
/** What a room says of one zombie, when there are hundreds. */
export interface Shamble { id: number; life: number; hp: number; kind: number; x: number; y: number; z: number; yaw: number; aim: number; crouch: number; air: 0 | 1 }
/** Bytes one takes, and steps to a metre. */
const EACH = 16, STEPS = 100;
/** A horde as text: the ones on their feet, sixteen bytes each. Whoever isn't in it is dead. */
export function herd(list: Iterable<Shamble>, most: number): string {
  const d = new DataView(new ArrayBuffer(most * EACH)); let at = 0, out = ""; const cm = (n: number) => Math.max(-32768, Math.min(32767, Math.round(n * STEPS))), share = (n: number) => Math.round(Math.max(0, Math.min(1, n)) * 255);
  for (const b of list) { d.setUint16(at, b.id); d.setUint16(at + 2, b.life); d.setUint16(at + 4, Math.max(0, Math.ceil(b.hp))); d.setInt16(at + 6, cm(b.x)); d.setInt16(at + 8, cm(b.y)); d.setInt16(at + 10, cm(b.z)); d.setUint8(at + 12, Math.round((b.yaw / (2 * Math.PI)) * 256) & 255); d.setUint8(at + 13, share(b.aim)); d.setUint8(at + 14, share(b.crouch)); d.setUint8(at + 15, b.kind | (b.air << 7)); at += EACH; }
  for (let i = 0; i < at; i++) out += String.fromCharCode(d.getUint8(i)); return btoa(out);
}
/** The bodies in one, each going as fast as it has since `was`, `gap` seconds before. */
export function unherd(text: string, was: ReadonlyMap<number, Body> | undefined, gap: number): Body[] {
  const raw = atob(text), d = new DataView(new ArrayBuffer(raw.length)), out: Body[] = []; for (let i = 0; i < raw.length; i++) d.setUint8(i, raw.charCodeAt(i));
  for (let at = 0; at + EACH <= raw.length; at += EACH) {
    const id = d.getUint16(at), life = d.getUint16(at + 2), x = d.getInt16(at + 6) / STEPS, y = d.getInt16(at + 8) / STEPS, z = d.getInt16(at + 10) / STEPS, last = was?.get(id), k = last && last[1] === life && gap > 0 ? 1 / gap : 0, by = d.getUint8(at + 15);
    out.push([id, life, 1, d.getUint16(at + 4), x, y, z, (d.getUint8(at + 12) / 256) * 2 * Math.PI, 0, last ? (x - last[4]) * k : 0, last ? (y - last[5]) * k : 0, last ? (z - last[6]) * k : 0, d.getUint8(at + 14) / 255, d.getUint8(at + 13) / 255, by >> 7 ? 1 : 0, 0, 0, by & 127]);
  }
  return out;
}
/** How a zombies run stands: the wave, seconds until the next one (0 while one is on), seconds survived, what each defence has left, and everybody on the floor with the share of their time left, the share of a hand up done and whose hand it is. */
export interface Run { wave: number; cleared: number; rest: number; clock: number; /** how each wave that's on is going, oldest first */ bars: WaveBar[]; wards: number[]; down: [id: number, left: number, lift: number, by: number][]; /** bled out, and out of the run */ gone: number[]; /** every giant there is: whose body, what its knees and wrists have left, and what its arms are doing, 0 for nothing, how far into it, with which hand, to whom and where */ big: Big[]; /** what's been built and what there is to spend */ works: WorksNow }
export type Big = [id: number, kneeL: number, kneeR: number, wristL: number, wristR: number, act: number, t: number, side: number, who: number, x: number, y: number, z: number];
export interface Seat { id: number; name: string; team: Team; real: boolean; kills: number; assists: number; deaths: number; /** what's in their hands */ held: Held; /** how much they've played, as they say. Missing for bots and for browsers that don't send it */ level?: number; /** whose clothes they have on. A bot has nobody's */ tool?: Tool }

export type Down =
  | { t: "welcome"; id: number; /** how you were when you left this zombies run, if you did: out of it, or on your feet with this much health */ as?: { out: boolean; hp: number }; team: Team; seats: Seat[]; smoke: [...V, number][]; /** walls standing: what each is called, where, which way it faces, how old it is and a bit for each part that's gone */ walls: [key: string, ...V, yaw: number, age: number, gone: number][]; /** panes that have gone, where each was hit and which way */ panes: [i: number, ...V, ...V][]; /** seconds until the next round, 0 while one is on */ rest: number; /** the map the room is on */ map: string; /** a public room's number, which a friend can join by */ room?: string; /** how the vote stands, in a public room's break between matches */ poll?: Poll; /** a private room's rules, and who owns it (its owner id), whether everyone is in the lobby and not a match, and whether the map it asks for is built */ priv?: { rules: Rules; owner: number; lobby: boolean; ready: boolean; keeps: Keeping | null } }
  | { t: "full" }
  /** a private room's rules changed, or it has a new owner, or the map it asks for is built now */
  | { t: "rules"; rules: Rules; owner: number; ready: boolean; keeps: Keeping | null }
  | /** for the one whose save this run goes in: how it stands now, or that it's over */ { t: "kept"; run: Saved | null }
  /** the match is over for good and everyone is back in the lobby */
  | { t: "lobby" }
  | { t: "seats"; seats: Seat[] }
  | { t: "snap"; at: number; clock: number; score: [number, number]; b: Body[]; /** and the zombies, as `herd` writes them */ h?: string; /** a zombies run, when that's what the room is playing */ z?: Run }
  /** what a zombie carried went off there, or is about to */
  | { t: "breached"; p: V } | { t: "boom"; id: number; p: V } | { t: "armed"; id: number }
  /** a wave of zombies is on its way, or the last of one is dealt with and the next is `rest` seconds off */
  | { t: "wave"; n: number } | { t: "lull"; rest: number } | { t: "heap"; w: number; p: V }
  /** something was built, mended or used at plot `i`, or a strike was called on `p`, or one shell of it has landed there */
  | /** a run is about to go to this map, so have it ready */ { t: "grow"; map: string } | /** it's there now */ { t: "site"; map: string }
  | { t: "work"; e: "built" | "upgraded" | "repaired" | "bench" | "horn"; i: number; by: number } | { t: "strike"; p: V; by: number } | { t: "shell"; p: V; by: number }
  | { t: "defense"; kind: DefenseEffect; i: number; p: V; by: number }
  /** somebody went down, was helped up, or bled out */
  | { t: "down"; id: number; by: number; gun: string } | { t: "up"; id: number } | { t: "bled"; id: number }
  /** `w` is the gun's id */
  | { t: "shot"; id: number; o: V; d: V; speed: number; w: string; /** rounds it has left */ left: number; drop?: number; quiet?: boolean }
  /** someone switched to something else */
  | { t: "hold"; id: number; held: Held }
  /** somebody's hands started on something */
  | { t: "act"; id: number; a: Deed; /** rounds still in the gun, and the share of a reload it picks up from */ had: number; from: number }
  /** somebody's level changed */
  | { t: "level"; id: number; n: number }
  /** someone came back as somebody else */
  | { t: "wear"; id: number; tool: Tool }
  /** somebody is on their way through the dark. Where to is theirs to know until they're there */
  | { t: "fade"; id: number }
  /** somebody's hook bit something, there, and their rope runs to it until they let go. Hooking again somewhere else is another of these */
  | { t: "hook"; id: number; p: V; /** who it bit, or 0 */ on: number }
  /** somebody let go of the rope, with `k` of a full throw left in it: the harness vents that much gas */
  | { t: "unhook"; id: number; k: number }
  | { t: "hurt"; from: number; hp: number; damage: number; gun: string; head: boolean }
  /** somebody took a hit that didn't kill them, there, going that way. Whoever dealt it and whoever took it already know */
  | { t: "struck"; v: number; p: V; n: V; head: boolean }
  | { t: "kill"; k: number; v: number; life: number; gun: string; head: boolean; p: V; n: V; kills: number; deaths: number; /** who else was paid for it: a kill if they did most of the damage, else an assist, with their count of that */ help: { id: number; kill: boolean; n: number; /** what they took off */ damage: number }[] }
  | { t: "nade"; id: number; n: number; kind: NadeId; p: V; v: V }
  /** `damage` is what a bot's does in the middle; people work out their own */
  | { t: "burst"; id: number; n: number; kind: NadeId; p: V; cooked: number; damage?: number }
  /** somebody raised a wall, and somebody took a piece out of one */
  | { t: "wall"; id: number; n: number; p: V; yaw: number }
  | ({ t: "chip" } & Chip)
  /** a pane of glass went, hit there with that push */
  | { t: "pane"; i: number; p: V; d: V }
  /** somebody is up to something you should see or hear coming, there */
  | { t: "cue"; id: number; kind: Cue; p: V }
  /** what somebody threw has landed. `on` is who it landed on, 0 for a wall, and `lit` is who sparkles now */
  | { t: "splat"; id: number; w: string; p: V; n: V; on: number; lit: number[] }
  /** the server gave up waiting for you and took you off the field */
  | { t: "away" }
  /** you were gone so long that your seat went to a bot */
  | { t: "idle" }
  /** `rest` is seconds until the next match */
  | { t: "over"; score: [number, number]; rest: number; /** how a zombies run ended */ run?: Ended }
  /** how a public room's vote stands now, and seconds until the next match */
  | { t: "poll"; poll: Poll; rest: number }
  /** a ranked match is settled: whether you won, what it did to your rating and your record now. `why` is "forfeit" when somebody left */
  | { t: "rated"; won: boolean; change: number; r: number; rd: number; wins: number; losses: number; why: "score" | "forfeit" }
  | { t: "round" }
  /** nobody has fired in a while, so everyone gets a look at everyone */
  | { t: "ping" };

export type Up =
  /** the owner changes the rules, or moves somebody to the other team, or starts the match */
  | { t: "rules"; p: unknown }
  | { t: "move"; id: number; team: number }
  | { t: "start" }
  /** the owner says whether the next run of zombies is saved, and the one it goes on from */
  | { t: "keep"; on: boolean; run: Saved | null }
  /** in a public room's break: what you thought of the map just played, and of each map on offer for the next. 0 takes it back */
  | { t: "rate"; v: Thumb }
  | { t: "pick"; map: string; v: Thumb }
  | { t: "me"; p: V; v: V; yaw: number; pitch: number; tall: number; aim: number; air: boolean; notice: number }
  | { t: "spawn"; p: V }
  | { t: "away" }
  /** you gave up the life you paused in the middle of, which counts as a death */ | { t: "respawn" }
  /** still at the keyboard, though not on the field */
  | { t: "here" }
  | { t: "shot"; o: V; d: V; speed: number; w: string; left: number; drop: number; quiet: boolean }
  | { t: "hit"; v: number; life: number; zone: Zone; damage: number; gun: string; p: V; n: V; /** where on a giant */ part?: Part }
  /** something this player's own screen says hit them: a bot's round, or their own grenade */
  | { t: "ouch"; from: number; damage: number; gun: string; head: boolean; dead: boolean }
  | { t: "nade"; n: number; kind: NadeId; p: V; v: V }
  | { t: "land"; p: V }
  | { t: "burst"; n: number; kind: NadeId; p: V; cooked: number }
  | { t: "wall"; n: number; p: V; yaw: number }
  /** what this player's own rounds and grenades did to a wall */
  | ({ t: "chip" } & Chip)
  /** a pane this player's own round, blade or grenade was the first to go through */
  | { t: "pane"; i: number; p: V; d: V }
  | { t: "decoy"; p: V }
  /** your hands started on something */
  | { t: "act"; a: Deed; had: number; from: number }
  /** where something this player threw has landed */
  | { t: "splat"; w: string; p: V; n: V; on: number }
  | { t: "hold"; held: Held }
  /** your level, which is yours to say and nobody's to rely on */
  | { t: "lv"; n: number }
  | { t: "wear"; tool: Tool }
  | { t: "fade" }
  /** your hook bit something there, or you let go with `k` of a full throw in it */
  | { t: "hook"; p: V; /** the body it bit, or 0 */ on: number }
  | { t: "unhook"; k: number }
  /** your legs or your power just did something everybody should see or hear. The server says where */
  | { t: "cue"; kind: Own }
  /** you put a hand on somebody who is down to help them up, or took it off */
  | { t: "lift"; on: boolean }
  /** spend on a plot, which stood at `level` when you asked */
  | { t: "build"; i: number; level: number; what: string }
  /** climb onto a mounted gun, or off the one you're on */
  | { t: "sit"; i: number; on: boolean }
  /** use a bench, or call a strike down on a place */
  | /** the map a run is about to go to can be shown here */ { t: "raised"; map: string } | { t: "bench"; i: number } | { t: "call"; p: V } | /** pay for something at the armory */ { t: "buy"; i: number; item: string };

/** The most one hit from each weapon can take, by the name it goes by in the feed. */
export const MOST: Record<string, number> = Object.fromEntries([...[...RIFLES, ...SIDEARMS].map((r) => [r.name, r.bead?.eye ?? r.damage.head * (r.pellets?.count ?? 1) * (r.both ? r.mag : 1)]), ...[...KNIVES, ...RIFLES.flatMap((r) => r.flint?.bayonet ?? [])].map((k) => [k.name, k.back]), [RAMROD.name, RAMROD.damage.head], ...Object.values(NADES).map((n) => [n.name, n.damage])]);
/** Metres two people can be nearer or farther than the server thinks, by the time it hears about a hit. */
const DRIFT = 20;
/** The most one hit there can take from somebody about that far away. */
export function most(gun: string, zone: Zone, metres: number): number {
  const top = Object.hasOwn(MOST, gun) ? MOST[gun]! : 0, r = [...RIFLES, ...SIDEARMS].find((q) => q.name === gun); if (!r) return top;
  const near = Math.max(0, metres - DRIFT), far = metres + DRIFT, share = Math.max(...[near, far, ...(r.falloff ?? []).map(([m]) => m).filter((m) => m > near && m < far)].map((m) => fade(r, m)));
  return (zone === "head" ? top : r.damage[zone] * (r.pellets?.count ?? 1) * (r.both ? r.mag : 1)) * share;
}

export const cleanName = (s: unknown) => (typeof s === "string" ? s : "").replace(/[^\p{L}\p{N} _.\-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 16);
/** An account's name, or null if it won't do. Two that differ only in capitals are the same. */
export const cleanUser = (s: unknown) => (typeof s === "string" && /^[A-Za-z0-9_-]{3,16}$/.test(s) ? s : null);
/** What an account holds. `prefs` is as some browser sent it, so read it with `readPrefs`. */
/** How a zombies run ended: `left` is whose run it was, when it stopped because they went. */
export interface Ended { wave: number; clock: number; left?: string }
/** What a lobby knows of the save its next run uses: whether it's saved at all, and with a run to go on from, where that stands. `wave` is 0 for a new one. */
export interface Keeping { on: boolean; site: string; wave: number; money: number; /** how far up the flag is */ raised: number }
export interface Mine { /** your runs of zombies, place by place */ runs: unknown; user: { name: string; passkeys: number }; totals: Totals; prefs: unknown; /** how you stand on the ranked ladder, or null for somebody who has never played it */ rating: Standing | null }
export const cleanCode = (s: unknown) => (typeof s === "string" ? s : "").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12);
export const isKind = (s: unknown): s is Kind => typeof s === "string" && Object.hasOwn(RULES, s);
export const isDifficulty = (s: unknown): s is Difficulty => LEVELS.includes(s as Difficulty);
/** Two decimals is a centimetre, which is plenty. */
export const r2 = (n: number) => Math.round(n * 100) / 100;
export const r3 = (n: number) => Math.round(n * 1000) / 1000;

type Shape = Record<string, "num" | "vec" | "str" | "bool" | "held" | "tool" | "deed" | "cue" | "thumb" | "part" | "any" | "run">;
const UP: Record<Up["t"], Shape> = {
  raised: { map: "str" }, rules: { p: "any" }, move: { id: "num", team: "num" }, start: {}, keep: { on: "bool", run: "run" }, rate: { v: "thumb" }, pick: { map: "str", v: "thumb" },
  me: { p: "vec", v: "vec", yaw: "num", pitch: "num", tall: "num", aim: "num", air: "bool", notice: "num" }, spawn: { p: "vec" }, away: {}, respawn: {}, here: {},
  shot: { o: "vec", d: "vec", speed: "num", w: "str", left: "num", drop: "num", quiet: "bool" }, hit: { v: "num", life: "num", zone: "str", damage: "num", gun: "str", p: "vec", n: "vec", part: "part" }, ouch: { from: "num", damage: "num", gun: "str", head: "bool", dead: "bool" },
  nade: { n: "num", kind: "str", p: "vec", v: "vec" }, land: { p: "vec" }, burst: { n: "num", kind: "str", p: "vec", cooked: "num" }, wall: { n: "num", p: "vec", yaw: "num" }, chip: { key: "str", i: "num", damage: "num" }, pane: { i: "num", p: "vec", d: "vec" }, decoy: { p: "vec" }, act: { a: "deed", had: "num", from: "num" }, splat: { w: "str", p: "vec", n: "vec", on: "num" }, hold: { held: "held" }, lv: { n: "num" }, wear: { tool: "tool" }, fade: {}, hook: { p: "vec", on: "num" }, unhook: { k: "num" }, cue: { kind: "cue" }, lift: { on: "bool" }, build: { i: "num", level: "num", what: "str" }, sit: { i: "num", on: "bool" }, bench: { i: "num" }, call: { p: "vec" }, buy: { i: "num", item: "str" },
};
const num = (x: unknown) => typeof x === "number" && Number.isFinite(x) && Math.abs(x) < 1e5;
const fits = { run: (x: unknown) => x === null || !!readRun(x), part: (x: unknown) => x === undefined || PARTS.includes(x as Part), any: (x: unknown) => !!x && typeof x === "object", num, vec: (x: unknown) => Array.isArray(x) && x.length === 3 && x.every(num), str: (x: unknown) => typeof x === "string" && x.length < 32, bool: (x: unknown) => typeof x === "boolean", held: (x: unknown) => !!x && typeof x === "object" && typeof (x as Held).id === "string" && !!weaponOf((x as Held).id), tool: (x: unknown) => CHARACTERS.some((c) => c.tool === x), deed: (x: unknown) => DEEDS.includes(x as Deed), thumb: isThumb, cue: (x: unknown) => OWN.includes(x as Own) };
/** Keeps the parts that exist and go where they say, and a paint the game has, so nobody can make others load something odd. */
export function cleanHeld(h: Held): Held {
  const gun = RIFLES.find((r) => r.id === h.id), parts: Fitted = {}; if (!gun) return { id: h.id, parts, paint: SIDEARMS.find((r) => r.id === h.id)?.paint ?? 0 };
  for (const p of partsFor(gun, { ...h.parts })) parts[p.alt ? "side" : p.slot] = p.id;
  return { id: h.id, parts, paint: PAINTS.includes(h.paint) ? h.paint : gun.paint };
}
/** Reads what a browser sent, keeping only messages of a known shape. */
export function readUp(raw: string): Up | null {
  let m: Record<string, unknown>; try { m = JSON.parse(raw); } catch { return null; }
  if (!m || typeof m !== "object" || typeof m.t !== "string" || !Object.hasOwn(UP, m.t)) return null;
  for (const [k, kind] of Object.entries(UP[m.t as Up["t"]])) if (!fits[kind](m[k])) return null;
  if ("kind" in m && m.t !== "cue" && !Object.hasOwn(NADES, m.kind as string)) return null; if ("zone" in m && !["head", "torso", "limb"].includes(m.zone as string)) return null;
  if (m.t === "keep") m.run = readRun(m.run);
  if ("held" in m) m.held = cleanHeld(m.held as Held);
  return m as unknown as Up;
}
