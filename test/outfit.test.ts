import { expect, test } from "bun:test";
import { PISTOL, RIFLES, SIDEARMS, STOCK, drawTime, loadSettings, type Settings } from "../src/game/config";
import { CARD_PX, compare, favourites, outfit, snapAlong, takeFirst, takeSecond } from "../src/game/outfit";

const fresh = (over: Partial<Settings> = {}): Settings => { const was = globalThis.localStorage; globalThis.localStorage = { getItem: () => null } as unknown as Storage; try { return { ...loadSettings(), ...over }; } finally { globalThis.localStorage = was; } };
globalThis.localStorage ??= { getItem: () => null, setItem() {} } as unknown as Storage;
const at = (id: string) => RIFLES.findIndex((r) => r.id === id);

test("nothing you change in a menu reaches the life you're in", () => {
  const s = fresh({ mode: "sandbox", pick: at("m16") }), now = outfit(s), before = structuredClone(now), l = s.loadouts[s.pick]!;
  l.parts.muzzle = "suppressor"; l.knife = "kukri"; l.nade = "stun"; s.tunes.m16 = { ...STOCK, cycle: 2 }; s.paints.m16 = 0xffffff; s.tool = "pulse"; expect(now).toEqual(before);
  const next = outfit(s); expect(next.guns[0].gun.suppressed).toBe(true); expect(next.guns[0].gun.cycle).toBeCloseTo(before.guns[0].gun.cycle / 2, 9); expect([next.knife.id, next.nade, next.guns[0].paint, next.tool]).toEqual(["kukri", "stun", 0xffffff, "pulse"]);
  s.pick = at("awp"); expect(now).toEqual(before); expect(outfit(s).guns[0].gun.id).toBe("awp");
  takeSecond(s, "r870"); expect(now).toEqual(before); expect(outfit(s).guns[1].gun.id).toBe("r870");
});
test("tuning only counts in sandbox, and parts count everywhere", () => {
  const tuned = { tunes: { m16: { ...STOCK, cycle: 2 } }, pick: at("m16") }, cycle = (over: Partial<Settings>) => { const s = fresh({ ...tuned, ...over }); s.loadouts[s.pick]!.parts.mag = "extended"; const [{ gun }] = outfit(s).guns; expect(gun.mag).toBe(45); return gun.cycle; }, stock = RIFLES[at("m16")]!.cycle;
  expect(cycle({ mode: "sandbox" })).toBeCloseTo(stock / 2, 9); for (const mode of ["skirmish", "endless", "live", "private", "ranked"] as const) expect(cycle({ mode })).toBe(stock);
});
test("a waiting change says what's coming", () => {
  const s = fresh({ pick: at("awp"), tool: "grapple" }), now = outfit(s), say = () => compare(now, outfit(s)); expect(say().changed).toBe(false);
  s.tool = "blink"; expect(say()).toEqual({ changed: true, name: `${RIFLES[at("awp")]!.name}, as Skip` });
  s.tool = "grapple"; s.loadouts[s.pick]!.parts.optic = "acog"; expect(say()).toEqual({ changed: true, name: `${RIFLES[at("awp")]!.name} with your changes` });
  s.pick = at("m16"); expect(say()).toEqual({ changed: true, name: "M16" }); delete s.loadouts[at("awp")]!.parts.optic; s.pick = at("awp"); expect(say().changed).toBe(false);
});
test("taking parts off and putting them back isn't a change", () => {
  const s = fresh(), l = s.loadouts[s.pick]!; l.parts = { optic: "acog", muzzle: "brake" }; const now = outfit(s); l.parts = { muzzle: "brake", optic: "acog" }; expect(compare(now, outfit(s)).changed).toBe(false);
});

const carry = (s: Settings) => outfit(s).guns.map((c) => c.gun.id);
test("you start with the P38 in slot 2, and only a sidearm can go there", () => {
  const s = fresh(); expect(carry(s)).toEqual(["intervention", "pistol"]); for (const r of SIDEARMS) { takeSecond(s, r.id); for (const q of RIFLES) { takeSecond(s, q.id); expect(carry(s)).toEqual(["intervention", r.id]); } }
  takeFirst(s, at("m16")); expect(carry(s)).toEqual(["m16", SIDEARMS.at(-1)!.id]);
});
test("a waiting second gun is named, and one that isn't new keeps quiet", () => {
  const s = fresh({ pick: at("awp") }), now = outfit(s), say = () => compare(now, outfit(s)); takeSecond(s, "r870"); expect(say()).toEqual({ changed: true, name: "AWP and Remington 870" }); takeFirst(s, at("m16")); expect(say().name).toBe("M16 and Remington 870"); takeSecond(s, "pistol"); expect(say().name).toBe("M16");
  takeFirst(s, at("awp")); expect(say().changed).toBe(false);
});
test("a pistol is the quickest gun to draw, the heaviest the slowest, and none is sluggish", () => {
  const [p38, deagle, shotgun] = SIDEARMS as [typeof PISTOL, typeof PISTOL, typeof PISTOL], of = (id: string) => drawTime(RIFLES[at(id)]!); expect(drawTime(p38)).toBe(0.3); expect(drawTime(deagle)).toBe(0.3); for (const r of [shotgun, ...RIFLES]) { expect(drawTime(r)).toBeGreaterThan(0.35); expect(drawTime(r)).toBeLessThanOrEqual(0.6); }
  expect(Math.max(...RIFLES.map(drawTime))).toBe(of("bfg50")); expect(of("scout")).toBeLessThan(of("intervention")); expect(drawTime(shotgun)).toBeLessThan(of("awp"));
});
test("the row of guns mid-match is the ten you use most, and always the one you'd come back with", () => {
  const s = fresh(), all = s.loadouts, n = (counts: Record<string, number>) => (l: (typeof all)[number]) => counts[l.rifle] ?? 0;
  expect(all.length).toBeGreaterThan(10); expect(favourites(all, () => 0, 0)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const used = favourites(all, n({ [all[12]!.rifle]: 9, [all[4]!.rifle]: 30, [all[7]!.rifle]: 9 }), 0); expect(used.slice(0, 4)).toEqual([4, 7, 12, 0]); expect(used).toHaveLength(10); expect(new Set(used).size).toBe(10);
  const odd = favourites(all, () => 0, 11); expect(odd).toHaveLength(10); expect(odd).toContain(11); expect(odd.slice(0, 9)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8]);
});
test("sideways mouse moves the pick a card at a time, held at the ends", () => {
  expect(snapAlong(3, 10, CARD_PX - 1)).toEqual([3, CARD_PX - 1]); expect(snapAlong(3, 10, CARD_PX * 2 + 5)).toEqual([5, 5]); expect(snapAlong(3, 10, -CARD_PX - 5)).toEqual([2, -5]);
  expect(snapAlong(8, 10, CARD_PX * 5)).toEqual([9, 0]); expect(snapAlong(9, 10, 30)).toEqual([9, 0]); expect(snapAlong(0, 10, -30)).toEqual([0, 0]); expect(snapAlong(9, 10, -30)).toEqual([9, -30]);
});
