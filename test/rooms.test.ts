import { describe, expect, test } from "bun:test";
import { NOBODY, online, readStatus } from "../src/ui/rooms";

describe("who's about", () => {
  test("rooms come fullest first, and everyone in them or the ranked queue counts as online", () => {
    const s = readStatus({ rooms: [{ id: "a", map: "souk", people: 2, seats: 16 }, { id: "b", map: "viaduct", people: 6, seats: 16 }, { id: "c", map: "annex", people: 0, seats: 8 }], ranked: 3 });
    expect(s.rooms.map((r) => r.id)).toEqual(["b", "a", "c"]); expect(online(s)).toBe(11);
  });
  test("a room on a map this build doesn't have, or one that isn't a room, is left out", () => {
    expect(readStatus({ rooms: [{ id: "a", map: "atlantis", people: 4, seats: 16 }, { map: "souk" }, null, "souk", { id: "b", map: "souk", people: -2, seats: "lots" }] }).rooms).toEqual([{ id: "b", map: "souk", people: 0, seats: 1 }]);
  });
  test("a reply it can't read means nobody, not a broken menu", () => {
    for (const raw of [null, "down", { rooms: "many" }]) expect(readStatus(raw)).toEqual(NOBODY);
    expect(readStatus({ souk: 3, ranked: 1 })).toEqual({ rooms: [], ranked: 1 });
  });
});
