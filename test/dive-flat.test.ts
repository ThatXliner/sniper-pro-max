import { beforeAll, describe, expect, test } from "bun:test";
import * as THREE from "three";
import type { Action, Input } from "../src/engine/input";
import { Collision } from "../src/engine/world";
import { Player } from "../src/game/player";
import { Kit } from "../src/world/kit";

/** Dives and hops under Current physics: a dive lays you flat, and holding jump doesn't hop on landing. Keys as a person holds and taps them. */
const pad = () => {
  const down = new Set<Action>(), hit = new Set<Action>();
  return { down, hit, take: (a: Action) => hit.delete(a), axis: (n: Action, p: Action) => (down.has(p) ? 1 : 0) - (down.has(n) ? 1 : 0), tap(a: Action) { hit.add(a); down.add(a); } };
};
type Pad = ReturnType<typeof pad>;
const run = (p: Player, i: Pad, s: number, each?: () => void) => { for (let t = 0; t < s; t += 1 / 60) { p.update(1 / 60, i as unknown as Input, 0, 1); each?.(); } };

let world: Collision;
beforeAll(() => { const k = new Kit(); k.slab("cobble", -80, 80, -1, 0, -120, 80); world = new Collision(k.soup); });
const sprinting = (z = 60) => { const p = new Player(world, "current"), i = pad(); p.spawn(new THREE.Vector3(0, 0, z), 0); run(p, i, 0.3); i.down.add("forward").add("sprint"); run(p, i, 1); return { p, i }; };
/** Plays until you're falling and about to land, then calls `before` and stops. Says whether it got there. */
const untilLanding = (p: Player, i: Pad, before: () => void, limit = 3) => {
  for (let t = 0; t < limit; t += 1 / 60) { if (p.move.at === "air" && p.vel.y < 0 && p.landsWithin(0.08)) { before(); return true; } p.update(1 / 60, i as unknown as Input, 0, 1); }
  return false;
};

describe("a dive from a sprint or a slide", () => {
  test("lays you flat and stops you within a moment", () => {
    const { p, i } = sprinting(), was = p.speed; expect(was).toBeGreaterThan(6);
    i.tap("dive"); run(p, i, 1 / 60); expect(p.prone).toBe(true); expect(p.move.at).toBe("ground");
    run(p, i, 0.25); expect(p.speed).toBeLessThan(was * 0.6); run(p, i, 0.6); expect(p.speed).toBeLessThan(0.2); expect(p.prone).toBe(true); expect(p.bodyHeight).toBeLessThan(1);
  });
  test("throws you nowhere: no hop up and no lunge forward", () => {
    const { p, i } = sprinting(), z = p.pos.z, was = p.speed; let high = 0; i.tap("dive"); run(p, i, 1.2, () => { high = Math.max(high, p.pos.y); });
    expect(high).toBeLessThan(0.05); expect(z - p.pos.z).toBeLessThan(was * 0.6);
  });
  test("works from a slide, and a standstill dive does nothing", () => {
    const { p, i } = sprinting(); i.tap("slide"); run(p, i, 0.1); expect(p.move.at).toBe("slide"); i.tap("dive"); run(p, i, 0.05); expect(p.prone).toBe(true); expect(p.move.at).toBe("ground"); run(p, i, 0.8); expect(p.speed).toBeLessThan(0.2);
    const q = new Player(world, "current"), j = pad(); q.spawn(new THREE.Vector3(0, 0, 60), 0); run(q, j, 0.5); j.tap("dive"); run(q, j, 0.2); expect(q.prone).toBe(false);
  });
  test("costs nothing, with stamina on or off", () => {
    for (const paced of [false, true]) { const { p, i } = sprinting(); p.paced = paced; run(p, i, 0.2); const was = p.stamina; i.tap("dive"); run(p, i, 0.1); expect([paced, p.prone, p.stamina]).toEqual([paced, true, was]); }
  });
  test("jump or sprint stands you up, and the sooner you do, the more speed is left", () => {
    for (const up of ["jump", "sprint"] as const) { const { p, i } = sprinting(); i.tap("dive"); run(p, i, 0.1); const lying = p.speed; i.tap(up); run(p, i, 0.05); expect([up, p.prone]).toEqual([up, false]); run(p, i, 0.3); expect(p.speed).toBeGreaterThan(Math.min(lying, 1)); }
    const soon = sprinting(), late = sprinting(); soon.i.tap("dive"); late.i.tap("dive"); run(soon.p, soon.i, 0.1); run(late.p, late.i, 0.3); soon.i.tap("sprint"); late.i.tap("sprint"); run(soon.p, soon.i, 0.4); run(late.p, late.i, 0.4);
    expect(soon.p.speed).toBeGreaterThan(late.p.speed);
  });
});

