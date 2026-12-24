/** Looks for fights worth filming. The pilot in pilot.js finds fast lines through a map, then plays each against the game's own bots a few times: with `bun run dev` going,
 *  bun tools/film/hunt.ts <map> <out.jsonl> [lines] [tries]. LONG=24 plays that many seconds and looks for one stretch of it good enough to be a whole video, uncut; the stretch is printed and kept as `cut`. Best fights come first, one per line, ready for `FROM=<out.jsonl> bun tools/film/film.ts <outdir> <name>`; add TALL=1 for a phone. */
import { readFileSync, writeFileSync } from "node:fs";
import { chromium } from "playwright-core";
interface Line { at: number[]; seed: number; yaw: number; path: unknown }
interface Fight { track: number[][]; kills: { t: number; d: number; said: string }[]; moves: [number, string][]; links: number; scoped: number; shots: number; slow: number; mean: number; died: boolean }
const [map = "rooftops", out = "fights.jsonl", lines = "12", tries = "4"] = process.argv.slice(2), whole = !!process.env.LONG, secs = +(process.env.LONG ?? 8), here = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");
const b = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=metal", "--enable-gpu"] }), p = await b.newPage({ viewport: { width: 180, height: 320 } });
p.on("pageerror", (e) => console.log("pageerror", e.message)); await p.route("**/analytics.bryanhu.com/**", (r) => r.abort());
await p.addInitScript(here("clock.js")); await p.goto(`http://localhost:${process.env.PORT ?? 5188}/`); await p.waitForFunction("window.ready", null, { timeout: 90000 });
await p.evaluate(here("stage.js")); await p.evaluate("film.staged"); await p.evaluate(here("pilot.js")); await p.evaluate(`game.load('${map}')`);
/** The best stretch of a long take: it opens on a wall, keeps moving, gets people, and has its last seconds free for a title, running with room ahead. */
function stretch(r: Fight) {
  const T = r.track, went = T.map((a, i) => { const b = T[Math.min(T.length - 1, i + 5)]!; return Math.hypot(b[0]! - a[0]!, b[1]! - a[1]!, b[2]! - a[2]!); }); let best = { score: -99, cut: [0, 0], kills: 0 };
  for (let a = 2; a + 155 < T.length; a++) for (let long = 155; long <= 185 && a + long < T.length - 5; long += 5) {
    const b = a + long, t0 = a / 10, t1 = b / 10, tail = T.slice(b - 34, b), ks = r.kills.filter((k) => k.t > t0 + 0.8 && k.t < t1 - 4), first = T.slice(a, a + 8); if (r.kills.some((k) => k.t >= t1 - 4 && k.t < t1) || tail.some((q) => q[3]) || first.some((q) => q[3]) || !r.moves.some(([t, m]) => m === "wall" && t > t0 - 0.2 && t < t0 + 1.4)) continue;
    const stuck = went.slice(a, b).filter((d) => d < 2.4).length, end = went.slice(b - 34, b).filter((d) => d < 3.2).length, all = T.slice(a, b), links = r.moves.filter(([t]) => t > t0 && t < t1).reduce((n, m, i, l) => n + +(i > 0 && (m[1] === "slide") !== (l[i - 1]![1] === "slide")), 0);
    const score = Math.min(5, ks.length) * 7 + ks.filter((k) => k.said.includes("Sliding")).length * 2 + links * 0.9 - stuck * 0.8 - end * 3 - (all.filter((q) => q[3]).length / long) * 25 - all.filter((q) => !q[3] && q[4]! < 1.6).length * 0.4 + tail.reduce((n, q) => n + Math.min(20, q[4]!), 0) / tail.length * 0.5; if (score > best.score) best = { score, cut: [t0, t1], kills: ks.length };
  } return best;
}
const found: { name: string; score: number; shot: object }[] = [], { kept } = await p.evaluate(`film.flows({ secs: 80, n: ${lines}, seed: ${process.env.SEED ?? 1}, len: ${whole ? 16 : 8} })`) as { kept: Line[] };
for (const [i, l] of kept.slice(0, +lines).entries()) for (let k = 1; k <= +tries; k++) {
  const name = `${map}-${i}-${k}`, shot = { map, gun: "scout", legs: "flow", level: "normal", view: 104, at: l.at, seed: k, flow: { seed: l.seed, yaw: l.yaw, path: l.path }, foes: 8, cast: [], do: [], from: 0, to: secs, you: 6, them: 4, start: { at: [l.at[0]!, l.at[1]! + 1.6, l.at[2]! - 5] } };
  // a fight only goes the same way twice after a rehearsal, and film.ts rehearses too
  const r = await p.evaluate(`(async () => { const s = ${JSON.stringify({ ...shot, from: shot.start })}; for (let i = 0; ; i++) { film.on = false; await film.setup(s); const r = await film.play(${secs}); if (i) return { ...r, links: film.links(r.moves) }; } })()`) as Fight;
  const best = whole && !r.died ? stretch(r) : null, score = best ? best.score : r.died ? -1 : r.kills.length * 8 + r.links * 1.2 + r.kills.filter((x) => x.said.includes("Sliding")).length * 3 + r.mean * .5 - r.slow * .15 - r.shots * 1.2 - r.scoped / (secs * 60) * 12;
  found.push({ name, score, shot: best ? { ...shot, to: Math.min(secs, best.cut[1]! + 0.5), cut: best.cut } : shot }); if (best) console.log(name, "cut", best.cut.join(" to "), "kills", best.kills); console.log(name, score.toFixed(1), r.died ? "died" : `links ${r.links} slow ${r.slow} scoped ${(r.scoped / secs / 60).toFixed(2)} moves ${r.moves.map((m) => m[1][0]).join("")} ` + r.kills.map((x) => `${x.t}s ${x.d}m ${x.said}`).join(" | "));
}
writeFileSync(out, found.sort((a, z) => z.score - a.score).map((f) => JSON.stringify([f.name, f.shot])).join("\n") + "\n"); await b.close();
