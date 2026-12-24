import { beforeAll, beforeEach, expect, test } from "bun:test";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { Audio, Voice } from "../src/engine/audio";
import type { Pipeline } from "../src/engine/pipeline";
import { Collision } from "../src/engine/world";
import type { Bot } from "../src/game/bots";
import type { Settings } from "../src/game/config";
import type { Fx } from "../src/game/fx";
import { Gadgets } from "../src/game/gadgets";
import { CUT, Crossing, END, FADE, crossings, grab, inked, over, passages, reached, under, veil, type Trip } from "../src/game/passage";
import { Player } from "../src/game/player";
import { Reel } from "../src/game/reel";
import { Rig } from "../src/game/rig";
import { Shade, Shades } from "../src/game/shade";
import { FLAG, read, type Me } from "../src/game/tape";
import { Kit } from "../src/world/kit";

const k = new Kit(); k.slab("cobble", -60, 60, -1, 0, -60, 60); k.slab("cobble", -10, 10, 0, 6, -31, -30); const world = new Collision(k.soup), hand = new THREE.Vector3(), v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
let soldier: THREE.Object3D; beforeAll(async () => { soldier = (await new GLTFLoader().parseAsync(await Bun.file("public/models/soldier.glb").arrayBuffer(), "")).scene; });
let p: Player, g: Gadgets, shade: Shade, said: string[], decoys: THREE.Vector3[];
const step = (s: number, dt = 1 / 60) => { for (let t = 0; t < s - 1e-6; t += dt) g.update(dt, p, hand); }, seen = () => { let n = 0; shade.group.traverseVisible((o) => { if (o instanceof THREE.Mesh) n++; }); return n; };
beforeEach(() => {
  p = new Player(world); p.spawn(v(0, 0, 0), 0); p.pitch = -0.2; shade = new Shade(soldier, 0x6fe3ff); said = []; decoys = [];
  g = new Gadgets(world, { smoke: Array.from({ length: 4 }, () => new THREE.Vector4(0, -100, 0, 0)) } as unknown as Pipeline, { puff() {}, emit() {} } as unknown as Fx, "blink", shade); g.onEvent = (e) => said.push(e); g.onStep = (from) => decoys.push(from);
});
const mark = () => { g.useTool(p); step(0.2); return g.goal!.clone(); };

// ---- going
test("you come out exactly where the mark stood, once, for one charge", () => {
  const to = mark(), had = g.tool.n, from = p.pos.clone(); g.go(p); g.go(p); step(FADE - 0.03); expect(p.pos.distanceTo(from)).toBeLessThan(0.01); step(0.05);
  expect(Math.hypot(p.pos.x - to.x, p.pos.z - to.z)).toBeLessThan(0.05); expect(p.pos.distanceTo(from)).toBeGreaterThan(5); step(END); expect(g.tool.n).toBe(had - 1); expect(said).toEqual(["mark", "fade", "through", "blink"]); expect(decoys).toHaveLength(1); expect(decoys[0]!.distanceTo(from)).toBeLessThan(0.01);
});
test("slow motion stretches the trip and lands you in the same place", () => { const to = mark(); g.go(p); step(FADE - 0.02, 0.055 / 60); expect(g.trip!.s).toBeLessThan(FADE); step(0.04, 0.055 / 60); expect(Math.hypot(p.pos.x - to.x, p.pos.z - to.z)).toBeLessThan(0.05); });
test("your hands are free the moment you arrive", () => { mark(); g.go(p); expect(g.busy).toBe(true); step(FADE + 0.02); expect(g.busy).toBe(false); });
test("you're under way in under three quarters of a second, and see the middle of the picture within a quarter", () => { expect(FADE).toBeLessThanOrEqual(0.75); const at = veil({ s: FADE + 0.25, from: v(0, 0, 0), to: v(0, 0, 0), cut: null }, 0, 0)!; expect(at.tear).toBeGreaterThan(0.85); expect(at.rush).toBe(0); expect(grab(FADE + 0.36)).toEqual({ up: 0, shut: 0, ink: 0, gone: 0 }); });

