import assert from "node:assert/strict";
import { once } from "node:events";
import { availableParallelism } from "node:os";
import { isMainThread, parentPort, Worker } from "node:worker_threads";
import { packed, raised } from "../src/engine/raise";
import { shoreOf } from "../src/engine/shore";
import { buildKit, loadMap, stamp } from "../src/world/build";
import { CATALOGUE, SIZES } from "../src/world/catalogue";
import { lightsOf } from "../src/world/lights";

function same(what: string, actual: ArrayLike<number>, expected: ArrayLike<number>, float32 = false) {
  assert.equal(actual.length, expected.length, `${what} length`);
  let i = 0;
  if (float32) {
    while (i < expected.length && Object.is(actual[i], Math.fround(expected[i]!))) i++;
  } else {
    while (i < expected.length && Object.is(actual[i], expected[i])) i++;
  }
  assert.equal(i, expected.length, `${what} differs at index ${i}`);
}

const fields = (def: object) => Object.fromEntries(Object.entries(def).map(([key, value]) => [key, JSON.stringify(value)]));

async function checkMap(id: string) {
  const def = await loadMap(id);
  const before = fields(def);
  const { made, owned } = packed(raised(def));
  const got = structuredClone(made, { transfer: owned });
  const kit = buildKit(def);

  assert.deepEqual([...got.batches.keys()], [...kit.batches.keys()]);
  for (const [surface, batch] of kit.batches) {
    const transferred = got.batches.get(surface)!;
    for (const key of ["pos", "nor", "uv", "col"] as const) {
      same(`${surface} ${key}`, transferred[key], batch[key], true);
    }
    same(`${surface} idx`, transferred.idx, batch.idx);
    for (const key of ["fade", "free"] as const) {
      assert.equal(!!transferred[key], !!batch[key], `${surface} ${key} presence`);
      if (batch[key]) same(`${surface} ${key}`, transferred[key]!, batch[key], true);
    }
  }
  for (const key of ["pos", "surface", "solid"] as const) same(`soup ${key}`, got.soup[key], kit.soup[key]);

  assert.equal(got.stamp, stamp(kit));
  assert.ok(Bun.deepEquals(
    [got.props, got.bells, got.hung, got.works, got.panes],
    [kit.props, kit.bells, kit.hung, kit.works, kit.panes],
  ));
  assert.ok(Bun.deepEquals(got.lights, lightsOf(kit.batches, kit.hung.map((h) => h.drawn.body))));

  // Building a map fills in some of its plan, and the page only gets what's sent along.
  const after = fields(def);
  assert.deepEqual(Object.keys(after).filter((key) => after[key] !== before[key] && !(key in got.filled)), []);
  assert.deepEqual(fields(got.filled), fields({ posts: def.posts, lanes: def.lanes, spawns: def.spawns }));
  if (got.shore) assert.equal(shoreOf(got.shore).map.image.data!.length, got.shore.W * got.shore.H * 2);
}

if (isMainThread) {
  const { afterAll, test } = await import("bun:test");
  const workers = new Set<Worker>();
  // Each worker holds one map's geometry while it checks the transfer.
  const limit = Math.min(8, availableParallelism());
  const idle: Worker[] = [];
  const waiting: ((worker: Worker) => void)[] = [];

  async function acquire() {
    const worker = idle.pop();
    if (worker) return worker;
    if (workers.size < limit) return startWorker();
    return new Promise<Worker>((resolve) => waiting.push(resolve));
  }

  function startWorker() {
    const worker = new Worker(new URL(import.meta.url));
    workers.add(worker);
    return worker;
  }

  afterAll(() => Promise.all([...workers].map((worker) => worker.terminate())));

  // Start the biggest maps first so they can build while smaller checks finish.
  const maps = [...CATALOGUE].sort((a, b) => SIZES.indexOf(b.size) - SIZES.indexOf(a.size));
  for (const { id } of maps) {
    test.concurrent(`${id} comes over from the other thread as it was built`, async () => {
      const worker = await acquire();
      const exit = new AbortController();
      const onExit = (code: number) => exit.abort(new Error(`Raise worker exited with code ${code}`));
      worker.once("exit", onExit);
      let response: string | null;
      try {
        const reply = once(worker, "message", { signal: exit.signal });
        worker.postMessage(id);
        [response] = await reply as [string | null];
      } catch (error) {
        // A failed worker can't take the next map.
        workers.delete(worker);
        void worker.terminate();
        waiting.shift()?.(startWorker());
        throw exit.signal.reason ?? error;
      } finally {
        worker.off("exit", onExit);
      }
      const next = waiting.shift();
      if (next) next(worker);
      else idle.push(worker);
      if (response !== null) throw new Error(response);
    }, 120_000);
  }
} else {
  const port = parentPort!;
  port.on("message", async (id: string) => {
    try {
      await checkMap(id);
      port.postMessage(null);
    } catch (error) {
      port.postMessage(error instanceof Error ? error.stack ?? error.message : String(error));
    }
  });
}
