import { beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { Collision } from "../src/engine/world";
import { KINDS, TRIALS, attempt, linksOf } from "../src/game/links";
import { Nav } from "../src/game/nav";
import { buildKit } from "../src/world/build";
import { match, type Carve, type Done } from "../tools/tricks";
import { MAPS } from "./originals";

// whole matches are played out in here, which takes a while on a busy machine
setDefaultTimeout(2_400_000);
// Rotate through all four seeds, using the same two seeds per map for both leg modes.
const SEED_PAIRS = [[1, 2], [3, 4]] as const;
const LEGS = ["classic", "flow"] as const;
const MATCH_SECONDS = 20;
const seat = () => ({ done: [] as Done[], carves: [] as Carve[] });
const played = { classic: seat(), flow: seat() };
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
      }
    }
  }
});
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
    test(`${legs}: a chain keeps up a slide's pace once it lands the first one`, () => {
      // a slide pace is about 12 m/s. A chain that turns, or runs into something, keeps less of it
      const c = played[legs].done.filter((d) => d.trick === "chain" && d.carried > 0); expect(c.length).toBeGreaterThan(60);
      expect(mean(c.map((d) => d.carried))).toBeGreaterThan(9.5); expect(mean(c.map((d) => d.top))).toBeGreaterThan(12);
    });
    test(`${legs}: a slide gets somewhere and doesn't stall`, () => {
      for (const trick of ["slide", "round", "across"] as const) { const s = played[legs].done.filter((d) => d.trick === trick); expect(s.length).toBeGreaterThan(200); expect([trick, s.filter((d) => d.stalled > 0.5).length / s.length < 0.02]).toEqual([trick, true]); }
    });
    test(`${legs}: a jump that turns comes down faster than it took off`, () => { const c = played[legs].carves; expect(c.length).toBeGreaterThan(200); expect(mean(c.map((x) => x.gain))).toBeGreaterThan(0.3); });
  }
});
