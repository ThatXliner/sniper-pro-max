import { beforeAll, describe, expect, test } from "bun:test";
import * as THREE from "three";
import type { Action, Input } from "../src/engine/input";
import { Collision } from "../src/engine/world";
import { Nav } from "../src/game/nav";
import { Player } from "../src/game/player";
import { CHEER, GROUPS, LESSONS, runOf, Tutorial, type Cue, type Seen } from "../src/game/tutorial";
import { buildKit } from "../src/world/build";
import { cardOf, CATALOGUE } from "../src/world/catalogue";
import yard from "../src/world/maps/yard";
import { ALLEY, LEDGE, STANDS, TARGETS, WINDOW } from "../src/world/maps/yard/layout";
import { Lettered } from "./lettered";

/** Keys as a person holds and taps them, the way test/player.test.ts does it. */
const pad = () => {
  const down = new Set<Action>(), hit = new Set<Action>();
  return { down, hit, take: (a: Action) => hit.delete(a), axis: (n: Action, p: Action) => (down.has(p) ? 1 : 0) - (down.has(n) ? 1 : 0), tap(a: Action) { hit.add(a); down.add(a); }, up(a: Action) { down.delete(a); } };
};
type Pad = ReturnType<typeof pad>;
const D = 1 / 60;
let world: Collision, kit: Lettered;
beforeAll(() => { kit = new Lettered(yard.build); world = new Collision(kit.soup); });

/** A run of the lessons with these ids, and the ids of the ones done in it. */
const play = (...ids: string[]) => { const t = new Tutorial(runOf(ids)), done = new Set<string>(); t.onPass = (l) => done.add(l.id); return { t, done }; };
/** One person at one lesson: put on its spot as the tutorial would, pressing what `press` says each frame, for up to `secs`. Says whether the station saw it done. */
function attempt(id: string, press: (q: { p: Player; i: Pad; t: number; log: string[] }) => void, o: { secs?: number; from?: THREE.Vector3; yaw?: number } = {}) {
  const { t: tut, done } = play(id), p = new Player(world), i = pad(), log: string[] = [], stand = tut.stand;
  p.place(o.from ?? new THREE.Vector3(...stand.at), o.yaw ?? stand.yaw, 0); p.legs = tut.legs ?? "classic"; p.tireless = true;
  const seen = (dt: number): Seen => ({ p, held: (a) => i.down.has(a), ads: 0, dt });
  p.onEvent = (e, power) => { log.push(e); tut.hear({ kind: "move", e, power }, seen(0)); };
  for (let t = 0; t < (o.secs ?? 4) && !done.has(id); t += D) { press({ p, i, t, log }); p.update(D, i as unknown as Input, 0, 1); tut.tick(seen(D)); }
  return done.has(id);
}
/** Once, at `at` seconds in. */
const at = (t: number, s: number) => Math.round(t / D) === Math.round(s / D);
const run = (i: Pad) => i.down.add("forward").add("sprint");

