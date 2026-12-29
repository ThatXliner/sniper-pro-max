import type { Vector3 } from "three";
import { Collision } from "../src/engine/collision";
import type { Bot, Squad } from "../src/game/bots";
import { DIFFICULTY, LEVELS, type Difficulty, type Legs } from "../src/game/config";
import { KINDS } from "../src/game/links";
import { Nav } from "../src/game/nav";
import { buildKit, loadMap } from "../src/world/build";
import type { MapDef } from "../src/world/kit";
import { play } from "../tools/bots";

type Fixture = { map: MapDef; world: Collision; nav: Nav };
type Observer = (bot: Bot, dt: number, time: number) => void;

// Match randomness is local to this worker. Use the same seeds even when jobs finish in a different order.
function seeded<T>(seed: number, run: () => T): T {
  const random = Math.random;
  let next = seed;
  Math.random = () => {
    next = (Math.imul(next, 1664525) + 1013904223) >>> 0;
    return next / 2 ** 32;
  };
  try { return run(); } finally { Math.random = random; }
}

function watch({ map, world, nav }: Fixture, secs: number, each: Observer | undefined, legs: Legs = "classic", level: Difficulty = "promax", seed = 1, afterTick?: (s: Squad, time: number, dt: number) => void) {
  let squad!: Squad;
  let time = 0;
  seeded(seed, () => play(map, world, nav, level, secs, (s, dt) => {
    squad = s;
    s.legs = legs;
    if (each) for (const b of s.bots) if (b.alive) each(b, dt, time);
    afterTick?.(s, time, dt);
    time += dt;
  }));
  return squad;
}

function mapSafety({ bounds: { min, max } }: MapDef) {
  const last = new Map<Bot, { x: number; z: number; life: number; t: number }>();
  const result = { worst: 0, out: 0 };
  const observe: Observer = (b, dt) => {
    if (b.pos.y < min[1] - 0.5 || b.pos.x < min[0] - 1 || b.pos.x > max[0] + 1 || b.pos.z < min[2] - 1 || b.pos.z > max[2] + 1) result.out += dt;
    const wants = (b.brain.do === "travel" && !b.brain.hold) || b.brain.do === "think";
    const previous = last.get(b);
    if (!wants || previous?.life !== b.life || Math.hypot(b.pos.x - previous.x, b.pos.z - previous.z) > 0.3) {
      if (previous) {
        previous.x = b.pos.x;
        previous.z = b.pos.z;
        previous.life = b.life;
        previous.t = 0;
      } else {
        last.set(b, { x: b.pos.x, z: b.pos.z, life: b.life, t: 0 });
      }
    } else {
      result.worst = Math.max(result.worst, previous.t += dt);
    }
  };
  return { result, observe };
}

