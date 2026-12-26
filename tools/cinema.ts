/** Clips to judge the outside camera by. With `LIVE_PORT=8183 PORT=5283 bunx vite` going and the same PORT here:
 *  bun tools/cinema.ts record <dir> [map,map] [seed] plays matches in headless Chrome, faster than they'd run, and keeps what the game would keep.
 *  bun tools/cinema.ts judge <dir> [director.ts] says how well a director shows every kill in them, without a browser.
 *  bun tools/cinema.ts film <dir> <outdir> <name,name> saves them the way the game does, with a strip of frames beside each. */
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import * as THREE from "three";
import { chromium } from "playwright-core";
import { Collision } from "../src/engine/world";
import type { Film as Now } from "../src/game/director";
import { FLAG, between, last, read, unpack, type Story } from "../src/game/tape";
import { buildKit, loadMap } from "../src/world/build";
import { CATALOGUE } from "../src/world/catalogue";

const [what = "judge", dir = "playtest/clips", a, b] = process.argv.slice(2), here = (f: string) => readFileSync(new URL(f, import.meta.url), "utf8");
interface Card { name: string; id: string; map: string; from: number; to: number; kind: string; caption: string; mine: boolean; style: string }
const cards = () => readdirSync(dir).filter((f) => f.endsWith(".json")).map((f) => JSON.parse(readFileSync(`${dir}/${f}`, "utf8")) as Card).sort((x, y) => (x.name < y.name ? -1 : 1));
async function page() {
  const c = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"] }), p = await c.newPage({ viewport: { width: 1280, height: 720 } });
  p.on("pageerror", (e) => console.log("pageerror", e.message)); p.on("console", (m) => { if (m.text().startsWith("!")) console.log(m.text()); }); await p.route("**/analytics.bryanhu.com/**", (r) => r.abort());
  if (what === "record") await p.addInitScript(here("film/clock.js")); await p.goto(`http://localhost:${process.env.PORT ?? 5188}/`, { timeout: 180000 }); await p.waitForFunction("window.ready", null, { timeout: 180000 }); return { c, p };
}

