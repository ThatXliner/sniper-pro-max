import { beforeAll, describe, expect, test } from "bun:test";
import * as THREE from "three";
import type { Action, Input } from "../src/engine/input";
import { Collision } from "../src/engine/world";
import { Nav } from "../src/game/nav";
import { Player } from "../src/game/player";
import { loadSettings } from "../src/game/config";
import { outfit } from "../src/game/outfit";
import { Cadence, CHEER, DIPS, lend, GROUPS, LESSONS, runOf, Tutorial, type Cue, type Light, type Meter, type Seen } from "../src/game/tutorial";
import { readFileSync, statSync } from "node:fs";
import { buildKit } from "../src/world/build";
import { cardOf, CATALOGUE } from "../src/world/catalogue";
import yard from "../src/world/maps/yard";
import { ALLEY, LEDGE, SHAFT, STANDS, TARGETS, WINDOW } from "../src/world/maps/yard/layout";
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
const lessonOf = (id: string) => LESSONS.find((l) => l.id === id)!;
/** One person at one go of a lesson: put on its spot as the tutorial would, pressing what `press` says each frame, for up to `secs`. Says whether the lesson's judge saw it done. */
function attempt(id: string, press: (q: { p: Player; i: Pad; t: number; log: string[] }) => void, o: { secs?: number; from?: THREE.Vector3; yaw?: number } = {}) {
  const l = lessonOf(id), judge = l.watch(() => {}), stand = STANDS[l.at], p = new Player(world), i = pad(), log: string[] = []; let done = false;
  p.place(o.from ?? new THREE.Vector3(...stand.at), o.yaw ?? stand.yaw, 0); p.legs = l.flow ? "flow" : "classic"; p.tireless = true;
  const seen = (dt: number): Seen => ({ p, held: (a) => i.down.has(a), ads: 0, dt });
  p.onEvent = (e, power) => { log.push(e); if (judge.hear?.({ kind: "move", e, power }, seen(0))) done = true; };
  for (let t = 0; t < (o.secs ?? 4) && !done; t += D) { press({ p, i, t, log }); p.update(D, i as unknown as Input, 0, 1); if (judge.tick?.(seen(D))) done = true; }
  return done;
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
    // jump in a slide gets you up, and the next press jumps; sprint gets you up as well
    expect(attempt("hop", ({ i, t }) => { run(i); if (at(t, 0.8)) i.tap("slide"); if (at(t, 1.05)) i.tap("jump"); if (at(t, 1.08)) i.up("jump"); if (at(t, 1.1)) i.tap("jump"); if (at(t, 1.15)) i.up("jump"); })).toBe(true);
    expect(attempt("hop", ({ i, t }) => { run(i); if (at(t, 0.8)) i.tap("slide"); if (at(t, 1.05)) i.tap("sprint"); if (at(t, 1.1)) i.tap("jump"); if (at(t, 1.15)) i.up("jump"); })).toBe(true);
    // one press only gets you up, and you never leave the ground
    expect(attempt("hop", ({ i, t }) => { run(i); if (at(t, 0.8)) i.tap("slide"); if (at(t, 1.05)) i.tap("jump"); if (at(t, 1.1)) i.up("jump"); })).toBe(false);
    // a jump from a run is only a jump
    expect(attempt("hop", ({ i, t }) => { run(i); if (at(t, 0.8)) i.tap("jump"); if (at(t, 0.85)) i.up("jump"); })).toBe(false);
  });
  test("carve", () => {
    // a sprint jump, then turn into a strafe key from the moment you leave the ground
    const hop = (key: "left" | "right" | null, turn: number, slide = false) => ({ i, p, t }: { i: Pad; p: Player; t: number }) => { run(i); if (slide && at(t, 0.6)) i.tap("slide"); if (at(t, 0.8)) i.tap("jump"); if (at(t, 0.85)) i.up("jump"); if (p.move.at === "air" && t > 0.8 && key) { i.down.delete("forward"); i.down.add(key); p.yaw += turn * D; } };
    expect(attempt("carve", hop("left", 1.4), { secs: 1.5 })).toBe(true);
    expect(attempt("carve", hop("right", -1.4), { secs: 1.5 })).toBe(true);
    expect(attempt("carve", hop("left", -1.4), { secs: 1.5 })).toBe(false);
    expect(attempt("carve", hop("left", 0), { secs: 1.5 })).toBe(false);
    expect(attempt("carve", hop(null, 0), { secs: 1.5 })).toBe(false);
    // out of a slide you're past the mark before you turn, so it's not the carve that got you there
    expect(attempt("carve", hop("left", 1.4, true), { secs: 1.5 })).toBe(false);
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
    // out of the slide, jump gets you up and jump again jumps
    const go = (slide: boolean, wait: number) => ({ i, t }: { i: Pad; t: number }) => { run(i); if (slide && at(t, 0.7)) i.tap("slide"); if (slide && at(t, 0.82)) i.tap("jump"); if (at(t, 0.84)) i.up("jump"); if (at(t, 0.85)) i.tap("jump"); if (at(t, 0.88)) i.up("jump"); if (wait && at(t, 0.85 + wait)) i.tap("dive"); };
    expect(attempt("slidesuper", go(true, 0.17))).toBe(true);
    // a super jump from a run isn't from a slide, a slide jump with no dive is just a hop, and a dive too soon is a dive
    expect(attempt("slidesuper", go(false, 0.17))).toBe(false);
    expect(attempt("slidesuper", go(true, 0))).toBe(false);
    expect(attempt("slidesuper", go(true, 0.02))).toBe(false);
  });
  test("climb the ledge", () => {
    // jumped from a little further back than a sprint jump that goes over it, and held, so it pulls you up
    expect(attempt("ledge", ({ i, p }) => { run(i); if (LEDGE.face - p.pos.z > -2.5 && !i.down.has("jump")) i.tap("jump"); })).toBe(true);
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
    // standing by a wall and looking across at the far one, with no keys held: jump, then tap whenever a kick would work, as the card lights it
    const tapper = (hold?: Action) => ({ i, p, t }: { i: Pad; p: Player; t: number }) => { i.up("jump"); if (p.move.at === "ground") p.yaw = 0; if (hold) i.down.add(hold); if (at(t, 0.2) || (t > 0.3 && p.could("kick") && !(p.move.at === "air" && p.move.since < 0.1))) i.tap("jump"); };
    expect(attempt("climb", tapper(), { secs: 6 })).toBe(true);
    // holding forward while looking along the gap steers you down it instead of across, so you never reach the other wall
    expect(attempt("climb", tapper("forward"), { secs: 6 })).toBe(false);
  });
  test("double jump", () => {
    expect(attempt("double", ({ i, t }) => { i.down.add("forward"); if (at(t, 0.3)) i.tap("jump"); if (at(t, 0.35)) i.up("jump"); if (at(t, 0.55)) i.tap("jump"); })).toBe(true);
    expect(attempt("double", ({ i, t }) => { i.down.add("forward"); if (at(t, 0.3)) i.tap("jump"); if (at(t, 0.35)) i.up("jump"); })).toBe(false);
  });
});

