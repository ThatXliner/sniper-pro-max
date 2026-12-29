/** Pictures for the tutorial's lesson cards, from the real game: with `bun run dev` going, `bun tools/thumbs.ts [id,id...]`.
 *  Each lesson in LESSONS is played on the yard by the hands in SHOTS below, frame by frame, until `at` holds. That frame is kept, seen through your
 *  own eyes or from a camera beside a body that moves as you do, and so is a short loop of the frames up to it, for when the card is hovered.
 *  Writes public/lessons/<id>.webp and <id>.webm. PORT=5188 picks the dev server, RAW=1 also keeps a full-size png of each in playtest/thumbs, and
 *  LOOK=1 writes a sheet of them all there. Run it again whenever the game looks or moves differently.
 *  DEMO=1 makes the hard moves' recordings instead, played on the lesson's card while you stand still: each move in DEMOS done whole through your own eyes,
 *  as public/lessons/<name>.demo.webm, with when each key was down in <name>.demo.json, so the card lights them as the recording plays. A lesson names its recording,
 *  and can name another under Core. `bun tools/thumbs.ts climb.core` with DEMO=1 makes just that one. */
import { mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { $ } from "bun";
import { chromium } from "playwright-core";
import sharp from "sharp";
import { holdover, PHYSICS, weaponOf, type Physics } from "../src/game/config";
import { JUMP } from "../src/game/player";
import { SEAT } from "../src/game/reload";
import { LESSONS, under } from "../src/game/tutorial";
import { ALLEY, LEDGE, STANDS, TARGETS, WINDOW } from "../src/world/maps/yard/layout";

type V3 = [number, number, number];
/** Where the camera is. `eye` is your own. Otherwise it stands `from` metres to your right, up and behind, looking at `to` (the same way, from your feet).
 *  With `ground`, its height is from the ground, not from you; with `world`, `from` is a place on the map and `to` one too. */
type View = "eye" | { from: V3; to: V3; fov: number; ground?: boolean; world?: boolean };
interface Shot {
  /** The hands, run before every frame: `p` the player, `i` the keys, `t` seconds in, `tap(a)` presses for one frame, `hold(a)` keeps it down, `s` a scratch pad, `near(t, at)` is true on the frame at `at`, `g` the game. */
  go: string;
  /** Says when the frame to keep has come, on the same names and `g` the game. */
  at: string;
  view: View;
  /** at full speed throughout, as a demo is */ full?: boolean; /** the rules your legs follow in it, Core when it isn't said */ physics?: Physics;
  /** where to start, if not the lesson's own spot, and which way to face */ from?: V3; yaw?: number;
  /** a point to look at before it starts, with the sights up when `aim` */ face?: V3; aim?: boolean; /** what `s` starts with */ pad?: Record<string, number>;
  /** the part of the frame kept, as shares of it: left, top and width, the height going with it. Never under half, so nothing is blown up. */ crop?: [number, number, number];
  /** Draws the path of the first round you fire, where it really went frame by frame, from the muzzle until it meets something, and the straight line it was
   *  sent along beside it, for a camera that isn't your eye. `s.landed` is when it got there. */ trail?: boolean;
  /** seconds the loop goes on past the kept frame */ after?: number;
}

const run = "hold('forward'); hold('sprint');";
const SIDE: View = { from: [3.6, 1.2, 0.8], to: [0, 1, -0.6], fov: 50 };
/** In the alley you run east, turn in at the wall on your right, jump at it and run along it. */
const ALLEY_IN = `${run} if (p.pos.x > ${ALLEY.x0 + 1} && !s.in) { s.in = 1; p.yaw -= 0.45; } if (s.in && p.pos.z > ${ALLEY.z1 - 1.2}) hold('jump'); if (p.move.at === 'wall' && !s.along) { s.along = 1; p.yaw += 0.45; }`;
/** Wall to wall the lesson's way: no keys held, a jump at `from` seconds, then a tap each time a kick would work. */
const climbing = (from: number) => `s.wait = (s.wait ?? 0) - 1; if (near(t, ${from})) { tap('jump'); return; } if (t > ${from + 0.1} && s.wait < 0 && p.could('kick') && !(p.move.at === 'air' && p.move.since < 0.1)) { tap('jump'); s.wait = 6; }`;
/** Under Core: from looking along the gap, turn to look across at the far wall, and keep looking there while you climb. The turn comes after the frames a demo skips. */
const ACROSS = "if (t > 0.5 && t < 1.05) p.yaw = (-Math.PI / 2) * (1 + Math.cos(Math.PI * Math.min(1, (t - 0.5) / 0.5))) / 2;";
/** Notes when a climb starts, in `s.up`. */
const CLIMBED = "if (p.move.at === 'mantle') s.up ??= t;";
/** How far over the far target the drop shot aims, for the Sharps' sights as they're set. */
const far = Math.hypot(TARGETS.far[0] - STANDS.range.at[0], TARGETS.far[2] - STANDS.range.at[2]), fall = Math.tan(holdover(weaponOf("sharps")!, far)) * far;
const chest = (at: V3, y: number): V3 => [at[0], y, at[2]];
/** Low beside the far target, looking back up the range at the round coming down onto it, under the line it was sent along. The sights can't show this:
 *  the Sharps kicks them off your eye before its round gets there. */
const DROP: View = { from: [33, 1.15, 25.5], to: [17.8, 3.9, 14.5], fov: 48, world: true };
const SHOTS: Record<string, Shot> = {
  sprint: { go: run, at: "t > 1.25", view: { from: [1.5, 1.15, -3], to: [0, 0.95, 0], fov: 46 } },
  slide: { go: `${run} if (near(t, 0.9)) tap('slide');`, at: "p.move.at === 'slide' && p.move.since > 0.2", view: { from: [1.6, 0.55, -3], to: [0, 0.5, 0], fov: 46 } },
  hop: { go: `${run} if (near(t, 0.6)) tap('slide'); if (near(t, 0.78)) tap('jump');`, at: "p.move.at === 'air' && p.vel.y < 0.6", view: SIDE },
  dive: { go: `${run} if (near(t, 0.8)) tap('dive');`, at: "p.move.at === 'air' && p.move.dived && p.move.since > 0.28", view: SIDE },
  ledge: { go: `hold('forward'); if (p.pos.z < ${LEDGE.face + 1.1}) i.press('jump'); ${CLIMBED}`, at: "t > s.up + 0.1", view: { from: [3, 1.6, 1.2], to: [0, 1, -0.8], fov: 50 } },
  window: { go: `hold('forward'); if (p.pos.z - ${WINDOW.z} < 1.2) hold('jump'); ${CLIMBED}`, at: "t > s.up + 0.12", view: { from: [-1.7, 1.9, 2.4], to: [0, 1.3, -1], fov: 52 } },
  chain: { go: `${run} if (near(t, 0.8)) tap('jump'); if (near(t, 0.98)) tap('slide');`, at: "p.move.at === 'air' && p.move.since > 0.34", view: SIDE },
  carve: { go: `${run} if (near(t, 0.6)) tap('slide'); if (near(t, 0.7)) tap('jump'); if (t > 0.8) { i.release('forward'); hold('left'); p.yaw += 1.4 / 60; }`, at: "t > 1.15 && p.move.at === 'air'", view: { from: [-0.6, 3.2, 4.2], to: [0, 0.6, -1.5], fov: 50 } },
  super: { go: `${run} if (near(t, 0.8)) tap('jump'); if (near(t, 0.97)) tap('dive');`, at: "t > 1.1 && p.move.at === 'air' && p.vel.y < 0.2", view: { from: [7.5, 0.7, 1], to: [0, 0.4, -1], fov: 50, ground: true } },
  slidesuper: { go: `${run} if (near(t, 0.7)) tap('slide'); if (near(t, 0.85)) tap('jump'); if (near(t, 1.02)) tap('dive');`, at: "t > 1.2 && p.move.at === 'air' && p.vel.y < 0.2", view: { from: [8.5, 0.7, 2], to: [0, 0.2, -2], fov: 52, ground: true } },
  wallrun: { go: ALLEY_IN, at: "p.move.at === 'wall' && p.move.since > 0.22", view: { from: [-1.4, 1.3, 3.6], to: [0.5, 1.1, -1.5], fov: 55 } },
  walljump: { go: `${ALLEY_IN} if (p.move.at === 'wall' && s.on === undefined) s.on = t; if (s.on !== undefined && t > s.on + 0.3) { i.release('jump'); if (near(t, s.on + 0.32)) tap('jump'); }`, at: "s.on !== undefined && t > s.on + 0.5", view: { from: [-0.4, 1.5, 4.2], to: [0, 1.2, -1.5], fov: 55 } },
  double: { go: `${run} if (near(t, 0.6)) tap('jump'); if (near(t, 0.85)) tap('jump');`, at: "t > 0.98", view: SIDE },
  climb: {
    // seen through your own eyes halfway up, looking along the gap
    go: climbing(0.1), physics: "current",
    at: "p.pos.y > 3.9 && p.vel.y > 0", view: "eye",
  },
  scope: { face: chest(TARGETS.near[1]!, 1.45), aim: true, go: "if (near(t, 0.5)) i.wheel = -1;", at: "t > 0.9", view: "eye" },
  flat: { face: chest(TARGETS.far, 1.3), aim: true, go: "if (near(t, 0.2)) i.wheel = -1;", at: "t > 0.7", view: "eye" },
  drop: { face: chest(TARGETS.far, 1.3 + fall), aim: true, trail: true, go: "if (near(t, 0.5)) { const b = g.squad.bots[0].pos, e = p.eyePos(); p.yaw = Math.atan2(e.x - b.x, e.z - b.z); } if (near(t, 0.6)) tap('fire');", at: "t > s.landed + 0.04", view: DROP, after: 0.5 },
  bolt: { face: chest(TARGETS.near[1]!, 1.4), aim: true, go: "hold('ads'); if (near(t, 0.6)) tap('fire');", at: "g.act.kind === 'bolt' && g.act.t > 0.47", view: "eye", crop: [0.4, 0.38, 0.6] },
  cancel: { face: chest(TARGETS.near[1]!, 0.4), full: true, go: `if (near(t, 0.1)) g.ammo[g.slot] = 1; if (near(t, 0.2)) tap('reload'); if (g.act.kind === 'reload' && g.act.t >= ${SEAT} && !s.swap) { s.swap = 1; tap('secondary'); }`, at: "g.act.kind === 'reload' && g.act.t > 0.42", view: "eye", crop: [0.12, 0.3, 0.7], after: 0.55 },
  wall: { face: chest(TARGETS.booth, 1.3), aim: true, go: "if (near(t, 0.3)) tap('fire');", at: "t > 0.4", view: { from: [31, 7.5, -50], to: [39.5, 0.6, -44.5], fov: 58, world: true } },
  cook: { face: chest(TARGETS.pit, 4), go: "if (t > 0.2) hold('nade');", at: "t > 1.4", view: "eye" },
};

/** The hard moves done whole, the way each lesson teaches it, for the recording on its card. Ends once `at` holds. */
const TOP = `p.move.at === 'air' && !p.move.dived && p.move.since > 0.1 && p.vel.y < ${(JUMP * 0.12).toFixed(2)}`;
/** Under Core the dive throws you up again only at the very top. */
const PEAK = `p.move.at === 'air' && !p.move.dived && p.move.since > 0.1 && Math.abs(p.vel.y) < ${(JUMP * 0.1).toFixed(2)}`;
/** Running, and once you've landed flat, sprint let go a moment and pressed again to get up, as the lesson says. */
const GET_UP = "if (p.prone && p.grounded) { s.flat = (s.flat ?? 0) + 1; if (s.flat < 18) i.release('sprint'); } hold('forward'); if (!(p.prone && (s.flat ?? 0) < 18)) hold('sprint');";
/** Up off the floor after a super jump. */
const UP = "t > 0.9 && p.move.at === 'ground' && !p.prone && s.flat > 0";
/** Keyed by the recording's name. Those made before Core became the default are Current's. */
const DEMOS: Record<string, Shot> = {
  // jump held the whole way, a push each time you're up
  chain: { physics: "current", go: `${run} if (t > 0.5) hold('jump'); if (p.move.at === 'air' && !p.move.pushed && p.move.since > 0.12) tap('slide');`, at: "t > 3.2", view: "eye" },
  // left with the mouse left, then right with the mouse right, a jump each, the strafe key let go between
  carve: {
    physics: "current",
    go: `${run} const up = p.move.at === 'air'; if (near(t, 0.6) || near(t, 1.3)) tap('jump'); const side = t < 1.2 ? 'left' : 'right'; if (up && t > 0.62) { hold(side); p.yaw += (side === 'left' ? 1.5 : -1.5) / 60; } else { i.release('left'); i.release('right'); }`,
    at: "t > 2.0", view: "eye",
  },
  climb: { physics: "current", go: climbing(0.1), at: "t > 0.5 && p.move.at === 'ground' && p.pos.y > 6", view: "eye" },
  // Core's slide hop in its rhythm: jump, slide straight after, sprint let go in the air and pressed again in the slide, run a moment, again, three times, ending on the run
  "chain.core": {
    go: "hold('forward'); const m = p.move.at; if (m === 'air') { s.ran = 0; i.release('sprint'); if (!s.slid && !p.sliding && !p.move.dived && p.move.since > 0.05) { tap('slide'); s.slid = 1; } } else if (m === 'slide') hold('sprint'); else { hold('sprint'); s.slid = 0; s.ran = (s.ran ?? 0) + 1 / 60; if (t > 0.45 && t < 3.3 && p.speed > 6 && (p.speed < 8 || s.ran >= 0.6)) tap('jump'); }",
    at: "t > 3.4", view: "eye",
  },
  // Core's air strafe: forward and sprint let go in the air, left with the mouse left, a hop as you land, then right with the mouse right
  "carve.core": {
    go: `const up = p.move.at === 'air'; if (up && (s.since === undefined || s.since < 0 || p.move.since < s.since)) s.n = (s.n ?? -1) + 1; s.since = up ? p.move.since : -1; const n = s.n ?? -1;
      if (!up) { i.release('left'); i.release('right'); if (n < 0 || n >= 1) { hold('forward'); hold('sprint'); } if (near(t, 0.6)) tap('jump'); }
      else { i.release('forward'); i.release('sprint'); const side = n % 2 ? 'right' : 'left'; i.release(side === 'left' ? 'right' : 'left'); hold(side); p.yaw += (side === 'left' ? 1.5 : -1.5) / 60; if (n === 0 && p.vel.y < 0 && p.landsWithin(0.08) && !s.hop) { tap('jump'); s.hop = 1; } }`,
    at: "(s.n ?? -1) >= 1 && p.move.at === 'ground' && t > 2", view: "eye",
  },
  "super.core": { go: `${GET_UP} if (near(t, 0.6)) tap('jump'); if (${PEAK}) tap('dive');`, at: UP, view: "eye" },
  "slidesuper.core": { go: `${GET_UP} if (near(t, 0.5)) tap('slide'); if (p.move.at === 'slide' && p.move.since > 0.12 && !s.hop) { tap('jump'); s.hop = 1; } if (s.hop && ${PEAK}) tap('dive');`, at: UP, view: "eye" },
  "climb.core": { go: `${ACROSS} ${climbing(1.25)}`, at: "t > 1.5 && p.move.at === 'ground' && p.pos.y > 6", view: "eye" },
  super: { physics: "current", go: `${run} if (near(t, 0.6)) tap('jump'); if (${TOP}) tap('dive');`, at: "t > 0.9 && p.move.at === 'ground'", view: "eye" },
  slidesuper: { physics: "current", go: `${run} if (near(t, 0.5)) tap('slide'); if (near(t, 0.75)) tap('jump'); if (t > 0.8 && ${TOP}) tap('dive');`, at: "t > 1.0 && p.move.at === 'ground'", view: "eye" },
};
const recordings = new Map(PHYSICS.flatMap((physics) => LESSONS.map((l) => under(l, physics))).flatMap((l) => (l.demo ? [[l.demo, l.id] as const] : [])));
const demos = !!process.env.DEMO, missingDemo = [...recordings.keys()].filter((name) => !DEMOS[name]); if (missingDemo.length) throw new Error(`no demo for ${missingDemo.join(", ")}`);
const env = process.env, want = process.argv[2]?.split(","), OUT = "public/lessons", RAW = "playtest/thumbs", W = 960, H = 540;
/** Twice the card's picture, which is about 240 by 135, and the loop smaller still, as it's only seen moving. */
const STILL = { w: 480, h: 270 }, LOOP = { w: 384, h: 216, secs: 1.4, fps: 20 };
const missing = LESSONS.filter((l) => !SHOTS[l.id]).map((l) => l.id); if (missing.length) throw new Error(`no shot for ${missing.join(", ")}`);
mkdirSync(OUT, { recursive: true }); mkdirSync(RAW, { recursive: true });

const b = await chromium.launch({ channel: "chrome", headless: true, args: ["--use-angle=metal", "--enable-gpu", "--ignore-gpu-blocklist"] }), p = await b.newPage({ viewport: { width: W, height: H } });
p.setDefaultTimeout(600000); p.on("pageerror", (e) => console.log("pageerror", e.message)); p.on("console", (m) => { if (m.type() === "error" && !/404|ERR_|50\d|WebSocket/.test(m.text())) console.log(m.text().slice(0, 300)); });
await p.route("**/analytics.bryanhu.com/**", (r) => r.abort());
await p.addInitScript(readFileSync(new URL("film/clock.js", import.meta.url), "utf8"));
await p.addInitScript(() => localStorage.setItem("sniper-pro-max", JSON.stringify({ toured: true, auto: false, clips: false, view: 80 })));
// the dev server reloads the page when a file changes, which would spoil a take
await p.addInitScript(() => { const Real = WebSocket; window.WebSocket = new Proxy(Real, { construct: (R, [url, kind]) => (String(kind).startsWith("vite") ? Object.assign(new EventTarget(), { send() {}, close() {}, readyState: 1 }) : new R(url, kind)) as WebSocket }); });
await p.goto(`http://localhost:${env.PORT ?? 5188}/`); await p.waitForFunction("window.ready", null, { timeout: 600000 });
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
await p.evaluate(async () => {
  const w = window as Any, g = w.game, f = w.film;
  const [{ runOf }, { Rig }, { dressActor, heldModel }, { Manner }, { characterOf }, { screen }] = await Promise.all(["/src/game/tutorial.ts", "/src/game/rig.ts", "/src/game/models.ts", "/src/game/manner.ts", "/src/game/characters.ts", "/src/engine/pipeline.ts"].map((m) => import(/* @vite-ignore */ m)));
  w.menu.root.style.display = "none"; document.head.insertAdjacentHTML("beforeend", "<style>#boot, .hud { display: none !important }</style>"); g.audio.play = () => {}; g.audio.playMusic = () => {};
  g.run = runOf(["sprint"]); await g.load("yard"); g.start();
  // you, as anyone else sees you: the body bots wear, moved the way your legs move
  const who = characterOf(g.settings.tool); let rig: Any = null;
  const Vec = g.player.pos.constructor, V = (x = 0, y = 0, z = 0) => new Vec(x, y, z), cam = new g.cam.constructor(50, innerWidth / innerHeight, 0.05, 600), D = 1 / 60;
  const once = () => { g.frame(D); f.tick(1000 * D); };
  // the same three the game runs on, as the dev server handed it over
  const THREE = await import(/* @vite-ignore */ performance.getEntriesByType("resource").map((e) => e.name).find((n) => /\/deps\/three\.js/.test(n))!);
  const lit = (color: number, opacity = 1) => new THREE.MeshBasicMaterial({ color, toneMapped: false, transparent: opacity < 1, opacity, depthWrite: opacity === 1, fog: false });
  const rod = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true).rotateX(Math.PI / 2), hot = lit(0xffa630), sent = lit(0x15191e), marks = new THREE.Group();
  /** Lays the path as rods that look as thick near as far, seen from `eye`, and the line it was sent along as dashes as long. */
  const draw = (path: Any[], along: Any, eye: Any) => {
    marks.clear(); const rodTo = (a: Any, b: Any, mat: Any, k: number) => { const m = new THREE.Mesh(rod, mat), r = k * eye.distanceTo(a.clone().lerp(b, 0.5)); m.position.copy(a).lerp(b, 0.5); m.lookAt(b); m.scale.set(r, r, a.distanceTo(b)); marks.add(m); };
    const from = path[0], length = from.distanceTo(path.at(-1)) * 1.02;
    for (let k = 0; k < length; k += 2.4) rodTo(from.clone().addScaledVector(along, k), from.clone().addScaledVector(along, Math.min(length, k + 1.2)), sent, 0.0034);
    for (let k = 1; k < path.length; k++) rodTo(path[k - 1], path[k], hot, 0.004);
  };
  f.freeze();
  /** Gets one lesson's take ready to play from its first frame. */
  f.ready = async (id: string, s: Any) => {
    // models load in real time, so the clock runs while the lesson hands you its gun
    f.on = false; g.toMenu(); g.settings.physics = s.physics ?? "core"; g.run = runOf([id]); g.start(); const i = g.input, pl = g.player; i.down.clear();
    if (rig) g.scene.remove(rig.root, rig.gun); g.scene.remove(marks); marks.clear(); rig = new Rig(g.soldier); dressActor(rig.root, who.cloth, who.visor, "actor", who.vest, g.settings.tool); g.scene.add(rig.root, rig.gun); rig.take(await heldModel(g.primed));
    for (let k = 0; k < 20; k++) { once(); await new Promise((r) => setTimeout(r, 50)); } f.freeze();
    // a demo is the move at full speed, with no key's moment to slow time for
    if (s.full && g.tutorial.cadence) Object.getPrototypeOf(g.tutorial.cadence).dip = () => 1;
    if (s.from) pl.place(V(...s.from), s.yaw ?? pl.yaw, 0);
    if (s.face) { const e = pl.eyePos(), d = V(...s.face).sub(e); pl.yaw = Math.atan2(-d.x, -d.z); pl.pitch = Math.atan2(d.y, Math.hypot(d.x, d.z)); }
    if (s.aim) i.press("ads"); for (let k = 0; k < (s.aim || s.face ? 45 : 1); k++) once();
    const m = new Manner(), pad: Record<string, unknown> = { ...s.pad }, near = (t: number, at: number) => Math.round(t / D) === Math.round(at / D);
    const tap = (a: string) => { i.press(a); f.q.push({ id: 0, at: f.t + 1000 * D, run: () => i.release(a) }); };
    const hold = (a: string) => { if (!i.down.has(a)) i.press(a); }, hands = Function("p", "i", "t", "tap", "s", "near", "hold", "g", s.go), done = Function("p", "g", "t", "s", `return ${s.at}`);
    let t = 0, air = 0, was = pl.yaw;
    // when each key went down and came up, and when the mouse was turning which way, for a demo to light its keys by
    const log: { a: string; from: number; to: number }[] = [], down = new Map<string, number>(), mark = (a: string, on: boolean) => { if (on && !down.has(a)) down.set(a, t); else if (!on && down.has(a)) { log.push({ a, from: down.get(a)!, to: t }); down.delete(a); } };
    const proto = Object.getPrototypeOf(i); i.press = (a: string) => { mark(a, true); proto.press.call(i, a); }; i.release = (a: string) => { mark(a, false); proto.release.call(i, a); };
    f.keys = () => { for (const a of [...down.keys()]) mark(a, false); return log; };
    const path: Any[] = [], way = V(); let ender: Any = null;
    if (s.trail) {
      // where the round meets somebody, it stops being drawn
      const hooks = g.bullets.hooks, hit = hooks.onHit; hooks.onHit = (...a: Any[]) => { ender ??= a[3].clone(); hit(...a); }; g.scene.add(marks);
    }
    /** One frame of the take, drawn. True once it's at the frame to keep. */
    f.step = () => {
      hands(pl, i, t, tap, pad, near, hold, g); const turned = pl.yaw - was; was = pl.yaw; mark("look-left", turned > 0.004); mark("look-right", turned < -0.004); once(); t += D;
      if (s.trail && pad.landed === undefined) {
        const b = g.bullets.live.find((b: Any) => b.from === g.self);
        if (b && !path.length) { path.push(b.start.clone()); way.copy(b.d); }
        if (ender || (!b && path.length)) { if (ender) path.push(ender); pad.landed = t; } else if (b) path.push(b.p.clone());
      }
      const mv = pl.move; air += ((mv.at === "air" || mv.at === "wall" ? 1 : 0) - air) * (1 - Math.exp(-14 * D)); m.step(D, { vel: pl.vel, crouch: 0, air, recoil: 0, doing: mv }, g.rifle);
      rig.pose({ dt: D, pos: pl.pos, yaw: pl.yaw, pitch: Math.max(-0.9, Math.min(0.9, pl.pitch)), vel: pl.vel, crouch: 0, slide: m.slide, dive: m.dive, tilt: m.tilt, climb: m.climb, reach: m.climb, rope: m.edge ?? undefined, aim: g.ads, recoil: 0, air, flinch: 0 });
      const v = s.view; rig.setVisible(v !== "eye");
      if (v !== "eye") {
        const fwd = V(-Math.sin(pl.yaw), 0, -Math.cos(pl.yaw)), right = V(Math.cos(pl.yaw), 0, -Math.sin(pl.yaw)), off = (o: number[], base: Any) => base.clone().addScaledVector(right, o[0]).add(V(0, o[1], 0)).addScaledVector(fwd, -o[2]);
        cam.position.copy(v.world ? V(...v.from) : off(v.from, v.ground ? V(pl.pos.x, 0, pl.pos.z) : pl.pos)); cam.fov = v.fov; cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
        cam.lookAt(v.world ? V(...v.to) : off(v.to, pl.pos)); cam.updateMatrixWorld();
        if (path.length > 1) draw(path, way, cam.position);
        // from out here there's no gun in your hands and no scope over your eye
        const glass = screen.scope; screen.scope = 0; g.vm.root.visible = false; g.pipe.render(g.scene, cam, cam.position); g.vm.root.visible = true; screen.scope = glass;
      }
      return t > 6 || (t > 0.1 && done(pl, g, t, pad)) ? { t: +t.toFixed(2), at: mv.at, gun: g.rifle.id, ads: +g.ads.toFixed(2), act: g.act.kind, pos: pl.pos.toArray().map((x: number) => +x.toFixed(1)) } : null;
    };
  };
});

