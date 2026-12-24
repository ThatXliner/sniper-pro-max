/** Films the shots in shots.ts from the real game, one frame at a time, so 1080p60 comes out smooth on any computer: with `bun run dev` going,
 *  bun tools/film/film.ts <outdir> [shot,shot...] [--sheet]. Each shot becomes a silent .mp4 and a .wav of the game's own sound. --sheet only draws a contact sheet, and --seeds looks for rolls of the dice in which everybody meant to fall does. */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { chromium } from "playwright-core";
import { SHOTS as OURS, type Shot } from "./shots";
const args = process.argv.slice(2), list = process.env.FROM, SHOTS: Record<string, Shot> = list ? Object.fromEntries(readFileSync(list, "utf8").trim().split("\n").map((l) => JSON.parse(l))) : OURS, tall = !!process.env.TALL, sheet = args.includes("--sheet"), tries = args.includes("--seeds"), [out = "film", names = ""] = args.filter((a) => !a.startsWith("--")), want = names ? names.split(",") : Object.keys(SHOTS), here = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");
let found = 0; mkdirSync(out, { recursive: true });
const b = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] }), p = await b.newPage({ viewport: tall ? { width: 720, height: 1280 } : { width: 1280, height: 720 }, deviceScaleFactor: sheet ? 1 : 1.5 });
p.on("pageerror", (e) => console.log("pageerror", e.message)); p.on("console", (m) => { if (m.text().startsWith("!")) console.log(m.text()); });
await p.route("**/analytics.bryanhu.com/**", (r) => r.abort());
await p.addInitScript(here("clock.js")); await p.goto(`http://localhost:${process.env.PORT ?? 5188}/`); await p.waitForFunction("window.ready", null, { timeout: 90000 });
await p.evaluate(here("stage.js")); await p.evaluate("film.staged"); await p.evaluate(here("pilot.js")); await p.evaluate(here("tactics.js")); await p.evaluate("menu.root.style.display = 'none'; document.querySelector('#boot')?.remove(); document.head.insertAdjacentHTML('beforeend', '<style>.kit, .stamina { display: none !important } .bare .hud { visibility: hidden }</style>')");
for (const name of want) {
  const s = SHOTS[name]!, go = JSON.stringify({ ...s, from: s.start });
  await p.evaluate(`(async () => { film.on = false; await game.load('${s.map}'); await film.setup(${go}); ${s.js ? `((g) => { ${s.js} })(game);` : ""} })()`);
  // a fight only goes the same way twice after a rehearsal
  if (s.flow) await p.evaluate(`(async () => { await film.play(${s.to}); film.on = false; await film.setup(${go}); })()`);
  await p.evaluate(`document.body.classList.toggle('bare', ${!!s.bare}); film.bare = ${!!s.bare}`);
  if (tries) { for (let seed = 1; seed <= +(process.env.SEEDS ?? 60); seed++) { const r = await p.evaluate(`(async () => { await film.setup({ ...${go}, seed: ${seed} }); ${s.js ? `((g) => { ${s.js} })(game);` : ""} const r = film.dry(${s.to}); film.after?.(); film.after = null; return [r.out, [...document.querySelectorAll('.pop span')].map((e) => e.textContent).join(', ')] })()`) as [{ cast: number; t: number }[], string]; if (r[0].length === s.cast.length) console.log(name, "seed", seed, JSON.stringify(r)); if (r[0].length === s.cast.length && ++found >= +(process.env.ENOUGH ?? 3)) break; } found = 0; continue; }
  const skip = Math.round(s.from * 60), n = Math.round((s.to - s.from) * 60), every = sheet ? 10 : 1; await p.evaluate(`for (let i = 0; i < ${skip}; i++) film.step()`);
  const enc = Bun.spawn(["ffmpeg", "-y", "-v", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-r", "60", "-i", "-", ...(sheet ? ["-vf", `scale=${tall ? 180 : 480}:-1,tile=${tall ? 12 : 4}x${Math.ceil(n / every / (tall ? 12 : 4))}:padding=3`, "-frames:v", "1"] : ["-c:v", "libx264", "-preset", "slow", "-crf", "12", "-pix_fmt", "yuv420p", "-g", "30"]), `${out}/${name}.${sheet ? "jpg" : "mp4"}`], { stdin: "pipe", stderr: "inherit" });
  const fell: string[] = [];
  for (let i = 0; i < n; i += every) {
    const down = await p.evaluate(`(async () => { for (let i = 0; i < ${every}; i++) film.step(); await film.real(); return film.cast.map((c) => c.b.alive ? 0 : 1).join('') })()`) as string; if (fell.at(-1)?.split(" ")[1] !== down) fell.push(`${(i / 60).toFixed(2)} ${down}`);
    enc.stdin.write(await p.screenshot({ type: "jpeg", quality: 97 })); await enc.stdin.flush();
  }
  await p.evaluate('film.after?.(); film.after = null'); enc.stdin.end(); if (s.flow) console.log(JSON.stringify(await p.evaluate('film.kills'))); await enc.exited; const said = await p.evaluate("[...document.querySelectorAll('.pop span')].map((e) => e.textContent).join(', ') + ' | ' + document.querySelector('.multi').textContent");
  if (!sheet) { const raw = `${out}/${name}.f32`; writeFileSync(raw, new Uint8Array(Buffer.from(await p.evaluate(`film.mix(${s.from}, ${n / 60})`) as string, "base64"))); Bun.spawnSync(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", "48000", "-ac", "2", "-i", raw, "-c:a", "pcm_s24le", `${out}/${name}.wav`]); Bun.spawnSync(["rm", raw]); }
  console.log(name, n, "frames; down:", fell.join(" → "), ";", said);
}
await b.close();
