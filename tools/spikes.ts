/**
 * Where a match's long frames come from: `bun tools/spikes.ts <dist> [map] [firefox|chrome|path to a Firefox] [high|medium|low] [seconds] [--quiet] [--cold]`. Needs `bun run build` first.
 * Plays a real match at the size of a Mac's screen and lists every frame over 25 ms with what ran in it. It rings the map's first bell every 20 s, uses everything you carry and watches two kill replays, unless it's --quiet. With --cold the shaders are ones this Mac has never built, as after an update. The page writes everything down for itself, so it works in any Firefox.
 * Lengths depend on what else the machine is doing. Shaders built during the match don't: there should be none, and it fails if there are, if a body was measured corner by corner while playing, or if the page had an error.
 */
import { chromium } from "playwright-core";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { cpus, homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { alone } from "./alone";
import { PRESETS, type PresetId } from "../src/engine/graphics";

const args = process.argv.slice(2).filter((a) => !a.startsWith("--")), [dist = "dist", map = "highwater", which = "firefox", preset = "high", secs = "120"] = args, W = 1512, H = 860, HZ = 120;
const here = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8"), set = { map, graphics: PRESETS[preset as PresetId], secs: +secs, quiet: process.argv.includes("--quiet"), cold: process.argv.includes("--cold") ? Math.random() : 0, wait: 1000 * +(process.env.WAIT ?? 6) };
const spy = `<script type="module">const SET = ${JSON.stringify(set)};\n${here("./spikes.js").replace("DRIVER", () => here("./driver.js"))}</script>`;
interface Frame { /** when it began, by the clock on the wall */ at: number; t: number; gap: number; js: number; driven: number; ran: Record<string, [ms: number, n: number]>; notes: string[]; programs: number; tex: number; tris: number }
interface Got { /** kill replays it watched */ shows?: number; /** on the card at the end */ left?: { geometries: number; textures: number }; /** when a thread with nothing to do was kept waiting */ late?: [from: number, to: number][]; failed?: string; frames: Frame[]; errors: string[]; kills: number; deaths: number; programs: [number, number]; size: [number, number]; agent: string }
const { promise, resolve } = Promise.withResolvers<Got>();
await alone("measure frames");
/** The share of the processors nobody used over the next `ms`, from 0 to 1. A busy machine makes long frames of its own. */
const spare = async (ms: number) => { const read = () => cpus().reduce(([i, a], { times: t }) => [i + t.idle, a + t.idle + t.user + t.sys + t.nice + t.irq] as const, [0, 0] as readonly [number, number]), [i0, a0] = read(); await Bun.sleep(ms); const [i1, a1] = read(); return (i1 - i0) / (a1 - a0); };
const need = +(process.env.IDLE ?? 0.7); for (let i = 0, said = false; (await spare(4000)) < need; i++) { if (!said) { said = true; console.log("waiting for the machine to go quiet"); } if (i > 150) { console.log("it never did, so these numbers include whatever else was running"); break; } }
const idle: number[] = []; let done = false; void (async () => { while (!done) idle.push(await spare(5000)); })();
const server = Bun.serve({ port: 0, idleTimeout: 120, maxRequestBodySize: 2 ** 30, async fetch(r) {
  const p = new URL(r.url).pathname; if (p === "/__spikes") { resolve((await r.json()) as Got); return new Response(""); }
  const f = Bun.file(join(dist, p === "/" ? "index.html" : p)); if (!(await f.exists())) return new Response("", { status: 404 });
  return p === "/" ? new Response((await f.text()).replace("<head>", () => "<head>" + spy), { headers: { "content-type": "text/html" } }) : new Response(f);
} });
const url = `http://localhost:${server.port}/`, prefs = { "layout.frame_rate": HZ, "layout.css.devPixelsPerPx": "2", "media.autoplay.default": 0, "media.autoplay.blocking_policy": 0, "media.volume_scale": "0.0" };
/** With GC=<file> the browser writes down every time it clears up memory: Chrome all in there, a Firefox its big ones there and its small ones in <file>.small. */
const gc = process.env.GC, loud = (to: string) => { const sh = join(mkdtempSync(join(tmpdir(), "spikes-")), "chrome.sh"); writeFileSync(sh, `#!/bin/sh\nexec "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" "$@" >> "${to}" 2>/dev/null\n`, { mode: 0o755 }); return sh; };
let close: () => unknown;
if (which === "chrome") { const b = await chromium.launch({ ...(gc ? { executablePath: loud(gc) } : { channel: "chrome" }), headless: true, args: [...(gc ? ["--no-sandbox", "--js-flags=--trace-gc"] : []), "--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required", "--mute-audio"] }); close = () => b.close(); await (await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 })).goto(url, { waitUntil: "commit" }); }
else {
  const path = which === "firefox" ? `${homedir()}/Library/Caches/ms-playwright/firefox-1572/firefox/Nightly.app/Contents/MacOS/firefox` : which, dir = mkdtempSync(join(tmpdir(), "spikes-"));
  writeFileSync(join(dir, "user.js"), Object.entries({ ...prefs, "browser.shell.checkDefaultBrowser": false, "browser.aboutwelcome.enabled": false, "datareporting.policy.dataSubmissionEnabled": false, "app.update.enabled": false, "zen.welcome-screen.seen": true }).map(([k, v]) => `user_pref(${JSON.stringify(k)}, ${JSON.stringify(v)});`).join("\n"));
  const b = Bun.spawn([path, "--headless", "--no-remote", "--profile", dir, `--window-size=${W * 2},${(H + 86) * 2}`, url], { stdout: "ignore", stderr: gc ? Bun.file(`${gc}.small`) : "ignore", env: { ...process.env, MOZ_HEADLESS_WIDTH: String(W * 2), MOZ_HEADLESS_HEIGHT: String((H + 86) * 2), ...(gc ? { MOZ_GCTIMER: gc, JS_GC_PROFILE_NURSERY: "0", MOZ_DISABLE_CONTENT_SANDBOX: "1" } : {}) } }); close = async () => { b.kill(); await b.exited; rmSync(dir, { recursive: true, force: true }); };
}
const got = await Promise.race([promise, Bun.sleep((+secs + 240) * 1000).then((): Got => ({ failed: "it never finished", frames: [], errors: [], kills: 0, deaths: 0, programs: [0, 0], size: [0, 0], agent: "" }))]); done = true; await close(); server.stop(true);
if (got.failed) { console.log(got.failed); process.exit(1); }
const gaps = got.frames.map((f) => f.gap).sort((a, b) => a - b), at = (q: number) => gaps[Math.min(gaps.length - 1, Math.floor(gaps.length * q))]!.toFixed(1), over = (ms: number) => gaps.filter((g) => g > ms).length;
if (process.env.OUT) writeFileSync(process.env.OUT, JSON.stringify(got));
console.log(`${map} ${which.split("/").at(-1)} ${preset}, ${got.size.join("x")}, ${got.agent.split(" ").at(-1)}, processors idle ${Math.round(Math.min(...idle) * 100)} to ${Math.round(Math.max(...idle) * 100)}%, ${got.kills} kills, ${got.deaths} deaths, shader programs ${got.programs.join(" to ")}${got.errors.length ? `, errors: ${got.errors}` : ""}`);
if (got.shows !== undefined) console.log(`${got.shows} kill replays, ${got.left!.geometries} shapes and ${got.left!.textures} textures on the card at the end`);
console.log(`${gaps.length} frames: middle ${at(0.5)}, 99th ${at(0.99)}, 99.9th ${at(0.999)}, worst ${gaps.at(-1)!.toFixed(1)} ms. Over 25 ms: ${over(25)}, over 50: ${over(50)}, over 100: ${over(100)}`);
/** How much of a frame the idle thread was held up for as well. */
const held = (f: Frame) => (got.late ?? []).reduce((n, [a, b]) => n + Math.max(0, Math.min(b, f.at + f.gap) - Math.max(a, f.at)), 0), own = got.frames.filter((f) => f.gap > 25 && held(f) < f.gap * 0.3);
console.log(`Not counting frames when an idle thread was kept waiting too: over 25 ms: ${own.length}, over 50: ${own.filter((f) => f.gap > 50).length}, over 100: ${own.filter((f) => f.gap > 100).length}`);
const late = got.frames.filter((f) => f.notes.some((n) => n.endsWith("shaders built"))); console.log(`Frames that built a shader: ${late.length ? late.map((f) => `${f.gap.toFixed(0)} ms at ${f.t.toFixed(1)} s (${f.programs})`).join(", ") : "none"}`);
for (const f of got.frames.filter((f) => f.gap > 25).sort((a, b) => b.gap - a.gap).slice(0, 25)) console.log(`  ${f.t.toFixed(1)} s: ${f.gap.toFixed(0)} ms, ${f.js.toFixed(0)} of it in the game, an idle thread held up for ${held(f).toFixed(0)}. ${f.notes.join(", ")} | ${Object.entries(f.ran).filter(([, [ms]]) => ms >= 1).sort((a, b) => b[1][0] - a[1][0]).slice(0, 7).map(([k, [ms, n]]) => `${k} ${ms.toFixed(0)} ms${n > 1 ? ` x${n}` : ""}`).join(", ")}`);
process.exit(late.length || got.errors.length ? 1 : 0);
