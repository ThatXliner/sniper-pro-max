import { beforeAll, describe, expect, test } from "bun:test";
import * as THREE from "three";
import type { Action, Input } from "../src/engine/input";
import { Collision } from "../src/engine/world";
import { JUMP, Player } from "../src/game/player";
import { Cadence, CHEER, LESSONS, runOf, Tutorial, under, type Lesson, type Light, type Meter, type Seen } from "../src/game/tutorial";
import yard from "../src/world/maps/yard";
import { ALLEY, LEDGE, STANDS, WINDOW } from "../src/world/maps/yard/layout";
import { Lettered } from "./lettered";

/*
 * The tutorial under Core physics. Every movement lesson is played whole, as the game runs it, by hands a person could have:
 * each key goes down for PRESS and comes back up, and a key pressed for a landing goes down LEAD before you touch.
 */
const D = 1 / 60, PRESS = 0.08, LEAD = 0.08, /** seconds from a key lighting to a person pressing it */ REACT = 0.12;
let world: Collision;
beforeAll(() => { world = new Collision(new Lettered(yard.build).soup); });

/** Keys as a person presses them: `tap` puts one down for PRESS seconds of real time. */
const pad = () => {
  const down = new Set<Action>(), hit = new Set<Action>(), ups = new Map<Action, number>();
  return { down, hit, take: (a: Action) => hit.delete(a), axis: (n: Action, p: Action) => (down.has(p) ? 1 : 0) - (down.has(n) ? 1 : 0),
    tap(a: Action) { if (ups.has(a)) return; hit.add(a); down.add(a); ups.set(a, PRESS); },
    up(a: Action) { down.delete(a); ups.delete(a); },
    /** real time passing, letting go of taps that are over */ pass(dt: number) { for (const [a, left] of ups) if (left - dt <= 1e-9) { ups.delete(a); down.delete(a); } else ups.set(a, left - dt); } };
};
type Pad = ReturnType<typeof pad>;
const core = (id: string) => under(LESSONS.find((l) => l.id === id)!, "core");
const run = (i: Pad) => i.down.add("forward").add("sprint");
/** About to touch down, by LEAD: what a person sees coming and presses for. */
const landing = (p: Player) => p.move.at === "air" && p.vel.y < 0 && p.landsWithin(LEAD);
type Hands = (q: { p: Player; i: Pad; t: number; tut: Tutorial }) => void;

/** A run of lessons as the game plays it under Core: every frame is D of real time, slowed by the tutorial's pace. What it said, the stages it ticked, how slow time got, and the lessons done. */
function drive(ids: string[], hands: Hands, secs = 20) {
  const tut = new Tutorial(runOf(ids), "core"), done: string[] = [], p = new Player(world), i = pad(), notes: string[] = [], stages: string[] = [], meters: Meter[] = [], stops: string[] = [];
  const put = () => { p.place(new THREE.Vector3(...tut.stand.at), tut.stand.yaw, 0); p.legs = tut.legs ?? "classic"; };
  p.physics = tut.physics; p.tireless = true; put(); let slowest = 1, stopped = 0;
  const seen = (dt: number): Seen => ({ p, held: (a) => i.down.has(a), ads: 0, dt });
  p.onEvent = (e, power) => tut.hear({ kind: "move", e, power }, seen(0));
  tut.onGo = (_, move) => { if (move) put(); }; tut.onPass = (l) => done.push(l.id);
  for (let t = 0; t < secs && !tut.over; t += D) {
    if (tut.passed) { tut.tick(seen(D), D); continue; }
    hands({ p, i, t, tut });
    // time stopped on a key: whatever the hands were waiting for, nothing moves until a person presses it, a reaction after it stops
    const st = tut.stopped; stopped = st ? stopped + D : 0; if (st && stopped >= REACT) i.tap(st.keys[0]!); if (st && stopped === D) stops.push(st.name);
    for (const a of tut.keys) if (i.hit.has(a)) tut.press(a, seen(0));
    const dt = D * tut.time; p.update(dt, i as unknown as Input, 0, 1); i.pass(D); tut.tick(seen(dt), D); slowest = Math.min(slowest, tut.time);
    if (tut.note && notes.at(-1) !== tut.note.say) notes.push(tut.note.say); for (const st of tut.stages ?? []) if (st.done && !stages.includes(st.name)) stages.push(st.name);
    const m = tut.meter; if (m) meters.push(m);
  }
  for (let s = 0; s < CHEER + 0.1; s += D) tut.tick(seen(D), D);
  return { done, notes, stages, slowest, meters, tut, stops };
}

