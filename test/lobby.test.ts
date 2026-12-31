import { beforeAll, describe, expect, test, setDefaultTimeout } from "bun:test";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Room, type Ground, type Guest } from "../server/room";
import { Collision } from "../src/engine/world";
import { Bullets } from "../src/game/bullets";
import { KNIVES, RIFLES, SIDEARMS, loadSettings, type Settings } from "../src/game/config";
import { outfit } from "../src/game/outfit";
import { Nav } from "../src/game/nav";
import { BREAK, TICKS, readUp, settled, type Down } from "../src/net/protocol";
import { HITSCAN, LIVE, fresh, mend, playable, preset, ruled, strike, type Rules } from "../src/net/rules";
import { buildKit, loadMap } from "../src/world/build";

setDefaultTimeout(60_000);
globalThis.localStorage ??= { getItem: () => null, setItem() {} } as unknown as Storage;
const settings = (over: Partial<Settings> = {}): Settings => ({ ...loadSettings(), ...over });

let grounds: Ground[];
beforeAll(async () => {
  const soldier = (await new GLTFLoader().parseAsync(await Bun.file("public/models/soldier.glb").arrayBuffer(), "")).scene;
  grounds = (await Promise.all(["souk", "annex"].map(loadMap))).map((def) => { const collision = new Collision(buildKit(def).soup); return { def, collision, nav: new Nav(collision, def), soldier }; });
});
const pick = async (id: string) => { const g = grounds.find((g) => g.def.id === id); if (!g) throw new Error("it wouldn't build"); return g; };
const lobby = () => new Room("p", grounds[0]!, "normal", "live", pick);
const enter = (room: Room, name: string) => { const got: Down[] = [], g = room.join(name, (m) => got.push(m)); return { g, got, last: <T extends Down["t"]>(t: T) => got.findLast((m): m is Extract<Down, { t: T }> => m.t === t) }; };
const set = (room: Room, g: Guest, p: unknown) => room.hear(g, { t: "rules", p });
const run = (room: Room, seconds: number) => { for (let i = 0; i < seconds * TICKS; i++) room.tick(1 / TICKS); };
const sizes = (room: Room, t: 0 | 1) => [room.people.filter((p) => p.team === t).length, room.squad.bots.filter((b) => b.team === t).length];

