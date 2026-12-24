/* Puts people where a shot needs them and works the player like a pair of hands would. The guns, bullets, bodies, HUD and sound are all the game's own. */
film.staged = (async () => {
  const { animate, collapse } = await import("/src/game/bots.ts"), { DIFFICULTY } = await import("/src/game/config.ts"), V = game.player.pos.constructor, v = (a, y = 0) => new V(a[0], a[1] + y, a[2]), f = film, D = 1 / 60;
  void DIFFICULTY; const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), rand = Math.random;
  const seed = (s) => { Math.random = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  f.kit = { V, rand: (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; } };
  // what was played, when and from where, so the mix can be made afterwards
  f.log = []; f.ears = []; f.clip = 0;
  game.audio.play = (cue, o = {}) => f.log.push({ t: f.clip, cue, ...o, at: o.at ? o.at.toArray() : undefined }); game.audio.dip = (delay, to) => f.log.push({ t: f.clip, dip: to, delay }); game.audio.playMusic = game.audio.playBed = () => {};

  f.setup = async (s) => {
    Math.random = rand; f.freeze(); seed(s.seed ?? 1); const g = game, set = g.settings;
    Object.assign(set, { map: s.map, difficulty: "normal", mode: "skirmish", tool: s.tool ?? "none", view: s.view ?? 80, second: s.second ?? "pistol", shake: 1, markers: s.markers ?? false }); set.pick = set.loadouts.findIndex((l) => l.rifle === (s.gun ?? "intervention")); set.loadouts[set.pick].parts = s.parts ?? {};
    await g.load(s.map); g.start(); f.q = []; g.hud.tip([]); g.hud.runText(""); g.clock = s.clock ?? 60; g.you = s.you ?? 0; g.them = s.them ?? 0; g.drop = 0; g.fx.update(9);
    await g.vm.equip(g.rifle, undefined, set.loadouts[set.pick].parts); g.hold();
    f.cast = (s.cast ?? []).map((c) => ({ ...c, s: 0 })); const free = { 0: g.squad.bots.filter((b) => b.team === 0), 1: g.squad.enemies.slice() };
    for (const b of g.squad.bots) { b.alive = false; b.pos.set(0, -50, 0); b.rig.setVisible(false); b.brain = { do: "dead", at: 1e9 }; }
    for (const c of f.cast) { const b = (c.b = free[c.team ?? 1].shift()); b.wear({ id: c.gun ?? "ak47", parts: {}, paint: 0x3d4145 }); await g.arm(b); b.alive = true; b.hp = c.hp ?? 100; b.path = c.path.map((p) => v(p)); b.pos.copy(b.path[0]); b.rig.rag = null; b.rig.setVisible(true); b.phase = 0.3; b.aim = c.aim ?? 0; f.walk(c, 0); }
    g.squad.update = (dt) => { for (const c of f.cast) f.walk(c, dt); };
    g.player.spawn(v(s.at, 0.02), 0); g.self.alive = true; g.self.hp = 100; g.act = { kind: "idle" }; g.cool = 0; g.input.down.clear(); if (s.slot === 1) { g.slot = 1; g.hold(); await new Promise((r) => { void g.vm.ready; f.on = false; setTimeout(r, 700); }); f.on = true; }
    f.s = s; f.stiff = s.stiff ?? 9; const p = g.player; f.look = { yaw: 0, pitch: 0, vy: 0, vp: 0 }; const start = f.angle(s.from ?? { cast: 0 }); f.look.yaw = p.yaw = start.yaw; f.look.pitch = p.pitch = start.pitch; f.clip = 0; f.log = []; f.ears = []; f.done = new Set(); f.goal = s.from ?? { cast: 0 };
    for (let i = 0; i < 40; i++) p.update(D, null, 0, 1); if (s.warm) for (let i = 0; i < s.warm; i++) f.step(); f.log = []; f.ears = []; f.clip = 0; f.done = new Set(); return p.pos.toArray();
  };
  /** Somebody walks their path. `c.go` is when they set off, and at the end they stand there. */
  f.walk = (c, dt) => {
    const b = c.b; if (!b.alive) { b.vel.set(0, 0, 0); collapse(b, dt, game.world.collision); return; }
    const go = f.clip >= (c.go ?? 0), next = b.path[(c.i ??= 1)], want = new V(); if (go && next) { want.copy(next).sub(b.pos).setY(0); if (want.length() < 0.15) c.i++; else want.normalize().multiplyScalar(c.speed ?? 3); }
    b.vel.lerp(want, 1 - Math.exp(-10 * dt)); b.pos.addScaledVector(b.vel, dt); const h = game.world.collision.cast(b.pos.clone().setY(b.pos.y + 1), new V(0, -1, 0), 3); if (h) b.pos.y += (h.point.y - b.pos.y) * Math.min(1, 14 * dt + (dt ? 0 : 1));
    const eye = c.look ? v(c.look) : b.vel.length() > 0.4 && !c.aim ? b.pos.clone().add(b.vel) : game.player.pos, a = Math.atan2(-(eye.x - b.pos.x), -(eye.z - b.pos.z)); b.yaw += dt ? wrap(a - b.yaw) * (1 - Math.exp(-8 * dt)) : wrap(a - b.yaw); b.crouch = c.crouch ?? 0; animate(b, dt, (o) => game.audio.play("step", { at: o.pos, gain: 0.8, vary: 0.09 }));
  };
  /** Where to look: a point, or somebody in the cast, allowing for how far they'll move and the bullet will fall before it gets there. */
  f.angle = (o) => {
    const e = game.player.eyePos(), r = game.rifle; let p;
    if (o.cast !== undefined) { const b = f.cast[o.cast].b, d = (p = o.part === "eyes" ? b.rig.j.neck.clone().add(new V(0, 0.135, 0)).addScaledVector(b.rig.fwd.clone().setY(0).normalize(), 0.13) : o.part === "chest" ? b.chest(new V()) : b.head(new V())).distanceTo(e), n = o.rod ? { velocity: 75, drop: 14 } : r, t = d / n.velocity; p.addScaledVector(b.vel, t + /* a spring trails whatever it follows by this long */ (2 * (f.s?.damp ?? 0.82)) / f.stiff + (o.lead ?? 0)); p.addScaledVector(game.player.vel, -(2 * (f.s?.damp ?? 0.82)) / f.stiff); { const m = game.player.move; if (m.at === "air") p.y += (69.8 * (m.flung ? 0.35 : m.high && game.player.vel.y > 0 ? 0.6 : 1)) / f.stiff ** 2; } if (o.fall !== false) p.y += (n.drop * d * (d - (n.zero ?? 25))) / (2 * n.velocity ** 2); if (o.off) p.add(v(o.off)); }
    else p = v(o.at); p.sub(e); return { yaw: Math.atan2(-p.x, -p.z), pitch: Math.atan2(p.y, Math.hypot(p.x, p.z)) };
  };
  f.step = () => {
    const g = game, i = g.input, p = g.player, L = f.look;
    for (const [k, [t, what, arg]] of f.s.do.entries()) if (f.clip >= t - 1e-6 && !f.done.has(k)) { f.done.add(k); if (what === "look") { f.goal = arg; if (arg.stiff) f.stiff = arg.stiff; } else if (what === "press") i.press(arg); else if (what === "tap") { i.press(arg); f.q.push({ id: 0, at: f.t + 60, run: () => i.release(arg) }); } else if (what === "release") i.release(arg); else if (what === "js") new Function("g", "f", arg)(g, f); }
    // a hand turns like a spring: quick off the mark, a touch past, then settles
    const to = f.angle(f.goal), w = f.stiff, z = f.s.damp ?? 0.82; for (let n = 0; n < 4; n++) { const h = D / 4; L.vy += (w * w * wrap(to.yaw - L.yaw) - 2 * z * w * L.vy) * h; L.vp += (w * w * (to.pitch - L.pitch) - 2 * z * w * L.vp) * h; L.yaw += L.vy * h; L.pitch += L.vp * h; }
    const dy = wrap(L.yaw - p.yaw), dp = L.pitch - p.pitch; p.yaw += dy; p.pitch += dp; g.vm.root.scale.setScalar(f.bare ? 1e-4 : 1); g.frame(D); f.tick(1000 * D);
    const c = g.cam.position, d = new V(0, 0, -1).applyQuaternion(g.cam.quaternion); f.ears.push([...c.toArray(), ...d.toArray()]); f.clip += D;
  };
  /** Plays a stretch without drawing it anywhere, and says who died and when. */
  f.dry = (secs) => { const out = [], up = f.cast.map(() => true); while (f.clip < secs) { f.step(); f.cast.forEach((c, k) => { if (up[k] && !c.b.alive) { up[k] = false; out.push({ cast: k, t: +f.clip.toFixed(2) }); } }); } return { out, awards: game.score.points, at: game.player.pos.toArray().map((x) => +x.toFixed(1)) }; };
})()
/* The mix, made afterwards from what was played: the same buses, limiters and panners as src/engine/audio.ts, minus the music. */
film.mix = async (from, secs) => {
  const f = film; f.on = false; Math.random = (() => { let s = 7; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
  const { SLOTS, level, measureBuffer } = await import("/src/engine/own.ts"), cues = await (await fetch("/src/engine/cues.json?raw")).text().then((t) => JSON.parse(t.includes("export default") ? JSON.parse(t.slice(t.indexOf('"'), t.lastIndexOf('"') + 1)) : t));
  const rate = 48000, c = new OfflineAudioContext(2, Math.ceil(secs * rate), rate), g = (v) => { const n = c.createGain(); n.gain.value = v; return n; }, lim = (at, ratio) => { const n = c.createDynamicsCompressor(); n.threshold.value = at; n.knee.value = 3; n.ratio.value = ratio; n.attack.value = 0.002; n.release.value = 0.12; return n; };
  const world = g(1), under = g(1), ui = g(1), last = lim(-3, 20), master = g(0.8); world.connect(under).connect(lim(-5, 14)).connect(last); under.disconnect(); const a = lim(-5, 14), b = lim(-4, 14); under.connect(a); a.connect(last); ui.connect(b); b.connect(last); last.connect(master).connect(c.destination);
  const L = c.listener; f.ears.forEach((e, i) => { const t = i / 60 - from; if (t < 0 || t > secs) return; [L.positionX, L.positionY, L.positionZ, L.forwardX, L.forwardY, L.forwardZ].forEach((p, k) => p.setValueAtTime(e[k], t)); });
  const bufs = f.bufs ??= new Map(), tails = new Map(), was = new Map(), load = async (n) => { if (!bufs.has(n)) { const hit = SLOTS.find((s) => s.slot === n), r = await fetch(`/audio/${n}.${hit ? "wav" : "webm"}`), buffer = await c.decodeAudioData(await r.arrayBuffer()); bufs.set(n, { buffer, gain: hit ? level(measureBuffer(buffer), n) : 1 }); } return bufs.get(n); };
  const bed = c.createBufferSource(), bg = g(1); bed.buffer = (await load(`amb_${game.world.def.id}`)).buffer; bed.connect(bg).connect(world); bed.start(0, 8);
  for (const o of f.log) {
    const t = o.t - from + (o.delay ?? 0); if (o.dip !== undefined) { if (t > 0) { under.gain.setTargetAtTime(o.dip, t, 0.012); under.gain.setTargetAtTime(1, t + 0.16, 0.14); } continue; }
    const list = cues.filter((n) => n === o.cue || n.replace(/\d+$/, "") === o.cue); if (!list.length) { console.log("!no cue", o.cue); continue; } let n = Math.floor(Math.random() * list.length); if (list.length > 1 && was.get(o.cue) === n) n = (n + 1) % list.length; was.set(o.cue, n);
    const { buffer, gain } = await load(list[n]), s = c.createBufferSource(), v = o.vary ?? 0.04, r = (o.rate ?? 1) * (1 + (Math.random() - 0.5) * 2 * v); if (t < 0 && -t * r >= buffer.duration) continue; s.buffer = buffer; s.playbackRate.value = r; const G = g((o.gain ?? 1) * gain); let head = s;
    if (o.muffle) { const q = c.createBiquadFilter(); q.type = "lowpass"; q.frequency.value = 9000 * 0.07 ** o.muffle; head.connect(q); head = q; } if (o.over) { tails.get(o.over)?.gain.setTargetAtTime(0, Math.max(0, t), 0.03); tails.set(o.over, G); }
    head.connect(G); let tail = G; if (o.at) { const p = c.createPanner(); p.panningModel = "HRTF"; p.distanceModel = "inverse"; p.refDistance = 5; p.rolloffFactor = 1.1; p.maxDistance = 200; p.positionX.value = o.at[0]; p.positionY.value = o.at[1]; p.positionZ.value = o.at[2]; G.connect(p); tail = p; }
    tail.connect(o.bus === "ui" ? ui : world); s.start(Math.max(0, t), t < 0 ? -t * r : 0);
  }
  const out = await c.startRendering(), N = out.length, pcm = new Float32Array(N * 2), l = out.getChannelData(0), r = out.getChannelData(1); for (let i = 0; i < N; i++) { pcm[i * 2] = l[i]; pcm[i * 2 + 1] = r[i]; }
  const u = new Uint8Array(pcm.buffer); let s = ""; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s);
};
