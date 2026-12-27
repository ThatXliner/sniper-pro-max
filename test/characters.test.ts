import { afterAll, beforeEach, expect, mock, test } from "bun:test";
import * as THREE from "three";
import { Collision } from "../src/engine/world";
import type { Pipeline } from "../src/engine/pipeline";
import type { Fx } from "../src/game/fx";
import { CHARACTERS, characterOf } from "../src/game/characters";
import { loadSettings, toolOf, type Tool } from "../src/game/config";
import { Player } from "../src/game/player";
import { Kit } from "../src/world/kit";
const models = { ...(await import("../src/game/models")) }; mock.module("../src/game/models", () => ({ loadGear: async () => ({ nade: () => new THREE.Object3D() }) }));
afterAll(() => { mock.module("../src/game/models", () => models); }); // it would stay for every test after these
const { Gadgets } = await import("../src/game/gadgets");

const k = new Kit(); k.slab("cobble", -60, 60, -1, 0, -60, 60); const world = new Collision(k.soup), hand = new THREE.Vector3();
let p: Player, went: string[] = []; beforeEach(() => { p = new Player(world); p.spawn(new THREE.Vector3(0, 0, 0), 0); went = []; });
const carry = (tool: Tool) => { const g = new Gadgets(world, { room: new Float32Array(400), smoke: Array.from({ length: 4 }, () => new THREE.Vector4(0, -100, 0, 0)) } as unknown as Pipeline, { puff() {}, emit() {} } as unknown as Fx, tool); g.onEvent = (e) => went.push(e); return g; };
const wait = (g: InstanceType<typeof Gadgets>, s: number) => { for (let t = 0; t < s - 1e-6; t += 1 / 60) g.update(1 / 60, p, hand); };

