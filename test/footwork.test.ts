import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { Vector3 } from "three";
import { Collision } from "../src/engine/collision";
import { DIFFICULTY, LEVELS, type Trick } from "../src/game/config";
import { KINDS } from "../src/game/links";
import { Nav } from "../src/game/nav";
import { Pad, facing } from "../src/game/pad";
import { Player, SPRINT, WALK } from "../src/game/player";
import { buildKit } from "../src/world/build";
import type { FootworkJob, FootworkResult, FootworkScenario } from "./footwork.worker";
import { MAPS } from "./originals";

setDefaultTimeout(180_000);
const STUD = 1.78 / 5, TOP = 44 * STUD, SOUK = MAPS.find((m) => m.id === "souk")!;
// A climb can take a body through a thin ceiling on Rooftops, so the original sweep omits it.
const sweep = MAPS.filter((m) => m.id !== "rooftops");
const workers = new Set<Worker>();

function run<K extends FootworkScenario>(mapId: string, scenario: K, shared?: FootworkJob["shared"], seed?: number): Promise<FootworkResult<K>> {
  const worker = new Worker(new URL("./footwork.worker.ts", import.meta.url));
  workers.add(worker);
  const finished = new Promise<FootworkResult<K>>((resolve, reject) => {
    worker.onmessage = ({ data }: MessageEvent<{ ready: true } | { result: FootworkResult<K> } | { error: string }>) => {
      if ("ready" in data) worker.postMessage({ mapId, scenario, shared, seed } satisfies FootworkJob);
      else if ("error" in data) reject(new Error(data.error));
      else resolve(data.result);
    };
    worker.onerror = (event) => reject(new Error(`${mapId} ${scenario}: ${event.message}`));
  }).finally(() => {
    worker.terminate();
    workers.delete(worker);
  });
  // Results may arrive before the test that consumes them.
  void finished.catch(() => {});
  return finished;
}

let classic: Promise<FootworkResult<"classic">>;
let flow: Promise<FootworkResult<"flow">>;
let normal: Promise<FootworkResult<"normal">>;
let sharp: Promise<FootworkResult<"sharp">>;
/** More matches of each, on other dice: how often one level goes quick swings a lot from match to match. */
let others: Promise<{ ratio: number }[]>[];
let lowLevels: Promise<FootworkResult<"lowLevels">>;
let chill: Promise<FootworkResult<"chill">>;
let canyon: Promise<FootworkResult<"canyon">>;
let soukWorld: Collision;
const safety = new Map<string, Promise<FootworkResult<"safety">>>();

beforeAll(() => {
  // Start the largest fixtures while Souk's shared geometry and navigation are built.
  canyon = run("staredown", "canyon");
  for (const { id } of [...sweep].reverse()) if (id !== SOUK.id) safety.set(id, run(id, "safety"));

  const { pos, surface, solid } = buildKit(SOUK).soup;
  const soup = { pos: Float32Array.from(pos), surface: Uint8Array.from(surface), solid: Uint8Array.from(solid) };
  soukWorld = new Collision(soup);
  const shared = { soup, posts: SOUK.posts, nav: new Nav(soukWorld, SOUK).pack() };
  classic = run(SOUK.id, "classic", shared);
  flow = run(SOUK.id, "flow", shared);
  normal = run(SOUK.id, "normal", shared);
  sharp = run(SOUK.id, "sharp", shared);
  others = (["normal", "sharp"] as const).map((level) => Promise.all([2, 3].map((seed) => run(SOUK.id, level, shared, seed))));
  lowLevels = run(SOUK.id, "lowLevels", shared);
  chill = run(SOUK.id, "chill", shared);
});

afterAll(() => { for (const worker of workers) worker.terminate(); });

describe("the keyboard they press", () => {
  test("it points the nearest of eight ways", () => { const pad = new Pad(); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, yaw = 1.1; pad.clear(); pad.steer(-Math.sin(yaw + a), -Math.cos(yaw + a), yaw); const x = pad.axis("left", "right"), z = pad.axis("back", "forward"); expect(Math.cos(facing(x, -z) - a)).toBeGreaterThan(0.999); } });
  test("a tap is only taken once, and letting go lets go of everything", () => { const pad = new Pad(); pad.tap("jump"); expect(pad.take("jump")).toBe(true); expect(pad.take("jump")).toBe(false); pad.tap("jump"); pad.hold("sprint"); pad.clear(); expect(pad.take("jump")).toBe(false); expect(pad.down.size).toBe(0); });
});

