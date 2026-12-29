import { describe as group, expect, test } from "bun:test";
import { around, Autotune, describe, DOWNS, SLOW, higher, lower, report, STEPS, timeOf, tunedFor, tunedFrom, tunerFor, UPS, type Choice, type Dots, type Tuned } from "../src/engine/autotune";
import { CONTROL_IDS, CONTROLS, PRESETS, type Graphics, type Pins } from "../src/engine/graphics";

const HIGH = PRESETS.high, LOW = PRESETS.low;
/** A computer to play on: how many seconds a frame takes with these graphics, and how many of them are the card's, where the browser says. */
interface Computer { gap: (g: Graphics) => number; card?: (g: Graphics) => number; dots?: Dots }
class Player {
  saved: Tuned | null = null; readonly made: { g: Graphics; up: boolean; gaveUp: boolean }[] = []; tune: Autotune;
  constructor(readonly on: Computer, from?: Tuned) { this.tune = this.visit(from); }
  visit(from = this.saved ?? undefined) { return (this.tune = new Autotune(from && tunedFrom(JSON.parse(JSON.stringify(from)))!, this.on.dots, (t) => (this.saved = t))); }
  /** So many seconds of play. `each` can make a frame longer. */
  play(secs: number, each: (gap: number, i: number) => number = (g) => g, playing = true) {
    for (let t = 0, i = 0; t < secs; i++) { const g = this.tune.graphics, gap = each(this.on.gap(g), i); t += gap; if (this.tune.curious && i % 12 === 0 && this.on.card) this.tune.card(this.on.card(g)); this.tune.frame(gap, playing); }
    return this;
  }
  /** Dies, or the match ends, and whatever may change then does. */
  calm(where: "death" | "menu") { const n = this.tune.next; if (n && (where === "menu" || !n.up)) { this.made.push({ g: n.graphics, up: n.up, gaveUp: n.gaveUp }); this.tune.made(); } return this; }
  /** Matches in a row, with a death every so often. */
  matches(n: number) { for (let i = 0; i < n; i++) { for (let d = 0; d < 5; d++) this.play(25).calm("death"); this.calm("menu"); } return this; }
}
/** Held up by its card, which takes `ms` at High, on a screen that shows a frame at each turn or waits for the next. */
const shares = new WeakMap<Graphics, number>(), share = (g: Graphics) => { let t = shares.get(g); if (t === undefined) shares.set(g, (t = timeOf(g))); return t; };
const slowCard = (ms: number, hz = 0, timed = true): Computer => { const card = (g: Graphics) => (ms / 1000) * share(g); return { gap: (g) => (hz ? Math.ceil(card(g) * hz - 1e-6) / hz : card(g)), ...(timed ? { card } : {}) }; };
const fine = (p: Player) => expect(p.on.gap(p.tune.graphics)).toBeLessThanOrEqual(SLOW);

group("staying put", () => {
  test("a fast computer stays on High, and that's what is saved", () => { for (const c of [slowCard(6), slowCard(12, 60), slowCard(12, 60, false)]) { const p = new Player(c).matches(2); expect(p.made).toEqual([]); expect(p.saved).toMatchObject({ graphics: HIGH, done: true }); } });
  test("a laptop held at 30 by its battery saver stays on High if the card says it's idle", () => { const p = new Player({ gap: () => 1 / 30, card: () => 0.008 }).matches(3); expect(p.made).toEqual([]); expect(p.tune.graphics).toEqual(HIGH); });
  test("hitches don't count, however long", () => { const p = new Player(slowCard(16, 60)).play(60, (g, i) => (i % 50 === 0 ? 0.4 : g)); expect(p.tune.next).toBeNull(); p.play(4, () => 3); expect(p.tune.next).toBeNull(); });
  test("quick frames with a long one every so often are slow, as a card that's behind gives them", () => { const p = new Player(slowCard(30)).play(40, (_, i) => (i % 8 === 0 ? 0.1 : 1 / 60)); expect(p.tune.next).not.toBeNull(); });
  test("nothing outside play counts, nor the first seconds on a map or after a break", () => {
    const p = new Player(slowCard(60)); p.play(120, undefined, false); expect(p.tune.next).toBeNull();
    for (let i = 0; i < 20; i++) { p.tune.fresh(); p.play(5); } expect(p.tune.next).toBeNull();
    for (let i = 0; i < 40; i++) p.play(1.3).play(0.2, undefined, false); expect(p.tune.next).toBeNull();
  });
  test("one slow stretch isn't enough", () => { const p = new Player({ gap: () => 1 / 60 }); let t = 0; p.play(100, (g) => { t += g; return t % 20 > 18.4 ? 0.03 : g; }); expect(p.tune.next).toBeNull(); });
});

