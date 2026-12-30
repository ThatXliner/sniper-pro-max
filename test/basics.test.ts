import { expect, test } from "bun:test";
import { basicsLeft, BASICS, skipped } from "../src/game/basics";
import { readPrefs, type Answers } from "../src/game/config";

const left = (shooter: Answers["shooter"], moves: Answers["moves"], lessons: string[] = []) => basicsLeft({ lessons, basics: { shooter, moves } });

test("a newcomer plays every basic", () => {
  expect(left("never", "no")).toEqual([...BASICS]);
  expect(basicsLeft({ lessons: [], basics: null })).toEqual([...BASICS]);
});

test("each answer drops what it says it does", () => {
  expect(left("bit", "no")).toEqual(["slide", "hop", "dive", "ledge", "window", "scope"]);
  expect(left("lots", "no")).toEqual(["slide", "hop", "dive", "ledge", "window"]);
  expect(left("never", "yes")).toEqual(["sprint", "dive", "ledge", "window", "scope"]);
});

test("dive, ledge and window are never skipped", () => {
  for (const shooter of ["never", "bit", "lots"] as const) for (const moves of ["no", "yes"] as const) for (const id of ["dive", "ledge", "window"]) expect(skipped({ shooter, moves }).has(id)).toBe(false);
  expect(left("lots", "yes")).toEqual(["dive", "ledge", "window"]);
});

test("skipped lessons count as done, so the basics finish with the rest", () => {
  expect(left("lots", "yes", ["dive", "ledge"])).toEqual(["window"]);
  expect(left("lots", "yes", ["dive", "ledge", "window"])).toEqual([]);
  expect(basicsLeft({ lessons: ["dive", "ledge", "window"], basics: null })).toHaveLength(4);
});

test("answers travel with an account and junk ones are dropped", () => {
  expect(readPrefs({ basics: { shooter: "lots", moves: "yes" } }).basics).toEqual({ shooter: "lots", moves: "yes" });
  expect(readPrefs({ basics: { shooter: "heaps", moves: "yes" } }).basics).toBeNull();
  expect(readPrefs({}).basics).toBeNull();
});