/** Lit: pressing now works. */
const lit = (l: Light | undefined) => l === "open" || l === "best";
/** One go at a lesson's sequence: `press` taps keys, and each tap is noted with how the card lit that key's beat just then. Says whether the go was done. */
function timed(id: string, press: (q: { p: Player; i: Pad; t: number; log: string[] }) => void, o: { secs?: number; from?: THREE.Vector3; yaw?: number } = {}) {
  const l = lessonOf(id), c = new Cadence(l.beats!, l.loop), taps: { key: Action; light: Light }[] = [];
  let p!: Player, i!: Pad;
  const done = attempt(id, (q) => {
    ({ p, i } = q); press(q); const s: Seen = { p, held: (a) => i.down.has(a), ads: 0, dt: D }, lights = c.lights(s);
    // a tap goes to the beat with that key you're at, or failing that the first with it
    for (const a of i.hit) { const has = (j: number) => c.beats[j]!.keys.includes(a), j = c.beats.findIndex((_, k) => has(k) && lights[k] !== "done" && lights[k] !== "next"), k = j >= 0 ? j : c.beats.findIndex((_, n) => has(n)); if (k >= 0) taps.push({ key: a, light: lights[k]! }); c.press(a, s); }
    c.tick(s);
  }, o);
  return { done, taps };
}
/** The dive beat's light when dive was tapped. */
const diveLight = (taps: { key: Action; light: Light }[]) => taps.find((x) => x.key === "dive")?.light;

describe("a sequence lesson lights each key only when pressing it works", () => {
  test("the super jump's dive lights near the top of the jump, and only a dive while it's lit goes high", () => {
    let inside = 0, outside = 0;
    for (let w = 0.02; w < 0.42; w += D) {
      const { done, taps } = timed("super", ({ i, t }) => { run(i); if (at(t, 0.8)) i.tap("jump"); if (at(t, 0.83)) i.up("jump"); if (at(t, 0.8 + w)) i.tap("dive"); });
      expect([w.toFixed(3), lit(diveLight(taps))]).toEqual([w.toFixed(3), done]); if (done) inside++; else outside++;
    }
    // both sides of the window were tried
    expect(inside).toBeGreaterThan(5); expect(outside).toBeGreaterThan(5);
  });
  test("so does the slide super jump's, after a jump out of a slide", () => {
    let inside = 0;
    for (let w = 0.02; w < 0.42; w += D) {
      const { done, taps } = timed("slidesuper", ({ i, t }) => { run(i); if (at(t, 0.7)) i.tap("slide"); if (at(t, 0.82)) i.tap("sprint"); if (at(t, 0.85)) i.tap("jump"); if (at(t, 0.88)) i.up("jump"); if (at(t, 0.85 + w)) i.tap("dive"); });
      expect([w.toFixed(3), lit(diveLight(taps))]).toEqual([w.toFixed(3), done]); if (done) inside++;
    }
    expect(inside).toBeGreaterThan(5);
  });
  test("the hop out of a slide lights getting up while the slide is fast, and the jump straight after, and not once it's slowed", () => {
    let yes = 0, no = 0;
    for (let w = 0.05; w < 1.4; w += 3 * D) {
      const { done, taps } = timed("hop", ({ i, t }) => { run(i); if (at(t, 0.8)) i.tap("slide"); if (at(t, 0.8 + w)) i.tap("sprint"); if (at(t, 0.8 + w + 2 * D)) i.tap("jump"); if (at(t, 0.85 + w)) i.up("jump"); });
      const up = taps.find((x) => x.key === "sprint")?.light, jump = taps.find((x) => x.key === "jump")?.light;
      expect([w.toFixed(3), lit(up) && lit(jump)]).toEqual([w.toFixed(3), done]); if (done) yes++; else no++;
    }
    expect(yes).toBeGreaterThan(3); expect(no).toBeGreaterThan(3);
  });
  test("cutting a reload short lights the swap once the new magazine is in", () => {
    const l = lessonOf("cancel"), p = new Player(world), at = (t: number | null): Seen => ({ p, held: () => false, ads: 0, dt: D, reload: t === null ? null : { t, seat: 0.6 } });
    const lights = (t: number | null) => { const c = new Cadence(l.beats!); c.tick(at(t)); return c.lights(at(t)); };
    expect(lights(null)[0]).toBe("best"); expect(lights(0.3)[1]).toBe("wait"); expect(lights(0.7)[1]).toBe("best");
    const c = new Cadence(l.beats!); c.tick(at(0.3)); expect(c.press("secondary", at(0.3))?.miss).toBe("early");
  });
});

