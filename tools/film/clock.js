/* Runs before the page. Once `film.on`, time only moves when film.tick says so, so every frame can take as long as it likes to draw. */
(() => {
  const f = (window.film = { on: false, t: 0, q: [], n: 1e9, seen: new WeakMap() });
  const raf = requestAnimationFrame.bind(window), st = setTimeout.bind(window), ct = clearTimeout.bind(window), pn = performance.now.bind(performance);
  f.real = () => new Promise((r) => raf(() => raf(r)));
  window.requestAnimationFrame = (c) => (f.on ? 0 : raf((t) => { if (!f.on) c(t); }));
  window.setTimeout = (c, ms = 0, ...a) => { if (!f.on) return st(c, ms, ...a); const id = ++f.n; f.q.push({ id, at: f.t + ms, run: () => c(...a) }); return id; };
  window.clearTimeout = (id) => { if (id > 1e9) f.q = f.q.filter((x) => x.id !== id); else ct(id); };
  performance.now = () => (f.on ? f.t : pn());
  f.freeze = () => { if (!f.on) { f.t = pn(); f.on = true; } };
  /** Moves timers and CSS animations on by `ms`. */
  f.tick = (ms) => {
    f.t += ms; const due = f.q.filter((x) => x.at <= f.t); f.q = f.q.filter((x) => x.at > f.t); due.forEach((x) => x.run());
    // left paused at its end, an animation looks the way a finished one would
    for (const a of document.getAnimations()) { if (!f.seen.has(a)) { a.pause(); f.seen.set(a, f.t); } a.currentTime = f.t - f.seen.get(a); }
  };
})();
