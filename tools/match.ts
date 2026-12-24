/** Plays whole matches in headless Chrome and measures them: bun tools/match.ts <roam|camp> <chill|normal|sharp> [seconds] [map] [rifle] [spot]. SHARP=1 plays with quicker hands. Prints one line of JSON. A camper sits on the spot whose view is the nth widest, 0 the most open. */
import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
const [style = "roam", difficulty = "normal", secs = "180", map = "souk", rifle = "intervention", nth = "0"] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } }), errors: string[] = [];
p.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 300)); }); p.on("pageerror", (e) => errors.push(e.message));
await p.goto(`http://localhost:${process.env.PORT ?? 5188}/`); await p.waitForFunction("window.ready", null, { timeout: 60000 });
const got = await p.evaluate(`(async () => {
  const s = game.settings; Object.assign(s, { map: '${map}', difficulty: '${difficulty}', mode: 'endless' }); s.pick = s.loadouts.findIndex((l) => l.rifle === '${rifle}'); await game.load(s.map); game.start();
  ${readFileSync(new URL("./driver.js", import.meta.url), "utf8")}
  const V = game.player.pos.constructor, v = (a, y = 0) => new V(a[0], a[1] + y, a[2]), w = game.world, posts = w.def.posts;
  // spots on your side by how many of the other side's they look at; a camper starts every life on theirs, so the numbers are about the camping
  const views = (q) => posts.filter((o) => o.team === 1 && v(o.peek).distanceTo(v(q.peek)) > 12 && w.collision.clear(v(q.peek, 1.62), v(o.peek, 1.5))), best = posts.filter((q) => q.team === 0).map((q) => [q, views(q)]).sort((a, b) => b[1].length - a[1].length)[${+nth}];
  const at = v(best[0].peek), look = best[1].reduce((c, o) => c.add(v(o.peek)), new V()).divideScalar(best[1].length), camp = ${style === "camp"};
  auto(true, ${process.env.SHARP ? "{ turn: 14, err: 0.004, react: 0.12 }" : "{ turn: 6, err: 0.008, react: 0.3 }"}, camp ? { at, look } : null);
  const m = { hits: [], took: 0, behind: 0, near: 0, aimed: 0, watched: 0, home: 0, gaps: [], slow: 0, frames: 0, fell: 0, unseen: 0, silent: 0, stood: 0, strolled: 0 }, life = new Map(), inside = new Set(); let was = 100, born = 0, clean = false, alive = false, spot = game.player.pos.clone(), t0 = performance.now(), prev = t0;
  await new Promise((done) => { const tick = (t) => {
    const dt = (t - prev) / 1000; prev = t; m.frames++; if (dt > 0.025) m.slow++;
    const me = game.self, pl = game.player, eye = pl.eyePos();
    // how each of them went down: had it seen us, had it fired at us, was it standing still or walking its route
    for (const e of game.squad.enemies) { let l = life.get(e.id); if (e.alive) { if (!l || l.n !== e.life) life.set(e.id, (l = { n: e.life, saw: false, shot: false, mag: e.mag })); if (e.target === me) { l.saw = true; if (e.mag < l.mag) l.shot = true; } l.mag = e.mag; l.speed = Math.hypot(e.vel.x, e.vel.z); l.walk = e.brain.do === "travel" && !e.brain.bolt; } else if (l && !l.gone) { l.gone = true; if (e.wound?.by === me) { m.fell++; if (!l.saw) m.unseen++; if (!l.shot) m.silent++; if (l.speed < 0.6) m.stood++; else if (l.walk) m.strolled++; } } }
    if (me.alive && !alive) { born = t; clean = true; was = 100; if (camp) { pl.spawn(at.clone().setY(at.y + 0.05), Math.atan2(-(look.x - at.x), -(look.z - at.z))); } } alive = me.alive;
    if (me.hp < was - 0.5) { m.took += was - Math.max(0, me.hp); if (clean) { m.hits.push((t - born) / 1000); clean = false; } } was = me.hp;
    if (!camp) spot = pl.pos; const home = me.alive && (!camp || Math.hypot(at.x - pl.pos.x, at.z - pl.pos.z) < 3); if (camp) spot = at;
    if (home) { m.home += dt; let aiming = 0; for (const e of game.squad.enemies) { const near = e.alive && e.pos.distanceTo(spot) < 14, key = e.id; if (near && !inside.has(key)) { inside.add(key); m.near++; } if (!e.alive || e.pos.distanceTo(spot) > 18) inside.delete(key);
      if (e.alive) { const a = Math.atan2(-(pl.pos.x - e.pos.x), -(pl.pos.z - e.pos.z)); if (Math.abs(Math.atan2(Math.sin(a - e.yaw), Math.cos(a - e.yaw))) < 0.14 && w.collision.clear(eye, e.head(new V()))) aiming++; } } m.watched += aiming * dt; if (aiming) m.aimed += dt; }
    if (t - t0 < ${+secs * 1000}) requestAnimationFrame(tick); else done(); }; requestAnimationFrame(tick); });
  auto(false); const avg = (a) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null, r = (x) => x === null ? null : +x.toFixed(2), S = game.score;
  return { kills: S.kills, deaths: S.deaths, streak: S.best, multi: S.bestMulti, damagePerMin: r(m.took / m.home * 60), firstHit: r(avg(m.hits)), nearPerMin: r(m.near / m.home * 60), aimedAt: r(m.aimed / m.home), enemiesAiming: r(m.watched / m.home), diedUnaware: r(m.unseen / m.fell), diedSilent: r(m.silent / m.fell), diedStanding: r(m.stood / m.fell), diedStrolling: r(m.strolled / m.fell), homeShare: r(m.home / ${secs}), fps: r(m.frames / ${secs}), slowFrames: m.slow };
})()`);
console.log(JSON.stringify({ style, difficulty, map, rifle, spot: +nth, ...(got as object), errors })); await b.close();
