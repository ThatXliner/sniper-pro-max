/** Screenshot helper: bun tools/shot.ts out.png "js to run" [query] */
import { chromium } from "playwright-core";
const [out, js, query = ""] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"] });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
p.on("console", (m) => { if (m.type() === "error" || m.type() === "warning") console.log(m.type(), m.text().slice(0, 1500)); });
p.on("pageerror", (e) => console.log("pageerror", e.message, e.stack?.slice(0, 600)));
await p.goto(`http://localhost:${process.env.PORT ?? 5188}/${query}`);
await p.waitForFunction("window.ready", null, { timeout: 60000 });
const shots = JSON.parse(js!) as string[];
for (const [i, s] of shots.entries()) { const r = await p.evaluate(s); if (r !== undefined) console.log(i, JSON.stringify(r)); await p.screenshot({ path: out!.replace(".png", `-${i}.png`) }); }
await b.close();