/** `hands` that leave `keys` alone, as a person waiting for the lights would, until time's stopped on each the first time: then they're pressed a reaction after it stops. */
const waiting = (hands: Hands, keys: (q: Parameters<Hands>[0]) => readonly Action[]): Hands => { const seen = new Set<Action>(); return (q) => {
  hands(q); const st = q.tut.stopped; if (st) for (const a of st.keys) seen.add(a);
  for (const a of keys(q)) if (!seen.has(a) && q.i.hit.has(a)) { q.i.up(a); q.i.hit.delete(a); }
}; };
/** Slides whenever you're running on the ground, and jumps out of it a moment in. */
const slideJump = (q: { p: Player; i: Pad }) => { const { p, i } = q; run(i); if (p.move.at === "ground" && p.could("slide")) i.tap("slide"); if (p.move.at === "slide" && p.move.since > 0.12) i.tap("jump"); };
/** The PF chain in its rhythm, as the card says it: jump, slide a moment after, sprint let go in the air and pressed once you're down in the slide, then run RUN seconds and go again. `skip` leaves a step out. */
const RUN = 0.6;
const pf = (skip: "" | "slide" | "letGo" | "sprint" | "jump" = ""): Hands => { let ran = 0; return ({ p, i }) => {
  i.down.add("forward");
  if (p.move.at === "air") { ran = 0; if (skip !== "letGo") i.up("sprint"); if (skip !== "slide" && !p.sliding && !p.move.dived && p.move.since > 0.05) i.tap("slide"); }
  else if (p.move.at === "slide") { if (skip === "sprint") { if (p.move.since > 0.1) i.tap("jump"); } else if (skip !== "letGo") i.tap("sprint"); }
  else { i.down.add("sprint"); ran += D; if (skip === "jump") { i.up("jump"); i.down.add("jump"); } else if (p.speed > 6 && (p.speed < 8 || ran >= RUN)) i.tap("jump"); }
}; };
/** Jumps from a run, and dives at the top, where the gauge is gold. Landed flat, it taps sprint to get up. */
const superJump = (slide: boolean) => ({ p, i, tut }: { p: Player; i: Pad; t: number; tut: Tutorial }) => {
  run(i); const plain = !slide || tut.part.name === "Dive at the top";
  if (p.prone && p.grounded) i.tap("sprint");
  if (p.move.at === "ground" && (plain ? p.speed > 6 : p.could("slide"))) i.tap(plain ? "jump" : "slide");
  if (p.move.at === "slide" && p.move.since > 0.12) i.tap("jump");
  if (p.move.at === "air" && !p.move.dived && p.move.since > 0.1 && Math.abs(p.vel.y) < 0.1 * JUMP) i.tap("dive");
};
/** Air strafes the way the card says: a sprint jump, then only the strafe key, the mouse turning that way at `rate`. Back on the ground, it faces the field and runs straight before jumping again, as a jump with the run still swinging off to one side loses speed to the turn. Left in the first drill, then a side a jump, and for the whole move left, circling, a hop as you land to keep going until the speedometer's past the mark. */
const strafer = (rate = 1.5) => { let n = 0, since = -1, ground = 0; return ({ p, i, tut }: { p: Player; i: Pad; t: number; tut: Tutorial }) => {
  const m = p.move; if (m.at === "air" && (since < 0 || m.since < since)) n++; since = m.at === "air" ? m.since : -1;
  const key = tut.drill !== 1 || n % 2 ? "left" : "right";
  if (m.at === "air") { ground = 0; i.down.delete("forward"); i.down.delete("sprint"); i.down.add(key); i.down.delete(key === "left" ? "right" : "left"); p.yaw += (key === "left" ? rate : -rate) * D * tut.look; if (landing(p) && tut.drill >= 2 && p.speed < (tut.goal?.at(p) ?? 0)) i.tap("jump"); return; }
  i.down.delete("left"); i.down.delete("right"); run(i); p.yaw += (STANDS.field.yaw - p.yaw) * 0.2; ground += D; const along = Math.atan2(-p.vel.x, -p.vel.z) - p.yaw; if (ground > 0.3 && Math.abs(STANDS.field.yaw - p.yaw) < 0.05 && Math.abs(Math.atan2(Math.sin(along), Math.cos(along))) < 0.05 && p.speed > 6.5 && p.speed < 7.4) i.tap("jump");
}; };
/** On Flow legs, into the alley wall on your right. */
const alley = (i: Pad, p: Player) => { run(i); if (p.pos.x > ALLEY.x0 + 1) i.down.add("right"); if (p.move.at === "ground" && p.pos.x > ALLEY.x0 + 3) i.tap("jump"); };

