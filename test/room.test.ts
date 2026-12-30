import { afterEach, beforeAll, beforeEach, describe, expect, test, setDefaultTimeout } from "bun:test";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Room, type Ground, type Guest } from "../server/room";
import { Collision } from "../src/engine/world";
import { DIFFICULTY, GROWN, HEAL, NADES, PAINTS, RIFLES, fade, seasoned } from "../src/game/config";
import { DEEDS } from "../src/game/manner";
import { Nav } from "../src/game/nav";
import { BREAK, GOAL, IDLE, RULES, SEATS, TICKS, cleanName, readUp, type Down } from "../src/net/protocol";
import { buildKit, loadMap } from "../src/world/build";

// whole matches are played out in here, which takes a while on a busy machine
setDefaultTimeout(60_000);

let ground: Ground;
beforeAll(async () => {
  const def = await loadMap("souk"), collision = new Collision(buildKit(def).soup), soldier = (await new GLTFLoader().parseAsync(await Bun.file("public/models/soldier.glb").arrayBuffer(), "")).scene;
  ground = { def, collision, nav: new Nav(collision, def), soldier };
});
// Keep live matches reproducible, including how long it takes to see each event.
const random = Math.random;
beforeEach(() => {
  let seed = 1;
  Math.random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 2 ** 32; };
});
afterEach(() => { Math.random = random; });

const rifle = RIFLES[0]!;
const enter = (room: Room, name: string, level?: number) => { const got: Down[] = [], g = room.join(name, (m) => got.push(m), undefined, level); return { g, got, last: <T extends Down["t"]>(t: T) => got.findLast((m): m is Extract<Down, { t: T }> => m.t === t) }; };
const far = (room: Room, g: Guest) => room.hear(g, { t: "spawn", p: [0, -50, 0] });
const shoot = (room: Room, g: Guest, v: { id: number; life: number }, over = {}) => room.hear(g, { t: "hit", v: v.id, life: v.life, zone: "head", damage: 999, gun: rifle.name, p: [0, 1, 0], n: [0, 0, 1], ...over });
const run = (room: Room, seconds: number) => { for (let i = 0; i < seconds * TICKS; i++) room.tick(1 / TICKS); };

// Timer and human-message tests still drive Room.tick at the server tick rate,
// but bot decisions and movement are irrelevant to those assertions.
const clockRoom = () => {
  const room = new Room("t", ground);
  room.squad.update = () => {};
  return room;
};

// The observer, weapon feed and CPU budget can all use the same live match.
let unattended: { each: number; kills: number; spectator: ReturnType<typeof enter> } | undefined;
function unattendedMatch() {
  if (unattended) return unattended;
  const room = new Room("t", ground), spectator = enter(room, "a"), seconds = 20;
  run(room, 5);
  const from = process.cpuUsage().user;
  run(room, seconds);
  const each = (process.cpuUsage().user - from) / 1000 / (seconds * TICKS);
  const kills = room.squad.bots.reduce((n, b) => n + b.kills, 0);
  return unattended = { each, kills, spectator };
}

