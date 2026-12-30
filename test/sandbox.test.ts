import { afterAll, beforeAll, describe, expect, mock, setDefaultTimeout, test } from "bun:test";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { bind, DEFAULT_KEYS, keysFrom, TWEAKS, type Action } from "../src/engine/keys";
import type { Input } from "../src/engine/input";
import type { Pipeline } from "../src/engine/pipeline";
import { Collision } from "../src/engine/world";
import { noTags, type Person } from "../src/game/actor";
import { Squad, type Bot, type SquadHooks } from "../src/game/bots";
import { Bullets } from "../src/game/bullets";
import { Career } from "../src/game/career";
import { DIFFICULTY, FIELD, forgiven, levelOf, loadSettings, MODES, NADE_GAP, NADES, online, plain, prefsOf, RIFLES, untimed, type Difficulty, type Mode, type SandboxSetup, type Settings } from "../src/game/config";
import type { Fx } from "../src/game/fx";
import { Nav } from "../src/game/nav";
import { tunable } from "../src/game/outfit";
import { Player } from "../src/game/player";
import { Rig } from "../src/game/rig";
import { Sandbox, type Spot } from "../src/game/sandbox";
import { Score } from "../src/game/score";
import { Stats } from "../src/net/stats";
import { buildKit, loadMap } from "../src/world/build";
import { Kit } from "../src/world/kit";
const models = { ...(await import("../src/game/models")) }; mock.module("../src/game/models", () => ({ loadGear: async () => ({ nade: () => new THREE.Object3D() }) }));
afterAll(() => { mock.module("../src/game/models", () => models); }); // it would stay for every test after these
const { Gadgets } = await import("../src/game/gadgets");

setDefaultTimeout(60_000);
const FRESH: SandboxSetup = { bots: 0, level: "ducks", safe: true, ammo: true, stamina: true, power: true, speed: true };
const SOUK = await loadMap("souk"), v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), setup = (over: Partial<SandboxSetup> = {}): SandboxSetup => ({ ...FRESH, ...over });
const pad = () => { const down = new Set<Action>(), hit = new Set<Action>(); return { down, take: (a: Action) => hit.delete(a), axis: (n: Action, p: Action) => (down.has(p) ? 1 : 0) - (down.has(n) ? 1 : 0), tap(a: Action) { hit.add(a); down.add(a); } }; };
const run = (p: Player, i: ReturnType<typeof pad>, s: number, each?: () => void) => { for (let t = 0; t < s; t += 1 / 60) { p.update(1 / 60, i as unknown as Input, 0, 1); each?.(); } };

describe("the mode", () => {
  test("it's offline, untimed and fully yours, and the others are as they were", () => {
    const say = (m: Mode) => [online(m), untimed(m), tunable({ mode: m }), forgiven(m, "chill") > 0];
    expect(Object.fromEntries(MODES.map((m) => [m, say(m)]))).toEqual({ skirmish: [false, false, false, true], endless: [false, true, false, true], sandbox: [false, true, true, true], watch: [false, true, false, true], live: [true, false, false, false], private: [true, false, false, false], ranked: [true, false, false, false], zombies: [false, true, false, true] });
  });
  test("its bots are its own, so your matches stay as hard as you left them", () => { const s = { difficulty: "sharp" as const, sandbox: setup({ level: "ducks" }), watch: "promax" as const }; expect(MODES.map((mode) => levelOf({ ...s, mode }))).toEqual(["sharp", "sharp", "ducks", "promax", "sharp", "sharp", "sharp", "sharp"]); });
  test("nothing you do in it is recorded, even if you've picked another mode by the time it's saved", () => {
    let kept: string | null = null; const c = new Career({ getItem: () => kept, setItem: (_: string, x: string) => { kept = x; } }), s = new Score(true); let told = 0; c.onBank = () => { told++; };
    const kill = (o: Score) => { o.shot("AWP"); o.hit(noTags(), "AWP"); o.kill({ zone: "head", distance: 90, tags: noTags(), revenge: false, saved: false, weapon: "AWP" }, 0); }, clean = JSON.stringify(c.totals);
    kill(s); s.died(); c.bank(s); c.bank(s, true); expect(JSON.stringify(c.totals)).toBe(clean); expect([kept, told]).toEqual([null, 0]);
    const real = new Score(); kill(real); c.bank(real); expect([c.totals.kills, c.totals.heads, c.totals.guns.AWP!.kills, told]).toEqual([1, 1, 1, 1]);
  });
  test("it's counted like any mode, without names or codes", () => {
    const sent: [string, Record<string, string | number>][] = [], s = { map: "annex", sandboxMap: "souk", mode: "sandbox", difficulty: "sharp", sandbox: setup(), code: "s3cret", name: "Ana", tool: "blink", pick: 0, loadouts: RIFLES.map((r) => plain(r.id)) } as unknown as Settings;
    const w = new Stats(s, () => new Score(true), () => 1, (n, d) => sent.push([n, d]), () => 0); w.phase("playing"); w.phase("menu"); expect(sent[0]![1]).toMatchObject({ mode: "sandbox", bots: "ducks", map: "souk" }); expect(JSON.stringify(sent)).not.toMatch(/s3cret|Ana/);
  });
});

