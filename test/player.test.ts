import { beforeAll, describe, expect, test } from "bun:test";
import * as THREE from "three";
import { Collision } from "../src/engine/world";
import type { Action, Input } from "../src/engine/input";
import { Player } from "../src/game/player";
import { buildKit } from "../src/world/build";
import { MAPS } from "./originals";
import { Kit } from "../src/world/kit";
import { chain } from "../tools/hop";
import { measureClimb } from "../tools/kick";

const pad = () => {
  const down = new Set<Action>(), hit = new Set<Action>();
  return { down, hit, take: (a: Action) => hit.delete(a), axis: (n: Action, p: Action) => (down.has(p) ? 1 : 0) - (down.has(n) ? 1 : 0), tap(a: Action) { hit.add(a); down.add(a); } };
};
type Pad = ReturnType<typeof pad>;
const run = (p: Player, i: Pad, s: number, each?: () => void) => { for (let t = 0; t < s; t += 1 / 60) { p.update(1 / 60, i as unknown as Input, 0, 1); each?.(); } };

/** Presses jump just before a landing, as the jump buffer carries it to the touchdown, for as long as jump is held: hopping the way a player does. Holding it alone doesn't hop. */
const rehop = (p: Player, i: Pad) => { if (i.down.has("jump") && p.vel.y < 0 && p.landsWithin(0.08)) i.hit.add("jump"); };

let world: Collision;
beforeAll(() => {
  const k = new Kit();
  k.slab("cobble", -60, 60, -1, 0, -60, 60);
  k.slab("cobble", 20, 24, 0, 1.6, -4, 4); // ledge
  k.stairs("blocks", -20, 0, 0, "x-", 3, 6, 4); k.slab("blocks", -32, -26, 0, 4, -3, 3);
  k.slab("cobble", 5, 6, 0, 6, -60, -8); // wall for running on, faces x=5
  world = new Collision(k.soup);
});
const at = (x: number, y: number, z: number, yaw = 0) => { const p = new Player(world, "current"); p.spawn(new THREE.Vector3(x, y, z), yaw); run(p, pad(), 0.3); return p; };

