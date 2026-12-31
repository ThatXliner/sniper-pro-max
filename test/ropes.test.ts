import { describe, expect, test } from "bun:test";
import * as THREE from "three";
import { ROPES, Ropes, type Run } from "../src/game/ropes";
import { baseOf } from "../src/game/bases";
import { Works } from "../src/game/works";
import { Defenses, type ZombieKind } from "../src/game/zombies";

const STEP = 1 / 20;
/** A camp nobody has touched, a pupil who knows `known`, and time to pass. */
const camp = (known: string[] = []) => {
  const base = baseOf("drawbridge-camp")!, works = new Works(base, new Defenses(base.wards)), knows = new Set(known), learnt: string[] = [], said: string[] = [];
  const run = { works, wave: 0, quiet: true, kills: 0, seated: false, hooks: true, about: new Set<ZombieKind>() }, ropes = new Ropes(knows, (id) => { knows.add(id); learnt.push(id); });
  const play = (s: number) => { for (let t = 0; t < s; t += STEP) { ropes.tick(STEP, run); const id = ropes.now?.id; if (id && said.at(-1) !== id) said.push(id); } };
  const build = (kind: string) => { const i = works.plots.findIndex((p) => p.kind === kind); works.money = 1e5; expect(works.build(i, works.levels[i]!, works.job(i)!.what, 1)).toBe(true); works.money = 0; };
  return { works, run, ropes, learnt, said, play, build };
};

describe("a first run of zombies teaches itself", () => {
  test("it opens on boarding up a gap, with somewhere to go, and is pleased when you do", () => {
    const c = camp(); c.play(3); expect(c.ropes.now?.id).toBe("board"); expect(c.ropes.now!.spot!(c.run as Run)).toBeInstanceOf(THREE.Vector3);
    c.build("barricade"); c.play(0.1); expect(c.ropes.passed).toBe(true); expect(c.learnt).toEqual(["board"]); c.play(3); expect(c.ropes.now).toBeNull();
  });
  test("things to buy wait until there's money for them", () => {
    const c = camp(["board", "shoot"]); c.works.money = 100; c.play(3); expect(c.ropes.now).toBeNull();
    c.works.money = 150; c.play(1); expect(c.ropes.now?.id).toBe("bench"); c.build("bench"); c.play(5); expect(c.ropes.now).toBeNull();
    c.works.money = 400; c.play(1); expect(c.ropes.now?.id).toBe("turret"); c.build("sentry"); c.play(5);
    c.run.quiet = false; c.play(1); expect(c.ropes.now?.id).toBe("take"); c.run.seated = true; c.play(3); c.run.seated = false; c.run.quiet = true;
    c.works.money = 600; c.play(1); expect(c.ropes.now?.id).toBe("flag");
  });
  test("a giant goes ahead of whatever else was up", () => {
    const c = camp(); c.play(3); c.run.about.add("titan"); c.play(0.1); expect(c.ropes.now?.id).toBe("titan"); c.run.about.clear(); c.play(0.1); expect(c.learnt).toEqual(["titan"]);
  });
  test("one you leave alone stays, and only makes way for another there's a use for", () => {
    const c = camp(); c.play(120); expect(c.ropes.now?.id).toBe("board"); expect(c.learnt).toEqual([]);
    c.run.wave = 1; c.run.quiet = false; c.run.about.add("walker"); c.play(1); expect(c.ropes.now?.id).toBe("shoot"); c.play(60); expect(c.ropes.now).not.toBeNull();
  });
  test("what you do before you're told isn't taught, and nothing is taught twice", () => {
    const c = camp(); c.build("sentry"); c.play(3); expect(c.learnt).toContain("turret");
    const d = camp(ROPES.map((q) => q.id)); d.works.money = 1e5; d.run.about.add("behemoth"); d.play(60); expect(d.said).toEqual([]);
  });
});
