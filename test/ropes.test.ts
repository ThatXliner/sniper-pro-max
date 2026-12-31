import { describe, expect, test } from "bun:test";
import * as THREE from "three";
import { ROPES, Ropes, type Neck, type Run, type Sight } from "../src/game/ropes";
import { baseOf } from "../src/game/bases";
import { Works } from "../src/game/works";
import { Defenses, type ZombieKind } from "../src/game/zombies";

const STEP = 1 / 20;
/** A camp nobody has touched, a pupil who knows `known`, and time to pass. */
const LOOKS = ROPES.filter((q) => q.look).map((q) => q.id);
const camp = (had: string[] = [], known = [...LOOKS, "set", ...had]) => {
  const base = baseOf("drawbridge-camp")!, works = new Works(base, new Defenses(base.wards)), knows = new Set(known), learnt: string[] = [], said: string[] = [];
  const run = { works, wave: 0, quiet: true, kills: 0, seated: false, hooks: true, about: new Set<Sight>(), felled: new Set<ZombieKind>(), neck: null as Neck | null, cut: false, blown: false, gun: "Scout", hp: 100, mending: false, shopped: false, kept: true, free: true, where: () => null }, ropes = new Ropes(knows, (id) => { knows.add(id); learnt.push(id); });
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
    c.works.money = 600; c.play(1); expect(c.ropes.now).toBeNull(); c.works.past = 4; c.play(1); expect(c.ropes.now?.id).toBe("flag");
  });
  test("a giant goes ahead of whatever else was up", () => {
    const c = camp(); c.play(3); c.run.about.add("titan"); c.play(0.1); expect(c.ropes.now?.id).toBe("titan"); c.run.about.clear(); c.run.felled.add("titan"); c.play(0.1); expect(c.learnt).toEqual(["titan"]);
  });
  test("one you leave alone stays, and only makes way for another there's a use for", () => {
    const c = camp(); c.play(120); expect(c.ropes.now?.id).toBe("board"); expect(c.learnt).toEqual([]);
    c.run.wave = 1; c.run.quiet = false; c.run.about.add("walker"); c.play(1); expect(c.ropes.now?.id).toBe("shoot"); c.play(60); expect(c.ropes.now).not.toBeNull();
  });
  test("what you do before you're told isn't taught, and nothing is taught twice", () => {
    const c = camp(); c.build("sentry"); c.play(3); expect(c.learnt).toContain("turret");
    const d = camp(ROPES.map((q) => q.id)); d.works.money = 1e5; d.run.about.add("behemoth"); d.play(60); expect(d.said).toEqual([]);
  });
  test("the first of a kind is shown close up, once, and nothing moves on until you do", () => {
    const c = camp([], ["see-camp", "see-gates", "set"]); c.play(3); expect(c.ropes.now?.id).toBe("board"); c.run.about.add("bomber"); c.play(0.1); expect(c.ropes.now?.look).toBe("bomber"); expect(c.ropes.now?.lore).toBeTruthy();
    c.play(90); expect(c.ropes.now?.look).toBe("bomber"); c.ropes.looked(); expect(c.learnt).toEqual(["see-bomber"]); c.play(2); expect(c.ropes.now?.id).toBe("bomber");
    c.run.felled.add("bomber"); c.play(0.1); expect(c.ropes.passed).toBe(true); c.play(60); expect(c.said.filter((x) => x === "see-bomber")).toHaveLength(1);
  });
  test("a close-up waits until your hands are free, and comes again when there was nowhere to look from", () => {
    const c = camp([], ["see-camp", "see-gates", "set", "board", "shoot"]); c.run.free = false; c.run.about.add("walker"); c.play(5); expect(c.ropes.now).toBeNull();
    c.run.free = true; c.play(0.1); expect(c.ropes.now?.look).toBe("walker"); c.ropes.later(); expect(c.learnt).toEqual([]); c.play(3); expect(c.ropes.now?.look).toBe("walker");
  });
  test("it opens on the camp and where they come from", () => {
    const c = camp([], []); c.play(2); expect(c.ropes.now?.look).toBe("camp"); c.ropes.looked(); c.play(2); expect(c.ropes.now?.look).toBe("gates"); c.ropes.looked(); c.play(2); expect(c.ropes.now?.id).toBe("set"); c.play(11); expect(c.ropes.now?.id).toBe("board");
  });
  test("the horn is taught once there's a turret to lean on, then blowing it, and that your run is kept", () => {
    const c = camp(["board", "shoot", "bench", "turret", "take"]); c.build("sentry"); c.works.money = 300; c.run.wave = 1; c.play(2); expect(c.ropes.now?.id).toBe("saved"); c.play(13); expect(c.learnt).toContain("saved");
    expect(c.ropes.now?.id).toBe("horn"); c.build("horn"); c.play(5); expect(c.ropes.now?.id).toBe("blow"); c.run.blown = true; c.play(0.1); expect(c.learnt).toContain("blow");
  });
  test("you're told right after the look round that what you brought is all you get, and what changes that", () => {
    const c = camp([], LOOKS); c.play(3); expect(c.ropes.now?.id).toBe("set"); const said = c.ropes.now!.say(() => "F", c.run as Run); expect(said).toContain("Scout"); expect(said).toContain("armory"); c.play(15); expect(c.learnt).toContain("set");
  });
  test("healing only comes up once you're hurt, whatever else is being taught, and passes when it works", () => {
    const c = camp(); c.play(3); expect(c.ropes.now?.id).toBe("board"); c.run.hp = 60; c.play(0.2); expect(c.ropes.now?.id).toBe("heal"); expect(c.ropes.now!.spot!(c.run as Run)).toEqual(c.works.fire);
    c.run.mending = true; c.play(0.2); expect(c.ropes.passed).toBe(true); c.play(4); expect(c.ropes.now?.id).toBe("board");
  });
  test("in a fight it only comes up when you're nearly gone", () => { const c = camp(["board", "shoot"]); c.run.quiet = false; c.run.hp = 60; c.play(4); expect(c.said).not.toContain("heal"); c.run.hp = 25; c.play(1); expect(c.ropes.now?.id).toBe("heal"); });
  test("a med bay is only suggested to somebody who's hurt and can pay for one", () => {
    const c = camp(["board", "shoot", "bench", "turret", "flag", "heal"]); c.works.money = 320; c.play(4); expect(c.said).not.toContain("medbay"); c.run.hp = 90; c.play(4); expect(c.ropes.now?.id).toBe("medbay");
  });
  test("the armory comes up once it can be built, then what it's for", () => {
    const c = camp(ROPES.filter((q) => q.id !== "armory" && q.id !== "shop").map((q) => q.id)); c.works.money = 5000; c.works.past = 4; c.play(4); expect(c.ropes.now).toBeNull();
    c.works.past = 5; c.play(1); expect(c.ropes.now?.id).toBe("armory"); c.build("armory"); c.play(4); expect(c.ropes.now?.id).toBe("shop"); c.run.shopped = true; c.play(0.2); expect(c.learnt).toEqual(["armory", "shop"]);
  });
  test("cutting a neck is taught step by step once you've met a giant, to somebody with a grapple", () => {
    const at = new THREE.Vector3(0, 5, -20), c = camp(["board", "shoot", "see-neck"]), words = () => c.ropes.now!.say((a) => `[${a}]`, c.run as Run); c.run.quiet = false; c.run.wave = 8; c.run.about.add("titan"); c.run.neck = { at, step: "front", grabs: false }; c.play(2); expect(c.ropes.now?.id).toBe("titan");
    c.run.felled.add("titan"); c.play(5); expect(c.ropes.now?.id).toBe("neck"); expect(words()).toContain("[tool]"); expect(c.ropes.now!.spot!(c.run as Run)).toBeInstanceOf(THREE.Vector3);
    c.run.neck = { at, step: "roped", grabs: false }; expect(words()).toContain("[jump]"); c.run.neck = { at, step: "behind", grabs: false }; expect(words()).toContain("[tool]"); c.run.neck = { at, step: "cut", grabs: false }; expect(words()).toContain("[melee]"); expect(c.learnt).not.toContain("neck"); c.run.cut = true; c.play(0.1); expect(c.learnt).toContain("neck");
    c.run.neck = { at, step: "front", grabs: true }; expect(ROPES.find((q) => q.id === "neck")!.say((a) => `[${a}]`, c.run as Run)).toContain("eats you"); expect(ROPES.find((q) => q.id === "see-neck")!.say((a) => `[${a}]`, c.run as Run)).toContain("eats you");
    const d = camp(["board", "shoot"], ["see-camp", "see-gates", "see-titan", "titan", "set", "board", "shoot", "saved"]); d.run.hooks = false; d.run.wave = 12; d.run.about.add("titan"); d.run.neck = { at, step: "front", grabs: false }; d.play(5); expect(d.said).toEqual([]); d.run.hooks = true; d.play(1); expect(d.ropes.now?.look).toBe("neck");
  });
});