/** A whole lesson as the game plays it: every frame is D of real time, slowed by the run's pace, from `t` of -1. `hands` holds keys and steers; the rest is pressing each key a person's reaction after the card lights it.
 *  Says how slow time got and when: `start` is how fast it ran over the second before you start, `stray` the frames it ran slow with no beat's moment near, `lows` the slowest it got in each beat's moment, and `stages` each lesson stage the first time the card ticked it. */
function coached(id: string, hands: (q: { p: Player; i: Pad; t: number; log: string[]; tut: Tutorial }) => void, o: { secs?: number; from?: THREE.Vector3; yaw?: number; patient?: number } = {}) {
  const { t: tut, done } = play(id), p = new Player(world), i = pad(), log: string[] = [], stand = tut.stand, was: Light[] = [], ups: [Action, number][] = [], notes: string[] = [], stages: string[] = [], lows: number[] = [];
  p.place(o.from ?? new THREE.Vector3(...stand.at), o.yaw ?? stand.yaw, 0); p.legs = tut.legs ?? "classic"; p.tireless = true;
  const seen = (dt: number): Seen => ({ p, held: (a) => i.down.has(a), ads: 0, dt });
  p.onEvent = (e, power) => { log.push(e); tut.hear({ kind: "move", e, power }, seen(0)); };
  // put back on the spot for the second go, as the game does
  tut.onGo = (_, move) => { if (move) p.place(new THREE.Vector3(...tut.stand.at), tut.stand.yaw, 0); };
  let slowest = 1, atPass = 0, start = 1, stray = 0, near = -9, inside = false; const due: [number, number][] = [];
  /** with `patient`, each time time stops on a key: the beat, whether the world stood still, to a nanometre, and the key stayed lit the whole wait, and seconds from the press to time running at half speed again */
  const stops: { beat: string; still: boolean; back: number }[] = []; let stop: { at: THREE.Vector3; for: number; pressed: number } | null = null; tut.onPass = (l) => { done.add(l.id); atPass = tut.time; };
  /** a moment's coming: the beat you're at, by the same checks the card makes, has one and is still to be pressed */
  /** the keys the card shows now: the drill's you're on, then the whole move's */
  const beats = () => tut.part.beats!; let part = tut.part.name;
  const soon = () => { const s = seen(0), beats = tut.part.beats!, j = beats.findLastIndex((b) => b.here(s)), l = tut.beats(s)?.[j]?.light; return j >= 0 && !!beats[j]!.soon?.(s) && l !== "done"; };
  // a second to read the card first, standing still
  for (let t = -1; t < (o.secs ?? 12) && !done.has(id); t += D) {
    if (t < 0) { const dt = D * tut.time; p.update(dt, null, 0, 1); tut.tick(seen(dt), D); start = Math.min(start, tut.time); continue; }
    hands({ p, i, t, log, tut });
    if (tut.part.name !== part) { part = tut.part.name; was.length = due.length = 0; }
    tut.beats(seen(0))?.forEach((b, j) => { if (lit(b.light) && !lit(was[j]) && !beats()[j]!.quiet) due.push([j, t + REACT]); was[j] = b.light; });
    // a patient person waits out time slowing to a stop, and then a while longer, before pressing
    const st = tut.stopped; if (o.patient !== undefined && st) {
      // a beat that follows straight on stops time again before it's back up: the last stop is over when this one starts
      if (stop && stop.pressed >= 0 && stops.at(-1)!.beat !== st.name) { stops.at(-1)!.back = t - stop.pressed; stop = null; }
      if (!stop) { stop = { at: p.pos.clone(), for: 0, pressed: -1 }; stops.push({ beat: st.name, still: true, back: -1 }); } stop.for += D; if (p.pos.distanceTo(stop.at) > 1e-9 || !lit(tut.beats(seen(0))?.[beats().indexOf(st)]?.light)) stops.at(-1)!.still = false; }
    const waits = o.patient !== undefined && ((!st && tut.time < DIPS[1] && !stop) || (st && stop!.for < o.patient));
    // and one with a best part of its moment waits for that
    for (const [j, when] of due.splice(0)) if (t < when || waits || (o.patient !== undefined && beats()[j]!.best && tut.beats(seen(0))?.[j]?.light === "open")) due.push([j, when]); else if (lit(tut.beats(seen(0))?.[j]?.light)) { const k = beats()[j]!.keys[0]!; i.tap(k); ups.push([k, t + 0.05]); if (stop && stop.pressed < 0) stop.pressed = t; }
    if (stop && stop.pressed >= 0 && !st && tut.time > 0.5) { stops.at(-1)!.back = t - stop.pressed; stop = null; }
    for (const [a, when] of ups.splice(0)) if (t >= when) i.up(a); else ups.push([a, when]);
    for (const a of tut.keys) if (i.hit.has(a)) tut.press(a, seen(0));
    const dt = D * tut.time; p.update(dt, i as unknown as Input, 0, 1); tut.tick(seen(dt), D); slowest = Math.min(slowest, tut.time); if (tut.note && notes.at(-1) !== tut.note.say) notes.push(tut.note.say);
    for (const st of tut.stages ?? []) if (st.done && !stages.includes(st.name)) stages.push(st.name);
    // time may still be easing back up just after a moment, but never slows down outside one
    const now = soon(); if (now) near = t; if (now && !inside) lows.push(1); if (now) lows[lows.length - 1] = Math.min(lows.at(-1)!, tut.time); inside = now;
    if (tut.time < 0.97 && t - near > 0.3) stray++;
  }
  for (let s = 0; s < CHEER + 1; s += D) tut.tick(seen(D * tut.time), D);
  return { done: done.has(id), slowest, atPass, after: tut.time, notes, start, stray, lows, stages, stops };
}
/** Seconds from a key lighting to a person pressing it. */
const REACT = 0.12;
/** Hops whenever you've been on the ground a moment. */
/** Wall to wall as the lesson says: looking across at the far wall, and on the ground away from the near one, stepping back to it. */
const across = ({ i, p }: { i: Pad; p: Player }) => { if (p.move.at === "ground") p.yaw = 0; if (p.move.at === "ground" && Math.abs(p.pos.z - STANDS.shaft.at[2]) > 0.15) i.down.add("back"); else i.up("back"); };
const hopper = () => { let down = 0; return (i: Pad, p: Player) => { down = p.move.at === "ground" ? down + D : 0; if (down > 0.25) { i.tap("jump"); down = 0; } else i.up("jump"); }; };

