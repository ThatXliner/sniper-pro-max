import { beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { Collision } from "../src/engine/world";
import { KINDS } from "../src/game/links";
import { Nav } from "../src/game/nav";
import { buildKit } from "../src/world/build";
import { links, match, type Carve, type Done } from "../tools/tricks";
import { MAPS } from "./originals";

// whole matches are played out in here, which takes a while on a busy machine
setDefaultTimeout(2_400_000);
// each map is played from a few seeds: a mean a hair over its bound on one seed's dice can fall under it on the next, whatever changed
const SEEDS = [1, 2, 3, 4];
const LEGS = ["classic", "flow"] as const;
const seat = () => ({ done: [] as Done[], carves: [] as Carve[], flee: 0, fleeProne: 0, runs: 0, runsFlat: 0 }), played = { classic: seat(), flow: seat() };
beforeAll(() => {
  for (const def of MAPS) {
    const world = new Collision(buildKit(def).soup), nav = new Nav(world, def);
    for (const legs of LEGS) { const p = played[legs]; for (const seed of SEEDS) { const m = match(def, world, nav, legs, 60, "promax", seed); p.done.push(...m.done); p.carves.push(...m.carves); p.flee += m.flee; p.fleeProne += m.fleeProne; p.runs += m.runs; p.runsFlat += m.runsFlat; } }
  }
});
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length;

describe("every trick a bot knows", () => {
  test("every way round a map that can't be walked comes off, from every start a bot might take it from", () => {
    const by = links(MAPS, 10); for (const k of KINDS) if (by[k].tried) expect([k, by[k].made / by[k].tried]).toEqual([k, 1]);
  });
  for (const legs of LEGS) {
    // every one comes off from a standing start, but in a match a bot can come at one from anywhere, with anyone in the way
    test(`${legs}: a jump on the way somewhere nearly always gets there`, () => { const l = played[legs].done.filter((d) => d.trick === "link"); expect(l.length).toBeGreaterThan(80); expect(l.filter((d) => d.missed).length / l.length).toBeLessThan(0.1); });
    test(`${legs}: nobody lies flat in the open: not running from a grenade, not popping out of cover, only after a super jump`, () => {
      const p = played[legs]; expect(p.flee).toBeGreaterThan(5); expect(p.fleeProne).toBe(0);
      // a bot running from a grenade over a super jump dives flat, which is a mistake anybody makes. Measured over eight seeds on every map it's about one run in three hundred, and it has to stay rare
      expect(p.runs).toBeGreaterThan(40); expect(p.runsFlat / p.runs).toBeLessThan(0.05);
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
