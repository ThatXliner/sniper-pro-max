import { expect, test } from "bun:test";
import { GAP, Hold } from "../src/ui/hold";

/** A clock and timer the test steps by hand. */
function rig(ready: () => number) {
  let t = 0, task: { f: () => void; at: number } | null = null; const shown: { n: number; at: number }[] = [];
  const hold = new Hold(ready, (n) => shown.push({ n, at: t }), () => t, (f, ms) => (task = { f, at: t + ms }) as never, () => { task = null; });
  const to = (end: number) => { while (task && task.at <= end) { const k = task; task = null; t = k.at; k.f(); } t = end; };
  return { hold, shown, to, at: () => t };
}

test("a level-up comes GAP after it was reached, not on the spot", () => {
  const r = rig(() => 0); r.hold.push(7); r.to(GAP - 1); expect(r.shown).toEqual([]); r.to(GAP); expect(r.shown).toEqual([{ n: 7, at: GAP }]);
});
test("it waits for the kill feedback: GAP after the ding, which is a beat after the hit", () => {
  const ding = 190, r = rig(() => ding + GAP); r.hold.push(3); r.to(ding + GAP - 1); expect(r.shown).toEqual([]); r.to(ding + GAP); expect(r.shown).toEqual([{ n: 3, at: ding + GAP }]);
});
test("another kill landing in the meantime pushes it back, so it never sits on a ding", () => {
  let ding = 190; const r = rig(() => ding + GAP); r.hold.push(3); r.to(500); ding = 500 + 190; r.to(ding + GAP - 1); expect(r.shown).toEqual([]); r.to(ding + GAP); expect(r.shown.map((s) => s.at)).toEqual([ding + GAP]);
});
test("it queues behind the multi-kill text", () => {
  let text = 2000; const r = rig(() => Math.max(190 + GAP, text)); r.hold.push(3); r.to(1999); expect(r.shown).toEqual([]); r.to(2000); expect(r.shown).toEqual([{ n: 3, at: 2000 }]);
});
test("two levels before it shows is one splash, with the higher", () => {
  const r = rig(() => 0); r.hold.push(4); r.to(100); r.hold.push(5); r.to(5000); expect(r.shown).toEqual([{ n: 5, at: GAP }]);
});
test("switching accounts drops a level that was waiting", () => {
  const r = rig(() => 0); r.hold.push(4); r.to(100); r.hold.cancel(); r.to(5000); expect(r.shown).toEqual([]);
});
test("the real timers aren't called as its own methods, which a browser refuses", () => {
  const real = { set: globalThis.setTimeout, clear: globalThis.clearTimeout }, owners: unknown[] = [];
  globalThis.setTimeout = function (this: unknown) { owners.push(this); return 1; } as never; globalThis.clearTimeout = function (this: unknown) { owners.push(this); } as never;
  try { const h = new Hold(() => 0, () => {}); h.push(2); h.cancel(); expect(owners.length).toBe(3); for (const o of owners) expect(o).not.toBe(h); } finally { globalThis.setTimeout = real.set; globalThis.clearTimeout = real.clear; }
});