describe("a live room", () => {
  test("people take bots' seats on the emptier side and give them back", () => {
    const room = new Room("t", ground), a = enter(room, "Ana"), b = enter(room, "Ana"), sides = () => [0, 1].map((t) => room.people.filter((p) => p.team === t).length + room.squad.bots.filter((x) => x.team === t).length);
    expect(a.g.team).not.toBe(b.g.team); expect(b.g.name).toBe("Ana 2"); expect(sides()).toEqual([SEATS, SEATS]); expect(room.squad.bots.length).toBe(SEATS * 2 - 2);
    room.leave(a.g); room.leave(a.g); expect(sides()).toEqual([SEATS, SEATS]); expect(room.squad.bots.length).toBe(SEATS * 2 - 1);
    while (!room.full) enter(room, "x"); expect(room.squad.bots.length).toBe(0); expect(sides()).toEqual([SEATS, SEATS]);
  });
  test("a kill counts once, for the right life, and only against the other side", () => {
    const room = new Room("t", ground), a = enter(room, "a"), b = enter(room, "b"); far(room, a.g); far(room, b.g);
    shoot(room, a.g, b.g, { life: 7 }); shoot(room, a.g, b.g, { gun: "toString" }); shoot(room, a.g, b.g, { damage: -50 }); expect(b.g.alive).toBe(true); expect(b.g.hp).toBe(100);
    shoot(room, a.g, b.g); shoot(room, a.g, b.g); expect(b.g.alive).toBe(false); expect(a.g.kills).toBe(1); expect(room.score[a.g.team]).toBe(1); expect(a.last("kill")).toMatchObject({ k: a.g.id, v: b.g.id, gun: rifle.name, head: true });
    const friend = room.squad.bots.find((x) => x.team === a.g.team)!, was = friend.hp; shoot(room, a.g, friend); expect(friend.hp).toBe(was);
  });
  test("a hit does no more than that gun could to that part of you from there", () => {
    const room = new Room("t", ground), a = enter(room, "a"), b = enter(room, "b"), took = (gun: string, zone: string, metres: number) => { room.hear(a.g, { t: "spawn", p: [0, -50, 0] }); room.hear(b.g, { t: "spawn", p: [metres, -50, 0] }); a.g.pos.set(0, -50, 0); b.g.pos.set(metres, -50, 0); b.g.hp = 100; b.g.alive = true; shoot(room, a.g, b.g, { gun, zone }); return b.last("hurt")!.damage; };
    // give or take how far both could have moved since: the gun's best anywhere within a street's width of there
    const best = (r: (typeof RIFLES)[number], zone: "head" | "torso" | "limb", metres: number) => Math.max(...Array.from({ length: 41 }, (_, i) => metres - 20 + i).filter((m) => m >= 0).map((m) => r.damage[zone] * fade(r, m)));
    for (const r of RIFLES.filter((q) => ["scout", "intervention", "awp", "barrett"].includes(q.id))) for (const zone of ["head", "torso", "limb"] as const) for (const m of [10, 40, 150, 200]) expect(took(r.name, zone, m)).toBeCloseTo(best(r, zone, m), 1);
    expect(took("Scout", "torso", 200)).toBeLessThan(took("Scout", "torso", 10));
  });
  test("health waits five seconds after a hit, then comes back slowly and speeds up", () => {
    const room = clockRoom(), a = enter(room, "a"), b = enter(room, "b"), wait = (s: number) => { for (let i = 0; i < s * TICKS; i++) { b.g.heard = Infinity; room.tick(1 / TICKS); } }; far(room, a.g); far(room, b.g);
    shoot(room, a.g, b.g, { damage: 90 }); const left = b.g.hp; expect(left).toBeLessThan(20); expect(left).toBeGreaterThan(0);
    wait(4.8); expect(b.g.hp).toBe(left); wait(1.2); const first = b.g.hp; wait(1); const second = b.g.hp; wait(1); expect(first).toBeGreaterThan(left); expect(b.g.hp - second).toBeGreaterThan((second - first) * 2); expect(b.g.hp).toBeLessThan(100 - HEAL.peak * 3); wait(100 / HEAL.peak); expect(b.g.hp).toBe(100);
  });
  test("everyone else sees a hit that didn't kill, whoever dealt it and whoever took it, and a kill isn't told twice", () => {
    const room = new Room("t", ground), a = enter(room, "a"), b = enter(room, "b"), c = enter(room, "c"); for (const x of [a, b, c]) far(room, x.g);
    shoot(room, a.g, b.g, { damage: 20, zone: "torso", p: [1, 2, 3], n: [0, 0, 1] }); const seen: Down = { t: "struck", v: b.g.id, p: [1, 2, 3], n: [0, 0, 1], head: false };
    expect(c.last("struck")).toEqual(seen); expect(b.last("struck")).toEqual(seen); expect(a.last("struck")).toBeUndefined();
    const bot = room.squad.bots.find((x) => x.team !== c.g.team)!; c.got.length = 0; room.hear(c.g, { t: "ouch", from: bot.id, damage: 10, gun: bot.gun.name, head: true, dead: false });
    expect(a.last("struck")).toMatchObject({ v: c.g.id, head: true }); expect(c.last("struck")).toBeUndefined();
    a.got.length = 0; shoot(room, b.g, a.g); expect(a.last("kill")).toBeDefined(); expect(c.got.filter((m) => m.t === "struck" && m.v === a.g.id)).toEqual([]);
  });
  test("a bot's round that wounds another bot is shown to everyone", () => {
    const { spectator } = unattendedMatch();
    expect(spectator.last("struck")).toMatchObject({ t: "struck", head: expect.any(Boolean) });
  });
  test("others are told somebody is on their way through the dark, but not where to, and not once they're dead", () => {
    const room = new Room("t", ground), a = enter(room, "a"), b = enter(room, "b"), fade = readUp(JSON.stringify({ t: "fade", to: [1, 2, 3] }))!; far(room, a.g); far(room, b.g); room.hear(a.g, fade); expect(b.last("fade")).toEqual({ t: "fade", id: a.g.id }); expect(a.last("fade")).toBeUndefined();
    shoot(room, a.g, b.g); room.hear(b.g, fade); expect(a.last("fade")).toBeUndefined();
  });
  test("others are told where your rope is made fast and how hard you were thrown, but only while you live, and never more than a full throw", () => {
    const room = new Room("t", ground), a = enter(room, "a"), b = enter(room, "b"); far(room, a.g); far(room, b.g);
    room.hear(a.g, readUp('{"t":"hook","p":[1,2,3],"on":0}')!); room.hear(a.g, readUp('{"t":"unhook","k":7}')!); expect(b.last("hook")).toEqual({ t: "hook", id: a.g.id, p: [1, 2, 3], on: 0 }); expect(b.last("unhook")).toEqual({ t: "unhook", id: a.g.id, k: 1 }); expect(a.last("hook")).toBeUndefined(); expect(a.last("unhook")).toBeUndefined();
    expect(readUp('{"t":"hook","p":[1,2],"on":0}')).toBeNull(); expect(readUp('{"t":"unhook","k":"lots"}')).toBeNull();
    shoot(room, b.g, a.g); b.got.length = 0; room.hear(a.g, { t: "hook", p: [1, 2, 3], on: 0 }); expect(b.last("hook")).toBeUndefined();
  });
  test("asking to respawn is a death and the usual wait, and a kill for nobody", () => {
    const room = clockRoom(), a = enter(room, "a"), b = enter(room, "b"), ask = () => room.hear(a.g, readUp('{"t":"respawn"}')!); far(room, a.g); far(room, b.g); shoot(room, b.g, a.g, { damage: 90 }); expect(a.g.alive).toBe(true);
    room.hear(a.g, { t: "away" }); ask(); ask(); expect(a.g.deaths).toBe(1); expect(room.score[b.g.team]).toBe(1); expect(room.score[a.g.team]).toBe(0); expect([b.g.kills, b.g.assists, a.g.kills]).toEqual([0, 0, 0]);
    expect(b.last("kill")).toMatchObject({ k: a.g.id, v: a.g.id, gun: "Respawn", help: [] }); far(room, a.g); expect(a.g.alive).toBe(false); run(room, room.rules.respawn); far(room, a.g); expect(a.g.alive).toBe(true);
    // killed, then paused: that life is over already
    shoot(room, b.g, a.g); room.hear(a.g, { t: "away" }); ask(); expect(a.g.deaths).toBe(2);
  });
  test("when time runs out the side ahead wins, and a tie goes on until the next kill", () => {
    const room = clockRoom(), a = enter(room, "a"), b = enter(room, "b"), late = () => { (room as unknown as { clock: number }).clock = RULES.live.limit; }; far(room, a.g); far(room, b.g); room.score = [3, 3]; late(); run(room, 0.1); expect(a.last("over")).toBeUndefined();
    far(room, a.g); far(room, b.g); shoot(room, a.g, b.g); expect(a.last("over")!.score[a.g.team]).toBe(4);
    const next = clockRoom(), c = enter(next, "c"); (next as unknown as { clock: number }).clock = RULES.live.limit - 0.05; next.score = [2, 1]; run(next, 0.02); expect(c.last("over")).toBeUndefined(); run(next, 0.1); expect(c.last("over")!.score).toEqual([2, 1]);
  });
  test("the round ends at the goal and a fresh one starts by itself", () => {
    const room = new Room("t", ground), a = enter(room, "a"); run(room, 0.1); far(room, a.g); room.score[a.g.team] = GOAL - 1; const v = room.squad.bots.find((x) => x.team !== a.g.team && x.alive)!;
    shoot(room, a.g, v); expect(a.last("over")!.score[a.g.team]).toBe(GOAL); far(room, a.g); expect(a.g.alive).toBe(false);
    run(room, BREAK + 0.2); expect(a.last("round")).toBeDefined(); expect(room.score).toEqual([0, 0]); expect(a.g.kills).toBe(0); far(room, a.g); expect(a.g.alive).toBe(true);
  });
  test("everyone sees what everyone else is holding", () => {
    const room = new Room("t", ground), a = enter(room, "a"), b = enter(room, "b"), held = { id: "ppsh", parts: { muzzle: "suppressor" }, paint: PAINTS[1]! }; room.hear(a.g, { t: "hold", held }); expect(b.last("hold")).toEqual({ t: "hold", id: a.g.id, held }); expect(a.last("hold")).toBeUndefined();
    const n = b.got.length; room.hear(a.g, { t: "hold", held: structuredClone(held) }); expect(b.got.length).toBe(n); const late = enter(room, "c"); expect(late.last("welcome")!.seats.find((s) => s.id === a.g.id)!.held).toEqual(held);
    run(room, 3); const guns = new Set(RIFLES.map((r) => r.id)); for (const m of late.got) if (m.t === "hold") expect(guns.has(m.held.id)).toBe(true); for (const bot of room.squad.bots) expect(late.got.findLast((m) => m.t === "hold" && m.id === bot.id)).toMatchObject({ held: { id: bot.held.id } });
  });
  test("a musket, its ramrod and its bayonet are let in, and do no more than they can", () => {
    const room = clockRoom(), a = enter(room, "a"), b = enter(room, "b"), held = { id: "musket", parts: { optic: "acog" }, paint: PAINTS[1]! }; room.hear(a.g, readUp(JSON.stringify({ t: "hold", held }))!); expect(b.last("hold")!.held).toEqual({ ...held, parts: {} });
    room.hear(a.g, readUp(JSON.stringify({ t: "shot", o: [0, 1, 0], d: [0, 0, 1], speed: 75, w: "ramrod", left: 5, drop: 14, quiet: false }))!); expect(b.last("shot")).toMatchObject({ id: a.g.id, w: "ramrod", speed: 75, drop: 14, left: 5 });
    for (const [gun, most] of [["Brown Bess", 300], ["Ramrod", 300], ["Bayonet", 240]] as const) { far(room, a.g); far(room, b.g); shoot(room, a.g, b.g, { gun }); expect(b.last("hurt")).toMatchObject({ gun, damage: most, hp: 0 }); expect(a.last("kill")).toMatchObject({ gun }); run(room, 5); }
  });
  test("bots kill with guns and grenades you can pick", () => {
    const { spectator } = unattendedMatch();
    const names = new Set([...RIFLES, ...Object.values(NADES)].map((r) => r.name));
    const feed = spectator.got.filter((m) => m.t === "kill");
    expect(feed.length).toBeGreaterThan(0);
    for (const m of feed) expect(names.has(m.gun)).toBe(true);
    for (const m of spectator.got) if (m.t === "shot") expect(RIFLES.some((r) => r.id === m.w)).toBe(true);
  });
  test("the warnings a pin, a slide or a leap gives reach people, and so does the jump itself", () => {
    const room = new Room("t", ground, "promax"), a = enter(room, "a"), at = ground.def.lanes[0]![1]!, foe = 1 - a.g.team, kinds = new Set<string>(); let up = false, read = 0;
    for (let i = 0; i < 2400 * TICKS && !(up && kinds.has("pin") && kinds.has("slide") && kinds.has("jump")); i++) {
      if (i % 20 === 0) { if (!a.g.alive) room.hear(a.g, { t: "spawn", p: at }); room.hear(a.g, { t: "me", p: at, v: [0, 0, 0], yaw: 0, pitch: 0, tall: 1.78, aim: 0, air: false, notice: 0 }); }
      // a kill a second and a half apart from the same spot, so they have a camper to deal with
      if (i % 60 === 0) { const b = room.squad.bots.find((x) => x.team === foe && x.alive); if (b) shoot(room, a.g, b); }
      if (i % 90 === 45) { const b = room.squad.bots.find((x) => x.team === foe && x.alive); if (b) { const o = new THREE.Vector3(at[0], at[1] + 1.6, at[2]), d = b.chest(new THREE.Vector3()).add(new THREE.Vector3(0, 0.8, 0)).sub(o).normalize(); room.hear(a.g, { t: "shot", o: [o.x, o.y, o.z], d: [d.x, d.y, d.z], speed: 900, w: rifle.id, left: 5, drop: 0, quiet: false }); } }
      room.tick(1 / TICKS);
      if (room.score[0] > 30 || room.score[1] > 30) room.score = [0, 0];
      for (; read < a.got.length; read++) {
        const m = a.got[read]!;
        if (m.t === "snap" && m.b.some((b) => b[14] === 1)) up = true;
        if (m.t === "cue") kinds.add(m.kind);
      }
    }
    for (const k of ["pin", "slide", "jump"] as const) expect(kinds).toContain(k); expect(up).toBe(true);
  });
  test("bots at the top get about on your legs, and everyone is told enough to draw it", () => {
    const room = new Room("t", ground, "promax"), a = enter(room, "a"), seconds = 20; far(room, a.g); /* time spent on this, not time spent waiting for a busy machine. A tick has 25 ms */ const t0 = process.cpuUsage().user; run(room, seconds); const ms = (process.cpuUsage().user - t0) / 1000 / (seconds * TICKS); console.log({ promaxMsPerTick: +ms.toFixed(3) }); expect(ms).toBeLessThan(10);
    for (const b of room.squad.bots) expect(b.feet).not.toBe(null); const was = new Map<number, number[]>(); let slid = 0, up = 0, jumped = 0, seen = 0;
    for (const m of a.got) if (m.t === "snap") for (const b of m.b) { if (!room.squad.bots.some((o) => o.id === b[0]) || !b[2]) continue; const last = was.get(b[0]), sp = Math.hypot(b[9], b[11]); seen++; if (b[12] > 0.5 && sp > 4.8 && !b[14]) slid++; if (b[14]) up++; if (last && last[1] === b[1] && last[2] && Math.hypot(b[4] - last[4]!, b[6] - last[6]!) > 1.6) jumped++; was.set(b[0], b as unknown as number[]); }
    expect(slid / seen).toBeGreaterThan(0.01); expect(up / seen).toBeGreaterThan(0.03); expect(jumped / seen).toBeLessThan(0.001);
    for (const m of a.got) if (m.t === "cue") expect(["pin", "slide", "jump"]).toContain(m.kind);
  });
  test("what someone's hands start on goes to everyone else, and the server only listens for reloads", () => {
    for (const a of DEEDS) expect(readUp(JSON.stringify({ t: "act", a, had: 5, from: 0 }))).toEqual({ t: "act", a, had: 5, from: 0 }); for (const a of ["dance", "", 3, null]) expect(readUp(JSON.stringify({ t: "act", a, had: 5, from: 0 }))).toBe(null); expect(readUp(JSON.stringify({ t: "act", a: "reload" }))).toBe(null);
    const room = new Room("t", ground), a = enter(room, "a"), b = enter(room, "b"); far(room, a.g); far(room, b.g);
    for (const d of DEEDS) room.hear(a.g, readUp(JSON.stringify({ t: "act", a: d, had: 5, from: 0.4 }))!); expect(b.got.filter((m) => m.t === "act")).toEqual(DEEDS.map((d) => ({ t: "act", id: a.g.id, a: d, had: 5, from: 0.4 }))); expect(a.got.some((m) => m.t === "act")).toBe(false);
    room.hear(a.g, { t: "away" }); room.hear(a.g, { t: "act", a: "swing", had: 5, from: 0 }); expect(b.got.filter((m) => m.t === "act").length).toBe(DEEDS.length);
  });
  test("a reload is heard on the server", () => { expect(readUp('{"t":"act","a":"reload","had":5,"from":0}')).toEqual({ t: "act", a: "reload", had: 5, from: 0 }); const room = new Room("t", ground, "sweaty"), a = enter(room, "a"); run(room, 5); let came = 0; for (let i = 0; i < 30 && came <= 3; i++) { run(room, 1); const b = room.squad.bots.find((x) => x.alive && x.team !== a.g.team)!; room.hear(a.g, { t: "spawn", p: [b.pos.x, b.pos.y, b.pos.z] }); room.hear(a.g, { t: "act", a: "reload", had: 5, from: 0 }); if (room.squad.bots.some((o) => o.team !== a.g.team && o.brain.do === "travel" && o.brain.rush)) came++; room.hear(a.g, { t: "away" }); } expect(came).toBeGreaterThan(3); });
  test("someone who goes quiet is taken off the field", () => { const room = clockRoom(), a = enter(room, "a"); far(room, a.g); run(room, 2.5); expect(a.g.alive).toBe(true); run(room, 1); expect(a.g.alive).toBe(false); expect(a.last("away")).toBeDefined(); expect(room.people.length).toBe(1); run(room, IDLE); expect(a.last("idle")).toBeDefined(); expect(room.people.length).toBe(0); });
  test("bots play on by themselves, at a cost one core can carry eight times over", () => {
    const { each, kills, spectator } = unattendedMatch();
    console.log({ msPerTick: +each.toFixed(3), kills, snapBytes: JSON.stringify(spectator.last("snap")).length });
    expect(kills).toBeGreaterThan(0);
    expect(each * 8).toBeLessThan(1000 / TICKS);
  });
});
test("someone taken off the field for a hiccup can always get back on", () => {
  const room = clockRoom(), a = enter(room, "a"); far(room, a.g); run(room, 3.5); expect(a.g.alive).toBe(false);
  // what they sent before they heard arrives first
  room.hear(a.g, { t: "me", p: [0, -50, 0], v: [0, 0, 0], yaw: 0, pitch: 0, tall: 1.78, aim: 0, air: false, notice: 0 }); run(room, 0.1); far(room, a.g); expect(a.g.alive).toBe(true);
});
test("everyone is told who you play as, and a bot is nobody", () => {
  const room = new Room("t", ground), a = enter(room, "a"), b = enter(room, "b"), mine = () => b.last("wear"), seats = () => enter(room, "c").last("welcome")!.seats;
  expect(seats().some((s) => s.tool)).toBe(false); room.hear(a.g, readUp('{"t":"wear","tool":"grapple"}')!); expect(mine()).toEqual({ t: "wear", id: a.g.id, tool: "grapple" }); expect(a.last("wear")).toBeUndefined();
  const n = b.got.length; room.hear(a.g, { t: "wear", tool: "grapple" }); expect(b.got.length).toBe(n); room.hear(a.g, { t: "wear", tool: "none" }); expect(mine()!.tool).toBe("none");
  expect(seats().filter((s) => s.tool).map((s) => [s.id, s.tool, s.real])).toEqual([[a.g.id, "none", true]]);
  for (const bad of ['{"t":"wear"}', '{"t":"wear","tool":"toString"}', '{"t":"wear","tool":"plain"}', '{"t":"wear","tool":["blink"]}', '{"t":"wear","tool":5}']) expect(readUp(bad)).toBeNull();
});
test("junk from the wire is dropped", () => {
  for (const bad of ["", "null", "[]", "{", '{"t":"constructor"}', '{"t":"me"}', '{"t":"spawn","p":[1,2]}', '{"t":"spawn","p":[1,2,1e999]}', '{"t":"spawn","p":[1,2,"3"]}', '{"t":"burst","n":1,"kind":"toString","p":[0,0,0],"cooked":0}', '{"t":"hold"}', '{"t":"hold","held":null}', '{"t":"hold","held":{"id":"toString"}}', '{"t":"hold","held":{"id":["awp"]}}']) expect(readUp(bad)).toBeNull();
  expect(readUp('{"t":"spawn","p":[1,2,3]}')).toEqual({ t: "spawn", p: [1, 2, 3] }); expect(cleanName("  <b>Zoë</b>  ")).toBe("bZoëb");
  // a known gun with nonsense on it comes through as the plain gun
  expect(readUp('{"t":"hold","held":{"id":"awp","parts":{"optic":"suppressor","muzzle":"brake","x":"y"},"paint":-1,"extra":1}}')).toEqual({ t: "hold", held: { id: "awp", parts: { muzzle: "brake" }, paint: RIFLES[1]!.paint } }); expect(readUp('{"t":"hold","held":{"id":"kabar","parts":5}}')).toEqual({ t: "hold", held: { id: "kabar", parts: {}, paint: 0 } });
  for (const slot of ["under", "side"]) {
    const held = { id: "awp", parts: { [slot]: "sideacog" }, paint: PAINTS[1]! };
    expect(readUp(JSON.stringify({ t: "hold", held }))).toEqual({ t: "hold", held: { ...held, parts: { side: "sideacog" } } });
  }
  expect(readUp('{"t":"hold","held":{"id":"sharps","parts":{"optic":"acog","mag":"extended"},"paint":-1}}')).toEqual({ t: "hold", held: { id: "sharps", parts: { optic: "acog" }, paint: RIFLES.find((r) => r.id === "sharps")!.paint } }); // it holds one round, so there's no magazine to swap
});