if (demos) {
  // every other frame, so 30 a second, kept whole
  const DEMO = { w: 384, h: 216, fps: 30 };
  for (const [name, id] of recordings) {
    if (want && !want.includes(name)) continue;
    await p.evaluate(([id, s]) => (window as Any).film.ready(id, s), [id, { ...DEMOS[name], full: true }] as const);
    // the first frames still show the take before, and the end stays up a moment so you see where it got you
    const tmp = `${RAW}/.${name}.demo`, SKIP = 20, AFTER = 24; rmSync(tmp, { recursive: true, force: true }); mkdirSync(tmp); let n = 0, ended = -1;
    for (let k = 0; ; k++) {
      const end = await p.evaluate(() => (window as Any).film.step()) as unknown; if (end && ended < 0) { ended = k; console.log(name, JSON.stringify(end)); }
      if (k >= SKIP && k % (60 / DEMO.fps) === 0) { await p.evaluate(() => (window as Any).film.real()); writeFileSync(`${tmp}/${String(n++).padStart(3, "0")}.png`, new Uint8Array(await p.screenshot({ type: "png" }))); }
      if (ended >= 0 && k >= ended + AFTER) break;
    }
    // a tap is a frame long, too quick to see lit, so every press shows for a moment
    const keys = (await p.evaluate(() => (window as Any).film.keys())) as { a: string; from: number; to: number }[], out = `${OUT}/${name}.demo`;
    writeFileSync(`${out}.json`, JSON.stringify(keys.filter((k) => !["forward", "sprint"].includes(k.a) || k.to - k.from > 0.1).map((k) => ({ a: k.a, from: +Math.max(0, k.from - SKIP / 60).toFixed(2), to: +(Math.max(k.to, k.from + 0.22) - SKIP / 60).toFixed(2) }))));
    await $`ffmpeg -loglevel error -y -framerate ${DEMO.fps} -i ${tmp}/%03d.png -vf scale=${DEMO.w}:${DEMO.h}:flags=lanczos -c:v libvpx-vp9 -b:v 0 -crf 46 -deadline good -row-mt 1 -an -pix_fmt yuv420p ${out}.webm`; rmSync(tmp, { recursive: true });
    console.log(`${name}: demo ${(statSync(`${out}.webm`).size / 1024).toFixed(1)} KB, ${n} frames`);
  }
  await b.close(); process.exit(0);
}
const shots: { id: string; png: Buffer }[] = [];
let total = 0;
for (const l of LESSONS) {
  if (want && !want.includes(l.id)) continue;
  await p.evaluate(([id, s]) => (window as Any).film.ready(id, s), [l.id, SHOTS[l.id]] as const);
  // the last stretch before the moment, kept as it goes
  const s = SHOTS[l.id]!, keep = Math.round(LOOP.secs * LOOP.fps), every = Math.round(60 / LOOP.fps), frames: Buffer[] = [], later: Buffer[] = [];
  const crop = s.crop && { left: Math.round(s.crop[0] * W), top: Math.round(s.crop[1] * H), width: Math.round(s.crop[2] * W), height: Math.round(s.crop[2] * H) };
  const snap = async () => { await p.evaluate(() => (window as Any).film.real()); const png = await p.screenshot({ type: "png" }); return crop ? sharp(png).extract(crop).png().toBuffer() : png; };
  for (let n = 0; ; n++) {
    const end = await p.evaluate(() => (window as Any).film.step()) as unknown; if (end) console.log(l.id, JSON.stringify(end));
    if (!end && n % every) continue;
    const png = await snap(); if (end) { shots.push({ id: l.id, png }); break; } frames.push(png); if (frames.length > keep) frames.shift();
  }
  for (let n = 1; n <= Math.round((s.after ?? 0) * 60); n++) { await p.evaluate(() => (window as Any).film.step()); if (n % every === 0) later.push(await snap()); }
  if (later.length) frames.splice(0, later.length);
  const png = shots.at(-1)!.png, still = `${OUT}/${l.id}.webp`, loop = `${OUT}/${l.id}.webm`, tmp = `${RAW}/.${l.id}`;
  if (env.RAW) writeFileSync(`${RAW}/${l.id}.png`, new Uint8Array(png));
  await sharp(png).resize(STILL.w, STILL.h).webp({ quality: 66, effort: 6 }).toFile(still);
  // the loop ends on the still, so the card settles back onto it, unless the lesson's move goes on past it
  rmSync(tmp, { recursive: true, force: true }); mkdirSync(tmp); [...frames, png, ...later].forEach((f, n) => writeFileSync(`${tmp}/${String(n).padStart(3, "0")}.png`, new Uint8Array(f)));
  await $`ffmpeg -loglevel error -y -framerate ${LOOP.fps} -i ${tmp}/%03d.png -vf scale=${LOOP.w}:${LOOP.h}:flags=lanczos -c:v libvpx-vp9 -b:v 0 -crf 52 -deadline good -row-mt 1 -an -pix_fmt yuv420p ${loop}`; rmSync(tmp, { recursive: true });
  const kb = (statSync(still).size + statSync(loop).size) / 1024; total += kb;
  console.log(`${l.id}: still ${(statSync(still).size / 1024).toFixed(1)} KB, loop ${(statSync(loop).size / 1024).toFixed(1)} KB`);
}
console.log(`all: ${total.toFixed(0)} KB`);
if (env.LOOK) {
  const sheet = await b.newPage({ viewport: { width: 1500, height: 900 } });
  await sheet.setContent(`<body style="margin:0;background:#111;display:grid;grid-template-columns:repeat(4,1fr);gap:4px;font:600 15px system-ui">${shots.map((s) => `<div style="position:relative"><img style="width:100%;display:block" src="data:image/png;base64,${s.png.toString("base64")}"><b style="position:absolute;left:6px;top:4px;color:#fff;text-shadow:0 0 4px #000">${s.id}</b></div>`).join("")}</body>`);
  await sheet.screenshot({ path: `${RAW}/sheet.jpg`, type: "jpeg", quality: 85, fullPage: true }); console.log(`${RAW}/sheet.jpg`);
}
await b.close(); process.exit(0);
