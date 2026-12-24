/** Films the bots without playing: `bun tools/watch.ts <map> <seconds> <out.mp4> [eyes] [difficulty] [flow]`. Follows whichever enemy is doing the most with its legs, or with `eyes` stands where you'd stand and looks at whoever's in view. The game is stepped a frame at a time, so the video runs at full speed however busy the machine is. Needs `bun run dev`, on PORT. */
import { chromium } from "playwright-core";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
const [map = "souk", secs = "20", out = "playtest/watch.mp4", view = "chase", difficulty = "promax", legs = "classic"] = process.argv.slice(2), dir = `${out}.frames`, FPS = 30;
const b = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] }), p = await b.newPage({ viewport: { width: 1280, height: 720 } }), errors: string[] = [];
p.on("pageerror", (e) => errors.push(e.message)); p.on("console", (m) => { if (m.type() === "error" && !/Failed to load resource/.test(m.text())) errors.push(m.text().slice(0, 200)); });
await p.addInitScript(`localStorage.setItem("sniper-pro-max", JSON.stringify({ map: "${map}", difficulty: "${difficulty}", mode: "endless", legs: "${legs}", tool: "none" }))`);
await p.goto(`http://localhost:${process.env.PORT ?? 5188}/`); await p.waitForFunction("window.ready", null, { timeout: 120000 }); mkdirSync(dir, { recursive: true });
await p.evaluate(`(async () => {
  const g = game, V = g.player.pos.constructor, w = g.world.collision, eyes = ${view === "eyes"}; Object.assign(g.settings, { map: "${map}", difficulty: "${difficulty}", mode: "endless", legs: "${legs}", ...(eyes ? { view: 58 } : {}) }); const frame = g.frame.bind(g); g.frame = () => {}; g.start(); if (!eyes) g.self.hurt = () => false; document.querySelector("#ui").style.display = eyes ? "" : "none";
  const cam = g.cam.clone(), draw = g.pipe.render.bind(g.pipe), want = new V(), at = new V(), look = new V(), tmp = new V(); cam.fov = 62; let who = null, since = 0, side = 1, first = true, yaw = 0, watched = null;
  // the camera trails whoever it follows and never sits inside a wall
  const busy = (b) => (b.alive ? (b.move !== "ground" ? 3 : 0) + Math.hypot(b.vel.x, b.vel.z) * 0.3 + (b.feet?.trick ? 2 : 0) : -9);
  const chase = (dt) => {
    since += dt; const foes = g.squad.enemies, best = [...foes].sort((a, b) => busy(b) - busy(a))[0]; if (!who || (!who.alive && (since += dt * 2) > 2.5) || (since > 2.5 && busy(who) < 2.5 && busy(best) > 3.5)) { who = best; since = 0; first = true; }
    const c = who.pos.clone().setY(who.pos.y + 1.2), sp = Math.hypot(who.vel.x, who.vel.z); if (sp > 2) { const y = Math.atan2(-who.vel.x, -who.vel.z); yaw = first ? y : yaw + Math.atan2(Math.sin(y - yaw), Math.cos(y - yaw)) * (1 - Math.exp(-2.2 * dt)); }
    let far = 0, pick = 0; for (const a of [0.45, -0.45, 0.1, 0.9, -0.9]) { const d = new V(Math.sin(yaw + a), 0.32, Math.cos(yaw + a)).normalize(), h = w.cast(c, d, 5.2, 0, true), L = h ? h.distance - 0.3 : 5.2; if (L > far + 0.6) { far = L; pick = a; } } want.copy(c).addScaledVector(new V(Math.sin(yaw + pick), 0.32, Math.cos(yaw + pick)).normalize(), Math.max(0.8, far));
    const k = first ? 1 : 1 - Math.exp(-7 * dt); at.lerp(want, k); look.lerp(c, first ? 1 : 1 - Math.exp(-14 * dt)); first = false; const back = tmp.subVectors(at, look), L = back.length(), h = w.cast(look, back.normalize(), L, 0, true); cam.position.copy(look).addScaledVector(back, h ? Math.max(0.5, h.distance - 0.25) : L); cam.lookAt(look); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  };
  if (!eyes) g.pipe.render = (s, _c, f) => { g.vm.root.visible = false; draw(s, cam, cam.position); };
  let home = 0, bored = 0; window.log = []; window.step = (dt) => {
    const pl = g.player, d = g.input.down; g.self.hp = 100; if (g.self.alive) g.self.hurt = () => false; if (!g.self.alive) { d.clear(); g.spawn(true); }
    if (eyes) {
      // stands in the open and turns to look, no faster than a hand would
      const eye = pl.eyePos(), seen = g.squad.enemies.filter((b) => b.alive && b.pos.distanceTo(pl.pos) < 26 && Math.abs(b.pos.y - pl.pos.y) < 6 && w.clear(eye, b.head(new V())) && w.clear(eye, b.chest(new V()))).sort((a, b) => a.pos.distanceTo(pl.pos) - b.pos.distanceTo(pl.pos)); if (!watched?.alive || !seen.includes(watched)) watched = seen[0] ?? null;
      if (watched) { const t = watched.chest(new V()).sub(eye), y = Math.atan2(-t.x, -t.z), k = 1 - Math.exp(-9 * dt); pl.yaw += Math.atan2(Math.sin(y - pl.yaw), Math.cos(y - pl.yaw)) * k; pl.pitch += (Math.atan2(t.y, Math.hypot(t.x, t.z)) - pl.pitch) * k; d.delete("forward"); bored = 0; }
      else if ((bored += dt) > 1.2) {
        // nobody about: over to somewhere with one of them out in the open in front of it
        bored = 0; const from = (q) => new V(q[0], q[1] + 1.6, q[2]), all = [...g.world.def.lanes.flat(), ...g.world.def.posts.map((o) => o.peek)], shows = all.flatMap((q) => g.squad.enemies.filter((b) => { const L = b.alive ? b.pos.distanceTo(from(q)) : 0; return L > 8 && L < 18 && w.clear(from(q), b.chest(new V())) && w.clear(from(q), b.pos.clone().setY(b.pos.y + 0.4)); }).map((b) => ({ q, b, n: busy(b) }))).sort((a, b) => b.n - a.n)[0];
        if (shows) { const { q, b } = shows; home = Math.atan2(-(b.pos.x - q[0]), -(b.pos.z - q[2])); pl.spawn(new V(q[0], q[1] + 0.1, q[2]), home); }
      }
      else { pl.yaw += Math.atan2(Math.sin(home - pl.yaw), Math.cos(home - pl.yaw)) * (1 - Math.exp(-3 * dt)); pl.pitch *= 0.95; }
    } else { chase(dt); }
    frame(dt); if (who) log.push([who.id, who.brain.do, who.move, who.feet?.trick, Math.hypot(who.vel.x, who.vel.z).toFixed(1)].join(" "));
  };
  // out in the open, where the most of the map near it can be seen
  if (eyes) { const up = (q) => new V(q[0], q[1] + 1.6, q[2]), near = (q) => g.world.def.posts.filter((o) => { const L = up(o.peek).distanceTo(up(q)); return L > 7 && L < 32 && w.clear(up(q), up(o.peek)); }), spots = g.world.def.lanes.flat().map((q) => ({ q, near: near(q) })).sort((a, b) => b.near.length - a.near.length), { q, near: all } = spots[0], c = all.reduce((c, o) => c.add(up(o.peek)), new V()).divideScalar(all.length || 1); home = Math.atan2(-(c.x - q[0]), -(c.z - q[2])); g.player.spawn(new V(q[0], q[1] + 0.1, q[2]), home); }
  for (let k = 0; k < 180; k++) step(1 / 60); g.hud.tip([]);
})()`);
const log: string[] = []; for (let f = 0; f < +secs * FPS; f++) { log.push(await p.evaluate(`(() => { step(1 / 60); step(1 / 60); return log.at(-1) ?? ""; })()`) as string); await p.screenshot({ path: `${dir}/${String(f).padStart(5, "0")}.jpg`, type: "jpeg", quality: 88 }); }
await b.close(); writeFileSync(`${out}.txt`, log.map((l, i) => `${(i / FPS).toFixed(2)} ${l}`).join("\n"));
Bun.spawnSync(["ffmpeg", "-y", "-loglevel", "error", "-framerate", String(FPS), "-i", `${dir}/%05d.jpg`, "-c:v", "libx264", "-crf", "20", "-pix_fmt", "yuv420p", out]); if (!process.env.KEEP) rmSync(dir, { recursive: true }); console.log(out, errors.length ? errors : "no errors");