test("a level is told to everyone, clamped at the door, and a browser that sends none still gets a seat", () => {
  const room = new Room("t", ground), seatsOf = (m: ReturnType<typeof enter>) => m.last("welcome")!.seats, a = enter(room, "a"), b = enter(room, "b", 42);
  expect(seatsOf(b).find((x) => x.name === "a")!.level).toBeUndefined(); expect(seatsOf(b).find((x) => x.name === "b")!.level).toBe(42); expect(seatsOf(b).filter((x) => !x.real).every((x) => x.level === undefined)).toBe(true);
  for (const bad of [-1, 0, 2.5, NaN, Infinity, 1e9]) expect(room.join("z", () => {}, undefined, bad).level).toBe(0);
  room.hear(a.g, readUp(JSON.stringify({ t: "lv", n: 77 }))!); expect(b.last("level")).toEqual({ t: "level", id: a.g.id, n: 77 }); expect(a.last("level")!.n).toBe(77);
  const heard = b.got.length; room.hear(a.g, readUp(JSON.stringify({ t: "lv", n: 77 }))!); expect(b.got.length).toBe(heard);
  room.hear(a.g, readUp(JSON.stringify({ t: "lv", n: 2.5 }))!); expect(a.g.level).toBe(0); expect(readUp(JSON.stringify({ t: "lv", n: 1e9 }))).toBeNull(); expect(readUp(JSON.stringify({ t: "lv", n: "high" }))).toBeNull(); expect(readUp(JSON.stringify({ t: "lv" }))).toBeNull();
  const c = enter(room, "c"); expect(seatsOf(c).find((x) => x.name === "b")!.level).toBe(42); expect(seatsOf(c).find((x) => x.name === "a")!.level).toBeUndefined();
});