describe("movement", () => {
  // Published Phantom Forces numbers, in studs: base walk 14.5, sprint 1.4x, Roblox gravity 196.2. A 5-stud body is 1.78 m.
  const STUD = 1.78 / 5, sprintAt = (z = 40) => { const p = at(0, 0, z), i = pad(); i.down.add("forward").add("sprint"); run(p, i, 0.8); return { p, i }; };
  test("walk and sprint speeds match Phantom Forces", () => {
    const { p, i } = sprintAt(); expect(p.speed / STUD).toBeCloseTo(20.3, 0); i.down.delete("sprint"); run(p, i, 1); expect(p.speed / STUD).toBeCloseTo(14.5, 0); expect(Math.abs(p.pos.y)).toBeLessThan(0.03);
  });
  test("a jump is up and down in about 0.4 s, however briefly you tap", () => {
    const air = (hold: boolean) => { const p = at(0, 0, 40), i = pad(); let t = 0, y = 0; i.tap("jump"); run(p, i, 1 / 60); if (!hold) i.down.delete("jump"); while (p.airborne && t < 2) { run(p, i, 1 / 60, () => (y = Math.max(y, p.pos.y))); t += 1 / 60; if (t > 0.1) i.down.delete("jump"); } return { t, y }; };
    for (const h of [true, false]) { expect(air(h).t).toBeGreaterThan(0.33); expect(air(h).t).toBeLessThan(0.47); expect(air(h).y).toBeCloseTo(4 * STUD, 0); }
  });
  test("changing direction on the ground answers within a tenth of a second", () => { const p = at(0, 0, 0), i = pad(); i.down.add("right"); run(p, i, 0.6); i.down.delete("right"); i.down.add("left"); run(p, i, 0.1); expect(p.vel.x).toBeLessThan(-2); });
  test("one tap slides the whole way, without holding the key", () => {
    const { p, i } = sprintAt(), z = p.pos.z; i.tap("slide"); run(p, i, 0.05); i.down.delete("slide"); expect(p.move.at).toBe("slide"); expect(p.speed).toBeGreaterThan(11); run(p, i, 0.5); expect(p.move.at).toBe("slide"); run(p, i, 0.6); expect(p.move.at).toBe("ground"); expect(z - p.pos.z).toBeGreaterThan(8);
  });
  test("holding sprint steers a slide, letting go keeps it straight, pressing it again cancels", () => {
    const go = (hold: boolean) => { const { p, i } = sprintAt(); i.tap("slide"); if (!hold) i.down.delete("sprint"); run(p, i, 0.5, () => (p.yaw += 0.04)); return { p, i }; };
    expect(go(true).p.vel.x).toBeLessThan(-4); const { p, i } = go(false); expect(Math.abs(p.vel.x)).toBeLessThan(0.5); i.tap("sprint"); run(p, i, 0.03); expect(p.move.at).toBe("ground");
  });
  test("letting go of sprint first lets you slide backwards", () => { const { p, i } = sprintAt(0); i.down.clear(); i.down.add("back"); i.tap("slide"); run(p, i, 0.1); expect(p.move.at).toBe("slide"); expect(p.vel.z).toBeGreaterThan(9); });
  test("crouch toggles, and jumping or sprinting stands you up", () => {
    for (const up of ["jump", "sprint"] as const) { const p = at(0, 0, 40), i = pad(); i.tap("slide"); run(p, i, 0.4); i.down.clear(); expect(p.bodyHeight).toBeLessThan(1.1); i.tap(up); run(p, i, 0.6); expect(p.bodyHeight).toBeGreaterThan(1.7); }
  });
  test("tapping slide in the air lands in a slide", () => { const { p, i } = sprintAt(); i.tap("jump"); run(p, i, 0.1); i.down.delete("jump"); i.tap("slide"); run(p, i, 0.45); expect(p.move.at).toBe("slide"); });
  test("sliding in the air pushes you to slide speed at once, and you land sliding", () => {
    const { p, i } = sprintAt(), run0 = p.speed; i.tap("jump"); run(p, i, 0.12); i.down.delete("jump"); expect(p.speed).toBeCloseTo(run0, 0); i.tap("slide"); run(p, i, 1 / 60); expect(p.move.at).toBe("air"); expect(p.speed).toBeGreaterThan(run0 * 1.6);
    run(p, i, 0.35); expect(p.move.at).toBe("slide"); expect(p.speed).toBeGreaterThan(run0 * 1.6);
  });
  test("the slide lasts until sprint is pressed again, which gets you up running with the speed", () => {
    const land = () => { const q = sprintAt(); q.i.tap("jump"); run(q.p, q.i, 0.12); q.i.down.delete("jump"); q.i.tap("slide"); run(q.p, q.i, 0.35); return q; }, run0 = sprintAt().p.speed;
    const stay = land(); run(stay.p, stay.i, 0.3); expect(stay.p.move.at).toBe("slide");
    const { p, i } = land(), was = p.speed; i.tap("sprint"); run(p, i, 0.2); expect(p.move.at).toBe("ground"); expect(p.bodyHeight).toBeGreaterThan(1.7); expect(p.speed).toBeGreaterThan(run0 + (was - run0) * 0.5); run(p, i, 2.5); expect(p.speed).toBeCloseTo(run0, 0);
  });
  test("pressing sprint before you land gets you up as you touch down", () => { const { p, i } = sprintAt(), run0 = p.speed; i.tap("jump"); run(p, i, 0.12); i.down.delete("jump"); i.tap("slide"); run(p, i, 0.1); i.tap("sprint"); run(p, i, 0.3); expect(p.move.at).toBe("ground"); expect(p.speed).toBeGreaterThan(run0 * 1.4); });
  test("only one push per jump, and none from a walk", () => {
    const { p, i } = sprintAt(); i.tap("jump"); run(p, i, 0.1); i.tap("slide"); run(p, i, 0.05); const s = p.speed; i.tap("slide"); run(p, i, 0.05); expect(p.speed).toBeCloseTo(s, 1);
    const w = at(0, 0, 40), j = pad(); j.down.add("forward"); run(w, j, 0.8); j.tap("jump"); run(w, j, 0.1); j.tap("slide"); run(w, j, 0.05); expect(w.speed / STUD).toBeCloseTo(14.5, 0);
  });
  test("chaining it is much faster than sprinting, and each link builds on the last", () => { const c = chain(4); expect(c.links[0]!).toBeGreaterThan(c.run * 1.6); for (let n = 1; n < 4; n++) expect(c.links[n]!).toBeGreaterThan(c.links[n - 1]!); expect(c.metres / c.seconds).toBeGreaterThan(c.run * 1.5); });
  test("a run carrying slide speed still turns at once", () => { const { p, i } = sprintAt(0); i.tap("slide"); run(p, i, 0.1); i.tap("sprint"); run(p, i, 0.05); p.yaw = -Math.PI / 2; run(p, i, 0.15); expect(p.vel.x).toBeGreaterThan(6); expect(Math.abs(p.vel.z)).toBeLessThan(1.5); });
  test("hops chain: each tap in the air keeps the burst going, until the stamina's gone", () => {
    const { p, i } = sprintAt(55), run0 = p.speed, z = p.pos.z; let air = 9; p.onEvent = (e) => { if (e === "jump") air = 0; }; i.tap("jump"); let low = 9;
    run(p, i, 3, () => { rehop(p, i); air++; if (air === 2) i.down.delete("slide"); if (air === 5) i.tap("slide"); if (p.pos.z < z - 6) low = Math.min(low, p.speed / run0); }); expect(low).toBeGreaterThan(1.3);
  });
  describe("a teleport keeps what you were doing", () => {
    test("a slide comes out a slide, its speed turned the way you went", () => {
      const { p, i } = sprintAt(); i.tap("slide"); run(p, i, 0.1); i.down.delete("slide"); const s = p.speed; p.stepTo(new THREE.Vector3(-15, 0, 20)); expect(p.move.at).toBe("slide"); expect(p.speed).toBeCloseTo(s, 3); expect(p.vel.x).toBeLessThan(-s * 0.4);
      run(p, i, 0.2); expect(p.move.at).toBe("slide"); expect(p.speed).toBeGreaterThan(9);
    });
    test("a hop comes down still a hop, and lands back in the slide", () => { const { p, i } = sprintAt(); i.tap("slide"); run(p, i, 0.1); i.down.delete("slide"); i.tap("jump"); run(p, i, 0.05); i.down.delete("jump"); i.tap("slide"); run(p, i, 1 / 60); const s = p.speed; p.stepTo(new THREE.Vector3(0, 0, 10)); run(p, i, 0.1); expect(p.move.at).toBe("slide"); expect(p.speed).toBeGreaterThan(s * 0.8); });
    test("standing still you arrive standing still", () => { const p = at(0, 0, 40); p.stepTo(new THREE.Vector3(10, 0, 30)); expect(p.speed).toBe(0); expect(p.move.at).toBe("ground"); });
  });
  test("coming out of a slide with sprint held never drops below a run", () => { const { p, i } = sprintAt(), run0 = p.speed; i.tap("slide"); let low = 99; run(p, i, 1.6, () => (low = Math.min(low, p.speed))); expect(p.move.at).toBe("ground"); expect(low).toBeGreaterThan(run0 * 0.95); });
  test("a super jump goes twice as high as a jump", () => { const { p, i } = sprintAt(); let y = 0; i.tap("jump"); run(p, i, 0.2); i.tap("dive"); run(p, i, 0.6, () => (y = Math.max(y, p.pos.y))); expect(y / (4 * STUD)).toBeCloseTo(2, 0); });
  test("diving just after a jump goes higher than a plain jump", () => {
    const peak = (dive: boolean) => { const { p, i } = sprintAt(); let y = 0; i.tap("jump"); run(p, i, 0.05); if (dive) i.tap("dive"); run(p, i, 0.6, () => (y = Math.max(y, p.pos.y))); return y; };
    expect(peak(false)).toBeGreaterThan(1.2); expect(peak(true)).toBeGreaterThan(peak(false) + 0.4);
  });
  test("holding jump into a chest-high ledge climbs it", () => { const p = at(18.5, 0, 0, -Math.PI / 2), i = pad(); i.down.add("forward"); i.tap("jump"); run(p, i, 1); expect(p.pos.y).toBeCloseTo(1.6, 1); expect(p.pos.x).toBeGreaterThan(20); });
  test("stairs can be sprinted up", () => { const p = at(-17, 0, 0, Math.PI / 2), i = pad(); i.down.add("forward").add("sprint"); run(p, i, 1.8); expect(p.pos.y).toBeGreaterThan(3.9); });
  test("wall running only happens with flow legs", () => {
    const go = (legs: "classic" | "flow") => { const p = at(2.6, 0, -14), i = pad(); p.legs = legs; let ran = false; i.down.add("forward").add("sprint").add("right"); run(p, i, 0.4); i.tap("jump"); run(p, i, 1.0, () => (ran ||= p.move.at === "wall")); return ran; };
    expect(go("classic")).toBe(false); expect(go("flow")).toBe(true);
  });
  describe("hopping off walls with flow legs", () => {
    // two walls 4 m apart, facing each other
    let alley: Collision; beforeAll(() => { const k = new Kit(); k.slab("cobble", -60, 60, -1, 0, -60, 60); k.slab("cobble", 2, 3, 0, 30, -60, 60); k.slab("cobble", -3, -2, 0, 30, -60, 60); alley = new Collision(k.soup); });
    const enter = (yaw = -Math.PI / 2, legs: "classic" | "flow" = "flow") => { const p = new Player(alley, "current"), i = pad(), log: string[] = []; p.legs = legs; p.spawn(new THREE.Vector3(-1.5, 0, 40), yaw); p.onEvent = (e) => log.push(e); i.down.add("forward").add("sprint"); run(p, i, 0.2); return { p, i, log }; };
    const press = (p: Player, i: Pad) => { i.tap("jump"); run(p, i, 1 / 60); i.down.delete("jump"); }, until = (p: Player, i: Pad, x: number) => { for (let n = 0; n < 120 && p.pos.x < x; n++) run(p, i, 1 / 60); };
    test("jumping against a wall throws you off it and up", () => { const { p, i } = enter(); press(p, i); until(p, i, 1.3); press(p, i); expect(p.vel.x).toBeLessThan(-6); expect(p.vel.y).toBeGreaterThan(9); run(p, i, 0.2); expect(p.vel.x).toBeLessThan(-4); });
    test("classic legs don't", () => { const { p, i, log } = enter(undefined, "classic"); press(p, i); until(p, i, 1.3); press(p, i); expect(p.vel.x).toBeGreaterThan(-1); expect(log).not.toContain("wall"); });
    test("the speed you had along the wall stays", () => { const { p, i } = enter(-1.1); until(p, i, -0.2); press(p, i); const along = -p.vel.z; until(p, i, 1.25); press(p, i); run(p, i, 0.05); expect(p.vel.x).toBeLessThan(-4); expect(-p.vel.z).toBeGreaterThan(along - 0.6); });
    test("under Core you leave toward where you look, as fast as the kick throws you, and never back into the wall", () => {
      // the wall faces -x; a look is the angle off that, toward -z, and past 90° it points into the wall. No keys held at the press, so only the kick moves you
      const leave = (physics: "current" | "core", look: number) => { const { p, i } = enter(); p.physics = physics; press(p, i); until(p, i, 1.3); const r = (look * Math.PI) / 180; p.yaw = Math.atan2(Math.cos(r), Math.sin(r)); i.down.clear(); press(p, i); return { off: (Math.atan2(-p.vel.z, -p.vel.x) * 180) / Math.PI, speed: Math.hypot(p.vel.x, p.vel.z) }; };
      const thrown = leave("current", 0).speed;
      for (const [look, off] of [[0, 0], [30, 30], [45, 45], [90, 45], [135, 45], [160, 20], [180, 0]] as const) { const l = leave("core", look); expect([look, Math.round(l.off) + 0]).toEqual([look, off]); expect(l.speed).toBeCloseTo(thrown, 1); }
      expect(Math.abs(leave("current", 45).off - leave("current", 0).off)).toBeLessThan(1);
    });
    test("pressing just before you touch still hops, without spending the double jump", () => { const { p, i, log } = enter(); press(p, i); until(p, i, 0.8); press(p, i); expect(log).not.toContain("wall"); run(p, i, 0.12); expect(log).toContain("wall"); expect(log).not.toContain("double"); });
    const climb = (turn: boolean) => { const { p, i } = enter(); let top = 0, wait = 0; press(p, i); for (let n = 0; n < 480; n++) { wait--; if (wait < 0 && 2 - Math.abs(p.pos.x) < 0.7 && p.vel.x * p.pos.x >= 0) { press(p, i); wait = 9; if (turn) p.yaw += Math.PI; } else run(p, i, 1 / 60); top = Math.max(top, p.pos.y); } return top; };
    test("wall to wall climbs, one wall alone runs out", () => { expect(climb(true)).toBeGreaterThan(8); expect(climb(false)).toBeLessThan(5.5); });
    test("a 3.5 m gap climbs reliably from standing with jump alone", () => {
      expect(measureClimb(3.5, "straight", "current").rate).toBeGreaterThanOrEqual(0.9);
    });
    test("going wall to wall makes a run of wall jumps, and one wall alone doesn't", () => { const longest = (turn: boolean) => { const { p, i } = enter(); let wait = 0, row = 0, most = 0; p.onEvent = (e, fresh) => { if (e === "land") row = 0; if (e === "walljump" && fresh) most = Math.max(most, ++row); }; press(p, i); for (let n = 0; n < 200; n++) { wait--; if (wait < 0 && 2 - Math.abs(p.pos.x) < 0.7 && p.vel.x * p.pos.x >= 0) { press(p, i); wait = 9; if (turn) p.yaw += Math.PI; } else run(p, i, 1 / 60); } return most; }; expect(longest(true)).toBeGreaterThan(4); expect(longest(false)).toBe(1); });
    test("a double jump costs stamina, and a tired one doesn't happen", () => { const go = (stamina: number) => { const p = at(0, 0, 40), i = pad(); p.legs = "flow"; const log: string[] = []; p.onEvent = (e) => log.push(e); i.down.add("forward").add("sprint"); press(p, i); run(p, i, 0.15); p.stamina = stamina; press(p, i); run(p, i, 0.05); return { p, log }; }; const fresh = go(1); expect(fresh.log).toContain("double"); expect(fresh.p.stamina).toBeLessThan(0.8); expect(go(0.1).log).not.toContain("double"); });
    test("under Core you can kick off the same wall again, every kick costs stamina, and one you can't pay for doesn't happen", () => {
      // kick off the right-hand wall, then get sent straight back at it in the air
      const go = (stamina: number) => { const { p, i } = enter(); p.physics = "core"; const kicks: number[] = []; p.onEvent = (e) => { if (e === "walljump") kicks.push(p.stamina); }; press(p, i); until(p, i, 1.3); press(p, i); run(p, i, 0.1); p.stamina = stamina; p.vel.x = 8; until(p, i, 1.3); press(p, i); return kicks; };
      const fresh = go(1); expect(fresh).toHaveLength(2); expect(fresh[1]!).toBeLessThan(1 - 0.1);
      expect(go(0.05)).toHaveLength(1);
    });
    // a climb under Core, pressing as each wall comes up: `turn` looks back across the gap after every kick, else you keep facing one wall and get sent back at it
    const rideCore = (turn: boolean, bar: "on" | "off") => {
      const { p, i } = enter(); p.physics = "core"; p.paced = bar === "off"; let kicks = 0, top = 0, wait = 0, low = 1;
      p.onEvent = (e) => { if (e === "walljump") { kicks++; } };
      press(p, i);
      for (let n = 0; n < 480 && p.airborne; n++) { wait--; if (wait < 0 && 2 - Math.abs(p.pos.x) < 0.7 && p.vel.x * p.pos.x >= 0) { press(p, i); wait = 9; if (turn) p.yaw += Math.PI; else { run(p, i, 0.1); p.vel.x = 8; } } else run(p, i, 1 / 60); top = Math.max(top, p.pos.y); low = Math.min(low, p.stamina); }
      return { kicks, top, low };
    };
    test("under Core, going wall to wall costs no stamina, however long it goes on", () => { const on = rideCore(true, "on"); expect(on.kicks).toBeGreaterThan(8); expect(on.low).toBe(1); expect(on.top).toBeGreaterThan(8); });
    test("under Core, climbing one wall runs out after a handful of kicks, and stamina off climbs no more than the bar", () => {
      const on = rideCore(false, "on"), off = rideCore(false, "off");
      expect(on.kicks).toBeGreaterThanOrEqual(4); expect(on.kicks).toBeLessThanOrEqual(7); expect(on.low).toBeLessThan(0.2);
      expect(off.kicks).toBeLessThanOrEqual(on.kicks); expect(off.top).toBeLessThanOrEqual(on.top + 0.01);
      for (const turn of [true, false]) { const a = rideCore(turn, "on"), b = rideCore(turn, "off"); expect(b.kicks).toBeLessThanOrEqual(a.kicks); expect(b.top).toBeLessThanOrEqual(a.top + 0.01); }
    });
    test("nothing to hop off out in the open", () => { const p = at(0, 0, 40), i = pad(); p.legs = "flow"; let off = 0; p.onEvent = (e) => { if (e === "wall") off++; }; i.down.add("forward").add("sprint"); press(p, i); run(p, i, 0.15); press(p, i); run(p, i, 0.2); expect(off).toBe(0); });
  });
  const hopping = (each: (p: Player, i: Pad, t: number) => void, seconds = 4) => { const p = at(0, 0, 50), i = pad(); i.down.add("forward").add("sprint"); run(p, i, 0.6); i.tap("slide"); run(p, i, 0.1); i.down.delete("slide"); i.tap("jump"); let t = 0; run(p, i, seconds, () => { rehop(p, i); each(p, i, (t += 1 / 60)); }); return p; };
  test("a jump pressed just before each landing chains hops without losing the slide's speed", () => {
    let landings = 0; const p = hopping((q) => { q.onEvent = (e) => { if (e === "land") landings++; }; });
    expect(landings).toBeGreaterThan(3); expect(p.speed).toBeGreaterThan(10.5);
  });
  test("letting go of jump ends the hops and friction takes the speed back", () => { const p = hopping((_, i, t) => { if (t > 1) i.down.delete("jump"); }); expect(p.move.at).toBe("ground"); expect(p.speed).toBeLessThan(7.6); });
  test("a hop can be bent around a corner without losing its pace", () => { const p = hopping((q) => { q.yaw += 1.6 / 60; }, 1.5); expect(p.speed).toBeGreaterThan(9); expect(Math.sin(p.yaw) * p.vel.x + Math.cos(p.yaw) * p.vel.z).toBeLessThan(-p.speed * 0.95); });
  const carve = (key: "left" | "right", turn: number, w: boolean, seconds = 3) => hopping((q, i) => { if (!w) i.down.delete("forward"); i.down.add(key); q.yaw += turn / 60; }, seconds);
  test("turning into the strafe key builds speed, with or without forward held", () => {
    const flat = hopping(() => {}, 3).speed; for (const w of [true, false]) { expect(carve("left", 1.4, w).speed).toBeGreaterThan(flat + 2); expect(carve("right", -1.4, w).speed).toBeGreaterThan(flat + 2); }
  });
  test("turning away from the strafe key builds nothing", () => { expect(carve("left", -1.4, true).speed).toBeLessThan(12.2); });
  test("weaving side to side keeps building speed and heads forward", () => {
    let t0 = 0; const p = hopping((q, i, t) => { t0 = t; const left = Math.sin(t * 5) > 0; i.down.delete("forward"); i.down.delete(left ? "right" : "left"); i.down.add(left ? "left" : "right"); q.yaw = Math.cos(t * 5) * -0.4 + 0.4; }, 2.5);
    expect(t0).toBeGreaterThan(2); expect(p.speed).toBeGreaterThan(13); expect(p.vel.z).toBeLessThan(-9);
  });
  test("weaving a plain sprint jump gains some speed without holding forward, but nowhere near a slide", () => {
    const { p, i } = sprintAt(50); i.tap("jump"); let t = 0, low = 99; run(p, i, 3, () => { rehop(p, i); t += 1 / 60; const left = Math.sin(t * 5) > 0; i.down.delete("forward"); i.down.delete(left ? "right" : "left"); i.down.add(left ? "left" : "right"); p.yaw = (1 - Math.cos(t * 5)) * 0.25; low = Math.min(low, p.speed); });
    expect(low).toBeGreaterThan(6.5); expect(p.speed).toBeGreaterThan(8); expect(p.speed).toBeLessThan(10);
  });
  test("a strafe key without turning still dodges sideways out of a sprint jump", () => { const { p, i } = sprintAt(); i.tap("jump"); run(p, i, 0.05); i.down.delete("forward"); i.down.add("left"); run(p, i, 0.25); expect(p.vel.x).toBeLessThan(-4); });
  test("double-tapping sprint and holding it goes exactly as fast as holding it, and costs no stamina", () => {
    const held = sprintAt(), tapped = sprintAt(), { p, i } = tapped; i.down.delete("sprint"); run(p, i, 0.05); i.tap("sprint"); run(p, i, 0.05); i.down.delete("sprint"); run(p, i, 0.05); i.tap("sprint"); run(p, i, 3);
    run(held.p, held.i, 3.2); expect(p.speed).toBeCloseTo(held.p.speed, 5); expect(p.speed / STUD).toBeCloseTo(20.3, 0); expect(p.stamina).toBe(1);
  });
  test("sprinting and hopping never cost stamina", () => { const { p, i } = sprintAt(); run(p, i, 2); i.tap("jump"); run(p, i, 2); expect(p.stamina).toBe(1); });
  test("a tired slide has no push and a tired dive doesn't happen", () => {
    const go = (stamina: number) => { const { p, i } = sprintAt(); p.stamina = stamina; i.tap("slide"); run(p, i, 0.1); return p.speed; }; expect(go(1) - go(0.05)).toBeGreaterThan(3);
    const dive = (stamina: number) => { const { p, i } = sprintAt(); i.tap("jump"); run(p, i, 0.15); p.stamina = stamina; i.tap("dive"); let y = 0; run(p, i, 0.8, () => (y = Math.max(y, p.pos.y))); return y; }; expect(dive(1)).toBeGreaterThan(dive(0.05) + 0.3);
  });
  test("in the last half-minute the bar goes twice as far", () => {
    const slide = (stout: number) => { const { p, i } = sprintAt(); p.stout = stout; i.tap("slide"); run(p, i, 0.1); return 1 - p.stamina; };
    expect(slide(2)).toBeCloseTo(slide(1) / 2, 2);
  });
  test("with endless stamina the bar stays full while you slide and dive", () => { const { p, i } = sprintAt(); p.tireless = true; i.tap("slide"); run(p, i, 0.3); expect(p.stamina).toBe(1); i.tap("jump"); run(p, i, 0.15); i.tap("dive"); run(p, i, 0.5); expect(p.stamina).toBe(1); });
  test("with stamina off, a move too soon after the last does nothing", () => {
    const dive = (wait: number) => { const r = at(0, 0, 40), j = pad(), log: string[] = []; r.paced = true; r.legs = "flow"; r.onEvent = (e) => log.push(e); j.down.add("forward").add("sprint"); run(r, j, 0.5); j.tap("jump"); run(r, j, 0.1); j.down.delete("jump"); j.tap("jump"); run(r, j, 1 / 60); j.down.delete("jump"); expect(log).toContain("double"); r.stamina = wait; j.tap("dive"); run(r, j, 0.05); return log.includes("dive"); };
    expect(dive(0.5)).toBe(false); expect(dive(1)).toBe(true);
  });
  test("stamina on always goes at least as far as stamina off, however fast you chain", () => { for (const again of [0.02, 0.1, 0.3, 0.6]) for (const n of [2, 6, 12, 30]) expect(chain(n, 120, "on", again).metres).toBeGreaterThanOrEqual(chain(n, 120, "off", again).metres - 0.01); });
  test("Core with stamina on always goes at least as far as with stamina off", () => {
    for (const again of [0.02, 0.1, 0.3, 0.6]) {
      for (const links of [2, 6, 12, 30]) {
        expect(chain(links, 120, "on", again, "core").metres).toBeGreaterThanOrEqual(chain(links, 120, "off", again, "core").metres - 0.01);
      }
    }
  });
  test("a super jump goes highest when pressed near the top of the jump", () => { const top = (wait: number) => { const { p, i } = sprintAt(); i.tap("jump"); run(p, i, wait); i.down.delete("jump"); i.tap("dive"); let y = 0; run(p, i, 1, () => (y = Math.max(y, p.pos.y))); return y; }; expect(top(0.17)).toBeGreaterThan(top(0.05) + 0.1); });
  test("tapping sprint just after hopping out of a slide adds speed once", () => {
    const hop = (tap: boolean) => { const { p, i } = sprintAt(); i.tap("slide"); run(p, i, 0.1); i.down.delete("sprint"); i.tap("jump"); run(p, i, 0.05); i.down.delete("jump"); if (tap) { i.tap("sprint"); run(p, i, 0.04); i.down.delete("sprint"); i.tap("sprint"); } run(p, i, 0.06); return p.speed; };
    const gain = (hop(true) - hop(false)) / STUD; expect(gain).toBeGreaterThan(1.5); expect(gain).toBeLessThan(3.2);
  });
  test("speed has a ceiling however you chain slides, dives, and hops", () => {
    let top = 0; hopping((q, i, t) => { const n = Math.round(t * 60); if (n % 14 === 0) i.tap("slide"); if (n % 23 === 0) i.tap("dive"); i.down.add("left"); q.yaw += 1.4 / 60; top = Math.max(top, q.speed); }, 12); expect(top).toBeLessThan(16);
  });
  describe("pointing the orb to step to", () => {
    const point = (x: number, y: number, z: number, yaw: number, pitch: number) => { const p = at(x, y, z, yaw); p.pitch = pitch; return p.point(30)?.to ?? null; }, EAST = -Math.PI / 2;
    test("it's on the ground you look at", () => { for (const d of [3, 10, 25]) { const to = point(0, 0, 40, 0, -Math.atan(1.62 / d))!; expect(40 - to.z).toBeCloseTo(d, 0); expect(to.y).toBeCloseTo(0, 1); } });
    test("it stops at 30 m, on the ground below, however far you look", () => { for (const pitch of [-0.02, 0, 0.3]) { const far = 40 - point(0, 0, 40, 0, pitch)!.z; expect(far).toBeLessThan(30.1); expect(far).toBeGreaterThan(30 * Math.cos(pitch) - 0.5); } });
    test("looking at a wall puts it at the foot, never through", () => { for (const pitch of [0, 0.5]) { const to = point(0, 0, -20, EAST, pitch)!; expect(to.x).toBeLessThan(4.7); expect(to.x).toBeGreaterThan(3.5); expect(to.y).toBeCloseTo(0, 1); } });
    test("looking near the top of a wall puts it on top, and over the top puts it beyond", () => { const up = point(12, 0, 0, EAST, -0.03)!; expect(up.y).toBeCloseTo(1.6, 1); expect(up.x).toBeGreaterThan(20); const over = point(12, 0, 0, EAST, 0.1)!; expect(over.x).toBeGreaterThan(24); expect(over.y).toBeCloseTo(0, 1); });
    test("it never squeezes into the gap under an invisible wall", () => { const k = new Kit(); k.slab("cobble", -30, 30, -1, 0, -30, 30); k.slab("cobble", -30, 30, 0, 4, -30, -10); k.clip(-30, 30, 4.01, 12, -30, -10.05); const p = new Player(new Collision(k.soup), "current"); p.spawn(new THREE.Vector3(0, 0.02, 0), 0); for (p.pitch = 0; p.pitch < 0.6; p.pitch += 0.002) expect(p.point(30)!.to.z).toBeGreaterThan(-10); });
    test("arriving puts you there still running", () => { const p = at(0, 0, 40), i = pad(); i.down.add("forward").add("sprint"); run(p, i, 0.5); const from = p.pos.clone(), s = p.speed; expect(p.stepTo(new THREE.Vector3(3, 0, 32)).distanceTo(from)).toBe(0); expect(p.pos.distanceTo(new THREE.Vector3(3, 0, 32))).toBe(0); expect(p.speed).toBeCloseTo(s, 3); expect(p.move.at).toBe("ground"); });
  });
});

