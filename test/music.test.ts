import { describe, expect, test } from "bun:test";
import { existsSync, readdirSync } from "node:fs";
import { Audio } from "../src/engine/audio";
import { Deck, type Dealer } from "../src/engine/deck";
import { libraryMarsChance, LIBRARY_MARS, playsDramaticMusic, poolFor, POOLS, SCORES, Shuffle } from "../src/engine/music";
import { cardOf } from "../src/world/catalogue";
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
  test("regular matches keep enough tracks to shuffle and can play the downloaded track", () => {
    for (const id of Object.keys(SCORES) as (keyof typeof SCORES)[]) {
      expect(poolFor(id).length).toBeGreaterThanOrEqual(3);
      expect(poolFor(id)).toContain(SCORES[id][0]!);
    }
  });
  test("the library, opera house and abbey have their own classical rotations", async () => {
    for (const [map, classical] of [["readingroom", "prelude_in_c"], ["curtaincall", "goldberg_aria"], ["evensong", "moonlight"]] as const) {
      const { default: plan } = await cardOf(map)!.load();
      expect(plan.sound.music).toBe(map);
      expect(poolFor(plan.sound.music).map((t) => t.name)).toContain(`music_${classical}`);
    }
  });
  test("Scriabin's early étude is exclusive to Evensong", () => {
    const etude = "music_scriabin_etude_2_1";
    const scores = Object.entries(POOLS).filter(([, score]) => score.some((t) => t.name === etude));
    expect(scores.map(([id]) => id)).toEqual(["evensong"]);
  });
  test("Mars can play on Sweaty or darker maps, and only Big Ear plays Symmetry", async () => {
    const { default: castle } = await cardOf("drawbridge")!.load();
    const tracks = (id: keyof typeof POOLS, dramatic: boolean) => poolFor(id, dramatic).map((t) => t.name);
    expect(tracks("readingroom", true)).not.toContain("music_mars");
    expect(tracks("quarry", playsDramaticMusic("quarry", "normal"))).not.toContain("music_mars");
    expect(tracks("quarry", playsDramaticMusic("quarry", "sharp"))).not.toContain("music_mars");
    for (const level of ["sweaty", "promax"] as const) expect(tracks("quarry", playsDramaticMusic("quarry", level))).toContain("music_mars");
    expect(tracks(castle.sound.music, playsDramaticMusic(castle.id, "normal"))).toContain("music_mars");
    expect(Object.entries(POOLS).filter(([, score]) => score.some((t) => t.name === "music_symmetry")).map(([id]) => id)).toEqual(["bigear"]);
  });
  test("Mars becomes more likely only when Quiet Please is close to a finish", () => {
    const rules = { goal: 50, limit: 300 };
    expect(libraryMarsChance(0, 0, rules, 0)).toBe(0.01);
    expect(libraryMarsChance(19, 18, rules, 239)).toBe(0.01);
    expect(libraryMarsChance(19, 18, rules, 240)).toBe(0.15);
    expect(libraryMarsChance(46, 44, rules, 200)).toBe(0.15);
    expect(libraryMarsChance(46, 30, rules, 290)).toBe(0.01);
    expect(libraryMarsChance(0, 0, { goal: 1, limit: 30 }, 0)).toBe(0.01);
  });
  test("a bonus is considered at each new track without consuming the regular shuffle", () => {
    let dealt!: Dealer;
    let close = false;
    const audio: Audio = Object.assign(Object.create(Audio.prototype), {
      wanted: {}, mine: { active: false }, deck: { serve: (d: Dealer) => { dealt = d; } },
    });
    audio.playMusic("readingroom", false, () => close ? LIBRARY_MARS : undefined);
    const first = dealt.next()?.key;
    close = true;
    const bonus = dealt.next()!;
    expect(bonus.key).toBe("music_mars");
    dealt.miss?.(bonus);
    close = false;
    const pool = poolFor("readingroom");
    const rest = pool.slice(1).map(() => dealt.next()?.key);
    expect(new Set([first, ...rest])).toEqual(new Set(pool.map((t) => t.name)));
  });
  test("Previous cannot bring Mars back after lowering the bot level", () => {
    const original = Object.getOwnPropertyDescriptor(globalThis, "Audio");
    const random = Math.random;
    Object.defineProperty(globalThis, "Audio", { configurable: true, value: class extends EventTarget {
      pause() {}
      removeAttribute() {}
    } });
    Math.random = () => 0.99;
    try {
      const gain = { gain: { value: 0, cancelScheduledValues() {}, setTargetAtTime() {} }, connect() {}, disconnect() {} };
      const ctx = { currentTime: 0, createGain: () => gain, createMediaElementSource: () => ({ connect() {} }) };
      const deck = new Deck(ctx as unknown as AudioContext, gain as unknown as GainNode);
      deck.pause();
      const audio: Audio = Object.assign(Object.create(Audio.prototype), { wanted: {}, mine: { active: false }, deck });
      audio.playMusic("quarry", true);
      expect(audio.playback).toMatchObject({ kind: "paused", tune: { key: "music_mars" } });
      audio.playMusic("quarry");
      const now = audio.playback;
      expect(now).toMatchObject({ kind: "paused", tune: { key: "music_cut_and_run" } });
      audio.control("previous");
      expect(audio.playback).toBe(now);
    } finally {
      Math.random = random;
      if (original) Object.defineProperty(globalThis, "Audio", original);
      else Reflect.deleteProperty(globalThis, "Audio");
    }
  });
});
