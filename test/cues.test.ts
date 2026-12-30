import { afterEach, beforeAll, beforeEach, expect, test } from "bun:test";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { CUES, Room, type Ground } from "../server/room";
import cues from "../src/engine/cues.json";
import type { Action, Input } from "../src/engine/input";
import { Collision } from "../src/engine/world";
import type { Person } from "../src/game/actor";
import { HEARD, OWN } from "../src/game/manner";
import { Nav } from "../src/game/nav";
import { Player } from "../src/game/player";
import { Rig } from "../src/game/rig";
import { Live, cueOf, type Stage } from "../src/net/live";
import { TICKS, readUp, type Down } from "../src/net/protocol";
import { buildKit, loadMap } from "../src/world/build";
import { Kit } from "../src/world/kit";

let ground: Ground, field: Collision;
beforeAll(async () => {
  const def = await loadMap("souk"), collision = new Collision(buildKit(def).soup), soldier = (await new GLTFLoader().parseAsync(await Bun.file("public/models/soldier.glb").arrayBuffer(), "")).scene;
  ground = { def, collision, nav: new Nav(collision, def), soldier };
  const k = new Kit(); k.slab("cobble", -30, 30, -1, 0, -30, 30); field = new Collision(k.soup);
});
// the room's bots play by Math.random: seeded, each test's match is the same one every run
const rand = Math.random;
beforeEach(() => { let h = 1; Math.random = () => { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; return h / 2 ** 32; }; });
afterEach(() => { Math.random = rand; });
/** A screen in the game, wired straight to the room: what it sends the room hears, and what the room tells it it hears. */
function screen(room: Room, name: string, heard: [number, string][] = []) {
  let live: Live | null = null; const early: Down[] = [];
  const g = room.join(name, (m) => { if (live) (live as unknown as { hear(m: Down): void }).hear(m); else early.push(m); });
  const hello = early.find((m): m is Extract<Down, { t: "welcome" }> => m.t === "welcome")!, ws = { readyState: WebSocket.OPEN, send: (raw: string) => { const m = readUp(raw); if (m) room.hear(g, m); } };
  live = new (Live as unknown as new (...a: unknown[]) => Live)(ws, g.id, g.team, hello.seats, [], [], [], "t", {}, false);
  // every part of a stage, so whatever the room says reaches one: its bots fight each other while the test runs, and a kill they trade lands here too
  const quiet = () => {}, stage: Stage = { world: field, hooks: { arm() {}, cue: (b: { id: number }, kind: string) => heard.push([b.id, kind]) } as unknown as Stage["hooks"], rig: () => new Rig(ground.soldier), free: quiet, dress: quiet, round: quiet, hurt: quiet, struck: quiet, did: quiet, hands: quiet, helped: quiet, kill: quiet, nade: quiet, burst: quiet, smoke: quiet, wall: quiet, chip: quiet, pane: quiet, splat: quiet, trip: quiet, hook: quiet, unhook: quiet, left: quiet, drift: quiet, away: quiet, over: quiet, round0: quiet, lobby: quiet, link: quiet, back() {}, ping: quiet, lost: quiet };
  live.enter(stage, { id: g.id, human: true, alive: true, pos: new THREE.Vector3() } as unknown as Person); for (const m of early.splice(0)) if (m.t === "seats") (live as unknown as { hear(m: Down): void }).hear(m);
  room.hear(g, { t: "spawn", p: [0, -50, 0] });
  return { g, live, heard, see: (id: number) => (live!.bots.find((b) => b.id === id)!.alive = true) };
}
const pad = () => { const down = new Set<Action>(), hit = new Set<Action>(); return { take: (a: Action) => hit.delete(a), axis: (n: Action, p: Action) => (down.has(p) ? 1 : 0) - (down.has(n) ? 1 : 0), tap(a: Action) { hit.add(a); down.add(a); }, down }; };

test("a person's jump and landing, as their own legs make them, reach everybody else in the room and not themselves", () => {
  const room = new Room("t", ground), a = screen(room, "a"), b = screen(room, "b"), c = screen(room, "c"); b.see(a.g.id); c.see(a.g.id);
  const p = new Player(field), i = pad(); p.spawn(new THREE.Vector3(0, 0, 0), 0);
  for (let t = 0; t < 0.3; t += 1 / 60) p.update(1 / 60, i as unknown as Input, 0, 1); p.onEvent = (e) => a.live.cue(e);
  i.tap("jump"); for (let t = 0; t < 1.5; t += 1 / 60) { p.update(1 / 60, i as unknown as Input, 0, 1); i.down.clear(); }
  for (const s of [b, c]) expect(s.heard).toEqual([[a.g.id, "jump"], [a.g.id, "land"]]); expect(a.heard).toEqual([]);
});
test("Sonar pulses, updrafts and wall runs from a person play for everybody else, wherever the room has them", () => {
  const room = new Room("t", ground), a = screen(room, "a"), b = screen(room, "b"), sent: Down[] = []; b.see(a.g.id); a.g.pos.set(3, 4, 5);
  const spy = b.g.send; b.g.send = (m) => { sent.push(m); spy(m); };
  for (const e of ["pulse", "updraft", "wall", "mantle", "slide", "dive"] as const) a.live.cue(e);
  expect(b.heard.map(([, k]) => k)).toEqual(["pulse", "updraft", "wall", "mantle", "slide", "dive"]); expect(sent.every((m) => m.t === "cue" && m.id === a.g.id && m.p.join() === "3,4,5")).toBe(true);
});
test("a screen that sends cues faster than legs could gets a handful through and is held to a steady trickle after", () => {
  const room = new Room("t", ground), a = screen(room, "a"), b = screen(room, "b"); b.see(a.g.id);
  for (let n = 0; n < 200; n++) a.live.cue("jump"); expect(b.heard.length).toBe(CUES);
  for (let s = 0; s < 3 * TICKS; s++) { room.tick(1 / TICKS); for (let n = 0; n < 20; n++) a.live.cue("jump"); }
  // three more seconds add three more seconds' worth, no matter how many were tried
  expect(b.heard.length).toBeGreaterThanOrEqual(CUES * 3); expect(b.heard.length).toBeLessThanOrEqual(CUES * 4 + 1);
});
test("nobody hears the cues of somebody who's dead, or of anything a screen makes up", () => {
  const room = new Room("t", ground), a = screen(room, "a"), b = screen(room, "b"); b.see(a.g.id); a.g.alive = false; a.live.cue("jump"); expect(b.heard).toEqual([]);
  a.g.alive = true; for (const raw of ['{"t":"cue","kind":"pin"}', '{"t":"cue","kind":"frag"}', '{"t":"cue","kind":"step"}', '{"t":"cue"}']) expect(readUp(raw)).toBeNull();
  expect(readUp('{"t":"cue","kind":"pulse"}')).toEqual({ t: "cue", kind: "pulse" });
});
test("only what others should notice goes out: no footsteps, no tucks, and a double jump is a jump", () => {
  expect(cueOf("double")).toBe("jump"); for (const e of ["step", "tuck", "walljump", "hook", "unhook", "blink", "glide"] as const) expect(cueOf(e)).toBeNull();
  for (const k of OWN) expect(cueOf(k)).toBe(k);
});
test("every cue plays a recording that ships", () => { for (const sound of Object.values(HEARD)) expect((cues as string[]).some((c) => c.replace(/\d+$/, "") === sound)).toBe(true); });
