/** How often a bot ignores you when it shouldn't: bun tools/ignored.ts [levels] [trials]. Each row is the share of tries in which it did nothing in time. "in view" stands you still 25 m off, 10° from where it looks, upright then crouched, and gives it 2 s to pick you out. "hit from behind" gives it 1 s after a hit to turn, duck or move, or as long as its level takes to look round behind it if that is longer. "mate dropped, in view" and "mate dropped, unseen" kill one of its side with you 25 m off and give the ones within 30 m, split by whether the body was within 15 m and in their view with nothing between at the time, 2 s to look your way or move; the unseen ones have only the shot and their side's word to go on. The last column is the in-view case with every callout cut, so it's the death alone. */
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { Collision } from "../src/engine/world";
import type { Person } from "../src/game/actor";
import { Squad, type Bot, type SquadHooks } from "../src/game/bots";
import { Bullets } from "../src/game/bullets";
import { DIFFICULTY, GROWN, VIEW, seasoned, type BotSkill, type Difficulty } from "../src/game/config";
import type { Fx } from "../src/game/fx";
import { Nav } from "../src/game/nav";
import { Rig } from "../src/game/rig";
import { buildKit } from "../src/world/build";
import { pick } from "./pick";

const [levels = "chill,normal,normal30,sharp,sweaty", trials = "16"] = process.argv.slice(2), STEP = 1 / 40, N = +trials;
const soldier = (await new GLTFLoader().parseAsync(await Bun.file("public/models/soldier.glb").arrayBuffer(), "")).scene, v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
class Bones extends Rig { constructor() { super(soldier); } override setVisible() { this.root.visible = false; } override startRagdoll() {} }
const [dunes, souk] = await pick("dunes,souk"), worlds = new Map([dunes!, souk!].map((m) => { const world = new Collision(buildKit(m).soup); return [m.id, { map: m, world, nav: new Nav(world, m) }]; }));
const off = (b: Bot, p: THREE.Vector3) => { const a = Math.atan2(-(p.x - b.pos.x), -(p.z - b.pos.z)) - b.yaw; return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); };
function setup(id: string, skill: BotSkill, sizes: [number, number]) {
  const { map, world, nav } = worlds.get(id)!, tall = { h: 1.62 }, me = { id: 1, name: "You", team: 0, human: true, alive: true, kills: 0, deaths: 0, heads: 0, notice: 0, decoy: null, pos: v(0, -60, 0), vel: v(0, 0, 0), eye: (o: THREE.Vector3) => o.copy(me.pos).setY(me.pos.y + tall.h), head: (o: THREE.Vector3) => me.eye(o), chest: (o: THREE.Vector3) => o.copy(me.pos).setY(me.pos.y + tall.h * 0.7), trace: () => null, hurt: () => false } as unknown as Person;
  const hooks: SquadHooks = { shot() {}, arm() {}, nade() {}, burst() {}, hit() {}, cue() {}, step() {}, smoked: () => false }, bullets = new Bullets(world, { impact() {}, trail() {} } as unknown as Fx, () => [], () => v(0, -999, 0), { onHit() {}, onImpact() {}, onNearMiss() {}, smokeOnLine: () => false });
  const squad = new Squad(map, world, nav, skill, () => [me], bullets, hooks, () => new Bones(), sizes), run = (s: number) => { for (let t = 0; t < s; t += STEP) squad.update(STEP); };
  return { map, world, nav, me, tall, squad, run };
}
/** Seconds a bot of this skill takes to look round behind it: its pause, then the swing. */
const round = (s: BotSkill) => Math.max(1, s.flick + Math.max(s.flick * Math.SQRT2, Math.PI / s.turn));
const kill = (b: Bot, me: Person, from: THREE.Vector3, damage = 999) => { const was = me.pos.clone(); me.pos.copy(from); b.hurt({ zone: "torso", point: b.pos.clone(), dir: b.pos.clone().sub(from).normalize(), damage, from: me, weapon: "Intervention", distance: 25, tags: null! }); me.pos.copy(was); };
const rows: Record<string, unknown>[] = [];
for (const level of levels.split(",")) {
  const base = level.replace(/30$/, "") as Difficulty, skill = level.endsWith("30") ? seasoned(DIFFICULTY[base], GROWN) : DIFFICULTY[base], row: Record<string, unknown> = { level }, pc = (x: number, n: number) => (n ? `${Math.round((100 * x) / n)}% of ${n}` : "-");
  for (const crouched of [false, true]) {
    let n = 0, missed = 0; const { world, nav } = worlds.get("dunes")!, at = (i: number) => v(nav.x[i]!, nav.y[i]!, nav.z[i]!);
    for (let i = 0; i < nav.x.length && n < N; i += 13) {
      const a = at(i), ang = (i * 2.399) % 6.283, j = nav.nearest(a.clone().add(v(Math.cos(ang) * 25, 0, Math.sin(ang) * 25)), 0.5); if (j < 0) continue; const p = at(j); if (Math.abs(a.y - p.y) > 3 || ![0.6, 1].every((h) => world.clear(a.clone().setY(a.y + 1.6), p.clone().setY(p.y + h)))) continue;
      const s = setup("dunes", skill, [0, 0]), yaw = Math.atan2(-(p.x - a.x), -(p.z - a.z)) + THREE.MathUtils.degToRad(10), b = s.squad.put(1, a, yaw); b.wear({ id: "ak47", parts: {}, paint: 0 }); b.mind = { at: a.clone().add(v(-Math.sin(yaw) * 32, 0, -Math.cos(yaw) * 32)), until: 99 };
      s.run(1.5); s.tall.h = crouched ? 1.05 : 1.62; s.me.pos.copy(p); let saw = false; for (let t = 0; t < 2 && !saw; t += STEP) { s.squad.update(STEP); saw = b.target === s.me; } n++; if (!saw) missed++;
    }
    row[crouched ? "in view, crouched" : "in view, standing"] = pc(missed, n);
  }
  let hit = 0, numb = 0, beside = 0, blank = 0, told = 0, deaf = 0; const cone = Math.atan(Math.tan(THREE.MathUtils.degToRad(VIEW / 2)) * 16 / 9) + THREE.MathUtils.degToRad(20);
  for (let k = 0; k < N; k++) {
    const s = setup("souk", skill, [0, 8]); s.run(6); const b = s.squad.bots.find((x) => x.alive && !x.target && !x.mind); if (!b) continue;
    const back = b.pos.clone().add(v(Math.sin(b.yaw) * 15, 1, Math.cos(b.yaw) * 15)), was = b.pos.clone(), brain = b.brain; kill(b, s.me, back, 30); s.run(round(skill)); hit++;
    if (!(off(b, back) < 1 || b.brain !== brain && (b.brain.do === "hide" || (b.brain.do === "travel" && b.brain.bolt)) || b.pos.distanceTo(was) > 3.5 && b.brain !== brain)) numb++;
  }
  let alone = 0, lone = 0;
  for (let k = 0; k < N * 4; k++) {
    // every other try nobody says a word, so what's left is the death itself
    const quiet = k % 2 === 1, s = setup("souk", skill, [0, 8]); s.run(6); if (quiet) (s.squad as unknown as { say(go: () => void): void }).say = () => {}; const d = s.squad.bots.find((x) => x.alive && s.squad.bots.some((o) => o !== x && o.alive && !o.target && o.pos.distanceTo(x.pos) < 30)); if (!d) continue;
    const ang = k * 2.399, from = d.pos.clone().add(v(Math.cos(ang) * 25, 0, Math.sin(ang) * 25)), mates = s.squad.bots.filter((o) => o !== d && o.alive && !o.target && !o.mind && o.pos.distanceTo(d.pos) < 30).map((o) => ({ o, near: o.pos.distanceTo(d.pos) < 15 && off(o, d.pos) < cone && s.world.clear(o.head(v(0, 0, 0)), d.chest(v(0, 0, 0))), brain: o.brain, at: o.pos.clone() }));
    kill(d, s.me, from); s.run(2);
    for (const m of mates) { const did = off(m.o, from) < 0.8 || (m.o.brain !== m.brain && m.o.pos.distanceTo(m.at) > 2); if (quiet) { if (m.near) { lone++; if (!did) alone++; } } else if (m.near) { beside++; if (!did) blank++; } else { told++; if (!did) deaf++; } }
  }
  row["hit from behind"] = pc(numb, hit); row["mate dropped, in view"] = pc(blank, beside); row["mate dropped, unseen"] = pc(deaf, told); row["mate dropped in view, nobody says"] = pc(alone, lone);
  rows.push(row);
}
console.table(rows); process.exit(0);
