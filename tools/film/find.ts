/** Finds lines for the shots: bun tools/film/find.ts <what> <map> [seed]. Prints them as shots, one a line, for `FROM=file bun tools/film/film.ts`. */
import { readFileSync } from "node:fs";
import { chromium } from "playwright-core";
import { LINES, shotOf } from "./shots";
const [what = "hop", maps = "rooftops", seed = "1"] = process.argv.slice(2), here = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");
const b = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] }), p = await b.newPage();
await p.route("**/analytics.bryanhu.com/**", (r) => r.abort()); await p.addInitScript(here("clock.js")); await p.goto(`http://localhost:${process.env.PORT ?? 5188}/`); await p.waitForFunction("window.ready", null, { timeout: 90000 }); await p.evaluate(here("stage.js")); await p.evaluate("film.staged"); await p.evaluate(here("runs.js"));
for (const map of maps.split(",")) { await p.evaluate(`game.load('${map}')`); let k = 0; for (const r of await p.evaluate(`film.runs({ ...${JSON.stringify(LINES[what])}, seed: ${seed} })`) as object[]) console.log(JSON.stringify([`${what}-${map}-${k++}`, shotOf(what, map, r)])); }
await b.close();