describe("getting past the end of something", () => {
  // a rail across the way at two heights, like the ones on the fire stairs, ending at x = 0; you're running at it toward -z
  const rail = () => { const k = new Kit(); k.slab("cobble", -30, 30, -1, 0, -30, 30); for (const y of [0.5, 0.92]) k.slab("cobble", -20, 0, y - 0.022, y + 0.022, -0.022, 0.022); return new Collision(k.soup); };
  const go = (w: Collision, x: number, z: number, s: number, held: Action[] = ["forward", "sprint"], aim = 0) => { const p = new Player(w, "current"), i = pad(); p.spawn(new THREE.Vector3(x, 0.02, z), 0); for (const a of held) i.down.add(a); for (let t = 0; t < s; t += 1 / 60) p.update(1 / 60, i as unknown as Input, aim, 1); return p; };
  test("sprinting into the end of a rail carries you round it", () => { const w = rail(), clear = go(w, 3, 6, 1.5).pos.z; for (let x = -0.18; x < 0.34; x += 0.05) { const p = go(w, x, 6, 1.5); expect(p.pos.z).toBeLessThan(clear + 1); expect(Math.abs(p.pos.x - x)).toBeLessThan(0.7); } });
  test("so does walking off from a standstill against it", () => { for (let x = -0.18; x < 0.34; x += 0.05) expect(go(rail(), x, 0.4, 1, ["forward"]).pos.z).toBeLessThan(-1); });
  test("the middle of a rail still stops you where you hit it", () => { const p = go(rail(), -5, 6, 2); expect(p.pos.z).toBeGreaterThan(0.3); expect(p.pos.x).toBeCloseTo(-5, 2); });
  test("aiming or crouched, you stay where you put yourself", () => { expect(go(rail(), 0, 0.4, 1, ["forward"], 1).pos.z).toBeGreaterThan(0.1); const p = new Player(rail(), "current"), i = pad(); p.spawn(new THREE.Vector3(0, 0.02, 0.4), 0); run(p, i, 0.2); i.tap("slide"); run(p, i, 0.4); i.down.add("forward"); run(p, i, 1); expect(p.bodyHeight).toBeLessThan(1.1); expect(p.pos.z).toBeGreaterThan(0.1); });
  test("it never takes you over an edge to get past", () => { const k = new Kit(); k.slab("cobble", -30, 0.05, -1, 0, -30, 30); k.slab("cobble", -30, 30, -9, -8, -30, 30); k.slab("cobble", -20, 0, 0, 3, -0.1, 0.1); const p = go(new Collision(k.soup), -0.1, 3, 2); expect(p.pos.y).toBeGreaterThan(-0.1); expect(p.pos.z).toBeGreaterThan(0.3); });
});

