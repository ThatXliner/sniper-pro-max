/** How well bots pull off each trick they know: `bun tools/tricks.ts [current|core, core] [seconds, 90] [map,map]`. Tries every way round each map that can't be walked with the keys a bot presses, then plays matches and follows every trick from start to end: whether it got where it was going, whether it stalled, how fast it went and how long it lay flat. EVERY=n tries only every nth way round. */
import * as THREE from "three";
import { Collision } from "../src/engine/world";
import type { Bot, Squad } from "../src/game/bots";
import { DIFFICULTY, type Difficulty, type Legs, type Physics, type Trick } from "../src/game/config";
import { KINDS, TRIALS, attempt, linksOf, type LinkKind } from "../src/game/links";
import { Nav } from "../src/game/nav";
import { buildKit } from "../src/world/build";
import type { MapDef } from "../src/world/kit";
import { play } from "./bots";
import { pick } from "./pick";

const STEP = 1 / 60;
/** Seconds after a trick ends that still count against it, since a body can land flat after the trick that threw it is over. */
const AFTER = 1.5;
/** Radians a jump has to turn through to count as carving. */
const CARVE = 0.5;
/** Tricks that are meant to cover ground, as against a hop or a pop out of cover. */
const GOES: readonly Trick[] = ["link", "chain", "slide", "round", "across"];
const seeded = (a: number) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const turned = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Every `every`th link on these maps, from each of the starts a bot might come at it with. Made and tried, by kind. */
export function links(maps: readonly MapDef[], physics: Physics, every = 1) {
  const by = Object.fromEntries(KINDS.map((k) => [k, { made: 0, tried: 0 }])) as Record<LinkKind, { made: number; tried: number }>;
  for (const def of maps) {
    const world = new Collision(buildKit(def).soup), nav = new Nav(world, def);
    linksOf(def, nav).forEach((l, n) => { if (n % every) return; for (const t of TRIALS) { const r = attempt(world, l, { ...t, flow: l.kind === "double" || t.flow, physics }); by[l.kind].tried++; if (r.ok) by[l.kind].made++; } });
  }
  return by;
}

/** One trick, start to end. Speeds are what they'd be bare-handed. */
export interface Done {
  trick: Trick; secs: number; /** flat metres from start to end */ gone: number; /** mean and top speed, m/s */ mean: number; top: number;
  /** mean speed in the air after the first landing, which for a chain is the pace it keeps up once it gets going */ carried: number;
  /** seconds lying flat, during and just after */ prone: number; /** seconds hardly moving, for a trick that's meant to go somewhere */ stalled: number; /** a link that didn't get there */ missed: boolean;
}
/** Somebody partway through a trick, or just past the end of one. */
interface Open extends Done { b: Bot; life: number; from: THREE.Vector3; ended: number; landed: number; flew: boolean; down: boolean; sum: number }
/** One jump that turned: speed gained from take-off to landing, and how far it turned. */
export interface Carve { gain: number; turn: number; trick: Trick | null }

