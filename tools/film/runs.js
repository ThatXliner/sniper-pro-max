/* Looks for a good line: somewhere to run, jump or swing without bumping into anything, with somebody in view when the shot comes. Every candidate is run through the game's own legs. */
film.runs = async ({ keys, to, fire = [], n = 5, seed = 1, near = 14, far = 42, cone = 14, floor = 7, still = false, lead = 0.5, min = 0 }) => {
  const { Player } = await import("/src/game/player.ts"), { rand, V } = film.kit, N = game.nav, W = game.world.collision, D = 1 / 60, r = rand(seed), out = [], end = performance.now() + 45000;
  const cell = () => { for (;;) { const i = Math.floor(r() * N.size); if (N.region[i] === N.main) return new V(N.x[i], N.y[i], N.z[i]); } };
  while (out.length < n && performance.now() < end) {
    const at = cell(), yaw = r() * Math.PI * 2, p = new Player(W), down = new Set(), hit = new Set(), eyes = [], inp = { down, take: (a) => hit.delete(a), axis: (a, b) => (down.has(b) ? 1 : 0) - (down.has(a) ? 1 : 0) }; let ok = true, bite, aim = 0, dist = 0, last = at.clone();
    p.spawn(at.clone().setY(at.y + 0.02), yaw); for (let i = 0; i < 20; i++) p.update(D, null, 0, 1);
    const q = keys.map((k) => [...k]);
    for (let t = 0; t < to && ok; t += D) {
      while (q[0] && t >= q[0][0] - 1e-6) { const [, what, arg] = q.shift(); if (what === "press") { down.add(arg); hit.add(arg); if (arg === "ads") aim = 1; } else if (what === "tap") hit.add(arg); else if (what === "release") { down.delete(arg); if (arg === "ads") aim = 0; } else if (what === "hook") { const e = p.eyePos(), d = new V(-Math.sin(yaw) * Math.cos(arg), Math.sin(arg), -Math.cos(yaw) * Math.cos(arg)), h = W.cast(e, d, 34); if (!h || h.distance < 13) { ok = false; break; } bite = h.point.toArray(); p.hook(h.point); } }
      p.update(D, inp, aim, 0.94); eyes.push(p.eyePos()); if (!still && t > 0.55 && p.speed < floor && t < Math.max(...fire, 0) + 0.1) ok = false; if (p.pos.y < at.y - 4) ok = false; dist += last.distanceTo(p.pos); last.copy(p.pos);
    }
    if (!ok || dist < min) continue;
    const cast = [], f0 = new V(-Math.sin(yaw), 0, -Math.cos(yaw));
    for (const f of fire) {
      const E = eyes[Math.round(f / D)], B = eyes[Math.max(0, Math.round((f - lead) / D))]; let got;
      for (let k = 0; k < 160 && !got; k++) {
        const A = cell(), v = A.clone().sub(E).setY(0), d = v.length(); if (d < near || d > far || v.normalize().dot(f0) < Math.cos((cone * Math.PI) / 180) || cast.some((c) => c[0].distanceTo(A) < 2.5)) continue;
        const side = new V(-v.z, 0, v.x), P = [A.clone().addScaledVector(side, -1), A, A.clone().addScaledVector(side, 1)];
        if (P.every((x) => { const g = W.cast(x.clone().setY(x.y + 1.2), new V(0, -1, 0), 2.4); if (!g || Math.abs(g.point.y - A.y) > 0.4) return false; x.y = g.point.y; return [0.6, 1.65].every((y) => W.clear(E, x.clone().setY(x.y + y))) && W.clear(B, x.clone().setY(x.y + 1.6)); })) got = r() < 0.5 ? [P[0], P[2]] : [P[2], P[0]];
      } if (!got) break; cast.push(got);
    }
    if (cast.length < fire.length) continue; const R = (a) => a.toArray().map((x) => +x.toFixed(2)), ahead = at.clone().addScaledVector(f0, 30).setY(at.y + 2);
    out.push({ at: R(at), start: { at: R(ahead) }, cast: cast.map((c) => ({ path: c.map(R), speed: 1.3 })), bite: bite?.map((x) => +x.toFixed(2)), d: cast.map((c) => +c[0].distanceTo(eyes[0]).toFixed(0)), dist: +dist.toFixed(1) });
  } return out;
};