describe("holding jump", () => {
  /** Sprints, jumps and keeps jump held to the landing, pressing it again just before the touchdown if `press`. Says how many jumps there were. */
  const landing = (press: boolean) => { const { p, i } = sprinting(); let jumps = 0, before = 0; p.onEvent = (e) => { if (e === "jump") jumps++; }; i.tap("jump"); run(p, i, 0.05); untilLanding(p, i, () => { before = jumps; if (press) i.tap("jump"); }); run(p, i, 0.15); return { p, jumps, before }; };
  test("doesn't hop again on landing", () => { const r = landing(false); expect(r.jumps).toBe(1); expect(r.p.move.at).toBe("ground"); });
  test("a press just before the landing does, with every bit of the speed", () => { const held = landing(false), r = landing(true); expect(r.jumps).toBe(2); expect(r.p.move.at).toBe("air"); expect(r.p.speed).toBeGreaterThan(held.p.speed - 0.01); });
  test("a press that comes too soon is lost", () => { const { p, i } = sprinting(); let jumps = 0; p.onEvent = (e) => { if (e === "jump") jumps++; }; i.tap("jump"); run(p, i, 0.1); i.down.delete("jump"); i.tap("jump"); i.down.delete("jump"); run(p, i, 1.5); expect(jumps).toBe(1); });
});

describe("a dive in the air", () => {
  /** A sprint jump, and a dive `wait` seconds into it, holding `key` for the way to go. */
  const dived = (wait = 0.2, key: Action = "forward") => { const { p, i } = sprinting(); i.tap("jump"); i.down.delete("jump"); run(p, i, wait); i.down.delete("forward"); i.down.add(key); i.tap("dive"); return { p, i }; };
  test("lands you flat instead of in a slide, and the ground stops you", () => {
    const { p, i } = dived(); let slid = false; p.onEvent = (e) => { if (e === "slide") slid = true; }; run(p, i, 3, () => { if (p.grounded) i.down.delete("dive"); }); expect(slid).toBe(false); expect(p.prone).toBe(true); expect(p.speed).toBeLessThan(0.2);
  });
  test("a sprint pressed on the way down does nothing, one after landing stands you up", () => {
    const { p, i } = dived(); expect(untilLanding(p, i, () => i.tap("sprint"))).toBe(true); run(p, i, 0.1); expect(p.grounded).toBe(true); expect(p.prone).toBe(true);
    i.tap("sprint"); run(p, i, 0.1); expect(p.prone).toBe(false);
  });
  test("a jump pressed on the way down is lost, as it is when you're flat", () => {
    const { p, i } = dived(); let jumps = 0; p.onEvent = (e) => { if (e === "jump") jumps++; }; untilLanding(p, i, () => i.tap("jump")); run(p, i, 0.1); expect(jumps).toBe(0); expect(p.prone).toBe(true);
  });
  test("keeps its throw and its height: the later you press it, the higher you go", () => {
    const top = (wait: number) => { const { p, i } = dived(wait); let y = 0; run(p, i, 1, () => { y = Math.max(y, p.pos.y); }); return y; };
    expect(top(0.2)).toBeGreaterThan(top(0.02)); expect(top(0.2)).toBeGreaterThan(1.8 * 1.0);
  });
  test("still goes backwards when you hold back: the super jump back over your shoulder", () => {
    const { p, i } = dived(0.2, "back"), z = p.pos.z; let peak = 0; run(p, i, 3, () => { peak = Math.max(peak, p.pos.z - z); }); expect(peak).toBeGreaterThan(5); expect(p.pos.z).toBeGreaterThan(z + 4); expect(p.prone).toBe(true);
  });
});
