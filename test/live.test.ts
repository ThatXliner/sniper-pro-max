import { beforeAll, expect, test } from "bun:test";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { Person } from "../src/game/actor";
import type { Held } from "../src/game/config";
import { Rig } from "../src/game/rig";
import { Live, type Stage } from "../src/net/live";
import type { Body, Down, Seat } from "../src/net/protocol";

let soldier: THREE.Object3D;
beforeAll(async () => { soldier = (await new GLTFLoader().parseAsync(await Bun.file("public/models/soldier.glb").arrayBuffer(), "")).scene; });
const awp: Held = { id: "awp", parts: {}, paint: 0 }, ak: Held = { id: "ak47", parts: { muzzle: "suppressor" }, paint: 0 };
const seat = (id: number, team: 0 | 1, held: Held): Seat => ({ id, name: `p${id}`, team, real: true, kills: 0, assists: 0, deaths: 0, held });
/** A seat in a game whose server is this test. */
function sit() {
  const me = { id: 1, human: true, alive: true, pos: new THREE.Vector3(), kills: 0, deaths: 0 } as unknown as Person, armed: string[] = [], cues: unknown[] = [], dressed: [number, string?][] = [], kills: string[] = [], trips: (string | null)[] = [], ropes: unknown[] = [];
  const stage = { rig: () => new Rig(soldier), free() {}, dress: (b: { id: number }, tool?: string) => dressed.push([b.id, tool]), smoke() {}, hook: (b: { id: number }, to: THREE.Vector3) => ropes.push([b.id, "hook", to.toArray()]), unhook: (b: { id: number }, k: number) => ropes.push([b.id, "unhook", k]), left: (b: { id: number }) => ropes.push([b.id, "left"]), drift() {}, trip: (_b: unknown, t: unknown, now?: string) => { if (now || !t) trips.push(now ?? null); }, kill: (_k: unknown, _v: unknown, gun: string) => kills.push(gun), hooks: { arm: (b: { held: Held }) => armed.push(b.held.id), cue: (b: { id: number }, kind: string, at: THREE.Vector3) => cues.push([b.id, kind, at.toArray()]) } } as unknown as Stage;
  const live = new (Live as unknown as new (...a: unknown[]) => Live)({ readyState: 3 }, 1, 0, [seat(1, 0, awp), seat(2, 1, awp), seat(3, 0, awp)], [], [], [], "t"); live.enter(stage, me);
  return { live, armed, cues, ropes, kills, trips, dressed, hear: (m: Down) => (live as unknown as { hear(m: Down): void }).hear(m), who: (id: number) => live.bots.find((b) => b.id === id)! };
}
test("you see what others switch to, and nothing is redrawn when it hasn't changed", () => {
  const s = sit(); expect(s.armed).toEqual(["awp", "awp"]); s.hear({ t: "hold", id: 2, held: ak }); expect(s.who(2).held).toEqual(ak); expect(s.who(2).gun.suppressed).toBe(true);
  s.hear({ t: "hold", id: 2, held: { ...ak } }); s.hear({ t: "seats", seats: [seat(1, 0, awp), seat(2, 1, ak), seat(3, 0, awp)] }); expect(s.armed).toEqual(["awp", "awp", "ak47"]);
});
test("you see who others play as, when they come back as someone else, and their body goes back plain when they leave", () => {
  const s = sit(); expect(s.dressed).toEqual([]); s.hear({ t: "seats", seats: [seat(1, 0, awp), { ...seat(2, 1, awp), tool: "grapple" }, seat(3, 0, awp)] }); expect(s.dressed).toEqual([[2, "grapple"]]);
  s.hear({ t: "wear", id: 2, tool: "grapple" }); s.hear({ t: "wear", id: 3, tool: "blink" }); s.hear({ t: "wear", id: 2, tool: "pulse" }); expect(s.dressed.slice(1)).toEqual([[3, "blink"], [2, "pulse"]]);
  s.hear({ t: "seats", seats: [seat(1, 0, awp), { ...seat(3, 0, awp), tool: "blink" }] }); expect(s.dressed.slice(3)).toEqual([[2, undefined]]);
});
test("you hear a bot pull a pin, unless it's already dead", () => { const s = sit(), pin = () => s.hear({ t: "cue", id: 2, kind: "pin", p: [1, 0, 1] }); pin(); expect(s.cues).toEqual([]); s.who(2).alive = true; pin(); expect(s.cues).toEqual([[2, "pin", [1, 0, 1]]]); });
test("you see where somebody else's rope is made fast, and when they let go, unless they're dead", () => {
  const s = sit(); s.hear({ t: "hook", id: 2, p: [1, 5, 2] }); expect(s.ropes).toEqual([]); s.who(2).alive = true; s.hear({ t: "hook", id: 2, p: [1, 5, 2] }); s.hear({ t: "unhook", id: 2, k: 0.6 }); expect(s.ropes).toEqual([[2, "hook", [1, 5, 2]], [2, "unhook", 0.6]]);
  s.hear({ t: "seats", seats: [seat(1, 0, awp), seat(3, 0, awp)] }); expect(s.ropes.at(-1)).toEqual([2, "left"]);
});
for (const [k, by] of [[1, "you"], [3, "someone else"]] as const) test(`a kill by ${by} drops the body`, () => {
  const s = sit(), v = s.who(2); v.alive = true; s.hear({ t: "kill", k, v: 2, life: v.life, gun: "AWP", head: false, p: [0, 1, 0], n: [0, 0, -1], kills: 1, deaths: 1, help: [] } as Down); expect(v.alive).toBe(false); expect(s.kills).toEqual(["AWP"]);
});
test("somebody else's trip starts when you're told, ends where they turn up, and is over if they leave", () => {
  const s = sit(), at = (id: number, x: number): Body => [id, 1, 1, 100, x, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; let t = 0, x = 0;
  const run = (secs: number) => { for (let i = 0; i < secs * 60; i++) { t += 1 / 60; if (i % 3 === 0) s.hear({ t: "snap", at: t, clock: t, score: [0, 0], b: [at(2, x), at(3, 0)] }); s.live.update(1 / 60); } };
  run(0.5); s.hear({ t: "fade", id: 2 }); run(0.66); expect(s.trips).toEqual(["gone"]); x = 20; run(0.3); expect(s.trips).toEqual(["gone", "here"]); expect(s.who(2).pos.x).toBe(20); run(2); expect(s.trips).toEqual(["gone", "here", null]);
  s.hear({ t: "fade", id: 2 }); run(0.2); s.hear({ t: "seats", seats: [seat(1, 0, awp), seat(3, 0, awp)] }); expect(s.trips.at(-1)).toBeNull(); expect(s.trips).toHaveLength(5);
});
test("you see the level somebody says they are, and it follows them when it changes. Bots and silent browsers show none", () => {
  const s = sit(); s.hear({ t: "seats", seats: [seat(1, 0, awp), { ...seat(2, 1, awp), level: 31 }, seat(3, 0, awp)] }); expect([2, 3].map((id) => s.live.levelOf(id))).toEqual([31, 0]);
  s.hear({ t: "level", id: 3, n: 8 }); s.hear({ t: "level", id: 99, n: 8 }); expect([2, 3, 99].map((id) => s.live.levelOf(id))).toEqual([31, 8, 0]);
  s.hear({ t: "seats", seats: [seat(1, 0, awp), { ...seat(2, 1, awp), level: 32 }, seat(3, 0, awp)] }); expect([2, 3].map((id) => s.live.levelOf(id))).toEqual([32, 0]);
});

test("a prone snapshot makes the remote hitbox lie flat", () => {
  const s = sit(), row: Body = [2, 1, 1, 100, 0, 0, 0, 0, 0, 0, 0, 0, 1.1, 0, 0, 0, 1];
  for (let i = 0; i < 60; i++) { s.hear({ t: "snap", at: i / 60, clock: 0, score: [0, 0], b: [row] }); s.live.update(1 / 60); }
  const b = s.who(2); expect(b.prone).toBe(1); expect(b.rig.j.head.y - b.pos.y).toBeLessThan(1);
});