describe("bots keep up with the people in the room", () => {
  const sweat = DIFFICULTY.sweaty.react, best = seasoned(DIFFICULTY.normal, GROWN).react, start = DIFFICULTY.normal.react;
  /** How quickly the room's Normal bots react, leaving its sweats out. Everyone is given a new life first. */
  const react = (room: Room) => { for (const b of room.squad.bots) { b.alive = false; b.brain = { do: "dead", at: -99 }; } run(room, 0.2); const all = room.squad.bots.filter((b) => b.skill.react !== sweat).map((b) => b.skill.react); expect(all.length).toBeGreaterThan(0); expect(new Set(all).size).toBe(1); return all[0]!; };
  const join = (room: Room, level: number, rank: number | null = null) => room.join("p", () => {}, undefined, level, rank);
  test("they go by the average, and by a rank before a level", () => {
    const room = new Room("t", ground), a = join(room, 1); expect(react(room)).toBe(start);
    const b = join(room, 200); expect(react(room)).toBeCloseTo((start + best) / 2);
    room.leave(a); expect(react(room)).toBeCloseTo(best); room.leave(b);
    join(room, 200, 1); expect(react(room)).toBe(start); join(room, 1, GROWN); expect(react(room)).toBeCloseTo((start + best) / 2);
  });
  test("levelling up in the room counts, but nobody changes in the middle of a life", () => {
    const room = new Room("t", ground), g = join(room, 1); react(room); const up = room.squad.bots.filter((b) => b.alive), was = up.map((b) => b.skill); expect(up.length).toBeGreaterThan(0);
    room.hear(g, { t: "lv", n: GROWN }); expect(up.map((b) => b.skill)).toEqual(was); expect(react(room)).toBeCloseTo(best);
  });
  test("a room set to another level stays at it, sweats and all", () => {
    const room = new Room("t", ground, "chill"); join(room, 200); expect(react(room)).toBe(DIFFICULTY.chill.react); expect(room.squad.bots.some((b) => b.skill.react === sweat)).toBe(true);
  });
});

