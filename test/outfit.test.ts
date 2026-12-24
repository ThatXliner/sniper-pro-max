import { expect, test } from "bun:test";
import { RIFLES, STOCK, loadSettings, type Settings } from "../src/game/config";
import { compare, outfit } from "../src/game/outfit";

const fresh = (over: Partial<Settings> = {}): Settings => { const was = globalThis.localStorage; globalThis.localStorage = { getItem: () => null } as unknown as Storage; try { return { ...loadSettings(), ...over }; } finally { globalThis.localStorage = was; } };
const at = (id: string) => RIFLES.findIndex((r) => r.id === id);

test("nothing you change in a menu reaches the life you're in", () => {
  const s = fresh({ pick: at("m16") }), now = outfit(s), before = structuredClone(now), l = s.loadouts[s.pick]!;
  l.parts.muzzle = "suppressor"; l.knife = "kukri"; l.nade = "stun"; s.tunes.m16 = { ...STOCK, cycle: 2 }; s.paints.m16 = 0xffffff; s.tool = "rush"; expect(now).toEqual(before);
  const next = outfit(s); expect(next.gun.suppressed).toBe(true); expect(next.gun.cycle).toBeCloseTo(before.gun.cycle / 2, 9); expect([next.knife.id, next.nade, next.paint, next.tool]).toEqual(["kukri", "stun", 0xffffff, "rush"]);
  s.pick = at("awp"); expect(now).toEqual(before); expect(outfit(s).gun.id).toBe("awp");
});
test("open live games and duels leave tuning behind but keep parts", () => {
  const tuned = { tunes: { m16: { ...STOCK, cycle: 2 } }, pick: at("m16") }, cycle = (over: Partial<Settings>) => { const s = fresh({ ...tuned, ...over }); s.loadouts[s.pick]!.parts.mag = "extended"; const { gun } = outfit(s); expect(gun.mag).toBe(45); return gun.cycle; }, stock = RIFLES[at("m16")]!.cycle;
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
