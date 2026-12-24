/** Looks for fights worth filming. The pilot in pilot.js finds fast lines through a map, then plays each against the game's own bots a few times: with `bun run dev` going,
 *  bun tools/film/hunt.ts <map> <out.jsonl> [lines] [tries]. Best fights come first, one per line, ready for `FROM=<out.jsonl> bun tools/film/film.ts <outdir> <name>`; add TALL=1 for a phone. */
import { readFileSync, writeFileSync } from "node:fs";
import { chromium } from "playwright-core";
interface Line { at: number[]; seed: number; yaw: number; path: unknown }
interface Fight { kills: { t: number; d: number; said: string }[]; moves: unknown[]; links: number; scoped: number; shots: number; slow: number; mean: number; died: boolean }
const [map = "rooftops", out = "fights.jsonl", lines = "12", tries = "4"] = process.argv.slice(2), secs = 8, here = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");
const b = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=metal", "--enable-gpu"] }), p = await b.newPage({ viewport: { width: 180, height: 320 } });
p.on("pageerror", (e) => console.log("pageerror", e.message)); await p.route("**/analytics.bryanhu.com/**", (r) => r.abort());
await p.addInitScript(here("clock.js")); await p.goto(`http://localhost:${process.env.PORT ?? 5188}/`); await p.waitForFunction("window.ready", null, { timeout: 90000 });
await p.evaluate(here("stage.js")); await p.evaluate("film.staged"); await p.evaluate(here("pilot.js")); await p.evaluate(`game.load('${map}')`);
const found: { name: string; score: number; shot: object }[] = [], { kept } = await p.evaluate(`film.flows({ secs: 80, n: ${lines}, seed: ${process.env.SEED ?? 1} })`) as { kept: Line[] };
for (const [i, l] of kept.slice(0, +lines).entries()) for (let k = 1; k <= +tries; k++) {
  const name = `${map}-${i}-${k}`, shot = { map, gun: "scout", legs: "flow", level: "normal", view: 104, at: l.at, seed: k, flow: { seed: l.seed, yaw: l.yaw, path: l.path }, foes: 8, cast: [], do: [], from: 0, to: secs, you: 6, them: 4, start: { at: [l.at[0]!, l.at[1]! + 1.6, l.at[2]! - 5] } };
  // a fight only goes the same way twice after a rehearsal, and film.ts rehearses too
  const r = await p.evaluate(`(async () => { const s = ${JSON.stringify({ ...shot, from: shot.start })}; for (let i = 0; ; i++) { film.on = false; await film.setup(s); const r = await film.play(${secs}); if (i) return { ...r, links: film.links(r.moves) }; } })()`) as Fight;
  const score = r.died ? -1 : r.kills.length * 8 + r.links * 1.2 + r.kills.filter((x) => x.said.includes("Sliding")).length * 3 + r.mean * .5 - r.slow * .15 - r.shots * 1.2 - r.scoped / (secs * 60) * 12;
  found.push({ name, score, shot }); console.log(name, score.toFixed(1), r.died ? "died" : `links ${r.links} slow ${r.slow} scoped ${(r.scoped / secs / 60).toFixed(2)} moves ${r.moves.map((m) => (m as string[])[1]![0]).join("")} ` + r.kills.map((x) => `${x.t}s ${x.d}m ${x.said}`).join(" | "));
}
writeFileSync(out, found.sort((a, z) => z.score - a.score).map((f) => JSON.stringify([f.name, f.shot])).join("\n") + "\n"); await b.close();
