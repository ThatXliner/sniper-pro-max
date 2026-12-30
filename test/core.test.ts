import { describe, expect, test } from "bun:test";
import * as THREE from "three";
import { Collision } from "../src/engine/world";
import { Kit } from "../src/world/kit";
import { SLIDE_START, SLIDE_TURN } from "../src/game/core";
import { SPRINT } from "../src/game/player";
import { chain } from "../tools/hop";
import { airSlide, bump, carveHop, circle, coastDown, downhill, hops, pfChain, rig, slide, slideFrom, slideLook, slideTurn, stop, superJump, wallChain, wallOff } from "../tools/core";
import { barrel, plane, ridge } from "../tools/roofgrip/slopes";

describe("movement", () => {
  test("only contact slows you: the air keeps your speed, a slide rubs a little off, the ground a lot", () => {
    const air = rig(); air.down.add("forward").add("sprint"); air.step(60); air.tap("jump"); air.step(2); air.down.clear(); const was = air.p.speed; air.step(12);
    expect(air.p.airborne).toBe(true); expect(air.p.speed).toBeCloseTo(was, 5);
    const ground = rig(); ground.down.add("forward").add("sprint"); ground.step(60); ground.down.clear(); const g0 = ground.p.speed; ground.step(6); const lost = g0 - ground.p.speed;
    const sliding = rig(); sliding.down.add("forward").add("sprint"); sliding.step(60); sliding.tap("slide"); sliding.step(2); const s0 = sliding.p.speed; sliding.step(6);
    expect(sliding.p.move.at).toBe("slide"); expect(s0 - sliding.p.speed).toBeGreaterThan(0.2); expect(lost).toBeGreaterThan(3 * (s0 - sliding.p.speed));
  });
  test("turning into a strafe key in the air builds speed, and pays far more than hopping sloppily", () => {
    const skilled = hops("skilled"), straight = hops("forward only"), sloppy = hops("sloppy");
    expect(skilled.top).toBeGreaterThan(straight.top + 3); expect(skilled.mean).toBeGreaterThan(straight.mean + 2); expect(straight.mean).toBeGreaterThan(sloppy.mean + 2);
  });
  test("on the ground, turning while you run never takes you past running straight, walking, sprinting or crouched", () => {
    for (const from of ["walk", "sprint", "crouch"] as const) for (let rate = 1; rate <= 10; rate++) expect({ from, rate, over: circle(from, rate) < 1.01 }).toEqual({ from, rate, over: true });
  });
  test("speed carried onto the ground from a 13 m/s carve coasts down as before, only friction taking it off, whatever keys you hold", () => {
    // what it did before the keys stopped adding past sprint: speed 0.5 s and 1.5 s after touchdown
    const cases: [Parameters<typeof coastDown>[0], number, number, number][] = [[["forward", "sprint"], 0, 11.6, 8.8], [["forward", "sprint"], 30, 9.86, 7.23], [["right", "sprint"], -45, 7.8, 5.16], [["right", "sprint"], -80, 11.4, 8.6], [["forward", "right", "sprint"], -45, 11.6, 8.8], [[], 0, 0, 0]];
    for (const [keys, deg, half, end] of cases) { const at = coastDown(keys, { deg }); expect({ keys, deg, half: Math.abs(at[4]! - half) <= 0.02 * half, end: Math.abs(at[14]! - end) <= 0.02 * end }).toEqual({ keys, deg, half: true, end: true }); }
    // turning as you coast lets friction take you down to sprint, and no further gain
    for (const rate of [2, 4, 8]) expect(coastDown(["forward", "sprint"], { rate }).at(-1)!).toBeCloseTo(SPRINT, 1);
  });
  test("carving adds speed across human turn rates", () => {
    const straight = carveHop(0);
    for (const rate of [1, 1.5, 2, 2.5, 3, 3.5, 4]) {
      expect(carveHop(rate)).toBeGreaterThan(straight + 0.2);
    }
  });
  test("holding jump doesn't hop again on landing; a press just before it does, and keeps every bit of speed", () => {
    const held = rig(); held.down.add("forward").add("sprint").add("jump"); held.step(60); held.tap("jump"); held.step(); let hops = 0; held.p.onEvent = (e) => { if (e === "jump") hops++; }; held.step(60);
    expect(hops).toBe(0); expect(held.p.grounded).toBe(true);
    const { p, down, tap, step } = rig(); down.add("forward").add("sprint"); step(60); tap("slide"); step(4); tap("jump"); step(); tap("jump"); step(); down.clear(); const was = p.speed;
    let landed = false; p.onEvent = (e) => { if (e === "land") landed = true; };
    for (let n = 0; !landed && n < 120; n++) { if (p.vel.y < 0 && p.pos.y < 0.4) tap("jump"); step(); }
    expect(landed).toBe(true); expect(p.airborne).toBe(true); expect(p.speed).toBeCloseTo(was, 3);
  });
  test("a slide starts you at slide speed from a sprint, fades, and gains going downhill", () => {
    const s = slide(); expect(s.start).toBeGreaterThan(11); expect(s.seconds).toBeGreaterThan(0.5); expect(s.seconds).toBeLessThan(2);
    const d = downhill(10); expect(d.at).toBe("slide"); expect(d.end).toBeGreaterThan(d.start);
  });
  test("a slide turns toward where you hold at its turn rate, and snapping round skids off more speed than sweeping", () => {
    for (const deg of [45, 90]) {
      const snap = slideTurn(deg, null), sweep = slideTurn(deg, 200);
      expect(snap.rate).toBeCloseTo((SLIDE_TURN * 180) / Math.PI, 0); expect(snap.heading).toBeCloseTo(deg, 0); expect(sweep.heading).toBeCloseTo(deg, 0);
      expect(snap.lost).toBeGreaterThan(3 * sweep.lost); expect(snap.at).toBe("slide");
    }
  });
  test("any movement key steers a slide without sprint: D bends it right at the full turn rate, S turns it round and the skid brakes it", () => {
    const go = (key: "right" | "back", frames: number) => {
      const { p, down, tap, step } = rig(); down.add("forward").add("sprint"); step(60); tap("slide"); step(2); down.clear(); down.add(key);
      const from = Math.atan2(-p.vel.x, -p.vel.z), s = p.speed; step(frames); return { p, turned: Math.atan2(-p.vel.x, -p.vel.z) - from, lost: s - p.speed };
    };
    const d = go("right", 18); expect(d.p.move.at).toBe("slide"); expect(d.turned).toBeCloseTo(-SLIDE_TURN * 0.3, 2);
    const back = go("back", 18); expect(Math.abs(back.turned)).toBeCloseTo(SLIDE_TURN * 0.3, 2); expect(back.lost).toBeGreaterThan(d.lost);
  });
  test("a slide out of a sprint starts the way your keys point: A slides you left at full slide speed, S straight back", () => {
    const left = slideFrom("sprint", ["left"]), back = slideFrom("sprint", ["back"]), ahead = slideFrom("sprint", []);
    expect(left.heading).toBeCloseTo(-90, 0); expect(left.speed).toBeCloseTo(ahead.speed, 1); expect(left.metres).toBeCloseTo(ahead.metres, 0);
    expect(Math.abs(back.heading)).toBeCloseTo(180, 0); expect(back.speed).toBeCloseTo(ahead.speed, 1);
  });
  test("with no keys held a slide keeps the way you were going", () => {
    for (const from of ["sprint", "chain"] as const) expect(Math.abs(slideFrom(from, []).heading)).toBeLessThan(1);
  });
  test("swinging a chain's slide 90° keeps none of the chain's speed: it starts at slide speed, like one out of a sprint", () => {
    const ahead = slideFrom("chain", []), side = slideFrom("chain", ["right"]), sprint = slideFrom("sprint", ["right"]);
    expect(ahead.speed).toBeGreaterThan(SLIDE_START + 0.5); expect(side.heading).toBeCloseTo(90, 0);
    expect(side.speed).toBeLessThan(SLIDE_START); expect(side.speed).toBeCloseTo(sprint.speed, 1);
  });
  test("a slide with your keys half into a wall you're running along goes along it at slide speed", () => {
    const k = new Kit(); k.slab("cobble", -200, 200, -1, 0, -200, 200); k.slab("cobble", -3, -0.6, 0, 3, -200, 200);
    const { p, down, tap, step } = rig(new Collision(k.soup)); p.place(new THREE.Vector3(0, 0, 150), 0, 0); down.add("forward").add("left").add("sprint"); step(60); tap("slide"); step(2);
    expect(p.move.at).toBe("slide"); expect(p.speed).toBeGreaterThan(SLIDE_START - 1); expect(Math.abs(p.vel.x)).toBeLessThan(0.5);
  });
  test("with no keys held a slide goes straight while you look round", () => {
    const { p, down, tap, step } = rig(); down.add("forward").add("sprint"); step(60); tap("slide"); step(2); down.clear();
    const heading = () => Math.atan2(-p.vel.x, -p.vel.z), from = heading();
    for (let f = 0; f < 24; f++) { p.yaw += Math.PI / 2 / 24; step(); }
    expect(p.move.at).toBe("slide"); expect(Math.abs(heading() - from)).toBeLessThan(Math.PI / 180);
  });
  test("tucking above slide speed redirects the fall on contact, with more speed from a harder landing", () => {
    const fast = SLIDE_START + 0.3;
    const land = (fall: number, tuck: boolean) => {
      const { p, tap, step } = rig();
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
    const sprint = stop("sprint", "let go"), chained = stop("chain", "let go");
    expect(sprint.metres).toBeLessThan(1); expect(chained.was).toBeGreaterThan(12); expect(chained.seconds).toBeLessThan(0.5); expect(chained.metres).toBeLessThan(2);
    const { p, down, step } = rig(); down.add("forward").add("sprint"); step(60); p.vel.z = -chained.was; step(); const was = p.speed; step(30);
    expect(p.speed).toBeGreaterThan(was - 2);
  });
  test("pressing back stops you sooner and shorter than letting go, from a walk, a sprint or a chain landing", () => {
    for (const from of ["walk", "sprint", "chain"] as const) {
      const back = stop(from, "back"), go = stop(from, "let go");
      expect(back.seconds).toBeLessThan(go.seconds); expect(back.metres).toBeLessThan(go.metres / 2);
    }
    expect(stop("sprint", "back").metres).toBeLessThan(0.3); expect(stop("chain", "back").metres).toBeLessThan(1);
  });
  test("with no keys held, turning the view during a slide leaves it on its line, so you can aim freely", () => {
    expect(Math.abs(slideLook([], Math.PI / 2).turned)).toBeLessThan(1);
  });
  test("a dive from a sprint lays you flat and stops you, never throwing you forward, and costs nothing", () => {
    const { p, down, tap, step } = rig(); down.add("forward").add("sprint"); step(60); const was = p.speed, stamina = p.stamina; tap("dive"); step();
    expect(p.airborne).toBe(false); expect(p.prone).toBe(true); expect(p.speed).toBeLessThanOrEqual(was); expect(p.stamina).toBe(stamina);
    step(30); expect(p.speed).toBe(0); expect(p.eye).toBeLessThan(0.8);
  });
  test("a dive in the air still lifts you and throws you on, and you land flat with none of a slide's landing boost", () => {
    const { p, down, tap, step } = rig(); down.add("forward").add("sprint"); step(60); tap("jump"); step(); while (p.vel.y > 0.5) step(); tap("dive"); step();
    expect(p.vel.y).toBeGreaterThan(10); const before = p.speed; while (p.airborne) step();
    expect(p.prone).toBe(true); expect(p.move.at).toBe("ground"); expect(p.speed).toBeLessThanOrEqual(before); step(40); expect(p.speed).toBe(0);
  });
  test("a slide pressed on a wall run drops you off it in a tuck, along the wall, and you land sliding at slide speed", () => {
    const off = wallOff("slide")!, held = wallOff("let go")!;
    expect(off.left).toBe(true); expect(off.at).toBe("slide"); expect(off.landed).toBeGreaterThan(SLIDE_START); expect(off.second2).toBeGreaterThan(held.second2);
  });
  test("with no stamina a slide on a wall run still drops you off it into a slide, with no speed added", () => {
    const off = wallOff("slide", { stamina: "empty" })!;
    expect(off.left).toBe(true); expect(off.slid).toBe(true); expect(off.landed).toBeLessThanOrEqual(off.press + 0.01);
  });
  test("a dive in the air with too little stamina does nothing: no lift, no tuck, and you land on your feet", () => {
    const { p, down, tap, step } = rig(); down.add("forward").add("sprint"); step(60); tap("jump"); step(); while (p.vel.y > 0.5) step();
    p.stamina = 0.5; const speed = p.speed; tap("dive"); step();
    expect(p.vel.y).toBeLessThan(0.5); expect(p.prone).toBe(false); expect(p.stamina).toBeCloseTo(0.5, 1); expect(p.speed).toBeCloseTo(speed, 1);
    while (p.airborne) step(); expect(p.move.at).toBe("ground"); expect(p.prone).toBe(false);
  });
  test("a super jump carries you well past where a plain sprint jump lands", () => {
    expect(superJump(null).landed).toBeGreaterThan(airSlide(null).landed * 1.8);
  });
  test("a dive on a wall run is an air dive: it leaves the wall with the same push, and you land flat", () => {
    const off = wallOff("dive")!;
    expect(off.left).toBe(true); expect(off.flat).toBe(true); expect(off.landed).toBeGreaterThan(off.press + 1);
  });
  test("wall run, slide off and jump back on, over and over, is no faster than the same hops with no wall", () => {
    expect(wallChain(0.2, 24).mps).toBeLessThan(wallChain(0.2, 24, false).mps);
  });
  test("lying flat, jump or sprint stands you up, and a jump pressed before a flat landing is no hop", () => {
    for (const key of ["jump", "sprint"] as const) {
      const { p, down, tap, step } = rig(); down.add("forward").add("sprint"); step(60); tap("dive"); step(60);
      tap(key); step(); expect([key, p.prone, p.airborne]).toEqual([key, false, false]); step(15); expect(p.bodyHeight).toBeCloseTo(1.78, 5); expect(p.speed).toBeGreaterThan(6);
    }
    const { p, down, tap, step } = rig(); down.add("forward").add("sprint"); step(60); tap("jump"); step(); while (p.vel.y > 0.5) step(); tap("dive"); step();
    while (!p.landsWithin(0.05)) step(); tap("jump"); for (let n = 0; n < 30; n++) step(); expect(p.prone).toBe(true); expect(p.airborne).toBe(false);
  });
  test("a slide pressed in the air starts at slide speed there, so the earlier you press it the further you go", () => {
    const at = [0.03, 0.15, 0.3].map((t) => airSlide(t).landed), never = airSlide(null).landed;
    expect(at[0]!).toBeGreaterThan(at[1]! + 0.3); expect(at[1]!).toBeGreaterThan(at[2]! + 0.3); expect(at[2]!).toBeGreaterThan(never);
  });
  test("sprint pressed in the air does nothing: a slide pressed in the air still lands you in one", () => {
    const { p, down, tap, step } = rig(); down.add("forward").add("sprint"); step(60); tap("jump"); step(3); tap("slide"); step(); tap("sprint"); step();
    expect(p.sliding).toBe(true); let slid = false; p.onEvent = (e) => { if (e === "slide") slid = true; }; for (let n = 0; p.airborne && n < 120; n++) step(); expect(slid).toBe(true);
  });
  test("in the Phantom Forces chain, sprint pressed as you touch down keeps the most speed, and every moment later loses some", () => {
    const at = [0, 0.1, 0.2].map((t) => pfChain(t)), never = pfChain(null);
    for (let i = 1; i < at.length; i++) expect(at[i - 1]!).toBeGreaterThan(at[i]! + 0.3);
    expect(at[0]!).toBeGreaterThan(never + 1);
  });
  test("in the Phantom Forces chain, a slide pressed right after the jump beats one pressed late", () => {
    expect(pfChain(0)).toBeGreaterThan(pfChain(0, { slideAt: 0.25 }) + 0.2);
  });
  test("the Phantom Forces chain goes about as fast as the hop.ts chain, and no faster", () => {
    const pf = pfChain(0), c = chain(6, 60), other = c.metres / c.seconds;
    expect(pf).toBeGreaterThan(other - 1); expect(pf).toBeLessThan(other + 0.5);
  });
  test("after a super jump, sprint pressed as you land stands you up running instead of stopping you", () => {
    const up = superJump(0), flat = superJump(null);
    expect(up.speed).toBeGreaterThan(SPRINT * 0.95); expect(flat.speed).toBe(0); expect(up.second - up.landed).toBeGreaterThan(flat.second - flat.landed + 4);
  });
  test("a dive in the air sends you the way you're holding, so turned round it takes you back the way you came", () => {
    const back = superJump(null, { back: true }), ahead = superJump(null);
    expect(ahead.landed).toBeGreaterThan(2); expect(back.landed).toBeLessThan(-1);
  });
});

describe("bumping into things", () => {
  test(`the harder you hit a wall, the more speed it takes, from a stop head-on to most of it kept on a graze`, () => {
    for (const how of ["sprint", "slide"] as const) {
      const kept = [0, 30, 60, 85].map((a) => bump(how, "box", a).kept);
      expect(kept[0]!).toBeLessThan(0.05); expect(kept[1]!).toBeLessThan(0.25); expect(kept[3]!).toBeGreaterThan(0.85);
      expect(kept[1]!).toBeGreaterThanOrEqual(kept[0]!); expect(kept[2]!).toBeGreaterThan(kept[1]! + 0.3); expect(kept[3]!).toBeGreaterThan(kept[2]! + 0.2);
    }
  });
  test(`sliding into a pole off its middle doesn't send you round it at sliding speed`, () => {
    expect(bump("slide", "pole", 0.5).kept).toBeLessThan(0.65);
  });
  test(`a slide through a doorway that clips the frame still gets through with most of its speed`, () => {
    expect(bump("slide", "door", 2).kept).toBeGreaterThan(0.8);
  });
});

describe("jump in a slide gets you up", () => {
  /** Sprinting, then sliding for `secs`. */
  const sliding = (secs = 0.1) => { const r = rig(); r.down.add("forward").add("sprint"); r.step(60); r.tap("slide"); r.step(Math.round(secs * 60)); expect(r.p.move.at).toBe("slide"); return r; };
  test("as sprint does: on your feet with the slide's speed, and the next press jumps", () => {
    const { p, tap, step } = sliding(), was = p.speed; tap("jump"); step();
    expect(p.move.at).toBe("ground"); expect(p.airborne).toBe(false); expect(p.speed).toBeGreaterThan(was - 0.2);
    tap("jump"); step(); expect(p.airborne).toBe(true);
    // jump, jump goes as far as sprint, jump
    const a = sliding(), b = sliding(); a.tap("jump"); a.step(); a.tap("jump"); a.step(); b.tap("sprint"); b.step(); b.tap("jump"); b.step(); a.step(30); b.step(30);
    expect(a.p.pos.distanceTo(b.p.pos)).toBeLessThan(1e-6);
  });
  test("a jump pressed on the way down into a slide gets you up too, and doesn't jump", () => {
    const { p, down, tap, step } = rig(); down.add("forward").add("sprint"); step(60); tap("jump"); step(); step(12); tap("slide");
    while (!p.landsWithin(0.08)) step(); tap("jump"); let jumps = 0; p.onEvent = (e) => { if (e === "jump") jumps++; }; for (let n = 0; n < 20; n++) step();
    expect(jumps).toBe(0); expect(p.move.at).toBe("ground"); expect(p.sliding).toBe(false);
  });
  test("hopping out of every landing slide is no faster than sprint then jump, and one press a landing doesn't keep you going", () => {
    const twice = wallChain(0, 24, false, "jump").mps, sprint = wallChain(0, 24, false, "sprint").mps;
    expect(twice).toBeLessThanOrEqual(sprint + 1e-9); expect(wallChain(0, 24, false, null).mps).toBeLessThan(pfChain(0, { links: 24 }));
  });
});

describe("slopes and roofs", () => {
  /** Stands still on `world` from `at`, facing +x, for `secs`, in a stance, holding `keys`. How far you went across the ground, and how far of that was downhill, toward +z. */
  const still = (world: Parameters<typeof rig>[0], at: THREE.Vector3, stance: "stand" | "crouch" | "prone" = "stand", secs = 5, keys: "forward"[] = []) => {
    const { p, down, tap, step } = rig(world); p.place(at, -Math.PI / 2, 0); step(30); if (stance === "crouch") tap("slide"); if (stance === "prone") tap("dive"); step(30);
    for (const k of keys) down.add(k); step(30); const from = p.pos.clone(); step(secs * 60); return keys.length ? p.pos.z - from.z : Math.hypot(p.pos.x - from.x, p.pos.z - from.z);
  };
  test("standing still never creeps you downhill, in any stance, on a plane, a ridge or a curved roof", () => {
    for (const deg of [21, 35, 45]) for (const stance of ["stand", "crouch", "prone"] as const) expect({ deg, stance, moved: still(plane(deg), new THREE.Vector3(0, 10.05, 0), stance) < 1e-3 }).toEqual({ deg, stance, moved: true });
    expect(still(ridge(40), new THREE.Vector3(0, 10 - Math.tan((40 * Math.PI) / 180) * 0.6 + 0.05, 0.6))).toBeLessThan(1e-3);
    for (const r of [1.6, 6]) expect(still(barrel(r), new THREE.Vector3(0, 10 - r + Math.sqrt(r * r - 0.09) + 0.05, 0.3))).toBeLessThan(1e-3);
  });
  test("nor does leaning into a wall on a roof", () => {
    // a 35° roof falling toward +z with a gable wall across it at x = 1, the way real roofs have, and forward held into the wall
    const k = new Kit(), t = 0.4, a = (35 * Math.PI) / 180; k.slab("cobble", -200, 200, -1, 0, -200, 200); k.box("cobble", 0, 10 - (t / 2) * Math.cos(a) - t / 2, -(t / 2) * Math.sin(a), 200, t, 60, { pitch: a, bevel: 0 }); k.slab("cobble", 1, 2, 0, 20, -30, 30);
    expect(Math.abs(still(new Collision(k.soup), new THREE.Vector3(0.4, 10.05, 0), "stand", 5, ["forward"]))).toBeLessThan(1e-3);
  });
  test("a slope speeds a slide only along your keys: let go on a roof and it rubs out where you are; hold them downhill and it's as fast as ever", () => {
    const { p, down, tap, step } = rig(plane(35, 60)); p.place(new THREE.Vector3(0, 11.25, 0), -Math.PI / 2, 0); p.vel.set(SPRINT * 1.25, -7, 0); p.move = { at: "air", since: 0.3, dived: false };
    down.add("forward").add("sprint"); tap("slide"); while (!p.grounded) step(); down.clear(); const z = p.pos.z; step(120);
    expect(Math.abs(p.pos.z - z)).toBeLessThan(0.5); expect(p.speed).toBeLessThan(0.1);
    expect(downhill(20).end).toBeCloseTo(12.1, 1); expect(downhill(10).end).toBeCloseTo(12.1, 1);
  });
});
