import { afterAll, beforeAll, describe, expect, setDefaultTimeout, test } from "bun:test";
import { existsSync, readdirSync, statSync } from "node:fs";
import * as THREE from "three";
import { IR_NAMES } from "../src/engine/space";
import { Collision } from "../src/engine/world";
import { TRIALS, attempt, leaps, linksOf } from "../src/game/links";
import { Nav } from "../src/game/nav";
import { loadMap } from "../src/world/build";
import { CATALOGUE, SIZES } from "../src/world/catalogue";
import { Kit, type MapDef } from "../src/world/kit";
import { lows } from "../tools/headroom";
import { Lettered } from "./lettered";

setDefaultTimeout(60_000);
const v = (p: readonly number[], up = 0) => new THREE.Vector3(p[0], p[1]! + up, p[2]), bytes = (f: string) => (existsSync(f) ? statSync(f).size : 0);
const missing = (files: string[]) => files.filter((f) => !bytes(`public/${f}`));

/** Stairs that already made you duck when this check was written. Take a map out once its stairs are fixed, and never put one in. */
const DUCK: Record<string, number> = { hothouse: 2, staredown: 2, tollroad: 4, rustbelt: 3, offseason: 1, firstlift: 3, bigear: 2, closingdown: 2, crossingguard: 8, curtaincall: 1, overburden: 2, readingroom: 2, stockfish: 3, highwater: 6, spillway: 2 };

