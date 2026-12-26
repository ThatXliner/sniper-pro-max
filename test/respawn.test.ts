import { expect, test } from "bun:test";
import { Respawn, WAIT, soonest } from "../src/game/respawn";

const DT = 1 / 60;
/** Seconds until you're back, with fresh presses where `press` says. Gives up after ten minutes. */
const wait = (r: Respawn, press: (t: number) => boolean = () => false) => { for (let t = DT; t < 600; t += DT) if (r.step(DT, press(t))) return t; return Infinity; };
const taps = (...at: number[]) => (t: number) => at.some((a) => t >= a && t - DT < a);
const dead = (seconds?: number, choosing = false) => { const r = new Respawn(seconds); r.die(choosing); return r; };

test("nobody comes back by themselves, however long they wait", () => { expect(wait(dead())).toBe(Infinity); expect(wait(dead(0))).toBe(Infinity); });
test("it takes five seconds, and then one press", () => { expect(WAIT).toBe(5); expect(wait(dead(), taps(5.1))).toBeCloseTo(5.1, 1); expect(wait(dead(), taps(90))).toBeCloseTo(90, 1); });
test("a press during the wait does nothing, then or later", () => { expect(wait(dead(), taps(0.1, 2, 4.95))).toBe(Infinity); expect(wait(dead(), taps(2, 7))).toBeCloseTo(7, 1); });
test("the seconds left count down to nothing, and only then is it up to you", () => { const r = dead(); expect(r.left).toBe(5); r.pass(2); expect(r.left).toBeCloseTo(3); expect(r.ready).toBe(false); r.pass(3); expect(r.left).toBe(0); expect(r.ready).toBe(true); r.pass(60); expect(r.left).toBe(0); });
test("a room's own number counts", () => { expect(wait(dead(12), taps(11, 12.1))).toBeCloseTo(12.1, 1); });
test("where coming back is instant, the press you were fighting with still isn't it", () => { expect(wait(dead(0), taps(0.1))).toBe(Infinity); expect(wait(dead(0), taps(0.1, 0.5))).toBeCloseTo(0.5, 1); });
test("a number key pressed for the fight you just lost isn't a pick, unless the guns were already up", () => { const r = dead(); r.pass(0.1); expect(r.picks).toBe(false); r.pass(0.4); expect(r.picks).toBe(true); expect(dead(5, true).picks).toBe(true); });
test("once you're back it's over, and the next death starts from nothing", () => { const r = dead(); r.pass(9); r.back(); expect(r.ready).toBe(false); expect(r.out).toBe(false); r.die(); expect(r.left).toBe(5); expect(wait(r, taps(1, 6))).toBeCloseTo(6, 1); });
test("the server gives the line half a second and no more", () => { expect(soonest(5)).toBe(4.5); expect(soonest(0)).toBe(0); });
