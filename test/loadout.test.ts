import { expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { aims, KNIVES, LEVELS, NADES, PARTS, RIFLES, SIDEARMS, SLOTS, blastAt, fitted, loadSettings, partsFor, partsOf, picture, readPrefs, sighted, slotsOf, takes, tuned, type Fitted, type Loadout } from "../src/game/config";
import { DEFAULT_KEYS, gunKey, gunOn } from "../src/engine/keys";
import { cleanHeld } from "../src/net/protocol";
import { choose } from "../src/game/arsenal";

const saved = (data: unknown) => { const was = globalThis.localStorage; globalThis.localStorage = { getItem: () => (data === null ? null : JSON.stringify(data)) } as unknown as Storage; try { return loadSettings(); } finally { globalThis.localStorage = was; } };
/** Every way to fill the slots, empty included. */
const kits = SLOTS.reduce<Fitted[]>((all, { slot }) => all.flatMap((f) => [f, ...PARTS.filter((p) => p.slot === slot).map((p) => ({ ...f, [slot]: p.id }))]), [{}]);

test("a new player gets one plain loadout per rifle", () => { const s = saved(null); expect(s.loadouts.map((l) => l.rifle)).toEqual(RIFLES.map((r) => r.id)); expect(s.pick).toBe(0); expect(s.loadouts.every((l) => !Object.keys(l.parts).length)).toBe(true); });
test("a save from before loadouts opens on the rifle it had picked", () => { const s = saved({ rifle: "mosin", sens: 1.3 }); expect(s.loadouts[s.pick]!.rifle).toBe("mosin"); expect(s.sens).toBe(1.3); });
const mine = { rifle: "scout", parts: { optic: "reddot" }, knife: "kukri", nade: "stun" } as Loadout;
test("edited loadouts come back as they were left", () => { const s = saved({ loadouts: [mine], pick: 0 }); expect(s.loadouts[s.pick]).toEqual(mine); });
const kit = (rifle: string, parts: Fitted = {}): Loadout => ({ rifle, parts, knife: "kabar", nade: "frag" });
test("every gun is listed once, whatever was saved", () => { for (const loadouts of [[mine], [kit("m16"), kit("awp"), kit("m16")], [kit("gone")]]) for (const pick of [0, 2, 40]) expect(saved({ loadouts, pick }).loadouts.map((l) => l.rifle)).toEqual(RIFLES.map((r) => r.id)); });
test("a save from before the tenth gun keeps every kit and gains a plain one", () => {
  const nine = RIFLES.slice(0, 9).map((r, i) => kit(r.id, i % 2 ? { optic: "acog" } : { mag: "extended" })), s = saved({ loadouts: nine, pick: 4 });
  expect(s.loadouts.slice(0, 9)).toEqual(nine); expect(s.loadouts[9]).toEqual(kit("sharps")); expect(s.pick).toBe(4);
});
test("a save from before slot 2 could change gets the P38 and keeps the rest", () => { const s = saved({ loadouts: [mine], pick: 0, tunes: { scout: { cycle: 2 } }, paints: { scout: 5 }, sens: 2 }); expect(s.second).toBe("pistol"); expect(s.loadouts[s.pick]).toEqual(mine); expect([s.tunes, s.paints, s.sens]).toEqual([{ scout: { cycle: 2 } } as never, { scout: 5 }, 2]); });
test("a saved second gun comes back, unless it's gone or a rifle", () => { const two = (second: unknown) => saved({ loadouts: RIFLES.map((r) => kit(r.id)), pick: 0, second }).second; for (const id of ["r870", "deagle", "pistol"]) expect(two(id)).toBe(id); for (const bad of ["intervention", "awp", "gone", "kabar", 4, null]) expect(two(bad)).toBe("pistol"); });
test("saved and synced canted sights move to Under when it has room", () => {
  const loadouts = [
    kit("intervention", { side: "sidedot", mag: "extended" }),
    kit("awp", { side: "sideacog", under: "laser" }),
    kit("barrett", { under: "sideacog" }),
  ];
  for (const s of [saved({ loadouts, pick: 1 }), readPrefs({ loadouts, pick: 1 })]) {
    expect(s.loadouts.slice(0, 3)).toEqual([
      kit("intervention", { under: "sidedot", mag: "extended" }),
      kit("awp", { under: "laser" }),
      kit("barrett", { under: "sideacog" }),
    ]);
    expect(s.loadouts[s.pick]!.rifle).toBe("awp");
    expect(s.loadouts.find((l) => l.rifle === "musket")).toEqual(kit("musket"));
  }
});

test("Under contains the extra sights and the existing attachments", () => {
  expect(SLOTS.map((s) => s.slot)).toEqual(["optic", "muzzle", "under", "mag"]);
  expect(PARTS.filter((p) => p.slot === "under").map((p) => p.id)).toEqual(["sidedot", "sideacog", "notchside", "ghostside", "bipod", "foregrip", "laser", "tracker"]);
  expect(partsOf({ side: "sidedot", under: "foregrip" }).map((p) => p.id)).toEqual(["sidedot", "foregrip"]);
  expect(partsOf({ side: "sidedot", under: "sideacog" }).map((p) => p.id)).toEqual(["sideacog"]);
});
test("a gun that was listed twice keeps the kit in use, or else the one with more fitted", () => {
  const plainer = kit("m16"), fuller = kit("m16", { optic: "acog", muzzle: "brake" }), m16 = (pick: number) => { const s = saved({ loadouts: [plainer, fuller, kit("awp")], pick }); return [s.loadouts[s.pick]!.rifle, s.loadouts.find((l) => l.rifle === "m16")]; };
  expect(m16(0)).toEqual(["m16", plainer]); expect(m16(1)).toEqual(["m16", fuller]); expect(m16(2)).toEqual(["awp", fuller]);
});

test("no mix of parts costs a rifle any of its damage or breaks its numbers", () => {
  expect(kits.length).toBe(6 * 3 * 9 * 4);
  for (const r of RIFLES) for (const f of kits) { const q = fitted(r, f); expect(q.damage).toEqual(r.damage); if (r.action === "single") expect(q.mag).toBe(1); else expect(q.mag).toBeGreaterThanOrEqual(3); expect(Number.isInteger(q.mag)).toBe(true); for (const n of [q.ads, q.reload, q.move, q.velocity, q.kick, ...q.zoom]) expect(n).toBeGreaterThan(0); }
});
test("fitting parts leaves the stock rifle alone", () => { const r = RIFLES[0]!, before = JSON.stringify(r); fitted(r, { optic: "reddot", muzzle: "suppressor", under: "bipod", mag: "extended" }); expect(JSON.stringify(r)).toBe(before); });
test("sidearms take no parts", () => { for (const r of SIDEARMS) { expect(slotsOf(r)).toEqual([]); expect(fitted(r, { optic: "acog", mag: "extended" })).toEqual(r); } });
test("a part id in the wrong slot does nothing", () => { expect(fitted(RIFLES[0]!, { muzzle: "reddot" })).toEqual(RIFLES[0]!); });
test("a red dot keeps the screen clear, other optics fill it", () => { const s = (o: string) => picture(fitted(RIFLES[0]!, { optic: o })); expect(s("reddot")).toBe(false); expect(s("acog")).toBe(true); expect(s("longscope")).toBe(true); });
test("a side sight leaves the scope alone and swaps in its own view", () => {
  for (const r of RIFLES.filter((r) => takes(r, PARTS.find((p) => p.id === "sidedot")!))) for (const optic of ["", "longscope", "reddot"]) {
    const one = fitted(r, { optic }), two = fitted(r, { optic, under: "sidedot" }), side = sighted(two, true); expect(sighted(two, false)).toBe(two); expect([two.scope, two.zoom]).toEqual([one.scope, one.zoom]); expect(two.ads).toBeGreaterThan(one.ads);
    expect(side.scope).toBe("dot"); expect(side.damage).toEqual(r.damage); expect(side.ads).toBeLessThan(fitted(r, { under: "sidedot" }).ads);
  }
});
test("the side sight is as quick whatever scope is next to it", () => { const t = (optic: string) => sighted(fitted(RIFLES[0]!, { optic, under: "sidedot" }), true).ads; expect(t("longscope")).toBeCloseTo(t(""), 9); expect(t("reddot")).toBeCloseTo(t(""), 9); });
test("tuning quickens both sights and switching to a foregrip removes the canted sight", () => {
  const r = fitted(RIFLES[0]!, { under: "sideacog" }), q = tuned(r, { ads: 1.25 });
  expect(q.ads / r.ads).toBeCloseTo(0.8, 9);
  expect(q.side!.ads / r.side!.ads).toBeCloseTo(0.8, 9);
  const grip = fitted(RIFLES[0]!, { under: "foregrip" });
  expect(grip.side).toBeUndefined();
  expect(grip.ads / RIFLES[0]!.ads).toBeCloseTo(0.8, 9);
});
const IRONS = ["notchside", "ghostside"];
test("iron sights are a clear view down the gun: no glass, a little zoom, and very quick", () => {
  for (const r of RIFLES.filter((r) => slotsOf(r).length && !r.flint)) for (const optic of ["", "acog", "longscope"]) for (const id of IRONS.filter((id) => takes(r, PARTS.find((p) => p.id === id)!))) {
    const two = fitted(r, { optic, under: id }), one = fitted(r, { optic }), side = sighted(two, true);
    expect(side.scope).toBe("none"); expect(picture(side)).toBe(false); expect(side.zoom[0]).toBeGreaterThanOrEqual(1.1); expect(side.zoom[0]).toBeLessThanOrEqual(1.15);
    expect([two.scope, two.zoom]).toEqual([one.scope, one.zoom]); expect(two.ads).toBeGreaterThan(one.ads); expect(side.damage).toEqual(r.damage);
    if (r.scope !== "none") expect(side.ads).toBeLessThan(r.ads * 0.5);
  }
});
test("a ghost ring is quicker than a notch and post, with a wider view", () => {
  const r = RIFLES[0]!, t = (id: string) => sighted(fitted(r, { under: id }), true).ads;
  expect(t("ghostside")).toBeLessThan(t("notchside"));
  expect(sighted(fitted(r, { under: "ghostside" }), true).zoom[0]).toBeLessThan(sighted(fitted(r, { under: "notchside" }), true).zoom[0]);
});
test("irons stand on the rail only as the optic: a saved top-mounted pair comes off", () => {
  for (const id of ["notchup", "ghostup"]) expect(saved({ loadouts: [kit("scout", { under: id, mag: "extended" })], pick: 0 }).loadouts.find((l) => l.rifle === "scout")).toEqual(kit("scout", { mag: "extended" }));
  expect(PARTS.filter((p) => p.slot === "under" && p.alt).every((p) => p.alt === "side")).toBe(true);
});
test("every side sight slows your aim and your feet a little, and only one fits Under", () => {
  for (const p of PARTS.filter((p) => p.alt)) { const q = fitted(RIFLES[0]!, { under: p.id }); expect(q.ads).toBeGreaterThan(RIFLES[0]!.ads); expect(q.move).toBeLessThan(RIFLES[0]!.move); }
  expect(partsOf({ under: "ghostside" }).map((p) => p.alt)).toEqual(["side"]);
  expect(partsOf({ under: "notchside", side: "ghostside" }).map((p) => p.id)).toEqual(["notchside"]);
  expect(fitted(RIFLES[0]!, { under: "bipod" }).side).toBeUndefined();
});
test("iron sights saved apart from Under move to it, and survive a trip over the wire", () => {
  for (const id of IRONS) {
    const loadouts = [kit("scout", { side: id, mag: "extended" })];
    for (const s of [saved({ loadouts, pick: 0 }), readPrefs({ loadouts, pick: 0 })]) expect(s.loadouts[s.pick]).toEqual(kit("scout", { under: id, mag: "extended" }));
    expect(cleanHeld({ id: "scout", parts: { under: id }, paint: 0 }).parts).toEqual({ side: id });
    expect(cleanHeld({ id: "scout", parts: { side: id }, paint: 0 }).parts).toEqual({ side: id });
    expect(cleanHeld({ id: "pistol", parts: { under: id }, paint: 0 }).parts).toEqual({});
  }
});
test("a musket takes no iron sights, only what can be taped on", () => { const m = RIFLES.find((r) => r.id === "musket")!; for (const id of IRONS) { expect(fitted(m, { under: id })).toEqual(m); expect(cleanHeld({ id: "musket", parts: { under: id }, paint: 0 }).parts).toEqual({}); } });
test("every extra sight has a card picture and a model on the gun", () => {
  for (const id of ["sidedot", "sideacog", ...IRONS]) { expect(existsSync(`public/ui/${id}.webp`)).toBe(true); expect(PARTS.find((p) => p.id === id)!.note.length).toBeGreaterThan(20); }
});
test("a gun without a side sight has nothing to swap to", () => { const r = fitted(RIFLES[0]!, { optic: "acog" }); expect(sighted(r, true)).toBe(r); });
test("a suppressor buys time before you're found, a brake costs it", () => { const n = (m: string) => fitted(RIFLES[0]!, { muzzle: m }).notice!; expect(n("suppressor")).toBeGreaterThan(0.3); expect(n("brake")).toBeLessThan(0); });

test("a frag kills close, hurts further out and stops at its edge", () => { expect(blastAt(NADES.frag, 2)).toBeGreaterThan(100); expect(blastAt(NADES.frag, 6)).toBeGreaterThan(20); expect(blastAt(NADES.frag, 6)).toBeLessThan(100); expect(blastAt(NADES.frag, 9)).toBe(0); });
test("every knife kills in one cut from behind", () => { for (const k of KNIVES) expect(k.back).toBeGreaterThanOrEqual(100); });

test("every card on the loadout screen has its picture", () => {
  const own = RIFLES.flatMap((r) => [r.id, ...(slotsOf(r).some((s) => s.slot === "optic") ? [`scope-${r.id}`] : []), ...(takes(r, PARTS.find((p) => p.id === "ironless")!) ? [`ironless-${r.id}`] : []), ...(r.id === "mosin" || r.action === "single" ? [] : ["", "-extended", "-quickmag"].map((k) => `mag-${r.id}${k}`))]);
  for (const n of [...own, "mosin_mag", "mosin_clip", ...KNIVES.map((k) => k.id), "frag", "impact", "stun", "musket_laser", ...PARTS.filter((p) => p.slot !== "mag" && p.id !== "ironless").map((p) => p.id)]) expect(existsSync(`public/ui/${n}.webp`) || n).toBe(true);
});
test("a difficulty that isn't one of ours falls back to normal", () => { for (const d of LEVELS) expect(saved({ difficulty: d }).difficulty).toBe(d); expect(saved({ difficulty: "nonsense" }).difficulty).toBe("normal"); });
test("every gun has a key of its own", () => { const keys = RIFLES.map((_, i) => gunKey(i)); expect(keys.every(Boolean)).toBe(true); expect(new Set(keys).size).toBe(RIFLES.length); expect(gunOn("KeyQ")).toBe(-1); });
test("the key for the 13th gun does nothing else unless you say so", () => { const n = RIFLES.findIndex((r) => r.id === "bfg50"); expect(n).toBe(12); expect(gunOn("BracketLeft")).toBe(n); expect(gunKey(n)).toBe("["); expect(Object.values(DEFAULT_KEYS).flat()).not.toContain("BracketLeft"); });
const mosin = RIFLES.find((r) => r.id === "mosin")!, refused = ["sidedot", "sideacog", "notchside", "ghostside", "quickmag"];
test("the Mosin takes no side sights and no quick mag", () => {
  for (const f of [{ under: "sidedot" }, { under: "sideacog" }, { side: "sidedot" }, { mag: "quickmag" }, { under: "sideacog", mag: "quickmag" }] as Fitted[]) expect(fitted(mosin, f)).toEqual(mosin);
  expect(fitted(mosin, { under: "sidedot", mag: "extended" })).toEqual(fitted(mosin, { mag: "extended" }));
  expect(fitted(mosin, { mag: "extended" }).mag).toBeGreaterThan(mosin.mag);
  expect(partsFor(mosin, { under: "sidedot", mag: "quickmag", muzzle: "brake" }).map((p) => p.id)).toEqual(["brake"]);
  expect(PARTS.filter((p) => takes(mosin, p)).map((p) => p.id).filter((id) => refused.includes(id))).toEqual([]);
  // every other gun with those slots still takes them
  for (const r of RIFLES.filter((r) => r !== mosin && slotsOf(r).some((s) => s.slot === "mag"))) expect(fitted(r, { under: "sidedot" }).side).toBeDefined();
});
test("a saved Mosin with a side dot and a quick mag comes back bare in those slots", () => {
  const loadouts = [kit("mosin", { under: "sidedot", mag: "quickmag", muzzle: "brake" }), kit("awp", { under: "sidedot", mag: "quickmag" })];
  for (const s of [saved({ loadouts, pick: 0 }), readPrefs({ loadouts, pick: 0 })]) {
    expect(s.loadouts.find((l) => l.rifle === "mosin")).toEqual(kit("mosin", { muzzle: "brake" }));
    expect(s.loadouts.find((l) => l.rifle === "awp")).toEqual(kit("awp", { under: "sidedot", mag: "quickmag" }));
  }
  expect(saved({ loadouts: [kit("mosin", { side: "sideacog", mag: "extended" })], pick: 0 }).loadouts.find((l) => l.rifle === "mosin")).toEqual(kit("mosin", { mag: "extended" }));
});
test("someone else's Mosin with a side dot and a quick mag arrives without them", () => {
  expect(cleanHeld({ id: "mosin", parts: { under: "sidedot", mag: "quickmag", muzzle: "brake" }, paint: mosin.paint })).toEqual({ id: "mosin", parts: { muzzle: "brake" }, paint: mosin.paint });
  expect(cleanHeld({ id: "mosin", parts: { side: "sideacog" }, paint: mosin.paint }).parts).toEqual({});
  expect(cleanHeld({ id: "awp", parts: { side: "sideacog", mag: "quickmag" }, paint: 0 }).parts).toEqual({ side: "sideacog", mag: "quickmag" });
});
test("a bot never carries a Mosin with a part it refuses", () => {
  let seed = 1; const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 4000; i++) { const h = choose({ snipers: 0, rand }); if (h.id === "mosin") expect(Object.values(h.parts).filter((id) => refused.includes(id!))).toEqual([]); }
});