describe("climbing out of a window", () => {
  // you're indoors at z > 0, in front of a wall that goes on up, with one gap in it: `w` wide, from `lo` to `hi`
  const room = (lo = 1, hi = 2.2, w = 1, more?: (k: Kit) => void) => { const k = new Kit(); k.slab("cobble", -30, 30, -1, 0, -30, 30); k.slab("cobble", -20, -w / 2, 0, 5, -0.2, 0.2); k.slab("cobble", w / 2, 20, 0, 5, -0.2, 0.2); k.slab("cobble", -w / 2, w / 2, 0, lo, -0.2, 0.2); k.slab("cobble", -w / 2, w / 2, hi, 5, -0.2, 0.2); more?.(k); return new Collision(k.soup); };
  const jump = (c: Collision, x = 0, z = 0.9, yaw = 0, s = 1.4) => { const p = new Player(c, "current"), i = pad(); p.spawn(new THREE.Vector3(x, 0.02, z), yaw); run(p, pad(), 0.2); i.down.add("forward"); i.tap("jump"); run(p, i, s); return p; };
  test("jumping at it takes you out the other side, back on your feet", () => { for (const [lo, hi] of [[0.5, 1.7], [1, 2.1], [1.1, 2.7], [1.8, 3]] as const) { const p = jump(room(lo, hi)); run(p, pad(), 0.6); expect(p.pos.z).toBeLessThan(-1); expect(p.pos.y).toBeLessThan(0.1); expect(p.bodyHeight).toBeGreaterThan(1.7); } });
  test("so does being a bit off to one side, or at an angle", () => { for (const x of [-0.5, -0.25, 0.25, 0.5]) expect(jump(room(), x).pos.z).toBeLessThan(-1); for (const yaw of [-0.4, 0.4]) expect(jump(room(), 0, 0.7, yaw).pos.z).toBeLessThan(-1); });
  test("and running at it from across the room", () => { const p = new Player(room(), "current"), i = pad(); p.spawn(new THREE.Vector3(0, 0.02, 6), 0); i.down.add("forward").add("sprint"); run(p, i, 0.7); i.tap("jump"); run(p, i, 1); expect(p.pos.z).toBeLessThan(-1); });
  test("walking into it without jumping keeps you in", () => { const p = new Player(room(), "current"), i = pad(); p.spawn(new THREE.Vector3(0, 0.02, 0.9), 0); i.down.add("forward"); run(p, i, 1.4); expect(p.pos.z).toBeGreaterThan(0.4); });
  test("a gap you wouldn't fit through keeps you in, and so do bars, glass, and the edge of the map", () => {
    const shut = [room(1, 1.8), room(1, 2.2, 0.5), room(1, 2.2, 1, (k) => k.slab("cobble", -0.02, 0.02, 1, 2.2, -0.02, 0.02)), room(1, 2.2, 1, (k) => k.slab("cobble", -0.5, 0.5, 1, 2.2, -0.01, 0.01)), room(1, 2.2, 1, (k) => k.clip(-20, 20, 0, 9, -9, -0.3))];
    for (const c of shut) for (const x of [-0.3, 0, 0.3]) expect(jump(c, x, 0.9, 0, 2).pos.z).toBeGreaterThan(0.2);
  });
  test("you're never left standing with your head in the wall", () => { for (let hi = 2.1; hi < 3; hi += 0.1) { const c = room(1, hi), p = new Player(c, "current"), i = pad(); p.spawn(new THREE.Vector3(0, 0.02, 0.9), 0); run(p, pad(), 0.2); i.down.add("forward"); i.tap("jump"); run(p, i, 1.4); expect(p.pos.z).toBeLessThan(-1); } });
});

