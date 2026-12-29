/**
 * How loading a map feels, measured from inside the page: `bunx vite build`, then `bun tools/loading.ts dist highwater`.
 * It prints what the loading screen says, every freeze and the WebGL calls that held it up, then plays a match and lists each shader that was only built then.
 *   --in firefox    chrome unless you say. zen is the Zen in /Applications, with a profile of its own
 *   --cold          with shaders this Mac has never seen, which is what every player gets after an update that touches them
 *   --then souk     goes on to another map from the menu
 *   --graphics      goes to Low and back to High while playing
 *   --shot out.png  the picture once it's loaded
 */
import { chromium, firefox } from "playwright-core";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { homedir, loadavg, tmpdir } from "node:os";
import { join } from "node:path";
import { parseArgs } from "node:util";

const { values: o, positionals: [dir = "dist", map = "highwater"] } = parseArgs({ allowPositionals: true, options: { in: { type: "string", default: "chrome" }, cold: { type: "boolean" }, then: { type: "string" }, graphics: { type: "boolean" }, shot: { type: "string" }, secs: { type: "string", default: "90" }, save: { type: "string", default: "{}" } } });

/** Runs in the page, before anything of the game's. */
function spy(o: { cold: number; then?: string; graphics?: boolean; map: string; save: object }) {
  const w = window as any, began = performance.now(), post = (...line: unknown[]) => void fetch("/__spy", { method: "POST", body: JSON.stringify([Math.round(performance.now() - began), ...line]) });
  localStorage.setItem("sniper-pro-max", JSON.stringify({ map: o.map, auto: false, ...o.save }));
  const gl = WebGL2RenderingContext.prototype as any, spent: Record<string, [ms: number, calls: number]> = {}; let programs = 0, beat = 0; /** in which beat each shader was asked for, and those that were needed in that same beat, so the page had to wait */ const asked = new WeakMap<WebGLProgram, number>(), rushed: WebGLProgram[] = [];
  for (const [k, note] of [["linkProgram", (p: WebGLProgram) => asked.set(p, beat)], ["getProgramParameter", (p: WebGLProgram, what: number) => { if (what !== 0x91b1 && asked.get(p) === beat) { asked.delete(p); rushed.push(p); } }]] as [string, (...a: any[]) => void][]) { const was = gl[k]; gl[k] = function (...a: unknown[]) { note(...a); return was.apply(this, a); }; }
  if (o.cold) { const was = gl.shaderSource, make = gl.createShader, k = 1 + o.cold * 1e-5, corners = new WeakSet<WebGLShader>(); gl.createShader = function (kind: number) { const s = make.call(this, kind); if (kind === this.VERTEX_SHADER) corners.add(s); return s; }; gl.shaderSource = function (s: WebGLShader, text: string) { const out = corners.has(s) ? "gl_Position" : "gl_FragColor"; was.call(this, s, text.includes("void main(") ? `${text.replace(/void main\(\s*(void)?\s*\)/, "void spmMain()")}\nvoid main() { spmMain(); ${out} *= ${k.toFixed(9)}; }` : text); }; }
  for (const k of ["shaderSource", "linkProgram", "compileShader", "getProgramParameter", "getShaderParameter", "getProgramInfoLog", "getShaderInfoLog", "getUniformLocation", "getActiveUniform", "getActiveAttrib", "getAttribLocation", "texImage2D", "texSubImage2D", "texSubImage3D", "texImage3D", "generateMipmap", "bufferData", "drawElements", "drawArrays", "drawElementsInstanced", "readPixels", "getError", "clientWaitSync", "finish", "texStorage2D", "texStorage3D", "useProgram", "checkFramebufferStatus", "clear"]) {
    const was = gl[k]; if (!was) continue; const t = (spent[k] = [0, 0]);
    gl[k] = function (...a: unknown[]) { const s = performance.now(), r = was.apply(this, a); t[0] += performance.now() - s; t[1]++; if (k === "linkProgram") programs++; return r; };
  }
  const total = () => Object.fromEntries(Object.entries(spent).map(([k, [ms, n]]) => [k, [ms, n]])), since = (was: Record<string, number[]>, least: number) => Object.entries(spent).map(([k, [ms, n]]) => [k, ms - was[k]![0]!, n - was[k]![1]!] as const).filter((e) => e[1] > least).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k, ms, n]) => `${k} ${Math.round(ms)} ms x${n}`).join(", ");
  let last = began, before = total(), said = "", worst = 0; const start = total();
  /* a timer can be kept waiting while the page still draws, and that's no freeze */ let drawn = began, still = 0; const frame = () => { const now = performance.now(); still = Math.max(still, now - drawn); drawn = now; requestAnimationFrame(frame); }; requestAnimationFrame(frame);
  setInterval(() => {
    const now = performance.now(), held = Math.min(now - last, Math.max(still, now - drawn)); still = 0; worst = Math.max(worst, held); beat++; if (held > 100) post(`froze for ${Math.round(held)} ms`, since(before, 10), rushed.length ? `\n            built on the spot: ${rushed.splice(0).map((p) => named(w.game?.pipe.renderer.info.programs.find((q: any) => q.program === p))).join("\n            ")}` : ""); last = now; before = total();
    const b = document.querySelector("#boot"), plain = (t: string) => t.split("|")[0]!.replace(/\d+/g, ""), text = b && !b.classList.contains("out") ? `${b.querySelector("span")!.textContent} | bar ${Math.round(100 * (new DOMMatrix(getComputedStyle(b.querySelector("#bar u")!).transform).a))}%` : ""; if (plain(text) !== plain(said)) post("says", text || "nothing, it's gone"); said = text;
  }, 5);
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms)), until = async (ok: () => unknown) => { while (!ok()) await sleep(10); };
  /** what a shader is for, as far as three's key for it says */
  type Known = { name: string; type: string; cacheKey: string }; const known = new Set<Known>(), named = (p?: Known) => (p ? `${p.name || p.type} …${p.cacheKey.slice(-90)}` : "one that's gone again"), fresh = () => (w.game.pipe.renderer.info.programs as Known[]).filter((p) => !known.has(p) && known.add(p)).map(named);
  /** the longest waits between pictures over some seconds */
  const watch = async (what: string, ms: number, go = () => {}) => { const gaps: number[] = []; let on = true, was = performance.now(); const tick = () => { const n = performance.now(); gaps.push(n - was); was = n; if (on) requestAnimationFrame(tick); }; requestAnimationFrame(tick); go(); const n = programs; fresh(); await sleep(ms); on = false; rushed.length = 0; const s = gaps.toSorted((a, b) => b - a); post(what, `${gaps.length} pictures, middle ${s[s.length >> 1]!.toFixed(1)} ms, longest ${s.slice(0, 5).map(Math.round).join(" ")}`, `${programs - n} new shaders`, ...fresh().map((p) => `\n            ${p}`)); };
  void (async () => {
    await until(() => w.ready && !document.querySelector("#boot:not(.out)")); const g = w.game;
    const info = g.pipe.renderer.getContext(), dbg = info.getExtension("WEBGL_debug_renderer_info"); post("READY", `worst freeze ${Math.round(worst)} ms, ${programs} shaders`, since(start, 20), info.getParameter(dbg ? dbg.UNMASKED_RENDERER_WEBGL : info.RENDERER), `parallel ${!!info.getExtension("KHR_parallel_shader_compile")}`);
    await watch("menu", 3000); post("SHOT"); await sleep(1500);
    if (g.has && !g.has(g.world.def.id)) { worst = 0; const n = programs, t = total(); let long = 0, was = performance.now(), on = true; const beat = () => { const now = performance.now(); long = Math.max(long, now - was); was = now; if (on) requestAnimationFrame(beat); }; requestAnimationFrame(beat); await until(() => g.has(g.world.def.id)); on = false; post("ALL IN", `behind the menu, worst freeze ${Math.round(worst)} ms, longest picture ${Math.round(long)} ms, ${programs - n} more shaders`, since(t, 20)); }
    if (o.then) { const began = performance.now(); worst = 0; const n = programs, t = total(); g.settings.map = o.then; void w.menu.play?.(); await until(() => (g.has ? g.has(o.then!) : g.world?.def.id === o.then) && !document.querySelector("#boot:not(.out)")); post("READY", `${o.then} after ${Math.round(performance.now() - began)} ms, worst freeze ${Math.round(worst)} ms, ${programs - n} new shaders`, since(t, 20)); }
    const p = () => g.player, d = g.input.down as Set<string>, tap = (k: string) => { g.input.press(k); setTimeout(() => g.input.release(k), 40); }; if (g.phase !== "playing") g.start();
    await watch("first seconds", 4000); if (g.phase !== "playing") post("NOT PLAYING", g.phase);
    await watch("fire", 2000, () => tap("fire")); await watch("scope", 2000, () => d.add("ads")); await watch("fire scoped", 2000, () => tap("fire")); d.delete("ads");
    await watch("smoke", 5000, () => { p().pitch = -0.3; g.input.press("smoke"); setTimeout(() => g.input.release("smoke"), 300); });
    await watch("grenade", 5000, () => { g.input.press("nade"); setTimeout(() => g.input.release("nade"), 300); });
    await watch("a kill", 4000, () => { const b = g.squad.enemies.find((b: any) => b.alive); if (!b) return post("nobody to kill"); const at = b.pos.clone(); at.y += 1; p().pos.copy(b.pos); g.bullets && b.hurt({ from: g.self, damage: 500, zone: "head", weapon: g.rifle.name, point: at, dir: at.clone().set(0, 0, 1) }); });
    await watch("power", 4000, () => tap("tool")); await watch("knife", 2000, () => tap("knife"));
    if (o.graphics) for (const id of ["low", "high"] as const) { const n = { low: 0, high: 1 }[id], now = { ...g.settings.graphics }; for (const k in now) now[k] = n ? 2 : 0; now.corners = now.rooms = n; await watch(`graphics to ${id}`, 6000, () => g.pipe.setGraphics(now)); }
    post("ALL", since(start, 20), `${programs} shaders in all`); post("END");
  })().catch((e) => { post("BROKE", String(e?.stack ?? e)); post("END"); });
}

