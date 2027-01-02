/** What bots that haven't seen you do in the second and a half after you fire 8 m from one: bun tools/startle.ts [levels] [map] [trials]. Each trial picks one bot with nobody in view and fires a round away from it, from beside it. */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Collision } from "../src/engine/world";
import type { Person } from "../src/game/actor";
import { Squad, type Bot, type SquadHooks } from "../src/game/bots";
import { Bullets } from "../src/game/bullets";
import { DIFFICULTY, type Difficulty } from "../src/game/config";
import type { Fx } from "../src/game/fx";
import { Nav } from "../src/game/nav";
import { Rig } from "../src/game/rig";
import { buildKit } from "../src/world/build";
import { pick } from "./pick";

const [levels = "braindead,chill,normal,sharp,sweaty", only = "souk", trials = "20"] = process.argv.slice(2), STEP = 1 / 40;
const soldier = (await new GLTFLoader().parseAsync(await Bun.file("public/models/soldier.glb").arrayBuffer(), "")).scene, v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
class Bones extends Rig { constructor() { super(soldier); } override setVisible() { this.root.visible = false; } override startRagdoll() {} }
const [map] = await pick(only), world = new Collision(buildKit(map!).soup), nav = new Nav(world, map!), rows: Record<string, unknown>[] = [];
const off = (b: Bot, p: THREE.Vector3) => { const a = Math.atan2(-(p.x - b.pos.x), -(p.z - b.pos.z)) - b.yaw; return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); };
for (const level of levels.split(",") as Difficulty[]) {
  let n = 0, turned = 0, ran = 0, came = 0, ducked = 0;
  for (let k = 0; k < +trials; k++) {
    const me = { id: 1, name: "You", team: 0, human: true, alive: true, kills: 0, deaths: 0, heads: 0, notice: 0, decoy: null, pos: v(0, -60, 0), vel: v(0, 0, 0), eye: (o: THREE.Vector3) => o.copy(me.pos).setY(me.pos.y + 1.62), head: (o: THREE.Vector3) => me.eye(o), chest: (o: THREE.Vector3) => o.copy(me.pos).setY(me.pos.y + 1.17), trace: () => null, hurt: () => false } as unknown as Person;
    const hooks: SquadHooks = { shot() {}, arm() {}, nade() {}, burst() {}, hit() {}, cue() {}, step() {}, smoked: () => false }, bullets = new Bullets(world, { impact() {}, trail() {} } as unknown as Fx, () => [], () => v(0, -999, 0), { onHit() {}, onImpact() {}, onNearMiss() {}, smokeOnLine: () => false });
    const squad = new Squad(map!, world, nav, DIFFICULTY[level], () => [me], bullets, hooks, () => new Bones(), [0, 8]); for (let t = 0; t < 6; t += STEP) squad.update(STEP);
    const b = squad.bots.find((x) => x.alive && !x.target && !x.memory.mind); if (!b) continue;
    const ang = k * 2.399, from = b.pos.clone().add(v(Math.cos(ang) * 8, 1.5, Math.sin(ang) * 8)), was = b.brain; n++;
    squad.heard(me, from, from.clone().sub(b.pos).setY(0).normalize(), 40, 0.95);
    const was0 = off(b, from); let looked = false; for (let t = 0; t < 1.5; t += STEP) { squad.update(STEP); looked ||= off(b, from) < Math.max(0.7, was0 - 1); }
    const br = b.brain, run = br !== was && br.do === "travel" && !!br.bolt, hunt = br.do === "travel" && !!br.hunt, duck = was.do === "peek" && br.do === "hide";
    if (run) ran++; else if (hunt || b.chase) came++; else if (duck) ducked++; else if (looked) turned++;
  }
  const pc = (x: number) => `${Math.round((100 * x) / n)}%`; rows.push({ level, trials: n, "did something": pc(turned + ran + came + ducked), "turned to look": pc(turned), ducked: pc(ducked), "ran for cover": pc(ran), "came to find you": pc(came) });
}
console.table(rows); process.exit(0);
