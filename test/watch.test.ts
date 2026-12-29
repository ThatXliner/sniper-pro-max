import { describe, expect, test } from "bun:test";
import type { Bot } from "../src/game/bots";
import { Watch } from "../src/game/watch";

// only what the camera reads off a bot to decide who to be on
const bot = (id: number, team: 0 | 1, kills = 0) => ({ id, team, kills, deaths: 0, alive: true, seen: false, target: null, wound: null }) as unknown as Bot;
const fight = (a: Bot, b: Bot) => Object.assign(a, { seen: true, target: b });
const die = (a: Bot, by: Bot) => Object.assign(a, { alive: false, wound: { by }, deaths: a.deaths + 1 });

describe("watching a match", () => {
  test("starts on whoever is doing best", () => {
    const bots = [bot(1, 0), bot(2, 0, 4), bot(3, 1, 1)], w = new Watch();
    w.pick(bots, 0);
    expect(w.who).toBe(bots[1]!);
  });

  test("stays on somebody who went down a while, then goes to whoever got them", () => {
    const a = bot(1, 0, 5), killer = bot(2, 1), other = bot(3, 1, 9), w = new Watch(), bots = [a, killer, other];
    w.step(bots, 1, 0); expect(w.who).toBe(a);
    die(a, killer);
    w.pick(bots, 1); w.pick(bots, 2.5); expect(w.who).toBe(a);
    w.pick(bots, 4); expect(w.who).toBe(killer);
  });

  test("still goes to whoever got them when they're back up first", () => {
    const a = bot(1, 0), killer = bot(2, 1), other = bot(3, 1, 9), w = new Watch(), bots = [a, killer, other];
    w.step(bots, 1, 0); die(a, killer); w.pick(bots, 1);
    Object.assign(a, { alive: true, wound: null }); w.pick(bots, 2);
    expect(w.who).toBe(killer);
  });

  test("goes to the best one left when whoever got them is down too", () => {
    const a = bot(1, 0), killer = bot(2, 1), other = bot(3, 1, 2), w = new Watch(), bots = [a, killer, other];
    w.step(bots, 1, 0); expect(w.who).toBe(a);
    die(a, killer); w.pick(bots, 1); die(killer, other);
    w.pick(bots, 4); expect(w.who).toBe(other);
  });

  test("the auto camera cuts to a fight, but not before it has held a while and never away from one", () => {
    const a = bot(1, 0, 3), b = bot(2, 0), c = bot(3, 1), w = new Watch(), bots = [a, b, c];
    w.pick(bots, 0); expect(w.who).toBe(a);
    fight(b, c); w.pick(bots, 2); expect(w.who).toBe(a);
    fight(a, c); w.pick(bots, 7); expect(w.who).toBe(a);
    Object.assign(a, { seen: false, target: null }); w.pick(bots, 8); w.pick(bots, 10); expect(w.who).toBe(b);
  });

  test("picking somebody yourself turns the auto camera off and keeps you on them", () => {
    const a = bot(1, 0), b = bot(2, 1), c = bot(3, 1), w = new Watch(), bots = [a, b, c];
    w.pick(bots, 0); w.step(bots, 1, 0);
    const on = w.who; expect(w.auto).toBe(false);
    for (const x of bots) if (x !== on) fight(x, on!);
    w.pick(bots, 20); expect(w.who).toBe(on);
  });

  test("next and previous go round everyone alive, a side at a time", () => {
    const bots = [bot(4, 1), bot(1, 0), bot(3, 1), bot(2, 0)], w = new Watch(), seen: number[] = [];
    die(bots[0]!, bots[1]!);
    w.step(bots, 1, 0); for (let i = 0; i < 3; i++) { seen.push(w.who!.id); w.step(bots, 1, 0); }
    expect(seen).toEqual([1, 2, 3]);
    w.step(bots, -1, 0); expect(w.who!.id).toBe(3);
  });
});