const HANDS: Record<string, Hands> = {
  sprint: ({ i }) => run(i),
  slide: ({ i, t }) => { run(i); if (t > 0.8) i.tap("slide"); },
  hop: slideJump,
  dive: ({ i, p }) => { run(i); if (p.move.at === "ground" && p.speed > 6) i.tap("dive"); },
  ledge: ({ i, p }) => { run(i); if (LEDGE.face - p.pos.z > -1.9) i.tap("jump"); },
  window: ({ i, p }) => { i.down.add("forward"); if (p.pos.z - WINDOW.z < 1.2) i.tap("jump"); },
  chain: pf(),
  carve: strafer(),
  super: superJump(false),
  slidesuper: superJump(true),
  wallrun: ({ i, p }) => alley(i, p),
  walljump: ({ i, p }) => { alley(i, p); if (p.move.at === "wall" && p.move.since > 0.3) i.tap("jump"); },
  double: ({ i, p }) => { i.down.add("forward"); if (p.move.at === "ground") i.tap("jump"); if (p.move.at === "air" && p.move.since > 0.2 && p.vel.y < 4) i.tap("jump"); },
  // looking across at the far wall, as the lesson says, with the near wall behind; no move keys and no turning: jump, then tap a person's reaction after each kick lights; on the ground away from the wall, step back to it
  climb: (() => { let lit = -1; return ({ i, p, t }) => {
    if (p.move.at === "ground") p.yaw = 0;
    const away = Math.abs(p.pos.z - STANDS.shaft.at[2]) > 0.15; if (p.move.at === "ground" && away) i.down.add("back"); else i.down.delete("back"); if (p.move.at === "ground" && !away && t > 0.2) i.tap("jump");
    const can = p.could("kick") && !(p.move.at === "air" && p.move.since < 0.1); if (!can) lit = -1; else if (lit < 0) lit = t; else if (t - lit >= REACT) { i.tap("jump"); lit = -1; }
  }; })(),
};