describe("what's saved", () => {
  const load = (saved: unknown) => { (globalThis as { localStorage?: unknown }).localStorage = { getItem: () => (typeof saved === "string" ? saved : JSON.stringify(saved)), setItem() {} }; try { return loadSettings(); } finally { delete (globalThis as { localStorage?: unknown }).localStorage; } };
  test("every mode comes back as you left it", () => { for (const mode of MODES) expect(load({ mode }).mode).toBe(mode); });
  test("a mode nobody knows is First to 40", () => { for (const mode of ["racing", "", null, 7]) expect(load({ mode }).mode).toBe("skirmish"); });
  test("its switches come back, and people from before it get them all on with no bots", () => { const mine = setup({ bots: 4, level: "sweaty", ammo: false, speed: false }); expect(load({ mode: "sandbox", sandbox: mine }).sandbox).toEqual(mine); expect(load({ mode: "endless" }).sandbox).toEqual(FRESH); });
  test("nonsense is put right", () => { for (const [bots, n] of [[99, FIELD], [-3, 0], [2.7, 2], ["many", 0], [null, 0]] as const) expect(load({ sandbox: { bots, level: "impossible" } }).sandbox).toMatchObject({ bots: n, level: "ducks" }); });
  test("broken storage doesn't hand out the defaults themselves", () => { load("{oops").sandbox.bots = 5; expect(load("{oops").sandbox.bots).toBe(0); });
  test("it stays in this browser, off your account", () => { expect(prefsOf(load({ mode: "sandbox" }))).not.toHaveProperty("sandbox"); expect(prefsOf(load({ mode: "sandbox" }))).not.toHaveProperty("mode"); });
});

describe("its keys", () => {
  test("keys saved before it keep every job they had", () => {
    const old = Object.fromEntries(Object.entries(DEFAULT_KEYS).filter(([a]) => !(TWEAKS as readonly string[]).includes(a))) as Partial<Record<Action, string[]>>; old.reload = ["KeyH"]; old.dive = ["KeyY", "KeyM"];
    const k = keysFrom(old); for (const [a, codes] of Object.entries(old)) expect(k[a as Action]).toEqual(codes!); expect([k.spot, k.return, k.slow]).toEqual([[], [], []]); expect(k.bot).toEqual(["KeyN"]);
    bind(k, "return", 0, "KeyU"); expect(keysFrom(k).return).toEqual(["KeyU"]);
  });
  test("they're new keys, and leave K and L to the recorder", () => { const used = Object.entries(DEFAULT_KEYS).flatMap(([a, codes]) => codes.map((c) => [c, a] as const)); for (const t of TWEAKS) for (const c of DEFAULT_KEYS[t]) { expect(used.filter(([u]) => u === c).length).toBe(1); expect(["KeyK", "KeyL"]).not.toContain(c); } });
});