// every check of one map shares one copy of it, which is let go before the next is built
for (const { id, size, blurb } of CATALOGUE) describe(id, () => {
  let on: { def: MapDef; kit: Lettered; world: Collision; nav: Nav } | null = null;
  beforeAll(async () => { const def = await loadMap(id), kit = new Lettered(def.build), world = new Collision(kit.soup); on = { def, kit, world, nav: new Nav(world, def) }; });
  afterAll(() => { on = null; });

  test("it's in the catalogue under its own name, with its picture, its light and its sounds", () => {
    const { def } = on!; expect(def.id).toBe(id); expect(SIZES).toContain(size); expect(blurb.length).toBeGreaterThan(20); expect(blurb.length).toBeLessThan(110);
    expect(missing([`ui/map-${id}.webp`, `bake/${id}.json`, `bake/${id}.bin`, `tex/${def.sky.hdr}.hdr`, `audio/music_${def.sound.music}.webm`, `audio/amb_${def.sound.bed}.webm`])).toEqual([]);
    const { open, shut } = def.sound.space; for (const t of [open, shut]) { expect(IR_NAMES).toContain(t.ir); expect(t.wet).toBeGreaterThan(0); expect(t.wet).toBeLessThan(0.7); } expect(shut.wet).toBeGreaterThanOrEqual(open.wet);
  });
  test("sounds come from two to four places inside it, and each has its recording", () => {
    const { ambience: list = [], bounds: { min, max } } = on!.def; expect(list.length).toBeGreaterThanOrEqual(2); expect(list.length).toBeLessThanOrEqual(4); expect(missing(list.map((e) => `audio/place_${e.cue}.webm`))).toEqual([]);
    for (const e of list) { expect(e.radius).toBeGreaterThan(0); expect(e.gain).toBeGreaterThan(0); expect(e.gain).toBeLessThanOrEqual(1); for (let a = 0; a < 3; a++) { expect(e.at[a]!).toBeGreaterThanOrEqual(min[a]! - 1); expect(e.at[a]!).toBeLessThanOrEqual(max[a]! + 1); } }
  });
  test("every face points the way its normals say", () => {
    const per: Record<string, number> = {};
    for (const [surface, b] of on!.kit.batches) { if (surface === "cloth") continue; for (let i = 0; i < b.idx.length; i += 3) {
      const [a, c, d] = [b.idx[i]! * 3, b.idx[i + 1]! * 3, b.idx[i + 2]! * 3], u = [0, 1, 2].map((k) => b.pos[c + k]! - b.pos[a + k]!), w = [0, 1, 2].map((k) => b.pos[d + k]! - b.pos[a + k]!);
      const n = [u[1]! * w[2]! - u[2]! * w[1]!, u[2]! * w[0]! - u[0]! * w[2]!, u[0]! * w[1]! - u[1]! * w[0]!]; if (Math.hypot(...n) < 1e-7) continue;
      if (n[0]! * b.nor[a]! + n[1]! * b.nor[a + 1]! + n[2]! * b.nor[a + 2]! < 0) per[surface] = (per[surface] ?? 0) + 1;
    } }
    expect(per).toEqual({});
  });
  test(`you can walk every stair standing up. If not, run \`bun tools/headroom.ts ${id}\``, () => { expect(lows(on!.kit, on!.world).filter((l) => l.far > 0.25).length).toBeLessThanOrEqual(DUCK[id] ?? 0); });
  test("every sign reads left to right, on both halves", () => { expect(on!.kit.unreadable()).toEqual([]); });
  test("bots can walk to every fighting spot, spawn and lane point, and see somebody from nearly all of them", () => {
    const { def, world, nav } = on!, off = (p: number[]) => { const q = v(p), i = nav.nearest(q); return i < 0 ? 99 : Math.hypot(nav.x[i]! - q.x, nav.y[i]! - q.y, nav.z[i]! - q.z); };
    const lost = [...def.posts.flatMap((p) => [p.cover, p.peek]), ...def.spawns.flat(), ...def.lanes.flat()].filter((p) => off(p) > 1.1).map((p) => p.map((x) => +x.toFixed(1)).join(",")); expect(lost).toEqual([]);
    const peeks = def.posts.map((p) => v(p.peek, 1.5)), blind = peeks.filter((a) => !peeks.some((b) => a !== b && a.distanceTo(b) > 12 && world.clear(a, b))); expect(blind.length / peeks.length).toBeLessThan(0.08);
  });
  test(`the ways round it that can't be walked still come off, however you get there. If not, run \`bun tools/links.ts ${id}\``, () => {
    const { def, world, nav } = on!, links = linksOf(def, nav); expect(links.length).toBeGreaterThan(20);
    const some = links.filter((_, i) => i % Math.ceil(links.length / 25) === 0), missed = some.filter((l) => !TRIALS.every((t) => attempt(world, l, l.kind === "double" ? { ...t, flow: true } : t).ok)); expect(missed.length).toBeLessThanOrEqual(1);
    // nowhere they can jump into is somewhere they can't leave
    const { from, open } = leaps(nav, links), out = new Map<number, Set<number>>(); for (const [a, to] of from) for (const { to: b } of to) { const r = nav.region[a]!; out.set(r, (out.get(r) ?? new Set()).add(nav.region[b]!)); }
    for (const r of open) { const seen = new Set([r]), q = [r]; for (let i = q.pop(); i !== undefined; i = q.pop()) for (const n of out.get(i) ?? []) if (!seen.has(n)) { seen.add(n); q.push(n); } expect(seen.has(nav.main)).toBe(true); }
  });
});

test("no two maps share an id or a name", () => { for (const k of ["id", "name"] as const) expect(new Set(CATALOGUE.map((m) => m[k])).size).toBe(CATALOGUE.length); });
test("a map is only fetched once, and one that doesn't exist says so", async () => { expect(loadMap("souk")).toBe(loadMap("souk")); await expect(loadMap("atlantis")).rejects.toThrow("atlantis"); });
test("every recording of a place is used somewhere", async () => {
  const used = new Set((await Promise.all(CATALOGUE.map((m) => loadMap(m.id)))).flatMap((d) => d.ambience ?? []).map((e) => e.cue)), files = readdirSync("public/audio").filter((f) => f.startsWith("place_"));
  expect(files.map((f) => f.slice(6, -5)).filter((f) => !used.has(f))).toEqual([]); for (const f of files) expect(bytes(`public/audio/${f}`)).toBeLessThan(400 * 1024);
});
test("a wall behind a run of railings is still a wall", () => { const k = new Kit(); for (let i = 1; i < 9; i++) k.clip(-2, 2, -2, 2, -i - 0.1, -i); k.slab("concrete", -9, 9, -9, 9, -11, -10); expect(new Collision(k.soup).cast(new THREE.Vector3(), new THREE.Vector3(0, 0, -1), 50)!.distance).toBeCloseTo(10, 3); });
