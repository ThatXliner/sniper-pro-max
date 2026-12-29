/**
 * Times every graphics setting and writes src/engine/graphics-cost.json, which the menu's words come from: `bun run build && bun tools/graphics-cost.ts [rounds, 6] [map ...]`.
 * It needs Chrome and an otherwise quiet graphics card. Naming maps redoes only those, DRY=1 writes nothing, ONLY=blasts,wear times only those controls and keeps what's there for the rest, and a map that comes out too noisy isn't kept. DIST names a build somewhere else.
 *
 * Each level is timed against all-High right before or after it, with everything else at High, so whatever else the machine is doing falls on both. Frames are asked for BATCH at a time and are done when a pixel of the last can be read back: one at a time, a fifth of it would be the card getting going, which a game that's running never waits for.
 * A flourish that's off when the page loads isn't in the shaders at all (see looks.ts), so a level is timed in a page that loaded without the ones it leaves out, which is how a player has it from the next visit on.
 */
import { cpus, loadavg } from "node:os";
import { chromium, type Page } from "playwright-core";
import { WORTH, type Costs, type Place } from "../src/engine/cost";
import { CONTROL_IDS, CONTROLS, PRESETS, qualityOf, type Graphics } from "../src/engine/graphics";

type V3 = readonly [number, number, number];
/** Standing where players do: with water in sight, in a room, or neither. */
const VIEWS: Record<string, readonly (readonly [Place, from: V3, at: V3])[]> = {
  highwater: [["water", [0, 12, 43], [0, 1.6, 0]], ["water", [5.2, 1.62, 31], [14, 0.6, 37]], ["water", [3.6, 1.62, 23.8], [1.7, 0.1, 26]], ["water", [4.2, 1.62, 37], [2.4, -0.3, 39]], ["inside", [9.2, 1.62, 24.6], [14, 1.1, 20]], ["inside", [-13.2, 1.62, 16.4], [-18, 1, 11]], ["open", [-9.8, 1.62, 53.2], [-14, 0.6, 52]]],
  tollroad: [["open", [22, 7.5, 34], [4, 12, -60]], ["open", [-4.6, 1.62, 100], [-4.8, 1.62, 80]], ["open", [16.4, 1.76, 92], [16.4, 1.76, 56]], ["open", [0, -4.88, 80], [0, -4.88, 40]], ["open", [-13, 1.62, 161], [-7.8, 1.8, 0]], ["open", [0, 1.62, 148], [0.6, 1.62, 131]]],
  blockparty: [["open", [-11, 15.4, 58], [2, 9, 0]], ["open", [1, 1.62, 34], [0, 1.62, 12]], ["open", [-52, 1.62, 101.5], [-31, 1.8, 0]], ["inside", [-18.5, 1.77, 72], [-18.5, 1.4, 58]], ["inside", [-24, 5.05, 64], [-30, 4.3, 57]], ["inside", [58, 1.77, 97], [58, 1.2, 89]], ["inside", [69, 8.35, 92], [58, 7.4, 92]]],
};
const PICTURE = [2560, 1440] as const, /** what Soft comes to on a 1512 by 945 window with two dots to a point, where Full is over the limit in Pipeline.resize */ RETINA_SOFT = { w: 1966, h: 1228 };
const BATCH = 10, TIMES = 3, /** drawn first and not timed, since the card sets itself up in them */ WARM = 4;

const args = process.argv.slice(2), rounds = Number(args.find((a) => /^\d+$/.test(a)) ?? 6), asked = args.filter((a) => a in VIEWS), maps = asked.length ? asked : Object.keys(VIEWS), dist = process.env.DIST ?? "dist", only = process.env.ONLY?.split(",");
const med = (a: number[]) => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2; };
/** Half the range the middle half of them is in. */
const spread = (a: number[]) => { const s = [...a].sort((x, y) => x - y); return (s[Math.floor(s.length * 0.75)]! - s[Math.floor(s.length * 0.25)]!) / 2; };

interface Setup { name: string; g: Graphics; fixed?: typeof RETINA_SOFT; /** in the second of two pages that are the same, to see what comes out when nothing differs */ twin?: boolean }
const SETUPS: Setup[] = [
  ...CONTROL_IDS.flatMap((id) => CONTROLS[id].levels.slice(0, PRESETS.high[id]).map(([level], i): Setup => ({ name: `${id}/${level}`, g: { ...PRESETS.high, [id]: i } }))),
  { name: "preset/medium", g: PRESETS.medium }, { name: "preset/low", g: PRESETS.low }, { name: "retina soft", g: PRESETS.high, fixed: RETINA_SOFT }, { name: "nothing", g: PRESETS.high, twin: true },
].filter((s) => !only || s.name === "nothing" || only.includes(s.name.split("/")[0]!));
const birthOf = ({ g, twin }: Setup) => `${g.rays ? 1 : 0}${g.rich ? 1 : 0}${g.wear}${twin ? "t" : ""}`;

