/** A scripted knife rusher on small maps: it sprints a KA-BAR at the nearest bot down the floor's own paths, weaving or not, and cuts whenever one is in reach. Per level, how many it cut down for each time it was shot dead: bun tools/knife.ts [levels] [maps] [seconds] [weave]. The knife is the game's own (reach, swing, front and back damage); only the person holding it is scripted. BLADE=machete takes another from the knife slot, KNIFE='{"front":90}' tries one with some of those changed, SEED=1 plays the same rounds every time, and GUN=1 runs the same person down the same paths with an Intervention instead, aimed and fired the way tools/bots.ts's player does, to set the knife against. */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Collision } from "../src/engine/world";
import { segSeg, type Actor, type Hit, type Person } from "../src/game/actor";
import { Squad, type Bot, type SquadHooks } from "../src/game/bots";
import { Bullets } from "../src/game/bullets";
import { DIFFICULTY, GROWN, KNIVES, seasoned, type Difficulty, type Knife } from "../src/game/config";
import { Credit } from "../src/game/credit";
import type { Fx } from "../src/game/fx";
import { Nav } from "../src/game/nav";
import { SPRINT } from "../src/game/player";
import { Rig } from "../src/game/rig";
import { buildKit } from "../src/world/build";
import { pick } from "./pick";