describe("the marker", () => {
  let world: Collision; const none = { enemies: [] } as unknown as Squad;
  beforeAll(() => { const k = new Kit(); k.slab("cobble", -60, 60, -1, 0, -60, 60); k.slab("cobble", 20, 30, 1.25, 3, -5, 5); world = new Collision(k.soup); });
  const box = (spots = new Map<string, Spot>(), map = "souk", w = world) => new Sandbox(setup(), w, null as unknown as Nav, none, spots, map, () => {});
  const at = (x: number, y: number, z: number, yaw = 0) => { const p = new Player(world); p.spawn(v(x, y, z), yaw); run(p, pad(), 0.3); return p; };
  test("it puts you back where you were, facing the same way, standing still", () => {
    const b = box(), p = at(3, 0, 4, 1.2); p.pitch = -0.3; expect(b.save(p)).toBe(true); const was = p.pos.clone(), i = pad(); i.down.add("forward").add("sprint"); run(p, i, 1.5); i.tap("jump"); run(p, i, 0.2); p.yaw = 3; expect(p.pos.distanceTo(was)).toBeGreaterThan(4);
    b.back(p); expect(p.pos.distanceTo(was)).toBeLessThan(0.02); expect([p.yaw, p.pitch, p.vel.length()]).toEqual([1.2, -0.3, 0]); /* on your feet at once, so a jump on the very next frame counts */ expect(p.grounded).toBe(true); run(p, pad(), 0.5); expect(p.pos.distanceTo(was)).toBeLessThan(0.05); expect(p.grounded).toBe(true);
  });
  test("saved in the air, it's on the floor under you", () => { const b = box(), p = at(0, 0, 0), i = pad(); i.tap("jump"); run(p, i, 0.25); expect(p.grounded).toBe(false); expect(p.pos.y).toBeGreaterThan(0.4); expect(b.save(p)).toBe(true); expect(b.spot!.at.y).toBeCloseTo(0, 1); b.back(p); run(p, pad(), 0.2); expect(p.pos.y).toBeCloseTo(0, 1); });
  test("with no floor under you it stays where it was", () => { const b = box(), p = at(1, 0, 1); b.save(p); const was = b.spot!.at.clone(); p.pos.set(200, 5, 0); run(p, pad(), 0.1); expect(p.grounded).toBe(false); expect(b.save(p)).toBe(false); expect(b.spot!.at).toEqual(was); });
  test("each map has its own, and it's there when you come back", () => {
    const spots = new Map<string, Spot>(), one = box(spots, "souk"), p = at(5, 0, 5, 0.5); one.save(p); const two = box(spots, "metro"); expect(two.spot).toBeUndefined(); expect(two.group.visible).toBe(false); p.pos.set(-9, 0, -9); two.save(p);
    const again = box(spots, "souk"); expect(again.group.visible).toBe(true); again.back(p); expect([p.pos.x, p.pos.z, p.yaw]).toEqual([5, 5, 0.5]);
  });
  test("under something low you come back ducked, on the floor", () => { const b = box(), p = at(25, 0, 0); b.save(p); p.pos.set(0, 0, 0); b.back(p); run(p, pad(), 0.5); expect(p.pos.distanceTo(v(25, 0, 0))).toBeLessThan(0.1); });
  test("the same run from it goes the same way, whatever you were doing before", () => {
    const b = box(), p = at(0, 0, 40); b.save(p); const go = () => { b.back(p); const i = pad(); i.down.add("forward").add("sprint"); run(p, i, 0.8); i.tap("slide"); run(p, i, 0.2); i.tap("jump"); run(p, i, 0.6); return [p.pos.x, p.pos.y, p.pos.z, p.speed]; };
    const clean = go(), mess = pad(); mess.down.add("back").add("left").add("sprint"); mess.tap("jump"); run(p, mess, 0.3); mess.tap("dive"); run(p, mess, 0.1); const after = go(); clean.forEach((n, i) => expect(after[i]!).toBeCloseTo(n, 6));
  });
  test("coming in the first time puts it at your feet, and every life after starts on it", () => { const b = box(), p = at(-5, 0, 8); b.enter(p); expect(b.spot!.at.distanceTo(v(-5, 0, 8))).toBeLessThan(0.05); p.pos.set(30, 0, 30); b.enter(p); expect(p.pos.distanceTo(v(-5, 0, 8))).toBeLessThan(0.05); });
  test("your best speed is since you were last at it, and the one before is kept to beat", () => { const b = box(), p = at(0, 0, 40); b.save(p); const i = pad(); i.down.add("forward").add("sprint"); run(p, i, 1, () => b.track(p)); const top = b.best; expect(top).toBeGreaterThan(5); run(p, pad(), 1, () => b.track(p)); expect(b.best).toBe(top); b.back(p); expect([b.best, b.last]).toEqual([0, top]); b.back(p); expect(b.last).toBe(top); });
});

