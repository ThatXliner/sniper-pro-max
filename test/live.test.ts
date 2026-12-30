import { beforeAll, expect, test } from "bun:test";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { Person } from "../src/game/actor";
import type { Held, Rifle } from "../src/game/config";
import { Rig } from "../src/game/rig";
import { clatter } from "../src/game/clatter";
import { POUR, pour, type Start } from "../src/game/reload";
import { boltTime } from "../src/game/manner";
import { tread } from "../src/game/bots";
import { GUNS, manual, weaponOf } from "../src/game/config";
import { Live, type Stage } from "../src/net/live";
import type { Body, Down, Seat } from "../src/net/protocol";

let soldier: THREE.Object3D;
beforeAll(async () => { soldier = (await new GLTFLoader().parseAsync(await Bun.file("public/models/soldier.glb").arrayBuffer(), "")).scene; });
const awp: Held = { id: "awp", parts: {}, paint: 0 }, ak: Held = { id: "ak47", parts: { muzzle: "suppressor" }, paint: 0 };
const seat = (id: number, team: 0 | 1, held: Held): Seat => ({ id, name: `p${id}`, team, real: true, kills: 0, assists: 0, deaths: 0, held });
/** A seat in a game whose server is this test. */
function sit(held: Held = awp) {
  const me = { id: 1, human: true, alive: true, pos: new THREE.Vector3(), kills: 0, deaths: 0 } as unknown as Person, armed: string[] = [], cues: unknown[] = [], dressed: [number, string?][] = [], kills: string[] = [], trips: (string | null)[] = [], ropes: unknown[] = [], struck: [number, boolean, boolean][] = [], deeds: [number, string][] = [], hands: [number, string, number, number, Start][] = [];
  const stage = { rig: () => new Rig(soldier), free() {}, round() {}, struck: (v: { id: number }, _at: unknown, _dir: unknown, head: boolean, killed: boolean) => struck.push([v.id, head, killed]), did: (b: { id: number }, d: string) => deeds.push([b.id, d]), hands: (b: { id: number; manner: { start: Start } }, act: string, was: number, at: number) => hands.push([b.id, act, was, at, { ...b.manner.start }]), dress: (b: { id: number }, tool?: string) => dressed.push([b.id, tool]), smoke() {}, hook: (b: { id: number }, to: THREE.Vector3) => ropes.push([b.id, "hook", to.toArray()]), unhook: (b: { id: number }, k: number) => ropes.push([b.id, "unhook", k]), left: (b: { id: number }) => ropes.push([b.id, "left"]), drift() {}, trip: (_b: unknown, t: unknown, now?: string) => { if (now || !t) trips.push(now ?? null); }, kill: (_k: unknown, _v: unknown, gun: string) => kills.push(gun), hooks: { arm: (b: { held: Held }) => armed.push(b.held.id), cue: (b: { id: number }, kind: string, at: THREE.Vector3) => cues.push([b.id, kind, at.toArray()]) } } as unknown as Stage;
  const live = new (Live as unknown as new (...a: unknown[]) => Live)({ readyState: 3 }, 1, 0, [seat(1, 0, awp), seat(2, 1, held), seat(3, 0, awp)], [], [], [], "t"); live.enter(stage, me);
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
  const s = sit(); s.hear({ t: "hook", id: 2, p: [1, 5, 2], on: 0 }); expect(s.ropes).toEqual([]); s.who(2).alive = true; s.hear({ t: "hook", id: 2, p: [1, 5, 2], on: 0 }); s.hear({ t: "unhook", id: 2, k: 0.6 }); expect(s.ropes).toEqual([[2, "hook", [1, 5, 2]], [2, "unhook", 0.6]]);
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
  const s = sit(); s.hear({ t: "act", id: 2, a: "swing", had: 5, from: 0 }); expect(s.deeds).toEqual([]); stand(s, 0.3);
  for (const a of ["swing", "lunge", "frag", "drink"] as const) s.hear({ t: "act", id: 2, a, had: 5, from: 0 }); expect(s.deeds).toEqual([[2, "swing"], [2, "lunge"], [2, "frag"], [2, "drink"]]);
});
/** What happened before the sound: rounds in the gun when a reload began, the share of it that was picked up from, and rounds left after a shot. */
interface Case { had: number; from: number; left: number }
const seq = () => { const out: string[] = []; return { out, play: (cue: string) => out.push(cue), eject: () => out.push("eject") }; };
/** What your own screen plays for a gun's reload or the working after a shot, a frame at a time the way the game steps it. Nothing after a shot for a hand-worked gun that's out of rounds, nor for one that isn't worked at all. */
function mine(r: Rifle, kind: "bolt" | "reload", c: Case): string[] {
  const { out, play, eject } = seq(); if (kind === "bolt" && (manual(r) ? c.left <= 0 : r.action === "single" || r.action === "break")) return out;
  const dur = kind === "reload" ? r.reload : boltTime(r), start: Start = { had: c.had, from: c.from, full: null }; let ammo = c.had, t = kind === "reload" ? c.from : 0;
  while (t < 1) {
    const was = t, to = (t += 1 / 60 / dur);
    if (kind === "reload" && r.action === "lever") { const p = pour(r.mag, ammo, was, to); ammo = Math.min(r.mag, ammo + p.more); if (p.end !== null) { start.full = p.end; t = Math.max(t, POUR[1]); } }
    clatter(r, {}, kind, was, to, start, play, eject);
  }
  return out;
}
/** What the same job sounds like on somebody else's screen, from what that screen was told and the shares of it that it was told of. */
function theirs(held: Held, kind: "bolt" | "reload", c: Case): string[] {
  const s = sit(held), clock = stand(s, 0.3), r = s.who(2).gun, { out, play, eject } = seq();
  s.hear(kind === "reload" ? { t: "act", id: 2, a: "reload", had: c.had, from: c.from } : { t: "shot", id: 2, o: [0, 1, 0], d: [0, 0, -1], speed: 900, w: held.id, left: c.left }); stand(s, r.reload + 1.5, clock);
  for (const [, , was, at, start] of s.hands.filter(([id, act]) => id === 2 && act === kind)) clatter(r, s.who(2).held.parts, kind, was, at, start, play, eject);
  return out;
}
const held = (id: string, parts: Held["parts"] = {}): Held => ({ id, parts, paint: 0 });
/** Every way a gun can be in when it's reloaded or fired. */
const cases = (r: Rifle, kind: "bolt" | "reload"): Case[] => kind === "bolt" ? [{ had: 0, from: 0, left: r.mag - 1 }, { had: 0, from: 0, left: 0 }]
  : [{ had: 0, from: 0, left: 0 }, { had: 1, from: 0, left: 0 }, { had: Math.max(0, r.mag - 3), from: 0, left: 0 }, ...(r.flint ? [{ had: 0, from: 0.4, left: 0 }] : [])];
