import { describe, expect, test } from "bun:test";
import { Ballots, Rotation, SIT_OUT, draw, winner } from "../server/rotation";
import { freeId, placeIn } from "../server/publics";
import { openMapVotes } from "../server/mapvotes";
import { leftOf, stepAt, STEPS, BETWEEN } from "../src/net/poll";

const MAPS = ["a", "b", "c", "d", "e", "f", "g"];
/** The same "random" numbers every run. */
const seeded = (seed = 1) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

describe("drawing maps to vote on", () => {
  test("offers three different maps, none of them one played lately", () => {
    for (let s = 1; s < 50; s++) { const got = draw(MAPS, ["a", "b", "c"], 3, seeded(s)); expect(new Set(got).size).toBe(3); expect(got.some((m) => ["a", "b", "c"].includes(m))).toBe(false); }
  });
  test("falls back on maps played lately when there aren't enough others", () => {
    const got = draw(["a", "b", "c", "d"], ["a", "b", "c"], 3, seeded(3)); expect(got[0]).toBe("d"); expect(new Set(got).size).toBe(3);
  });
  test("a map that's played sits out the next few votes, then can come back", () => {
    // with six maps and three sitting out, each vote offers exactly the other three
    const r = new Rotation(["a", "b", "c", "d", "e", "f"], seeded(7)); r.play("a");
    for (let i = 0; i < SIT_OUT; i++) { const offer = r.offer(); expect(offer).not.toContain("a"); r.play(r.close(offer.map((map) => ({ map, up: 0, down: 0 })))); }
    expect(r.offer()).toContain("a");
  });
});

describe("the winner", () => {
  test("is the most 👍 less 👎", () => {
    expect(winner([{ map: "a", up: 3, down: 2 }, { map: "b", up: 2, down: 0 }, { map: "c", up: 9, down: 9 }], () => 0)).toBe("b");
  });
  test("a tie goes to the map that came up longest ago, and one never seen before any", () => {
    const seen: Record<string, number> = { a: 5, b: 2, c: 4 };
    expect(winner([{ map: "a", up: 1, down: 0 }, { map: "b", up: 1, down: 0 }, { map: "c", up: 1, down: 0 }], (m) => seen[m]!)).toBe("b");
    expect(winner([{ map: "a", up: 0, down: 0 }, { map: "x", up: 0, down: 0 }], (m) => seen[m] ?? -1)).toBe("x");
  });
  test("the rotation breaks ties by when each map last came up, before this vote", () => {
    const r = new Rotation(["a", "b", "c", "d"], seeded(2)); r.play("a");
    // b and c come up and b wins; next time a tie between c (offered last time) and d (never) goes to d
    expect(r.close([{ map: "b", up: 1, down: 0 }, { map: "c", up: 0, down: 0 }])).toBe("b"); r.play("b");
    expect(r.close([{ map: "c", up: 0, down: 0 }, { map: "d", up: 0, down: 0 }])).toBe("d");
  });
});

describe("ballots", () => {
  test("count each person once per map, take a vote back on 0, and only on maps on offer", () => {
    const b = new Ballots("a"); b.offered = ["x", "y", "z"];
    b.pick(1, "x", 1); b.pick(2, "x", 1); b.pick(3, "x", -1); b.pick(1, "x", 1); b.pick(1, "y", -1); b.pick(4, "nowhere", 1);
    expect(b.poll.picks).toEqual([{ map: "x", up: 2, down: 1 }, { map: "y", up: 0, down: 1 }, { map: "z", up: 0, down: 0 }]);
    b.pick(1, "x", -1); b.pick(2, "x", 0); expect(b.poll.picks[0]).toEqual({ map: "x", up: 0, down: 2 });
    b.rate(1, 1); b.rate(2, -1); b.rate(1, 1); expect(b.poll.rated).toEqual({ up: 1, down: 1 });
  });
  test("somebody who leaves takes their say with them", () => {
    const b = new Ballots("a"); b.offered = ["x"]; b.pick(1, "x", 1); b.rate(1, -1); b.drop(1); expect(b.poll).toMatchObject({ rated: { up: 0, down: 0 }, picks: [{ map: "x", up: 0, down: 0 }] });
  });
  test("picks stop once the winner is known", () => {
    const b = new Ballots("a"); b.offered = ["x"]; b.next = "x"; b.pick(1, "x", 1); expect(b.poll.picks[0]!.up).toBe(0);
  });
});

describe("the steps of a break", () => {
  test("results, then the vote, then the countdown", () => {
    expect(stepAt(BETWEEN)).toBe("results"); expect(leftOf(BETWEEN)).toBe(STEPS.results);
    expect(stepAt(STEPS.vote + STEPS.next - 0.01)).toBe("vote"); expect(leftOf(STEPS.next + 4)).toBe(4);
    expect(stepAt(STEPS.next)).toBe("next"); expect(stepAt(0)).toBe("next");
  });
});

describe("finding a public room", () => {
  const room = (id: string, people: number, full = false) => ({ id, people: Array(people).fill(0), full });
  test("goes to the fullest room that has a seat", () => {
    expect(placeIn([room("1", 3), room("2", 9), room("3", 16, true)])!).toMatchObject({ id: "2" });
  });
  test("opens another only when every room is full of people", () => {
    expect(placeIn([room("1", 16, true)])).toBeNull(); expect(placeIn([])).toBeNull(); expect(freeId([room("1", 16, true), room("3", 2)])).toBe("2");
  });
  test("joins a room by its number, or says it's full, and a number that's gone means the fullest", () => {
    expect(placeIn([room("1", 9), room("2", 2)], "2")!).toMatchObject({ id: "2" }); expect(placeIn([room("1", 16, true), room("2", 2)], "1")).toBe("full");
    expect(placeIn([room("1", 9), room("2", 2)], "7")!).toMatchObject({ id: "1" });
  });
});

describe("keeping votes", () => {
  test("every vote is kept with its map, with how often each map was offered and won", () => {
    const db = openMapVotes(":memory:");
    db.save({ room: "1", played: "a", rated: [1, 1, -1], picks: [{ map: "b", thumbs: [1, 1] }, { map: "c", thumbs: [-1] }, { map: "d", thumbs: [] }], won: "b" });
    db.save({ room: "1", played: "b", rated: [-1], picks: [{ map: "a", thumbs: [] }, { map: "c", thumbs: [1] }, { map: "d", thumbs: [] }], won: "c" });
    const r = Object.fromEntries(db.ratings().map((x) => [x.map, x]));
    expect(r.a).toMatchObject({ shown: 1, won: 0, played: 1, rateUp: 2, rateDown: 1 });
    expect(r.b).toMatchObject({ shown: 1, won: 1, pickUp: 2, pickDown: 0, played: 1, rateUp: 0, rateDown: 1 });
    expect(r.c).toMatchObject({ shown: 2, won: 1, pickUp: 1, pickDown: 1 }); expect(r.d).toMatchObject({ shown: 2, won: 0 });
    db.close();
  });
});
