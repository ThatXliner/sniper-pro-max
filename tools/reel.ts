/** Measures what filming costs: bun tools/reel.ts [pairs] [seconds] [free]. Plays the same scripted match with it on and off, turn about, at 1600x900. `free` lifts the 60 fps cap, which shows costs the cap would hide. HEAD=1 opens a window. */
import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
const [pairs = "4", secs = "30", free] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome", headless: !process.env.HEAD, args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required", ...(free ? ["--disable-frame-rate-limit", "--disable-gpu-vsync"] : [])] });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); p.on("pageerror", (e) => console.log("pageerror", e.message));
await p.goto(`http://localhost:${process.env.PORT ?? 5188}/`); await p.waitForFunction("window.ready", null, { timeout: 60000 }); await p.waitForTimeout(8000);
await p.evaluate(`game.audio.start(); Object.assign(game.settings, { mode: 'endless', difficulty: 'chill' }); ${readFileSync(new URL("./driver.js", import.meta.url), "utf8")}; 0`);
interface Run { on: boolean; fps: number; slow: number; p50: number; p99: number; js: number; peakMB: number; price: number; dropped: number; filmed: number; kills: number; gave: string | null }
const play = (on: boolean) => p.evaluate(`(async () => {
  let seed = 7; const was = Math.random; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; game.settings.clips = ${on}; game.start(); auto(true, { turn: 9, err: 0.004, react: 0.18 });
  const dts = [], js = [], frame = game.frame; let peak = 0; game.frame = function (dt) { const t = performance.now(); frame.call(this, dt); js.push(performance.now() - t); };
  await new Promise((r) => setTimeout(r, 5000)); js.length = 0; let last = 0; const end = performance.now() + ${+secs * 1000};
  await new Promise((done) => { const tick = (t) => { if (last) dts.push(t - last); last = t; peak = Math.max(peak, game.reel.cost.bytes); if (performance.now() < end) requestAnimationFrame(tick); else done(); }; requestAnimationFrame(tick); });
  auto(false); delete game.frame; Math.random = was; const c = game.reel.cost, S = game.score; game.toMenu(); await new Promise((r) => setTimeout(r, 2500));
  const at = (a, k) => a.slice().sort((x, y) => x - y)[Math.floor(a.length * k)], sum = dts.reduce((a, b) => a + b, 0);
  return { on: ${on}, fps: dts.length / sum * 1000, slow: dts.filter((d) => d > 25).length, p50: at(dts, 0.5), p99: at(dts, 0.99), js: js.reduce((a, b) => a + b, 0) / js.length, peakMB: peak / 1e6, price: c.price, dropped: c.dropped, filmed: c.filmed, kills: S.kills, gave: c.gave };
})()`) as Promise<Run>;
await play(true); await play(false); // the first match compiles shaders
const runs: Run[] = []; for (let i = 0; i < +pairs; i++) for (const on of i % 2 ? [true, false] : [false, true]) { const r = await play(on); runs.push(r); console.log(JSON.stringify(r, (_, v) => (typeof v === "number" ? +v.toFixed(3) : v))); }
for (const on of [false, true]) { const mine = runs.filter((r) => r.on === on), avg = (k: keyof Run) => { const v = mine.map((r) => r[k] as number), m = v.reduce((a, c) => a + c, 0) / v.length; return `${m.toFixed(2)} (${Math.min(...v).toFixed(2)} to ${Math.max(...v).toFixed(2)})`; }; console.log(on ? "on " : "off", `fps ${avg("fps")}, slow frames ${avg("slow")}, median ms ${avg("p50")}, 99th ms ${avg("p99")}, page ms per frame ${avg("js")}, peak MB ${avg("peakMB")}`); }
await b.close();