describe("kerbs and steps", () => {
  // a lip across the way at z = 0, `h` tall and a metre deep, with open floor beyond; you run at it toward -z
  const lip = (h: number, roof?: number) => { const k = new Kit(); k.slab("cobble", -30, 30, -1, 0, -30, 30); k.slab("cobble", -20, 20, 0, h, -1, 0); if (roof) k.slab("cobble", -20, 20, roof, roof + 0.2, -3, 0); return new Collision(k.soup); };
  const go = (w: Collision, s: number, held: Action[] = ["forward", "sprint"]) => { const p = new Player(w, "current"), i = pad(); p.spawn(new THREE.Vector3(0, 0.02, 4), 0); for (const a of held) i.down.add(a); let slow = 99; for (let t = 0; t < s; t += 1 / 60) { p.update(1 / 60, i as unknown as Input, 0, 1); if (t > 0.5) slow = Math.min(slow, p.speed); } return { p, slow }; };
  test("you run over a kerb without breaking stride", () => { for (const h of [0.15, 0.3, 0.42]) { const { p, slow } = go(lip(h), 1.5); expect(p.pos.z).toBeLessThan(-2); expect(slow).toBeGreaterThan(5); } });
  test("and walk up one from a standstill against it", () => { const { p } = go(lip(0.3), 1, ["forward"]); expect(p.pos.z).toBeLessThan(-0.5); });
  test("anything taller than a step still stops you", () => { const { p } = go(lip(0.7), 1.5); expect(p.pos.z).toBeGreaterThan(0.3); });
  test("but a low wall with a drop behind it still keeps you in", () => { const k = new Kit(); k.slab("cobble", -30, 30, -1, 0, -0.2, 30); k.slab("cobble", -30, 30, -9, -8, -30, 30); k.slab("cobble", -20, 20, 0, 0.3, -0.25, 0); const { p } = go(new Collision(k.soup), 2); expect(p.pos.y).toBeGreaterThan(-0.1); expect(p.pos.z).toBeGreaterThan(0.3); });
  test("not when there's no room to stand on top", () => { const { p } = go(lip(0.3, 1.9), 1.5); expect(p.pos.z).toBeGreaterThan(0.3); });
});

