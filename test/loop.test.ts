import { beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Room, type Ground } from "../server/room";
import { Rotation, type Closed } from "../server/rotation";
import { Collision } from "../src/engine/world";
import { Nav } from "../src/game/nav";
import { STEPS } from "../src/net/poll";
import { RULES, TICKS, type Down } from "../src/net/protocol";
import { buildKit, loadMap } from "../src/world/build";

setDefaultTimeout(60_000);
let grounds: Ground[];
beforeAll(async () => {
  const soldier = (await new GLTFLoader().parseAsync(await Bun.file("public/models/soldier.glb").arrayBuffer(), "")).scene;
  grounds = (await Promise.all(["souk", "annex", "killhouse", "showhome"].map(loadMap))).map((def) => { const collision = new Collision(buildKit(def).soup); return { def, collision, nav: new Nav(collision, def), soldier }; });
});
const pick = async (id: string) => grounds.find((g) => g.def.id === id)!;
const open = (saved: Closed[] = []) => new Room("live:open:1", grounds[0]!, "normal", "live", undefined, { id: "1", grounds: pick, rotation: new Rotation(grounds.map((g) => g.def.id)), save: (c) => saved.push(c) });
const enter = (room: Room, name: string) => { const got: Down[] = [], g = room.join(name, (m) => got.push(m)); return { g, got, last: <T extends Down["t"]>(t: T) => got.findLast((m): m is Extract<Down, { t: T }> => m.t === t) }; };
const run = (room: Room, seconds: number) => { for (let i = 0; i < seconds * TICKS; i++) room.tick(1 / TICKS); };
/** Ends the match the way a last kill does, without anybody having to aim. */
const end = (room: Room) => { room.score = [RULES.live.goal, 3]; (room as unknown as { settle(): void }).settle(); };
const settled = () => new Promise((r) => setTimeout(r, 0));

describe("a public room between matches", () => {
  test("shows the results, opens a vote on three other maps, then plays the winner with fresh bots", async () => {
    const saved: Closed[] = [], room = open(saved), a = enter(room, "a"), b = enter(room, "b"), c = enter(room, "c");
    expect(a.last("welcome")).toMatchObject({ map: "souk", room: "1" });
    end(room); expect(a.last("over")!.rest).toBe(STEPS.results + STEPS.vote + STEPS.next); expect(a.last("poll")!.poll).toMatchObject({ played: "souk", picks: [], next: null });
    room.hear(a.g, { t: "rate", v: 1 }); room.hear(b.g, { t: "rate", v: -1 }); room.hear(c.g, { t: "pick", map: "annex", v: 1 }); run(room, 1);
    expect(c.last("poll")!.poll.rated).toEqual({ up: 1, down: 1 }); expect(c.last("poll")!.poll.picks).toEqual([]);
    run(room, STEPS.results); const offered = a.last("poll")!.poll.picks.map((p) => p.map); expect(offered).toHaveLength(3); expect(offered).not.toContain("souk");
    const [x, y] = offered as [string, string];
    room.hear(a.g, { t: "pick", map: x, v: -1 }); room.hear(b.g, { t: "pick", map: y, v: 1 }); room.hear(c.g, { t: "pick", map: y, v: 1 }); room.hear(c.g, { t: "pick", map: x, v: 1 }); run(room, 0.5);
    expect(a.last("poll")!.poll.picks.find((p) => p.map === y)).toMatchObject({ up: 2, down: 0 });
    run(room, STEPS.vote); expect(a.last("poll")!.poll.next).toBe(y);
    expect(saved).toEqual([{ room: "1", played: "souk", rated: [1, -1], picks: offered.map((map) => ({ map, thumbs: map === x ? [-1, 1] : map === y ? [1, 1] : [] })), won: y }]);
    // too late to change anything now
    room.hear(a.g, { t: "pick", map: x, v: 1 }); room.hear(a.g, { t: "rate", v: -1 }); run(room, 0.5); expect(a.last("poll")!.poll.rated).toEqual({ up: 1, down: 1 });
    await settled(); run(room, STEPS.next + 0.1);
    for (const p of [a, b, c]) expect(p.last("welcome")).toMatchObject({ map: y, rest: 0 }); expect(a.last("welcome")!.poll).toBeUndefined();
    expect(room.ground.def.id).toBe(y); expect(room.score).not.toContain(RULES.live.goal); expect([a.g.kills, a.g.deaths]).toEqual([0, 0]); expect(room.squad.bots.length).toBe(RULES.live.seats * 2 - 3);
  });
  test("waits on the countdown until the winner is built", async () => {
    let built: (g: Ground) => void = () => {}; const room = new Room("live:open:1", grounds[0]!, "normal", "live", undefined, { id: "1", grounds: () => new Promise((ok) => (built = ok)), rotation: new Rotation(grounds.map((g) => g.def.id)), save() {} }), a = enter(room, "a");
    end(room); run(room, STEPS.results + STEPS.vote + STEPS.next + 3); expect(room.ground.def.id).toBe("souk"); expect(room.rest).toBeGreaterThan(0);
    const next = a.last("poll")!.poll.next!; built((await pick(next))); await settled(); run(room, 0.1); expect(room.ground.def.id).toBe(next); expect(a.last("welcome")!.map).toBe(next);
  });
  test("evens the teams up for the next match", async () => {
    const room = open(), people = ["a", "b", "c", "d", "e"].map((n) => enter(room, n));
    for (const p of people.slice(1)) p.g.team = 0; end(room); run(room, STEPS.results + STEPS.vote + 0.5); await settled(); run(room, STEPS.next);
    const blue = room.people.filter((p) => p.team === 0).length; expect(Math.abs(blue - (5 - blue))).toBeLessThanOrEqual(1);
  });
  test("only the countdown on the next map is a good time to restart, once the votes are in", async () => {
    const room = open(); enter(room, "a"); expect(room.busy).toBe(1); end(room); expect(room.busy).toBe(1); run(room, STEPS.results + 1); expect(room.busy).toBe(1);
    run(room, STEPS.vote); expect(room.busy).toBe(0); await Bun.sleep(1); run(room, STEPS.next + 1); expect(room.busy).toBe(1);
  });
  test("somebody who arrives during the break sees how the vote stands", () => {
    const room = open(), a = enter(room, "a"); end(room); run(room, STEPS.results + 1); room.hear(a.g, { t: "pick", map: a.last("poll")!.poll.picks[0]!.map, v: 1 });
    const late = enter(room, "late"); expect(late.last("welcome")!.poll!.picks[0]!.up).toBe(1); expect(late.last("welcome")!.rest).toBeGreaterThan(STEPS.next);
  });
  test("a room with no vote plays the same map again after the break, as before", () => {
    const room = new Room("x", grounds[0]!), a = enter(room, "a"); end(room); expect(a.last("poll")).toBeUndefined(); run(room, 10.2); expect(a.last("round")).toBeDefined(); expect(room.ground.def.id).toBe("souk");
  });
});
