import { expect, test } from "bun:test";
import { loadMap } from "../src/world/build";
import { CATALOGUE } from "../src/world/catalogue";
import { overlaps } from "../tools/flicker";

const CEILING: Record<string, number> = { fairground: 157.28, harvest: 1143.85, crossingguard: 154.29 };

test("map surfaces hold still from the places people play", async () => {
  const problems: string[] = [];
  for (const { id } of CATALOGUE) {
    const exception = CEILING[id], limit = exception ?? 0.25;
    let area = 0;
    for (const spot of overlaps(await loadMap(id))) {
      if (exception === undefined && spot.score < 0.008) continue;
      area += spot.area;
      if (area <= limit) continue;
      const at = spot.at.map((x) => x.toFixed(3)).join(",");
      problems.push(`${id} passed ${limit} m² at ${at} (${spot.pair.join(" / ")})`);
      break;
    }
  }
  expect(problems).toEqual([]);
}, 300_000);