function classic(fixture: Fixture) {
  const moves = new Set<string>();
  const stamina = new Map<Bot, { p: Vector3; life: number; stamina: number; ground: number; t: number; knocked: boolean; climbed: boolean }>();
  const body = new Map<Bot, { p: Vector3; life: number; mag: number }>();
  const safety = mapSafety(fixture.map);
  const wobble = { still: { sum: 0, n: 0 }, up: { sum: 0, n: 0 }, slid: { sum: 0, n: 0 } };
  let far = 0, rest = 0, up = 0, spent = 0, skip = 0, fired = 0, ran = 0, safetyTally: Squad["tally"] = {};
  let positionMismatch: number | undefined, invalidAim: number | undefined;
  const s = watch(fixture, 90, (b, dt, time) => {
    moves.add(b.move);
    const f = b.feet!;
    const w = stamina.get(b);
    if (!w || w.life !== b.life) {
      stamina.set(b, { p: b.pos.clone(), life: b.life, stamina: f.body.stamina, ground: b.pos.y, t: 0, knocked: false, climbed: false });
    } else {
      rest = Math.max(rest, (f.body.stamina - w.stamina) / dt);
      spent = Math.max(spent, w.stamina - f.body.stamina);
      w.stamina = f.body.stamina;
      if (b.flinch > 0) w.knocked = true;
      // A hop off a climb starts from its new footing.
      if (b.aloft && w.climbed) w.ground = b.pos.y;
      w.climbed = b.move === "mantle";
      if (!b.aloft && !w.climbed) w.ground = b.pos.y;
      else if (b.aloft && !w.knocked) up = Math.max(up, b.pos.y - w.ground);
      // A quarter-second window allows the body to be pushed out of a corner.
      if ((w.t += dt) >= 0.25) {
        if (!w.knocked) far = Math.max(far, Math.hypot(b.pos.x - w.p.x, b.pos.z - w.p.z) / w.t / b.gun.move);
        w.p.copy(b.pos);
        w.t = 0;
        w.knocked = b.flinch > 0;
      }
    }

    if (time >= 60) return;
    const distance = b.pos.distanceTo(f.body.pos);
    if (distance !== 0) positionMismatch ??= distance;
    const previous = body.get(b);
    if (previous?.life === b.life) skip = Math.max(skip, Math.hypot(b.pos.x - previous.p.x, b.pos.z - previous.p.z) - 0.02);
    if (f.heading !== null) {
      ran++;
      if (previous && b.mag < previous.mag) fired++;
      if (!(b.aim < 1)) invalidAim ??= b.aim;
    }
    if (previous) {
      previous.p.copy(b.pos);
      previous.life = b.life;
      previous.mag = b.mag;
    } else {
      body.set(b, { p: b.pos.clone(), life: b.life, mag: b.mag });
    }
    const sample = b.aloft ? wobble.up : b.move === "slide" ? wobble.slid : f.body.speed < 0.5 ? wobble.still : undefined;
    if (sample) {
      sample.sum += f.wobble;
      sample.n++;
    }
    safety.observe(b, dt, time);
  }, "classic", "promax", 1, (squad, time, dt) => {
    if (time < 60 && time + dt >= 60) safetyTally = { ...squad.tally };
  });
  const mean = ({ sum, n }: { sum: number; n: number }) => sum / n;
  return {
    moves, tally: s.tally, far, rest, up, spent, skip, fired, ran, positionMismatch, invalidAim,
    stillWobble: mean(wobble.still), airWobble: mean(wobble.up), slideWobble: mean(wobble.slid),
    safety: { ...safety.result, tally: safetyTally },
  };
}

function flow({ map, world, nav }: Fixture) {
  const enough = Symbol();
  let wall = 0, total = 0;
  try {
    seeded(1, () => play(map, world, nav, "promax", 90, (s, dt) => {
      s.legs = "flow";
      for (const b of s.bots) if (b.alive && b.move === "wall") wall += dt;
      total = wall + (s.tally.double ?? 0);
      // Both counts only increase, so later ticks cannot change the result once it passes.
      if (total > 0.3) throw enough;
    }));
  } catch (error) {
    if (error !== enough) throw error;
  }
  return total;
}

function skill(fixture: Fixture, level: "normal" | "sharp", seed: number) {
  let quick = 0, all = 0, fast = 0;
  const unknown = new Set<string>();
  const s = watch(fixture, 60, (b, dt) => {
    const speed = Math.hypot(b.vel.x, b.vel.z);
    all += dt;
    if (speed > 9) quick += dt;
    if (b.feet?.heading != null) fast = Math.max(fast, speed);
    const k = b.feet?.trick;
    if (k && !b.skill.moves.includes(k)) unknown.add(k);
  }, "flow", level, seed);
  const knows = [...new Set(s.bots.flatMap((b) => b.skill.moves))];
  return { ratio: quick / all, fast, unknown, knows, common: knows.filter((k) => s.bots.every((b) => b.skill.moves.includes(k))), tally: s.tally };
}

