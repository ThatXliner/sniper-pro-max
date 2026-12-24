import { beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import * as THREE from "three";
import { Collision } from "../src/engine/world";
import type { Bot, Squad } from "../src/game/bots";
import { DIFFICULTY, LEVELS, type Legs } from "../src/game/config";
import { gliding } from "../src/game/footwork";
import { KINDS, TRIALS, attempt, leaps, linksOf } from "../src/game/links";
import { Nav } from "../src/game/nav";
import { Pad, facing } from "../src/game/pad";
import { MAPS, buildKit } from "../src/world/build";
import { play } from "../tools/bots";

// whole matches are played out in here, which takes a while on a busy machine
setDefaultTimeout(180_000);
const worlds = new Map<string, { world: Collision; nav: Nav }>(), STUD = 1.78 / 5, TOP = 44 * STUD, SOUK = MAPS.find((m) => m.id === "souk")!;
beforeAll(() => { for (const def of MAPS) { const world = new Collision(buildKit(def).soup); worlds.set(def.id, { world, nav: new Nav(world, def) }); } });
/** A match at the top level, with `each` called for everyone alive after every tick. */
function watch(map: (typeof MAPS)[number], secs: number, each: (b: Bot, dt: number, s: Squad) => void, legs: Legs = "classic") {
  const { world, nav } = worlds.get(map.id)!; let squad!: Squad; play(map, world, nav, "promax", secs, (s, dt) => { squad = s; s.legs = legs; for (const b of s.bots) if (b.alive) each(b, dt, s); }); return squad;
}

describe("the keyboard they press", () => {
  test("it points the nearest of eight ways", () => { const pad = new Pad(); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, yaw = 1.1; pad.clear(); pad.steer(-Math.sin(yaw + a), -Math.cos(yaw + a), yaw); const x = pad.axis("left", "right"), z = pad.axis("back", "forward"); expect(Math.cos(facing(x, -z) - a)).toBeGreaterThan(0.999); } });
  test("a tap is only taken once, and letting go lets go of everything", () => { const pad = new Pad(); pad.tap("jump"); expect(pad.take("jump")).toBe(true); expect(pad.take("jump")).toBe(false); pad.tap("jump"); pad.hold("sprint"); pad.clear(); expect(pad.take("jump")).toBe(false); expect(pad.down.size).toBe(0); });
});

describe("ways round that can't be walked", () => {
  for (const def of MAPS) test(`${def.id}: they still come off, however you get there. If not, run \`bun tools/links.ts ${def.id}\``, () => {
    const { world, nav } = worlds.get(def.id)!, links = linksOf(def.id, nav); expect(links.length).toBeGreaterThan(20);
    const some = links.filter((_, i) => i % Math.ceil(links.length / 40) === 0), missed = some.filter((l) => !TRIALS.every((t) => attempt(world, l, l.kind === "double" ? { ...t, flow: true } : t).ok)); expect(missed.length).toBeLessThanOrEqual(1);
  });
  test("nowhere they can jump into is somewhere they can't leave", () => {
    for (const def of MAPS) { const { nav } = worlds.get(def.id)!, { from, open } = leaps(nav, linksOf(def.id, nav)), out = new Map<number, Set<number>>(); for (const [a, to] of from) for (const { to: b } of to) { const r = nav.region[a]!; out.set(r, (out.get(r) ?? new Set()).add(nav.region[b]!)); }
      for (const r of open) { const seen = new Set([r]), q = [r]; for (let i = q.pop(); i !== undefined; i = q.pop()) for (const n of out.get(i) ?? []) if (!seen.has(n)) { seen.add(n); q.push(n); } expect(seen.has(nav.main)).toBe(true); } }
  });
});

