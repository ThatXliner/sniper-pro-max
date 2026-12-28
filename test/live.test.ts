import { beforeAll, expect, test } from "bun:test";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { Person } from "../src/game/actor";
import type { Held } from "../src/game/config";
import { Rig } from "../src/game/rig";
import { clatter } from "../src/game/clatter";
import { tread } from "../src/game/bots";
import { weaponOf } from "../src/game/config";
import { Live, type Stage } from "../src/net/live";
import type { Body, Down, Seat } from "../src/net/protocol";

let soldier: THREE.Object3D;
beforeAll(async () => { soldier = (await new GLTFLoader().parseAsync(await Bun.file("public/models/soldier.glb").arrayBuffer(), "")).scene; });
const awp: Held = { id: "awp", parts: {}, paint: 0 }, ak: Held = { id: "ak47", parts: { muzzle: "suppressor" }, paint: 0 };
const seat = (id: number, team: 0 | 1, held: Held): Seat => ({ id, name: `p${id}`, team, real: true, kills: 0, assists: 0, deaths: 0, held });
/** A seat in a game whose server is this test. */
function sit() {
  const me = { id: 1, human: true, alive: true, pos: new THREE.Vector3(), kills: 0, deaths: 0 } as unknown as Person, armed: string[] = [], cues: unknown[] = [], dressed: [number, string?][] = [], kills: string[] = [], trips: (string | null)[] = [], ropes: unknown[] = [], struck: [number, boolean, boolean][] = [], deeds: [number, string][] = [], hands: [number, string, number, number][] = [];
  const stage = { rig: () => new Rig(soldier), free() {}, round() {}, struck: (v: { id: number }, _at: unknown, _dir: unknown, head: boolean, killed: boolean) => struck.push([v.id, head, killed]), did: (b: { id: number }, d: string) => deeds.push([b.id, d]), hands: (b: { id: number }, act: string, was: number, at: number) => hands.push([b.id, act, was, at]), dress: (b: { id: number }, tool?: string) => dressed.push([b.id, tool]), smoke() {}, hook: (b: { id: number }, to: THREE.Vector3) => ropes.push([b.id, "hook", to.toArray()]), unhook: (b: { id: number }, k: number) => ropes.push([b.id, "unhook", k]), left: (b: { id: number }) => ropes.push([b.id, "left"]), drift() {}, trip: (_b: unknown, t: unknown, now?: string) => { if (now || !t) trips.push(now ?? null); }, kill: (_k: unknown, _v: unknown, gun: string) => kills.push(gun), hooks: { arm: (b: { held: Held }) => armed.push(b.held.id), cue: (b: { id: number }, kind: string, at: THREE.Vector3) => cues.push([b.id, kind, at.toArray()]) } } as unknown as Stage;
  const live = new (Live as unknown as new (...a: unknown[]) => Live)({ readyState: 3 }, 1, 0, [seat(1, 0, awp), seat(2, 1, awp), seat(3, 0, awp)], [], [], [], "t"); live.enter(stage, me);
  return { live, armed, cues, ropes, kills, trips, dressed, struck, deeds, hands, hear: (m: Down) => (live as unknown as { hear(m: Down): void }).hear(m), who: (id: number) => live.bots.find((b) => b.id === id)! };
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

/** Somebody standing still where the server says, for `secs` seconds of this screen. */
const stand = (s: ReturnType<typeof sit>, secs: number, clock = { t: 0 }) => { for (let i = 0; i < secs * 60; i++) { clock.t += 1 / 60; if (i % 3 === 0) s.hear({ t: "snap", at: clock.t, clock: clock.t, score: [0, 0], b: [[2, 1, 1, 100, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], [3, 1, 1, 100, 5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]] }); s.live.update(1 / 60); } return clock; };
test("you hear somebody else start a cut, a bayonet thrust, a pin or a drink, but not once they're dead", () => {
  const s = sit(); s.hear({ t: "act", id: 2, a: "swing" }); expect(s.deeds).toEqual([]); stand(s, 0.3);
  for (const a of ["swing", "lunge", "frag", "drink"] as const) s.hear({ t: "act", id: 2, a }); expect(s.deeds).toEqual([[2, "swing"], [2, "lunge"], [2, "frag"], [2, "drink"]]);
});
test("somebody else's reload is heard all the way through, the same sounds as your own in the same order", () => {
  const s = sit(), c = stand(s, 0.3); s.hear({ t: "act", id: 2, a: "reload" }); stand(s, 4, c); const r = weaponOf("awp")!, mine: string[] = [], theirs: string[] = [];
  const got = s.hands.filter(([id, act]) => id === 2 && act === "reload"); expect(got.length).toBeGreaterThan(20); expect(got[0]![2]).toBe(0); expect(got.at(-1)![3]).toBeGreaterThan(0.95);
  for (const [i, h] of got.entries()) if (i) expect(h[2]).toBe(got[i - 1]![3]);
  clatter(r, "reload", 0, 1, r.reload, { strip: false, warm: false }, (cue) => mine.push(cue), () => {}); for (const [, , was, at] of got) clatter(r, "reload", was, at, r.reload, { strip: false, warm: false }, (cue) => theirs.push(cue), () => {});
  expect(mine).toEqual(["mag_out", "mag_in", "bolt_open", "bolt_close"]); expect(theirs).toEqual(mine);
});
test("somebody else working a bolt after a shot is heard, and a pump with it", () => {
  const s = sit(), c = stand(s, 0.3); s.hear({ t: "shot", id: 2, o: [0, 1, 0], d: [0, 0, -1], speed: 900, w: "awp" }); stand(s, 1.5, c);
  const bolt = s.hands.filter(([id, act]) => id === 2 && act === "bolt"), r = weaponOf("awp")!, heard: string[] = []; expect(bolt.length).toBeGreaterThan(10);
  for (const [, , was, at] of bolt) clatter(r, "bolt", was, at, r.cycle - 0.1, { strip: false, warm: false }, (cue) => heard.push(cue), () => {}); expect(heard).toEqual(["bolt_open", "bolt_close"]);
  const pump = weaponOf("r870")!, racked: string[] = []; clatter(pump, "bolt", 0, 1, 0.6, { strip: false, warm: false }, (cue) => racked.push(cue), () => {}); expect(racked).toEqual(["pump_back", "pump_fwd"]);
});
test("a hit you didn't deal shows on the body it landed on, and a death you didn't deal falls where it happened", () => {
  const s = sit(), v = s.who(2); s.hear({ t: "struck", v: 2, p: [0, 1, 0], n: [0, 0, 1], head: true }); expect(s.struck).toEqual([]); stand(s, 0.3);
  s.hear({ t: "struck", v: 2, p: [0, 1, 0], n: [0, 0, 1], head: true }); s.hear({ t: "struck", v: 1, p: [0, 1, 0], n: [0, 0, 1], head: false }); expect(s.struck).toEqual([[2, true, false]]); expect(v.flinch).toBe(1);
  s.hear({ t: "kill", k: 3, v: 2, life: v.life, gun: "AWP", head: false, p: [0, 1, 0], n: [0, 0, -1], kills: 1, deaths: 1, help: [] }); expect(s.struck).toEqual([[2, true, false], [2, false, true]]); expect(v.alive).toBe(false);
});
test("somebody's feet are loudest at a sprint, quieter at a walk and quietest in a crouch", () => {
  const sprint = tread(7.2, 0), walk = tread(5.2, 0), crouch = tread(2.8, 1); expect(sprint).toBeCloseTo(1, 2); expect(walk).toBeLessThan(sprint * 0.8); expect(crouch).toBeLessThan(walk / 2); expect(tread(0, 0)).toBeGreaterThan(0);
});