/** A match on `map` at `level`, and every trick anybody did in it. */
export function match(map: MapDef, world: Collision, nav: Nav, physics: Physics, legs: Legs, secs: number, level: Difficulty = "promax", seed = 1) {
  const rand = Math.random, done: Done[] = [], carves: Carve[] = [], open = new Map<Bot, Open>(), closing: Open[] = [], air = new Map<Bot, { v: number; yaw: number; turn: number; trick: Trick | null }>(), flat: Record<string, number> = {};
  const runs = new Map<object, { flat: boolean }>(); let squad!: Squad, cost = 0, frames = 0, prone = 0, flee = 0, fleeProne = 0, travel = 0, far = 0, now = 0, missed = 0;
  Math.random = seeded(seed);
  try {
    play(map, world, nav, level, secs, (s) => {
      if (!squad) { squad = s; s.physics = physics; s.legs = legs; const update = s.update.bind(s); s.update = (d: number) => { const t = performance.now(); update(d); cost += performance.now() - t; frames++; }; }
      now += STEP; const n = KINDS.reduce((a, k) => a + (s.tally[`missed ${k}`] ?? 0), 0), miss = n > missed; missed = n;
      for (const b of s.bots) {
        const f = b.feet; if (!f) continue; let o = open.get(b);
        if (o && (o.life !== b.life || !b.alive || f.trick !== o.trick)) { o.ended = 0; closing.push(o); open.delete(b); o = undefined; }
        if (!b.alive) { air.delete(b); continue; }
        // as fast as it would be bare-handed, since a heavy gun slows everything in step
        const { body } = f, speed = body.speed / (body.mobility || 1), a = air.get(b);
        if (body.prone) { prone += STEP; const k = `${b.brain.do}/${f.trick ?? closing.find((c) => c.b === b)?.trick ?? "-"}`; flat[k] = (flat[k] ?? 0) + STEP; }
        if (b.brain.do === "travel" && speed > 0.6) { travel += STEP; far += speed * STEP; }
        if (b.flee && now > b.flee.at) {
          flee += STEP; if (body.prone && f.trick !== "link") fleeProne += STEP;
          // one run from one grenade: whether it ever lay flat over a way round, which one now and then does by design
          const r = runs.get(b.flee) ?? runs.set(b.flee, { flat: false }).get(b.flee)!; if (body.prone && f.trick === "link") r.flat = true;
        }
        if (body.airborne) { if (!a) air.set(b, { v: speed, yaw: body.yaw, turn: 0, trick: f.trick }); else { a.turn += Math.abs(turned(body.yaw - a.yaw)); a.yaw = body.yaw; } }
        else if (a) { air.delete(b); if (a.turn > CARVE && body.move.at !== "mantle") carves.push({ gain: speed - a.v, turn: a.turn, trick: a.trick }); }
        if (!o && f.trick) { o = { trick: f.trick, secs: 0, gone: 0, mean: 0, top: 0, carried: 0, prone: 0, stalled: 0, missed: false, b, life: b.life, from: body.pos.clone(), ended: -1, landed: 0, flew: false, down: false, sum: 0 }; open.set(b, o); }
        if (o) {
          o.secs += STEP; o.sum += speed * STEP; o.top = Math.max(o.top, speed); if (body.prone) o.prone += STEP; if (speed < 0.5) o.stalled += STEP; o.gone = Math.hypot(body.pos.x - o.from.x, body.pos.z - o.from.z);
          if (!body.airborne && o.flew) o.down = true; if (body.airborne) { o.flew = true; if (o.down && body.move.at === "air") { o.landed += STEP; o.carried += speed * STEP; } }
        }
      }
      // a missed jump shows up in the tally the tick it ends, so it goes to whoever's link ended then
      const ended = closing.filter((c) => c.ended === 0 && c.trick === "link");
      for (let i = closing.length - 1; i >= 0; i--) {
        const c = closing[i]!; if (c.ended === 0 && miss && ended.length === 1 && ended[0] === c) c.missed = true;
        c.ended += STEP; if (c.b.alive && c.b.life === c.life && !open.has(c.b) && c.b.feet!.body.prone) c.prone += STEP;
        if (c.ended >= AFTER || c.b.life !== c.life) { closing.splice(i, 1); done.push(finish(c)); }
      }
    }, DIFFICULTY[level]);
  } finally { Math.random = rand; }
  for (const c of [...closing, ...open.values()]) done.push(finish(c));
  return { done, carves, flat, tally: squad.tally, ms: cost / frames, prone, flee, fleeProne, runs: runs.size, runsFlat: [...runs.values()].filter((r) => r.flat).length, travel: far / (travel || 1) };
}
function finish(o: Open): Done { const { trick, secs, gone, top, prone, stalled, missed } = o; return { trick, secs, gone, mean: o.sum / (secs || 1), top, carried: o.landed ? o.carried / o.landed : 0, prone, stalled: GOES.includes(trick) ? stalled : 0, missed }; }