describe("under Core, every movement lesson is done by a person's hands, drills, slow motion and all", () => {
  const movement = LESSONS.filter((l) => l.group === "Movement");
  test("there are hands for each", () => expect(movement.map((l) => l.id).filter((id) => !HANDS[id])).toEqual([]));
  for (const l of movement) test(l.id, () => {
    const r = drive([l.id], HANDS[l.id]!, l.id === "climb" ? 40 : 25);
    expect([l.id, r.done, r.notes.filter((n) => n.startsWith("Too"))]).toEqual([l.id, [l.id], []]);
    if (l.beats) expect([l.id, r.slowest < 0.65]).toEqual([l.id, true]);
  });
  test("the slide hop is coming up running out of a slide landing, then the chain, then the chain at full speed", () => {
    expect(drive(["chain"], HANDS.chain!).stages).toEqual(["Come up running", "Chain", "Full speed"]);
  });
  test("the slide hop's timed presses stop time the first time: the slide straight after the jump as well as the sprint as you land", () => {
    // left alone, the hands would tap slide and sprint as the lights say; time stops on each before they get to
    const r = drive(["chain"], waiting(pf(), () => ["slide", "sprint"]), 6); expect(r.stops.slice(0, 2)).toEqual(["Straight after", "As you land"]); expect(r.slowest).toBe(0);
  });
  test("the carve stops time for the landing jump and never for the turn", () => {
    // turning gently enough to need a hop to pass the mark, left to the lights; the jump from a run isn't timed, so it never waits
    const r = drive(["carve"], waiting(strafer(0.8), ({ p }) => (p.move.at === "air" ? ["jump"] : []))); expect(r.done).toEqual(["carve"]); expect(r.stops).toEqual(["Jump"]); expect(r.slowest).toBe(0);
  });
  test("carving is left, then both ways, then past the mark", () => expect(drive(["carve"], HANDS.carve!).stages).toEqual(["Left", "Both ways", "Past the mark", "Full speed"]));
  test("time stays slowed for the whole turn, the strafe key held or not, and the mouse slows with it, so the same hand turns you as fast as at full speed", () => {
    // a hand turning a radian and a half a second of real time, slowed by the game as it slows the mouse
    const lows: number[] = [], turns: number[] = [];
    const r = drive(["carve"], (q) => {
      const { p, tut } = q, up = p.move.at === "air" && p.move.since > 0.05 && tut.drill === 0, yaw = p.yaw;
      HANDS.carve!(q);
      // this frame's game time is D of real time slowed by the tutorial's pace
      if (up) { lows.push(tut.time); expect(tut.look).toBe(tut.time); if (tut.time < 0.9) turns.push(Math.abs(p.yaw - yaw) / (D * tut.time)); }
    });
    expect(r.done).toEqual(["carve"]);
    // slowed from the jump to the landing, not just until the key went down
    expect(Math.max(...lows.slice(10))).toBeLessThan(0.65);
    // in game time the turn is the hand's
    expect(turns.length).toBeGreaterThan(10); for (const w of turns) expect(w).toBeCloseTo(1.5, 5);
  });
  test("at full speed the mouse is as it always is", () => { const t = new Tutorial(runOf(["carve"]), "core"); expect(t.look).toBe(1); });
  test("the whole move lights jump and slows time as each landing comes, and a hop there carries the turn on, the gauge still showing the speed gained since the jump that started it", () => {
    // turning too gently to pass the mark in one jump, so it takes a hop or two
    const gentle = strafer(0.8), lights: Light[] = [], slowed: number[] = [], starts: number[] = []; let hops = 0;
    const r = drive(["carve"], (q) => {
      const { p, tut } = q, whole = tut.drill === 2 && tut.goes?.n === 1, s: Seen = { p, held: (a) => q.i.down.has(a), ads: 0, dt: 0 };
      // the jump's own slow motion, not the turn's still easing off
      if (whole && p.move.at === "air" && p.vel.y < 0 && p.landsWithin(0.2)) { const l = tut.beats(s)![2]!.light; lights.push(l); if (lit(l)) slowed.push(tut.time); }
      // what the gauge says it's added, taken off your speed, is your speed when the go began: the same all the way through a go, hops and all
      const m = tut.meter; if (whole && m?.kind === "turn" && p.move.at === "air") starts.push(p.speed - m.gain);
      if (whole && landing(p) && p.speed < (tut.goal?.at(p) ?? 0)) hops++;
      gentle(q);
    });
    expect(r.done).toEqual(["carve"]); expect(r.notes.filter((n) => n.startsWith("Too"))).toEqual([]);
    expect(hops).toBeGreaterThan(0);
    expect(lights.some(lit)).toBe(true); expect(slowed[0]).toBeLessThan(0.65);
    expect(core("carve").beats!.map((b) => b.name)).toEqual(["Jump", "Turn", "Jump"]);
    expect(Math.max(...starts) - Math.min(...starts)).toBeLessThan(1e-9);
  });
});

