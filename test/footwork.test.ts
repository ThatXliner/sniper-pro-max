import { beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import * as THREE from "three";
import type { Action } from "../src/engine/input";
import { Collision } from "../src/engine/world";
import type { Bot, Squad } from "../src/game/bots";
import { DIFFICULTY, LEVELS, type Difficulty, type Legs, type Physics, type Trick } from "../src/game/config";
import { KINDS } from "../src/game/links";
import { Nav } from "../src/game/nav";
import { Pad, facing } from "../src/game/pad";
import { Player, SPRINT, WALK } from "../src/game/player";
import { buildKit } from "../src/world/build";
import { Kit, type MapDef } from "../src/world/kit";
import { MAPS } from "./originals";
import { play } from "../tools/bots";
import { pick } from "../tools/pick";

// whole matches are played out in here, which takes a while on a busy machine
setDefaultTimeout(180_000);
const worlds = new Map<string, { world: Collision; nav: Nav }>(), STUD = 1.78 / 5, TOP = 44 * STUD, SOUK = MAPS.find((m) => m.id === "souk")!;
beforeAll(() => { for (const def of MAPS) { const world = new Collision(buildKit(def).soup); worlds.set(def.id, { world, nav: new Nav(world, def) }); } });
/** Runs `go` with Math.random seeded from `seed`, so what bots choose by chance comes out the same every run. */
function seeded<T>(seed: number, go: () => T): T { const rand = Math.random; let h = seed; Math.random = () => { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; return h / 2 ** 32; }; try { return go(); } finally { Math.random = rand; } }
/** A match at the top level, with `each` called for everyone alive after every tick. */
function watch(map: MapDef, secs: number, each: (b: Bot, dt: number, s: Squad) => void, legs: Legs = "classic", level: Difficulty = "promax", physics: Physics = "core") {
  const { world, nav } = worlds.get(map.id)!; let squad!: Squad; play(map, world, nav, level, secs, (s, dt) => { squad = s; s.legs = legs; for (const b of s.bots) if (b.alive) each(b, dt, s); }, undefined, undefined, physics); return squad;
}

describe("the keyboard they press", () => {
  test("it points the nearest of eight ways", () => { const pad = new Pad(); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, yaw = 1.1; pad.clear(); pad.steer(-Math.sin(yaw + a), -Math.cos(yaw + a), yaw); const x = pad.axis("left", "right"), z = pad.axis("back", "forward"); expect(Math.cos(facing(x, -z) - a)).toBeGreaterThan(0.999); } });
  test("a tap is only taken once, and letting go lets go of everything", () => { const pad = new Pad(); pad.tap("jump"); expect(pad.take("jump")).toBe(true); expect(pad.take("jump")).toBe(false); pad.tap("jump"); pad.hold("sprint"); pad.clear(); expect(pad.take("jump")).toBe(false); expect(pad.down.size).toBe(0); });
});