describe("the switches", () => {
  const box = (over: Partial<SandboxSetup>) => new Sandbox(setup(over), null as unknown as Collision, null as unknown as Nav, null as unknown as Squad, new Map(), "souk", () => {});
  test("you can't die, unless you'd like to", () => { expect(box({}).least).toBeGreaterThan(0); expect(box({ safe: false }).least).toBe(-Infinity); });
  test("magazines never run down, but a gun with one round still gets loaded", () => { expect([box({}).endless({ mag: 7 }), box({}).endless({ mag: 1 }), box({ ammo: false }).endless({ mag: 7 })]).toEqual([true, false, false]); });
  test("a refill fills every pocket at once", () => {
    const k = new Kit(); k.slab("cobble", -60, 60, -1, 0, -60, 60); const w = new Collision(k.soup), p = new Player(w); p.spawn(v(0, 0, 0), 0); const g = new Gadgets(w, { room: new Float32Array(400), smoke: Array.from({ length: 4 }, () => new THREE.Vector4(0, -100, 0, 0)) } as unknown as Pipeline, { puff() {}, emit() {} } as unknown as Fx, "none");
    while (g.pull("frag", p)) { g.toss(p); g.update(NADE_GAP, p, v(0, 0, 0)); } expect(g.pockets.frag.n).toBe(0); g.refill(); expect(g.pockets.frag.n).toBe(NADES.frag.carry); expect(g.pull("frag", p)).toBe(true);
  });
});

