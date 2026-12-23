/** Drives the real game in Chrome: bun tools/play.ts <outdir> <script.json>. Each step is {js?, wait?, shot?}. */
import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
const [out, file, query = ""] = process.argv.slice(2);
const steps = JSON.parse(readFileSync(file!, "utf8")) as { js?: string; wait?: number; shot?: string }[];
const b = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"] });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
p.on("console", (m) => { if (m.type() !== "log" || m.text().startsWith("!")) console.log(m.type(), m.text().slice(0, 900)); });
p.on("pageerror", (e) => console.log("pageerror", e.message, e.stack?.slice(0, 500)));
await p.goto(`http://localhost:${process.env.PORT ?? 5188}/${query}`);
await p.waitForFunction("window.ready", null, { timeout: 60000 });
for (const s of steps) { if (s.js) { const r = await p.evaluate(s.js); if (r !== undefined && r !== null) console.log(JSON.stringify(r)); } if (s.wait) await p.waitForTimeout(s.wait); if (s.shot) await p.screenshot({ path: `${out}/${s.shot}.jpg`, type: "jpeg", quality: 88 }); }
await b.close();
