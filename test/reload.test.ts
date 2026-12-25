import { expect, test } from "bun:test";
import cues from "../src/engine/cues.json";
import { RIFLES, SIDEARMS } from "../src/game/config";
import { canShoot, READY, SEAT } from "../src/game/reload";
test("a round in the chamber can always be fired", () => { for (const t of [0, SEAT, READY]) expect(canShoot(t, true)).toBe(true); });
test("a gun that ran dry has to be cocked before it fires", () => { expect(canShoot(SEAT, false)).toBe(false); expect(canShoot(READY, false)).toBe(true); });
test("a gun with its own reload sounds has all four of them", () => { for (const r of [...RIFLES, ...SIDEARMS]) if (r.sound.works) for (const k of ["out", "in", "open", "close"]) expect(cues).toContain(`${r.sound.works}_${k}`); });