describe("each movement lesson is done by doing it, and only by doing it", () => {
  test("sprint", () => {
    expect(attempt("sprint", ({ i }) => run(i))).toBe(true);
    expect(attempt("sprint", ({ i }) => i.down.add("forward"))).toBe(false);
  });
  test("slide", () => {
    expect(attempt("slide", ({ i, t }) => { run(i); if (at(t, 0.8)) i.tap("slide"); })).toBe(true);
    expect(attempt("slide", ({ i, t }) => { i.down.add("forward"); if (at(t, 0.8)) i.tap("slide"); })).toBe(false);
  });
  test("jump out of a slide", () => {
    expect(attempt("hop", ({ i, t }) => { run(i); if (at(t, 0.8)) i.tap("slide"); if (at(t, 1.05)) i.tap("jump"); if (at(t, 1.1)) i.up("jump"); })).toBe(true);
    // a jump from a run is only a jump
    expect(attempt("hop", ({ i, t }) => { run(i); if (at(t, 0.8)) i.tap("jump"); if (at(t, 0.85)) i.up("jump"); })).toBe(false);
  });
  test("slide hop", () => {
    // sprint, jump, slide in the air, land, sprint to get up, jump again: as tools/hop.ts presses it
    const chain = (pushes: number) => { let jumped = -9, landed = -9, n = 0; return ({ i, t, log, p }: { i: Pad; t: number; log: string[]; p: Player }) => {
      run(i); const e = log.splice(0); if (e.includes("jump")) jumped = t; if (e.includes("land")) landed = t;
      if (t > 0.8 && jumped < 0 && n === 0) { i.tap("jump"); jumped = t; }
      if (jumped >= 0 && at(t, jumped + 0.12) && n < pushes) { i.tap("slide"); n++; }
      if (landed > jumped && at(t, landed + 0.08)) i.tap("sprint");
      if (landed > jumped && at(t, landed + 0.18) && p.move.at === "ground" && n < pushes) i.tap("jump");
    }; };
    expect(attempt("chain", chain(2))).toBe(true);
    expect(attempt("chain", chain(1))).toBe(false);
  });
  test("carve", () => {
    // hop out of a slide holding jump, then turn into a strafe key
    const hop = (key: "left" | "right" | null, turn: number) => ({ i, p, t }: { i: Pad; p: Player; t: number }) => { run(i); if (at(t, 0.6)) i.tap("slide"); if (at(t, 0.7)) i.tap("jump"); if (t > 0.8 && key) { i.down.delete("forward"); i.down.add(key); p.yaw += turn * D; } };
    expect(attempt("carve", hop("left", 1.4))).toBe(true);
    expect(attempt("carve", hop("right", -1.4))).toBe(true);
    expect(attempt("carve", hop("left", -1.4))).toBe(false);
    expect(attempt("carve", hop("left", 0))).toBe(false);
    expect(attempt("carve", hop(null, 0))).toBe(false);
  });
  test("dive", () => {
    expect(attempt("dive", ({ i, t }) => { run(i); if (at(t, 0.8)) i.tap("dive"); })).toBe(true);
    expect(attempt("dive", ({ i, t }) => { if (at(t, 0.8)) i.tap("dive"); })).toBe(false);
  });
  test("super jump", () => {
    const sup = (wait: number) => ({ i, t }: { i: Pad; t: number }) => { run(i); if (at(t, 0.8)) i.tap("jump"); if (at(t, 0.83)) i.up("jump"); if (at(t, 0.8 + wait)) i.tap("dive"); };
    expect(attempt("super", sup(0.17))).toBe(true);
    // straight off the ground it's a dive, and a plain jump is a jump
    expect(attempt("super", ({ i, t }) => { run(i); if (at(t, 0.8)) i.tap("dive"); })).toBe(false);
    expect(attempt("super", ({ i, t }) => { run(i); if (at(t, 0.8)) i.tap("jump"); if (at(t, 0.83)) i.up("jump"); })).toBe(false);
  });
  test("slide super jump", () => {
    const go = (slide: boolean, wait: number) => ({ i, t }: { i: Pad; t: number }) => { run(i); if (slide && at(t, 0.7)) i.tap("slide"); if (at(t, 0.85)) i.tap("jump"); if (at(t, 0.88)) i.up("jump"); if (wait && at(t, 0.85 + wait)) i.tap("dive"); };
    expect(attempt("slidesuper", go(true, 0.17))).toBe(true);
    // a super jump from a run isn't from a slide, a slide jump with no dive is just a hop, and a dive too soon is a dive
    expect(attempt("slidesuper", go(false, 0.17))).toBe(false);
    expect(attempt("slidesuper", go(true, 0))).toBe(false);
    expect(attempt("slidesuper", go(true, 0.02))).toBe(false);
  });
  test("climb the ledge", () => {
    expect(attempt("ledge", ({ i, p }) => { run(i); if (LEDGE.face - p.pos.z > -1.9 && !i.down.has("jump")) i.tap("jump"); })).toBe(true);
    expect(attempt("ledge", ({ i }) => run(i))).toBe(false);
  });
  test("through the window", () => {
    expect(attempt("window", ({ i, p }) => { i.down.add("forward"); if (p.pos.z - WINDOW.z < 1.2 && !i.down.has("jump")) i.tap("jump"); })).toBe(true);
    // climbing onto the ledge isn't climbing through a window
    expect(attempt("window", ({ i, p }) => { run(i); if (LEDGE.face - p.pos.z > -1.9 && !i.down.has("jump")) i.tap("jump"); }, { from: new THREE.Vector3(...STANDS.ledge.at), secs: 2.2 })).toBe(false);
  });
});

