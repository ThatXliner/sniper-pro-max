import { describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { PRESETS } from "../src/game/presets";
import { LESSONS, runOf } from "../src/game/tutorial";

describe("the gallery's ready-made runs", () => {
  test("the basics come first, for whoever's new", () => expect(PRESETS[0]!.id).toBe("basics"));
  test("each plays real lessons, in the order it lists them, once each", () => {
    for (const p of PRESETS) {
      expect(p.lessons.length).toBeGreaterThan(0);
      expect(new Set(p.lessons).size).toBe(p.lessons.length);
      expect(runOf(p.lessons).map((l) => l.id)).toEqual([...p.lessons]);
    }
  });
  test("everything is every lesson", () => expect(PRESETS.find((p) => p.id === "all")!.lessons).toEqual(LESSONS.map((l) => l.id)));
});

test("every lesson has its picture and its loop", () => {
  for (const l of LESSONS) for (const kind of ["webp", "webm"]) expect(existsSync(`public/lessons/${l.id}.${kind}`)).toBe(true);
});
