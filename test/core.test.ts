import { describe, expect, test } from "bun:test";
import { carveHop, downhill, hops, rig, slide, spend } from "../tools/core";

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
  test("tucking redirects the fall on contact, with more speed from a harder landing", () => {
    const land = (fall: number, tuck: boolean) => {
      const { p, tap, step } = rig("core");
      p.pos.y = 0.5;
      p.vel.set(0, -fall, -11);
      p.move = { at: "air", since: 0.3, dived: false };
      if (tuck) tap("slide");
      step();
      expect(p.airborne).toBe(true);
      expect(p.speed).toBeCloseTo(11, 5);
      for (let n = 0; p.airborne && n < 60; n++) step();
      expect(p.grounded).toBe(true);
      return p.speed;
    };
    const standing = land(5, false), low = land(5, true), hard = land(12, true);
    expect(low).toBeGreaterThan(standing);
    expect(hard).toBeGreaterThan(low);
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
  test("lying flat, jump or sprint stands you up, and a jump pressed before a flat landing is no hop", () => {
    for (const key of ["jump", "sprint"] as const) {
      const { p, down, tap, step } = rig("core"); down.add("forward").add("sprint"); step(60); tap("dive"); step(60);
      tap(key); step(); expect([key, p.prone, p.airborne]).toEqual([key, false, false]); step(15); expect(p.bodyHeight).toBeCloseTo(1.78, 5); expect(p.speed).toBeGreaterThan(6);
    }
    const { p, down, tap, step } = rig("core"); down.add("forward").add("sprint"); step(60); tap("jump"); step(); while (p.vel.y > 0.5) step(); tap("dive"); step();
    while (!p.landsWithin(0.05)) step(); tap("jump"); for (let n = 0; n < 30; n++) step(); expect(p.prone).toBe(true); expect(p.airborne).toBe(false);
  });
});