// the clock is only finer than a tenth of a millisecond in a page that shares nothing with others
const server = Bun.serve({ port: 0, async fetch(r) { const p = new URL(r.url).pathname, f = Bun.file(dist + (p === "/" ? "/index.html" : p)); return new Response((await f.exists()) ? f : null, { status: (await f.exists()) ? 200 : 404, headers: { "Cross-Origin-Opener-Policy": "same-origin", "Cross-Origin-Embedder-Policy": "require-corp" } }); } });
const chrome = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--mute-audio", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows"] });
const errors: string[] = [];

async function open(map: string, g: Graphics): Promise<Page> {
  const c = await chrome.newContext({ viewport: { width: PICTURE[0], height: PICTURE[1] }, serviceWorkers: "block" }), p = await c.newPage(); p.on("pageerror", (e) => errors.push(e.message)); p.on("console", (m) => { if (/shader|WebGL|GL_/.test(m.text())) errors.push(m.text().slice(0, 200)); });
  await p.route((u) => u.hostname !== "localhost", (r) => r.abort());
  await p.addInitScript(`localStorage.setItem("sniper-pro-max", ${JSON.stringify(JSON.stringify({ map, graphics: g, auto: false, clips: false }))})`);
  await p.goto(`http://localhost:${server.port}/`); await p.waitForFunction("window.ready", null, { timeout: 300_000 }); await p.waitForTimeout(1500);
  await p.evaluate(`(() => {
    const g = game, pipe = g.pipe, r = pipe.renderer, gl = r.getContext(), px = new Uint8Array(4), c = g.cam; g.show = () => {}; for (const o of g.actors) o.visible = false; window.requestAnimationFrame = () => 0;
    window.pick = async (graphics, quality, fixed) => {
      pipe.fixed = fixed; pipe.setGraphics(graphics); const from = performance.now(), want = JSON.stringify(quality);
      while (JSON.stringify(pipe.quality) !== want || pipe.holds) { if (performance.now() - from > 60000) throw new Error("the settings never took"); await new Promise((r) => setTimeout(r, 5)); }
    };
    window.time = ([, from, at]) => {
      c.fov = 75; c.aspect = innerWidth / innerHeight; c.position.set(...from); c.lookAt(...at); c.updateProjectionMatrix(); c.updateMatrixWorld(); const all = [], asked = [], draw = (n) => { const a = performance.now(); for (let i = 0; i < n; i++) pipe.render(g.scene, c, c.position); const b = performance.now(); r.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return [(performance.now() - a) / n, (b - a) / n]; };
      draw(${WARM}); for (let i = 0; i < ${TIMES}; i++) { const [t, b] = draw(${BATCH}); all.push(t); asked.push(b); }
      return { all, asked, size: pipe.size.toArray(), calls: r.info.render.calls, lost: gl.isContextLost(), error: gl.getError() };
    };
    window.memory = () => { const { x, y } = pipe.size, n = pipe.hdr.samples, s = pipe.shadows.staticRT; return { smoothing: Math.max(n, 1) * x * y * (8 + 4), shadows: s.width * s.height * (4 + 4) }; };
  })()`);
  return p;
}
interface Timed { all: number[]; asked: number[]; size: number[]; calls: number; lost: boolean; error: number }
async function time(p: Page, s: Setup, map: string) {
  await p.evaluate(`pick(${JSON.stringify(s.g)}, ${JSON.stringify(qualityOf(s.g))}, ${JSON.stringify(s.fixed ?? null)})`); const out: { all: number; asked: number }[] = [];
  for (const v of VIEWS[map]!) { const t = await p.evaluate(`time(${JSON.stringify(v)})`) as Timed; if (t.lost || t.error || !t.calls) throw new Error(`${s.name}: nothing was drawn (${t.error})`); out.push({ all: med(t.all), asked: med(t.asked) }); }
  return out;
}