const ironless = PARTS.find((p) => p.id === "ironless")!;
test("Ironless is a clean view: no glass, almost no zoom, quicker than the scope", () => {
  const awp = RIFLES.find((r) => r.id === "awp")!, r = fitted(awp, { optic: "ironless" });
  expect(r.scope).toBe("none"); expect(picture(r)).toBe(false); expect(r.zoom).toEqual([1.1, 1.1]); expect(r.ads).toBeCloseTo(awp.ads * 0.4);
  expect(r.ads).toBeLessThan(fitted(awp, { optic: "reddot" }).ads * 1.01);
});
test("Ironless goes only on guns that have a scope to take off", () => {
  for (const r of RIFLES.filter((r) => slotsOf(r).some((s) => s.slot === "optic"))) expect(takes(r, ironless)).toBe(r.scope !== "none");
  const bare = RIFLES.find((r) => r.id === "m16")!; expect(fitted(bare, { optic: "ironless" })).toEqual(bare);
});
test("the Mosin goes without its scope and still refuses what it refused", () => {
  const f: Fitted = { optic: "ironless", under: "sidedot", mag: "quickmag", muzzle: "brake" };
  expect(partsFor(mosin, f).map((p) => p.id)).toEqual(["ironless", "brake"]);
  expect(fitted(mosin, f)).toEqual(fitted(mosin, { optic: "ironless", muzzle: "brake" }));
  for (const id of refused) expect(takes(mosin, PARTS.find((p) => p.id === id)!)).toBe(false);
  expect(cleanHeld({ id: "mosin", parts: f, paint: mosin.paint }).parts).toEqual({ optic: "ironless", muzzle: "brake" });
  expect(cleanHeld({ id: "scout", parts: { optic: "ironless" }, paint: 0 }).parts).toEqual({ optic: "ironless" });
  expect(cleanHeld({ id: "ak47", parts: { optic: "ironless" }, paint: 0 }).parts).toEqual({});
});
test("a gun that has taken Ironless keeps it when asked again with its fitted numbers", () => { const r = fitted(mosin, { optic: "ironless" }); expect(takes(r, ironless)).toBe(true); expect(partsFor(r, { optic: "ironless" }).map((p) => p.id)).toEqual(["ironless"]); });
test("descriptions give a weapon its character, and no number but its caliber or how it fires, because the rest go stale when it's rebalanced", () => {
  for (const w of [...RIFLES, ...SIDEARMS, ...KNIVES]) expect(w.blurb.replace(/\.\d+|\d\.\d+|\d+ (mm|gauge)|three-round burst|two barrels/gi, "")).not.toMatch(/\d|\b(two|three|four|five|six|seven|eight|nine|ten|seconds?|metres?|half|twice|double)\b/i);
});
test("the gun balance form on GitHub lists every gun in the game", () => {
  const form = Bun.YAML.parse(readFileSync(new URL("../.github/ISSUE_TEMPLATE/gun-balance.yml", import.meta.url), "utf8")) as { body: { id?: string; attributes: { options?: string[] } }[] };
  expect(form.body.find((x) => x.id === "gun")!.attributes.options).toEqual([...RIFLES, ...SIDEARMS].map((r) => r.name));
});

