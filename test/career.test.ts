import { expect, test } from "bun:test";
import { noTags } from "../src/game/actor";
import { Career } from "../src/game/career";
import { Score } from "../src/game/score";

const shelf = (start?: string) => { let kept = start ?? null; return { getItem: () => kept, setItem: (_: string, v: string) => { kept = v; } }; };
const kill = (s: Score, now: number, weapon = "AWP", head = true, distance = 20) => { s.shot(); s.hit(noTags()); s.kill({ zone: head ? "head" : "torso", distance, tags: noTags(), revenge: false, saved: false, weapon }, now); };

test("a match is counted once, however often it's saved", () => {
  const c = new Career(shelf()), s = new Score(); kill(s, 0); kill(s, 1); c.bank(s); c.bank(s); expect(c.totals.kills).toBe(2);
  kill(s, 2, "Frag", false); c.bank(s); c.bank(s, true); const t = c.totals; expect([t.kills, t.heads, t.shots, t.triples, t.finished, t.won]).toEqual([3, 2, 3, 1, 1, 1]); expect(t.guns).toEqual({ AWP: { kills: 2, heads: 2 }, Frag: { kills: 1, heads: 0 } });
});
test("matches add up, and records keep the better one", () => {
  const store = shelf(), a = new Score(), b = new Score(); kill(a, 0, "AWP", true, 80); kill(a, 1); kill(b, 0, "AWP", true, 30); b.died();
  new Career(store).bank(a, true); const later = new Career(store); later.bank(b, false); const t = later.totals; expect([t.kills, t.deaths, t.longest, t.best, t.bestMulti, t.finished, t.won]).toEqual([3, 1, 80, 2, 2, 2, 1]); expect(t.guns.AWP!.kills).toBe(3);
});
test("two tabs don't wipe out each other's kills", () => { const store = shelf(), one = new Career(store), two = new Career(store), a = new Score(), b = new Score(); kill(a, 0); one.bank(a); kill(b, 0); two.bank(b); kill(a, 9); one.bank(a); expect(one.totals.kills).toBe(3); });
test("broken or full storage never stops the game", () => { expect(new Career(shelf("{oops")).totals.kills).toBe(0); const c = new Career({ getItem: () => null, setItem: () => { throw new Error("full"); } }); expect(() => c.bank(new Score())).not.toThrow(); });
test("only kills that earn it count toward your level, though every kill scores points", () => {
  const c = new Career(shelf()), s = new Score(); kill(s, 0); s.kill({ zone: "head", distance: 20, tags: noTags(), revenge: false, saved: false, weapon: "AWP" }, 9, false); c.bank(s);
  const t = c.totals; expect(t.kills).toBe(2); expect(t.points).toBeGreaterThan(t.xp); expect(t.xp).toBe(s.xp); expect(t.xp).toBeGreaterThan(0);
});
test("totals saved before XP had its own count keep every point as XP", () => { const c = new Career(shelf(JSON.stringify({ kills: 3, points: 900 }))); expect(c.totals.xp).toBe(900); const s = new Score(); s.kill({ zone: "torso", distance: 20, tags: noTags(), revenge: false, saved: false, weapon: "AWP" }, 0, false); c.bank(s); expect(c.totals.xp).toBe(900); expect(c.totals.points).toBeGreaterThan(900); });