describe("the Flow stations, on Flow legs", () => {
  const into = (i: Pad, p: Player, t: number) => { run(i); if (p.pos.x > ALLEY.x0 + 1) i.down.add("right"); if (p.pos.x > ALLEY.x0 + 3 && !i.down.has("jump")) i.tap("jump"); void t; };
  test("wall run", () => {
    expect(attempt("wallrun", ({ i, p, t }) => into(i, p, t))).toBe(true);
    expect(attempt("wallrun", ({ i }) => run(i))).toBe(false);
  });
  test("off the wall", () => {
    let on = -1; expect(attempt("walljump", ({ i, p, t }) => { into(i, p, t); if (p.move.at === "wall" && on < 0) on = t; if (on > 0 && at(t, on + 0.3)) { i.up("jump"); i.tap("jump"); } })).toBe(true);
    expect(attempt("walljump", ({ i, t }) => { run(i); if (at(t, 0.5)) i.tap("jump"); if (at(t, 0.55)) i.up("jump"); if (at(t, 0.75)) i.tap("jump"); })).toBe(false);
  });
  test("wall to wall", () => {
    // across the walls facing one, as a person turns to face the next each time
    const mid = (ALLEY.z0 + ALLEY.z1) / 2, half = (ALLEY.z1 - ALLEY.z0) / 2, from = new THREE.Vector3(-6, 0, mid - 1.5);
    const climb = (turn: boolean) => { let wait = 0; return ({ i, p, t }: { i: Pad; p: Player; t: number }) => {
      run(i); wait--; const c = p.pos.z - mid; if (at(t, 0.2)) { i.tap("jump"); return; } if (t > 0.3 && wait < 0 && half - Math.abs(c) < 0.7 && p.vel.z * c >= 0) { i.up("jump"); i.tap("jump"); wait = 9; if (turn) p.yaw += Math.PI; }
    }; };
    expect(attempt("climb", climb(true), { from, yaw: Math.PI, secs: 8 })).toBe(true);
    expect(attempt("climb", climb(false), { from, yaw: Math.PI, secs: 8 })).toBe(false);
  });
  test("double jump", () => {
    expect(attempt("double", ({ i, t }) => { i.down.add("forward"); if (at(t, 0.3)) i.tap("jump"); if (at(t, 0.35)) i.up("jump"); if (at(t, 0.55)) i.tap("jump"); })).toBe(true);
    expect(attempt("double", ({ i, t }) => { i.down.add("forward"); if (at(t, 0.3)) i.tap("jump"); if (at(t, 0.35)) i.up("jump"); })).toBe(false);
  });
});