/** One row a trick: how many, how many missed or stalled, speeds and time flat. */
export function table(done: Done[]) {
  return [...new Set(done.map((d) => d.trick))].sort().map((trick) => {
    const all = done.filter((d) => d.trick === trick), n = all.length, avg = (f: (d: Done) => number, of = all) => of.reduce((a, d) => a + f(d), 0) / (of.length || 1), landed = all.filter((d) => d.carried > 0);
    return { trick, n, missed: all.filter((d) => d.missed).length, stalled: all.filter((d) => d.stalled > 0.5).length, "m/s": +avg((d) => d.mean).toFixed(1), "air after landing": landed.length ? +avg((d) => d.carried, landed).toFixed(1) : "-", top: +avg((d) => d.top).toFixed(1), "ever flat": all.filter((d) => d.prone > 0).length, "flat s": +avg((d) => d.prone).toFixed(2), metres: +avg((d) => d.gone).toFixed(1) };
  });
}

if (import.meta.main) {
  const [physics = "core", secs = "90", only] = process.argv.slice(2) as [Physics?, string?, string?], maps = await pick(only ?? "souk,annex,quarry,rooftops,freighter,dunes");
  if (physics !== "current" && physics !== "core") throw new Error(`physics is current or core, not ${physics}`);
  const l = links(maps, physics, +(process.env.EVERY ?? 1)); console.log(`links on ${physics}:`, KINDS.filter((k) => l[k].tried).map((k) => `${k} ${l[k].made}/${l[k].tried} (${((100 * l[k].made) / l[k].tried).toFixed(1)}%)`).join("  "));
  for (const legs of ["classic", "flow"] as const) {
    const all: Done[] = [], carves: Carve[] = [], tally: Record<string, number> = {}, flat: Record<string, number> = {}; let ms = 0, prone = 0, flee = 0, fleeProne = 0, travel = 0;
    for (const def of maps) {
      const world = new Collision(buildKit(def).soup), nav = new Nav(world, def), m = match(def, world, nav, physics, legs, +secs); all.push(...m.done); carves.push(...m.carves);
      for (const [k, v] of Object.entries(m.tally)) tally[k] = (tally[k] ?? 0) + v; for (const [k, v] of Object.entries(m.flat)) flat[k] = (flat[k] ?? 0) + v; ms += m.ms / maps.length; prone += m.prone; flee += m.flee; fleeProne += m.fleeProne; travel += m.travel / maps.length;
    }
    const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / (a.length || 1);
    console.log(`\n${legs} legs, ${maps.length} maps x ${secs} s: travel ${travel.toFixed(1)} m/s, flat ${prone.toFixed(1)} s in all, fleeing ${flee.toFixed(1)} s of which flat ${fleeProne.toFixed(1)} s, update ${ms.toFixed(3)} ms`); console.table(table(all));
    console.log(`jumps that turned over ${CARVE} rad: ${carves.length}, speed gained ${mean(carves.map((c) => c.gain)).toFixed(2)} m/s, in a chain ${mean(carves.filter((c) => c.trick === "chain").map((c) => c.gain)).toFixed(2)} m/s over ${carves.filter((c) => c.trick === "chain").length}`);
    console.log("ways:", KINDS.filter((k) => tally[k] || tally[`missed ${k}`]).map((k) => `${k} ${tally[k] ?? 0} made, ${tally[`missed ${k}`] ?? 0} missed`).join("; "), "| caught", tally.caught ?? 0, "stranded", tally.stranded ?? 0, "fell", tally.fell ?? 0);
    console.log("flat, by what it was doing:", Object.entries(flat).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v.toFixed(1)} s`).join(", ") || "never");
  }
  process.exit(0);
}