describe("a sequence lesson, followed by its lights, is done once with slow motion at each key's moment and then at full speed", () => {
  const expectCoached = (r: ReturnType<typeof coached>) => {
    expect(r.done).toBe(true); expect(r.notes).toContain("That's it. Now once more at full speed."); expect(r.notes.filter((n) => n.startsWith("Too"))).toEqual([]);
    // full speed to start with, a dip into slow motion as a key's moment comes and only then, and full speed for the go that counts
    expect(r.start).toBe(1); expect(r.slowest).toBeLessThan(0.65); expect(r.stray).toBe(0); expect(r.atPass).toBeGreaterThan(0.97); expect(r.after).toBeGreaterThan(0.98);
  };
  test("jump out of a slide", () => expectCoached(coached("hop", ({ i }) => run(i))));
  test("slide super jump, the hop out of a slide and the dive at the top first", () => { const h = hopper(); const r = coached("slidesuper", ({ i, p }) => { run(i); h(i, p); }); expectCoached(r); expect(r.stages).toEqual(["Jump from a slide", "Dive at the top", "Together", "Full speed"]); });
  test("super jump", () => { const h = hopper(); expectCoached(coached("super", ({ i, p }) => { run(i); h(i, p); })); });
  test("carve, left first, then both ways, then past the mark", () => {
    // left on one jump, right on the next, the mouse turning the same way as the key
    const h = hopper(); let n = 0; const r = coached("carve", ({ i, p, log, tut }) => {
      n += log.splice(0).filter((e) => e === "jump").length; const key = tut.drill === 0 || n % 2 ? "left" : "right";
      if (p.move.at === "air") { i.down.delete("forward"); i.down.add(key); i.up("jump"); p.yaw += (key === "left" ? 1.4 : -1.4) * D * tut.look; return; }
      // back on the ground, look down the lane again, as you would
      run(i); i.down.delete("left"); i.down.delete("right"); h(i, p); p.yaw += (STANDS.field.yaw - p.yaw) * 0.2;
    }); expectCoached(r); expect(r.stages).toEqual(["Left", "Both ways", "Past the mark", "Full speed"]);
  });
  test("off the wall", () => { expectCoached(coached("walljump", ({ i, p }) => { run(i); if (p.pos.x > ALLEY.x0 + 1) i.down.add("right"); if (p.move.at === "ground" && p.pos.x > ALLEY.x0 + 3) i.tap("jump"); else if (p.move.at === "ground") i.up("jump"); }, { secs: 20 })); });
  test("double jump", () => { const h = hopper(); expectCoached(coached("double", ({ i, p }) => { i.down.add("forward"); h(i, p); })); });
  test("wall to wall, a stage at a time, with each wall's dip smaller than the last until there's none", () => {
    // jump from the ring by the wall, then nothing but the lit key: no move keys, no turning
    // looking across at the far wall, as the lesson says; on the ground away from the near wall, step back to it until its jump lights, then let go
    const r = coached("climb", across, { secs: 30 });
    expectCoached(r); expect(r.stages).toEqual(["Across", "And back", "On top"]);
    // the first wall slows time most, the next less, and from then on not at all
    for (let k = 1; k < DIPS.length + 1; k++) expect(r.lows[k]!).toBeGreaterThan(r.lows[k - 1]! + 0.1);
    expect(r.lows[0]).toBeLessThan(DIPS[1]); expect(Math.min(...r.lows.slice(DIPS.length + 1, DIPS.length + 4))).toBeGreaterThan(0.97);
  });
  test("the first time, a key you tap slows time to a stop as its moment comes, the world waiting with it lit until you press it, then back up to full speed", () => {
    // a person who waits a second at each stop before pressing, and otherwise follows the lights as above
    const h = hopper();
    const cases: [string, Parameters<typeof coached>[1], string[]][] = [
      ["hop", ({ i }) => run(i), ["Get up", "Jump"]], ["super", ({ i, p }) => { run(i); h(i, p); }, ["Dive"]], ["slidesuper", ({ i, p, tut }) => { run(i); if (tut.part.name === "Dive at the top" || p.prone) h(i, p); }, ["Get up", "Jump", "Dive"]],
      ["walljump", ({ i, p }) => { run(i); if (p.pos.x > ALLEY.x0 + 1) i.down.add("right"); if (p.move.at === "ground" && p.pos.x > ALLEY.x0 + 3) i.tap("jump"); else if (p.move.at === "ground") i.up("jump"); }, ["Kick off"]], ["double", ({ i, p }) => { i.down.add("forward"); h(i, p); }, ["Again"]], ["climb", across, ["Kick off"]],
    ];
    for (const [id, hands, want] of cases) {
      const r = coached(id, hands, { secs: 40, patient: 1 });
      expect([id, r.done, r.notes.filter((n) => n.startsWith("Too"))]).toEqual([id, true, []]); expect([id, r.slowest]).toEqual([id, 0]);
      // each key once, the first time it comes, then dips that only slow
      expect([id, [...new Set(r.stops.map((x) => x.beat))].sort()]).toEqual([id, [...want].sort()]); expect([id, r.stops.length]).toEqual([id, want.length]);
      for (const x of r.stops) { expect([id, x.beat, x.still]).toEqual([id, x.beat, true]); expect(x.back).toBeGreaterThan(0); expect(x.back).toBeLessThan(0.15); }
    }
  });
  test("pressed too soon while time slows to a stop is still too early", () => {
    // the dive pressed a moment into the jump, before its moment, with time slowing for it
    const { t } = play("super"), p = new Player(world), i = pad(), notes: string[] = []; p.place(new THREE.Vector3(...t.stand.at), t.stand.yaw, 0); p.tireless = true;
    const seen = (dt: number): Seen => ({ p, held: (a) => i.down.has(a), ads: 0, dt }); p.onEvent = (e, power) => t.hear({ kind: "move", e, power }, seen(0));
    let pressed = false;
    for (let s = 0; s < 3 && !pressed; s += D) {
      run(i); if (at(s, 0.6)) i.tap("jump"); if (at(s, 0.63)) i.up("jump");
      if (p.move.at === "air" && t.time < 0.9 && t.time > 0) { i.tap("dive"); pressed = true; }
      for (const a of t.keys) if (i.hit.has(a)) t.press(a, seen(0));
      const dt = D * t.time; p.update(dt, i as unknown as Input, 0, 1); t.tick(seen(dt), D); for (const a of i.hit) i.take(a); if (t.note && notes.at(-1) !== t.note.say) notes.push(t.note.say);
    }
    expect(pressed).toBe(true); expect(notes[0]).toMatch(/^Too early/);
  });
  test("a lesson starts at full speed", () => {
    for (const l of LESSONS.filter((l) => l.beats)) { const t = new Tutorial([l]), p = new Player(world); p.place(new THREE.Vector3(...t.stand.at), t.stand.yaw, 0); const s: Seen = { p, held: () => false, ads: 0, dt: D }; for (let k = 0; k < 60; k++) { p.update(D, null, 0, 1); t.tick(s, D); } expect([l.id, t.time]).toEqual([l.id, 1]); }
  });
  test("plain and gun lessons stay at full speed", () => {
    for (const id of ["sprint", "slide", "dive", "ledge", "wallrun", "scope", "cancel", "cook"]) { const t = new Tutorial(runOf([id])), s: Seen = { p: new Player(world), held: () => false, ads: 0, dt: D }; for (let k = 0; k < 120; k++) t.tick(s, D); expect([id, t.time]).toEqual([id, 1]); }
  });
});

