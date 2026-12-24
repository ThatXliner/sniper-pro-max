import { expect, test } from "bun:test";
import { GUNS, PISTOL, RIFLES, SIDEARMS, STOCK, drawTime, loadSettings, type Settings } from "../src/game/config";
import { compare, outfit, picked, takeFirst, takeSecond } from "../src/game/outfit";

const fresh = (over: Partial<Settings> = {}): Settings => { const was = globalThis.localStorage; globalThis.localStorage = { getItem: () => null } as unknown as Storage; try { return { ...loadSettings(), ...over }; } finally { globalThis.localStorage = was; } };
globalThis.localStorage ??= { getItem: () => null, setItem() {} } as unknown as Storage;
const at = (id: string) => RIFLES.findIndex((r) => r.id === id);

test("nothing you change in a menu reaches the life you're in", () => {
  const s = fresh({ pick: at("m16") }), now = outfit(s), before = structuredClone(now), l = s.loadouts[s.pick]!;
  l.parts.muzzle = "suppressor"; l.knife = "kukri"; l.nade = "stun"; s.tunes.m16 = { ...STOCK, cycle: 2 }; s.paints.m16 = 0xffffff; s.tool = "rush"; expect(now).toEqual(before);
  const next = outfit(s); expect(next.guns[0].gun.suppressed).toBe(true); expect(next.guns[0].gun.cycle).toBeCloseTo(before.guns[0].gun.cycle / 2, 9); expect([next.knife.id, next.nade, next.guns[0].paint, next.tool]).toEqual(["kukri", "stun", 0xffffff, "rush"]);
  s.pick = at("awp"); expect(now).toEqual(before); expect(outfit(s).guns[0].gun.id).toBe("awp");
  takeSecond(s, "r870"); expect(now).toEqual(before); expect(outfit(s).guns[1].gun.id).toBe("r870");
});
test("open live games and duels leave tuning behind but keep parts", () => {
  const tuned = { tunes: { m16: { ...STOCK, cycle: 2 } }, pick: at("m16") }, cycle = (over: Partial<Settings>) => { const s = fresh({ ...tuned, ...over }); s.loadouts[s.pick]!.parts.mag = "extended"; const [{ gun }] = outfit(s).guns; expect(gun.mag).toBe(45); return gun.cycle; }, stock = RIFLES[at("m16")]!.cycle;
  expect(cycle({ mode: "live", room: "open" })).toBe(stock); expect(cycle({ mode: "duel", room: "friends" })).toBe(stock); expect(cycle({ mode: "live", room: "friends" })).toBeCloseTo(stock / 2, 9); expect(cycle({ mode: "skirmish" })).toBeCloseTo(stock / 2, 9);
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
test("you start with the P38 in slot 2, and can put anything there but the gun in slot 1", () => {
  const s = fresh(); expect(carry(s)).toEqual(["intervention", "pistol"]); for (const r of GUNS) if (r.id !== "intervention") { takeSecond(s, r.id); expect(carry(s)).toEqual(["intervention", r.id]); takeSecond(s, "intervention"); expect(carry(s)).toEqual(["intervention", r.id]); }
});
test("picking the gun in slot 2 for slot 1 swaps them", () => { const s = fresh(); takeFirst(s, at("m16")); takeSecond(s, "awp"); takeFirst(s, at("awp")); expect(carry(s)).toEqual(["awp", "m16"]); takeFirst(s, at("m16")); expect(carry(s)).toEqual(["m16", "awp"]); takeFirst(s, at("scout")); expect(carry(s)).toEqual(["scout", "awp"]); });
test("no string of picks ever puts one gun in both slots", () => { const s = fresh(); for (let i = 0, n = 7; i < 2000; i++) { n = (n * 16807) % 2147483647; if (n % 2) takeFirst(s, n % RIFLES.length); else takeSecond(s, GUNS[n % GUNS.length]!.id); const [a, b] = carry(s); expect(a).not.toBe(b); expect(picked(s).rifle).toBe(a!); } });
test("a gun is set up the same in either slot", () => {
  const s = fresh(), l = s.loadouts[at("m16")]!; l.parts = { optic: "acog", muzzle: "suppressor" }; s.tunes.m16 = { ...STOCK, cycle: 2 }; s.paints.m16 = 0xffffff; takeSecond(s, "m16"); const second = outfit(s).guns[1]; takeFirst(s, at("m16")); expect(outfit(s).guns[0]).toEqual(second); expect(second.gun.suppressed).toBe(true);
  for (const over of [{ mode: "duel" }, { mode: "live", room: "open" }] as const) { takeSecond(Object.assign(s, over), "m16"); takeFirst(s, at("awp")); takeSecond(s, "m16"); const { gun, parts } = outfit(s).guns[1]; expect(gun.cycle).toBe(RIFLES[at("m16")]!.cycle); expect(parts).toEqual({ optic: "acog", muzzle: "suppressor" }); }
});
test("a waiting second gun is named, and one that isn't new keeps quiet", () => {
  const s = fresh({ pick: at("awp") }), now = outfit(s), say = () => compare(now, outfit(s)); takeSecond(s, "m16"); expect(say()).toEqual({ changed: true, name: "AWP and M16" }); takeFirst(s, at("m16")); expect(say().name).toBe("M16 and AWP"); takeSecond(s, "pistol"); expect(say().name).toBe("M16");
  takeFirst(s, at("awp")); expect(say().changed).toBe(false); takeSecond(s, "m16"); const both = outfit(s); s.loadouts[at("m16")]!.parts.optic = "acog"; expect(compare(both, outfit(s)).name).toBe("AWP and M16 with your changes");
});
test("a pistol is the quickest gun to draw, the heaviest the slowest, and none is sluggish", () => {
  const [p38, deagle, shotgun] = SIDEARMS as [typeof PISTOL, typeof PISTOL, typeof PISTOL], of = (id: string) => drawTime(RIFLES[at(id)]!); expect(drawTime(p38)).toBe(0.3); expect(drawTime(deagle)).toBe(0.3); for (const r of [shotgun, ...RIFLES]) { expect(drawTime(r)).toBeGreaterThan(0.35); expect(drawTime(r)).toBeLessThanOrEqual(0.6); }
  expect(Math.max(...RIFLES.map(drawTime))).toBe(of("barrett")); expect(of("scout")).toBeLessThan(of("intervention")); expect(drawTime(shotgun)).toBeLessThan(of("awp"));
});