test("a fast mantle never lands you behind the edge of the map", () => {
  const k = new Kit(); k.slab("cobble", -30, 30, -1, 0, -30, 30); k.slab("cobble", 4, 10, 0, 1.6, -30, 30); k.clip(4.05, 10, -1, 14, -30, 30); const w = new Collision(k.soup);
  for (let x = 1; x < 3.6; x += 0.1) for (let a = 0.05; a < 1.5; a += 0.05) {
    const p = new Player(w, "current"), i = pad(), yaw = -a; p.spawn(new THREE.Vector3(x, 0.3, 0), yaw); p.vel.set(Math.sin(a) * 12, 3, -Math.cos(a) * 12); i.down.add("forward").add("sprint"); i.tap("jump"); run(p, i, 0.6); expect(p.pos.x).toBeLessThan(4.05);
  }
});

for (const def of MAPS) test(`${def.id}: a random walk never falls out of the world`, () => {
  const w = new Collision(buildKit(def).soup);
  for (let s = 0; s < 24; s++) {
    const p = new Player(w, "current"), sp = def.spawns[s % 2 as 0 | 1][s % 6]!; p.legs = "flow"; p.spawn(new THREE.Vector3(...sp), s); let seed = s * 77 + 1; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const i = pad(); i.down.add("forward").add("sprint");
    for (let n = 0; n < 60; n++) { p.yaw += (rnd() - 0.5) * 2.4; if (rnd() < 0.5) i.tap("jump"); if (rnd() < 0.4) i.tap("slide"); if (rnd() < 0.2) i.tap("dive"); if (rnd() < 0.3) { p.pitch = (rnd() - 0.5) * 1.6; if (rnd() < 0.5) { const way = p.point(30); if (way) p.stepTo(way.to); } } run(p, i, 0.4); i.down.delete("jump"); i.down.delete("slide"); }
    expect(p.pos.y).toBeGreaterThan(def.bounds.min[1] - 0.1); expect(p.pos.x).toBeGreaterThan(def.bounds.min[0]); expect(p.pos.x).toBeLessThan(def.bounds.max[0]); expect(p.pos.z).toBeGreaterThan(def.bounds.min[2]); expect(p.pos.z).toBeLessThan(def.bounds.max[2]);
  }
}, 180_000);

