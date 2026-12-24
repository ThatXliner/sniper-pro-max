/* Somebody who plays: runs, slides, hops off walls and shoots whoever comes into view, deciding afresh each frame. It only ever presses keys and turns its head, so everything it does a person could. */
film.pilot = (p, W, io, { seed = 1, yaw = 0, game: g = null, aim = 15 } = {}) => {
  const { V, rand } = film.kit, r = rand(seed), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), D = 1 / 60, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const ride = 0.06 + r() * 0.16, glide = 0.48 + r() * 0.24, sway = 0.25 + r() * 0.35, brave = r();
  const look = { yaw, pitch: 0, vy: 0, vp: 0 }, S = { go: yaw, side: 0, hop: -9, jumpAt: -9, tuck: false, doubled: false, ran: 0, picked: 0, foe: null, since: 0, shot: -9, fired: 0, let: 0, tries: 0 }; let t = 0, was = "ground"; const been = [];
  // the edge of the map is a wall nobody can see, and it counts as one
  const ray = (a, d, y = 0.9) => { const h = W.cast(p.pos.clone().setY(p.pos.y + y), new V(-Math.sin(a), 0, -Math.cos(a)), d, 0, true); return h ? h.distance : d; };
  const floor = (a = 0, ahead = 0) => { const q = p.pos.clone().setY(p.pos.y + 0.5); q.x -= Math.sin(a) * ahead; q.z -= Math.cos(a) * ahead; const h = W.cast(q, new V(0, -1, 0), 30); return h ? h.distance - 0.5 : 30; };
  const tap = (a) => { io.press(a); S.up = [...(S.up ?? []), [t + 0.05, a]]; }, hold = (a, on) => { if (on && !io.down.has(a)) io.press(a); else if (!on && io.down.has(a)) io.release(a); };
  /** The way that stays open longest, without doubling back or crossing where it's been. */
  const pick = () => {
    let best = -1e9, to = S.go; for (const d of [0, 0.3, -0.3, 0.6, -0.6, 0.95, -0.95, 1.4, -1.4, 1.9, -1.9]) {
      const a = S.go + d, far = ray(a, 22), end = p.pos.clone(); end.x -= Math.sin(a) * Math.min(far, 10); end.z -= Math.cos(a) * Math.min(far, 10); const drop = floor(a, Math.min(far - 0.4, 4)); const seen = been.filter((q) => Math.hypot(q[0] - end.x, q[1] - end.z) < 5).length;
      const s = Math.min(far, 18) - Math.abs(d) * 4.5 - seen * 1.5 + r() * 3 - (drop > 12 ? 20 : 0); if (s > best) { best = s; to = a; } }
    S.go = wrap(to); S.picked = t;
  };
  const foes = () => { const e = p.eyePos(), out = []; for (const b of g.squad.enemies) { if (!b.alive || b.pos.y < -40) continue; const h = b.head(new V()), d = h.distanceTo(e); if (d < 6 || d > 48) continue; const a = Math.atan2(-(h.x - e.x), -(h.z - e.z)), off = Math.abs(wrap(a - look.yaw)); if (off > 1.05 || !W.clear(e, h)) continue; out.push({ b, d, off }); } return out.sort((a, b) => a.off + a.d * 0.012 - b.off - b.d * 0.012); };
  /** A head, where it will be when the round gets there, seen by eyes that trail their own turning. */
  const lead = (b) => { const e = p.eyePos(), q = b.head(new V()), n = g.rifle, d = q.distanceTo(e), late = 1.7 / aim; q.addScaledVector(b.vel, d / n.velocity); const now = q.clone(); q.addScaledVector(b.vel, late).addScaledVector(p.vel, -late); q.y += (n.drop * d * (d - 25)) / (2 * n.velocity ** 2); now.y += (n.drop * d * (d - 25)) / (2 * n.velocity ** 2); const at = (x) => { const v = x.clone().sub(e); return { yaw: Math.atan2(-v.x, -v.z), pitch: Math.atan2(v.y, Math.hypot(v.x, v.z)) }; }; return { to: at(q), now: at(now), d }; };
  pick(); S.go = yaw;
  return { S, look, lead, step() {
    if (S.up) { S.up = S.up.filter(([at, a]) => { if (t < at) return true; if (a !== "sprint") io.release(a); return false; }); }
    const m = p.move, at = m.at, air = at === "air", s = p.speed; if (Math.round(t * 60) % 20 === 0) been.push([p.pos.x, p.pos.z]);
    if (at !== was) { if (at === "ground" || at === "slide") { S.tuck = false; S.doubled = false; S.side = 0; S.ran = t; } was = at; }
    const ahead = ray(S.go, 9); if ((at === "ground" || at === "slide") && t - S.picked > 0.45 && (ahead < 5 || t - S.picked > 1.6)) pick(); else if (air && ahead < 2 && t - S.picked > 0.5 && t - S.hop > 0.5) pick();
    // caught on something, or slowed to a walk: get going some other way
    if (s < 5 && t > 0.4 && at !== "mantle") S.stuck = (S.stuck ?? 0) + 1; else S.stuck = 0; if (S.stuck > 6 && at !== "wall") { S.stuck = 0; been.push([p.pos.x - Math.sin(S.go) * 5, p.pos.z - Math.cos(S.go) * 5], [p.pos.x - Math.sin(S.go) * 5, p.pos.z - Math.cos(S.go) * 5], [p.pos.x - Math.sin(S.go) * 5, p.pos.z - Math.cos(S.go) * 5]); pick(); if (at === "ground") { tap("jump"); S.hop = t; } }
    // hands
    if (S.still) S.stuck = 0; else if (at === "wall" && m.since > ride) { S.side = m.side; S.hop = t; S.tuck = false; tap("jump"); }
    else if (air && m.since > 0.1 && t - S.hop > 0.15) {
      const h = Math.atan2(-p.vel.x, -p.vel.z), near = s > 2 ? ray(h, 0.74 + s * 0.03, 0.8) < 0.73 + s * 0.03 : false, below = floor();
      if (near && p.vel.y < 9) { const q = W.cast(p.pos.clone().setY(p.pos.y + 0.8), new V(-Math.sin(h), 0, -Math.cos(h)), 1.6); if (q && Math.abs(q.normal.y) < 0.3) { const right = q.normal.x * Math.cos(S.go) - q.normal.z * Math.sin(S.go); S.side = right > 0 ? -1 : 1; } S.hop = t; S.tuck = false; tap("jump"); }
      else if (!S.doubled && p.vel.y < -3 && (below > 2.4 || (ahead < 4 && brave > 0.4)) && t - S.hop > 0.3) { S.doubled = true; S.hop = t; tap("jump"); }
      else if (!S.tuck && t - S.hop > 0.22 && ((below < 2.2 && p.vel.y < 0) || (p.vel.y < 0 && Math.min(ray(S.go + 1.57, 3), ray(S.go - 1.57, 3)) > 1.4))) { S.tuck = true; tap("slide"); }
    } else if (at === "slide" && m.since > glide) { tap("jump"); S.hop = t; }
    else if (at === "ground" && t > 0.3) { if (S.foe && t - S.ran > 0.05) { S.ran = t + 0.3; tap(s > 6.4 ? "slide" : "jump"); if (s <= 6.4) S.hop = t; } else if (ahead < 2.2) { if (t - S.hop > 0.35) { tap("jump"); S.hop = t; } } else if (t - S.ran > 0.16 && s > 6.4) { S.ran = t + 0.5; tap("slide"); } }
    // which way to lean: over to the far wall after a hop, then along again
    const leaning = S.side && t - S.hop < 0.36, way = S.go + (leaning ? S.side * 0.8 : 0);
    // eyes
    let want = { yaw: S.go + (leaning ? S.side * sway : 0), pitch: clamp(p.vel.y * 0.012, -0.12, 0.2) + 0.02 }, w = 7, z = 0.95;
    if (S.eyes) { want = S.eyes(); w = S.quick ?? aim; z = 0.85; } else if (g && !S.busy) {
      if (S.foe && (!S.foe.alive || t - S.since > 0.85)) { if (S.let === 0) S.let = t + 0.14; if (t >= S.let) { S.foe = null; S.let = 0; hold("ads", false); S.rest = t; } }
      // gone behind something: let go of them, and get on with it
      if (S.foe?.alive) { S.lost = W.clear(p.eyePos(), S.foe.head(new V())) ? 0 : (S.lost ?? 0) + D; if (S.lost > 0.12) { S.foe = null; S.let = 0; S.lost = 0; hold("ads", false); S.rest = t; } }
      if (!S.foe && t > 0.35 && t - (S.rest ?? -9) > 0.55 && g.ammo[0] > 0 && g.act.kind !== "reload") { const f = foes()[0]; if (f) { S.foe = f.b; S.since = t; S.fired = 0; } }
      if (S.foe) {
        w = aim; z = 0.85; if (S.foe.alive) { const q = lead(S.foe); want = S.want = q.to; const off = Math.hypot(wrap(q.now.yaw - look.yaw) * Math.cos(look.pitch), q.now.pitch - look.pitch); if (t - S.since > 0.06) hold("ads", true); if (g.ads > 0.97 && off < 0.085 / q.d && g.cool <= 0 && t - S.shot > 0.12 && W.clear(p.eyePos(), S.foe.head(new V()))) { S.shot = t; S.tries++; tap("fire"); } } else want = S.want ?? want;
      }
    }
    for (let n = 0; n < 4; n++) { const h = D / 4; look.vy += (w * w * wrap(want.yaw - look.yaw) - 2 * z * w * look.vy) * h; look.vp += (w * w * (want.pitch - look.pitch) - 2 * z * w * look.vp) * h; look.yaw += look.vy * h; look.pitch += look.vp * h; }
    const a = wrap(way - look.yaw), q = Math.abs(a); hold("forward", q < 1.18); hold("back", q > 1.96); hold("left", a > 0.39 && a < 2.75); hold("right", a < -0.39 && a > -2.75); hold("sprint", true); t += D; return look;
  } };
};
/* Runs the pilot with nobody about, all over a map, and keeps where it flowed best. */
film.flows = async ({ n = 10, seed = 1, secs = 40, len = 8, low = -99, high = 99 } = {}) => {
  const { Player } = await import("/src/game/player.ts"), { rand } = film.kit, N = game.nav, W = game.world.collision, D = 1 / 60, r = rand(seed), all = [], end = performance.now() + secs * 1000, { V } = film.kit; let tried = 0;
  while (performance.now() < end) {
    let i; do i = Math.floor(r() * N.size); while (N.region[i] !== N.main || N.y[i] < low || N.y[i] > high); tried++;
    const at = new V(N.x[i], N.y[i], N.z[i]), yaw = r() * 6.283, sd = Math.floor(r() * 1e6), p = new Player(W), down = new Set(), hit = new Set(), io = { down, press: (a) => { down.add(a); hit.add(a); }, release: (a) => down.delete(a), take: (a) => hit.delete(a), axis: (a, b) => (down.has(b) ? 1 : 0) - (down.has(a) ? 1 : 0) }, ev = [], path = [];
    p.legs = "flow"; p.tireless = true; p.spawn(at.clone().setY(at.y + 0.02), yaw); for (let k = 0; k < 40; k++) p.update(D, null, 0, 1); const P = film.pilot(p, W, io, { seed: sd, yaw }); let slow = 0, fast = 0; p.onEvent = (k) => ev.push([path.length, k]);
    for (let f = 0; f < len * 60; f++) { const l = P.step(); p.yaw = l.yaw; p.pitch = l.pitch; p.update(D, io, 0, 0.98); hit.clear(); path.push(p.pos.toArray()); if (f > 30) { fast += p.speed; if (p.speed < 5 && p.move.at !== "mantle") slow++; } if (slow > 24 || p.pos.y < -20) break; }
    if (path.length < len * 60) continue; const c = (k) => ev.filter((e) => e[1] === k).length, walls = c("wall"), ys = path.map((q) => q[1]), kinds = ["slide", "wall", "double", "mantle", "tuck"].filter((k) => c(k)).length; let turns = 0, last = null; for (const e of ev) if (["slide", "wall", "double", "mantle", "jump"].includes(e[1])) { if (e[1] !== last) turns++; last = e[1]; }
    let area = 0; const cells = new Set(path.map((q) => Math.round(q[0] / 5) + "," + Math.round(q[2] / 5))); area = cells.size;
    all.push({ score: Math.min(walls, 14) * 1.2 + kinds * 3 + film.links(ev) * 1.2 + (fast / path.length) * 1.5 + area * 0.5 - slow * 0.3 + (Math.max(...ys) - Math.min(...ys)) * 0.4, at: at.toArray().map((x) => +x.toFixed(2)), yaw: +yaw.toFixed(3), seed: sd, count: Object.fromEntries(["slide", "wall", "double", "mantle", "tuck", "jump"].map((k) => [k, c(k)])), mean: +(fast / path.length).toFixed(1), slow, rise: +(Math.max(...ys) - Math.min(...ys)).toFixed(1), path: path.filter((_, k) => k % 30 === 0).map((q) => q.map((x) => +x.toFixed(1))) });
  }
  const kept = []; for (const o of all.sort((a, b) => b.score - a.score)) { if (kept.some((k) => Math.hypot(k.at[0] - o.at[0], k.at[2] - o.at[2]) < 7)) continue; kept.push(o); if (kept.length >= n) break; } return { tried, whole: all.length, kept };
};
// how often a slide leads into another move, or another move into a slide
film.links = (moves) => { const n = moves.map((m) => m[1]).filter((k) => ["slide", "wall", "double", "mantle"].includes(k)); return n.filter((k, i) => i && (k === "slide") !== (n[i - 1] === "slide")).length; };
