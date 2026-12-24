/* The pilot with a plan, and an ordinary pair of hands: it takes a moment to notice somebody, turns, settles, and only then fires. Its legs keep running and sliding by themselves, while its eyes and hands do something clever: `smoke`, `blink` or `grapple`. A plan waits for people to use it on, in a real match, and `did` says what happened when. */
film.tactic = async (p, W, io, o) => {
  const { V } = film.kit, g = o.game, { step: lob } = await import("/src/game/lob.ts"), run = film.pilot(p, W, io, { aim: 8.5, ...o }), S = run.S, D = 1 / 60, did = []; let t = 0;
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), gad = () => g.gadgets, mark = (what) => did.push([+t.toFixed(2), what]), tap = (a) => { io.press(a); ups.push([t + 0.05, a]); }, hold = (a, on) => { if (on && !io.down.has(a)) io.press(a); else if (!on && io.down.has(a)) io.release(a); }; let ups = [];
  const angle = (q) => { const v = q.clone().sub(p.eyePos()); return { yaw: Math.atan2(-v.x, -v.z), pitch: Math.atan2(v.y, Math.hypot(v.x, v.z)) }; }, off = (a) => Math.hypot(wrap(a.yaw - run.look.yaw) * Math.cos(run.look.pitch), a.pitch - run.look.pitch), dirOf = (a) => new V(-Math.sin(a.yaw) * Math.cos(a.pitch), Math.sin(a.pitch), -Math.cos(a.yaw) * Math.cos(a.pitch)), ahead = (a) => { S.go = wrap(a); S.picked = t; };
  /** Everybody with nothing solid between you, whatever smoke there is. */
  const foes = (near, far, wide = 1.1) => { const e = p.eyePos(); return g.squad.enemies.filter((b) => b.alive && b.pos.y > -40).map((b) => { const h = b.head(new V()); return { b, h, d: h.distanceTo(e), off: Math.abs(wrap(angle(h).yaw - run.look.yaw)) }; }).filter((f) => f.d > near && f.d < far && f.off < wide && W.clear(e, f.h)).sort((a, z) => a.off + a.d * 0.012 - z.off - z.d * 0.012); };
  const wait = function* (s) { for (const end = t + s; t < end - 1e-6; ) yield; };
  const drift = (much) => ({ yaw: much * (Math.sin(t * 1.7 + o.seed) + 0.6 * Math.sin(t * 4.3)), pitch: much * (Math.sin(t * 2.3 + 1) + 0.5 * Math.sin(t * 5.1 + o.seed)) }), swayed = (a, much) => { const d = drift(much); return { yaw: a.yaw + d.yaw, pitch: a.pitch + d.pitch }; };
  /** One at a time until `most` are down or time's up: see them, turn, scope in, settle, fire, and watch them drop. */
  const shoot = function* (most, secs, near = 5, far = 50, wide = 1.5, ok = null) {
    const end = t + secs, passed = new Map(); let got = 0, foe = null, since = 0, shot = -9, blind = 0, steady = 0, full = 0;
    while (t < end && got < most) {
      if (foe && !foe.alive) { got++; mark("kill"); foe = null; yield* wait(0.6); hold("ads", false); const last = { ...run.look }; S.eyes = () => swayed(last, 0.004); if (got >= most) break; yield* wait(0.6); }
      if (foe) { blind = W.clear(p.eyePos(), foe.head(new V())) ? 0 : blind + D; if (blind > 0.35 || t - since > 3) { passed.set(foe, t); foe = null; } }
      if (!foe) { foe = foes(near, far, wide).filter((f) => t - (passed.get(f.b) ?? -9) > 1 && (!ok || ok(f.h)))[0]?.b ?? null; since = t; blind = steady = full = 0; if (!foe) { hold("ads", false); yield; continue; } yield* wait(0.2); }
      const who = foe; S.quick = 8.5; S.eyes = () => swayed(run.lead(who).to, 0.0016); const q = run.lead(foe), gone = off(q.now); if (t - since > 0.32 && gone < 0.3) hold("ads", true);
      full = g.ads > 0.97 ? full + D : 0; steady = gone < 0.13 / q.d ? steady + D : Math.max(0, steady - D);
      if (full > 0.28 && steady > 0.1 && g.cool <= 0 && g.act.kind === "idle" && t - shot > 0.5 && blind === 0) { shot = t; steady = 0; S.tries++; tap("fire"); }
      yield;
    }
    const last = { ...run.look }; hold("ads", false); S.eyes = () => swayed(last, 0.004); yield* wait(0.3); S.eyes = null; return got;
  };
  const plans = {
    /** Smoke between you and them, a pulse to see through it, and shots they never see coming. Then in after it. */
    *smoke() {
      // a floor to run in along, after the smoke
      const level = (f) => { const to = f[0].b.pos; for (let k = 1; k < 7; k++) { const q = p.pos.clone().lerp(to, k / 12), h = W.cast(q.clone().setY(p.pos.y + 1), new V(0, -1, 0), 6); if (!h || Math.abs(h.point.y - p.pos.y) > 1.2) return false; } return W.clear(p.eyePos().setY(p.pos.y + 0.7), p.pos.clone().lerp(to, 0.4).setY(p.pos.y + 0.7)); };
      let f; for (;;) { f = foes(15, 38, 0.9); if (t > 0.5 && f.length > 1 && ["ground", "slide"].includes(p.move.at) && level(f)) break; yield; }
      const mid = f.slice(0, 3).reduce((a, q) => a.addScaledVector(q.b.pos, 1 / Math.min(3, f.length)), new V()), far = mid.distanceTo(p.pos), goal = p.pos.clone().lerp(mid, Math.max(0.5, Math.min(0.62, 12 / far)));
      const lands = (yaw, pitch) => { const d = dirOf({ yaw, pitch }), at = p.eyePos().addScaledVector(d, 0.35), v = d.multiplyScalar(20).add(new V(0, 3.4, 0)).addScaledVector(p.vel, 0.6); for (let i = 0; i < 200; i++) { const h = lob(W, at, v, 1 / 90); if (h && h.normal.y > 0.6) return at; } return null; };
      const best = () => { const y = angle(goal).yaw; let to = null, by = 1e9; for (let a = -0.35; a < 0.8; a += 0.05) for (const s of [-0.12, 0, 0.12]) { const l = lands(y + s, a), m = l ? l.distanceTo(goal) : 1e9; if (m < by) { by = m; to = { yaw: y + s, pitch: a }; } } return [to, by]; };
      let [to, by] = best(); const hides = (l) => { const c = l.clone().setY(l.y + 1.9), e = p.eyePos(); return f.filter((q) => { const v = q.h.clone().sub(e), k = Math.max(0, Math.min(1, c.clone().sub(e).dot(v) / v.lengthSq())); return e.clone().addScaledVector(v, k).distanceTo(c) < 4.2; }).length; }; if (by > 4.5 || hides(goal) < 2) { yield* wait(0.1); return yield* plans.smoke(); } S.still = true; S.quick = 6; S.eyes = () => swayed(angle(mid.clone().setY(mid.y + 1.4)), 0.004); mark("look"); yield* wait(0.8); mark("throw"); io.press("smoke"); S.quick = 8; S.eyes = () => to; for (let k = 0; k < 70 && !(k > 26 && off(to) < 0.06); k++) { if (k % 4 === 0) { const n = best(); if (n[1] < 5) to = n[0]; } yield; } io.release("smoke"); S.still = true;
      S.eyes = () => angle(mid.clone().setY(mid.y + 1.5)); for (let k = 0; k < 130 && !gad().smoke.clouds.length; k++) yield; if (!gad().smoke.clouds.length) return; mark("pop"); yield* wait(0.7); tap("tool"); mark("pulse"); yield* wait(0.8);
      const at = gad().smoke.clouds[0].at.clone(); yield* shoot(2, 6, 5, 45, 1.1, (h) => gad().blocks(p.eyePos(), h)); yield* wait(0.5); S.still = false; S.eyes = null; mark("in"); const end = t + 2.2; while (t < end && p.pos.distanceTo(at) > 2.5) { ahead(angle(at).yaw); yield; } mark("inside");
    },
    /** Somebody's shooting at you, so be somewhere else. They go on shooting at where you were. Twice. */
    *blink() {
      for (let round = 0; round < 2; ) {
        const f = foes(9, 30, round ? 1.6 : 0.65).filter((q) => (q.b.target === g.self && q.b.seen && q.b.react <= 0.1) || round); if (t < 0.6 || !f.length || !["ground", "slide"].includes(p.move.at)) { yield; continue; }
        const y0 = p.yaw, p0 = p.pitch, who = f[0]; let best = null, top = 0; const eye = who.h;
        for (let a = -1.3; a <= 1.3; a += 0.1) for (let b = -0.5; b <= 0.6; b += 0.1) { const yaw = angle(eye).yaw + a; if (Math.abs(wrap(yaw - run.look.yaw)) > 1.5) continue; p.yaw = yaw; p.pitch = b; const way = p.point(30); if (!way || way.path.length > 6) continue; const e = way.to.clone().setY(way.to.y + 1.62), d = e.distanceTo(eye), from = p.pos.clone().sub(who.b.pos).setY(0).normalize(), next = way.to.clone().sub(who.b.pos).setY(0).normalize(), turn = Math.acos(Math.max(-1, Math.min(1, from.dot(next)))); if (d < 7 || d > 30 || way.to.distanceTo(p.pos) < 9 || !W.clear(e, eye)) continue; const s = Math.min(turn, 2) * 6 + Math.max(-2, Math.min(7, way.to.y - who.b.pos.y)) * 1.2 - Math.abs(d - 14) * 0.15 - Math.abs(wrap(yaw - run.look.yaw)); if (turn > 0.7 && s > top) { top = s; const h = W.cast(p.eyePos(), dirOf({ yaw, pitch: b }), 30, 0, true); best = { at: h ? h.point.clone() : p.eyePos().addScaledVector(dirOf({ yaw, pitch: b }), 30), to: way.to.clone() }; } }
        p.yaw = y0; p.pitch = p0; if (!best) { yield* wait(0.08); continue; }
        S.still = true; S.quick = 6; S.eyes = () => swayed(angle(who.b.head(new V())), 0.004); mark("look"); yield* wait(0.45); tap("tool"); mark("mark"); S.quick = 7; S.eyes = () => angle(best.at); for (let k = 0; k < 75; k++) { yield; const w = gad().mark?.way; if (k > 42 && w && w.to.distanceTo(best.to) < 1.6) break; } if (!gad().mark?.way) { if (gad().mark) tap("ads"); S.still = false; yield* wait(0.2); continue; }
        S.eyes = () => ({ yaw: run.look.yaw, pitch: run.look.pitch }); S.still = true; tap("fire"); for (let k = 0; k < 60 && (gad().mark || k < 3); k++) yield; mark("blink"); round++; const h = angle(who.b.head(new V())); ahead(h.yaw); S.quick = 8; yield* wait(0.12); S.eyes = () => swayed(angle(who.b.head(new V())), 0.003); yield* wait(0.35); yield* shoot(1, 4, 4, 45, 1.4); yield* wait(0.9); S.still = false; yield* wait(1.2);
      }
      mark("inside");
    },
    /** Hook up to somewhere high, land, and take your time over whoever is below. Then again. */
    *grapple() {
      let n = 0, got = 0; while (n < 4 && got < 2) {
        if (t < 0.5 || !gad().tool.n || !["ground", "slide"].includes(p.move.at)) { yield; continue; } const f = foes(8, 60, 1.6), base = f[0] ? angle(f[0].h).yaw : S.go; let best = null, top = 0;
        // near the top of a wall with a roof behind it
        for (let a = -1.1; a <= 1.1; a += 0.1) for (let b = 0.04; b <= 0.8; b += 0.05) { const h = W.cast(p.eyePos(), dirOf({ yaw: base + a, pitch: b }), 44); if (!h || h.distance < 12 || Math.abs(h.normal.y) > 0.4 || h.point.y < p.pos.y + 3) continue; const over = h.point.clone().addScaledVector(h.normal, -1.6).setY(h.point.y + 2.6), roof = W.cast(over, new V(0, -1, 0), 4); if (!roof || roof.normal.y < 0.8 || roof.distance < 1 || roof.point.y < h.point.y - 1.2) continue; const eye = roof.point.clone().setY(roof.point.y + 1.6), sees = g.squad.enemies.filter((q) => { if (!q.alive) return false; const d = q.head(new V()).distanceTo(eye); return d > 9 && d < 45 && W.clear(eye, q.head(new V())); }).length; const s = 4 + Math.min(3, sees) * 5 + Math.min(9, h.point.y - p.pos.y) - Math.abs(wrap(base + a - run.look.yaw)) * 2 - Math.abs(h.distance - 22) * 0.1; if (sees && s > top) { top = s; best = h.point.clone(); } }
        if (!best) { yield* wait(0.1); continue; } S.still = true; S.quick = 6; S.eyes = () => swayed(angle(best), 0.003); mark("look"); yield* wait(0.7); S.eyes = () => angle(best); for (let k = 0; k < 60 && off(angle(best)) > 0.03; k++) yield; tap("tool"); for (let k = 0; k < 40 && p.move.at !== "hook"; k++) yield; S.still = false; if (p.move.at !== "hook") { S.eyes = null; yield* wait(0.2); continue; }
        n++; mark("hook"); const to = angle(best).yaw; for (let k = 0; k < 170 && p.move.at === "hook"; k++) { ahead(to); if (p.pos.distanceTo(best) < 4.2 && k > 10) tap("jump"); yield; } for (let k = 0; k < 90 && p.move.at !== "ground"; k++) { ahead(to); S.hop = 1e9; yield; } S.hop = -9; if (p.move.at !== "ground") { S.eyes = null; continue; }
        S.still = true; mark("up"); S.eyes = null; const near = foes(6, 50, 3.2)[0]; if (near) S.eyes = () => swayed(angle(near.b.head(new V())), 0.004); yield* wait(0.9); got += yield* shoot(1, 5, 6, 50, 1.6); yield* wait(1); S.still = false; yield* wait(1.2);
      } mark("inside");
    },
  };
  S.busy = true; const plan = plans[o.plan](); let over = false;
  return { S, look: run.look, did, step() { ups = ups.filter(([at, a]) => { if (t < at) return true; io.release(a); return false; }); if (!over) { over = !!plan.next().done; if (over) { S.eyes = null; S.still = false; S.busy = o.after !== "fight"; hold("ads", false); } } const l = run.step(); if (S.still) { for (const k of ["forward", "back", "jump", "sprint"]) hold(k, false); const side = o.plan === "smoke" && g.ads < 0.5 ? Math.sin(t * 3.2) : 0; hold("left", side > 0.3); hold("right", side < -0.3); } t += D; return l; } };
};