test("a mantle never puts you inside an invisible wall that sits on top of the ledge", () => {
  // like the roof of the freighter's bridge: the box that keeps you off it stands a little proud of the wall below
  const k = new Kit(); k.slab("cobble", -30, 30, -1, 0, -30, 30); k.slab("cobble", 4, 10, 0, 2.6, -30, 30); k.clip(3.65, 10, 2.6, 8, -30, 30); const w = new Collision(k.soup);
  for (let x = 3.3; x < 3.7; x += 0.03) for (const lean of [-0.3, 0, 0.3]) {
    const p = new Player(w, "current"), i = pad(); p.spawn(new THREE.Vector3(x, 0.02, 0), -Math.PI / 2 + lean); run(p, pad(), 0.2); i.down.add("forward"); i.tap("jump"); run(p, i, 0.2); i.tap("jump"); run(p, i, 1.2); expect(p.pos.y).toBeLessThan(1);
  }
});
test("running or sliding off the end of a step never throws you sideways", () => {
  // a kerb a third of a metre high that ends at x = 0; you run along it near its front edge and off the end, where the edge you were hanging over would end up inside you
  const k = new Kit(); k.slab("cobble", -30, 30, -1, 0, -30, 30); k.slab("cobble", -10, 0, 0, 0.33, 0, 10); const w = new Collision(k.soup);
  for (let z = -0.3; z < 0.31; z += 0.02) for (const slide of [false, true]) {
    const p = new Player(w, "current"), i = pad(); p.spawn(new THREE.Vector3(-3, 0.4, z), -Math.PI / 2); run(p, pad(), 0.3); i.down.add("forward").add("sprint"); let worst = 0; const was = p.pos.clone();
    run(p, i, 1.2, () => { if (slide && p.pos.x > -0.6 && p.move.at === "ground") i.tap("slide"); worst = Math.max(worst, Math.hypot(p.pos.x - was.x, p.pos.z - was.z) - p.speed / 60); was.copy(p.pos); }); expect(worst).toBeLessThan(0.05);
  }
});