group("turning things down", () => {
  test("close to smooth, single settings go, the least visible ones first, all in one go", () => {
    const p = new Player(slowCard(21)).play(30); expect(p.tune.next).toMatchObject({ up: false }); p.calm("death"); const g = p.tune.graphics;
    expect(g.fog).toBeLessThan(HIGH.fog); for (const id of ["rays", "rich", "rooms", "blasts", "shadows"] as const) expect(g[id]).toBe(HIGH[id]);
    p.matches(2); fine(p); expect(p.made.length).toBeLessThanOrEqual(2); expect(p.saved).toMatchObject({ graphics: p.tune.graphics, done: true });
  });
  test("far too slow, it jumps to Low within half a minute", () => { const p = new Player(slowCard(40)).play(30); expect(p.tune.next!.graphics).toEqual(LOW); });
  test("it waits for a calm moment and asks only once", () => { const p = new Player(slowCard(40)).play(30), { next } = p.tune; p.play(100); expect(p.tune.next).toBe(next); expect(p.tune.graphics).toEqual(HIGH); });
  test("no single setting goes that wouldn't be missed", () => { for (const need of [0.1, 0.13, 0.17, 0.2]) { const { graphics: g, steps } = lower(HIGH, need)!; for (const s of steps) { const id = s.split(",")[0] as keyof Graphics; expect(1 - timeOf({ ...g, [id]: HIGH[id] })).toBeLessThan(need); } } });
  test("Low never turns anything up", () => { const from = { ...HIGH, smoothing: 0, corners: 0 }, g = lower(from, 0.6)!.graphics; for (const id of CONTROL_IDS) expect(g[id]).toBeLessThanOrEqual(from[id]); });
  test("single settings that didn't help go back, and others are tried", () => {
    // only the number of dots matters here, whatever was measured elsewhere
    const card = (g: Graphics) => 0.0186 * timeOf({ ...HIGH, sharpness: g.sharpness }), p = new Player({ gap: card }); p.play(30); const first = p.tune.next!.graphics; expect(first.fog).toBeLessThan(HIGH.fog); p.calm("death").play(30);
    const second = p.tune.next!; expect(second.up).toBe(false); for (const id of CONTROL_IDS) if (first[id] < HIGH[id]) expect(second.graphics[id]).toBe(HIGH[id]); p.matches(2); expect(p.tune.graphics).toEqual({ ...HIGH, sharpness: 1 }); fine(p);
  });
  test("fewer dots save nothing on a screen with more than the game draws", () => { const capped: Dots = (s) => Math.min(1, s * s * 1.4); expect(timeOf({ ...HIGH, sharpness: 1 }, capped)).toBe(1); expect(timeOf({ ...HIGH, sharpness: 0 }, capped)).toBeLessThan(1); expect(lower(HIGH, 0.3, capped)!.graphics).toEqual(LOW); });
});

group("when the picture isn't why", () => {
  test("it goes back to High once the match is over, and never tries again", () => {
    const p = new Player({ gap: () => 1 / 30 }).play(30).calm("death").play(30); expect(p.tune.next).toMatchObject({ graphics: HIGH, up: true, gaveUp: true });
    p.calm("death"); expect(p.tune.graphics).toEqual(HIGH); expect(p.made.length).toBe(1); p.calm("menu"); expect(p.made.length).toBe(2);
    p.visit(); p.matches(3); expect(p.made.length).toBe(2); expect(p.saved).toMatchObject({ graphics: HIGH, done: true, off: true });
  });
});

