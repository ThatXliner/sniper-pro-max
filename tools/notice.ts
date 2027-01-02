/** How soon a bot notices you, by level: bun tools/notice.ts [levels] [map] [trials]. "spot" stands one bot looking down a clear line with you 15° off it, standing still or firing a loud round away from it every second, and gives the median seconds until it picks you out, and how many never do in 8 s. "shot" picks a bot with nobody in view and fires a loud round from out of its view: from 8, 20, 28 or 38 m off, away from it, or from 45 m off with the round going a metre past its head. It gives the share that looked that way within 2.5 s, and the median seconds until they did. */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Collision } from "../src/engine/world";
import type { Person } from "../src/game/actor";
import { Squad, type Bot, type SquadHooks } from "../src/game/bots";
import { Bullets } from "../src/game/bullets";
import { DIFFICULTY, GROWN, seasoned, type Difficulty } from "../src/game/config";
import type { Fx } from "../src/game/fx";
import { Nav } from "../src/game/nav";
import { Rig } from "../src/game/rig";
import { buildKit } from "../src/world/build";
import { pick } from "./pick";

const [levels = "braindead,chill,normal,normal30,sharp", only = "dunes", trials = "16"] = process.argv.slice(2), STEP = 1 / 40, RANGES = [6, 10, 25, 50, 80], OFF = THREE.MathUtils.degToRad(15);
const soldier = (await new GLTFLoader().parseAsync(await Bun.file("public/models/soldier.glb").arrayBuffer(), "")).scene, v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
class Bones extends Rig { constructor() { super(soldier); } override setVisible() { this.root.visible = false; } override startRagdoll() {} }
const [map] = await pick(only), world = new Collision(buildKit(map!).soup), nav = new Nav(world, map!), at = (i: number) => v(nav.x[i]!, nav.y[i]!, nav.z[i]!);
const pairs = (d: number) => { const out: [THREE.Vector3, THREE.Vector3][] = []; for (let i = 0; i < nav.x.length && out.length < 40; i += 13) { const a = at(i), ang = (i * 2.399) % 6.283, j = nav.nearest(a.clone().add(v(Math.cos(ang) * d, 0, Math.sin(ang) * d)), 0.5); if (j < 0) continue; const b = at(j); if (Math.abs(a.y - b.y) > 3 || Math.abs(a.distanceTo(b) - d) > d * 0.15) continue; if ([0.5, 1.2, 1.6].every((h) => world.clear(a.clone().setY(a.y + 1.6), b.clone().setY(b.y + h)))) out.push([a, b]); } return out; };
const off = (b: Bot, p: THREE.Vector3) => { const a = Math.atan2(-(p.x - b.pos.x), -(p.z - b.pos.z)) - b.yaw; return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); };
const median = (xs: number[]) => (xs.length ? +[...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)]!.toFixed(2) : "-");
const person = () => { const me = { id: 1, name: "You", team: 0, human: true, alive: true, kills: 0, deaths: 0, heads: 0, notice: 0, decoy: null, pos: v(0, -60, 0), vel: v(0, 0, 0), eye: (o: THREE.Vector3) => o.copy(me.pos).setY(me.pos.y + 1.62), head: (o: THREE.Vector3) => me.eye(o), chest: (o: THREE.Vector3) => o.copy(me.pos).setY(me.pos.y + 1.17), trace: () => null, hurt: () => false } as unknown as Person; return me; };
const squadOf = (skill: ReturnType<typeof seasoned>, me: Person, sizes: [number, number]) => { const hooks: SquadHooks = { shot() {}, arm() {}, nade() {}, burst() {}, hit() {}, cue() {}, step() {}, smoked: () => false }; return new Squad(map!, world, nav, skill, () => [me], new Bullets(world, { impact() {}, trail() {} } as unknown as Fx, () => [], () => v(0, -999, 0), { onHit() {}, onImpact() {}, onNearMiss() {}, smokeOnLine: () => false }), hooks, () => new Bones(), sizes); };
const spot: Record<string, unknown>[] = [], shot: Record<string, unknown>[] = [];
for (const level of levels.split(",")) {
  const base = level.replace(/30$/, "") as Difficulty, skill = level.endsWith("30") ? seasoned(DIFFICULTY[base], GROWN) : DIFFICULTY[base], row: Record<string, unknown> = { level };
  for (const firing of [false, true]) for (const d of RANGES) {
    const spots = pairs(d), took: number[] = []; let never = 0;
    for (let k = 0; k < +trials && spots.length; k++) {
      const [a, p] = spots[k % spots.length]!, me = person(), squad = squadOf(skill, me, [0, 0]), yaw = Math.atan2(-(p.x - a.x), -(p.z - a.z)) + OFF * (k % 2 ? 1 : -1), b = squad.put(1, a, yaw);
      b.wear({ id: "ak47", parts: {}, paint: 0 }); b.memory.mind = { at: a.clone().add(v(-Math.sin(yaw) * 40, 0, -Math.cos(yaw) * 40)), until: 99 }; for (let w = 0; w < 1.5; w += STEP) squad.update(STEP); me.pos.copy(p);
      const away = p.clone().sub(a).setY(0).normalize(); let t = 0, next = 0; for (; t < 8 && b.target !== me; t += STEP) { if (firing && t >= next) { next += 1; squad.heard(me, me.eye(v(0, 0, 0)), away, 40, 0.95); } squad.update(STEP); }
      if (b.target === me) took.push(t); else never++;
    }
    row[`${firing ? "firing" : "still"} ${d} m`] = spots.length ? `${median(took)} s${never ? `, ${never} never` : ""}` : "no spots";
  }
  spot.push(row);
  const srow: Record<string, unknown> = { level };
  for (const how of [8, 20, 28, 38, "1 m past at 45 m"] as const) {
    let n = 0, looked = 0; const when: number[] = [];
    for (let k = 0; k < +trials; k++) {
      const me = person(), squad = squadOf(skill, me, [0, 8]); for (let t = 0; t < 6; t += STEP) squad.update(STEP);
      const b = squad.bots.find((x) => x.alive && !x.target && !x.memory.mind && !x.flick); if (!b) continue;
      // from behind it, out of its view
      const ang = b.yaw + (k % 2 ? 2.6 : -2.6), D = typeof how === "number" ? how : 45, from = b.pos.clone().add(v(-Math.sin(ang) * D, 1.5, -Math.cos(ang) * D)), head = b.head(v(0, 0, 0));
      const dir = typeof how === "number" ? from.clone().sub(b.pos).setY(0).normalize() : head.clone().add(v(Math.cos(b.yaw), 0, -Math.sin(b.yaw))).sub(from).normalize();
      n++; squad.heard(me, from, dir, 40, 0.95); let t = 0; for (; t < 2.5 && off(b, from) > 0.5; t += STEP) squad.update(STEP); if (off(b, from) <= 0.5) { looked++; when.push(t); }
    }
    srow[typeof how === "number" ? `fired ${how} m off` : how] = n ? `${Math.round((100 * looked) / n)}% of ${n}, ${median(when)} s` : "-";
  }
  shot.push(srow);
}
console.log("picking you out, 15° off where it looks:"); console.table(spot); console.log("a loud shot from out of its view:"); console.table(shot); process.exit(0);
