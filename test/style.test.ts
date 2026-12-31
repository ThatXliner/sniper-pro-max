import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";

test("no two animations in the stylesheet share a name, so neither plays the other's motion", () => {
  const names = [...readFileSync("src/ui/style.css", "utf8").matchAll(/@keyframes\s+([\w-]+)/g)].map((m) => m[1]);
  expect(names.filter((n, i) => names.indexOf(n) !== i)).toEqual([]);
});