const cold = o.cold ? Math.random() : 0, page = `<script>(${spy})(${JSON.stringify({ cold, then: o.then, graphics: o.graphics, map, save: JSON.parse(o.save!) })})</script>`;
let end = () => {}, shoot = async () => {}; const over = new Promise<void>((r) => (end = r));
const server = Bun.serve({ port: 0, idleTimeout: 120, async fetch(r) {
  const { pathname: p } = new URL(r.url);
  if (p === "/__spy") { const [ms, ...line] = (await r.json()) as [number, ...string[]]; if (line[0] === "END") end(); else if (line[0] === "SHOT") await shoot(); else console.log(`  ${String(ms).padStart(6)}  ${line.filter(Boolean).join("  ")}`); return new Response(""); }
  const f = Bun.file(dir + (p === "/" ? "/index.html" : p)); if (!(await f.exists())) return new Response("", { status: 404 });
  return p === "/" ? new Response((await f.text()).replace("<head>", () => `<head>${page}`), { headers: { "content-type": "text/html" } }) : new Response(f);
} }), url = `http://localhost:${server.port}`;
console.log(`${map} in ${o.in}, ${cold ? "cold" : "warm"}, load ${loadavg()[0]!.toFixed(1)}`);
/** every Firefox Playwright has fetched, oldest first: the one it wants may not be among them */
const foxes = () => { const all = join(homedir(), "Library/Caches/ms-playwright"); return readdirSync(all).filter((d) => d.startsWith("firefox-")).sort().map((d) => join(all, d, "firefox/Nightly.app/Contents/MacOS/firefox")); };
let close = async () => {};
if (o.in === "zen") {
  const home = mkdtempSync(join(tmpdir(), "zen-")), z = Bun.spawn(["/Applications/Zen.app/Contents/MacOS/zen", "--headless", "--no-remote", "--profile", home, url], { stdout: "ignore", stderr: "ignore" }); close = async () => { z.kill(); await z.exited; rmSync(home, { recursive: true, force: true }); };
} else {
  const b = o.in === "firefox" ? await firefox.launch({ headless: true, executablePath: foxes().at(-1) }) : await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"] }); close = () => b.close();
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.on("pageerror", (e) => console.log("  page error", e.message)); p.on("console", (m) => { if (m.type() === "error" && !m.text().includes("404")) console.log("  console", m.text().slice(0, 400)); });
  shoot = async () => { if (o.shot) await p.screenshot({ path: o.shot }); }; await p.goto(url, { waitUntil: "commit" }).catch(() => {});
}
await Promise.race([over, Bun.sleep(+o.secs! * 1000).then(() => console.log(`  gave up after ${o.secs} s`))]);
await close(); console.log(`  load ${loadavg()[0]!.toFixed(1)}`); process.exit(0);
