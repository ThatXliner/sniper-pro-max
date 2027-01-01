import { describe, expect, test } from "bun:test";
import { existsSync, readdirSync } from "node:fs";
import { Audio } from "../src/engine/audio";
import type { Dealer } from "../src/engine/deck";
import { POOLS, Shuffle } from "../src/engine/music";
import sources from "../tools/audio/music.json";

/** A random that's the same every run. */
const seeded = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

describe("music shuffle", () => {
  test("plays every track once per bag and keeps two tracks between repeats when the pool allows", () => {
    for (const size of [2, 3, 4, 5, 6, 7, 8]) for (let seed = 1; seed < 40; seed++) {
      const deal = new Shuffle(size, seeded(seed)), picks = Array.from({ length: size * 12 }, () => deal.next());
      for (let i = 1; i < picks.length; i++) expect(picks[i]).not.toBe(picks[i - 1]);
      if (size >= 3) for (let i = 2; i < picks.length; i++) expect(picks[i]).not.toBe(picks[i - 2]);
      for (let run = 0; run < picks.length; run += size) expect(new Set(picks.slice(run, run + size)).size).toBe(size);
    }
  });
  test("a pool of one keeps playing its track", () => {
    const deal = new Shuffle(1); expect([deal.next(), deal.next(), deal.next()]).toEqual([0, 0, 0]);
  });
  test("doesn't play the pool in the same order every time", () => {
    const orders = new Set(Array.from({ length: 20 }, (_, seed) => { const deal = new Shuffle(4, seeded(seed + 1)); return [deal.next(), deal.next(), deal.next(), deal.next()].join(); }));
    expect(orders.size).toBeGreaterThan(3);
  });
  test("menu launches finish the same bag and keep two tracks between repeats", () => {
    const storage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
    const saved = new Map<string, string>();
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true,
      value: { getItem: (key: string) => saved.get(key) ?? null, setItem: (key: string, value: string) => saved.set(key, value) },
    });
    const random = Math.random;
    let roll = 0.99;
    Math.random = () => roll;
    try {
      const launch = () => {
        let opening: string | undefined;
        const audio: Audio = Object.assign(Object.create(Audio.prototype), {
          wanted: {}, mine: { active: false }, deck: { serve: (d: Dealer) => { opening = d.next()?.key; } },
        });
        audio.playMusic("menu");
        return opening;
      };
      const names = POOLS.menu.map((t) => t.name).sort();
      const first = names.map(launch);
      // The old refill would open with the second-to-last track from the first bag.
      roll = 0.2;
      const second = names.map(launch);
      expect([...first].sort()).toEqual(names);
      expect([...second].sort()).toEqual(names);
      const picks = [...first, ...second];
      for (let i = 2; i < picks.length; i++) expect(new Set(picks.slice(i - 2, i + 1)).size).toBe(3);
    } finally {
      Math.random = random;
      if (storage) Object.defineProperty(globalThis, "localStorage", storage);
      else Reflect.deleteProperty(globalThis, "localStorage");
    }
  });
});

describe("music pools", () => {
  const pools = Object.values(POOLS), names = new Set(pools.flat().map((t) => t.name));
  test("every place has a few tracks to shuffle through, none listed twice", () => {
    // the armory's counter is a short stop, and one track is its sound
    for (const [id, pool] of Object.entries(POOLS)) { expect(pool.length).toBeGreaterThanOrEqual(id === "armory" ? 1 : 3); expect(new Set(pool.map((t) => t.name)).size).toBe(pool.length); }
  });
  test("every track has its file and a pinned, credited source, and every music file is played somewhere", () => {
    for (const name of names) { expect(existsSync(`public/audio/${name}.webm`)).toBe(true); expect(name in sources).toBe(true); }
    for (const [name, s] of Object.entries(sources)) { expect(names.has(name)).toBe(true); expect(s.sha256).toMatch(/^[0-9a-f]{64}$/); expect(s.license).toMatch(/^(CC BY [\d.]+|CC0 1\.0|Public domain)$/); expect(s.author.length).toBeGreaterThan(0); }
    for (const f of readdirSync("public/audio").filter((f) => f.startsWith("music_"))) expect(names.has(f.replace(/\.webm$/, ""))).toBe(true);
  });
});
