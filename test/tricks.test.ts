import { beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { Collision } from "../src/engine/world";
import type { Bot } from "../src/game/bots";
import type { Legs } from "../src/game/config";
import { KINDS, TRIALS, attempt, linksOf } from "../src/game/links";
import { Nav } from "../src/game/nav";
import { buildKit } from "../src/world/build";
import type { MapDef } from "../src/world/kit";
import { play } from "../tools/bots";
import { match, type Carve, type Done } from "../tools/tricks";
import { MAPS } from "./originals";

// whole matches are played out in here, which takes a while on a busy machine
setDefaultTimeout(2_400_000);
// Rotate through all four seeds, using the same two seeds per map for both leg modes.
const SEED_PAIRS = [[1, 2], [3, 4]] as const;
const LEGS = ["classic", "flow"] as const;
const MATCH_SECONDS = 20;
const GRENADE_MATCH_SECONDS = 100;
const MIN_GRENADE_ESCAPES = 75;
const escapes = () => ({ flee: 0, fleeProne: 0, runs: 0, runsFlat: 0 });
const seat = () => ({ done: [] as Done[], carves: [] as Carve[], ...escapes() });
const played = { classic: seat(), flow: seat() };
const natural = { classic: escapes(), flow: escapes() };
const linkTrials = new Map(KINDS.map((kind) => [kind, { made: 0, tried: 0 }]));

beforeAll(() => {
  for (const [mapIndex, def] of MAPS.entries()) {
    const world = new Collision(buildKit(def).soup);
    const nav = new Nav(world, def);
    const seeds = SEED_PAIRS[mapIndex % SEED_PAIRS.length]!;

    // Keep the same every-tenth-link sample and try every starting condition.
    for (const [index, link] of linksOf(def, nav).entries()) {
      if (index % 10) continue;
      const result = linkTrials.get(link.kind)!;
      for (const trial of TRIALS) {
        const { ok } = attempt(world, link, { ...trial, flow: link.kind === "double" || trial.flow });
        result.tried++;
        if (ok) result.made++;
      }
    }

    for (const legs of LEGS) {
      const p = played[legs];
      for (const seed of seeds) {
        const m = match(def, world, nav, legs, MATCH_SECONDS, "promax", seed);
        p.done.push(...m.done);
        p.carves.push(...m.carves);
        p.flee += m.flee;
        p.fleeProne += m.fleeProne;
        p.runs += m.runs;
        p.runsFlat += m.runsFlat;
      }
      for (const seed of seeds) {
        observeGrenadeEscapes(def, world, nav, legs, seed, natural[legs]);
      }
    }
  }
});
// Longer matches give bots time to start throwing grenades. Only record escape
// behavior here, so these matches do not change the movement sample.
function observeGrenadeEscapes(def: MapDef, world: Collision, nav: Nav, legs: Legs, seed: number, result: ReturnType<typeof escapes>) {
  let now = 0;
  const runs = new Map<NonNullable<Bot["flee"]>, boolean>();
  const random = Math.random;
  Math.random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
  try {
    play(def, world, nav, "promax", GRENADE_MATCH_SECONDS, (squad, dt) => {
      squad.legs = legs;
      now += dt;
      for (const bot of squad.bots) {
        const feet = bot.feet, flee = bot.flee;
        if (!bot.alive || !feet || !flee || now <= flee.at) continue;
        result.flee += dt;
        if (feet.body.prone && feet.trick !== "link") result.fleeProne += dt;
        runs.set(flee, runs.get(flee) === true || (feet.body.prone && feet.trick === "link"));
      }
    });
  } finally {
    Math.random = random;
  }
  result.runs += runs.size;
  result.runsFlat += [...runs.values()].filter(Boolean).length;
}

const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;

describe("every trick a bot knows", () => {
  test("every way round a map that can't be walked comes off, from every start a bot might take it from", () => {
    for (const [kind, { made, tried }] of linkTrials) {
      if (tried) expect([kind, made / tried]).toEqual([kind, 1]);
    }
  });
  for (const legs of LEGS) {
    // every one comes off from a standing start, but in a match a bot can come at one from anywhere, with anyone in the way
    test(`${legs}: a jump on the way somewhere nearly always gets there`, () => { const l = played[legs].done.filter((d) => d.trick === "link"); expect(l.length).toBeGreaterThan(80); expect(l.filter((d) => d.missed).length / l.length).toBeLessThan(0.1); });
    test(`${legs}: nobody lies flat in the open: not running from a grenade, not popping out of cover, only after a super jump`, () => {
      const p = played[legs], longer = natural[legs];
      const escapes = p.runs + longer.runs;
      expect(p.flee + longer.flee).toBeGreaterThan(5);
      expect(p.fleeProne + longer.fleeProne).toBe(0);
      // A grenade escape can end flat over a super jump. It has to stay rare.
      expect(escapes).toBeGreaterThanOrEqual(MIN_GRENADE_ESCAPES);
      expect((p.runsFlat + longer.runsFlat) / escapes).toBeLessThan(0.05);
      expect(p.done.filter((d) => d.prone > 0 && d.trick !== "link").map((d) => d.trick)).toEqual([]);
    });
    test(`${legs}: a chain keeps up a slide's pace once it lands the first one`, () => {
      // a slide pace is about 12 m/s. A chain that turns, or runs into something, keeps less of it
      const c = played[legs].done.filter((d) => d.trick === "chain" && d.carried > 0); expect(c.length).toBeGreaterThan(60);
      expect(mean(c.map((d) => d.carried))).toBeGreaterThan(9.5); expect(mean(c.map((d) => d.top))).toBeGreaterThan(12);
    });
    test(`${legs}: a slide gets somewhere and doesn't stall`, () => {
      for (const trick of ["slide", "round", "across"] as const) { const s = played[legs].done.filter((d) => d.trick === trick); expect(s.length).toBeGreaterThan(200); expect([trick, s.filter((d) => d.stalled > 0.5).length / s.length < 0.02]).toEqual([trick, true]); expect(mean(s.map((d) => d.top))).toBeGreaterThan(11); }
    });
    test(`${legs}: a jump that turns comes down faster than it took off`, () => { const c = played[legs].carves; expect(c.length).toBeGreaterThan(200); expect(mean(c.map((x) => x.gain))).toBeGreaterThan(0.3); });
  }
});
