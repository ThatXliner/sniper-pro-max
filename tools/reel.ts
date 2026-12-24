/** Measures what writing a match down costs: bun tools/reel.ts [pairs] [seconds] [free]. Plays the same scripted match with it on and off, turn about, at 1600x900. `free` lifts the 60 fps cap, which shows costs the cap would hide. HEAD=1 opens a window. */
import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
const [pairs = "4", secs = "30", free] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome", headless: !process.env.HEAD, args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required", ...(free ? ["--disable-frame-rate-limit", "--disable-gpu-vsync"] : [])] });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); p.on("pageerror", (e) => console.log("pageerror", e.message));
await p.goto(`http://localhost:${process.env.PORT ?? 5188}/`); await p.waitForFunction("window.ready", null, { timeout: 60000 }); await p.waitForTimeout(8000);
await p.evaluate(`game.audio.start(); Object.assign(game.settings, { mode: 'endless', difficulty: 'chill' }); ${readFileSync(new URL("./driver.js", import.meta.url), "utf8")}; 0`);
interface Run { on: boolean; fps: number; slow: number; p50: number; p99: number; js: number; js99: number; own: number; own99: number; peakMB: number; kills: number; clips: number }
const play = (on: boolean) => p.evaluate(`(async () => {
  let seed = 7; const was = Math.random; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647; game.start(); const { reel } = game, own = []; let mine = 0; if (${on}) { const jot = game.jot, tick = reel.tick; game.jot = function () { const t = performance.now(); jot.call(this); mine += performance.now() - t; }; reel.tick = function (d) { const t = performance.now(); tick.call(this, d); mine += performance.now() - t; }; } else { reel.tape.stop(); game.jot = reel.tick = () => {}; } auto(true, { turn: 9, err: 0.004, react: 0.18 });
  const dts = [], js = [], frame = game.frame; let peak = 0; game.frame = function (dt) { const t = performance.now(); mine = 0; frame.call(this, dt); js.push(performance.now() - t); own.push(mine); };
  await new Promise((r) => setTimeout(r, 5000)); js.length = own.length = 0; let last = 0; const end = performance.now() + ${+secs * 1000};
  await new Promise((done) => { const tick = (t) => { if (last) dts.push(t - last); last = t; peak = Math.max(peak, reel.cost.buffer); if (performance.now() < end) requestAnimationFrame(tick); else done(); }; requestAnimationFrame(tick); });
  auto(false); delete game.frame; delete game.jot; delete reel.tick; Math.random = was; const S = game.score; game.toMenu(); const { clips } = reel.cost; await new Promise((r) => setTimeout(r, 2500));
  const at = (a, k) => a.slice().sort((x, y) => x - y)[Math.floor(a.length * k)], sum = dts.reduce((a, b) => a + b, 0);
  return { on: ${on}, fps: dts.length / sum * 1000, slow: dts.filter((d) => d > 25).length, p50: at(dts, 0.5), p99: at(dts, 0.99), js: js.reduce((a, b) => a + b, 0) / js.length, js99: at(js, 0.99), own: own.reduce((a, b) => a + b, 0) / own.length, own99: at(own, 0.99), peakMB: peak / 1e6, kills: S.kills, clips };
})()`) as Promise<Run>;
await play(true); await play(false); // the first match compiles shaders
const runs: Run[] = []; for (let i = 0; i < +pairs; i++) for (const on of i % 2 ? [true, false] : [false, true]) { const r = await play(on); runs.push(r); console.log(JSON.stringify(r, (_, v) => (typeof v === "number" ? +v.toFixed(3) : v))); }
for (const on of [false, true]) { const mine = runs.filter((r) => r.on === on), avg = (k: keyof Run) => { const v = mine.map((r) => r[k] as number), m = v.reduce((a, c) => a + c, 0) / v.length; return `${m.toFixed(3)} (${Math.min(...v).toFixed(3)} to ${Math.max(...v).toFixed(3)})`; }; console.log(on ? "on " : "off", `fps ${avg("fps")}, slow frames ${avg("slow")}, median ms ${avg("p50")}, 99th ms ${avg("p99")}, page ms per frame ${avg("js")}, 99th ${avg("js99")}, of which writing it down ${avg("own")}, 99th ${avg("own99")}, peak MB ${avg("peakMB")}`); }
await b.close();