const HIGH: Setup = { name: "high", g: PRESETS.high }, share: Record<string, Record<string, number[]>> = {}, measured: Costs["maps"] = {}, memory: Costs["memory"] = { shadows: {}, smoothing: {} }, loads: number[] = [];
try {
  for (const map of maps) {
    const pages = new Map<string, Page>(); for (const s of [HIGH, ...SETUPS]) if (!pages.has(birthOf(s))) pages.set(birthOf(s), await open(map, s.g));
    const home = pages.get(birthOf(HIGH))!, ratios = new Map(SETUPS.map((s) => [s.name, [] as number[][]])), high: { all: number; asked: number }[][] = [], low: typeof high = [];
    for (let r = 0; r < rounds; r++) {
      const load = loadavg()[0]!; loads.push(load);
      for (const s of r % 2 ? [...SETUPS].reverse() : SETUPS) {
        const p = pages.get(birthOf(s))!, first = (r + SETUPS.indexOf(s)) % 2 === 0; let a, b; if (first) { a = await time(home, HIGH, map); b = await time(p, s, map); } else { b = await time(p, s, map); a = await time(home, HIGH, map); }
        high.push(a); ratios.get(s.name)!.push(b.map((t, i) => t.all / a[i]!.all)); if (s.name === "preset/low") low.push(b);
      }
      console.error(`${map} round ${r + 1} of ${rounds}, load ${load.toFixed(1)}`);
    }
    if (map === maps[0]) for (const id of ["shadows", "smoothing"] as const) for (const [i, [level]] of CONTROLS[id].levels.entries()) { const g = { ...PRESETS.high, [id]: i }; await home.evaluate(`pick(${JSON.stringify(g)}, ${JSON.stringify(qualityOf(g))}, null)`); memory[id][level] = Math.round((await home.evaluate("memory()") as Record<string, number>)[id]! / 1e6); }
    // while asking takes the page less time than drawing takes the card, it's the card that's being timed
    for (const [name, runs] of [["High", high], ["Low", low]] as const) { const row = (k: "all" | "asked") => VIEWS[map]!.map((_, v) => med(runs.map((h) => h[v]![k])).toFixed(1)).join(", "); console.log(`\n${map}: ${name} takes ${row("all")} ms by view, and asking for it ${row("asked")} ms`); }
    for (const { name } of SETUPS) {
      // the middle of the views in each round, then the middle of the rounds
      const by = ratios.get(name)!, each = by.map((views) => med(views)), m = med(each), byView = VIEWS[map]!.map((_, v) => med(by.map((q) => q[v]!)));
      (share[name] ??= {})[map] = byView.map((x) => +x.toFixed(3)); if (name === "nothing") { const of = loads.slice(-rounds).map(Math.round); measured[map] = { views: VIEWS[map]!.map(([place]) => place), noise: +Math.max(Math.abs(m - 1), spread(each)).toFixed(3), load: [Math.min(...of), Math.max(...of)], rounds }; }
      console.log(`${name.padEnd(20)} ${m.toFixed(3)} ±${spread(each).toFixed(3)}   by view ${byView.map((x) => x.toFixed(2)).join(" ")}`);
    }
    for (const p of pages.values()) await p.context().close();
  }
} finally { await chrome.close(); server.stop(true); }
if (errors.length) { console.error("\nthe page complained:", [...new Set(errors)].join("\n")); }
console.log(`\nload ${Math.min(...loads).toFixed(1)} to ${Math.max(...loads).toFixed(1)} on ${cpus().length} cores\nmemory in MB`, JSON.stringify(memory));
const file = "src/engine/graphics-cost.json", kept = JSON.parse(await Bun.file(file).text().catch(() => "{}")) as Partial<Costs>, chip = cpus()[0]!.model, old = kept.chip === chip ? kept : {}, clean = maps.filter((m) => measured[m]!.noise < WORTH);
for (const m of maps) if (!clean.includes(m)) console.log(`${m} was too noisy to keep (${measured[m]!.noise}). Run it again when the machine is quieter`);
/** What this run found for the maps worth keeping, over what was there. */
const over = (name: string, was?: Record<string, number[]>) => ({ ...was, ...(share[name] && Object.fromEntries(clean.map((m) => [m, share[name]![m]!]))) });
const costs: Costs = {
  date: new Date().toISOString().slice(0, 10), chip, picture: PICTURE, maps: only ? old.maps! : { ...old.maps, ...Object.fromEntries(clean.map((m) => [m, measured[m]!])) }, memory: only ? old.memory! : memory,
  levels: Object.fromEntries(CONTROL_IDS.map((id) => [id, Object.fromEntries(CONTROLS[id].levels.slice(0, PRESETS.high[id]).map(([l]) => [l, over(`${id}/${l}`, old.levels?.[id]?.[l])]))])) as Costs["levels"],
  presets: { medium: over("preset/medium", old.presets?.medium), low: over("preset/low", old.presets?.low) }, retinaSoft: over("retina soft", old.retinaSoft),
};
if (process.env.DRY) console.log(JSON.stringify(costs)); else if (clean.length) { await Bun.write(file, `${JSON.stringify(costs, null, 1).replace(/[[{][^[\]{}]*[\]}]/g, (s) => s.replace(/\s+/g, " "))}\n`); console.log(`wrote ${clean.join(", ")} to ${file}`); }
process.exit(0);
