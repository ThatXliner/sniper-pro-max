import { expect, test } from "bun:test";
import { freshCode, readInvite, roomCode, type Invite } from "../src/net/invite";
import { cleanCode } from "../src/net/protocol";
import { CATALOGUE } from "../src/world/catalogue";

test("a room code brings you to the same game, however it's typed", () => {
  for (const { id } of CATALOGUE) for (const kind of ["live", "ranked"] as const) { const to: Invite = { kind, map: id, code: freshCode() }, c = roomCode(to); expect(c).toMatch(/^[A-Z2-9]{7}$/); expect(cleanCode(to.code)).toBe(to.code); for (const typed of [c, c.toLowerCase(), ` ${c.slice(0, 3)} ${c.slice(3)} `, `${c.slice(0, 3)}-${c.slice(3)}`, `https://guns.bryanhu.com/?join=${c}`, `come play https://guns.bryanhu.com/?join=${c}&x=1`]) expect(readInvite(typed)).toEqual(to); }
});
test("links made before room codes still open", () => { expect(readInvite("souk-abc234")).toEqual({ kind: "live", map: "souk", code: "abc234" }); expect(readInvite("https://guns.bryanhu.com/?join=freighter-abc234-1v1")).toEqual({ kind: "ranked", map: "freighter", code: "abc234" }); expect(readInvite(roomCode({ kind: "live", map: "souk", code: "abc234" }))?.code).toBe("abc234"); });
test("anything else isn't a room", () => { for (const t of ["", "hey", "zzzzzzz", "0abcdef", "https://guns.bryanhu.com/", "!!!"]) expect(readInvite(t)).toBeNull(); });
// people have codes written down, so a new map goes at the end of the list
test("codes keep meaning the same map", () => { expect(["souk", "annex", "quarry", "rooftops", "freighter"].map((map) => roomCode({ kind: "live", map, code: "" })).join("")).toBe("AAACAEAGAJ"); });
test("there are enough codes for a hundred maps and more", () => { const code = freshCode(), seen = new Set(CATALOGUE.flatMap(({ id }) => (["live", "ranked"] as const).map((kind) => roomCode({ kind, map: id, code }).slice(0, 2)))); expect(seen.size).toBe(CATALOGUE.length * 2); expect(CATALOGUE.length * 2).toBeLessThan(31 * 31); });