const [levels = "braindead,chill,normal,normal30,sharp,sweaty,promax", only = "killhouse,curtaincall,lastorders,readingroom", seconds = "120", weave = "1"] = process.argv.slice(2), STEP = 1 / 40, BACK = 2.5, GUN = !!process.env.GUN;
const KNIFE: Knife = { ...KNIVES.find((k) => k.id === (process.env.BLADE ?? "kabar"))!, ...JSON.parse(process.env.KNIFE ?? "{}") }, SPEED = GUN ? SPRINT : SPRINT * KNIFE.move;
const seeded = (a: number) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
if (process.env.SEED) Math.random = seeded(+process.env.SEED);
const soldier = (await new GLTFLoader().parseAsync(await Bun.file("public/models/soldier.glb").arrayBuffer(), "")).scene, v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
class Bones extends Rig { constructor() { super(soldier); } override setVisible() { this.root.visible = false; } override startRagdoll() {} }
const maps = await pick(only), rows: Record<string, unknown>[] = [];
for (const level of levels.split(",")) {
  const base = level.replace(/30$/, "") as Difficulty, skill = level.endsWith("30") ? seasoned(DIFFICULTY[base], GROWN) : DIFFICULTY[base];
  let cuts = 0, backs = 0, deaths = 0, shots = 0, hits = 0;
  for (const map of maps) {
    const world = new Collision(buildKit(map).soup), nav = new Nav(world, map!), spawns = map.spawns[0].map((s) => v(...s));
    const me = {
      id: 1, name: "You", team: 0 as const, human: true as const, alive: true, hp: 100, kills: 0, deaths: 0, heads: 0, assists: 0, credit: new Credit(), notice: 0, decoy: null, held: { id: GUN ? "intervention" : KNIFE.id, parts: {}, paint: 0 }, pos: spawns[0]!.clone(), vel: v(0, 0, 0),
      eye: (o: THREE.Vector3) => o.copy(me.pos).setY(me.pos.y + 1.62), head: (o: THREE.Vector3) => me.eye(o), chest: (o: THREE.Vector3) => o.copy(me.pos).setY(me.pos.y + 1.17),
      trace(a: THREE.Vector3, b: THREE.Vector3, slack: number) { const hd = me.head(v(0, 0, 0)), [dh, th] = segSeg(a, b, hd, hd); if (dh < 0.14 + slack) return { zone: "head" as const, t: th, point: a.clone().lerp(b, th) }; const [d, t] = segSeg(a, b, me.pos.clone().setY(me.pos.y + 0.9), me.pos.clone().setY(me.pos.y + 1.45)); return d < 0.26 + slack * 0.5 ? { zone: "torso" as const, t, point: a.clone().lerp(b, t) } : null; },
      hurt(h: Hit) { if (!me.alive) return false; hits++; me.hp -= h.damage; if (me.hp > 0) return false; me.alive = false; deaths++; return true; },
    };
    const person = me as unknown as Person, hooks: SquadHooks = { shot: () => shots++, arm() {}, nade() {}, burst() {}, hit() {}, cue() {}, step() {}, smoked: () => false };
    const bullets: Bullets = new Bullets(world, { impact() {}, trail() {} } as unknown as Fx, () => [...squad.bots, person] as Actor[], () => v(0, -999, 0), { onHit() {}, onImpact() {}, onNearMiss() {}, smokeOnLine: () => false }), squad: Squad = new Squad(map, world, nav, skill, () => [person], bullets, hooks, () => new Bones(), [0, 5]);
    let t = 0, down = 0, ready = 0, path: THREE.Vector3[] = [], plotted = -9, prey: Bot | null = null, k = 0, sight: Bot | null = null, aimed = 0, left = 7, loaded = 0, side = 1, flip = 0, fire = 0, open = 9, landed = true;
    for (; t < 4; t += STEP) { squad.update(STEP); bullets.update(STEP); }
    for (; t < 4 + +seconds; t += STEP) {
      if (!me.alive) { if ((down += STEP) > BACK) { down = 0; me.alive = true; me.hp = 100; me.pos.copy(spawns[k++ % spawns.length]!); path = []; } me.vel.set(0, 0, 0); }
      else {
        const live = squad.bots.filter((b) => b.alive);
        if (t - plotted > 0.5 || !prey?.alive) { prey = live.sort((a, b) => a.pos.distanceTo(me.pos) - b.pos.distanceTo(me.pos))[0] ?? null; path = (prey && nav.path(me.pos, prey.pos)) || []; plotted = t; }
        const eye = me.eye(v(0, 0, 0)), seen = GUN ? live.filter((b) => world.clear(eye, b.head(v(0, 0, 0)))).sort((a, b) => a.pos.distanceTo(me.pos) - b.pos.distanceTo(me.pos))[0] : undefined;
        if (seen) {
          // the gun: stop running, strafe side to side, and take half a second to put the crosshair on whoever is in view before each round
          if (seen !== sight) { sight = seen; aimed = 0; } aimed += STEP; if (t > flip) { side = -side; flip = t + 0.6; }
          const to = v(seen.pos.x - me.pos.x, 0, seen.pos.z - me.pos.z).normalize(), next = me.pos.clone().addScaledVector(v(-to.z * side, 0, to.x * side), 4.2 * STEP), y = nav.floor(next); if (y !== null && Math.abs(y - me.pos.y) < 1.2) { next.y = y; me.pos.copy(next); } else side = -side;
          if (aimed > 0.5 && t > fire && t > loaded) {
            fire = t + 1.3; aimed = 0.1; if (--left <= 0) { left = 7; loaded = t + 2.3; squad.reloading(person); }
            const p = seen.head(v(0, 0, 0)), dir = p.clone().sub(eye).normalize(); squad.heard(person, me.pos.clone(), dir, 40, 0.95);
            const across = seen.vel.clone().addScaledVector(dir, -seen.vel.dot(dir)).length();
            if (Math.random() < Math.min(5.3 / Math.max(5.3, across), 1) * (seen.brain.do === "duel" || seen.move !== "ground" || seen.vel.length() > 6 || (seen.brain.do === "peek" && across > 2) ? 0.6 : 0.78) && seen.hurt({ zone: "head", point: p, dir, damage: 999, from: person, weapon: "Intervention", distance: me.pos.distanceTo(seen.pos), tags: null! })) cuts++;
          }
        } else if (prey) {
          sight = null;
          while (path.length && Math.hypot(path[0]!.x - me.pos.x, path[0]!.z - me.pos.z) < 0.6) path.shift();
          const to = path[0] ?? prey.pos, d = v(to.x - me.pos.x, 0, to.z - me.pos.z).normalize(), side = v(-d.z, 0, d.x), near = me.pos.distanceTo(prey.pos) < 4;
          // a weave from side to side, as anybody running at a gun does, straight in for the last few metres
          me.vel.copy(d).multiplyScalar(SPEED).addScaledVector(side, +weave && !near ? Math.sin(t * 7) * 3 : 0);
          const next = me.pos.clone().addScaledVector(me.vel, STEP), y = nav.floor(next); if (y !== null && Math.abs(y - me.pos.y) < 1.2) { next.y = y; me.pos.copy(next); } else me.pos.addScaledVector(d, SPEED * STEP);
          // the game's own cut: from the eye, along the aim, `reach` long, against the bot's own hitboxes with the same slack, for as long as the arc is open. It swings once the closing speed will carry the target into reach before the arc shuts.
          ready -= STEP; const eye = me.eye(v(0, 0, 0)), aim = prey.chest(v(0, 0, 0)).sub(eye), at = aim.length(); aim.normalize();
          if (!GUN && ready <= 0 && at < KNIFE.reach + 0.3 + SPEED * (KNIFE.window[1] - KNIFE.window[0]) * KNIFE.swing) { ready = KNIFE.swing; open = 0; landed = false; }
          const u = open / KNIFE.swing; open += STEP;
          if (!GUN && !landed && u >= KNIFE.window[0] && u <= KNIFE.window[1]) {
            const h = prey.trace(eye, eye.clone().addScaledVector(aim, KNIFE.reach), 0.1);
            if (h && world.clear(eye, h.point)) {
              landed = true; const faces = v(-Math.sin(prey.yaw), 0, -Math.cos(prey.yaw)), behind = faces.dot(me.pos.clone().sub(prey.pos).setY(0).normalize()) < -0.35;
              if (prey.hurt({ zone: h.zone, point: h.point, dir: aim, damage: behind ? KNIFE.back : h.zone === "head" ? (KNIFE.head ?? KNIFE.front) : KNIFE.front, from: person, weapon: KNIFE.name, distance: at, tags: null! })) { cuts++; if (behind) backs++; }
            }
          }
        }
      }
      squad.update(STEP); bullets.update(STEP);
    }
  }
  rows.push({ level, kills: cuts, deaths, "kills per death": (cuts / Math.max(1, deaths)).toFixed(1), "from behind": backs, "rounds at it": shots, "rounds that hit": hits });
}
console.log(`${only}, ${seconds} s each, 5 bots, ${GUN ? "an Intervention" : `a knife ${JSON.stringify(process.env.KNIFE ?? "as it is")}`}, ${+weave ? "weaving" : "running straight"}`); console.table(rows); process.exit(0);