describe("the gun lessons listen for what your hands do", () => {
  const judge = (id: string, cues: Cue[], ads = 0) => { const { t, done } = play(id), seen: Seen = { p: new Player(world), held: () => false, ads, dt: D }; for (const c of cues) t.hear(c, seen); return done.has(id); };
  test("zooming counts only through the scope", () => { expect(judge("scope", [{ kind: "zoom" }], 1)).toBe(true); expect(judge("scope", [{ kind: "shot", scoped: true }], 1)).toBe(false); });
  test("each drop lesson wants a hit with its own gun", () => {
    expect(judge("flat", [{ kind: "hit", walls: 0, gun: "Intervention" }])).toBe(true); expect(judge("flat", [{ kind: "hit", walls: 0, gun: "Sharps 1874" }])).toBe(false);
    expect(judge("drop", [{ kind: "hit", walls: 0, gun: "Sharps 1874" }])).toBe(true); expect(judge("drop", [{ kind: "hit", walls: 0, gun: "Intervention" }])).toBe(false);
  });
  test("the bolt wants two scoped shots, and a shot from the hip starts again", () => {
    expect(judge("bolt", [{ kind: "shot", scoped: true }, { kind: "shot", scoped: true }], 1)).toBe(true);
    expect(judge("bolt", [{ kind: "shot", scoped: true }, { kind: "shot", scoped: false }, { kind: "shot", scoped: true }], 1)).toBe(false);
  });
  test("a reload cut short counts, and so does a hit through a wall, and a cooked grenade", () => {
    expect(judge("cancel", [{ kind: "cancel" }])).toBe(true); expect(judge("cancel", [{ kind: "shot", scoped: false }])).toBe(false);
    expect(judge("wall", [{ kind: "hit", walls: 1, gun: "Intervention" }])).toBe(true); expect(judge("wall", [{ kind: "hit", walls: 0, gun: "Intervention" }])).toBe(false);
    expect(judge("cook", [{ kind: "throw", cooked: 2 }])).toBe(true); expect(judge("cook", [{ kind: "throw", cooked: 0.3 }])).toBe(false);
  });
});

describe("a run is a list of lessons, played back to back", () => {
  const seen = (dt = D): Seen => ({ p: new Player(world), held: () => false, ads: 0, dt });
  const cheer = (t: Tutorial) => { for (let s = 0; s < CHEER + 0.1; s += D) t.tick(seen()); };
  test("the gallery has two shelves, every lesson on one, and ids are unique", () => {
    expect([...new Set(LESSONS.map((l) => l.group))]).toEqual([...GROUPS]); expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length);
    // each shelf keeps its lessons together, so the order it shows is the order they play in
    const g = LESSONS.map((l) => l.group); expect(g.indexOf("Guns")).toBe(g.lastIndexOf("Movement") + 1);
  });
  test("however they're ticked, they play in gallery order", () => {
    expect(runOf(["cook", "sprint", "flat", "slide"]).map((l) => l.id)).toEqual(["sprint", "slide", "flat", "cook"]);
    expect(runOf(["slide", "slide"]).map((l) => l.id)).toEqual(["slide"]);
    expect(() => new Tutorial(runOf([]))).toThrow();
  });
  test("done, it goes straight on to the next, moving you only when it's somewhere else", () => {
    const { t, done } = play("ledge", "slide", "sprint", "flat"), went: [string, boolean][] = []; t.onGo = (l, move) => went.push([l.id, move]);
    expect(t.lesson.id).toBe("sprint");
    t.hear({ kind: "move", e: "slide", power: 1 }, seen()); expect(done.size).toBe(0);
    t.go(1, false); t.hear({ kind: "move", e: "slide", power: 1 }, seen()); expect([...done]).toEqual(["slide"]); expect(t.passed).toBe(true);
    // nothing counts while it cheers
    t.hear({ kind: "move", e: "mantle", power: 1 }, seen()); expect(done.has("ledge")).toBe(false);
    cheer(t); expect(went.at(-1)).toEqual(["ledge", true]); t.hear({ kind: "move", e: "mantle", power: 1 }, seen()); cheer(t);
    expect(went.at(-1)).toEqual(["flat", true]); expect(t.legs).toBeNull(); expect(t.gun).toBe("intervention");
  });
  test("two in the same place follow on where you are", () => {
    const { t } = play("slide", "dive"), went: [string, boolean][] = []; t.onGo = (l, move) => went.push([l.id, move]);
    t.hear({ kind: "move", e: "slide", power: 1 }, seen()); cheer(t); expect(went).toEqual([["dive", false]]);
    // starting one again always puts you back on its spot
    t.again(); expect(went.at(-1)).toEqual(["dive", true]);
  });
  test("the last one done ends the run, and so does skipping it", () => {
    let ended = 0; const { t, done } = play("slide", "dive"); t.onEnd = () => ended++;
    t.skip(); expect(t.lesson.id).toBe("dive"); expect(ended).toBe(0); t.skip(); expect(t.over).toBe(true); expect(ended).toBe(1); expect(done.size).toBe(0);
    const one = play("slide"); let last = false, over = 0; one.t.onPass = (_, l) => { last = l; }; one.t.onEnd = () => over++; one.t.hear({ kind: "move", e: "slide", power: 1 }, seen()); expect(last).toBe(true); cheer(one.t); expect(over).toBe(1);
  });
  test("Flow lessons lend you Flow legs, and nothing else does", () => {
    for (const l of LESSONS) { const t = new Tutorial([l]); expect(t.legs).toBe(l.flow ? "flow" : null); }
    expect(LESSONS.filter((l) => l.flow).map((l) => l.at)).toEqual(["alley", "alley", "alley", "alley"]);
  });
  test("its words name the player's own keys and no number a rebalance would change", () => {
    for (const l of LESSONS) { const say = l.say((a) => `<kbd>${a}</kbd>`); expect(say + l.blurb + l.name).not.toMatch(/\d/); expect(say.length).toBeLessThan(220); for (const m of say.matchAll(/<kbd>(\w+)<\/kbd>/g)) expect(["forward", "back", "left", "right", "jump", "sprint", "slide", "dive", "reload", "secondary", "ads", "nade"]).toContain(m[1]!); }
  });
});

