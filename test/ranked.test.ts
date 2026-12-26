import { describe, expect, test } from "bun:test";
import { Database } from "bun:sqlite";
import { Ladder, type Seeker } from "../server/ladder";
import { openRatings } from "../server/ratings";
import { PLACED, START, duel, label, next, tier, update } from "../src/net/glicko";
import { ANYONE, REACH, STEP, WIDEN, pairs, reach, type Hail } from "../src/net/queue";

describe("ratings", () => {
  test("Glicko-2 gives the worked example from the paper", () => {
    // 1500 with a deviation of 200 beats 1400, then loses to 1550 and 1700, in one period
    const got = update({ r: 1500, rd: 200, vol: 0.06 }, [{ opp: { r: 1400, rd: 30, vol: 0.06 }, score: 1 }, { opp: { r: 1550, rd: 100, vol: 0.06 }, score: 0 }, { opp: { r: 1700, rd: 300, vol: 0.06 }, score: 0 }], 0.5);
    expect(got.r).toBeCloseTo(1464.06, 1); expect(got.rd).toBeCloseTo(151.52, 1); expect(got.vol).toBeCloseTo(0.05999, 4);
  });
  test("a match moves the winner up and the loser down, the new more than the settled", () => {
    const [w, l] = duel(START, START); expect(w.r).toBeGreaterThan(1500); expect(l.r).toBeLessThan(1500); expect(w.r - 1500).toBeCloseTo(1500 - l.r, 6); expect(w.rd).toBeLessThan(START.rd);
    const settled = { r: 1500, rd: 60, vol: 0.06 }, [a] = duel(settled, settled); expect(a.r - 1500).toBeLessThan(w.r - 1500); expect(a.r).toBeGreaterThan(1500);
    // beating somebody far better is worth more than beating somebody worse
    expect(update(settled, [{ opp: { r: 1800, rd: 60, vol: 0.06 }, score: 1 }]).r).toBeGreaterThan(update(settled, [{ opp: { r: 1300, rd: 60, vol: 0.06 }, score: 1 }]).r);
  });
  test("with nobody to play only the doubt grows", () => { const p = update({ r: 1620, rd: 80, vol: 0.06 }, []); expect(p.r).toBe(1620); expect(p.rd).toBeGreaterThan(80); });
  test("nine even matches in a row are about what it takes to stop placing", () => {
    let me = START, n = 0; const peer = { r: 1500, rd: 50, vol: 0.06 }; while (me.rd > PLACED) { me = update(me, [{ opp: peer, score: n++ % 2 }]); }
    expect(n).toBeGreaterThan(6); expect(n).toBeLessThan(14);
  });
  test("tiers read off the number, and nobody has one while placing", () => {
    expect([1000, 1199, 1200, 1349, 1350, 1400, 1450, 1499, 1500, 1649, 1799, 1800, 2400].map((r) => tier(r))).toEqual(["Bronze III", "Bronze I", "Silver III", "Silver I", "Gold III", "Gold II", "Gold I", "Gold I", "Platinum III", "Platinum I", "Diamond I", "Master", "Master"]);
    expect(tier(1400, PLACED + 1)).toBe("Not ranked yet"); expect(label(1500, 350)).toBe("Not ranked yet"); expect(label(1254.4, 60)).toBe("Silver II · 1254");
    expect(next(1254)).toEqual({ at: 1300, name: "Silver I" }); expect(next(1349)).toEqual({ at: 1350, name: "Gold III" }); expect(next(1900)).toBeNull();
  });
});