describe("a press out of time says which way it missed", () => {
  const go = (dive: number) => { const { t } = play("super"), p = new Player(world), i = pad(), stand = t.stand, notes: string[] = []; p.place(new THREE.Vector3(...stand.at), stand.yaw, 0); const seen = (dt: number): Seen => ({ p, held: (a) => i.down.has(a), ads: 0, dt }); p.onEvent = (e, power) => t.hear({ kind: "move", e, power }, seen(0));
    for (let s = 0; s < 2.5; s += D) { run(i); if (at(s, 0.6)) i.tap("jump"); if (at(s, 0.63)) i.up("jump"); if (at(s, 0.6 + dive)) i.tap("dive"); for (const a of t.keys) if (i.hit.has(a)) t.press(a, seen(0)); p.update(D, i as unknown as Input, 0, 1); t.tick(seen(D), D); for (const a of i.hit) i.take(a); if (t.note && notes.at(-1) !== t.note.say) notes.push(t.note.say); }
    return notes; };
  test("a dive soon after the jump is too early, and one after landing too late", () => {
    expect(go(0.03)[0]).toMatch(/^Too early/); expect(go(0.75)).toEqual(["No dive that time.", "Too late. Dive before you start to fall."]);
  });
  test("a dive in time says nothing but well done", () => { expect(go(0.17).some((n) => n.startsWith("Too"))).toBe(false); expect(go(0.17)).toContain("That's it. Now once more at full speed."); });
  test("a failed try says why", () => {
    const why = (id: string, press: Parameters<typeof attempt>[1], secs = 2.5) => { const l = lessonOf(id), said: string[] = [], judge = l.watch((w) => said.push(w)), p = new Player(world), i = pad(), stand = STANDS[l.at]; p.place(new THREE.Vector3(...stand.at), stand.yaw, 0); p.tireless = true; p.legs = l.flow ? "flow" : "classic"; const seen = (dt: number): Seen => ({ p, held: (a) => i.down.has(a), ads: 0, dt }); p.onEvent = (e, power) => judge.hear?.({ kind: "move", e, power }, seen(0)); for (let t = 0; t < secs; t += D) { press({ p, i, t, log: [] }); p.update(D, i as unknown as Input, 0, 1); judge.tick?.(seen(D)); } return said; };
    expect(why("hop", ({ i, t }) => { run(i); if (at(t, 0.8)) i.tap("jump"); if (at(t, 0.85)) i.up("jump"); })[0]).toBe("Too slow to keep. Slide, get up while it's fast, and jump at once.");
    expect(why("super", ({ i, t }) => { run(i); if (at(t, 0.8)) i.tap("jump"); if (at(t, 0.85)) i.up("jump"); })[0]).toBe("No dive that time.");
    expect(why("climb", ({ i, p, t }) => { i.up("jump"); i.down.add("forward"); if (at(t, 0.2) || (t > 0.3 && p.could("kick") && !(p.move.at === "air" && p.move.since < 0.1))) i.tap("jump"); })).toEqual(["Let go of the move keys."]);
    expect(why("slidesuper", ({ i, t }) => { run(i); if (at(t, 0.8)) i.tap("jump"); if (at(t, 0.83)) i.up("jump"); if (at(t, 0.97)) i.tap("dive"); })[0]).toBe("Get up out of a slide and jump while you're still fast.");
  });
  test("wall to wall counts the marks you climb past and ticks its stages off on the card", () => {
    const { t } = play("climb"), p = new Player(world), s: Seen = { p, held: () => false, ads: 0, dt: D }, hear = (e: "walljump" | "land") => t.hear({ kind: "move", e, power: 1 }, s), ticked = () => t.stages?.filter((x) => x.done).map((x) => x.name);
    expect(t.progress).toEqual({ n: 0, of: SHAFT.marks.length, what: "marks up" }); expect(ticked()).toEqual([]);
    hear("walljump"); p.pos.y = SHAFT.marks[0] + 0.1; t.tick(s, D); expect(t.progress?.n).toBe(1); hear("walljump"); expect(ticked()).toEqual(["Across"]);
    // a drop starts the climb again, but a stage once ticked stays ticked
    hear("land"); p.pos.y = 0; expect(t.progress?.n).toBe(0); expect(t.note?.say).toBe("You dropped. Tap as each wall lights."); expect(ticked()).toEqual(["Across"]); expect(t.goes).toEqual({ n: 1, of: 2 });
  });
  test("its words have no numbers in them", () => {
    for (const l of LESSONS) for (const b of l.beats ?? []) expect(b.name + (b.tips?.early ?? "") + (b.tips?.late ?? "")).not.toMatch(/\d/);
  });
});