test("the straight-pull bolt fits only bolt-action guns, and costs magazine", () => {
  const part = PARTS.find((p) => p.id === "straight")!;
  for (const r of RIFLES) expect(takes(r, part)).toBe(slotsOf(r).some((s) => s.slot === "mag") && r.action === "bolt" && !r.refuses?.includes("straight"));
  expect(RIFLES.filter((r) => takes(r, part)).length).toBeGreaterThan(0);
  for (const r of RIFLES.filter((q) => takes(q, part))) { const f = fitted(r, { mag: "straight" }); expect(f.straight).toBe(true); expect(f.mag).toBeLessThan(r.mag); expect(f.mag).toBeGreaterThanOrEqual(3); }
  expect(fitted(RIFLES.find((r) => r.action === "semi")!, { mag: "straight" }).straight).toBeUndefined();
  expect(part.note).not.toMatch(/\d/);
});
test("saves and net messages keep a straight-pull bolt on a bolt gun and drop it elsewhere", () => {
  const bolt = RIFLES.find((r) => r.id === "awp")!, semi = RIFLES.find((r) => r.action === "semi")!;
  expect(saved({ loadouts: [kit("awp", { mag: "straight" })], pick: 0 }).loadouts.find((l) => l.rifle === "awp")!.parts).toEqual({ mag: "straight" });
  expect(saved({ loadouts: [kit(semi.id, { mag: "straight" })], pick: 0 }).loadouts.find((l) => l.rifle === semi.id)!.parts).toEqual({});
  expect(cleanHeld({ id: bolt.id, parts: { mag: "straight" }, paint: bolt.paint }).parts).toEqual({ mag: "straight" });
  expect(cleanHeld({ id: semi.id, parts: { mag: "straight" }, paint: semi.paint }).parts).toEqual({});
});
test("the BFG 50 never takes the straight-pull bolt, so its reload still takes you out of the scope", () => {
  const bfg = RIFLES.find((r) => r.id === "bfg50")!, part = PARTS.find((p) => p.id === "straight")!;
  expect(takes(bfg, part)).toBe(false); expect(takes({ ...bfg, action: "bolt" }, part)).toBe(false);
  expect(partsFor(bfg, { mag: "straight" })).toEqual([]); expect(cleanHeld({ id: "bfg50", parts: { mag: "straight" }, paint: bfg.paint }).parts).toEqual({});
  expect(aims(bfg, 0, false)).toBe(false);
});

test("every part a gun can take has a picture to show on its card", async () => {
  const { partPicture } = await import("../src/ui/loadout");
  for (const r of RIFLES) for (const p of PARTS.filter((q) => takes(r, q))) expect(`${r.id} ${p.id} ${existsSync(`public/ui/${partPicture(p.id, r.id)}.webp`)}`).toBe(`${r.id} ${p.id} true`);
});
test("a straight-pull bolt leaves the Mosin five rounds", () => { expect(fitted(RIFLES.find((r) => r.id === "mosin")!, { mag: "straight" }).mag).toBe(5); });