test("every power has its own character", () => { expect(new Set(CHARACTERS.map((c) => c.tool)).size).toBe(CHARACTERS.length); expect(new Set(CHARACTERS.map((c) => c.name)).size).toBe(CHARACTERS.length); });
test("a pulse runs its time, then has to come back", () => {
  const who = characterOf("pulse"), g = carry("pulse"); g.useTool(p); expect(went).toEqual(["pulse"]); expect(g.running).toBeGreaterThan(0); wait(g, who.lasts! + 0.05); expect(g.running).toBe(0);
  g.useTool(p); expect(went).toEqual(["pulse", "empty"]); wait(g, who.refill + 0.1); g.useTool(p); expect(went.at(-1)).toBe("pulse");
});
test("a kill brings a power back sooner", () => { const who = characterOf("pulse"), g = carry("pulse"); g.useTool(p); wait(g, who.lasts!); g.reward(); wait(g, who.refill - who.perKill + 0.1); g.useTool(p); expect(went.at(-1)).toBe("pulse"); });
test("an updraft lifts you about eight metres and glides you down by itself, and a tap of jump drops you", () => {
  /** `tap` is when jump goes down, in seconds after the updraft; `hold` keeps it down from then on */
  const drop = (o: { updraft?: boolean; tap?: number; hold?: boolean; from?: number } = {}) => {
    p.spawn(new THREE.Vector3(0, o.from ?? 0, 0), 0); p.glider = true; const g = carry("updraft"); if (o.updraft !== false) g.useTool(p); let top = 0, t = 0; const log: string[] = []; p.onEvent = (e) => log.push(e);
    const down = new Set<string>(), hit = new Set<string>(), input = { down, hit, take: (a: string) => hit.delete(a), axis: () => 0 };
    for (; t < 12; t += 1 / 60) { if (o.tap !== undefined && t >= o.tap && t < o.tap + 1 / 60) { hit.add("jump"); down.add("jump"); } if (!o.hold && t >= (o.tap ?? 0) + 0.1) down.delete("jump"); p.update(1 / 60, input as never, 0, 1); top = Math.max(top, p.pos.y); if (t > 0.3 && p.pos.y < 0.05) break; } return { top, t, log };
  };
  const glide = drop(), tapped = drop({ tap: 1.2 }), held = drop({ tap: 1.2, hold: true });
  expect(glide.top).toBeGreaterThan(7.5); expect(glide.top).toBeLessThan(8.5); expect(glide.t).toBeGreaterThan(tapped.t + 0.6); expect(tapped.log).toContain("drop");
  expect(held.t).toBeCloseTo(tapped.t, 1); // the tap that let go doesn't glide again while it's held
  expect(p.floating).toBe(false);
  const fall = drop({ updraft: false, from: 8 }), hold = drop({ updraft: false, from: 8, tap: 0, hold: true }); expect(hold.t).toBeGreaterThan(fall.t + 0.4); expect(hold.log).toContain("glide"); expect(fall.log).not.toContain("glide");
});
test("changing character keeps what's in the air and gives you the other power", () => {
  const slots = Array.from({ length: 4 }, () => new THREE.Vector4(0, -100, 0, 0)), g = new Gadgets(world, { room: new Float32Array(400), smoke: slots } as unknown as Pipeline, { puff() {}, emit() {} } as unknown as Fx, "none"), eye = new THREE.Vector3(0, 1.7, 0), blasts: string[] = []; g.onBlast = (k) => blasts.push(k);
  g.cloud(new THREE.Vector3(0, 0, -10)); wait(g, 2); g.pull("frag", p); g.toss(p); g.become("pulse"); expect(g.blocks(eye, new THREE.Vector3(0, 1.7, -20))).toBe(true); wait(g, 0.1); expect(g.blocks(eye, new THREE.Vector3(0, 1.7, -20))).toBe(true);
  g.useTool(p); expect(g.running).toBeGreaterThan(0); wait(g, 4); expect(blasts).toEqual(["frag"]);
});
test("changing back and forth doesn't refill a power", () => {
  const g = carry("pulse"); g.useTool(p); g.rest(); g.become("updraft"); expect(g.tool.n).toBe(2); g.become("pulse"); expect(g.tool.n).toBe(0); g.useTool(p); expect(went.at(-1)).toBe("empty");
  g.become("updraft"); wait(g, characterOf("pulse").refill + 0.1); g.become("pulse"); expect(g.tool.n).toBe(1);
});
test("a new life starts with nothing half done", () => {
  for (const c of CHARACTERS) { p.spawn(new THREE.Vector3(0, 0, 0), 0); p.pitch = -0.5; const g = carry(c.tool); g.useTool(p); g.rest(); wait(g, 1); expect([g.running, g.mark, g.busy, p.move.at === "hook"]).toEqual([0, null, false, false]); expect(p.pos.length()).toBeLessThan(c.tool === "updraft" ? 9 : 0.1); }
  const g = carry("none"); g.pull("frag", p); g.rest(); expect(g.busy).toBe(false); wait(g, 5); expect(went).not.toContain("land");
});
test("anybody who was Jitter is somebody who still exists", () => {
  expect(toolOf("rush")).toBeNull(); expect(CHARACTERS.some((c) => c.name === "Jitter")).toBe(false); const was = globalThis.localStorage; globalThis.localStorage = { getItem: () => JSON.stringify({ tool: "rush" }) } as unknown as Storage;
  try { expect(loadSettings().tool).toBe("grapple"); } finally { globalThis.localStorage = was; }
});
test("hooking again on the way swings you into the next one, and the same spot or open sky lets go", () => {
  const k = new Kit(); k.slab("cobble", -60, 60, -1, 0, -60, 60); k.slab("cobble", -20, 20, 0, 20, -41, -40); k.slab("cobble", 40, 41, 0, 20, -60, 60); const street = new Collision(k.soup), still = { down: new Set(), hit: new Set(), take: () => false, axis: () => 0 };
  const start = () => { p = new Player(street); p.spawn(new THREE.Vector3(0, 0, 0), 0); p.pitch = 0.2; const g = new Gadgets(street, { room: new Float32Array(400), smoke: Array.from({ length: 4 }, () => new THREE.Vector4(0, -100, 0, 0)) } as unknown as Pipeline, { puff() {}, emit() {} } as unknown as Fx, "grapple"), run = (s: number) => { for (let t = 0; t < s - 1e-6; t += 1 / 60) { p.update(1 / 60, still as never, 0, 1); g.update(1 / 60, p, hand); } }; g.useTool(p); run(0.6); expect(p.move.at).toBe("hook"); return { g, run }; };
  const a = start(), first = (p.move as { to: THREE.Vector3 }).to; p.yaw = -Math.PI / 2; a.g.useTool(p); expect(p.move.at).toBe("hook"); a.run(0.5); expect(p.move.at).toBe("hook"); expect((p.move as { to: THREE.Vector3 }).to.distanceTo(first)).toBeGreaterThan(20); expect(a.g.tool.n).toBe(1);
  const b = start(); b.g.useTool(p); expect(p.move.at).toBe("air"); expect(b.g.tool.n).toBe(2);
  const c = start(); p.pitch = 1.5; c.g.useTool(p); expect(p.move.at).toBe("air"); expect(c.g.tool.n).toBe(2);
});
test("hooks wait for the ground before they come back, unless you get a kill", () => {
  const who = characterOf("grapple"), g = carry("grapple"); g.tool.n = 0; p.move = { at: "air", since: 0, dived: false }; wait(g, who.refill * 3); expect(g.tool.n).toBe(0); g.reward(); expect(g.tool.n).toBe(1);
  p.move = { at: "ground" }; wait(g, who.refill + 0.1); expect(g.tool.n).toBe(2);
});