describe("coming back", () => {
  const killed = (room: Room, a: ReturnType<typeof enter>, b: ReturnType<typeof enter>) => { far(room, a.g); far(room, b.g); shoot(room, a.g, b.g); expect(b.g.alive).toBe(false); };
  test("a spawn before the four seconds are up is refused, and one after them isn't", () => {
    const room = clockRoom(), a = enter(room, "a"), b = enter(room, "b"); expect(room.rules.respawn).toBe(4); killed(room, a, b);
    for (let i = 0; i < 6; i++) { run(room, 0.5); far(room, b.g); expect(b.g.alive).toBe(false); }
    run(room, 1); expect(b.g.alive).toBe(false); far(room, b.g); expect(b.g.alive).toBe(true);
  });
  test("nobody is put back by the server, and staying dead at the keyboard keeps your seat while the match goes on", () => {
    const room = new Room("t", ground), a = enter(room, "a"), b = enter(room, "b"); killed(room, a, b); const clock = room.clock;
    let kills = 0, read = 0, seconds = 0;
    for (; seconds < IDLE + 20 && kills <= 5; seconds++) {
      run(room, 1);
      room.hear(b.g, { t: "here" });
      for (; read < b.got.length; read++) if (b.got[read]!.t === "kill") kills++;
    }
    // Once we've seen the match carry on, drive only the room timers.
    room.squad.update = () => {};
    for (; seconds < IDLE + 20; seconds++) {
      run(room, 1);
      room.hear(b.g, { t: "here" });
    }
    expect(room.people).toContain(b.g); expect(b.g.alive).toBe(false); expect(b.last("away")).toBeUndefined(); expect(room.people).not.toContain(a.g); expect(b.got.filter((m) => m.t === "kill").length).toBeGreaterThan(5); expect(room.clock).not.toBe(clock);
    run(room, IDLE + 1); expect(room.people).not.toContain(b.g);
  });
  test("a match still ends on time with everyone in it dead", () => {
    const room = clockRoom(), a = enter(room, "a"), b = enter(room, "b"); killed(room, a, b); room.hear(a.g, { t: "away" }); room.score = [3, 1]; (room as unknown as { clock: number }).clock = RULES.live.limit - 0.5; run(room, 1); expect(b.last("over")).toBeDefined();
    run(room, BREAK); expect(b.last("round")).toBeDefined(); far(room, b.g); expect(b.g.alive).toBe(true);
  });
  test("a screen that missed its own death isn't pulled about until it may come back", () => {
    const room = clockRoom(), a = enter(room, "a"), b = enter(room, "b"), me = () => room.hear(b.g, { t: "me", p: [0, -50, 0], v: [0, 0, 0], yaw: 0, pitch: 0, tall: 1.78, aim: 0, air: false, notice: 0 }); killed(room, a, b);
    for (let i = 0; i < 30; i++) { run(room, 0.1); me(); } expect(b.last("away")).toBeUndefined(); for (let i = 0; i < 10; i++) { run(room, 0.1); me(); } expect(b.got.filter((m) => m.t === "away").length).toBe(1);
  });
});

test("snapshots distinguish a person lying flat from crouching", () => {
  const room = clockRoom(), a = enter(room, "a"), b = enter(room, "b"); far(room, a.g); far(room, b.g);
  const say = (tall: number) => room.hear(a.g, { t: "me", p: [0, -50, 0], v: [0, 0, 0], yaw: 0, pitch: 0, tall, aim: 0, air: false, notice: 0 });
  say(1.1); run(room, 0.2); expect(b.last("snap")!.b.find((x) => x[0] === a.g.id)![16]).toBe(0);
  say(0.8); run(room, 0.2); expect(b.last("snap")!.b.find((x) => x[0] === a.g.id)![16]).toBe(1);
});
