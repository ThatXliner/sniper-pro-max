import { expect, test } from "bun:test";
import { ACTIONS, DEFAULT_KEYS, keyName, keysFrom, type Action } from "../src/engine/keys";
import { CHARACTERS } from "../src/game/characters";
import { PHYSICS, type Legs, type Tool } from "../src/game/config";
import { PAGES, say, TABS, type Ctx } from "../src/ui/howto";

const key = (a: Action) => keyName(keysFrom()[a][0]);
/** Every way the settings can change what the page says. */
const ctxs: Ctx[] = [false, true].flatMap((stamina) => [false, true].flatMap((toggleAds) => (["classic", "flow"] as Legs[]).flatMap((legs) => PHYSICS.flatMap((physics) => CHARACTERS.map((c) => ({ key, legs, stamina, toggleAds, tool: c.tool as Tool, physics }))))));
const lines = (c: Ctx) => TABS.flatMap((t) => PAGES[t.id].flatMap((g) => [g.title, g.note?.(c) ?? "", ...g.entries.flatMap((e) => [e.title, e.text(c)])]));

test("every key a line names is an action that has a key out of the box", () => {
  const ids = new Set<string>(ACTIONS.map((a) => a.id));
  for (const c of ctxs) for (const l of lines(c)) for (const [, a] of l.matchAll(/\{([^}]*)\}/g)) { expect(ids.has(a!)).toBe(true); expect(DEFAULT_KEYS[a as Action].length).toBeGreaterThan(0); }
});
test("no number appears anywhere, since a rebalance would make it wrong", () => { for (const c of ctxs) for (const l of lines(c)) expect(l).not.toMatch(/\d/); });
test("the player's own keys are what the page shows", () => {
  const mine = (a: Action) => (a === "jump" ? "Banana" : key(a)), page = PAGES.movement.flatMap((g) => g.entries).find((e) => e.title === "Move and jump")!;
  expect(say(page.text(ctxs[0]!), mine)).toContain("<kbd>Banana</kbd> jumps"); expect(say(page.text(ctxs[0]!), key)).toContain("<kbd>Space</kbd> jumps"); expect(say("{sprint}", () => "none")).toBe("<kbd>none</kbd>");
});
test("the stamina setting changes what the page says about stamina", () => {
  const entry = PAGES.movement.find((g) => g.title === "Stamina")!, on = { ...ctxs[0]!, stamina: true }, off = { ...on, stamina: false };
  expect(entry.note!(on)).not.toBe(entry.note!(off)); expect(entry.entries[0]!.text(on)).not.toBe(entry.entries[0]!.text(off));
});
test("every Flow move is marked, and nothing else is", () => {
  const flow = PAGES.movement.find((g) => g.title === "Flow legs")!;
  expect(flow.entries.length).toBeGreaterThan(0); expect(flow.entries.every((e) => e.flow)).toBe(true);
  for (const t of TABS) for (const g of PAGES[t.id]) if (g !== flow) expect(g.entries.some((e) => e.flow)).toBe(false);
});
test("every character has a line, and the page says which is yours", () => {
  const guns = PAGES.guns.find((g) => g.title === "Your character")!;
  expect(guns.entries.map((e) => e.tool)).toEqual(CHARACTERS.map((c) => c.tool));
});
