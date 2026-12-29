// Runs in the page, for tools/spikes.ts, which puts SET (map, graphics, secs, quiet) in front of it. Plays a match and keeps the length of every frame and what ran in it.
localStorage.setItem("sniper-pro-max", JSON.stringify({ map: SET.map, graphics: SET.graphics, auto: false, mode: "endless", difficulty: "normal", tool: "blink", clips: true }));
const say = (o) => fetch("/__spikes", { method: "POST", body: JSON.stringify(o) }), errors = [];
addEventListener("error", (e) => errors.push(e.message)); addEventListener("unhandledrejection", (e) => errors.push(String(e.reason)));
const now = () => performance.now(), GL = WebGL2RenderingContext.prototype; let ran = {}, notes = [], depth = 0;
const add = (k, ms) => { const r = (ran[k] ??= [0, 0]); r[0] += ms; r[1]++; };
const time = (o, k, name) => { const was = o?.[k]; if (typeof was !== "function" || was.timed) return; const f = function (...a) { const s = now(); try { return was.apply(this, a); } finally { add(name, now() - s); } }; f.timed = true; o[k] = f; };
// only calls that are rare in a frame, or timing them would be the cost
for (const k of ["checkFramebufferStatus", "getError", "getParameter", "blitFramebuffer", "invalidateFramebuffer", "linkProgram", "compileShader", "getProgramParameter", "getShaderParameter", "getUniformLocation", "texImage2D", "texSubImage2D", "texStorage2D", "texStorage3D", "texSubImage3D", "compressedTexSubImage2D", "generateMipmap", "bufferData", "readPixels", "clientWaitSync", "renderbufferStorageMultisample"]) time(GL, k, `gl.${k}`);
// a thread that does the same small sum over and over. When the sum takes three times as long as it can, the machine was busy with something else and not the game
const canary = new Worker(URL.createObjectURL(new Blob([`const late = []; let best = 1e9, x = 0; setInterval(() => { const s = performance.now(); for (let i = 0; i < 1.5e6; i++) x = (x * 31 + i) | 0; const e = performance.now(), ms = e - s; best = Math.min(best, Math.max(ms, 0.5)); if (ms > best * 3 + 2) late.push([performance.timeOrigin + s, performance.timeOrigin + e]); }, 12); onmessage = () => postMessage({ late, x });`])));
// shaders this Mac has never built, as every player's are after an update that touches them: a number nobody can see, different every time
if (SET.cold) { const was = GL.shaderSource, k = (1 + SET.cold * 1e-5).toFixed(9); GL.shaderSource = function (s, text) { const out = text.includes("gl_Position") ? "gl_Position" : /#define gl_FragColor (\w+)/.exec(text)?.[1] ?? "gl_FragColor"; was.call(this, s, text.replace(/void main\(\s*(void)?\s*\)/, "void spmMain()").replace(/$/, text.includes("void main(") ? `\nvoid main() { spmMain(); ${out} *= ${k}; }` : "")); }; }
const run = async () => {
  const g = game, V = g.player.pos.constructor; await g.audio.start().catch(() => {}); await new Promise((r) => setTimeout(r, SET.wait)); g.start();
  let drive; const real = window.setInterval; window.setInterval = (f) => { drive = f; return 0; }; DRIVER; auto(true, { turn: 6, err: 0.008, react: 0.3 }); window.setInterval = real;
  const up = (o) => Object.getPrototypeOf(o);
  time(g.pipe, "render", "render"); time(up(g.pipe.shadows), "renderStatic", "shadows of the whole map"); time(up(g.pipe.shadows), "renderDynamic", "shadows that move"); time(g, "drawHud", "hud"); time(g, "jot", "tape"); time(g, "spawn", "spawn"); time(g.audio, "play", "sound"); time(g.nav, "path", "nav.path"); time(up(g.reel), "cut", "clip cut"); time(up(g.player), "update", "player");
  for (const [o, n] of [[g.squad, "bots"], [g.bullets, "bullets"], [g.mess, "mess"], [g.fx, "fx"], [g.gadgets, "gadgets"], [g.punch, "punch"], [g.panes, "panes"], [g.vm, "viewmodel"]]) time(up(o), "update", n);
  // which thing was being drawn, when drawing one takes long
  const draw = g.pipe.renderer.renderBufferDirect; g.pipe.renderer.renderBufferDirect = function (cam, scene, geo, mat, o, group) { const s = now(); draw.call(this, cam, scene, geo, mat, o, group); const ms = now() - s; if (ms > 6) notes.push(`drew ${o.name || o.parent?.name || o.type} ${mat.name || mat.type} #${o.id} ${ms.toFixed(0)} ms`); };
  const strike = g.bells.strike.bind(g.bells); g.bells.strike = (...a) => { notes.push("bell struck"); strike(...a); };
  g.scene.traverse((o) => { if (o.isLight && o.layers.mask !== -1) errors.push(`${o.type} isn't on every layer, so every shader is looked up again every frame (see everywhere in lighting.ts)`); });
  let body; g.scene.traverse((o) => { if (o.isSkinnedMesh) body = o; }); let skinned = Object.getPrototypeOf(body); while (!Object.hasOwn(skinned, "computeBoundingSphere")) skinned = Object.getPrototypeOf(skinned);
  const bounds = skinned.computeBoundingSphere; skinned.computeBoundingSphere = function () { if (!errors.some((e) => e.startsWith("a body"))) errors.push("a body was measured corner by corner while playing (see around in models.ts)"); bounds.call(this); };
  const quiet = (ms) => new Promise((r) => setTimeout(r, ms));
  // a kill replay, watched from the pause menu as a player would, and then back to the match
  const replay = async () => { if (!g.reel.clips.length) g.reel.keep(); const c = g.reel.clips.at(-1) ?? g.reel.takes.at(-1); if (!c) return; if (!menu.reel) await menu.films(); g.setPhase("paused"); const t = menu.reel.p.t; notes.push("replay on"); let ok = false; try { ok = await t.play({ ...c, roll: async () => c.roll }, "eyes"); shows += +ok; await quiet(4000); t.look("film"); await quiet(4000); } finally { t.stop(); notes.push(ok ? "replay off" : "no replay"); g.resume(true); } }; let shows = 0; const films = [0.45, 0.85].map((k) => SET.secs * k);
  const frames = [], info = g.pipe.renderer.info, T = now(), programs = info.programs.length; let last = 0, smoke = 8, ring = 12, over = false, kills = 0, deaths = 0, alive = true;
  const tap = (a) => { g.input.press(a); setTimeout(() => g.input.release(a), 60); }, props = [[14, "knife", () => tap("knife")], [16, "primary", () => tap("primary")], [18, "second gun", () => tap("secondary")], [20, "primary", () => tap("primary")], [24, "can", () => { g.gadgets.sipping = 0; }]];
  const frame = g.frame.bind(g); g.frame = (dt) => {
    const s = now(), t = (s - T) / 1000; if (over) return frame(dt);
    drive(); if (g.self.alive !== alive) { alive = g.self.alive; notes.push(alive ? "respawn" : "died"); deaths += +!alive; }
    if (alive && g.phase === "playing" && t > smoke) { smoke = t + 20; g.input.press("smoke"); setTimeout(() => g.input.release("smoke"), 60); notes.push("smoke"); } if (alive && Math.abs(t % 23 - 1) < 0.02) { g.input.press("nade"); setTimeout(() => g.input.release("nade"), 60); }
    if (!SET.quiet && t > ring && g.bells.list.length) { ring = t + 20; const b = g.bells.list[0]; g.bells.strike(0, new V(b.at[0] + 0.3, b.at[1] + 0.1, b.at[2]), new V(0.2, 0, 0.1)); }
    if (alive && !SET.quiet) while (props[0]?.[0] < t) { const [, name, use] = props.shift(); use(); notes.push(name); }
    if (!SET.quiet && t > films[0]) { films.shift(); replay().catch((e) => errors.push(`replay: ${e.message}`)); }
    const driven = now() - s; frame(dt); const e = now(); if (frames.length && info.programs.length > frames.at(-1).programs) notes.push(`${info.programs.length - frames.at(-1).programs} shaders built`); if (g.score.kills !== kills) { kills = g.score.kills; notes.push("kill"); }
    // a frame's length is known when the next one starts, so what ran is kept with the gap that follows it
    if (last) { const f = frames.at(-1); if (f) { f.gap = s - last; if (f.gap < 14 && !f.notes.length) frames[frames.length - 1] = { at: f.at, t: f.t, gap: f.gap, js: f.js, ran: {}, notes: [], programs: f.programs }; } } last = s; frames.push({ at: performance.timeOrigin + s, t, ads: +g.ads.toFixed(1), gap: 0, js: e - s - driven, driven, ran, notes, programs: info.programs.length, tex: info.memory.textures, tris: info.render.triangles }); ran = {}; notes = [];
    if (t > SET.secs) { over = true; frames.pop(); canary.postMessage(0); canary.onmessage = ({ data: { late } }) => void say({ late, shows, left: { geometries: info.memory.geometries, textures: info.memory.textures }, frames, errors, kills, deaths, programs: [programs, info.programs.length], size: [g.pipe.size.x, g.pipe.size.y], agent: navigator.userAgent, struck: g.bells.state.length }); }
  };
};
const wait = setInterval(() => { if (window.ready && game.world) { clearInterval(wait); run().catch((e) => say({ failed: String(e.stack ?? e) })); } }, 100);
