import { expect, test } from "bun:test";
import cues from "../src/engine/cues.json";
import { aims, fitted, unscopes, RIFLES, SIDEARMS } from "../src/game/config";
import { canShoot, CLICK, LEVER_UP, paced, READY, SEAT, SHUT, spent } from "../src/game/reload";
test("a round in the chamber can always be fired", () => { for (const t of [0, SEAT, READY]) expect(canShoot(t, true)).toBe(true); });
test("a gun that ran dry has to be cocked before it fires", () => { expect(canShoot(SEAT, false)).toBe(false); expect(canShoot(READY, false)).toBe(true); });
test("a gun with its own reload sounds has all four of them, as one recording or several", () => { for (const r of [...RIFLES, ...SIDEARMS]) if (r.sound.works) for (const k of ["out", "in", "open", "close"]) expect(cues.some((c) => c.replace(/\d+$/, "") === `${r.sound.works}_${k}`)).toBe(true); });
test("a scoped single-shot can't be aimed while it's loaded: the BFG 50 until its bolt is shut, the Sharps until its lever is up", () => {
  const gun = (id: string) => RIFLES.find((r) => r.id === id)!; for (const t of [0, 0.3, SEAT, SHUT - 0.01]) { expect(aims(gun("bfg50"), t, false)).toBe(false); expect(aims(gun("bfg50"), t, true)).toBe(false); } for (const t of [0, 0.3, SEAT, LEVER_UP - 0.01]) expect(aims(gun("sharps"), t, false)).toBe(false); expect(aims(gun("sharps"), LEVER_UP, false)).toBe(true);
  expect(aims(gun("bfg50"), SHUT, false)).toBe(true); expect(aims(gun("barrett"), READY, false)).toBe(false); expect(aims(gun("barrett"), SEAT, true)).toBe(true);
});

const rifle = (id: string) => RIFLES.find((r) => r.id === id)!;
/** Holding aim through a shot: the sight stays raised only on the beats the gun lets it. */
const scopedThrough = (r: (typeof RIFLES)[number], beats: boolean[]) => beats.map((cycling) => !unscopes(r, cycling));
test("a bolt gun drops out of the scope while the bolt cycles and comes back once it's shut", () => {
  for (const id of ["intervention", "awp", "scout", "mosin"]) expect(scopedThrough(rifle(id), [false, true, true, false])).toEqual([true, false, false, true]);
});
test("a straight-pull bolt stays scoped through the cycle", () => { for (const id of ["intervention", "awp", "scout", "mosin"]) expect(scopedThrough(fitted(rifle(id), { mag: "straight" }), [false, true, true, false])).toEqual([true, true, true, true]); });
test("guns that aren't bolt-action stay scoped while they cycle", () => { for (const r of RIFLES.filter((q) => q.action !== "bolt")) expect(unscopes(r, true)).toBe(false); });
test("a magazine clicks in early and the reload still takes as long", () => {
  const ak = RIFLES.find((r) => r.id === "ak47")!; expect(paced(ak, CLICK)).toBeCloseTo(SEAT); expect(CLICK).toBeLessThan(SEAT); expect(paced(ak, 0)).toBe(0); expect(paced(ak, 1)).toBeCloseTo(1);
  for (const s of [0, 0.1, CLICK, 0.5, 0.9, 1]) expect(spent(ak, paced(ak, s))).toBeCloseTo(s);
  const bess = RIFLES.find((r) => r.flint)!; expect(paced(bess, 0.3)).toBe(0.3);
});
