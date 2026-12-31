import { describe, expect, test } from "bun:test";
import * as THREE from "three";
import { baseOf } from "../src/game/bases";
import { GUNS, PARTS, partsFor, rifleOf, takes, loadSettings } from "../src/game/config";
import { outfit, picked } from "../src/game/outfit";
import { attach, carrying, kitOf, soundKit, using } from "../src/game/pack";
import { ARMORY_AFTER, FIRESIDE, GRADES, GUN_PRICE, MEDBAY, PART_PRICE, Works } from "../src/game/works";
import { Defenses } from "../src/game/zombies";

const was = globalThis.localStorage; globalThis.localStorage = { getItem: () => null } as unknown as Storage; const DEFAULTS = loadSettings(); globalThis.localStorage = was;
const camp = () => { const base = baseOf("drawbridge-camp")!, works = new Works(base, new Defenses(base.wards)), at = (kind: string) => works.plots.findIndex((p) => p.kind === kind), build = (i: number) => works.build(i, works.levels[i]!, works.job(i)!.what, 1); works.money = 1e5; return { works, at, build }; };

describe("what you take into a run", () => {
  test("is what you had picked, with the grapple whoever you were", () => { const s = { ...DEFAULTS, tool: "blink" as const }, now = carrying(s, kitOf(s)); expect(outfit(now).tool).toBe("grapple"); expect(picked(now).rifle).toBe(picked(s).rifle); });
  test("doesn't follow a change to your saved loadouts", () => { const s = structuredClone(DEFAULTS), kit = kitOf(s), had = picked(s).rifle; s.loadouts[s.pick] = { ...s.loadouts[s.pick]!, rifle: "barrett" }; s.second = "nothing"; expect(picked(carrying(s, kit)).rifle).toBe(had); expect(carrying(s, kit).second).toBe(DEFAULTS.second); });
  test("keeps each gun's attachments for when you go back to it", () => {
    const kit = { ...kitOf(DEFAULTS), on: {} }, gun = rifleOf(picked(DEFAULTS)), part = PARTS.find((p) => takes(gun, p))!; const on = attach(kit, part.id); expect(partsFor(gun, picked(carrying(DEFAULTS, on)).parts).map((p) => p.id)).toEqual([part.id]);
    const away = { ...on, rifle: "barrett" }; expect(away.on[kit.rifle]![part.slot]).toBe(part.id); expect(attach(on, part.id).on[kit.rifle]).toEqual({});
  });
  test("comes back from storage only if it makes sense", () => { const kit = kitOf(DEFAULTS); expect(soundKit(JSON.parse(JSON.stringify(kit)))).toEqual(kit); for (const bad of [null, 3, {}, { ...kit, rifle: "spoon" }, { ...kit, own: 1 }]) expect(soundKit(bad)).toBeUndefined(); });
});

describe("the armory", () => {
  test("can't be built until enough waves are behind you", () => { const { works, at, build } = camp(), i = at("armory"); works.past = ARMORY_AFTER - 1; expect(works.job(i)!.wave).toBe(ARMORY_AFTER); expect(build(i)).toBe(false); works.past = ARMORY_AFTER; expect(build(i)).toBe(true); });
  test("sells an attachment once, to whoever paid for it", () => {
    const { works, at, build } = camp(), i = at("armory"), p = PARTS[0]!; works.past = ARMORY_AFTER; expect(works.buy(i, 1, p.id)).toBe(false); build(i); const had = works.money; expect(works.buy(i, 1, p.id)).toBe(true); expect(works.money).toBe(had - PART_PRICE[p.slot]);
    expect(works.buy(i, 1, p.id)).toBe(false); expect(works.gear.get(2)).toBeUndefined(); expect(works.buy(i, 2, p.id)).toBe(true); expect(works.buy(i, 1, "spoon")).toBe(false); works.money = 0; expect(works.buy(i, 1, "grade")).toBe(false);
  });
  test("sells every gun, once, and what you came with is yours", () => {
    const { works, at, build } = camp(), i = at("armory"); works.past = ARMORY_AFTER; build(i); expect(Object.keys(GUN_PRICE).sort()).toEqual(GUNS.map((g) => g.id).sort());
    for (const g of GUNS) { works.money = 5000; expect(works.buy(i, 1, g.id)).toBe(true); expect(works.money).toBe(5000 - GUN_PRICE[g.id]!); expect(works.money).toBeLessThan(5000); expect(works.buy(i, 1, g.id)).toBe(false); }
    const kit = kitOf(DEFAULTS); expect(kit.own).toContain(kit.rifle); expect(kit.own).toContain(kit.second); expect(works.buy(i, 2, "toString")).toBe(false); works.money = GUN_PRICE.scout! - 1; expect(works.buy(i, 2, "scout")).toBe(false);
  });
  test("puts what you've bought to use, and keeps the rest of the set", () => {
    const kit = kitOf(DEFAULTS), part = PARTS.find((p) => takes(rifleOf(picked(DEFAULTS)), p) && !kit.own.includes(p.id))!, on = using(kit, part.id); expect(using(kit, "barrett")).toEqual({ ...kit, rifle: "barrett" }); expect(using(kit, "deagle")).toEqual({ ...kit, second: "deagle" });
    expect(on.on[kit.rifle]![part.slot]).toBe(part.id); expect(using(on, part.id)).toBe(on);
  });
  test("makes your guns hit harder a step at a time, no further than it's been built", () => {
    const { works, at, build } = camp(), i = at("armory"); works.past = ARMORY_AFTER; build(i); expect(works.buy(i, 1, "grade")).toBe(true); expect(works.times(1)).toBe(GRADES[1].times); expect(works.times(2)).toBe(1); expect(works.buy(i, 1, "grade")).toBe(false); works.levels[i] = 2; expect(works.buy(i, 1, "grade")).toBe(true); expect(works.times(1)).toBe(GRADES[2].times);
  });
  test("what you bought is still yours when the run is taken up again", () => { const { works, at, build } = camp(); works.past = ARMORY_AFTER; build(at("armory")); works.buy(at("armory"), 1, "grade"); works.buy(at("armory"), 1, PARTS[0]!.id); const next = camp().works; next.restore(JSON.parse(JSON.stringify(works.kept))); expect(next.times(1)).toBe(GRADES[1].times); expect(next.gear.get(1)!.bought.has(PARTS[0]!.id)).toBe(true); });
});

describe("healing in a run", () => {
  test("only happens by the fire, very slowly, or at a med bay", () => {
    const { works, at, build } = camp(), i = at("medbay"), bay = works.plots[i]!.at.clone(), far = new THREE.Vector3(40, 0, -30); expect(works.mending(far)).toBe(0); expect(works.mending(works.fire!)).toBe(FIRESIDE.rate);
    build(i); expect(works.mending(bay)).toBe(MEDBAY[0].rate); expect(works.mending(far)).toBe(0); works.levels[i] = 3; expect(works.mending(far)).toBe(MEDBAY[2].all); expect(works.mending(bay)).toBe(MEDBAY[2].rate);
  });
  test("a med bay that's been torn down heals nobody", () => { const { works, at, build } = camp(), i = at("medbay"); build(i); works.wards.set(i, 0); expect(works.mending(works.plots[i]!.at)).toBeLessThan(1); });
});
