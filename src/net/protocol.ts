import { KNIVES, NADES, PISTOL, RIFLES, type Difficulty, type NadeId } from "../game/config";
import type { Zone } from "../game/rig";

/** Seats on each side. Bots keep whatever people don't fill. */
export const SEATS = 8, GOAL = 75;
/** Steps the server takes each second, and how many of them go by between pictures sent out. */
export const TICKS = 40, EVERY = 2;
/** Seconds the score stays up before the next round. */
export const BREAK = 10;
/** Seconds off the field, paused or on the results screen, before a seat is given up. */
export const IDLE = 240;
export type Team = 0 | 1;
export type V = [number, number, number];
/** One body in a picture of the match. */
export type Body = [id: number, life: number, alive: 0 | 1, hp: number, x: number, y: number, z: number, yaw: number, pitch: number, vx: number, vy: number, vz: number, crouch: number, aim: number, air: 0 | 1, charge: number, target: number];
export interface Seat { id: number; name: string; team: Team; real: boolean; kills: number; deaths: number }

export type Down =
  | { t: "welcome"; id: number; team: Team; seats: Seat[]; smoke: [...V, number][]; /** seconds until the next round, 0 while one is on */ rest: number }
  | { t: "full" }
  | { t: "seats"; seats: Seat[] }
  | { t: "snap"; at: number; clock: number; score: [number, number]; b: Body[] }
  /** a bot's round has `mult`, a person's has the weapon it came from */
  | { t: "shot"; id: number; o: V; d: V; speed: number; mult?: number; marks?: boolean; w?: string; drop?: number; quiet?: boolean }
  | { t: "hurt"; from: number; hp: number; damage: number; gun: string; head: boolean }
  | { t: "kill"; k: number; v: number; life: number; gun: string; head: boolean; p: V; n: V; kills: number; deaths: number }
  | { t: "nade"; id: number; n: number; kind: NadeId; p: V; v: V }
  | { t: "burst"; id: number; n: number; kind: NadeId; p: V; cooked: number }
  /** the server gave up waiting for you and took you off the field */
  | { t: "away" }
  /** you were gone so long that your seat went to a bot */
  | { t: "idle" }
  | { t: "over"; score: [number, number] }
  | { t: "round" };

export type Up =
  | { t: "me"; p: V; v: V; yaw: number; pitch: number; tall: number; aim: number; air: boolean; notice: number }
  | { t: "spawn"; p: V }
  | { t: "away" }
  | { t: "shot"; o: V; d: V; speed: number; w: string; drop: number; quiet: boolean }
  | { t: "hit"; v: number; life: number; zone: Zone; damage: number; gun: string; p: V; n: V }
  /** something this player's own screen says hit them: a bot's round, or their own grenade */
  | { t: "ouch"; from: number; damage: number; gun: string; head: boolean; dead: boolean }
  | { t: "nade"; n: number; kind: NadeId; p: V; v: V }
  | { t: "land"; p: V }
  | { t: "burst"; n: number; kind: NadeId; p: V; cooked: number }
  | { t: "decoy"; p: V };

/** The most one hit from each weapon can take, by the name it goes by in the feed. */
export const MOST: Record<string, number> = Object.fromEntries([...[...RIFLES, PISTOL].map((r) => [r.name, r.damage.head]), ...KNIVES.map((k) => [k.name, k.back]), ...Object.values(NADES).map((n) => [n.name, n.damage])]);

export const cleanName = (s: unknown) => (typeof s === "string" ? s : "").replace(/[^\p{L}\p{N} _.\-]/gu, "").replace(/\s+/g, " ").trim().slice(0, 16);
export const cleanCode = (s: unknown) => (typeof s === "string" ? s : "").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12);
export const isDifficulty = (s: unknown): s is Difficulty => s === "chill" || s === "normal" || s === "sharp";
/** Two decimals is a centimetre, which is plenty. */
export const r2 = (n: number) => Math.round(n * 100) / 100;
export const r3 = (n: number) => Math.round(n * 1000) / 1000;

type Shape = Record<string, "num" | "vec" | "str" | "bool">;
const UP: Record<Up["t"], Shape> = {
  me: { p: "vec", v: "vec", yaw: "num", pitch: "num", tall: "num", aim: "num", air: "bool", notice: "num" }, spawn: { p: "vec" }, away: {},
  shot: { o: "vec", d: "vec", speed: "num", w: "str", drop: "num", quiet: "bool" }, hit: { v: "num", life: "num", zone: "str", damage: "num", gun: "str", p: "vec", n: "vec" }, ouch: { from: "num", damage: "num", gun: "str", head: "bool", dead: "bool" },
  nade: { n: "num", kind: "str", p: "vec", v: "vec" }, land: { p: "vec" }, burst: { n: "num", kind: "str", p: "vec", cooked: "num" }, decoy: { p: "vec" },
};
const num = (x: unknown) => typeof x === "number" && Number.isFinite(x) && Math.abs(x) < 1e5;
const fits = { num, vec: (x: unknown) => Array.isArray(x) && x.length === 3 && x.every(num), str: (x: unknown) => typeof x === "string" && x.length < 32, bool: (x: unknown) => typeof x === "boolean" };
/** Reads what a browser sent, keeping only messages of a known shape. */
export function readUp(raw: string): Up | null {
  let m: Record<string, unknown>; try { m = JSON.parse(raw); } catch { return null; }
  if (!m || typeof m !== "object" || typeof m.t !== "string" || !Object.hasOwn(UP, m.t)) return null;
  for (const [k, kind] of Object.entries(UP[m.t as Up["t"]])) if (!fits[kind](m[k])) return null;
  if ("kind" in m && !Object.hasOwn(NADES, m.kind as string)) return null; if ("zone" in m && !["head", "torso", "limb"].includes(m.zone as string)) return null;
  return m as unknown as Up;
}
