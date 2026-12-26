import { expect, test } from "bun:test";
import { noTags } from "../src/game/actor";
import { Career } from "../src/game/career";
import { Score } from "../src/game/score";
import { noGun, plus, readTotals, since } from "../src/game/totals";
import { line, tally } from "../src/ui/record";

const shelf = (start?: string) => { let kept = start ?? null; return { getItem: () => kept, setItem: (_: string, v: string) => { kept = v; } }; };
const kill = (s: Score, now: number, weapon = "AWP", head = true, distance = 20) => { s.shot(weapon); s.hit(noTags(), weapon); s.kill({ zone: head ? "head" : "torso", distance, tags: noTags(), revenge: false, saved: false, weapon }, now); };

test("a match is counted once, however often it's saved", () => {
  const c = new Career(shelf()), s = new Score(); kill(s, 0); kill(s, 1); c.bank(s); c.bank(s); expect(c.totals.kills).toBe(2);
  kill(s, 2, "Frag", false); c.bank(s); c.bank(s, true); const t = c.totals; expect([t.kills, t.heads, t.shots, t.triples, t.finished, t.won]).toEqual([3, 2, 3, 1, 1, 1]); expect(t.guns).toEqual({ AWP: { kills: 2, heads: 2, shots: 2, hits: 2, metres: 40, measured: 2, longest: 20 }, Frag: { kills: 1, heads: 0, shots: 1, hits: 1, metres: 20, measured: 1, longest: 20 } });
});
test("matches add up, and records keep the better one", () => {
  const store = shelf(), a = new Score(), b = new Score(); kill(a, 0, "AWP", true, 80); kill(a, 1); kill(b, 0, "AWP", true, 30); b.died();
  new Career(store).bank(a, true); const later = new Career(store); later.bank(b, false); const t = later.totals; expect([t.kills, t.deaths, t.longest, t.best, t.bestMulti, t.finished, t.won]).toEqual([3, 1, 80, 2, 2, 2, 1]); expect(t.guns.AWP!.kills).toBe(3);
});
test("two tabs don't wipe out each other's kills", () => { const store = shelf(), one = new Career(store), two = new Career(store), a = new Score(), b = new Score(); kill(a, 0); one.bank(a); kill(b, 0); two.bank(b); kill(a, 9); one.bank(a); expect(one.totals.kills).toBe(3); });
test("broken or full storage never stops the game", () => { expect(new Career(shelf("{oops")).totals.kills).toBe(0); const c = new Career({ getItem: () => null, setItem: () => { throw new Error("full"); } }); expect(() => c.bank(new Score())).not.toThrow(); });
test("only kills that earn it count toward your level, though every kill scores points", () => {
  const c = new Career(shelf()), s = new Score(); kill(s, 0); s.kill({ zone: "head", distance: 20, tags: noTags(), revenge: false, saved: false, weapon: "AWP" }, 9, 0); c.bank(s);
  const t = c.totals; expect(t.kills).toBe(2); expect(t.points).toBeGreaterThan(t.xp); expect(t.xp).toBe(s.xp); expect(t.xp).toBeGreaterThan(0);
});
test("totals saved before XP had its own count keep every point as XP", () => { const c = new Career(shelf(JSON.stringify({ kills: 3, points: 900 }))); expect(c.totals.xp).toBe(900); const s = new Score(); s.kill({ zone: "torso", distance: 20, tags: noTags(), revenge: false, saved: false, weapon: "AWP" }, 0, 0); c.bank(s); expect(c.totals.xp).toBe(900); expect(c.totals.points).toBeGreaterThan(900); });
test("each gun keeps its own shots and hits, counted the way the totals are", () => {
  const s = new Score(); for (let i = 0; i < 4; i++) s.shot("AWP"); s.hit(noTags(), "AWP"); s.hit({ ...noTags(), bodies: 1 }, "AWP"); s.shot("M16"); s.hit({ ...noTags(), by: "knife" }, "Karambit");
  expect([s.shots, s.hits]).toEqual([5, 1]); expect(s.guns).toEqual({ AWP: { ...noGun(), shots: 4, hits: 1 }, M16: { ...noGun(), shots: 1 } });
  const c = new Career(shelf()); c.bank(s); s.shot("AWP"); s.hit(noTags(), "AWP"); c.bank(s); expect(c.totals.guns.AWP).toEqual({ ...noGun(), shots: 5, hits: 2 });
});
test("a gun's accuracy shows once it has shots, and saves from before it was kept still read", () => {
  const old = readTotals({ kills: 258, guns: { AWP: { kills: 258, heads: 150 } } }); expect(old.guns.AWP).toEqual({ ...noGun(), kills: 258, heads: 150 }); expect(tally(old, "AWP")).toBe("258 kills, 58% headshots");
  expect(tally(readTotals({ guns: { AWP: { kills: 258, heads: 150, shots: 700, hits: 287 } } }), "AWP")).toBe("258 kills, 58% headshots, 41% accuracy");
  expect(tally(readTotals({ guns: { AWP: { shots: 25, hits: 3 } } }), "AWP")).toBe("No kills yet, 12% accuracy"); expect(tally(old, "M16")).toBe("No kills yet");
  expect(line({ ...noGun(), shots: 8, hits: 2 }, "No kills")).toBe("No kills, 25% accuracy");
});
test("a gun keeps how far its kills were: the average over the kills measured, and the longest", () => {
  const s = new Score(), at = (distance: number) => s.kill({ zone: "torso", distance, tags: noTags(), revenge: false, saved: false, weapon: "AWP" }, distance);
  at(40); at(100); expect(s.guns.AWP).toMatchObject({ metres: 140, measured: 2, longest: 100 });
  // the old kills have no distance, so they don't pull the average down
  const old = readTotals({ guns: { AWP: { kills: 10 } } }), now = plus(old, readTotals({ guns: s.guns }));
  expect(tally(now, "AWP")).toBe("12 kills, 70 m average, 100 m longest");
  // a record only counts as gained when it's broken
  expect(since(now, now).guns.AWP).toBeUndefined(); expect(since(plus(now, readTotals({ guns: { AWP: { longest: 250 } } })), now).guns.AWP?.longest).toBe(250);
});
