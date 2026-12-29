/**
 * Looks at explosions in a built game, a moment at a time: `bunx vite build`, then `bun tools/blasts.ts strip dist quarry out.jpg`.
 *   strip <dist> <map> <out.jpg>   one blast in a row of moments. `--far 60` stands that many metres off, `--what impact|firework|bfg|muzzle` sets off something else
 *   cost <dist> <map>              milliseconds a frame takes, the card's share included, through ten explosions close by, and what the page's own share of that is
 *   hides <dist> <map>             how far a dark figure just behind it still stands out from what's behind them, from 1 for all the way to 0, at each moment
 * `--graphics low` picks a preset. Give it two builds with a comma between, before,after, and each round of `cost` and `hides` takes them in turn, so whatever else the Mac is doing falls on both.
 */
import { chromium, type Page } from "playwright-core";
import { loadavg } from "node:os";
import { parseArgs } from "node:util";
import sharp from "sharp";
import { PRESETS, type PresetId } from "../src/engine/graphics";
import { alone } from "./alone";

const { values: o, positionals: [mode = "strip", dists = "dist", map = "quarry", out = "blast.jpg"] } = parseArgs({ allowPositionals: true, options: { far: { type: "string", default: "6" }, what: { type: "string", default: "frag" }, graphics: { type: "string", default: "high" }, rounds: { type: "string", default: "3" }, zoom: { type: "string", default: "1" } } });
const MOMENTS = [0.03, 0.08, 0.16, 0.3, 0.5, 0.8, 1.2, 1.8, 2.6, 4], graphics = PRESETS[o.graphics as PresetId];
await alone("photograph", 1);
const chrome = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--mute-audio"] }), servers: ReturnType<typeof Bun.serve>[] = [];

