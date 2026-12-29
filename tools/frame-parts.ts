/**
 * What each part of a frame costs, whether or not there's a setting for it: `bun run build && bun tools/frame-parts.ts [gpu|cpu] [rounds, 6] [map ...]`.
 * `gpu` takes one part right out of the picture at a time and times it against the whole picture just before or after, so it says the most a setting for that part could ever save. `cpu` plays a match full of blasts and says how long the page spent on each thing in a frame. What came of it is in docs/graphics-settings.md.
 * It needs Chrome and an otherwise quiet graphics card. DIST names a build somewhere else, and LESS='{"bits":0}' turns settings down first.
 */
import { loadavg } from "node:os";
import { chromium, type Page } from "playwright-core";
import { PRESETS } from "../src/engine/graphics";

const [mode = "gpu", n = "6", ...asked] = process.argv.slice(2), rounds = +n, maps = asked.length ? asked : ["highwater", "blockparty", "freighter", "greenstone"], dist = process.env.DIST ?? "dist";
const med = (a: number[]) => [...a].sort((x, y) => x - y)[a.length >> 1]!;
const server = Bun.serve({ port: 0, async fetch(r) { const p = new URL(r.url).pathname, f = Bun.file(dist + (p === "/" ? "/index.html" : p)), ok = await f.exists(); return new Response(ok ? f : null, { status: ok ? 200 : 404, headers: { "Cross-Origin-Opener-Policy": "same-origin", "Cross-Origin-Embedder-Policy": "require-corp" } }); } });
const chrome = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist", "--mute-audio", "--disable-background-timer-throttling", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows", "--autoplay-policy=no-user-gesture-required"] });

