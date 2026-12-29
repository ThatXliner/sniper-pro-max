/** How hard each level up from Normal plays, side by side, to see the climb is even: bun tools/ladder.ts [minutes] [maps] [seeds]. `normal30` and `sharp30` are those levels grown, as they are for somebody at `GROWN`. Each row is tools/bots.ts's matches summed over every map and seed, plus how much of the time a bot that has you in view stands still rather than strafing or dodging, which is what players feel most: out in the open, where standing still is a choice, and anywhere, holding an angle included. */
import { Collision } from "../src/engine/world";
import { DIFFICULTY, GROWN, seasoned, type Difficulty } from "../src/game/config";
import { Nav } from "../src/game/nav";
import { buildKit } from "../src/world/build";
import { play } from "./bots";
import { pick } from "./pick";

const [minutes = "6", only = "dunes,souk,annex", seeds = "1,2", levels = "normal,normal30,sharp,sharp30,sweaty,promax"] = process.argv.slice(2);
const maps = await Promise.all((await pick(only)).map(async (map) => { const world = new Collision(buildKit(map).soup); return { map, world, nav: new Nav(world, map) }; }));
const rows: Record<string, string | number>[] = [];
for (const level of levels.split(",")) {
  const base = level.replace(/30$/, "") as Difficulty, skill = level.endsWith("30") ? { ...DIFFICULTY[base], ...seasoned(DIFFICULTY[base], GROWN) } : DIFFICULTY[base];
  let still = 0, facing = 0, open = 0, openStill = 0, kills = 0, deaths = 0, shots = 0, hit = 0, took = 0;
  for (const { map, world, nav } of maps) for (const seed of seeds.split(",")) {
    process.env.SEED = seed;
    const r = play(map, world, nav, base, +minutes * 60, (squad) => { for (const b of squad.enemies) if (b.alive && b.seen && b.target?.human) { const halt = Math.hypot(b.vel.x, b.vel.z) < 0.5; facing++; if (halt) still++; if (b.brain.do === "travel" || b.brain.do === "duel") { open++; if (halt) openStill++; } } }, skill);
    const m = +minutes, k = r["kills/min"] * m; kills += k; deaths += (r["deaths per 100 kills"] * k) / 100; shots += r["their shots/min"] * m; hit += (r["their shots/min"] * m * parseFloat(r["that hit"])) / 100; took += r["damage/min"] * m;
  }
  const m = +minutes * maps.length * seeds.split(",").length;
  rows.push({ level, "still in the open": `${Math.round((100 * openStill) / open)}%`, "still while facing you": `${Math.round((100 * still) / facing)}%`, "deaths per 100 kills": Math.round((100 * deaths) / kills), "kills/min": +(kills / m).toFixed(1), "damage/min": Math.round(took / m), "their shots/min": Math.round(shots / m), "that hit": `${Math.round((100 * hit) / shots)}%` });
}
console.table(rows);
process.exit(0);