// ---- stopping
test("dying on the way lets go of you where you are, with nothing left behind", () => { mark(); const at = p.pos.clone(); g.go(p); step(0.3); expect(seen()).toBeGreaterThan(0); g.rest(); step(CUT + 0.05); expect(p.pos.distanceTo(at)).toBeLessThan(0.01); expect(g.trip).toBeNull(); expect(seen()).toBe(0); step(1); expect(said).not.toContain("blink"); expect(p.pos.distanceTo(at)).toBeLessThan(0.01); });
test("leaving a match on the way clears it at once", () => { mark(); g.go(p); step(0.3); g.still(); expect(g.trip).toBeNull(); expect(seen()).toBe(0); });
test("changing who you are on the way stops the trip and keeps the charge spent", () => { mark(); g.go(p); step(0.3); g.become("rush"); g.rest(); step(CUT + 0.05); expect(g.trip).toBeNull(); expect(p.pos.length()).toBeLessThan(0.01); g.become("blink"); expect(g.tool.n).toBe(1); });
test("backing out before you go costs nothing", () => { mark(); g.useTool(p); step(0.1); expect(g.tool.n).toBe(2); expect(g.trip).toBeNull(); expect(seen()).toBe(0); });
test("the last of the smoke goes by itself", () => { mark(); g.go(p); step(FADE + 0.1); expect(seen()).toBeGreaterThan(0); step(END); expect(seen()).toBe(0); });
test("a short dash still leaves nothing on the lens", () => { g.become("shift"); mark(); g.go(p); expect(said.at(-1)).toBe("dash"); expect(g.trip).toBeNull(); step(0.1); expect(seen()).toBe(0); });

// ---- somebody else's
test("somebody else's trip waits in the dark until they turn up", () => {
  const at = v(0, 0, 0), c = new Crossing(at, 0.1); for (let t = 0; t < 0.9; t += 1 / 60) { at.x += 0.02; c.step(at, 1 / 60); } expect(c.here).toBe(false); expect(c.trip.cut).toBeNull(); expect(c.trip.to.y).toBeLessThan(-100);
  const left = at.clone(); at.set(20, 3, 0); c.step(at, 1 / 60); expect(c.here).toBe(true); expect(c.trip.to.toArray()).toEqual([20, 3, 0]); expect(c.trip.from.distanceTo(left)).toBeLessThan(0.03); for (let t = 0; t < END; t += 1 / 60) c.step(at, 1 / 60); expect(over(c.trip)).toBe(true);
});
test("it's called off if they die or never turn up", () => { for (const at of [null, v(0, 0, 0)]) { const c = new Crossing(v(0, 0, 0)); for (let t = 0; t < FADE + 0.5 + CUT + 0.1; t += 1 / 60) c.step(at, 1 / 60); expect(c.here).toBe(false); expect(over(c.trip)).toBe(true); } });
test("two people can be on their way at once, and both get their bodies back", () => {
  const all = new Shades(soldier, 0x6fe3ff, world), who = [new Rig(soldier), new Rig(soldier)], trip = (s: number): Trip => ({ s, from: v(0, 0, 0), to: v(5, 0, 0), cut: null }), shown = () => { let n = 0; all.group.traverseVisible((o) => { if (o instanceof THREE.Mesh) n++; }); return n; };
  for (const r of who) all.show(r, trip(0.3)); expect(all.group.children).toHaveLength(2); all.show(who[0]!, null); expect(shown()).toBeGreaterThan(0); all.show(who[1]!, trip(END)); expect(shown()).toBe(0); all.show(who[0]!, trip(0.1)); expect(all.group.children).toHaveLength(2); all.off(); expect(shown()).toBe(0);
});