describe("the yard", () => {
  test("it's found by its id but isn't one of the maps you pick from", () => { expect(cardOf("yard")?.name).toBe("The Yard"); expect(CATALOGUE.some((m) => m.id === "yard")).toBe(false); });
  test("every ring is on open floor, with room to stand", () => {
    for (const { at: [x, y, z] } of Object.values(STANDS)) { const h = world.cast(new THREE.Vector3(x, y + 1.5, z), new THREE.Vector3(0, -1, 0), 3); expect(h?.point.y).toBeCloseTo(y, 1); expect(world.cast(new THREE.Vector3(x, y + 0.3, z), new THREE.Vector3(0, 1, 0), 2.5)).toBeNull(); }
  });
  test("every target stands where a bot can, and can be seen from its station's ring", () => {
    const nav = new Nav(world, yard), eye = (s: keyof typeof STANDS) => new THREE.Vector3(STANDS[s].at[0], 1.6, STANDS[s].at[2]);
    for (const [where, list] of [["range", [...TARGETS.near, TARGETS.far]], ["pit", [TARGETS.pit]]] as const) for (const q of list) { const v = new THREE.Vector3(...q), n = nav.nearest(v); expect(n).toBeGreaterThanOrEqual(0); expect(Math.hypot(nav.x[n]! - v.x, nav.z[n]! - v.z)).toBeLessThan(1); expect(world.clear(eye(where), v.clone().setY(1.4))).toBe(true); }
    // the one behind the ply wall can't be seen, only shot
    expect(world.clear(eye("booth"), new THREE.Vector3(...TARGETS.booth).setY(1.4))).toBe(false);
  });
  test("every face points the way its normals say, and every sign reads", () => {
    let wrong = 0; for (const [surface, b] of kit.batches) { if (surface === "cloth") continue; for (let i = 0; i < b.idx.length; i += 3) { const [a, c, d] = [b.idx[i]! * 3, b.idx[i + 1]! * 3, b.idx[i + 2]! * 3], u = [0, 1, 2].map((k) => b.pos[c + k]! - b.pos[a + k]!), w = [0, 1, 2].map((k) => b.pos[d + k]! - b.pos[a + k]!), n = [u[1]! * w[2]! - u[2]! * w[1]!, u[2]! * w[0]! - u[0]! * w[2]!, u[0]! * w[1]! - u[1]! * w[0]!]; if (Math.hypot(...n) < 1e-7) continue; if (n[0]! * b.nor[a]! + n[1]! * b.nor[a + 1]! + n[2]! * b.nor[a + 2]! < 0) wrong++; } }
    expect(wrong).toBe(0); expect(kit.unreadable()).toEqual([]);
  });
  test("it's no bigger to draw than a small map", () => { let tris = 0; for (const [, b] of buildKit(yard).batches) tris += b.idx.length / 3; expect(tris).toBeLessThan(120_000); });
});