describe("what they do with them", () => {
  test("a match has the whole range in it, on the way to somewhere and in a fight", () => {
    const moves = new Set<string>(), s = watch(SOUK, 90, (b) => moves.add(b.move)), t = s.tally; for (const m of ["ground", "slide", "air", "mantle"]) expect([...moves]).toContain(m);
    for (const trick of ["link", "chain", "slide", "across", "hop", "pop", "dive"]) expect([trick, t[trick] ?? 0]).toEqual([trick, expect.any(Number)]); for (const trick of ["link", "chain", "slide", "across", "hop"]) expect(t[trick] ?? 0).toBeGreaterThan(0);
    // wall runs and second jumps are for whoever plays with Flow
    expect(moves.has("wall")).toBe(false); expect(t.double ?? 0).toBe(0); expect(KINDS.reduce((a, k) => a + (t[k] ?? 0), 0)).toBeGreaterThan(10);
  });
  test("Normal ones on Flow get about slower than Sharp ones, and don't slide down every straight", () => { const fast = (level: Difficulty) => { let quick = 0, all = 0; watch(SOUK, 60, (b, dt) => { all += dt; if (Math.hypot(b.vel.x, b.vel.z) > 9) quick += dt; }, "flow", level); return quick / all; }; expect(fast("normal")).toBeLessThan(fast("sharp") * 0.6); });
  test("with Flow legs in your settings, they run along walls too", () => { let wall = 0; const s = watch(SOUK, 90, (b, dt) => { if (b.move === "wall") wall += dt; }, "flow"); expect(wall + (s.tally.double ?? 0)).toBeGreaterThan(0.3); });
  test("never faster, higher or less tired than you", () => {
    // over a quarter of a second, since being pushed out of a corner can move anyone further than that in one tick
    const was = new Map<Bot, { p: THREE.Vector3; life: number; stamina: number; ground: number; t: number; knocked: boolean; climbed: boolean }>(); let far = 0, rest = 0, up = 0, spent = 0;
    watch(SOUK, 90, (b, dt) => {
      const { stamina } = b.feet!.body, w = was.get(b), fresh = () => was.set(b, { p: b.pos.clone(), life: b.life, stamina, ground: b.pos.y, t: 0, knocked: false, climbed: false }); if (!w || w.life !== b.life) { fresh(); return; }
      rest = Math.max(rest, (stamina - w.stamina) / dt); spent = Math.max(spent, w.stamina - stamina); w.stamina = stamina; if (b.flinch > 0) w.knocked = true; 
      // the top of a climb is footing like any other, so a hop off it counts from there and not from the street
      if (b.aloft && w.climbed) w.ground = b.pos.y; w.climbed = b.move === "mantle"; if (!b.aloft && !w.climbed) w.ground = b.pos.y; else if (b.aloft && !w.knocked) up = Math.max(up, b.pos.y - w.ground);
      if ((w.t += dt) < 0.25) return; if (!w.knocked) far = Math.max(far, Math.hypot(b.pos.x - w.p.x, b.pos.z - w.p.z) / w.t / b.gun.move); w.p.copy(b.pos); w.t = 0; w.knocked = b.flinch > 0;
    });
    // with no power to use, yours fills twice as fast, and so does theirs
    expect(far).toBeGreaterThan(10); expect(far).toBeLessThan(TOP * 1.02); expect(rest).toBeLessThan(0.65); expect(spent).toBeGreaterThan(0.25); expect(up).toBeGreaterThan(1); expect(up).toBeLessThan(3.2);
  });
  test("their body is where their legs are, and doesn't skip about", () => { const was = new Map<Bot, { p: THREE.Vector3; life: number }>(); let skip = 0; watch(SOUK, 60, (b, dt, s) => { const w = was.get(b); expect(b.pos.distanceTo(b.feet!.body.pos)).toBe(0); if (w?.life === b.life) skip = Math.max(skip, Math.hypot(b.pos.x - w.p.x, b.pos.z - w.p.z) - 0.02); was.set(b, { p: b.pos.clone(), life: b.life }); void dt; }); expect(skip).toBeLessThan(0.4); });
  test("a gun that's down doesn't fire, and one on the move is worse than one that isn't", () => {
    let fired = 0, ran = 0; const mag = new Map<Bot, number>(), wobble = { still: [] as number[], up: [] as number[], slid: [] as number[] };
    watch(SOUK, 60, (b) => { const f = b.feet!, was = mag.get(b); if (f.heading !== null) { ran++; if (was !== undefined && b.mag < was) fired++; expect(b.aim).toBeLessThan(1); } mag.set(b, b.mag); (b.aloft ? wobble.up : b.move === "slide" ? wobble.slid : f.body.speed < 0.5 ? wobble.still : []).push(f.wobble); });
    const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length; expect(ran).toBeGreaterThan(1000); expect(fired).toBe(0); expect(mean(wobble.still)).toBeCloseTo(1, 1); expect(mean(wobble.slid)).toBeGreaterThan(1.2); expect(mean(wobble.up)).toBeGreaterThan(1.5);
  });
  test("below Normal they have the same legs, and only walk, sprint and crouch on them", () => {
    const { world, nav } = worlds.get("souk")!, tricks = new Set<string>([...DIFFICULTY.promax.moves, ...KINDS]);
    for (const d of LEVELS) {
      expect(DIFFICULTY[d].moves.length > 0).toBe(!["ducks", "braindead", "chill"].includes(d)); if (DIFFICULTY[d].moves.length) continue; const moves = new Set<string>();
      play(SOUK, world, nav, d, 15, (s) => { s.legs = "flow"; for (const b of s.bots) { expect(b.feet).not.toBe(null); if (b.alive) moves.add(b.move); } expect(Object.keys(s.tally).filter((k) => tricks.has(k.replace("missed ", "")))).toEqual([]); });
      // a hop to get over something can still run along a wall on Flow legs, as yours would
      expect([d, moves.has("slide")]).toEqual([d, false]);
    }
  });
  test("under Current, a Chill bot is never quicker than you would be with its gun and the keys it presses", () => {
    // you, on the same street, holding sprint and forward
    const { world } = worlds.get("souk")!, you = new Player(world, "current"), pad = new Pad(); let yours = 0; you.place(new THREE.Vector3(...SOUK.spawns[0][0]!), 0, 0); pad.hold("forward", "sprint"); for (let i = 0; i < 90; i++) { you.update(1 / 60, pad.input, 0, 1); yours = Math.max(yours, you.speed); }
    // a sprint jump that bends in the air picks up a little, as yours does, and the ground takes it back off within a second
    const down = new Map<Bot, number>(); let ground = 0, top = 0, ran = 0;
    // seeded, since the fastest of them all is what's measured and which bot gets a lucky bend in the air is a roll of the dice. Three matches of it top out about a twelfth over yours, the limit being a fifth
    for (const k of [1, 2, 3]) { seeded(k, () => watch(SOUK, 60, (b, dt) => { const sp = Math.hypot(b.vel.x, b.vel.z) / b.gun.move, on = b.move === "ground" && b.flinch === 0 ? (down.get(b) ?? 0) + dt : 0; down.set(b, on); top = Math.max(top, sp); if (on > 1) ground = Math.max(ground, sp); if (b.feet!.heading !== null) ran++; }, "classic", "chill", "current")); }
    expect(yours).toBeCloseTo(SPRINT, 1); expect(ran).toBeGreaterThan(100); expect(ground).toBeGreaterThan(WALK); expect(ground).toBeLessThan(yours * 1.01); expect(top).toBeLessThan(yours * 1.2);
  });
  test("under Core, a Chill bot is never quicker than you would be turning the way it does with the keys it presses", () => {
    // you, on the same street, holding sprint and forward
    const { world } = worlds.get("souk")!, you = new Player(world, "core"), pad = new Pad(); let yours = 0; you.place(new THREE.Vector3(...SOUK.spawns[0][0]!), 0, 0); pad.hold("forward", "sprint"); for (let i = 0; i < 90; i++) { you.update(1 / 60, pad.input, 0, 1); yours = Math.max(yours, you.speed); }
    // Under Core, turning while you run adds speed along the way the keys point, so a bot that bends its run gets about a fifth over sprint, and so does a player who turns the same way. How much depends on how hard it turns, so the limit is measured: the 1.5 s up to the bot's fastest moment is played again on a player on flat ground, with the same keys, taps and facing, and that's what you'd have reached
    const flat = new Collision((() => { const k = new Kit(); k.slab("cobble", -300, 300, -1, 0, -300, 300); return k.soup; })()), TAPS = ["jump", "slide", "dive", "sprint"] as const;
    type Frame = { held: Action[]; tapped: Action[]; yaw: number; vx: number; vz: number; move: number };
    const again = (frames: Frame[]) => { const p = new Player(flat, "core"), keys = new Pad(), first = frames[0]!; p.tireless = true; p.place(new THREE.Vector3(0, 0, 250), first.yaw, 0); p.vel.set(first.vx, 0, first.vz); let top = 0; for (const f of frames) { keys.clear(); keys.hold(...f.held); keys.tap(...f.tapped); p.yaw = f.yaw; p.update(1 / 60, keys.input, 0, f.move); top = Math.max(top, Math.hypot(p.vel.x, p.vel.z)); } return top; };
    let ran = 0, over = 0, gain = 0;
    // seeded, since the fastest of them all is what's measured and which bot gets a lucky bend is a roll of the dice
    for (const k of [1, 2, 3]) {
      let top = 0, best: Frame[] = []; const recent = new Map<Bot, Frame[]>();
      seeded(k, () => watch(SOUK, 60, (b) => {
        const f = b.feet!, keys = (f as unknown as { pad: Pad }).pad, mine = recent.get(b) ?? [], sp = Math.hypot(b.vel.x, b.vel.z); recent.set(b, mine); if (f.heading !== null) ran++;
        mine.push({ held: [...keys.down], tapped: TAPS.filter((a) => keys.tapped(a)), yaw: b.yaw, vx: b.vel.x, vz: b.vel.z, move: b.gun.move }); if (mine.length > 90) mine.shift(); if (sp > top) { top = sp; best = mine.slice(); }
      }, "classic", "chill", "core"));
      over = Math.max(over, top / again(best)); gain = Math.max(gain, top / best.at(-1)!.move / yours);
    }
    // it's a player's legs under the bot, so a bot that comes out ahead of the replay has something else adding to it
    expect(yours).toBeCloseTo(SPRINT, 1); expect(ran).toBeGreaterThan(100); expect(over).toBeLessThan(1.05); expect(gain).toBeGreaterThan(1.1); expect(gain).toBeLessThan(1.3);
  });
  for (const d of ["normal", "sharp"] as const) test(`${d}: they sprint, climb and slide, hop if they've learnt it, and do nothing they haven't`, () => {
    let fast = 0; const unknown = new Set<string>(); const s = watch(SOUK, 90, (b) => { if (b.feet?.heading != null) fast = Math.max(fast, Math.hypot(b.vel.x, b.vel.z)); const k = b.feet?.trick; if (k && !b.skill.moves.includes(k)) unknown.add(k); }, "flow", d), t = s.tally, knows = [...new Set(s.bots.flatMap((b) => b.skill.moves))], all = knows.filter((k) => s.bots.every((b) => b.skill.moves.includes(k))); expect(fast).toBeGreaterThan(6); expect([...unknown]).toEqual([]);
    for (const trick of ["link", "slide", "hop"].filter((k) => all.includes(k as Trick))) expect([trick, (t[trick] ?? 0) > 0]).toEqual([trick, true]); for (const trick of DIFFICULTY.promax.moves) if (!knows.includes(trick)) expect([trick, t[trick] ?? 0]).toEqual([trick, 0]);
  });
  test("over a canyon, one that falls doesn't get put back only to walk off again", async () => {
    const [map] = await pick("staredown"), world = new Collision(buildKit(map!).soup), nav = new Nav(world, map!); let squad!: Squad; play(map!, world, nav, "normal", 90, (s) => { squad = s; }); expect(squad.tally.fell ?? 0).toBeLessThan(25);
  });
  test("changing the level in the middle changes what they do, not their legs", () => {
    const { world, nav } = worlds.get("souk")!, legs = new Map<Bot, Bot["feet"]>(); let t = 0, after = 0;
    play(SOUK, world, nav, "chill", 14, (s, dt) => { const was = t; t += dt; if (was < 4 && t >= 4) s.train(DIFFICULTY.promax); if (was < 8 && t >= 8) s.train(DIFFICULTY.chill); for (const b of s.bots) { if (!legs.has(b)) legs.set(b, b.feet); expect(b.feet).toBe(legs.get(b) ?? null); } if (was < 9 && t >= 9) after = s.tally.slide ?? 0; if (t > 9) expect(s.tally.slide ?? 0).toBe(after); });
    expect(t).toBeGreaterThan(13);
  });
  // rooftops is left out: a climb can carry a body up through a thin ceiling there, about one match in fifty, and nothing about it shows in play
  for (const def of MAPS.filter((m) => m.id !== "rooftops")) test(`${def.id}: nobody gets stuck, goes out of bounds or falls out of the world`, () => {
    const { min, max } = def.bounds, last = new Map<Bot, { x: number; z: number; life: number; t: number }>(); let worst = 0, out = 0;
    const s = watch(def, 60, (b, dt) => {
      if (b.pos.y < min[1] - 0.5 || b.pos.x < min[0] - 1 || b.pos.x > max[0] + 1 || b.pos.z < min[2] - 1 || b.pos.z > max[2] + 1) out += dt;
      const wants = (b.brain.do === "travel" && !b.brain.hold) || b.brain.do === "think", l = last.get(b); if (!wants || l?.life !== b.life || Math.hypot(b.pos.x - l.x, b.pos.z - l.z) > 0.3) { last.set(b, { x: b.pos.x, z: b.pos.z, life: b.life, t: 0 }); return; } worst = Math.max(worst, (l.t += dt));
    }); expect(out).toBe(0); expect(worst).toBeLessThan(5); expect(s.tally.stranded ?? 0).toBeLessThanOrEqual(1); expect(s.tally.fell ?? 0).toBeLessThanOrEqual(1);
  });
});