// ---- playing ----------------------------------------------------------------
/** Ways to play, so there's some of everything: who holds the mouse, with what, and how long for. */
const STYLES: { name: string; how: "flow" | "hunt" | "camp" | "blade" | "bomb" | "wall"; gun: string; level: string; secs: number; take?: number }[] = [
  { name: "flow", how: "flow", gun: "scout", level: "chill", secs: 100 }, { name: "hunt", how: "hunt", gun: "intervention", level: "normal", secs: 100 }, { name: "fast", how: "hunt", gun: "dragunov", level: "chill", secs: 70 }, { name: "camp", how: "camp", gun: "awp", level: "normal", secs: 90 },
  { name: "wall", how: "wall", gun: "awp", level: "chill", secs: 80 }, { name: "blade", how: "blade", gun: "scout", level: "chill", secs: 50 }, { name: "bomb", how: "bomb", gun: "scout", level: "chill", secs: 50 }, { name: "long", how: "flow", gun: "scout", level: "chill", secs: 125, take: 120 }, { name: "run", how: "flow", gun: "scout", level: "ducks", secs: 22, take: 20 },
];
const PLAY = `(async (s, map, seed) => {
  film.on = false; const g = game, set = g.settings, real = (window.__rand ??= Math.random), { rand } = film.kit; Math.random = real; Object.assign(set, { map, difficulty: s.level, mode: 'endless', legs: s.how === 'flow' ? 'flow' : 'classic', stamina: false, tool: 'none', clips: true, name: '' }); set.pick = Math.max(0, set.loadouts.findIndex((l) => l.rifle === s.gun)); set.loadouts[set.pick].rifle = s.gun; set.loadouts[set.pick].parts = {};
  await g.load(map); g.pipe.render = () => {}; film.freeze(); film.q = []; Math.random = rand(seed); g.start(); window.__path = null; const V = g.player.pos.constructor, W = g.world.collision, v = (a, y = 0) => new V(a[0], a[1] + y, a[2]), ch = new MessageChannel(), breathe = () => new Promise((r) => { ch.port1.onmessage = r; ch.port2.postMessage(0); }), si = window.setInterval; let beat = null, pilot = null, alive = true, blade = null;
  window.setInterval = (f) => { beat = f; return 0; }; window.clearInterval = () => {};
  const eye = () => g.player.eyePos(), face = (p, k = 1) => { const e = eye(), P = g.player, y = Math.atan2(-(p.x - e.x), -(p.z - e.z)); P.yaw += Math.atan2(Math.sin(y - P.yaw), Math.cos(y - P.yaw)) * k; P.pitch += (Math.atan2(p.y - e.y, Math.hypot(p.x - e.x, p.z - e.z)) - P.pitch) * k; }, tap = (a) => { g.input.press(a); film.q.push({ id: 0, at: film.t + 60, run: () => g.input.release(a) }); };
  let camp = null; if (s.how === 'camp') { const posts = g.world.def.posts, views = (q) => posts.filter((o) => o.team === 1 && v(o.peek).distanceTo(v(q.peek)) > 12 && W.clear(v(q.peek, 1.62), v(o.peek, 1.5))), q = posts.filter((o) => o.team === 0).map((o) => [o, views(o)]).sort((x, y) => y[1].reduce((n, o) => n + v(o.peek).distanceTo(v(y[0].peek)), 0) - x[1].reduce((n, o) => n + v(o.peek).distanceTo(v(x[0].peek)), 0))[0]; camp = { at: v(q[0].peek), look: q[1].reduce((c, o) => c.add(v(o.peek)), new V()).divideScalar(q[1].length || 1) }; }
  // somebody who isn't shot at lives long enough to be worth watching
  const sting = g.self.hurt; const N = g.nav, near = () => g.squad.enemies.filter((b) => b.alive).map((b) => ({ b, d: b.pos.distanceTo(g.player.pos) })).sort((x, y) => x.d - y.d)[0]; let until = 0;
  if (s.how !== 'flow') { (0, eval)(${JSON.stringify(here("driver.js"))}); auto(true, { turn: s.name === 'fast' ? 16 : 10, err: 0.003, react: s.name === 'fast' ? 0.05 : 0.16 }, camp); }
  if (s.how === 'flow') pilot = film.pilot(g.player, W, g.input, { seed, yaw: g.player.yaw, game: g });
  let frames = 0; const n = s.secs * 60; for (let i = 0; i < n; i++) {
    g.self.hp = Math.max(g.self.hp, 60); if (s.take && i === 90) g.reel.record(); if (s.take && i === 90 + s.take * 60) g.reel.record();
    if (g.self.alive && !alive) { if (pilot) pilot = film.pilot(g.player, W, g.input, { seed: seed + i, yaw: g.player.yaw, game: g }); if (camp) g.player.spawn(camp.at.clone().setY(camp.at.y + 0.05), g.player.yaw); } alive = g.self.alive;
    if (alive && pilot) { const l = pilot.step(); g.player.yaw = l.yaw; g.player.pitch = l.pitch; } else if (alive && beat) { beat(); beat(); }
    if (alive && s.how === 'blade') { const q = near(); if (q && q.d < 7) { g.input.down.delete('ads'); g.input.release('fire'); face(q.b.chest(new V()), 0.4); g.input.down.add('forward'); g.input.down.add('sprint'); if (q.d < 2.1 && i > until) { until = i + 45; tap('melee'); } } }
    if (alive && s.how === 'bomb') { const q = near(); g.input.release('fire'); if (q && q.d < 22 && q.d > 7 && W.clear(eye(), q.b.chest(new V())) && i > until) { until = i + 150; g.gadgets.refill?.(); blade = q.b; tap('nade'); } if (blade && i < until - 90) { const c = blade.chest(new V()); c.y += q.d * 0.12; face(c, 0.5); } }
    if (alive && s.how === 'wall' && i > until && g.cool <= 0 && g.act.kind !== 'reload') { const e = eye(); for (const b of g.squad.enemies) { if (!b.alive) continue; const h = b.chest(new V()), d = h.distanceTo(e); if (d > 40 || W.clear(e, h)) continue; const dir = h.clone().sub(e).normalize(), into = W.cast(e, dir, d), out = W.cast(h, dir.clone().negate(), d); if (!into || !out || into.distance < 1.2 || d - into.distance - out.distance > 0.45) continue; face(h); g.input.press('ads'); if (g.ads < 0.9) break; until = i + 60; tap('fire'); break; } }
    if (!alive && g.wait.ready) tap('jump');
    g.frame(1 / 60); film.t += 1000 / 60; const due = film.q.filter((x) => x.at <= film.t); film.q = film.q.filter((x) => x.at > film.t); due.forEach((x) => x.run()); if (i % 3 === 0) await breathe();
  }
  window.setInterval = si; const { pack } = await import('/src/game/tape.ts'); g.toMenu(); const out = []; for (const { roll, ...c } of [...g.reel.clips, ...g.reel.takes]) { const u = await pack(roll); let t = ''; for (let i = 0; i < u.length; i += 32768) t += String.fromCharCode(...u.subarray(i, i + 32768)); out.push([c, btoa(t)]); } film.on = false; return { kills: g.score.kills, out };
})`;
if (what === "record") {
  mkdirSync(dir, { recursive: true }); const { c, p } = await page(), want = process.env.STYLE?.split(","); await p.evaluate("film.kit = { V: game.player.pos.constructor, rand: (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; } }"); await p.evaluate(here("film/pilot.js"));
  for (const map of a ? a.split(",") : CATALOGUE.map((m) => m.id)) for (const s of STYLES) {
    if (want && !want.includes(s.name)) continue; const seed = +(b ?? 1), t = Date.now(), got = await p.evaluate(`${PLAY}(${JSON.stringify(s)}, '${map}', ${seed})`) as { kills: number; out: [Omit<Card, "name" | "style">, string][] };
    got.out.forEach(([k, bytes], i) => { const name = `${map}-${s.name}-${seed}-${i}`; writeFileSync(`${dir}/${name}.clip`, new Uint8Array(Buffer.from(bytes, "base64"))); writeFileSync(`${dir}/${name}.json`, JSON.stringify({ ...k, name, style: s.name })); });
    console.log(map, s.name, `${got.kills} kills`, `${((Date.now() - t) / 1000).toFixed(0)} s`, got.out.map(([k]) => `${k.caption} (${(k.to - k.from).toFixed(0)} s)`).join(" | "));
  }
  await c.close();
}