describe("what they do with them", () => {
  test("a match has the whole range in it, on the way to somewhere and in a fight", () => {
    const moves = new Set<string>(), s = watch(SOUK, 90, (b) => moves.add(b.move)), t = s.tally; for (const m of ["ground", "slide", "air", "mantle"]) expect([...moves]).toContain(m);
    for (const trick of ["link", "chain", "slide", "across", "hop", "pop", "dive", "hard"]) expect([trick, t[trick] ?? 0]).toEqual([trick, expect.any(Number)]); for (const trick of ["link", "chain", "slide", "across", "hop"]) expect(t[trick] ?? 0).toBeGreaterThan(0);
    // wall runs and second jumps are for whoever plays with Flow
    expect(moves.has("wall")).toBe(false); expect(t.double ?? 0).toBe(0); expect(KINDS.reduce((a, k) => a + (t[k] ?? 0), 0)).toBeGreaterThan(10);
  });
  test("with Flow legs in your settings, they run along walls too", () => { let wall = 0; const s = watch(SOUK, 90, (b, dt) => { if (b.move === "wall") wall += dt; }, "flow"); expect(wall + (s.tally.double ?? 0)).toBeGreaterThan(0.3); });
  test("never faster, higher or less tired than you", () => {
    // over a quarter of a second, since being pushed out of a corner can move anyone further than that in one tick
    const was = new Map<Bot, { p: THREE.Vector3; life: number; stamina: number; ground: number; t: number; knocked: boolean }>(); let far = 0, rest = 0, up = 0, spent = 0;
    watch(SOUK, 90, (b, dt) => {
      const { stamina } = b.feet!.body, w = was.get(b), fresh = () => was.set(b, { p: b.pos.clone(), life: b.life, stamina, ground: b.pos.y, t: 0, knocked: false }); if (!w || w.life !== b.life) { fresh(); return; }
      rest = Math.max(rest, (stamina - w.stamina) / dt); spent = Math.max(spent, w.stamina - stamina); w.stamina = stamina; if (b.flinch > 0) w.knocked = true; if (!b.aloft && b.move !== "mantle") w.ground = b.pos.y; else if (b.aloft && !w.knocked) up = Math.max(up, b.pos.y - w.ground);
      if ((w.t += dt) < 0.25) return; if (!w.knocked) far = Math.max(far, Math.hypot(b.pos.x - w.p.x, b.pos.z - w.p.z) / w.t / b.gun.move); w.p.copy(b.pos); w.t = 0; w.knocked = b.flinch > 0;
    });
    expect(far).toBeGreaterThan(10); expect(far).toBeLessThan(TOP * 1.02); expect(rest).toBeLessThan(0.33); expect(spent).toBeGreaterThan(0.25); expect(up).toBeGreaterThan(1); expect(up).toBeLessThan(3.2);
  });
  test("their body is where their legs are, and doesn't skip about", () => { const was = new Map<Bot, { p: THREE.Vector3; life: number }>(); let skip = 0; watch(SOUK, 60, (b, dt, s) => { const w = was.get(b); expect(b.pos.distanceTo(b.feet!.body.pos)).toBe(0); if (w?.life === b.life && !s.tally.fell && !s.tally.rescued) skip = Math.max(skip, Math.hypot(b.pos.x - w.p.x, b.pos.z - w.p.z) - 0.02); was.set(b, { p: b.pos.clone(), life: b.life }); void dt; }); expect(skip).toBeLessThan(0.4); });
  test("a gun that's down doesn't fire, and one on the move is worse than one that isn't", () => {
    let fired = 0, ran = 0; const mag = new Map<Bot, number>(), wobble = { still: [] as number[], up: [] as number[], slid: [] as number[] };
    watch(SOUK, 60, (b) => { const f = b.feet!, was = mag.get(b); if (f.heading !== null) { ran++; if (was !== undefined && b.mag < was) fired++; expect(b.aim).toBeLessThan(1); } mag.set(b, b.mag); (b.aloft ? wobble.up : b.move === "slide" ? wobble.slid : f.body.speed < 0.5 ? wobble.still : []).push(f.wobble); });
    const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length; expect(ran).toBeGreaterThan(1000); expect(fired).toBe(0); expect(mean(wobble.still)).toBeCloseTo(1, 1); expect(mean(wobble.slid)).toBeGreaterThan(1.2); expect(mean(wobble.up)).toBeGreaterThan(1.5);
  });
  test("no other level has any of it", () => {
    const { world, nav } = worlds.get("souk")!; for (const d of LEVELS) { expect(!!DIFFICULTY[d].craft?.legs).toBe(d === "promax"); if (d === "promax") continue; let moved = 0; play(SOUK, world, nav, d, 15, (s) => { s.legs = "flow"; expect(Object.keys(s.tally).length).toBe(0); for (const b of s.bots) { expect(b.feet).toBe(null); expect(["mantle", "wall"]).not.toContain(b.move); moved = Math.max(moved, Math.hypot(b.vel.x, b.vel.z)); } }); expect(moved).toBeLessThan(10); }
  });
  test("changing the level in the middle gives them legs or takes them away", () => { const { world, nav } = worlds.get("souk")!; let t = 0; play(SOUK, world, nav, "sweaty", 12, (s, dt) => { const was = t; t += dt; if (was < 4 && t >= 4) s.train(DIFFICULTY.promax); if (was < 8 && t >= 8) s.train(DIFFICULTY.sweaty); if (t > 4.1 && t < 7.9) for (const b of s.bots) if (b.alive) expect(b.feet).not.toBe(null); if (t > 8.1) for (const b of s.bots) if (b.alive) { expect(b.feet).toBe(null); expect(b.slide).toBe(0); } }); expect(t).toBeGreaterThan(11); });
  for (const def of MAPS) test(`${def.id}: nobody gets stuck, goes out of bounds or falls out of the world`, () => {
    const { min, max } = def.bounds, last = new Map<Bot, { x: number; z: number; life: number; t: number }>(); let worst = 0, out = 0;
    const s = watch(def, 60, (b, dt) => {
      if (b.pos.y < min[1] - 0.5 || b.pos.x < min[0] - 1 || b.pos.x > max[0] + 1 || b.pos.z < min[2] - 1 || b.pos.z > max[2] + 1) out += dt;
      const wants = (b.brain.do === "travel" && !b.brain.hold) || b.brain.do === "think", l = last.get(b); if (!wants || l?.life !== b.life || Math.hypot(b.pos.x - l.x, b.pos.z - l.z) > 0.3) { last.set(b, { x: b.pos.x, z: b.pos.z, life: b.life, t: 0 }); return; } worst = Math.max(worst, (l.t += dt));
    }); expect(out).toBe(0); expect(worst).toBeLessThan(5); expect(s.tally.rescued ?? 0).toBeLessThanOrEqual(1); expect(s.tally.fell ?? 0).toBeLessThanOrEqual(1);
  });
});
test("somebody online is on their hip when they're low and quick, and crouching when they're low and slow", () => { expect(gliding(1, 9)).toBe(true); expect(gliding(1, 2)).toBe(false); expect(gliding(0, 9)).toBe(false); });