group("the best look that's still smooth", () => {
  test("after Low, what there's room for comes back up, only between matches", () => {
    const p = new Player(slowCard(29)).play(30).calm("death").play(30), low = p.tune.graphics; expect(low).toEqual(LOW); expect(p.tune.next).toMatchObject({ up: true }); expect(p.saved!.done).toBe(false);
    p.calm("death"); expect(p.tune.graphics).toEqual(low); p.matches(4); expect(timeOf(p.tune.graphics)).toBeGreaterThan(timeOf(low)); fine(p); expect(p.saved!.done).toBe(true);
  });
  test("a try that was too much goes back down, for good", () => {
    // half of what's measured is all that lowering saves here
    const gap = (g: Graphics) => (timeOf(g) > timeOf(LOW) * 1.05 ? 0.024 : 1 / 60), p = new Player({ gap }, { graphics: LOW, done: false, over: 1, off: false, pins: {} }).matches(6);
    expect(p.made.some((m) => m.up)).toBe(true); expect(p.tune.graphics).toEqual(LOW); expect(p.saved!.done).toBe(true); const n = p.made.length; p.visit(); p.matches(4); expect(p.made.length).toBe(n);
  });
  test("whatever the computer, it settles in a few changes, stays there, and is smooth if Low would be", () => {
    for (const hz of [0, 60, 144]) for (const timed of [true, false]) for (let ms = 8; ms < 70; ms += 3) {
      const p = new Player(slowCard(ms, hz, timed)).matches(8); expect(p.made.length).toBeLessThanOrEqual(DOWNS + UPS * 2 + 1); expect(p.saved!.done).toBe(true); if (p.on.gap(LOW) <= SLOW * 0.97) fine(p);
      const n = p.made.length, g = p.tune.graphics; p.visit(); p.matches(4); expect(p.made.length).toBe(n); expect(p.tune.graphics).toEqual(g);
    }
  });
  test("nothing goes up past what was too much", () => { for (const room of [1.2, 2, 9]) expect(timeOf(higher(LOW, room, 0.8)!)).toBeLessThan(0.8); expect(higher(HIGH, 9, 1.01)).toBeNull(); });
});

test("the steps cover every level under High, each control's in order", () => {
  for (const id of CONTROL_IDS) expect(STEPS.filter(([c]) => c === id).map(([, n]) => n)).toEqual(CONTROLS[id].levels.map((_, i) => i).slice(0, HIGH[id]).reverse());
});
test("a result is said shortly", () => {
  expect(describe(HIGH)).toBe("High"); expect(describe(LOW)).toBe("Low"); expect(describe({ ...HIGH, fog: 1 })).toBe("High, with medium fog detail"); expect(describe({ ...HIGH, fog: 0, corners: 0 })).toBe("High, with rough fog detail and no soft corner shading"); expect(describe({ ...HIGH, fog: 0, corners: 0, cracks: 0 })).toBe("a mix near High");
});
test("a saved result that makes no sense is no result, or is mended", () => { expect(tunedFrom(null)).toBeNull(); expect(tunedFrom("x")).toBeNull(); expect(tunedFrom({ graphics: { fog: 99 } })).toEqual({ graphics: HIGH, done: false, over: 1.01, off: false, pins: {} }); expect(tunedFrom({ pins: { fog: 0, rays: 9, nope: 1 } })!.pins).toEqual({ fog: 0 }); });