for (const g of GUNS) for (const kind of ["reload", "bolt"] as const) for (const c of cases(g, kind)) test(`${g.name}'s ${kind === "reload" ? "reload" : "working after a shot"} sounds the same on somebody else's screen as on yours, ${JSON.stringify(c)}`, () => {
  expect(theirs(held(g.id), kind, c)).toEqual(mine(weaponOf(g.id)!, kind, c));
});
test("a Mosin's stripper clip and a Barrett's bolt are heard on other screens, and a fitted box is a magazine", () => {
  const c = { had: 0, from: 0, left: 5 };
  expect(theirs(held("mosin"), "reload", c)).toEqual(["bolt_open", "round_in", "bolt_close"]); expect(theirs(held("mosin", { mag: "extended" }), "reload", c)).toContain("mag_in"); expect(theirs(held("mosin", { mag: "extended" }), "reload", c)).not.toContain("round_in");
  expect(theirs(held("barrett"), "bolt", c)).toEqual(["fifty_open", "fifty_close"]); expect(theirs(held("ak47"), "bolt", c)).toEqual([]);
  const pump = weaponOf("r870")!, racked = seq(); clatter(pump, {}, "bolt", 0, 1, { had: 0, from: 0, full: null }, racked.play, racked.eject); expect(racked.out).toEqual(["pump_back", "eject", "pump_fwd"]);
});
test("a reload with a round still chambered doesn't eject one, and one from an empty gun does", () => {
  const empty = theirs(held("r870"), "reload", { had: 0, from: 0, left: 0 }), warm = theirs(held("r870"), "reload", { had: 3, from: 0, left: 0 });
  expect(empty.filter((x) => x === "eject")).toHaveLength(1); expect(warm).toEqual(empty.filter((x) => x !== "eject"));
});
test("BBs stop running in once the gun is full, and the reload doesn't wait for pouring that isn't needed", () => {
  const bb = weaponOf("bb")!, pours = (had: number) => theirs(held("bb"), "reload", { had, from: 0, left: 0 }).filter((x) => x === "bb_pour").length;
  expect(pours(0)).toBeGreaterThan(5); expect(pours(bb.mag - 100)).toBeLessThan(pours(0) / 2); expect(pours(bb.mag - 100)).toBeGreaterThan(0);
  const done = (had: number) => { const s = sit(held("bb")), clock = stand(s, 0.3); s.hear({ t: "act", id: 2, a: "reload", had, from: 0 }); stand(s, 0.6, clock); return s.who(2).manner.act; };
  expect(done(0)).toBe("reload"); expect(done(bb.mag - 100)).toBe("reload");
  const total = (had: number) => { const s = sit(held("bb")), clock = stand(s, 0.3); s.hear({ t: "act", id: 2, a: "reload", had, from: 0 }); let secs = 0; do { stand(s, 1 / 60, clock); secs += 1 / 60; } while (s.who(2).manner.act !== "idle" && secs < 10); return secs; };
  expect(total(bb.mag - 100)).toBeLessThan(total(0) - 0.3);
});
test("a gun that's out of rounds has no bolt to work, though a heavy semi-auto still throws its bolt", () => {
  expect(theirs(held("awp"), "bolt", { had: 0, from: 0, left: 0 })).toEqual([]); expect(theirs(held("awp"), "bolt", { had: 0, from: 0, left: 3 })).toEqual(["bolt_open", "eject", "bolt_close"]); expect(theirs(held("barrett"), "bolt", { had: 0, from: 0, left: 0 })).toEqual(["fifty_open", "fifty_close"]);
});
test("a musket picked up partway is heard from there, not from the start", () => {
  const whole = theirs(held("musket"), "reload", { had: 0, from: 0, left: 0 }), later = theirs(held("musket"), "reload", { had: 0, from: 0.4, left: 0 });
  expect(later.length).toBeGreaterThan(0); expect(later.length).toBeLessThan(whole.length); expect(whole.slice(whole.length - later.length)).toEqual(later);
});
test("a hit you didn't deal shows on the body it landed on, and a death you didn't deal falls where it happened", () => {
  const s = sit(), v = s.who(2); s.hear({ t: "struck", v: 2, p: [0, 1, 0], n: [0, 0, 1], head: true }); expect(s.struck).toEqual([]); stand(s, 0.3);
  s.hear({ t: "struck", v: 2, p: [0, 1, 0], n: [0, 0, 1], head: true }); s.hear({ t: "struck", v: 1, p: [0, 1, 0], n: [0, 0, 1], head: false }); expect(s.struck).toEqual([[2, true, false]]); expect(v.flinch).toBe(1);
  s.hear({ t: "kill", k: 3, v: 2, life: v.life, gun: "AWP", head: false, p: [0, 1, 0], n: [0, 0, -1], kills: 1, deaths: 1, help: [] }); expect(s.struck).toEqual([[2, true, false], [2, false, true]]); expect(v.alive).toBe(false);
});
test("somebody's feet are loudest at a sprint, quieter at a walk and quietest in a crouch", () => {
  const sprint = tread(7.2, 0), walk = tread(5.2, 0), crouch = tread(2.8, 1); expect(sprint).toBeCloseTo(1, 2); expect(walk).toBeLessThan(sprint * 0.8); expect(crouch).toBeLessThan(walk / 2); expect(tread(0, 0)).toBeGreaterThan(0);
});