function lowLevels({ map, world, nav }: Fixture) {
  const tricks = new Set<string>([...DIFFICULTY.promax.moves, ...KINDS]);
  const samples = [];
  for (const level of LEVELS) {
    if (DIFFICULTY[level].moves.length) continue;
    const moves = new Set<string>();
    let missingFeet = false;
    let tally: Squad["tally"] = {};
    seeded(1, () => play(map, world, nav, level, 15, (s) => {
      s.legs = "flow";
      for (const b of s.bots) {
        if (b.feet === null) missingFeet = true;
        if (b.alive) moves.add(b.move);
      }
      tally = s.tally;
    }));
    const usedTricks = Object.keys(tally).filter((key) => tricks.has(key.replace("missed ", "")));
    samples.push({ level, missingFeet, moves, usedTricks });
  }

  const legs = new Map<Bot, Bot["feet"]>();
  let t = 0, after = 0, changedFeet = false;
  let unexpectedSlides: number | undefined;
  seeded(1, () => play(map, world, nav, "chill", 14, (s, dt) => {
    const was = t;
    t += dt;
    if (was < 4 && t >= 4) s.train(DIFFICULTY.promax);
    if (was < 8 && t >= 8) s.train(DIFFICULTY.chill);
    for (const b of s.bots) {
      if (!legs.has(b)) legs.set(b, b.feet);
      if (b.feet !== (legs.get(b) ?? null)) changedFeet = true;
    }
    if (was < 9 && t >= 9) after = s.tally.slide ?? 0;
    if (t > 9 && (s.tally.slide ?? 0) !== after) unexpectedSlides ??= s.tally.slide ?? 0;
  }));
  return { samples, t, after, changedFeet, unexpectedSlides };
}

function chill(fixture: Fixture, seed: number) {
  const down = new Map<Bot, number>();
  let ground = 0, top = 0, ran = 0;
  watch(fixture, 30, (b, dt) => {
    const speed = Math.hypot(b.vel.x, b.vel.z) / b.gun.move;
    const on = b.move === "ground" && b.flinch === 0 ? (down.get(b) ?? 0) + dt : 0;
    down.set(b, on);
    // a mantle's curve swings over the top quicker than a sprint for a frame or two, but it's the same for anyone with those keys, and over the whole climb it's slower than running
    if (b.move !== "mantle") top = Math.max(top, speed);
    if (on > 1) ground = Math.max(ground, speed);
    if (b.feet!.heading !== null) ran++;
  }, "classic", "chill", seed);
  return { ground, top, ran };
}

const scenarios = {
  classic,
  flow,
  normal: (fixture: Fixture, seed: number) => skill(fixture, "normal", seed),
  sharp: (fixture: Fixture, seed: number) => skill(fixture, "sharp", seed),
  lowLevels,
  chill: (fixture: Fixture) => [1, 2, 3].map((seed) => chill(fixture, seed)),
  canyon: (fixture: Fixture) => watch(fixture, 90, undefined, "classic", "normal").tally.fell ?? 0,
  safety: (fixture: Fixture) => {
    const { result, observe } = mapSafety(fixture.map);
    return { ...result, tally: watch(fixture, 60, observe).tally };
  },
};
export type FootworkScenario = keyof typeof scenarios;
export type FootworkResult<K extends FootworkScenario> = ReturnType<(typeof scenarios)[K]>;
export type FootworkJob = {
  mapId: string;
  scenario: FootworkScenario;
  /** the match's dice, where a scenario takes them */
  seed?: number;
  shared?: { posts: MapDef["posts"]; soup: { pos: Float32Array; surface: Uint8Array; solid: Uint8Array }; nav: ReturnType<Nav["pack"]> };
};

declare const self: Worker;
if (!Bun.isMainThread) {
  self.onmessage = async ({ data }: MessageEvent<FootworkJob>) => {
    const { mapId, scenario, shared, seed = 1 } = data;
    try {
      const def = await loadMap(mapId);
      const map = shared ? { ...def, posts: shared.posts } : def;
      const world = shared ? new Collision(shared.soup) : new Collision(buildKit(map).soup);
      const nav = shared ? Nav.unpack(shared.nav, world) : new Nav(world, map);
      self.postMessage({ result: scenarios[scenario]({ map, world, nav }, seed) });
    } catch (error) {
      self.postMessage({ error: error instanceof Error ? error.stack ?? error.message : String(error) });
    }
  };
  self.postMessage({ ready: true });
}