// ---- judging ----------------------------------------------------------------
type V3 = THREE.Vector3; const V = THREE.Vector3, SIDES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map((q) => new V(...q)), walls = new Map<string, Collision>(), wallsOf = async (id: string) => { let w = walls.get(id); if (!w) walls.set(id, (w = new Collision(buildKit(await loadMap(id)).soup))); return w; };
/** Somebody's joints at a moment, standing or falling: head, chest, hips, then feet. */
function joints(s: Story, rig: number, t: number): V3[] | null {
  const rows = s.bodies.get(rig) ?? [], q = rows[last(rows, t)] ?? rows[0]; if (!q || Math.abs(q.t - t) > 0.5) return null; if (!q.state) { const f = s.falls.get(rig) ?? [], n = last(f, t), r = f[n]; if (r) return [r.j[3]!, r.j[1]!, r.j[0]!, r.j[12]!, r.j[16]!]; }
  const y = (h: number) => new V(q.x + q.vx * (t - q.t), q.y + h, q.z + q.vz * (t - q.t)), c = q.crouch * 0.5; return [y(1.64 - c), y(1.3 - c), y(0.95 - c), y(0.08), y(0.08)];
}
/** How near a line of sight comes to somebody standing, from 0 at their middle. */
const past = (e: V3, p: V3, feet: V3, tall: number) => { let m = Infinity; for (let i = 0; i <= 24; i++) { const q = e.clone().lerp(p, i / 24); if (q.y > feet.y && q.y < feet.y + tall) m = Math.min(m, Math.hypot(q.x - feet.x, q.z - feet.z)); } return m; };
const at = (list: number[], k: number) => { const s = list.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * k))] ?? NaN; }, mean = (l: number[]) => l.reduce((x, y) => x + y, 0) / (l.length || 1);
async function judge(k: Card, Film: typeof Now) {
  const s = read(await unpack(new Uint8Array(readFileSync(`${dir}/${k.name}.clip`)))), W = await wallsOf(k.map), t0 = performance.now(), f = new Film(s, k.from, k.to, W), plan = performance.now() - t0, cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.06, 1500), put = (t: number) => { const q = f.shot(t); cam.position.copy(q.pos); cam.fov = q.fov; cam.lookAt(q.look); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); return q; };
  const { frames } = await import("../src/game/director"), times = frames(k.from, k.to, (t) => f.pace(t)), me = (t: number) => { const m = between(s.me, t); return { feet: new V(m.x, m.y, m.z), tall: m.tall, alive: !!(m.flags & FLAG.alive) }; };
  const seen = (rig: number, t: number) => { put(t); const j = joints(s, rig, t); if (!j) return null; const p = j[1]!.clone().project(cam), y = j.map((q, i) => q.clone().setY(q.y + (i ? 0 : 0.14)).project(cam).y), u = me(t), ok = [j[0]!, j[1]!].filter((q) => { const h = q.clone().project(cam); return h.z < 1 && Math.abs(h.x) < 0.95 && Math.abs(h.y) < 0.95 && W.clear(cam.position, q) && (!u.alive || past(cam.position, q, u.feet, u.tall) > 0.24); }).length; return { ok: ok > 0 && p.z < 1, tall: p.z < 1 ? (Math.max(...y) - Math.min(...y)) / 2 : 0 }; };
  const kills = s.events.filter((e) => e.op === "kill" && e.t >= k.from && e.t <= k.to).map((e) => { const by = f.kills.find((q) => Math.abs(q.t - e.t) < 1e-6 && q.rig === e.args[3])!, rig = e.args[3] as number, shot = seen(rig, by.fired - 0.01), hit = seen(rig, e.t + 0.005), fall = e.t + 0.6 <= k.to ? seen(rig, e.t + 0.6) : null; put(by.fired); const u = me(by.fired), hat = u.feet.clone().setY(u.feet.y + u.tall - 0.1), h = hat.clone().project(cam), you = h.z < 1 && Math.abs(h.x) < 1 && Math.abs(h.y) < 1 && W.clear(cam.position, hat), way = new V().subVectors(by.at, by.from), off = way.length() > 0.5 ? THREE.MathUtils.radToDeg(cam.getWorldDirection(new V()).angleTo(way)) : 0; return { t: e.t, rig, far: way.length(), you, shot: !!shot?.ok, hit: !!hit?.ok, fall: fall && fall.ok, tall: hit?.ok ? hit.tall : 0, off }; });
  const cuts = [...new Set(f.cuts.filter((c) => c.t > k.from + 0.02 && c.t < k.to - 0.02).map((c) => c.t))].sort((x, y) => x - y), n = (t: number) => times.findIndex((q) => q >= t), marks = [0, ...cuts.map(n), times.length], takes = marks.slice(1).map((m, i) => (m - marks[i]!) / 60);
  let was: { p: V3; d: V3 } | null = null, inside = 0, body = 0; const turns: number[] = [], jumps: number[] = []; times.forEach((t, i) => { put(t); const p = cam.position.clone(), d = cam.getWorldDirection(new V()), cut = cuts.some((c) => (times[i - 1] ?? 0) < c + 1e-6 && t >= c - 1e-6); if (SIDES.some((q) => W.cast(p, q, 0.06))) inside++; else if (was && !cut) { const L = p.distanceTo(was.p); if (L > 0.02 && W.cast(was.p, p.clone().sub(was.p).normalize(), L)) inside++; } const u = me(t); if (u.alive && Math.hypot(p.x - u.feet.x, p.z - u.feet.z) < 0.35 && p.y > u.feet.y && p.y < u.feet.y + u.tall + 0.1) body++; else for (const [rig, rows] of s.bodies) { const q = rows[last(rows, t)]; if (q && q.state && t - q.t < 0.2 && Math.hypot(p.x - q.x, p.z - q.z) < 0.35 && p.y > q.y && p.y < q.y + 1.9) { body++; void rig; break; } } if (was && !cut) { const a = THREE.MathUtils.radToDeg(d.angleTo(was.d)) * 60; turns.push(a); if (a > 700) jumps.push(t); } was = { p, d }; });
  return { name: k.name, map: k.map, style: k.style, long: k.to - k.from, screen: times.length / 60, plan, kills, cuts: cuts.length, takes, inside: inside / times.length, body: body / times.length, turn: Math.max(0, ...turns), turn99: at(turns, 0.99), jumps };
}
if (what === "judge") {
  // one process for each map, or it takes all day
  const { MAP: mine, ONLY, EACH, OUT, BAD } = process.env, only = ONLY?.split(","), count = new Map<string, number>(), want = cards().filter((k) => { const g = `${k.map} ${k.style}`, n = (count.get(g) ?? 0) + 1; count.set(g, n); return n <= +(EACH ?? 1e9) && (!only || only.some((o) => k.name.includes(o))); }); let all: Awaited<ReturnType<typeof judge>>[] = [];
  if (mine) { const { Film } = (await import(resolve(a ?? "src/game/director.ts"))) as { Film: typeof Now }; for (const k of want) if (k.map === mine) all.push(await judge(k, Film)); writeFileSync(OUT!, JSON.stringify(all)); process.exit(0); }
  all = (await Promise.all([...new Set(want.map((k) => k.map))].map(async (m) => { const out = `${dir}/.${m}.${process.pid}`; await Bun.spawn(["bun", import.meta.path, ...process.argv.slice(2)], { env: { ...process.env, MAP: m, OUT: out }, stdout: "inherit", stderr: "inherit" }).exited; const got = JSON.parse(readFileSync(out, "utf8")) as typeof all; rmSync(out); return got; }))).flat();
  const pc = (l: (boolean | null)[]) => { const q = l.filter((x) => x !== null); return `${Math.round((100 * q.filter(Boolean).length) / (q.length || 1))}%`; }, row = (l: typeof all) => { const K = l.flatMap((c) => c.kills), short = l.filter((c) => c.long < 60); return { clips: l.length, kills: K.length, you: pc(K.map((q) => q.you)), "seen: shot": pc(K.map((q) => q.shot)), hit: pc(K.map((q) => q.hit)), "+0.6": pc(K.map((q) => q.fall)), all3: pc(K.map((q) => q.shot && q.hit && q.fall !== false)), clear: pc(K.map((q) => q.shot && q.hit && q.fall !== false && q.tall >= 0.12)), "tall %": +(100 * at(K.map((q) => q.tall), 0.5)).toFixed(0), "tall p10": +(100 * at(K.map((q) => q.tall), 0.1)).toFixed(0), "off°": +at(K.map((q) => q.off), 0.5).toFixed(0), "off p90": +at(K.map((q) => q.off), 0.9).toFixed(0), "cuts/10s": +((10 * l.reduce((n, c) => n + c.cuts, 0)) / l.reduce((n, c) => n + c.screen, 0)).toFixed(2), "most cuts": Math.max(...short.map((c) => c.cuts)), shortest: +Math.min(...l.flatMap((c) => (c.cuts ? c.takes : []))).toFixed(2), "<1.5s": l.flatMap((c) => (c.cuts ? c.takes : [])).filter((x) => x < 1.48).length, "turn med": +at(l.map((c) => c.turn), 0.5).toFixed(0), "turn max": +Math.max(...l.map((c) => c.turn)).toFixed(0), "wall%": +(100 * mean(l.map((c) => c.inside))).toFixed(2), "body%": +(100 * mean(l.map((c) => c.body))).toFixed(2), "+time": `${Math.round(100 * (l.reduce((n, c) => n + c.screen, 0) / l.reduce((n, c) => n + c.long, 0) - 1))}%`, "+most": +Math.max(...l.map((c) => c.screen - c.long)).toFixed(1) }; };
  const by = (key: "map" | "style") => Object.fromEntries([...new Set(all.map((c) => c[key]))].map((m) => [m, row(all.filter((c) => c[key] === m))])); console.table({ ...by("map"), ...by("style"), ALL: row(all) });
  const near = (lo: number, hi: number) => all.filter((c) => c.long >= lo && c.long < hi).map((c) => c.plan); console.log(`plan ms: under 8 s ${at(near(0, 8), 0.5).toFixed(0)}, 15 to 25 s ${at(near(15, 25), 0.5).toFixed(0)} (most ${Math.max(...near(15, 25)).toFixed(0)}), 120 s ${at(near(60, 999), 0.5).toFixed(0)} (most ${Math.max(...near(60, 999)).toFixed(0)})`);
  if (BAD) for (const c of all) { for (const q of c.kills) if (!q.shot || !q.hit || q.fall === false || q.tall < 0.12) console.log(c.name, `kill at ${(q.t - (cards().find((k) => k.name === c.name)!.from)).toFixed(2)}`, `${q.far.toFixed(0)} m`, q.shot ? "" : "no shot", q.hit ? "" : "no hit", q.fall === false ? "no fall" : "", `tall ${(q.tall * 100).toFixed(0)}`, `off ${q.off.toFixed(0)}`); if (c.takes.some((x) => x < 1.48) && c.cuts) console.log(c.name, "takes", c.takes.map((x) => x.toFixed(1)).join(" ")); if (c.turn > 400) console.log(c.name, `turn ${c.turn.toFixed(0)}`); }
  if (OUT) writeFileSync(OUT, JSON.stringify(all));
}

