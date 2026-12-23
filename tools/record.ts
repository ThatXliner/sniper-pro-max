/** Records the game's own mix while a scripted player fights: bun tools/record.ts <driver.js> <out.webm> [map] [seconds] */
import { chromium } from "playwright-core";
import { readFileSync, writeFileSync } from "node:fs";
const [driver, out, map = "souk", secs = "40"] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
p.on("pageerror", (e) => console.log("pageerror", e.message));
await p.goto(`http://localhost:${process.env.PORT ?? 5188}/`); await p.waitForFunction("window.ready", null, { timeout: 60000 });
const data = await p.evaluate(`(async () => {
  await game.audio.start(); game.settings.map = '${map}'; await game.load('${map}');
  const rec = new MediaRecorder(new MediaStream([...game.audio.record().getTracks(), ...document.querySelector('#view').captureStream(30).getVideoTracks()]), { mimeType: 'video/webm;codecs=vp9,opus', videoBitsPerSecond: 9e6, audioBitsPerSecond: 160000 }), parts = [];
  rec.ondataavailable = (e) => parts.push(e.data); rec.start(1000);
  game.start(); ${readFileSync(driver!, "utf8")}; auto(true, { turn: 6, err: 0.008, react: 0.3 });
  await new Promise((r) => setTimeout(r, ${+secs * 1000})); const done = new Promise((r) => (rec.onstop = r)); rec.stop(); await done;
  const a = new Uint8Array(await new Blob(parts).arrayBuffer()); let s = ''; for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode(...a.subarray(i, i + 32768)); return btoa(s);
})()`) as string;
writeFileSync(out!, new Uint8Array(Buffer.from(data, "base64"))); await b.close();
