import { beforeAll, describe, expect, test } from "bun:test";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Room, type Ground, type Guest } from "../server/room";
import { Collision } from "../src/engine/world";
import { RIFLES } from "../src/game/config";
import { Nav } from "../src/game/nav";
import { BREAK, GOAL, IDLE, SEATS, TICKS, cleanName, readUp, type Down } from "../src/net/protocol";
import { MAPS, buildKit } from "../src/world/build";

let ground: Ground;
beforeAll(async () => {
  const def = MAPS[0]!, collision = new Collision(buildKit(def).soup), soldier = (await new GLTFLoader().parseAsync(await Bun.file("public/models/soldier.glb").arrayBuffer(), "")).scene;
  ground = { def, collision, nav: new Nav(collision, new THREE.Vector3(...def.bounds.min), new THREE.Vector3(...def.bounds.max)), soldier };
});
const rifle = RIFLES[0]!;
const enter = (room: Room, name: string) => { const got: Down[] = [], g = room.join(name, (m) => got.push(m)); return { g, got, last: <T extends Down["t"]>(t: T) => got.findLast((m): m is Extract<Down, { t: T }> => m.t === t) }; };
const far = (room: Room, g: Guest) => room.hear(g, { t: "spawn", p: [0, -50, 0] });
const shoot = (room: Room, g: Guest, v: { id: number; life: number }, over = {}) => room.hear(g, { t: "hit", v: v.id, life: v.life, zone: "head", damage: 999, gun: rifle.name, p: [0, 1, 0], n: [0, 0, 1], ...over });
const run = (room: Room, seconds: number) => { for (let i = 0; i < seconds * TICKS; i++) room.tick(1 / TICKS); };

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
  test("the round ends at the goal and a fresh one starts by itself", () => {
    const room = new Room("t", ground), a = enter(room, "a"); run(room, 0.1); far(room, a.g); room.score[a.g.team] = GOAL - 1; const v = room.squad.bots.find((x) => x.team !== a.g.team && x.alive)!;
    shoot(room, a.g, v); expect(a.last("over")!.score[a.g.team]).toBe(GOAL); far(room, a.g); expect(a.g.alive).toBe(false);
    run(room, BREAK + 0.2); expect(a.last("round")).toBeDefined(); expect(room.score).toEqual([0, 0]); expect(a.g.kills).toBe(0); far(room, a.g); expect(a.g.alive).toBe(true);
  });
  test("someone who goes quiet is taken off the field", () => { const room = new Room("t", ground), a = enter(room, "a"); far(room, a.g); run(room, 2.5); expect(a.g.alive).toBe(true); run(room, 1); expect(a.g.alive).toBe(false); expect(a.last("away")).toBeDefined(); expect(room.people.length).toBe(1); run(room, IDLE); expect(a.last("idle")).toBeDefined(); expect(room.people.length).toBe(0); });
  test("bots play on by themselves, at a cost one core can carry eight times over", () => {
    const room = new Room("t", ground), a = enter(room, "a"); run(room, 5); const from = performance.now(); run(room, 30); const each = (performance.now() - from) / (30 * TICKS);
    const bots = room.squad.bots.reduce((n, b) => n + b.kills, 0); console.log({ msPerTick: +each.toFixed(3), kills: bots, snapBytes: JSON.stringify(a.last("snap")).length }); expect(bots).toBeGreaterThan(0); expect(each * 8).toBeLessThan(1000 / TICKS);
  });
});
test("junk from the wire is dropped", () => {
  for (const bad of ["", "null", "[]", "{", '{"t":"constructor"}', '{"t":"me"}', '{"t":"spawn","p":[1,2]}', '{"t":"spawn","p":[1,2,1e999]}', '{"t":"spawn","p":[1,2,"3"]}', '{"t":"burst","n":1,"kind":"toString","p":[0,0,0],"cooked":0}']) expect(readUp(bad)).toBeNull();
  expect(readUp('{"t":"spawn","p":[1,2,3]}')).toEqual({ t: "spawn", p: [1, 2, 3] }); expect(cleanName("  <b>Zoë</b>  ")).toBe("bZoëb");
});