// ---- in a clip
const me = (x: number, o: Partial<Me> = {}) => new Proxy({ x, y: 0, z: 0, cx: x, cy: 1.6, cz: 0, tall: 1.78, fov: 60, flags: FLAG.alive, clear: 1, ...o } as Me, { get: (m, key) => (m as unknown as Record<string | symbol, number>)[key] ?? 0 });
function tape(where: (t: number) => Me, bots: Bot[] = [], each: (t: number, audio: Audio) => void = () => {}, tool = "blink") {
  const audio = {} as Audio, reel = new Reel(audio, { clips: true, tool, name: "" } as Settings, () => bots.map((b) => b.rig)); reel.begin("souk", 7); reel.tape.wear(tool as Settings["tool"]); let t = 0; for (let i = 0; i < 360; i++) { t += 1 / 60; reel.tick(1 / 60); each(t, audio); reel.frame(where(t), bots, false); } reel.keep(); return read(reel.takes[0]!.roll);
}
/** As the game has always written it: marked at 1.5 s, gone at 2 s, `took` seconds to get there. */
const trip = (took: number, ink: (s: number) => number, stop = Infinity) => (t: number) => { const s = t - 2, on = t < stop, going = on && s >= 0 && s < took; return me(s < took || !on ? 0 : 25, { sk: t > 1.5 && s < took && on ? 1 : 0, sx: 25, blink: s < 0 || !on ? 0 : going ? ink(s) : 0.85 * Math.exp(-7.5 * (s - took)) }); };
const now = (s: number) => inked({ s, from: v(0, 0, 0), to: v(0, 0, 0), cut: null });
test("a clip finds the trip you made, when you went and where you came out", () => { const [a, ...rest] = passages(tape(trip(FADE, now))); expect(rest).toEqual([]); expect(a!.t0).toBeCloseTo(2, 1); expect(a!.t1 - a!.t0).toBeCloseTo(FADE, 1); expect([a!.from.x, a!.to.x]).toEqual([0, 25]); expect(a!.cut).toBeNull(); });
test("clips from before the trip got longer still play it all the way through", () => { const all = passages(tape(trip(0.42, (s) => 0.85 * (s / 0.42) ** 2))), a = all[0]!; expect(all).toHaveLength(1); expect(a.t1 - a.t0).toBeCloseTo(0.42, 1); expect(reached(a, a.t1 - 1e-6)).toBeCloseTo(FADE, 3); expect(under(all, a.t1 + 0.5)).toBe(a); expect(under(all, a.t1 + END)).toBeNull(); });
test("a trip that was cut short stops there in a clip too", () => { const [a] = passages(tape(trip(FADE, now, 2.3))); expect(a!.cut).toBeCloseTo(2.3, 1); expect(under([a!], 2.3 + CUT + 0.1)).toBeNull(); });
test("a short dash isn't taken for a trip", () => { expect(passages(tape(trip(FADE, now), [], undefined, "shift"))).toEqual([]); });
test("a clip knows who else went, from hearing them and seeing where they came out", () => {
  const bot = (x: number) => ({ rig: { root: { visible: true }, j: {}, gun: {} } as unknown as Rig, life: 1, alive: true, pos: v(x, 0, 0), vel: v(0, 0, 0), yaw: 0, pitch: 0, phase: 0, crouch: 0, aim: 0, recoil: 0, air: 0, flinch: 0 }) as unknown as Bot, a = bot(10), b = bot(14);
  const s = tape(() => me(0), [a, b], (t, audio) => { if (Math.abs(t - 2) < 0.005) audio.ear!({ pick: "veil", gain: 1, rate: 1, delay: 0, muffle: 0, ui: false, at: b.pos.clone() } as Voice); if (t > 2.7) b.pos.x = 40; if (t > 4) a.pos.x = 60; }), all = crossings(s);
  expect(all).toHaveLength(1); expect(all[0]!.rig).toBe(1); expect(all[0]!.t0).toBeCloseTo(2, 1); expect(all[0]!.t1).toBeCloseTo(2.7, 1); expect([all[0]!.from.x, all[0]!.to.x]).toEqual([14, 40]);
});
