import { beforeAll, expect, test } from "bun:test";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { Person } from "../src/game/actor";
import type { Held } from "../src/game/config";
import { Rig } from "../src/game/rig";
import { Live, type Stage } from "../src/net/live";
import type { Down, Seat } from "../src/net/protocol";

let soldier: THREE.Object3D;
beforeAll(async () => { soldier = (await new GLTFLoader().parseAsync(await Bun.file("public/models/soldier.glb").arrayBuffer(), "")).scene; });
const awp: Held = { id: "awp", parts: {}, paint: 0 }, ak: Held = { id: "ak47", parts: { muzzle: "suppressor" }, paint: 0 };
const seat = (id: number, team: 0 | 1, held: Held): Seat => ({ id, name: `p${id}`, team, real: true, kills: 0, deaths: 0, held });
/** A seat in a game whose server is this test. */
function sit() {
  const me = { id: 1, human: true, alive: true, pos: new THREE.Vector3(), kills: 0, deaths: 0 } as unknown as Person, armed: string[] = [], cues: unknown[] = [], kills: string[] = [];
  const stage = { rig: () => new Rig(soldier), free() {}, smoke() {}, kill: (_k: unknown, _v: unknown, gun: string) => kills.push(gun), hooks: { arm: (b: { held: Held }) => armed.push(b.held.id), cue: (b: { id: number }, kind: string, at: THREE.Vector3, to?: THREE.Vector3, s?: number) => cues.push([b.id, kind, at.toArray(), to?.toArray(), s]) } } as unknown as Stage;
  const live = new (Live as unknown as new (...a: unknown[]) => Live)({ readyState: 3 }, 1, 0, [seat(1, 0, awp), seat(2, 1, awp), seat(3, 0, awp)], [], "t"); live.enter(stage, me);
  return { live, armed, cues, kills, hear: (m: Down) => (live as unknown as { hear(m: Down): void }).hear(m), who: (id: number) => live.bots.find((b) => b.id === id)! };
}
test("you see what others switch to, and nothing is redrawn when it hasn't changed", () => {
  const s = sit(); expect(s.armed).toEqual(["awp", "awp"]); s.hear({ t: "hold", id: 2, held: ak }); expect(s.who(2).held).toEqual(ak); expect(s.who(2).gun.suppressed).toBe(true);
  s.hear({ t: "hold", id: 2, held: { ...ak } }); s.hear({ t: "seats", seats: [seat(1, 0, awp), seat(2, 1, ak), seat(3, 0, awp)] }); expect(s.armed).toEqual(["awp", "awp", "ak47"]);
});
test("you're shown where a bot will teleport to, unless it's already dead", () => { const s = sit(), m = { t: "cue", id: 2, kind: "mark", p: [1, 0, 1], to: [5, 0, 5], s: 1.2 } as const; s.hear({ ...m, p: [1, 0, 1], to: [5, 0, 5] }); expect(s.cues).toEqual([]); s.who(2).alive = true; s.hear({ ...m, p: [1, 0, 1], to: [5, 0, 5] }); expect(s.cues).toEqual([[2, "mark", [1, 0, 1], [5, 0, 5], 1.2]]); });
for (const [k, by] of [[1, "you"], [3, "someone else"]] as const) test(`a kill by ${by} drops the body`, () => {
  const s = sit(), v = s.who(2); v.alive = true; s.hear({ t: "kill", k, v: 2, life: v.life, gun: "AWP", head: false, p: [0, 1, 0], n: [0, 0, -1], kills: 1, deaths: 1 } as Down); expect(v.alive).toBe(false); expect(s.kills).toEqual(["AWP"]);
});