/** Left out while the page runs. Each is given the page's `game` and everything in the scene, and hands back what puts it back. */
const OUT: Record<string, string> = {
  "nothing": "() => {}",
  "water": "hide((o, m) => /^(water|sea|falls)/.test(m.customProgramCacheKey?.() ?? ''))",
  "leaves and grass": "hide((o, m) => m.alphaMap && !m.transparent)",
  "dirt and pictures laid over walls": "hide((o, m) => m.alphaMap && m.transparent)",
  "rain, snow and splashes": "hide((o, m) => m.uniforms?.uCover && m.uniforms?.uRain)",
  "see-through glass": "hide((o, m) => m.transparent && !m.uniforms && !m.alphaMap && o.name)",
  "every scanned prop": "hide((o, m) => o.isInstancedMesh && m.name)",
  "small scanned props": "hide((o, m) => { if (!o.isInstancedMesh || !m.name) return false; o.geometry.computeBoundingSphere(); return o.geometry.boundingSphere.radius < 0.35; })",
  "scanned props past 40 m": "far(40)",
  "hung, moving and loose things": "hide((o) => moving.has(o))",
  "glow round the sun": "hide((o) => o === game.pipe.glow)",
  "the gun in your hands": "hide((o) => under(o, game.vm.root))",
  "people": "hide((o) => game.rigs.some((r) => under(o, r.root) || under(o, r.gun)))",
  "shadows of what moves": "(() => { const s = game.pipe.shadows; s.renderDynamic = () => {}; return () => { delete s.renderDynamic; }; })()",
  "bloom": "skip(['down', 'up'])", "corner shading": "skip(['ao', 'aoBlur'])", "fog and beams": "skip(['volume', 'fogLift', 'volBlur'])", "blur of the fog": "skip(['fogLift', 'volBlur'])",
};
/** Taken out of the shaders as they're built, so each needs a page of its own. */
const CUT: Record<string, readonly (readonly [RegExp, string])[]> = {
  "dirt low on walls, and blotches": [[/if \( spmUp > 0\.0 \) \{/g, "if ( false ) {"], [/float spmBig = [^;]+;/g, "float spmBig = 0.55;"]],
  "wear on plain paint and metal": [[/float wnFade = [^;]+;/g, "float wnFade = 0.5;"], [/float wnRun = [^;]+;/g, "float wnRun = 0.0;"], [/if \( wnNear > 0\.0 \)/g, "if ( false )"], [/vec4 hnMark = texture\w*\( uHands[^;]+;/g, "vec4 hnMark = vec4( 0.5, 0.0, 0.5, 0.5 );"], [/float hnScan = [^;]+;/g, "float hnScan = 1.0;"]],
  "trodden floors": [[/if \( tdOn > 0\.0 \)/g, "if ( false )"]],
  "rust, damp and puddles": [[/float wtB = [^;]+;/g, "float wtB = 0.0, wtRun = 0.0;"], [/float wtRust = [^;]+;/g, "float wtRust = 0.0;"], [/if \( uRain > 0\.0 \) \{/g, "if ( false ) {"]],
  "soft edges of sun shadows": [[/float spmTent\( highp sampler2DShadow m, vec3 c, float texel \) \{/g, "float spmTent( highp sampler2DShadow m, vec3 c, float texel ) { return texture( m, c );"], [/float spmTent\(highp sampler2DShadow m, vec3 c, float texel\) \{/g, "float spmTent(highp sampler2DShadow m, vec3 c, float texel) { return texture(m, c);"]],
  "light on edges and through cloth": [[/#define SPM_(RIM|THIN)/g, ""]],
  "film grain": [[/col \+= \( hash\( vUv \* 913\.0[^;]+;/g, ""]],
  "foam, small ripples and light on the bottom": [[/float wGust = [^;]+;/g, "float wGust = 0.5;"], [/, wLace = [^;]+;/g, ", wLace = 0.5;"], [/if \( wLost\.z < 1\.0 \)/g, "if ( false )"], [/if \( uSteps > 0 && wPx < 0\.16/g, "if ( false && wPx < 0.16"]],
  "every way of wearing at once": [], "texture sharpness at a slant": [],
};
CUT["every way of wearing at once"] = ["dirt low on walls, and blotches", "wear on plain paint and metal", "trodden floors", "rust, damp and puddles"].flatMap((k) => CUT[k]!);

async function open(map: string, cut = "") {
  const c = await chrome.newContext({ viewport: { width: 2560, height: 1440 }, serviceWorkers: "block" }), p = await c.newPage(); p.on("pageerror", (e) => console.log("page error", e.message)); p.on("console", (m) => { if (/shader|GL_/.test(m.text())) console.log(cut, m.text().slice(0, 300)); });
  await p.route((u) => u.hostname !== "localhost", (r) => r.abort());
  await p.addInitScript(`localStorage.setItem("sniper-pro-max", ${JSON.stringify(JSON.stringify({ map, graphics: { ...PRESETS.high, ...JSON.parse(process.env.LESS ?? "{}") }, auto: false, clips: mode === "cpu", mode: "endless", difficulty: "normal", toured: true }))}); window.cuts = 0;
    { const G = WebGL2RenderingContext.prototype, was = G.shaderSource, cuts = [${(CUT[cut] ?? []).map(([a, b]) => `[${a}, ${JSON.stringify(b)}]`).join(",")}]; G.shaderSource = function (s, t) { for (const [a, b] of cuts) t = t.replace(a, () => { window.cuts++; return b; }); return was.call(this, s, t); };
      ${cut === "texture sharpness at a slant" ? "const f = G.texParameterf; G.texParameterf = function (a, b, v) { if (b === 0x84fe) { window.cuts++; v = 1; } return f.call(this, a, b, v); };" : ""} }`);
  await p.goto(`http://localhost:${server.port}/`); await p.waitForFunction("window.ready && !document.querySelector('#boot:not(.out)')", null, { timeout: 300_000 }); await p.waitForTimeout(2500); return p;
}
/** In the page: stops the clock, stands where the lanes are and gives back a timer. */
const STAGE = `(() => {
  const g = game, pipe = g.pipe, gl = pipe.renderer.getContext(), px = new Uint8Array(4), c = g.cam, V = c.position.constructor, w = g.world; window.requestAnimationFrame = () => 0; g.show = () => {}; for (const o of g.actors) o.visible = false; g.vm.root.visible = true;
  const views = w.def.lanes.flatMap((l) => [[l[0], l[1]], [l[l.length >> 1], l[0]]]).slice(0, 6).map(([a, b]) => [[a[0], a[1] + 1.62, a[2]], [b[0], b[1] + 1.62, b[2]]]);
  const under = (o, r) => { for (; o; o = o.parent) if (o === r) return true; return false; }, all = []; g.scene.traverse((o) => { if (o.isMesh) all.push(o); });
  const props = all.filter((o) => o.isInstancedMesh && o.material.name), moving = new Set(all.filter((o) => !o.matrixWorldAutoUpdate || (o.name && !w.group.children.includes(o))));
  const hide = (is) => { const off = all.filter((o) => o.visible && is(o, Array.isArray(o.material) ? o.material[0] : o.material)); for (const o of off) o.visible = false; return () => { for (const o of off) o.visible = true; }; };
  const far = (m) => hide((o) => { if (!props.includes(o)) return false; for (let i = 0; i < o.count; i++) { const a = o.instanceMatrix.array, d = Math.hypot(a[i * 16 + 12] - c.position.x, a[i * 16 + 13] - c.position.y, a[i * 16 + 14] - c.position.z); if (d < m) return false; } return true; });
  const skip = (names) => { const qs = names.map((n) => pipe[n]), run = Object.getPrototypeOf(pipe).run; pipe.run = function (q, t) { if (!qs.includes(q)) run.call(pipe, q, t); }; return () => { delete pipe.run; }; };
  const stand = ([from, at]) => { c.fov = 75; c.aspect = innerWidth / innerHeight; c.position.set(...from); c.lookAt(...at); c.updateProjectionMatrix(); c.updateMatrixWorld(); };
  const draw = (n) => { const a = performance.now(); for (let i = 0; i < n; i++) pipe.render(g.scene, c, c.position); const b = performance.now(); pipe.renderer.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return [(performance.now() - a) / n, (b - a) / n]; };
  const parts = { ${Object.entries(OUT).map(([k, v]) => `${JSON.stringify(k)}: () => ${v}`).join(",\n")} };
  window.time = (part, v) => { stand(views[v]); const back = parts[part](); draw(3); const t = [draw(6), draw(6), draw(6)]; back?.(); return [0, 1].map((k) => Math.min(...t.map((x) => x[k]))); }; return views.length;
})()`;
const pct = (x: number) => `${(x * 100).toFixed(1)}%`.padStart(7);
try {
  for (const map of maps) {
    if (mode === "gpu") {
      const home = await open(map), views = await home.evaluate(STAGE) as number; const got = new Map<string, { high: number[]; out: number[]; own: number[] }>();
      /** Turn about, view by view. Whatever else the card is doing can only make a frame slower, so the fastest of each is the one that counts. */
      const pair = async (name: string, page: Page, part: string) => {
        const g = { high: Array(views).fill(1e9), out: Array(views).fill(1e9), own: [] as number[] }; got.set(name, g);
        for (let r = 0; r < rounds; r++) for (let v = 0; v < views; v++) { const high = () => home.evaluate(`time("nothing", ${v})`) as Promise<number[]>, out = () => page.evaluate(`time(${JSON.stringify(part)}, ${v})`) as Promise<number[]>; let h, o; if (r % 2) { o = await out(); h = await high(); } else { h = await high(); o = await out(); } g.high[v] = Math.min(g.high[v]!, h[0]!); g.out[v] = Math.min(g.out[v]!, o[0]!); g.own.push(h[1]! - o[1]!); }
      };
      for (const k of Object.keys(OUT)) await pair(k, home, k);
      for (const cut of ["a second page, the same", ...Object.keys(CUT)]) { const p = await open(map, cut); await p.evaluate(STAGE); await pair(cut, p, "nothing"); const n = await p.evaluate("cuts"); if (cut in CUT && !n) console.log("nothing was cut for", cut); await p.context().close(); }
      const highs = Array.from({ length: views }, (_, v) => Math.min(...[...got.values()].map((g) => g.high[v]!)));
      console.log(`\n${map}: a frame takes ${med(highs).toFixed(1)} ms, load ${loadavg()[0]!.toFixed(0)}\n${"without".padEnd(46)} saves    most   least   page's own ms`);
      for (const [k, g] of got) { const save = g.out.map((o, v) => 1 - o / g.high[v]!); console.log(`${k.padEnd(46)}${pct(med(save))} ${pct(Math.max(...save))} ${pct(Math.min(...save))}   ${med(g.own).toFixed(2)}`); }
      await home.context().close();
    } else {
      const p = await open(map), driver = await Bun.file(new URL("./driver.js", import.meta.url)).text();
      const out = await p.evaluate(`(async () => { ${driver}
        const g = game, V = g.player.pos.constructor, spent = {}; let frames = 0, all = 0;
        const time = (o, k, name) => { const was = o?.[k]; if (typeof was !== "function") { (spent["missing " + name] = 0); return; } o[k] = function (...a) { const s = performance.now(); try { return was.apply(this, a); } finally { spent[name] = (spent[name] ?? 0) + performance.now() - s; } }; };
        g.start(); auto(true, { turn: 6, err: 0.008, react: 0.3 });
        time(g.pipe, "render", "drawing it all"); time(g.pipe.shadows, "renderDynamic", "  of it, shadows of what moves"); time(g, "drawHud", "hud"); time(g, "jot", "recording for clips and replays"); time(g.player, "update", "you"); time(g.vm, "update", "gun in your hands"); time(g.audio, "listen", "where sounds are"); time(g, "stir", "cloth and plants");
        for (const [o, n] of [[g.squad, "bots, their thinking and bodies"], [g.bullets, "bullets"], [g.mess, "drinks, glitter and stains"], [g.fx, "dust, sparks, casings, fire"], [g.gadgets, "grapples and gliders"], [g.punch, "punched walls"], [g.panes, "glass"], [g.bells, "bells and hung things"], [g.fixtures, "machines and lamps"], [g.loose, "loose things falling"], [g.cracks, "ice"], [g.powder, "smoke"], [g.vent, "vents"]]) time(o, "update", n);
        time(g.world.belfry, "show", "drawing hung things where they are"); time(g.world.fittings, "show", "drawing machines and lamps"); time(g.world.looseDrawn, "show", "drawing loose things where they are"); time(g.world.glazing, "show", "drawing broken glass"); 
        const frame = g.frame.bind(g); g.frame = (dt) => { const s = performance.now(); frame(dt); all += performance.now() - s; frames++; };
        const end = performance.now() + ${rounds * 10_000}; let k = 0; const marks = [];
        while (performance.now() < end) { await new Promise((r) => setTimeout(r, 700)); if (g.phase !== "playing" || !g.self.alive) continue; k++; const e = g.player.eyePos(), a = k * 2.4, at = new V(e.x + Math.cos(a) * 6, e.y, e.z + Math.sin(a) * 6), hit = g.world.collision.cast(e, at.clone().sub(e).normalize(), 12)?.point ?? at; g.fx.explode(hit, 1); for (const s of [g.panes, g.stirs]) try { s.blast?.(hit, 5, 100); } catch {}
          const n = g.world.belfry.list.length; if (n) g.bells.strike(k % n, new V(...g.world.belfry.list[k % n].at), new V(0.3, 0, 0.2)); if (g.loose.list.length) try { g.loose.shed(k % g.loose.list.length, hit, new V(0.1, 0, 0.1), 0); } catch {} }
        return { frames, all: all / frames, spent: Object.entries(spent).map(([k, v]) => [k, v / frames]).sort((a, b) => b[1] - a[1]), kills: g.score.kills }; })()`) as { frames: number; all: number; spent: [string, number][]; kills: number };
      console.log(`\n${map}: ${out.frames} frames, ${out.kills} kills, the page works ${out.all.toFixed(2)} ms a frame, load ${loadavg()[0]!.toFixed(0)}`); for (const [k, v] of out.spent) console.log(`${k.padEnd(40)} ${v.toFixed(3)} ms ${pct(v / out.all)}`); await p.context().close();
    }
  }
} finally { await chrome.close(); server.stop(true); }
process.exit(0);
