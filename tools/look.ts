/**
 * Photographs a map in the real game, with nobody in it: `bun tools/look.ts <map> <outdir> ["x,y,z>x,y,z" ...] [--only]`.
 * Without views it takes the menu camera, every spawn, the middle of every lane, two from the air and one straight down. Views of your own are added to those, or replace them with --only. They read from>at, in metres.
 * Everything also goes on one contact sheet, `sheet.jpg`. It starts its own dev server unless PORT names one that's up, and bakes a rough light first if the map has none (--draft bakes one anyway).
 */
import { existsSync, mkdirSync } from "node:fs";
import { createServer } from "node:net";
import { chromium } from "playwright-core";
import sharp from "sharp";
import { buildKit, loadMap } from "../src/world/build";
import { CATALOGUE, cardOf } from "../src/world/catalogue";
import { alone } from "./alone";
import { partsOf } from "../src/game/bases";

type V3 = readonly number[];
interface Shot { name: string; from: V3; to: V3; fov: number; clear?: boolean }
const args = process.argv.slice(2).filter((a) => !a.startsWith("--")), flag = (f: string) => process.argv.includes(`--${f}`), [id, out = "playtest/look", ...asked] = args, W = 1280, H = 720;
if (!id || !cardOf(id)) { console.error(`No map called ${id}. There are ${CATALOGUE.map((m) => m.id).join(", ")}.`); process.exit(1); }
const def = await loadMap(id); buildKit(def); mkdirSync(out, { recursive: true });
if (flag("draft") || !existsSync(`public/bake/${partsOf(id).map}.bin`)) { console.log("baking a draft"); const r = Bun.spawnSync(["bun", "tools/bake.ts", id, "--rays", "24", "--step", "2.2"], { stdout: "inherit", stderr: "inherit" }); if (r.exitCode) process.exit(1); }

const { min, max } = def.bounds, mid = [(min[0] + max[0]) / 2, min[1], (min[2] + max[2]) / 2], span = Math.max(max[0] - min[0], max[2] - min[2]), eye = (p: V3): V3 => [p[0]!, p[1]! + 1.62, p[2]!], shots: Shot[] = [];
if (!flag("only")) {
  shots.push({ name: "menu", from: def.menu.pos, to: def.menu.look, fov: 46 });
  shots.push({ name: "above", from: [mid[0]!, max[1] + span * 0.72, mid[2]! + 0.01], to: mid, fov: 75, clear: true }); for (const s of [1, -1]) shots.push({ name: s > 0 ? "air-a" : "air-b", from: [mid[0]! + s * span * 0.42, max[1] + span * 0.2, mid[2]! + s * span * 0.42], to: [mid[0]!, (min[1] + max[1]) / 2 - 3, mid[2]!], fov: 60, clear: true });
  def.lanes.forEach((l, i) => { const m = Math.max(1, Math.floor(l.length / 2)), a = eye(l[m - 1]!), b = eye(l[m]!); shots.push({ name: `lane-${i}`, from: a, to: b, fov: 75 }); });
  def.spawns.forEach((team, t) => team.forEach((s, i) => shots.push({ name: `spawn-${t}-${i}`, from: eye(s), to: [s[0]! * 0.6, s[1]! + 1.8, 0], fov: 75 })));
}
asked.forEach((a, i) => { const [f, t] = a.split(">").map((p) => p.split(",").map(Number)); if (f?.length !== 3 || t?.length !== 3 || [...f, ...t].some(Number.isNaN)) { console.error(`A view reads "x,y,z>x,y,z", not "${a}"`); process.exit(1); } shots.push({ name: `view-${i}`, from: f, to: t, fov: 75 }); });

const up = async (port: number) => { try { return (await fetch(`http://localhost:${port}/`, { signal: AbortSignal.timeout(1500) })).ok; } catch { return false; } }, spare = () => new Promise<number>((r) => { const s = createServer().listen(0, () => { const p = (s.address() as { port: number }).port; s.close(() => r(p)); }); });
let port = Number(process.env.PORT ?? 0), server: ReturnType<typeof Bun.spawn> | null = null;
if (!port || !(await up(port))) { port ||= await spare(); server = Bun.spawn(["bunx", "vite"], { env: { ...process.env, PORT: String(port) }, stdout: "ignore", stderr: "ignore" }); for (let i = 0; i < 100 && !(await up(port)); i++) await Bun.sleep(150); }
await alone("photograph", 4);
const chrome = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--mute-audio"] });
try {
  const p = await chrome.newPage({ viewport: { width: W, height: H } }); p.on("pageerror", (e) => console.log("pageerror", e.message)); await p.route("**/analytics.bryanhu.com/**", (r) => r.abort());
  await p.addInitScript(`localStorage.setItem("sniper-pro-max", JSON.stringify({ map: "${id}", clips: false, auto: false }))`); await p.goto(`http://localhost:${port}/`); await p.waitForFunction("window.ready", null, { timeout: 180_000 });
  // nothing moves by itself from here: each picture is drawn when it's asked for
  await p.evaluate(`(() => { const g = game; g.show = () => {}; for (const o of g.actors) o.visible = false; for (const q of ['#ui', '#boot']) { const e = document.querySelector(q); if (e) e.style.display = 'none'; } const far = g.cam.far; window.shoot = (s) => { const c = g.cam, { look, sky } = g.world.def; g.pipe.setLook(s.clear ? { ...look, fogDensity: 0, haze: 0, shafts: 0 } : look, sky.sunColor); c.fov = s.fov; c.aspect = innerWidth / innerHeight; c.far = s.clear ? 900 : far; c.position.set(...s.from); c.lookAt(...s.to); c.updateProjectionMatrix(); c.updateMatrixWorld(); g.show = () => g.pipe.render(g.scene, c, c.position); return new Promise((r) => { let n = 0; const t = () => (/* it draws nothing while shaders are still being built, and would show the view before */ !g.pipe.holds && ++n > 4 ? r(0) : requestAnimationFrame(t)); requestAnimationFrame(t); }); }; })()`);
  const cells: { input: Buffer; name: string }[] = []; for (const s of shots) { await p.evaluate(`shoot(${JSON.stringify(s)})`); const jpg = await p.screenshot({ path: `${out}/${s.name}.jpg`, type: "jpeg", quality: 88 }); cells.push({ input: jpg, name: s.name }); }
  const cols = Math.min(4, Math.ceil(Math.sqrt(cells.length))), w = 640, h = 360, rows = Math.ceil(cells.length / cols), tag = (t: string) => Buffer.from(`<svg width="${w}" height="${h}"><rect x="0" y="${h - 26}" width="${t.length * 10 + 18}" height="26" fill="#000" fill-opacity="0.6"/><text x="9" y="${h - 8}" font-family="Menlo" font-size="16" fill="#fff">${t}</text></svg>`);
  const small = await Promise.all(cells.map(async (c, i) => ({ input: await sharp(c.input).resize(w, h).composite([{ input: tag(c.name) }]).toBuffer(), left: (i % cols) * w, top: Math.floor(i / cols) * h }))); await sharp({ create: { width: cols * w, height: rows * h, channels: 3, background: "#111" } }).composite(small).jpeg({ quality: 82 }).toFile(`${out}/sheet.jpg`);
  console.log(`${shots.length} pictures and ${out}/sheet.jpg`);
} finally { await chrome.close(); server?.kill(); }