describe("its bots", () => {
  let soldier: THREE.Object3D, world: Collision, nav: Nav; const map = SOUK, me = v(...map.spawns[0]![0]!);
  class Bones extends Rig { constructor() { super(soldier); } override setVisible() { this.root.visible = false; } override startRagdoll() {} }
  beforeAll(async () => { soldier = (await new GLTFLoader().parseAsync(await Bun.file("public/models/soldier.glb").arrayBuffer(), "")).scene; world = new Collision(buildKit(map).soup); nav = new Nav(world, map); });
  const field = (over: Partial<SandboxSetup> = {}) => {
    const set = setup(over), p = new Player(world); p.spawn(me.clone(), 0); let out = 0; const shots: Bot[] = [];
    const you = { id: 1, name: "You", team: 0, human: true, alive: true, kills: 0, deaths: 0, heads: 0, notice: 0, decoy: null, pos: p.pos, vel: p.vel, eye: (o: THREE.Vector3) => p.eyePos(o), head: (o: THREE.Vector3) => p.eyePos(o), chest: (o: THREE.Vector3) => o.copy(p.pos).setY(p.pos.y + 1.17), trace: () => null, hurt: () => false } as unknown as Person;
    const hooks = { shot: (b: Bot) => shots.push(b), arm() {}, nade() {}, burst() {}, hit() {}, cue() {}, step() {}, smoked: () => false } as unknown as SquadHooks;
    const bullets = new Bullets(world, { impact() {}, trail() {} } as unknown as Fx, () => squad.bots, () => v(0, -999, 0), { onHit() {}, onImpact() {}, onNearMiss() {}, smokeOnLine: () => false });
    const squad: Squad = new Squad(map, world, nav, DIFFICULTY[set.level], () => [you], bullets, hooks, () => { if (++out > FIELD) throw new Error("no bodies left"); return new Bones(); }, [0, set.bots]);
    const box = new Sandbox(set, world, nav, squad, new Map(), map.id, () => { out--; }), go = (s: number) => { for (let i = 0; i < s * 40; i++) { squad.update(1 / 40); bullets.update(1 / 40); } };
    // look at open floor, somewhere a bot can stand
    const aim = () => { for (let a = 0; a < 48; a++) { p.yaw = (a / 48) * Math.PI * 2; p.pitch = -0.2; const to = p.point(90)?.to, n = to ? nav.nearest(to) : -1; if (to && n >= 0 && v(nav.x[n]!, nav.y[n]!, nav.z[n]!).distanceTo(to) < 1 && to.distanceTo(p.pos) > 3) return to.clone(); } throw new Error("nowhere to stand one"); };
    const kill = (b: Bot) => b.hurt({ zone: "torso", point: b.pos.clone(), dir: v(0, 0, -1), damage: 999, from: you, weapon: "AWP", distance: 30, tags: noTags() });
    return { set, p, you, squad, box, go, aim, kill, shots, bodies: () => out };
  };
  test("nobody's there until you ask, then as many as you like", () => { const f = field(); expect(f.box.count).toBe(0); f.go(2); expect(f.box.count).toBe(0); f.box.crowd(5); expect([f.box.count, f.set.bots]).toEqual([5, 5]); f.go(1); expect(f.squad.bots.every((b) => b.alive && b.team === 1)).toBe(true); f.box.crowd(2); expect([f.box.count, f.bodies()]).toEqual([2, 2]); });
  test("clearing them hands every body back, so you can fill it again and again", () => { const f = field(); for (let i = 0; i < 4; i++) { f.box.crowd(FIELD); f.go(0.2); f.kill(f.squad.bots[0]!); f.box.crowd(0); expect([f.box.count, f.bodies()]).toEqual([0, 0]); f.go(0.2); } });
  test("one stands where you look, facing you, stays there, and comes back there", () => {
    const f = field(), to = f.aim(); expect(f.box.put(f.p)).toBe("stood"); const b = f.squad.bots[0]!, home = b.home!.at.clone(); expect(b.pos.distanceTo(to)).toBeLessThan(2.6); expect(Math.cos(b.yaw - Math.atan2(-(f.p.pos.x - b.pos.x), -(f.p.pos.z - b.pos.z)))).toBeGreaterThan(0.99);
    f.go(8); expect(b.pos.distanceTo(home)).toBeLessThan(1); expect(f.kill(b)).toBe(true); expect(b.alive).toBe(false); for (let i = 0; i < 40 && !b.alive; i++) f.go(0.5); expect(b.alive).toBe(true); f.go(6); expect(b.pos.distanceTo(home)).toBeLessThan(1.6);
  });
  test("two can't stand in one place", () => { const f = field(); f.aim(); expect([f.box.put(f.p), f.box.put(f.p), f.box.count]).toEqual(["stood", "taken", 1]); });
  test("however good it is, and whatever you do to draw it out, it holds that spot", () => {
    const f = field({ level: "sweaty" }), was = f.p.pos.clone(); for (let a = 0; a < 48 && f.box.count < 5; a++) { f.p.yaw = (a / 48) * Math.PI * 2; f.p.pitch = -0.2; f.box.put(f.p); } expect(f.box.count).toBeGreaterThan(2); const homes = f.squad.bots.map((b) => b.home!.at.clone()); let far = 0;
    // reload in their hearing, duck out of sight, come back, and now and then drop one
    for (let i = 0; i < 40; i++) { f.p.pos.copy(was).setY(i % 2 ? was.y - 60 : was.y); f.squad.reloading(f.you); if (i % 8 === 7) { const b = f.squad.bots.find((o) => o.alive); if (b) f.kill(b); } for (let j = 0; j < 8; j++) { f.go(0.25); f.squad.bots.forEach((o, n) => { if (!o.alive) return; if (o.brain.do === "travel") far = Math.max(far, o.brain.path.at(-1)!.distanceTo(homes[n]!)); else { expect(["think", "stand"]).toContain(o.brain.do); far = Math.max(far, o.pos.distanceTo(homes[n]!)); } }); } } expect(far).toBeLessThan(1.6);
  });
  test("one put down by hand isn't there next time", () => { const f = field(); f.aim(); f.box.put(f.p); expect(f.set.bots).toBe(0); });
  test("it says so when there's no room, or nowhere to stand", () => { const f = field({ bots: FIELD }); f.aim(); expect(f.box.put(f.p)).toBe("full"); expect(f.box.count).toBe(FIELD); f.box.crowd(0); f.p.pitch = 1.5; expect(f.box.put(f.p)).toBe("nowhere"); expect(f.box.count).toBe(0); });
  // one stands in plain view, since bots only know what they see or hear and the rest may not find somebody standing still and silent within the minute
  test("sitting ducks never shoot, and you can wake them up while playing", () => { const f = field({ bots: 5 }); f.aim(); expect(f.box.put(f.p)).toBe("stood"); f.go(25); expect(f.shots.length).toBe(0); f.box.train("sharp" satisfies Difficulty); expect(f.set.level).toBe("sharp"); f.go(60); expect(f.shots.length).toBeGreaterThan(0); expect(f.box.count).toBe(6); });
  test("bots in a match aren't tied to a spot", () => { const f = field(); for (let i = 0; i < 4; i++) f.squad.add(1); expect(f.squad.bots.every((b) => b.home === null)).toBe(true); });
});