/** A lesson as the game runs it, at full speed, pressing only what `hands` says: the notes it showed, the drill it got to, the gauges it drew, and the speed and goal each time a drill or the lesson was passed. */
function drive(id: string, hands: (q: { p: Player; i: Pad; t: number; tut: Tutorial }) => void, secs = 6) {
  const { t: tut, done } = play(id), p = new Player(world), i = pad(), notes: string[] = [], meters: Meter[] = [], passes: { part: string; speed: number; goal: number | null }[] = [];
  p.place(new THREE.Vector3(...tut.stand.at), tut.stand.yaw, 0); p.legs = tut.legs ?? "classic"; p.tireless = true;
  // the part you were on and its goal, as of the start of the frame it was passed in
  let was = { part: tut.part.name, goal: tut.goal };
  const seen = (dt: number): Seen => ({ p, held: (a) => i.down.has(a), ads: 0, dt }), passed = () => passes.push({ part: was.part, speed: p.speed, goal: was.goal?.at(p) ?? null });
  p.onEvent = (e, power) => tut.hear({ kind: "move", e, power }, seen(0)); tut.onTry = passed; tut.onPass = (l) => { passed(); done.add(l.id); };
  for (let t = 0; t < secs && !done.has(id); t += D) {
    was = { part: tut.part.name, goal: tut.goal }; hands({ p, i, t, tut }); for (const a of tut.keys) if (i.hit.has(a)) tut.press(a, seen(0));
    p.update(D, i as unknown as Input, 0, 1); tut.tick(seen(D), D); tut.time = 1;
    if (tut.note && notes.at(-1) !== tut.note.say) notes.push(tut.note.say); const m = tut.meter; if (m) meters.push(m);
  }
  return { done: done.has(id), drill: tut.drill, notes, meters, passes, tut };
}