// ---- filming ----------------------------------------------------------------
if (what === "film") {
  mkdirSync(a!, { recursive: true }); const { c, p } = await page(), names = b!.split(","), old = process.env.DIRECTOR;
  // an earlier director can stand in for this one, to have something to compare with
  if (old) { await p.route("**/src/game/director.ts*", async (r) => r.fulfill({ response: await r.fetch({ url: `http://localhost:${process.env.PORT ?? 5188}/${old}` }) })); await p.reload(); await p.waitForFunction("window.ready", null, { timeout: 180000 }); }
  await p.evaluate("(async () => { const { Theatre } = await import('/src/game/theatre.ts'), { unpack } = await import('/src/game/tape.ts'); await game.audio.start(); game.audio.setVolume(1, 0); window.stage = new Theatre(game); window.showing = (k, bytes) => ({ ...k, roll: () => unpack(Uint8Array.from(atob(bytes), (x) => x.charCodeAt(0))) }); })()");
  for (const k of cards().filter((q) => names.includes(q.name))) {
    const part = process.env.PART?.split("-").map(Number), one = { ...k, from: k.from + (part?.[0] ?? 0), to: part ? k.from + part[1]! : k.to }, t = Date.now(), got = await p.evaluate(`(async () => { const k = showing(${JSON.stringify(one)}, '${readFileSync(`${dir}/${k.name}.clip`).toString("base64")}'); stage.views.set(k.id, '${process.env.VIEW ?? "film"}'); const b = await stage.save([k], 'Clip', () => {}), u = new Uint8Array(await b.arrayBuffer()), f = stage.replay.film; let t = ''; for (let i = 0; i < u.length; i += 32768) t += String.fromCharCode(...u.subarray(i, i + 32768)); const times = stage.times, at = (x) => { const n = times.findIndex((q) => q >= x); return +((n < 0 ? times.length : n) / 60).toFixed(2); }; stage.stop(); return { data: btoa(t), long: times.length / 60, kills: f.kills.map((q) => at(q.t)), cuts: f.cuts.map((q) => [at(q.t), q.why]) }; })()`) as { data: string; long: number; kills: number[]; cuts: unknown[] };
    const out = `${a}/${k.name}`; writeFileSync(`${out}.mp4`, new Uint8Array(Buffer.from(got.data, "base64"))); console.log(out, k.caption, `${(k.to - k.from).toFixed(1)} s, ${got.long.toFixed(1)} on screen, made in ${((Date.now() - t) / 1000).toFixed(0)} s, kills at`, got.kills.join(" "), "cuts", JSON.stringify(got.cuts));
    for (const [i, at] of got.kills.entries()) Bun.spawnSync(["ffmpeg", "-y", "-v", "error", "-ss", String(Math.max(0, at - 1.5)), "-t", "3.9", "-i", `${out}.mp4`, "-vf", "fps=5.2,scale=480:-1,tile=5x4:padding=3", "-frames:v", "1", `${out}-kill${i}.jpg`]);
    Bun.spawnSync(["ffmpeg", "-y", "-v", "error", "-i", `${out}.mp4`, "-vf", `fps=${Math.min(4, 30 / got.long).toFixed(3)},scale=400:-1,tile=5x6:padding=3`, "-frames:v", "1", `${out}-all.jpg`]);
  }
  await c.close();
}
