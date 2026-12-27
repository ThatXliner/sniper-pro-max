import { expect, test } from "bun:test";
import { bind, DEFAULT_KEYS, keyName, keysFrom, gunKey, gunOn, numberOn } from "../src/engine/keys";

test("a key only ever does one job", () => {
  const k = keysFrom(); expect(bind(k, "melee", 0, "KeyQ")).toBe("tool"); expect(k.melee).toEqual(["KeyQ", "KeyV"]); expect(k.tool).toEqual(["Mouse1"]);
  const back = keysFrom(k); expect(back).toEqual(k); expect(DEFAULT_KEYS.tool).toContain("KeyQ");
});
test("saving one action keeps its key away from the default that had it", () => { const k = keysFrom({ reload: ["KeyE"] }); expect(k.reload).toEqual(["KeyE"]); expect(k.smoke).toEqual([]); expect(k.jump).toEqual(["Space"]); });
test("a slot can be cleared, and a mouse button can fill it", () => { const k = keysFrom(); bind(k, "sprint", 1, null); expect(k.sprint).toEqual(["ShiftLeft"]); expect(bind(k, "sprint", 1, "Mouse3")).toBeNull(); expect(k.sprint).toEqual(["ShiftLeft", "Mouse3"]); expect(keyName("Mouse3")).toBe("Mouse 4"); });
test("choosing the key it already has changes nothing", () => { const k = keysFrom(); expect(bind(k, "forward", 0, "KeyW")).toBeNull(); expect(k.forward).toContain("KeyW"); expect(k.forward).toContain("ArrowUp"); });
test("guns are on the number keys, then on the two after 0 and the one past P", () => {
  expect(["Digit1", "Digit9", "Digit0", "Minus", "Equal", "BracketLeft"].map((c) => gunOn(c))).toEqual([0, 8, 9, 10, 11, 12]); expect([0, 9, 10, 11, 12, 13].map(gunKey)).toEqual(["1", "0", "-", "=", "[", ""]);
  for (const c of ["", "KeyA", "Enter", "BracketRight"]) expect(gunOn(c)).toBe(-1);
});
test("the row of guns you get mid-match only listens to the number keys", () => { expect(["Digit1", "Numpad0", "Minus", "Equal", "BracketLeft", "KeyA"].map(numberOn)).toEqual([0, 9, -1, -1, -1, -1]); });
