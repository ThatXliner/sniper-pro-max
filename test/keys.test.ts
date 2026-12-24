import { expect, test } from "bun:test";
import { bind, DEFAULT_KEYS, keyName, keysFrom, gunFor, gunKey, gunOn } from "../src/engine/keys";

test("a key only ever does one job", () => {
  const k = keysFrom(); expect(bind(k, "melee", 0, "KeyQ")).toBe("tool"); expect(k.melee).toEqual(["KeyQ", "KeyV"]); expect(k.tool).toEqual(["Mouse1"]);
  const back = keysFrom(k); expect(back).toEqual(k); expect(DEFAULT_KEYS.tool).toContain("KeyQ");
});
test("saving one action keeps its key away from the default that had it", () => { const k = keysFrom({ reload: ["KeyE"] }); expect(k.reload).toEqual(["KeyE"]); expect(k.smoke).toEqual([]); expect(k.jump).toEqual(["Space"]); });
test("a slot can be cleared, and a mouse button can fill it", () => { const k = keysFrom(); bind(k, "sprint", 1, null); expect(k.sprint).toEqual(["ShiftLeft"]); expect(bind(k, "sprint", 1, "Mouse3")).toBeNull(); expect(k.sprint).toEqual(["ShiftLeft", "Mouse3"]); expect(keyName("Mouse3")).toBe("Mouse 4"); });
test("choosing the key it already has changes nothing", () => { const k = keysFrom(); expect(bind(k, "forward", 0, "KeyW")).toBeNull(); expect(k.forward).toContain("KeyW"); expect(k.forward).toContain("ArrowUp"); });
test("guns are on the number keys, then on the key next to 0", () => {
  expect(["Digit1", "Digit9", "Digit0", "Minus"].map((c) => gunOn(c))).toEqual([0, 8, 9, 10]); expect([0, 9, 10].map(gunKey)).toEqual(["1", "0", "-"]);
  for (const c of ["", "KeyA", "Enter", "Equal"]) expect(gunOn(c)).toBe(-1);
});
test("the last key goes round the silly guns, and the others always pick the same one", () => {
  const press = (key: string, now: number, guns = 13) => gunFor(gunOn(key), now, guns); expect([11, 12].map(gunKey)).toEqual(["-", "-"]);
  expect(press("Minus", 3)).toBe(10); expect(press("Minus", 10)).toBe(11); expect(press("Minus", 11)).toBe(12); expect(press("Minus", 12)).toBe(10); expect(press("Minus", 10, 11)).toBe(10);
  for (const now of [0, 4, 11]) expect(press("Digit5", now)).toBe(4); expect(press("KeyA", 3)).toBe(-1); expect(press("Digit9", 0, 5)).toBe(-1);
});