describe("under Core, the lessons teach Core's moves", () => {
  test("a run under Core gets Core's lessons and a run under Current today's", () => {
    expect(new Tutorial(runOf(["chain"])).part.name).toBe("Come up running"); expect(new Tutorial(runOf(["chain"]), "current").part.name).toBe("Push");
    expect(new Tutorial(runOf(["chain"])).physics).toBe("core");
  });
  test("no Core lesson asks for a push or held jump", () => {
    for (const l of LESSONS.map((x) => under(x, "core"))) for (const part of [l, ...(l.drills ?? [])]) {
      const say = part.say((a) => `<kbd>${a}</kbd>`); expect([l.id, /push|keep <kbd>jump<\/kbd> held|hold <kbd>jump<\/kbd> down/i.test(say)]).toEqual([l.id, false]);
      for (const b of part.beats ?? []) expect([l.id, b.name]).not.toEqual([l.id, "Push"]);
    }
  });
  test("the slide hop's recording is of Current's move, so Core doesn't show it, and wall to wall has a recording of its own under Core", () => { expect(core("chain").demo).toBeUndefined(); expect(core("carve").demo).toBe("carve"); expect(core("climb").demo).toBe("climb.core"); });
  test("its words name the player's own keys and no number a rebalance would change", () => {
    for (const l of LESSONS.map((x) => under(x, "core"))) for (const part of [l, ...(l.drills ?? [])]) {
      const say = part.say((a) => `<kbd>${a}</kbd>`); expect(say + l.blurb + l.name).not.toMatch(/\d/); expect([l.id, part.name, say.length < 220]).toEqual([l.id, part.name, true]);
      for (const b of part.beats ?? []) expect(b.name + (b.tips?.early ?? "") + (b.tips?.late ?? "")).not.toMatch(/\d/);
    }
  });
  test("could() follows Core: a push in the air is a tuck, and a jump just before landing is a hop, not a double jump", () => {
    const p = new Player(world); p.physics = "core"; p.legs = "flow"; p.tireless = true; p.place(new THREE.Vector3(...STANDS.field.at), STANDS.field.yaw, 0);
    const i = pad(); run(i); for (let k = 0; k < 60; k++) p.update(D, i as unknown as Input, 0, 1);
    i.tap("jump"); let pushable = false, doubled = 0, hopNear = 0;
    for (let k = 0; k < 40; k++) { if (p.could("push")) pushable = true; if (p.move.at === "air" && p.landsWithin(0.1)) { if (p.could("double")) doubled++; if (p.could("hop")) hopNear++; } p.update(D, i as unknown as Input, 0, 1); i.pass(D); }
    expect(pushable).toBe(true); expect(doubled).toBe(0); expect(hopNear).toBeGreaterThan(2);
  });
});

/** One go at a Core lesson's whole sequence with its own cadence: says whether the judge saw it done, and how the card lit each tap. */
function timed(l: Lesson, press: (q: { p: Player; i: Pad; t: number }) => void, secs = 4) {
  const c = new Cadence(l.beats!, l.loop), judge = l.watch(() => {}), p = new Player(world), i = pad(), taps: { key: Action; light: Light }[] = [], said: string[] = []; let done = false;
  p.place(new THREE.Vector3(...STANDS[l.at].at), STANDS[l.at].yaw, 0); p.physics = "core"; p.tireless = true;
  const seen = (dt: number): Seen => ({ p, held: (a) => i.down.has(a), ads: 0, dt });
  p.onEvent = (e, power) => { c.heard(e); if (judge.hear?.({ kind: "move", e, power }, seen(0))) done = true; };
  for (let t = 0; t < secs && !done; t += D) {
    press({ p, i, t }); const s = seen(D), lights = c.lights(s);
    for (const a of i.hit) { const j = c.beats.findIndex((b, k) => b.keys.includes(a) && lights[k] !== "done" && lights[k] !== "next"); if (j >= 0) taps.push({ key: a, light: lights[j]! }); const m = c.press(a, s); if (m) said.push(m.miss); }
    p.update(D, i as unknown as Input, 0, 1); i.pass(D); const m = c.tick(seen(D)); if (m) said.push(m.miss); if (judge.tick?.(seen(D))) done = true;
  }
  return { done, taps, said };
}
const lit = (l: Light | undefined) => l === "open" || l === "best";

describe("under Core, a key lights when pressing it works", () => {
  test("sprint lights once you're down in the slide, and only a press while it's lit brings you up running past a sprint", () => {
    // sprint and jump, slide early in the air with sprint let go, then press sprint `after` seconds from touching down, or before it with `after` below nought
    const go = (after: number) => { let down = -1; return timed({ ...core("chain"), watch: core("chain").drills![0]!.watch }, ({ p, i, t }) => {
      i.down.add("forward"); if (t < 0.5) i.down.add("sprint"); if (Math.round((t - 0.5) / D) === 0) { i.up("sprint"); i.tap("jump"); } if (Math.round((t - 0.6) / D) === 0) i.tap("slide");
      if (down < 0 && t > 0.6 && p.move.at !== "air") down = t; if (after < 0 ? p.move.at === "air" && t > 0.7 && p.landsWithin(-after) && !i.hit.size && down < 0 && !p.landsWithin(-after - D * 1.5) : down >= 0 && Math.round((t - down - after) / D) === 0) i.tap("sprint");
    }); };
    let yes = 0, no = 0;
    for (const after of [-0.08, -0.04, 0, 0.05, 0.1, 0.2, 0.4, 0.8, 1.2]) {
      const r = go(after), press = r.taps.find((x) => x.key === "sprint");
      expect([after, lit(press?.light)]).toEqual([after, r.done]); if (r.done) yes++; else no++;
      if (after < 0) expect([after, r.said[0]]).toEqual([after, "early"]);
    }
    expect(yes).toBeGreaterThan(2); expect(no).toBeGreaterThan(2);
  });
  test("the super jump's dive lights around the top, and only a dive while it's lit goes high", () => {
    let inside = 0, outside = 0;
    for (let w = 0.02; w < 0.42; w += D) {
      const r = timed(core("super"), ({ i, t }) => { run(i); if (Math.round((t - 0.8) / D) === 0) i.tap("jump"); if (Math.round((t - 0.8 - w) / D) === 0) i.tap("dive"); });
      const dive = r.taps.find((x) => x.key === "dive"); expect([w.toFixed(3), lit(dive?.light)]).toEqual([w.toFixed(3), r.done]); if (r.done) inside++; else outside++;
    }
    expect(inside).toBeGreaterThan(5); expect(outside).toBeGreaterThan(5);
  });
});

