import { beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { once } from "node:events";
import { existsSync, readdirSync, statSync } from "node:fs";
import { availableParallelism } from "node:os";
import { isMainThread, parentPort, Worker } from "node:worker_threads";
import * as THREE from "three";
import type { Action, Input } from "../src/engine/input";
import { IR_NAMES } from "../src/engine/space";
import { Collision } from "../src/engine/world";
import { TRIALS, attempt, leaps, linksOf } from "../src/game/links";
import { Nav } from "../src/game/nav";
import { Player } from "../src/game/player";
import { loadMap } from "../src/world/build";
import { CATALOGUE, SIZES, type Card } from "../src/world/catalogue";
import { Kit, type MapDef } from "../src/world/kit";
import { lows } from "../tools/headroom";
import { Lettered } from "./lettered";

const v = (p: readonly number[], up = 0) => new THREE.Vector3(p[0], p[1]! + up, p[2]), bytes = (f: string) => (existsSync(f) ? statSync(f).size : 0);
const missing = (files: string[]) => files.filter((f) => !bytes(`public/${f}`));

/** Stairs that already made you duck when this check was written. Take a map out once its stairs are fixed, and never put one in. */
const DUCK: Record<string, number> = {};

type MapFixture = { def: MapDef; kit: Lettered; world: Collision; nav: Nav };
type MapCheck = (fixture: MapFixture) => void;

function mapChecks({ id, size, blurb }: Card): [string, MapCheck][] {
  return [
    ["it's in the catalogue under its own name, with its picture, its light and its sounds", (on) => {
      const { def } = on; expect(def.id).toBe(id); expect(SIZES).toContain(size); expect(blurb.length).toBeGreaterThan(20); expect(blurb.length).toBeLessThan(110);
      expect(missing([`ui/map-${id}.webp`, `bake/${id}.json`, `bake/${id}.bin`, `tex/${def.sky.hdr}.bin`, `audio/music_${def.sound.music}.webm`, `audio/amb_${def.sound.bed}.webm`])).toEqual([]);
      const { open, shut } = def.sound.space; expect(IR_NAMES).toContain(open.ir); for (const wet of [open.wet, shut]) { expect(wet).toBeGreaterThan(0); expect(wet).toBeLessThan(0.7); } expect(shut).toBeGreaterThanOrEqual(open.wet);
    }],
    ["sounds come from two to four places inside it, and each has its recording", (on) => {
      const { ambience: list = [], bounds: { min, max } } = on.def; expect(list.length).toBeGreaterThanOrEqual(2); expect(list.length).toBeLessThanOrEqual(4); expect(missing(list.map((e) => `audio/place_${e.cue}.webm`))).toEqual([]);
      for (const e of list) { expect(e.radius).toBeGreaterThan(0); expect(e.gain).toBeGreaterThan(0); expect(e.gain).toBeLessThanOrEqual(1); for (let a = 0; a < 3; a++) { expect(e.at[a]!).toBeGreaterThanOrEqual(min[a]! - 1); expect(e.at[a]!).toBeLessThanOrEqual(max[a]! + 1); } }
    }],
    ["every face points the way its normals say", (on) => {
      const per: Record<string, number> = {};
      for (const [surface, b] of on.kit.batches) { if (surface === "cloth") continue; for (let i = 0; i < b.idx.length; i += 3) {
        const a = b.idx[i]! * 3, c = b.idx[i + 1]! * 3, d = b.idx[i + 2]! * 3;
        const ux = b.pos[c]! - b.pos[a]!, uy = b.pos[c + 1]! - b.pos[a + 1]!, uz = b.pos[c + 2]! - b.pos[a + 2]!;
        const wx = b.pos[d]! - b.pos[a]!, wy = b.pos[d + 1]! - b.pos[a + 1]!, wz = b.pos[d + 2]! - b.pos[a + 2]!;
        const x = uy * wz - uz * wy, y = uz * wx - ux * wz, z = ux * wy - uy * wx;
        if (x * b.nor[a]! + y * b.nor[a + 1]! + z * b.nor[a + 2]! < 0 && Math.hypot(x, y, z) >= 1e-7) per[surface] = (per[surface] ?? 0) + 1;
      } }
      expect(per).toEqual({});
    }],
    [`you can walk every stair standing up. If not, run \`bun tools/headroom.ts ${id}\``, (on) => { expect(lows(on.kit, on.world).filter((l) => l.far > 0.25).length).toBeLessThanOrEqual(DUCK[id] ?? 0); }],
    ["every sign reads left to right, on both halves", (on) => { expect(on.kit.unreadable()).toEqual([]); }],
    ["bots can walk to every fighting spot, spawn and lane point, and see somebody from nearly all of them", (on) => {
      const { def, world, nav } = on, off = (p: number[]) => { const q = v(p), i = nav.nearest(q); return i < 0 ? 99 : Math.hypot(nav.x[i]! - q.x, nav.y[i]! - q.y, nav.z[i]! - q.z); };
      const lost = [...def.posts.flatMap((p) => [p.cover, p.peek]), ...def.spawns.flat(), ...def.lanes.flat()].filter((p) => off(p) > 1.1).map((p) => p.map((x) => +x.toFixed(1)).join(",")); expect(lost).toEqual([]);
      const peeks = def.posts.map((p) => v(p.peek, 1.5)), blind = peeks.filter((a) => !peeks.some((b) => a !== b && a.distanceTo(b) > 12 && world.clear(a, b))); expect(blind.length / peeks.length).toBeLessThan(0.08);
    }],
    ["wherever you come back to life, you can walk away", (on) => {
      const { def, world, nav } = on, down = new Set<Action>(["forward", "sprint"]), pad = { down, take: () => false, axis: (n: Action, q: Action) => (down.has(q) ? 1 : 0) - (down.has(n) ? 1 : 0) } as unknown as Input;
      /** How far from `at` a run gets you in a second, whichever way goes furthest. */
      const away = (at: THREE.Vector3) => { let far = 0; for (let way = 0; way < 8 && far < 2; way++) { const p = new Player(world); p.spawn(at.clone().setY(at.y + 0.05), (way * Math.PI) / 4); for (let i = 0; i < 60 && far < 2; i++) { p.update(1 / 60, pad, 0, 1); far = Math.max(far, Math.hypot(p.pos.x - at.x, p.pos.z - at.z)); } } return far; };
      const stuck = [...def.spawns.flat(), ...def.posts.map((p) => p.cover)].filter((p) => away(nav.footing(v(p))) < 2).map((p) => p.map((x) => +x.toFixed(1)).join(",")); expect(stuck).toEqual([]);
    }],
    [`the ways round it that can't be walked still come off, however you get there. If not, run \`bun tools/links.ts ${id}\``, (on) => {
      const { def, world, nav } = on, links = linksOf(def, nav); expect(links.length).toBeGreaterThan(20);
      const some = links.filter((_, i) => i % Math.ceil(links.length / 25) === 0), missed = some.filter((l) => !TRIALS.every((t) => attempt(world, l, { ...t, flow: l.kind === "double" || t.flow }).ok)); expect(missed.length).toBeLessThanOrEqual(1);
      // Follow jumps backwards once to find every region that can get back to the main one.
      const { from, open } = leaps(nav, links), incoming = new Map<number, Set<number>>();
      for (const [a, destinations] of from) for (const { to: b } of destinations) {
        const region = nav.region[b]!;
        let sources = incoming.get(region);
        if (!sources) incoming.set(region, sources = new Set());
        sources.add(nav.region[a]!);
      }
      const canReturn = new Set([nav.main]), queue = [nav.main];
      for (const region of queue) for (const source of incoming.get(region) ?? []) {
        if (canReturn.has(source)) continue;
        canReturn.add(source);
        queue.push(source);
      }
      for (const region of open) expect(canReturn.has(region)).toBe(true);
    }],
  ];
}

type MapResult = { failures: Record<string, string>; setupError?: string };

function errorText(error: unknown): string {
  return error instanceof Error ? error.stack ?? error.message : String(error);
}

async function checkMap(card: Card): Promise<MapResult> {
  const failures: Record<string, string> = {};
  try {
    const def = await loadMap(card.id);
    const kit = new Lettered(def.build);
    const world = new Collision(kit.soup);
    const fixture = { def, kit, world, nav: new Nav(world, def) };
    for (const [name, check] of mapChecks(card)) {
      try { check(fixture); } catch (error) { failures[name] = errorText(error); }
    }
  } catch (error) {
    return { failures, setupError: errorText(error) };
  }
  return { failures };
}

if (!isMainThread) {
  const port = parentPort!;
  port.on("message", async (id: string) => {
    const card = CATALOGUE.find((map) => map.id === id)!;
    port.postMessage(await checkMap(card));
  });
} else {
  setDefaultTimeout(60_000);

  const results = new Map<string, MapResult>();
  beforeAll(async () => {
    // Start with the biggest maps so a single slow Nav build doesn't hold up the rest.
    const queue = [...CATALOGUE].sort((a, b) => SIZES.indexOf(b.size) - SIZES.indexOf(a.size));
    const count = Math.min(CATALOGUE.length, availableParallelism(), 10);
    await Promise.all(Array.from({ length: count }, async () => {
      const worker = new Worker(new URL(import.meta.url));
      try {
        for (let card = queue.shift(); card; card = queue.shift()) {
          const { id } = card;
          const reply = once(worker, "message");
          worker.postMessage(id);
          const [result] = (await reply) as [MapResult];
          results.set(id, result);
        }
      } finally {
        await worker.terminate();
      }
    }));
  }, 120_000);

  for (const card of CATALOGUE) describe(card.id, () => {
    for (const [name] of mapChecks(card)) test(name, () => {
      const result = results.get(card.id)!;
      const failure = result.setupError ?? result.failures[name];
      if (failure !== undefined) throw new Error(failure);
    });
  });

  test("no two maps share an id or a name", () => { for (const k of ["id", "name"] as const) expect(new Set(CATALOGUE.map((m) => m[k])).size).toBe(CATALOGUE.length); });
  test("a map is only fetched once, and one that doesn't exist says so", async () => { expect(loadMap("souk")).toBe(loadMap("souk")); await expect(loadMap("atlantis")).rejects.toThrow("atlantis"); });
  test("every recording of a place is used somewhere", async () => {
    const used = new Set((await Promise.all(CATALOGUE.map((m) => loadMap(m.id)))).flatMap((d) => d.ambience ?? []).map((e) => e.cue)), files = readdirSync("public/audio").filter((f) => f.startsWith("place_"));
    expect(files.map((f) => f.slice(6, -5)).filter((f) => !used.has(f))).toEqual([]); for (const f of files) expect(bytes(`public/audio/${f}`)).toBeLessThan(400 * 1024);
  });
  test("a wall behind a run of railings is still a wall", () => { const k = new Kit(); for (let i = 1; i < 9; i++) k.clip(-2, 2, -2, 2, -i - 0.1, -i); k.slab("concrete", -9, 9, -9, 9, -11, -10); expect(new Collision(k.soup).cast(new THREE.Vector3(), new THREE.Vector3(0, 0, -1), 50)!.distance).toBeCloseTo(10, 3); });
}
