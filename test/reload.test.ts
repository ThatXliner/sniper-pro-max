import { expect, test } from "bun:test";
import { canShoot, READY, SEAT } from "../src/game/reload";
test("a round in the chamber can always be fired", () => { for (const t of [0, SEAT, READY]) expect(canShoot(t, true)).toBe(true); });
test("a gun that ran dry has to be cocked before it fires", () => { expect(canShoot(SEAT, false)).toBe(false); expect(canShoot(READY, false)).toBe(true); });