describe("under Core, a try that doesn't count says why", () => {
  /** The slide hop with a step of the PF chain left out. Its notes. */
  // the first time, time stops on each key and waits for it, so it's the go after that a step can be left out of
  const pfNotes = (skip: Parameters<typeof pf>[0]) => drive(["chain"], (q) => (skip === "jump" && q.tut.drill === 0 ? pf() : pf(skip))(q), 12).notes;
  test("no slide in the air says to tap it", () => expect(pfNotes("slide")).toContain("Tap slide in the air, so you land in a slide."));
  test("sprint held through the landing says to let go of it", () => expect(pfNotes("letGo")).toContain("Let go of sprint in the air, then press it as you land."));
  test("jumping straight out of the slide says to come up running first", () => expect(pfNotes("sprint")).toContain("Press sprint as you land, and jump once you're up and running."));
  test("holding jump says it never hops", () => expect(pfNotes("jump")).toContain("Holding jump never hops. Press it again."));
  /** The carve's first drill, playing `hands` in the air after a sprint jump. `step` is how far a hand turning a radian a second turns you this frame, as the game slows the mouse with time. */
  const carveNotes = (air: (p: Player, i: Pad, step: number) => void) => drive(["carve"], ({ p, i, tut }) => { if (p.move.at === "air") { i.down.delete("sprint"); air(p, i, D * tut.look); return; } i.down.clear(); run(i); if (p.speed > 6.5) i.tap("jump"); }, 3);
  test("carving with forward held says to let go of it", () => {
    // forward and a strafe key push you on at an angle, so a turn that would carve with the strafe key alone adds nothing
    const r = carveNotes((p, i, step) => { i.down.add("left"); p.yaw += 1.2 * step; });
    expect(r.notes).toContain("Let go of forward. Hold only the strafe key."); expect(r.meters.some((m) => m.kind === "turn" && m.say === "Let go of forward")).toBe(true);
    expect(carveNotes((p, i, step) => { i.down.delete("forward"); i.down.add("left"); p.yaw += 1.2 * step; }).notes).not.toContain("Let go of forward. Hold only the strafe key.");
  });
  test("turning far too fast says to ease off, and the gauge says so as you do it", () => {
    const r = carveNotes((p, i, step) => { i.down.delete("forward"); i.down.add("left"); p.yaw += 8 * step; });
    expect(r.notes).toContain("Too fast a turn. Ease off the mouse."); expect(r.meters.some((m) => m.kind === "turn" && m.say === "Ease off")).toBe(true);
  });
  test("carving's gauge goes green only while the air is really adding speed, and shows what it's added", () => {
    const good = carveNotes((p, i, step) => { i.down.delete("forward"); i.down.add("left"); p.yaw += 1.5 * step; }).meters, still = carveNotes((p, i) => { i.down.delete("forward"); i.down.add("left"); }).meters;
    expect(good.some((m) => m.kind === "turn" && m.carving && m.gain > 0.1)).toBe(true);
    expect(still.filter((m) => m.kind === "turn" && m.carving).length).toBeLessThan(3);
  });
});

describe("under Current, nothing changes", () => {
  test("a run is today's lessons, as they are", () => { const t = new Tutorial(runOf(LESSONS.map((l) => l.id)), "current"); expect(t.run).toEqual(runOf(LESSONS.map((l) => l.id))); });
});
