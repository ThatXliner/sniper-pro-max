import { expect, test } from "bun:test";
import { Respawn } from "../src/game/respawn";

const DT = 1 / 60;
/** Seconds until you're back, with something to do on each frame. Gives up after half a minute. */
const wait = (r: Respawn, press: (t: number) => boolean = () => false, act: (t: number, was: number) => void = () => {}) => { for (let t = DT; t < 30; t += DT) { act(t, t - DT); if (r.step(DT, press(t))) return t; } return Infinity; };
const once = (at: number, f: () => void) => (t: number, was: number) => { if (was < at && t >= at) f(); };
const tap = (at: number) => { let done = false; return (t: number) => !done && t >= at && (done = true); };
const dead = (choosing = false) => { const r = new Respawn(); r.die(choosing); return r; };

test("touch nothing and you're back after 1.7 seconds", () => expect(wait(dead())).toBeCloseTo(1.7, 1));
test("jump or fire skips the end of the wait but not the start", () => { expect(wait(dead(), tap(1))).toBeCloseTo(1, 1); expect(wait(dead(), tap(0.2))).toBeCloseTo(1.7, 1); });
test("mashing fire brings you back at the first chance, picked or not", () => { const mash = (t: number) => Math.floor(t * 8) !== Math.floor((t - DT) * 8); expect(wait(dead(), mash)).toBeLessThan(0.8); const r = dead(); expect(wait(r, mash, once(0.5, () => r.pick()))).toBeLessThan(0.8); });
test("a pick waits for you to say go", () => { const r = dead(); expect(wait(r, undefined, once(1, () => r.pick()))).toBe(Infinity); const q = dead(); expect(wait(q, tap(9), once(1, () => q.pick()))).toBeCloseTo(9, 1); });
test("one press after a pick is enough, even an early one", () => { const r = dead(); expect(wait(r, tap(0.5), once(0.45, () => r.pick()))).toBeCloseTo(0.6, 1); });
test("picking again after saying go holds it again", () => { const r = dead(true); expect(wait(r, tap(0.2), (t, was) => { once(0.1, () => r.pick())(t, was); once(0.3, () => r.pick())(t, was); })).toBe(Infinity); });
test("asking for time holds it, and giving it back lets you go", () => { const r = dead(); expect(wait(r, undefined, (t, was) => { once(0.2, () => r.toggle())(t, was); once(5, () => r.toggle())(t, was); })).toBeCloseTo(5, 1); });
test("a number key pressed for the fight you just lost isn't a pick, unless the guns were already up", () => { const r = dead(); r.step(0.1, false); expect(r.pick()).toBe(false); expect(r.held).toBe(false); r.step(0.4, false); expect(r.pick()).toBe(true); const q = dead(true); expect(q.pick()).toBe(true); });
test("the next death starts over", () => { const r = dead(); r.toggle(); wait(r, tap(3)); r.die(); expect(wait(r)).toBeCloseTo(1.7, 1); });
