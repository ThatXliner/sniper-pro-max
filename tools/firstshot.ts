/** How long a bot that is already facing you takes to fire its first round, by level and range: bun tools/firstshot.ts [levels] [map] [trials] [degrees]. With degrees, it looks that far to one side of you instead, at a spot 40 m off, so it has to pick you out of the corner of its eye and turn. Each trial stands one bot looking straight at you down a clear line, watching a spot a few metres behind you so its eyes stay on you without it expecting you there, with you standing still and then strafing. Each cell is the median seconds to its first round, and to when it picked you out. */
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

const [levels = "chill,normal,normal30,sharp,sweaty", only = "dunes", trials = "16", aside = "0"] = process.argv.slice(2), ASIDE = THREE.MathUtils.degToRad(+aside), STEP = 1 / 40, RANGES = [10, 25, 45, 70];
const soldier = (await new GLTFLoader().parseAsync(await Bun.file("public/models/soldier.glb").arrayBuffer(), "")).scene, v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
class Bones extends Rig { constructor() { super(soldier); } override setVisible() { this.root.visible = false; } override startRagdoll() {} }
const [map] = await pick(only), world = new Collision(buildKit(map!).soup), nav = new Nav(world, map!), at = (i: number) => v(nav.x[i]!, nav.y[i]!, nav.z[i]!);
/** Spots this far apart on open floor that see each other, from head to waist. */
const pairs = (d: number) => { const out: [THREE.Vector3, THREE.Vector3][] = []; for (let i = 0; i < nav.x.length && out.length < 40; i += 13) { const a = at(i), ang = (i * 2.399) % 6.283, j = nav.nearest(a.clone().add(v(Math.cos(ang) * d, 0, Math.sin(ang) * d)), 0.5); if (j < 0) continue; const b = at(j); if (Math.abs(a.y - b.y) > 3 || Math.abs(a.distanceTo(b) - d) > d * 0.15) continue; if ([0.5, 1.2, 1.6].every((h) => world.clear(a.clone().setY(a.y + 1.6), b.clone().setY(b.y + h)))) out.push([a, b]); } return out; };
const rows: Record<string, unknown>[] = [];
for (const level of levels.split(",")) for (const gun of ["awp", "ak47"]) {
  const base = level.replace(/30$/, "") as Difficulty, skill = level.endsWith("30") ? seasoned(DIFFICULTY[base], GROWN) : DIFFICULTY[base], row: Record<string, unknown> = { level, gun };
  for (const d of RANGES) for (const strafe of [false, true]) {
    const spots = pairs(d), took: number[] = [], saw: number[] = []; let never = 0;
    for (let k = 0; k < +trials && spots.length; k++) {
      const [a, b] = spots[k % spots.length]!, me = { id: 1, name: "You", team: 0, human: true, alive: true, kills: 0, deaths: 0, heads: 0, notice: 0, decoy: null, pos: b.clone(), vel: v(0, 0, 0), eye: (o: THREE.Vector3) => o.copy(me.pos).setY(me.pos.y + 1.62), head: (o: THREE.Vector3) => me.eye(o), chest: (o: THREE.Vector3) => o.copy(me.pos).setY(me.pos.y + 1.17), trace: () => null, hurt: () => false } as unknown as Person;
      let t = 0, shot = -1, seen = -1; const hooks: SquadHooks = { shot: () => { if (shot < 0) shot = t; }, arm() {}, nade() {}, burst() {}, hit() {}, cue() {}, step() {}, smoked: () => false };
      const bullets = new Bullets(world, { impact() {}, trail() {} } as unknown as Fx, () => [], () => v(0, -999, 0), { onHit() {}, onImpact() {}, onNearMiss() {}, smokeOnLine: () => false });
      const squad = new Squad(map!, world, nav, skill, () => [me], bullets, hooks, () => new Bones(), [0, 0]), bot: Bot = squad.put(1, a, Math.atan2(-(b.x - a.x), -(b.z - a.z)) + ASIDE * (k % 2 ? 1 : -1));
      bot.wear({ id: gun, parts: {}, paint: 0 }); const past = ASIDE ? a.clone().add(v(-Math.sin(bot.yaw) * 40, 0, -Math.cos(bot.yaw) * 40)) : b.clone().add(b.clone().sub(a).setY(0).normalize().multiplyScalar(7)); bot.memory.mind = { at: past, until: 99 }; me.pos.y -= 60; for (let w = 0; w < 1.5; w += STEP) squad.update(STEP); me.pos.copy(b);
      const side = v(-(b.z - a.z), 0, b.x - a.x).normalize();
      for (; t < 8 && shot < 0; t += STEP) { if (strafe) { const s = Math.sin(t * 2.6) > 0 ? 1 : -1; me.vel.copy(side).multiplyScalar(4 * s); const n = me.pos.clone().addScaledVector(me.vel, STEP), y = nav.floor(n); if (y !== null && n.distanceTo(b) < 2.5) me.pos.set(n.x, y, n.z); } squad.update(STEP); if (seen < 0 && bot.target === me) seen = t; }
      if (shot < 0) never++; else { took.push(shot); saw.push(seen); }
    }
    took.sort((x, y) => x - y); saw.sort((x, y) => x - y); const n = took.length + never;
    row[`${d}m${strafe ? " moving" : ""}`] = n ? `${took.length ? `${took[Math.floor(took.length / 2)]!.toFixed(1)} (${saw[Math.floor(saw.length / 2)]!.toFixed(1)})` : "-"} s${never ? `, ${never}/${n} never` : ""}` : "no spots";
  }
  rows.push(row);
}
console.table(rows);
process.exit(0);
