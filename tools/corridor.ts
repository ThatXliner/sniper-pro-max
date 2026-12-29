/** You go past a bot that hasn't seen you, 1.5 m off: sprinting head on as it walks or runs down the street at you, or sprinting or walking along behind its back as it stands looking away: bun tools/corridor.ts [levels] [map] [trials]. Per case: the shares that fought (fired by 3 s after you passed), fled (panicked and ran for it before firing), kept going (noticed you and left you be) and missed you (never noticed); the median seconds its look round took and how many degrees off you it landed; and the median seconds from passing to its first round, below 0 when it fired as you came. */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Collision } from "../src/engine/world";
import type { Person } from "../src/game/actor";
import { Squad, type SquadHooks } from "../src/game/bots";
import { Bullets } from "../src/game/bullets";
import { DIFFICULTY, GROWN, seasoned, type Difficulty } from "../src/game/config";
import type { Fx } from "../src/game/fx";
import { Nav } from "../src/game/nav";
import { Rig } from "../src/game/rig";
import { buildKit } from "../src/world/build";
import { pick } from "./pick";

const [levels = "chill,normal,normal30,sharp,sweaty", only = "souk", trials = "12"] = process.argv.slice(2), STEP = 1 / 40, RUN = 14;
const soldier = (await new GLTFLoader().parseAsync(await Bun.file("public/models/soldier.glb").arrayBuffer(), "")).scene, v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
class Bones extends Rig { constructor() { super(soldier); } override setVisible() { this.root.visible = false; } override startRagdoll() {} }
const [map] = await pick(only), world = new Collision(buildKit(map!).soup), nav = new Nav(world, map!), at = (i: number) => v(nav.x[i]!, nav.y[i]!, nav.z[i]!);
/** Somewhere a straight run of 2 × RUN metres goes past 1.5 m to one side, all on the floor and in the clear. */
const lanes: { a: THREE.Vector3; dir: THREE.Vector3; side: THREE.Vector3 }[] = [];
for (let i = 0; i < nav.x.length && lanes.length < 30; i += 11) {
  const a = at(i), ang = (i * 2.399) % 6.283, dir = v(Math.cos(ang), 0, Math.sin(ang)), side = v(-dir.z, 0, dir.x).multiplyScalar(1.5); let ok = true;
  for (let d = -RUN; d <= RUN && ok; d += 1) { const p = a.clone().add(side).addScaledVector(dir, d), y = nav.floor(p); ok = y !== null && Math.abs(y - a.y) < 0.4 && world.clear(a.clone().setY(a.y + 1.5), p.clone().setY(a.y + 1.5)); }
  if (ok) lanes.push({ a, dir, side });
}
const rows: Record<string, unknown>[] = [];
for (const level of levels.split(",")) {
  const base = level.replace(/30$/, "") as Difficulty, skill = level.endsWith("30") ? seasoned(DIFFICULTY[base], GROWN) : DIFFICULTY[base], row: Record<string, unknown> = { level };
  for (const [name, how, SPEED] of [["head on, it walking", "stroll", 7], ["head on, it running", "at", 7], ["behind its back, sprinting", "back", 7], ["behind its back, walking", "back", 4.5]] as const) {
    let n = 0, fired = 0, fled = 0, kept = 0, missed = 0; const took: number[] = [], flicks: number[] = [], landed: number[] = [];
    for (let k = 0; k < +trials && lanes.length; k++) {
      const { a, dir, side } = lanes[k % lanes.length]!, facing = Math.atan2(-dir.x, -dir.z), me = { id: 1, name: "You", team: 0, human: true, alive: true, kills: 0, deaths: 0, heads: 0, notice: 0, decoy: null, pos: v(0, -60, 0), vel: v(0, 0, 0), eye: (o: THREE.Vector3) => o.copy(me.pos).setY(me.pos.y + 1.62), head: (o: THREE.Vector3) => me.eye(o), chest: (o: THREE.Vector3) => o.copy(me.pos).setY(me.pos.y + 1.17), trace: () => null, hurt: () => false } as unknown as Person;
      let t = 0, shot = -1; const hooks: SquadHooks = { shot: () => { if (shot < 0) shot = t; }, arm() {}, nade() {}, burst() {}, hit() {}, cue() {}, step() {}, smoked: () => false };
      const bullets = new Bullets(world, { impact() {}, trail() {} } as unknown as Fx, () => [], () => v(0, -999, 0), { onHit() {}, onImpact() {}, onNearMiss() {}, smokeOnLine: () => false });
      const squad = new Squad(map!, world, nav, skill, () => [me], bullets, hooks, () => new Bones(), [0, 0]), bot = squad.put(1, a, how === "back" ? Math.atan2(side.x, side.z) : facing); bot.wear({ id: "ak47", parts: {}, paint: 0 });
      for (let w = 0; w < 1.5; w += STEP) squad.update(STEP);
      // it walks or runs down the street at you, or stands with its back to it looking away
      if (how === "back") { bot.mind = { at: a.clone().addScaledVector(side, -40), until: 99 }; } else { bot.home = null; bot.brain = { do: "travel", path: [a.clone().addScaledVector(dir, RUN)], i: 0, post: null, stuck: 0, walk: how === "stroll" }; }
      const way = how === "back" ? dir.clone() : dir.clone().negate(), from = a.clone().add(side).addScaledVector(way, -RUN); me.pos.copy(from); me.vel.copy(way).multiplyScalar(SPEED);
      let passed = Infinity; n++;
      let noticed = false, ran = false, shrugged = false, was = null as typeof bot.flick; const watched = bot.mind;
      for (; t < Math.min(passed, RUN * 2 / SPEED) + 3 && shot < 0 && !ran; t += STEP) {
        if (me.pos.distanceTo(from) < RUN * 2) me.pos.addScaledVector(me.vel, STEP); else me.vel.set(0, 0, 0); squad.update(STEP); if (passed === Infinity && me.pos.clone().sub(bot.pos).dot(way) > 0) passed = t;
        shrugged ||= !!bot.shrug; noticed ||= !!bot.target || !!bot.flick || bot.mind !== watched; ran ||= shot < 0 && bot.brain.do === "travel" && !!bot.brain.scared;
        // a look round that has just ended: how long it took, and how far off where you stand now it came to rest
        if (was?.to && !bot.flick) { flicks.push(was.dur); const c = me.pos, a = Math.atan2(-(c.x - bot.pos.x), -(c.z - bot.pos.z)) - bot.yaw; landed.push(Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) * 180 / Math.PI); }
        was = bot.flick && bot.flick.to ? { ...bot.flick } : was?.to && !bot.flick ? null : was;
      }
      // fired before you got there: when you would have passed, at the speed you were closing
      if (passed === Infinity) passed = t + Math.max(0, bot.pos.clone().sub(me.pos).dot(way)) / Math.max(1, SPEED - bot.vel.dot(way));
      if (ran) fled++; else if (shot >= 0) { fired++; took.push(shot - passed); } else if (shrugged) kept++; else if (!noticed) missed++;
    }
    const mid = (xs: number[], d: number) => (xs.sort((x, y) => x - y).length ? xs[Math.floor(xs.length / 2)]!.toFixed(d) : "-"), pc = (x: number) => Math.round((100 * x) / n);
    row[name] = `${pc(fired)}/${pc(fled)}/${pc(kept)}/${pc(missed)}%, look ${mid(flicks, 2)} s ${mid(landed, 0)}°, shot ${mid(took, 2)} s`;
  }
  rows.push(row);
}
console.log(`${lanes.length} lanes; each cell: fought/fled/kept going/missed you, how long its look round took and how far off you it landed, seconds from passing to its first round`); console.table(rows); process.exit(0);
