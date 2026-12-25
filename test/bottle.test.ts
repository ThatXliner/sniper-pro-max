import { expect, test } from "bun:test";
import { KNIVES, inHand, shatters, weaponOf } from "../src/game/config";
import cues from "../src/engine/cues.json";
import { Bottle, SWIG, Swing, blunt, burpAfter, canSwing, smashAfter } from "../src/game/melee";

const bottle = KNIVES.find((k) => k.id === "bottle")!;

test("a kill breaks the bottle, and a hit that leaves them standing doesn't", () => {
  const b = new Bottle(); expect(b.whole).toBe(true);
  expect(b.struck(false)).toBe(false); expect(b.whole).toBe(true);
  expect(b.struck(true)).toBe(true); expect(b.whole).toBe(false); expect(b.broken).toBe(true);
});
test("a broken bottle can't hit anyone, and goes to pieces only the once", () => {
  const b = new Bottle(); b.struck(true);
  expect(canSwing(bottle, b)).toBe(false); expect(b.struck(true)).toBe(false);
  for (const k of KNIVES) if (k !== bottle) expect(canSwing(k, b)).toBe(true);
});
test("a swing with a whole bottle does hit, and is done at the first person it finds", () => {
  const b = new Bottle(), s = new Swing<string>(bottle); expect(canSwing(bottle, b)).toBe(true);
  const [open, close] = bottle.window; expect(s.live(0, (open + close) / 2)).toBe(true);
  expect(s.take([{ b: "a" }, { b: "b" }]).map((f) => f.b)).toEqual(["a"]); expect(s.live(0, 0.3)).toBe(false);
});
test("the reload restores it at the catch, and not a moment before", () => {
  const b = new Bottle(); b.struck(true); let t = 0, caught = -1;
  while (t < 1) { const was = t; t = Math.min(1, t + 1 / 60 / bottle.reload!); if (b.drank(was, t) && caught < 0) caught = t; if (t < SWIG.catch) expect(b.whole).toBe(false); }
  expect(caught).toBeGreaterThanOrEqual(SWIG.catch); expect(caught).toBeLessThan(SWIG.catch + 0.05); expect(b.whole).toBe(true); expect(canSwing(bottle, b)).toBe(true);
});
test("drinking a bottle when you hold a whole one changes nothing, and a fresh one is whole", () => {
  const b = new Bottle(); expect(b.drank(0, 1)).toBe(false); expect(b.whole).toBe(true); b.struck(true); b.fresh(); expect(b.whole).toBe(true);
});
test("the neck is thrown, not dropped: a wind-up you can see, a quick whip, then it smashes somewhere a moment later", () => {
  const secs = (f: number) => f * bottle.reload!; expect(secs(SWIG.wind[1] - SWIG.wind[0])).toBeGreaterThan(0.15); expect(secs(SWIG.toss - SWIG.wind[1])).toBeLessThan(0.12); expect(SWIG.toss).toBeGreaterThan(SWIG.wind[1]);
  for (const m of [0, 1, 4, 8, 40]) { expect(smashAfter(m)).toBeGreaterThanOrEqual(0.25); expect(smashAfter(m)).toBeLessThanOrEqual(0.45); } expect(smashAfter(1)).toBeLessThan(smashAfter(6));
});
test("the reload goes in order: neck let go, hand down, a fresh bottle, up, a pop, glugs, then the flip, then the catch", () => {
  const { toss, reach, swap, rise, pop, tip, glugs, untip, burp, lower, flip, catch: caught } = SWIG;
  expect([toss, reach[0], reach[1], swap, rise[0], pop, rise[1], tip[0], ...glugs, untip[0], burp, lower, flip[0], flip[1], caught].every((x, i, a) => i === 0 || x >= a[i - 1]!)).toBe(true); expect(caught).toBeLessThan(1);
});
test("the fresh bottle only appears once the hand has gone all the way down, and stays down until it comes back up", () => {
  expect(SWIG.swap).toBeGreaterThanOrEqual(SWIG.reach[1]); expect(SWIG.swap).toBeLessThanOrEqual(SWIG.rise[0]);
  expect(SWIG.toss).toBeLessThan(SWIG.reach[0]);
});
test("the beats after the swig keep their feel: the glugs, the burp and the flip last as long as they did", () => {
  const secs = (f: number) => f * bottle.reload!; expect(secs(SWIG.glugs[1] - SWIG.glugs[0])).toBeCloseTo(0.2, 1); expect(secs(SWIG.flip[1] - SWIG.flip[0])).toBeCloseTo(0.51, 1); expect(secs(1 - SWIG.catch)).toBeGreaterThan(0.15);
});
test("it's a club by the neck that counts as Clubbed, and it's the only weapon that breaks", () => {
  expect(blunt(bottle)).toBe(true); expect(bottle.cleave).toBe(false); expect(bottle.sound?.hit).not.toBe("knife_hit");
  for (const k of KNIVES) expect(!!k.breaks).toBe(k === bottle); expect(shatters(bottle.name)).toBe(true); expect(shatters("KA-BAR")).toBe(false);
});
test("a bottle is picked up as a bottle and takes its own time to reload, while the rest take the default", () => {
  expect(weaponOf("bottle")?.blade).toBe(bottle); expect(inHand(bottle).reload).toBe(bottle.reload!);
  for (const k of KNIVES) if (k !== bottle) expect(inHand(k).reload).not.toBe(bottle.reload!);
});
test("its blurb says what it's like and has no figures in it", () => { expect(bottle.blurb).not.toMatch(/\d/); });
test("about one burp in five is a really long one, and both kinds have several recordings to pick from", () => {
  const n = 20000, long = Array.from({ length: n }, () => burpAfter()).filter((c) => c === "bottle_burp_long").length / n; expect(long).toBeGreaterThan(0.18); expect(long).toBeLessThan(0.22);
  expect(burpAfter(0)).toBe("bottle_burp_long"); expect(burpAfter(0.99)).toBe("bottle_burp");
  for (const name of ["bottle_burp", "bottle_burp_long"]) expect(cues.filter((c) => c.replace(/\d+$/, "") === name).length).toBeGreaterThanOrEqual(name === "bottle_burp" ? 4 : 2);
});
