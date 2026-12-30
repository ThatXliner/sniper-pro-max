import { expect, test } from "bun:test";
import { AS_MADE, MOST, eased, mixFrom, rushFor, speedOf, widen } from "../src/game/rush";


test("with Extra speed effects off, the view widens and blurs exactly as it always did", () => {
  for (const speed of [0, 7.2, 9.2, 12, 12.5, 16, 30]) for (const scoped of [0, 0.4, 1]) {
    const k = Math.min(1, Math.max(0, (speed - 7.8) / 9));
    expect(speedOf(speed)).toBe(k);
    expect(widen(speedOf(speed), 0, scoped)).toBeCloseTo(k * 0.08 * (1 - scoped), 12);
  }
});

test("slides get the most, a run gets none", () => {
  expect(rushFor(7.2, false)).toBe(0);
  expect(rushFor(12, true)).toBeGreaterThan(0.8);
  expect(rushFor(12, false)).toBeLessThan(rushFor(12, true));
  expect(rushFor(40, true)).toBe(1);
});

test("it never pops: a frame moves it only part of the way, and it lets go slower than it comes in", () => {
  const dt = 1 / 60, up = eased(0, 1, dt), down = 1 - eased(1, 0, dt);
  expect(up).toBeGreaterThan(0); expect(up).toBeLessThan(0.15); expect(down).toBeLessThan(up);
  let r = 0; for (let i = 0; i < 60; i++) r = eased(r, 1, dt); expect(r).toBeGreaterThan(0.95);
});

test("nothing through a scope", () => expect(widen(1, 1, 1)).toBe(0));

test("the view widens by as much as you ask for, down to none at all", () => {
  expect(widen(1, 1, 0, 0)).toBe(0); expect(widen(1, 1, 0, 0.5)).toBeCloseTo(widen(1, 1, 0) / 2, 12);
});

test("a saved mix keeps what makes sense and puts the rest back as made", () => {
  expect(mixFrom(undefined)).toEqual(AS_MADE); expect(mixFrom({ lines: 0, view: 99, blur: "lots", fringe: NaN, odd: 1 })).toEqual({ lines: 0, view: MOST, blur: 1, fringe: 1 });
});