describe("the end of a grapple", () => {
  // a tall wall at x=40..42 that faces -x, with a roof at y=8, and a tall pillar at x=60..62 with no top in reach
  const place = (hookY: number, x = 36) => {
    const k = new Kit(); k.slab("cobble", 0, 100, -1, 0, -20, 20); k.slab("cobble", 40, 42, 0, 8, -3, 3); k.slab("cobble", 60, 62, 0, 30, -3, 3);
    const w = new Collision(k.soup), p = new Player(w, "current"); p.spawn(new THREE.Vector3(x, 0, 0), Math.PI / 2 * 3); run(p, pad(), 0.2);
    p.yaw = Math.atan2(-1, 0); p.hook(new THREE.Vector3(x + 4 - 0.05, hookY, 0)); return { p, i: pad() };
  };
  test("reeling in against a wall just under its roof ends standing on the roof, still moving", () => {
    const { p, i } = place(6.5); let out = 0, was = false; run(p, i, 3, () => { was ||= p.move.at === "mantle"; if (was && !out && p.move.at === "ground") out = p.speed; });
    expect(p.move.at).toBe("ground"); expect(p.pos.y).toBeCloseTo(8, 1); expect(p.pos.x).toBeGreaterThan(40); expect(out).toBeGreaterThan(7);
  });
  test("jumping off the rope near the top gets you up too", () => {
    const { p, i } = place(6.5); run(p, i, 0.3); i.tap("jump"); run(p, i, 3); expect(p.move.at).toBe("ground"); expect(p.pos.y).toBeCloseTo(8, 1);
  });
  test("with no top in reach, the release is a bigger hop (the old five metres a second was 8.5 m of rise here) and nothing more", () => {
    const { p, i } = place(8, 56); let was = false, rise = 0, from = 0; run(p, i, 3, () => { was ||= p.move.at === "mantle"; if (p.move.at === "air" && !from) from = p.pos.y; if (from) rise = Math.max(rise, p.pos.y - from); });
    expect(was).toBe(false); expect(p.pos.x).toBeLessThan(60); expect(rise).toBeGreaterThan(9.5);
  });
  test("letting go with rope still to reel throws you where you're looking, harder the more rope was left", () => {
    const kick = (y: number) => { const { p, i } = place(y, 10); run(p, i, 0.1); const was = p.vel.x; i.tap("jump"); run(p, i, 1 / 60); expect(p.move.at).toBe("air"); return p.vel.x - was; };
    const far = kick(30), near = kick(5);
    expect(far).toBeGreaterThan(12); expect(near).toBeLessThan(far - 8);
  });
  test("letting go throws you whole however fast you already go, and never past the speed limit", () => {
    const after = (speed: number) => { const { p, i } = place(30, 10); run(p, i, 0.1); p.vel.setLength(speed); i.tap("jump"); run(p, i, 1 / 60); return p.vel.length(); };
    expect(after(8)).toBeGreaterThan(8 + 15); expect(after(20)).toBeGreaterThan(33); expect(after(33.5)).toBeLessThan(34.5);
  });
  test("letting go says how hard it threw you: most with lots of rope left, nothing at the end of it", () => {
    const strength = (y: number, letGo: boolean) => { const { p, i } = place(y, 10); let said = -1; p.onEvent = (e, k) => { if (e === "unhook") said = k; }; run(p, i, 0.1); if (letGo) i.tap("jump"); run(p, i, letGo ? 1 / 60 : 3); return said; };
    const far = strength(30, true), near = strength(5, true), end = strength(8, false);
    expect(far).toBeGreaterThan(0.8); expect(far).toBeLessThanOrEqual(1); expect(near).toBeLessThan(far - 0.4); expect(end).toBe(0);
  });
  describe("letting go early on open ground", () => {
    // sprint, hook a point 20 m ahead and 8 m up, let go with jump after `reel` s looking `pitch` up: how far and how high the throw carries you from where you let go
    const open = (() => { const k = new Kit(); k.slab("cobble", -200, 200, -1, 0, -200, 200); return new Collision(k.soup); })();
    const sling = (reel: number, pitch: number) => {
      const p = new Player(open, "current"), i = pad(); p.legs = "flow"; p.place(new THREE.Vector3(0, 0, 150), 0, 0); i.down.add("forward").add("sprint"); run(p, i, 1);
      p.hook(new THREE.Vector3(0, 9.6, p.pos.z - 20)); run(p, i, reel); expect(p.move.at).toBe("hook"); p.pitch = pitch; i.hit.add("jump"); run(p, i, 1 / 60);
      const y = p.pos.y, z = p.pos.z; let peak = 0; run(p, i, 6, () => { if (p.airborne) peak = Math.max(peak, p.pos.y - y); }); return { flown: z - p.pos.z, peak };
    };
    test("throws you well up and a long way, more than the old throw did (3 m up, 26 m along), even with a sprint's worth of speed already", () => {
      const s = sling(0.2, 0.25); expect(s.peak).toBeGreaterThan(4); expect(s.flown).toBeGreaterThan(35);
    });
    test("an early release flings you further and higher than a late one, with less rope left to give", () => {
      const early = sling(0.2, 0.25), late = sling(0.8, 0.25); expect(early.flown).toBeGreaterThan(late.flown + 1.5); expect(early.peak).toBeGreaterThan(late.peak + 0.5);
    });
    test("looking higher as you let go throws you higher and further", () => {
      const flat = sling(0.3, 0), up = sling(0.3, 0.6); expect(up.peak).toBeGreaterThan(flat.peak + 1); expect(up.flown).toBeGreaterThan(flat.flown);
    });
    test("letting go while looking at a spot on the ground comes down there, not past it, holding forward the whole way", () => {
      // where you first touch down, past the spot `ahead` m in front of where you let go: with the throw aimed, and with it whole
      const past = (ahead: number, aiming: boolean) => {
        const p = new Player(open, "current"), i = pad(); p.legs = "flow"; p.place(new THREE.Vector3(0, 0, 150), 0, 0); i.down.add("forward").add("sprint"); run(p, i, 1);
        p.hook(new THREE.Vector3(0, 9.6, p.pos.z - 30)); run(p, i, 0.2); const spot = p.pos.z - ahead, eye = p.eyePos(); p.pitch = -Math.atan2(eye.y, ahead);
        Player.aiming = aiming; i.hit.add("jump"); run(p, i, 1 / 60); Player.aiming = true; let at = NaN; run(p, i, 6, () => { if (Number.isNaN(at) && !p.airborne) at = spot - p.pos.z; }); return at;
      };
      for (const ahead of [12, 25]) { expect(past(ahead, true)).toBeLessThan(3); expect(past(ahead, false)).toBeGreaterThan(past(ahead, true) + 5); }
    });
  });
  describe("getting where you hooked grabs the top and climbs over", () => {
    // a 10 m block from x=40, a run up from x=20
    const reach = (at: THREE.Vector3) => {
      const k = new Kit(); k.slab("cobble", -100, 100, -1, 0, -50, 50); k.slab("cobble", 40, 60, 0, 10, -20, 20);
      const p = new Player(new Collision(k.soup), "current"); p.spawn(new THREE.Vector3(20, 0, 0), 0); p.yaw = Math.atan2(-1, 0); run(p, pad(), 0.2); p.hook(at); run(p, pad(), 4); return p;
    };
    test("from a hook four and a half metres under the top", () => { const p = reach(new THREE.Vector3(39.95, 5.5, 0)); expect(p.pos.y).toBeCloseTo(10, 1); expect(p.pos.x).toBeGreaterThan(40); });
    test("from a hook low on a wall, which drags you along the ground on the way and doesn't drop you there", () => {
      const k = new Kit(); k.slab("cobble", -100, 100, -1, 0, -50, 50); k.slab("cobble", 40, 60, 0, 4, -20, 20);
      const p = new Player(new Collision(k.soup), "current"); p.spawn(new THREE.Vector3(0, 0, 0), 0); p.yaw = Math.atan2(-1, 0); run(p, pad(), 0.2); p.hook(new THREE.Vector3(39.95, 1, 0)); run(p, pad(), 4);
      expect(p.pos.y).toBeCloseTo(4, 1); expect(p.pos.x).toBeGreaterThan(40);
    });
    test("from a hook on the roof past the lip, which you'd never reach from under it", () => {
      for (const x of [43, 52]) { const p = reach(new THREE.Vector3(x, 10, 0)); expect(p.pos.y).toBeCloseTo(10, 1); expect(p.pos.x).toBeGreaterThan(40); }
    });
  });
  test("a roof out of reach isn't climbed to", () => {
    const k = new Kit(); k.slab("cobble", 0, 100, -1, 0, -20, 20); k.slab("cobble", 40, 42, 0, 14, -3, 3);
    const p = new Player(new Collision(k.soup), "current"); p.spawn(new THREE.Vector3(36, 0, 0), 0); run(p, pad(), 0.2); p.hook(new THREE.Vector3(39.95, 6, 0)); let was = false; run(p, pad(), 3, () => { was ||= p.move.at === "mantle"; }); expect(was).toBe(false); expect(p.pos.y).toBeLessThan(13);
  });
});