describe("a hard move is taught a part at a time, with what's hard shown as you do it", () => {
  /** sprint, jump once, and from then on slide `when` seconds into every hop, if `when` isn't null, and press jump just before each landing. With `late`, jump is pressed again once you've been down a moment, and with `held`, it's held down through the landing instead of pressed. */
  const hops = (when: number | null, how: "early" | "late" | "held" = "early") => { let down = 0; return ({ i, p, t }: { i: Pad; p: Player; t: number }) => {
    run(i); down = p.move.at === "air" ? 0 : down + D;
    if (at(t, 0.6) || (how === "late" && t > 0.6 && down > 0.2)) { i.tap("jump"); down = 0; }
    else if (t > 0.6 && how === "held") i.down.add("jump");
    else if (t > 0.6 && how === "early" && p.move.at === "air" && p.vel.y < 0 && p.landsWithin(0.08)) i.tap("jump");
    else if (t > 0.65) i.up("jump");
    if (when !== null && p.move.at === "air" && !p.sliding && p.move.since >= when) i.tap("slide");
  }; };
  test("once you've stopped, the card says how to start again instead of what went wrong", () => {
    // a slide in the air, then let go of everything and stand
    const r = drive("chain", ({ i, p, t }) => { if (t < 2) hops(0.15, "late")({ i, p, t }); else for (const a of [...i.down]) i.up(a); }, 5);
    expect(r.notes.at(-1)).toBe("Sprint, then jump."); expect(r.tut.idle).toBe(true);
  });
  test("the speed a part asks you to beat is the speed you pass it at", () => {
    for (const id of ["hop", "slidesuper"]) {
      const r = drive(id, slider(id === "slidesuper"), 10);
      expect([id, r.done]).toEqual([id, true]); for (const x of r.passes) if (x.goal !== null) expect([id, x.part, x.speed >= x.goal - 1e-6]).toEqual([id, x.part, true]);
    }
  });
  test("the super jump's gauge climbs to the gold as the jump slows, and holds where you dived", () => {
    const r = drive("super", ({ i, p, t }) => { run(i); if (at(t, 0.6)) i.tap("jump"); if (at(t, 0.63)) i.up("jump"); if (p.move.at === "air" && !p.move.dived && p.move.since > 0.1 && p.vel.y < 0.1 * 14) i.tap("dive"); }, 2).meters;
    const rise = r.filter((m): m is Extract<Meter, { kind: "rise" }> => m.kind === "rise"), before = rise.filter((m) => !m.pressed);
    expect(before.length).toBeGreaterThan(5); for (let k = 1; k < before.length; k++) expect(before[k]!.at).toBeLessThanOrEqual(before[k - 1]!.at + 1e-6);
    expect(rise.some((m) => m.pressed && m.good && m.at <= m.best)).toBe(true);
  });
  test("every lesson with a recording of the move has it, and its keys are ones the lesson uses", () => {
    for (const l of LESSONS.filter((l) => l.demo)) {
      const keys = JSON.parse(readFileSync(`public/lessons/${l.demo}.demo.json`, "utf8")) as { a: string; from: number; to: number }[], uses = new Set([...(l.beats ?? []), ...(l.drills ?? []).flatMap((d) => d.beats ?? [])].flatMap((b) => b.keys));
      expect(statSync(`public/lessons/${l.demo}.demo.webm`).size).toBeGreaterThan(5000);
      expect([l.id, keys.filter((k) => !uses.has(k.a as Action) && !["forward", "sprint", "look-left", "look-right"].includes(k.a)).map((k) => k.a)]).toEqual([l.id, []]);
      expect(keys.some((k) => uses.has(k.a as Action))).toBe(true);
    }
  });
});
/** Slides and hops out of it, and with `dive` dives at the top too; or for the plain super jump part, jumps from a run and dives. */
const slider = (dive: boolean) => { let t0 = -9; return ({ i, p, t, tut }: { i: Pad; p: Player; t: number; tut: Tutorial }) => {
  // a super jump stacks speed, so after a flat landing it waits out the skid, as anyone starting again would, before it gets up
  if (p.prone && p.speed > 0.5) { for (const a of [...i.down]) i.up(a); return; }
  run(i); const plain = tut.part.name === "Dive at the top";
  // up out of the slide with jump, and straight on with another, while it's still faster than a sprint
  if (p.move.at === "ground" && !plain && p.speed > 7.7) i.tap("jump");
  else if (p.move.at === "ground" && t - t0 > 0.5) { t0 = t; if (plain) i.tap("jump"); else i.tap("slide"); }
  if (p.move.at === "slide" && p.move.since > 0.1) i.tap("jump"); else if (p.move.at !== "ground") i.up("jump");
  if (dive && p.move.at === "air" && !p.move.dived && p.move.since > 0.1 && p.vel.y < 1.4) i.tap("dive");
}; };