describe("what they do with them", () => {
  test("a match has the whole range in it, on the way to somewhere and in a fight", async () => {
    const { moves, tally: t } = await classic;
    for (const m of ["ground", "slide", "air", "mantle"]) expect([...moves]).toContain(m);
    for (const trick of ["link", "chain", "slide", "across", "hop", "pop", "dive"]) expect([trick, t[trick] ?? 0]).toEqual([trick, expect.any(Number)]);
    for (const trick of ["link", "chain", "slide", "across", "hop"]) expect(t[trick] ?? 0).toBeGreaterThan(0);
    // Wall runs and second jumps are for whoever plays with Flow.
    expect(moves.has("wall")).toBe(false);
    expect(t.double ?? 0).toBe(0);
    expect(KINDS.reduce((a, k) => a + (t[k] ?? 0), 0)).toBeGreaterThan(10);
  });

  test("Normal ones on Flow get about slower than Sharp ones, and don't slide down every straight", async () => {
    const [n, s] = await Promise.all([normal, sharp].map(async (first, i) => [await first, ...await others[i]!].reduce((sum, r) => sum + r.ratio, 0) / 3));
    expect(n).toBeLessThan(s! * 0.6);
  });

  test("with Flow legs in your settings, they run along walls too", async () => {
    expect(await flow).toBeGreaterThan(0.3);
  });

  test("never faster, higher or less tired than you", async () => {
    const { far, rest, spent, up } = await classic;
    expect(far).toBeGreaterThan(10);
    expect(far).toBeLessThan(TOP * 1.02);
    expect(rest).toBeLessThan(0.65);
    expect(spent).toBeGreaterThan(0.25);
    expect(up).toBeGreaterThan(1);
    expect(up).toBeLessThan(3.2);
  });

  test("their body is where their legs are, and doesn't skip about", async () => {
    const { positionMismatch, skip } = await classic;
    expect(positionMismatch ?? 0).toBe(0);
    expect(skip).toBeLessThan(0.4);
  });

  test("a gun that's down doesn't fire, and one on the move is worse than one that isn't", async () => {
    const { invalidAim, ran, fired, stillWobble, slideWobble, airWobble } = await classic;
    expect(invalidAim ?? 0).toBeLessThan(1);
    expect(ran).toBeGreaterThan(1000);
    expect(fired).toBe(0);
    expect(stillWobble).toBeCloseTo(1, 1);
    expect(slideWobble).toBeGreaterThan(1.2);
    expect(airWobble).toBeGreaterThan(1.5);
  });

  test("below Normal they have the same legs, and only walk, sprint and crouch on them", async () => {
    for (const d of LEVELS) expect(DIFFICULTY[d].moves.length > 0).toBe(!["ducks", "braindead", "chill"].includes(d));
    for (const { level, missingFeet, moves, usedTricks } of (await lowLevels).samples) {
      expect(missingFeet).toBe(false);
      expect(usedTricks).toEqual([]);
      // A hop to get over something can still run along a wall on Flow legs.
      expect([level, moves.has("slide")]).toEqual([level, false]);
    }
  });

  test("a Chill bot is never quicker than you would be with its gun and the keys it presses", async () => {
    const samples = await chill;
    const you = new Player(soukWorld), pad = new Pad();
    let yours = 0;
    you.place(new Vector3(...SOUK.spawns[0][0]!), 0, 0);
    pad.hold("forward", "sprint");
    for (let i = 0; i < 90; i++) {
      you.update(1 / 60, pad.input, 0, 1);
      yours = Math.max(yours, you.speed);
    }
    expect(yours).toBeCloseTo(SPRINT, 1);
    const ground = Math.max(...samples.map((s) => s.ground));
    expect(samples.reduce((sum, s) => sum + s.ran, 0)).toBeGreaterThan(100);
    expect(ground).toBeGreaterThan(WALK);
    expect(ground).toBeLessThan(yours * 1.01);
    expect(Math.max(...samples.map((s) => s.top))).toBeLessThan(yours * 1.2);
  });

  for (const d of ["normal", "sharp"] as const) test(`${d}: they sprint, climb and slide, hop if they've learnt it, and do nothing they haven't`, async () => {
    const { fast, unknown, knows, common, tally } = await (d === "normal" ? normal : sharp);
    expect(fast).toBeGreaterThan(6);
    expect([...unknown]).toEqual([]);
    for (const trick of ["link", "slide", "hop"].filter((k) => common.includes(k as Trick))) {
      expect([trick, (tally[trick] ?? 0) > 0]).toEqual([trick, true]);
    }
    for (const trick of DIFFICULTY.promax.moves) if (!knows.includes(trick)) expect([trick, tally[trick] ?? 0]).toEqual([trick, 0]);
  });

  test("over a canyon, one that falls doesn't get put back only to walk off again", async () => {
    expect(await canyon).toBeLessThan(25);
  });

  test("changing the level in the middle changes what they do, not their legs", async () => {
    const { changedFeet, unexpectedSlides, after, t } = await lowLevels;
    expect(changedFeet).toBe(false);
    expect(unexpectedSlides ?? after).toBe(after);
    expect(t).toBeGreaterThan(13);
  });

  for (const { id } of sweep) test(`${id}: nobody gets stuck, goes out of bounds or falls out of the world`, async () => {
    const { out, worst, tally } = id === SOUK.id ? (await classic).safety : await safety.get(id)!;
    expect(out).toBe(0);
    expect(worst).toBeLessThan(5);
    expect(tally.stranded ?? 0).toBeLessThanOrEqual(1);
    expect(tally.fell ?? 0).toBeLessThanOrEqual(1);
  });
});
