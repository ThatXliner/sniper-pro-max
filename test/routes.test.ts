import { expect, test } from "bun:test";
import { Vector3 } from "three";
import { DIFFICULTY, LEVELS, own, seasoned } from "../src/game/config";
import { Routes } from "../src/game/routes";

function pass(routes: Routes, who: { deaths: number }, t: number, z = 0, direction = 1, life = 1) {
  const pos = new Vector3(0, 0, z);
  for (let i = 0; i <= 4; i++) routes.observe(who, pos.setX((i - 2) * direction), t + i * 0.15, life);
}

test("only Sharp and above learn, including the calmer bots in a mixed lobby", () => {
  for (const level of LEVELS) for (const nerve of [0, 0.99]) {
    expect(!!own(seasoned(DIFFICULTY[level], 30), nerve).routes).toBe(["sharp", "sweaty", "promax"].includes(level));
  }
});

test("the same observer must see the same rival cross in the same direction on separate occasions", () => {
  const a = new Routes(), b = new Routes(), rival = { deaths: 0 }, other = { deaths: 0 };
  pass(a, rival, 0);
  pass(a, rival, 1);
  pass(b, rival, 4);
  pass(a, other, 4);
  pass(a, rival, 4, 0, -1);
  expect(a.watch(rival, 5)).toBeNull();
  pass(a, rival, 8, 1);
  expect(a.watch(rival, 9)?.at).toEqual(new Vector3(2, 0, 1));
  expect(a.watch(other, 9)).toBeNull();
  expect(b.watch(rival, 9)).toBeNull();
});

test("a gap or respawn cannot join two glimpses, but completed passes survive both players' deaths", () => {
  const routes = new Routes(), rival = { deaths: 0 };
  pass(routes, rival, 0);
  routes.observe(rival, new Vector3(-2, 0, 0), 4, 1);
  routes.observe(rival, new Vector3(2, 0, 0), 5, 1);
  rival.deaths++;
  routes.observe(rival, new Vector3(-2, 0, 0), 5.15, 1);
  routes.observe(rival, new Vector3(2, 0, 0), 5.3, 2);
  expect(routes.watch(rival, 6)).toBeNull();
  pass(routes, rival, 7, 0, 1, 2);
  expect(routes.watch(rival, 8)?.at.x).toBe(2);
});

test("the latest repeat wins and a single new pass cannot revive stale evidence", () => {
  const routes = new Routes(), rival = { deaths: 0 };
  pass(routes, rival, 0);
  pass(routes, rival, 5);
  pass(routes, rival, 10, 16);
  expect(routes.watch(rival, 11)?.at.z).toBe(0);
  pass(routes, rival, 15, 16);
  expect(routes.watch(rival, 16)?.at.z).toBe(16);
  expect(routes.watch(rival, 102)).toBeNull();
  pass(routes, rival, 110, 16);
  expect(routes.watch(rival, 111)).toBeNull();
});
