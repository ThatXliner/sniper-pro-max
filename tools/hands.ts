/** Films what your hands do, from the real game, one frame at a time: with `bun run dev` going,
 *  bun tools/hands.ts <outdir> [gun,gun...] [action,action...]. Each action becomes a real-speed .mp4 and a strip of stills with the time on them.
 *  STILLS=20 sets how many stills, FROM=0.2 TO=0.8 films a part, CROP=1 keeps only the part of the picture the gun is in, SIZE=2520x1080 sets the shape of the screen, VIEW=110 how wide you see,
 *  CDP=9222 uses a Chrome that's already open there instead of starting one, and FRESH=1 loads the page again there, PARTS='{"optic":"reddot"}' fits parts, MAP=souk picks a place, STRIP=1 skips the video, SLOW=1 adds one at a quarter of the speed, and POSE=1 writes where the gun was on every frame. */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { chromium } from "playwright-core";
import { KNIVES, RIFLES, SIDEARMS } from "../src/game/config";
const env = process.env, [out = "playtest/hands", guns = "intervention", acts = "bolt,reload"] = process.argv.slice(2), [W, H] = (env.SIZE ?? "1280x720").split("x").map(Number) as [number, number], STILLS = +(env.STILLS ?? 16), D = 1 / 60;
/** What to press and when, in seconds, and how long to watch. `$` is how long the gun takes over it. */
type Take = { secs: string; /** aim first */ aim?: boolean; /** rounds to begin with, when not a full one */ rounds?: number; keys: [at: number, what: "tap" | "press" | "release" | "look", key: string][] };
const RUN: Take["keys"] = [[0, "press", "forward"], [0, "press", "sprint"]];
const TAKES: Record<string, Take> = {
  idle: { secs: "2.5", keys: [] }, bolt: { secs: "g.cycle + 0.25", keys: [[0.05, "tap", "fire"]] }, aimbolt: { secs: "g.cycle + 0.3", aim: true, keys: [[0.05, "tap", "fire"]] }, fire: { secs: "0.9", keys: [[0.05, "press", "fire"], [0.45, "release", "fire"]] },
  reload: { secs: "g.reload + 0.35", rounds: 1, keys: [[0.05, "tap", "reload"]] }, empty: { secs: "g.reload + 0.5", rounds: 0, keys: [[0.05, "tap", "reload"]] }, cut: { secs: "g.reload * 0.35 + 0.9", rounds: 1, keys: [[0.05, "tap", "reload"], [-0.35, "tap", "secondary"]] }, shoot: { secs: "g.reload * 0.35 + 0.9", rounds: 1, keys: [[0.05, "tap", "reload"], [-0.35, "tap", "fire"]] },
  draw: { secs: "0.8", keys: [[0, "tap", "knife"], [0.05, "tap", "primary"]] }, knife: { secs: "1.1", keys: [[0.05, "tap", "melee"]] }, slash: { secs: "2.2", keys: [[0.3, "press", "fire"]] }, nade: { secs: "1.3", keys: [[0.05, "press", "nade"], [0.7, "release", "nade"]] },
  walk: { secs: "2.6", keys: [[0, "press", "forward"], [1.9, "release", "forward"]] }, sprint: { secs: "3", keys: [...RUN, [2.4, "release", "sprint"], [2.4, "release", "forward"]] }, slide: { secs: "2.6", keys: [...RUN, [1.3, "tap", "slide"]] }, jump: { secs: "2.6", keys: [...RUN, [1.2, "tap", "jump"]] }, dive: { secs: "2.6", keys: [...RUN, [1.2, "tap", "dive"]] }, runaim: { secs: "2.6", keys: [...RUN, [1.3, "press", "ads"]] }, turn: { secs: "1.4", keys: [[0.1, "look", "900,0"], [0.35, "look", "0,0"], [0.7, "look", "-500,200"], [0.85, "look", "0,0"]] },
};
mkdirSync(out, { recursive: true });
const b = env.CDP ? await chromium.connectOverCDP(`http://127.0.0.1:${env.CDP}`) : await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] }), p = env.CDP ? b.contexts()[0]!.pages()[0]! : await b.newPage({ viewport: { width: W, height: H } }); if (env.CDP) await p.setViewportSize({ width: W, height: H });
p.setDefaultTimeout(300000); p.on("pageerror", (e) => console.log("pageerror", e.message, e.stack?.slice(0, 600))); p.on("console", (m) => { if (m.text().startsWith("runway")) console.log(m.text()); if (m.type() === "error" && !m.text().includes("404") && !m.text().includes("ERR_FAILED") && !m.text().includes("500")) console.log(m.text().slice(0, 400)); });
await p.route("**/analytics.bryanhu.com/**", (r) => r.abort());
await p.addInitScript(readFileSync(new URL("film/clock.js", import.meta.url), "utf8"));
await p.addInitScript(({ map, view }) => localStorage.setItem("sniper-pro-max", JSON.stringify({ mode: "sandbox", map, view, clips: false, quality: "high", sandbox: { bots: 0, level: "ducks", safe: true, ammo: false, stamina: true, power: true, speed: false } })), { map: env.MAP ?? "rooftops", view: +(env.VIEW ?? 80) });
// the dev server reloads the page when a file changes or it's too busy to answer, which would spoil the take
await p.addInitScript(() => { const Real = WebSocket; window.WebSocket = new Proxy(Real, { construct: (R, [url, kind]) => (String(kind).startsWith("vite") ? Object.assign(new EventTarget(), { send() {}, close() {}, readyState: 1 }) : new R(url, kind)) as WebSocket }); });
const warm = env.CDP && !env.FRESH && await p.evaluate("!!window.film?.ready && !!window.ready").catch(() => false); if (!warm) await p.goto(`http://localhost:${env.PORT ?? 5188}/`); await p.waitForFunction("window.ready", null, { timeout: 300000 });
if (!warm) await p.evaluate(`(async () => {
  const g = game, f = film; await g.load(g.settings.map); g.start(); menu.root.style.display = "none"; document.head.insertAdjacentHTML("beforeend", "<style>#boot { display: none !important } .hud > *:not(.cross) { visibility: hidden }</style>");
  g.audio.play = (cue) => f.heard?.push([f.clip, cue]); 
  // always the same place, with the longest clear run there is
  const V = g.player.pos.constructor, W = g.world.collision; let far = 0; for (const s of g.world.def.spawns.flat()) for (let k = 0; k < 24; k++) { const yaw = k / 24 * Math.PI * 2, d = new V(-Math.sin(yaw), 0, -Math.cos(yaw)), o = new V(...s); let run = Math.min(...[0.35, 1, 1.6].flatMap((y) => [-0.4, 0, 0.4].map((x) => W.cast(o.clone().add(new V(d.z * x, y, -d.x * x)), d, 60)?.distance ?? 60))); for (let m = 1; m < run; m++) { const h = W.cast(o.clone().addScaledVector(d, m).add(new V(0, 0.5, 0)), new V(0, -1, 0), 1); if (!h || Math.abs(h.distance - 0.5) > 0.1) { run = m; break; } } if (run > far + 0.5) { far = run; f.home = { at: o, yaw }; } }
  console.log("runway " + far.toFixed(1)); f.open = f.home.at.clone().add(new f.home.at.constructor(-Math.sin(f.home.yaw), 0, -Math.cos(f.home.yaw)).multiplyScalar(3.5));
  f.once = () => { f.busy = true; g.frame(${D}); f.tick(${1000 * D}); f.clip += ${D}; };
  f.ready = async (gun, parts, take) => {
    f.on = false; const S = g.settings, two = f.second.includes(gun), blade = f.blades.includes(gun); if (two) S.second = gun; else S.pick = Math.max(0, S.loadouts.findIndex((l) => l.rifle === gun)); S.loadouts[S.pick].parts = parts; if (blade) S.loadouts[S.pick].knife = gun;
    g.input.down.clear(); g.slow = 0; g.dress(); g.bring(blade ? 2 : two ? 1 : 0); await new Promise((r) => setTimeout(r, 900)); f.freeze(); g.player.place(take.keys.some((k) => k[2] === "forward") ? f.home.at : f.open, f.home.yaw, 0); g.drop = 0; g.act = { kind: "idle" }; g.recoil.reset(); if (take.aim) g.input.press("ads");
    for (let i = 0; i < 90; i++) f.once(); g.act = { kind: "idle" }; if (take.rounds !== undefined && !blade) g.ammo[g.slot] = Math.min(take.rounds, g.rifle.mag - 1); f.clip = 0; f.heard = []; f.done = new Set(); f.look = [0, 0]; const r = g.rifle; return Function("g", "return " + take.secs)(r);
  };
  f.go = (take) => { const g = game, i = g.input; take.keys.forEach(([t, what, key], n) => { const at = t < 0 ? 0.05 - t * g.rifle.reload : t; if (f.clip < at - 1e-6 || f.done.has(n)) return; f.done.add(n); if (what === "press") i.press(key); else if (what === "release") i.release(key); else if (what === "look") f.look = key.split(",").map(Number); else { i.press(key); f.q.push({ id: 0, at: f.t + 60, run: () => i.release(key) }); } }); i.dx = f.look[0] / 60; i.dy = f.look[1] / 60; f.once(); const h = g.vm.holder, a = g.act; return { t: f.clip, act: a.kind, at: a.kind === "idle" ? 0 : a.t, pos: h.position.toArray(), rot: [h.rotation.x, h.rotation.y, h.rotation.z], gait: g.player.gait, speed: g.player.speed, move: g.player.move.at }; };
})()`);
await p.evaluate(([s, k]) => Object.assign((window as unknown as { film: object }).film, { second: s, blades: k }), [SIDEARMS.map((r) => r.id), KNIVES.map((k) => k.id)]);
const list = guns === "all" ? [...RIFLES, ...SIDEARMS].map((r) => r.id) : guns.split(",");
for (const gun of list) for (const act of acts.split(",")) {
  const take = TAKES[act]!, secs = await p.evaluate(`film.ready(${JSON.stringify(gun)}, ${env.PARTS ?? "{}"}, ${JSON.stringify(take)})`) as number, name = `${out}/${gun}-${act}`, n = Math.round(secs / D), from = Math.round(+(env.FROM ?? 0) * n), to = Math.round(+(env.TO ?? 1) * n), pick = new Map(Array.from({ length: STILLS }, (_, i) => [from + Math.round((i * (to - from - 1)) / (STILLS - 1)), i]));
  const shots: Buffer[] = [], stills: { jpg: Buffer; say: string }[] = [], poses: unknown[] = [];
  for (let i = 0; i < to; i++) {
    const s = await p.evaluate(`film.go(${JSON.stringify(take)})`) as { t: number; act: string; at: number }; poses.push(s); if (i < from || (env.STRIP && !pick.has(i)) || env.POSE === "2") continue;
    await p.evaluate("film.real()"); const jpg = await p.screenshot({ type: "jpeg", quality: 92 }); shots.push(jpg); if (pick.has(i)) stills.push({ jpg, say: `${s.t.toFixed(2)}s ${s.act === "idle" ? "" : `${s.act} ${s.at.toFixed(2)}`}` });
  }
  if (env.POSE) writeFileSync(`${name}.json`, JSON.stringify({ poses, heard: await p.evaluate("film.heard") })); if (!shots.length) continue;
  const film = async (file: string, rate: number) => { const enc = Bun.spawn(["ffmpeg", "-y", "-v", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-r", String(rate), "-i", "-", "-c:v", "libx264", "-preset", "fast", "-crf", "18", "-pix_fmt", "yuv420p", "-r", "60", file], { stdin: "pipe", stderr: "inherit" }); for (const s of shots) enc.stdin.write(s); enc.stdin.end(); await enc.exited; };
  if (!env.STRIP) { await film(`${name}.mp4`, 60); if (env.SLOW) await film(`${name}-slow.mp4`, 15); }
  // labelled in a page, since not every ffmpeg can write words
  const sheet = await (env.CDP ? b.contexts()[0]!.newPage() : b.newPage()); await sheet.setViewportSize({ width: 1600, height: 900 }); sheet.setDefaultTimeout(300000); const crop = env.CROP ? "aspect-ratio: 1.25; object-fit: cover; object-position: 78% 100%;" : ""; await sheet.setContent(`<body style="margin:0;background:#111;display:grid;align-content:start;grid-template-columns:repeat(4,1fr);gap:3px;font:600 15px system-ui">${stills.map((s) => `<div style="position:relative"><img style="width:100%;display:block;${crop}" src="data:image/jpeg;base64,${s.jpg.toString("base64")}"><b style="position:absolute;left:6px;top:4px;color:#fff;text-shadow:0 0 4px #000,0 0 4px #000">${s.say}</b></div>`).join("")}</body>`);
  await sheet.waitForTimeout(60); await sheet.screenshot({ path: `${name}.jpg`, type: "jpeg", quality: 88, fullPage: true }); await sheet.close(); console.log(name, `${secs.toFixed(2)}s`, (await p.evaluate("film.heard.map(([t, c]) => c + '@' + t.toFixed(2)).join(' ')")));
}
if (env.CDP) process.exit(); await b.close();
