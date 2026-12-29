import { describe, expect, test } from "bun:test";
import * as THREE from "three";
import { Collision } from "../src/engine/world";
import { Kit } from "../src/world/kit";
import { SLIDE_START, SLIDE_TURN } from "../src/game/core";
import { SPRINT } from "../src/game/player";
import { chain } from "../tools/hop";
import { airSlide, bump, carveHop, circle, coastDown, downhill, hops, pfChain, rig, slide, slideFrom, slideLook, slideTurn, spend, stop, superJump, wallChain, wallOff } from "../tools/core";

describe("Core physics", () => {
  test("only contact slows you: the air keeps your speed, a slide rubs a little off, the ground a lot", () => {
    const air = rig("core"); air.down.add("forward").add("sprint"); air.step(60); air.tap("jump"); air.step(2); air.down.clear(); const was = air.p.speed; air.step(12);
    expect(air.p.airborne).toBe(true); expect(air.p.speed).toBeCloseTo(was, 5);
    const ground = rig("core"); ground.down.add("forward").add("sprint"); ground.step(60); ground.down.clear(); const g0 = ground.p.speed; ground.step(6); const lost = g0 - ground.p.speed;
    const sliding = rig("core"); sliding.down.add("forward").add("sprint"); sliding.step(60); sliding.tap("slide"); sliding.step(2); const s0 = sliding.p.speed; sliding.step(6);
    expect(sliding.p.move.at).toBe("slide"); expect(s0 - sliding.p.speed).toBeGreaterThan(0.2); expect(lost).toBeGreaterThan(3 * (s0 - sliding.p.speed));
  });
  test("turning into a strafe key in the air builds speed, and pays far more than hopping sloppily", () => {
    const skilled = hops("core", "skilled"), straight = hops("core", "forward only"), sloppy = hops("core", "sloppy");
    expect(skilled.top).toBeGreaterThan(straight.top + 3); expect(skilled.mean).toBeGreaterThan(straight.mean + 2); expect(straight.mean).toBeGreaterThan(sloppy.mean + 2);
  });
  test("on the ground, turning while you run never takes you past running straight, walking, sprinting or crouched", () => {
    for (const from of ["walk", "sprint", "crouch"] as const) for (let rate = 1; rate <= 10; rate++) expect({ from, rate, over: circle("core", from, rate) < 1.01 }).toEqual({ from, rate, over: true });
  });
  test("speed carried onto the ground from a 13 m/s carve coasts down as before, only friction taking it off, whatever keys you hold", () => {
    // what it did before the keys stopped adding past sprint: speed 0.5 s and 1.5 s after touchdown
    const cases: [Parameters<typeof coastDown>[1], number, number, number][] = [[["forward", "sprint"], 0, 11.6, 8.8], [["forward", "sprint"], 30, 9.86, 7.23], [["right", "sprint"], -45, 7.8, 5.16], [["right", "sprint"], -80, 11.4, 8.6], [["forward", "right", "sprint"], -45, 11.6, 8.8], [[], 0, 0, 0]];
    for (const [keys, deg, half, end] of cases) { const at = coastDown("core", keys, { deg }); expect({ keys, deg, half: Math.abs(at[4]! - half) <= 0.02 * half, end: Math.abs(at[14]! - end) <= 0.02 * end }).toEqual({ keys, deg, half: true, end: true }); }
    // turning as you coast lets friction take you down to sprint, and no further gain
    for (const rate of [2, 4, 8]) expect(coastDown("core", ["forward", "sprint"], { rate }).at(-1)!).toBeCloseTo(SPRINT, 1);
  });
  test("carving adds speed across human turn rates", () => {
    const straight = carveHop("core", 0);
    for (const rate of [1, 1.5, 2, 2.5, 3, 3.5, 4]) {
      expect(carveHop("core", rate)).toBeGreaterThan(straight + 0.2);
    }
  });
  test("holding jump doesn't hop again on landing; a press just before it does, and keeps every bit of speed", () => {
    const held = rig("core"); held.down.add("forward").add("sprint").add("jump"); held.step(60); held.tap("jump"); held.step(); let hops = 0; held.p.onEvent = (e) => { if (e === "jump") hops++; }; held.step(60);
    expect(hops).toBe(0); expect(held.p.grounded).toBe(true);
    const { p, down, tap, step } = rig("core"); down.add("forward").add("sprint"); step(60); tap("slide"); step(4); tap("jump"); step(); down.clear(); const was = p.speed;
    let landed = false; p.onEvent = (e) => { if (e === "land") landed = true; };
    for (let n = 0; !landed && n < 120; n++) { if (p.vel.y < 0 && p.pos.y < 0.4) tap("jump"); step(); }
    expect(landed).toBe(true); expect(p.airborne).toBe(true); expect(p.speed).toBeCloseTo(was, 3);
  });
  test("a slide starts you at slide speed from a sprint, fades, and gains going downhill", () => {
    const s = slide("core"); expect(s.start).toBeGreaterThan(11); expect(s.seconds).toBeGreaterThan(0.5); expect(s.seconds).toBeLessThan(2);
    const d = downhill("core", 10); expect(d.at).toBe("slide"); expect(d.end).toBeGreaterThan(d.start);
  });
  test("a slide turns toward where you hold as fast as Current's does, and snapping round skids off more speed than sweeping", () => {
    for (const deg of [45, 90]) {
      const snap = slideTurn("core", deg, null), sweep = slideTurn("core", deg, 200);
      expect(snap.rate).toBeCloseTo(slideTurn("current", deg, null).rate, 0); expect(snap.heading).toBeCloseTo(deg, 0); expect(sweep.heading).toBeCloseTo(deg, 0);
      expect(snap.lost).toBeGreaterThan(3 * sweep.lost); expect(snap.at).toBe("slide");
    }
  });
  test("any movement key steers a slide without sprint: D bends it right at the full turn rate, S turns it round and the skid brakes it", () => {
    const go = (key: "right" | "back", frames: number) => {
      const { p, down, tap, step } = rig("core"); down.add("forward").add("sprint"); step(60); tap("slide"); step(2); down.clear(); down.add(key);
      const from = Math.atan2(-p.vel.x, -p.vel.z), s = p.speed; step(frames); return { p, turned: Math.atan2(-p.vel.x, -p.vel.z) - from, lost: s - p.speed };
    };
    const d = go("right", 18); expect(d.p.move.at).toBe("slide"); expect(d.turned).toBeCloseTo(-SLIDE_TURN * 0.3, 2);
    const back = go("back", 18); expect(Math.abs(back.turned)).toBeCloseTo(SLIDE_TURN * 0.3, 2); expect(back.lost).toBeGreaterThan(d.lost);
  });
  test("a slide out of a sprint starts the way your keys point: A slides you left at full slide speed, S straight back", () => {
    const left = slideFrom("core", "sprint", ["left"]), back = slideFrom("core", "sprint", ["back"]), ahead = slideFrom("core", "sprint", []);
    expect(left.heading).toBeCloseTo(-90, 0); expect(left.speed).toBeCloseTo(ahead.speed, 1); expect(left.metres).toBeCloseTo(ahead.metres, 0);
    expect(Math.abs(back.heading)).toBeCloseTo(180, 0); expect(back.speed).toBeCloseTo(ahead.speed, 1);
  });
  test("with no keys held a slide keeps the way you were going", () => {
    for (const from of ["sprint", "chain"] as const) expect(Math.abs(slideFrom("core", from, []).heading)).toBeLessThan(1);
  });
  test("swinging a chain's slide 90° keeps none of the chain's speed: it starts at slide speed, like one out of a sprint", () => {
    const ahead = slideFrom("core", "chain", []), side = slideFrom("core", "chain", ["right"]), sprint = slideFrom("core", "sprint", ["right"]);
    expect(ahead.speed).toBeGreaterThan(SLIDE_START + 0.5); expect(side.heading).toBeCloseTo(90, 0);
    expect(side.speed).toBeLessThan(SLIDE_START); expect(side.speed).toBeCloseTo(sprint.speed, 1);
  });
  test("a slide with your keys half into a wall you're running along goes along it at slide speed", () => {
    const k = new Kit(); k.slab("cobble", -200, 200, -1, 0, -200, 200); k.slab("cobble", -3, -0.6, 0, 3, -200, 200);
    const { p, down, tap, step } = rig("core", new Collision(k.soup)); p.place(new THREE.Vector3(0, 0, 150), 0, 0); down.add("forward").add("left").add("sprint"); step(60); tap("slide"); step(2);
    expect(p.move.at).toBe("slide"); expect(p.speed).toBeGreaterThan(SLIDE_START - 1); expect(Math.abs(p.vel.x)).toBeLessThan(0.5);
  });
  test("with no keys held a slide goes straight while you look round", () => {
    const { p, down, tap, step } = rig("core"); down.add("forward").add("sprint"); step(60); tap("slide"); step(2); down.clear();
    const heading = () => Math.atan2(-p.vel.x, -p.vel.z), from = heading();
    for (let f = 0; f < 24; f++) { p.yaw += Math.PI / 2 / 24; step(); }
    expect(p.move.at).toBe("slide"); expect(Math.abs(heading() - from)).toBeLessThan(Math.PI / 180);
  });
  test("tucking above slide speed redirects the fall on contact, with more speed from a harder landing", () => {
    const fast = SLIDE_START + 0.3;
    const land = (fall: number, tuck: boolean) => {
      const { p, tap, step } = rig("core");
      p.pos.y = 0.5;
      p.vel.set(0, -fall, -fast);
      p.move = { at: "air", since: 0.3, dived: false };
      if (tuck) tap("slide");
      step();
      expect(p.airborne).toBe(true);
      expect(p.speed).toBeCloseTo(fast, 5);
      for (let n = 0; p.airborne && n < 60; n++) step();
      expect(p.grounded).toBe(true);
      return p.speed;
    };
    const standing = land(5, false), low = land(5, true), hard = land(12, true);
    expect(low).toBeGreaterThan(standing);
    expect(hard).toBeGreaterThan(low);
  });
  test("letting go stops you within a couple of steps, even running fast off a chain landing, while holding the way you're going keeps the speed", () => {
    const sprint = stop("core", "sprint", "let go"), chained = stop("core", "chain", "let go");
    expect(sprint.metres).toBeLessThan(1); expect(chained.was).toBeGreaterThan(12); expect(chained.seconds).toBeLessThan(0.5); expect(chained.metres).toBeLessThan(2);
    const { p, down, step } = rig("core"); down.add("forward").add("sprint"); step(60); p.vel.z = -chained.was; step(); const was = p.speed; step(30);
    expect(p.speed).toBeGreaterThan(was - 2);
  });
  test("pressing back stops you sooner and shorter than letting go, from a walk, a sprint or a chain landing", () => {
    for (const from of ["walk", "sprint", "chain"] as const) {
      const back = stop("core", from, "back"), go = stop("core", from, "let go");
      expect(back.seconds).toBeLessThan(go.seconds); expect(back.metres).toBeLessThan(go.metres / 2);
    }
    expect(stop("core", "sprint", "back").metres).toBeLessThan(0.3); expect(stop("core", "chain", "back").metres).toBeLessThan(1);
  });
  test("with no keys held, turning the view during a slide leaves it on its line, so you can aim freely", () => {
    expect(Math.abs(slideLook("core", [], Math.PI / 2).turned)).toBeLessThan(1);
  });
  test("stamina on moves at least as well as off", () => { expect(spend("core", "on")).toBeGreaterThanOrEqual(spend("core", "off")); });
  test("a dive from a sprint lays you flat and stops you, never throwing you forward, and costs nothing", () => {
    const { p, down, tap, step } = rig("core"); down.add("forward").add("sprint"); step(60); const was = p.speed, stamina = p.stamina; tap("dive"); step();
    expect(p.airborne).toBe(false); expect(p.prone).toBe(true); expect(p.speed).toBeLessThanOrEqual(was); expect(p.stamina).toBe(stamina);
    step(30); expect(p.speed).toBe(0); expect(p.eye).toBeLessThan(0.8);
  });
  test("a dive in the air still lifts you, and you land flat with none of a slide's landing boost", () => {
    const { p, down, tap, step } = rig("core"); down.add("forward").add("sprint"); step(60); tap("jump"); step(); while (p.vel.y > 0.5) step(); tap("dive"); step();
    expect(p.vel.y).toBeGreaterThan(10); const before = p.speed; while (p.airborne) step();
    expect(p.prone).toBe(true); expect(p.move.at).toBe("ground"); expect(p.speed).toBeLessThanOrEqual(before); step(30); expect(p.speed).toBe(0);
  });
  test("a slide pressed on a wall run drops you off it in a tuck, along the wall, and you land sliding at slide speed", () => {
    const off = wallOff("core", "slide")!, held = wallOff("core", "let go")!;
    expect(off.left).toBe(true); expect(off.at).toBe("slide"); expect(off.landed).toBeGreaterThan(SLIDE_START); expect(off.second2).toBeGreaterThan(held.second2);
  });
  test("with no stamina a slide on a wall run still drops you off it into a slide, with no speed added", () => {
    const off = wallOff("core", "slide", { stamina: "empty" })!;
    expect(off.left).toBe(true); expect(off.slid).toBe(true); expect(off.landed).toBeLessThanOrEqual(off.press + 0.01);
  });
  test("a dive on a wall run is an air dive: it leaves the wall no faster, and you land flat", () => {
    const off = wallOff("core", "dive")!;
    expect(off.left).toBe(true); expect(off.flat).toBe(true); expect(off.landed).toBeLessThanOrEqual(off.press + 0.01);
  });
  test("wall run, slide off and jump back on, over and over, is no faster than the same hops with no wall", () => {
    expect(wallChain("core", 0.2, 24).mps).toBeLessThan(wallChain("core", 0.2, 24, false).mps);
  });
  test("lying flat, jump or sprint stands you up, and a jump pressed before a flat landing is no hop", () => {
    for (const key of ["jump", "sprint"] as const) {
      const { p, down, tap, step } = rig("core"); down.add("forward").add("sprint"); step(60); tap("dive"); step(60);
      tap(key); step(); expect([key, p.prone, p.airborne]).toEqual([key, false, false]); step(15); expect(p.bodyHeight).toBeCloseTo(1.78, 5); expect(p.speed).toBeGreaterThan(6);
    }
    const { p, down, tap, step } = rig("core"); down.add("forward").add("sprint"); step(60); tap("jump"); step(); while (p.vel.y > 0.5) step(); tap("dive"); step();
    while (!p.landsWithin(0.05)) step(); tap("jump"); for (let n = 0; n < 30; n++) step(); expect(p.prone).toBe(true); expect(p.airborne).toBe(false);
  });
  test("a slide pressed in the air starts at slide speed there, so the earlier you press it the further you go", () => {
    const at = [0.03, 0.15, 0.3].map((t) => airSlide("core", t).landed), never = airSlide("core", null).landed;
    expect(at[0]!).toBeGreaterThan(at[1]! + 0.3); expect(at[1]!).toBeGreaterThan(at[2]! + 0.3); expect(at[2]!).toBeGreaterThan(never);
  });
  test("sprint pressed in the air does nothing: a slide pressed in the air still lands you in one", () => {
    const { p, down, tap, step } = rig("core"); down.add("forward").add("sprint"); step(60); tap("jump"); step(3); tap("slide"); step(); tap("sprint"); step();
    expect(p.sliding).toBe(true); let slid = false; p.onEvent = (e) => { if (e === "slide") slid = true; }; for (let n = 0; p.airborne && n < 120; n++) step(); expect(slid).toBe(true);
  });
  test("in the Phantom Forces chain, sprint pressed as you touch down keeps the most speed, and every moment later loses some", () => {
    const at = [0, 0.1, 0.2].map((t) => pfChain("core", t)), never = pfChain("core", null);
    for (let i = 1; i < at.length; i++) expect(at[i - 1]!).toBeGreaterThan(at[i]! + 0.3);
    expect(at[0]!).toBeGreaterThan(never + 1);
  });
  test("in the Phantom Forces chain, a slide pressed right after the jump beats one pressed late", () => {
    expect(pfChain("core", 0)).toBeGreaterThan(pfChain("core", 0, { slideAt: 0.25 }) + 0.2);
  });
  test("the Phantom Forces chain goes about as fast as Current's chain, and no faster", () => {
    const pf = pfChain("core", 0), c = chain(6, 60), current = c.metres / c.seconds;
    expect(pf).toBeGreaterThan(current - 1); expect(pf).toBeLessThan(current + 0.5);
  });
  test("after a super jump, sprint pressed as you land stands you up running instead of stopping you", () => {
    const up = superJump("core", 0), flat = superJump("core", null);
    expect(up.speed).toBeGreaterThan(SPRINT * 0.95); expect(flat.speed).toBe(0); expect(up.second - up.landed).toBeGreaterThan(flat.second - flat.landed + 4);
  });
  test("a dive in the air sends you the way you're holding, so turned round it takes you back the way you came", () => {
    const back = superJump("core", null, { back: true }), ahead = superJump("core", null);
    expect(ahead.landed).toBeGreaterThan(2); expect(back.landed).toBeLessThan(-1);
  });
});

describe("bumping into things, under either physics", () => {
  for (const physics of ["current", "core"] as const) {
    test(`${physics}: the harder you hit a wall, the more speed it takes, from a stop head-on to most of it kept on a graze`, () => {
      for (const how of ["sprint", "slide"] as const) {
        const kept = [0, 30, 60, 85].map((a) => bump(physics, how, "box", a).kept);
        expect(kept[0]!).toBeLessThan(0.05); expect(kept[1]!).toBeLessThan(0.25); expect(kept[3]!).toBeGreaterThan(0.85);
        expect(kept[1]!).toBeGreaterThanOrEqual(kept[0]!); expect(kept[2]!).toBeGreaterThan(kept[1]! + 0.3); expect(kept[3]!).toBeGreaterThan(kept[2]! + 0.2);
      }
    });
    test(`${physics}: sliding into a pole off its middle doesn't send you round it at sliding speed`, () => {
      expect(bump(physics, "slide", "pole", 0.5).kept).toBeLessThan(0.65);
    });
    test(`${physics}: a slide through a doorway that clips the frame still gets through with most of its speed`, () => {
      expect(bump(physics, "slide", "door", 2).kept).toBeGreaterThan(0.8);
    });
  }
});
