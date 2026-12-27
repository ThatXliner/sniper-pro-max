import { beforeAll, expect, setDefaultTimeout, test } from "bun:test";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Room, type Ground, type Guest } from "../server/room";
import { Collision } from "../src/engine/world";
import type { Actor } from "../src/game/actor";
import { Career } from "../src/game/career";
import { ASSIST_KILL, ASSIST_WINDOW, Credit } from "../src/game/credit";
import { Nav } from "../src/game/nav";
import { Score } from "../src/game/score";
import { readTotals } from "../src/game/totals";
import type { Down } from "../src/net/protocol";
import { buildKit, loadMap } from "../src/world/build";

setDefaultTimeout(60_000);
const who = (id: number, team: 0 | 1) => ({ id, team }) as Actor;
/** a victim with a clock you can move */
const body = () => { let t = 0; const v = who(9, 1), c = new Credit(() => t); return { v, c, at: (s: number) => { t = s; } }; };

test("somebody else's kill pays you an assist, and the killer none", () => {
  const { v, c } = body(), me = who(1, 0), killer = who(2, 0); c.hurt(v, me, 30, "AK"); c.hurt(v, killer, 70, "AWP");
  const r = c.settle(v, killer); expect(r.assists).toEqual([{ who: me, weapon: "AK", damage: 30 }]); expect(r.kills).toEqual([]);
});
test("most of their health makes it a kill for you as well, and half exactly is still an assist", () => {
  const { v, c } = body(), me = who(1, 0), killer = who(2, 0); c.hurt(v, me, ASSIST_KILL * 100 + 10, "AK"); expect(c.settle(v, killer)).toMatchObject({ kills: [{ who: me, weapon: "AK" }], assists: [] });
  c.hurt(v, me, ASSIST_KILL * 100, "AK"); expect(c.settle(v, killer)).toMatchObject({ kills: [], assists: [{ who: me }] });
  c.hurt(v, me, 40, "AK"); expect(c.settle(v, killer).kills).toEqual([]);
});
test("hits add up, but no more than a whole life", () => {
  const { v, c } = body(), me = who(1, 0); c.hurt(v, me, 30, "AK"); c.hurt(v, me, 30, "AK"); expect(c.settle(v, who(2, 0)).kills.length).toBe(1);
  c.hurt(v, me, 30, "AK"); c.hurt(v, who(3, 0), 40, "AK"); const r = c.settle(v, who(2, 0)); expect([r.kills.length, r.assists.length]).toEqual([0, 2]);
});
test("a hit from before the window pays nothing, and one inside it does", () => {
  const { v, c, at } = body(), me = who(1, 0); c.hurt(v, me, 20, "AK"); at(ASSIST_WINDOW + 1); expect(c.settle(v, who(2, 0))).toEqual({ kills: [], assists: [] });
  c.hurt(v, me, 20, "AK"); at(ASSIST_WINDOW + 1 + ASSIST_WINDOW - 1); expect(c.settle(v, who(2, 0)).assists.length).toBe(1);
});
test("one death pays once, and your own damage or your own side's doesn't count", () => {
  const { v, c } = body(), me = who(1, 0), friend = who(5, 1); c.hurt(v, me, 20, "AK"); c.hurt(v, v, 80, "Frag"); c.hurt(v, friend, 80, "AK");
  expect(c.settle(v, who(2, 0)).assists.length).toBe(1); expect(c.settle(v, who(2, 0))).toEqual({ kills: [], assists: [] });
});

test("an assist is its own count, pays the damage you did as XP only where kills do, and is kept in the career", () => {
  const s = new Score(), t = new Score(); expect(s.assist(37)).toEqual({ text: "Assist", points: 37 }); t.assist(37, 0);
  expect([s.assists, s.kills, s.run, s.xp, s.points]).toEqual([1, 0, 0, 37, 37]); expect(t.xp).toBe(0); expect(t.points).toBe(37);
  const k = new Score(); k.kill({ zone: "torso", distance: 5, tags: { scoped: true, sinceScoped: 9, airborne: false, sliding: false, walls: 0, smoke: false, bodies: 0 }, revenge: false, saved: false, weapon: "AK" }, 0); expect(s.xp).toBeLessThan(k.xp);
  let kept: string | null = null; const c = new Career({ getItem: () => kept, setItem: (_, v) => { kept = v; } }); c.bank(s); s.assist(20); c.bank(s); c.bank(s); expect([c.totals.assists, c.totals.kills]).toEqual([2, 0]);
});
test("an assist that counts as a kill is a plain kill in every count, toast included", () => {
  const s = new Score(), r = s.helpedKill("AK", 10, 0); expect(r.awards[0]!.text).toBe("Kill"); expect([s.kills, s.assists, s.guns.AK!.kills]).toEqual([1, 0, 1]); expect(s.xp).toBeGreaterThan(0);
});
test("saves from before assists read as none", () => { expect(readTotals({ kills: 4 }).assists).toBe(0); });

let ground: Ground;
beforeAll(async () => { const def = await loadMap("souk"), collision = new Collision(buildKit(def).soup); ground = { def, collision, nav: new Nav(collision, def), soldier: (await new GLTFLoader().parseAsync(await Bun.file("public/models/soldier.glb").arrayBuffer(), "")).scene }; });
const enter = (room: Room, name: string) => { const got: Down[] = [], g = room.join(name, (m) => got.push(m)); room.hear(g, { t: "spawn", p: [0, -50, 0] }); return { g, got }; };
const hit = (room: Room, g: Guest, v: { id: number; life: number }, damage: number) => room.hear(g, { t: "hit", v: v.id, life: v.life, zone: "torso", damage, gun: "AWP", p: [0, 1, 0], n: [0, 0, 1] });
/** `a` and `c` are on one side and `b` on the other */
const trio = () => { const room = new Room("t", ground), a = enter(room, "a"), b = enter(room, "b"), c = enter(room, "c"); return { room, a, b, c }; };

test("in a room, what the first of you did to someone is paid when the other one finishes them", () => {
  const { room, a, b, c } = trio(); hit(room, a.g, b.g, 30); hit(room, c.g, b.g, 999);
  expect([a.g.assists, a.g.kills, c.g.assists, c.g.kills]).toEqual([1, 0, 0, 1]); expect(c.got.findLast((m) => m.t === "kill")).toMatchObject({ k: c.g.id, help: [{ id: a.g.id, kill: false, n: 1, damage: 30 }] });
  expect(room.score[a.g.team]).toBe(1);
});
test("in a room, most of someone's health counts as a kill for you too, and the match score stays the killer's", () => {
  const { room, a, b, c } = trio(); hit(room, a.g, b.g, 60); hit(room, c.g, b.g, 999);
  expect([a.g.assists, a.g.kills, c.g.kills]).toEqual([0, 1, 1]); expect(c.got.findLast((m) => m.t === "kill")).toMatchObject({ help: [{ id: a.g.id, kill: true, n: 1 }] }); expect(room.score[a.g.team]).toBe(1);
});
test("in a room, a bot you hurt pays you too", () => {
  const { room, a, c } = trio(), bot = room.squad.bots.find((x) => x.team !== a.g.team)!; bot.alive = true; bot.hp = 100; bot.pos.set(5, -50, 0); hit(room, a.g, bot, 20); hit(room, c.g, bot, 999);
  expect(a.g.assists).toBe(1); expect(a.got.findLast((m) => m.t === "kill")).toMatchObject({ v: bot.id, help: [{ id: a.g.id, kill: false }] });
});