describe("a private room", () => {
  test("starts in a lobby run by whoever opened it, and hands over to whoever has been there longest", () => {
    const room = lobby(), a = enter(room, "a"), b = enter(room, "b"), c = enter(room, "c");
    expect(room.lobby).toBe(true); expect(a.last("welcome")!.priv).toMatchObject({ owner: a.g.id, lobby: true });
    room.leave(b.g); expect(room.owner).toBe(a.g); room.leave(a.g); expect(room.owner).toBe(c.g); expect(c.last("rules")!.owner).toBe(c.g.id);
    const d = enter(room, "d"); room.leave(c.g); expect(room.owner).toBe(d.g);
  });
  test("only the owner changes the rules, and only in the lobby, and what they send is clamped", () => {
    const room = lobby(), a = enter(room, "a"), b = enter(room, "b");
    set(room, b.g, { goal: 7 }); expect(room.rules.goal).toBe(50);
    set(room, a.g, { goal: 99999, gravity: -4, health: 1e9, speed: 3, respawn: 500, limit: 5, map: "nowhere", skill: "godlike", banned: ["awp", "toString", 7], tuning: "room" });
    expect(room.rules).toMatchObject({ goal: 999, gravity: 5, health: 1000, speed: 10, respawn: 60, limit: 30, map: grounds[0]!.def.id, skill: "normal", banned: ["awp"], tuning: "room" });
    expect(b.last("rules")!.rules.goal).toBe(999); set(room, a.g, { speed: HITSCAN }); expect(room.rules.speed).toBe(HITSCAN);
    set(room, a.g, { tunes: { awp: { cycle: 99, kick: 0.5 }, nothing: { cycle: 2 } } }); expect(room.rules.tunes).toEqual({ awp: { cycle: 2.5, kick: 0.5 } });
    room.hear(a.g, readUp(JSON.stringify({ t: "start" }))!); expect(room.lobby).toBe(false); const was = JSON.stringify(room.rules); set(room, a.g, { goal: 7 }); expect(JSON.stringify(room.rules)).toBe(was);
  });
  test("each team has its own seats, and its own bots, so teams can be lopsided or a plain 1v1", () => {
    const room = lobby(), a = enter(room, "a"), b = enter(room, "b"); expect(a.g.team).not.toBe(b.g.team);
    set(room, a.g, { sides: [{ seats: 2 }, { seats: 6 }] }); expect(room.rules.sides.map((s) => s.seats)).toEqual([2, 6]);
    set(room, a.g, { sides: [{ seats: 0 }, null] }); expect(room.rules.sides[0].seats).toBe(1); set(room, a.g, { sides: [{ seats: 2 }, { seats: 1 }] });
    expect(room.rules.sides[1].seats).toBe(1); set(room, a.g, { sides: [{ bots: false }, { bots: false }] });
    room.hear(a.g, { t: "start" }); expect(room.squad.bots.length).toBe(0); expect(room.full).toBe(false);
    expect(room.people.filter((p) => p.team === 0).length).toBe(1);
  });
  test("a team can't shrink below the people on it, and empty seats stay empty with bots off", () => {
    const room = lobby(), a = enter(room, "a"), b = enter(room, "b"), c = enter(room, "c"); set(room, a.g, { sides: [{ seats: 1 }, { seats: 1 }] }); expect(room.rules.sides.map((s) => s.seats)).toEqual([2, 1]);
    set(room, a.g, { sides: [{ bots: true }, { bots: false }] }); room.hear(a.g, { t: "start" });
    expect(sizes(room, 0)).toEqual([2, 0]); expect(sizes(room, 1)).toEqual([1, 0]); expect(room.full).toBe(true); void b; void c;
  });
  test("bots take the seats the people don't, per team, and give them back", () => {
    const room = lobby(), a = enter(room, "a"); set(room, a.g, { sides: [{ seats: 3 }, { seats: 5 }] }); room.hear(a.g, { t: "start" });
    expect(sizes(room, a.g.team)[1]).toBe(a.g.team ? 4 : 2); const t = (a.g.team ^ 1) as 0 | 1; expect(sizes(room, t)[1]).toBe(t ? 5 : 3);
    const b = enter(room, "b"); expect(b.g.team).toBe(t); expect(b.last("welcome")!.priv!.lobby).toBe(false); expect(room.squad.bots.length).toBe(6); room.leave(b.g); expect(room.squad.bots.length).toBe(7);
  });
  test("the owner can move people between teams, but not into a full one", () => {
    const room = lobby(), a = enter(room, "a"), b = enter(room, "b"), to = (b.g.team ^ 1) as 0 | 1;
    room.hear(b.g, { t: "move", id: a.g.id, team: b.g.team }); expect(a.g.team).not.toBe(b.g.team);
    room.hear(a.g, { t: "move", id: b.g.id, team: a.g.team }); expect(b.g.team).toBe(a.g.team); expect(b.last("seats")!.seats.find((s) => s.id === b.g.id)!.team).toBe(a.g.team);
    set(room, a.g, { sides: [{ seats: 2 }, { seats: 1 }] }); room.hear(a.g, { t: "move", id: b.g.id, team: to }); expect(b.g.team).toBe(a.g.team);
  });
  test("a match locks the rules, and after it ends and the break runs out everyone is in the lobby again", () => {
    const room = lobby(), a = enter(room, "a"), b = enter(room, "b"); set(room, a.g, { goal: 1 }); room.hear(a.g, { t: "start" });
    expect(a.last("welcome")!.priv).toMatchObject({ lobby: false }); expect(room.lobby).toBe(false); run(room, 0.2);
    room.hear(a.g, { t: "spawn", p: [0, -50, 0] }); room.hear(b.g, { t: "spawn", p: [0, -50, 0] }); room.hear(a.g, { t: "hit", v: b.g.id, life: b.g.life, zone: "head", damage: 999, gun: RIFLES[0]!.name, p: [0, 1, 0], n: [0, 0, 1] });
    expect(a.last("over")).toBeDefined(); run(room, BREAK - 1); expect(room.lobby).toBe(false); run(room, 2);
    expect(room.lobby).toBe(true); expect(b.last("lobby")).toBeDefined(); expect(a.g.alive).toBe(false); set(room, a.g, { goal: 7 }); expect(room.rules.goal).toBe(7);
    room.hear(a.g, { t: "start" }); expect(room.lobby).toBe(false); expect(room.score).toEqual([0, 0]);
  });
  test("won't start until somebody would have a weapon, and a knife is enough", () => {
    const room = lobby(), a = enter(room, "a"), all = [...RIFLES, ...SIDEARMS, ...KNIVES].map((w) => w.id); set(room, a.g, { banned: all }); expect(room.rules.banned.length).toBe(all.length);
    room.hear(a.g, { t: "start" }); expect(room.lobby).toBe(true);
    set(room, a.g, { banned: all.filter((id) => id !== KNIVES[2]!.id) }); room.hear(a.g, { t: "start" }); expect(room.lobby).toBe(false);
  });
  test("a new map is built while everyone waits in the lobby, and the match starts on it once it's there", async () => {
    const room = lobby(), a = enter(room, "a"), b = enter(room, "b"), [here, other] = grounds.map((g) => g.def.id); expect(a.last("welcome")!.priv!.ready).toBe(true); set(room, a.g, { map: other });
    expect(b.last("rules")).toMatchObject({ rules: { map: other }, ready: false }); expect(room.ground.def.id).toBe(here!); room.hear(a.g, { t: "start" }); expect(room.lobby).toBe(true);
    expect(enter(room, "c").last("welcome")!.priv!.ready).toBe(false); await Bun.sleep(0); expect(b.last("rules")).toMatchObject({ rules: { map: other }, ready: true }); room.hear(a.g, { t: "start" }); expect(room.lobby).toBe(false); expect(room.ground.def.id).toBe(other!);
  });
  test("a new room lets people in and takes rules before its first map is built, and starts once it is", async () => {
    const done: (() => void)[] = [], room = new Room("p", "annex", "normal", "live", (id) => new Promise((ok) => done.push(() => void pick(id).then(ok)))), a = enter(room, "a"), b = enter(room, "b");
    expect(b.last("welcome")).toMatchObject({ map: "annex", priv: { lobby: true, ready: false } }); set(room, a.g, { goal: 7 }); expect(b.last("rules")).toMatchObject({ rules: { goal: 7 }, ready: false });
    run(room, 1); room.hear(a.g, { t: "start" }); expect(room.lobby).toBe(true); expect(done.length).toBe(1);
    done[0]!(); await Bun.sleep(0); expect(b.last("rules")).toMatchObject({ rules: { map: "annex", goal: 7 }, ready: true }); room.hear(a.g, { t: "start" }); expect(room.lobby).toBe(false); expect(room.ground.def.id).toBe("annex");
  });
  test("a new room whose first map won't build goes to the usual one, and gives up if that won't either until another is picked", async () => {
    const said = console.error; console.error = () => {};
    try {
      const room = new Room("p", "quarry", "normal", "live", pick), a = enter(room, "a"); await Bun.sleep(0); expect(a.last("rules")).toMatchObject({ rules: { map: LIVE.map }, ready: true });
      const asked: string[] = [], stuck = new Room("p", "quarry", "normal", "live", (id) => { asked.push(id); return id === "annex" ? pick(id) : Promise.reject(new Error("no")); }), c = enter(stuck, "c"); await Bun.sleep(0); expect(asked).toEqual(["quarry", LIVE.map]); expect(c.last("rules")!.ready).toBe(false);
      set(stuck, c.g, { map: "annex" }); await Bun.sleep(0); expect(c.last("rules")).toMatchObject({ rules: { map: "annex" }, ready: true });
    } finally { console.error = said; }
  });
  test("a map that won't build gives way to the one before it", async () => {
    const said = console.error; console.error = () => {}; const room = lobby(), a = enter(room, "a"); set(room, a.g, { map: "quarry" }); expect(room.rules.map).toBe("quarry"); await Bun.sleep(0); console.error = said;
    expect(a.last("rules")).toMatchObject({ rules: { map: grounds[0]!.def.id }, ready: true }); room.hear(a.g, { t: "start" }); expect(room.lobby).toBe(false);
  });
  test("going through a lot of maps only builds the one they stop at, and the one on its way", async () => {
    const asked: string[] = [], open: (() => void)[] = [], room = new Room("p", grounds[0]!, "normal", "live", (id) => { asked.push(id); return new Promise((ok) => open.push(() => ok({ ...grounds[1]!, def: { ...grounds[1]!.def, id } }))); }), a = enter(room, "a");
    for (const map of ["annex", "quarry", "rooftops", "dunes"]) set(room, a.g, { map }); open.shift()!(); await Bun.sleep(0); expect(room.ground.def.id).toBe("souk"); open.shift()!(); await Bun.sleep(0); expect(asked).toEqual(["annex", "dunes"]); expect(room.ground.def.id).toBe("dunes");
  });
  test("nobody is kicked for idling in the lobby, and respawn time is the room's", () => {
    const room = lobby(), a = enter(room, "a"); run(room, 600); expect(room.people.length).toBe(1);
    set(room, a.g, { respawn: 6 }); room.hear(a.g, { t: "start" }); run(room, 0.1); room.hear(a.g, { t: "spawn", p: [0, -50, 0] }); expect(a.g.alive).toBe(true);
  });
  test("a room's own wait is kept to, however long, but never holds anyone out of a match that's just begun", () => {
    const room = lobby(), a = enter(room, "a"), b = enter(room, "b"), go = (g: Guest) => room.hear(g, { t: "spawn", p: [0, -50, 0] }); expect(room.rules.respawn).toBe(4); set(room, a.g, { respawn: 30 }); room.hear(a.g, { t: "start" }); go(a.g); go(b.g); expect(b.g.alive).toBe(true);
    room.hear(a.g, { t: "hit", v: b.g.id, life: b.g.life, zone: "head", damage: 999, gun: "Intervention", p: [0, 1, 0], n: [0, 0, 1] }); expect(b.g.alive).toBe(false); run(room, 29); go(b.g); expect(b.g.alive).toBe(false); run(room, 1); go(b.g); expect(b.g.alive).toBe(true);
  });
  test("an open game is not a lobby", () => { const room = new Room("o", grounds[0]!); expect(room.lobby).toBe(false); expect(room.rules.sides[0].seats).toBe(8); const a = enter(room, "a"); expect(a.last("welcome")!.priv).toBeUndefined(); room.hear(a.g, { t: "rules", p: { goal: 1 } }); expect(room.rules.goal).toBe(50); });
});