describe("the queue", () => {
  const at = (r: number, since = 0): Seeker & { r: number } => ({ user: r, name: `p${r}`, r, rd: 100, since, send() {} });
  test("the range starts narrow, grows every ten seconds and takes anyone at two minutes", () => {
    expect([0, STEP - 0.1, STEP, STEP * 3 + 1].map(reach)).toEqual([REACH, REACH, REACH + WIDEN, REACH + WIDEN * 3]); expect(reach(ANYONE - 0.1)).toBeLessThan(1000); expect(reach(ANYONE)).toBe(Infinity);
  });
  test("two near enough are matched at once, and two far apart wait until the range reaches", () => {
    expect(pairs([at(1500), at(1560)], 0)).toHaveLength(1); expect(pairs([at(1500), at(1700)], 0)).toHaveLength(0);
    expect(pairs([at(1500), at(1700)], STEP * 5)).toHaveLength(1); expect(pairs([at(1500), at(1700)], STEP * 3)).toHaveLength(0);
  });
  test("whoever has waited longest picks first, and takes the nearest", () => {
    const old = at(1500, 0), a = at(1540, 5), b = at(1510, 6), [[x, y]] = pairs([a, b, old], 6); expect([x, y]).toEqual([old, b]);
    expect(pairs([at(1000), at(1100), at(1900), at(2000)], 0).length).toBe(0); expect(pairs([at(1000), at(2400), at(3000)], ANYONE).length).toBe(1);
  });
  test("a long wait is enough for the other's range to cover it", () => { expect(pairs([at(1500, 0), at(1900, 100)], 100)).toHaveLength(1); });
  /** A ladder whose grounds are ready when `open` says so, or never. */
  const table = () => {
    const made: [Seeker, Seeker][] = [], heard: Hail[] = [], asked: { ok: (g: string) => void; no: (e: Error) => void }[] = [], ladder = new Ladder(() => new Promise<string>((ok, no) => asked.push({ ok, no })), (a, b, on) => { expect(on).toBe("ground"); made.push([a, b]); });
    return { made, heard, asked, ladder, open: async () => { asked.shift()!.ok("ground"); await Bun.sleep(0); }, s: (user: number, r: number, since: number): Seeker => ({ user, name: `u${user}`, r, rd: 100, since, send: (m) => heard.push(m) }) };
  };
  test("the ladder matches by the clock, one search to an account", async () => {
    const { made, heard, ladder, open, asked, s } = table();
    ladder.enter(s(1, 1500, 0)); ladder.enter(s(2, 1800, 0)); ladder.pump(1); expect(asked).toHaveLength(0); expect(ladder.size).toBe(2);
    ladder.pump(STEP * 6); await open(); expect(made).toHaveLength(1); expect(ladder.size).toBe(0);
    ladder.enter(s(3, 1500, 0)); ladder.enter(s(3, 1500, 0)); expect(heard.at(-1)).toMatchObject({ t: "no" }); expect(ladder.size).toBe(1);
  });
  test("a pair waits, once, for somewhere to play, and nobody hears of it before then", async () => {
    const { made, heard, ladder, open, asked, s } = table(); ladder.enter(s(1, 1500, 0)); ladder.enter(s(2, 1500, 0)); ladder.pump(1); ladder.pump(2); ladder.pump(3);
    expect(asked).toHaveLength(1); expect(made).toHaveLength(0); expect(heard).toHaveLength(0); expect(ladder.size).toBe(2); await open(); expect(made).toHaveLength(1);
  });
  test("a ground that can't be built leaves both in the queue, and they get another", async () => {
    const said = console.error; console.error = () => {}; const { made, ladder, open, asked, s } = table(); ladder.enter(s(1, 1500, 0)); ladder.enter(s(2, 1500, 0)); ladder.pump(1); asked.shift()!.no(new Error("no")); await Bun.sleep(0); console.error = said;
    expect(made).toHaveLength(0); expect(ladder.size).toBe(2); ladder.pump(2); await open(); expect(made).toHaveLength(1);
  });
  test("whoever leaves while the ground is built isn't matched, and the other is still in the queue", async () => {
    const { made, ladder, open, s } = table(), a = s(1, 1500, 0); ladder.enter(a); ladder.enter(s(2, 1500, 0)); ladder.pump(1); ladder.leave(a); await open(); expect(made).toHaveLength(0); expect(ladder.size).toBe(1);
    ladder.enter(s(3, 1500, 1)); ladder.pump(2); await open(); expect(made[0]!.map((x) => x.user)).toEqual([2, 3]);
  });
});

describe("what a match does to the ledger", () => {
  test("a result is settled once however often it's sent, and the numbers add up", async () => {
    // users are added by hand, since a passkey needs a browser
    const raw = new Database(":memory:", { strict: true }); raw.run("CREATE TABLE users (id INTEGER PRIMARY KEY)"); raw.run("INSERT INTO users (id) VALUES (1), (2)");
    const ratings = openRatings(raw);
    expect(ratings.standing(1)).toBeNull(); const one = ratings.settle("m1", 1, 2), again = ratings.settle("m1", 1, 2); expect(again).toEqual(one);
    expect(one.winner).toMatchObject({ wins: 1, losses: 0 }); expect(one.loser).toMatchObject({ wins: 0, losses: 1 }); expect(one.winner.change).toBeGreaterThan(0); expect(one.loser.change).toBeLessThan(0); expect(one.winner.change + one.loser.change).toBe(0);
    expect(ratings.standing(1)!.r).toBe(one.winner.r); const two = ratings.settle("m2", 2, 1); expect(two.winner.wins).toBe(1); expect(two.winner.losses).toBe(1); expect(ratings.standing(1)!.losses).toBe(1);
    raw.close();
  });
});