describe("the gun lessons listen for what your hands do", () => {
  const judge = (id: string, cues: Cue[], ads = 0) => { const { t, done } = play(id), seen: Seen = { p: new Player(world), held: () => false, ads, dt: D }; for (const c of cues) t.hear(c, seen); return done.has(id); };
  test("zooming counts only through the scope", () => { expect(judge("scope", [{ kind: "zoom" }], 1)).toBe(true); expect(judge("scope", [{ kind: "shot", scoped: true }], 1)).toBe(false); });
  test("each drop lesson wants a hit with its own gun", () => {
    expect(judge("flat", [{ kind: "hit", walls: 0, gun: "Intervention" }])).toBe(true); expect(judge("flat", [{ kind: "hit", walls: 0, gun: "Sharps 1874" }])).toBe(false);
    expect(judge("drop", [{ kind: "hit", walls: 0, gun: "Sharps 1874" }])).toBe(true); expect(judge("drop", [{ kind: "hit", walls: 0, gun: "Intervention" }])).toBe(false);
  });
  /** The bolt as you'd play it: each entry is a shot, or how far into the scope you are for a frame, with `aimed` whether you're still holding to aim. */
  const bolt = (...go: (Cue | { ads: number; aimed?: boolean })[]) => {
    const { t, done } = play("bolt"), p = new Player(world), steps: string[] = [];
    for (const g of go) { const s: Seen = { p, held: () => false, ads: "ads" in g ? g.ads : 1, aimed: "ads" in g ? (g.aimed ?? true) : true, dt: D }; if ("kind" in g) t.hear(g, s); else t.tick(s, D); steps.push(t.beats(s)?.map((b) => b.light).join(",") ?? "done"); }
    return { done: done.has("bolt"), steps, note: t.note?.say };
  };
  const shot: Cue = { kind: "shot", scoped: true }, out = { ads: 0.1 }, back = { ads: 1 };
  test("the bolt is a shot through the scope, back in it without letting go, and another", () => {
    const r = bolt(back, shot, out, back, shot);
    expect(r.done).toBe(true);
    // the card ticks off "Shot one", waits on "Back in the scope", then lights "Shot two"
    expect(r.steps.slice(0, 4)).toEqual(["open,next,next", "done,wait,next", "done,wait,next", "done,done,open"]);
  });
  test("letting go between shots, or a shot from the hip, starts it again and says so", () => {
    const go = bolt(back, shot, { ads: 0.1, aimed: false }, back, shot); expect(go.done).toBe(false); expect(go.note).toBe("You let go. Keep holding it.");
    const hip = bolt(back, shot, out, back, { kind: "shot", scoped: false }, shot); expect(hip.done).toBe(false);
    // two shots without dropping out and coming back aren't the bolt
    expect(bolt(back, shot, shot).done).toBe(false);
  });
  test("a reload cut short counts, and so does a hit through a wall, and a cooked grenade", () => {
    expect(judge("cancel", [{ kind: "cancel" }])).toBe(true); expect(judge("cancel", [{ kind: "shot", scoped: false }])).toBe(false);
    expect(judge("wall", [{ kind: "hit", walls: 1, gun: "Intervention" }])).toBe(true); expect(judge("wall", [{ kind: "hit", walls: 0, gun: "Intervention" }])).toBe(false);
    expect(judge("cook", [{ kind: "throw", cooked: 1.05 }])).toBe(true); expect(judge("cook", [{ kind: "throw", cooked: 0.6 }])).toBe(false);
  });
});

describe("a run is a list of lessons, played back to back", () => {
  const seen = (dt = D): Seen => ({ p: new Player(world), held: () => false, ads: 0, dt });
  const cheer = (t: Tutorial) => { for (let s = 0; s < CHEER + 0.1; s += D) t.tick(seen(), D); };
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
    expect(LESSONS.filter((l) => l.flow).map((l) => l.at)).toEqual(["alley", "alley", "alley", "shaft"]);
  });
  test("its words name the player's own keys and no number a rebalance would change", () => {
    for (const l of LESSONS) { const say = l.say((a) => `<kbd>${a}</kbd>`); expect(say + l.blurb + l.name).not.toMatch(/\d/); expect(say.length).toBeLessThan(220); for (const m of say.matchAll(/<kbd>(\w+)<\/kbd>/g)) expect(["forward", "back", "left", "right", "jump", "sprint", "slide", "dive", "reload", "secondary", "ads", "nade", "fire"]).toContain(m[1]!); }
  });
});

describe("every lesson hands you its own gun", () => {
  test("bullet drop then the bolt: the Sharps, then the Intervention, though both are on the range", () => {
    const { t } = play("drop", "bolt"), settings = loadSettings(), held = () => outfit(lend(settings, t.gun)).guns[0].gun.id, seen: Seen = { p: new Player(world), held: () => false, ads: 0, dt: D }, went: [string, boolean, string][] = [];
    t.onGo = (l, move) => went.push([l.id, move, held()]);
    expect(held()).toBe("sharps");
    t.hear({ kind: "hit", walls: 0, gun: "Sharps 1874" }, seen); for (let s = 0; s < CHEER + 0.1; s += D) t.tick(seen, D);
    expect(went).toEqual([["bolt", false, "intervention"]]);
  });
  test("a lesson that lends nothing leaves you your own", () => { const s = loadSettings(); expect(lend(s, null)).toBe(s); });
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