describe("rules in play", () => {
  test("a banned main gun is the Intervention, banned parts and powers go, and a slot with nothing left is empty", () => {
    const r: Rules = { ...fresh("souk"), banned: ["ak47", "reddot", "grapple", "frag", "smoke"] }, s = settings({ pick: RIFLES.findIndex((q) => q.id === "ak47"), tool: "grapple" }), l = s.loadouts[s.pick]!; l.parts = { optic: "reddot", muzzle: "brake" };
    const o = outfit(s, r); expect(o.guns[0].gun.id).toBe("intervention"); expect(o.guns[0].parts).toEqual({}); expect(o.tool).toBe("none"); expect(o.nade).toBe("impact"); expect(o.smoke).toBe(false); expect(o.bare).toEqual([false, false, false]);
    expect(outfit(s).guns[0].gun.id).toBe("ak47");
    const knives: Rules = { ...fresh("souk"), banned: preset(fresh("souk"), "knives") }, k = outfit(s, knives); expect(k.bare).toEqual([true, true, false]);
    const none = mend(fresh("souk"), { banned: [...preset(fresh("souk"), "knives"), ...KNIVES.map((n) => n.id)] }, { known: () => true, held: [0, 0] }); expect(none.banned.includes("kabar")).toBe(true); expect(playable(none)).toBe(false);
    const p = preset(fresh("souk"), "snipers"); expect(p).toContain("ak47"); expect(p).not.toContain("awp"); expect(preset({ ...fresh("souk"), banned: ["reddot", "ak47"] }, "all")).toEqual(["reddot"]);
  });
  test("room tuning, bullet speed and gravity change the gun everyone fires", () => {
    const awp = RIFLES.find((q) => q.id === "awp")!, r = { ...fresh("souk"), tuning: "room" as const, tunes: { awp: { cycle: 2 } }, speed: 50, gravity: 200 };
    const g = ruled(awp, r); expect(g.cycle).toBeCloseTo(awp.cycle / 2); expect(g.velocity).toBe(awp.velocity / 2); expect(g.drop).toBe(awp.drop * 2);
    expect(ruled(awp, { ...r, tuning: "off" }).cycle).toBe(awp.cycle); expect(ruled(awp, { ...r, tuning: "own" }, { cycle: 2 }).cycle).toBeCloseTo(awp.cycle / 2); expect(ruled(awp, { ...r, speed: HITSCAN }).drop).toBe(0);
    const s = settings({ pick: RIFLES.findIndex((q) => q.id === "awp") }); expect(outfit(s, r).guns[0].gun.velocity).toBe(awp.velocity / 2);
  });
  test("health and headshots-only scale what a hit does, and blasts and blades aren't shots", () => {
    expect(strike({ headshots: false, health: 200 }, "torso", "AWP", 100)).toBe(50); expect(strike({ headshots: false, health: 1 }, "limb", "AWP", 1)).toBe(100);
    expect(strike({ headshots: true, health: 100 }, "torso", "AWP", 100)).toBe(0); expect(strike({ headshots: true, health: 100 }, "head", "AWP", 100)).toBe(100); expect(strike({ headshots: true, health: 100 }, "torso", "Frag", 100)).toBe(100);
  });
  test("a guest in a room takes the room's hits: headshots only, and a body with more to give", () => {
    const room = lobby(), a = enter(room, "a"), b = enter(room, "b"); set(room, a.g, { headshots: true, health: 200 }); room.hear(a.g, { t: "start" }); run(room, 0.1); room.hear(a.g, { t: "spawn", p: [0, -50, 0] }); room.hear(b.g, { t: "spawn", p: [0, -50, 0] });
    const hit = (zone: string) => room.hear(a.g, { t: "hit", v: b.g.id, life: b.g.life, zone: zone as "head", damage: 80, gun: RIFLES[0]!.name, p: [0, 1, 0], n: [0, 0, 1] });
    hit("torso"); expect(b.g.hp).toBe(100); hit("head"); expect(b.g.hp).toBeGreaterThan(50); expect(b.g.hp).toBeLessThan(100); const left = b.g.hp; hit("head"); hit("head"); expect(left).toBeGreaterThan(b.g.hp);
  });
  test("bullets fly at the room's speed, and a hitscan one is there at once", () => {
    const g = grounds[0]!, still = { impact() {}, trail() {} } as never, victim = { id: 1, name: "v", team: 1, human: false, alive: true, hurt: () => false, pos: new THREE.Vector3(0, 0, -40), trace: (a: THREE.Vector3, b: THREE.Vector3) => (b.z <= -40 ? { zone: "torso", t: 0.99, point: b.clone() } : null) } as never;
    for (const [speed, hit] of [[HITSCAN, true], [100, false]] as const) {
      let hits = 0; const world = g.collision.apart(), bullets = new Bullets(world, still, () => [victim], () => new THREE.Vector3(0, -999, 0), { onHit: () => { hits++; }, onImpact() {}, onNearMiss() {}, smokeOnLine: () => false, onBlock() {} });
      const gun = ruled(RIFLES.find((q) => q.id === "awp")!, { ...fresh("souk"), speed });
      bullets.fire({ origin: new THREE.Vector3(0, 10000, 0), muzzle: new THREE.Vector3(0, 10000, 0), dir: new THREE.Vector3(0, 0, -1), speed: gun.velocity, drop: gun.drop, power: gun.power, from: { team: 0, human: false, pos: new THREE.Vector3(), id: 9 } as never, gun, slack: 0, tags: {} } as never);
      bullets.update(0.02); expect(hits).toBe(hit ? 1 : 0);
    }
  });
  test("no goal and no limit never end a match, and the world's other numbers stay as they were", () => {
    expect(settled({ goal: 0, limit: 0 }, 999, 0, 99999)).toBe(false); expect(settled({ goal: 0, limit: 60 }, 3, 1, 61)).toBe(true); expect(settled({ goal: 5, limit: 0 }, 5, 1, 0)).toBe(true);
    const r = mend(LIVE, { gravity: 17, feet: "flow", headshots: true }, { known: () => true, held: [0, 0] }); expect(r).toMatchObject({ gravity: 17, feet: "flow", headshots: true, health: 100 }); expect(mend(r, "nonsense", { known: () => true, held: [0, 0] })).toBe(r);
  });
});
