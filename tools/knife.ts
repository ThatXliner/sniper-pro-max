/** A scripted knife rusher on small maps: it sprints a KA-BAR at the nearest bot down the floor's own paths, weaving or not, and cuts whenever one is in reach. Per level, how many it cut down for each time it was shot dead: bun tools/knife.ts [levels] [maps] [seconds] [weave]. The knife is the game's own (reach, swing, front and back damage); only the person holding it is scripted. */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Collision } from "../src/engine/world";
import { segSeg, type Actor, type Hit, type Person } from "../src/game/actor";
import { Squad, type Bot, type SquadHooks } from "../src/game/bots";
import { Bullets } from "../src/game/bullets";
import { DIFFICULTY, GROWN, KNIVES, seasoned, type Difficulty } from "../src/game/config";
import { Credit } from "../src/game/credit";
import type { Fx } from "../src/game/fx";
import { Nav } from "../src/game/nav";
import { SPRINT } from "../src/game/player";
import { Rig } from "../src/game/rig";
import { buildKit } from "../src/world/build";
import { pick } from "./pick";

const [levels = "braindead,chill,normal,normal30,sharp,sweaty,promax", only = "killhouse,curtaincall,lastorders,readingroom", seconds = "120", weave = "1"] = process.argv.slice(2), STEP = 1 / 40, KNIFE = KNIVES.find((k) => k.id === "kabar")!, SPEED = SPRINT * KNIFE.move, BACK = 2.5;
const soldier = (await new GLTFLoader().parseAsync(await Bun.file("public/models/soldier.glb").arrayBuffer(), "")).scene, v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
class Bones extends Rig { constructor() { super(soldier); } override setVisible() { this.root.visible = false; } override startRagdoll() {} }
const maps = await pick(only), rows: Record<string, unknown>[] = [];
for (const level of levels.split(",")) {
  const base = level.replace(/30$/, "") as Difficulty, skill = level.endsWith("30") ? seasoned(DIFFICULTY[base], GROWN) : DIFFICULTY[base];
  let cuts = 0, deaths = 0, shots = 0, hits = 0;
  for (const map of maps) {
    const world = new Collision(buildKit(map).soup), nav = new Nav(world, map!), spawns = map.spawns[0].map((s) => v(...s));
    const me = {
      id: 1, name: "You", team: 0 as const, human: true as const, alive: true, hp: 100, kills: 0, deaths: 0, heads: 0, assists: 0, credit: new Credit(), notice: 0, decoy: null, held: { id: KNIFE.id, parts: {}, paint: 0 }, pos: spawns[0]!.clone(), vel: v(0, 0, 0),
      eye: (o: THREE.Vector3) => o.copy(me.pos).setY(me.pos.y + 1.62), head: (o: THREE.Vector3) => me.eye(o), chest: (o: THREE.Vector3) => o.copy(me.pos).setY(me.pos.y + 1.17),
      trace(a: THREE.Vector3, b: THREE.Vector3, slack: number) { const hd = me.head(v(0, 0, 0)), [dh, th] = segSeg(a, b, hd, hd); if (dh < 0.14 + slack) return { zone: "head" as const, t: th, point: a.clone().lerp(b, th) }; const [d, t] = segSeg(a, b, me.pos.clone().setY(me.pos.y + 0.9), me.pos.clone().setY(me.pos.y + 1.45)); return d < 0.26 + slack * 0.5 ? { zone: "torso" as const, t, point: a.clone().lerp(b, t) } : null; },
      hurt(h: Hit) { if (!me.alive) return false; hits++; me.hp -= h.damage; if (me.hp > 0) return false; me.alive = false; deaths++; return true; },
    };
    const person = me as unknown as Person, hooks: SquadHooks = { shot: () => shots++, arm() {}, nade() {}, burst() {}, hit() {}, cue() {}, step() {}, smoked: () => false };
    const bullets: Bullets = new Bullets(world, { impact() {}, trail() {} } as unknown as Fx, () => [...squad.bots, person] as Actor[], () => v(0, -999, 0), { onHit() {}, onImpact() {}, onNearMiss() {}, smokeOnLine: () => false }), squad: Squad = new Squad(map, world, nav, skill, () => [person], bullets, hooks, () => new Bones(), [0, 5]);
    let t = 0, down = 0, ready = 0, path: THREE.Vector3[] = [], plotted = -9, prey: Bot | null = null, k = 0;
    for (; t < 4; t += STEP) { squad.update(STEP); bullets.update(STEP); }
    for (; t < 4 + +seconds; t += STEP) {
      if (!me.alive) { if ((down += STEP) > BACK) { down = 0; me.alive = true; me.hp = 100; me.pos.copy(spawns[k++ % spawns.length]!); path = []; } me.vel.set(0, 0, 0); }
      else {
        const live = squad.bots.filter((b) => b.alive);
        if (t - plotted > 0.5 || !prey?.alive) { prey = live.sort((a, b) => a.pos.distanceTo(me.pos) - b.pos.distanceTo(me.pos))[0] ?? null; path = (prey && nav.path(me.pos, prey.pos)) || []; plotted = t; }
        if (prey) {
          while (path.length && Math.hypot(path[0]!.x - me.pos.x, path[0]!.z - me.pos.z) < 0.6) path.shift();
          const to = path[0] ?? prey.pos, d = v(to.x - me.pos.x, 0, to.z - me.pos.z).normalize(), side = v(-d.z, 0, d.x), near = me.pos.distanceTo(prey.pos) < 4;
          // a weave from side to side, as anybody running at a gun does, straight in for the last few metres
          me.vel.copy(d).multiplyScalar(SPEED).addScaledVector(side, +weave && !near ? Math.sin(t * 7) * 3 : 0);
          const next = me.pos.clone().addScaledVector(me.vel, STEP), y = nav.floor(next); if (y !== null && Math.abs(y - me.pos.y) < 1.2) { next.y = y; me.pos.copy(next); } else me.pos.addScaledVector(d, SPEED * STEP);
          ready -= STEP; const at = prey.pos.distanceTo(me.pos);
          if (ready <= 0 && at < KNIFE.reach) {
            ready = KNIFE.swing; const faces = v(-Math.sin(prey.yaw), 0, -Math.cos(prey.yaw)), behind = faces.dot(me.pos.clone().sub(prey.pos).setY(0).normalize()) < -0.35;
            if (prey.hurt({ zone: "torso", point: prey.pos.clone(), dir: prey.pos.clone().sub(me.pos).normalize(), damage: behind ? KNIFE.back : KNIFE.front, from: person, weapon: KNIFE.name, distance: at, tags: null! })) cuts++;
          }
        }
      }
      squad.update(STEP); bullets.update(STEP);
    }
  }
  rows.push({ level, "cut down": cuts, "shot dead": deaths, "cuts per death": (cuts / Math.max(1, deaths)).toFixed(1), "rounds at it": shots, "rounds that hit": hits });
}
console.log(`${only}, ${seconds} s each, 5 bots, ${+weave ? "weaving" : "running straight"}`); console.table(rows); process.exit(0);