/** Runs in the page: stops the game's own clock, finds somewhere open and hands back what's needed to play a blast by hand. */
function stage({ far, zoom }: { far: number; zoom: number }) {
  const g = (window as any).game, w = g.world, V = g.cam.position.constructor, solid = w.collision; let seed = 1; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  g.show = () => {}; for (const a of g.actors) a.visible = a === g.fx.group || a === g.mess.group; for (const q of ["#ui", "#boot"]) { const e = document.querySelector<HTMLElement>(q); if (e) e.style.display = "none"; }
  const spots = w.def.lanes.flat().map((p: number[]) => solid.cast(new V(p[0], p[1]! + 1, p[2]), new V(0, -1, 0), 3)?.point).filter(Boolean); let best: any = null, miss = Infinity;
  for (const p of spots) for (let i = 0; i < 24; i++) for (const up of far > 20 ? [1.6, 4, 9] : [1.6]) {
    const a = (i / 24) * Math.PI * 2, eye = new V(p.x + Math.cos(a) * far, p.y + up, p.z + Math.sin(a) * far), mid = new V(p.x, p.y + 0.9, p.z), top = new V(p.x, p.y + 2.6, p.z); if (!solid.clear(eye, mid) || !solid.clear(eye, top) || !solid.clear(eye, new V(p.x, p.y + 0.3, p.z))) continue;
    const back = solid.cast(mid, mid.clone().sub(eye).normalize(), 30)?.distance ?? 30, bad = Math.abs(back - 7) + up; if (bad < miss) { miss = bad; best = { at: p.clone().add(new V(0, 0.05, 0)), eye }; }
  }
  if (!best) throw new Error("nowhere to stand"); const { at, eye } = best, cam = g.cam; cam.fov = 60 / zoom; cam.aspect = innerWidth / innerHeight; cam.position.copy(eye); cam.lookAt(at.x, at.y + 1.1, at.z); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  const time = g.pipe.volume.material.uniforms.uTime, gl = g.pipe.renderer.getContext(), dot = new Uint8Array(4), way = at.clone().sub(eye).setY(0).normalize();
  const go = (what: string) => {
    if (what === "bfg") { const h = solid.cast(eye, at.clone().add(new V(0, 0.4, 0)).sub(eye).normalize(), 90); g.fx.impact(h.point, h.normal, "stone", 1.7); } else if (what === "muzzle") g.fx.muzzle(at.clone().add(new V(0, 1.2, 0)), new V(-way.z, 0, way.x), 1.5); else if (what === "firework") g.mess.burst(at, new V(0, 1, 0), 0x23b7ff); else g.fx.explode(at.clone(), what === "impact" ? 0.7 : 1);
  };
  const step = (dt: number) => { time.value += dt; g.mess.update(dt); g.fx.update(dt); g.panes.update(dt); }, draw = () => { g.world.glazing.show(g.panes); g.pipe.setFlash(g.fx.flash.position, g.fx.flash.intensity); g.pipe.render(g.scene, cam, cam.position); }, wait = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, dot);
  (window as any).lab = { g, V, at, eye, way, cam, gl, go, step, draw, wait, reseed: (n: number) => (seed = n) }; draw(); return { at: at.toArray(), eye: eye.toArray(), back: miss };
}
async function open(dir: string): Promise<Page> {
  const server = Bun.serve({ port: 0, idleTimeout: 120, async fetch(r) { const p = new URL(r.url).pathname, f = Bun.file(dir + (p === "/" ? "/index.html" : p)); return (await f.exists()) ? new Response(f) : new Response("", { status: 404 }); } }); servers.push(server);
  const p = await chrome.newPage({ viewport: { width: 1280, height: 720 } }); p.on("pageerror", (e) => console.log("page error", e.message)); p.on("console", (m) => { if (m.type() === "error" && !m.text().includes("404") && !m.text().includes("Failed to load")) console.log("console", m.text().slice(0, 600)); }); await p.route("**/analytics.bryanhu.com/**", (r) => r.abort());
  await p.addInitScript(`localStorage.setItem("sniper-pro-max", ${JSON.stringify(JSON.stringify({ map, clips: false, graphics, auto: false }))})`); await p.goto(`http://localhost:${server.port}/`); await p.waitForFunction("window.ready && !document.querySelector('#boot:not(.out)')", null, { timeout: 180_000 });
  console.log(dir, JSON.stringify(await p.evaluate(stage, { far: +o.far!, zoom: +o.zoom! })), "shaders", await p.evaluate("game.pipe.renderer.info.programs.length")); return p;
}
const middle = (a: number[]) => a.toSorted((x, y) => x - y)[a.length >> 1]!, f = (n: number) => n.toFixed(2).padStart(7);
try {
  const pages: [string, Page][] = []; for (const d of dists.split(",")) pages.push([d, await open(d)]);
  if (mode === "strip") {
    const w = 640, h = 360, cols = 5, tag = (t: string) => Buffer.from(`<svg width="110" height="26"><rect width="110" height="26" fill="#000" fill-opacity="0.6"/><text x="9" y="18" font-family="Menlo" font-size="16" fill="#fff">${t}</text></svg>`);
    for (const [i, [, p]] of pages.entries()) {
      await p.evaluate(`lab.reseed(5); lab.go(${JSON.stringify(o.what)}); window.t = 0`); const cells: { input: Buffer; left: number; top: number }[] = [];
      for (const [n, t] of MOMENTS.entries()) { await p.evaluate(`while (t < ${t} - 1e-6) { const dt = Math.min(1 / 60, ${t} - t); lab.step(dt); t += dt; } lab.draw()`); cells.push({ input: await sharp(await p.screenshot({ type: "png" })).resize(w, h).composite([{ input: tag(`${t} s`), left: 0, top: 0 }]).toBuffer(), left: (n % cols) * w, top: Math.floor(n / cols) * h }); }
      const to = pages.length > 1 ? out.replace(/(\.\w+)$/, `-${i ? "after" : "before"}$1`) : out; await sharp({ create: { width: cols * w, height: Math.ceil(cells.length / cols) * h, channels: 3, background: "#111" } }).composite(cells).jpeg({ quality: 88 }).toFile(to); console.log(to);
    }
  } else if (mode === "cost") {
    const all = new Map<string, { worst: number[]; mean: number[]; idle: number[]; own: number[]; ownWorst: number[]; ownMost: number[] }>(pages.map(([d]) => [d, { worst: [], mean: [], idle: [], own: [], ownWorst: [], ownMost: [] }]));
    for (let r = 0; r < +o.rounds!; r++) for (const [d, p] of r % 2 ? pages.toReversed() : pages) {
      const got = (await p.evaluate(`(() => { const { go, step, draw, wait } = lab, idle = [], worst = [], all = [], own = []; const one = (f) => { const a = performance.now(); f?.(); step(1 / 60); const b = performance.now(); draw(); wait(); return [performance.now() - a, b - a]; };
        lab.reseed(${r + 7}); for (let i = 0; i < 300; i++) step(1 / 30); for (let i = 0; i < 10; i++) one(); for (let i = 0; i < 90; i++) idle.push(one()[0]);
        for (let n = 0; n < 10; n++) { let most = 0; for (let i = 0; i < 90; i++) { const [ms, mine] = one(i ? null : () => go(${JSON.stringify(o.what)})); most = Math.max(most, ms); all.push(ms); own.push(mine); } worst.push(most); } return { idle, worst, all, own }; })()`)) as Record<"idle" | "worst" | "all" | "own", number[]>, a = all.get(d)!, mean = (x: number[]) => x.reduce((s, v) => s + v, 0) / x.length;
      a.idle.push(middle(got.idle)); a.mean.push(mean(got.all)); a.worst.push(...got.worst); a.own.push(mean(got.own)); a.ownWorst.push(Math.max(...got.own)); for (let i = 0; i < got.own.length; i += 90) a.ownMost.push(Math.max(...got.own.slice(i, i + 90)));
    }
    console.log(`${map}, ${o.graphics}, ${o.what} at ${o.far} m, ${o.rounds} rounds of ten, load ${loadavg()[0]!.toFixed(0)}. Milliseconds:\n   idle    mean   worst (middle of each blast's)   worst of all   page's own mean / middle of each blast's worst / worst`);
    for (const [d, a] of all) console.log(`${f(middle(a.idle))} ${f(middle(a.mean))} ${f(middle(a.worst))} ${" ".repeat(24)} ${f(Math.max(...a.worst))} ${" ".repeat(8)} ${f(middle(a.own))} / ${f(middle(a.ownMost))} / ${f(Math.max(...a.ownWorst))}   ${d}`);
  } else {
    const times = [...Array(26)].map((_, i) => +(0.05 + i * 0.1).toFixed(2)), rows: string[] = [`seconds  ${times.map((t) => t.toFixed(2)).join(" ")}`];
    for (const [d, p] of pages) {
      const got = (await p.evaluate(`(() => { const { g, V, at, way, cam, gl, go, step, draw } = lab, m0 = g.world.group.children.find((c) => c.isMesh), Mesh = m0.constructor; let mat = null; g.gadgets.group.traverse((o) => { if (o.material?.isMeshBasicMaterial) mat ??= o.material; }); mat = mat.clone(); mat.side = 2; mat.color.setScalar(0.02);
        const G = g.fx.holes.geometry, who = new Mesh(G, mat); who.scale.set(1.6, 1.8, 1); who.position.copy(at).addScaledVector(way, 1.2); who.position.y += 0.95; who.lookAt(cam.position.x, who.position.y, cam.position.z); g.scene.add(who); who.updateMatrixWorld();
        const W = gl.drawingBufferWidth, H = gl.drawingBufferHeight, c = [[-0.5, -0.5], [0.5, 0.5]].map(([x, y]) => new V(x, y, 0).applyMatrix4(who.matrixWorld).project(cam)), x0 = Math.round((Math.min(c[0].x, c[1].x) * 0.5 + 0.5) * W), x1 = Math.round((Math.max(c[0].x, c[1].x) * 0.5 + 0.5) * W), y0 = Math.round((c[0].y * 0.5 + 0.5) * H), y1 = Math.round((c[1].y * 0.5 + 0.5) * H), w = x1 - x0, h = y1 - y0, buf = [new Uint8Array(w * h * 4), new Uint8Array(w * h * 4)];
        const shows = () => { [true, false].forEach((on, i) => { who.visible = on; draw(); gl.readPixels(x0, y0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, buf[i]); }); let s = 0; for (let i = 0; i < buf[0].length; i += 4) s += Math.abs(buf[1][i + 1] - buf[0][i + 1]); return s / (w * h); };
        for (let i = 0; i < 300; i++) step(1 / 30); const plain = shows(), sums = ${JSON.stringify(times)}.map(() => 0), N = 5;
        for (let n = 0; n < N; n++) { lab.reseed(n * 31 + 3); at.x += n * 0.01; go(${JSON.stringify(o.what)}); let t = 0; ${JSON.stringify(times)}.forEach((to, k) => { while (t < to - 1e-6) { step(1 / 60); t += 1 / 60; } sums[k] += shows() / plain / N; }); for (let i = 0; i < 300; i++) step(1 / 30); } g.scene.remove(who); return sums; })()`)) as number[];
      rows.push(`${got.map((v) => v.toFixed(2)).join(" ")}  ${d}`);
    }
    console.log(`${map}, ${o.graphics}, ${o.what} at ${o.far} m: how much of somebody 1.2 m behind it shows\n${rows.join("\n")}`);
  }
} finally { await chrome.close(); for (const s of servers) void s.stop(true); }
process.exit(0);