group("round what the player picked", () => {
  const NONE: Tuned = { graphics: { ...HIGH }, done: false, over: 1.01, off: false, pins: {} };
  const holds = (p: Player, pins: Pins) => { for (const m of p.made) expect(m.g).toMatchObject(pins); expect(p.tune.graphics).toMatchObject(pins); };
  test("whatever they pick and however slow it is, that never moves, and it still settles", () => {
    for (const pins of [{ sharpness: 2 }, { sharpness: 0 }, { fog: 2, floors: 1 }, { smoothing: 0, rays: 0 }, { ...HIGH }, { ...LOW }] as Pins[]) for (const timed of [true, false]) for (let ms = 8; ms < 70; ms += 6) {
      const p = new Player(slowCard(ms, 0, timed), around(NONE, pins)).matches(8); holds(p, pins); expect(p.saved!.done).toBe(true); if (p.on.gap({ ...LOW, ...pins }) <= SLOW * 0.97) fine(p);
      const n = p.made.length; p.visit(); p.matches(3); expect(p.made.length).toBe(n);
    }
  });
  test("something it had turned down, put back up, is made up for elsewhere", () => {
    const p = new Player(slowCard(26)).matches(3), pins = { sharpness: HIGH.sharpness }; expect(p.tune.graphics.sharpness).toBeLessThan(HIGH.sharpness); p.made.length = 0; p.visit(around(p.saved!, pins)); p.matches(4);
    holds(p, pins); expect(p.made.length).toBeGreaterThan(0); fine(p);
  });
  test("something heavy turned down makes room for the rest to come back", () => {
    const p = new Player(slowCard(25)).matches(4), was = p.tune.graphics, pins = { sharpness: 0 }; p.made.length = 0; p.visit(around(p.saved!, pins)); p.matches(4);
    holds(p, pins); fine(p); const rest = (g: Graphics) => timeOf({ ...g, sharpness: HIGH.sharpness }); expect(rest(p.tune.graphics)).toBeGreaterThan(rest(was));
  });
  test("on a fast computer, letting go of a pick puts it back on High", () => { const p = new Player(slowCard(6), around(NONE, { fog: 0 })).matches(1); expect(p.saved).toMatchObject({ graphics: { ...HIGH, fog: 0 }, done: true }); expect(around(p.saved!, {}).graphics).toEqual(HIGH); });
  test("if lower graphics don't help, all but the pick goes back to High", () => { const p = new Player({ gap: () => 1 / 30 }, around(NONE, { rays: 0 })).matches(3); expect(p.saved).toMatchObject({ graphics: { ...HIGH, rays: 0 }, done: true, off: true }); });
});

group("what's saved", () => {
  const fresh = (): Choice => ({ graphics: { ...HIGH }, auto: true, pins: {}, tuned: {} }), start = (s: Choice, on = "this one") => tunerFor(s, on, (x) => x * x, () => {}), mixed = { ...HIGH, fog: 0 };
  const settled = (s: Choice, graphics: Graphics, on = "this one") => { s.tuned[on] = { graphics, done: true, over: 1, off: false, pins: {} }; return s; };
  test("a result is found out, saved, shown and used again on the next visit", () => {
    const s = fresh(), t = start(s)!; expect(report(tunedFor(s, "this one"))).toContain("Still tuning");
    for (let i = 0; i < 6; i++) { for (let k = 0; k < 2000; k++) t.frame(0.021 * timeOf(t.graphics), true); if (t.next) t.made(); } const { graphics } = t; expect(graphics).not.toEqual(HIGH);
    const back = JSON.parse(JSON.stringify(s)) as Choice; back.graphics = { ...HIGH }; expect(start(back)!.graphics).toEqual(graphics); expect(back.graphics).toEqual(graphics); expect(report(tunedFor(back, "this one"))).toContain("Settled on <b>");
  }, 20_000);
  test("another card or screen starts from High, and the first one's result is still there", () => { const s = settled(fresh(), LOW); expect(start(s, "another")!.graphics).toEqual(HIGH); expect(start(s)!.graphics).toEqual(LOW); });
  test("a player's own pick is never touched, and choosing Auto again brings the result back", () => {
    const s = settled(fresh(), mixed); s.auto = false; s.graphics = { ...LOW }; expect(start(s)).toBeNull(); expect(s.graphics).toEqual(LOW); s.auto = true; start(s); expect(s.graphics).toEqual(mixed);
  });
  test("a level picked with Auto on goes in at once and tunes the rest again, and a visit later nothing starts over", () => {
    const s = settled(fresh(), mixed); s.pins = { rays: 0 }; const t = start(s)!; expect(s.graphics).toEqual({ ...mixed, rays: 0 }); expect(t.found.done).toBe(false);
    s.tuned["this one"] = { ...t.found, done: true }; expect(start(s)!.found.done).toBe(true); s.pins = {}; expect(start(s)!.found.done).toBe(false);
  });
  test("with the result forgotten it's High and tuning again", () => { const s = settled(fresh(), LOW); start(s); delete s.tuned["this one"]; start(s); expect(s.graphics).toEqual(HIGH); expect(report(tunedFor(s, "this one"))).toContain("Still tuning"); });
});
